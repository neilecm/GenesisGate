import { crawlUrls } from './crawl.js';
import { buildIndex } from './buildIndex.js';
import { DEFAULT_CRAWL_CONFIG } from '../config.js';
import fs from 'fs';
import path from 'path';

export async function runIndexCommand(urlsFile?: string): Promise<void> {
  let config = DEFAULT_CRAWL_CONFIG;

  if (urlsFile) {
    if (!fs.existsSync(urlsFile)) {
      throw new Error(`URLs file not found: ${urlsFile}`);
    }
    const urlsContent = fs.readFileSync(urlsFile, 'utf-8');
    try {
      const urlsConfig = JSON.parse(urlsContent);
      config = { ...DEFAULT_CRAWL_CONFIG, ...urlsConfig };
    } catch (error) {
      throw new Error(`Invalid JSON in URLs file: ${urlsFile}`);
    }
  }

  console.log(`Crawling ${config.seedUrls.length} seed URLs with max ${config.maxPages} pages...`);
  const pages = await crawlUrls(config);
  console.log(`Crawled ${pages.length} pages. Building index...`);
  await buildIndex(pages);
  console.log('Indexing complete.');
}
