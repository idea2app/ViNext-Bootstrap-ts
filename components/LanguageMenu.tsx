'use client';

import { ButtonCombobox, ComboboxOption } from 'idea-react';
import { observer } from 'mobx-react';
import { Component, ContextType } from 'react';

import { LanguageCode } from '../translation';
import { LanguageName, isLanguageCode } from '../translation/constant';
import { I18nContext } from './I18nProvider';

@observer
export default class LanguageMenu extends Component<{
  language: LanguageCode;
}> {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  changeLanguage = (language: string | string[]) => {
    if (typeof language !== 'string' || !isLanguageCode(language))
      throw new Error(`Unsupported language: ${language}`);

    const segments = window.location.pathname.split('/');
    segments[1] = language;
    window.location.assign(`${segments.join('/')}${window.location.search}${window.location.hash}`);
  };

  render() {
    return (
      <ButtonCombobox
        name="language"
        aria-label={this.context!.t('language')}
        value={this.props.language}
        onChange={this.changeLanguage}
      >
        {Object.entries(LanguageName).map(([key, name]) => (
          <ComboboxOption key={key} value={key}>
            {name}
          </ComboboxOption>
        ))}
      </ButtonCombobox>
    );
  }
}
