export function defaultBreed(species: string) {
  switch (species.toLowerCase()) {
    case 'dog': return 'Aspin';
    case 'cat': return 'Puspin';
    default: return '';
  }
}

export function validBirthDate(value: string, now = new Date()) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  // Midnight in Manila is 16:00 UTC on the previous calendar day.
  return date.getTime() <= now.getTime() + 8 * 60 * 60 * 1000;
}
