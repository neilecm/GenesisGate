import fs from 'fs';
import { SeedFile, Segment } from '../types';
import { findSegmentInIndex } from '../db';
import { TOKEN_SPLIT_REGEX, NORMALIZE_REGEX } from '../config';

export async function encodeText(inputPath: string, outputPath: string): Promise<void> {
  const message = fs.readFileSync(inputPath, 'utf-8');
  const segments = splitIntoSegments(message);

  const seed: SeedFile = {
    version: 1,
    meta: {
      title: 'Channel-0 Message',
      author: 'channel0',
      language: 'en',
      created_at: new Date().toISOString(),
    },
    segments: [],
  };

  let segmentCounter = 1;
  for (const segment of segments) {
    const tokens = tokenizeText(segment).map(t => t.toLowerCase());

    if (tokens.length === 0) continue;

    const match = findSegmentInIndex(tokens);
    if (match) {
      const hash = computeSHA256(segment);
      const seg: Segment = {
        id: `seg_${String(segmentCounter).padStart(4, '0')}`,
        url: match.url,
        start_token: match.start,
        length: tokens.length,
        hash,
      };
      seed.segments.push(seg);
      segmentCounter++;
    } else {
      console.warn(`No match found for segment: ${segment.substring(0, 50)}...`);
    }
  }

  fs.writeFileSync(outputPath, JSON.stringify(seed, null, 2));
  console.log(`Encoded ${seed.segments.length} segments to ${outputPath}`);
  console.log(`Total segments in message: ${segments.length}, matched: ${seed.segments.length}`);
}

function splitIntoSegments(text: string): string[] {
  // Simple sentence splitting - split on periods, question marks, exclamation marks
  // Remove extra whitespace and filter empty
  return text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

function tokenizeText(text: string): string[] {
  return text
    .replace(NORMALIZE_REGEX, ' ')
    .split(TOKEN_SPLIT_REGEX)
    .filter(token => token.length > 0);
}

function computeSHA256(input: string): string {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(input).digest('hex');
}
