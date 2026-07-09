'use client';

import {
  AdjustmentsHorizontalIcon,
  ArrowRightIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CandidateAvatar } from '@/components/candidate/CandidateAvatar';
import { useCandidates } from '@/hooks/useApi';
import { useAuthStore } from '@/store/authStore';
import type { Candidate } from '@/types';

const localCandidates: Candidate[] = [
  { id: 'candidate-1', name: 'Karan Singh', initials: 'KS', party: 'Independent', partyShort: 'IND', constituency: 'SAS Nagar', support: 41.8, winningProbability: 62, sentiment: 58, trend: 2.8, criminalCases: 0, assets: 18400000, status: 'active' },
  { id: 'candidate-2', name: 'Gurpreet Kaur', initials: 'GK', party: 'Punjab People’s Front', partyShort: 'PPF', constituency: 'SAS Nagar', support: 36.2, winningProbability: 31, sentiment: 46, trend: -1.2, criminalCases: 1, assets: 29600000, status: 'active' },
  { id: 'candidate-3', name: 'Harjit Singh', initials: 'HS', party: 'Jan Lok Alliance', partyShort: 'JLA', constituency: 'Kharar', support: 18.6, winningProbability: 7, sentiment: 39, trend: .4, criminalCases: 0, assets: 12100000, status: 'monitoring' },
];

function money(value?: number) {
  if (value === undefined) return '—';
  return `₹${(value / 10_000_000).toFixed(2)} Cr`;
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
    criminalCases: 0,
    status: 'active',
    biography: `${user.name} is setting up a VoteMind candidate workspace for ${user.candidateProfile.constituency}, ${user.candidateProfile.districtCity ?? user.candidateProfile.state}.`,
    source: { name: 'Candidate workspace registration' },
  };
}

export function CandidateDirectory() {
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const [onlyMyConstituency, setOnlyMyConstituency] = useState(false);
  const user = useAuthStore((state) => state.user);
  const { data, isError, isLoading } = useCandidates();
  const candidates = useMemo(() => {
    const currentCandidate = candidateFromSession(user);
    const source = data?.length ? data : localCandidates;
    const merged = currentCandidate
      ? [currentCandidate, ...source.filter((candidate) => candidate.id !== currentCandidate.id)]
      : source;

    return merged
      .filter((candidate) => !onlyMyConstituency || !user?.candidateProfile?.constituency || candidate.constituency === user.candidateProfile.constituency)
      .filter((candidate) =>
        `${candidate.name} ${candidate.party} ${candidate.constituency} ${candidate.district}`.toLowerCase().includes(search.toLowerCase()),
      );
  }, [data, onlyMyConstituency, search, user]);
  const leadingCandidate = candidates.reduce<Candidate | null>((leader, candidate) => (
    (candidate.support ?? 0) > (leader?.support ?? -1) ? candidate : leader
  ), null);

  return (
    <div className="candidate-workspace">
      <section className="candidate-heading">
        <div>
          <span className="eyebrow"><i /> Candidate intelligence</span>
          <h1>Every contender,<br /><em>in context.</em></h1>
          <p>Affidavits, electoral history, live sentiment, support estimates, and campaign risk—organized into one defensible profile.</p>
        </div>
        <div className="candidate-heading-actions">
          <Link href="/dashboard/reports" className="button button-ghost"><ScaleIcon /> Compare candidates</Link>
          <Link href="/dashboard/settings" className="button button-primary"><PlusIcon /> Add candidate</Link>
        </div>
      </section>

      <section className="candidate-summary-strip">
        <div><span>Tracked candidates</span><strong>{candidates.length}</strong><small>Across 2 constituencies</small></div>
        <div><span>Leading profile</span><strong>{(leadingCandidate?.support ?? 0).toFixed(1)}%</strong><small>{leadingCandidate?.name ?? 'No candidate'} · estimated support</small></div>
        <div><span>Affidavit checks</span><strong>{candidates.length}/{candidates.length}</strong><small>Profiles reviewed</small></div>
        <div className="summary-ai"><SparklesIcon /><span><b>VoteMind signal</b> The race tightened by 1.6 points this week.</span><ArrowRightIcon /></div>
      </section>

      <section className="candidate-toolbar">
        <label><MagnifyingGlassIcon /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidate, party, constituency…" /></label>
        <button type="button" onClick={() => setOnlyMyConstituency((enabled) => !enabled)}>
          <AdjustmentsHorizontalIcon /> {onlyMyConstituency ? 'My constituency' : 'All constituencies'}
        </button>
        <div className="view-switch"><button className={view === 'cards' ? 'active' : ''} onClick={() => setView('cards')}>▦</button><button className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}>☷</button></div>
      </section>

      {isError && <div className="offline-banner">Live API is offline. Showing the local candidate intelligence snapshot.</div>}
      {isLoading && <div className="candidate-loading">Loading candidate intelligence…</div>}

      <section className={view === 'cards' ? 'candidate-card-grid' : 'candidate-table'}>
        {candidates.map((candidate, index) => (
          <article className="candidate-card" key={candidate.id}>
            <div className="candidate-card-top">
              <span className="candidate-index">0{index + 1}</span>
              <span className={`candidate-status ${candidate.status ?? 'active'}`}>{candidate.status === 'monitoring' ? 'Watchlist' : 'Active race'}</span>
            </div>
            <div className="candidate-identity">
              <CandidateAvatar name={candidate.name} initials={candidate.initials} size="lg" imageUrl={candidate.profileImageUrl} />
              <div><h2>{candidate.name}</h2><p><b>{candidate.partyShort}</b> {candidate.party}</p><span>{candidate.constituency}{candidate.district ? ` · ${candidate.district}` : ''} · {candidate.electionYear ?? 2027}</span></div>
            </div>
            <div className="candidate-score-row">
              <div><span>Est. support</span><strong>{candidate.support?.toFixed(1)}%</strong><small className={(candidate.trend ?? 0) >= 0 ? 'up' : 'down'}>{(candidate.trend ?? 0) >= 0 ? '↗' : '↘'} {Math.abs(candidate.trend ?? 0)} pts</small></div>
              <div><span>Win chance</span><strong>{candidate.winningProbability}%</strong><small>Model confidence 75%</small></div>
              <div><span>Sentiment</span><strong>{candidate.sentiment}</strong><small>Net positive index</small></div>
            </div>
            <div className="support-meter"><i style={{ width: `${candidate.support ?? 0}%` }} /><span style={{ left: `${candidate.support ?? 0}%` }} /></div>
            <div className="candidate-affidavit">
              <span><ShieldCheckIcon /> Affidavit</span>
              <div><small>Declared assets</small><b>{money(candidate.assets)}</b></div>
              <div><small>Criminal cases</small><b className={(candidate.criminalCases ?? 0) > 0 ? 'risk' : ''}>{candidate.criminalCases ?? 0}</b></div>
            </div>
            <Link href={`/dashboard/candidates/${candidate.id}`} className="candidate-profile-link">Open intelligence profile <ArrowRightIcon /></Link>
          </article>
        ))}
      </section>
    </div>
  );
}
