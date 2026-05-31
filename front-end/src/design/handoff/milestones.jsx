/* ============================================================
   milestones.jsx  —  里程碑: 按月龄时间线
   ============================================================ */
function Milestones({ milestones, role, onAdd, showToast }) {
  const canEdit = role === 'admin' || role === 'editor';
  const sorted = [...milestones].sort((a, b) => new Date(b.happenedAt) - new Date(a.happenedAt));
  const ageM = (d) => DUTIL.ageMonths(DATA.BABY.birthday, d);
  const ageLabel = (m) => m < 12 ? m + ' 个月' : (Math.floor(m / 12) + ' 岁' + (m % 12 ? ' ' + (m % 12) + ' 个月' : ''));

  const [adding, setAdding] = useState(null);

  const addPreset = (name) => {
    const e = { id: 'm' + Date.now(), title: name, happenedAt: DATA.TODAY, media: null, done: true, custom: true };
    onAdd(e); showToast('已添加里程碑 · ' + name);
  };

  return (
    <div>
      <div className="page-head">
        <div className="h-eyebrow">里程碑</div>
        <h1>成长大事记</h1>
        <p>进一的每一个「第一次」，按月龄排在一条线上。{canEdit ? '' : '家庭成员与访客可浏览，管理与编辑由管理员/编辑者维护。'}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 280px', gap: 30, alignItems: 'start' }} className="ms-layout">
        <div className="ms-rail">
          {sorted.map(m => {
            const months = ageM(m.happenedAt);
            return (
              <div className={'ms-node done'} key={m.id}>
                <div className="ms-age">{ageLabel(months)} · {fmtDate(m.happenedAt)} {new Date(m.happenedAt).getFullYear()}{m.custom ? ' · 自定义' : ''}</div>
                <div className="ms-card">
                  {m.media ? <Photo label={m.media} /> : (
                    <div className="ph" style={{ width: 92, height: 72, background: 'var(--surface-2)' }}><span style={{ background: 'none' }}><Icon name="star" size={20} /></span></div>
                  )}
                  <div>
                    <h4>{m.title}</h4>
                    <div className="muted" style={{ fontSize: 13 }}>{m.media ? '已关联 1 个媒体证据' : '暂无媒体证据'}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="aside" style={{ position: 'sticky', top: 90 }}>
          <div className="card card-pad">
            <div className="h-eyebrow" style={{ marginBottom: 4 }}>里程碑进度</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '6px 0 2px' }}>
              <span className="num" style={{ fontSize: 34, fontWeight: 700 }}>{milestones.length}</span>
              <span className="muted" style={{ fontSize: 13 }}>个已达成</span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>最近：{sorted[0]?.title}</div>
          </div>

          {canEdit && (
            <div className="card card-pad">
              <div className="h-eyebrow" style={{ marginBottom: 12 }}>预设 · 点一下添加</div>
              <div className="ms-grid">
                {DATA.MS_PRESETS.map(p => (
                  <button key={p} className="ms-preset" onClick={() => addPreset(p)}>
                    <span className="ms-emoji"><Icon name="plus" size={22} /></span>{p}
                  </button>
                ))}
              </div>
              <div className="faint" style={{ fontSize: 12, marginTop: 12, textAlign: 'center' }}>也可自定义任意事件</div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
window.Milestones = Milestones;
