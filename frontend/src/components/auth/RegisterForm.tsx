'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { TextInput } from '@/components/inputs/TextInput';
import { useRegister, useRequestMobileOtp, useVerifyMobileOtp } from '@/hooks/useApi';
import { useAuthStore } from '@/store/authStore';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(100),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Use at least 8 characters').regex(/[a-z]/, 'Add a lowercase letter').regex(/[A-Z]/, 'Add an uppercase letter').regex(/[0-9]/, 'Add a number'),
    confirmPassword: z.string(),
    party: z.string().trim().min(2, 'Enter your political party'),
    constituency: z.string().trim().min(2, 'Enter your constituency'),
    districtCity: z.string().trim().min(2, 'Enter your district or city'),
    state: z.string().trim().min(2, 'Enter your state'),
    mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
    aadhaarOfflineKycConsent: z.boolean().refine(Boolean, 'Consent is required to continue'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormInput = z.infer<typeof registerSchema>;
type Step = 1 | 2 | 3;

const accountFields: Array<keyof RegisterFormInput> = ['name', 'email', 'password', 'confirmPassword'];
const candidateFields: Array<keyof RegisterFormInput> = ['party', 'constituency', 'districtCity', 'state', 'mobile'];

function mutationMessage(error: unknown, fallback: string): string {
  return axios.isAxiosError(error) ? error.response?.data?.error?.message ?? fallback : fallback;
}

export function RegisterForm() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const registerMutation = useRegister();
  const requestOtpMutation = useRequestMobileOtp();
  const verifyOtpMutation = useVerifyMobileOtp();
  const [step, setStep] = useState<Step>(1);
  const [verificationId, setVerificationId] = useState('');
  const [developmentOtp, setDevelopmentOtp] = useState('');
  const { register, handleSubmit, trigger, getValues, formState: { errors } } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      party: '',
      constituency: '',
      districtCity: '',
      state: '',
      mobile: '',
      otp: '',
      aadhaarOfflineKycConsent: false,
    },
  });

  const continueToCandidate = async () => {
    if (await trigger(accountFields)) setStep(2);
  };

  const requestOtp = async () => {
    if (!(await trigger(candidateFields))) return;
    try {
      const result = await requestOtpMutation.mutateAsync(getValues('mobile'));
      setVerificationId(result.verificationId);
      setDevelopmentOtp(result.developmentOtp ?? '');
      setStep(3);
    } catch {
      // The mutation state renders the API error.
    }
  };

  const onSubmit = handleSubmit(async ({ confirmPassword: _confirmPassword, otp, ...values }) => {
    if (!verificationId) return;
    try {
      const verified = await verifyOtpMutation.mutateAsync({
        mobile: values.mobile,
        verificationId,
        otp,
      });
      const session = await registerMutation.mutateAsync({
        ...values,
        aadhaarOfflineKycConsent: true,
        mobileVerificationToken: verified.mobileVerificationToken,
      });
      setSession(session);
      router.push('/dashboard/overview');
    } catch {
      // The active mutation renders the API error.
    }
  });

  const error = requestOtpMutation.error ?? verifyOtpMutation.error ?? registerMutation.error;
  const isPending = requestOtpMutation.isPending || verifyOtpMutation.isPending || registerMutation.isPending;

  return (
    <form onSubmit={onSubmit} className="login-card register-card">
      <div>
        <span className="eyebrow"><i /> Candidate registration</span>
        <h1>{step === 1 ? 'Create account.' : step === 2 ? 'Candidate details.' : 'Verify identity.'}</h1>
        <p>Step {step} of 3 · {step === 1 ? 'Secure account' : step === 2 ? 'Campaign profile' : 'Mobile and Aadhaar consent'}</p>
      </div>

      <div className="registration-progress" aria-label={`Registration step ${step} of 3`}>
        {[1, 2, 3].map((item) => <i key={item} className={item <= step ? 'active' : ''} />)}
      </div>

      {step === 1 && (
        <>
          <TextInput label="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} />
          <TextInput label="Work email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
          <TextInput label="Password" type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} />
          <TextInput label="Confirm password" type="password" autoComplete="new-password" {...register('confirmPassword')} error={errors.confirmPassword?.message} />
          <PrimaryButton type="button" onClick={continueToCandidate}>Continue</PrimaryButton>
        </>
      )}

      {step === 2 && (
        <>
          <TextInput label="Political party" autoComplete="organization" {...register('party')} error={errors.party?.message} />
          <TextInput label="Constituency" {...register('constituency')} error={errors.constituency?.message} />
          <TextInput label="District / city" {...register('districtCity')} error={errors.districtCity?.message} />
          <TextInput label="State" {...register('state')} error={errors.state?.message} />
          <TextInput label="Mobile number" inputMode="numeric" maxLength={10} autoComplete="tel-national" {...register('mobile')} error={errors.mobile?.message} />
          <div className="form-actions">
            <button type="button" className="button button-ghost" onClick={() => setStep(1)}>Back</button>
            <PrimaryButton type="button" onClick={requestOtp} disabled={isPending}>{requestOtpMutation.isPending ? 'Sending OTP…' : 'Send OTP'}</PrimaryButton>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className="verification-note">
            <strong>Mobile verification</strong>
            <span>OTP requested for +91 {getValues('mobile')}.</span>
            {developmentOtp && <code>Development OTP: {developmentOtp}</code>}
          </div>
          <TextInput label="6-digit mobile OTP" inputMode="numeric" maxLength={6} autoComplete="one-time-code" {...register('otp')} error={errors.otp?.message} />
          <label className="consent-field">
            <input type="checkbox" {...register('aadhaarOfflineKycConsent')} />
            <span>I consent to voluntary Aadhaar Paperless Offline e-KYC. VoteMind will not store my full Aadhaar number.</span>
          </label>
          {errors.aadhaarOfflineKycConsent && <small className="field-error">{errors.aadhaarOfflineKycConsent.message}</small>}
          <a className="uidai-link" href="https://myaadhaar.uidai.gov.in/offline-ekyc" target="_blank" rel="noreferrer">Get Offline e-KYC from UIDAI ↗</a>
          <div className="form-actions">
            <button type="button" className="button button-ghost" onClick={() => setStep(2)}>Back</button>
            <PrimaryButton type="submit" disabled={isPending}>{isPending ? 'Verifying…' : 'Verify & create account'}</PrimaryButton>
          </div>
        </>
      )}

      {error && <p className="form-note">{mutationMessage(error, 'Registration failed. Please try again.')}</p>}
      <p className="signup-note">Already have an account? <Link href="/auth/login">Sign in</Link></p>
    </form>
  );
}
