import { useEffect, useState } from 'react';
import { Mail, MessageSquare, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { Field, Notice, PageHeader, Spinner } from '../components/ui.jsx';

const EMPTY = { contact_name: '', phone: '', email: '', sms_enabled: true, email_enabled: true, consent_confirmed: false };

function ContactForm({ initial, onSaved, onCancel }) {
  const [f, setF] = useState({ ...EMPTY, ...initial, phone: initial?.phone || '', email: initial?.email || '' });
  const [error, setError] = useState(''); const [fields, setFields] = useState({}); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setFields({});
    const body = { contact_name: f.contact_name, phone: f.phone || null, email: f.email || null, sms_enabled: f.sms_enabled, email_enabled: f.email_enabled, consent_confirmed: f.consent_confirmed };
    try { initial?.id ? await api.put(`/contacts/${initial.id}`, body) : await api.post('/contacts', body); onSaved(); }
    catch (err) { setError(err.message); setFields(err.fields || {}); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-4" noValidate>
      <h2 className="text-xl font-bold">{initial?.id ? 'Edit contact' : 'Add a trusted contact'}</h2>
      {error && <Notice kind="error">{error}</Notice>}
      <Field label="Name" htmlFor="cn" error={fields.contact_name}><input id="cn" className="input" value={f.contact_name} onChange={set('contact_name')} required /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone with country code" htmlFor="cp" error={fields.phone} hint="Example: +919876543210"><input id="cp" type="tel" className="input" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Email" htmlFor="ce" error={fields.email}><input id="ce" type="email" className="input" value={f.email} onChange={set('email')} /></Field>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-700" checked={f.sms_enabled} onChange={set('sms_enabled')} /> Send SMS</label>
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-700" checked={f.email_enabled} onChange={set('email_enabled')} /> Send email</label>
      </div>
      <div>
        <label className="flex items-start gap-3 rounded-xl bg-brand-50 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-brand-700" checked={f.consent_confirmed} onChange={set('consent_confirmed')} />
          <span>I confirm this person has given permission to receive SafeHer demonstration alerts by SMS and email.</span>
        </label>
        {fields.consent_confirmed && <p className="field-error">{fields.consent_confirmed}</p>}
      </div>
      <div className="flex gap-3"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save contact'}</button><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function Contacts() {
  const [list, setList] = useState(null); const [max, setMax] = useState(5);
  const [editing, setEditing] = useState(null); // null | 'new' | contact
  const [err, setErr] = useState('');
  const load = () => api.get('/contacts').then((d) => { setList(d.contacts); setMax(d.max); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const saved = () => { setEditing(null); load(); };
  const remove = async (c) => {
    if (!window.confirm(`Remove ${c.contact_name} from your trusted contacts?`)) return;
    try { await api.del(`/contacts/${c.id}`); load(); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <PageHeader title="Trusted contacts">
        {!editing && list && <button className="btn-primary" disabled={list.length >= max} onClick={() => setEditing('new')}><Plus size={16} /> Add contact</button>}
      </PageHeader>
      {err && <Notice kind="error" className="mb-4">{err}</Notice>}
      {editing ? (
        <div className="max-w-2xl"><ContactForm initial={editing === 'new' ? null : editing} onSaved={saved} onCancel={() => setEditing(null)} /></div>
      ) : !list ? <Spinner /> : list.length === 0 ? (
        <div className="card max-w-2xl text-center"><p className="font-display text-xl font-bold">No contacts yet</p><p className="mt-1 text-sm text-brand-800">Add up to {max} people who agree to receive SafeHer demonstration alerts.</p><button className="btn-primary mt-4" onClick={() => setEditing('new')}><Plus size={16} /> Add your first contact</button></div>
      ) : (
        <>
          <p className="mb-3 text-sm text-brand-800">{list.length} of {max} contacts saved.</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {list.map((c) => (
              <li key={c.id} className="card !p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><h3 className="truncate text-lg font-bold">{c.contact_name}</h3>
                    <p className="mt-2 flex items-center gap-2 text-sm"><MessageSquare size={15} className="shrink-0 text-brand-600" />{c.phone || <span className="text-brand-700/60">No phone</span>}<span className={`rounded-full px-2 text-[11px] font-semibold ${c.sms_enabled && c.phone ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{c.sms_enabled && c.phone ? 'On' : 'Off'}</span></p>
                    <p className="mt-1 flex items-center gap-2 text-sm"><Mail size={15} className="shrink-0 text-brand-600" /><span className="truncate">{c.email || <span className="text-brand-700/60">No email</span>}</span><span className={`rounded-full px-2 text-[11px] font-semibold ${c.email_enabled && c.email ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{c.email_enabled && c.email ? 'On' : 'Off'}</span></p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button className="btn-ghost !min-h-[40px] !px-3" onClick={() => setEditing(c)} aria-label={`Edit ${c.contact_name}`}><Pencil size={16} /></button>
                    <button className="btn-ghost !min-h-[40px] !px-3 text-red-700" onClick={() => remove(c)} aria-label={`Delete ${c.contact_name}`}><Trash2 size={16} /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
