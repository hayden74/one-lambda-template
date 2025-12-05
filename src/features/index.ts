import { HandlerRegistry } from '../lib/router';
import { handleDocs } from './docs/docsController';
import { handleAuth } from './auth/auth.controller';
import { handleUsers } from './users/users.controller';

export const handlerRegistry: HandlerRegistry = {
  docs: handleDocs,
  auth: handleAuth, // routes /api/v1/auth/* to auth handler
  users: handleUsers, // routes /api/v1/users/* to users handler
};
