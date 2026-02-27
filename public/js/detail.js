// 问题详情页逻辑

let questionId = null;
let currentUser = null;

// 页面加载
window.addEventListener('DOMContentLoaded', async () => {
    currentUser = checkAuth();
    if (!currentUser) return;

    // 获取问题ID
    const urlParams = new URLSearchParams(window.location.search);
    questionId = urlParams.get('id');

    if (!questionId) {
        alert('问题不存在');
        window.history.back();
        return;
    }

    await loadQuestionDetail();
    await loadAnswers();

    // 绑定回答表单
    document.getElementById('answerForm').addEventListener('submit', submitAnswer);
});

// 加载问题详情
async function loadQuestionDetail() {
    try {
        const response = await fetch(`/api/questions/${questionId}`);
        const data = await response.json();

        if (data.success) {
            const q = data.question;
            document.getElementById('questionDetail').innerHTML = `
                <div>${getCategoryTag(q.category)}</div>
                <h2 style="font-size: 18px; margin: 12px 0;">${q.title}</h2>
                ${q.description ? `<p style="color: var(--text-secondary); line-height: 1.7;">${q.description}</p>` : ''}
                <div class="question-meta" style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-color);">
                    <span class="meta-item">👤 ${q.author}</span>
                    <span class="meta-item">👁 ${q.views || 0} 浏览</span>
                    <span class="meta-item">🕐 ${formatTime(q.createdAt)}</span>
                </div>
            `;

            // 增加浏览次数
            fetch(`/api/questions/${questionId}/view`, { method: 'POST' });
        }
    } catch (error) {
        console.error('加载问题详情失败:', error);
    }
}

// 加载回答列表
async function loadAnswers() {
    try {
        const response = await fetch(`/api/questions/${questionId}/answers`);
        const data = await response.json();

        if (data.success) {
            if (data.answers.length === 0) {
                document.getElementById('answerList').innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">💬</div>
                        <div class="empty-text">暂无回答，快来发布第一个回答吧</div>
                    </div>
                `;
                return;
            }

            const answersHtml = data.answers.map(a => `
                <div class="answer-item">
                    <div class="answer-header">
                        <span class="answer-author">👤 ${a.author}</span>
                        <span class="answer-time">${formatTime(a.createdAt)}</span>
                    </div>
                    <div class="answer-content">${a.content}</div>
                    <div class="answer-actions">
                        <div class="action-btn ${a.liked ? 'active' : ''}" onclick="toggleLike('${a.id}')">
                            👍 ${a.likes || 0}
                        </div>
                    </div>
                </div>
            `).join('');

            document.getElementById('answerList').innerHTML = answersHtml;
        }
    } catch (error) {
        console.error('加载回答失败:', error);
    }
}

// 提交回答
async function submitAnswer(e) {
    e.preventDefault();

    const content = document.getElementById('answerContent').value.trim();
    if (!content) {
        alert('请输入回答内容');
        return;
    }

    try {
        const response = await fetch(`/api/questions/${questionId}/answers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                content,
                author: currentUser.username,
                authorId: currentUser.id
            })
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('answerContent').value = '';
            await loadAnswers();
            alert('回答发布成功！');
        } else {
            alert(data.message || '发布失败');
        }
    } catch (error) {
        alert('网络错误，请稍后重试');
    }
}

// 点赞/取消点赞
async function toggleLike(answerId) {
    try {
        const response = await fetch(`/api/answers/${answerId}/like`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id })
        });

        const data = await response.json();

        if (data.success) {
            await loadAnswers();
        }
    } catch (error) {
        console.error('点赞失败:', error);
    }
}
