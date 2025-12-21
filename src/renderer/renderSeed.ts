import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { SeedFile, PageIndex, TokenEntry } from '../types.js';
import { getTokenArray, setupDatabase } from '../db.js';
import { DATABASE_PATH } from '../config.js';
import { parseHtml } from '../indexer/parseHtml.js';

interface IndexData {
  pages: PageIndex[];
  tokens: TokenEntry[];
}

export async function renderSeed(seedPath: string): Promise<string> {
  setupDatabase(); // Load the index
  const seedContent = fs.readFileSync(seedPath, 'utf-8');
  const seed: SeedFile = JSON.parse(seedContent);

  let reconstructed = '';
  let verifiedCount = 0;

  for (const segment of seed.segments) {
    let tokens: string[] = [];

    // Try to get from DB first (local corpus)
    const pageTokens = getTokenArrayFromDB(segment.url);
    if (pageTokens) {
      tokens = pageTokens.slice(segment.start_token, segment.start_token + segment.length);
    } else {
      // Fetch live
      console.log(`Fetching ${segment.url}...`);
      try {
        const response = await fetch(segment.url);
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
          const html = await response.text();
          const parsed = parseHtml(html, segment.url);
          tokens = parsed.tokens.slice(segment.start_token, segment.start_token + segment.length);
        } else {
          console.warn(`Failed to fetch ${segment.url}`);
        }
      } catch (error) {
        console.warn(`Error fetching ${segment.url}:`, error);
      }
    }

    if (tokens.length > 0) {
      const segmentText = tokens.join(' ');

      // Verify hash
      const expectedHash = segment.hash;
      const actualHash = computeSHA256(segmentText);
      if (actualHash === expectedHash) {
        verifiedCount++;
        reconstructed += segmentText + ' ';
      } else {
        console.warn(`Hash mismatch for segment ${segment.id}: expected ${expectedHash}, got ${actualHash}`);
        reconstructed += segmentText + ' '; // Still include but warn
      }
    } else {
      console.warn(`Could not retrieve tokens for segment ${segment.id}`);
    }
  }

  console.log(`Rendered ${seed.segments.length} segments, ${verifiedCount} verified.`);
  return reconstructed.trim();
}

function getTokenArrayFromDB(url: string): string[] | null {
  const dataPath = path.join(DATABASE_PATH, 'index.json');
  try {
    if (fs.existsSync(dataPath)) {
      const indexData: IndexData = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
      const page = indexData.pages.find(p => p.url === url);
      if (page) {
        return getTokenArray(page.id);
      }
    }
  } catch (error) {
    console.warn(`Failed to load local index for ${url}:`, error);
  }
  return null;
}

function computeSHA256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}
