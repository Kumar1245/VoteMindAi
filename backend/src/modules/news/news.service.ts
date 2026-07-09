import axios from 'axios';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { NewsArticleModel } from './news.model.js';

// NewsData.io response schema
const newsDataArticleSchema = z.object({
  title: z.string().nullish(),
  link: z.string().url().nullish(),
  source_id: z.string().nullish(),
  source_name: z.string().nullish(),
  source_priority: z.number().optional(),
  source_url: z.string().url().nullish(),
  image_url: z.string().url().nullish(),
  category: z.array(z.string()).nullish(),
  language: z.string().default('en'),
  country: z.array(z.string()).nullish(),
  pubDate: z.string().nullish(),
  content: z.string().nullish(),
  description: z.string().nullish(),
  video_url: z.string().url().nullish(),
});

const newsDataResponseSchema = z.object({
  status: z.string(),
  results: z.array(newsDataArticleSchema).optional(),
  nextPage: z.string().optional(),
});

interface LocalNewsQuery {
  state?: string;
  district?: string;
  keywords?: string[];
  language?: string;
  limit?: number;
}

interface SentimentResult {
  label: 'positive' | 'neutral' | 'negative';
  score: number;
  confidence: number;
  modelVersion: string;
}

export class NewsService {
  private readonly apiKey: string | undefined;
  private readonly baseUrl: string;

  constructor() {
    this.apiKey = env.NEWSDATA_API_KEY;
    this.baseUrl = env.NEWSDATA_BASE_URL;
  }

  /**
   * Fetch local news from NewsData.io API
   */
  async fetchLocalNews(query: LocalNewsQuery): Promise<any[]> {
    if (!this.apiKey) {
      console.warn('[news] NEWSDATA_API_KEY not configured, returning mock data');
      return this.getMockNews(query);
    }

    try {
      const keywords = [
        ...(query.keywords || []),
        ...(query.state ? [query.state, `${query.state} elections`, `${query.state} news`] : []),
        ...(query.district ? [query.district, `${query.district} district`] : []),
      ].slice(0, 5);

      const params = new URLSearchParams({
        apikey: this.apiKey,
        q: keywords.join(' OR '),
        language: query.language || 'en',
        country: 'in',
        image: '1',
        size: String(query.limit || 50),
      });

      const response = await axios.get(`${this.baseUrl}/latest?${params.toString()}`, {
        timeout: 10000,
      });

      const parsed = newsDataResponseSchema.safeParse(response.data);
      if (!parsed.success) {
        console.warn('[news] Invalid NewsData.io response format');
        return this.getMockNews(query);
      }

      if (parsed.data.status !== 'success' || !parsed.data.results) {
        console.warn('[news] NewsData.io returned no results');
        return this.getMockNews(query);
      }

      return parsed.data.results
        .filter((article) => article.title && article.link)
        .map((article) => {
          const summary = (article.description || article.content || '').slice(0, 240) || undefined;

          return {
            title: article.title!,
            url: article.link!,
            summary,
            sourceName: article.source_name || article.source_id || 'Unknown',
            author: undefined,
            language: article.language,
            publishedAt: article.pubDate ? new Date(article.pubDate) : new Date(),
            categories: [
              ...(article.category || []),
              ...(query.state ? [query.state] : []),
              ...(query.district ? [query.district] : []),
            ],
            imageUrl: article.image_url,
            ingestionProvider: 'newsdata.io',
            sentiment: this.analyzeSentiment(`${article.title} ${summary ?? ''}`),
          };
        });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn('[news] Failed to fetch from NewsData.io:', msg);
      return this.getMockNews(query);
    }
  }

  /**
   * Ingest and store news articles in MongoDB
   */
  async ingestLocalNews(query: LocalNewsQuery) {
    try {
      const articles = await this.fetchLocalNews(query);

      for (const article of articles) {
        const hash = this.hashUrl(article.url);

        // Check if article already exists
        const existing = await NewsArticleModel.findOne({ canonicalUrlHash: hash });
        if (existing) continue;

        // Store article
        await NewsArticleModel.create({
          canonicalUrlHash: hash,
          ...article,
          sentiment: article.sentiment ?? this.analyzeSentiment(`${article.title} ${article.summary ?? ''}`),
          ingestionProvider: 'newsdata.io',
          analyzedAt: new Date(),
        });
      }

      console.log(`[news] Ingested ${articles.length} articles for ${query.state || 'India'}`);
      return { count: articles.length, success: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[news] Ingestion failed:', msg);
      return { count: 0, success: false, error: msg };
    }
  }

  /**
   * Get local news with sentiment and geography filters
   */
  async getLocalNewsInsights(state?: string, district?: string) {
    try {
      const filter: any = {};

      if (state) {
        // This would be enhanced with actual geography data
        filter.categories = { $regex: state, $options: 'i' };
      }

      const articles = await NewsArticleModel.find(filter)
        .sort({ publishedAt: -1 })
        .limit(50)
        .lean();

      const sentimentCounts = {
        positive: articles.filter((a) => a.sentiment?.label === 'positive').length,
        neutral: articles.filter((a) => a.sentiment?.label === 'neutral').length,
        negative: articles.filter((a) => a.sentiment?.label === 'negative').length,
      };

      const topTopics = this.extractTopics(articles);

      return {
        articles: articles.slice(0, 10),
        sentiment: sentimentCounts,
        topTopics,
        lastUpdated: articles[0]?.publishedAt || new Date(),
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[news] Query failed:', msg);
      return {
        articles: [],
        sentiment: { positive: 0, neutral: 0, negative: 0 },
        topTopics: [],
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Extract trending topics from articles
   */
  private extractTopics(articles: any[]): Array<{ topic: string; frequency: number; trend: string }> {
    const topics: Record<string, number> = {};

    articles.forEach((article) => {
      const words = (article.title || '')
        .toLowerCase()
        .split(/\W+/)
        .filter((w: string) => w.length > 4);

      words.forEach((word: string) => {
        if (!this.isStopWord(word)) {
          topics[word] = (topics[word] || 0) + 1;
        }
      });
    });

    return Object.entries(topics)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([topic, frequency]) => ({
        topic,
        frequency,
        trend: frequency > 5 ? 'up' : frequency > 2 ? 'stable' : 'down',
      }));
  }

  private analyzeSentiment(text: string): SentimentResult {
    const lower = text.toLowerCase();
    const positiveWords = [
      'improve', 'improved', 'improvement', 'growth', 'support', 'benefit', 'success', 'successful',
      'progress', 'development', 'approve', 'win', 'relief', 'boost', 'record', 'launch', 'safe',
      'clean', 'jobs', 'investment', 'welfare', 'healthcare', 'education',
    ];
    const negativeWords = [
      'crisis', 'protest', 'corruption', 'crime', 'violence', 'shortage', 'unemployment', 'delay',
      'failure', 'failed', 'anger', 'concern', 'risk', 'poor', 'pollution', 'flood', 'drought',
      'accident', 'scam', 'clash', 'strike', 'complaint', 'inflation',
    ];
    const positive = positiveWords.reduce((count, word) => count + (lower.includes(word) ? 1 : 0), 0);
    const negative = negativeWords.reduce((count, word) => count + (lower.includes(word) ? 1 : 0), 0);
    const total = Math.max(positive + negative, 1);
    const rawScore = (positive - negative) / total;
    const score = Math.max(-1, Math.min(1, Number(rawScore.toFixed(2))));

    return {
      label: score > 0.15 ? 'positive' : score < -0.15 ? 'negative' : 'neutral',
      score,
      confidence: Math.min(0.9, Number((0.45 + Math.abs(score) * 0.45).toFixed(2))),
      modelVersion: 'keyword-v1',
    };
  }

  /**
   * Check if word is a stop word
   */
  private isStopWord(word: string): boolean {
    const stopWords = new Set([
      'said', 'have', 'that', 'from', 'this', 'with', 'will', 'been', 'when', 'make',
      'would', 'about', 'which', 'their', 'also', 'more', 'after', 'before', 'being',
    ]);
    return stopWords.has(word);
  }

  /**
   * Generate URL hash for deduplication
   */
  private hashUrl(url: string): string {
    return createHash('sha256').update(url).digest('hex');
  }

  /**
   * Get mock news data for testing
   */
  private getMockNews(query: LocalNewsQuery): any[] {
    const state = query.state || 'India';
    const topics = [
      'Elections and voting',
      'Campaign developments',
      'Local infrastructure',
      'Economic policies',
      'Social welfare schemes',
      'Education initiatives',
      'Healthcare programs',
      'Agricultural support',
    ];

    return Array.from({ length: 10 }, (_, i) => {
      const topic = topics[i % topics.length] ?? 'Local updates';

      return {
        title: `${topic} in ${state}`,
        url: `https://news.example.com/${i}`,
        summary: `Latest news about ${topic.toLowerCase()} in ${state}`,
        sourceName: 'Local News Preview',
        language: 'en',
        publishedAt: new Date(Date.now() - i * 3600000),
        categories: [topic, state, ...(query.district ? [query.district] : [])],
        sentiment: this.analyzeSentiment(`${topic} ${state}`),
        ingestionProvider: 'mock',
      };
    });
  }
}
