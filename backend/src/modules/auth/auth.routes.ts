import { Router } from 'express';
import { asyncHandler } from '../../common/async-handler.js';
import { AuthController } from './auth.controller.js';

const controller = new AuthController();
export const authRouter = Router();
authRouter.post('/mobile-otp/request', asyncHandler(controller.requestMobileOtp));
authRouter.post('/mobile-otp/verify', asyncHandler(controller.verifyMobileOtp));
authRouter.post('/register', asyncHandler(controller.register));
authRouter.post('/login', asyncHandler(controller.login));
authRouter.post('/refresh', asyncHandler(controller.refresh));
