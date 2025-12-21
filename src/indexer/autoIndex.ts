import { crawlUrls } from './crawl.js';
import { buildIndex } from './buildIndex.js';
import { DEFAULT_CRAWL_CONFIG } from '../config.js';

// Common stop words to filter out
const STOP_WORDS = new Set([
    'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'with',
    'to', 'for', 'of', 'as', 'by', 'from', 'that', 'this', 'it', 'be', 'are', 'was',
    'were', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'can', 'about', 'into', 'through', 'during', 'before',
    'after', 'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once'
]);

/**
 * Extract key phrases from a message for searching
 */
export function extractKeyPhrases(message: string): string[] {
    // Tokenize and clean
    const words = message
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 3 && !STOP_WORDS.has(word));

    // Get unique words
    const uniqueWords = Array.from(new Set(words));

    // Return top 3-5 most significant words
    return uniqueWords.slice(0, 5);
}

/**
 * Search Wikipedia for relevant articles
 */
export async function searchWikipedia(query: string): Promise<string[]> {
    try {
        const searchQuery = encodeURIComponent(query);
        const apiUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${searchQuery}&limit=5&format=json&origin=*`;

        const response = await fetch(apiUrl);
        const data: unknown = await response.json();

        // OpenSearch API returns: [query, [titles], [descriptions], [urls]]
        if (Array.isArray(data) && data.length >= 4 && Array.isArray(data[3])) {
            const urls = data[3] as string[];
            console.log(`Wikipedia search for "${query}" found ${urls.length} results`);
            return urls.slice(0, 3); // Return top 3 URLs
        }

        return [];
    } catch (error) {
        console.error('Wikipedia search failed:', error);
        return [];
    }
}

/**
 * Search DuckDuckGo for pages containing the query
 */
export async function searchDuckDuckGo(query: string): Promise<string[]> {
    try {
        const searchQuery = encodeURIComponent(query);
        // Use DuckDuckGo HTML search (no API key needed)
        const searchUrl = `https://html.duckduckgo.com/html/?q=${searchQuery}`;

        const response = await fetch(searchUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; Channel0Bot/1.0)'
            }
        });
        const html = await response.text();

        // Extract URLs from search results using regex
        const urlRegex = /uddg=([^"&]+)/g;
        const urls: string[] = [];
        let match;

        while ((match = urlRegex.exec(html)) !== null && urls.length < 3) {
            try {
                const decodedUrl = decodeURIComponent(match[1]);
                if (decodedUrl.startsWith('http')) {
                    urls.push(decodedUrl);
                }
            } catch {
                // Skip invalid URLs
            }
        }

        console.log(`DuckDuckGo search for "${query}" found ${urls.length} results`);
        return urls;
    } catch (error) {
        console.error('DuckDuckGo search failed:', error);
        return [];
    }
}

/**
 * Automatically index content for a message that couldn't be encoded
 */
export async function autoIndexForMessage(message: string): Promise<boolean> {
    try {
        console.log('Starting automatic indexing for message...');

        // Extract key phrases
        const keyPhrases = extractKeyPhrases(message);
        if (keyPhrases.length === 0) {
            console.warn('No key phrases extracted from message');
            return false;
        }

        console.log('Key phrases:', keyPhrases);

        // Search Wikipedia with the key phrases
        const searchQuery = keyPhrases.slice(0, 3).join(' ');
        let urls = await searchWikipedia(searchQuery);

        // If Wikipedia doesn't have it, try DuckDuckGo for broader internet search
        if (urls.length === 0) {
            console.log('Wikipedia search failed, trying DuckDuckGo...');
            urls = await searchDuckDuckGo(searchQuery);
        }

        if (urls.length === 0) {
            console.warn('No articles found for query:', searchQuery);
            return false;
        }

        console.log(`Found ${urls.length} articles to index`);

        // Crawl and index the URLs
        const crawlConfig = {
            ...DEFAULT_CRAWL_CONFIG,
            seedUrls: urls,
            maxPages: urls.length,
            maxConcurrency: 3,
            politenessDelay: 500 // Faster for auto-indexing
        };

        console.log('Crawling URLs:', urls);
        const pages = await crawlUrls(crawlConfig);

        if (pages.length === 0) {
            console.warn('Failed to crawl any pages');
            return false;
        }

        console.log(`Crawled ${pages.length} pages, building index...`);
        await buildIndex(pages);

        console.log('Automatic indexing complete!');
        return true;
    } catch (error) {
        console.error('Auto-indexing failed:', error);
        return false;
    }
}
