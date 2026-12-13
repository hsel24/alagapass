import type { HealthRecord } from '../types/database';

export const presets = {
  vaccine: ['Anti-Rabies', '5-in-1', '6-in-1', '8-in-1', '4-in-1 Feline'],
  deworming: ['Deworming'],
  tick_flea: ['Tick & Flea', 'Bravecto', 'NexGard'],
  incident: ['Bite', 'Scratch', 'Bite and scratch'],
  visit: ['Vet visit', 'Grooming visit'],
  preventive: [] as string[], // Preserve custom entries created before migration 0002.
};

export const categoryNames = {
  vaccine: 'Vaccine', deworming: 'Deworming', tick_flea: 'Tick & Flea', preventive: 'Preventive',
  incident: 'Bite / Scratch', visit: 'Clinic / Grooming',
};

export function isEvent(category: HealthRecord['category']) {
  return category === 'incident' || category === 'visit';
}

export function manilaToday(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
}

export function validDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith('0000')) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function manilaYesterday(now = new Date()) {
  return manilaToday(new Date(now.getTime() - 86400000));
}

// A text-entry shortcut only. Clamp leap day to the last day of February.
export function oneYearFrom(day: string) {
  if (!validDay(day) || day.startsWith('9999')) return null;
  const year = String(Number(day.slice(0, 4)) + 1).padStart(4, '0');
  return year + (day.endsWith('-02-29') ? '-02-28' : day.slice(4));
}

export function dueStatus(next: string | null, today = manilaToday()) {
  if (!next || !validDay(next)) return 'UNKNOWN';
  const days = (Date.parse(next) - Date.parse(today)) / 86400000;
  if (days < 0) return 'OVERDUE';
  return days <= 14 ? 'DUE_SOON' : 'ACTIVE';
}

export function displayDay(day: string) {
  return new Date(day + 'T00:00:00Z').toLocaleDateString('en-PH', {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function displaySync(iso: string) {
  return new Date(iso).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short',
  });
}

export function newestFirst(records: HealthRecord[]) {
  return [...records].sort((a, b) =>
    b.administered_on.localeCompare(a.administered_on) ||
    Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id));
}

export function latestRecords(records: HealthRecord[]) {
  const labels = new Set<string>();
  return newestFirst(records).filter(record => {
    // Each incident and visit has its own follow-up, even if labels repeat.
    if (isEvent(record.category)) return true;
    const key = (record.category === 'vaccine' ? 'v:' : 'p:') + record.label.trim().toLowerCase();
    if (labels.has(key)) return false;
    labels.add(key);
    return true;
  });
}


// Only the latest dose of each vaccine counts. A missing date never implies coverage.
export function priorityVaccine(records: HealthRecord[]) {
  const vaccines = latestRecords(records.filter(row => row.category === 'vaccine'));
  return vaccines.filter(row => row.next_due_on)
    .sort((a, b) => (a.next_due_on ?? '').localeCompare(b.next_due_on ?? ''))[0] ?? vaccines[0];
}
