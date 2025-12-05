import { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { AppRequest } from '../../lib/request';
import { buildResponse } from '../../lib/http';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import {
  validateSignupRequest,
  validatePasswordResetRequest,
  validatePasswordResetConfirmation,
  formatValidationErrors,
} from './validators.ajv';
import { SignupRequest, ForgotPasswordRequest } from './types';
import * as authService from './auth.service';

/**
 * Main auth handler - routes requests to specific handlers
 */
export async function handleAuth(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  const { path, method } = request;

  logger.info('Auth request received', {
    path,
    method,
    correlationId: request.correlationId,
  });

  // Route based on path
  if (path.includes('/signup') && method === 'POST') {
    return await handleSignup(request);
  }

  if (path.includes('/forgot-password') && method === 'POST') {
    return await handleForgotPassword(request);
  }

  throw AppError.notFound(`Endpoint not found: ${method} ${path}`);
}

/**
 * Handle user signup
 */
async function handleSignup(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  const body = request.body as SignupRequest;
  const { email, name } = body;

  logger.info('Signup request', {
    email,
    name,
    correlationId: request.correlationId,
  });

  // Validate input using AJV schema
  if (!validateSignupRequest(body)) {
    const errors = formatValidationErrors(validateSignupRequest.errors);
    throw AppError.badRequest('Invalid signup request', errors);
  }

  // Call auth service to handle signup (includes rollback on failure)
  const result = await authService.signup(email, name, request.correlationId);

  return buildResponse(200, {
    domain: 'auth',
    method: request.method,
    message: result.message,
  });
}

/**
 * Handle forgot password (request or confirm)
 */
async function handleForgotPassword(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  const body = request.body as ForgotPasswordRequest;
  const { action, email, newPassword } = body;

  logger.info('Forgot password request', { action, email });

  if (action === 'request') {
    // Validate request action
    if (!validatePasswordResetRequest(body)) {
      const errors = formatValidationErrors(
        validatePasswordResetRequest.errors
      );
      throw AppError.badRequest('Invalid password reset request', errors);
    }
    return await handlePasswordResetRequestAction(
      email,
      request.method,
      request.correlationId
    );
  } else if (action === 'confirm') {
    // Validate confirm action
    if (!validatePasswordResetConfirmation(body)) {
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      throw AppError.badRequest('Invalid password reset request', errors);
    }
    return await handlePasswordResetConfirm(
      email,
      newPassword!,
      request.method,
      request.correlationId
    );
  } else {
    throw AppError.badRequest('Invalid action. Must be "request" or "confirm"');
  }
}

/**
 * Request password reset (send code)
 */
async function handlePasswordResetRequestAction(
  email: string,
  method: string,
  correlationId?: string
): Promise<APIGatewayProxyStructuredResultV2> {
  // Call auth service to handle password reset request
  const result = await authService.requestPasswordReset(email, correlationId);

  return buildResponse(200, {
    domain: 'auth',
    method: method,
    message: result.message,
    username: result.username,
  });
}

/**
 * Confirm password reset (set new password)
 */
async function handlePasswordResetConfirm(
  email: string,
  newPassword: string,
  method: string,
  correlationId?: string
): Promise<APIGatewayProxyStructuredResultV2> {
  // Call auth service to handle password reset confirmation
  const result = await authService.confirmPasswordReset(
    email,
    newPassword,
    correlationId
  );

  return buildResponse(200, {
    domain: 'auth',
    method: method,
    message: result.message,
  });
}
