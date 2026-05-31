/* ============================================================
   app.jsx  —  shell: 导航 + 路由 + 气质切换 + 角色预览 + tweaks
   ============================================================ */

const DENSITY_MAP = {
  compact: { space: 0.85, radiusScale: 0.82, label: '紧凑' },
  regular: { space: 1.0, radiusScale: 1.0, label: '适中' },
  comfy: { space: 1.18, radiusScale: 1.12, label: '宽松' },
};
const PRESET_DEFAULT_DENSITY = { a: 'regular', b: 'comfy', c: 'regular', d: 'comfy', e: 'comfy', f: 'regular', g: 'regular', h: 'regular', i: 'regular' };

const NAV = [
  { id: 'timeline', label: '时光轴', icon: 'timeline' },
  { id: 'milestones', label: '里程碑', icon: 'milestone' },
  { id: 'plans', label: '学习计划', icon: 'plan' },
  { id: 'growth', label: '成长看板', icon: 'growth' },
  { id: 'users', label: '用户管理', icon: 'users' },
];

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "vibe": "d",
  "primary": "#2f9e60",
  "accent": "#f1812e",
  "density": "comfy",
  "layout": "flow",
  "dark": false
}/*EDITMODE-END*/;

function HeroHeader({ role, onCompose }) {
  const b = DATA.BABY;
  const age = DUTIL.ageString(b.birthday, DATA.TODAY);
  return (
    <div className="hero">
      <Avatar user={{ initial: '一', tone: 'var(--primary)' }} size={76} />
      <div>
        <div className="h-eyebrow" style={{ color: 'var(--primary)' }}>2024 · 01 · 15 出生</div>
        <h2>{b.name} <span className="faint" style={{ fontSize: 16, fontWeight: 500 }}>小名 {b.nickname}</span></h2>
        <div className="age">{age} · 距 18 岁还有 {18 - Math.floor(DUTIL.ageMonths(b.birthday, DATA.TODAY) / 12)} 年</div>
      </div>
      <div className="hero-stats">
        <div className="hero-stat"><div className="v">{DATA.DIARIES.filter(d => !d.unlockAt).length}</div><div className="k">条日记</div></div>
        <div className="hero-stat"><div className="v">{DATA.MILESTONES.length}</div><div className="k">里程碑</div></div>
        <div className="hero-stat"><div className="v">88.4</div><div className="k">身高 cm</div></div>
      </div>
    </div>
  );
}

function VibeMenu({ current, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    window.addEventListener('mousedown', h);
    return () => window.removeEventListener('mousedown', h);
  }, [open]);
  const cur = THEME.PRESETS[current] || THEME.PRESETS.a;
  return (
    <div className="vibe-menu" ref={ref}>
      <button className="vibe-trigger" onClick={() => setOpen(o => !o)} title="切换整体气质">
        <span className="vibe-swatch" style={{ background: cur.swatch }} />
        <span className="vibe-label">{cur.name}</span>
        <Icon name="more" size={15} style={{ opacity: .5 }} />
      </button>
      {open && (
        <div className="vibe-pop">
          <div className="vibe-pop-head">整体气质 · {THEME.VIBES.length} 种</div>
          {THEME.VIBES.map(v => (
            <button key={v.id} className={'vibe-row' + (current === v.id ? ' on' : '')}
                    onClick={() => { onPick(v.id); setOpen(false); }}>
              <span className="vibe-swatch" style={{ background: v.swatch }} />
              <span className="vibe-row-txt">
                <span className="vibe-row-name">{v.name}</span>
                <span className="vibe-row-blurb">{v.blurb}</span>
              </span>
              {current === v.id && <Icon name="check" size={16} style={{ color: 'var(--primary)', flex: '0 0 auto' }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [page, setPage] = useState('timeline');
  const [role, setRole] = useState('admin');
  const [composeSignal, setComposeSignal] = useState(0);
  const [modal, setModal] = useState(null);   // 'letters' | 'export' | 'report'
  const [toastNode, showToast] = useToast();

  // ---- data state ----
  const [diaries, setDiaries] = useState(DATA.DIARIES);
  const [milestones, setMilestones] = useState(DATA.MILESTONES);
  const [plans, setPlans] = useState(DATA.PLANS);
  const [users, setUsers] = useState(DATA.USERS);

  const currentUser = DATA.U['u1'];

  // ---- theme application ----
  useEffect(() => {
    const root = document.documentElement;
    const dens = DENSITY_MAP[t.density] || DENSITY_MAP.regular;
    THEME.apply(root, {
      preset: t.vibe, primary: t.primary, accent: t.accent,
      density: dens.space, radiusScale: dens.radiusScale,
      layout: t.layout, dark: t.dark,
    });
  }, [t.vibe, t.primary, t.accent, t.density, t.layout, t.dark]);

  // ---- vibe switch: load a whole preset look ----
  const switchVibe = (id) => {
    const P = THEME.PRESETS[id];
    setTweak({ vibe: id, primary: P.primary, accent: P.accent, layout: P.layout, density: PRESET_DEFAULT_DENSITY[id] });
  };

  // ---- keyboard shortcuts ----
  useEffect(() => {
    const h = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'c' || e.key === 'C') { setPage('timeline'); setComposeSignal(s => s + 1); }
      if (e.key === 'p' || e.key === 'P') { setPage('timeline'); setComposeSignal(s => s + 1); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // ---- data handlers ----
  const addDiary = (e) => setDiaries(d => [e, ...d]);
  const addMilestone = (e) => setMilestones(m => [...m, e]);
  const togglePlanTask = (planId, taskId) => setPlans(ps => ps.map(p => p.id !== planId ? p : ({
    ...p, tasks: p.tasks.map(tk => tk.id !== taskId ? tk : ({ ...tk, done: !tk.done, at: !tk.done ? DATA.TODAY : null })),
  })));
  const approveUser = (id, r) => setUsers(us => us.map(u => u.id === id ? { ...u, status: 'active', role: r } : u));
  const rejectUser = (id) => setUsers(us => us.map(u => u.id === id ? { ...u, status: 'disabled' } : u));
  const setUserRole = (id, r, reactivate) => setUsers(us => us.map(u => u.id === id ? { ...u, role: r, status: reactivate ? 'active' : u.status } : u));
  const disableUser = (id) => setUsers(us => us.map(u => u.id === id ? { ...u, status: 'disabled' } : u));

  const pendingCount = users.filter(u => u.status === 'pending').length;

  const pageNode = () => {
    switch (page) {
      case 'timeline': return <Timeline diaries={diaries} tags={DATA.TAGS} layout={t.layout} user={currentUser} role={role} onAdd={addDiary} showToast={showToast} composeSignal={composeSignal} onOpen={setModal} />;
      case 'milestones': return <Milestones milestones={milestones} role={role} onAdd={addMilestone} showToast={showToast} />;
      case 'plans': return <Plans plans={plans} role={role} onToggle={togglePlanTask} showToast={showToast} />;
      case 'growth': return <Growth role={role} showToast={showToast} />;
      case 'users': return <Users users={users} role={role} onApprove={approveUser} onReject={rejectUser} onSetRole={setUserRole} onDisable={disableUser} showToast={showToast} />;
      default: return null;
    }
  };

  return (
    <div className="app">
      <div className="shell">
        {/* ---- desktop sidebar ---- */}
        <nav className="sidebar">
          <div className="brand">
            <div className="brand-mark">一</div>
            <div><div className="brand-name">进一</div><div className="brand-sub">成长记录 · SINCE 2024</div></div>
          </div>
          {NAV.map(n => (
            <button key={n.id} className={'nav-item' + (page === n.id ? ' active' : '')} onClick={() => setPage(n.id)}>
              <Icon name={n.icon} size={20} className="nav-ico" /> {n.label}
              {n.id === 'users' && pendingCount > 0 && <span className="nav-badge">{pendingCount}</span>}
            </button>
          ))}
          <div className="sidebar-foot">
            <button className="nav-item" onClick={() => role === 'admin' ? setModal('export') : showToast('仅管理员可全量导出')}>
              <Icon name="download" size={20} className="nav-ico" /> 全量导出
            </button>
            <div style={{ padding: '12px 10px 4px' }}>
              <div className="h-eyebrow" style={{ marginBottom: 7, fontSize: 11 }}>以此身份预览</div>
              <select className="select" style={{ fontSize: 13, padding: '8px 10px' }} value={role} onChange={e => setRole(e.target.value)}>
                <option value="admin">管理员（爸爸）</option>
                <option value="editor">编辑者（小姨）</option>
                <option value="family">家庭成员（奶奶）</option>
                <option value="visitor">访客（舅舅）</option>
              </select>
            </div>
          </div>
        </nav>

        {/* ---- main ---- */}
        <main className="main">
          <header className="topbar">
            <div className="brand-mark only-mobile">一</div>
            <div className="topbar-title only-mobile">{NAV.find(n => n.id === page)?.label}</div>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="top-colors">
                <span className="top-color-lbl">主色</span>
                <input type="color" className="top-swatch" value={t.primary} title="主色 · 点击选色" onChange={e => setTweak('primary', e.target.value)} />
                <span className="top-color-lbl">高亮</span>
                <input type="color" className="top-swatch" value={t.accent} title="高亮色 · 点击选色" onChange={e => setTweak('accent', e.target.value)} />
              </div>
              <button className="icon-btn" title={t.dark ? '切到亮色' : '切到暗色'} onClick={() => setTweak('dark', !t.dark)}>
                <Icon name={t.dark ? 'sun' : 'moon'} size={18} />
              </button>
            </div>
          </header>

          <div className="main-inner">
            {(page === 'timeline') && <HeroHeader role={role} />}
            {pageNode()}
          </div>
        </main>
      </div>

      {/* ---- mobile tab bar ---- */}
      <nav className="tabbar">
        {NAV.map(n => (
          <button key={n.id} className={'tab' + (page === n.id ? ' active' : '')} onClick={() => setPage(n.id)}>
            <Icon name={n.icon} size={23} className="nav-ico" /> {n.label}
            {n.id === 'users' && pendingCount > 0 && <span className="nav-badge" style={{ position: 'absolute', top: 0, right: '50%', marginRight: -26 }}>{pendingCount}</span>}
          </button>
        ))}
      </nav>

      {/* ---- mobile FAB compose ---- */}
      {role !== 'visitor' && (
        <button className="fab" onClick={() => { setPage('timeline'); setComposeSignal(s => s + 1); }}><Icon name="feather" size={24} /></button>
      )}

      {toastNode}

      {modal === 'letters' && <LettersModal role={role} showToast={showToast} onClose={() => setModal(null)} />}
      {modal === 'export' && <ExportModal showToast={showToast} onClose={() => setModal(null)} />}
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} />}

      {/* ---- tweaks ---- */}
      <TweaksPanel>
        <TweakSection label="配色 · 快速" />
        <TweakColor label="主色（绿）" value={t.primary} options={['#2f9e60', '#1f8a4c', '#3aaf6e', '#5b9e3a', '#159b7a']} onChange={v => setTweak('primary', v)} />
        <TweakColor label="高亮（橙）" value={t.accent} options={['#f1812e', '#ef6a1f', '#f59b2b', '#e8833a', '#ff9d4d']} onChange={v => setTweak('accent', v)} />
        <TweakSection label="配色 · 任选" />
        <TweakColor label="主色（色盘）" value={t.primary} onChange={v => setTweak('primary', v)} />
        <TweakColor label="高亮色（色盘）" value={t.accent} onChange={v => setTweak('accent', v)} />
        <TweakToggle label="暗色模式" value={t.dark} onChange={v => setTweak('dark', v)} />
        <TweakSection label="布局" />
        <TweakRadio label="时光轴" value={t.layout} options={[{ value: 'rail', label: '时间线' }, { value: 'flow', label: '单列' }, { value: 'grid', label: '网格' }]} onChange={v => setTweak('layout', v)} />
        <TweakRadio label="圆角密度" value={t.density} options={[{ value: 'compact', label: '紧凑' }, { value: 'regular', label: '适中' }, { value: 'comfy', label: '宽松' }]} onChange={v => setTweak('density', v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
