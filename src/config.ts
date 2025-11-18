import { CrawlConfig } from './types';

export const DATABASE_PATH = './data/db';
export const SEEDS_DIR = './data/seeds';
export const CORPUS_DIR = './data/corpus';

export const DEFAULT_CRAWL_CONFIG: CrawlConfig = {
  seedUrls: [
    'https://en.wikipedia.org/wiki/Computer_programming',
    'https://en.wikipedia.org/wiki/TypeScript',
    'https://en.wikipedia.org/wiki/Node.js',
  ],
  maxConcurrency: 5,
  maxPages: 10,
  politenessDelay: 1000, // 1 second
};

export const NORMALIZE_REGEX = /\s+/g;
export const TOKEN_SPLIT_REGEX = /[\s\p{P}]+/u; // Unicode-aware punctuation
