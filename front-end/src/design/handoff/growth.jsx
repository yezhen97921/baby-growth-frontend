/* ============================================================
   growth.jsx  —  成长看板: 身高/体重/头围 + WHO 生长曲线 + 疫苗
   ============================================================ */
const METRICS = {
  height: { label: '身高', unit: 'cm', color: 'var(--primary)' },
  weight: { label: '体重', unit: 'kg', color: 'var(--accent)' },
  head: { label: '头围', unit: 'cm', color: '#7088b0' },
};

function GrowthChart({ metric }) {
  const W = 640, H = 360, padL = 44, padR = 18, padT = 18, padB = 34;
  const who = DATA.WHO[metric], ages = DATA.WHO_AGES[metric];
  const baby = DATA.GROWTH[metric];
  const m = METRICS[metric];

  const allV = [...who.p15, ...who.p85, ...baby.map(d => d.v)];
  const maxAge = Math.max(...ages, ...baby.map(d => d.age));
  let yMin = Math.min(...allV), yMax = Math.max(...allV);
  const padY = (yMax - yMin) * 0.08; yMin -= padY; yMax += padY;

  const X = (age) => padL + (age / maxAge) * (W - padL - padR);
  const Y = (v) => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB);

  const line = (arr, xs) => arr.map((v, i) => (i ? 'L' : 'M') + X(xs[i]) + ' ' + Y(v)).join(' ');
  const band = () => {
    const top = who.p85.map((v, i) => (i ? 'L' : 'M') + X(ages[i]) + ' ' + Y(v)).join(' ');
    const bot = who.p15.map((v, i) => X(ages[ages.length - 1 - i]) + ' ' + Y(who.p15[ages.length - 1 - i])).join(' L');
    return top + ' L' + bot + ' Z';
  };

  const yTicks = 5;
  const ticks = Array.from({ length: yTicks + 1 }, (_, i) => yMin + (yMax - yMin) * i / yTicks);
  const xTicks = [0, 6, 12, 18, 24].filter(a => a <= maxAge).concat(maxAge > 24 ? [maxAge] : []);

  return (
    <div className="card chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {/* y gridlines + labels */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} y1={Y(t)} x2={W - padR} y2={Y(t)} stroke="var(--line)" strokeWidth="1" />
            <text x={padL - 8} y={Y(t) + 4} textAnchor="end" style={{ fontFamily: 'var(--font-num)', fontSize: 11, fill: 'var(--ink-faint)' }}>{t.toFixed(0)}</text>
          </g>
        ))}
        {/* x labels */}
        {xTicks.map((a, i) => (
          <text key={i} x={X(a)} y={H - 10} textAnchor="middle" style={{ fontFamily: 'var(--font-num)', fontSize: 11, fill: 'var(--ink-faint)' }}>{a}{i === xTicks.length - 1 ? ' 月' : ''}</text>
        ))}
        {/* WHO band */}
        <path d={band()} fill="var(--primary-soft)" opacity="0.5" />
        {/* p50 dashed */}
        <path d={line(who.p50, ages)} fill="none" stroke="var(--ink-faint)" strokeWidth="1.6" strokeDasharray="5 5" />
        {/* baby line */}
        <path d={line(baby.map(d => d.v), baby.map(d => d.age))} fill="none" stroke={m.color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {baby.map((d, i) => (
          <circle key={i} cx={X(d.age)} cy={Y(d.v)} r={i === baby.length - 1 ? 5 : 3.2} fill={m.color} stroke="var(--surface)" strokeWidth="2" />
        ))}
      </svg>
      <div className="chart-legend">
        <span><span className="lg-line" style={{ background: m.color }} /> 进一的{m.label}</span>
        <span><span className="lg-line" style={{ background: 'var(--ink-faint)', borderTop: '1.6px dashed' }} /> WHO 中位数 (P50)</span>
        <span><span className="lg-line" style={{ background: 'var(--primary-soft)', height: 9, borderRadius: 2 }} /> 正常区间 (P15–P85)</span>
      </div>
    </div>
  );
}

function percentile(metric) {
  // rough: where does latest value sit relative to p15/p50/p85 of nearest age
  const baby = DATA.GROWTH[metric], who = DATA.WHO[metric], ages = DATA.WHO_AGES[metric];
  const last = baby[baby.length - 1];
  let idx = 0; ages.forEach((a, i) => { if (Math.abs(a - last.age) < Math.abs(ages[idx] - last.age)) idx = i; });
  const p15 = who.p15[idx], p50 = who.p50[idx], p85 = who.p85[idx];
  if (last.v >= p85) return '> P85';
  if (last.v <= p15) return '< P15';
  if (last.v >= p50) return 'P' + Math.round(50 + (last.v - p50) / (p85 - p50) * 35);
  return 'P' + Math.round(50 - (p50 - last.v) / (p50 - p15) * 35);
}

function Growth({ showToast, role }) {
  const [metric, setMetric] = useState('height');
  const canEdit = role === 'admin' || role === 'editor';
  const last = (k) => DATA.GROWTH[k][DATA.GROWTH[k].length - 1].v;

  const pendingVax = DATA.VACCINES.filter(v => !v.done);
  const nextVax = pendingVax[0];

  return (
    <div>
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="h-eyebrow">成长数据</div>
          <h1>身体里的小曲线</h1>
          <p>身高 / 体重 / 头围叠加 WHO 标准百分位线，一眼看出进一在区间里的位置。</p>
        </div>
        {canEdit && <button className="btn btn-soft" onClick={() => showToast('录入面板（演示）')}><Icon name="plus" size={16} /> 录入测量</button>}
      </div>

      <div className="metric-cards">
        {Object.keys(METRICS).map(k => (
          <button key={k} className="card metric" onClick={() => setMetric(k)}
                  style={{ textAlign: 'left', cursor: 'pointer', border: metric === k ? '1.5px solid var(--primary)' : '1px solid var(--line)' }}>
            <div className="k">{METRICS[k].label}（最新）</div>
            <div className="v">{last(k)}<small> {METRICS[k].unit}</small></div>
            <div className="pct">{percentile(k)} · 区间内</div>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div className="seg">
          {Object.keys(METRICS).map(k => (
            <button key={k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{METRICS[k].label}</button>
          ))}
        </div>
        <span className="muted" style={{ fontSize: 13 }}>{METRICS[metric].label}生长曲线 · 0–28 月</span>
      </div>

      <GrowthChart metric={metric} />

      <div className="card card-pad" style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span className="entry-type-icon"><Icon name="syringe" size={16} /></span>
          <div className="h-title" style={{ fontSize: 18 }}>疫苗提醒</div>
          {nextVax && <span className="badge todo" style={{ marginLeft: 'auto' }}>下一针：{nextVax.name} · {nextVax.due}</span>}
        </div>
        {DATA.VACCINES.map(v => (
          <div className="vaccine-row" key={v.id}>
            <span className="v-date num">{v.due.slice(5)}</span>
            <span style={{ flex: 1, color: v.done ? 'var(--ink-faint)' : 'var(--ink)', textDecoration: v.done ? 'line-through' : 'none' }}>{v.name}</span>
            {v.done ? <span className="tag" style={{ background: 'var(--surface-2)', color: 'var(--ink-faint)' }}><Icon name="check" size={13} /> 已接种</span>
                    : <span className="badge todo"><Icon name="clock" size={12} /> 待接种</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
window.Growth = Growth;
