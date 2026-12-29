import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api, showDate, toQuery, useLoad, type Data } from '../api.ts';
import { Badge, Button, Dialog, Field, FormProblems, LeaveGuard, Loaded, Notice, Page, ReasonDialog, Select, useAfterSave, useForm } from '../ui.tsx';
import { useUser } from '../shell.tsx';
import { can, DURATIONS, isRealDate, shiftDate, type FieldErrors } from '../../../shared/domain.ts';

const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const monday = (iso: string) => shiftDate(iso, { days: -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7) });

export function SchedulePage() {
  const { user, meta } = useUser();
  const [params, setParams] = useSearchParams();
  const week = monday(isRealDate(params.get('week') ?? '') ? params.get('week')! : meta.today);
  const facility = params.get('facility') ?? '';
  const cancelled = params.get('cancelled') === 'show';
  const load = useLoad(`/appointments${toQuery({ from: week, to: shiftDate(week, { days: 6 }), facility, state: cancelled ? '' : 'booked' })}`);
  const [chosen, setChosen] = useState<Data | null>(null);
  const { say } = useUser();
  const put = (k: string, v: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); return p; });
  return <Page title="Schedule" actions={can(user.role, 'schedule.edit') && <Link className="btn primary" to="/schedule/book">Book appointment</Link>}>
    <div className="filters no-print">
      <span className="week-nav"><button type="button" className="icon-btn" aria-label="Previous week" onClick={() => put('week', shiftDate(week, { days: -7 }))}><ChevronLeft size={18} /></button><strong>{showDate(week)} to {showDate(shiftDate(week, { days: 6 }))}</strong><button type="button" className="icon-btn" aria-label="Next week" onClick={() => put('week', shiftDate(week, { days: 7 }))}><ChevronRight size={18} /></button></span>
      <Button onClick={() => put('week', '')}>This week</Button>
      <label><span>Facility</span><Select options={{ 1: 'Riverside', 2: 'Mesa' }} empty="Both" value={facility} onChange={(e) => put('facility', e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={cancelled} onChange={(e) => put('cancelled', e.target.checked ? 'show' : '')} /> Show cancelled</label>
    </div>
    <p className="hint">Times are the local time of each facility: Riverside in Eastern Time, Mesa in Arizona time.</p>
    <Loaded load={load}>{(x) => <div className="week">{DAYS.map((d, i) => {
      const date = shiftDate(week, { days: i });
      const rows = x.rows.filter((a: Data) => a.date === date);
      return <section key={d} className={date === meta.today ? 'day today' : 'day'} aria-label={`${d} ${showDate(date)}`}><h2>{d} <span>{showDate(date).replace(/ \d{4}$/, '')}</span></h2>
        {rows.length ? rows.map((a: Data) => <button type="button" key={a.id} className={`appt ${a.state}`} onClick={() => setChosen(a)}><strong>{a.time_label}</strong><span>{a.patient}</span><span className="muted">{a.room}{a.state === 'cancelled' ? ' · cancelled' : ''}</span></button>) : <p className="none">No appointments</p>}</section>;
    })}</div>}</Loaded>
    {chosen && <Dialog title={chosen.patient} onClose={() => setChosen(null)}>
      <p><strong>{chosen.day_label}, {chosen.time_label}</strong><br />{chosen.room}, {chosen.facility}</p>
      <p><Badge>{chosen.state_label}</Badge> <Link to={`/referrals/${chosen.ref}`}>{chosen.ref}</Link></p>{chosen.cancel_reason && <p>“{chosen.cancel_reason}”</p>}
      <AppointmentActions a={chosen} onDone={(m) => { setChosen(null); say(m); void load.reload(); }} />
    </Dialog>}
  </Page>;
}

export function AppointmentActions({ a, onDone }: { a: Data; onDone: (message: string) => void }) {
  const { user } = useUser();
  const [ask, setAsk] = useState<'move' | 'cancel' | null>(null);
  const open = a.referral_status === 'scheduled';
  if (a.state !== 'booked' || !(open || a.upcoming) || !can(user.role, 'schedule.edit')) return null;
  return <span className="inline-actions">{open && <Button onClick={() => setAsk('move')}>Reschedule</Button>}<Button onClick={() => setAsk('cancel')}>Cancel booking</Button>
    {ask === 'cancel' && <ReasonDialog title="Cancel this appointment?" intro={<>{a.patient}, {a.day_label}, {a.start} {a.zone_label}. The room becomes free.</>} label="Reason" confirm="Cancel appointment" danger onClose={() => setAsk(null)} onConfirm={async (reason) => { await api(`/appointments/${a.id}/cancel`, 'POST', { reason, version: a.version }); setAsk(null); onDone('Appointment cancelled.'); }} />}
    {ask === 'move' && <MoveDialog a={a} onClose={() => setAsk(null)} onDone={() => { setAsk(null); onDone('Appointment rescheduled.'); }} />}</span>;
}
const slotErrors = (v: Data): FieldErrors => {
  const e: FieldErrors = {};
  if (!v.room_id) e.room_id = 'Choose a room.';
  if (!v.date) e.date = 'Choose a date.';
  if (!v.time) e.time = 'Choose a start time.';
  return e;
};
function SlotFields({ f, lookups, except }: { f: ReturnType<typeof useForm<Data>>; lookups: Data; except?: number }) {
  const v = f.values;
  const facility = lookups.facilities.find((x: Data) => String(x.id) === String(v.facility_id));
  const day = useLoad(v.facility_id && isRealDate(v.date) ? `/appointments${toQuery({ from: shiftDate(v.date, { days: -1 }), to: v.date, facility: v.facility_id, state: 'booked' })}` : null);
  const busy = (day.data?.rows ?? []).filter((a: Data) => String(a.room_id) === String(v.room_id) && a.id !== except && (a.date === v.date || (a.end_date === v.date && a.end !== '00:00')));
  return <><div className="grid">
    <Field label="Facility" required><Select options={lookups.facilities.map((x: Data) => ({ value: x.id, label: x.name }))} empty="Choose…" value={v.facility_id} onChange={(e) => { f.set('facility_id', e.target.value); f.set('room_id', ''); }} /></Field>
    <Field label="Room" required error={f.errors.room_id}><Select options={lookups.rooms.filter((r: Data) => String(r.facility_id) === String(v.facility_id)).map((r: Data) => ({ value: r.id, label: r.name }))} empty="Choose…" {...f.bind('room_id')} /></Field>
    <Field label="Date" required error={f.errors.date}><input type="date" {...f.bind('date')} /></Field>
    <Field label="Start time" required error={f.errors.time} hint={facility ? `Local time in ${facility.name} (${facility.zone === 'America/Phoenix' ? 'Arizona time' : 'Eastern Time'}).` : undefined}><Select options={TIMES} empty="Choose…" {...f.bind('time')} /></Field>
    <Field label="Duration" required error={f.errors.duration}><Select options={DURATIONS.map((n) => ({ value: n, label: `${n} minutes` }))} {...f.bind('duration')} /></Field>
  </div>
  {/* The line is always there. If it appeared only with the answer, it would push the Save button away under the mouse. */}
  <p className="hint">{!v.room_id || !isRealDate(v.date) ? 'Choose a room and a date to see other bookings in the room.' : day.error ? 'Other bookings in this room could not be loaded.' : day.loading || !day.data ? 'Checking other bookings in this room…' : busy.length ? `Already booked in this room on this date: ${busy.map((a: Data) => `${a.start}–${a.end}${a.date === v.date ? '' : ' (starts the evening before)'}`).join(', ')}.` : 'This room has no other booking on this date.'}</p></>;
}
function MoveDialog({ a, onClose, onDone }: { a: Data; onClose: () => void; onDone: () => void }) {
  const lookups = useLoad('/lookups');
  const f = useForm<Data>({ facility_id: a.facility_id, room_id: a.room_id, date: a.date, time: a.start, duration: a.duration });
  const save = () => f.submit(() => slotErrors(f.values), async () => { await api(`/appointments/${a.id}/reschedule`, 'POST', { ...f.values, version: a.version }); onDone(); });
  return <Dialog title="Reschedule appointment" onClose={onClose} footer={<><Button onClick={onClose}>Keep current time</Button><Button kind="primary" busy={f.busy} onClick={save}>Save new time</Button></>}>
    <p>{a.patient}. Current time: {a.day_label}, {a.start} {a.zone_label}, {a.room}.</p>
    <form ref={f.form} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}><FormProblems errors={f.errors} failure={f.failure} /><Loaded load={lookups} rows={3}>{(l) => <SlotFields f={f} lookups={l} except={a.id} />}</Loaded></form>
  </Dialog>;
}
export function BookPage() {
  const { say } = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const lookups = useLoad('/lookups');
  const f = useForm<Data>({ referral: params.get('referral') ?? '', facility_id: '', room_id: '', date: '', time: '', duration: 60 });
  const { saved, goTo } = useAfterSave();
  const options = useLoad('/bookable-referrals');
  const referral = useLoad(f.values.referral ? `/referrals/${f.values.referral}` : null);
  useEffect(() => {
    const wanted = referral.data?.facility_id;
    if (wanted && String(wanted) !== String(f.values.facility_id)) { f.set('facility_id', wanted); f.set('room_id', ''); }
  }, [referral.data?.ref]);
  const r = referral.data;
  const blocked = r && !['approved', 'scheduled'].includes(r.status);
  const save = () => f.submit(() => ({ ...(f.values.referral ? {} : { referral: 'Choose a referral.' }), ...slotErrors(f.values) }), async () => {
    await api('/appointments', 'POST', f.values); say('Appointment booked.'); goTo(`/referrals/${f.values.referral}`);
  });
  return <Page title="Book appointment">
    <LeaveGuard when={f.dirty && !saved && Boolean(f.values.date || f.values.time)} />
    {blocked && <Notice tone="error">Approval is required before booking. The status of {r.ref} is “{r.status_label}”.</Notice>}
    {referral.error?.status === 404 && <Notice tone="error">Referral {f.values.referral} is not available.</Notice>}
    <form ref={f.form} className="panel" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <FormProblems errors={f.errors} failure={f.failure} />
      <div className="grid"><Field label="Referral" required wide error={f.errors.referral} hint="Approved and scheduled referrals only."><Select options={(options.data?.rows ?? []).map((x: Data) => ({ value: x.ref, label: `${x.patient} · ${x.ref} · ${x.programme}` }))} empty="Choose…" {...f.bind('referral')} /></Field></div>
      {!blocked && <p className="hint">{r ? <>Status <Badge>{r.status_label}</Badge> Insurance <Badge>{r.funding === 'self_pay' ? 'Self-pay' : r.insurance.label}</Badge> Preferred facility: {r.facility}</> : f.values.referral ? 'Loading the referral…' : 'Choose a referral to see its status and insurance.'}</p>}
      <Loaded load={lookups} rows={3}>{(l) => <SlotFields f={f} lookups={l} />}</Loaded>
      <div className="form-foot"><Button kind="primary" type="submit" busy={f.busy} disabled={blocked}>Save appointment</Button><Button onClick={() => navigate(-1)}>Cancel</Button></div>
    </form>
  </Page>;
}
