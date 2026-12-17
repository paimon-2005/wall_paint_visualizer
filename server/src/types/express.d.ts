import type { Role } from '../models/User';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware after the token is verified. */
      user?: {
        id: string;
        email: string;
        role: Role;
        name: string;
      };
    }
  }
}

export {};
