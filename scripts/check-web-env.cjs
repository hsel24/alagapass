const { loadProjectEnv } = require('@expo/env');
const { Buffer } = require('node:buffer');

function isPublicKey(key) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  // Legacy Supabase anon JWTs are public too. Reject service_role and malformed JWTs.
  try {
    const [header, payload, signature, extra] = key.split('.');
    return Boolean(header && payload && signature && extra === undefined &&
      JSON.parse(Buffer.from(payload, 'base64url').toString()).role === 'anon');
  } catch {
    return false;
  }
}

function checkWebEnv(env) {
  const allowed = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'];
  if (Object.keys(env).some(name => name.startsWith('EXPO_PUBLIC_') && !allowed.includes(name))) {
    throw new Error('Unexpected EXPO_PUBLIC_ variable. Only the two names in .env.example are allowed.');
  }
  const url = env.EXPO_PUBLIC_SUPABASE_URL;
  if (!url || !URL.canParse(url) || !url.startsWith('https://') ||
      new URL(url).origin !== url.replace(/\/$/, '')) {
    throw new Error('Set EXPO_PUBLIC_SUPABASE_URL to the HTTPS project origin.');
  }
  if (!isPublicKey(env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '')) {
    throw new Error('Set EXPO_PUBLIC_SUPABASE_ANON_KEY to a publishable key or legacy anon JWT.');
  }
}

if (require.main === module) {
  loadProjectEnv(process.cwd(), { mode: 'production', silent: true });
  checkWebEnv(process.env);
}

module.exports = { checkWebEnv };
