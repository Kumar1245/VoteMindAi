import OpenAI from 'openai';
import { z } from 'zod';
import { env } from '../../config/env.js';

export interface PredictionContext {
  candidateName: string;
  party: string;
  state: string;
  constituency: string;
  districtCity?: string;
  supportPercentage: number;
  winningProbability: number;
  confidence: number;
  candidateScore: number;
  topIssues: Array<{ name: string; mentions: number; trend: 'up' | 'down' | 'stable' }>;
  predictionFactors: Array<{ label: string; value: number; direction: 'positive' | 'negative' | 'neutral' }>;
}

export interface AiPredictionInsight {
  provider: 'groq';
  model: string;
  summary: string;
  recommendations: string[];
  caveats: string[];
  supportAdjustment: number;
  winningProbabilityAdjustment: number;
  confidenceAdjustment: number;
  generatedAt: string;
}

export interface CopilotContext {
  candidateName: string;
  party: string;
  state: string;
  constituency: string;
  districtCity?: string;
  trackedCandidates: Array<{
    name: string;
    party: string;
    constituency?: string;
    district?: string;
    state?: string;
    status?: string;
    education?: string;
    profession?: string;
    criminalCases?: number;
    assets?: number;
    liabilities?: number;
    biography?: string;
  }>;
  recentNews: Array<{
    title: string;
    sourceName: string;
    sentiment?: 'positive' | 'neutral' | 'negative';
    publishedAt?: string;
    summary?: string;
  }>;
  overview: {
    supportPercentage: number;
    winningProbability: number;
    confidence: number;
    candidateScore: number;
    topIssues: Array<{ name: string; mentions: number; trend: 'up' | 'down' | 'stable' }>;
    predictionFactors: Array<{ label: string; value: number; direction: 'positive' | 'negative' | 'neutral' }>;
  };
}

export interface CopilotAnswer {
  provider: 'groq';
  model: string;
  answer: string;
  actions: string[];
  caveats: string[];
  generatedAt: string;
}

const groqResponseSchema = z.object({
  summary: z.string().trim().min(20).max(360),
  recommendations: z.array(z.string().trim().min(8).max(180)).min(1).max(4),
  caveats: z.array(z.string().trim().min(8).max(180)).min(1).max(4),
  supportAdjustment: z.number().min(-5).max(5),
  winningProbabilityAdjustment: z.number().min(-8).max(8),
  confidenceAdjustment: z.number().min(-5).max(5),
});

const copilotResponseSchema = z.object({
  answer: z.string().trim().min(40).max(900),
  actions: z.array(z.string().trim().min(8).max(180)).min(1).max(5),
  caveats: z.array(z.string().trim().min(8).max(180)).min(1).max(4),
});

let client: OpenAI | null = null;

export function getGroqConfigStatus() {
  return {
    configured: Boolean(env.GROQ_API_KEY),
    baseUrl: env.GROQ_BASE_URL,
    model: env.GROQ_MODEL,
  };
}

function getClient(): OpenAI {
  if (!env.GROQ_API_KEY) {
    throw new Error('[groq] GROQ_API_KEY is not configured. Set it in your environment variables.');
  }
  if (!client) {
    client = new OpenAI({ 
      apiKey: env.GROQ_API_KEY, 
      baseURL: env.GROQ_BASE_URL 
    });
  }
  return client;
}

export class GroqPredictionService {
  async explainPrediction(context: PredictionContext): Promise<AiPredictionInsight | null> {
    try {
      const groq = getClient();

      const completion = await groq.chat.completions.create({
        model: env.GROQ_MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are an Indian election intelligence analyst for VoteMind.',
              'Use only the supplied JSON context.',
              'Do not invent polling, caste, demographic, news, booth, or turnout facts.',
              'Return strict JSON only.',
              'Adjustments must be conservative and stay inside the requested numeric bounds.',
            ].join(' '),
          },
          {
            role: 'user',
            content: JSON.stringify({
              task: 'Explain and lightly refine this candidate election prediction.',
              allowedOutput: {
                summary: 'A useful 2 sentence election outlook, 20-360 characters',
                recommendations: '1-4 specific campaign actions tied to the supplied issues and factors',
                caveats: '1-4 uncertainty caveats tied to missing or weak evidence',
                supportAdjustment: 'number from -5 to 5',
                winningProbabilityAdjustment: 'number from -8 to 8',
                confidenceAdjustment: 'number from -5 to 5',
              },
              context,
            }),
          },
        ],
      });

      const rawContent = completion.choices[0]?.message.content;
      if (!rawContent) {
        console.warn('[groq] No response content from Groq API');
        return null;
      }

      let parsedJson;
      try {
        parsedJson = JSON.parse(rawContent);
      } catch (parseError) {
        console.warn('[groq] Invalid JSON response from API:', rawContent.slice(0, 200));
        return null;
      }

      const parsed = groqResponseSchema.safeParse(parsedJson);
      if (!parsed.success) {
        console.warn('[groq] Response validation failed:', parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; '));
        return null;
      }

      return {
        provider: 'groq',
        model: env.GROQ_MODEL,
        ...parsed.data,
        generatedAt: new Date().toISOString(),
      };
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.warn('[groq] prediction refinement error:', errorMsg);
      return null;
    }
  }

  async answerCopilotQuestion(question: string, context: CopilotContext): Promise<CopilotAnswer | null> {
    try {
      const groq = getClient();

      const completion = await groq.chat.completions.create({
        model: env.GROQ_MODEL,
        temperature: 0.25,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are VoteMind Copilot, an Indian election campaign intelligence assistant.',
              'Use only the supplied workspace context.',
              'Answer the exact user question first. Do not reuse a generic weekly focus answer when the user asks about candidates, sentiment, news, or comparisons.',
              'When the user asks about a candidate, compare, rank, or mention contenders, use trackedCandidates by name, party, area, public record, and available profile fields.',
              'When the user asks about sentiment, media, issues, or news, use recentNews and overview sentiment signals.',
              'Do not invent polling, caste, booth, demographic, survey, or news facts.',
              'If the user asks for facts not present, say what data is missing and give a practical next step.',
              'Return strict JSON only.',
            ].join(' '),
          },
          {
            role: 'user',
            content: JSON.stringify({
              question,
              instruction: 'Produce a fresh answer tailored to this specific question and the supplied candidate/news context.',
              output: {
                answer: 'Direct answer in 1-3 short paragraphs',
                actions: '1-5 concrete campaign actions',
                caveats: '1-4 evidence limitations',
              },
              context,
            }),
          },
        ],
      });

      const rawContent = completion.choices[0]?.message.content;
      if (!rawContent) {
        console.warn('[groq] No response content from Groq API for copilot question');
        return null;
      }

      let parsedJson;
      try {
        parsedJson = JSON.parse(rawContent);
      } catch (parseError) {
        console.warn('[groq] Invalid JSON response from copilot API:', rawContent.slice(0, 200));
        return null;
      }

      const parsed = copilotResponseSchema.safeParse(parsedJson);
      if (!parsed.success) {
        console.warn('[groq] Copilot response validation failed:', parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; '));
        return null;
      }

      return {
        provider: 'groq',
        model: env.GROQ_MODEL,
        ...parsed.data,
        generatedAt: new Date().toISOString(),
      };
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.warn('[groq] copilot error:', errorMsg);
      return null;
    }
  }
}
