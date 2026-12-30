import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';
import BillModal from '../components/BillModal';
import './OrderPage.css';

export default function OrderPage() {
  const { tableNumber } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const tableNum = parseInt(tableNumber);

  const [tableLabel, setTableLabel] = useState(tableNum === 0 ? '🛵 Takeaway' : `🪑 Table ${tableNum}`);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [paidOrderHistory, setPaidOrderHistory] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [billReadOnly, setBillReadOnly] = useState(false);
  const [billData, setBillData] = useState(null);
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState(null);
  const [addingItem, setAddingItem] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [draggingOverOrder, setDraggingOverOrder] = useState(false);
  const [draggingOverAdd, setDraggingOverAdd] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDayClosedDialog, setShowDayClosedDialog] = useState(false);
  const dayClosedDialogRef = useRef(null);

  useEffect(() => {
    const dialog = dayClosedDialogRef.current;
    if (!dialog) return;
    if (showDayClosedDialog && !dialog.open) dialog.showModal();
    if (!showDayClosedDialog && dialog.open) dialog.close();
  }, [showDayClosedDialog]);

  const billHistory = useMemo(() => {
    const groups = new Map();
    paidOrderHistory.forEach((order) => {
      const key = order.paymentReference || `legacy-${order.paidAt || order.timestamp || order.id}`;
      const group = groups.get(key) || {
        key,
        orders: [],
        paidAt: order.paidAt || order.timestamp,
        paymentMethod: order.paymentMethod,
      };
      group.orders.push(order);
      groups.set(key, group);
    });
    return [...groups.values()].map((group) => ({
      ...group,
      total: group.orders.reduce((sum, order) => sum + Number(order.priceAtOrder) * Number(order.quantity), 0),
    }));
  }, [paidOrderHistory]);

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

  const fetchPaidOrderHistory = useCallback(async () => {
    try {
      const response = await api.get(`/orders/table/${tableNum}/history`);
      setPaidOrderHistory(response.data);
    } catch (error) {
      console.error('Failed to fetch paid order history', error);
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
    fetchPaidOrderHistory();
  }, [fetchOrders, fetchPaidOrderHistory]);

  useEffect(() => {
    let cancelled = false;
    const fallback = tableNum === 0 ? 'Takeaway' : `Table ${tableNum}`;
    setTableLabel(`${tableNum === 0 ? '🛵' : '🪑'} ${fallback}`);

    const fetchTable = async () => {
      try {
        const response = await api.get(`/tables/${tableNum}`);
        if (!cancelled) {
          const table = response.data;
          const name = table.displayName || (table.tableNumber === 0 ? 'Takeaway' : `Table ${table.tableNumber}`);
          setTableLabel(`${table.tableNumber === 0 ? '🛵' : '🪑'} ${name}`);
        }
      } catch (err) {
        console.error('Failed to fetch table', err);
      }
    };

    fetchTable();
    return () => {
      cancelled = true;
    };
  }, [tableNum]);

  const addMenuItem = async (menuItemId, itemQuantity = 1) => {
    if (!menuItemId || itemQuantity < 1 || addingItem) return;
    setAddingItem(true);
    try {
      const closing = await api.get('/closing');
      if (closing.data?.closed) {
        setShowDayClosedDialog(true);
        return;
      }
      await api.post('/orders', {
        tableNumber: tableNum,
        menuItemId,
        quantity: parseInt(itemQuantity),
      });
      await fetchOrders();
      const item = menuItems.find(m => m.id === menuItemId);
      showToast(`Added ${itemQuantity}× ${item?.name}`);
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setShowDayClosedDialog(true);
        return;
      }
      const message = status === 401
        ? 'Your session has expired. Sign in again, then retry adding the item.'
        : err.response?.data?.message || 'Could not add item. Please try again.';
      showToast(message, 'error');
    } finally {
      setAddingItem(false);
    }
  };

  const handleAddItem = async () => {
    await addMenuItem(selectedItem, quantity);
    setQuantity(1);
  };

  const handleDragStart = (event, item) => {
    const itemId = String(item.id);
    event.dataTransfer.setData('application/x-facade-menu-item', itemId);
    event.dataTransfer.setData('text/plain', itemId);
    event.dataTransfer.effectAllowed = 'copy';
    setSelectedItem(item.id);
  };

  const handleDropOnOrder = async (event) => {
    event.preventDefault();
    setDraggingOverOrder(false);
    const menuItemId = Number(
      event.dataTransfer.getData('application/x-facade-menu-item')
      || event.dataTransfer.getData('text/plain')
    );
    if (Number.isInteger(menuItemId) && menuItemId > 0) {
      await addMenuItem(menuItemId);
    }
  };

  const handleQuantityChange = async (order, nextQuantity) => {
    if (updatingOrderId) return;
    setUpdatingOrderId(order.id);
    try {
      if (nextQuantity <= 0) {
        await api.delete(`/orders/${order.id}`);
        showToast(`${order.menuItem?.name} removed`);
      } else {
        await api.put(`/orders/${order.id}/quantity`, { quantity: nextQuantity });
      }
      await fetchOrders();
    } catch (err) {
      showToast('Could not update item quantity', 'error');
    } finally {
      setUpdatingOrderId(null);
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
      setBillReadOnly(false);
      setShowBill(true);
    } catch (err) {
      showToast('Failed to generate bill', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReprintBill = (bill) => {
    setBillData({ orders: bill.orders, total: bill.total, tableNumber: tableNum });
    setBillReadOnly(true);
    setShowBill(true);
  };

  const handlePay = async (paymentMethod, customerName, customerMobile) => {
    setPaying(true);
    try {
      await api.post(`/orders/table/${tableNum}/pay`, { paymentMethod, customerName, customerMobile });
      await fetchPaidOrderHistory();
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

  const scrollToPanel = (panelId) => {
    document.getElementById(panelId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
        <div className="mobile-order-nav" aria-label="Order sections">
          <button type="button" onClick={() => scrollToPanel('menu-panel')}>Menu</button>
          <button type="button" onClick={() => scrollToPanel('order-panel')}>
            Order <span>{orders.length}</span>
          </button>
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
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => document.getElementById('bill-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            disabled={billHistory.length === 0}
            title={billHistory.length === 0 ? 'No paid bills for this table yet' : 'View previous bills'}
          >
            Past Bills{billHistory.length > 0 ? ` (${billHistory.length})` : ''}
          </button>
        </div>
      </header>

      {location.state?.editBill && (
        <div className="bill-correction-notice" role="status">
          <strong>Back to {tableLabel} order</strong>
          <span>The paid bill remains unchanged. Add or correct items in the current order and collect payment separately.</span>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(location.pathname, { replace: true, state: null })}>
            Dismiss
          </button>
        </div>
      )}

      <dialog
        ref={dayClosedDialogRef}
        className="day-closed-dialog"
        aria-labelledby="day-closed-dialog-title"
        aria-describedby="day-closed-dialog-message"
        onClose={() => setShowDayClosedDialog(false)}
      >
        <h2 id="day-closed-dialog-title">Daily closing is complete</h2>
        <p id="day-closed-dialog-message">
          The day close is done, you will not able to take any order for today, please go to daily closing and reopen the day
        </p>
        <div className="day-closed-dialog-actions">
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => setShowDayClosedDialog(false)}>
            OK
          </button>
          <button
            className="btn btn-primary btn-sm"
            type="button"
            onClick={() => {
              setShowDayClosedDialog(false);
              navigate('/daily-closing');
            }}
          >
            Go to Daily Closing
          </button>
        </div>
      </dialog>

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
                onDragStart={(event) => handleDragStart(event, item)}
                onDragEnd={() => setDraggingOverOrder(false)}
                draggable
                id={`menu-item-${item.id}`}
                title="Drag to Current Order or select to add"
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
              className={`btn btn-primary flex-1 ${draggingOverAdd ? 'add-item-drop-active' : ''}`}
              onClick={handleAddItem}
              disabled={!selectedItem || addingItem}
              onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; setDraggingOverAdd(true); }}
              onDragLeave={() => setDraggingOverAdd(false)}
              onDrop={(event) => { setDraggingOverAdd(false); handleDropOnOrder(event); }}
              id="add-item-btn"
            >
              {addingItem ? '⏳ Adding...' : '+ Add to Order'}
            </button>
          </div>
        </div>

        {/* Right: Current Order */}
        <div
          className={`order-panel glass-card ${draggingOverOrder ? 'order-drop-active' : ''}`}
          id="order-panel"
          onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; setDraggingOverOrder(true); }}
          onDragLeave={() => setDraggingOverOrder(false)}
          onDrop={handleDropOnOrder}
        >
          <div className="panel-header">
            <h2>Current Order</h2>
            <span className="running-total">₹{runningTotal.toFixed(2)}</span>
          </div>

          {orders.length === 0 ? (
            <div className="empty-order" id="empty-order">
              <span>🛒</span>
              <p>No items added yet</p>
              <p className="empty-hint">Drag an item here or select it and tap Add</p>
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
                    <div className="order-quantity-controls" aria-label={`Quantity for ${order.menuItem?.name}`}>
                      <button
                        className="order-quantity-btn"
                        onClick={() => handleQuantityChange(order, order.quantity - 1)}
                        disabled={updatingOrderId === order.id}
                        aria-label={`Decrease ${order.menuItem?.name}`}
                        title={order.quantity === 1 ? 'Remove item' : 'Decrease quantity'}
                      >
                        −
                      </button>
                      <span className="order-quantity-value">{order.quantity}</span>
                      <button
                        className="order-quantity-btn"
                        onClick={() => handleQuantityChange(order, order.quantity + 1)}
                        disabled={updatingOrderId === order.id}
                        aria-label={`Increase ${order.menuItem?.name}`}
                        title="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <span className="order-row-total">₹{(order.priceAtOrder * order.quantity).toFixed(2)}</span>
                    <button
                      className="cancel-order-btn"
                      onClick={() => handleDeleteOrder(order.id)}
                      disabled={updatingOrderId === order.id}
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

      <section className="bill-history" id="bill-history" aria-label="Previous bills">
        <div className="bill-history-heading">
          <div>
            <h2>Previous Bills</h2>
            <p>Reopen and print a bill from this table’s payment history.</p>
          </div>
          <span>{billHistory.length} bills</span>
        </div>
        {billHistory.length === 0 ? (
          <p className="bill-history-empty">No paid bills for this table yet.</p>
        ) : (
          <div className="bill-history-list">
            {billHistory.map((bill) => (
              <article className="bill-history-row" key={bill.key}>
                <div className="bill-history-info">
                  <strong>{bill.paidAt ? new Date(bill.paidAt).toLocaleString('en-IN') : 'Previous payment'}</strong>
                  <span>{bill.paymentMethod || 'Payment method not recorded'} · {bill.orders.length} items</span>
                </div>
                <strong className="bill-history-total">₹{bill.total.toFixed(2)}</strong>
                <div className="bill-history-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleReprintBill(bill)}>
                    View / Print
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate(`/order/${tableNum}`, { state: { editBill: { total: bill.total, paidAt: bill.paidAt } } })}
                    title="Return to this table's order to add or correct items"
                  >
                    Edit Items
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Bill Modal */}
      {showBill && (
        <BillModal
          billData={billData}
          tableLabel={tableLabel}
          onClose={() => setShowBill(false)}
          onPay={handlePay}
          paying={paying}
          readOnly={billReadOnly}
        />
      )}
    </div>
  );
}
