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
