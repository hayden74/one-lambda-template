/**
 * OpenAPI 3.0 fragment for Auth feature endpoints
 * Defines signup and forgot-password endpoints with request/response schemas
 */

export const authOpenApiFragment = {
  paths: {
    '/api/v1/auth/signup': {
      post: {
        summary: 'User signup',
        description:
          'Creates a new user account with email and name. Sends a temporary password via email.',
        tags: ['Authentication'],
        operationId: 'signup',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/SignupRequest' },
              examples: {
                validSignup: {
                  summary: 'Valid signup request',
                  value: {
                    email: 'user@example.com',
                    name: 'John Doe',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'User created successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthSuccessResponse' },
                example: {
                  domain: 'auth',
                  method: 'POST',
                  message:
                    'User created successfully. Please check your email for temporary password.',
                },
              },
            },
          },
          400: {
            description: 'Invalid request (validation error)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                example: {
                  error: 'Bad Request',
                  message: 'Invalid signup request',
                  details: [
                    {
                      field: 'email',
                      message: 'must match format "email"',
                    },
                  ],
                },
              },
            },
          },
          409: {
            description: 'User already exists',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                example: {
                  error: 'Conflict',
                  message: 'An account with this email already exists',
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
    '/api/v1/auth/forgot-password': {
      post: {
        summary: 'Forgot password',
        description:
          'Request password reset code (action: request) or confirm password reset with code (action: confirm)',
        tags: ['Authentication'],
        operationId: 'forgotPassword',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ForgotPasswordRequest',
              },
              examples: {
                requestCode: {
                  summary: 'Request password reset code',
                  value: {
                    action: 'request',
                    email: 'user@example.com',
                  },
                },
                confirmReset: {
                  summary: 'Confirm password reset with code',
                  value: {
                    action: 'confirm',
                    email: 'user@example.com',
                    code: '123456',
                    newPassword: 'NewSecureP@ssw0rd',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Password reset successful',
            content: {
              'application/json': {
                schema: {
                  oneOf: [
                    {
                      $ref: '#/components/schemas/PasswordResetRequestResponse',
                    },
                    {
                      $ref: '#/components/schemas/AuthSuccessResponse',
                    },
                  ],
                },
                examples: {
                  requestSent: {
                    summary: 'Reset code sent',
                    value: {
                      domain: 'auth',
                      method: 'POST',
                      message: 'Password reset code sent to your email',
                      username: 'user@example.com',
                    },
                  },
                  resetConfirmed: {
                    summary: 'Password reset confirmed',
                    value: {
                      domain: 'auth',
                      method: 'POST',
                      message: 'Password reset successful',
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Invalid request or password requirements not met',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                examples: {
                  validationError: {
                    summary: 'Validation error',
                    value: {
                      error: 'Bad Request',
                      message: 'Invalid password reset request',
                      details: [
                        {
                          field: 'email',
                          message: 'must match format "email"',
                        },
                      ],
                    },
                  },
                  invalidPassword: {
                    summary: 'Invalid password',
                    value: {
                      error: 'Bad Request',
                      message: 'Password does not meet requirements',
                    },
                  },
                },
              },
            },
          },
          404: {
            description: 'User not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                example: {
                  error: 'Not Found',
                  message: 'User not found with this email address',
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
      SignupRequest: {
        type: 'object',
        required: ['email', 'name'],
        properties: {
          email: {
            type: 'string',
            format: 'email',
            description: "User's email address",
            example: 'user@example.com',
          },
          name: {
            type: 'string',
            minLength: 1,
            maxLength: 100,
            description: "User's full name",
            example: 'John Doe',
          },
        },
      },
      ForgotPasswordRequest: {
        type: 'object',
        required: ['action', 'email'],
        properties: {
          action: {
            type: 'string',
            enum: ['request', 'confirm'],
            description:
              'Action type: "request" to send reset code, "confirm" to reset password',
            example: 'request',
          },
          email: {
            type: 'string',
            format: 'email',
            description: "User's email address",
            example: 'user@example.com',
          },
          code: {
            type: 'string',
            description: 'Password reset code (required for action: confirm)',
            example: '123456',
          },
          newPassword: {
            type: 'string',
            format: 'password',
            minLength: 8,
            description:
              'New password (required for action: confirm). Must meet Cognito password requirements.',
            example: 'NewSecureP@ssw0rd',
          },
        },
      },
      AuthSuccessResponse: {
        type: 'object',
        required: ['domain', 'method', 'message'],
        properties: {
          domain: {
            type: 'string',
            description: 'Feature domain',
            example: 'auth',
          },
          method: {
            type: 'string',
            description: 'HTTP method',
            example: 'POST',
          },
          message: {
            type: 'string',
            description: 'Success message',
            example: 'User created successfully',
          },
        },
      },
      PasswordResetRequestResponse: {
        type: 'object',
        required: ['domain', 'method', 'message', 'username'],
        properties: {
          domain: {
            type: 'string',
            description: 'Feature domain',
            example: 'auth',
          },
          method: {
            type: 'string',
            description: 'HTTP method',
            example: 'POST',
          },
          message: {
            type: 'string',
            description: 'Success message',
            example: 'Password reset code sent to your email',
          },
          username: {
            type: 'string',
            description: 'Username (email) of the user',
            example: 'user@example.com',
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        required: ['error', 'message'],
        properties: {
          error: {
            type: 'string',
            description: 'Error type',
            example: 'Bad Request',
          },
          message: {
            type: 'string',
            description: 'Error message',
            example: 'Invalid request',
          },
          details: {
            type: 'array',
            description: 'Validation error details',
            items: {
              type: 'object',
              properties: {
                field: {
                  type: 'string',
                  description: 'Field name',
                },
                message: {
                  type: 'string',
                  description: 'Error message',
                },
              },
            },
          },
        },
      },
    },
  },
};
