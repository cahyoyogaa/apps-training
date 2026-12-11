import { STRAVA, clearCookies, getAccessToken, json, missingEnv, normalize, withCookies } from '../../../../lib/strava.js';

export const dynamic = 'force-dynamic';

// Aktivitas Strava dalam N hari terakhir (default 84 = 12 minggu), sudah dinormalisasi untuk app.
export async function GET(request) {
  const missing = missingEnv();
  if (missing) return missing;
  try {
    const auth = await getAccessToken(request);
    if (!auth.token) return withCookies(json({ connected: false }, 401), auth.cookies);

    const url = new URL(request.url);
    const days = Math.min(120, Math.max(7, parseInt(url.searchParams.get('days') || '84', 10) || 84));
    const after = Math.floor(Date.now() / 1000) - days * 86400;

    let all = [];
    for (let page = 1; page <= 3; page++) {
      const r = await fetch(STRAVA + '/api/v3/athlete/activities?after=' + after + '&per_page=100&page=' + page, {
        headers: { Authorization: 'Bearer ' + auth.token },
        cache: 'no-store'
      });
      if (r.status === 401) return withCookies(json({ connected: false }, 401), clearCookies(request));
      if (!r.ok) return withCookies(json({ error: 'Strava ' + r.status }, 502), auth.cookies);
      const list = await r.json();
      all = all.concat(list);
      if (list.length < 100) break;
    }
    return withCookies(json({ connected: true, activities: all.map(normalize) }), auth.cookies);
  } catch (e) {
    return json({ error: 'Gagal menghubungi Strava' }, 502);
  }
}
