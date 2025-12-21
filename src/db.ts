import fs from 'fs';
import path from 'path';
import { DATABASE_PATH } from './config.js';

interface PageIndex {
  id: number;
  url: string;
  content_hash: string;
  token_count: number;
  fetched_at: string;
}

interface TokenEntry {
  page_id: number;
  position: number;
  token: string;
}

interface IndexData {
  pages: PageIndex[];
  tokens: TokenEntry[];
}

let indexData: IndexData = { pages: [], tokens: [] };
const dataPath = path.join(DATABASE_PATH, 'index.json');

function loadIndex(): void {
  try {
    if (fs.existsSync(dataPath)) {
      indexData = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    }
  } catch (error) {
    console.error('Failed to load index:', error);
    indexData = { pages: [], tokens: [] };
  }
}

function saveIndex(): void {
  try {
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    fs.writeFileSync(dataPath, JSON.stringify(indexData, null, 2));
  } catch (error) {
    console.error('Failed to save index:', error);
  }
}

export function setupDatabase(): void {
  loadIndex();
}

export function insertPage(url: string, contentHash: string, tokenCount: number): number {
  let page = indexData.pages.find(p => p.url === url);
  if (page) {
    page.content_hash = contentHash;
    page.token_count = tokenCount;
    page.fetched_at = new Date().toISOString();
    return page.id;
  } else {
    const id = indexData.pages.length + 1;
    indexData.pages.push({
      id,
      url,
      content_hash: contentHash,
      token_count: tokenCount,
      fetched_at: new Date().toISOString(),
    });
    saveIndex();
    return id;
  }
}

export function insertTokens(pageId: number, tokens: string[]): void {
  // Remove existing tokens for this page
  indexData.tokens = indexData.tokens.filter(t => t.page_id !== pageId);
  // Add new tokens
  tokens.forEach((token, index) => {
    indexData.tokens.push({ page_id: pageId, position: index, token });
  });
  saveIndex();
}

export function findSegmentInIndex(tokens: string[]): { url: string, start: number } | null {
  const rarestToken = findRarestToken(tokens);
  if (!rarestToken) return null;

  const rarestTokenIndex = tokens.indexOf(rarestToken);
  const occurrences = indexData.tokens.filter(t => t.token === rarestToken);

  for (const occ of occurrences) {
    // Calculate where the sequence should start
    const sequenceStart = occ.position - rarestTokenIndex;
    if (sequenceStart < 0) continue; // Can't match if it would start before position 0

    if (checkSegmentMatches(occ.page_id, sequenceStart, tokens)) {
      const page = indexData.pages.find(p => p.id === occ.page_id);
      if (page) {
        return { url: page.url, start: sequenceStart };
      }
    }
  }
  return null;
}

function findRarestToken(tokens: string[]): string | null {
  const uniqueTokens = Array.from(new Set(tokens));
  let rarest: string | null = null;
  let minCount = Infinity;

  for (const token of uniqueTokens) {
    const count = indexData.tokens.filter(t => t.token === token).length;
    if (count > 0 && count < minCount) {
      minCount = count;
      rarest = token;
    }
  }
  return rarest;
}

function checkSegmentMatches(pageId: number, startPos: number, expectedTokens: string[]): boolean {
  const tokenCount = expectedTokens.length;
  const tokens = indexData.tokens
    .filter(t => t.page_id === pageId && t.position >= startPos && t.position < startPos + tokenCount)
    .sort((a, b) => a.position - b.position)
    .map(t => t.token);

  const matches = tokens.length === tokenCount && tokens.every((t, i) => t === expectedTokens[i]);
  if (!matches) {
    console.log(`[DEBUG MATCH] Page ${pageId}, pos ${startPos}: expected ${tokenCount} tokens, found ${tokens.length}`);
    console.log(`[DEBUG MATCH] Expected: ${expectedTokens.slice(0, 5).join(' ')}...`);
    console.log(`[DEBUG MATCH] Found: ${tokens.slice(0, 5).join(' ')}...`);
  }
  return matches;
}

export function getTokenArray(pageId: number): string[] {
  return indexData.tokens
    .filter(t => t.page_id === pageId)
    .sort((a, b) => a.position - b.position)
    .map(t => t.token);
}
