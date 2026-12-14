// 엘뮤 캠프 시간표 공용 도구: tool.html(시간표 만들기)과 index.html(내 시간표)이 함께 써요.
// 학생 한 명의 시간표 데이터(d) 모양:
// { n:이름, g:학년, grp:청음 그룹, camp:'1월 캠프 · 1/4–1/29',
//   rows:[{t:'9:30–10:30', cells:[{k:'p'|'e'|'v'|'', l:'피아노'} ×5]}],
//   sp:[{d:'1/13(화)', t:'2:00–4:00', l:'사보 특강'}] }
(function (g) {
  'use strict';
  const DAYS = ['월', '화', '수', '목', '금'];
  const KIND = {
    p: { bg: '#EEF3FB', bar: '#3D6CC0', name: '피아노 연습' },
    e: { bg: '#F1EFF8', bar: '#5B4B8A', name: '그룹 청음' },
    v: { bg: '#FBF3EA', bar: '#B5651D', name: '특강·정기반' },
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function css() {
    if (document.getElementById('tt-css')) return;
    const st = document.createElement('style');
    st.id = 'tt-css';
    st.textContent = `
.tt-week{display:grid;grid-template-columns:86px repeat(5,minmax(0,1fr));gap:6px;font-size:14px}
.tt-week .h{font-weight:700;text-align:center;padding:6px 0;color:var(--sub,#5f6470)}
.tt-week .t{font-family:'Outfit',sans-serif;font-size:13px;color:var(--sub,#5f6470);display:flex;align-items:center}
.tt-week .c{min-height:46px;border-radius:9px;padding:6px 9px;display:flex;align-items:center;font-weight:700;font-size:13.5px;line-height:1.3;border:1px dashed var(--line,#e3e5ea)}
.tt-week .c.k-p{background:#EEF3FB;border:0;border-left:3px solid #3D6CC0;color:#1f2328}
.tt-week .c.k-e{background:#F1EFF8;border:0;border-left:3px solid #5B4B8A;color:#1f2328}
.tt-week .c.k-v{background:#FBF3EA;border:0;border-left:3px solid #B5651D;color:#1f2328}
.tt-sp{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14.5px}
.tt-sp li{display:flex;gap:12px;flex-wrap:wrap}.tt-sp b{min-width:84px}.tt-sp span{color:var(--sub,#5f6470)}
.tt-key{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--sub,#5f6470);margin-top:10px}
.tt-key i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}
@media(max-width:560px){.tt-week{grid-template-columns:58px repeat(5,minmax(0,1fr));gap:4px}.tt-week .c{font-size:11.5px;padding:5px 5px;min-height:40px}.tt-week .t{font-size:11.5px}}`;
    document.head.appendChild(st);
  }

  function weekHTML(d) {
    css();
    let h = '<div class="tt-week"><span></span>' + DAYS.map(x => `<span class="h">${x}</span>`).join('');
    for (const r of d.rows) {
      h += `<span class="t">${esc(r.t)}</span>`;
      for (const c of r.cells) h += `<span class="c${c.k ? ' k-' + c.k : ''}">${esc(c.l || '')}</span>`;
    }
    h += '</div>';
    h += '<div class="tt-key">' + Object.values(KIND).map(k => `<span><i style="background:${k.bar}"></i>${k.name}</span>`).join('') + '</div>';
    if (d.sp && d.sp.length) {
      h += '<ul class="tt-sp">' + d.sp.map(s => `<li><b>${esc(s.d)}</b>${esc(s.l)} <span>${esc(s.t)}</span></li>`).join('') + '</ul>';
    }
    return h;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fit(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }
  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = fit(ctx, lines[maxLines - 1] + '…', maxW); }
    return lines.map(l => fit(ctx, l, maxW));
  }

  // 카톡용 1080×1350 이미지
  async function drawCard(d) {
    const W = 1080, H = 1350, F = "'Noto Sans KR', sans-serif", N = "'Outfit', 'Noto Sans KR', sans-serif";
    try { await Promise.all([document.fonts.load(`700 40px "Noto Sans KR"`), document.fonts.load(`400 24px "Noto Sans KR"`), document.fonts.load(`500 24px "Outfit"`)]); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
    // 머리
    c.fillStyle = '#2A2148'; c.fillRect(0, 0, W, 262);
    c.fillStyle = '#C9C2E6'; c.font = `500 24px ${N}`; c.textBaseline = 'alphabetic';
    c.fillText('ELMU · 2027 겨울 작곡 캠프', 64, 78);
    c.textAlign = 'right'; c.fillText(fit(c, d.camp || '', 460), W - 64, 78); c.textAlign = 'left';
    c.fillStyle = '#FFFFFF'; c.font = `700 76px ${F}`; c.fillText(fit(c, d.n, W - 128), 64, 172);
    c.fillStyle = '#E9E4FB'; c.font = `500 30px ${F}`;
    c.fillText(fit(c, [d.g, d.grp ? '청음 ' + d.grp : ''].filter(Boolean).join(' · '), W - 128), 64, 222);
    // 표
    const X0 = 64, TW = 118, CW = (W - 128 - TW) / 5, Y0 = 300;
    const rows = d.rows || [];
    const spH = d.sp && d.sp.length ? 56 + Math.min(d.sp.length, 5) * 40 : 0;
    const RH = Math.max(64, Math.min(118, (H - Y0 - 70 - spH - 90) / Math.max(1, rows.length)));
    c.font = `700 26px ${F}`; c.fillStyle = '#5F6470'; c.textAlign = 'center';
    DAYS.forEach((x, i) => c.fillText(x, X0 + TW + CW * i + CW / 2, Y0 + 30));
    c.textAlign = 'left';
    let y = Y0 + 52;
    for (const r of rows) {
      c.fillStyle = '#5F6470'; c.font = `500 22px ${N}`;
      const [a, b] = String(r.t).split('–');
      c.fillText(a || '', X0, y + RH / 2 - 4); c.fillStyle = '#9AA0A8'; c.font = `400 18px ${N}`; c.fillText(b ? '~' + b : '', X0, y + RH / 2 + 20);
      r.cells.forEach((cell, i) => {
        const x = X0 + TW + CW * i + 4, w = CW - 8, h = RH - 8;
        const k = KIND[cell.k];
        if (k) {
          c.fillStyle = k.bg; rr(c, x, y, w, h, 12); c.fill();
          c.fillStyle = k.bar; rr(c, x, y, 7, h, 3); c.fill();
          c.fillStyle = '#1F2328'; c.font = `700 ${RH > 80 ? 23 : 20}px ${F}`;
          const lines = wrap(c, cell.l || k.name, w - 26, RH > 84 ? 2 : 1);
          const lh = RH > 80 ? 30 : 26, top = y + h / 2 - (lines.length - 1) * lh / 2 + 8;
          lines.forEach((ln, j) => c.fillText(ln, x + 18, top + j * lh));
        } else {
          c.strokeStyle = '#E3E5EA'; c.lineWidth = 2; c.setLineDash([8, 7]); rr(c, x + 1, y + 1, w - 2, h - 2, 12); c.stroke(); c.setLineDash([]);
        }
      });
      y += RH;
    }
    // 특강
    if (d.sp && d.sp.length) {
      y += 26;
      c.fillStyle = '#1F2328'; c.font = `700 28px ${F}`; c.fillText('특강 · 행사', X0, y + 10); y += 50;
      d.sp.slice(0, 5).forEach((s, i) => {
        const more = i === 4 && d.sp.length > 5;
        c.fillStyle = '#B5651D'; c.font = `700 23px ${F}`; c.fillText(s.d, X0, y);
        c.fillStyle = '#1F2328'; c.font = `500 23px ${F}`;
        c.fillText(fit(c, more ? `외 ${d.sp.length - 4}개는 사이트에서 확인` : `${s.l}  ${s.t}`, W - 128 - 150), X0 + 150, y);
        y += 40;
      });
    }
    // 범례·꼬리
    let kx = X0; const ky = H - 64;
    c.font = `500 21px ${F}`;
    for (const k of Object.values(KIND)) {
      c.fillStyle = k.bar; rr(c, kx, ky - 16, 18, 18, 4); c.fill();
      c.fillStyle = '#5F6470'; c.fillText(k.name, kx + 28, ky); kx += 28 + c.measureText(k.name).width + 34;
    }
    c.fillStyle = '#9AA0A8'; c.font = `400 20px ${F}`; c.textAlign = 'right';
    c.fillText('사정에 따라 바뀔 수 있어요 · 엘뮤 뮤직 아카데미', W - 64, ky); c.textAlign = 'left';
    return cv;
  }

  function toBlob(cv) { return new Promise(r => cv.toBlob(r, 'image/png')); }
  async function download(d) {
    const cv = await drawCard(d), b = await toBlob(cv);
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${d.n} 시간표.png`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  g.TT = { DAYS, KIND, esc, weekHTML, drawCard, toBlob, download };
})(window);
