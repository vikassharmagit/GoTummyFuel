import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const fetchSummary = useCallback(async () => {
    try {
      const res = await api.get('/admin/summary');
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to fetch summary', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    const interval = setInterval(fetchSummary, 30000);
    return () => clearInterval(interval);
  }, [fetchSummary]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const itemsSoldEntries = summary?.itemsSold
    ? Object.entries(summary.itemsSold).sort((a, b) => b[1] - a[1])
    : [];

  const maxSold = itemsSoldEntries.length > 0 ? itemsSoldEntries[0][1] : 1;

  return (
    <div className="dashboard-page">
      {/* Header */}
      <header className="dashboard-header" id="dashboard-header">
        <div className="flex items-center gap-2">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/')}
            id="dashboard-back-btn"
          >
            ← Floor
          </button>
          <div>
            <h1 className="dashboard-title">Admin Dashboard</h1>
            <p className="dashboard-sub">Welcome, {user?.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            id="dashboard-theme-toggle-btn"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={fetchSummary}
            id="refresh-dashboard-btn"
          >
            🔄 Refresh
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/purchases')}
            id="purchases-admin-btn"
          >
            🛒 Purchases
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/daily-closing')}>
            Daily Closing
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={handleLogout}
            id="admin-logout-btn"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="kpi-grid" id="kpi-grid">
              <div className="kpi-card glass-card" id="kpi-revenue">
                <div className="kpi-icon">💰</div>
                <div className="kpi-label">Today's Revenue</div>
                <div className="kpi-value kpi-green">₹{Number(summary?.totalRevenue || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card glass-card" id="kpi-orders">
                <div className="kpi-icon">📋</div>
                <div className="kpi-label">Total Orders Today</div>
                <div className="kpi-value kpi-blue">{summary?.totalOrders || 0}</div>
              </div>
              <div className="kpi-card glass-card" id="kpi-items">
                <div className="kpi-icon">🍽</div>
                <div className="kpi-label">Unique Items Sold</div>
                <div className="kpi-value kpi-amber">{itemsSoldEntries.length}</div>
              </div>
            </div>

            <div className="dashboard-grid">
              {/* Items Sold */}
              <div className="glass-card dashboard-panel" id="items-sold-panel">
                <h2 className="panel-title">📊 Items Sold Today</h2>
                {itemsSoldEntries.length === 0 ? (
                  <p className="no-data">No items sold today yet.</p>
                ) : (
                  <div className="items-chart">
                    {itemsSoldEntries.map(([name, qty]) => (
                      <div key={name} className="chart-row" id={`chart-row-${name.replace(/\s/g, '-')}`}>
                        <div className="chart-label">{name}</div>
                        <div className="chart-bar-container">
                          <div
                            className="chart-bar"
                            style={{ width: `${(qty / maxSold) * 100}%` }}
                          />
                        </div>
                        <div className="chart-qty">{qty}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Orders */}
              <div className="glass-card dashboard-panel" id="recent-orders-panel">
                <h2 className="panel-title">🕐 Today's Orders</h2>
                {(!summary?.recentOrders || summary.recentOrders.length === 0) ? (
                  <p className="no-data">No orders today yet.</p>
                ) : (
                  <div className="orders-table-wrap">
                    <table className="orders-table" id="orders-table">
                      <thead>
                        <tr>
                          <th>Table</th>
                          <th>Item</th>
                          <th>Qty</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.recentOrders.map((order) => (
                          <tr key={order.id}>
                            <td>{order.tableNumber === 0 ? '🛵' : `T${order.tableNumber}`}</td>
                            <td>{order.itemName}</td>
                            <td>×{order.quantity}</td>
                            <td>₹{(order.priceAtOrder * order.quantity).toFixed(2)}</td>
                            <td>
                              <span className={`badge ${order.status === 'PAID' ? 'badge-green' : 'badge-amber'}`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="order-time">{order.timestamp}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
