# Research: GET /users/me Endpoint

**Feature**: feat-users-me-endpoint  
**Date**: 2025-11-19  
**Status**: Phase 0 Complete

---

## Research Objectives

This document captures technical decisions and research findings needed to implement the GET /api/v1/users/me endpoint.

---

## Decision 1: JWT Authentication Integration

**Question**: How does the existing JWT middleware attach user claims to the request, and what claims are available?

**Research**:

- Reviewed `src/features/auth/auth.controller.ts` - handles unauthenticated endpoints
- Checked `src/lib/request.ts` for AppRequest interface structure
- Examined JWT middleware implementation (feat-cognito-jwt-auth-middleware)

**Decision**: **Access user ID from `request.user.sub`**

**Rationale**:

- JWT middleware (already implemented, 93% quality) attaches user claims to request
- Request interface includes optional `user` object with Cognito claims
- `sub` field contains Cognito user ID (immutable identifier)
- Middleware runs before controller, so authenticated requests always have `request.user`
- Pattern: Check if `request.user` exists; if not, return 401

**Alternatives Considered**:

- **Extract from Authorization header manually**: Rejected - duplicates middleware logic
- **Pass user ID as path parameter**: Rejected - security risk, doesn't match /me pattern
- **Use email as identifier**: Rejected - email can change, sub is immutable

**Implementation Pattern**:

```typescript
export async function handleUsers(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  // JWT middleware already validated token and attached user claims
  if (!request.user?.sub) {
    return buildResponse(401, { error: 'Unauthorized' });
  }

  const userId = request.user.sub; // Cognito sub
  // ... fetch user from DynamoDB
}
```

---

## Decision 2: DynamoDB Toolbox Repository Usage

**Question**: How do we use the existing usersRepo with DynamoDB Toolbox for fetching and updating user records?

**Research**:

- Reviewed `src/data/usersRepo.ts` - DynamoDB Toolbox implementation (98% quality)
- Checked `src/data/usersEntity.ts` - Entity and schema definitions
- Reviewed `src/models/user.ts` - User and UserProfile interfaces

**Decision**: **Use `getById(sub)` and `update(sub, { lastLoginAt, updatedAt })`**

**Rationale**:

- usersRepo provides type-safe operations via DynamoDB Toolbox
- `getById()` returns `Promise<User | null>` - perfect for 404 handling
- `update()` accepts partial User attributes - ideal for timestamp updates
- DynamoDB Toolbox handles schema validation and type safety
- Repository already handles DynamoDB errors

**Alternatives Considered**:

- **Direct DocumentClient usage**: Rejected - violates constitution (core.md line 55)
- **Create new repository method**: Rejected - existing methods sufficient
- **Use separate getById and updateLastLogin**: Rejected - update() is more flexible

**Implementation Pattern**:

```typescript
import * as usersRepo from '../../data/usersRepo';
import { UserModel } from '../../models/user';

// Fetch user
const userRecord = await usersRepo.getById(userId);
if (!userRecord) {
  return buildResponse(404, { error: 'User not found' });
}

// Check status
const user = new UserModel(...Object.values(userRecord));
if (user.status === 'inactive') {
  return buildResponse(403, { error: 'Account inactive' });
}

// Return profile (async update happens separately)
return buildResponse(200, user.toUserProfile());
```

---

## Decision 3: Controller Pattern and Route Handling

**Question**: How should we structure the users controller following existing patterns?

**Research**:

- Reviewed `src/features/auth/auth.controller.ts` - 290 lines, routes POST /signup and /forgot-password
- Checked `src/features/index.ts` - handlerRegistry pattern
- Examined `src/lib/router.ts` - domain extraction and routing

**Decision**: **Single `handleUsers()` function with internal routing by path and method**

**Rationale**:

- Matches established auth.controller.ts pattern
- Router extracts domain ("users") and delegates to handler
- Handler checks path.includes('/me') && method === 'GET'
- Allows future expansion (POST /users, etc.) without changing router
- Centralizes all users-related logic in one controller

**Alternatives Considered**:

- **Separate handler per endpoint**: Rejected - over-engineering for single endpoint
- **Middleware-based routing**: Rejected - doesn't match codebase patterns
- **Nested handlers**: Rejected - adds complexity without benefit

**Implementation Pattern**:

```typescript
export async function handleUsers(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  const { path, method } = request;

  logger.info('Users request received', {
    path,
    method,
    correlationId: request.correlationId,
  });

  try {
    // Route to specific handler
    if (path.includes('/me') && method === 'GET') {
      return await handleGetMe(request);
    }

    return buildResponse(404, {
      error: `Endpoint not found: ${method} ${path}`,
    });
  } catch (error: any) {
    logger.error('Users handler error', {
      path,
      method,
      error: error.message,
      stack: error.stack,
    });

    return buildResponse(500, {
      error: 'Internal server error',
    });
  }
}
```

---

## Decision 4: Error Handling and Status Codes

**Question**: What error scenarios need handling and what status codes should be returned?

**Research**:

- Reviewed spec.md acceptance criteria (AC-004, AC-005, AC-006)
- Checked auth.controller.ts error handling patterns
- Examined buildResponse utility from src/lib/http.ts

**Decision**: **Return appropriate status codes with safe error messages**

**Rationale**:

- 401 Unauthorized: Missing or invalid JWT (handled by middleware + controller check)
- 403 Forbidden: User account status is 'inactive'
- 404 Not Found: User record doesn't exist in DynamoDB
- 500 Internal Server Error: Unexpected errors (DynamoDB failures, etc.)
- 200 OK: Successful profile retrieval

**Status Code Matrix**:

| Scenario         | Status | Error Message           | Logged?                |
| ---------------- | ------ | ----------------------- | ---------------------- |
| No JWT token     | 401    | "Unauthorized"          | Yes (warning)          |
| Invalid JWT      | 401    | "Unauthorized"          | Yes (middleware)       |
| User not found   | 404    | "User not found"        | Yes (info)             |
| Account inactive | 403    | "Account inactive"      | Yes (info)             |
| DynamoDB error   | 500    | "Internal server error" | Yes (error with stack) |
| Success          | 200    | (UserProfile data)      | Yes (info)             |

**Alternatives Considered**:

- **Generic 400 for all client errors**: Rejected - less informative
- **Expose detailed error info**: Rejected - security risk
- **Different message for inactive**: Rejected - "Account inactive" is clear and safe

**Implementation Pattern**:

```typescript
try {
  // Check authentication
  if (!request.user?.sub) {
    logger.warn('Unauthenticated request to /me', {
      correlationId: request.correlationId,
    });
    return buildResponse(401, { error: 'Unauthorized' });
  }

  // Fetch user
  const userRecord = await usersRepo.getById(request.user.sub);
  if (!userRecord) {
    logger.info('User not found', { userId: request.user.sub });
    return buildResponse(404, { error: 'User not found' });
  }

  // Check status
  if (userRecord.status === 'inactive') {
    logger.info('Inactive user attempted access', { userId: request.user.sub });
    return buildResponse(403, { error: 'Account inactive' });
  }

  // Success path continues...
} catch (error: any) {
  logger.error('Error fetching user profile', {
    userId: request.user?.sub,
    error: error.message,
    stack: error.stack,
  });
  return buildResponse(500, { error: 'Internal server error' });
}
```

---

## Decision 5: Asynchronous lastLoginAt Update Strategy

**Question**: How should we update the lastLoginAt timestamp without blocking the response?

**Research**:

- Reviewed spec.md requirement: "Update lastLoginAt on each successful request" (FR-009)
- Checked NFR-007: "lastLoginAt update MUST not block response (fire-and-forget pattern)"
- Examined error handling requirements

**Decision**: **Fire-and-forget with Promise.catch() for error logging**

**Rationale**:

- Update should not delay user profile response (<200ms p95 target)
- DynamoDB Toolbox update() is async - don't await it
- Use .catch() to log failures without throwing
- User gets their profile even if timestamp update fails
- Eventually consistent pattern is acceptable for lastLoginAt

**Alternatives Considered**:

- **Await the update**: Rejected - adds ~50-100ms latency, blocks response
- **Background queue**: Rejected - over-engineering for simple timestamp
- **Update on next request**: Rejected - misses last login information
- **Ignore update failures**: Rejected - need monitoring/debugging capability

**Implementation Pattern**:

```typescript
// After successful profile fetch and status check
const user = new UserModel(...Object.values(userRecord));
const profile = user.toUserProfile();

// Fire-and-forget update (don't await)
updateLastLogin(request.user.sub).catch((error) => {
  logger.error('Failed to update lastLoginAt', {
    userId: request.user.sub,
    error: error.message,
    correlationId: request.correlationId,
  });
  // Don't throw - user still gets their profile
});

// Return immediately
return buildResponse(200, profile);

// Helper function
async function updateLastLogin(userId: string): Promise<void> {
  const now = new Date().toISOString();
  await usersRepo.update(userId, {
    lastLoginAt: now,
    updatedAt: now,
  });
}
```

**Monitoring Strategy**:

- Log all update failures with correlation ID
- Monitor CloudWatch for "Failed to update lastLoginAt" errors
- Set alarm if failure rate exceeds threshold
- lastLoginAt is eventually consistent - acceptable tradeoff

---

## Decision 6: Response Format and UserProfile Interface

**Question**: How do we ensure the response only includes public fields and excludes sensitive data?

**Research**:

- Reviewed `src/models/user.ts` - User and UserProfile interfaces
- Checked User.toUserProfile() method implementation
- Reviewed spec.md AC-003: "Response excludes sensitive fields (status, userPoolId)"

**Decision**: **Use `user.toUserProfile()` method to generate safe response**

**Rationale**:

- UserProfile interface already excludes status and userPoolId
- toUserProfile() method is part of User model (already tested)
- Type-safe - TypeScript prevents accidentally exposing sensitive fields
- Consistent with model design patterns
- Single source of truth for public field definitions

**UserProfile Fields (Public)**:

- ✅ id (Cognito sub)
- ✅ email
- ✅ name
- ✅ emailVerified
- ✅ createdAt
- ✅ updatedAt
- ✅ lastLoginAt (optional)

**Excluded Fields (Sensitive)**:

- ❌ status (internal: active/inactive)
- ❌ userPoolId (internal: Cognito pool identifier)

**Alternatives Considered**:

- **Manual field selection**: Rejected - error-prone, duplicates logic
- **Return full User object**: Rejected - exposes sensitive fields
- **Create new response interface**: Rejected - UserProfile already exists
- **Use JSON.stringify with replacer**: Rejected - less type-safe

**Implementation Pattern**:

```typescript
import { UserModel } from '../../models/user';

// After fetching from DynamoDB
const userRecord = await usersRepo.getById(userId);

// Convert to model (has toUserProfile method)
const user = new UserModel(
  userRecord.id,
  userRecord.email,
  userRecord.name,
  userRecord.userPoolId,
  userRecord.status,
  userRecord.emailVerified,
  userRecord.createdAt,
  userRecord.updatedAt,
  userRecord.lastLoginAt
);

// Get public profile (excludes status, userPoolId)
const profile = user.toUserProfile();

// Return as JSON
return buildResponse(200, profile);
```

**Type Safety Verification**:

```typescript
// TypeScript will error if we try to access sensitive fields on UserProfile
const profile: UserProfile = user.toUserProfile();
// profile.status // ❌ TypeScript error: Property 'status' does not exist
// profile.userPoolId // ❌ TypeScript error: Property 'userPoolId' does not exist
```

---

## Integration Points Summary

### 1. JWT Authentication Middleware

- **Dependency**: feat-cognito-jwt-auth-middleware (93% quality, production-ready)
- **Integration**: Middleware attaches `request.user` with Cognito claims
- **Access Pattern**: `const userId = request.user?.sub`
- **Error Handling**: Return 401 if `request.user` is undefined

### 2. Users Repository (DynamoDB Toolbox)

- **Dependency**: feat-user-data-layer-model-repository (98% quality, production-ready)
- **Integration**: Import from `../../data/usersRepo`
- **Methods Used**:
  - `getById(userId)` - Fetch user record
  - `update(userId, { lastLoginAt, updatedAt })` - Update timestamps
- **Error Handling**: Repository throws errors, catch in controller

### 3. User Model

- **Dependency**: src/models/user.ts (existing)
- **Integration**: UserModel class with toUserProfile() method
- **Usage Pattern**:
  ```typescript
  const user = new UserModel(...Object.values(userRecord));
  const profile = user.toUserProfile(); // Safe public fields
  ```

### 4. Router Registration

- **File**: src/features/index.ts
- **Pattern**:

  ```typescript
  import { handleUsers } from './users/users.controller';

  export const handlerRegistry: HandlerRegistry = {
    docs: handleDocs,
    auth: handleAuth,
    users: handleUsers, // ADD THIS
  };
  ```

- **Routing**: `/api/v1/users/*` automatically routes to `handleUsers()`

---

## Performance Considerations

### Target Metrics

- **Response Time**: <200ms p95 for successful requests
- **DynamoDB Reads**: 1 GetItem operation per request
- **DynamoDB Writes**: 1 UpdateItem operation (async, non-blocking)

### Optimization Strategies

1. **Single Read Operation**: Only call `getById()` once
2. **Async Update**: lastLoginAt update doesn't block response
3. **Minimal Data Transfer**: UserProfile excludes unnecessary fields
4. **No N+1 Queries**: Single user fetch, no related data needed

### Performance Validation

```typescript
// Pseudo-code for performance test
const start = Date.now();
const response = await handleGetMe(request);
const duration = Date.now() - start;

expect(duration).toBeLessThan(200); // p95 target
expect(response.statusCode).toBe(200);
```

---

## Security Considerations

### Authentication

- ✅ JWT validation handled by middleware
- ✅ User ID extracted from token (not request parameters)
- ✅ No way to access other users' profiles

### Authorization

- ✅ Users can only access their own profile (user ID from JWT)
- ✅ Inactive accounts return 403 (no data exposed)
- ✅ Non-existent users return 404 (no enumeration)

### Data Exposure

- ✅ Response uses UserProfile interface (excludes sensitive fields)
- ✅ Error messages don't leak internal details
- ✅ No tokens or secrets in logs

### Logging

- ✅ Correlation IDs for request tracing
- ✅ User IDs logged for auditing
- ✅ Error details logged with stack traces
- ✅ No sensitive data in log messages

---

## Testing Strategy

### Unit Tests (>90% coverage target)

1. **Route handling**: Verify GET /me routes correctly
2. **Authentication check**: Test 401 when user not authenticated
3. **User fetch**: Test getById() integration
4. **Status check**: Test 403 for inactive users
5. **Not found**: Test 404 when user doesn't exist
6. **Success path**: Test 200 with UserProfile
7. **lastLoginAt update**: Verify fire-and-forget pattern
8. **Update failure**: Verify update errors don't block response
9. **Error handling**: Test 500 on DynamoDB errors
10. **Response format**: Verify UserProfile fields only

### Mock Strategy

```typescript
vi.mock('../../data/usersRepo', () => ({
  getById: vi.fn(),
  update: vi.fn(),
}));

vi.mock('../../models/user', () => ({
  UserModel: vi.fn().mockImplementation(() => ({
    toUserProfile: () => ({ id: '123', email: 'test@example.com', ... }),
  })),
}));
```

### Test Organization

- **File**: `src/features/users/users.controller.test.ts`
- **Structure**: Describe blocks for each scenario
- **Assertions**: Status code, response body, mock calls, logging

---

## Risk Mitigation

### Risk 1: lastLoginAt Update Failures

- **Impact**: Medium - User profile still returned, but timestamp not updated
- **Mitigation**: Fire-and-forget pattern + error logging
- **Monitoring**: CloudWatch alarm on update failure rate

### Risk 2: DynamoDB Unavailability

- **Impact**: High - Endpoint returns 500
- **Mitigation**: AWS SDK retries + proper error handling
- **Monitoring**: API Gateway metrics + Lambda error rate

### Risk 3: Performance Degradation

- **Impact**: Medium - Slow responses affect UX
- **Mitigation**: Single read operation + async update
- **Monitoring**: CloudWatch p95 latency metrics

---

## Open Questions

❓ **None** - All technical decisions documented and resolved.

---

## Summary

All technical research complete. Key decisions:

1. ✅ JWT integration: Access `request.user.sub`
2. ✅ Repository: Use `getById()` and `update()` from DynamoDB Toolbox
3. ✅ Controller pattern: Single handler with internal routing
4. ✅ Error handling: Status codes 401/403/404/500 with safe messages
5. ✅ Async update: Fire-and-forget with error logging
6. ✅ Response format: Use `toUserProfile()` for safety

**Ready for Phase 1**: Design artifacts (data-model.md, contracts/, quickstart.md)

---

_Research completed: 2025-11-19_
