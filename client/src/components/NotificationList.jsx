import { Mail, MessageSquare } from 'lucide-react';
import { StatusBadge } from './ui.jsx';

export default function NotificationList({ items = [] }) {
  if (!items.length) return <p className="text-sm text-brand-800/80">No messages were sent for this event.</p>;
  return (
    <ul className="divide-y divide-lav-200">
      {items.map((n) => (
        <li key={n.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
              {n.channel === 'SMS' ? <MessageSquare size={16} aria-label="SMS" /> : <Mail size={16} aria-label="Email" />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{n.contact_name} <span className="font-normal text-brand-700">· {n.channel === 'SMS' ? 'SMS' : 'Email'}</span></p>
              <p className="truncate text-xs text-brand-700/80">{n.recipient}</p>
              {n.error_message && <p className="mt-1 text-xs text-red-700">{n.error_message}</p>}
            </div>
          </div>
          <StatusBadge status={n.delivery_status} />
        </li>
      ))}
    </ul>
  );
}
