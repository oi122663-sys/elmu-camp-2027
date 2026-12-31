/* 엘뮤 2027 겨울 캠프 · 캠프 시간표 정리판 */
(() => {
  'use strict';
  const URL0 = 'https://script.google.com/macros/s/AKfycbwqj7bigiiDZiHZFPHU-y6auf8iA6__tobku2qa16cBLJ2dVegI1LcIrt9qLpU2WPIFTA/exec';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clone = o => JSON.parse(JSON.stringify(o));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const store = {
    get(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v, keep = true) { try { (keep ? localStorage : sessionStorage).setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} }
  };

  const CAMPS = {
    1: { name: '1월 캠프', range: '1/4(월) – 1/29(금)', start: [2027, 0, 4], weeks: 4 },
    2: { name: '2월 캠프', range: '2/15(월) – 2/26(금)', start: [2027, 1, 15], weeks: 2 }
  };
  const DAYS = ['월', '화', '수', '목', '금', '토'];
  const dayN = L => L.some(l => +l.d === 5) ? 6 : 5; // 토요일 칸은 토요일 수업이 있을 때만
  const LV = ['시작', '초급', '중급', '고급1', '고급2', '서울대'];
  const TG = ['예비고3·N수생', '초등~고2'];
  const T0 = 540, T1 = 1320, SPAN = T1 - T0;
  const HEX = { blue: ['#378add', '#e3eefc', '#0c447c'], pink: ['#d4537e', '#fce6ee', '#82193f'], teal: ['#1d9e75', '#dff4ec', '#085041'], amber: ['#ba7517', '#fbefd9', '#633806'], purple: ['#7f77dd', '#eceafd', '#3c3489'], green: ['#639922', '#e8f3db', '#27500a'], coral: ['#d85a30', '#fbe9e2', '#712b13'], gray: ['#888780', '#efefec', '#3d3d3a'] };
  const HEXN = { blue: '파랑', pink: '분홍', teal: '청록', amber: '노랑', purple: '보라', green: '초록', coral: '주황', gray: '회색' };
  const DEF_SUB = [['그룹 청음', 'blue'], ['피아노 연습', 'pink'], ['서울대·한예종', 'coral'], ['화성', 'green'], ['특강', 'purple'], ['시창', 'amber'], ['기타', 'gray']];
  const DEF_SLOTS = [[570, 630], [630, 690], [690, 750], [840, 900], [900, 960]];
  const ROOMS_V = 5;
  const GONE_ROOMS = Array.from({ length: 18 }, (_, i) => `${101 + i}호`); // 캠프는 3층과 5층만 써요
  const DEF_ROOMS = [['3층', 'ABCDEFG'.split('').map(x => x + '방')], ['5층', Array.from({ length: 18 }, (_, i) => `${501 + i}호`)]];
  const DEF_GRAND = ['501호', '509호', '510호', '511호', '512호', '513호'];
  const defRooms = () => DEF_ROOMS.flatMap(([, l]) => l);
  const defFloor = () => Object.fromEntries(DEF_ROOMS.flatMap(([f, l]) => l.map(r => [r, f])));
  const OLD_EX = { '청음 1': 'A방', '청음 2': 'B방', '청음 3': 'E방', '큰 강의실': 'C방', '피아노 1': '502호', '피아노 2': '503호', '피아노 3': '504호', '피아노 4': '505호', '피아노 5': '506호', '피아노 6': '507호' };
  const defCfg = () => ({ students: [], teachers: [], rooms: defRooms(), floor: defFloor(), grand: DEF_GRAND.slice(), roomsV: ROOMS_V, subjects: DEF_SUB.map(([n, c]) => ({ n, c })), slots: DEF_SLOTS.map(x => x.slice()) });

  const EMB = new URLSearchParams(location.search).has('embed') || window.self !== window.top;
  if (EMB) document.documentElement.classList.add('emb');
  // 선생님용(보기 전용): teacher.html 주소이거나, 선생님용 비밀번호로 들어왔을 때. 저장은 서버에서도 막아요.
  // 관리자용 앱 안에서 열리면(?app=admin) 앱에 넣은 비밀번호를 그대로 써요
  const TEACHER = /teacher\.html$/.test(location.pathname), INAPP = !TEACHER && EMB && /[?&]app=admin\b/.test(location.search), KK = TEACHER ? 'elmu-tb-tkey' : INAPP ? 'elmu-app-akey' : 'elmu-tb-key', VK = TEACHER ? 'elmu-tb-tv' : 'elmu-tb-v';
  document.documentElement.classList.toggle('inapp', INAPP);
  let RO = TEACHER, HASVIEW = null;
  const setRole = r => { RO = TEACHER || r.role === 'view'; if ('view' in r) HASVIEW = r.view; document.documentElement.classList.toggle('ro', RO); };
  document.documentElement.classList.toggle('ro', RO);
  const okTxt = t => RO ? `보기 전용 · ${t}` : `자동 저장 · ${t}`;
  let KEY = store.get(KK), ME = store.get('elmu-name');
  const S = { cfg: defCfg(), lessons: [], rev: 0, at: '' };
  const V = Object.assign({ camp: 1, wk: 1, view: 'mx', day: 0, who: { st: '', tc: '', rm: '' } }, (() => { try { return JSON.parse(store.get(VK) || '{}'); } catch (e) { return {}; } })());
  // 캠프 기간이면 오늘이 든 캠프·주로 열어요 (1월 캠프가 끝나면 2월 캠프 1주로)
  function todayCW() {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    for (const c of [1, 2]) {
      const [y, mo, da] = CAMPS[c].start;
      if (t < new Date(y, mo, da) && c === 2 && t > new Date(...CAMPS[1].start.slice(0, 2), CAMPS[1].start[2] + CAMPS[1].weeks * 7 - 1)) return [2, 1];
      for (let w = 0; w < CAMPS[c].weeks; w++) if (t >= new Date(y, mo, da + w * 7) && t <= new Date(y, mo, da + w * 7 + 6)) return [c, w + 1];
    }
    return null;
  }
  { const cw = todayCW(); if (cw) { V.camp = cw[0]; V.wk = cw[1]; } }
  const clampWk = () => { V.wk = Math.min(Math.max(1, +V.wk || 1), CAMPS[V.camp].weeks); };
  clampWk();
  if (TEACHER && !store.get(VK)) V.view = 'all';
  if (!store.get('elmu-tb-all')) { V.view = 'all'; store.set('elmu-tb-all', '1'); } // 새 전체 시간표를 처음 한 번 먼저 보여 줘요
  const saveV = () => store.set(VK, JSON.stringify(V));

  // ---------- 시간 ----------
  const pad = n => String(n).padStart(2, '0');
  const fmt = m => `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`;
  const fmtK = m => (m < 720 ? '오전 ' : '오후 ') + fmt(m);
  const hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const parseT = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : NaN; };
  const axLabel = h => h < 12 ? (h === 9 ? '오전 9시' : h + '시') : h === 12 ? '오후 12시' : (h - 12) + '시';
  const SL = () => (S.cfg.slots || DEF_SLOTS).filter(x => x[0] < x[1]).slice().sort((a, b) => a[0] - b[0]);
  const slotTxt = (x, i) => `${i + 1}타임 ${fmt(x[0])}–${fmt(x[1])}`;
  const parseSlot = line => { const ts = (line.match(/\d{1,2}(?::\d{2})?/g) || []).map(t => { let [h, m] = t.split(':').map(Number); m = m || 0; if (h >= 1 && h <= 8) h += 12; return h * 60 + m; }); if (!ts.length) return null; return [ts[0], ts[1] > ts[0] ? ts[1] : ts[0] + 60]; };
  const floorOf = r => (S.cfg.floor || {})[r] || '';
  const isGrand = r => (S.cfg.grand || []).includes(r);
  const roomL = r => !r ? '' : /^\d{3}/.test(r) || !floorOf(r) ? r : `${floorOf(r)} ${r}`;
  const byFloor = list => { const g = new Map(); list.forEach(r => { const f = floorOf(r) || '그 밖'; if (!g.has(f)) g.set(f, []); g.get(f).push(r); }); return [...g.entries()].sort((a, b) => (a[0] === '그 밖') - (b[0] === '그 밖') || a[0].localeCompare(b[0], 'ko', { numeric: true })); };
  const durTxt = m => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : m + '분';
  function campDates(c, d) {
    const [y, mo, da] = CAMPS[c].start, out = [];
    for (let w = 0; w < CAMPS[c].weeks; w++) out.push(new Date(y, mo, da + w * 7 + d));
    return out;
  }
  const datesTxt = (c, d) => { const x = campDates(c, d)[Math.min(+V.wk, CAMPS[c].weeks) - 1]; return `${x.getMonth() + 1}/${x.getDate()}`; };
  const wkRange = (c, k) => { const a = campDates(c, 0)[k - 1], b = campDates(c, 4)[k - 1]; return `${a.getMonth() + 1}/${a.getDate()}–${b.getMonth() === a.getMonth() ? '' : b.getMonth() + 1 + '/'}${b.getDate()}`; };
  const wkLabel = (c, k) => `${k}주 (${wkRange(c, k)})`;

  // ---------- 과목·수업 ----------
  const subj = n => S.cfg.subjects.find(x => x.n === n) || { n, c: /청음/.test(n) ? 'blue' : /피아노/.test(n) ? 'pink' : 'gray' };
  const col = n => HEX[subj(n).c] || HEX.gray;
  const short = n => n === '그룹 청음' ? '청음' : n === '피아노 연습' ? '피아노' : n;
  const title = l => (l.sub || '수업') + (l.lv ? ' ' + l.lv : '');
  const lvS = v => v === TG[0] ? '고3·N수' : v;
  const titleSt = l => TG.includes(l.lv) ? (l.sub || '수업') : title(l);
  const inWk = (l, k) => l.w ? +l.w === +k : !(l.x || []).includes(+k);
  const inCamp = l => +l.c === +V.camp && inWk(l, V.wk);
  const ofCamp = l => +l.c === +V.camp;
  const addX = (l, k) => ({ ...l, x: [...new Set([...(l.x || []), +k])].sort() });
  const byId = id => S.lessons.find(l => l.id === id);
  const stuOf = n => S.cfg.students.find(x => x.n === n);
  const lvIdx = v => { const i = LV.indexOf(v); return i < 0 ? 9 : i; };
  const sortedStudents = () => S.cfg.students.slice().sort((a, b) => (TG.indexOf(a.t) < 0 ? 9 : TG.indexOf(a.t)) - (TG.indexOf(b.t) < 0 ? 9 : TG.indexOf(b.t)) || lvIdx(a.lv) - lvIdx(b.lv) || a.n.localeCompare(b.n, 'ko'));
  // 날짜별 피아노 선생님 (sup.js): 선생님별 화면에서는 피아노 담당 날도 같이 보여요
  const SUP = window.ElmuSup, VL = kind => kind === 'tc' && SUP ? S.lessons.concat(SUP.lessons(S.lessons, S.cfg)) : S.lessons;
  const supOf = (c, w, d) => SUP && d < 5 ? SUP.on(S.cfg, +c, +w, +d) : '';
  const people = kind => {
    if (kind === 'st') return sortedStudents().map(x => x.n);
    const set = new Set(kind === 'tc' ? S.cfg.teachers : S.cfg.rooms);
    VL(kind).forEach(l => { const v = kind === 'tc' ? l.tc : l.rm; if (v) set.add(v); });
    return [...set];
  };
  const match = (l, kind, name) => kind === 'st' ? (l.st || []).includes(name) : kind === 'tc' ? l.tc === name : l.rm === name;

  // ---------- 겹침 ----------
  let CL = { list: [], bad: new Set(), badSt: new Set() };
  function computeClashes() {
    if (RO) { CL = { list: [], bad: new Set(), badSt: new Set() }; return; }
    const list = [], bad = new Set(), badSt = new Set();
    for (let d = 0; d < DAYS.length; d++) {
      const L = S.lessons.filter(l => inCamp(l) && +l.d === d).sort((a, b) => a.s - b.s);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].s < L[i].e; j++) {
        const a = L[i], b = L[j];
        const both = (a.st || []).filter(n => (b.st || []).includes(n));
        const ks = [];
        if (both.length) { ks.push({ t: '학생', w: both }); both.forEach(n => badSt.add(d + '|' + n)); }
        if (a.tc && a.tc === b.tc) ks.push({ t: '선생님', w: [a.tc] });
        if (a.rm && a.rm === b.rm) ks.push({ t: '강의실', w: [a.rm] });
        ks.forEach(k => list.push({ d, a, b, ...k }));
        if (ks.length) { bad.add(a.id); bad.add(b.id); }
      }
    }
    CL = { list, bad, badSt };
  }

  // 겹치는 수업을 나란히 놓을 자리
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
      const cb = 'tb' + Math.random().toString(36).slice(2), s = document.createElement('script');
      const t = setTimeout(() => { cleanup(); no(new Error('timeout')); }, ms);
      const cleanup = () => { clearTimeout(t); s.remove(); delete window[cb]; };
      window[cb] = d => { cleanup(); ok(d); };
      s.onerror = () => { cleanup(); no(new Error('network')); };
      s.src = URL0 + '?' + new URLSearchParams({ ...q, callback: cb, t: Date.now() });
      document.head.appendChild(s);
    });
  }
  const post = p => fetch(URL0, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(p) });

  let pend = { up: new Map(), del: new Set(), cfg: false }, flushT = 0, saving = false;
  const pendEmpty = () => !pend.up.size && !pend.del.size && !pend.cfg;
  function setState(k, t) { const el = $('#state'); el.className = 'state' + (k ? ' ' + k : ''); el.querySelector('span').textContent = t; }
  function queue(ch) {
    if (RO) return;
    (ch.up || []).forEach(l => { pend.up.set(l.id, l); pend.del.delete(l.id); });
    (ch.del || []).forEach(id => { pend.up.delete(id); pend.del.add(id); });
    if (ch.cfg) pend.cfg = true;
    clearTimeout(flushT); flushT = setTimeout(flush, 700);
    setState('busy', '저장 중…');
  }
  function reapplyPend() {
    pend.up.forEach(l => { const i = S.lessons.findIndex(x => x.id === l.id); if (i >= 0) S.lessons[i] = l; else S.lessons.push(l); });
    if (pend.del.size) S.lessons = S.lessons.filter(l => !pend.del.has(l.id));
  }
  function adopt(r, keepCfg) {
    setRole(r);
    S.rev = r.rev; S.at = r.at || '';
    S.lessons = (r.lessons || []).filter(l => l && l.id);
    if (!keepCfg && r.cfg) {
      S.cfg = Object.assign(defCfg(), r.cfg);
      if (r.cfg.roomsV !== ROOMS_V) migrateRooms(r.cfg);
    }
    if (!S.cfg.subjects || !S.cfg.subjects.length) S.cfg.subjects = defCfg().subjects;
    if (!Array.isArray(S.cfg.slots)) S.cfg.slots = DEF_SLOTS.map(x => x.slice());
    if (!Array.isArray(S.cfg.rooms)) S.cfg.rooms = [];
    if (!S.cfg.floor || typeof S.cfg.floor !== 'object') S.cfg.floor = {};
    if (!Array.isArray(S.cfg.grand)) S.cfg.grand = [];
    reapplyPend();
  }
  // 방 이름(3층 A~G방, 5층 501~518호)을 한 번 넣어요. 예전 예시 방은 새 방으로 바꾸고, 안 쓰는 1층 방은 빼요.
  function migrateRooms(old) {
    const oldRooms = Array.isArray(old.rooms) ? old.rooms : [];
    const fix = [];
    S.lessons.forEach((l, i) => { if (l.ex && OLD_EX[l.rm]) { S.lessons[i] = { ...l, rm: OLD_EX[l.rm] }; fix.push(S.lessons[i]); } });
    const used = r => S.lessons.some(l => l.rm === r);
    const keep = oldRooms.filter(r => (!OLD_EX[r] && !GONE_ROOMS.includes(r)) || used(r));
    S.cfg.rooms = [...defRooms(), ...keep.filter(r => !defRooms().includes(r))];
    const fl = { ...defFloor(), ...(old.floor || {}) };
    S.cfg.floor = Object.fromEntries(Object.entries(fl).filter(([r]) => S.cfg.rooms.includes(r)));
    S.cfg.grand = [...new Set([...DEF_GRAND, ...(old.grand || [])])].filter(r => S.cfg.rooms.includes(r));
    S.cfg.roomsV = ROOMS_V;
    if (KEY) setTimeout(() => queue({ cfg: true, up: fix }), 0);
  }
  async function flush() {
    if (saving) { clearTimeout(flushT); flushT = setTimeout(flush, 800); return; }
    if (pendEmpty()) return;
    const ops = { up: [...pend.up.values()], del: [...pend.del] };
    if (pend.cfg) ops.cfg = S.cfg;
    pend = { up: new Map(), del: new Set(), cfg: false };
    saving = true; setState('busy', '저장 중…');
    let ok = false;
    try {
      for (let i = 0; i < ops.up.length || i === 0; i += 150) {
        await post({ action: 'tbSave', key: KEY, name: ME || '선생님', ops: JSON.stringify({ up: ops.up.slice(i, i + 150), del: i === 0 ? ops.del : [], cfg: i === 0 ? ops.cfg : undefined }) });
      }
      for (let t = 0; t < 7 && !ok; t++) {
        await sleep(t ? 1600 : 900);
        const r = await jp({ action: 'tbRead', key: KEY });
        if (!r.ok) { if (r.need) { saving = false; return showLock(r.need); } continue; }
        const ids = new Map(r.lessons.map(l => [l.id, l]));
        const good = ops.up.every(l => ids.has(l.id) && ids.get(l.id).s === l.s && ids.get(l.id).d === l.d) && ops.del.every(id => !ids.has(id));
        if (good) { ok = true; adopt(r, !!pend.cfg); }
      }
    } catch (e) { ok = false; }
    saving = false;
    if (ok) { setState('', `자동 저장 · ${S.at || '방금'}`); render(); }
    else {
      ops.up.forEach(l => { if (!pend.up.has(l.id) && !pend.del.has(l.id)) pend.up.set(l.id, l); });
      ops.del.forEach(id => { if (!pend.up.has(id)) pend.del.add(id); });
      if (ops.cfg) pend.cfg = true;
      setState('err', '저장이 확인되지 않았어요 · 눌러서 다시');
    }
    if (!pendEmpty() && ok) { clearTimeout(flushT); flushT = setTimeout(flush, 300); }
  }
  const BUILD = '20261231f';
  let buildAt = 0;
  async function checkBuild() {
    if (Date.now() - buildAt < 60000) return;
    buildAt = Date.now();
    try {
      const v = await (await fetch('version.json?nc=' + Date.now(), { cache: 'no-store' })).json();
      if (!v.board || v.board === BUILD || !pendEmpty() || saving || $$('dialog').some(d => d.open)) return;
      const k = 'tb-reload-' + v.board;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, '1');
      const q = new URLSearchParams(location.search); q.set('v', v.board);
      location.replace(location.pathname + '?' + q + location.hash);
    } catch (e) {}
  }
  async function poll(force) {
    checkBuild();
    if (!KEY || saving || !pendEmpty() || document.hidden) return;
    if (!force && $$('dialog').some(d => d.open)) return;
    try {
      const r = await jp({ action: 'tbRead', key: KEY, rev: S.rev });
      if (!r.ok) { if (r.need) showLock(r.need); return; }
      if (r.same) { setState('', okTxt('자동 새로 고침')); return; }
      if (saving || !pendEmpty()) return;
      adopt(r); render(); setState('', okTxt(S.at + ' 불러옴'));
    } catch (e) { setState('err', '연결이 끊겼어요 · 잠시 후 다시'); }
  }

  // ---------- 고치기·되돌리기 ----------
  const UNDO = [];
  function apply(ch, msg, noUndo) {
    if (RO) return;
    const inv = { up: [], del: [] }, del = new Set(ch.del || []);
    (ch.up || []).forEach(l => { const o = byId(l.id); if (o) inv.up.push(clone(o)); else inv.del.push(l.id); });
    del.forEach(id => { const o = byId(id); if (o) inv.up.push(clone(o)); });
    (ch.up || []).forEach(l => { const i = S.lessons.findIndex(x => x.id === l.id); if (i >= 0) S.lessons[i] = l; else S.lessons.push(l); });
    if (del.size) S.lessons = S.lessons.filter(l => !del.has(l.id));
    queue(ch); render();
    if (!noUndo) { UNDO.push(inv); if (UNDO.length > 30) UNDO.shift(); }
    if (msg) toast(msg, !noUndo);
  }
  let toastT = 0;
  function toast(t, undo) {
    $('#toast-t').textContent = t; $('#toast-u').hidden = !undo; $('#toast').hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').hidden = true; }, undo ? 7000 : 3500);
  }
  $('#toast-u').addEventListener('click', () => { const inv = UNDO.pop(); if (inv) apply(inv, '되돌렸어요', true); });

  // ---------- 그리기 ----------
  let HH = 56;
  function render() {
    if ($('#app').hidden) return;
    computeClashes();
    HH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 56;
    const c = CAMPS[V.camp];
    $('#c-title').innerHTML = `${c.name}<span>${c.range} · ${c.weeks}주</span>`;
    $('#c-prev').disabled = V.camp === 1; $('#c-next').disabled = V.camp === 2;
    clampWk();
    const now = todayCW();
    $('#wk-seg').innerHTML = Array.from({ length: c.weeks }, (_, i) => { const k = i + 1; return `<button type="button" data-w="${k}" aria-pressed="${k === +V.wk}"><b>${k}주</b><small>${wkRange(V.camp, k)}</small>${now && now[0] === +V.camp && now[1] === k ? '<i>이번 주</i>' : ''}</button>`; }).join('');
    $$('#v-seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === V.view));
    if (RO && ['mx', 'rt'].includes(V.view)) V.view = 'all';
    const full = fullOf(); if (full) V.camp = full; $('#f-seg').hidden = V.view !== 'st' || !window.ElmuWhole; $$('#f-seg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === full)); $('#wk-seg').parentNode.hidden = !!full;
    const al = V.view === 'all', rt = V.view === 'rt', mx = V.view === 'mx' || rt || al;
    $('#d-seg').hidden = !mx; $('#who').hidden = mx; $('#b-jpg').hidden = mx && !rt && !al; $('#b-text').hidden = rt || al;
    $('#d-seg').innerHTML = DAYS.map((d, i) => `<button type="button" data-d="${i}" aria-pressed="${i === V.day}">${d}</button>`).join('');
    if (!mx) {
      const list = people(V.view);
      if (!list.includes(V.who[V.view])) V.who[V.view] = list[0] || '';
      $('#w-sel').innerHTML = list.length ? list.map(n => { const s = V.view === 'st' && stuOf(n); return `<option value="${esc(n)}"${n === V.who[V.view] ? ' selected' : ''}>${esc(n)}${s && s.lv ? ' · ' + esc(s.lv) : ''}</option>`; }).join('') : `<option value="">${V.view === 'st' ? '학생을 먼저 넣어 주세요' : V.view === 'tc' ? '선생님이 아직 없어요' : '강의실이 아직 없어요'}</option>`;
    }
    renderSum();
    if (al) renderAll(); else if (rt) renderRt(); else if (mx) renderMx(); else if (full && V.who.st) $('#main').innerHTML = ElmuWhole.html(wholeOf(full)); else renderWeek(V.view, V.who[V.view]);
    saveV();
  }
  // 학생별: 한 주 · 1월 전체 · 2월 전체 (whole.js, 앱과 같이 써요)
  const fullOf = () => V.view === 'st' && window.ElmuWhole && CAMPS[V.full] ? +V.full : 0, wholeOf = c => ({ lessons: S.lessons, name: V.who.st, camp: c, col, roomL });
  function clashBtn() {
    if (RO) return '';
    const n = CL.list.length;
    return n ? `<button type="button" class="clash" id="cl-btn">겹침 ${n}곳 · 눌러서 보기</button>` : `<span class="clash ok" style="display:inline-flex;align-items:center">겹치는 곳 없음</span>`;
  }
  function renderSum() {
    const L = VL(V.view).filter(inCamp);
    let h = '';
    if (V.view === 'all') {
      const m = alData();
      h = `<span>수업 <b>${m.L.length}</b>개</span><span>학생 <b>${m.st}</b>명</span><span>쓰는 방 <b>${m.used}</b>곳</span><span>빈 방 <b>${m.free}</b>곳</span>`;
    } else if (V.view === 'rt') {
      const m = rtData();
      h = `<span><b>${DAYS[V.day]}요일</b> · ${datesTxt(V.camp, V.day)}</span><span>쓰는 방 <b>${m.used.length}</b>곳</span><span>빈 방 <b>${m.free.length}</b>곳</span>${m.noRm ? `<span>방을 안 정한 수업 <b>${m.noRm}</b>개</span>` : ''}`;
    } else if (V.view === 'mx') {
      const day = L.filter(l => +l.d === V.day), st = S.cfg.students;
      const none = st.filter(x => !day.some(l => (l.st || []).includes(x.n))).length;
      h = `<span><b>${DAYS[V.day]}요일</b> · ${datesTxt(V.camp, V.day)}</span><span>학생 <b>${st.length}</b>명</span><span>수업 <b>${day.length}</b>개</span>${st.length ? `<span>수업 없는 학생 <b>${none}</b>명</span>` : ''}`;
    } else {
      const name = V.who[V.view], mine = L.filter(l => match(l, V.view, name));
      const cnt = {}; mine.forEach(l => { cnt[l.sub] = (cnt[l.sub] || 0) + 1; });
      const min = mine.reduce((a, l) => a + (l.e - l.s), 0);
      const s = V.view === 'st' && stuOf(name);
      h = name ? `<span><b>${esc(name)}</b>${V.view === 'tc' ? ' 선생님' : ''}${s ? ` · ${esc(s.t || '구분 없음')}${s.lv ? ' · 청음 ' + esc(s.lv) : ''}` : ''}</span>${fullOf() ? '' : `${Object.entries(cnt).map(([k, n]) => `<span><i class="dot" style="background:${col(k)[0]}"></i>${esc(short(k))} <b>${n}</b></span>`).join('')}<span>한 주 <b>${mine.length}</b>건 · <b>${durTxt(min)}</b></span>`}` : '';
    }
    $('#sum').innerHTML = h + clashBtn();
  }

  // ---------- 방 시간표: 하루를 방(줄) × 시간(칸)으로 ----------
  function rtData() {
    const L = S.lessons.filter(l => inCamp(l) && +l.d === V.day), W = L.filter(l => l.rm);
    const cols = [...new Map(W.map(l => [l.s + '-' + l.e, [l.s, l.e]])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const rooms = people('rm'), used = rooms.filter(r => W.some(l => l.rm === r));
    return { W, cols, used, free: rooms.filter(r => !used.includes(r)), noRm: L.length - W.length };
  }
  const rtTxt = l => { const n = (l.st || []).length; return n === 1 && !/특강|화성/.test(l.sub) ? [l.st[0], short(l.sub) + (l.lv ? ' ' + l.lv : '')] : [title(l).replace('그룹 청음', '청음'), n ? n + '명' : '']; };
  function renderRt() {
    const { W, cols, used, free } = rtData();
    if (!used.length) { $('#main').innerHTML = '<p class="note" style="margin:16px max(3vw,14px)">이날은 방을 정한 수업이 없어요.</p>'; return; }
    const cell = (r, c) => W.filter(l => l.rm === r && l.s === c[0] && l.e === c[1]).map(l => { const [a, b] = rtTxt(l), k = col(l.sub); return `<button type="button" class="rt-c${CL.bad.has(l.id) ? ' bad' : ''}" data-rt="${esc(l.id)}" style="background:${k[1]};color:${k[2]};border-left-color:${k[0]}" title="${esc((l.st || []).join(', '))}"><b>${esc(a)}</b><small>${esc(b)}</small></button>`; }).join('');
    $('#main').innerHTML = `<div class="rt-w" style="margin:0 max(3vw,14px)"><table class="rt"><thead><tr><th>방</th>${cols.map(c => `<th>${fmt(c[0])}<small>–${fmt(c[1])}</small></th>`).join('')}</tr></thead><tbody>${byFloor(used).map(([f, rs]) => `<tr class="fl-r"><td colspan="${cols.length + 1}"><span>${esc(f)}</span></td></tr>` + rs.map(r => `<tr><th>${esc(r)}${isGrand(r) ? '<small>그랜드</small>' : ''}</th>${cols.map(c => `<td>${cell(r, c)}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div><p class="note" style="margin:12px max(3vw,14px)">하루 종일 빈 방: ${byFloor(free).map(([f, rs]) => `<b>${esc(f)}</b> ${rs.map(esc).join(' · ')}`).join(' &nbsp; ') || '없음'}</p>`;
  }
  function drawRooms() {
    const { W, cols, used } = rtData(), P = 60, rw = 170, cw = Math.max(190, Math.min(260, 1700 / cols.length)), rh = 78, fl = byFloor(used);
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = P * 2 + rw + cw * cols.length; cv.height = 330 + used.length * rh + fl.length * 50;
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, 14);
    g.font = `800 58px ${FONT}`; g.fillText('방 시간표', P, 105);
    g.fillStyle = '#666'; g.font = `500 30px ${FONT}`; g.fillText(`${CAMPS[V.camp].name} ${V.wk}주 · ${datesTxt(V.camp, V.day)} (${DAYS[V.day]}) · ELMU 작곡입시`, P, 155);
    let y = 235; g.fillStyle = '#111'; g.font = `700 26px ${FONT}`; cols.forEach((c, i) => g.fillText(`${fmt(c[0])}–${fmt(c[1])}`, P + rw + i * cw + 8, y - 16)); g.fillRect(P, y, cv.width - P * 2, 3);
    fl.forEach(([f, rs]) => {
      g.fillStyle = '#666'; g.font = `700 24px ${FONT}`; g.fillText(f, P, y + 36); y += 50;
      rs.forEach(r => {
        g.fillStyle = '#e6e6e3'; g.fillRect(P, y, cv.width - P * 2, 1);
        g.fillStyle = '#111'; g.font = `800 28px ${FONT}`; g.fillText(r, P, y + 48);
        cols.forEach((c, i) => W.filter(l => l.rm === r && l.s === c[0] && l.e === c[1]).slice(0, 1).forEach(l => {
          const k = col(l.sub), [a, b] = rtTxt(l), x = P + rw + i * cw + 3; g.fillStyle = k[1]; rr(g, x, y + 5, cw - 6, rh - 10, 10); g.fill();
          putText(g, [{ t: a.split(' '), j: ' ', f: 700, z: 25, c: k[2] }, { t: [b], j: '', f: 500, z: 20, c: k[2] }], x + 12, y + 8, cw - 26, rh - 14);
        }));
        y += rh;
      });
    });
    return cv;
  }

  // ---------- 전체 시간표: 하루를 시간(줄) × 방(칸)으로 한 장에 ----------
  function alData() {
    const L = S.lessons.filter(l => inCamp(l) && +l.d === V.day), floors = byFloor(people('rm')).map(([f, rs]) => [f, rs.map(r => mkRoom(r, L.filter(l => l.rm === r)))]);
    const no = L.filter(l => !l.rm); if (no.length) floors.push(['방 미정', [mkRoom('방 미정', no)]]);
    const t1 = Math.min(T1, Math.max(1020, Math.ceil(Math.max(0, ...L.map(l => l.e)) / 60) * 60));
    return { L, floors, t0: T0, t1, st: new Set(L.flatMap(l => l.st || [])).size, used: floors.flatMap(x => x[1]).filter(r => r.L.length).length, free: floors.flatMap(x => x[1]).filter(r => !r.L.length).length };
  }
  function mkRoom(r, L) {
    const n = Math.max(0, ...L.map(l => (l.st || []).length));
    return { r, L, k: !L.length ? 'e' : n > 2 ? 'w' : n === 2 ? 'm' : 's', tc: [...new Set(L.map(l => l.tc).filter(Boolean))] };
  }
  const AL_W = { w: [212, 3], m: [96, 1.3], s: [60, 1], e: [25, .3] };
  const alDate = () => { const x = campDates(V.camp, V.day)[+V.wk - 1]; return `${x.getFullYear()}년 ${x.getMonth() + 1}월 ${x.getDate()}일 (${DAYS[V.day]})`; };
  const alSub = l => [l.tc, l.ot ? (l.lv || short(l.sub)) : short(l.sub) + (l.lv ? ' ' + l.lv : '')].filter(Boolean).join('/');
  function renderAll() {
    const D = alData(), PH = 94, H = (D.t1 - D.t0) / 60 * PH, y = m => (m - D.t0) / 60 * PH;
    const need = D.floors.reduce((a, [, rs]) => a + 46 + rs.reduce((b, r) => b + AL_W[r.k][0], 0), 0), box = window.innerWidth - Math.max(28, window.innerWidth * .06);
    const hide = V.hideFree == null ? need > box : !!V.hideFree;
    const fl = D.floors.map(([f, rs]) => [f, hide ? rs.filter(r => r.L.length) : rs]).filter(x => x[1].length);
    const cols = [], hd = [], bd = [], top = [];
    const ax = () => { let h = ''; for (let m = D.t0; m < D.t1; m += 30) h += `<span class="${m % 60 ? 'hf' : ''}" style="top:${y(m)}px">${fmt(m)}</span>`; return h; };
    const axis = ax();
    fl.forEach(([f, rs], i) => {
      cols.push('46px', ...rs.map(r => `minmax(${AL_W[r.k][0]}px,${AL_W[r.k][1]}fr)`));
      top.push(`<div class="al-f" style="grid-column:span ${rs.length + 1}"><b>${esc(f)}</b></div>`);
      hd.push(`<div class="al-h t${i ? '' : ' st'}">시간</div>`, ...rs.map(r => `<div class="al-h ${r.k}" title="${esc(r.r)}"><b>${esc(r.r.replace(/[호방]$/, ''))}</b>${r.tc.map(t => `<span>${esc(t)}</span>`).join('')}</div>`));
      bd.push(`<div class="al-t${i ? '' : ' st'}" style="height:${H}px">${axis}</div>`, ...rs.map(r => {
        const ln = lanes(r.L);
        return `<div class="al-c ${r.k}" data-alr="${esc(r.r === '방 미정' ? '' : r.r)}" style="height:${H}px;--ph:${PH}px">${r.L.map(l => {
          const { k, n } = ln.get(l.id), [a, b, t] = col(l.sub), one = (l.st || []).length <= 2, ht = y(l.e) - y(l.s) - 3;
          const nm = (l.st || []).join(', '), tip = `${title(l)} · ${fmt(l.s)}–${fmt(l.e)}${l.tc ? ' · ' + l.tc : ''}${nm ? ' · ' + nm : ''}`;
          const body = one ? `<b>${esc(nm || title(l))}</b><small>${esc(alSub(l)).replace('/', '/<wbr>')}</small><em>${fmt(l.s)}<u>–${fmt(l.e)}</u></em>`
            : `<span class="hd"><b>${esc(title(l).replace('그룹 청음', '청음').replace(/^특강 /, '특강 · '))}</b><i>${l.st.length}명</i><em>${fmt(l.s)}–${fmt(l.e)}</em></span><span class="nm">${l.tc ? `<strong>${esc(l.tc)} 선생님</strong> ` : ''}${l.st.map(x => `<span>${esc(x)}</span>`).join(' ')}</span>`;
          return `<button type="button" class="al-b${one ? '' : ' g'}${!one && ht < 80 && l.st.length > 6 ? ' tt' : ''}${CL.bad.has(l.id) ? ' bad' : ''}${ht < 50 ? ' sm' : ''}" data-rt="${esc(l.id)}" title="${esc(tip)}" style="top:${y(l.s) + 1.5}px;height:${ht}px;left:calc(${k} * 100% / ${n} + 2px);width:calc(100% / ${n} - 4px);--a:${a};--f:${b};--t:${t}">${body}</button>`;
        }).join('')}</div>`;
      }));
    });
    const subs = [...new Set(D.L.map(l => l.sub))];
    $('#main').innerHTML = `<div class="al"><div class="al-top"><div class="al-lg">${subs.map(s => `<span><i style="border-color:${col(s)[0]}"></i>${esc(short(s))}${s === '피아노 연습' && supOf(V.camp, V.wk, V.day) ? ` · <b>${esc(supOf(V.camp, V.wk, V.day))} 선생님</b>` : ''}</span>`).join('')}</div>
<div class="al-day"><button type="button" class="arrow" data-ald="-1" aria-label="전날">‹</button><h2>${alDate()}</h2><button type="button" class="arrow" data-ald="1" aria-label="다음 날">›</button></div>
<button type="button" class="al-fr" data-alfree="${hide ? 0 : 1}">${hide ? '빈 방도 보기' : '빈 방 숨기기'}</button></div>
${D.L.length ? `<div class="al-sc"><div class="al-g" style="grid-template-columns:${cols.join(' ')}">${top.join('')}${hd.join('')}${bd.join('')}</div></div><p class="mx-tip">${RO ? '수업을 누르면 시간과 학생을 크게 볼 수 있어요.' : '수업을 누르면 고칠 수 있고, 빈 칸을 누르면 그 방 그 시간에 수업을 넣어요.'}</p>` : '<p class="note" style="text-align:center;padding:40px 0">이날은 수업이 없어요.</p>'}</div>`;
  }
  function alStep(k) {
    const sat = (c, w) => S.lessons.some(l => +l.c === c && +l.d === 5 && inWk(l, w)), all = [];
    for (const c of [1, 2]) for (let w = 1; w <= CAMPS[c].weeks; w++) for (let d = 0; d < (sat(c, w) ? 6 : 5); d++) all.push([c, w, d]);
    const i = all.findIndex(x => x[0] === +V.camp && x[1] === +V.wk && x[2] === V.day), n = all[Math.max(0, Math.min(all.length - 1, (i < 0 ? 0 : i) + k))];
    [V.camp, V.wk, V.day] = n; render();
  }
  $('#main').addEventListener('click', e => {
    const s = e.target.closest('[data-ald]'); if (s) { alStep(+s.dataset.ald); return; }
    const f = e.target.closest('[data-alfree]'); if (f) { V.hideFree = f.dataset.alfree === '1'; render(); return; }
    if (e.target.closest('[data-rt]')) return;
    const c = e.target.closest('.al-c'); if (!c) return;
    const r = c.getBoundingClientRect(), m = T0 + Math.floor((e.clientY - r.top) / parseFloat(c.style.getPropertyValue('--ph')) * 2) * 30;
    openEd(null, { d: [V.day], s: Math.min(m, T1 - 60), rm: c.dataset.alr });
  });
  function drawAll() {
    const D = alData(), CW = { w: 470, m: 150, s: 132, e: 58 }, TW = 78, PH = 150, P = 40, y0 = 270;
    const wd = D.floors.reduce((a, [, rs]) => a + TW + rs.reduce((b, r) => b + CW[r.k], 0), 0), H = (D.t1 - D.t0) / 60 * PH, y = m => y0 + (m - D.t0) / 60 * PH;
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = wd + P * 2; cv.height = y0 + H + 70;
    const tx = (t, x, yy, f, c, al = 'left') => { g.font = f + ' ' + FONT; g.fillStyle = c; g.textAlign = al; g.fillText(t, x, yy); g.textAlign = 'left'; };
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    tx(alDate(), cv.width / 2, 78, '800 48px', '#16324A', 'center'); tx(`ELMU 작곡입시 · ${CAMPS[V.camp].name} ${V.wk}주 전체 시간표${supOf(V.camp, V.wk, V.day) ? ' · 피아노 선생님 ' + supOf(V.camp, V.wk, V.day) : ''}`, cv.width / 2, 118, '500 24px', '#5C7386', 'center');
    let x = P;
    D.floors.forEach(([f, rs]) => {
      const w = TW + rs.reduce((b, r) => b + CW[r.k], 0);
      tx(f, x + 4, 160, '800 24px', '#1E5B8C');
      const axis = xx => { g.fillStyle = '#48667E'; g.fillRect(xx, 172, TW - 3, y0 - 175); tx('시간', xx + TW / 2 - 1, 228, '700 22px', '#fff', 'center'); for (let m = D.t0; m < D.t1; m += 30) { g.fillStyle = m % 60 ? '#EDF4FA' : '#fff'; g.fillRect(xx, y(m), w, PH / 2); g.fillStyle = m % 60 ? '#DCE8F1' : '#B9CCDB'; g.fillRect(xx, y(m), w, m % 60 ? 1 : 2); tx(fmt(m), xx + TW / 2 - 1, y(m) + 44, m % 60 ? '500 19px' : '800 21px', m % 60 ? '#6A8092' : '#16324A', 'center'); } };
      axis(x); let cx = x + TW;
      rs.forEach(r => {
        const cw = CW[r.k]; g.fillStyle = r.k === 'e' ? '#C6D6E2' : '#1E5B8C'; g.fillRect(cx, 172, cw - 3, y0 - 175);
        const lines = [r.r.replace(/[호방]$/, ''), ...(r.k === 'w' ? (r.tc.length ? [r.tc.join(' · ')] : []) : r.tc)].slice(0, 3);
        lines.forEach((t, i) => tx(fit((g.font = `${i ? 600 : 800} ${i ? 20 : 24}px ${FONT}`, g), t, cw - 8), cx + cw / 2 - 1, 228 - (lines.length - 1) * 13 + i * 27, i ? '600 20px' : r.k === 'e' ? '600 19px' : '800 24px', r.k === 'e' ? '#506779' : '#fff', 'center'));
        g.fillStyle = '#A9C0D1'; g.fillRect(cx - 3, y0, 3, H);
        const ln = lanes(r.L);
        r.L.forEach(l => {
          const { k, n } = ln.get(l.id), [a, b, t] = col(l.sub), one = (l.st || []).length <= 2, bw = (cw - 3) / n - 8, bx = cx + 4 + k * (cw - 3) / n, by = y(l.s) + 3, bh = y(l.e) - y(l.s) - 6;
          g.fillStyle = one ? '#fff' : b; rr(g, bx, by, bw, bh, 8); g.fill(); g.strokeStyle = CL.bad.has(l.id) ? '#e4002b' : a; g.lineWidth = CL.bad.has(l.id) ? 6 : 4; g.stroke();
          g.save(); rr(g, bx, by, bw, bh, 8); g.clip();
          const tm = `${fmt(l.s)}–${fmt(l.e)}`;
          if (one) {
            putText(g, [{ t: (l.st || []).length ? l.st : title(l).split(' '), j: ' ', f: 800, z: 25, c: '#111' }, { t: alSub(l).split('/'), j: '/', f: 600, z: 19, c: t }, { t: [tm], j: '', f: 500, z: 17, c: '#5C6B78' }], bx + 11, by + 8, bw - 18, bh - 12);
          } else {
            const tt = title(l).replace('그룹 청음', '청음').replace(/^특강 /, '특강 · '); tx(tt, bx + 12, by + 33, '800 25px', '#111'); const w1 = g.measureText(tt).width;
            tx(`${l.st.length}명`, bx + 20 + w1, by + 33, '700 20px', t); tx(tm, bx + bw - 12, by + (w1 > bw - 210 ? 60 : 33), '600 18px', '#5C6B78', 'right');
            let nx = bx + 12, ny = by + (w1 > bw - 210 ? 89 : 62); const put = (s, f, c) => { g.font = `${f} ${FONT}`; const w = g.measureText(s).width; if (nx + w > bx + bw - 10) { nx = bx + 12; ny += 27; } if (ny < by + bh) tx(s, nx, ny, f, c); nx += w + 12; };
            if (l.tc) put(`${l.tc} 선생님`, '800 20px', t); l.st.forEach(s => put(s, '500 20px', '#222'));
          }
          g.restore();
        });
        cx += cw;
      });
      x += w;
    });
    g.strokeStyle = '#A9C0D1'; g.lineWidth = 3; g.strokeRect(P, y0, wd, H);
    tx('※ 강의실은 바뀔 수 있어요. 수업 전에 꼭 확인해 주세요.', P, y0 + H + 42, '600 21px', '#e4002b');
    return cv;
  }

  function renderWeek(kind, name) {
    const items = VL(kind).filter(l => inCamp(l) && name && match(l, kind, name));
    const hours = []; for (let h = 9; h <= 22; h++) hours.push(h);
    const H = (SPAN / 60) * HH;
    const N = dayN(items);
    let cols = '';
    for (let d = 0; d < N; d++) {
      const L = items.filter(l => +l.d === d), ln = lanes(L);
      cols += `<div class="col" data-d="${d}" style="height:${H}px">${L.map(l => {
        const { k, n } = ln.get(l.id), [a, f, t] = col(l.sub), bad = CL.bad.has(l.id);
        const one = (l.st || []).length === 1;
        const top = (Math.max(l.s, T0) - T0) / 60 * HH, ht = Math.max(18, (Math.min(l.e, T1) - Math.max(l.s, T0)) / 60 * HH - 2);
        let tt, sub;
        if (kind === 'st') { tt = titleSt(l); sub = [roomL(l.rm), l.tc].filter(Boolean).join(' · '); }
        else { tt = one ? l.st[0] : title(l); sub = [kind === 'tc' ? roomL(l.rm) : l.tc, one ? (l.ot ? (l.lv || short(l.sub)) : short(l.sub)) : (l.st || []).length ? `학생 ${l.st.length}명` : ''].filter(Boolean).join(' · '); }
        return `<div class="blk${bad ? ' bad' : ''}${l.ot ? ' ot' : ''}${l.e - l.s >= 90 ? ' lg' : ''}" data-id="${esc(l.id)}" style="top:${top + 1}px;height:${ht}px;left:calc(${k} * 100% / ${n} + 2px);width:calc(100% / ${n} - 4px);--a:${a};--f:${f};--t:${t}" title="${esc(title(l) + ' · ' + fmtK(l.s) + '–' + fmt(l.e) + (l.st && l.st.length > 1 ? ' · ' + l.st.join(', ') : ''))}">${bad ? '<i class="tag">겹침</i>' : ''}<b>${esc(tt)}</b>${sub ? `<span class="rm">${esc(sub)}</span>` : ''}<span class="tm">${fmt(l.s)}<span class="te">–${fmt(l.e)}</span></span></div>`;
      }).join('')}</div>`;
    }
    $('#main').innerHTML = `<div class="wk" style="--n:${N}"><div class="wk-h"><div></div>${DAYS.slice(0, N).map((d, i) => `<div>${d}<small>${datesTxt(V.camp, i)}</small></div>`).join('')}</div>
<div class="wk-b"><div class="ax" style="height:${H}px">${hours.map(h => `<span style="top:${(h - 9) * HH}px${h === 9 ? ';transform:none' : ''}">${axLabel(h)}</span>`).join('')}</div>${cols}</div>
${!name ? `<div class="empty-wk">${kind === 'st' ? '[학생·설정]에서 학생을 먼저 넣어 주세요.' : '수업을 넣으면 여기에 보여요.'}</div>` : ''}</div>`;
  }

  function renderMx() {
    const d = V.day, day = S.lessons.filter(l => inCamp(l) && +l.d === d);
    const hrs = []; for (let h = 9; h <= 22; h++) hrs.push(h);
    const sl = SL(), pc = m => ((m - T0) / SPAN * 100).toFixed(3) + '%';
    const band = sl.length ? 'repeating-linear-gradient(to right,var(--line) 0 1px,transparent 1px calc(100%/13)),linear-gradient(to right,' + sl.map(([a, b]) => `transparent ${pc(a)},#fdf2f6 ${pc(a)},#fdf2f6 ${pc(b)},transparent ${pc(b)}`).join(',') + ')' : '';
    const head = `<div class="mx-row hd"><div class="mx-n"></div><div class="mx-t">${sl.map(([a, b], i) => `<em style="left:calc(${pc(a)} + 1px);width:calc(${pc(b)} - ${pc(a)} - 2px)" title="피아노 ${slotTxt([a, b], i)}">피아노 ${i + 1}</em>`).join('')}${hrs.map(h => `<span style="left:${(h - 9) / 13 * 100}%">${h === 22 ? '' : axLabel(h)}</span>`).join('')}</div></div>`;
    const row = (kind, name, lab, extra) => {
      const L = day.filter(l => match(l, kind, name)), ln = lanes(L);
      const min = L.reduce((a, l) => a + (l.e - l.s), 0), bad = kind === 'st' && CL.badSt.has(d + '|' + name);
      const bars = L.map(l => {
        const { k, n } = ln.get(l.id), [a, f, t] = col(l.sub), one = (l.st || []).length === 1;
        const left = (Math.max(l.s, T0) - T0) / SPAN * 100, w = (Math.min(l.e, T1) - Math.max(l.s, T0)) / SPAN * 100;
        const lbl = l.ot ? `<span class="lb"><b>${esc(kind === 'st' ? (l.lv || '다른 수업') : one ? l.st[0] : (l.lv || '다른 수업'))}</b> <i>${esc(kind === 'st' ? (l.tc || '') : one ? (l.lv || '') : '')}</i></span>` : '<span class="lb">' + (kind === 'st' ? `<b>${esc(short(l.sub))}</b>${l.lv && !TG.includes(l.lv) ? ' ' + esc(l.lv) : ''}${l.rm && l.e - l.s >= 90 ? ` <i>· ${esc(l.rm)}</i>` : ''}`
          : `<b>${esc(one ? l.st[0] : short(l.sub) + (l.lv ? ' ' + lvS(l.lv) : ''))}</b>${!one && (l.st || []).length ? ` <i>${l.st.length}명</i>` : one ? ` <i>${esc(short(l.sub))}</i>` : ''}`) + '</span>';
        const cls = n > 1 ? ` half${k + 1 > 2 ? 2 : k + 1}` : '';
        return `<div class="bar1${CL.bad.has(l.id) ? ' bad' : ''}${l.ot ? ' ot' : ''}${cls}" data-id="${esc(l.id)}" style="left:calc(${left}% + 1px);width:calc(${w}% - 2px);--a:${a};--f:${f};--t:${t}" title="${esc(title(l) + ' · ' + fmtK(l.s) + '–' + fmt(l.e) + (l.rm ? ' · ' + l.rm : '') + (l.tc ? ' · ' + l.tc : ''))}">${lbl}</div>`;
      }).join('');
      return `<div class="mx-row"><div class="mx-n${bad ? ' bad' : ''}"><b>${esc(name)}</b>${extra || ''}<small>${min ? durTxt(min) : ''}</small></div><div class="mx-t" data-k="${kind}" data-n="${esc(name)}"${band && (kind === 'st' || /피아노|연습/.test(name)) ? ` style="background-image:${band}"` : ''}>${bars}</div></div>`;
    };
    let h = '';
    const st = sortedStudents();
    if (!st.length) h += `<div class="mx-g">학생<small>[학생·설정]에서 학생을 넣으면 한 사람이 한 줄씩 보여요</small></div>`;
    const groups = [...TG, ''];
    groups.forEach(g => {
      const list = st.filter(x => g ? x.t === g : !TG.includes(x.t));
      if (!list.length) return;
      h += `<div class="mx-g">${g || '구분 없음'}<small>${list.length}명</small></div>` + list.map(x => row('st', x.n, x.n, x.lv ? `<span class="lvt">${esc(x.lv)}</span>` : '')).join('');
    });
    const tcs = people('tc').filter(n => day.some(l => l.tc === n));
    if (tcs.length) h += `<div class="mx-g">선생님<small>이날 수업이 있는 ${tcs.length}명</small></div>` + tcs.map(n => row('tc', n)).join('');
    const rms = people('rm');
    byFloor(rms).forEach(([f, list]) => { h += `<div class="mx-g">강의실 · ${esc(f)}<small>${list.length}곳 · 이날 쓰는 곳 ${list.filter(n => day.some(l => l.rm === n)).length}곳</small></div>` + list.map(n => row('rm', n, n, isGrand(n) ? '<span class="lvt">그랜드</span>' : '')).join(''); });
    $('#main').innerHTML = `<div class="mx"><div class="mx-sc"><div class="mx-in">${head}${h}</div></div><p class="mx-tip">빈 곳을 누르면 그 시간에 수업이 추가되고, 막대를 누르면 고칠 수 있어요. 컴퓨터에서는 막대를 옆으로 끌어 시간을 옮길 수 있어요.</p></div>`;
  }

  // ---------- 화면 조작 ----------
  $('#v-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; V.view = b.dataset.v; render(); });
  $('#d-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; V.day = +b.dataset.d; render(); });
  $('#w-sel').addEventListener('change', e => { V.who[V.view] = e.target.value; render(); });
  const step = k => { const l = people(V.view); if (!l.length) return; const i = l.indexOf(V.who[V.view]); V.who[V.view] = l[(i + k + l.length) % l.length]; render(); };
  $('#w-prev').addEventListener('click', () => step(-1)); $('#w-next').addEventListener('click', () => step(1));
  $('#c-prev').addEventListener('click', () => { V.camp = 1; if (V.full) V.full = 1; clampWk(); render(); }); $('#c-next').addEventListener('click', () => { V.camp = 2; if (V.full) V.full = 2; clampWk(); render(); });
  $('#f-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; V.full = +b.dataset.f; if (V.full) V.camp = V.full; clampWk(); render(); });
  $('#main').addEventListener('click', e => { const b = e.target.closest('.wh .wc'); if (!b) return; e.stopImmediatePropagation(); Object.assign(V, { camp: fullOf(), wk: +b.dataset.wk, day: +b.dataset.wd, full: 0 }); render(); });
  $('#wk-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; V.wk = +b.dataset.w; render(); });
  $('#state').addEventListener('click', () => { if ($('#state').classList.contains('err')) { clearTimeout(flushT); flush(); } });
  $('#b-add').addEventListener('click', () => openEd(null, { d: ['mx', 'rt', 'all'].includes(V.view) ? [V.day] : [] , ...(V.view !== 'mx' && V.who[V.view] ? { [V.view]: V.who[V.view] } : {}) }));

  // 겹침 목록
  document.addEventListener('click', e => {
    const pop = $('#cl-pop');
    if (e.target.id === 'cl-btn') {
      if (pop) { pop.remove(); return; }
      const r = e.target.getBoundingClientRect(), div = document.createElement('div');
      div.className = 'pop'; div.id = 'cl-pop';
      div.style.top = (r.bottom + window.scrollY + 6) + 'px'; div.style.left = Math.max(8, Math.min(r.left + window.scrollX, innerWidth - 440)) + 'px';
      div.innerHTML = CL.list.map((c, i) => `<button type="button" data-i="${i}">${DAYS[c.d]} ${fmtK(Math.max(c.a.s, c.b.s))} · <b>${c.t} ${esc(c.w.join(', '))}</b><br>${esc(title(c.a))} ${fmt(c.a.s)}–${fmt(c.a.e)} ↔ ${esc(title(c.b))} ${fmt(c.b.s)}–${fmt(c.b.e)}</button>`).join('');
      document.body.appendChild(div); return;
    }
    if (pop && !pop.contains(e.target)) pop.remove();
    const it = e.target.closest('#cl-pop button');
    if (it) {
      const c = CL.list[+it.dataset.i]; pop.remove();
      const kind = c.t === '학생' ? 'st' : c.t === '선생님' ? 'tc' : 'rm';
      V.view = kind; V.who[kind] = c.w[0]; render();
    }
  });

  // 누르기·끌기 (주간 판과 한눈에)
  let drag = null, justDragged = false;
  $('#main').addEventListener('pointerdown', e => {
    const el = e.target.closest('.blk,.bar1');
    if (RO || !el || e.pointerType !== 'mouse' || e.button !== 0) return;
    const l = byId(el.dataset.id); if (!l) return;
    const box = el.parentElement.getBoundingClientRect();
    drag = { el, l, x: e.clientX, y: e.clientY, moved: false, wk: el.classList.contains('blk'), box, dm: 0, dd: 0 };
    el.setPointerCapture(e.pointerId);
  });
  $('#main').addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true; drag.el.classList.add('drag');
    const len = drag.l.e - drag.l.s;
    if (drag.wk) {
      let dm = Math.round(dy / HH * 6) * 10;
      dm = Math.max(T0 - drag.l.s, Math.min(T1 - drag.l.e, dm));
      let dd = Math.round(dx / drag.box.width);
      dd = Math.max(-drag.l.d, Math.min($$('#main .col').length - 1 - drag.l.d, dd));
      drag.dm = dm; drag.dd = dd;
      drag.el.style.transform = `translate(${dd * drag.box.width}px, ${dm / 60 * HH}px)`;
      drag.el.querySelector('.tm').textContent = `${DAYS[+drag.l.d + dd]} ${fmt(drag.l.s + dm)}–${fmt(drag.l.s + dm + len)}`;
    } else {
      let dm = Math.round(dx / drag.box.width * SPAN / 10) * 10;
      dm = Math.max(T0 - drag.l.s, Math.min(T1 - drag.l.e, dm));
      drag.dm = dm;
      drag.el.style.transform = `translateX(${dm / SPAN * drag.box.width}px)`;
      drag.el.title = `${fmt(drag.l.s + dm)}–${fmt(drag.l.s + dm + len)}`;
      let tip = drag.el.querySelector('.tmx'); if (!tip) { tip = document.createElement('span'); tip.className = 'tmx'; drag.el.prepend(tip); }
      tip.textContent = fmt(drag.l.s + dm);
    }
  });
  const endDrag = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) return;
    justDragged = true; setTimeout(() => { justDragged = false; }, 50);
    if (!d.dm && !d.dd) { render(); return; }
    const n = { ...d.l, s: d.l.s + d.dm, e: d.l.e + d.dm, d: +d.l.d + d.dd };
    const many = (n.st || []).length > 1 ? ` (학생 ${n.st.length}명 함께)` : '';
    apply({ up: [n] }, `옮겼어요 · ${title(n)}${many} → ${DAYS[n.d]} ${fmtK(n.s)}–${fmt(n.e)}${n.w ? ` · ${n.w}주만` : ' · 매주 (이번 주만 바꾸려면 눌러서 고쳐요)'}`);
  };
  $('#main').addEventListener('pointerup', endDrag);
  $('#main').addEventListener('pointercancel', () => { drag = null; render(); });
  $('#main').addEventListener('click', e => {
    const rc = e.target.closest('[data-rt]'); if (rc) { const l = byId(rc.dataset.rt); if (l) openEd(l); return; }
    if (justDragged) return;
    const el = e.target.closest('.blk,.bar1');
    if (el) { const l = byId(el.dataset.id); if (l) openEd(l); return; }
    const colEl = e.target.closest('.col');
    if (colEl) {
      const r = colEl.getBoundingClientRect(), m = T0 + Math.floor((e.clientY - r.top) / HH * 2) * 30;
      openEd(null, { d: [+colEl.dataset.d], s: Math.min(m, T1 - 60), [V.view]: V.who[V.view] });
      return;
    }
    const tr = e.target.closest('.mx-t[data-k]');
    if (tr) {
      const r = tr.getBoundingClientRect(), m = T0 + Math.floor((e.clientX - r.left) / r.width * SPAN / 30) * 30;
      openEd(null, { d: [V.day], s: Math.min(m, T1 - 60), [tr.dataset.k]: tr.dataset.n });
    }
  });

  // ---------- 수업 추가·고치기 ----------
  let E = null;
  const LENS = [[50, '50분'], [60, '1시간'], [90, '1시간 30분'], [120, '2시간']];
  function openVi(l) {
    const [a, f, t] = col(l.sub), n = (l.st || []).length;
    $('#vi-h').textContent = title(l);
    $('#vi-b').innerHTML = `<dl class="vi" style="--a:${a};--f:${f};--t:${t}"><dt>날짜</dt><dd>${datesTxt(V.camp, l.d).replace('/', '월 ')}일 (${DAYS[l.d]})</dd><dt>시간</dt><dd>${fmtK(l.s)}–${fmt(l.e)}</dd><dt>강의실</dt><dd>${esc(roomL(l.rm) || '아직 안 정했어요')}</dd><dt>선생님</dt><dd>${esc(l.tc || '아직 안 정했어요')}</dd><dt>학생</dt><dd>${n ? `<b>${n}명</b><div class="vi-st">${l.st.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '아직 없어요'}</dd></dl>`;
    $('#vi').showModal();
  }
  function openEd(l, pre = {}) {
    if (RO) { if (l) openVi(l); return; }
    if (l) {
      const ser = l.g ? S.lessons.filter(x => x.g === l.g && inCamp(x)) : [l];
      E = { id: l.id, base: l, ser, scope: 'one', wsc: l.w ? 'this' : 'all', sub: l.sub, lv: l.lv || '', days: new Set([+l.d]), s: l.s, e: l.e, tc: l.tc || '', rm: l.rm || '', st: new Set(l.st || []), m: l.m || '', q: '' };
    } else {
      const pst = pre.st ? [pre.st] : [];
      const sub = pre.st ? (S.cfg.subjects.find(x => /피아노/.test(x.n)) || S.cfg.subjects[0]).n : S.cfg.subjects[0].n;
      let s = pre.s ?? 600, e0 = null;
      if (/피아노/.test(sub)) { const hit = SL().find(x => x[0] <= s && s < x[1]) || (pre.s == null ? SL()[0] : null); if (hit) { s = hit[0]; e0 = hit[1]; } }
      E = { id: null, ser: [], scope: 'one', wsc: 'all', sub, lv: '', days: new Set(pre.d || []), s, e: e0 || s + 60, tc: pre.tc || '', rm: pre.rm || '', st: new Set(pst), m: '', q: '' };
    }
    $('#ed-h').textContent = l ? '수업 고치기' : '수업 추가';
    $('#ed-del').hidden = !l; $('#ed-del').textContent = '지우기'; delete $('#ed-del').dataset.arm;
    $('#ed-s').value = hhmm(E.s); $('#ed-e').value = hhmm(E.e);
    $('#ed-tc').value = E.tc; $('#ed-rm-x').value = E.rm; $('#ed-m').value = E.m; $('#ed-st-q').value = '';
    $('#dl-tc').innerHTML = people('tc').map(n => `<option value="${esc(n)}">`).join('');
    $('#dl-rm').innerHTML = people('rm').map(n => `<option value="${esc(n)}">`).join('');
    drawEd();
    $('#ed').showModal();
  }
  const edDays = () => E.scope === 'all' ? E.ser.map(x => +x.d) : [...E.days];
  const exclude = () => new Set(E.scope === 'all' ? E.ser.map(x => x.id) : E.id ? [E.id] : []);
  function others(d) { const ex = exclude(); return S.lessons.filter(l => inCamp(l) && +l.d === d && !ex.has(l.id) && l.s < E.e && E.s < l.e); }
  function drawEd() {
    const ser = E.ser.length > 1;
    $('#ed-scope').hidden = !ser;
    if (ser) $('#ed-scope').innerHTML = `같은 묶음 수업이 ${E.ser.length}개 있어요 (${E.ser.map(x => DAYS[x.d]).join('·')}).<label><input type="radio" name="sc" value="one"${E.scope === 'one' ? ' checked' : ''}> 이 요일만</label><label><input type="radio" name="sc" value="all"${E.scope === 'all' ? ' checked' : ''}> 묶음 모두</label>`;
    { const k = +V.wk, n = CAMPS[V.camp].weeks, b = E.base, skip = b && !b.w && (b.x || []).length ? ` · ${b.x.map(x => x + '주').join('·')}는 빠져 있어요` : '';
      $('#ed-wk-l').innerHTML = `언제 <small>${b ? (b.w ? `${b.w}주에만 있는 수업이에요` : `매주 있는 수업이에요${skip}`) : '매주 같은 수업이면 매주, 한 번만이면 이번 주만'}</small>`;
      $('#ed-wk').innerHTML = [['all', b && b.w ? `매주로 바꾸기 (${n}주 모두)` : `매주 (${n}주 모두)`], ['this', `이번 주만 · ${wkLabel(V.camp, k)}`]].map(([v, t]) => `<button type="button" class="chip" data-wsc="${v}" aria-pressed="${E.wsc === v}">${t}</button>`).join(''); }
    $('#ed-sub').innerHTML = S.cfg.subjects.map(x => `<button type="button" class="chip" data-sub="${esc(x.n)}" aria-pressed="${x.n === E.sub}"><i class="dot" style="background:${(HEX[x.c] || HEX.gray)[0]};margin:0"></i>${esc(x.n)}</button>`).join('');
    const lvs = /청음/.test(E.sub) ? LV : /서울대|한예종/.test(E.sub) ? TG : [];
    $('#ed-lv-w').hidden = !lvs.length && !E.lv;
    $('#ed-lv').innerHTML = [...lvs, ...(E.lv && !lvs.includes(E.lv) ? [E.lv] : [])].map(v => `<button type="button" class="chip" data-lv="${esc(v)}" aria-pressed="${v === E.lv}">${esc(v)}</button>`).join('') + `<button type="button" class="chip" data-lv="" aria-pressed="${!E.lv}">없음</button>`;
    $('#ed-d-l').innerHTML = E.id ? (E.scope === 'all' ? '요일 <small>묶음 모두를 고칠 때는 요일은 그대로예요</small>' : '요일 <small>다른 요일로 옮기려면 눌러요</small>') : '요일 <small>여러 개 고르면 요일마다 하나씩 만들어져요</small>';
    $('#ed-d').innerHTML = DAYS.map((d, i) => `<button type="button" class="chip" data-day="${i}" aria-pressed="${edDays().includes(i)}"${E.scope === 'all' ? ' disabled' : ''}>${d}</button>`).join('') + (!E.id ? `<button type="button" class="chip" data-day="all">월~금 모두</button>` : '');
    $('#ed-len').innerHTML = LENS.map(([m, t]) => `<button type="button" class="chip" data-len="${m}" aria-pressed="${E.e - E.s === m}">${t}</button>`).join('');
    let slw = $('#ed-slots');
    if (!slw) { slw = document.createElement('div'); slw.id = 'ed-slots'; slw.className = 'slots'; $('#ed-len').closest('.fl').appendChild(slw); }
    const isPiano = /피아노/.test(E.sub);
    slw.hidden = !isPiano;
    if (isPiano) slw.innerHTML = SL().map((x, i) => {
      const busyN = edDays().flatMap(d => S.lessons.filter(l => inCamp(l) && +l.d === d && !exclude().has(l.id) && l.s < x[1] && x[0] < l.e && (l.st || []).some(n => E.st.has(n))));
      return `<button type="button" class="chip${busyN.length ? ' busy' : ''}" data-slot="${x[0]}-${x[1]}" aria-pressed="${E.s === x[0] && E.e === x[1]}">${i + 1}타임 ${fmt(x[0])}${busyN.length ? '<small>다른 수업</small>' : ''}</button>`;
    }).join('');
    // 강의실
    const days = edDays();
    const rooms = people('rm');
    $('#ed-rm').innerHTML = byFloor(rooms).map(([f, list]) => `<div class="stg">${esc(f)}</div>` + list.map(r => {
      const use = days.flatMap(d => others(d).filter(o => o.rm === r));
      return `<button type="button" class="chip room${use.length ? ' busy' : ''}" data-rm="${esc(r)}" aria-pressed="${r === E.rm}">${esc(r)}${isGrand(r) ? ' · 그랜드' : ''}<small>${use.length ? '사용 중 · ' + esc((use[0].st || []).length === 1 ? use[0].st[0] : title(use[0])) : days.length ? '비어 있음' : ''}</small></button>`;
    }).join('')).join('') || '<span class="note" style="margin:0">강의실은 위 칸에 적거나 [학생·설정]에서 한 번에 넣을 수 있어요.</span>';
    // 학생
    const busy = new Set(days.flatMap(d => others(d).flatMap(o => o.st || [])));
    const q = E.q.trim();
    const st = sortedStudents().filter(x => !q || x.n.includes(q));
    let html = '', g0 = null;
    st.forEach(x => { const g = x.t || '구분 없음'; if (g !== g0) { html += `<div class="stg">${esc(g)}</div>`; g0 = g; } html += `<button type="button" class="stc${busy.has(x.n) ? ' busy' : ''}" data-st="${esc(x.n)}" aria-pressed="${E.st.has(x.n)}" title="${busy.has(x.n) ? '이 시간에 다른 수업이 있어요' : ''}">${esc(x.n)}${x.lv ? ` <small class="mute" style="font-weight:500">${esc(x.lv)}</small>` : ''}</button>`; });
    [...E.st].filter(n => !stuOf(n)).forEach(n => { html += `<button type="button" class="stc" data-st="${esc(n)}" aria-pressed="true">${esc(n)}</button>`; });
    $('#ed-st').innerHTML = html || `<span class="note" style="margin:0">${S.cfg.students.length ? '찾는 이름이 없어요.' : '[학생·설정]에서 학생을 먼저 넣어 주세요.'}</span>`;
    $('#ed-st-n').textContent = `${E.st.size}명`;
    const quick = [];
    if (LV.includes(E.lv)) quick.push([`lv:${E.lv}`, `${E.lv} 반 학생 모두`]);
    if (TG.includes(E.lv)) quick.push([`t:${E.lv}`, `${E.lv} 모두`]);
    $('#ed-st-quick').innerHTML = quick.map(([k, t]) => `<button type="button" data-q="${esc(k)}">${esc(t)}</button>`).join('');
    // 겹침
    const msgs = [];
    if (!(E.s < E.e)) msgs.push('끝나는 시간이 시작보다 늦어야 해요.');
    if (!days.length) msgs.push('요일을 골라 주세요.');
    days.forEach(d => others(d).forEach(o => {
      const both = (o.st || []).filter(n => E.st.has(n));
      const w = [];
      if (both.length) w.push(`학생 ${both.slice(0, 4).join(', ')}${both.length > 4 ? ` 외 ${both.length - 4}명` : ''}`);
      if (E.tc && o.tc === E.tc) w.push(`${E.tc} 선생님`);
      if (E.rm && o.rm === E.rm) w.push(`강의실 ${E.rm}`);
      if (w.length) msgs.push(`${DAYS[d]} ${fmtK(o.s)}–${fmt(o.e)} ${title(o)} — ${w.join(' · ')}`);
    }));
    $('#ed-cl').hidden = !msgs.length;
    $('#ed-cl').innerHTML = msgs.length ? `<b>같은 시간에 겹치는 수업이 있어요</b><ul>${msgs.slice(0, 8).map(m => `<li>${esc(m)}</li>`).join('')}${msgs.length > 8 ? `<li>외 ${msgs.length - 8}개</li>` : ''}</ul><div style="margin-top:4px">겹쳐도 저장은 돼요. 시간표에서 빨갛게 보여요.</div>` : '';
    $('#ed-ok').disabled = !(E.s < E.e) || !days.length || !E.sub;
  }
  $('#ed').addEventListener('click', e => {
    const b = e.target.closest('button,input[type=radio]'); if (!b) return;
    if (b.name === 'sc') { E.scope = b.value; if (E.scope === 'one') E.days = new Set([+E.base.d]); drawEd(); return; }
    if (b.dataset.wsc) { E.wsc = b.dataset.wsc; delete $('#ed-del').dataset.arm; $('#ed-del').textContent = '지우기'; drawEd(); return; }
    if (b.dataset.sub != null) { E.sub = b.dataset.sub; if (!/청음|서울대|한예종/.test(E.sub) && (LV.includes(E.lv) || TG.includes(E.lv))) E.lv = ''; }
    else if (b.dataset.lv != null) E.lv = b.dataset.lv;
    else if (b.dataset.day != null) {
      if (b.dataset.day === 'all') E.days = new Set([0, 1, 2, 3, 4]);
      else if (E.id) E.days = new Set([+b.dataset.day]);
      else { const i = +b.dataset.day; E.days.has(i) ? E.days.delete(i) : E.days.add(i); }
    }
    else if (b.dataset.len) { E.e = E.s + +b.dataset.len; $('#ed-e').value = hhmm(E.e); }
    else if (b.dataset.slot) { const [a, z] = b.dataset.slot.split('-').map(Number); E.s = a; E.e = z; $('#ed-s').value = hhmm(a); $('#ed-e').value = hhmm(z); }
    else if (b.dataset.rm != null) { E.rm = E.rm === b.dataset.rm ? '' : b.dataset.rm; $('#ed-rm-x').value = E.rm; }
    else if (b.dataset.st != null) { const n = b.dataset.st; E.st.has(n) ? E.st.delete(n) : E.st.add(n); }
    else if (b.dataset.q) { const [k, v] = b.dataset.q.split(/:(.*)/); S.cfg.students.filter(x => k === 'lv' ? x.lv === v : x.t === v).forEach(x => E.st.add(x.n)); }
    else if (b.id === 'ed-st-none') E.st.clear();
    else return;
    drawEd();
  });
  $('#ed-s').addEventListener('change', e => { const m = parseT(e.target.value); if (isFinite(m)) { const len = E.e - E.s; E.s = m; E.e = m + (len > 0 ? len : 60); $('#ed-e').value = hhmm(E.e); drawEd(); } });
  $('#ed-e').addEventListener('change', e => { const m = parseT(e.target.value); if (isFinite(m)) { E.e = m; drawEd(); } });
  $('#ed-tc').addEventListener('input', e => { E.tc = e.target.value.trim(); drawEdSoon(); });
  $('#ed-rm-x').addEventListener('input', e => { E.rm = e.target.value.trim(); drawEdSoon(); });
  $('#ed-m').addEventListener('input', e => { E.m = e.target.value; });
  $('#ed-st-q').addEventListener('input', e => { E.q = e.target.value; drawEd(); });
  let edT = 0; const drawEdSoon = () => { clearTimeout(edT); edT = setTimeout(drawEd, 250); };
  $('#ed-form').addEventListener('submit', e => {
    e.preventDefault();
    if (!(E.s < E.e) || !edDays().length) return;
    const f = { sub: E.sub, lv: E.lv, s: E.s, e: E.e, tc: E.tc, rm: E.rm, st: [...E.st], m: E.m.trim() };
    let up = [], msg;
    const k = +V.wk, when = E.wsc === 'this' ? ` · ${k}주만` : ' · 매주';
    if (!E.id) {
      const days = [...E.days].sort(), g = days.length > 1 ? 'g' + uid() : '';
      up = days.map(d => ({ id: uid() + d, c: +V.camp, d, ...f, g, ...(E.wsc === 'this' ? { w: k } : {}) }));
      msg = `넣었어요 · ${title(f)} ${days.map(d => DAYS[d]).join('·')} ${fmtK(f.s)}–${fmt(f.e)}${when}`;
    } else {
      // 매주 수업을 '이번 주만' 고치면: 매주 수업에서 이번 주를 빼고, 이번 주에만 있는 수업을 새로 만들어요
      const targets = E.scope === 'all' ? E.ser : [E.base], g2 = targets.length > 1 ? 'g' + uid() : '';
      targets.forEach(t => {
        const nd = E.scope === 'all' ? +t.d : [...E.days][0];
        if (E.wsc === 'this' && !t.w) { up.push(addX(t, k)); const n = { ...t, ...f, d: nd, id: uid() + 'w' + k, w: k, g: g2 }; delete n.x; up.push(n); }
        else if (E.wsc === 'all' && t.w) { const n = { ...t, ...f, d: nd }; delete n.w; up.push(n); }
        else up.push({ ...t, ...f, d: nd });
      });
      msg = targets.length > 1 ? `고쳤어요 · ${title(f)} 묶음 ${targets.length}개${when}` : `고쳤어요 · ${title(f)} ${DAYS[[...E.days][0]]} ${fmtK(f.s)}–${fmt(f.e)}${when}`;
    }
    if (f.tc && !S.cfg.teachers.includes(f.tc)) { S.cfg.teachers.push(f.tc); queue({ cfg: true }); }
    if (f.rm && !S.cfg.rooms.includes(f.rm)) { S.cfg.rooms.push(f.rm); queue({ cfg: true }); }
    $('#ed').close();
    apply({ up }, msg);
  });
  $('#ed-del').addEventListener('click', e => {
    const b = e.currentTarget;
    const k = +V.wk, only = E.wsc === 'this' && !E.base.w;
    if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = (only ? `${k}주에서만 ` : E.base.w ? '' : '매주 모두 ') + (E.scope === 'all' ? `묶음 ${E.ser.length}개 지울까요? 한 번 더` : '지울까요? 한 번 더 누르면 지워져요'); return; }
    const targets = E.scope === 'all' ? E.ser : [E.base], del = [], up = [];
    targets.forEach(t => { if (E.wsc === 'this' && !t.w) up.push(addX(t, k)); else del.push(t.id); });
    $('#ed').close();
    apply({ up, del }, `지웠어요 · ${title(E.base)}${targets.length > 1 ? ' ' + targets.length + '개' : ''}${only ? ` · ${k}주만` : E.base.w ? ` · ${E.base.w}주` : ' · 매주'}`);
  });
  $$('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

  // ---------- 피아노 자동 채우기 ----------
  const A = { days: new Set([0, 1, 2, 3, 4]), len: 60, n: 1, rooms: new Set(), t: '모두', mode: 'slot', slots: null };
  function openAuto() {
    const rooms = people('rm');
    if (!A.rooms.size) rooms.filter(r => floorOf(r) === '5층' || /피아노|연습|그랜드/.test(r)).forEach(r => A.rooms.add(r));
    [...A.rooms].forEach(r => { if (!rooms.includes(r)) A.rooms.delete(r); });
    drawAuto(); $('#au').showModal();
  }
  function drawAuto() {
    $('#au-d').innerHTML = DAYS.slice(0, 5).map((d, i) => `<button type="button" class="chip" data-ad="${i}" aria-pressed="${A.days.has(i)}">${d}</button>`).join('');
    $('#au-len').innerHTML = [[60, '1시간'], [90, '1시간 30분'], [120, '2시간']].map(([m, t]) => `<button type="button" class="chip" data-al="${m}" aria-pressed="${A.len === m}">${t}</button>`).join('');
    const sl = SL();
    if (!A.slots) A.slots = new Set(sl.map(x => x[0] + '-' + x[1]));
    $('#au-mode').innerHTML = [['slot', '피아노 타임에만'], ['range', '시간 범위 안 아무 때나']].map(([k, t]) => `<button type="button" class="chip" data-am="${k}" aria-pressed="${A.mode === k}">${t}</button>`).join('');
    $('#au-slots-w').hidden = A.mode !== 'slot'; $('#au-range-w').hidden = A.mode !== 'range';
    $('#au-slots').innerHTML = sl.map((x, i) => `<button type="button" class="chip" data-as="${x[0]}-${x[1]}" aria-pressed="${A.slots.has(x[0] + '-' + x[1])}">${slotTxt(x, i)}</button>`).join('') || '<span class="note" style="margin:0">피아노 타임이 없어요.</span>';
    $('#au-n').innerHTML = [1, 2, 3].map(n => `<button type="button" class="chip" data-an="${n}" aria-pressed="${A.n === n}">${n}번</button>`).join('');
    const rooms = people('rm');
    $('#au-rm').innerHTML = (rooms.length ? byFloor(rooms).map(([f, list]) => `<div class="stg">${esc(f)} <button type="button" class="chip" style="min-height:26px;font-size:12px;padding:0 8px;margin-left:6px" data-arf="${esc(f)}">${list.every(r => A.rooms.has(r)) ? '모두 빼기' : '모두 고르기'}</button>${list.some(isGrand) ? ` <button type="button" class="chip" style="min-height:26px;font-size:12px;padding:0 8px" data-arg="${esc(f)}">그랜드방 ${list.filter(isGrand).every(r => A.rooms.has(r)) ? '빼기' : '넣기'}</button>` : ''}</div>` + list.map(r => `<button type="button" class="chip" data-ar="${esc(r)}" aria-pressed="${A.rooms.has(r)}">${esc(r)}${isGrand(r) ? ' <small>그랜드</small>' : ''}</button>`).join('')).join('') + `<div class="note" style="width:100%;margin:6px 0 0">${A.rooms.size}곳 골랐어요 · 한 타임에 최대 ${A.rooms.size}명</div>` : '') || '<span class="note" style="margin:0">[학생·설정] → 선생님·강의실에서 피아노실을 먼저 넣어 주세요.</span>';
    $('#au-t').innerHTML = ['모두', ...TG].map(t => `<button type="button" class="chip" data-at="${esc(t)}" aria-pressed="${A.t === t}">${t === '모두' ? '학생 모두' : esc(t)}</button>`).join('');
    const ok = A.days.size && A.rooms.size && S.cfg.students.length && (A.mode !== 'slot' || A.slots.size);
    $('#au-ok').disabled = !ok;
    $('#au-msg').textContent = !S.cfg.students.length ? '학생을 먼저 넣어 주세요.' : `${CAMPS[V.camp].name}에 넣어요. 그날 피아노 연습이 이미 있는 학생은 모자란 만큼만 채워요.`;
  }
  $('#au').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ad) { const i = +b.dataset.ad; A.days.has(i) ? A.days.delete(i) : A.days.add(i); }
    else if (b.dataset.al) A.len = +b.dataset.al;
    else if (b.dataset.an) A.n = +b.dataset.an;
    else if (b.dataset.arf) { const list = people('rm').filter(r => (floorOf(r) || '그 밖') === b.dataset.arf); const all = list.every(r => A.rooms.has(r)); list.forEach(r => all ? A.rooms.delete(r) : A.rooms.add(r)); }
    else if (b.dataset.arg) { const list = people('rm').filter(r => (floorOf(r) || '그 밖') === b.dataset.arg && isGrand(r)); const all = list.every(r => A.rooms.has(r)); list.forEach(r => all ? A.rooms.delete(r) : A.rooms.add(r)); }
    else if (b.dataset.ar != null) { const r = b.dataset.ar; A.rooms.has(r) ? A.rooms.delete(r) : A.rooms.add(r); }
    else if (b.dataset.at) A.t = b.dataset.at;
    else if (b.dataset.am) A.mode = b.dataset.am;
    else if (b.dataset.as) { const k = b.dataset.as; A.slots.has(k) ? A.slots.delete(k) : A.slots.add(k); }
    else return;
    drawAuto();
  });
  function autoFill(o) {
    const pianoSub = (S.cfg.subjects.find(x => /피아노/.test(x.n)) || { n: '피아노 연습' }).n;
    const isP = l => /피아노/.test(l.sub);
    const studs = sortedStudents().filter(x => o.t === '모두' || x.t === o.t);
    const add = [], miss = [], del = [];
    const roomUse = {};
    const names = new Set(studs.map(x => x.n));
    const cands = o.slots ? o.slots.slice().sort((a, b) => a[0] - b[0]) : null;
    for (const d of [...o.days].sort()) {
      let day = S.lessons.filter(l => +l.c === +o.c && +l.d === d);
      if (o.redo) { const old = day.filter(l => isP(l) && (l.st || []).length && l.st.every(n => names.has(n))); old.forEach(l => del.push(l.id)); day = day.filter(l => !old.includes(l)); }
      const busyMin = n => day.filter(l => (l.st || []).includes(n)).reduce((a, l) => a + l.e - l.s, 0);
      const order = studs.slice().sort((a, b) => busyMin(b.n) - busyMin(a.n) || ((a.n.charCodeAt(0) * 7 + d * 13) % 11) - ((b.n.charCodeAt(0) * 7 + d * 13) % 11));
      for (const st of order) {
        // 인원 관리에서 쉬는 날로 정한 주에는 넣지 않아요
        const off = window.ElmuGrp ? ElmuGrp.offDays(S.cfg, st.n) : new Set(), x = campDates(o.c, d).map((t, i) => off.has(ElmuGrp.isoOf(t)) ? i + 1 : 0).filter(Boolean);
        if (x.length === CAMPS[o.c].weeks) continue;
        const have = day.filter(l => (l.st || []).includes(st.n) && isP(l)).length;
        for (let k = have; k < o.n; k++) {
          let best = null;
          const mine = day.filter(l => (l.st || []).includes(st.n));
          const tries = cands ? cands : (() => { const r = []; for (let t = o.s; t + o.len <= o.e; t += 30) r.push([t, t + o.len]); return r; })();
          for (const [t, e] of tries) {
            if (mine.some(l => l.s < e && t < l.e)) continue;
            const free = [...o.rooms].filter(r => !day.some(l => l.rm === r && l.s < e && t < l.e));
            if (!free.length) continue;
            const load = day.filter(l => isP(l) && l.s < e && t < l.e).length;
            const gap = mine.length ? Math.min(...mine.map(l => Math.max(0, l.s - e, t - l.e))) : (t - tries[0][0]);
            const near = mine.some(l => isP(l) && Math.max(l.s - e, t - l.e) < 30);
            const score = load * 60 + gap / 10 + (o.consec ? (near ? -30 : 0) : (near ? 40 : 0));
            const same = mine.filter(l => isP(l) && (l.e === t || l.s === e)).map(l => l.rm).find(r => free.includes(r));
            if (!best || score < best.score) best = { t, e, score, room: same || free.sort((a, b) => (roomUse[a] || 0) - (roomUse[b] || 0))[0] };
          }
          if (!best) { miss.push(`${DAYS[d]} ${st.n}`); break; }
          roomUse[best.room] = (roomUse[best.room] || 0) + 1;
          const l = { id: uid() + 'p' + d, c: +o.c, d, s: best.t, e: best.e, sub: pianoSub, lv: '', tc: '', rm: best.room, st: [st.n], m: '', g: '', ...(x.length ? { x } : {}), ...(o.ex ? { ex: 1 } : {}) };
          day.push(l); add.push(l);
        }
      }
    }
    return { add, miss, del };
  }
  // 작년(2026)처럼: 예비고3·N수생은 오전 세 타임 연달아, 초등~고2는 오후 두 타임
  function fillLikeLastYear() {
    const sl = SL(), am = sl.filter(x => x[0] < 750), pm = sl.filter(x => x[0] >= 780);
    const base = { c: V.camp, days: A.days, len: 60, rooms: A.rooms, s: 0, e: 1440, consec: true, redo: $('#au-redo').checked };
    const r1 = autoFill({ ...base, t: TG[0], slots: am, n: am.length });
    S.lessons.push(...r1.add);
    const r2 = autoFill({ ...base, t: TG[1], slots: pm, n: pm.length });
    const add1 = new Set(r1.add.map(l => l.id)); S.lessons = S.lessons.filter(l => !add1.has(l.id));
    const add = [...r1.add, ...r2.add], del = [...r1.del, ...r2.del], miss = [...r1.miss, ...r2.miss];
    if (!add.length && !del.length) { $('#au-msg').textContent = miss.length ? `넣을 자리가 없어요: ${miss.slice(0, 6).join(', ')}` : '이미 모두 채워져 있어요.'; return; }
    $('#au').close();
    apply({ up: add, del }, `작년처럼 피아노 연습 ${add.length}개를 넣었어요 (예비고3·N수생 오전 ${r1.add.length} · 초등~고2 오후 ${r2.add.length})${miss.length ? ` · 다른 수업과 겹쳐 비운 곳 ${miss.length}건` : ''}`);
  }
  $('#au').addEventListener('click', e => { if (e.target.closest('#au-last')) fillLikeLastYear(); });
  $('#au-form').addEventListener('submit', e => {
    e.preventDefault();
    const s = parseT($('#au-s').value), en = parseT($('#au-e').value);
    if (A.mode === 'range' && !(s < en)) { $('#au-msg').textContent = '시간 범위를 확인해 주세요.'; return; }
    const slots = A.mode === 'slot' ? [...A.slots].map(k => k.split('-').map(Number)) : null;
    const { add, miss, del } = autoFill({ c: V.camp, days: A.days, len: A.len, n: A.n, rooms: A.rooms, t: A.t, s, e: en, slots, redo: $('#au-redo').checked });
    if (!add.length && !del.length) { $('#au-msg').textContent = miss.length ? `넣을 자리가 없어요: ${miss.slice(0, 6).join(', ')}` : '이미 모두 채워져 있어요.'; return; }
    $('#au').close();
    apply({ up: add, del }, `피아노 연습 ${add.length}개를 넣었어요${del.length ? ` (전에 있던 ${del.length}개는 지움)` : ''}${miss.length ? ` · 자리가 없어 못 넣은 ${miss.length}건: ${miss.slice(0, 3).join(', ')}${miss.length > 3 ? ' …' : ''}` : ''}`);
  });
  $('#b-auto').addEventListener('click', openAuto);

  // ---------- 다른 수업 불러오기 (학원 시간표 사진을 읽어서 자동으로 넣어요) ----------
  // 사진에서 읽은 수업은 ot:1 표시를 달고 '다른 수업'으로 넣어요. 같은 선생님 사진을 다시 올리면 그 선생님의 예전 것을 지우고 바꿔요.
  const I = { camps: null, wk: 0 };
  const otOf = c => S.lessons.filter(l => l.ot && +l.c === +c);
  function openImp() {
    if (!I.camps) I.camps = new Set([+V.camp]);
    if (I.wk && I.camps.size === 1 && [...I.camps][0] === +V.camp) I.wk = Math.min(I.wk, CAMPS[V.camp].weeks);
    drawImp(); $('#im').showModal();
    if (window.TTRead) window.TTRead.warm().catch(() => {});
  }
  function imTable(list) {
    const rows = list.slice().sort((a, b) => a.d - b.d || a.s - b.s).map(l => {
      const n = (l.st || [])[0] || '';
      return `<tr data-id="${esc(l.id)}"><td>${l.w ? l.w + '주' : '매주'}</td><td>${DAYS[l.d]}</td><td class="tm">${fmt(l.s)}–${fmt(l.e)}</td><td>${esc(n || l.m || '—')}${n && stuOf(n) ? ' <i class="in">캠프생</i>' : ''}</td><td>${esc(l.lv || '')}</td><td>${esc(roomL(l.rm) || '—')}</td></tr>`;
    }).join('');
    return `<table class="im-t"><thead><tr><th>주</th><th>요일</th><th>시간</th><th>학생</th><th>과목</th><th>강의실</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function drawImp() {
    $('#im-c').innerHTML = [[1, '1월 캠프'], [2, '2월 캠프']].map(([c, t]) => `<button type="button" class="chip" data-ic="${c}" aria-pressed="${I.camps.has(c)}">${t}</button>`).join('');
    const one = I.camps.size === 1 ? [...I.camps][0] : 0;
    if (!one || I.wk > CAMPS[one].weeks) I.wk = 0;
    $('#im-w').innerHTML = [[0, `매주 <small>${one ? CAMPS[one].weeks + '주 모두' : '두 캠프 모두'}</small>`], ...(one ? Array.from({ length: CAMPS[one].weeks }, (_, i) => [i + 1, `${i + 1}주 <small>${wkRange(one, i + 1)}</small>`]) : [])].map(([k, t]) => `<button type="button" class="chip" data-iw="${k}" aria-pressed="${I.wk === k}">${t}</button>`).join('');
    const L = otOf(V.camp), by = new Map();
    L.forEach(l => { const k = l.tc || '선생님 모름'; if (!by.has(k)) by.set(k, []); by.get(k).push(l); });
    $('#im-cn').textContent = `${CAMPS[V.camp].name} · ${L.length}개`;
    $('#im-list').innerHTML = by.size ? [...by.entries()].map(([tc, list]) => {
      const bad = list.filter(l => CL.bad.has(l.id)).length, wks = [...new Set(list.map(l => l.w ? l.w + '주' : '매주'))].join('·');
      return `<details class="im-tc"><summary><b>${esc(tc)} 선생님</b><span class="st">${list.length}개 · ${esc(wks)}${list[0].src ? ' · ' + esc(list[0].src) : ''}${bad ? ` · <em>이번 주 캠프와 겹침 ${bad}</em>` : ''}</span><button type="button" class="im-x" data-idel="${esc(tc)}">지우기</button></summary>${imTable(list)}<p class="note" style="margin:6px 12px 10px">줄을 누르면 그 수업을 고칠 수 있어요.</p></details>`;
    }).join('') : '<p class="note" style="margin:0">아직 없어요. 위에서 시간표 사진을 골라 주세요.</p>';
  }
  function askTeacher(job, title) {
    return new Promise(ok => {
      const w = document.createElement('div'); w.className = 'im-ask';
      w.innerHTML = `<span>선생님 이름을 못 읽었어요${title ? ` · 읽은 제목: ${esc(title)}` : ''}</span><input placeholder="선생님 이름" maxlength="20" aria-label="선생님 이름"><button type="button" class="pri">넣기</button><button type="button">그만두기</button>`;
      job.appendChild(w);
      const inp = w.querySelector('input'), bs = w.querySelectorAll('button'), done = v => { w.remove(); ok(v); };
      inp.focus();
      bs[0].addEventListener('click', () => done(inp.value.trim()));
      bs[1].addEventListener('click', () => done(''));
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(inp.value.trim()); } });
    });
  }
  async function runImp(files) {
    for (const f of files) {
      const job = document.createElement('div'); job.className = 'im-job';
      job.innerHTML = `<div class="nm">${esc(f.name)}</div><div class="st">준비 중</div>`;
      $('#im-log').prepend(job);
      const st = job.querySelector('.st');
      try {
        if (!window.TTRead) throw new Error('사진 읽기 도구를 불러오지 못했어요');
        const r = await window.TTRead.read(f, { onProgress: t => { st.textContent = t; }, names: S.cfg.students.map(x => x.n), rooms: S.cfg.rooms });
        let tc = r.teacher;
        if (!tc) { st.textContent = '읽기는 끝났어요'; tc = await askTeacher(job, r.title); }
        if (!tc) { job.className = 'im-job err'; st.textContent = '선생님 이름이 없어서 넣지 않았어요'; continue; }
        const wk = r.lessons.filter(x => x.d >= 0 && x.d < 5), we = r.lessons.length - wk.length;
        if (!wk.length) { job.className = 'im-job err'; st.textContent = r.lessons.length ? '평일 수업이 없어서 넣을 게 없어요' : '수업 칸을 찾지 못했어요'; continue; }
        const now = new Date(), stamp = `${now.getMonth() + 1}/${now.getDate()} 사진`, cs = [...I.camps].sort();
        const up = [], del = [];
        let old = 0;
        const K = I.wk;
        cs.forEach((c, ci) => {
          const mineT = S.lessons.filter(l => l.ot && +l.c === c && l.tc === tc);
          // 매주로 넣으면 그 선생님의 매주 다른 수업을 바꾸고, 따로 넣은 주는 그대로 둬요.
          // 한 주만 넣으면 그 주의 것만 바꾸고, 매주 다른 수업은 그 주에서 빼요.
          const prev = K ? mineT.filter(l => +l.w === K) : mineT.filter(l => !l.w);
          if (!ci) old = prev.length;
          prev.forEach(l => del.push(l.id));
          const own = [...new Set(mineT.filter(l => l.w).map(l => +l.w))].filter(w => w !== K);
          if (K) mineT.filter(l => !l.w).forEach(l => up.push(addX(l, K)));
          const g0 = 'ot' + uid();
          wk.forEach((x, i) => up.push({ id: uid() + 'o' + c + i, c, d: x.d, s: x.s, e: x.e, sub: '다른 수업', lv: x.subject || '', tc, rm: x.room || '', st: x.name ? [x.name] : [], m: x.name ? '' : String(x.text || '').slice(0, 80), g: g0, ot: 1, src: stamp, ...(K ? { w: K } : own.length ? { x: own.sort() } : {}) }));
        });
        const camp = cs.map(c => CAMPS[c].name).join('·') + (K ? ` ${K}주` : ' 매주');
        if (window.ElmuPart) up.splice(0, up.length, ...ElmuPart.strip(up, S.cfg));
        apply({ up, del }, `${tc} 선생님 다른 수업 ${wk.length}개를 ${camp}에 넣었어요`);
        const mine = up.filter(l => l.c === cs[0] && l.g && /^ot/.test(l.g) && l.src === stamp && !del.includes(l.id) && (K ? +l.w === K : !l.w)), hit = mine.filter(l => CL.bad.has(l.id)).length;
        job.className = 'im-job ok';
        st.innerHTML = `<b>${esc(tc)} 선생님</b> · 평일 수업 <b>${wk.length}</b>개를 ${esc(camp)}에 넣었어요${old ? ` · 예전 것 ${old}개는 바꿨어요` : ''}${we ? ` · 토·일 ${we}개는 뺐어요` : ''}${hit ? ` · <em>캠프 수업과 겹치는 칸 ${hit}개</em>` : ''}`;
        job.insertAdjacentHTML('beforeend', `<details><summary>읽은 내용 보기</summary>${imTable(mine)}</details>`);
        drawImp();
      } catch (err) {
        job.className = 'im-job err';
        st.textContent = `읽지 못했어요 (${err.message}). 학원 프로그램의 시간표 화면을 그대로 캡처한 사진인지 확인해 주세요.`;
      }
    }
  }
  $('#b-imp').addEventListener('click', openImp);
  $('#im').addEventListener('click', e => {
    const c = e.target.closest('[data-ic]');
    if (c) { const v = +c.dataset.ic; if (I.camps.has(v)) { if (I.camps.size > 1) I.camps.delete(v); } else I.camps.add(v); drawImp(); return; }
    const w = e.target.closest('[data-iw]');
    if (w) { I.wk = +w.dataset.iw; drawImp(); return; }
    const x = e.target.closest('[data-idel]');
    if (x) { e.preventDefault(); const tc = x.dataset.idel, ids = otOf(V.camp).filter(l => (l.tc || '선생님 모름') === tc).map(l => l.id); apply({ del: ids }, `${tc} 선생님 다른 수업 ${ids.length}개를 지웠어요 (${CAMPS[V.camp].name} 모든 주)`); drawImp(); return; }
    const tr = e.target.closest('tr[data-id]');
    if (tr) { const l = byId(tr.dataset.id); if (l) { $('#im').close(); openEd(l); } }
  });
  $('#im-file').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) runImp(fs); });
  { const dz = $('#im-drop');
    ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('on'); }));
    ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('on'); }));
    dz.addEventListener('drop', e => { const fs = [...(e.dataTransfer && e.dataTransfer.files || [])].filter(f => /^image\//.test(f.type)); if (fs.length) runImp(fs); }); }

  // ---------- 시간표 파일: 저장해 두기 · 파일로 한 번에 바꾸기 (관리자만) ----------
  let PL = null; // 바꾸기 전에 보여 주는 계획
  const lkey = l => JSON.stringify([+l.c, +l.d, +l.s, +l.e, l.sub || '', l.lv || '', l.tc || '', l.rm || '', (l.st || []).slice().sort(), l.m || '', l.w ? +l.w : 0, (l.x || []).map(Number).sort(), l.ot || 0]);
  const wkTxt = l => l.w ? `${l.w}주` : (l.x || []).length ? Array.from({ length: CAMPS[l.c].weeks }, (_, i) => i + 1).filter(k => inWk(l, k)).join('·') + '주' : '매주';
  const lineTxt = l => `${l.c}월 ${wkTxt(l)} ${DAYS[l.d]} ${fmt(l.s)}–${fmt(l.e)} ${[l.lv, l.sub, l.tc, l.rm].filter(Boolean).join(' · ')}${(l.st || []).length ? ` · ${l.st.length > 3 ? l.st.length + '명' : l.st.join(', ')}` : ''}`;
  function clashAll(L) {
    const out = [];
    [1, 2].forEach(c => { for (let w = 1; w <= CAMPS[c].weeks; w++) for (let d = 0; d < DAYS.length; d++) { const A = L.filter(l => +l.c === c && +l.d === d && inWk(l, w)).sort((a, b) => a.s - b.s); A.forEach((a, i) => { for (let j = i + 1; j < A.length && A[j].s < a.e; j++) { const b = A[j], st = (a.st || []).filter(n => (b.st || []).includes(n)); if (st.length || (a.tc && a.tc === b.tc) || (a.rm && a.rm === b.rm)) out.push(`${c}월 ${w}주 ${DAYS[d]} ${fmt(b.s)} · ${st.length ? st.join(', ') : a.rm === b.rm ? a.rm : a.tc} (${a.sub} / ${b.sub})`); } }); } });
    return out;
  }
  // 줄여 쓴 시간표(반 · 특강 · 방별 피아노 표)를 수업으로 풀어요
  const hash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
  function growPlan(P) {
    const T = P.times.map(t => t.split('-').map(Number)), sp = s => s.split(' ').filter(Boolean), m = new Map();
    const off = (n, c, w, d) => P.off.some(o => o[0] === n && (!o[1] || o[1] === c) && (!o[2] || o[2] === w) && (o[3] == null || o[3] === d));
    [1, 2].forEach(c => { for (let w = 1; w <= CAMPS[c].weeks; w++) for (let d = 0; d < 5; d++) {
      const lt = P.lectures[`${c}-${w}-${d}`];
      const add = (t, sub, lv, tc, rm, st) => { st = st.filter(n => !off(n, c, w, d)); if (!st.length) return; const k = [c, d, ...t, sub, lv, tc, rm, st.join()].join('|'); if (!m.has(k)) m.set(k, { l: { c, d, s: t[0], e: t[1], sub, lv, tc, rm, st, m: '' }, ws: [] }); m.get(k).ws.push(w); };
      P.classes.forEach(g => { if (g.d && !g.d.includes(d)) return; const tc = g.tc[c - 1], sw = P.swap.find(s => s[0] === c && s[1] === w && s[2] === d && s[3] === tc); add(T[lt && g.lt != null ? g.lt : g.t], g.sub, g.lv, sw ? sw[4] : tc, g.rm, sp(g.st)); });
      const R = P.piano[c + (lt ? lt[2] : 'N')] || {}; Object.keys(R).forEach(r => sp(R[r]).forEach((n, i) => { if (n !== '-') add(T[i], '피아노 연습', '', '', r + '호', [n]); }));
      if (lt) add(P.lectureTime, '특강', lt[0], lt[1], P.lectureRoom, sp(P.groups[lt[2]]));
    } });
    let i = 0;
    return [...m.values()].map(({ l, ws }) => { const x = []; for (let k = 1; k <= CAMPS[l.c].weeks; k++) if (!ws.includes(k)) x.push(k); const o = { id: P.id + (i++).toString(36), ...l, g: [P.id, l.c, l.s, l.sub, l.lv, l.rm, l.st.length === 1 ? l.st[0] : '', x.join('')].join('_').replace(/\s/g, '').slice(0, 40) }; if (x.length) o.x = x; return o; });
  }
  function planFile(F) {
    if (F && F.plan) { F = { ...F, up: growPlan(F.plan) }; if (F.sum && hash(F.up.map(lkey).sort().join('\n') + JSON.stringify([F.students, F.teachers, F.patch, F.drop])) !== F.sum) throw new Error('sum'); }
    if (!F || (F.kind !== 'elmu-tb-full' && F.kind !== 'elmu-tb-part')) throw new Error('kind');
    const full = F.kind === 'elmu-tb-full', cur = S.lessons, good = l => l && l.id && (+l.c === 1 || +l.c === 2) && +l.d >= 0 && +l.d < 6 && +l.s < +l.e && Array.isArray(l.st);
    const src = full ? F.lessons : window.ElmuPart && Array.isArray(F.up) && F.up.every(good) ? ElmuPart.strip(F.up, S.cfg) : F.up; if (!Array.isArray(src) || !src.length || !src.every(good)) throw new Error('lessons');
    const re = full ? /./ : new RegExp(F.drop.id), out = cur.filter(l => full || (re.test(l.id) && +l.e <= F.drop.e)), stay = cur.filter(l => !out.includes(l)), pool = new Map(), up = [], next = [];
    out.forEach(l => { const k = lkey(l); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(l); });
    let same = 0; const used = new Set();
    src.forEach(l => { const p = pool.get(lkey(l)); if (p && p.length) { const o = p.shift(); used.add(o.id); next.push(o); same++; } else next.push(null); });
    src.forEach((l, i) => { if (next[i]) return; let n = clone(l); delete n.by; delete n.at; if (used.has(n.id) || stay.some(x => x.id === n.id)) n.id = 'f' + uid(); used.add(n.id); next[i] = n; up.push(n); });
    const del = out.filter(l => !used.has(l.id)), fixed = [];
    (F.patch || []).forEach(p => stay.forEach((l, i) => { if (l.sub !== p.sub) return; const n = { ...l, ...p.set }; if (lkey(n) !== lkey(l)) { stay[i] = n; up.push(n); fixed.push([l, n]); } }));
    let cfg = null;
    if (full) { if (F.cfg && JSON.stringify(F.cfg) !== JSON.stringify(S.cfg)) cfg = F.cfg; }
    else { const c = clone(S.cfg); (F.students || []).forEach(x => { const s = c.students.find(y => y.n === x.n); if (s) Object.assign(s, x); else c.students.push({ n: x.n, t: x.t || '', lv: x.lv || '', m: x.m || '' }); }); (F.teachers || []).forEach(t => { if (!c.teachers.includes(t)) c.teachers.push(t); }); if (JSON.stringify(c) !== JSON.stringify(S.cfg)) cfg = c; }
    const changed = [...del, ...cur.filter(l => up.some(u => u.id === l.id))];
    return { title: F.title || (full ? '저장해 둔 시간표' : '시간표 바꾸기'), notes: F.notes || [], up, del: del.map(l => l.id), cfg, same: same + stay.length - fixed.length, nup: up.length - fixed.length, ndel: del.length, fixed, clash: clashAll([...stay, ...next]), late: F.base ? changed.filter(l => (l.at || '') > F.base) : [] };
  }
  const bak = () => { try { return JSON.parse(store.get('elmu-tb-bak') || 'null'); } catch (e) { return null; } };
  function fileHtml() {
    if (!PL) {
      const b = bak();
      return `<div class="fl"><div class="lb">파일로 한 번에 바꾸기</div><p class="note" style="margin-top:0">받은 시간표 파일을 고르면 무엇이 달라지는지 먼저 보여 줘요. 확인을 눌러야 바뀌어요.</p><label class="im-drop" style="min-height:0"><input type="file" id="fl-in"><b>시간표 파일 고르기</b></label><details style="margin-top:8px"><summary class="note" style="cursor:pointer;margin:0">파일 대신 내용 붙여넣기</summary><textarea id="fl-tx" aria-label="시간표 내용" style="min-height:110px;margin-top:6px"></textarea><button type="button" id="fl-read" style="margin-top:6px">달라지는 내용 보기</button></details></div>
<div class="fl"><div class="lb">지금 시간표 저장해 두기</div><button type="button" id="fl-save">파일로 저장</button>${b ? ` <button type="button" id="fl-back">바꾸기 전으로 되돌리기 (${esc(b.at)})</button>` : ''}</div>`;
    }
    const li = (a, n) => `<ul class="note" style="margin:4px 0 0;padding-left:18px">${a.slice(0, n).map(x => `<li>${esc(x)}</li>`).join('')}${a.length > n ? `<li>그 밖에 ${a.length - n}개</li>` : ''}</ul>`;
    return `<div class="fl"><div class="lb" style="font-size:18px">${esc(PL.title)}</div>${PL.notes.length ? li(PL.notes, 30) : ''}</div>
<div class="fl"><b>새로 들어가는 수업 ${PL.nup}개 · 빠지는 수업 ${PL.ndel}개 · 그대로 ${PL.same}개</b>${PL.fixed.length ? li(PL.fixed.map(([a, n]) => `${lineTxt(a)} → ${fmt(n.s)}–${fmt(n.e)}${n.tc ? ' · ' + n.tc : ''}`), 8) : ''}</div>
<div class="fl"><b>${PL.clash.length ? `바꾸면 겹치는 곳 ${PL.clash.length}개` : '겹치는 수업은 없어요'}</b>${PL.clash.length ? li([...new Set(PL.clash)], 8) : ''}</div>
${PL.late.length ? `<div class="fl"><b>그 사이에 고친 수업 ${PL.late.length}개도 이 파일 내용으로 바뀌어요</b>${li(PL.late.map(l => `${lineTxt(l)} (${l.by || ''} ${(l.at || '').slice(5)})`), 12)}</div>` : ''}
<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pri" id="fl-go"${PL.nup + PL.ndel + PL.fixed.length || PL.cfg ? '' : ' disabled'}>이대로 바꾸기</button><button type="button" id="fl-no">그만두기</button></div>`;
  }
  function showPlan(F) { try { PL = planFile(F); $('#se-msg').textContent = ''; drawSet(); $('#se-body').scrollTop = 0; } catch (e) { PL = null; drawSet(); toast(e.message === 'sum' ? '내용이 중간에 달라졌어요. 처음부터 다시 붙여 넣어 주세요.' : '시간표 파일이 아니에요. 받은 파일을 다시 골라 주세요.'); } }
  function fileClick(b) {
    if (b.id === 'fl-read') { let F = null; try { F = JSON.parse($('#fl-tx').value); } catch (x) {} showPlan(F); return; }
    if (b.id === 'fl-no') { PL = null; drawSet(); return; }
    if (b.id === 'fl-back') { const k = bak(); if (k) showPlan({ kind: 'elmu-tb-full', title: `${k.at} 시간표로 되돌리기`, lessons: k.lessons, cfg: k.cfg }); return; }
    const n = new Date(), at = `${n.getMonth() + 1}/${n.getDate()} ${pad(n.getHours())}:${pad(n.getMinutes())}`, now = { kind: 'elmu-tb-full', title: `${at}에 저장한 시간표`, at, lessons: S.lessons, cfg: S.cfg };
    if (b.id === 'fl-save') { const u = URL.createObjectURL(new Blob([JSON.stringify(now)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `엘뮤 시간표 ${n.getMonth() + 1}월${n.getDate()}일 ${pad(n.getHours())}시${pad(n.getMinutes())}분.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
    if (b.id === 'fl-go' && PL) {
      const p = PL; PL = null; store.set('elmu-tb-bak', JSON.stringify({ at, lessons: S.lessons, cfg: S.cfg }));
      if (p.cfg) { S.cfg = p.cfg; queue({ cfg: true }); }
      UNDO.length = 0; $('#se').close(); apply({ up: p.up, del: p.del }, '시간표를 바꿨어요. 저장이 끝날 때까지 1–2분 창을 열어 두세요.', true);
    }
  }
  $('#se').addEventListener('change', async e => { if (e.target.id !== 'fl-in' || !e.target.files[0]) return; let F = null; try { F = JSON.parse(await e.target.files[0].text()); } catch (x) {} showPlan(F); });

  // ---------- 학생·설정 ----------
  let W = null, seTab = 'st';
  function openSet() {
    PL = null;
    W = { students: S.cfg.students.map(x => ({ ...x, o: x.n })), teachers: S.cfg.teachers.join('\n'), rooms: byFloor(S.cfg.rooms).map(([f, l]) => (f === '그 밖' ? '' : `[${f}]\n`) + l.map(r => r + (isGrand(r) ? ' (그랜드)' : '')).join('\n')).join('\n'), slots: SL().map(x => `${hhmm(x[0])}-${hhmm(x[1])}`).join('\n'), subjects: S.cfg.subjects.map(x => ({ ...x, o: x.n })), paste: false };
    $('#se-msg').textContent = ''; drawSet(); $('#se').showModal();
  }
  function drawSet() {
    $$('#se-tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === seTab));
    const opt = (list, v, none) => (none ? `<option value="">${none}</option>` : '') + list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
    let h = '';
    if (seTab === 'st') {
      h = `<p class="note" style="margin-top:0">구분과 청음 반을 정해 두면 수업에 학생을 넣을 때 ‘초급 반 학생 모두’처럼 한 번에 넣을 수 있어요. 이름을 고치면 시간표에도 같이 바뀌어요.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button type="button" id="se-add">+ 학생 한 명</button><button type="button" id="se-paste-t">${W.paste ? '붙여넣기 닫기' : '여러 명 붙여넣기'}</button><span class="note" style="margin:0;align-self:center">${W.students.length}명</span></div>
${W.paste ? `<div class="fl"><textarea id="se-paste" placeholder="한 줄에 한 명 · 엑셀에서 복사해도 돼요&#10;김하늘	초등~고2	초급&#10;이도윤, 예비고3, 입시"></textarea><div class="note">순서: 이름, 구분, 청음 반. 구분은 ‘고3·N수·재수’가 들어가면 예비고3·N수생, 아니면 초등~고2로 넣어요.</div><button type="button" id="se-paste-go">명단에 넣기</button></div>` : ''}
<table class="stt"><thead><tr><th>이름</th><th>구분</th><th>청음 반</th><th>메모</th><th></th></tr></thead><tbody>${W.students.map((x, i) => `<tr><td><input data-i="${i}" data-f="n" value="${esc(x.n)}" maxlength="20" aria-label="이름"></td><td><select data-i="${i}" data-f="t" aria-label="구분">${opt(TG, x.t, '정하지 않음')}</select></td><td><select data-i="${i}" data-f="lv" aria-label="청음 반">${opt(LV, x.lv, '없음')}</select></td><td><input data-i="${i}" data-f="m" value="${esc(x.m || '')}" maxlength="100" placeholder="메모" aria-label="메모"></td><td><button type="button" data-rmst="${i}">빼기</button></td></tr>`).join('')}</tbody></table>`;
    } else if (seTab === 'tr') {
      h = `<div class="row2"><div class="fl"><label for="se-tc">선생님 <span class="mute" style="font-weight:500">· 한 줄에 한 명</span></label><textarea id="se-tc" style="min-height:220px">${esc(W.teachers)}</textarea></div>
<div class="fl"><label for="se-rm">강의실 <span class="mute" style="font-weight:500">· 한 줄에 하나. [3층]처럼 적으면 그 아래 방이 그 층, 뒤에 (그랜드)를 붙이면 그랜드방</span></label><textarea id="se-rm" style="min-height:320px" placeholder="[3층]&#10;A방&#10;[5층]&#10;501호 (그랜드)&#10;502호">${esc(W.rooms)}</textarea></div></div>
<p class="note">피아노 자동 채우기는 5층 방을 먼저 골라 둬요. 학생에게 보내는 사진과 문자에는 ‘3층 A방’, ‘501호’처럼 적혀요.</p>
<div class="fl"><label for="se-sl">피아노 타임 <span class="mute" style="font-weight:500">· 한 줄에 하나, 예: 9:30-10:30 / 2:00-3:00 (1~8시는 오후로 읽어요)</span></label><textarea id="se-sl" style="min-height:130px">${esc(W.slots)}</textarea></div>`;
    } else if (seTab === 'sb') {
      h = `<p class="note" style="margin-top:0">과목 이름과 색이에요. 이름에 ‘청음’이 들어가면 시작·초급·중급·고급1·고급2·서울대 반을, ‘서울대’가 들어가면 예비고3·N수생·초등~고2 반을 고를 수 있어요.</p>
${W.subjects.map((x, i) => `<div class="subj"><input data-si="${i}" data-f="n" value="${esc(x.n)}" maxlength="20" aria-label="과목 이름"><select data-si="${i}" data-f="c" aria-label="색">${Object.keys(HEX).map(c => `<option value="${c}"${c === x.c ? ' selected' : ''}>${HEXN[c]}</option>`).join('')}</select><button type="button" data-rmsb="${i}">빼기</button></div>`).join('')}
<button type="button" id="sb-add">+ 과목 추가</button>`;
    } else if (seTab === 'fl') {
      h = fileHtml();
    } else {
      const ex = S.cfg.students.some(x => x.ex) || S.lessons.some(l => l.ex);
      h = `<div class="fl"><label for="pw-me">내 이름 <span class="mute" style="font-weight:500">· 누가 고쳤는지 시트에 남아요</span></label><input id="pw-me" value="${esc(ME)}" maxlength="20"></div>
<div class="fl"><div class="lb">비밀번호 바꾸기 <small>원장님께도 새 비밀번호를 알려 주세요</small></div><div class="row2"><input id="pw-new" type="password" placeholder="새 비밀번호 (4글자 이상)" autocomplete="new-password"><input id="pw-new2" type="password" placeholder="한 번 더" autocomplete="new-password"></div><button type="button" id="pw-go" style="margin-top:8px">비밀번호 바꾸기</button></div>
<div class="fl"><div class="lb">예시</div><p class="note" style="margin-top:0">지어낸 학생 24명과 수업으로 어떻게 보이는지 볼 수 있어요. 예시는 [예시 지우기]로 한 번에 없어져요.</p>
<button type="button" id="ex-go"${S.lessons.some(l => inCamp(l) && !l.ex) ? ' disabled title="이 캠프에 이미 수업이 있어요"' : ''}>예시로 채워 보기 (${CAMPS[V.camp].name})</button> <button type="button" id="ex-del"${ex ? '' : ' disabled'}>예시 지우기</button></div>
<div class="fl"><div class="lb">지우기·잠그기</div><button type="button" class="danger" id="wipe">${CAMPS[V.camp].name} 수업 모두 지우기</button> <button type="button" id="lock-me">이 기기에서 잠그기</button></div>`;
    }
    $('#se-body').innerHTML = h;
    $('#se-ok').hidden = seTab === 'pw' || seTab === 'fl';
  }
  const tgOf = s => /고3|n수|N수|재수|삼수|수능/.test(s) ? TG[0] : s ? TG[1] : '';
  $('#se').addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.i != null) W.students[+t.dataset.i][t.dataset.f] = t.value;
    else if (t.dataset.si != null) W.subjects[+t.dataset.si][t.dataset.f] = t.value;
    else if (t.id === 'se-tc') W.teachers = t.value;
    else if (t.id === 'se-rm') W.rooms = t.value;
    else if (t.id === 'se-sl') W.slots = t.value;
  });
  $('#se').addEventListener('change', e => { const t = e.target; if (t.dataset.i != null) W.students[+t.dataset.i][t.dataset.f] = t.value; if (t.dataset.si != null) W.subjects[+t.dataset.si][t.dataset.f] = t.value; });
  $('#se').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { seTab = b.dataset.t; PL = null; drawSet(); return; }
    if (b.id && b.id.startsWith('fl-')) { fileClick(b); return; }
    if (b.id === 'se-add') { W.students.push({ n: '', t: '', lv: '', m: '' }); drawSet(); const ins = $$('#se-body input[data-f=n]'); ins[ins.length - 1]?.focus(); return; }
    if (b.id === 'se-paste-t') { W.paste = !W.paste; drawSet(); if (W.paste) $('#se-paste').focus(); return; }
    if (b.id === 'se-paste-go') {
      let n = 0;
      $('#se-paste').value.split(/\r?\n/).forEach(line => {
        const p = line.split(/\t|,|\s+/).map(x => x.trim()).filter(Boolean);
        if (!p[0] || W.students.some(x => x.n === p[0])) return;
        const rest = p.slice(1).join(' ');
        W.students.push({ n: p[0].slice(0, 20), t: TG.includes(p[1]) ? p[1] : tgOf(rest), lv: LV.find(v => rest.includes(v)) || '', m: '' }); n++;
      });
      W.paste = false; drawSet(); $('#se-msg').textContent = `${n}명을 넣었어요. [저장]을 눌러 주세요.`; return;
    }
    if (b.dataset.rmst) { W.students.splice(+b.dataset.rmst, 1); drawSet(); return; }
    if (b.dataset.rmsb) { W.subjects.splice(+b.dataset.rmsb, 1); drawSet(); return; }
    if (b.id === 'sb-add') { W.subjects.push({ n: '', c: 'gray' }); drawSet(); return; }
    if (b.id === 'pw-go') {
      const a = $('#pw-new').value, c = $('#pw-new2').value;
      if (a.length < 4) { $('#se-msg').textContent = '새 비밀번호는 4글자 이상이에요.'; return; }
      if (a !== c) { $('#se-msg').textContent = '두 칸이 달라요.'; return; }
      $('#se-msg').textContent = '바꾸는 중…';
      await post({ action: 'tbPass', key: KEY, newKey: a });
      await sleep(1200);
      const r = await jp({ action: 'tbRead', key: a }).catch(() => ({}));
      if (r.ok) { KEY = a; store.set(KK, a, !!localStorage.getItem(KK)); $('#se-msg').textContent = '비밀번호를 바꿨어요.'; $('#pw-new').value = $('#pw-new2').value = ''; }
      else $('#se-msg').textContent = '바뀌지 않았어요. 잠시 후 다시 해 주세요.';
      return;
    }
    if (b.id === 'ex-go') { sample(); $('#se').close(); return; }
    if (b.id === 'ex-del') {
      const ids = S.lessons.filter(l => l.ex).map(l => l.id);
      S.cfg.students = S.cfg.students.filter(x => !x.ex);
      S.cfg.teachers = S.cfg.teachers.filter(x => !EX.teachers.includes(x) || S.lessons.some(l => !l.ex && l.tc === x));
      S.cfg.rooms = S.cfg.rooms.filter(x => !EX.rooms.includes(x) || S.lessons.some(l => !l.ex && l.rm === x));
      queue({ cfg: true }); $('#se').close();
      apply({ del: ids }, `예시를 지웠어요`, true); return;
    }
    if (b.id === 'wipe') {
      if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; return; }
      const ids = S.lessons.filter(ofCamp).map(l => l.id);
      $('#se').close(); apply({ del: ids }, `${CAMPS[V.camp].name} 수업 ${ids.length}개를 지웠어요`); return;
    }
    if (b.id === 'lock-me') { store.del(KK); KEY = ''; $('#se').close(); showLock('key'); return; }
  });
  $('#se').addEventListener('change', e => { if (e.target.id === 'pw-me') { ME = e.target.value.trim(); store.set('elmu-name', ME); $('#se-msg').textContent = '이름을 바꿨어요.'; } });
  $('#se-ok').addEventListener('click', () => {
    const names = W.students.map(x => x.n.trim()).filter(Boolean);
    const dup = names.find((n, i) => names.indexOf(n) !== i);
    if (dup) { $('#se-msg').textContent = `‘${dup}’ 이름이 두 번 있어요. 하나는 ‘${dup}2’처럼 바꿔 주세요.`; return; }
    const ren = {}, keep = new Set(names);
    W.students.forEach(x => { if (x.o && x.n.trim() && x.o !== x.n.trim()) ren[x.o] = x.n.trim(); });
    const gone = S.cfg.students.map(x => x.n).filter(n => !keep.has(n) && !ren[n]);
    const subRen = {};
    W.subjects.forEach(x => { if (x.o && x.n.trim() && x.o !== x.n.trim()) subRen[x.o] = x.n.trim(); });
    S.cfg.students = W.students.filter(x => x.n.trim()).map(x => { const o = { n: x.n.trim(), t: x.t || '', lv: x.lv || '', m: (x.m || '').trim() }; if (x.ex) o.ex = 1; if (x.h) o.h = x.h; if (x.off) o.off = x.off; return o; });
    const lines = s => [...new Set(s.split(/\r?\n|,/).map(x => x.trim()).filter(Boolean))];
    S.cfg.teachers = lines(W.teachers);
    { let f = ''; const rs = [], fl = {}, gr = []; W.rooms.split(/\r?\n/).map(x => x.trim()).filter(Boolean).forEach(x => { const m = /^\[?\s*((?:지하\s*)?\d+\s*층|B\d+)\s*\]?$/.exec(x); if (m) { f = m[1].replace(/\s+/g, ''); return; } const g = /\(?\s*그랜드\s*\)?\s*$/.test(x); const n = x.replace(/\(?\s*그랜드\s*\)?\s*$/, '').trim(); if (!n || rs.includes(n)) return; rs.push(n); if (f) fl[n] = f; if (g) gr.push(n); }); S.cfg.rooms = rs; S.cfg.floor = fl; S.cfg.grand = gr; S.cfg.roomsV = ROOMS_V; }
    const sl = W.slots.split(/\r?\n|,/).map(parseSlot).filter(x => x && x[0] >= 360 && x[1] <= 1440).sort((a, b) => a[0] - b[0]);
    S.cfg.slots = sl; A.slots = null;
    const subs = W.subjects.filter(x => x.n.trim()).map(x => ({ n: x.n.trim(), c: x.c || 'gray' }));
    S.cfg.subjects = subs.length ? subs : defCfg().subjects;
    const up = [];
    S.lessons.forEach(l => {
      let ch = false; const st = (l.st || []).map(n => ren[n] ? (ch = true, ren[n]) : n).filter(n => gone.includes(n) ? (ch = true, false) : true);
      const sub = subRen[l.sub] ? (ch = true, subRen[l.sub]) : l.sub;
      if (ch) up.push({ ...l, st, sub });
    });
    queue({ cfg: true });
    if (up.length) apply({ up }, `학생·설정을 저장했어요 · 수업 ${up.length}개에 반영`, true); else { render(); toast('학생·설정을 저장했어요'); }
    $('#se').close();
  });
  $('#b-set').addEventListener('click', openSet);
  // 반 바꾸기: 화면과 계산은 grp.js (앱과 같이 써요)
  const openGrp = n => {
    if (RO || !window.ElmuGrp) return;
    ElmuGrp.open({
      lessons: () => S.lessons, cfg: () => S.cfg, me: () => ME, toast: t => toast(t), api: { jp, post, key: () => KEY },
      commit: (ch, cfg, msg) => { if (RO) return; S.cfg = cfg; queue({ cfg: true }); UNDO.length = 0; apply(ch, msg, true); },
      show: n => { V.view = 'st'; V.who.st = n; render(); }, add: () => openPart('st')
    }, n);
  };
  $('#b-grp').addEventListener('click', () => openGrp());

  // 인원 관리: 학생이 오는 주와 날 (part.js, 앱과 같이 써요)
  const openPart = as => {
    if (RO || !window.ElmuPart) return;
    ElmuPart.open({
      lessons: () => S.lessons, cfg: () => S.cfg, me: () => ME, api: { jp, post, key: () => KEY },
      idle: () => !saving && pendEmpty(), hold: b => { saving = b; }, adopt: r => { UNDO.length = 0; adopt(r); render(); setState('', okTxt(S.at || '방금')); }, classes: n => openGrp(n)
    }, as);
  };
  $('#b-part').addEventListener('click', () => openPart());

  // 출석표에서 ‘예정된 불참’이면 그날 청음·특강·피아노에서 저절로 빼요. 표시를 지우면 다시 넣어요 (part.js)
  if (!TEACHER && window.ElmuPart) ElmuPart.watch({
    ready: () => !!KEY && !RO && S.lessons.length > 0 && !saving && pendEmpty() && !document.hidden && !$$('dialog').some(d => d.open) && $('#lock').hidden, jp, key: () => KEY, poll: () => poll(),
    lessons: () => S.lessons, cfg: () => S.cfg, commit: (ch, cfg, msg) => { if (RO) return; S.cfg = cfg; queue({ cfg: true }); UNDO.length = 0; apply(ch, msg, true); }
  });

  // 일정 바꾸기: 특강 날짜 · 피아노 선생님
  const openDay = id => {
    if (RO || !window.ElmuGrp || !window.ElmuSup) return;
    ElmuGrp.openDay({
      lessons: () => S.lessons, cfg: () => S.cfg, me: () => ME, toast: t => toast(t), api: { jp, post, key: () => KEY },
      commit: (ch, cfg, msg) => { if (RO) return; S.cfg = cfg; queue({ cfg: true }); UNDO.length = 0; apply(ch, msg, true); },
      calDone: () => { if (parent !== window) parent.postMessage('elmu-cal', location.origin); if (window.opener) try { window.opener.postMessage('elmu-cal', location.origin); } catch (e) {} setTimeout(chkDay, 4000); }
    }, id);
  };
  $('#b-day').addEventListener('click', () => openDay());
  // 달력과 시간표의 특강 날짜가 다르면 단추에 알려 줘요. 캘린더의 ‘날짜 바꾸기’로 들어오면 바로 열어요
  let dayQ = (/[?&]day=([\w-]+)/.exec(location.search) || [])[1] || '';
  async function chkDay() {
    if (RO || !KEY || !S.lessons.length || !window.ElmuGrp) return;
    if (dayQ) { const id = dayQ; dayQ = ''; history.replaceState(null, '', location.pathname); openDay(id); }
    try { const r = await jp({ action: 'cal' }), mm = ElmuGrp.mismatch(S.lessons, r.events || []), n = mm.moved.length + mm.tbOnly.length; $('#b-day').textContent = n ? `일정 바꾸기 · 확인 ${n}` : '일정 바꾸기'; $('#b-day').style.color = n ? '#c8102e' : ''; } catch (e) {}
  }
  { const t = setInterval(() => { if (!RO && KEY && S.lessons.length) { clearInterval(t); chkDay(); setInterval(() => { if (!document.hidden) chkDay(); }, 180000); } }, 1000); }

  // ---------- 예시 ----------
  const EX = {
    teachers: ['김선생', '이선생', '박선생', '최선생'],
    rooms: [],
    students: [['김하늘', 0, '입시'], ['이도윤', 0, '입시'], ['박서연', 0, '고급'], ['최지우', 0, '입시'], ['정하준', 0, '고급'], ['강민서', 0, '입시'], ['조예린', 0, '고급'], ['윤시우', 0, '입시'], ['장서아', 1, '중급'], ['임도현', 1, '초급'], ['한지안', 1, '중급'], ['오하윤', 1, '초급'], ['서준우', 1, '고급'], ['신유나', 1, '중급'], ['권태오', 1, '초급'], ['황보은', 1, '중급'], ['안지호', 1, '고급'], ['송하린', 1, '초급'], ['전우진', 1, '중급'], ['홍나연', 1, '고급'], ['고은찬', 1, '초급'], ['문채아', 1, '중급'], ['양시온', 0, '고급'], ['배수아', 1, '초급']]
  };
  function sample() {
    const c = +V.camp;
    EX.teachers.forEach(t => { if (!S.cfg.teachers.includes(t)) S.cfg.teachers.push(t); });
    defRooms().forEach(r => { if (!S.cfg.rooms.includes(r)) { S.cfg.rooms.push(r); S.cfg.floor[r] = defFloor()[r]; } });
    EX.students.forEach(([n, t, lv]) => { if (!stuOf(n)) S.cfg.students.push({ n, t: TG[t], lv, m: '', ex: 1 }); });
    const ofLv = lv => S.cfg.students.filter(x => x.ex && x.lv === lv).map(x => x.n);
    const ofT = t => S.cfg.students.filter(x => x.ex && x.t === t).map(x => x.n);
    const up = [];
    const ear = [['초급', 570, 'A방', '김선생'], ['중급', 630, 'B방', '이선생'], ['고급', 690, 'A방', '박선생'], ['입시', 840, 'B방', '최선생']];
    ear.forEach(([lv, s, rm, tc], i) => { const g = 'gx' + i + uid(); for (let d = 0; d < 5; d++) { const ss = d === 2 && lv === '고급' ? 900 : s; up.push({ id: uid() + 'e' + i + d, c, d, s: ss, e: ss + 60, sub: '그룹 청음', lv, tc, rm, st: ofLv(lv), m: '', g, ex: 1 }); } });
    const sg = 'gs' + uid(), sg2 = 'gt' + uid();
    [0, 4].forEach(d => {
      up.push({ id: uid() + 's' + d, c, d, s: 960, e: 1080, sub: '서울대·한예종', lv: TG[0], tc: '박선생', rm: 'C방', st: ofT(TG[0]), m: '', g: sg, ex: 1 });
      up.push({ id: uid() + 't' + d, c, d, s: 1110, e: 1200, sub: '서울대·한예종', lv: TG[1], tc: '이선생', rm: 'C방', st: ofT(TG[1]), m: '', g: sg2, ex: 1 });
    });
    up.push({ id: uid() + 'h', c, d: 1, s: 1110, e: 1230, sub: '화성', lv: '', tc: '김선생', rm: 'D방', st: ofT(TG[0]).slice(0, 5), m: '', g: '', ex: 1 });
    up.push({ id: uid() + 'x', c, d: 0, s: 600, e: 660, sub: '시창', lv: '', tc: '최선생', rm: 'E방', st: ['임도현'], m: '예시 · 일부러 겹치게', g: '', ex: 1 });
    up.forEach(l => { const i = S.lessons.findIndex(x => x.id === l.id); if (i < 0) S.lessons.push(l); });
    const { add } = autoFill({ c, days: new Set([0, 1, 2, 3, 4]), len: 60, n: 1, rooms: new Set(defRooms().filter(r => /^5\d\d호$/.test(r))), t: '모두', s: 600, e: 1260, slots: SL(), ex: true });
    S.lessons = S.lessons.filter(l => !up.includes(l));
    up.push(...add);
    queue({ cfg: true });
    V.view = 'mx'; V.day = 0;
    apply({ up }, `예시 수업 ${up.length}개를 넣었어요 · 빨간 곳이 겹치는 곳이에요`);
  }

  // ---------- 내보내기 ----------
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  }
  function personText(kind, name) {
    const L = VL(kind).filter(l => inCamp(l) && match(l, kind, name)).sort((a, b) => a.d - b.d || a.s - b.s);
    const c = CAMPS[V.camp];
    const lines = [`${name}${kind === 'tc' ? ' 선생님' : ''} 시간표 · ${c.name} ${c.range}`];
    for (let d = 0; d < DAYS.length; d++) {
      const day = L.filter(l => +l.d === d);
      if (!day.length) continue;
      day.forEach((l, i) => {
        const who = kind === 'st' ? '' : (l.st || []).length === 1 ? l.st[0] + ' · ' : '';
        lines.push(`${i ? '　 ' : DAYS[d] + ' '} ${fmtK(l.s)}–${fmt(l.e)} ${who}${title(l)}${l.rm ? ' · ' + roomL(l.rm) : ''}${kind !== 'tc' && l.tc ? ' · ' + l.tc : ''}`);
      });
    }
    if (lines.length === 1) lines.push('아직 수업이 없어요.');
    lines.push('※ 강의실은 바뀔 수 있어요. 수업 전에 꼭 확인해 주세요.');
    return lines.join('\n');
  }
  function dayText(d) {
    const c = CAMPS[V.camp], day = S.lessons.filter(l => inCamp(l) && +l.d === d);
    const lines = [`${DAYS[d]}요일 학생 시간표 · ${c.name} ${V.wk}주 (${datesTxt(V.camp, d)})`];
    sortedStudents().forEach(x => {
      const L = day.filter(l => (l.st || []).includes(x.n)).sort((a, b) => a.s - b.s);
      lines.push(`${x.n}: ${L.length ? L.map(l => `${fmtK(l.s)} ${short(l.sub)}${l.lv ? ' ' + l.lv : ''}${l.rm ? '(' + roomL(l.rm) + ')' : ''}`).join(' · ') : '수업 없음'}`);
    });
    return lines.join('\n');
  }
  $('#b-text').addEventListener('click', async () => {
    if (V.view === 'mx') await copyText(dayText(V.day));
    else { if (!V.who[V.view]) return; const f = fullOf(); await copyText(f ? ElmuWhole.text(wholeOf(f)) : personText(V.view, V.who[V.view])); }
    toast('문자로 복사했어요. 카톡에 붙여 넣으면 돼요');
  });

  const FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, t, w) { if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  // lines: [{ t: ['나눠도 되는', '조각들'], j: ' ', f: 800, z: 29, c }] · 칸보다 크면 줄을 나누고, 그래도 크면 글자를 줄여요. 글자를 자르지 않아요.
  function putText(g, lines, x, y, w, h) {
    let out;
    for (let k = 1; k >= .4; k -= .04) {
      out = []; let hh = 0, ok = true;
      for (const l of lines) {
        g.font = `${l.f} ${l.z * k}px ${FONT}`; let row = '';
        const push = () => { if (g.measureText(row).width > w) ok = false; out.push([row, g.font, l.c, l.z * k]); hh += l.z * k * 1.3; };
        l.t.filter(Boolean).forEach(p => { const n = row ? row + l.j + p : p; if (row && g.measureText(n).width > w) { push(); row = p; } else row = n; });
        if (row) push();
      }
      if (ok && hh <= h) break;
    }
    let ty = y; out.forEach(([t, f, c, z]) => { g.font = f; g.fillStyle = c; g.fillText(t, x, ty + z * 1.02); ty += z * 1.3; });
  }
  function drawWeek(kind, name) {
    const c = CAMPS[V.camp], L = VL(kind).filter(l => inCamp(l) && match(l, kind, name)), N = dayN(L);
    const h0 = Math.min(9, ...L.map(l => Math.floor(l.s / 60))), h1 = Math.max(16, ...L.map(l => Math.ceil(l.e / 60))); // 수업이 없는 저녁은 빼요
    const PX = 60, AX = 110, cw = 274, Wd = PX * 2 + AX + cw * N, HHc = 132, top0 = 330, H = (h1 - h0) * HHc;
    const cv = document.createElement('canvas'); cv.width = Wd; cv.height = top0 + H + 120;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#111'; g.fillRect(0, 0, Wd, 14);
    g.textBaseline = 'alphabetic';
    g.font = `800 66px ${FONT}`; g.fillText(`${name}${kind === 'tc' ? ' 선생님' : ''} 시간표`, PX, 118);
    g.fillStyle = '#666'; g.font = `500 30px ${FONT}`; g.fillText(`${c.name} · ${wkLabel(V.camp, +V.wk)} · ELMU 작곡입시`, PX, 172);
    const cnt = {}; L.forEach(l => { cnt[l.sub] = (cnt[l.sub] || 0) + 1; });
    let x = PX; g.font = `700 28px ${FONT}`;
    Object.entries(cnt).forEach(([k, n]) => { g.fillStyle = col(k)[0]; rr(g, x, 210, 22, 22, 5); g.fill(); g.fillStyle = '#111'; const t = `${short(k)} ${n}`; g.fillText(t, x + 32, 231); x += 32 + g.measureText(t).width + 30; });
    const min = L.reduce((a, l) => a + l.e - l.s, 0);
    g.fillStyle = '#444'; g.font = `600 28px ${FONT}`; g.fillText(`한 주 ${L.length}건 · ${durTxt(min)}`, x + 6, 231);
    const gx = PX + AX;
    DAYS.slice(0, N).forEach((d, i) => { g.fillStyle = '#111'; g.font = `800 36px ${FONT}`; g.fillText(d, gx + i * cw + 14, 282); g.fillStyle = '#666'; g.font = `500 22px ${FONT}`; g.fillText(datesTxt(V.camp, i), gx + i * cw + 14, 314); });
    g.fillStyle = '#111'; g.fillRect(PX, top0 - 4, Wd - PX * 2, 4);
    g.strokeStyle = '#e6e6e3'; g.lineWidth = 2;
    for (let h = 0; h <= h1 - h0; h++) { g.beginPath(); g.moveTo(gx, top0 + h * HHc); g.lineTo(gx + N * cw, top0 + h * HHc); g.stroke(); g.fillStyle = '#666'; g.font = `500 24px ${FONT}`; g.textAlign = 'right'; if (h < h1 - h0) g.fillText(axLabel(h0 + h), gx - 14, top0 + h * HHc + (h ? 9 : 26)); g.textAlign = 'left'; }
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(gx + i * cw, top0); g.lineTo(gx + i * cw, top0 + H); g.stroke(); }
    for (let d = 0; d < N; d++) {
      const day = L.filter(l => +l.d === d), ln = lanes(day);
      day.forEach(l => {
        const { k, n } = ln.get(l.id), [a, f, t] = col(l.sub), one = (l.st || []).length === 1;
        const bx = gx + d * cw + 4 + k * (cw - 8) / n, bw = (cw - 8) / n - 4;
        const by = top0 + (l.s - h0 * 60) / 60 * HHc + 3, bh = Math.max(30, (l.e - l.s) / 60 * HHc - 6);
        g.fillStyle = f; rr(g, bx, by, bw, bh, 12); g.fill();
        g.fillStyle = a; g.save(); rr(g, bx, by, bw, bh, 12); g.clip(); g.fillRect(bx, by, 8, bh); g.restore();
        if (CL.bad.has(l.id)) { g.strokeStyle = '#e4002b'; g.lineWidth = 4; rr(g, bx + 2, by + 2, bw - 4, bh - 4, 10); g.stroke(); g.strokeStyle = '#e6e6e3'; g.lineWidth = 2; }
        g.save(); rr(g, bx, by, bw, bh, 12); g.clip();
        const cnt1 = (l.st || []).length, what = l.ot ? (l.lv || short(l.sub)) : title(l), tm = `${fmt(l.s)}–${fmt(l.e)}`;
        // 학생: 수업 이름 / 시간 · 호실   선생님: 수업(학생) / 시간 · 호실   강의실: 수업(학생) / 시간 · 선생님
        const t1 = kind === 'st' ? titleSt(l.ot ? { ...l, sub: what, lv: '' } : l).split(' ') : one ? [l.st[0], l.ot ? what : short(l.sub)] : [...what.replace('그룹 청음', '청음').split(' '), cnt1 ? cnt1 + '명' : ''];
        putText(g, [{ t: t1, j: ' ', f: 800, z: 29, c: t }, { t: [tm, kind === 'rm' ? l.tc : l.rm], j: ' · ', f: 700, z: 25, c: t }], bx + 20, by + 10, bw - 30, bh - 14);
        g.restore();
      });
    }
    g.font = `700 28px ${FONT}`; g.fillStyle = '#e4002b'; g.fillText('※ 강의실은 바뀔 수 있어요. 수업 전에 꼭 확인해 주세요.', PX, top0 + H + 70);
    const now = new Date(); g.textAlign = 'right'; g.fillStyle = '#888'; g.font = `500 24px ${FONT}`;
    g.fillText(`${now.getMonth() + 1}/${now.getDate()} ${now.getHours() < 12 ? '오전' : '오후'} ${((now.getHours() + 11) % 12) + 1}:${pad(now.getMinutes())} 기준`, Wd - PX, top0 + H + 70); g.textAlign = 'left';
    return cv;
  }
  const toBlob = cv => new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  const fontsReady = () => Promise.race([Promise.all([document.fonts.load(`800 66px ${FONT}`, '가'), document.fonts.load(`500 24px ${FONT}`, '가')]), sleep(2500)]).catch(() => {});
  $('#b-jpg').addEventListener('click', async () => {
    if (V.view === 'all') { await fontsReady(); computeClashes(); download(await toBlob(drawAll()), `전체 시간표 ${datesTxt(V.camp, V.day).replace('/', '월 ')}일.jpg`); return; }
    if (V.view === 'rt') { await fontsReady(); download(await toBlob(drawRooms()), `방 시간표 ${datesTxt(V.camp, V.day).replace('/', '월 ')}일.jpg`); return; }
    const name = V.who[V.view]; if (!name) return;
    { const f = fullOf(); if (f) { download(await ElmuWhole.image(wholeOf(f)), `${name} ${f}월 전체 일정.jpg`); return; } }
    await fontsReady(); computeClashes();
    download(await toBlob(drawWeek(V.view, name)), `${name}${V.view === 'tc' ? ' 선생님' : ''} 시간표 ${CAMPS[V.camp].name} ${V.wk}주.jpg`);
  });
  $('#b-zip').addEventListener('click', async e => {
    const b = e.currentTarget;
    const st = sortedStudents().map(x => x.n).filter(n => S.lessons.some(l => inCamp(l) && (l.st || []).includes(n)));
    if (!st.length) { toast('수업이 있는 학생이 아직 없어요'); return; }
    if (!window.JSZip) { toast('ZIP 도구를 불러오지 못했어요. 새로 고침 해 주세요'); return; }
    b.disabled = true; await fontsReady(); computeClashes();
    const zip = new JSZip();
    for (let i = 0; i < st.length; i++) { b.textContent = `만드는 중 ${i + 1}/${st.length}`; zip.file(`${st[i]} 시간표.jpg`, await toBlob(drawWeek('st', st[i]))); await sleep(0); }
    download(await zip.generateAsync({ type: 'blob' }), `${CAMPS[V.camp].name} ${V.wk}주 학생 시간표 ${st.length}명.zip`);
    b.disabled = false; b.textContent = '학생 시간표 한꺼번에';
  });

  // ---------- 선생님 공유 (관리자만) ----------
  const T_URL = new URL('teacher.html', location.href.split(/[?#]/)[0]).href;
  function drawShare(msg, bad) {
    $('#sh-url').value = T_URL;
    $('#sh-st').innerHTML = HASVIEW ? '<b class="on">공유 중</b> 선생님용 비밀번호가 정해져 있어요.' : HASVIEW === false ? '<b>아직 안 열림</b> 비밀번호를 정하면 선생님들이 볼 수 있어요.' : '<b>준비 중</b> 구글 쪽 업데이트가 끝나면 쓸 수 있어요.';
    $('#sh-go').textContent = HASVIEW ? '비밀번호 바꾸기' : '비밀번호 정하기'; $('#sh-go').disabled = HASVIEW == null; $('#sh-off').hidden = !HASVIEW;
    delete $('#sh-off').dataset.arm; $('#sh-off').textContent = '공유 끄기';
    $('#sh-msg').textContent = msg || ''; $('#sh-msg').className = 'note' + (bad ? ' bad' : '');
  }
  $('#b-share').addEventListener('click', () => { $('#sh-pw').value = $('#sh-pw2').value = ''; drawShare(); $('#sh').showModal(); });
  $('#sh-copy').addEventListener('click', async () => { await copyText(`엘뮤 2027 겨울 캠프 시간표 (선생님용, 보기 전용)\n${T_URL}`); drawShare('주소를 복사했어요. 카톡에 붙여 넣고 비밀번호도 알려 주세요.'); });
  async function setView(nk) {
    const b = $('#sh-go'); b.disabled = true; $('#sh-msg').className = 'note'; $('#sh-msg').textContent = '저장하는 중…';
    let ok = false;
    try {
      await post({ action: 'tbSetView', key: KEY, newKey: nk });
      for (let i = 0; i < 4 && !ok; i++) {
        await sleep(1000 + i * 700);
        const r = nk ? await jp({ action: 'tbRead', key: nk, rev: S.rev }) : await jp({ action: 'tbRead', key: KEY });
        ok = nk ? r.ok && r.role === 'view' : r.ok && r.view === false;
      }
    } catch (e) {}
    b.disabled = false;
    if (ok) { HASVIEW = !!nk; $('#sh-pw').value = $('#sh-pw2').value = ''; drawShare(nk ? '저장했어요. 이제 이 비밀번호로는 보기만 할 수 있어요.' : '공유를 껐어요. 선생님들은 더 볼 수 없어요.'); }
    else drawShare('저장되지 않았어요. 잠시 후 다시 해 주세요.', true);
  }
  $('#sh-form').addEventListener('submit', e => {
    e.preventDefault();
    const a = $('#sh-pw').value;
    if (a.length < 4) return drawShare('비밀번호는 4글자 이상이에요.', true);
    if (a !== $('#sh-pw2').value) return drawShare('두 칸의 비밀번호가 달라요.', true);
    if (a === KEY) return drawShare('관리자 비밀번호와 다르게 정해 주세요.', true);
    setView(a);
  });
  $('#sh-off').addEventListener('click', e => { const b = e.currentTarget; if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = '한 번 더 누르면 꺼져요'; return; } setView(''); });

  // ---------- 잠금 ----------
  let lockMode = 'key';
  const ADMIN_PW = '관리자 비밀번호예요. 선생님용은 관리자 화면의 [선생님 공유]에서 따로 정해 주세요.';
  function showLock(need) {
    if (window.ElmuPart) ElmuPart.close();
    lockMode = need === 'set' && !TEACHER ? 'set' : 'key';
    $('#lk-name-w').hidden = TEACHER; $('#lk-home').hidden = TEACHER; $('#lk-t').textContent = TEACHER ? '캠프 시간표 · 선생님용' : '캠프 시간표';
    $('#app').hidden = true; $('#lock').hidden = false;
    $('#lk-msg').textContent = lockMode === 'set' ? '처음 여는 거예요. 원장님과 함께 쓸 비밀번호를 정해 주세요. 학생 이름이 들어가서 잠가 둬요.' : TEACHER ? '보기 전용이에요. 받은 선생님용 비밀번호를 넣어 주세요.' : '학생 이름이 들어 있어서 비밀번호로 잠가 뒀어요.';
    $('#lk-pw2-w').hidden = lockMode !== 'set';
    $('#lk-go').textContent = lockMode === 'set' ? '비밀번호 정하고 들어가기' : '들어가기';
    $('#lk-name').value = ME; $('#lk-err').textContent = '';
    if (!EMB) setTimeout(() => $('#lk-pw').focus(), 50); // 사이트 안에 넣었을 때는 페이지가 아래로 내려가지 않게 자동 포커스를 하지 않아요
  }
  $('#lk-form').addEventListener('submit', async e => {
    e.preventDefault();
    const pw = $('#lk-pw').value, err = $('#lk-err');
    if (pw.length < 4) { err.textContent = '비밀번호는 4글자 이상이에요.'; return; }
    if (lockMode === 'set' && pw !== $('#lk-pw2').value) { err.textContent = '두 칸의 비밀번호가 달라요.'; return; }
    ME = $('#lk-name').value.trim(); if (ME) store.set('elmu-name', ME);
    $('#lk-go').disabled = true; err.textContent = '';
    try {
      if (lockMode === 'set') { await post({ action: 'tbSetPass', key: pw }); await sleep(1200); }
      const r = await jp({ action: 'tbRead', key: pw });
      if (r.ok && TEACHER && r.role === 'admin') err.textContent = ADMIN_PW;
      else if (r.ok) {
        KEY = pw; store.set(KK, pw, $('#lk-keep').checked); $('#lk-pw').value = $('#lk-pw2').value = '';
        adopt(r); openApp();
      } else err.textContent = r.need === 'set' ? '비밀번호가 아직 저장되지 않았어요. 한 번 더 눌러 주세요.' : '비밀번호가 맞지 않아요.';
    } catch (x) { err.textContent = '구글 시트에 연결하지 못했어요. 잠시 후 다시 해 주세요.'; }
    $('#lk-go').disabled = false;
  });
  let openQ = (/[?&]open=(set)\b/.exec(location.search) || [])[1];
  function openApp() { $('#lock').hidden = true; $('#app').hidden = false; setState('', okTxt((S.at || '') + ' 불러옴')); render(); if (openQ && !RO) { openQ = ''; openSet(); } }

  async function boot() {
    try {
      const r = await jp({ action: 'tbRead', key: KEY || '' });
      if (r.ok && TEACHER && r.role === 'admin') { KEY = ''; store.del(KK); showLock('key'); $('#lk-err').textContent = ADMIN_PW; } // 관리자 비밀번호가 선생님들께 나가지 않게
      else if (r.ok) { adopt(r); openApp(); } else showLock(r.need);
    } catch (e) { showLock(KEY ? 'key' : 'key'); $('#lk-err').textContent = '구글 시트에 연결하지 못했어요. 새로 고침 해 주세요.'; }
  }
  setInterval(() => poll(), 25000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  window.addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(render, 150); });
  window.addEventListener('beforeunload', e => { if (!pendEmpty() || saving) { e.preventDefault(); e.returnValue = ''; } });
  window.__tb = { S, V, apply, render, computeClashes: () => (computeClashes(), CL), drawWeek, autoFill };
  boot();
})();
