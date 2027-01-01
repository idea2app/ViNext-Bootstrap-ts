import { cookies } from 'next/headers';
import { z } from 'zod';

import { AuthError, AuthRequestError, InvalidAuthInputError } from '@/models/AuthError';
import { authService } from '@/service/auth';

const credentialsSchema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,30}$/),
  password: z.string().min(8).max(128),
});

type AuthRouteContext = { params: Promise<{ action: string }> };

const withAuthErrors =
  (handler: (request: Request, context: AuthRouteContext) => Promise<Response>) =>
  async (request: Request, context: AuthRouteContext) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (!(error instanceof AuthError)) throw error;

      return Response.json({ error: error.code }, { status: error.status });
    }
  };
export const POST = withAuthErrors(async (request, { params }) => {
  const origin = request.headers.get('origin');

  if (!origin || origin !== new URL(request.url).origin) throw new AuthRequestError(403);

  const { action } = await params;

  if (action === 'signOut') {
    await authService.signOut((await cookies()).get(authService.sessionCookie)?.value);

    const cookieHeader = authService.sessionHeader(
      '',
      new URL(request.url).protocol === 'https:',
      0,
    );
    return Response.json(
      { success: true },
      { headers: { 'Set-Cookie': cookieHeader, 'Cache-Control': 'no-store' } },
    );
  }
  if (action !== 'signUp' && action !== 'signIn') throw new AuthRequestError(404);

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;

    throw new AuthRequestError(400);
  }
  const { success, data } = credentialsSchema.safeParse(body);

  if (!success) throw new InvalidAuthInputError();

  const { username, password } = data;
  const result = await authService.authenticate(action, username.toLowerCase(), password);

  return Response.json(
    { success: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': authService.sessionHeader(
          result.token,
          new URL(request.url).protocol === 'https:',
        ),
      },
    },
  );
});
