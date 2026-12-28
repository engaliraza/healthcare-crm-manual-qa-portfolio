import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { get, run, type Row } from './db.ts';
import { nowIso } from './clock.ts';
import { faulty } from './faults.ts';
import { can, type FieldErrors, type Permission, type Role } from '../shared/domain.ts';

export class ApiError extends Error {
  status: number; code: string; extra: Record<string, unknown>;
  constructor(status: number, code: string, message: string, extra: Record<string, unknown> = {}) {
    super(message); this.status = status; this.code = code; this.extra = extra;
  }
}
export const forbidden = () => new ApiError(403, 'forbidden', 'You do not have access to this action.');
export const notAvailable = () => new ApiError(404, 'not_available', 'This record is not available.');
export const invalid = (fields: FieldErrors) => new ApiError(422, 'invalid', 'Check the marked fields.', { fields });
export const refuse = (message: string, code = 'refused', extra = {}) => new ApiError(409, code, message, extra);
export const assertValid = (fields: FieldErrors) => { if (Object.keys(fields).length) throw invalid(fields); };

export type User = { id: number; username: string; name: string; role: Role };
declare global { namespace Express { interface Request { user: User } } }

const IDLE_MS = Number(process.env.SESSION_IDLE_SECONDS ?? 1800) * 1000;
const LOCK_MS = Number(process.env.LOCKOUT_SECONDS ?? 300) * 1000;
const cookieName = () => `wrenfield_${process.env.PORT ?? 4310}`;
const sha = (v: string) => createHash('sha256').update(v).digest('hex');

export function hashPassword(password: string, salt: string) {
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}
function passwordMatches(password: string, stored: string) {
  const expected = Buffer.from(stored.split(':')[1], 'hex');
  return timingSafeEqual(expected, scryptSync(password, stored.split(':')[0], 32));
}

export function login(username: string, password: string, res: Response): User {
  const user = get('SELECT * FROM users WHERE username = ?', username.trim().toLowerCase());
  const fail = () => new ApiError(401, 'login_failed', 'The username or password is not correct.');
  if (!user) throw fail();
  if (user.locked_until > Date.now()) throw new ApiError(423, 'locked', 'Too many failed attempts. Try again in a few minutes.');
  if (!passwordMatches(password, user.password)) {
    const failed = user.failed + 1;
    run('UPDATE users SET failed = ?, locked_until = ? WHERE id = ?', failed >= 5 ? 0 : failed, failed >= 5 ? Date.now() + LOCK_MS : 0, user.id);
    audit(null, 'Login failed', 'User', user.username);
    if (failed >= 5) throw new ApiError(423, 'locked', 'Too many failed attempts. Try again in a few minutes.');
    throw fail();
  }
  if (!user.active) throw fail();
  run('UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?', user.id);
  const token = randomBytes(32).toString('hex');
  run('INSERT INTO sessions (token, user_id, role_at_login, last_seen) VALUES (?, ?, ?, ?)', sha(token), user.id, user.role, Date.now());
  res.cookie(cookieName(), token, { httpOnly: true, sameSite: 'strict', path: '/' });
  const result = pick(user);
  audit(result, 'Login', 'User', user.username);
  return result;
}
const pick = (u: Row): User => ({ id: u.id, username: u.username, name: u.name, role: u.role });

function readToken(req: Request) {
  const match = (req.headers.cookie ?? '').split('; ').find((c) => c.startsWith(`${cookieName()}=`));
  return match ? sha(match.slice(cookieName().length + 1)) : null;
}
export function logout(req: Request, res: Response) {
  run('DELETE FROM sessions WHERE token = ?', readToken(req));
  res.clearCookie(cookieName(), { path: '/' });
}

/** Loads the user for every request, so role changes and deactivation apply at once. */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  const row = token ? get('SELECT s.last_seen, s.role_at_login, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?', token) : undefined;
  if (!row || !row.active || Date.now() - row.last_seen > IDLE_MS) {
    if (row) run('DELETE FROM sessions WHERE token = ?', token);
    throw new ApiError(401, 'session_ended', 'Your session has ended. Log in again to continue.');
  }
  run('UPDATE sessions SET last_seen = ? WHERE token = ?', Date.now(), token);
  req.user = pick(row);
  if (faulty('CF-08')) req.user.role = row.role_at_login;
  next();
}
export const need = (permission: Permission) => (req: Request, _res: Response, next: NextFunction) => {
  if (!can(req.user.role, permission)) throw forbidden();
  next();
};

export type Change = { field: string; before: unknown; after: unknown };
export function audit(user: User | null, action: string, entity: string, ref: string, o: { patientId?: number; referralId?: number; changes?: Change[]; reason?: string } = {}) {
  run('INSERT INTO audit (at, user_id, username, action, entity, ref, patient_id, referral_id, changes, reason) VALUES (?,?,?,?,?,?,?,?,?,?)',
    nowIso(), user?.id ?? null, user?.username ?? ref, action, entity, ref, o.patientId ?? null, o.referralId ?? null, JSON.stringify(o.changes ?? []), o.reason ?? '');
}
export function diff(before: Row, after: Row, fields: string[]): Change[] {
  return fields.filter((f) => String(before[f] ?? '') !== String(after[f] ?? '')).map((f) => ({ field: f, before: before[f] ?? '', after: after[f] ?? '' }));
}

/** Text that a spreadsheet could run as a formula is prefixed with an apostrophe. */
export function csv(columns: { key: string; label: string }[], rows: Row[]) {
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return '\uFEFF' + [columns.map((c) => cell(c.label)), ...rows.map((r) => columns.map((c) => cell(r[c.key])))].map((r) => r.join(',')).join('\r\n') + '\r\n';
}
export function sendCsv(res: Response, name: string, body: string) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(body);
}
