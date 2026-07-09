import type { Request, Response } from 'express';
import { sendSuccess } from '../../common/api-response.js';
import { AuthService } from './auth.service.js';
import {
  loginSchema,
  registerSchema,
  requestMobileOtpSchema,
  verifyMobileOtpSchema,
} from './auth.validation.js';

export class AuthController {
  constructor(private readonly service = new AuthService()) {}

  requestMobileOtp = async (request: Request, response: Response): Promise<void> => {
    const input = requestMobileOtpSchema.parse(request.body);
    sendSuccess(response, await this.service.requestMobileOtp(input));
  };

  verifyMobileOtp = async (request: Request, response: Response): Promise<void> => {
    const input = verifyMobileOtpSchema.parse(request.body);
    sendSuccess(response, await this.service.verifyMobileOtp(input));
  };

  register = async (request: Request, response: Response): Promise<void> => {
    const input = registerSchema.parse(request.body);
    const result = await this.service.register(input);
    this.setRefreshTokenCookie(response, result.refreshToken);
    sendSuccess(response, { accessToken: result.accessToken, user: result.user }, 201);
  };

  login = async (request: Request, response: Response): Promise<void> => {
    const input = loginSchema.parse(request.body);
    const result = await this.service.login(input);
    this.setRefreshTokenCookie(response, result.refreshToken);
    sendSuccess(response, { accessToken: result.accessToken, user: result.user });
  };

  private setRefreshTokenCookie(response: Response, refreshToken: string): void {
    response.cookie('votemind.refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/v1/auth',
    });
  }
}
