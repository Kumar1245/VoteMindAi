import { LoginForm } from '@/components/auth/LoginForm';
import { Logo } from '@/components/common/Logo';

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Logo />
        <div><span className="eyebrow"><i /> Punjab edition</span><h2>Strategy begins with<br />a truer picture.</h2><p>Bring field intelligence, public sentiment, and campaign action into one trusted workspace.</p></div>
        <small>VoteMind AI · Political intelligence with accountability</small>
      </section>
      <section className="auth-form-wrap"><LoginForm /></section>
    </main>
  );
}

