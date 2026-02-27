// 首页逻辑

let currentCategory = 'all';
let allQuestions = [];

// 页面加载
window.addEventListener('DOMContentLoaded', async () => {
    const user = checkAuth();
    if (!user) return;

    // 显示用户信息
    document.getElementById('userInfo').textContent = user.username;

    // 加载数据
    await loadGoldenSentences();
    await loadQuestions();

    // 绑定分类筛选事件
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentCategory = e.target.dataset.category;
            renderQuestions();
        });
    });

    // 管理员显示导出按钮
    if (isAdmin()) {
        document.getElementById('exportBtn').addEventListener('click', exportData);
    } else {
        document.getElementById('exportBtn').style.display = 'none';
    }
});

// 加载金句推荐
async function loadGoldenSentences() {
    try {
        const response = await fetch('/api/golden-sentences');
        const data = await response.json();

        if (data.success && data.sentences.length > 0) {
            const goldenHtml = data.sentences.map(item => `
                <div class="golden-card" onclick="window.location.href='detail.html?id=${item.questionId}'">
                    <div class="golden-title">🔥 今日金句推荐</div>
                    <div class="golden-content">${item.content}</div>
                    <div class="golden-meta">
                        <span>👍 ${item.likes} 点赞</span>
                        <span>👁 ${item.views} 浏览</span>
                    </div>
                </div>
            `).join('');

            document.getElementById('goldenSection').innerHTML = goldenHtml;
        }
    } catch (error) {
        console.error('加载金句失败:', error);
    }
}

// 加载问题列表
async function loadQuestions() {
    try {
        const response = await fetch('/api/questions');
        const data = await response.json();

        if (data.success) {
            allQuestions = data.questions;
            renderQuestions();
        }
    } catch (error) {
        console.error('加载问题失败:', error);
    }
}

// 渲染问题列表
function renderQuestions() {
    const filteredQuestions = currentCategory === 'all'
        ? allQuestions
        : allQuestions.filter(q => q.category === currentCategory);

    if (filteredQuestions.length === 0) {
        document.getElementById('questionList').innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <div class="empty-text">暂无问题，点击右下角发布第一个问题吧</div>
            </div>
        `;
        return;
    }

    const questionsHtml = filteredQuestions.map(q => `
        <div class="question-item" onclick="window.location.href='detail.html?id=${q.id}'">
            <div>${getCategoryTag(q.category)}</div>
            <div class="question-title">${q.title}</div>
            <div class="question-meta">
                <span class="meta-item">👤 ${q.author}</span>
                <span class="meta-item">💬 ${q.answerCount || 0} 回答</span>
                <span class="meta-item">👁 ${q.views || 0} 浏览</span>
                <span class="meta-item">🕐 ${formatTime(q.createdAt)}</span>
            </div>
        </div>
    `).join('');

    document.getElementById('questionList').innerHTML = questionsHtml;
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
