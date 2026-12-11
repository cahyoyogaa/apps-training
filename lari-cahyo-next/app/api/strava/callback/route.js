import { STATE_COOKIE, missingEnv, parseCookies, redirectTo, serialize, tokenCookies, tokenRequest } from '../../../../lib/strava.js';

export const dynamic = 'force-dynamic';

// Strava mengarahkan kembali ke sini dengan ?code=... dan ?state=...
export async function GET(request) {
  const missing = missingEnv();
  if (missing) return missing;

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookies = parseCookies(request);
  const clearState = serialize(request, STATE_COOKIE, '', 0);

  if (url.searchParams.get('error')) return redirectTo(request, '/?strava=denied', [clearState]);
  if (!code || !state || !cookies[STATE_COOKIE] || cookies[STATE_COOKIE] !== state) {
    return redirectTo(request, '/?strava=error', [clearState]);
  }
  try {
    const token = await tokenRequest({ grant_type: 'authorization_code', code });
    return redirectTo(request, '/?strava=ok', tokenCookies(request, token).concat([clearState]));
  } catch (e) {
    return redirectTo(request, '/?strava=error', [clearState]);
  }
}
