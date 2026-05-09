import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tasksAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Spinner, EmptyState, StatusBadge, PriorityBadge, Avatar, Button } from '../components/UI';
import { CheckSquare, AlertTriangle } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';

const STATUS_FILTERS = ['all', 'todo', 'in_progress', 'review', 'done'];
const PRIORITY_FILTERS = ['all', 'urgent', 'high', 'medium', 'low'];

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showMine, setShowMine] = useState(false);
  const [showOverdue, setShowOverdue] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (statusFilter !== 'all') params.status = statusFilter;
    if (priorityFilter !== 'all') params.priority = priorityFilter;
    if (showMine) params.my_tasks = true;
    if (showOverdue) params.overdue = true;

    tasksAPI.getAll(params)
      .then(r => setTasks(r.data.tasks))
      .finally(() => setLoading(false));
  }, [statusFilter, priorityFilter, showMine, showOverdue]);

  const STATUS_LABEL = { all: 'All', todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done' };
  const PRIORITY_LABEL = { all: 'All', urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' };

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <p className="page-subtitle">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
      </div>

      {/* Filters */}
      <div className="section">
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Status</div>
          <div className="filter-row">
            {STATUS_FILTERS.map(s => (
              <button key={s} className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}>
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Priority</div>
            <div className="filter-row">
              {PRIORITY_FILTERS.map(p => (
                <button key={p} className={`filter-chip ${priorityFilter === p ? 'active' : ''}`}
                  onClick={() => setPriorityFilter(p)}>
                  {PRIORITY_LABEL[p]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Quick Filters</div>
            <div className="filter-row">
              <button className={`filter-chip ${showMine ? 'active' : ''}`} onClick={() => setShowMine(!showMine)}>
                My Tasks
              </button>
              <button className={`filter-chip ${showOverdue ? 'active' : ''}`}
                style={showOverdue ? { borderColor: 'rgba(255,92,122,0.3)', background: 'var(--red-bg)', color: 'var(--red)' } : {}}
                onClick={() => setShowOverdue(!showOverdue)}>
                <AlertTriangle size={11} /> Overdue
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={28} /></div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare size={40} />}
          title="No tasks found"
          description="Try adjusting your filters"
        />
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Project</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th>Due Date</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(task => {
              const overdue = task.due_date && isPast(parseISO(task.due_date)) && task.status !== 'done';
              return (
                <tr key={task.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tasks/${task.id}`)}>
                  <td>
                    <div style={{ fontWeight: 500, maxWidth: 300 }} className="truncate">{task.title}</div>
                    {task.description && (
                      <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }} className="truncate">
                        {task.description}
                      </div>
                    )}
                  </td>
                  <td>
                    <span style={{
                      fontSize: 11, padding: '2px 7px', borderRadius: 4, fontWeight: 500,
                      background: task.project_color + '20', color: task.project_color,
                    }}>{task.project_name}</span>
                  </td>
                  <td><StatusBadge status={task.status} /></td>
                  <td><PriorityBadge priority={task.priority} /></td>
                  <td>
                    {task.assignee_name ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Avatar name={task.assignee_name} color={task.assignee_color} size="sm" />
                        <span style={{ fontSize: 13 }}>{task.assignee_name}</span>
                      </div>
                    ) : <span style={{ color: 'var(--text3)' }}>—</span>}
                  </td>
                  <td style={{ color: overdue ? 'var(--red)' : 'var(--text2)', fontSize: 13 }}>
                    {task.due_date ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {overdue && <AlertTriangle size={11} />}
                        {format(parseISO(task.due_date), 'MMM d, yyyy')}
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
