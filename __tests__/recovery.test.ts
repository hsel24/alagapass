import { Platform } from 'react-native';
import { changePassword, parseCallback, requestEmail } from '../lib/recovery';

const mockReset = jest.fn().mockResolvedValue({ error: null });
const mockResend = jest.fn().mockResolvedValue({ error: null });
const mockSession = jest.fn().mockResolvedValue({ error: null });
const mockUpdate = jest.fn().mockResolvedValue({ error: null });
jest.mock('../lib/supabase', () => ({
  getSupabase: () => ({ auth: { resetPasswordForEmail: mockReset, resend: mockResend } }),
  createRecoveryClient: () => ({ auth: { setSession: mockSession, updateUser: mockUpdate } }),
}));

it('routes email links back to the installed app', async () => {
  const email = 'test@example.com';
  await requestEmail('reset', email);
  await requestEmail('resend', email);
  expect(mockReset).toHaveBeenCalledWith(email, { redirectTo: 'alagapass://login' });
  expect(mockResend).toHaveBeenCalledWith({ type: 'signup', email, options: { emailRedirectTo: 'alagapass://login' } });
});

it('accepts only intended callback routes and distinguishes signup from recovery', () => {
  const hash = '#access_token=one&refresh_token=two&type=recovery';
  const tokens = { access_token: 'one', refresh_token: 'two' };
  expect(parseCallback('alagapass://login' + hash)).toEqual(tokens);
  expect(parseCallback('https://example.com/login' + hash, 'https://example.com')).toEqual(tokens);
  expect(parseCallback('https://example.com/login' + hash, 'https://other.example.com')).toBeNull();
  expect(parseCallback('alagapass://login#type=recovery')).toBe('expired');
  expect(parseCallback('alagapass://login#access_token=test&type=signup')).toBe('confirmed');
});

it('updates only after the isolated recovery client accepts the session', async () => {
  const tokens = { access_token: 'one', refresh_token: 'two' };
  mockSession.mockResolvedValueOnce({ error: new Error('expired') });
  await expect(changePassword(tokens, 'example')).rejects.toThrow('expired');
  expect(mockUpdate).not.toHaveBeenCalled();
  await changePassword(tokens, 'example');
  expect(mockSession).toHaveBeenCalledWith(tokens);
  expect(mockUpdate).toHaveBeenCalledWith({ password: 'example' });
});

it('uses the current web origin including its port for both email actions', async () => {
  const origin = 'https://preview.example.com:8443';
  const location = Object.getOwnPropertyDescriptor(window, 'location');
  const platform = jest.replaceProperty(Platform, 'OS', 'web');
  try {
    Object.defineProperty(window, 'location', { configurable: true, value: { origin } });
    const email = 'test@example.com';
    await requestEmail('reset', email);
    await requestEmail('resend', email);
    expect(mockReset).toHaveBeenLastCalledWith(email, { redirectTo: origin + '/login' });
    expect(mockResend).toHaveBeenLastCalledWith({
      type: 'signup', email, options: { emailRedirectTo: origin + '/login' },
    });
  } finally {
    platform.restore();
    if (location) Object.defineProperty(window, 'location', location);
    else Reflect.deleteProperty(window, 'location');
  }
});

it.each(['/', '/login'])('handles web email callbacks at %s', path => {
  const origin = 'https://app.example.com';
  const parse = (suffix: string) => parseCallback(origin + path + suffix, origin);
  expect(parse('?mode=signup')).toBeNull();
  expect(parse('#type=signup&access_token=a')).toBe('confirmed');
  expect(parse('?type=recovery&access_token=a&refresh_token=b')).toEqual({ access_token: 'a', refresh_token: 'b' });
  expect(parse('?type=recovery#access_token=a&refresh_token=b')).toEqual({ access_token: 'a', refresh_token: 'b' });
  expect(parse('?error_code=otp_expired#type=signup&access_token=a')).toBe('expired');
  expect(parse('#error_description=invalid')).toBe('expired');
  expect(parse('?type=signup')).toBe('expired');
  expect(parse('?type=signup#type=recovery&access_token=a')).toBe('expired');
  expect(parseCallback(origin + '/radar?type=signup&access_token=a', origin)).toBeNull();
});
