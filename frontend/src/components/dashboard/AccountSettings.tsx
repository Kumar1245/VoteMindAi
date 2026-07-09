'use client';

import {
  CheckBadgeIcon,
  EnvelopeIcon,
  IdentificationIcon,
  MapPinIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { useAuthStore } from '@/store/authStore';

export function AccountSettings() {
  const user = useAuthStore((state) => state.user);
  const profile = user?.candidateProfile;
  const initials = user?.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'VM';
  const aadhaarStatus = user?.identityVerification?.aadhaarStatus ?? 'pending';

  return (
    <div className="overview-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow"><i /> Account & candidate profile</span>
          <h1>Your VoteMind identity.</h1>
          <p>Review the information connected to your secure campaign workspace.</p>
        </div>
      </section>

      <section className="account-profile-hero">
        <span className="account-avatar">{initials}</span>
        <div>
          <span className="profile-verified"><CheckBadgeIcon /> Mobile verified account</span>
          <h2>{user?.name}</h2>
          <p>{profile?.party ?? 'Candidate workspace'} · {profile?.constituency ?? 'Constituency not added'}</p>
        </div>
        <span className={`verification-pill ${aadhaarStatus}`}>Aadhaar e-KYC: {aadhaarStatus}</span>
      </section>

      <section className="settings-grid">
        <article className="panel settings-panel">
          <div className="panel-head"><div><span>Account</span><h2>Contact information</h2></div><UserCircleIcon /></div>
          <dl>
            <div><dt><UserCircleIcon /> Full name</dt><dd>{user?.name ?? '—'}</dd></div>
            <div><dt><EnvelopeIcon /> Email address</dt><dd>{user?.email ?? '—'}</dd></div>
            <div><dt><ShieldCheckIcon /> Access role</dt><dd>{user?.roles.join(', ') ?? '—'}</dd></div>
          </dl>
        </article>

        <article className="panel settings-panel">
          <div className="panel-head"><div><span>Candidate</span><h2>Campaign profile</h2></div><IdentificationIcon /></div>
          <dl>
            <div><dt><IdentificationIcon /> Political party</dt><dd>{profile?.party ?? 'Not provided'}</dd></div>
            <div><dt><MapPinIcon /> Constituency</dt><dd>{profile?.constituency ?? 'Not provided'}</dd></div>
            <div><dt><MapPinIcon /> State</dt><dd>{profile?.state ?? 'Not provided'}</dd></div>
          </dl>
        </article>

        <article className="panel settings-panel verification-panel">
          <div className="panel-head"><div><span>Trust & safety</span><h2>Identity verification</h2></div><ShieldCheckIcon /></div>
          <p>Mobile ownership is verified during registration. Aadhaar verification uses the voluntary UIDAI Paperless Offline e-KYC process; VoteMind does not store your full Aadhaar number.</p>
          <div className="verification-row"><span>Mobile verification</span><strong>Verified</strong></div>
          <div className="verification-row"><span>Aadhaar Offline e-KYC</span><strong className={aadhaarStatus}>{aadhaarStatus}</strong></div>
        </article>
      </section>
    </div>
  );
}
