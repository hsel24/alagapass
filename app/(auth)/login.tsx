import { useNetworkState } from 'expo-network';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PetIllustration } from '../../components/Welcome';
import { Brand, Button, Choice, Eyebrow, Field, Heading, cardShadow, useLayout } from '../../components/ui';
import { linen } from '../../lib/surfaces.json';
import { useAuth } from '../../lib/auth';
import { changePassword, requestEmail } from '../../lib/recovery';

export default function LoginScreen() {
  const { authenticate, notice, callback, dismiss } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { isConnected } = useNetworkState();
  const offline = Platform.OS === 'web' && isConnected === false;
  const { desktop: wide, height } = useLayout();
  const [mode, setMode] = useState<'signin' | 'signup'>(params.mode === 'signup' ? 'signup' : 'signin');
  const reset = callback && typeof callback === 'object' ? callback : null;
  const [repeat, setRepeat] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signup = !callback && mode === 'signup';

  function switchMode(next: typeof mode) {
    setMode(next);
    setError('');
    dismiss();
    setRepeat('');
    setMessage('');
    setPassword('');
    setVisible(false);
  }

  async function send(action: 'reset' | 'resend') {
    if (offline || busy) return;
    setMessage('');
    setError('');
    dismiss();
    if (!validEmail) {
      setError('Enter your email address above to receive a link.');
      return;
    }
    setBusy(true);
    try {
      await requestEmail(action, email.trim());
      setMessage(action === 'reset' ? 'If you have an account, check your inbox for a password reset link.'
        : 'If confirmation is pending, check your inbox for a new link.');
    } catch {
      setError('Could not send a link. Check your connection and try again in a minute.');
    } finally {
      setBusy(false);
    }
  }

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  async function submit() {
    if (busy || offline) return;
    setError('');
    setMessage('');
    if (reset ? !password || password !== repeat : !validEmail || !password) {
      setError(reset ? 'Enter the same new password twice.' : 'Enter a valid email address and password.');
      return;
    }
    setBusy(true);
    try {
      if (reset) {
        await changePassword(reset, password);
        switchMode('signin');
        setMessage('Password updated. Sign in with your new password.');
      } else if (await authenticate(signup ? 'signup' : 'signin', email, password) === 'verify') {
        switchMode('signin');
        setMessage('Check your inbox to confirm your email, then sign in. If the link is missing, choose Resend confirmation.');
      } else {
        dismiss();
      }
    } catch (err) {
      if (err instanceof Error && 'code' in err && err.code === 'email_not_confirmed') {
        setError('Confirm your email before signing in. Choose Resend confirmation for a new link.');
        return;
      }
      setError(err instanceof Error && err.name === 'AuthApiError'
        ? err.message : 'Could not connect. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  const home = (
    <Pressable accessibilityRole="button" accessibilityLabel="Back to home" disabled={busy}
      className="min-h-12 flex-row items-center gap-3 self-start active:opacity-60"
      onPress={() => { dismiss(); router.replace('/'); }}>
      <ArrowLeft color={wide ? '#ccfbf1' : '#115e59'} size={20} /><Brand inverse={wide} />
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: linen }}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <View className="w-full grow lg:flex-row">
            {wide && (
              <View className="ap-editorial w-1/2 items-center bg-teal-950 px-10 py-8">
                <View className="w-full max-w-xl grow gap-5">
                  {home}
                  <View className="ap-reveal grow justify-center gap-6">
                    <View className="gap-3">
                      <Text className="text-xs font-bold uppercase tracking-widest text-teal-200">Pet passport · Philippines</Text>
                      <Heading className="text-4xl leading-tight text-white xl:text-5xl">Pet records for every outing.</Heading>
                    </View>
                    <View className="w-full self-center" style={{ maxWidth: Math.max(280, height * 0.61) }}>
                      <PetIllustration />
                    </View>
                    <View className="flex-row items-center gap-3 rounded-2xl border border-white/20 bg-teal-950/60 p-4">
                      <ShieldCheck size={26} color="#99f6e4" />
                      <Text className="flex-1 text-base leading-6 text-teal-50">
                        Show vaccine dates with Quick-Pass. Your notes, care expenses and emergency contacts stay private.
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            )}
            <View className="ap-sunrise grow justify-center bg-linen px-4 py-7 lg:w-1/2 lg:px-10">
              <View style={cardShadow} className="ap-reveal w-full max-w-lg self-center gap-5 rounded-[32px] border border-white bg-white p-5 md:p-9">
                {!wide && <View className="mb-4">{home}</View>}
                <View className="gap-2">
                  <Eyebrow>{reset ? 'Account recovery' : 'Pet passport'}</Eyebrow>
                  <Heading className="text-3xl text-ink md:text-4xl">
                    {reset ? 'Set a new password' : signup ? 'Create your account' : 'Welcome back'}
                  </Heading>
                  <Text className="text-base leading-6 text-slate-600">
                    {reset ? 'Choose a password you haven’t used before.' : signup ? 'Keep your pets’ profiles together, even offline.' : 'Sign in to see your pets and their passes.'}
                  </Text>
                </View>
                {offline && (
                  <Text accessibilityRole="alert" className="rounded-xl bg-amber-100 p-3 leading-5 text-amber-950">
                    You’re offline. Reconnect to sign in, create an account or reset your password.
                  </Text>
                )}
                {!reset && <>
                  <View className="flex-row rounded-2xl bg-[#e4e8e2] p-1">
                    <Choice label="Sign In" selected={!signup} disabled={busy} onPress={() => switchMode('signin')} />
                    <Choice label="Sign Up" selected={signup} disabled={busy} onPress={() => switchMode('signup')} />
                  </View>
                  <Field variant="underline" label="Email" placeholder="you@example.com" autoComplete="email" autoCapitalize="none"
                    autoCorrect={false} keyboardType="email-address" value={email} onChangeText={setEmail} editable={!busy} />
                </>}
                <Field variant="underline" label={reset ? 'New password' : 'Password'} placeholder="Enter your password" secureTextEntry={!visible}
                  autoComplete={reset || signup ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect={false}
                  value={password} onChangeText={setPassword} editable={!busy} onSubmitEditing={reset ? undefined : submit}
                  trailing={
                    <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                      className="min-h-11 min-w-11 items-center justify-center rounded-full" onPress={() => setVisible(!visible)}>
                      {visible ? <EyeOff size={21} color="#475569" /> : <Eye size={21} color="#475569" />}
                    </Pressable>
                  } />
                {reset && <Field variant="underline" label="Confirm password" autoComplete="new-password" autoCapitalize="none"
                  secureTextEntry={!visible} value={repeat} onChangeText={setRepeat} editable={!busy} onSubmitEditing={submit} />}
                {callback === 'expired' && <Text accessibilityRole="alert" className="text-red-700">This link is invalid or expired. Enter your email, then choose Resend confirmation or Forgot password?</Text>}
                {callback === 'confirmed' && <Text accessibilityRole="alert" className="text-teal-800">Email confirmed. Sign in to continue.</Text>}
                {!!message && <Text accessibilityRole="alert" className="rounded-xl bg-teal-50 p-3 text-teal-900">{message}</Text>}
                {!!(error || notice) && <Text accessibilityRole="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error || notice}</Text>}
                <Button label={reset ? 'Update password' : signup ? 'Create account' : 'Sign in'} busy={busy} disabled={offline} onPress={submit} />
                <View className="flex-row flex-wrap items-center justify-between gap-1">
                  {reset ? (
                    <Pressable accessibilityRole="button" disabled={busy} className="min-h-11 justify-center" onPress={() => switchMode('signin')}>
                      <Text className="font-bold text-teal-800">Cancel reset</Text>
                    </Pressable>
                  ) : (
                    <>
                      {!signup && <Pressable accessibilityRole="button" className="min-h-11 justify-center active:opacity-60"
                        disabled={busy || offline} onPress={() => send('reset')}>
                        <Text className="font-bold text-teal-800">Forgot password?</Text>
                      </Pressable>}
                      <Pressable accessibilityRole="button" className="min-h-11 justify-center active:opacity-60"
                        disabled={busy || offline} onPress={() => send('resend')}>
                        <Text className="font-bold text-teal-800">Resend confirmation</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
