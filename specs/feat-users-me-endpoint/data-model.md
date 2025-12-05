# Data Model: GET /users/me Endpoint

**Feature**: feat-users-me-endpoint  
**Date**: 2025-11-19  
**Status**: Phase 1 Complete

---

## Entity: UserProfile

### Purpose

UserProfile is the **public representation** of a User entity, excluding sensitive fields (status, userPoolId) and used for API responses.

### Schema

```typescript
interface UserProfile {
  id: string; // Cognito sub (immutable identifier)
  email: string; // User's email address
  name: string; // User's display name
  emailVerified: boolean; // Email verification status from Cognito
  createdAt: string; // ISO 8601 timestamp (e.g., "2024-01-15T10:30:00.000Z")
  updatedAt: string; // ISO 8601 timestamp (e.g., "2024-01-16T14:20:00.000Z")
  lastLoginAt?: string; // ISO 8601 timestamp (optional, may be null for new users)
}
```

### Field Descriptions

| Field           | Type    | Required | Description                    | Constraints                         |
| --------------- | ------- | -------- | ------------------------------ | ----------------------------------- |
| `id`            | string  | Yes      | Cognito user sub (UUID format) | Immutable, unique identifier        |
| `email`         | string  | Yes      | User's email address           | Valid email format                  |
| `name`          | string  | Yes      | User's display name            | Min 1 char, max 255 chars           |
| `emailVerified` | boolean | Yes      | Email verification status      | true = verified, false = unverified |
| `createdAt`     | string  | Yes      | Account creation timestamp     | ISO 8601 format                     |
| `updatedAt`     | string  | Yes      | Last update timestamp          | ISO 8601 format                     |
| `lastLoginAt`   | string  | No       | Last successful login          | ISO 8601 format, nullable           |

### Example UserProfile

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "email": "john.doe@example.com",
  "name": "John Doe",
  "emailVerified": true,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-20T14:20:00.000Z",
  "lastLoginAt": "2024-01-20T14:20:00.000Z"
}
```

---

## Entity: User (Internal)

### Purpose

User is the **internal entity** stored in DynamoDB, includes all fields including sensitive data (status, userPoolId).

### Schema

```typescript
interface User {
  id: string; // Cognito sub (partition key)
  email: string; // User's email address
  name: string; // User's display name
  userPoolId: string; // Cognito user pool ID (sensitive)
  status: 'active' | 'inactive'; // Account status (sensitive)
  emailVerified: boolean; // Email verification status
  createdAt: string; // ISO 8601 timestamp
  updatedAt: string; // ISO 8601 timestamp
  lastLoginAt?: string; // ISO 8601 timestamp (optional)
}
```

### Field Descriptions

| Field           | Type    | Required | Description                      | Access                   |
| --------------- | ------- | -------- | -------------------------------- | ------------------------ |
| `id`            | string  | Yes      | Cognito user sub                 | Public (via UserProfile) |
| `email`         | string  | Yes      | User's email                     | Public (via UserProfile) |
| `name`          | string  | Yes      | Display name                     | Public (via UserProfile) |
| `userPoolId`    | string  | Yes      | Cognito pool ID                  | **Internal only**        |
| `status`        | enum    | Yes      | Account status (active/inactive) | **Internal only**        |
| `emailVerified` | boolean | Yes      | Email verification               | Public (via UserProfile) |
| `createdAt`     | string  | Yes      | Creation timestamp               | Public (via UserProfile) |
| `updatedAt`     | string  | Yes      | Update timestamp                 | Public (via UserProfile) |
| `lastLoginAt`   | string  | No       | Last login timestamp             | Public (via UserProfile) |

### Transformation: User → UserProfile

```typescript
class UserModel {
  constructor(
    public id: string,
    public email: string,
    public name: string,
    private userPoolId: string, // PRIVATE - not exposed
    private status: string, // PRIVATE - not exposed
    public emailVerified: boolean,
    public createdAt: string,
    public updatedAt: string,
    public lastLoginAt?: string
  ) {}

  toUserProfile(): UserProfile {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      emailVerified: this.emailVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      lastLoginAt: this.lastLoginAt,
    };
  }
}
```

---

## Request Flow

### Success Path (200 OK)

```
┌─────────────┐
│  API Client │
└──────┬──────┘
       │ GET /api/v1/users/me
       │ Authorization: Bearer <JWT>
       ▼
┌─────────────────────────────┐
│  API Gateway                │
│  - CORS Headers             │
│  - Request Logging          │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Lambda (index.ts)          │
│  - Extract correlation ID   │
│  - Route to domain handler  │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  JWT Middleware             │
│  - Validate JWT signature   │
│  - Extract user claims      │
│  - Attach request.user      │
└──────┬──────────────────────┘
       │ request.user.sub = "a1b2c3d4..."
       ▼
┌─────────────────────────────┐
│  Router (extractDomain)     │
│  - Extract "users" domain   │
│  - Lookup handleUsers()     │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  users.controller.ts        │
│  - Check request.user.sub   │
│  - Route to handleGetMe()   │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  Step 1: Validate auth      │
│    if (!request.user?.sub)  │
│      return 401             │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Step 2: Fetch User         │
│  usersRepo.getById(userId)  │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  DynamoDB                   │
│  GetItem(id)                │
│  Returns User entity        │
└──────┬──────────────────────┘
       │ { id, email, name, userPoolId, status, ... }
       ▼
┌─────────────────────────────┐
│  Step 3: Check Status       │
│  if (user.status==='inactive')│
│    return 403               │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Step 4: Build Response     │
│  profile = user.toUserProfile()│
│  return 200 with profile    │
└──────┬──────────────────────┘
       │
       ├─────────────────────────────────────┐
       │                                     │
       ▼                                     ▼
┌─────────────────────────────┐  ┌──────────────────────────────┐
│  Response to Client         │  │  Async Update (Fire-Forget)  │
│  200 OK                     │  │  updateLastLogin(userId)     │
│  { UserProfile }            │  │  .catch(log error)           │
└─────────────────────────────┘  └──────────────────────────────┘
                                             │
                                             ▼
                                  ┌──────────────────────────────┐
                                  │  DynamoDB                    │
                                  │  UpdateItem(id, timestamps)  │
                                  └──────────────────────────────┘
```

### Request Flow - Timing

```
Time (ms)    Action
─────────────────────────────────────────────────────────────
0            API Gateway receives request
5            Lambda cold start (if needed) OR warm start
10           JWT middleware validation
15           Router domain extraction
20           Controller: Check authentication
25           Controller: Fetch user from DynamoDB
75           DynamoDB GetItem returns (50ms avg)
80           Controller: Check user status
85           Controller: Build UserProfile
90           Response sent to client (200 OK)
             ─────────────────────────────────────────────
             ASYNC (non-blocking)
90           Fire updateLastLogin()
140          DynamoDB UpdateItem completes (50ms avg)
             ─────────────────────────────────────────────
Total:       ~90ms (response time, p95 <200ms ✅)
```

---

## Error Scenarios

### ES-1: Missing or Invalid JWT (401 Unauthorized)

**Condition**: No Authorization header OR invalid JWT signature

```
┌─────────────┐
│  API Client │
└──────┬──────┘
       │ GET /api/v1/users/me
       │ (No Authorization header)
       ▼
┌─────────────────────────────┐
│  JWT Middleware             │
│  - No token found           │
│  - OR signature invalid     │
│  - Does NOT attach user     │
└──────┬──────────────────────┘
       │ request.user = undefined
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  if (!request.user?.sub)    │
│    log warning              │
│    return 401               │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Response to Client         │
│  401 Unauthorized           │
│  { "error": "Unauthorized" }│
└─────────────────────────────┘
```

**Response**:

```json
{
  "statusCode": 401,
  "body": {
    "error": "Unauthorized"
  }
}
```

**Logging**:

```typescript
logger.warn('Unauthenticated request to /me', {
  correlationId: request.correlationId,
  path: request.path,
});
```

---

### ES-2: User Not Found (404 Not Found)

**Condition**: JWT valid but user doesn't exist in DynamoDB

```
┌─────────────┐
│  API Client │
└──────┬──────┘
       │ GET /api/v1/users/me
       │ Authorization: Bearer <valid-jwt>
       ▼
┌─────────────────────────────┐
│  JWT Middleware             │
│  - Valid signature          │
│  - Attach request.user      │
└──────┬──────────────────────┘
       │ request.user.sub = "deleted-user-id"
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  userRepo.getById(userId)   │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  DynamoDB                   │
│  GetItem(id)                │
│  Returns null (not found)   │
└──────┬──────────────────────┘
       │ null
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  if (!userRecord)           │
│    log info                 │
│    return 404               │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Response to Client         │
│  404 Not Found              │
│  { "error": "User not found" }│
└─────────────────────────────┘
```

**Response**:

```json
{
  "statusCode": 404,
  "body": {
    "error": "User not found"
  }
}
```

**Logging**:

```typescript
logger.info('User not found', {
  userId: request.user.sub,
  correlationId: request.correlationId,
});
```

---

### ES-3: Inactive Account (403 Forbidden)

**Condition**: User exists but status is 'inactive'

```
┌─────────────┐
│  API Client │
└──────┬──────┘
       │ GET /api/v1/users/me
       │ Authorization: Bearer <valid-jwt>
       ▼
┌─────────────────────────────┐
│  JWT Middleware             │
│  - Valid signature          │
│  - Attach request.user      │
└──────┬──────────────────────┘
       │ request.user.sub = "inactive-user-id"
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  userRepo.getById(userId)   │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  DynamoDB                   │
│  GetItem(id)                │
│  Returns User               │
└──────┬──────────────────────┘
       │ { id, status: 'inactive', ... }
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  user = new UserModel(...)  │
│  if (user.status==='inactive')│
│    log info                 │
│    return 403               │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Response to Client         │
│  403 Forbidden              │
│  { "error": "Account inactive" }│
└─────────────────────────────┘
```

**Response**:

```json
{
  "statusCode": 403,
  "body": {
    "error": "Account inactive"
  }
}
```

**Logging**:

```typescript
logger.info('Inactive user attempted access', {
  userId: request.user.sub,
  correlationId: request.correlationId,
});
```

---

### ES-4: DynamoDB Error (500 Internal Server Error)

**Condition**: DynamoDB service error (throttling, timeout, unavailability)

```
┌─────────────┐
│  API Client │
└──────┬──────┘
       │ GET /api/v1/users/me
       │ Authorization: Bearer <valid-jwt>
       ▼
┌─────────────────────────────┐
│  JWT Middleware             │
│  - Valid signature          │
│  - Attach request.user      │
└──────┬──────────────────────┘
       │ request.user.sub = "valid-user-id"
       ▼
┌─────────────────────────────┐
│  handleGetMe()              │
│  userRepo.getById(userId)   │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  DynamoDB                   │
│  GetItem(id)                │
│  THROWS ERROR               │
│  - ProvisionedThroughput    │
│  - ServiceUnavailable       │
│  - InternalServerError      │
└──────┬──────────────────────┘
       │ throws Error
       ▼
┌─────────────────────────────┐
│  handleGetMe() catch block  │
│  catch (error)              │
│    log error + stack        │
│    return 500               │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  Response to Client         │
│  500 Internal Server Error  │
│  { "error": "Internal server error" }│
└─────────────────────────────┘
```

**Response**:

```json
{
  "statusCode": 500,
  "body": {
    "error": "Internal server error"
  }
}
```

**Logging**:

```typescript
logger.error('Error fetching user profile', {
  userId: request.user?.sub,
  error: error.message,
  stack: error.stack,
  correlationId: request.correlationId,
});
```

---

### ES-5: lastLoginAt Update Failure (Non-Blocking)

**Condition**: Profile fetch succeeds, but async timestamp update fails

```
┌─────────────────────────────┐
│  handleGetMe()              │
│  Step 1-4: Success          │
│  profile = user.toUserProfile()│
│  return 200 with profile    │ ◄─── Response sent immediately
└──────┬──────────────────────┘
       │
       ├─────────────────────────────────────┐
       │                                     │
       ▼                                     ▼
┌─────────────────────────────┐  ┌──────────────────────────────┐
│  Client Receives 200 OK     │  │  Async updateLastLogin()     │
│  { UserProfile }            │  │  usersRepo.update(...)       │
└─────────────────────────────┘  └──────┬───────────────────────┘
                                         │
                                         ▼
                                  ┌──────────────────────────────┐
                                  │  DynamoDB UpdateItem         │
                                  │  THROWS ERROR                │
                                  │  - ConditionalCheckFailed    │
                                  │  - ProvisionedThroughput     │
                                  └──────┬───────────────────────┘
                                         │ throws Error
                                         ▼
                                  ┌──────────────────────────────┐
                                  │  .catch(error)               │
                                  │  log error (non-fatal)       │
                                  │  DO NOT throw                │
                                  └──────────────────────────────┘
```

**Response**: 200 OK (user still gets profile)

**Logging**:

```typescript
logger.error('Failed to update lastLoginAt', {
  userId: request.user.sub,
  error: error.message,
  correlationId: request.correlationId,
  // User still received their profile successfully
});
```

**Impact**: lastLoginAt may be stale, but user experience not affected

---

## Status Code Matrix

| Scenario             | Status | Response Body                          | User Experience      | DynamoDB Calls                        |
| -------------------- | ------ | -------------------------------------- | -------------------- | ------------------------------------- |
| **Success**          | 200    | `{ UserProfile }`                      | ✅ Profile displayed | GetItem (1x) + UpdateItem (1x async)  |
| **No JWT**           | 401    | `{ "error": "Unauthorized" }`          | ❌ Login required    | None                                  |
| **Invalid JWT**      | 401    | `{ "error": "Unauthorized" }`          | ❌ Login required    | None                                  |
| **User Not Found**   | 404    | `{ "error": "User not found" }`        | ❌ Account deleted   | GetItem (1x)                          |
| **Inactive Account** | 403    | `{ "error": "Account inactive" }`      | ❌ Account disabled  | GetItem (1x)                          |
| **DynamoDB Error**   | 500    | `{ "error": "Internal server error" }` | ❌ Retry later       | GetItem (1x attempted)                |
| **Update Failure**   | 200    | `{ UserProfile }`                      | ✅ Profile displayed | GetItem (1x) + UpdateItem (1x failed) |

---

## Database Operations

### DynamoDB Table: Users

**Table Name**: `${StackName}-Users`  
**Partition Key**: `id` (string) - Cognito sub  
**Provisioned Capacity**: On-demand (auto-scaling)

### Operation 1: GetItem (Read)

**Purpose**: Fetch user profile by Cognito sub

```typescript
// DynamoDB Toolbox abstraction
const userRecord = await usersRepo.getById(userId);
```

**Underlying DynamoDB Call**:

```json
{
  "TableName": "cogira-backend-Users",
  "Key": {
    "id": { "S": "a1b2c3d4-e5f6-7890-abcd-ef1234567890" }
  }
}
```

**Response**:

```json
{
  "Item": {
    "id": { "S": "a1b2c3d4-e5f6-7890-abcd-ef1234567890" },
    "email": { "S": "john.doe@example.com" },
    "name": { "S": "John Doe" },
    "userPoolId": { "S": "us-east-1_ABC123" },
    "status": { "S": "active" },
    "emailVerified": { "BOOL": true },
    "createdAt": { "S": "2024-01-15T10:30:00.000Z" },
    "updatedAt": { "S": "2024-01-20T14:20:00.000Z" },
    "lastLoginAt": { "S": "2024-01-19T09:15:00.000Z" }
  }
}
```

**Performance**: ~50ms p95 (single-item read)

---

### Operation 2: UpdateItem (Write, Async)

**Purpose**: Update lastLoginAt and updatedAt timestamps

```typescript
// DynamoDB Toolbox abstraction
await usersRepo.update(userId, {
  lastLoginAt: now,
  updatedAt: now,
});
```

**Underlying DynamoDB Call**:

```json
{
  "TableName": "cogira-backend-Users",
  "Key": {
    "id": { "S": "a1b2c3d4-e5f6-7890-abcd-ef1234567890" }
  },
  "UpdateExpression": "SET lastLoginAt = :lastLoginAt, updatedAt = :updatedAt",
  "ExpressionAttributeValues": {
    ":lastLoginAt": { "S": "2024-01-20T14:20:00.000Z" },
    ":updatedAt": { "S": "2024-01-20T14:20:00.000Z" }
  }
}
```

**Performance**: ~50ms p95 (single-item update, non-blocking)

**Error Handling**: Errors logged but do not affect user response

---

## Asynchronous Update Pattern

### Fire-and-Forget Implementation

```typescript
async function handleGetMe(
  request: AppRequest
): Promise<APIGatewayProxyStructuredResultV2> {
  // 1. Validate, fetch, check status (synchronous)
  const userId = request.user!.sub;
  const userRecord = await usersRepo.getById(userId);
  // ... validation logic ...

  // 2. Build response (synchronous)
  const user = new UserModel(...Object.values(userRecord));
  const profile = user.toUserProfile();

  // 3. Fire-and-forget update (asynchronous, non-blocking)
  updateLastLogin(userId).catch((error) => {
    logger.error('Failed to update lastLoginAt', {
      userId,
      error: error.message,
      correlationId: request.correlationId,
    });
    // DO NOT throw - user already has their profile
  });

  // 4. Return immediately (do not await update)
  return buildResponse(200, profile);
}

async function updateLastLogin(userId: string): Promise<void> {
  const now = new Date().toISOString();
  await usersRepo.update(userId, {
    lastLoginAt: now,
    updatedAt: now,
  });
}
```

### Timing Diagram

```
Time    Main Thread                          Background Thread
─────────────────────────────────────────────────────────────────
0ms     handleGetMe() called
10ms    Validate JWT
20ms    Fetch user from DynamoDB
70ms    DynamoDB returns user record
75ms    Check user status (active)
80ms    Build UserProfile
85ms    Fire updateLastLogin()              ◄─ Promise created
90ms    Return 200 response                 │
        ───────────────────────────────────  │
        CLIENT RECEIVES RESPONSE            │
        ───────────────────────────────────  │
                                            ▼
                                            DynamoDB UpdateItem starts
                                            ...
                                            DynamoDB UpdateItem completes
                                            (or fails and logs error)
```

---

## Data Consistency Model

### Read-Your-Writes Consistency

**Question**: Will user see updated lastLoginAt on next request?

**Answer**: **Eventually consistent** (acceptable for this use case)

1. **Request 1** (T0):

   - User logs in
   - GET /me returns profile with `lastLoginAt: "2024-01-19T09:15:00.000Z"`
   - Async update fires: `lastLoginAt = "2024-01-20T14:20:00.000Z"`

2. **Request 2** (T0 + 100ms):

   - User refreshes immediately
   - GET /me fetches from DynamoDB
   - **Might see old value** if update hasn't completed (50ms avg)

3. **Request 3** (T0 + 5000ms):
   - User refreshes after 5 seconds
   - GET /me fetches from DynamoDB
   - **Always sees new value** (update completed)

**Trade-off**: Eventual consistency for performance (<200ms response time)

---

## Summary

### Entities

- **UserProfile** (Public): 7 fields, excludes status/userPoolId
- **User** (Internal): 9 fields, includes all data

### Request Flows

- **Success**: JWT → DynamoDB GetItem → Status Check → UserProfile → Async Update
- **401**: No JWT or invalid signature
- **404**: User not found in DynamoDB
- **403**: User exists but status=inactive
- **500**: DynamoDB error or unexpected exception

### Database Operations

- **GetItem**: 1 read per request (50ms avg)
- **UpdateItem**: 1 async write per success (50ms avg, non-blocking)

### Performance

- **Response Time**: <200ms p95 (target met via async update)
- **DynamoDB Cost**: 1 RCU + 1 WCU per request
- **Consistency**: Eventually consistent (acceptable)

---

_Data model completed: 2025-11-19_
