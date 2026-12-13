import { NotImplementedError } from '../../errors/app-error';
import { LoginInput, RegisterInput } from './auth.schemas';

/**
 * Authentication domain service contract.
 */
export class AuthService {
  async register(_input: RegisterInput): Promise<never> {
    throw new NotImplementedError('Authentication registration is not implemented yet');
  }

  async login(_input: LoginInput): Promise<never> {
    throw new NotImplementedError('Authentication login is not implemented yet');
  }
}
