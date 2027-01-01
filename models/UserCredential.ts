import { action, observable } from 'mobx';
import { BaseModel, toggle } from 'mobx-restful';

import { ownClient } from './Base';

type RegistrationOptions = Parameters<
  typeof import('@simplewebauthn/browser').startRegistration
>[0]['optionsJSON'];

export interface UserCredential {
  id: string;
  aaguid: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
}

export class UserCredentialModel extends BaseModel {
  @observable accessor credentials: UserCredential[] = [];

  @action
  setCredentials(credentials: UserCredential[]) {
    this.credentials = credentials;
  }

  @toggle('uploading')
  async list() {
    const { body } = await ownClient.post<{ credentials: UserCredential[] }>('webauthn/list', {});
    if (!body || !Array.isArray(body.credentials)) throw new Error('Missing WebAuthn credentials');

    this.setCredentials(body.credentials);
  }

  @toggle('uploading')
  async createOne() {
    const { startRegistration } = await import('@simplewebauthn/browser');
    const { body } = await ownClient.post<{ options: RegistrationOptions }>(
      'webauthn/registrationOptions',
      {},
    );
    if (!body?.options) throw new Error('Missing WebAuthn registration options');

    const response = await startRegistration({ optionsJSON: body.options });
    await ownClient.post('webauthn/registration', response);
    await this.list();
  }

  @toggle('uploading')
  async deleteOne(id: string) {
    await ownClient.post('webauthn/delete', { id });
    await this.list();
  }
}
