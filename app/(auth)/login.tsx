import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Button, Choice, Field } from '../../components/ui';
import { useAuth } from '../../lib/auth';

export default function LoginScreen() {
  const { authenticate, notice } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [verify, setVerify] = useState(false);
  const signup = mode === 'signup';

  function switchMode(next: typeof mode) {
    setMode(next);
    setError('');
    setVerify(false);
    setPassword('');
    setVisible(false);
  }

  async function submit() {
    if (busy) return;
    setError('');
    setVerify(false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
      setError('Enter a valid email address and password.');
      return;
    }
    setBusy(true);
    try {
      if (await authenticate(mode, email, password) === 'verify') {
        switchMode('signin');
        setVerify(true);
      }
    } catch (err) {
      setError(err instanceof Error && err.name === 'AuthApiError'
        ? err.message : 'Could not connect. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fafaf9' }}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          <View className="w-full max-w-lg self-center gap-5 px-6 py-10">
            <Brand />
            <View className="mb-2 mt-6 gap-2">
              <Text accessibilityRole="header" className="text-4xl font-bold tracking-tight text-teal-950">
                {signup ? 'Create your account' : 'Welcome back'}
              </Text>
              <Text className="text-base leading-6 text-slate-600">
                {signup ? 'Keep your pets’ profiles together, even offline.' : 'Sign in to see your pets and their passes.'}
              </Text>
            </View>
            <View className="flex-row rounded-2xl bg-stone-200 p-1">
              <Choice label="Sign In" selected={!signup} disabled={busy} onPress={() => switchMode('signin')} />
              <Choice label="Sign Up" selected={signup} disabled={busy} onPress={() => switchMode('signup')} />
            </View>
            <Field label="Email" placeholder="you@example.com" autoComplete="email" autoCapitalize="none"
              autoCorrect={false} keyboardType="email-address" value={email} onChangeText={setEmail} editable={!busy} />
            <Field label="Password" placeholder="Enter your password" secureTextEntry={!visible}
              autoComplete={signup ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect={false}
              value={password} onChangeText={setPassword} editable={!busy} onSubmitEditing={submit}
              trailing={
                <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                  hitSlop={12} onPress={() => setVisible(!visible)}>
                  {visible ? <EyeOff size={21} color="#475569" /> : <Eye size={21} color="#475569" />}
                </Pressable>
              } />
            {verify && <Text accessibilityRole="alert" className="text-teal-800">Check your inbox to confirm your email, then sign in.</Text>}
            {!!(error || notice) && <Text accessibilityRole="alert" className="text-red-700">{error || notice}</Text>}
            <Button label={signup ? 'Create account' : 'Sign in'} busy={busy} onPress={submit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
