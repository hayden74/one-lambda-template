/**
 * Contract: UserProfile Response
 * Feature: feat-users-me-endpoint
 * Purpose: TypeScript interface contract for GET /api/v1/users/me response
 *
 * This contract defines the expected structure of the UserProfile response,
 * including field types, descriptions, and example values.
 */

/**
 * UserProfile - Public representation of a User entity
 *
 * This interface represents the **public-facing** user profile data
 * returned by GET /api/v1/users/me. It excludes sensitive fields:
 * - status (active/inactive) - internal use only
 * - userPoolId (Cognito pool ID) - internal use only
 *
 * Field Constraints:
 * - id: UUID format (Cognito sub)
 * - email: Valid email format
 * - name: Non-empty string (1-255 chars)
 * - emailVerified: Boolean
 * - createdAt: ISO 8601 timestamp
 * - updatedAt: ISO 8601 timestamp
 * - lastLoginAt: ISO 8601 timestamp (optional, may be null for new users)
 */
export interface UserProfile {
  /**
   * User ID (Cognito sub)
   *
   * Format: UUID (e.g., "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
   * Source: Cognito User Pool
   * Immutable: Yes
   *
   * @example "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
   */
  id: string;

  /**
   * User's email address
   *
   * Format: Valid email (RFC 5322)
   * Source: Cognito User Pool
   * Mutable: Yes (via Cognito)
   *
   * @example "john.doe@example.com"
   */
  email: string;

  /**
   * User's display name
   *
   * Format: Non-empty string (1-255 chars)
   * Source: Cognito User Pool (preferred_username or custom attribute)
   * Mutable: Yes
   *
   * @example "John Doe"
   */
  name: string;

  /**
   * Email verification status
   *
   * Source: Cognito User Pool
   * Values:
   * - true: Email verified via Cognito confirmation
   * - false: Email not yet verified
   *
   * @example true
   */
  emailVerified: boolean;

  /**
   * Account creation timestamp
   *
   * Format: ISO 8601 (e.g., "2024-01-15T10:30:00.000Z")
   * Timezone: UTC
   * Source: Set during user signup
   * Immutable: Yes
   *
   * @example "2024-01-15T10:30:00.000Z"
   */
  createdAt: string;

  /**
   * Last update timestamp
   *
   * Format: ISO 8601 (e.g., "2024-01-20T14:20:00.000Z")
   * Timezone: UTC
   * Source: Updated on any profile modification
   * Mutable: Yes (auto-updated)
   *
   * @example "2024-01-20T14:20:00.000Z"
   */
  updatedAt: string;

  /**
   * Last login timestamp (optional)
   *
   * Format: ISO 8601 (e.g., "2024-01-20T14:20:00.000Z")
   * Timezone: UTC
   * Source: Updated on each GET /me request (async, fire-and-forget)
   * Nullable: Yes (new users may not have logged in)
   * Eventually Consistent: Yes (update may lag by ~100ms)
   *
   * @example "2024-01-20T14:20:00.000Z"
   */
  lastLoginAt?: string;
}

/**
 * Response structure for GET /api/v1/users/me (200 OK)
 */
export interface GetMeSuccessResponse {
  /**
   * HTTP status code
   *
   * @constant 200
   */
  statusCode: 200;

  /**
   * Response headers
   *
   * Includes:
   * - Content-Type: application/json
   * - Access-Control-Allow-Origin: * (CORS)
   * - X-Correlation-ID: <request-correlation-id>
   */
  headers: {
    'Content-Type': 'application/json';
    'Access-Control-Allow-Origin': string;
    'X-Correlation-ID'?: string;
  };

  /**
   * Response body (UserProfile)
   */
  body: UserProfile;
}

/**
 * Response structure for errors (401, 403, 404, 500)
 */
export interface ErrorResponse {
  /**
   * HTTP status code
   *
   * Possible values:
   * - 401: Unauthorized (no JWT or invalid)
   * - 403: Forbidden (account inactive)
   * - 404: Not Found (user doesn't exist)
   * - 500: Internal Server Error (DynamoDB or unexpected error)
   */
  statusCode: 401 | 403 | 404 | 500;

  /**
   * Response headers
   *
   * Includes:
   * - Content-Type: application/json
   * - Access-Control-Allow-Origin: * (CORS)
   * - X-Correlation-ID: <request-correlation-id>
   */
  headers: {
    'Content-Type': 'application/json';
    'Access-Control-Allow-Origin': string;
    'X-Correlation-ID'?: string;
  };

  /**
   * Error message
   *
   * Safe, generic error messages that don't leak internal details
   */
  body: {
    error: string;
  };
}

/**
 * Complete response type union
 */
export type GetMeResponse = GetMeSuccessResponse | ErrorResponse;

/**
 * Example responses for each status code
 */
export const RESPONSE_EXAMPLES = {
  /**
   * 200 OK - Success
   * User profile fetched successfully
   */
  SUCCESS: {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'abc123-def456-ghi789',
    },
    body: {
      id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      email: 'john.doe@example.com',
      name: 'John Doe',
      emailVerified: true,
      createdAt: '2024-01-15T10:30:00.000Z',
      updatedAt: '2024-01-20T14:20:00.000Z',
      lastLoginAt: '2024-01-20T14:20:00.000Z',
    },
  },

  /**
   * 200 OK - Success (New User)
   * User profile with no lastLoginAt (first login)
   */
  SUCCESS_NEW_USER: {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'xyz789-uvw456-rst123',
    },
    body: {
      id: 'b2c3d4e5-f6g7-8901-bcde-fg2345678901',
      email: 'jane.smith@example.com',
      name: 'Jane Smith',
      emailVerified: false, // Email not yet verified
      createdAt: '2024-01-20T15:00:00.000Z',
      updatedAt: '2024-01-20T15:00:00.000Z',
      // lastLoginAt omitted (null)
    },
  },

  /**
   * 401 Unauthorized - No JWT Token
   * Request missing Authorization header
   */
  UNAUTHORIZED_NO_TOKEN: {
    statusCode: 401,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'err401-no-token',
    },
    body: {
      error: 'Unauthorized',
    },
  },

  /**
   * 401 Unauthorized - Invalid JWT
   * JWT signature validation failed
   */
  UNAUTHORIZED_INVALID_JWT: {
    statusCode: 401,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'err401-invalid-jwt',
    },
    body: {
      error: 'Unauthorized',
    },
  },

  /**
   * 403 Forbidden - Inactive Account
   * User exists but status=inactive
   */
  FORBIDDEN_INACTIVE: {
    statusCode: 403,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'err403-inactive',
    },
    body: {
      error: 'Account inactive',
    },
  },

  /**
   * 404 Not Found - User Not Found
   * JWT valid but user doesn't exist in DynamoDB
   */
  NOT_FOUND: {
    statusCode: 404,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'err404-not-found',
    },
    body: {
      error: 'User not found',
    },
  },

  /**
   * 500 Internal Server Error - DynamoDB Error
   * Unexpected error (throttling, service unavailability, etc.)
   */
  INTERNAL_ERROR: {
    statusCode: 500,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'X-Correlation-ID': 'err500-internal',
    },
    body: {
      error: 'Internal server error',
    },
  },
} as const;

/**
 * Field validation rules
 */
export const FIELD_VALIDATION = {
  id: {
    type: 'string',
    format: 'uuid',
    required: true,
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  },
  email: {
    type: 'string',
    format: 'email',
    required: true,
    example: 'john.doe@example.com',
  },
  name: {
    type: 'string',
    minLength: 1,
    maxLength: 255,
    required: true,
    example: 'John Doe',
  },
  emailVerified: {
    type: 'boolean',
    required: true,
    example: true,
  },
  createdAt: {
    type: 'string',
    format: 'date-time',
    required: true,
    example: '2024-01-15T10:30:00.000Z',
  },
  updatedAt: {
    type: 'string',
    format: 'date-time',
    required: true,
    example: '2024-01-20T14:20:00.000Z',
  },
  lastLoginAt: {
    type: 'string',
    format: 'date-time',
    required: false,
    nullable: true,
    example: '2024-01-20T14:20:00.000Z',
  },
} as const;

/**
 * Excluded fields (sensitive data, not included in UserProfile)
 */
export const EXCLUDED_FIELDS = {
  status: {
    type: 'string',
    enum: ['active', 'inactive'],
    reason: 'Internal use only - determines account access',
    example: 'active',
  },
  userPoolId: {
    type: 'string',
    reason: 'Internal use only - Cognito pool identifier',
    example: 'us-east-1_ABC123',
  },
} as const;

/**
 * Response size estimation
 */
export const RESPONSE_SIZE = {
  /**
   * Typical response size in bytes (gzipped)
   *
   * Breakdown:
   * - Headers: ~200 bytes
   * - Body: ~300 bytes (7 fields, typical values)
   * - Total: ~500 bytes
   */
  TYPICAL_BYTES: 500,

  /**
   * Maximum response size in bytes (gzipped)
   *
   * Worst case:
   * - Long name (255 chars)
   * - Long email (100 chars)
   * - All fields present
   * - Total: ~800 bytes
   */
  MAX_BYTES: 800,
} as const;

/**
 * Content-Type header values
 */
export const CONTENT_TYPES = {
  JSON: 'application/json',
  TEXT: 'text/plain', // For errors only
} as const;

/**
 * CORS headers
 */
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
} as const;

/**
 * Test assertions for response validation
 */
export const TEST_ASSERTIONS = {
  /**
   * Validate 200 response structure
   */
  validateSuccessResponse: (
    response: any
  ): response is GetMeSuccessResponse => {
    return (
      response.statusCode === 200 &&
      typeof response.body === 'object' &&
      typeof response.body.id === 'string' &&
      typeof response.body.email === 'string' &&
      typeof response.body.name === 'string' &&
      typeof response.body.emailVerified === 'boolean' &&
      typeof response.body.createdAt === 'string' &&
      typeof response.body.updatedAt === 'string' &&
      (response.body.lastLoginAt === undefined ||
        response.body.lastLoginAt === null ||
        typeof response.body.lastLoginAt === 'string')
    );
  },

  /**
   * Validate error response structure
   */
  validateErrorResponse: (response: any): response is ErrorResponse => {
    return (
      [401, 403, 404, 500].includes(response.statusCode) &&
      typeof response.body === 'object' &&
      typeof response.body.error === 'string'
    );
  },

  /**
   * Validate sensitive fields are NOT present
   */
  validateNoSensitiveFields: (body: any): boolean => {
    return !('status' in body) && !('userPoolId' in body);
  },
} as const;

/**
 * OpenAPI 3.0 schema for UserProfile response
 *
 * Can be used to generate API documentation
 */
export const OPENAPI_SCHEMA = {
  UserProfile: {
    type: 'object',
    required: [
      'id',
      'email',
      'name',
      'emailVerified',
      'createdAt',
      'updatedAt',
    ],
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
        description: 'User ID (Cognito sub)',
        example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      },
      email: {
        type: 'string',
        format: 'email',
        description: "User's email address",
        example: 'john.doe@example.com',
      },
      name: {
        type: 'string',
        minLength: 1,
        maxLength: 255,
        description: "User's display name",
        example: 'John Doe',
      },
      emailVerified: {
        type: 'boolean',
        description: 'Email verification status',
        example: true,
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        description: 'Account creation timestamp (ISO 8601)',
        example: '2024-01-15T10:30:00.000Z',
      },
      updatedAt: {
        type: 'string',
        format: 'date-time',
        description: 'Last update timestamp (ISO 8601)',
        example: '2024-01-20T14:20:00.000Z',
      },
      lastLoginAt: {
        type: 'string',
        format: 'date-time',
        nullable: true,
        description: 'Last login timestamp (ISO 8601, optional)',
        example: '2024-01-20T14:20:00.000Z',
      },
    },
  },
  ErrorResponse: {
    type: 'object',
    required: ['error'],
    properties: {
      error: {
        type: 'string',
        description: 'Error message',
        example: 'Unauthorized',
      },
    },
  },
} as const;
