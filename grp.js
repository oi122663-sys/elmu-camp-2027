/* 엘뮤 2027 겨울 캠프 · 수업 넣기·바꾸기 (청음 반 · 피아노 · 특강 · 저녁, 관리자만)
   사이트(board.html)와 앱(app/admin.html)이 같이 써요. 학생을 고르고 반을 바꾸면
   청음·저녁 수업 명단을 옮기고, 겹치는 피아노는 빈 시간으로 옮겨요. 피아노 연습도 하루 몇 타임인지 늘리고 줄여요. 저장 전에 달라지는 내용을 먼저 보여 줘요. */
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

  // 인원 관리(part.js)에서 쉬는 날로 정한 날짜. 이 날에는 그 학생을 넣지 않아요 (k = 'on': 수업은 없지만 오는 날짜)
  const offDays = (cfg, n, k = 'd') => new Set((((cfg && cfg.students || []).find(s => s.n === n) || {}).off || {})[k] || []);
  const inC = (lessons, c) => lessons.filter(l => +l.c === c);
  // 그 학생이 그 주에 듣는 청음 반
  const earOf = (lessons, n, c, w) => LV.filter(v => lessons.some(l => +l.c === c && isEar(l) && l.lv === v && l.st.includes(n) && wksOf(l).includes(w)));
  // 지금 반: 아직 안 지난 주 가운데 청음이 있는 첫 주
  function nowEar(lessons, n, camps = [1, 2]) {
    const W = WEEKS.filter(([c]) => camps.includes(c)), A = W.filter(([c, w]) => !past(c, w)).concat(W.filter(([c, w]) => past(c, w)).reverse());
    for (const [c, w] of A) { const e = earOf(lessons, n, c, w); if (e.length) return e; }
    return [];
  }
  // 그 주에 평일 낮 수업이 하나라도 있는지 (없으면 안 다니는 주)
  const goes = (lessons, n, c, w) => lessons.some(l => +l.c === c && +l.d < 5 && l.e <= DAYEND && l.st.includes(n) && wksOf(l).includes(w));
  // 고른 주의 지금 반: v = 반 이름 목록 (주마다 다르면 null), txt = 보여 줄 말, todo(반) = 그 반으로 바꾸면 달라지는 주
  function earNow(lessons, n, weeks) {
    const A = weeks.map(([c, w]) => { // can = 다니는 요일에 열리는 반. 그 주에 안 열리는 반은 빠진 것으로 보지 않아요
      const W = lessons.filter(l => +l.c === c && wksOf(l).includes(w)), days = new Set(W.filter(l => l.e <= DAYEND && l.st.includes(n)).map(l => +l.d));
      return { k: [c, w], e: earOf(lessons, n, c, w), off: !goes(lessons, n, c, w), can: LV.filter(v => W.some(l => isEar(l) && l.lv === v && days.has(+l.d))) };
    });
    const fit = (a, v) => LV.filter(x => v.includes(x) && (a.off || a.can.includes(x))).join('+') === a.e.join('+');
    const v = A.map(a => a.e).sort((a, b) => b.length - a.length).find(e => A.every(a => fit(a, e))) || null, G = new Map();
    if (!v) A.filter(a => a.off || a.can.length).forEach(a => { const k = a.e.join('+'); if (!G.has(k)) G.set(k, []); G.get(k).push(a.k); });
    return { v, txt: v ? v.join('+') : [...G].map(([k, W]) => `${k || '없음'} (${wkTxt(W)})`).join(' · '), todo: u => A.filter(a => !fit(a, u)).map(a => a.k) };
  }
  function earInfo(lessons, v, c) { // 반마다 요일과 시간 (가장 많은 시간 기준)
    const L = lessons.filter(l => isEar(l) && l.lv === v && (!c || +l.c === c)); if (!L.length) return '';
    const cnt = {}; L.forEach(l => { const k = l.s + '-' + l.e; cnt[k] = (cnt[k] || 0) + wksOf(l).length; });
    const [s, e] = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0].split('-').map(Number);
    return `${dayTxt(L.map(l => +l.d))} ${fmt(s)}–${fmt(e)}`;
  }

  // 주별로 푼 것을 다시 수업으로 묶기 (바뀐 것만). merge: 안 건드린 수업과 합쳐도 되는지
  function regroup(occ, fresh, merge) {
    const out = { up: [], del: [] }, sig = o => JSON.stringify([o.c, o.d, o.s, o.e, o.l.sub, o.l.lv || '', o.l.tc || '', o.rm, o.l.m || '', o.st.slice().sort()]);
    const touched = new Set(occ.filter(o => o.ch).map(o => o.l)), sigs = new Set(occ.filter(o => touched.has(o.l) && !o.gone).map(sig));
    occ.forEach(o => { if (!touched.has(o.l) && !o.gone && sigs.has(sig(o)) && merge(o)) touched.add(o.l); });
    const G = new Map(); occ.filter(o => touched.has(o.l) && !o.gone).forEach(o => { const k = sig(o); if (!G.has(k)) G.set(k, []); G.get(k).push(o); });
    const used = new Set();
    const same = (o, l, ws) => !fresh.has(l) && +l.c === o.c && +l.d === o.d && wksOf(l).join() === ws.join() && +l.s === o.s && +l.e === o.e && (l.rm || '') === o.rm && JSON.stringify(l.st.slice().sort()) === JSON.stringify(o.st.slice().sort());
    const list = [...G.values()].map(O => ({ O, ws: [...new Set(O.map(o => o.w))].sort() }));
    list.forEach(x => { const k = x.O.find(o => same(o, o.l, x.ws) && !used.has(o.l.id)); if (k) { used.add(k.l.id); x.keep = true; } });
    list.filter(x => !x.keep).forEach(x => {
      const o = x.O[0], src = (x.O.find(y => !used.has(y.l.id)) || {}).l, r = { ...(src || o.l), id: src ? src.id : uid(), c: o.c, d: o.d, s: o.s, e: o.e, rm: o.rm, st: o.st.slice() };
      used.add(r.id); delete r.by; delete r.at; delete r.w; delete r.x;
      const miss = Array.from({ length: CAMPS[o.c].weeks }, (_, i) => i + 1).filter(k => !x.ws.includes(k)); if (miss.length) r.x = miss;
      if (r.g) r.g = `${String(r.g).split('~')[0].slice(0, 28)}~${isPia(r) ? r.s + r.rm : r.st.length}${x.ws.join('')}`;
      out.up.push(r);
    });
    touched.forEach(l => { if (!used.has(l.id) && !fresh.has(l)) out.del.push(l.id); });
    return out;
  }

  /* 바꾸기 계획. q = { name, weeks:[[c,w]…], ear: 반 이름 목록 | null(그대로), eve: { 과목: true|false }, pia: 하루 피아노 타임 수 | null, pt: 넣거나 뺄 시간(분) | null,
     earW, piaW: 고른 주 가운데 청음·피아노를 바꿀 주만 (없으면 고른 주 모두),
     lec: { 특강(lecKey): true|false }, wd: { 요일: true|false } 낮 수업이 없는 날을 요일마다 채울지, pnew: 피아노는 새로 채우는 날에만 } */
  function plan(lessons, cfg, q, by) {
    const n = q.name, occ = [], out = { up: [], del: [], add: [], rem: [], moves: [], swaps: [], padd: [], pdel: [], short: [], slots: [], lost: [], warn: [], rest: [], none: [] };
    const camps = [...new Set(q.weeks.map(x => x[0]))], inW = W => (c, w) => W.some(x => x[0] === c && x[1] === w), has = inW(q.weeks), hasE = inW(q.earW || q.weeks), hasP = inW(q.piaW || q.weeks);
    lessons.filter(l => camps.includes(+l.c)).forEach(l => wksOf(l).forEach(w => occ.push({ l, c: +l.c, w, d: +l.d, s: +l.s, e: +l.e, rm: l.rm || '', st: l.st || [], ch: false })));
    const idx = new Map(); occ.forEach(o => { const k = o.c + '-' + o.w + '-' + o.d; if (!idx.has(k)) idx.set(k, []); idx.get(k).push(o); });
    const at = (c, w, d) => idx.get(c + '-' + w + '-' + d) || []; // 그날 수업만
    // 쉬는 날: 인원 관리에서 쉬는 날로 정한 날, 또는 낮 수업이 하나도 없는 날 (그 주에 다니는 학생만. 한 주를 통째로 안 다니면 새로 넣을 수 있어요)
    const dayKey = o => o.c + '-' + o.w + '-' + o.d, on = new Set(occ.filter(o => o.d < 5 && o.e <= DAYEND && o.st.includes(n)).map(dayKey)), act = new Set([...on].map(k => k.slice(0, 3)));
    const offs = offDays(cfg, n), ons = offDays(cfg, n, 'on'), dayOf = o => isoOf(dateOf(o.c, o.w, o.d));
    WEEKS.forEach(([c, w]) => { if ([0, 1, 2, 3, 4].some(d => offs.has(dayOf({ c, w, d })))) act.add(c + '-' + w); }); // 인원 관리에서 끈 주는 원래 쉬던 요일에도 넣지 않아요
    // 요일을 직접 고르면(q.wd) 그대로 따르고, 인원 관리에서 끈 날에는 늘 넣지 않아요
    const isRest = o => offs.has(dayOf(o)) || (o.d < 5 && !on.has(dayKey(o)) && !ons.has(dayOf(o)) && (q.wd && o.d in q.wd ? !q.wd[o.d] : act.has(o.c + '-' + o.w)));
    const added = [], freed = [];
    occ.forEach(o => {
      if (!has(o.c, o.w)) return;
      let want = null;
      if (isEar(o.l) && q.ear && hasE(o.c, o.w)) want = q.ear.includes(o.l.lv); else if (isEve(o.l) && q.eve && o.l.sub in q.eve) want = q.eve[o.l.sub]; else if (q.lec && lecKey(o) in q.lec) want = q.lec[lecKey(o)];
      if (want === null) return;
      const h = o.st.includes(n);
      if (want && !h) { if (offs.has(dayOf(o)) || (!isLec(o.l) && isRest(o))) { out.rest.push(o); return; } o.st = [...o.st, n]; o.ch = true; added.push(o); out.add.push(o); }
      else if (!want && h) { o.st = o.st.filter(x => x !== n); o.ch = true; freed.push(o); out.rem.push(o); }
    });
    // 반이 그 달에 아예 없으면 알려 줘요
    if (q.ear) q.ear.forEach(v => camps.forEach(c => { if (!occ.some(o => o.c === c && isEar(o.l) && o.l.lv === v)) out.none.push(`${c}월에는 청음 ${v} 수업이 없어요`); }));
    // 새 반과 겹치는 수업
    const hit = new Map();
    added.forEach(a => at(a.c, a.w, a.d).forEach(p => {
      if (p === a || !p.st.includes(n) || !over(p, a)) return;
      if (!isPia(p.l)) { out.warn.push([p, a]); return; }
      const k = [p.c, p.d, p.l.id].join('|'); if (!hit.has(k)) hit.set(k, new Set()); hit.get(k).add(p);
    }));
    const slots = c => { const m = new Map(); occ.forEach(o => { if (o.c === c && isPia(o.l) && !hitAll.has(o)) m.set(o.s + '-' + o.e, [o.s, o.e]); }); return [...m.values()].sort((a, b) => a[0] - b[0]); };
    const hitAll = new Set([...hit.values()].flatMap(x => [...x])), base = {}; camps.forEach(c => { base[c] = slots(c); });
    hitAll.forEach(p => { p.gone = true; });
    const busyMe = (c, w, d, s, e) => at(c, w, d).some(o => !o.gone && o.st.includes(n) && o.s < e && s < o.e);
    const busyRm = (c, w, d, s, e, rm) => at(c, w, d).some(o => !o.gone && o.rm === rm && o.s < e && s < o.e);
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
      const cand = at(c, w, d).filter(o => !o.gone && o !== p && isPia(o.l) && o.rm && o.st.length === 1 && o.st[0] !== n && fr.some(x => x[0] === o.s && x[1] === o.e) && !at(c, w, d).some(z => z !== o && !z.gone && z.st.includes(o.st[0]) && z.s < e && s < z.e));
      cand.sort((a, b) => (withM[b.st[0]] || 0) - (withM[a.st[0]] || 0) || Math.abs(a.s - s) - Math.abs(b.s - s) || a.st[0].localeCompare(b.st[0], 'ko'));
      const o = cand[0]; if (!o) return false; const m = o.st[0], t = [o.s, o.e, o.rm]; withM[m] = (withM[m] || 0) + 1;
      out.swaps.push({ n: m, c, w, d, s0: o.s, r0: o.rm, s, rm }); o.ch = true; [o.s, o.e, o.rm] = [s, e, rm]; put([p], t); return true;
    }
    [...hit.values()].forEach(x => {
      const P = [...x].sort((a, b) => a.w - b.w), t = place(P); if (t) { put(P, t); return; }
      P.forEach(p => { const u = place([p]); if (u) put([p], u); else if (!(q.swap && trade(p))) { out.lost.push({ c: p.c, w: p.w, d: p.d, s0: p.s, r0: p.rm }); p.ch = true; p.st = p.st.filter(y => y !== n); p.gone = !p.st.length; } });
    });
    // 피아노 늘리기·줄이기: 고른 주의 날마다 하루 타임 수를 맞춰요
    const fresh = new Set();
    if (q.pia != null) {
      out.lost = [];
      const T = {}, days = [...new Set(occ.filter(o => isPia(o.l) && hasP(o.c, o.w)).map(dayKey))].map(k => k.split('-').map(Number)).map(([c, w, d]) => ({ c, w, d }));
      const restD = days.filter(isRest), go = days.filter(x => !isRest(x) && !(q.pnew && on.has(dayKey(x))));
      const own = x => at(x.c, x.w, x.d).filter(o => !o.gone && isPia(o.l) && o.st.includes(n));
      // 줄이기: 고른 시간부터, 없으면 늦은 시간부터
      go.forEach(x => { const P = own(x).sort((a, b) => (b.s === q.pt) - (a.s === q.pt) || b.s - a.s); P.slice(0, Math.max(0, P.length - q.pia)).forEach(o => { out.pdel.push({ c: x.c, w: x.w, d: x.d, s: o.s, rm: o.rm }); o.st = o.st.filter(y => y !== n); o.ch = true; o.gone = !o.st.length; }); });
      // 늘리기
      const roomsOf = c => { if (T[c]) return T[c]; const k = {}; occ.forEach(o => { if (o.c === c && isPia(o.l) && o.rm) k[o.rm] = (k[o.rm] || 0) + 1; }); return (T[c] = k); };
      const today = X => new Set(X.flatMap(x => at(x.c, x.w, x.d)).filter(o => isPia(o.l) && o.rm).map(o => o.rm));
      const freeRooms = (X, s, e) => { const k = roomsOf(X[0].c), t = today(X), mineToday = new Set(own(X[0]).map(o => o.rm)); return Object.keys(k).filter(r => X.every(x => !busyRm(x.c, x.w, x.d, s, e, r))).sort((a, b) => mineToday.has(b) - mineToday.has(a) || (mine[b] || 0) - (mine[a] || 0) || t.has(b) - t.has(a) || k[b] - k[a] || a.localeCompare(b, 'ko', { numeric: true })); };
      const can = (x, s, e) => !busyMe(x.c, x.w, x.d, s, e);
      let need = go.map(x => ({ ...x, k: q.pia - own(x).length })).filter(x => x.k > 0);
      if (need.length) camps.forEach(c => base[c].forEach(([s, e]) => { let z = out.slots.find(y => y.s === s); if (!z) out.slots.push(z = { s, f: 0 }); z.f += need.filter(x => x.c === c && can(x, s, e) && freeRooms([x], s, e).length).length; }));
      if (need.length) out.rest.push(...restD);
      out.slots.sort((a, b) => a.s - b.s); out.needDays = need.length;
      const picked = {}, sample = {}, stamp = 'pa' + Date.now().toString(36);
      const order = X => { const B = base[X[0].c], me = own(X[0]).map(o => B.findIndex(b => b[0] === o.s)); return B.map((b, i) => { const z = out.slots.find(y => y.s === b[0]) || { f: 0 }; return [b, (b[0] === q.pt ? -1000 : 0) + (me.length ? Math.min(...me.map(j => Math.abs(j - i))) : i) + (need.length - z.f) / Math.max(1, need.length) * 12 - (picked[b[0]] ? 6 : 0)]; }).sort((a, b) => a[1] - b[1]).map(x => x[0]); };
      const give = (X, s, e, rm) => { const c = X[0].c; if (!sample[c]) sample[c] = (occ.find(o => o.c === c && isPia(o.l) && o.l.st.includes(n)) || occ.find(o => o.c === c && isPia(o.l))).l; const l = { ...sample[c], id: uid(), d: X[0].d, m: '', st: [n], g: stamp }; fresh.add(l); X.forEach(x => { const o = { l, c, w: x.w, d: x.d, s, e, rm, st: [n], ch: true }; occ.push(o); at(c, x.w, x.d).push(o); out.padd.push({ c, w: x.w, d: x.d, s, rm }); }); picked[s] = 1; mine[rm] = (mine[rm] || 0) + 1; };
      // 빈 방이 없을 때: 다른 학생의 피아노를 그 학생이 되는 빈 자리로 옮기고 그 자리에 넣어요
      const shift = x => { const B = order([x]).filter(([s, e]) => can(x, s, e)); for (const [s, e] of B) { const M = at(x.c, x.w, x.d).filter(o => !o.gone && isPia(o.l) && o.s === s && o.e === e && o.st.length === 1 && o.st[0] !== n).sort((a, b) => (withM[b.st[0]] || 0) - (withM[a.st[0]] || 0)); for (const o of M) for (const [s2, e2] of base[x.c]) { const m = o.st[0]; if (s2 === s || at(x.c, x.w, x.d).some(z => z !== o && !z.gone && z.st.includes(m) && z.s < e2 && s2 < z.e)) continue; const r2 = freeRooms([x], s2, e2)[0]; if (!r2) continue; const r = o.rm; withM[m] = (withM[m] || 0) + 1; out.swaps.push({ n: m, c: x.c, w: x.w, d: x.d, s0: s, r0: r, s: s2, rm: r2 }); o.ch = true; [o.s, o.e, o.rm] = [s2, e2, r2]; give([x], s, e, r); return true; } } return false; };
      while (need.length) {
        const next = [], by_ = new Map(); need.forEach(x => { const k = x.c + '-' + x.d; if (!by_.has(k)) by_.set(k, []); by_.get(k).push(x); });
        [...by_.values()].forEach(X => {
          const all = order(X).map(([s, e]) => X.every(x => can(x, s, e)) ? [s, e, freeRooms(X, s, e)[0]] : null).find(t => t && t[2]);
          const single = q.pt != null && X.length > 1 && all && all[0] !== q.pt; // 고른 시간이 되는 주만이라도 그 시간에 넣어요
          if (all && !single) { give(X, ...all); X.forEach(x => next.push({ ...x, k: x.k - 1 })); return; }
          X.forEach(x => { const t = order([x]).map(([s, e]) => can(x, s, e) ? [s, e, freeRooms([x], s, e)[0]] : null).find(y => y && y[2]); if (t) give([x], ...t); else if (!(q.swap && shift(x))) { for (let i = 0; i < x.k; i++) out.short.push({ c: x.c, w: x.w, d: x.d }); return; } next.push({ ...x, k: x.k - 1 }); });
        });
        need = next.filter(x => x.k > 0);
      }
    }
    const R_ = regroup(occ, fresh, o => !isPia(o.l) || o.st.includes(n)); out.up.push(...R_.up); out.del.push(...R_.del);
    // 학생 정보: 이름 옆 반 이름과 바꾼 기록 (기록은 관리자에게만 보여요)
    const c2 = JSON.parse(JSON.stringify(cfg)); let s = (c2.students || []).find(x => x.n === n); if (!s) { s = { n, t: '', lv: '', m: '' }; (c2.students = c2.students || []).push(s); }
    if (q.ear) s.lv = MAIN.find(v => q.ear.includes(v)) || '';
    const t0 = q.was || '', parts = [];
    if (q.ear) parts.push(`${t0 || '청음 없음'} → ${q.ear.join('+') || '청음 없음'}`);
    Object.keys(q.eve || {}).forEach(k => parts.push(`${k} ${q.eve[k] ? '넣기' : '빼기'}`));
    if (q.pia != null) parts.push(q.pnew ? `피아노 ${q.pia}타임` : `피아노 ${q.pwas ?? 0} → ${q.pia}타임`);
    [true, false].forEach(v => { const k = Object.keys(q.lec || {}).filter(x => q.lec[x] === v); if (k.length) parts.push(`특강 ${k.length > 2 ? k.length + '개' : k.map(x => x.split('|')[1]).join(', ')} ${v ? '넣기' : '빼기'}`); });
    const d = new Date(); out.text = `${parts.join(', ')} · ${wkTxt(q.weeks)}`;
    s.h = [...(s.h || []), { a: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`, b: by || '', t: out.text }].slice(-5);
    out.cfg = c2; out.any = !!(out.up.length || out.del.length);
    return out;
  }

  // ---------- 특강 날짜 바꾸기: 달력 · 특강 수업 · 피아노 · 시작 반 청음을 같이 옮겨요 ----------
  const isLec = l => l.sub === '특강', lecKey = o => `${o.c}-${o.w}-${o.d}|${o.l.lv || '특강'}`;
  const isoOf = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`, dayTx = k => `${md(dateOf(...k))}(${DN[k[2]]})`;
  const DAYSET = WEEKS.flatMap(([c, w]) => [0, 1, 2, 3, 4].map(d => [c, w, d])), DAY6 = WEEKS.flatMap(([c, w]) => [0, 1, 2, 3, 4, 5].map(d => [c, w, d])), posOf = iso => DAY6.find(k => isoOf(dateOf(...k)) === iso);
  const lecEv = E => E.filter(e => !/^(x|seed)-/.test(String(e.id)) && (e.k === '특강' || e.k === '행사·시험') && !WKLY.test(e.t) && posOf(e.d)).sort((a, b) => a.d.localeCompare(b.d));
  const WKLY = /화성$|대비반/, isWk = e => e.k === '특강' && WKLY.test(e.t), wkEv = E => E.filter(e => !/^(x|seed)-/.test(String(e.id)) && isWk(e) && posOf(e.d)).sort((a, b) => a.d.localeCompare(b.d)); // 저녁 화성 · 토요일 대비반
  const inClass = e => e.k === '특강' && !/마스터/.test(e.t); // 시간표에도 있는 특강
  const evName = t => String(t).replace(/\s*\(.+\)$/, '');
  function planLec(lessons, E, ev, to) { // to = [c, w, d]
    const from = posOf(ev.d), out = { evs: [{ ...ev, d: isoOf(dateOf(...to)) }], old: [ev], up: [], del: [], notes: [], bad: [] }, dA = dayTx(from), dB = dayTx(to);
    const there = lecEv(E).filter(e => e.d === isoOf(dateOf(...to))), other = inClass(ev) ? there.find(inClass) : null;
    out.notes.push(`${evName(ev.t)} ${dA} → ${dB}`);
    if (other) { out.evs.push({ ...other, d: ev.d }); out.old.push(other); out.notes.push(`${evName(other.t)} ${dB} → ${dA} (서로 바꿔요)`); }
    there.filter(e => e !== other).forEach(e => out.notes.push(`${dB}에는 ${evName(e.t)}도 있어요`));
    const occ = []; lessons.filter(l => +l.c === from[0] || +l.c === to[0]).forEach(l => wksOf(l).forEach(w => occ.push({ l, c: +l.c, w, d: +l.d, s: +l.s, e: +l.e, rm: l.rm || '', st: l.st || [], ch: false })));
    const on = k => occ.filter(o => !o.gone && o.c === k[0] && o.w === k[1] && o.d === k[2]), A0 = on(from), B0 = on(to);
    const gram = (a, b) => { let n = 0; for (let i = 0; i < a.length - 1; i++) if (b.includes(a.slice(i, i + 2))) n++; return n; };
    const pick = (O, e) => O.filter(o => isLec(o.l)).sort((x, y) => gram(y.l.lv || '', e.t) - gram(x.l.lv || '', e.t))[0], lA = inClass(ev) ? pick(A0, ev) : null, lB = other ? pick(B0, other) : null;
    if (!lA) { out.notes.push('시간표에는 없는 일정이라 달력만 바뀌어요'); return out; }
    const here = O => new Set(O.filter(o => o.e <= DAYEND).flatMap(o => o.st)), pA = here(A0), pB = here(B0), all = (l, p) => l.st.length >= p.size * .8, tA = all(lA, pA), tB = lB && all(lB, pB);
    const mv = (o, k) => { [o.c, o.w, o.d] = k; o.ch = true; }, was = (O, n) => O.filter(o => isPia(o.l) && o.st.includes(n)).length;
    const cntA = new Map([...pA].map(n => [n, was(A0, n)])), cntB = new Map([...pB].map(n => [n, was(B0, n)])), slotB = new Map([...pB].map(n => [n, B0.filter(o => isPia(o.l) && o.st.includes(n)).map(o => o.s)])), slotA = new Map([...pA].map(n => [n, A0.filter(o => isPia(o.l) && o.st.includes(n)).map(o => o.s)]));
    // 1. 특강
    const miss = lA.st.filter(n => !pB.has(n)); mv(lA, to); lA.st = tA ? [...lA.st.filter(n => pB.has(n)), ...[...pB].filter(n => !lA.st.includes(n))] : lA.st.filter(n => pB.has(n));
    if (lB) { mv(lB, from); lB.st = tB ? [...lB.st.filter(n => pA.has(n)), ...[...pA].filter(n => !lB.st.includes(n))] : lB.st.filter(n => pA.has(n)); }
    if (miss.length) out.notes.push(`${dB}에 쉬는 학생은 이 특강을 못 들어요: ${miss.join(', ')}`);
    // 2. 특강 날에만 시간이 다른 청음(시작 반)은 두 날의 시간을 서로 바꿔요
    if (!lB) A0.filter(o => isEar(o.l)).forEach(a => { const b = B0.find(o => isEar(o.l) && o.l.lv === a.l.lv); if (!b || (a.s === b.s && a.rm === b.rm)) return; [a.s, b.s] = [b.s, a.s]; [a.e, b.e] = [b.e, a.e]; [a.rm, b.rm] = [b.rm, a.rm]; a.ch = b.ch = true; out.notes.push(`청음 ${a.l.lv} 반 시간: ${dB} ${fmt(b.s)}, ${dA} ${fmt(a.s)}`); });
    // 3. 피아노: 두 날의 배치를 서로 바꿔요 (둘 다 모두 듣는 특강이면 그대로)
    if (!(lB && tA === tB)) {
      const PA = A0.filter(o => isPia(o.l)), PB = B0.filter(o => isPia(o.l)), keep = (o, p) => { o.st = o.st.filter(n => p.has(n)); if (!o.st.length) o.gone = true; };
      PA.forEach(o => { mv(o, to); keep(o, pB); }); PB.forEach(o => { mv(o, from); keep(o, pA); });
    }
    const usual = {}, use = (n, c) => usual[n + c] ?? (usual[n + c] = piaNow(lessons, n, WEEKS.filter(x => x[0] === c)).k);
    const fresh = new Set(), stamp = 'pl' + Date.now().toString(36);
    const fix = (k, P, hint, before) => {
      const O = on(k), c = k[0], camp = occ.filter(o => o.c === c && isPia(o.l)), slots = [...new Map(camp.map(o => [o.s, [o.s, o.e]])).values()].sort((a, b) => a[0] - b[0]), cnt = {}; camp.forEach(o => { if (o.rm) cnt[o.rm] = (cnt[o.rm] || 0) + 1; });
      const today = new Set(O.filter(o => isPia(o.l)).map(o => o.rm)), live = () => O.filter(o => !o.gone);
      // 그날 다른 수업과 겹치는 피아노는 빼고 다시 넣어요
      O.filter(o => isPia(o.l)).forEach(p => { if (live().some(o => o !== p && over(o, p) && (o.st.some(n => p.st.includes(n)) || (o.rm && o.rm === p.rm)))) { p.gone = true; p.ch = true; } });
      const have = n => live().filter(o => isPia(o.l) && o.st.includes(n)).length, lack = () => [...P].map(n => [n, use(n, c) - have(n)]).filter(x => x[1] > 0).sort((a, b) => (before.get(b[0]) - have(b[0])) - (before.get(a[0]) - have(a[0])) || b[1] - a[1]);
      let go = true; while (go) { go = false; for (const [n] of lack()) {
        const mine = live().filter(o => isPia(o.l) && o.st.includes(n)), h = hint.get(n) || [], rs = new Set(mine.map(o => o.rm)), T = slots.filter(([s, e]) => !live().some(o => o.st.includes(n) && o.s < e && s < o.e)).sort((a, b) => h.includes(b[0]) - h.includes(a[0]) || a[0] - b[0]); let t = null;
        for (const [s, e] of T) { const r = Object.keys(cnt).filter(x => !live().some(o => o.rm === x && o.s < e && s < o.e)).sort((a, b) => rs.has(b) - rs.has(a) || today.has(b) - today.has(a) || cnt[b] - cnt[a])[0]; if (r) { t = [s, e, r]; break; } }
        if (!t) continue; const base = camp.find(o => o.st.includes(n)) || camp[0], l = { ...base.l, id: uid(), m: '', st: [n], g: stamp }; fresh.add(l); const o = { l, c, w: k[1], d: k[2], s: t[0], e: t[1], rm: t[2], st: [n], ch: true }; occ.push(o); O.push(o); go = true;
      } }
      return [...P].filter(n => have(n) < (before.get(n) || 0));
    };
    const lessB = fix(to, pB, slotB, cntB), lessA = fix(from, pA, slotA, cntA);
    if (!lB) out.notes.push(`피아노: ${dB}은 특강 날 시간표로, ${dA}은 평소 시간표로 바뀌어요`); else if (tA !== tB) out.notes.push('두 날의 피아노 시간표도 서로 바꿔요');
    [[dB, lessB], [dA, lessA]].forEach(([d, L]) => { if (L.length) out.bad.push(`${d} 피아노가 한 타임 줄어드는 학생 ${L.length}명: ${L.join(', ')}`); });
    // 특강 선생님이 그날 오시는지
    [[lA, to, dB], [lB, from, dA]].forEach(([l, k, d]) => { const t = l && l.l.tc; if (t && !on(k).some(o => o !== l && o.l.tc === t) && occ.some(o => o.l.tc === t && !isLec(o.l))) out.bad.push(`${t} 선생님은 ${d}에 다른 수업이 없어요. 오실 수 있는지 확인해 주세요`); });
    [from, to].forEach(k => { const O = on(k); O.forEach((a, i) => O.slice(i + 1).forEach(b => { if (over(a, b) && (a.st.some(n => b.st.includes(n)) || (a.rm && a.rm === b.rm) || (a.l.tc && a.l.tc === b.l.tc))) out.bad.push(`${dayTx(k)} ${fmt(Math.max(a.s, b.s))} ${wa(a.l.sub)} ${b.l.sub} 시간이 겹쳐요`); })); }); out.bad = [...new Set(out.bad)];
    const R = regroup(occ, fresh, () => true); out.up = R.up; out.del = R.del;
    return out;
  }

  const cpy = x => JSON.parse(JSON.stringify(x)), wa = t => t + ((t.charCodeAt(t.length - 1) - 0xAC00) % 28 ? '과' : '와');
  // 저녁 화성 · 토요일 대비반 한 번을 다른 날로 (시간은 그대로)
  function planEve(lessons, E, ev, to) {
    const from = posOf(ev.d), dA = dayTx(from), dB = dayTx(to), out = { evs: [{ ...ev, d: isoOf(dateOf(...to)) }], old: [ev], up: [], del: [], notes: [`${evName(ev.t)} ${dA} → ${dB}`], bad: [] };
    const occ = []; lessons.filter(l => +l.c === from[0] || +l.c === to[0]).forEach(l => wksOf(l).forEach(w => occ.push({ l, c: +l.c, w, d: +l.d, s: +l.s, e: +l.e, rm: l.rm || '', st: l.st || [], ch: false })));
    const on = k => occ.filter(o => o.c === k[0] && o.w === k[1] && o.d === k[2]), A = on(from), B = on(to), o = A.find(x => x.l.sub === evName(ev.t));
    wkEv(E).concat(lecEv(E)).filter(e => e.d === isoOf(dateOf(...to))).forEach(e => { if (!isWk(e)) out.notes.push(`${dB}에는 ${evName(e.t)}도 있어요`); });
    if (!o) { out.notes.push('시간표에는 없는 수업이라 달력만 바뀌어요'); return out; }
    const x = B.find(y => isEve(y.l) && over(y, o) && y.l.sub !== o.l.sub), xe = x && wkEv(E).find(e => e.d === isoOf(dateOf(...to)) && evName(e.t) === x.l.sub);
    const go = (z, k) => { const day = on(k), act = new Set(occ.filter(y => y.c === k[0] && y.e <= DAYEND).flatMap(y => y.st)), here = new Set(day.filter(y => y.e <= DAYEND).flatMap(y => y.st)), no = z.st.filter(n => (k[2] !== 5 && act.has(n) && !here.has(n)) || (X && offDays(X.cfg(), n).has(isoOf(dateOf(...k))))); [z.c, z.w, z.d] = k; z.ch = true; if (no.length) { z.st = z.st.filter(n => !no.includes(n)); out.notes.push(`${dayTx(k)}에 쉬는 학생은 빠져요: ${no.join(', ')}`); } };
    if (xe) { out.evs.push({ ...xe, d: ev.d }); out.old.push(xe); out.notes.push(`${x.l.sub} ${dB} → ${dA} (서로 바꿔요)`); go(x, from); }
    go(o, to); out.notes.push(`시간은 ${fmt(o.s)}–${fmt(o.e)} 그대로예요${o.rm ? ' · ' + o.rm : ''}`);
    [from, to].forEach(k => { const O = on(k); O.forEach((a, i) => O.slice(i + 1).forEach(b => { if (over(a, b) && (a.st.some(n => b.st.includes(n)) || (a.rm && a.rm === b.rm) || (a.l.tc && a.l.tc === b.l.tc))) out.bad.push(`${dayTx(k)} ${fmt(Math.max(a.s, b.s))} ${wa(a.l.sub)} ${b.l.sub} 시간이 겹쳐요`); })); }); out.bad = [...new Set(out.bad)].map(t => { const m = /^(\S+) \S+ (.+)[와과] \2 시간이/.exec(t); return m ? `${m[1]}에는 ${m[2]} 수업이 이미 있어요` : t; }); out.stop = !!out.bad.length;
    const R = regroup(occ, new Set(), () => true); out.up = R.up; out.del = R.del; return out;
  }
  const at = (E, m) => E.map(e => { const x = m.find(y => y.ev.id === e.id); return x ? { ...e, d: isoOf(dateOf(...x.from)) } : e; });
  // 달력 날짜와 시간표 날짜가 다르면 시간표에 있는 날을 기준으로 옮겨요
  function planMove(L, E, ev, to) {
    const M = mismatch(L, E), me = M.moved.find(m => m.ev.id === ev.id), f = isWk(ev) ? planEve : planLec;
    if (me && me.from.join() === to.join()) return { evs: [{ ...ev, d: isoOf(dateOf(...to)) }], old: [ev], up: [], del: [], notes: [`${evName(ev.t)} ${dayTx(posOf(ev.d))} → ${dayTx(to)}`, '시간표는 이미 이 날이라 달력만 바뀌어요'], bad: [] };
    const E0 = at(E, M.moved), P = f(L, E0, E0.find(e => e.id === ev.id), to); P.old = P.evs.map(v => E.find(e => e.id === v.id));
    const t = !isWk(ev) && inClass(ev) && M.tbOnly.find(l => !l.wk && l.k.join() === to.join()); if (t) { P.bad.push(`시간표 ${dayTx(to)}에 달력에 없는 특강(${t.lv})이 있어요`); P.stop = true; }
    return P;
  }
  // 달력과 시간표의 날짜가 다른 수업 (달력에서 직접 지우고 넣었을 때). fix = 시간표를 달력에 맞추는 계획
  function mismatch(lessons, E) {
    const cl = t => String(t || '').replace(/음악|특강|작곡/g, ' '), g = (a, b) => { a = cl(a); b = cl(b); let n = 0; for (let i = 0; i < a.length - 1; i++) if (a[i] !== ' ' && a[i + 1] !== ' ' && b.includes(a.slice(i, i + 2))) n++; return n; };
    const evs = lecEv(E).filter(inClass).concat(wkEv(E)), eve = l => WKLY.test(l.sub || '');
    let L = lessons.filter(l => isLec(l) || eve(l)).flatMap(l => wksOf(l).map(w => ({ wk: eve(l), lv: eve(l) ? l.sub : l.lv || '', k: [+l.c, w, +l.d] }))), C = evs.map(ev => ({ ev, k: posOf(ev.d) }));
    const pair = ok => { const P = [], out = []; C.forEach(c => L.forEach(l => { const w = isWk(c.ev), n = w !== l.wk ? 0 : w ? +(evName(c.ev.t) === l.lv) : g(l.lv, c.ev.t); if (n && ok(c, l)) P.push([n * 100 - Math.abs(dateOf(...c.k) - dateOf(...l.k)) / 864e5, c, l]); })); P.sort((a, b) => b[0] - a[0]); P.forEach(([, c, l]) => { if (C.includes(c) && L.includes(l)) { C = C.filter(x => x !== c); L = L.filter(x => x !== l); out.push([c, l]); } }); return out; };
    pair((c, l) => c.k.join() === l.k.join());
    const moved = pair(() => true).map(([c, l]) => ({ ev: c.ev, from: l.k, to: c.k, dup: evs.some(e => e !== c.ev && e.d === c.ev.d && isWk(e) === isWk(c.ev) && (!isWk(e) || e.t === c.ev.t || (/화성$/.test(e.t) && /화성$/.test(c.ev.t)))) || L.some(x => x.wk === isWk(c.ev) && !x.wk && x.k.join() === c.k.join()) }));
    return { moved, calOnly: C.map(c => c.ev), tbOnly: L, can: moved.some(m => !m.dup), fix: () => fixAll(lessons, E) };
  }
  function fixAll(lessons, E) {
    let L = lessons.map(cpy); const bad = [], skip = new Set();
    for (let i = 0; i < 12; i++) {
      const M = mismatch(L, E), m = M.moved.find(x => !x.dup && !skip.has(x.ev.id)); if (!m) break;
      const E0 = at(E, M.moved), P = (isWk(m.ev) ? planEve : planLec)(L, E0, E0.find(e => e.id === m.ev.id), m.to);
      bad.push(...P.bad); if (P.stop) { skip.add(m.ev.id); continue; }
      const del = new Set(P.del), up = new Map(P.up.map(l => [l.id, l])); L = L.filter(l => !del.has(l.id)).map(l => { const u = up.get(l.id); up.delete(l.id); return u || l; }).concat([...up.values()]).map(cpy);
    }
    const old = new Map(lessons.map(l => [l.id, JSON.stringify(l)])), now = new Set(L.map(l => l.id));
    return { up: L.filter(l => old.get(l.id) !== JSON.stringify(l)), del: [...old.keys()].filter(id => !now.has(id)), bad: [...new Set(bad)] };
  }

  // ---------- 화면 ----------
  // 사파리는 flex:1 칸을 0으로 접어요. 본문은 flex:1 1 auto, 휴대폰에서는 창 높이를 정해 둬요
  const CSS = `#gp{border:0;padding:0;border-radius:20px;width:min(94vw,560px);max-height:88vh;color:#16324a;background:#fff;box-shadow:0 20px 60px rgb(10 40 70/.35);font-size:15px;line-height:1.5;word-break:keep-all;overflow:hidden}
#gp[open]{display:flex;flex-direction:column}#gp::backdrop{background:rgb(15 40 60/.45)}#gp *{box-sizing:border-box;min-width:0}
#gp button{font:inherit;color:inherit;cursor:pointer;min-height:44px;border:1px solid #c9dae7;background:#fff;border-radius:12px;padding:0 14px;font-weight:700;touch-action:manipulation}
#gp button:focus-visible{outline:2px solid #1e5b8c;outline-offset:2px}#gp button:disabled{opacity:.45;cursor:default}
#gp .gh{display:flex;align-items:center;gap:8px;padding:16px 18px 10px}#gp .gh h2{margin:0;flex:1;font-size:21px;font-weight:800;letter-spacing:-.02em}#gp .gh button{border:0;padding:0 6px;color:#5c7386;font-size:14.5px}
#gp .gb{overflow:auto;padding:0 18px 18px;flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch}#gp .gh,#gp .gf{flex:0 0 auto}#gp .gb:last-child{padding-bottom:calc(24px + env(safe-area-inset-bottom))}#gp .gf{border-top:1px solid #d5e2ec;padding:12px 18px calc(12px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:8px}#gp .gs{flex:1 0 100%;font-weight:600;color:#16324a}#gp .gs b{color:#c8102e}#gp .gs small{font-weight:500;color:#5c7386}
#gp .gp-p,#gp .gf .gp-p{background:#1e5b8c;border-color:#1e5b8c;color:#fff;flex:1;min-height:50px;font-size:16px}
#gp p{margin:0;color:#5c7386}#gp .tp{display:flex;align-items:center;gap:8px}#gp .tp p{flex:1}#gp h3{margin:18px 0 8px;font-size:15px;font-weight:800;color:#1e5b8c}#gp h3 small{font-weight:500;color:#5c7386;margin-left:6px;font-size:13px}
#gp .cls{border:1px solid #d5e2ec;border-radius:14px;padding:10px 12px;margin-top:10px}#gp .cls>b{font-size:16px}#gp .cls>b small{font-weight:500;color:#5c7386;margin-left:6px;font-size:13px}
#gp .ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#gp .ch button{padding:0 12px;border-radius:10px}#gp .cls .ch button{background:#edf5fb;border-color:transparent}
#gp .ch button[aria-pressed=true]{background:#1e5b8c;border-color:#1e5b8c;color:#fff}#gp .ch button small{display:block;font-weight:500;font-size:12px;opacity:.8;line-height:1.2}#gp .dg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}#gp .dg.six{grid-template-columns:repeat(6,minmax(0,1fr))}#gp .dg i{font-style:normal;font-size:13px;font-weight:700;color:#5c7386;text-align:center}#gp .dg button{min-height:56px;padding:4px 2px;border-radius:10px;line-height:1.25}#gp .dg b{display:block;font-size:16px}#gp .dg small{display:block;font-size:11.5px;font-weight:500;color:#5c7386;min-height:14px;overflow-wrap:anywhere}#gp .dg button[aria-pressed=true]{background:#1e5b8c;border-color:#1e5b8c;color:#fff}#gp .dg button[aria-pressed=true] small{color:#fff}#gp .dg .me{border:2px solid #1e5b8c;opacity:1;background:#edf5fb}#gp .dg .me small{color:#1e5b8c;font-weight:700}#gp .dg .df{background:#fff6df;border-color:#e6c36a}
#gp .ev{display:grid;gap:7px;margin-top:8px}#gp .ev button{display:flex;align-items:center;gap:12px;text-align:left;min-height:50px}#gp .ev i{font-style:normal;font-weight:600;color:#1e5b8c;flex:0 0 74px}#gp .nw{display:flex;gap:8px;margin-top:8px}#gp .nw input{flex:1;font:inherit;font-size:16px;border:1px solid #c9dae7;border-radius:12px;padding:0 12px;min-height:44px;color:inherit}#gp .gf .pv{max-height:34vh;overflow:auto}
#gp .pn{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}#gp .pn button{padding:0 4px}#gp .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#gp .two button{min-height:54px;padding:6px 12px;text-align:left}
#gp .pv{background:#edf5fb;border-radius:14px;padding:12px 14px;margin-top:16px}#gp .pv b{display:block}#gp .pv ul{margin:4px 0 0;padding-left:18px}#gp .pv li{margin:2px 0}#gp .pv li.r{color:#c8102e;font-weight:600}
#gp .un{display:flex;align-items:center;gap:10px;background:#e3f1fc;border-radius:12px;padding:8px 8px 8px 14px;margin:4px 0 0}#gp .un span{flex:1;font-weight:600}
#gp .lg{margin:6px 0 0;padding:0;list-style:none;font-size:13.5px}#gp .lg li{padding:6px 0;border-top:1px solid #e3ecf3}#gp .lg small{color:#5c7386}
#gp .two.tb button{text-align:center;min-height:46px}
@media (max-width:560px){#gp{width:100%;max-width:none;margin:auto 0 0;border-radius:22px 22px 0 0;height:92vh;height:92dvh;max-height:none}}`;
  let D = null, X = null, Q = null, LAST = null;
  const names = l => new Set(l.flatMap(x => x.st || []));
  function build() {
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    D = document.createElement('dialog'); D.id = 'gp'; D.setAttribute('aria-label', '수업 넣기·바꾸기'); document.body.appendChild(D);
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
    D.innerHTML = `<div class="gh"><h2>수업 넣기·바꾸기</h2><button type="button" data-a="x">닫기</button></div><div class="gb">
<div class="tp"><p>학생의 이름을 눌러 주세요.</p>${X.add ? '<button type="button" data-a="add">+ 새 학생</button>' : ''}</div>${LAST ? `<div class="un"><span>${esc(LAST.name)} · ${esc(LAST.text)}</span><button type="button" data-a="undo">되돌리기</button></div>` : ''}
${LV.filter(v => by[v] || L.some(l => isEar(l) && l.lv === v)).map(v => `<div class="cls"><b>${esc(v)} <small>${earInfo(L, v)} · ${(by[v] || []).length}명</small></b><div class="ch">${(by[v] || []).map(chip).join('') || '<p>학생이 없어요</p>'}</div></div>`).join('')}
${by[''] ? `<div class="cls"><b>청음 없음 <small>${by[''].length}명</small></b><div class="ch">${by[''].map(chip).join('')}</div></div>` : ''}
${log.length ? `<h3>최근에 바꾼 내용</h3><ul class="lg">${log.map(h => `<li><b>${esc(h.n)}</b> ${esc(h.t)}<br><small>${esc(h.a.slice(5).replace('-', '/'))}${h.b ? ' · ' + esc(h.b) : ''}</small></li>`).join('')}</ul>` : ''}</div>`;
  }
  function start(n) {
    const L = X.lessons();
    let W = WEEKS.filter(([c, w]) => !past(c, w) && goes(L, n, c, w)); if (!W.length) W = WEEKS.filter(([c, w]) => !past(c, w)); if (!W.length) W = WEEKS.slice(-1);
    Q = { name: n, weeks: W, ear: null, eve: {}, lec: {}, wd: {}, swap: false, pia: null, pt: null }; drawOne();
  }
  const lines = P => { // 달라지는 내용을 한 줄씩
    const out = [], grp = (A, k) => { const m = new Map(); A.forEach(o => { const s = k(o); if (!m.has(s)) m.set(s, []); m.get(s).push(o); }); return [...m.values()]; };
    const when = O => { const w = [...new Map(O.map(o => [o.c + '-' + o.w, [o.c, o.w]])).values()]; return wkTxt(w); };
    const cls = o => isEar(o.l) ? '청음 ' + o.l.lv : isLec(o.l) ? '특강 ' + (o.l.lv || '') : o.l.sub;
    grp(P.rem, cls).forEach(O => out.push([`${cls(O[0])}에서 빠져요`, when(O)]));
    grp(P.add, cls).forEach(O => out.push([`${cls(O[0])}에 들어가요`, when(O)]));
    // 피아노: 같은 시간·방이면 요일과 주를 묶어 한 줄로
    const byDay = O => { const W = d => [...new Set(O.filter(y => y.d === d).map(y => y.c + '-' + y.w))].sort().join(); return grp(O, o => W(o.d)); };
    const pl = (A, key, txt) => grp(A, key).forEach(G => byDay(G).forEach(O => out.push([txt(O[0], dayTxt(O.map(o => o.d))), when(O)])));
    pl(P.moves, o => [o.s0, o.r0, o.s, o.rm].join('|'), (o, d) => `피아노 ${d} ${fmt(o.s0)} ${o.r0} → ${fmt(o.s)} ${o.rm}`);
    pl(P.padd.slice().sort((a, b) => a.s - b.s), o => [o.s, o.rm].join('|'), (o, d) => `피아노 ${d} ${fmt(o.s)} ${o.rm} 넣어요`);
    pl(P.pdel.slice().sort((a, b) => a.s - b.s), o => o.s, (o, d) => `피아노 ${d} ${fmt(o.s)} 빼요`);
    pl(P.swaps.slice().sort((a, b) => a.n.localeCompare(b.n, 'ko')), o => [o.n, o.s0, o.r0, o.s, o.rm].join('|'), (o, d) => `${o.n} 학생 피아노 ${d} ${fmt(o.s0)} ${o.r0} → ${fmt(o.s)} ${o.rm}`);
    const days = A => [...new Set(A.map(o => o.c * 100 + o.w * 10 + o.d))].sort((a, b) => a - b).map(k => `${md(dateOf(Math.floor(k / 100), Math.floor(k / 10) % 10, k % 10))}(${DN[k % 10]})`).join(', ');
    if (P.short.length) out.push([`빈 방이 없어서 피아노를 못 넣는 날: ${days(P.short)}`, '', 1]);
    grp(P.lost, o => o.s0).forEach(O => out.push([`피아노 ${fmt(O[0].s0)} 한 타임이 빠져요. 그날은 빈 방이 없어요: ${days(O)}`, '', 1]));
    grp(P.warn, x => [x[0].l.sub, x[0].l.lv, x[1].l.lv].join('|')).forEach(O => out.push([`${[O[0][0].l.sub, O[0][0].l.lv].filter(Boolean).join(' ')}와 시간이 겹쳐요: ${[...new Set(O.map(([p]) => md(dateOf(p.c, p.w, p.d)) + '(' + DN[p.d] + ')'))].join(', ')}`, '', 1]));
    const rest = [...new Set(P.rest.map(o => o.c * 100 + o.w * 10 + o.d))].sort().map(k => dateOf(Math.floor(k / 100), Math.floor(k / 10) % 10, k % 10));
    if (rest.length) out.push([`수업이 없는 날에는 넣지 않아요: ${rest.length > 8 ? rest.length + '일' : rest.map(md).join(', ')}`, '']);
    P.none.forEach(t => out.push([t, '', 1]));
    return out;
  };
  // 하루 피아노: 쉬는 날을 뺀 날들에서 가장 많은 타임 수와 그 시간
  function piaNow(L, n, weeks) {
    const m = {}; L.forEach(l => { if (l.e <= DAYEND && l.st.includes(n)) wksOf(l).forEach(w => { if (weeks.some(x => x[0] === +l.c && x[1] === w)) { const k = l.c + '-' + w + '-' + l.d; (m[k] = m[k] || []); if (isPia(l)) m[k].push(+l.s); } }); });
    const c = {}, D_ = Object.values(m).map(a => a.sort((x, y) => x - y)); D_.forEach(a => { c[a.length] = (c[a.length] || 0) + 1; }); const k = +(Object.keys(c).sort((a, b) => c[b] - c[a] || b - a)[0] || 0);
    const t = {}; D_.filter(a => a.length === k).forEach(a => { t[a.join()] = (t[a.join()] || 0) + 1; }); const best = Object.keys(t).sort((a, b) => t[b] - t[a])[0] || '';
    return { k, times: best ? best.split(',').map(Number) : [], all: [...new Set(D_.flat())].sort((a, b) => a - b) };
  }
  // 고른 주에 이 학생의 남은 주가 다 들어 있으면 출석부의 피아노 타임도 같이 바꿔요
  const allWeeks = (L, n, weeks) => WEEKS.filter(([c, w]) => !past(c, w) && L.some(l => +l.c === c && l.e <= DAYEND && l.st.includes(n) && wksOf(l).includes(w))).every(([c, w]) => weeks.some(x => x[0] === c && x[1] === w));
  async function sheetP(n, v) { // 출석부 피아노 타임: 예전 값을 돌려줘요
    const A = X.api; if (!A) return null;
    try { const r = await A.jp({ action: 'atRead', key: A.key() }), s = r.ok && (r.students || []).find(x => x.n === n); if (!s || String(s.p) === String(v)) return null; await A.post({ action: 'atInfo', key: A.key(), data: JSON.stringify([{ n, g: s.g || '', r: s.r || '', p: String(v) }]) }); return String(s.p ?? ''); } catch (e) { return null; }
  }
  const sumTxt = P => { if (!P || !P.any) return ''; const a = []; if (P.padd.length) a.push(`피아노 ${P.padd.length}번 넣음`); if (P.pdel.length) a.push(`피아노 ${P.pdel.length}번 뺌`); if (P.short.length) a.push(`<b>${new Set(P.short.map(o => o.c + '-' + o.w + '-' + o.d)).size}일은 빈 방 없음</b>`); if (P.moves.length) a.push(`피아노 ${P.moves.length}번 옮김`); if (P.swaps.length) a.push(`다른 학생 피아노 ${P.swaps.length}번 바뀜`); if (P.lost.length) a.push(`<b>피아노 ${P.lost.length}번 빠짐</b>`); if (P.warn.length) a.push('<b>겹치는 수업 있음</b>'); return a.length ? `<p class="gs">${a.join(' · ')} <small>위에서 확인해 주세요</small></p>` : ''; };
  // 고른 주의 지금 상태. 피아노: 안 다니는 주를 같이 골랐으면 none에 담아요
  function nowOf(L) {
    const ear = earNow(L, Q.name, Q.weeks), pn = piaNow(L, Q.name, Q.weeks), none = pn.k ? Q.weeks.filter(([c, w]) => !goes(L, Q.name, c, w)) : [];
    return { ear, pn, none, wd: emptyOf(L, Q.name, Q.weeks, !ear.txt && !pn.k) };
  }
  // 고른 주에서 낮 수업이 하나도 없는 날을 요일로 묶어요. 청음도 피아노도 없는 학생(new)은 처음부터 모두 채워요
  function emptyOf(L, n, weeks, none) {
    const off = offDays(X.cfg(), n), on = offDays(X.cfg(), n, 'on'), D5 = {}; let hasOff = false;
    weeks.forEach(([c, w]) => { const W = L.filter(l => +l.c === c && +l.d < 5 && l.e <= DAYEND && wksOf(l).includes(w)), go = goes(L, n, c, w); [0, 1, 2, 3, 4].forEach(d => { const i = isoOf(dateOf(c, w, d)), A = W.filter(l => +l.d === d); if (off.has(i)) { hasOff = true; return; } if (!A.length || on.has(i) || A.some(l => l.st.includes(n))) return; (D5[d] = D5[d] || { k: 0, all: true }).k++; if (go) D5[d].all = false; }); });
    const fresh = none && !hasOff; Object.values(D5).forEach(x => { x.def = fresh || x.all; }); return { D5, fresh };
  }
  const wdOn = (S, d) => d in Q.wd ? Q.wd[d] : S.wd.D5[d].def;
  // 고른 주의 특강
  const lecs = L => Q.weeks.flatMap(([c, w]) => L.filter(l => isLec(l) && +l.c === c && wksOf(l).includes(w)).map(l => ({ l, c, w, d: +l.d }))).sort((a, b) => dateOf(a.c, a.w, a.d) - dateOf(b.c, b.w, b.d));
  function ask(L, S, z) {
    const wd = {}; Object.keys(S.wd.D5).forEach(d => { if (d in Q.wd || S.wd.fresh) wd[d] = wdOn(S, d); }); const q0 = {}, more = Object.keys(S.wd.D5).some(d => Q.wd[d]); if (Object.keys(wd).length) q0.wd = wd;
    // 요일을 새로 켜면 지금 반과 피아노 타임 수를 그 요일에도 넣어요
    if (more) { if (!Q.ear && S.ear.v && S.ear.v.length) q0.ear = S.ear.v; if (Q.pia == null && S.pn.k) { q0.pia = S.pn.k; q0.pnew = true; } }
    if (more || S.wd.fresh) { q0.earW = null; if (Q.pia != null || q0.pnew) q0.piaW = null; }
    if (Object.keys(Q.lec).length) q0.lec = Q.lec;
    return ask0(L, S, { ...q0, ...z });
  }
  const ask0 = (L, S, z) => plan(L, X.cfg(), { ...Q, was: S.ear.txt, pwas: S.none.length ? `0·${S.pn.k}` : S.pn.k, earW: Q.ear && S.ear.todo(Q.ear), piaW: S.none.length && Q.pia === S.pn.k ? S.none : null, eve: Object.keys(Q.eve).length ? Q.eve : null, lec: null, wd: null, ...z }, X.me());
  function drawOne() {
    const L = X.lessons(), n = Q.name, S = nowOf(L), pick = Q.ear ? Q.ear.join('+') : S.ear.v ? S.ear.v.join('+') : null, y = D.querySelector('.gb') ? D.querySelector('.gb').scrollTop : 0;
    const eveCh = Object.keys(Q.eve).length, { pn, none } = S, run = z => ask(L, S, z); if (Q.pia === pn.k && !none.length) { Q.pia = null; Q.pt = null; }
    const both = none.length && Q.pia && Q.pia < pn.k; if (both) Q.pt = null; // 넣는 날과 빼는 날이 섞이면 시간은 알아서 골라요
    const LC = lecs(L), lk = new Set(LC.map(lecKey)); Object.keys(Q.lec).forEach(k => { if (!lk.has(k)) delete Q.lec[k]; }); Object.keys(Q.wd).forEach(d => { if (!S.wd.D5[d]) delete Q.wd[d]; });
    const P = (Q.ear || eveCh || Q.pia != null || Object.keys(Q.lec).length || Object.values(Q.wd).some(Boolean)) && Q.weeks.length ? run({}) : null, wds = Object.keys(S.wd.D5), lecOn = o => lecKey(o) in Q.lec ? Q.lec[lecKey(o)] : o.l.st.includes(n); Q.plan = P; Q.cur = { ear: S.ear.v && S.ear.v.join('+'), pia: none.length ? null : pn.k };
    const miss = p => p.lost.length + p.short.length, canSwap = P && (Q.swap || (miss(P) && miss(run({ swap: true })) < miss(P)));
    const pk = Q.pia == null ? Q.cur.pia : Q.pia, lo = none.length ? 0 : pn.k, up = Q.pia != null && Q.pia > lo, tm = Q.pia == null || both ? [] : up ? P ? P.slots.filter(z => z.f) : [] : Q.pia ? pn.all.map(s => ({ s, f: 0 })) : [];
    const has = (c, w) => Q.weeks.some(x => x[0] === c && x[1] === w), ro_ = P ? lines(P) : [];
    D.innerHTML = `<div class="gh"><button type="button" data-a="back" aria-label="학생 목록으로">‹ 목록</button><h2>${esc(n)}</h2><button type="button" data-a="x">닫기</button></div><div class="gb">
<p>${!Q.weeks.length ? '바꿀 주를 골라 주세요' : S.ear.txt ? '지금 청음 ' + esc(S.ear.txt) : S.pn.k ? '지금 듣는 청음 반이 없어요' : '지금 청음과 피아노가 없어요. 넣을 수업을 골라 주세요'}</p>
<h3>청음 반</h3><div class="ch two">${options(L).concat(['']).map(v => `<button type="button" data-ear="${esc(v)}" aria-pressed="${pick === v}">${v ? esc(v.replace('+', ' + ')) : '청음 없음'}<small>${v ? v.split('+').map(z => earInfo(L, z)).join(', ') : '모든 청음에서 빼기'}</small></button>`).join('')}</div>
<h3>피아노 연습 <small>지금 하루 ${pn.k}타임${pn.times.length ? ` (${pn.times.map(fmt).join(', ')})` : ''}${none.length ? ` · ${josa(wkTxt(none), '은', '는')} 없음` : ''}</small></h3><div class="ch pn">${[0, 1, 2, 3, 4].map(k => `<button type="button" data-pia="${k}" aria-pressed="${pk === k}">${k ? k + '타임' : '없음'}</button>`).join('')}</div>
${tm.length ? `<p style="margin:10px 0 0;font-weight:600;color:#16324a">${up ? '몇 시에 넣을까요?' : '몇 시 것을 뺄까요?'}</p><div class="ch"><button type="button" data-pt="" aria-pressed="${Q.pt == null}">알아서</button>${tm.map(z => `<button type="button" data-pt="${z.s}" aria-pressed="${Q.pt === z.s}">${fmt(z.s)}${up ? `<small>${z.f >= P.needDays ? '모두 가능' : z.f + '일 가능'}</small>` : ''}</button>`).join('')}</div>` : ''}
${wds.length ? `<h3>${S.wd.fresh ? '무슨 요일에 넣을까요?' : '수업이 없는 요일'} <small>${S.wd.fresh ? '눌러서 넣고 빼요' : '누르면 그 요일에도 넣어요'}</small></h3><div class="ch pn">${wds.map(d => `<button type="button" data-wd="${d}" aria-pressed="${wdOn(S, d)}">${DN[d]}<small>${S.wd.D5[d].k}일</small></button>`).join('')}</div>` : ''}
${LC.length ? `<h3>특강 <small>${LC.filter(o => o.l.st.includes(n)).length}개 듣는 중</small></h3><div class="ch two">${LC.map(o => `<button type="button" data-lec="${esc(lecKey(o))}" aria-pressed="${lecOn(o)}">${esc(o.l.lv || '특강')}<small>${dayTx([o.c, o.w, o.d])} · ${o.l.st.length}명</small></button>`).join('')}</div>${LC.length > 2 ? `<div class="ch"><button type="button" data-a="lec1">모두 넣기</button><button type="button" data-a="lec0">모두 빼기</button></div>` : ''}` : ''}
${eves(L).length ? `<h3>저녁 · 토요일 수업</h3><div class="ch">${eves(L).map(s => { const o = s in Q.eve ? Q.eve[s] : eveOn(L, n, s, Q.weeks); return `<button type="button" data-eve="${esc(s)}" aria-pressed="${o}">${esc(s)}</button>`; }).join('')}</div>` : ''}
<h3>언제 바꿀까요? <small>눌러서 넣고 빼요</small></h3><div class="ch">${WEEKS.map(([c, w]) => `<button type="button" data-w="${c}-${w}" aria-pressed="${has(c, w)}">${c}월 ${w}주<small>${md(dateOf(c, w, 0))}–${md(dateOf(c, w, 4))}</small></button>`).join('')}</div>
${P ? `<div class="pv"><b>${P.any ? '이렇게 바뀌어요' : '달라지는 것이 없어요'}</b>${ro_.length ? `<ul>${ro_.map(([t, w, r]) => `<li${r ? ' class="r"' : ''}>${esc(t)}${w ? ` <small>(${esc(w)})</small>` : ''}</li>`).join('')}</ul>` : ''}${canSwap ? `<div class="ch"><button type="button" data-a="swap" aria-pressed="${Q.swap}">다른 학생과 시간을 바꿔서 피아노 채우기</button></div>` : ''}</div>` : ''}
${X.show ? '<div class="ch" style="margin-top:16px"><button type="button" data-a="show">이 학생 시간표에서 하나씩 고치기</button></div>' : ''}</div>
<div class="gf">${sumTxt(P)}<button type="button" class="gp-p" data-a="go"${P && P.any ? '' : ' disabled'}>${P && P.any ? S.wd.fresh && !P.rem.length ? '이대로 넣기' : '이대로 바꾸기' : S.wd.fresh ? '넣을 수업을 골라 주세요' : '바꿀 것을 골라 주세요'}</button></div>`;
    D.querySelector('.gb').scrollTop = y;
  }
  const setLec = (o, v) => { if (v === o.l.st.includes(Q.name)) delete Q.lec[lecKey(o)]; else Q.lec[lecKey(o)] = v; };
  function click(b) {
    if (Z) { clickDay(b); return; }
    const a = b.dataset.a, L = X.lessons();
    if (a === 'x') D.close();
    else if (a === 'back') { Q = null; drawList(); }
    else if (b.dataset.n) { start(b.dataset.n); D.querySelector('.gb').scrollTop = 0; }
    else if (b.dataset.ear != null) { Q.ear = b.dataset.ear === Q.cur.ear ? null : b.dataset.ear.split('+').filter(Boolean); drawOne(); }
    else if (b.dataset.eve) { const s = b.dataset.eve, o = eveOn(L, Q.name, s, Q.weeks), v = !(s in Q.eve ? Q.eve[s] : o); if (v === o) delete Q.eve[s]; else Q.eve[s] = v; drawOne(); }
    else if (b.dataset.wd) { const S = nowOf(L), d = b.dataset.wd; if (S.wd.D5[d]) { const v = !wdOn(S, d); if (v === S.wd.D5[d].def) delete Q.wd[d]; else Q.wd[d] = v; } drawOne(); }
    else if (b.dataset.lec) { const k = b.dataset.lec, o = lecs(L).find(x => lecKey(x) === k); if (o) setLec(o, !(k in Q.lec ? Q.lec[k] : o.l.st.includes(Q.name))); drawOne(); }
    else if (a === 'lec1' || a === 'lec0') { lecs(L).forEach(o => setLec(o, a === 'lec1')); drawOne(); }
    else if (a === 'add') { D.close(); X.add(); }
    else if (b.dataset.pia) { const k = +b.dataset.pia; Q.pia = k === Q.cur.pia ? null : k; Q.pt = null; Q.swap = false; drawOne(); }
    else if (b.dataset.pt != null) { Q.pt = b.dataset.pt ? +b.dataset.pt : null; drawOne(); }
    else if (b.dataset.w) { const [c, w] = b.dataset.w.split('-').map(Number), i = Q.weeks.findIndex(x => x[0] === c && x[1] === w); if (i >= 0) Q.weeks.splice(i, 1); else Q.weeks.push([c, w]); Q.weeks.sort((p, q) => p[0] - q[0] || p[1] - q[1]); drawOne(); }
    else if (a === 'swap') { Q.swap = !Q.swap; drawOne(); }
    else if (a === 'show') { D.close(); X.show(Q.name); }
    else if (a === 'undo' && LAST) { const z = LAST; LAST = null; const c = JSON.parse(JSON.stringify(X.cfg())), i = c.students.findIndex(s => s.n === z.name); if (i >= 0) { if (z.stu) c.students[i] = z.stu; else c.students.splice(i, 1); } X.commit(z.inv, c, `${z.name} 학생을 원래대로 되돌렸어요`); if (z.p) z.p.then(v => { if (v != null) sheetP(z.name, v); }); drawList(); }
    else if (a === 'go' && Q && Q.plan && Q.plan.any) {
      // 보는 사이에 다른 사람이 고쳤을 수 있어서, 누르는 순간의 시간표로 다시 계산해요
      const P = ask(L, nowOf(L)), pv = Q.pia != null && allWeeks(L, Q.name, Q.weeks) ? Q.pia : null;
      if (JSON.stringify(lines(P)) !== JSON.stringify(lines(Q.plan))) { drawOne(); X.toast('그 사이 시간표가 바뀌어서 다시 계산했어요. 확인하고 눌러 주세요.'); return; }
      const find = id => L.find(l => l.id === id), cp = x => JSON.parse(JSON.stringify(x)), stu = (X.cfg().students || []).find(s => s.n === Q.name);
      LAST = { name: Q.name, text: P.text, stu: stu ? cp(stu) : null, inv: { up: [...P.up.map(l => find(l.id)), ...P.del.map(find)].filter(Boolean).map(cp), del: P.up.filter(l => !find(l.id)).map(l => l.id) } };
      X.commit({ up: P.up, del: P.del }, P.cfg, `${Q.name} 학생을 바꿨어요`); if (pv != null) LAST.p = sheetP(Q.name, pv); Q = null; drawList(); D.querySelector('.gb').scrollTop = 0;
    }
  }
  // ---------- 일정 바꾸기 화면: 특강 날짜 · 피아노 선생님 ----------
  let Z = null, LASTD = null; // Z = { tab, E(달력), ev, to, P, sel, sup, busy }
  const SUP = () => window.ElmuSup;
  const isPast = k => { const t = new Date(); t.setHours(0, 0, 0, 0); return dateOf(...k) < t; };
  const grid = (cell, six) => [1, 2].map(c => `<h3>${c}월</h3><div class="dg${six ? ' six' : ''}">${DN.slice(0, six ? 6 : 5).map(d => `<i>${d}</i>`).join('')}${(six ? DAY6 : DAYSET).filter(k => k[0] === c).map(cell).join('')}</div>`).join('');
  async function calGet() { const r = await X.api.jp({ action: 'cal' }); if (!Array.isArray(r.events)) throw new Error('cal'); return r.events; }
  async function calPut(evs) { // 달력 저장 → 다시 읽어서 확인
    await X.api.post({ action: 'calSave', name: X.me() || '관리자', data: JSON.stringify(evs.map(({ id, d, s, e, t, k, m, g, w }) => ({ id, d, s, e, t, k, m, g, w }))) });
    for (let i = 0; i < 5; i++) { await new Promise(r => setTimeout(r, 700 + i * 700)); try { const E = await calGet(); if (evs.every(v => E.some(x => x.id === v.id && x.d === v.d))) { if (X.calDone) X.calDone(); return E; } } catch (e) {} }
    return null;
  }
  function openDay(ctx, evId) {
    if (!D) build(); X = ctx; Q = null; Z = { tab: 'lec', E: null, sel: new Set(), sup: null }; drawZ(); if (!D.open) D.showModal();
    calGet().then(E => { if (Z) { Z.E = E; const e = evId && lecEv(E).concat(wkEv(E)).find(x => x.id === evId); if (e && !isPast(posOf(e.d))) Z.ev = e; drawZ(); } }).catch(() => { if (Z) { Z.err = 1; drawZ(); } });
  }
  const supNow = () => Z.sup || SUP().map(X.cfg());
  const supDiff = () => { const a = SUP().map(X.cfg()), b = supNow(); return DAYSET.map(k => isoOf(dateOf(...k))).filter(i => (a[i] || '') !== (b[i] || '')); };
  function drawZ() {
    const y = D.querySelector('.gb') ? D.querySelector('.gb').scrollTop : 0;
    const top = back => `<div class="gh">${back ? '<button type="button" data-z="back">‹ 목록</button>' : ''}<h2>${back ? esc(evName(Z.ev.t)) : '일정 바꾸기'}</h2><button type="button" data-z="x">닫기</button></div>`;
    const seg = `<div class="ch two tb"><button type="button" data-z="lec" aria-pressed="${Z.tab === 'lec'}">수업 날짜</button><button type="button" data-z="sup" aria-pressed="${Z.tab === 'sup'}">피아노 선생님</button></div>`;
    const undo = LASTD ? `<div class="un"><span>${esc(LASTD.text)}</span><button type="button" data-z="undo"${Z.busy ? ' disabled' : ''}>되돌리기</button></div>` : '';
    let b = '', f = '';
    if (Z.ev) { // 특강 하나: 옮길 날 고르기
      const from = posOf(Z.ev.d), wk = isWk(Z.ev), others = lecEv(Z.E).concat(wk ? wkEv(Z.E) : []), P = Z.P;
      b = `<p>지금 ${dayTx(from)}${P ? '' : '. 옮길 날을 눌러 주세요.'}</p>${grid(k => { const i = isoOf(dateOf(...k)), me = i === Z.ev.d, n = others.filter(e => e.d === i).map(e => evName(e.t).replace(/ 특강$/, '')); return `<button type="button" data-to="${k.join('-')}" class="${me ? 'me' : ''}" aria-pressed="${!!Z.to && Z.to.join() === k.join()}"${me || isPast(k) || Z.busy ? ' disabled' : ''}><b>${dateOf(...k).getDate()}</b><small>${me ? '지금' : esc(n.join(', '))}</small></button>`; }, wk)}`;
      if (P) f = `<div class="pv" style="margin:0;flex:1 0 100%"><b>이렇게 바뀌어요</b><ul>${P.notes.map(t => `<li>${esc(t)}</li>`).join('')}${P.bad.map(t => `<li class="r">${esc(t)}</li>`).join('')}</ul></div>`;
      f += `<button type="button" class="gp-p" data-z="go"${P && !P.stop && !Z.busy ? '' : ' disabled'}>${Z.busy ? '저장하는 중…' : P ? P.stop ? '이 날로는 옮길 수 없어요' : '이대로 바꾸기' : '옮길 날을 골라 주세요'}</button>`;
    } else if (Z.tab === 'lec') {
      const btn = e => `<button type="button" data-ev="${esc(e.id)}"${isPast(posOf(e.d)) || Z.busy ? ' disabled' : ''}><i>${dayTx(posOf(e.d))}</i><b>${esc(e.t)}</b></button>`, M = Z.E ? mismatch(X.lessons(), Z.E) : null;
      const F = M && M.can ? M.fix() : null, dup = M && M.moved.some(m => m.dup);
      const miss = !M ? '' : (M.moved.length ? `<div class="pv"><b>달력과 시간표의 날짜가 달라요</b><ul>${M.moved.map(m => `<li class="r">${esc(evName(m.ev.t))}: 달력 ${dayTx(m.to)}, 시간표 ${dayTx(m.from)}</li>`).join('')}${dup ? '<li>같은 날에 두 수업이 있으면 저절로 맞출 수 없어요. 아래에서 하나를 다른 날로 옮겨 주세요.</li>' : ''}${F ? F.bad.map(t => `<li>${esc(t)}</li>`).join('') : ''}</ul>${F && (F.up.length || F.del.length) ? `<div class="ch"><button type="button" data-z="fix"${Z.busy ? ' disabled' : ''}>${Z.busy ? '저장하는 중…' : '시간표를 달력에 맞추기'}</button></div>` : ''}</div>` : '') + (M.calOnly.length || M.tbOnly.length ? `<div class="pv"><b>한쪽에만 있는 수업이에요</b><ul>${M.calOnly.map(e => `<li>달력에만: ${esc(evName(e.t))} ${dayTx(posOf(e.d))}</li>`).join('')}${M.tbOnly.map(l => `<li>시간표에만: ${esc(l.lv)} ${dayTx(l.k)}</li>`).join('')}</ul></div>` : '');
      b = `${undo}${miss}<p style="margin-top:12px">날짜를 바꿀 일정을 눌러 주세요.</p>` + (!Z.E ? `<p>${Z.err ? '일정을 불러오지 못했어요. 닫고 다시 열어 주세요.' : '일정을 불러오는 중이에요.'}</p>` : `<h3>특강 · 행사</h3><div class="ev">${lecEv(Z.E).map(btn).join('')}</div>${wkEv(Z.E).length ? `<h3>저녁 · 토요일 수업</h3><div class="ev">${wkEv(Z.E).map(btn).join('')}</div>` : ''}`);
    } else {
      const m = supNow(), df = new Set(supDiff()), names = [...new Set([...Object.values(m), ...SUP().names(X.cfg())])].filter(Boolean).sort((a, c) => a.localeCompare(c, 'ko'));
      b = `${undo}<p style="margin-top:12px">바꿀 날을 누르고 선생님을 골라 주세요. 여러 날을 같이 눌러도 돼요.</p>${grid(k => { const i = isoOf(dateOf(...k)); return `<button type="button" data-sd="${i}" class="${df.has(i) ? 'df' : ''}" aria-pressed="${Z.sel.has(i)}"${Z.busy ? ' disabled' : ''}><b>${dateOf(...k).getDate()}</b><small>${esc(m[i] || '비어 있음')}</small></button>`; })}`;
      f = Z.sel.size ? `<div style="flex:1 0 100%"><p style="font-weight:600;color:#16324a">${Z.sel.size}일을 맡을 선생님</p><div class="ch">${names.map(n => `<button type="button" data-sn="${esc(n)}">${esc(n)}</button>`).join('')}<button type="button" data-sn="">비우기</button></div><div class="nw"><input id="gp-nm" type="text" maxlength="12" placeholder="다른 선생님 이름" aria-label="다른 선생님 이름"><button type="button" data-z="nm">넣기</button></div></div>` : `<button type="button" class="gp-p" data-z="sv"${df.size && !Z.busy ? '' : ' disabled'}>${df.size ? `${df.size}일 저장하기` : '바꿀 날을 눌러 주세요'}</button>`;
    }
    D.innerHTML = `${top(!!Z.ev)}<div class="gb">${Z.ev ? '' : seg}${b}</div>${f ? `<div class="gf">${f}</div>` : ''}`; D.querySelector('.gb').scrollTop = y;
  }
  function supSet(n) { const m = { ...supNow() }; Z.sel.forEach(i => { if (n) m[i] = n; else m[i] = ''; }); Z.sup = m; Z.sel.clear(); drawZ(); }
  // 사이트 ‘선생님 배정’의 1월·2월 피아노 칸도 새 명단으로
  async function supDesk(c) {
    try {
      const E = await calGet(), m = SUP().map(c), out = [];
      [1, 2].forEach(k => { const r = E.find(e => e.id === `x-tc-p${k}`), n = {}; DAYSET.filter(x => x[0] === k).forEach(x => { const v = m[isoOf(dateOf(...x))]; if (v) n[v] = (n[v] || 0) + 1; }); const t = Object.keys(n).sort((a, b) => n[b] - n[a]).join(', '); if (r && t && r.t !== t) out.push({ ...r, t }); });
      if (out.length) { await X.api.post({ action: 'calSave', name: X.me() || '관리자', data: JSON.stringify(out.map(({ id, d, s, e, t, k, m, g, w }) => ({ id, d, s, e, t, k, m, g, w }))) }); if (X.calDone) X.calDone(); }
    } catch (e) {}
  }
  async function clickDay(b) {
    const a = b.dataset.z;
    if (a === 'x') { D.close(); return; }
    if (Z.busy) return;
    if (a === 'back') { Z.ev = Z.to = Z.P = null; drawZ(); D.querySelector('.gb').scrollTop = 0; }
    else if (a === 'lec' || a === 'sup') { Z.tab = a; Z.sel.clear(); drawZ(); D.querySelector('.gb').scrollTop = 0; }
    else if (b.dataset.ev) { Z.ev = Z.E.find(e => e.id === b.dataset.ev); Z.to = Z.P = null; drawZ(); D.querySelector('.gb').scrollTop = 0; }
    else if (b.dataset.to) { Z.to = b.dataset.to.split('-').map(Number); Z.P = planMove(X.lessons(), Z.E, Z.ev, Z.to); drawZ(); }
    else if (a === 'fix') {
      Z.busy = true; drawZ();
      const E = await calGet().catch(() => null); if (!Z) return; Z.busy = false; if (!E) { drawZ(); X.toast('달력을 읽지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return; }
      Z.E = E; const L = X.lessons(), P = mismatch(L, E).fix(), find = id => L.find(l => l.id === id); if (!P.up.length && !P.del.length) { drawZ(); return; }
      LASTD = { kind: 'fix', text: '시간표를 달력에 맞춤', inv: { up: [...P.up.map(l => find(l.id)), ...P.del.map(find)].filter(Boolean).map(cpy), del: P.up.filter(l => !find(l.id)).map(l => l.id) } };
      X.commit({ up: P.up, del: P.del }, X.cfg(), '시간표를 달력에 맞췄어요'); if (X.calDone) X.calDone(); drawZ(); D.querySelector('.gb').scrollTop = 0;
    }
    else if (b.dataset.sd) { const i = b.dataset.sd; if (!Z.sel.delete(i)) Z.sel.add(i); drawZ(); }
    else if (b.dataset.sn != null) supSet(b.dataset.sn);
    else if (a === 'nm') { const v = D.querySelector('#gp-nm').value.trim(); if (v) supSet(v); }
    else if (a === 'sv') {
      const old = X.cfg().sup ? cpy(X.cfg().sup) : null, n = supDiff().length, c = cpy(X.cfg()); c.sup = cpy(supNow()); c.teachers = [...new Set([...(c.teachers || []), ...Object.values(c.sup).filter(Boolean)])];
      LASTD = { text: `피아노 선생님 ${n}일 바꿈`, sup: old, kind: 'sup' }; Z.sup = null; X.commit({ up: [], del: [] }, c, '피아노 선생님을 바꿨어요'); supDesk(c); drawZ();
    } else if (a === 'go' && Z.P && !Z.P.stop) {
      Z.busy = true; drawZ();
      try { // 달력을 새로 읽고, 누르는 순간의 시간표로 다시 계산해요
        const E = await calGet(), ev = E.find(e => e.id === Z.ev.id), P = ev && ev.d === Z.ev.d ? planMove(X.lessons(), E, ev, Z.to) : null;
        if (!P || JSON.stringify([P.notes, P.bad]) !== JSON.stringify([Z.P.notes, Z.P.bad])) { Z.E = E; Z.busy = false; if (P) { Z.ev = ev; Z.P = P; } else Z.ev = Z.to = Z.P = null; drawZ(); X.toast('그 사이 일정이 바뀌어서 다시 계산했어요. 확인하고 눌러 주세요.'); return; }
        const L = X.lessons(), find = id => L.find(l => l.id === id), inv = { up: [...P.up.map(l => find(l.id)), ...P.del.map(find)].filter(Boolean).map(cpy), del: P.up.filter(l => !find(l.id)).map(l => l.id) };
        const E2 = await calPut(P.evs); if (!E2) throw 0;
        if (P.up.length || P.del.length) X.commit({ up: P.up, del: P.del }, X.cfg(), `${evName(ev.t)} 날짜를 바꿨어요`); else X.toast(`${evName(ev.t)} 날짜를 바꿨어요`);
        LASTD = { kind: 'lec', text: P.notes[0], inv, evs: P.old }; if (Z) Object.assign(Z, { E: E2, ev: null, to: null, P: null, busy: false }); drawZ(); D.querySelector('.gb').scrollTop = 0;
      } catch (e) { if (Z) { Z.busy = false; drawZ(); } X.toast('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
    } else if (a === 'undo' && LASTD) {
      const u = LASTD;
      if (u.kind === 'fix') { LASTD = null; X.commit(u.inv, X.cfg(), '원래대로 되돌렸어요'); drawZ(); return; }
      if (u.kind === 'sup') { const c = cpy(X.cfg()); if (u.sup) c.sup = u.sup; else delete c.sup; LASTD = null; Z.sup = null; X.commit({ up: [], del: [] }, c, '피아노 선생님을 원래대로 되돌렸어요'); supDesk(c); drawZ(); return; }
      Z.busy = true; drawZ(); const E2 = await calPut(u.evs).catch(() => null); if (!Z) return; Z.busy = false;
      if (!E2) { drawZ(); X.toast('되돌리지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return; }
      LASTD = null; Z.E = E2; if (u.inv.up.length || u.inv.del.length) X.commit(u.inv, X.cfg(), '원래 날짜로 되돌렸어요'); else X.toast('원래 날짜로 되돌렸어요'); drawZ();
    }
  }
  /* ctx: lessons() cfg() me() commit(ch, cfg, msg) toast(t) show(name)? api{jp,post,key()}? */
  function open(ctx, name) { if (!D) build(); X = ctx; Q = null; Z = null; if (name) start(name); else drawList(); if (!D.open) D.showModal(); }
  return { CAMPS, regroup, wksOf, dateOf, isoOf, offDays, open, openDay, mismatch, fixAll, planMove, wkEv, plan, planLec, lecEv, lines, nowEar, isOpen: () => !!(D && D.open), close: () => { if (D && D.open) D.close(); LAST = null; LASTD = null; Z = null; } };
})();
