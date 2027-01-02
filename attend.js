// 엘뮤 2027 겨울 캠프 출석표 · 관리자와 선생님 모두 누를 수 있어요. 시간표는 바꾸지 않아요.
// 학생 이름과 출석은 구글 시트에만 있고, 비밀번호가 맞을 때만 받아 와요.
(() => {
  const URL0 = 'https://script.google.com/macros/s/AKfycbwqj7bigiiDZiHZFPHU-y6auf8iA6__tobku2qa16cBLJ2dVegI1LcIrt9qLpU2WPIFTA/exec';
  const $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v, keep = true) { try { (keep ? localStorage : sessionStorage).setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} }
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms)), pad = n => String(n).padStart(2, '0');
  const DN = ['일', '월', '화', '수', '목', '금', '토'], NAME = { O: '출석', L: '지각', X: '결석', N: '예정된 불참' }, SIGN = { O: '○', L: '△', X: '✕', N: 'x' };

  // 수업일: 1/4~1/29, 2/15~2/26 월~금
  const DAYS = [];
  [[0, 4, 26], [1, 15, 12]].forEach(([m, d, n]) => { for (let i = 0; i < n; i++) { const x = new Date(2027, m, d + i); if (x.getDay() % 6) DAYS.push({ k: `2027-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`, m: m + 1, t: `${x.getMonth() + 1}/${x.getDate()}`, w: DN[x.getDay()], mon: x.getDay() === 1 }); } });
  const nowKey = () => { const x = new Date(); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
  const near = () => { const i = DAYS.findIndex(d => d.k >= nowKey()); return i < 0 ? DAYS.length - 1 : i; };

  // 앱 안에서 열리면 앱에 넣은 비밀번호를 그대로 써요
  const APP = (/[?&]app=(admin|teacher)\b/.exec(location.search) || [])[1] || '';
  let KEY = APP ? store.get(APP === 'admin' ? 'elmu-app-akey' : 'elmu-app-tkey') : store.get('elmu-tb-tkey') || store.get('elmu-tb-key'), ROLE = '';
  const BY = () => ROLE === 'admin' ? '관리자' : '선생님'; // 이름은 묻지 않아요. 누르면 바로 저장돼요
  let S = { rev: '', students: [], marks: new Map(), at: '' };
  const V = { t: 'day', i: near() };
  const pend = new Map(); let saving = false, timer = 0, fails = 0;
  const id = (d, n) => d + '|' + n;
  const val = (d, n) => { const k = id(d, n); return pend.has(k) ? pend.get(k).v : (S.marks.get(k) || [''])[0]; };

  function jp(q, ms = 20000) {
    return new Promise((ok, no) => {
      const cb = 'at' + Math.random().toString(36).slice(2), s = document.createElement('script');
      const t = setTimeout(() => { done(); no(new Error('timeout')); }, ms), done = () => { clearTimeout(t); s.remove(); delete window[cb]; };
      window[cb] = d => { done(); ok(d); }; s.onerror = () => { done(); no(new Error('network')); };
      s.src = URL0 + '?' + new URLSearchParams({ ...q, callback: cb, t: Date.now() }); document.head.appendChild(s);
    });
  }
  const post = p => fetch(URL0, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(p) });
  function state(c, t) { const e = $('#st'); e.className = 'state' + (c ? ' ' + c : ''); e.querySelector('span').textContent = t; }

  function adopt(r) {
    ROLE = r.role; if (r.same) return false;
    S.rev = r.rev; S.at = r.at; S.students = r.students; S.marks = new Map(r.marks.map(([d, n, v, by, at]) => [id(d, n), [v, by, at]]));
    return true;
  }

  // ---------- 저장 ----------
  function set(list) { // [{d,n,v}]
    if (!list.length) return;
    list.forEach(o => pend.set(id(o.d, o.n), { ...o, q: Math.random() }));
    state('busy', '저장 중…'); render(); clearTimeout(timer); timer = setTimeout(flush, 600);
  }
  async function flush() {
    if (saving || !pend.size) return;
    saving = true; const batch = [...pend.entries()];
    try {
      await post({ action: 'atSave', key: KEY, name: BY(), ops: JSON.stringify(batch.map(([, o]) => ({ d: o.d, n: o.n, v: o.v }))) });
      let ok = false;
      for (let i = 0; i < 4 && !ok; i++) {
        const r = await jp({ action: 'atRead', key: KEY });
        if (!r.ok) { if (r.need) return showLock('비밀번호가 바뀌었어요. 다시 넣어 주세요.'); throw new Error(r.error || ''); }
        adopt(r); ok = batch.every(([k, o]) => (S.marks.get(k) || [''])[0] === o.v);
        if (!ok) await sleep(900 + i * 700);
      }
      if (!ok) throw new Error('retry');
      batch.forEach(([k, o]) => { if (pend.get(k) && pend.get(k).q === o.q) pend.delete(k); });
      fails = 0; state('', `저장됨 · ${S.at}`); render(); link();
    } catch (e) {
      fails++; state('err', fails < 4 ? '저장이 늦어요 · 다시 하는 중' : '저장되지 않았어요 · 인터넷을 확인해 주세요');
    } finally { saving = false; if (pend.size) timer = setTimeout(flush, fails ? Math.min(20000, 2500 * fails) : 300); }
  }
  // ‘예정된 불참’을 시간표에도 맞춰요 (part.js). 열려 있는 관리자 화면에 알리고, 출석표만 열어 둔 관리자는 여기서 바로 해요
  let bc = null, lt = 0, lk = false; try { bc = new BroadcastChannel('elmu-at'); } catch (e) {}
  function link() { if (bc) bc.postMessage(1); if (ROLE !== 'admin' || APP || parent !== window || !window.ElmuPart) return; clearTimeout(lt); lt = setTimeout(sync, 2500); }
  async function sync() {
    if (lk || saving || pend.size) { lt = setTimeout(sync, 2500); return; } lk = true;
    try { const t = await ElmuPart.syncOnce({ jp, post, key: KEY }); if (t) toast(t); } catch (e) {} finally { lk = false; }
  }
  async function poll() {
    if (!KEY || $('#app').hidden || document.hidden || saving || pend.size) return;
    try { const r = await jp({ action: 'atRead', key: KEY, rev: S.rev }); if (!r.ok) { if (r.need) showLock('비밀번호가 바뀌었어요. 다시 넣어 주세요.'); return; } if (saving || pend.size) return; if (adopt(r)) { state('', `자동 저장 · ${S.at} 불러옴`); render(); } } catch (e) {}
  }
  addEventListener('beforeunload', e => { if (pend.size) { e.preventDefault(); e.returnValue = ''; } });
  setInterval(poll, 12000); document.addEventListener('visibilitychange', poll);

  // 이름이 있어야 적을 수 있어요
  let undo = null, tt = 0;
  function toast(t, back) { const e = $('#to'); e.querySelector('span').textContent = t; const b = e.querySelector('button'); b.hidden = !back; undo = back; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, 6000); }

  // ---------- 그리기 ----------
  const ORD = ['고3', '고2', '고1', '중3', '중2', '중1', '초6', '초5', '초4'];
  function groups() {
    const m = new Map(); S.students.forEach(s => { const g = s.g || '학년 미정'; if (!m.has(g)) m.set(g, []); m.get(g).push(s); });
    return [...m].sort((a, b) => (ORD.indexOf(a[0]) + 1 || 99) - (ORD.indexOf(b[0]) + 1 || 99));
  }
  const count = d => { const c = { O: 0, L: 0, X: 0, N: 0, E: 0 }; S.students.forEach(s => c[val(d, s.n) || 'E']++); return c; };
  const who = (d, n) => { const k = id(d, n), m = S.marks.get(k); return val(d, n) === 'N' ? '못 온다고 미리 알림' : !pend.has(k) && m && m[0] ? String(m[2] || '').slice(5).replace('-', '/') : ''; };
  function render() {
    document.querySelectorAll('#sg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === V.t));
    const day = V.t === 'day'; $('#xl').hidden = day || ROLE !== 'admin'; $('#dn').hidden = $('#all').hidden = $('#su').hidden = !day;
    if (day) drawDay(); else drawMonth(+V.t);
  }
  function drawDay() {
    const d = DAYS[V.i], c = count(d.k); $('#dt').textContent = `${d.t.replace('/', '월 ')}일 (${d.w})`;
    document.querySelector('[data-s="-1"]').disabled = !V.i; document.querySelector('[data-s="1"]').disabled = V.i === DAYS.length - 1;
    $('#td').disabled = V.i === near(); $('#td').textContent = DAYS[near()].k === nowKey() ? '오늘' : '첫 수업일'; $('#all').disabled = !c.E;
    $('#su').innerHTML = [['O', '출석'], ['L', '지각'], ['X', '결석'], ['N', '예정 불참'], ['E', '아직']].filter(([k]) => c[k] || k === 'O' || k === 'E').map(([k, t]) => `<span class="${k}">${t} ${c[k]}</span>`).join('');
    $('#mn').innerHTML = groups().map(([g, L]) => `<div class="gr">${esc(g)}<small>${L.length}명</small></div><div class="list">${L.map(s => { const v = val(d.k, s.n), w = who(d.k, s.n); return `<div class="row"><div class="nm"><b>${esc(s.n)}</b><small>${esc([s.r, w].filter(Boolean).join(' · '))}</small></div><div class="bt" role="group" aria-label="${esc(s.n)} 출석">${[['O', '출석'], ['L', '지각'], ['X', '결석'], ['N', '예정']].map(([k, t]) => `<button type="button" data-v="${k}" data-n="${esc(s.n)}" data-d="${d.k}" aria-pressed="${v === k}"${k === 'N' ? ' title="미리 알린 불참"' : ''}>${t}</button>`).join('')}</div></div>`; }).join('')}</div>`).join('') + '<div class="lg">같은 단추를 한 번 더 누르면 지워져요. ‘예정’은 미리 알린 불참이에요.</div>';
  }
  function drawMonth(m) {
    const old = document.querySelector('.tw'), sx = old ? old.scrollLeft : 0, sy = old ? old.scrollTop : 0, D = DAYS.filter(d => d.m === m); let no = 0;
    $('#mn').innerHTML = `<div class="lg">${['O', 'L', 'X', 'N'].map(k => `<span><b class="${k}">${SIGN[k]}</b>${NAME[k]}</span>`).join('')}<span>칸을 누를 때마다 출석 → 지각 → 결석 → 예정된 불참 → 빈칸으로 바뀌어요.${ROLE === 'admin' ? ' 참고사항은 칸을 눌러 적어요.' : ''}</span></div><div class="tw"><table><thead><tr><th class="c0">no.</th><th class="c1">학생</th><th class="c2">참고사항</th><th class="c3">피아노</th>${D.map((d, i) => `<th class="${d.mon && i ? 'ws' : ''}"><button type="button" data-day="${d.k}" title="이날만 크게 보기">${d.t}<br>${d.w}</button></th>`).join('')}</tr></thead><tbody>${groups().map(([g, L]) => `<tr><td class="gx" colspan="${4 + D.length}"><span>${esc(g)} · ${L.length}명</span></td></tr>` + L.map(s => `<tr><td class="c0">${++no}</td><td class="c1">${esc(s.n)}</td>${ROLE === 'admin' ? `<td class="c2 m"><button type="button" data-r="${esc(s.n)}" aria-label="${esc(s.n)} 참고사항 ${esc(s.r || '빈칸')}">${esc(s.r)}</button></td>` : `<td class="c2">${esc(s.r)}</td>`}<td class="c3">${esc(s.p)}</td>${D.map((d, i) => { const v = val(d.k, s.n), w = who(d.k, s.n); return `<td class="m${d.mon && i ? ' ws' : ''}"><button type="button" class="${v}" data-c="1" data-n="${esc(s.n)}" data-d="${d.k}" aria-label="${esc(s.n)} ${d.t} ${NAME[v] || '빈칸'}"${w ? ` title="${esc(w)}"` : ''}>${SIGN[v] || ''}</button></td>`; }).join('')}</tr>`).join('')).join('')}</tbody><tfoot><tr><td class="c0"></td><td class="c1">온 학생</td><td></td><td></td>${D.map((d, i) => { const c = count(d.k); return `<td class="${d.mon && i ? 'ws' : ''}">${c.O + c.L || ''}</td>`; }).join('')}</tr></tfoot></table></div>`;
    const t = document.querySelector('.tw'); t.scrollLeft = sx; t.scrollTop = sy;
  }

  // ---------- 누르기 ----------
  $('#mn').addEventListener('click', e => {
    const h = e.target.closest('[data-day]'); if (h) { V.i = DAYS.findIndex(d => d.k === h.dataset.day); V.t = 'day'; render(); scrollTo(0, 0); return; }
    const r = e.target.closest('[data-r]'); if (r) { openNote(r.dataset.r); return; }
    const b = e.target.closest('button[data-n]'); if (!b) return;
    const { n, d } = b.dataset, cur = val(d, n), kept = cur === 'N' && !pend.has(id(d, n)), v = b.dataset.c ? { '': 'O', O: 'L', L: 'X', X: 'N', N: '' }[cur] : cur === b.dataset.v ? '' : b.dataset.v;
    set([{ d, n, v }]); const q = document.querySelector(`button[data-n="${CSS.escape(n)}"][data-d="${d}"]${b.dataset.c ? '' : `[data-v="${b.dataset.v}"]`}`); if (q) q.focus({ preventScroll: true }); if (kept) toast(`${n}: 예정된 불참을 ${v ? '바꿨어요' : '지웠어요'}`, () => set([{ d, n, v: cur }]));
  });
  $('#sg').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { V.t = b.dataset.t; render(); } });
  $('#dn').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { V.i = Math.max(0, Math.min(DAYS.length - 1, V.i + +b.dataset.s)); render(); } });
  $('#td').addEventListener('click', () => { V.i = near(); render(); });
  $('#all').addEventListener('click', () => { const d = DAYS[V.i].k, L = S.students.filter(s => !val(d, s.n)).map(s => s.n); set(L.map(n => ({ d, n, v: 'O' }))); toast(`${L.length}명을 출석으로 적었어요`, () => set(L.map(n => ({ d, n, v: '' })))); });
  $('#to button').addEventListener('click', () => { if (undo) undo(); $('#to').hidden = true; });

  // ---------- 참고사항 적기 (관리자만) ----------
  let NT = null; // { n 이름, r 창을 열 때 적혀 있던 말, busy }
  const noteOf = n => (S.students.find(s => s.n === n) || {}).r || '', bare = t => String(t || '').replace(/^'/, '').trim();
  function openNote(n) { NT = { n, r: noteOf(n), busy: false }; $('#rt').textContent = `${n} · 참고사항`; $('#ri').value = NT.r; $('#rm').textContent = ''; $('#rg').disabled = $('#rc').disabled = false; $('#rd').showModal(); $('#ri').focus(); }
  async function putNote(n, was, v) { // 학년과 피아노 시간은 서버에 있는 그대로 두고 참고사항만 바꿔요. 못 바꾸면 이유를 돌려줘요
    try {
      const a = await jp({ action: 'atRead', key: KEY }), s = a.ok && a.students.find(x => x.n === n); if (!a.ok) throw 0; adopt(a); render();
      if (!s) return '학생 명단에 없는 이름이에요.'; if (bare(s.r) === bare(v)) return ''; if (bare(s.r) !== bare(was)) return `그 사이 ‘${s.r || '빈칸'}’으로 바뀌었어요. 그래도 바꾸려면 한 번 더 눌러 주세요.`;
      await post({ action: 'atInfo', key: KEY, data: JSON.stringify([{ n, g: s.g, r: v, p: s.p }]) });
      for (let i = 0; i < 5; i++) { const r = await jp({ action: 'atRead', key: KEY }); if (r.ok) { adopt(r); render(); if (bare(noteOf(n)) === bare(v)) return ''; } await sleep(700 + i * 600); }
    } catch (e) {}
    return '저장됐는지 확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
  }
  $('#rc').addEventListener('click', () => $('#rd').close());
  $('#rd').addEventListener('cancel', e => { if (NT && NT.busy) e.preventDefault(); });
  $('#rf').addEventListener('submit', async e => {
    e.preventDefault(); if (!NT || NT.busy) return; const { n, r } = NT, v = $('#ri').value.trim(); if (v === r) { $('#rd').close(); return; }
    NT.busy = $('#rg').disabled = $('#rc').disabled = true; $('#rm').textContent = '저장하는 중…'; const why = await putNote(n, r, v);
    NT.busy = $('#rg').disabled = $('#rc').disabled = false; if (why) { NT.r = noteOf(n); $('#rm').textContent = why; return; }
    $('#rd').close(); toast(`${n}: 참고사항을 ${v ? '저장했어요' : '지웠어요'}`, async () => { toast(await putNote(n, v, r) || `${n}: 참고사항을 되돌렸어요`); });
  });

  // ---------- PDF 저장 (서버에 올리지 않고 이 기기에서 바로 만들어요) ----------
  const FF = '"Pretendard Variable",Pretendard,"Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif';
  function sheet(m) { // m: 0 = 두 달(가로), 1·2 = 한 달(세로). 300dpi A4
    const D = DAYS.filter(d => !m || d.m === m), G = groups(), n = S.students.length, wide = !m;
    const W = wide ? 3508 : 2480, H = wide ? 2480 : 3508, M = wide ? 100 : 110, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
    const tx = (t, x, y, w, z, b, c = '#16324a', al = 'center') => { t = String(t == null ? '' : t); if (!t) return; g.fillStyle = c; g.textAlign = al; g.font = `${b} ${z}px ${FF}`; const r = g.measureText(t).width; if (w && r > w) g.font = `${b} ${Math.floor(z * w / r)}px ${FF}`; g.fillText(t, x, y + z * .04); };
    // 제목
    const now = new Date(), stamp = `${now.getMonth() + 1}/${now.getDate()} ${pad(now.getHours())}:${pad(now.getMinutes())} 저장`;
    tx('엘뮤 작곡 캠프 출석부', M, M + 38, 0, 74, 800, '#16324a', 'left');
    tx(m === 1 ? '2027년 1월 4일 – 1월 29일' : m === 2 ? '2027년 2월 15일 – 2월 26일' : '2027년 1월 4일 – 1월 29일, 2월 15일 – 2월 26일', M, M + 112, 0, 36, 500, '#5c7386', 'left');
    let lx = W - M; [['N', '예정된 불참'], ['X', '결석'], ['L', '지각'], ['O', '출석']].forEach(([k, t]) => { g.font = `600 32px ${FF}`; const w = g.measureText(t).width; tx(t, lx, M + 112, 0, 32, 600, '#5c7386', 'right'); mark(k, lx - w - 34, M + 112, 32); lx -= w + 92; });
    // 표 크기
    const C = wide ? [['no.', 84], ['학년', 104], ['학생명', 178], ['참고사항', 226], ['피아노|연습시간', 128]] : [['no.', 84], ['학년', 104], ['학생명', 204], ['참고사항', 236], ['피아노|연습시간', 132]];
    const T = M + 172, HH = wide ? 104 : 116, FOOT = 58, gap = wide ? 13 : 18, fixed = C.reduce((a, c) => a + c[1], 0), cw = (W - M * 2 - fixed) / D.length;
    const rh = Math.min(wide ? 62 : 86, (H - T - HH - M - FOOT - gap * (G.length - 1)) / (n + 1)), z = Math.min(wide ? 35 : 42, rh * .62), L = M, R = W - M, X0 = L + fixed;
    function mark(k, x, y, s) { const r = s * .42; g.lineWidth = Math.max(4, s * .11); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); if (k === 'O') { g.strokeStyle = '#1b6fb8'; g.arc(x, y, r, 0, 7); } else if (k === 'L') { g.strokeStyle = '#b86a00'; g.moveTo(x, y - r); g.lineTo(x + r * 1.05, y + r * .8); g.lineTo(x - r * 1.05, y + r * .8); g.closePath(); } else if (k === 'X') { g.strokeStyle = '#c8102e'; g.moveTo(x - r * .85, y - r * .85); g.lineTo(x + r * .85, y + r * .85); g.moveTo(x + r * .85, y - r * .85); g.lineTo(x - r * .85, y + r * .85); } else { g.fillStyle = '#e3e9ee'; g.fillRect(x - s * .62, y - s * .55, s * 1.24, s * 1.1); g.strokeStyle = '#7b8c99'; g.lineWidth = Math.max(3, s * .08); const q = r * .5; g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); } g.stroke(); }
    // 머리줄
    g.fillStyle = '#1e5b8c'; g.fillRect(L, T, R - L, HH); let x = L;
    C.forEach(([t, w]) => { const p = t.split('|'); p.forEach((q, i) => tx(q, x + w / 2, T + HH / 2 + (i - (p.length - 1) / 2) * 38, w - 12, p.length > 1 ? 30 : 34, 700, '#fff')); x += w; });
    D.forEach((d, i) => { tx(d.t, X0 + cw * (i + .5), T + HH / 2 - 20, cw - 22, 34, 700, '#fff'); tx(d.w, X0 + cw * (i + .5), T + HH / 2 + 22, cw - 8, 29, 500, '#d6e9f8'); });
    // 학생
    let y = T + HH, no = 0; const segs = [];
    G.forEach(([gr, list], gi) => {
      if (gi) { g.fillStyle = '#cfe3f2'; g.fillRect(L, y, R - L, gap); y += gap; } const y0 = y;
      list.forEach((s, li) => {
        const my = y + rh / 2; let cx = L; const put = [[++no, z * .82, 500, '#5c7386'], [li ? '' : gr, z, 700, '#1e5b8c'], [s.n, z * 1.04, 700], [s.r, z * .82, 500, '#5c7386'], [s.p, z * .94, 500]];
        put.forEach(([t, zz, b, c], i) => { tx(t, cx + C[i][1] / 2, my, C[i][1] - 14, Math.round(zz), b, c); cx += C[i][1]; });
        D.forEach((d, i) => { const v = val(d.k, s.n); if (!v) return; if (v === 'N') { g.fillStyle = '#e3e9ee'; g.fillRect(X0 + cw * i, y, cw, rh); } mark(v, X0 + cw * (i + .5), my, Math.min(rh, cw) * .62); });
        y += rh; g.fillStyle = '#c3d3df'; if (li < list.length - 1) { g.fillRect(L, y - 1, C[0][1], 2); g.fillRect(L + C[0][1] + C[1][1], y - 1, R - L - C[0][1] - C[1][1], 2); }
      });
      segs.push([y0, y]);
    });
    // 온 학생
    const yt = y; g.fillStyle = '#edf5fb'; g.fillRect(L, y, R - L, rh); tx('온 학생', L + (C[0][1] + C[1][1] + C[2][1]) / 2, y + rh / 2, 0, Math.round(z * .94), 700, '#1e5b8c');
    D.forEach((d, i) => { const c = count(d.k); tx(c.O + c.L || '', X0 + cw * (i + .5), y + rh / 2, cw - 6, Math.round(z * .94), 700, '#1e5b8c'); }); y += rh; segs.push([yt, y]);
    // 세로줄: 주가 바뀌는 곳은 굵게
    segs.forEach(([a, b]) => { const tot = a === yt; let vx = L; g.fillStyle = '#c3d3df'; C.forEach(([, w], i) => { vx += w; if (i < C.length - 1 && !(tot && i < 3)) g.fillRect(vx - 1, a, 2, b - a); }); D.forEach((d, i) => { const k = d.mon || !i; g.fillStyle = k ? '#1e5b8c' : '#c3d3df'; g.fillRect(X0 + cw * i - (k ? 2 : 1), a, k ? 4 : 2, b - a); }); });
    g.fillStyle = '#1e5b8c'; g.fillRect(L, yt - 2, R - L, 4); g.strokeStyle = '#1e5b8c'; g.lineWidth = 5; g.strokeRect(L, T, R - L, y - T);
    tx(stamp, R, y + 40, 0, 27, 500, '#5c7386', 'right');
    return cv;
  }
  async function toPdf(cv, title) { // 그림 한 장짜리 PDF
    const jpg = new Uint8Array(await (await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('canvas')), 'image/jpeg', .94))).arrayBuffer());
    const wide = cv.width > cv.height, w = wide ? 841.89 : 595.28, h = wide ? 595.28 : 841.89, E = new TextEncoder(), P = [], at = []; let len = 0;
    const add = b => { b = typeof b === 'string' ? E.encode(b) : b; P.push(b); len += b.length; }, obj = (i, ...b) => { at[i] = len; add(`${i} 0 obj\n`); b.forEach(add); add('\nendobj\n'); };
    const hex = 'FEFF' + [...title].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('').toUpperCase(), draw = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</DisplayDocTitle true>>>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
    obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`);
    obj(4, `<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`, jpg, '\nendstream');
    obj(5, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`); obj(6, `<</Title<${hex}>>>`);
    const xr = len; add(`xref\n0 7\n0000000000 65535 f \n${[1, 2, 3, 4, 5, 6].map(i => String(at[i]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 7/Root 1 0 R/Info 6 0 R>>\nstartxref\n${xr}\n%%EOF\n`);
    return new Blob(P, { type: 'application/pdf' });
  }
  let PF = null; // 휴대폰에서는 만든 뒤 ‘저장하거나 보내기’를 한 번 더 눌러요
  const down = f => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); $('#pd').close(); toast('출석부 PDF를 저장했어요'); };
  $('#pb').addEventListener('click', () => { PF = null; $('#pr').hidden = true; $('#pl').hidden = false; $('#pd').showModal(); });
  $('#ps').addEventListener('click', () => { if (PF) navigator.share({ files: [PF] }).then(() => $('#pd').close()).catch(() => {}); }); $('#pf').addEventListener('click', () => { if (PF) down(PF); }); $('#pc').addEventListener('click', () => $('#pd').close());
  $('.pc').addEventListener('click', async e => {
    const b = e.target.closest('[data-p]'); if (!b) return; const m = +b.dataset.p, all = document.querySelectorAll('.pc button'), sm = b.querySelector('small'), old = sm.textContent; all.forEach(x => { x.disabled = true; }); sm.textContent = '만드는 중…';
    try {
      const txt = '엘뮤 작곡 캠프 출석부 년월일 지각결석예정된불참 no.학년학생명참고사항피아노연습시간온저장–:/0123456789월화수목금' + S.students.map(s => s.n + s.g + s.r + s.p).join('');
      if (document.fonts && document.fonts.load) await Promise.race([Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px "Pretendard Variable"`, txt))).catch(() => {}), sleep(6000)]);
      const name = `엘뮤 2027 겨울 캠프 출석부 ${m ? m + '월' : '1-2월'}`, f = new File([await toPdf(sheet(m), name)], name + '.pdf', { type: 'application/pdf' });
      let can = false; try { can = matchMedia('(pointer:coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (x) {}
      if (can) { PF = f; $('#pn').textContent = name; $('#pl').hidden = true; $('#pr').hidden = false; } else down(f);
    } catch (x) { $('#pd').close(); toast('PDF를 만들지 못했어요. 다시 눌러 주세요.'); }
    all.forEach(x => { x.disabled = false; }); sm.textContent = old;
  });

  // ---------- 엑셀 출석부 붙여넣기 (관리자만) ----------
  function cells(t) { // 엑셀에서 복사하면 탭으로 나뉘고, 줄이 바뀐 칸은 따옴표로 묶여요
    const sep = t.includes('\t') ? '\t' : '|', out = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += x; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { out[out.length - 1].push(c); c = ''; } else if (x === '\n') { out[out.length - 1].push(c.replace(/\r$/, '')); c = ''; out.push([]); } else c += x; }
    out[out.length - 1].push(c.replace(/\r$/, '')); return out.map(r => r.map(x => x.trim()));
  }
  function parse(t) {
    const R = cells(t), day = x => { const m = String(x).match(/^\s*([12])\s*\/\s*(\d{1,2})/); return m ? `2027-0${m[1]}-${pad(m[2])}` : ''; };
    const h = R.findIndex(r => r.filter(day).length >= 3); if (h < 0) return { err: '날짜가 있는 제목 줄까지 함께 복사해 주세요.' };
    const H = R[h], names = new Map(S.students.map(s => [s.n, s])), col = re => H.findIndex(x => re.test(x.replace(/\s/g, '')));
    let ni = col(/학생|이름/); const body = R.slice(h + 1); if (ni < 0) ni = H.map((_, i) => body.filter(r => names.has(r[i])).length).reduce((b, n, i, a) => n > a[b] ? i : b, 0);
    const gi = col(/학년/), ri = col(/참고/), pi = col(/피아노/), D = []; let last = -1;
    H.forEach((x, i) => { const k = day(x); if (!k) return; let j = DAYS.findIndex(d => d.k === k); if (j < 0) j = last + 1; if (DAYS[j]) { D.push([i, DAYS[j].k]); last = j; } }); // 수업일이 아닌 날짜(예: 2/28)는 바로 다음 수업일로 봐요
    const info = [], off = [], no = []; let g = '';
    body.forEach(r => { if (gi >= 0 && /^(초|중|고)\s?[1-6]$/.test(r[gi] || '')) g = r[gi]; const n = r[ni]; if (!n) return; if (!names.has(n)) { if (/^[가-힣]{2,5}$/.test(n)) no.push(n); return; } const s = names.get(n); info.push({ n, g: g || s.g, r: ri >= 0 ? (r[ri] || '').replace(/^\((.*)\)$/, '$1') : s.r, p: pi >= 0 ? r[pi] || '' : s.p }); D.forEach(([i, k]) => { if (/^x$/i.test(r[i] || '')) off.push({ d: k, n }); }); });
    return { info, off, no, days: D.length };
  }
  let X = null;
  $('#xl').addEventListener('click', () => { $('#xt').value = ''; $('#xm').textContent = ''; $('#xg').disabled = true; X = null; $('#xd').showModal(); });
  $('#xc').addEventListener('click', () => $('#xd').close());
  $('#xt').addEventListener('input', () => { const t = $('#xt').value; X = t.trim() ? parse(t) : null; $('#xg').disabled = !X || !!X.err || !X.info.length; $('#xm').innerHTML = !X ? '' : X.err ? esc(X.err) : `학생 ${X.info.length}명 · 날짜 ${X.days}일 · 예정된 불참 ${X.off.length}칸${X.no.length ? `<small>학생 목록에 없는 이름: ${esc(X.no.join(', '))}</small>` : ''}`; });
  $('#xf').addEventListener('submit', async e => {
    e.preventDefault(); if (!X || X.err) return; const x = X, b = $('#xg'); b.disabled = true; $('#xm').textContent = '넣는 중…';
    try {
      await post({ action: 'atInfo', key: KEY, data: JSON.stringify(x.info) }); const r = await jp({ action: 'atRead', key: KEY }); if (!r.ok) throw 0; adopt(r);
      if (!x.info.every(i => { const s = r.students.find(y => y.n === i.n); return s && s.p === i.p && s.r === i.r; })) throw 0;
      set(x.off.filter(o => !val(o.d, o.n)).map(o => ({ ...o, v: 'N' }))); render(); $('#xd').close(); toast(`학생 ${x.info.length}명, 예정된 불참 ${x.off.length}칸을 넣었어요`);
    } catch (z) { $('#xm').textContent = '넣지 못했어요. 잠시 후 다시 해 주세요.'; b.disabled = false; }
  });

  // ---------- 잠금 ----------
  function showLock(msg) { if (APP && !msg && parent !== window) { parent.postMessage('elmu-at-lock', location.origin); return; } if (APP) $('#go').textContent = '다시 불러오기'; $('#app').hidden = true; $('#lock').hidden = false; $('#er').textContent = msg || ''; $('#pw').value = ''; }
  function open() { $('#lock').hidden = true; $('#app').hidden = false; $('#tt').href = ROLE === 'admin' ? 'board.html' : 'teacher.html'; state('', `자동 저장 · ${S.at} 불러옴`); render(); link(); }
  $('#lk').addEventListener('submit', async e => {
    e.preventDefault(); if (APP) { location.reload(); return; } const pw = $('#pw').value, er = $('#er'), go = $('#go');
    if (pw.length < 4) { er.textContent = '비밀번호를 넣어 주세요.'; return; }
    go.disabled = true; er.textContent = '';
    try {
      const r = await jp({ action: 'atRead', key: pw });
      if (r.ok && r.students) { KEY = pw; store.set(r.role === 'admin' ? 'elmu-tb-key' : 'elmu-tb-tkey', pw, $('#kp').checked); adopt(r); open(); }
      else er.textContent = r.need === 'key' ? '비밀번호가 맞지 않아요.' : '출석표를 준비하는 중이에요. 잠시 후 다시 해 주세요.';
    } catch (x) { er.textContent = '연결되지 않았어요. 잠시 후 다시 해 주세요.'; }
    go.disabled = false;
  });
  if (APP) document.documentElement.classList.add('app');
  if (/embed=1/.test(location.search)) { document.documentElement.classList.add('emb'); $('#tt').target = '_blank'; }
  (async () => {
    if (!KEY) return showLock();
    try { const r = await jp({ action: 'atRead', key: KEY }); if (r.ok && r.students) { adopt(r); open(); } else showLock(r.need ? '' : '출석표를 준비하는 중이에요. 잠시 후 다시 해 주세요.'); } catch (e) { showLock('연결되지 않았어요. 새로 고침 해 주세요.'); }
  })();
})();
