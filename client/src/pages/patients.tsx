import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api, showDate, showStamp, toQuery, useLoad, type Data } from '../api.ts';
import { Badge, Button, Dialog, Empty, Facts, Field, Filters, FormProblems, History, LeaveGuard, Loaded, Page, Pager, ReasonDialog, Restricted, Section, Table, useAfterSave, useForm } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { PolicyTable } from './insurance.tsx';
import { ageOn, can, CONSENT_METHODS, CONSENT_ROLES, isRealDate, REFERRAL_STATUS, ROLE_LABEL, validatePatient, type FieldErrors, type Role } from '../../../shared/domain.ts';

export function PatientList() {
  const { user } = useUser();
  const [params] = useSearchParams();
  const load = useLoad(`/patients?${params}`);
  return <Page title="Patients" actions={can(user.role, 'patient.edit') && <Link className="btn primary" to="/patients/new">New patient</Link>}>
    <Filters search="Name, patient number or phone" filters={[{ key: 'open', label: 'Open referral', options: { yes: 'Yes', no: 'No' } }, { key: 'restricted', label: 'Restricted', options: { yes: 'Yes', no: 'No' } }]} />
    <Loaded load={load} rows={10}>{(x) => <>
      <Table label="Patients" rows={x.rows} empty={<Empty title="No patient matches."><p>Change the search or clear the filters.</p></Empty>} columns={[
        { key: 'name', label: 'Name', sort: true, render: (p) => <><Link to={`/patients/${p.mrn}`}>{p.name}</Link> {p.restricted ? <Restricted /> : null}</> },
        { key: 'mrn', label: 'Patient number', sort: true }, { key: 'dob', label: 'Date of birth', sort: true, render: (p) => showDate(p.dob) },
        { key: 'phone', label: 'Contact phone', className: 'nowrap' }, { key: 'open_referrals', label: 'Open referrals' }, { key: 'updated_at', label: 'Last update', sort: true, render: (p) => showStamp(p.updated_at) }]} />
      <Pager {...x as { page: number; pages: number; total: number }} noun="patient" />
    </>}</Loaded>
  </Page>;
}

export const EMPTY_PATIENT = { first_name: '', last_name: '', dob: '', phone: '', email: '', address: '', emergency_contact: '' };
/** Patient fields, used by the patient form and by "New patient" inside the referral form. */
export function PatientFields({ values, set, errors, prefix = '', today }: { values: Data; set: (k: string, v: string) => void; errors: FieldErrors; prefix?: string; today: string }) {
  const bind = (k: string) => ({ value: values[k] ?? '', onChange: (e: { target: { value: string } }) => set(k, e.target.value) });
  const err = (k: string) => errors[prefix + k];
  const dobOk = isRealDate(values.dob ?? '') && values.dob <= today;
  return <div className="grid">
    <Field label="First name" required error={err('first_name')}><input {...bind('first_name')} autoComplete="off" /></Field>
    <Field label="Last name" required error={err('last_name')}><input {...bind('last_name')} autoComplete="off" /></Field>
    <Field label="Date of birth" required error={err('dob')} hint={<>Year-month-day, for example 1984-03-11.{dobOk && <strong> Age {ageOn(values.dob, today)}.</strong>}</>}><input {...bind('dob')} inputMode="numeric" placeholder="YYYY-MM-DD" autoComplete="off" /></Field>
    <Field label="Contact phone" required error={err('phone')}><input {...bind('phone')} inputMode="tel" autoComplete="off" /></Field>
    <Field label="Email" error={err('email')}><input {...bind('email')} inputMode="email" autoComplete="off" /></Field>
    <Field label="Emergency contact"><input {...bind('emergency_contact')} autoComplete="off" /></Field>
    <Field label="Address" wide><input {...bind('address')} autoComplete="off" /></Field>
  </div>;
}

export function DuplicateDialog({ matches, onClose, onConfirm, onUse, confirm = 'Create a separate record' }: { confirm?: string; matches: Data[]; onClose: () => void; onConfirm: (reason: string) => Promise<void>; onUse?: (mrn: string) => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return <Dialog title="This patient may already exist" onClose={onClose} footer={<><Button onClick={onClose}>Back to the form</Button><Button kind="danger" onClick={async () => { if (reason.trim().length < 10) return setError('Reason needs at least 10 characters.'); await onConfirm(reason); }}>{confirm}</Button></>}>
    <p>A record with the same name and date of birth is already in the system:</p>
    <ul className="rows">{matches.map((m) => <li key={m.mrn}><div><Link to={`/patients/${m.mrn}`} target="_blank">{m.last_name}, {m.first_name}</Link><span className="muted">{m.mrn} · born {showDate(m.dob)}</span></div>{onUse && <Button onClick={() => onUse(m.mrn)}>Use this patient</Button>}</li>)}</ul>
    <p>If this is a different person, say how you know.</p>
    <Field label="Reason for a separate record" required error={error}><textarea rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} /></Field>
  </Dialog>;
}

export function PatientForm() {
  const { mrn } = useParams();
  const load = useLoad(mrn ? `/patients/${mrn}` : null, { keepAfterLogin: true });
  if (mrn) return <Loaded load={load}>{(p) => <PatientEditor key={p.version} patient={p} reload={load.reload} />}</Loaded>;
  return <PatientEditor />;
}
function PatientEditor({ patient, reload }: { patient?: Data; reload?: () => void }) {
  const { meta, say } = useUser();
  const navigate = useNavigate();
  const f = useForm<Data>(patient ? { ...Object.fromEntries(Object.keys(EMPTY_PATIENT).map((k) => [k, patient[k]])), version: patient.version } : EMPTY_PATIENT);
  const [matches, setMatches] = useState<Data[] | null>(null);
  const { saved, goTo } = useAfterSave();
  const save = (extra: Data = {}) => f.submit(() => (meta.faulty ? {} : validatePatient(f.values, meta.today)), async () => {
    try {
      const p = await api(patient ? `/patients/${patient.mrn}` : '/patients', patient ? 'PUT' : 'POST', { ...f.values, ...extra });
      say(patient ? 'Patient details saved.' : `Patient ${p.mrn} created.`);
      goTo(`/patients/${p.mrn}`);
    } catch (e: any) { if (e.code === 'duplicate_patient') return setMatches(e.body.matches); throw e; }
  });
  return <Page title={patient ? `Edit ${patient.first_name} ${patient.last_name}` : 'New patient'} eyebrow={patient?.mrn}>
    <LeaveGuard when={f.dirty && !saved} />
    <form ref={f.form} className="panel" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <FormProblems errors={f.errors} failure={f.failure}>{f.failure?.code === 'stale' && <> <button type="button" className="link" onClick={reload}>Load the current record</button> (this replaces what you typed).</>}</FormProblems>
      <PatientFields values={f.values} set={f.set} errors={f.errors} today={meta.today} />
      <div className="form-foot"><Button kind="primary" type="submit" busy={f.busy}>Save patient</Button><Button onClick={() => navigate(-1)}>Cancel</Button></div>
    </form>
    {matches && <DuplicateDialog confirm={patient ? 'Keep as a separate record' : undefined} matches={matches} onClose={() => setMatches(null)} onConfirm={async (reason) => { setMatches(null); await save({ confirm_duplicate: true, duplicate_reason: reason }); }} />}
  </Page>;
}

export function PatientDetail() {
  const { mrn } = useParams();
  const { user, say } = useUser();
  const load = useLoad(`/patients/${mrn}`);
  const [ask, setAsk] = useState<'restrict' | 'consent' | Data | null>(null);
  const done = (m: string) => { setAsk(null); say(m); void load.reload(); };
  return <Loaded load={load}>{(p) => <Page title={`${p.first_name} ${p.last_name}`} eyebrow={<>{p.mrn} {p.restricted ? <Restricted /> : null}</>} actions={<>
    {can(user.role, 'patient.restrict') && <Button onClick={() => setAsk('restrict')}>{p.restricted ? 'Remove restriction' : 'Restrict record'}</Button>}
    {can(user.role, 'patient.edit') && <Link className="btn secondary" to={`/patients/${p.mrn}/edit`}>Edit details</Link>}
    {can(user.role, 'referral.edit') && <Link className="btn primary" to={`/referrals/new?patient=${p.mrn}`}>New referral</Link>}</>}>
    <div className="cols">
      <div>
        <Section title="Details"><Facts items={[['Date of birth', `${showDate(p.dob)} (age ${p.age})`], ['Contact phone', p.phone], ['Email', p.email], ['Address', p.address], ['Emergency contact', p.emergency_contact], ['Last update', `${showStamp(p.updated_at)}, ${p.updated_by_name}`]]} /></Section>
        <Section title="Referrals">{p.referrals.length ? <ul className="rows">{p.referrals.map((r: Data) => <li key={r.ref}><div><Link to={`/referrals/${r.ref}`}>{r.ref}</Link><span className="muted">{r.programme} · received {showDate(r.received_date)}</span></div><Badge>{REFERRAL_STATUS[r.status as 'pending']}</Badge></li>)}</ul> : <Empty title="No referrals for this patient." />}</Section>
        {p.policies && <Section title="Insurance"><PolicyTable patient={p} policies={p.policies} reload={load.reload} /></Section>}
        {p.appointments && <Section title="Appointments">{p.appointments.length ? <ul className="rows">{p.appointments.map((a: Data) => <li key={a.id}><div><strong>{a.day_label}, {a.time_label}</strong><span className="muted">{a.room}, {a.facility} · {a.ref}</span></div><Badge>{a.state_label}</Badge></li>)}</ul> : <Empty title="No appointments for this patient." />}</Section>}
        {p.consents && <Section title="Consent" aside={can(user.role, 'consent.edit') && <Button onClick={() => setAsk('consent')}>Record consent</Button>}>
          <p className="hint">{p.restricted ? 'This record is restricted. Billing Users and Records Viewers see it only while an active consent names their role.' : 'This record is not restricted, so consent does not limit who can see it.'}</p>
          {p.consents.length ? <ul className="rows">{p.consents.map((c: Data) => <li key={c.id}><div><strong>{c.roles.map((r: Role) => ROLE_LABEL[r]).join(', ')}</strong><span className="muted">{showDate(c.granted_on)} to {showDate(c.expires_on)} · {c.method}{c.withdrawn_reason ? ` · “${c.withdrawn_reason}”` : ''}</span></div><div className="right"><Badge>{c.state}</Badge>{c.state === 'Active' && can(user.role, 'consent.edit') && <Button onClick={() => setAsk(c)}>Withdraw</Button>}</div></li>)}</ul> : <Empty title="No consent recorded." />}
        </Section>}
      </div>
      <div><Section title="History"><History rows={p.history} /></Section></div>
    </div>
    {ask === 'restrict' && <ReasonDialog title={p.restricted ? 'Remove restriction?' : 'Restrict this record?'} intro={p.restricted ? 'Billing Users and Records Viewers will see this record again without a consent.' : 'Billing Users and Records Viewers will no longer see this record unless an active consent names their role.'} label="Reason" confirm={p.restricted ? 'Remove restriction' : 'Restrict record'} onClose={() => setAsk(null)}
      onConfirm={async (reason) => { await api(`/patients/${p.mrn}/restriction`, 'POST', { restricted: !p.restricted, reason }); done(p.restricted ? 'Restriction removed.' : 'Record restricted.'); }} />}
    {ask === 'consent' && <ConsentDialog mrn={p.mrn} onClose={() => setAsk(null)} onDone={() => done('Consent recorded.')} />}
    {ask && typeof ask === 'object' && <ReasonDialog title="Withdraw this consent?" intro="Access ends immediately, also for people who have the record open. A withdrawn consent cannot be made active again." label="Reason" confirm="Withdraw consent" danger onClose={() => setAsk(null)}
      onConfirm={async (reason) => { await api(`/consents/${ask.id}/withdraw`, 'POST', { reason }); done('Consent withdrawn.'); }} />}
  </Page>}</Loaded>;
}
function ConsentDialog({ mrn, onClose, onDone }: { mrn: string; onClose: () => void; onDone: () => void }) {
  const { meta } = useUser();
  const f = useForm<Data>({ roles: [], granted_on: meta.today, expires_on: '', method: '' });
  const save = () => f.submit(() => ({}), async () => { await api(`/patients/${mrn}/consents`, 'POST', f.values); onDone(); });
  return <Dialog title="Record consent" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="primary" busy={f.busy} onClick={save}>Save consent</Button></>}>
    <form ref={f.form} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <FormProblems errors={f.errors} failure={f.failure} />
      <fieldset className={f.errors.roles ? 'field bad' : 'field'}><legend>Roles that may see this record <span className="req">(required)</span></legend>
        {CONSENT_ROLES.map((r) => <label key={r} className="check"><input type="checkbox" checked={f.values.roles.includes(r)} onChange={(e) => f.set('roles', e.target.checked ? [...f.values.roles, r] : f.values.roles.filter((x: string) => x !== r))} /> {ROLE_LABEL[r]}</label>)}
        {f.errors.roles && <div className="error" role="alert">{f.errors.roles}</div>}</fieldset>
      <div className="grid"><Field label="Granted on" required error={f.errors.granted_on}><input type="date" {...f.bind('granted_on')} /></Field><Field label="Expires on" required error={f.errors.expires_on} hint="Valid up to and including this day."><input type="date" {...f.bind('expires_on')} /></Field>
        <Field label="How it was obtained" required error={f.errors.method}><select {...f.bind('method')}><option value="">Choose…</option>{CONSENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field></div>
    </form>
  </Dialog>;
}
export const patientQuery = (search: string) => `/patients${toQuery({ search })}`;
