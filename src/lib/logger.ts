import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format((info) => {
      // Redact sensitive fields from log entries
      const redactKeys = ['password', 'token', 'secret'];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Winston log format requires recursive traversal of unknown object shapes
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
      redact(info);
      return info;
    })(),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()],
});

let cwAttached = false;
export async function initProductionLoggerSinks(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Dynamic import of optional winston-cloudwatch package with unknown type
  importCloudWatch?: () => Promise<any>
): Promise<void> {
  if (cwAttached) return;
  const isLambda = !!process.env.AWS_LAMBDA_FUNCTION_NAME;
  const enabled = (process.env.LOG_TO_CLOUDWATCH ?? 'true') !== 'false';
  if (!isLambda || !enabled) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Dynamic import module shape unknown at compile time
    const mod: any = importCloudWatch
      ? await importCloudWatch()
      : await import('winston-cloudwatch');
    const CloudWatch = mod?.default ?? mod;
    const functionName = process.env.AWS_LAMBDA_FUNCTION_NAME as string;
    const logGroupName =
      process.env.CW_LOG_GROUP || `/aws/lambda/${functionName}`;
    const logStreamName = functionName;
    logger.add(
      new CloudWatch({
        logGroupName,
        logStreamName,
        jsonMessage: true,
      })
    );
    cwAttached = true;
  } catch {
    // Dependency not installed or not available; rely on Console → CloudWatch
  }
}

export const getLogger = (correlationId?: string) => {
  return logger.child({ correlationId });
};
