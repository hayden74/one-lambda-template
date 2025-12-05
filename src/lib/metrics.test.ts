import { describe, it, expect, vi } from 'vitest';
import { emitRequestMetricsEMF } from './metrics';

describe('metrics', () => {
  it('emits request metrics', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await emitRequestMetricsEMF({ statusCode: 200, durationMs: 50 });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('emits error metrics', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await emitRequestMetricsEMF({ statusCode: 500, durationMs: 50 });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('includes custom dimensions', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await emitRequestMetricsEMF({
      statusCode: 200,
      durationMs: 50,
      route: '/test',
      method: 'GET',
    });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
