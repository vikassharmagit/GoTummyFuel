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
const MAX_PHOTO_BYTES = 300 * 1024;

const optimizePhoto = async (file) => {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB.');

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  let width = Math.max(1, Math.round(bitmap.width * scale));
  let height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot process the selected image.');

  let blob;
  while (true) {
    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42]) {
      blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (blob && blob.size <= MAX_PHOTO_BYTES) break;
    }
    if (blob && blob.size <= MAX_PHOTO_BYTES) break;
    if (width <= 400 || height <= 400) {
      bitmap.close();
      throw new Error('Could not optimize this photo below 300 KB. Choose another image.');
    }
    width = Math.round(width * 0.8);
    height = Math.round(height * 0.8);
  }
  bitmap.close();
  const photoBase64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Could not read the optimized photo.'));
    reader.readAsDataURL(blob);
  });
  return { photoBase64, photoContentType: blob.type, preview: URL.createObjectURL(blob) };
};

export default function MenuManagementPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoContentType, setPhotoContentType] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [optimizingPhoto, setOptimizingPhoto] = useState(false);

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
    setPhotoBase64('');
    setPhotoContentType('');
    setPhotoPreview('');
    setRemovePhoto(false);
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
        photoBase64: photoBase64 || null,
        photoContentType: photoContentType || null,
        removePhoto,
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
    setPhotoBase64('');
    setPhotoContentType('');
    setPhotoPreview(item.photoUrl || '');
    setRemovePhoto(false);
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

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setOptimizingPhoto(true);
    setMessage(null);
    try {
      const optimized = await optimizePhoto(file);
      if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
      setPhotoBase64(optimized.photoBase64);
      setPhotoContentType(optimized.photoContentType);
      setPhotoPreview(optimized.preview);
      setRemovePhoto(false);
      setMessage({ type: 'success', text: `Photo optimized to ${Math.ceil((optimized.photoBase64.length * 3) / 4 / 1024)} KB.` });
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Could not process this photo.' });
    } finally {
      setOptimizingPhoto(false);
    }
  };

  const clearPhoto = () => {
    if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
    setPhotoPreview('');
    setPhotoBase64('');
    setPhotoContentType('');
    setRemovePhoto(Boolean(editingId));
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
            <div className="menu-photo-field">
              <label htmlFor="menu-item-photo">Item photo <span>(optional)</span></label>
              <p>Recommended: square or landscape, up to 1000 px. Stored optimized at 300 KB max.</p>
              <div className="menu-photo-controls">
                {photoPreview && <img className="menu-photo-preview" src={photoPreview} alt="Menu item preview" />}
                <label className="btn btn-ghost btn-sm menu-photo-select" htmlFor="menu-item-photo">
                  {optimizingPhoto ? 'Optimizing...' : photoPreview ? 'Change photo' : 'Choose photo'}
                </label>
                {photoPreview && <button className="btn btn-ghost btn-sm menu-photo-remove" type="button" onClick={clearPhoto}>Remove photo</button>}
                <input id="menu-item-photo" className="menu-photo-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} disabled={optimizingPhoto} />
              </div>
            </div>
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
            <button className="btn btn-primary menu-submit" type="submit" disabled={saving || optimizingPhoto}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Add menu item'}</button>
          </form>
          {message && <p className={`menu-message ${message.type}`}>{message.text}</p>}
        </section>

        <section className="menu-catalog" aria-label="Menu catalog">
          <div className="menu-section-heading"><h2>Catalog</h2><span>{items.length} items</span></div>
          <div className="menu-table-wrap"><table className="menu-table"><thead><tr><th>Code</th><th>Photo</th><th>Item</th><th>Category</th><th>Price</th><th>Calories</th><th>Days</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.itemCode}</td><td>{item.photoUrl ? <img className="menu-catalog-photo" src={item.photoUrl} alt="" /> : '—'}</td><td>{item.name}</td><td>{item.category}</td><td>₹{Number(item.price).toFixed(2)}</td><td>{item.calories == null ? 'Not set' : `${item.calories} kcal`}</td><td>{(item.availableDays || []).map((day) => day.slice(0, 3)).join(', ')}</td><td><span className={item.active ? 'status-active' : 'status-inactive'}>{item.active ? 'Active' : 'Inactive'}</span></td><td><button className="btn btn-ghost btn-sm" onClick={() => editItem(item)}>Edit</button>{item.active && <button className="btn btn-danger btn-sm" onClick={() => deactivateItem(item)}>Remove</button>}</td></tr>)}</tbody></table></div>
        </section>
      </main>
    </div>
  );
}
