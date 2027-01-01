import OAuth2Server from '@node-oauth/oauth2-server';
import { z } from 'zod';

import type { OAuthStore } from './oauth-store';

export const mcpScope = 'repositories:read';

const userSchema = z.object({ username: z.string().min(1) });
const tokenSchema = z.object({
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.date(),
  refreshToken: z.string().min(1),
  refreshTokenExpiresAt: z.date(),
  scope: z.array(z.string()).optional(),
});
const hex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
const tokenHash = async (value: string) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));

export class OAuthModel
  implements OAuth2Server.AuthorizationCodeModel, OAuth2Server.RefreshTokenModel
{
  constructor(
    private store: OAuthStore,
    private resource: string,
  ) {}

  async getClient(id: string, secret?: string) {
    if (secret) return null;
    const client = await this.store.getClient(id);
    if (!client) return null;
    return {
      id: client.id,
      redirectUris: client.redirectUris,
      grants: ['authorization_code', 'refresh_token'],
      type: 'public',
    };
  }

  async validateScope(_user: OAuth2Server.User, _client: OAuth2Server.Client, scope?: string[]) {
    if (!scope?.length) return [mcpScope];
    return scope.length === 1 && scope[0] === mcpScope ? scope : false;
  }

  async saveAuthorizationCode(
    code: Pick<
      OAuth2Server.AuthorizationCode,
      | 'authorizationCode'
      | 'expiresAt'
      | 'redirectUri'
      | 'scope'
      | 'codeChallenge'
      | 'codeChallengeMethod'
    >,
    client: OAuth2Server.Client,
    user: OAuth2Server.User,
  ) {
    if (
      !code.codeChallenge ||
      !/^[A-Za-z0-9_-]{43}$/.test(code.codeChallenge) ||
      code.codeChallengeMethod !== 'S256'
    )
      throw new OAuth2Server.InvalidRequestError('S256 PKCE is required');
    const { username } = userSchema.parse(user);
    await this.store.addCode({
      hash: await tokenHash(code.authorizationCode),
      clientId: client.id,
      username,
      resource: this.resource,
      redirectUri: code.redirectUri,
      challenge: code.codeChallenge,
      expiresAt: code.expiresAt,
    });
    return { ...code, client, user };
  }

  async getAuthorizationCode(authorizationCode: string) {
    const code = await this.store.getCode(await tokenHash(authorizationCode));
    if (!code || code.resource !== this.resource) return null;
    return {
      authorizationCode,
      client: { id: code.clientId, grants: ['authorization_code', 'refresh_token'] },
      user: { username: code.username },
      expiresAt: code.expiresAt,
      redirectUri: code.redirectUri,
      scope: [mcpScope],
      codeChallenge: code.challenge,
      codeChallengeMethod: 'S256',
    };
  }

  async revokeAuthorizationCode(code: OAuth2Server.AuthorizationCode) {
    return this.store.deleteCode(await tokenHash(code.authorizationCode));
  }

  async saveToken(
    token: Omit<OAuth2Server.Token, 'client' | 'user'>,
    client: OAuth2Server.Client,
    user: OAuth2Server.User,
  ) {
    const { username } = userSchema.parse(user);
    const values = tokenSchema.parse(token);
    await this.store.addToken({
      accessHash: await tokenHash(values.accessToken),
      refreshHash: await tokenHash(values.refreshToken),
      clientId: client.id,
      username,
      resource: this.resource,
      accessExpiresAt: values.accessTokenExpiresAt,
      refreshExpiresAt: values.refreshTokenExpiresAt,
    });
    return { ...values, client, user };
  }

  async getAccessToken(accessToken: string) {
    const token = await this.store.getAccessToken(await tokenHash(accessToken));
    if (!token || token.resource !== this.resource) return null;
    return {
      accessToken,
      accessTokenExpiresAt: token.accessExpiresAt,
      scope: [mcpScope],
      client: { id: token.clientId, grants: ['authorization_code', 'refresh_token'] },
      user: { username: token.username },
    };
  }

  async getRefreshToken(refreshToken: string) {
    const token = await this.store.getRefreshToken(await tokenHash(refreshToken));
    if (!token?.refreshExpiresAt || token.resource !== this.resource) return null;
    return {
      refreshToken,
      refreshTokenExpiresAt: token.refreshExpiresAt,
      scope: [mcpScope],
      client: { id: token.clientId, grants: ['authorization_code', 'refresh_token'] },
      user: { username: token.username },
    };
  }

  async revokeToken(token: OAuth2Server.RefreshToken) {
    return this.store.deleteRefreshToken(await tokenHash(token.refreshToken));
  }

  async verifyScope(token: OAuth2Server.Token, scope: string[]) {
    return scope.every(item => token.scope?.includes(item));
  }
}
