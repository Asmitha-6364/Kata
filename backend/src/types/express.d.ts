import { SafeUser } from '../modules/users/users.repository';

declare module 'express-serve-static-core' {
  interface Request {
    user?: SafeUser;
  }
}

export {};
