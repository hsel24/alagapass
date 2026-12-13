import type { Checklist, EmergencyDetails, Pet, PetOuting } from '../types/database';

export const presets = [
  'Updated Anti-Rabies', 'Leash/Harness or Carrier', 'Pet Diapers',
  'Water & Bowl', 'Emergency Vet Contact',
];

export function emptyOuting(petId: string): PetOuting {
  return {
    pet_id: petId, revision: 0, checked_items: [], custom_items: [],
    contact_phone: '', tag_id: '', markings: '', medical_notes: '',
  };
}

const oneLine = (s: string) => s.trim().replace(/\s+/g, ' ');
const key = (s: string) => oneLine(s).toLowerCase();

export type ListAction =
  | { type: 'add' | 'toggle' | 'remove'; label: string }
  | { type: 'reset' };

export function changeList(list: Checklist, action: ListAction): Checklist {
  const { checked_items: checked, custom_items: custom } = list;
  if (action.type === 'reset') return { custom_items: custom, checked_items: [] };
  const label = oneLine(action.label);
  const items = [...presets, ...custom];
  if (action.type === 'add') {
    if (!label || label.length > 80) throw new Error('Use 1 to 80 characters for an item.');
    if (custom.length >= 30) throw new Error('Remove an item before adding more. You can keep 30 custom items.');
    if (items.some(item => key(item) === key(label))) throw new Error('That item is already on the checklist.');
    return { custom_items: [...custom, label], checked_items: checked };
  }
  const without = checked.filter(item => item !== label);
  if (action.type === 'remove') {
    if (!custom.includes(label)) throw new Error('Only custom items can be removed.');
    return { custom_items: custom.filter(item => item !== label), checked_items: without };
  }
  if (!items.includes(label)) throw new Error('Unknown item.');
  return { custom_items: custom, checked_items: checked.includes(label) ? without : [...checked, label] };
}

export function cleanDetails(input: EmergencyDetails): EmergencyDetails {
  const contact_phone = oneLine(input.contact_phone);
  if (contact_phone && !/^\+?\d{7,15}$/.test(contact_phone.replace(/[ ().-]/g, ''))) {
    throw new Error('Enter a phone number with 7 to 15 digits, or leave it blank.');
  }
  return { contact_phone, tag_id: oneLine(input.tag_id), markings: oneLine(input.markings),
    medical_notes: oneLine(input.medical_notes) };
}

export function emergencySummary(pet: Pick<Pet, 'name' | 'species' | 'breed'>, details: EmergencyDetails) {
  const identity = [pet.name, pet.species, pet.breed ?? ''].map(oneLine).filter(Boolean).join(' · ');
  const fields = [
    ['Emergency contact', details.contact_phone],
    ['Microchip / tag ID', details.tag_id],
    ['Distinctive markings', details.markings],
    ['Medical / allergy notes', details.medical_notes],
  ] as const;
  return ['Lost pet / emergency', identity, ...fields.flatMap(([label, value]) =>
    oneLine(value) ? [label + ': ' + oneLine(value)] : [])].join('\n');
}

export function isOuting(value: unknown, petId: string): value is PetOuting {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  const text = (s: unknown, max: number) => typeof s === 'string' && s.length <= max;
  if (r.pet_id !== petId || typeof r.revision !== 'number' || !Number.isInteger(r.revision) || r.revision < 0 ||
    !text(r.contact_phone, 32) || !text(r.tag_id, 80) || !text(r.markings, 300) || !text(r.medical_notes, 500) ||
    !Array.isArray(r.custom_items) || r.custom_items.length > 30 ||
    !r.custom_items.every(item => typeof item === 'string' && item.length > 0 && item.length <= 80 && oneLine(item) === item) ||
    !Array.isArray(r.checked_items) || r.checked_items.length > 35) return false;
  const all = [...presets, ...r.custom_items];
  return new Set(all.map(key)).size === all.length && new Set(r.checked_items).size === r.checked_items.length &&
    r.checked_items.every(item => all.includes(item));
}
