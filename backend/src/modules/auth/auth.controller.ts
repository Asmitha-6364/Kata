import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response';
import { asyncHandler } from '../../utils/async-handler';
import { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body);
    sendSuccess(res, result, { statusCode: 201 });
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body);
    sendSuccess(res, result, { statusCode: 200 });
  });

  me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, { user: req.user }, { statusCode: 200 });
  });
}
