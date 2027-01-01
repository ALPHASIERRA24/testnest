import { env } from '../../config/env.js';

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchService {
  isConfigured(): boolean;
  search(query: string, maxResults?: number): Promise<SearchResultItem[]>;
}

interface TavilyApiResponse {
  results?: Array<{
    title?: string;
    url?: string;
    content?: string;
  }>;
}

export class TavilySearchService implements SearchService {
  isConfigured(): boolean {
    return Boolean(env.TAVILY_API_KEY);
  }

  async search(query: string, maxResults = 5): Promise<SearchResultItem[]> {
    if (!env.TAVILY_API_KEY) {
      return [];
    }

    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        api_key: env.TAVILY_API_KEY,
        query,
        search_depth: 'basic',
        max_results: maxResults,
        include_answer: false,
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`Tavily search failed (${res.status}): ${bodyText.slice(0, 200)}`);
    }

    const data = (await res.json()) as TavilyApiResponse;
    return (data.results ?? [])
      .filter((r) => Boolean(r.url && r.title))
      .map((r) => ({
        title: String(r.title).trim(),
        url: String(r.url).trim(),
        snippet: String(r.content ?? '')
          .trim()
          .slice(0, 360),
      }));
  }
}

export const defaultSearchService = new TavilySearchService();
