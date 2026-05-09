import { useState, useEffect } from 'react';
import { usersAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Spinner, EmptyState, Avatar, Badge } from '../components/UI';
import { Users } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    usersAPI.getAll()
      .then(r => setUsers(r.data.users))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={32} /></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">{users.length} registered user{users.length !== 1 ? 's' : ''}</p>
      </div>

      {users.length === 0 ? (
        <EmptyState icon={<Users size={40} />} title="No users yet" />
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={u.name} color={u.avatar_color} size="sm" />
                    <span style={{ fontWeight: 500 }}>{u.name}</span>
                    {u.id === user?.id && (
                      <span style={{ fontSize: 10, color: 'var(--accent)', background: 'rgba(124,106,255,0.1)', padding: '1px 6px', borderRadius: 10 }}>You</span>
                    )}
                  </div>
                </td>
                <td style={{ color: 'var(--text2)', fontSize: 13 }}>{u.email}</td>
                <td><Badge variant={u.role === 'admin' ? 'admin' : 'member'}>{u.role}</Badge></td>
                <td style={{ color: 'var(--text3)', fontSize: 13 }}>
                  {format(parseISO(u.created_at), 'MMM d, yyyy')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
