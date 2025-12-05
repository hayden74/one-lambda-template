import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { docClient } from './client';
import { logger } from '../../lib/logger';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import type { User } from '../../models/user';

dayjs.extend(utc);

/**
 * Data structure for creating a new user.
 * Contains required fields but excludes auto-generated timestamps and status.
 */
export interface CreateUserData {
  id: string;
  email: string;
  name: string;
  userPoolId: string;
  emailVerified: boolean;
}

/**
 * Repository for User entity CRUD operations with DynamoDB.
 * Implements data access layer with error handling and logging.
 *
 * @example
 * ```typescript
 * const repo = new UserRepository();
 * const user = await repo.getById('cognito-sub-123');
 * if (user) {
 *   console.log(user.email);
 * }
 * ```
 */
export class UserRepository {
  private readonly tableName: string;
  private readonly client: DynamoDBDocumentClient;

  /**
   * Creates a new UserRepository instance.
   * @throws {Error} If USERS_TABLE_NAME environment variable is not set
   */
  constructor() {
    this.tableName = process.env.USERS_TABLE_NAME || '';
    if (!this.tableName) {
      const error = new Error(
        'USERS_TABLE_NAME environment variable is required'
      );
      logger.error('UserRepository initialization failed', {
        error: error.message,
      });
      throw error;
    }
    this.client = docClient;
    logger.info('UserRepository initialized', { tableName: this.tableName });
  }

  /**
   * Retrieve a user by their unique ID.
   *
   * @param id - The unique user identifier (Cognito sub)
   * @returns Promise resolving to User object if found, null otherwise
   * @throws {Error} If DynamoDB operation fails
   *
   * @example
   * ```typescript
   * const user = await repo.getById('cognito-sub-123');
   * if (user) {
   *   console.log(`Found user: ${user.email}`);
   * }
   * ```
   */
  async getById(id: string): Promise<User | null> {
    logger.info('UserRepository.getById called', { id });

    try {
      const command = new GetCommand({
        TableName: this.tableName,
        Key: { id },
      });

      const response = await this.client.send(command);

      if (!response.Item) {
        logger.info('User not found', { id });
        return null;
      }

      logger.info('User retrieved successfully', { id });
      return response.Item as User;
    } catch (error) {
      logger.error('Failed to get user by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
        errorDetails: error,
      });
      throw new Error(
        `Failed to retrieve user: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Create a new user in the database.
   * Automatically sets createdAt, updatedAt timestamps and status='active'.
   *
   * @param data - User creation data
   * @returns Promise resolving to the created User object with timestamps
   * @throws {Error} If DynamoDB operation fails
   *
   * @example
   * ```typescript
   * const newUser = await repo.create({
   *   id: 'cognito-sub-123',
   *   email: 'test@example.com',
   *   name: 'Test User',
   *   userPoolId: 'pool-123',
   *   emailVerified: false
   * });
   * ```
   */
  async create(data: CreateUserData): Promise<User> {
    logger.info('UserRepository.create called', { email: data.email });

    const now = dayjs().utc().toISOString();
    const user: User = {
      ...data,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      toUserProfile() {
        return {
          id: this.id,
          email: this.email,
          name: this.name,
          emailVerified: this.emailVerified,
          createdAt: this.createdAt,
          updatedAt: this.updatedAt,
          lastLoginAt: this.lastLoginAt,
        };
      },
    };

    try {
      const command = new PutCommand({
        TableName: this.tableName,
        Item: user,
      });

      await this.client.send(command);
      logger.info('User created successfully', {
        id: user.id,
        email: user.email,
      });
      return user;
    } catch (error) {
      logger.error('Failed to create user', {
        email: data.email,
        error: error instanceof Error ? error.message : 'Unknown error',
        errorDetails: error,
      });
      throw new Error(
        `Failed to create user: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Update the last login timestamp for a user.
   * Sets lastLoginAt to current UTC time and updates updatedAt.
   *
   * @param id - The unique user identifier (Cognito sub)
   * @returns Promise resolving to the updated User object
   * @throws {Error} If user not found or DynamoDB operation fails
   *
   * @example
   * ```typescript
   * const user = await repo.updateLastLogin('cognito-sub-123');
   * console.log(`Last login: ${user.lastLoginAt}`);
   * ```
   */
  async updateLastLogin(id: string): Promise<User> {
    logger.info('UserRepository.updateLastLogin called', { id });

    const now = dayjs().utc().toISOString();

    try {
      const command = new UpdateCommand({
        TableName: this.tableName,
        Key: { id },
        UpdateExpression:
          'SET lastLoginAt = :lastLoginAt, updatedAt = :updatedAt',
        ExpressionAttributeValues: {
          ':lastLoginAt': now,
          ':updatedAt': now,
        },
        ReturnValues: 'ALL_NEW',
      });

      const response = await this.client.send(command);

      if (!response.Attributes) {
        const error = new Error('User not found');
        logger.error('Failed to update last login: user not found', { id });
        throw error;
      }

      logger.info('Last login updated successfully', { id });
      return response.Attributes as User;
    } catch (error) {
      logger.error('Failed to update last login', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
        errorDetails: error,
      });
      throw new Error(
        `Failed to update last login: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Check if a user exists in the database.
   *
   * @param id - The unique user identifier (Cognito sub)
   * @returns Promise resolving to true if user exists, false otherwise
   * @throws {Error} If DynamoDB operation fails
   *
   * @example
   * ```typescript
   * const userExists = await repo.exists('cognito-sub-123');
   * if (userExists) {
   *   console.log('User found');
   * }
   * ```
   */
  async exists(id: string): Promise<boolean> {
    logger.info('UserRepository.exists called', { id });

    try {
      const command = new GetCommand({
        TableName: this.tableName,
        Key: { id },
        ProjectionExpression: 'id', // Only fetch id to minimize data transfer
      });

      const response = await this.client.send(command);
      const exists = !!response.Item;

      logger.info('User existence check completed', { id, exists });
      return exists;
    } catch (error) {
      logger.error('Failed to check user existence', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
        errorDetails: error,
      });
      throw new Error(
        `Failed to check user existence: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
