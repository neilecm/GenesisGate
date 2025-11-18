import { Database } from 'better-sqlite3';

export interface Segment {
  id: string;
  url: string;
  start_token: number;
  length: number;
  hash: string;
}

export interface SeedFile {
  version: number;
  meta: {
    title: string;
    author: string;
    language: string;
    created_at: string;
  };
  segments: Segment[];
}

export interface PageIndex {
  id: number;
  url: string;
  content_hash: string;
  token_count: number;
  fetched_at: string;
}

export interface TokenEntry {
  page_id: number;
  position: number;
  token: string;
}

export interface DatabaseConnection extends Database {
  // Add type hints if needed
}

export interface CrawlConfig {
  seedUrls: string[];
  maxConcurrency: number;
  maxPages: number;
  politenessDelay: number; // ms
}

export interface EncodeConfig {
  inputPath: string;
  outputPath: string;
}

export interface RenderConfig {
  seedPath: string;
  outputPath?: string;
}
