import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, MapPin, RefreshCw } from 'lucide-react';
import { api } from '../services/api.js';
import { EVENT_STATUS, fmtDate } from '../utils/format.js';
import { Notice, PageHeader, Spinner } from '../components/ui.jsx';
import NotificationList from '../components/NotificationList.jsx';

export function History() {
  const [events, setEvents] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get('/emergency-events?limit=50').then((d) => setEvents(d.events)).catch((e) => setErr(e.message)); }, []);
  return (
    <>
      <PageHeader title="Emergency history" />
      {err && <Notice kind="error">{err}</Notice>}
      {!events && !err ? <Spinner /> : events?.length === 0 ? (
        <div className="card max-w-2xl text-center"><p className="font-display text-xl font-bold">No activations yet</p><p className="mt-1 text-sm text-brand-800">Events appear here after an activation, with the result of every SMS and email.</p></div>
      ) : (
        <ul className="grid gap-3">
          {events?.map((e) => {
            const sms = e.notifications.filter((n) => n.channel === 'SMS'), mail = e.notifications.filter((n) => n.channel === 'EMAIL');
            const sum = (l) => (l.length ? `${l.filter((n) => n.delivery_status === 'delivered').length} delivered, ${l.filter((n) => n.delivery_status === 'accepted').length} accepted, ${l.filter((n) => n.delivery_status === 'failed').length} failed` : 'none sent');
            return (
              <li key={e.id}>
                <Link to={`/history/${e.id}`} className="card flex items-center justify-between gap-3 !p-4 transition hover:border-brand-300">
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold">{fmtDate(e.created_at)} <span className="font-normal text-brand-700">· “{e.activation_phrase}”</span></p>
                    <p className="flex items-center gap-1.5 text-sm text-brand-800"><MapPin size={14} />{e.location_available ? 'Location shared' : 'Location unavailable'} · {EVENT_STATUS[e.event_status]}</p>
                    <p className="text-xs text-brand-700/80">SMS: {sum(sms)} · Email: {sum(mail)}</p>
                  </div>
                  <ChevronRight className="shrink-0 text-brand-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function EventDetail() {
  const { id } = useParams();
  const [ev, setEv] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api.get(`/emergency-events/${id}`).then((d) => setEv(d.event)).catch((e) => setErr(e.message)); }, [id]);
  const refresh = async () => { setBusy(true); setErr(''); try { setEv((await api.post(`/emergency-events/${id}/refresh`)).event); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <>
      <Link to="/history" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700"><ArrowLeft size={16} /> All history</Link>
      {err && <Notice kind="error" className="mb-4">{err}</Notice>}
      {!ev && !err && <Spinner />}
      {ev && (
        <div className="card max-w-3xl">
          <h1 className="text-2xl font-bold">{fmtDate(ev.created_at)}</h1>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-brand-700">Activation phrase</dt><dd className="font-semibold">“{ev.activation_phrase}”</dd></div>
            <div><dt className="text-brand-700">Result</dt><dd className="font-semibold">{EVENT_STATUS[ev.event_status]}</dd></div>
            <div><dt className="text-brand-700">Location</dt><dd className="font-semibold">{ev.maps_link ? <a className="text-brand-700 underline" href={ev.maps_link} target="_blank" rel="noreferrer">Open in Google Maps</a> : 'Unavailable'}</dd></div>
            <div><dt className="text-brand-700">Event ID</dt><dd className="break-all font-mono text-xs">{ev.id}</dd></div>
          </dl>
          <div className="mt-6 flex items-center justify-between"><h2 className="text-lg font-bold">Notification results</h2>
            <button className="btn-soft !min-h-[40px]" onClick={refresh} disabled={busy}><RefreshCw size={15} className={busy ? 'animate-spin' : ''} /> Check delivery status</button></div>
          <p className="mb-2 text-xs text-brand-700">“Accepted” means the provider took the message. Only “Delivered” is confirmed by the provider.</p>
          <NotificationList items={ev.notifications} />
        </div>
      )}
    </>
  );
}
