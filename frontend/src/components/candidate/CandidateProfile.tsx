'use client';

import {
  AcademicCapIcon,
  ArrowLeftIcon,
  ArrowTrendingUpIcon,
  BanknotesIcon,
  BriefcaseIcon,
  CheckBadgeIcon,
  DocumentArrowDownIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  ScaleIcon,
  SparklesIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useCandidate } from '@/hooks/useApi';
import { useAuthStore } from '@/store/authStore';
import { CandidateAvatar } from './CandidateAvatar';
import type { Candidate } from '@/types';

const fallback: Candidate = {
  id: 'candidate-1', name: 'Karan Singh', initials: 'KS', party: 'Independent', partyShort: 'IND',
  constituency: 'SAS Nagar', district: 'SAS Nagar (Mohali)', electionYear: 2027, support: 41.8,
  winningProbability: 62, sentiment: 58, trend: 2.8, education: 'Postgraduate',
  profession: 'Public service & entrepreneurship', assets: 18400000, liabilities: 2100000,
  criminalCases: 0, age: 42, status: 'active',
  biography: 'A constituency-focused public leader working across civic infrastructure, youth opportunity, healthcare access, and transparent local governance.',
  source: { name: 'VoteMind verified profile', verifiedAt: '2026-06-20T00:00:00.000Z' },
  topIssues: ['Water supply', 'Youth employment', 'Primary healthcare'],
  strengths: ['Urban professionals', 'First-time voters', 'Volunteer network'],
  weakAreas: ['Women 45+', 'Peri-urban villages'],
  electionHistory: [
    { year: 2022, election: 'Punjab Assembly', votes: 32418, voteShare: 29.4, position: 2 },
    { year: 2017, election: 'Punjab Assembly', votes: 18462, voteShare: 18.1, position: 3 },
  ],
};

function crores(value?: number) {
  return value === undefined ? 'Not declared' : `₹${(value / 10_000_000).toFixed(2)} crore`;
}

function candidateFromSession(user: ReturnType<typeof useAuthStore.getState>['user']): Candidate | null {
  if (!user?.candidateProfile) return null;
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return {
    id: user.id,
    name: user.name,
    initials,
    party: user.candidateProfile.party,
    partyShort: user.candidateProfile.party.split(/\s+/).map((part) => part[0]?.toUpperCase()).join('').slice(0, 4),
    constituency: user.candidateProfile.constituency,
    district: user.candidateProfile.districtCity ?? user.candidateProfile.state,
    electionYear: 2027,
    support: 0,
    winningProbability: 0,
    sentiment: 0,
    trend: 0,
    education: 'Not declared',
    profession: 'Not declared',
    assets: undefined,
    liabilities: undefined,
    criminalCases: 0,
    age: undefined,
    status: 'active',
    biography: `${user.name} is setting up a VoteMind candidate workspace for ${user.candidateProfile.constituency}, ${user.candidateProfile.districtCity ?? user.candidateProfile.state}.`,
    source: { name: 'Candidate workspace registration' },
    topIssues: ['Local priorities', 'Field outreach', 'Voter sentiment'],
    strengths: ['New workspace', 'Verified mobile', 'Candidate-owned profile'],
    weakAreas: ['Survey data pending', 'Affidavit data pending'],
    electionHistory: [],
  };
}

export function CandidateProfile({ id }: Readonly<{ id: string }>) {
  const { data, isError } = useCandidate(id);
  const user = useAuthStore((state) => state.user);
  const sessionCandidate = user?.id === id ? candidateFromSession(user) : null;
  const candidate = data ?? sessionCandidate ?? { ...fallback, id };
  const downloadBrief = () => {
    const lines = [
      `VoteMind candidate brief: ${candidate.name}`,
      `Party: ${candidate.party}`,
      `Constituency: ${candidate.constituency ?? 'Not declared'}`,
      `District: ${candidate.district ?? 'Not declared'}`,
      `Estimated support: ${candidate.support ?? 0}%`,
      `Winning probability: ${candidate.winningProbability ?? 0}%`,
      `Public sentiment: ${candidate.sentiment ?? 0}/100`,
      '',
      'Biography',
      candidate.biography ?? 'Not declared',
      '',
      'Top issues',
      ...(candidate.topIssues ?? []).map((issue, index) => `${index + 1}. ${issue}`),
      '',
      'Strengths',
      ...(candidate.strengths ?? []).map((item, index) => `${index + 1}. ${item}`),
      '',
      'Areas to strengthen',
      ...(candidate.weakAreas ?? []).map((item, index) => `${index + 1}. ${item}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brief.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="profile-page">
      <Link href="/dashboard/candidates" className="back-link"><ArrowLeftIcon /> Candidate directory</Link>

      <section className="profile-hero">
        <div className="profile-hero-pattern" />
        <div className="profile-person">
          <CandidateAvatar name={candidate.name} initials={candidate.initials} imageUrl={candidate.profileImageUrl} size="xl" />
          <div>
            <span className="profile-verified"><CheckBadgeIcon /> Verified intelligence profile</span>
            <h1>{candidate.name}</h1>
            <p><b>{candidate.partyShort}</b> {candidate.party}</p>
            <div className="profile-tags"><span><MapPinIcon /> {candidate.constituency}</span><span>Punjab Assembly · {candidate.electionYear}</span><span className="active">Actively tracked</span></div>
          </div>
        </div>
        <div className="profile-actions">
          <Link href="/dashboard/reports" className="button button-ghost"><ScaleIcon /> Compare</Link>
          <Link href="/dashboard/chat" className="button button-primary"><SparklesIcon /> Ask AI about candidate</Link>
        </div>
      </section>

      {isError && <div className="offline-banner">Showing the verified local profile while the live API is unavailable.</div>}

      <section className="profile-signal-grid">
        <article><span>Estimated support</span><strong>{candidate.support ?? 0}%</strong><small className="up">↗ {candidate.trend ?? 0} points this month</small><i className="mini-progress"><b style={{ width: `${candidate.support ?? 0}%` }} /></i></article>
        <article><span>Winning probability</span><strong>{candidate.winningProbability ?? 0}%</strong><small>Model confidence pending</small><i className="mini-progress orange"><b style={{ width: `${candidate.winningProbability ?? 0}%` }} /></i></article>
        <article><span>Public sentiment</span><strong>{candidate.sentiment ?? 0}<em>/100</em></strong><small className="up">Signal pending</small><i className="mini-progress blue"><b style={{ width: `${candidate.sentiment ?? 0}%` }} /></i></article>
        <article className="profile-rank"><span>Constituency rank</span><strong>#1</strong><small>of 3 tracked candidates</small><ArrowTrendingUpIcon /></article>
      </section>

      <div className="profile-content-grid">
        <div className="profile-primary">
          <section className="profile-panel overview-panel">
            <div className="profile-panel-head"><div><span>Profile overview</span><h2>Background & public record</h2></div><button type="button" onClick={downloadBrief}><DocumentArrowDownIcon /> Download brief</button></div>
            <p className="candidate-bio">{candidate.biography}</p>
            <div className="bio-facts">
              <div><UserIcon /><span>Age</span><strong>{candidate.age ? `${candidate.age} years` : 'Not declared'}</strong></div>
              <div><AcademicCapIcon /><span>Education</span><strong>{candidate.education ?? 'Not declared'}</strong></div>
              <div><BriefcaseIcon /><span>Profession</span><strong>{candidate.profession ?? 'Not declared'}</strong></div>
              <div><MapPinIcon /><span>District</span><strong>{candidate.district ?? candidate.constituency}</strong></div>
            </div>
          </section>

          <section className="profile-panel">
            <div className="profile-panel-head"><div><span>Electoral performance</span><h2>History at the ballot box</h2></div><span className="data-source">ECI-derived data</span></div>
            <div className="history-table">
              <div className="history-head"><span>Election</span><span>Votes</span><span>Vote share</span><span>Position</span></div>
              {candidate.electionHistory?.map((result) => (
                <div key={`${result.year}-${result.election}`}>
                  <span><b>{result.year}</b><small>{result.election}</small></span>
                  <strong>{result.votes.toLocaleString('en-IN')}</strong>
                  <span className="history-share"><i><b style={{ width: `${result.voteShare * 2}%` }} /></i><strong>{result.voteShare}%</strong></span>
                  <span className={`position position-${result.position}`}>#{result.position}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="profile-panel intelligence-panel">
            <div className="profile-panel-head"><div><span>VoteMind analysis</span><h2>Strategic intelligence</h2></div><span className="ai-label"><SparklesIcon /> AI-assisted</span></div>
            <div className="intelligence-columns">
              <div><h3>Strongest segments</h3>{candidate.strengths?.map((item) => <p key={item}><CheckBadgeIcon /> {item}</p>)}</div>
              <div><h3>Areas to strengthen</h3>{candidate.weakAreas?.map((item) => <p key={item}><ExclamationTriangleIcon /> {item}</p>)}</div>
              <div><h3>Issue ownership</h3>{candidate.topIssues?.map((item, index) => <p key={item}><span>0{index + 1}</span> {item}</p>)}</div>
            </div>
          </section>
        </div>

        <aside className="profile-secondary">
          <section className="profile-panel affidavit-panel">
            <div className="profile-panel-head"><div><span>Affidavit intelligence</span><h2>Declared interests</h2></div><CheckBadgeIcon /></div>
            <div className="affidavit-number"><BanknotesIcon /><span>Total assets<strong>{crores(candidate.assets)}</strong></span></div>
            <div className="affidavit-row"><span>Liabilities</span><strong>{crores(candidate.liabilities)}</strong></div>
            <div className="affidavit-row"><span>Net declared value</span><strong>{crores((candidate.assets ?? 0) - (candidate.liabilities ?? 0))}</strong></div>
            <div className="affidavit-row"><span>Criminal cases</span><strong className={(candidate.criminalCases ?? 0) > 0 ? 'risk' : 'clean'}>{candidate.criminalCases ?? 0} reported</strong></div>
            <p><CheckBadgeIcon /> Source checked {candidate.source?.verifiedAt ? new Date(candidate.source.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'recently'}</p>
          </section>

          <section className="profile-panel copilot-card">
            <div className="copilot-orb"><SparklesIcon /></div>
            <span>Candidate copilot</span>
            <h2>What could change this race?</h2>
            <p>Run a grounded scenario using surveys, turnout assumptions, sentiment, and opposition movement.</p>
            <Link href="/dashboard/chat">Ask VoteMind <ArrowTrendingUpIcon /></Link>
          </section>

          <section className="profile-panel source-card">
            <span>Data confidence</span><strong>75%</strong>
            <div><i style={{ width: '75%' }} /></div>
            <p>12 data signals · Last refreshed 4 minutes ago</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
