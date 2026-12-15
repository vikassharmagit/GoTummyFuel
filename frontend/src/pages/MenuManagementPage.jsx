import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import './MenuManagementPage.css';

const DAYS = [
  ['MONDAY', 'Mon'], ['TUESDAY', 'Tue'], ['WEDNESDAY', 'Wed'], ['THURSDAY', 'Thu'],
  ['FRIDAY', 'Fri'], ['SATURDAY', 'Sat'], ['SUNDAY', 'Sun'],
];

const emptyForm = {
  name: '', category: 'General', price: '', calories: '', availableDays: DAYS.map(([day]) => day), active: true,
};

export default function MenuManagementPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const loadItems = useCallback(async () => {
    try {
      const response = await api.get('/menu/manage');
      setItems(response.data);
    } catch {
      setMessage({ type: 'error', text: 'Unable to load menu items.' });
    }
  }, []);

  useEffect(() => { loadItems(); }, [loadItems]);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const toggleDay = (day) => setForm((current) => ({
    ...current,
    availableDays: current.availableDays.includes(day)
      ? current.availableDays.filter((value) => value !== day)
      : [...current.availableDays, day],
  }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        calories: form.calories === '' ? null : Number(form.calories),
      };
      if (editingId) {
        await api.put(`/menu/${editingId}`, payload);
      } else {
        await api.post('/menu', payload);
      }
      setMessage({ type: 'success', text: editingId ? 'Menu item updated.' : 'Menu item added.' });
      resetForm();
      await loadItems();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Could not save the menu item.' });
    } finally {
      setSaving(false);
    }
  };

  const editItem = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category || 'General',
      price: item.price,
      calories: item.calories ?? '',
      availableDays: item.availableDays || [],
      active: item.active,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deactivateItem = async (item) => {
    if (!window.confirm(`Remove ${item.name} from the active menu?`)) return;
    try {
      await api.delete(`/menu/${item.id}`);
      setMessage({ type: 'success', text: 'Menu item removed from the active menu.' });
      await loadItems();
    } catch {
      setMessage({ type: 'error', text: 'Could not remove the menu item.' });
    }
  };

  return (
    <div className="menu-management-page">
      <header className="menu-management-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>← Back</button>
          <h1>Menu Management</h1>
          <p>Set each item’s price, category, and days of availability.</p>
        </div>
      </header>

      <main className="menu-management-content">
        <section className="menu-editor" aria-label="Menu item editor">
          <div className="menu-section-heading">
            <h2>{editingId ? 'Edit Item' : 'Add Item'}</h2>
            {editingId && <button className="btn btn-ghost btn-sm" onClick={resetForm}>Cancel edit</button>}
          </div>
          <form onSubmit={handleSubmit} className="menu-form">
            <label>Item name<input className="input" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Veg Cutlet" required /></label>
            <label>Category<input className="input" value={form.category} onChange={(e) => updateField('category', e.target.value)} placeholder="Snacks" required /></label>
            <label>Price (INR)<input className="input" type="number" min="0" step="0.01" value={form.price} onChange={(e) => updateField('price', e.target.value)} required /></label>
            <label>Calories (kcal)<input className="input" type="number" min="0" step="1" inputMode="numeric" value={form.calories} onChange={(e) => updateField('calories', e.target.value)} placeholder="Enter calories" /></label>
            <fieldset className="day-selector"><legend>Available on</legend>{DAYS.map(([day, label]) => <label key={day} className="day-check"><input type="checkbox" checked={form.availableDays.includes(day)} onChange={() => toggleDay(day)} />{label}</label>)}</fieldset>
            <div className="item-status-row">
              <div>
                <span className="item-status-label">Active</span>
                <span className="item-status-hint">Show this item on the menu</span>
              </div>
              <label className="status-switch" aria-label="Active">
                <input type="checkbox" checked={form.active} onChange={(e) => updateField('active', e.target.checked)} />
                <span className="status-switch-track" aria-hidden="true" />
              </label>
            </div>
            <button className="btn btn-primary menu-submit" type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Add menu item'}</button>
          </form>
          {message && <p className={`menu-message ${message.type}`}>{message.text}</p>}
        </section>

        <section className="menu-catalog" aria-label="Menu catalog">
          <div className="menu-section-heading"><h2>Catalog</h2><span>{items.length} items</span></div>
          <div className="menu-table-wrap"><table className="menu-table"><thead><tr><th>Code</th><th>Item</th><th>Category</th><th>Price</th><th>Calories</th><th>Days</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.itemCode}</td><td>{item.name}</td><td>{item.category}</td><td>₹{Number(item.price).toFixed(2)}</td><td>{item.calories == null ? 'Not set' : `${item.calories} kcal`}</td><td>{(item.availableDays || []).map((day) => day.slice(0, 3)).join(', ')}</td><td><span className={item.active ? 'status-active' : 'status-inactive'}>{item.active ? 'Active' : 'Inactive'}</span></td><td><button className="btn btn-ghost btn-sm" onClick={() => editItem(item)}>Edit</button>{item.active && <button className="btn btn-danger btn-sm" onClick={() => deactivateItem(item)}>Remove</button>}</td></tr>)}</tbody></table></div>
        </section>
      </main>
    </div>
  );
}
