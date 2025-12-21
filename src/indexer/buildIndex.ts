import { CrawledPage } from './crawl.js';
import { setupDatabase, insertPage, insertTokens } from '../db.js';

export async function buildIndex(pages: CrawledPage[]): Promise<void> {
  try {
    setupDatabase();

    for (const page of pages) {
      const pageId = insertPage(page.url, page.parsed.contentHash, page.parsed.tokens.length);
      insertTokens(pageId, page.parsed.tokens);
      console.log(`Indexed ${page.url}: ${page.parsed.tokens.length} tokens`);
    }

    console.log(`Total pages indexed: ${pages.length}`);
  } catch (error) {
    console.error('Error building index:', error);
  }
}
