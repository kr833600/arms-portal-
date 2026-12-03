import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import StatusPill from '../components/StatusPill.jsx';
import { ENTITIES, canManage } from '../entities.js';
import NotFound from './NotFound.jsx';

const ACTION_LABEL = {
  'mentorship.ACCEPTED': 'Accept request',
  'mentorship.DECLINED': 'Decline request',
  'mentorship.COMPLETED': 'Mark as completed',
  'donations.RECEIVED': 'Mark as received',
  'donations.CANCELLED': 'Cancel pledge',
  'events.CLOSED': 'Close registration',
  'events.OPEN': 'Reopen registration',
  'events.CANCELLED': 'Cancel event',
};

export default function RecordDetail() {
  const { type, id } = useParams();
  const entity = ENTITIES[type];
  const { user } = useAuth();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [mentors, setMentors] = useState([]);
  const [mentorId, setMentorId] = useState('');
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!entity) return;
    api(`/${entity.endpoint}/${id}/`)
      .then(setRecord)
      .catch((e) => {
        if (e.status === 404) setNotFound(true);
        else if (e.status === 403) navigate('/forbidden');
        else setError(e.message);
      });
  }, [type, id]); // eslint-disable-line react-hooks/exhaustive-deps

  const manage = record && canManage(record, user);

  useEffect(() => {
    if (type === 'mentorship' && manage && record.status === 'PENDING') {
      api('/mentors/').then(setMentors).catch(() => setMentors([]));
    }
  }, [type, manage, record?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entity || notFound) return <NotFound />;
  if (error) return <div className="alert error">{error}</div>;
  if (!record) return <p className="muted">Loading</p>;

  const run = async (path, method = 'POST', body) => {
    setBusy(true);
    setError('');
    try {
      const res = await api(path, { method, body });
      if (res) setRecord(res);
      return res;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const transition = (next) => {
    const body = { status: next };
    if (type === 'mentorship' && next === 'ACCEPTED') {
      if (!mentorId && !record.mentor) {
        setError('Choose a mentor before accepting this request.');
        return;
      }
      if (mentorId) body.mentor = Number(mentorId);
    }
    run(`/${entity.endpoint}/${id}/`, 'PATCH', body);
  };

  const remove = async () => {
    if (!window.confirm('Delete this record permanently? This cannot be undone.')) return;
    try {
      await api(`/${entity.endpoint}/${id}/`, { method: 'DELETE' });
      navigate(`/records/${type}`);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <p className="crumbs"><Link to={`/records/${type}`}>{entity.plural}</Link></p>
      <div className="page-head">
        <h1>{record.title || record.name || record.topic || record.reference}</h1>
        {record.status && <StatusPill status={record.status} />}
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      <dl className="facts">
        {entity.rows(record).map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      <div className="actions">
        {type === 'events' && record.status === 'OPEN' && (
          record.is_registered ? (
            <button className="btn" disabled={busy} onClick={() => run(`/events/${id}/unregister/`)}>Cancel my registration</button>
          ) : (
            <button className="btn primary" disabled={busy || record.registered_count >= record.capacity}
              onClick={() => run(`/events/${id}/register/`)}>
              {record.registered_count >= record.capacity ? 'Event is full' : 'Register for this event'}
            </button>
          )
        )}
        {type === 'chapters' && (
          record.is_member ? (
            <button className="btn" disabled={busy} onClick={() => run(`/chapters/${id}/leave/`)}>Leave this chapter</button>
          ) : (
            <button className="btn primary" disabled={busy} onClick={() => run(`/chapters/${id}/join/`)}>Join this chapter</button>
          )
        )}

        {manage && type === 'mentorship' && record.status === 'PENDING' && (
          <select value={mentorId} onChange={(e) => setMentorId(e.target.value)} aria-label="Assign mentor">
            <option value="">Assign a mentor</option>
            {mentors.map((m) => <option key={m.id} value={m.id}>{m.name}{m.detail ? `, ${m.detail}` : ''}</option>)}
          </select>
        )}
        {manage && record.allowed_next && record.allowed_next.map((next) => (
          <button key={next} className={next === 'DECLINED' || next === 'CANCELLED' ? 'btn' : 'btn primary'}
            disabled={busy} onClick={() => transition(next)}>
            {ACTION_LABEL[`${type}.${next}`] || next}
          </button>
        ))}
        {manage && (type === 'chapters' || type === 'events') && (
          <Link className="btn" to={`/records/${type}/${id}/edit`}>Edit details</Link>
        )}
        {user.role === 'ADMIN' && <button className="btn danger" onClick={remove}>Delete record</button>}
      </div>
    </>
  );
}
