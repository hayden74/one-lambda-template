/**
 * Users Service Tests
 * Feature: feat-users-me-endpoint
 *
 * Tests business logic layer for user operations.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as usersService from './users.service';
import * as usersRepo from '../../data/usersRepository';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';

// Mock dependencies
vi.mock('../../data/usersRepository');
vi.mock('../../lib/logger');

describe('Users Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getUserProfile', () => {
    const mockUserRecord = {
      id: 'user-123-456',
      email: 'test@example.com',
      name: 'Test User',
      userPoolId: 'ap-southeast-2_ABC123',
      status: 'active' as const,
      emailVerified: true,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
      lastLoginAt: '2025-01-15T10:30:00.000Z',
    };

    it('should return user profile for active user', async () => {
      // Arrange
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUserRecord);

      // Act
      const profile = await usersService.getUserProfile(
        'user-123-456',
        'test-correlation-id'
      );

      // Assert
      expect(profile).toEqual({
        id: 'user-123-456',
        email: 'test@example.com',
        name: 'Test User',
        emailVerified: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
        lastLoginAt: '2025-01-15T10:30:00.000Z',
      });
      expect(usersRepo.getById).toHaveBeenCalledWith('user-123-456');
      expect(logger.info).toHaveBeenCalledWith(
        'User profile fetched successfully',
        expect.objectContaining({
          userId: 'user-123-456',
          correlationId: 'test-correlation-id',
        })
      );
    });

    it('should exclude sensitive fields from profile', async () => {
      // Arrange
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUserRecord);

      // Act
      const profile = await usersService.getUserProfile('user-123-456');

      // Assert
      expect(profile).not.toHaveProperty('status');
      expect(profile).not.toHaveProperty('userPoolId');
    });

    it('should throw notFound error when user does not exist', async () => {
      // Arrange
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        usersService.getUserProfile('non-existent-user')
      ).rejects.toMatchObject({
        status: 404,
        message: 'User not found',
      });
      await expect(
        usersService.getUserProfile('non-existent-user')
      ).rejects.toBeInstanceOf(AppError);

      expect(logger.info).toHaveBeenCalledWith(
        'User not found',
        expect.objectContaining({
          userId: 'non-existent-user',
        })
      );
    });

    it('should throw forbidden error when user status is inactive', async () => {
      // Arrange
      const inactiveUser = { ...mockUserRecord, status: 'inactive' as const };
      vi.mocked(usersRepo.getById).mockResolvedValue(inactiveUser);

      // Act & Assert
      await expect(
        usersService.getUserProfile('user-123-456')
      ).rejects.toMatchObject({
        status: 403,
        message: 'Account inactive',
      });
      await expect(
        usersService.getUserProfile('user-123-456')
      ).rejects.toBeInstanceOf(AppError);

      expect(logger.info).toHaveBeenCalledWith(
        'Inactive user attempted access',
        expect.objectContaining({
          userId: 'user-123-456',
          status: 'inactive',
        })
      );
    });

    it('should work without correlationId parameter', async () => {
      // Arrange
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUserRecord);

      // Act
      const profile = await usersService.getUserProfile('user-123-456');

      // Assert
      expect(profile).toBeDefined();
      expect(profile.id).toBe('user-123-456');
      expect(logger.info).toHaveBeenCalledWith(
        'User profile fetched successfully',
        expect.objectContaining({
          userId: 'user-123-456',
          correlationId: undefined,
        })
      );
    });

    it('should handle user with no lastLoginAt', async () => {
      // Arrange
      const userWithoutLastLogin = {
        ...mockUserRecord,
        lastLoginAt: undefined,
      };
      vi.mocked(usersRepo.getById).mockResolvedValue(userWithoutLastLogin);

      // Act
      const profile = await usersService.getUserProfile('user-123-456');

      // Assert
      expect(profile.lastLoginAt).toBeUndefined();
    });
  });

  describe('updateLastLoginAt', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-01-20T12:00:00.000Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should update lastLoginAt with current timestamp', async () => {
      // Arrange
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      // Act
      await usersService.updateLastLoginAt(
        'user-123-456',
        'test-correlation-id'
      );

      // Assert
      expect(usersRepo.update).toHaveBeenCalledWith('user-123-456', {
        lastLoginAt: '2025-01-20T12:00:00.000Z',
        updatedAt: '2025-01-20T12:00:00.000Z',
      });
      expect(logger.info).toHaveBeenCalledWith(
        'Updated lastLoginAt',
        expect.objectContaining({
          userId: 'user-123-456',
          lastLoginAt: '2025-01-20T12:00:00.000Z',
          correlationId: 'test-correlation-id',
        })
      );
    });

    it('should work without correlationId parameter', async () => {
      // Arrange
      vi.mocked(usersRepo.update).mockResolvedValue(undefined);

      // Act
      await usersService.updateLastLoginAt('user-123-456');

      // Assert
      expect(usersRepo.update).toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        'Updated lastLoginAt',
        expect.objectContaining({
          userId: 'user-123-456',
          correlationId: undefined,
        })
      );
    });

    it('should propagate repository errors', async () => {
      // Arrange
      const dbError = new Error('DynamoDB service unavailable');
      vi.mocked(usersRepo.update).mockRejectedValue(dbError);

      // Act & Assert
      await expect(
        usersService.updateLastLoginAt('user-123-456')
      ).rejects.toThrow('DynamoDB service unavailable');
    });
  });

  describe('createUser', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      // Mock current date
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-11-24T10:00:00.000Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should create user with all required fields', async () => {
      // Arrange
      const params = {
        userId: 'user-123-456',
        email: 'test@cognizant.com',
        name: 'Test User',
        userPoolId: 'ap-southeast-2_sBj0gLxC1',
        correlationId: 'req-abc-123',
      };

      vi.mocked(usersRepo.create).mockResolvedValue(undefined);

      // Act
      await usersService.createUser(params);

      // Assert
      expect(usersRepo.create).toHaveBeenCalledTimes(1);
      expect(usersRepo.create).toHaveBeenCalledWith({
        id: 'user-123-456',
        email: 'test@cognizant.com',
        name: 'Test User',
        userPoolId: 'ap-southeast-2_sBj0gLxC1',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-11-24T10:00:00.000Z',
        updatedAt: '2025-11-24T10:00:00.000Z',
      });
    });

    it('should work without correlationId parameter', async () => {
      // Arrange
      const params = {
        userId: 'user-456-789',
        email: 'test2@cognizant.com',
        name: 'Test User 2',
        userPoolId: 'ap-southeast-2_sBj0gLxC1',
      };

      vi.mocked(usersRepo.create).mockResolvedValue(undefined);

      // Act
      await usersService.createUser(params);

      // Assert
      expect(usersRepo.create).toHaveBeenCalledTimes(1);
      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'user-456-789',
          email: 'test2@cognizant.com',
          name: 'Test User 2',
          status: 'active',
        })
      );
    });

    it('should set correct timestamps', async () => {
      // Arrange
      const params = {
        userId: 'user-789-012',
        email: 'test3@cognizant.com',
        name: 'Test User 3',
        userPoolId: 'ap-southeast-2_sBj0gLxC1',
      };

      vi.mocked(usersRepo.create).mockResolvedValue(undefined);

      // Act
      await usersService.createUser(params);

      // Assert
      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdAt: '2025-11-24T10:00:00.000Z',
          updatedAt: '2025-11-24T10:00:00.000Z',
        })
      );
    });

    it('should propagate repository errors', async () => {
      // Arrange
      const params = {
        userId: 'user-999-999',
        email: 'error@cognizant.com',
        name: 'Error User',
        userPoolId: 'ap-southeast-2_sBj0gLxC1',
      };

      const dbError = new Error('DynamoDB ConditionalCheckFailedException');
      vi.mocked(usersRepo.create).mockRejectedValue(dbError);

      // Act & Assert
      await expect(usersService.createUser(params)).rejects.toThrow(
        'DynamoDB ConditionalCheckFailedException'
      );
    });
  });
});
