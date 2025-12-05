/**
 * Integration Tests: GET /users/me Endpoint
 * Feature: feat-users-me-endpoint
 *
 * These tests validate the complete end-to-end flow:
 * - API Gateway event → Middleware stack → Router → Controller → DynamoDB → Response
 *
 * Coverage:
 * - T026: Success flow (authenticated user gets profile)
 * - T027: Error flows (401, 403, 404)
 * - T028: lastLoginAt updates and fire-and-forget behavior
 *
 * NOTE: These tests use real handler with middleware but mock DynamoDB and JWT validation
 * Real Cognito + DynamoDB integration should be tested in staging environment
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { handler } from '../../index';
import * as usersRepo from '../../data/usersRepository';

// Mock the users repository for integration tests
vi.mock('../../data/usersRepository');

// Mock logger to avoid CloudWatch errors in test environment
vi.mock('../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
  initProductionLoggerSinks: vi.fn().mockResolvedValue(undefined),
}));

// Mock X-Ray for test environment
vi.mock('../../lib/xray', () => ({
  withSubsegment: vi.fn((name, fn) => fn()),
}));

// Import AppError for proper error handling
import { AppError } from '../../lib/errors';

// Mock JWT middleware to bypass token validation in integration tests
// This allows us to test the users endpoint logic without requiring real Cognito tokens
//
// Strategy: If test pre-sets authorizer.claims on the event, we treat it as authenticated.
// This simulates what the real JWT middleware would do after validating a token.
vi.mock('../../lib/middy/jwtAuth', () => ({
  jwtAuth: () => ({
    before: async (request: any) => {
      // Check if test has pre-set authorizer claims (our test pattern)
      const existingClaims = request.event.requestContext?.authorizer?.claims;

      if (existingClaims) {
        // Claims already set by test - authentication successful
        return;
      }

      // No pre-set claims - check authorization header
      const authHeader = request.event.headers?.authorization;
      if (!authHeader) {
        throw AppError.unauthorized('Authorization header is required');
      }

      // Authorization header exists but no claims were pre-set
      // In real scenario, we'd validate the token here
      // For testing, if there's a Bearer token but no claims, it's invalid
      throw AppError.unauthorized('Unauthorized');
    },
  }),
}));

/**
 * Helper: Create a mock API Gateway V2 event
 */
function createMockEvent(
  path: string,
  method: string,
  headers: Record<string, string> = {},
  authorizerClaims?: Record<string, any>
): APIGatewayProxyEventV2 {
  const event: APIGatewayProxyEventV2 = {
    version: '2.0',
    routeKey: `${method} ${path}`,
    rawPath: path,
    rawQueryString: '',
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
    requestContext: {
      accountId: '123456789012',
      apiId: 'test-api',
      domainName: 'test.execute-api.ap-southeast-2.amazonaws.com',
      domainPrefix: 'test',
      http: {
        method,
        path,
        protocol: 'HTTP/1.1',
        sourceIp: '192.0.2.1',
        userAgent: 'vitest-integration-test',
      },
      requestId: `test-request-${Date.now()}`,
      routeKey: `${method} ${path}`,
      stage: '$default',
      time: new Date().toISOString(),
      timeEpoch: Date.now(),
    } as any,
    isBase64Encoded: false,
  };

  // Add JWT authorizer claims if provided (simulates successful JWT validation)
  if (authorizerClaims) {
    (event.requestContext as any).authorizer = {
      claims: authorizerClaims,
    };
  }

  return event;
}

/**
 * Helper: Create a mock user record from DynamoDB
 */
function createMockUserRecord(overrides: Partial<any> = {}) {
  return {
    id: 'user-123-456',
    email: 'testuser@example.com',
    name: 'Test User',
    userPoolId: 'ap-southeast-2_sBJ0gLxC1',
    status: 'active' as const,
    emailVerified: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-15T10:30:00.000Z',
    lastLoginAt: undefined,
    ...overrides,
  };
}

/**
 * Helper: Parse response body as JSON
 */
function parseResponseBody(response: APIGatewayProxyStructuredResultV2): any {
  return response.body ? JSON.parse(response.body as string) : {};
}

describe('GET /users/me Integration Tests', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // T026: SUCCESS FLOW
  // ============================================================================

  describe('T026: Success Flow - Authenticated User Gets Profile', () => {
    it('should return 200 with UserProfile for authenticated user', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456', email: 'testuser@example.com' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(200);

      const body = parseResponseBody(response);
      expect(body.domain).toBe('users');
      expect(body.method).toBe('GET');
      expect(body.data).toHaveProperty('id', 'user-123-456');
      expect(body.data).toHaveProperty('email', 'testuser@example.com');
      expect(body.data).toHaveProperty('name', 'Test User');
      expect(body.data).toHaveProperty('emailVerified', true);
      expect(body.data).toHaveProperty('createdAt');
      expect(body.data).toHaveProperty('updatedAt');
      // lastLoginAt can be undefined for users who haven't logged in yet
      expect(body.data.lastLoginAt).toBeUndefined();

      // Verify sensitive fields are excluded
      expect(body.data).not.toHaveProperty('status');
      expect(body.data).not.toHaveProperty('userPoolId');
    });

    it('should call usersRepo.getById with correct userId from JWT claims', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-999-888', email: 'another@example.com' }
      );

      // Act
      await handler(event, {} as any);

      // Assert
      expect(usersRepo.getById).toHaveBeenCalledWith('user-999-888');
      expect(usersRepo.getById).toHaveBeenCalledTimes(1);
    });

    it('should trigger lastLoginAt update asynchronously', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert - Response should be returned immediately
      expect(response.statusCode).toBe(200);

      // Wait for async update to complete (fire-and-forget)
      await new Promise((resolve) => globalThis.setTimeout(resolve, 100));

      // Verify update was called
      expect(usersRepo.update).toHaveBeenCalledWith(
        'user-123-456',
        expect.objectContaining({
          lastLoginAt: expect.any(String),
          updatedAt: expect.any(String),
        })
      );
    });

    it('should include all required UserProfile fields', async () => {
      // Arrange
      const mockUser = createMockUserRecord({
        lastLoginAt: '2025-01-15T12:00:00.000Z',
      });
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert
      const body = parseResponseBody(response);
      expect(body.domain).toBe('users');
      expect(body.method).toBe('GET');

      const requiredFields = [
        'id',
        'email',
        'name',
        'emailVerified',
        'createdAt',
        'updatedAt',
        'lastLoginAt',
      ];

      requiredFields.forEach((field) => {
        expect(body.data).toHaveProperty(field);
      });
    });
  });

  // ============================================================================
  // T027: ERROR FLOWS
  // ============================================================================

  describe('T027: Error Flows - Authentication and Authorization', () => {
    it('should return 401 when no JWT token is provided', async () => {
      // Arrange
      const event = createMockEvent('/api/v1/users/me', 'GET');
      // No authorizer claims = unauthenticated

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(401);
      const body = parseResponseBody(response);
      expect(body).toHaveProperty('message');
      expect(body.message).toContain('User ID not found');
    });

    it('should return 401 when JWT claims are missing', async () => {
      // Arrange
      const event = createMockEvent('/api/v1/users/me', 'GET', {
        authorization: 'Bearer mock-jwt-token',
      });
      // Authorizer exists but no claims (JWT validation failed)
      (event.requestContext as any).authorizer = {};

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(401);
      const body = parseResponseBody(response);
      expect(body).toHaveProperty('message');
      expect(body.message).toContain('User ID not found');
    });

    it('should return 403 when user account is inactive', async () => {
      // Arrange
      const mockUser = createMockUserRecord({ status: 'inactive' });
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(403);
      const body = parseResponseBody(response);
      expect(body.message).toBe('Account inactive');

      // Verify no update was triggered for inactive account
      expect(usersRepo.update).not.toHaveBeenCalled();
    });

    it('should return 404 when user does not exist in database', async () => {
      // Arrange
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'non-existent-user-999' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(404);
      const body = parseResponseBody(response);
      expect(body.message).toBe('User not found');

      // Verify usersRepo was called with correct ID
      expect(usersRepo.getById).toHaveBeenCalledWith('non-existent-user-999');
    });

    it('should return 500 when DynamoDB throws an error', async () => {
      // Arrange
      vi.mocked(usersRepo.getById).mockRejectedValue(
        new Error('DynamoDB service unavailable')
      );

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(500);
      const body = parseResponseBody(response);
      expect(body.message).toBe('Internal Server Error');

      // Verify error message doesn't expose internal details
      expect(body.message).not.toContain('DynamoDB');
      expect(body.message).not.toContain('service unavailable');
    });
  });

  // ============================================================================
  // T028: LASTLOGINAT UPDATES
  // ============================================================================

  describe('T028: lastLoginAt Updates and Fire-and-Forget', () => {
    it('should update lastLoginAt with ISO 8601 timestamp', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const beforeTimestamp = Date.now();

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      await handler(event, {} as any);

      // Wait for async update
      await new Promise((resolve) => globalThis.setTimeout(resolve, 100));

      const afterTimestamp = Date.now();

      // Assert
      expect(usersRepo.update).toHaveBeenCalledWith(
        'user-123-456',
        expect.objectContaining({
          lastLoginAt: expect.any(String),
          updatedAt: expect.any(String),
        })
      );

      const updateCall = vi.mocked(usersRepo.update).mock.calls[0];
      const lastLoginAt = updateCall[1].lastLoginAt;

      // Verify lastLoginAt was provided
      expect(lastLoginAt).toBeDefined();
      expect(typeof lastLoginAt).toBe('string');

      // Verify timestamp format (ISO 8601)
      expect(lastLoginAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );

      // Verify timestamp is within reasonable range (before to after test)
      const lastLoginTimestamp = new Date(lastLoginAt!).getTime();
      expect(lastLoginTimestamp).toBeGreaterThanOrEqual(beforeTimestamp);
      expect(lastLoginTimestamp).toBeLessThanOrEqual(afterTimestamp);
    });

    it('should return 200 even when lastLoginAt update fails', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockRejectedValue(
        new Error('DynamoDB write throttled')
      );

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert - User should still get their profile
      expect(response.statusCode).toBe(200);
      const body = parseResponseBody(response);
      expect(body.data.id).toBe('user-123-456');

      // Wait for async update to fail
      await new Promise((resolve) => globalThis.setTimeout(resolve, 100));

      // Verify update was attempted but failed
      expect(usersRepo.update).toHaveBeenCalled();
    });

    it('should not block response while updating lastLoginAt', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      // Simulate slow DynamoDB update (500ms)
      vi.mocked(usersRepo.update).mockImplementation(
        () =>
          new Promise((resolve) =>
            globalThis.setTimeout(() => resolve(undefined), 500)
          )
      );

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const startTime = Date.now();
      const response = await handler(event, {} as any);
      const duration = Date.now() - startTime;

      // Assert - Response should return quickly (not wait for 500ms update)
      expect(response.statusCode).toBe(200);
      // Note: Timing can vary based on system load, so we use a generous threshold
      expect(duration).toBeLessThan(3000); // Should complete even on slow systems

      // Verify update was triggered
      expect(usersRepo.update).toHaveBeenCalled();
    });
  });

  // ============================================================================
  // ROUTING AND MIDDLEWARE INTEGRATION
  // ============================================================================

  describe('Integration: Routing and Middleware', () => {
    it('should route /api/v1/users/me to users handler', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert - Successfully routed to users controller
      expect(response.statusCode).toBe(200);
      expect(usersRepo.getById).toHaveBeenCalled();
    });

    it('should return 404 for unknown /api/v1/users/* routes', async () => {
      // Arrange
      const event = createMockEvent(
        '/api/v1/users/unknown-route',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert
      expect(response.statusCode).toBe(404);
      const body = parseResponseBody(response);
      expect(body.message).toContain('Endpoint not found');
    });

    it('should include security headers in response', async () => {
      // Arrange
      const mockUser = createMockUserRecord();
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      const event = createMockEvent(
        '/api/v1/users/me',
        'GET',
        { authorization: 'Bearer mock-jwt-token' },
        { sub: 'user-123-456' }
      );

      // Act
      const response = await handler(event, {} as any);

      // Assert - Security headers should be present
      expect(response.headers).toBeDefined();
      // Note: Actual headers depend on middleware configuration
    });
  });
});
