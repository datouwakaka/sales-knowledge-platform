// 搜索页逻辑

window.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    // 绑定搜索事件
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch();
        }
    });

    // 管理员显示导出按钮
    if (isAdmin()) {
        document.getElementById('exportBtn').addEventListener('click', exportData);
    } else {
        document.getElementById('exportBtn').style.display = 'none';
    }
});

// 执行搜索
async function performSearch() {
    const keyword = document.getElementById('searchInput').value.trim();

    if (!keyword) {
        alert('请输入搜索关键词');
        return;
    }

    try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(keyword)}`);
        const data = await response.json();

        if (data.success) {
            renderSearchResults(data.results);
        }
    } catch (error) {
        console.error('搜索失败:', error);
        alert('搜索出错，请稍后重试');
    }
}

// 渲染搜索结果
function renderSearchResults(results) {
    const container = document.getElementById('searchResults');

    if (results.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">😔</div>
                <div class="empty-text">未找到相关内容</div>
            </div>
        `;
        return;
    }

    const resultsHtml = results.map(item => {
        if (item.type === 'question') {
            return `
                <div class="question-item" onclick="window.location.href='detail.html?id=${item.id}'">
                    <div>${getCategoryTag(item.category)}</div>
                    <div class="question-title">${highlightKeyword(item.title)}</div>
                    ${item.description ? `<p style="color: var(--text-secondary); font-size: 14px; margin-top: 4px;">${highlightKeyword(item.description)}</p>` : ''}
                    <div class="question-meta">
                        <span class="meta-item">👤 ${item.author}</span>
                        <span class="meta-item">💬 ${item.answerCount || 0} 回答</span>
                    </div>
                </div>
            `;
        } else if (item.type === 'answer') {
            return `
                <div class="answer-item" onclick="window.location.href='detail.html?id=${item.questionId}'">
                    <div class="answer-author">💬 回答：${item.author}</div>
                    <div class="answer-content">${highlightKeyword(item.content)}</div>
                    <div class="answer-actions">
                        <span style="color: var(--text-light); font-size: 12px;">来自问题：${item.questionTitle}</span>
                    </div>
                </div>
            `;
        }
    }).join('');

    container.innerHTML = resultsHtml;
}

// 高亮关键词
function highlightKeyword(text) {
    const keyword = document.getElementById('searchInput').value.trim();
    if (!keyword) return text;

    const regex = new RegExp(`(${keyword})`, 'gi');
    return text.replace(regex, '<span style="background: #fff3cd; color: #856404;">$1</span>');
}

// 导出数据（管理员）
async function exportData() {
    try {
        const response = await fetch('/api/export');
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `销售话术数据_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
    } catch (error) {
        alert('导出失败，请稍后重试');
    }
}
