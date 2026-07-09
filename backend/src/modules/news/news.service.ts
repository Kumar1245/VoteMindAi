import axios from 'axios';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { NewsArticleModel } from './news.model.js';

// NewsData.io response schema
const newsDataArticleSchema = z.object({
  title: z.string(),
  link: z.string().url(),
  source_id: z.string().optional(),
  source_name: z.string().optional(),
  source_priority: z.number().optional(),
  source_url: z.string().url().optional(),
  image_url: z.string().url().optional(),
  category: z.array(z.string()).optional(),
  language: z.string().default('en'),
  country: z.array(z.string()).optional(),
  pubDate: z.string(),
  content: z.string().optional(),
  video_url: z.string().url().optional(),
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

      return parsed.data.results.map((article) => ({
        title: article.title,
        url: article.link,
        summary: article.content?.slice(0, 200),
        sourceName: article.source_name || article.source_id || 'Unknown',
        author: undefined,
        language: article.language,
        publishedAt: new Date(article.pubDate),
        categories: article.category || [],
        imageUrl: article.image_url,
        ingestionProvider: 'newsdata.io',
      }));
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
          sentiment: {
            label: 'neutral',
            score: 0,
            confidence: 0,
          },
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
    // Simple hash function - in production use crypto
    return Buffer.from(url).toString('base64').slice(0, 64);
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

    return Array.from({ length: 10 }, (_, i) => ({
      title: `${topics[i % topics.length]} in ${state}`,
      url: `https://news.example.com/${i}`,
      summary: `Latest news about ${topics[i % topics.length].toLowerCase()} in ${state}`,
      sourceName: 'Local News Preview',
      language: 'en',
      publishedAt: new Date(Date.now() - i * 3600000),
      categories: [topics[i % topics.length]],
      ingestionProvider: 'mock',
    }));
  }
}
