import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { after, before, mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer, type ViteDevServer } from 'vite';
import { z } from 'zod';
import type { RepositoryModel } from 'mobx-github';

import type { OAuthStore } from '../services/oauth-store.ts';
import type * as OAuth from '../services/oauth.ts';
import type { AuthService } from '../services/auth.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const issuer = 'https://example.test';
const redirectUri = 'http://127.0.0.1:8000/callback';
let vite: ViteDevServer;
let oauth: typeof OAuth;
let store: OAuthStore;
let authService: AuthService;
let mcp: typeof import('../app/api/mcp/route.ts');
let repositories: RepositoryModel;

const clients = new Map<string, NonNullable<Awaited<ReturnType<OAuthStore['getClient']>>>>();
const codes = new Map<string, NonNullable<Awaited<ReturnType<OAuthStore['getCode']>>>>();
const tokens = new Map<string, NonNullable<Awaited<ReturnType<OAuthStore['getAccessToken']>>>>();

before(async () => {
  process.env.DATABASE_URL = 'postgresql://example:example@localhost:5432/example';
  process.env.OAUTH_ISSUER = issuer;
  process.env.GITHUB_TOKEN = '';
  vite = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '@': root } },
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
  });
  oauth = (await vite.ssrLoadModule('/services/oauth.ts')) as typeof OAuth;
  ({ oauthStore: store } = await vite.ssrLoadModule('/services/oauth-store.ts'));
  ({ authService } = await vite.ssrLoadModule('/services/auth.ts'));
  mcp = (await vite.ssrLoadModule('/app/api/mcp/route.ts')) as typeof mcp;
  ({ repositoryStore: repositories } = await vite.ssrLoadModule('/models/Base.ts'));

  mock.method(store, 'addClient', async (value: Parameters<OAuthStore['addClient']>[0]) => {
    assert.ok(value.createdAt instanceof Date);
    clients.set(value.id, { ...value, createdAt: value.createdAt });
  });
  mock.method(store, 'getClient', async (id: string) => clients.get(id));
  mock.method(store, 'addCode', async (value: Parameters<OAuthStore['addCode']>[0]) => {
    assert.ok(value.expiresAt instanceof Date);
    codes.set(value.hash, { ...value, expiresAt: value.expiresAt });
  });
  mock.method(store, 'getCode', async (hash: string) => codes.get(hash));
  mock.method(store, 'deleteCode', async (hash: string) => codes.delete(hash));
  mock.method(store, 'addToken', async (value: Parameters<OAuthStore['addToken']>[0]) => {
    assert.ok(value.accessExpiresAt instanceof Date);
    assert.ok(value.refreshExpiresAt instanceof Date);
    assert.ok(typeof value.refreshHash === 'string');
    tokens.set(value.accessHash, {
      ...value,
      accessExpiresAt: value.accessExpiresAt,
      refreshExpiresAt: value.refreshExpiresAt,
      refreshHash: value.refreshHash,
    });
  });
  mock.method(store, 'getAccessToken', async (hash: string) => tokens.get(hash));
  mock.method(store, 'getRefreshToken', async (hash: string) =>
    [...tokens.values()].find(token => token.refreshHash === hash),
  );
  mock.method(store, 'deleteRefreshToken', async (hash: string) => {
    const token = [...tokens.values()].find(item => item.refreshHash === hash);
    return token ? tokens.delete(token.accessHash) : false;
  });
  mock.method(authService, 'getSession', async () => ({ username: 'alice' }));
});

after(async () => {
  mock.restoreAll();
  await vite?.close();
});

const formRequest = (path: string, values: Record<string, string>, origin = issuer) =>
  new Request(`${issuer}${path}`, {
    method: 'POST',
    headers: {
      origin,
      'content-type': 'application/x-www-form-urlencoded',
      cookie: 'auth_session=test',
    },
    body: new URLSearchParams(values),
  });

test('OAuth registration, PKCE consent, exchange, refresh, and replay rejection', async () => {
  const registered = await oauth.registerClient(
    new Request(`${issuer}/api/oauth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_name: 'Test client', redirect_uris: [redirectUri] }),
    }),
  );
  assert.equal(registered.status, 201);
  const client = z.object({ client_id: z.string() }).parse(await registered.json());
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const values = {
    client_id: client.client_id,
    redirect_uri: redirectUri,
    response_type: 'code',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    scope: 'repositories:read',
    resource: `${issuer}/api/mcp`,
    state: 'test-state',
    allowed: 'true',
  };
  const unauthorizedOrigin = await oauth.authorize(
    formRequest('/api/oauth/authorize', values, 'https://attacker.test'),
  );
  assert.equal(unauthorizedOrigin.status, 403);
  const authorized = await oauth.authorize(formRequest('/api/oauth/authorize', values));
  assert.equal(authorized.status, 302);
  const location = new URL(authorized.headers.get('location')!);
  assert.equal(location.origin + location.pathname, redirectUri);
  assert.equal(location.searchParams.get('state'), 'test-state');
  assert.equal(location.searchParams.get('iss'), issuer);
  const code = location.searchParams.get('code');
  assert.ok(code);
  const tokenRequest = {
    grant_type: 'authorization_code',
    client_id: client.client_id,
    redirect_uri: redirectUri,
    code,
    code_verifier: verifier,
    resource: `${issuer}/api/mcp`,
  };
  process.env.OAUTH_ISSUER = 'https://other.example.test';
  const otherResource = await oauth.exchangeToken(
    formRequest('/api/oauth/token', {
      ...tokenRequest,
      resource: 'https://other.example.test/api/mcp',
    }),
  );
  assert.equal(otherResource.status, 400);
  process.env.OAUTH_ISSUER = issuer;
  const exchanged = await oauth.exchangeToken(formRequest('/api/oauth/token', tokenRequest));
  assert.equal(exchanged.status, 200);
  const issued = z
    .object({ token_type: z.string(), access_token: z.string(), refresh_token: z.string() })
    .parse(await exchanged.json());
  assert.equal(issued.token_type, 'Bearer');
  assert.ok(issued.access_token);
  assert.ok(issued.refresh_token);
  const { OAuthModel } = (await vite.ssrLoadModule(
    '/services/oauth-model.ts',
  )) as typeof import('../services/oauth-model.ts');
  assert.equal(
    await new OAuthModel(store, 'https://other.example.test/api/mcp').getAccessToken(
      issued.access_token,
    ),
    null,
  );
  assert.equal(
    (await oauth.exchangeToken(formRequest('/api/oauth/token', tokenRequest))).status,
    400,
  );

  const refresh = {
    grant_type: 'refresh_token',
    client_id: client.client_id,
    refresh_token: issued.refresh_token,
  };
  const refreshed = await oauth.exchangeToken(formRequest('/api/oauth/token', refresh));
  assert.equal(refreshed.status, 200);
  const renewed = z.object({ refresh_token: z.string() }).parse(await refreshed.json());
  assert.notEqual(renewed.refresh_token, issued.refresh_token);
  assert.equal((await oauth.exchangeToken(formRequest('/api/oauth/token', refresh))).status, 400);

  const denied = await oauth.authorize(
    formRequest('/api/oauth/authorize', { ...values, allowed: 'false' }),
  );
  assert.equal(denied.status, 302);
  assert.equal(new URL(denied.headers.get('location')!).searchParams.get('error'), 'access_denied');

  const newCode = async () => {
    const response = await oauth.authorize(formRequest('/api/oauth/authorize', values));
    assert.equal(response.status, 302);
    const value = new URL(response.headers.get('location')!).searchParams.get('code');
    assert.ok(value);
    return value;
  };
  const badCode = await newCode();
  const invalidVerifier = await oauth.exchangeToken(
    formRequest('/api/oauth/token', {
      ...tokenRequest,
      code: badCode,
      code_verifier: 'x'.repeat(43),
    }),
  );
  assert.equal(invalidVerifier.status, 400);
  assert.equal(
    (await oauth.exchangeToken(formRequest('/api/oauth/token', { ...tokenRequest, code: badCode })))
      .status,
    400,
  );

  const concurrentCode = await newCode();
  const attempts = await Promise.all(
    Array.from({ length: 2 }, () =>
      oauth.exchangeToken(
        formRequest('/api/oauth/token', { ...tokenRequest, code: concurrentCode }),
      ),
    ),
  );
  assert.deepEqual(attempts.map(response => response.status).sort(), [200, 400]);

  const expiredCode = await newCode();
  const codeHash = createHash('sha256').update(expiredCode).digest('hex');
  const storedCode = codes.get(codeHash);
  assert.ok(storedCode);
  storedCode.expiresAt = new Date(0);
  assert.equal(
    (
      await oauth.exchangeToken(
        formRequest('/api/oauth/token', { ...tokenRequest, code: expiredCode }),
      )
    ).status,
    400,
  );
});

test('OAuth refuses unsafe redirects and mismatched resources', async () => {
  const invalid = await oauth.registerClient(
    new Request(`${issuer}/api/oauth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Bad client',
        redirect_uris: ['http://attacker.test/callback'],
      }),
    }),
  );
  assert.equal(invalid.status, 400);
  const response = await oauth.exchangeToken(
    formRequest('/api/oauth/token', { resource: 'https://attacker.test/mcp' }),
  );
  assert.equal(response.status, 400);
  const getSession = mock.method(authService, 'getSession', async () => null);
  try {
    assert.equal((await oauth.authorize(formRequest('/api/oauth/authorize', {}))).status, 401);
  } finally {
    getSession.mock.restore();
  }
});

test('MCP route requires a live OAuth access token before querying repositories', async () => {
  const request = (token?: string, method = 'tools/list', params = {}) =>
    new Request(`${issuer}/api/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2025-03-26',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
  const unauthenticated = await mcp.POST(request());
  assert.equal(unauthenticated.status, 401);
  assert.match(unauthenticated.headers.get('www-authenticate') || '', /oauth-protected-resource/);
  assert.equal(unauthenticated.headers.get('access-control-allow-origin'), '*');
  assert.match(
    unauthenticated.headers.get('access-control-expose-headers') || '',
    /WWW-Authenticate/i,
  );
  const preflight = mcp.OPTIONS();
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get('access-control-allow-headers') || '', /authorization/i);
  assert.equal((await mcp.POST(request('invalid'))).status, 401);

  const getAccessToken = mock.method(store, 'getAccessToken', async () => ({
    accessHash: 'test',
    refreshHash: null,
    clientId: 'client',
    username: 'alice',
    resource: `${issuer}/api/mcp`,
    accessExpiresAt: new Date(Date.now() + 60_000),
    refreshExpiresAt: null,
  }));
  const loadPage = mock.method(repositories, 'loadPage', async () => ({
    pageData: [
      {
        full_name: 'idea2app/example',
        html_url: 'https://github.com/idea2app/example',
        description: null,
        language: 'TypeScript',
        stargazers_count: 7,
      } as Awaited<ReturnType<RepositoryModel['loadPage']>>['pageData'][number],
    ],
    totalCount: 1,
  }));
  try {
    const response = await mcp.POST(request('valid'));
    assert.equal(response.status, 200);
    assert.match(await response.text(), /list_github_repositories/);
    const result = await mcp.POST(
      request('valid', 'tools/call', {
        name: 'list_github_repositories',
        arguments: { page: 1, perPage: 10 },
      }),
    );
    assert.match(await result.text(), /idea2app\/example/);
    assert.equal(loadPage.mock.callCount(), 1);
    const expired = mock.method(store, 'getAccessToken', async () => ({
      accessHash: 'expired',
      refreshHash: null,
      clientId: 'client',
      username: 'alice',
      resource: `${issuer}/api/mcp`,
      accessExpiresAt: new Date(0),
      refreshExpiresAt: null,
    }));
    try {
      assert.equal((await mcp.POST(request('expired'))).status, 401);
    } finally {
      expired.mock.restore();
    }
  } finally {
    getAccessToken.mock.restore();
    loadPage.mock.restore();
  }
});
