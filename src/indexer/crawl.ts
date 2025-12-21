import { CrawlConfig } from '../types.js';
import { parseHtml } from './parseHtml.js';

export interface CrawledPage {
  url: string;
  html: string;
  parsed: Awaited<ReturnType<typeof parseHtml>>;
}

export async function crawlUrls(config: CrawlConfig): Promise<CrawledPage[]> {
  const results: CrawledPage[] = [];
  const visited = new Set<string>();
  const queue = [...config.seedUrls];

  while (queue.length > 0 && results.length < config.maxPages) {
    // Simple BFS with limited concurrency
    const batch = queue.splice(0, Math.min(config.maxConcurrency, queue.length));
    const promises = batch.map(url => fetchWithPoliteness(url, config.politenessDelay));

    const fetches = await Promise.all(promises);

    for (const fetch of fetches) {
      if (!fetch) continue;

      const { url, html } = fetch;
      if (visited.has(url)) continue;

      visited.add(url);
      const parsed = parseHtml(html, url);
      results.push({ url, html, parsed });

      // Extract links for further crawling (basic implementation)
      const links = extractLinks(html, url);
      for (const link of links) {
        if (!visited.has(link) && !queue.includes(link)) {
          queue.push(link);
        }
      }
    }

    if (results.length >= config.maxPages) break;
  }

  return results;
}

async function fetchWithPoliteness(url: string, delay: number): Promise<{ url: string, html: string } | null> {
  try {
    await new Promise(resolve => setTimeout(resolve, delay));

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Channel-0-Crawler/1.0'
      }
    });

    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
      return null;
    }

    const html = await response.text();
    return { url, html };
  } catch (error) {
    console.warn(`Failed to fetch ${url}:`, error);
    return null;
  }
}

function extractLinks(html: string, baseUrl: string): string[] {
  // Import cheerio is already at the top, but we need to use it here
  // For now, we'll use a simpler regex-based approach to avoid require()
  const links: string[] = [];
  const hrefRegex = /href=["']([^"']+)["']/g;
  let match;

  while ((match = hrefRegex.exec(html)) !== null) {
    const href = match[1];
    try {
      const absoluteUrl = new URL(href, baseUrl).href;
      if (absoluteUrl.startsWith('http')) {
        links.push(absoluteUrl);
      }
    } catch {
      // Invalid URL, skip
    }
  }

  return links.slice(0, 10); // Limit links per page
}
