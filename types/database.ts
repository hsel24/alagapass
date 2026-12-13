// Public schema through migration 0006. Dates and UUIDs travel as strings.
export interface Pet {
  id: string;
  owner_id: string;
  name: string;
  species: string;
  breed: string | null;
  birth_date: string | null;
  avatar_path: string | null;
  created_at: string;
}

export interface HealthRecord {
  id: string;
  pet_id: string;
  category: 'vaccine' | 'deworming' | 'tick_flea' | 'preventive' | 'incident' | 'visit';
  label: string;
  administered_on: string;
  next_due_on: string | null;
  clinic: string | null;
  vet: string | null;
  sticker_path: string | null;
  sticker_key: string | null;
  notes: string | null;
  created_at: string;
}

export const expenseCategories = ['Vaccine/Vet', 'Meds/Preventives', 'Food', 'Grooming', 'Other'] as const;
export type ExpenseCategory = typeof expenseCategories[number];

export type WellnessInput = { logged_on: string } & (
  | { kind: 'weight'; weight_g: number; amount_centavos: null; category: null; note: null }
  | { kind: 'expense'; weight_g: null; amount_centavos: number; category: ExpenseCategory; note: string | null }
);

export type WellnessEntry = WellnessInput & { id: string; pet_id: string; created_at: string };

export interface EmergencyDetails {
  contact_phone: string;
  tag_id: string;
  markings: string;
  medical_notes: string;
}

export interface Checklist {
  custom_items: string[];
  checked_items: string[];
}

export interface PetOuting extends Checklist, EmergencyDetails {
  pet_id: string;
  revision: number;
}

export interface PetPlace {
  id: string;
  name: string;
  kind: 'vet' | 'pet_friendly';
  address: string;
  phone: string | null;
  emergency_service: '24/7' | 'after_hours' | 'on_call' | 'none';
  accepts_gcash: boolean | null;
  consultation_fee_php: number | null;
  emergency_fee_php: number | null;
  fee_note: string | null;
  spot_type: 'mall' | 'cafe' | 'other' | null;
  pet_rules: string | null;
  location: {
    type: 'Point';
    coordinates: [longitude: number, latitude: number];
  };
  verified_at: string | null;
}

export interface NearbyPetPlacesArgs {
  p_latitude: number;
  p_longitude: number;
  p_radius_m?: number;
  p_kind?: PetPlace['kind'] | null;
  p_emergency_only?: boolean;
}

export interface NearbyPetPlace extends Omit<PetPlace, 'location'> {
  latitude: number;
  longitude: number;
  distance_m: number;
}

// Supabase expects record-shaped types. Only columns without defaults or
// nullability are required on insert.
type Fields<T> = { [K in keyof T]: T[K] };
type Table<T, RequiredKeys extends keyof T, Relationships = []> = {
  Row: Fields<T>;
  Insert: Pick<T, RequiredKeys> & Partial<Omit<T, RequiredKeys>>;
  Update: Partial<T>;
  Relationships: Relationships;
};

export interface Database {
  public: {
    Tables: {
      pets: Table<Pet, 'name' | 'species'>;
      health_records: Table<
        HealthRecord,
        'pet_id' | 'category' | 'label' | 'administered_on',
        [{
          foreignKeyName: 'health_records_pet_id_fkey';
          columns: ['pet_id'];
          isOneToOne: false;
          referencedRelation: 'pets';
          referencedColumns: ['id'];
        }]
      >;
      pet_wellness: {
        Row: WellnessEntry;
        Insert: WellnessInput & { pet_id: string };
        Update: never;
        Relationships: [{
          foreignKeyName: 'pet_wellness_pet_id_fkey';
          columns: ['pet_id'];
          isOneToOne: false;
          referencedRelation: 'pets';
          referencedColumns: ['id'];
        }];
      };
      pet_outings: Table<PetOuting, 'pet_id', [{
        foreignKeyName: 'pet_outings_pet_id_fkey';
        columns: ['pet_id'];
        isOneToOne: true;
        referencedRelation: 'pets';
        referencedColumns: ['id'];
      }]>;
      pet_places: Table<PetPlace, 'name' | 'kind' | 'address' | 'location'>;
    };
    Views: Record<never, never>;
    Functions: {
      nearby_pet_places: {
        Args: Fields<NearbyPetPlacesArgs>;
        Returns: Fields<NearbyPetPlace>[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}
