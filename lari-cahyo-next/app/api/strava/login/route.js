import { STATE_COOKIE, STRAVA, baseUrl, missingEnv, randomState, serialize, withCookies } from '../../../../lib/strava.js';

export const dynamic = 'force-dynamic';

// Mulai OAuth: arahkan pengguna ke halaman izin Strava.
export async function GET(request) {
  const missing = missingEnv();
  if (missing) return missing;

  const state = randomState();
  const params = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID,
    response_type: 'code',
    redirect_uri: baseUrl(request) + '/api/strava/callback',
    approval_prompt: 'auto',
    scope: 'read,activity:read_all',
    state
  });
  const res = new Response(null, {
    status: 302,
    headers: { Location: STRAVA + '/oauth/authorize?' + params.toString(), 'Cache-Control': 'no-store' }
  });
  return withCookies(res, [serialize(request, STATE_COOKIE, state, 600)]);
}
