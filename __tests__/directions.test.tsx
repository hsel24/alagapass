import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { Linking } from 'react-native';

import { PlaceCard } from '../components/PlaceCard';
import { directionsUrl, openDialer } from '../lib/directions';
import type { NearbyPetPlace } from '../types/database';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

const place: NearbyPetPlace = {
  id: 'vet', name: 'Example Vet', address: 'Test Street', kind: 'vet',
  emergency_service: '24/7', phone: '+63 (2) 8888-7777', latitude: 14.57, longitude: 121.01,
  distance_m: 1345, accepts_gcash: true, verified_at: null, spot_type: null,
  emergency_fee_php: 1450, consultation_fee_php: 0, fee_note: null, pet_rules: null,
};

afterEach(() => { jest.restoreAllMocks(); });

it('hands off only an encoded destination and supports calling on tap', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  render(<PlaceCard place={place} />);
  expect(screen.getByText('GCash')).toBeVisible();
  expect(screen.getByText('24/7 Emergency')).toBeVisible();
  expect(screen.getByText('1.3 km')).toBeVisible();
  expect(screen.getByText('Consultation ₱0')).toBeVisible();
  expect(screen.getByText('Emergency ₱1,450')).toBeVisible();
  expect(open).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Waze'));
  fireEvent.press(screen.getByLabelText('Google Maps'));
  fireEvent.press(screen.getByLabelText('Call Example Vet'));
  expect(open.mock.calls).toEqual([
    ['https://www.waze.com/ul?ll=14.57%2C121.01&navigate=yes'],
    ['https://www.google.com/maps/dir/?api=1&destination=14.57%2C121.01&travelmode=driving'],
    ['tel:+63288887777'],
  ]);
  await expect(openDialer('tel:*123#')).rejects.toThrow();
  expect(() => directionsUrl('Waze', { latitude: NaN, longitude: 121 })).toThrow();
});

it('shows venue rules and keeps a copyable address when handoff fails', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('unavailable'));
  jest.mocked(Clipboard.setStringAsync).mockResolvedValue(true);
  render(<PlaceCard place={{ ...place, kind: 'pet_friendly', spot_type: 'cafe',
    accepts_gcash: null, emergency_service: 'none', pet_rules: 'Carrier required', phone: null }} />);
  expect(screen.getByText('Carrier required')).toBeVisible();
  expect(screen.queryByText(/GCash|24\/7 Emergency|₱/)).toBeNull();
  fireEvent.press(screen.getByText('Waze'));
  expect(await screen.findByText(/Could not open Waze/)).toBeVisible();
  fireEvent.press(screen.getByLabelText('Copy address'));
  await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalledWith(place.address));
  expect(await screen.findByText('Address copied.')).toBeVisible();
});

it('labels after-hours care separately and leaves the phone visible if the dialer fails', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('unavailable'));
  render(<PlaceCard place={{ ...place, emergency_service: 'after_hours' }} />);
  expect(screen.queryByText('24/7 Emergency')).toBeNull();
  expect(screen.getByText(/After-hours emergencies/)).toBeVisible();
  fireEvent.press(screen.getByText('Call first'));
  expect(await screen.findByText(/Dialer unavailable/)).toBeVisible();
  expect(screen.getByText(place.phone!)).toBeVisible();
});

it('distinguishes unknown payment, an explicit no, and dated verification', () => {
  const { rerender } = render(<PlaceCard place={{ ...place, accepts_gcash: null,
    emergency_service: 'on_call', distance_m: 28, consultation_fee_php: null, emergency_fee_php: null }} />);
  expect(screen.getByText('Payment unconfirmed')).toBeVisible();
  expect(screen.getByText(/Unverified listing/)).toBeVisible();
  expect(screen.getByText(/Call ahead/)).toBeVisible();
  expect(screen.getByText('Fees unavailable')).toBeVisible();
  expect(screen.getByText('<0.1 km')).toBeVisible();
  expect(screen.getByText(/On-call emergencies/)).toBeVisible();
  rerender(<PlaceCard place={{ ...place, accepts_gcash: false, verified_at: '2026-01-01T00:00:00Z' }} />);
  expect(screen.getByText('No GCash')).toBeVisible();
  expect(screen.getByText(/Last verified/)).toBeVisible();
  expect(screen.queryByText(/Unverified listing/)).toBeNull();
});
