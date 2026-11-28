export const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const DELIVERY = {
  pending: { label: 'Pending', cls: 'bg-slate-100 text-slate-700', help: 'Waiting to be sent.' },
  accepted: { label: 'Accepted', cls: 'bg-amber-100 text-amber-800', help: 'The provider accepted the message. Delivery is not confirmed yet.' },
  delivered: { label: 'Delivered', cls: 'bg-emerald-100 text-emerald-800', help: 'The provider confirmed delivery.' },
  failed: { label: 'Failed', cls: 'bg-red-100 text-red-800', help: 'The message could not be sent.' },
  unknown: { label: 'Unknown', cls: 'bg-slate-100 text-slate-700', help: 'The provider reported a status SafeHer does not recognise.' }
};

export const EVENT_STATUS = {
  created: 'Not dispatched',
  dispatching: 'Dispatching',
  completed: 'All alerts accepted by providers',
  partial_failure: 'Some alerts failed',
  failed: 'All alerts failed',
  no_recipients: 'No contacts to notify'
};

export const LOCATION_REASON = {
  denied: 'Location permission was denied.',
  timeout: 'Location request timed out.',
  unavailable: 'Location is unavailable on this device.',
  unsupported: 'This browser does not support location.'
};

export function getLocation() {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ ok: false, reason: 'unsupported' });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => resolve({ ok: false, reason: e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}
