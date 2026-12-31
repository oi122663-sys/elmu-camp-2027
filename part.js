/* 엘뮤 2027 겨울 캠프 · 인원 관리 (관리자만)
   사이트(board.html)와 앱(app/admin.html)이 같이 써요. 학생이 캠프에 오는 주와 날을 체크로 정해요.
   체크를 끄면 그날 수업에서 그 학생만 빠지고, 빠진 배정은 학생 정보(off)에 적어 뒀다가 다시 켜면 되살려요.
   off = { d: 쉬는 날짜, on: 수업은 없지만 오는 날짜, k: 빠진 배정(날짜는 k[].d) }. 선생님용에는 서버가 이 정보를 보내지 않아요. 출석 기록은 건드리지 않아요. */
window.ElmuPart = (() => {
  'use strict';
  const G = window.ElmuGrp, { CAMPS, regroup, wksOf, dateOf, isoOf } = G, DAYEND = 960, DN = ['월', '화', '수', '목', '금', '토', '일'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0'), fmt = m => `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`, cpy = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), sleep = ms => new Promise(r => setTimeout(r, ms));
  const isPia = l => l.sub === '피아노 연습', over = (a, b) => a.s < b.e && b.s < a.e;
  const dt = i => { const [y, m, d] = i.split('-').map(Number); return new Date(y, m - 1, d); }, md = i => { const x = dt(i); return `${x.getMonth() + 1}/${x.getDate()}`; }, mdw = i => `${md(i)}(${DN[(dt(i).getDay() + 6) % 7]})`;
  const nm = l => [l.sub === '그룹 청음' ? '청음' : l.sub, isPia(l) ? '' : l.lv].filter(Boolean).join(' '), full = x => `${nm(x)} ${fmt(x.s)}–${fmt(x.e)}${x.rm ? ' · ' + x.rm : ''}${x.tc ? ' · ' + x.tc : ''}`;
  const recOf = (cfg, n) => { const o = ((cfg.students || []).find(s => s.n === n) || {}).off || {}; return { d: (o.d || []).slice(), on: (o.on || []).slice(), k: cpy(o.k || []) }; };

  // 수업을 날짜별로 풀기
  const spread = L => L.flatMap(l => wksOf(l).map(w => ({ l, c: +l.c, w, d: +l.d, i: isoOf(dateOf(+l.c, w, +l.d)), s: +l.s, e: +l.e, rm: l.rm || '', st: (l.st || []).slice(), ch: false })));
  // 캠프 일정에서 주와 날짜를 만들어요. 수업이 있는 날만 나오고, 수업이 아직 하나도 없는 주는 월~금이 나와요
  function weeks(L, cfg, n) {
    const O = spread(L), R = recOf(cfg, n), by = new Map(); O.forEach(o => { if (!by.has(o.i)) by.set(o.i, []); by.get(o.i).push(o); });
    const rec = new Set([...R.d, ...R.on, ...R.k.flatMap(k => k.d)]), out = [];
    Object.keys(CAMPS).map(Number).sort((a, b) => dateOf(a, 1, 0) - dateOf(b, 1, 0)).forEach(c => { for (let w = 1; w <= CAMPS[c].weeks; w++) {
      const all = [0, 1, 2, 3, 4, 5, 6].map(d => ({ d, i: isoOf(dateOf(c, w, d)) })), some = all.some(x => by.has(x.i));
      const days = all.filter(x => by.has(x.i) || rec.has(x.i) || (!some && x.d < 5)).map(({ i }) => {
        const A = by.get(i) || [], has = A.filter(o => o.st.includes(n)).length, off = R.d.includes(i), on = R.on.includes(i);
        return { i, has, off, st: !off && (has > 0 || on), extra: off && has > 0, left: off ? 0 : R.k.filter(k => k.d.includes(i)).length, opt: !off && !on && !has && !(!some || A.some(o => o.e <= DAYEND)) };
      });
      out.push({ no: out.length + 1, days });
    } });
    return out;
  }
  const sigK = k => JSON.stringify([k.sub, k.lv, k.s, k.e, k.rm, k.tc, k.p || 0, k.v || 0, k.o || 0]);
  const pack = K => { const m = new Map(); K.filter(k => k.d.length).forEach(k => { const g = sigK(k); if (m.has(g)) m.get(g).d.push(...k.d); else m.set(g, { ...k, d: k.d.slice() }); }); return [...m.values()].map(k => ({ ...k, d: [...new Set(k.d)].sort() })); };

  /* 바꾸기 계획. want = Map(날짜 → true 오는 날 | false 쉬는 날). 여기 없는 날짜는 건드리지 않아요 */
  function plan(L, cfg, n, want) {
    const occ = spread(L), R = recOf(cfg, n), fresh = new Set(), out = { rem: [], add: [], fail: [], notes: [], none: [], offs: [], ons: [] };
    const at = i => occ.filter(o => o.i === i && !o.gone), D = [...want.keys()].sort(), d = new Set(R.d), on = new Set(R.on); let K = R.k;
    const take = i => { const T = K.filter(k => k.d.includes(i)); K = K.map(k => ({ ...k, d: k.d.filter(x => x !== i) })).filter(k => k.d.length); return T.map(k => ({ ...k, d: [i] })); };
    D.filter(i => !want.get(i)).forEach(i => {
      const A = at(i), M = A.filter(o => o.st.includes(n)), old = take(i); out.offs.push(i); d.add(i); on.delete(i);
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
      const blank = d.has(i) && !T.length && at(i).length && !at(i).some(o => o.e <= DAYEND); d.delete(i); if (blank) { on.delete(i); return; } // 저녁·토요일 수업만 있는 날에 원래 수업이 없던 학생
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
    const off = {}; if (d.size) off.d = [...d].sort(); if (on.size) off.on = [...on].sort(); K = pack(K); if (K.length) off.k = K; out.off = Object.keys(off).length ? off : null;
    const next = L.filter(l => !out.del.includes(l.id)).map(l => out.up.find(u => u.id === l.id) || l).concat(out.up.filter(u => !L.some(l => l.id === u.id)));
    out.ok = check(L, next, n, new Set(D)); out.any = D.length > 0;
    return out;
  }
  // 저장 전에 한 번 더: 다른 학생과 고르지 않은 날은 하나도 달라지면 안 돼요
  function check(A, B, n, D) {
    const f = L => spread(L).map(o => { const hit = D.has(o.i), st = o.st.filter(x => !hit || x !== n).sort(); return hit && !st.length && isPia(o.l) ? '' : JSON.stringify([o.i, o.s, o.e, o.l.sub, o.l.lv || '', o.l.tc || '', o.rm, o.l.m || '', st]); }).filter(Boolean).sort().join('\n');
    return f(A) === f(B) && new Set(B.map(l => l.id)).size === B.length;
  }
  function posOf(i) { for (const c of Object.keys(CAMPS).map(Number)) for (let w = 1; w <= CAMPS[c].weeks; w++) for (let d = 0; d < 7; d++) if (isoOf(dateOf(c, w, d)) === i) return { c, w, d }; return null; }
  function withOff(cfg, n, off) { const c = cpy(cfg); let s = (c.students = c.students || []).find(x => x.n === n); if (!s) c.students.push(s = { n, t: '', lv: '', m: '' }); if (off) s.off = off; else delete s.off; return c; }
  // 시간표 파일이나 사진으로 넣을 때: 쉬는 날의 그 학생만 빼고 넣어요
  function strip(L, cfg) {
    const off = {}; (cfg.students || []).forEach(s => { if (s.off && s.off.d) off[s.n] = new Set(s.off.d); }); if (!Object.keys(off).length) return L;
    return L.flatMap(l => {
      const m = new Map(); spread([l]).forEach(o => { const st = o.st.filter(n => !(off[n] && off[n].has(o.i))), k = st.join('|'); if (!m.has(k)) m.set(k, { st, ws: [] }); m.get(k).ws.push(o.w); });
      if (m.size === 1 && [...m.values()][0].st.length === (l.st || []).length) return [l];
      return [...m.values()].filter(v => v.st.length || !isPia(l)).map((v, i) => { const r = { ...l, id: i ? uid() : l.id, st: v.st }; delete r.w; delete r.x; const x = Array.from({ length: CAMPS[l.c].weeks }, (_, j) => j + 1).filter(w => !v.ws.includes(w)); if (l.w) r.w = l.w; else if (x.length) r.x = x; return r; });
    });
  }

  // ---------- 저장: 한 번에 보내고, 서버에서 다시 읽어 확인해요. 덜 저장됐으면 원래대로 돌려놔요 ----------
  const key = l => JSON.stringify([+l.c, +l.d, +l.s, +l.e, l.sub || '', l.lv || '', l.tc || '', l.rm || '', l.m || '', +l.w || 0, (l.x || []).map(Number).sort(), l.st || []]);
  const offJ = (cfg, n) => JSON.stringify(((cfg && cfg.students || []).find(s => s.n === n) || {}).off || null);
  const read = async () => { const r = await X.api.jp({ action: 'tbRead', key: X.api.key() }); if (!r.ok || r.role !== 'admin' || !r.cfg) throw new Error('role'); return r; };
  const send = (ops) => X.api.post({ action: 'tbSave', key: X.api.key(), name: X.me() || '관리자', ops: JSON.stringify(ops) });
  async function commit(r0, n, up, del, off) { // → { r } 저장됨 | { why } 저장 안 됨
    const cfg = withOff(r0.cfg, n, off), was = new Map(r0.lessons.map(l => [l.id, l])), ops = { up, del, cfg };
    if (JSON.stringify(cfg).length > 390000) return { why: '저장할 내용이 너무 많아요. 바뀐 것은 없어요.' }; if (up.length > 800) return { why: '한 번에 바꾸는 수업이 너무 많아요. 몇 주씩 나눠서 저장해 주세요.' };
    const look = r => { const m = new Map(r.lessons.map(l => [l.id, l])), a = up.map(l => m.has(l.id) && key(m.get(l.id)) === key(l)), b = del.map(id => !m.has(id)), c = offJ(r.cfg, n) === JSON.stringify(off || null); return { m, all: a.every(Boolean) && b.every(Boolean) && c, clean: up.every(l => was.has(l.id) ? m.has(l.id) && key(m.get(l.id)) === key(was.get(l.id)) : !m.has(l.id)) && del.every(id => m.has(id)) && offJ(r.cfg, n) === offJ(r0.cfg, n), a, b, c }; };
    let last = null;
    for (let go = 0; go < 2; go++) {
      try { await send(ops); } catch (e) {}
      for (let t = 0; t < 5; t++) { await sleep((t ? 1500 : 800) * WAIT); try { last = await read(); } catch (e) { continue; } if (look(last).all) return { r: last }; }
    }
    if (last && look(last).clean) return { r: last, why: '저장되지 않았어요. 바뀐 것은 없어요. 잠시 뒤 다시 눌러 주세요.' };
    if (last) { // 일부만 바뀌었어요: 우리가 바꾼 것만 원래대로
      const z = look(last), back = { up: [...up.filter((l, i) => z.a[i] && was.has(l.id)).map(l => was.get(l.id)), ...del.filter((id, i) => z.b[i]).map(id => was.get(id))].filter(Boolean), del: up.filter((l, i) => z.a[i] && !was.has(l.id)).map(l => l.id), cfg: withOff(last.cfg, n, ((r0.cfg.students || []).find(s => s.n === n) || {}).off || null) };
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
#pm .pf button{min-height:50px;font-size:16px}#pm .go{flex:1;background:#1e5b8c;border-color:#1e5b8c;color:#fff}#pm p{margin:0;color:#5c7386}#pm h3{margin:16px 0 4px;font-size:15px;font-weight:800;color:#1e5b8c}#pm h3.r{color:#c8102e}
#pm .q{width:100%;font:inherit;font-size:16px;border:1px solid #c9dae7;border-radius:12px;padding:0 14px;min-height:46px;color:inherit;background:#fff}#pm .ns{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#pm .ns button{background:#edf5fb;border-color:transparent;padding:0 12px;border-radius:10px}#pm .ns small{font-weight:500;color:#5c7386;margin-left:5px;font-size:12.5px}
#pm .two{display:flex;gap:8px;margin:0 0 10px}#pm .two button{flex:1}#pm .pw{border:1px solid #d5e2ec;border-radius:14px;margin-top:8px;overflow:hidden}#pm .wr{display:flex;align-items:center}#pm label{display:flex;align-items:center;gap:12px;flex:1;min-height:50px;padding:0 14px;cursor:pointer}#pm label b{font-weight:700}#pm label small{color:#5c7386;font-size:13px;margin-left:auto;text-align:right}
#pm input[type=checkbox]{width:22px;height:22px;flex:0 0 22px;margin:0;accent-color:#1e5b8c}#pm .wr button{border:0;min-height:50px;width:52px;padding:0;color:#1e5b8c;background:none}#pm .ds{background:#f5f9fc;border-top:1px solid #e3ecf3}#pm .ds label{padding-left:30px;min-height:46px}#pm .ch{background:#fff6df}#pm .lk{opacity:.5}
#pm ul{margin:0;padding-left:18px}#pm li{margin:3px 0}#pm li small{color:#5c7386}#pm .ms{flex:0 0 auto;background:#16324a;color:#fff;border-radius:12px;padding:10px 14px;margin:8px 18px calc(12px + env(safe-area-inset-bottom));font-weight:600}#pm .un{display:flex;align-items:center;gap:10px;background:#e3f1fc;border-radius:12px;padding:8px 8px 8px 14px;margin:0 0 12px}#pm .un span{flex:1;font-weight:600}
@media (max-width:560px){#pm{width:100%;max-width:none;margin:auto 0 0;border-radius:22px 22px 0 0;height:92vh;height:92dvh;max-height:none}}`;
  let D = null, X = null, Q = null, LAST = null, busy = false, find = '';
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
    D.addEventListener('input', e => { if (e.target.classList.contains('q')) { find = e.target.value; drawNames(); } });
    D.addEventListener('change', e => { const t = e.target; if (busy || !Q) return; if (t.dataset.d) { const x = Q.W.flatMap(w => w.days).find(y => y.i === t.dataset.d); if (x.opt && Q.want.get(x.i)) Q.want.delete(x.i); else set(x, t.checked); draw(); } else if (t.dataset.w) { const w = Q.W[+t.dataset.w]; setWk(w, wkSt(w) !== 2); if (wkSt(w) === 0 && t.checked && w.days.every(x => x.opt)) w.days.forEach(x => set(x, true)); draw(); } });
  }
  // 창 뒤의 알림은 가려져서 창 안에 보여 줘요
  function say(t) { const o = D.querySelector('.ms'); if (o) o.remove(); D.querySelector('.pb').insertAdjacentHTML('afterend', `<div class="ms" role="status">${esc(t)}</div>`); }
  const undoBar = () => LAST ? `<div class="un"><span>${esc(LAST.text)}</span><button type="button" data-a="undo"${busy ? ' disabled' : ''}>되돌리기</button></div>` : '';
  function drawNames() {
    const f = find.replace(/\s/g, ''), A = names().filter(n => n.replace(/\s/g, '').includes(f)), off = {}; (X.cfg().students || []).forEach(s => { if (s.off && s.off.d) off[s.n] = s.off.d.length; });
    D.querySelector('.ns').innerHTML = A.map(n => `<button type="button" data-n="${esc(n)}">${esc(n)}${off[n] ? `<small>${off[n]}일 쉼</small>` : ''}</button>`).join('') || '<p>찾는 이름이 없어요.</p>';
  }
  function start(n) { Q = { n, want: new Map(), open: new Set(), W: weeks(X.lessons(), X.cfg(), n), retry: false, P: null }; }
  function draw() {
    const old = D.querySelector('.pb'), y = old ? old.scrollTop : 0;
    if (!Q) {
      D.innerHTML = `<div class="ph"><h2>인원 관리</h2><button type="button" data-a="x"${busy ? ' disabled' : ''}>닫기</button></div><div class="pb">${undoBar()}<input class="q" type="search" placeholder="학생 이름 찾기" aria-label="학생 이름 찾기" value="${esc(find)}"><div class="ns"></div></div>`;
      drawNames(); return;
    }
    if (Q.P) { drawPlan(); return; }
    const ch = Q.want.size;
    D.innerHTML = `<div class="ph"><button type="button" data-a="list">‹ 목록</button><h2>${esc(Q.n)}</h2><button type="button" data-a="x">닫기</button></div><div class="pb"><div class="two"><button type="button" data-a="all">전체 선택</button><button type="button" data-a="no">전체 해제</button></div>
${Q.W.map((w, k) => { const o = Q.open.has(k), a = w.days[0], z = w.days[w.days.length - 1], s = w.days.filter(eff).length; return `<div class="pw"><div class="wr${w.days.some(x => Q.want.has(x.i)) ? ' ch' : ''}"><label class="${w.days.every(lock) ? 'lk' : ''}"><input type="checkbox" data-w="${k}"${wkSt(w) === 2 ? ' checked' : ''}${w.days.every(lock) ? ' disabled' : ''}><b>${w.no}주차 (${md(a.i)}~${md(z.i)})</b><small>${s ? s + '일' : ''}</small></label><button type="button" data-o="${k}" aria-expanded="${o}" aria-label="${w.no}주차 날짜 ${o ? '접기' : '펼치기'}">${o ? '▼' : '▶'}</button></div>${o ? `<div class="ds">${w.days.map(x => `<label class="${lock(x) ? 'lk' : ''}${Q.want.has(x.i) ? ' ch' : ''}"><input type="checkbox" data-d="${x.i}"${eff(x) ? ' checked' : ''}${lock(x) ? ' disabled' : ''}><b>${md(x.i)} ${DN[(dt(x.i).getDay() + 6) % 7]}요일</b><small>${lock(x) ? '지난 날' : x.left ? `못 되살린 수업 ${x.left}개` : x.has ? `수업 ${x.has}개` : x.off ? '쉬는 날' : '수업 없음'}</small></label>`).join('')}</div>` : ''}</div>`; }).join('')}
${Q.W.some(w => w.days.some(x => x.left && !lock(x))) ? '<div class="two" style="margin-top:12px"><button type="button" data-a="retry">못 되살린 수업 다시 넣어 보기</button></div>' : ''}</div>
<div class="pf"><button type="button" data-a="cancel"${ch ? '' : ' disabled'}>취소</button><button type="button" class="go" data-a="see"${ch ? '' : ' disabled'}>${ch ? '변경 내용 확인' : '바꿀 날을 골라 주세요'}</button></div>`;
    Q.W.forEach((w, k) => { D.querySelector(`[data-w="${k}"]`).indeterminate = wkSt(w) === 1; }); D.querySelector('.pb').scrollTop = y;
  }
  const lines = A => { const m = new Map(); A.forEach(x => { const k = full(x) + (x.why ? '|' + x.why : ''); if (!m.has(k)) m.set(k, { t: full(x), why: x.why, d: [] }); m.get(k).d.push(x.i); }); return [...m.values()].map(v => ({ ...v, d: v.d.sort() })); };
  const face = P => JSON.stringify([lines(P.rem), lines(P.add), lines(P.fail), P.notes, P.offs, P.ons]);
  function drawPlan() {
    const P = Q.P, ul = A => `<ul>${lines(A).map(x => `<li>${esc(x.t)} <small>${x.d.map(mdw).join(', ')}</small>${x.why ? `<br><b>${esc(x.why)}</b>` : ''}</li>`).join('')}</ul>`, days = A => `<p>${A.map(mdw).join(', ')}</p>`;
    D.innerHTML = `<div class="ph"><h2>${esc(Q.n)} · 변경 내용</h2></div><div class="pb">
${P.fail.length ? `<h3 class="r">되살릴 수 없는 수업</h3>${ul(P.fail)}<p>저장하면 이 수업만 빼고 들어가요. 다른 학생 시간표는 바꾸지 않아요.</p>` : ''}
${P.offs.length ? `<h3>쉬는 날로 바뀌어요 (${P.offs.length}일)</h3>${days(P.offs)}` : ''}${P.ons.length ? `<h3>오는 날로 바뀌어요 (${P.ons.length}일)</h3>${days(P.ons)}` : ''}
${P.rem.length ? `<h3>빠지는 수업</h3>${ul(P.rem)}` : ''}${P.add.length ? `<h3>다시 들어가는 수업</h3>${ul(P.add)}` : ''}${P.notes.length ? `<h3>확인해 주세요</h3><ul>${P.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
${P.none.length ? `<h3>되살릴 배정이 없는 날</h3>${days(P.none)}<p>수업은 ‘수업 넣기·바꾸기’에서 넣어 주세요.</p>` : ''}${P.ok ? '' : '<h3 class="r">안전하게 바꿀 수 없어서 저장을 막았어요</h3>'}</div>
<div class="pf"><button type="button" data-a="back"${busy ? ' disabled' : ''}>취소</button><button type="button" class="go" data-a="save"${busy || !P.ok ? ' disabled' : ''}>${busy ? '저장하는 중…' : '저장'}</button></div>`;
  }
  const txt = P => [P.offs.length ? `${P.offs.length}일 쉼` : '', P.ons.length ? `${P.ons.length}일 다시 참여` : ''].filter(Boolean).join(', ') || '못 되살린 수업 다시 넣기';
  async function hold(f) { busy = true; X.hold(true); draw(); try { return await f(); } catch (e) { return { why: e.message === 'role' ? '관리자 비밀번호로 다시 들어와 주세요.' : '연결하지 못했어요. 바뀐 것은 없어요. 잠시 뒤 다시 눌러 주세요.' }; } finally { busy = false; X.hold(false); } }
  async function save() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const n = Q.n, want = Q.want, seen = face(Q.P); let r0, P;
    const z = await hold(async () => {
      r0 = X.api ? await read() : { lessons: X.lessons(), cfg: X.cfg() }; P = plan(r0.lessons, r0.cfg, n, want); // 누르는 순간의 시간표로 다시 계산
      if (face(P) !== seen || !P.ok) return { r: X.api ? r0 : null, again: 1 };
      if (!X.api) { X.commit({ up: P.up, del: P.del }, withOff(r0.cfg, n, P.off)); return { r: null, done: 1 }; }
      const c = await commit(r0, n, P.up, P.del, P.off); return { ...c, done: !c.why };
    });
    if (z.r) X.adopt(z.r);
    if (z.again) { // 이미 그렇게 된 날은 빼고 다시 보여 줘요
      start(n); Q.W.flatMap(w => w.days).forEach(x => { if (want.has(x.i) && (x.extra || x.left || want.get(x.i) !== x.st) && !(want.get(x.i) && x.opt)) Q.want.set(x.i, want.get(x.i)); });
      if (Q.want.size) Q.P = plan(X.lessons(), X.cfg(), n, Q.want); draw(); say(`그 사이 시간표가 바뀌어서 다시 계산했어요. 확인하고 ${Q.P ? '눌러' : '다시 골라'} 주세요.`); return;
    }
    if (!z.done) { draw(); say(z.why); return; }
    const was = new Map(r0.lessons.map(l => [l.id, l]));
    LAST = { n, text: `${n} · ${txt(P)}`, up: [...P.up.map(l => was.get(l.id)), ...P.del.map(id => was.get(id))].filter(Boolean).map(cpy), del: P.up.filter(l => !was.has(l.id)).map(l => l.id), now: cpy(P.up), gone: P.del, off0: JSON.parse(offJ(r0.cfg, n)), off1: JSON.stringify(P.off) };
    Q = null; draw(); D.querySelector('.pb').scrollTop = 0; say(`${n} 학생을 저장했어요`);
  }
  async function undo() {
    if (!X.idle()) { say('다른 내용을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    const U = LAST, z = await hold(async () => {
      const r0 = X.api ? await read() : { lessons: X.lessons(), cfg: X.cfg() }, m = new Map(r0.lessons.map(l => [l.id, l]));
      if (!U.now.every(l => m.has(l.id) && key(m.get(l.id)) === key(l)) || U.gone.some(id => m.has(id)) || offJ(r0.cfg, U.n) !== U.off1) return { r: X.api ? r0 : null, stale: 1 };
      if (!X.api) { X.commit({ up: U.up, del: U.del }, withOff(r0.cfg, U.n, U.off0)); return { done: 1 }; }
      const c = await commit(r0, U.n, U.up, U.del, U.off0); return { ...c, done: !c.why };
    });
    if (z.r) X.adopt(z.r);
    if (z.stale || z.done) LAST = null; draw(); say(z.done ? '원래대로 되돌렸어요' : z.stale ? '그 사이 시간표가 바뀌어서 한 번에 되돌릴 수 없어요. 학생을 눌러 체크로 바꿔 주세요.' : z.why);
  }
  function click(b) {
    if (busy) return; const a = b.dataset.a;
    if (a === 'x') D.close();
    else if (b.dataset.n) { start(b.dataset.n); draw(); D.querySelector('.pb').scrollTop = 0; }
    else if (b.dataset.o) { const k = +b.dataset.o; Q.open.has(k) ? Q.open.delete(k) : Q.open.add(k); draw(); }
    else if (a === 'list') { Q = null; draw(); }
    else if (a === 'all' || a === 'no') { Q.W.forEach(w => setWk(w, a === 'all')); draw(); }
    else if (a === 'retry') { Q.retry = true; Q.W.forEach(w => w.days.forEach(x => { if (x.left && eff(x)) set(x, true); })); Q.retry = false; Q.P = plan(X.lessons(), X.cfg(), Q.n, Q.want); draw(); }
    else if (a === 'cancel') { Q.want.clear(); draw(); }
    else if (a === 'see') { Q.P = plan(X.lessons(), X.cfg(), Q.n, Q.want); draw(); D.querySelector('.pb').scrollTop = 0; }
    else if (a === 'back') { Q.P = null; draw(); }
    else if (a === 'save') save();
    else if (a === 'undo') undo();
  }
  /* ctx: lessons() cfg() me() api{jp,post,key()}|null idle() hold(b) adopt(r) commit(ch, cfg) */
  function open(ctx) { if (!D) build(); X = ctx; Q = null; find = ''; draw(); if (!D.open) D.showModal(); }
  return { open, plan, weeks, strip, withOff, recOf, check, isOpen: () => !!(D && D.open), close: () => { if (D && D.open) D.close(); Q = null; LAST = null; }, _fast: () => { WAIT = .01; } };
})();
