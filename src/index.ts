import {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import middy from '@middy/core';
import { appConfig } from './lib/config'; // Load environment configuration
import { correlationId } from './lib/middy/correlationId';
import { errorHandler } from './lib/middy/errorHandler';
import { securityHeaders } from './lib/middy/securityHeaders';
import { cors } from './lib/middy/cors';
import { requestSizeLimit } from './lib/middy/requestSizeLimit';
import { parseEvent } from './lib/request';
import { routeRequest, isPublicPath } from './lib/router';
import { handlerRegistry } from './features';
import { initProductionLoggerSinks } from './lib/logger';
import { metrics } from './lib/middy/metrics';

export const baseHandler = async (
  event: APIGatewayProxyEventV2,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Middy middleware context has dynamic properties
  context?: any
): Promise<APIGatewayProxyStructuredResultV2> => {
  // Ensure logger sinks (e.g., CloudWatch) are initialized in Lambda
  await initProductionLoggerSinks();
  const request = parseEvent(event, context?.internal);
  return routeRequest(request, handlerRegistry);
};

/**
 * Claims Extraction Middleware
 *
 * Extracts user claims from API Gateway JWT authorizer context.
 * Authentication is handled at API Gateway level - this middleware
 * only processes the validated claims for use in business logic.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Middy middleware response type is dynamic
const extractClaims = (): middy.MiddlewareObj<APIGatewayProxyEventV2, any> => {
  return {
    before: async (request) => {
      const rawPath = request.event.rawPath || '/';

      // Public paths don't have authorizer context
      if (isPublicPath(rawPath)) {
        return;
      }

      // Extract claims from API Gateway authorizer context
      // Format: requestContext.authorizer.jwt.claims (for HTTP API JWT authorizer)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- API Gateway authorizer context lacks proper types
      const authorizerContext = (request.event.requestContext as any)
        ?.authorizer;

      if (authorizerContext?.jwt?.claims) {
        // API Gateway JWT authorizer provides claims in jwt.claims
        const claims = authorizerContext.jwt.claims;

        // Normalize claims structure for application use
        if (!authorizerContext.claims) {
          authorizerContext.claims = {
            sub: claims.sub,
            email: claims.email,
            email_verified: claims.email_verified,
            name: claims.name,
            cognitoUsername: claims['cognito:username'],
            groups: claims['cognito:groups'] || [],
            authTime: claims.auth_time,
            tokenIssued: claims.iat,
          };
        }
      }
    },
  };
};

export const handler = middy(baseHandler)
  .use(correlationId()) // ensure a correlation ID is set
  .use(requestSizeLimit()) // request size limits (10MB max)
  .use(cors({ origin: appConfig.cors.allowedOrigins })) // CORS policy with configured origins
  .use(securityHeaders()) // HTTP security headers
  .use(extractClaims()) // extract user claims from API Gateway authorizer
  .use(metrics()) // embedded metrics for requests
  .use(errorHandler()); // centralized error handling
