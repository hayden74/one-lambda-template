import { describe, it, expect } from 'vitest';
import type { User, UserProfile } from '../../src/models/user';

describe('UserProfile Contract', () => {
  describe('Field Exclusion', () => {
    it('should exclude status field from UserProfile', () => {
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

      const profile: UserProfile = user.toUserProfile();

      // Verify status is excluded
      expect('status' in profile).toBe(false);
      expect((profile as any).status).toBeUndefined();
    });

    it('should exclude userPoolId field from UserProfile', () => {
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

      const profile: UserProfile = user.toUserProfile();

      // Verify userPoolId is excluded
      expect('userPoolId' in profile).toBe(false);
      expect((profile as any).userPoolId).toBeUndefined();
    });
  });

  describe('Included Fields', () => {
    it('should include all public user fields', () => {
      const user: User = {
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

      const profile: UserProfile = user.toUserProfile();

      expect(profile.id).toBe('cognito-sub-123');
      expect(profile.email).toBe('test@example.com');
      expect(profile.name).toBe('Test User');
      expect(profile.emailVerified).toBe(true);
      expect(profile.createdAt).toBe('2025-01-19T00:00:00.000Z');
      expect(profile.updatedAt).toBe('2025-01-19T00:00:00.000Z');
      expect(profile.lastLoginAt).toBe('2025-01-19T12:00:00.000Z');
    });

    it('should handle optional lastLoginAt field', () => {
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

      const profile: UserProfile = userWithoutLastLogin.toUserProfile();

      expect(profile.lastLoginAt).toBeUndefined();
    });
  });

  describe('toUserProfile() Conversion', () => {
    it('should create independent copy without reference to original', () => {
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

      const profile1: UserProfile = user.toUserProfile();
      const profile2: UserProfile = user.toUserProfile();

      // Verify independent instances
      expect(profile1).not.toBe(profile2);
      expect(profile1).toEqual(profile2);
    });

    it('should preserve timestamp format during conversion', () => {
      const user: User = {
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

      const profile: UserProfile = user.toUserProfile();

      // Verify ISO 8601 format preserved
      expect(profile.createdAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
      expect(profile.updatedAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
      expect(profile.lastLoginAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
    });
  });
});
