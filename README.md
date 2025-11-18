# Channel-0

Channel-0 is a hidden communication layer built on top of the existing web. Messages are not stored as plaintext anywhere but are represented by "seed files" that point to segments of text on public web pages. A renderer reconstructs the hidden text by fetching those pages and extracting the right content.

This is a "second internet layer" that rides on living web pages and resists censorship. Only people with the seed file and Channel-0 tools can read the real message.

## Architecture Overview

### Seed File Format

Seed files are JSON files with this structure:

```json
{
  "version": 1,
  "meta": {
    "title": "Genesis Message 1",
    "author": "channel0",
    "language": "en",
    "created_at": "2025-11-18T12:00:00Z"
  },
  "segments": [
    {
      "id": "seg_0001",
      "url": "https://example.com/page1.html",
      "start_token": 100,
      "length": 20,
      "hash": "sha256-of-normalized-segment-text"
    }
  ]
}
```

### Components

- **Indexer**: Crawls and indexes public web pages, storing tokenized content in SQLite.
- **Encoder**: Converts plaintext messages into seed files using the index.
- **Renderer**: Converts seed files back into plaintext by fetching referenced web content.

The indexer uses a controlled corpus of URLs, parses HTML to extract text, tokenizes it, and builds an inverted index for fast lookups during encoding.

The encoder splits messages into sentences, finds exact matches in the index, and records URL/start/length/hash for each segment.

The renderer fetches the URLs (or uses local cached versions), extracts the token ranges, verifies hashes, and reconstructs the message.

## Installation

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd channel0
   ```

2. Install dependencies:
   ```bash
   pnpm install
   pnpm approve-builds  # Allow better-sqlite3 build
   ```

3. Build the project:
   ```bash
   pnpm build
   ```

## Usage

### Index Web Pages

First, create a crawl configuration file (optional, defaults available):

```bash
# data/crawl-config.json
{
  "seedUrls": ["https://en.wikipedia.org/wiki/Computer_programming"],
  "maxConcurrency": 5,
  "maxPages": 10,
  "politenessDelay": 1000
}
```

Run the indexer:

```bash
channel0 index --config data/crawl-config.json
```

This crawls the seed URLs, extracts text, tokenizes it, and stores in `data/db/index.sqlite`.

### Encode a Message

Create a plaintext message:

```bash
echo "This is a secret message." > data/message.txt
```

Encode it:

```bash
channel0 encode --input data/message.txt --output data/seeds/message.gseed.json
```

### Render the Message

```bash
channel0 render --seed data/seeds/message.gseed.json
```

Or save to file:

```bash
channel0 render --seed data/seeds/message.gseed.json --output reconstructed.txt
```

## Project Structure

```
channel0/
├── package.json
├── tsconfig.json
├── README.md
├── src/
│   ├── types.ts          # Shared TypeScript types
│   ├── config.ts         # Configuration constants
│   ├── db.ts             # SQLite setup and utilities
│   ├── indexer/
│   │   ├── parseHtml.ts  # HTML parsing and tokenization
│   │   ├── crawl.ts      # Web crawling logic
│   │   ├── buildIndex.ts # Build inverted index
│   │   └── index.ts      # CLI command
│   ├── encoder/
│   │   ├── encodeText.ts # Text encoding logic
│   │   └── index.ts      # CLI command
│   ├── renderer/
│   │   ├── renderSeed.ts # Seed rendering logic
│   │   └── index.ts      # CLI command
│   └── cli/
│       └── index.ts      # Main CLI entry point
└── data/
    ├── db/
    │   └── index.sqlite  # SQLite database
    ├── seeds/            # Generated seed files
    └── corpus/           # Optional page snapshots
```

## Database Schema

- `pages(id, url, content_hash, token_count, fetched_at)`
- `tokens(page_id, position, token)`
- `inverted_index(token, page_id, position)` (for faster lookups)

## Example Workflow

1. Index pages:
   ```bash
   channel0 index
   ```

2. Encode message:
   ```bash
   echo "Hello from Channel-0!" > data/message.txt
   channel0 encode --input data/message.txt --output data/seeds/hello.gseed.json
   ```

3. Render message:
   ```bash
   channel0 render --seed data/seeds/hello.gseed.json
   ```

## Limitations & TODO

- **Pages may change or disappear**: Real-time fetching means content can change; hashes help verify but don't prevent loss.
- **Simple sentence splitting**: Currently splits on `.!?`; advanced NLP could improve this.
- **No encryption**: Messages are hidden but not encrypted; add crypto in v2.
- **Small corpus**: Only indexes a few pages; expand for more reliable encoding.
- **Politeness**: Basic rate limiting; implement robots.txt parsing.
- **Future**: Browser extension for private rendering, advanced crawling, P2P corpora.

## Testing

Run tests:

```bash
pnpm test
```

Basic tests cover encoder/renderer logic.

## License

MIT
