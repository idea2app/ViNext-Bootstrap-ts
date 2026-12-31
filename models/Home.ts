import { createI18nStore } from '../translation';

export const mainNav = ({ t }: ReturnType<typeof createI18nStore>) => [
  {
    title: t('documentation'),
    link: 'https://github.com/cloudflare/vinext',
    summary: t('documentation_summary'),
  },
  {
    title: t('learn'),
    link: 'https://github.com/cloudflare/vinext#readme',
    summary: t('learn_summary'),
  },
  {
    title: t('examples'),
    link: 'https://github.com/idea2app/ViNext-Bootstrap-ts',
    summary: t('examples_summary'),
  },
  {
    title: t('deploy'),
    link: 'https://developers.cloudflare.com/workers/',
    summary: t('deploy_summary'),
  },
];
