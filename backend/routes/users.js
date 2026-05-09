const express = require('express');
const db = require('../database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/users - List all users (admin only)
router.get('/', authenticate, requireAdmin, (req, res) => {
  try {
    const users = db.prepare(
      'SELECT id, name, email, role, avatar_color, created_at FROM users ORDER BY created_at DESC'
    ).all();
    res.json({ users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/search?q= - Search users by name or email
router.get('/search', authenticate, (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.status(400).json({ error: 'Query must be at least 2 characters' });

  try {
    const users = db.prepare(`
      SELECT id, name, email, avatar_color
      FROM users
      WHERE email LIKE ? OR name LIKE ?
      LIMIT 10
    `).all(`%${q}%`, `%${q}%`);
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
