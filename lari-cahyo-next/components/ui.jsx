
export function Tag({ t }) {
  return (
    <span className="tag" style={{ background: t.bg, color: t.fg }}>
      {t.l}
    </span>
  );
}

export function Stat({ label, value, sub }) {
  return (
    <div className="stat">
      <div className="stat-l">{label}</div>
      <div className="stat-v">{value}</div>
      {sub ? <div className="stat-s">{sub}</div> : null}
    </div>
  );
}

export function Switch({ on, act, label, onClick, date }) {
  return (
    <button
      type="button"
      className={'sw' + (on ? ' on' : '')}
      role="switch"
      aria-checked={on ? 'true' : 'false'}
      aria-label={label}
      data-act={act}
      data-date={date}
      onClick={onClick}
    >
      <span />
    </button>
  );
}

export function Bars({ items, label }) {
  let max = 0;
  items.forEach((i) => {
    if (i.v > max) max = i.v;
  });
  const summary = items.map((i) => i.label + ': ' + i.text).join(', ');
  return (
    <>
      <div className="bars" role="img" aria-label={label + '. ' + summary}>
        {items.map((i, k) => (
          <div key={k} className={'bar' + (i.cls ? ' ' + i.cls : '')}>
            <b>{i.text}</b>
            <i style={{ height: (i.v > 0 && max ? Math.max(4, Math.round((i.v / max) * 96)) : 2) + 'px' }} />
          </div>
        ))}
      </div>
      <div className="bar-l" aria-hidden="true">
        {items.map((i, k) => (
          <span key={k}>{i.label}</span>
        ))}
      </div>
    </>
  );
}

export function Spark({ points, label }) {
  const vals = points.map((p) => p.v);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const W = 300;
  const H = 76;
  const span = max - min || 1;
  const xy = points.map((p, i) => [10 + (i * (W - 20)) / Math.max(1, points.length - 1), 18 + ((max - p.v) / span) * (H - 40)]);
  return (
    <svg className="spark" viewBox={'0 0 ' + W + ' ' + (H + 18)} role="img" aria-label={label}>
      <polyline
        points={xy.map((c) => c[0].toFixed(1) + ',' + c[1].toFixed(1)).join(' ')}
        fill="none"
        stroke="#3F5A4D"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {xy.map((c, i) => {
        const last = i === xy.length - 1;
        return (
          <g key={i}>
            <circle cx={c[0].toFixed(1)} cy={c[1].toFixed(1)} r={last ? 5 : 3} fill={last ? '#D9F36B' : '#93A099'} />
            <text x={c[0].toFixed(1)} y={(c[1] - 9).toFixed(1)} textAnchor="middle" fontSize="11" fontWeight="700" fill="#F2F5F0">
              {points[i].v}
            </text>
            <text x={c[0].toFixed(1)} y={H + 12} textAnchor="middle" fontSize="10" fill="#93A099">
              {points[i].label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Banner({ b, onClose, onSnooze }) {
  return (
    <div className="banner" role="alert">
      <div className="hd">
        <span className="ic">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
            <path d="M10 21h4" />
          </svg>
        </span>
        <span>LARI CAHYO · {b.title.toUpperCase()}</span>
      </div>
      <div className="tt">{b.heading}</div>
      <div className="tx">{b.text}</div>
      <div className="btns">
        <button type="button" className="btn primary" data-act="banner-close" onClick={onClose}>Mulai</button>
        <button type="button" className="btn dim" data-act="banner-snooze" onClick={onSnooze}>Tunda 10 mnt</button>
        <button type="button" className="btn" data-act="banner-close" style={{ flex: '0 0 auto' }} onClick={onClose}>Tutup</button>
      </div>
    </div>
  );
}
