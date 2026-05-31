/* ============================================================
   timeline.jsx  —  时光轴: 日记流 + 写日记 + 筛选 + 日历
   ============================================================ */

function groupByMonth(diaries) {
  const map = {};
  diaries.forEach(d => {
    const dt = new Date(d.recordedAt);
    const key = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
    (map[key] = map[key] || []).push(d);
  });
  return Object.keys(map).sort().reverse().map(k => ({
    key: k,
    label: k.split('-')[0] + ' 年 ' + MONTH_NAMES[+k.split('-')[1] - 1],
    items: map[k].sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt)),
  }));
}

/* ---------- single entry card ---------- */
function EntryCard({ d, tagMap, userMap, onLike, liked }) {
  const author = userMap[d.by];
  const isLocked = !!d.unlockAt && new Date(d.unlockAt) > new Date(DATA.TODAY);
  if (isLocked) {
    return (
      <div className="entry locked-card entry-pad">
        <div className="entry-head">
          <span className="entry-type-icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-faint)' }}><Icon name="lock" size={16} /></span>
          <span className="entry-when">写给未来的信</span>
          <span className="entry-author"><Avatar user={author} size={20} /> {author.name}</span>
        </div>
        <div className="entry-body muted" style={{ fontStyle: 'italic' }}>
          一封锁定的信 · 将在 <b className="num" style={{ color: 'var(--ink-soft)' }}>2042-01-15</b> · 进一 18 岁生日解锁
        </div>
        <div className="faint" style={{ fontSize: 12.5, marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="lock" size={13} /> 未到解锁时间，所有人（含管理员）均不可见内容
        </div>
      </div>
    );
  }
  const photos = d.photos || [];
  const mediaClass = photos.length === 1 ? 'one' : photos.length === 2 ? 'two' : 'many';
  return (
    <div className="entry entry-pad">
      <div className="entry-head">
        <span className="entry-type-icon"><Icon name={TYPE_ICON[d.type]} size={17} /></span>
        <span className="entry-when">{fmtDate(d.recordedAt)} · {fmtTime(d.recordedAt)}</span>
        <span className="entry-author"><Avatar user={author} size={20} /> {author.name}记</span>
      </div>
      <div className={'entry-body' + (d.type === 'text' || d.type === 'audio' ? ' dia' : '')}>{d.text}</div>

      {d.type === 'audio' && d.audio && (
        <div className="card card-pad" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12, background: 'var(--surface-2)', boxShadow: 'none', padding: '12px 14px' }}>
          <span className="entry-type-icon"><Icon name="mic" size={16} /></span>
          <div style={{ flex: 1, display: 'flex', gap: 3, alignItems: 'center' }}>
            {Array.from({ length: 26 }).map((_, i) => (
              <span key={i} style={{ flex: 1, height: 4 + Math.abs(Math.sin(i * 1.7)) * 20, background: 'var(--line-strong)', borderRadius: 2 }} />
            ))}
          </div>
          <span className="num faint" style={{ fontSize: 12 }}>0:{String(d.audio.dur).padStart(2, '0')}</span>
        </div>
      )}
      {d.type === 'audio' && d.audio?.transcript && (
        <div className="faint" style={{ fontSize: 13, marginTop: 8, display: 'flex', gap: 6 }}>
          <Icon name="text" size={14} style={{ flex: '0 0 auto', marginTop: 2 }} /> 转文字：{d.audio.transcript}
        </div>
      )}

      {photos.length > 0 && (
        <div className={'entry-media ' + mediaClass}>
          {photos.slice(0, 6).map((p, i) => (
            <Photo key={i} label={p} style={d.type === 'video' && i === 0 ? { aspectRatio: '16/10' } : undefined} />
          ))}
        </div>
      )}
      {d.type === 'video' && d.video && (
        <div className="ph" style={{ aspectRatio: '16/9', marginTop: photos.length ? 7 : 13 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="video" size={14} /> 视频 · {Math.floor(d.video.dur / 60)}:{String(d.video.dur % 60).padStart(2, '0')} · 已转码</span>
        </div>
      )}

      {d.tags && d.tags.length > 0 && (
        <div className="entry-tags">{d.tags.map(t => <TagPill key={t} tag={tagMap[t]} />)}</div>
      )}

      <div className="entry-foot">
        <button onClick={() => onLike(d.id)} style={liked ? { color: 'var(--primary)' } : undefined}>
          <Icon name="heart" size={16} fill={liked ? 'currentColor' : 'none'} /> {liked ? '心疼了' : '心疼'}
        </button>
        <button><Icon name="comment" size={16} /> 留言</button>
      </div>
    </div>
  );
}

/* ---------- mini calendar ---------- */
function MiniCal({ diaries, selDay, onSel }) {
  const [cursor, setCursor] = useState(new Date('2026-05-01T00:00:00'));
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  let first = new Date(y, m, 1).getDay(); first = first === 0 ? 6 : first - 1; // mon-first
  const haveSet = new Set(diaries.map(d => { const dt = new Date(d.recordedAt); return dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate(); }));
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  const key = (d) => y + '-' + m + '-' + d;
  return (
    <div className="card cal">
      <div className="cal-head">
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setCursor(new Date(y, m - 1, 1))}><Icon name="left" size={15} /></button>
        <span className="my">{y} 年 {MONTH_NAMES[m]}</span>
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setCursor(new Date(y, m + 1, 1))}><Icon name="right" size={15} /></button>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map(w => <div key={w} className="cal-wd">{w}</div>)}
        {cells.map((d, i) => d === null ? <div key={'e' + i} /> : (
          <button key={d} className={'cal-day' + (haveSet.has(key(d)) ? ' has' : '') + (selDay === key(d) ? ' sel' : '')}
                  onClick={() => onSel(selDay === key(d) ? null : key(d))}>{d}</button>
        ))}
      </div>
    </div>
  );
}

/* ---------- compose modal ---------- */
function ComposeModal({ onClose, onSubmit, tags, user }) {
  const [type, setType] = useState('text');
  const [text, setText] = useState('');
  const [sel, setSel] = useState([]);
  const [photos, setPhotos] = useState([]);
  const ta = useRef(null);
  useEffect(() => { ta.current && ta.current.focus(); }, []);
  const types = [
    { k: 'text', label: '图文', ic: 'text' },
    { k: 'image', label: '照片', ic: 'image' },
    { k: 'video', label: '视频', ic: 'video' },
    { k: 'audio', label: '语音', ic: 'mic' },
  ];
  const toggleTag = (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const addPhoto = () => setPhotos(p => [...p, '新照片 ' + (p.length + 1)]);
  const submit = () => {
    if (!text.trim() && photos.length === 0) return;
    const entry = {
      id: 'd' + Date.now(), type, by: user.id,
      recordedAt: new Date().toISOString(),
      text: text.trim() || '（无文字）', tags: sel,
    };
    if (type === 'image' || photos.length) entry.photos = photos.length ? photos : ['新照片'];
    if (type === 'video') entry.video = { dur: 30, status: 'done' };
    if (type === 'audio') entry.audio = { dur: 20, transcript: '（语音转写处理中…）' };
    onSubmit(entry);
  };
  return (
    <Modal title="记一条 · 进一" icon={<Icon name="feather" size={17} />} onClose={onClose}
      foot={<>
        <button className="btn btn-ghost" onClick={onClose}>取消</button>
        <button className="btn btn-primary" onClick={submit} disabled={!text.trim() && !photos.length}><Icon name="check" size={16} /> 记下来</button>
      </>}>
      <div className="field">
        <label>类型</label>
        <div className="type-pick">
          {types.map(t => (
            <button key={t.k} className={'type-opt' + (type === t.k ? ' on' : '')} onClick={() => setType(t.k)}>
              <Icon name={t.ic} size={20} />{t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>{type === 'audio' ? '说点什么（会自动转文字）' : '今天想记下的'}</label>
        <div className="rt-bar">
          <button className="rt-btn" style={{ fontWeight: 800 }} title="加粗">B</button>
          <button className="rt-btn" style={{ fontStyle: 'italic' }} title="斜体">i</button>
          <button className="rt-btn" title="列表">≔</button>
          <button className="rt-btn" title="标题">H</button>
          <span style={{ flex: 1 }} />
          <button className="rt-btn" title="表情">☺</button>
        </div>
        <textarea ref={ta} className="textarea" value={text} onChange={e => setText(e.target.value)}
                  placeholder="比如：今天一一第一次自己……" />
      </div>

      {(type === 'image' || type === 'video') && (
        <div className="field">
          <label>{type === 'video' ? '视频' : '照片'}（前端直传 OSS）</label>
          {photos.length > 0 && (
            <div className="entry-media many" style={{ marginBottom: 10 }}>
              {photos.map((p, i) => <Photo key={i} label={p} style={{ aspectRatio: '1' }} />)}
            </div>
          )}
          <div className="drop" onClick={addPhoto}>
            <Icon name={type === 'video' ? 'video' : 'image'} size={24} style={{ marginBottom: 6 }} />
            <div style={{ fontSize: 13 }}>点击或拖拽{type === 'video' ? '视频' : '照片'}到这里 · 自动按 EXIF 拍摄时间排序</div>
          </div>
        </div>
      )}

      <div className="field" style={{ marginBottom: 4 }}>
        <label>标签</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {tags.map(t => <TagPill key={t.id} tag={t} active={sel.includes(t.id)} onClick={() => toggleTag(t.id)} />)}
        </div>
      </div>
    </Modal>
  );
}

/* ---------- timeline page ---------- */
function Timeline({ diaries, tags, layout, user, role, onAdd, showToast, composeSignal, onOpen }) {
  const [filterTag, setFilterTag] = useState(null);
  const [selDay, setSelDay] = useState(null);
  const [composing, setComposing] = useState(false);
  const [likes, setLikes] = useState({});
  const tagMap = useMemo(() => Object.fromEntries(tags.map(t => [t.id, t])), [tags]);
  const userMap = DATA.U;

  useEffect(() => { if (composeSignal) setComposing(true); }, [composeSignal]);

  const filtered = useMemo(() => diaries.filter(d => {
    if (filterTag && !(d.tags || []).includes(filterTag)) return false;
    if (selDay) { const dt = new Date(d.recordedAt); if (selDay !== dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate()) return false; }
    return true;
  }), [diaries, filterTag, selDay]);

  const groups = useMemo(() => groupByMonth(filtered), [filtered]);
  const canWrite = role !== 'visitor';

  const like = (id) => setLikes(l => ({ ...l, [id]: !l[id] }));

  const renderGroup = (g) => {
    if (layout === 'rail') {
      return (
        <div key={g.key}>
          <div className="month-sep"><span className="m">{g.label}</span><span className="c">{g.items.length} 条</span><span className="ln" /></div>
          <div className="tl-rail">
            {g.items.map(d => {
              const dt = new Date(d.recordedAt);
              return (
                <div className="rail-row" key={d.id}>
                  <div className="rail-time"><div className="d">{dt.getDate()}</div><div className="wd">{weekdayCN(d.recordedAt)}</div></div>
                  <div className="rail-line"><span className="rail-dot" /><EntryCard d={d} tagMap={tagMap} userMap={userMap} onLike={like} liked={likes[d.id]} /></div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return (
      <div key={g.key}>
        <div className="month-sep"><span className="m">{g.label}</span><span className="c">{g.items.length} 条</span><span className="ln" /></div>
        <div className={layout === 'grid' ? 'tl-grid' : 'tl-flow'}>
          {g.items.map(d => <EntryCard key={d.id} d={d} tagMap={tagMap} userMap={userMap} onLike={like} liked={likes[d.id]} />)}
        </div>
      </div>
    );
  };

  return (
    <div className="with-aside">
      <div>
        <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="h-eyebrow">时光轴</div>
            <h1>一一的每一天</h1>
            <p>按时间记录进一的图文、视频与语音日记。{canWrite ? '随手记一条，门槛越低越记得久。' : '你以访客身份浏览，仅可阅读。'}</p>
          </div>
          {canWrite && <button className="btn btn-primary" onClick={() => setComposing(true)}><Icon name="feather" size={16} /> 写日记</button>}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <span className={'chip' + (!filterTag ? ' on' : '')} onClick={() => setFilterTag(null)}>全部</span>
          {tags.map(t => <TagPill key={t.id} tag={t} active={filterTag === t.id} onClick={() => setFilterTag(filterTag === t.id ? null : t.id)} />)}
        </div>

        <div className="feature-row">
          <button className="feature-btn" onClick={() => onOpen('letters')}><span className="fb-ic"><Icon name="mail" size={17} /></span> 写给未来的信</button>
          <button className="feature-btn" onClick={() => onOpen('report')}><span className="fb-ic"><Icon name="sparkle" size={17} /></span> AI 月报</button>
          {role === 'admin' && <button className="feature-btn" onClick={() => onOpen('export')}><span className="fb-ic"><Icon name="book" size={17} /></span> 导出 / 印成书</button>}
        </div>
        {selDay && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '10px 0', fontSize: 13 }} className="muted">
            <Icon name="calendar" size={15} /> 已筛选某一天
            <button className="chip" onClick={() => setSelDay(null)}>清除 ✕</button>
          </div>
        )}

        <div style={{ marginTop: 8 }}>
          {groups.length ? groups.map(renderGroup) : (
            <div className="empty"><Photo label="暂无记录" style={{ width: 120, height: 90 }} /><div style={{ marginTop: 14 }}>这个筛选下还没有记录</div></div>
          )}
        </div>
      </div>

      <aside className="aside">
        <MiniCal diaries={diaries} selDay={selDay} onSel={setSelDay} />
        <div className="card card-pad">
          <div className="h-eyebrow" style={{ marginBottom: 10 }}>那年今日</div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Photo label="1 年前" style={{ width: 56, height: 56, flex: '0 0 auto' }} />
            <div style={{ fontSize: 13, lineHeight: 1.5 }} className="serif">去年今天，一一还在学扶站，扶着茶几挪了两步就坐墩儿。</div>
          </div>
        </div>
        <div className="card card-pad">
          <div className="h-eyebrow" style={{ marginBottom: 10 }}>快捷键</div>
          <div className="muted" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 7 }}>
            <span><kbd className="num" style={{ background: 'var(--surface-2)', padding: '2px 8px', borderRadius: 6 }}>C</kbd> 写日记</span>
            <span><kbd className="num" style={{ background: 'var(--surface-2)', padding: '2px 8px', borderRadius: 6 }}>P</kbd> 上传照片</span>
          </div>
        </div>
      </aside>

      {composing && <ComposeModal onClose={() => setComposing(false)} tags={tags} user={user}
        onSubmit={(e) => { onAdd(e); setComposing(false); showToast('已记下一条 · ' + fmtDate(e.recordedAt)); }} />}
    </div>
  );
}

window.Timeline = Timeline;
