import { useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import WaitingGame from '../components/WaitingGame';
import './PublicMenuPage.css';

export default function PublicMenuPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('welcome');
  const [mobileNumber, setMobileNumber] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [savingMobile, setSavingMobile] = useState(false);

  const menuGroups = useMemo(() => items.reduce((groups, item) => {
    const category = item.category || 'Menu';
    groups[category] = [...(groups[category] || []), item];
    return groups;
  }, {}), [items]);

  useEffect(() => {
    if (status !== 'loading') return undefined;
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
  }, [status]);

  const continueToMenu = async (withMobile) => {
    if (withMobile && !/^\d{10}$/.test(mobileNumber.trim())) {
      setMobileError('Enter a valid 10-digit mobile number, or continue as guest.');
      return;
    }
    setMobileError('');
    if (withMobile) {
      setSavingMobile(true);
      try {
        await api.post('/public/customer-contact', { mobileNumber: mobileNumber.trim() });
      } catch {
        setMobileError('We could not save your number. Please try again, or continue as guest.');
        setSavingMobile(false);
        return;
      }
      setSavingMobile(false);
    }
    setStatus('loading');
  };

  return (
    <main className="public-menu-page">
      <header className="public-menu-header">
        <p>FACADE - Cafe &amp; More</p>
        <h1>Today's Menu</h1>
      </header>

      {status === 'welcome' && (
        <section className="public-menu-welcome" aria-labelledby="public-menu-welcome-title">
          <h2 id="public-menu-welcome-title">Welcome</h2>
          <p>Enter your mobile number to save it with your visit, or browse the menu as a guest without saving it.</p>
          <form
            className="public-menu-entry-form"
            onSubmit={(event) => { event.preventDefault(); continueToMenu(true); }}
            noValidate
          >
            <label htmlFor="public-menu-mobile">Mobile number <span>Optional</span></label>
            <input
              id="public-menu-mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={mobileNumber}
              onChange={(event) => {
                setMobileNumber(event.target.value.replace(/\D/g, '').slice(0, 10));
                if (mobileError) setMobileError('');
              }}
              placeholder="10-digit mobile number"
              aria-describedby={mobileError ? 'public-menu-mobile-error' : undefined}
              aria-invalid={Boolean(mobileError)}
            />
            {mobileError && <p className="public-menu-mobile-error" id="public-menu-mobile-error">{mobileError}</p>}
            <button className="public-menu-continue" type="submit" disabled={savingMobile}>
              {savingMobile ? 'Saving number...' : 'Continue to menu'}
            </button>
            <button className="public-menu-guest" type="button" onClick={() => continueToMenu(false)}>
              Continue as guest
            </button>
          </form>
        </section>
      )}
      {status === 'loading' && <p className="public-menu-state">Loading menu...</p>}
      {status === 'error' && <p className="public-menu-state">Menu is unavailable right now.</p>}
      {status === 'ready' && (
        <>
          <WaitingGame />
          <div className="public-menu-content">
            {Object.keys(menuGroups).length === 0 ? (
              <p className="public-menu-state">No items are available today.</p>
            ) : Object.entries(menuGroups).map(([category, categoryItems]) => (
              <section className="public-menu-section" key={category}>
                <h2>{category}</h2>
                <div className="public-menu-list">
                  {categoryItems.map((item) => (
                    <article className={`public-menu-item ${item.photoUrl ? 'has-photo' : ''}`} key={item.id}>
                      {item.photoUrl && <img className="public-menu-item-photo" src={item.photoUrl} alt={item.name} loading="lazy" />}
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
        </>
      )}
    </main>
  );
}
