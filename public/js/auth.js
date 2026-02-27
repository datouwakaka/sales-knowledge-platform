// 认证相关功能

// 检查登录状态
function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = 'index.html';
        return null;
    }
    return JSON.parse(user);
}

// 登出
function logout() {
    if (confirm('确定要退出登录吗？')) {
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    }
}

// 检查是否为管理员
function isAdmin() {
    const user = checkAuth();
    return user && user.role === 'admin';
}

// 格式化时间
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;

    return date.toLocaleDateString('zh-CN');
}

// 获取分类标签HTML
function getCategoryTag(category) {
    const categoryMap = {
        'product': { text: '本品信息', class: 'tag-product' },
        'competitor': { text: '竞品信息', class: 'tag-competitor' },
        'process': { text: '销售流程', class: 'tag-process' }
    };

    const config = categoryMap[category] || { text: '未知', class: '' };
    return `<span class="tag ${config.class}">${config.text}</span>`;
}
