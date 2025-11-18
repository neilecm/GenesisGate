import { parseHtml } from '../src/indexer/parseHtml';

describe('parseHtml', () => {
  it('should extract and tokenize text from HTML', () => {
    const html = `
      <html>
        <head><title>Test</title></head>
        <body>
          <h1>Hello World</h1>
          <p>This is a test.</p>
          <script>console.log('ignore');</script>
          <style>body { color: red; }</style>
        </body>
      </html>
    `;

    const result = parseHtml(html, 'http://example.com');

    expect(result.tokens).toContain('hello');
    expect(result.tokens).toContain('world');
    expect(result.tokens).toContain('this');
    expect(result.tokens).toContain('is');
    expect(result.tokens).toContain('a');
    expect(result.tokens).toContain('test');

    expect(result.contentHash).toBeDefined();
    expect(typeof result.contentHash).toBe('string');
  });
});
