const express = require('express');
const { body, query, validationResult } = require('express-validator');
const db = require('../database');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

const router = express.Router();

// Helper to check task access
function getTaskWithAccess(taskId, userId, userRole) {
  const task = db.prepare(`
    SELECT t.*, 
      u1.name as assignee_name, u1.avatar_color as assignee_color,
      u2.name as creator_name,
      p.name as project_name, p.color as project_color
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.creator_id = u2.id
    JOIN projects p ON t.project_id = p.id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return null;

  if (userRole === 'admin') return task;

  const membership = db.prepare(
    'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(task.project_id, userId);

  return membership ? task : null;
}

// GET /api/tasks - Get tasks (with filters)
router.get('/', authenticate, [
  query('project_id').optional().isInt(),
  query('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  query('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  query('assignee_id').optional().isInt(),
  query('overdue').optional().isBoolean(),
  query('my_tasks').optional().isBoolean(),
], (req, res) => {
  const { project_id, status, priority, assignee_id, overdue, my_tasks } = req.query;

  try {
    let whereConditions = [];
    let params = [];

    // Non-admins can only see tasks in their projects
    if (req.user.role !== 'admin') {
      whereConditions.push(`t.project_id IN (
        SELECT project_id FROM project_members WHERE user_id = ?
      )`);
      params.push(req.user.id);
    }

    if (project_id) { whereConditions.push('t.project_id = ?'); params.push(project_id); }
    if (status) { whereConditions.push('t.status = ?'); params.push(status); }
    if (priority) { whereConditions.push('t.priority = ?'); params.push(priority); }
    if (assignee_id) { whereConditions.push('t.assignee_id = ?'); params.push(assignee_id); }
    if (my_tasks === 'true') { whereConditions.push('t.assignee_id = ?'); params.push(req.user.id); }
    if (overdue === 'true') {
      whereConditions.push(`t.due_date < DATE('now') AND t.status != 'done'`);
    }

    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const tasks = db.prepare(`
      SELECT t.*,
        u1.name as assignee_name, u1.avatar_color as assignee_color,
        u2.name as creator_name,
        p.name as project_name, p.color as project_color
      FROM tasks t
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      LEFT JOIN users u2 ON t.creator_id = u2.id
      JOIN projects p ON t.project_id = p.id
      ${whereClause}
      ORDER BY 
        CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
        t.due_date ASC NULLS LAST,
        t.created_at DESC
    `).all(...params);

    res.json({ tasks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tasks - Create task
router.post('/', authenticate, [
  body('title').trim().notEmpty().isLength({ min: 2, max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('project_id').isInt({ min: 1 }),
  body('assignee_id').optional().isInt({ min: 1 }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('due_date').optional().isDate(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { title, description, project_id, assignee_id, priority = 'medium', status = 'todo', due_date } = req.body;

  try {
    // Check project membership
    if (req.user.role !== 'admin') {
      const membership = db.prepare(
        'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?'
      ).get(project_id, req.user.id);
      if (!membership) return res.status(403).json({ error: 'Not a project member' });
    }

    // Validate assignee is a project member
    if (assignee_id) {
      const assigneeMembership = db.prepare(
        'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?'
      ).get(project_id, assignee_id);
      if (!assigneeMembership && req.user.role !== 'admin') {
        return res.status(400).json({ error: 'Assignee is not a project member' });
      }
    }

    const result = db.prepare(`
      INSERT INTO tasks (title, description, project_id, assignee_id, creator_id, priority, status, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, description || null, project_id, assignee_id || null, req.user.id, priority, status, due_date || null);

    const task = db.prepare(`
      SELECT t.*, u1.name as assignee_name, u1.avatar_color as assignee_color,
        u2.name as creator_name, p.name as project_name, p.color as project_color
      FROM tasks t
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      LEFT JOIN users u2 ON t.creator_id = u2.id
      JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ task });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/tasks/:id - Get single task
router.get('/:id', authenticate, (req, res) => {
  try {
    const task = getTaskWithAccess(req.params.id, req.user.id, req.user.role);
    if (!task) return res.status(404).json({ error: 'Task not found or access denied' });

    const comments = db.prepare(`
      SELECT tc.*, u.name as user_name, u.avatar_color
      FROM task_comments tc
      JOIN users u ON tc.user_id = u.id
      WHERE tc.task_id = ?
      ORDER BY tc.created_at ASC
    `).all(req.params.id);

    res.json({ task, comments });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/tasks/:id - Update task
router.put('/:id', authenticate, [
  body('title').optional().trim().isLength({ min: 2, max: 200 }),
  body('description').optional().trim(),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee_id').optional(),
  body('due_date').optional(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const task = getTaskWithAccess(req.params.id, req.user.id, req.user.role);
    if (!task) return res.status(404).json({ error: 'Task not found or access denied' });

    // Members can only update their own tasks or tasks assigned to them
    if (req.user.role !== 'admin') {
      const membership = db.prepare(
        'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
      ).get(task.project_id, req.user.id);

      if (!membership) return res.status(403).json({ error: 'Access denied' });

      // Members can update status only for tasks assigned to them
      // Project admins can update anything
      if (membership.role !== 'admin' && task.creator_id !== req.user.id && task.assignee_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only update tasks you created or are assigned to' });
      }
    }

    const { title, description, status, priority, assignee_id, due_date } = req.body;
    const updates = [];
    const values = [];

    if (title) { updates.push('title = ?'); values.push(title); }
    if (description !== undefined) { updates.push('description = ?'); values.push(description); }
    if (status) { updates.push('status = ?'); values.push(status); }
    if (priority) { updates.push('priority = ?'); values.push(priority); }
    if (assignee_id !== undefined) { updates.push('assignee_id = ?'); values.push(assignee_id || null); }
    if (due_date !== undefined) { updates.push('due_date = ?'); values.push(due_date || null); }

    if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(req.params.id);

    db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const updated = db.prepare(`
      SELECT t.*, u1.name as assignee_name, u1.avatar_color as assignee_color,
        u2.name as creator_name, p.name as project_name, p.color as project_color
      FROM tasks t
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      LEFT JOIN users u2 ON t.creator_id = u2.id
      JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `).get(req.params.id);

    res.json({ task: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', authenticate, (req, res) => {
  try {
    const task = getTaskWithAccess(req.params.id, req.user.id, req.user.role);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (req.user.role !== 'admin' && task.creator_id !== req.user.id) {
      const membership = db.prepare(
        'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
      ).get(task.project_id, req.user.id);
      if (!membership || membership.role !== 'admin') {
        return res.status(403).json({ error: 'Only task creator or project admin can delete tasks' });
      }
    }

    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tasks/:id/comments
router.post('/:id/comments', authenticate, [
  body('content').trim().notEmpty().isLength({ max: 1000 }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const task = getTaskWithAccess(req.params.id, req.user.id, req.user.role);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const result = db.prepare(
      'INSERT INTO task_comments (task_id, user_id, content) VALUES (?, ?, ?)'
    ).run(req.params.id, req.user.id, req.body.content);

    const comment = db.prepare(`
      SELECT tc.*, u.name as user_name, u.avatar_color
      FROM task_comments tc JOIN users u ON tc.user_id = u.id
      WHERE tc.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ comment });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
