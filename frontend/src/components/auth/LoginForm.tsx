'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { TextInput } from '@/components/inputs/TextInput';
import { useLogin } from '@/hooks/useApi';
import { useAuthStore } from '@/store/authStore';
import type { LoginInput } from '@/types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters'),
});

export function LoginForm() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const mutation = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'candidate@votemind.ai', password: 'VoteMind2027!' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const session = await mutation.mutateAsync(values);
      setSession(session);
      router.push('/dashboard/overview');
    } catch {
      // The mutation state renders the API error below the form.
    }
  });

  const apiError = axios.isAxiosError(mutation.error)
    ? mutation.error.response?.data?.error?.message
    : undefined;

  return (
    <form onSubmit={onSubmit} className="login-card">
      <div>
        <span className="eyebrow"><i /> Secure campaign access</span>
        <h1>Welcome back.</h1>
        <p>Sign in to your constituency intelligence workspace.</p>
      </div>
      <TextInput label="Work email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
      <TextInput label="Password" type="password" autoComplete="current-password" {...register('password')} error={errors.password?.message} />
      <div className="login-row"><label><input type="checkbox" /> Keep me signed in</label><Link href="/auth/forgot-password">Forgot password?</Link></div>
      <PrimaryButton type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Signing in…' : 'Enter command center'}</PrimaryButton>
      {mutation.isError && <p className="form-note">{apiError ?? 'Sign in failed. Please try again.'}</p>}
      <p className="signup-note">New to VoteMind? <Link href="/auth/signup">Create an account</Link></p>
    </form>
  );
}
