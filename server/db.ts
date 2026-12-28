import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const file = resolve(process.env.DEMO_DB ?? 'data/wrenfield.db');
mkdirSync(dirname(file), { recursive: true });
export const db = new DatabaseSync(file);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

export const TABLES = ['meta', 'users', 'sessions', 'facilities', 'rooms', 'providers', 'patients', 'referrals', 'documents', 'notes', 'appointments', 'policies', 'consents', 'saved_reports', 'audit'];

db.exec(`
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, password TEXT NOT NULL, failed INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), role_at_login TEXT NOT NULL, last_seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS facilities (id INTEGER PRIMARY KEY, name TEXT NOT NULL, zone TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY, facility_id INTEGER NOT NULL REFERENCES facilities(id), name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS providers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('external','internal','clinician')), active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS patients (id INTEGER PRIMARY KEY, mrn TEXT UNIQUE NOT NULL, first_name TEXT NOT NULL, last_name TEXT NOT NULL, dob TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', emergency_contact TEXT NOT NULL DEFAULT '', restricted INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, created_by INTEGER NOT NULL REFERENCES users(id), updated_at TEXT NOT NULL, updated_by INTEGER NOT NULL REFERENCES users(id));
CREATE TABLE IF NOT EXISTS referrals (id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, patient_id INTEGER NOT NULL REFERENCES patients(id), source_type TEXT NOT NULL, provider_id INTEGER NOT NULL REFERENCES providers(id), clinician_id INTEGER REFERENCES providers(id), programme TEXT NOT NULL, facility_id INTEGER NOT NULL REFERENCES facilities(id), priority TEXT NOT NULL, funding TEXT NOT NULL, received_date TEXT NOT NULL, reason TEXT NOT NULL, status TEXT NOT NULL, status_reason TEXT NOT NULL DEFAULT '', decided_by INTEGER REFERENCES users(id), decided_at TEXT, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, created_by INTEGER NOT NULL REFERENCES users(id), updated_at TEXT NOT NULL, updated_by INTEGER NOT NULL REFERENCES users(id));
CREATE TABLE IF NOT EXISTS documents (id INTEGER PRIMARY KEY, referral_id INTEGER NOT NULL REFERENCES referrals(id), type TEXT NOT NULL, title TEXT NOT NULL, received_date TEXT NOT NULL, created_by INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, referral_id INTEGER NOT NULL REFERENCES referrals(id), body TEXT NOT NULL, created_by INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS appointments (id INTEGER PRIMARY KEY, referral_id INTEGER NOT NULL REFERENCES referrals(id), room_id INTEGER NOT NULL REFERENCES rooms(id), start_utc TEXT NOT NULL, end_utc TEXT NOT NULL, duration INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'booked' CHECK (state IN ('booked','cancelled')), cancel_reason TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 1, created_by INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS policies (id INTEGER PRIMARY KEY, patient_id INTEGER NOT NULL REFERENCES patients(id), payer TEXT NOT NULL, member_id TEXT NOT NULL, holder TEXT NOT NULL, group_no TEXT NOT NULL DEFAULT '', start_date TEXT NOT NULL, end_date TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending', status_at TEXT, status_by INTEGER REFERENCES users(id), version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, created_by INTEGER NOT NULL REFERENCES users(id));
CREATE TABLE IF NOT EXISTS consents (id INTEGER PRIMARY KEY, patient_id INTEGER NOT NULL REFERENCES patients(id), scope TEXT NOT NULL, granted_on TEXT NOT NULL, expires_on TEXT NOT NULL, method TEXT NOT NULL, withdrawn_at TEXT, withdrawn_reason TEXT NOT NULL DEFAULT '', created_by INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saved_reports (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), name TEXT NOT NULL, type TEXT NOT NULL, filters TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT NOT NULL, user_id INTEGER, username TEXT NOT NULL, action TEXT NOT NULL, entity TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', patient_id INTEGER, referral_id INTEGER, changes TEXT NOT NULL DEFAULT '[]', reason TEXT NOT NULL DEFAULT '');
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT, 'audit entries cannot be changed'); END;
`);

export type Row = Record<string, any>;
type Param = string | number | null;
export const all = (sql: string, ...p: Param[]) => db.prepare(sql).all(...p) as Row[];
export const get = (sql: string, ...p: Param[]) => db.prepare(sql).get(...p) as Row | undefined;
export const run = (sql: string, ...p: Param[]) => db.prepare(sql).run(...p);

/** Runs fn in one write transaction. IMMEDIATE takes the write lock first, so checks and writes cannot interleave. */
export function tx<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
