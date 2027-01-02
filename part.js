/* 엘뮤 2027 겨울 캠프 · 인원 관리 (관리자만)
   사이트(board.html)와 앱(app/admin.html)이 같이 써요. 학생이 캠프에 오는 주와 날을 체크로 정해요.
   체크를 끄면 그날 수업에서 그 학생만 빠지고, 빠진 배정은 학생 정보(off)에 적어 뒀다가 다시 켜면 되살려요.
   off = { d: 쉬는 날짜, on: 수업은 없지만 오는 날짜, k: 빠진 배정(날짜는 k[].d), a: d 가운데 출석표의 ‘예정된 불참’ 때문에 저절로 쉬게 된 날 }. 선생님용에는 서버가 이 정보를 보내지 않아요.
   캠프에서 빼기(planOut): 모든 수업과 학생 명단에서 그 학생을 빼요. 출석표 명단은 학생 명단을 따라가서 같이 없어져요. 적어 둔 출석 기록은 지우지 않아요.
   요일마다 되는 시간(planTime): 못 오는 시간의 수업에서 빼고, 피아노는 되는 시간의 빈 방으로 옮겨요. 정한 시간은 따로 저장하지 않고 그때 한 번 시간표에 맞춰요. 바꾼 기록(h)에만 남아요.
   출석표와 잇기(fromMarks, watch): ‘예정된 불참’이면 그날 낮 수업(청음·특강·피아노)에서 빼고, 표시가 없어지면 되살려요. 저녁·토요일 수업은 그대로 둬요.
   거꾸로 인원 관리에서 쉬는 날로 저장하면 출석표의 빈칸에 ‘예정된 불참’을 적어요(setMarks). 이미 누른 출석·지각·결석은 바꾸지 않아요. */
window.ElmuPart = (() => {
  'use strict';
  const G = window.ElmuGrp, { CAMPS, regroup, wksOf, dateOf, isoOf } = G, DAYEND = 960, DN = ['월', '화', '수', '목', '금', '토', '일'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0'), fmt = m => `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`, cpy = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), sleep = ms => new Promise(r => setTimeout(r, ms));
  const isPia = l => l.sub === '피아노 연습', over = (a, b) => a.s < b.e && b.s < a.e;
  const dt = i => { const [y, m, d] = i.split('-').map(Number); return new Date(y, m - 1, d); }, md = i => { const x = dt(i); return `${x.getMonth() + 1}/${x.getDate()}`; }, mdw = i => `${md(i)}(${DN[(dt(i).getDay() + 6) % 7]})`;
  const nm = l => [l.sub === '그룹 청음' ? '청음' : l.sub, isPia(l) ? '' : l.lv].filter(Boolean).join(' '), full = x => `${nm(x)} ${fmt(x.s)}–${fmt(x.e)}${x.rm ? ' · ' + x.rm : ''}${x.tc ? ' · ' + x.tc : ''}`;
  const recOf = (cfg, n) => { const o = ((cfg.students || []).find(s => s.n === n) || {}).off || {}; return { d: (o.d || []).slice(), on: (o.on || []).slice(), k: cpy(o.k || []), a: (o.a || []).slice() }; };
  const isDay = o => +o.e <= DAYEND; // 낮 수업 (청음·특강·피아노)

  // 수업을 날짜별로 풀기
  const spread = L => L.flatMap(l => wksOf(l).map(w => ({ l, c: +l.c, w, d: +l.d, i: isoOf(dateOf(+l.c, w, +l.d)), s: +l.s, e: +l.e, rm: l.rm || '', st: (l.st || []).slice(), ch: false })));
  // 캠프 일정에서 주와 날짜를 만들어요. 수업이 있는 날만 나오고, 수업이 아직 하나도 없는 주는 월~금이 나와요
  function weeks(L, cfg, n) {
    const O = spread(L), R = recOf(cfg, n), by = new Map(); O.forEach(o => { if (!by.has(o.i)) by.set(o.i, []); by.get(o.i).push(o); });
    const rec = new Set([...R.d, ...R.on, ...R.k.flatMap(k => k.d)]), out = [];
    Object.keys(CAMPS).map(Number).sort((a, b) => dateOf(a, 1, 0) - dateOf(b, 1, 0)).forEach(c => { for (let w = 1; w <= CAMPS[c].weeks; w++) {
      const all = [0, 1, 2, 3, 4, 5, 6].map(d => ({ d, i: isoOf(dateOf(c, w, d)) })), some = all.some(x => by.has(x.i));
      const days = all.filter(x => by.has(x.i) || rec.has(x.i) || (!some && x.d < 5)).map(({ i }) => {
        const A = by.get(i) || [], off = R.d.includes(i), on = R.on.includes(i), auto = off && R.a.includes(i), has = A.filter(o => o.st.includes(n) && !(auto && !isDay(o))).length;
        return { i, has, off, auto, st: !off && (has > 0 || on), extra: off && has > 0, left: off ? 0 : R.k.filter(k => k.d.includes(i)).length, opt: !off && !on && !has && !(!some || A.some(o => o.e <= DAYEND)) };
      });
      out.push({ no: out.length + 1, days });
    } });
    return out;
  }
  const sigK = k => JSON.stringify([k.sub, k.lv, k.s, k.e, k.rm, k.tc, k.p || 0, k.v || 0, k.o || 0]);
  const pack = K => { const m = new Map(); K.filter(k => k.d.length).forEach(k => { const g = sigK(k); if (m.has(g)) m.get(g).d.push(...k.d); else m.set(g, { ...k, d: k.d.slice() }); }); return [...m.values()].map(k => ({ ...k, d: [...new Set(k.d)].sort() })); };

  /* 바꾸기 계획. want = Map(날짜 → true 오는 날 | false 쉬는 날). 여기 없는 날짜는 건드리지 않아요 */
  function plan(L, cfg, n, want, opt = {}) { // opt.auto: 출석표의 ‘예정된 불참’ 때문에 빼는 것 (낮 수업만)
    const occ = spread(L), R = recOf(cfg, n), fresh = new Set(), out = { rem: [], add: [], fail: [], notes: [], none: [], offs: [], ons: [] };
    const at = i => occ.filter(o => o.i === i && !o.gone), D = [...want.keys()].sort(), d = new Set(R.d), on = new Set(R.on), au = new Set(R.a); let K = R.k;
    const take = i => { const T = K.filter(k => k.d.includes(i)); K = K.map(k => ({ ...k, d: k.d.filter(x => x !== i) })).filter(k => k.d.length); return T.map(k => ({ ...k, d: [i] })); };
    D.filter(i => !want.get(i)).forEach(i => {
      const A = at(i), M = A.filter(o => o.st.includes(n) && !(opt.auto && !isDay(o))), old = take(i); out.offs.push(i); if (!opt.auto) au.delete(i); else if (!d.has(i)) au.add(i); d.add(i); on.delete(i);
      const now = M.map(o => {
        const { id, c, d: _d, s, e, w, x, st, by, at: _a, sub, lv, rm, tc, g, ...rest } = o.l; Object.keys(rest).forEach(k => { if (rest[k] === '' || rest[k] == null) delete rest[k]; });
        const k = { sub: sub || '', lv: lv || '', s: o.s, e: o.e, rm: o.rm, tc: tc || '', d: [i] };
        if (isPia(o.l) && o.st.length === 1) k.p = 1; if (A.some(z => z !== o && over(z, o) && (z.st.includes(n) || (o.rm && z.rm === o.rm)))) k.v = 1; if (Object.keys(rest).length) k.o = rest;
        return k;
      });
      M.forEach(o => { out.rem.push({ ...o.l, s: o.s, e: o.e, rm: o.rm, i }); o.st = o.st.filter(x => x !== n); o.ch = true; if (isPia(o.l) && !o.st.length) o.gone = true; });
      const same = new Set(now.map(k => [k.sub, k.lv, k.s, k.e].join('|'))); K.push(...old.filter(k => !same.has([k.sub, k.lv, k.s, k.e].join('|'))), ...now);
    });
    D.filter(i => want.get(i)).forEach(i => {
      const back = new Set(), T = take(i).sort((a, b) => (a.sub === '피아노 연습') - (b.sub === '피아노 연습') || a.s - b.s); if (d.has(i)) out.ons.push(i); else if (!T.length) out.ons.push(i);
      const blank = d.has(i) && !T.length && at(i).length && !at(i).some(o => o.e <= DAYEND); d.delete(i); au.delete(i); if (blank) { on.delete(i); return; } // 저녁·토요일 수업만 있는 날에 원래 수업이 없던 학생
      T.forEach(k => {
        const no = why => { out.fail.push({ ...k, i, why }); K.push(k); }, A = at(i), clash = x => A.find(o => o !== x && o.st.includes(n) && over(o, x) && !(k.v && back.has(o)));
        const C = A.filter(o => o.l.sub === k.sub && (o.l.lv || '') === k.lv && !!o.l.ot === !!(k.o && k.o.ot)), exact = C.find(o => o.s === k.s && o.e === k.e && o.rm === k.rm && (o.l.tc || '') === k.tc);
        if (C.some(o => o.st.includes(n) && o.s === k.s && o.e === k.e)) return; // 이미 들어 있어요
        const pia = k.sub === '피아노 연습'; let o = pia ? (k.p ? null : exact) : exact || C.slice().sort((a, b) => Math.abs(a.s - k.s) - Math.abs(b.s - k.s))[0];
        if (!pia && !o) return no('그날 이 수업이 없어졌어요');
        if (o && o.st.includes(n)) return;
        const x = clash(o || k); if (x) return no(`${nm(x.l)} ${fmt(x.s)}–${fmt(x.e)} 수업과 시간이 겹쳐요`);
        if (!o) {
          const r = k.rm && A.find(z => z.rm === k.rm && over(z, k) && !(k.v && back.has(z)));
          if (r) return no(r.st.length ? `${k.rm}를 ${r.st.slice(0, 3).join(', ')}${r.st.length > 3 ? ` 외 ${r.st.length - 3}명` : ''} 학생이 쓰고 있어요` : `${k.rm}에 다른 수업(${nm(r.l)})이 있어요`);
          if (k.rm && (cfg.rooms || []).length && !cfg.rooms.includes(k.rm) && !L.some(l => l.rm === k.rm)) return no(`${k.rm}이 강의실 목록에서 없어졌어요`);
          const pos = posOf(i), l = { m: '', g: '', ...(k.o || {}), id: uid(), c: pos.c, d: pos.d, s: k.s, e: k.e, sub: k.sub, lv: k.lv, tc: k.tc, rm: k.rm, st: [] }; fresh.add(l);
          o = { l, c: pos.c, w: pos.w, d: pos.d, i, s: k.s, e: k.e, rm: k.rm, st: [], ch: true }; occ.push(o);
        } else if (o !== exact) out.notes.push(`${nm(k)} ${mdw(i)}: 그 사이 바뀐 대로 들어가요 (${fmt(o.s)}–${fmt(o.e)}${o.rm ? ' · ' + o.rm : ''}${o.l.tc ? ' · ' + o.l.tc : ''})`);
        o.st = [...o.st, n]; o.ch = true; back.add(o); out.add.push({ ...o.l, s: o.s, e: o.e, rm: o.rm, i });
      });
      if (at(i).some(o => o.st.includes(n))) on.delete(i); else { on.add(i); if (!T.length) out.none.push(i); }
    });
    const Z = regroup(occ, fresh, () => true); out.up = Z.up; out.del = Z.del;
    const off = {}; if (d.size) off.d = [...d].sort(); if (on.size) off.on = [...on].sort(); K = pack(K); if (K.length) off.k = K; if (au.size) off.a = [...au].sort(); out.off = Object.keys(off).length ? off : null;
    const next = L.filter(l => !out.del.includes(l.id)).map(l => out.up.find(u => u.id === l.id) || l).concat(out.up.filter(u => !L.some(l => l.id === u.id)));
    out.next = next; out.ok = check(L, next, n, new Set(D)); out.any = D.length > 0;
    return out;
  }
  // 캠프에서 빼기: 모든 수업에서 그 학생만 빼요. 혼자 쓰던 피아노 자리는 비워요
  function planOut(L, cfg, n) {
    const M = L.filter(l => (l.st || []).includes(n)), one = l => isPia(l) && l.st.every(x => x === n), i = (cfg.students || []).findIndex(s => s.n === n);
    return { up: M.filter(l => !one(l)).map(l => ({ ...l, st: l.st.filter(x => x !== n) })), del: M.filter(one).map(l => l.id), rem: spread(M).map(o => ({ ...o.l, s: o.s, e: o.e, rm: o.rm, i: o.i })), rec: i < 0 ? null : cpy(cfg.students[i]), at: i };
  }
  /* 요일마다 되는 시간. tm = { day: { 요일(0=월): 'x' 못 옴 | 'b750' 12:30까지 | 'a750' 12:30부터 }, wk: Set(고른 주) }. 지난 날과 이미 쉬는 날은 건드리지 않아요 */
  function planTime(L, cfg, n, tm) {
    const D = weeks(L, cfg, n).filter((w, k) => tm.wk.has(k)).flatMap(w => w.days).filter(x => x.i >= isoOf(new Date())), v = x => tm.day[(dt(x.i).getDay() + 6) % 7] || '';
    const want = new Map(D.filter(x => v(x) === 'x' && (!x.off || x.extra)).map(x => [x.i, false])), P = plan(L, cfg, n, want); if (!want.size) P.off = JSON.parse(offJ(cfg, n));
    const lim = new Map(D.filter(x => /^[ab]/.test(v(x)) && !x.off).map(x => [x.i, v(x)[0] === 'b' ? [0, +v(x).slice(1)] : [+v(x).slice(1), 1440]]));
    const occ = spread(P.next), fresh = new Set(), rem = P.rem.slice(), mv = [], lost = [], day = new Map(), base = {}, cnt = {}, grp = new Map();
    occ.forEach(o => { if (!day.has(o.i)) day.set(o.i, []); day.get(o.i).push(o); if (isPia(o.l)) { (base[o.c] = base[o.c] || new Map()).set(o.s + '-' + o.e, [o.s, o.e]); if (o.rm) { cnt[o.c] = cnt[o.c] || {}; cnt[o.c][o.rm] = (cnt[o.c][o.rm] || 0) + 1; } } });
    const out = occ.filter(o => lim.has(o.i) && o.st.includes(n) && (o.s < lim.get(o.i)[0] || o.e > lim.get(o.i)[1])), rec = o => ({ ...o.l, s: o.s, e: o.e, rm: o.rm, i: o.i });
    out.forEach(o => { o.st = o.st.filter(x => x !== n); o.ch = true; if (!isPia(o.l)) { rem.push(rec(o)); return; } if (!o.st.length) o.gone = true; const k = o.l.id + '|' + o.d; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(o); });
    // 피아노: 같은 요일은 되도록 여러 주를 같은 시간과 방으로, 안 되면 날마다 따로
    const free = (o, s, e, rm) => s >= lim.get(o.i)[0] && e <= lim.get(o.i)[1] && !day.get(o.i).some(z => !z.gone && z.s < e && s < z.e && (z.st.includes(n) || z.rm === rm));
    const place = G => {
      const { c, s, rm } = G[0], today = new Set(G.flatMap(o => day.get(o.i)).filter(z => isPia(z.l)).map(z => z.rm)), C = cnt[c] || {}, R = Object.keys(C).sort((a, b) => (b === rm) - (a === rm) || today.has(b) - today.has(a) || C[b] - C[a] || a.localeCompare(b, 'ko', { numeric: true }));
      for (const [a, b] of [...base[c].values()].sort((x, y) => Math.abs(x[0] - s) - Math.abs(y[0] - s) || x[0] - y[0])) for (const q of R) if (G.every(o => free(o, a, b, q))) return [a, b, q]; return null;
    };
    const put = (G, [a, b, q]) => G.forEach(o => {
      mv.push({ i: o.i, t: `피아노 ${fmt(o.s)}${o.rm ? ' ' + o.rm : ''} → ${fmt(a)} ${q}` }); if (o.gone) { Object.assign(o, { s: a, e: b, rm: q, st: [n], gone: false }); return; }
      const l = { ...o.l, id: uid(), s: a, e: b, rm: q, st: [n] }, z = { ...o, l, s: a, e: b, rm: q, st: [n], ch: true }; fresh.add(l); occ.push(z); day.get(o.i).push(z); // 여럿이 쓰던 자리에서는 이 학생만 옮겨요
    });
    [...grp.values()].forEach(G => { const t = place(G); if (t) { put(G, t); return; } G.forEach(o => { const u = place([o]); if (u) put([o], u); else lost.push(rec(o)); }); });
    const Z = regroup(occ, fresh, () => true), had = new Map(L.map(l => [l.id, JSON.stringify(l)])), next = P.next.filter(l => !Z.del.includes(l.id)).map(l => Z.up.find(u => u.id === l.id) || l).concat(Z.up.filter(u => !P.next.some(l => l.id === u.id))), ids = new Set(next.map(l => l.id));
    const up = next.filter(l => had.get(l.id) !== JSON.stringify(l)), del = L.filter(l => !ids.has(l.id)).map(l => l.id), bare = [...new Set(out.map(o => o.i))].filter(i => !day.get(i).some(o => !o.gone && o.st.includes(n))).sort();
    return { ...P, rem, mv, lost, bare, up, del, next, ok: P.ok && check(L, next, n, new Set([...want.keys(), ...lim.keys()])), any: !!(up.length || del.length || P.offs.length) };
  }
  // 저장 전에 한 번 더: 다른 학생과 고르지 않은 날은 하나도 달라지면 안 돼요
  function check(A, B, n, D) {
    const f = L => spread(L).map(o => { const hit = D.has(o.i), st = o.st.filter(x => !hit || x !== n).sort(); return hit && !st.length && isPia(o.l) ? '' : JSON.stringify([o.i, o.s, o.e, o.l.sub, o.l.lv || '', o.l.tc || '', o.rm, o.l.m || '', st]); }).filter(Boolean).sort().join('\n');
    return f(A) === f(B) && new Set(B.map(l => l.id)).size === B.length;
  }
  function posOf(i) { for (const c of Object.keys(CAMPS).map(Number)) for (let w = 1; w <= CAMPS[c].weeks; w++) for (let d = 0; d < 7; d++) if (isoOf(dateOf(c, w, d)) === i) return { c, w, d }; return null; }
  function withOff(cfg, n, off) { const c = cpy(cfg); let s = (c.students = c.students || []).find(x => x.n === n); if (!s) c.students.push(s = { n, t: '', lv: '', m: '' }); if (off) s.off = off; else delete s.off; return c; }
  /* 출석표의 ‘예정된 불참’에 시간표를 맞추는 계획. marks = [[날짜, 이름, 표시], …], 오늘부터만 봐요.
     여러 관리자 화면이 함께 계산해도 똑같은 결과가 나오게, 새로 생기는 수업의 id 는 내용으로 만들어요 */
  function fromMarks(L0, cfg0, marks, t0 = isoOf(new Date())) {
    const N = new Map(), day = new Map(), out = { any: false, off: [], on: [], fail: [], up: [], del: [], cfg: cfg0 }; let L = L0, cfg = cfg0;
    (marks || []).forEach(([i, n, v]) => { if (v === 'N' && i >= t0 && posOf(i)) { if (!N.has(n)) N.set(n, new Set()); N.get(n).add(i); } });
    spread(L0).forEach(o => { if (isDay(o)) o.st.forEach(n => { if (N.has(n) && N.get(n).has(o.i)) { if (!day.has(n)) day.set(n, new Set()); day.get(n).add(o.i); } }); });
    const auto = (cfg0.students || []).filter(s => s.off && (s.off.a || []).length).map(s => s.n);
    [...new Set([...day.keys(), ...auto])].sort().forEach(n => {
      const want = new Map([...(day.get(n) || [])].map(i => [i, false])); recOf(cfg, n).a.forEach(i => { if (i >= t0 && !(N.get(n) && N.get(n).has(i))) want.set(i, true); });
      if (!want.size) return; const P = plan(L, cfg, n, want, { auto: 1 }); if (!P.ok) return;
      L = P.next; cfg = withOff(cfg, n, P.off); const s = cfg.students.find(x => x.n === n), T = new Date(), A = P.offs.slice().sort(), B = P.ons.slice().sort();
      if (A.length) out.off.push({ n, d: A }); if (B.length) out.on.push({ n, d: B }); P.fail.forEach(f => out.fail.push({ n, ...f }));
      s.h = [...(s.h || []), { a: `${isoOf(T)} ${pad(T.getHours())}:${pad(T.getMinutes())}`, b: '출석표', t: [A.length ? `예정된 불참 ${A.map(md).join(', ')} 빠짐` : '', B.length ? `${B.map(md).join(', ')} 다시 넣음` : ''].filter(Boolean).join(' · ') }].slice(-5);
    });
    if (!out.off.length && !out.on.length) return out;
    const was = new Map(L0.map(l => [l.id, JSON.stringify(l)])), now = new Set(L.map(l => l.id));
    L.forEach(l => { if (was.has(l.id)) { if (was.get(l.id) !== JSON.stringify(l)) out.up.push(l); return; }
      let h = 2166136261; for (const c of JSON.stringify([+l.c, +l.d, +l.s, +l.e, l.sub, l.lv || '', l.tc || '', l.rm || '', +l.w || 0, (l.x || []).map(Number).sort()])) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
      let id = 'n' + h.toString(36); while (now.has(id)) id += 'b'; now.add(id); out.up.push({ ...l, id }); });
    out.del = L0.filter(l => !L.some(x => x.id === l.id)).map(l => l.id); out.cfg = cfg; out.any = true;
    const say = A => A.slice(0, 2).map(x => `${x.n} ${x.d.length > 3 ? `${md(x.d[0])}~${md(x.d[x.d.length - 1])} ${x.d.length}일` : x.d.map(md).join('·')}`).join(', ') + (A.length > 2 ? ` 외 ${A.length - 2}명` : '');
    out.text = [out.off.length ? `예정된 불참 ${say(out.off)}: 시간표에서 뺐어요` : '', out.on.length ? `${say(out.on)}: 시간표에 다시 넣었어요` : '', out.fail.length ? `자리가 차서 못 넣은 수업 ${out.fail.length}개는 인원 관리에서 확인해 주세요` : ''].filter(Boolean).join(' · ');
    return out;
  }
  /* 관리자 화면이 열려 있는 동안 1분마다, 그리고 출석표에서 저장할 때마다 맞춰요.
     c: ready() 지금 바꿔도 되는지, jp, key(), poll() 최신 시간표 받기, lessons(), cfg(), commit({up,del}, cfg, 말) */
  function watch(c) {
    let on = false, again = 0, rev = '', marks = null;
    const read = async () => { const r = await c.jp({ action: 'atRead', key: c.key(), rev }); if (!r.ok) return null; if (!r.same) { rev = r.rev; marks = r.marks || []; } return marks; };
    const run = async () => {
      if (on || busy || !c.ready()) return; on = true;
      try {
        const m = await read(); if (!m || !fromMarks(c.lessons(), c.cfg(), m).any) return;
        await c.poll(); if (busy || !c.ready()) return; // 저장 바로 앞에서 최신 시간표로 다시 계산해요
        const P = fromMarks(c.lessons(), c.cfg(), m); if (P.any) c.commit({ up: P.up, del: P.del }, P.cfg, P.text);
      } catch (e) {} finally { on = false; }
    };
    const soon = t => { clearTimeout(again); again = setTimeout(run, t + Math.random() * 2000); }; // 같은 브라우저의 다른 화면과 겹치지 않게 조금씩 어긋나요
    setInterval(run, 60000); soon(4000); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(1500); });
    try { const b = new BroadcastChannel('elmu-at'); b.onmessage = () => soon(2000); } catch (e) {}
    return { run };
  }
  // 출석표만 열어 둔 관리자 화면에서 한 번 맞추기. 저장했으면 알려 줄 말을 돌려줘요
  async function syncOnce({ jp, post, key }) {
    const a = await jp({ action: 'atRead', key }), t = a.ok && await jp({ action: 'tbRead', key }); if (!t || !t.ok || t.role !== 'admin' || !t.cfg) return '';
    const P = fromMarks(t.lessons || [], t.cfg, a.marks); if (!P.any) return '';
    for (let i = 0; i < P.up.length || !i; i += 150) await post({ action: 'tbSave', key, name: '관리자', ops: JSON.stringify({ up: P.up.slice(i, i + 150), del: i ? [] : P.del, cfg: i ? undefined : P.cfg }) });
    for (let k = 0; k < 6; k++) { await new Promise(r => setTimeout(r, k ? 1500 : 800)); const r = await jp({ action: 'tbRead', key }), I = new Set((r.lessons || []).map(l => l.id)); if (r.ok && P.up.every(l => I.has(l.id)) && !P.del.some(x => I.has(x))) return P.text; }
    return '';
  }
  /* 인원 관리에서 정한 날을 출석표에도 맞춰요. 쉬는 날(off)은 빈칸에만 ‘예정된 불참’을 적고, 오는 날(on)은 그 표시를 지워요 (안 지우면 다시 빠져요).
     적은 뒤 다시 읽어 확인해요. → { mk 적은 날, clr 지운 날, bad 확인하지 못함 } */
  const wkday = A => A.filter(i => dt(i).getDay() % 6); // 출석표에는 월~금만 있어요
  const readMarks = async n => { const r = await X.api.jp({ action: 'atRead', key: X.api.key() }); if (!r.ok || !r.marks) throw new Error('at'); return new Map(r.marks.filter(x => x[1] === n).map(x => [x[0], x[2]])); };
  async function setMarks(n, off, on) {
    const z = { mk: [], clr: [], bad: false }; if (!X.api || !(off.length + on.length)) return z;
    try {
      let m = await readMarks(n); z.mk = wkday(off).filter(i => !m.get(i)); z.clr = on.filter(i => m.get(i) === 'N');
      const left = () => [...z.mk.filter(i => !m.get(i)).map(d => ({ d, n, v: 'N' })), ...z.clr.filter(i => m.get(i) === 'N').map(d => ({ d, n, v: '' }))];
      for (let go = 0; go < 2 && left().length; go++) {
        try { await X.api.post({ action: 'atSave', key: X.api.key(), name: X.me() || '관리자', ops: JSON.stringify(left()) }); } catch (e) {}
        for (let t = 0; t < 4 && left().length; t++) { await sleep((t ? 1500 : 800) * WAIT); try { m = await readMarks(n); } catch (e) {} }
      }
      z.bad = left().length > 0;
    } catch (e) { z.bad = true; }
    return z;
  }
  // 시간표 파일이나 사진으로 넣을 때: 쉬는 날의 그 학생만 빼고 넣어요
  function strip(L, cfg) {
    const off = {}, au = {}; (cfg.students || []).forEach(s => { if (s.off && s.off.d) { off[s.n] = new Set(s.off.d); au[s.n] = new Set(s.off.a || []); } }); if (!Object.keys(off).length) return L;
    return L.flatMap(l => {
      const m = new Map(); spread([l]).forEach(o => { const st = o.st.filter(n => !(off[n] && off[n].has(o.i) && !(au[n].has(o.i) && !isDay(o)))), k = st.join('|'); if (!m.has(k)) m.set(k, { st, ws: [] }); m.get(k).ws.push(o.w); });
      if (m.size === 1 && [...m.values()][0].st.length === (l.st || []).length) return [l];
      return [...m.values()].filter(v => v.st.length || !isPia(l)).map((v, i) => { const r = { ...l, id: i ? uid() : l.id, st: v.st }; delete r.w; delete r.x; const x = Array.from({ length: CAMPS[l.c].weeks }, (_, j) => j + 1).filter(w => !v.ws.includes(w)); if (l.w) r.w = l.w; else if (x.length) r.x = x; return r; });
    });
  }

  // ---------- 저장: 한 번에 보내고, 서버에서 다시 읽어 확인해요. 덜 저장됐으면 원래대로 돌려놔요 ----------
  const key = l => JSON.stringify([+l.c, +l.d, +l.s, +l.e, l.sub || '', l.lv || '', l.tc || '', l.rm || '', l.m || '', +l.w || 0, (l.x || []).map(Number).sort(), l.st || []]);
  const offJ = (cfg, n) => JSON.stringify(((cfg && cfg.students || []).find(s => s.n === n) || {}).off || null);
  const read = async () => { const r = await X.api.jp({ action: 'tbRead', key: X.api.key() }); if (!r.ok || r.role !== 'admin' || !r.cfg) throw new Error('role'); return r; };
  const send = (ops) => X.api.post({ action: 'tbSave', key: X.api.key(), name: X.me() || '관리자', ops: JSON.stringify(ops) });
  // T = 학생 정보에서 바꾸는 것: set 바꾸기, back 원래대로, ok 바뀌었는지, old 원래 그대로인지
  const offT = (r0, n, off) => { const o0 = ((r0.cfg.students || []).find(s => s.n === n) || {}).off || null; return { set: c => withOff(c, n, off), back: c => withOff(c, n, o0), ok: c => offJ(c, n) === JSON.stringify(off || null), old: c => offJ(c, n) === JSON.stringify(o0) }; };
  // 쉬는 날(off)과 바꾼 기록(h)을 같이 바꿀 때
  const recT = (r0, n, off, h) => {
    const get = c => (c.students || []).find(s => s.n === n) || {}, s0 = get(r0.cfg), o0 = s0.off || null, h0 = s0.h || null, J = x => JSON.stringify(x && x.length !== 0 ? x : null);
    const put = (c, o, k) => { const d = withOff(c, n, o), s = get(d); if (k && k.length) s.h = cpy(k); else delete s.h; return d; }, is = (c, o, k) => offJ(c, n) === JSON.stringify(o || null) && J(get(c).h) === J(k);
    return { set: c => put(c, off, h), back: c => put(c, o0, h0), ok: c => is(c, off, h), old: c => is(c, o0, h0) };
  };
  const inList = (c, n) => (c.students || []).some(s => s.n === n), listT = (n, rec, at, out) => { // 학생 명단에서 빼기(out) · 다시 넣기
    const no = c => ({ ...cpy(c), students: cpy(c.students || []).filter(s => s.n !== n) }), yes = c => { const d = no(c); if (rec) d.students.splice(at, 0, cpy(rec)); return d; }, gone = c => !inList(c, n), here = c => !rec || inList(c, n);
    return out ? { set: no, back: yes, ok: gone, old: here } : { set: yes, back: no, ok: here, old: gone };
  };
  async function commit(r0, up, del, T) { // → { r } 저장됨 | { why } 저장 안 됨
    const cfg = T.set(r0.cfg), was = new Map(r0.lessons.map(l => [l.id, l])), ops = { up, del, cfg };
    if (JSON.stringify(cfg).length > 390000) return { why: '저장할 내용이 너무 많아요. 바뀐 것은 없어요.' }; if (up.length > 800) return { why: '한 번에 바꾸는 수업이 너무 많아요. 몇 주씩 나눠서 저장해 주세요.' };
    const look = r => { const m = new Map(r.lessons.map(l => [l.id, l])), a = up.map(l => m.has(l.id) && key(m.get(l.id)) === key(l)), b = del.map(id => !m.has(id)), c = T.ok(r.cfg); return { m, all: a.every(Boolean) && b.every(Boolean) && c, clean: up.every(l => was.has(l.id) ? m.has(l.id) && key(m.get(l.id)) === key(was.get(l.id)) : !m.has(l.id)) && del.every(id => m.has(id)) && T.old(r.cfg), a, b, c }; };
    let last = null;
    for (let go = 0; go < 2; go++) {
      try { await send(ops); } catch (e) {}
      for (let t = 0; t < 5; t++) { await sleep((t ? 1500 : 800) * WAIT); try { last = await read(); } catch (e) { continue; } if (look(last).all) return { r: last }; }
    }
    if (last && look(last).clean) return { r: last, why: '저장되지 않았어요. 바뀐 것은 없어요. 잠시 뒤 다시 눌러 주세요.' };
    if (last) { // 일부만 바뀌었어요: 우리가 바꾼 것만 원래대로
      const z = look(last), back = { up: [...up.filter((l, i) => z.a[i] && was.has(l.id)).map(l => was.get(l.id)), ...del.filter((id, i) => z.b[i]).map(id => was.get(id))].filter(Boolean), del: up.filter((l, i) => z.a[i] && !was.has(l.id)).map(l => l.id), cfg: T.back(last.cfg) };
      for (let go = 0; go < 2; go++) { try { await send(back); } catch (e) {} for (let t = 0; t < 4; t++) { await sleep((t ? 1500 : 800) * WAIT); try { last = await read(); } catch (e) { continue; } if (look(last).clean) return { r: last, why: '저장하다가 문제가 생겨서 모두 원래대로 돌려놨어요. 잠시 뒤 다시 해 주세요.' }; } }
    }
    return { why: '연결이 끊겨서 저장됐는지 확인하지 못했어요. 화면을 새로 열어 시간표를 확인해 주세요.' };
  }
  let WAIT = 1;

  // ---------- 화면 ----------
  const CSS = `#pm{border:0;padding:0;border-radius:20px;width:min(94vw,560px);height:88vh;max-height:88vh;color:#16324a;background:#fff;box-shadow:0 20px 60px rgb(10 40 70/.35);font-size:15px;line-height:1.5;word-break:keep-all;overflow:hidden}
#pm[open]{display:flex;flex-direction:column}#pm::backdrop{background:rgb(15 40 60/.45)}#pm *{box-sizing:border-box;min-width:0}
#pm button{font:inherit;color:inherit;cursor:pointer;min-height:44px;border:1px solid #c9dae7;background:#fff;border-radius:12px;padding:0 14px;font-weight:700;touch-action:manipulation}#pm button:disabled{opacity:.45;cursor:default}
#pm button:focus-visible,#pm input:focus-visible{outline:2px solid #1e5b8c;outline-offset:2px}
#pm .ph{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:16px 18px 10px}#pm h2{margin:0;flex:1;font-size:21px;font-weight:800;letter-spacing:-.02em}#pm .ph button{border:0;padding:0 6px;color:#5c7386;font-size:14.5px}
#pm .pb{flex:1 1 auto;min-height:0;overflow:auto;padding:0 18px 18px;-webkit-overflow-scrolling:touch}#pm .pf{flex:0 0 auto;display:flex;gap:8px;border-top:1px solid #d5e2ec;padding:12px 18px calc(12px + env(safe-area-inset-bottom))}
#pm .pf button{min-height:50px;font-size:16px}#pm .go{flex:1;background:#1e5b8c;border-color:#1e5b8c;color:#fff}#pm p{margin:0;color:#5c7386}#pm h3{margin:16px 0 4px;font-size:15px;font-weight:800;color:#1e5b8c}#pm h3.r{color:#c8102e}#pm .rd{color:#c8102e}#pm .go.rd{background:#c8102e;border-color:#c8102e;color:#fff}
#pm .q{width:100%;font:inherit;font-size:16px;border:1px solid #c9dae7;border-radius:12px;padding:0 14px;min-height:46px;color:inherit;background:#fff}#pm .ns{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#pm .ns button{background:#edf5fb;border-color:transparent;padding:0 12px;border-radius:10px}#pm .ns small{font-weight:500;color:#5c7386;margin-left:5px;font-size:12.5px}
#pm .two{display:flex;gap:8px;margin:0 0 10px}#pm .two button{flex:1}#pm .two button[aria-pressed=true]{background:#1e5b8c;border-color:#1e5b8c;color:#fff}#pm .wk{flex-wrap:wrap}#pm .wk button{flex:1 0 30%;padding:5px 4px;line-height:1.3}#pm .wk small{display:block;font-weight:500;font-size:12px;opacity:.8}#pm select{font:inherit;font-size:16px;color:inherit;margin-left:auto;min-height:44px;max-width:70%;border:1px solid #c9dae7;border-radius:10px;background:#fff;padding:0 8px}#pm .nl{display:block;min-height:0;padding:0;margin:14px 0 6px;font-weight:800;color:#1e5b8c}#pm .pw{border:1px solid #d5e2ec;border-radius:14px;margin-top:8px;overflow:hidden}#pm .wr{display:flex;align-items:center}#pm label{display:flex;align-items:center;gap:12px;flex:1;min-height:50px;padding:0 14px;cursor:pointer}#pm label b{font-weight:700}#pm label small{color:#5c7386;font-size:13px;margin-left:auto;text-align:right}
#pm input[type=checkbox]{width:22px;height:22px;flex:0 0 22px;margin:0;accent-color:#1e5b8c}#pm .wr button{border:0;min-height:50px;width:52px;padding:0;color:#1e5b8c;background:none}#pm .ds{background:#f5f9fc;border-top:1px solid #e3ecf3}#pm .ds label{padding-left:30px;min-height:46px}#pm .ch{background:#fff6df}#pm .lk{opacity:.5}
#pm ul{margin:0;padding-left:18px}#pm li{margin:3px 0}#pm li small{color:#5c7386}#pm .ms{flex:0 0 auto;background:#16324a;color:#fff;border-radius:12px;padding:10px 14px;margin:8px 18px calc(12px + env(safe-area-inset-bottom));font-weight:600}#pm .un{display:flex;align-items:center;gap:10px;background:#e3f1fc;border-radius:12px;padding:8px 8px 8px 14px;margin:0 0 12px}#pm .un span{flex:1;font-weight:600}
@media (max-width:560px){#pm{width:100%;max-width:none;margin:auto 0 0;border-radius:22px 22px 0 0;height:92vh;height:92dvh;max-height:none}}`;
  let D = null, X = null, Q = null, N = null, LAST = null, ADD = null, busy = false, find = ''; // N = 새로 넣는 사람 { k: 'st' | 'tc', n, t }
  const TG = ['예비고3·N수생', '초등~고2'];
  const names = () => [...new Set([...(X.cfg().students || []).map(s => s.n), ...X.lessons().flatMap(l => l.st || [])])].sort((a, b) => a.localeCompare(b, 'ko'));
  const today = () => isoOf(new Date()), lock = x => x.i < today(), eff = x => Q.want.has(x.i) ? Q.want.get(x.i) : x.st;
  const set = (x, v) => { if (lock(x)) return; if (v === x.st && !(x.extra && !v) && !(x.opt && !v) && !(v && x.left && Q.retry)) Q.want.delete(x.i); else Q.want.set(x.i, v); };
  const wkSt = w => { const A = w.days.filter(x => !x.opt || Q.want.has(x.i)), B = A.length ? A : w.days, k = B.filter(eff).length; return k === 0 ? 0 : k === B.length ? 2 : 1; };
  const setWk = (w, v) => w.days.forEach(x => { if (v && x.opt) { Q.want.delete(x.i); return; } if (!v && x.off && !x.extra) { Q.want.delete(x.i); return; } set(x, v); });
  function build() {
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    D = document.createElement('dialog'); D.id = 'pm'; D.setAttribute('aria-label', '인원 관리'); document.body.appendChild(D);
    D.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
    D.addEventListener('click', e => { const b = e.target.closest('button'); if (b) click(b); });
    D.addEventListener('keydown', e => { if (e.target.id === 'pm-n' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!busy && N && N.n.trim()) saveNew(); } });
    D.addEventListener('input', e => { if (e.target.id === 'pm-n') { N.n = e.target.value; D.querySelector('[data-a=new]').disabled = busy || !N.n.trim(); } else if (e.target.classList.contains('q')) { find = e.target.value; drawNames(); } });
    D.addEventListener('change', e => { const t = e.target; if (busy || !Q) return; if (t.dataset.td) { if (t.value) Q.tm.day[t.dataset.td] = t.value; else delete Q.tm.day[t.dataset.td]; draw(); } else if (t.dataset.d) { const x = Q.W.flatMap(w => w.days).find(y => y.i === t.dataset.d); if (x.opt && Q.want.get(x.i)) Q.want.delete(x.i); else set(x, t.checked); draw(); } else if (t.dataset.w) { const w = Q.W[+t.dataset.w]; setWk(w, wkSt(w) !== 2); if (wkSt(w) === 0 && t.checked && w.days.every(x => x.opt)) w.days.forEach(x => set(x, true)); draw(); } });
  }
  // 창 뒤의 알림은 가려져서 창 안에 보여 줘요
  function say(t) { const o = D.querySelector('.ms'); if (o) o.remove(); D.querySelector('.pb').insertAdjacentHTML('afterend', `<div class="ms" role="status">${esc(t)}</div>`); }
  const undoBar = () => ADD ? `<div class="un"><span>${esc(ADD.text)}</span><button type="button" data-a="undonew"${busy ? ' disabled' : ''}>되돌리기</button></div>` : LAST ? `<div class="un"><span>${esc(LAST.text)}</span><button type="button" data-a="undo"${busy ? ' disabled' : ''}>되돌리기</button></div>` : '';
  function drawNames() {
    const f = find.replace(/\s/g, ''), A = names().filter(n => n.replace(/\s/g, '').includes(f)), off = {}; (X.cfg().students || []).forEach(s => { if (s.off && s.off.d) off[s.n] = s.off.d.length; });
    D.querySelector('.ns').innerHTML = A.map(n => `<button type="button" data-n="${esc(n)}">${esc(n)}${off[n] ? `<small>${off[n]}일 쉼</small>` : ''}</button>`).join('') || '<p>찾는 이름이 없어요.</p>';
  }
  // ---------- 새 학생 · 새 선생님 ----------
  function drawNew() {
    const st = N.k === 'st', T = (X.cfg().teachers || []).slice().sort((a, b) => a.localeCompare(b, 'ko'));
    D.innerHTML = `<div class="ph"><button type="button" data-a="list"${busy ? ' disabled' : ''}>‹ 목록</button><h2>${st ? '새 학생' : '새 선생님'}</h2><button type="button" data-a="x"${busy ? ' disabled' : ''}>닫기</button></div><div class="pb">
<label class="nl" for="pm-n">이름</label><input class="q" id="pm-n" maxlength="20" autocomplete="off" placeholder="${st ? '학생 이름' : '선생님 이름'}" value="${esc(N.n)}">
${st ? `<p class="nl">구분</p><div class="two">${TG.map(t => `<button type="button" data-tg="${esc(t)}" aria-pressed="${N.t === t}">${esc(t)}</button>`).join('')}</div>` : `<p style="margin-top:12px">${T.length ? '지금 선생님: ' + esc(T.join(', ')) : ''}</p>`}</div>
<div class="pf"><button type="button" class="go" data-a="new"${busy || !N.n.trim() ? ' disabled' : ''}>${busy ? '저장하는 중…' : st ? '저장하고 수업 넣기' : '저장'}</button></div>`;
  }
  const cfgSave = async f => { // 최신 설정을 읽어서 f(cfg)만 바꾸고, 저장된 것을 다시 읽어 확인해요. f 가 글을 돌려주면 저장하지 않아요
    const r0 = X.api ? await read() : { lessons: X.lessons(), cfg: X.cfg() }, c = cpy(r0.cfg), why = f(c, r0.lessons); if (why) return { r: X.api ? r0 : null, why };
    if (!X.api) { X.commit({ up: [], del: [] }, c); return { done: 1 }; } const want = JSON.stringify([c.students.map(s => s.n), c.teachers]);
    for (let go = 0; go < 2; go++) { try { await send({ up: [], del: [], cfg: c }); } catch (e) {} for (let t = 0; t < 5; t++) { await sleep((t ? 1500 : 800) * WAIT); let r; try { r = await read(); } catch (e) { continue; } if (JSON.stringify([(r.cfg.students || []).map(s => s.n), r.cfg.teachers]) === want) return { r, done: 1 }; } }
    return { why: '연결이 끊겨서 저장됐는지 확인하지 못했어요. 화면을 새로 열어 확인해 주세요.' };
  };
  async function saveNew() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const st = N.k === 'st', n = (st ? N.n : N.n.replace(/\s*(선생님|쌤)\s*$/, '')).replace(/[,\n]/g, ' ').replace(/\s+/g, ' ').trim(), t = N.t; if (!n) return;
    const z = await hold(() => cfgSave((c, L) => {
      c.students = c.students || []; c.teachers = c.teachers || [];
      if (st) { if (c.students.some(s => s.n === n) || L.some(l => (l.st || []).includes(n))) return `‘${n}’ 학생이 이미 있어요. 같은 이름이면 ‘${n}2’처럼 적어 주세요.`; c.students.push({ n, t, lv: '', m: '' }); }
      else { if (c.teachers.includes(n)) return `‘${n}’ 선생님은 이미 있어요.`; c.teachers.push(n); }
    }));
    if (z.r) X.adopt(z.r); if (!z.done) { draw(); say(z.why); return; }
    ADD = { k: N.k, n, text: `${n} ${st ? '학생' : '선생님'}을 넣었어요` }; LAST = null; N = null; draw();
    if (st && X.classes) { D.close(); X.classes(n); } else say(st ? ADD.text : `${ADD.text}. 수업을 고칠 때 선생님 목록에 나와요.`);
  }
  async function undoNew() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const U = ADD, z = await hold(() => cfgSave((c, L) => { if (L.some(l => U.k === 'st' ? (l.st || []).includes(U.n) : l.tc === U.n)) return `${U.n} ${U.k === 'st' ? '학생은' : '선생님은'} 이미 수업에 들어 있어요. 수업에서 먼저 빼 주세요.`; if (U.k === 'st') c.students = c.students.filter(s => s.n !== U.n); else c.teachers = c.teachers.filter(x => x !== U.n); }));
    if (z.r) X.adopt(z.r); if (z.done) ADD = null; draw(); say(z.done ? '원래대로 되돌렸어요' : z.why);
  }
  // 쉬는 날인데 출석부가 빈칸인 날이 있을 때만 단추가 나와요 (예전에 쉬는 날로 해 둔 학생)
  const blank = () => { if (!Q.M || Q.want.size) return []; const R = recOf(X.cfg(), Q.n); return wkday(R.d).filter(i => !R.a.includes(i) && !Q.M.get(i)); };
  const markBtn = () => { const k = blank().length; return k ? `<div class="two"><button type="button" data-a="mark"${busy ? ' disabled' : ''}>${busy ? '표시하는 중…' : `쉬는 날 ${k}일을 출석부에 표시`}</button></div>` : ''; };
  async function lookMarks() { const q = Q; if (!X.api) return; try { const m = await readMarks(q.n); if (Q !== q) return; q.M = m; const b = D.querySelector('.bk'); if (b && !busy) b.innerHTML = markBtn(); } catch (e) {} }
  async function saveMarks() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const n = Q.n, A = blank(), z = await hold(async () => { const r = await read(), R = recOf(r.cfg, n); return { r, k: await setMarks(n, A.filter(i => R.d.includes(i) && !R.a.includes(i)), []) }; });
    if (z.r) X.adopt(z.r); const k = z.k;
    if (!k || k.bad) { draw(); say(z.why || '출석부에 표시하지 못했어요. 잠시 뒤 다시 눌러 주세요.'); lookMarks(); return; }
    if (k.mk.length) { ADD = null; LAST = { n, only: 1, clr: [], mk: k.mk, text: `${n} · 출석부에 ${k.mk.length}일 표시`, up: [], del: [], now: [], gone: [], off1: offJ(z.r.cfg, n) }; }
    Q = null; draw(); D.querySelector('.pb').scrollTop = 0; say(k.mk.length ? `${n} 학생의 쉬는 날 ${k.mk.length}일을 출석부에 표시했어요` : '출석부에 이미 표시되어 있어요');
  }
  function start(n) { Q = { n, want: new Map(), open: new Set(), W: weeks(X.lessons(), X.cfg(), n), retry: false, P: null, O: null, tm: null }; }
  function draw() {
    const old = D.querySelector('.pb'), y = old ? old.scrollTop : 0;
    if (N) { drawNew(); return; }
    if (!Q) {
      D.innerHTML = `<div class="ph"><h2>인원 관리</h2><button type="button" data-a="x"${busy ? ' disabled' : ''}>닫기</button></div><div class="pb">${undoBar()}<div class="two"><button type="button" data-a="addst">+ 새 학생</button><button type="button" data-a="addtc">+ 새 선생님</button></div><input class="q" type="search" placeholder="학생 이름 찾기" aria-label="학생 이름 찾기" value="${esc(find)}"><div class="ns"></div></div>`;
      drawNames(); return;
    }
    if (Q.P) { drawPlan(); return; } if (Q.O) { drawOut(); return; } if (Q.tm) { drawTime(); D.querySelector('.pb').scrollTop = y; return; }
    const ch = Q.want.size;
    D.innerHTML = `<div class="ph"><button type="button" data-a="list">‹ 목록</button><h2>${esc(Q.n)}</h2><button type="button" data-a="x">닫기</button></div><div class="pb"><div class="two"><button type="button" data-a="all">전체 선택</button><button type="button" data-a="no">전체 해제</button></div>
${Q.W.map((w, k) => { const o = Q.open.has(k), a = w.days[0], z = w.days[w.days.length - 1], s = w.days.filter(eff).length; return `<div class="pw"><div class="wr${w.days.some(x => Q.want.has(x.i)) ? ' ch' : ''}"><label class="${w.days.every(lock) ? 'lk' : ''}"><input type="checkbox" data-w="${k}"${wkSt(w) === 2 ? ' checked' : ''}${w.days.every(lock) ? ' disabled' : ''}><b>${w.no}주차 (${md(a.i)}~${md(z.i)})</b><small>${s ? s + '일' : ''}</small></label><button type="button" data-o="${k}" aria-expanded="${o}" aria-label="${w.no}주차 날짜 ${o ? '접기' : '펼치기'}">${o ? '▼' : '▶'}</button></div>${o ? `<div class="ds">${w.days.map(x => `<label class="${lock(x) ? 'lk' : ''}${Q.want.has(x.i) ? ' ch' : ''}"><input type="checkbox" data-d="${x.i}"${eff(x) ? ' checked' : ''}${lock(x) ? ' disabled' : ''}><b>${md(x.i)} ${DN[(dt(x.i).getDay() + 6) % 7]}요일</b><small>${lock(x) ? '지난 날' : x.left ? `못 되살린 수업 ${x.left}개` : x.has ? `수업 ${x.has}개` : x.auto ? '예정된 불참' : x.off ? '쉬는 날' : '수업 없음'}</small></label>`).join('')}</div>` : ''}</div>`; }).join('')}
${Q.W.some(w => w.days.some(x => x.left && !lock(x))) ? '<div class="two" style="margin-top:12px"><button type="button" data-a="retry">못 되살린 수업 다시 넣어 보기</button></div>' : ''}
<div class="two" style="margin-top:20px"><button type="button" data-a="tm"${ch ? ' disabled' : ''}>요일마다 되는 시간 정하기</button></div><div class="bk">${markBtn()}</div><div class="two"><button type="button" class="rd" data-a="out">캠프에서 빼기</button></div></div>
<div class="pf"><button type="button" data-a="cancel"${ch ? '' : ' disabled'}>취소</button><button type="button" class="go" data-a="see"${ch ? '' : ' disabled'}>${ch ? '변경 내용 확인' : '바꿀 날을 골라 주세요'}</button></div>`;
    Q.W.forEach((w, k) => { D.querySelector(`[data-w="${k}"]`).indeterminate = wkSt(w) === 1; }); D.querySelector('.pb').scrollTop = y;
  }
  const lines = A => { const m = new Map(); A.forEach(x => { const k = full(x) + (x.why ? '|' + x.why : ''); if (!m.has(k)) m.set(k, { t: full(x), why: x.why, d: [] }); m.get(k).d.push(x.i); }); return [...m.values()].map(v => ({ ...v, d: v.d.sort() })); };
  const face = P => JSON.stringify([lines(P.rem), lines(P.add), lines(P.fail), P.notes, P.offs, P.ons, mvs(P), lines(P.lost || []), P.bare]);
  const mvs = P => { const m = new Map(); (P.mv || []).forEach(x => { if (!m.has(x.t)) m.set(x.t, []); m.get(x.t).push(x.i); }); return [...m].map(([t, d]) => ({ t, d: d.sort() })); };
  // ---------- 요일마다 되는 시간 ----------
  const TMD = [0, 1, 2, 3, 4], tmTx = v => v === 'x' ? '못 옴' : `${fmt(+v.slice(1))}${v[0] === 'b' ? '까지' : '부터'}`;
  function tmText(tm) { // 월 못 옴 · 수·금 12:30까지 · 목 12:30부터 (1~6주차)
    const m = new Map(), w = [...tm.wk].sort().map(k => k + 1); TMD.forEach(d => { const v = tm.day[d]; if (v) m.set(v, [...(m.get(v) || []), DN[d]]); });
    return `${[...m].map(([v, d]) => `${d.join('·')} ${tmTx(v)}`).join(' · ')} (${w.length > 1 && w[w.length - 1] - w[0] === w.length - 1 ? `${w[0]}~${w[w.length - 1]}` : w.join('·')}주차)`;
  }
  const startTm = () => ({ day: {}, wk: new Set(Q.W.map((w, k) => w.days.some(x => !lock(x) && x.st) ? k : -1).filter(k => k >= 0)) });
  function drawTime() {
    const T = new Set(); X.lessons().forEach(l => { if (isDay(l) && +l.d < 5) { T.add(+l.s); T.add(+l.e); } }); const B = [...T].sort((a, b) => a - b).slice(1, -1), tm = Q.tm, go = tm.wk.size && TMD.some(d => tm.day[d]);
    const op = (v, t, d) => `<option value="${v}"${(tm.day[d] || '') === v ? ' selected' : ''}>${t}</option>`;
    D.innerHTML = `<div class="ph"><h2>${esc(Q.n)} · 되는 시간</h2></div><div class="pb">
${TMD.map(d => `<div class="pw${tm.day[d] ? ' ch' : ''}"><label><b>${DN[d]}요일</b><select data-td="${d}">${op('', '모두 가능 (그대로)', d)}${op('x', '못 옴', d)}${B.map(t => op('b' + t, tmTx('b' + t), d)).join('')}${B.map(t => op('a' + t, tmTx('a' + t), d)).join('')}</select></label></div>`).join('')}
<h3>언제 바꿀까요?</h3><div class="two wk">${Q.W.map((w, k) => `<button type="button" data-tw="${k}" aria-pressed="${tm.wk.has(k)}"${w.days.every(lock) ? ' disabled' : ''}>${w.no}주차<small>${md(w.days[0].i)}~${md(w.days[w.days.length - 1].i)}</small></button>`).join('')}</div></div>
<div class="pf"><button type="button" data-a="tmx">취소</button><button type="button" class="go" data-a="tmsee"${go ? '' : ' disabled'}>${go ? '변경 내용 확인' : tm.wk.size ? '요일마다 시간을 골라 주세요' : '바꿀 주를 골라 주세요'}</button></div>`;
  }
  function drawPlan() {
    const P = Q.P, ul = A => `<ul>${lines(A).map(x => `<li>${esc(x.t)} <small>${x.d.map(mdw).join(', ')}</small>${x.why ? `<br><b>${esc(x.why)}</b>` : ''}</li>`).join('')}</ul>`, days = A => `<p>${A.map(mdw).join(', ')}</p>`;
    D.innerHTML = `<div class="ph"><h2>${esc(Q.n)} · 변경 내용</h2></div><div class="pb">
${P.fail.length ? `<h3 class="r">되살릴 수 없는 수업</h3>${ul(P.fail)}<p>저장하면 이 수업만 빼고 들어가요. 다른 학생 시간표는 바꾸지 않아요.</p>` : ''}
${P.offs.length ? `<h3>쉬는 날로 바뀌어요 (${P.offs.length}일)</h3>${days(P.offs)}${X.api && wkday(P.offs).length ? '<p>출석부에도 ‘예정된 불참’으로 표시돼요.</p>' : ''}` : ''}${P.ons.length ? `<h3>오는 날로 바뀌어요 (${P.ons.length}일)</h3>${days(P.ons)}` : ''}
${(P.lost || []).length ? `<h3 class="r">옮길 자리가 없어서 빠지는 피아노</h3>${ul(P.lost)}` : ''}${(P.mv || []).length ? `<h3>옮기는 피아노</h3><ul>${mvs(P).map(x => `<li>${esc(x.t)} <small>${x.d.map(mdw).join(', ')}</small></li>`).join('')}</ul>` : ''}${(P.bare || []).length ? `<h3 class="r">남는 수업이 없는 날</h3>${days(P.bare)}` : ''}
${P.rem.length ? `<h3>빠지는 수업</h3>${ul(P.rem)}` : ''}${Q.tm && !P.any ? '<p>달라지는 것이 없어요.</p>' : ''}${P.add.length ? `<h3>다시 들어가는 수업</h3>${ul(P.add)}` : ''}${P.notes.length ? `<h3>확인해 주세요</h3><ul>${P.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
${P.none.length ? `<h3>되살릴 배정이 없는 날</h3>${days(P.none)}<p>수업은 ‘수업 넣기·바꾸기’에서 넣어 주세요.</p>` : ''}${P.ok ? '' : '<h3 class="r">안전하게 바꿀 수 없어서 저장을 막았어요</h3>'}</div>
<div class="pf"><button type="button" data-a="back"${busy ? ' disabled' : ''}>취소</button><button type="button" class="go" data-a="save"${busy || !P.ok || (Q.tm && !P.any) ? ' disabled' : ''}>${busy ? '저장하는 중…' : '저장'}</button></div>`;
  }
  // ---------- 캠프에서 빼기 ----------
  function drawOut() {
    const P = Q.O, old = new Set(P.rem.filter(lock).map(x => x.i)).size;
    D.innerHTML = `<div class="ph"><h2>${esc(Q.n)} · 캠프에서 빼기</h2></div><div class="pb">
${old ? `<h3 class="r">이미 지난 수업이 있어요 (${old}일)</h3><p>지난 수업에서도 빠지고 출석부에서도 안 보여요. 남은 날만 쉬게 하려면 취소하고 주 체크를 꺼 주세요.</p>` : ''}
<h3>이렇게 바뀌어요</h3><ul><li>학생 명단과 출석부에서 이름이 없어져요</li>${P.rem.length ? '' : '<li>들어 있는 수업은 없어요</li>'}</ul>
${P.rem.length ? `<h3>빠지는 수업</h3><ul>${lines(P.rem).map(x => `<li>${esc(x.t)} <small>${x.d.map(mdw).join(', ')}</small></li>`).join('')}</ul>` : ''}</div>
<div class="pf"><button type="button" data-a="back"${busy ? ' disabled' : ''}>취소</button><button type="button" class="go rd" data-a="outgo"${busy ? ' disabled' : ''}>${busy ? '저장하는 중…' : '캠프에서 빼기'}</button></div>`;
  }
  const faceO = P => JSON.stringify([lines(P.rem), !!P.rec]);
  async function saveOut() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const n = Q.n, seen = faceO(Q.O); let r0, P;
    const z = await hold(async () => {
      r0 = X.api ? await read() : { lessons: X.lessons(), cfg: X.cfg() }; P = planOut(r0.lessons, r0.cfg, n); // 누르는 순간의 시간표로 다시 계산
      if (faceO(P) !== seen) return { r: X.api ? r0 : null, again: 1 };
      const T = listT(n, P.rec, P.at, true); if (!X.api) { X.commit({ up: P.up, del: P.del }, T.set(r0.cfg)); return { done: 1 }; }
      const c = await commit(r0, P.up, P.del, T); return { ...c, done: !c.why };
    });
    if (z.r) X.adopt(z.r);
    if (z.again) { if (!P.rec && !P.rem.length) { Q = null; draw(); say(`${n} 학생은 이미 빠져 있어요`); return; } Q.O = P; draw(); say('그 사이 시간표가 바뀌어서 다시 계산했어요. 확인하고 눌러 주세요.'); return; }
    if (!z.done) { draw(); say(z.why); return; }
    const ids = new Set([...P.up.map(l => l.id), ...P.del]);
    ADD = null; LAST = { n, out: 1, rec: P.rec, at: P.at, text: `${n} · 캠프에서 뺌`, up: r0.lessons.filter(l => ids.has(l.id)).map(cpy), del: [], now: cpy(P.up), gone: P.del };
    Q = null; draw(); D.querySelector('.pb').scrollTop = 0; say(`${n} 학생을 캠프에서 뺐어요`);
  }
  const txt = P => [P.offs.length ? `${P.offs.length}일 쉼` : '', P.ons.length ? `${P.ons.length}일 다시 참여` : ''].filter(Boolean).join(', ') || '못 되살린 수업 다시 넣기';
  async function hold(f) { busy = true; X.hold(true); draw(); try { return await f(); } catch (e) { return { why: e.message === 'role' ? '관리자 비밀번호로 다시 들어와 주세요.' : '연결하지 못했어요. 바뀐 것은 없어요. 잠시 뒤 다시 눌러 주세요.' }; } finally { busy = false; X.hold(false); } }
  async function save() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const n = Q.n, want = Q.want, tm = Q.tm, seen = face(Q.P), calc = (L, cfg) => tm ? planTime(L, cfg, n, tm) : plan(L, cfg, n, want), d = new Date(), he = tm && { a: `${isoOf(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`, b: X.me() || '', t: tmText(tm) }; let r0, P;
    const z = await hold(async () => {
      r0 = X.api ? await read() : { lessons: X.lessons(), cfg: X.cfg() }; P = calc(r0.lessons, r0.cfg); // 누르는 순간의 시간표로 다시 계산
      if (face(P) !== seen || !P.ok) return { r: X.api ? r0 : null, again: 1 };
      const T = tm ? recT(r0, n, P.off, [...(((r0.cfg.students || []).find(s => s.n === n) || {}).h || []), he].slice(-5)) : offT(r0, n, P.off);
      if (!X.api) { X.commit({ up: P.up, del: P.del }, T.set(r0.cfg)); return { r: null, done: 1 }; }
      const c = await commit(r0, P.up, P.del, T); return { ...c, k: c.why ? null : await setMarks(n, P.offs, P.ons), done: !c.why };
    });
    if (z.r) X.adopt(z.r);
    if (z.again) { // 이미 그렇게 된 날은 빼고 다시 보여 줘요
      start(n); if (tm) { Q.tm = tm; Q.P = planTime(X.lessons(), X.cfg(), n, tm); } else Q.W.flatMap(w => w.days).forEach(x => { if (want.has(x.i) && (x.extra || x.left || want.get(x.i) !== x.st) && !(want.get(x.i) && x.opt)) Q.want.set(x.i, want.get(x.i)); });
      if (Q.want.size) Q.P = plan(X.lessons(), X.cfg(), n, Q.want); draw(); say(`그 사이 시간표가 바뀌어서 다시 계산했어요. 확인하고 ${Q.P ? '눌러' : '다시 골라'} 주세요.`); return;
    }
    if (!z.done) { draw(); say(z.why); return; }
    const was = new Map(r0.lessons.map(l => [l.id, l]));
    ADD = null; LAST = { n, clr: z.k ? z.k.clr : [], mk: z.k ? z.k.mk : [], he, text: `${n} · ${tm ? he.t : txt(P)}`, up: [...P.up.map(l => was.get(l.id)), ...P.del.map(id => was.get(id))].filter(Boolean).map(cpy), del: P.up.filter(l => !was.has(l.id)).map(l => l.id), now: cpy(P.up), gone: P.del, off0: JSON.parse(offJ(r0.cfg, n)), off1: JSON.stringify(P.off) };
    Q = null; draw(); D.querySelector('.pb').scrollTop = 0; say(z.k && z.k.bad ? NOAT : `${n} 학생을 저장했어요`);
  }
  const NOAT = '시간표는 저장했는데 출석부는 바꾸지 못했어요. 출석부에서 ‘예정된 불참’을 확인해 주세요.';
  async function undo() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const U = LAST, z = await hold(async () => {
      const r0 = X.api ? await read() : { lessons: X.lessons(), cfg: X.cfg() }, m = new Map(r0.lessons.map(l => [l.id, l]));
      if (!U.now.every(l => m.has(l.id) && key(m.get(l.id)) === key(l)) || U.gone.some(id => m.has(id)) || (U.out ? inList(r0.cfg, U.n) : offJ(r0.cfg, U.n) !== U.off1)) return { r: X.api ? r0 : null, stale: 1 };
      const T = U.out ? listT(U.n, U.rec, U.at, false) : U.he ? recT(r0, U.n, U.off0, (((r0.cfg.students || []).find(s => s.n === U.n) || {}).h || []).filter(x => x.a !== U.he.a || x.t !== U.he.t)) : offT(r0, U.n, U.off0);
      if (!X.api) { X.commit({ up: U.up, del: U.del }, T.set(r0.cfg)); return { done: 1 }; }
      const c = U.only ? { r: r0 } : await commit(r0, U.up, U.del, T); return { ...c, k: c.why || U.out ? null : await setMarks(U.n, U.clr, U.mk), done: !c.why };
    });
    if (z.r) X.adopt(z.r);
    if (z.stale || z.done) LAST = null; draw(); say(z.done ? z.k && z.k.bad ? NOAT : '원래대로 되돌렸어요' : z.stale ? `그 사이 시간표가 바뀌어서 한 번에 되돌릴 수 없어요. ${U.out ? '‘+ 새 학생’으로 다시 넣어 주세요.' : '학생을 눌러 체크로 바꿔 주세요.'}` : z.why);
  }
  function click(b) {
    if (busy) return; const a = b.dataset.a;
    if (a === 'x') D.close();
    else if (b.dataset.n) { start(b.dataset.n); draw(); D.querySelector('.pb').scrollTop = 0; lookMarks(); }
    else if (b.dataset.o) { const k = +b.dataset.o; Q.open.has(k) ? Q.open.delete(k) : Q.open.add(k); draw(); }
    else if (a === 'list') { Q = N = null; draw(); }
    else if (a === 'addst' || a === 'addtc') { N = { k: a.slice(3), n: '', t: '' }; draw(); D.querySelector('#pm-n').focus(); }
    else if (b.dataset.tg) { N.t = N.t === b.dataset.tg ? '' : b.dataset.tg; draw(); }
    else if (a === 'new') saveNew();
    else if (a === 'undonew') undoNew();
    else if (a === 'all' || a === 'no') { Q.W.forEach(w => setWk(w, a === 'all')); draw(); }
    else if (a === 'retry') { Q.retry = true; Q.W.forEach(w => w.days.forEach(x => { if (x.left && eff(x)) set(x, true); })); Q.retry = false; Q.P = plan(X.lessons(), X.cfg(), Q.n, Q.want); draw(); }
    else if (a === 'cancel') { Q.want.clear(); draw(); }
    else if (a === 'see') { Q.P = plan(X.lessons(), X.cfg(), Q.n, Q.want); draw(); D.querySelector('.pb').scrollTop = 0; }
    else if (a === 'back') { Q.P = Q.O = null; draw(); }
    else if (a === 'out') { Q.O = planOut(X.lessons(), X.cfg(), Q.n); draw(); D.querySelector('.pb').scrollTop = 0; }
    else if (a === 'outgo') saveOut();
    else if (a === 'tm') { Q.tm = startTm(); draw(); D.querySelector('.pb').scrollTop = 0; }
    else if (a === 'tmx') { Q.tm = null; draw(); }
    else if (b.dataset.tw) { const k = +b.dataset.tw; if (!Q.tm.wk.delete(k)) Q.tm.wk.add(k); draw(); }
    else if (a === 'tmsee') { Q.P = planTime(X.lessons(), X.cfg(), Q.n, Q.tm); draw(); D.querySelector('.pb').scrollTop = 0; }
    else if (a === 'mark') saveMarks();
    else if (a === 'save') save();
    else if (a === 'undo') undo();
  }
  /* ctx: lessons() cfg() me() api{jp,post,key()}|null idle() hold(b) adopt(r) commit(ch, cfg) classes(이름)? 새 학생을 넣은 뒤 수업 넣기로. as = 'st': 새 학생 화면부터 */
  function open(ctx, as) { if (!D) build(); X = ctx; Q = null; N = as ? { k: as, n: '', t: '' } : null; find = ''; draw(); if (!D.open) D.showModal(); if (N) D.querySelector('#pm-n').focus(); }
  return { open, plan, planOut, planTime, fromMarks, watch, syncOnce, weeks, strip, withOff, recOf, check, isOpen: () => !!(D && D.open), close: () => { if (D && D.open) D.close(); Q = N = null; LAST = ADD = null; }, _fast: () => { WAIT = .01; } };
})();
