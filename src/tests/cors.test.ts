import { describe, it, expect } from 'vitest';
import { APIGatewayProxyEventV2 } from 'aws-lambda';
import { cors } from '../lib/middy/cors';

const createMockEvent = (
  method: string,
  origin?: string
): APIGatewayProxyEventV2 => ({
  version: '2.0',
  routeKey: 'GET /example',
  rawPath: '/example',
  rawQueryString: '',
  headers: origin ? { origin } : {},
  requestContext: {
    accountId: '123456789012',
    apiId: 'api-id',
    domainName: 'api.example.com',
    domainPrefix: 'api',
    http: {
      method,
      path: '/example',
      protocol: 'HTTP/1.1',
      sourceIp: '127.0.0.1',
      userAgent: 'test-agent',
    },
    requestId: 'request-id',
    routeKey: 'GET /example',
    stage: 'test',
    time: '01/Jan/2024:00:00:00 +0000',
    timeEpoch: 1704067200,
  },
  isBase64Encoded: false,
});

describe('CORS Middleware', () => {
  it('should handle OPTIONS preflight request', async () => {
    const middleware = cors();
    const event = createMockEvent('OPTIONS');
    const request = { event, response: undefined } as any;

    await middleware.before!(request as any);

    expect(request.response).toBeDefined();
    expect(request.response!.statusCode).toBe(204);
    expect(request.response!.headers!['Access-Control-Allow-Origin']).toBe('*');
    expect(
      request.response!.headers!['Access-Control-Allow-Methods']
    ).toContain('GET');
  });

  it('should add CORS headers to response', async () => {
    const middleware = cors();
    const event = createMockEvent('GET');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(request.response.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(request.response.headers['Access-Control-Allow-Methods']).toContain(
      'GET'
    );
  });

  it('should handle specific origin configuration', async () => {
    const middleware = cors({ origin: ['https://example.com'] });
    const event = createMockEvent('GET', 'https://example.com');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(request.response.headers['Access-Control-Allow-Origin']).toBe(
      'https://example.com'
    );
  });

  it('should not set origin for unauthorized origins', async () => {
    const middleware = cors({ origin: ['https://example.com'] });
    const event = createMockEvent('GET', 'https://malicious.com');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(
      request.response.headers['Access-Control-Allow-Origin']
    ).toBeUndefined();
  });

  it('should handle multiple allowed origins', async () => {
    const allowedOrigins = [
      'https://app.example.com',
      'https://staging.example.com',
      'http://localhost:3000',
    ];
    const middleware = cors({ origin: allowedOrigins });

    // Test each allowed origin
    for (const origin of allowedOrigins) {
      const event = createMockEvent('GET', origin);
      const request = {
        event,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };

      await middleware.after!(request as any);

      expect(request.response.headers['Access-Control-Allow-Origin']).toBe(
        origin
      );
    }
  });

  it('should block origin not in whitelist', async () => {
    const middleware = cors({
      origin: ['https://app.example.com', 'http://localhost:3000'],
    });
    const event = createMockEvent('GET', 'https://attacker.com');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(
      request.response.headers['Access-Control-Allow-Origin']
    ).toBeUndefined();
  });

  it('should handle credentials with specific origin', async () => {
    const middleware = cors({
      origin: ['https://app.example.com'],
      credentials: true,
    });
    const event = createMockEvent('GET', 'https://app.example.com');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(request.response.headers['Access-Control-Allow-Origin']).toBe(
      'https://app.example.com'
    );
    expect(request.response.headers['Access-Control-Allow-Credentials']).toBe(
      'true'
    );
  });

  it('should set max-age for preflight caching', async () => {
    const middleware = cors({ maxAge: 3600 });
    const event = createMockEvent('OPTIONS');
    const request = { event, response: undefined } as any;

    await middleware.before!(request as any);

    expect(request.response!.headers!['Access-Control-Max-Age']).toBe('3600');
  });

  it('should expose custom headers', async () => {
    const middleware = cors({
      exposedHeaders: ['X-Correlation-Id', 'X-Request-Id'],
    });
    const event = createMockEvent('GET');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(request.response.headers['Access-Control-Expose-Headers']).toContain(
      'X-Correlation-Id'
    );
    expect(request.response.headers['Access-Control-Expose-Headers']).toContain(
      'X-Request-Id'
    );
  });

  it('should handle OPTIONS request with specific allowed origin', async () => {
    const middleware = cors({ origin: ['https://app.example.com'] });
    const event = createMockEvent('OPTIONS', 'https://app.example.com');
    const request = { event, response: undefined } as any;

    await middleware.before!(request as any);

    expect(request.response!.statusCode).toBe(204);
    expect(request.response!.headers!['Access-Control-Allow-Origin']).toBe(
      'https://app.example.com'
    );
  });

  it('should not allow credentials with wildcard origin', async () => {
    const middleware = cors({ origin: '*', credentials: false });
    const event = createMockEvent('GET', 'https://any-site.com');
    const request = {
      event,
      response: {
        statusCode: 200,
        body: '{}',
        headers: {} as Record<string, string>,
      },
    };

    await middleware.after!(request as any);

    expect(request.response.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(
      request.response.headers['Access-Control-Allow-Credentials']
    ).toBeUndefined();
  });

  describe('Wildcard Domain Matching', () => {
    it('should match wildcard subdomain pattern', async () => {
      const middleware = cors({
        origin: ['https://*.example.com'],
      });
      const event = createMockEvent('GET', 'https://app.example.com');
      const request = {
        event,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };

      await middleware.after!(request as any);

      expect(request.response.headers['Access-Control-Allow-Origin']).toBe(
        'https://app.example.com'
      );
    });

    it('should match wildcard for multiple subdomains', async () => {
      const middleware = cors({
        origin: ['https://*.d2iciiv7b2qmwg.amplifyapp.com'],
      });

      const testOrigins = [
        'https://feature-dbintegration.d2iciiv7b2qmwg.amplifyapp.com',
        'https://main.d2iciiv7b2qmwg.amplifyapp.com',
        'https://develop.d2iciiv7b2qmwg.amplifyapp.com',
      ];

      for (const origin of testOrigins) {
        const event = createMockEvent('GET', origin);
        const request = {
          event,
          response: {
            statusCode: 200,
            body: '{}',
            headers: {} as Record<string, string>,
          },
        };

        await middleware.after!(request as any);

        expect(request.response.headers['Access-Control-Allow-Origin']).toBe(
          origin
        );
      }
    });

    it('should not match origin from different domain', async () => {
      const middleware = cors({
        origin: ['https://*.example.com'],
      });
      const event = createMockEvent('GET', 'https://attacker.com');
      const request = {
        event,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };

      await middleware.after!(request as any);

      expect(
        request.response.headers['Access-Control-Allow-Origin']
      ).toBeUndefined();
    });

    it('should not match subdomain with extra parts', async () => {
      const middleware = cors({
        origin: ['https://*.example.com'],
      });
      const event = createMockEvent('GET', 'https://app.example.com.evil.com');
      const request = {
        event,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };

      await middleware.after!(request as any);

      expect(
        request.response.headers['Access-Control-Allow-Origin']
      ).toBeUndefined();
    });

    it('should work with mixed exact and wildcard origins', async () => {
      const middleware = cors({
        origin: [
          'https://app.example.com',
          'https://*.staging.example.com',
          'http://localhost:3000',
        ],
      });

      // Test exact match
      const event1 = createMockEvent('GET', 'https://app.example.com');
      const request1 = {
        event: event1,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };
      await middleware.after!(request1 as any);
      expect(request1.response.headers['Access-Control-Allow-Origin']).toBe(
        'https://app.example.com'
      );

      // Test wildcard match
      const event2 = createMockEvent(
        'GET',
        'https://feature1.staging.example.com'
      );
      const request2 = {
        event: event2,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };
      await middleware.after!(request2 as any);
      expect(request2.response.headers['Access-Control-Allow-Origin']).toBe(
        'https://feature1.staging.example.com'
      );

      // Test localhost match
      const event3 = createMockEvent('GET', 'http://localhost:3000');
      const request3 = {
        event: event3,
        response: {
          statusCode: 200,
          body: '{}',
          headers: {} as Record<string, string>,
        },
      };
      await middleware.after!(request3 as any);
      expect(request3.response.headers['Access-Control-Allow-Origin']).toBe(
        'http://localhost:3000'
      );
    });

    it('should handle wildcard in preflight OPTIONS request', async () => {
      const middleware = cors({
        origin: ['https://*.amplifyapp.com'],
      });
      const event = createMockEvent(
        'OPTIONS',
        'https://feature-branch.amplifyapp.com'
      );
      const request = { event, response: undefined } as any;

      await middleware.before!(request as any);

      expect(request.response!.statusCode).toBe(204);
      expect(request.response!.headers!['Access-Control-Allow-Origin']).toBe(
        'https://feature-branch.amplifyapp.com'
      );
    });
  });
});
