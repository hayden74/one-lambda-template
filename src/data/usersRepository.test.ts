/**
 * Users Repository Tests
 *
 * Tests for the Users repository using DynamoDB Toolbox.
 * Follows constitutional testing standards with proper mocking.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Hoist mocks to ensure they're available before imports
const repositoryMocks = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  scan: vi.fn(),
  delete: vi.fn(),
}));

// Mock the usersEntity module
vi.mock('./usersEntity', () => ({
  __esModule: true,
  userRepository: repositoryMocks,
  userEntity: {},
  usersTable: {},
}));

import { create, getById, listAll, update, remove } from './usersRepository';
import type { User } from './usersRepository';

describe('usersRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.values(repositoryMocks).forEach((mock) => mock.mockReset());
  });

  describe('getById', () => {
    it('should return user when found', async () => {
      const mockUser: User = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      };
      repositoryMocks.get.mockResolvedValueOnce({ Item: mockUser });

      const result = await getById('user-123');

      expect(result).toEqual(mockUser);
      expect(repositoryMocks.get).toHaveBeenCalledWith({ id: 'user-123' });
    });

    it('should return null when user not found', async () => {
      repositoryMocks.get.mockResolvedValueOnce({});

      const result = await getById('missing');

      expect(result).toBeNull();
      expect(repositoryMocks.get).toHaveBeenCalledWith({ id: 'missing' });
    });

    it('should propagate errors from repository', async () => {
      const error = new Error('DynamoDB error');
      repositoryMocks.get.mockRejectedValueOnce(error);

      await expect(getById('user-123')).rejects.toThrow(error);
    });
  });

  describe('create', () => {
    it('should create user with conditional check', async () => {
      const newUser: User = {
        id: 'user-456',
        email: 'new@example.com',
        name: 'New User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: false,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      };
      repositoryMocks.put.mockResolvedValueOnce({});

      await create(newUser);

      expect(repositoryMocks.put).toHaveBeenCalledWith(newUser, {
        condition: { attr: 'id', exists: false },
      });
    });

    it('should throw error if user already exists', async () => {
      const existingUser: User = {
        id: 'user-789',
        email: 'existing@example.com',
        name: 'Existing User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      };
      const error = new Error('ConditionalCheckFailedException');
      repositoryMocks.put.mockRejectedValueOnce(error);

      await expect(create(existingUser)).rejects.toThrow(error);
    });
  });

  describe('listAll', () => {
    it('should return all users from scan', async () => {
      const mockUsers: User[] = [
        {
          id: 'user-1',
          email: 'user1@example.com',
          name: 'User One',
          userPoolId: 'pool-123',
          status: 'active',
          emailVerified: true,
          createdAt: '2025-01-01T00:00:00Z',
          updatedAt: '2025-01-01T00:00:00Z',
        },
        {
          id: 'user-2',
          email: 'user2@example.com',
          name: 'User Two',
          userPoolId: 'pool-123',
          status: 'inactive',
          emailVerified: false,
          createdAt: '2025-01-02T00:00:00Z',
          updatedAt: '2025-01-02T00:00:00Z',
        },
      ];
      repositoryMocks.scan.mockResolvedValueOnce({ Items: mockUsers });

      const result = await listAll();

      expect(result).toEqual(mockUsers);
      expect(repositoryMocks.scan).toHaveBeenCalledWith();
    });

    it('should return empty array when no users exist', async () => {
      repositoryMocks.scan.mockResolvedValueOnce({ Items: [] });

      const result = await listAll();

      expect(result).toEqual([]);
    });

    it('should return empty array when Items is undefined', async () => {
      repositoryMocks.scan.mockResolvedValueOnce({});

      const result = await listAll();

      expect(result).toEqual([]);
    });
  });

  describe('update', () => {
    it('should update existing user with merge', async () => {
      const existingUser: User = {
        id: 'user-123',
        email: 'old@example.com',
        name: 'Old Name',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      };
      repositoryMocks.get.mockResolvedValueOnce({ Item: existingUser });
      repositoryMocks.put.mockResolvedValueOnce({});

      await update('user-123', {
        email: 'new@example.com',
        name: 'New Name',
        updatedAt: '2025-01-15T00:00:00Z',
      });

      expect(repositoryMocks.put).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'user-123',
          email: 'new@example.com',
          name: 'New Name',
          userPoolId: 'pool-123',
          status: 'active',
          emailVerified: true,
          createdAt: '2025-01-01T00:00:00Z',
          updatedAt: '2025-01-15T00:00:00Z',
        }),
        {
          condition: { attr: 'id', exists: true },
        }
      );
    });

    it('should be no-op when user does not exist', async () => {
      repositoryMocks.get.mockResolvedValueOnce({ Item: null });

      await update('missing', { name: 'New Name' });

      expect(repositoryMocks.put).not.toHaveBeenCalled();
    });

    it('should preserve id even if included in attrs', async () => {
      const existingUser: User = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      };
      repositoryMocks.get.mockResolvedValueOnce({ Item: existingUser });
      repositoryMocks.put.mockResolvedValueOnce({});

      await update('user-123', {
        id: 'different-id', // Should be ignored
        name: 'Updated Name',
      } as Partial<User>);

      expect(repositoryMocks.put).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'user-123', // Original ID preserved
          name: 'Updated Name',
        }),
        { condition: { attr: 'id', exists: true } }
      );
    });
  });

  describe('remove', () => {
    it('should delete user by id', async () => {
      repositoryMocks.delete.mockResolvedValueOnce({});

      await remove('user-123');

      expect(repositoryMocks.delete).toHaveBeenCalledWith({ id: 'user-123' });
    });

    it('should propagate errors from repository', async () => {
      const error = new Error('DynamoDB error');
      repositoryMocks.delete.mockRejectedValueOnce(error);

      await expect(remove('user-123')).rejects.toThrow(error);
    });
  });
});
