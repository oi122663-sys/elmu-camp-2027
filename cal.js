// 엘뮤 2027 캠프 캘린더: 날짜를 눌러 일정을 넣고 고치면 구글 시트 '캘린더' 탭에 저장돼요.
(function () {
  'use strict';
  const URL0 = 'https://script.google.com/macros/s/AKfycbwqj7bigiiDZiHZFPHU-y6auf8iA6__tobku2qa16cBLJ2dVegI1LcIrt9qLpU2WPIFTA/exec';
  const KINDS = {
    '청음': ['#5B4B8A', '#F1EFF8'],
    '피아노': ['#3D6CC0', '#EEF3FB'],
    '특강': ['#B5651D', '#FBF3EA'],
    '행사·시험': ['#2E8A74', '#E7F4EF'],
    '쉬는 날·공지': ['#B4533A', '#FBEDE8'],
    '기타': ['#6B7280', '#F1F2F4'],
  };
  const CAMP = [['2027-01-04', '2027-01-29'], ['2027-02-15', '2027-02-26']];
  const HOLI = { '2027-01-01': '신정', '2027-02-06': '설 연휴', '2027-02-07': '설날', '2027-02-08': '설 연휴', '2027-02-09': '대체공휴일' };
  const TARGETS = ['전체', '예비고3·N수생', '초등~고2'];
  const SUBT = { '고3': '예비고3·N수생', '중3~고2': '초등~고2' }; // 더 좁은 대상 → 보기 단추에서는 이쪽으로
  const LV = ['시작', '초급', '중급', '고급1', '고급2', '서울대'];
  const lvRank = t => { const i = LV.findIndex(l => String(t).endsWith(l)); return i < 0 ? 9 : i; };
  const byTime = (x, y) => (x.s || '').localeCompare(y.s || '') || lvRank(x.t) - lvRank(y.t) || x.t.localeCompare(y.t);
  const TSHORT = { '예비고3·N수생': '고3·N', '초등~고2': '초등~고2' };
  const MONTHS = [[2027, 1, 'JANUARY', '1/4 – 1/29 · 4주'], [2027, 2, 'FEBRUARY', '2/15 – 2/26 · 2주']];
  const WD = ['월', '화', '수', '목', '금', '토', '일'];
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const wdOf = s => (fromIso(s).getDay() + 6) % 7;
  const isCamp = s => wdOf(s) < 5 && !HOLI[s] && CAMP.some(([a, b]) => s >= a && s <= b);
  const short = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h > 12 ? h - 12 : h}:${pad(m || 0)}`; };
  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let EV = [], cur = null, editing = null, busy = false, live = true;
  let VT = TARGETS.includes(store.get('elmu-cal-t')) ? store.get('elmu-cal-t') : '전체';
  const vis = e => VT === '전체' || !e.w || e.w === '전체' || e.w === VT || SUBT[e.w] === VT;

  function campDays(filter) {
    const out = [];
    for (const [a, b] of CAMP) for (let d = fromIso(a); iso(d) <= b; d.setDate(d.getDate() + 1)) { const s = iso(d); if (isCamp(s) && (!filter || filter(s))) out.push(s); }
    return out;
  }
  const dayEvents = s => EV.filter(e => e.d === s && vis(e)).sort(byTime);

  const isEar = e => e.k === '청음' && /^그룹 청음/.test(e.t);
  const tRank = w => { const i = TARGETS.indexOf(w || '전체'); return i < 0 ? 9 : i; };
  // 같은 날 '그룹 청음 · 반' 일정이 여럿이면 한 줄로, 같은 제목인데 대상만 다른 일정도 한 줄로
  function collapse(evs) {
    const ear = evs.filter(isEar).sort((x, y) => lvRank(x.t) - lvRank(y.t));
    const out = [], seen = new Set();
    for (const e of evs) {
      if (isEar(e)) {
        if (ear.length < 2) { out.push(e); continue; }
        if (seen.has('ear')) continue; seen.add('ear');
        const lv = ear.map(x => x.t.replace(/^그룹 청음\s*[·:\-]?\s*/, '').trim()).filter(Boolean);
        out.push({ k: '청음', lv, t: '그룹 청음', s: ear.every(x => x.s && x.s === ear[0].s) ? ear[0].s : '', w: ear.every(x => x.w === ear[0].w) ? ear[0].w : '' });
        continue;
      }
      const key = e.k + '|' + e.t, same = evs.filter(x => !isEar(x) && x.k + '|' + x.t === key);
      if (same.length < 2) { out.push(e); continue; }
      if (seen.has(key)) continue; seen.add(key);
      out.push({ k: e.k, t: e.t, s: same.every(x => x.s && x.s === same[0].s) ? same[0].s : '', w: same.every(x => x.w === same[0].w) ? same[0].w : '' });
    }
    return out;
  }
  function renderTg() {
    $('#cal-tg').innerHTML = TARGETS.map(t => `<button type="button" data-tg="${t}" aria-pressed="${t === VT}">${t === '전체' ? '전체 보기' : t}</button>`).join('');
  }
  function render() {
    renderTg();
    const legend = Object.entries(KINDS).map(([k, [c]]) => `<span><i style="background:${c}"></i>${k}</span>`).join('');
    $('#cal-legend').innerHTML = `<span><i class="campi"></i>캠프 하는 날</span>${legend}`;
    $('#cal-months').innerHTML = MONTHS.map(([y, m, en, note]) => {
      const first = new Date(y, m - 1, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      let cells = '', thin = false;
      for (let d = new Date(start); d.getMonth() === m - 1 || iso(d) < iso(first) || d.getDay() !== 1; d.setDate(d.getDate() + 1)) {
        const s = iso(d), inm = d.getMonth() === m - 1, we = d.getDay() === 0 || d.getDay() === 6;
        if (d.getDay() === 1) { const wk = [...Array(7)].map((_, i) => { const x = new Date(d); x.setDate(x.getDate() + i); return iso(x); }); thin = !wk.some(x => isCamp(x) || dayEvents(x).length); }
        if (!inm) { cells += `<span class="cd out${we ? ' we' : ''}${thin ? ' thin' : ''}"></span>`; continue; }
        const evs = dayEvents(s), camp = isCamp(s), hol = HOLI[s];
        const BIG = ['행사·시험', '쉬는 날·공지'];
        const shown = collapse(evs).sort((x, y) => BIG.includes(y.k) - BIG.includes(x.k));
        const chips = shown.slice(0, 4).map(e => { const [c, b] = KINDS[e.k] || KINDS['기타']; const tw = VT === '전체' && e.w && e.w !== '전체' ? `<i class="tw">${esc(TSHORT[e.w] || e.w)}</i>` : ''; if (e.lv) return `<span class="ce" style="--c:${c};--b:${b}">${tw}그룹 청음</span>`; return `<span class="ce${BIG.includes(e.k) ? ' big' : ''}" style="--c:${c};--b:${b}">${tw}${esc(e.t).replace(/\s*\(([^)]*)\)$/, ' <small>($1)</small>')}</span>`; }).join('') + (shown.length > 4 ? `<span class="more">+${shown.length - 4}</span>` : '');
        cells += `<button type="button" class="cd${camp ? ' camp' : ''}${we ? ' we' : ''}${hol ? ' hol' : ''}${thin ? ' thin' : ''}" data-d="${s}" aria-label="${m}월 ${d.getDate()}일 ${WD[(d.getDay() + 6) % 7]}요일${hol ? ', ' + hol : ''}${camp ? ', 캠프' : ''}, 일정 ${evs.length}개"><span class="n">${d.getDate()}</span>${hol ? `<span class="ht">${hol}</span>` : ''}<span class="evs">${chips}</span></button>`;
      }
      return `<div class="cal-m"><div class="cal-mh"><div><span class="mn">${m}월</span><span class="en">${en}</span></div><span class="note">${note}</span></div>
<div class="cal-g">${WD.map((w, i) => `<span class="wh${i > 4 ? ' we' : ''}">${w}</span>`).join('')}${cells}</div></div>`;
    }).join('');
  }

  function openDay(s) {
    cur = s; editing = null;
    const d = fromIso(s), camp = isCamp(s), hol = HOLI[s];
    $('#cal-dt').textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[wdOf(s)]}요일`;
    $('#cal-badge').textContent = hol || (camp ? '캠프 하는 날' : '캠프 없는 날');
    $('#cal-badge').className = 'badge' + (hol ? ' hol' : camp ? ' camp' : '');
    fillList(); resetForm();
    const has = EV.some(e => e.d === s);
    showForm(!has);
    const dlg = $('#cal-dlg');
    if (!dlg.open) dlg.showModal();
    setTimeout(() => (has ? $('#cf-open') : $('#cf-t')).focus(), 50);
  }
  // 캠프 특강·행사는 날짜를 바꾸면 시간표도 같이 바뀌어야 해서 ‘일정 바꾸기’로 보내요 (관리자 비밀번호 필요)
  const inTb = e => e.k === '특강' && !/마스터/.test(e.t);
  const mvBtn = e => (e.k === '특강' || e.k === '행사·시험') && e.d >= iso(new Date()) ? `<a class="li-mv" href="board.html?day=${encodeURIComponent(e.id)}" target="_blank">날짜 바꾸기</a>` : '';
  function fillList() {
    const all = EV.filter(e => e.d === cur).sort(byTime);
    const row = (label, e, showW, memo) => `<li><span class="lv-n">${esc(label)}</span><span class="lv-d">${[showW && e.w && e.w !== '전체' ? esc(e.w) : '', memo && e.m ? esc(e.m) : ''].filter(Boolean).join(' · ')}</span><span class="lv-a"><button type="button" data-edit="${esc(e.id)}">고치기</button><button type="button" data-del="${esc(e.id)}">지우기</button></span></li>`;
    const block = (title, k, items, unit, label, showW, wide) => {
      const [c, b] = KINDS[k] || KINDS['기타'];
      const same = items.every(e => e.m === items[0].m) ? items[0].m : '';
      return `<li class="grp" style="--c:${c};--b:${b}"><div class="li-main"><span class="li-t">${esc(title)}</span><span class="li-m">${items.length}${unit}${same ? ' · ' + esc(same) : ''}</span>
<ul class="lvl${wide ? ' wide' : ''}">${items.map(e => row(label(e), e, showW, !same)).join('')}</ul></div></li>`;
    };
    const single = e => {
      const [c, b] = KINDS[e.k] || KINDS['기타'];
      const n = e.g ? EV.filter(x => x.g === e.g).length : 0;
      return `<li style="--c:${c};--b:${b}"><div class="li-main"><span class="li-t">${esc(e.t)}</span>
<span class="li-m">${esc(e.k || '기타')} · ${esc(e.w || '전체')}${n > 1 ? ` · 같은 묶음 ${n}개` : ''}${e.by ? ` · ${esc(e.by)}` : ''}</span>${e.m ? `<span class="li-memo">${esc(e.m)}</span>` : ''}</div>
<div class="li-act">${mvBtn(e)}<button type="button" data-edit="${esc(e.id)}">고치기</button><button type="button" data-del="${esc(e.id)}">지우기</button></div></li>`;
    };
    const ear = all.filter(isEar).sort((x, y) => lvRank(x.t) - lvRank(y.t));
    let html = ear.length > 1 ? block('그룹 청음', '청음', ear, '개 반', e => e.t.replace(/^그룹 청음\s*[·:\-]?\s*/, '') || e.t, true) : ear.map(single).join('');
    const seen = new Set();
    for (const e of all.filter(x => !isEar(x))) {
      const key = e.k + '|' + e.t;
      if (seen.has(key)) continue; seen.add(key);
      const same = all.filter(x => !isEar(x) && x.k + '|' + x.t === key).sort((x, y) => tRank(x.w) - tRank(y.w) || (x.s || '').localeCompare(y.s || ''));
      html += same.length > 1 ? block(e.t, e.k, same, '개 반', x => x.w || '전체', false, true) : single(e);
    }
    $('#cal-list').innerHTML = html || '<li class="empty">아직 일정이 없어요. 아래에서 넣어 주세요.</li>';
  }
  function showForm(on) { $('#cal-form').hidden = !on; $('#cf-open').hidden = on; }
  function resetForm() {
    editing = null;
    $('#cal-form').reset();
    $('#cf-n').value = store.get('elmu-name');
    $('#cf-k').value = '특강';
    $('#cf-w').value = VT;
    $('#cf-rep-row').hidden = false; $('#cf-all-row').hidden = true;
    $('#cf-go').textContent = '일정 넣기'; $('#cf-cancel').hidden = true; $('#cf-delg').hidden = true;
    $('#cf-rep').innerHTML = [['one', '이 날만'], ['month', `${fromIso(cur).getMonth() + 1}월 캠프 날 매일`], ['all', '1·2월 캠프 날 매일'], ['week', `캠프 기간 매주 ${WD[wdOf(cur)]}요일`]].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    msg('');
  }
  function startEdit(id) {
    const e = EV.find(x => x.id === id); if (!e) return;
    editing = e;
    $('#cf-t').value = e.t; $('#cf-k').value = KINDS[e.k] ? e.k : '기타'; $('#cf-w').value = TARGETS.includes(e.w) || SUBT[e.w] ? e.w : '전체'; $('#cf-s').value = e.s || ''; $('#cf-e').value = e.e || ''; $('#cf-m').value = e.m || '';
    const n = e.g ? EV.filter(x => x.g === e.g).length : 0;
    $('#cf-rep-row').hidden = true; $('#cf-all-row').hidden = n < 2; $('#cf-all-n').textContent = n;
    $('#cf-all').checked = false;
    showForm(true);
    $('#cf-go').textContent = '고친 내용 저장'; $('#cf-cancel').hidden = false;
    $('#cf-delg').hidden = n < 2; $('#cf-delg').dataset.delg = e.g || ''; $('#cf-delg').textContent = `같은 묶음 ${n}개 모두 지우기`;
    $('#cf-t').focus();
  }
  function msg(t, k) { const m = $('#cf-msg'); m.textContent = t; m.className = 'cf-msg' + (k ? ' ' + k : ''); }

  function jsonp(params) {
    return new Promise((ok, no) => {
      const cb = 'c' + Math.random().toString(36).slice(2), sc = document.createElement('script');
      const timer = setTimeout(() => { done(); no(new Error('응답이 늦어요')); }, 20000);
      function done() { clearTimeout(timer); delete window[cb]; sc.remove(); }
      window[cb] = r => { done(); r && r.ok ? ok(r) : no(new Error((r && r.error) || '실패')); };
      sc.onerror = () => { done(); no(new Error('연결하지 못했어요')); };
      sc.src = URL0 + '?' + new URLSearchParams({ ...params, callback: cb });
      document.head.appendChild(sc);
    });
  }
  const post = params => fetch(URL0, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(params) });
  // 한 번만 넣을 일정 (컴퓨터 없이 정한 것). 누군가 사이트를 열면 구글 시트에 한 번 들어가고, 'seed-' 표시로 다시 넣지 않아요.
  // 예전 반 이름은 새 이름으로 보여요: 고급 → 고급1, 입시 → 화·목은 서울대, 월·수·금은 고급2
  const earName = e => { const m = /^그룹 청음\s*·\s*(고급|입시)$/.exec(e.t || ''); if (!m) return e; const w = new Date(e.d + 'T12:00:00').getDay(); return { ...e, t: '그룹 청음 · ' + (m[1] === '고급' ? '고급1' : w === 2 || w === 4 ? '서울대' : '고급2') }; };
  const realEv = list => list.filter(e => !/^(seed|x)-/.test(String(e.id))).map(earName);
  const mmdd = s => s.slice(5, 7) + s.slice(8, 10);
  const SEEDS = [{
    id: 'seed-20261216',
    events: () => [
      { id: 'orch270120', d: '2027-01-20', s: '', e: '', t: '관현악법', k: '특강', w: '전체', g: '', m: '1월 셋째 주 수요일 특강 · 강사는 정해지면 채워요' },
      ...campDays().map(d => ({ id: 'pianoa27' + mmdd(d), d, s: '', e: '', t: '피아노 연습', k: '피아노', w: '예비고3·N수생', g: 'pianoa27', m: '5층 · 오전 세 타임 연달아 · 작년과 같아요' })),
      ...campDays().map(d => ({ id: 'pianob27' + mmdd(d), d, s: '', e: '', t: '피아노 연습', k: '피아노', w: '초등~고2', g: 'pianob27', m: '5층 · 오후 두 타임 · 작년과 같아요' }))
    ],
    sheet: [
      { action: 'itemAdd', tab: '프로그램', data: { '프로그램': '관현악법 특강', '종류': '특강', '1월': 'O', '2월': '', '횟수·시간': '1/20(수) 하루', '상태': '확정', '출처': '2027 새로', '메모': '강사는 정해지면 채우기' } },
      { action: 'itemEdit', tab: '프로그램', key: '피아노 연습 · 매일', data: { '메모': '작년처럼: 예비고3·N수생은 오전 세 타임 연달아, 초등~고2는 오후 두 타임 · 5층 501~518호' } }
    ]
  }, {
    id: 'seed-20261216b',
    del: ['orch270118', 'orch270119', 'orch270121', 'orch270122'],
    events: () => [{ id: 'orch270120', d: '2027-01-20', s: '', e: '', t: '관현악법', k: '특강', w: '전체', g: '', m: '1월 셋째 주 수요일 특강 · 강사는 정해지면 채워요' }],
    sheet: [{ action: 'itemEdit', tab: '프로그램', key: '관현악법 특강', data: { '횟수·시간': '1/20(수) 하루', '메모': '강사는 정해지면 채우기' } }]
  }];
  let seeding = false;
  async function maybeSeed(raw) {
    if (seeding) return;
    const todo = SEEDS.filter(x => !raw.some(e => e.id === x.id) && !sessionStorage.getItem(x.id));
    if (!todo.length) return;
    seeding = true;
    try {
      for (const x of todo) {
        sessionStorage.setItem(x.id, '1');
        if (x.del && x.del.length) await post({ action: 'calDelete', ids: JSON.stringify(x.del) });
        const evs = x.events().filter(e => x.del || !raw.some(r => r.id === e.id));
        evs.push({ id: x.id, d: '2000-01-01', s: '', e: '', t: '자동 추가 기록', k: '기타', w: '전체', g: '', m: x.id });
        await post({ action: 'calSave', name: '창민', data: JSON.stringify(evs) });
        for (const op of x.sheet || []) await post({ ...op, data: JSON.stringify(op.data) });
      }
      setTimeout(() => load(true), 3500);
    } catch (e) {} finally { seeding = false; }
  }
  async function load(quiet) {
    try {
      const r = await jsonp({ action: 'cal' });
      if (!Array.isArray(r.events)) throw new Error('캘린더 연결 전이에요');
      EV = realEv(r.events); live = true; render(); maybeSeed(r.events);
      if ($('#cal-dlg').open && cur) fillList();
      $('#cal-state').textContent = `구글 시트 · ${r.at} 불러옴 · 일정 ${EV.length}개`;
      return true;
    } catch (err) {
      if (!quiet) { live = false; render(); $('#cal-state').textContent = '캘린더를 불러오지 못했어요: ' + err.message; }
      return false;
    }
  }
  async function sync(params, okText) {
    busy = true; $('#cf-go').disabled = true; msg('저장하는 중…');
    try {
      await post(params);
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) { await new Promise(r => setTimeout(r, 700 + i * 700)); ok = await check(); }
      if (!ok) throw new Error('저장을 확인하지 못했어요. 잠시 뒤 새로고침해 주세요.');
      msg(okText, 'ok');
    } catch (err) { msg(err.message, 'err'); }
    busy = false; $('#cf-go').disabled = false;
  }
  let expect = null;
  async function check() {
    const r = await jsonp({ action: 'cal' }).catch(() => null);
    if (!r || !Array.isArray(r.events)) return false;
    const pass = expect ? expect(r.events) : true;
    if (pass) { EV = realEv(r.events); render(); if ($('#cal-dlg').open) fillList(); $('#cal-state').textContent = `구글 시트 · ${r.at} 불러옴 · 일정 ${EV.length}개`; }
    return pass;
  }

  document.addEventListener('click', e => {
    const tg = e.target.closest('[data-tg]');
    if (tg) { VT = tg.dataset.tg; store.set('elmu-cal-t', VT); render(); return; }
    const cell = e.target.closest('#cal-months button.cd');
    if (cell) { openDay(cell.dataset.d); return; }
    const ed = e.target.closest('[data-edit]'); if (ed) { startEdit(ed.dataset.edit); return; }
    const dl = e.target.closest('[data-del]');
    if (dl) {
      const id = dl.dataset.del, was = EV.find(x => x.id === id); EV = EV.filter(x => x.id !== id); render(); fillList(); if (editing && editing.id === id) resetForm();
      expect = evs => !evs.some(x => x.id === id);
      sync({ action: 'calDelete', ids: JSON.stringify([id]) }, was && inTb(was) ? '지웠어요. 시간표의 특강은 그대로 있어요.' : '지웠어요.'); return;
    }
    const dg = e.target.closest('[data-delg]');
    if (dg) {
      const g = dg.dataset.delg, ids = EV.filter(x => x.g === g).map(x => x.id);
      if (!window.confirm(`같은 묶음 일정 ${ids.length}개를 모두 지울까요?`)) return;
      EV = EV.filter(x => x.g !== g); render(); fillList(); resetForm();
      expect = evs => !evs.some(x => ids.includes(x.id));
      sync({ action: 'calDelete', ids: JSON.stringify(ids) }, `${ids.length}개를 지웠어요.`); return;
    }
    if (e.target.closest('#cf-open')) { resetForm(); showForm(true); $('#cf-cancel').hidden = false; $('#cf-t').focus(); return; }
    if (e.target.closest('#cf-cancel')) { resetForm(); if (EV.some(x => x.d === cur)) showForm(false); return; }
    if (e.target.closest('#cal-x')) { $('#cal-dlg').close(); }
  });
  $('#cal-dlg').addEventListener('click', e => { if (e.target === $('#cal-dlg')) $('#cal-dlg').close(); });
  $('#cal-form').addEventListener('submit', e => {
    e.preventDefault();
    if (busy) return;
    const t = $('#cf-t').value.trim(), name = $('#cf-n').value.trim();
    if (!t) { msg('제목을 적어 주세요.', 'err'); $('#cf-t').focus(); return; }
    if (!live) { msg('구글 시트와 연결되지 않아 저장할 수 없어요.', 'err'); return; }
    if (name) store.set('elmu-name', name);
    const base = { t, k: $('#cf-k').value, w: $('#cf-w').value, s: '', e: '', m: $('#cf-m').value.trim() };
    let list;
    if (editing) {
      const targets = $('#cf-all').checked && editing.g ? EV.filter(x => x.g === editing.g) : [editing];
      list = targets.map(x => Object.assign(x, base));
    } else {
      const rep = $('#cf-rep').value, m0 = fromIso(cur).getMonth(), w0 = wdOf(cur);
      const dates = rep === 'one' ? [cur] : rep === 'month' ? campDays(s => fromIso(s).getMonth() === m0) : rep === 'all' ? campDays() : campDays(s => wdOf(s) === w0);
      if (rep !== 'one' && !dates.includes(cur) && !window.confirm('이 날은 캠프 날이 아니라서 빠져요. 계속할까요?')) return;
      const g = dates.length > 1 ? newId() : '';
      list = dates.map(d => Object.assign({ id: newId() + d.slice(5).replace('-', ''), d, g, by: name || '선생님' }, base));
      EV = EV.concat(list);
    }
    render(); fillList();
    const ids = list.map(x => x.id), sig = JSON.stringify(list.map(x => [x.id, x.t, x.k, x.s, x.e, x.m, x.w]));
    expect = evs => { const got = evs.filter(x => ids.includes(x.id)); return got.length === ids.length && JSON.stringify(ids.map(id => { const x = got.find(y => y.id === id); return [x.id, x.t, x.k, x.s, x.e, x.m, x.w || '전체']; })) === sig; };
    const text = editing ? (list.length > 1 ? `${list.length}개를 고쳤어요.` : '고쳤어요.') : (list.length > 1 ? `${list.length}일에 넣었어요.` : inTb(base) ? '넣었어요. 시간표에는 따로 넣어야 해요.' : '넣었어요.');
    resetForm();
    sync({ action: 'calSave', name: name || '선생님', data: JSON.stringify(list) }, text);
  });

  render();
  load();
  addEventListener('message', e => { if (e.origin === location.origin && e.data === 'elmu-cal' && !busy && !$('#cal-dlg').open) load(true); });
  setInterval(() => { if (!busy && !$('#cal-dlg').open) load(true); }, 120000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !busy && !$('#cal-dlg').open) load(true); });
  window.addEventListener('focus', () => { if (!busy && !$('#cal-dlg').open) load(true); });
})();
