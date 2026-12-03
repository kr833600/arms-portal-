import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, fieldErrors } from '../api.js';
import { useAuth } from '../auth.jsx';
import { fmtDateTime, ROLE_LABEL } from '../format.js';

export default function Account() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: user.first_name || '', email: user.email || '', program: user.program || '',
    current_employer: user.current_employer || '', city: user.city || '',
    graduation_year: user.graduation_year || '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setErrors({});
    setMessage('');
    setError('');
    try {
      const updated = await api('/auth/me/', {
        method: 'PATCH',
        body: { ...form, graduation_year: form.graduation_year === '' ? null : Number(form.graduation_year) },
      });
      setUser(updated);
      setMessage('Your details were updated.');
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setError(err.message);
    }
  };

  const download = async () => {
    setError('');
    try {
      const data = await api('/auth/export/');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arms-data-${user.username}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const erase = async (e) => {
    e.preventDefault();
    if (!window.confirm('Erase your account and personal data permanently?')) return;
    setError('');
    try {
      await api('/auth/erase/', { method: 'POST', body: { password } });
      await logout().catch(() => {});
      navigate('/');
    } catch (err) {
      const fe = fieldErrors(err);
      setError(fe.password || err.message);
    }
  };

  const text = (name, labelText, type = 'text') => (
    <label>{labelText}
      <input type={type} value={form[name]} onChange={set(name)} />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </label>
  );

  return (
    <>
      <div className="page-head"><h1>My account</h1></div>
      {message && <div className="alert ok" role="status">{message}</div>}
      {error && <div className="alert error" role="alert">{error}</div>}

      <dl className="facts">
        <div><dt>Username</dt><dd>{user.username}</dd></div>
        <div><dt>Role</dt><dd>{ROLE_LABEL[user.role]}{user.department_name ? `, ${user.department_name}` : ''}</dd></div>
        <div><dt>Member type</dt><dd>{user.user_type === 'ALUMNI' ? 'Alumnus' : 'Student'}</dd></div>
        <div><dt>Chapter</dt><dd>{user.chapter_name || 'Not a member of a chapter'}</dd></div>
        <div><dt>Privacy consent</dt><dd>{user.consent_at ? `Given on ${fmtDateTime(user.consent_at)}` : 'Not recorded'}</dd></div>
      </dl>

      <h2>Correct your details</h2>
      <form className="form" onSubmit={save}>
        {text('first_name', 'Full name')}
        {text('email', 'Email', 'email')}
        {text('program', 'Programme')}
        {text('graduation_year', 'Graduation year', 'number')}
        {text('current_employer', 'Current employer')}
        {text('city', 'City')}
        <div className="row"><button className="btn primary">Save changes</button></div>
      </form>

      <h2>Your data</h2>
      <p className="muted">Download a copy of everything stored about you: account details, mentorship requests, contributions and event registrations.</p>
      <button className="btn" onClick={download}>Download my data</button>

      {!(user.role === 'ADMIN') && (
        <>
          <h2>Erase my account</h2>
          <p className="muted">
            This deletes your profile, mentorship requests and event registrations. Contribution records are kept
            for the university&apos;s accounts but are no longer linked to you. Enter your password to confirm.
          </p>
          <form className="form inline" onSubmit={erase}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" required />
            <button className="btn danger">Erase my account</button>
          </form>
        </>
      )}
    </>
  );
}
