import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, ShieldCheck } from 'lucide-react';
import { DELIVERY } from '../utils/format.js';

export function Logo({ to = '/', light = false }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2 font-display text-xl font-bold ${light ? 'text-white' : 'text-brand-900'}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-800 text-white"><ShieldCheck size={18} aria-hidden /></span>
      SafeHer
    </Link>
  );
}

export function Notice({ kind = 'info', children, className = '' }) {
  const styles = {
    info: 'bg-brand-50 border-brand-200 text-brand-900',
    error: 'bg-red-50 border-red-200 text-red-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warn: 'bg-amber-50 border-amber-200 text-amber-900'
  }[kind];
  const Icon = kind === 'error' || kind === 'warn' ? AlertCircle : kind === 'success' ? CheckCircle2 : Info;
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-2.5 rounded-xl border p-3 text-sm ${styles} ${className}`}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function PasswordInput({ id, value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} className="input pr-11" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} required />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-brand-600 hover:bg-brand-50">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function StatusBadge({ status }) {
  const d = DELIVERY[status] || DELIVERY.unknown;
  return <span title={d.help} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.cls}`}>{d.label}</span>;
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-brand-700" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-2xl font-bold text-brand-950 sm:text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export const Disclaimer = () => (
  <p className="text-xs leading-relaxed text-brand-800/80">
    SafeHer is an academic project demonstration. It does not contact police, ambulance or any emergency service, and it is not a replacement for them.
  </p>
);
