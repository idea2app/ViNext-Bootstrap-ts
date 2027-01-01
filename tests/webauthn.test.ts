import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SignJWT } from 'jose';
import { isoCBOR } from '@simplewebauthn/server/helpers';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import { createServer, type ViteDevServer } from 'vite';

import type { POST as WebAuthnPost } from '../app/api/webauthn/[action]/route.ts';
import type { authService as AuthService } from '../services/auth.ts';
import type { webAuthnService as WebAuthnService } from '../services/WebAuthn.ts';
import type { database as Database } from '../database/index.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const secret = randomBytes(32).toString('base64');
const origin = 'https://example.test';
let server: ViteDevServer;
let POST: typeof WebAuthnPost;
let authService: typeof AuthService;
let webAuthnService: typeof WebAuthnService;
let database: typeof Database;
let challenges: typeof import('../database/schema.ts').webAuthnChallenges;
let attempts: typeof import('../database/schema.ts').authAttempts;
let credentials: typeof import('../database/schema.ts').webAuthnCredentials;

before(async () => {
  process.env.DATABASE_URL = '******localhost:5432/example';
  process.env.JWT_SECRET = secret;
  process.env.WEBAUTHN_ORIGIN = origin;
  server = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '@': root } },
    server: { middlewareMode: true, watch: null, hmr: false },
    appType: 'custom',
  });
  ({ POST } = await server.ssrLoadModule('/app/api/webauthn/[action]/route.ts'));
  ({ authService } = await server.ssrLoadModule('/services/auth.ts'));
  ({ webAuthnService } = await server.ssrLoadModule('/services/WebAuthn.ts'));
  ({ database } = await server.ssrLoadModule('/database/index.ts'));
  ({
    webAuthnChallenges: challenges,
    authAttempts: attempts,
    webAuthnCredentials: credentials,
  } = await server.ssrLoadModule('/database/schema.ts'));
});

after(() => server?.close());

const call = (action: string, body?: unknown, cookie?: string, requestOrigin = origin) =>
  POST(
    new Request(`${origin}/api/webauthn/${action}`, {
      method: 'POST',
      headers: {
        origin: requestOrigin,
        'content-type': 'application/json',
        ...(cookie ? { cookie } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
    { params: Promise.resolve({ action }) },
  );

const session = async () => {
  const token = await new SignJWT({ username: 'alice' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('user-1')
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(new TextEncoder().encode(secret));
  return `auth_session=${token}`;
};

test('requires a trusted origin and authenticated credential management', async () => {
  assert.equal(
    (await call('authenticationOptions', undefined, undefined, 'https://evil.test')).status,
    403,
  );
  assert.equal((await call('registrationOptions')).status, 403);
  assert.equal((await call('list')).status, 403);
  assert.equal((await call('delete', { id: 'key' })).status, 403);
  assert.equal((await call('registration', {})).status, 403);
});

test('binds management operations to the authenticated user', async t => {
  const cookie = await session();
  const list = t.mock.method(webAuthnService, 'list', async () => []);
  const remove = t.mock.method(webAuthnService, 'delete', async () => {});
  const response = await call('list', undefined, cookie);
  assert.deepEqual(await response.json(), { credentials: [] });
  assert.deepEqual(list.mock.calls[0].arguments, ['user-1']);
  assert.equal((await call('delete', { id: 'credential-1' }, cookie)).status, 200);
  assert.deepEqual(remove.mock.calls[0].arguments, ['user-1', 'credential-1']);
});

test('credential deletion scopes its database query to the owner', async t => {
  const dialect = new PgDialect();
  let parameters: unknown[] = [];
  t.mock.method(database, 'delete', ((table: unknown) => {
    assert.equal(table, credentials);
    return {
      where: async (where: SQL) => {
        parameters = dialect.sqlToQuery(where).params;
      },
    };
  }) as unknown as typeof database.delete);
  await webAuthnService.delete('user-1', 'credential-1');
  assert.deepEqual(parameters, ['user-1', 'credential-1']);
});

test('options set a short-lived HttpOnly challenge cookie', async t => {
  const options = { challenge: 'challenge', rpId: 'example.test' };
  t.mock.method(webAuthnService, 'authenticationOptions', async () => ({
    options: options as Awaited<
      ReturnType<typeof webAuthnService.authenticationOptions>
    >['options'],
    id: 'opaque-challenge-id',
  }));
  const response = await call('authenticationOptions');
  assert.deepEqual(await response.json(), { options });
  assert.match(
    response.headers.get('set-cookie') || '',
    /webauthn_challenge=opaque-challenge-id;.*HttpOnly; SameSite=Strict; Max-Age=300; Secure/,
  );
});

test('authentication forwards the challenge cookie and sets the session cookie', async t => {
  const signIn = t.mock.method(webAuthnService, 'signIn', async () => 'signed-session');
  const credential = {
    id: 'credential-1',
    rawId: 'credential-1',
    type: 'public-key',
    clientExtensionResults: {},
    response: { clientDataJSON: 'data', authenticatorData: 'data', signature: 'data' },
  };
  const response = await call('authentication', credential, 'webauthn_challenge=challenge-id');
  assert.equal(response.status, 200);
  assert.deepEqual(signIn.mock.calls[0].arguments, [origin, 'challenge-id', credential]);
  assert.match(response.headers.get('set-cookie') || '', /auth_session=signed-session;.*HttpOnly/);
  assert.match(response.headers.get('set-cookie') || '', /webauthn_challenge=;.*Max-Age=0/);
  assert.equal((await call('authentication', credential)).status, 400);
});

test('registration consumes a challenge once and rejects the wrong account', async t => {
  type Challenge = {
    id: string;
    challenge: string;
    purpose: string;
    origin: string;
    userId?: string;
    expiresAt: Date;
  };
  let stored: Challenge | undefined;
  t.mock.method(webAuthnService, 'list', async () => []);
  t.mock.method(database, 'insert', ((table: unknown) => {
    if (table === attempts)
      return {
        values: () => ({
          onConflictDoUpdate: () => ({ returning: async () => [{ count: 1 }] }),
        }),
      };
    assert.equal(table, challenges);
    return {
      values: async (value: Challenge) => {
        stored = value;
      },
    };
  }) as unknown as typeof database.insert);
  t.mock.method(database, 'delete', ((table: unknown) => {
    assert.equal(table, challenges);
    return {
      where: () => ({
        then: (resolve: () => void) => resolve(),
        returning: async () => {
          const value = stored;
          stored = undefined;
          return value ? [value] : [];
        },
      }),
    };
  }) as unknown as typeof database.delete);

  const identity = { id: 'user-1', username: 'alice' };
  const { id } = await webAuthnService.registrationOptions(identity, origin);
  assert.equal(stored?.id, id);
  assert.equal(stored?.userId, identity.id);
  const response = {
    id: 'credential-1',
    rawId: 'credential-1',
    type: 'public-key' as const,
    clientExtensionResults: {},
    response: { clientDataJSON: 'bad', attestationObject: 'bad' },
  };
  await assert.rejects(
    webAuthnService.signUp({ id: 'user-2', username: 'bob' }, origin, id, response),
  );
  assert.equal(stored, undefined);
  await assert.rejects(webAuthnService.signUp(identity, origin, id, response));
});

test('simulated authenticator registers, signs in and cannot replay a challenge', async t => {
  type Challenge = typeof challenges.$inferInsert;
  type Credential = typeof credentials.$inferSelect;
  const dialect = new PgDialect();
  let challenge: Challenge | undefined;
  let credential: Credential | undefined;
  t.mock.method(webAuthnService, 'list', async () => []);
  t.mock.method(database, 'insert', ((table: unknown) => ({
    values: (value: Challenge | Credential) => {
      if (table === attempts)
        return { onConflictDoUpdate: () => ({ returning: async () => [{ count: 1 }] }) };
      if (table === challenges) challenge = value as Challenge;
      else if (table === credentials)
        credential = { ...value, createdAt: new Date() } as Credential;
      else assert.fail('Unexpected insert');
      return Promise.resolve();
    },
  })) as unknown as typeof database.insert);
  t.mock.method(database, 'delete', ((table: unknown) => {
    assert.equal(table, challenges);
    return {
      where: (where: SQL) => {
        const { params } = dialect.sqlToQuery(where);
        return {
          then: (resolve: () => void) => resolve(),
          returning: async () => {
            if (
              !challenge ||
              !params.includes(challenge.id) ||
              !params.includes(challenge.purpose) ||
              !params.includes(challenge.origin) ||
              challenge.expiresAt <= new Date()
            )
              return [];
            const result = challenge;
            challenge = undefined;
            return [result];
          },
        };
      },
    };
  }) as unknown as typeof database.delete);
  t.mock.method(database, 'select', (() => ({
    from: () => ({
      innerJoin: () => ({
        where: async () =>
          credential ? [{ credential, user: { id: 'user-1', username: 'alice' } }] : [],
      }),
    }),
  })) as unknown as typeof database.select);
  t.mock.method(database, 'update', (() => ({
    set: (value: { counter: number; backedUp: boolean }) => ({
      where: (where: SQL) => ({
        returning: async () => {
          const { params } = dialect.sqlToQuery(where);
          if (
            !credential ||
            !params.includes(credential.id) ||
            !params.includes(credential.counter)
          )
            return [];
          credential = { ...credential, ...value };
          return [{ id: credential.id }];
        },
      }),
    }),
  })) as unknown as typeof database.update);

  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = publicKey.export({ format: 'jwk' });
  assert.ok(jwk.x && jwk.y);
  const cose = isoCBOR.encode(
    new Map<number, number | Uint8Array>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x, 'base64url')],
      [-3, Buffer.from(jwk.y, 'base64url')],
    ]),
  );
  const credentialId = randomBytes(32);
  const rpHash = createHash('sha256').update('example.test').digest();
  const identity = { id: 'user-1', username: 'alice' };
  const registration = await webAuthnService.registrationOptions(identity, origin);
  const registrationClient = Buffer.from(
    JSON.stringify({
      type: 'webauthn.create',
      challenge: registration.options.challenge,
      origin,
    }),
  );
  const authenticatorData = Buffer.concat([
    rpHash,
    Buffer.from([0x45]),
    Buffer.alloc(4),
    Buffer.alloc(16),
    Buffer.from([0, credentialId.length]),
    credentialId,
    cose,
  ]);
  const attestationObject = isoCBOR.encode(
    new Map<string, string | Map<string, never> | Uint8Array>([
      ['fmt', 'none'],
      ['attStmt', new Map<string, never>()],
      ['authData', authenticatorData],
    ]),
  );
  const registrationResponse = {
    id: credentialId.toString('base64url'),
    rawId: credentialId.toString('base64url'),
    type: 'public-key' as const,
    clientExtensionResults: {},
    response: {
      clientDataJSON: registrationClient.toString('base64url'),
      attestationObject: Buffer.from(attestationObject).toString('base64url'),
    },
  };
  await assert.rejects(
    webAuthnService.signUp(identity, 'https://other.test', registration.id, registrationResponse),
  );
  await assert.rejects(webAuthnService.signUp(identity, origin, 'wrong-id', registrationResponse));
  assert.ok(challenge);
  const expiresAt = challenge.expiresAt;
  challenge.expiresAt = new Date(0);
  await assert.rejects(
    webAuthnService.signUp(identity, origin, registration.id, registrationResponse),
  );
  challenge.expiresAt = expiresAt;
  await webAuthnService.signUp(identity, origin, registration.id, registrationResponse);
  assert.equal(credential?.userId, identity.id);
  const authentication = await webAuthnService.authenticationOptions(origin);
  const authenticationClient = Buffer.from(
    JSON.stringify({
      type: 'webauthn.get',
      challenge: authentication.options.challenge,
      origin,
    }),
  );
  const assertionData = Buffer.concat([rpHash, Buffer.from([0x05]), Buffer.from([0, 0, 0, 1])]);
  const signature = sign(
    'sha256',
    Buffer.concat([assertionData, createHash('sha256').update(authenticationClient).digest()]),
    privateKey,
  );
  const assertion = {
    id: credentialId.toString('base64url'),
    rawId: credentialId.toString('base64url'),
    type: 'public-key' as const,
    clientExtensionResults: {},
    response: {
      clientDataJSON: authenticationClient.toString('base64url'),
      authenticatorData: assertionData.toString('base64url'),
      signature: signature.toString('base64url'),
    },
  };
  const token = await webAuthnService.signIn(origin, authentication.id, assertion);
  assert.deepEqual(await authService.getSession(token), { username: 'alice' });
  assert.equal(credential?.counter, 1);
  await assert.rejects(webAuthnService.signIn(origin, authentication.id, assertion));
});
