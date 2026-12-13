import { manilaToday, validDay } from './passport';

export function defaultBreed(species: string) {
  switch (species.toLowerCase()) {
    case 'dog': return 'Aspin';
    case 'cat': return 'Puspin';
    default: return '';
  }
}

export function validBirthDate(value: string, now = new Date()) {
  return !value || (validDay(value) && value <= manilaToday(now));
}
