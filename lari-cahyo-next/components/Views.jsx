import { PLAN } from '../lib/plan.js';
import { SNAPSHOT as SNAP } from '../lib/data.js';
import {
  DAYL, DAYN, MONL, addDays, dLabel, dLabelS, dayDiff, dur, fmt, hm, kmPlan, mondayOf, pad, paceStr, parseYmd, ymd
} from '../lib/util.js';
import {
  LOADWORD, PLAN_DAYS, PLAN_START, RUNTYPES, TAG, actSummary, advice, icsSessions, isRun, nextSessions, planAt,
  runKm, runKmBetween, statusFor, weekOf, weekPlannedKm, weekRange
} from '../lib/logic.js';
import { Bars, Spark, Stat, Switch, Tag } from './ui.jsx';

function sourceLabel(source) {
  const snap = 'COROS dan data lama: snapshot ' + dLabelS(SNAP.asOf) + ' ' + SNAP.asOf.slice(0, 4);
  if (source === 'strava') return 'Strava langsung · ' + snap;
  return 'Snapshot ' + dLabelS(SNAP.asOf) + ' ' + SNAP.asOf.slice(0, 4) + ' · hubungkan Strava di tab Data untuk data langsung';
}
function ActLines({ acts }) {
  return acts.map((a, i) => (
    <span key={a.id || i}>
      {i ? <br /> : null}
      {actSummary(a)}
    </span>
  ));
}
function Flash({ text }) {
  return text ? <div className="toast" role="status">{text}</div> : null;
}

/* ---------- Hari ini ---------- */
export function TodayView({ now, acts, byDate, source, flash, onTab, onTest }) {
  const p = planAt(now);
  const ls = SNAP.load.series[SNAP.load.series.length - 1];
  const adv = advice(ls);
  const stale = dayDiff(parseYmd(ls.d), now) > 2;
  const nx = nextSessions(now, 1, false)[0];
  const last = acts.find(isRun);
  const rd = SNAP.readiness;
  const rhr = rd.restingHr;
  const rl = rhr[rhr.length - 1];
  const sl = rd.sleep;
  const st = p ? statusFor(now, p, byDate, ymd(now)) : null;

  let week = null;
  if (p) {
    const ws = addDays(PLAN_START, (p.week - 1) * 7);
    const we = addDays(ws, 6);
    const planned = weekPlannedKm(p.week);
    const done = runKmBetween(acts, ws, we);
    let sessions = 0;
    let doneS = 0;
    PLAN.weeks[p.week - 1].days.forEach((it, i) => {
      if (!RUNTYPES[it.type]) return;
      sessions++;
      if (runKm(byDate[ymd(addDays(ws, i))] || []) > 0) doneS++;
    });
    week = { planned, done, sessions, doneS, pct: planned ? Math.min(100, Math.round((done / planned) * 100)) : 0 };
  }

  return (
    <>
      <p className="eyebrow">{DAYL[now.getDay()] + ', ' + now.getDate() + ' ' + MONL[now.getMonth()] + ' ' + now.getFullYear()}</p>
      <h1>Hari ini</h1>
      <p className="src">{sourceLabel(source)}</p>
      <Flash text={flash} />

      <section className={'card adv adv-' + adv.level}>
        <p className="label">CATATAN COACH</p>
        <h2>{adv.title}</h2>
        <p className="body">{adv.text}</p>
        <p className="note">
          Data beban COROS per {dLabelS(ls.d)}.{stale ? ' Data ini sudah lama, perbarui snapshot sebelum dipakai.' : ''}
        </p>
      </section>

      <section className="card">
        {p ? (
          <>
            <div className="row-between">
              <p className="label acc">SESI HARI INI · MINGGU {p.week}</p>
              {st.show ? <Tag t={st.tag} /> : null}
            </div>
            <h2 style={{ marginTop: 8 }}>{p.item.title + (p.item.km ? ' · ' + kmPlan(p.item.km) + ' km' : '')}</h2>
            <p className="body">{p.item.detail}</p>
            {st.acts.length ? <p className="day-a"><ActLines acts={st.acts} /></p> : null}
          </>
        ) : dayDiff(PLAN_START, now) < 0 ? (
          <>
            <p className="label">PLAN</p>
            <h2 style={{ marginTop: 8 }}>Plan mulai {dLabel(PLAN_START)}</h2>
          </>
        ) : (
          <>
            <p className="label">PLAN</p>
            <h2 style={{ marginTop: 8 }}>Plan 12 minggu selesai</h2>
            <p className="body">Lihat hasil di tab Plan dan Data.</p>
          </>
        )}
        {nx ? (
          <p className="note">
            {'Berikutnya: ' + DAYL[nx.date.getDay()] + ' ' + dLabel(nx.date) + ' · ' + nx.plan.item.title + (nx.plan.item.km ? ' ' + kmPlan(nx.plan.item.km) + ' km' : '')}
          </p>
        ) : null}
        <div className="btns">
          <button type="button" className="btn primary" data-act="tab" data-tab="plan" onClick={() => onTab('plan')}>Lihat plan</button>
          <button type="button" className="btn" data-act="test" onClick={onTest}>Uji alarm</button>
        </div>
      </section>

      {last ? (
        <section className="card">
          <div className="row-between">
            <p className="label">LARI TERAKHIR</p>
            <span className="sub">{dLabelS(last.start) + ' · ' + last.start.slice(11, 16)}</span>
          </div>
          <h2 style={{ marginTop: 8 }}>{last.name}</h2>
          <div className="big"><b>{fmt(last.km, 2)}</b><span>km</span></div>
          <div className="grid4">
            <Stat label="Waktu" value={dur(last.sec)} />
            {last.pace ? <Stat label="Pace /km" value={paceStr(last.pace)} /> : null}
            {last.hr ? <Stat label="HR rata²" value={String(last.hr)} /> : null}
            {last.elev ? <Stat label="Naik" value={Math.round(last.elev) + ' m'} /> : null}
            {last.effort != null && (1 + (last.pace ? 1 : 0) + (last.hr ? 1 : 0) + (last.elev ? 1 : 0)) < 4 ? (
              <Stat label="Effort" value={String(last.effort)} />
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="card">
        <p className="label">KESIAPAN · COROS</p>
        <div className="grid2">
          <Stat
            label="Recovery"
            value={rd.recovery.pct + '%'}
            sub={rd.recovery.level + (rd.recovery.hoursToFull ? ' · pulih ±' + rd.recovery.hoursToFull + ' jam' : ' · pulih penuh')}
          />
          <Stat label="HR istirahat" value={rl.v + ' bpm'} sub={'Puncak ' + Math.max(...rhr.map((x) => x.v)) + ' bpm pada 6 hari terakhir'} />
          <Stat label="Rasio beban" value={fmt(ls.ratio, 2)} sub={(LOADWORD[ls.comment] || ls.comment) + ' · ' + ls.short + ' / ' + ls.long} />
          <Stat label="Tidur" value={Math.floor(sl.asleepMin / 60) + 'j ' + pad(sl.asleepMin % 60) + 'm'} sub={'Skor ' + sl.score + ' · deep ' + sl.deepPct + '%'} />
        </div>
      </section>

      {week ? (
        <section className="card">
          <div className="row-between">
            <p className="label">MINGGU {p.week} · {p.phase.toUpperCase()}</p>
            <b style={{ fontSize: 13 }}>{fmt(week.done, 1) + ' / ' + fmt(week.planned, 1) + ' km'}</b>
          </div>
          <div className="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={week.pct} aria-label="Progres jarak minggu ini">
            <i style={{ width: week.pct + '%' }} />
          </div>
          <p className="sub" style={{ marginTop: 8 }}>
            {week.doneS + ' dari ' + week.sessions + ' sesi lari terjadwal selesai · ' + weekRange(p.week)}
          </p>
        </section>
      ) : null}
    </>
  );
}

/* ---------- Plan ---------- */
function DayRow({ d, p, todayStr, byDate }) {
  const st = statusFor(d, p, byDate, todayStr);
  const it = p.item;
  const t = ymd(d);
  const cls = 'day' + (t === todayStr ? ' today' : '') + (t < todayStr ? ' past' : '');
  return (
    <div className={cls}>
      <div className="day-d"><b>{DAYN[p.idx]}</b><span>{dLabel(d)}</span></div>
      <div className="day-m">
        <div className="day-t"><span>{it.title}</span>{st.show ? <Tag t={st.tag} /> : null}</div>
        <div className="day-x">{it.detail}</div>
        {st.acts.length && t <= todayStr ? <div className="day-a"><ActLines acts={st.acts} /></div> : null}
      </div>
      <div className="day-k">{it.km ? kmPlan(it.km) + ' km' : ''}</div>
    </div>
  );
}
export function PlanView({ now, acts, byDate, week, onWeek }) {
  const todayStr = ymd(now);
  const cur = weekOf(now);
  const sel = week || (cur >= 1 && cur <= PLAN.weeks.length ? cur : 1);
  const ws = addDays(PLAN_START, (sel - 1) * 7);
  const we = addDays(ws, 6);
  const actualKm = runKmBetween(acts, ws, we);
  const chips = [];
  for (let n = 1; n <= PLAN.weeks.length; n++) {
    chips.push(
      <button
        key={n}
        type="button"
        className={'chip' + (n === sel ? ' on' : '') + (n === cur ? ' now' : '')}
        data-act="week"
        data-week={n}
        aria-pressed={n === sel ? 'true' : 'false'}
        aria-label={'Minggu ' + n + (n === cur ? ' (minggu ini)' : '')}
        onClick={() => onWeek(n)}
      >
        {'M' + n}
      </button>
    );
  }
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i);
    days.push(<DayRow key={i} d={d} p={planAt(d)} todayStr={todayStr} byDate={byDate} />);
  }
  return (
    <>
      <p className="eyebrow">Target: {PLAN.target}</p>
      <h1>Plan 12 minggu</h1>
      <div className="chips" role="group" aria-label="Pilih minggu">{chips}</div>
      <div className="row-between" style={{ margin: '8px 0 12px' }}>
        <div>
          <h2>Minggu {sel}</h2>
          <div className="sub">{weekRange(sel) + ' · ' + PLAN.weeks[sel - 1].phase}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{fmt(weekPlannedKm(sel), 1)}</div>
          <div className="sub">{'km rencana' + (ymd(ws) <= todayStr ? ' · aktual ' + fmt(actualKm, 1) : '')}</div>
        </div>
      </div>
      {days}
      <p className="note">Pace dihitung ulang setelah Tes 3K di Minggu 4. Sampai saat itu patokan utama adalah usaha dan HR. Tes digeser bila rasio beban COROS di atas 1,3.</p>
    </>
  );
}

/* ---------- Data ---------- */
function StravaCard({ strava, count, onReload, onDisconnect }) {
  return (
    <section className="card">
      <p className="label">STRAVA</p>
      {strava === 'connected' ? (
        <>
          <p className="body">Terhubung. {count} aktivitas dalam 12 minggu terakhir dimuat langsung.</p>
          <div className="btns">
            <button type="button" className="btn" data-act="reload" onClick={onReload}>Muat ulang</button>
            <button type="button" className="btn dim" data-act="disconnect" onClick={onDisconnect}>Putuskan</button>
          </div>
        </>
      ) : strava === 'disconnected' ? (
        <>
          <p className="body">Hubungkan Strava agar aktivitas terbaru tampil otomatis. Token hanya disimpan di cookie browser Anda.</p>
          <div className="btns"><a className="btn primary" href="/api/strava/login">Hubungkan Strava</a></div>
        </>
      ) : strava === 'error' ? (
        <>
          <p className="body">Strava belum bisa dipakai. Cek variabel STRAVA_CLIENT_ID dan STRAVA_CLIENT_SECRET di Vercel, lalu deploy ulang.</p>
          <div className="btns"><button type="button" className="btn" data-act="reload" onClick={onReload}>Coba lagi</button></div>
        </>
      ) : strava === 'unavailable' ? (
        <p className="body">Mode snapshot: fungsi server (/api) tidak tersedia di sini. Setelah di-deploy ke Vercel, tombol hubungkan Strava muncul.</p>
      ) : (
        <p className="body">Memeriksa koneksi Strava…</p>
      )}
    </section>
  );
}
export function DataView({ now, acts, source, strava, flash, onReload, onDisconnect }) {
  const cur = mondayOf(now);
  const vol = [];
  for (let i = 7; i >= 0; i--) {
    const ws = addDays(cur, -7 * i);
    const km = runKmBetween(acts, ws, addDays(ws, 6));
    vol.push({ v: km, text: km > 0 ? fmt(km, 1) : '0', label: ws.getDate() + '/' + (ws.getMonth() + 1), cls: i === 0 ? 'cur' : '' });
  }
  const series = SNAP.load.series;
  const ls = series[series.length - 1];
  const lb = series.map((s) => {
    const dd = parseYmd(s.d);
    return { v: s.short, text: String(s.short), label: dd.getDate() + '/' + (dd.getMonth() + 1), cls: s.ratio > 1.5 ? 'hot' : 'cur' };
  });
  const rh = SNAP.readiness.restingHr.map((x) => ({ v: x.v, label: dLabelS(x.d) }));
  const f = SNAP.fitness;
  return (
    <>
      <p className="eyebrow">Strava dan COROS</p>
      <h1>Data latihan</h1>
      <p className="src">{sourceLabel(source)}</p>
      <Flash text={flash} />
      <StravaCard strava={strava} count={acts.length} onReload={onReload} onDisconnect={onDisconnect} />

      <section className="card">
        <p className="label">AKTIVITAS TERBARU</p>
        <ul className="acts">
          {acts.slice(0, 10).map((a, i) => {
            const extra = [];
            if (a.pace && isRun(a)) extra.push(paceStr(a.pace) + ' /km');
            if (a.elev && a.elev >= 50) extra.push('+' + Math.round(a.elev) + ' m');
            return (
              <li className="act" key={a.id || i}>
                <div>
                  <div className="act-n">{a.name}</div>
                  <div className="act-s">{dLabelS(a.start) + ' · ' + actSummary(a)}</div>
                </div>
                <div className="act-e">
                  {extra.length ? <>{extra.join(' · ')}<br /></> : null}
                  {a.effort != null ? 'Effort ' + a.effort : ''}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <p className="label">VOLUME LARI MINGGUAN (KM)</p>
        <Bars items={vol} label="Volume lari per minggu dalam km" />
        <p className="note">Minggu paling kanan adalah minggu berjalan. Lari dan trail run dihitung.</p>
      </section>

      <section className="card">
        <p className="label">BEBAN LATIHAN JANGKA PENDEK (COROS)</p>
        <Bars items={lb} label="Beban jangka pendek harian" />
        <div className="grid3">
          <Stat label="Jangka pendek" value={String(ls.short)} />
          <Stat label="Jangka panjang" value={String(ls.long)} />
          <Stat label="Rasio" value={fmt(ls.ratio, 2)} sub={LOADWORD[ls.comment] || ls.comment} />
        </div>
        <p className="note">Merah muda = rasio di atas 1,5. Lonjakan 5 Des berasal dari trail run 30,67 km dengan naik 1.697 m.</p>
      </section>

      <section className="card">
        <p className="label">HR ISTIRAHAT (BPM)</p>
        <Spark points={rh} label="Tren HR istirahat enam hari terakhir" />
      </section>

      <section className="card" style={{ paddingBottom: 6 }}>
        <p className="label">REKOR PRIBADI (STRAVA)</p>
        {SNAP.prs.map((r) => (
          <div className="pr" key={r.k}>
            <b>{r.k}</b>
            <em>
              {dur(r.sec)} <span>{'· ' + dLabelS(r.d) + ' ' + r.d.slice(0, 4)}</span>
              {dayDiff(parseYmd(r.d), now) <= 30 ? <> <Tag t={TAG.fresh} /></> : null}
            </em>
          </div>
        ))}
      </section>

      <section className="card">
        <p className="label">PREDIKSI COROS</p>
        <div className="grid3">
          <Stat label="VO2max" value={String(f.vo2max)} />
          <Stat label="Threshold" value={f.threshold} sub="/km" />
          <Stat label="5K" value={f.p5} />
          <Stat label="10K" value={f.p10} />
          <Stat label="Half" value={f.hm} />
          <Stat label="Maraton" value={f.fm} />
        </div>
        <p className="note">Prediksi perangkat, bukan hasil lomba.</p>
      </section>
    </>
  );
}

/* ---------- Alarm ---------- */
export function AlarmView({ now, settings, snoozeUntil, notif, handlers }) {
  const am = settings.startMin - settings.lead;
  const on = settings.master;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const ups = nextSessions(now, 7, nowMin < settings.startMin);
  const count = icsSessions(settings, now).length;
  const sn = snoozeUntil ? new Date(snoozeUntil) : null;
  return (
    <>
      <p className="eyebrow">Pengingat sebelum latihan</p>
      <h1>Alarm</h1>
      <section className="card tight">
        <div className="set">
          <div><b>Alarm latihan</b><small>Ingatkan di hari ada sesi</small></div>
          <Switch on={on} act="master" label="Alarm latihan" onClick={handlers.master} />
        </div>
        <div className="set">
          <div><b>Jam mulai latihan</b><small>Langkah 15 menit</small></div>
          <div className="step">
            <button type="button" data-act="minus" aria-label="Kurangi 15 menit" onClick={handlers.minus}>−</button>
            <output aria-live="polite">{hm(settings.startMin)}</output>
            <button type="button" data-act="plus" aria-label="Tambah 15 menit" onClick={handlers.plus}>+</button>
          </div>
        </div>
        <div style={{ padding: '12px 0 14px' }}>
          <b style={{ fontSize: 16, fontWeight: 600 }}>Ingatkan sebelumnya</b>
          <div className="seg" role="group" aria-label="Waktu pengingat">
            {[0, 15, 30].map((m) => (
              <button
                key={m}
                type="button"
                className={settings.lead === m ? 'on' : ''}
                data-act="lead"
                data-lead={m}
                aria-pressed={settings.lead === m}
                onClick={() => handlers.lead(m)}
              >
                {m ? m + ' menit' : 'Tepat waktu'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {sn ? <div className="snz">Ditunda 10 menit · alarm berikutnya {hm(sn.getHours() * 60 + sn.getMinutes())}.</div> : null}

      <p className="label" style={{ margin: '4px 0 8px' }}>SESI MENDATANG</p>
      <section className={'card tight' + (on ? '' : ' off')}>
        {!ups.length ? <div className="set"><div><b>Tidak ada sesi</b></div></div> : null}
        {ups.map((s) => {
          const it = s.plan.item;
          const t = ymd(s.date);
          return (
            <div className="set" key={t}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 15 }}>{it.title + (it.km ? ' ' + kmPlan(it.km) + ' km' : '')}</b>
                <small>{DAYN[s.plan.idx] + ' ' + dLabel(s.date) + ' · alarm ' + hm(am) + ' · mulai ' + hm(settings.startMin)}</small>
              </div>
              <Switch on={on && settings.off.indexOf(t) < 0} act="day" label={it.title + ' ' + dLabel(s.date)} date={t} onClick={() => handlers.day(t)} />
            </div>
          );
        })}
      </section>

      <section className="card">
        <p className="label acc">ALARM PALING ANDAL</p>
        <h2 style={{ marginTop: 6 }}>Tambahkan ke Kalender</h2>
        <p className="body">
          Unduh file .ics, buka di iPhone, lalu pilih "Tambahkan Semua". {count} sesi sampai {dLabel(addDays(PLAN_START, PLAN_DAYS - 1))} akan punya pengingat dari Kalender, bahkan saat app ditutup.
        </p>
        <div className="btns">
          <button type="button" className="btn primary block" data-act="ics" disabled={!count} onClick={handlers.ics}>Unduh jadwal (.ics)</button>
        </div>
        <p className="note">Kalau unduhan tidak terbuka dari app di Home Screen, buka situs ini di tab Safari lalu unduh dari sana.</p>
      </section>

      <section className="card">
        <p className="label">NOTIFIKASI DI APP</p>
        {notif === 'unsupported' ? (
          <p className="body">Browser ini belum mendukung notifikasi web. Pakai Kalender (.ics).</p>
        ) : notif === 'granted' ? (
          <p className="body">Diizinkan. Notifikasi muncul hanya saat app terbuka atau aktif di latar belakang.</p>
        ) : notif === 'denied' ? (
          <p className="body">Diblokir di pengaturan browser. Aktifkan lewat pengaturan situs, atau pakai Kalender (.ics).</p>
        ) : (
          <>
            <p className="body">Izinkan agar alarm juga muncul sebagai notifikasi sistem saat app terbuka. Di iPhone, tambahkan app ke Home Screen dulu.</p>
            <div className="btns"><button type="button" className="btn" data-act="notif" onClick={handlers.notif}>Izinkan notifikasi</button></div>
          </>
        )}
        <div className="btns">
          <button type="button" className="btn primary block" data-act="test" onClick={handlers.test}>Uji notifikasi sekarang</button>
        </div>
      </section>
    </>
  );
}
