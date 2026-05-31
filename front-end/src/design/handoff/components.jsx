/* ============================================================
   components.jsx  —  shared primitives + line icons
   ============================================================ */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

/* ---------- Icons (simple stroke set) ---------- */
const ICONS = {
  timeline: 'M4 19.5V6a2 2 0 0 1 2-2h11M8 4v16M8 8h9M8 12h7M8 16h9',
  milestone: 'M5 21V4m0 0 9 3.5L5 11', // flag
  plan: 'M9 5h9M9 12h9M9 19h9M4.5 5l1 1 1.5-2M4.5 12l1 1 1.5-2M4.5 19l1 1 1.5-2',
  growth: 'M4 19h16M6 16l3.5-4 3 2.5L20 7',
  users: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11Zm-6 8.5c0-3.3 2.7-5 6-5s6 1.7 6 5M17 11.2a2.6 2.6 0 1 0-1.6-4.7M16.5 14.6c2.6.2 4.5 1.6 4.5 4.4',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 4 4',
  calendar: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  plus: 'M12 5v14M5 12h14',
  image: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm0 12 5-5 3 3 3-4 5 6M9 10a1.4 1.4 0 1 0 0-2.8A1.4 1.4 0 0 0 9 10Z',
  video: 'M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm12 4 5-3v10l-5-3',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4',
  text: 'M5 5h14M5 5v2M12 5v14M9 19h6',
  heart: 'M12 20s-7-4.4-9.2-8.5C1.3 8.6 2.7 5.5 5.8 5.5c1.9 0 3.2 1.2 4.2 2.6 1-1.4 2.3-2.6 4.2-2.6 3.1 0 4.5 3.1 3 6C19 15.6 12 20 12 20Z',
  comment: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l.9-5.4A8 8 0 1 1 21 12Z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z',
  sun: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.6-5.6 1.4-1.4M5 19l1.4-1.4m0-11.2L5 5m14 14-1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5Z',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12l4.5 4.5L19 7',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8.4 3a8.4 8.4 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a8 8 0 0 0-2.2-1.3L15.5 2h-4l-.3 2.2a8 8 0 0 0-2.2 1.3l-2.3-1-2 3.4 2 1.5a8.4 8.4 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-1a8 8 0 0 0 2.2 1.3l.3 2.2h4l.3-2.2a8 8 0 0 0 2.2-1.3l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.3Z',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  bell: 'M6 9a6 6 0 0 1 12 0c0 4 1.5 6 1.5 6h-15S6 13 6 9ZM10 19a2 2 0 0 0 4 0',
  syringe: 'M3 21l3-3m1.5 1.5L4 16m9.5-9.5 4 4M14 6l4 4m-1-7 4 4M11 9l4 4m-7-1-2 2',
  download: 'M12 3v12m0 0 4-4m-4 4-4-4M5 21h14',
  star: 'M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.8 6.6 19.4l1.2-6L3.4 9.3l6-.7L12 3Z',
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4',
  feather: 'M20 4C11 4 6 9 4 18l-2 2 2 2c9-2 14-7 14-16M8 16h8',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2',
  mail: 'M3 7.5 12 13l9-5.5M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  sparkle: 'M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z',
  book: 'M5 4h11a1 1 0 0 1 1 1v15l-6.5-3L4 20V5a1 1 0 0 1 1-1Z',
  arrowback: 'M11 5l-7 7 7 7M4 12h16',
};

function Icon({ name, size = 22, stroke = 1.8, fill, style, className }) {
  const d = ICONS[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
         style={style} className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/* ---------- Avatar ---------- */
function Avatar({ user, size = 40, ring }) {
  const s = { width: size, height: size, background: user.tone || 'var(--primary)', fontSize: size * 0.42 };
  if (ring) s.boxShadow = '0 0 0 3px var(--surface), 0 0 0 4px ' + (user.tone || 'var(--primary)');
  return <div className="avatar" style={s} title={user.name}>{user.initial}</div>;
}

/* ---------- Photo placeholder ---------- */
function Photo({ label, style, className }) {
  return (
    <div className={'ph ' + (className || '')} style={style}><span>{label}</span></div>
  );
}

/* ---------- Tag pill ---------- */
function TagPill({ tag, onClick, active }) {
  if (!tag) return null;
  return (
    <span className={'chip' + (active ? ' on' : '')} onClick={onClick}>
      <span className="chip-dot" style={{ background: tag.color }} />{tag.name}
    </span>
  );
}

/* ---------- Progress ring ---------- */
function Ring({ pct, size = 52, stroke = 6, color = 'var(--primary)' }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="plan-ring" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
              strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.2,.8,.3,1)' }} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central"
            transform={`rotate(90 ${size / 2} ${size / 2})`}
            style={{ fontFamily: 'var(--font-num)', fontSize: size * 0.27, fontWeight: 700, fill: 'var(--ink)' }}>
        {Math.round(pct * 100)}
      </text>
    </svg>
  );
}

/* ---------- Toast ---------- */
function useToast() {
  const [msg, setMsg] = useState(null);
  const show = useCallback((m) => { setMsg(m); }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 2400); return () => clearTimeout(t); }, [msg]);
  const node = msg ? (
    <div className="toast"><Icon name="check" size={17} /> {msg}</div>
  ) : null;
  return [node, show];
}

/* ---------- Modal shell ---------- */
function Modal({ title, onClose, children, foot, icon, maxWidth }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" style={maxWidth ? { maxWidth } : undefined}>
        <div className="modal-head">
          {icon && <span className="entry-type-icon">{icon}</span>}
          <h3>{title}</h3>
          <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={onClose}><Icon name="x" size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {foot && <div className="modal-foot">{foot}</div>}
      </div>
    </div>
  );
}

const TYPE_ICON = { text: 'text', image: 'image', video: 'video', audio: 'mic' };
const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
const MONTH_NAMES = ['1 月', '2 月', '3 月', '4 月', '5 月', '6 月', '7 月', '8 月', '9 月', '10 月', '11 月', '12 月'];

function fmtDate(iso) {
  const d = new Date(iso);
  return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
}
function fmtTime(iso) {
  const d = new Date(iso);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function weekdayCN(iso) {
  const wd = new Date(iso).getDay();
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][wd];
}

Object.assign(window, {
  useState, useEffect, useRef, useMemo, useCallback,
  Icon, Avatar, Photo, TagPill, Ring, useToast, Modal,
  TYPE_ICON, WEEKDAYS, MONTH_NAMES, fmtDate, fmtTime, weekdayCN,
});
