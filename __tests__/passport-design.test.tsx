import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { DateField } from '../components/DateField';
import { layoutForWidth, PassportSkeleton, PetListSkeleton, RadarListSkeleton } from '../components/ui';
import { manilaToday, manilaYesterday, oneYearFrom } from '../lib/passport';

it('changes layout only at the tablet and desktop boundaries', () => {
  expect(layoutForWidth(767)).toEqual({ mobile: true, desktop: false });
  for (const width of [768, 860, 1023]) {
    expect(layoutForWidth(width)).toEqual({ mobile: false, desktop: false });
  }
  expect(layoutForWidth(1024)).toEqual({ mobile: false, desktop: true });
});

it('announces the loading screen without rendering placeholder data', () => {
  render(<><PetListSkeleton /><RadarListSkeleton /><PassportSkeleton /><PassportSkeleton timeline /></>);
  for (const label of ['pets', 'places', 'profile', 'timeline']) {
    expect(screen.getByLabelText('Loading ' + label)).toHaveProp('accessibilityState', { busy: true });
  }
});

it('uses Manila midnight and calendar years for shortcuts', () => {
  const midnight = new Date('2024-12-31T16:00:00Z');
  expect(manilaToday(midnight)).toBe('2025-01-01');
  expect(manilaYesterday(midnight)).toBe('2024-12-31');
  expect(oneYearFrom('2024-02-29')).toBe('2025-02-28');
  expect(oneYearFrom('2023-03-01')).toBe('2024-03-01');
  expect(oneYearFrom('2023-02-29')).toBeNull();
  expect(oneYearFrom('2024-2-29')).toBeNull();
});

function Example({ given, editable = true }: { given?: string; editable?: boolean }) {
  const [value, setValue] = useState('');
  return <DateField label="Date" given={given} editable={editable} value={value} onChangeText={setValue} />;
}

it('only fills an anniversary on request and never changes an existing date on its own', () => {
  const { rerender } = render(<Example given="2024-02-30" />);
  expect(screen.getByLabelText('Date, +1 yr from given')).toBeDisabled();
  rerender(<Example given="2024-02-29" />);
  expect(screen.getByDisplayValue('')).toBeVisible();
  fireEvent.press(screen.getByText('+1 yr from given'));
  expect(screen.getByDisplayValue('2025-02-28')).toBeVisible();
  rerender(<Example given="2024-04-05" />);
  expect(screen.getByDisplayValue('2025-02-28')).toBeVisible();
  fireEvent.press(screen.getByText('Yesterday'));
  expect(screen.getByDisplayValue(manilaYesterday())).toBeVisible();
  fireEvent.press(screen.getByText('Today'));
  expect(screen.getByDisplayValue(manilaToday())).toBeVisible();
  rerender(<Example editable={false} />);
  expect(screen.queryByText('+1 yr from given')).toBeNull();
  expect(screen.getByLabelText('Date, Today')).toBeDisabled();
});
