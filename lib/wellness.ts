import type { HealthRecord, WellnessEntry, WellnessInput } from '../types/database';
import { dueStatus, displayDay, isEvent, latestRecords, manilaToday, validDay } from './passport';

export function careSummary(records: HealthRecord[], today = manilaToday()) {
  const latest = latestRecords(records).filter(row => !isEvent(row.category) || row.next_due_on);
  const dated = latest.flatMap(row => {
    const date = row.next_due_on;
    if (!date || !validDay(date)) return [];
    const label = isEvent(row.category) ? `${row.label} follow-up (${displayDay(row.administered_on)})` : row.label;
    return [{ id: row.id, label, date, status: dueStatus(date, today) }];
  }).sort((a, b) => a.date.localeCompare(b.date));
  return {
    dated,
    overdue: dated.filter(item => item.status === 'OVERDUE').length,
    soon: dated.filter(item => item.status === 'DUE_SOON').length,
    undated: latest.length - dated.length,
  };
}

// Convert decimal strings directly into the integer units stored by Postgres.
export function parseUnits(value: string, kind: WellnessInput['kind']) {
  const raw = value.trim();
  const digits = kind === 'weight' ? 3 : 2;
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw)) return null;
  const [whole, fraction = ''] = raw.replaceAll(',', '').split('.');
  if (!whole || fraction.length > digits) return null;
  const units = Number(whole + fraction.padEnd(digits, '0'));
  return units > 0 && units <= 2147483647 ? units : null;
}

export function newestEntries(entries: WellnessEntry[]) {
  return [...entries].sort((a, b) => b.logged_on.localeCompare(a.logged_on) ||
    b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
}

export function wellnessSummary(entries: WellnessEntry[], today = manilaToday()) {
  const sorted = newestEntries(entries);
  const weights = sorted.filter(row => row.kind === 'weight');
  const expenses = sorted.filter(row => row.kind === 'expense');
  const [latest, previous] = weights;
  const month = today.slice(0, 7);
  let monthly = 0;
  let total = 0;
  for (const row of expenses) {
    total += row.amount_centavos;
    if (row.logged_on.slice(0, 7) === month) monthly += row.amount_centavos;
  }
  const change = latest && previous ? latest.weight_g - previous.weight_g : null;
  return { weights, expenses, latest, change, monthly, total };
}

const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const kilograms = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 3 });

export const displayPHP = (centavos: number) => pesos.format(centavos / 100);
export const displayKg = (grams: number) => kilograms.format(grams / 1000) + ' kg';
