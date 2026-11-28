import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { phraseMatches } from '../utils/phrase.js';
import { getLocation } from '../utils/format.js';

const MonitorContext = createContext(null);
export const useMonitor = () => useContext(MonitorContext);

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;
export const speechSupported = Boolean(SR);
export const createRecognition = () => (SR ? new SR() : null);
const COUNTDOWN = 5;
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));

export function MonitorProvider({ children }) {
  const { user } = useAuth();
  const phrase = user?.activation_phrase || '';
  const [phase, setPhase] = useState('idle'); // idle | listening | detected | error
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [heard, setHeard] = useState('');
  const [lang, setLangState] = useState(() => localStorage.getItem('safeher.lang') || 'en-IN');
  const [locStatus, setLocStatus] = useState('unknown'); // unknown | granted | denied | unavailable
  const [alert, setAlert] = useState(null); // {stage, seconds, key, event, error}

  const r = useRef({ rec: null, want: false, suspended: false, phrase: '', lang: 'en-IN', timer: null, netErrors: 0, resumedAt: 0, loc: null, wake: null, alert: null });
  r.current.phrase = phrase;
  r.current.lang = lang;
  r.current.alert = alert;

  const setLang = (l) => { localStorage.setItem('safeher.lang', l); setLangState(l); };

  const stopRec = useCallback(() => {
    clearTimeout(r.current.timer);
    const rec = r.current.rec;
    r.current.rec = null;
    if (rec) { rec.onend = rec.onerror = rec.onresult = null; try { rec.abort(); } catch { /* ignore */ } }
  }, []);

  const startRec = useCallback(() => {
    const s = r.current;
    if (!SR || !s.want || s.suspended) return;
    stopRec();
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.lang = s.lang;
    rec.onresult = (e) => {
      s.netErrors = 0;
      setWarning('');
      for (let i = e.resultIndex; i < e.results.length; i++) {
        for (let j = 0; j < e.results[i].length; j++) {
          const text = e.results[i][j].transcript;
          if (j === 0) setHeard(text);
          if (Date.now() - s.resumedAt > 3000 && phraseMatches(text, s.phrase)) return onDetected();
        }
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        s.want = false; setPhase('error'); setError('Microphone or speech service access was denied. Allow microphone access in your browser settings, then start monitoring again.');
      } else if (e.error === 'audio-capture') {
        s.want = false; setPhase('error'); setError('No microphone was found. Connect a microphone and try again.');
      } else if (e.error === 'network') {
        s.netErrors += 1;
        if (s.netErrors >= 5) { s.want = false; setPhase('error'); setError('Speech recognition lost its network connection. Check your internet and start monitoring again.'); }
        else setWarning('Network problem with speech recognition. Retrying…');
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
        setWarning(`Speech recognition issue: ${e.error}. Retrying…`);
      }
    };
    rec.onend = () => {
      if (r.current.rec !== rec) return;
      r.current.rec = null;
      if (s.want && !s.suspended) s.timer = setTimeout(startRec, s.netErrors ? 1500 : 300);
    };
    s.rec = rec;
    try { rec.start(); setPhase('listening'); } catch { s.timer = setTimeout(startRec, 800); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopRec]);

  const start = useCallback(async () => {
    setError(''); setWarning(''); setHeard('');
    if (!SR) { setPhase('error'); setError('This browser does not support speech recognition. Use Chrome or Edge on Android or desktop.'); return; }
    if (!r.current.phrase) { setPhase('error'); setError('Set an activation phrase first.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setPhase('error'); setError('Microphone permission was denied. Allow microphone access for this site and try again.'); return;
    }
    getLocation().then((l) => setLocStatus(l.ok ? 'granted' : l.reason === 'denied' ? 'denied' : 'unavailable'));
    r.current.want = true; r.current.suspended = false; r.current.netErrors = 0;
    try { r.current.wake = await navigator.wakeLock?.request('screen'); } catch { /* optional */ }
    startRec();
  }, [startRec]);

  const stop = useCallback(() => {
    r.current.want = false; r.current.suspended = false;
    stopRec();
    try { r.current.wake?.release(); } catch { /* ignore */ }
    setPhase('idle'); setWarning(''); setHeard('');
  }, [stopRec]);

  const resume = useCallback(() => {
    r.current.suspended = false; r.current.resumedAt = Date.now();
    if (r.current.want) startRec(); else setPhase('idle');
  }, [startRec]);

  // --- Emergency workflow -------------------------------------------------
  const beginAlert = useCallback(() => {
    const s = r.current;
    if (s.alert) return false;
    s.suspended = true;
    stopRec();
    setPhase('detected');
    s.loc = getLocation(); // start asking for GPS during the cancel window
    setAlert({ stage: 'countdown', seconds: COUNTDOWN, key: newKey() });
    return true;
  }, [stopRec]);

  function onDetected() { beginAlert(); }

  const dispatch = useCallback(async (key) => {
    setAlert((a) => ({ ...a, stage: 'sending', error: '' }));
    try {
      const loc = (await r.current.loc) || { ok: false };
      setLocStatus(loc.ok ? 'granted' : loc.reason === 'denied' ? 'denied' : 'unavailable');
      const body = { idempotency_key: key, latitude: loc.ok ? loc.lat : null, longitude: loc.ok ? loc.lng : null };
      const created = await api.post('/emergency-events', body);
      let event = created.event;
      try { event = (await api.post(`/emergency-events/${event.id}/notify`)).event; }
      catch (e) { if (e.status === 409 && e.data?.event) event = e.data.event; else throw e; }
      setAlert((a) => ({ ...a, stage: 'done', event, locReason: loc.ok ? null : loc.reason }));
    } catch (e) {
      setAlert((a) => ({ ...a, stage: 'error', error: e.message }));
    }
  }, []);

  useEffect(() => {
    if (alert?.stage !== 'countdown') return undefined;
    if (alert.seconds <= 0) { dispatch(alert.key); return undefined; }
    const t = setTimeout(() => setAlert((a) => (a?.stage === 'countdown' ? { ...a, seconds: a.seconds - 1 } : a)), 1000);
    return () => clearTimeout(t);
  }, [alert, dispatch]);

  const cancelAlert = useCallback(() => { setAlert(null); resume(); }, [resume]);
  const closeAlert = useCallback(() => { setAlert(null); resume(); }, [resume]);
  const retryAlert = useCallback(() => alert && dispatch(alert.key), [alert, dispatch]);
  const setAlertEvent = useCallback((event) => setAlert((a) => (a ? { ...a, event } : a)), []);

  // Browsers pause recognition in background tabs; restart when the page is visible again.
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible' && r.current.want && !r.current.suspended && !r.current.rec) startRec(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [startRec]);

  // Stop everything on logout; restart with the new language/phrase when they change.
  useEffect(() => { if (!user) { stop(); setAlert(null); } }, [user, stop]);
  useEffect(() => { if (r.current.want && !r.current.suspended) startRec(); }, [lang, phrase, startRec]);
  useEffect(() => () => stopRec(), [stopRec]);

  const status = !SR ? 'unsupported' : !phrase ? 'not_configured' : phase === 'idle' ? 'ready' : phase === 'listening' ? 'listening' : phase === 'detected' ? 'detected' : 'error';

  const value = useMemo(
    () => ({ status, error, warning, heard, lang, setLang, locStatus, alert, start, stop, triggerManually: beginAlert, cancelAlert, closeAlert, retryAlert, setAlertEvent, supported: Boolean(SR) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, error, warning, heard, lang, locStatus, alert, start, stop, beginAlert, cancelAlert, closeAlert, retryAlert, setAlertEvent]
  );
  return <MonitorContext.Provider value={value}>{children}</MonitorContext.Provider>;
}
