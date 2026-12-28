import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, showDate, useLoad, type Data } from '../api.ts';
import { Badge, Button, Dialog, Empty, Field, Filters, FormProblems, Loaded, Page, Pager, ReasonDialog, Restricted, Select, Table, useForm } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { can, PAYERS, POLICY_STATUS, POLICY_TRANSITIONS, validatePolicy, type PolicyStatus } from '../../../shared/domain.ts';

const VERB: Record<PolicyStatus, string> = { verified: 'Set to verified', not_eligible: 'Set to not eligible', expired: 'Set to expired', pending: 'Back to pending' };
function StatusControl({ policy, reload }: { policy: Data; reload: () => void }) {
  const { user, say } = useUser();
  const [to, setTo] = useState<PolicyStatus | null>(null);
  if (!can(user.role, 'insurance.verify')) return null;
  return <>
    <span className="inline-actions">{POLICY_TRANSITIONS[policy.status as PolicyStatus].map((s) => <Button key={s} onClick={() => setTo(s)}>{VERB[s]}</Button>)}</span>
    {to && <ReasonDialog title={`${VERB[to]}?`} intro={<>{policy.payer}, member identifier <strong>{policy.member_id}</strong>. The status changes from “{policy.status_label}” to “{POLICY_STATUS[to]}”.</>} confirm={VERB[to]} onClose={() => { setTo(null); reload(); }}
      onConfirm={async () => { await api(`/policies/${policy.id}/status`, 'POST', { status: to, version: policy.version }); setTo(null); say(`Policy ${policy.member_id} is now “${POLICY_STATUS[to]}”.`); reload(); }} />}
  </>;
}
export function InsuranceList() {
  const { user } = useUser();
  const [params] = useSearchParams();
  const load = useLoad(`/insurance?${params}`);
  return <Page title="Insurance">
    <Filters search="Patient, patient number or member identifier" filters={[{ key: 'status', label: 'Verification', options: POLICY_STATUS }, { key: 'payer', label: 'Payer', options: PAYERS }]} />
    <Loaded load={load} rows={10}>{(x) => <>
      <Table label="Insurance policies" rows={x.rows} empty={<Empty title="No policy matches."><p>Change the search or clear the filters.</p></Empty>} columns={[
        { key: 'patient', label: 'Patient', sort: true, render: (i) => <><Link to={`/patients/${i.mrn}`}>{i.patient}</Link> {i.restricted ? <Restricted /> : null}</> }, { key: 'payer', label: 'Payer', sort: true }, { key: 'member_id', label: 'Member identifier', sort: true },
        { key: 'start_date', label: 'Valid', sort: true, render: (i) => `${showDate(i.start_date)} to ${i.end_date ? showDate(i.end_date) : 'open'}` }, { key: 'status_label', label: 'Verification', sort: true, render: (i) => <Badge>{i.status_label}</Badge> },
        ...(can(user.role, 'insurance.verify') ? [{ key: 'act', label: 'Change', render: (i: Data) => <StatusControl policy={i} reload={load.reload} /> }] : [])]} />
      <Pager {...x as { page: number; pages: number; total: number }} noun="policie" />
    </>}</Loaded>
  </Page>;
}
export function PolicyTable({ patient, policies, reload }: { patient: Data; policies: Data[]; reload: () => void }) {
  const { user } = useUser();
  const [edit, setEdit] = useState<Data | 'new' | null>(null);
  return <>
    {policies.length ? <ul className="rows">{policies.map((i) => <li key={i.id}><div><strong>{i.payer}</strong><span className="muted">Member identifier {i.member_id}{i.group_no ? ` · group ${i.group_no}` : ''} · {showDate(i.start_date)} to {i.end_date ? showDate(i.end_date) : 'open'}{i.status_by_name ? ` · checked by ${i.status_by_name}` : ''}</span></div>
      <div className="right"><Badge>{i.status_label}</Badge>{can(user.role, 'insurance.edit') && <Button onClick={() => setEdit(i)}>Correct</Button>}<StatusControl policy={i} reload={reload} /></div></li>)}</ul> : <Empty title="No insurance policy recorded." />}
    {can(user.role, 'insurance.edit') && <Button onClick={() => setEdit('new')}>Add policy</Button>}
    {edit && <PolicyDialog patient={patient} policy={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); reload(); }} />}
  </>;
}
function PolicyDialog({ patient, policy, onClose, onDone }: { patient: Data; policy?: Data; onClose: () => void; onDone: () => void }) {
  const { say } = useUser();
  const f = useForm<Data>(policy ? { payer: policy.payer, member_id: policy.member_id, holder: policy.holder, group_no: policy.group_no, start_date: policy.start_date, end_date: policy.end_date, version: policy.version } : { payer: '', member_id: '', holder: `${patient.first_name} ${patient.last_name}`, group_no: '', start_date: '', end_date: '' });
  const save = () => f.submit(() => validatePolicy(f.values), async () => { await api(policy ? `/policies/${policy.id}` : `/patients/${patient.mrn}/policies`, policy ? 'PUT' : 'POST', f.values); say('Policy saved.'); onDone(); });
  return <Dialog title={policy ? 'Correct policy' : 'Add policy'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="primary" busy={f.busy} onClick={save}>Save policy</Button></>}>
    <form ref={f.form} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <FormProblems errors={f.errors} failure={f.failure} />
      {policy?.status === 'verified' && <p className="hint">Changing the payer or the member identifier returns this verified policy to “Pending”.</p>}
      <div className="grid">
        <Field label="Payer" required error={f.errors.payer}><Select options={PAYERS} empty="Choose…" {...f.bind('payer')} /></Field>
        <Field label="Member identifier" required error={f.errors.member_id} hint="6 to 15 letters and digits."><input {...f.bind('member_id')} autoComplete="off" /></Field>
        <Field label="Policy holder" required error={f.errors.holder}><input {...f.bind('holder')} autoComplete="off" /></Field>
        <Field label="Group number"><input {...f.bind('group_no')} autoComplete="off" /></Field>
        <Field label="Start date" required error={f.errors.start_date}><input type="date" {...f.bind('start_date')} /></Field>
        <Field label="End date" error={f.errors.end_date}><input type="date" {...f.bind('end_date')} /></Field>
      </div>
    </form>
  </Dialog>;
}
