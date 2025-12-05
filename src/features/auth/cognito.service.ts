/**
 * Cognito Service
 *
 * Service layer for Cognito user management operations.
 * Handles business logic, validation, and orchestration of Cognito operations.
 *
 * Responsibilities:
 * - Business logic for user management
 * - Data validation and normalization
 * - Orchestration between repository and other services
 *
 * Constitutional Compliance:
 * - Service layer pattern (architecture.md Section 3)
 * - Functional module exports pattern
 * - Delegates data access to cognito.repository
 *
 * @module features/auth/cognito.service
 */

import {
  AdminCreateUserCommandOutput,
  AdminGetUserCommandOutput,
} from '@aws-sdk/client-cognito-identity-provider';
import { logger } from '../../lib/logger';
import { normalizeEmail, normalizeName } from './utils';
import * as cognitoRepository from './cognito.repository';

/**
 * Create a new user in Cognito with temporary password
 *
 * Business logic:
 * - Normalizes email and name
 * - Validates input format
 * - Delegates to repository for actual creation
 *
 * @param email - Raw user email
 * @param name - Raw user display name
 * @param temporaryPassword - Initial password (must meet Cognito requirements)
 * @returns Cognito user creation response
 * @throws Error if validation or creation fails
 */
export async function createUser(
  email: string,
  name: string,
  temporaryPassword: string
): Promise<AdminCreateUserCommandOutput> {
  // Business logic: normalize inputs
  const normalizedEmail = normalizeEmail(email);
  const normalizedName = normalizeName(name);

  logger.info('Creating Cognito user', {
    email: normalizedEmail,
    name: normalizedName,
  });

  // Delegate to repository
  return await cognitoRepository.createUser(
    normalizedEmail,
    normalizedName,
    temporaryPassword
  );
}

/**
 * Get user details by email
 *
 * Business logic:
 * - Normalizes email
 * - Retrieves user from Cognito
 *
 * @param email - Raw user email
 * @returns Cognito user details
 * @throws UserNotFoundException if user doesn't exist
 */
export async function getUserByEmail(
  email: string
): Promise<AdminGetUserCommandOutput> {
  // Business logic: normalize email
  const normalizedEmail = normalizeEmail(email);

  logger.info('Getting Cognito user', { email: normalizedEmail });

  // Delegate to repository
  return await cognitoRepository.getUserByEmail(normalizedEmail);
}

/**
 * Reset user password (sends verification code via email)
 *
 * Business logic:
 * - Normalizes username
 * - Initiates password reset flow
 *
 * @param username - Raw username (email)
 * @throws Error if reset fails
 */
export async function resetUserPassword(username: string): Promise<void> {
  // Business logic: normalize username
  const normalizedUsername = normalizeEmail(username);

  logger.info('Resetting user password', { username: normalizedUsername });

  // Delegate to repository
  await cognitoRepository.resetUserPassword(normalizedUsername);
}

/**
 * Set user password directly (admin operation)
 *
 * Business logic:
 * - Normalizes username
 * - Sets permanent password
 *
 * @param username - Raw username (email)
 * @param password - New permanent password
 * @throws Error if operation fails
 */
export async function setUserPassword(
  username: string,
  password: string
): Promise<void> {
  // Business logic: normalize username
  const normalizedUsername = normalizeEmail(username);

  logger.info('Setting user password', { username: normalizedUsername });

  // Delegate to repository
  await cognitoRepository.setUserPassword(normalizedUsername, password);
}

/**
 * Delete user from Cognito (used for rollback scenarios)
 *
 * Business logic:
 * - Normalizes username
 * - Deletes user from Cognito
 *
 * @param username - Raw username (email) to delete
 * @throws Error if deletion fails
 */
export async function deleteUser(username: string): Promise<void> {
  // Business logic: normalize username
  const normalizedUsername = normalizeEmail(username);

  logger.info('Deleting Cognito user', { username: normalizedUsername });

  // Delegate to repository
  await cognitoRepository.deleteUser(normalizedUsername);
}
