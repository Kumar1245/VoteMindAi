import Link from 'next/link';
export default function ForgotPasswordPage() {
  return <main className="auth-simple"><div><span className="eyebrow"><i /> Account recovery</span><h1>Recover secure access.</h1><p>The production flow uses short-lived email OTPs, rate limiting, hashed tokens, and session revocation.</p><Link href="/auth/login" className="button button-primary">Back to sign in</Link></div></main>;
}
