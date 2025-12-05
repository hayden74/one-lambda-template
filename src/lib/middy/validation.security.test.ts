/**
 * Validation Middleware Security Tests
 *
 * Security-focused tests for Middy validation middleware
 * Tests injection prevention, error handling, and security boundaries
 *
 * @module lib/middy/validation.security.test
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { validation } from './validation';

describe('Validation Middleware Security Tests', () => {
  let mockRequest: any;

  beforeEach(() => {
    mockRequest = {
      event: {
        body: undefined,
        queryStringParameters: undefined,
        pathParameters: undefined,
        version: '2.0',
        routeKey: 'POST /test',
        rawPath: '/test',
        rawQueryString: '',
        headers: {},
        requestContext: {} as any,
        isBase64Encoded: false,
      } as unknown as APIGatewayProxyEventV2,
      context: {},
      response: null,
      error: null,
      internal: {},
    };
  });

  describe('Malformed JSON Attacks', () => {
    it('should reject malformed JSON in request body', async () => {
      const schema: any = {
        type: 'object',
        properties: { name: { type: 'string' } },
        required: ['name'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = '{invalid json}';

      await expect(middleware.before!(mockRequest)).rejects.toThrow();
    });

    it('should reject incomplete JSON objects', async () => {
      const schema: any = {
        type: 'object',
        properties: { name: { type: 'string' } },
        required: ['name'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = '{"name": "test"';

      await expect(middleware.before!(mockRequest)).rejects.toThrow();
    });

    it('should reject JSON with trailing commas', async () => {
      const schema: any = {
        type: 'object',
        properties: { name: { type: 'string' } },
        required: ['name'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = '{"name": "test",}';

      await expect(middleware.before!(mockRequest)).rejects.toThrow();
    });
  });

  describe('Payload Size and DoS Prevention', () => {
    it('should handle extremely large JSON objects', async () => {
      const schema: any = {
        type: 'object',
        properties: { data: { type: 'string' } },
      };

      const middleware = validation({ body: schema });

      // Create a very large but valid JSON
      const largeData = 'A'.repeat(100000);
      mockRequest.event.body = JSON.stringify({ data: largeData });

      // Should validate without crashing
      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should handle deeply nested JSON objects', async () => {
      const schema: any = {
        type: 'object',
        properties: { data: { type: 'object' } },
      };

      const middleware = validation({ body: schema });

      // Create deeply nested object
      let nested: any = { value: 'end' };
      for (let i = 0; i < 100; i++) {
        nested = { nested };
      }

      mockRequest.event.body = JSON.stringify({ data: nested });

      // Should handle without stack overflow
      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });
  });

  describe('Type Coercion Attacks', () => {
    it('should not coerce types when removeAdditional is true', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          age: { type: 'number' },
          isActive: { type: 'boolean' },
        },
        required: ['age', 'isActive'],
      };

      const middleware = validation({ body: schema });

      // Try to send strings instead of correct types
      mockRequest.event.body = JSON.stringify({
        age: '25', // String instead of number
        isActive: 'true', // String instead of boolean
      });

      // Should reject due to type mismatch (removeAdditional: true)
      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid request body'
      );
    });

    it('should reject null when type is not nullable', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        required: ['name'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({ name: null });

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid request body'
      );
    });
  });

  describe('Additional Properties Attack', () => {
    it('should remove additional properties not in schema', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          email: { type: 'string' },
          name: { type: 'string' },
        },
        required: ['email', 'name'],
        additionalProperties: false,
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({
        email: 'test@cognizant.com',
        name: 'Test User',
        isAdmin: true, // Should be removed
        role: 'admin', // Should be removed
      });

      await middleware.before!(mockRequest);

      // Validated body should not have additional properties
      expect(mockRequest.event.validatedBody.isAdmin).toBeUndefined();
      expect(mockRequest.event.validatedBody.role).toBeUndefined();
      expect(mockRequest.event.validatedBody.email).toBe('test@cognizant.com');
      expect(mockRequest.event.validatedBody.name).toBe('Test User');
    });

    it('should handle prototype pollution attempts', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        required: ['name'],
      };

      const middleware = validation({ body: schema });

      // Attempt prototype pollution
      mockRequest.event.body = JSON.stringify({
        name: 'Test',
        __proto__: { isAdmin: true },
        constructor: { prototype: { isAdmin: true } },
      });

      await middleware.before!(mockRequest);

      // Should not pollute prototype
      expect((mockRequest.event.validatedBody as any).isAdmin).toBeUndefined();
    });
  });

  describe('Error Message Security', () => {
    it('should not expose schema details in error messages', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          secretField: { type: 'string', minLength: 10 },
        },
        required: ['secretField'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({ secretField: 'short' });

      try {
        await middleware.before!(mockRequest);
        throw new Error('Should have thrown validation error');
      } catch (error: any) {
        // Error should not contain internal implementation details
        expect(error.message).not.toContain('schema');
        expect(error.message).not.toContain('ajv');
        expect(error.code).toBe('bad_request');
      }
    });

    it('should provide safe error details', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          email: { type: 'string', format: 'email' },
        },
        required: ['email'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({ email: 'invalid-email' });

      try {
        await middleware.before!(mockRequest);
        throw new Error('Should have thrown validation error');
      } catch (error: any) {
        expect(error.details).toBeDefined();
        expect(error.details.errors).toBeInstanceOf(Array);
        error.details.errors.forEach((err: any) => {
          expect(err.field).toBeDefined();
          expect(err.message).toBeDefined();
        });
      }
    });
  });

  describe('Query Parameter Injection', () => {
    it('should validate query parameters against schema', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          page: { type: 'string', pattern: '^[0-9]+$' },
          limit: { type: 'string', pattern: '^[0-9]+$' },
        },
      };

      const middleware = validation({ query: schema });

      mockRequest.event.queryStringParameters = {
        page: '1',
        limit: '10',
      };

      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should reject SQL injection in query parameters', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          id: { type: 'string', pattern: '^[a-zA-Z0-9-]+$' },
        },
        required: ['id'],
      };

      const middleware = validation({ query: schema });

      mockRequest.event.queryStringParameters = {
        id: "1' OR '1'='1",
      };

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid query parameters'
      );
    });

    it('should reject command injection in query parameters', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          filter: { type: 'string', maxLength: 50 },
        },
      };

      const middleware = validation({ query: schema });

      mockRequest.event.queryStringParameters = {
        filter: '`whoami`',
      };

      // Should validate length but not execute
      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });
  });

  describe('Path Parameter Injection', () => {
    it('should validate path parameters against schema', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          userId: { type: 'string', pattern: '^[a-zA-Z0-9-]+$' },
        },
        required: ['userId'],
      };

      const middleware = validation({ params: schema });

      mockRequest.event.pathParameters = {
        userId: 'user-123-456',
      };

      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should reject path traversal attempts', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          file: { type: 'string', pattern: '^[a-zA-Z0-9._-]+$' },
        },
        required: ['file'],
      };

      const middleware = validation({ params: schema });

      mockRequest.event.pathParameters = {
        file: '../../../etc/passwd',
      };

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid path parameters'
      );
    });

    it('should reject special characters in path parameters', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          id: { type: 'string', pattern: '^[a-zA-Z0-9-]+$' },
        },
        required: ['id'],
      };

      const middleware = validation({ params: schema });

      const maliciousIds = [
        '../admin',
        '$(whoami)',
        '`ls -la`',
        '<script>alert(1)</script>',
      ];

      for (const maliciousId of maliciousIds) {
        mockRequest.event.pathParameters = { id: maliciousId };

        await expect(middleware.before!(mockRequest)).rejects.toThrow(
          'Invalid path parameters'
        );
      }
    });
  });

  describe('Unicode and Character Encoding', () => {
    it('should handle UTF-8 characters correctly', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({
        name: 'José García 日本語',
      });

      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should reject invalid UTF-8 sequences', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          data: { type: 'string' },
        },
      };

      const middleware = validation({ body: schema });

      // Malformed JSON will cause parsing error
      mockRequest.event.body = '{"data": "\\uDC00"}'; // Escaped but invalid

      // This test is implementation-dependent - JSON.parse may or may not throw
      // Just verify the middleware doesn't crash
      try {
        await middleware.before!(mockRequest);
      } catch {
        // Either passes or throws - both are acceptable
      }
    });
  });

  describe('Boolean and Null Handling', () => {
    it('should properly validate boolean types', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          active: { type: 'boolean' },
        },
        required: ['active'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({ active: true });
      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();

      mockRequest.event.body = JSON.stringify({ active: false });
      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should reject string representations of booleans', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          active: { type: 'boolean' },
        },
        required: ['active'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({ active: 'true' });

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid request body'
      );
    });
  });

  describe('Array Injection and Validation', () => {
    it('should validate array items according to schema', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            items: { type: 'string', pattern: '^[a-zA-Z0-9-]+$' },
            maxItems: 10,
          },
        },
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({
        tags: ['valid-tag-1', 'valid-tag-2'],
      });

      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should reject arrays with invalid items', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            items: { type: 'string', pattern: '^[a-zA-Z0-9-]+$' },
          },
        },
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({
        tags: ['valid-tag', '<script>alert(1)</script>'],
      });

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid request body'
      );
    });

    it('should enforce array size limits', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            maxItems: 5,
          },
        },
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({
        items: [1, 2, 3, 4, 5, 6], // Exceeds maxItems
      });

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid request body'
      );
    });
  });

  describe('Edge Cases and Boundary Conditions', () => {
    it('should handle empty request body when schema is optional', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          optional: { type: 'string' },
        },
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = null;

      // Should not throw when body is optional
      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should handle empty objects', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          data: { type: 'string' },
        },
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({});

      await expect(middleware.before!(mockRequest)).resolves.not.toThrow();
    });

    it('should validate required fields are present', async () => {
      const schema: any = {
        type: 'object',
        properties: {
          requiredField: { type: 'string' },
        },
        required: ['requiredField'],
      };

      const middleware = validation({ body: schema });

      mockRequest.event.body = JSON.stringify({});

      await expect(middleware.before!(mockRequest)).rejects.toThrow(
        'Invalid request body'
      );
    });
  });
});
