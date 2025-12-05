# Implementation Plan: Users DynamoDB Table for User Profiles

**Branch**: `feat-users-dynamodb-table-for-user-profiles` | **Date**: 2025-11-18 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/feat-users-dynamodb-table-for-user-profiles/spec.md`

## Execution Flow (/plan command scope)

```
1. Load feature spec from Input path ✅
   → Spec loaded successfully with 12 FR, 5 NFR, 6 AC
2. Fill Technical Context ✅
   → No NEEDS CLARIFICATION markers detected
   → Project Type: Single project (serverless AWS SAM backend)
   → Structure Decision: Option 1 (src/ + tests/)
3. Fill the Constitution Check section ✅
   → Based on branching and core standards loaded
4. Evaluate Constitution Check section ✅
   → No violations detected - infrastructure change is simple and focused
   → Update Progress Tracking: Initial Constitution Check PASS
5. Execute Phase 0 → research.md ✅
   → Research completed for DynamoDB design patterns
6. Execute Phase 1 → contracts, data-model.md, quickstart.md ✅
   → Generated infrastructure artifacts
7. Re-evaluate Constitution Check section ✅
   → No new violations introduced
   → Update Progress Tracking: Post-Design Constitution Check PASS
8. Plan Phase 2 → Describe task generation approach ✅
9. STOP - Ready for /tasks command ✅
```

**IMPORTANT**: The /plan command STOPS at step 8. Phases 2-4 are executed by other commands:

- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary

This feature establishes the foundational infrastructure for user profile management by creating a DynamoDB table (`UsersTable`) with primary access by Cognito user ID (`sub`) and secondary access via email lookup through a Global Secondary Index. The table uses PAY_PER_REQUEST billing for automatic scaling and integrates with the existing Lambda function through environment variables and IAM permissions. This infrastructure enables the application to persist and query user profile data beyond Cognito's authentication-only capabilities.

**Technical Approach**: Update the AWS SAM template (template.yaml) to define the DynamoDB table resource, configure IAM permissions for Lambda CRUD operations, and inject the table name as an environment variable. Use CloudFormation outputs for verification and infrastructure-as-code best practices for maintainability.

## Technical Context

**Language/Version**: Node.js 22.x (TypeScript)  
**Primary Dependencies**:

- AWS SAM CLI (infrastructure deployment)
- @aws-sdk/client-dynamodb v3.667.0
- @aws-sdk/lib-dynamodb v3.667.0
- AWS CloudFormation (via SAM)

**Storage**: DynamoDB (PAY_PER_REQUEST billing mode)  
**Testing**: Manual verification via AWS Console, AWS CLI, and integration tests (vitest v2.1.8)  
**Target Platform**: AWS Lambda on Node.js 22.x runtime  
**Project Type**: Single project (serverless backend with src/ and tests/ structure)  
**Performance Goals**:

- Single-item queries by ID: <10ms (DynamoDB standard)
- Email-based queries via GSI: <20ms
- Auto-scaling with PAY_PER_REQUEST (no provisioned capacity)

**Constraints**:

- Must integrate with existing CogiraFunction Lambda
- Must use Cognito sub as immutable primary key
- Must maintain infrastructure-as-code via SAM template
- Must follow least-privilege IAM permissions

**Scale/Scope**:

- Initial scope: Single DynamoDB table with one GSI
- Expected: ~1000-10000 users (early stage)
- Storage: ~1-5KB per user profile
- Infrastructure change only (no application code in this feature)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Branch Naming ✅

- **Pattern**: `feat/users-dynamodb-table-for-user-profiles`
- **Status**: PASS (valid type, lowercase, descriptive, 10-50 chars)

### Commit Message Standards

- **Required Format**: `feat: add UsersTable DynamoDB resource to template.yaml`
- **Must Follow**: Imperative mood, <72 chars, matches branch type
- **Example Valid**: `feat: add DynamoDB table for user profiles`
- **Example Invalid**: `added users table` (past tense, no format)

### Simplicity Standards

- **Single Responsibility**: ✅ One infrastructure resource (UsersTable)
- **No Over-Engineering**: ✅ Simple table with primary key + GSI (standard pattern)
- **Clear Purpose**: ✅ User profile storage with two access patterns (ID, email)
- **Minimal Scope**: ✅ Infrastructure only, no application logic

### Testing Standards

- **Verification Method**: Manual (AWS Console, CLI)
- **Integration Tests**: Can be added in future features that use the table
- **Acceptance Criteria**: Testable via CloudFormation stack status and AWS CLI describe-table

**Gate Status**: ✅ PASS - Infrastructure change is focused, follows standards, no complexity violations

## Project Structure

### Documentation (this feature)

```
specs/feat-users-dynamodb-table-for-user-profiles/
├── spec.md              # Feature specification (input)
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)

```
# Option 1: Single project (SELECTED)
cogira-backend/
├── template.yaml        # AWS SAM infrastructure template (PRIMARY TARGET)
├── src/                 # Lambda function source code
│   ├── models/          # User model will be enhanced in future phase
│   ├── data/ddb/        # DynamoDB client and repositories (future phase)
│   ├── features/        # Domain handlers (future phase)
│   └── lib/             # Shared utilities
└── tests/
    ├── integration/     # End-to-end tests (future phase)
    └── contract/        # API contract tests (future phase)
```

**Structure Decision**: Option 1 (Single project) - This is a serverless backend with Lambda functions deployed via AWS SAM. The infrastructure change targets `template.yaml` at the repository root. Future phases will add application code to interact with the table.

## Phase 0: Outline & Research

### Research Questions

Since the specification is complete with no NEEDS CLARIFICATION markers, research focuses on AWS SAM and DynamoDB best practices:

1. **DynamoDB Table Design**:

   - Decision: Use string partition key (Cognito sub) with no sort key
   - Rationale: Single-item lookups by user ID are the primary access pattern
   - Alternatives considered: Composite key with email (rejected - GSI provides email access)

2. **Billing Mode Selection**:

   - Decision: PAY_PER_REQUEST (on-demand)
   - Rationale: Early-stage application with unpredictable traffic patterns
   - Alternatives considered: Provisioned capacity (rejected - premature optimization, harder to manage)

3. **Global Secondary Index Strategy**:

   - Decision: EmailIndex with email as partition key, ALL projection
   - Rationale: Need efficient email lookups for user management features
   - Alternatives considered: KEYS_ONLY projection (rejected - would require additional GetItem calls)

4. **IAM Permission Scope**:

   - Decision: Grant specific actions (GetItem, PutItem, UpdateItem, Query) on specific resources
   - Rationale: Principle of least privilege
   - Alternatives considered: Full DynamoDB access (rejected - overly permissive)

5. **Environment Variable Injection**:

   - Decision: Pass table name as USERS_TABLE_NAME environment variable
   - Rationale: Decouples code from infrastructure, supports multiple environments (dev/staging/prod)
   - Alternatives considered: Hard-coding table name (rejected - violates 12-factor app principles)

6. **CloudFormation Resource Dependencies**:
   - Decision: Use !GetAtt to reference table ARN for IAM policies
   - Rationale: Ensures proper dependency order in CloudFormation stack
   - Alternatives considered: Manual ARN construction (rejected - error-prone)

### AWS SAM Best Practices Applied

- **Resource Naming**: Using AWS::DynamoDB::Table for full table configuration
- **Idempotency**: CloudFormation ensures safe re-deployment
- **Outputs**: Export table name and ARN for cross-stack references if needed
- **Testing**: Validate with `sam validate` before deployment

**Output**: research.md (details above consolidated into separate file)

## Phase 1: Design & Contracts

### Data Model

**Entity**: User Profile (DynamoDB Item)

**Primary Access Pattern**: Query by user ID (Cognito sub)

- **Partition Key**: `id` (String) - Cognito user sub (immutable)
- **Attributes** (defined by application, not infrastructure):
  - `email` (String) - User email address
  - `name` (String) - User display name
  - `status` (String) - User status (active/inactive)
  - `emailVerified` (Boolean) - Email verification status
  - `createdAt` (String) - ISO timestamp
  - `updatedAt` (String) - ISO timestamp
  - `lastLoginAt` (String) - ISO timestamp (optional)

**Secondary Access Pattern**: Query by email

- **Global Secondary Index**: EmailIndex
  - **Partition Key**: `email` (String)
  - **Projection**: ALL (entire item)
  - **Use Case**: User lookup by email for admin/support features

**Validation Rules**:

- `id` must be valid Cognito sub format (application responsibility)
- `email` must be unique (application responsibility - check EmailIndex before creation)
- Timestamps in ISO 8601 format (application responsibility)

**State Transitions**:

- User profile lifecycle managed by application (not infrastructure concern)
- Table schema is flexible (DynamoDB NoSQL design)

**Output**: data-model.md (see separate file)

### Infrastructure Contracts

For infrastructure features, "contracts" represent the expected AWS resource configuration.

**Contract 1: UsersTable Resource**

```yaml
Type: AWS::DynamoDB::Table
Properties:
  TableName: UsersTable # or with environment suffix
  BillingMode: PAY_PER_REQUEST
  AttributeDefinitions:
    - AttributeName: id
      AttributeType: S
    - AttributeName: email
      AttributeType: S
  KeySchema:
    - AttributeName: id
      KeyType: HASH
  GlobalSecondaryIndexes:
    - IndexName: EmailIndex
      KeySchema:
        - AttributeName: email
          KeyType: HASH
      Projection:
        ProjectionType: ALL
```

**Verification**: `aws dynamodb describe-table --table-name UsersTable` returns matching configuration

**Contract 2: Lambda Environment Variable**

```yaml
CogiraFunction:
  Environment:
    Variables:
      USERS_TABLE_NAME: !Ref UsersTable
```

**Verification**: `aws lambda get-function-configuration --function-name CogiraFunction` includes USERS_TABLE_NAME

**Contract 3: IAM Permissions**

```yaml
Policies:
  - DynamoDBCrudPolicy:
      TableName: !Ref UsersTable
  # Or explicit statement:
  - Statement:
      - Effect: Allow
        Action:
          - dynamodb:GetItem
          - dynamodb:PutItem
          - dynamodb:UpdateItem
          - dynamodb:Query
        Resource:
          - !GetAtt UsersTable.Arn
          - !Sub '${UsersTable.Arn}/index/EmailIndex'
```

**Verification**: Lambda execution role includes policy allowing specified actions on table ARN

### Quickstart Verification

**Purpose**: Verify infrastructure deployment and configuration

**Prerequisites**:

- AWS SAM CLI installed
- AWS credentials configured
- Current branch: `feat-users-dynamodb-table-for-user-profiles`

**Steps**:

1. **Validate Template**:

   ```bash
   sam validate
   ```

   **Expected**: "template.yaml is a valid SAM Template"

2. **Build Application**:

   ```bash
   sam build
   ```

   **Expected**: Build succeeds without errors

3. **Deploy Infrastructure**:

   ```bash
   sam deploy --guided  # First time
   # OR
   sam deploy  # Subsequent deployments
   ```

   **Expected**: CloudFormation stack update succeeds, outputs include UsersTable info

4. **Verify Table Creation**:

   ```bash
   aws dynamodb describe-table --table-name UsersTable
   ```

   **Expected**: Table exists with correct key schema and EmailIndex GSI

5. **Verify Lambda Environment**:

   ```bash
   aws lambda get-function-configuration --function-name CogiraFunction-<env>
   ```

   **Expected**: Environment variables include USERS_TABLE_NAME

6. **Verify IAM Permissions**:

   ```bash
   aws iam get-role-policy --role-name <CogiraFunction-ExecutionRole> --policy-name <policy-name>
   ```

   **Expected**: Policy allows dynamodb:GetItem, PutItem, UpdateItem, Query on UsersTable

7. **Test Table Access** (Optional - requires application code):
   ```typescript
   // Not part of infrastructure feature, but demonstrates usage
   const tableName = process.env.USERS_TABLE_NAME;
   const result = await docClient.send(
     new GetCommand({
       TableName: tableName,
       Key: { id: 'test-user-id' },
     })
   );
   ```
   **Expected**: No permission errors (item not found is OK)

**Success Criteria**:

- All AWS CLI commands return expected results
- CloudFormation stack shows UPDATE_COMPLETE status
- No permission errors when Lambda attempts table access

**Output**: quickstart.md (see separate file)

### Agent Context Update

Since this is an infrastructure-only change with no new programming patterns or libraries, the agent context file update is minimal:

**Changes to document**:

- Infrastructure: Added UsersTable DynamoDB resource
- Environment: Added USERS_TABLE_NAME variable
- IAM: Extended permissions for DynamoDB CRUD operations

**Note**: Full agent context update will occur when application code interacts with the table (future phase).

## Phase 2: Task Planning Approach

_This section describes what the /tasks command will do - DO NOT execute during /plan_

**Task Generation Strategy**:

1. **Load tasks template**: Use `.specify/templates/tasks-template.md` as base structure
2. **Generate infrastructure tasks** from Phase 1 contracts:

   - Task 1: Update template.yaml with UsersTable resource definition
   - Task 2: Add EmailIndex GSI configuration to UsersTable
   - Task 3: Add USERS_TABLE_NAME environment variable to CogiraFunction
   - Task 4: Add DynamoDB IAM permissions to CogiraFunction execution role
   - Task 5: Add CloudFormation outputs for UsersTable (name, ARN)
   - Task 6: Validate template with `sam validate`
   - Task 7: Build and deploy with `sam build && sam deploy`
   - Task 8: Verify table creation in AWS Console or CLI
   - Task 9: Verify Lambda environment variable configuration
   - Task 10: Verify IAM permissions allow table access
   - Task 11: Update local env/test.env with USERS_TABLE_NAME for testing
   - Task 12: Commit changes with proper message format

3. **Ordering Strategy**:

   - Sequential: Infrastructure tasks must be ordered (template update → validate → deploy → verify)
   - No parallelization for this feature (single file, single deployment)
   - Use checklist format: `- [ ] Task description`

4. **Verification Tasks**:
   - Each contract → verification task (AWS CLI commands from quickstart.md)
   - Manual testing via AWS Console
   - Optional: Integration test in future phase

**Estimated Output**: 10-12 numbered, ordered tasks in tasks.md

**Task Template Example**:

```markdown
- [ ] **T001: Add UsersTable Resource**

  - File: `template.yaml`
  - Action: Add AWS::DynamoDB::Table resource definition
  - Details: Use AttributeDefinitions for id and email, KeySchema for partition key
  - Verification: Template validates with `sam validate`

- [ ] **T002: Configure EmailIndex GSI**
  - File: `template.yaml`
  - Action: Add GlobalSecondaryIndexes section to UsersTable
  - Details: Email as partition key, ALL projection type
  - Verification: GSI appears in template structure
```

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation

_These phases are beyond the scope of the /plan command_

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run quickstart.md verification steps, check CloudFormation stack)

**Post-Implementation**:

- Infrastructure ready for application code to use
- Future phases will add User model, UserRepository, and /me endpoint (see parent PHASE_PROMPTS.md)

## Complexity Tracking

_Fill ONLY if Constitution Check has violations that must be justified_

**Status**: No complexity violations detected ✅

This feature is a straightforward infrastructure change:

- Single DynamoDB table (not a new project or complex architecture)
- Standard AWS SAM pattern (no custom patterns introduced)
- Simple key schema with one GSI (common DynamoDB design)
- No application code changes in this phase (pure infrastructure)

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --------- | ---------- | ------------------------------------ |
| N/A       | N/A        | N/A                                  |

## Progress Tracking

_This checklist is updated during execution flow_

**Phase Status**:

- [x] Phase 0: Research complete (/plan command) ✅
- [x] Phase 1: Design complete (/plan command) ✅
- [x] Phase 2: Task planning complete (/plan command - describe approach only) ✅
- [ ] Phase 3: Tasks generated (/tasks command) - NEXT STEP
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:

- [x] Initial Constitution Check: PASS ✅
- [x] Post-Design Constitution Check: PASS ✅
- [x] All NEEDS CLARIFICATION resolved ✅ (none existed)
- [x] Complexity deviations documented ✅ (none exist)

**Execution Summary**:

- ✅ Feature specification loaded and analyzed
- ✅ Technical context filled (no clarifications needed)
- ✅ Constitution check passed (simple, focused infrastructure change)
- ✅ Research completed (DynamoDB and SAM best practices documented)
- ✅ Design artifacts created (data-model.md, quickstart.md, contracts defined)
- ✅ Task planning approach described (ready for /tasks command)

**Next Command**: Run `@sdd-tasks feat-users-dynamodb-table-for-user-profiles` to generate tasks.md

---

_Based on Constitution Standards (branching, core) - See `.specify/templates/constitution/`_
