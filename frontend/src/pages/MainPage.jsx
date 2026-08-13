import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import TableBlock from '../components/TableBlock';
import api from '../api/axios';
import './MainPage.css';

export default function MainPage() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAuthenticated, logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };


  const fetchTables = useCallback(async () => {
    try {
      const res = await api.get('/tables');
      // Sort: 1-6 first, then takeaway (0)
      const sorted = res.data.sort((a, b) => {
        if (a.tableNumber === 0) return 1;
        if (b.tableNumber === 0) return -1;
        return a.tableNumber - b.tableNumber;
      });
      setTables(sorted);
    } catch (err) {
      setError('Failed to load tables. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
    // Auto-refresh every 15 seconds
    const interval = setInterval(fetchTables, 15000);
    return () => clearInterval(interval);
  }, [fetchTables]);

  const occupiedCount = tables.filter(t => t.status === 'OCCUPIED').length;
  const freeCount = tables.filter(t => t.status === 'FREE').length;

  return (
    <div className="main-page">
      {/* Top Bar */}
      <header className="main-header" id="main-header">
        <div className="header-brand">
          <span className="brand-icon">🍵</span>
          <div>
            <h1 className="brand-name">GoTummyFuel</h1>
            <p className="brand-tagline">Restaurant POS</p>
          </div>
        </div>
        <div className="header-stats">
          <div className="stat-chip stat-occupied">
            <span className="stat-dot" />
            <span>{occupiedCount} Occupied</span>
          </div>
          <div className="stat-chip stat-free">
            <span className="stat-dot" />
            <span>{freeCount} Free</span>
          </div>
        </div>
        <div className="header-actions">
          {user && (
            <span className="stat-chip" style={{ background: 'var(--bg-card)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', fontWeight: 600 }}>
              {user.role === 'ADMIN' ? '🔐 Admin' : '👔 Manager'}: {user.username}
            </span>
          )}
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            id="theme-toggle-btn"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={fetchTables}
            id="refresh-btn"
            title="Refresh tables"
          >
            🔄 Refresh
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/purchases')}
            id="purchases-nav-btn"
          >
            🛒 Purchases
          </button>
          {user?.role === 'ADMIN' && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate('/admin/dashboard')}
              id="admin-dashboard-btn"
            >
              📊 Dashboard
            </button>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
            id="logout-btn"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="section-header">
          <h2 className="section-title">Floor View</h2>
          <p className="section-subtitle">Select a table to manage orders</p>
        </div>

        {loading && (
          <div className="loading-state" id="loading-state">
            <div className="spinner" />
            <p>Loading tables...</p>
          </div>
        )}

        {error && (
          <div className="error-state" id="error-state">
            <span>⚠️</span>
            <p>{error}</p>
            <button className="btn btn-ghost btn-sm" onClick={fetchTables}>Retry</button>
          </div>
        )}

        {!loading && !error && (
          <div className="tables-grid" id="tables-grid">
            {tables.map((table) => (
              <TableBlock key={table.tableNumber} table={table} />
            ))}
          </div>
        )}
      </main>

      <footer className="main-footer">
        <p>Auto-refreshes every 15s · {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </footer>
    </div>
  );
}
