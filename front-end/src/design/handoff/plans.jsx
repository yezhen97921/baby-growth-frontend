/* ============================================================
   plans.jsx  —  学习计划: 任务打卡 + 完成率
   ============================================================ */
const STATUS_META = {
  active: { label: '进行中', cls: 'active' },
  done: { label: '已结束', cls: 'done' },
  not_started: { label: '未开始', cls: 'todo' },
};

function PlanCard({ plan, role, onToggle, showToast }) {
  const canCheck = role === 'admin' || role === 'editor';
  const [justId, setJustId] = useState(null);
  const doneCount = plan.tasks.filter(t => t.done).length;
  const pct = plan.tasks.length ? doneCount / plan.tasks.length : 0;
  const meta = STATUS_META[plan.status];

  const toggle = (t) => {
    if (!canCheck) { showToast('只有管理员/编辑者可管理计划'); return; }
    if (!t.done) { setJustId(t.id); setTimeout(() => setJustId(null), 340); showToast('打卡成功 · ' + t.title); }
    onToggle(plan.id, t.id);
  };

  return (
    <div className="card plan-card">
      <div className="plan-head">
        <Ring pct={pct} />
        <div className="plan-meta">
          <h3>{plan.title}</h3>
          <div className="sub">{plan.sub} · {doneCount}/{plan.tasks.length} 已完成</div>
        </div>
        <div className="plan-status"><span className={'badge ' + meta.cls}>{meta.label}</span></div>
      </div>
      <div className="tasks">
        {plan.tasks.map(t => (
          <div className={'task' + (t.done ? ' done' : '')} key={t.id}>
            <button className={'check' + (t.done ? ' on' : '') + (justId === t.id ? ' just' : '')} onClick={() => toggle(t)} aria-label="打卡">
              <Icon name="check" size={15} />
            </button>
            <span className="task-title">{t.title}</span>
            {t.done && t.at && <span className="task-when">{t.at}</span>}
          </div>
        ))}
      </div>
      {plan.status === 'done' && plan.review && (
        <div className="card-pad" style={{ borderTop: '1px solid var(--line)', background: 'var(--surface-2)' }}>
          <div className="h-eyebrow" style={{ marginBottom: 6 }}>复盘笔记</div>
          <div className="serif" style={{ fontSize: 15 }}>{plan.review}</div>
        </div>
      )}
    </div>
  );
}

function Plans({ plans, role, onToggle, showToast }) {
  const total = plans.reduce((a, p) => a + p.tasks.length, 0);
  const done = plans.reduce((a, p) => a + p.tasks.filter(t => t.done).length, 0);
  return (
    <div>
      <div className="page-head">
        <div className="h-eyebrow">学习计划</div>
        <h1>主动陪他长大</h1>
        <p>把「希望陪他做到的事」拆成阶段计划与任务，打卡即更新完成率。比被动记录多一份主动规划。</p>
      </div>

      <div className="metric-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="card metric"><div className="k">进行中计划</div><div className="v">{plans.filter(p => p.status === 'active').length}</div></div>
        <div className="card metric"><div className="k">累计任务</div><div className="v">{total}</div></div>
        <div className="card metric"><div className="k">总完成率</div><div className="v">{Math.round(done / total * 100)}<small>%</small></div></div>
      </div>

      {plans.map(p => <PlanCard key={p.id} plan={p} role={role} onToggle={onToggle} showToast={showToast} />)}
    </div>
  );
}
window.Plans = Plans;
