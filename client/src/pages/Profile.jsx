import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { Field, Notice, PageHeader } from '../components/ui.jsx';

// Resize to a small square JPEG so it stays well under the server limit.
function toSmallImage(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return reject(new Error('Choose a PNG, JPEG or WebP image.'));
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 192, c = document.createElement('canvas'); c.width = c.height = size;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('That image could not be read.'));
    img.src = url;
  });
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ full_name: user.full_name, email: user.email, phone: user.phone || '' });
  const [image, setImage] = useState(user.profile_image || null);
  const [msg, setMsg] = useState(null);
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const pick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { setImage(await toSmallImage(file)); setMsg(null); } catch (err) { setMsg({ kind: 'error', text: err.message }); }
    e.target.value = '';
  };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null); setFields({});
    try {
      const d = await api.put('/profile', { ...form, phone: form.phone || null, profile_image: image });
      setUser(d.user); setMsg({ kind: 'success', text: 'Profile saved.' });
    } catch (err) { setMsg({ kind: 'error', text: err.message }); setFields(err.fields || {}); }
    finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Your profile" />
      <form onSubmit={submit} className="card max-w-2xl space-y-5" noValidate>
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        <div className="flex items-center gap-4">
          {image ? <img src={image} alt="Your profile" className="h-20 w-20 rounded-full object-cover ring-2 ring-brand-200" />
            : <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-100 font-display text-2xl font-bold text-brand-700">{form.full_name.trim().charAt(0).toUpperCase() || '?'}</span>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-soft" onClick={() => fileRef.current.click()}><Camera size={16} /> {image ? 'Change photo' : 'Add photo'}</button>
            {image && <button type="button" className="btn-ghost" onClick={() => setImage(null)}><Trash2 size={16} /> Remove</button>}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pick} />
          </div>
        </div>
        <Field label="Full name" htmlFor="n" error={fields.full_name}><input id="n" className="input" value={form.full_name} onChange={set('full_name')} required /></Field>
        <Field label="Email" htmlFor="e" error={fields.email}><input id="e" type="email" className="input" value={form.email} onChange={set('email')} required /></Field>
        <Field label="Phone number" htmlFor="p" error={fields.phone} hint="Include the country code, e.g. +919876543210."><input id="p" type="tel" className="input" value={form.phone} onChange={set('phone')} /></Field>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
    </>
  );
}
