import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CheckCircle2, MapPin, RefreshCw, X } from 'lucide-react';
import { useMonitor } from '../context/MonitorContext.jsx';
import { api } from '../services/api.js';
import { EVENT_STATUS, LOCATION_REASON } from '../utils/format.js';
import NotificationList from './NotificationList.jsx';
import { Notice } from './ui.jsx';

export default function AlertOverlay() {
  const { alert, cancelAlert, closeAlert, retryAlert, setAlertEvent } = useMonitor();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState('');
  if (!alert) return null;

  const refresh = async () => {
    setRefreshing(true); setRefreshError('');
    try { setAlertEvent((await api.post(`/emergency-events/${alert.event.id}/refresh`)).event); }
    catch (e) { setRefreshError(e.message); }
    finally { setRefreshing(false); }
  };
  const ev = alert.event;

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-brand-950/60 p-3 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="alert-title">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        {alert.stage === 'countdown' && (
          <div className="text-center">
            <span className="relative mx-auto grid h-24 w-24 place-items-center">
              <span className="ring-pulse absolute inset-0 rounded-full bg-brand-300" />
              <span className="relative grid h-24 w-24 place-items-center rounded-full bg-brand-800 font-display text-4xl font-bold text-white">{alert.seconds}</span>
            </span>
            <h2 id="alert-title" className="mt-5 text-2xl font-bold">Activation phrase detected</h2>
            <p className="mt-2 text-sm text-brand-800">Demonstration alerts will be sent to your trusted contacts in {alert.seconds} second{alert.seconds === 1 ? '' : 's'}. Cancel now if this was accidental.</p>
            <button className="btn-primary mt-6 w-full" onClick={cancelAlert} autoFocus><X size={18} /> Cancel, this was accidental</button>
          </div>
        )}
        {alert.stage === 'sending' && (
          <div className="py-6 text-center" role="status">
            <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-700" />
            <h2 id="alert-title" className="mt-4 text-xl font-bold">Sending alerts…</h2>
            <p className="mt-1 text-sm text-brand-800">Capturing location and contacting providers.</p>
          </div>
        )}
        {alert.stage === 'error' && (
          <div>
            <h2 id="alert-title" className="text-xl font-bold">Alert could not be dispatched</h2>
            <Notice kind="error" className="mt-3">{alert.error}</Notice>
            <p className="mt-3 text-sm text-brand-800">No message was confirmed as sent. Retrying will not create a duplicate event.</p>
            <div className="mt-5 flex gap-3"><button className="btn-primary flex-1" onClick={retryAlert}>Try again</button><button className="btn-ghost flex-1" onClick={closeAlert}>Close</button></div>
          </div>
        )}
        {alert.stage === 'done' && ev && (
          <div>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-800"><BellRing size={20} /></span>
              <div>
                <h2 id="alert-title" className="text-xl font-bold">{EVENT_STATUS[ev.event_status] || 'Alert processed'}</h2>
                <p className="text-sm text-brand-800">“Accepted” means the provider took the message. Only “Delivered” is confirmed delivery.</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <MapPin size={16} className="text-brand-700" />
              {ev.maps_link ? <a className="font-semibold text-brand-700 underline" href={ev.maps_link} target="_blank" rel="noreferrer">Location shared (open map)</a> : <span>Location unavailable. {LOCATION_REASON[alert.locReason] || ''}</span>}
            </div>
            <div className="mt-3"><NotificationList items={ev.notifications} /></div>
            {refreshError && <Notice kind="error" className="mt-3">{refreshError}</Notice>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn-soft" onClick={refresh} disabled={refreshing}><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Check delivery status</button>
              <Link to={`/history/${ev.id}`} onClick={closeAlert} className="btn-ghost">View in history</Link>
              <button className="btn-primary ml-auto" onClick={closeAlert}><CheckCircle2 size={16} /> Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
