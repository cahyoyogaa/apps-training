'use strict';

const s = require('../../lib/strava');

// Hapus cookie token Strava dari browser ini.
module.exports = (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return s.json(res, 405, { error: 'Method not allowed' });
  }
  s.clearCookies(req, res);
  return s.json(res, 200, { ok: true });
};
