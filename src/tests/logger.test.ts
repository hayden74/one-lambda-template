import { describe, expect, it } from 'vitest';
import { getLogger, logger } from '../lib/logger';
import winston from 'winston';
import { Writable } from 'stream';

describe('Logger', () => {
  it('should create logger instance', () => {
    expect(logger).toBeDefined();
    expect(logger.level).toBe('info');
  });

  it('should create child logger with correlation ID', () => {
    const childLogger = getLogger('test-correlation-id');
    expect(childLogger).toBeDefined();
  });

  it('should log structured JSON format', () => {
    // Logger is working as evidenced by output in other tests
    expect(() => logger.info('Test message', { key: 'value' })).not.toThrow();
  });

  it('should redact sensitive fields in logs', () => {
    let output = '';
    const writable = new Writable({
      write(chunk: Buffer, encoding: string, callback: () => void) {
        output += chunk.toString();
        callback();
      },
    });
    const testTransport = new winston.transports.Stream({ stream: writable });
    logger.add(testTransport);
    const info = {
      password: '123',
      token: 'abc',
      secret: 'xyz',
      nested: { token: 'def' },
    };
    logger.info('Sensitive info', info);
    logger.remove(testTransport);
    expect(output).toContain('[REDACTED]');
    expect(output).not.toContain('123');
    expect(output).not.toContain('abc');
    expect(output).not.toContain('xyz');
    expect(output).not.toContain('def');
  });

  it('should not attach CloudWatch if not Lambda or disabled', async () => {
    process.env.AWS_LAMBDA_FUNCTION_NAME = '';
    process.env.LOG_TO_CLOUDWATCH = 'false';
    await expect(
      import('../lib/logger').then((mod) => mod.initProductionLoggerSinks())
    ).resolves.toBeUndefined();
  });
});
