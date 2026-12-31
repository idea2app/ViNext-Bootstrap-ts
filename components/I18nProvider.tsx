"use client";

import { decodeFunctions } from "mobx-i18n";
import {
  createContext,
  FC,
  PropsWithChildren,
  useContext,
  useMemo,
} from "react";

import { createI18nStore, LanguageCode } from "@/translation/index";

export const I18nContext = createContext<ReturnType<
  typeof createI18nStore
> | null>(null);

export const useI18n = () => {
  const i18n = useContext(I18nContext);
  if (!i18n) throw new Error("I18nProvider is missing.");
  return i18n;
};
type I18nProviderProps = PropsWithChildren<{
  language: LanguageCode;
  languageMap?: string;
}>;

export const I18nProvider: FC<I18nProviderProps> = ({
  language,
  languageMap,
  children,
}) => {
  const i18n = useMemo(
    () =>
      createI18nStore(
        language,
        languageMap ? JSON.parse(languageMap, decodeFunctions) : undefined,
      ),
    [language, languageMap],
  );

  return <I18nContext.Provider value={i18n}>{children}</I18nContext.Provider>;
};
