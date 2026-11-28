import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, KeyRound, MapPin, Mic, MicOff, Play, Square, Users, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useMonitor } from '../context/MonitorContext.jsx';
import { api } from '../services/api.js';
import { EVENT_STATUS, fmtDate } from '../utils/format.js';
import { Notice, PageHeader, Spinner, StatusBadge } from '../components/ui.jsx';

const STATUS = {
  unsupported: ['Unsupported browser', 'bg-slate-100 text-slate-700'],
  not_configured: ['Not configured', 'bg-amber-100 text-amber-800'],
  ready: ['Ready', 'bg-brand-100 text-brand-800'],
  listening: ['Listening', 'bg-emerald-100 text-emerald-800'],
  detected: ['Phrase detected', 'bg-purple-200 text-purple-900'],
  error: ['Error', 'bg-red-100 text-red-800']
};
const LOC = { unknown: 'Not checked yet', granted: 'Allowed', denied: 'Denied: alerts will say location is unavailable', unavailable: 'Unavailable on this device' };

export default function Dashboard() {
  const { user } = useAuth();
  const m = useMonitor();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api.get('/contacts'), api.get('/emergency-events?limit=5')])
      .then(([c, e]) => setData({ contacts: c.contacts, events: e.events }))
      .catch((e) => setErr(e.message));
  }, [m.alert?.stage === 'done']);

  const [label, cls] = STATUS[m.status];
  const listening = m.status === 'listening';
  const last = data?.events?.[0];
  const recent = (data?.events || []).flatMap((e) => e.notifications.map((n) => ({ ...n, at: e.created_at }))).slice(0, 6);

  return (
    <>
      <PageHeader title={`Welcome, ${user.full_name.split(' ')[0]}`} />
      {err && <Notice kind="error" className="mb-4">{err}</Notice>}

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2" aria-labelledby="mon">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="mon" className="text-xl font-bold">Voice monitoring</h2>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cls}`} role="status">
              {listening && <span className="h-2 w-2 rounded-full bg-emerald-600" />}{label}
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative grid h-28 w-28 shrink-0 place-items-center">
              {listening && <span className="ring-pulse absolute inset-0 rounded-full bg-brand-300" aria-hidden />}
              <span className={`relative grid h-24 w-24 place-items-center rounded-full ${listening ? 'bg-brand-800 text-white' : 'bg-brand-100 text-brand-700'}`}>{listening ? <Mic size={34} /> : <MicOff size={34} />}</span>
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-sm text-brand-800">Activation phrase</p>
              <p className="font-display text-2xl font-bold">{user.activation_phrase ? `“${user.activation_phrase}”` : 'None yet'}</p>
              {listening && m.heard && <p className="mt-1 truncate text-xs text-brand-700">Heard: {m.heard}</p>}
              <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                {listening || m.status === 'detected'
                  ? <button className="btn-danger" onClick={m.stop}><Square size={16} /> Stop monitoring</button>
                  : <button className="btn-primary" onClick={m.start} disabled={m.status === 'unsupported' || m.status === 'not_configured'}><Play size={16} /> Start monitoring</button>}
                {user.activation_phrase && <button className="btn-ghost" onClick={m.triggerManually} title="Runs the same alert flow without speaking"><Zap size={16} /> Send demo alert</button>}
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {m.status === 'unsupported' && <Notice kind="warn">This browser has no speech recognition. Use Chrome or Edge. You can still send a demo alert with the button above.</Notice>}
            {m.status === 'not_configured' && <Notice kind="warn">Set your activation phrase first. <Link className="font-semibold underline" to="/voice">Go to voice setup</Link></Notice>}
            {m.error && <Notice kind="error">{m.error}</Notice>}
            {m.warning && <Notice kind="warn">{m.warning}</Notice>}
            {data && data.contacts.length === 0 && <Notice kind="warn">You have no trusted contacts, so an activation would notify nobody. <Link className="font-semibold underline" to="/contacts">Add contacts</Link></Notice>}
            <Notice><span className="font-semibold">Keep this page open.</span> Monitoring runs only while SafeHer is open with the screen on. It cannot listen when the browser is closed or the phone is locked.</Notice>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="card">
            <h2 className="text-lg font-bold">Overview</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center gap-3"><Users size={18} className="text-brand-600" /><dt className="text-brand-800">Trusted contacts</dt><dd className="ml-auto font-bold">{data ? `${data.contacts.length} / 5` : '…'}</dd></div>
              <div className="flex items-center gap-3"><Clock size={18} className="text-brand-600" /><dt className="text-brand-800">Last activation</dt><dd className="ml-auto text-right font-bold">{data ? (last ? fmtDate(last.created_at) : 'None yet') : '…'}</dd></div>
              <div className="flex items-center gap-3"><MapPin size={18} className="text-brand-600" /><dt className="text-brand-800">Location</dt><dd className="ml-auto text-right text-xs font-semibold">{LOC[m.locStatus]}</dd></div>
              <div className="flex items-center gap-3"><KeyRound size={18} className="text-brand-600" /><dt className="text-brand-800">Verification</dt><dd className="ml-auto text-right text-xs font-semibold">Phrase only</dd></div>
            </dl>
          </div>
          <div className="card">
            <h2 className="text-lg font-bold">Quick links</h2>
            <div className="mt-3 grid gap-2">
              <Link className="btn-soft justify-start" to="/profile">Profile</Link>
              <Link className="btn-soft justify-start" to="/contacts">Trusted contacts</Link>
              <Link className="btn-soft justify-start" to="/voice">Voice settings</Link>
            </div>
          </div>
        </aside>
      </div>

      <section className="card mt-5" aria-labelledby="recent">
        <div className="flex items-center justify-between"><h2 id="recent" className="text-xl font-bold">Recent notification results</h2><Link className="text-sm font-semibold text-brand-700 underline" to="/history">All history</Link></div>
        {!data ? <Spinner /> : recent.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-brand-800"><AlertTriangle size={16} /> No alerts yet. Results appear here after an activation.</p>
        ) : (
          <>
            {last && <p className="mt-1 text-sm text-brand-800">Latest event: {EVENT_STATUS[last.event_status]}</p>}
            <ul className="mt-3 divide-y divide-lav-200">
              {recent.map((n) => (
                <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span><span className="font-semibold">{n.contact_name}</span> · {n.channel === 'SMS' ? 'SMS' : 'Email'} <span className="text-brand-700/70">· {fmtDate(n.at)}</span></span>
                  <StatusBadge status={n.delivery_status} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
