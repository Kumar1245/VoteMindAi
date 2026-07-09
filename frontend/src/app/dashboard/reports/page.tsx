'use client';

import {
  ArrowPathIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import type { CSSProperties } from 'react';
import { useDashboardOverview } from '@/hooks/useApi';

export default function ReportsPage() {
  const { data, isError, isFetching, refetch } = useDashboardOverview();

  return (
    <div className="prediction-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow"><i /> Live prediction lab</span>
          <h1>AI election outlook.</h1>
          <p>{data ? `${data.location.constituency} · ${data.location.districtCity ? `${data.location.districtCity} · ` : ''}${data.location.state}` : 'Loading live constituency intelligence...'}</p>
        </div>
        <button type="button" className="button button-primary" onClick={() => void refetch()} disabled={isFetching}>
          <ArrowPathIcon /> {isFetching ? 'Refreshing' : 'Refresh now'}
        </button>
      </section>

      {isError && <div className="offline-banner">Live prediction API is unavailable. Check backend, login token, and Groq configuration.</div>}

      {data && (
        <>
          <section className="prediction-live-grid">
            <article className="prediction-hero-panel">
              <span><SparklesIcon /> {data.aiPrediction ? 'Groq AI refined' : 'Baseline model'}</span>
              <div className="probability-ring large" style={{ '--score': `${data.winningProbability * 3.6}deg` } as CSSProperties}>
                <div><strong>{data.winningProbability}%</strong><span>win probability</span></div>
              </div>
              <p>{data.aiPrediction?.summary ?? 'Prediction is calculated from current workspace signals. Add surveys, news, booth history, and field data for stronger confidence.'}</p>
              <small>Confidence {data.confidence}% · Support {data.supportPercentage}% · Candidate score {data.candidateScore}/100</small>
            </article>

            <article className="prediction-driver-panel">
              <div className="panel-head"><div><span>Prediction drivers</span><h2>Why the number moved</h2></div><ChartBarIcon /></div>
              <div className="prediction-factor-list">
                {data.predictionFactors.map((factor) => (
                  <div key={factor.label}>
                    <span>{factor.label}</span>
                    <i><b className={factor.direction} style={{ width: `${factor.value}%` }} /></i>
                    <strong>{factor.value}</strong>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="prediction-detail-grid">
            <article className="panel">
              <div className="panel-head"><div><span>AI recommendations</span><h2>Next best actions</h2></div><CheckCircleIcon /></div>
              <div className="prediction-list">
                {(data.aiPrediction?.recommendations ?? [
                  'Connect live surveys to improve the prediction model.',
                  'Add constituency issue tracking for stronger local recommendations.',
                  'Record field activity daily so momentum can be recalculated.',
                ]).map((item) => <p key={item}>{item}</p>)}
              </div>
            </article>

            <article className="panel">
              <div className="panel-head"><div><span>Uncertainty</span><h2>Caveats and missing data</h2></div><ExclamationTriangleIcon /></div>
              <div className="prediction-list caveats">
                {(data.aiPrediction?.caveats ?? [
                  'Prediction is not final election truth; it is a current workspace estimate.',
                  'Survey, turnout, booth, demographic, and verified news feeds improve reliability.',
                ]).map((item) => <p key={item}>{item}</p>)}
              </div>
            </article>
          </section>

          <section className="panel">
            <div className="panel-head"><div><span>Live issue signals</span><h2>What voters are discussing</h2></div></div>
            <div className="issue-list">
              {data.topIssues.map((issue, index) => (
                <div key={issue.name}>
                  <span className="issue-rank">0{index + 1}</span>
                  <div><strong>{issue.name}</strong><small>{issue.mentions.toLocaleString('en-IN')} mentions</small></div>
                  <span className="issue-bar"><i style={{ width: `${88 - index * 14}%` }} /></span>
                  <b className={issue.trend}>{issue.trend === 'up' ? 'Rising' : issue.trend === 'down' ? 'Falling' : 'Stable'}</b>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
