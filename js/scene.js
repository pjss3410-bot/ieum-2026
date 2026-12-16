/* IEUM 이음 — 렌더 엔진 v2
   어둠 속 대기광 · 먼지 · 굴러가며 풀리는 원 · 장력 있는 실(파동) · 스프링으로 움직이는 빛
   · 두 실이 직접 오가는 베틀 · 이야기에 반응하는 무늬 · 반딧불이 · 글자 입자 */
(function () {
  const I = window.IEUM, T = I.TOKENS;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  I.RM = RM;
  const SPEED = RM ? 0.35 : 1;

  /* ================= 유틸 ================= */
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t, dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5) return sy(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 24; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return sy(t);
    };
  }
  const EASE = {
    linear: (t) => t, in: bezier(0.55, 0, 1, 0.45), out: bezier(0.16, 1, 0.3, 1), inOut: bezier(0.65, 0, 0.35, 1),
    soft: bezier(0.22, 1, 0.36, 1), hello: bezier(0.43, 0.13, 0.23, 0.96), glide: bezier(0.4, 0, 0.25, 1), back: bezier(0.34, 1.4, 0.64, 1),
  };
  // 값 노이즈 (부드러운 2D)
  const PERM = new Uint8Array(512);
  (() => { const p = [...Array(256).keys()]; let s = 1234567; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; })();
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function noise(x, y = 0.5) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = PERM[PERM[X] + Y] / 255, b = PERM[PERM[X + 1] + Y] / 255, c = PERM[PERM[X] + Y + 1] / 255, d = PERM[PERM[X + 1] + Y + 1] / 255;
    const u = fade(xf), v = fade(yf);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  const strHash = (s) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { seed = (seed % 2147483646) + 1; return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; };

  const hexToRgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s = clamp(s); l = clamp(l);
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  const shadeCache = new Map();
  function shade(hex, dl = 0, ds = 0) {
    const k = hex + '|' + dl.toFixed(3) + '|' + ds.toFixed(3); let v = shadeCache.get(k);
    if (!v) { const [h, s, l] = rgbToHsl(...hexToRgb(hex)); v = hslToHex(h, s + ds, l + dl); if (shadeCache.size > 8000) shadeCache.clear(); shadeCache.set(k, v); }
    return v;
  }
  const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
  const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  // 어둠 위에서 읽히도록: 채도는 조금 낮추고 밝기는 중간 이상으로
  const tone = (hex) => { const [h, s, l] = rgbToHsl(...hexToRgb(hex)); return hslToHex(h, Math.min(s * 0.86, 0.62), clamp(l, 0.5, 0.7)); };
  const glowc = (hex) => { const [h, s, l] = rgbToHsl(...hexToRgb(hex)); return hslToHex(h, Math.min(1, s * 1.05), clamp(l + 0.14, 0.6, 0.82)); };

  I.util = { clamp, lerp, smooth, EASE, bezier, noise, strHash, rng, hexToRgb, rgbToHex, rgbToHsl, hslToHex, shade, mix, rgba, tone, glow: glowc };

  /* ================= 라이트 모드 · 다크 모드 =================
     이야기에 저장되는 실의 색은 하나뿐이고, 화면에 그릴 때만 모드에 맞춰 옮김.
     다크: 어둠 위에서 빛나는 실(빛을 더함) · 라이트: 볕 드는 한지 위에 놓인 물들인 실(색을 얹음) */
  const NIGHT = Object.assign({}, T), NOON = { night: '#F6F1E6', night2: '#FBF8F1', paper: '#2E271F', warp: '#8F8069' };
  let DAY = false, ADD = 'lighter';
  const visCache = new Map(), FIXED = { '#D9D0C0': '#4B4136', '#BDB4A6': '#857763' }; // 아직 물들지 않은 두 실은 먹선에 가까운 색
  // 실 · 천의 색: 색상은 그대로 두고 밝기를 종이 위에서 읽히는 만큼 낮춤 (밝고 어두운 순서와 선명한 정도는 지킴)
  function vis(hex) {
    if (!DAY || !hex) return hex; let v = visCache.get(hex); if (v) return v;
    v = FIXED[hex.toUpperCase()];
    if (!v) { const [h, s, l] = rgbToHsl(...hexToRgb(hex)), l2 = clamp(0.34 + (l - 0.42) * 0.6, 0.22, 0.62), ch = (1 - Math.abs(2 * l - 1)) * s; v = hslToHex(h, Math.min(0.54, (ch / (1 - Math.abs(2 * l2 - 1))) * 0.98), l2); }
    if (visCache.size > 8000) visCache.clear(); visCache.set(hex, v); return v;
  }
  // 빛의 색: 흰 종이 위에서도 빛으로 보이게 더 짙은 호박빛으로 (가장 밝은 심은 그대로)
  const lumi = (hex) => { const [h, s, l] = rgbToHsl(...hexToRgb(hex)); return l > 0.91 ? hex : hslToHex(h, clamp(s, 0.5, 0.86), clamp(l - 0.26, 0.48, 0.6)); };
  const visC = (hex) => (DAY ? shade(vis(hex), 0.04, -0.09) : hex); // 촘촘히 짜인 천은 색이 모여 진해 보이므로 실보다 조금 차분하게
  I.vis = vis; I.visC = visC; I.isDay = () => DAY;
  I.setTheme = (day) => {
    DAY = !!day; ADD = DAY ? 'source-over' : 'lighter'; Object.assign(T, DAY ? NOON : NIGHT); visCache.clear();
    const root = document.documentElement, meta = document.querySelector('meta[name="theme-color"]'); root.classList.toggle('light', DAY); if (meta) meta.content = T.night;
    if (S.loom) { S.loom.chunks = []; for (const r of S.loom.rows) r.painted = false; } // 이미 짠 천도 새 색으로 다시 칠함
    if (S.onTheme) S.onTheme();
  };

  /* ================= 트윈 · 대기 ================= */
  const S = (I.scene = {
    t: 0, dt: 0.016, W: 0, H: 0, VH: 0, mobile: false, kb: 0, dpr: 1,
    mouse: { x: -9999, y: -9999, on: false },
    atmo: { k: 1, warm: 0, focus: 0 }, flow: 1, dustK: 0.22, // dustK: 떠 있는 빛의 양 (오프닝은 조금 → 1)
    threads: [], helix: { k: 0, yc: 0, w: 44, x0: 0, shift: 0, v: 0 }, // x0: 꼬임이 시작되는 자리 · shift: 무늬가 오른쪽으로 흘러간 거리(v px/초)
    opening: { mode: 'off', alpha: 1, p: 0 }, loom: null, onFrame: null,
  });
  const tweens = [];
  I.tween = (obj, props, dur = 600, ease = 'inOut') => new Promise((res) => {
    const fn = typeof ease === 'function' ? ease : EASE[ease] || EASE.inOut, from = {}, to = {};
    for (const tw of tweens) if (tw.obj === obj) for (const k in props) delete tw.to[k];
    for (const k in props) { from[k] = obj[k]; to[k] = props[k]; }
    tweens.push({ obj, from, to, t0: S.t, dur: Math.max(16, dur * SPEED) / 1000, fn, res });
  });
  // 기다리기는 체험 화면의 시계로: 브랜드 페이지가 화면을 다 덮은 동안(홈 버튼 등)은 시계가 멈춰 오프닝 · 소개가 그 자리에서 쉬었다가, 돌아오면 이어짐
  let WT = 0; const waits = [];
  I.now = () => WT * 1000;
  I.wait = (ms) => new Promise((r) => waits.push({ at: WT + (ms * SPEED) / 1000, r }));
  function runWaits() { if (!waits.length) return; const due = waits.filter((w) => WT >= w.at); if (!due.length) return; for (const w of due) waits.splice(waits.indexOf(w), 1); due.forEach((w) => w.r()); }
  let held = false, heldAnims = [];
  function hold(v) { // 덮일 때: 체험 화면의 글자 · 로고 움직임을 멈추고, 울리던 효과음은 부드럽게 거둠 (배경 음악은 그대로)
    held = v; const app = document.getElementById('app');
    if (v) { heldAnims = []; try { app.getAnimations({ subtree: true }).forEach((a) => { if (a.playState === 'running') { a.pause(); heldAnims.push(a); } }); } catch (_) {} if (I.sound && I.sound.hush) I.sound.hush(); }
    else { heldAnims.forEach((a) => { try { a.play(); } catch (_) {} }); heldAnims = []; }
  }
  function runTweens() {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i], k = clamp((S.t - tw.t0) / tw.dur), e = tw.fn(k);
      for (const p in tw.to) tw.obj[p] = lerp(tw.from[p], tw.to[p], e);
      if (k >= 1) { tweens.splice(i, 1); tw.res(); }
    }
  }

  /* ================= 캔버스 ================= */
  const bg = document.getElementById('stage'), fxc = document.getElementById('fx');
  const g = bg.getContext('2d'), f = fxc.getContext('2d');
  // W·H·VH는 실제 화면이 아니라 "무대"의 크기. 2560 폭 화면에서 본 구성을 기준으로 삼아, 다른 화면에서는 무대 전체(캔버스+글자)를
  // K배로 줄이거나 키움. 그래서 1920에서도 빛의 양·크기, 글자, 실의 굵기와 속도가 화면에 대해 같은 비율. (모바일은 기존 배치 그대로 K=1)
  const REF_W = 2560, REF_H = 1200, K_MIN = 0.7; // K_MIN: 작은 창에서 글자를 읽을 수 있는 한계. 그보다 작은 창은 무대 폭이 줄어듦
  let W = 0, H = 0, VH = 0, DPR = 1, K = 1;
  const stageEl = document.getElementById('app');
  function resize() {
    const rw = innerWidth, rh = innerHeight; if (!rw || !rh) return;
    const old = { W, H, VH }, root = document.documentElement, kFit = Math.max(K_MIN, Math.min(rw / REF_W, rh / REF_H));
    if (!S.lockMode) S.mobile = rw < 720; // 오프닝 도중에는 배치 방식을 바꾸지 않음 (로고 크기가 중간에 달라지지 않게)
    K = !S.mobile ? kFit : rw < 720 ? 1 : kFit * 1.33;
    W = rw / K; H = rh / K;
    const vv = window.visualViewport, rv = vv ? Math.round(vv.height) : rh, kb = rh - rv > 80 ? rh - rv : 0;
    S.kb = kb / K; VH = (kb ? rv : rh) / K;
    const dpr = Math.min(devicePixelRatio || 1, S.mobile ? 1.75 : 2), cw = Math.round(rw * dpr), ch = Math.round(rh * dpr); DPR = dpr * K;
    for (const c of [bg, fxc]) { if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } c.style.width = W + 'px'; c.style.height = H + 'px'; }
    Object.assign(S, { W, H, VH, K, dpr: DPR });
    root.classList.toggle('mobile', S.mobile);
    Object.assign(stageEl.style, K === 1 ? { width: '', height: '', transform: '' } : { width: W + 'px', height: H + 'px', transform: `scale(${K})` });
    const rs = root.style; rs.setProperty('--vh', VH + 'px'); rs.setProperty('--kb', S.kb + 'px');
    rs.setProperty('--vw', K === 1 ? '1vw' : W / 100 + 'px'); rs.setProperty('--vhu', K === 1 ? '1vh' : H / 100 + 'px');
    // 이미 놓인 것들: 오프닝·소개는 통째로 가운데를 따라 옮기고, 실의 높이는 화면 높이에 대한 비율을 지킴
    const O = S.opening; S.ox = O.cx ? W / 2 - O.cx : 0; S.oy = O.cy ? Math.round(VH * 0.46) - O.cy : 0;
    rs.setProperty('--ox', S.ox + 'px'); rs.setProperty('--oy', S.oy + 'px');
    if (old.VH && old.VH !== VH) {
      const q = VH / old.VH; S.helix.yc *= q; for (const t of S.threads) t.y *= q;
      for (const tw of tweens) if (S.threads.includes(tw.obj)) for (const o of [tw.from, tw.to]) if ('y' in o) o.y *= q;
    }
    if (S.loom) S.loom.layout();
    initDust();
    if (S.onResize && old.W) S.onResize(old);
  }
  I.resize = resize;
  // 화면에서 잰 자리(실제 px)를 무대 좌표로
  S.rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left / K, top: r.top / K, right: r.right / K, bottom: r.bottom / K, width: r.width / K, height: r.height / K }; };
  addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  (function watchDpr() { const m = matchMedia(`(resolution: ${devicePixelRatio || 1}dppx)`); m.addEventListener('change', () => { resize(); watchDpr(); }, { once: true }); })(); // 다른 모니터로 옮겼을 때
  addEventListener('pointermove', (e) => { S.mouse.x = e.clientX / K; S.mouse.y = e.clientY / K; S.mouse.on = e.pointerType === 'mouse'; }, { passive: true });
  document.addEventListener('pointerleave', () => { S.mouse.x = S.mouse.y = -9999; });

  // 발광 스프라이트 (색마다 한 장)
  const glowCache = new Map();
  function glowSprite(hex) {
    let c = glowCache.get(hex); if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), [r, gg, b] = hexToRgb(hex);
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${r},${gg},${b},1)`); gr.addColorStop(0.18, `rgba(${r},${gg},${b},.55)`); gr.addColorStop(0.45, `rgba(${r},${gg},${b},.14)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); if (glowCache.size > 300) glowCache.clear(); glowCache.set(hex, c); return c;
  }
  const glow = (ctx, hex, x, y, r, a) => glowRaw(ctx, DAY ? lumi(hex) : hex, x, y, r, a);
  function glowRaw(ctx, hex, x, y, r, a) { if (a <= 0.004 || r <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowSprite(hex), x - r, y - r, r * 2, r * 2); }
  I.drawGlow = glow;

  // 필름 그레인 (CSS 오버레이용 텍스처 한 장)
  (function grain() {
    const el = document.getElementById('grain'); if (!el) return;
    const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'), d = x.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); el.style.backgroundImage = `url(${c.toDataURL()})`;
  })();

  /* ================= 대기 · 먼지 ================= */
  function drawAtmo() {
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = T.night; g.fillRect(0, 0, W, H);
    const A = S.atmo, t = S.t, M = Math.max(W, H);
    if (DAY) { // 깨끗한 아이보리 한 색: 색 얼룩(살굿빛 볕 · 하늘빛 그늘)도, 밝은 바탕에서 동심원 띠가 생기는 큰 번짐도 깔지 않음
      g.globalAlpha = 1; return;
    }
    g.globalCompositeOperation = ADD;
    const warmA = mix('#AE4C1E', '#C27E28', A.warm), coolB = mix('#1F4684', '#2A4470', A.warm);
    glow(g, warmA, W * (0.1 + 0.1 * noise(t * 0.05, 1)), VH * (0.06 + 0.14 * noise(t * 0.04, 2)), M * 0.62, 0.4 * A.k);
    glow(g, coolB, W * (0.92 - 0.1 * noise(t * 0.045, 3)), VH * (0.95 - 0.12 * noise(t * 0.05, 4)), M * 0.7, 0.43 * A.k);
    glow(g, '#4A3524', W * (0.5 + 0.12 * (noise(t * 0.03, 5) - 0.5)), VH * 0.5, M * 0.45, 0.16 * A.k);
    if (A.focus > 0) glow(g, '#6B5A44', W * (S.mobile ? 0.5 : 0.4), VH * 0.32, M * 0.5, 0.28 * A.focus); // 마주하기 스포트라이트
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  const dust = [];
  let dustW = 0, dustH = 0;
  // 화면을 칸으로 나눠 칸마다 하나씩 흩뿌림 (한쪽에 몰리지 않고 고르게). z = 거리감(0 멀리 · 1 가까이)
  // 빛의 양은 무대 넓이에 비례 (2560 폭 화면에서 약 420개인 밀도가 기준)
  function initDust() {
    const n = S.mobile ? clamp(Math.round((W * H) / 3700), 110, 420) : clamp(Math.round((W * H) / 7900), 90, 520);
    const cols = Math.max(1, Math.round(Math.sqrt((n * W) / H))), rows = Math.ceil(n / cols), m = cols * rows;
    if (dust.length) { // 창 크기가 바뀌면 새로 뿌리지 않고 같은 비율의 자리로 옮김. 넓이가 많이 달라졌을 때만 남는 빛은 수명대로 꺼지고 모자란 빛은 서서히 생김
      const same = dustW === W; for (const d of dust) { d.x *= W / dustW; d.y *= H / dustH; } dustW = W; dustH = H;
      if ((S.mobile && same) || Math.abs(m - dust.n) < dust.n * 0.1) return;
    }
    dustW = W; dustH = H;
    for (let i = dust.length; i < m; i++) dust.push({ x: 0, y: 0, z: 0, s: 0, age: 0, life: 0, fresh: !dust.n });
    for (let i = dust.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [dust[i], dust[j]] = [dust[j], dust[i]]; }
    dust.forEach((d, i) => {
      Object.assign(d, { c: i % cols, r: Math.floor(i / cols) % rows, cols, rows, rank: i < m ? Math.random() : 2 });
      if (d.fresh && d.rank < S.dustK) { bornDust(d); d.age = Math.random() * d.life; } d.fresh = false;
    });
    dust.n = m;
  }
  // 빛 하나가 새로 생김: 자기 칸 안의 새 자리에서 (life 초 동안 살다가 반짝이고 사라짐).
  // 화면이 흐르는 중이면 오른쪽 밖에서 시작해 화면의 흐름에 실려 들어옴 (남은 흐름으로 닿을 수 없는 왼쪽은 제자리에서 생겨 고르게 유지)
  function bornDust(d) {
    d.x = ((d.c + Math.random()) / d.cols) * W; d.y = ((d.r + Math.random()) / d.rows) * H;
    d.z = Math.random(); d.s = Math.random() * 100; d.age = 0; d.life = 4 + Math.random() * 6.5 + d.z * 1.5; d.enter = false;
    if (S.panV > 120 && Math.random() < (S.panLeft * (0.25 + 0.75 * d.z)) / W) { d.x = W + 20 + Math.random() * 60; d.enter = true; }
  }

  /* ================= 카메라: 실을 따라 오른쪽으로 ================= */
  // 속도를 직접 설계함: 천천히 나아가다(Vs) → 가속도를 받은 듯 한 번 훅 빨라지고(Ta에 최고 속도 Vp) → 첫 문장이 나타나는 동안 천천히 느려져 순항 속도(Vc)로 → 소개 문장이 나오는 내내 순항 → cameraSettle()에서 잦아듦.
  // 빠르기는 크되 속도의 기울기가 어디서도 끊기지 않아 튀는 순간이 없음. 로고·선·빛·꼬리가 모두 이 속도 하나만 따름
  S.panV = 0; S.pan = 0; S.panLeft = 0; S.cruise = 0;
  I.cameraRun = ({ dist, Ta = 1.6 }) => new Promise((res) => {
    S.cam = { t0: S.t, Vs: (dist * 0.2) / SPEED, Vp: (dist * 2) / SPEED, Vc: dist * 0.29, Ta: Ta * SPEED, dist, res, settle: null };
  });
  // up: 멈추기 전에 한 번 더 속도를 내어 앞서가던 실의 끝을 따라잡음
  I.cameraSettle = (sec = 3.2, up = 0) => new Promise((res) => { if (S.cam) S.cam.settle = { t0: S.t, v0: S.panV, up: (up * S.cam.dist) / SPEED, T: sec * SPEED, res }; else res(); });
  function stepCamera(dt) {
    const c = S.cam; if (!c) return;
    const t = S.t - c.t0, u = clamp(t / c.Ta), x = Math.max(0, t - c.Ta) * (1.3 / SPEED), z = c.settle;
    if (z) { const q = clamp((S.t - z.t0) / z.T); S.panV = z.v0 * (1 - smooth(q)) + z.up * Math.sin(Math.PI * q) ** 2; if (q >= 1 && z.res) { z.res(); z.res = null; } }
    else S.panV = u < 1 ? c.Vs * smooth(clamp(u / 0.4)) + (c.Vp - c.Vs) * smooth(clamp((u - 0.36) / 0.64) ** 1.3) : c.Vc + (c.Vp - c.Vc) * (1 + x) * Math.exp(-x); // (1+x)e^-x: 꺾임 없이 시작해 길게 꼬리를 끌며 느려짐
    S.pan += S.panV * dt; S.panLeft = S.panV * 3;
    S.cruise = smooth(u); // 떠 있는 빛의 느린 흐름도 같은 속도로 왼쪽 방향으로 넘어감
    // 빛의 양: 달리기 시작할 때는 그대로, 속도가 붙은 뒤부터 흐름을 타고 들어오며 늘어남. 이후 실이 될 때까지 천천히 다 채워짐
    const t1 = t - 1.6 * SPEED, run = 4.3 * SPEED;
    S.dustK = t1 < 0 ? 0.22 : 0.22 + 0.43 * smooth(clamp(t1 / run)) + 0.35 * clamp((t1 - run) / (11 * SPEED));
    if (c.res && S.pan >= c.dist) { c.res(); c.res = null; }
    if (S.dustK >= 1 && z && !z.res) S.cam = null;
  }
  // 천이 자리를 옮길 때 떠 있는 빛도 곧바로 같은 쪽으로 (가까운 빛일수록 천과 똑같이)
  S.dustShift = (dx, dy) => { for (const d of dust) { const k = 0.6 + 0.4 * d.z; d.x += dx * k; d.y += dy * k; } };
  S.alive = 0; // 0 → 1: 떠 있는 빛이 반딧불이처럼 깜빡임 (마주하기). 흐름은 오프닝 · 이름을 묻는 화면과 같게 둠
  function drawDust(dt) {
    g.globalCompositeOperation = ADD;
    // 화면이 오른쪽으로 흐를 때(S.panV) 먼지는 깊이에 따라 왼쪽으로 밀림. 꼬리는 오직 이 흐름에서만 생김
    // 화면 이동이 끝난 뒤에도 우리는 실을 따라 계속 오른쪽으로 가는 중(S.cruise 0→1): 떠 있는 빛은 거리에 따라 다른 속도로 천천히 왼쪽으로
    // (마우스에는 반응하지 않음: 시점이 흔들리면 흐름이 멈추거나 되돌아가 보여 '계속 나아가는 중'이라는 느낌이 끊김)
    const pv = S.panV || 0, cr = S.cruise || 0;
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i]; d.age += dt;
      if (d.age >= d.life) { if (d.rank > 1) { dust.splice(i, 1); continue; } if (d.rank >= S.dustK) continue; bornDust(d); } // 다 산 빛은 사라지고 다른 자리에 새로 생김
      const vx = pv * (0.25 + 0.75 * d.z);
      d.x += (3 + 12 * d.z) * dt * S.flow * (1 - cr) - (24 + 74 * d.z * d.z) * cr * dt - vx * dt + (noise(d.s, S.t * 0.1) - 0.5) * 6 * dt;
      d.y += (noise(d.s + 40, S.t * 0.12) - 0.5) * 10 * dt;
      const al = S.alive;
      if (d.x < -30) d.x += W + 60; else if (d.x > W + 30) d.x -= W + 60;
      if (d.y < -30) d.y += H + 60; else if (d.y > H + 30) d.y -= H + 60;
      const x = d.x, y = d.y, left = d.life - d.age;
      // 생길 때 서서히, 사라지기 직전 한 번 반짝이고 꺼짐 (오른쪽 밖에서 들어오는 빛은 들어올 때부터 보임)
      const env = smooth(clamp(d.age / (d.enter ? 0.15 : 1))) * smooth(clamp(left / 0.75)), spark = Math.exp(-(((left - 0.85) / 0.22) ** 2));
      let tw = Math.min(1.9, (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(S.t * (0.7 + d.z * 0.9) + d.s)) ** 1.3) * (1 - spark) + 1.9 * spark) * env;
      if (al > 0.01) { const per = 2.4 + ((d.s * 7.3) % 1) * 3, q = ((S.t + d.s) % per) / per, b = q < 0.12 ? smooth(q / 0.12) : Math.exp(-(q - 0.12) * 4.5); tw = lerp(tw, (0.22 + 1.5 * b) * env, al * 0.75); } // 빠르게 켜지고 천천히 잦아드는 반딧불이의 깜빡임
      // 꼬리 = 카메라가 빨라서 생기는 잔상. 느릴 때는 점 그대로이고, 속도가 붙는 만큼만 점점 길어졌다가 잦아들며 다시 점이 됨
      const vn = S.mobile ? vx * 3.5 : vx; // 폭이 좁은 화면은 이동 거리도 짧으므로 같은 느낌의 속도로 환산
      const tail = Math.min(190, vn * 0.1) * smooth(clamp((vn - 90) / 700)) * (S.mobile ? 0.45 : 1);
      if (tail > 1) {
        const gr = g.createLinearGradient(x, y, x + tail, y); gr.addColorStop(0, DAY ? 'rgba(190,124,44,.6)' : 'rgba(255,240,214,.55)'); gr.addColorStop(1, DAY ? 'rgba(190,124,44,0)' : 'rgba(255,240,214,0)');
        g.globalAlpha = Math.min(1, (0.3 + 0.6 * d.z) * tw); g.strokeStyle = gr; g.lineWidth = 0.6 + d.z * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + tail, y); g.stroke();
      }
      if (DAY) { // 볕 속에 떠다니는 금빛 먼지 (멀리 있는 작은 점은 종이 위의 티끌처럼 보이지 않게 아주 옅은 금빛으로)
        if (d.z > 0.87) glowRaw(g, '#E7A544', x, y, 7 + (d.z - 0.87) * 130, 0.16 * tw);
        else if (d.z > 0.64) { const r = 1.1 + (d.z - 0.64) * 2.6; glowRaw(g, '#E9A848', x, y, r * 3.6, 0.42 * tw); glowRaw(g, '#C98526', x, y, r * 1.3, 0.55 * tw); }
        else if (d.z > 0.3) { g.globalAlpha = Math.min(1, (0.08 + 0.22 * d.z) * tw); g.fillStyle = '#D6AE6E'; const r = 0.8 + d.z * 1.1; g.fillRect(x - r / 2, y - r / 2, r, r); }
      } else if (d.z > 0.87) glow(g, '#EBD6B4', x, y, 7 + (d.z - 0.87) * 130, 0.15 * tw);              // 가까이: 크고 흐린 빛
      else if (d.z > 0.64) { const r = 1.1 + (d.z - 0.64) * 2.6; glow(g, '#F0DEC0', x, y, r * 3.4, 0.5 * tw); glow(g, '#FFF3DC', x, y, r * 1.3, 0.6 * tw); } // 중간: 또렷한 심 + 옅은 번짐
      else { g.globalAlpha = Math.min(1, (0.2 + 0.5 * d.z) * tw); g.fillStyle = '#EFE3CD'; const r = 0.7 + d.z * 1.1; g.fillRect(x - r / 2, y - r / 2, r, r); }                // 멀리: 작고 선명한 점
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* ================= 01 오프닝: 가운데 원(숫자와 함께 커졌다 작아짐) → 머리가 한 바퀴 더 돌고 → 밑으로 깔리는 밑줄 ================= */
  // 원은 화면 가운데에서 움직이지 않음. 바닥 가운데에서 갈라진 뒤, 선의 머리가 원을 따라 반시계로 한 바퀴 더 돌고
  // 원은 바닥으로 가라앉듯 작아지며 그 실이 밑줄로 차분히 깔림
  I.buildOpeningPath = (keep) => {
    const O = S.opening, R0 = clamp(Math.min(W, VH) * 0.03, 20, 29);
    const cx = W / 2, cy = Math.round(VH * 0.46);
    if (!keep) Object.assign(O, { mode: 'load', p: 0, alpha: 1, r: R0, s: 0, lp: 0, gap: 0, sheen: -1, lineW: 1.4, Lline: 140 });
    Object.assign(O, { R0, Rmax: R0 * 1.5, cx, cy });
    if (!O.R) O.R = R0;
    O.gy = cy + O.R;
    return O;
  };
  // 뱀이 지나갈 길: ① 지금의 원(꼬리→머리) ② 원 밖으로 조금 더 크게 도는 고리 ③ 왼쪽에서 아래로 휘어 ④ 로고 밑줄 자리로 곧게
  I.buildSnake = (O, lineY, Lline) => {
    const R = O.R, cx = O.cx, cy = O.cy, TAU = Math.PI * 2, Rb = R + Math.max(14, R * 0.34), ah0 = Math.PI / 2;
    const X = [], Y = [], push = (x, y) => { X.push(x); Y.push(y); };
    const nA = Math.ceil(TAU * R / 3);
    for (let i = 0; i <= nA; i++) { const a = lerp(ah0 + TAU, ah0, i / nA); push(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
    // 머리 한 바퀴(바닥→오른쪽→위→왼쪽→바닥): 원에서 서서히 벗어나 커지고, 뒤쪽 반 바퀴 동안 중심·반지름이 밑줄 시작점으로
    // 부드럽게 옮겨가 바닥에서 오른쪽으로 향하며 그대로 밑줄에 이어짐 (꺾임 없이 접선이 이어지는 나선)
    // 큰 고리는 반지름이 일정한 원: 원래 원의 바닥에 안쪽에서 맞닿아 같은 방향으로 이어지고(꺾임 없음),
    // 한 바퀴 도는 동안 중심만 아주 천천히 밑줄 시작점 쪽으로 옮겨가 바닥에서 오른쪽을 향하며 밑줄에 이어짐
    const iA = X.length - 1, x0 = cx - Lline / 2, x1 = cx + Lline / 2, Rl = R * 1.4;
    const c0x = cx, c0y = cy + R - Rl, c1x = x0, c1y = lineY - Rl, nB = Math.ceil(TAU * Rl / 2);
    for (let i = 1; i <= nB; i++) {
      const k = i / nB, a = ah0 - TAU * k, e = smooth(k);
      push(lerp(c0x, c1x, e) + Rl * Math.cos(a), lerp(c0y, c1y, e) + Rl * Math.sin(a));
    }
    const nD = Math.ceil(Lline / 3); for (let i = 1; i <= nD; i++) push(lerp(x0, x1, i / nD), lineY);
    const C = new Float32Array(X.length); for (let i = 1; i < X.length; i++) C[i] = C[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    O.path = { x: X, y: Y, c: C, Lc: C[iA], total: C[C.length - 1] }; O.Lline = Lline; O.k = 0;
    return O.path;
  };
  function drawOpening() {
    const O = S.opening; if (O.mode === 'off' || O.alpha <= 0.01) return;
    const ctx = g, TAU = Math.PI * 2;
    ctx.save(); ctx.translate(S.ox || 0, S.oy || 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = T.paper;
    const glowPath = new Path2D(); let head = null;
    const pt = (xc, yc, r, a) => [xc + r * Math.cos(a), yc + r * Math.sin(a)]; // 화면 좌표 · a=π/2가 바닥, a가 줄면 반시계
    // 원호 한 가닥 (꼬리 쪽은 가늘고 옅게)
    const arc = (xc, yc, r, a0, a1, w, taper) => {
      const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r / 3)); let [px, py] = pt(xc, yc, r, a0); glowPath.moveTo(px, py);
      for (let i = 1; i <= n; i++) {
        const k = i / n, [x, y] = pt(xc, yc, r, lerp(a0, a1, k)), tw = taper ? smooth(clamp(k / 0.35)) : 1;
        ctx.globalAlpha = O.alpha * (0.35 + 0.65 * tw); ctx.lineWidth = w * (0.45 + 0.55 * tw);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); glowPath.lineTo(x, y); px = x; py = y;
      }
    };
    if (O.mode === 'load') {
      // 처음부터 있는 옅은 원 + 숫자만큼 차오르는 원호 (100이면 완전한 원). 머리 발광 없음
      ctx.globalAlpha = O.alpha * 0.16; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(O.cx, O.cy, O.r, 0, TAU); ctx.stroke();
      if (O.p > 0.002) {
        const a1 = Math.PI / 2 + TAU * Math.min(1, O.p);
        ctx.globalAlpha = O.alpha; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(O.cx, O.cy, O.r, Math.PI / 2, a1); ctx.stroke();
        glowPath.arc(O.cx, O.cy, O.r, Math.PI / 2, a1);
      }
    } else if (O.mode === 'snake') {
      // 뱀처럼: 머리는 원에서 살짝 벗어나 더 크게 한 바퀴 돌고, 꼬리는 줄어들며 따라와 밑줄 자리에서 선이 됨
      // 시작 순간은 직전의 원과 똑같이 보이도록(같은 굵기·밝기), 꼬리 가늘어짐은 천천히 생김. 머리 발광 없음
      // 원이 아직 커지는 중이면 길 전체를 원 중심 기준으로 같은 비율로 키움 (커지는 것과 풀리는 것이 동시에)
      const sc = O.R ? O.r / O.R : 1, SX = (i) => O.cx + (P.x[i] - O.cx) * sc, SY = (i) => O.cy + (P.y[i] - O.cy) * sc;
      // 속도 그래프: 원이 커지는 동안 스르르 풀리기 시작해 점점 빨라지고, 마지막 35%에서 부드럽게 내려앉음 (가속 구간과 감속 구간의 속도가 이어짐)
      const P = O.path, k = clamp(O.k), u = (k - 0.65) / 0.35, ek = k < 0.65 ? 0.686 * (k / 0.65) ** 1.7 : 0.686 + 0.314 * (1 - (1 - u) ** 2);
      const h = lerp(P.Lc, P.total, ek);
      // 길이: 머리가 곧은 밑줄 구간에 들어서는 순간 정확히 밑줄(로고) 길이가 되고, 그 뒤로는 늘거나 줄지 않음
      const q = clamp((h - P.Lc) / Math.max(1, P.total - O.Lline - P.Lc));
      const len = lerp(lerp(P.Lc, Math.max(O.Lline, P.Lc * 0.6), smooth(clamp(q / 0.3))), O.Lline, EASE.inOut(clamp((q - 0.2) / 0.8)));
      const a = Math.max(0, h - len), c = P.c, n = c.length, tp = smooth(clamp(k / 0.25)) * (1 - smooth(clamp((k - 0.8) / 0.2)));
      let i0 = 0; while (i0 < n - 1 && c[i0 + 1] < a) i0++;
      let i1 = i0; while (i1 < n - 1 && c[i1] < h) i1++;
      const span = Math.max(1, i1 - i0); glowPath.moveTo(SX(i0), SY(i0));
      for (let i = i0 + 1; i <= i1; i++) {
        const tk = (i - i0) / span, tw = 1 - tp * (1 - smooth(clamp(tk / 0.4)));
        ctx.globalAlpha = O.alpha * (0.3 + 0.7 * tw); ctx.lineWidth = 1.6 * (0.4 + 0.6 * tw);
        ctx.beginPath(); ctx.moveTo(SX(i - 1), SY(i - 1)); ctx.lineTo(SX(i), SY(i)); ctx.stroke(); glowPath.lineTo(SX(i), SY(i));
      }
    } else if (O.mode === 'spin') {
      // 바닥 가운데가 갈라지고, 머리가 원을 따라 반시계로 한 바퀴 더 돎
      const ah = Math.PI / 2 - O.gap / 2 - TAU * O.s;
      arc(O.cx, O.cy, O.R, ah + TAU - O.gap, ah, 1.6, true); head = pt(O.cx, O.cy, O.R, ah);
    } else if (O.mode === 'lay') {
      // 원은 바닥으로 가라앉듯 작아지고, 그만큼의 실이 밑줄로 깔림
      const p = O.lp, r = O.R * (1 - p), xc = O.cx - (O.Lline / 2) * p, yc = O.gy - r, ac = Math.PI / 2 - (O.gap / 2) * (1 - p);
      if (r > 0.6) arc(xc, yc, r, ac + TAU - O.gap, ac, 1.6, true);
      const [sx] = pt(xc, yc, r, ac), ex = xc + O.Lline * p;
      ctx.globalAlpha = O.alpha; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx, O.gy); ctx.lineTo(ex, O.gy); ctx.stroke();
      glowPath.moveTo(sx, O.gy); glowPath.lineTo(ex, O.gy); head = [ex, O.gy];
    } else if (O.mode === 'line') {
      if (O.follow) O.follow(); // 로고·글자 위치와 밑줄 끝을 같은 프레임에 맞춤
      if (O.full) { O.lineXa = -60 - (S.ox || 0); O.lineXb = W + 60 - (S.ox || 0); } // 화면 끝에서 끝까지 (창 크기가 바뀌어도)
      ctx.globalAlpha = O.alpha; ctx.lineWidth = lerp(1.6, O.lineW, O.even || 0);
      ctx.beginPath(); ctx.moveTo(O.lineXa, O.lineY); ctx.lineTo(O.lineXb, O.lineY); ctx.stroke();
      glowPath.moveTo(O.lineXa, O.lineY); glowPath.lineTo(O.lineXb, O.lineY);
    }
    ctx.globalCompositeOperation = DAY ? 'multiply' : ADD; ctx.globalAlpha = O.alpha * (DAY ? 0.08 : 0.12); ctx.lineWidth = 9; ctx.strokeStyle = DAY ? '#DDA04C' : '#F3DFC0'; ctx.stroke(glowPath);
    ctx.globalCompositeOperation = ADD; if (head) { glow(ctx, '#FFE7C2', head[0], head[1], 18, 0.5 * O.alpha); glow(ctx, '#FFFFFF', head[0], head[1], 4.5, 0.9 * O.alpha); }
    if (O.mode === 'line' && O.sheen >= 0) { const sx = lerp(O.lineXb, O.lineXa, O.sheen), a = Math.sin(Math.PI * clamp(O.sheen)) * O.alpha; glow(ctx, '#FFE2B8', sx, O.lineY, 90, 0.35 * a); glow(ctx, '#FFFFFF', sx, O.lineY, 10, 0.8 * a); }
    ctx.restore();
  }

  /* ================= 실: 장력 있는 줄(파동) + 연사(꼬인 가닥) ================= */
  const NF = 6;
  class Thread {
    constructor(o) {
      Object.assign(this, {
        color: '#CFC6B6', prev: null, dye: 1.2, y: VH * 0.5, amp: 0, alpha: 1, split: 1, splitFront: 1.4, waveFront: 2, tip: 0, sheen: 0, // tip: 실의 오른쪽 끝 (0 = 화면 밖 · 1 = 화면 가운데)
        energy: 0,
        side: 0, seed: Math.random() * 100, labelEl: null, labelAlpha: 0, labelBelow: false, cycleK: 0,
        drop: 1, dropY: -130, out: 0, reach: 1, // drop: 위에서 내려온 정도(머리 먼저) · out: 꼬리까지 오른쪽으로 빠져나간 정도 · reach: 화면 옆에서 천까지 뻗은 정도
        feed: 0, feedSide: -1, ax: 0, ay: 0, owner: null, run: -1, twP: 0, nzP: 0, // run: 실 위의 모든 것이 흐르는 방향 (-1 = 오른쪽→왼쪽)
        rx: { lift: 0, sag: 0, near: 0, gap: 0, glow: 0, dark: 0, hop: 0, wave: 0, shake: 0 }, rv: {}, rt: {}, rest: {}, rEnd: 0, // rx: 감정 단어에 실이 반응한 정도 · rt: 향하는 값 · rest: 답 전체의 결로 머무는 값
      }, o);
      if (!this.prev) this.prev = this.color;
      this.n = S.mobile ? 72 : 96; this.off = new Float32Array(this.n); this.vel = new Float32Array(this.n); this.rip = new Float32Array(this.n); this.pulses = [];
      const mate = S.threads[0]; this.sw = mate ? mate.sw + 2.2 : this.seed; this.swell = 0; this.nextPulse = 0.4; // 두 번째 실은 첫 실과 물결을 어긋나게 시작 (겹쳐 붙지 않게)
      this.px = new Float32Array(this.n); this.py = new Float32Array(this.n); this.arc = new Float32Array(this.n);
      this.layout();
    }
    // 감정 단어에 반응: 0.8초 안에 부드럽게 옮겨 가 머물다가, 천천히 제자리로 (용수철이라 튀거나 꺾이지 않음)
    feel(to, hold = 2.6) { this.rt = Object.assign({}, this.rest, to); this.rEnd = S.t + hold; }
    stepFeel(dt) {
      const back = S.t > this.rEnd, k = back ? 5 : 32, c = 2 * Math.sqrt(k), m = S.mobile ? 0.6 : 1, n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n;
      for (const p in this.rx) { const want = ((back ? this.rest[p] : this.rt[p]) || 0) * (p === 'near' || p === 'glow' || p === 'dark' ? 1 : m); let v = this.rv[p] || 0; for (let i = 0; i < n; i++) { v += ((want - this.rx[p]) * k - c * v) * h; this.rx[p] += v * h; } this.rv[p] = v; }
    }
    shown() { if (this.cycleK <= 0) return this.color; return mix(this.color, hslToHex(S.t * 70 + this.seed * 9, 0.45, 0.62), this.cycleK * 0.7); }
    headX() { return lerp(W + 40, W / 2, this.tip) + this.out * 500; }
    tailX() { return lerp(-40, W + 60, this.out); }
    lenK() { return (W + 80) / (this.headX() + 40); } // 실이 짧아져도 빛의 속도·길이는 화면에서 그대로
    // 이중나선: 두 실이 만나는 자리(x0)에서 꼬이기 시작해 오른쪽으로 갈수록 폭이 다 차오름. 무늬는 실과 한 몸으로 오른쪽으로 흘러감
    helixPh(x) { return (x - W / 2 - S.helix.shift - (this.tailX() + 40)) * 0.0105; }
    baseY(x) {
      const Hx = S.helix; if (Hx.k <= 0.001 || !this.side) return this.y;
      const R = Math.min(420, W * 0.4), join = smooth(clamp((x - Hx.x0 + R) / R)), env = smooth(clamp((x - Hx.x0 + R * 0.15) / (R * 0.85)));
      return lerp(this.y, Hx.yc + this.side * Hx.w * env * Math.sin(this.helixPh(x)), Hx.k * join);
    }
    helixDepth(x) { return this.side * Math.cos(this.helixPh(x)); }
    // 끝이 화면 안에 보이는 정도 [왼쪽 끝, 오른쪽 끝]: 보이는 끝은 한 점으로 가늘어짐
    ends() { const r = this.feed > 0.5 ? clamp((1 - this.reach) * 10) : 0, l = this.feedSide < 0; return [Math.max(this.out > 0.01 ? 1 : 0, l ? 0 : r), Math.max(this.tip > 0.01 ? 1 : 0, l ? r : 0)]; }
    layout() {
      const n = this.n, fe = this.feed, wob = 1 - 0.6 * S.helix.k;
      const ex = this.feedSide < 0 ? -40 : W + 40, ey = this.ay + 26;
      let acc = 0; const hx = this.headX(), tx = this.tailX();
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), sx = lerp(tx, hx, u);
        let x = sx, y = this.baseY(sx) + this.off[i] * this.amp * wob;
        if (this.drop < 1) y = lerp(this.dropY, y, fade(clamp(this.drop * 2.15 - 1.15 * (1 - u)))); // 머리가 먼저 내려오고 몸이 그 뒤를 따라옴
        if (fe > 0) {
          const fu = (this.feedSide < 0 ? u : 1 - u) * this.reach; // 오른쪽 실패에서 오는 실도 화면 위 순서는 그대로 (중간에 뭉치지 않게)
          const R = this.rx, q = Math.sin(Math.PI * fu), taut = 1 - 0.8 * clamp(R.near); // near: 실이 당겨져 천 쪽으로 곧게 · gap: 두 실의 바깥이 위아래로 벌어짐
          const fx = lerp(ex, this.ax, fu), fy = lerp(ey - 22 * clamp(R.near) + this.feedSide * R.gap, this.ay, fu) + q * (22 * taut + R.sag - R.lift - R.hop * Math.sin(S.t * 4.6) ** 2 + R.wave * Math.sin(S.t * 3.1 + fu * 4.5 + (this.feedSide < 0 ? 0 : Math.PI)) + R.shake * Math.sin(S.t * 43 + fu * 70)) + this.off[i] * 0.45 * this.amp * q;
          x = lerp(x, fx, fe); y = lerp(y, fy, fe);
        }
        this.px[i] = x; this.py[i] = y;
        if (i) acc += Math.hypot(x - this.px[i - 1], y - this.py[i - 1]); this.arc[i] = acc;
      }
    }
    update(dt) {
      const n = this.n, sub = 2, h = dt / sub, ampPx = S.mobile ? 0.7 : 1, m = S.mouse;
      this.energy *= Math.exp(-dt / 1.4); this.stepFeel(dt);
      // 화면은 실의 머리를 따라 오른쪽으로 가는 중 → 실 위의 파동·꼬임·빛은 모두 오른쪽에서 생겨 왼쪽으로 지나감
      // (베틀에서는 천에서 나와 저마다 가까운 화면 끝으로: 왼쪽 실은 왼쪽, 오른쪽 실은 오른쪽으로)
      const want = this.feedSide > 0 && this.feed > 0.5 ? 1 : -1; this.run += (want - this.run) * Math.min(1, dt * 2.5);
      this.twP += 2.6 * this.run * dt; this.nzP += 0.5 * this.run * dt;
      // ① 유영: 넓은 물결 하나가 늘 같은 높이·간격·속도로 오른쪽에서 왼쪽으로 미끄러져 지나감.
      //    물결 사이 간격은 화면 폭보다 조금 넓고, 한 자리에서 보면 약 9.5초에 한 번 느긋하게 오르내림
      this.swell += (Math.min(1, this.energy) - this.swell) * Math.min(1, dt * 0.8); // 쓰는 동안에만 아주 조금 높아짐
      this.sw += 0.66 * this.run * dt;
      const wk = (Math.PI * 2) / (S.mobile ? 560 : W * 1.2), wA = 40 * ampPx * (1 + this.swell * 0.1);
      // ② 마우스가 실을 스치면 그때만 잔물결이 일어나 퍼져 사라짐 (가만히 올려 둔 마우스가 실을 붙잡아 흐름을 멈추지 않게)
      const mv = Math.hypot(m.x - this.mx, m.y - this.my) / Math.max(dt, 0.008); this.mx = m.x; this.my = m.y;
      this.stir = (this.stir || 0) + ((mv < 9000 ? clamp(mv / 700) : 0) - (this.stir || 0)) * Math.min(1, dt * 6);
      const R = this.rip, V = this.vel;
      for (let s = 0; s < sub; s++) {
        for (let i = 1; i < n - 1; i++) {
          let F = 0;
          if (this.stir > 0.02 && this.amp > 0.2) { const dx = this.px[i] - m.x, dy = this.py[i] - m.y, d = Math.hypot(dx, dy); if (d < 170) F = (dy >= 0 ? 1 : -1) * 650 * this.stir * smooth(1 - d / 170) * smooth(clamp(Math.abs(dy) / 24)); }
          V[i] += (430 * (R[i - 1] + R[i + 1] - 2 * R[i]) - 4 * R[i] - 2.6 * V[i] + F) * h;
        }
        for (let i = 1; i < n - 1; i++) R[i] += V[i] * h;
        R[0] += (R[1] - R[0]) * Math.min(1, 20.7 * h); R[n - 1] += (R[n - 2] - R[n - 1]) * Math.min(1, 20.7 * h); // 양 끝으로 빠져나감
      }
      // waveFront: 물결이 도착한 자리 (0 = 아직 오른쪽 끝, 1.65 이상 = 실 전체). 오른쪽 끝부터 물결이 차오르며 왼쪽으로 번져 감
      // 물결은 실의 끝에서부터의 거리로 정해짐: 끝이 화면 안으로 들어올 때 물결도 실과 한 몸으로 함께 들어옴
      const hl = this.headX() - this.tailX(); for (let i = 0; i < n; i++) { const u = i / (n - 1), x = (u - 1) * hl; const o = R[i] + wA * Math.sin(wk * x - this.sw); this.off[i] = o * smooth(clamp((this.waveFront - (1 - u)) / 0.6)); }
      // ③ 실 가운데를 흐르는 빛: 끊이지 않게 일정한 간격으로 이어지고(쓰는 동안 더 자주) · u는 지나온 비율, d는 방향
      this.nextPulse -= dt * (1 + Math.min(1, this.energy) * 0.9) * (1 - 0.85 * clamp(this.rx.dark)); // 빛이 꺼진 실에는 흐르는 빛도 뜸해짐
      if (this.alpha > 0.2 && this.nextPulse <= 0) { this.nextPulse = 1.5 + Math.random() * 1.1; this.pulses.push({ d: want, u: -0.02, v: 0.095 + Math.random() * 0.035 + Math.min(1, this.energy) * 0.04, len: 0.11 + Math.random() * 0.07, a: 0.75 + Math.random() * 0.25 }); }
      for (let i = this.pulses.length - 1; i >= 0; i--) { const p = this.pulses[i]; p.u += p.v * this.lenK() * dt; if (p.u - p.len * this.lenK() > 1) this.pulses.splice(i, 1); }
      this.layout();
    }
    pointAt(u) { const i = clamp(u) * (this.n - 1), a = Math.floor(i), b = Math.min(this.n - 1, a + 1), k = i - a; return [lerp(this.px[a], this.px[b], k), lerp(this.py[a], this.py[b], k)]; }
    yAt(x) { const i = clamp((x + 40) / (this.headX() + 40)) * (this.n - 1), a = Math.floor(i), b = Math.min(this.n - 1, a + 1); return lerp(this.py[a], this.py[b], i - a); }
    gradient(ctx, dl, a, fade) { // 염색 앞부분: 왼쪽에서부터 새 색이 번짐
      const gr = ctx.createLinearGradient(this.px[0], this.py[0], this.px[this.n - 1], this.py[this.n - 1]);
      const c = shade(vis(this.shown()), dl), p = shade(vis(this.prev), dl), d = clamp(this.dye, 0, 1.2);
      const [tA, tB] = fade ? this.ends() : [0, 0], ea = tB === 1 ? 0 : a * (1 - tB), fs = 1 - Math.min(0.5, 46 / (this.headX() + 40)); // 번짐은 실의 끝으로 갈수록 스러짐 (끝이 뭉툭하게 보이지 않게)
      if (d >= 1.1) { gr.addColorStop(0, rgba(c, a * (1 - tA))); if (tA) gr.addColorStop(1 - fs, rgba(c, a)); if (tB) gr.addColorStop(fs, rgba(c, a)); gr.addColorStop(1, rgba(c, ea)); return gr; }
      gr.addColorStop(0, rgba(c, a)); gr.addColorStop(clamp(d - 0.07), rgba(c, a)); gr.addColorStop(clamp(d), rgba(mix(c, DAY ? '#F3B04C' : '#FFF1D6', DAY ? 0.7 : 0.5), a)); gr.addColorStop(clamp(d + 0.06), rgba(p, a)); if (!ea && d + 0.06 < fs) gr.addColorStop(fs, rgba(p, a)); gr.addColorStop(1, rgba(p, ea));
      return gr;
    }
    // 나선의 뒤쪽 가닥: 꼬이기 시작하는 자리부터 차츰 어두워짐
    farGradient(ctx, dl, a) {
      const n = this.n, x0 = this.px[0], sp = Math.max(1, this.px[n - 1] - x0), at = (x) => clamp((x - x0) / sp), c = shade(vis(this.shown()), dl), R = Math.min(420, W * 0.4), b = a * lerp(1, 0.65, S.helix.k);
      const gr = ctx.createLinearGradient(x0, this.py[0], this.px[n - 1], this.py[n - 1]);
      gr.addColorStop(0, rgba(c, S.helix.x0 < x0 - R ? b : a)); gr.addColorStop(at(S.helix.x0 - R * 0.15), rgba(c, a)); gr.addColorStop(at(S.helix.x0 + R * 0.6), rgba(c, b)); gr.addColorStop(1, rgba(c, b)); return gr;
    }
    // 가닥 경로를 꼬임의 앞/뒤, 나선의 앞/뒤로 나눠 담음
    buckets() {
      const n = this.n, [tA, tB] = this.ends(), B = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], helixOn = S.helix.k > 0.05 && this.side;
      const twK = 0.024, spl = this.split;
      for (let fi = 0; fi < NF; fi++) {
        const ph0 = (fi / NF) * Math.PI * 2; let prevKey = -1;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1), x = this.px[i], y = this.py[i];
          const tx = i < n - 1 ? this.px[i + 1] - x : x - this.px[i - 1], ty = i < n - 1 ? this.py[i + 1] - y : y - this.py[i - 1], tl = Math.hypot(tx, ty) || 1;
          const nx = -ty / tl, ny = tx / tl, sf = smooth(clamp((this.splitFront - (1 - u)) / 0.3)); // 선이 실로 풀리는 것도 오른쪽에서 시작
          const th = ph0 + this.arc[i] * twK - this.twP; // 꼬임이 run 방향으로 흘러감
          const end = lerp(1, smooth(clamp((n - 1 - i) / 5)), tB) * lerp(1, smooth(clamp(i / 5)), tA); // 화면 안에 보이는 끝은 올이 한 점으로 모이며 가늘어짐
          const r = (0.7 + 2.6 * spl * sf) * end * (0.8 + 0.5 * noise(fi * 3.7 + this.seed, this.arc[i] * 0.008 - this.nzP));
          const o = r * Math.sin(th), fd = Math.cos(th) >= 0 ? 1 : 0, hd = helixOn ? (this.helixDepth(x) >= 0 ? 1 : 0) : 1;
          const key = hd * 2 + fd, X = x + nx * o, Y = y + ny * o;
          if (key !== prevKey) { if (prevKey >= 0) B[prevKey].lineTo(X, Y); B[key].moveTo(X, Y); prevKey = key; } else B[key].lineTo(X, Y);
        }
      }
      return B;
    }
  }
  I.Thread = Thread;
  function drawThreads() {
    const list = S.threads.filter((t) => t.alpha > 0.01); if (!list.length) return;
    const ctx = g; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const t of list) { t.alpha0 = t.alpha; t.alpha *= 1 - 0.62 * clamp(t.rx.dark); }
    const data = list.map((t) => ({ t, B: t.buckets() }));
    ctx.globalCompositeOperation = ADD;
    for (const { t } of data) {
      const spine = new Path2D(); spine.moveTo(t.px[0], t.py[0]); for (let i = 1; i < t.n; i++) spine.lineTo(t.px[i], t.py[i]);
      if (DAY) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.translate(2, 7); ctx.strokeStyle = '#B79A78'; ctx.globalAlpha = 0.11 * t.alpha * clamp(t.split); ctx.lineWidth = 9; ctx.stroke(spine); ctx.lineWidth = 4; ctx.stroke(spine); ctx.restore(); } // 종이 위에 지는 실의 옅은 그림자
      ctx.strokeStyle = t.gradient(ctx, 0.08, 0.07 * t.alpha, true); ctx.lineWidth = 14; ctx.stroke(spine);
      ctx.strokeStyle = t.gradient(ctx, 0.12, 0.12 * t.alpha, true); ctx.lineWidth = 4; ctx.stroke(spine);
      const gw = clamp(t.rx.glow, 0, 1.4); if (gw > 0.01) { const c = DAY ? '#F0A838' : mix(t.shown(), '#FFD08A', 0.55); ctx.strokeStyle = c; for (const [w, a] of [[22, 0.07], [11, 0.12], [4.5, 0.2]]) { ctx.lineWidth = w; ctx.globalAlpha = a * gw * t.alpha; ctx.stroke(spine); } ctx.globalAlpha = 1; } // 따뜻하게 밝아짐
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const dF = DAY ? -0.02 : 0.06, dB = DAY ? 0.1 : -0.16; // 뒤쪽 가닥은 바탕 쪽으로 물러남 (어둠에서는 어둡게, 종이에서는 옅게)
    for (let key = 0; key < 4; key++) for (const { t, B } of data) {
      const front = key & 1, near = key >> 1;
      ctx.strokeStyle = near ? t.gradient(ctx, front ? dF : dB, (front ? 0.95 : 0.6) * t.alpha) : t.farGradient(ctx, front ? dF : dB, (front ? 0.95 : 0.6) * t.alpha);
      ctx.lineWidth = front ? 1.15 : 0.95; ctx.stroke(B[key]);
    }
    ctx.globalCompositeOperation = ADD;
    for (const { t } of data) {
      const hl0 = DAY ? '#FFFFFF' : mix(t.shown(), '#FFF4DE', 0.55);
      for (const p of t.pulses) { const hl = p.col && !DAY ? mix(p.col, '#FFF4DE', 0.25) : p.col ? vis(p.col) : hl0;
        const a = clamp(p.u - p.len * t.lenK()), b = clamp(p.u); if (b - a < 0.005) continue;
        const N = t.n - 1, at = (q) => t.pointAt(p.d > 0 ? q : 1 - q), [tx, ty] = at(a), [hx, hy] = at(b); // 꼬리 끝 → 머리 (마디에 맞춰 끊기지 않고 매끄럽게)
        const path = new Path2D(); path.moveTo(tx, ty); for (let q = Math.floor(a * N) + 1; q < b * N; q++) path.lineTo(...at(q / N)); path.lineTo(hx, hy);
        const gr = ctx.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, rgba(hl, 0)); gr.addColorStop(0.6, rgba(hl, 0.3)); gr.addColorStop(1, rgba(hl, 1));
        // 긴 꼬리를 끌고 가는 빛: 넓고 옅은 번짐 + 또렷한 심 + 머리의 빛. 화면 밖에서 들어와 화면 밖으로 나감
        const pa = p.a * t.alpha * smooth(clamp(p.u / 0.06)); ctx.strokeStyle = gr;
        ctx.globalAlpha = (DAY ? 0.34 : 0.14) * pa; ctx.lineWidth = 10; ctx.stroke(path);
        ctx.globalAlpha = (DAY ? 0.95 : 0.55) * pa; ctx.lineWidth = DAY ? 3 : 2.3; ctx.stroke(path);
        if (p.u <= 1) { glow(ctx, hl, hx, hy, 17, (DAY ? 0.5 : 0.24) * pa); glow(ctx, '#FFFFFF', hx, hy, 4.5, (DAY ? 0.8 : 0.4) * pa); }
      }
      if (t.sheen > 0 && t.sheen < 1) { const [sx, sy] = t.pointAt(t.sheen); glow(ctx, '#FFE7C4', sx, sy, 70, 0.3 * Math.sin(Math.PI * t.sheen) * t.alpha); }
    }
    ctx.restore(); for (const t of list) t.alpha = t.alpha0;
    for (const t of list) if (t.labelEl) {
      const lx = S.mobile ? 18 : Math.max(28, W * 0.05), u = (lx + 40) / (t.headX() + 40);
      let [x, y] = t.feed > 0.5 ? t.pointAt(0.35) : t.pointAt(u);
      if (S.mobile && t.feed <= 0.5) { const y2 = t.yAt(lx + 48); y = t.labelBelow ? Math.max(y, y2) : Math.min(y, y2); } // 좁은 화면은 물결이 가팔라 이름이 실에 닿지 않게
      t.labelEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y + (t.labelBelow ? 12 : -32))}px)`;
      t.labelEl.style.opacity = (t.labelAlpha * t.alpha * smooth(clamp((t.drop - 0.75) / 0.25))).toFixed(3); // 실이 다 내려온 뒤에 이름이 맺힘
    }
  }

  /* ================= 베틀: 두 실이 직접 오가며 짜는 천 ================= */
  const CHUNK = 48, MARGIN = 3;
  // 고른 무늬(weaves.js)의 한 칸. n: 그 무늬로 짠 몇 번째 단 · c: 칸. 바탕은 결이 보이게 씨실과 날실을 섞고, 무늬 실은 위로 떠서 또렷하게
  const unpacked = new Map();
  function weaveMap(id) {
    let m = unpacked.get(id); if (m) return m; const D = I.WEAVE_CELLS && I.WEAVE_CELLS[id]; if (!D) return null;
    const a = new Uint8Array(D.n * 64); let k = 0; for (const [, ch, n] of D.d.matchAll(/([a-z])(\d*)/g)) { const z = k + (+n || 1); a.fill(ch.charCodeAt(0) - 97, k, z); k = z; }
    m = { a, n: D.n, p: D.p }; unpacked.set(id, m); return m;
  }
  function weaveCell(v, n, c, nW, seed, colors, off = 0) { // off: 옆으로 밀려 짜인 자리 (엇갈림)
    const m = weaveMap(v.id); if (!m) return null;
    const edge = c < 2 ? 'me' : c >= nW - 2 ? 'them' : null, j = ((strHash(seed + ':' + c) % 1000) / 1000 - 0.5) * 0.06, gr = m.p[0], warp = shade(gr, 0.05);
    if (edge) return { t: (c + n) % 3 ? 1 : 0, col: shade(vis(colors[edge]), j), w: shade(vis(colors[edge]), -0.06), raw: 1, g: 1, edge: 1 }; // 가장자리는 늘 두 사람의 실: 왼쪽은 나, 오른쪽은 그 사람
    n += v.off || 0; // 시연은 무늬가 시작하는 자리를 정해 둠
    const i = m.a[(((n % m.n) + m.n) % m.n) * 64 + ((((c + off + Math.floor((64 - nW) / 2)) % 64) + 64) % 64)];
    if (!i) return { t: (c + n) % 4 ? 1 : 0, col: shade(gr, j), w: warp, raw: 1, g: 1 };
    const col = v.ours ? shade(vis(colors[i % 2 ? 'me' : 'them']), i > 2 ? 0.07 : 0) : m.p[i];
    return { t: 1, col: shade(col, j), w: warp, raw: 1, g: 1, pat: i };
  }
  I.weaveMap = weaveMap;
  const CLEAR = { parent: 27, friend: 27, sibling: 30, spouse: 30, colleague: 34, couple: 56 }; // 무늬가 또렷해지기까지의 글자 수 (08)
  const BEAT_RPS = 2.6; // (v7) 반응 박자의 빠르기(초당 단 수). 손으로 쓸 때 베틀 빠르기와 비슷하게
  class Loom {
    constructor(o) {
      Object.assign(this, { pattern: 2, colors: { me: '#C47A4E', them: '#5C8C84' }, names: { me: '', them: '' }, chapter: 0, alpha: 1, amberLive: false }, o);
      this.rows = []; this.chunks = []; this.motifs = []; this.notes = []; this.p = 0; this.filled = 0; this.budget = 0; this.auto = 0; this.autoTarget = 0; this.speed = 0;
      this.weaveCount = 0; this.libK = 0; this.letters = 0; this.clear = 0.6; this.sr = 0; this.groupStart = { me: 0, them: 0 }; this.mark = { row: 0, p: 0 }; this.warpOn = 0; this.shed = 0;
      this.wins = []; this.spots = []; this.answers = []; this.ans = null; this.ctx = {}; this.mood = 0; this.moodTo = 0; this.rew = 0; // 감정 반응 (react.js): 답 하나 = 띠 하나, 반응은 그 띠 안의 구간에서만
      this.glowLine = null; this.layer = document.createElement('canvas'); this.lctx = this.layer.getContext('2d');
      this.layout(); this.startRow();
    }
    layout() {
      const mob = S.mobile;
      if (!this.nW) { this.cell = mob ? 6 : 7; this.rh = mob ? 4 : 4.5; this.nW = Math.round((mob ? W * 0.78 : Math.min(W * 0.32, 440)) / this.cell); this.warpDrop = new Array(this.nW).fill(0); }
      else { // 창 크기가 바뀌면 짜던 천도 같은 비율로 (칸 수는 그대로, 칸 크기만)
        const b = mob ? 6 : 7; let cell = (mob ? W * 0.78 : Math.min(W * 0.32, 440)) / this.nW; if (Math.abs(cell - b) < 0.1) cell = b;
        if (Math.abs(cell - this.cell) > 0.01) { this.cell = cell; this.rh = cell * (mob ? 4 / 6 : 4.5 / 7); this.chunks = []; for (const r of this.rows) r.painted = false; }
      }
      this.cw = this.nW * this.cell; this.x0 = Math.round((W - this.cw) / 2);
      this.fellY = Math.round(mob ? (S.kb ? VH * 0.36 : VH * 0.42) : VH * 0.5);
    }
    ownerFor(count) { return Math.floor(count / 2) % 2 === 0 ? 'me' : 'them'; }
    startRow() {
      const i = this.rows.length, o = this.ownerFor(this.weaveCount);
      const dir = o === 'me' ? (this.weaveCount % 2 === 0 ? 1 : -1) : this.weaveCount % 2 === 0 ? -1 : 1;
      const r = rng(strHash('row' + i) + 7);
      const row = { i, o, dir, ch: this.chapter, cells: new Array(this.nW).fill(null), lib: this.lib, n: this.weaveCount - this.libK, amber: this.amberLive || this.chapter === I.AMBER_CHAPTER, done: false, painted: false, slub: (r() - 0.5) * 0.09 };
      if (this.weaveCount % 2 === 0) this.groupStart[o] = i;
      this.rows.push(row); this.live = row; this.p = 0; this.filled = 0;
      return row;
    }
    colOf(row, k) { return row.dir > 0 ? k : this.nW - 1 - k; }
    headCol() { return this.colOf(this.live, Math.min(this.nW - 1, Math.floor(this.p))); }
    cellAt(row, c) {
      const r = row.i; this.weave = I.PATTERNS[this.pattern].f;
      for (let k = this.wins.length - 1; k >= 0; k--) { // 감정 반응이 짜이는 구간이면, 미리 계산해 둔 칸을 그대로
        const w = this.wins[k]; if (r < w.r0 || r >= w.r0 + w.rows || !w.out) continue;
        const q = Object.assign({}, w.out[r - w.r0][c]); if (q.full && this.clear >= 1) { q.col = q.full; delete q.full; } return q;
      }
      return this.rawCell(row, c);
    }
    // 반응 없이 무늬대로 짠 칸 (off: 옆으로 밀린 자리). 03 아쉬움 장은 바탕만 앰버빛으로 옅게 (최대 13%)
    rawCell(row, c, off = 0) {
      const P = I.PATTERNS[this.pattern].f, r = row.i;
      const up = P(r, c), j = ((strHash(r + ':' + c) % 1000) / 1000 - 0.5) * 0.05;
      let col = shade(this.colors[row.o], row.slub + j + (this.mood > 0 ? 0.03 * this.mood : 0)), t = up === null ? 2 : up ? 1 : 0;
      const V = row.lib && weaveCell(row.lib, row.n, c, this.nW, r, this.colors, off); // 무늬를 골라(뽑아) 짜는 중이면 그 무늬의 실
      if (V) { t = V.t; col = V.col; if (this.clear < 1 && c > 1 && c < this.nW - 2) { V.full = col; col = mix(shade(weaveMap(row.lib.id).p[0], j), col, this.clear); } }
      let nst = 0;
      for (const m of this.motifs) {
        if (r < m.r0 || r >= m.r0 + m.rows) continue;
        const res = motifCell(m, r - m.r0, c, this); if (res && V && V.pat && !m.ember) continue; // 가로로 끊지 않음(09): 단어 무늬도 무늬 칸은 덮지 않고 빈 바탕에만
        if (res) { t = res.t; if (res.col) { col = shade(res.col, j * 0.6); if (V) V.g = V.raw = 0; } if (m.ember) row.amber = true; if (res.nstar) nst = 1; }
      }
      const base = { t, col }; if (nst) base.nstar = 1; /* 이름 별 칸: 감정 반응(자수)이 덮지 않게 표시 */ if (V) { base.w = V.w; base.raw = V.raw; base.g = V.g; if (V.full && V.g) base.full = V.full; if (V.pat && V.g) base.pat = V.pat; if (V.edge) base.edge = 1; } else if (c < 2 || c >= this.nW - 2) base.edge = 1;
      if (row.ch === I.AMBER_CHAPTER && !base.edge && !base.pat && base.raw) { const k = 0.1 + 0.03 * Math.sin(r * 0.37); base.col = mix(base.col, '#C98A4A', k); if (base.full) base.full = mix(base.full, '#C98A4A', k); }
      return base;
    }
    // 아직 짜이지 않은 단도 같은 칸을 미리 알 수 있게: 그 단의 주인 · 무늬 순서
    meta(r) {
      if (this.rows[r]) return this.rows[r]; const d = r - this.live.i, n = this.weaveCount + d, x = rng(strHash('row' + r) + 7);
      return { i: r, o: this.ownerFor(n), ch: this.chapter, lib: this.lib, n: n - this.libK, slub: (x() - 0.5) * 0.09 };
    }
    lag() { let m = 0; for (let k = Math.max(0, this.wins.length - 3); k < this.wins.length; k++) { const w = this.wins[k]; m = Math.max(m, w.r0 + w.rows - this.live.i); } return m; } // 아직 짜이지 않고 기다리는 반응의 단 수
    // 무늬 바꾸기(11): 이미 짜인 부분은 그대로 두고, 무늬 바꿈 띠(5단)를 지나 새 무늬로 이어 짬. 천을 가로지르는 두꺼운 띠는 이 경우 하나뿐
    setWeave(v, seam = true) {
      const prev = this.rows[this.live.i - 1]; if (seam && (this.p > 0.5 || (prev && prev.o !== 'line'))) this.addBand(v);
      if (this.ans) for (const w of this.ans.wins) if (w.r0 + w.rows > this.live.i - 1) { if (w.r0 >= this.live.i - 1) w.r0 = this.live.i; else w.rows = this.live.i - 1 - w.r0; w.pending = true; } // 솔기 너머로는 반응이 이어지지 않음 (아직 시작하지 않은 구간은 새 무늬에서)
      this.lib = v; this.libK = this.weaveCount; if (!seam) this.clear = 0.6; Object.assign(this.live, { lib: v, n: 0 });
      if (this.filled) { const k = this.filled; this.filled = 0; while (this.filled < k) { const c = this.colOf(this.live, this.filled); this.live.cells[c] = this.cellAt(this.live, c); this.filled++; } }
      this.setMark();
    }
    // 처음에는 무늬가 흐릿하다가, 이야기가 어느 만큼 쌓이면 0.8초에 걸쳐 또렷해짐
    clarify(dt) {
      if (this.clear >= 1 || !this.lib || this.letters < (CLEAR[this.bundle] || 30)) return;
      this.clear = Math.min(1, this.clear + dt / 2); const k = this.clear;
      for (const row of this.rows) { if (!row.lib) continue; let hit = false; const gr = weaveMap(row.lib.id); if (!gr) continue;
        row.cells.forEach((c) => { if (c && c.full) { c.col = k >= 1 ? c.full : mix(gr.p[0], c.full, k); hit = true; if (k >= 1) delete c.full; } }); if (hit && row.painted) { this.unpaintRow(row); this.paintRow(row); } }
    }
    typed(n = 1) { this.letters += n; this.budget = Math.min(this.budget + this.nW * 0.34 * n * (I.RING_DEV || 1), this.nW * (I.RING_DEV ? 1e9 : 0.5)); } // (v6) 미리 쌓아 두는 양은 반 단: 손을 멈추면 0.2초 안에 베틀도 멈춤 // RING_DEV(개발용): 대표 천을 빠르게 다시 짤 때만, 쓴 글자를 하나도 잃지 않고 천 길이를 폭 1 : 길이 2.3에 맞춤 // 쓰는 만큼만: 글자 세 개 남짓에 한 단. 미리 쌓아 두는 양은 한 단 남짓이라 멈추면 0.8초 안에 멈춤. 기다리는 반응이 있어도 빨라지지 않음 (v.4)
    /* (v6) 반응 박자: 반응을 알아본 순간 꼬리표 0.2초 → 실로 흐름 0.6초 → 짜임 0.8초(6단). 같은 답의 두 번째 반응은 앞 박자 0.3초 뒤 */
    beat(rows = 6, o = {}) { this.beats = this.beats || []; const t0 = Math.max(S.t + (o.lead ?? 0.8), (this.beatEnd || 0) + (this.beats.length ? 0.3 : 0)), b = { t0, rows, dur: o.dur || 0.8, done: 0 }; this.beats.push(b); this.beatEnd = t0 + b.dur; return b; }
    beatOn() { const b = this.beats && this.beats[0]; return !!(b && S.t >= b.t0 && !this.ravel); }
    stepBeats() { const b = this.beats && this.beats[0]; if (!b || S.t < b.t0 || this.ravel) return 0; const want = Math.min(b.rows, ((S.t - b.t0) / b.dur) * b.rows); if (want > b.done) { this.advance((want - b.done) * this.nW); if (I.RING_DEV) this.budget = Math.max(0, this.budget - (want - b.done) * this.nW); b.done = want; } /* (v7) 대표 천을 다시 짤 때는 박자가 쓴 글자 몫에서 단을 가져가 천 길이(폭 1 : 길이 2.3)를 지킴 */ if (want >= b.rows) this.beats.shift(); return (this.nW * b.rows) / b.dur; }
    stepRavel(dt) { const R = this.ravel; if (!R) return; R.acc += dt; while (R.acc >= 0.04) { R.acc -= 0.04; if (this.live.i <= R.to || this.live.i <= this.mark.row) { this.ravel = null; return; } this.unweave(this.nW); } } // 반응 단어를 지우면 그 단이 0.04초에 한 단씩 풀림
    weaveAuto(rows) { this.autoTarget = this.rows.length - 1 + rows; this.auto = 1; return new Promise((res) => (this.autoRes = res)); }
    setMark() { this.mark = { row: this.live.i, p: this.p }; }
    update(dt) {
      for (const w of this.wins) if (w.pending) this.computeWin(w, w.pending === 'repaint');
      // 쓰는 만큼 짜이고, 멈추면 약 0.8초에 걸쳐 감속
      const VMAX = this.nW * (I.RING_DEV ? 40 : 3.2); // (v.4) 기다리는 반응 때문에 빨라지지 않음
      this.autoV = (this.autoV || 0) + ((this.auto ? clamp((this.autoTarget - this.live.i) / 3, 2.72, 7.5) : 0) - (this.autoV || 0)) * Math.min(1, dt * 4);
      const v = this.auto ? this.nW * Math.max(1.6, this.autoV) : Math.min(VMAX, this.budget * 3.4);
      this.stepRavel(dt); const vb = this.ravel ? 0 : this.stepBeats(); this.speed = Math.max(v, vb);
      if (v > 0 && !this.ravel && (this.auto || !this.beatOn())) { if (!this.auto) this.budget = Math.max(0, this.budget - v * dt); this.advance(v * dt); } else if (this.ravel && !this.auto) this.budget = 0; // (v7) 반응 박자가 짜는 동안에는 쓰는 몫을 겹쳐 더하지 않음(두 배로 빨라지지 않게)
      if (this.auto && this.rows.length - 1 >= this.autoTarget) { this.auto = 0; const r = this.autoRes; this.autoRes = null; if (r) r(); }
      const N = this.rows.length - 1; this.sr += (N - this.sr) * (1 - Math.exp(-dt * 11));
      this.shed += dt;
      this.mood += (this.moodTo - this.mood) * Math.min(1, dt * 1.5); this.stepReact(); this.clarify(dt);
      for (const row of this.rows) if (row.done && !row.painted && row.i < N - 1) this.paintRow(row);
      // (v6) 이름표는 6.5초 뒤 28%로 옅어질 뿐 사라지지 않음 (한 번에 4개까지)
    }
    advance(dc) {
      this.p += dc;
      while (true) {
        const upto = Math.min(this.nW, Math.floor(this.p));
        while (this.filled < upto) { const c = this.colOf(this.live, this.filled); this.live.cells[c] = this.cellAt(this.live, c); this.filled++; }
        if (this.p < this.nW) break;
        this.p -= this.nW; this.completeRow(); this.startRow();
      }
    }
    completeRow() { const row = this.live; row.done = true; if (row.o !== 'line') this.weaveCount++; this.shed = 0; if (this.onRow) this.onRow(row); }
    // 무늬 바꿈 띠 (ieum-reactions-v3.6 seamRows): 위 1단 나 · 가운데 3단 짝 마름모 · 아래 1단 그 사람. 바탕은 두 무늬 바탕색 중간에서 30% 어둡게, 양옆 테두리 실은 그대로
    addBand(next) {
      if (this.p > 0.5) { while (this.filled < this.nW) { const c = this.colOf(this.live, this.filled); this.live.cells[c] = this.cellAt(this.live, c); this.filled++; } this.completeRow(); this.startRow(); }
      const gOf = (lib) => { const m = lib && weaveMap(lib.id); return m ? m.p[0] : shade(mix(this.colors.me, this.colors.them, 0.5), -0.4); };
      const SR = I.reactSeamRows(this.nW, { me: vis(this.colors.me), them: vis(this.colors.them) }, gOf(this.lib), gOf(next || this.lib), () => null); let mid = 0;
      for (let k = 0; k < 5; k++) {
        const row = this.live; row.band = 1; row.dir = 1;
        const ed = Array.from({ length: this.nW }, (_, c) => this.cellAt(row, c)); row.o = 'line'; // 테두리 칸은 줄로 바꾸기 전에 읽어 둠
        for (let c = 0; c < this.nW; c++) { const e = ed[c], s = SR[k].cells[c]; row.cells[c] = e && e.edge ? e : { t: s.t, col: shade(s.col, ((c * 7 + k * 3) % 5) * 0.012), raw: 1, emb: 1 }; }
        row.done = true; if (k === 2) mid = row.i; this.startRow();
      }
      this.glowLine = { i: mid, t0: S.t };
    }    unweave(dc) {
      this.budget = 0; let p = this.p - dc; const puffs = [];
      while (p < 0) {
        if (this.live.i <= this.mark.row) { p = this.mark.p; break; }
        const prev = this.rows[this.live.i - 1]; if (!prev || prev.o === 'line') { p = 0; break; }
        this.rows.pop(); this.unpaintRow(prev); prev.done = false; this.weaveCount--;
        this.live = prev; p += this.nW; this.filled = this.nW;
      }
      if (this.live.i === this.mark.row) p = Math.max(p, this.mark.p);
      const keep = Math.floor(p);
      while (this.filled > keep) { this.filled--; const c = this.colOf(this.live, this.filled), cell = this.live.cells[c]; if (cell) puffs.push([c, cell.col]); this.live.cells[c] = null; }
      this.p = Math.max(0, p); this.motifs = this.motifs.filter((m) => m.r0 <= this.live.i);
      const y = this.rowY(this.live.i) + this.rh / 2;
      for (const [c, col] of puffs.slice(0, 14)) I.fx.puff(this.x0 + c * this.cell + this.cell / 2, y, col);
    }
    rowY(i) { return this.fellY + (i - this.sr - 1) * this.rh; }
    // 이야기 속 단어 → 무늬 (지금 북이 지나는 자리에서 시작)
    addMotif(def, word, big) {
      const r0 = this.live.i + (def.kind === 'nstar' ? 1 : 0), c0 = this.headCol(), rand = rng(strHash(word + r0) + 3), sc = big ? 1.4 : 1; // (v5.2) 이름 별은 다음 단부터: 북이 이미 지나간 칸에서 별 윗부분이 잘리지 않게
      const col = def.color === 'them' ? this.colors.them : def.color === 'me' ? this.colors.me : def.color;
      const m = { def, kind: def.kind, col, r0, rows: Math.round(def.rows * sc), c0, sc, rand, ember: def.id === 'sorry' };
      prepMotif(m, this); if (m.skip) return m; this.motifs.push(m); // 하트 자리가 없으면 짜지도, 주석도 달지 않음
      if (this.motifs.length > 18) this.motifs.shift();
      for (const w of this.wins) if (!w.goldOnly && w.r0 + w.rows > m.r0 && w.r0 < m.r0 + m.rows) w.pending = w.started ? 'repaint' : true; /* (v6.1) 이미 짜이기 시작한 구간은 짜인 단까지 같은 배치로 다시 칠함 — 반만 새 배치가 되어 무늬가 깨지던 것 */ // 반응 구간이 이 무늬 위로 다시 계산됨 (v5.2: 앞 답에서 이어 짜이는 예약 구간도. 예전엔 지금 답의 구간만 다시 계산해 별이 그 구간에 가려 반쯤 잘렸음)
      if (m.kind !== 'spark') { const n = clamp(m.r0 + m.rows - this.live.i, 4, 6); m.beat = this.beat(n, { lead: 0.2, dur: clamp(n / BEAT_RPS, 1.4, 2.4) }); } // (v7) 쓰는 박자와 비슷하게(초당 2.6단) // (v6) 풍경 단어 · 이름 별: 작은 박자(0.8초) — 별이 끝까지 짜이게
      this.notes.push({ r: m.r0, c: m.kind === 'nstar' ? m.x0 + 1 : c0, word, name: def.name, col: col || T.warp, t0: m.beat ? this.beatEnd + 0.2 : S.t });
      if (this.notes.length > 4) this.notes.shift();
      return m;
    }
    /* ---- 감정 반응 (09 · v3.3): 답 하나가 띠 하나. 단어를 다 쓴 다음 단부터 한 구간(16단)에 부정 1 · 긍정 1까지.
       구간의 칸은 미리 계산해 두고 짜이는 대로 드러남. 같은 구간에 나중 반응이 더해지면 이미 짜인 단도 함께 바뀜 ---- */
    beginAnswer() { this.ans = { r0: this.live.i, ch: this.chapter, wins: [], slot: { pos: null, neg: null } }; this.answers.push(this.ans); }
    setReact(sign, id, o = {}) { // sign: 'pos' · 'neg' · id가 없으면 그 반응을 거둠
      const a = this.ans; if (!a) return null; const cur = a.slot[sign];
      const unhook = (s) => { this.notes = this.notes.filter((n) => n.b !== s); if (s.beat && this.beats) this.beats = this.beats.filter((b) => b !== s.beat); };
      if (!id) { // (v6) 지웠거나 뒤에 온 말로 뜻이 바뀜: 막 짠 단이면 0.04초에 한 단씩 풀고, 이름표 · 밑줄도 거둠
        if (!cur) return null; a.slot[sign] = null; const w = cur.win; w[sign] = null; unhook(cur);
        if (!w.pos && !w.neg) { if (this.live.i < w.r0) this.dropWin(w); else if (this.live.i - w.r0 <= 14) { this.dropWin(w); this.ravel = { to: w.r0, acc: 0 }; } else this.computeWin(w, true); }
        else this.computeWin(w, true);
        return null;
      }
      if (cur && cur.id === id) { Object.assign(cur, o); return cur; }
      if (cur) { const cw = cur.win; cw[sign] = null; unhook(cur); if (!cw.pos && !cw.neg) { if (this.live.i < cw.r0) this.dropWin(cw); else this.fitWin(cw, Math.max(1, this.live.i + 1 - cw.r0)); } else this.computeWin(cw, true); }
      // (v6) 기다리는 줄 없음: 같은 답에서 아직 짜이고 있는 구간이 있으면 그 구간에 함께(부정 + 긍정), 아니면 바로 다음 단부터 12단
      let w = a.wins[a.wins.length - 1]; if (!w || w[sign] || this.live.i >= w.r0 + w.rows - 2) w = null;
      if (!w) {
        let r0 = this.live.i + 1;
        for (const u of [...this.wins]) if (!u.goldOnly && u.r0 + u.rows > r0) { const keep = r0 - u.r0; if (keep < 1 && !(u.ext > 0 && u.started)) this.dropWin(u); else { this.fitWin(u, Math.max(1, keep)); r0 = Math.max(r0, u.r0 + u.rows); } } // 앞 반응은 그 무늬가 끝나는 단까지만 마저 짜고 마무리(무늬를 가운데서 자르지 않음) — 새 반응은 그다음 단부터
        w = { r0, rows: 12, ch: this.chapter, seed: strHash('w' + r0 + id), pos: null, neg: null, started: false, t0: 0, a }; a.wins.push(w); this.wins.push(w);
      }
      const s = Object.assign({ id, def: I.REACT[id], win: w, ch: this.chapter, sg: sign }, o); s.label = s.def.name; a.slot[sign] = s; w[sign] = s; this.computeWin(w, w.started);
      { const n = clamp(w.r0 + 6 - this.live.i, 6, 24); s.beat = this.beat(n, { dur: clamp(n / BEAT_RPS, 2.2, 6) }); } s.noteAt = this.beatEnd + 0.2; s.t0 = S.t; // (v7) 반응 단어가 나와도 서두르지 않음: 쓰는 박자(초당 2.6단 안팎)로 짬 // 꼬리표 0.2 · 흐름 0.6 · 짜임 0.8 → 이름표는 짜임이 끝나고 0.2초 뒤
      if (w.started) { this.note(w.r0, this.nW - 4, s.word, s.label, s.def.col, s.def.sub, s); s.noted = true; }
      return s;
    }    // (v.4) 반응 구간을 이미 짜인 만큼(최소 rows단)으로 줄이고, 그 안에 반응을 다시 맞춤. 그 답의 금실 테두리 구간도 같은 끝으로
    fitWin(u, rows) {
      rows = Math.max(rows, u.ext || 0); if (rows >= u.rows) return; // (v6.1) 무늬가 놓인 단까지는 남김
      if (u.started && u.out) { u.rows = rows; u.out.length = rows; const pin = u.info && u.info.pin; if (pin && pin.boxes) pin.boxes = pin.boxes.filter((b) => b.y < rows); } // 짜이기 시작한 구간은 배치를 다시 계산하지 않고 끝만 잘라냄
      else { u.rows = rows; this.computeWin(u); }
      for (const g of this.wins) if (g.goldOnly && g.a === u.a && g.r0 + g.rows > u.r0 + rows) { g.rows = Math.max(1, u.r0 + rows - g.r0); this.computeWin(g); }
    }
    // (v.4) 장이 끝날 때: 아직 다 짜이지 않은 반응 구간을 짜인 만큼으로 마무리. 돌려주는 값 = 최소 단수(min)를 채우려고 더 짜야 하는 단 수
    closeWins(min = 8) {
      const i = this.live.i; let need = 0;
      for (const u of [...this.wins]) { if (u.goldOnly || u.r0 + u.rows <= i + 1) continue; const keep = Math.max(min, i + 1 - u.r0); this.fitWin(u, keep); need = Math.max(need, u.r0 + u.rows - 1 - i); }
      return need;
    }
    dropWin(w) { const a = w.a, i = a.wins.indexOf(w); if (i >= 0) a.wins.splice(i, 1); this.wins.splice(this.wins.indexOf(w), 1); this.spots = this.spots.filter((s) => s.win !== w); if (this.ctx.hole === w) this.ctx.hole = null; }
    // 다 쓴 답: 천의 마지막 고마움(금사 별)이면 그 띠의 작은 무늬 하나에 금실 테두리. 금실 테두리는 천에 하나
    endAnswer(o) {
      const a = this.ans; if (!a) return; this.ans = null; Object.assign(a, o); const p = a.slot.pos; if (!p || p.id !== 'P4') return;
      for (const w of [...this.wins]) if (w.goldOnly) { this.dropWin(w); this.repaint(w.r0, w.r0 + w.rows); }
      let end = this.live.i + 1; for (const w of a.wins) end = Math.max(end, w.r0 + w.rows); // 둘러쌀 무늬는 그 답의 띠 전체에서 고름
      const g = { r0: a.r0, rows: end - a.r0, goldOnly: true, gold: true, a, ch: a.ch, seed: 1, started: true, t0: -9, pos: null, neg: null }; this.wins.push(g); this.computeWin(g);
    }
    repaint(r0, r1) { for (let r = r0; r < r1; r++) { const row = this.rows[r]; if (!row || row.o === 'line') continue; row.cells.forEach((c, x) => { if (c) row.cells[x] = this.cellAt(row, x); }); if (row.painted) { this.unpaintRow(row); this.paintRow(row); } }
    }
    // (v5.1) 반응은 앞으로 짜일 단에만: 이미 짜인 단은 다시 칠하지 않음. 되돌릴 때(repaint)와 마지막 고마움의 금실 테두리만 짜인 단에도
    computeWin(w, repaint) {
      w.pending = false; const nW = this.nW, H = w.rows, m0 = this.meta(w.r0), gm = m0.lib && weaveMap(m0.lib.id);
      const B = { rows: [], nW, cols: { me: vis(this.colors.me), them: vis(this.colors.them) }, g: gm ? gm.p[0] : shade(this.colors.me, -0.4), rand: rng(w.seed), ctx: this.ctx, id: w, shifted: (y, x, off) => this.rawCell(this.meta(w.r0 + y), x, off) };
      if (this.ctx.hole === w) this.ctx.hole = null;
      const under = (m, c) => { if (m.o === 'line') return Object.assign({}, m.cells[c], { edge: 1 }); if (w.goldOnly || w.over) for (let k = this.wins.length - 1; k >= 0; k--) { const u = this.wins[k]; if (u !== w && !u.goldOnly && !u.over && u.out && m.i >= u.r0 && m.i < u.r0 + u.rows) return Object.assign({}, u.out[m.i - u.r0][c]); } return this.rawCell(m, c); }; // 금실 테두리는 반응이 짜인 칸 위에
      for (let k = 0; k < H; k++) { const m = this.meta(w.r0 + k); B.rows.push({ cells: Array.from({ length: nW }, (_, c) => under(m, c)) }); }
      const before = B.rows.map((r) => r.cells.map((c) => c.col + c.t));
      const pre = (w.mend || w.over) && B.rows.map((r) => r.cells.map((c) => ({ col: c.col, t: c.t })));
      w.info = I.reactBand(B, [w.neg, w.pos].filter(Boolean).map((s) => s.id), w.gold);
      // (v6) 마음 한 땀: 부정 자리 위에 고른 긍정으로 수선(와펜 · 짜깁기 · 맞춤 땀 · 덧대 수), 빈 자리에는 새 무늬. 마음이 그 무늬와 맞지 않으면 옅은 점선 땀만
      const M = w.mend || (w.over && w.add); if (M) { const pm = B.rows.map((r) => r.cells.map((c) => ({ col: c.col, t: c.t })));
        if (w.mend) M.res = I.reactMend(B, M.pos, w.neg && w.neg.id);
        const ch = []; B.rows.forEach((r, k) => r.cells.forEach((c, x) => { const p = w.over ? pre[k][x] : pm[k][x]; if (c.col !== p.col || c.t !== p.t) ch.push([x, k, p]); }));
        if (M.faint) for (const [x, k, p] of ch) { const c = B.rows[k].cells[x]; if ((x + k) % 2) { c.col = p.col; c.t = p.t; } else c.col = mix(p.col, c.col, 0.45); }
        if (!M.res && ch.length) { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const [x, k] of ch) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, k); y1 = Math.max(y1, k); } M.res = { kind: 'add', box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] }; }
        if (M.given && M.res) { const [bx, by, bw] = M.res.box; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = B.rows[by + dy] && B.rows[by + dy].cells[Math.min(nW - 3, bx + bw + dx)]; if (c && !c.edge) { c.col = '#E9C77B'; c.t = 3; c.emb = 1; } } } // 전한 마음: 금빛 매듭
      }
      let ext = 0; B.rows.forEach((r, k) => r.cells.forEach((c, x) => { if (c.col + c.t !== before[k][x]) { delete c.full; c.raw = 1; c.g = 0; ext = k + 1; } })); w.ext = ext; // 반응이 실제로 바꾼 마지막 단
      w.out = B.rows.map((r) => r.cells);
      if (repaint || w.goldOnly) for (let k = 0; k < H; k++) { const row = this.rows[w.r0 + k]; if (!row || row.o === 'line') continue; let hit = false; row.cells.forEach((c, x) => { if (c) { row.cells[x] = Object.assign({}, w.out[k][x]); hit = true; } }); if (hit && row.painted) { this.unpaintRow(row); this.paintRow(row); } }
      // 구멍 · 빈 땀은 마주하기에서 돌아볼 수 있는 자리
      this.spots = this.spots.filter((s) => s.win !== w); const n = w.neg;
      if (n && n.id === 'N5' && w.info.hole) { const [cx, cy] = w.info.hole; this.spots.push({ type: 'hole', win: w, ch: w.ch, word: n.word, get sent() { return n.sent; }, b: { r0: w.r0 + Math.round(cy) - 4, rows: 8, hx: cx, get started() { return w.started; } } }); }
      if (n && n.id === 'N3' && w.info.blank !== undefined) this.spots.push({ type: 'blank', win: w, ch: w.ch, word: n.word, get sent() { return n.sent; }, b: { r0: w.r0 + w.info.blank - 2, rows: 5, get started() { return w.started; } } });
    }
    holeTaken() { const h = this.ctx.hole; return !!h && (!this.ans || h.a !== this.ans); } // 구멍은 천 하나에 한 번
    stepReact() {
      for (const w of this.wins) if (!w.started && this.live.i >= w.r0) {
        w.started = true; w.t0 = S.t;
        for (const sign of ['neg', 'pos']) { const s = w[sign]; if (s && !s.noted && s.word) { this.note(w.r0, this.nW - 4, s.word, s.label, s.def.col, s.def.sub, s); s.noted = true; } }
      }
    }
    note(r, c, word, name, col, sub, b) { this.notes.push({ r, c, word, name, col, sub, b, sg: b && b.sg, t0: Math.max(S.t, (b && b.noteAt) || 0) }); if (this.notes.length > 4) this.notes.shift(); } // (v6) 자리는 반응이 실제로 놓인 칸(pin)에서 · 짜임이 끝난 뒤에
    noteRC(n) { const w = n.b && n.b.win, P = n.sg && w && w.info && w.info.pin && w.info.pin[n.sg]; return P ? [w.r0 + Math.round(P[1]), Math.round(P[0])] : [n.r, n.c]; }
    drawReact(ctx, top) { // 따뜻한 반응이 짜이기 시작할 때 띠 위로 둥근 빛이 한 번 은은히 지나감 (0.9초 · 천에는 남지 않음).
      // 예전에는 띠 폭 전체를 네모로 덮었고, 부정 반응에서는 검은 빛으로 덮어 검게 번쩍였음 → 부정 반응에는 빛을 두지 않음
      const A = this.alpha, x0 = this.x0, x1 = x0 + this.cw, rh = this.rh, see = (y) => clamp((y - top) / (VH * 0.15)) * (y < this.fellY + rh * 2 ? 1 : 0);
      ctx.save(); ctx.globalCompositeOperation = ADD;
      for (const w of this.wins) {
        if (!w.started || !w.pos) continue; const age = S.t - w.t0; if (age >= 0.9) continue;
        const ya = this.rowY(w.r0), v = see(this.rowY(Math.min(w.r0 + w.rows, this.live.i + 1))); if (v <= 0) continue;
        const k = age / 0.9, h = Math.max(w.rows * rh, 24);
        glow(ctx, DAY ? '#F3B04C' : '#FFD58A', lerp(x0 - 20, x1 + 20, smooth(k)), ya + h / 2, Math.min(h * 0.8, 90), 0.16 * A * v * Math.sin(Math.PI * k));
      }
      const sg = this.sig, sa = sg ? S.t - sg.t0 : -1; if (sa > 0 && sa < 1.3) { const [sx, sy] = this.shuttle(); glow(ctx, sg.col, sx, sy, 70, (sg.neg ? 0.12 : 0.2) * A * Math.sin((Math.PI * sa) / 1.3)); } // (v6) 반응을 짜는 동안 북 둘레에 그 반응의 빛(금빛 · 연보라)
      ctx.restore(); ctx.globalAlpha = A;
    }
    chunkFor(i) {
      const k = Math.floor(i / CHUNK);
      while (this.chunks.length <= k) {
        const c = document.createElement('canvas'); c.width = Math.ceil((this.cw + MARGIN * 2) * 2); c.height = Math.ceil((CHUNK + 2) * this.rh * 2);
        const x = c.getContext('2d'); x.scale(2, 2); this.chunks.push({ c, x });
      }
      return this.chunks[k];
    }
    /* (v8) 조각 캔버스(48단)의 위아래에 한 단씩 여유를 두고, 경계의 단은 이웃 조각의 여유 칸에도 함께 그림.
       예전엔 조각과 조각이 소수점 자리에서 맞닿아 그 경계에 머리카락만 한 틈이 생겼고, 라이트 모드에서는 그 틈으로 밝은 바탕이 가로줄처럼 비쳤음 */
    rowSpots(i) { const k = Math.floor(i / CHUNK), j = i % CHUNK, out = [[k, j + 1]]; if (j === 0 && k > 0) out.push([k - 1, CHUNK + 1]); if (j === CHUNK - 1) out.push([k + 1, 0]); return out; }
    paintRow(row) { for (const [k, s] of this.rowSpots(row.i)) { this.chunkFor(k * CHUNK); drawRowCells(this.chunks[k].x, row, this, MARGIN, s * this.rh); } row.painted = true; }
    unpaintRow(row) { if (!row.painted) return; for (const [k, s] of this.rowSpots(row.i)) { const ch = this.chunks[k]; if (ch) ch.x.clearRect(0, s * this.rh - 0.5, this.cw + MARGIN * 2, this.rh + 1); } row.painted = false; }
    draw() {
      const ctx = g, L = this.lctx, top = Math.round(VH * 0.03), H2 = Math.max(10, this.fellY - top + this.rh * 2);
      const lw = Math.ceil((this.cw + MARGIN * 2 + 4) * DPR), lh = Math.ceil(H2 * DPR);
      if (this.layer.width !== lw || this.layer.height !== lh) { this.layer.width = lw; this.layer.height = lh; }
      L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, lw, lh); L.setTransform(DPR, 0, 0, DPR, 0, 0); L.globalCompositeOperation /* 지우기는 실제 픽셀 크기 전체로: 배율(DPR)이 1보다 작으면 아래쪽이 지워지지 않고 지난 프레임의 천이 남아, 구멍 자리에 실이 잠깐 비쳤음 */ = 'source-over'; L.globalAlpha = 1;
      const ox = -this.x0 + MARGIN + 2, oy = -top;
      for (let k = 0; k < this.chunks.length; k++) {
        const y0 = this.rowY(k * CHUNK); if (y0 > this.fellY + 4 || y0 + CHUNK * this.rh < top) continue;
        const c = this.chunks[k].c, e = 1; L.drawImage(c, 0, (this.rh - e) * 2, c.width, (CHUNK * this.rh + 2 * e) * 2, this.x0 - MARGIN + ox, y0 - e + oy, this.cw + MARGIN * 2, CHUNK * this.rh + 2 * e); // 위아래 1px씩 이웃 조각과 겹쳐 그려 경계 틈을 덮음
      }
      for (const row of this.rows) if (!row.painted && row !== this.live) drawRowCells(L, row, this, this.x0 + ox, this.rowY(row.i) + oy);
      const ly = this.rowY(this.live.i); drawRowCells(L, this.live, this, this.x0 + ox, ly + oy);
      // 위쪽은 어둠 속으로 스며듦
      L.globalCompositeOperation = 'destination-in';
      const gr = L.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(clamp((VH * 0.17) / H2), 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      L.fillStyle = gr; L.fillRect(0, 0, lw / DPR, H2); L.globalCompositeOperation = 'source-over';

      ctx.save(); ctx.globalAlpha = this.alpha;
      // 날실 — 내려오는 동안 끝이 빛남
      const len = VH * (S.mobile ? 0.18 : 0.24), half = this.cell / 2, yTop = top - 10, yEnd = this.fellY + len;
      const fall = (d) => lerp(d, smooth(d), 0.45); // 거의 고른 빠르기로 내려와, 먼저 떠난 가운데와 나중에 떠난 양옆이 삼각형을 이룸
      const odd = new Path2D(), even = new Path2D();
      for (let c = 0; c < this.nW; c++) {
        const d = this.warpDrop[c]; if (d <= 0) continue;
        const x = this.x0 + c * this.cell + half, yb = lerp(yTop, yEnd, fall(d)), p = c % 2 ? odd : even; p.moveTo(x, yTop); p.lineTo(x, yb);
      }
      const wg = ctx.createLinearGradient(0, yTop, 0, yEnd);
      wg.addColorStop(0, rgba(T.warp, 0)); wg.addColorStop(0.12, rgba(T.warp, 0.42)); wg.addColorStop(clamp((this.fellY - yTop) / (yEnd - yTop)), rgba(T.warp, 0.7)); wg.addColorStop(1, rgba(T.warp, 0));
      ctx.strokeStyle = wg; ctx.lineWidth = Math.max(0.8, this.cell * 0.18);
      const sh = 0.5 + 0.5 * Math.cos(Math.min(1, this.shed * 3) * Math.PI); // 단이 바뀔 때 잉아가 들리듯 번갈아 밝아짐
      ctx.globalAlpha = this.alpha * (0.72 + 0.28 * sh); ctx.stroke(odd); ctx.globalAlpha = this.alpha * (1 - 0.28 * sh); ctx.stroke(even);
      ctx.globalCompositeOperation = ADD;
      for (let c = 0; c < this.nW; c++) { const d = this.warpDrop[c]; if (d > 0 && d < 1) glow(ctx, '#F4E2C4', this.x0 + c * this.cell + half, lerp(yTop, yEnd, fall(d)), 7, 0.85 * Math.min(1, (1 - d) * 4)); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = this.alpha;
      ctx.drawImage(this.layer, this.x0 - MARGIN - 2, top, lw / DPR, H2);
      // 바디(reed): 막 짜인 단을 다져 올리는 빛
      const beat = clamp(this.rows.length - 1 - this.sr);
      if (beat > 0.02) { ctx.globalCompositeOperation = ADD; ctx.globalAlpha = beat * 0.55 * this.alpha; ctx.fillStyle = DAY ? '#C98A35' : '#F6E7CC'; ctx.fillRect(this.x0 - 10, ly + this.rh + 1, this.cw + 20, 1); ctx.globalCompositeOperation = 'source-over'; }
      if (this.glowLine) { const k = (S.t - this.glowLine.t0) / 1.6; if (k > 1) this.glowLine = null; else { const y = this.rowY(this.glowLine.i) + this.rh / 2; ctx.globalCompositeOperation = ADD; glow(ctx, '#FFE2B0', lerp(this.x0 - 30, this.x0 + this.cw + 30, EASE.inOut(k)), y, 70, 0.55 * Math.sin(Math.PI * k)); ctx.globalCompositeOperation = 'source-over'; } }
      this.drawReact(ctx, top);
      // 짜고 있는 사람의 북(shuttle) 머리 (망설이는 말에서는 앞뒤로 두 번 되감김)
      if (this.warpOn > 0.5 && this.live.o !== 'line') {
        const rw = (S.t - this.rew) / 2.4, back = this.rew && rw < 1 ? Math.sin(Math.PI * 2 * rw) ** 2 * 9 : 0, hp = Math.max(0, this.p - back);
        const hx = this.x0 + (this.live.dir > 0 ? hp : this.nW - hp) * this.cell, hy = ly + this.rh / 2, col = DAY ? '#FFB84E' : glowc(this.colors[this.live.o]);
        const act = clamp(this.speed / (this.nW * 0.8)), a = (0.3 + 0.7 * act) * this.alpha;
        ctx.globalCompositeOperation = ADD; glow(ctx, col, hx, hy, 28, 0.5 * a); glow(ctx, '#FFF7EA', hx, hy, 5, 0.95 * a);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }
    attach(owner) { // 화면 밖 실패에서 오는 실이 천 가장자리(식서)에 닿는 자리
      const i = Math.min(this.groupStart[owner], this.rows.length - 1), y = this.rowY(i) + this.rh / 2;
      return owner === 'me' ? [this.x0 - 1, y] : [this.x0 + this.cw + 1, y];
    }
    shuttle() { return [this.x0 + (this.live.dir > 0 ? this.p : this.nW - this.p) * this.cell, this.rowY(this.live.i) + this.rh / 2]; }
    cellXY(r, c) { return [this.x0 + c * this.cell + this.cell / 2, this.rowY(r) + this.rh / 2]; }
  }
  I.Loom = Loom;

  // 칸 그리기 (씨실이 위 · 날실이 위 · 빈칸 · 경계선)
  function drawRowCells(ctx, row, L, x, y) {
    const cw = L.cell, rh = L.rh, warp = DAY ? '#B5A78E' : T.warp, wHi = shade(warp, 0.12), wLo = shade(warp, -0.2);
    for (let c = 0; c < L.nW; c++) {
      const cell = row.cells[c]; if (!cell) continue;
      const cx = x + c * cw, kc = cell.raw ? cell.col : visC(cell.col), wp = cell.w || warp;
      if (DAY && cell.t !== 2 && cell.t !== 3) { ctx.fillStyle = shade(kc, -0.38); ctx.fillRect(cx, y - 0.3, cw + 0.4, rh + 0.6); } // 라이트 모드: 실과 실 사이 틈으로 밝은 바탕이 비쳐 천이 뿌옇게 뜨고 흰 실선이 생기지 않게, 다크 모드처럼 그늘진 바닥을 먼저 깜 (빈칸은 그대로 비침)
      if (cell.t === 1 || cell.emb) { // 자수 칸은 굵은 실로 도드라지게
        ctx.fillStyle = kc; ctx.fillRect(cx, y + rh * 0.06, cw + 0.4, rh * 0.88);
        ctx.fillStyle = shade(kc, 0.13); ctx.fillRect(cx, y + rh * 0.12, cw + 0.4, rh * 0.22);
        ctx.fillStyle = shade(kc, DAY ? -0.1 : -0.2); ctx.fillRect(cx, y + rh * 0.74, cw + 0.4, rh * 0.2);
      } else if (cell.t === 0) {
        ctx.fillStyle = shade(kc, DAY ? -0.12 : -0.3); ctx.fillRect(cx, y + rh * 0.1, cw + 0.4, rh * 0.8);
        ctx.fillStyle = wp; ctx.fillRect(cx + cw * 0.2, y - 0.3, cw * 0.6, rh + 0.6);
        ctx.fillStyle = cell.w ? shade(wp, 0.08) : wHi; ctx.fillRect(cx + cw * 0.22, y, cw * 0.16, rh);
        ctx.fillStyle = cell.w ? shade(wp, -0.1) : wLo; ctx.fillRect(cx + cw * 0.64, y, cw * 0.14, rh);
      } else if (cell.t === 2) { // 빈칸(성김 · 빈 땀 · 구멍): 씨실이 없으니 날실 한 가닥만 남고 뒤의 바탕이 그대로 비침 (v8: 라이트 모드에서도 검게 칠하지 않고 아이보리 바탕이 보이게)
        ctx.fillStyle = rgba(wp, 0.55); ctx.fillRect(cx + cw * 0.38, y, cw * 0.24, rh);
      } else { // 장의 경계: 가는 금빛 한 줄. 라이트 모드에서는 틈으로 밝은 바탕이 비쳐 하얀 띠가 되지 않게, 날실이 드러난 어두운 단을 먼저 깔고 금빛을 짙게
        if (DAY) { ctx.fillStyle = shade(warp, -0.42); ctx.fillRect(cx, y - 0.3, cw + 0.4, rh + 0.6); ctx.fillStyle = shade(warp, -0.3); ctx.fillRect(cx + cw * 0.3, y - 0.3, cw * 0.4, rh + 0.6); }
        ctx.fillStyle = DAY && cell.col === '#E9DCC2' ? '#C9A04A' : kc; ctx.fillRect(cx, y + rh * 0.32, cw + 0.4, rh * 0.36);
      }
    }
    // 식서(가장자리)에서 실이 꺾여 돌아가는 고리
    if (row.o !== 'line' && row.o !== 'coat' && row.done) {
      const endRight = row.dir > 0, ex = endRight ? x + L.nW * cw : x - 2, first = row.cells[endRight ? L.nW - 1 : 0];
      if (first && first.col && first.t !== 2) { ctx.fillStyle = shade(first.raw ? first.col : visC(first.col), -0.05); ctx.fillRect(ex, y + rh * 0.3, 2, rh * 1.4); }
    }
  }

  /* ---------- 무늬 모양 ---------- */
  function prepMotif(m, L) {
    const r = m.rand, nW = L.nW;
    m.c0 = clamp(m.c0, 4, nW - 5);
    if (m.kind === 'nstar') { // (v.5) 별과 둘레 1칸이 모두 빈 바탕인 자리를 가운데부터(왼쪽 · 오른쪽 번갈아), 아래로 4단까지 찾음. 끝내 없으면 짜지 않음(무늬 위에 반쪽 별을 남기지 않게)
      const H = NAME_STAR, w = H[0].length, mid = Math.floor((nW - w) / 2), n0 = L.weaveCount - L.libK;
      const busy = (x0, dy0) => { for (let dr = -1; dr <= H.length; dr++) for (let k = -1; k <= w; k++) { const c = x0 + k; if (c < 2 || c >= nW - 2) return true; const V = L.lib && weaveCell(L.lib, n0 + dy0 + dr, c, nW, m.r0 + dy0 + dr, L.colors, 0); if (V && V.pat) return true; } return false; }; // 하트와 둘레 1칸이 모두 빈 바탕
      m.skip = true;
      find: for (let dy = 0; dy <= 4; dy++) for (let d = 0; d <= mid - 2; d++) for (const x0 of d ? [mid - d, mid + d] : [mid]) if (!busy(x0, dy)) { m.x0 = x0; m.r0 += dy; m.skip = false; break find; }
    }
    if (m.kind === 'star') { m.pts = []; const k = 3 + Math.floor(r() * 4); for (let i = 0; i < k; i++) m.pts.push([Math.floor(2 + r() * Math.max(1, m.rows - 4)), Math.floor(3 + r() * (nW - 6)), r() < 0.45 ? 2 : 1]); }
    if (m.kind === 'drip') { m.cols = []; const k = 4 + Math.floor(r() * 5); for (let i = 0; i < k; i++) m.cols.push([Math.floor(2 + r() * (nW - 4)), Math.floor(r() * 4), 4 + Math.floor(r() * Math.max(1, m.rows - 4))]); }
    if (m.kind === 'bloom') { m.ctr = [[Math.round(m.rows / 2), clamp(m.c0, 6, nW - 7)]]; if (nW > 40 && r() < 0.7) m.ctr.push([Math.round(m.rows / 2) + (r() < 0.5 ? -2 : 2), ((m.c0 + Math.round(nW / 2)) % (nW - 12)) + 6]); }
    if (m.kind === 'wave') m.ph = r() * 6.28;
    m.seed = Math.floor(r() * 1e6);
  }
  // (v.5) 이름의 작은 별: 네 갈래로 반짝이는 별 3칸 × 5단. 칸 비율이 7×4.5라 세로 갈래를 한 단씩 더 길게 해 화면에서는 가로·세로가 비슷하게 보임. # 그 사람의 실 · o 가운데 반짝임(그 사람의 실을 밝게)
  const NAME_STAR = ['.#.', '.#.', '#o#', '.#.', '.#.'];
  // 한 칸의 결과: {t: 1 씨실 위 · 0 날실 위 · 2 빈칸, col} 또는 null(바탕 그대로)
  function motifCell(m, dr, c, L) {
    const col = m.col, sc = m.sc, rows = m.rows, cw = L.cell, rh = L.rh;
    switch (m.kind) {
      case 'wave': { const yc = (rows - 1) / 2 + Math.sin((c / (11 * sc)) * Math.PI * 2 + m.ph) * rows * 0.28; if (Math.abs(dr - yc) < 0.95) return { t: 1, col }; if (Math.abs(dr - yc - 3) < 0.6) return { t: 1, col: shade(col, -0.12) }; return null; }
      case 'star': for (const [pr, pc, s] of m.pts) { const a = Math.abs(dr - pr), b = Math.abs(c - pc); if ((a === 0 && b <= s) || (b === 0 && a <= s)) return { t: 1, col: a + b === 0 ? '#FFF3CF' : col }; } return null;
      case 'bloom': for (const [pr, pc] of m.ctr) { const dx = (c - pc) * cw, dy = (dr - pr) * rh, d = Math.hypot(dx, dy), pet = Math.abs(Math.cos(Math.atan2(dy, dx) * 2.5)), R = 15 * sc; if (d < 4.5) return { t: 1, col: '#F6D98B' }; if (d > 5.5 && d < R * (0.4 + 0.6 * pet)) return { t: 1, col }; } return null;
      case 'diamond': { const dx = Math.abs(c - m.c0) * cw, dy = Math.abs(dr - rows / 2) * rh, R = rows * rh * 0.5, v = dx * 0.7 + dy; if (Math.abs(v - R) < rh * 0.9) return { t: 1, col }; if (v < R * 0.38) return { t: 1, col: shade(col, 0.1) }; return null; }
      case 'spark': { const h = strHash(m.seed + ':' + dr + ':' + c) % 1000; return h < 55 ? { t: 1, col: h < 12 ? '#FFF5D8' : col } : null; }
      case 'ember': { const h = strHash(m.seed + ':' + dr + ':' + c) % 1000; return h < 75 ? { t: 1, col: h < 20 ? '#FFD9A0' : col } : null; }
      case 'drip': for (const [dc, s, len] of m.cols) if (c === dc && dr >= s && dr < s + len) return { t: 1, col: dr === s + len - 1 ? shade(col, 0.15) : col }; return (c + dr * 2) % 7 === 0 ? { t: 2 } : null;
      case 'zigzag': { const k = Math.round(5 * sc), off = c > L.nW / 2 ? 2 : 0, z = Math.abs(((((c + off) % (2 * k)) + 2 * k) % (2 * k)) - k); return Math.abs(dr - z - 1) < 0.8 ? { t: 1, col } : null; }
      case 'loose': return (c + dr) % 3 === 0 || dr % 4 === 3 ? { t: 2 } : null;
      case 'interlock': return { t: 1, col: (Math.floor(c / 2) + dr) % 2 ? L.colors.them : L.colors.me };
      case 'diagonal': return ((((c + Math.round(dr * 1.5)) % 18) + 18) % 18) < 3 ? { t: 1, col } : null;
      case 'band': return Math.abs(c - (L.nW - 1) / 2) > 7 ? null : c % 8 === 3 && dr % 2 === 1 ? { t: 0 } : { t: 1, col }; // 천 폭을 가로지르지 않는 짧은 토막
      case 'dots': return c % 5 === m.seed % 5 && dr % 3 === 1 ? { t: 1, col } : null;
      case 'name': return Math.abs(c - (L.nW - 1) / 2) <= 5 - Math.abs(dr - (rows - 1) / 2) * 2 ? { t: 1, col } : null; // (v.3) 이름의 실: 가운데 작은 한 땀
      case 'nstar': { // (v.5) 그 사람의 실로 짠 작은 별 3칸 × 5단, 가운데 한 칸만 그 실을 밝게. 자리(m.x0)는 prepMotif에서 빈 바탕을 가운데부터 찾아 정함
        if (m.skip) return null; const ch = (NAME_STAR[dr] || '')[c - m.x0];
        return ch === '#' ? { t: 1, col, nstar: 1 } : ch === 'o' ? { t: 1, col: mix(col, '#FFF3CF', 0.55), nstar: 1 } : null;
      }
      default: return null;
    }
  }

  /* ================= 마주하기: 한 점의 직물로 다시 그리기 ================= */
  // 장 안에서 둘레까지 비어 있는 바탕 자리(무늬 · 반응 · 가장자리가 아닌 곳)를 골라 3×3 금실 땀(십자)을 놓음. 원래 칸은 건드리지 않고 복사해서
  function stitchGold(out, ch, L) {
    const ks = []; out.forEach((r, k) => { if (r.ch === ch && r.o !== 'line') ks.push(k); }); if (ks.length < 6) return;
    const free = (k, c) => { const r = out[k], x = r && r.cells[c]; return x && x.raw && !x.pat && !x.edge && !x.emb && x.g !== 0 && x.t !== 2; };
    const ok = (k, c) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (!free(k + a, c + b)) return false; return true; };
    const span = ks[ks.length - 1] - ks[0], spots = [];
    for (let s = 0; s < 3; s++) { // 장을 세 토막으로 나눠 토막마다 가운데 가까운 빈 자리 하나
      const k0 = ks[0] + Math.round((span * (s + 0.5)) / 3), cands = [];
      for (let dk = -Math.floor(span / 6); dk <= Math.floor(span / 6); dk++) for (let c = 4; c < L.nW - 4; c++) { const k = k0 + dk; if (out[k] && out[k].ch === ch && ok(k, c) && !spots.some(([p, q]) => Math.abs(p - k) < 6 && Math.abs(q - c) < 6)) cands.push([k, c, Math.abs(dk) + Math.abs(c - L.nW / 2) * 0.6 + ((k * 31 + c * 17 + s * 7) % 9)]); }
      cands.sort((a, b) => a[2] - b[2]); if (cands[0]) spots.push(cands[0]);
    }
    const G = DAY ? '#B07E25' : '#E9C77B', G2 = DAY ? '#D19A36' : '#FFE3A3';
    for (const [k, c] of spots) for (const [a, b, col] of [[0, 0, G2], [-1, 0, G], [1, 0, G], [0, -1, G], [0, 1, G]]) {
      const r = out[k + a]; if (!r) continue; if (!r._own) { out[k + a] = Object.assign({}, r, { cells: r.cells.slice(), _own: 1 }); }
      const cell = out[k + a].cells[c + b]; out[k + a].cells[c + b] = Object.assign({}, cell, { t: 1, col, raw: 1, emb: 1 });
    }
  }
  I.renderPiece = (L, coats = {}) => {
    const out = L.rows.filter((r) => r.done && r.cells.some(Boolean));
    // 한 코 더하기(12): 그 장의 빈 바탕에 작은 금실 땀 3개 (천을 가로지르는 줄 없이)
    for (const ch of Object.keys(coats)) if (coats[ch]) stitchGold(out, +ch, L);
    const sc = 2, pw = L.cw + MARGIN * 2, ph = Math.max(L.rh * 8, out.length * L.rh);
    const c = document.createElement('canvas'); c.width = Math.ceil(pw * sc); c.height = Math.ceil(ph * sc); const x = c.getContext('2d'); x.scale(sc, sc);
    out.forEach((r, k) => drawRowCells(x, r, L, MARGIN, k * L.rh));
    const ranges = [null, null, null, null], amber = []; let a = -1;
    out.forEach((r, k) => { if (r.o === 'line') return; const ch = r.ch; if (!ranges[ch]) ranges[ch] = [k, k]; else ranges[ch][1] = k; if (r.amber && a < 0) a = k; if (!r.amber && a >= 0) { amber.push([a, k - 1]); a = -1; } });
    if (a >= 0) amber.push([a, out.length - 1]);
    const n = Math.max(1, out.length), where = new Map(); out.forEach((r, k) => { if (r.i !== undefined) where.set(r.i, k); });
    const at = (i) => { i = Math.round(i); for (let d = 0; d < 12; d++) for (const j of [i - d, i + d]) if (where.has(j)) return (where.get(j) + 0.5) / n; return 0.5; }; // 짤 때의 단 → 완성된 천에서의 높이(0~1)
    return { at, canvas: c, pw, ph, rows: out.length, cellRows: out, ranges: ranges.map((r) => r && [r[0] / n, (r[1] + 1) / n]), amber: amber.map(([p, q]) => [p / n, (q + 1) / n]) };
  };

  /* ================= 관계조율사의 빛 (비행 + 여러 패턴 + 잔광) =================
     빛은 '머리 방향'과 '빠르기'만 가지고 날아감. 방향은 정해진 만큼씩만 서서히 돌아가고 완전히 멈춰 서지 않아서,
     목표가 갑자기 바뀌어도 각지게 꺾이지 않고 늘 둥글게 돌아 들어감 */
  class Light {
    constructor() { Object.assign(this, { x: -100, y: -100, vx: 0, vy: 0, tx: 0, ty: 0, ax: 0, ay: 0, hd: 0, om: 0, sp: 0, mode: 'idle', alpha: 0, amber: 0, wander: 1, size: 1, sx: 0, sy: 0, bow: 0, D0: 1, roam: null, ph: 0, dep: 0, vis: 1, follow: null }); this.trail = []; this.sparks = []; this.last = {}; }
    place(x, y) { this.x = this.tx = this.ax = x; this.y = this.ty = this.ay = y; this.vx = this.vy = this.hd = this.om = this.sp = 0; this.trail.length = 0; this._path = null; this.mode = 'idle'; }
    rest(x, y) { this.ax = x; this.ay = y; this.mode = 'idle'; }
    shift(dx, dy) { this.x += dx; this.tx += dx; this.ax += dx; this.y += dy; this.ty += dy; this.ay += dy; this.sx += dx; this.sy += dy; for (const p of this.trail) { p[0] += dx; p[1] += dy; } } // 창 크기가 바뀌어 글이 옮겨간 만큼 함께
    // 여러 패턴 중 하나를 고름 (바로 전과 같은 것은 피함)
    pick(kind, list) { const l = list.filter((v) => v !== this.last[kind]), v = l[Math.floor(Math.random() * l.length)] || list[0]; return (this.last[kind] = v); }
    // 지금 자리와 기세에서 출발해 at(T) → [x, y, vx, vy]에 그 기세로 닿는 매끄러운 곡선을 찾음.
    // 빠르기 · 가속 · 꺾이는 정도가 모두 한계 안에 드는 가장 짧은 시간을 고르므로, 멀면 그만큼 더 걸릴 뿐 휙 날아가거나 급히 꺾이지 않음
    plan(at, lo, hi, lim = [560, 2600, 7]) { // lim: 빠르기 · 가속 · 꺾임의 한계. 조금 넘더라도 훨씬 빨리 닿으면 그쪽을 고름
      const m = S.mobile ? 0.6 : 1, x0 = this.x, y0 = this.y, v = Math.min(1, (620 * m) / (Math.hypot(this.vx, this.vy) || 1)), calm = Math.hypot(this.vx, this.vy) < 60 * m, ux = calm ? 0 : this.vx * v, uy = calm ? 0 : this.vy * v, N = 36; let best = null; // 거의 멈춰 있었으면 가만히 떠나는 것으로 봄
      for (let T = lo; T <= hi + 1e-6; T += 0.05) {
        const [x1, y1, wx, wy] = at(T), cx = x1 - x0, cy = y1 - y0, d = Math.hypot(cx, cy) || 1, near = d < 110 * m, nx = near ? 0 : -cy / d, ny = near ? 1 : cx / d, B = Math.max(d, 190 * m), top = Math.max(lim[0] * m, Math.hypot(wx, wy) * 1.12); let one = null;
        for (const q of RM ? [0] : [0, 0.12, -0.12, 0.26, -0.26, 0.42, -0.42, 0.62, -0.62]) for (const r of RM ? [0] : [0, 0.2, -0.2]) { // q: 한쪽으로 휨 · r: S자로 휨
          const f = (k) => { const c = k * k * k, e = 1 - k, h = c * (10 - 15 * k + 6 * k * k), a = (k - c * (6 - 8 * k + 3 * k * k)) * T, b = c * (-4 + 7 * k - 3 * k * k) * T, g = 16 * k * k * e * e, w = B * g * (q + r * (2 - 4 * k)); return [x0 + cx * h + ux * a + wx * b + nx * w, y0 + cy * h + uy * a + wy * b + ny * w]; };
          let p = f(0), px = ux, py = uy, cost = 0; const dt = T / N;
          for (let i = 1; i <= N; i++) {
            const z = f(i / N), gx = (z[0] - p[0]) / dt, gy = (z[1] - p[1]) / dt, s = Math.hypot(gx, gy), s0 = Math.hypot(px, py); p = z;
            let c = Math.max(s / top, Math.hypot(gx - px, gy - py) / dt / (lim[1] * m)); // 빠르기 · 가속
            if (s > 2 && s0 > 2) { const th = Math.abs(Math.atan2(px * gy - py * gx, px * gx + py * gy)); c = Math.max(c, th / dt / lim[2], (th * (lim[0] > 600 ? 14 : 22) * m) / (s * dt)); } // 꺾임 · 도는 반지름
            cost = Math.max(cost, c); px = gx; py = gy;
          }
          if (!q && !r && calm && !RM && d > 180 * m) cost = Math.max(cost, 1.01) + 0.4; // 멀리 갈 때는 곧은 직선으로 가지 않음
          const rank = cost + Math.abs(q) * 0.3 + Math.abs(r) * 0.3; if (!one || rank < one.rank) one = { cost, rank, T, f };
        }
        one.late = T + (lim[0] > 600 ? 1.6 : 8) * Math.max(0, one.cost - 1); if (!best || one.late < best.late) best = one;
        if (T >= best.late) break;
      }
      return best;
    }
    // 다음 글이 시작될 쪽으로 미리 천천히 옮겨가 머묾 (글이 나올 때 멀리서 급히 오지 않게)
    head(x, y) {
      this.roam = null; this.sx = this.sy = 0; if (Math.hypot(x - this.x, y - this.y) < 170 * (S.mobile ? 0.55 : 1)) { this._path = null; this.rest(x, y); return; } // 이미 가까우면 떠다니며 천천히
      const t0 = S.t, J = this.plan(() => [x, y, 0, 0], 0.6, 3.4); this.mode = 'path';
      this._path = () => { const k = clamp((S.t - t0) / J.T), p = J.f(k), q = [p[0] + this.sx, p[1] + this.sy]; if (k >= 1) { this._path = null; this.rest(q[0], q[1]); } return q; };
    }
    // 글줄을 따라 지나가며 글자를 깨우거나(wave · arc · loop) 지움(glide · rub). x1이 x0보다 왼쪽이면 거꾸로 지나감.
    // 빛이 휘어 와서 줄의 시작에 닿는 순간부터 글이 시작되고, 끝까지 빛이 글을 이끎. pre: 닿기 직전에 먼저 맺히기 시작하는 첫 글자의 폭
    // on: 뒤에 다음 줄이 이어짐(기세를 남김). 마지막 줄이면 끝에서 천천히 잦아들어 그 옆에 머묾
    write(x0, x1, y, dur, onX, o = {}) {
      this.roam = this._path = null; this.sx = this.sy = 0;
      const t0 = S.t, D = (dur * SPEED) / 1000, L = Math.abs(x1 - x0), s = x1 < x0 ? -1 : 1, R = Math.random, m = S.mobile ? 0.55 : 1, up = R() < 0.5 ? -1 : 1, p2 = R() * 6.28; let style = o.style || 'wave';
      if (style === 'loop' && (D < 2.4 || L < 600 * m)) style = 'wave'; // 짧은 줄에서는 고리를 돌 틈이 없음
      const n = style === 'arc' ? 0.5 + R() * 0.25 : style === 'rub' ? clamp(L / (330 * m), 1.2, 3) : clamp(L / (460 * m), 0.7, 2.2) * (0.85 + R() * 0.3);
      const A = (RM ? 4 : style === 'arc' ? 42 : style === 'rub' ? 30 : style === 'glide' ? 24 : 26) * m * (0.85 + R() * 0.3), lr = 40 * m, l0 = 0.3 + R() * 0.14;
      const v0 = 0.8, v1 = o.on ? 0.8 : 0.32, tc = 0.24, vend = (v1 * L) / D;
      const ease = (k) => { const a = k * k, b = a * k; return 3 * a - 2 * b + v0 * (b - 2 * a + k) + v1 * (b - a); };
      const G = (t) => { // 글을 쓰는 자리 (t: 이 줄이 시작된 뒤 흐른 시간)
        const k = clamp(t / D), e = ease(k), env = Math.sin(Math.PI * k) ** 1.4, over = Math.max(0, t - D);
        let ox = 0, oy = A * env * (up * Math.sin(Math.PI * 2 * n * e) + 0.2 * Math.sin(Math.PI * 3.1 * n * e + p2));
        if (style === 'loop' && !RM) { const q = Math.PI * 2 * smooth(clamp((k - l0) / 0.46)); ox = lr * Math.sin(q); oy += up * lr * (1 - Math.cos(q)); } // 도중에 한 바퀴 작은 고리
        if (style === 'rub' && !RM) ox = -s * 20 * m * env * Math.sin(Math.PI * 4 * n * e); // 문지르듯 앞뒤로도 흔들림
        return [x0 + s * (L * e + vend * tc * (1 - Math.exp(-over / tc))) + ox, y - 3 + oy];
      };
      const at = (t) => { const a = G(Math.max(0, t)), h = 0.02, b = G(Math.max(0, t) + h); return [a[0], a[1], (b[0] - a[0]) / h, (b[1] - a[1]) / h]; };
      const J = this.plan(() => at(0), 0.3, 2.6, o.lim), wait = J.T;
      this.mode = 'path';
      return new Promise((res) => {
        let open = true;
        this._path = () => {
          const t = S.t - t0, u = t - wait, p = t < J.T ? J.f(t / J.T) : G(u);
          if (open && onX && o.pre && u < 0 && u > -0.1) onX(x0 + s * o.pre);
          if (open && onX && u >= 0) onX(u >= D ? 1e9 * s : x0 + s * L * ease(u / D));
          if (open && u >= D) { open = false; res(); } // 글은 다 쓰였고, 빛은 남은 길을 마저 감
          const q = [p[0] + this.sx, p[1] + this.sy]; if (t >= J.T && u >= D + 1) { this._path = null; this.rest(q[0], q[1]); }
          return q;
        };
      });
    }
    // 정해 준 길을 따라감. fn(k) → [x, y, 깊이(앞 1 · 뒤 -1), 보이는 정도]. 끝나면 그 기세로 다음 움직임에 이어짐
    path(fn, dur) {
      this.roam = null; this.mode = 'path'; const t0 = S.t, D = (dur * SPEED) / 1000;
      return new Promise((res) => { this._path = () => { const k = clamp((S.t - t0) / D), p = fn(k); if (k >= 1) { this._path = null; this.rest(p[0], p[1]); this.dep = 0; this.vis = 1; res(); } return p; }; });
    }
    // 정해진 자리(가운데 x·y, 반지름 rx·ry) 안을 자유롭게 떠다님
    float(x, y, rx, ry, style) {
      this._path = null; this.mode = 'roam'; this.ax = x; this.ay = y; const s = Math.random() * 50, w = Math.random() < 0.5 ? -1 : 1;
      const P = {
        infinity: (p) => [rx * Math.sin(p), w * ry * 0.85 * Math.sin(2 * p)], // 누운 8자
        ring: (p) => [rx * 0.62 * (1 + 0.28 * Math.sin(p * 0.37)) * Math.cos(p), w * ry * (0.85 + 0.15 * Math.sin(p * 0.53)) * Math.sin(p)], // 숨 쉬듯 커졌다 작아지는 원
        swing: (p) => [rx * Math.sin(p), w * ry * 0.75 * Math.cos(2 * p + 0.8)], // 넓게 오가는 그네
        stroll: (p) => [rx * 2 * (noise(p * 0.42, s) - 0.5) + rx * 0.2 * Math.sin(p * 0.9), ry * 2 * (noise(p * 0.5, s + 9) - 0.5) + ry * 0.3 * Math.cos(p * 0.7)], // 정처 없이 거니는 산책
      }[style];
      let best = 1e9; this.ph = 0; for (let i = 0; i < 32; i++) { const p = (i / 32) * Math.PI * 2, [a, b] = P(p), d = Math.hypot(x + a - this.x, y + b - this.y); if (d < best) { best = d; this.ph = p; } } // 지금 자리에서 가장 가까운 곳부터
      this.roam = { P, v: (style === 'ring' ? 0.72 : 0.54) * (S.mobile ? 1.1 : 1) };
    }
    update(dt) {
      const pp = this.mode === 'path' && this._path ? this._path() : null, fo = !pp && this.follow && (this.mode === 'idle' || this.mode === 'roam') ? this.follow() : null;
      if (pp || fo) {
        const ox = this.x, oy = this.y;
        if (pp) { this.x = pp[0]; this.y = pp[1]; this.dep = pp[2] || 0; this.vis = pp[3] === undefined ? 1 : pp[3]; if (dt > 0) { this.vx = (this.x - ox) / dt; this.vy = (this.y - oy) / dt; } }
        else { // 손끝(마우스)을 따라다님: 살짝 늦게, 부드럽게
          this.ax = fo[0]; this.ay = fo[1]; const k = fo[2], c = 1.8 * Math.sqrt(k), h = dt / 4, bx = Math.sin(S.t * 1.3) * 3, by = Math.sin(S.t * 2.1 + 1) * 2.4;
          const cap = fo[3] || 1e9;
          for (let s = 0; s < 4; s++) { const sv = Math.hypot(this.vx, this.vy); if (sv > cap) { this.vx *= cap / sv; this.vy *= cap / sv; } this.vx += ((fo[0] + bx - this.x) * k - this.vx * c) * h; this.vy += ((fo[1] + by - this.y) * k - this.vy * c) * h; this.x += this.vx * h; this.y += this.vy * h; }
        }
        const s1 = Math.hypot(this.vx, this.vy); if (s1 > 8) this.hd = Math.atan2(this.vy, this.vx); this.sp = Math.min(s1, 400); this.om = 0; this.pm = null; this.after(dt); return;
      }
      const md = this.mode, m = S.mobile ? 0.55 : 1; // idle · roam
      let tx, ty, gain, vmax, vmin, wmax;
      if (md === 'idle') { // 느린 8자를 그리며 떠 있음
        const wd = this.wander * m; tx = this.ax + (Math.sin(S.t * 0.8) * 13 + (noise(S.t * 0.3, 3.1) - 0.5) * 16) * wd; ty = this.ay + (Math.sin(S.t * 1.6 + 0.6) * 9 + (noise(S.t * 0.27, 7.7) - 0.5) * 16) * wd; gain = 1.4; vmax = 120 * m; vmin = 34 * m; wmax = 4;
      } else { this.ph += this.roam.v * dt; const [a, b] = this.roam.P(this.ph); tx = this.ax + a; ty = this.ay + b; gain = 1.2; vmax = 230 * m; vmin = 80 * m; wmax = 3.4; }
      // 목표가 움직이는 빠르기를 함께 따라감 (뒤처져 끌려가지 않게)
      const same = this.pm === md && dt > 0 && Math.hypot(tx - this.ptx, ty - this.pty) < 60 * m, fx = same ? (tx - this.ptx) / dt : 0, fy = same ? (ty - this.pty) / dt : 0; this.ptx = tx; this.pty = ty; this.pm = md;
      const dx = (tx - this.x) * gain + fx, dy = (ty - this.y) * gain + fy, want = Math.hypot(dx, dy);
      if (want > 1) {
        let df = Math.atan2(dy, dx) - this.hd; df = Math.atan2(Math.sin(df), Math.cos(df));
        const ow = clamp(df * wmax * 0.9, -wmax, wmax) * Math.min(1, want / (14 * m)); this.om += (ow - this.om) * (1 - Math.exp(-dt * 12)); const lim = this.sp / ((md === 'idle' ? 16 : 30) * m); this.om = clamp(this.om, -lim, lim); this.hd += this.om * dt; // 도는 빠르기도 서서히 바뀌고, 아무리 급해도 정해진 반지름보다 좁게는 돌지 않음
        const goal = clamp(want, vmin, vmax) * (0.5 + 0.5 * Math.max(0, Math.cos(df))); this.sp += (goal - this.sp) * (1 - Math.exp(-dt * 4)); // 크게 돌 때는 느려져 작은 원으로
      }
      this.vx = Math.cos(this.hd) * this.sp; this.vy = Math.sin(this.hd) * this.sp; this.x += this.vx * dt; this.y += this.vy * dt;
      this.after(dt);
    }
    after(dt) { // 잔광 · 불티
      this.trail.push([this.x, this.y, this.vis]); if (this.trail.length > 44) this.trail.shift();
      const sp = this.sp;
      if (this.alpha > 0.3 && sp > 80 && Math.random() < sp / 500) this.sparks.push({ x: this.x, y: this.y, vx: (Math.random() - 0.5) * 34 - this.vx * 0.06, vy: (Math.random() - 0.5) * 34 - this.vy * 0.06 - 10, life: 0.6 + Math.random() * 0.6, age: 0 });
      for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.97; s.vy = s.vy * 0.97 - 6 * dt; if (s.age > s.life) this.sparks.splice(i, 1); }
    }
    draw(ctx) {
      if (this.alpha <= 0.01) return;
      const col = mix('#FFE3B4', '#FFAE52', this.amber), a = this.alpha, br = 1 + 0.12 * Math.sin(S.t * 2.2);
      ctx.globalCompositeOperation = ADD;
      if (DAY) { this.drawDay(ctx, a, br); return; }
      const n = this.trail.length; for (let j = 0; j < n - 1; j++) { const k = j / n, [x, y, v] = this.trail[j]; glow(ctx, col, x, y, 3 + 9 * k, 0.16 * k * k * a * v); }
      for (const s of this.sparks) glow(ctx, col, s.x, s.y, 4, 0.6 * (1 - s.age / s.life) * a);
      const z = this.size * (1 + 0.3 * this.dep), b = a * this.vis; // 앞으로 나오면 조금 커지고, 천 뒤로 돌면 가려짐
      glow(ctx, col, this.x, this.y, 40 * z * br, 0.36 * b);
      glow(ctx, '#FFF3DE', this.x, this.y, 12 * z, 0.85 * b);
      glow(ctx, '#FFFFFF', this.x, this.y, 3.2 * z, b);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }
  // 라이트 모드: 작은 해처럼. 짙은 호박빛 무리 안에 흰 심
  Light.prototype.drawDay = function (ctx, a, br) {
    const col = mix('#F2A537', '#EA7F1C', this.amber), n = this.trail.length, z = this.size * (1 + 0.3 * this.dep), b = a * this.vis;
    for (let j = 0; j < n - 1; j++) { const k = j / n, [x, y, v] = this.trail[j]; glowRaw(ctx, col, x, y, 3 + 9 * k, 0.26 * k * k * a * v); }
    for (const s of this.sparks) glowRaw(ctx, col, s.x, s.y, 4, 0.8 * (1 - s.age / s.life) * a);
    glowRaw(ctx, mix(col, '#FFD58A', 0.45), this.x, this.y, 62 * z * br, 0.4 * b); glowRaw(ctx, col, this.x, this.y, 27 * z * br, 0.85 * b);
    glowRaw(ctx, '#FFF2CF', this.x, this.y, 13 * z, b); glowRaw(ctx, '#FFFFFF', this.x, this.y, 6 * z, b);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  };
  I.light = new Light();

  /* ================= 입자: 보낸 글자가 실로 흘러감 · 풀린 실오라기 ================= */
  const parts = [];
  I.fx = {
    vanish(text, rect, font, color, target, onArrive) {
      const w = Math.ceil(rect.w), h = Math.ceil(rect.h); if (!text || w < 2 || h < 2) return;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 0, h / 2);
      const d = x.getImageData(0, 0, w, h).data, step = S.mobile ? 3 : 2, list = [];
      for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) if (d[(yy * w + xx) * 4 + 3] > 120) list.push([xx, yy]);
      const max = S.mobile ? 520 : 1100; while (list.length > max) list.splice(Math.floor(Math.random() * list.length), 1);
      let arrived = 0; const total = list.length, tgt = typeof target === 'function' ? target : () => target;
      for (const [xx, yy] of list) {
        const sx = rect.x + xx, sy = rect.y + yy, g = tgt(xx / w), tf = typeof g === 'function' ? g : null, [tx, ty] = tf ? tf() : g; // 목표가 함수면 날아가는 동안 매 프레임 다시 읽음(움직이는 천을 따라감)
        parts.push({ kind: 'v', sx, sy, x: sx, y: sy, tx, ty, cx: sx + (Math.random() - 0.5) * 160, cy: Math.min(sy, ty) - 40 - Math.random() * 140, delay: (xx / w) * 0.45 + Math.random() * 0.08, dur: 0.9 + Math.random() * 0.7, age: 0, tf, col: DAY ? lumi(color) : color, done: false,
          arrive() { arrived++; if (onArrive && (arrived === 1 || arrived % 40 === 0 || arrived === total)) onArrive(arrived / total); } });
      }
    },
    flying() { return parts.some((p) => p.kind === 'v'); }, // (v9) 보낸 글의 빛 가루가 아직 천으로 날아가는 중인지
    puff(x, y, col) { for (let i = 0; i < 3; i++) parts.push({ kind: 'p', x, y, vx: (Math.random() - 0.5) * 40, vy: 10 + Math.random() * 30, age: 0, life: 0.8 + Math.random() * 0.6, col }); },
  };
  function drawParts(ctx, dt) {
    if (!parts.length) return; ctx.globalCompositeOperation = ADD;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt;
      if (p.kind === 'v') {
        if (p.age < p.delay) { ctx.globalAlpha = 0.9; ctx.fillStyle = T.paper; ctx.fillRect(p.sx, p.sy, 1.4, 1.4); continue; }
        if (p.tf) [p.tx, p.ty] = p.tf();
        const k = clamp((p.age - p.delay) / p.dur), e = EASE.inOut(k), q = 1 - e;
        p.x = q * q * p.sx + 2 * q * e * p.cx + e * e * p.tx + Math.sin(p.age * 6 + p.sy) * 6 * Math.sin(Math.PI * k);
        p.y = q * q * p.sy + 2 * q * e * p.cy + e * e * p.ty;
        ctx.globalAlpha = (1 - k ** 6) * 0.9; ctx.fillStyle = mix(T.paper, p.col, Math.min(1, k * 1.6)); const s = 1.4 - k * 0.5; ctx.fillRect(p.x, p.y, s, s);
        if (k >= 1) { if (!p.done) { p.done = true; p.arrive(); } parts.splice(i, 1); }
      } else {
        const k = p.age / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt;
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.8; ctx.fillStyle = vis(p.col); ctx.fillRect(p.x, p.y, 1.6, 1.6);
        if (k >= 1) parts.splice(i, 1);
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  /* ================= 반딧불이 (엠버빛) ================= */
  class Fireflies {
    constructor() { this.list = []; this.region = null; this.gather = 0; this.sync = 0; this.warm = 0; this.alpha = 0; this.land = 0; this.home = null; }
    spawn(n, from) {
      const R = this.region && this.region(); if (!R) return;
      for (let i = 0; i < n; i++) {
        const sx = from ? from[0] + (Math.random() - 0.5) * 30 : R.x + Math.random() * R.w, sy = from ? from[1] + (Math.random() - 0.5) * 10 : R.y + R.h + 40 + Math.random() * 80;
        this.list.push({ x: sx, y: sy, hd: -Math.PI / 2 + (Math.random() - 0.5) * 2, sp: 16 + Math.random() * 22, ph: Math.random() * 3, per: 1.7 + Math.random() * 1.7, seed: Math.random() * 100, tr: [], lx: Math.random(), ly: Math.random() });
      }
    }
    clear() { this.list.length = 0; }
    // 아쉬움 구간 둘레에서만: 그 구간 양옆 가까이(가끔은 천 위)에 잡은 다음 자리를 향해 천천히 휘어 날고, 닿으면 또 가까운 자리로. 천이 옮겨가거나 커지면 자리도 함께 옮겨감(map)
    aim(b, H) {
      const R = Math.random, s = R(), m = H.m, [a, z] = H.amber, pz = (z - a) * 0.08;
      if (s < 0.38) { b.u = 0; b.ox = -m * (0.04 + 0.36 * R()); } else if (s < 0.76) { b.u = 1; b.ox = m * (0.04 + 0.36 * R()); } else { b.u = 0.12 + 0.76 * R(); b.ox = 0; } // 대부분 그 구간의 양옆, 가끔은 천 위
      b.w = a - pz + (z - a + pz * 2) * R(); b.oy = (R() - 0.5) * m * 0.12; b.left = 3 + R() * 3.5;
    }
    // 천에 붙어 있음: 자리를 천 상자에 대한 비율로 기억해, 천이 옮겨가거나 커지면 그 프레임에 함께 (뒤늦게 따라오지 않음)
    pin(b, H) { if (b.rx === undefined) { b.rx = (b.x - H.x) / H.w; b.ry = (b.y - H.y) / H.h; b.rt = b.tr.map((p) => [(p[0] - H.x) / H.w, (p[1] - H.y) / H.h]); } b.x = H.x + b.rx * H.w; b.y = H.y + b.ry * H.h; b.tr = b.rt.map((p) => [H.x + p[0] * H.w, H.y + p[1] * H.h]); }
    roam(dt, H) {
      for (const b of this.list) {
        this.pin(b, H);
        if (b.left === undefined) { b.v = 20 + Math.random() * 18; this.aim(b, H); }
        let tx = H.x + H.w * b.u + b.ox, ty = H.y + H.h * b.w + b.oy; b.left -= dt;
        if (b.left <= 0 || Math.hypot(tx - b.x, ty - b.y) < 26) { this.aim(b, H); tx = H.x + H.w * b.u + b.ox; ty = H.y + H.h * b.w + b.oy; }
        let dh = Math.atan2(ty - b.y, tx - b.x) - b.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        b.hd += (clamp(dh, -1.2, 1.2) * 1.6 + (noise(b.seed + 70, S.t * 0.5) - 0.5) * 1.6) * dt;
        const sp = b.v * (0.55 + 0.9 * noise(b.seed + 20, S.t * 0.6)) * (S.mobile ? 0.6 : 1) * SPEED; // 빨라졌다 느려졌다
        b.x += Math.cos(b.hd) * sp * dt; b.y += (Math.sin(b.hd) * sp + Math.sin(S.t * 1.4 + b.seed) * 5) * dt; // 은은하게 떠다님
        b.rx = (b.x - H.x) / H.w; b.ry = (b.y - H.y) / H.h; b.rt.push([b.rx, b.ry]); if (b.rt.length > 10) b.rt.shift(); this.pin(b, H);
      }
    }
    update(dt) {
      const H = this.home && this.home(); if (H) return this.roam(dt, H);
      const R = this.region && this.region(); if (!R || !this.list.length) return;
      for (const b of this.list) {
        let tx, ty; b.rx = undefined;
        if (this.land > 0.01) { // 천 양쪽 가장자리(식서)와 그 구간 위로 내려앉음
          const fx = b.lx < 0.36 ? 0.03 + b.lx * 0.4 : b.lx < 0.72 ? 0.83 + (b.lx - 0.36) * 0.4 : 0.2 + (b.lx - 0.72) * 2.1;
          tx = R.x + R.w * fx; ty = R.y + R.h * (0.15 + b.ly * 0.7);
        }
        else {
          const spread = lerp(1.5, 0.7, this.gather);
          tx = R.x + R.w * (0.5 + (noise(b.seed, S.t * 0.08) - 0.5) * spread * 1.4); ty = R.y + R.h * (0.5 + (noise(b.seed + 30, S.t * 0.08) - 0.5) * spread * 1.8);
        }
        const want = Math.atan2(ty - b.y, tx - b.x); let dh = want - b.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        b.hd += dh * dt * (1.2 + this.gather * 2 + this.land * 3) + (noise(b.seed + 70, S.t * 0.7) - 0.5) * 5 * dt * (1 - this.land);
        const dist = Math.hypot(tx - b.x, ty - b.y), sp = lerp(b.sp, Math.min(b.sp, dist * 1.5), this.land);
        b.x += Math.cos(b.hd) * sp * dt + Math.sin(S.t * 1.3 + b.seed * 2) * 10 * dt * (1 - this.land); b.y += Math.sin(b.hd) * sp * dt + Math.sin(S.t * 2 + b.seed) * 14 * dt * (1 - this.land);
        b.tr.push([b.x, b.y]); if (b.tr.length > 7) b.tr.shift();
      }
    }
    map(fn) { if (this.home && this.home()) return; for (const b of this.list) { [b.x, b.y] = fn(b.x, b.y); for (const p of b.tr) [p[0], p[1]] = fn(p[0], p[1]); } } // 천이 옮겨가거나 커진 만큼 함께
    level(b) { // 빠르게 켜지고 천천히 꺼지는 발광 리듬 · 모이면 함께 깜빡임
      const per = lerp(b.per, 2.1, this.sync), ph = ((((S.t + lerp(b.ph, 0, this.sync)) % per) + per) % per) / per;
      const f = ph < 0.07 ? ph / 0.07 : Math.exp(-(ph - 0.07) * 8);
      if (this.home) return 0.26 + 0.74 * (ph < 0.12 ? smooth(ph / 0.12) : Math.exp(-(ph - 0.12) * 3.4)); // 켜졌다 천천히 잦아들고, 완전히 꺼지지는 않아 어디로 가는지 보임
      return lerp(0.08 + 0.92 * f, 0.72 + 0.12 * Math.sin(S.t * 1.7 + b.seed), this.warm);
    }
    draw(ctx) {
      if (this.alpha <= 0.01 || !this.list.length) return;
      ctx.globalCompositeOperation = ADD;
      const HB = this.home && this.home(); if (HB) for (const b of this.list) if (b.rx !== undefined) this.pin(b, HB); // 그리기 직전의 천 자리에 맞춤
      const H = !!this.home, z = H ? (S.mobile ? 1.25 : 1.7) : 1, halo = mix('#FFB24F', '#F2CF7A', H ? this.warm * 0.35 : this.warm), core = mix('#FFF2B8', '#FFF6DE', this.warm);
      for (const b of this.list) {
        const L = this.level(b) * this.alpha;
        glow(ctx, halo, b.x, b.y, 80 * (H ? 1.2 : 1), (H ? 0.15 : 0.07) * L);
        for (let j = 0; j < b.tr.length - 1; j++) glow(ctx, halo, b.tr[j][0], b.tr[j][1], 4 * z, (H ? 0.2 : 0.12) * (j / b.tr.length) * L);
        glow(ctx, halo, b.x, b.y, (10 + 22 * L) * z, (H ? 0.85 : 0.6) * L);
        glow(ctx, core, b.x, b.y, 4.4 * z, 0.95 * Math.max(L, 0.25 * this.alpha));
        glow(ctx, '#FFFFFF', b.x, b.y, (DAY ? 2.6 : 1.8) * z, 0.9 * L);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }
  I.fireflies = new Fireflies();

  /* ================= 주석 (단어 → 무늬, Igloo식 HUD) ================= */
  const pad = (n) => String(n).padStart(4, '0');
  function drawNotes(ctx) {
    const L = S.loom; if (!L || !L.notes.length || L.alpha < 0.05) return;
    ctx.save(); ctx.textBaseline = 'middle';
    const right = L.x0 + L.cw, lx = S.mobile ? 14 : right + 46;
    if (!S.mobile) { let low = L.fellY - 34; for (let k = L.notes.length - 1; k >= 0; k--) { const n = L.notes[k], [nr, nc] = L.noteRC(n), y = Math.max(50, Math.min(L.cellXY(nr, nc)[1] - 14, low)); n.y = n.y === undefined ? y : n.y + (y - n.y) * Math.min(1, S.dt * 7); low = y - 46; } } // 겹치지 않게 새 주석부터 위로 차례로, 자리는 부드럽게 옮겨 감
    L.notes.forEach((n, k) => {
      const age = S.t - n.t0, a = clamp(age / 0.35) * (age < 6.5 ? 1 : Math.max(0.28, 1 - (age - 6.5) / 0.8)) * L.alpha; if (a <= 0) return;
      if (S.mobile && k < L.notes.length - 3) return;
      const km = S.mobile ? k - Math.max(0, L.notes.length - 3) : k;
      const [cx, cy] = L.cellXY(...L.noteRC(n)), ly = S.mobile ? 78 + km * 38 : n.y;
      ctx.globalAlpha = a; ctx.strokeStyle = rgba(T.paper, 0.4); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(cx, cy); if (!S.mobile) { ctx.lineTo(right + 14, ly); ctx.lineTo(lx - 6, ly); } else ctx.lineTo(lx + 60, ly + 16); ctx.stroke();
      ctx.globalCompositeOperation = ADD; glow(ctx, n.col, cx, cy, 16, 0.9 * a); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
      ctx.fillStyle = vis(n.col); ctx.beginPath(); ctx.arc(cx, cy, 2, 0, 7); ctx.fill();
      const t1 = `‘${n.b ? n.b.word : n.word}’ → ${(n.b && n.b.label) || n.name}`, t2 = n.sub || `R ${pad(n.r)} · C ${pad(n.c)}`;
      ctx.font = `500 ${S.mobile ? 12 : 14.5}px "IBM Plex Mono", Pretendard, monospace`;
      if (S.mobile) { const w = Math.max(ctx.measureText(t1).width, t2.length * (n.sub ? 9 : 6)) + 18; ctx.fillStyle = DAY ? 'rgba(246,241,230,.86)' : 'rgba(11,10,9,.78)'; ctx.fillRect(lx - 4, ly - 10, Math.max(w, 120), 32); }
      ctx.fillStyle = T.paper; ctx.fillText(t1, lx + 4, ly);
      ctx.fillStyle = rgba(T.paper, DAY ? 0.66 : 0.5); ctx.font = `500 ${S.mobile ? 10.5 : 12.5}px "IBM Plex Mono", ui-monospace, monospace`; ctx.fillText(t2, lx + 4, ly + (S.mobile ? 14 : 18));
    });
    ctx.restore();
  }

  /* ================= 루프 ================= */
  let last = performance.now();
  function frame(now) {
    if (!!I.covered !== held) hold(!!I.covered);
    if (I.covered) { last = now; requestAnimationFrame(frame); return; } // 브랜드 페이지가 화면을 다 덮은 동안은 그리기를 쉼 (시계도 멈춤)
    let dt = (now - last) / 1000; last = now; WT += Math.min(Math.max(dt, 0), 0.25); runWaits(); dt = Math.min(Math.max(dt, 0), 1 / 30); S.dt = dt; S.t += dt;
    runTweens(); stepCamera(dt); S.helix.shift += S.helix.v * dt;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawAtmo(); drawDust(dt); drawOpening();
    const Lm = S.loom;
    if (Lm) { Lm.update(dt); if (Lm.alpha > 0.01) Lm.draw(); }
    for (const t of S.threads) {
      if (Lm && t.feed > 0 && t.owner) { const [ax, ay] = Lm.attach(t.owner); t.ax = ax; t.ay = ay; }
      t.update(dt);
    }
    drawThreads();
    f.setTransform(DPR, 0, 0, DPR, 0, 0); f.clearRect(0, 0, W, H);
    drawNotes(f); drawParts(f, dt);
    if (S.onFrame) S.onFrame(dt); // 천을 먼저 제자리로 옮긴 뒤에 반딧불이를 그림: 천에 붙은 반딧불이가 한 프레임 늦게 따라오지 않게
    I.fireflies.update(dt); I.fireflies.draw(f);
    I.light.update(dt); I.light.draw(f);
    requestAnimationFrame(frame);
  }
  if (document.documentElement.classList.contains('light')) I.setTheme(true); // 지난번에 고른 모드로 시작 (index.html이 화면이 뜨기 전에 표시해 둠)
  resize();
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
})();
