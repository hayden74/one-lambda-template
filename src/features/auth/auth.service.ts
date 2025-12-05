/**
 * Auth Service
 *
 * Business logic layer for authentication operations.
 * Orchestrates between cognitoService and usersService to maintain data consistency.
 *
 * Responsibilities:
 * - User signup with atomic rollback on failure
 * - Password reset flows
 * - Coordinate Cognito and DynamoDB operations
 *
 * @module features/auth/auth.service
 */

import * as cognitoService from './cognito.service';
import * as usersService from '../users/users.service';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { generateTemporaryPassword } from './utils';
import { getConfig } from '../../lib/config';
import { AdminCreateUserCommandOutput } from '@aws-sdk/client-cognito-identity-provider';

/**
 * Sign up a new user
 *
 * Creates user in Cognito and DynamoDB atomically.
 * If DynamoDB creation fails, rolls back the Cognito user.
 *
 * @param email - User's email address
 * @param name - User's display name
 * @param correlationId - Optional correlation ID for logging
 * @returns Object containing success message and temporary password info
 * @throws AppError.conflict - If user already exists
 * @throws AppError.badRequest - For invalid parameters
 * @throws Error - For unexpected errors
 */
export async function signup(
  email: string,
  name: string,
  correlationId?: string
): Promise<{ message: string }> {
  logger.info('Starting user signup', { email, name, correlationId });

  // Generate temporary password
  const temporaryPassword = generateTemporaryPassword();

  let cognitoResult: AdminCreateUserCommandOutput | undefined;
  let userId: string | undefined;

  try {
    // Step 1: Create user in Cognito
    cognitoResult = await cognitoService.createUser(
      email,
      name,
      temporaryPassword
    );

    logger.info(
      'Cognito user created successfully',
      JSON.stringify(cognitoResult)
    );

    // Extract user ID (sub) from Cognito response
    userId = cognitoResult.User?.Attributes?.find(
      (attr) => attr.Name === 'sub'
    )?.Value;

    if (!userId) {
      logger.info('ERROR xxxxx');
      logger.error('Failed to extract user ID from Cognito response', {
        email,
        correlationId,
      });
      throw new Error('Failed to extract user ID from Cognito');
    }

    // Step 2: Create user profile in DynamoDB
    const config = getConfig();
    await usersService.createUser({
      userId,
      email,
      name,
      userPoolId: config.aws.userPoolId,
      correlationId,
    });

    logger.info('User signup completed successfully', {
      userId,
      email,
      correlationId,
    });

    // Log security event
    logger.info('Security event', {
      eventType: 'signup.success',
      userId,
      email,
      correlationId,
    });

    return {
      message:
        'User created successfully. Please check your email for temporary password.',
    };
  } catch (error: unknown) {
    // If we created the Cognito user but failed to create DynamoDB record, rollback
    if (userId && cognitoResult?.User?.Username) {
      logger.warn(
        'Rolling back Cognito user due to DynamoDB creation failure',
        {
          userId,
          email,
          username: cognitoResult.User.Username,
          error: error.message,
          correlationId,
        }
      );

      try {
        await cognitoService.deleteUser(cognitoResult.User.Username);
        logger.info('Cognito user rollback successful', {
          userId,
          email,
          correlationId,
        });
      } catch (rollbackError: unknown) {
        logger.error('Failed to rollback Cognito user', {
          userId,
          email,
          rollbackError:
            rollbackError instanceof Error
              ? rollbackError.message
              : String(rollbackError),
          originalError: error.message,
          correlationId,
        });
        // Note: This is a critical error - manual intervention may be required
      }
    }

    // Log security event
    const failureReason = error.name || error.message || 'Unknown error';
    logger.warn('Security event', {
      eventType: 'signup.failure',
      email,
      reason: failureReason,
      correlationId,
    });

    // Handle specific Cognito errors
    if (error.name === 'UsernameExistsException') {
      throw AppError.conflict('An account with this email already exists');
    }

    if (error.name === 'InvalidPasswordException') {
      throw AppError.badRequest('Invalid password format');
    }

    if (error.name === 'InvalidParameterException') {
      throw AppError.badRequest('Invalid input parameters');
    }

    // Re-throw all errors (including DynamoDB errors)
    throw error;
  }
}

/**
 * Request password reset (send verification code)
 *
 * Sends a password reset code to the user's email.
 *
 * @param email - User's email address
 * @param correlationId - Optional correlation ID for logging
 * @returns Object containing success message and username
 * @throws AppError.notFound - If user doesn't exist
 */
export async function requestPasswordReset(
  email: string,
  correlationId?: string
): Promise<{ message: string; username: string }> {
  logger.info('Password reset requested', { email, correlationId });

  try {
    // Get user to find actual username
    const user = await cognitoService.getUserByEmail(email);
    const actualUsername = user.Username;

    if (!actualUsername) {
      throw AppError.notFound('User not found with this email address');
    }

    // Send password reset code
    await cognitoService.resetUserPassword(actualUsername);

    logger.info('Password reset code sent', {
      email,
      username: actualUsername,
      correlationId,
    });

    // Log security event
    logger.info('Security event', {
      eventType: 'password.reset.requested',
      email,
      correlationId,
    });

    return {
      message: 'Password reset code sent to your email',
      username: actualUsername,
    };
  } catch (error: unknown) {
    const err = error as { name?: string; message?: string };
    if (err.name === 'UserNotFoundException') {
      throw AppError.notFound('User not found with this email address');
    }

    logger.error('Password reset request error', {
      email,
      error: err.name,
      message: err.message,
      correlationId,
    });

    throw error;
  }
}

/**
 * Confirm password reset (set new password)
 *
 * Sets a new password for the user (admin operation).
 * Note: This is an admin password reset flow, not a self-service flow with code verification.
 *
 * @param email - User's email address
 * @param newPassword - New password to set
 * @param correlationId - Optional correlation ID for logging
 * @returns Object containing success message
 * @throws AppError.notFound - If user doesn't exist
 * @throws AppError.badRequest - If password doesn't meet requirements
 */
export async function confirmPasswordReset(
  email: string,
  newPassword: string,
  correlationId?: string
): Promise<{ message: string }> {
  logger.info('Password reset confirmation', { email, correlationId });

  try {
    // Get user to find actual username
    const user = await cognitoService.getUserByEmail(email);
    const actualUsername = user.Username;

    if (!actualUsername) {
      throw AppError.notFound('User not found with this email address');
    }

    // Set new password
    await cognitoService.setUserPassword(actualUsername, newPassword);

    logger.info('Password reset successful', {
      email,
      username: actualUsername,
      correlationId,
    });

    // Log security event
    logger.info('Security event', {
      eventType: 'password.reset.success',
      email,
      correlationId,
    });

    return {
      message: 'Password reset successful',
    };
  } catch (error: unknown) {
    const err = error as { name?: string; message?: string };
    if (err.name === 'UserNotFoundException') {
      throw AppError.notFound('User not found with this email address');
    }

    if (err.name === 'InvalidPasswordException') {
      throw AppError.badRequest('Password does not meet requirements');
    }

    logger.error('Password reset confirm error', {
      email,
      error: err.name,
      message: err.message,
      correlationId,
    });

    // Log security event
    const failureReason = err.name || err.message || 'Unknown error';
    logger.warn('Security event', {
      eventType: 'password.reset.failure',
      email,
      reason: failureReason,
      correlationId,
    });

    throw error;
  }
}
