const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// 数据文件路径
const DATA_FILE = path.join(__dirname, '../data/database.json');

// 初始化数据
function initData() {
    if (!fs.existsSync(DATA_FILE)) {
        const initialData = {
            users: [
                { id: '1', username: 'admin', password: '123456', role: 'admin' },
                { id: '2', username: 'user', password: '123456', role: 'user' }
            ],
            questions: [],
            answers: [],
            likes: []
        };
        fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    }
}

// 读取数据
function readData() {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
}

// 写入数据
function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// 生成ID
function generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

// API路由

// 登录
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const data = readData();

    const user = data.users.find(u => u.username === username && u.password === password);

    if (user) {
        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } else {
        res.json({
            success: false,
            message: '用户名或密码错误'
        });
    }
});

// 获取问题列表
app.get('/api/questions', (req, res) => {
    const data = readData();
    const questions = data.questions.map(q => ({
        ...q,
        answerCount: data.answers.filter(a => a.questionId === q.id).length
    })).sort((a, b) => b.createdAt - a.createdAt);

    res.json({
        success: true,
        questions
    });
});

// 获取问题详情
app.get('/api/questions/:id', (req, res) => {
    const data = readData();
    const question = data.questions.find(q => q.id === req.params.id);

    if (question) {
        res.json({
            success: true,
            question
        });
    } else {
        res.json({
            success: false,
            message: '问题不存在'
        });
    }
});

// 发布问题
app.post('/api/questions', (req, res) => {
    const data = readData();
    const newQuestion = {
        id: generateId(),
        ...req.body,
        createdAt: Date.now(),
        views: 0
    };

    data.questions.push(newQuestion);
    writeData(data);

    res.json({
        success: true,
        question: newQuestion
    });
});

// 增加浏览次数
app.post('/api/questions/:id/view', (req, res) => {
    const data = readData();
    const question = data.questions.find(q => q.id === req.params.id);

    if (question) {
        question.views = (question.views || 0) + 1;
        writeData(data);
    }

    res.json({ success: true });
});

// 获取问题的回答列表
app.get('/api/questions/:id/answers', (req, res) => {
    const data = readData();
    const answers = data.answers
        .filter(a => a.questionId === req.params.id)
        .sort((a, b) => b.createdAt - a.createdAt);

    res.json({
        success: true,
        answers
    });
});

// 发布回答
app.post('/api/questions/:id/answers', (req, res) => {
    const data = readData();
    const newAnswer = {
        id: generateId(),
        questionId: req.params.id,
        ...req.body,
        createdAt: Date.now(),
        likes: 0
    };

    data.answers.push(newAnswer);
    writeData(data);

    res.json({
        success: true,
        answer: newAnswer
    });
});

// 点赞回答
app.post('/api/answers/:id/like', (req, res) => {
    const data = readData();
    const { userId } = req.body;
    const likeKey = `${req.params.id}_${userId}`;

    const existingLike = data.likes.find(l => l.key === likeKey);

    if (existingLike) {
        // 取消点赞
        data.likes = data.likes.filter(l => l.key !== likeKey);
        const answer = data.answers.find(a => a.id === req.params.id);
        if (answer) answer.likes = Math.max(0, (answer.likes || 0) - 1);
    } else {
        // 添加点赞
        data.likes.push({ key: likeKey, answerId: req.params.id, userId });
        const answer = data.answers.find(a => a.id === req.params.id);
        if (answer) answer.likes = (answer.likes || 0) + 1;
    }

    writeData(data);

    res.json({ success: true });
});

// 获取金句推荐
app.get('/api/golden-sentences', (req, res) => {
    const data = readData();

    // 计算热度分数：点赞数 * 2 + 浏览数
    const answersWithScore = data.answers.map(answer => {
        const question = data.questions.find(q => q.id === answer.questionId);
        const score = (answer.likes || 0) * 2 + (question?.views || 0);

        return {
            ...answer,
            score,
            questionTitle: question?.title || '',
            views: question?.views || 0
        };
    });

    // 获取今日最热的3条回答
    const topAnswers = answersWithScore
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(a => ({
            content: a.content,
            likes: a.likes || 0,
            views: a.views,
            questionId: a.questionId
        }));

    res.json({
        success: true,
        sentences: topAnswers
    });
});

// 搜索
app.get('/api/search', (req, res) => {
    const { q } = req.query;
    const data = readData();

    if (!q) {
        res.json({ success: true, results: [] });
        return;
    }

    const keyword = q.toLowerCase();
    const results = [];

    // 搜索问题
    data.questions.forEach(question => {
        if (question.title.toLowerCase().includes(keyword) ||
            (question.description && question.description.toLowerCase().includes(keyword))) {
            results.push({
                type: 'question',
                ...question,
                answerCount: data.answers.filter(a => a.questionId === question.id).length
            });
        }
    });

    // 搜索回答
    data.answers.forEach(answer => {
        if (answer.content.toLowerCase().includes(keyword)) {
            const question = data.questions.find(q => q.id === answer.questionId);
            results.push({
                type: 'answer',
                ...answer,
                questionTitle: question?.title || '未知问题'
            });
        }
    });

    res.json({
        success: true,
        results
    });
});

// 导出数据（管理员）
app.get('/api/export', (req, res) => {
    const data = readData();

    // 移除敏感信息
    const exportData = {
        questions: data.questions,
        answers: data.answers,
        exportTime: new Date().toISOString()
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=export.json');
    res.send(JSON.stringify(exportData, null, 2));
});

// 初始化并启动服务器
initData();

app.listen(PORT, () => {
    console.log(`✓ 服务器已启动: http://localhost:${PORT}`);
    console.log(`✓ 数据文件: ${DATA_FILE}`);
    console.log(`\n默认账号：`);
    console.log(`  管理员 - admin / 123456`);
    console.log(`  普通用户 - user / 123456`);
});
