import { describe, it, expect, vi, beforeEach } from 'vitest';

let mockSend: any;

vi.mock('@aws-sdk/client-cognito-identity-provider', () => {
  return {
    CognitoIdentityProviderClient: vi.fn(function (this: any) {
      this.send = (...args: any[]) => mockSend(...args);
      return this;
    }),
    AdminCreateUserCommand: vi.fn(function (this: any, params: any) {
      Object.assign(this, params);
      return this;
    }),
    AdminSetUserPasswordCommand: vi.fn(function (this: any, params: any) {
      Object.assign(this, params);
      return this;
    }),
    AdminResetUserPasswordCommand: vi.fn(function (this: any, params: any) {
      Object.assign(this, params);
      return this;
    }),
    AdminDeleteUserCommand: vi.fn(function (this: any, params: any) {
      Object.assign(this, params);
      return this;
    }),
    AdminGetUserCommand: vi.fn(function (this: any, params: any) {
      Object.assign(this, params);
      return this;
    }),
    ListUsersCommand: vi.fn(function (this: any, params: any) {
      Object.assign(this, params);
      return this;
    }),
  };
});

import * as cognitoService from './cognito.service';

describe('CognitoService', () => {
  beforeEach(() => {
    mockSend = vi.fn();
    vi.clearAllMocks();
  });

  describe('createUser', () => {
    it('creates user successfully', async () => {
      mockSend.mockResolvedValue({ User: { Username: 'test@cognizant.com' } });

      const result = await cognitoService.createUser(
        'test@cognizant.com',
        'Test User',
        'TempPass123'
      );

      expect(result.User?.Username).toBe('test@cognizant.com');
      expect(mockSend).toHaveBeenCalled();
    });

    it('handles errors', async () => {
      const error = new Error('Create failed');
      error.name = 'UsernameExistsException';
      mockSend.mockRejectedValue(error);

      await expect(
        cognitoService.createUser('test@cognizant.com', 'Test', 'Pass123')
      ).rejects.toThrow();
    });
  });

  describe('getUserByEmail', () => {
    it('gets user successfully', async () => {
      mockSend.mockResolvedValue({
        Username: 'test@cognizant.com',
        UserStatus: 'CONFIRMED',
      });

      const result = await cognitoService.getUserByEmail('test@cognizant.com');

      expect(result.Username).toBe('test@cognizant.com');
      expect(mockSend).toHaveBeenCalled();
    });

    it('handles errors', async () => {
      const error = new Error('User not found');
      error.name = 'UserNotFoundException';
      mockSend.mockRejectedValue(error);

      await expect(
        cognitoService.getUserByEmail('test@cognizant.com')
      ).rejects.toThrow();
    });
  });

  describe('resetUserPassword', () => {
    it('resets password successfully', async () => {
      mockSend.mockResolvedValue({});

      await cognitoService.resetUserPassword('test@cognizant.com');

      expect(mockSend).toHaveBeenCalled();
    });

    it('handles errors', async () => {
      const error = new Error('Reset failed');
      mockSend.mockRejectedValue(error);

      await expect(
        cognitoService.resetUserPassword('test@cognizant.com')
      ).rejects.toThrow();
    });
  });

  describe('setUserPassword', () => {
    it('sets password successfully', async () => {
      mockSend.mockResolvedValue({});

      await cognitoService.setUserPassword('test@cognizant.com', 'NewPass123');

      expect(mockSend).toHaveBeenCalled();
    });

    it('handles errors', async () => {
      const error = new Error('Set password failed');
      mockSend.mockRejectedValue(error);

      await expect(
        cognitoService.setUserPassword('test@cognizant.com', 'Pass123')
      ).rejects.toThrow();
    });
  });
});
