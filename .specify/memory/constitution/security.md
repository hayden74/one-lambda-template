# Constitution Security Standards

<!--
Section: security
Priority: critical
Applies to: all projects (especially backend)
Dependencies: [core]
Version: 1.0.0
Last Updated: 2025-11-24
Project: Cogira Backend
Project Context: foundation | feature-implementation | production
Note: Code analysis satisfied by TypeScript strict mode + ESLint. Additional SAST tools (Snyk, SonarQube) are optional enhancements.
-->

## 1. Core Security Principles

| Principle              | Requirement                         | Priority | Enforcement         |
| ---------------------- | ----------------------------------- | -------- | ------------------- |
| **Least Privilege**    | IAM roles with minimal permissions  | MUST     | IAM review          |
| **Zero Trust**         | Require auth on protected routes    | MUST     | Security audit      |
| **Defense in Depth**   | API Gateway + Lambda + DB security  | MUST     | Architecture review |
| **Fail Secure**        | Default deny, explicit allow        | MUST     | Code review         |
| **Complete Mediation** | Enforce authz checks via middleware | MUST     | Security testing    |

---

## 2. Authentication & Authorization

| Security Control      | Requirement                                                                | Phase                  | Priority             | Validation         |
| --------------------- | -------------------------------------------------------------------------- | ---------------------- | -------------------- | ------------------ |
| **Authentication**    | JWT Bearer tokens for protected routes                                     | feature-implementation | MUST                 | Security review    |
| Multi-Factor Auth     | MFA required for admin endpoints                                           | MUST                   | Admin access         |
| Token Management      | If token-based: define signing/expiry policy                               | SHOULD                 | Automated validation |
| Session Expiration    | If refresh tokens used: define max lifetime                                | SHOULD                 | Security config      |
| **Authorization**     | Role-/attribute-based claims (domain-defined)                              | feature-implementation | MUST                 | Permission testing |
| RBAC Implementation   | Define roles/attributes per domain (least privilege)                       | MUST                   | Architecture review  |
| Permission Boundaries | Scope-based endpoint access                                                | MUST                   | Code review          |
| Token Rotation        | Refresh token rotation on use                                              | MUST                   | Automated            |
| Public Endpoints      | Allow-list unauthenticated routes (e.g., login, register, forgot-password) | MUST                   | Security review      |

---

## 3. Data Protection

| Protection Type           | Requirement                                                                               | Priority | Implementation                          |
| ------------------------- | ----------------------------------------------------------------------------------------- | -------- | --------------------------------------- |
| **Encryption at Rest**    | DynamoDB encryption enabled                                                               | MUST     | AWS managed or customer managed keys    |
| **Encryption in Transit** | TLS 1.3+ for all API communication                                                        | MUST     | API Gateway + ALB SSL                   |
| **PII Handling**          | Encrypt PII fields in DynamoDB                                                            | MUST     | Field-level encryption                  |
| Data Minimization         | Collect only business-required data                                                       | MUST     | Privacy review                          |
| **Data Classification**   | Tag DynamoDB tables by sensitivity                                                        | MUST     | Public/Internal/Confidential/Restricted |
| Data Retention            | TTL for transient data, archival for permanent                                            | MUST     | DynamoDB TTL + S3 lifecycle             |
| Secure Deletion           | Data deletion with TTL or manual removal                                                  | MUST     | DynamoDB TTL or delete operations       |
| **Key Management**        | AWS managed encryption (customer managed KMS for production with compliance requirements) | SHOULD   | Upgrade to KMS when needed              |

**Note**: AWS managed encryption (default) is sufficient for dev/staging environments. Customer managed KMS keys should be implemented for production environments with specific compliance requirements (HIPAA, PCI-DSS, GDPR crypto-shredding needs).

---

## 4. Input Validation & Output Sanitization

| Security Control           | Requirement                                              | Priority | Protection Against   |
| -------------------------- | -------------------------------------------------------- | -------- | -------------------- |
| **Input Validation**       | JSON schema validation (e.g., AJV)                       | MUST     | Injection attacks    |
| NoSQL Injection Prevention | Validate DynamoDB query parameters                       | MUST     | NoSQL injection      |
| XSS Prevention             | Sanitize all output, no HTML responses                   | MUST     | XSS attacks          |
| Command Injection          | No shell execution, validate file paths                  | MUST     | OS command injection |
| **Output Encoding**        | JSON encoding, escaped special chars                     | MUST     | XSS, data leakage    |
| CSP Headers                | API Gateway response headers or Middy middleware for CSP | MUST     | XSS, clickjacking    |
| Path Traversal             | Validate and sanitize file paths                         | MUST     | File access attacks  |
| **Type Validation**        | TypeScript + runtime AJV validation                      | MUST     | Type confusion       |

---

## 5. Secret Management

| Secret Type              | Requirement                                                             | Priority | Storage Method              |
| ------------------------ | ----------------------------------------------------------------------- | -------- | --------------------------- |
| **API Keys**             | AWS Secrets Manager with versioning                                     | MUST     | Secrets manager             |
| **Database Credentials** | IAM roles for DynamoDB access                                           | MUST     | IAM authentication          |
| **Encryption Keys**      | AWS managed encryption (KMS customer managed for production compliance) | SHOULD   | KMS optional for production |
| Auth Signing Material    | If tokens used: manage keys/secrets in Secrets Manager                  | SHOULD   | Key custody                 |
| **Secret Rotation**      | Automated 90-day rotation                                               | MUST     | Lambda rotation             |
| Environment Separation   | Separate AWS accounts per environment                                   | MUST     | Account isolation           |

### Secret Prohibitions (WON'T)

- Never log secrets (tokens, passwords, keys, PKCE verifiers)
- Never commit secrets to version control
- Never store secrets in plaintext
- Never expose secrets in error messages
- Never transmit secrets in URLs

---

## 6. Security Logging & Monitoring

| Event Type                 | Logging Requirement                   | Priority | Retention Period   |
| -------------------------- | ------------------------------------- | -------- | ------------------ |
| **Authentication Events**  | Log auth successes and failures       | MUST     | 90 days retention  |
| Failed Login Attempts      | Log all failures with context         | MUST     | 90 days retention  |
| **Authorization Failures** | Log unauthorized access attempts      | MUST     | 90 days retention  |
| Privilege Escalation       | Log all attempts                      | MUST     | 90 days retention  |
| **Data Access**            | Log DynamoDB access with user context | MUST     | 30 days retention  |
| Privileged Operations      | Log all admin actions                 | MUST     | 1 year retention   |
| **Security Events**        | Structured security event logging     | MUST     | 90 days retention  |
| Anomaly Detection          | CloudWatch anomaly detection          | SHOULD   | Real-time alerting |

### Logging Prohibitions (WON'T)

- Never log secrets or credentials
- Never log full credit card numbers
- Never log PII without justification
- Never log sensitive cryptographic material

---

## 7. Network Security

| Control                  | Requirement                         | Priority | Implementation       |
| ------------------------ | ----------------------------------- | -------- | -------------------- |
| **Network Segmentation** | [NETWORK_SEGMENTATION_REQUIREMENTS] | MUST     | VPC/subnet isolation |
| **Firewall Rules**       | [FIREWALL_RULES_POLICY]             | MUST     | Default deny         |
| **TLS Configuration**    | Minimum TLS 1.3                     | MUST     | All external comms   |
| Certificate Management   | [CERTIFICATE_MANAGEMENT_POLICY]     | MUST     | Auto-renewal         |
| **DDoS Protection**      | [DDOS_PROTECTION_REQUIREMENTS]      | MUST     | Rate limiting        |
| API Rate Limiting        | [RATE_LIMITING_POLICY]              | MUST     | Per endpoint         |
| **CORS Policy**          | [CORS_CONFIGURATION]                | MUST     | Restrictive origins  |

---

## 8. Vulnerability Management

| Activity                | Requirement                                        | Frequency       | Priority |
| ----------------------- | -------------------------------------------------- | --------------- | -------- |
| **Dependency Scanning** | npm audit (or equivalent) in CI pipeline           | Every build     | MUST     |
| Vulnerability Patching  | Critical patches within 24 hours                   | Within 24 hours | MUST     |
| **Code Analysis**       | TypeScript strict mode + ESLint with TS rules      | Every commit    | MUST     |
| **SAST Tools**          | Optional: Snyk, SonarQube, CodeGuru (nice-to-have) | Every commit    | OPTIONAL |
| **Penetration Testing** | [PENETRATION_TESTING_SCHEDULE]                     | Quarterly       | SHOULD   |
| Security Audits         | [SECURITY_AUDIT_REQUIREMENTS]                      | Annually        | SHOULD   |
| Threat Modeling         | [THREAT_MODELING_REQUIREMENTS]                     | Per feature     | SHOULD   |

**Note on Code Analysis**: For TypeScript projects, strict mode compilation + ESLint with TypeScript rules provides substantial static analysis. Additional SAST tools (Snyk, SonarQube, AWS CodeGuru) are beneficial but optional for projects already using npm audit and strict TypeScript. Consider adding SAST tools when project scale or compliance requirements justify the added complexity and cost.

---

## 9. Authentication Implementation (Cogira Backend)

### AWS Cognito Integration

- **User Pool ID**: `ap-southeast-2_sBj0gLxC1`
- **App Client ID**: `3hh17f65qckgdoi3e0dlco46bb`
- **Region**: `ap-southeast-2`

### Required Environment Variables

- `AWS_USER_POOL_ID`: Cognito User Pool ID
- `AWS_APP_CLIENT_ID`: Cognito App Client ID
- `AWS_REGION`: AWS region for Cognito
- `NODE_ENV`, `LOG_LEVEL`: Standard environment config

### Authentication Endpoints

- `POST /api/v1/auth/signup`: User registration
- `POST /api/v1/auth/forgot-password`: Password reset initiation

### Security Notes

- All authentication actions are performed via AWS Cognito using the above configuration.
- Permissions for Cognito operations are restricted via IAM roles in the SAM template.
- Tokens and sensitive data are never logged or exposed in error messages.
- Public endpoints are allow-listed for unauthenticated access; all other routes require valid JWT tokens.

---
