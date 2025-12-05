import { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { AppRequest } from './request';
import { buildResponse } from './http';

export type DomainHandler = (
  request: AppRequest
) => Promise<APIGatewayProxyStructuredResultV2>;

export type HandlerRegistry = Record<string, DomainHandler>;

export function extractDomain(path: string): string {
  const segments = path.split('/').filter(Boolean);
  return segments[0] || '';
}

export async function routeRequest(
  request: AppRequest,
  handlers: HandlerRegistry
): Promise<APIGatewayProxyStructuredResultV2> {
  const domain = extractDomain(request.path);

  // OPTIONS requests and unknown routes should return 404
  if (request.method === 'OPTIONS') {
    return buildResponse(404, { error: `Domain '${domain}' not found` });
  }

  const handler = handlers[domain];
  if (!handler) {
    return buildResponse(404, { error: `Domain '${domain}' not found` });
  }

  return handler(request);
}

/**
 * Public paths that don't require JWT authentication
 */
export const publicPaths = [
  '/api/v1/auth/signup',
  '/api/v1/auth/forgot-password',
  '/api/v1/docs',
  '/docs',
  '/docs/openapi.json',
];

/**
 * Check if a path is public (doesn't require authentication)
 */
export function isPublicPath(path: string): boolean {
  return publicPaths.some((p) => path.startsWith(p));
}
