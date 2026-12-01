export type Purpose = 'Personal Work' | 'Office Work' | 'Going Home';

/** Leaving for the day: complete at check-out, never checked in. */
export const GOING_HOME: Purpose = 'Going Home';

export interface Visit {
  id: string;
  name: string;
  purpose: Purpose;
  description: string;
  out_time: string;
  out_photo: string;
  in_time: string | null;
  in_photo: string | null;
}

const BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export const photoUrl = (path: string) => `${BASE}${path}`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = body?.detail;
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${res.status})`);
  }
  return res.json();
}

export interface VisitFilters {
  name: string;
  /** Local calendar day as YYYY-MM-DD from <input type="date">, or '' for all days. */
  date: string;
}

/** Start of a local YYYY-MM-DD day, moved `addDays` days on, as an ISO timestamp. */
function dayStart(date: string, addDays = 0) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d + addDays).toISOString();
}

export function listVisits({ name, date }: VisitFilters) {
  const params = new URLSearchParams();
  if (name.trim()) params.set('name', name.trim());
  if (date) {
    // Send the local day's boundaries so "today" means today in the user's timezone.
    params.set('start', dayStart(date));
    params.set('end', dayStart(date, 1));
  }
  const qs = params.toString();
  return request<Visit[]>(`/api/visits${qs ? `?${qs}` : ''}`);
}

/**
 * Download link for a CSV sheet (no photos) of entries checked out from `from` to `to`, both
 * local YYYY-MM-DD days and both included. Either may be '' for no limit on that side.
 */
export function exportUrl(from: string, to: string) {
  const params = new URLSearchParams();
  if (from) params.set('start', dayStart(from));
  if (to) params.set('end', dayStart(to, 1));
  params.set('tz_offset', String(-new Date().getTimezoneOffset()));
  return `${BASE}/api/visits/export?${params}`;
}

export function checkOut(name: string, purpose: Purpose, description: string, photo: Blob) {
  const form = new FormData();
  form.append('name', name);
  form.append('purpose', purpose);
  form.append('description', description);
  form.append('photo', photo, 'photo.jpg');
  return request<Visit>('/api/visits/check-out', { method: 'POST', body: form });
}

export function checkIn(id: string, photo: Blob | null) {
  const form = new FormData();
  if (photo) form.append('photo', photo, 'photo.jpg');
  return request<Visit>(`/api/visits/${id}/check-in`, { method: 'POST', body: form });
}
