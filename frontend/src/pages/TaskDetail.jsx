import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tasksAPI, projectsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  Button, Modal, Input, Select, Textarea, Spinner, toast,
  Avatar, StatusBadge, PriorityBadge, ConfirmDialog
} from '../components/UI';
import { ChevronLeft, Edit2, Trash2, MessageCircle, Send } from 'lucide-react';
import { format, parseISO, isPast, formatDistanceToNow } from 'date-fns';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const load = async () => {
    try {
      const res = await tasksAPI.getOne(id);
      setTask(res.data.task);
      setComments(res.data.comments);
      // Load project members for assignment
      const proj = await projectsAPI.getOne(res.data.task.project_id);
      setMembers(proj.data.members);
    } catch (err) {
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setCommenting(true);
    try {
      const res = await tasksAPI.addComment(id, comment);
      setComments(prev => [...prev, res.data.comment]);
      setComment('');
    } catch {
      toast('Failed to add comment', 'error');
    } finally {
      setCommenting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await tasksAPI.delete(id);
      toast('Task deleted');
      navigate(-1);
    } catch {
      toast('Error deleting task', 'error');
    }
  };

  const canEdit = user?.role === 'admin' || task?.creator_id === user?.id || task?.assignee_id === user?.id;
  const canDelete = user?.role === 'admin' || task?.creator_id === user?.id;
  const isOverdue = task?.due_date && isPast(parseISO(task.due_date)) && task?.status !== 'done';

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={32} /></div>;
  if (!task) return null;

  return (
    <div className="page fade-in" style={{ maxWidth: 1000 }}>
      <button className="nav-item" style={{ marginBottom: 20 }} onClick={() => navigate(-1)}>
        <ChevronLeft size={16} /> Back
      </button>

      <div className="detail-layout">
        <div className="detail-main">
          {/* Task header */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, lineHeight: 1.3, flex: 1 }}>
                {task.title}
              </h1>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {canEdit && (
                  <Button variant="secondary" size="sm" onClick={() => setShowEdit(true)}>
                    <Edit2 size={13} /> Edit
                  </Button>
                )}
                {canDelete && (
                  <Button variant="danger" size="sm" onClick={() => setShowDelete(true)}>
                    <Trash2 size={13} />
                  </Button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              <span style={{
                fontSize: 11, padding: '3px 8px', borderRadius: 4, fontWeight: 500,
                background: task.project_color + '20', color: task.project_color,
              }}>{task.project_name}</span>
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <div style={{ marginBottom: 28 }}>
              <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600, marginBottom: 8 }}>Description</div>
              <div style={{ color: 'var(--text2)', lineHeight: 1.7, fontSize: 14, whiteSpace: 'pre-wrap' }}>
                {task.description}
              </div>
            </div>
          )}

          {/* Comments */}
          <div>
            <div className="section-title">
              <MessageCircle size={16} />
              Comments ({comments.length})
            </div>
            <div style={{ borderTop: '1px solid var(--border)', marginBottom: 16 }}>
              {comments.map(c => (
                <div key={c.id} className="comment">
                  <Avatar name={c.user_name} color={c.avatar_color} size="sm" />
                  <div className="comment-body">
                    <div className="comment-header">
                      <span className="comment-name">{c.user_name}</span>
                      <span className="comment-time">
                        {formatDistanceToNow(parseISO(c.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <div className="comment-text">{c.content}</div>
                  </div>
                </div>
              ))}
              {comments.length === 0 && (
                <div style={{ padding: '20px 0', color: 'var(--text3)', fontSize: 13 }}>No comments yet.</div>
              )}
            </div>

            <form onSubmit={handleComment} style={{ display: 'flex', gap: 10 }}>
              <Avatar name={user?.name} color={user?.avatar_color} size="sm" />
              <div style={{ flex: 1, position: 'relative' }}>
                <textarea
                  className="form-input form-textarea"
                  placeholder="Write a comment..."
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  rows={2}
                  style={{ paddingRight: 42, resize: 'none' }}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleComment(e); }}
                />
                <button type="submit" disabled={!comment.trim() || commenting}
                  style={{
                    position: 'absolute', right: 10, bottom: 10,
                    background: 'var(--accent)', border: 'none', borderRadius: 6,
                    color: '#fff', cursor: 'pointer', padding: '5px 7px',
                    opacity: !comment.trim() ? 0.4 : 1,
                  }}>
                  <Send size={13} />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="detail-sidebar">
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <DetailField label="Status">
                <StatusBadge status={task.status} />
              </DetailField>
              <DetailField label="Priority">
                <PriorityBadge priority={task.priority} />
              </DetailField>
              <DetailField label="Assignee">
                {task.assignee_name ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Avatar name={task.assignee_name} color={task.assignee_color} size="sm" />
                    <span style={{ fontSize: 13 }}>{task.assignee_name}</span>
                  </div>
                ) : <span style={{ color: 'var(--text3)', fontSize: 13 }}>Unassigned</span>}
              </DetailField>
              <DetailField label="Due Date">
                {task.due_date ? (
                  <span style={{ fontSize: 13, color: isOverdue ? 'var(--red)' : 'var(--text)' }}>
                    {format(parseISO(task.due_date), 'MMMM d, yyyy')}
                    {isOverdue && <span style={{ fontSize: 11, marginLeft: 6 }}>Overdue</span>}
                  </span>
                ) : <span style={{ color: 'var(--text3)', fontSize: 13 }}>No due date</span>}
              </DetailField>
              <DetailField label="Project">
                <span style={{ fontSize: 13 }}>{task.project_name}</span>
              </DetailField>
              <DetailField label="Created by">
                <span style={{ fontSize: 13 }}>{task.creator_name}</span>
              </DetailField>
              <DetailField label="Created">
                <span style={{ fontSize: 12, color: 'var(--text3)' }}>
                  {format(parseISO(task.created_at), 'MMM d, yyyy')}
                </span>
              </DetailField>
            </div>
          </div>
        </div>
      </div>

      {showEdit && (
        <EditTaskModal
          isOpen
          onClose={() => setShowEdit(false)}
          task={task}
          members={members}
          onUpdated={(t) => { setTask(t); setShowEdit(false); }}
        />
      )}

      <ConfirmDialog
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Delete Task"
        message="Are you sure you want to delete this task? This cannot be undone."
        danger
      />
    </div>
  );
}

function DetailField({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, marginBottom: 5 }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function EditTaskModal({ isOpen, onClose, task, members, onUpdated }) {
  const [form, setForm] = useState({
    title: task.title, description: task.description || '',
    status: task.status, priority: task.priority,
    assignee_id: task.assignee_id || '', due_date: task.due_date || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.assignee_id) payload.assignee_id = null;
      if (!payload.due_date) payload.due_date = null;
      const res = await tasksAPI.update(task.id, payload);
      toast('Task updated!');
      onUpdated(res.data.task);
    } catch {
      toast('Error updating task', 'error');
    } finally {
      setLoading(false);
    }
  };

  const u = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Task">
      <form onSubmit={handleSubmit}>
        <Input label="Title" value={form.title} onChange={u('title')} required />
        <Textarea label="Description" value={form.description} onChange={u('description')} rows={4} />
        <div className="grid-2">
          <Select label="Status" value={form.status} onChange={u('status')}>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="done">Done</option>
          </Select>
          <Select label="Priority" value={form.priority} onChange={u('priority')}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
        </div>
        <div className="grid-2">
          <Select label="Assignee" value={form.assignee_id} onChange={u('assignee_id')}>
            <option value="">Unassigned</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          <Input label="Due Date" type="date" value={form.due_date} onChange={u('due_date')} />
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
}
