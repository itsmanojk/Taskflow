const jwt = require('jsonwebtoken');
const db = require('../database');

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow-super-secret-key-change-in-production';

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, role, avatar_color FROM users WHERE id = ?').get(decoded.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
}

function requireProjectAccess(role = 'member') {
  return (req, res, next) => {
    const projectId = req.params.projectId || req.params.id || req.body.project_id;
    if (!projectId) return res.status(400).json({ error: 'Project ID required' });
    if (req.user.role === 'admin') return next();
    const membership = db.prepare(
      'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
    ).get(projectId, req.user.id);
    if (!membership) return res.status(403).json({ error: 'Not a project member' });
    if (role === 'admin' && membership.role !== 'admin') return res.status(403).json({ error: 'Project admin access required' });
    req.projectRole = membership.role;
    next();
  };
}

module.exports = { authenticate, requireAdmin, requireProjectAccess, JWT_SECRET };
