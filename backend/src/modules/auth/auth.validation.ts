import { z } from 'zod';

const emailSchema = z.string().trim().email().transform((value) => value.toLowerCase());
const mobileSchema = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  mobile: mobileSchema,
  mobileVerificationToken: z.string().min(1),
  party: z.string().trim().min(2).max(100),
  constituency: z.string().trim().min(2).max(120),
  districtCity: z.string().trim().min(2).max(120),
  state: z.string().trim().min(2).max(100),
  aadhaarOfflineKycConsent: z.literal(true),
});

export const requestMobileOtpSchema = z.object({ mobile: mobileSchema });

export const verifyMobileOtpSchema = z.object({
  mobile: mobileSchema,
  verificationId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RequestMobileOtpInput = z.infer<typeof requestMobileOtpSchema>;
export type VerifyMobileOtpInput = z.infer<typeof verifyMobileOtpSchema>;
