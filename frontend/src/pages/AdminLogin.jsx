import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';
import './AdminLogin.css';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { login, isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      if (user?.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const handleQuickFill = (user, pass) => {
    setUsername(user);
    setPassword(pass);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/login', { username, password });
      login(res.data.token, { username: res.data.username, role: res.data.role });
      if (res.data.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError('Invalid credentials. Check username & password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <button
        className="theme-toggle login-theme-toggle"
        onClick={toggleTheme}
        id="login-theme-toggle-btn"
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      >
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <div className="login-glow" />
      <div className="login-card glass-card animate-slide" id="login-card">
        <div className="login-icon">🍵</div>
        <h1 className="login-title">FACADE - Cafe & More</h1>
        <p className="login-subtitle">Restaurant Staff & Management Access</p>

        {/* Quick Fill presets */}
        <div className="quick-presets" id="quick-fill-presets">
          <span className="presets-label">Default Logins:</span>
          <div className="preset-buttons">
            <button
              type="button"
              className="preset-chip"
              onClick={() => handleQuickFill('manager', 'manager123')}
              id="quick-fill-manager"
            >
              👔 Manager (Floor View)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => handleQuickFill('admin', 'admin123')}
              id="quick-fill-admin"
            >
              🔐 Admin (Dashboard)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form" id="login-form">
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. manager or admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              id="username-input"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              id="password-input"
              required
            />
          </div>

          {error && (
            <div className="login-error" id="login-error">
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full btn-lg"
            disabled={loading}
            id="login-submit-btn"
          >
            {loading ? '⏳ Logging in...' : 'Sign In →'}
          </button>
        </form>
      </div>
    </div>
  );
}

