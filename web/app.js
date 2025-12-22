// API Configuration
const API_BASE = 'http://localhost:3001/api';

// Auth State
let currentUser = null;
let authToken = null;

// State
let messages = {
    inbox: [],
    sent: []
};

// Check authentication on load
function checkAuth() {
    authToken = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!authToken || !userStr) {
        // Redirect to login
        window.location.href = '/login.html';
        return false;
    }

    currentUser = JSON.parse(userStr);
    return true;
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (!checkAuth()) return;

    initTabs();
    initCompose();
    initInbox();
    initModal();
    initHeader();
    loadStats();
    loadMessages();
});

// Initialize header with user info and logout
function initHeader() {
    const headerStats = document.querySelector('.header-stats');

    // Add user info before stats
    const userInfo = document.createElement('div');
    userInfo.className = 'user-info';
    userInfo.innerHTML = `
        <span class="user-name">👤 ${currentUser.username}</span>
        <button class="btn btn-logout" id="logoutBtn">Logout</button>
    `;

    headerStats.parentElement.insertBefore(userInfo, headerStats);

    // Logout handler
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login.html';
    });
}

// Tab Navigation
function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    const views = document.querySelectorAll('.view');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetView = tab.dataset.tab;

            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Update active view
            views.forEach(v => v.classList.remove('active'));
            document.getElementById(`${targetView}View`).classList.add('active');
        });
    });
}

// Compose Message
function initCompose() {
    const messageInput = document.getElementById('messageInput');
    const charCount = document.getElementById('charCount');
    const encodeBtn = document.getElementById('encodeBtn');
    const recipientName = document.getElementById('recipientName');

    // Character count
    messageInput.addEventListener('input', () => {
        const length = messageInput.value.length;
        charCount.textContent = `${length} character${length !== 1 ? 's' : ''}`;
    });

    // Encode message
    encodeBtn.addEventListener('click', async () => {
        const message = messageInput.value.trim();
        const recipient = recipientName.value.trim() || 'Unknown';

        if (!message) {
            showNotification('Please enter a message', 'error');
            return;
        }

        encodeBtn.disabled = true;
        encodeBtn.innerHTML = '<span class="btn-icon">⏳</span> Encoding...';

        let indexingTimeout;
        // Show indexing message if it takes more than 3 seconds
        indexingTimeout = setTimeout(() => {
            encodeBtn.innerHTML = '<span class="btn-icon">🔍</span> Indexing new content...';
        }, 3000);

        try {
            const response = await fetch(`${API_BASE}/encode`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({ message, recipient })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Encoding failed');
            }

            // Save to sent messages
            messages.sent.push({
                id: Date.now(),
                recipient,
                message,
                seedFile: data.seedFile,
                date: new Date().toISOString(),
                segments: data.seedFile.segments.length
            });

            saveMessages();
            updateMessageCounts();
            renderSentMessages();

            // Clear form
            messageInput.value = '';
            recipientName.value = '';
            charCount.textContent = '0 characters';


            clearTimeout(indexingTimeout);

            // Refresh stats to show updated counts
            await loadStats();

            // Check if auto-indexing occurred
            if (data.autoIndexed) {
                showNotification(`Message encoded successfully! ${data.seedFile.segments.length} segment(s) matched. (Auto-indexed new content)`, 'success');
            } else {
                showNotification(`Message encoded successfully! ${data.seedFile.segments.length} segment(s) matched.`, 'success');
            }

            // Switch to sent tab
            document.querySelector('[data-tab="sent"]').click();

        } catch (error) {
            console.error('Encoding error:', error);
            showNotification(error.message, 'error');
        } finally {
            encodeBtn.disabled = false;
            encodeBtn.innerHTML = '<span class="btn-icon">🔒</span> Encode Message';
        }
    });
}

// Inbox Management
function initInbox() {
    const importBtn = document.getElementById('importSeedBtn');
    const fileInput = document.getElementById('fileInput');

    importBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const seedFile = JSON.parse(text);

            // Validate seed file
            if (!seedFile.version || !seedFile.segments) {
                throw new Error('Invalid seed file format');
            }

            // Decode the message
            const response = await fetch(`${API_BASE}/decode`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({ seedFile })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Decoding failed');
            }

            // Add to inbox
            messages.inbox.push({
                id: Date.now(),
                sender: seedFile.meta.author || 'Unknown',
                message: data.message,
                seedFile,
                date: seedFile.meta.created_at,
                verified: data.verified
            });

            saveMessages();
            updateMessageCounts();
            renderInboxMessages();

            showNotification('Message imported successfully!', 'success');

            // Switch to inbox tab
            document.querySelector('[data-tab="inbox"]').click();

        } catch (error) {
            console.error('Import error:', error);
            showNotification(error.message, 'error');
        } finally {
            fileInput.value = '';
        }
    });
}

// Modal
function initModal() {
    const modal = document.getElementById('messageModal');
    const closeBtn = document.getElementById('modalClose');
    const exportBtn = document.getElementById('modalExport');
    const copyBtn = document.getElementById('modalCopy');

    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });

    let currentSeedFile = null;
    let currentFilename = null;

    window.showMessage = (messageData, type) => {
        const modalTitle = document.getElementById('modalTitle');
        const modalSender = document.getElementById('modalSender');
        const modalDate = document.getElementById('modalDate');
        const modalContent = document.getElementById('modalContent');

        modalTitle.textContent = type === 'sent' ? 'Sent Message' : 'Received Message';
        modalSender.textContent = type === 'sent' ? messageData.recipient : messageData.sender;
        modalDate.textContent = new Date(messageData.date).toLocaleString();
        modalContent.textContent = messageData.message;

        currentSeedFile = messageData.seedFile;
        currentFilename = type === 'sent'
            ? `message-to-${messageData.recipient.toLowerCase().replace(/\s+/g, '-')}.gseed.json`
            : `message-from-${messageData.sender.toLowerCase().replace(/\s+/g, '-')}.gseed.json`;

        modal.classList.add('active');
    };

    exportBtn.addEventListener('click', () => {
        if (!currentSeedFile) return;

        const blob = new Blob([JSON.stringify(currentSeedFile, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = currentFilename;
        a.click();
        URL.revokeObjectURL(url);

        showNotification('Seed file exported!', 'success');
    });

    copyBtn.addEventListener('click', async () => {
        if (!currentSeedFile) return;

        try {
            await navigator.clipboard.writeText(JSON.stringify(currentSeedFile, null, 2));
            showNotification('Seed file copied to clipboard!', 'success');
        } catch (error) {
            showNotification('Failed to copy to clipboard', 'error');
        }
    });
}

// Render Messages
function renderInboxMessages() {
    const inboxList = document.getElementById('inboxList');

    if (messages.inbox.length === 0) {
        inboxList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📭</span>
        <p>No messages yet</p>
        <p class="empty-hint">Import a seed file to read a hidden message</p>
      </div>
    `;
        return;
    }

    inboxList.innerHTML = messages.inbox
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(msg => `
      <div class="message-card" onclick="showMessage(${JSON.stringify(msg).replace(/"/g, '&quot;')}, 'inbox')">
        <div class="message-header">
          <span class="message-sender">From: ${msg.sender}</span>
          <span class="message-date">${new Date(msg.date).toLocaleDateString()}</span>
        </div>
        <div class="message-preview">${msg.message.substring(0, 100)}${msg.message.length > 100 ? '...' : ''}</div>
      </div>
    `)
        .join('');
}

function renderSentMessages() {
    const sentList = document.getElementById('sentList');

    if (messages.sent.length === 0) {
        sentList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📤</span>
        <p>No sent messages</p>
        <p class="empty-hint">Compose and encode a message to get started</p>
      </div>
    `;
        return;
    }

    sentList.innerHTML = messages.sent
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(msg => `
      <div class="message-card" onclick="showMessage(${JSON.stringify(msg).replace(/"/g, '&quot;')}, 'sent')">
        <div class="message-header">
          <span class="message-sender">To: ${msg.recipient}</span>
          <span class="message-date">${new Date(msg.date).toLocaleDateString()}</span>
        </div>
        <div class="message-preview">${msg.message.substring(0, 100)}${msg.message.length > 100 ? '...' : ''}</div>
      </div>
    `)
        .join('');
}

// Stats
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE}/stats`);
        const stats = await response.json();

        document.getElementById('indexedPages').textContent = stats.pages.toLocaleString();
        document.getElementById('totalTokens').textContent = stats.tokens.toLocaleString();
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

// Message Persistence
function saveMessages() {
    localStorage.setItem('channel0-messages', JSON.stringify(messages));
}

function loadMessages() {
    const saved = localStorage.getItem('channel0-messages');
    if (saved) {
        messages = JSON.parse(saved);
        renderInboxMessages();
        renderSentMessages();
        updateMessageCounts();
    }
}

function updateMessageCounts() {
    document.getElementById('inboxCount').textContent = messages.inbox.length;
    document.getElementById('sentCount').textContent = messages.sent.length;
}

// Notifications
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--error)' : 'var(--accent-primary)'};
    color: white;
    padding: 1rem 1.5rem;
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    z-index: 10000;
    animation: slideIn 0.3s ease;
  `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);
