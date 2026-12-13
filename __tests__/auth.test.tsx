import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import LoginScreen from '../app/(auth)/login';
import TabLayout from '../app/(tabs)/_layout';
import MyPetsScreen from '../app/(tabs)/index';
import RadarScreen from '../app/(tabs)/radar';
import RootLayout from '../app/_layout';
import PetScreen from '../app/pet/new';
import * as pets from '../lib/api/pets';
import { PetCache } from '../lib/cache';

jest.mock('../global.css', () => ({}));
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
  fireEvent.changeText(screen.getByLabelText('Password'), 'test-password');
  fireEvent.press(screen.getByText('Sign in'));
  await waitFor(() => expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
    email: 'owner@example.com', password: 'test-password',
  }));
  await act(async () => emit('SIGNED_IN', { user: { id: 'owner-a' } }));
  expect(await screen.findByText('Luna')).toBeVisible();
  expect(screen.getByText(/Offline/)).toBeVisible();
  expect(screen.getByLabelText('Add pet')).toBeDisabled();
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
