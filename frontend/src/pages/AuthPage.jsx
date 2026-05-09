import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input, Button } from '../components/UI';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await signup(form);
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error
        || err.response?.data?.errors?.[0]?.msg
        || 'Something went wrong';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const update = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">Task<span>Flow</span></div>
        <p className="auth-tagline">
          {mode === 'login' ? 'Welcome back. Sign in to continue.' : 'Create your account to get started.'}
        </p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <Input
              label="Full Name"
              placeholder="Jane Doe"
              value={form.name}
              onChange={update('name')}
              required
            />
          )}
          <Input
            label="Email"
            type="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={update('email')}
            required
          />
          <Input
            label="Password"
            type="password"
            placeholder={mode === 'login' ? '••••••••' : 'At least 6 characters'}
            value={form.password}
            onChange={update('password')}
            required
          />
          {mode === 'signup' && (
            <div className="form-field">
              <label className="form-label">Role</label>
              <select className="form-input form-select" value={form.role} onChange={update('role')}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          )}
          <Button type="submit" loading={loading} style={{ width: '100%', marginTop: 4 }}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </Button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? (
            <>Don't have an account? <a onClick={() => { setMode('signup'); setError(''); }}>Sign up</a></>
          ) : (
            <>Already have an account? <a onClick={() => { setMode('login'); setError(''); }}>Sign in</a></>
          )}
        </p>
      </div>
    </div>
  );
}
