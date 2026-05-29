const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'express-vue-note-secret-key';

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const db = new Database(path.join(__dirname, 'note.db'));
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    category TEXT DEFAULT 'default',
    tags TEXT DEFAULT '[]',
    is_pinned INTEGER DEFAULT 0,
    is_archived INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Create default users
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
if (!adminExists) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, email, password, is_admin) VALUES (?, ?, ?, ?)').run('admin', 'admin@example.com', hashedPassword, 1);
  console.log('✅ Admin user created (admin/admin123)');
}

const testExists = db.prepare('SELECT id FROM users WHERE username = ?').get('testuser');
if (!testExists) {
  const hashedPassword = bcrypt.hashSync('test123', 10);
  const result = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run('testuser', 'test@example.com', hashedPassword);
  
  // Create sample notes
  const sampleNotes = [
    { 
      title: '欢迎使用 Note App', 
      content: '# 欢迎使用 Note App 🎉\n\n这是一个功能强大的笔记应用，支持 **Markdown** 语法。\n\n## 功能特点\n\n- 📝 Markdown 编辑器\n- 🏷️ 标签管理\n- 📁 分类整理\n- 📌 置顶笔记\n- 🔍 快速搜索\n\n## Markdown 语法示例\n\n### 代码块\n\n```javascript\nconsole.log("Hello World!");\n```\n\n### 列表\n\n1. 第一项\n2. 第二项\n3. 第三项\n\n### 引用\n\n> 这是一段引用文字\n\n祝您使用愉快！', 
      category: 'default',
      tags: '["欢迎","教程"]',
      is_pinned: 1
    },
    { 
      title: 'JavaScript 学习笔记', 
      content: '# JavaScript 基础\n\n## 变量声明\n\n```javascript\nconst name = "Note App";\nlet version = 1.0;\n```\n\n## 箭头函数\n\n```javascript\nconst add = (a, b) => a + b;\n```\n\n## 解构赋值\n\n```javascript\nconst { name, age } = user;\nconst [first, second] = array;\n```', 
      category: '学习',
      tags: '["JavaScript","编程"]'
    },
    { 
      title: '待办事项', 
      content: '# 待办事项\n\n- [x] 完成项目初始化\n- [x] 实现用户认证\n- [ ] 添加更多功能\n- [ ] 优化性能\n\n## 优先级\n\n1. **高**: 安全性优化\n2. **中**: UI 改进\n3. **低**: 文档完善', 
      category: '工作',
      tags: '["待办","工作"]'
    },
  ];
  
  const insertNote = db.prepare('INSERT INTO notes (user_id, title, content, category, tags, is_pinned) VALUES (?, ?, ?, ?, ?, ?)');
  for (const note of sampleNotes) {
    insertNote.run(result.lastInsertRowid, note.title, note.content, note.category, note.tags, note.is_pinned || 0);
  }
  
  console.log('✅ Test user created (testuser/test123)');
  console.log('✅ Sample notes created');
}

// Auth middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: '未登录' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: '登录已过期' });
  }
};

const adminMiddleware = (req, res, next) => {
  if (!req.user.is_admin) {
    return res.status(403).json({ error: '权限不足' });
  }
  next();
};

// Routes - Auth
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  
  if (!user.is_active) {
    return res.status(401).json({ error: '账户已被禁用' });
  }
  
  const token = jwt.sign(
    { id: user.id, username: user.username, email: user.email, is_admin: user.is_admin },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  
  res.json({ token, user: { id: user.id, username: user.username, email: user.email, is_admin: user.is_admin } });
});

app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;
  
  if (password.length < 6) {
    return res.status(400).json({ error: '密码长度至少6位' });
  }
  
  const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
  if (existing) {
    return res.status(400).json({ error: '用户名或邮箱已存在' });
  }
  
  const hashedPassword = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(username, email, hashedPassword);
  
  const token = jwt.sign(
    { id: result.lastInsertRowid, username, email, is_admin: 0 },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  
  res.json({ token, user: { id: result.lastInsertRowid, username, email, is_admin: 0 } });
});

app.get('/api/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, username, email, is_admin, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

// Routes - Notes
app.get('/api/notes', authMiddleware, (req, res) => {
  const { category, search, tag, archived } = req.query;
  let query = 'SELECT * FROM notes WHERE user_id = ?';
  const params = [req.user.id];
  
  if (category && category !== 'all') {
    query += ' AND category = ?';
    params.push(category);
  }
  
  if (search) {
    query += ' AND (title LIKE ? OR content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  if (tag) {
    query += ' AND tags LIKE ?';
    params.push(`%${tag}%`);
  }
  
  if (archived === 'true') {
    query += ' AND is_archived = 1';
  } else {
    query += ' AND is_archived = 0';
  }
  
  query += ' ORDER BY is_pinned DESC, updated_at DESC';
  
  const notes = db.prepare(query).all(...params);
  notes.forEach(note => {
    note.tags = JSON.parse(note.tags || '[]');
  });
  
  res.json({ notes });
});

app.get('/api/notes/:id', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) {
    return res.status(404).json({ error: '笔记不存在' });
  }
  note.tags = JSON.parse(note.tags || '[]');
  res.json({ note });
});

app.post('/api/notes', authMiddleware, (req, res) => {
  const { title, content, category, tags } = req.body;
  const result = db.prepare('INSERT INTO notes (user_id, title, content, category, tags) VALUES (?, ?, ?, ?, ?)').run(
    req.user.id, title, content || '', category || 'default', JSON.stringify(tags || [])
  );
  
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  note.tags = JSON.parse(note.tags || '[]');
  res.json({ note });
});

app.put('/api/notes/:id', authMiddleware, (req, res) => {
  const { title, content, category, tags, is_pinned, is_archived } = req.body;
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  
  if (!note) {
    return res.status(404).json({ error: '笔记不存在' });
  }
  
  db.prepare('UPDATE notes SET title = ?, content = ?, category = ?, tags = ?, is_pinned = ?, is_archived = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    title ?? note.title,
    content ?? note.content,
    category ?? note.category,
    JSON.stringify(tags ?? JSON.parse(note.tags || '[]')),
    is_pinned ?? note.is_pinned,
    is_archived ?? note.is_archived,
    req.params.id
  );
  
  const updated = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  updated.tags = JSON.parse(updated.tags || '[]');
  res.json({ note: updated });
});

app.delete('/api/notes/:id', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) {
    return res.status(404).json({ error: '笔记不存在' });
  }
  
  db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.post('/api/notes/:id/pin', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT is_pinned FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) {
    return res.status(404).json({ error: '笔记不存在' });
  }
  
  db.prepare('UPDATE notes SET is_pinned = ? WHERE id = ?').run(note.is_pinned ? 0 : 1, req.params.id);
  res.json({ is_pinned: !note.is_pinned });
});

app.post('/api/notes/:id/archive', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT is_archived FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) {
    return res.status(404).json({ error: '笔记不存在' });
  }
  
  db.prepare('UPDATE notes SET is_archived = ? WHERE id = ?').run(note.is_archived ? 0 : 1, req.params.id);
  res.json({ is_archived: !note.is_archived });
});

// Routes - Categories
app.get('/api/categories', authMiddleware, (req, res) => {
  const categories = db.prepare('SELECT DISTINCT category FROM notes WHERE user_id = ?').all(req.user.id);
  res.json({ categories: categories.map(c => c.category) });
});

// Routes - Users (Admin)
app.get('/api/users', authMiddleware, (req, res) => {
  if (!req.user.is_admin) {
    return res.status(403).json({ error: '权限不足' });
  }
  const users = db.prepare('SELECT id, username, email, is_admin, is_active, created_at FROM users ORDER BY created_at DESC').all();
  res.json({ users });
});

app.put('/api/users/:id', authMiddleware, (req, res) => {
  if (!req.user.is_admin) {
    return res.status(403).json({ error: '权限不足' });
  }
  
  const { username, email, password, is_admin, is_active } = req.body;
  
  if (password) {
    const hashedPassword = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET username = ?, email = ?, password = ?, is_admin = ?, is_active = ? WHERE id = ?').run(
      username, email, hashedPassword, is_admin ? 1 : 0, is_active ? 1 : 0, req.params.id
    );
  } else {
    db.prepare('UPDATE users SET username = ?, email = ?, is_admin = ?, is_active = ? WHERE id = ?').run(
      username, email, is_admin ? 1 : 0, is_active ? 1 : 0, req.params.id
    );
  }
  
  res.json({ success: true });
});

app.delete('/api/users/:id', authMiddleware, (req, res) => {
  if (!req.user.is_admin) {
    return res.status(403).json({ error: '权限不足' });
  }
  
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ error: '不能删除自己' });
  }
  
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 API Server running at http://localhost:${PORT}`);
});

module.exports = app;
