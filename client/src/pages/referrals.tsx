import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Download } from 'lucide-react';
import { api, showDate, showStamp, useLoad, type Data } from '../api.ts';
import { Badge, Button, Empty, ExportLink, Facts, Field, Filters, FormProblems, History, LeaveGuard, Loaded, Notice, Page, Pager, ReasonDialog, Restricted, Section, Select, Table, useAfterSave, useForm, type Column } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { DuplicateDialog, EMPTY_PATIENT, PatientFields, patientQuery } from './patients.tsx';
import { AppointmentActions } from './schedule.tsx';
import { can, DISCHARGE_OUTCOMES, DOCUMENT_TYPES, FUNDING, PRIORITY, PROGRAMMES, REFERRAL_STATUS, SOURCE, TRANSITIONS, validatePatient, validateReferral, type Action } from '../../../shared/domain.ts';

const COLUMNS: Column[] = [
  { key: 'ref', label: 'Referral', sort: true, className: 'nowrap', render: (r) => <Link to={`/referrals/${r.ref}`}>{r.ref}</Link> },
  { key: 'patient', label: 'Patient', sort: true, render: (r) => <>{r.patient} {r.restricted ? <Restricted /> : null}</> }, { key: 'mrn', label: 'Patient number' },
  { key: 'programme', label: 'Programme', sort: true }, { key: 'facility', label: 'Facility', sort: true }, { key: 'provider', label: 'Referred by' },
  { key: 'priority', label: 'Priority', sort: true, render: (r) => <Badge>{PRIORITY[r.priority as 'urgent']}</Badge> }, { key: 'received_date', label: 'Received', sort: true, className: 'nowrap', render: (r) => showDate(r.received_date) },
  { key: 'status_label', label: 'Status', sort: true, render: (r) => <Badge>{r.status_label}</Badge> },
];
export function ReferralList() {
  const { user } = useUser();
  const [params] = useSearchParams();
  const load = useLoad(`/referrals?${params}`);
  return <Page title="Referrals" actions={<><ExportLink href={`/api/referrals/export.csv?${params}`} kind="secondary"><Download size={15} aria-hidden /> Export CSV</ExportLink>{can(user.role, 'referral.edit') && <Link className="btn primary" to="/referrals/new">New referral</Link>}</>}>
    <Filters search="Referral number, patient or patient number" filters={[{ key: 'status', label: 'Status', options: REFERRAL_STATUS }, { key: 'source', label: 'Source', options: SOURCE }, { key: 'priority', label: 'Priority', options: PRIORITY }, { key: 'facility', label: 'Facility', options: { 1: 'Riverside', 2: 'Mesa' } }]} />
    {params.get('note') === 'none' && <Notice>Showing referrals without a clinical note.</Notice>}
    <Loaded load={load} rows={10}>{(x) => <><Table label="Referrals" columns={COLUMNS} rows={x.rows} empty={<Empty title="No referral matches."><p>Change the search or clear the filters.</p></Empty>} /><Pager {...x as { page: number; pages: number; total: number }} noun="referral" /></>}</Loaded>
  </Page>;
}
export function Approvals() {
  const [params, setParams] = useSearchParams();
  const load = useLoad(`/approvals?${params}`);
  const { user, meta } = useUser();
  return <Page title="Approvals">
    <p className="lead">Referrals waiting for a decision, oldest received first.</p>
    <label className="check"><input type="checkbox" checked={params.get('own') === 'hide'} onChange={(e) => setParams(e.target.checked ? { own: 'hide' } : {})} /> Hide referrals that I created or edited</label>
    <Loaded load={load}>{(x) => <><Table label="Referrals waiting for approval" rows={x.rows} empty={<Empty title="No referral is waiting for a decision." />} columns={[...COLUMNS.slice(0, 7).map((c) => ({ ...c, sort: false })), { key: 'received_date', label: 'Received', render: (r) => showDate(r.received_date) },
      { key: 'wait', label: 'Waiting', render: (r) => { const n = Math.round((Date.parse(meta.today) - Date.parse(r.received_date)) / 864e5); return n === 0 ? 'Today' : `${n} ${n === 1 ? 'day' : 'days'}`; } }, { key: 'by', label: 'Created by', render: (r) => `${r.created_by === user.id ? 'You' : r.created_by_name}${r.own ? ' (another manager decides)' : ''}` }]} />
      <div className="pager"><span>{x.rows.length} waiting</span></div></>}</Loaded>
  </Page>;
}

export function ReferralForm() {
  const { ref } = useParams();
  const lookups = useLoad('/lookups');
  const load = useLoad(ref ? `/referrals/${ref}` : null, { keepAfterLogin: true });
  return <Loaded load={lookups}>{(l) => ref ? <Loaded load={load}>{(r) => ['pending', 'rejected'].includes(r.status) ? <Editor key={r.version} lookups={l} referral={r} reload={load.reload} /> : <Page title={`Edit ${ref}`}><Notice tone="warn">Referral details are locked because the status is “{r.status_label}”.</Notice><Link to={`/referrals/${ref}`}>Back to the referral</Link></Page>}</Loaded> : <Editor lookups={l} />}</Loaded>;
}
function Editor({ lookups, referral, reload }: { lookups: Data; referral?: Data; reload?: () => void }) {
  const { meta, say } = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const f = useForm<Data>(referral ? { source_type: referral.source_type, provider_id: referral.provider_id, clinician_id: referral.clinician_id ?? '', programme: referral.programme, facility_id: referral.facility_id, priority: referral.priority, funding: referral.funding, received_date: referral.received_date, reason: referral.reason, version: referral.version }
    : { mode: 'existing', patient_mrn: params.get('patient') ?? '', source_type: '', provider_id: '', clinician_id: '', programme: '', facility_id: '', priority: 'routine', funding: 'insurance', received_date: meta.today, reason: '', new_patient: EMPTY_PATIENT });
  const v = f.values;
  const [matches, setMatches] = useState<Data[] | null>(null);
  const { saved, goTo } = useAfterSave();
  const providers = lookups.providers as Data[];
  const save = (extra: Data = {}) => f.submit(() => {
    const e = validateReferral(v, meta.today);
    if (!referral && v.mode === 'existing' && !v.patient_mrn) e.patient_mrn = 'Choose a patient or register a new one.';
    if (!referral && v.mode === 'new' && !meta.faulty) for (const [k, m] of Object.entries(validatePatient(v.new_patient, meta.today))) e[`patient.${k}`] = m;
    return e;
  }, async () => {
    try {
      const body = { ...v, new_patient: v.mode === 'new' ? { ...v.new_patient, ...extra } : undefined };
      const r = await api(referral ? `/referrals/${referral.ref}` : '/referrals', referral ? 'PUT' : 'POST', body);
      say(referral ? 'Referral details saved.' : `Referral ${r.ref} saved. It is waiting for approval.`);
      goTo(`/referrals/${referral?.ref ?? r.ref}`);
    } catch (e: any) { if (e.code === 'duplicate_patient') return setMatches(e.body.matches); throw e; }
  });
  const setPatient = (k: string, value: string) => { f.setValues((x) => ({ ...x, new_patient: { ...x.new_patient, [k]: value } })); f.clearError(`patient.${k}`); };
  return <Page title={referral ? `Edit ${referral.ref}` : 'New referral'} eyebrow={referral?.patient}>
    <LeaveGuard when={f.dirty && !saved} />
    <form ref={f.form} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <FormProblems errors={f.errors} failure={f.failure}>{f.failure?.code === 'stale' && <> <button type="button" className="link" onClick={reload}>Load the current record</button> (this replaces what you typed).</>}</FormProblems>
      {!referral && <fieldset className="panel"><legend>Patient</legend>
        <div className="segmented" role="radiogroup" aria-label="Patient type">{([['existing', 'Existing patient'], ['new', 'New patient']] as const).map(([k, label]) => <label key={k}><input type="radio" name="mode" checked={v.mode === k} onChange={() => f.set('mode', k)} /><span>{label}</span></label>)}</div>
        {v.mode === 'existing' ? <PatientPicker value={v.patient_mrn} error={f.errors.patient_mrn} onPick={(m) => f.set('patient_mrn', m)} /> : <PatientFields values={v.new_patient} set={setPatient} errors={f.errors} prefix="patient." today={meta.today} />}
      </fieldset>}
      <fieldset className="panel"><legend>Referral</legend><div className="grid">
        <Field label="Source type" required error={f.errors.source_type}><Select options={SOURCE} empty="Choose…" value={v.source_type} onChange={(e) => { const type = e.target.value; f.set('source_type', type); if (providers.find((p) => String(p.id) === String(v.provider_id))?.kind !== type) f.set('provider_id', ''); }} /></Field>
        <Field label="Referring provider" required error={f.errors.provider_id} hint={v.source_type ? undefined : 'Choose the source type first.'}><Select options={providers.filter((p) => p.kind === v.source_type).map((p) => ({ value: p.id, label: p.name }))} empty="Choose…" disabled={!v.source_type} {...f.bind('provider_id')} /></Field>
        <Field label="Programme" required error={f.errors.programme}><Select options={PROGRAMMES} empty="Choose…" {...f.bind('programme')} /></Field>
        <Field label="Facility" required error={f.errors.facility_id}><Select options={lookups.facilities.map((x: Data) => ({ value: x.id, label: x.name }))} empty="Choose…" {...f.bind('facility_id')} /></Field>
        <Field label="Received date" required error={f.errors.received_date}><input type="date" {...f.bind('received_date')} /></Field>
        <Field label="Priority"><Select options={PRIORITY} {...f.bind('priority')} /></Field>
        <Field label="Funding"><Select options={FUNDING} {...f.bind('funding')} /></Field>
        <Field label="Assigned clinician" error={f.errors.clinician_id}><Select options={providers.filter((p) => p.kind === 'clinician').map((p) => ({ value: p.id, label: p.name }))} empty="Not assigned" {...f.bind('clinician_id')} /></Field>
        <Field label="Reason for referral" required wide error={f.errors.reason} hint="10 to 1,000 characters. Not shown to Billing Users and Records Viewers."><textarea rows={4} {...f.bind('reason')} /></Field>
      </div></fieldset>
      <div className="form-foot"><Button kind="primary" type="submit" busy={f.busy}>{referral ? 'Save changes' : 'Save referral'}</Button><Button onClick={() => navigate(-1)}>Cancel</Button></div>
    </form>
    {matches && <DuplicateDialog matches={matches} onClose={() => setMatches(null)} onUse={(m) => { setMatches(null); f.setValues((x) => ({ ...x, mode: 'existing', patient_mrn: m })); }} onConfirm={async (reason) => { setMatches(null); await save({ confirm_duplicate: true, duplicate_reason: reason }); }} />}
  </Page>;
}
function PatientPicker({ value, error, onPick }: { value: string; error?: string; onPick: (mrn: string) => void }) {
  const [term, setTerm] = useState('');
  const [query, setQuery] = useState('');
  const chosen = useLoad(value ? `/patients/${value}` : null);
  const found = useLoad(query && !value ? patientQuery(query) : null);
  useEffect(() => { const t = setTimeout(() => setQuery(term.trim().length > 1 ? term.trim() : ''), 250); return () => clearTimeout(t); }, [term]);
  const change = useRef<HTMLButtonElement>(null);
  const before = useRef(value);
  useEffect(() => { if (value && !before.current) change.current?.focus(); before.current = value; }, [value]);
  if (value) return <div className="chosen"><div>{chosen.data ? <><strong>{chosen.data.last_name}, {chosen.data.first_name}</strong><span className="muted">{value} · born {showDate(chosen.data.dob)}</span></> : chosen.error ? <span className="error">Patient {value} is not available.</span> : 'Loading…'}</div><Button ref={change} onClick={() => onPick('')}>Change patient</Button></div>;
  return <><Field label="Find patient" required error={error} hint="Type at least two characters of the name, patient number or phone."><input type="search" value={term} onChange={(e) => setTerm(e.target.value)} autoComplete="off" onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} /></Field>
    {found.data && (found.data.rows.length ? <ul className="rows pick" aria-label="Matching patients">{found.data.rows.map((p: Data) => <li key={p.mrn}><div><strong>{p.name}</strong><span className="muted">{p.mrn} · born {showDate(p.dob)}</span></div><Button onClick={() => onPick(p.mrn)} aria-label={`Select ${p.name}`}>Select</Button></li>)}{found.data.total > found.data.rows.length && <li><span className="hint">{found.data.rows.length} of {found.data.total} patients. Type more to narrow the list.</span></li>}</ul> : <Empty title="No patient matches. Choose “New patient” to register one." />)}</>;
}

const STAGES = ['pending', 'approved', 'scheduled', 'admitted', 'discharged'] as const;
const ASK: Record<Action, { title: string; intro: string; label?: string; danger?: boolean; options?: readonly string[] }> = {
  approve: { title: 'Approve this referral?', intro: 'The referral can then be booked. Your name and the time are recorded.' },
  reject: { title: 'Reject this referral?', intro: 'The Intake Coordinator sees your reason and can correct and resubmit the referral.', label: 'Reason', danger: true },
  resubmit: { title: 'Resubmit this referral?', intro: 'The referral returns to the approvals queue. The earlier rejection stays in the history.', label: 'What was corrected' },
  withdraw: { title: 'Withdraw this referral?', intro: 'This is final. Booked appointments of this referral are cancelled.', label: 'Reason', danger: true },
  admit: { title: 'Admit this patient?', intro: 'The booking and the insurance status are checked before the status changes.' },
  discharge: { title: 'Discharge this patient?', intro: 'This is final for this referral.', label: 'Outcome', options: DISCHARGE_OUTCOMES },
};
export function ReferralDetail() {
  const { ref } = useParams();
  const { user, say } = useUser();
  const load = useLoad(`/referrals/${ref}`);
  const [ask, setAsk] = useState<Action | null>(null);
  const done = (m: string) => { setAsk(null); say(m); void load.reload(); };
  return <Loaded load={load}>{(r) => {
    const at = STAGES.indexOf(r.status);
    return <Page title={r.ref} eyebrow={<><Link to={`/patients/${r.mrn}`}>{r.patient}</Link> {r.mrn} {r.restricted ? <Restricted /> : null}</>} actions={<>
      {can(user.role, 'referral.edit') && ['pending', 'rejected'].includes(r.status) && <Link className="btn secondary" to={`/referrals/${r.ref}/edit`}>Edit details</Link>}
      {(r.actions as Action[]).filter((a) => a === 'withdraw' || a === 'reject').map((a) => <Button key={a} onClick={() => setAsk(a)}>{TRANSITIONS[a].label}</Button>)}
      {can(user.role, 'schedule.edit') && ['approved', 'scheduled'].includes(r.status) && <Link className={`btn ${r.status === 'approved' ? 'primary' : 'secondary'}`} to={`/schedule/book?referral=${r.ref}`}>Book appointment</Link>}
      {(r.actions as Action[]).filter((a) => a !== 'withdraw' && a !== 'reject').map((a) => <Button key={a} kind="primary" onClick={() => setAsk(a)}>{TRANSITIONS[a].label}</Button>)}</>}>
      <div className="status-line"><Badge>{r.status_label}</Badge>
        {at >= 0 ? <ol className="stages" aria-label="Progress">{STAGES.map((s, i) => <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>{REFERRAL_STATUS[s]}</li>)}</ol> : r.status_reason && <span>“{r.status_reason}”</span>}</div>
      {r.own && <Notice>You created or edited this referral, so another Admissions Manager must decide it.</Notice>}
      <div className="cols">
        <div>
          <Section title="Referral details"><Facts items={[['Source', `${r.source}: ${r.provider}`], ['Programme', r.programme], ['Facility', r.facility], ['Received', showDate(r.received_date)], ['Priority', <Badge>{PRIORITY[r.priority as 'urgent']}</Badge>], ['Funding', <Funding r={r} onDone={done} />], ...(r.insurance ? [['Insurance', <Badge>{r.insurance.label}</Badge>] as [string, React.ReactNode]] : []), ['Created', `${showStamp(r.created_at)}, ${r.created_by_name}`],
            ...(r.decided_at ? [['Decided', `${showStamp(r.decided_at)}, ${r.decided_by_name}`] as [string, string]] : []), ['Assigned clinician', <Clinician r={r} onDone={() => done('Clinician assigned.')} />]]} />
            {'reason' in r && <div className="prose"><h3>Reason for referral</h3><p>{r.reason}</p></div>}</Section>
          {r.notes && <Section title="Clinical notes">{can(user.role, 'note.add') && <NoteForm refNo={r.ref} onDone={() => done('Clinical note saved.')} />}{r.notes.length ? <ul className="notes">{r.notes.map((n: Data) => <li key={n.id}><p>{n.body}</p><span className="muted">{n.created_by_name}, {showStamp(n.created_at)}</span></li>)}</ul> : <Empty title="No clinical notes yet." />}</Section>}
          {r.appointments && <Section title="Appointments">{r.appointments.length ? <ul className="rows">{r.appointments.map((a: Data) => <li key={a.id}><div><strong>{a.day_label}, {a.time_label}</strong><span className="muted">{a.room}, {a.facility}{a.cancel_reason ? ` · “${a.cancel_reason}”` : ''}</span></div><div className="right"><Badge>{a.state_label}</Badge><AppointmentActions a={a} onDone={done} /></div></li>)}</ul> : <Empty title="No appointments yet." />}</Section>}
          {r.documents && <Section title="Document register"><p className="hint">This register records which documents arrived. Files are not uploaded in this release.</p>
            {r.documents.length ? <ul className="rows">{r.documents.map((x: Data) => <li key={x.id}><div><strong>{x.title}</strong><span className="muted">{x.type} · received {showDate(x.received_date)} · logged by {x.created_by_name}</span></div></li>)}</ul> : <Empty title="No documents logged." />}
            {can(user.role, 'document.add') && <DocumentForm refNo={r.ref} onDone={() => done('Document logged.')} />}</Section>}
        </div>
        <div><Section title="History"><History rows={r.history} /></Section></div>
      </div>
      {ask && <ReasonDialog {...ASK[ask]} confirm={TRANSITIONS[ask].label} onClose={() => { setAsk(null); void load.reload(); }} onConfirm={async (reason) => { await api(`/referrals/${r.ref}/actions/${ask}`, 'POST', { reason, version: r.action_key }); done(`${r.ref} is now “${REFERRAL_STATUS[TRANSITIONS[ask].to]}”.`); }} />}
    </Page>;
  }}</Loaded>;
}
function Funding({ r, onDone }: { r: Data; onDone: (m: string) => void }) {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const now = FUNDING[r.funding as 'insurance'];
  const other = r.funding === 'self_pay' ? FUNDING.insurance : FUNDING.self_pay;
  if (!can(user.role, 'referral.admit') || !['approved', 'scheduled'].includes(r.status)) return <>{now}</>;
  return <span className="inline-actions">{now} <button type="button" className="link" onClick={() => setOpen(true)}>Change funding</button>
    {open && <ReasonDialog title={`Change funding to ${other.toLowerCase()}?`} intro={`The funding changes from “${now}” to “${other}”. The change is recorded in the history.`} label="Reason" confirm="Change funding" onClose={() => setOpen(false)} onConfirm={async (reason) => { await api(`/referrals/${r.ref}/funding`, 'POST', { reason }); setOpen(false); onDone('Funding changed.'); }} />}</span>;
}
function Clinician({ r, onDone }: { r: Data; onDone: () => void }) {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const lookups = useLoad(open ? '/lookups' : null);
  const [id, setId] = useState(String(r.clinician_id ?? ''));
  const [error, setError] = useState('');
  if (!can(user.role, 'referral.edit') || !['pending', 'rejected', 'approved', 'scheduled'].includes(r.status)) return <>{r.clinician ?? 'Not assigned'}</>;
  if (!open) return <span className="inline-actions">{r.clinician ?? 'Not assigned'} <button type="button" className="link" onClick={() => setOpen(true)}>{r.clinician ? 'Change' : 'Assign'}</button></span>;
  return <span className="inline-actions"><Select aria-label="Clinician" options={(lookups.data?.providers ?? []).filter((p: Data) => p.kind === 'clinician').map((p: Data) => ({ value: p.id, label: p.name }))} empty="Choose…" value={id} onChange={(e) => setId(e.target.value)} />
    <Button onClick={async () => { try { await api(`/referrals/${r.ref}/clinician`, 'POST', { clinician_id: id }); setOpen(false); onDone(); } catch (e: any) { setError(e.fields?.clinician_id ?? e.message); } }}>Save</Button><Button kind="quiet" onClick={() => setOpen(false)}>Cancel</Button>{error && <span className="error" role="alert">{error}</span>}</span>;
}
function NoteForm({ refNo, onDone }: { refNo: string; onDone: () => void }) {
  const f = useForm<Data>({ body: '' });
  return <form ref={f.form} className="mini" noValidate onSubmit={(e) => { e.preventDefault(); void f.submit(() => ({}), async () => { await api(`/referrals/${refNo}/notes`, 'POST', f.values); f.setValues({ body: '' }); onDone(); }); }}>
    <LeaveGuard when={f.values.body.trim() !== ''} />
    {!f.errors.body && <FormProblems errors={{}} failure={f.failure} />}
    <Field label="New clinical note" error={f.errors.body} hint="Visible to Clinicians and Admissions Managers only."><textarea rows={3} {...f.bind('body')} /></Field><Button type="submit" busy={f.busy}>Save note</Button></form>;
}
function DocumentForm({ refNo, onDone }: { refNo: string; onDone: () => void }) {
  const { meta } = useUser();
  const f = useForm<Data>({ type: '', title: '', received_date: meta.today });
  return <form ref={f.form} className="mini" noValidate onSubmit={(e) => { e.preventDefault(); void f.submit(() => ({}), async () => { await api(`/referrals/${refNo}/documents`, 'POST', f.values); f.setValues({ type: '', title: '', received_date: meta.today }); onDone(); }); }}>
    <LeaveGuard when={f.values.title.trim() !== ''} />
    <FormProblems errors={f.errors} failure={f.failure} />
    <div className="grid three"><Field label="Document type" error={f.errors.type}><Select options={DOCUMENT_TYPES} empty="Choose…" {...f.bind('type')} /></Field><Field label="Title" error={f.errors.title}><input {...f.bind('title')} /></Field><Field label="Received" error={f.errors.received_date}><input type="date" {...f.bind('received_date')} /></Field></div><Button type="submit" busy={f.busy}>Log document</Button></form>;
}
