import { useState } from 'react';
import { Link } from 'react-router-dom';

const KEY = 'arms_cookie_choice';

export default function CookieBanner() {
  const [saved, setSaved] = useState(() => localStorage.getItem(KEY));
  const [analytics, setAnalytics] = useState(false);
  if (saved) return null;

  const save = (value) => {
    localStorage.setItem(KEY, JSON.stringify({ essential: true, analytics: value }));
    setSaved('done');
  };

  return (
    <div className="cookie" role="dialog" aria-label="Cookie preferences">
      <div className="cookie-text">
        <strong>Cookie preferences</strong>
        <p>
          Essential cookies keep you signed in and protect forms from forgery. They cannot be turned off.
          Optional analytics cookies stay off unless you allow them. See the <Link to="/privacy">privacy policy</Link>.
        </p>
        <label className="check">
          <input type="checkbox" checked disabled /> Essential cookies (always on)
        </label>
        <label className="check">
          <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} /> Analytics cookies
        </label>
      </div>
      <div className="cookie-actions">
        <button className="btn" onClick={() => save(false)}>Essential only</button>
        <button className="btn" onClick={() => save(analytics)}>Save my choice</button>
        <button className="btn primary" onClick={() => save(true)}>Allow all</button>
      </div>
    </div>
  );
}
