# Service Layer Implementation Guide

## Overview

The service layer contains business logic and orchestrates data access. It sits between controllers (HTTP layer) and repositories (data layer).

## Responsibilities

### ✅ Service Layer Should:

- Execute business logic
- Transform DB entities to domain models
- Coordinate multiple repository calls
- Handle domain-specific validation
- Be testable without HTTP context
- Return domain objects (User, Product, etc.)

### ❌ Service Layer Should NOT:

- Know about HTTP requests/responses
- Handle route parsing or middleware
- Throw HTTP-specific errors (use domain errors, controller translates)
- Access request/response objects directly
- Contain HTTP status codes

## File Structure

```typescript
// features/users/users.service.ts
import dayjs from 'dayjs';
import { v4 as uuidv4 } from 'uuid';
import * as usersRepo from '../../data/usersRepo';
import { USER_ENTITY_TYPE } from '../../data/usersEntity';
import type {
  User,
  NewUser,
  UserListOptions,
  UserListResult,
} from './users.types';
import type { UserItem } from '../../data/usersEntity';

/**
 * Transform DB entity to domain model
 * Removes internal fields (entityType) and sensitive data
 */
const toUser = (item: UserItem | null): User | null => {
  if (!item) return null;
  // Strip internal field
  const { entityType, ...rest } = item;
  return rest as User;
};

/**
 * Get user by ID
 */
export async function getUserById(id: string): Promise<User | null> {
  const item = await usersRepo.getById(id);
  return toUser(item);
}

/**
 * Create new user
 */
export async function createUser(input: NewUser): Promise<User> {
  const now = dayjs().toISOString();
  const user: User = {
    id: uuidv4(),
    createdAt: now,
    modifiedAt: now,
    ...input,
  };
  await usersRepo.create({ ...user, entityType: USER_ENTITY_TYPE });
  return user;
}

/**
 * List users with pagination
 */
export async function listUsers(
  options: UserListOptions = {}
): Promise<UserListResult> {
  const { items, nextToken } = await usersRepo.listAll(options);
  const users = items
    .map((item) => toUser(item))
    .filter((item): item is User => Boolean(item));
  return { users, nextToken };
}

/**
 * Update user
 */
export async function updateUser(
  id: string,
  input: Partial<NewUser>
): Promise<User | null> {
  const now = dayjs().toISOString();
  await usersRepo.update(id, { ...input, modifiedAt: now });
  const updated = await usersRepo.getById(id);
  return toUser(updated);
}

/**
 * Delete user
 */
export async function deleteUser(id: string): Promise<void> {
  await usersRepo.remove(id);
}
```

## Standard Service Methods

### Read Operations

```typescript
/**
 * Get single entity by ID
 * Returns null if not found (controller throws 404)
 */
export async function get{Entity}ById(id: string): Promise<{Entity} | null> {
  const item = await {entity}Repo.getById(id);
  return to{Entity}(item);
}

/**
 * List entities with pagination
 * Returns empty array if none found
 */
export async function list{Entities}(
  options: {Entity}ListOptions = {}
): Promise<{Entity}ListResult> {
  const { items, nextToken } = await {entity}Repo.listAll(options);
  const entities = items
    .map(item => to{Entity}(item))
    .filter((item): item is {Entity} => Boolean(item));
  return { entities, nextToken };
}
```

### Write Operations

```typescript
/**
 * Create new entity
 * Generates ID and timestamps
 */
export async function create{Entity}(input: New{Entity}): Promise<{Entity}> {
  const now = dayjs().toISOString();
  const entity: {Entity} = {
    id: uuidv4(),
    createdAt: now,
    modifiedAt: now,
    ...input
  };
  await {entity}Repo.create({ ...entity, entityType: {ENTITY}_TYPE });
  return entity;
}

/**
 * Update existing entity
 * Returns null if not found (controller throws 404)
 */
export async function update{Entity}(
  id: string,
  input: Partial<New{Entity}>
): Promise<{Entity} | null> {
  const now = dayjs().toISOString();
  await {entity}Repo.update(id, { ...input, modifiedAt: now });
  const updated = await {entity}Repo.getById(id);
  return to{Entity}(updated);
}

/**
 * Delete entity
 * No-op if not found
 */
export async function delete{Entity}(id: string): Promise<void> {
  await {entity}Repo.remove(id);
}
```

## Data Transformation Pattern

Always transform DB entities to domain models to hide internal fields:

```typescript
// DB entity (internal)
type UserItem = {
  id: string;
  email: string;
  name: string;
  entityType: string; // Internal DynamoDB field
  userPoolId: string; // Internal Cognito reference
  status: 'active' | 'inactive';
  // ... other fields
};

// Domain model (public)
type User = {
  id: string;
  email: string;
  name: string;
  status: 'active' | 'inactive';
  // ... other fields
  // Note: entityType and userPoolId excluded
};

// Transformation function
const toUser = (item: UserItem | null): User | null => {
  if (!item) return null;
  const { entityType, userPoolId, ...rest } = item;
  return rest as User;
};
```

## Complex Business Logic Example

```typescript
/**
 * Get user profile with computed fields
 */
export async function getUserProfile(
  userId: string
): Promise<UserProfile | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  // Compute additional fields
  const accountAge = dayjs().diff(dayjs(user.createdAt), 'days');
  const hasRecentActivity = user.lastLoginAt
    ? dayjs().diff(dayjs(user.lastLoginAt), 'days') < 30
    : false;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    accountAge,
    hasRecentActivity,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

/**
 * Activate user account (business logic)
 */
export async function activateUser(userId: string): Promise<User | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  // Business rule: Can't activate already active user
  if (user.status === 'active') {
    throw new Error('User already active');
  }

  // Update status
  return updateUser(userId, { status: 'active' });
}
```

## Multi-Repository Coordination

```typescript
/**
 * Delete user and all associated data
 */
export async function deleteUserWithData(userId: string): Promise<void> {
  // Coordinate multiple repository calls
  await Promise.all([
    usersRepo.remove(userId),
    userPreferencesRepo.deleteByUserId(userId),
    userSessionsRepo.deleteByUserId(userId),
  ]);
}

/**
 * Get user with related data
 */
export async function getUserWithPreferences(
  userId: string
): Promise<UserWithPreferences | null> {
  const [user, preferences] = await Promise.all([
    getUserById(userId),
    userPreferencesRepo.getByUserId(userId),
  ]);

  if (!user) return null;

  return {
    ...user,
    preferences: preferences || getDefaultPreferences(),
  };
}
```

## Testing Services

Services should be unit tested without HTTP context:

```typescript
// users.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as usersRepo from '../../data/usersRepo';
import * as usersService from './users.service';

// Mock repository
vi.mock('../../data/usersRepo');

describe('UserService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getUserById', () => {
    it('should return user when found', async () => {
      const mockUser = {
        id: '123',
        name: 'Test User',
        email: 'test@example.com',
        entityType: 'USER',
        status: 'active',
      };
      vi.mocked(usersRepo.getById).mockResolvedValue(mockUser);

      const result = await usersService.getUserById('123');

      expect(result).toEqual({
        id: '123',
        name: 'Test User',
        email: 'test@example.com',
        status: 'active',
        // entityType removed by transformation
      });
      expect(usersRepo.getById).toHaveBeenCalledWith('123');
    });

    it('should return null when not found', async () => {
      vi.mocked(usersRepo.getById).mockResolvedValue(null);

      const result = await usersService.getUserById('123');

      expect(result).toBeNull();
    });
  });

  describe('createUser', () => {
    it('should create user with generated ID and timestamps', async () => {
      const input = {
        name: 'New User',
        email: 'new@example.com',
      };
      vi.mocked(usersRepo.create).mockResolvedValue(undefined);

      const result = await usersService.createUser(input);

      expect(result).toMatchObject({
        name: 'New User',
        email: 'new@example.com',
      });
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeDefined();
      expect(result.modifiedAt).toBeDefined();
      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          ...input,
          entityType: 'USER',
        })
      );
    });
  });

  describe('listUsers', () => {
    it('should return paginated users', async () => {
      const mockItems = [
        { id: '1', name: 'User 1', entityType: 'USER' },
        { id: '2', name: 'User 2', entityType: 'USER' },
      ];
      vi.mocked(usersRepo.listAll).mockResolvedValue({
        items: mockItems,
        nextToken: 'token123',
      });

      const result = await usersService.listUsers({ limit: 10 });

      expect(result.users).toHaveLength(2);
      expect(result.nextToken).toBe('token123');
      expect(result.users[0].entityType).toBeUndefined(); // Transformed
    });

    it('should handle empty results', async () => {
      vi.mocked(usersRepo.listAll).mockResolvedValue({
        items: [],
        nextToken: undefined,
      });

      const result = await usersService.listUsers();

      expect(result.users).toEqual([]);
      expect(result.nextToken).toBeUndefined();
    });
  });
});
```

## Integration with Controllers

Controllers call services and handle HTTP concerns:

```typescript
// users.controller.ts
import * as usersService from './users.service';
import { AppError } from '../../lib/errors';
import { buildResponse } from '../../lib/http';
import type { AppRequest } from '../../lib/request';

export async function getUserOp(req: AppRequest) {
  const id = req.params?.id;
  if (!id) throw AppError.badRequest('Invalid id parameter');

  // Call service
  const user = await usersService.getUserById(id);

  // Handle not found
  if (!user) throw AppError.notFound('User not found', { id });

  // Return success response
  return buildResponse(200, {
    domain: 'users',
    method: req.method,
    user,
  });
}

export async function listUsersOp(req: AppRequest) {
  const { limit: limitRaw, nextToken } = req.query ?? {};

  // Parse and validate query params
  let limit: number | undefined;
  if (limitRaw !== undefined) {
    const parsed = Number(limitRaw);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw AppError.badRequest('Invalid limit parameter');
    }
    limit = parsed;
  }

  // Call service
  const result = await usersService.listUsers({
    limit,
    nextToken: nextToken ?? undefined,
  });

  // Return success response
  return buildResponse(200, {
    domain: 'users',
    method: req.method,
    users: result.users,
    ...(result.nextToken ? { nextToken: result.nextToken } : {}),
  });
}
```

## When to Create Service Layer

### ✅ Always Create Service Layer When:

- Feature has business logic beyond simple CRUD
- Need to transform DB entities to domain models
- Multiple repository calls need coordination
- Domain-specific validation required
- Logic will be reused across endpoints
- Computed fields or aggregations needed

### ⚠️ Service Layer Optional When:

- Pure pass-through to single repository method
- No transformations or business logic
- Very simple CRUD with no domain logic

**Best Practice:** Create service layer by default for consistency and future extensibility.

## Error Handling in Services

```typescript
/**
 * Services should throw domain errors
 * Controllers translate to HTTP errors
 */
export async function activateUser(userId: string): Promise<User | null> {
  const user = await getUserById(userId);
  if (!user) return null; // Let controller throw 404

  // Domain business rule violation
  if (user.status === 'active') {
    throw new Error('User already active'); // Domain error
  }

  return updateUser(userId, { status: 'active' });
}

// Controller handles translation
export async function activateUserOp(req: AppRequest) {
  const id = req.params?.id;
  if (!id) throw AppError.badRequest('Invalid id parameter');

  try {
    const user = await usersService.activateUser(id);
    if (!user) throw AppError.notFound('User not found', { id });

    return buildResponse(200, { domain: 'users', method: req.method, user });
  } catch (error) {
    if (error instanceof Error && error.message === 'User already active') {
      throw AppError.badRequest('User is already active');
    }
    throw error; // Re-throw unexpected errors
  }
}
```

## Summary Checklist

Before completing service implementation:

- [ ] Service functions are pure business logic
- [ ] No HTTP requests/responses referenced
- [ ] DB entities transformed to domain models
- [ ] All CRUD operations implemented
- [ ] Unit tests cover all methods
- [ ] Error handling uses domain errors
- [ ] JSDoc comments on all public functions
- [ ] Service imported by controller
