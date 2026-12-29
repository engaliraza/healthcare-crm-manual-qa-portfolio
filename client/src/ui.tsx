import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router';
import { AlertTriangle, ArrowDown, ArrowUp, ChevronsUpDown, X } from 'lucide-react';
import { ApiFailure, download, showStamp, type Data } from './api.ts';
import type { FieldErrors } from '../../shared/domain.ts';

const TONE: Record<string, string> = {
  'Pending approval': 'amber', Pending: 'amber', Approved: 'blue', Verified: 'green', Scheduled: 'violet', Booked: 'violet', Admitted: 'green', Active: 'green',
  Rejected: 'red', 'Not eligible': 'red', Withdrawn: 'grey', Expired: 'grey', Discharged: 'grey', Cancelled: 'grey', Inactive: 'grey', Urgent: 'red', Routine: 'plain', Restricted: 'red', 'No policy on record': 'amber',
};
export const Badge = ({ children }: { children: string }) => <span className={`badge ${TONE[children] ?? 'grey'}`}>{children}</span>;

export function Button({ kind = 'secondary', busy, children, ...rest }: { kind?: 'primary' | 'secondary' | 'danger' | 'quiet'; busy?: boolean } & React.ComponentProps<'button'>) {
  return <button type="button" {...rest} className={`btn ${kind} ${rest.className ?? ''}`} disabled={rest.disabled || busy} aria-busy={busy || undefined}>{busy ? 'Working…' : children}</button>;
}

export function Page({ title, eyebrow, actions, children }: { title: string; eyebrow?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { document.title = `${title} · Wrenfield Admissions`; }, [title]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return <>
    <header className="page-head"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1 ref={heading} tabIndex={-1}>{title}</h1></div>{actions && <div className="actions no-print">{actions}</div>}</header>
    {children}
  </>;
}
export const Section = ({ title, aside, children, id }: { title: string; aside?: ReactNode; children: ReactNode; id?: string }) =>
  <section className="section" aria-label={title} id={id}><div className="section-head"><h2>{title}</h2>{aside}</div>{children}</section>;

export const Notice = ({ tone = 'info', children, action }: { tone?: 'info' | 'error' | 'success' | 'warn'; children: ReactNode; action?: ReactNode }) =>
  <div className={`notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}><div>{children}</div>{action}</div>;

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="empty"><strong>{title}</strong>{children && <div>{children}</div>}</div>;
export const Loading = ({ rows = 5 }: { rows?: number }) => <div className="skeleton" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <span key={i} />)}</div>;

export function NotAvailable() {
  return <Page title="Record not available"><Empty title="There is no record at this address that you can open."><p>Check the number, or go back to the list.</p><Link className="btn secondary" to="/">Go to dashboard</Link></Empty></Page>;
}
export function NoAccess() {
  return <Page title="You do not have access"><Empty title="Your role does not include this screen."><p>If you need it for your work, ask a System Administrator.</p><Link className="btn secondary" to="/">Go to dashboard</Link></Empty></Page>;
}
/** Shows loading, failure and access states around loaded data. */
export function Loaded<T>({ load, children, rows }: { load: { data?: T; error?: ApiFailure; loading: boolean; reload: () => void }; children: (data: T) => ReactNode; rows?: number }) {
  if (load.data) return <>{children(load.data)}</>;
  if (load.loading) return <Loading rows={rows} />;
  if (load.error?.status === 404) return <NotAvailable />;
  if (load.error?.status === 403) return <NoAccess />;
  if (load.error?.status === 401) return <Loading rows={rows} />;
  return <Notice tone="error" action={<Button onClick={load.reload}>Try again</Button>}>{load.error?.message ?? 'The data could not be loaded.'}</Notice>;
}

export function Field({ label, error, hint, required, children, wide }: { label: string; error?: string; hint?: ReactNode; required?: boolean; children: ReactElement<any>; wide?: boolean }) {
  const id = useId();
  const described = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ');
  return <div className={`field${error ? ' bad' : ''}${wide ? ' wide' : ''}`}>
    <label htmlFor={id}>{label}{required ? <span className="req"> (required)</span> : null}</label>
    {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described || undefined, 'aria-required': required || undefined })}
    {hint && <div className="hint" id={`${id}-h`}>{hint}</div>}
    {error && <div className="error" id={`${id}-e`}>{error}</div>}
  </div>;
}
type Options = readonly string[] | Record<string, string> | { value: string | number; label: string }[];
const asOptions = (o: Options) => (Array.isArray(o) ? o.map((x) => (typeof x === 'object' ? x : { value: x, label: x })) : Object.entries(o).map(([value, label]) => ({ value, label })));
export const Select = ({ options, empty, ...rest }: { options: Options; empty?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) =>
  <select {...rest}>{empty !== undefined && <option value="">{empty}</option>}{asOptions(options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;

/** Form state with field errors, dirty tracking and protection against double submit. */
export function useForm<T extends Data>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const start = useRef(JSON.stringify(initial));
  const clearError = (key: string) => setErrors((e) => { const { [key]: _drop, ...rest } = e; return rest; });
  const form = useRef<HTMLFormElement>(null);
  const set = (key: keyof T, value: unknown) => { setValues((v) => ({ ...v, [key]: value })); setErrors((e) => { const { [key as string]: _drop, ...rest } = e; return rest; }); };
  const bind = (key: keyof T) => ({ value: values[key] ?? '', onChange: (e: { target: { value: string } }) => set(key, e.target.value) });
  const showErrors = (e: FieldErrors) => { setErrors(e); requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); };
  const submit = async (check: () => FieldErrors, send: () => Promise<void>) => {
    if (running.current) return;
    setFailure(null);
    const found = check();
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    running.current = true; setBusy(true);
    try { await send(); }
    catch (error) { const f = error as ApiFailure; setFailure(f); if (Object.keys(f.fields ?? {}).length) showErrors(f.fields); }
    finally { running.current = false; setBusy(false); }
  };
  return { values, setValues, set, bind, clearError, errors, failure, setFailure, busy, submit, form, dirty: JSON.stringify(values) !== start.current, clean: () => { start.current = JSON.stringify(values); } };
}
export function FormProblems({ errors, failure, children }: { errors: FieldErrors; failure: ApiFailure | null; children?: ReactNode }) {
  const n = Object.keys(errors).length;
  if (n) return <Notice tone="error">{n === 1 ? '1 field needs attention.' : `${n} fields need attention.`} Nothing was saved.</Notice>;
  if (failure) return <Notice tone="error">{failure.status === 401 ? 'Your session ended before the save. Log in again, then press Save once more. Your entries are still here.' : failure.message}{children}</Notice>;
  return null;
}

/** Modal built on the native dialog element: focus stays inside, Escape closes, focus returns to the opener. */
export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current!;
    if (!box.open) box.showModal();
    if (!box.contains(document.activeElement) || !document.activeElement?.matches('input, select, textarea')) box.querySelector<HTMLElement>('.dialog-body :is(input, select, textarea)')?.focus();
    return () => { box.close(); if (opener?.isConnected) opener.focus(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose(); }}>
    <div className="dialog-head"><h2 id={id}>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button></div>
    <div className="dialog-body">{children}</div>
    {footer && <div className="dialog-foot">{footer}</div>}
  </dialog>;
}
/** Opens the next page after a save. It runs in an effect, so the guard for unsaved changes is already off. */
export function useAfterSave() {
  const navigate = useNavigate();
  const [next, setNext] = useState('');
  useEffect(() => { if (next) void navigate(next, { replace: true }); }, [next]);
  return { saved: Boolean(next), goTo: setNext };
}
/** Number of forms on screen with unsaved changes. Log out and the login dialog ask before they discard them. */
const unsaved = new Set<symbol>();
export const hasUnsaved = () => unsaved.size > 0;
export function LeaveGuard({ when }: { when: boolean }) {
  useEffect(() => {
    if (!when) return;
    const mark = Symbol('form');
    unsaved.add(mark);
    return () => { unsaved.delete(mark); };
  }, [when]);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!when) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [when]);
  if (blocker.state !== 'blocked') return null;
  return <Dialog title="Leave without saving?" onClose={() => blocker.reset()} footer={<><Button onClick={() => blocker.reset()}>Stay on this page</Button><Button kind="danger" onClick={() => blocker.proceed()}>Leave and discard</Button></>}>
    <p>You have unsaved changes on this page. They will be lost if you leave.</p>
  </Dialog>;
}

export function ExportLink({ href, kind, children }: { href: string; kind: 'primary' | 'secondary'; children: ReactNode }) {
  const [error, setError] = useState('');
  return <><a className={`btn ${kind}`} href={href} onClick={(e) => { e.preventDefault(); setError(''); download(href).catch((f: ApiFailure) => { if (f.status !== 401) setError(f.message); }); }}>{children}</a>{error && <span className="error" role="alert">{error}</span>}</>;
}

export type Column = { key: string; label: string; sort?: boolean; render?: (row: Data) => ReactNode; className?: string };
/** Table whose sort order lives in the page address. It scrolls inside its own area on narrow screens. */
export function Table({ label, columns, rows, empty }: { label: string; columns: Column[]; rows: Data[]; empty?: ReactNode }) {
  const [params, setParams] = useSearchParams();
  if (!rows.length) return <>{empty ?? <Empty title="Nothing to show." />}</>;
  const sort = (key: string) => setParams((p) => { p.set('dir', p.get('sort') === key && p.get('dir') !== 'desc' ? 'desc' : 'asc'); p.set('sort', key); p.delete('page'); return p; });
  return <div className="table-wrap" role="region" aria-label={label} tabIndex={0}><table>
    <thead><tr>{columns.map((c) => {
      const on = params.get('sort') === c.key;
      return <th key={c.key} scope="col" aria-sort={on ? (params.get('dir') === 'desc' ? 'descending' : 'ascending') : undefined}>
        {c.sort ? <button type="button" className="sort" onClick={() => sort(c.key)}>{c.label}{on ? (params.get('dir') === 'desc' ? <ArrowDown size={13} /> : <ArrowUp size={13} />) : <ChevronsUpDown size={13} className="faint" />}</button> : c.label}</th>;
    })}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.id ?? i}>{columns.map((c) => <td key={c.key} className={c.className}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody>
  </table></div>;
}
export function Pager({ page, pages, total, noun }: { page: number; pages: number; total: number; noun: string }) {
  const [, setParams] = useSearchParams();
  const go = (n: number) => setParams((p) => { p.set('page', String(n)); return p; });
  return <div className="pager"><span>{total} {total === 1 ? noun.replace(/ie$/, 'y') : `${noun}s`}{pages > 1 ? `, page ${page} of ${pages}` : ''}</span>
    {pages > 1 && <span className="no-print"><Button disabled={page <= 1} onClick={() => go(page - 1)}>Previous</Button> <Button disabled={page >= pages} onClick={() => go(page + 1)}>Next</Button></span>}</div>;
}
/** Search box and filters that write to the page address, so reload and Back keep them. */
export function Filters({ search, filters }: { search?: string; filters: { key: string; label: string; options: Options; empty?: string }[] }) {
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(params.get('search') ?? '');
  useEffect(() => { setTerm(params.get('search') ?? ''); }, [params]);
  const put = usePut(params, setParams, 'page');
  const active = ['search', ...filters.map((f) => f.key), 'note'].some((k) => params.get(k));
  return <form className="filters no-print" role="search" onSubmit={(e) => { e.preventDefault(); put('search', term.trim()); }}>
    {search && <><label className="sr" htmlFor="list-search">{search}</label><input id="list-search" type="search" placeholder={search} value={term} onChange={(e) => setTerm(e.target.value)} /><Button type="submit">Search</Button></>}
    {filters.map((f) => <label key={f.key}><span>{f.label}</span><Select options={f.options} empty={f.empty ?? 'All'} value={params.get(f.key) ?? ''} onChange={(e) => put(f.key, e.target.value)} /></label>)}
    {active && <Button kind="quiet" onClick={() => setParams({})}>Clear filters</Button>}
  </form>;
}

/** Changes one filter in the address. The next state is remembered, because the address follows a moment later. Otherwise a second quick change would start from the old address and lose the first one. */
export function usePut(params: URLSearchParams, setParams: (next: URLSearchParams) => void, reset?: string) {
  const next = useRef(params);
  useEffect(() => { next.current = params; }, [params]);
  return (key: string, value: string) => {
    const p = new URLSearchParams(next.current);
    if (value) p.set(key, value); else p.delete(key);
    if (reset) p.delete(reset);
    next.current = p;
    setParams(p);
  };
}

/** Date filter that keeps its own value while typing and passes on complete dates only. */
export function DateFilter({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => { setDraft(value); }, [value]);
  // The browser reports no change when the last part of a date is deleted, so an empty field is checked separately.
  const clearIfEmpty = (field: HTMLInputElement) => { if (value && !field.value && !field.validity.badInput) onChange(''); };
  return <label><span>{label}</span><input type="date" value={draft} onChange={(e) => {
    const v = e.target.value;
    setDraft(v);
    // Without a calendar field the browser shows a plain text box and reports every key.
    if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1900-01-01') onChange(v);
  }} onKeyUp={(e) => clearIfEmpty(e.currentTarget)} onBlur={(e) => { clearIfEmpty(e.currentTarget); if (e.currentTarget.validity.badInput) setDraft(value); }} /></label>;
}

const FIELD: Record<string, string> = { first_name: 'First name', last_name: 'Last name', dob: 'Date of birth', phone: 'Contact phone', email: 'Email', address: 'Address', emergency_contact: 'Emergency contact', status: 'Status', source_type: 'Source type', provider: 'Referring provider', programme: 'Programme', facility: 'Facility', priority: 'Priority', funding: 'Funding', received_date: 'Received date', reason: 'Reason for referral', clinician: 'Clinician', appointment: 'Appointment', member_id: 'Member identifier', verification: 'Verification', payer: 'Payer', holder: 'Policy holder', group_no: 'Group number', start_date: 'Start date', end_date: 'End date', role: 'Role', account: 'Account' };
export const fieldName = (k: string) => FIELD[k] ?? k;
export function History({ rows }: { rows: Data[] }) {
  if (!rows.length) return <Empty title="No history yet." />;
  return <ol className="history">{rows.map((h) => <li key={h.id}>
    <div className="when">{showStamp(h.at)}</div>
    <div><strong>{h.action}</strong>{h.entity !== 'Patient' && h.entity !== 'Referral' ? ` · ${h.entity}` : ''} <span className="muted">{h.ref}, by {h.user}</span></div>
    {h.changes.map((c: Data, i: number) => <div key={i} className="change">{fieldName(c.field)}: {c.before ? <><del>{String(c.before)}</del> → </> : ''}<ins>{String(c.after || '(empty)')}</ins></div>)}
    {h.reason && <div className="change">“{h.reason}”</div>}
  </li>)}</ol>;
}
export const Restricted = () => <span className="badge red" title="Visible to supporting roles only with consent"><AlertTriangle size={11} aria-hidden /> Restricted</span>;
export const Facts = ({ items }: { items: [string, ReactNode][] }) => <dl className="facts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <span className="muted">Not recorded</span>}</dd></div>)}</dl>;

/** Dialog that asks for a reason before a status change. */
export function ReasonDialog({ title, intro, label, confirm, danger, options, onClose, onConfirm }: { title: string; intro: ReactNode; label?: string; confirm: string; danger?: boolean; options?: readonly string[]; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const f = useForm({ reason: '' });
  return <Dialog title={title} onClose={onClose} footer={<><Button onClick={onClose}>Keep as it is</Button><Button kind={danger ? 'danger' : 'primary'} busy={f.busy} onClick={() => f.submit(() => ({}), () => onConfirm(f.values.reason))}>{confirm}</Button></>}>
    <form ref={f.form} onSubmit={(e) => { e.preventDefault(); void f.submit(() => ({}), () => onConfirm(f.values.reason)); }}>
      <div className="intro">{intro}</div>
      {!f.errors.reason && <FormProblems errors={{}} failure={f.failure} />}
      {label && <Field label={label} required error={f.errors.reason}>{options ? <Select options={options} empty="Choose…" {...f.bind('reason')} /> : <textarea rows={3} {...f.bind('reason')} />}</Field>}
    </form>
  </Dialog>;
}
