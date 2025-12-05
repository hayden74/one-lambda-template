/**
 * Users Service
 * Feature: feat-users-me-endpoint
 *
 * Business logic layer for user operations.
 * Handles data retrieval, transformations, and business rules.
 *
 * Responsibilities:
 * - Fetch user data from repository
 * - Apply business rules (e.g., check user status)
 * - Transform data models (UserRecord → UserProfile)
 *
 * @module features/users/users.service
 */

import * as usersRepo from '../../data/usersRepository';
import { AppError } from '../../lib/errors';
import type { UserProfile } from '../../models/user';
import { logger } from '../../lib/logger';

/**
 * Get user profile by user ID
 *
 * Fetches user from repository, validates status, and returns public profile.
 *
 * Business Rules:
 * - User must exist (404 if not found)
 * - User status must be 'active' (403 if inactive)
 *
 * @param userId - User ID (Cognito sub)
 * @param correlationId - Optional correlation ID for logging
 * @returns UserProfile - Public user profile (excludes internal fields)
 * @throws AppError.notFound - If user doesn't exist
 * @throws AppError.forbidden - If user account is inactive
 *
 * @example
 * ```typescript
 * const profile = await getUserProfile('user-123-456', 'req-abc');
 * // Returns: { id, email, name, emailVerified, createdAt, updatedAt, lastLoginAt }
 * ```
 */
export async function getUserProfile(
  userId: string,
  correlationId?: string
): Promise<UserProfile> {
  // Fetch user from repository
  const userRecord = await usersRepo.getById(userId);

  // Check user exists
  if (!userRecord) {
    logger.info('User not found', {
      userId,
      correlationId,
    });

    throw AppError.notFound('User not found');
  }

  // Apply business rule: Check user status
  if (userRecord.status !== 'active') {
    logger.info('Inactive user attempted access', {
      userId,
      status: userRecord.status,
      correlationId,
    });

    throw AppError.forbidden('Account inactive');
  }

  // Transform to public profile (excludes sensitive fields: status, userPoolId)
  const profile: UserProfile = {
    id: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    emailVerified: userRecord.emailVerified,
    createdAt: userRecord.createdAt,
    updatedAt: userRecord.updatedAt,
    lastLoginAt: userRecord.lastLoginAt,
  };

  logger.info('User profile fetched successfully', {
    userId,
    correlationId,
  });

  return profile;
}

/**
 * Create a new user profile in DynamoDB
 *
 * Creates a user record after successful Cognito user creation.
 * This is typically called during the signup process.
 *
 * @param params - User creation parameters
 * @param params.userId - User ID (Cognito sub)
 * @param params.email - User's email address
 * @param params.name - User's display name
 * @param params.userPoolId - Cognito User Pool ID
 * @param params.correlationId - Optional correlation ID for logging
 * @returns Promise that resolves when user is created
 * @throws Error if user already exists or DynamoDB operation fails
 *
 * @example
 * ```typescript
 * await createUser({
 *   userId: 'cognito-sub-123',
 *   email: 'user@example.com',
 *   name: 'John Doe',
 *   userPoolId: 'ap-southeast-2_sBj0gLxC1',
 *   correlationId: 'req-abc'
 * });
 * ```
 */
export async function createUser(params: {
  userId: string;
  email: string;
  name: string;
  userPoolId: string;
  correlationId?: string;
}): Promise<void> {
  const { userId, email, name, userPoolId, correlationId } = params;
  const now = new Date().toISOString();

  const user: usersRepo.User = {
    id: userId,
    email,
    name,
    userPoolId,
    status: 'active',
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };

  await usersRepo.create(user);

  logger.info('User profile created in DynamoDB', {
    userId,
    email,
    correlationId,
  });
}

/**
 * Update last login timestamp for a user
 *
 * Updates the lastLoginAt field in the user record.
 * Typically called asynchronously (fire-and-forget) after successful authentication.
 *
 * @param userId - User ID to update
 * @param correlationId - Optional correlation ID for logging
 * @returns Promise that resolves when update completes
 *
 * @example
 * ```typescript
 * // Fire-and-forget pattern
 * updateLastLoginAt('user-123', 'req-abc').catch(error => {
 *   logger.error('Failed to update lastLoginAt', { error });
 * });
 * ```
 */
export async function updateLastLoginAt(
  userId: string,
  correlationId?: string
): Promise<void> {
  const now = new Date().toISOString();

  await usersRepo.update(userId, {
    lastLoginAt: now,
    updatedAt: now,
  });

  logger.info('Updated lastLoginAt', {
    userId,
    lastLoginAt: now,
    correlationId,
  });
}
