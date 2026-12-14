import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { OutingGuide } from '../components/FeatureGrid';
import { Preloader } from '../components/Preloader';

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('keeps the launch mark decorative and clears it even if motion preferences stall', () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(new Promise(() => {}));
  render(<Preloader />);
  expect(screen.queryByText('AlagaPass')).toBeNull();
  expect(screen.getByText('AlagaPass', { includeHiddenElements: true })).toBeTruthy();
  act(() => jest.advanceTimersByTime(900));
  expect(screen.toJSON()).toBeNull();
});

it('skips the animation immediately for reduced motion', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  render(<Preloader />);
  await act(async () => {});
  expect(screen.toJSON()).toBeNull();
});

it('lets guests try an outing checklist without saving it', () => {
  render(<OutingGuide />);
  fireEvent.press(screen.getByText('Pack the booklet'));
  expect(screen.getByText(/1 of 3 done/)).toBeVisible();
  screen.unmount();
  render(<OutingGuide />);
  expect(screen.getByText(/0 of 3 done/)).toBeVisible();
});
