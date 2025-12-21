const fs = require('fs');
const path = require('path');

// Load index
const indexPath = './data/db/index.sqlite/index.json';
const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));

// Test message
const message = "Computer programming or coding is the composition of sequences of instructions.";
const NORMALIZE_REGEX = /\s+/g;
const TOKEN_SPLIT_REGEX = /[\s\p{P}]+/u;

const tokens = message
    .replace(NORMALIZE_REGEX, ' ')
    .split(TOKEN_SPLIT_REGEX)
    .filter(t => t.length > 0)
    .map(t => t.toLowerCase());

console.log('Message tokens:', tokens);
console.log('Token count:', tokens.length);

// Check if each token exists in index
tokens.forEach((token, i) => {
    const found = indexData.tokens.filter(t => t.token === token);
    console.log(`Token ${i} "${token}": ${found.length} occurrences`);
});

// Try to find the sequence
const firstToken = tokens[0];
const occurrences = indexData.tokens.filter(t => t.token === firstToken);
console.log(`\nSearching for sequence starting with "${firstToken}": ${occurrences.length} candidates`);

for (const occ of occurrences) {
    console.log(`\nChecking page ${occ.page_id} at position ${occ.position}:`);
    const pageTokens = indexData.tokens
        .filter(t => t.page_id === occ.page_id && t.position >= occ.position && t.position < occ.position + tokens.length)
        .sort((a, b) => a.position - b.position)
        .map(t => t.token);

    console.log('  Expected:', tokens.join(' '));
    console.log('  Found:   ', pageTokens.join(' '));
    console.log('  Match:', pageTokens.length === tokens.length && pageTokens.every((t, i) => t === tokens[i]));
}
