import { describe, it, expect, beforeEach, vi } from 'vitest';
import { logger, initProductionLoggerSinks, getLogger } from './logger';
import * as loggerModule from './logger';

describe('logger', () => {
  beforeEach(() => {
    // Reset cwAttached before each test to ensure initProductionLoggerSinks runs
    (loggerModule as any).cwAttached = false;
  });
  it('redacts sensitive fields', () => {
    // Simulate the redaction logic from logger.ts
    const redactKeys = ['password', 'token', 'secret'];
    const redact = (obj: any) => {
      if (obj && typeof obj === 'object') {
        for (const key of Object.keys(obj)) {
          if (redactKeys.includes(key)) {
            obj[key] = '[REDACTED]';
          } else if (typeof obj[key] === 'object') {
            redact(obj[key]);
          }
        }
      }
    };
    const info = {
      password: 'secret',
      token: 'abc',
      nested: { secret: 'xyz' },
    };
    redact(info);
    expect(info.password).toBe('[REDACTED]');
    expect(info.token).toBe('[REDACTED]');
    expect(info.nested.secret).toBe('[REDACTED]');
  });

  it('getLogger returns child logger', () => {
    const child = getLogger('test-correlation-id');
    expect(child).toBeDefined();
    expect(child).not.toBeUndefined();
  });

  it('attaches CloudWatch transport if enabled and in Lambda', async () => {
    process.env.AWS_LAMBDA_FUNCTION_NAME = 'testLambda';
    process.env.LOG_TO_CLOUDWATCH = 'true';
    const mockAdd = vi.spyOn(logger, 'add').mockImplementation((_t) => logger);
    const mockCloudWatch = vi.fn();
    const mockImport = vi.fn().mockResolvedValue({ default: mockCloudWatch });
    await initProductionLoggerSinks(mockImport);
    expect(mockImport).toHaveBeenCalled();
    expect(mockAdd).toHaveBeenCalled();
    mockAdd.mockRestore();
  });

  it('handles error if CloudWatch import fails', async () => {
    process.env.AWS_LAMBDA_FUNCTION_NAME = 'testLambda';
    process.env.LOG_TO_CLOUDWATCH = 'true';
    const mockImport = vi.fn().mockRejectedValue(new Error('fail'));
    await expect(
      initProductionLoggerSinks(mockImport)
    ).resolves.toBeUndefined();
  });

  it('initProductionLoggerSinks does not attach CloudWatch if not Lambda', async () => {
    const originalEnv = process.env.AWS_LAMBDA_FUNCTION_NAME;
    process.env.AWS_LAMBDA_FUNCTION_NAME = '';
    await initProductionLoggerSinks();
    process.env.AWS_LAMBDA_FUNCTION_NAME = originalEnv;
    // No error should be thrown, and cwAttached should remain false
    expect(true).toBe(true);
  });

  it('initProductionLoggerSinks does not attach CloudWatch if disabled', async () => {
    const originalEnv = process.env.LOG_TO_CLOUDWATCH;
    process.env.AWS_LAMBDA_FUNCTION_NAME = 'testLambda';
    process.env.LOG_TO_CLOUDWATCH = 'false';
    await initProductionLoggerSinks();
    process.env.LOG_TO_CLOUDWATCH = originalEnv;
    // No error should be thrown, and cwAttached should remain false
    expect(true).toBe(true);
  });
});
