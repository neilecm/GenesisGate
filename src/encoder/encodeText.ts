import fs from 'fs';
import crypto from 'crypto';
import natural from 'natural';
import { SeedFile, Segment } from '../types.js';
import { findSegmentInIndex, setupDatabase } from '../db.js';
import { TOKEN_SPLIT_REGEX, NORMALIZE_REGEX } from '../config.js';

const stemmer = natural.PorterStemmer;

export async function encodeText(inputPath: string, outputPath: string): Promise<{ missingWords: string[] }> {
  setupDatabase(); // Load the index
  const message = fs.readFileSync(inputPath, 'utf-8');

  // Split into individual words instead of phrases for better encoding coverage
  const words = tokenizeText(message);
  const segments: Segment[] = [];
  const missingWords: string[] = [];
  let segmentId = 1;

  console.log(`Encoding ${words.length} words...`);

  for (const word of words) {
    // Convert to lowercase and stem for matching
    const lowerWord = word.toLowerCase();
    const stemmedWord = stemmer.stem(lowerWord);

    console.log(`Word: "${word}" → stem: "${stemmedWord}"`);

    // Try to find the stemmed word in the index
    let match = findSegmentInIndex([stemmedWord]);

    // If no match, try fallback strategies
    if (!match) {
      // Try removing common suffixes manually
      const fallbacks = [
        lowerWord.replace(/s$/, ''),      // plurals: cicadians → cicadian
        lowerWord.replace(/ians$/, 'a'),  // cicadians → cicada
        lowerWord.replace(/es$/, ''),     // matches → match
        lowerWord.replace(/ed$/, ''),     // encoded → encod
        lowerWord.replace(/ing$/, ''),    // running → runn
      ].map(w => stemmer.stem(w));

      for (const fallback of fallbacks) {
        if (fallback !== stemmedWord) {
          match = findSegmentInIndex([fallback]);
          if (match) {
            console.log(`  ✓ Found via fallback: "${fallback}"`);
            break;
          }
        }
      }
    }

    if (match) {
      const hash = computeSHA256(stemmedWord);
      segments.push({
        id: `seg_${String(segmentId).padStart(4, '0')}`,
        url: match.url,
        start_token: match.start,
        length: 1, // Each segment is one word
        hash
      });
      segmentId++;
    } else {
      console.log(`No match found for word: ${word} (stem: ${stemmedWord})`);
      missingWords.push(stemmedWord);
    }
  }

  console.log(`Encoded ${segments.length} segments to ${outputPath}`);
  console.log(`Total words in message: ${words.length}, matched: ${segments.length}, missing: ${missingWords.length}`);

  const seedFile: SeedFile = {
    version: 1,
    meta: {
      title: 'Encoded Message',
      author: 'channel0',
      language: 'en',
      created_at: new Date().toISOString()
    },
    segments
  };

  fs.writeFileSync(outputPath, JSON.stringify(seedFile, null, 2));

  return { missingWords };
}

function tokenizeText(text: string): string[] {
  return text
    .replace(NORMALIZE_REGEX, ' ')
    .split(TOKEN_SPLIT_REGEX)
    .filter(token => token.length > 0);
}

function computeSHA256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}
