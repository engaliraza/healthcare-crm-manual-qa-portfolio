import { Link } from 'react-router';
import { showDate, useLoad, type Data } from '../api.ts';
import { Badge, Empty, Loaded, Page, Section } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { ROLE_LABEL } from '../../../shared/domain.ts';

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export function Dashboard() {
  const { user, meta } = useUser();
  const load = useLoad('/dashboard');
  return <Page title="Dashboard" eyebrow={ROLE_LABEL[user.role]}>
    <Loaded load={load}>{(x) => {
      const most = Math.max(1, ...(x.statuses ?? []).map((s: Data) => s.count));
      const top = Math.max(1, ...(x.weeks ?? []).map((w: Data) => w.count));
      return <>
        <ul className="figures" aria-label="Summary figures">{x.figures.map((f: Data) => <li key={f.label}><Link to={f.link}><span className="num">{f.value}</span><span>{f.label}</span></Link></li>)}</ul>
        <div className="cols">
          <div>
            {x.pending && <Section title="Waiting for a decision" aside={<Link to="/approvals">All approvals</Link>}>
              {x.pending.length ? <ul className="rows">{x.pending.map((r: Data) => { const n = days(r.received_date, meta.today); return <li key={r.ref}><div><Link to={`/referrals/${r.ref}`}>{r.patient}</Link><span className="muted">{r.ref} · {r.programme}</span></div><div className="right">{r.priority === 'urgent' && <Badge>Urgent</Badge>}<span>{n === 0 ? 'Received today' : `${n} ${n === 1 ? 'day' : 'days'} waiting`}</span></div></li>; })}</ul> : <Empty title="No referral is waiting for a decision." />}
            </Section>}
            {x.upcoming && <Section title="Appointments in the next 7 days" aside={<Link to="/schedule">Open schedule</Link>}>
              {x.upcoming.length ? <ul className="rows">{x.upcoming.map((a: Data) => <li key={a.id}><div><Link to={`/referrals/${a.ref}`}>{a.patient}</Link><span className="muted">{a.room}, {a.facility}</span></div><div className="right"><span>{a.day_label}</span><strong>{a.start} {a.zone_label}</strong></div></li>)}</ul> : <Empty title="No appointments in the next 7 days." />}
            </Section>}
            {x.statuses && !x.upcoming && <Statuses x={x} most={most} />}
          </div>
          <div>
            <Section title="Your tasks">
              {x.tasks.length ? <ul className="rows tasks">{x.tasks.map((t: Data) => <li key={t.label}><Link to={t.link}>{t.label}</Link><span className="count">{t.count}</span></li>)}</ul> : <Empty title="Nothing needs your action right now." />}
            </Section>
            {x.statuses && x.upcoming && <Statuses x={x} most={most} />}
            {x.weeks && <Section title="Referrals received per week">
              <ol className="weeks">{x.weeks.map((w: Data) => <li key={w.start} title={`${showDate(w.start)} to ${showDate(w.end)}`}><span className="v">{w.count}</span><span className="bar" style={{ height: `${(w.count / top) * 84}px` }} /><span className="k">{showDate(w.end).replace(/ \d{4}$/, '')}</span></li>)}</ol>
              <p className="hint">Weeks end on the date shown.</p>
            </Section>}
          </div>
        </div>
      </>;
    }}</Loaded>
  </Page>;
}
const Statuses = ({ x, most }: { x: Data; most: number }) => <Section title="Referrals by status" aside={<span className="muted">{x.referralTotal} in total</span>}>
  <ul className="bars">{x.statuses.map((s: Data) => <li key={s.status}><Link to={`/referrals?status=${s.status}`}>{s.label}</Link><span className="track"><span className={`fill ${s.status}`} style={{ width: `${(s.count / most) * 100}%` }} /></span><span className="v">{s.count}</span></li>)}</ul>
</Section>;
