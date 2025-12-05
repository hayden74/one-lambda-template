# Project Context Configuration

**Current Context**: foundation  
**Detection Rules**:
- **foundation**: No business features implemented, basic project structure only
- **feature-implementation**: Business features exist in src/features/ with actual implementations
- **production**: Deployed to production environment with live data

**Context Override**: Can be manually set if automatic detection is incorrect

## Context Detection Logic

### Foundation Phase Indicators
- Empty or minimal src/features/ directory
- No DynamoDB table resources in template.yaml
- No authentication middleware implementations
- Basic project structure and tooling only

### Feature Implementation Phase Indicators  
- Business feature modules in src/features/
- DynamoDB tables defined in template.yaml
- Authentication/authorization implementations
- API endpoints with business logic

### Production Phase Indicators
- Environment-specific configurations
- Production secrets and encryption
- Monitoring and alerting setup
- Production deployment configurations