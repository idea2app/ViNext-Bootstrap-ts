'use client';

import { observer } from 'mobx-react';
import { ErrorProps } from 'next/error';
import { FC } from 'react';

import { useI18n } from './I18nProvider';

export const NotFoundCard: FC<ErrorProps> = observer(({ title }) => {
  const { currentLanguage } = useI18n();

  return currentLanguage.startsWith('zh') ? (
    <script
      src="//cdn.dnpw.org/404/v1.min.js"
      // @ts-expect-error https://www.dnpw.org/cn/pa-notfound.html
      jumptarget="/"
      jumptime="-1"
      error={title}
    />
  ) : (
    <iframe
      className="w-100 vh-100 border-0"
      title={title}
      src="https://notfound-static.fwebservices.be/en/404?key=66abb751ed312"
    />
  );
});
