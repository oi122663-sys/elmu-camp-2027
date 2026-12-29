// 특강 자료 · 선생님 배정 · 강의실 배정
// 저장은 캘린더와 같은 구글 시트 '캘린더' 탭에 해요. 날짜는 2000-01-01, 아이디는 x- 로 시작해서 캘린더에는 안 보여요.
// 종류(선생님 배정 · 강의실 배정 · 특강 자료)와 대상(수업 이름)으로 시트에서도 읽을 수 있어요.
(function () {
  'use strict';
  const URL0 = 'https://script.google.com/macros/s/AKfycbwqj7bigiiDZiHZFPHU-y6auf8iA6__tobku2qa16cBLJ2dVegI1LcIrt9qLpU2WPIFTA/exec';
  const D0 = '2000-01-01';
  const K = { tc: '선생님 배정', rm: '강의실 배정', mt: '특강 자료' };
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } } };

  // 수업 목록 · 캘린더와 같은 이름과 순서
  const C = { ear: '#5B4B8A', pia: '#3D6CC0', sp: '#B5651D', ev: '#2E8A74' };
  const GROUPS = [
    ['1월 · 그룹 청음', C.ear, [['e11', '1월 청음 · 초급', '매일 9:30~10:30'], ['e12', '1월 청음 · 중급', '매일 10:30~11:30'], ['e13', '1월 청음 · 고급1', '매일 11:30~12:30'], ['e16', '1월 청음 · 고급2', '월·수·금 1:15~2:00'], ['e14', '1월 청음 · 서울대', '화·목 1:15~2:00'], ['e15', '1월 청음 · 시작', '매일 2:00~3:00 · 특강 날 11:30']]],
    ['2월 · 그룹 청음', C.ear, [['e21', '2월 청음 · 초급', '매일 9:30~10:30'], ['e22', '2월 청음 · 중급', '매일 10:30~11:30'], ['e23', '2월 청음 · 고급1', '매일 11:30~12:30'], ['e26', '2월 청음 · 고급2', '월·수·금 1:15~2:00'], ['e24', '2월 청음 · 서울대', '화·목 1:15~2:00'], ['e25', '2월 청음 · 시작', '매일 2:00~3:00 · 특강 날 11:30']]],
    ['피아노 연습', C.pia, [['p1', '1월 피아노', '월~금 9:30~4:00'], ['p2', '2월 피아노', '월~금 9:30~4:00']]],
    ['특강', C.sp, [['sib1', '시벨리우스 특강 1회', '1/7 (목)'], ['forma', '형식론', '1/12 (화)', '형식 첫걸음'], ['sabo1', '사보 특강 1회', '1/14 (목)'], ['orch', '관현악법', '1/19 (화)'], ['ai', 'AI 음악 특강', '1/21 (목)', 'AI 시대의 작곡'], ['sing', '시창 1회', '1/26 (화)', '노래로 배우는 화성'],
      ['an2', '분석론', '2/16 (화)', '귀로 읽는 작곡가'], ['sib2', '시벨리우스 특강 2회', '2/18 (목)'], ['sing2', '시창 2회', '2/23 (화)', '노래로 배우는 화성'], ['sabo2', '사보 특강 2회', '2/25 (목)'], ['pmc', '피아노 마스터클래스', '2/26 (금)']]],
    ['저녁 화성 · 대비반', C.sp, [['cor1', '코랄 화성 · 중3~고2', '매주 월'], ['rom1', '낭만 화성 · 중3~고2', '1/8·15·22, 2/19 (금)'], ['snu3', '예종 서울대 대비반 · 고3', '매주 토']]],
    ['행사', C.ev, [['info', '대입설명회', '1/28 (목)'], ['concert', '음악회', '1/29 (금)']]],
  ];
  const LECT = GROUPS.find(g => g[0] === '특강')[2];
  const ROOMS = [...'ABCDEFG'.split('').map(x => x + '방'), ...Array.from({ length: 18 }, (_, i) => `${501 + i}호`)];
  const ROOM_HINT = { p1: '5층 연습실', p2: '5층 연습실' };
  const title = r => r[3] ? `${r[1]} <small>(${esc(r[3])})</small>` : esc(r[1]);

  let R = [], live = false, saving = 0;
  // 특강·행사 날짜는 달력에서 읽어요. 날짜를 바꾸면 여기도 같이 바뀌어요
  const EVID = { sib1: 'e180', forma: 'e182', sabo1: 'e183', orch: 'e185', ai: 'e186', sing: 'e187', an2: 'e189', sib2: 'e181', sing2: 'e188', sabo2: 'e184', pmc: 'e190', info: 'e207', concert: 'e208' };
  function dates(E) {
    const at = {}; GROUPS.forEach(g => g[2].forEach(r => { const e = EVID[r[0]] && E.find(x => x.id === EVID[r[0]]); if (e && /^\d{4}-\d\d-\d\d$/.test(e.d)) { const [y, m, d] = e.d.split('-').map(Number); r[2] = `${m}/${d} (${'일월화수목금토'[new Date(y, m - 1, d).getDay()]})`; at[r[0]] = e.d; } }));
    LECT.sort((a, b) => (at[a[0]] || '9').localeCompare(at[b[0]] || '9'));
  }
  const rec = id => R.find(x => x.id === id);

  function jsonp(params) {
    return new Promise((ok, no) => {
      const cb = 'dk' + Math.random().toString(36).slice(2), sc = document.createElement('script');
      const t = setTimeout(() => { done(); no(new Error('응답이 늦어요')); }, 20000);
      function done() { clearTimeout(t); delete window[cb]; sc.remove(); }
      window[cb] = r => { done(); r && r.ok ? ok(r) : no(new Error((r && r.error) || '불러오지 못했어요')); };
      sc.onerror = () => { done(); no(new Error('연결하지 못했어요')); };
      sc.src = URL0 + '?' + new URLSearchParams({ ...params, callback: cb });
      document.head.appendChild(sc);
    });
  }
  const post = p => fetch(URL0, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(p) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function load(quiet) {
    try {
      const r = await jsonp({ action: 'cal' });
      dates(r.events || []);
      if (!saving) { R = (r.events || []).filter(e => /^x-/.test(e.id)); live = true; render(); }
      setState(`구글 시트 · ${r.at} 불러옴`);
    } catch (e) { if (!quiet) setState('불러오지 못했어요 · 잠시 뒤 새로고침해 주세요', 'err'); }
  }
  function setState(t, cls) { for (const el of document.querySelectorAll('.dk-state')) { el.textContent = t; el.className = 'dk-state' + (cls ? ' ' + cls : ''); } }

  // 저장 → 시트에서 다시 읽어 확인
  async function save(list, del) {
    saving++; setState('저장하는 중…');
    let ok = false;
    try {
      if (del && del.length) await post({ action: 'calDelete', ids: JSON.stringify(del) });
      if (list && list.length) await post({ action: 'calSave', name: store.get('elmu-name') || '선생님', data: JSON.stringify(list) });
      for (let i = 0; i < 4 && !ok; i++) {
        await sleep(800 + i * 700);
        const r = await jsonp({ action: 'cal' });
        const got = r.events || [];
        ok = (list || []).every(x => got.some(y => y.id === x.id && y.t === x.t.trim() && y.m === x.m.trim())) && (del || []).every(id => !got.some(y => y.id === id));
        if (ok) { R = got.filter(e => /^x-/.test(e.id)); setState(`저장했어요 · ${r.at}`, 'ok'); }
      }
      if (!ok) setState('저장을 확인하지 못했어요 · 새로고침해서 확인해 주세요', 'err');
    } catch (e) { setState('저장하지 못했어요: ' + e.message, 'err'); }
    saving--; render();
    return ok;
  }
  const mk = (kind, key, label, t, m, g) => ({ id: `x-${kind}-${key}`, d: D0, s: '', e: '', t: String(t || '').slice(0, 80), k: K[kind], w: String(label).slice(0, 20), g: g || `x-${kind}`, m: String(m || '').slice(0, 300) });

  // ----- 선생님 배정 · 강의실 배정 (같은 모양의 표) -----
  function asgHTML(kind) {
    return GROUPS.map(([gname, col, rows]) => `<div class="dk-grp" style="--c:${col}"><h3>${esc(gname)}</h3><div class="dk-rows">${rows.map(r => {
      const x = rec(`x-${kind}-${r[0]}`) || {};
      const ph = kind === 'tc' ? '선생님 이름' : (ROOM_HINT[r[0]] || '강의실');
      return `<div class="dk-row" data-kind="${kind}" data-key="${r[0]}" data-label="${esc(r[1])}">
<div class="dk-what"><b>${title(r)}</b><span>${esc(r[2])}</span></div>
<input class="dk-main" value="${esc(x.t || '')}" placeholder="${esc(ph)}" aria-label="${esc(r[1])} ${kind === 'tc' ? '선생님' : '강의실'}" maxlength="80"${kind === 'rm' ? ' list="dk-rooms"' : ' list="dk-tcs"'}>
<input class="dk-memo" value="${esc(x.m || '')}" placeholder="메모" aria-label="${esc(r[1])} 메모" maxlength="300">
</div>`;
    }).join('')}</div></div>`).join('');
  }
  function names(kind) {
    const map = new Map();
    for (const [, , rows] of GROUPS) for (const r of rows) {
      const x = rec(`x-${kind}-${r[0]}`); if (!x || !x.t) continue;
      for (const n of x.t.split(/[,，、/·]|\s{2,}/).map(s => s.trim()).filter(Boolean)) { if (!map.has(n)) map.set(n, []); map.get(n).push(r); }
    }
    return map;
  }
  function byWhoHTML(kind) {
    const map = names(kind);
    if (!map.size) return `<p class="dk-empty">${kind === 'tc' ? '선생님 이름을 넣으면 선생님별로 모아서 보여 줘요.' : '강의실을 넣으면 강의실별로 모아서 보여 줘요.'}</p>`;
    const keys = [...map.keys()].sort((a, b) => kind === 'rm' ? ROOMS.indexOf(a) - ROOMS.indexOf(b) || a.localeCompare(b, 'ko') : map.get(b).length - map.get(a).length || a.localeCompare(b, 'ko'));
    return `<div class="dk-who">${keys.map(n => `<div class="dk-card"><b>${esc(n)}</b><span class="cnt">${map.get(n).length}</span><ul>${map.get(n).map(r => `<li>${esc(r[1])} <small>${esc(r[2])}</small></li>`).join('')}</ul></div>`).join('')}</div>`;
  }

  // ----- 특강 자료 -----
  function mtHTML() {
    return `<div class="dk-lects">${LECT.map(r => {
      const tc = (rec(`x-tc-${r[0]}`) || {}).t, rm = (rec(`x-rm-${r[0]}`) || {}).t;
      const items = R.filter(x => x.g === `x-mt-${r[0]}` && x.id !== `x-mn-${r[0]}`).sort((a, b) => a.id.localeCompare(b.id));
      const memo = (rec(`x-mn-${r[0]}`) || {}).m || '';
      return `<article class="dk-lec" data-key="${r[0]}" data-label="${esc(r[1])}">
<div class="dk-lh"><span class="dk-date">${esc(r[2])}</span><h3>${title(r)}</h3></div>
<dl class="dk-kv"><dt>강사</dt><dd>${tc ? esc(tc) : '<a href="#teachers">선생님 배정에서 정해요</a>'}</dd><dt>강의실</dt><dd>${rm ? esc(rm) : '<a href="#rooms">강의실 배정에서 정해요</a>'}</dd></dl>
<ul class="dk-files">${items.length ? items.map(x => `<li>${/^https?:\/\//i.test(x.m) ? `<a href="${esc(x.m)}" target="_blank" rel="noopener">${esc(x.t || x.m)}</a>` : `<span>${esc(x.t)}${x.m ? ` · ${esc(x.m)}` : ''}</span>`}<button type="button" class="dk-x" data-del="${esc(x.id)}" aria-label="${esc(x.t)} 지우기">지우기</button></li>`).join('') : '<li class="dk-none">아직 올린 자료가 없어요</li>'}</ul>
<form class="dk-add" autocomplete="off"><input name="t" placeholder="자료 이름" maxlength="80" aria-label="자료 이름"><input name="m" placeholder="링크 붙여넣기" maxlength="300" aria-label="자료 링크"><button type="submit">자료 추가</button></form>
<textarea class="dk-note" placeholder="준비할 것 · 메모" maxlength="300" aria-label="${esc(r[1])} 준비 메모">${esc(memo)}</textarea>
</article>`;
    }).join('')}</div>`;
  }

  // 다시 그려도 쓰던 칸(커서 위치·아직 저장 안 한 글자)은 그대로 둬요
  const sel = el => { const h = el.closest('[data-key]'); if (!h) return null; const sec = h.closest('section'); return [sec ? sec.id : '', h.dataset.kind || '', h.dataset.key, el.name ? `[name="${el.name}"]` : '.' + String(el.className).split(' ')[0]]; };
  const find = s => { const h = document.querySelector(`#${s[0]} [data-key="${s[2]}"]${s[1] ? `[data-kind="${s[1]}"]` : ''}`); return h && h.querySelector(s[3]); };
  function render() {
    const act = document.activeElement;
    const keep = act && act.closest && act.closest('#teachers, #rooms, #materials') && /INPUT|TEXTAREA/.test(act.tagName) ? [sel(act), act.value, act.selectionStart] : null;
    const drafts = [...document.querySelectorAll('.dk-add input')].filter(i => i.value).map(i => [sel(i), i.value]);
    $('#tc-list').innerHTML = asgHTML('tc'); $('#tc-who').innerHTML = byWhoHTML('tc');
    $('#rm-list').innerHTML = asgHTML('rm'); $('#rm-who').innerHTML = byWhoHTML('rm');
    $('#mt-list').innerHTML = mtHTML();
    $('#dk-tcs').innerHTML = [...names('tc').keys()].map(n => `<option value="${esc(n)}">`).join('');
    for (const [s, v] of drafts) { const el = s && find(s); if (el) el.value = v; }
    if (keep && keep[0]) {
      const el = find(keep[0]);
      if (el) { el.value = keep[1]; el.focus(); try { if (keep[2] != null) el.setSelectionRange(keep[2], keep[2]); } catch (e) {} }
    }
  }

  // 표 입력: 칸을 벗어나거나 엔터를 누르면 저장
  async function saveRow(row) {
    const kind = row.dataset.kind, key = row.dataset.key, label = row.dataset.label;
    const t = row.querySelector('.dk-main').value.trim(), m = row.querySelector('.dk-memo').value.trim();
    const cur = rec(`x-${kind}-${key}`);
    if ((cur ? cur.t : '') === t && (cur ? cur.m : '') === m) return;
    if (!t && !m) { if (cur) await save([], [cur.id]); return; }
    const r = mk(kind, key, label, t, m);
    R = R.filter(x => x.id !== r.id).concat({ ...r }); await save([r]);
  }
  document.addEventListener('change', e => {
    const row = e.target.closest('.dk-row'); if (row) { saveRow(row); return; }
    const note = e.target.closest('.dk-note');
    if (note) {
      const lec = note.closest('.dk-lec'), key = lec.dataset.key, v = note.value.trim(), cur = rec(`x-mn-${key}`);
      if ((cur ? cur.m : '') === v) return;
      if (!v) { if (cur) save([], [cur.id]); return; }
      const r = { ...mk('mt', key, lec.dataset.label, '준비 메모', v, `x-mt-${key}`), id: `x-mn-${key}` };
      R = R.filter(x => x.id !== r.id).concat({ ...r }); save([r]);
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.dk-row input')) e.target.blur(); });
  document.addEventListener('submit', e => {
    const f = e.target.closest('.dk-add'); if (!f) return;
    e.preventDefault();
    const lec = f.closest('.dk-lec'), key = lec.dataset.key;
    let t = f.t.value.trim(), m = f.m.value.trim();
    if (!t && !m) { f.t.focus(); return; }
    if (m && !/^https?:\/\//i.test(m) && /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(m)) m = 'https://' + m;
    if (!t) t = m.replace(/^https?:\/\//i, '').slice(0, 60);
    const r = { ...mk('mt', key + '-' + Date.now().toString(36), lec.dataset.label, t, m, `x-mt-${key}`) };
    R = R.concat({ ...r }); render(); save([r]);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('.dk-x'); if (!b) return;
    const id = b.dataset.del; R = R.filter(x => x.id !== id); render(); save([], [id]);
  });

  $('#dk-rooms').innerHTML = [...ROOMS, '5층 연습실', '외부 공연장'].map(n => `<option value="${esc(n)}">`).join('');
  render(); load();
  addEventListener('message', e => { if (e.origin === location.origin && e.data === 'elmu-cal') load(true); });
  setInterval(() => { const a = document.activeElement; if (!saving && !(a && a.closest && a.closest('#teachers, #rooms, #materials') && /INPUT|TEXTAREA/.test(a.tagName))) load(true); }, 120000);
})();
