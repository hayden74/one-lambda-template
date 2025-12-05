import { config } from 'dotenv';
import { join } from 'path';

// Load test config for local development only
if (process.env.NODE_ENV === 'test') {
  const envPath = join(__dirname, '../../env/test.env');
  config({ path: envPath });
}

export const appConfig = {
  env: process.env.NODE_ENV || 'dev',
  logLevel: process.env.LOG_LEVEL || 'info',
  cors: {
    allowedOrigins: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
      : ['*'], // Default to wildcard for backward compatibility in test environments
  },
  aws: {
    region: process.env.AWS_REGION || 'ap-southeast-2',
    userPoolId: process.env.AWS_USER_POOL_ID || '',
    appClientId: process.env.AWS_APP_CLIENT_ID || '',
  },
};

export function getConfig() {
  return appConfig;
}
