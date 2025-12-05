/**
 * Auth Service Tests
 *
 * Test coverage for authentication business logic
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as authService from './auth.service';
import * as cognitoService from './cognito.service';
import * as usersService from '../users/users.service';
import * as utils from './utils';

// Mock dependencies
vi.mock('./cognito.service');
vi.mock('../users/users.service');
vi.mock('./utils');
vi.mock('../../lib/logger');
vi.mock('../../lib/config', () => ({
  getConfig: vi.fn(() => ({
    aws: {
      userPoolId: 'test-pool-id',
      appClientId: 'test-client-id',
      region: 'us-east-1',
    },
  })),
}));

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('signup', () => {
    const mockEmail = 'test@example.com';
    const mockName = 'Test User';
    const mockTempPassword = 'TempPass123!';
    const mockUserId = 'user-123';
    const mockUsername = 'testuser';
    const correlationId = 'corr-123';

    beforeEach(() => {
      vi.mocked(utils.generateTemporaryPassword).mockReturnValue(
        mockTempPassword
      );
    });

    it('should successfully create user in Cognito and DynamoDB', async () => {
      // Mock Cognito response
      const mockCognitoResult = {
        User: {
          Username: mockUsername,
          Attributes: [
            { Name: 'sub', Value: mockUserId },
            { Name: 'email', Value: mockEmail },
          ],
        },
      };

      vi.mocked(cognitoService.createUser).mockResolvedValue(
        mockCognitoResult as any
      );
      vi.mocked(usersService.createUser).mockResolvedValue(undefined);

      const result = await authService.signup(
        mockEmail,
        mockName,
        correlationId
      );

      // Verify Cognito was called correctly
      expect(cognitoService.createUser).toHaveBeenCalledWith(
        mockEmail,
        mockName,
        mockTempPassword
      );

      // Verify DynamoDB was called correctly
      expect(usersService.createUser).toHaveBeenCalledWith({
        userId: mockUserId,
        email: mockEmail,
        name: mockName,
        userPoolId: 'test-pool-id',
        correlationId,
      });

      // Verify response
      expect(result).toEqual({
        message:
          'User created successfully. Please check your email for temporary password.',
      });
    });

    it('should rollback Cognito user when DynamoDB creation fails', async () => {
      const mockCognitoResult = {
        User: {
          Username: mockUsername,
          Attributes: [{ Name: 'sub', Value: mockUserId }],
        },
      };

      vi.mocked(cognitoService.createUser).mockResolvedValue(
        mockCognitoResult as any
      );
      vi.mocked(usersService.createUser).mockRejectedValue(
        new Error('DynamoDB error')
      );
      vi.mocked(cognitoService.deleteUser).mockResolvedValue(undefined);

      await expect(
        authService.signup(mockEmail, mockName, correlationId)
      ).rejects.toThrow('DynamoDB error');

      // Verify rollback was attempted
      expect(cognitoService.deleteUser).toHaveBeenCalledWith(mockUsername);
    });

    it('should handle rollback failure gracefully', async () => {
      const mockCognitoResult = {
        User: {
          Username: mockUsername,
          Attributes: [{ Name: 'sub', Value: mockUserId }],
        },
      };

      vi.mocked(cognitoService.createUser).mockResolvedValue(
        mockCognitoResult as any
      );
      vi.mocked(usersService.createUser).mockRejectedValue(
        new Error('DynamoDB error')
      );
      vi.mocked(cognitoService.deleteUser).mockRejectedValue(
        new Error('Rollback failed')
      );

      await expect(
        authService.signup(mockEmail, mockName, correlationId)
      ).rejects.toThrow('DynamoDB error');

      expect(cognitoService.deleteUser).toHaveBeenCalled();
    });

    it('should throw conflict error when user already exists', async () => {
      const existsError = new Error('User exists');
      existsError.name = 'UsernameExistsException';

      vi.mocked(cognitoService.createUser).mockRejectedValue(existsError);

      await expect(
        authService.signup(mockEmail, mockName, correlationId)
      ).rejects.toThrow('An account with this email already exists');
    });

    it('should throw bad request error for invalid password', async () => {
      const passwordError = new Error('Invalid password');
      passwordError.name = 'InvalidPasswordException';

      vi.mocked(cognitoService.createUser).mockRejectedValue(passwordError);

      await expect(
        authService.signup(mockEmail, mockName, correlationId)
      ).rejects.toThrow('Invalid password format');
    });

    it('should throw bad request error for invalid parameters', async () => {
      const paramError = new Error('Invalid parameters');
      paramError.name = 'InvalidParameterException';

      vi.mocked(cognitoService.createUser).mockRejectedValue(paramError);

      await expect(
        authService.signup(mockEmail, mockName, correlationId)
      ).rejects.toThrow('Invalid input parameters');
    });

    it('should throw error when userId cannot be extracted', async () => {
      const mockCognitoResult = {
        User: {
          Username: mockUsername,
          Attributes: [], // No sub attribute
        },
      };

      vi.mocked(cognitoService.createUser).mockResolvedValue(
        mockCognitoResult as any
      );

      await expect(
        authService.signup(mockEmail, mockName, correlationId)
      ).rejects.toThrow('Failed to extract user ID from Cognito');
    });

    it('should work without correlationId', async () => {
      const mockCognitoResult = {
        User: {
          Username: mockUsername,
          Attributes: [{ Name: 'sub', Value: mockUserId }],
        },
      };

      vi.mocked(cognitoService.createUser).mockResolvedValue(
        mockCognitoResult as any
      );
      vi.mocked(usersService.createUser).mockResolvedValue(undefined);

      const result = await authService.signup(mockEmail, mockName);

      expect(result).toEqual({
        message:
          'User created successfully. Please check your email for temporary password.',
      });
    });
  });

  describe('requestPasswordReset', () => {
    const mockEmail = 'test@example.com';
    const mockUsername = 'testuser';
    const correlationId = 'corr-456';

    it('should successfully send password reset code', async () => {
      const mockUser = {
        Username: mockUsername,
        UserStatus: 'CONFIRMED',
      };

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );
      vi.mocked(cognitoService.resetUserPassword).mockResolvedValue(undefined);

      const result = await authService.requestPasswordReset(
        mockEmail,
        correlationId
      );

      expect(cognitoService.getUserByEmail).toHaveBeenCalledWith(mockEmail);
      expect(cognitoService.resetUserPassword).toHaveBeenCalledWith(
        mockUsername
      );
      expect(result).toEqual({
        message: 'Password reset code sent to your email',
        username: mockUsername,
      });
    });

    it('should throw not found error when user does not exist', async () => {
      const notFoundError = new Error('User not found');
      notFoundError.name = 'UserNotFoundException';

      vi.mocked(cognitoService.getUserByEmail).mockRejectedValue(notFoundError);

      await expect(
        authService.requestPasswordReset(mockEmail, correlationId)
      ).rejects.toThrow('User not found with this email address');
    });

    it('should throw not found error when username is missing', async () => {
      const mockUser = {
        Username: undefined, // Missing username
        UserStatus: 'CONFIRMED',
      };

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );

      await expect(
        authService.requestPasswordReset(mockEmail, correlationId)
      ).rejects.toThrow('User not found with this email address');
    });

    it('should rethrow unexpected errors', async () => {
      const unexpectedError = new Error('Unexpected error');
      unexpectedError.name = 'UnknownException';

      vi.mocked(cognitoService.getUserByEmail).mockRejectedValue(
        unexpectedError
      );

      await expect(
        authService.requestPasswordReset(mockEmail, correlationId)
      ).rejects.toThrow('Unexpected error');
    });

    it('should work without correlationId', async () => {
      const mockUser = {
        Username: mockUsername,
        UserStatus: 'CONFIRMED',
      };

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );
      vi.mocked(cognitoService.resetUserPassword).mockResolvedValue(undefined);

      const result = await authService.requestPasswordReset(mockEmail);

      expect(result).toEqual({
        message: 'Password reset code sent to your email',
        username: mockUsername,
      });
    });
  });

  describe('confirmPasswordReset', () => {
    const mockEmail = 'test@cognizant.com';
    const mockUsername = 'test@cognizant.com';
    const mockNewPassword = 'NewSecurePassword123!';
    const correlationId = 'test-correlation-id';

    it('should successfully reset password', async () => {
      const mockUser = {
        Username: mockUsername,
        UserStatus: 'CONFIRMED',
      };

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );
      vi.mocked(cognitoService.setUserPassword).mockResolvedValue(undefined);

      const result = await authService.confirmPasswordReset(
        mockEmail,
        mockNewPassword,
        correlationId
      );

      expect(result).toEqual({
        message: 'Password reset successful',
      });

      expect(cognitoService.getUserByEmail).toHaveBeenCalledWith(mockEmail);
      expect(cognitoService.setUserPassword).toHaveBeenCalledWith(
        mockUsername,
        mockNewPassword
      );
    });

    it('should throw not found error when user does not exist', async () => {
      const notFoundError = new Error('User not found');
      notFoundError.name = 'UserNotFoundException';

      vi.mocked(cognitoService.getUserByEmail).mockRejectedValue(notFoundError);

      await expect(
        authService.confirmPasswordReset(
          mockEmail,
          mockNewPassword,
          correlationId
        )
      ).rejects.toThrow('User not found with this email address');
    });

    it('should throw not found error when username is missing', async () => {
      const mockUser = {
        Username: undefined,
        UserStatus: 'CONFIRMED',
      };

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );

      await expect(
        authService.confirmPasswordReset(
          mockEmail,
          mockNewPassword,
          correlationId
        )
      ).rejects.toThrow('User not found with this email address');
    });

    it('should throw bad request error for invalid password', async () => {
      const mockUser = {
        Username: mockUsername,
        UserStatus: 'CONFIRMED',
      };

      const invalidPasswordError = new Error('Invalid password');
      invalidPasswordError.name = 'InvalidPasswordException';

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );
      vi.mocked(cognitoService.setUserPassword).mockRejectedValue(
        invalidPasswordError
      );

      await expect(
        authService.confirmPasswordReset(
          mockEmail,
          mockNewPassword,
          correlationId
        )
      ).rejects.toThrow('Password does not meet requirements');
    });

    it('should rethrow unexpected errors', async () => {
      const mockUser = {
        Username: mockUsername,
        UserStatus: 'CONFIRMED',
      };

      const unexpectedError = new Error('Unexpected error');

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );
      vi.mocked(cognitoService.setUserPassword).mockRejectedValue(
        unexpectedError
      );

      await expect(
        authService.confirmPasswordReset(
          mockEmail,
          mockNewPassword,
          correlationId
        )
      ).rejects.toThrow('Unexpected error');
    });

    it('should work without correlationId', async () => {
      const mockUser = {
        Username: mockUsername,
        UserStatus: 'CONFIRMED',
      };

      vi.mocked(cognitoService.getUserByEmail).mockResolvedValue(
        mockUser as any
      );
      vi.mocked(cognitoService.setUserPassword).mockResolvedValue(undefined);

      const result = await authService.confirmPasswordReset(
        mockEmail,
        mockNewPassword
      );

      expect(result).toEqual({
        message: 'Password reset successful',
      });
    });
  });
});
