import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';
import BillModal from '../components/BillModal';
import './OrderPage.css';

export default function OrderPage() {
  const { tableNumber } = useParams();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const tableNum = parseInt(tableNumber);
  const tableLabel = tableNum === 0 ? '🛵 Takeaway' : `🪑 Table ${tableNum}`;

  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [billData, setBillData] = useState(null);
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState(null);
  const [addingItem, setAddingItem] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get(`/orders/table/${tableNum}`);
      setOrders(res.data);
    } catch (err) {
      console.error('Failed to fetch orders', err);
    }
  }, [tableNum]);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await api.get('/menu');
        setMenuItems(res.data);
        if (res.data.length > 0) setSelectedItem(res.data[0].id);
      } catch (err) {
        console.error('Failed to fetch menu', err);
      }
    };
    fetchMenu();
    fetchOrders();
  }, [fetchOrders]);

  const handleAddItem = async () => {
    if (!selectedItem || quantity < 1) return;
    setAddingItem(true);
    try {
      await api.post('/orders', {
        tableNumber: tableNum,
        menuItemId: selectedItem,
        quantity: parseInt(quantity),
      });
      await fetchOrders();
      const item = menuItems.find(m => m.id === selectedItem);
      showToast(`Added ${quantity}× ${item?.name}`);
      setQuantity(1);
    } catch (err) {
      showToast('Failed to add item', 'error');
    } finally {
      setAddingItem(false);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    try {
      await api.delete(`/orders/${orderId}`);
      await fetchOrders();
      showToast('Item removed');
    } catch (err) {
      showToast('Failed to remove item', 'error');
    }
  };

  const handleGenerateBill = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/orders/table/${tableNum}/bill`);
      setBillData(res.data);
      setShowBill(true);
    } catch (err) {
      showToast('Failed to generate bill', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async () => {
    setPaying(true);
    try {
      await api.post(`/orders/table/${tableNum}/pay`);
      setShowBill(false);
      showToast('Payment successful! Table is now free. ✅');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      showToast('Payment failed', 'error');
    } finally {
      setPaying(false);
    }
  };

  const runningTotal = orders.reduce(
    (sum, o) => sum + o.priceAtOrder * o.quantity,
    0
  );

  const filteredMenu = menuItems.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="order-page">
      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`} id="toast">
          {toast.type === 'success' ? '✅' : '❌'} {toast.message}
        </div>
      )}

      {/* Header */}
      <header className="order-header" id="order-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')} id="back-btn">
          ← Back
        </button>
        <div className="order-header-title">
          <h1>{tableLabel}</h1>
          <span className="badge badge-amber">{orders.length} items</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            id="order-theme-toggle-btn"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button
            className="btn btn-success btn-sm"
            onClick={handleGenerateBill}
            disabled={loading || orders.length === 0}
            id="generate-bill-btn"
          >
            {loading ? '⏳' : '🧾'} Generate Bill
          </button>
        </div>
      </header>

      <div className="order-layout">
        {/* Left: Menu */}
        <div className="menu-panel glass-card" id="menu-panel">
          <div className="panel-header">
            <h2>Menu</h2>
          </div>
          <div className="menu-search">
            <input
              className="input"
              placeholder="Search items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="menu-search-input"
            />
          </div>
          <div className="menu-grid">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className={`menu-item-card ${selectedItem === item.id ? 'selected' : ''}`}
                onClick={() => setSelectedItem(item.id)}
                id={`menu-item-${item.id}`}
              >
                <div className="menu-item-name">{item.name}</div>
                <div className="menu-item-price">₹{item.price}</div>
              </div>
            ))}
          </div>

          <div className="add-item-bar">
            <div className="qty-controls">
              <button
                className="qty-btn"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                id="qty-minus"
              >−</button>
              <span className="qty-value" id="qty-display">{quantity}</span>
              <button
                className="qty-btn"
                onClick={() => setQuantity(q => q + 1)}
                id="qty-plus"
              >+</button>
            </div>
            <button
              className="btn btn-primary flex-1"
              onClick={handleAddItem}
              disabled={!selectedItem || addingItem}
              id="add-item-btn"
            >
              {addingItem ? '⏳ Adding...' : '+ Add to Order'}
            </button>
          </div>
        </div>

        {/* Right: Current Order */}
        <div className="order-panel glass-card" id="order-panel">
          <div className="panel-header">
            <h2>Current Order</h2>
            <span className="running-total">₹{runningTotal.toFixed(2)}</span>
          </div>

          {orders.length === 0 ? (
            <div className="empty-order" id="empty-order">
              <span>🛒</span>
              <p>No items added yet</p>
              <p className="empty-hint">Select from the menu and tap Add</p>
            </div>
          ) : (
            <div className="order-list" id="order-list">
              {orders.map((order) => (
                <div key={order.id} className="order-row">
                  <div className="order-row-info">
                    <span className="order-item-name">{order.menuItem?.name}</span>
                    <span className="order-item-meta">×{order.quantity} · ₹{order.priceAtOrder} each</span>
                  </div>
                  <div className="order-row-right">
                    <span className="order-row-total">₹{(order.priceAtOrder * order.quantity).toFixed(2)}</span>
                    <button
                      className="cancel-order-btn"
                      onClick={() => handleDeleteOrder(order.id)}
                      title="Cancel this item"
                      id={`delete-order-${order.id}`}
                    >✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {orders.length > 0 && (
            <div className="order-footer">
              <div className="total-row">
                <span>Running Total</span>
                <span className="total-amount">₹{runningTotal.toFixed(2)}</span>
              </div>
              <button
                className="btn btn-success btn-full btn-lg"
                onClick={handleGenerateBill}
                disabled={loading}
                id="generate-bill-btn-2"
              >
                🧾 Generate Bill & Pay
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bill Modal */}
      {showBill && (
        <BillModal
          billData={billData}
          tableLabel={tableLabel}
          onClose={() => setShowBill(false)}
          onPay={handlePay}
          paying={paying}
        />
      )}
    </div>
  );
}
