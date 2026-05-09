import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import { Button, Input, Avatar, Badge, toast } from '../components/UI';

const AVATAR_COLORS = [
  '#7c6aff', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#eab308', '#22c55e', '#14b8a6', '#38bdf8'
];

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', avatar_color: user?.avatar_color || '#7c6aff' });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.updateProfile(form);
      updateUser(res.data.user);
      toast('Profile updated!');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      toast('Failed to update profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page fade-in" style={{ maxWidth: 600 }}>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your profile and preferences</p>
      </div>

      <div className="card" style={{ padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <Avatar name={form.name || user?.name} color={form.avatar_color} size="lg" />
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600 }}>{user?.name}</div>
            <div style={{ color: 'var(--text2)', fontSize: 13, marginTop: 2 }}>{user?.email}</div>
            <div style={{ marginTop: 6 }}>
              <Badge variant={user?.role === 'admin' ? 'admin' : 'member'}>{user?.role}</Badge>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Input
            label="Display Name"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            required
          />

          <div className="form-field">
            <label className="form-label">Avatar Color</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {AVATAR_COLORS.map(c => (
                <div
                  key={c}
                  onClick={() => setForm(f => ({ ...f, avatar_color: c }))}
                  style={{
                    width: 36, height: 36, borderRadius: '50%', background: c,
                    cursor: 'pointer', transition: 'transform 0.15s',
                    border: form.avatar_color === c ? '3px solid #fff' : '3px solid transparent',
                    transform: form.avatar_color === c ? 'scale(1.1)' : 'scale(1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, color: '#fff', fontWeight: 700,
                    fontFamily: 'var(--font-display)',
                  }}
                >
                  {(form.name || user?.name || '?')[0].toUpperCase()}
                </div>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Email</label>
            <input className="form-input" value={user?.email} disabled style={{ opacity: 0.5, cursor: 'not-allowed' }} />
            <span style={{ fontSize: 11, color: 'var(--text3)' }}>Email cannot be changed</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" loading={loading}>
              {saved ? '✓ Saved!' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
