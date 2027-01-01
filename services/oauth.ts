import OAuth2Server from '@node-oauth/oauth2-server';
import { z } from 'zod';

import { authService } from './auth';
import { OAuthModel, mcpScope } from './oauth-model';
import { oauthStore } from './oauth-store';

export function oauthIssuer() {
  const value = process.env.OAUTH_ISSUER;
  if (!value) throw new Error('OAUTH_ISSUER must be configured.');
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) ||
    url.origin !== value ||
    url.username ||
    url.password
  )
    throw new Error('OAUTH_ISSUER must be an HTTPS origin, or an HTTP loopback origin.');
  return value;
}

export const oauthResource = () => `${oauthIssuer()}/api/mcp`;

const createServer = () =>
  new OAuth2Server({
    model: new OAuthModel(oauthStore, oauthResource()),
    requirePKCE: true,
    requireClientAuthentication: { authorization_code: false, refresh_token: false },
    authorizationCodeLifetime: 300,
    accessTokenLifetime: 3600,
    refreshTokenLifetime: 30 * 24 * 60 * 60,
    alwaysIssueNewRefreshToken: true,
  });

export function validRedirectUri(value: string) {
  try {
    const url = new URL(value);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return (
      !url.username &&
      !url.password &&
      !url.hash &&
      (url.protocol === 'https:' || (url.protocol === 'http:' && loopback))
    );
  } catch (error) {
    if (error instanceof TypeError) return false;
    throw error;
  }
}

const registrationSchema = z.object({
  client_name: z.string().trim().min(1).max(200),
  redirect_uris: z.array(z.string().max(2048).refine(validRedirectUri)).min(1).max(10),
  token_endpoint_auth_method: z.literal('none').default('none'),
  grant_types: z.array(z.enum(['authorization_code', 'refresh_token'])).optional(),
  response_types: z.array(z.literal('code')).optional(),
});

export async function registerClient(request: Request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return Response.json({ error: 'invalid_client_metadata' }, { status: 400 });
  let input: unknown;
  try {
    input = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return Response.json({ error: 'invalid_client_metadata' }, { status: 400 });
  }
  const parsed = registrationSchema.safeParse(input);
  if (
    !parsed.success ||
    (parsed.data.grant_types && !parsed.data.grant_types.includes('authorization_code')) ||
    (parsed.data.response_types && !parsed.data.response_types.includes('code'))
  )
    return Response.json({ error: 'invalid_client_metadata' }, { status: 400 });
  const { client_name, redirect_uris } = parsed.data;
  const id = crypto.randomUUID();
  const createdAt = new Date();
  await oauthStore.addClient({ id, name: client_name, redirectUris: redirect_uris, createdAt });
  return Response.json(
    {
      client_id: id,
      client_id_issued_at: Math.floor(createdAt.getTime() / 1000),
      client_name,
      redirect_uris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    },
    { status: 201, headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } },
  );
}

export async function sessionFromRequest(request: Request) {
  const cookie = request.headers
    .get('cookie')
    ?.split(';')
    .map(part => part.trim());
  const token = cookie?.find(part => part.startsWith(`${authService.sessionCookie}=`));
  return authService.getSession(token?.slice(authService.sessionCookie.length + 1));
}

function formParams(form: URLSearchParams) {
  for (const key of form.keys()) {
    if (form.getAll(key).length !== 1)
      throw new OAuth2Server.InvalidRequestError('Duplicate parameter');
  }
  return Object.fromEntries(form);
}

function libraryRequest(request: Request, body: Record<string, string>, rawBody: string) {
  const headers = Object.fromEntries(request.headers);
  headers['content-length'] = String(new TextEncoder().encode(rawBody).length);
  return new OAuth2Server.Request({
    method: request.method,
    headers,
    query: {},
    body,
  });
}

function oauthResponse(response: OAuth2Server.Response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  if (response.status === 302) return new Response(null, { status: 302, headers });
  headers.set('Access-Control-Allow-Origin', '*');
  return Response.json(response.body, { status: response.status, headers });
}

export async function authorize(request: Request) {
  const issuer = oauthIssuer();
  if (request.headers.get('origin') !== issuer)
    return Response.json({ error: 'invalid_request' }, { status: 403 });
  const user = await sessionFromRequest(request);
  if (!user) return Response.json({ error: 'login_required' }, { status: 401 });
  if (
    !request.headers
      .get('content-type')
      ?.toLowerCase()
      .startsWith('application/x-www-form-urlencoded')
  )
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  const rawBody = await request.text();
  const response = new OAuth2Server.Response();
  try {
    const body = formParams(new URLSearchParams(rawBody));
    if (body.resource && body.resource !== oauthResource())
      throw new OAuth2Server.InvalidRequestError('Invalid resource');
    if (
      !body.redirect_uri ||
      body.code_challenge_method !== 'S256' ||
      !['true', 'false'].includes(body.allowed)
    )
      throw new OAuth2Server.InvalidRequestError('S256 PKCE and consent are required');
    await createServer().authorize(libraryRequest(request, body, rawBody), response, {
      authenticateHandler: { handle: async () => user },
    });
    const location = response.headers?.location;
    if (location) {
      const redirect = new URL(location);
      redirect.searchParams.set('iss', issuer);
      response.set('Location', redirect.toString());
    }
    return oauthResponse(response);
  } catch (error) {
    if (!(error instanceof OAuth2Server.OAuthError)) throw error;
    if (error instanceof OAuth2Server.ServerError)
      console.error('OAuth authorization failed:', error);
    if (response.status === 302 && response.headers?.location) {
      const redirect = new URL(response.headers.location);
      redirect.searchParams.set('iss', issuer);
      response.set('Location', redirect.toString());
      return oauthResponse(response);
    }
    return Response.json(
      { error: error.name, error_description: error.message },
      { status: error.code },
    );
  }
}

export async function exchangeToken(request: Request) {
  if (
    !request.headers
      .get('content-type')
      ?.toLowerCase()
      .startsWith('application/x-www-form-urlencoded')
  )
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  const rawBody = await request.text();
  const response = new OAuth2Server.Response();
  try {
    const body = formParams(new URLSearchParams(rawBody));
    if (body.resource && body.resource !== oauthResource())
      throw new OAuth2Server.InvalidRequestError('Invalid resource');
    await createServer().token(libraryRequest(request, body, rawBody), response);
    return oauthResponse(response);
  } catch (error) {
    if (!(error instanceof OAuth2Server.OAuthError)) throw error;
    if (error instanceof OAuth2Server.ServerError)
      console.error('OAuth token exchange failed:', error);
    if (response.status !== 200) return oauthResponse(response);
    return Response.json(
      { error: error.name, error_description: error.message },
      { status: error.code },
    );
  }
}

export { mcpScope };
