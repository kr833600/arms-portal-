import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function NotFound() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  const search = (e) => {
    e.preventDefault();
    navigate(user ? `/records/chapters?q=${encodeURIComponent(q)}` : '/login');
  };

  return (
    <div className="state-page">
      <h1>Page not found</h1>
      <p>The resource you are looking for has been relocated or does not exist.</p>
      {user && (
        <form className="row" onSubmit={search}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chapters" aria-label="Search chapters" />
          <button className="btn" type="submit">Search</button>
        </form>
      )}
      <Link className="btn primary" to={user ? '/dashboard' : '/'}>
        {user ? 'Back to the dashboard' : 'Back to the start page'}
      </Link>
    </div>
  );
}
