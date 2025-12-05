/**
 * Contract Test: UserProfile Response
 * Feature: feat-users-me-endpoint
 * Purpose: Validate TypeScript contracts for UserProfile response structure
 *
 * This test validates the UserProfile interface, response examples,
 * field validation rules, and test assertion functions.
 */

import { describe, it, expect } from 'vitest';
import {
  type UserProfile,
  type GetMeSuccessResponse,
  type ErrorResponse,
  RESPONSE_EXAMPLES,
  FIELD_VALIDATION,
  EXCLUDED_FIELDS,
  TEST_ASSERTIONS,
  CONTENT_TYPES,
  CORS_HEADERS,
} from '../../specs/feat-users-me-endpoint/contracts/userProfile.response.contract';

describe('UserProfile Response Contract', () => {
  describe('UserProfile Interface', () => {
    it('should accept valid UserProfile with all fields', () => {
      const validProfile: UserProfile = {
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        email: 'test@example.com',
        name: 'Test User',
        emailVerified: true,
        createdAt: '2024-01-15T10:30:00.000Z',
        updatedAt: '2024-01-20T14:20:00.000Z',
        lastLoginAt: '2024-01-20T14:20:00.000Z',
      };

      expect(validProfile).toHaveProperty('id');
      expect(validProfile).toHaveProperty('email');
      expect(validProfile).toHaveProperty('name');
      expect(validProfile).toHaveProperty('emailVerified');
      expect(validProfile).toHaveProperty('createdAt');
      expect(validProfile).toHaveProperty('updatedAt');
      expect(validProfile).toHaveProperty('lastLoginAt');
    });

    it('should accept valid UserProfile without lastLoginAt (optional)', () => {
      const validProfile: UserProfile = {
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        email: 'test@example.com',
        name: 'Test User',
        emailVerified: false,
        createdAt: '2024-01-15T10:30:00.000Z',
        updatedAt: '2024-01-20T14:20:00.000Z',
      };

      expect(validProfile).not.toHaveProperty('lastLoginAt');
      expect(validProfile.lastLoginAt).toBeUndefined();
    });

    it('should have exactly 7 fields (6 required + 1 optional)', () => {
      const requiredFields = [
        'id',
        'email',
        'name',
        'emailVerified',
        'createdAt',
        'updatedAt',
      ];
      const optionalFields = ['lastLoginAt'];

      expect(requiredFields).toHaveLength(6);
      expect(optionalFields).toHaveLength(1);
    });
  });

  describe('GetMeSuccessResponse Structure', () => {
    it('should have statusCode 200', () => {
      const mockResponse: GetMeSuccessResponse = {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      };

      expect(mockResponse.statusCode).toBe(200);
      expect(mockResponse.headers).toBeDefined();
      expect(mockResponse.body).toBeDefined();
    });

    it('should have required headers', () => {
      const mockResponse: GetMeSuccessResponse = {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      };

      expect(mockResponse.headers['Content-Type']).toBe('application/json');
      expect(mockResponse.headers['Access-Control-Allow-Origin']).toBeDefined();
    });
  });

  describe('ErrorResponse Structure', () => {
    it('should accept 401 error response', () => {
      const error401: ErrorResponse = {
        statusCode: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: {
          error: 'Unauthorized',
        },
      };

      expect(error401.statusCode).toBe(401);
      expect(error401.body.error).toBe('Unauthorized');
    });

    it('should accept 403 error response', () => {
      const error403: ErrorResponse = {
        statusCode: 403,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: {
          error: 'Account inactive',
        },
      };

      expect(error403.statusCode).toBe(403);
      expect(error403.body.error).toBe('Account inactive');
    });

    it('should accept 404 error response', () => {
      const error404: ErrorResponse = {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: {
          error: 'User not found',
        },
      };

      expect(error404.statusCode).toBe(404);
      expect(error404.body.error).toBe('User not found');
    });

    it('should accept 500 error response', () => {
      const error500: ErrorResponse = {
        statusCode: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: {
          error: 'Internal server error',
        },
      };

      expect(error500.statusCode).toBe(500);
      expect(error500.body.error).toBe('Internal server error');
    });
  });

  describe('RESPONSE_EXAMPLES', () => {
    it('should have SUCCESS example', () => {
      expect(RESPONSE_EXAMPLES.SUCCESS).toBeDefined();
      expect(RESPONSE_EXAMPLES.SUCCESS.statusCode).toBe(200);
      expect(RESPONSE_EXAMPLES.SUCCESS.body).toHaveProperty('id');
      expect(RESPONSE_EXAMPLES.SUCCESS.body).toHaveProperty('email');
      expect(RESPONSE_EXAMPLES.SUCCESS.body).toHaveProperty('lastLoginAt');
    });

    it('should have SUCCESS_NEW_USER example without lastLoginAt', () => {
      expect(RESPONSE_EXAMPLES.SUCCESS_NEW_USER).toBeDefined();
      expect(RESPONSE_EXAMPLES.SUCCESS_NEW_USER.statusCode).toBe(200);
      expect(RESPONSE_EXAMPLES.SUCCESS_NEW_USER.body).not.toHaveProperty(
        'lastLoginAt'
      );
    });

    it('should have error examples for all status codes', () => {
      expect(RESPONSE_EXAMPLES.UNAUTHORIZED_NO_TOKEN).toBeDefined();
      expect(RESPONSE_EXAMPLES.UNAUTHORIZED_NO_TOKEN.statusCode).toBe(401);

      expect(RESPONSE_EXAMPLES.UNAUTHORIZED_INVALID_JWT).toBeDefined();
      expect(RESPONSE_EXAMPLES.UNAUTHORIZED_INVALID_JWT.statusCode).toBe(401);

      expect(RESPONSE_EXAMPLES.FORBIDDEN_INACTIVE).toBeDefined();
      expect(RESPONSE_EXAMPLES.FORBIDDEN_INACTIVE.statusCode).toBe(403);

      expect(RESPONSE_EXAMPLES.NOT_FOUND).toBeDefined();
      expect(RESPONSE_EXAMPLES.NOT_FOUND.statusCode).toBe(404);

      expect(RESPONSE_EXAMPLES.INTERNAL_ERROR).toBeDefined();
      expect(RESPONSE_EXAMPLES.INTERNAL_ERROR.statusCode).toBe(500);
    });
  });

  describe('FIELD_VALIDATION', () => {
    it('should define validation rules for all UserProfile fields', () => {
      expect(FIELD_VALIDATION.id).toBeDefined();
      expect(FIELD_VALIDATION.id.type).toBe('string');
      expect(FIELD_VALIDATION.id.format).toBe('uuid');
      expect(FIELD_VALIDATION.id.required).toBe(true);

      expect(FIELD_VALIDATION.email).toBeDefined();
      expect(FIELD_VALIDATION.email.type).toBe('string');
      expect(FIELD_VALIDATION.email.format).toBe('email');
      expect(FIELD_VALIDATION.email.required).toBe(true);

      expect(FIELD_VALIDATION.name).toBeDefined();
      expect(FIELD_VALIDATION.name.type).toBe('string');
      expect(FIELD_VALIDATION.name.minLength).toBe(1);
      expect(FIELD_VALIDATION.name.maxLength).toBe(255);
      expect(FIELD_VALIDATION.name.required).toBe(true);

      expect(FIELD_VALIDATION.emailVerified).toBeDefined();
      expect(FIELD_VALIDATION.emailVerified.type).toBe('boolean');
      expect(FIELD_VALIDATION.emailVerified.required).toBe(true);

      expect(FIELD_VALIDATION.createdAt).toBeDefined();
      expect(FIELD_VALIDATION.createdAt.type).toBe('string');
      expect(FIELD_VALIDATION.createdAt.format).toBe('date-time');
      expect(FIELD_VALIDATION.createdAt.required).toBe(true);

      expect(FIELD_VALIDATION.updatedAt).toBeDefined();
      expect(FIELD_VALIDATION.updatedAt.type).toBe('string');
      expect(FIELD_VALIDATION.updatedAt.format).toBe('date-time');
      expect(FIELD_VALIDATION.updatedAt.required).toBe(true);

      expect(FIELD_VALIDATION.lastLoginAt).toBeDefined();
      expect(FIELD_VALIDATION.lastLoginAt.type).toBe('string');
      expect(FIELD_VALIDATION.lastLoginAt.format).toBe('date-time');
      expect(FIELD_VALIDATION.lastLoginAt.required).toBe(false);
      expect(FIELD_VALIDATION.lastLoginAt.nullable).toBe(true);
    });
  });

  describe('EXCLUDED_FIELDS', () => {
    it('should define status as excluded field', () => {
      expect(EXCLUDED_FIELDS.status).toBeDefined();
      expect(EXCLUDED_FIELDS.status.reason).toContain('Internal use only');
    });

    it('should define userPoolId as excluded field', () => {
      expect(EXCLUDED_FIELDS.userPoolId).toBeDefined();
      expect(EXCLUDED_FIELDS.userPoolId.reason).toContain('Internal use only');
    });

    it('should have exactly 2 excluded fields', () => {
      const excludedFieldKeys = Object.keys(EXCLUDED_FIELDS);
      expect(excludedFieldKeys).toHaveLength(2);
      expect(excludedFieldKeys).toContain('status');
      expect(excludedFieldKeys).toContain('userPoolId');
    });
  });

  describe('TEST_ASSERTIONS', () => {
    describe('validateSuccessResponse', () => {
      it('should return true for valid success response', () => {
        const validResponse = {
          statusCode: 200,
          body: {
            id: 'test-id',
            email: 'test@example.com',
            name: 'Test User',
            emailVerified: true,
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            lastLoginAt: '2024-01-01T00:00:00.000Z',
          },
        };

        expect(TEST_ASSERTIONS.validateSuccessResponse(validResponse)).toBe(
          true
        );
      });

      it('should return true for valid response without lastLoginAt', () => {
        const validResponse = {
          statusCode: 200,
          body: {
            id: 'test-id',
            email: 'test@example.com',
            name: 'Test User',
            emailVerified: true,
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
          },
        };

        expect(TEST_ASSERTIONS.validateSuccessResponse(validResponse)).toBe(
          true
        );
      });

      it('should return false for response with wrong status code', () => {
        const invalidResponse = {
          statusCode: 404,
          body: {
            id: 'test-id',
            email: 'test@example.com',
            name: 'Test User',
            emailVerified: true,
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
          },
        };

        expect(TEST_ASSERTIONS.validateSuccessResponse(invalidResponse)).toBe(
          false
        );
      });

      it('should return false for response missing required fields', () => {
        const invalidResponse = {
          statusCode: 200,
          body: {
            id: 'test-id',
            email: 'test@example.com',
            // missing name, emailVerified, timestamps
          },
        };

        expect(TEST_ASSERTIONS.validateSuccessResponse(invalidResponse)).toBe(
          false
        );
      });
    });

    describe('validateErrorResponse', () => {
      it('should return true for 401 error response', () => {
        const errorResponse = {
          statusCode: 401,
          body: {
            error: 'Unauthorized',
          },
        };

        expect(TEST_ASSERTIONS.validateErrorResponse(errorResponse)).toBe(true);
      });

      it('should return true for 403 error response', () => {
        const errorResponse = {
          statusCode: 403,
          body: {
            error: 'Account inactive',
          },
        };

        expect(TEST_ASSERTIONS.validateErrorResponse(errorResponse)).toBe(true);
      });

      it('should return true for 404 error response', () => {
        const errorResponse = {
          statusCode: 404,
          body: {
            error: 'User not found',
          },
        };

        expect(TEST_ASSERTIONS.validateErrorResponse(errorResponse)).toBe(true);
      });

      it('should return true for 500 error response', () => {
        const errorResponse = {
          statusCode: 500,
          body: {
            error: 'Internal server error',
          },
        };

        expect(TEST_ASSERTIONS.validateErrorResponse(errorResponse)).toBe(true);
      });

      it('should return false for success status code', () => {
        const invalidResponse = {
          statusCode: 200,
          body: {
            error: 'This should not happen',
          },
        };

        expect(TEST_ASSERTIONS.validateErrorResponse(invalidResponse)).toBe(
          false
        );
      });

      it('should return false if error field is missing', () => {
        const invalidResponse = {
          statusCode: 404,
          body: {},
        };

        expect(TEST_ASSERTIONS.validateErrorResponse(invalidResponse)).toBe(
          false
        );
      });
    });

    describe('validateNoSensitiveFields', () => {
      it('should return true when no sensitive fields present', () => {
        const safeBody = {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        };

        expect(TEST_ASSERTIONS.validateNoSensitiveFields(safeBody)).toBe(true);
      });

      it('should return false if status field is present', () => {
        const unsafeBody = {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
          status: 'active', // SENSITIVE FIELD
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        };

        expect(TEST_ASSERTIONS.validateNoSensitiveFields(unsafeBody)).toBe(
          false
        );
      });

      it('should return false if userPoolId field is present', () => {
        const unsafeBody = {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
          userPoolId: 'us-east-1_ABC123', // SENSITIVE FIELD
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        };

        expect(TEST_ASSERTIONS.validateNoSensitiveFields(unsafeBody)).toBe(
          false
        );
      });

      it('should return false if both sensitive fields are present', () => {
        const unsafeBody = {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
          status: 'active', // SENSITIVE
          userPoolId: 'us-east-1_ABC123', // SENSITIVE
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        };

        expect(TEST_ASSERTIONS.validateNoSensitiveFields(unsafeBody)).toBe(
          false
        );
      });
    });
  });

  describe('CONTENT_TYPES', () => {
    it('should define JSON content type', () => {
      expect(CONTENT_TYPES.JSON).toBe('application/json');
    });

    it('should define TEXT content type', () => {
      expect(CONTENT_TYPES.TEXT).toBe('text/plain');
    });
  });

  describe('CORS_HEADERS', () => {
    it('should define CORS allow origin header', () => {
      expect(CORS_HEADERS['Access-Control-Allow-Origin']).toBe('*');
    });

    it('should define CORS allow methods header', () => {
      expect(CORS_HEADERS['Access-Control-Allow-Methods']).toContain('GET');
      expect(CORS_HEADERS['Access-Control-Allow-Methods']).toContain('OPTIONS');
    });

    it('should define CORS allow headers', () => {
      expect(CORS_HEADERS['Access-Control-Allow-Headers']).toContain(
        'Content-Type'
      );
      expect(CORS_HEADERS['Access-Control-Allow-Headers']).toContain(
        'Authorization'
      );
    });
  });
});
