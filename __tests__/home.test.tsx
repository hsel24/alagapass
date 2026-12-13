import { render, screen } from '@testing-library/react-native';

import HomeScreen from '../app/index';

it('renders the AlagaPass heading without a Supabase connection', () => {
  render(<HomeScreen />);
  expect(screen.getByRole('header', { name: 'AlagaPass' })).toBeVisible();
});
