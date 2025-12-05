# Data Model: Users DynamoDB Table

**Feature**: Users DynamoDB Table Infrastructure  
**Date**: 2025-11-18  
**Status**: Complete

## Overview

This document defines the data model for the UsersTable DynamoDB table. This is an infrastructure specification - the actual item attributes will be defined by application code in future phases.

## Table Schema

### UsersTable

**Purpose**: Store user profile data for authenticated users

**Billing Mode**: PAY_PER_REQUEST (on-demand)

**Primary Key**:

- **Partition Key**: `id` (String) - Cognito user sub (immutable identifier)
- **Sort Key**: None (simple key schema)

**Attributes** (application-defined, not enforced by DynamoDB):

```typescript
interface UserProfile {
  // Primary key (required)
  id: string; // Cognito sub (e.g., "a1b2c3d4-...")

  // Core attributes (required)
  email: string; // User email address
  name: string; // User display name
  status: 'active' | 'inactive'; // User status (soft delete)
  emailVerified: boolean; // Cognito email verification status

  // Timestamps (required)
  createdAt: string; // ISO 8601 timestamp
  updatedAt: string; // ISO 8601 timestamp

  // Optional attributes
  lastLoginAt?: string; // ISO 8601 timestamp

  // Future extensibility
  [key: string]: any; // DynamoDB is schema-less
}
```

**Key Characteristics**:

- No schema enforcement at database level (DynamoDB NoSQL design)
- Application responsible for data validation
- Flexible schema allows adding attributes without migration

---

## Global Secondary Index

### EmailIndex

**Purpose**: Enable efficient user lookup by email address

**Key Schema**:

- **Partition Key**: `email` (String)
- **Sort Key**: None

**Projection**: ALL (entire item returned by Query)

**Use Cases**:

- User lookup by email for authentication flows
- Admin/support user search
- Email uniqueness validation (Query before PutItem)

**Query Pattern**:

```typescript
// Find user by email
const result = await docClient.send(
  new QueryCommand({
    TableName: tableName,
    IndexName: 'EmailIndex',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: {
      ':email': 'user@example.com',
    },
  })
);
```

---

## Access Patterns

### Pattern 1: Get User by ID (Primary Access)

**Use Case**: Fetch user profile for authenticated user (GET /users/me)

**Operation**: GetItem on primary key

**Example**:

```typescript
const result = await docClient.send(
  new GetCommand({
    TableName: tableName,
    Key: { id: cognitoSub },
  })
);
```

**Performance**: <10ms (single-partition query)

**Cost**: 1 RCU per 4KB (on-demand pricing)

---

### Pattern 2: Query User by Email (Secondary Access)

**Use Case**: User lookup for admin/support, email uniqueness check

**Operation**: Query on EmailIndex GSI

**Example**:

```typescript
const result = await docClient.send(
  new QueryCommand({
    TableName: tableName,
    IndexName: 'EmailIndex',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: {
      ':email': 'user@example.com',
    },
  })
);
```

**Performance**: <20ms (GSI query, ALL projection)

**Cost**: 1 RCU per 4KB (on-demand pricing)

---

### Pattern 3: Create User Profile

**Use Case**: Store profile data after Cognito signup

**Operation**: PutItem with ConditionExpression

**Example**:

```typescript
await docClient.send(
  new PutCommand({
    TableName: tableName,
    Item: {
      id: cognitoSub,
      email: 'user@example.com',
      name: 'John Doe',
      status: 'active',
      emailVerified: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    ConditionExpression: 'attribute_not_exists(id)',
  })
);
```

**Performance**: <15ms (write operation)

**Cost**: 1 WCU per 1KB (on-demand pricing)

**Note**: ConditionExpression prevents duplicate creation

---

### Pattern 4: Update User Profile

**Use Case**: Update lastLoginAt timestamp, change status, modify profile data

**Operation**: UpdateItem with specific attributes

**Example**:

```typescript
await docClient.send(
  new UpdateCommand({
    TableName: tableName,
    Key: { id: cognitoSub },
    UpdateExpression: 'SET lastLoginAt = :now, updatedAt = :now',
    ExpressionAttributeValues: {
      ':now': new Date().toISOString(),
    },
  })
);
```

**Performance**: <15ms (write operation)

**Cost**: 1 WCU per 1KB (on-demand pricing)

---

## Validation Rules

### Application-Level Validation (Not Enforced by DynamoDB)

**Primary Key (id)**:

- Must be valid Cognito sub format (UUID)
- Immutable (never updated after creation)
- Verified by JWT middleware before database access

**Email**:

- Must be valid email format (RFC 5322)
- Must be unique (check EmailIndex before PutItem)
- Case-insensitive for lookups (normalize to lowercase)

**Status**:

- Allowed values: 'active', 'inactive'
- Default: 'active'
- Never truly delete users (GDPR compliance via soft delete)

**Timestamps**:

- ISO 8601 format: YYYY-MM-DDTHH:mm:ss.sssZ
- createdAt: Set once on creation, never updated
- updatedAt: Set on creation, updated on every modification
- lastLoginAt: Optional, updated asynchronously on login

---

## State Transitions

### User Lifecycle

```
[Signup] → active
    ↓
[User Activity] → active (lastLoginAt updated)
    ↓
[Admin Deactivation] → inactive
    ↓
[Admin Reactivation] → active
```

**States**:

- **active**: User can authenticate and use application
- **inactive**: User cannot authenticate (soft deleted)

**Transitions**:

- Signup → active (automatic)
- Active → inactive (admin action or user request)
- Inactive → active (admin action only, requires re-verification)

**Note**: No hard deletes. Inactive users retained for audit/compliance.

---

## Data Size Estimates

### Item Size Calculation

**Base attributes**:

- id: ~36 bytes (UUID)
- email: ~30 bytes (average)
- name: ~20 bytes (average)
- status: ~8 bytes
- emailVerified: ~5 bytes
- createdAt: ~24 bytes (ISO timestamp)
- updatedAt: ~24 bytes
- lastLoginAt: ~24 bytes
- Attribute names: ~100 bytes
- **Total**: ~271 bytes per item

**With future extensibility** (metadata, preferences):

- Estimated: 1-5 KB per item

**Storage Cost** (on-demand):

- $0.25/GB-month
- 10,000 users × 5 KB = 50 MB = $0.01/month

---

## Index Size Estimates

### EmailIndex GSI

**Projection**: ALL (includes all item attributes)

**Size**: Same as base table (~5 KB per item)

**Storage Cost**:

- Same as base table ($0.25/GB-month)
- 10,000 users × 5 KB = 50 MB = $0.01/month

**Total Storage Cost**: Base + GSI = $0.02/month for 10k users

---

## Consistency Considerations

### Base Table Consistency

- Strong consistency for GetItem operations (reads latest value)
- Eventual consistency option available (not recommended for user profiles)

### GSI Consistency

- Eventually consistent (EmailIndex may lag behind base table)
- Lag typically <1 second under normal conditions
- Application must handle stale reads (rare edge case)

**Implication**: After PutItem, user may not be found via EmailIndex for ~1 second

**Mitigation**: User creation flow uses Cognito sub (primary key) for immediate access

---

## Backup & Recovery

### Phase 1 (Infrastructure Only)

- No backup configuration (out of scope)
- DynamoDB default: No point-in-time recovery

### Future Enhancements

- Enable Point-in-Time Recovery (PITR) for production environment
- Continuous backups with 35-day retention
- On-demand backups for major releases

---

## Security & Compliance

### Data Protection

- Encryption at rest: AWS-managed keys (default)
- Encryption in transit: TLS 1.2+ (HTTPS)
- No passwords or sensitive credentials stored (Cognito handles authentication)

### Access Control

- Only Lambda function has access (IAM policy)
- No direct public access
- All operations logged to CloudTrail

### GDPR Compliance

- User deletion: Soft delete (status='inactive')
- Data export: GetItem returns complete profile
- Data modification: UpdateItem supports right to rectification

---

## Monitoring & Observability

### CloudWatch Metrics (Automatic)

- ConsumedReadCapacityUnits
- ConsumedWriteCapacityUnits
- UserErrors (conditional check failures)
- SystemErrors (throttling, unavailability)

### Application Metrics (Future)

- User creation rate
- Profile update frequency
- Email lookup latency
- Cache hit rate (if caching implemented)

---

## Future Schema Evolution

### Adding Attributes

- Add new fields to items without migration (DynamoDB is schema-less)
- Existing items won't have new attributes (application handles undefined)
- Use default values or optional types in TypeScript

### Adding Indexes

- Can add new GSIs to existing table without downtime
- Backfill occurs automatically (may take time for large tables)

### Removing Attributes

- Stop writing attribute (logical deletion)
- Can run data migration to remove from existing items (optional)

---

## Related Documents

- **Specification**: [spec.md](./spec.md) - Feature requirements and acceptance criteria
- **Research**: [research.md](./research.md) - Design decisions and rationale
- **Implementation Plan**: [plan.md](./plan.md) - Technical implementation approach
- **Quickstart**: [quickstart.md](./quickstart.md) - Verification and testing steps

---

**Next Phase**: Generate tasks.md with `/tasks` command
