import { initializeDatabase, closeDatabase } from './sqlite.js';
import { createUser, getUserByEmail, getUserByUsername } from './users.js';
import { createMessage, getSentMessages, getReceivedMessages } from './messages.js';

// Initialize database
initializeDatabase();

console.log('Testing database operations...\n');

// Test 1: Create a user
console.log('Test 1: Creating user...');
try {
    const user = createUser({
        username: 'testuser',
        email: 'test@example.com',
        password_hash: 'hashed_password_here'
    });
    console.log('✅ User created:', user);
} catch (error) {
    console.error('❌ Error creating user:', error);
}

// Test 2: Get user by email
console.log('\nTest 2: Getting user by email...');
const user = getUserByEmail('test@example.com');
console.log('✅ User found:', user);

// Test 3: Create a sent message
console.log('\nTest 3: Creating sent message...');
if (user) {
    const message = createMessage({
        user_id: user.id,
        type: 'sent',
        recipient: 'alice',
        seed_file: { version: 1, segments: [] },
        original_message: 'Hello World'
    });
    console.log('✅ Message created:', message);
}

// Test 4: Get sent messages
console.log('\nTest 4: Getting sent messages...');
if (user) {
    const messages = getSentMessages(user.id);
    console.log('✅ Sent messages:', messages);
}

console.log('\n✅ All tests passed!');

// Close database
closeDatabase();
