import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Dimensions, Linking } from 'react-native';

import LoginScreen from '../app/(auth)/login';
import TabLayout from '../app/(tabs)/_layout';
import MyPetsScreen from '../app/(tabs)/index';
import RadarScreen from '../app/(tabs)/radar';
import RootLayout from '../app/_layout';
import PetScreen from '../app/pet/new';
import PassportScreen from '../app/pet/[id]';
import RecordScreen from '../app/record/new';
import * as pets from '../lib/api/pets';
import * as records from '../lib/api/records';
import { PetCache } from '../lib/cache';

jest.mock('../global.css', () => ({}));
const mockCamera = jest.fn();
const mockGallery = jest.fn();
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: async () => ({ granted: true }),
  launchCameraAsync: () => mockCamera(),
  launchImageLibraryAsync: () => mockGallery(),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
let mockOnline = false;
jest.mock('expo-network', () => ({ useNetworkState: () => ({ isConnected: mockOnline }) }));
jest.mock('../lib/supabase', () => ({ getSupabase: () => ({ auth: mockAuth }) }));

type Emit = (event: string, session: { user: { id: string } } | null) => void;
let emit: Emit;
const mockAuth = {
  onAuthStateChange: (callback: Emit) => {
    emit = callback;
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  },
  startAutoRefresh: jest.fn(),
  stopAutoRefresh: jest.fn(),
  signUp: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
  signInWithPassword: jest.fn().mockResolvedValue({ data: { session: {} }, error: null }),
};

const routes = {
  _layout: RootLayout,
  '(auth)/login': LoginScreen,
  '(tabs)/_layout': TabLayout,
  '(tabs)/index': MyPetsScreen,
  '(tabs)/radar': RadarScreen,
  'pet/new': PetScreen,
  'pet/[id]': PassportScreen,
  'record/new': RecordScreen,
};

it('protects the editor, handles confirmation and clears private data on account changes', async () => {
  const cache = new PetCache('owner-a');
  await cache.write({ savedAt: new Date().toISOString(), pets: [{
    name: 'Luna', id: 'a', owner_id: 'owner-a', species: 'Dog', breed: 'Aspin',
    created_at: new Date().toISOString(), avatar_path: null, birth_date: null,
  }] });
  renderRouter(routes, { initialUrl: '/pet/new' });
  expect(screen.queryByText('Luna')).toBeNull();
  await act(async () => emit('INITIAL_SESSION', null));
  fireEvent.press(await screen.findByText('Sign Up'));
  fireEvent.changeText(screen.getByLabelText('Email'), ' owner@example.com ');
  fireEvent.changeText(screen.getByLabelText('Password'), 'test-password');
  fireEvent.press(screen.getByText('Create account'));
  expect(await screen.findByText(/Check your inbox/)).toBeVisible();
  expect(mockAuth.signUp).toHaveBeenCalledWith(expect.objectContaining({
    options: { emailRedirectTo: 'alagapass://login' },
  }));
  fireEvent.changeText(screen.getByLabelText('Password'), 'test-password');
  fireEvent.press(screen.getByText('Sign in'));
  await waitFor(() => expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
    email: 'owner@example.com', password: 'test-password',
  }));
  await act(async () => emit('SIGNED_IN', { user: { id: 'owner-a' } }));
  expect(await screen.findByText('Luna')).toBeVisible();
  expect(screen.getByText(/Offline/)).toBeVisible();
  expect(screen.getByLabelText('Add pet')).toBeDisabled();
  expect(screen.getByText('1 pet')).toBeVisible();
  expect(screen.getByLabelText('Retry refresh')).toBeEnabled();
  expect(screen.queryByLabelText('Edit Luna')).toBeNull();
  fireEvent.press(screen.getByText('Show Pass'));
  expect(screen.getByText(/Owner-entered profile/)).toBeVisible();
  fireEvent.press(screen.getByLabelText('Close pass'));
  await act(async () => emit('SIGNED_IN', { user: { id: 'owner-b' } }));
  expect(screen.queryByText('Luna')).toBeNull();
  expect(await cache.read()).toBeNull();
  await act(async () => emit('SIGNED_OUT', null));
  expect(await screen.findByText('Welcome back')).toBeVisible();
});

it('opens a restored account and saves a cat with the local breed default', async () => {
  mockOnline = true;
  jest.spyOn(pets, 'fetchPets').mockResolvedValue([]);
  const create = jest.spyOn(pets, 'createPet').mockImplementation(async (owner_id, input) => ({
    ...input, owner_id, id: 'pet-c', created_at: new Date().toISOString(),
  }));
  renderRouter(routes);
  await act(async () => emit('INITIAL_SESSION', { user: { id: 'owner-c' } }));
  expect(await screen.findByText('0 pets')).toBeVisible();
  expect(screen.getByText('Meet your pet’s new passport')).toBeVisible();
  expect(screen.getByLabelText('Explore nearby spots')).toBeEnabled();
  fireEvent.press(await screen.findByLabelText('Add pet'));
  expect(await screen.findByDisplayValue('Aspin')).toBeVisible();
  fireEvent.press(screen.getByText('Cat'));
  expect(screen.getByDisplayValue('Puspin')).toBeVisible();
  fireEvent.changeText(screen.getByLabelText('Pet name'), 'Ming');
  fireEvent.press(screen.getByLabelText('Save pet'));
  expect(await screen.findByText('Ming')).toBeVisible();
  expect(create).toHaveBeenCalledWith('owner-c', {
    name: 'Ming', species: 'Cat', breed: 'Puspin', avatar_path: null, birth_date: null,
  });
  fireEvent.press(screen.getByLabelText('Edit Ming'));
  expect(await screen.findByDisplayValue('Ming')).toBeVisible();
});

it('logs a record from the passport and shows the latest dose in Quick-Pass', async () => {
  mockOnline = true;
  jest.spyOn(pets, 'fetchPets').mockResolvedValue([{
    name: 'Ming', id: 'pet-d', owner_id: 'owner-d', species: 'Cat', breed: 'Puspin',
    created_at: new Date().toISOString(), avatar_path: null, birth_date: null,
  }]);
  jest.spyOn(records, 'fetchRecords').mockResolvedValue([]);
  const insert = jest.spyOn(records, 'createRecord').mockImplementation(async (pet_id, values) => ({
    ...values, id: 'record', pet_id, created_at: new Date().toISOString(),
  }));
  mockCamera.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///sticker.jpg' }] });
  mockGallery.mockResolvedValueOnce({ canceled: true });
  renderRouter(routes);
  await act(async () => emit('INITIAL_SESSION', { user: { id: 'owner-d' } }));
  fireEvent.press(await screen.findByText('Passport'));
  fireEvent.press(await screen.findByLabelText('Log Record'));
  fireEvent.press(await screen.findByLabelText('Use 4-in-1 Feline'));
  fireEvent.press(screen.getByLabelText('Camera'));
  fireEvent.press(await screen.findByText('Remove sticker'));
  await act(async () => fireEvent.press(screen.getByLabelText('Gallery')));
  expect(mockGallery).toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('Administered'), '2026-01-02');
  fireEvent.changeText(screen.getByLabelText('Next due (optional)'), '2026-01-01');
  fireEvent.press(screen.getByLabelText('Save record'));
  expect(await screen.findByText(/Next due must/)).toBeVisible();
  expect(insert).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('Next due (optional)'), '2099-01-02');
  fireEvent.press(screen.getByLabelText('Save record'));
  expect(await screen.findByText('ACTIVE')).toBeVisible();
  expect(insert).toHaveBeenCalledWith('pet-d', expect.objectContaining({
    category: 'vaccine', label: '4-in-1 Feline', next_due_on: '2099-01-02',
  }));
  fireEvent.press(screen.getByLabelText('Show Guard / Groomer Pass'));
  expect(await screen.findByText('Quick-Pass')).toBeVisible();
});


it('welcomes a guest at root and takes Get Started directly to signup', async () => {
  renderRouter(routes, { initialUrl: '/' });
  await act(async () => emit('INITIAL_SESSION', null));
  expect(screen.getByText('Instant Quick-Pass')).toBeVisible();
  expect(screen.getByText('Bites, scratches & clinic visits')).toBeVisible();
  expect(screen.getByText('Lost-pet emergency card')).toBeVisible();
  expect(screen.getByText(/original physical booklet/)).toBeVisible();
  expect(screen.getByText('Luna’s Quick-Pass')).toBeVisible();
  fireEvent.press(screen.getByLabelText('Offline vaccine passport'));
  expect(screen.getByText('5-in-1 sticker')).toBeVisible();
  fireEvent.press(screen.getByLabelText('Vet & spot radar'));
  expect(screen.getByText('Around Mandaluyong')).toBeVisible();
  expect(screen.queryByText('5-in-1 sticker')).toBeNull();
  fireEvent.press(screen.getByText('What works offline?'));
  expect(screen.getByText(/Sync your pets/)).toBeVisible();
  fireEvent.press(screen.getByText('What works offline?'));
  expect(screen.queryByText(/Sync your pets/)).toBeNull();
  expect(screen.getByText('Offline vaccine passport')).toBeVisible();
  expect(screen.getByText('Vet & spot radar')).toBeVisible();
  expect(screen.queryByLabelText('Add pet')).toBeNull();
  fireEvent.press(screen.getByText('Get Started'));
  expect(await screen.findByText('Create your account')).toBeVisible();
  fireEvent.press(screen.getByText('Sign In'));
  fireEvent.changeText(screen.getByLabelText('Password'), 'example-password');
  fireEvent.press(screen.getByLabelText('Show password'));
  expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
  fireEvent.press(screen.getByLabelText('Hide password'));
  expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
  fireEvent.press(screen.getByText('Forgot password?'));
  expect(await screen.findByText(/Enter your email address above/)).toBeVisible();
});

it('validates and logs a private scratch with a follow-up and no sticker', async () => {
  mockOnline = true;
  jest.spyOn(pets, 'fetchPets').mockResolvedValue([{
    name: 'Milo', id: 'pet-e', owner_id: 'owner-e', species: 'Dog', breed: 'Aspin',
    created_at: new Date().toISOString(), avatar_path: null, birth_date: null,
  }]);
  jest.spyOn(records, 'fetchRecords').mockResolvedValue([]);
  const insert = jest.spyOn(records, 'createRecord').mockClear().mockImplementation(async (pet_id, values) => ({
    ...values, id: 'scratch', pet_id, created_at: new Date().toISOString(),
  }));
  renderRouter(routes);
  await act(async () => emit('INITIAL_SESSION', { user: { id: 'owner-e' } }));
  fireEvent.press(await screen.findByText('Passport'));
  fireEvent.press(await screen.findByLabelText('Log Record'));
  fireEvent.press(await screen.findByText('Clinic / Grooming'));
  fireEvent.press(screen.getByLabelText('Use Grooming visit'));
  expect(screen.getByLabelText('Groomer (optional)')).toBeVisible();
  fireEvent.press(screen.getByText('Bite / Scratch'));
  fireEvent.press(screen.getByLabelText('Use Scratch'));
  expect(screen.queryByLabelText('Camera')).toBeNull();
  const save = () => fireEvent.press(screen.getByLabelText('Save record'));
  fireEvent.changeText(screen.getByLabelText('Incident date'), '2025-02-03');
  save();
  expect(screen.getByText(/Add details/)).toBeVisible();
  fireEvent.changeText(screen.getByLabelText('Incident details'), ' At the park ');
  fireEvent.changeText(screen.getByLabelText('Clinic (optional)'), 'Clinic A');
  fireEvent.changeText(screen.getByLabelText('Vet (optional)'), 'Dr A');
  fireEvent.changeText(screen.getByLabelText('Follow-up date (optional)'), '2025-02-01');
  save();
  expect(screen.getByText(/Follow-up must/)).toBeVisible();
  expect(insert).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('Follow-up date (optional)'), '2099-02-10');
  save();
  expect(await screen.findByText('At the park')).toBeVisible();
  expect(screen.getByText(/Scratch follow-up/)).toBeVisible();
  expect(screen.queryByText('ACTIVE')).toBeNull();
  expect(insert).toHaveBeenCalledWith('pet-e', expect.objectContaining({
    label: 'Scratch', category: 'incident', administered_on: '2025-02-03', next_due_on: '2099-02-10',
    clinic: 'Clinic A', vet: 'Dr A', notes: 'At the park', sticker_key: null, sticker_path: null,
  }));
});

it('keeps a single signed-in header through tablet and desktop resizes', async () => {
  mockOnline = true;
  jest.spyOn(pets, 'fetchPets').mockResolvedValue([]);
  const original = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
  const resize = (width: number) => act(() => {
    Dimensions.set({ window: { ...original.window, width }, screen: { ...original.screen, width } });
  });
  try {
    resize(767);
    renderRouter(routes, { initialUrl: '/' });
    await act(async () => emit('INITIAL_SESSION', { user: { id: 'owner-layout' } }));
    expect(await screen.findByLabelText('Sign out')).toBeVisible();
    expect(screen.queryByLabelText('Main navigation')).toBeNull();
    for (const width of [768, 1023, 1024]) {
      resize(width);
      expect(screen.getByLabelText('Main navigation')).toBeVisible();
      expect(screen.getAllByLabelText('Sign out')).toHaveLength(1);
      expect(!!screen.queryByText('Sign out')).toBe(width >= 1024);
    }
  } finally {
    act(() => Dimensions.set(original));
  }
});

it('takes a confirmation callback from home through sign-in to the account', async () => {
  mockOnline = true;
  jest.spyOn(pets, 'fetchPets').mockResolvedValue([]);
  const initial = jest.spyOn(Linking, 'getInitialURL').mockResolvedValue('alagapass://login?type=signup&access_token=test');
  try {
    renderRouter(routes, { initialUrl: '/' });
    await act(async () => emit('INITIAL_SESSION', null));
    expect(await screen.findByText(/Email confirmed/)).toBeVisible();
    fireEvent.changeText(screen.getByLabelText('Email'), 'owner@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), 'example-password');
    await act(async () => fireEvent.press(screen.getByText('Sign in')));
    await act(async () => emit('SIGNED_IN', { user: { id: 'confirmed' } }));
    expect(await screen.findByText('0 pets')).toBeVisible();
  } finally {
    initial.mockRestore();
  }
});
