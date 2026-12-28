import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, showStamp, toQuery, useLoad, type Data } from '../api.ts';
import { Badge, Button, Dialog, Empty, Filters, Loaded, Notice, Page, Pager, Section, Select, Table, fieldName } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { ROLE_LABEL, type Role } from '../../../shared/domain.ts';

export function UsersPage() {
  const { user, say } = useUser();
  const [params] = useSearchParams();
  const load = useLoad(`/users?${params}`);
  const [ask, setAsk] = useState<{ u: Data; role?: Role; active?: boolean } | null>(null);
  const [reset, setReset] = useState(false);
  const [error, setError] = useState('');
  const apply = async () => {
    try { await api(`/users/${ask!.u.id}`, 'PATCH', { role: ask!.role, active: ask!.active }); say(`${ask!.u.name}: account updated.`); setAsk(null); void load.reload(); } catch (e: any) { setError(e.message); }
  };
  return <Page title="Users">
    <Filters filters={[{ key: 'state', label: 'Account', options: { active: 'Active', inactive: 'Inactive' } }]} />
    <Loaded load={load}>{(x) => <Table label="Users" rows={x.rows} empty={<Empty title="No user matches." />} columns={[
      { key: 'name', label: 'Name', render: (u) => <strong>{u.name}</strong> }, { key: 'username', label: 'Username' }, { key: 'active', label: 'Account', render: (u) => <Badge>{u.active ? 'Active' : 'Inactive'}</Badge> },
      { key: 'role', label: 'Role', render: (u) => u.id === user.id ? <>{ROLE_LABEL[u.role as Role]} <span className="muted">(your account)</span></> : <Select aria-label={`Role of ${u.name}`} options={ROLE_LABEL} value={u.role} onChange={(e) => { setError(''); setAsk({ u, role: e.target.value as Role }); }} /> },
      { key: 'act', label: 'Change', render: (u) => u.id === user.id ? null : <Button onClick={() => { setError(''); setAsk({ u, active: !u.active }); }}>{u.active ? 'Deactivate' : 'Activate'}</Button> }]} />}</Loaded>
    <Section title="Demonstration data"><p>Restores the starting data and logs everybody out. All records created since the last reset are removed.</p><Button kind="danger" onClick={() => setReset(true)}>Reset demonstration data</Button></Section>
    {ask && <Dialog title={ask.role ? 'Change role?' : ask.active ? 'Activate account?' : 'Deactivate account?'} onClose={() => setAsk(null)} footer={<><Button onClick={() => setAsk(null)}>Keep as it is</Button><Button kind="primary" onClick={apply}>Confirm</Button></>}>
      {error && <Notice tone="error">{error}</Notice>}<p>{ask.role ? <>{ask.u.name} changes from {ROLE_LABEL[ask.u.role as Role]} to <strong>{ROLE_LABEL[ask.role]}</strong>. This also applies to a session that is already open.</> : ask.active ? <>{ask.u.name} can log in again.</> : <>{ask.u.name} is logged out and cannot log in until the account is activated again.</>}</p></Dialog>}
    {reset && <Dialog title="Reset demonstration data?" onClose={() => setReset(false)} footer={<><Button onClick={() => setReset(false)}>Keep current data</Button><Button kind="danger" onClick={async () => { await api('/admin/reset', 'POST'); window.location.assign('/'); }}>Reset data</Button></>}><p>All changes since the last reset are removed and every user is logged out. This cannot be undone.</p></Dialog>}
  </Page>;
}
export function AuditPage() {
  const [params, setParams] = useSearchParams();
  const load = useLoad(`/audit?${params}`);
  const put = (k: string, v: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); p.delete('page'); return p; });
  return <Page title="Audit log">
    <p className="lead">Entries name records by number. Patient values are not shown here.</p>
    <div className="filters no-print"><label><span>User</span><Select options={load.data?.users ?? []} empty="All" value={params.get('user') ?? ''} onChange={(e) => put('user', e.target.value)} /></label><label><span>Action</span><Select options={load.data?.actions ?? []} empty="All" value={params.get('action') ?? ''} onChange={(e) => put('action', e.target.value)} /></label>
      <label><span>From</span><input type="date" value={params.get('from') ?? ''} onChange={(e) => put('from', e.target.value)} /></label><label><span>To</span><input type="date" value={params.get('to') ?? ''} onChange={(e) => put('to', e.target.value)} /></label>{toQuery(Object.fromEntries(params)) && <Button kind="quiet" onClick={() => setParams({})}>Clear filters</Button>}</div>
    <Loaded load={load} rows={10}>{(x) => <><Table label="Audit entries" rows={x.rows} empty={<Empty title="No entry matches." />} columns={[{ key: 'at', label: 'Time', render: (a) => showStamp(a.at), className: 'nowrap' }, { key: 'username', label: 'User' }, { key: 'action', label: 'Action' }, { key: 'entity', label: 'Record type' }, { key: 'ref', label: 'Record' },
      { key: 'changes', label: 'Changed', render: (a) => a.changes.map((c: Data) => ('after' in c ? `${fieldName(c.field)}: ${c.before} → ${c.after}` : fieldName(c.field))).join(', ') }]} /><Pager {...x as { page: number; pages: number; total: number }} noun="entrie" /></>}</Loaded>
  </Page>;
}
