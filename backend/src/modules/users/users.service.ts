import { NotImplementedError } from '../../errors/app-error';
import { UsersRepository } from './users.repository';
import { UpdateUserProfileInput } from './users.schemas';

/**
 * Users domain service contract.
 */
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getUserById(_id: string): Promise<never> {
    void this.usersRepository;
    throw new NotImplementedError('User lookup endpoint is not implemented yet');
  }

  async updateUserProfile(_id: string, _input: UpdateUserProfileInput): Promise<never> {
    throw new NotImplementedError('User profile update endpoint is not implemented yet');
  }
}
