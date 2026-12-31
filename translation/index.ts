import { configure } from "mobx";
import {
  loadLanguageMapFrom,
  TranslationConfiguration,
  TranslationMap,
  TranslationModel,
} from "mobx-i18n";
import { DataObject } from "mobx-restful";
import { parseCookie } from "web-utility";

import zhCN from "./zh-CN";
import zhTW from "./zh-TW";
import enUS from "./en-US";

configure({ enforceActions: "never" });

export type LanguageCode = "zh-CN" | "zh-TW" | "en-US";

export type LanguageMap = typeof zhCN;

export type TranslationKey = keyof LanguageMap;

type TranslationData<K extends string = string> =
  | TranslationMap<K>
  | (() => Promise<{ default: TranslationMap<K> }>);

const i18nData: Record<LanguageCode, TranslationData> = {
  "zh-CN": zhCN,
  "zh-TW": () => import("./zh-TW"),
  "en-US": () => import("./en-US"),
};

export const messages = { "zh-CN": zhCN, "zh-TW": zhTW, "en-US": enUS };

export const createI18nStore = (
  language: LanguageCode,
  data: TranslationMap<TranslationKey> = messages[language],
) => {
  const store = new TranslationModel<LanguageCode, TranslationKey>({
    [language]: data,
  } as TranslationConfiguration<LanguageCode, TranslationKey>);
  store.currentLanguage = language;
  store.currentMap = data;

  return store;
};

interface SSRI18nInput {
  cookie?: string;
  acceptLanguage?: string;
  query?: Record<string, string | string[] | undefined>;
}

const pickFirstQueryValue = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

const mergeCookieLanguage = (cookie: string, language?: string) => {
  const items = cookie
    .split(";")
    .map((item) => item.trim())
    .filter((item) => item && !item.startsWith("language="));

  if (language) items.push(`language=${language}`);

  return items.join("; ");
};

export const parseSSRContext = <T extends DataObject = DataObject>(
  { cookie = "", query = {} }: Pick<SSRI18nInput, "cookie" | "query">,
  queryKeys: (keyof T)[] = [],
) => {
  const data = parseCookie(cookie) as T;

  for (const key of queryKeys)
    data[key] =
      (pickFirstQueryValue(query[key as string]) as T[keyof T]) || data[key];

  return data;
};

export const loadSSRLanguage = async ({
  cookie = "",
  acceptLanguage = "",
  query = {},
}: SSRI18nInput = {}) => {
  const { language } = parseSSRContext<{ language?: string }>(
    { cookie, query },
    ["language"],
  );
  const result = await loadLanguageMapFrom(i18nData, {
    cookie: mergeCookieLanguage(
      cookie,
      pickFirstQueryValue(query.language) ?? language,
    ),
    "accept-language": acceptLanguage,
  });
  if (!result) throw new Error("Unable to load the requested language.");

  const { language: currentLanguage, languageMap } = result;
  return { language: currentLanguage, languageMap };
};
