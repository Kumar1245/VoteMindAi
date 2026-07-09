import { RegisterForm } from '@/components/auth/RegisterForm';
import { Logo } from '@/components/common/Logo';

export default function SignupPage() {
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Logo />
        <div>
          <span className="eyebrow"><i /> Candidate workspace</span>
          <h2>Turn public signals<br />into clear action.</h2>
          <p>Create your workspace to organize campaign intelligence, field activity, and voter sentiment.</p>
        </div>
        <small>VoteMind AI · Political intelligence with accountability</small>
      </section>
      <section className="auth-form-wrap"><RegisterForm /></section>
    </main>
  );
}
