'use strict';

const s = require('../../lib/strava');

// Daftar aktivitas Strava dalam N hari terakhir (default 84 = 12 minggu), sudah dinormalisasi untuk app.
module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return s.json(res, 405, { error: 'Method not allowed' });
  }
  if (s.missingEnv(res)) return;
  try {
    const token = await s.getAccessToken(req, res);
    if (!token) return s.json(res, 401, { connected: false });

    const url = new URL(req.url, 'http://localhost');
    const days = Math.min(120, Math.max(7, parseInt(url.searchParams.get('days') || '84', 10) || 84));
    const after = Math.floor(Date.now() / 1000) - days * 86400;

    let all = [];
    for (let page = 1; page <= 3; page++) {
      const r = await fetch(s.STRAVA + '/api/v3/athlete/activities?after=' + after + '&per_page=100&page=' + page, {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (r.status === 401) { s.clearCookies(req, res); return s.json(res, 401, { connected: false }); }
      if (!r.ok) return s.json(res, 502, { error: 'Strava ' + r.status });
      const list = await r.json();
      all = all.concat(list);
      if (list.length < 100) break;
    }
    return s.json(res, 200, { connected: true, activities: all.map(s.normalize) });
  } catch (e) {
    return s.json(res, 502, { error: 'Gagal menghubungi Strava' });
  }
};
