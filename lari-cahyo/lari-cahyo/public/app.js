(function () {
  'use strict';

  var PLAN = window.PLAN;
  var SNAP = window.LARI_SNAPSHOT;

  var DAYN = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var DAYL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var MONL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var RUN = { Run: 1, TrailRun: 1, VirtualRun: 1 };
  var RUNTYPES = { easy: 1, long: 1, quality: 1, test: 1 };
  var SPORT = {
    Run: 'Lari', TrailRun: 'Trail run', VirtualRun: 'Lari virtual', Walk: 'Jalan', Hike: 'Hiking', Swim: 'Renang',
    Padel: 'Padel', Badminton: 'Badminton', WeightTraining: 'Kekuatan', Workout: 'Latihan', Ride: 'Sepeda', Yoga: 'Yoga'
  };
  var TAG = {
    rest: { l: 'Istirahat', bg: '#232B26', fg: '#B5C0B9' },
    easy: { l: 'Easy', bg: '#1E3A34', fg: '#7FD1B9' },
    quality: { l: 'Kualitas', bg: '#3B3F1A', fg: '#D9F36B' },
    long: { l: 'Panjang', bg: '#1F3350', fg: '#8FB8FF' },
    cross: { l: 'Padel', bg: '#3A2A1F', fg: '#FFB27A' },
    strength: { l: 'Kekuatan', bg: '#2F2540', fg: '#C9A9FF' },
    test: { l: 'Tes', bg: '#4A2230', fg: '#FF9DB5' },
    done: { l: 'Selesai', bg: '#2A3A1E', fg: '#B5E36B' },
    partial: { l: 'Sebagian', bg: '#3A3018', fg: '#FFD27A' },
    over: { l: 'Lebih', bg: '#2F2540', fg: '#C9A9FF' },
    missed: { l: 'Terlewat', bg: '#4A2230', fg: '#FF9DB5' },
    extra: { l: 'Ekstra', bg: '#2F2540', fg: '#C9A9FF' }
  };
  var LOADWORD = { Excessive: 'Berlebih', Optimized: 'Optimal', Maintaining: 'Terjaga', Performance: 'Performa', Decreasing: 'Menurun', Resuming: 'Mulai lagi' };

  /* ---------- util ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dayDiff(a, b) {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  }
  function mondayOf(d) { return addDays(d, -((d.getDay() + 6) % 7)); }
  function fmt(n, d) { return Number(n).toFixed(d == null ? 1 : d).replace('.', ','); }
  function kmPlan(n) { return n % 1 === 0 ? String(n) : fmt(n, 1); }
  function dur(sec) {
    sec = Math.round(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
  }
  function paceStr(sec) {
    var m = Math.floor(sec / 60), s = Math.round(sec % 60);
    if (s === 60) { m++; s = 0; }
    return m + ':' + pad(s);
  }
  function hm(min) {
    min = ((min % 1440) + 1440) % 1440;
    return pad(Math.floor(min / 60)) + ':' + pad(min % 60);
  }
  function dLabel(d) { return d.getDate() + ' ' + MON[d.getMonth()]; }
  function dLabelS(s) { return dLabel(parseYmd(s.slice(0, 10))); }
  function isRun(a) { return !!RUN[a.sport]; }

  function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* abaikan */ } }
  function load(key, fb) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fb; } catch (e) { return fb; }
  }

  /* ---------- state ---------- */
  function loadSettings() {
    var s = load('lari.settings.v1', {});
    return {
      master: s.master !== false,
      startMin: typeof s.startMin === 'number' ? s.startMin : 360,
      lead: [0, 15, 30].indexOf(s.lead) >= 0 ? s.lead : 15,
      off: Array.isArray(s.off) ? s.off : []
    };
  }
  var settings = loadSettings();
  function saveSettings() { store('lari.settings.v1', settings); }

  var state = {
    tab: 'today', week: null, acts: SNAP.activities.slice(), source: 'snapshot',
    strava: 'unknown', banner: null, flash: null, snoozeUntil: null
  };
  var byDate = {};
  function reindex() {
    byDate = {};
    state.acts.sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    state.acts.forEach(function (a) {
      var d = a.start.slice(0, 10);
      (byDate[d] = byDate[d] || []).push(a);
    });
  }

  /* ---------- plan ---------- */
  var PLAN_START = parseYmd(PLAN.start);
  var PLAN_DAYS = PLAN.weeks.length * 7;
  function planAt(d) {
    var n = dayDiff(PLAN_START, d);
    if (n < 0 || n >= PLAN_DAYS) return null;
    var w = Math.floor(n / 7);
    return { week: w + 1, idx: n % 7, item: PLAN.weeks[w].days[n % 7], phase: PLAN.weeks[w].phase };
  }
  function weekOf(d) {
    var n = dayDiff(PLAN_START, d);
    return n < 0 ? 0 : (n >= PLAN_DAYS ? PLAN.weeks.length + 1 : Math.floor(n / 7) + 1);
  }
  function weekRange(w) {
    var a = addDays(PLAN_START, (w - 1) * 7), b = addDays(a, 6);
    return a.getDate() + (a.getMonth() === b.getMonth() ? '' : ' ' + MON[a.getMonth()]) + '–' + b.getDate() + ' ' + MON[b.getMonth()];
  }
  function weekPlannedKm(w) {
    var t = 0;
    PLAN.weeks[w - 1].days.forEach(function (it) { if (RUNTYPES[it.type] && it.km) t += it.km; });
    return t;
  }
  function runKm(acts) {
    return acts.reduce(function (s, a) { return s + (isRun(a) ? a.km : 0); }, 0);
  }
  function runKmBetween(from, to) {
    var a = ymd(from), b = ymd(to), sum = 0;
    state.acts.forEach(function (x) {
      var d = x.start.slice(0, 10);
      if (d >= a && d <= b && isRun(x)) sum += x.km;
    });
    return sum;
  }
  function nextSessions(from, n, includeFrom) {
    var out = [];
    for (var i = includeFrom ? 0 : 1; out.length < n; i++) {
      var d = addDays(from, i), diff = dayDiff(PLAN_START, d);
      if (diff >= PLAN_DAYS) break;
      if (diff < 0) continue;
      var p = planAt(d);
      if (p && p.item.type !== 'rest') out.push({ date: d, plan: p });
      if (i > 400) break;
    }
    return out;
  }
  function statusFor(d, p) {
    var t = ymd(d), today = ymd(new Date()), acts = byDate[t] || [], it = p.item, key = it.type;
    var rk = runKm(acts);
    if (RUNTYPES[it.type]) {
      if (rk > 0) {
        key = 'done';
        if (it.km && rk < it.km * 0.7) key = 'partial';
        else if (it.km && rk > it.km * 1.4) key = 'over';
      } else if (t < today) { key = 'missed'; }
    } else if (it.type === 'rest' && rk > 0) {
      key = 'extra';
    } else if (it.type === 'cross' && acts.some(function (a) { return a.sport === 'Padel'; })) {
      key = 'done';
    } else if (it.type === 'strength' && acts.some(function (a) { return a.sport === 'WeightTraining'; })) {
      key = 'done';
    }
    var dup = key === it.type && TAG[key].l.toLowerCase() === it.title.toLowerCase();
    return { key: key, tag: TAG[key], show: !dup, acts: acts };
  }
  function actSummary(a) {
    var label = SPORT[a.sport] || a.sport;
    if (isRun(a) || a.sport === 'Walk' || a.sport === 'Hike') return label + ' ' + fmt(a.km, 2) + ' km · ' + dur(a.sec);
    if (a.sport === 'Swim') return label + ' ' + Math.round(a.km * 1000) + ' m · ' + dur(a.sec);
    return label + ' · ' + dur(a.sec);
  }
  function tagHtml(t) {
    return '<span class="tag" style="background:' + t.bg + ';color:' + t.fg + '">' + esc(t.l) + '</span>';
  }

  /* ---------- saran coach (berbasis aturan dari rasio beban COROS) ---------- */
  function projectDate(ls, target) {
    var s = ls.short, l = ls.long, base = parseYmd(ls.d);
    for (var i = 1; i <= 21; i++) {
      s *= 0.855; l *= 0.975;
      if (s / l <= target) return dLabel(addDays(base, i));
    }
    return null;
  }
  function advice(ls) {
    var r = ls.ratio;
    if (r > 1.5) {
      var pd = projectDate(ls, 1.3);
      return {
        level: 'high', title: 'Beban masih berlebih',
        text: 'Rasio beban ' + fmt(r, 2) + ' (jangka pendek ' + ls.short + ' vs jangka panjang ' + ls.long + '). Lari easy HR ≤ 155 atau istirahat dulu; tunda sesi keras dan Tes 3K.' +
          (pd ? ' Perkiraan kasar rasio turun di bawah 1,3 sekitar ' + pd + ' jika tidak ada beban baru.' : '')
      };
    }
    if (r > 1.3) return { level: 'mid', title: 'Beban agak tinggi', text: 'Rasio ' + fmt(r, 2) + '. Boleh lanjut sesuai plan, tetapi jangan tambah volume minggu ini.' };
    if (r >= 0.8) return { level: 'ok', title: 'Beban optimal', text: 'Rasio ' + fmt(r, 2) + '. Ikuti plan sesuai jadwal.' };
    return { level: 'low', title: 'Beban rendah', text: 'Rasio ' + fmt(r, 2) + '. Ada ruang menambah frekuensi lari secara bertahap.' };
  }

  /* ---------- komponen kecil ---------- */
  function stat(label, value, sub) {
    return '<div class="stat"><div class="stat-l">' + esc(label) + '</div><div class="stat-v">' + esc(value) + '</div>' +
      (sub ? '<div class="stat-s">' + esc(sub) + '</div>' : '') + '</div>';
  }
  function sw(on, act, label, extra) {
    return '<button type="button" class="sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') +
      '" aria-label="' + esc(label) + '" data-act="' + act + '"' + (extra || '') + '><span></span></button>';
  }
  function bars(items, label) {
    var max = 0;
    items.forEach(function (i) { if (i.v > max) max = i.v; });
    var cols = items.map(function (i) {
      var h = i.v > 0 && max ? Math.max(4, Math.round(i.v / max * 96)) : 2;
      return '<div class="bar' + (i.cls ? ' ' + i.cls : '') + '"><b>' + esc(i.text) + '</b><i style="height:' + h + 'px"></i></div>';
    }).join('');
    var lbl = items.map(function (i) { return '<span>' + esc(i.label) + '</span>'; }).join('');
    var summary = items.map(function (i) { return i.label + ': ' + i.text; }).join(', ');
    return '<div class="bars" role="img" aria-label="' + esc(label + '. ' + summary) + '">' + cols + '</div><div class="bar-l" aria-hidden="true">' + lbl + '</div>';
  }
  function spark(points, label) {
    var vals = points.map(function (p) { return p.v; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var W = 300, H = 76, span = max - min || 1;
    var xy = points.map(function (p, i) {
      return [10 + i * (W - 20) / Math.max(1, points.length - 1), 18 + (max - p.v) / span * (H - 40)];
    });
    var line = xy.map(function (c) { return c[0].toFixed(1) + ',' + c[1].toFixed(1); }).join(' ');
    var dots = xy.map(function (c, i) {
      var last = i === xy.length - 1;
      return '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (last ? 5 : 3) + '" fill="' + (last ? '#D9F36B' : '#93A099') + '"/>' +
        '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] - 9).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#F2F5F0">' + points[i].v + '</text>';
    }).join('');
    var ticks = xy.map(function (c, i) {
      return '<text x="' + c[0].toFixed(1) + '" y="' + (H + 12) + '" text-anchor="middle" font-size="10" fill="#93A099">' + esc(points[i].label) + '</text>';
    }).join('');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="' + esc(label) + '">' +
      '<polyline points="' + line + '" fill="none" stroke="#3F5A4D" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + dots + ticks + '</svg>';
  }
  function sourceLabel() {
    var snap = 'COROS dan data lama: snapshot ' + dLabelS(SNAP.asOf) + ' ' + SNAP.asOf.slice(0, 4);
    if (state.source === 'strava') return 'Strava langsung · ' + snap;
    return 'Snapshot ' + dLabelS(SNAP.asOf) + ' ' + SNAP.asOf.slice(0, 4) + ' · hubungkan Strava di tab Data untuk data langsung';
  }

  /* ---------- tab: Hari ini ---------- */
  function viewToday() {
    var now = new Date(), t = ymd(now), p = planAt(now);
    var ls = SNAP.load.series[SNAP.load.series.length - 1];
    var adv = advice(ls);
    var out = '';

    out += '<p class="eyebrow">' + esc(DAYL[now.getDay()] + ', ' + now.getDate() + ' ' + MONL[now.getMonth()] + ' ' + now.getFullYear()) + '</p>';
    out += '<h1>Hari ini</h1><p class="src">' + esc(sourceLabel()) + '</p>';
    if (state.flash) out += '<div class="toast" role="status">' + esc(state.flash) + '</div>';

    var stale = dayDiff(parseYmd(ls.d), now) > 2;
    out += '<section class="card adv adv-' + adv.level + '"><p class="label">CATATAN COACH</p><h2>' + esc(adv.title) + '</h2>' +
      '<p class="body">' + esc(adv.text) + '</p>' +
      '<p class="note">Data beban COROS per ' + esc(dLabelS(ls.d)) + '.' + (stale ? ' Data ini sudah lama, perbarui snapshot sebelum dipakai.' : '') + '</p></section>';

    // sesi hari ini
    out += '<section class="card">';
    if (p) {
      var st = statusFor(now, p), it = p.item;
      out += '<div class="row-between"><p class="label acc">SESI HARI INI · MINGGU ' + p.week + '</p>' + (st.show ? tagHtml(st.tag) : '') + '</div>';
      out += '<h2 style="margin-top:8px">' + esc(it.title) + (it.km ? ' · ' + kmPlan(it.km) + ' km' : '') + '</h2>';
      out += '<p class="body">' + esc(it.detail) + '</p>';
      if (st.acts.length) {
        out += '<p class="day-a">' + st.acts.map(function (a) { return esc(actSummary(a)); }).join('<br>') + '</p>';
      }
    } else if (dayDiff(PLAN_START, now) < 0) {
      out += '<p class="label">PLAN</p><h2 style="margin-top:8px">Plan mulai ' + esc(dLabel(PLAN_START)) + '</h2>';
    } else {
      out += '<p class="label">PLAN</p><h2 style="margin-top:8px">Plan 12 minggu selesai</h2><p class="body">Lihat hasil di tab Plan dan Data.</p>';
    }
    var nx = nextSessions(now, 1, false)[0];
    if (nx) {
      out += '<p class="note">Berikutnya: ' + esc(DAYL[nx.date.getDay()] + ' ' + dLabel(nx.date) + ' · ' + nx.plan.item.title + (nx.plan.item.km ? ' ' + kmPlan(nx.plan.item.km) + ' km' : '')) + '</p>';
    }
    out += '<div class="btns"><button type="button" class="btn primary" data-act="tab" data-tab="plan">Lihat plan</button>' +
      '<button type="button" class="btn" data-act="test">Uji alarm</button></div></section>';

    // lari terakhir
    var last = null;
    state.acts.some(function (a) { if (isRun(a)) { last = a; return true; } return false; });
    if (last) {
      out += '<section class="card"><div class="row-between"><p class="label">LARI TERAKHIR</p><span class="sub">' + esc(dLabelS(last.start) + ' · ' + last.start.slice(11, 16)) + '</span></div>';
      out += '<h2 style="margin-top:8px">' + esc(last.name) + '</h2>';
      out += '<div class="big"><b>' + esc(fmt(last.km, 2)) + '</b><span>km</span></div>';
      var cells = [stat('Waktu', dur(last.sec))];
      if (last.pace) cells.push(stat('Pace /km', paceStr(last.pace)));
      if (last.hr) cells.push(stat('HR rata²', String(last.hr)));
      if (last.elev) cells.push(stat('Naik', Math.round(last.elev) + ' m'));
      if (last.effort != null && cells.length < 4) cells.push(stat('Effort', String(last.effort)));
      out += '<div class="grid4">' + cells.join('') + '</div></section>';
    }

    // kesiapan
    var rd = SNAP.readiness, rhr = rd.restingHr, rl = rhr[rhr.length - 1], sl = rd.sleep;
    out += '<section class="card"><p class="label">KESIAPAN · COROS</p><div class="grid2">' +
      stat('Recovery', rd.recovery.pct + '%', rd.recovery.level + (rd.recovery.hoursToFull ? ' · pulih ±' + rd.recovery.hoursToFull + ' jam' : ' · pulih penuh')) +
      stat('HR istirahat', rl.v + ' bpm', 'Puncak ' + Math.max.apply(null, rhr.map(function (x) { return x.v; })) + ' bpm pada 6 hari terakhir') +
      stat('Rasio beban', fmt(ls.ratio, 2), (LOADWORD[ls.comment] || ls.comment) + ' · ' + ls.short + ' / ' + ls.long) +
      stat('Tidur', Math.floor(sl.asleepMin / 60) + 'j ' + pad(sl.asleepMin % 60) + 'm', 'Skor ' + sl.score + ' · deep ' + sl.deepPct + '%') +
      '</div></section>';

    // minggu ini
    if (p) {
      var ws = addDays(PLAN_START, (p.week - 1) * 7), we = addDays(ws, 6);
      var planned = weekPlannedKm(p.week), done = runKmBetween(ws, we);
      var sessions = 0, doneS = 0;
      PLAN.weeks[p.week - 1].days.forEach(function (it, i) {
        if (!RUNTYPES[it.type]) return;
        sessions++;
        if (runKm(byDate[ymd(addDays(ws, i))] || []) > 0) doneS++;
      });
      var pct = planned ? Math.min(100, Math.round(done / planned * 100)) : 0;
      out += '<section class="card"><div class="row-between"><p class="label">MINGGU ' + p.week + ' · ' + esc(p.phase.toUpperCase()) + '</p>' +
        '<b style="font-size:13px">' + esc(fmt(done, 1)) + ' / ' + esc(fmt(planned, 1)) + ' km</b></div>' +
        '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Progres jarak minggu ini"><i style="width:' + pct + '%"></i></div>' +
        '<p class="sub" style="margin-top:8px">' + doneS + ' dari ' + sessions + ' sesi lari terjadwal selesai · ' + esc(weekRange(p.week)) + '</p></section>';
    }
    return out;
  }

  /* ---------- tab: Plan ---------- */
  function dayRow(d, p, todayStr) {
    var st = statusFor(d, p), it = p.item, t = ymd(d);
    var actual = '';
    if (st.acts.length && t <= todayStr) {
      actual = '<div class="day-a">' + st.acts.map(function (a) { return esc(actSummary(a)); }).join('<br>') + '</div>';
    }
    var cls = 'day' + (t === todayStr ? ' today' : '') + (t < todayStr ? ' past' : '');
    return '<div class="' + cls + '"><div class="day-d"><b>' + DAYN[p.idx] + '</b><span>' + esc(dLabel(d)) + '</span></div>' +
      '<div class="day-m"><div class="day-t"><span>' + esc(it.title) + '</span>' + (st.show ? tagHtml(st.tag) : '') + '</div>' +
      '<div class="day-x">' + esc(it.detail) + '</div>' + actual + '</div>' +
      '<div class="day-k">' + (it.km ? esc(kmPlan(it.km)) + ' km' : '') + '</div></div>';
  }
  function viewPlan() {
    var now = new Date(), todayStr = ymd(now), cur = weekOf(now);
    var sel = state.week || (cur >= 1 && cur <= PLAN.weeks.length ? cur : 1);
    var out = '<p class="eyebrow">Target: ' + esc(PLAN.target) + '</p><h1>Plan 12 minggu</h1>';
    out += '<div class="chips" role="group" aria-label="Pilih minggu">';
    for (var n = 1; n <= PLAN.weeks.length; n++) {
      out += '<button type="button" class="chip' + (n === sel ? ' on' : '') + (n === cur ? ' now' : '') + '" data-act="week" data-week="' + n +
        '" aria-pressed="' + (n === sel ? 'true' : 'false') + '" aria-label="Minggu ' + n + (n === cur ? ' (minggu ini)' : '') + '">M' + n + '</button>';
    }
    out += '</div>';
    var ws = addDays(PLAN_START, (sel - 1) * 7), we = addDays(ws, 6);
    var actualKm = runKmBetween(ws, we);
    out += '<div class="row-between" style="margin:8px 0 12px"><div><h2>Minggu ' + sel + '</h2><div class="sub">' + esc(weekRange(sel)) + ' · ' + esc(PLAN.weeks[sel - 1].phase) + '</div></div>' +
      '<div style="text-align:right"><div style="font-size:22px;font-weight:800">' + esc(fmt(weekPlannedKm(sel), 1)) + '</div><div class="sub">km rencana' + (ymd(ws) <= todayStr ? ' · aktual ' + esc(fmt(actualKm, 1)) : '') + '</div></div></div>';
    for (var i = 0; i < 7; i++) {
      var d = addDays(ws, i);
      out += dayRow(d, planAt(d), todayStr);
    }
    out += '<p class="note">Pace dihitung ulang setelah Tes 3K di Minggu 4. Sampai saat itu patokan utama adalah usaha dan HR. Tes digeser bila rasio beban COROS di atas 1,3.</p>';
    return out;
  }

  /* ---------- tab: Data ---------- */
  function stravaCard() {
    var s = state.strava, out = '<section class="card"><p class="label">STRAVA</p>';
    if (s === 'connected') {
      out += '<p class="body">Terhubung. ' + state.acts.length + ' aktivitas dalam 12 minggu terakhir dimuat langsung.</p>' +
        '<div class="btns"><button type="button" class="btn" data-act="reload">Muat ulang</button><button type="button" class="btn dim" data-act="disconnect">Putuskan</button></div>';
    } else if (s === 'disconnected') {
      out += '<p class="body">Hubungkan Strava agar aktivitas terbaru tampil otomatis. Token hanya disimpan di cookie browser Anda.</p>' +
        '<div class="btns"><a class="btn primary" href="/api/strava/login">Hubungkan Strava</a></div>';
    } else if (s === 'error') {
      out += '<p class="body">Strava belum bisa dipakai. Cek variabel STRAVA_CLIENT_ID dan STRAVA_CLIENT_SECRET di Vercel, lalu deploy ulang.</p>' +
        '<div class="btns"><button type="button" class="btn" data-act="reload">Coba lagi</button></div>';
    } else if (s === 'unavailable') {
      out += '<p class="body">Mode snapshot: fungsi server (/api) tidak tersedia di sini. Setelah di-deploy ke Vercel, tombol hubungkan Strava muncul.</p>';
    } else {
      out += '<p class="body">Memeriksa koneksi Strava…</p>';
    }
    return out + '</section>';
  }
  function viewData() {
    var out = '<p class="eyebrow">Strava dan COROS</p><h1>Data latihan</h1><p class="src">' + esc(sourceLabel()) + '</p>';
    if (state.flash) out += '<div class="toast" role="status">' + esc(state.flash) + '</div>';
    out += stravaCard();

    // aktivitas terbaru
    var recent = state.acts.slice(0, 10).map(function (a) {
      var meta = esc(dLabelS(a.start) + ' · ' + actSummary(a));
      var extra = [];
      if (a.pace && isRun(a)) extra.push(paceStr(a.pace) + ' /km');
      if (a.elev && a.elev >= 50) extra.push('+' + Math.round(a.elev) + ' m');
      return '<li class="act"><div><div class="act-n">' + esc(a.name) + '</div><div class="act-s">' + meta + '</div></div>' +
        '<div class="act-e">' + (extra.length ? esc(extra.join(' · ')) + '<br>' : '') + (a.effort != null ? 'Effort ' + esc(a.effort) : '') + '</div></li>';
    }).join('');
    out += '<section class="card"><p class="label">AKTIVITAS TERBARU</p><ul class="acts">' + recent + '</ul></section>';

    // volume mingguan
    var cur = mondayOf(new Date()), vol = [];
    for (var i = 7; i >= 0; i--) {
      var ws = addDays(cur, -7 * i), km = runKmBetween(ws, addDays(ws, 6));
      vol.push({ v: km, text: km > 0 ? fmt(km, 1) : '0', label: ws.getDate() + '/' + (ws.getMonth() + 1), cls: i === 0 ? 'cur' : '' });
    }
    out += '<section class="card"><p class="label">VOLUME LARI MINGGUAN (KM)</p>' + bars(vol, 'Volume lari per minggu dalam km') +
      '<p class="note">Minggu paling kanan adalah minggu berjalan. Lari dan trail run dihitung.</p></section>';

    // beban latihan
    var series = SNAP.load.series, ls = series[series.length - 1];
    var lb = series.map(function (s) {
      var dd = parseYmd(s.d);
      return { v: s.short, text: String(s.short), label: dd.getDate() + '/' + (dd.getMonth() + 1), cls: s.ratio > 1.5 ? 'hot' : 'cur' };
    });
    out += '<section class="card"><p class="label">BEBAN LATIHAN JANGKA PENDEK (COROS)</p>' + bars(lb, 'Beban jangka pendek harian') +
      '<div class="grid3">' + stat('Jangka pendek', String(ls.short)) + stat('Jangka panjang', String(ls.long)) + stat('Rasio', fmt(ls.ratio, 2), LOADWORD[ls.comment] || ls.comment) + '</div>' +
      '<p class="note">Merah muda = rasio di atas 1,5. Lonjakan 5 Des berasal dari trail run 30,67 km dengan naik 1.697 m.</p></section>';

    // HR istirahat
    var rh = SNAP.readiness.restingHr.map(function (x) { return { v: x.v, label: dLabelS(x.d) }; });
    out += '<section class="card"><p class="label">HR ISTIRAHAT (BPM)</p>' + spark(rh, 'Tren HR istirahat enam hari terakhir') + '</section>';

    // rekor
    var todayD = new Date();
    out += '<section class="card" style="padding-bottom:6px"><p class="label">REKOR PRIBADI (STRAVA)</p>' + SNAP.prs.map(function (r) {
      var fresh = dayDiff(parseYmd(r.d), todayD) <= 30;
      return '<div class="pr"><b>' + esc(r.k) + '</b><em>' + esc(dur(r.sec)) + ' <span>· ' + esc(dLabelS(r.d) + ' ' + r.d.slice(0, 4)) + '</span>' + (fresh ? ' ' + tagHtml(TAG.done).replace('Selesai', 'Baru') : '') + '</em></div>';
    }).join('') + '</section>';

    // prediksi
    var f = SNAP.fitness;
    out += '<section class="card"><p class="label">PREDIKSI COROS</p><div class="grid3">' +
      stat('VO2max', String(f.vo2max)) + stat('Threshold', f.threshold, '/km') + stat('5K', f.p5) + stat('10K', f.p10) + stat('Half', f.hm) + stat('Maraton', f.fm) +
      '</div><p class="note">Prediksi perangkat, bukan hasil lomba.</p></section>';
    return out;
  }

  /* ---------- kalender (.ics) ---------- */
  function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsFold(line) {
    var enc = new TextEncoder(), out = [], cur = '', curBytes = 0, limit = 73;
    Array.from(line).forEach(function (ch) {
      var b = enc.encode(ch).length;
      if (curBytes + b > limit) { out.push(cur); cur = ' ' + ch; curBytes = 1 + b; limit = 73; } else { cur += ch; curBytes += b; }
    });
    out.push(cur);
    return out.join('\r\n');
  }
  function stamp(d, min) { return ymd(d).replace(/-/g, '') + 'T' + pad(Math.floor(min / 60)) + pad(min % 60) + '00'; }
  function sessionMinutes(it) {
    if (it.type === 'cross') return 75;
    if (it.type === 'strength') return 20;
    return Math.max(30, Math.round((it.km || 3) * 9.5));
  }
  function icsSessions() {
    var out = [], today = new Date(), nowMin = today.getHours() * 60 + today.getMinutes();
    for (var i = 0; i < PLAN_DAYS; i++) {
      var d = addDays(PLAN_START, i);
      if (ymd(d) < ymd(today)) continue;
      if (ymd(d) === ymd(today) && nowMin >= settings.startMin) continue;
      var p = planAt(d);
      if (p.item.type === 'rest' || settings.off.indexOf(ymd(d)) >= 0) continue;
      out.push({ date: d, plan: p });
    }
    return out;
  }
  function buildICS() {
    var now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lari Cahyo//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Plan Lari', 'X-WR-TIMEZONE:Asia/Jakarta',
      'BEGIN:VTIMEZONE', 'TZID:Asia/Jakarta', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:WIB', 'END:STANDARD', 'END:VTIMEZONE'];
    icsSessions().forEach(function (s) {
      var it = s.plan.item, title = it.title + (it.km ? ' ' + kmPlan(it.km) + ' km' : '');
      var start = settings.startMin, end = start + sessionMinutes(it);
      L.push('BEGIN:VEVENT', 'UID:lari-' + ymd(s.date).replace(/-/g, '') + '@lari-cahyo', 'DTSTAMP:' + now,
        'DTSTART;TZID=Asia/Jakarta:' + stamp(s.date, start), 'DTEND;TZID=Asia/Jakarta:' + stamp(s.date, end),
        'SUMMARY:' + icsEscape(title), 'DESCRIPTION:' + icsEscape(it.detail + ' (Minggu ' + s.plan.week + ', ' + s.plan.phase + ')'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(title), 'TRIGGER:' + (settings.lead ? '-PT' + settings.lead + 'M' : 'PT0S'), 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(icsFold).join('\r\n') + '\r\n';
  }
  function downloadICS() {
    var blob = new Blob([buildICS()], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'plan-lari.ics';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  /* ---------- notifikasi ---------- */
  function notifState() {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  }
  function requestNotif() {
    if (typeof Notification === 'undefined') return;
    var done = function () { render(); };
    try {
      var r = Notification.requestPermission(done);
      if (r && r.then) r.then(done);
    } catch (e) { done(); }
  }
  function systemNotify(title, body) {
    if (notifState() !== 'granted') return;
    var opts = { body: body, icon: '/icons/icon-192.png', tag: 'lari-alarm' };
    var fallback = function () { try { new Notification(title, opts); } catch (e) { /* abaikan */ } };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.showNotification(title, opts); else fallback(); }).catch(fallback);
    } else { fallback(); }
  }
  function fireAlarm(isTest) {
    var now = new Date(), p = planAt(now), target = null;
    if (p && p.item.type !== 'rest') target = { date: now, plan: p };
    else target = nextSessions(now, 1, false)[0] || null;
    var title = isTest ? 'Uji alarm' : 'Waktunya latihan', heading, text;
    if (target) {
      var it = target.plan.item;
      heading = it.title + (it.km ? ' ' + kmPlan(it.km) + ' km' : '');
      text = (ymd(target.date) === ymd(now) ? 'Hari ini' : DAYL[target.date.getDay()] + ' ' + dLabel(target.date)) + ' · mulai ' + hm(settings.startMin) + '. ' + it.detail;
    } else { heading = 'Tidak ada sesi terjadwal'; text = 'Plan 12 minggu sudah selesai.'; }
    state.banner = { title: title, heading: heading, text: text };
    renderBanner();
    systemNotify(heading, text);
  }
  function checkAlarm() {
    if (!settings.master) return;
    var now = new Date(), t = ymd(now), nowMin = now.getHours() * 60 + now.getMinutes();
    if (state.snoozeUntil && now.getTime() >= state.snoozeUntil) { state.snoozeUntil = null; fireAlarm(false); return; }
    var p = planAt(now);
    if (!p || p.item.type === 'rest' || settings.off.indexOf(t) >= 0) return;
    if (RUNTYPES[p.item.type] && runKm(byDate[t] || []) > 0) return;
    if ((load('lari.fired', {}) || {}).date === t) return;
    var am = settings.startMin - settings.lead;
    if (nowMin >= am && nowMin < am + 120) { store('lari.fired', { date: t }); fireAlarm(false); }
  }
  function renderBanner() {
    var root = document.getElementById('banner-root');
    var b = state.banner;
    if (!b) { root.innerHTML = ''; return; }
    root.innerHTML = '<div class="banner" role="alert"><div class="hd"><span class="ic"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/></svg></span>' +
      '<span>LARI CAHYO · ' + esc(b.title.toUpperCase()) + '</span></div><div class="tt">' + esc(b.heading) + '</div><div class="tx">' + esc(b.text) + '</div>' +
      '<div class="btns"><button type="button" class="btn primary" data-act="banner-close">Mulai</button><button type="button" class="btn dim" data-act="banner-snooze">Tunda 10 mnt</button><button type="button" class="btn" data-act="banner-close" style="flex:0 0 auto">Tutup</button></div></div>';
  }

  /* ---------- tab: Alarm ---------- */
  function viewAlarm() {
    var am = settings.startMin - settings.lead, on = settings.master;
    var out = '<p class="eyebrow">Pengingat sebelum latihan</p><h1>Alarm</h1>';
    out += '<section class="card tight"><div class="set"><div><b>Alarm latihan</b><small>Ingatkan di hari ada sesi</small></div>' + sw(on, 'master', 'Alarm latihan') + '</div>' +
      '<div class="set"><div><b>Jam mulai latihan</b><small>Langkah 15 menit</small></div><div class="step"><button type="button" data-act="minus" aria-label="Kurangi 15 menit">−</button><output aria-live="polite">' + hm(settings.startMin) + '</output><button type="button" data-act="plus" aria-label="Tambah 15 menit">+</button></div></div>' +
      '<div style="padding:12px 0 14px"><b style="font-size:16px;font-weight:600">Ingatkan sebelumnya</b><div class="seg" role="group" aria-label="Waktu pengingat">' +
      [0, 15, 30].map(function (m) { return '<button type="button" class="' + (settings.lead === m ? 'on' : '') + '" data-act="lead" data-lead="' + m + '" aria-pressed="' + (settings.lead === m) + '">' + (m ? m + ' menit' : 'Tepat waktu') + '</button>'; }).join('') +
      '</div></div></section>';

    if (state.snoozeUntil) out += '<div class="snz">Ditunda 10 menit · alarm berikutnya ' + hm(new Date(state.snoozeUntil).getHours() * 60 + new Date(state.snoozeUntil).getMinutes()) + '.</div>';

    var nowD = new Date();
    var ups = nextSessions(nowD, 7, nowD.getHours() * 60 + nowD.getMinutes() < settings.startMin);
    out += '<p class="label" style="margin:4px 0 8px">SESI MENDATANG</p><section class="card tight' + (on ? '' : ' off') + '">';
    if (!ups.length) out += '<div class="set"><div><b>Tidak ada sesi</b></div></div>';
    ups.forEach(function (s) {
      var it = s.plan.item, t = ymd(s.date), enabled = on && settings.off.indexOf(t) < 0;
      out += '<div class="set"><div style="min-width:0"><b style="font-size:15px">' + esc(it.title + (it.km ? ' ' + kmPlan(it.km) + ' km' : '')) + '</b><small>' +
        esc(DAYN[s.plan.idx] + ' ' + dLabel(s.date) + ' · alarm ' + hm(am) + ' · mulai ' + hm(settings.startMin)) + '</small></div>' +
        sw(enabled, 'day', it.title + ' ' + dLabel(s.date), ' data-date="' + t + '"') + '</div>';
    });
    out += '</section>';

    var count = icsSessions().length, ns = notifState();
    out += '<section class="card"><p class="label acc">ALARM PALING ANDAL</p><h2 style="margin-top:6px">Tambahkan ke Kalender</h2>' +
      '<p class="body">Unduh file .ics, buka di iPhone, lalu pilih "Tambahkan Semua". ' + count + ' sesi sampai ' + esc(dLabel(addDays(PLAN_START, PLAN_DAYS - 1))) + ' akan punya pengingat dari Kalender, bahkan saat app ditutup.</p>' +
      '<div class="btns"><button type="button" class="btn primary block" data-act="ics"' + (count ? '' : ' disabled') + '>Unduh jadwal (.ics)</button></div>' +
      '<p class="note">Kalau unduhan tidak terbuka dari app di Home Screen, buka situs ini di tab Safari lalu unduh dari sana.</p></section>';

    out += '<section class="card"><p class="label">NOTIFIKASI DI APP</p>';
    if (ns === 'unsupported') out += '<p class="body">Browser ini belum mendukung notifikasi web. Pakai Kalender (.ics).</p>';
    else if (ns === 'granted') out += '<p class="body">Diizinkan. Notifikasi muncul hanya saat app terbuka atau aktif di latar belakang.</p>';
    else if (ns === 'denied') out += '<p class="body">Diblokir di pengaturan browser. Aktifkan lewat pengaturan situs, atau pakai Kalender (.ics).</p>';
    else out += '<p class="body">Izinkan agar alarm juga muncul sebagai notifikasi sistem saat app terbuka. Di iPhone, tambahkan app ke Home Screen dulu.</p>' +
      '<div class="btns"><button type="button" class="btn" data-act="notif">Izinkan notifikasi</button></div>';
    out += '<div class="btns"><button type="button" class="btn primary block" data-act="test">Uji notifikasi sekarang</button></div></section>';
    return out;
  }

  /* ---------- render + events ---------- */
  var view = document.getElementById('view');
  function render(resetScroll) {
    var html;
    if (state.tab === 'plan') html = viewPlan();
    else if (state.tab === 'data') html = viewData();
    else if (state.tab === 'alarm') html = viewAlarm();
    else html = viewToday();
    view.innerHTML = html;
    var btns = document.querySelectorAll('#tabbar button');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === state.tab;
      btns[i].classList.toggle('on', on);
      if (on) btns[i].setAttribute('aria-current', 'page'); else btns[i].removeAttribute('aria-current');
    }
    renderBanner();
    if (resetScroll) window.scrollTo(0, 0);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    switch (act) {
      case 'tab': state.tab = el.getAttribute('data-tab'); state.flash = null; render(true); break;
      case 'week': state.week = +el.getAttribute('data-week'); render(); break;
      case 'master': settings.master = !settings.master; saveSettings(); render(); break;
      case 'minus': settings.startMin = Math.max(300, settings.startMin - 15); saveSettings(); render(); break;
      case 'plus': settings.startMin = Math.min(1260, settings.startMin + 15); saveSettings(); render(); break;
      case 'lead': settings.lead = +el.getAttribute('data-lead'); saveSettings(); render(); break;
      case 'day':
        var dt = el.getAttribute('data-date'), ix = settings.off.indexOf(dt);
        if (ix >= 0) settings.off.splice(ix, 1); else settings.off.push(dt);
        saveSettings(); render(); break;
      case 'test': fireAlarm(true); break;
      case 'ics': downloadICS(); break;
      case 'notif': requestNotif(); break;
      case 'banner-close': state.banner = null; renderBanner(); break;
      case 'banner-snooze': state.banner = null; state.snoozeUntil = Date.now() + 10 * 60 * 1000; renderBanner(); render(); break;
      case 'reload': loadStrava(); break;
      case 'disconnect':
        fetch('/api/strava/disconnect', { method: 'POST', credentials: 'same-origin' }).then(function () {
          state.acts = SNAP.activities.slice(); state.source = 'snapshot'; state.strava = 'disconnected'; reindex(); render();
        }).catch(function () { /* abaikan */ });
        break;
    }
  });

  /* ---------- Strava langsung ---------- */
  function loadStrava() {
    fetch('/api/strava/activities?days=84', { credentials: 'same-origin' }).then(function (r) {
      var ct = r.headers.get('content-type') || '';
      if (ct.indexOf('application/json') < 0) { state.strava = 'unavailable'; return null; }
      if (r.status === 401) { state.strava = 'disconnected'; return null; }
      if (!r.ok) { state.strava = 'error'; return null; }
      return r.json();
    }).then(function (j) {
      if (j && j.connected && Array.isArray(j.activities)) {
        state.acts = j.activities; state.source = 'strava'; state.strava = 'connected'; reindex();
      }
      render();
    }).catch(function () { state.strava = 'unavailable'; render(); });
  }

  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(function () { /* abaikan */ });
    }
  }

  function init() {
    reindex();
    var q = new URLSearchParams(location.search), sv = q.get('strava');
    if (sv) {
      state.flash = sv === 'ok' ? 'Strava terhubung.' : (sv === 'denied' ? 'Izin Strava ditolak.' : 'Gagal menghubungkan Strava.');
      if (sv === 'ok') state.tab = 'data';
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* abaikan */ }
    }
    render(true);
    registerSW();
    loadStrava();
    setInterval(checkAlarm, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkAlarm(); });
    checkAlarm();
  }
  init();
})();
