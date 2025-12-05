/**
 * OpenAPI 3.0 fragment for Users feature endpoints
 * Defines /users/me endpoint with UserProfile schema
 */

export const usersOpenApiFragment = {
  paths: {
    '/api/v1/users/me': {
      get: {
        summary: 'Get current user profile',
        description:
          'Returns the authenticated user profile. Requires valid JWT token. Updates lastLoginAt timestamp asynchronously.',
        tags: ['Users'],
        operationId: 'getCurrentUserProfile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'User profile retrieved successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserProfile' },
                example: {
                  id: '123e4567-e89b-12d3-a456-426614174000',
                  email: 'user@example.com',
                  name: 'John Doe',
                  emailVerified: true,
                  createdAt: '2024-01-15T10:30:00Z',
                  updatedAt: '2024-01-15T10:30:00Z',
                  lastLoginAt: '2024-01-20T14:22:00Z',
                },
              },
            },
          },
          401: {
            description: 'Unauthorized - missing or invalid JWT token',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                example: {
                  error: 'Unauthorized',
                  message: 'Unauthorized',
                },
              },
            },
          },
          404: {
            description: 'User not found in database',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                example: {
                  error: 'Not Found',
                  message: 'User not found',
                },
              },
            },
          },
          500: {
            description: 'Internal server error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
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
            description: 'Unique user identifier (Cognito sub)',
            example: '123e4567-e89b-12d3-a456-426614174000',
          },
          email: {
            type: 'string',
            format: 'email',
            description: "User's email address",
            example: 'user@example.com',
          },
          name: {
            type: 'string',
            description: "User's display name",
            example: 'John Doe',
          },
          emailVerified: {
            type: 'boolean',
            description: 'Whether email has been verified',
            example: true,
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            description: 'Account creation timestamp (ISO 8601)',
            example: '2024-01-15T10:30:00Z',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
            description: 'Last update timestamp (ISO 8601)',
            example: '2024-01-15T10:30:00Z',
          },
          lastLoginAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            description: 'Last login timestamp (ISO 8601)',
            example: '2024-01-20T14:22:00Z',
          },
        },
      },
    },
  },
};
