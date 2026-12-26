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

  let KEY = store.get('elmu-tb-tkey') || store.get('elmu-tb-key'), ME = store.get('elmu-at-name') || store.get('elmu-tb-name') || '', ROLE = '';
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
      await post({ action: 'atSave', key: KEY, name: ME, ops: JSON.stringify(batch.map(([, o]) => ({ d: o.d, n: o.n, v: o.v }))) });
      let ok = false;
      for (let i = 0; i < 4 && !ok; i++) {
        const r = await jp({ action: 'atRead', key: KEY });
        if (!r.ok) { if (r.need) return showLock('비밀번호가 바뀌었어요. 다시 넣어 주세요.'); throw new Error(r.error || ''); }
        adopt(r); ok = batch.every(([k, o]) => (S.marks.get(k) || [''])[0] === o.v);
        if (!ok) await sleep(900 + i * 700);
      }
      if (!ok) throw new Error('retry');
      batch.forEach(([k, o]) => { if (pend.get(k) && pend.get(k).q === o.q) pend.delete(k); });
      fails = 0; state('', `저장됨 · ${S.at}`); render();
    } catch (e) {
      fails++; state('err', fails < 4 ? '저장이 늦어요 · 다시 하는 중' : '저장되지 않았어요 · 인터넷을 확인해 주세요');
    } finally { saving = false; if (pend.size) timer = setTimeout(flush, fails ? Math.min(20000, 2500 * fails) : 300); }
  }
  async function poll() {
    if (!KEY || $('#app').hidden || document.hidden || saving || pend.size) return;
    try { const r = await jp({ action: 'atRead', key: KEY, rev: S.rev }); if (!r.ok) { if (r.need) showLock('비밀번호가 바뀌었어요. 다시 넣어 주세요.'); return; } if (saving || pend.size) return; if (adopt(r)) { state('', `자동 저장 · ${S.at} 불러옴`); render(); } } catch (e) {}
  }
  addEventListener('beforeunload', e => { if (pend.size) { e.preventDefault(); e.returnValue = ''; } });
  setInterval(poll, 12000); document.addEventListener('visibilitychange', poll);

  // 이름이 있어야 적을 수 있어요
  function withName(fn) { if (ME) return fn(); $('#nn').value = ''; $('#nd').onclose = () => { const v = $('#nn').value.trim(); if (v) { ME = v; store.set('elmu-at-name', v); meTxt(); fn(); } }; $('#nd').showModal(); }
  const meTxt = () => { $('#me').textContent = ME ? `적는 사람: ${ME}` : '이름 적기'; };
  let undo = null, tt = 0;
  function toast(t, back) { const e = $('#to'); e.querySelector('span').textContent = t; const b = e.querySelector('button'); b.hidden = !back; undo = back; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, 6000); }

  // ---------- 그리기 ----------
  const ORD = ['고3', '고2', '고1', '중3', '중2', '중1', '초6', '초5', '초4'];
  function groups() {
    const m = new Map(); S.students.forEach(s => { const g = s.g || '학년 미정'; if (!m.has(g)) m.set(g, []); m.get(g).push(s); });
    return [...m].sort((a, b) => (ORD.indexOf(a[0]) + 1 || 99) - (ORD.indexOf(b[0]) + 1 || 99));
  }
  const count = d => { const c = { O: 0, L: 0, X: 0, N: 0, E: 0 }; S.students.forEach(s => c[val(d, s.n) || 'E']++); return c; };
  const who = (d, n) => { const k = id(d, n), m = S.marks.get(k); return !pend.has(k) && m && m[0] ? `${m[1] || ''} ${String(m[2] || '').slice(5)}`.trim() : ''; };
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
    $('#mn').innerHTML = `<div class="lg">${['O', 'L', 'X', 'N'].map(k => `<span><b class="${k}">${SIGN[k]}</b>${NAME[k]}</span>`).join('')}<span>칸을 누를 때마다 출석 → 지각 → 결석 → 빈칸으로 바뀌어요.</span></div><div class="tw"><table><thead><tr><th class="c0">no.</th><th class="c1">학생</th><th class="c2">참고사항</th><th class="c3">피아노</th>${D.map((d, i) => `<th class="${d.mon && i ? 'ws' : ''}"><button type="button" data-day="${d.k}" title="이날만 크게 보기">${d.t}<br>${d.w}</button></th>`).join('')}</tr></thead><tbody>${groups().map(([g, L]) => `<tr><td class="gx" colspan="${4 + D.length}"><span>${esc(g)} · ${L.length}명</span></td></tr>` + L.map(s => `<tr><td class="c0">${++no}</td><td class="c1">${esc(s.n)}</td><td class="c2">${esc(s.r)}</td><td class="c3">${esc(s.p)}</td>${D.map((d, i) => { const v = val(d.k, s.n), w = who(d.k, s.n); return `<td class="m${d.mon && i ? ' ws' : ''}"><button type="button" class="${v}" data-c="1" data-n="${esc(s.n)}" data-d="${d.k}" aria-label="${esc(s.n)} ${d.t} ${NAME[v] || '빈칸'}"${w ? ` title="${esc(w)}"` : ''}>${SIGN[v] || ''}</button></td>`; }).join('')}</tr>`).join('')).join('')}</tbody><tfoot><tr><td class="c0"></td><td class="c1">온 학생</td><td></td><td></td>${D.map((d, i) => { const c = count(d.k); return `<td class="${d.mon && i ? 'ws' : ''}">${c.O + c.L || ''}</td>`; }).join('')}</tr></tfoot></table></div>`;
    const t = document.querySelector('.tw'); t.scrollLeft = sx; t.scrollTop = sy;
  }

  // ---------- 누르기 ----------
  $('#mn').addEventListener('click', e => {
    const h = e.target.closest('[data-day]'); if (h) { V.i = DAYS.findIndex(d => d.k === h.dataset.day); V.t = 'day'; render(); scrollTo(0, 0); return; }
    const b = e.target.closest('button[data-n]'); if (!b) return;
    const { n, d } = b.dataset, cur = val(d, n), v = b.dataset.c ? { '': 'O', O: 'L', L: 'X', X: '', N: 'O' }[cur] : cur === b.dataset.v ? '' : b.dataset.v;
    withName(() => { set([{ d, n, v }]); const q = document.querySelector(`button[data-n="${CSS.escape(n)}"][data-d="${d}"]${b.dataset.c ? '' : `[data-v="${b.dataset.v}"]`}`); if (q) q.focus({ preventScroll: true }); if (cur === 'N') toast(`${n}: 예정된 불참을 바꿨어요`, () => set([{ d, n, v: cur }])); });
  });
  $('#sg').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { V.t = b.dataset.t; render(); } });
  $('#dn').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { V.i = Math.max(0, Math.min(DAYS.length - 1, V.i + +b.dataset.s)); render(); } });
  $('#td').addEventListener('click', () => { V.i = near(); render(); });
  $('#all').addEventListener('click', () => withName(() => { const d = DAYS[V.i].k, L = S.students.filter(s => !val(d, s.n)).map(s => s.n); set(L.map(n => ({ d, n, v: 'O' }))); toast(`${L.length}명을 출석으로 적었어요`, () => set(L.map(n => ({ d, n, v: '' })))); }));
  $('#to button').addEventListener('click', () => { if (undo) undo(); $('#to').hidden = true; });
  $('#me').addEventListener('click', () => { $('#nn').value = ME; $('#nd').onclose = () => { const v = $('#nn').value.trim(); if (v) { ME = v; store.set('elmu-at-name', v); meTxt(); } }; $('#nd').showModal(); });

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
  function showLock(msg) { $('#app').hidden = true; $('#lock').hidden = false; $('#nm').value = ME; $('#er').textContent = msg || ''; $('#pw').value = ''; }
  function open() { $('#lock').hidden = true; $('#app').hidden = false; $('#tt').href = ROLE === 'admin' ? 'board.html' : 'teacher.html'; meTxt(); state('', `자동 저장 · ${S.at} 불러옴`); render(); }
  $('#lk').addEventListener('submit', async e => {
    e.preventDefault(); const pw = $('#pw').value, nm = $('#nm').value.trim(), er = $('#er'), go = $('#go');
    if (pw.length < 4) { er.textContent = '비밀번호를 넣어 주세요.'; return; } if (!nm) { er.textContent = '이름을 적어 주세요.'; $('#nm').focus(); return; }
    go.disabled = true; er.textContent = '';
    try {
      const r = await jp({ action: 'atRead', key: pw });
      if (r.ok && r.students) { KEY = pw; ME = nm; store.set(r.role === 'admin' ? 'elmu-tb-key' : 'elmu-tb-tkey', pw, $('#kp').checked); store.set('elmu-at-name', nm); adopt(r); open(); }
      else er.textContent = r.need === 'key' ? '비밀번호가 맞지 않아요.' : '출석표를 준비하는 중이에요. 잠시 후 다시 해 주세요.';
    } catch (x) { er.textContent = '연결되지 않았어요. 잠시 후 다시 해 주세요.'; }
    go.disabled = false;
  });
  if (/embed=1/.test(location.search)) { document.documentElement.classList.add('emb'); $('#tt').target = '_blank'; }
  (async () => {
    if (!KEY) return showLock();
    try { const r = await jp({ action: 'atRead', key: KEY }); if (r.ok && r.students) { adopt(r); open(); } else showLock(r.need ? '' : '출석표를 준비하는 중이에요. 잠시 후 다시 해 주세요.'); } catch (e) { showLock('연결되지 않았어요. 새로 고침 해 주세요.'); }
  })();
})();
