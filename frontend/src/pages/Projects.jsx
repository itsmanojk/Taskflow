import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Button, Modal, Input, Textarea, EmptyState, Spinner, toast } from '../components/UI';
import { Plus, FolderKanban } from 'lucide-react';

const COLORS = ['#7c6aff', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#38bdf8', '#8b5cf6'];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const load = () => {
    projectsAPI.getAll()
      .then(r => setProjects(r.data.projects))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={32} /></div>;

  return (
    <div className="page fade-in">
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Project
          </Button>
        )}
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={40} />}
          title="No projects yet"
          description={user?.role === 'admin' ? 'Create your first project to get started.' : 'You haven\'t been added to any projects yet.'}
          action={user?.role === 'admin' && <Button onClick={() => setShowCreate(true)}><Plus size={16} /> Create Project</Button>}
        />
      ) : (
        <div className="grid-auto">
          {projects.map(p => (
            <ProjectCard key={p.id} project={p} onClick={() => navigate(`/projects/${p.id}`)} />
          ))}
        </div>
      )}

      <CreateProjectModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(p) => { setProjects(prev => [p, ...prev]); setShowCreate(false); }}
      />
    </div>
  );
}

function ProjectCard({ project, onClick }) {
  const pct = project.task_count > 0 ? Math.round((project.done_count / project.task_count) * 100) : 0;
  return (
    <div className="project-card" onClick={onClick}>
      <div className="project-color-bar" style={{ background: project.color }} />
      <div className="project-name">{project.name}</div>
      {project.description && <div className="project-desc">{project.description}</div>}
      <div className="project-stats">
        <span className="project-stat"><strong>{project.task_count}</strong> tasks</span>
        <span className="project-stat"><strong>{project.member_count}</strong> members</span>
        <span className="project-stat"><strong>{pct}%</strong> done</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%`, background: project.color }} />
      </div>
      {project.owner_name && (
        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text3)' }}>
          Owner: {project.owner_name}
        </div>
      )}
    </div>
  );
}

function CreateProjectModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', color: '#7c6aff' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await projectsAPI.create(form);
      toast('Project created!');
      onCreated(res.data.project);
      setForm({ name: '', description: '', color: '#7c6aff' });
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Error creating project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Project">
      <form onSubmit={handleSubmit}>
        {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
        <Input
          label="Project Name"
          placeholder="e.g. Website Redesign"
          value={form.name}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          required
        />
        <Textarea
          label="Description (optional)"
          placeholder="What is this project about?"
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          rows={3}
        />
        <div className="form-field">
          <label className="form-label">Project Color</label>
          <div className="color-picker">
            {COLORS.map(c => (
              <div
                key={c}
                className={`color-swatch ${form.color === c ? 'selected' : ''}`}
                style={{ background: c }}
                onClick={() => setForm(f => ({ ...f, color: c }))}
              />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Create Project</Button>
        </div>
      </form>
    </Modal>
  );
}
