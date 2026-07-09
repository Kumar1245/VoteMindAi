import bcrypt from 'bcryptjs';
import { createHmac, randomInt, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { AppError } from '../../common/app-error.js';
import { env } from '../../config/env.js';
import { getRedisClient } from '../../config/redis.js';
import { AuthRepository, type UserCredentials } from './auth.repository.js';
import type { AuthUser } from './auth.types.js';
import type {
  LoginInput,
  RegisterInput,
  RequestMobileOtpInput,
  VerifyMobileOtpInput,
} from './auth.validation.js';

const previewUser: UserCredentials = {
  id: 'preview-candidate',
  organizationId: '000000000000000000000001',
  email: 'candidate@votemind.ai',
  name: 'Karan Singh',
  roles: ['candidate'],
  passwordHash: '',
  candidateProfile: {
    party: 'Independent',
    constituency: 'SAS Nagar',
    districtCity: 'SAS Nagar (Mohali)',
    state: 'Punjab',
  },
};
const mobileOtpTtlSeconds = 5 * 60;
const mobileVerificationTtlSeconds = 10 * 60;

interface MobileOtpRecord {
  mobile: string;
  otpHash: string;
  attempts: number;
}

interface RefreshClaims {
  sub: string;
  tokenType: 'refresh';
}

export class AuthService {
  constructor(private readonly repository = new AuthRepository()) {}

  async requestMobileOtp(input: RequestMobileOtpInput): Promise<{
    verificationId: string;
    expiresInSeconds: number;
    developmentOtp?: string;
  }> {
    const redis = getRedisClient();
    if (!redis) throw new AppError('Mobile verification is temporarily unavailable', 503, 'REDIS_UNAVAILABLE');
    if (await this.repository.mobileExists(input.mobile)) {
      throw new AppError('An account with this mobile number already exists', 409, 'MOBILE_ALREADY_REGISTERED');
    }

    const verificationId = randomUUID();
    const otp = String(randomInt(100_000, 1_000_000));
    const record: MobileOtpRecord = {
      mobile: input.mobile,
      otpHash: this.hashOtp(verificationId, input.mobile, otp),
      attempts: 0,
    };
    await redis.set(`auth:mobile-otp:${verificationId}`, JSON.stringify(record), 'EX', mobileOtpTtlSeconds);

    if (env.NODE_ENV === 'production') {
      await redis.del(`auth:mobile-otp:${verificationId}`);
      throw new AppError('Configure an approved SMS provider before enabling mobile OTP in production', 503, 'SMS_PROVIDER_NOT_CONFIGURED');
    }

    return { verificationId, expiresInSeconds: mobileOtpTtlSeconds, developmentOtp: otp };
  }

  async verifyMobileOtp(input: VerifyMobileOtpInput): Promise<{ mobileVerificationToken: string }> {
    const redis = getRedisClient();
    if (!redis) throw new AppError('Mobile verification is temporarily unavailable', 503, 'REDIS_UNAVAILABLE');

    const key = `auth:mobile-otp:${input.verificationId}`;
    const rawRecord = await redis.get(key);
    if (!rawRecord) throw new AppError('The OTP has expired. Request a new one', 410, 'OTP_EXPIRED');

    const record = JSON.parse(rawRecord) as MobileOtpRecord;
    if (record.mobile !== input.mobile) throw new AppError('OTP verification details do not match', 400, 'OTP_MISMATCH');
    if (record.attempts >= 5) {
      await redis.del(key);
      throw new AppError('Too many incorrect attempts. Request a new OTP', 429, 'OTP_ATTEMPTS_EXCEEDED');
    }

    const suppliedHash = this.hashOtp(input.verificationId, input.mobile, input.otp);
    if (suppliedHash !== record.otpHash) {
      record.attempts += 1;
      await redis.set(key, JSON.stringify(record), 'KEEPTTL');
      throw new AppError('The OTP is incorrect', 400, 'INVALID_OTP');
    }

    await redis.del(key);
    const mobileVerificationToken = jwt.sign(
      { tokenType: 'mobile-verification', mobile: input.mobile },
      env.JWT_ACCESS_TOKEN_SECRET,
      { expiresIn: mobileVerificationTtlSeconds, issuer: 'votemind-api', audience: 'votemind-registration' },
    );
    return { mobileVerificationToken };
  }

  async register(input: RegisterInput): Promise<{ accessToken: string; refreshToken: string; user: AuthUser }> {
    if (mongoose.connection.readyState !== 1) {
      throw new AppError('Registration is unavailable because the database is not connected', 503, 'DATABASE_UNAVAILABLE');
    }

    this.assertMobileVerification(input.mobile, input.mobileVerificationToken);

    if (await this.repository.emailExists(input.email)) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_ALREADY_REGISTERED');
    }
    if (await this.repository.mobileExists(input.mobile)) {
      throw new AppError('An account with this mobile number already exists', 409, 'MOBILE_ALREADY_REGISTERED');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
      const user = await this.repository.createUser({
        organizationId: new mongoose.Types.ObjectId(),
        email: input.email,
        name: input.name,
        passwordHash,
        mobile: input.mobile,
        party: input.party,
        constituency: input.constituency,
        districtCity: input.districtCity,
        state: input.state,
      });
      return this.createSession(user);
    } catch (error: unknown) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
        throw new AppError('An account with this email or mobile number already exists', 409, 'ACCOUNT_ALREADY_REGISTERED');
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<{ accessToken: string; refreshToken: string; user: AuthUser }> {
    const stored = await this.repository.findCredentialsByEmail(input.email);
    const user = stored ?? (env.NODE_ENV !== 'production' && input.email === previewUser.email ? previewUser : null);
    const valid = user && (stored ? await bcrypt.compare(input.password, user.passwordHash) : input.password === 'VoteMind2027!');
    if (!user || !valid) throw new AppError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS');

    return this.createSession(user);
  }

  async refreshSession(refreshToken: string): Promise<{ accessToken: string; refreshToken: string; user: AuthUser }> {
    let claims: RefreshClaims;
    try {
      claims = jwt.verify(refreshToken, env.JWT_REFRESH_TOKEN_SECRET, {
        issuer: 'votemind-api',
      }) as RefreshClaims;
    } catch {
      throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
    }

    if (claims.tokenType !== 'refresh' || !claims.sub) {
      throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
    }

    const stored = await this.repository.findCredentialsById(claims.sub);
    const user = stored ?? (env.NODE_ENV !== 'production' && claims.sub === previewUser.id ? previewUser : null);
    if (!user) throw new AppError('Refresh token user was not found', 401, 'INVALID_REFRESH_TOKEN');

    return this.createSession(user);
  }

  private createSession(user: UserCredentials): { accessToken: string; refreshToken: string; user: AuthUser } {
    const claims = { sub: user.id, organizationId: user.organizationId, roles: user.roles, email: user.email };
    const accessToken = jwt.sign(claims, env.JWT_ACCESS_TOKEN_SECRET, { expiresIn: '15m', issuer: 'votemind-api', audience: 'votemind-web' });
    const refreshToken = jwt.sign({ sub: user.id, tokenType: 'refresh' }, env.JWT_REFRESH_TOKEN_SECRET, { expiresIn: '7d', issuer: 'votemind-api' });
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        organizationId: user.organizationId,
        email: user.email,
        name: user.name,
        roles: user.roles,
        ...(user.candidateProfile ? { candidateProfile: user.candidateProfile } : {}),
        ...(user.identityVerification ? { identityVerification: user.identityVerification } : {}),
      },
    };
  }

  private assertMobileVerification(mobile: string, token: string): void {
    try {
      const claims = jwt.verify(token, env.JWT_ACCESS_TOKEN_SECRET, {
        issuer: 'votemind-api',
        audience: 'votemind-registration',
      });
      if (
        typeof claims === 'string'
        || claims.tokenType !== 'mobile-verification'
        || claims.mobile !== mobile
      ) {
        throw new Error('Mobile verification token does not match');
      }
    } catch {
      throw new AppError('Verify your mobile number again before registering', 401, 'MOBILE_VERIFICATION_REQUIRED');
    }
  }

  private hashOtp(verificationId: string, mobile: string, otp: string): string {
    return createHmac('sha256', env.JWT_ACCESS_TOKEN_SECRET)
      .update(`${verificationId}:${mobile}:${otp}`)
      .digest('hex');
  }
}
