import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Spinner, StatusBadge, PriorityBadge, Avatar, EmptyState } from '../components/UI';
import { format, parseISO, isPast } from 'date-fns';
import { CheckSquare, Clock, AlertTriangle, FolderKanban, Users, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    dashboardAPI.get()
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
      <Spinner size={32} />
    </div>
  );

  const isAdmin = user?.role === 'admin';

  const stats = isAdmin
    ? [
        { label: 'Active Projects', value: data.totalProjects, icon: <FolderKanban size={18} />, color: 'var(--accent)' },
        { label: 'Total Tasks', value: data.totalTasks, icon: <CheckSquare size={18} />, color: 'var(--blue)' },
        { label: 'In Progress', value: data.inProgressTasks, icon: <TrendingUp size={18} />, color: 'var(--yellow)' },
        { label: 'In Review', value: data.reviewTasks, icon: <Clock size={18} />, color: 'var(--orange)' },
        { label: 'Completed', value: data.doneTasks, icon: <CheckSquare size={18} />, color: 'var(--green)' },
        { label: 'Overdue', value: data.overdueTasks, icon: <AlertTriangle size={18} />, color: 'var(--red)' },
        { label: 'Team Members', value: data.totalUsers, icon: <Users size={18} />, color: 'var(--text2)' },
      ]
    : [
        { label: 'My Projects', value: data.myProjects, icon: <FolderKanban size={18} />, color: 'var(--accent)' },
        { label: 'My Tasks', value: data.myTasks, icon: <CheckSquare size={18} />, color: 'var(--blue)' },
        { label: 'In Progress', value: data.myInProgressTasks, icon: <TrendingUp size={18} />, color: 'var(--yellow)' },
        { label: 'In Review', value: data.myReviewTasks, icon: <Clock size={18} />, color: 'var(--orange)' },
        { label: 'Completed', value: data.myDoneTasks, icon: <CheckSquare size={18} />, color: 'var(--green)' },
        { label: 'Overdue', value: data.myOverdueTasks, icon: <AlertTriangle size={18} />, color: 'var(--red)' },
      ];

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">
          Good {getGreeting()}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="page-subtitle">Here's what's happening across your workspace.</p>
      </div>

      <div className="stats-grid">
        {stats.map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: s.color }}>{s.icon}</span>
              {s.label}
            </div>
            <div className="stat-value" style={{ color: s.color }}>{s.value ?? 0}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {/* Recent Tasks */}
        <div>
          <div className="section-title">
            <CheckSquare size={16} /> Recent Tasks
          </div>
          {data.recentTasks?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.recentTasks.map(task => (
                <TaskRow key={task.id} task={task} onClick={() => navigate(`/tasks/${task.id}`)} />
              ))}
            </div>
          ) : (
            <EmptyState title="No tasks yet" description="Tasks will appear here" />
          )}
        </div>

        {/* Project Summaries */}
        <div>
          <div className="section-title">
            <FolderKanban size={16} /> Projects
          </div>
          {data.projectSummaries?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.projectSummaries.map(p => (
                <ProjectRow key={p.id} project={p} onClick={() => navigate(`/projects/${p.id}`)} />
              ))}
            </div>
          ) : (
            <EmptyState title="No projects" description="Projects will appear here" />
          )}
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task, onClick }) {
  const isOverdue = task.due_date && isPast(parseISO(task.due_date)) && task.status !== 'done';
  return (
    <div className="task-card" onClick={onClick}>
      <div className="task-card-header">
        <div className="task-title truncate">{task.title}</div>
        <StatusBadge status={task.status} />
      </div>
      <div className="task-meta">
        <span className="task-project" style={{ background: task.project_color + '20', color: task.project_color }}>
          {task.project_name}
        </span>
        <PriorityBadge priority={task.priority} />
        {task.due_date && (
          <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
            <Clock size={11} /> {format(parseISO(task.due_date), 'MMM d')}
          </span>
        )}
        {task.assignee_name && (
          <span className="task-assignee" style={{ marginLeft: 'auto' }}>
            <Avatar name={task.assignee_name} color={task.assignee_color} size="sm" />
            {task.assignee_name}
          </span>
        )}
      </div>
    </div>
  );
}

function ProjectRow({ project, onClick }) {
  const pct = project.total_tasks > 0
    ? Math.round((project.done_tasks / project.total_tasks) * 100)
    : 0;
  return (
    <div className="card card-hoverable" style={{ padding: '14px 16px', cursor: 'pointer' }} onClick={onClick}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: project.color }} />
        <span style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{project.name}</span>
        <span style={{ fontSize: 12, color: 'var(--text3)' }}>{pct}%</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%`, background: project.color }} />
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
        <span className="project-stat">{project.total_tasks} tasks</span>
        {project.overdue_tasks > 0 && (
          <span className="project-stat" style={{ color: 'var(--red)' }}>
            {project.overdue_tasks} overdue
          </span>
        )}
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
