import Database, { type Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.join(process.cwd(), 'data', 'db');
const DB_PATH = path.join(DB_DIR, 'channel0.db');

// Ensure database directory exists
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
}

// Create database connection
const database: DatabaseType = new Database(DB_PATH);

// Enable foreign keys
database.pragma('foreign_keys = ON');

// Initialize database with schema
export function initializeDatabase(): void {
    const schemaPath = path.join(process.cwd(), 'src', 'db', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Execute schema
    database.exec(schema);

    console.log('✅ Database initialized successfully');
}

// Close database connection
export function closeDatabase(): void {
    database.close();
}

// Getter function to access database
export function getDatabase(): DatabaseType {
    return database;
}

export default database;
