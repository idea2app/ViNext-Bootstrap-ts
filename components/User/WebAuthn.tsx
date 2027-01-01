'use client';

import { Alert, Button, Spinner } from 'idea-react';
import { action, observable } from 'mobx';
import { observer } from 'mobx-react';
import { Component, ContextType } from 'react';

import { UserCredential, UserCredentialModel } from '@/models/UserCredential';
import { I18nContext } from '../I18nProvider';

interface CredentialCardProps {
  credential: UserCredential;
  disabled: boolean;
  onDelete: (id: string) => void;
}

class CredentialCard extends Component<CredentialCardProps> {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  delete = () => {
    const { credential, onDelete } = this.props;
    if (window.confirm(this.context!.t('webauthn_delete_confirm'))) onDelete(credential.id);
  };

  render() {
    const { t } = this.context!;
    const { credential, disabled } = this.props;

    return (
      <li className="border rounded p-3 d-flex justify-content-between align-items-start gap-3">
        <div className="text-break">
          <div>{credential.id}</div>
          <div className="text-body-secondary">
            {credential.deviceType} · {credential.aaguid} · {credential.createdAt}
            {credential.backedUp && ` · ${t('webauthn_backed_up')}`}
          </div>
        </div>
        <Button type="button" variant="outline" disabled={disabled} onClick={this.delete}>
          {t('delete')}
        </Button>
      </li>
    );
  }
}

@observer
export class CredentialList extends Component {
  static displayName = 'CredentialList';
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  store = new UserCredentialModel();
  @observable accessor loaded = false;
  @observable accessor error = false;

  componentDidMount() {
    void this.load();
  }

  @action
  setError(error: boolean) {
    this.error = error;
  }

  @action
  setLoaded() {
    this.loaded = true;
  }

  load = async () => {
    this.setError(false);
    try {
      await this.store.list();
      this.setLoaded();
    } catch (error) {
      console.error('Loading passkeys failed:', error);
      this.setError(true);
    }
  };

  create = async () => {
    this.setError(false);
    try {
      await this.store.createOne();
      this.setLoaded();
    } catch (error) {
      console.error('Creating passkey failed:', error);
      this.setError(true);
    }
  };

  delete = async (id: string) => {
    this.setError(false);
    try {
      await this.store.deleteOne(id);
    } catch (error) {
      console.error('Deleting passkey failed:', error);
      this.setError(true);
    }
  };

  render() {
    const { t } = this.context!;
    const { credentials, uploading } = this.store;

    return (
      <section className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h2>{t('webauthn_credentials')}</h2>
            <p className="text-body-secondary mb-0">{t('webauthn_credentials_description')}</p>
          </div>
          <Button type="button" variant="outline" disabled={uploading > 0} onClick={this.create}>
            {t('webauthn_create')}
          </Button>
        </div>
        {this.error && (
          <Alert theme="danger" role="alert">
            {t('webauthn_error')}
          </Alert>
        )}
        {this.error && (
          <Button type="button" variant="outline" disabled={uploading > 0} onClick={this.load}>
            {t('retry')}
          </Button>
        )}
        {uploading > 0 && <Spinner size="sm" />}
        {this.loaded &&
          (credentials.length ? (
            <ul className="list-unstyled d-flex flex-column gap-3">
              {credentials.map(credential => (
                <CredentialCard
                  key={credential.id}
                  credential={credential}
                  disabled={uploading > 0}
                  onDelete={this.delete}
                />
              ))}
            </ul>
          ) : (
            <p>{t('webauthn_credentials_empty')}</p>
          ))}
      </section>
    );
  }
}
