import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import StatusPill from '../components/StatusPill.jsx';
import { ENTITIES, ENTITY_ORDER, canCreate } from '../entities.js';
import { fmtDateTime, fmtMoney } from '../format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard/')
      .then(setData)
      .catch((e) => (e.status === 403 ? navigate('/forbidden') : setError(e.message)));
  }, [navigate]);

  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <p className="muted">Loading dashboard</p>;

  const quick = ENTITY_ORDER.filter((k) => canCreate(ENTITIES[k], user));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome, {user.first_name || user.username}</h1>
          <p className="muted">Figures shown cover {data.scope}.</p>
        </div>
        <div className="row">
          {quick.map((k) => (
            <Link key={k} className="btn primary" to={`/records/new?type=${k}`}>
              New {ENTITIES[k].singular.toLowerCase()}
            </Link>
          ))}
        </div>
      </div>

      <div className="kpis">
        {data.kpis.map((k) => (
          <div key={k.key} className="kpi">
            <b>{k.key === 'received' ? fmtMoney(k.value) : k.value}</b>
            <span>{k.key === 'received' ? 'Contributions received' : k.label}</span>
          </div>
        ))}
      </div>

      <h2>Recent activity</h2>
      {data.recent.length === 0 ? (
        <p className="muted">Nothing here yet. Create a record to get started.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Type</th><th>Item</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {data.recent.map((a) => (
                <tr key={`${a.type}-${a.id}`}>
                  <td>{ENTITIES[a.type].singular}</td>
                  <td><Link to={`/records/${a.type}/${a.id}`}>{a.title}</Link></td>
                  <td><StatusPill status={a.status} /></td>
                  <td>{fmtDateTime(a.when)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
