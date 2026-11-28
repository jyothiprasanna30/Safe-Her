import { useRef, useState } from 'react';
import { CheckCircle2, Mic, ShieldAlert, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useMonitor, createRecognition, speechSupported } from '../context/MonitorContext.jsx';
import { api } from '../services/api.js';
import { LANGUAGES, phraseMatches } from '../utils/phrase.js';
import { Field, Notice, PageHeader } from '../components/ui.jsx';

const NEEDED = 3;

export default function VoiceSetup() {
  const { user, setUser } = useAuth();
  const mon = useMonitor();
  const [phrase, setPhrase] = useState(user.activation_phrase || '');
  const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState(null); const [micMsg, setMicMsg] = useState(null);
  const [rec, setRec] = useState({ state: 'idle', heard: '', matches: 0, tries: 0, error: '' });
  const recRef = useRef(null);
  const saved = Boolean(user.activation_phrase);
  const monitoring = mon.status === 'listening' || mon.status === 'detected';

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { const d = await api.put('/voice/settings', { activation_phrase: phrase }); setUser({ ...user, activation_phrase: d.activation_phrase }); setPhrase(d.activation_phrase); setRec({ state: 'idle', heard: '', matches: 0, tries: 0, error: '' }); setMsg({ kind: 'success', text: 'Activation phrase saved. Practise it below.' }); }
    catch (err) { setMsg({ kind: 'error', text: err.message }); } finally { setBusy(false); }
  };

  const testMic = async () => {
    setMicMsg(null); setLevel(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount); let peak = 0; const t0 = performance.now();
      const tick = () => {
        an.getByteFrequencyData(buf); const v = Math.max(...buf) / 255; peak = Math.max(peak, v); setLevel(v);
        if (performance.now() - t0 < 3500) requestAnimationFrame(tick);
        else { stream.getTracks().forEach((t) => t.stop()); ctx.close(); setLevel(null); setMicMsg(peak > 0.15 ? { kind: 'success', text: 'Microphone works. Sound was detected.' } : { kind: 'warn', text: 'Microphone access works, but no sound was detected. Speak while testing or check the input device.' }); }
      };
      tick();
    } catch { setLevel(null); setMicMsg({ kind: 'error', text: 'Microphone permission was denied or no microphone was found.' }); }
  };

  const listenOnce = () => {
    if (!saved) return;
    const r = createRecognition(); recRef.current = r;
    r.lang = mon.lang; r.interimResults = false; r.maxAlternatives = 3; r.continuous = false;
    setRec((s) => ({ ...s, state: 'listening', error: '' }));
    r.onresult = (e) => {
      const alts = [...e.results[0]].map((a) => a.transcript);
      const ok = alts.some((t) => phraseMatches(t, user.activation_phrase));
      setRec((s) => ({ ...s, state: ok ? 'matched' : 'nomatch', heard: alts[0], tries: s.tries + 1, matches: s.matches + (ok ? 1 : 0) }));
    };
    r.onerror = (e) => setRec((s) => ({ ...s, state: 'error', error: e.error === 'not-allowed' ? 'Microphone permission was denied.' : e.error === 'no-speech' ? 'No speech was heard. Try again.' : e.error === 'network' ? 'Network error in speech recognition.' : `Recognition error: ${e.error}` }));
    r.onend = () => setRec((s) => (s.state === 'listening' ? { ...s, state: 'idle' } : s));
    try { r.start(); } catch { setRec((s) => ({ ...s, state: 'error', error: 'Could not start recognition.' })); }
  };

  return (
    <>
      <PageHeader title="Voice settings" />
      <div className="grid max-w-5xl gap-5 lg:grid-cols-2">
        {!speechSupported && <Notice kind="warn" className="lg:col-span-2">This browser does not support the Web Speech API, so phrase recognition is unavailable. Use Chrome or Edge. You can still save a phrase.</Notice>}

        <form onSubmit={save} className="card space-y-4">
          <h2 className="text-xl font-bold">1. Activation phrase</h2>
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <Field label="Your phrase" htmlFor="ph" hint="At least two words. Choose something you would not say by accident, e.g. “blue lotus tonight”.">
            <input id="ph" className="input" value={phrase} onChange={(e) => setPhrase(e.target.value)} maxLength={80} required />
          </Field>
          <Field label="Speech language" htmlFor="lg" hint="Pick the language you will speak the phrase in.">
            <select id="lg" className="input" value={mon.lang} onChange={(e) => mon.setLang(e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
          </Field>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save phrase'}</button>
        </form>

        <div className="card space-y-4">
          <h2 className="text-xl font-bold">2. Test your microphone</h2>
          <p className="text-sm text-brand-800">Checks permission and shows live input for a few seconds. Audio is not recorded.</p>
          <div className="h-3 overflow-hidden rounded-full bg-brand-100" aria-hidden><div className="h-full rounded-full bg-brand-600 transition-[width]" style={{ width: `${Math.round((level || 0) * 100)}%` }} /></div>
          {micMsg && <Notice kind={micMsg.kind}>{micMsg.text}</Notice>}
          <button className="btn-soft" onClick={testMic} disabled={level !== null}><Mic size={16} /> {level !== null ? 'Listening…' : 'Test microphone'}</button>
        </div>

        <div className="card space-y-4 lg:col-span-2">
          <h2 className="text-xl font-bold">3. Practise and test recognition</h2>
          <p className="text-sm text-brand-800">Say your phrase {NEEDED} times, one attempt at a time. Each attempt is checked against your saved phrase. Nothing is recorded.</p>
          {!saved && <Notice kind="warn">Save a phrase first.</Notice>}
          {monitoring && <Notice kind="warn">Stop monitoring on the dashboard before practising.</Notice>}
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn-primary" onClick={listenOnce} disabled={!saved || !speechSupported || monitoring || rec.state === 'listening'}>
              <Mic size={16} /> {rec.state === 'listening' ? 'Listening… speak now' : 'Say the phrase'}
            </button>
            <span className="text-sm font-semibold">{rec.matches} of {NEEDED} matched{rec.tries > rec.matches ? ` (${rec.tries} attempts)` : ''}</span>
          </div>
          <div aria-live="polite" className="space-y-2">
            {rec.state === 'matched' && <Notice kind="success"><span className="flex items-center gap-2"><CheckCircle2 size={16} /> Phrase detected. Heard: “{rec.heard}”</span></Notice>}
            {rec.state === 'nomatch' && <Notice kind="warn"><span className="flex items-center gap-2"><XCircle size={16} /> Not a match. Heard: “{rec.heard}”. Try again, speak clearly, and check the language above.</span></Notice>}
            {rec.state === 'error' && <Notice kind="error">{rec.error}</Notice>}
            {rec.matches >= NEEDED && <Notice kind="success">Your phrase was recognised {NEEDED} times. You are ready to start monitoring from the dashboard.</Notice>}
          </div>
        </div>

        <div className="card lg:col-span-2">
          <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldAlert size={20} /> Speaker verification: not available</h2>
          <p className="mt-2 text-sm text-brand-900/90">SafeHer matches the words that were said. It does <strong>not</strong> check whose voice said them, so anyone who says your phrase near this device can trigger an alert. Reliable speaker verification needs trained voice models or a paid service, which this lightweight demonstration deliberately avoids. Browser speech recognition turns speech into text only and cannot identify a speaker.</p>
        </div>
      </div>
    </>
  );
}
