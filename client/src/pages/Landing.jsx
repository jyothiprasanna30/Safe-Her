import { Link, Navigate } from 'react-router-dom';
import { AudioLines, BellRing, FileClock, KeyRound, Lock, MapPin, Mic, Smartphone, UserCheck, Users } from 'lucide-react';
import { Logo, Disclaimer } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STEPS = [
  { icon: Users, t: 'Add trusted contacts', d: 'Save up to five people who have agreed to receive demonstration alerts by SMS or email.' },
  { icon: Mic, t: 'Choose your phrase', d: 'Pick words only you would say and practise them with your own microphone.' },
  { icon: AudioLines, t: 'Start monitoring', d: 'Keep the SafeHer page open. It listens for your phrase and nothing else.' },
  { icon: BellRing, t: 'Cancel or send', d: 'A short countdown lets you cancel by accident. Otherwise contacts get your location and a clear demo label.' }
];
const FEATURES = [
  { icon: KeyRound, t: 'Personal activation phrase', d: 'Matched on-device after the browser converts speech to text, ignoring case and punctuation.' },
  { icon: MapPin, t: 'Real browser location', d: 'A Google Maps link is added when you allow GPS. Without it, alerts still go out and say so.' },
  { icon: FileClock, t: 'Honest delivery results', d: 'Every SMS and email is tracked separately. “Accepted” is never shown as “delivered”.' },
  { icon: Smartphone, t: 'Installable web app', d: 'Add SafeHer to your home screen on supported phones and browsers.' }
];

export default function Landing() {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Logo />
        <div className="flex gap-2"><Link to="/login" className="btn-ghost !min-h-[40px]">Log in</Link><Link to="/register" className="btn-primary !min-h-[40px]">Create account</Link></div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 lg:grid-cols-[1.1fr_.9fr] lg:pt-16">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-800">Academic demonstration project</p>
          <h1 className="text-4xl font-bold leading-[1.05] text-brand-950 sm:text-6xl">Your own words<br />start the alert.</h1>
          <p className="mt-5 max-w-xl text-lg text-brand-900/85">SafeHer listens for a phrase you choose while the page is open, captures your location, and messages the contacts you trust. Built to show how personal voice-triggered safety tools can work in a browser.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link to="/register" className="btn-primary !px-6">Get started</Link><a href="#how" className="btn-ghost !px-6">How it works</a></div>
          <div className="mt-8 max-w-xl"><Disclaimer /></div>
        </div>

        <div className="relative mx-auto w-full max-w-sm" aria-hidden>
          <div className="rounded-[2rem] border border-lav-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-700"><span>Monitoring</span><span className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />Listening</span></div>
            <div className="my-6 flex h-24 items-center justify-center gap-1.5">
              {[0.2, 0.5, 0.9, 0.4, 1, 0.6, 0.3, 0.8, 0.5, 0.25, 0.7, 0.4].map((h, i) => (
                <span key={i} className="wave-bar w-1.5 rounded-full bg-brand-500" style={{ height: `${h * 100}%`, animationDelay: `${i * 90}ms` }} />
              ))}
            </div>
            <p className="rounded-xl bg-lav-100 p-3 text-center font-display text-lg font-bold text-brand-900">“blue lotus tonight”</p>
            <p className="mt-2 text-center text-xs text-brand-700">Example phrase shown for illustration</p>
            <div className="mt-5 space-y-2 text-sm">
              {['Phrase matched', 'Cancel window: 5 seconds', 'Location captured', 'SMS and email sent separately'].map((s) => (
                <div key={s} className="flex items-center gap-2 rounded-lg border border-lav-200 px-3 py-2"><span className="h-2 w-2 rounded-full bg-brand-500" />{s}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="border-y border-lav-200 bg-white/70 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-bold">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, t, d }, i) => (
              <li key={t}>
                <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-800 text-white"><Icon size={18} /></span><span className="font-display text-sm font-bold text-brand-500">Step {i + 1}</span></div>
                <h3 className="mt-3 text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-brand-900/80">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-3xl font-bold">What is included</h2>
        <div className="mt-8 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {FEATURES.map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-800"><Icon size={20} /></span><div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-brand-900/80">{d}</p></div></div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-6 rounded-3xl bg-brand-900 p-7 text-brand-50 sm:p-10 md:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-white"><Lock size={22} /> Privacy</h2>
            <ul className="mt-4 space-y-2 text-sm text-brand-100">
              <li>Passwords are hashed with bcrypt. Sign-in uses secure HTTP-only cookies.</li>
              <li>Raw audio is never recorded or stored. Speech is converted to text by your browser’s speech service.</li>
              <li>Alerts only go to contacts you saved and confirmed permission for.</li>
            </ul>
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-white"><UserCheck size={22} /> Limitations</h2>
            <ul className="mt-4 space-y-2 text-sm text-brand-100">
              <li>Monitoring works only while this page is open and the screen is on. It stops when the browser is closed or the phone is locked.</li>
              <li>Phrase matching does not identify who is speaking. Speaker verification is not available in this version.</li>
              <li>No police, ambulance or emergency-service integration. Call your local emergency number in a real emergency.</li>
            </ul>
          </div>
        </div>
      </section>
      <footer className="border-t border-lav-200 py-6 text-center"><div className="mx-auto max-w-2xl px-4"><Disclaimer /></div></footer>
    </div>
  );
}
