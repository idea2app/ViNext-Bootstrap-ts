import { cookies } from 'next/headers';

import { AuthGuard } from '@/components/AuthGuard';
import { CredentialList } from '@/components/User/WebAuthn';
import { authService } from '@/services/auth';
import { createI18nStore } from '@/translation';
import { defaultLocale, isLanguageCode } from '@/translation/constant';

export default async function ProfilePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { t } = createI18nStore(isLanguageCode(lang) ? lang : defaultLocale);
  const session = await authService.getSession(
    (await cookies()).get(authService.sessionCookie)?.value,
  );

  return (
    <AuthGuard authenticated={!!session}>
      <h1 className="my-4">{t('auth_profile')}</h1>
      <CredentialList />
    </AuthGuard>
  );
}
