import { cookies } from 'next/headers';
import { z } from 'zod';

import { authService } from '@/service/auth';

const credentialsSchema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,30}$/),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin)
    return Response.json({ error: 'auth_invalid' }, { status: 403 });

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
  if (action !== 'signUp' && action !== 'signIn')
    return Response.json({ error: 'auth_invalid' }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return Response.json({ error: 'auth_invalid' }, { status: 400 });
  }
  const credentials = credentialsSchema.safeParse(body);
  if (!credentials.success) return Response.json({ error: 'auth_invalid_input' }, { status: 400 });

  const { username, password } = credentials.data;
  const result = await authService.authenticate(action, username.toLowerCase(), password);
  if ('error' in result)
    return Response.json(result, {
      status: result.error === 'auth_rate_limit' ? 429 : 400,
    });

  return Response.json(
    { success: true },
    {
      headers: {
        'Set-Cookie': authService.sessionHeader(
          result.token,
          new URL(request.url).protocol === 'https:',
        ),
        'Cache-Control': 'no-store',
      },
    },
  );
}
