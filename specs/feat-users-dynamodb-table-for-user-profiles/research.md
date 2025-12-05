# Research: Users DynamoDB Table for User Profiles

**Feature**: Users DynamoDB Table Infrastructure  
**Date**: 2025-11-18  
**Status**: Complete

## Overview

This document consolidates research findings for implementing a DynamoDB table to store user profile data. Since the feature specification was complete with no NEEDS CLARIFICATION markers, research focused on AWS SAM and DynamoDB best practices.

## Research Questions & Decisions

### 1. DynamoDB Table Design Pattern

**Question**: What key schema should be used for user profile storage?

**Decision**: Use string partition key (Cognito sub) with no sort key

**Rationale**:

- Single-item lookups by user ID are the primary access pattern
- Cognito sub is immutable and guaranteed unique by AWS
- Simple key schema reduces complexity and cost
- No hierarchical data that would benefit from sort key

**Alternatives Considered**:

- **Composite key with email as sort key**: Rejected - unnecessarily complex, GSI provides email access
- **Email as partition key**: Rejected - email can change, Cognito sub is immutable
- **UUID as partition key**: Rejected - Cognito sub already serves as unique identifier

**References**:

- AWS DynamoDB Best Practices: Single-item retrieval patterns
- Cognito User Pool documentation: Sub claim uniqueness guarantee

---

### 2. Billing Mode Selection

**Question**: Should the table use provisioned or on-demand capacity?

**Decision**: PAY_PER_REQUEST (on-demand) billing mode

**Rationale**:

- Early-stage application with unpredictable traffic patterns
- No need for capacity planning or forecasting
- Cost-effective for variable workloads (<10k requests/month expected)
- Simplified operations (no capacity alarms or auto-scaling)
- Can switch to provisioned later if traffic stabilizes

**Alternatives Considered**:

- **Provisioned capacity**: Rejected - premature optimization, requires capacity planning
- **Provisioned with auto-scaling**: Rejected - adds complexity, not needed for current scale

**Cost Analysis**:

- On-demand: $1.25/million write requests, $0.25/million read requests
- Expected usage: ~1000 users × 10 requests/day = 10k requests/day = $0.12/day
- Provisioned equivalent: Would require 1 RCU + 1 WCU = $0.58/day minimum
- Break-even point: ~46k requests/day (not expected in early stage)

**References**:

- AWS DynamoDB Pricing Calculator
- AWS Blog: "When to use on-demand vs provisioned capacity"

---

### 3. Global Secondary Index Strategy

**Question**: How should email-based user lookup be implemented?

**Decision**: EmailIndex GSI with email as partition key, ALL projection

**Rationale**:

- Need efficient email lookups for user management features
- ALL projection avoids additional GetItem calls (reduces latency and cost)
- Email is naturally unique (enforced at application level)
- GSI allows independent scaling from base table

**Alternatives Considered**:

- **KEYS_ONLY projection**: Rejected - would require GetItem after Query (2 operations instead of 1)
- **INCLUDE projection**: Rejected - ALL is simpler and more flexible as schema evolves
- **Scan with filter**: Rejected - inefficient, expensive, slow for large datasets
- **Second table**: Rejected - over-engineering, adds consistency complexity

**Trade-offs**:

- **Pros**: Single query returns complete user profile, lowest latency
- **Cons**: Consumes more storage (acceptable - user profiles are small ~1-5KB)

**References**:

- AWS DynamoDB Developer Guide: GSI projection types
- AWS re:Invent talk: "Advanced Design Patterns for DynamoDB"

---

### 4. IAM Permission Scope

**Question**: What DynamoDB permissions should the Lambda function have?

**Decision**: Grant specific actions (GetItem, PutItem, UpdateItem, Query) on specific resources

**Rationale**:

- Principle of least privilege (security best practice)
- Audit trail shows exactly what operations are allowed
- Prevents accidental table deletion or schema changes
- Resource-level permissions scope to UsersTable only

**Alternatives Considered**:

- **Full DynamoDB access (dynamodb:\*)**: Rejected - overly permissive, security risk
- **Table-level wildcard**: Rejected - would allow DeleteTable, UpdateTable
- **Read-only permissions**: Rejected - need write access for user creation

**Permissions Granted**:

- `dynamodb:GetItem` - Read single user profile by ID
- `dynamodb:PutItem` - Create new user profile
- `dynamodb:UpdateItem` - Update existing user profile (timestamps, status)
- `dynamodb:Query` - Search by email via EmailIndex

**Permissions NOT Granted** (deliberately excluded):

- `dynamodb:DeleteItem` - User deletion should be soft delete (status='inactive')
- `dynamodb:Scan` - Inefficient, should use Query instead
- `dynamodb:BatchWriteItem` - Not needed for current use cases
- `dynamodb:DeleteTable` - Infrastructure change, not runtime operation

**References**:

- AWS IAM Best Practices: Least privilege principle
- AWS DynamoDB Security Guide: Action-level permissions

---

### 5. Environment Variable Injection

**Question**: How should application code reference the table name?

**Decision**: Pass table name as USERS_TABLE_NAME environment variable

**Rationale**:

- Decouples code from infrastructure (12-factor app principle)
- Supports multiple environments (dev/staging/prod) with different table names
- Allows table name changes without code redeployment
- CloudFormation !Ref ensures correct name propagation

**Alternatives Considered**:

- **Hard-coded table name**: Rejected - violates 12-factor, breaks multi-environment
- **SSM Parameter Store**: Rejected - adds complexity, runtime API call overhead
- **AWS Secrets Manager**: Rejected - table name is not sensitive, adds cost

**Environment Variable Pattern**:

```yaml
Environment:
  Variables:
    USERS_TABLE_NAME: !Ref UsersTable
```

**Code Usage Pattern**:

```typescript
const tableName = process.env.USERS_TABLE_NAME;
if (!tableName) {
  throw new Error('USERS_TABLE_NAME environment variable not set');
}
```

**References**:

- The Twelve-Factor App: Config management
- AWS Lambda Best Practices: Environment variables

---

### 6. CloudFormation Resource Dependencies

**Question**: How should IAM policy reference the table ARN?

**Decision**: Use !GetAtt to reference table ARN dynamically

**Rationale**:

- Ensures proper dependency order in CloudFormation stack
- Prevents race conditions (policy created before table)
- Table ARN automatically includes region and account ID
- Supports GSI ARN reference with !Sub

**Alternatives Considered**:

- **Manual ARN construction**: Rejected - error-prone, region/account coupling
- **Hard-coded ARN**: Rejected - breaks multi-region, multi-account deployments
- **Separate stack with exports**: Rejected - unnecessary complexity for single feature

**CloudFormation Pattern**:

```yaml
Resource:
  - !GetAtt UsersTable.Arn
  - !Sub '${UsersTable.Arn}/index/EmailIndex'
```

**References**:

- AWS CloudFormation User Guide: Intrinsic functions
- AWS SAM Specification: Resource references

---

## AWS SAM Best Practices Applied

### Resource Definition

- Use AWS::DynamoDB::Table (not AWS::Serverless::SimpleTable) for full configuration
- AttributeDefinitions only for keys (id, email) - other attributes are flexible
- Explicit KeySchema and GlobalSecondaryIndexes configuration

### Idempotency

- CloudFormation ensures safe re-deployment
- Stack updates use UPDATE_IN_PROGRESS → UPDATE_COMPLETE flow
- No data loss on infrastructure updates (table not replaced)

### Outputs

- Export table name for cross-stack references (if needed in future)
- Export table ARN for external integrations
- Include EmailIndex ARN for monitoring/alerting

### Testing & Validation

- `sam validate` checks template syntax before deployment
- `sam build` verifies Lambda code compiles
- `sam deploy` handles CloudFormation stack lifecycle

---

## Security Considerations

### Data Protection

- DynamoDB encryption at rest (default AWS-managed keys)
- Encryption in transit (HTTPS for all API calls)
- No sensitive data in table attributes (passwords stored in Cognito)

### Access Control

- Least-privilege IAM policy for Lambda
- No direct public access to DynamoDB table
- All access through authenticated Lambda function

### Compliance

- User data stored in AWS region (ap-southeast-2, Sydney)
- Supports GDPR compliance (user deletion via status='inactive')
- CloudTrail logs all DynamoDB API calls for audit

---

## Performance Considerations

### Latency Targets

- Single-item GET by ID: <10ms (DynamoDB standard)
- Email-based Query via GSI: <20ms (GSI latency slightly higher)
- PAY_PER_REQUEST mode: No throttling for variable traffic

### Scalability

- DynamoDB auto-scales with on-demand mode
- No capacity planning required
- GSI scales independently of base table

### Cost Optimization

- Small item size (~1-5KB) minimizes storage costs
- ALL projection acceptable due to small items
- On-demand billing matches usage (no idle capacity costs)

---

## Future Enhancements

### Potential Improvements (Out of Scope for Phase 1)

- **DynamoDB Streams**: Enable change data capture for event-driven features
- **Point-in-Time Recovery (PITR)**: Enable backup for production environment
- **DynamoDB TTL**: Auto-expire inactive users after N years
- **Caching Layer**: Add DAX or in-memory cache for high-traffic scenarios
- **Additional GSIs**: Add indexes for other access patterns as needed

### Migration Path

- Current design supports adding attributes without schema changes
- Can add GSIs to existing table without downtime
- Can switch to provisioned capacity if traffic patterns stabilize

---

## Conclusion

All technical decisions are documented with clear rationale. The design follows AWS best practices for:

- DynamoDB table design
- IAM security
- CloudFormation resource management
- 12-factor app configuration

No NEEDS CLARIFICATION items remain. The feature is ready for implementation planning.

---

**Next Phase**: Design & Contracts (data-model.md, quickstart.md)
