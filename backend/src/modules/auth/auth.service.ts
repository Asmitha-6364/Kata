import { User } from '@prisma/client';
import { ConflictError, UnauthorizedError } from '../../errors/app-error';
import { SafeUser, toSafeUser, UsersRepository } from '../users/users.repository';
import { LoginInput, RegisterInput } from './auth.schemas';
import { PasswordHasher } from './password';
import { TokenService } from './token';

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
}

// Constant-time mitigation hash used when an account does not exist during login.
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Handles user registration and credential authentication without leaking sensitive data.
 */
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.usersRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.usersRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      // Public registration always assigns the least-privileged USER role.
      role: 'USER',
    });

    return this.buildAuthResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.usersRepository.findByEmail(input.email);
    if (!user) {
      await this.passwordHasher.verify(input.password, DUMMY_BCRYPT_HASH);
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await this.passwordHasher.verify(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  private buildAuthResult(user: User): AuthResult {
    const accessToken = this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: toSafeUser(user),
      accessToken,
    };
  }
}
