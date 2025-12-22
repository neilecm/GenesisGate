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
