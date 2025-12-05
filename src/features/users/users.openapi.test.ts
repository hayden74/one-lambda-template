import { describe, it, expect } from 'vitest';
import { usersOpenApiFragment } from './users.openapi';

describe('Users OpenAPI Fragment', () => {
  it('should define paths for users endpoints', () => {
    expect(usersOpenApiFragment.paths).toBeDefined();
    expect(usersOpenApiFragment.paths).toHaveProperty('/api/v1/users/me');
  });

  it('should define GET method for /users/me endpoint', () => {
    const usersPath = (usersOpenApiFragment.paths as any)['/api/v1/users/me'];
    expect(usersPath).toHaveProperty('get');
    expect(usersPath.get.summary).toBe('Get current user profile');
    expect(usersPath.get.tags).toContain('Users');
    expect(usersPath.get.operationId).toBe('getCurrentUserProfile');
  });

  it('should require JWT authentication for /users/me endpoint', () => {
    const usersPath = (usersOpenApiFragment.paths as any)['/api/v1/users/me'];
    expect(usersPath.get.security).toBeDefined();
    expect(usersPath.get.security).toEqual([{ bearerAuth: [] }]);
  });

  it('should define UserProfile schema', () => {
    expect(usersOpenApiFragment.components?.schemas).toBeDefined();
    expect(usersOpenApiFragment.components?.schemas).toHaveProperty(
      'UserProfile'
    );
  });

  it('should define UserProfile schema with required fields', () => {
    const userProfileSchema = (usersOpenApiFragment.components?.schemas as any)[
      'UserProfile'
    ];
    expect(userProfileSchema.type).toBe('object');
    expect(userProfileSchema.required).toEqual([
      'id',
      'email',
      'name',
      'emailVerified',
      'createdAt',
      'updatedAt',
    ]);
    expect(userProfileSchema.properties).toHaveProperty('id');
    expect(userProfileSchema.properties).toHaveProperty('email');
    expect(userProfileSchema.properties).toHaveProperty('name');
    expect(userProfileSchema.properties).toHaveProperty('emailVerified');
    expect(userProfileSchema.properties).toHaveProperty('createdAt');
    expect(userProfileSchema.properties).toHaveProperty('updatedAt');
    expect(userProfileSchema.properties).toHaveProperty('lastLoginAt');
  });

  it('should define correct field types in UserProfile schema', () => {
    const userProfileSchema = (usersOpenApiFragment.components?.schemas as any)[
      'UserProfile'
    ];
    expect(userProfileSchema.properties.id.type).toBe('string');
    expect(userProfileSchema.properties.id.format).toBe('uuid');
    expect(userProfileSchema.properties.email.type).toBe('string');
    expect(userProfileSchema.properties.email.format).toBe('email');
    expect(userProfileSchema.properties.name.type).toBe('string');
    expect(userProfileSchema.properties.emailVerified.type).toBe('boolean');
    expect(userProfileSchema.properties.createdAt.type).toBe('string');
    expect(userProfileSchema.properties.createdAt.format).toBe('date-time');
    expect(userProfileSchema.properties.updatedAt.type).toBe('string');
    expect(userProfileSchema.properties.updatedAt.format).toBe('date-time');
    expect(userProfileSchema.properties.lastLoginAt.type).toBe('string');
    expect(userProfileSchema.properties.lastLoginAt.format).toBe('date-time');
    expect(userProfileSchema.properties.lastLoginAt.nullable).toBe(true);
  });

  it('should define response codes for /users/me endpoint', () => {
    const usersPath = (usersOpenApiFragment.paths as any)['/api/v1/users/me'];
    expect(usersPath.get.responses).toHaveProperty('200');
    expect(usersPath.get.responses).toHaveProperty('401');
    expect(usersPath.get.responses).toHaveProperty('404');
    expect(usersPath.get.responses).toHaveProperty('500');
  });

  it('should reference UserProfile schema in 200 response', () => {
    const usersPath = (usersOpenApiFragment.paths as any)['/api/v1/users/me'];
    const response200 = usersPath.get.responses['200'];
    expect(response200.content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/UserProfile',
    });
  });
});
