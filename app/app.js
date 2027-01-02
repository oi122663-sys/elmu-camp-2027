/* 엘뮤 2027 겨울 캠프 · 시간표 앱 (휴대폰용)
   캠프 시간표(board.html)와 같은 데이터, 같은 서버를 써요. 저장은 서버가 관리자 비밀번호일 때만 받아요. */
(() => {
  'use strict';
  const URL0 = 'https://script.google.com/macros/s/AKfycbwqj7bigiiDZiHZFPHU-y6auf8iA6__tobku2qa16cBLJ2dVegI1LcIrt9qLpU2WPIFTA/exec';
  const BUILD = '20270102b'; // index.html 의 app.js?v= 와 version.json 도 같이 바꿔요
  const DEMO = new URLSearchParams(location.search).get('demo'); // 연습 화면: 가짜 이름, 저장 안 됨
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const store = {
    get(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v, keep = true) { try { (keep ? localStorage : sessionStorage).setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} }
  };
  // 주소가 둘이에요. admin.html 은 관리자용(고치기), index.html 은 선생님용(보기만). 서로의 비밀번호는 받지 않아요.
  const ADMIN = document.documentElement.dataset.page === 'admin';
  const KK = ADMIN ? 'elmu-app-akey' : 'elmu-app-tkey', VK = ADMIN ? 'elmu-app-av' : 'elmu-app-tv';
  store.del('elmu-app-key'); // 주소를 나누기 전에 저장해 둔 비밀번호는 지워요
  const WRONG = ADMIN ? '선생님용 비밀번호예요. 여기는 관리자 비밀번호로 들어가요.' : '관리자 비밀번호예요. 선생님용에서는 받지 않아요. 관리자용 주소로 들어가 주세요.';
  const roleOk = r => (r.role === 'admin') === ADMIN;

  const CAMPS = {
    1: { name: '1월 캠프', start: [2027, 0, 4], weeks: 4 },
    2: { name: '2월 캠프', start: [2027, 1, 15], weeks: 2 }
  };
  const WEEKS = [[1, 1], [1, 2], [1, 3], [1, 4], [2, 1], [2, 2]];
  const DAYS = ['월', '화', '수', '목', '금', '토'];
  const LV = ['시작', '초급', '중급', '고급1', '고급2', '서울대'];
  const TG = ['예비고3·N수생', '초등~고2'];
  const HEX = { blue: ['#378add', '#e3eefc', '#0c447c'], pink: ['#d4537e', '#fce6ee', '#82193f'], teal: ['#1d9e75', '#dff4ec', '#085041'], amber: ['#ba7517', '#fbefd9', '#633806'], purple: ['#7f77dd', '#eceafd', '#3c3489'], green: ['#639922', '#e8f3db', '#27500a'], coral: ['#d85a30', '#fbe9e2', '#712b13'], gray: ['#888780', '#efefec', '#3d3d3a'] };
  const TABS = { all: '전체', st: '학생별', tc: '선생님별', rm: '강의실별', at: '출석', cal: '일정' };

  const S = { cfg: { students: [], teachers: [], rooms: [], floor: {}, subjects: [] }, lessons: [], rev: 0, at: '' };
  let RO = true, KEY = store.get(KK), ME = store.get('elmu-name');
  const V = Object.assign({ camp: 1, wk: 1, day: 0, tab: 'all', who: { st: '', tc: '', rm: '' } }, (() => { try { return JSON.parse(store.get(VK) || '{}'); } catch (e) { return {}; } })());
  if (!TABS[V.tab] || (DEMO && V.tab === 'at')) V.tab = 'all';
  if (!V.who || typeof V.who !== 'object') V.who = { st: '', tc: '', rm: '' };
  const saveV = () => store.set(VK, JSON.stringify(V));

  // ---------- 시간과 날짜 ----------
  const pad = n => String(n).padStart(2, '0');
  const fmt = m => `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`;
  const fmtK = m => (m < 720 ? '오전 ' : '오후 ') + fmt(m);
  const hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const parseT = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : NaN; };
  const durTxt = m => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : m + '분';
  const dateOf = (c, k, d) => { const [y, mo, da] = CAMPS[c].start; return new Date(y, mo, da + (k - 1) * 7 + d); };
  const md = x => `${x.getMonth() + 1}/${x.getDate()}`;
  const dayTxt = () => { const x = dateOf(V.camp, V.wk, V.day); return `${x.getMonth() + 1}월 ${x.getDate()}일 (${DAYS[V.day]})`; };
  const wkRange = (c, k) => { const a = dateOf(c, k, 0), b = dateOf(c, k, 4); return `${md(a)}–${b.getMonth() === a.getMonth() ? b.getDate() : md(b)}`; };
  function todayPos() {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    for (const [c, k] of WEEKS) for (let d = 0; d < 6; d++) if (+dateOf(c, k, d) === +t) return { camp: c, wk: k, day: d };
    return null;
  }
  const clampV = () => {
    if (!CAMPS[V.camp]) V.camp = 1;
    V.wk = Math.min(Math.max(1, +V.wk || 1), CAMPS[V.camp].weeks);
    V.day = Math.min(Math.max(0, +V.day || 0), 5);
  };
  { const p = todayPos(); if (p) Object.assign(V, p); clampV(); }

  // ---------- 수업 ----------
  const subj = n => (S.cfg.subjects || []).find(x => x.n === n) || { n, c: /청음/.test(n) ? 'blue' : /피아노/.test(n) ? 'pink' : /화성/.test(n) ? 'green' : /특강/.test(n) ? 'purple' : /대비반|서울대/.test(n) ? 'coral' : 'gray' };
  const col = n => HEX[subj(n).c] || HEX.gray;
  const short = n => n === '그룹 청음' ? '청음' : n === '피아노 연습' ? '피아노' : n;
  const title = l => (l.sub || '수업') + (l.lv ? ' ' + l.lv : '');
  const titleSt = l => TG.includes(l.lv) ? (l.sub || '수업') : title(l); // 피아노의 학년 구분은 이름에 붙이지 않아요
  const titleS = l => titleSt(l).replace('그룹 청음', '청음').replace(/^특강 /, '특강 · ');
  const inWk = (l, k) => l.w ? +l.w === +k : !(l.x || []).includes(+k);
  const inCamp = l => +l.c === +V.camp && inWk(l, V.wk);
  const addX = (l, k) => ({ ...l, x: [...new Set([...(l.x || []), +k])].sort() });
  const byId = id => S.lessons.find(l => l.id === id);
  const lvIdx = v => { const i = LV.indexOf(v); return i < 0 ? 9 : i; };
  const tgIdx = v => { const i = TG.indexOf(v); return i < 0 ? 9 : i; };
  const floorOf = r => (S.cfg.floor || {})[r] || '';
  const roomL = r => !r ? '' : /^\d{3}/.test(r) || !floorOf(r) ? r : `${floorOf(r)} ${r}`;
  const roomSort = (a, b) => (floorOf(a) || '힣').localeCompare(floorOf(b) || '힣', 'ko', { numeric: true }) || a.localeCompare(b, 'ko', { numeric: true });
  // 날짜별 피아노 선생님 (../sup.js): 선생님별 화면에서는 피아노 담당 날도 같이 보여요
  const SUP = window.ElmuSup, VL = kind => kind === 'tc' && SUP ? S.lessons.concat(SUP.lessons(S.lessons, S.cfg)) : S.lessons;
  const supOf = (c, w, d) => SUP && d < 5 ? SUP.on(S.cfg, +c, +w, +d) : '';
  function people(kind) {
    if (kind === 'st') {
      const known = (S.cfg.students || []).slice().sort((a, b) => tgIdx(a.t) - tgIdx(b.t) || lvIdx(a.lv) - lvIdx(b.lv) || a.n.localeCompare(b.n, 'ko')).map(x => x.n);
      const set = new Set(known);
      S.lessons.forEach(l => (l.st || []).forEach(n => set.add(n)));
      return [...set];
    }
    const set = new Set();
    VL(kind).forEach(l => { const v = kind === 'tc' ? l.tc : l.rm; if (v) set.add(v); });
    return kind === 'tc' ? [...set].sort((a, b) => a.localeCompare(b, 'ko')) : [...set].sort(roomSort);
  }
  const match = (l, kind, name) => kind === 'st' ? (l.st || []).includes(name) : kind === 'tc' ? l.tc === name : l.rm === name;
  const stuOf = n => (S.cfg.students || []).find(x => x.n === n);
  const whoLabel = (kind, n) => kind === 'st' ? n + (stuOf(n) && stuOf(n).lv ? ' · ' + stuOf(n).lv : '') : kind === 'tc' ? n + ' 선생님' : roomL(n);

  // ---------- 겹침 (관리자만) ----------
  let CL = { list: [], bad: new Set() };
  function computeClashes() {
    const list = [], bad = new Set();
    if (!RO) for (let d = 0; d < DAYS.length; d++) {
      const L = S.lessons.filter(l => inCamp(l) && +l.d === d).sort((a, b) => a.s - b.s);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].s < L[i].e; j++) {
        const a = L[i], b = L[j], ks = [];
        const both = (a.st || []).filter(n => (b.st || []).includes(n));
        if (both.length) ks.push({ t: '학생', w: both });
        if (a.tc && a.tc === b.tc) ks.push({ t: '선생님', w: [a.tc] });
        if (a.rm && a.rm === b.rm) ks.push({ t: '강의실', w: [a.rm] });
        ks.forEach(k => list.push({ d, a, b, ...k }));
        if (ks.length) { bad.add(a.id); bad.add(b.id); }
      }
    }
    CL = { list, bad };
  }
  function lanes(list) {
    const res = new Map();
    let cluster = [], cols = [], end = -1;
    const flush = () => { const n = cols.length; cluster.forEach(x => { res.get(x.id).n = n; }); cluster = []; cols = []; end = -1; };
    list.slice().sort((a, b) => a.s - b.s || b.e - a.e).forEach(l => {
      if (cluster.length && l.s >= end) flush();
      let k = cols.findIndex(e => e <= l.s);
      if (k < 0) { k = cols.length; cols.push(l.e); } else cols[k] = l.e;
      res.set(l.id, { k, n: 1 }); cluster.push(l); end = Math.max(end, l.e);
    });
    flush();
    return res;
  }

  // ---------- 서버 ----------
  function jp(q, ms = 20000) {
    return new Promise((ok, no) => {
      const cb = 'ap' + Math.random().toString(36).slice(2), s = document.createElement('script');
      const t = setTimeout(() => { cleanup(); no(new Error('timeout')); }, ms);
      const cleanup = () => { clearTimeout(t); s.remove(); delete window[cb]; };
      window[cb] = d => { cleanup(); ok(d); };
      s.onerror = () => { cleanup(); no(new Error('network')); };
      s.src = URL0 + '?' + new URLSearchParams({ ...q, callback: cb, t: Date.now() });
      document.head.appendChild(s);
    });
  }
  const post = p => fetch(URL0, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(p) });

  const anyDlg = () => $$('dialog').some(d => d.open);
  let pend = { up: new Map(), del: new Set(), cfg: false }, flushT = 0, saving = false;
  const pendEmpty = () => !pend.up.size && !pend.del.size && !pend.cfg;
  function setState(k, t) { const el = $('#state'); el.className = k || ''; el.textContent = t; }
  const okTxt = () => DEMO ? '연습 화면' : RO ? `${S.at || ''} 불러옴` : `자동 저장 · ${S.at || '방금'}`;
  function adopt(r, keepCfg) {
    RO = !ADMIN || r.role !== 'admin';
    S.rev = r.rev; S.at = r.at || '';
    S.lessons = (r.lessons || []).filter(l => l && l.id);
    if (r.cfg && !keepCfg) S.cfg = Object.assign({ students: [], teachers: [], rooms: [], floor: {}, subjects: [] }, r.cfg);
    pend.up.forEach(l => { const i = S.lessons.findIndex(x => x.id === l.id); if (i >= 0) S.lessons[i] = l; else S.lessons.push(l); });
    if (pend.del.size) S.lessons = S.lessons.filter(l => !pend.del.has(l.id));
  }
  function apply(ch, msg) {
    if (ch.cfg) S.cfg = ch.cfg;
    (ch.up || []).forEach(l => { const i = S.lessons.findIndex(x => x.id === l.id); if (i >= 0) S.lessons[i] = l; else S.lessons.push(l); });
    if ((ch.del || []).length) S.lessons = S.lessons.filter(l => !ch.del.includes(l.id));
    render();
    if (msg) toast(msg);
    if (DEMO) { setState('', '연습 화면 · 저장 안 됨'); return; }
    (ch.up || []).forEach(l => { pend.up.set(l.id, l); pend.del.delete(l.id); });
    (ch.del || []).forEach(id => { pend.up.delete(id); pend.del.add(id); });
    if (ch.cfg) pend.cfg = true;
    clearTimeout(flushT); flushT = setTimeout(flush, 700);
    setState('', '저장 중…');
  }
  async function flush() {
    if (RO) return;
    if (saving) { clearTimeout(flushT); flushT = setTimeout(flush, 800); return; }
    if (pendEmpty()) return;
    const ops = { up: [...pend.up.values()], del: [...pend.del] };
    if (pend.cfg) ops.cfg = S.cfg;
    pend = { up: new Map(), del: new Set(), cfg: false };
    saving = true; setState('', '저장 중…');
    let ok = false;
    try {
      for (let i = 0; i < ops.up.length || i === 0; i += 150) {
        await post({ action: 'tbSave', key: KEY, name: ME || store.get('elmu-at-name') || store.get('elmu-tb-name') || '앱', ops: JSON.stringify({ up: ops.up.slice(i, i + 150), del: i === 0 ? ops.del : [], cfg: i === 0 ? ops.cfg : undefined }) });
      }
      for (let t = 0; t < 7 && !ok; t++) {
        await sleep(t ? 1600 : 900);
        const r = await jp({ action: 'tbRead', key: KEY });
        if (!r.ok) { if (r.need) { saving = false; return showLock(r.need); } continue; }
        if (r.role !== 'admin') break;
        const ids = new Map(r.lessons.map(l => [l.id, l]));
        const good = ops.up.every(l => ids.has(l.id) && ids.get(l.id).s === l.s && ids.get(l.id).d === l.d) && ops.del.every(id => !ids.has(id));
        if (good && (!ops.cfg || JSON.stringify(r.cfg) === JSON.stringify(ops.cfg))) { ok = true; adopt(r, !!pend.cfg); }
      }
    } catch (e) { ok = false; }
    saving = false;
    if (ok) { setState('', okTxt()); render(); }
    else {
      ops.up.forEach(l => { if (!pend.up.has(l.id) && !pend.del.has(l.id)) pend.up.set(l.id, l); });
      ops.del.forEach(id => { if (!pend.up.has(id)) pend.del.add(id); });
      if (ops.cfg) pend.cfg = true;
      setState('err', '저장 안 됨 · 눌러서 다시');
    }
    if (!pendEmpty() && ok) { clearTimeout(flushT); flushT = setTimeout(flush, 300); }
  }
  let buildAt = 0;
  async function checkBuild() {
    if (Date.now() - buildAt < 60000) return;
    buildAt = Date.now();
    try {
      const v = await (await fetch('version.json?nc=' + Date.now(), { cache: 'no-store' })).json();
      if (!v.app || v.app === BUILD || !pendEmpty() || saving || anyDlg() || V.tab === 'at') return;
      const k = 'app-reload-' + v.app;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, '1');
      location.reload();
    } catch (e) {}
  }
  async function poll() {
    checkBuild();
    if (DEMO || !KEY || saving || !pendEmpty() || document.hidden || anyDlg() || !$('#lock').hidden) return;
    try {
      const r = await jp({ action: 'tbRead', key: KEY, rev: S.rev });
      if (!r.ok) { if (r.need) showLock(r.need); return; }
      if (!roleOk(r)) { KEY = ''; store.del(KK); showLock('key'); $('#lk-err').textContent = WRONG; return; }
      if (r.same) return;
      adopt(r); setState('', okTxt()); render();
    } catch (e) {}
  }

  // ---------- 화면 ----------
  let toastT = 0;
  function toast(t, ms = 2600) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms); }
  const dayLessons = d => S.lessons.filter(l => inCamp(l) && +l.d === d);
  function cur() { // 지금 탭에서 보이는 수업 (그 주)
    if (['all', 'at', 'cal'].includes(V.tab)) return S.lessons.filter(inCamp);
    const list = people(V.tab);
    if (!list.includes(V.who[V.tab])) V.who[V.tab] = list[0] || '';
    return VL(V.tab).filter(l => inCamp(l) && match(l, V.tab, V.who[V.tab]));
  }
  // 출석: 사이트의 출석표를 그대로 써요. 선생님용 비밀번호로도 체크할 수 있어요 (시간표는 관리자만 고쳐요)
  let AF = null, AK = '';
  function showAt() {
    if (AF && AK === KEY) return;
    dropAt(); AF = document.createElement('iframe'); AF.title = '출석표'; AK = KEY;
    AF.src = `../attend.html?embed=1&app=${ADMIN ? 'admin' : 'teacher'}&v=${BUILD}`; $('#at').appendChild(AF);
  }
  function dropAt() { if (AF) AF.remove(); AF = null; AK = ''; }
  window.addEventListener('message', e => {
    if (!AF || e.origin !== location.origin || e.source !== AF.contentWindow || e.data !== 'elmu-at-lock') return;
    KEY = ''; store.del(KK); showLock('key'); $('#lk-err').textContent = '비밀번호를 다시 넣어 주세요.';
  });
  // ---------- 전체 일정 (보기만): 준비 사이트의 캘린더를 그대로 보여 줘요. 거기서 고치면 여기도 바뀌어요 ----------
  let CAL = (() => { try { return JSON.parse(store.get('elmu-app-cal') || 'null'); } catch (e) { return null; } })(), calAt = 0, calErr = false, MIS = 0; // MIS: 달력과 시간표의 날짜가 다른 특강 수
  const HOLI = { '2027-01-01': '신정', '2027-02-06': '설 연휴', '2027-02-07': '설날', '2027-02-08': '설 연휴', '2027-02-09': '대체공휴일' };
  async function loadCal() {
    if (Date.now() - calAt < 60000) return; calAt = Date.now();
    try {
      const r = await jp({ action: 'cal' }); if (!Array.isArray(r.events)) throw 0;
      { const mm = !RO && window.ElmuGrp && S.lessons.length ? ElmuGrp.mismatch(S.lessons, r.events) : null; MIS = mm ? mm.moved.length + mm.tbOnly.length : 0; }
      CAL = r.events.filter(e => !/^(seed|x)-/.test(String(e.id)) && /^2027-0[12]/.test(e.d)).map(e => [e.d, String(e.t || ''), e.k || '', e.w || '']); calErr = false; store.set('elmu-app-cal', JSON.stringify(CAL));
    } catch (e) { calErr = true; calAt = 0; }
    if (V.tab === 'cal' && !$('#app').hidden) drawCal();
  }
  function calDay(k) { // 그날 일정: 청음 → 피아노 → 특강·행사, 같은 이름은 한 번만
    const seen = new Set(), rank = x => x[2] === '청음' ? 0 : x[2] === '피아노' ? 1 : 2;
    return (CAL || []).filter(x => x[0] === k).map(x => [x[0], x[1].replace(/^그룹 청음.*$/, '그룹 청음').replace(/^피아노 연습$/, '피아노'), x[2], x[3] || '']).sort((a, b) => rank(a) - rank(b)).filter(x => !seen.has(x[1]) && seen.add(x[1]));
  }
  const calName = t => /^(.+?)\s*\((.+)\)$/.exec(t) || [0, t, ''];
  const calCol = (n, k) => k === '특강' ? ((S.cfg.subjects || []).some(x => x.n === n) || /화성|대비반/.test(n) ? col(n) : HEX.purple) : /쉬는/.test(k) ? HEX.coral : HEX.amber;
  const isoOf = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  function calRows(c, sun) { // 그 달에서 일정이 있는 주만: [[날짜 …], …]
    const mon = c - 1, first = new Date(2027, mon, 1), a = new Date(2027, mon, 1 - (first.getDay() + 6) % 7), rows = [];
    for (let w = 0; w < 6; w++) { const ds = Array.from({ length: 7 }, (_, i) => new Date(a.getFullYear(), a.getMonth(), a.getDate() + w * 7 + i)).filter(x => sun || x.getDay()); if (ds.some(x => x.getMonth() === mon && CAL.some(e => e[0] === isoOf(x)))) rows.push(ds); }
    return rows;
  }
  const supIso = k => SUP ? SUP.map(S.cfg)[k] || '' : '';
  function calItem([d, t, k]) {
    if (k === '청음' || k === '피아노') return `<span>${esc(t)}</span>${k === '피아노' && supIso(d) ? `<span class="pt">${esc(supIso(d))}</span>` : ''}`;
    const m = calName(t), [, f, c] = calCol(m[1], k);
    const word = esc(m[1]).split(' ').map(w => w.length >= 6 && /^[가-힣]+$/.test(w) ? w.slice(0, Math.ceil(w.length / 2)) + '<wbr>' + w.slice(Math.ceil(w.length / 2)) : w).join(' ');
    return `<span class="sp" style="--f:${f};--t:${c}">${word}${m[2] ? `<small>${esc(m[2])}</small>` : ''}</span>`;
  }
  function drawCal() {
    const now = isoOf(new Date());
    if (!CAL) { $('#cal').innerHTML = `<p class="empty">${calErr ? '일정을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.' : '일정을 불러오는 중이에요.'}</p>`; return; }
    const sun = CAL.some(x => dayNum(x[0]) === 0);
    $('#cal').innerHTML = (RO ? '' : '<div class="cb"><button type="button" class="btn" data-grp="all">수업 넣기·바꾸기</button><button type="button" class="btn' + (MIS ? ' chk' : '') + '" id="b-day">일정 바꾸기' + (MIS ? ' · 확인 ' + MIS : '') + '</button><button type="button" class="btn" id="b-part">인원 관리</button></div>') + [1, 2].map(c => {
      const rows = calRows(c, sun).map(ds => ds.map(x => { const k = isoOf(x), E = calDay(k); if (x.getMonth() !== c - 1) return '<div class="cd no"></div>'; return `<div class="cd${k === now ? ' today' : ''}"><b${HOLI[k] || !x.getDay() ? ' class="h"' : ''}>${x.getDate()}</b>${E.map(calItem).join('')}</div>`; }).join(''));
      return `<section><div class="ch"><h2>${c}월 <small>${md(dateOf(c, 1, 0))} – ${md(dateOf(c, CAMPS[c].weeks, 4))} · ${CAMPS[c].weeks}주</small></h2>${c === 1 ? '<button type="button" class="btn" id="b-cal">이미지 저장</button>' : ''}</div><div class="cg${sun ? ' su' : ''}">${[...DAYS, ...(sun ? ['일'] : [])].map(d => `<div class="wd">${d}</div>`).join('')}${rows.join('')}</div></section>`;
    }).join('');
  }
  $('#cal').addEventListener('click', e => { if (e.target.closest('#b-cal')) saveCal(); else if (e.target.closest('#b-day')) openDay(); else if (e.target.closest('#b-part')) openPart(); });
  const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
  function render() {
    clampV(); computeClashes();
    const isAt = V.tab === 'at', isCal = V.tab === 'cal';
    [$('.wkbar'), $('#days'), $('#sum'), $('#main'), $('#full')].forEach(el => { el.hidden = isAt || isCal; }); $('#at').hidden = !isAt; $('#cal').hidden = !isCal;
    if (isAt || isCal) {
      $('#role').textContent = ADMIN ? '관리자용' : '선생님용'; $('#role').className = ADMIN ? '' : 'ro';
      $('#who').hidden = true; $('#fab').hidden = true; $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === V.tab));
      if (isAt) showAt(); else { drawCal(); loadCal(); }
      saveV(); return;
    }
    const L = cur(), tp = todayPos(), full = V.tab === 'st' && window.ElmuWhole && CAMPS[V.full] ? +V.full : 0; // 학생별: 하루 · 1월 전체 · 2월 전체
    $('#full').hidden = V.tab !== 'st' || !window.ElmuWhole; $$('#full button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.full === full)); $('.wkbar').hidden = $('#days').hidden = !!full;
    $('#role').textContent = ADMIN ? '관리자용' : '선생님용'; $('#role').className = ADMIN ? '' : 'ro';
    $('#wk-t').innerHTML = `${CAMPS[V.camp].name} · ${V.wk}주<small>${wkRange(V.camp, V.wk)}</small>`;
    const wi = WEEKS.findIndex(([c, k]) => c === +V.camp && k === +V.wk);
    $('#wk-prev').disabled = wi <= 0; $('#wk-next').disabled = wi >= WEEKS.length - 1;
    $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === V.tab));
    $('#days').innerHTML = DAYS.map((w, d) => {
      const x = dateOf(V.camp, V.wk, d), isT = tp && tp.camp === +V.camp && tp.wk === +V.wk && tp.day === d;
      return `<button type="button" data-day="${d}" aria-pressed="${d === V.day}" class="${isT ? 'today' : ''}${L.some(l => +l.d === d) ? '' : ' none'}"><span>${w}</span><b>${x.getDate()}</b></button>`;
    }).join('');
    const who = $('#who');
    who.hidden = V.tab === 'all';
    if (V.tab !== 'all') $('#who-sel').innerHTML = people(V.tab).map(n => `<option value="${esc(n)}"${n === V.who[V.tab] ? ' selected' : ''}>${esc(whoLabel(V.tab, n))}</option>`).join('');
    const D = L.filter(l => +l.d === V.day).sort((a, b) => a.s - b.s || a.e - b.e);
    const clash = RO ? '' : CL.list.length ? `<button type="button" class="pill bad" id="b-clash">겹치는 곳 ${CL.list.length}</button>` : '<span class="pill ok" style="display:flex;align-items:center">겹치는 곳 없음</span>';
    if (V.tab === 'all') {
      $('#sum').innerHTML = `${supOf(V.camp, V.wk, V.day) ? `<span class="supl">피아노 선생님 <b>${esc(supOf(V.camp, V.wk, V.day))}</b></span>` : ''}${RO ? `<span class="txt">${dayTxt()} · 수업 ${D.length}개 · 학생 ${new Set(D.flatMap(l => l.st || [])).size}명</span>` : '<button type="button" class="btn grp" data-grp="all">수업 넣기·바꾸기</button>'}${clash}<button type="button" class="btn" id="b-img"${D.length ? '' : ' disabled'}>이미지 저장</button>`;
      renderAll(D);
    } else {
      const grp = !RO && V.tab === 'st' && V.who.st; // 학생별: 이름 바로 아래에서 반을 바꿔요
      $('#sum').innerHTML = `${full ? '' : `<span class="${grp ? 'supl' : 'txt'}">${dayTxt()} · 수업 ${D.length}개${D.length ? ' · ' + durTxt(D.reduce((a, l) => a + l.e - l.s, 0)) : ''}</span>`}${grp ? '<button type="button" class="btn grp" data-grp="1">수업 넣기·바꾸기</button>' : ''}${full ? '' : clash}`; $('#sum').hidden = !!full && !grp;
      if (full) renderWhole(full); else renderList(D, L);
    }
    $('#fab').hidden = RO || !!full;
    saveV();
  }
  const wholeOf = c => ({ lessons: S.lessons, name: V.who.st, camp: c, col, roomL });
  function renderWhole(c) {
    const main = $('#main'); if (!V.who.st) { main.innerHTML = '<p class="empty">아직 학생이 없어요.</p>'; return; }
    const y = main.querySelector('.wh') ? main.scrollTop : 0; main.innerHTML = ElmuWhole.html({ ...wholeOf(c), acts: '<div class="wa"><button type="button" class="btn" data-whole="img">이미지 저장</button><button type="button" class="btn" data-whole="txt">문자로 복사</button></div>' }); main.scrollTop = y;
  }
  const blkStyle = l => { const [a, f, t] = col(l.sub); return `--a:${a};--f:${f};--t:${t}`; };
  const roomKind = L => { const n = Math.max(0, ...L.map(l => (l.st || []).length)); return n > 2 ? 'w' : n === 2 ? 'm' : 's'; };
  const RW = { w: 132, m: 88, s: 66 };
  function gridData(D) {
    const rooms = [...new Set(D.map(l => l.rm || ''))].sort((a, b) => !a - !b || roomSort(a, b)).map(r => { const L = D.filter(l => (l.rm || '') === r); return { r, L, k: roomKind(L) }; });
    const t0 = Math.min(570, Math.floor(Math.min(...D.map(l => l.s)) / 30) * 30), t1 = Math.max(960, Math.ceil(Math.max(...D.map(l => l.e)) / 60) * 60);
    const marks = [...new Set(D.map(l => l.s))].filter(m => m >= t0).sort((a, b) => a - b);
    return { rooms, t0, t1, marks };
  }
  function renderAll(D) {
    const main = $('#main');
    if (!D.length) { main.innerHTML = '<p class="empty">이날은 수업이 없어요.</p>'; return; }
    const G = gridData(D), PH = 80, y = m => (m - G.t0) / 60 * PH, H = y(G.t1);
    const lines = G.marks.map(m => `<i style="position:absolute;left:0;right:0;top:${y(m)}px;border-top:1px solid var(--line)"></i>`).join('');
    const hd = ['<div class="g-h c"></div>', ...G.rooms.map(x => `<div class="g-h">${esc(x.r ? x.r.replace(/호$/, '') : '방 미정')}</div>`)];
    const bd = [`<div class="g-t" style="height:${H}px">${G.marks.map(m => `<span style="top:${y(m)}px">${fmt(m)}</span>`).join('')}</div>`, ...G.rooms.map(x => {
      const ln = lanes(x.L);
      return `<div class="g-c" style="height:${H}px">${lines}${x.L.map(l => {
        const { k, n } = ln.get(l.id), one = (l.st || []).length <= 2;
        const body = one ? `<b>${esc((l.st || []).join(', ') || titleS(l))}</b><small>${esc([short(l.sub) + (l.lv && !TG.includes(l.lv) ? ' ' + l.lv : ''), l.tc].filter(Boolean).join(' · '))}</small>`
          : `<b>${esc(titleS(l))}</b><small>${l.st.length}명${l.tc ? ' · ' + esc(l.tc) : ''}</small><small>${fmt(l.s)}–${fmt(l.e)}</small>`;
        return `<button type="button" class="blk${CL.bad.has(l.id) ? ' bad' : ''}" data-id="${esc(l.id)}" style="top:${y(l.s) + 1}px;height:${y(l.e) - y(l.s) - 2}px;left:calc(${k} * 100% / ${n} + 2px);width:calc(100% / ${n} - 4px);${blkStyle(l)}">${body}</button>`;
      }).join('')}</div>`;
    })];
    const keep = main.querySelector('.grid') ? [main.scrollLeft, main.scrollTop] : [0, 0];
    main.innerHTML = `<div class="grid" style="grid-template-columns:40px ${G.rooms.map(x => RW[x.k] + 'px').join(' ')}">${hd.join('')}${bd.join('')}</div>`;
    main.scrollLeft = keep[0]; main.scrollTop = keep[1];
  }
  function cardSub(l) {
    const names = (l.st || []).length > 3 ? l.st.length + '명' : (l.st || []).join(', ');
    return (V.tab === 'st' ? [roomL(l.rm), l.tc] : V.tab === 'tc' ? [roomL(l.rm), names] : [l.tc, names]).filter(Boolean).join(' · ');
  }
  function renderList(D, L) {
    const main = $('#main');
    if (!V.who[V.tab]) { main.innerHTML = '<p class="empty">아직 수업이 없어요.</p>'; return; }
    const cards = D.map(l => `<button type="button" class="card${CL.bad.has(l.id) ? ' bad' : ''}" data-id="${esc(l.id)}" style="${blkStyle(l)}"><span class="tm">${fmt(l.s)}<br>${fmt(l.e)}</span><span><b>${esc(titleSt(l))}</b><span>${esc(cardSub(l))}</span></span></button>`).join('');
    main.innerHTML = `<div class="list">${cards || '<p class="empty">이날은 수업이 없어요.</p>'}<div class="acts"><button type="button" class="btn" id="b-img"${L.length ? '' : ' disabled'}>한 주 이미지 저장</button><button type="button" class="btn" id="b-text"${L.length ? '' : ' disabled'}>문자로 복사</button></div></div>`;
    main.scrollTop = 0;
  }

  // ---------- 창 ----------
  const dlg = $('#dlg'), dlgB = $('#dlg-b');
  function sheet(html) { dlgB.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  const head = t => `<div class="sh-h"><h2>${esc(t)}</h2><button type="button" data-close>닫기</button></div>`;
  function openVi(l) {
    const st = l.st || [];
    sheet(`${head(titleS(l))}
<p>${DAYS[l.d]}요일 ${fmtK(l.s)}–${fmt(l.e)}${l.rm ? ' · ' + esc(roomL(l.rm)) : ''}${l.tc ? ' · ' + esc(l.tc) + ' 선생님' : ''}</p>
<p class="mute" style="font-size:13px;color:var(--mute)">${l.w ? `${l.w}주에만 있는 수업` : '매주 있는 수업'}${st.length ? ` · 학생 ${st.length}명` : ''}</p>
${st.length ? `<p class="names">${st.map(n => `<span>${esc(n)}</span>`).join('')}</p>` : ''}
${l.m ? `<p style="font-size:14px">${esc(l.m)}</p>` : ''}
${RO ? '' : `<button type="button" class="btn pri big" data-edit="${esc(l.id)}">고치기</button>`}`);
  }
  let E = null;
  function openEd(l) {
    if (RO) return;
    if (l) E = { id: l.id, base: l, sub: l.sub || '', lv: l.lv || '', d: +l.d, s: l.s, e: l.e, tc: l.tc || '', rm: l.rm || '', st: new Set(l.st || []), m: l.m || '', wsc: l.w ? 'this' : 'all' };
    else E = { id: null, base: null, sub: ((S.cfg.subjects || [])[0] || {}).n || '그룹 청음', lv: '', d: V.day, s: 570, e: 630, tc: V.tab === 'tc' ? V.who.tc : '', rm: V.tab === 'rm' ? V.who.rm : '', st: new Set(V.tab === 'st' && V.who.st ? [V.who.st] : []), m: '', wsc: 'all' };
    drawEd();
  }
  function drawEd() {
    const subs = [...new Set([...(S.cfg.subjects || []).map(x => x.n), ...S.lessons.map(l => l.sub), E.sub].filter(Boolean))];
    const lvs = [...new Set([...LV, ...S.lessons.map(l => l.lv), E.lv].filter(Boolean))];
    const rooms = [...new Set([...(S.cfg.rooms || []), ...people('rm'), E.rm].filter(Boolean))].sort(roomSort);
    const tcs = [...new Set([...(S.cfg.teachers || []), ...people('tc')].filter(Boolean))];
    const opt = (list, v) => list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
    sheet(`${head(E.id ? '수업 고치기' : '수업 넣기')}
<div class="f2">
<label class="fld">과목<select id="e-sub">${opt(subs, E.sub)}</select></label>
<label class="fld">반<input id="e-lv" list="e-lvs" value="${esc(E.lv)}" placeholder="없으면 비워요"><datalist id="e-lvs">${opt(lvs, '')}</datalist></label>
<label class="fld">요일<select id="e-d">${DAYS.map((w, i) => `<option value="${i}"${i === E.d ? ' selected' : ''}>${w}요일</option>`).join('')}</select></label>
<label class="fld">방<select id="e-rm"><option value="">정하지 않음</option>${opt(rooms, E.rm)}</select></label>
<label class="fld">시작<input id="e-s" type="time" step="300" value="${hhmm(E.s)}"></label>
<label class="fld">끝<input id="e-e" type="time" step="300" value="${hhmm(E.e)}"></label>
</div>
<label class="fld">선생님<input id="e-tc" list="e-tcs" value="${esc(E.tc)}" placeholder="없으면 비워요"><datalist id="e-tcs">${opt(tcs, '')}</datalist></label>
<div class="row" style="align-items:center"><div class="grow" style="font-size:14px;font-weight:700;color:var(--mute)">학생 <span id="e-stn"></span></div><button type="button" class="btn" id="e-st">학생 고르기</button></div>
<p class="names" id="e-stl" style="font-size:13px;color:var(--mute)"></p>
<label class="fld">메모<input id="e-m" value="${esc(E.m)}" maxlength="300"></label>
<div class="fld">어디까지 고칠까요<div class="seg" id="e-wsc"><button type="button" data-wsc="all">매주</button><button type="button" data-wsc="this">이번 주만 (${V.wk}주)</button></div></div>
<p class="note" id="e-note"></p>
<div class="row">${E.id ? '<button type="button" class="btn danger big" id="e-del">지우기</button>' : ''}<button type="button" class="btn pri big grow" id="e-save">저장</button></div>`);
    edSync();
  }
  function edRead() {
    if (!$('#e-sub')) return;
    E.sub = $('#e-sub').value; E.lv = $('#e-lv').value.trim(); E.d = +$('#e-d').value; E.rm = $('#e-rm').value; E.tc = $('#e-tc').value.trim(); E.m = $('#e-m').value;
    const s = parseT($('#e-s').value), e = parseT($('#e-e').value);
    if (isFinite(s)) E.s = s; if (isFinite(e)) E.e = e;
  }
  function edClash() {
    const out = [];
    S.lessons.filter(l => inCamp(l) && +l.d === E.d && l.id !== E.id && l.s < E.e && E.s < l.e).forEach(l => {
      const both = (l.st || []).filter(n => E.st.has(n));
      if (both.length) out.push(`학생 ${both.slice(0, 4).join(', ')}${both.length > 4 ? ` 외 ${both.length - 4}명` : ''} (${titleS(l)})`);
      if (E.tc && l.tc === E.tc) out.push(`${E.tc} 선생님 (${titleS(l)})`);
      if (E.rm && l.rm === E.rm) out.push(`${roomL(E.rm)} (${titleS(l)})`);
    });
    return out;
  }
  function edSync() {
    $$('#e-wsc button').forEach(b => b.setAttribute('aria-pressed', b.dataset.wsc === E.wsc));
    $('#e-stn').textContent = E.st.size + '명';
    $('#e-stl').innerHTML = [...E.st].map(n => `<span>${esc(n)}</span>`).join('');
    const note = $('#e-note'), c = edClash();
    if (!(E.s < E.e)) { note.className = 'note bad'; note.textContent = '끝나는 시간이 시작보다 늦어야 해요.'; }
    else if (c.length) { note.className = 'note bad'; note.textContent = '겹쳐요: ' + c.slice(0, 3).join(' · ') + (c.length > 3 ? ` 외 ${c.length - 3}곳` : ''); }
    else { note.className = 'note ok'; note.textContent = '겹치는 학생, 방, 선생님이 없어요'; }
    $('#e-save').disabled = !(E.s < E.e);
  }
  function drawStPick() {
    const all = people('st');
    sheet(`${head(`학생 고르기 · ${E.st.size}명`)}
<div class="stpick">${all.map(n => `<button type="button" data-pick="${esc(n)}" aria-pressed="${E.st.has(n)}">${esc(n)}</button>`).join('')}</div>
<div class="row"><button type="button" class="btn big" id="p-none">모두 빼기</button><button type="button" class="btn pri big grow" id="p-ok">다 골랐어요</button></div>`);
  }
  function edSave() {
    edRead();
    if (!(E.s < E.e)) return;
    const f = { sub: E.sub, lv: E.lv, s: E.s, e: E.e, tc: E.tc, rm: E.rm, st: [...E.st], m: E.m.trim() };
    const k = +V.wk, when = E.wsc === 'this' ? ` · ${k}주만` : ' · 매주';
    let up = [];
    if (!E.id) up = [{ id: uid() + E.d, c: +V.camp, d: E.d, ...f, g: '', ...(E.wsc === 'this' ? { w: k } : {}) }];
    else {
      // 매주 수업을 '이번 주만' 고치면: 매주 수업에서 이번 주를 빼고, 이번 주에만 있는 수업을 새로 만들어요 (캠프 시간표와 같은 방식)
      const t = E.base;
      if (E.wsc === 'this' && !t.w) { up.push(addX(t, k)); const n = { ...t, ...f, d: E.d, id: uid() + 'w' + k, w: k, g: '' }; delete n.x; up.push(n); }
      else if (E.wsc === 'all' && t.w) { const n = { ...t, ...f, d: E.d }; delete n.w; up.push(n); }
      else up.push({ ...t, ...f, d: E.d });
    }
    dlg.close(); V.day = E.d;
    apply({ up }, `${E.id ? '고쳤어요' : '넣었어요'} · ${title(f)} ${DAYS[E.d]} ${fmt(f.s)}–${fmt(f.e)}${when}`);
  }
  function edDel(b) {
    const k = +V.wk, t = E.base, only = E.wsc === 'this' && !t.w;
    if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = only ? `${k}주만 지울까요?` : t.w ? '지울까요?' : '매주 모두 지울까요?'; return; }
    dlg.close();
    apply(only ? { up: [addX(t, k)] } : { del: [t.id] }, `지웠어요 · ${title(t)}${only ? ` · ${k}주만` : t.w ? '' : ' · 매주'}`);
  }
  let installEv = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
  function openMenu() {
    sheet(`${head('메뉴')}
<p>${ADMIN ? '관리자용이에요. 수업을 넣고 고칠 수 있어요.' : '선생님용이에요. 보기만 돼요.'}${DEMO ? ' 지금은 연습 화면이라 이름은 모두 가짜이고 저장되지 않아요.' : ''}</p>
<div class="menu">
${installEv ? '<button type="button" class="btn big" id="m-inst">홈 화면에 앱으로 넣기</button>' : ''}
<ol class="steps"><li>아이폰: 사파리 아래의 공유 단추 → 홈 화면에 추가</li><li>안드로이드: 크롬 오른쪽 위 메뉴 → 홈 화면에 추가</li></ol>
${ADMIN ? '<button type="button" class="btn pri big" id="m-grp">수업 넣기·바꾸기</button><button type="button" class="btn pri big" id="m-day">일정 바꾸기</button><button type="button" class="btn pri big" id="m-part">인원 관리</button><button type="button" class="btn pri big" data-site="set">학생·선생님 명단</button><button type="button" class="btn big" id="m-copy">선생님용 주소 복사</button>' : ''}
${ADMIN && !DEMO ? '<button type="button" class="btn big" data-site="">관리자 사이트 열기</button>' : ''}
${DEMO ? '' : '<button type="button" class="btn big" id="m-out">나가기</button>'}
</div>`);
  }
  function openClashes() {
    sheet(`${head('겹치는 곳')}
<div class="cl">${CL.list.map((x, i) => `<button type="button" data-cl="${i}"><b>${DAYS[x.d]}요일 · ${x.t} ${esc(x.w.slice(0, 5).join(', '))}${x.w.length > 5 ? ` 외 ${x.w.length - 5}명` : ''}</b><br>${esc(titleS(x.a))} ${fmt(x.a.s)}–${fmt(x.a.e)} · ${esc(titleS(x.b))} ${fmt(x.b.s)}–${fmt(x.b.e)}</button>`).join('')}</div>`);
  }

  // ---------- 문자와 이미지 ----------
  function personText(kind, name) {
    const L = VL(kind).filter(l => inCamp(l) && match(l, kind, name)).sort((a, b) => a.d - b.d || a.s - b.s);
    const lines = [`${kind === 'rm' ? roomL(name) : name}${kind === 'tc' ? ' 선생님' : ''} 시간표 · ${CAMPS[V.camp].name} ${V.wk}주 (${wkRange(V.camp, V.wk)})`];
    for (let d = 0; d < DAYS.length; d++) L.filter(l => +l.d === d).forEach((l, i) => {
      const who = kind === 'st' ? '' : (l.st || []).length === 1 ? l.st[0] + ' · ' : '';
      lines.push(`${i ? '　 ' : DAYS[d] + ' '} ${fmtK(l.s)}–${fmt(l.e)} ${who}${titleSt(l)}${kind !== 'rm' && l.rm ? ' · ' + roomL(l.rm) : ''}${kind !== 'tc' && l.tc ? ' · ' + l.tc : ''}`);
    });
    if (lines.length === 1) lines.push('아직 수업이 없어요.');
    return lines.join('\n');
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
  }
  const FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
  function wrap(g, text, w, max) {
    const out = []; let line = '';
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
      const t = line ? line + ' ' + word : word;
      if (g.measureText(t).width <= w || !line) line = t; else { out.push(line); line = word; }
      if (out.length >= max) return out;
    }
    if (line) out.push(line);
    return out.slice(0, max);
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  // spec: { title, cols: [{ label, w }], t0, t1, marks, blocks: [{ c, k, n, s, e, bold, text, col }] }
  async function makeImage(spec) {
    try { await document.fonts.load(`700 16px ${FONT}`, spec.title + spec.cols.map(c => c.label).join('') + spec.blocks.map(b => b.bold + b.text).join('')); } catch (e) {}
    const SC = 2, PAD = 24, TOP = 64, HD = 40, TW = 56, PH = 96, y0 = PAD + TOP + HD;
    const W = PAD * 2 + TW + spec.cols.reduce((a, c) => a + c.w, 0), H = y0 + (spec.t1 - spec.t0) / 60 * PH + PAD;
    const cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC;
    const g = cv.getContext('2d'); g.scale(SC, SC);
    const y = m => y0 + (m - spec.t0) / 60 * PH;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#16324A'; g.textBaseline = 'middle'; g.font = `800 24px ${FONT}`; g.fillText(spec.title, PAD, PAD + 22);
    g.fillStyle = '#1E5B8C'; g.fillRect(PAD, PAD + TOP, W - PAD * 2, HD);
    g.fillStyle = '#F4F9FD'; g.fillRect(PAD, y0, TW, H - y0 - PAD);
    let x = PAD + TW; const xs = [];
    g.font = `800 15px ${FONT}`; g.textAlign = 'center';
    spec.cols.forEach(c => { xs.push(x); g.fillStyle = '#fff'; g.fillText(c.label, x + c.w / 2, PAD + TOP + HD / 2); x += c.w; });
    g.strokeStyle = '#D6E4EE'; g.lineWidth = 1;
    spec.marks.forEach(m => { g.beginPath(); g.moveTo(PAD, y(m) + .5); g.lineTo(W - PAD, y(m) + .5); g.stroke(); g.fillStyle = '#5C6B78'; g.font = `700 12px ${FONT}`; g.fillText(fmt(m), PAD + TW / 2, y(m) + 12); });
    xs.concat([x]).forEach(v => { g.beginPath(); g.moveTo(v + .5, PAD + TOP + HD); g.lineTo(v + .5, H - PAD); g.stroke(); });
    g.strokeRect(PAD + .5, PAD + TOP + .5, W - PAD * 2 - 1, H - PAD * 2 - TOP - 1);
    g.textAlign = 'left'; g.textBaseline = 'top';
    spec.blocks.forEach(b => {
      const cw = spec.cols[b.c].w, bw = cw / b.n - 6, bx = xs[b.c] + b.k * cw / b.n + 3, by = y(b.s) + 2, bh = y(b.e) - y(b.s) - 4;
      rr(g, bx, by, bw, bh, 8); g.fillStyle = b.col[1]; g.fill(); g.strokeStyle = b.col[0]; g.lineWidth = 1.5; g.stroke();
      g.save(); rr(g, bx, by, bw, bh, 8); g.clip(); g.fillStyle = b.col[2];
      let ty = by + 7;
      g.font = `700 14px ${FONT}`; wrap(g, b.bold, bw - 14, 2).forEach(t => { g.fillText(t, bx + 7, ty); ty += 18; });
      g.font = `500 12px ${FONT}`; wrap(g, b.text, bw - 14, Math.max(1, Math.floor((by + bh - ty - 2) / 16))).forEach(t => { if (ty + 14 <= by + bh) { g.fillText(t, bx + 7, ty); ty += 16; } });
      g.restore();
    });
    return new Promise(ok => cv.toBlob(ok, 'image/jpeg', .92));
  }
  function imageSpec() {
    if (V.tab === 'all') {
      const D = dayLessons(V.day), G = gridData(D);
      const blocks = [];
      G.rooms.forEach((x, c) => { const ln = lanes(x.L); x.L.forEach(l => { const one = (l.st || []).length <= 2; blocks.push({ c, ...ln.get(l.id), s: l.s, e: l.e, col: col(l.sub), bold: one ? ((l.st || []).join(', ') || titleS(l)) : `${titleS(l)} ${l.st.length}명`, text: one ? [short(l.sub), l.tc, `${fmt(l.s)}–${fmt(l.e)}`].filter(Boolean).join(' · ') : `${fmt(l.s)}–${fmt(l.e)}${l.tc ? ' · ' + l.tc + ' 선생님' : ''} ${l.st.join(' ')}` }); }); });
      return { name: `전체 시간표 ${dayTxt()}`, title: `전체 시간표 · ${dateOf(V.camp, V.wk, V.day).getFullYear()}년 ${dayTxt()}${supOf(V.camp, V.wk, V.day) ? ' · 피아노 선생님 ' + supOf(V.camp, V.wk, V.day) : ''}`, cols: G.rooms.map(x => ({ label: x.r ? x.r.replace(/호$/, '') : '방 미정', w: { w: 250, m: 120, s: 92 }[x.k] })), t0: G.t0, t1: G.t1, marks: G.marks, blocks };
    }
    const kind = V.tab, name = V.who[kind], L = VL(kind).filter(l => inCamp(l) && match(l, kind, name));
    const nd = L.some(l => +l.d === 5) ? 6 : 5, blocks = [];
    for (let d = 0; d < nd; d++) { const D = L.filter(l => +l.d === d), ln = lanes(D); D.forEach(l => blocks.push({ c: d, ...ln.get(l.id), s: l.s, e: l.e, col: col(l.sub), bold: titleS(l), text: [kind !== 'rm' && roomL(l.rm), kind !== 'tc' && l.tc, kind !== 'st' && ((l.st || []).length > 2 ? l.st.length + '명' : (l.st || []).join(', ')), `${fmt(l.s)}–${fmt(l.e)}`].filter(Boolean).join(' · ') })); }
    const t0 = Math.min(570, Math.floor(Math.min(...L.map(l => l.s)) / 30) * 30), t1 = Math.max(960, Math.ceil(Math.max(...L.map(l => l.e)) / 60) * 60);
    const label = `${kind === 'rm' ? roomL(name) : name}${kind === 'tc' ? ' 선생님' : ''}`;
    return { name: `${label} ${CAMPS[V.camp].name} ${V.wk}주`, title: `${label} · ${CAMPS[V.camp].name} ${V.wk}주 (${wkRange(V.camp, V.wk)})`, cols: Array.from({ length: nd }, (_, d) => ({ label: `${DAYS[d]} ${md(dateOf(V.camp, V.wk, d))}`, w: 150 })), t0, t1, marks: [...new Set(L.map(l => l.s))].sort((a, b) => a - b), blocks };
  }
  // 전체 일정 한 장: 학생에게 보내는 그림이라 학생 이름은 들어가지 않아요
  async function makeCal() {
    const txt = '엘뮤 작곡 캠프 일정 2027 겨울 월화수목금토일0123456789/–·()~주' + CAL.map(x => x[1] + x[3]).join('');
    try { await Promise.race([Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 20px ${FONT}`, txt))), new Promise(ok => setTimeout(ok, 5000))]); } catch (e) {}
    const sun = CAL.some(x => dayNum(x[0]) === 0), W = 1080, M = 36, GAP = 7, P = 10, fr = [1, 1, 1, 1, 1, .8, ...(sun ? [.8] : [])], unit = (W - M * 2 - GAP * (fr.length - 1)) / fr.reduce((a, b) => a + b, 0), cw = fr.map(f => f * unit);
    const xs = []; cw.reduce((x, w, i) => { xs[i] = x; return x + w + GAP; }, M);
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), F = (w, z) => { g.font = `${w} ${z}px ${FONT}`; };
    // 칸마다 들어갈 글을 먼저 재서 줄 높이를 정해요
    const cell = (x, i) => {
      const w = cw[i] - P * 2, E = calDay(isoOf(x)), out = []; let h = 46;
      E.forEach(([, t, k, who]) => {
        if (k === '청음' || k === '피아노') { F(500, 19); wrap(g, t, w, 2).forEach(s => { out.push({ s, y: h }); h += 25; }); return; }
        const m = calName(t), c = calCol(m[1], k), z = w - 4; F(700, 20); const a = wrap(g, m[1], z, 3); F(500, 16.5); const b = m[2] ? wrap(g, `(${m[2]})`, z, 3) : [], v = who && who !== '전체' ? [who] : [];
        const bh = 14 + a.length * 26 + (b.length + v.length) * 22; h += 5; out.push({ c, y: h, bh, a, b: [...b, ...v] }); h += bh + 3;
      });
      return { out, h: h + 9 };
    };
    const secs = [1, 2].map(c => ({ c, rows: calRows(c, sun).map(ds => { const C = ds.map((x, i) => x.getMonth() === c - 1 ? { x, ...cell(x, i) } : null); return { C, h: Math.max(...C.map(z => z ? z.h : 0)) }; }) }));
    const TOP = 118, HD = 62, WD = 38, SG = 30, H = M + TOP + secs.reduce((a, s) => a + HD + WD + GAP + s.rows.reduce((q, r) => q + r.h + GAP, 0) + SG, 0) - SG + M - GAP, R = 2;
    cv.width = W * R; cv.height = Math.round(H * R); g.scale(R, R); g.fillStyle = '#EDF5FB'; g.fillRect(0, 0, W, H); g.textBaseline = 'top';
    g.fillStyle = '#1E5B8C'; F(700, 24); g.fillText('2027 겨울', M, M); g.fillStyle = '#16324A'; F(800, 50); g.fillText('엘뮤 작곡 캠프 일정', M - 2, M + 34);
    let y = M + TOP;
    secs.forEach(s => {
      g.textAlign = 'left'; g.fillStyle = '#16324A'; F(800, 38); g.fillText(`${s.c}월`, M, y + 8); const mw = g.measureText(`${s.c}월`).width; g.fillStyle = '#5C6B78'; F(600, 21); g.fillText(`${md(dateOf(s.c, 1, 0))} – ${md(dateOf(s.c, CAMPS[s.c].weeks, 4))} · ${CAMPS[s.c].weeks}주`, M + mw + 14, y + 22); y += HD;
      cw.forEach((w, i) => { rr(g, xs[i], y, w, WD, 9); g.fillStyle = '#1E5B8C'; g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; F(700, 20); g.fillText('월화수목금토일'[i], xs[i] + w / 2, y + 9); }); g.textAlign = 'left'; y += WD + GAP;
      s.rows.forEach(r => {
        r.C.forEach((z, i) => {
          if (!z) return; rr(g, xs[i], y, cw[i], r.h, 11); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#D6E4EE'; g.lineWidth = 1; g.stroke();
          g.fillStyle = HOLI[isoOf(z.x)] || !z.x.getDay() ? '#C8102E' : '#16324A'; F(800, 25); g.fillText(String(z.x.getDate()), xs[i] + P, y + 11);
          z.out.forEach(o => {
            if (o.s) { g.fillStyle = '#3F5566'; F(500, 19); g.fillText(o.s, xs[i] + P, y + o.y); return; }
            rr(g, xs[i] + 5, y + o.y, cw[i] - 10, o.bh, 8); g.fillStyle = o.c[1]; g.fill(); g.fillStyle = o.c[2]; let ty = y + o.y + 9;
            F(700, 20); o.a.forEach(t => { g.fillText(t, xs[i] + P + 2, ty); ty += 26; }); F(500, 16.5); o.b.forEach(t => { g.fillText(t, xs[i] + P + 2, ty); ty += 22; });
          });
        });
        y += r.h + GAP;
      });
      y += SG;
    });
    return new Promise(ok => cv.toBlob(ok, 'image/jpeg', .93));
  }
  let IMG = null;
  async function saveCal() {
    if (!CAL) return; toast('이미지를 만들고 있어요');
    showImage(await makeCal(), '엘뮤 작곡 캠프 일정');
  }
  async function saveImage() {
    const spec = imageSpec();
    toast('이미지를 만들고 있어요');
    showImage(await makeImage(spec), spec.name);
  }
  function showImage(blob, name) {
    if (!blob) { toast('이미지를 만들지 못했어요'); return; }
    if (IMG) URL.revokeObjectURL(IMG.url);
    const file = new File([blob], name + '.jpg', { type: 'image/jpeg' });
    let share = false; try { share = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    IMG = { file, url: URL.createObjectURL(blob) };
    // 미리 보고, 보내기(카톡 등)나 저장을 눌러요
    sheet(`${head('이미지')}
<div class="imgbox"><img src="${IMG.url}" alt="${esc(name)}"></div>
<div class="row">${share ? '<button type="button" class="btn pri big grow" id="i-share">보내기</button>' : ''}<a class="btn big grow${share ? '' : ' pri'}" href="${IMG.url}" download="${esc(file.name)}">저장</a></div>`);
  }

  // ---------- 누르기 ----------
  function stepWeek(n) {
    const i = WEEKS.findIndex(([c, k]) => c === +V.camp && k === +V.wk) + n;
    if (i < 0 || i >= WEEKS.length) return;
    [V.camp, V.wk] = WEEKS[i]; render();
  }
  function stepWho(n) {
    const list = people(V.tab), i = list.indexOf(V.who[V.tab]) + n;
    if (!list.length) return;
    V.who[V.tab] = list[(i + list.length) % list.length]; render();
  }
  $('#wk-prev').addEventListener('click', () => stepWeek(-1));
  $('#wk-next').addEventListener('click', () => stepWeek(1));
  $('#who-prev').addEventListener('click', () => stepWho(-1));
  $('#who-next').addEventListener('click', () => stepWho(1));
  $('#who-sel').addEventListener('change', e => { V.who[V.tab] = e.target.value; render(); });
  $('#b-today').addEventListener('click', () => { const p = todayPos(); if (!p) return toast('오늘은 캠프 수업일이 아니에요'); Object.assign(V, p); render(); });
  $('#days').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { V.day = +b.dataset.day; render(); } });
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { V.tab = b.dataset.tab; render(); } });
  $('#role').addEventListener('click', openMenu);
  $('#state').addEventListener('click', () => { if ($('#state').className === 'err') flush(); });
  $('#fab').addEventListener('click', () => openEd(null));
  $('#app').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.id && b.closest('#main')) { const l = byId(b.dataset.id); if (l) openVi(l); }
    else if (b.dataset.full) { V.full = +b.dataset.full; if (V.full && +V.camp !== V.full) { V.camp = V.full; V.wk = 1; } $('#main').innerHTML = ''; render(); }
    else if (b.dataset.wk && b.closest('.wh')) { Object.assign(V, { camp: +V.full, wk: +b.dataset.wk, day: +b.dataset.wd, full: 0 }); render(); }
    else if (b.dataset.whole === 'img') { const o = wholeOf(+V.full); toast('이미지를 만들고 있어요'); ElmuWhole.image(o).then(x => showImage(x, `${o.name} ${o.camp}월 전체 일정`)); }
    else if (b.dataset.whole) copyText(ElmuWhole.text(wholeOf(+V.full))).then(() => toast('복사했어요. 카톡에 붙여 넣으면 돼요'));
    else if (b.id === 'b-img') saveImage();
    else if (b.id === 'b-text') copyText(personText(V.tab, V.who[V.tab])).then(() => toast('복사했어요. 카톡에 붙여 넣으면 돼요'));
    else if (b.id === 'b-clash') openClashes();
    else if (b.dataset.grp) openGrp(b.dataset.grp === '1' ? V.who.st : '');
  });
  dlg.addEventListener('click', e => {
    if (e.target === dlg) { dlg.close(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close != null) { if (/^학생 고르기/.test($('h2', dlg).textContent)) drawEd(); else dlg.close(); }
    else if (b.dataset.edit) { const l = byId(b.dataset.edit); if (l) openEd(l); }
    else if (b.dataset.wsc) { edRead(); E.wsc = b.dataset.wsc; edSync(); }
    else if (b.id === 'e-st') { edRead(); drawStPick(); }
    else if (b.dataset.pick != null) { const n = b.dataset.pick; E.st.has(n) ? E.st.delete(n) : E.st.add(n); b.setAttribute('aria-pressed', E.st.has(n)); $('h2', dlg).textContent = `학생 고르기 · ${E.st.size}명`; }
    else if (b.id === 'p-none') { E.st.clear(); drawStPick(); }
    else if (b.id === 'p-ok') drawEd();
    else if (b.id === 'e-save') edSave();
    else if (b.id === 'e-del') edDel(b);
    else if (b.id === 'i-share' && IMG) navigator.share({ files: [IMG.file] }).catch(() => {});
    else if (b.id === 'm-inst' && installEv) { installEv.prompt(); installEv = null; dlg.close(); }
    else if (b.id === 'm-copy') { copyText(new URL('./', location.href).href).then(() => toast('선생님용 주소를 복사했어요')); dlg.close(); }
    else if (b.dataset.site != null) { dlg.close(); openSite(b.dataset.site); }
    else if (b.id === 'm-grp') { dlg.close(); openGrp(); }
    else if (b.id === 'm-day') { dlg.close(); openDay(); }
    else if (b.id === 'm-part') { dlg.close(); openPart(); }
    else if (b.id === 'm-out') { KEY = ''; store.del(KK); dlg.close(); showLock('key'); }
    else if (b.dataset.cl != null) { const x = CL.list[+b.dataset.cl]; if (x) { V.day = x.d; dlg.close(); render(); openVi(x.a); } }
  });
  dlg.addEventListener('change', e => { if (e.target.closest('.fld') && E && $('#e-sub')) { edRead(); edSync(); } });

  // 반 바꾸기: 화면과 계산은 사이트와 같은 ../grp.js 를 써요
  function openGrp(name) {
    if (RO) return; if (!window.ElmuGrp) return toast('인터넷에 연결한 뒤 다시 열어 주세요');
    ElmuGrp.open({
      lessons: () => S.lessons, cfg: () => S.cfg, me: () => ME || store.get('elmu-at-name') || store.get('elmu-tb-name') || '앱', toast, api: DEMO ? null : { jp, post, key: () => KEY },
      commit: (ch, cfg, msg) => { if (!RO) apply({ ...ch, cfg }, msg); },
      show: n => { V.tab = 'st'; V.who.st = n; render(); }, add: () => openPart('st')
    }, name);
  }

  // 일정 바꾸기: 특강 날짜 · 피아노 선생님 (../grp.js)
  function openDay() {
    if (RO) return; if (!window.ElmuGrp || DEMO) return toast('인터넷에 연결한 뒤 다시 열어 주세요');
    ElmuGrp.openDay({
      lessons: () => S.lessons, cfg: () => S.cfg, me: () => ME || store.get('elmu-tb-name') || '관리자', toast, api: { jp, post, key: () => KEY },
      commit: (ch, cfg, msg) => { if (!RO) apply({ ...ch, cfg }, msg); }, calDone: () => { calAt = 0; loadCal(); }
    });
  }

  // 인원 관리: 학생이 오는 주와 날 (../part.js)
  function openPart(as) {
    if (RO) return; if (!window.ElmuPart) return toast('인터넷에 연결한 뒤 다시 열어 주세요');
    ElmuPart.open({
      lessons: () => S.lessons, cfg: () => S.cfg, me: () => ME || store.get('elmu-at-name') || store.get('elmu-tb-name') || '앱', api: DEMO ? null : { jp, post, key: () => KEY },
      idle: () => !saving && pendEmpty(), hold: b => { saving = b; }, adopt: r => { adopt(r); setState('', okTxt()); render(); },
      commit: (ch, cfg) => { if (!RO) apply({ ...ch, cfg }); }, classes: n => openGrp(n)
    }, as);
  }

  // 출석표에서 ‘예정된 불참’이면 그날 청음·특강·피아노에서 저절로 빼요. 표시를 지우면 다시 넣어요 (../part.js)
  if (ADMIN && !DEMO && window.ElmuPart) ElmuPart.watch({
    ready: () => !!KEY && !RO && S.lessons.length > 0 && !saving && pendEmpty() && !document.hidden && !anyDlg() && $('#lock').hidden, jp, key: () => KEY, poll,
    lessons: () => S.lessons, cfg: () => S.cfg, commit: (ch, cfg, msg) => { if (!RO) { apply({ ...ch, cfg }); toast(msg, 7000); } }
  });

  // 관리자 사이트를 앱 안에서 열어요. 앱에 넣은 비밀번호를 그대로 써서 다시 묻지 않아요 (../board.html?app=admin)
  let SF = null;
  function openSite(what) {
    if (!ADMIN) return; if (DEMO) return toast('연습 화면에서는 열 수 없어요');
    dropSite(); SF = document.createElement('iframe'); SF.title = '관리자 사이트'; SF.src = `../board.html?app=admin${what ? '&open=' + what : ''}&v=${BUILD}`; $('#site').appendChild(SF); $('#site').hidden = false;
  }
  function dropSite() { if (SF) SF.remove(); SF = null; if ($('#site')) $('#site').hidden = true; }
  if (ADMIN && $('#site-x')) $('#site-x').addEventListener('click', () => { dropSite(); const k = store.get(KK); if (!k) { KEY = ''; showLock('key'); return; } if (k !== KEY) { KEY = k; if (V.tab === 'at') showAt(); } poll(); });

  // ---------- 들어가기 ----------
  function showLock(need) {
    dropAt(); dropSite(); if (window.ElmuGrp) ElmuGrp.close(); if (window.ElmuPart) ElmuPart.close();
    $('#app').hidden = true; $('#lock').hidden = false;
    if (dlg.open) dlg.close();
    $('#lk-err').textContent = need === 'set' ? '관리자 비밀번호가 아직 없어요. 관리자 사이트에서 먼저 정해 주세요.' : '';
  }
  function openApp() { $('#lock').hidden = true; $('#app').hidden = false; setState('', okTxt()); render(); }
  $('#lk-form').addEventListener('submit', async e => {
    e.preventDefault();
    const pw = $('#lk-pw').value || KEY, err = $('#lk-err');
    if (pw.length < 4) { err.textContent = '비밀번호는 4글자 이상이에요.'; return; }
    $('#lk-go').disabled = true; err.textContent = '';
    try {
      const r = await jp({ action: 'tbRead', key: pw });
      if (r.ok && !roleOk(r)) { err.textContent = WRONG; $('#lk-pw').value = ''; }
      else if (r.ok) { KEY = pw; store.del(KK); store.set(KK, pw, $('#lk-keep').checked); $('#lk-pw').value = ''; adopt(r); openApp(); }
      else err.textContent = r.need === 'set' ? '관리자 비밀번호가 아직 없어요. 관리자 사이트에서 먼저 정해 주세요.' : '비밀번호가 맞지 않아요.';
    } catch (x) { err.textContent = '연결하지 못했어요. 잠시 후 다시 눌러 주세요.'; }
    $('#lk-go').disabled = false;
  });

  // ---------- 연습 화면 (가짜 이름) ----------
  function demoData() {
    const stu = Array.from({ length: 34 }, (_, i) => ({ n: '학생' + pad(i + 1), t: i < 12 ? TG[0] : TG[1], lv: i < 6 ? '초급' : i < 18 ? '중급' : '고급' }));
    const names = (a, b) => stu.slice(a, b).map(x => x.n);
    const rooms = [...'ABCDEFG'].map(x => x + '방').concat(Array.from({ length: 18 }, (_, i) => `${501 + i}호`));
    const floor = Object.fromEntries(rooms.map(r => [r, /방$/.test(r) ? '3층' : '5층']));
    const L = [], add = o => L.push({ id: 'd' + L.length, lv: '', tc: '', m: '', g: '', ...o });
    for (const c of [1, 2]) {
      for (let d = 0; d < 5; d++) {
        add({ c, d, s: 570, e: 630, sub: '그룹 청음', lv: '초급', tc: '김선생', rm: 'B방', st: names(0, 6) });
        add({ c, d, s: 630, e: 690, sub: '그룹 청음', lv: '중급', tc: '김선생', rm: 'B방', st: names(6, 18) });
        add({ c, d, s: 690, e: 750, sub: '그룹 청음', lv: '고급', tc: '이선생', rm: 'B방', st: names(18, 34) });
        add({ c, d, s: 795, e: 840, sub: '그룹 청음', lv: '서울대', tc: '이선생', rm: 'B방', st: names(24, 34) });
        const busy = (n, s, e) => L.some(l => l.c === c && l.d === d && l.s < e && s < l.e && l.st.includes(n));
        const pr = ['502호', '503호', '504호', '505호', '506호', '507호', '514호', '515호', '516호', '517호', '518호'];
        [[570, 630], [630, 690], [690, 750], [795, 840], [840, 900]].forEach(([s, e], si) => {
          let k = (si * 7 + d * 3) % 34;
          pr.forEach(rm => { for (let t = 0; t < 34; t++) { const n = stu[(k + t) % 34].n; if (!busy(n, s, e)) { add({ c, d, s, e, sub: '피아노 연습', rm, st: [n] }); k = (k + t + 1) % 34; break; } } });
        });
      }
      add({ c, d: 1, s: 840, e: 960, sub: '특강', lv: '음악 형식론', rm: 'B방', st: names(0, 31), w: 2 });
      add({ c, d: 0, s: 1140, e: 1260, sub: '코랄 화성', rm: 'B방', st: names(6, 17) });
      add({ c, d: 5, s: 1020, e: 1140, sub: '예종 서울대 대비반', rm: 'B방', st: names(30, 34) });
    }
    // 특강 날(2주 화요일)에는 그 시간 피아노를 빼요
    const out = L.map(l => l.sub === '피아노 연습' && l.d === 1 && l.s >= 840 ? { ...l, x: [2] } : l);
    return { ok: true, role: ADMIN ? 'admin' : 'view', rev: 1, at: '연습', lessons: out, cfg: { students: stu, teachers: ['김선생', '이선생'], rooms, floor, subjects: [['그룹 청음', 'blue'], ['피아노 연습', 'pink'], ['예종 서울대 대비반', 'coral'], ['코랄 화성', 'green'], ['특강', 'purple']].map(([n, c]) => ({ n, c })) } };
  }

  async function boot() {
    if (DEMO) { adopt(demoData()); if (!todayPos()) { V.camp = 1; V.wk = 2; V.day = 1; } openApp(); return; }
    if (!KEY) return showLock('key');
    try {
      const r = await jp({ action: 'tbRead', key: KEY });
      if (r.ok && !roleOk(r)) { KEY = ''; store.del(KK); showLock('key'); $('#lk-err').textContent = WRONG; }
      else if (r.ok) { adopt(r); openApp(); } else { showLock(r.need); if (r.need !== 'set') $('#lk-err').textContent = '비밀번호를 다시 넣어 주세요.'; }
    } catch (e) { showLock('key'); $('#lk-err').textContent = '연결하지 못했어요. 들어가기를 다시 눌러 주세요.'; }
  }
  if (DEMO) $('#tabs [data-tab=at]').hidden = true;
  setInterval(poll, 25000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  window.addEventListener('beforeunload', e => { if (!pendEmpty() || saving) { e.preventDefault(); e.returnValue = ''; } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__app = { S, V, render, people, personText, imageSpec, computeClashes: () => (computeClashes(), CL), demoData };
  boot();
})();
