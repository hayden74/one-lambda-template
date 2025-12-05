import { describe, it, expect } from 'vitest';
import { getConfig, appConfig } from './config';

describe('config', () => {
  it('getConfig returns appConfig', () => {
    expect(getConfig()).toBe(appConfig);
  });

  it('appConfig has expected shape', () => {
    expect(appConfig).toHaveProperty('env');
    expect(appConfig).toHaveProperty('logLevel');
    expect(appConfig.aws).toHaveProperty('region');
    expect(appConfig.aws).toHaveProperty('userPoolId');
    expect(appConfig.aws).toHaveProperty('appClientId');
  });
});
