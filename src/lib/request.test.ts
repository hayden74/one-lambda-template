import { describe, it, expect } from 'vitest';
import { parseEvent } from './request';

describe('request', () => {
  it('parses basic event', () => {
    const event = {
      requestContext: { http: { method: 'GET' }, requestId: 'req-123' },
      rawPath: '/test',
      headers: {},
      queryStringParameters: null,
      pathParameters: null,
      body: null,
    };

    const result = parseEvent(event as any);
    expect(result.method).toBe('GET');
    expect(result.path).toBe('/test');
    expect(result.correlationId).toBe('req-123');
  });

  it('parses versioned API path', () => {
    const event = {
      requestContext: { http: { method: 'POST' }, requestId: 'req-123' },
      rawPath: '/api/v1/auth/signup',
      headers: {},
      queryStringParameters: null,
      pathParameters: null,
      body: null,
    };

    const result = parseEvent(event as any);
    expect(result.path).toBe('/auth/signup');
    expect(result.basePath).toBe('/api/v1');
    expect(result.rawPath).toBe('/api/v1/auth/signup');
  });

  it('parses body', () => {
    const event = {
      requestContext: { http: { method: 'POST' }, requestId: 'req-123' },
      rawPath: '/test',
      headers: {},
      queryStringParameters: null,
      pathParameters: null,
      body: JSON.stringify({ key: 'value' }),
    };

    const result = parseEvent(event as any);
    expect(result.body).toEqual({ key: 'value' });
  });

  it('handles null body', () => {
    const event = {
      requestContext: { http: { method: 'GET' }, requestId: 'req-123' },
      rawPath: '/test',
      headers: {},
      queryStringParameters: null,
      pathParameters: null,
      body: null,
    };

    const result = parseEvent(event as any);
    expect(result.body).toEqual({});
  });

  it('uses context correlation ID', () => {
    const event = {
      requestContext: { http: { method: 'GET' }, requestId: 'req-123' },
      rawPath: '/test',
      headers: {},
      queryStringParameters: null,
      pathParameters: null,
      body: null,
    };

    const result = parseEvent(event as any, { correlationId: 'ctx-456' });
    expect(result.correlationId).toBe('ctx-456');
  });
});
