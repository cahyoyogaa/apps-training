/*
 * Snapshot data latihan per 10 Des 2026 (dari Strava dan COROS).
 * Setelah Strava dihubungkan, daftar aktivitas diganti data langsung.
 * Data COROS (kesiapan, beban, prediksi) tetap dari snapshot ini.
 *
 * PRIVASI: isi file ini masuk ke bundel JavaScript situs dan bisa dibaca publik. Kosongkan isinya
 * kalau situs Anda tidak ingin menampilkan data pribadi ke publik.
 */
export const SNAPSHOT = {
  asOf: '2026-12-10',
  athlete: 'Cahyo',
  // km = jarak (km), sec = waktu bergerak (detik), pace = detik per km, effort = Relative Effort Strava
  activities: [
    { id: '20824763764', name: 'Lunch Trail Run', sport: 'TrailRun', start: '2026-11-01T11:21:56', km: 1.32, sec: 887, elev: 11, pace: 673, gap: null, effort: 4, kcal: 188, hr: null },
    { id: '20863900589', name: 'Morning Run', sport: 'Run', start: '2026-11-05T06:41:54', km: 5.0, sec: 2552, elev: 0, pace: 510, gap: null, effort: 95, kcal: 569, hr: null },
    { id: '20906137686', name: 'Afternoon Run', sport: 'Run', start: '2026-11-08T17:13:10', km: 5.05, sec: 2626, elev: 3, pace: 520, gap: null, effort: 81, kcal: 554, hr: null },
    { id: '21003826116', name: 'Morning Run', sport: 'Run', start: '2026-11-16T07:00:47', km: 5.0, sec: 2397, elev: 0, pace: 479, gap: 474, effort: 66, kcal: 506, hr: 167 },
    { id: '21009028657', name: 'Evening Padel', sport: 'Padel', start: '2026-11-16T18:09:23', km: 0.57, sec: 1235, elev: 0, pace: null, gap: null, effort: 18, kcal: 494, hr: null },
    { id: '21079255600', name: 'Morning Run', sport: 'Run', start: '2026-11-22T06:36:45', km: 12.04, sec: 6436, elev: 35, pace: 534, gap: 527, effort: 176, kcal: 1351, hr: null },
    { id: '21106701733', name: 'Evening Weight Training', sport: 'WeightTraining', start: '2026-11-24T19:10:16', km: 0, sec: 969, elev: 0, pace: null, gap: null, effort: 2, kcal: 112, hr: null },
    { id: '21138468797', name: 'Morning Run', sport: 'Run', start: '2026-11-27T07:02:03', km: 2.11, sec: 1148, elev: 0, pace: 544, gap: 541, effort: 22, kcal: 217, hr: null },
    { id: '21138468780', name: 'Morning Walk', sport: 'Walk', start: '2026-11-27T07:21:25', km: 1.35, sec: 1105, elev: 0, pace: 816, gap: null, effort: 4, kcal: 144, hr: null },
    { id: '21143073902', name: 'Evening Padel', sport: 'Padel', start: '2026-11-27T18:48:41', km: 1.32, sec: 2194, elev: 0, pace: null, gap: null, effort: 9, kcal: 530, hr: null },
    { id: '21159597115', name: 'Morning Run', sport: 'Run', start: '2026-11-29T05:20:07', km: 10.03, sec: 4936, elev: 265, pace: 492, gap: 450, effort: 119, kcal: 1038, hr: null },
    { id: '21160891326', name: 'Morning Swim', sport: 'Swim', start: '2026-11-29T09:20:37', km: 0.18, sec: 283, elev: 0, pace: null, gap: null, effort: 7, kcal: 224, hr: null },
    { id: '21202262603', name: 'Evening Badminton', sport: 'Badminton', start: '2026-12-02T18:38:27', km: 0, sec: 8481, elev: 0, pace: null, gap: null, effort: 43, kcal: 599, hr: null },
    { id: '21236348267', name: 'Morning Trail Run', sport: 'TrailRun', start: '2026-12-05T06:01:49', km: 30.67, sec: 31241, elev: 1697, pace: 1018, gap: 779, effort: 377, kcal: 5250, hr: null }
  ],
  readiness: {
    recovery: { pct: 100, level: 'Fresh', hoursToFull: 0 },
    restingHr: [
      { d: '2026-12-05', v: 62 }, { d: '2026-12-06', v: 64 }, { d: '2026-12-07', v: 63 },
      { d: '2026-12-08', v: 58 }, { d: '2026-12-09', v: 57 }, { d: '2026-12-10', v: 51 }
    ],
    sleep: { d: '2026-12-10', score: 85, asleepMin: 492, deepPct: 22, remPct: 14 }
  },
  // Beban latihan COROS: short = jangka pendek, long = jangka panjang
  load: {
    series: [
      { d: '2026-12-04', short: 52, long: 44, ratio: 1.18, comment: 'Optimized' },
      { d: '2026-12-05', short: 227, long: 51, ratio: 4.45, comment: 'Excessive' },
      { d: '2026-12-06', short: 195, long: 50, ratio: 3.9, comment: 'Excessive' },
      { d: '2026-12-07', short: 167, long: 49, ratio: 3.4, comment: 'Excessive' },
      { d: '2026-12-08', short: 143, long: 48, ratio: 2.97, comment: 'Excessive' },
      { d: '2026-12-09', short: 123, long: 47, ratio: 2.61, comment: 'Excessive' },
      { d: '2026-12-10', short: 105, long: 45, ratio: 2.33, comment: 'Excessive' }
    ]
  },
  prs: [
    { k: '5K', sec: 2070, d: '2026-11-29' },
    { k: '10K', sec: 4818, d: '2026-03-23' },
    { k: '1K', sec: 345, d: '2025-10-05' },
    { k: 'Half marathon', sec: 12001, d: '2025-10-25' }
  ],
  fitness: { vo2max: 47, threshold: '6:49', p5: '33:02', p10: '1:10:35', hm: '2:41:39', fm: '5:49:16' }
};
