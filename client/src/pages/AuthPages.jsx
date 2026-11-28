import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo, Field, Notice, PasswordInput, Disclaimer } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center"><Logo /></div>
        <div className="card">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mb-5 mt-1 text-sm text-brand-800">{subtitle}</p>
          {children}
        </div>
        <p className="mt-5 text-center text-sm text-brand-800">{footer}</p>
        <div className="mt-6 text-center"><Disclaimer /></div>
      </div>
    </div>
  );
}

function useForm(initial, submit, onDone) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));
  const onSubmit = async (e) => {
    e.preventDefault(); setError(''); setFields({}); setBusy(true);
    try { await submit(values); onDone(); } catch (err) { setError(err.message); setFields(err.fields || {}); } finally { setBusy(false); }
  };
  return { values, set, error, fields, busy, onSubmit };
}

export function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/dashboard';
  const f = useForm({ email: '', password: '' }, login, () => nav(from, { replace: true }));
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <Shell title="Welcome back" subtitle="Log in to manage your contacts and monitoring." footer={<>New to SafeHer? <Link className="font-semibold text-brand-700 underline" to="/register">Create an account</Link></>}>
      <form onSubmit={f.onSubmit} className="space-y-4" noValidate>
        {f.error && <Notice kind="error">{f.error}</Notice>}
        <Field label="Email" htmlFor="email" error={f.fields.email}><input id="email" className="input" type="email" autoComplete="email" value={f.values.email} onChange={f.set('email')} required /></Field>
        <Field label="Password" htmlFor="password"><PasswordInput id="password" autoComplete="current-password" value={f.values.password} onChange={f.set('password')} /></Field>
        <button className="btn-primary w-full" disabled={f.busy}>{f.busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Shell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const f = useForm({ full_name: '', email: '', phone: '', password: '' }, register, () => nav('/dashboard', { replace: true }));
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <Shell title="Create your account" subtitle="Set up your safety profile in a few minutes." footer={<>Already registered? <Link className="font-semibold text-brand-700 underline" to="/login">Log in</Link></>}>
      <form onSubmit={f.onSubmit} className="space-y-4" noValidate>
        {f.error && <Notice kind="error">{f.error}</Notice>}
        <Field label="Full name" htmlFor="name" error={f.fields.full_name}><input id="name" className="input" autoComplete="name" value={f.values.full_name} onChange={f.set('full_name')} required /></Field>
        <Field label="Email" htmlFor="email" error={f.fields.email}><input id="email" className="input" type="email" autoComplete="email" value={f.values.email} onChange={f.set('email')} required /></Field>
        <Field label="Phone (optional)" htmlFor="phone" error={f.fields.phone} hint="Include the country code, e.g. +919876543210."><input id="phone" className="input" type="tel" autoComplete="tel" value={f.values.phone} onChange={f.set('phone')} /></Field>
        <Field label="Password" htmlFor="password" error={f.fields.password} hint="At least 8 characters with a letter and a number."><PasswordInput id="password" autoComplete="new-password" value={f.values.password} onChange={f.set('password')} /></Field>
        <button className="btn-primary w-full" disabled={f.busy}>{f.busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}
