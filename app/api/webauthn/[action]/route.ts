import { z } from 'zod';

import { AuthError, AuthRequestError, InvalidCredentialsError } from '@/models/AuthError';
import { authService } from '@/services/auth';
import { webAuthnService } from '@/services/WebAuthn';

const common = {
  id: z.string().min(1).max(2048),
  rawId: z.string().min(1).max(2048),
  type: z.literal('public-key'),
  authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional(),
  clientExtensionResults: z.object({}).passthrough(),
};
const registrationSchema = z.object({
  ...common,
  response: z.object({
    clientDataJSON: z.string().min(1).max(16384),
    attestationObject: z.string().min(1).max(65536),
    transports: z.array(z.string().max(64)).max(16).optional(),
  }),
});
const authenticationSchema = z.object({
  ...common,
  response: z.object({
    clientDataJSON: z.string().min(1).max(16384),
    authenticatorData: z.string().min(1).max(16384),
    signature: z.string().min(1).max(16384),
    userHandle: z.string().max(1024).optional(),
  }),
});

const getCookie = (request: Request, name: string) =>
  request.headers
    .get('cookie')
    ?.split(';')
    .map(item => item.trim())
    .find(item => item.startsWith(`${name}=`))
    ?.slice(name.length + 1);

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  try {
    const configured = process.env.WEBAUTHN_ORIGIN;
    if (!configured) throw new Error('WEBAUTHN_ORIGIN is required.');
    const url = new URL(configured);
    if (
      url.origin !== configured ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost'))
    )
      throw new Error('WEBAUTHN_ORIGIN must be an HTTPS origin or http://localhost.');
    if (request.headers.get('origin') !== configured || new URL(request.url).origin !== configured)
      throw new AuthRequestError(403);

    const { action } = await params;
    const secure = url.protocol === 'https:';
    const identity = await authService.getIdentity(getCookie(request, authService.sessionCookie));
    const challenge = getCookie(request, webAuthnService.challengeCookie) ?? '';
    const headers = new Headers({ 'Cache-Control': 'no-store' });

    if (action === 'registrationOptions' || action === 'authenticationOptions') {
      if (action === 'registrationOptions' && !identity) throw new AuthRequestError(403);
      const { options, id } =
        action === 'registrationOptions' && identity
          ? await webAuthnService.registrationOptions(identity, configured)
          : await webAuthnService.authenticationOptions(configured);
      headers.append('Set-Cookie', webAuthnService.challengeHeader(id, secure));
      return Response.json({ options }, { headers });
    }

    if (action === 'list') {
      if (!identity) throw new AuthRequestError(403);
      return Response.json({ credentials: await webAuthnService.list(identity.id) }, { headers });
    }

    if (!['registration', 'authentication', 'delete'].includes(action))
      throw new AuthRequestError(404);
    if ((action === 'registration' || action === 'delete') && !identity)
      throw new AuthRequestError(403);

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new AuthRequestError(400);
    }

    if (action === 'delete' && identity) {
      const parsed = z.object({ id: z.string().min(1).max(2048) }).safeParse(body);
      if (!parsed.success) throw new AuthRequestError(400);
      await webAuthnService.delete(identity.id, parsed.data.id);
    } else if (action === 'registration' && identity) {
      const parsed = registrationSchema.safeParse(body);
      if (!parsed.success || !challenge) throw new InvalidCredentialsError();
      await webAuthnService.signUp(identity, configured, challenge, parsed.data);
      headers.append('Set-Cookie', webAuthnService.challengeHeader('', secure, 0));
    } else if (action === 'authentication') {
      const parsed = authenticationSchema.safeParse(body);
      if (!parsed.success || !challenge) throw new InvalidCredentialsError();
      const token = await webAuthnService.signIn(configured, challenge, parsed.data);
      headers.append('Set-Cookie', webAuthnService.challengeHeader('', secure, 0));
      headers.append('Set-Cookie', authService.sessionHeader(token, secure));
    }
    return Response.json({ success: true }, { headers });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    return Response.json({ error: error.code }, { status: error.status });
  }
}
