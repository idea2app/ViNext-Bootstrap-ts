'use client';

import { Alert, ButtonCombobox, ComboboxOption } from 'idea-react';
import { action, observable } from 'mobx';
import { observer } from 'mobx-react';
import { Component, ContextType } from 'react';

import { AuthModel } from '@/models/Auth';
import { I18nContext } from './I18nProvider';

@observer
export default class UserMenu extends Component<{ username: string; language: string }> {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  store = new AuthModel();

  @observable accessor errorMessage = '';

  @action
  setErrorMessage = (message: string) => (this.errorMessage = message);

  select = async (value: string | string[]) => {
    if (value === 'profile') {
      window.location.assign(`/${this.props.language}/user/me`);
      return;
    }
    if (value !== 'signOut' || this.store.uploading) return;

    this.setErrorMessage('');
    try {
      await this.store.signOut();
      window.location.reload();
    } catch (error) {
      console.error('Sign out failed:', error);
      this.setErrorMessage(this.context!.t('auth_signOut_error'));
    }
  };

  render() {
    const { t } = this.context!,
      { username } = this.props,
      { uploading } = this.store,
      { errorMessage } = this;

    return (
      <div>
        <ButtonCombobox
          name="user"
          aria-label={t('auth_user')}
          placeholder={username}
          value=""
          disabled={uploading > 0}
          onChange={this.select}
        >
          <ComboboxOption value="profile">{t('auth_profile')}</ComboboxOption>
          <ComboboxOption value="signOut">{t('auth_signOut')}</ComboboxOption>
        </ButtonCombobox>
        {errorMessage && <Alert theme="danger">{errorMessage}</Alert>}
      </div>
    );
  }
}
