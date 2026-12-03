import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import StatusPill from '../components/StatusPill.jsx';
import { ENTITIES, ENTITY_ORDER, canCreate } from '../entities.js';
import { label } from '../format.js';
import NotFound from './NotFound.jsx';

const PAGE_SIZE = 10;

function DirectoryInner() {
  const { type } = useParams();
  const entity = ENTITIES[type];
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [term, setTerm] = useState(params.get('q') || '');
  const [status, setStatus] = useState('');
  const [ordering, setOrdering] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // reset filters when the user switches tab
  useEffect(() => {
    setStatus('');
    setOrdering('');
    setPage(1);
    setData(null);
  }, [type]);

  // wait 300 ms after typing before searching
  useEffect(() => {
    const t = setTimeout(() => { setTerm(q); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!entity) return;
    const qs = new URLSearchParams({ page, page_size: PAGE_SIZE });
    if (term) qs.set('search', term);
    if (status) qs.set('status', status);
    qs.set('ordering', ordering || entity.sorts[0][0]);
    setError('');
    api(`/${entity.endpoint}/?${qs}`)
      .then(setData)
      .catch((e) => (e.status === 403 ? navigate('/forbidden') : setError(e.message)));
  }, [type, term, status, ordering, page]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entity) return <NotFound />;
  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

  return (
    <>
      <div className="page-head">
        <h1>{entity.plural}</h1>
        {canCreate(entity, user) && (
          <Link className="btn primary" to={`/records/new?type=${entity.key}`}>New {entity.singular.toLowerCase()}</Link>
        )}
      </div>

      <div className="tabs">
        {ENTITY_ORDER.map((k) => (
          <NavLink key={k} to={`/records/${k}`} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
            {ENTITIES[k].navLabel}
          </NavLink>
        ))}
      </div>

      <div className="filters">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${entity.plural.toLowerCase()}`} aria-label="Search" />
        {entity.statuses && (
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All statuses</option>
            {entity.statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        )}
        <select value={ordering} onChange={(e) => { setOrdering(e.target.value); setPage(1); }} aria-label="Sort order">
          {entity.sorts.map(([v, l], i) => <option key={v} value={i === 0 ? '' : v}>{l}</option>)}
        </select>
      </div>

      {error && <div className="alert error">{error}</div>}
      {!data && !error && <p className="muted">Loading</p>}
      {data && data.results.length === 0 && (
        <div className="empty">
          <p>No {entity.plural.toLowerCase()} match what you searched for.</p>
          {canCreate(entity, user) && <Link className="btn" to={`/records/new?type=${entity.key}`}>Create the first one</Link>}
        </div>
      )}
      {data && data.results.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  {entity.columns.map(([k, l]) => <th key={k}>{l}</th>)}
                  {entity.statuses && <th>Status</th>}
                </tr>
              </thead>
              <tbody>
                {data.results.map((r) => (
                  <tr key={r.id}>
                    {entity.columns.map(([k, , render], i) => (
                      <td key={k}>
                        {i === 0 ? <Link to={`/records/${entity.key}/${r.id}`}>{render ? render(r) : r[k]}</Link> : render ? render(r) : r[k]}
                      </td>
                    ))}
                    {entity.statuses && <td><StatusPill status={r.status} /></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span className="muted">{data.count} {data.count === 1 ? 'record' : 'records'}, page {page} of {pages}</span>
            <div className="row">
              <button className="btn" disabled={!data.previous} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn" disabled={!data.next} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default function Directory() {
  const { type } = useParams();
  return <DirectoryInner key={type} />;
}
