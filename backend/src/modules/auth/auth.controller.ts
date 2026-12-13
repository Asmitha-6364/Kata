import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.authService.register(req.body);
  });

  login = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.authService.login(req.body);
  });
}
