import { describe, it, expect } from 'vitest';
import { authOpenApiFragment } from './auth.openapi';

describe('Auth OpenAPI Fragment', () => {
  it('should define paths for auth endpoints', () => {
    expect(authOpenApiFragment.paths).toBeDefined();
    expect(authOpenApiFragment.paths).toHaveProperty('/api/v1/auth/signup');
    expect(authOpenApiFragment.paths).toHaveProperty(
      '/api/v1/auth/forgot-password'
    );
  });

  it('should define POST method for signup endpoint', () => {
    const signupPath = (authOpenApiFragment.paths as any)[
      '/api/v1/auth/signup'
    ];
    expect(signupPath).toHaveProperty('post');
    expect(signupPath.post.summary).toBe('User signup');
    expect(signupPath.post.tags).toContain('Authentication');
    expect(signupPath.post.operationId).toBe('signup');
  });

  it('should define POST method for forgot-password endpoint', () => {
    const forgotPasswordPath = (authOpenApiFragment.paths as any)[
      '/api/v1/auth/forgot-password'
    ];
    expect(forgotPasswordPath).toHaveProperty('post');
    expect(forgotPasswordPath.post.summary).toBe('Forgot password');
    expect(forgotPasswordPath.post.tags).toContain('Authentication');
    expect(forgotPasswordPath.post.operationId).toBe('forgotPassword');
  });

  it('should define required schemas', () => {
    expect(authOpenApiFragment.components?.schemas).toBeDefined();
    expect(authOpenApiFragment.components?.schemas).toHaveProperty(
      'SignupRequest'
    );
    expect(authOpenApiFragment.components?.schemas).toHaveProperty(
      'ForgotPasswordRequest'
    );
    expect(authOpenApiFragment.components?.schemas).toHaveProperty(
      'AuthSuccessResponse'
    );
    expect(authOpenApiFragment.components?.schemas).toHaveProperty(
      'ErrorResponse'
    );
  });

  it('should define SignupRequest schema with required fields', () => {
    const signupSchema = (authOpenApiFragment.components?.schemas as any)[
      'SignupRequest'
    ];
    expect(signupSchema.type).toBe('object');
    expect(signupSchema.required).toEqual(['email', 'name']);
    expect(signupSchema.properties).toHaveProperty('email');
    expect(signupSchema.properties).toHaveProperty('name');
    expect(signupSchema.properties.email.format).toBe('email');
  });

  it('should define ForgotPasswordRequest schema with action enum', () => {
    const forgotPasswordSchema = (
      authOpenApiFragment.components?.schemas as any
    )['ForgotPasswordRequest'];
    expect(forgotPasswordSchema.type).toBe('object');
    expect(forgotPasswordSchema.required).toContain('action');
    expect(forgotPasswordSchema.required).toContain('email');
    expect(forgotPasswordSchema.properties.action.enum).toEqual([
      'request',
      'confirm',
    ]);
  });

  it('should define response codes for signup endpoint', () => {
    const signupPath = (authOpenApiFragment.paths as any)[
      '/api/v1/auth/signup'
    ];
    expect(signupPath.post.responses).toHaveProperty('200');
    expect(signupPath.post.responses).toHaveProperty('400');
    expect(signupPath.post.responses).toHaveProperty('409');
    expect(signupPath.post.responses).toHaveProperty('500');
  });

  it('should define response codes for forgot-password endpoint', () => {
    const forgotPasswordPath = (authOpenApiFragment.paths as any)[
      '/api/v1/auth/forgot-password'
    ];
    expect(forgotPasswordPath.post.responses).toHaveProperty('200');
    expect(forgotPasswordPath.post.responses).toHaveProperty('400');
    expect(forgotPasswordPath.post.responses).toHaveProperty('404');
    expect(forgotPasswordPath.post.responses).toHaveProperty('500');
  });
});
