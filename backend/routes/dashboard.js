const express = require('express');
const db = require('../database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard - Dashboard stats
router.get('/', authenticate, (req, res) => {
  try {
    let stats = {};

    if (req.user.role === 'admin') {
      // Global admin dashboard
      stats = {
        totalProjects: db.prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'active'").get().c,
        totalTasks: db.prepare("SELECT COUNT(*) as c FROM tasks").get().c,
        totalUsers: db.prepare("SELECT COUNT(*) as c FROM users").get().c,
        doneTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status = 'done'").get().c,
        inProgressTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status = 'in_progress'").get().c,
        overdueTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE due_date < DATE('now') AND status != 'done'").get().c,
        reviewTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status = 'review'").get().c,
      };

      stats.recentTasks = db.prepare(`
        SELECT t.*, u.name as assignee_name, u.avatar_color as assignee_color, p.name as project_name, p.color as project_color
        FROM tasks t
        LEFT JOIN users u ON t.assignee_id = u.id
        JOIN projects p ON t.project_id = p.id
        ORDER BY t.created_at DESC LIMIT 8
      `).all();

      stats.projectSummaries = db.prepare(`
        SELECT p.id, p.name, p.color,
          COUNT(t.id) as total_tasks,
          SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) as done_tasks,
          SUM(CASE WHEN t.due_date < DATE('now') AND t.status != 'done' THEN 1 ELSE 0 END) as overdue_tasks
        FROM projects p
        LEFT JOIN tasks t ON t.project_id = p.id
        WHERE p.status = 'active'
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT 6
      `).all();
    } else {
      // Member dashboard
      stats = {
        myProjects: db.prepare("SELECT COUNT(*) as c FROM project_members WHERE user_id = ?").get(req.user.id).c,
        myTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE assignee_id = ?").get(req.user.id).c,
        myDoneTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE assignee_id = ? AND status = 'done'").get(req.user.id).c,
        myOverdueTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE assignee_id = ? AND due_date < DATE('now') AND status != 'done'").get(req.user.id).c,
        myInProgressTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE assignee_id = ? AND status = 'in_progress'").get(req.user.id).c,
        myReviewTasks: db.prepare("SELECT COUNT(*) as c FROM tasks WHERE assignee_id = ? AND status = 'review'").get(req.user.id).c,
      };

      stats.recentTasks = db.prepare(`
        SELECT t.*, u.name as assignee_name, u.avatar_color as assignee_color, p.name as project_name, p.color as project_color
        FROM tasks t
        LEFT JOIN users u ON t.assignee_id = u.id
        JOIN projects p ON t.project_id = p.id
        WHERE t.assignee_id = ? OR t.creator_id = ?
        ORDER BY t.updated_at DESC LIMIT 8
      `).all(req.user.id, req.user.id);

      stats.projectSummaries = db.prepare(`
        SELECT p.id, p.name, p.color, pm.role as my_role,
          COUNT(t.id) as total_tasks,
          SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) as done_tasks,
          SUM(CASE WHEN t.assignee_id = ? THEN 1 ELSE 0 END) as my_task_count
        FROM projects p
        JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
        LEFT JOIN tasks t ON t.project_id = p.id
        WHERE p.status = 'active'
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT 6
      `).all(req.user.id, req.user.id);
    }

    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


module.exports = router;
