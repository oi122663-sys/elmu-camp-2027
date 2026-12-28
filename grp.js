/* 엘뮤 2027 겨울 캠프 · 반 바꾸기 (관리자만)
   사이트(board.html)와 앱(app/admin.html)이 같이 써요. 학생을 고르고 반을 바꾸면
   청음·저녁 수업 명단을 옮기고, 겹치는 피아노는 빈 시간으로 옮겨요. 저장 전에 달라지는 내용을 먼저 보여 줘요. */
window.ElmuGrp = (() => {
  'use strict';
  const CAMPS = { 1: { start: [2027, 0, 4], weeks: 4 }, 2: { start: [2027, 1, 15], weeks: 2 } };
  const WEEKS = [[1, 1], [1, 2], [1, 3], [1, 4], [2, 1], [2, 2]];
  const DN = ['월', '화', '수', '목', '금', '토'], LV = ['시작', '초급', '중급', '고급1', '고급2', '서울대'];
  const MAIN = ['고급2', '고급1', '서울대', '중급', '초급', '시작']; // 두 반을 들으면 이 순서로 학생 이름 옆에 적어요
  const EAR = '그룹 청음', PIA = '피아노 연습', DAYEND = 960;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0'), fmt = m => `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`;
  const uid = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const wksOf = l => l.w ? [+l.w] : Array.from({ length: CAMPS[l.c].weeks }, (_, i) => i + 1).filter(k => !(l.x || []).map(Number).includes(k));
  const dateOf = (c, w, d) => { const [y, m, a] = CAMPS[c].start; return new Date(y, m, a + (w - 1) * 7 + d); };
  const md = x => `${x.getMonth() + 1}/${x.getDate()}`;
  const josa = (s, a, b) => { const k = s.charCodeAt(s.length - 1); if (/[0-9]$/.test(s)) return s + (/[013678]$/.test(s) ? a : b); return s + ((k - 0xAC00) % 28 ? a : b); };
  const ro = s => { const k = s.charCodeAt(s.length - 1); if (/[0-9]$/.test(s)) return s + (/[036]$/.test(s) ? '으로' : '로'); const j = (k - 0xAC00) % 28; return s + (j && j !== 8 ? '으로' : '로'); };
  const isEar = l => l.sub === EAR && l.lv, isPia = l => l.sub === PIA, isEve = l => !isEar(l) && !isPia(l) && l.sub !== '특강' && (l.s >= DAYEND || +l.d === 5);
  const over = (a, b) => a.s < b.e && b.s < a.e;
  const past = (c, w) => { const t = new Date(); t.setHours(0, 0, 0, 0); return dateOf(c, w, 5) < t; };
  // 주 묶음을 짧게: 1월 2–4주, 2월
  function wkTxt(list) {
    return [1, 2].map(c => { const k = list.filter(x => x[0] === c).map(x => x[1]).sort(); if (!k.length) return ''; if (k.length === CAMPS[c].weeks) return `${c}월`; const run = k[k.length - 1] - k[0] === k.length - 1; return `${c}월 ${k.length > 1 && run ? `${k[0]}–${k[k.length - 1]}` : k.join('·')}주`; }).filter(Boolean).join(', ');
  }
  const dayTxt = ds => { const k = [...new Set(ds)].sort(); return k.length === 5 && k[4] === 4 ? '월~금' : k.map(d => DN[d]).join('·'); };

  const inC = (lessons, c) => lessons.filter(l => +l.c === c);
  // 그 학생이 그 주에 듣는 청음 반
  const earOf = (lessons, n, c, w) => LV.filter(v => lessons.some(l => +l.c === c && isEar(l) && l.lv === v && l.st.includes(n) && wksOf(l).includes(w)));
  // 지금 반: 아직 안 지난 주 가운데 청음이 있는 첫 주
  function nowEar(lessons, n, camps = [1, 2]) {
    const W = WEEKS.filter(([c]) => camps.includes(c)), A = W.filter(([c, w]) => !past(c, w)).concat(W.filter(([c, w]) => past(c, w)).reverse());
    for (const [c, w] of A) { const e = earOf(lessons, n, c, w); if (e.length) return e; }
    return [];
  }
  function earInfo(lessons, v, c) { // 반마다 요일과 시간 (가장 많은 시간 기준)
    const L = lessons.filter(l => isEar(l) && l.lv === v && (!c || +l.c === c)); if (!L.length) return '';
    const cnt = {}; L.forEach(l => { const k = l.s + '-' + l.e; cnt[k] = (cnt[k] || 0) + wksOf(l).length; });
    const [s, e] = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0].split('-').map(Number);
    return `${dayTxt(L.map(l => +l.d))} ${fmt(s)}–${fmt(e)}`;
  }

  /* 바꾸기 계획. q = { name, weeks:[[c,w]…], ear: 반 이름 목록 | null(그대로), eve: { 과목: true|false } } */
  function plan(lessons, cfg, q, by) {
    const n = q.name, occ = [], out = { up: [], del: [], add: [], rem: [], moves: [], swaps: [], lost: [], warn: [], rest: [], none: [] };
    const camps = [...new Set(q.weeks.map(x => x[0]))], has = (c, w) => q.weeks.some(x => x[0] === c && x[1] === w);
    lessons.filter(l => camps.includes(+l.c)).forEach(l => wksOf(l).forEach(w => occ.push({ l, c: +l.c, w, d: +l.d, s: +l.s, e: +l.e, rm: l.rm || '', st: l.st || [], ch: false })));
    // 쉬는 날: 낮 수업이 하나도 없는 날 (그 달에 낮 수업이 있는 학생만)
    const dayKey = o => o.c + '-' + o.w + '-' + o.d, on = new Set(occ.filter(o => o.e <= DAYEND && o.st.includes(n)).map(dayKey)), active = c => [...on].some(k => +k[0] === c);
    const isRest = o => o.d < 5 && active(o.c) && !on.has(dayKey(o));
    const added = [], freed = [];
    occ.forEach(o => {
      if (!has(o.c, o.w)) return;
      let want = null;
      if (isEar(o.l) && q.ear) want = q.ear.includes(o.l.lv); else if (isEve(o.l) && q.eve && o.l.sub in q.eve) want = q.eve[o.l.sub];
      if (want === null) return;
      const h = o.st.includes(n);
      if (want && !h) { if (isRest(o)) { out.rest.push(o); return; } o.st = [...o.st, n]; o.ch = true; added.push(o); out.add.push(o); }
      else if (!want && h) { o.st = o.st.filter(x => x !== n); o.ch = true; freed.push(o); out.rem.push(o); }
    });
    // 반이 그 달에 아예 없으면 알려 줘요
    if (q.ear) q.ear.forEach(v => camps.forEach(c => { if (!occ.some(o => o.c === c && isEar(o.l) && o.l.lv === v)) out.none.push(`${c}월에는 청음 ${v} 수업이 없어요`); }));
    // 새 반과 겹치는 수업
    const hit = new Map();
    added.forEach(a => occ.forEach(p => {
      if (p === a || p.c !== a.c || p.w !== a.w || p.d !== a.d || !p.st.includes(n) || !over(p, a)) return;
      if (!isPia(p.l)) { out.warn.push([p, a]); return; }
      const k = [p.c, p.d, p.l.id].join('|'); if (!hit.has(k)) hit.set(k, new Set()); hit.get(k).add(p);
    }));
    const slots = c => { const m = new Map(); occ.forEach(o => { if (o.c === c && isPia(o.l) && !hitAll.has(o)) m.set(o.s + '-' + o.e, [o.s, o.e]); }); return [...m.values()].sort((a, b) => a[0] - b[0]); };
    const hitAll = new Set([...hit.values()].flatMap(x => [...x])), base = {}; camps.forEach(c => { base[c] = slots(c); });
    hitAll.forEach(p => { p.gone = true; });
    const busyMe = (c, w, d, s, e) => occ.some(o => !o.gone && o.c === c && o.w === w && o.d === d && o.st.includes(n) && o.s < e && s < o.e);
    const busyRm = (c, w, d, s, e, rm) => occ.some(o => !o.gone && o.c === c && o.w === w && o.d === d && o.rm === rm && o.s < e && s < o.e);
    const mine = {}, withM = {};
    function place(P) { // 같은 요일의 같은 피아노: 여러 주를 한 번에 옮길 곳
      const { c, d, s, rm } = P[0], fr = freed.filter(f => f.c === c && f.d === d).map(f => f.s);
      const near = x => (fr.includes(x[0]) ? 0 : 1000) + Math.abs(x[0] - s);
      const cnt = {}, today = new Set(); occ.forEach(o => { if (o.c === c && isPia(o.l) && o.rm) { cnt[o.rm] = (cnt[o.rm] || 0) + 1; if (o.d === d && P.some(p => p.w === o.w)) today.add(o.rm); } });
      const rooms = Object.keys(cnt).sort((a, b) => (b === rm) - (a === rm) || (mine[b] || 0) - (mine[a] || 0) || today.has(b) - today.has(a) || cnt[b] - cnt[a] || a.localeCompare(b, 'ko', { numeric: true }));
      for (const [ss, ee] of base[c].slice().sort((a, b) => near(a) - near(b))) for (const r of rooms) if (P.every(p => !busyMe(c, p.w, d, ss, ee) && !busyRm(c, p.w, d, ss, ee, r))) return [ss, ee, r];
      return null;
    }
    const put = (P, t) => { P.forEach(p => { out.moves.push({ c: p.c, w: p.w, d: p.d, s0: p.s, r0: p.rm, s: t[0], rm: t[2] }); p.gone = false; p.ch = true; [p.s, p.e, p.rm] = t; mine[t[2]] = (mine[t[2]] || 0) + 1; }); };
    // 빈 방이 없을 때: 그 시간에 올 수 있는 다른 학생과 피아노 시간을 맞바꿔요
    function trade(p) {
      const { c, w, d, s, e, rm } = p, fr = base[c].filter(x => !busyMe(c, w, d, x[0], x[1])); if (!rm || busyRm(c, w, d, s, e, rm)) return false;
      const cand = occ.filter(o => !o.gone && o !== p && o.c === c && o.w === w && o.d === d && isPia(o.l) && o.rm && o.st.length === 1 && o.st[0] !== n && fr.some(x => x[0] === o.s && x[1] === o.e) && !occ.some(z => z !== o && !z.gone && z.c === c && z.w === w && z.d === d && z.st.includes(o.st[0]) && z.s < e && s < z.e));
      cand.sort((a, b) => (withM[b.st[0]] || 0) - (withM[a.st[0]] || 0) || Math.abs(a.s - s) - Math.abs(b.s - s) || a.st[0].localeCompare(b.st[0], 'ko'));
      const o = cand[0]; if (!o) return false; const m = o.st[0], t = [o.s, o.e, o.rm]; withM[m] = (withM[m] || 0) + 1;
      out.swaps.push({ n: m, c, w, d, s0: o.s, r0: o.rm, s, rm }); o.ch = true; [o.s, o.e, o.rm] = [s, e, rm]; put([p], t); return true;
    }
    [...hit.values()].forEach(x => {
      const P = [...x].sort((a, b) => a.w - b.w), t = place(P); if (t) { put(P, t); return; }
      P.forEach(p => { const u = place([p]); if (u) put([p], u); else if (!(q.swap && trade(p))) { out.lost.push({ c: p.c, w: p.w, d: p.d, s0: p.s, r0: p.rm }); p.ch = true; p.st = p.st.filter(y => y !== n); p.gone = !p.st.length; } });
    });
    // 주별로 푼 것을 다시 수업으로 묶기
    const sig = o => JSON.stringify([o.c, o.d, o.s, o.e, o.l.sub, o.l.lv || '', o.l.tc || '', o.rm, o.l.m || '', o.st.slice().sort()]);
    const touched = new Set(occ.filter(o => o.ch).map(o => o.l)), sigs = new Set(occ.filter(o => touched.has(o.l) && !o.gone).map(sig));
    occ.forEach(o => { if (!touched.has(o.l) && !o.gone && sigs.has(sig(o)) && !isPia(o.l)) touched.add(o.l); });
    const G = new Map(); occ.filter(o => touched.has(o.l) && !o.gone).forEach(o => { const k = sig(o); if (!G.has(k)) G.set(k, []); G.get(k).push(o); });
    const used = new Set();
    const same = (o, l, ws) => wksOf(l).join() === ws.join() && +l.s === o.s && +l.e === o.e && (l.rm || '') === o.rm && JSON.stringify(l.st.slice().sort()) === JSON.stringify(o.st.slice().sort());
    const list = [...G.values()].map(O => ({ O, ws: [...new Set(O.map(o => o.w))].sort() }));
    list.forEach(x => { const k = x.O.find(o => same(o, o.l, x.ws) && !used.has(o.l.id)); if (k) { used.add(k.l.id); x.keep = true; } });
    list.filter(x => !x.keep).forEach(x => {
      const o = x.O[0], src = (x.O.find(y => !used.has(y.l.id)) || {}).l, r = { ...(src || o.l), id: src ? src.id : uid(), s: o.s, e: o.e, rm: o.rm, st: o.st.slice() };
      used.add(r.id); delete r.by; delete r.at; delete r.w; delete r.x;
      const miss = Array.from({ length: CAMPS[o.c].weeks }, (_, i) => i + 1).filter(k => !x.ws.includes(k)); if (miss.length) r.x = miss;
      if (r.g) r.g = `${String(r.g).split('~')[0].slice(0, 28)}~${isPia(r) ? r.s + r.rm : r.st.length}${x.ws.join('')}`;
      out.up.push(r);
    });
    touched.forEach(l => { if (!used.has(l.id)) out.del.push(l.id); });
    // 학생 정보: 이름 옆 반 이름과 바꾼 기록 (기록은 관리자에게만 보여요)
    const c2 = JSON.parse(JSON.stringify(cfg)); let s = (c2.students || []).find(x => x.n === n); if (!s) { s = { n, t: '', lv: '', m: '' }; (c2.students = c2.students || []).push(s); }
    if (q.ear) s.lv = MAIN.find(v => q.ear.includes(v)) || '';
    const t0 = q.was || '', parts = [];
    if (q.ear) parts.push(`${t0 || '청음 없음'} → ${q.ear.join('+') || '청음 없음'}`);
    Object.keys(q.eve || {}).forEach(k => parts.push(`${k} ${q.eve[k] ? '넣기' : '빼기'}`));
    const d = new Date(); out.text = `${parts.join(', ')} · ${wkTxt(q.weeks)}`;
    s.h = [...(s.h || []), { a: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`, b: by || '', t: out.text }].slice(-5);
    out.cfg = c2; out.any = !!(out.up.length || out.del.length);
    return out;
  }

  // ---------- 화면 ----------
  const CSS = `#gp{border:0;padding:0;border-radius:20px;width:min(94vw,560px);max-height:88vh;color:#16324a;background:#fff;box-shadow:0 20px 60px rgb(10 40 70/.35);font-size:15px;line-height:1.5;word-break:keep-all;overflow:hidden}
#gp[open]{display:flex;flex-direction:column}#gp::backdrop{background:rgb(15 40 60/.45)}#gp *{box-sizing:border-box;min-width:0}
#gp button{font:inherit;color:inherit;cursor:pointer;min-height:44px;border:1px solid #c9dae7;background:#fff;border-radius:12px;padding:0 14px;font-weight:700;touch-action:manipulation}
#gp button:focus-visible{outline:2px solid #1e5b8c;outline-offset:2px}#gp button:disabled{opacity:.45;cursor:default}
#gp .gh{display:flex;align-items:center;gap:8px;padding:16px 18px 10px}#gp .gh h2{margin:0;flex:1;font-size:21px;font-weight:800;letter-spacing:-.02em}#gp .gh button{border:0;padding:0 6px;color:#5c7386;font-size:14.5px}
#gp .gb{overflow:auto;padding:0 18px 18px;flex:1;-webkit-overflow-scrolling:touch}#gp .gf{border-top:1px solid #d5e2ec;padding:12px 18px calc(12px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:8px}#gp .gs{flex:1 0 100%;font-weight:600;color:#16324a}#gp .gs b{color:#c8102e}#gp .gs small{font-weight:500;color:#5c7386}
#gp .gp-p,#gp .gf .gp-p{background:#1e5b8c;border-color:#1e5b8c;color:#fff;flex:1;min-height:50px;font-size:16px}
#gp p{margin:0;color:#5c7386}#gp h3{margin:18px 0 8px;font-size:15px;font-weight:800;color:#1e5b8c}#gp h3 small{font-weight:500;color:#5c7386;margin-left:6px;font-size:13px}
#gp .cls{border:1px solid #d5e2ec;border-radius:14px;padding:10px 12px;margin-top:10px}#gp .cls>b{font-size:16px}#gp .cls>b small{font-weight:500;color:#5c7386;margin-left:6px;font-size:13px}
#gp .ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#gp .ch button{padding:0 12px;border-radius:10px}#gp .cls .ch button{background:#edf5fb;border-color:transparent}
#gp .ch button[aria-pressed=true]{background:#1e5b8c;border-color:#1e5b8c;color:#fff}#gp .ch button small{display:block;font-weight:500;font-size:12px;opacity:.8;line-height:1.2}#gp .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#gp .two button{min-height:54px;padding:6px 12px;text-align:left}
#gp .pv{background:#edf5fb;border-radius:14px;padding:12px 14px;margin-top:16px}#gp .pv b{display:block}#gp .pv ul{margin:4px 0 0;padding-left:18px}#gp .pv li{margin:2px 0}#gp .pv li.r{color:#c8102e;font-weight:600}
#gp .un{display:flex;align-items:center;gap:10px;background:#e3f1fc;border-radius:12px;padding:8px 8px 8px 14px;margin:4px 0 0}#gp .un span{flex:1;font-weight:600}
#gp .lg{margin:6px 0 0;padding:0;list-style:none;font-size:13.5px}#gp .lg li{padding:6px 0;border-top:1px solid #e3ecf3}#gp .lg small{color:#5c7386}
@media (max-width:560px){#gp{width:100%;max-width:none;margin:auto 0 0;border-radius:22px 22px 0 0;max-height:92dvh}}`;
  let D = null, X = null, Q = null, LAST = null;
  const names = l => new Set(l.flatMap(x => x.st || []));
  function build() {
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    D = document.createElement('dialog'); D.id = 'gp'; D.setAttribute('aria-label', '반 바꾸기'); document.body.appendChild(D);
    D.addEventListener('click', e => { if (e.target === D) { D.close(); return; } const b = e.target.closest('button'); if (b) click(b); });
  }
  function options(L) { // 고를 수 있는 청음 반: 있는 반 + 함께 듣는 반
    const have = LV.filter(v => L.some(l => isEar(l) && l.lv === v)), set = new Set(have);
    names(L).forEach(n => { [1, 2].forEach(c => { const e = nowEar(L, n, [c]); if (e.length > 1) set.add(e.join('+')); }); });
    return [...set].sort((a, b) => LV.indexOf(a.split('+')[0]) - LV.indexOf(b.split('+')[0]) || a.length - b.length);
  }
  const eves = L => [...new Set(L.filter(isEve).map(l => l.sub))];
  const eveOn = (L, n, sub, weeks) => L.some(l => isEve(l) && l.sub === sub && l.st.includes(n) && wksOf(l).some(w => weeks.some(x => x[0] === +l.c && x[1] === w)));
  function drawList() {
    const L = X.lessons(), all = [...new Set([...(X.cfg().students || []).map(s => s.n), ...names(L)])], by = {};
    all.forEach(n => { const e = nowEar(L, n); (e.length ? e : ['']).forEach(v => { (by[v] = by[v] || []).push(n); }); });
    const chip = n => `<button type="button" data-n="${esc(n)}">${esc(n)}</button>`;
    const log = (X.cfg().students || []).flatMap(s => (s.h || []).map(h => ({ ...h, n: s.n }))).sort((a, b) => b.a.localeCompare(a.a)).slice(0, 6);
    D.innerHTML = `<div class="gh"><h2>반 바꾸기</h2><button type="button" data-a="x">닫기</button></div><div class="gb">
<p>바꿀 학생의 이름을 눌러 주세요.</p>${LAST ? `<div class="un"><span>${esc(LAST.name)} · ${esc(LAST.text)}</span><button type="button" data-a="undo">되돌리기</button></div>` : ''}
${LV.filter(v => by[v] || L.some(l => isEar(l) && l.lv === v)).map(v => `<div class="cls"><b>${esc(v)} <small>${earInfo(L, v)} · ${(by[v] || []).length}명</small></b><div class="ch">${(by[v] || []).map(chip).join('') || '<p>학생이 없어요</p>'}</div></div>`).join('')}
${by[''] ? `<div class="cls"><b>청음 없음 <small>${by[''].length}명</small></b><div class="ch">${by[''].map(chip).join('')}</div></div>` : ''}
${log.length ? `<h3>최근에 바꾼 내용</h3><ul class="lg">${log.map(h => `<li><b>${esc(h.n)}</b> ${esc(h.t)}<br><small>${esc(h.a.slice(5).replace('-', '/'))}${h.b ? ' · ' + esc(h.b) : ''}</small></li>`).join('')}</ul>` : ''}</div>`;
  }
  function start(n) {
    const L = X.lessons(), mine = c => L.some(l => +l.c === c && l.st.includes(n) && l.e <= DAYEND);
    let W = WEEKS.filter(([c, w]) => !past(c, w) && mine(c)); if (!W.length) W = WEEKS.filter(([c, w]) => !past(c, w)); if (!W.length) W = WEEKS.slice(-1);
    Q = { name: n, weeks: W, ear: null, eve: {}, swap: false }; Q.now = nowEar(L, n, [...new Set(W.map(x => x[0]))]); drawOne();
  }
  const lines = P => { // 달라지는 내용을 한 줄씩
    const out = [], grp = (A, k) => { const m = new Map(); A.forEach(o => { const s = k(o); if (!m.has(s)) m.set(s, []); m.get(s).push(o); }); return [...m.values()]; };
    const when = O => { const w = [...new Map(O.map(o => [o.c + '-' + o.w, [o.c, o.w]])).values()]; return wkTxt(w); };
    const cls = o => isEar(o.l) ? '청음 ' + o.l.lv : o.l.sub;
    grp(P.rem, cls).forEach(O => out.push([`${cls(O[0])}에서 빠져요`, when(O)]));
    grp(P.add, cls).forEach(O => out.push([`${cls(O[0])}에 들어가요`, when(O)]));
    // 옮기는 피아노: 요일 → 어디에서 어디로
    const mv = grp(P.moves, o => [o.c, o.s0, o.r0, o.s, o.rm].join('|')).flatMap(O => grp(O, o => O.filter(y => y.d === o.d).map(y => y.w).sort().join()));
    mv.forEach(O => out.push([`피아노 ${dayTxt(O.map(o => o.d))} ${fmt(O[0].s0)} ${O[0].r0} → ${fmt(O[0].s)} ${O[0].rm}`, when(O)]));
    grp(grp(P.swaps, o => [o.n, o.c, o.s0, o.r0, o.s, o.rm].join('|')).flatMap(O => grp(O, o => O.filter(y => y.d === o.d).map(y => y.w).sort().join())), O => O[0].n).forEach(A => A.forEach(O => out.push([`${O[0].n} 학생 피아노 ${dayTxt(O.map(o => o.d))} ${fmt(O[0].s0)} ${O[0].r0} → ${fmt(O[0].s)} ${O[0].rm}`, when(O)])));
    grp(P.lost, o => o.s0).forEach(O => out.push([`피아노 ${fmt(O[0].s0)} 한 타임이 빠져요. 그날은 빈 방이 없어요: ${[...new Set(O.map(o => o.c * 100 + o.w * 10 + o.d))].sort((a, b) => a - b).map(k => [dateOf(Math.floor(k / 100), Math.floor(k / 10) % 10, k % 10), k % 10]).map(([x, d]) => `${md(x)}(${DN[d]})`).join(', ')}`, '', 1]));
    grp(P.warn, x => [x[0].l.sub, x[0].l.lv, x[1].l.lv].join('|')).forEach(O => out.push([`${[O[0][0].l.sub, O[0][0].l.lv].filter(Boolean).join(' ')}와 시간이 겹쳐요: ${[...new Set(O.map(([p]) => md(dateOf(p.c, p.w, p.d)) + '(' + DN[p.d] + ')'))].join(', ')}`, '', 1]));
    const rest = [...new Set(P.rest.filter(o => o.d < 5).map(o => o.c * 100 + o.w * 10 + o.d))].sort().map(k => dateOf(Math.floor(k / 100), Math.floor(k / 10) % 10, k % 10));
    if (rest.length) out.push([`쉬는 날에는 넣지 않아요: ${rest.length > 8 ? rest.length + '일' : rest.map(md).join(', ')}`, '']);
    P.none.forEach(t => out.push([t, '', 1]));
    return out;
  };
  const sumTxt = P => { if (!P || !P.any) return ''; const a = []; if (P.moves.length) a.push(`피아노 ${P.moves.length}번 옮김`); if (P.swaps.length) a.push(`다른 학생 피아노 ${P.swaps.length}번 바뀜`); if (P.lost.length) a.push(`<b>피아노 ${P.lost.length}번 빠짐</b>`); if (P.warn.length) a.push('<b>겹치는 수업 있음</b>'); return a.length ? `<p class="gs">${a.join(' · ')} <small>위에서 확인해 주세요</small></p>` : ''; };
  function drawOne() {
    const L = X.lessons(), n = Q.name, cur = Q.now.join('+'), pick = Q.ear ? Q.ear.join('+') : cur, y = D.querySelector('.gb') ? D.querySelector('.gb').scrollTop : 0;
    const eveCh = Object.keys(Q.eve).length, P = (Q.ear || eveCh) && Q.weeks.length ? plan(L, X.cfg(), { ...Q, was: cur, eve: eveCh ? Q.eve : null }, X.me()) : null; Q.plan = P;
    const has = (c, w) => Q.weeks.some(x => x[0] === c && x[1] === w), ro_ = P ? lines(P) : [];
    D.innerHTML = `<div class="gh"><button type="button" data-a="back" aria-label="학생 목록으로">‹ 목록</button><h2>${esc(n)}</h2><button type="button" data-a="x">닫기</button></div><div class="gb">
<p>지금 ${cur ? '청음 ' + esc(cur) : '듣는 청음 반이 없어요'}</p>
<h3>청음 반</h3><div class="ch two">${options(L).concat(['']).map(v => `<button type="button" data-ear="${esc(v)}" aria-pressed="${pick === v}">${v ? esc(v.replace('+', ' + ')) : '청음 없음'}<small>${v ? v.split('+').map(z => earInfo(L, z)).join(', ') : '모든 청음에서 빼기'}</small></button>`).join('')}</div>
${eves(L).length ? `<h3>저녁 · 토요일 수업</h3><div class="ch">${eves(L).map(s => { const o = s in Q.eve ? Q.eve[s] : eveOn(L, n, s, Q.weeks); return `<button type="button" data-eve="${esc(s)}" aria-pressed="${o}">${esc(s)}</button>`; }).join('')}</div>` : ''}
<h3>언제 바꿀까요? <small>눌러서 넣고 빼요</small></h3><div class="ch">${WEEKS.map(([c, w]) => `<button type="button" data-w="${c}-${w}" aria-pressed="${has(c, w)}">${c}월 ${w}주<small>${md(dateOf(c, w, 0))}–${md(dateOf(c, w, 4))}</small></button>`).join('')}</div>
${P ? `<div class="pv"><b>${P.any ? '이렇게 바뀌어요' : '달라지는 것이 없어요'}</b>${ro_.length ? `<ul>${ro_.map(([t, w, r]) => `<li${r ? ' class="r"' : ''}>${esc(t)}${w ? ` <small>(${esc(w)})</small>` : ''}</li>`).join('')}</ul>` : ''}${P.lost.length || Q.swap ? `<div class="ch"><button type="button" data-a="swap" aria-pressed="${Q.swap}">다른 학생과 시간을 바꿔서 피아노 채우기</button></div>` : ''}</div>` : ''}
${X.show ? '<div class="ch" style="margin-top:16px"><button type="button" data-a="show">이 학생 시간표에서 하나씩 고치기</button></div>' : ''}</div>
<div class="gf">${sumTxt(P)}<button type="button" class="gp-p" data-a="go"${P && P.any ? '' : ' disabled'}>${P && P.any ? '이대로 바꾸기' : '바꿀 반을 골라 주세요'}</button></div>`;
    D.querySelector('.gb').scrollTop = y;
  }
  function click(b) {
    const a = b.dataset.a, L = X.lessons();
    if (a === 'x') D.close();
    else if (a === 'back') { Q = null; drawList(); }
    else if (b.dataset.n) { start(b.dataset.n); D.querySelector('.gb').scrollTop = 0; }
    else if (b.dataset.ear != null) { Q.ear = b.dataset.ear === Q.now.join('+') ? null : b.dataset.ear.split('+').filter(Boolean); drawOne(); }
    else if (b.dataset.eve) { const s = b.dataset.eve, o = eveOn(L, Q.name, s, Q.weeks), v = !(s in Q.eve ? Q.eve[s] : o); if (v === o) delete Q.eve[s]; else Q.eve[s] = v; drawOne(); }
    else if (b.dataset.w) { const [c, w] = b.dataset.w.split('-').map(Number), i = Q.weeks.findIndex(x => x[0] === c && x[1] === w); if (i >= 0) Q.weeks.splice(i, 1); else Q.weeks.push([c, w]); Q.weeks.sort((p, q) => p[0] - q[0] || p[1] - q[1]); drawOne(); }
    else if (a === 'swap') { Q.swap = !Q.swap; drawOne(); }
    else if (a === 'show') { D.close(); X.show(Q.name); }
    else if (a === 'undo' && LAST) { const z = LAST; LAST = null; const c = JSON.parse(JSON.stringify(X.cfg())), i = c.students.findIndex(s => s.n === z.name); if (i >= 0) { if (z.stu) c.students[i] = z.stu; else c.students.splice(i, 1); } X.commit(z.inv, c, `${z.name} 학생을 원래대로 되돌렸어요`); drawList(); }
    else if (a === 'go' && Q && Q.plan && Q.plan.any) {
      // 보는 사이에 다른 사람이 고쳤을 수 있어서, 누르는 순간의 시간표로 다시 계산해요
      const cur = Q.now.join('+'), P = plan(L, X.cfg(), { ...Q, was: cur, eve: Object.keys(Q.eve).length ? Q.eve : null }, X.me());
      if (JSON.stringify(lines(P)) !== JSON.stringify(lines(Q.plan))) { drawOne(); X.toast('그 사이 시간표가 바뀌어서 다시 계산했어요. 확인하고 눌러 주세요.'); return; }
      const find = id => L.find(l => l.id === id), cp = x => JSON.parse(JSON.stringify(x)), stu = (X.cfg().students || []).find(s => s.n === Q.name);
      LAST = { name: Q.name, text: P.text, stu: stu ? cp(stu) : null, inv: { up: [...P.up.map(l => find(l.id)), ...P.del.map(find)].filter(Boolean).map(cp), del: P.up.filter(l => !find(l.id)).map(l => l.id) } };
      X.commit({ up: P.up, del: P.del }, P.cfg, `${Q.name} 학생의 반을 바꿨어요`); Q = null; drawList(); D.querySelector('.gb').scrollTop = 0;
    }
  }
  /* ctx: lessons() cfg() me() commit(ch, cfg, msg) toast(t) show(name)? */
  function open(ctx, name) { if (!D) build(); X = ctx; Q = null; if (name) start(name); else drawList(); if (!D.open) D.showModal(); }
  return { open, plan, lines, nowEar, isOpen: () => !!(D && D.open), close: () => { if (D && D.open) D.close(); LAST = null; } };
})();
