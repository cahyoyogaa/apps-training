'use strict';

const crypto = require('crypto');

const STRAVA = 'https://www.strava.com';
const ACCESS_COOKIE = 'strava_at';
const REFRESH_COOKIE = 'strava_rt';
const STATE_COOKIE = 'strava_state';

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k) return;
    try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
  });
  return out;
}

function isSecure(req) {
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function serialize(req, name, value, maxAge) {
  const parts = [name + '=' + encodeURIComponent(value), 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + maxAge];
  if (isSecure(req)) parts.push('Secure');
  return parts.join('; ');
}

function addCookies(res, cookies) {
  const prev = res.getHeader('Set-Cookie');
  const list = prev ? (Array.isArray(prev) ? prev : [prev]) : [];
  res.setHeader('Set-Cookie', list.concat(cookies));
}

function clearCookies(req, res) {
  addCookies(res, [ACCESS_COOKIE, REFRESH_COOKIE, STATE_COOKIE].map((n) => serialize(req, n, '', 0)));
}

function baseUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return (isSecure(req) ? 'https' : 'http') + '://' + host;
}

function missingEnv(res) {
  if (process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET) return false;
  json(res, 500, { error: 'STRAVA_CLIENT_ID dan STRAVA_CLIENT_SECRET belum diisi' });
  return true;
}

async function tokenRequest(params) {
  const body = new URLSearchParams(Object.assign({
    client_id: process.env.STRAVA_CLIENT_ID,
    client_secret: process.env.STRAVA_CLIENT_SECRET
  }, params));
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

function tokenCookies(req, t) {
  const ttl = Math.max(60, (t.expires_in || 3600) - 60);
  return [
    serialize(req, ACCESS_COOKIE, t.access_token, ttl),
    serialize(req, REFRESH_COOKIE, t.refresh_token, 60 * 60 * 24 * 180)
  ];
}

// Mengembalikan access token, memperbarui lewat refresh token bila perlu. null = belum terhubung.
async function getAccessToken(req, res) {
  const c = parseCookies(req);
  if (c[ACCESS_COOKIE]) return c[ACCESS_COOKIE];
  if (!c[REFRESH_COOKIE]) return null;
  try {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: c[REFRESH_COOKIE] });
    addCookies(res, tokenCookies(req, t));
    return t.access_token;
  } catch (e) {
    if (e.status === 400 || e.status === 401) { clearCookies(req, res); return null; }
    throw e;
  }
}

const PACE_SPORTS = { Run: 1, TrailRun: 1, VirtualRun: 1, Walk: 1, Hike: 1 };

function normalize(a) {
  const sport = a.sport_type || a.type || 'Workout';
  const km = (a.distance || 0) / 1000;
  const sec = a.moving_time || 0;
  return {
    id: String(a.id),
    name: a.name || sport,
    sport: sport,
    start: String(a.start_date_local || '').replace('Z', ''),
    km: Math.round(km * 100) / 100,
    sec: sec,
    elev: Math.round(a.total_elevation_gain || 0),
    pace: PACE_SPORTS[sport] && km > 0.05 ? Math.round(sec / km) : null,
    gap: null,
    effort: typeof a.suffer_score === 'number' ? a.suffer_score : null,
    kcal: null,
    hr: a.average_heartrate ? Math.round(a.average_heartrate) : null
  };
}

module.exports = {
  STRAVA, ACCESS_COOKIE, REFRESH_COOKIE, STATE_COOKIE,
  json, redirect, parseCookies, serialize, addCookies, clearCookies,
  baseUrl, missingEnv, tokenRequest, tokenCookies, getAccessToken, normalize,
  randomState: () => crypto.randomBytes(16).toString('hex')
};
