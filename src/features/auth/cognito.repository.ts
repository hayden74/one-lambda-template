/**
 * Cognito Repository
 *
 * Data access layer for AWS Cognito operations.
 * Handles direct AWS SDK calls and abstracts Cognito-specific implementation.
 *
 * Responsibilities:
 * - Direct AWS Cognito SDK calls
 * - Error handling for AWS operations
 * - Data mapping from AWS responses
 *
 * Constitutional Compliance:
 * - Repository pattern (architecture.md Section 3)
 * - Functional module exports pattern
 * - Separates data access from business logic
 *
 * @module features/auth/cognito.repository
 */

import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminGetUserCommand,
  AdminResetUserPasswordCommand,
  AdminSetUserPasswordCommand,
  AdminDeleteUserCommand,
  AdminCreateUserCommandOutput,
  AdminGetUserCommandOutput,
} from '@aws-sdk/client-cognito-identity-provider';
import { getConfig } from '../../lib/config';
import { logger } from '../../lib/logger';

// Singleton client instance
let cognitoClient: CognitoIdentityProviderClient | null = null;
let userPoolId: string | null = null;

/**
 * Type guard for AWS SDK errors
 */
function isAwsError(
  error: unknown
): error is { name: string; message: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    'message' in error
  );
}

/**
 * Initialize Cognito client (lazy initialization)
 */
function initializeClient(): {
  client: CognitoIdentityProviderClient;
  poolId: string;
} {
  if (!cognitoClient || !userPoolId) {
    const config = getConfig();
    cognitoClient = new CognitoIdentityProviderClient({
      region: config.aws?.region || 'ap-southeast-2',
    });
    userPoolId = process.env.AWS_USER_POOL_ID || 'ap-southeast-2_sBj0gLxC1';

    logger.info('Cognito repository initialized', {
      region: config.aws?.region || 'ap-southeast-2',
      userPoolId,
    });
  }

  return { client: cognitoClient, poolId: userPoolId };
}

/**
 * Create a new user in Cognito with temporary password
 *
 * @param email - Normalized user email (username)
 * @param name - Normalized user display name
 * @param temporaryPassword - Initial password (must meet Cognito requirements)
 * @returns Cognito user creation response
 * @throws CognitoError if user creation fails
 */
export async function createUser(
  email: string,
  name: string,
  temporaryPassword: string
): Promise<AdminCreateUserCommandOutput> {
  const { client, poolId } = initializeClient();

  logger.info('Creating user in Cognito', { email, name });

  const command = new AdminCreateUserCommand({
    UserPoolId: poolId,
    Username: email,
    UserAttributes: [
      { Name: 'email', Value: email },
      { Name: 'email_verified', Value: 'true' },
      { Name: 'name', Value: name },
    ],
    TemporaryPassword: temporaryPassword,
    DesiredDeliveryMediums: ['EMAIL'],
  });

  try {
    const result = await client.send(command);
    logger.info('User created in Cognito', {
      email,
      username: result.User?.Username,
    });
    return result;
  } catch (error: unknown) {
    const err = isAwsError(error)
      ? error
      : { name: 'UnknownError', message: String(error) };
    logger.error('Failed to create user in Cognito', {
      email,
      error: err.name,
      message: err.message,
    });
    throw error;
  }
}

/**
 * Get user details by email (username)
 *
 * @param email - Normalized user email
 * @returns Cognito user details
 * @throws UserNotFoundException if user doesn't exist
 */
export async function getUserByEmail(
  email: string
): Promise<AdminGetUserCommandOutput> {
  const { client, poolId } = initializeClient();

  logger.info('Getting user from Cognito', { email });

  const command = new AdminGetUserCommand({
    UserPoolId: poolId,
    Username: email,
  });

  try {
    const result = await client.send(command);
    logger.info('User found in Cognito', {
      email,
      username: result.Username,
      userStatus: result.UserStatus,
    });
    return result;
  } catch (error: unknown) {
    const err = isAwsError(error)
      ? error
      : { name: 'UnknownError', message: String(error) };
    logger.error('Failed to get user from Cognito', {
      email,
      error: err.name,
      message: err.message,
    });
    throw error;
  }
}

/**
 * Reset user password (sends verification code via email)
 *
 * @param username - Cognito username (email)
 * @throws CognitoError if reset fails
 */
export async function resetUserPassword(username: string): Promise<void> {
  const { client, poolId } = initializeClient();

  logger.info('Resetting user password in Cognito', { username });

  const command = new AdminResetUserPasswordCommand({
    UserPoolId: poolId,
    Username: username,
  });

  try {
    await client.send(command);
    logger.info('Password reset initiated in Cognito', { username });
  } catch (error: unknown) {
    const err = isAwsError(error)
      ? error
      : { name: 'UnknownError', message: String(error) };
    logger.error('Failed to reset password in Cognito', {
      username,
      error: err.name,
      message: err.message,
    });
    throw error;
  }
}

/**
 * Set user password directly (admin operation)
 *
 * @param username - Cognito username (email)
 * @param password - New permanent password
 * @throws CognitoError if operation fails
 */
export async function setUserPassword(
  username: string,
  password: string
): Promise<void> {
  const { client, poolId } = initializeClient();

  logger.info('Setting user password in Cognito', { username });

  const command = new AdminSetUserPasswordCommand({
    UserPoolId: poolId,
    Username: username,
    Password: password,
    Permanent: true,
  });

  try {
    await client.send(command);
    logger.info('Password set in Cognito', { username });
  } catch (error: unknown) {
    const err = isAwsError(error)
      ? error
      : { name: 'UnknownError', message: String(error) };
    logger.error('Failed to set password in Cognito', {
      username,
      error: err.name,
      message: err.message,
    });
    throw error;
  }
}

/**
 * Delete user from Cognito (used for rollback scenarios)
 *
 * @param username - Cognito username (email) to delete
 * @throws CognitoError if deletion fails
 */
export async function deleteUser(username: string): Promise<void> {
  const { client, poolId } = initializeClient();

  logger.info('Deleting user from Cognito', { username });

  const command = new AdminDeleteUserCommand({
    UserPoolId: poolId,
    Username: username,
  });

  try {
    await client.send(command);
    logger.info('User deleted from Cognito', { username });
  } catch (error: unknown) {
    const err = isAwsError(error)
      ? error
      : { name: 'UnknownError', message: String(error) };
    logger.error('Failed to delete user from Cognito', {
      username,
      error: err.name,
      message: err.message,
    });
    throw error;
  }
}
