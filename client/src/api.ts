import { useCallback, useEffect, useRef, useState } from 'react';
import type { FieldErrors } from '../../shared/domain.ts';

export type Data = Record<string, any>;
export class ApiFailure extends Error {
  status: number; code: string; fields: FieldErrors; body: Data;
  constructor(status: number, body: Data) {
    super(body.message ?? 'Something went wrong.');
    this.status = status; this.code = body.code ?? ''; this.fields = body.fields ?? {}; this.body = body;
  }
}
const signal = (name: string) => window.dispatchEvent(new Event(name));

export async function api<T = Data>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: { 'Content-Type': 'application/json', 'X-Wrenfield': '1' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiFailure(0, { code: 'offline', message: 'The server cannot be reached. Nothing was saved. Check the connection and try again.' });
  }
  const data = await res.json().catch(() => ({ message: 'The server sent an answer that could not be read.' }));
  if (res.ok) return data;
  if (res.status === 401 && data.code === 'session_ended') signal('session-ended');
  if (res.status === 403) signal('access-changed');
  throw new ApiFailure(res.status, data);
}

/** Downloads a CSV file. A session that has ended leads to the login dialog, as everywhere else. */
export async function download(path: string) {
  const res = await fetch(path).catch(() => { throw new ApiFailure(0, { message: 'The server cannot be reached. No file was exported.' }); });
  if (!res.ok) { const body = await res.json().catch(() => ({})); if (res.status === 401) signal('session-ended'); throw new ApiFailure(res.status, body); }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await res.blob());
  link.download = /filename="(.+?)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'export.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Loads data for a screen and exposes loading, error and reload. */
export function useLoad<T = Data>(path: string | null, options: { keepAfterLogin?: boolean } = {}) {
  const [state, setState] = useState<{ data?: T; error?: ApiFailure; loading: boolean }>({ loading: Boolean(path) });
  const latest = useRef(0);
  const reload = useCallback(async () => {
    if (!path) return setState({ loading: false });
    const ticket = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    try {
      const data = await api<T>(path);
      if (ticket === latest.current) setState({ data, loading: false });
    } catch (error) {
      if (ticket === latest.current) setState((s) => ({ data: (error as ApiFailure).status === 401 ? s.data : undefined, error: error as ApiFailure, loading: false }));
    }
  }, [path]);
  useEffect(() => { void reload(); }, [reload]);
  const keep = options.keepAfterLogin && Boolean(state.data);
  useEffect(() => {
    if (keep) return;
    window.addEventListener('session-restored', reload);
    return () => window.removeEventListener('session-restored', reload);
  }, [reload, keep]);
  return { ...state, reload };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Formats a calendar date without any time zone conversion. */
export const showDate = (iso?: string | null) => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const stamp = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** Formats a timestamp in Eastern Time, whatever the browser time zone is. */
export const showStamp = (iso?: string | null) => (iso ? `${stamp.format(new Date(iso))} ET` : '');
export const toQuery = (o: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};
