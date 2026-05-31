/* ============================================================
   data.js  —  进一 的成长数据(假数据，温暖可信）
   Plain script. Exposes window.DATA + window.DUTIL helpers.
   ============================================================ */
(function () {
  const BABY = {
    name: '进一',
    nickname: '一一',
    birthday: '2024-01-15',
    gender: 'boy',
  };

  // ---- date helpers ----
  function parse(d) { return new Date(d + (d.length <= 10 ? 'T00:00:00' : '')); }
  function monthsBetween(from, to) {
    const a = parse(from), b = parse(to);
    let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) m -= 1;
    return m;
  }
  function ageString(birthday, at) {
    const m = monthsBetween(birthday, at || '2026-05-30');
    const y = Math.floor(m / 12), mm = m % 12;
    if (y <= 0) return mm + ' 个月';
    if (mm === 0) return y + ' 岁';
    return y + ' 岁 ' + mm + ' 个月';
  }
  function ageMonths(birthday, at) { return monthsBetween(birthday, at); }

  const TODAY = '2026-05-30';

  // ---- tags ----
  const TAGS = [
    { id: 't1', name: '第一次', color: '#c98a5e' },
    { id: 't2', name: '日常', color: '#8a9a6b' },
    { id: 't3', name: '出游', color: '#7088b0' },
    { id: 't4', name: '美食', color: '#cf8a6a' },
    { id: 't5', name: '生病', color: '#b07d96' },
    { id: 't6', name: '语言', color: '#6f8f6a' },
  ];

  // ---- users ----
  const USERS = [
    { id: 'u1', name: '爸爸', email: 'dad@jinyi.home', role: 'admin', status: 'active', initial: '爸', tone: '#c98a5e', joined: '2024-01-10' },
    { id: 'u2', name: '妈妈', email: 'mom@jinyi.home', role: 'admin', status: 'active', initial: '妈', tone: '#b07d96', joined: '2024-01-10' },
    { id: 'u3', name: '奶奶', email: 'nainai@jinyi.home', role: 'family', status: 'active', initial: '奶', tone: '#8a9a6b', joined: '2024-03-02' },
    { id: 'u4', name: '外婆', email: 'waipo@jinyi.home', role: 'family', status: 'active', initial: '婆', tone: '#7088b0', joined: '2024-04-18' },
    { id: 'u5', name: '小姨', email: 'xiaoyi@jinyi.home', role: 'editor', status: 'active', initial: '姨', tone: '#cf8a6a', joined: '2024-06-20' },
    { id: 'u6', name: '三叔', email: 'sanshu@gmail.com', role: 'visitor', status: 'pending', initial: '叔', tone: '#6f8f6a', joined: '2026-05-28' },
    { id: 'u7', name: '王老师（早教）', email: 'teacher.wang@gmail.com', role: 'visitor', status: 'pending', initial: '王', tone: '#9a8bb0', joined: '2026-05-29' },
    { id: 'u8', name: '舅舅', email: 'jiujiu@jinyi.home', role: 'visitor', status: 'active', initial: '舅', tone: '#7a9a9a', joined: '2025-02-11' },
  ];
  const U = Object.fromEntries(USERS.map(u => [u.id, u]));

  // ---- diaries (timeline) ----
  // type: text | image | video | audio
  const DIARIES = [
    {
      id: 'd1', type: 'image', recordedAt: '2026-05-28T17:20:00', by: 'u1',
      text: '傍晚带一一去小区花园，他第一次主动把小铲子递给旁边的小朋友，还说了「一起玩」。突然就觉得，那个只会哭的小肉团，开始懂得分享了。',
      photos: ['花园 · 递铲子', '并排蹲着', '夕阳剪影'], tags: ['t1', 't2'],
    },
    {
      id: 'd2', type: 'audio', recordedAt: '2026-05-26T20:05:00', by: 'u2',
      text: '睡前一一自己背了半首《静夜思》，「床前明月光」后面全靠瞎编，但奶声奶气特别好笑。录下来留着。',
      audio: { dur: 42, transcript: '床前明月光……地上……鞋——（笑）' }, tags: ['t6'],
    },
    {
      id: 'd3', type: 'image', recordedAt: '2026-05-21T12:40:00', by: 'u3',
      text: '奶奶记：今天中午一一自己拿勺子把一整碗南瓜粥吃完了，撒得到处都是但没让喂。真乖。',
      photos: ['满脸南瓜粥', '空碗举高高'], tags: ['t4', 't1'],
    },
    {
      id: 'd4', type: 'text', recordedAt: '2026-05-15T09:10:00', by: 'u2',
      text: '体检日。医生说身高体重都在中上，让我们别太焦虑长牙慢的事。回来路上一一在推车里睡着了，小手还攥着体检单。',
      tags: ['t2'],
    },
    {
      id: 'd5', type: 'video', recordedAt: '2026-05-04T16:30:00', by: 'u1',
      text: '五一去了海边。一一第一次见到海，先是被浪吓退三步，然后又咯咯笑着冲上去，来回十几趟不嫌累。',
      video: { dur: 73, status: 'done' }, photos: ['沙滩脚印', '追浪花'], tags: ['t3', 't1'],
    },
    {
      id: 'd6', type: 'image', recordedAt: '2026-04-22T18:00:00', by: 'u5',
      text: '小姨来带玩。搭积木搭到第七层才倒，一一气得跺脚，又自己默默重搭。这股劲儿随谁呢。',
      photos: ['积木塔', '专注脸'], tags: ['t2'],
    },
    {
      id: 'd7', type: 'text', recordedAt: '2026-04-10T21:30:00', by: 'u2',
      text: '半夜发烧到 38.9，吓得不轻。物理降温 + 多喝水，天亮退下去了。第一次这么真切地希望，生病的是我而不是他。',
      tags: ['t5'],
    },
    {
      id: 'd8', type: 'image', recordedAt: '2026-03-30T10:15:00', by: 'u1',
      text: '春天来了，带一一去看樱花。他对落在地上的花瓣比树上的更感兴趣，蹲着捡了整整一捧，要带回家「种起来」。',
      photos: ['樱花树下', '一捧花瓣', '仰头看'], tags: ['t3'],
    },
    {
      id: 'd9', type: 'audio', recordedAt: '2026-03-18T19:40:00', by: 'u4',
      text: '外婆记：一一今天第一次完整叫出「外婆」，我眼泪一下就下来了。录音存着，等他长大放给他听。',
      audio: { dur: 16, transcript: '外婆……外婆！（拍手）' }, tags: ['t1', 't6'],
    },
    {
      id: 'd10', type: 'text', recordedAt: '2026-02-17T08:00:00', by: 'u2',
      text: '过年回老家，一一被七大姑八大姨轮流抱，全程淡定地啃他的小饼干，谁逗都不怕生。社牛一个。',
      tags: ['t2', 't3'],
    },
    {
      id: 'd11', type: 'image', recordedAt: '2026-01-15T07:30:00', by: 'u1',
      text: '一一两周岁啦！没办大party，就一家人吃了碗长寿面，他把面条当围巾挂脖子上。两年了，谢谢你来当我们的孩子。',
      photos: ['长寿面', '两岁蛋糕', '全家福'], tags: ['t1', 't4'],
    },
    {
      id: 'd12', type: 'text', recordedAt: '2025-12-24T20:00:00', by: 'u2',
      text: '平安夜，给一一讲了第一本完整的绘本《晚安，月亮》。他指着月亮说「灯」，逻辑没毛病。',
      tags: ['t6', 't2'],
    },
    {
      id: 'd13', type: 'text', recordedAt: '2025-11-18T19:30:00', by: 'u1',
      text: '今天一一突然把「妈妈」「抱抱」连起来说成了「妈妈抱抱」——第一个完整词组！我和他妈对视了一眼，都没忍住笑。语言的闸门好像一下打开了。',
      tags: ['t1', 't6'],
    },
    {
      id: 'd14', type: 'image', recordedAt: '2025-10-03T15:20:00', by: 'u3',
      text: '奶奶记：国庆带一一去公园骑平衡车，小短腿蹬得飞快，追都追不上，摔了也不哭，爬起来继续。',
      photos: ['平衡车飞驰', '摔倒爬起', '公园全景'], tags: ['t3', 't2'],
    },
    {
      id: 'd15', type: 'video', recordedAt: '2025-09-05T12:10:00', by: 'u2',
      text: '里程碑达成：第一次完全自己用勺子吃完一餐！虽然桌子地板都是饭粒，但那份「我自己来」的认真，值得录下来。',
      video: { dur: 48, status: 'done' }, photos: ['认真舀饭'], tags: ['t1', 't4'],
    },
    {
      id: 'd16', type: 'image', recordedAt: '2025-08-16T17:00:00', by: 'u1',
      text: '三伏天太热，在家搭了个戏水池。一一一开始只敢用脚踩水，后来整个人坐进去拍水花，笑到打嗝。',
      photos: ['戏水池', '拍水花', '湿透的笑'], tags: ['t2'],
    },
    {
      id: 'd17', type: 'text', recordedAt: '2025-07-12T10:30:00', by: 'u5',
      text: '小姨记：陪一一第一次理发。理发师刚拿起推子他就哭成泪人，最后是边吃溶豆边理完的。前后判若两人的发型，可爱到犯规。',
      tags: ['t1'],
    },
    {
      id: 'd18', type: 'image', recordedAt: '2025-06-01T11:00:00', by: 'u2',
      text: '一一的第一个儿童节。摆了个小小的抓周，他在书、算盘、画笔里犹豫了很久，最后抓起了……遥控器。全家笑翻。',
      photos: ['抓周现场', '抓起遥控器'], tags: ['t3', 't1'],
    },
    {
      id: 'd19', type: 'image', recordedAt: '2025-04-19T14:40:00', by: 'u1',
      text: '第一次去动物园。一一隔着玻璃跟一只懒洋洋的大熊猫对视了五分钟，回家逢人就比划「熊、大、吃竹子」。',
      photos: ['看熊猫', '学竹子', '动物园门口'], tags: ['t3', 't6'],
    },
    {
      id: 'd20', type: 'audio', recordedAt: '2025-02-08T18:20:00', by: 'u4',
      text: '外婆记：一一今天第一次清清楚楚地叫了「妈妈」，他妈妈在厨房听见，锅铲都拿不稳了。这一声等了一年多。',
      audio: { dur: 11, transcript: '妈……妈妈！' }, tags: ['t1', 't6'],
    },
    // 写给未来的信 — locked
    {
      id: 'dlock', type: 'text', recordedAt: '2026-01-15T22:00:00', by: 'u1',
      text: '（这封信将在你 18 岁生日解锁）', tags: [],
      unlockAt: '2042-01-15T00:00:00',
    },
  ];

  // ---- milestones ----
  const MILESTONES = [
    { id: 'm1', title: '第一次抬头', happenedAt: '2024-03-08', media: '趴着抬头', done: true },
    { id: 'm2', title: '第一次翻身', happenedAt: '2024-05-20', media: '翻身瞬间', done: true },
    { id: 'm3', title: '长出第一颗牙', happenedAt: '2024-08-02', media: '咧嘴露牙', done: true },
    { id: 'm4', title: '独自坐稳', happenedAt: '2024-08-26', media: null, done: true },
    { id: 'm5', title: '会爬了', happenedAt: '2024-10-14', media: '爬向镜头', done: true },
    { id: 'm6', title: '叫出第一声「爸爸」', happenedAt: '2024-12-30', media: null, done: true, custom: true },
    { id: 'm7', title: '扶站', happenedAt: '2025-01-22', media: '扶沙发站', done: true },
    { id: 'm8', title: '独自迈出第一步', happenedAt: '2025-03-11', media: '第一步', done: true },
    { id: 'm9', title: '会自己用勺子吃饭', happenedAt: '2025-09-05', media: '自己吃饭', done: true, custom: true },
    { id: 'm10', title: '能说两字词组', happenedAt: '2025-11-18', media: null, done: true },
    { id: 'm11', title: '会用蜡笔画圆', happenedAt: '2026-05-25', media: '第一个圆', done: true, custom: true },
    { id: 'm12', title: '能从 1 数到 10', happenedAt: '2026-05-10', media: null, done: true },
  ];

  const MS_PRESETS = ['第一次跑', '会跳', '认识颜色', '自己穿鞋', '第一次画画', '会数到十'];

  // ---- plans ----
  const PLANS = [
    {
      id: 'p1', title: '语言启蒙 · 2-3 岁', sub: '每天亲子共读 + 复述', status: 'active',
      tasks: [
        { id: 'p1t1', title: '每天睡前共读一本绘本', done: true, at: '2026-05-29' },
        { id: 'p1t2', title: '认识 20 个常见物品名称', done: true, at: '2026-05-12' },
        { id: 'p1t3', title: '能说出三字短句', done: true, at: '2026-04-20' },
        { id: 'p1t4', title: '会用「因为…所以…」', done: false },
        { id: 'p1t5', title: '能复述一个简单小故事', done: false },
      ],
    },
    {
      id: 'p2', title: '大动作发展 · 1-2 岁', sub: '走、跑、平衡', status: 'done',
      review: '基本达成，平衡车上手很快。下一阶段重点转向精细动作。',
      tasks: [
        { id: 'p2t1', title: '独立行走 10 步', done: true, at: '2025-03-15' },
        { id: 'p2t2', title: '能扶栏上下楼梯', done: true, at: '2025-07-02' },
        { id: 'p2t3', title: '会蹲下捡东西再站起', done: true, at: '2025-08-10' },
        { id: 'p2t4', title: '尝试平衡车', done: true, at: '2025-12-01' },
      ],
    },
    {
      id: 'p3', title: '如厕训练', sub: '告别纸尿裤', status: 'not_started',
      tasks: [
        { id: 'p3t1', title: '认识小马桶', done: false },
        { id: 'p3t2', title: '能表达「要尿尿」', done: false },
        { id: 'p3t3', title: '白天不穿纸尿裤', done: false },
      ],
    },
    {
      id: 'p4', title: '精细动作 · 2-3 岁', sub: '手眼协调 · 涂画 · 抓握', status: 'active',
      tasks: [
        { id: 'p4t1', title: '能把豆子捏进小瓶', done: true, at: '2026-05-20' },
        { id: 'p4t2', title: '会一页一页翻书', done: true, at: '2026-04-28' },
        { id: 'p4t3', title: '能用蜡笔画出闭合的圆', done: true, at: '2026-05-25' },
        { id: 'p4t4', title: '会用安全剪刀剪纸条', done: false },
        { id: 'p4t5', title: '能串起 5 颗木珠', done: false },
        { id: 'p4t6', title: '自己拧开小瓶盖', done: false },
      ],
    },
  ];

  // ---- growth records (cm / kg) ----
  const GROWTH = {
    height: [
      { age: 0, v: 50.5 }, { age: 2, v: 58.7 }, { age: 4, v: 63.9 }, { age: 6, v: 67.8 },
      { age: 9, v: 72.3 }, { age: 12, v: 76.1 }, { age: 15, v: 79.8 }, { age: 18, v: 82.9 },
      { age: 21, v: 86.0 }, { age: 24, v: 88.4 }, { age: 27, v: 91.1 }, { age: 28, v: 91.9 },
    ],
    weight: [
      { age: 0, v: 3.4 }, { age: 2, v: 5.6 }, { age: 4, v: 7.0 }, { age: 6, v: 8.0 },
      { age: 9, v: 9.0 }, { age: 12, v: 9.9 }, { age: 15, v: 10.6 }, { age: 18, v: 11.3 },
      { age: 21, v: 12.0 }, { age: 24, v: 12.7 }, { age: 27, v: 13.4 }, { age: 28, v: 13.6 },
    ],
    head: [
      { age: 0, v: 34.5 }, { age: 2, v: 38.9 }, { age: 4, v: 41.2 }, { age: 6, v: 43.0 },
      { age: 9, v: 45.0 }, { age: 12, v: 46.3 }, { age: 18, v: 47.8 }, { age: 24, v: 48.7 },
      { age: 28, v: 49.2 },
    ],
  };

  // WHO median (P50) reference, boys, by month — coarse anchors for the curve.
  const WHO = {
    height: { p50: [49.9, 57.1, 62.1, 67.6, 72.0, 75.7, 79.1, 82.3, 85.1, 87.8, 90.4, 91.9], p15: [48.0, 55.0, 59.9, 65.2, 69.4, 72.9, 76.0, 78.9, 81.4, 83.9, 86.2, 87.6], p85: [51.8, 59.3, 64.3, 70.1, 74.7, 78.6, 82.1, 85.7, 88.8, 91.7, 94.6, 96.2] },
    weight: { p50: [3.3, 5.6, 7.0, 7.9, 8.9, 9.6, 10.3, 10.9, 11.5, 12.2, 12.7, 13.3], p15: [2.9, 4.9, 6.2, 7.1, 7.9, 8.5, 9.1, 9.6, 10.1, 10.7, 11.1, 11.6], p85: [3.9, 6.3, 7.9, 8.8, 9.9, 10.7, 11.4, 12.1, 12.8, 13.6, 14.2, 14.9] },
    head: { p50: [34.5, 38.3, 41.0, 43.3, 45.2, 46.1, 47.4, 48.4, 49.1], p15: [33.2, 37.0, 39.7, 41.9, 43.8, 44.7, 46.0, 46.9, 47.6], p85: [35.7, 39.5, 42.3, 44.6, 46.6, 47.5, 48.9, 49.9, 50.7] },
  };
  const WHO_AGES = { height: [0, 2, 4, 6, 9, 12, 15, 18, 21, 24, 27, 28], weight: [0, 2, 4, 6, 9, 12, 15, 18, 21, 24, 27, 28], head: [0, 2, 4, 6, 9, 12, 18, 24, 28] };

  // ---- vaccines ----
  const VACCINES = [
    { id: 'v1', name: '乙肝疫苗 第3剂', due: '2024-07-15', done: true },
    { id: 'v2', name: '百白破 第4剂', due: '2025-07-15', done: true },
    { id: 'v3', name: '麻腮风 第1剂', due: '2025-01-15', done: true },
    { id: 'v4', name: '甲肝疫苗 第1剂', due: '2025-07-15', done: true },
    { id: 'v5', name: '乙脑 第2剂', due: '2026-01-15', done: true },
    { id: 'v6', name: '麻腮风 第2剂', due: '2026-07-15', done: false },
    { id: 'v7', name: '甲肝疫苗 第2剂', due: '2026-07-15', done: false },
    { id: 'v8', name: '百白破 加强', due: '2026-12-15', done: false },
  ];

  // ---- 写给未来的信 ----
  // occasion presets used by the composer
  const LETTER_OCCASIONS = [
    { key: 'school', label: '上学那天', date: '2030-09-01', age: '约 6 岁' },
    { key: 'ten', label: '10 岁生日', date: '2034-01-15', age: '10 岁' },
    { key: 'adult', label: '18 岁成人', date: '2042-01-15', age: '18 岁' },
    { key: 'wedding', label: '结婚那天', date: '2050-01-01', age: '由你决定' },
  ];
  const LETTERS = [
    {
      id: 'L1', to: '18 岁的进一', occasion: '18 岁成人礼',
      by: 'u1', createdAt: '2026-01-15T22:00:00', unlockAt: '2042-01-15T00:00:00',
      preview: '今天你两岁了。写这封信时，你正趴在我腿上睡着，呼吸很轻……',
      body: '进一：\n\n今天你两岁了。写这封信时，你正趴在我腿上睡着，呼吸很轻，小手攥着我的衣角。等你读到它，已经是十六年后——你该和此刻的我差不多高了吧。\n\n我不知道十八岁的你会成为什么样的人，会喜欢谁、为什么熬夜、对什么愤怒又对什么温柔。但我想让你知道：在你还什么都不记得的此刻，你已经被爱得满满当当了。\n\n爸爸不求你飞得多高，只希望你始终是个善良、诚实、会为别人着想的人。如果有一天你觉得撑不住了，记得回头看看——这里永远有一盏灯为你留着。\n\n生日快乐，我的孩子。\n\n——爸爸，2026 年冬',
    },
    {
      id: 'L2', to: '上学第一天的进一', occasion: '6 岁 · 上学那天',
      by: 'u2', createdAt: '2026-03-30T21:00:00', unlockAt: '2030-09-01T00:00:00',
      preview: '今天你要背上小书包出门了。妈妈比你还紧张……',
      body: '（这封信将在你上学第一天解锁）',
    },
    {
      id: 'L3', to: '两岁的进一', occasion: '2 岁生日 · 已解锁',
      by: 'u2', createdAt: '2024-06-01T20:00:00', unlockAt: '2026-01-15T00:00:00',
      preview: '写给刚满两岁、正满地乱跑的你。',
      body: '小一一：\n\n妈妈在你一岁半的时候写下这封信，约定两岁生日那天打开。\n\n这半年你学会了走路、学会了喊「妈妈」、学会了把所有东西都塞进嘴里尝一尝。你把家里搅得天翻地覆，又把我们的心填得满满的。\n\n谢谢你选择来当我们的孩子。两岁快乐。\n\n——妈妈',
    },
  ];

  // ---- AI 月报 / 年报 ----
  const REPORTS = {
    '2026-05': {
      type: 'monthly', period: '2026 年 5 月', babyAge: '2 岁 4 个月',
      narrative: '这个月的进一，正站在「语言爆发」的门口。从把铲子递给小朋友说「一起玩」，到睡前奶声奶气地背半首《静夜思》，他开始用语言把内心世界翻译给我们听。身体上，他第一次自己吃完一整碗南瓜粥，独立性悄悄拔节。情绪上，分享与共情的萌芽，比任何一个里程碑都更让人动容。',
      stats: [
        { k: '新增日记', v: 5, unit: '条' },
        { k: '照片 / 视频', v: 11, unit: '张' },
        { k: '达成里程碑', v: 2, unit: '个' },
        { k: '新学词汇', v: 14, unit: '个' },
      ],
      highlights: [
        { photo: '花园 · 递铲子', caption: '第一次主动分享：「一起玩」', date: '5 月 28 日' },
        { photo: '满脸南瓜粥', caption: '自己吃完一整碗', date: '5 月 21 日' },
        { photo: '追浪花', caption: '第一次见到海', date: '5 月 4 日' },
      ],
      milestones: ['会用蜡笔画圆', '能从 1 数到 10'],
      cover: '夕阳剪影',
      words: ['一起玩', '月亮', '海', '画画', '南瓜', '抱抱', '熊猫'],
    },
  };

  window.DATA = { BABY, TAGS, USERS, U, DIARIES, MILESTONES, MS_PRESETS, PLANS, GROWTH, WHO, WHO_AGES, VACCINES, LETTERS, LETTER_OCCASIONS, REPORTS, TODAY };
  window.DUTIL = { parse, monthsBetween, ageString, ageMonths };
})();
