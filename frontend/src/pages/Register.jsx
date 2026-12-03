import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { fieldErrors } from '../api.js';
import { useAuth } from '../auth.jsx';

function Field({ name, labelText, type = 'text', form, errors, set, children }) {
  return (
    <label>{labelText}
      {children || <input type={type} value={form[name]} onChange={set(name)} required />}
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </label>
  );
}

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: '', username: '', email: '', password: '', user_type: 'STUDENT',
    graduation_year: '', program: '', consent: false,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const set = (name) => (e) =>
    setForm({ ...form, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      await register({ ...form, graduation_year: Number(form.graduation_year) || null });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="auth-wrap">
      <form className="auth-form wide" onSubmit={submit}>
        <h1>Create an account</h1>
        {error && <div className="alert error" role="alert">{error}</div>}
        <Field form={form} errors={errors} set={set} name="first_name" labelText="Full name" />
        <div className="grid2">
          <Field form={form} errors={errors} set={set} name="username" labelText="Username" />
          <Field form={form} errors={errors} set={set} name="email" labelText="Email" type="email" />
        </div>
        <Field form={form} errors={errors} set={set} name="password" labelText="Password" type="password" />
        <div className="grid2">
          <Field form={form} errors={errors} set={set} name="user_type" labelText="I am a">
            <select value={form.user_type} onChange={set('user_type')}>
              <option value="STUDENT">Current student</option>
              <option value="ALUMNI">Alumnus</option>
            </select>
          </Field>
          <Field form={form} errors={errors} set={set} name="graduation_year" labelText="Graduation year" type="number" />
        </div>
        <label>Programme (optional)
          <input value={form.program} onChange={set('program')} placeholder="For example, BCA" />
        </label>
        <div className="notice">
          We collect your name, email, programme and graduation year to run your account, match mentors and
          register you for events. We keep it while your account is active and delete it when you erase your
          account. You can view, correct or erase it from My account.
        </div>
        <label className="check">
          <input type="checkbox" checked={form.consent} onChange={set('consent')} />
          I have read the <Link to="/privacy" target="_blank">privacy policy</Link> and agree to this use of my data.
        </label>
        {errors.consent && <span className="field-error">{errors.consent}</span>}
        <button className="btn primary" disabled={busy}>{busy ? 'Creating account' : 'Create account'}</button>
        <p className="muted">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
