import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Download, Printer } from 'lucide-react';
import { api, showDate, showStamp, toQuery, useLoad, type Data } from '../api.ts';
import { Button, DateFilter, Dialog, Empty, ExportLink, Field, FormProblems, Loaded, Notice, Page, Section, Select, Table, useForm } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { can, PAYERS, POLICY_STATUS, REFERRAL_STATUS } from '../../../shared/domain.ts';

const TYPES = [['referrals', 'Referral status', 'report.referrals'], ['appointments', 'Appointments', 'report.appointments'], ['insurance', 'Insurance verification', 'report.insurance']] as const;
const FACILITIES = { 1: 'Riverside', 2: 'Mesa' };
const KEYS = ['from', 'to', 'status', 'facility', 'state', 'payer'];
const heading = (s: string) => { const t = s.replaceAll('_', ' '); return t[0].toUpperCase() + t.slice(1); };

export function ReportsPage() {
  const { user, say } = useUser();
  const [params, setParams] = useSearchParams();
  const types = TYPES.filter((t) => can(user.role, t[2]));
  const type = types.find((t) => t[0] === params.get('type'))?.[0] ?? types[0][0];
  const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? '']));
  const query = toQuery({ ...filters, saved: params.get('saved') ?? '' });
  const load = useLoad(`/reports/${type}${query}`);
  const saved = useLoad('/saved-reports');
  const [saving, setSaving] = useState(false);
  const put = (k: string, v: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); p.delete('saved'); return p; });
  const pick = (k: string, label: string, options: Record<string, string> | readonly string[]) => <label><span>{label}</span><Select options={options} empty="All" value={filters[k]} onChange={(e) => put(k, e.target.value)} /></label>;
  const date = (k: string, label: string) => <DateFilter label={label} value={filters[k]} onChange={(v) => put(k, v)} />;
  const name = (k: string, v: string) => ({ status: { ...REFERRAL_STATUS, ...(type === 'insurance' ? POLICY_STATUS : {}) }, facility: FACILITIES }[k] as Record<string, string> | undefined)?.[v] ?? (k === 'from' || k === 'to' ? showDate(v) : heading(v));
  const used = KEYS.filter((k) => filters[k]).map((k) => `${{ from: 'From', to: 'To', status: 'Status', facility: 'Facility', state: 'State', payer: 'Payer' }[k]}: ${name(k, filters[k])}`);
  return <Page title={load.data?.title ?? 'Reports'} actions={<><Button onClick={() => window.print()}><Printer size={15} aria-hidden /> Print</Button><Button onClick={() => setSaving(true)}>Save filters</Button><ExportLink kind="primary" href={`/api/reports/${type}/export.csv${query}`}><Download size={15} aria-hidden /> Export CSV</ExportLink></>}>
    <div className="tabs no-print" role="group" aria-label="Report type">{types.map(([k, label]) => <button key={k} type="button" aria-pressed={k === type} onClick={() => setParams({ type: k })}>{label}</button>)}</div>
    <div className="filters no-print">
      {type !== 'insurance' && <>{date('from', type === 'referrals' ? 'Received from' : 'From')}{date('to', type === 'referrals' ? 'Received to' : 'To')}</>}
      {type === 'referrals' && pick('status', 'Status', REFERRAL_STATUS)}{type === 'insurance' && pick('status', 'Verification', POLICY_STATUS)}{type === 'insurance' && pick('payer', 'Payer', PAYERS)}
      {type !== 'insurance' && pick('facility', 'Facility', FACILITIES)}{type === 'appointments' && pick('state', 'State', { booked: 'Booked', cancelled: 'Cancelled' })}
      {used.length > 0 && <Button kind="quiet" onClick={() => setParams({ type })}>Clear filters</Button>}
    </div>
    {load.error?.status === 422 ? <Notice tone="error">{Object.values(load.error.fields)[0]}</Notice> : <Loaded load={load} rows={8}>{(x) => <>
      <p className="print-only">Produced {showStamp(x.generated)} by {x.by}</p>
      <p className="report-filters"><strong>Filters:</strong> {used.length ? used.join(' · ') : 'none'}</p>
      <ul className="counts" aria-label="Counts">{x.counts.map((c: Data) => <li key={c.label}><strong>{c.count}</strong> {c.label}</li>)}<li className="total"><strong>{x.total}</strong> Total</li></ul>
      <Table label={x.title} rows={x.rows.map((r: Data, i: number) => ({ ...r, id: i }))} empty={<Empty title="No record matches these filters." />} columns={x.columns.map((c: Data) => ({ key: c.key, label: heading(c.label), className: c.key === 'reason' || c.key === 'clinical_notes' ? 'long' : ['ref', 'mrn', 'member_id'].includes(c.key) || c.key.endsWith('date') ? 'nowrap' : undefined, render: (r: Data) => (c.key.endsWith('date') ? showDate(r[c.key]) : r[c.key]) }))} />
    </>}</Loaded>}
    <div className="no-print"><Section title="Your saved reports">{saved.data?.rows.length ? <ul className="rows">{saved.data.rows.map((s: Data) => <li key={s.id}><div><button type="button" className="link" onClick={() => setParams({ type: s.type, ...s.filters, saved: String(s.id) })}>{s.name}</button><span className="muted">{TYPES.find((t) => t[0] === s.type)?.[1]}. Opens with current data and your current access.</span></div><Button onClick={async () => { await api(`/saved-reports/${s.id}`, 'DELETE'); say(`Saved report “${s.name}” deleted.`); if (params.get('saved') === String(s.id)) setParams((p) => { p.delete('saved'); return p; }); void saved.reload(); }}>Delete</Button></li>)}</ul> : <Empty title="No saved reports. Use “Save filters” to keep the current filters under a name." />}</Section></div>
    {saving && <SaveDialog type={type} filters={filters} onClose={() => setSaving(false)} onDone={(n) => { setSaving(false); say(`Report “${n}” saved.`); void saved.reload(); }} />}
  </Page>;
}
function SaveDialog({ type, filters, onClose, onDone }: { type: string; filters: Data; onClose: () => void; onDone: (name: string) => void }) {
  const f = useForm({ name: '' });
  const save = () => f.submit(() => ({}), async () => { await api('/saved-reports', 'POST', { name: f.values.name, type, filters }); onDone(f.values.name.trim()); });
  return <Dialog title="Save these filters" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="primary" busy={f.busy} onClick={save}>Save</Button></>}><form ref={f.form} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>{!f.errors.name && <FormProblems errors={{}} failure={f.failure} />}<Field label="Name" required error={f.errors.name} hint="Only you can see your saved reports."><input {...f.bind('name')} /></Field></form></Dialog>;
}
