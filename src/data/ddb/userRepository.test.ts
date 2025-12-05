import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { UserRepository, CreateUserData } from './userRepository';
import type { User } from '../../models/user';

// Mock the DynamoDB client
vi.mock('./client', () => ({
  docClient: {
    send: vi.fn(),
  },
}));

// Mock dayjs for timestamp control
vi.mock('dayjs', () => {
  const mockDayjs: any = vi.fn(() => ({
    utc: vi.fn(() => ({
      toISOString: vi.fn(() => '2025-01-19T12:00:00.000Z'),
    })),
  }));
  mockDayjs.extend = vi.fn();
  return { default: mockDayjs };
});

// Mock logger to suppress console output during tests
vi.mock('../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

import { docClient } from './client';

describe('UserRepository', () => {
  let repository: UserRepository;
  let mockSend: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    process.env.USERS_TABLE_NAME = 'UsersTable';
    repository = new UserRepository();
    mockSend = vi.mocked(docClient.send);
    mockSend.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Constructor', () => {
    it('should throw error when USERS_TABLE_NAME is not set', () => {
      delete process.env.USERS_TABLE_NAME;
      expect(() => new UserRepository()).toThrow(
        'USERS_TABLE_NAME environment variable is required'
      );
    });

    it('should initialize successfully with valid USERS_TABLE_NAME', () => {
      process.env.USERS_TABLE_NAME = 'UsersTable';
      expect(() => new UserRepository()).not.toThrow();
    });
  });

  describe('getById()', () => {
    const mockUser: User = {
      id: 'cognito-sub-123',
      email: 'test@example.com',
      name: 'Test User',
      userPoolId: 'pool-123',
      status: 'active',
      emailVerified: true,
      createdAt: '2025-01-19T00:00:00.000Z',
      updatedAt: '2025-01-19T00:00:00.000Z',
      toUserProfile() {
        return {
          id: this.id,
          email: this.email,
          name: this.name,
          emailVerified: this.emailVerified,
          createdAt: this.createdAt,
          updatedAt: this.updatedAt,
          lastLoginAt: this.lastLoginAt,
        };
      },
    };

    it('should return user when found', async () => {
      mockSend.mockResolvedValueOnce({ Item: mockUser });

      const result = await repository.getById('cognito-sub-123');

      expect(result).toEqual(mockUser);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return null when user not found', async () => {
      mockSend.mockResolvedValueOnce({ Item: undefined });

      const result = await repository.getById('nonexistent-id');

      expect(result).toBeNull();
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should throw error on DynamoDB failure', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(repository.getById('cognito-sub-123')).rejects.toThrow(
        'Failed to retrieve user'
      );
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should include id in GetCommand Key', async () => {
      mockSend.mockResolvedValueOnce({ Item: mockUser });

      await repository.getById('cognito-sub-123');

      const calledCommand = mockSend.mock.calls[0][0];
      expect(calledCommand.input.Key).toEqual({ id: 'cognito-sub-123' });
      expect(calledCommand.input.TableName).toBe('UsersTable');
    });
  });

  describe('create()', () => {
    const createData: CreateUserData = {
      id: 'cognito-sub-123',
      email: 'test@example.com',
      name: 'Test User',
      userPoolId: 'pool-123',
      emailVerified: false,
    };

    it('should create user with timestamps and status', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await repository.create(createData);

      expect(result.id).toBe('cognito-sub-123');
      expect(result.email).toBe('test@example.com');
      expect(result.name).toBe('Test User');
      expect(result.userPoolId).toBe('pool-123');
      expect(result.emailVerified).toBe(false);
      expect(result.status).toBe('active');
      expect(result.createdAt).toBe('2025-01-19T12:00:00.000Z');
      expect(result.updatedAt).toBe('2025-01-19T12:00:00.000Z');
      expect(result.lastLoginAt).toBeUndefined();
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should throw error on DynamoDB failure', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(repository.create(createData)).rejects.toThrow(
        'Failed to create user'
      );
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should use PutCommand with correct table and item', async () => {
      mockSend.mockResolvedValueOnce({});

      await repository.create(createData);

      const calledCommand = mockSend.mock.calls[0][0];
      expect(calledCommand.input.TableName).toBe('UsersTable');
      expect(calledCommand.input.Item).toMatchObject({
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        emailVerified: false,
        status: 'active',
        createdAt: '2025-01-19T12:00:00.000Z',
        updatedAt: '2025-01-19T12:00:00.000Z',
      });
    });

    it('should return User with toUserProfile method', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await repository.create(createData);

      expect(typeof result.toUserProfile).toBe('function');
      const profile = result.toUserProfile();
      expect(profile.id).toBe('cognito-sub-123');
      expect(profile.email).toBe('test@example.com');
      expect('status' in profile).toBe(false);
      expect('userPoolId' in profile).toBe(false);
    });
  });

  describe('updateLastLogin()', () => {
    const mockUpdatedUser: User = {
      id: 'cognito-sub-123',
      email: 'test@example.com',
      name: 'Test User',
      userPoolId: 'pool-123',
      status: 'active',
      emailVerified: true,
      createdAt: '2025-01-19T00:00:00.000Z',
      updatedAt: '2025-01-19T12:00:00.000Z',
      lastLoginAt: '2025-01-19T12:00:00.000Z',
      toUserProfile() {
        return {
          id: this.id,
          email: this.email,
          name: this.name,
          emailVerified: this.emailVerified,
          createdAt: this.createdAt,
          updatedAt: this.updatedAt,
          lastLoginAt: this.lastLoginAt,
        };
      },
    };

    it('should update lastLoginAt and return updated user', async () => {
      mockSend.mockResolvedValueOnce({ Attributes: mockUpdatedUser });

      const result = await repository.updateLastLogin('cognito-sub-123');

      expect(result.lastLoginAt).toBe('2025-01-19T12:00:00.000Z');
      expect(result.updatedAt).toBe('2025-01-19T12:00:00.000Z');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should throw error when user not found', async () => {
      mockSend.mockResolvedValueOnce({ Attributes: undefined });

      await expect(
        repository.updateLastLogin('nonexistent-id')
      ).rejects.toThrow('User not found');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should throw error on DynamoDB failure', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(
        repository.updateLastLogin('cognito-sub-123')
      ).rejects.toThrow('Failed to update last login');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should use UpdateCommand with correct parameters', async () => {
      mockSend.mockResolvedValueOnce({ Attributes: mockUpdatedUser });

      await repository.updateLastLogin('cognito-sub-123');

      const calledCommand = mockSend.mock.calls[0][0];
      expect(calledCommand.input.TableName).toBe('UsersTable');
      expect(calledCommand.input.Key).toEqual({ id: 'cognito-sub-123' });
      expect(calledCommand.input.UpdateExpression).toContain('SET lastLoginAt');
      expect(calledCommand.input.UpdateExpression).toContain('updatedAt');
      expect(calledCommand.input.ReturnValues).toBe('ALL_NEW');
    });
  });

  describe('exists()', () => {
    it('should return true when user exists', async () => {
      mockSend.mockResolvedValueOnce({ Item: { id: 'cognito-sub-123' } });

      const result = await repository.exists('cognito-sub-123');

      expect(result).toBe(true);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return false when user does not exist', async () => {
      mockSend.mockResolvedValueOnce({ Item: undefined });

      const result = await repository.exists('nonexistent-id');

      expect(result).toBe(false);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should throw error on DynamoDB failure', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(repository.exists('cognito-sub-123')).rejects.toThrow(
        'Failed to check user existence'
      );
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should use GetCommand with ProjectionExpression', async () => {
      mockSend.mockResolvedValueOnce({ Item: { id: 'cognito-sub-123' } });

      await repository.exists('cognito-sub-123');

      const calledCommand = mockSend.mock.calls[0][0];
      expect(calledCommand.input.TableName).toBe('UsersTable');
      expect(calledCommand.input.Key).toEqual({ id: 'cognito-sub-123' });
      expect(calledCommand.input.ProjectionExpression).toBe('id');
    });
  });
});
