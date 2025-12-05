import { describe, it, expect } from 'vitest';
import { correlationId } from './correlationId';

describe('correlationId middleware', () => {
  it('uses existing correlation ID', async () => {
    const middleware = correlationId();
    const request = {
      event: {
        headers: { 'x-correlation-id': 'existing-123' },
        requestContext: { requestId: 'req-456' },
      },
    };

    await middleware.before?.(request as any);
    expect(request.event.headers['x-correlation-id']).toBe('existing-123');
  });

  it('generates correlation ID from request ID', async () => {
    const middleware = correlationId();
    const request = {
      event: {
        headers: {},
        requestContext: { requestId: 'req-789' },
      },
      internal: {},
    };

    await middleware.before?.(request as any);
    expect(request.internal.correlationId).toBe('req-789');
  });
});
