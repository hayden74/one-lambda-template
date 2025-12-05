import { describe, it, expect } from 'vitest';
import type { User } from '../../src/models/user';

describe('User Model Contract', () => {
  describe('Required Fields', () => {
    it('should have all required fields with correct types', () => {
      // This test verifies the User interface has all required fields
      const user: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'ap-southeast-2_test',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
      };

      expect(user.id).toBeDefined();
      expect(user.email).toBeDefined();
      expect(user.name).toBeDefined();
      expect(user.userPoolId).toBeDefined();
      expect(user.status).toBeDefined();
      expect(user.emailVerified).toBeDefined();
      expect(user.createdAt).toBeDefined();
      expect(user.updatedAt).toBeDefined();
    });

    it('should accept only active or inactive for status field', () => {
      const activeUser: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
      };

      const inactiveUser: User = {
        ...activeUser,
        status: 'inactive',
      };

      expect(activeUser.status).toBe('active');
      expect(inactiveUser.status).toBe('inactive');
    });

    it('should have emailVerified as boolean type', () => {
      const user: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
      };

      expect(typeof user.emailVerified).toBe('boolean');
    });

    it('should have all timestamp fields as ISO 8601 strings', () => {
      const user: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
      };

      expect(typeof user.createdAt).toBe('string');
      expect(typeof user.updatedAt).toBe('string');
      // Verify ISO 8601 format
      expect(user.createdAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
      expect(user.updatedAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
    });
  });

  describe('Optional Fields', () => {
    it('should allow lastLoginAt to be undefined', () => {
      const userWithoutLastLogin: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
      };

      expect(userWithoutLastLogin.lastLoginAt).toBeUndefined();
    });

    it('should accept lastLoginAt as ISO 8601 string when provided', () => {
      const userWithLastLogin: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
        lastLoginAt: '2025-01-19T12:00:00.000Z',
      };

      expect(typeof userWithLastLogin.lastLoginAt).toBe('string');
      expect(userWithLastLogin.lastLoginAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
    });
  });

  describe('Backward Compatibility', () => {
    it('should preserve existing fields from original User interface', () => {
      const user: User = {
        id: 'cognito-sub-123',
        email: 'test@example.com',
        name: 'Test User',
        userPoolId: 'pool-123',
        status: 'active',
        emailVerified: true,
        createdAt: '2025-01-19T00:00:00.000Z',
        updatedAt: '2025-01-19T00:00:00.000Z',
      };

      // Original fields must still exist
      expect(user.email).toBe('test@example.com');
      expect(user.name).toBe('Test User');
      expect(user.userPoolId).toBe('pool-123');
    });
  });
});
