import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AppRequest } from '../../lib/request';
import { AppError } from '../../lib/errors';

// Mock auth service before importing controller
const mockAuthService = {
  signup: vi.fn(),
  requestPasswordReset: vi.fn(),
  confirmPasswordReset: vi.fn(),
};

vi.mock('./auth.service', () => mockAuthService);

vi.mock('../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// Import after mocks are set up
const { handleAuth } = await import('./auth.controller');

describe('Auth Controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('handleAuth - Routing', () => {
    it('routes POST /signup to signup handler', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@cognizant.com',
          name: 'Test User',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.signup.mockResolvedValue({
        message:
          'User created successfully. Please check your email for temporary password.',
      });

      const response = await handleAuth(request);

      expect(response.statusCode).toBe(200);
      expect(mockAuthService.signup).toHaveBeenCalledWith(
        'test@cognizant.com',
        'Test User',
        'test-123'
      );
    });

    it('routes POST /forgot-password to forgot password handler', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.requestPasswordReset.mockResolvedValue({
        message: 'Password reset code sent to your email',
        username: 'test-user',
      });

      const response = await handleAuth(request);

      expect(response.statusCode).toBe(200);
      expect(mockAuthService.requestPasswordReset).toHaveBeenCalledWith(
        'test@cognizant.com',
        'test-123'
      );
    });

    it('returns 404 for unknown endpoint', async () => {
      const request: AppRequest = {
        path: '/auth/unknown',
        method: 'GET',
        body: {},
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toThrow(AppError);
      await expect(handleAuth(request)).rejects.toThrow('Endpoint not found');
    });

    it('handles unexpected errors with 500', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@cognizant.com',
          name: 'Test User',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.signup.mockRejectedValue(new Error('Unexpected error'));

      await expect(handleAuth(request)).rejects.toThrow('Unexpected error');
    });
  });

  describe('handleSignup', () => {
    it('successfully creates a user with valid input', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'john.doe@cognizant.com',
          name: 'John Doe',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.signup.mockResolvedValue({
        message:
          'User created successfully. Please check your email for temporary password.',
      });

      const response = await handleAuth(request);

      expect(response.statusCode).toBe(200);
      expect(mockAuthService.signup).toHaveBeenCalledWith(
        'john.doe@cognizant.com',
        'John Doe',
        'test-123'
      );

      const body = JSON.parse(response.body as string);
      expect(body.domain).toBe('auth');
      expect(body.method).toBe('POST');
      expect(body.message).toContain('User created successfully');
    });

    it('returns 400 for missing email', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          name: 'John Doe',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toThrow(AppError);
      await expect(handleAuth(request)).rejects.toThrow(
        'Invalid signup request'
      );
    });

    it('returns 400 for missing name', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toThrow(AppError);
      await expect(handleAuth(request)).rejects.toThrow(
        'Invalid signup request'
      );
    });

    it('returns 400 for invalid email domain', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@gmail.com',
          name: 'Test User',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for invalid name (too short)', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@cognizant.com',
          name: 'A',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 409 for duplicate user (UsernameExistsException)', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'existing@cognizant.com',
          name: 'Existing User',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.conflict(
        'An account with this email already exists'
      );
      mockAuthService.signup.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 409 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for InvalidPasswordException', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@cognizant.com',
          name: 'Test User',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.badRequest('Invalid password format');
      mockAuthService.signup.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for InvalidParameterException', async () => {
      const request: AppRequest = {
        path: '/auth/signup',
        method: 'POST',
        body: {
          email: 'test@cognizant.com',
          name: 'Test User',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.badRequest('Invalid input parameters');
      mockAuthService.signup.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });
  });

  describe('handleForgotPassword - Request', () => {
    it('successfully sends password reset code', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.requestPasswordReset.mockResolvedValue({
        message: 'Password reset code sent to your email',
        username: 'test-user-123',
      });

      const response = await handleAuth(request);

      expect(response.statusCode).toBe(200);
      expect(mockAuthService.requestPasswordReset).toHaveBeenCalledWith(
        'test@cognizant.com',
        'test-123'
      );

      const body = JSON.parse(response.body as string);
      expect(body.domain).toBe('auth');
      expect(body.method).toBe('POST');
      expect(body.message).toContain('Password reset code sent');
      expect(body.username).toBe('test-user-123');
    });

    it('returns 400 for missing email', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for invalid email format', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
          email: 'invalid@gmail.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 404 for user not found', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
          email: 'notfound@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.notFound('User not found with this email address');
      mockAuthService.requestPasswordReset.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 404 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 404 when user has no Username', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.notFound('User not found with this email address');
      mockAuthService.requestPasswordReset.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 404 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });
  });

  describe('handleForgotPassword - Confirm', () => {
    it('successfully resets password with valid credentials', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'confirm',
          email: 'test@cognizant.com',
          newPassword: 'NewPass123!',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.confirmPasswordReset.mockResolvedValue({
        message: 'Password reset successful',
      });

      const response = await handleAuth(request);

      expect(response.statusCode).toBe(200);
      expect(mockAuthService.confirmPasswordReset).toHaveBeenCalledWith(
        'test@cognizant.com',
        'NewPass123!',
        'test-123'
      );

      const body = JSON.parse(response.body as string);
      expect(body.domain).toBe('auth');
      expect(body.method).toBe('POST');
      expect(body.message).toContain('Password reset successful');
    });

    it('returns 400 for missing newPassword', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'confirm',
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for invalid password format', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'confirm',
          email: 'test@cognizant.com',
          newPassword: 'weak',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 404 for user not found during confirm', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'confirm',
          email: 'notfound@cognizant.com',
          newPassword: 'NewPass123!',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.notFound('User not found with this email address');
      mockAuthService.confirmPasswordReset.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 404 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 404 when user has no Username during confirm', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'confirm',
          email: 'test@cognizant.com',
          newPassword: 'NewPass123!',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.notFound('User not found with this email address');
      mockAuthService.confirmPasswordReset.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 404 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for InvalidPasswordException during confirm', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'confirm',
          email: 'test@cognizant.com',
          newPassword: 'NewPass123!',
        },
        correlationId: 'test-123',
      } as AppRequest;

      const error = AppError.badRequest('Password does not meet requirements');
      mockAuthService.confirmPasswordReset.mockRejectedValue(error);

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 400 for invalid action', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'invalid',
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      await expect(handleAuth(request)).rejects.toMatchObject({ status: 400 });
      await expect(handleAuth(request)).rejects.toBeInstanceOf(AppError);
    });

    it('returns 500 for unexpected errors during password reset', async () => {
      const request: AppRequest = {
        path: '/auth/forgot-password',
        method: 'POST',
        body: {
          action: 'request',
          email: 'test@cognizant.com',
        },
        correlationId: 'test-123',
      } as AppRequest;

      mockAuthService.requestPasswordReset.mockRejectedValue(
        new Error('Unexpected error')
      );

      await expect(handleAuth(request)).rejects.toThrow('Unexpected error');
    });
  });
});
