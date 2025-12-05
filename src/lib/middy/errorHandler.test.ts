import { describe, it, expect } from 'vitest';
import { errorHandler } from './errorHandler';

describe('errorHandler middleware', () => {
  it('handles generic errors', async () => {
    const middleware = errorHandler();
    const request = {
      error: new Error('Test error'),
      response: null,
    };

    await middleware.onError?.(request as any);
    expect(request.response).toBeDefined();
    expect((request.response as any).statusCode).toBe(500);
  });

  it('handles SyntaxError', async () => {
    const middleware = errorHandler();
    const request = {
      error: new SyntaxError('Invalid JSON'),
      response: null,
      internal: {},
    };

    await middleware.onError?.(request as any);
    expect((request.response as any).statusCode).toBe(400);
  });

  it('includes error message', async () => {
    const middleware = errorHandler();
    const request = {
      error: new Error('Custom error'),
      response: null,
      internal: {},
    };

    await middleware.onError?.(request as any);
    const body = JSON.parse((request.response as any).body);
    expect(body.message).toBe('Internal Server Error');
  });
});
