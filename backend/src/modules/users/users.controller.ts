import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { UsersService } from './users.service';

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  getById = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.usersService.getUserById(req.params.id ?? '');
  });

  updateProfile = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.usersService.updateUserProfile(req.params.id ?? '', req.body);
  });
}
