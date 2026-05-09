import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './UI';
import {
  LayoutDashboard, FolderKanban, CheckSquare, Users, Settings, LogOut, Plus
} from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navItems = [
    { icon: <LayoutDashboard size={16} />, label: 'Dashboard', path: '/dashboard' },
    { icon: <FolderKanban size={16} />, label: 'Projects', path: '/projects' },
    { icon: <CheckSquare size={16} />, label: 'My Tasks', path: '/tasks' },
  ];

  const adminItems = [
    { icon: <Users size={16} />, label: 'Users', path: '/users' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        Task<span>Flow</span>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        {user?.role === 'admin' && (
          <div className="sidebar-section">
            <div className="sidebar-section-label">Admin</div>
            {adminItems.map(item => (
              <button
                key={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card" onClick={() => navigate('/settings')}>
          <Avatar name={user?.name} color={user?.avatar_color} size="sm" />
          <div className="user-info truncate">
            <div className="user-name truncate">{user?.name}</div>
            <div className="user-role">{user?.role}</div>
          </div>
        </div>
        <button className="nav-item" onClick={logout} style={{ marginTop: 4 }}>
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
