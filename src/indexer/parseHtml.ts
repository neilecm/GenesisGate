import * as cheerio from 'cheerio';
import { TOKEN_SPLIT_REGEX, NORMALIZE_REGEX } from '../config';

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

  // Tokenize
  const tokens = textContent
    .split(TOKEN_SPLIT_REGEX)
    .filter(token => token.length > 0)
    .map(token => token.toLowerCase()); // Normalize to lowercase for matching

  // Compute content hash
  const contentHash = computeSHA256(textContent);

  return { tokens, contentHash };
}

function computeSHA256(input: string): string {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(input).digest('hex');
}
