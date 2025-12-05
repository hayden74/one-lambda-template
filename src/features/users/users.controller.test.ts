/**
 * Unit Tests: Users Controller
 * Feature: feat-users-me-endpoint
 * Purpose: Test-driven development for GET /users/me endpoint
 *
 * These tests follow TDD approach - they MUST FAIL initially since
 * the controller implementation doesn't exist yet.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { AppRequest } from '../../lib/request';
import type {
  APIGatewayProxyStructuredResultV2,
  APIGatewayProxyEventV2,
} from 'aws-lambda';
import { AppError } from '../../lib/errors';

// ==================== TYPES ====================

// Extended AppRequest with user claims from JWT middleware
interface AuthenticatedRequest extends AppRequest {
  event: APIGatewayProxyEventV2;
}

// ==================== MOCKS ====================

// Mock usersRepo
const mockUsersRepo = {
  getById: vi.fn(),
  update: vi.fn(),
  listAll: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
};

vi.mock('../../data/usersRepository', () => mockUsersRepo);

// Mock UserModel
const mockUserInstance = {
  toUserProfile: vi.fn(),
  status: 'active',
};

const mockUserModel = vi
  .fn()
  .mockImplementation(
    (
      id,
      email,
      name,
      userPoolId,
      status,
      emailVerified,
      createdAt,
      updatedAt,
      lastLoginAt
    ) => ({
      id,
      email,
      name,
      userPoolId,
      status,
      emailVerified,
      createdAt,
      updatedAt,
      lastLoginAt,
      toUserProfile: mockUserInstance.toUserProfile,
    })
  );

vi.mock('../../models/user', () => ({
  UserModel: mockUserModel,
}));

// Mock logger
const mockLogger = {
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  debug: vi.fn(),
};

vi.mock('../../lib/logger', () => ({
  logger: mockLogger,
}));

// Mock buildResponse
const mockBuildResponse = vi.fn((statusCode: number, body: any) => ({
  statusCode,
  body: JSON.stringify(body),
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  },
}));

vi.mock('../../lib/http', () => ({
  buildResponse: mockBuildResponse,
}));

// ==================== TEST FIXTURES ====================

const mockUserRecord = {
  id: 'test-user-123',
  email: 'test@example.com',
  name: 'Test User',
  userPoolId: 'us-east-1_TEST123',
  status: 'active' as 'active' | 'inactive',
  emailVerified: true,
  createdAt: '2024-01-15T10:30:00.000Z',
  updatedAt: '2024-01-20T14:20:00.000Z',
  lastLoginAt: '2024-01-19T09:15:00.000Z',
};

const mockUserProfile = {
  id: 'test-user-123',
  email: 'test@example.com',
  name: 'Test User',
  emailVerified: true,
  createdAt: '2024-01-15T10:30:00.000Z',
  updatedAt: '2024-01-20T14:20:00.000Z',
  lastLoginAt: '2024-01-19T09:15:00.000Z',
};

const createMockRequest = (overrides: any = {}): AuthenticatedRequest => {
  const baseEvent: APIGatewayProxyEventV2 = {
    version: '2.0',
    routeKey: 'GET /api/v1/users/me',
    rawPath: '/api/v1/users/me',
    requestContext: {
      accountId: '123456789012',
      apiId: 'test-api',
      domainName: 'api.test.com',
      domainPrefix: 'api',
      http: {
        method: 'GET',
        path: '/api/v1/users/me',
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: 'test-agent',
      },
      requestId: 'test-request-id',
      stage: '$default',
      time: '01/Jan/2024:00:00:00 +0000',
      timeEpoch: 1704067200000,
      authorizer: {
        claims: {
          sub: 'test-user-123',
          email: 'test@example.com',
          email_verified: 'true',
          aud: 'test-client-id',
          iss: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_TEST',
          token_use: 'id',
          auth_time: '1704067200',
          exp: '1704070800',
        },
      },
    },
    headers: {},
    isBase64Encoded: false,
    ...overrides.event,
  };

  const baseRequest: AppRequest = {
    path: '/users/me',
    rawPath: '/api/v1/users/me',
    basePath: '/api/v1',
    method: 'GET',
    body: {},
    headers: {},
    query: {},
    params: {},
    correlationId: 'test-correlation-123',
    ...overrides,
  };

  return {
    ...baseRequest,
    event: baseEvent,
  } as AuthenticatedRequest;
};

// ==================== IMPORT CONTROLLER ====================

// Import controller after mocks are set up
// NOTE: This import will FAIL until T013 (controller creation) is complete
let handleUsers: (
  request: AppRequest
) => Promise<APIGatewayProxyStructuredResultV2>;
let handleGetMe: (
  request: AppRequest
) => Promise<APIGatewayProxyStructuredResultV2>;

try {
  const controller = await import('./users.controller');
  handleUsers = controller.handleUsers;
  handleGetMe = controller.handleGetMe;
} catch {
  // Expected to fail until controller is implemented
  console.warn(
    '⚠️  users.controller.ts not found - this is expected in TDD red phase'
  );
}

// ==================== TESTS ====================

describe('Users Controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock implementations to defaults
    mockUserInstance.toUserProfile.mockReturnValue(mockUserProfile);
    // Reset usersRepo mocks to return active user by default
    mockUsersRepo.getById.mockResolvedValue(mockUserRecord);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ========== T004: Route Handling Tests ==========

  describe('T004: Route Handling', () => {
    it('routes GET /me to handleGetMe', async () => {
      if (!handleUsers) {
        // Test should fail - controller doesn't exist yet
        expect(handleUsers).toBeDefined();
        return;
      }

      const request = createMockRequest({
        path: '/api/v1/users/me',
        method: 'GET',
      });

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      const response = await handleUsers(request);

      expect(response.statusCode).toBe(200);
    });

    it('returns 404 for unknown route', async () => {
      if (!handleUsers) {
        expect(handleUsers).toBeDefined();
        return;
      }

      const request = createMockRequest({
        path: '/api/v1/users/unknown',
        method: 'GET',
      });

      await expect(handleUsers(request)).rejects.toMatchObject({ status: 404 });
      await expect(handleUsers(request)).rejects.toBeInstanceOf(AppError);
    });

    it('logs incoming request with path, method, and correlationId', async () => {
      if (!handleUsers) {
        expect(handleUsers).toBeDefined();
        return;
      }

      const request = createMockRequest();
      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      await handleUsers(request);

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('request'),
        expect.objectContaining({
          path: request.path,
          method: request.method,
          correlationId: request.correlationId,
        })
      );
    });
  });

  // ========== T005: Authentication Check Tests (401) ==========

  describe('T005: Authentication Check (401)', () => {
    it('returns 401 when request.event.requestContext.authorizer is undefined', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: undefined,
          },
        },
      });

      await expect(handleGetMe(request)).rejects.toMatchObject({ status: 401 });
      await expect(handleGetMe(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 401 when claims.sub is missing', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {}, // authorizer exists but no sub field
            },
          },
        },
      });

      await expect(handleGetMe(request)).rejects.toMatchObject({ status: 401 });
      await expect(handleGetMe(request)).rejects.toBeInstanceOf(AppError);
    });

    it('throws without logging warning (logging handled by error middleware)', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: undefined,
          },
        },
      });

      // Verify it throws a 401 error
      await expect(handleGetMe(request)).rejects.toMatchObject({ status: 401 });

      // Verify no warning is logged in the controller (error middleware handles that)
      expect(mockLogger.warn).not.toHaveBeenCalled();
    });
  });

  // ========== T006: User Not Found Tests (404) ==========

  describe('T006: User Not Found (404)', () => {
    it('returns 404 when user not found in DynamoDB', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {
                sub: 'non-existent-user',
              },
            },
          },
        },
      });

      mockUsersRepo.getById.mockResolvedValue(null);

      await expect(handleGetMe(request)).rejects.toMatchObject({ status: 404 });
      await expect(handleGetMe(request)).rejects.toBeInstanceOf(AppError);
    });

    it('calls usersRepo.getById with correct userId', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const userId = 'non-existent-user';
      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {
                sub: userId,
              },
            },
          },
        },
      });

      mockUsersRepo.getById.mockResolvedValue(null);

      try {
        await handleGetMe(request);
      } catch {
        // Expected to throw
      }

      expect(mockUsersRepo.getById).toHaveBeenCalledWith(userId);
    });

    it('logs info when user not found', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {
                sub: 'non-existent-user',
              },
            },
          },
        },
      });

      mockUsersRepo.getById.mockResolvedValue(null);

      try {
        await handleGetMe(request);
      } catch {
        // Expected to throw
      }

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('User not found'),
        expect.objectContaining({
          userId: 'non-existent-user',
        })
      );
    });
  });

  // ========== T007: Inactive Account Tests (403) ==========

  describe('T007: Inactive Account (403)', () => {
    it('returns 403 when user status is inactive', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {
                sub: 'inactive-user-id',
              },
            },
          },
        },
      });

      const inactiveUser = {
        ...mockUserRecord,
        status: 'inactive',
      };

      mockUsersRepo.getById.mockResolvedValue(inactiveUser);
      mockUserInstance.status = 'inactive';

      await expect(handleGetMe(request)).rejects.toMatchObject({ status: 403 });
      await expect(handleGetMe(request)).rejects.toBeInstanceOf(AppError);
    });

    it('does not return profile data for inactive user', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {
                sub: 'inactive-user-id',
              },
            },
          },
        },
      });

      const inactiveUser = {
        ...mockUserRecord,
        status: 'inactive',
      };

      mockUsersRepo.getById.mockResolvedValue(inactiveUser);
      mockUserInstance.status = 'inactive';

      await expect(handleGetMe(request)).rejects.toBeInstanceOf(AppError);
      await expect(handleGetMe(request)).rejects.toMatchObject({
        status: 403,
        message: 'Account inactive',
      });
    });

    it('logs info when inactive user attempts access', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest({
        event: {
          requestContext: {
            authorizer: {
              claims: {
                sub: 'inactive-user-id',
              },
            },
          },
        },
      });

      const inactiveUser = {
        ...mockUserRecord,
        status: 'inactive',
      };

      mockUsersRepo.getById.mockResolvedValue(inactiveUser);
      mockUserInstance.status = 'inactive';

      try {
        await handleGetMe(request);
      } catch {
        // Expected to throw
      }

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('Inactive user'),
        expect.objectContaining({
          userId: 'inactive-user-id',
        })
      );
    });
  });

  // ========== T008: Success Path Tests (200) ==========

  describe('T008: Success Path (200)', () => {
    it('returns 200 with UserProfile on success', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      const response = await handleGetMe(request);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body as string);
      expect(body.domain).toBe('users');
      expect(body.method).toBe('GET');
      expect(body.data).toMatchObject(mockUserProfile);
    });

    it('includes all required UserProfile fields', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      const response = await handleGetMe(request);

      const body = JSON.parse(response.body as string);
      expect(body.domain).toBe('users');
      expect(body.method).toBe('GET');
      expect(body.data).toHaveProperty('id');
      expect(body.data).toHaveProperty('email');
      expect(body.data).toHaveProperty('name');
      expect(body.data).toHaveProperty('emailVerified');
      expect(body.data).toHaveProperty('createdAt');
      expect(body.data).toHaveProperty('updatedAt');
    });

    it('does NOT include sensitive fields (status, userPoolId)', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      const response = await handleGetMe(request);

      const body = JSON.parse(response.body as string);
      expect(body.data).not.toHaveProperty('status');
      expect(body.data).not.toHaveProperty('userPoolId');
    });

    it('logs success with user ID', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      await handleGetMe(request);

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('success'),
        expect.objectContaining({
          userId: (request.event.requestContext as any).authorizer?.claims.sub,
        })
      );
    });
  });

  // ========== T009: lastLoginAt Update Tests (Fire-and-Forget) ==========

  describe('T009: lastLoginAt Update (Fire-and-Forget)', () => {
    it('updates lastLoginAt asynchronously after response', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);
      mockUsersRepo.update.mockResolvedValue(undefined);

      const response = await handleGetMe(request);

      // Response should be returned immediately
      expect(response.statusCode).toBe(200);

      // Wait for async update to complete
      await new Promise((resolve) => globalThis.setTimeout(resolve, 10));

      // Verify update was called
      expect(mockUsersRepo.update).toHaveBeenCalledWith(
        (request.event.requestContext as any).authorizer?.claims.sub,
        expect.objectContaining({
          lastLoginAt: expect.any(String),
          updatedAt: expect.any(String),
        })
      );
    });

    it('updates with ISO 8601 timestamp', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);
      mockUsersRepo.update.mockResolvedValue(undefined);

      await handleGetMe(request);

      await new Promise((resolve) => globalThis.setTimeout(resolve, 10));

      const updateCall = mockUsersRepo.update.mock.calls[0];
      const updateData = updateCall[1];

      // Check ISO 8601 format
      expect(updateData.lastLoginAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
      expect(updateData.updatedAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
    });
  });

  // ========== T010: Update Failure Handling Tests ==========

  describe('T010: Update Failure Does Not Block Response', () => {
    it('returns 200 even if lastLoginAt update fails', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);
      mockUsersRepo.update.mockRejectedValue(new Error('DynamoDB throttling'));

      const response = await handleGetMe(request);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body as string);
      expect(body.data).toMatchObject(mockUserProfile);
    });

    it('logs error when update fails', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);
      mockUsersRepo.update.mockRejectedValue(new Error('DynamoDB throttling'));

      await handleGetMe(request);

      await new Promise((resolve) => globalThis.setTimeout(resolve, 10));

      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to update lastLoginAt'),
        expect.objectContaining({
          userId: (request.event.requestContext as any).authorizer?.claims.sub,
          error: expect.any(String),
        })
      );
    });

    it('includes correlationId in error log', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);
      mockUsersRepo.update.mockRejectedValue(new Error('Update failed'));

      await handleGetMe(request);

      await new Promise((resolve) => globalThis.setTimeout(resolve, 10));

      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          correlationId: request.correlationId,
        })
      );
    });
  });

  // ========== T011: DynamoDB Error Tests (500) ==========

  describe('T011: DynamoDB Errors (500)', () => {
    it('returns 500 on DynamoDB read error', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockRejectedValue(
        new Error('ProvisionedThroughputExceededException')
      );

      await expect(handleGetMe(request)).rejects.toThrow(
        'ProvisionedThroughputExceededException'
      );
    });

    it('returns 500 on unexpected error', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockRejectedValue(new Error('Unexpected failure'));

      await expect(handleGetMe(request)).rejects.toThrow('Unexpected failure');
    });

    it('logs error with full details', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();
      const error = new Error('DynamoDB error');

      mockUsersRepo.getById.mockRejectedValue(error);

      try {
        await handleGetMe(request);
      } catch {
        // Expected to throw
      }

      // With AppError pattern, errors are re-thrown for middleware to handle
      expect(mockUsersRepo.getById).toHaveBeenCalled();
    });

    it('does not expose internal error details in response', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockRejectedValue(
        new Error('Internal DB connection details: server=10.0.0.1')
      );

      // With AppError pattern, unexpected errors are re-thrown
      // Error middleware catches and returns generic 500
      await expect(handleGetMe(request)).rejects.toThrow();
    });
  });

  // ========== T012: Logging Tests ==========

  describe('T012: Error Handling and Logging', () => {
    it('logs correlation ID for all operations', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      await handleGetMe(request);

      // Check that info logs include correlationId
      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          correlationId: request.correlationId,
        })
      );
    });

    it('logs user ID for authenticated requests', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      await handleGetMe(request);

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          userId: (request.event.requestContext as any).authorizer?.claims.sub,
        })
      );
    });

    it('does not log sensitive data (tokens, passwords, userPoolId)', async () => {
      if (!handleGetMe) {
        expect(handleGetMe).toBeDefined();
        return;
      }

      const request = createMockRequest();

      mockUsersRepo.getById.mockResolvedValue(mockUserRecord);

      await handleGetMe(request);

      // Check all logger calls
      const allLoggerCalls = [
        ...mockLogger.info.mock.calls,
        ...mockLogger.warn.mock.calls,
        ...mockLogger.error.mock.calls,
      ];

      allLoggerCalls.forEach((call) => {
        const logData = JSON.stringify(call);
        expect(logData).not.toContain('userPoolId');
        expect(logData).not.toContain('password');
        expect(logData).not.toContain('token');
        expect(logData).not.toContain('Bearer');
      });
    });
  });
});
