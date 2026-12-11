'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SNAPSHOT } from '../lib/data.js';
import { buildICS, indexByDate, makeBanner, shouldFire, sortActs } from '../lib/logic.js';
import { ymd } from '../lib/util.js';
import { AlarmView, DataView, PlanView, TodayView } from './Views.jsx';
import { Banner } from './ui.jsx';

const SETTINGS_KEY = 'lari.settings.v1';
const FIRED_KEY = 'lari.fired';

function readJSON(key, fb) {
  try {
    const v = window.localStorage.getItem(key);
    return v ? JSON.parse(v) : fb;
  } catch (e) {
    return fb;
  }
}
function writeJSON(key, val) {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    /* abaikan */
  }
}
function loadSettings() {
  const s = readJSON(SETTINGS_KEY, {}) || {};
  return {
    master: s.master !== false,
    startMin: typeof s.startMin === 'number' ? s.startMin : 360,
    lead: [0, 15, 30].indexOf(s.lead) >= 0 ? s.lead : 15,
    off: Array.isArray(s.off) ? s.off : []
  };
}
function notifState() {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

const TABS = [
  { id: 'today', label: 'Hari ini', icon: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></> },
  { id: 'plan', label: 'Plan', icon: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></> },
  { id: 'data', label: 'Data', icon: <path d="M5 20V11M12 20V4M19 20v-6" /> },
  { id: 'alarm', label: 'Alarm', icon: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 21h4" /></> }
];

export default function App() {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [tab, setTab] = useState('today');
  const [week, setWeek] = useState(null);
  const [settings, setSettings] = useState({ master: true, startMin: 360, lead: 15, off: [] });
  const [acts, setActs] = useState(() => sortActs(SNAPSHOT.activities));
  const [source, setSource] = useState('snapshot');
  const [strava, setStrava] = useState('unknown');
  const [banner, setBanner] = useState(null);
  const [flash, setFlash] = useState(null);
  const [snoozeUntil, setSnoozeUntil] = useState(null);
  const [notif, setNotif] = useState('default');
  const mainRef = useRef(null);

  const byDate = useMemo(() => indexByDate(acts), [acts]);

  // Satu referensi terbaru untuk interval alarm.
  const live = useRef({});
  live.current = { settings, byDate, snoozeUntil };

  const systemNotify = useCallback((title, body) => {
    if (notifState() !== 'granted') return;
    const opts = { body, icon: '/icons/icon-192.png', tag: 'lari-alarm' };
    const fallback = () => {
      try { new Notification(title, opts); } catch (e) { /* abaikan */ }
    };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then((r) => (r ? r.showNotification(title, opts) : fallback())).catch(fallback);
    } else fallback();
  }, []);

  const fire = useCallback((isTest) => {
    const b = makeBanner(new Date(), live.current.settings, isTest);
    setBanner(b);
    systemNotify(b.heading, b.text);
  }, [systemNotify]);

  const loadStrava = useCallback(() => {
    fetch('/api/strava/activities?days=84', { credentials: 'same-origin' })
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        if (ct.indexOf('application/json') < 0) { setStrava('unavailable'); return null; }
        if (r.status === 401) { setStrava('disconnected'); return null; }
        if (!r.ok) { setStrava('error'); return null; }
        return r.json();
      })
      .then((j) => {
        if (j && j.connected && Array.isArray(j.activities)) {
          setActs(sortActs(j.activities));
          setSource('strava');
          setStrava('connected');
        }
      })
      .catch(() => setStrava('unavailable'));
  }, []);

  // Mount: pengaturan, flash OAuth, Strava, service worker.
  useEffect(() => {
    setSettings(loadSettings());
    setNow(new Date());
    setNotif(notifState());
    const q = new URLSearchParams(window.location.search);
    const sv = q.get('strava');
    if (sv) {
      setFlash(sv === 'ok' ? 'Strava terhubung.' : sv === 'denied' ? 'Izin Strava ditolak.' : 'Gagal menghubungkan Strava.');
      if (sv === 'ok') setTab('data');
      try { window.history.replaceState(null, '', window.location.pathname); } catch (e) { /* abaikan */ }
    }
    setMounted(true);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    loadStrava();
  }, [loadStrava]);

  // Jam + alarm.
  useEffect(() => {
    if (!mounted) return undefined;
    const check = () => {
      const n = new Date();
      setNow(n);
      const { settings: s, byDate: bd, snoozeUntil: su } = live.current;
      if (su && n.getTime() >= su) {
        setSnoozeUntil(null);
        fire(false);
        return;
      }
      const fired = (readJSON(FIRED_KEY, {}) || {}).date;
      if (shouldFire(n, s, bd, fired)) {
        writeJSON(FIRED_KEY, { date: ymd(n) });
        fire(false);
      }
    };
    const id = setInterval(check, 20000);
    const vis = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', vis);
    check();
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [mounted, fire]);

  const update = (patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      writeJSON(SETTINGS_KEY, next);
      return next;
    });
  };

  const goTab = (t) => {
    setTab(t);
    setFlash(null);
    window.scrollTo(0, 0);
  };

  const handlers = {
    master: () => update({ master: !settings.master }),
    minus: () => update({ startMin: Math.max(300, settings.startMin - 15) }),
    plus: () => update({ startMin: Math.min(1260, settings.startMin + 15) }),
    lead: (m) => update({ lead: m }),
    day: (t) => {
      const off = settings.off.slice();
      const i = off.indexOf(t);
      if (i >= 0) off.splice(i, 1); else off.push(t);
      update({ off });
    },
    ics: () => {
      const blob = new Blob([buildICS(settings, new Date())], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'plan-lari.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    },
    notif: () => {
      if (typeof Notification === 'undefined') return;
      const done = () => setNotif(notifState());
      try {
        const r = Notification.requestPermission(done);
        if (r && r.then) r.then(done);
      } catch (e) { done(); }
    },
    test: () => fire(true)
  };

  const disconnect = () => {
    fetch('/api/strava/disconnect', { method: 'POST', credentials: 'same-origin' })
      .then(() => {
        setActs(sortActs(SNAPSHOT.activities));
        setSource('snapshot');
        setStrava('disconnected');
      })
      .catch(() => {});
  };

  if (!mounted) {
    return <div id="app"><main id="view"><p className="src" style={{ padding: 24 }}>Memuat…</p></main></div>;
  }

  return (
    <div id="app">
      <div id="banner-root" aria-live="assertive">
        {banner ? (
          <Banner
            b={banner}
            onClose={() => setBanner(null)}
            onSnooze={() => { setBanner(null); setSnoozeUntil(Date.now() + 10 * 60 * 1000); }}
          />
        ) : null}
      </div>
      <main id="view" tabIndex={-1} ref={mainRef}>
        {tab === 'plan' ? (
          <PlanView now={now} acts={acts} byDate={byDate} week={week} onWeek={setWeek} />
        ) : tab === 'data' ? (
          <DataView now={now} acts={acts} source={source} strava={strava} flash={flash} onReload={loadStrava} onDisconnect={disconnect} />
        ) : tab === 'alarm' ? (
          <AlarmView now={now} settings={settings} snoozeUntil={snoozeUntil} notif={notif} handlers={handlers} />
        ) : (
          <TodayView now={now} acts={acts} byDate={byDate} source={source} flash={flash} onTab={goTab} onTest={() => fire(true)} />
        )}
      </main>
      <nav id="tabbar" aria-label="Navigasi utama">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'on' : undefined}
            aria-current={tab === t.id ? 'page' : undefined}
            data-act="tab"
            data-tab={t.id}
            onClick={() => goTab(t.id)}
          >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{t.icon}</svg>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
