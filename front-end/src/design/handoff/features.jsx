/* ============================================================
   features.jsx  —  写给未来的信 · PDF导出/印成书 · AI 月报
   ============================================================ */

/* ---------- countdown helper ---------- */
function untilLabel(unlockAt) {
  const now = new Date(DATA.TODAY + 'T00:00:00');
  const u = new Date(unlockAt);
  const ms = u - now;
  if (ms <= 0) return { open: true, text: '已可开启' };
  const days = Math.ceil(ms / 86400000);
  const years = Math.floor(days / 365);
  if (years >= 1) return { open: false, text: '还有 ' + years + ' 年' };
  if (days >= 30) return { open: false, text: '还有 ' + Math.round(days / 30) + ' 个月' };
  return { open: false, text: '还有 ' + days + ' 天' };
}
function ymd(iso) { const d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

/* ============================================================
   写给未来的信
   ============================================================ */
function LettersModal({ onClose, role, showToast }) {
  const canWrite = role !== 'visitor';
  const [letters, setLetters] = useState(DATA.LETTERS);
  const [view, setView] = useState('list');         // list | read | compose
  const [sel, setSel] = useState(null);
  const [revealed, setRevealed] = useState(false);   // preview-unlock for sealed
  // compose state
  const [text, setText] = useState('');
  const [occ, setOcc] = useState(DATA.LETTER_OCCASIONS[2]);

  const open = (l) => { setSel(l); setRevealed(false); setView('read'); };
  const submit = () => {
    if (!text.trim()) return;
    const l = { id: 'L' + Date.now(), to: occ.label + '的进一', occasion: occ.age + ' · ' + occ.label, by: 'u1', createdAt: new Date().toISOString(), unlockAt: occ.date + 'T00:00:00', preview: text.slice(0, 22) + '…', body: text.trim() };
    setLetters(ls => [l, ...ls]);
    setText(''); setView('list'); showToast('已封存一封信 · ' + occ.label + '解锁');
  };

  let body;
  if (view === 'compose') {
    body = (
      <Modal title="封存一封信" icon={<Icon name="mail" size={17} />} onClose={onClose} maxWidth={620}
        foot={<>
          <button className="btn btn-ghost" onClick={() => setView('list')}>返回</button>
          <button className="btn btn-primary" onClick={submit} disabled={!text.trim()}><Icon name="lock" size={15} /> 封存这封信</button>
        </>}>
        <div className="field">
          <label>在哪一刻解锁?</label>
          <div className="occ-pick">
            {DATA.LETTER_OCCASIONS.map(o => (
              <button key={o.key} className={'occ-opt' + (occ.key === o.key ? ' on' : '')} onClick={() => setOcc(o)}>
                {o.label} <span className="faint num" style={{ fontSize: 11 }}>· {o.date.slice(0, 4)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>写给{occ.age}的进一</label>
          <textarea className="textarea" style={{ minHeight: 180 }} value={text} onChange={e => setText(e.target.value)}
            placeholder={'此刻你还……\n等你读到这封信时……'} />
        </div>
        <div className="letter-sealed-note">
          <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
          <span>封存后,这封信在 <b className="num">{occ.date}</b> 之前对所有人（包括你自己与管理员）不可见,到期自动解锁。</span>
        </div>
      </Modal>
    );
  } else if (view === 'read' && sel) {
    const u = untilLabel(sel.unlockAt);
    const showBody = u.open || revealed;
    body = (
      <Modal title={sel.to} icon={<Icon name="mail" size={17} />} onClose={onClose} maxWidth={640}
        foot={<button className="btn btn-ghost" onClick={() => setView('list')}><Icon name="arrowback" size={15} /> 返回信箱</button>}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <span className="badge" style={{ background: 'var(--primary-soft)', color: 'color-mix(in oklab, var(--primary) 75%, var(--ink))' }}>{sel.occasion}</span>
          <span className="muted" style={{ fontSize: 12.5 }}>由 {DATA.U[sel.by].name} 写于 {ymd(sel.createdAt)}</span>
          <span className="countdown" style={{ marginLeft: 'auto' }}><Icon name={u.open ? 'mail' : 'lock'} size={14} /> {u.open ? '已解锁 · ' + ymd(sel.unlockAt) : u.text + ' · ' + ymd(sel.unlockAt)}</span>
        </div>
        {showBody ? (
          <div className={'letter-paper' + (revealed && !u.open ? ' unseal' : '')}>
            <div className="l-body">{sel.body}</div>
          </div>
        ) : (
          <div>
            <div className="letter-paper" style={{ display: 'grid', placeItems: 'center', minHeight: 200, background: 'var(--surface-2)', backgroundImage: 'none' }}>
              <div style={{ textAlign: 'center', color: 'var(--ink-faint)' }}>
                <div className="wax" style={{ position: 'static', margin: '0 auto 14px', width: 56, height: 56 }}><Icon name="lock" size={22} /></div>
                <div className="serif" style={{ fontSize: 16, color: 'var(--ink-soft)' }}>这封信尚未到解锁时间</div>
                <div className="num" style={{ fontSize: 13, marginTop: 4 }}>{u.text} · {ymd(sel.unlockAt)}</div>
              </div>
            </div>
            <div className="letter-sealed-note" style={{ marginTop: 14 }}>
              <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
              <span>真实系统中,加锁内容到期前对任何角色都不可见。下面是给你（演示用）的<b>预览解锁效果</b>:</span>
            </div>
            <button className="btn btn-soft" style={{ marginTop: 12 }} onClick={() => setRevealed(true)}>
              <Icon name="sparkle" size={15} /> 预览解锁效果
            </button>
          </div>
        )}
      </Modal>
    );
  } else {
    body = (
      <Modal title="写给未来的信" icon={<Icon name="mail" size={17} />} onClose={onClose} maxWidth={680}
        foot={canWrite ? <button className="btn btn-primary" onClick={() => setView('compose')}><Icon name="plus" size={15} /> 写一封新信</button> : null}>
        <div className="letter-intro">
          <span className="entry-type-icon" style={{ width: 40, height: 40 }}><Icon name="mail" size={20} /></span>
          <div style={{ fontSize: 13.5, lineHeight: 1.6 }} className="muted">
            把此刻想对未来的进一说的话封存起来,设定一个解锁时刻——上学、十岁、十八岁成人礼……到期才会自动开启。
          </div>
        </div>
        <div className="letter-grid">
          {letters.map(l => {
            const u = untilLabel(l.unlockAt);
            return (
              <div key={l.id} className={'envelope' + (u.open ? ' unlocked' : '')} onClick={() => open(l)}>
                <div className="wax"><Icon name={u.open ? 'mail' : 'lock'} size={16} /></div>
                <div className="env-body">
                  <div className="env-to">致 {l.to}</div>
                  <div className="env-occ">{l.occasion}</div>
                </div>
                <div className="env-foot">
                  <span className="countdown"><Icon name="clock" size={13} /> {u.open ? ymd(l.unlockAt) : u.text}</span>
                  <span className={'env-status ' + (u.open ? 'open' : 'sealed')}>{u.open ? '可开启' : '已封存'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    );
  }
  return body;
}

/* ============================================================
   PDF 导出 / 印成书
   ============================================================ */
function ExportModal({ onClose, showToast }) {
  const [tab, setTab] = useState('book');
  const [prog, setProg] = useState(0);
  const [exporting, setExporting] = useState(false);
  const runExport = () => {
    setExporting(true); setProg(0);
    let p = 0;
    const t = setInterval(() => {
      p += Math.random() * 22 + 8;
      if (p >= 100) { p = 100; clearInterval(t); setTimeout(() => { setExporting(false); showToast('export.zip 已就绪 · 已开始下载'); }, 350); }
      setProg(Math.min(100, Math.round(p)));
    }, 260);
  };

  return (
    <Modal title="导出与备份" icon={<Icon name="download" size={17} />} onClose={onClose} maxWidth={600}
      foot={tab === 'book'
        ? <button className="btn btn-primary" onClick={() => showToast('正在生成 PDF · 约 86 页')}><Icon name="book" size={15} /> 导出 PDF / 印成书</button>
        : <button className="btn btn-primary" onClick={runExport} disabled={exporting}>{exporting ? '导出中 ' + prog + '%' : <><Icon name="download" size={15} /> 开始全量导出</>}</button>}>
      <div className="export-tabs seg">
        <button className={tab === 'book' ? 'on' : ''} onClick={() => setTab('book')}>印成书 (PDF)</button>
        <button className={tab === 'zip' ? 'on' : ''} onClick={() => setTab('zip')}>全量导出 (zip)</button>
      </div>

      {tab === 'book' ? (
        <div>
          <div className="book-stage">
            <div className="book">
              <div className="book-cover">
                <div className="bc-eyebrow">成长纪念册</div>
                <h2>进一</h2>
                <div className="bc-sub">2024 — 2026 · 卷一</div>
                <Photo label="封面照片" className="bc-photo" style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }} />
                <div className="bc-sub" style={{ marginTop: 0 }}>共 86 页 · 含 142 张照片</div>
              </div>
            </div>
          </div>
          <div className="book-pages-thumbs">
            <div className="page-thumb"><div className="pt-h" /><div className="pt-img ph" /><div className="pt-l" style={{ width: '90%' }} /><div className="pt-l" style={{ width: '70%' }} /><div className="pt-cap">5 月 · 第一次分享</div></div>
            <div className="page-thumb"><div className="pt-h" style={{ width: '40%' }} /><div style={{ display: 'flex', gap: 4 }}><div className="pt-img ph" style={{ flex: 1 }} /><div className="pt-img ph" style={{ flex: 1 }} /></div><div className="pt-l" style={{ width: '80%', marginTop: 6 }} /><div className="pt-cap">里程碑 · 走路</div></div>
            <div className="page-thumb"><div className="pt-h" style={{ width: '55%' }} /><div className="pt-l" /><div className="pt-l" style={{ width: '88%' }} /><div className="pt-img ph" style={{ marginTop: 6 }} /><div className="pt-cap">成长曲线</div></div>
          </div>
          <p className="muted" style={{ fontSize: 12.5, textAlign: 'center', marginTop: 16 }}>按时间自动排版 · 可印成实体书,物理介质永不依赖系统存活</p>
        </div>
      ) : (
        <div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>一个命令产出「脱离本系统也可读」的完整副本——这是开发者消失后,家人仍能取走全部记录的保底方案。</p>
          <div className="export-info">
            {[
              ['text', 'data.json', '全部结构化数据(日记 / 里程碑 / 成长 / 计划 / 信件)'],
              ['image', 'media/', '全部原始照片与视频,按 babies/{id}/ 组织'],
              ['book', '静态站点', '双击 index.html 即可离线浏览的时光轴'],
              ['download', 'README', '数据结构说明,便于未来迁移'],
            ].map(([ic, t, d]) => (
              <div className="export-line" key={t}>
                <span className="ei-ic"><Icon name={ic} size={16} /></span>
                <div><b>{t}</b><div className="muted" style={{ fontSize: 12.5 }}>{d}</div></div>
              </div>
            ))}
          </div>
          {exporting && <div className="progress" style={{ marginTop: 18 }}><i style={{ width: prog + '%' }} /></div>}
        </div>
      )}
    </Modal>
  );
}

/* ============================================================
   AI 月报
   ============================================================ */
function ReportModal({ onClose }) {
  const r = DATA.REPORTS['2026-05'];
  const [gen, setGen] = useState(true);
  useEffect(() => { const t = setTimeout(() => setGen(false), 1400); return () => clearTimeout(t); }, []);
  const regen = () => { setGen(true); setTimeout(() => setGen(false), 1400); };

  return (
    <Modal title="AI 月报" icon={<Icon name="sparkle" size={17} />} onClose={onClose} maxWidth={680}
      foot={<>
        <span className="muted" style={{ fontSize: 12, marginRight: 'auto' }}>由 AI 基于本月记录生成 · 结果已缓存</span>
        <button className="btn btn-ghost" onClick={regen} disabled={gen}><Icon name="sparkle" size={15} /> 重新生成</button>
      </>}>
      <div className="report-head">
        <div>
          <div className="h-eyebrow">月度小结 · {r.babyAge}</div>
          <div className="h-title" style={{ fontSize: 24, marginTop: 2 }}>进一 · {r.period}</div>
        </div>
        <span className="tag" style={{ marginLeft: 'auto' }}><Icon name="sparkle" size={13} /> AI 生成</span>
      </div>

      {gen ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
          <div className="shimmer" style={{ height: 120 }} />
          <div className="shimmer" style={{ height: 16, width: '90%' }} />
          <div className="shimmer" style={{ height: 16, width: '96%' }} />
          <div className="shimmer" style={{ height: 16, width: '70%' }} />
          <div style={{ display: 'flex', gap: 10 }}>{[0, 1, 2, 3].map(i => <div key={i} className="shimmer" style={{ height: 64, flex: 1 }} />)}</div>
          <div className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 4 }}><Icon name="sparkle" size={14} /> 正在阅读本月 5 条记录、11 张照片,生成小结…</div>
        </div>
      ) : (
        <div>
          <div className="report-cover ph"><Photo label={r.cover} style={{ position: 'absolute', inset: 0 }} /><div className="rc-label"><div className="serif" style={{ fontSize: 18, fontWeight: 700 }}>本月封面 · {r.highlights[0].date}</div></div></div>
          <div className="report-narrative">{r.narrative}</div>

          <div className="stat-tiles">
            {r.stats.map(s => (
              <div className="stat-tile" key={s.k}><div className="st-v">{s.v}<small> {s.unit}</small></div><div className="st-k">{s.k}</div></div>
            ))}
          </div>

          <div className="h-title" style={{ fontSize: 17, margin: '20px 0 12px' }}>本月高光</div>
          <div className="hl-grid">
            {r.highlights.map((h, i) => (
              <div className="hl-card" key={i}><Photo label={h.photo} /><div className="hl-cap">{h.caption}</div><div className="hl-date">{h.date}</div></div>
            ))}
          </div>

          <div className="h-title" style={{ fontSize: 17, margin: '22px 0 10px' }}>本月达成</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {r.milestones.map(m => <span key={m} className="chip on"><Icon name="star" size={13} /> {m}</span>)}
          </div>

          <div className="h-title" style={{ fontSize: 17, margin: '22px 0 10px' }}>AI 听见的新词</div>
          <div className="word-cloud">
            {r.words.map(w => <span key={w} className="word-chip">{w}</span>)}
          </div>
        </div>
      )}
    </Modal>
  );
}

Object.assign(window, { LettersModal, ExportModal, ReportModal });
