import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';
import './PurchasePage.css';

// 7 Market Categories as requested
const CATEGORIES = [
  { id: 'All', name: 'All Categories', emoji: '🛍️' },
  { id: 'Fruits & Vegetables', name: 'Fruits & Vegetables', emoji: '🍏' },
  { id: 'Dairy/Bread & Eggs', name: 'Dairy, Bread & Eggs', emoji: '🥛' },
  { id: 'Atta/Rice/Oil & Dals', name: 'Atta, Rice, Oil & Dals', emoji: '🌾' },
  { id: 'Meat/Fish & Egg', name: 'Meat, Fish & Eggs', emoji: '🥩' },
  { id: 'Masala & Dry Fruits', name: 'Masala & Dry Fruits', emoji: '🌶️' },
  { id: 'Breakfast & Sauces', name: 'Breakfast & Sauces', emoji: '🥣' },
  { id: 'Packaged Food', name: 'Packaged Food', emoji: '📦' }
];

export default function PurchasePage() {
  // Empty initial list by default as requested
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState('ALL'); // 'ALL', 'INSTOCK', 'LOW', 'NOSTOCK'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // New Purchased Item Form State
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Fruits & Vegetables',
    unit: '1 kg',
    stockQuantity: '10',
    lowStockThreshold: '5',
    iconEmoji: '🛒'
  });

  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Fetch Purchased Items from Backend
  const fetchPurchaseItems = useCallback(async () => {
    try {
      const res = await api.get('/api/purchases/items');
      setItems(res.data || []);
    } catch (err) {
      console.warn('Backend items endpoint unreachable, maintaining local state', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPurchaseItems();
  }, [fetchPurchaseItems]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Adjust stock quantity on card (+ or -)
  const handleAdjustStock = async (itemId, delta) => {
    // Local optimistic update
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const newQty = Math.max(0, (item.stockQuantity || 0) + delta);
          return { ...item, stockQuantity: newQty };
        }
        return item;
      })
    );

    try {
      await api.put(`/api/purchases/items/${itemId}/stock`, { delta });
    } catch (err) {
      console.warn('Failed to update stock on backend', err);
    }
  };

  // Delete purchased item
  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this purchased item from stock?')) return;

    setItems((prev) => prev.filter((i) => i.id !== itemId));

    try {
      await api.delete(`/api/purchases/items/${itemId}`);
    } catch (err) {
      console.warn('Failed to delete item from backend', err);
    }
  };

  // Clear all items button
  const handleClearAll = async () => {
    if (!window.confirm('Clear all purchased items from stock?')) return;
    setItems([]);
    try {
      await api.delete('/api/purchases/items/clear-all');
    } catch (err) {
      console.warn('Failed to clear items from backend', err);
    }
  };

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Category Filter
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;

      // Search Query Filter
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());

      // Stock Status Filter
      const isOut = (item.stockQuantity || 0) === 0;
      const isLow = (item.stockQuantity || 0) <= (item.lowStockThreshold || 5) && !isOut;
      const isInStock = !isOut && !isLow;

      let matchesStock = true;
      if (stockFilter === 'INSTOCK') matchesStock = isInStock;
      if (stockFilter === 'LOW') matchesStock = isLow;
      if (stockFilter === 'NOSTOCK') matchesStock = isOut;

      return matchesCategory && matchesSearch && matchesStock;
    });
  }, [items, selectedCategory, searchQuery, stockFilter]);

  // Statistics
  const totalSKUs = items.length;
  const inStockCount = items.filter(
    (i) => (i.stockQuantity || 0) > (i.lowStockThreshold || 5)
  ).length;
  const lowStockCount = items.filter(
    (i) => (i.stockQuantity || 0) <= (i.lowStockThreshold || 5) && (i.stockQuantity || 0) > 0
  ).length;
  const noStockCount = items.filter((i) => (i.stockQuantity || 0) === 0).length;

  // Smart Auto-Categorization & Unit Suggestion
  const autoDetectCategoryAndUnit = (nameText) => {
    const name = nameText.toLowerCase();
    if (!name.trim()) return null;

    // 1. Dairy, Bread & Eggs
    if (/milk|dahi|curd|paneer|butter|cheese|egg|eggs|bread|toast|cream|ghee|lassi|chaas|yoghurt|yogurt|amul|mother dairy/i.test(name)) {
      let unit = 'Liter';
      let emoji = '🥛';
      if (/milk/i.test(name)) { unit = 'Liter'; emoji = '🥛'; }
      else if (/egg/i.test(name)) { unit = 'Pack of 12'; emoji = '🥚'; }
      else if (/paneer|butter|cheese/i.test(name)) { unit = '500 g'; emoji = '🧀'; }
      else if (/bread|toast/i.test(name)) { unit = 'Pack'; emoji = '🍞'; }
      else if (/ghee/i.test(name)) { unit = 'Liter'; emoji = '🪔'; }
      return { category: 'Dairy/Bread & Eggs', unit, emoji };
    }

    // 2. Fruits & Vegetables
    if (/apple|banana|orange|mango|grape|lemon|lime|tomato|onion|potato|capsicum|chilli|chili|coriander|ginger|garlic|spinach|cabbage|cauliflower|carrot|cucumber|brinjal|eggplant|peas|matar|aloo|pyaz|tamatar|bhindi|gobhi|kaddu|pudina|fruit|vegetable|veggie/i.test(name)) {
      let unit = 'Kg';
      let emoji = '🍏';
      if (/tomato|tamatar/i.test(name)) { emoji = '🍅'; }
      else if (/onion|pyaz/i.test(name)) { emoji = '🧅'; }
      else if (/potato|aloo/i.test(name)) { emoji = '🥔'; }
      else if (/banana/i.test(name)) { unit = 'Dozen / Pcs'; emoji = '🍌'; }
      else if (/capsicum/i.test(name)) { emoji = '🫑'; }
      else if (/coriander|pudina|spinach/i.test(name)) { unit = '100 g Bunch'; emoji = '🌿'; }
      return { category: 'Fruits & Vegetables', unit, emoji };
    }

    // 3. Atta, Rice, Oil & Dals
    if (/atta|flour|maida|sooji|suji|rice|basmati|oil|sunflower|mustard|refined|dal|toor|moong|chana|rajma|urad|pulse|pulses|besan|salt|sugar|poha|wheat/i.test(name)) {
      let unit = 'Kg';
      let emoji = '🌾';
      if (/oil/i.test(name)) { unit = 'Liter'; emoji = '🍾'; }
      else if (/atta|flour/i.test(name)) { unit = '10 Kg'; emoji = '🌾'; }
      else if (/rice|basmati/i.test(name)) { unit = '5 Kg'; emoji = '🍚'; }
      else if (/dal|pulse|pulses/i.test(name)) { unit = 'Kg'; emoji = '🥣'; }
      else if (/salt|sugar/i.test(name)) { unit = 'Kg'; emoji = '🧂'; }
      return { category: 'Atta/Rice/Oil & Dals', unit, emoji };
    }

    // 4. Meat, Fish & Eggs
    if (/chicken|mutton|meat|fish|prawn|shrimp|keema|rohu|surmai|salmon|pork|beef/i.test(name)) {
      let unit = 'Kg';
      let emoji = '🥩';
      if (/chicken/i.test(name)) { emoji = '🍗'; }
      else if (/fish|prawn|rohu/i.test(name)) { emoji = '🐟'; }
      return { category: 'Meat/Fish & Egg', unit, emoji };
    }

    // 5. Masala & Dry Fruits
    if (/chilli powder|turmeric|haldi|garam masala|jeera|cumin|dhania|coriander powder|hing|clove|cardamom|elaichi|cinnamon|pepper|mustard seeds|sarson|rai|almond|badam|cashew|kaju|raisin|kishmish|walnut|pista|pistachio|dry fruit|masala|powder|spice/i.test(name)) {
      let unit = '200 g';
      let emoji = '🌶️';
      if (/almond|badam|cashew|kaju|raisin|pista|dry fruit/i.test(name)) { unit = '500 g'; emoji = '🥜'; }
      return { category: 'Masala & Dry Fruits', unit, emoji };
    }

    // 6. Breakfast & Sauces
    if (/maggi|noodle|noodles|ketchup|sauce|jam|mayo|mayonnaise|corn flakes|cornflakes|oats|muesli|coffee|tea|chai|nescafe|kissan|pasta|syrup|chutney/i.test(name)) {
      let unit = 'Pack';
      let emoji = '🥣';
      if (/ketchup|sauce|jam|mayo|syrup/i.test(name)) { unit = 'Bottle'; emoji = '🥫'; }
      else if (/maggi|noodle|pasta/i.test(name)) { unit = 'Pack'; emoji = '🍜'; }
      else if (/coffee|tea|chai/i.test(name)) { unit = 'Jar'; emoji = '☕'; }
      return { category: 'Breakfast & Sauces', unit, emoji };
    }

    // 7. Packaged Food
    if (/chips|lays|kurkure|biscuits|biscuit|cookie|cookies|namkeen|bhujia|sev|coke|pepsi|thums up|sprite|cold drink|water|soda|wafer|chocolate|candy/i.test(name)) {
      let unit = 'Pack';
      let emoji = '📦';
      if (/coke|pepsi|sprite|water|drink|soda/i.test(name)) { unit = 'Bottle'; emoji = '🥤'; }
      else if (/chips|lays|kurkure|namkeen/i.test(name)) { unit = 'Pack'; emoji = '🥔'; }
      else if (/biscuit|cookie/i.test(name)) { unit = 'Pack'; emoji = '🍪'; }
      return { category: 'Packaged Food', unit, emoji };
    }

    return null;
  };

  const handleItemNameChange = (e) => {
    const val = e.target.value;
    const detected = autoDetectCategoryAndUnit(val);
    if (detected) {
      setNewItem((prev) => ({
        ...prev,
        name: val,
        category: detected.category,
        unit: detected.unit,
        iconEmoji: detected.emoji
      }));
    } else {
      setNewItem((prev) => ({ ...prev, name: val }));
    }
  };

  // Add Purchased Item Form Submit
  const handleAddPurchasedItem = async (e) => {
    e.preventDefault();
    if (!newItem.name.trim()) return;

    const itemObj = {
      name: newItem.name.trim(),
      category: newItem.category,
      unit: newItem.unit || '1 kg',
      stockQuantity: parseInt(newItem.stockQuantity || 0),
      lowStockThreshold: parseInt(newItem.lowStockThreshold || 5),
      iconEmoji: newItem.iconEmoji || '🛒',
      costPrice: 0.0,
      mrp: 0.0,
      active: true
    };

    try {
      const res = await api.post('/api/purchases/items', itemObj);
      if (res.data) {
        setItems((prev) => [res.data, ...prev]);
      }
    } catch (err) {
      const fallbackItem = { ...itemObj, id: Date.now() };
      setItems((prev) => [fallbackItem, ...prev]);
    }

    setIsAddModalOpen(false);
    setNewItem({
      name: '',
      category: 'Fruits & Vegetables',
      unit: '1 kg',
      stockQuantity: '10',
      lowStockThreshold: '5',
      iconEmoji: '🛒'
    });
  };

  return (
    <div className="purchase-page">
      {/* Header */}
      <header className="purchase-header" id="purchase-header">
        <div className="brand-section">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/')}
            id="back-to-floor-btn"
          >
            ← Floor
          </button>
          <div>
            <h1 className="purchase-title">Purchased Items & Stock Management</h1>
            <p className="purchase-sub">Track market purchases and monitor stock availability</p>
          </div>
        </div>

        <div className="header-right-actions">
          {user?.role === 'ADMIN' && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/admin/dashboard')}
              id="goto-dashboard-btn"
            >
              📊 Dashboard
            </button>
          )}

          <button
            className="btn btn-success btn-sm"
            onClick={() => setIsAddModalOpen(true)}
            id="add-purchased-item-btn"
          >
            ➕ Add Purchased Item
          </button>

          {items.length > 0 && (
            <button
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--accent-red)' }}
              onClick={handleClearAll}
              id="clear-all-items-btn"
            >
              🗑️ Clear All
            </button>
          )}

          <button
            className="theme-toggle"
            onClick={toggleTheme}
            id="purchase-theme-toggle"
            title="Toggle theme"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          <button
            className="btn btn-danger btn-sm"
            onClick={handleLogout}
            id="purchase-logout-btn"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Stock Awareness Stats Ribbon */}
      <section className="stats-ribbon">
        <div className="stat-box glass-card" id="stat-total">
          <div className="stat-icon-wrap" style={{ color: 'var(--accent-blue)' }}>📦</div>
          <div>
            <div className="stat-box-val">{totalSKUs}</div>
            <div className="stat-box-lbl">Total Purchased Items</div>
          </div>
        </div>

        <div className="stat-box glass-card" id="stat-instock">
          <div className="stat-icon-wrap" style={{ color: 'var(--accent-green)' }}>🟢</div>
          <div>
            <div className="stat-box-val" style={{ color: 'var(--accent-green)' }}>{inStockCount}</div>
            <div className="stat-box-lbl">In Stock</div>
          </div>
        </div>

        <div className="stat-box glass-card" id="stat-low">
          <div className="stat-icon-wrap" style={{ color: 'var(--accent-amber)' }}>🟡</div>
          <div>
            <div className="stat-box-val" style={{ color: 'var(--accent-amber)' }}>{lowStockCount}</div>
            <div className="stat-box-lbl">Low Stock Alerts</div>
          </div>
        </div>

        <div className="stat-box glass-card" id="stat-nostock">
          <div className="stat-icon-wrap" style={{ color: 'var(--accent-red)' }}>🔴</div>
          <div>
            <div className="stat-box-val" style={{ color: 'var(--accent-red)' }}>{noStockCount}</div>
            <div className="stat-box-lbl">No Stock / Empty</div>
          </div>
        </div>
      </section>

      {/* Categories Bar */}
      <section className="categories-container" id="categories-bar">
        <div className="categories-scroll">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              className={`cat-pill ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
              id={`cat-btn-${cat.id.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '')}`}
            >
              <span className="cat-emoji">{cat.emoji}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Search & Stock Availability Filters */}
      <section className="toolbar-section">
        <div className="search-input-wrap">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="input"
            placeholder="Search purchased items (vegetables, milk, rice, spices...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="search-purchase-input"
          />
        </div>

        <div className="filter-chips">
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Stock Availability:</span>
          <button
            className={`filter-chip ${stockFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setStockFilter('ALL')}
            id="filter-all-btn"
          >
            All ({items.length})
          </button>
          <button
            className={`filter-chip ${stockFilter === 'INSTOCK' ? 'active' : ''}`}
            onClick={() => setStockFilter('INSTOCK')}
            id="filter-instock-btn"
          >
            🟢 In Stock ({inStockCount})
          </button>
          <button
            className={`filter-chip ${stockFilter === 'LOW' ? 'active' : ''}`}
            onClick={() => setStockFilter('LOW')}
            id="filter-low-btn"
          >
            🟡 Low Stock ({lowStockCount})
          </button>
          <button
            className={`filter-chip ${stockFilter === 'NOSTOCK' ? 'active' : ''}`}
            onClick={() => setStockFilter('NOSTOCK')}
            id="filter-nostock-btn"
          >
            🔴 No Stock ({noStockCount})
          </button>
        </div>
      </section>

      {/* Purchased Items Stock Grid */}
      <main className="purchase-grid-wrap">
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading inventory...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="glass-card text-center" style={{ padding: '50px 20px', maxWidth: '600px', margin: '40px auto' }}>
            <p style={{ fontSize: '3rem', marginBottom: '12px' }}>🛒</p>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '8px' }}>No Purchased Items in Stock</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.9rem' }}>
              Add items purchased from the market to track whether they are In Stock, Low Stock, or No Stock.
            </p>
            <button
              className="btn btn-primary btn-lg"
              onClick={() => setIsAddModalOpen(true)}
              id="empty-state-add-btn"
            >
              ➕ Add Purchased Item
            </button>
          </div>
        ) : (
          <div className="products-grid" id="products-grid">
            {filteredItems.map((item) => {
              const stockQty = item.stockQuantity || 0;
              const threshold = item.lowStockThreshold || 5;
              const isOut = stockQty === 0;
              const isLow = stockQty <= threshold && !isOut;

              return (
                <div key={item.id} className="product-card glass-card" id={`product-card-${item.id}`}>
                  <div className="product-badge-wrap">
                    <div className="product-icon-display">{item.iconEmoji || '🛒'}</div>
                    <span
                      className={`stock-status-pill ${
                        isOut ? 'stock-out' : isLow ? 'stock-low' : 'stock-ok'
                      }`}
                    >
                      {isOut ? '🔴 No Stock' : isLow ? '🟡 Low Stock' : '🟢 In Stock'}
                    </span>
                  </div>

                  <div className="product-info">
                    <h3 className="product-name">{item.name}</h3>
                    <span className="product-unit">Category: {item.category}</span>
                    <span className="product-unit" style={{ marginTop: '2px' }}>Unit: {item.unit || '1 kg'}</span>

                    <div className="stock-counter-box" style={{ marginTop: '12px' }}>
                      <div className="stock-counter-num" style={{
                        color: isOut ? 'var(--accent-red)' : isLow ? 'var(--accent-amber)' : 'var(--accent-green)'
                      }}>
                        {stockQty}
                      </div>
                      <div className="stock-counter-label">Units Available (Alert at ≤ {threshold})</div>
                    </div>
                  </div>

                  <div className="product-action-row">
                    <div className="qty-stepper w-full">
                      <button
                        className="stepper-btn"
                        onClick={() => handleAdjustStock(item.id, -1)}
                        title="Reduce stock used in kitchen"
                      >
                        - Use
                      </button>
                      <span className="stepper-val flex-1">{stockQty}</span>
                      <button
                        className="stepper-btn"
                        onClick={() => handleAdjustStock(item.id, 1)}
                        title="Add fresh market purchase stock"
                      >
                        + Add
                      </button>
                    </div>

                    <button
                      className="delete-item-btn"
                      onClick={() => handleDeleteItem(item.id)}
                      title="Remove item"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal: Add Purchased Item */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-card glass-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '12px' }}>
              <h2>➕ Add Market Purchased Item</h2>
              <button className="close-btn" onClick={() => setIsAddModalOpen(false)}>×</button>
            </div>

            <form onSubmit={handleAddPurchasedItem}>
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Purchased Item Name *</label>
                  <input
                    type="text"
                    className="input"
                    required
                    placeholder="Type item name (e.g. Milk, Tomato, Rice, Atta, Chicken)"
                    value={newItem.name}
                    onChange={handleItemNameChange}
                  />
                  {newItem.name.trim() && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-purple)', fontWeight: 600, marginTop: '2px' }}>
                      ✨ Auto-suggested Category: {newItem.category} | Unit: {newItem.unit}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="input"
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  >
                    {CATEGORIES.filter((c) => c.id !== 'All').map((c) => (
                      <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Unit Specification</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Liter, Kg, 500 g, Pack of 12"
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Initial Purchased Quantity *</label>
                  <input
                    type="number"
                    className="input"
                    required
                    min="0"
                    placeholder="10"
                    value={newItem.stockQuantity}
                    onChange={(e) => setNewItem({ ...newItem, stockQuantity: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Low Stock Alert Threshold *</label>
                  <input
                    type="number"
                    className="input"
                    required
                    min="1"
                    placeholder="5"
                    value={newItem.lowStockThreshold}
                    onChange={(e) => setNewItem({ ...newItem, lowStockThreshold: e.target.value })}
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label">Item Emoji Icon</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. 🍅, 🥛, 🌾, 🥩, 🌶️, 🍜, 📦"
                    value={newItem.iconEmoji}
                    onChange={(e) => setNewItem({ ...newItem, iconEmoji: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-between gap-2 mt-2">
                <button
                  type="button"
                  className="btn btn-ghost flex-1"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Save to Purchased Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
