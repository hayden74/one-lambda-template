import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler } from '../index';
import { APIGatewayProxyEventV2 } from 'aws-lambda';

// Mock the logger to avoid noise in tests
vi.mock('../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
  initProductionLoggerSinks: vi.fn().mockResolvedValue(undefined),
}));

// Mock XRay to avoid AWS SDK calls
vi.mock('../lib/xray', () => ({
  withSubsegment: vi.fn(async (_name, fn) => fn()),
}));

describe('Router JWT Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Public Endpoints', () => {
    it('should allow access to /api/v1/auth/signup without JWT', async () => {
      const event: APIGatewayProxyEventV2 = {
        version: '2.0',
        routeKey: 'POST /api/v1/auth/signup',
        rawPath: '/api/v1/auth/signup',
        rawQueryString: '',
        headers: {
          'content-type': 'application/json',
        },
        requestContext: {
          accountId: '123456789',
          apiId: 'test-api',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          domainPrefix: 'test',
          http: {
            method: 'POST',
            path: '/api/v1/auth/signup',
            protocol: 'HTTP/1.1',
            sourceIp: '127.0.0.1',
            userAgent: 'test-agent',
          },
          requestId: 'test-request-id',
          routeKey: 'POST /api/v1/auth/signup',
          stage: '$default',
          time: '01/Jan/2025:00:00:00 +0000',
          timeEpoch: 1640000000000,
        },
        body: JSON.stringify({
          email: 'test@cognizant.com',
          name: 'Test User',
        }),
        isBase64Encoded: false,
      };

      const response = await handler(event, {} as any);

      // Should not return 401 (should process the request normally)
      expect(response.statusCode).not.toBe(401);
    });

    it('should allow access to /api/v1/auth/forgot-password without JWT', async () => {
      const event: APIGatewayProxyEventV2 = {
        version: '2.0',
        routeKey: 'POST /api/v1/auth/forgot-password',
        rawPath: '/api/v1/auth/forgot-password',
        rawQueryString: '',
        headers: {
          'content-type': 'application/json',
        },
        requestContext: {
          accountId: '123456789',
          apiId: 'test-api',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          domainPrefix: 'test',
          http: {
            method: 'POST',
            path: '/api/v1/auth/forgot-password',
            protocol: 'HTTP/1.1',
            sourceIp: '127.0.0.1',
            userAgent: 'test-agent',
          },
          requestId: 'test-request-id',
          routeKey: 'POST /api/v1/auth/forgot-password',
          stage: '$default',
          time: '01/Jan/2025:00:00:00 +0000',
          timeEpoch: 1640000000000,
        },
        body: JSON.stringify({
          action: 'request',
          email: 'test@cognizant.com',
        }),
        isBase64Encoded: false,
      };

      const response = await handler(event, {} as any);

      // Should not return 401 (should process the request normally)
      expect(response.statusCode).not.toBe(401);
    });

    it('should allow access to /docs without JWT', async () => {
      const event: APIGatewayProxyEventV2 = {
        version: '2.0',
        routeKey: 'GET /docs',
        rawPath: '/docs',
        rawQueryString: '',
        headers: {},
        requestContext: {
          accountId: '123456789',
          apiId: 'test-api',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          domainPrefix: 'test',
          http: {
            method: 'GET',
            path: '/docs',
            protocol: 'HTTP/1.1',
            sourceIp: '127.0.0.1',
            userAgent: 'test-agent',
          },
          requestId: 'test-request-id',
          routeKey: 'GET /docs',
          stage: '$default',
          time: '01/Jan/2025:00:00:00 +0000',
          timeEpoch: 1640000000000,
        },
        isBase64Encoded: false,
      };

      const response = await handler(event, {} as any);

      // Should not return 401 (should process the request normally)
      expect(response.statusCode).not.toBe(401);
    });

    it('should allow access to /docs/openapi.json without JWT', async () => {
      const event: APIGatewayProxyEventV2 = {
        version: '2.0',
        routeKey: 'GET /docs/openapi.json',
        rawPath: '/docs/openapi.json',
        rawQueryString: '',
        headers: {},
        requestContext: {
          accountId: '123456789',
          apiId: 'test-api',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          domainPrefix: 'test',
          http: {
            method: 'GET',
            path: '/docs/openapi.json',
            protocol: 'HTTP/1.1',
            sourceIp: '127.0.0.1',
            userAgent: 'test-agent',
          },
          requestId: 'test-request-id',
          routeKey: 'GET /docs/openapi.json',
          stage: '$default',
          time: '01/Jan/2025:00:00:00 +0000',
          timeEpoch: 1640000000000,
        },
        isBase64Encoded: false,
      };

      const response = await handler(event, {} as any);

      // Should not return 401 (should process the request normally)
      expect(response.statusCode).not.toBe(401);
    });

    it('should allow access to /api/v1/docs without JWT', async () => {
      const event: APIGatewayProxyEventV2 = {
        version: '2.0',
        routeKey: 'GET /api/v1/docs',
        rawPath: '/api/v1/docs',
        rawQueryString: '',
        headers: {},
        requestContext: {
          accountId: '123456789',
          apiId: 'test-api',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          domainPrefix: 'test',
          http: {
            method: 'GET',
            path: '/api/v1/docs',
            protocol: 'HTTP/1.1',
            sourceIp: '127.0.0.1',
            userAgent: 'test-agent',
          },
          requestId: 'test-request-id',
          routeKey: 'GET /api/v1/docs',
          stage: '$default',
          time: '01/Jan/2025:00:00:00 +0000',
          timeEpoch: 1640000000000,
        },
        isBase64Encoded: false,
      };

      const response = await handler(event, {} as any);

      // Should not return 401 (should process the request normally)
      expect(response.statusCode).not.toBe(401);
    });
  });

  describe('Public Path Detection', () => {
    it('should correctly identify public paths', async () => {
      const { isPublicPath } = await import('../lib/router');

      expect(isPublicPath('/api/v1/auth/signup')).toBe(true);
      expect(isPublicPath('/api/v1/auth/forgot-password')).toBe(true);
      expect(isPublicPath('/api/v1/docs')).toBe(true);
      expect(isPublicPath('/docs')).toBe(true);
      expect(isPublicPath('/docs/openapi.json')).toBe(true);
      expect(isPublicPath('/api/v1/protected')).toBe(false);
      expect(isPublicPath('/api/v1/users')).toBe(false);
    });
  });
});
