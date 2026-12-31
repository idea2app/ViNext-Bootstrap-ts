'use client';

import { Alert, ButtonCombobox, ComboboxOption } from 'idea-react';
import { action, observable } from 'mobx';
import { observer } from 'mobx-react';
import { Component, ContextType } from 'react';

import { AuthModel } from '@/models/Auth';
import { I18nContext } from './I18nProvider';

@observer
export default class UserMenu extends Component<{ username: string }> {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  store = new AuthModel();

  @observable accessor pending = false;
  @observable accessor failed = false;

  @action
  setResult(pending: boolean, failed = false) {
    this.pending = pending;
    this.failed = failed;
  }

  select = async (value: string | string[]) => {
    if (value !== 'signOut' || this.pending) return;

    this.setResult(true);
    try {
      await this.store.signOut();
      window.location.reload();
    } catch (error) {
      console.error('Sign out failed:', error);
      this.setResult(false, true);
    }
  };

  render() {
    const { t } = this.context!;

    return (
      <div>
        <ButtonCombobox
          name="user"
          aria-label={t('auth_user')}
          placeholder={this.props.username}
          value=""
          disabled={this.pending}
          onChange={this.select}
        >
          <ComboboxOption value="signOut">{t('auth_signOut')}</ComboboxOption>
        </ButtonCombobox>
        {this.failed && <Alert theme="danger">{t('auth_signOut_error')}</Alert>}
      </div>
    );
  }
}
