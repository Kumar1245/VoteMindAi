'use client';

import { ArrowUpIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import { useCopilotAsk, useCopilotStatus, useDashboardOverview } from '@/hooks/useApi';
import type { CopilotAnswer } from '@/types';

const starterQuestions = [
  'What should I focus on this week?',
  'Why is my winning probability moving?',
  'Which voter issue needs attention first?',
  'Give me a field plan for my constituency.',
];

export default function ChatPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Array<{ question: string; answer: CopilotAnswer }>>([]);
  const askMutation = useCopilotAsk();
  const { data: copilotStatus } = useCopilotStatus();
  const { data: overview } = useDashboardOverview();
  const copilotConfigured = copilotStatus?.configured ?? false;

  const ask = async (nextQuestion = question) => {
    const trimmed = nextQuestion.trim();
    if (!trimmed || !copilotConfigured) return;
    setQuestion('');
    const answer = await askMutation.mutateAsync(trimmed);
    setMessages((items) => [{ question: trimmed, answer }, ...items]);
  };

  return (
    <div className="copilot-workspace">
      <section className="copilot-heading">
        <div>
          <span className="eyebrow"><i /> VoteMind copilot</span>
          <h1>Ask your campaign.</h1>
          <p>{overview ? `${overview.location.constituency} · ${overview.location.state}` : 'Grounded answers from your candidate workspace.'}</p>
        </div>
        <div className="copilot-status">
          <SparklesIcon /> {copilotConfigured ? `Groq connected · ${copilotStatus?.model}` : 'Groq not configured'}
        </div>
      </section>

      <section className="copilot-ask-panel">
        <form onSubmit={(event) => { event.preventDefault(); void ask(); }}>
          <textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about prediction, local issues, weak areas, field plan, or next best action..." />
          <button type="submit" disabled={askMutation.isPending || !question.trim() || !copilotConfigured} aria-label="Ask VoteMind"><ArrowUpIcon /></button>
        </form>
        <div className="copilot-starters">
          {starterQuestions.map((item) => (
            <button key={item} type="button" onClick={() => void ask(item)} disabled={askMutation.isPending || !copilotConfigured}>{item}</button>
          ))}
        </div>
      </section>

      {copilotStatus && !copilotConfigured && <div className="offline-banner">{copilotStatus.message}</div>}
      {askMutation.isError && <div className="offline-banner">AI Copilot could not answer. Check Groq key, model access, quota, and backend logs.</div>}
      {askMutation.isPending && <div className="candidate-loading">Asking Groq for a grounded campaign answer...</div>}

      <section className="copilot-thread">
        {messages.length === 0 && (
          <article className="copilot-empty">
            <SparklesIcon />
            <h2>Ask for a recommendation, not just a number.</h2>
            <p>Copilot uses the candidate profile, state, constituency, local issues, prediction factors, confidence, and support trend already in your workspace.</p>
          </article>
        )}
        {messages.map(({ question: asked, answer }) => (
          <article key={`${answer.generatedAt}-${asked}`} className="copilot-answer-card">
            <span>Question</span>
            <h2>{asked}</h2>
            <p>{answer.answer}</p>
            <div className="copilot-answer-grid">
              <div>
                <strong>Recommended actions</strong>
                {answer.actions.map((item) => <p key={item}>{item}</p>)}
              </div>
              <div>
                <strong>Caveats</strong>
                {answer.caveats.map((item) => <p key={item}>{item}</p>)}
              </div>
            </div>
            <small>{answer.provider.toUpperCase()} · {answer.model}</small>
          </article>
        ))}
      </section>
    </div>
  );
}
