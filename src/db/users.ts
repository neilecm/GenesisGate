import { getDatabase } from './sqlite.js';

const db = getDatabase();

export interface User {
    id: number;
    username: string;
    email: string;
    password_hash: string;
    created_at: string;
    last_login: string | null;
}

export interface CreateUserData {
    username: string;
    email: string;
    password_hash: string;
}

/**
 * Create a new user
 */
export function createUser(data: CreateUserData): User {
    const stmt = db.prepare(`
    INSERT INTO users (username, email, password_hash)
    VALUES (?, ?, ?)
  `);

    const result = stmt.run(data.username, data.email, data.password_hash);

    return getUserById(result.lastInsertRowid as number)!;
}

/**
 * Get user by ID
 */
export function getUserById(id: number): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id) as User | null;
}

/**
 * Get user by email
 */
export function getUserByEmail(email: string): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email) as User | null;
}

/**
 * Get user by username
 */
export function getUserByUsername(username: string): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username) as User | null;
}

/**
 * Update user's last login time
 */
export function updateLastLogin(userId: number): void {
    const stmt = db.prepare(`
    UPDATE users 
    SET last_login = CURRENT_TIMESTAMP 
    WHERE id = ?
  `);
    stmt.run(userId);
}

/**
 * Check if email exists
 */
export function emailExists(email: string): boolean {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM users WHERE email = ?');
    const result = stmt.get(email) as { count: number };
    return result.count > 0;
}

/**
 * Check if username exists
 */
export function usernameExists(username: string): boolean {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?');
    const result = stmt.get(username) as { count: number };
    return result.count > 0;
}
