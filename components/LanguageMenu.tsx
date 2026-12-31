"use client";

import { FormSelect } from "idea-react";
import { observer } from "mobx-react";
import { ChangeEvent, Component, ContextType } from "react";

import { LanguageCode } from "../translation";
import { LanguageName, isLanguageCode } from "../translation/constant";
import { I18nContext } from "./I18nProvider";

@observer
export default class LanguageMenu extends Component<{
  language: LanguageCode;
}> {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  changeLanguage = ({ currentTarget }: ChangeEvent<HTMLSelectElement>) => {
    const language = currentTarget.value;

    if (!isLanguageCode(language))
      throw new Error(`Unsupported language: ${language}`);

    const segments = window.location.pathname.split("/");
    segments[1] = language;
    window.location.assign(
      `${segments.join("/")}${window.location.search}${window.location.hash}`,
    );
  };

  render() {
    return (
      <FormSelect
        aria-label={this.context!.t("language")}
        value={this.props.language}
        onChange={this.changeLanguage}
      >
        {Object.entries(LanguageName).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </FormSelect>
    );
  }
}
