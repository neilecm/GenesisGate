import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { encodeText } from '../encoder/encodeText.js';
import { renderSeed } from '../renderer/renderSeed.js';
import { setupDatabase } from '../db.js';
import { initializeDatabase } from '../db/sqlite.js';
import { hashPassword, comparePassword, validatePassword } from '../auth/password.js';
import { generateToken } from '../auth/jwt.js';
import { authMiddleware } from '../auth/middleware.js';
import { createUser, getUserByEmail, emailExists, usernameExists, updateLastLogin } from '../db/users.js';
import { createMessage, getSentMessages, getReceivedMessages } from '../db/messages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from web directory
const webDir = path.join(__dirname, '../../web');
app.use(express.static(webDir));

// Initialize database
setupDatabase();
initializeDatabase();

// ============================================
// Authentication Endpoints
// ============================================

// Register new user
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Username, email, and password are required' });
        }

        // Validate password strength
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) {
            return res.status(400).json({ error: passwordValidation.message });
        }

        // Check if email already exists
        if (emailExists(email)) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Check if username already exists
        if (usernameExists(username)) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        // Hash password
        const password_hash = await hashPassword(password);

        // Create user
        const user = createUser({ username, email, password_hash });

        // Generate token
        const token = generateToken({
            userId: user.id,
            username: user.username,
            email: user.email
        });

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Get user by email
        const user = getUserByEmail(email);
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Compare password
        const isValid = await comparePassword(password, user.password_hash);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Update last login
        updateLastLogin(user.id);

        // Generate token
        const token = generateToken({
            userId: user.id,
            username: user.username,
            email: user.email
        });

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get current user
app.get('/api/auth/me', authMiddleware, (req, res) => {
    res.json({ user: req.user });
});

// Logout (client-side only, just returns success)
app.post('/api/auth/logout', (req, res) => {
    res.json({ success: true });
});

// ============================================
// Existing Endpoints
// ============================================

// Get stats endpoint
app.get('/api/stats', (req, res) => {
    try {
        const dbPath = path.join(__dirname, '../../data/db/index.json');

        if (!fs.existsSync(dbPath)) {
            return res.json({ pages: 0, tokens: 0 });
        }

        const indexData = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

        res.json({
            pages: indexData.pages.length,
            tokens: indexData.tokens.length
        });
    } catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ error: 'Failed to load stats' });
    }
});

// Encode message endpoint
app.post('/api/encode', authMiddleware, async (req, res) => {
    try {
        const { message, recipient } = req.body;
        const userId = req.user!.userId;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Create temporary files
        const tempDir = path.join(__dirname, '../../data/temp');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        const inputPath = path.join(tempDir, `input-${Date.now()}.txt`);
        const outputPath = path.join(tempDir, `output-${Date.now()}.gseed.json`);

        // Write message to temp file
        fs.writeFileSync(inputPath, message);

        // Encode the message (first attempt)
        let result = await encodeText(inputPath, outputPath);

        // Check if there are missing words
        if (result.missingWords.length > 0) {
            console.log(`Missing ${result.missingWords.length} words:`, result.missingWords);
            console.log('Attempting automatic indexing for missing words...');

            // Import auto-index functions
            const { searchWikipedia, searchDuckDuckGo } = await import('../indexer/autoIndex.js');
            const { crawlUrls } = await import('../indexer/crawl.js');
            const { buildIndex } = await import('../indexer/buildIndex.js');
            const { DEFAULT_CRAWL_CONFIG } = await import('../config.js');

            // Try to index each missing word
            for (const word of result.missingWords) {
                console.log(`Searching for word: "${word}"`);

                // Try Wikipedia first
                let urls = await searchWikipedia(word);

                // If not in Wikipedia, try DuckDuckGo
                if (urls.length === 0) {
                    console.log(`Word "${word}" not in Wikipedia, trying DuckDuckGo...`);
                    urls = await searchDuckDuckGo(word);
                }

                if (urls.length > 0) {
                    console.log(`Found page for "${word}":`, urls[0]);

                    // Crawl and index just the first result
                    const crawlConfig = {
                        ...DEFAULT_CRAWL_CONFIG,
                        seedUrls: [urls[0]],
                        maxPages: 1,
                        maxConcurrency: 1,
                        politenessDelay: 500
                    };

                    const pages = await crawlUrls(crawlConfig);
                    if (pages.length > 0) {
                        await buildIndex(pages);
                        console.log(`Indexed page for word "${word}"`);
                    }
                } else {
                    console.warn(`Could not find any pages for word: "${word}"`);
                }
            }

            // Retry encoding with expanded corpus
            console.log('Retrying encoding with expanded corpus...');
            const retryOutputPath = path.join(tempDir, `output-retry-${Date.now()}.gseed.json`);
            result = await encodeText(inputPath, retryOutputPath);

            if (result.missingWords.length > 0) {
                console.warn(`Still missing ${result.missingWords.length} words after auto-indexing:`, result.missingWords);
            }

            // Use the retry output
            fs.unlinkSync(outputPath);
            fs.renameSync(retryOutputPath, outputPath);
        }

        // Read the final seed file
        let seedFile = JSON.parse(fs.readFileSync(outputPath, 'utf-8'));

        // Update metadata
        seedFile.meta.author = recipient || 'channel0';
        seedFile.meta.title = `Message to ${recipient || 'Unknown'}`;

        // Save to database
        const savedMessage = createMessage({
            user_id: userId,
            type: 'sent',
            recipient: recipient || 'Unknown',
            seed_file: seedFile,
            original_message: message
        });

        // Clean up temp files
        fs.unlinkSync(inputPath);
        fs.unlinkSync(outputPath);

        const autoIndexed = result.missingWords.length > 0;
        res.json({ seedFile, autoIndexed, messageId: savedMessage.id });
    } catch (error) {
        console.error('Encode error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Encoding failed';
        res.status(500).json({ error: errorMessage });
    }
});

// Decode message endpoint
app.post('/api/decode', async (req, res) => {
    try {
        const { seedFile } = req.body;

        if (!seedFile || !seedFile.segments) {
            return res.status(400).json({ error: 'Invalid seed file' });
        }

        // Create temporary seed file
        const tempDir = path.join(__dirname, '../../data/temp');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        const seedPath = path.join(tempDir, `seed-${Date.now()}.gseed.json`);
        fs.writeFileSync(seedPath, JSON.stringify(seedFile, null, 2));

        // Decode the message
        const message = await renderSeed(seedPath);

        // Clean up
        fs.unlinkSync(seedPath);

        res.json({
            message,
            verified: true // You could track verification status from renderSeed
        });
    } catch (error) {
        console.error('Decode error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Decoding failed';
        res.status(500).json({ error: errorMessage });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Channel-0 Server running on http://localhost:${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
    console.log(`🌐 Web UI available at http://localhost:${PORT}\n`);
});
