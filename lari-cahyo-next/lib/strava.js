const STRAVA = 'https://www.strava.com';
export const ACCESS_COOKIE = 'strava_at';
export const REFRESH_COOKIE = 'strava_rt';
export const STATE_COOKIE = 'strava_state';

export function json(body, status = 200, headers) {
  const h = new Headers(headers);
  h.set('Content-Type', 'application/json; charset=utf-8');
  h.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(body), { status, headers: h });
}

export function withCookies(response, cookies) {
  cookies.forEach((c) => response.headers.append('Set-Cookie', c));
  return response;
}

export function parseCookies(request) {
  const out = {};
  String(request.headers.get('cookie') || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k) return;
    try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
  });
  return out;
}

export function isSecure(request) {
  const proto = request.headers.get('x-forwarded-proto') || new URL(request.url).protocol.replace(':', '');
  return proto.split(',')[0].trim() === 'https';
}

export function serialize(request, name, value, maxAge) {
  const parts = [name + '=' + encodeURIComponent(value), 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + maxAge];
  if (isSecure(request)) parts.push('Secure');
  return parts.join('; ');
}

export function clearCookies(request) {
  return [ACCESS_COOKIE, REFRESH_COOKIE, STATE_COOKIE].map((n) => serialize(request, n, '', 0));
}

export function baseUrl(request) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host;
  return (isSecure(request) ? 'https' : 'http') + '://' + host;
}

export function redirectTo(request, path, cookies = []) {
  const res = new Response(null, { status: 302, headers: { Location: baseUrl(request) + path, 'Cache-Control': 'no-store' } });
  return withCookies(res, cookies);
}

// Mengembalikan Response error bila env belum diisi, atau null bila siap.
export function missingEnv() {
  if (process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET) return null;
  return json({ error: 'STRAVA_CLIENT_ID dan STRAVA_CLIENT_SECRET belum diisi' }, 500);
}

export async function tokenRequest(params) {
  const body = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID,
    client_secret: process.env.STRAVA_CLIENT_SECRET,
    ...params
  });
  const r = await fetch(STRAVA + '/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error('Strava token error ' + r.status);
    err.status = r.status;
    throw err;
  }
  return data;
}

export function tokenCookies(request, t) {
  const ttl = Math.max(60, (t.expires_in || 3600) - 60);
  return [
    serialize(request, ACCESS_COOKIE, t.access_token, ttl),
    serialize(request, REFRESH_COOKIE, t.refresh_token, 60 * 60 * 24 * 180)
  ];
}

// Hasil: { token, cookies }. token null = belum terhubung. cookies = Set-Cookie yang perlu dikirim balik.
export async function getAccessToken(request) {
  const c = parseCookies(request);
  if (c[ACCESS_COOKIE]) return { token: c[ACCESS_COOKIE], cookies: [] };
  if (!c[REFRESH_COOKIE]) return { token: null, cookies: [] };
  try {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: c[REFRESH_COOKIE] });
    return { token: t.access_token, cookies: tokenCookies(request, t) };
  } catch (e) {
    if (e.status === 400 || e.status === 401) return { token: null, cookies: clearCookies(request) };
    throw e;
  }
}

const PACE_SPORTS = { Run: 1, TrailRun: 1, VirtualRun: 1, Walk: 1, Hike: 1 };

export function normalize(a) {
  const sport = a.sport_type || a.type || 'Workout';
  const km = (a.distance || 0) / 1000;
  const sec = a.moving_time || 0;
  return {
    id: String(a.id),
    name: a.name || sport,
    sport,
    start: String(a.start_date_local || '').replace('Z', ''),
    km: Math.round(km * 100) / 100,
    sec,
    elev: Math.round(a.total_elevation_gain || 0),
    pace: PACE_SPORTS[sport] && km > 0.05 ? Math.round(sec / km) : null,
    gap: null,
    effort: typeof a.suffer_score === 'number' ? a.suffer_score : null,
    kcal: null,
    hr: a.average_heartrate ? Math.round(a.average_heartrate) : null
  };
}

export { STRAVA };
export function randomState() {
  return globalThis.crypto.randomUUID().replace(/-/g, '');
}
