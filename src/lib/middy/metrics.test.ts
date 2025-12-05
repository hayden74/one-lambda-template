import { describe, it, expect, vi } from 'vitest';
import { metrics } from './metrics';

describe('metrics middleware', () => {
  it('logs metrics after request', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const middleware = metrics();
    const request = {
      event: { path: '/test', httpMethod: 'GET' },
      response: { statusCode: 200 },
      internal: { startTime: Date.now() },
    };

    await middleware.after?.(request as any);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('logs error metrics', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const middleware = metrics();
    const request = {
      event: { path: '/test', httpMethod: 'GET' },
      response: { statusCode: 500 },
      internal: { startTime: Date.now() },
    };

    await middleware.after?.(request as any);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
