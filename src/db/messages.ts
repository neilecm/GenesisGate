import { getDatabase } from './sqlite.js';

const db = getDatabase();

export interface Message {
    id: number;
    user_id: number;
    type: 'sent' | 'received';
    recipient: string | null;
    sender: string | null;
    seed_file: string;
    original_message: string | null;
    decoded_message: string | null;
    created_at: string;
}

export interface CreateMessageData {
    user_id: number;
    type: 'sent' | 'received';
    recipient?: string;
    sender?: string;
    seed_file: object;
    original_message?: string;
    decoded_message?: string;
}

/**
 * Create a new message
 */
export function createMessage(data: CreateMessageData): Message {
    const stmt = db.prepare(`
    INSERT INTO messages (user_id, type, recipient, sender, seed_file, original_message, decoded_message)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

    const result = stmt.run(
        data.user_id,
        data.type,
        data.recipient || null,
        data.sender || null,
        JSON.stringify(data.seed_file),
        data.original_message || null,
        data.decoded_message || null
    );

    return getMessageById(result.lastInsertRowid as number)!;
}

/**
 * Get message by ID
 */
export function getMessageById(id: number): Message | null {
    const stmt = db.prepare('SELECT * FROM messages WHERE id = ?');
    return stmt.get(id) as Message | null;
}

/**
 * Get all sent messages for a user
 */
export function getSentMessages(userId: number): Message[] {
    const stmt = db.prepare(`
    SELECT * FROM messages 
    WHERE user_id = ? AND type = 'sent' 
    ORDER BY created_at DESC
  `);
    return stmt.all(userId) as Message[];
}

/**
 * Get all received messages for a user
 */
export function getReceivedMessages(userId: number): Message[] {
    const stmt = db.prepare(`
    SELECT * FROM messages 
    WHERE user_id = ? AND type = 'received' 
    ORDER BY created_at DESC
  `);
    return stmt.all(userId) as Message[];
}

/**
 * Get all messages for a user
 */
export function getAllMessages(userId: number): Message[] {
    const stmt = db.prepare(`
    SELECT * FROM messages 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `);
    return stmt.all(userId) as Message[];
}

/**
 * Delete a message
 */
export function deleteMessage(id: number, userId: number): boolean {
    const stmt = db.prepare('DELETE FROM messages WHERE id = ? AND user_id = ?');
    const result = stmt.run(id, userId);
    return result.changes > 0;
}

/**
 * Get message count for a user
 */
export function getMessageCount(userId: number, type?: 'sent' | 'received'): number {
    let query = 'SELECT COUNT(*) as count FROM messages WHERE user_id = ?';
    const params: any[] = [userId];

    if (type) {
        query += ' AND type = ?';
        params.push(type);
    }

    const stmt = db.prepare(query);
    const result = stmt.get(...params) as { count: number };
    return result.count;
}
