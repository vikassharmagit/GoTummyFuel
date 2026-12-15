import { useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import './PublicMenuPage.css';

export default function PublicMenuPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');

  const menuGroups = useMemo(() => items.reduce((groups, item) => {
    const category = item.category || 'Menu';
    groups[category] = [...(groups[category] || []), item];
    return groups;
  }, {}), [items]);

  useEffect(() => {
    let active = true;

    const loadMenu = async () => {
      try {
        const menuResponse = await api.get('/public/menu');
        if (!active) return;
        setItems(menuResponse.data);
        setStatus('ready');
      } catch {
        if (active) setStatus('error');
      }
    };

    loadMenu();
    return () => { active = false; };
  }, []);

  return (
    <main className="public-menu-page">
      <header className="public-menu-header">
        <p>FACADE - Cafe &amp; More</p>
        <h1>Today's Menu</h1>
      </header>

      {status === 'loading' && <p className="public-menu-state">Loading menu...</p>}
      {status === 'error' && <p className="public-menu-state">Menu is unavailable right now.</p>}
      {status === 'ready' && (
        <div className="public-menu-content">
          {Object.keys(menuGroups).length === 0 ? (
            <p className="public-menu-state">No items are available today.</p>
          ) : Object.entries(menuGroups).map(([category, categoryItems]) => (
            <section className="public-menu-section" key={category}>
              <h2>{category}</h2>
              <div className="public-menu-list">
                {categoryItems.map((item) => (
                  <article className="public-menu-item" key={item.id}>
                    <div className="public-menu-item-details">
                      <h3>{item.name}</h3>
                      {item.calories != null && <p>{item.calories} kcal</p>}
                    </div>
                    <span>Rs. {Number(item.price).toFixed(2)}</span>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
