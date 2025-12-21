import * as cheerio from 'cheerio';
import crypto from 'crypto';
import natural from 'natural';
import { TOKEN_SPLIT_REGEX, NORMALIZE_REGEX } from '../config.js';

const stemmer = natural.PorterStemmer;

export interface ParsedPage {
  tokens: string[];
  contentHash: string;
}

export function parseHtml(html: string, url: string): ParsedPage {
  const $ = cheerio.load(html);

  // Remove scripts, styles, and other non-content elements
  $('script, style, noscript, nav, header, footer, aside, .navigation, .sidebar, .advertisement').remove();

  // Extract text content
  let textContent = $('body').text() || '';

  // Normalize whitespace
  textContent = textContent.replace(NORMALIZE_REGEX, ' ').trim();

  // Tokenize and stem each token
  const tokens = textContent
    .split(TOKEN_SPLIT_REGEX)
    .filter(token => token.length > 0)
    .map(token => token.toLowerCase()) // Normalize to lowercase
    .map(token => stemmer.stem(token)); // Stem each token

  // Compute content hash
  const contentHash = computeContentHash(tokens);

  return { tokens, contentHash };
}

function computeContentHash(tokens: string[]): string {
  return crypto.createHash('sha256').update(tokens.join(' ')).digest('hex');
}
