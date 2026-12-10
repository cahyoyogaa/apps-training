'use strict';

const s = require('../../lib/strava');

// Mulai OAuth: arahkan pengguna ke halaman izin Strava.
module.exports = (req, res) => {
  if (s.missingEnv(res)) return;
  const state = s.randomState();
  s.addCookies(res, [s.serialize(req, s.STATE_COOKIE, state, 600)]);
  const params = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID,
    response_type: 'code',
    redirect_uri: s.baseUrl(req) + '/api/strava/callback',
    approval_prompt: 'auto',
    scope: 'read,activity:read_all',
    state: state
  });
  s.redirect(res, s.STRAVA + '/oauth/authorize?' + params.toString());
};
