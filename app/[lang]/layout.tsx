import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { PropsWithChildren } from 'react';

import { AsyncErrorNotice } from '@/components/AsyncErrorNotice';
import { I18nProvider } from '@/components/I18nProvider';
import { Container } from '@/components/Idea-React';
import { MainNavigator } from '@/components/MainNavigator';
import { PWAInstall } from '@/components/PWA';
import { authService } from '@/services/auth';
import { isLanguageCode } from '@/translation/constant';

export const metadata: Metadata = {
  title: 'ViNext Bootstrap TypeScript',
  description: 'ViNext, Bootstrap, and Idea React examples',
  manifest: '/manifest.json',
  authors: [{ name: 'idea2app', url: 'https://github.com/idea2app' }],
};

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareSourceCode',
  name: 'ViNext Bootstrap TypeScript',
  description: 'A TypeScript application scaffold using ViNext, React, MobX, and Bootstrap.',
  codeRepository: 'https://github.com/idea2app/ViNext-Bootstrap-ts',
  programmingLanguage: 'TypeScript',
  author: { '@type': 'Organization', name: 'idea2app', url: 'https://github.com/idea2app' },
};

export default async function RootLayout({
  children,
  params,
}: PropsWithChildren<{ params: Promise<{ lang: string }> }>) {
  const { lang } = await params;

  if (!isLanguageCode(lang)) notFound();

  const session = await authService.getSession(
    (await cookies()).get(authService.sessionCookie)?.value,
  );

  return (
    <html lang={lang}>
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="Agent documentation" />
        <link rel="mcp" href="/.well-known/mcp/server-card.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <link
          rel="stylesheet"
          href="https://unpkg.com/bootstrap@6.0.0-alpha.2/dist/css/bootstrap.min.css"
        />
        <link
          rel="stylesheet"
          href="https://unpkg.com/bootstrap-icons@1.13.2/font/bootstrap-icons.css"
        />
        <link rel="stylesheet" href="https://unpkg.com/idea-react@next/dist/style.css" />
        <link rel="stylesheet" href="https://unpkg.com/mobx-restful-table@next/dist/index.css" />
      </head>
      <body className="bg-body-tertiary">
        <I18nProvider language={lang}>
          <PWAInstall />
          <MainNavigator language={lang} username={session?.username} />

          <div className="mt-10 pt-8">
            <AsyncErrorNotice />
            <Container as="main" className="pb-4">
              {children}
            </Container>
          </div>

          <Container as="footer" className="py-4 text-center text-body-secondary">
            Powered by
            <a href="https://vercel.com" target="_blank" rel="noreferrer">
              Vercel
            </a>
            {' & '}
            <a href="https://cloudflare.com" target="_blank" rel="noreferrer">
              CloudFlare
            </a>
          </Container>
        </I18nProvider>
      </body>
    </html>
  );
}
