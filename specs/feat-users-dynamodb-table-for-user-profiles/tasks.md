# Tasks: Users DynamoDB Table for User Profiles

**Feature**: `feat-users-dynamodb-table-for-user-profiles`  
**Date**: 2025-11-18  
**Input**: Design documents from `specs/feat-users-dynamodb-table-for-user-profiles/`  
**Prerequisites**: plan.md ✅, research.md ✅, data-model.md ✅, quickstart.md ✅

## Execution Flow Summary

```
1. Load plan.md from feature directory ✅
   → Tech stack: AWS SAM, DynamoDB, CloudFormation
   → Structure: Single project (template.yaml at root)
2. Load design documents ✅
   → data-model.md: UsersTable schema with EmailIndex GSI
   → research.md: PAY_PER_REQUEST billing, IAM least privilege
   → quickstart.md: Verification procedures
3. Generate infrastructure tasks ✅
   → Template updates, deployment, verification
4. Apply task rules ✅
   → Sequential (single file: template.yaml)
   → No parallelization (infrastructure deployment)
5. Number tasks sequentially (T001-T012) ✅
6. Task completeness validated ✅
```

## Task Format: `[ID] Description`

**Note**: Infrastructure tasks are inherently sequential (no [P] markers). Each task modifies `template.yaml` or depends on previous deployment/verification.

## Phase 1: Template Updates

### ✅ T001: Add UsersTable DynamoDB Resource

- **File**: `template.yaml`
- **Location**: Add under `Resources:` section after existing resources
- **Action**: Define AWS::DynamoDB::Table resource
- **Details**:
  ```yaml
  UsersTable:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: UsersTable
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - AttributeName: id
          AttributeType: S
        - AttributeName: email
          AttributeType: S
      KeySchema:
        - AttributeName: id
          KeyType: HASH
  ```
- **Verification**: Visual inspection - resource appears in template
- **Commit**: After completion with message `feat: add UsersTable DynamoDB resource definition`

---

### ✅ T002: Add EmailIndex Global Secondary Index

- **File**: `template.yaml`
- **Location**: Add to UsersTable resource Properties
- **Action**: Add GlobalSecondaryIndexes configuration
- **Details**:
  ```yaml
  GlobalSecondaryIndexes:
    - IndexName: EmailIndex
      KeySchema:
        - AttributeName: email
          KeyType: HASH
      Projection:
        ProjectionType: ALL
  ```
- **Verification**: Visual inspection - GSI configuration in UsersTable
- **Dependencies**: T001 (requires UsersTable resource)
- **Note**: Do not commit yet - combine with environment variable update

---

### ✅ T003: Add USERS_TABLE_NAME Environment Variable

- **File**: `template.yaml`
- **Location**: CogiraFunction > Properties > Environment > Variables
- **Action**: Add USERS_TABLE_NAME environment variable
- **Details**:
  ```yaml
  CogiraFunction:
    Type: AWS::Serverless::Function
    Properties:
      Environment:
        Variables:
          NODE_ENV: !Ref Environment
          LOG_LEVEL: !If [IsProd, 'warn', 'info']
          AWS_USER_POOL_ID: 'ap-southeast-2_sBj0gLxC1'
          AWS_APP_CLIENT_ID: '3hh17f65qckgdoi3e0dlco46bb'
          USERS_TABLE_NAME: !Ref UsersTable # ADD THIS LINE
  ```
- **Verification**: Visual inspection - variable appears in CogiraFunction
- **Dependencies**: T001 (requires UsersTable to reference)
- **Note**: Do not commit yet - combine with IAM permissions

---

### ✅ T004: Add DynamoDB IAM Permissions

- **File**: `template.yaml`
- **Location**: CogiraFunction > Properties > Policies
- **Action**: Add DynamoDB CRUD permissions for UsersTable and EmailIndex
- **Details**:
  ```yaml
  Policies:
    - Statement:
        - Effect: Allow
          Action:
            - cognito-idp:AdminCreateUser
            - cognito-idp:AdminGetUser
            - cognito-idp:AdminResetUserPassword
            - cognito-idp:AdminSetUserPassword
          Resource:
            - !Sub 'arn:aws:cognito-idp:${AWS::Region}:${AWS::AccountId}:userpool/ap-southeast-2_sBj0gLxC1'
        - Effect: Allow # ADD THIS STATEMENT
          Action:
            - dynamodb:GetItem
            - dynamodb:PutItem
            - dynamodb:UpdateItem
            - dynamodb:Query
          Resource:
            - !GetAtt UsersTable.Arn
            - !Sub '${UsersTable.Arn}/index/EmailIndex'
  ```
- **Verification**: Visual inspection - DynamoDB permissions in Policies section
- **Dependencies**: T001 (requires UsersTable ARN)
- **Commit**: After completion with message `feat: add DynamoDB permissions and environment config for UsersTable`

---

### ✅ T005: Add CloudFormation Outputs (Optional but Recommended)

- **File**: `template.yaml`
- **Location**: Add under `Outputs:` section
- **Action**: Export UsersTable name and ARN
- **Details**:
  ```yaml
  UsersTableName:
    Description: Name of the Users DynamoDB table
    Value: !Ref UsersTable
  UsersTableArn:
    Description: ARN of the Users DynamoDB table
    Value: !GetAtt UsersTable.Arn
  ```
- **Verification**: Visual inspection - outputs appear in template
- **Dependencies**: T001 (requires UsersTable resource)
- **Commit**: After completion with message `feat: add CloudFormation outputs for UsersTable`
- **Note**: Optional but helpful for cross-stack references

---

## Phase 2: Validation & Deployment

### T006: Validate SAM Template

- **Command**: `sam validate`
- **Working Directory**: Repository root (`c:\Users\2020175\source\repos\cogira-backend`)
- **Expected Output**: `template.yaml is a valid SAM Template`
- **Troubleshooting**:
  - If "Template format error": Check YAML syntax (indentation, colons)
  - If "Resource not found": Verify UsersTable resource exists
  - If "Property validation failed": Check AttributeDefinitions match KeySchema
- **Dependencies**: T001-T005 (requires all template updates)
- **Action**: Fix any validation errors before proceeding

---

### T007: Build Application

- **Command**: `sam build`
- **Working Directory**: Repository root
- **Expected Output**: `Build Succeeded` with `.aws-sam/build` directory created
- **Verification**: Check build artifacts in `.aws-sam/build/template.yaml`
- **Troubleshooting**:
  - If "Build failed": Check src/package.json dependencies
  - If TypeScript errors: Run `cd src ; npm run lint` to identify issues
- **Dependencies**: T006 (requires valid template)
- **Note**: This compiles Lambda function code (no code changes in this feature, but required for deployment)

---

### T008: Deploy Infrastructure

- **Command**: `sam deploy` (or `sam deploy --guided` for first time)
- **Working Directory**: Repository root
- **Expected Output**: CloudFormation stack UPDATE_COMPLETE
- **Details**:
  - Stack will update existing resources
  - UsersTable will be created (new resource)
  - CogiraFunction will be updated (environment + permissions)
- **Verification**: Check CloudFormation console for stack status
- **Troubleshooting**:
  - If "CREATE_FAILED": Check CloudFormation Events tab for error details
  - If "Insufficient permissions": Ensure AWS credentials have required permissions
- **Dependencies**: T007 (requires successful build)
- **Duration**: ~2-5 minutes (CloudFormation stack update)

---

## Phase 3: Verification

### T009: Verify Table Creation

- **Command**: `aws dynamodb describe-table --table-name UsersTable --region ap-southeast-2`
- **Working Directory**: Any
- **Expected Output**: JSON with table details
- **Verification Checklist**:
  - ✅ TableStatus: "ACTIVE"
  - ✅ KeySchema: id (HASH)
  - ✅ BillingMode: "PAY_PER_REQUEST"
  - ✅ GlobalSecondaryIndexes: EmailIndex exists
  - ✅ EmailIndex.IndexStatus: "ACTIVE"
  - ✅ EmailIndex.Projection: "ALL"
- **Dependencies**: T008 (requires successful deployment)
- **Reference**: See quickstart.md Step 4 for detailed verification
- **Troubleshooting**:
  - If "ResourceNotFoundException": Table not created, check CloudFormation stack
  - If "IndexStatus: CREATING": Wait a few minutes for GSI backfill

---

### T010: Verify Lambda Environment Variable

- **Command**: Get Lambda function name from stack outputs, then check configuration
- **Steps**:
  1. `aws cloudformation describe-stacks --stack-name cogira-backend --region ap-southeast-2 --query "Stacks[0].Outputs[?OutputKey=='FunctionArn'].OutputValue" --output text`
  2. `aws lambda get-function-configuration --function-name <FunctionArn> --region ap-southeast-2 --query "Environment.Variables.USERS_TABLE_NAME"`
- **Expected Output**: `"UsersTable"`
- **Verification**: USERS_TABLE_NAME key exists and value is correct
- **Dependencies**: T008 (requires successful deployment)
- **Reference**: See quickstart.md Step 5 for detailed verification
- **Troubleshooting**:
  - If missing: Check template.yaml CogiraFunction Environment section
  - If wrong value: Ensure `!Ref UsersTable` syntax is correct

---

### T011: Verify IAM Permissions

- **Command**: Check Lambda execution role policy
- **Steps**:
  1. Get execution role ARN: `aws lambda get-function-configuration --function-name <FunctionArn> --region ap-southeast-2 --query "Role" --output text`
  2. Extract role name from ARN (after "role/")
  3. List policies: `aws iam list-role-policies --role-name <RoleName>`
  4. Get policy: `aws iam get-role-policy --role-name <RoleName> --policy-name <PolicyName>`
- **Expected Output**: Policy document with DynamoDB permissions
- **Verification Checklist**:
  - ✅ dynamodb:GetItem action granted
  - ✅ dynamodb:PutItem action granted
  - ✅ dynamodb:UpdateItem action granted
  - ✅ dynamodb:Query action granted
  - ✅ Resource includes UsersTable ARN
  - ✅ Resource includes EmailIndex ARN
- **Dependencies**: T008 (requires successful deployment)
- **Reference**: See quickstart.md Step 6 for detailed verification
- **Troubleshooting**:
  - If permissions missing: Check template.yaml Policies section
  - If wrong resource: Verify `!GetAtt UsersTable.Arn` syntax

---

### T012: Update Local Test Environment

- **File**: `env/test.env`
- **Action**: Add USERS_TABLE_NAME for local testing
- **Command**: `echo USERS_TABLE_NAME=UsersTable >> env/test.env`
- **Verification**: `cat env/test.env` should show USERS_TABLE_NAME
- **Dependencies**: T008 (logical - after deployment)
- **Note**: Local tests will mock DynamoDB, but environment variable needed for code
- **Commit**: After completion with message `chore: add USERS_TABLE_NAME to test environment`

---

## Dependencies Graph

```
T001 (UsersTable Resource)
  ├─> T002 (EmailIndex GSI)
  ├─> T003 (Environment Variable)
  └─> T004 (IAM Permissions)
        └─> T005 (CloudFormation Outputs)
              └─> T006 (Validate Template)
                    └─> T007 (Build)
                          └─> T008 (Deploy)
                                ├─> T009 (Verify Table)
                                ├─> T010 (Verify Environment)
                                ├─> T011 (Verify IAM)
                                └─> T012 (Update Test Env)
```

**Critical Path**: T001 → T002 → T003 → T004 → T006 → T007 → T008 → T009-T012

**No Parallel Execution**: All tasks are sequential due to:

- Single file modification (template.yaml)
- Deployment dependencies (must deploy before verifying)
- CloudFormation stack ordering (resources created in sequence)

---

## Success Criteria

All tasks must be completed and verified:

- [x] T001-T005: template.yaml updated with UsersTable, GSI, environment, permissions, outputs
- [ ] T006: Template validates without errors
- [ ] T007: Application builds successfully
- [ ] T008: CloudFormation stack deploys with UPDATE_COMPLETE
- [ ] T009: UsersTable exists with ACTIVE status and correct configuration
- [ ] T010: Lambda has USERS_TABLE_NAME environment variable
- [ ] T011: Lambda execution role has DynamoDB CRUD permissions
- [ ] T012: Local test environment configured

---

## Constitutional Compliance

### Branch Naming ✅

- Current branch: `feat-users-dynamodb-table-for-user-profiles`
- Validation: Correct format (feat type, descriptive, lowercase, valid length)

### Commit Messages

- **T001**: `feat: add UsersTable DynamoDB resource definition`
- **T004**: `feat: add DynamoDB permissions and environment config for UsersTable`
- **T005**: `feat: add CloudFormation outputs for UsersTable`
- **T012**: `chore: add USERS_TABLE_NAME to test environment`
- Format: Imperative mood, <72 chars, matches branch type

### Simplicity Standards ✅

- Single infrastructure resource (DynamoDB table)
- Standard AWS SAM pattern (no custom patterns)
- Minimal scope (infrastructure only, no application code)

---

## Post-Implementation

After all tasks complete:

1. **Run Audit**: `@sdd-audit feat-users-dynamodb-table-for-user-profiles`
2. **Create Pull Request**: Merge to develop branch
3. **Update Parent TODO**: Mark Phase 1 complete in feat-users-me-endpoint TODO list
4. **Proceed to Phase 2**: Use Phase 2 prompt from `specs/feat-users-me-endpoint/PHASE_PROMPTS.md`

---

## References

- **Specification**: [spec.md](./spec.md) - Feature requirements (12 FR, 5 NFR, 6 AC)
- **Implementation Plan**: [plan.md](./plan.md) - Technical approach and design
- **Research**: [research.md](./research.md) - Design decisions (6 key decisions documented)
- **Data Model**: [data-model.md](./data-model.md) - Table schema and access patterns
- **Quickstart**: [quickstart.md](./quickstart.md) - Detailed verification procedures
- **Parent Feature**: `specs/feat-users-me-endpoint/PHASE_PROMPTS.md` - Multi-phase plan

---

**Status**: Ready for execution  
**Total Tasks**: 12 (all sequential)  
**Estimated Duration**: 2-3 hours (including deployment and verification)  
**Next Command**: Begin with T001 or use `@sdd-audit` after completion
