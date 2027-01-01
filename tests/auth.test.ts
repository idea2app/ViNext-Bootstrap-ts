import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SignJWT } from 'jose';
import { createServer, type ViteDevServer } from 'vite';

import type { POST as AuthPost } from '../app/api/auth/[action]/route.ts';
import type { AuthService } from '../services/auth.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const secret = randomBytes(32).toString('base64');
const key = new TextEncoder().encode(secret);
let server: ViteDevServer;
let authService: AuthService;
let POST: typeof AuthPost;

before(async () => {
  process.env.DATABASE_URL = 'postgresql://example:example@localhost:5432/example';
  process.env.JWT_SECRET = secret;
  server = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '@': root } },
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
  });
  ({ authService } = await server.ssrLoadModule('/services/auth.ts'));
  ({ POST } = await server.ssrLoadModule('/app/api/auth/[action]/route.ts'));
});

after(() => server?.close());

const token = (signingKey = key) =>
  new SignJWT({ username: 'alice' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('user-1')
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(signingKey);

test('JWT sessions reject invalid, forged, expired and incomplete tokens', async () => {
  assert.equal(await authService.getSession(), null);
  assert.deepEqual(await authService.getSession(await token()), { username: 'alice' });
  assert.equal(await authService.getSession('invalid'), null);
  assert.equal(await authService.getSession(await token(randomBytes(32))), null);

  const expired = await new SignJWT({ username: 'alice' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('user-1')
    .setIssuedAt()
    .setExpirationTime('0s')
    .sign(key);
  assert.equal(await authService.getSession(expired), null);

  const incomplete = await new SignJWT({ username: 'alice' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('user-1')
    .setIssuedAt()
    .sign(key);
  assert.equal(await authService.getSession(incomplete), null);
});

test('missing JWT secret fails explicitly', async () => {
  const valid = await token();
  delete process.env.JWT_SECRET;
  await assert.rejects(authService.getSession(valid), /JWT_SECRET/);
  process.env.JWT_SECRET = secret;
});

test('sign out clears the HttpOnly cookie without a database query', async () => {
  const response = await POST(
    new Request('https://example.test/api/auth/signOut', {
      method: 'POST',
      headers: { origin: 'https://example.test' },
    }),
    { params: Promise.resolve({ action: 'signOut' }) },
  );
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.ok(cookie);
  assert.match(cookie, /auth_session=;.*HttpOnly.*Max-Age=0.*Secure/);
});

test('invalid input remains rejected by the server', async () => {
  const response = await POST(
    new Request('https://example.test/api/auth/signUp', {
      method: 'POST',
      headers: { origin: 'https://example.test', 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'x', password: 'short' }),
    }),
    { params: Promise.resolve({ action: 'signUp' }) },
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'auth_invalid_input' });
});
