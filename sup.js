/* 엘뮤 2027 겨울 캠프 · 날짜별 피아노 선생님
   처음 명단은 여기 있고, 관리자가 바꾸면 시간표 설정(cfg.sup)에 저장된 명단을 써요. */
window.ElmuSup = (() => {
  'use strict';
  const CAMPS = { 1: { start: [2027, 0, 4], weeks: 4 }, 2: { start: [2027, 1, 15], weeks: 2 } };
  const R = '김리산', J = '김진우', C = '이채원';
  const FIRST = { 1: [[R, J, R, J, R], [J, R, J, R, J], [R, R, J, J, R], [C, J, C, R, J]], 2: [[R, J, R, J, R], [J, R, C, J, R]] };
  const pad = n => String(n).padStart(2, '0');
  const iso = (c, w, d) => { const [y, m, a] = CAMPS[c].start, x = new Date(y, m, a + (w - 1) * 7 + d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
  const DEF = {}; [1, 2].forEach(c => FIRST[c].forEach((W, i) => W.forEach((n, d) => { DEF[iso(c, i + 1, d)] = n; })));
  const map = cfg => (cfg && cfg.sup) || DEF;
  const on = (cfg, c, w, d) => map(cfg)[iso(c, w, d)] || '';
  const inWk = (l, w) => l.w ? +l.w === +w : !(l.x || []).map(Number).includes(+w);
  // 선생님별 화면에 보여 줄 줄 (저장하는 수업은 아니에요). 그날 피아노가 시작해서 끝나는 시간이에요
  let mL = null, mS = null, mR = [];
  function lessons(L, cfg) {
    if (mL === L && mS === map(cfg) && mR.n === L.length) return mR;
    const out = [];
    [1, 2].forEach(c => { const P = L.filter(l => +l.c === c && l.sub === '피아노 연습'); for (let w = 1; w <= CAMPS[c].weeks; w++) for (let d = 0; d < 5; d++) { const n = on(cfg, c, w, d), D = P.filter(l => +l.d === d && inWk(l, w)); if (n && D.length) out.push({ id: `sup-${c}-${w}-${d}`, c, w, d, s: Math.min(...D.map(l => +l.s)), e: Math.max(...D.map(l => +l.e)), sub: '피아노 연습', lv: '', tc: n, rm: '5층 연습실', st: [], m: '', sup: 1 }); } });
    mL = L; mS = map(cfg); mR = out; mR.n = L.length; return out;
  }
  return { map, on, iso, lessons, names: cfg => [...new Set(Object.values(map(cfg)).filter(Boolean))] };
})();
