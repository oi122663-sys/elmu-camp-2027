/* 엘뮤 2027 겨울 캠프 · 학생 한 명의 한 달 전체 일정 (보기 · 이미지 · 문자)
   사이트(board.html)와 앱(app/)이 같이 써요. 저장하는 것은 없어요. */
window.ElmuWhole = (() => {
  'use strict';
  const CAMPS = { 1: { start: [2027, 0, 4], weeks: 4 }, 2: { start: [2027, 1, 15], weeks: 2 } }, DN = ['월', '화', '수', '목', '금', '토'], PIA = '피아노 연습';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0'), fmt = m => `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`, md = x => `${x.getMonth() + 1}/${x.getDate()}`;
  const dateOf = (c, w, d) => { const [y, m, a] = CAMPS[c].start; return new Date(y, m, a + (w - 1) * 7 + d); };
  const inWk = (l, w) => l.w ? +l.w === w : !(l.x || []).map(Number).includes(w);
  const range = c => `${md(dateOf(c, 1, 0))} – ${md(dateOf(c, CAMPS[c].weeks, 4))}`;
  const name1 = l => l.sub === PIA ? '피아노' : l.sub === '그룹 청음' ? ('청음 ' + (l.lv || '')).trim() : l.sub === '특강' ? (l.lv || '특강') : /^(예비고3|초등)/.test(l.lv || '') ? l.sub : [l.sub, l.lv].filter(Boolean).join(' ');
  // 하루: 이어지는 같은 방 피아노는 한 줄로 묶어요
  function dayOf(L, n, c, w, d) {
    const out = []; L.filter(l => +l.c === +c && +l.d === d && (l.st || []).includes(n) && inWk(l, w)).sort((a, b) => a.s - b.s || a.e - b.e).forEach(l => {
      const p = out[out.length - 1]; if (p && p.l.sub === PIA && l.sub === PIA && p.e === +l.s && (p.l.rm || '') === (l.rm || '')) { p.e = +l.e; p.k++; return; } out.push({ l, s: +l.s, e: +l.e, k: 1 });
    }); return out;
  }
  const cols = (L, n, c) => L.some(l => +l.c === +c && +l.d === 5 && (l.st || []).includes(n)) ? 6 : 5;
  const each = (L, n, c) => { const N = cols(L, n, c); return Array.from({ length: CAMPS[c].weeks }, (_, i) => Array.from({ length: N }, (_, d) => ({ w: i + 1, d, x: dateOf(c, i + 1, d), O: dayOf(L, n, c, i + 1, d) }))); };
  const CSS = `.wh{padding:12px 8px 96px;display:grid;gap:10px;word-break:keep-all}.wh h3{margin:0 4px;font-size:18px;font-weight:800;color:#16324a}.wh h3 small{font-size:13px;font-weight:600;color:#5c6b78;margin-left:6px}
.wh .wg{display:grid;gap:3px}.wh .wd{background:#1e5b8c;color:#fff;font-size:13px;font-weight:700;text-align:center;border-radius:6px;padding:3px 0}
.wh .wc{font:inherit;color:#16324a;text-align:left;background:#fff;border:1px solid #d6e4ee;border-radius:9px;padding:4px 3px 5px;min-width:0;min-height:74px;display:flex;flex-direction:column;gap:3px;cursor:pointer;line-height:1.25;height:auto}.wh .wc:focus-visible{outline:2px solid #1e5b8c;outline-offset:1px}
.wh .wc>b{font-size:14px;font-weight:800;padding:0 2px}.wh .wc.no{background:#f4f8fb}.wh .wc.no>b{color:#9aa8b3;font-weight:600}.wh .wc.now{border:2px solid #1e5b8c}
.wh .wc span{display:block;border-radius:5px;padding:3px 3px 4px;background:var(--f);color:var(--t);font-size:11px;letter-spacing:-.03em;overflow-wrap:anywhere}.wh .wc span b{display:block;font-size:11.5px;font-weight:800}.wh .wc span small{display:block;font-size:10.5px;opacity:.85}.wh .wc i{display:none;font-style:normal}
.wh .wa{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.wh .we{margin:8px 4px;color:#5c6b78}
@media (min-width:640px){.wh{padding:14px 20px 40px}.wh .wg{gap:6px}.wh .wc{padding:7px;min-height:104px}.wh .wc span{padding:4px 7px 5px;font-size:13.5px;letter-spacing:-.01em}.wh .wc i{display:inline}.wh .wc span b{font-size:13.5px}.wh .wc span small{font-size:12px}}`;
  let css = false;
  /* o: { lessons, name, camp, col(과목) → [선, 바탕, 글자], roomL(방), title } */
  function html(o) {
    if (!css) { css = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
    const W = each(o.lessons, o.name, o.camp), N = W[0].length, t = new Date(); t.setHours(0, 0, 0, 0);
    const cell = z => `<button type="button" class="wc${z.O.length ? '' : ' no'}${+z.x === +t ? ' now' : ''}" data-wk="${z.w}" data-wd="${z.d}" aria-label="${md(z.x)} ${DN[z.d]}요일 ${esc(z.O.map(p => `${fmt(p.s)}–${fmt(p.e)} ${name1(p.l)}`).join(', ') || '수업 없음')}"><b>${z.x.getDate()}</b>${z.O.map(p => { const [, f, k] = o.col(p.l.sub); return `<span style="--f:${f};--t:${k}"><b>${fmt(p.s)}<i>–${fmt(p.e)}</i></b>${esc(name1(p.l))}${p.k > 1 ? ` ${p.k}타임` : ''}${p.l.rm ? `<small>${esc(p.l.rm)}</small>` : ''}</span>`; }).join('')}</button>`;
    return `<div class="wh"><h3>${o.camp}월 캠프<small>${range(o.camp)} · ${CAMPS[o.camp].weeks}주</small></h3>${W.some(r => r.some(z => z.O.length)) ? '' : '<p class="we">이 달에는 수업이 없어요.</p>'}<div class="wg" style="grid-template-columns:repeat(${N},minmax(0,1fr))">${DN.slice(0, N).map(d => `<div class="wd">${d}</div>`).join('')}${W.flat().map(cell).join('')}</div>${o.acts || ''}</div>`;
  }
  function text(o) {
    const R = each(o.lessons, o.name, o.camp).flat().filter(z => z.O.length);
    return [`${o.name} · ${o.camp}월 캠프 전체 일정 (${range(o.camp)})`, ...(R.length ? R.map(z => `\n${md(z.x)}(${DN[z.d]})\n` + z.O.map(p => `${fmt(p.s)}–${fmt(p.e)} ${name1(p.l)}${p.k > 1 ? ` ${p.k}타임` : ''}${p.l.rm ? ' · ' + o.roomL(p.l.rm) : ''}${p.l.tc ? ' · ' + p.l.tc : ''}`).join('\n')) : ['이 달에는 수업이 없어요.'])].join('\n');
  }
  // 이미지 한 장 (JPG)
  async function image(o) {
    const FN = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif', WD = 1200, M = 40, G = 8, P = 10, R = 2, rows = each(o.lessons, o.name, o.camp), N = rows[0].length, cw = (WD - M * 2 - G * (N - 1)) / N;
    const all = o.name + '월화수목금토캠프전체일정타임호방–·' + rows.flat().flatMap(z => z.O.map(p => name1(p.l) + p.l.rm + p.l.tc)).join('');
    try { await Promise.race([Promise.all([500, 700, 800].map(w => document.fonts.load(`${w} 20px ${FN}`, all))), new Promise(ok => setTimeout(ok, 5000))]); } catch (e) {}
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), F = (w, z) => { g.font = `${w} ${z}px ${FN}`; };
    const cut = (t, w) => { const out = []; let line = ''; for (const ch of String(t)) { if (g.measureText(line + ch).width > w && line) { const i = line.lastIndexOf(' '); if (i > 0 && ch !== ' ') { out.push(line.slice(0, i)); line = line.slice(i + 1) + ch; } else { out.push(line); line = ch.trim(); } } else line += ch; } if (line) out.push(line); return out; };
    const box = p => { F(700, 20); const a = cut(`${name1(p.l)}${p.k > 1 ? ` ${p.k}타임` : ''}`, cw - P * 2 - 16); F(500, 17); const b = cut([o.roomL(p.l.rm || ''), p.l.tc].filter(Boolean).join(' · '), cw - P * 2 - 16); return { p, a, b, h: 14 + 24 + a.length * 25 + b.length * 22 }; };
    const Z = rows.map(r => { const C = r.map(z => ({ z, B: z.O.map(box) })); return { C, h: Math.max(...C.map(c => 48 + c.B.reduce((a, b) => a + b.h + 6, 0) + 4), 90) }; });
    const TOP = 96, HD = 40, H = M + TOP + HD + G + Z.reduce((a, r) => a + r.h + G, 0) - G + M; cv.width = WD * R; cv.height = Math.round(H * R); g.scale(R, R);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.fillStyle = '#EDF5FB'; g.fillRect(0, 0, WD, H); g.textBaseline = 'top'; g.fillStyle = '#16324A'; F(800, 44); g.fillText(o.name, M, M - 4); const nw = g.measureText(o.name).width;
    g.fillStyle = '#1E5B8C'; F(700, 26); g.fillText(`${o.camp}월 캠프 전체 일정`, M + nw + 18, M + 13); g.textAlign = 'right'; g.fillStyle = '#5C6B78'; F(600, 21); g.fillText(`2027 엘뮤 작곡 캠프 · ${range(o.camp)}`, WD - M, M + 17);
    let y = M + TOP - 20; const X = i => M + i * (cw + G); g.textAlign = 'center';
    for (let i = 0; i < N; i++) { rr(X(i), y, cw, HD, 10); g.fillStyle = '#1E5B8C'; g.fill(); g.fillStyle = '#fff'; F(700, 21); g.fillText(DN[i], X(i) + cw / 2, y + 9); } y += HD + G; g.textAlign = 'left';
    Z.forEach(r => { r.C.forEach((c, i) => {
      rr(X(i), y, cw, r.h, 12); g.fillStyle = c.B.length ? '#fff' : '#F6FAFD'; g.fill(); g.strokeStyle = '#D6E4EE'; g.lineWidth = 1; g.stroke(); g.fillStyle = c.B.length ? '#16324A' : '#9AA8B3'; F(800, 25); g.fillText(md(c.z.x), X(i) + P + 2, y + 12); let t = y + 46;
      c.B.forEach(b => { const [, f, k] = o.col(b.p.l.sub); rr(X(i) + P, t, cw - P * 2, b.h, 8); g.fillStyle = f; g.fill(); g.fillStyle = k; let q = t + 8; F(800, 19); g.fillText(`${fmt(b.p.s)}–${fmt(b.p.e)}`, X(i) + P + 8, q); q += 24; F(700, 20); b.a.forEach(s => { g.fillText(s, X(i) + P + 8, q); q += 25; }); F(500, 17); b.b.forEach(s => { g.fillText(s, X(i) + P + 8, q); q += 22; }); t += b.h + 6; });
    }); y += r.h + G; });
    return new Promise(ok => cv.toBlob(ok, 'image/jpeg', .93));
  }
  return { html, text, image, CAMPS };
})();
