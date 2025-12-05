import { APIGatewayProxyEventV2 } from 'aws-lambda';
import { AppError } from './errors';

export type AppRequest = {
  method: string;
  headers?: Record<string, string | undefined>;
  /**
   * Normalized path with API base prefix stripped (e.g., '/example', '/docs').
   */
  path: string;
  /**
   * Raw path as received from API Gateway (e.g., '/api/v1/example').
   */
  rawPath: string;
  /**
   * API base path prefix if present (e.g., '/api/v1'), empty string otherwise.
   */
  basePath: string;
  query: Record<string, string | undefined>;
  params: Record<string, string | undefined>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Request body can be any valid JSON structure
  body: any;
  correlationId?: string;
  /**
   * Original API Gateway event for accessing raw data like authorizer claims
   */
  event?: APIGatewayProxyEventV2;
};

export function parseEvent(
  event: APIGatewayProxyEventV2,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Lambda context has dynamic structure from Middy middleware
  context?: any
): AppRequest {
  const method = event.requestContext?.http?.method || 'GET';
  const rawPath = event.rawPath || '/';
  // Normalize versioned API prefix: /api/v{n}
  const segments = rawPath.split('/').filter(Boolean);
  const hasVersionPrefix =
    segments[0]?.toLowerCase() === 'api' && /^v\d+$/i.test(segments[1] ?? '');
  const basePath = hasVersionPrefix ? `/${segments[0]}/${segments[1]}` : '';
  let path: string;
  if (hasVersionPrefix) {
    const rest = segments.slice(2).join('/');
    path = rest ? `/${rest}` : '/';
  } else {
    path = rawPath || '/';
  }
  const query = event.queryStringParameters ?? {};
  const params = event.pathParameters ?? {};
  const body = event.body ? JSON.parse(event.body) : {};
  const correlationId =
    context?.correlationId || event.requestContext?.requestId;

  return {
    method,
    path,
    rawPath,
    basePath,
    query,
    params,
    body,
    correlationId,
    headers: event.headers ?? {},
    event, // Include original event for accessing authorizer claims
  };
}

/**
 * Extract user ID from API Gateway authorizer claims
 *
 * The user ID (sub) is extracted from the JWT claims that were validated
 * by API Gateway and normalized by the extractClaims() middleware.
 *
 * @param request - AppRequest with event.requestContext.authorizer.claims
 * @returns User ID (sub claim) or undefined if not present
 *
 * @example
 * ```typescript
 * export async function myHandler(request: AppRequest) {
 *   const userId = getUserId(request);
 *   if (!userId) {
 *     throw AppError.unauthorized('User ID not found');
 *   }
 *   // Use userId to fetch user data
 *   const user = await usersRepo.getById(userId);
 * }
 * ```
 */
export function getUserId(request: AppRequest): string | undefined {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: API Gateway authorizer context lacks proper TypeScript types
  const authorizer = (request.event as any)?.requestContext?.authorizer;
  return authorizer?.claims?.sub;
}

/**
 * Extract user ID from request and throw if not present
 *
 * Convenience function that extracts the user ID and throws a 401 error
 * if it's not present. Use this for protected endpoints that require authentication.
 *
 * @param request - AppRequest with event.requestContext.authorizer.claims
 * @returns User ID (sub claim)
 * @throws AppError with 401 status if user ID is not present
 *
 * @example
 * ```typescript
 * export async function myHandler(request: AppRequest) {
 *   const userId = requireUserId(request);
 *   // userId is guaranteed to be a string here
 *   const user = await usersRepo.getById(userId);
 * }
 * ```
 */
export function requireUserId(request: AppRequest): string {
  const userId = getUserId(request);
  if (!userId) {
    throw AppError.unauthorized('User ID not found in request');
  }
  return userId;
}
