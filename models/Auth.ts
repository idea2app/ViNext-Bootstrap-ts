import { HTTPError } from 'koajax';
import { BaseModel, toggle } from 'mobx-restful';

import { authErrorFromResponse } from './AuthError';
import { ownClient } from './Base';

type AuthenticationOptions = Parameters<
  typeof import('@simplewebauthn/browser').startAuthentication
>[0]['optionsJSON'];

export class AuthModel extends BaseModel {
  @toggle('uploading')
  async signOut() {
    await this.request('signOut');
  }

  @toggle('uploading')
  async authenticate(username: string, password: string, signingUp: boolean) {
    await this.request(signingUp ? 'signUp' : 'signIn', { username, password });
  }

  @toggle('uploading')
  async signInWebAuthn() {
    const { startAuthentication } = await import('@simplewebauthn/browser');
    const { body } = await ownClient.post<{ options: AuthenticationOptions }>(
      'webauthn/authenticationOptions',
      {},
    );
    if (!body?.options) throw new Error('Missing WebAuthn authentication options');

    const response = await startAuthentication({ optionsJSON: body.options });
    await ownClient.post('webauthn/authentication', response);
  }

  private async request(
    action: 'signUp' | 'signIn' | 'signOut',
    credentials?: Record<'username' | 'password', string>,
  ) {
    try {
      await ownClient.post(`auth/${action}`, credentials);
    } catch (error) {
      if (!(error instanceof HTTPError)) throw error;

      const { body } = error.response;
      const code = body && typeof body === 'object' && 'error' in body ? body.error : undefined;
      const authError = authErrorFromResponse(code, error.response.status);

      throw authError || error;
    }
  }
}
