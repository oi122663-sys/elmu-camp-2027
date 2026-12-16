// 시간표 사진 읽기
// 학원 프로그램에서 뽑은 선생님 시간표(맨 위 'OOO 선생님', 색 머리줄에 요일, 왼쪽에 30분 칸, 색 테두리 수업 칸) 모양을 읽어요.
// 요일·시간은 칸 위치로, 이름·과목·강의실은 글자 인식(tesseract.js, 사이트 안 lib/ocr)으로 읽어요. 사진은 밖으로 보내지 않아요.
(function (g) {
  'use strict';
  const BASE = new URL('lib/ocr/', location.href).href;
  const SUBJECTS = ['피아노', '청음', '반주', '화성', '작곡', '시창', '이론', '대위', '분석', '관현악', '음악사'];
  let T1 = null, T2 = null, T3 = null, ready = null;

  function loadScript(src) {
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('글자 인식 도구를 불러오지 못했어요')); document.head.appendChild(s); });
  }
  function engines() {
    if (ready) return ready;
    ready = (async () => {
      if (!g.Tesseract) await loadScript(BASE + 'tesseract.min.js');
      const opt = { workerPath: BASE + 'worker.min.js', corePath: BASE, langPath: BASE + 'lang' };
      T1 = await g.Tesseract.createWorker(['kor', 'eng'], 1, opt);
      await T1.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
      T2 = await g.Tesseract.createWorker('eng', 1, opt);
      await T2.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: 'ABCDEFGH0123456789:~.-/ ' });
      T3 = await g.Tesseract.createWorker('eng', 1, opt);
      await T3.setParameters({ tessedit_pageseg_mode: '8', tessedit_char_whitelist: 'ABCDEFG0123456789' });
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }

  function loadImg(file) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => ok(im); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('사진을 열지 못했어요')); };
      im.src = u;
    });
  }
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

  // ---------- 칸 찾기 ----------
  function layout(cx, W, H) {
    const D = cx.getImageData(0, 0, W, H).data, N = W * H;
    const sat = new Uint8Array(N), lum = new Uint8Array(N);
    for (let i = 0, p = 0; i < N; i++, p += 4) {
      const r = D[p], gg = D[p + 1], b = D[p + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      sat[i] = mx - mn; lum[i] = (r * 299 + gg * 587 + b * 114) / 1000;
    }
    // 머리줄(요일 색 띠): 위쪽에서 색이 넓게 칠해진 줄
    let yA = -1, yB = -1;
    for (let y = 0; y < H * 0.35; y++) {
      let c = 0; for (let x = 0, i = y * W; x < W; x++, i++) if (sat[i] > 25) c++;
      if (c > W * 0.4) { if (yA < 0) yA = y; yB = y; } else if (yA >= 0 && y - yB > 3) break;
    }
    if (yA < 0 || yB - yA < 8) throw new Error('요일 머리줄을 찾지 못했어요');
    // 요일 칸: 머리줄의 세로줄마다 가운데 색을 구해서, 색이 확 바뀌는 곳에서 나눠요 (글자는 가운데 색에 안 섞여요)
    const mc = [];
    for (let x = 0; x < W; x++) {
      const R = [], G = [], B = [];
      for (let y = yA; y <= yB; y++) { const p = (y * W + x) * 4; R.push(D[p]); G.push(D[p + 1]); B.push(D[p + 2]); }
      mc.push([median(R), median(G), median(B)]);
    }
    let segs = [], s0 = 0;
    for (let x = 1; x <= W; x++) {
      if (x === W || Math.abs(mc[x][0] - mc[x - 1][0]) + Math.abs(mc[x][1] - mc[x - 1][1]) + Math.abs(mc[x][2] - mc[x - 1][2]) > 40) { if (x - s0 > W * 0.03) segs.push([s0, x]); s0 = x; }
    }
    const mw = median(segs.map(s => s[1] - s[0]));
    const days = segs.filter(s => s[1] - s[0] >= mw * 0.7);
    if (days.length < 5 || days.length > 7) throw new Error(`요일 칸이 ${days.length}개로 보여요`);
    const x0 = days[0][0];
    // 30분 칸: 왼쪽 시간 칸의 바탕색이 바뀌는 곳
    const xs = [], xa = Math.max(1, Math.round(x0 * 0.04)), xb = Math.max(xa + 2, Math.round(x0 * 0.16));
    for (let x = xa; x < xb; x++) xs.push(x);
    const prof = [];
    for (let y = yB + 1; y < H; y++) { let t = 0; xs.forEach(x => { t += lum[y * W + x]; }); prof.push(t / xs.length); }
    const runs = []; let r0 = 0;
    for (let i = 1; i <= prof.length; i++) {
      if (i === prof.length || Math.abs(prof[i] - prof[i - 1]) > 4) { if (i - r0 >= 6 && prof[r0] > 190) runs.push([r0 + yB + 1, i + yB + 1]); r0 = i; }
    }
    if (runs.length < 4) throw new Error('시간 칸을 찾지 못했어요');
    const pitch = median(runs.slice(1).map((r, i) => r[0] - runs[i][0]).filter(d => d > 6));
    // 같은 간격으로 이어지는 칸만 (아래 안내 글 등은 빼요)
    const rows = [runs[0]];
    for (let i = 1; i < runs.length; i++) { const d = runs[i][0] - rows[rows.length - 1][0]; if (Math.abs(d - pitch) <= Math.max(3, pitch * 0.15)) rows.push(runs[i]); else if (d > pitch * 1.6) break; }
    const top = rows[0][0], bottom = rows[rows.length - 1][1];
    // 수업 칸: 진한 색 테두리로 둘러싼 네모
    const colW = median(days.map(d => d[1] - d[0]));
    const mask = new Uint8Array(N);
    for (let y = top; y < bottom; y++) for (let x = x0; x < W; x++) { const i = y * W + x; if (sat[i] > 90) mask[i] = 1; }
    const seen = new Uint8Array(N), stack = new Int32Array(N), boxes = [];
    for (let i0 = 0; i0 < N; i0++) {
      if (!mask[i0] || seen[i0]) continue;
      let sp = 0, ax = W, ay = H, bx = 0, by = 0; stack[sp++] = i0; seen[i0] = 1;
      while (sp) {
        const i = stack[--sp], x = i % W, y = (i / W) | 0;
        if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx; if (mask[j] && !seen[j]) { seen[j] = 1; stack[sp++] = j; }
        }
      }
      const w = bx - ax + 1, h = by - ay + 1;
      if (w >= colW * 0.3 && w <= colW * 1.15 && h >= pitch * 0.5 && h <= (bottom - top) * 0.95) boxes.push({ x: ax, y: ay, w, h });
    }
    // 겹친 네모는 하나로
    const out = [];
    boxes.sort((a, b) => a.w * a.h - b.w * b.h).reverse().forEach(b => {
      if (!out.some(o => b.x >= o.x - 2 && b.y >= o.y - 2 && b.x + b.w <= o.x + o.w + 2 && b.y + b.h <= o.y + o.h + 2)) out.push(b);
    });
    out.forEach(b => { const cx2 = b.x + b.w / 2; b.d = days.findIndex(d => cx2 >= d[0] && cx2 < d[1]); });
    return { yA, yB, x0, days, top, bottom, pitch, boxes: out.filter(b => b.d >= 0).sort((a, b) => a.d - b.d || a.y - b.y) };
  }

  // 사진 한 부분을 키워서 글자 인식에 넘겨요
  function crop(img, x, y, w, h, k) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const t = c.getContext('2d'); t.fillStyle = '#fff'; t.fillRect(0, 0, c.width, c.height);
    t.imageSmoothingQuality = 'high'; t.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
    const d = t.getImageData(0, 0, c.width, c.height), p = d.data;
    // 흑백으로 바꾸고 가장 어두운 곳~밝은 곳을 넓게 펴요
    let lo = 255, hi = 0; const v = new Float32Array(p.length / 4);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) { v[j] = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; if (v[j] < lo) lo = v[j]; if (v[j] > hi) hi = v[j]; }
    const sc = hi - lo > 20 ? 255 / (hi - lo) : 1;
    for (let i = 0, j = 0; i < p.length; i += 4, j++) { const o = Math.max(0, Math.min(255, (v[j] - lo) * sc)); p[i] = p[i + 1] = p[i + 2] = o; }
    t.putImageData(d, 0, 0);
    return c;
  }
  const ocr = async (w, c) => (await w.recognize(c)).data.text || '';
  const hangul = s => (s.match(/[가-힣]+/g) || []).join('');

  function lev(a, b) {
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  const near = (v, list) => { if (!v || list.includes(v)) return v; const c = list.filter(x => x.length === v.length && lev(x, v) <= 1); return c.length === 1 ? c[0] : v; };
  const roomOf = t => { if (!t) return ''; if (/^[A-H]$/.test(t)) return t + '방'; if (/^\d{3}$/.test(t)) return t + '호'; return t; };

  // file → { teacher, title, lessons:[{d,s,e,name,subject,room,text}], weekend, days }
  async function read(file, opts) {
    const o = opts || {}, prog = o.onProgress || (() => {});
    prog('사진 여는 중');
    const img = await loadImg(file);
    const W = img.naturalWidth, H = img.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); cx.drawImage(img, 0, 0);
    prog('칸 찾는 중');
    const L = layout(cx, W, H);
    prog('글자 인식 준비 중 (처음 한 번은 조금 걸려요)');
    await engines();
    const k = Math.max(2, Math.min(4, 60 / L.pitch * 1.5));
    // 맨 위 제목 → 선생님 이름
    const title = L.yA > 10 ? (await ocr(T1, crop(img, 0, 0, W, L.yA, Math.min(3, k)))).replace(/\s+/g, ' ').trim() : '';
    const tm = /([가-힣]{2,4})\s*선생님/.exec(title.replace(/\s/g, '').replace(/선생님/, ' 선생님'));
    // 맨 위 시간 → 첫 칸 시각
    const first = await ocr(T2, crop(img, 0, L.top, L.x0, L.pitch, k));
    const fm = /(\d{1,2})\s*[:.]\s*(\d{2})/.exec(first);
    let h0 = fm ? +fm[1] : 9; if (h0 <= 8) h0 += 12;
    const start = h0 * 60 + (fm ? +fm[2] : 0);
    const toMin = y => Math.round((start + (y - L.top) / L.pitch * 30) / 5) * 5;
    const lessons = [];
    const valid = new Set(o.rooms || []);
    const okRoom = t => { const r = roomOf(t); return r && (!valid.size || valid.has(r)) ? r : ''; };
    const FIX = { 'ㅌ': 'E', 'ㄷ': 'E' };
    for (let i = 0; i < L.boxes.length; i++) {
      const b = L.boxes[i];
      prog(`글자 읽는 중 ${i + 1}/${L.boxes.length}`);
      const c = crop(img, b.x + 4, b.y + 4, b.w - 8, b.h - 8, k);
      // 1) 한글+영어로 칸 전체: 첫 줄 '이름/과목(/강의실)', 다음 줄 '강의실 B'
      const res = (await T1.recognize(c, {}, { text: true, blocks: true })).data;
      const lines = (res.text || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
      const words = [];
      (res.blocks || []).forEach(bl => (bl.paragraphs || []).forEach(pa => (pa.lines || []).forEach(li => (li.words || []).forEach(w => words.push(w)))));
      const t1 = (lines[0] || '').replace(/\s+/g, '');
      const parts = t1.split(/[\/|]/).map(x => x.trim()).filter(Boolean);
      let name = hangul(parts[0] || ''), subject = hangul(parts[1] || '');
      const cands = [];
      const r3 = (parts[2] || '').match(/^[A-H]$|\d{3}/); if (r3) cands.push(r3[0]);
      if (b.h > L.pitch * 1.2) {
        // 2) 영어·숫자로만 칸 전체를 다시 읽어요 (B와 6을 덜 헷갈려요)
        const l2 = (await ocr(T2, c)).split(/\n+/).map(x => x.trim()).filter(Boolean);
        for (const ln of l2.slice(1)) { const tok = ln.split(/\s+/).find(t => /^[A-H]$/.test(t) || /^\d{3}$/.test(t)); if (tok) { cands.push(tok); break; } }
        // 3) '강의실' 글자 바로 뒤 한 칸만 잘라서 한 단어로 읽어요 (가장 정확해요)
        const ki = words.findIndex(w => /강의|의실/.test(w.text)), kw = words[ki];
        if (kw) {
          const bb = kw.bbox, lh = bb.y1 - bb.y0, nw = words[ki + 1];
          // '강의실' 다음 단어가 같은 줄에 있으면 그 자리를, 없으면 '강의실' 바로 뒤를 잘라요
          const same = nw && nw.bbox.y0 < bb.y1 && nw.bbox.y1 > bb.y0;
          const x = Math.max(0, same ? nw.bbox.x0 - lh * 0.3 : bb.x1 + lh * 0.15);
          const w = Math.min(c.width - x, same ? nw.bbox.x1 - nw.bbox.x0 + lh * 0.6 : lh * 2.6);
          if (w > lh * 0.5) {
            const z = document.createElement('canvas'); z.width = Math.round(w + lh * 0.6); z.height = Math.round(lh * 1.8);
            const zc = z.getContext('2d'); zc.fillStyle = '#fff'; zc.fillRect(0, 0, z.width, z.height);
            zc.drawImage(c, x, Math.max(0, bb.y0 - lh * 0.3), w, lh * 1.6, lh * 0.3, lh * 0.1, w, lh * 1.6);
            const tw = (await ocr(T3, z)).replace(/\s+/g, '');
            const m = tw.match(/^\d{3}/) || tw.match(/^[A-G]/);
            if (m) cands.unshift(m[0]);
          }
        }
        const rl = lines.slice(1).find(x => /강의|의실/.test(x));
        if (rl) { const tok = rl.replace(/^.*?(강의실|의실|강의)\s*/, '').split(/\s+/)[0] || ''; const m = tok.match(/^\d{3}/); cands.push(m ? m[0] : (FIX[tok[0]] || tok[0] || '')); }
      }
      const room = cands.map(okRoom).find(Boolean) || '';
      subject = near(subject, SUBJECTS);
      if (o.names && o.names.length) name = near(name, o.names);
      lessons.push({ d: b.d, s: toMin(b.y), e: Math.max(toMin(b.y + b.h), toMin(b.y) + 10), name, subject, room, text: lines.join(' / '), cands });
    }
    URL.revokeObjectURL(img.src);
    return { teacher: tm ? tm[1] : '', title, lessons, days: L.days.length, start };
  }

  g.TTRead = { read, warm: () => engines() };
})(window);
