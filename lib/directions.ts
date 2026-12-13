import { Linking } from 'react-native';

import { validPoint, type Point } from './radar';

export type MapsApp = 'Waze' | 'Google Maps';

export function directionsUrl(app: MapsApp, destination: Point) {
  if (!validPoint(destination)) throw new Error('Invalid destination');
  const point = encodeURIComponent(`${destination.latitude},${destination.longitude}`);
  return app === 'Waze'
    ? `https://www.waze.com/ul?ll=${point}&navigate=yes`
    : `https://www.google.com/maps/dir/?api=1&destination=${point}&travelmode=driving`;
}

export async function openDirections(app: MapsApp, destination: Point) {
  await Linking.openURL(directionsUrl(app, destination));
}

export async function openDialer(phone: string) {
  const number = phone.replace(/[\s().-]/g, '');
  if (!/^\+?\d{7,15}$/.test(number)) throw new Error('Invalid phone number');
  await Linking.openURL('tel:' + number);
}
