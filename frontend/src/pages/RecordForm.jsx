import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, fieldErrors } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ENTITIES, ENTITY_ORDER, canCreate, canManage } from '../entities.js';
import Forbidden from './Forbidden.jsx';

function toInputDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Used for both "New record" (/records/new) and editing (/records/:type/:id/edit).
export default function RecordForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const params = useParams();
  const [search, setSearch] = useSearchParams();
  const editing = Boolean(params.id);

  const allowed = ENTITY_ORDER.filter((k) => canCreate(ENTITIES[k], user));
  const typeKey = editing ? params.type : search.get('type') || allowed[0];
  const entity = ENTITIES[typeKey];

  const [values, setValues] = useState({});
  const [options, setOptions] = useState({});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState(null);

  // load defaults, select options and (when editing) the existing record
  useEffect(() => {
    if (!entity) return;
    setErrors({});
    setError('');
    const initial = {};
    entity.fields.forEach((f) => {
      initial[f.name] = f.default !== undefined ? f.default : f.type === 'checkbox' ? false : '';
    });
    setValues(initial);
    entity.fields.filter((f) => f.optionsFrom).forEach((f) => {
      api(`/${f.optionsFrom}/?page_size=100`).then((res) =>
        setOptions((o) => ({ ...o, [f.name]: res.results.map((r) => [r.id, r.name || r.title]) })));
    });
    if (editing) {
      api(`/${entity.endpoint}/${params.id}/`)
        .then((r) => {
          setRecord(r);
          const next = {};
          entity.fields.forEach((f) => {
            const v = r[f.name];
            next[f.name] = f.type === 'datetime-local' ? toInputDate(v) : v === null ? '' : v;
          });
          setValues(next);
        })
        .catch((e) => setError(e.message));
    }
  }, [typeKey, params.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entity) return <Forbidden />;
  if (editing ? record && !canManage(record, user) : !canCreate(entity, user)) return <Forbidden />;

  const set = (name) => (e) =>
    setValues({ ...values, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    const body = { ...values };
    entity.fields.forEach((f) => {
      if (f.type === 'number') body[f.name] = body[f.name] === '' ? null : Number(body[f.name]);
      if (f.type === 'datetime-local' && body[f.name]) body[f.name] = new Date(body[f.name]).toISOString();
      if (f.type === 'select' && f.allowBlank && body[f.name] === '') body[f.name] = null;
    });
    try {
      const saved = await api(editing ? `/${entity.endpoint}/${params.id}/` : `/${entity.endpoint}/`, {
        method: editing ? 'PATCH' : 'POST',
        body,
      });
      navigate(`/records/${entity.key}/${saved.id}`);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) {
        setErrors(fe);
        if (fe.detail || fe.non_field_errors) setError(fe.detail || fe.non_field_errors);
      } else setError(err.message);
    }
    setBusy(false);
  };

  return (
    <>
      <div className="page-head">
        <h1>{editing ? `Edit ${entity.singular.toLowerCase()}` : `New ${entity.singular.toLowerCase()}`}</h1>
      </div>

      {!editing && allowed.length > 1 && (
        <div className="tabs" role="tablist">
          {allowed.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={k === typeKey}
              className={k === typeKey ? 'tab active' : 'tab'}
              onClick={() => setSearch({ type: k })}>
              {ENTITIES[k].singular}
            </button>
          ))}
        </div>
      )}

      <form className="form" onSubmit={submit} noValidate>
        {error && <div className="alert error" role="alert">{error}</div>}
        {entity.fields.map((f) => (
          <div key={f.name} className="field">
            {f.type === 'checkbox' ? (
              <label className="check">
                <input type="checkbox" checked={!!values[f.name]} onChange={set(f.name)} /> {f.label}
              </label>
            ) : (
              <label>{f.label}{f.required ? '' : ' (optional)'}
                {f.type === 'textarea' ? (
                  <textarea rows="5" value={values[f.name] ?? ''} onChange={set(f.name)} />
                ) : f.type === 'select' ? (
                  <select value={values[f.name] ?? ''} onChange={set(f.name)}>
                    {f.allowBlank && <option value="">None</option>}
                    {(f.options || options[f.name] || []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                ) : (
                  <input type={f.type} value={values[f.name] ?? ''} onChange={set(f.name)} />
                )}
              </label>
            )}
            {f.help && !errors[f.name] && <span className="help">{f.help}</span>}
            {errors[f.name] && <span className="field-error">{errors[f.name]}</span>}
          </div>
        ))}
        <div className="notice">{entity.notice}</div>
        <div className="row">
          <button className="btn primary" disabled={busy}>{busy ? 'Saving' : editing ? 'Save changes' : 'Submit'}</button>
          <Link className="btn" to={editing ? `/records/${entity.key}/${params.id}` : `/records/${entity.key}`}>Cancel</Link>
        </div>
      </form>
    </>
  );
}
