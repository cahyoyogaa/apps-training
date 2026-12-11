import { PLAN } from './plan.js';
import { DAYL, MON, addDays, dLabel, dayDiff, dur, fmt, hm, kmPlan, pad, parseYmd, ymd } from './util.js';

export const RUN = { Run: 1, TrailRun: 1, VirtualRun: 1 };
export const RUNTYPES = { easy: 1, long: 1, quality: 1, test: 1 };
export const SPORT = {
  Run: 'Lari', TrailRun: 'Trail run', VirtualRun: 'Lari virtual', Walk: 'Jalan', Hike: 'Hiking', Swim: 'Renang',
  Padel: 'Padel', Badminton: 'Badminton', WeightTraining: 'Kekuatan', Workout: 'Latihan', Ride: 'Sepeda', Yoga: 'Yoga'
};
export const TAG = {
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
  extra: { l: 'Ekstra', bg: '#2F2540', fg: '#C9A9FF' },
  fresh: { l: 'Baru', bg: '#2A3A1E', fg: '#B5E36B' }
};
export const LOADWORD = {
  Excessive: 'Berlebih', Optimized: 'Optimal', Maintaining: 'Terjaga',
  Performance: 'Performa', Decreasing: 'Menurun', Resuming: 'Mulai lagi'
};

export const PLAN_START = parseYmd(PLAN.start);
export const PLAN_DAYS = PLAN.weeks.length * 7;

/* ---------- aktivitas ---------- */
export function isRun(a) {
  return !!RUN[a.sport];
}
export function sortActs(acts) {
  return acts.slice().sort((a, b) => (a.start < b.start ? 1 : -1));
}
export function indexByDate(acts) {
  const m = {};
  acts.forEach((a) => {
    const d = a.start.slice(0, 10);
    (m[d] = m[d] || []).push(a);
  });
  return m;
}
export function runKm(list) {
  return list.reduce((s, a) => s + (isRun(a) ? a.km : 0), 0);
}
export function runKmBetween(acts, from, to) {
  const a = ymd(from);
  const b = ymd(to);
  let sum = 0;
  acts.forEach((x) => {
    const d = x.start.slice(0, 10);
    if (d >= a && d <= b && isRun(x)) sum += x.km;
  });
  return sum;
}
export function actSummary(a) {
  const label = SPORT[a.sport] || a.sport;
  if (isRun(a) || a.sport === 'Walk' || a.sport === 'Hike') return label + ' ' + fmt(a.km, 2) + ' km · ' + dur(a.sec);
  if (a.sport === 'Swim') return label + ' ' + Math.round(a.km * 1000) + ' m · ' + dur(a.sec);
  return label + ' · ' + dur(a.sec);
}

/* ---------- plan ---------- */
export function planAt(d) {
  const n = dayDiff(PLAN_START, d);
  if (n < 0 || n >= PLAN_DAYS) return null;
  const w = Math.floor(n / 7);
  return { week: w + 1, idx: n % 7, item: PLAN.weeks[w].days[n % 7], phase: PLAN.weeks[w].phase };
}
export function weekOf(d) {
  const n = dayDiff(PLAN_START, d);
  return n < 0 ? 0 : n >= PLAN_DAYS ? PLAN.weeks.length + 1 : Math.floor(n / 7) + 1;
}
export function weekRange(w) {
  const a = addDays(PLAN_START, (w - 1) * 7);
  const b = addDays(a, 6);
  return a.getDate() + (a.getMonth() === b.getMonth() ? '' : ' ' + MON[a.getMonth()]) + '–' + b.getDate() + ' ' + MON[b.getMonth()];
}
export function weekPlannedKm(w) {
  let t = 0;
  PLAN.weeks[w - 1].days.forEach((it) => {
    if (RUNTYPES[it.type] && it.km) t += it.km;
  });
  return t;
}
export function nextSessions(from, n, includeFrom) {
  const out = [];
  for (let i = includeFrom ? 0 : 1; out.length < n && i <= 400; i++) {
    const d = addDays(from, i);
    const diff = dayDiff(PLAN_START, d);
    if (diff >= PLAN_DAYS) break;
    if (diff < 0) continue;
    const p = planAt(d);
    if (p && p.item.type !== 'rest') out.push({ date: d, plan: p });
  }
  return out;
}
export function sessionTitle(it) {
  return it.title + (it.km ? ' ' + kmPlan(it.km) + ' km' : '');
}
export function statusFor(d, p, byDate, todayStr) {
  const t = ymd(d);
  const acts = byDate[t] || [];
  const it = p.item;
  const rk = runKm(acts);
  let key = it.type;
  if (RUNTYPES[it.type]) {
    if (rk > 0) {
      key = 'done';
      if (it.km && rk < it.km * 0.7) key = 'partial';
      else if (it.km && rk > it.km * 1.4) key = 'over';
    } else if (t < todayStr) {
      key = 'missed';
    }
  } else if (it.type === 'rest' && rk > 0) {
    key = 'extra';
  } else if (it.type === 'cross' && acts.some((a) => a.sport === 'Padel')) {
    key = 'done';
  } else if (it.type === 'strength' && acts.some((a) => a.sport === 'WeightTraining')) {
    key = 'done';
  }
  const dup = key === it.type && TAG[key].l.toLowerCase() === it.title.toLowerCase();
  return { key, tag: TAG[key], show: !dup, acts };
}

/* ---------- saran coach (berbasis aturan dari rasio beban COROS) ---------- */
export function projectDate(ls, target) {
  let s = ls.short;
  let l = ls.long;
  const base = parseYmd(ls.d);
  for (let i = 1; i <= 21; i++) {
    s *= 0.855;
    l *= 0.975;
    if (s / l <= target) return dLabel(addDays(base, i));
  }
  return null;
}
export function advice(ls) {
  const r = ls.ratio;
  if (r > 1.5) {
    const pd = projectDate(ls, 1.3);
    return {
      level: 'high',
      title: 'Beban masih berlebih',
      text:
        'Rasio beban ' + fmt(r, 2) + ' (jangka pendek ' + ls.short + ' vs jangka panjang ' + ls.long +
        '). Lari easy HR ≤ 155 atau istirahat dulu; tunda sesi keras dan Tes 3K.' +
        (pd ? ' Perkiraan kasar rasio turun di bawah 1,3 sekitar ' + pd + ' jika tidak ada beban baru.' : '')
    };
  }
  if (r > 1.3) return { level: 'mid', title: 'Beban agak tinggi', text: 'Rasio ' + fmt(r, 2) + '. Boleh lanjut sesuai plan, tetapi jangan tambah volume minggu ini.' };
  if (r >= 0.8) return { level: 'ok', title: 'Beban optimal', text: 'Rasio ' + fmt(r, 2) + '. Ikuti plan sesuai jadwal.' };
  return { level: 'low', title: 'Beban rendah', text: 'Rasio ' + fmt(r, 2) + '. Ada ruang menambah frekuensi lari secara bertahap.' };
}

/* ---------- alarm ---------- */
export function shouldFire(now, settings, byDate, firedDate) {
  if (!settings.master) return false;
  const t = ymd(now);
  const p = planAt(now);
  if (!p || p.item.type === 'rest' || settings.off.indexOf(t) >= 0) return false;
  if (RUNTYPES[p.item.type] && runKm(byDate[t] || []) > 0) return false;
  if (firedDate === t) return false;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const am = settings.startMin - settings.lead;
  return nowMin >= am && nowMin < am + 120;
}
export function makeBanner(now, settings, isTest) {
  const p = planAt(now);
  let target = null;
  if (p && p.item.type !== 'rest') target = { date: now, plan: p };
  else target = nextSessions(now, 1, false)[0] || null;
  const title = isTest ? 'Uji alarm' : 'Waktunya latihan';
  if (!target) return { title, heading: 'Tidak ada sesi terjadwal', text: 'Plan 12 minggu sudah selesai.' };
  const it = target.plan.item;
  const when = ymd(target.date) === ymd(now) ? 'Hari ini' : DAYL[target.date.getDay()] + ' ' + dLabel(target.date);
  return { title, heading: sessionTitle(it), text: when + ' · mulai ' + hm(settings.startMin) + '. ' + it.detail };
}

/* ---------- kalender (.ics) ---------- */
function icsEscape(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
function icsFold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let curBytes = 0;
  Array.from(line).forEach((ch) => {
    const b = enc.encode(ch).length;
    if (curBytes + b > 73) {
      out.push(cur);
      cur = ' ' + ch;
      curBytes = 1 + b;
    } else {
      cur += ch;
      curBytes += b;
    }
  });
  out.push(cur);
  return out.join('\r\n');
}
function stamp(d, min) {
  return ymd(d).replace(/-/g, '') + 'T' + pad(Math.floor(min / 60)) + pad(min % 60) + '00';
}
function sessionMinutes(it) {
  if (it.type === 'cross') return 75;
  if (it.type === 'strength') return 20;
  return Math.max(30, Math.round((it.km || 3) * 9.5));
}
export function icsSessions(settings, now) {
  const out = [];
  const today = ymd(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < PLAN_DAYS; i++) {
    const d = addDays(PLAN_START, i);
    const t = ymd(d);
    if (t < today) continue;
    if (t === today && nowMin >= settings.startMin) continue;
    const p = planAt(d);
    if (p.item.type === 'rest' || settings.off.indexOf(t) >= 0) continue;
    out.push({ date: d, plan: p });
  }
  return out;
}
export function buildICS(settings, now) {
  const stampNow = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lari Cahyo//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Plan Lari', 'X-WR-TIMEZONE:Asia/Jakarta',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Jakarta', 'BEGIN:STANDARD', 'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:WIB', 'END:STANDARD', 'END:VTIMEZONE'
  ];
  icsSessions(settings, now).forEach((s) => {
    const it = s.plan.item;
    const title = sessionTitle(it);
    const start = settings.startMin;
    const end = start + sessionMinutes(it);
    L.push(
      'BEGIN:VEVENT',
      'UID:lari-' + ymd(s.date).replace(/-/g, '') + '@lari-cahyo',
      'DTSTAMP:' + stampNow,
      'DTSTART;TZID=Asia/Jakarta:' + stamp(s.date, start),
      'DTEND;TZID=Asia/Jakarta:' + stamp(s.date, end),
      'SUMMARY:' + icsEscape(title),
      'DESCRIPTION:' + icsEscape(it.detail + ' (Minggu ' + s.plan.week + ', ' + s.plan.phase + ')'),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(title),
      'TRIGGER:' + (settings.lead ? '-PT' + settings.lead + 'M' : 'PT0S'),
      'END:VALARM', 'END:VEVENT'
    );
  });
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
