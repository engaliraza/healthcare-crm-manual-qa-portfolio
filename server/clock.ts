import { DateTime } from 'luxon';
import { get } from './db.ts';
import { ORG_ZONE } from '../shared/domain.ts';

/** Demonstration clock: starts at the seed anchor on every reset and then runs at normal speed. */
export const DEFAULT_ANCHOR = '2026-12-14T14:00:00.000Z';

export function now(): Date {
  const anchor = get(`SELECT value FROM meta WHERE key = 'anchor'`)?.value;
  const started = get(`SELECT value FROM meta WHERE key = 'started'`)?.value;
  return new Date(Date.parse(anchor) + (Date.now() - Number(started)));
}
export const nowIso = () => now().toISOString();
/** Today's date in the given zone; organisation time by default. */
export const today = (zone = ORG_ZONE) => DateTime.fromJSDate(now(), { zone }).toISODate()!;

export const local = (utc: string, zone: string) => DateTime.fromISO(utc, { zone });

/** Converts a facility-local date and time to UTC. Returns null if clocks skip that time; uses the first occurrence if it repeats. */
export function toUtc(date: string, time: string, zone: string): DateTime | null {
  const wanted = `${date}T${time}`;
  const at = DateTime.fromISO(wanted, { zone });
  if (!at.isValid || at.toFormat("yyyy-MM-dd'T'HH:mm") !== wanted) return null;
  const hourEarlier = at.minus({ hours: 1 });
  return hourEarlier.toFormat("yyyy-MM-dd'T'HH:mm") === wanted ? hourEarlier : at;
}
