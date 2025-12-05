/**
 * Users Controller
 * Feature: feat-users-me-endpoint
 *
 * Handles user-related API endpoints:
 * - GET /api/v1/users/me - Fetch authenticated user's profile
 *
 * Constitutional Compliance:
 * - Uses established error handling patterns (errors.ts)
 * - Comprehensive logging with correlation IDs
 * - Type-safe request/response handling
 * - Fire-and-forget pattern for non-blocking updates
 *
 * @module features/users/users.controller
 */

import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import type { AppRequest } from '../../lib/request';
import { requireUserId } from '../../lib/request';
import * as usersService from './users.service';
import { logger } from '../../lib/logger';
import { buildResponse } from '../../lib/http';
import { AppError } from '../../lib/errors';

/**
 * Main domain handler for /api/v1/users/* endpoints
 *
 * Routes incoming requests to specific handlers based on path and method.
 *
 * @param request - AppRequest with parsed path, method, and user context
 * @returns APIGatewayProxyStructuredResultV2 response
 *
 * @example
 * ```typescript
 * // Routed via router registry
 * const response = await handleUsers(request);
 * ```
 */
export async function handleUsers(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  const { path, method, correlationId } = request;

  logger.info('Users controller request', {
    path,
    method,
    correlationId,
  });

  // Route: GET /me
  if (path.includes('/me') && method === 'GET') {
    return await handleGetMe(request);
  }

  // Unknown route
  logger.warn('Unknown users endpoint', {
    path,
    method,
    correlationId,
  });

  throw AppError.notFound(`Endpoint not found: ${method} ${path}`);
}

/**
 * GET /api/v1/users/me handler
 *
 * Fetches the authenticated user's profile from DynamoDB.
 *
 * Authentication: API Gateway JWT authorizer validates token before reaching this handler.
 * The extractClaims() middleware prepares user claims for use in business logic.
 *
 * Flow:
 * 1. Extract user ID from claims (prepared by middleware)
 * 2. Fetch user from DynamoDB by user ID
 * 3. Check user exists (404 if not found)
 * 4. Check user status is 'active' (403 if inactive)
 * 5. Convert to UserProfile (excludes sensitive fields)
 * 6. Return 200 with profile
 * 7. Update lastLoginAt asynchronously (fire-and-forget)
 *
 * @param request - AppRequest with user claims in event.requestContext.authorizer.claims
 * @returns APIGatewayProxyStructuredResultV2 with UserProfile or error
 *
 * Status Codes:
 * - 200: Success - UserProfile returned
 * - 401: Unauthorized - Missing claims (should not happen on protected routes)
 * - 403: Forbidden - Account inactive
 * - 404: Not Found - User doesn't exist
 * - 500: Internal Server Error - DynamoDB error
 *
 * @example
 * ```typescript
 * // Called internally by handleUsers
 * const response = await handleGetMe(request);
 * // Returns: { statusCode: 200, body: JSON.stringify(userProfile) }
 * ```
 */
export async function handleGetMe(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  const { correlationId } = request;

  // Extract user ID from JWT claims (validated by API Gateway, normalized by middleware)
  // Throws 401 if user ID is not present
  const userId = requireUserId(request);

  // Get user profile from service (handles business logic)
  const profile = await usersService.getUserProfile(userId, correlationId);

  // Update lastLoginAt asynchronously (fire-and-forget)
  // This runs in the background and doesn't block the response
  usersService.updateLastLoginAt(userId, correlationId).catch((error) => {
    logger.error('Failed to update lastLoginAt', {
      userId,
      error: error instanceof Error ? error.message : String(error),
      correlationId,
    });
  });

  // Return success response with domain/method wrapper
  return buildResponse(200, {
    domain: 'users',
    method: request.method,
    data: profile,
  });
}
