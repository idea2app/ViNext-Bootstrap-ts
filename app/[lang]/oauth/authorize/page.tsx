import { cookies } from 'next/headers';
import { z } from 'zod';

import { AuthGuard } from '@/components/AuthGuard';
import { Button } from '@/components/Idea-React';
import { authService } from '@/services/auth';
import { mcpScope, oauthResource } from '@/services/oauth';
import { oauthStore } from '@/services/oauth-store';
import { createI18nStore } from '@/translation';
import { defaultLocale, isLanguageCode } from '@/translation/constant';

const requestSchema = z.object({
  client_id: z.string().min(1),
  redirect_uri: z.string().url(),
  response_type: z.literal('code'),
  code_challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  code_challenge_method: z.literal('S256'),
  state: z.string().optional(),
  scope: z.string().optional(),
  resource: z.string().optional(),
});

export const metadata = { robots: { index: false, follow: false } };

export default async function OAuthAuthorizePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang } = await params;
  const { t } = createI18nStore(isLanguageCode(lang) ? lang : defaultLocale);
  const request = requestSchema.safeParse(await searchParams);
  if (
    !request.success ||
    (request.data.scope && request.data.scope !== mcpScope) ||
    (request.data.resource && request.data.resource !== oauthResource())
  )
    return <p role="alert">{t('oauth_invalid_request')}</p>;

  const client = await oauthStore.getClient(request.data.client_id);
  if (!client || !client.redirectUris.includes(request.data.redirect_uri))
    return <p role="alert">{t('oauth_invalid_request')}</p>;

  const session = await authService.getSession(
    (await cookies()).get(authService.sessionCookie)?.value,
  );
  return (
    <AuthGuard authenticated={!!session}>
      <h1>{t('oauth_authorize')}</h1>
      <p>
        {t('oauth_signed_in_as')} {session?.username}
      </p>
      <p>
        {t('oauth_client')}: <strong>{client.name}</strong>
      </p>
      <p>
        {t('oauth_redirect')}: <code>{request.data.redirect_uri}</code>
      </p>
      <p>{t('oauth_permission')}</p>
      <form method="post" action="/api/oauth/authorize">
        {Object.entries(request.data).map(([name, value]) =>
          value === undefined ? null : <input key={name} type="hidden" name={name} value={value} />,
        )}
        <div className="d-flex gap-3">
          <Button type="submit" name="allowed" value="true">
            {t('oauth_allow')}
          </Button>
          <Button type="submit" name="allowed" value="false">
            {t('oauth_deny')}
          </Button>
        </div>
      </form>
    </AuthGuard>
  );
}
