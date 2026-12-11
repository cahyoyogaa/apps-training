import { clearCookies, json, withCookies } from '../../../../lib/strava.js';

export const dynamic = 'force-dynamic';

// Hapus cookie token Strava dari browser ini.
export async function POST(request) {
  return withCookies(json({ ok: true }), clearCookies(request));
}
