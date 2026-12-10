/* Plan lari 12 minggu (5K), mulai Senin 16 Nov 2026, tes 5K Minggu 7 Feb 2027. */
(function () {
  'use strict';

  function D(title, detail, km, type) {
    return { title: title, detail: detail, km: km, type: type };
  }

  var REST = D('Istirahat', 'Pulih. Mobilitas 10–15 menit boleh.', null, 'rest');
  var REST2 = D('Istirahat', 'Boleh kekuatan 20 menit.', null, 'rest');
  var PADEL = D('Padel', 'Santai, maksimal 60–75 menit.', null, 'cross');
  var STR = D('Kekuatan', '20 menit: single-leg squat, glute bridge, calf raise, plank.', null, 'strength');

  function EASY(km) {
    return D('Lari easy', 'HR ≤ 155 bpm, bisa ngobrol. Jalan 1 menit boleh.', km, 'easy');
  }
  function LONG(km) {
    return D('Lari panjang', 'Easy, HR ≤ 155 bpm. Jalan 1 menit tiap 10 menit boleh.', km, 'long');
  }
  function Q(title, detail, km) {
    return D(title, detail, km, 'quality');
  }
  // Senin istirahat, Selasa kualitas, Rabu easy/kekuatan, Kamis padel, Jumat easy, Sabtu istirahat, Minggu lari panjang
  function std(q, e1, e2, l) {
    return [REST, q, e1 ? EASY(e1) : STR, PADEL, EASY(e2), REST2, LONG(l)];
  }

  window.PLAN = {
    start: '2026-11-16',
    target: '5K 35:30–36:30 · tes 7 Feb 2027',
    weeks: [
      { phase: 'Pemanasan', days: [
        D('Lari pembuka', '5 km, sesi awal sebelum plan dimulai.', 5, 'easy'),
        REST, EASY(4), PADEL, REST, STR, LONG(6)
      ] },
      { phase: 'Base', days: std(Q('Fartlek 6×1 menit', '1,5 km pemanasan, 6×(1 menit usaha 5K + 2 menit easy), pendinginan.', 5), 0, 5, 7) },
      { phase: 'Base', days: std(Q('Fartlek 6×2 menit', 'Pemanasan, 6×(2 menit usaha 5K + 2 menit easy), pendinginan.', 5), 3, 4, 8) },
      { phase: 'Pulih + tes', days: std(D('Tes 3K', '1,5 km pemanasan, 3 km usaha penuh, 1,5 km pendinginan. Hasilnya dipakai menghitung ulang pace.', 6, 'test'), 0, 4, 6) },
      { phase: 'Build', days: std(Q('6×400 m', 'Pace 3K, jog 90 detik antar repetisi. Pemanasan dan pendinginan termasuk.', 6), 4, 5, 9) },
      { phase: 'Build', days: std(Q('5×800 m', 'Pace 5K, jog 2 menit antar repetisi.', 7), 4, 5, 10) },
      { phase: 'Build', days: std(Q('Tempo 2×10 menit', 'Nyaman tapi keras, jog 2 menit di antaranya.', 7), 4, 5, 11) },
      { phase: 'Pulih', days: std(Q('6×400 m ringan', 'Santai tapi lincah. Minggu pemulihan.', 5), 3, 4, 7) },
      { phase: 'Spesifik', days: std(Q('5×1000 m', 'Pace 5K, jog 2 menit antar repetisi.', 7.5), 4, 5, 11) },
      { phase: 'Spesifik', days: std(Q('Tempo 25 menit', 'Kontinu di usaha tempo, tanpa jeda.', 8), 4, 5, 12) },
      { phase: 'Asah', days: std(Q('4×1200 m', 'Pace 5K, jog 2:30 antar repetisi.', 8), 4, 5, 10) },
      { phase: 'Taper + tes', days: [
        REST,
        Q('4×400 m pace 5K', 'Pemanasan, 4×400 m jog 90 detik, pendinginan. Asah, jangan sampai capek.', 4),
        REST,
        D('Lari easy + strides', '3 km easy, lalu 4 strides 20 detik. Tidak ada padel minggu ini.', 3, 'easy'),
        REST,
        D('Shakeout', '2 km sangat santai.', 2, 'easy'),
        D('Tes 5K', '1,5 km pemanasan, 5K usaha penuh, 1 km pendinginan.', 7, 'test')
      ] }
    ]
  };
})();
