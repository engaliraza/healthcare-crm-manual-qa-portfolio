import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { CalendarDays, ClipboardCheck, FileBarChart, FileText, LayoutDashboard, LogOut, Menu, ScrollText, ShieldCheck, UserCog, Users } from 'lucide-react';
import { api, ApiFailure, showStamp, useLoad, type Data } from './api.ts';
import { Button, Dialog, Field, hasUnsaved, Loading, Notice } from './ui.tsx';
import { can, ORG_ZONE, ROLE_LABEL, type Permission, type Role } from '../../shared/domain.ts';

type User = { id: number; username: string; name: string; role: Role };
type Meta = { version: string; faulty: boolean; now: string; today: string };
const Ctx = createContext<{ user: User; meta: Meta; say: (message: string) => void }>(null!);
export const useUser = () => useContext(Ctx);

const NAV: { to: string; label: string; icon: typeof Users; need?: Permission[] }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/patients', label: 'Patients', icon: Users, need: ['patient.view'] },
  { to: '/referrals', label: 'Referrals', icon: FileText, need: ['referral.view'] },
  { to: '/approvals', label: 'Approvals', icon: ClipboardCheck, need: ['referral.decide'] },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays, need: ['schedule.view'] },
  { to: '/insurance', label: 'Insurance', icon: ShieldCheck, need: ['insurance.view'] },
  { to: '/reports', label: 'Reports', icon: FileBarChart, need: ['report.referrals', 'report.appointments', 'report.insurance'] },
  { to: '/users', label: 'Users', icon: UserCog, need: ['user.manage'] },
  { to: '/audit', label: 'Audit log', icon: ScrollText, need: ['audit.view'] },
];

function LoginForm({ onDone, fixedUser }: { onDone: (user: User) => void; fixedUser?: string }) {
  const [username, setUsername] = useState(fixedUser ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <form onSubmit={async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return setError('Enter your username and password.');
    setBusy(true); setError('');
    try { onDone((await api<{ user: User }>('/login', 'POST', { username, password })).user); }
    catch (x) { setError((x as ApiFailure).message); setPassword(''); }
    finally { setBusy(false); }
  }}>
    {error && <Notice tone="error">{error}</Notice>}
    <Field label="Username"><input autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus={!fixedUser} /></Field>
    <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus={Boolean(fixedUser)} /></Field>
    <Button kind="primary" type="submit" busy={busy}>Log in</Button>
  </form>;
}
const Mark = () => <span className="mark" aria-hidden><svg viewBox="0 0 32 32" width="28" height="28"><rect width="32" height="32" rx="7" fill="#1b5e7b" /><path d="M7 10l4.6 12L16 12.5 20.4 22 25 10" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
const FaultBanner = () => <div className="fault-banner" role="note"><strong>Controlled faulty build.</strong> This copy contains deliberate defects for a testing demonstration. The normal application does not.</div>;

export function Shell({ children }: { children: ReactNode }) {
  const meta = useLoad<Meta>('/meta');
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [expired, setExpired] = useState(false);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const [goHome, setGoHome] = useState(false);
  const [ask, setAsk] = useState(false);
  const [discard, setDiscard] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try { setUser((await fetchMe()).user); } catch (e) { if ((e as ApiFailure).status === 401) setUser((u) => u ?? null); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const ended = () => setExpired(true);
    window.addEventListener('session-ended', ended);
    window.addEventListener('access-changed', refresh);
    return () => { window.removeEventListener('session-ended', ended); window.removeEventListener('access-changed', refresh); };
  }, [refresh]);
  useEffect(() => { setOpen(false); if (user) void refresh(); }, [location.pathname]);
  // The date can change while the application stays open. It is worked out from the server time and the time that has passed since.
  const loadedAt = useRef(Date.now());
  useEffect(() => { loadedAt.current = Date.now(); }, [meta.data]);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(''), 6000); return () => clearTimeout(t); }, [message]);

  useEffect(() => { if (goHome) { void navigate('/', { replace: true }); setGoHome(false); } }, [goHome]);

  if (meta.error) return <main className="login"><Notice tone="error" action={<Button onClick={() => { meta.reload(); void refresh(); }}>Try again</Button>}>The application server cannot be reached.</Notice></main>;
  if (!meta.data || user === undefined) return <main className="login"><Loading rows={4} /></main>;
  if (!user) return <>
    {meta.data.faulty && <FaultBanner />}
    <main className="login">
      <div className="login-box"><div className="brand"><Mark /><div><strong>Wrenfield Admissions</strong><span>Referral-to-admission CRM</span></div></div>
        <h1>Log in</h1><LoginForm onDone={(u) => { setExpired(false); setUser(u); void meta.reload(); }} /></div>
      <p className="fiction">Fictional demonstration. All people, organisations and records are invented. The accounts are listed in the project README.</p>
    </main></>;

  const logout = async () => {
    setAsk(false);
    try { await api('/logout', 'POST'); } catch { return setMessage('The server cannot be reached. You are still logged in. Try again.'); }
    setUser(null); setGoHome(true);
  };
  const time = new Date(Date.parse(meta.data.now) + Date.now() - loadedAt.current);
  const now: Meta = { ...meta.data, now: time.toISOString(), today: new Intl.DateTimeFormat('en-CA', { timeZone: ORG_ZONE }).format(time) };
  const items = NAV.filter((n) => !n.need || n.need.some((p) => can(user.role, p)));
  return <Ctx.Provider value={{ user, meta: now, say: setMessage }}>
    <a className="skip" href="#content">Skip to content</a>
    {meta.data.faulty && <FaultBanner />}
    <div className="layout">
      <aside className={open ? 'side open' : 'side'}><div className="side-in">
        <div className="brand"><Mark /><div><strong>Wrenfield</strong><span>Admissions</span></div>
          <button type="button" className="icon-btn menu" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={20} /></button></div>
        <nav aria-label="Main">{items.map((n) => <NavLink key={n.to} to={n.to} end={n.to === '/'}><n.icon size={17} aria-hidden />{n.label}</NavLink>)}</nav>
        <div className="who"><div><strong>{user.name}</strong><span>{ROLE_LABEL[user.role]}</span></div><button type="button" className="btn quiet" onClick={() => (hasUnsaved() ? setAsk(true) : void logout())}><LogOut size={15} aria-hidden /> Log out</button></div>
      </div></aside>
      <div className="main">
        <main id="content" key={`${user.id}-${user.role}`}>{goHome ? null : children}</main>
        <footer className="foot"><span>Fictional demonstration. All records are invented.</span><span>Version {meta.data.version}{meta.data.faulty ? ' faulty' : ''} · Demonstration clock {showStamp(now.now)}</span></footer>
      </div>
    </div>
    <div className="toast" role="status" aria-live="polite">{message && <div>{message}</div>}</div>
    {ask && <Dialog title="Log out without saving?" onClose={() => setAsk(false)} footer={<><Button onClick={() => setAsk(false)}>Stay logged in</Button><Button kind="danger" onClick={logout}>Log out and discard</Button></>}><p>You have unsaved changes on this page. They will be lost if you log out.</p></Dialog>}
    {expired && <Dialog title="Your session has ended" onClose={() => { if (hasUnsaved() && !discard) return setDiscard(true); setDiscard(false); setExpired(false); setUser(null); setGoHome(true); }}>
      <p>Log in again to continue where you were. What you typed on this page is kept.</p>
      {discard && <Notice tone="warn">You have unsaved changes. Close once more to discard them and go to the login page.</Notice>}
      <LoginForm fixedUser={user.username} onDone={(u) => {
        setExpired(false); setDiscard(false);
        if (u.id !== user.id) { setUser(u); setGoHome(true); } else window.dispatchEvent(new Event('session-restored'));
      }} />
    </Dialog>}
  </Ctx.Provider>;
}
async function fetchMe() {
  const res = await fetch('/api/me');
  const body: Data = await res.json();
  if (!res.ok) throw new ApiFailure(res.status, body);
  return body as { user: User };
}
