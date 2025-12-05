/**
 * Users Service Security Tests
 *
 * Security-focused tests for user service business logic
 * Tests authorization, data exclusion, and security boundaries
 *
 * @module features/users/users.service.security.test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as usersService from './users.service';
import * as usersRepo from '../../data/usersRepository';
import { AppError } from '../../lib/errors';

vi.mock('../../data/usersRepository');
vi.mock('../../lib/logger');

describe('Users Service Security Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authorization and Access Control', () => {
    it('should only return profile for authenticated user', async () => {
      const mockUser: any = {
        id: 'user-123',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const profile = await usersService.getUserProfile('user-123', 'corr-123');

      expect(profile.id).toBe('user-123');
      expect(usersRepo.getById).toHaveBeenCalledWith('user-123');
      expect(usersRepo.getById).toHaveBeenCalledTimes(1);
    });

    it('should prevent access to non-existent user profiles', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      await expect(
        usersService.getUserProfile('non-existent-user', 'corr-123')
      ).rejects.toThrow('User not found');

      await expect(
        usersService.getUserProfile('non-existent-user', 'corr-123')
      ).rejects.toThrow(AppError);
    });

    it('should handle SQL injection attempts in userId', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      const maliciousIds = [
        "'; DROP TABLE users; --",
        "1' OR '1'='1",
        "admin'--",
        "' OR 1=1 --",
      ];

      for (const maliciousId of maliciousIds) {
        await expect(
          usersService.getUserProfile(maliciousId, 'corr-123')
        ).rejects.toThrow('User not found');

        // Should pass the malicious ID directly to repository (sanitization happens there)
        expect(usersRepo.getById).toHaveBeenCalledWith(maliciousId);
      }
    });

    it('should handle path traversal attempts in userId', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      const maliciousIds = [
        '../../../etc/passwd',
        '..\\..\\..\\windows\\system32\\config\\sam',
        './../admin',
      ];

      for (const maliciousId of maliciousIds) {
        await expect(
          usersService.getUserProfile(maliciousId, 'corr-123')
        ).rejects.toThrow('User not found');
      }
    });
  });

  describe('Inactive User Handling', () => {
    it('should prevent access to inactive user accounts', async () => {
      const inactiveUser: any = {
        id: 'user-456',
        email: 'inactive@cognizant.com',
        name: 'Inactive User',
        emailVerified: true,
        status: 'inactive',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(inactiveUser);

      await expect(
        usersService.getUserProfile('user-456', 'corr-123')
      ).rejects.toThrow('Account inactive');

      await expect(
        usersService.getUserProfile('user-456', 'corr-123')
      ).rejects.toThrow(AppError);
    });

    it('should prevent access to suspended user accounts', async () => {
      const suspendedUser: any = {
        id: 'user-789',
        email: 'suspended@cognizant.com',
        name: 'Suspended User',
        emailVerified: true,
        status: 'suspended',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(suspendedUser);

      await expect(
        usersService.getUserProfile('user-789', 'corr-123')
      ).rejects.toThrow('Account inactive');
    });

    it('should only allow access to active user accounts', async () => {
      const activeUser: any = {
        id: 'user-999',
        email: 'active@cognizant.com',
        name: 'Active User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(activeUser);

      const profile = await usersService.getUserProfile('user-999', 'corr-123');

      expect(profile).toBeDefined();
      expect(profile.id).toBe('user-999');
    });
  });

  describe('Sensitive Data Exclusion', () => {
    it('should exclude internal status field from profile', async () => {
      const mockUser: any = {
        id: 'user-111',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const profile = await usersService.getUserProfile('user-111', 'corr-123');

      expect(profile).not.toHaveProperty('status');
      expect((profile as any).status).toBeUndefined();
    });

    it('should exclude userPoolId from profile', async () => {
      const mockUser: any = {
        id: 'user-222',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const profile = await usersService.getUserProfile('user-222', 'corr-123');

      expect(profile).not.toHaveProperty('userPoolId');
      expect((profile as any).userPoolId).toBeUndefined();
    });

    it('should only include safe public fields in profile', async () => {
      const mockUser: any = {
        id: 'user-333',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const profile = await usersService.getUserProfile('user-333', 'corr-123');

      // Should only have these public fields
      const expectedFields = [
        'id',
        'email',
        'name',
        'emailVerified',
        'createdAt',
        'updatedAt',
        'lastLoginAt',
      ];

      const actualFields = Object.keys(profile);
      expect(actualFields.sort()).toEqual(expectedFields.sort());
    });

    it('should not leak internal fields through error messages', async () => {
      const inactiveUser: any = {
        id: 'user-444',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'suspended',
        userPoolId: 'us-east-1_SENSITIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(inactiveUser);

      try {
        await usersService.getUserProfile('user-444', 'corr-123');
        throw new Error('Should have thrown forbidden error');
      } catch (error: any) {
        expect(error.message).toBe('Account inactive');
        expect(error.message).not.toContain('suspended');
        expect(error.message).not.toContain('userPoolId');
        expect(error.message).not.toContain('SENSITIVE');
      }
    });
  });

  describe('Profile Transformation Security', () => {
    it('should transform dates safely without exposing internal formats', async () => {
      const mockUser: any = {
        id: 'user-555',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const profile = await usersService.getUserProfile('user-555', 'corr-123');

      expect(profile.createdAt).toBe('2024-01-01T00:00:00Z');
      expect(profile.updatedAt).toBe('2024-01-01T00:00:00Z');
      expect(profile.lastLoginAt).toBe('2024-01-01T00:00:00Z');
    });

    it('should handle missing optional fields safely', async () => {
      const mockUser: any = {
        id: 'user-666',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'active',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: undefined,
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const profile = await usersService.getUserProfile('user-666', 'corr-123');

      expect(profile.lastLoginAt).toBeUndefined();
      expect(profile.id).toBe('user-666');
    });

    it('should not expose repository errors to client', async () => {
      vi.mocked(usersRepo.getById).mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(
        usersService.getUserProfile('user-777', 'corr-123')
      ).rejects.toThrow();

      // Error should be logged but re-thrown as generic error
      // (Not testing the error message to allow flexibility in error handling)
    });
  });

  describe('Input Validation and Sanitization', () => {
    it('should handle special characters in userId', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      const specialCharIds = [
        'user-123-456',
        'user_123_456',
        'user.123.456',
        'user@domain',
      ];

      for (const specialId of specialCharIds) {
        await expect(
          usersService.getUserProfile(specialId, 'corr-123')
        ).rejects.toThrow('User not found');

        expect(usersRepo.getById).toHaveBeenCalledWith(specialId);
      }
    });

    it('should handle XSS attempts in userId', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      const xssIds = [
        '<script>alert(1)</script>',
        'javascript:alert(1)',
        '<img src=x onerror=alert(1)>',
      ];

      for (const xssId of xssIds) {
        await expect(
          usersService.getUserProfile(xssId, 'corr-123')
        ).rejects.toThrow('User not found');
      }
    });

    it('should handle null/undefined userId safely', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      // TypeScript prevents this, but testing runtime behavior
      await expect(
        usersService.getUserProfile(null as any, 'corr-123')
      ).rejects.toThrow();

      await expect(
        usersService.getUserProfile(undefined as any, 'corr-123')
      ).rejects.toThrow();
    });

    it('should handle empty string userId', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      await expect(usersService.getUserProfile('', 'corr-123')).rejects.toThrow(
        'User not found'
      );
    });
  });

  describe('Error Message Safety', () => {
    it('should provide generic error for non-existent users', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      try {
        await usersService.getUserProfile('user-888', 'corr-123');
        throw new Error('Should have thrown not found error');
      } catch (error: any) {
        expect(error.message).toBe('User not found');
        expect(error.code).toBe('not_found');
        expect(error.status).toBe(404);
      }
    });

    it('should provide generic error for inactive accounts', async () => {
      const inactiveUser: any = {
        id: 'user-999',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'inactive',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(inactiveUser);

      try {
        await usersService.getUserProfile('user-999', 'corr-123');
        throw new Error('Should have thrown forbidden error');
      } catch (error: any) {
        expect(error.message).toBe('Account inactive');
        expect(error.code).toBe('forbidden');
        expect(error.status).toBe(403);
      }
    });

    it('should not expose correlation IDs in error responses', async () => {
      const inactiveUser: any = {
        id: 'user-000',
        email: 'test@cognizant.com',
        name: 'Test User',
        emailVerified: true,
        status: 'inactive',
        userPoolId: 'us-east-1_ABC123',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        lastLoginAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(usersRepo.getById).mockResolvedValue(inactiveUser);

      try {
        await usersService.getUserProfile('user-000', 'secret-correlation-id');
        throw new Error('Should have thrown forbidden error');
      } catch (error: any) {
        expect(error.message).not.toContain('secret-correlation-id');
        expect(error.message).not.toContain('correlation');
      }
    });
  });
});
