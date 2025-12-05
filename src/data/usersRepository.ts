/**
 * Users Repository
 *
 * Provides CRUD operations for User entities using DynamoDB Toolbox.
 *
 * Constitutional Compliance:
 * - Uses DynamoDB Toolbox repository pattern (core.md line 55, architecture.md line 39)
 * - Type-safe operations with schema validation
 * - Consistent error handling and logging
 *
 * @module data/usersRepository
 */

import { userRepository } from './usersEntity';
import type { UserItem } from './usersEntity';

// Re-export UserItem as User for convenience
export type User = UserItem;

/**
 * Get user by ID
 *
 * @param id - User ID (Cognito sub)
 * @returns User object if found, null otherwise
 * @throws Error if DynamoDB operation fails
 */
export async function getById(id: string): Promise<User | null> {
  const { Item } = await userRepository.get({ id });
  return Item ?? null;
}

/**
 * Create a new user
 *
 * @param user - User object to create
 * @throws Error if user already exists (conditional check fails)
 * @throws Error if DynamoDB operation fails
 */
export async function create(user: User): Promise<void> {
  await userRepository.put(user, {
    condition: { attr: 'id', exists: false },
  });
}

/**
 * List all users
 *
 * Note: Uses scan operation. For production with large datasets,
 * consider adding pagination or using a GSI with query.
 *
 * @returns Array of all users
 * @throws Error if DynamoDB operation fails
 */
export async function listAll(): Promise<User[]> {
  const result = await userRepository.scan();
  return result.Items ?? [];
}

/**
 * Update user attributes
 *
 * Performs a read-modify-write operation to update user attributes.
 * Only updates if the user exists (conditional check).
 *
 * @param id - User ID to update
 * @param attrs - Partial user attributes to update
 * @throws Error if DynamoDB operation fails
 */
export async function update(id: string, attrs: Partial<User>): Promise<void> {
  const existing = await getById(id);
  if (!existing) return;

  const updated: User = { ...existing, ...attrs, id };
  await userRepository.put(updated, {
    condition: { attr: 'id', exists: true },
  });
}

/**
 * Delete a user
 *
 * @param id - User ID to delete
 * @throws Error if DynamoDB operation fails
 */
export async function remove(id: string): Promise<void> {
  await userRepository.delete({ id });
}
