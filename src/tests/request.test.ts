import { describe, it, expect } from 'vitest';
import { parseEvent } from '../lib/request';

const baseEvent = {
  version: '2.0',
  routeKey: '$default',
  rawPath: '/example',
  rawQueryString: '',
  headers: {},
  requestContext: { http: { method: 'GET' } },
} as any;

describe('parseEvent', () => {
  it('parses JSON body and params when provided', () => {
    const event = {
      ...baseEvent,
      rawPath: '/example/123',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a: 1 }),
      pathParameters: { id: '123' },
      isBase64Encoded: false,
    };
    const req = parseEvent(event);
    expect(req.method).toBe('GET');
    expect(req.path).toBe('/example/123');
    expect(req.params).toEqual({ id: '123' });
    expect(req.body).toEqual({ a: 1 });
  });

  it('parses versioned API prefix', () => {
    const event = {
      ...baseEvent,
      rawPath: '/api/v1/foo/bar',
    };
    const req = parseEvent(event);
    expect(req.basePath).toBe('/api/v1');
    expect(req.path).toBe('/foo/bar');
  });

  it('handles empty body', () => {
    const event = {
      ...baseEvent,
      body: '',
    };
    const req = parseEvent(event);
    expect(req.body).toEqual({});
  });

  it('gets correlationId from context', () => {
    const event = {
      ...baseEvent,
    };
    const context = { correlationId: 'abc-123' };
    const req = parseEvent(event, context);
    expect(req.correlationId).toBe('abc-123');
  });
});
