const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/users', require('./routes/users'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Serve frontend
const possibleDist = [
  path.join(__dirname, 'dist'),
  path.join(__dirname, '../frontend/dist'),
];
let distPath = null;
for (const p of possibleDist) {
  try { require('fs').accessSync(p); distPath = p; break; } catch {}
}
if (distPath) {
  console.log(`📦 Serving frontend from: ${distPath}`);
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
} else {
  app.get('/', (_req, res) => res.json({ message: 'TaskFlow API' }));
}

db.initDatabase().then(() => {
  app.listen(PORT, () => console.log(`🚀 TaskFlow server running on port ${PORT}`));
}).catch(err => { console.error('DB init failed:', err); process.exit(1); });

module.exports = app;
