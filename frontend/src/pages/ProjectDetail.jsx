import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsAPI, tasksAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  Button, Modal, Input, Select, Textarea, EmptyState,
  Spinner, toast, Avatar, StatusBadge, PriorityBadge,
  ConfirmDialog, Badge
} from '../components/UI';
import { Plus, Settings, UserPlus, Trash2, ChevronLeft, MoreHorizontal } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';

const STATUSES = [
  { key: 'todo', label: 'To Do', color: 'var(--text3)' },
  { key: 'in_progress', label: 'In Progress', color: 'var(--blue)' },
  { key: 'review', label: 'Review', color: 'var(--yellow)' },
  { key: 'done', label: 'Done', color: 'var(--green)' },
];

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [taskStats, setTaskStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('board');
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const load = async () => {
    try {
      const [projRes, tasksRes] = await Promise.all([
        projectsAPI.getOne(id),
        tasksAPI.getAll({ project_id: id }),
      ]);
      setProject(projRes.data.project);
      setMembers(projRes.data.members);
      setTaskStats(projRes.data.taskStats);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      if (err.response?.status === 403) navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const isAdmin = user?.role === 'admin';
  const myMembership = members.find(m => m.id === user?.id);
  const canManage = isAdmin || myMembership?.project_role === 'admin';

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await tasksAPI.update(taskId, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === taskId ? res.data.task : t));
    } catch (err) {
      toast('Failed to update task', 'error');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await tasksAPI.delete(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      toast('Task deleted');
    } catch {
      toast('Failed to delete task', 'error');
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await projectsAPI.removeMember(id, userId);
      setMembers(prev => prev.filter(m => m.id !== userId));
      toast('Member removed');
    } catch (err) {
      toast(err.response?.data?.error || 'Error', 'error');
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={32} /></div>;
  if (!project) return null;

  return (
    <div className="page fade-in">
      {/* Header */}
      <div className="page-header">
        <button className="nav-item" style={{ marginBottom: 12 }} onClick={() => navigate('/projects')}>
          <ChevronLeft size={16} /> All Projects
        </button>
        <div className="page-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 14, height: 14, borderRadius: '50%', background: project.color }} />
            <h1 className="page-title">{project.name}</h1>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {canManage && (
              <>
                <Button variant="secondary" size="sm" onClick={() => setShowAddMember(true)}>
                  <UserPlus size={14} /> Add Member
                </Button>
                <Button size="sm" onClick={() => setShowCreateTask(true)}>
                  <Plus size={14} /> New Task
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowSettings(true)}>
                  <Settings size={14} />
                </Button>
              </>
            )}
            {!canManage && (
              <Button size="sm" onClick={() => setShowCreateTask(true)}>
                <Plus size={14} /> New Task
              </Button>
            )}
          </div>
        </div>
        {project.description && <p className="page-subtitle">{project.description}</p>}

        {/* Stats row */}
        <div style={{ display: 'flex', gap: 20, marginTop: 16, flexWrap: 'wrap' }}>
          {STATUSES.map(s => (
            <div key={s.key} style={{ display: 'flex', align: 'center', gap: 6, fontSize: 13 }}>
              <span style={{ color: s.color, fontWeight: 600 }}>{taskStats?.[s.key] || 0}</span>
              <span style={{ color: 'var(--text3)' }}>{s.label}</span>
            </div>
          ))}
          {taskStats?.overdue > 0 && (
            <div style={{ fontSize: 13 }}>
              <span style={{ color: 'var(--red)', fontWeight: 600 }}>{taskStats.overdue}</span>
              <span style={{ color: 'var(--text3)' }}> Overdue</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 20, marginBottom: 24, borderBottom: '1px solid var(--border)' }}>
        {['board', 'list', 'members'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: tab === t ? 'var(--accent)' : 'var(--text2)',
              fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: tab === t ? 600 : 400,
              padding: '8px 0', borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent',
              transition: 'all 0.15s', textTransform: 'capitalize',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Board View */}
      {tab === 'board' && (
        <div className="kanban-board">
          {STATUSES.map(status => {
            const colTasks = tasks.filter(t => t.status === status.key);
            return (
              <div key={status.key} className="kanban-column">
                <div className="kanban-col-header">
                  <span style={{ color: status.color }}>{status.label}</span>
                  <span className="kanban-col-count">{colTasks.length}</span>
                </div>
                <div className="kanban-tasks">
                  {colTasks.map(task => (
                    <KanbanCard
                      key={task.id}
                      task={task}
                      statuses={STATUSES}
                      canDelete={canManage || task.creator_id === user?.id}
                      onStatusChange={handleStatusChange}
                      onDelete={handleDeleteTask}
                      onClick={() => navigate(`/tasks/${task.id}`)}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {tab === 'list' && (
        <div>
          {tasks.length === 0 ? (
            <EmptyState title="No tasks" description="Create your first task for this project" />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task</th>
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
                      <td style={{ fontWeight: 500 }}>{task.title}</td>
                      <td><StatusBadge status={task.status} /></td>
                      <td><PriorityBadge priority={task.priority} /></td>
                      <td>
                        {task.assignee_name ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Avatar name={task.assignee_name} color={task.assignee_color} size="sm" />
                            <span style={{ fontSize: 13 }}>{task.assignee_name}</span>
                          </div>
                        ) : <span style={{ color: 'var(--text3)' }}>Unassigned</span>}
                      </td>
                      <td style={{ color: overdue ? 'var(--red)' : 'var(--text2)', fontSize: 13 }}>
                        {task.due_date ? format(parseISO(task.due_date), 'MMM d, yyyy') : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Members View */}
      {tab === 'members' && (
        <div>
          <div className="members-list">
            {members.map(m => (
              <div key={m.id} className="member-item">
                <Avatar name={m.name} color={m.avatar_color} />
                <div className="member-info">
                  <div className="member-name">{m.name}</div>
                  <div className="member-email">{m.email}</div>
                </div>
                <Badge variant={m.project_role === 'admin' ? 'admin' : 'member'}>{m.project_role}</Badge>
                {canManage && m.id !== user?.id && (
                  <div className="member-actions">
                    <Button variant="ghost" size="sm" onClick={() => handleRemoveMember(m.id)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {canManage && (
            <div style={{ marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setShowAddMember(true)}>
                <UserPlus size={15} /> Add Member
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateTaskModal
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        projectId={id}
        members={members}
        onCreated={(task) => { setTasks(prev => [task, ...prev]); setShowCreateTask(false); }}
      />

      <AddMemberModal
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
        projectId={id}
        onAdded={(m) => { setMembers(prev => [...prev, m]); setShowAddMember(false); }}
      />

      {showSettings && (
        <ProjectSettingsModal
          isOpen
          onClose={() => setShowSettings(false)}
          project={project}
          onUpdated={(p) => { setProject(p); setShowSettings(false); }}
          onDeleted={() => navigate('/projects')}
        />
      )}
    </div>
  );
}

function KanbanCard({ task, statuses, canDelete, onStatusChange, onDelete, onClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isOverdue = task.due_date && isPast(parseISO(task.due_date)) && task.status !== 'done';

  return (
    <div className="task-card" onClick={onClick}>
      <div className="task-card-header">
        <div className="task-title" style={{ flex: 1 }}>{task.title}</div>
        <button
          className="btn btn-ghost btn-sm btn-icon"
          style={{ padding: 4 }}
          onClick={e => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
        >
          <MoreHorizontal size={14} />
        </button>
      </div>

      {menuOpen && (
        <div
          style={{
            background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 8,
            padding: 6, zIndex: 10, display: 'flex', flexDirection: 'column', gap: 2,
          }}
          onClick={e => e.stopPropagation()}
        >
          {statuses.filter(s => s.key !== task.status).map(s => (
            <button key={s.key} className="nav-item" style={{ fontSize: 12, padding: '5px 8px' }}
              onClick={() => { onStatusChange(task.id, s.key); setMenuOpen(false); }}>
              Move to {s.label}
            </button>
          ))}
          {canDelete && (
            <button className="nav-item" style={{ fontSize: 12, padding: '5px 8px', color: 'var(--red)' }}
              onClick={() => { onDelete(task.id); setMenuOpen(false); }}>
              Delete
            </button>
          )}
        </div>
      )}

      <div className="task-meta">
        <PriorityBadge priority={task.priority} />
        {task.due_date && (
          <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
            {format(parseISO(task.due_date), 'MMM d')}
          </span>
        )}
        {task.assignee_name && (
          <span style={{ marginLeft: 'auto' }}>
            <Avatar name={task.assignee_name} color={task.assignee_color} size="sm" />
          </span>
        )}
      </div>
    </div>
  );
}

function CreateTaskModal({ isOpen, onClose, projectId, members, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', priority: 'medium', status: 'todo',
    assignee_id: '', due_date: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = { ...form, project_id: parseInt(projectId) };
      if (!payload.assignee_id) delete payload.assignee_id;
      if (!payload.due_date) delete payload.due_date;
      const res = await tasksAPI.create(payload);
      toast('Task created!');
      onCreated(res.data.task);
      setForm({ title: '', description: '', priority: 'medium', status: 'todo', assignee_id: '', due_date: '' });
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const u = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Task">
      <form onSubmit={handleSubmit}>
        {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
        <Input label="Title" placeholder="What needs to be done?" value={form.title} onChange={u('title')} required />
        <Textarea label="Description (optional)" placeholder="Add more details..." value={form.description} onChange={u('description')} rows={3} />
        <div className="grid-2">
          <Select label="Priority" value={form.priority} onChange={u('priority')}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
          <Select label="Status" value={form.status} onChange={u('status')}>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="done">Done</option>
          </Select>
        </div>
        <div className="grid-2">
          <Select label="Assign To" value={form.assignee_id} onChange={u('assignee_id')}>
            <option value="">Unassigned</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          <Input label="Due Date" type="date" value={form.due_date} onChange={u('due_date')} />
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Create Task</Button>
        </div>
      </form>
    </Modal>
  );
}

function AddMemberModal({ isOpen, onClose, projectId, onAdded }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await projectsAPI.addMember(projectId, { email, role });
      toast('Member added!');
      onAdded({ ...res.data.user, project_role: role });
      setEmail(''); setRole('member');
    } catch (err) {
      setError(err.response?.data?.error || 'Error adding member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Team Member" size="sm">
      <form onSubmit={handleSubmit}>
        {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
        <Input label="Email Address" type="email" placeholder="member@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
        <Select label="Project Role" value={role} onChange={e => setRole(e.target.value)}>
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </Select>
        <p style={{ fontSize: 12, color: 'var(--text3)' }}>User must have a TaskFlow account already.</p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Add Member</Button>
        </div>
      </form>
    </Modal>
  );
}

const COLORS = ['#7c6aff', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#38bdf8', '#8b5cf6'];

function ProjectSettingsModal({ isOpen, onClose, project, onUpdated, onDeleted }) {
  const [form, setForm] = useState({ name: project.name, description: project.description || '', color: project.color });
  const [loading, setLoading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await projectsAPI.update(project.id, form);
      toast('Project updated!');
      onUpdated(res.data.project);
    } catch {
      toast('Error updating project', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await projectsAPI.delete(project.id);
      toast('Project deleted');
      onDeleted();
    } catch {
      toast('Error deleting project', 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Project Settings">
      <form onSubmit={handleSubmit}>
        <Input label="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
        <Textarea label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
        <div className="form-field">
          <label className="form-label">Color</label>
          <div className="color-picker">
            {COLORS.map(c => (
              <div key={c} className={`color-swatch ${form.color === c ? 'selected' : ''}`}
                style={{ background: c }} onClick={() => setForm(f => ({ ...f, color: c }))} />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <Button type="button" variant="danger" onClick={() => setShowDelete(true)}>
            <Trash2 size={14} /> Delete Project
          </Button>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={loading}>Save Changes</Button>
          </div>
        </div>
      </form>
      <ConfirmDialog
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message="This will permanently delete the project and all its tasks. This action cannot be undone."
        danger
      />
    </Modal>
  );
}
