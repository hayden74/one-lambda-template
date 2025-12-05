/**
 * User Entity Definition using DynamoDB Toolbox
 *
 * Defines the User entity schema using DynamoDB Toolbox for type-safe,
 * schema-validated CRUD operations per constitutional requirements.
 *
 * Constitutional Compliance:
 * - Uses DynamoDB Toolbox per core.md line 55 (Database ORM | MUST)
 * - Implements type-safe data access per architecture.md line 39 (Repository pattern | MUST)
 */

import { Entity, EntityRepository, Table, schema } from 'dynamodb-toolbox';
import { docClient } from './ddb/client';
import type { User } from '../models/user';

const USERS_TABLE_NAME = process.env.USERS_TABLE || 'UsersTable';

/**
 * Users Table Configuration
 *
 * Defines the DynamoDB table structure with partition key.
 * Currently uses simple id-based partitioning.
 */
export const usersTable = new Table({
  name: USERS_TABLE_NAME,
  partitionKey: { name: 'id', type: 'string' },
  documentClient: docClient,
});

/**
 * User Entity Schema
 *
 * Defines the structure and validation rules for User records.
 * Schema maps to User interface from src/models/user.ts
 */
export const userEntity = new Entity({
  name: 'User',
  table: usersTable,
  entityAttribute: false, // Don't add implicit entity type field
  timestamps: false, // Manual timestamp management
  schema: schema.item({
    // Primary Key
    id: schema.string().key(),

    // Required Fields
    email: schema.string().required('always'),
    name: schema.string().required('always'),
    userPoolId: schema.string().required('always'),
    status: schema.string().enum('active', 'inactive').required('always'),
    emailVerified: schema.boolean().required('always'),

    // Timestamps (ISO 8601 strings)
    createdAt: schema.string().required('always'),
    updatedAt: schema.string().required('always'),

    // Optional Fields
    lastLoginAt: schema.string().optional(),
  }),
} as const);

/**
 * User Item Type
 *
 * TypeScript type representing a User record in DynamoDB.
 * Matches the User interface from src/models/user.ts (without toUserProfile method).
 */
export type UserItem = Omit<User, 'toUserProfile'>;

/**
 * User Repository
 *
 * Type-safe repository built from the userEntity.
 * Provides get, put, update, delete, query, and scan operations.
 */
export const userRepository = userEntity.build(EntityRepository);
