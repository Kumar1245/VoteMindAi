'use client';

import {
  ArrowRightIcon,
  BoltIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import axios from 'axios';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { useDashboardOverview } from '@/hooks/useApi';
import { useAuthStore } from '@/store/authStore';
import type { DashboardOverview } from '@/types';

export default function OverviewPage() {
  const { data, error, isError, isLoading } = useDashboardOverview();
  const user = useAuthStore((state) => state.user);
  const firstName = user?.name.split(/\s+/)[0] ?? 'Candidate';
  const apiError = axios.isAxiosError(error)
    ? error.response?.data?.error?.message ?? error.message
    : 'Live overview API is unavailable.';

  if (isLoading) {
    return (
      <div className="overview-page">
        <section className="page-heading">
          <div>
            <span className="eyebrow"><i /> Live command center</span>
            <h1>Good morning, {firstName}.</h1>
            <p>Loading live campaign intelligence...</p>
          </div>
        </section>
        <div className="candidate-loading">Loading live overview from the API...</div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="overview-page">
        <section className="page-heading">
          <div>
            <span className="eyebrow"><i /> Live command center</span>
            <h1>Good morning, {firstName}.</h1>
            <p>Live overview data could not be loaded.</p>
          </div>
        </section>
        <div className="offline-banner">Live overview API unavailable: {apiError}</div>
      </div>
    );
  }

  const overview = data;
  const areaLabel = [overview.location.constituency, overview.location.districtCity, overview.location.state].filter(Boolean).join(' · ');

  return (
    <div className="overview-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow"><i /> Live command center</span>
          <h1>Good morning, {firstName}.</h1>
          <p>Here is what changed across {areaLabel} in the last 24 hours.</p>
        </div>
        <div className="freshness"><span /> Intelligence refreshed 4 min ago</div>
      </section>

      <section className="metric-grid">
        <MetricCard label="Candidate score" value={`${overview.candidateScore}/100`} change={`${overview.confidence}% confidence`} icon={BoltIcon} />
        <MetricCard label="Estimated support" value={`${overview.supportPercentage}%`} change={`${overview.location.state} baseline`} icon={ChartBarIcon} accent="blue" />
        <MetricCard label="Active volunteers" value={overview.volunteerCount.toLocaleString('en-IN')} change="184 this week" icon={UserGroupIcon} accent="orange" />
        <MetricCard label="Campaign progress" value={`${overview.campaignProgress}%`} change="On track" icon={CheckCircleIcon} accent="purple" />
      </section>

      <section className="intelligence-grid">
        <article className="panel support-panel">
          <div className="panel-head">
            <div><span>Support trend</span><h2>{overview.location.constituency} momentum</h2></div>
            <select aria-label="Support trend period" defaultValue="6m"><option value="6m">Last 6 months</option></select>
          </div>
          <div className="chart-wrap">
            <div className="chart-y"><span>50%</span><span>40%</span><span>30%</span><span>20%</span></div>
            <div className="line-chart">
              <svg viewBox="0 0 600 220" role="img" aria-label={`Support trend for ${overview.location.constituency}`}>
                <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1e6647" stopOpacity=".25" /><stop offset="100%" stopColor="#1e6647" stopOpacity="0" /></linearGradient></defs>
                <path className="area" d="M10 170 C70 155,95 145,125 146 S205 165,245 134 S330 110,365 104 S450 92,485 70 S550 55,590 42 L590 215 L10 215 Z" />
                <path className="line" d="M10 170 C70 155,95 145,125 146 S205 165,245 134 S330 110,365 104 S450 92,485 70 S550 55,590 42" />
                <circle cx="590" cy="42" r="6" />
              </svg>
              <div className="chart-labels">{overview.supportTrend.map((item) => <span key={item.label}>{item.label}</span>)}</div>
            </div>
          </div>
        </article>

        <article className="panel win-panel">
          <div className="panel-head"><div><span>Election outlook</span><h2>Winning probability</h2></div><span className="confidence">{overview.confidence}% confidence</span></div>
          <div className="probability-ring" style={{ '--score': `${overview.winningProbability * 3.6}deg` } as CSSProperties}>
            <div><strong>{overview.winningProbability}%</strong><span>likely to win</span></div>
          </div>
          <p>Based on available signals for {areaLabel}: surveys, historical context, local issues, field activity, and news pulse.</p>
          <div className="prediction-factors">
            {overview.predictionFactors.map((factor) => (
              <div key={factor.label}>
                <span>{factor.label}</span>
                <i><b className={factor.direction} style={{ width: `${factor.value}%` }} /></i>
                <strong>{factor.value}</strong>
              </div>
            ))}
          </div>
          {overview.aiPrediction && (
            <div className="ai-prediction-note">
              <strong>Groq insight</strong>
              <p>{overview.aiPrediction.summary}</p>
              <ul>
                {overview.aiPrediction.recommendations.slice(0, 2).map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          )}
          <Link href="/dashboard/reports" className="text-link">View prediction model <ArrowRightIcon /></Link>
        </article>
      </section>

      <section className="lower-grid">
        <article className="panel issues-panel">
          <div className="panel-head"><div><span>Issue intelligence</span><h2>What voters are talking about</h2></div><Link href="/dashboard/districts" className="text-link">View heatmap <ArrowRightIcon /></Link></div>
          <div className="issue-list">
            {overview.topIssues.map((issue, index) => (
              <div key={issue.name}>
                <span className="issue-rank">0{index + 1}</span>
                <div><strong>{issue.name}</strong><small>{issue.mentions.toLocaleString('en-IN')} mentions</small></div>
                <span className="issue-bar"><i style={{ width: `${88 - index * 14}%` }} /></span>
                <b className={issue.trend}>{issue.trend === 'up' ? '↗ Rising' : issue.trend === 'down' ? '↘ Falling' : '— Stable'}</b>
              </div>
            ))}
          </div>
        </article>

        <article className="panel activity-panel">
          <div className="panel-head"><div><span>Field activity</span><h2>Latest signals</h2></div><ClipboardDocumentListIcon /></div>
          <div className="activity-list">
            {overview.recentActivity.map((item) => (
              <div key={item.id}><span className="activity-dot" /><div><strong>{item.title}</strong><small>{item.detail}</small></div><time>{item.time}</time></div>
            ))}
          </div>
          <Link href="/dashboard/campaigns" className="activity-action">Open activity center <ArrowRightIcon /></Link>
        </article>
      </section>
    </div>
  );
}
