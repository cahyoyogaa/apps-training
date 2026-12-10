'use strict';

const s = require('../../lib/strava');

// Strava mengarahkan kembali ke sini dengan ?code=... dan ?state=...
module.exports = async (req, res) => {
  if (s.missingEnv(res)) return;
  const url = new URL(req.url, 'http://localhost');
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookies = s.parseCookies(req);
  const stateCookie = s.serialize(req, s.STATE_COOKIE, '', 0);

  if (url.searchParams.get('error')) {
    s.addCookies(res, [stateCookie]);
    return s.redirect(res, '/?strava=denied');
  }
  if (!code || !state || !cookies[s.STATE_COOKIE] || cookies[s.STATE_COOKIE] !== state) {
    s.addCookies(res, [stateCookie]);
    return s.redirect(res, '/?strava=error');
  }
  try {
    const token = await s.tokenRequest({ grant_type: 'authorization_code', code: code });
    s.addCookies(res, s.tokenCookies(req, token).concat([stateCookie]));
    return s.redirect(res, '/?strava=ok');
  } catch (e) {
    s.addCookies(res, [stateCookie]);
    return s.redirect(res, '/?strava=error');
  }
};
