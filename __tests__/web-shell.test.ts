import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { runInNewContext } from 'node:vm';

import { isStaticFile } from '../scripts/build-web-shell.cjs';

const origin = 'https://app.example';
const hash = 'a'.repeat(32);
const bundle = '/_expo/static/js/web/entry-' + hash + '.js';

it('only allows the generated root favicon alongside fingerprinted Expo assets', () => {
  expect(isStaticFile('favicon.ico')).toBe(true);
  for (const file of ['favicon.png', 'assets/favicon.ico', 'user.ico', 'favicon.ico?query', 'favicon.ico.map']) {
    expect(isStaticFile(file)).toBe(false);
  }
});

it('limits the build to fingerprinted Expo assets and bundles', () => {
  for (const path of [bundle.slice(1), '_expo/static/css/web-' + hash + '.css',
    'assets/assets/hero.' + hash + '.png', 'assets/node_modules/@fonts/regular.' + hash + '.ttf']) {
    expect(isStaticFile(path)).toBe(true);
  }
  for (const path of ['.env', 'sw.js', 'metadata.json', 'assets/profile.png',
    'api/' + hash + '.js', bundle.slice(1) + '.map', 'storage/v1/object/avatar.' + hash + '.png']) {
    expect(isStaticFile(path)).toBe(false);
  }
});

type WorkerEvent = {
  request?: { method: string; url: string; mode: string; headers: Set<string> };
  respondWith?: (response: Promise<unknown>) => void;
  waitUntil?: (work: Promise<unknown>) => void;
};

function worker() {
  const handlers = new Map<string, (event: WorkerEvent) => void>();
  const match = jest.fn().mockResolvedValue('shell');
  const network = jest.fn().mockResolvedValue('live');
  const remove = jest.fn();
  const claim = jest.fn();
  const addAll = jest.fn();
  const keys = async () => ['alagapass-shell-old', 'alagapass-shell-current', 'other-project'];
  runInNewContext(readFileSync('scripts/shell-worker.js', 'utf8'), {
    VERSION: 'current', FILES: { '/': 'sha256-root', [bundle]: 'sha256-bundle' },
    self: { location: { origin }, clients: { claim }, addEventListener: handlers.set.bind(handlers) },
    URL, fetch: network, caches: { match, keys, delete: remove, open: async () => ({ addAll }) },
    Request: class {
      constructor(readonly url: URL, readonly options: RequestInit) {}
    },
  });

  function dispatch(path: string, mode = 'cors', method = 'GET', headers: string[] = []) {
    const respondWith = jest.fn();
    handlers.get('fetch')!({
      request: { url: new URL(path, origin).href, mode, method, headers: new Set(headers) },
      respondWith,
    });
    return respondWith.mock.calls[0]?.[0] as Promise<unknown> | undefined;
  }
  async function lifecycle(type: string) {
    const waitUntil = jest.fn();
    handlers.get(type)!({ waitUntil });
    await waitUntil.mock.calls[0]?.[0];
  }
  return { dispatch, lifecycle, network, match, remove, claim, addAll };
}

it('installs one credential-free integrity-checked batch and retires only older app caches', async () => {
  const { addAll, lifecycle, remove, claim } = worker();
  await lifecycle('install');
  expect(addAll).toHaveBeenCalledTimes(1);
  expect(addAll.mock.calls[0]?.[0]).toEqual(['/', bundle].map(path => expect.objectContaining({
    url: new URL(path, origin),
    options: expect.objectContaining({ credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      integrity: path === '/' ? 'sha256-root' : 'sha256-bundle' }),
  })));
  await lifecycle('activate');
  expect(remove.mock.calls).toEqual([['alagapass-shell-old']]);
  expect(claim).toHaveBeenCalledTimes(1);
});

it('never intercepts API, storage, cross-origin, authenticated or non-manifest requests', () => {
  const { dispatch, match, network } = worker();
  for (const path of ['/auth/v1/token', '/rest/v1/pets', '/storage/v1/object/test',
    '/api/test', 'https://project.supabase.co' + bundle, '/sw.js', '/.env']) {
    expect(dispatch(path)).toBeUndefined();
    expect(dispatch(path, 'navigate')).toBeUndefined();
  }
  expect(dispatch(bundle + '?token=private')).toBeUndefined();
  expect(dispatch(bundle, 'cors', 'POST')).toBeUndefined();
  for (const header of ['authorization', 'apikey', 'range']) {
    expect(dispatch(bundle, 'cors', 'GET', [header])).toBeUndefined();
  }
  expect(match).not.toHaveBeenCalled();
  expect(network).not.toHaveBeenCalled();
});

it('serves immutable files from this build and uses only the public root as a navigation fallback', async () => {
  const { dispatch, match, network } = worker();
  await expect(dispatch(bundle)).resolves.toBe('shell');
  expect(network).not.toHaveBeenCalled();
  await expect(dispatch('/login?code=test', 'navigate')).resolves.toBe('live');
  network.mockRejectedValue(new Error('Offline'));
  for (const path of ['/', '/login?mode=signup', '/radar', '/pet/test-id', '/pet/new', '/record/new?petId=id']) {
    await expect(dispatch(path, 'navigate')).resolves.toBe('shell');
    expect(match).toHaveBeenLastCalledWith('/', { cacheName: 'alagapass-shell-current' });
  }
  expect(match).toHaveBeenCalledTimes(7);
});
