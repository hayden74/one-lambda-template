# Quickstart: Users DynamoDB Table Verification

**Feature**: Users DynamoDB Table Infrastructure  
**Date**: 2025-11-18  
**Purpose**: Verify infrastructure deployment and configuration

## Overview

This quickstart guide provides step-by-step verification procedures to confirm the UsersTable DynamoDB infrastructure is correctly deployed and configured.

## Prerequisites

### Required Tools

- ✅ AWS SAM CLI installed (`sam --version`)
- ✅ AWS CLI installed (`aws --version`)
- ✅ AWS credentials configured (`aws configure list`)
- ✅ Git repository checked out to `feat-users-dynamodb-table-for-user-profiles` branch

### Required Permissions

- CloudFormation: Create/Update stacks
- DynamoDB: Describe tables
- Lambda: Get function configuration
- IAM: Get role policies

---

## Step 1: Validate SAM Template

**Purpose**: Verify template syntax before deployment

**Command**:

```bash
cd c:\Users\2020175\source\repos\cogira-backend
sam validate
```

**Expected Output**:

```
C:\Users\2020175\source\repos\cogira-backend\template.yaml is a valid SAM Template
```

**Troubleshooting**:

- If "Template format error": Check YAML syntax (indentation, colons)
- If "Resource not found": Ensure UsersTable defined under Resources
- If "Property validation failed": Check AttributeDefinitions and KeySchema

---

## Step 2: Build Application

**Purpose**: Compile Lambda function code and prepare for deployment

**Command**:

```bash
sam build
```

**Expected Output**:

```
Building codeuri: c:\Users\2020175\source\repos\cogira-backend\src runtime: nodejs22.x ...
Running NodejsNpmEsbuildBuilder:EsbuildNpm
...
Build Succeeded

Built Artifacts  : .aws-sam\build
Built Template   : .aws-sam\build\template.yaml
```

**Troubleshooting**:

- If "Build failed": Check src/package.json for missing dependencies
- If "TypeScript errors": Run `npm run lint` in src/ to identify issues
- If "esbuild errors": Check src/tsconfig.json configuration

---

## Step 3: Deploy Infrastructure

**Purpose**: Create/update CloudFormation stack with UsersTable

**Command** (first time):

```bash
sam deploy --guided
```

**Follow prompts**:

- Stack Name: `cogira-backend` (or your preferred name)
- AWS Region: `ap-southeast-2` (Sydney)
- Parameter Environment: `dev`
- Confirm changes: `y`
- Allow SAM CLI IAM role creation: `y`
- Save arguments to configuration file: `y`

**Command** (subsequent deployments):

```bash
sam deploy
```

**Expected Output**:

```
Deploying with following values
===============================
Stack name                   : cogira-backend
Region                       : ap-southeast-2
...

Initiating deployment
=====================
...

CloudFormation stack changeset
-------------------------------------------------------------------------------------------------
Operation                         LogicalResourceId                 ResourceType
-------------------------------------------------------------------------------------------------
+ Add                             UsersTable                        AWS::DynamoDB::Table
* Modify                          CogiraFunction                    AWS::Lambda::Function
-------------------------------------------------------------------------------------------------

...

Successfully created/updated stack - cogira-backend in ap-southeast-2
```

**Troubleshooting**:

- If "CREATE_FAILED": Check CloudFormation console for detailed error
- If "Insufficient permissions": Ensure AWS credentials have required permissions
- If "Stack already exists": Use `sam deploy` (not `--guided`) to update existing stack

---

## Step 4: Verify Table Creation

**Purpose**: Confirm UsersTable exists with correct configuration

**Command**:

```bash
aws dynamodb describe-table --table-name UsersTable --region ap-southeast-2
```

**Expected Output** (partial):

```json
{
  "Table": {
    "TableName": "UsersTable",
    "TableStatus": "ACTIVE",
    "KeySchema": [
      {
        "AttributeName": "id",
        "KeyType": "HASH"
      }
    ],
    "AttributeDefinitions": [
      {
        "AttributeName": "id",
        "AttributeType": "S"
      },
      {
        "AttributeName": "email",
        "AttributeType": "S"
      }
    ],
    "BillingModeSummary": {
      "BillingMode": "PAY_PER_REQUEST"
    },
    "GlobalSecondaryIndexes": [
      {
        "IndexName": "EmailIndex",
        "KeySchema": [
          {
            "AttributeName": "email",
            "KeyType": "HASH"
          }
        ],
        "Projection": {
          "ProjectionType": "ALL"
        },
        "IndexStatus": "ACTIVE"
      }
    ]
  }
}
```

**Verification Checklist**:

- ✅ TableStatus: "ACTIVE"
- ✅ KeySchema: id (HASH)
- ✅ BillingMode: "PAY_PER_REQUEST"
- ✅ GlobalSecondaryIndexes: EmailIndex exists
- ✅ EmailIndex.KeySchema: email (HASH)
- ✅ EmailIndex.Projection: "ALL"
- ✅ IndexStatus: "ACTIVE"

**Troubleshooting**:

- If "ResourceNotFoundException": Table not created, check CloudFormation stack
- If "IndexStatus: CREATING": Wait a few minutes, GSI backfill in progress
- If wrong configuration: Update template.yaml and redeploy

---

## Step 5: Verify Lambda Environment Variable

**Purpose**: Confirm CogiraFunction has USERS_TABLE_NAME environment variable

**Command**:

```bash
# Get function name from CloudFormation outputs
aws cloudformation describe-stacks --stack-name cogira-backend --region ap-southeast-2 --query "Stacks[0].Outputs[?OutputKey=='FunctionArn'].OutputValue" --output text

# Then get function configuration (replace <FunctionArn> with actual ARN)
aws lambda get-function-configuration --function-name <FunctionArn> --region ap-southeast-2 --query "Environment.Variables"
```

**Expected Output** (partial):

```json
{
  "NODE_ENV": "dev",
  "LOG_LEVEL": "info",
  "AWS_USER_POOL_ID": "ap-southeast-2_sBj0gLxC1",
  "AWS_APP_CLIENT_ID": "3hh17f65qckgdoi3e0dlco46bb",
  "USERS_TABLE_NAME": "UsersTable"
}
```

**Verification Checklist**:

- ✅ USERS_TABLE_NAME key exists
- ✅ Value is "UsersTable" (or with environment suffix)

**Troubleshooting**:

- If USERS_TABLE_NAME missing: Check template.yaml CogiraFunction Environment section
- If wrong value: Ensure `!Ref UsersTable` is used in template

---

## Step 6: Verify IAM Permissions

**Purpose**: Confirm Lambda execution role has DynamoDB permissions

**Command**:

```bash
# Get execution role ARN
aws lambda get-function-configuration --function-name <FunctionArn> --region ap-southeast-2 --query "Role" --output text

# Get role name from ARN (extract after "role/")
# Example: arn:aws:iam::123456789012:role/cogira-backend-CogiraFunctionRole-XYZ
# Role name: cogira-backend-CogiraFunctionRole-XYZ

# List inline policies
aws iam list-role-policies --role-name <RoleName>

# Get policy document (for each policy name)
aws iam get-role-policy --role-name <RoleName> --policy-name <PolicyName>
```

**Expected Output** (policy document, partial):

```json
{
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:Query"
      ],
      "Resource": [
        "arn:aws:dynamodb:ap-southeast-2:123456789012:table/UsersTable",
        "arn:aws:dynamodb:ap-southeast-2:123456789012:table/UsersTable/index/EmailIndex"
      ]
    }
  ]
}
```

**Verification Checklist**:

- ✅ dynamodb:GetItem action granted
- ✅ dynamodb:PutItem action granted
- ✅ dynamodb:UpdateItem action granted
- ✅ dynamodb:Query action granted
- ✅ Resource includes UsersTable ARN
- ✅ Resource includes EmailIndex ARN

**Troubleshooting**:

- If permissions missing: Check template.yaml CogiraFunction Policies section
- If wrong resource: Ensure `!GetAtt UsersTable.Arn` is used
- If missing EmailIndex: Ensure `!Sub '${UsersTable.Arn}/index/EmailIndex'` is included

---

## Step 7: Test Table Access (Optional)

**Purpose**: Verify Lambda can access table without permission errors

**Note**: This step requires application code (not part of infrastructure feature)

**Test Code** (add to Lambda temporarily):

```typescript
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';

const client = new DynamoDBClient({ region: 'ap-southeast-2' });
const docClient = DynamoDBDocumentClient.from(client);

export async function handler(event: any) {
  const tableName = process.env.USERS_TABLE_NAME;

  console.log('Testing table access:', tableName);

  try {
    const result = await docClient.send(
      new GetCommand({
        TableName: tableName,
        Key: { id: 'test-user-id-12345' },
      })
    );

    console.log('Table access successful:', result);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Table access OK' }),
    };
  } catch (error) {
    console.error('Table access failed:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
}
```

**Expected Behavior**:

- No permission errors (AccessDeniedException)
- Item not found is OK (user doesn't exist yet)
- Result: `{ Item: undefined }` or similar

**Troubleshooting**:

- If "ResourceNotFoundException": Check USERS_TABLE_NAME value
- If "AccessDeniedException": Check IAM permissions (Step 6)
- If "ValidationException": Check table key schema

---

## Step 8: Update Local Test Environment

**Purpose**: Configure local environment for testing

**Command**:

```bash
# Update env/test.env file
echo USERS_TABLE_NAME=UsersTable >> env/test.env
```

**Verification**:

```bash
cat env/test.env
```

**Expected Content** (partial):

```
AWS_USER_POOL_ID=ap-southeast-2_sBj0gLxC1
AWS_APP_CLIENT_ID=3hh17f65qckgdoi3e0dlco46bb
USERS_TABLE_NAME=UsersTable
```

**Note**: Local tests will mock DynamoDB, so table doesn't need to exist locally

---

## Step 9: Verify CloudFormation Outputs

**Purpose**: Confirm stack outputs include table information

**Command**:

```bash
aws cloudformation describe-stacks --stack-name cogira-backend --region ap-southeast-2 --query "Stacks[0].Outputs"
```

**Expected Outputs** (should include):

```json
[
  {
    "OutputKey": "HttpApiEndpoint",
    "OutputValue": "https://<api-id>.execute-api.ap-southeast-2.amazonaws.com"
  },
  {
    "OutputKey": "FunctionArn",
    "OutputValue": "arn:aws:lambda:ap-southeast-2:<account>:function:CogiraFunction"
  }
]
```

**Optional** (if added to template):

```json
[
  {
    "OutputKey": "UsersTableName",
    "OutputValue": "UsersTable"
  },
  {
    "OutputKey": "UsersTableArn",
    "OutputValue": "arn:aws:dynamodb:ap-southeast-2:<account>:table/UsersTable"
  }
]
```

---

## Success Criteria

All of the following must be true for successful verification:

- ✅ `sam validate` passes without errors
- ✅ `sam build` completes successfully
- ✅ `sam deploy` completes with UPDATE_COMPLETE status
- ✅ UsersTable exists in DynamoDB with ACTIVE status
- ✅ EmailIndex GSI exists with ACTIVE status
- ✅ CogiraFunction has USERS_TABLE_NAME environment variable
- ✅ Lambda execution role has required DynamoDB permissions
- ✅ No AccessDeniedException when Lambda accesses table
- ✅ env/test.env updated with USERS_TABLE_NAME

---

## Rollback Procedure

If deployment fails or verification shows errors:

**Option 1: Fix and Redeploy**

```bash
# Fix issues in template.yaml
# Then redeploy
sam build
sam deploy
```

**Option 2: Rollback Stack**

```bash
aws cloudformation cancel-update-stack --stack-name cogira-backend --region ap-southeast-2
# Or manually rollback in CloudFormation console
```

**Option 3: Delete and Recreate**

```bash
# WARNING: This deletes the table and all data
aws cloudformation delete-stack --stack-name cogira-backend --region ap-southeast-2
# Then deploy from scratch
sam deploy --guided
```

---

## Next Steps

After successful verification:

1. ✅ Commit changes to Git:

   ```bash
   git add template.yaml
   git commit -m "feat: add UsersTable DynamoDB resource for user profiles"
   git push origin feat-users-dynamodb-table-for-user-profiles
   ```

2. ✅ Run audit with `@sdd-audit feat-users-dynamodb-table-for-user-profiles`

3. ✅ Proceed to next phase (Phase 2: Data Layer) from parent PHASE_PROMPTS.md

---

## Troubleshooting Reference

### Common Issues

**Issue**: Table not found after deployment  
**Solution**: Check CloudFormation stack events for errors, verify table name matches

**Issue**: Lambda can't access table  
**Solution**: Verify IAM permissions include table ARN and required actions

**Issue**: GSI not ACTIVE  
**Solution**: Wait for backfill to complete (can take several minutes for existing data)

**Issue**: Environment variable not set  
**Solution**: Check template.yaml uses `!Ref UsersTable` in Environment section

**Issue**: Deployment timeout  
**Solution**: Increase CloudFormation timeout or check for resource conflicts

---

## Additional Resources

- [AWS SAM Documentation](https://docs.aws.amazon.com/serverless-application-model/)
- [DynamoDB Developer Guide](https://docs.aws.amazon.com/dynamodb/)
- [CloudFormation User Guide](https://docs.aws.amazon.com/cloudformation/)
- [AWS CLI Command Reference](https://docs.aws.amazon.com/cli/)

---

**Feature Status**: Infrastructure verification complete ✅  
**Next Command**: `@sdd-tasks feat-users-dynamodb-table-for-user-profiles`
