/**
 * Contract: Users Controller
 * Feature: feat-users-me-endpoint
 * Purpose: TypeScript interface contract for users controller handler
 *
 * This contract defines the expected behavior of the users controller,
 * including function signatures, route patterns, and response types.
 */

import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import type { AppRequest } from '../../../src/lib/request';

/**
 * Domain handler for /api/v1/users/* endpoints
 *
 * Responsibilities:
 * - Route requests to specific user-related handlers
 * - Handle GET /me endpoint (fetch authenticated user profile)
 * - Return 404 for unrecognized routes
 * - Catch and log all errors
 *
 * @param request - AppRequest with user claims from JWT middleware
 * @returns APIGatewayProxyStructuredResultV2 response
 */
export type UsersHandler = (
  request: AppRequest
) => Promise<APIGatewayProxyStructuredResultV2>;

/**
 * GET /api/v1/users/me handler
 *
 * Fetches the authenticated user's profile from DynamoDB and returns
 * public fields only (excludes status, userPoolId).
 *
 * Behavior:
 * - Validates request.user.sub exists (JWT middleware)
 * - Fetches user from DynamoDB by Cognito sub
 * - Checks user.status === 'active'
 * - Returns UserProfile (public fields only)
 * - Updates lastLoginAt asynchronously (fire-and-forget)
 *
 * @param request - AppRequest with user.sub from JWT
 * @returns Promise<APIGatewayProxyStructuredResultV2>
 *
 * Status Codes:
 * - 200: Success (returns UserProfile)
 * - 401: Unauthorized (no JWT or invalid)
 * - 403: Forbidden (account inactive)
 * - 404: Not Found (user doesn't exist)
 * - 500: Internal Server Error (DynamoDB error)
 */
export type GetMeHandler = (
  request: AppRequest
) => Promise<APIGatewayProxyStructuredResultV2>;

/**
 * Route patterns handled by users controller
 */
export const USERS_ROUTES = {
  /**
   * GET /api/v1/users/me
   * Fetch authenticated user's profile
   */
  GET_ME: {
    path: '/api/v1/users/me',
    method: 'GET',
    authenticated: true,
    handler: 'handleGetMe',
  },
} as const;

/**
 * HTTP methods supported by users controller
 */
export type SupportedMethod = 'GET';

/**
 * HTTP status codes returned by users controller
 */
export const STATUS_CODES = {
  /** Success - User profile returned */
  SUCCESS: 200,

  /** Unauthorized - Missing or invalid JWT */
  UNAUTHORIZED: 401,

  /** Forbidden - Account inactive */
  FORBIDDEN: 403,

  /** Not Found - User doesn't exist */
  NOT_FOUND: 404,

  /** Internal Server Error - DynamoDB or unexpected error */
  INTERNAL_ERROR: 500,
} as const;

/**
 * Error response structure
 */
export interface ErrorResponse {
  error: string;
}

/**
 * Success response structure for GET /me
 */
export interface GetMeSuccessResponse {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

/**
 * Response type mapping for GET /me endpoint
 */
export type GetMeResponse =
  | { statusCode: 200; body: GetMeSuccessResponse }
  | { statusCode: 401; body: ErrorResponse }
  | { statusCode: 403; body: ErrorResponse }
  | { statusCode: 404; body: ErrorResponse }
  | { statusCode: 500; body: ErrorResponse };

/**
 * Controller registration contract
 *
 * The users controller must be registered in src/features/index.ts:
 *
 * ```typescript
 * import { handleUsers } from './users/users.controller';
 *
 * export const handlerRegistry: HandlerRegistry = {
 *   docs: handleDocs,
 *   auth: handleAuth,
 *   users: handleUsers, // ADD THIS
 * };
 * ```
 */
export interface ControllerRegistration {
  /** Domain name extracted from path (e.g., "users" from "/api/v1/users/me") */
  domain: 'users';

  /** Handler function that processes all /api/v1/users/* requests */
  handler: UsersHandler;
}

/**
 * Logging contract
 *
 * All operations must include structured logging with:
 * - correlationId: Request correlation ID
 * - userId: Cognito sub (when available)
 * - path: Request path
 * - method: HTTP method
 * - error: Error message (for failures)
 * - stack: Error stack trace (for 500 errors)
 */
export interface LogContext {
  correlationId?: string;
  userId?: string;
  path?: string;
  method?: string;
  error?: string;
  stack?: string;
}

/**
 * DynamoDB repository contract expectations
 *
 * The users controller expects usersRepo to provide:
 */
export interface UsersRepositoryContract {
  /**
   * Fetch user by Cognito sub
   * @param id - Cognito user sub (UUID)
   * @returns Promise<User | null> - User record or null if not found
   * @throws Error on DynamoDB failures
   */
  getById(id: string): Promise<any | null>;

  /**
   * Update user attributes (partial update)
   * @param id - Cognito user sub (UUID)
   * @param attrs - Partial user attributes to update
   * @returns Promise<void>
   * @throws Error on DynamoDB failures
   */
  update(id: string, attrs: Record<string, any>): Promise<void>;
}

/**
 * JWT middleware contract expectations
 *
 * The users controller expects JWT middleware to provide:
 */
export interface JWTMiddlewareContract {
  /**
   * JWT middleware attaches user claims to request
   *
   * Structure:
   * request.user = {
   *   sub: string;        // Cognito user ID (required)
   *   email?: string;     // User email (optional)
   *   // ... other claims
   * }
   *
   * If JWT is missing or invalid, request.user is undefined
   */
  user?: {
    sub: string;
    email?: string;
    [key: string]: any;
  };
}

/**
 * Test scenarios (for contract validation)
 */
export const TEST_SCENARIOS = {
  /** Success: Valid JWT, user exists, status=active */
  SUCCESS: {
    input: {
      path: '/api/v1/users/me',
      method: 'GET',
      user: { sub: 'valid-user-id' },
    },
    expected: {
      statusCode: 200,
      bodyFields: [
        'id',
        'email',
        'name',
        'emailVerified',
        'createdAt',
        'updatedAt',
      ],
    },
  },

  /** Unauthorized: No JWT token */
  UNAUTHORIZED_NO_TOKEN: {
    input: {
      path: '/api/v1/users/me',
      method: 'GET',
      user: undefined, // No JWT
    },
    expected: {
      statusCode: 401,
      body: { error: 'Unauthorized' },
    },
  },

  /** Forbidden: User exists but status=inactive */
  FORBIDDEN_INACTIVE: {
    input: {
      path: '/api/v1/users/me',
      method: 'GET',
      user: { sub: 'inactive-user-id' },
    },
    expected: {
      statusCode: 403,
      body: { error: 'Account inactive' },
    },
  },

  /** Not Found: User doesn't exist in DynamoDB */
  NOT_FOUND: {
    input: {
      path: '/api/v1/users/me',
      method: 'GET',
      user: { sub: 'non-existent-user-id' },
    },
    expected: {
      statusCode: 404,
      body: { error: 'User not found' },
    },
  },

  /** Internal Error: DynamoDB throws error */
  INTERNAL_ERROR: {
    input: {
      path: '/api/v1/users/me',
      method: 'GET',
      user: { sub: 'valid-user-id' },
    },
    expected: {
      statusCode: 500,
      body: { error: 'Internal server error' },
    },
  },
} as const;

/**
 * Performance requirements (from spec.md NFR-003, NFR-004)
 */
export const PERFORMANCE_REQUIREMENTS = {
  /** Maximum p95 response time in milliseconds */
  MAX_P95_LATENCY: 200,

  /** Maximum DynamoDB read operations per request */
  MAX_READ_OPS: 1,

  /** Maximum DynamoDB write operations per request (async, non-blocking) */
  MAX_WRITE_OPS: 1,
} as const;

/**
 * Security requirements (from spec.md NFR-005, NFR-006)
 */
export const SECURITY_REQUIREMENTS = {
  /** JWT token must be present and valid */
  REQUIRE_JWT: true,

  /** Response must exclude sensitive fields */
  EXCLUDED_FIELDS: ['status', 'userPoolId'],

  /** Error messages must not leak internal details */
  SAFE_ERROR_MESSAGES: true,
} as const;
