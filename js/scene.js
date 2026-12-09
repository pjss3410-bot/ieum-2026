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

  /* ================= 트윈 · 대기 ================= */
  const S = (I.scene = {
    t: 0, dt: 0.016, W: 0, H: 0, VH: 0, mobile: false, kb: 0, dpr: 1,
    mouse: { x: -9999, y: -9999, on: false },
    atmo: { k: 1, warm: 0, focus: 0 }, flow: 1,
    threads: [], helix: { k: 0, spread: 0, yc: 0, w: 44 },
    opening: { mode: 'off', alpha: 1, p: 0 }, loom: null, onFrame: null,
  });
  const tweens = [];
  I.tween = (obj, props, dur = 600, ease = 'inOut') => new Promise((res) => {
    const fn = typeof ease === 'function' ? ease : EASE[ease] || EASE.inOut, from = {}, to = {};
    for (const tw of tweens) if (tw.obj === obj) for (const k in props) delete tw.to[k];
    for (const k in props) { from[k] = obj[k]; to[k] = props[k]; }
    tweens.push({ obj, from, to, t0: S.t, dur: Math.max(16, dur * SPEED) / 1000, fn, res });
  });
  I.wait = (ms) => new Promise((r) => setTimeout(r, ms * SPEED));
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
  let W = 0, H = 0, VH = 0, DPR = 1;
  function resize() {
    W = innerWidth; H = innerHeight; S.mobile = W < 720;
    const vv = window.visualViewport; VH = vv ? Math.round(vv.height) : H;
    S.kb = H - VH > 80 ? H - VH : 0; if (!S.kb) VH = H;
    DPR = Math.min(devicePixelRatio || 1, S.mobile ? 1.75 : 2);
    for (const c of [bg, fxc]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    Object.assign(S, { W, H, VH, dpr: DPR });
    const rs = document.documentElement.style; rs.setProperty('--vh', VH + 'px'); rs.setProperty('--kb', S.kb + 'px');
    if (S.loom) S.loom.layout();
    if (S.opening.mode !== 'off' && S.opening.R) I.buildOpeningPath(true);
    initDust();
  }
  addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { S.mouse.x = e.clientX; S.mouse.y = e.clientY; S.mouse.on = e.pointerType === 'mouse'; }, { passive: true });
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
  function glow(ctx, hex, x, y, r, a) { if (a <= 0.004 || r <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowSprite(hex), x - r, y - r, r * 2, r * 2); }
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
    g.globalCompositeOperation = 'lighter';
    const warmA = mix('#9C4A24', '#B87A2C', A.warm), coolB = mix('#22406A', '#2B3F5C', A.warm);
    glow(g, warmA, W * (0.1 + 0.1 * noise(t * 0.05, 1)), VH * (0.06 + 0.14 * noise(t * 0.04, 2)), M * 0.62, 0.32 * A.k);
    glow(g, coolB, W * (0.92 - 0.1 * noise(t * 0.045, 3)), VH * (0.95 - 0.12 * noise(t * 0.05, 4)), M * 0.7, 0.34 * A.k);
    glow(g, '#4A3524', W * (0.5 + 0.12 * (noise(t * 0.03, 5) - 0.5)), VH * 0.5, M * 0.45, 0.16 * A.k);
    if (A.focus > 0) glow(g, '#6B5A44', W * (S.mobile ? 0.5 : 0.4), VH * 0.32, M * 0.5, 0.28 * A.focus); // 마주하기 스포트라이트
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  const dust = [];
  function initDust() { dust.length = 0; const n = S.mobile ? 46 : 110; for (let i = 0; i < n; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), s: Math.random() * 100 }); }
  function drawDust(dt) {
    const mx = S.mouse.x > -999 ? (S.mouse.x - W / 2) / W : 0, my = S.mouse.y > -999 ? (S.mouse.y - H / 2) / H : 0;
    g.globalCompositeOperation = 'lighter';
    for (const d of dust) {
      d.x += (3 + 12 * d.z) * dt * S.flow + (noise(d.s, S.t * 0.1) - 0.5) * 6 * dt;
      d.y += (noise(d.s + 40, S.t * 0.12) - 0.55) * 10 * dt;
      if (d.x > W + 20) d.x = -20; if (d.y < -20) d.y = H + 20; if (d.y > H + 20) d.y = -20;
      const x = d.x - mx * 26 * d.z, y = d.y - my * 18 * d.z, tw = 0.6 + 0.4 * Math.sin(S.t * (0.6 + d.z) + d.s);
      if (d.z > 0.88) glow(g, '#E8D9BE', x, y, 5 + (d.z - 0.88) * 100, 0.05 * tw);
      else { g.globalAlpha = (0.08 + 0.32 * d.z) * tw; g.fillStyle = '#E9DDC8'; const r = 0.5 + d.z * 1.1; g.fillRect(x - r / 2, y - r / 2, r, r); }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* ================= 01 오프닝: 그려지는 원 → 굴러가며 풀리는 밑줄 ================= */
  // 원은 끝까지 완전한 원. 반시계로 한 바퀴 구르며 바닥에 닿은 부분부터 실이 풀려 밑줄이 됨
  I.buildOpeningPath = (keep) => {
    const O = S.opening, R = clamp(Math.min(W, VH) * 0.05, 30, 44), L = Math.PI * 2 * R;
    const cx = W / 2, cy = Math.round(VH * 0.46);
    if (!keep) Object.assign(O, { mode: 'load', p: 0, alpha: 1, ux: cx, uy: cy, s: 0, u0: 0, even: 0, sheen: -1, lineW: 1.3 });
    Object.assign(O, { R, L, cx, cy, gy: cy + R });
    return O;
  };
  const penW = (u, L) => 0.9 + 1.5 * (0.5 + 0.5 * Math.sin((u / L) * Math.PI * 2 + 0.9)); // 붓처럼 굵고 가는 결 — 회전이 보이게
  function drawOpening() {
    const O = S.opening; if (O.mode === 'off' || O.alpha <= 0.01) return;
    const R = O.R, L = O.L, N = 160, du = L / N, ctx = g;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = T.paper;
    const seg = (x1, y1, x2, y2, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    const P = (cx, cy, a) => [cx + R * Math.cos(a), cy - R * Math.sin(a)];
    const glowPath = new Path2D(); let head = null;
    if (O.mode === 'load') {
      ctx.globalAlpha = O.alpha * 0.1; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(O.ux, O.uy, R, 0, 7); ctx.stroke();
      ctx.globalAlpha = O.alpha; const end = O.p * L;
      for (let u = 0; u < end; u += du) {
        const u2 = Math.min(end, u + du), [x1, y1] = P(O.ux, O.uy, -Math.PI / 2 - u / R), [x2, y2] = P(O.ux, O.uy, -Math.PI / 2 - u2 / R);
        seg(x1, y1, x2, y2, penW(u, L)); if (u === 0) glowPath.moveTo(x1, y1); glowPath.lineTo(x2, y2); head = [x2, y2];
      }
    } else if (O.mode === 'roll') {
      const s = O.s, cx = O.x0 - s, cy = O.gy - R; ctx.globalAlpha = O.alpha;
      glowPath.moveTo(O.x0, O.gy);
      for (let v = 0; v < s; v += du) { const v2 = Math.min(s, v + du); seg(O.x0 - v, O.gy, O.x0 - v2, O.gy, penW((O.u0 + v) % L, L)); glowPath.lineTo(O.x0 - v2, O.gy); }
      for (let v = s; v < L - 0.01; v += du) {
        const v2 = Math.min(L, v + du), [x1, y1] = P(cx, cy, -Math.PI / 2 - (v - s) / R), [x2, y2] = P(cx, cy, -Math.PI / 2 - (v2 - s) / R);
        seg(x1, y1, x2, y2, penW((O.u0 + v) % L, L)); glowPath.lineTo(x2, y2); head = [x2, y2];
      }
    } else if (O.mode === 'line') {
      ctx.globalAlpha = O.alpha; const step = 3; glowPath.moveTo(O.lineXa, O.lineY);
      for (let x = O.lineXa; x < O.lineXb; x += step) {
        const x2 = Math.min(O.lineXb, x + step), v = O.x0 - x;
        const w0 = v >= 0 && v <= L ? penW((O.u0 + v) % L, L) : O.lineW;
        seg(x, O.lineY, x2, O.lineY, lerp(w0, O.lineW, O.even)); glowPath.lineTo(x2, O.lineY);
      }
    }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = O.alpha * 0.12; ctx.lineWidth = 9; ctx.strokeStyle = '#F3DFC0'; ctx.stroke(glowPath);
    if (head && O.mode !== 'line') { glow(ctx, '#FFE7C2', head[0], head[1], 16, 0.5 * O.alpha); glow(ctx, '#FFFFFF', head[0], head[1], 4, 0.9 * O.alpha); }
    if (O.mode === 'line' && O.sheen >= 0) { const sx = lerp(O.lineXa, O.lineXb, O.sheen), a = Math.sin(Math.PI * clamp(O.sheen)) * O.alpha; glow(ctx, '#FFE2B8', sx, O.lineY, 90, 0.35 * a); glow(ctx, '#FFFFFF', sx, O.lineY, 10, 0.8 * a); }
    ctx.restore();
  }

  /* ================= 실: 장력 있는 줄(파동) + 연사(꼬인 가닥) ================= */
  const NF = 6;
  class Thread {
    constructor(o) {
      Object.assign(this, {
        color: '#CFC6B6', prev: null, dye: 1.2, y: VH * 0.5, amp: 0, alpha: 1, split: 1, splitFront: 1.4, sheen: 0, energy: 0,
        side: 0, seed: Math.random() * 100, labelEl: null, labelAlpha: 0, labelBelow: false, cycleK: 0,
        feed: 0, feedSide: -1, ax: 0, ay: 0, owner: null,
      }, o);
      if (!this.prev) this.prev = this.color;
      this.n = S.mobile ? 72 : 96; this.off = new Float32Array(this.n); this.vel = new Float32Array(this.n); this.pulses = [];
      this.px = new Float32Array(this.n); this.py = new Float32Array(this.n); this.arc = new Float32Array(this.n);
      this.layout();
    }
    shown() { if (this.cycleK <= 0) return this.color; return mix(this.color, hslToHex(S.t * 70 + this.seed * 9, 0.45, 0.62), this.cycleK * 0.7); }
    baseY(x) {
      const Hx = S.helix; if (Hx.k <= 0.001 || !this.side) return this.y;
      const amp = Hx.w * (1 + Hx.spread * 7), hy = Hx.yc + this.side * amp * Math.sin(x * 0.0105 - S.t * 1.5);
      return lerp(this.y, hy, Hx.k);
    }
    helixDepth(x) { return this.side * Math.cos(x * 0.0105 - S.t * 1.5); }
    layout() {
      const n = this.n, fe = this.feed, wob = 1 - 0.6 * S.helix.k;
      const ex = this.feedSide < 0 ? -40 : W + 40, ey = this.ay + 26;
      let acc = 0;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), sx = lerp(-40, W + 40, u);
        let x = sx, y = this.baseY(sx) + this.off[i] * this.amp * wob;
        if (fe > 0) {
          const fu = this.feedSide < 0 ? u : 1 - u; // 오른쪽 실패에서 오는 실도 화면 위 순서는 그대로 (중간에 뭉치지 않게)
          const fx = lerp(ex, this.ax, fu), fy = lerp(ey, this.ay, fu) + Math.sin(Math.PI * u) * 22 + this.off[i] * 0.45 * this.amp * Math.sin(Math.PI * u);
          x = lerp(x, fx, fe); y = lerp(y, fy, fe);
        }
        this.px[i] = x; this.py[i] = y;
        if (i) acc += Math.hypot(x - this.px[i - 1], y - this.py[i - 1]); this.arc[i] = acc;
      }
    }
    update(dt) {
      const n = this.n, sub = 2, h = dt / sub, ampPx = S.mobile ? 0.7 : 1, m = S.mouse;
      this.energy *= Math.exp(-dt / 1.4);
      for (let s = 0; s < sub; s++) {
        // 왼쪽 끝에서 생긴 흔들림이 장력을 타고 오른쪽으로 전해짐 (평행이동이 아니라 흐름)
        this.off[0] = ((noise(this.seed, S.t * 1.3) - 0.5) * 44 + Math.sin(S.t * 4.1 + this.seed) * 7 + Math.sin(S.t * 1.7 + this.seed * 2) * 5) * ampPx * (1 + this.energy * 0.9);
        for (let i = 1; i < n - 1; i++) {
          const lap = this.off[i - 1] + this.off[i + 1] - 2 * this.off[i];
          let F = (noise(i * 0.09 + this.seed, S.t * 0.2) - 0.5) * 150 * ampPx;
          const dx = this.px[i] - m.x, dy = this.py[i] - m.y, d = Math.hypot(dx, dy);
          if (d < 150 && this.amp > 0.2) F += (dy >= 0 ? 1 : -1) * 2600 * (1 - d / 150) ** 2 / Math.max(this.amp, 0.3);
          this.vel[i] += (430 * lap - 1.1 * this.off[i] - 0.42 * this.vel[i] + F) * h;
        }
        for (let i = 1; i < n; i++) this.off[i] += this.vel[i] * h;
        this.off[n - 1] = this.off[n - 2] * 0.9;
      }
      // 실을 따라 흐르는 빛 펄스 (쓰는 동안 늘어남)
      if (this.alpha > 0.2 && Math.random() < dt * (0.3 + this.energy * 5)) this.pulses.push({ u: -0.08, v: 0.1 + Math.random() * 0.12 + this.energy * 0.08, len: 0.05 + Math.random() * 0.08, a: 0.4 + Math.random() * 0.6 });
      for (let i = this.pulses.length - 1; i >= 0; i--) { const p = this.pulses[i]; p.u += p.v * dt; if (p.u - p.len > 1) this.pulses.splice(i, 1); }
      this.layout();
    }
    pointAt(u) { const i = clamp(u) * (this.n - 1), a = Math.floor(i), b = Math.min(this.n - 1, a + 1), k = i - a; return [lerp(this.px[a], this.px[b], k), lerp(this.py[a], this.py[b], k)]; }
    yAt(x) { const i = clamp((x + 40) / (W + 80)) * (this.n - 1), a = Math.floor(i), b = Math.min(this.n - 1, a + 1); return lerp(this.py[a], this.py[b], i - a); }
    gradient(ctx, dl, a) { // 염색 앞부분: 왼쪽에서부터 새 색이 번짐
      const gr = ctx.createLinearGradient(this.px[0], this.py[0], this.px[this.n - 1], this.py[this.n - 1]);
      const c = shade(this.shown(), dl), p = shade(this.prev, dl), d = clamp(this.dye, 0, 1.2);
      if (d >= 1.1) { gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, a)); return gr; }
      gr.addColorStop(0, rgba(c, a)); gr.addColorStop(clamp(d - 0.07), rgba(c, a)); gr.addColorStop(clamp(d), rgba(mix(c, '#FFF1D6', 0.5), a)); gr.addColorStop(clamp(d + 0.06), rgba(p, a)); gr.addColorStop(1, rgba(p, a));
      return gr;
    }
    // 가닥 경로를 꼬임의 앞/뒤, 나선의 앞/뒤로 나눠 담음
    buckets() {
      const n = this.n, B = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], helixOn = S.helix.k > 0.05 && this.side;
      const twK = 0.024, twS = 1.9, spl = this.split;
      for (let fi = 0; fi < NF; fi++) {
        const ph0 = (fi / NF) * Math.PI * 2; let prevKey = -1;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1), x = this.px[i], y = this.py[i];
          const tx = i < n - 1 ? this.px[i + 1] - x : x - this.px[i - 1], ty = i < n - 1 ? this.py[i + 1] - y : y - this.py[i - 1], tl = Math.hypot(tx, ty) || 1;
          const nx = -ty / tl, ny = tx / tl, sf = smooth(clamp((this.splitFront - u) / 0.12));
          const th = ph0 + this.arc[i] * twK - S.t * twS; // 꼬임이 오른쪽으로 흘러가며 실이 "공급되는" 느낌
          const r = (0.7 + 2.6 * spl * sf) * (0.8 + 0.5 * noise(fi * 3.7 + this.seed, this.arc[i] * 0.008 - S.t * 0.35));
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
    const data = list.map((t) => ({ t, B: t.buckets() }));
    ctx.globalCompositeOperation = 'lighter';
    for (const { t } of data) {
      const spine = new Path2D(); spine.moveTo(t.px[0], t.py[0]); for (let i = 1; i < t.n; i++) spine.lineTo(t.px[i], t.py[i]);
      ctx.strokeStyle = t.gradient(ctx, 0.08, 0.07 * t.alpha); ctx.lineWidth = 14; ctx.stroke(spine);
      ctx.strokeStyle = t.gradient(ctx, 0.12, 0.12 * t.alpha); ctx.lineWidth = 4; ctx.stroke(spine);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (let key = 0; key < 4; key++) for (const { t, B } of data) {
      const front = key & 1, near = key >> 1;
      ctx.strokeStyle = t.gradient(ctx, front ? 0.06 : -0.16, (front ? 0.95 : 0.6) * (near ? 1 : 0.65) * t.alpha);
      ctx.lineWidth = front ? 1.15 : 0.95; ctx.stroke(B[key]);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const { t } of data) {
      const hl = mix(t.shown(), '#FFF4DE', 0.55);
      for (const p of t.pulses) {
        const a = clamp(p.u - p.len), b = clamp(p.u); if (b - a < 0.005) continue;
        const i0 = Math.floor(a * (t.n - 1)), i1 = Math.ceil(b * (t.n - 1)); if (i1 <= i0) continue;
        const path = new Path2D(); path.moveTo(t.px[i0], t.py[i0]); for (let i = i0 + 1; i <= i1; i++) path.lineTo(t.px[i], t.py[i]);
        const gr = ctx.createLinearGradient(t.px[i0], t.py[i0], t.px[i1], t.py[i1]); gr.addColorStop(0, rgba(hl, 0)); gr.addColorStop(1, rgba(hl, 0.75 * p.a * t.alpha));
        ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.stroke(path);
        if (p.u <= 1) glow(ctx, hl, t.px[i1], t.py[i1], 9, 0.4 * p.a * t.alpha);
      }
      if (t.sheen > 0 && t.sheen < 1) { const [sx, sy] = t.pointAt(t.sheen); glow(ctx, '#FFE7C4', sx, sy, 70, 0.3 * Math.sin(Math.PI * t.sheen) * t.alpha); }
    }
    ctx.restore();
    for (const t of list) if (t.labelEl) {
      const lx = S.mobile ? 18 : Math.max(28, W * 0.05), u = (lx + 40) / (W + 80);
      const [x, y] = t.feed > 0.5 ? t.pointAt(0.35) : t.pointAt(u);
      t.labelEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y + (t.labelBelow ? 10 : -26))}px)`;
      t.labelEl.style.opacity = (t.labelAlpha * t.alpha).toFixed(3);
    }
  }

  /* ================= 베틀: 두 실이 직접 오가며 짜는 천 ================= */
  const CHUNK = 48, MARGIN = 3;
  class Loom {
    constructor(o) {
      Object.assign(this, { pattern: 2, colors: { me: '#C47A4E', them: '#5C8C84' }, names: { me: '', them: '' }, chapter: 0, alpha: 1, amberLive: false }, o);
      this.rows = []; this.chunks = []; this.motifs = []; this.notes = []; this.p = 0; this.filled = 0; this.budget = 0; this.auto = 0; this.autoTarget = 0; this.speed = 0;
      this.weaveCount = 0; this.sr = 0; this.groupStart = { me: 0, them: 0 }; this.mark = { row: 0, p: 0 }; this.warpOn = 0; this.shed = 0;
      this.glowLine = null; this.layer = document.createElement('canvas'); this.lctx = this.layer.getContext('2d');
      this.layout(); this.startRow();
    }
    layout() {
      const mob = S.mobile;
      if (!this.nW) { this.cell = mob ? 6 : 7; this.rh = mob ? 4 : 4.5; this.nW = Math.round((mob ? W * 0.78 : Math.min(W * 0.32, 440)) / this.cell); this.warpDrop = new Array(this.nW).fill(0); }
      this.cw = this.nW * this.cell; this.x0 = Math.round((W - this.cw) / 2);
      this.fellY = Math.round(mob ? (S.kb ? VH * 0.36 : VH * 0.42) : VH * 0.5);
    }
    ownerFor(count) { return Math.floor(count / 2) % 2 === 0 ? 'me' : 'them'; }
    startRow() {
      const i = this.rows.length, o = this.ownerFor(this.weaveCount);
      const dir = o === 'me' ? (this.weaveCount % 2 === 0 ? 1 : -1) : this.weaveCount % 2 === 0 ? -1 : 1;
      const r = rng(strHash('row' + i) + 7);
      const row = { i, o, dir, ch: this.chapter, cells: new Array(this.nW).fill(null), amber: this.amberLive || this.chapter === I.AMBER_CHAPTER, done: false, painted: false, slub: (r() - 0.5) * 0.09 };
      if (this.weaveCount % 2 === 0) this.groupStart[o] = i;
      this.rows.push(row); this.live = row; this.p = 0; this.filled = 0;
      return row;
    }
    colOf(row, k) { return row.dir > 0 ? k : this.nW - 1 - k; }
    headCol() { return this.colOf(this.live, Math.min(this.nW - 1, Math.floor(this.p))); }
    cellAt(row, c) {
      const P = I.PATTERNS[this.pattern].f, r = row.i;
      const up = P(r, c), j = ((strHash(r + ':' + c) % 1000) / 1000 - 0.5) * 0.05;
      let col = shade(this.colors[row.o], row.slub + j), t = up === null ? 2 : up ? 1 : 0;
      if (this.amberLive && t === 1 && strHash('a' + r + ':' + c) % 100 < 6) col = '#FFB25C'; // 아쉬움을 쓰는 동안 섞이는 엠버 실
      for (const m of this.motifs) {
        if (r < m.r0 || r >= m.r0 + m.rows) continue;
        const res = motifCell(m, r - m.r0, c, this);
        if (res) { t = res.t; if (res.col) col = shade(res.col, j * 0.6); if (m.ember) row.amber = true; }
      }
      return { t, col };
    }
    typed(n = 1) { this.budget = Math.min(this.budget + this.nW * 0.34 * n, this.nW * 4); } // 글자 세 개 남짓에 한 단
    weaveAuto(rows) { this.autoTarget = this.rows.length - 1 + rows; this.auto = 1; return new Promise((res) => (this.autoRes = res)); }
    setMark() { this.mark = { row: this.live.i, p: this.p }; }
    update(dt) {
      // 쓰는 만큼 짜이고, 멈추면 약 0.8초에 걸쳐 감속
      const VMAX = this.nW * 3.2;
      const v = this.auto ? VMAX * 0.85 : Math.min(VMAX, this.budget * 3.4);
      if (!this.auto) this.budget = Math.max(0, this.budget - v * dt);
      this.speed = v;
      if (v > 0) this.advance(v * dt);
      if (this.auto && this.rows.length - 1 >= this.autoTarget) { this.auto = 0; const r = this.autoRes; this.autoRes = null; if (r) r(); }
      const N = this.rows.length - 1; this.sr += (N - this.sr) * (1 - Math.exp(-dt * 11));
      this.shed += dt;
      for (const row of this.rows) if (row.done && !row.painted && row.i < N - 1) this.paintRow(row);
      for (let i = this.notes.length - 1; i >= 0; i--) if (S.t - this.notes[i].t0 > 6.5) this.notes.splice(i, 1);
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
    addLine() { // 장의 경계 · 가는 금빛 한 줄이 짜이고 빛이 지나감
      if (this.p > 0.5) { while (this.filled < this.nW) { const c = this.colOf(this.live, this.filled); this.live.cells[c] = this.cellAt(this.live, c); this.filled++; } this.completeRow(); this.startRow(); }
      const row = this.live; row.o = 'line'; row.dir = 1;
      for (let c = 0; c < this.nW; c++) row.cells[c] = { t: 3, col: '#E9DCC2' };
      row.done = true; this.glowLine = { i: row.i, t0: S.t };
      const i = this.rows.length, o = this.ownerFor(this.weaveCount); this.startRow();
      return [i, o];
    }
    // 지우면 짠 칸이 풀림 (이번 답을 쓰기 시작한 자리까지만)
    unweave(dc) {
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
      const r0 = this.live.i, c0 = this.headCol(), rand = rng(strHash(word + r0) + 3), sc = big ? 1.4 : 1;
      const col = def.color === 'them' ? this.colors.them : def.color === 'me' ? this.colors.me : def.color;
      const m = { def, kind: def.kind, col, r0, rows: Math.round(def.rows * sc), c0, sc, rand, ember: def.id === 'sorry' };
      prepMotif(m, this); this.motifs.push(m);
      if (this.motifs.length > 18) this.motifs.shift();
      this.notes.push({ r: r0, c: c0, word, name: def.name, col: col || T.warp, t0: S.t });
      if (this.notes.length > 4) this.notes.shift();
      return m;
    }
    chunkFor(i) {
      const k = Math.floor(i / CHUNK);
      while (this.chunks.length <= k) {
        const c = document.createElement('canvas'); c.width = Math.ceil((this.cw + MARGIN * 2) * 2); c.height = Math.ceil(CHUNK * this.rh * 2);
        const x = c.getContext('2d'); x.scale(2, 2); this.chunks.push({ c, x });
      }
      return this.chunks[k];
    }
    paintRow(row) { const ch = this.chunkFor(row.i); drawRowCells(ch.x, row, this, MARGIN, (row.i % CHUNK) * this.rh); row.painted = true; }
    unpaintRow(row) { if (!row.painted) return; const ch = this.chunkFor(row.i); ch.x.clearRect(0, (row.i % CHUNK) * this.rh - 0.5, this.cw + MARGIN * 2, this.rh + 1); row.painted = false; }
    draw() {
      const ctx = g, L = this.lctx, top = Math.round(VH * 0.03), H2 = Math.max(10, this.fellY - top + this.rh * 2);
      const lw = Math.ceil((this.cw + MARGIN * 2 + 4) * DPR), lh = Math.ceil(H2 * DPR);
      if (this.layer.width !== lw || this.layer.height !== lh) { this.layer.width = lw; this.layer.height = lh; }
      L.setTransform(DPR, 0, 0, DPR, 0, 0); L.clearRect(0, 0, lw, lh); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1;
      const ox = -this.x0 + MARGIN + 2, oy = -top;
      for (let k = 0; k < this.chunks.length; k++) {
        const y0 = this.rowY(k * CHUNK); if (y0 > this.fellY + 4 || y0 + CHUNK * this.rh < top) continue;
        L.drawImage(this.chunks[k].c, this.x0 - MARGIN + ox, y0 + oy, this.cw + MARGIN * 2, CHUNK * this.rh);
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
      const odd = new Path2D(), even = new Path2D();
      for (let c = 0; c < this.nW; c++) {
        const d = this.warpDrop[c]; if (d <= 0) continue;
        const x = this.x0 + c * this.cell + half, yb = lerp(yTop, yEnd, EASE.out(d)), p = c % 2 ? odd : even; p.moveTo(x, yTop); p.lineTo(x, yb);
      }
      const wg = ctx.createLinearGradient(0, yTop, 0, yEnd);
      wg.addColorStop(0, rgba(T.warp, 0)); wg.addColorStop(0.12, rgba(T.warp, 0.42)); wg.addColorStop(clamp((this.fellY - yTop) / (yEnd - yTop)), rgba(T.warp, 0.7)); wg.addColorStop(1, rgba(T.warp, 0));
      ctx.strokeStyle = wg; ctx.lineWidth = Math.max(0.8, this.cell * 0.18);
      const sh = 0.5 + 0.5 * Math.cos(Math.min(1, this.shed * 3) * Math.PI); // 단이 바뀔 때 잉아가 들리듯 번갈아 밝아짐
      ctx.globalAlpha = this.alpha * (0.72 + 0.28 * sh); ctx.stroke(odd); ctx.globalAlpha = this.alpha * (1 - 0.28 * sh); ctx.stroke(even);
      ctx.globalCompositeOperation = 'lighter';
      for (let c = 0; c < this.nW; c++) { const d = this.warpDrop[c]; if (d > 0 && d < 1) glow(ctx, '#F4E2C4', this.x0 + c * this.cell + half, lerp(yTop, yEnd, EASE.out(d)), 7, 0.7 * (1 - d) + 0.2); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = this.alpha;
      ctx.drawImage(this.layer, this.x0 - MARGIN - 2, top, lw / DPR, H2);
      // 바디(reed): 막 짜인 단을 다져 올리는 빛
      const beat = clamp(this.rows.length - 1 - this.sr);
      if (beat > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = beat * 0.55 * this.alpha; ctx.fillStyle = '#F6E7CC'; ctx.fillRect(this.x0 - 10, ly + this.rh + 1, this.cw + 20, 1); ctx.globalCompositeOperation = 'source-over'; }
      if (this.glowLine) { const k = (S.t - this.glowLine.t0) / 1.6; if (k > 1) this.glowLine = null; else { const y = this.rowY(this.glowLine.i) + this.rh / 2; ctx.globalCompositeOperation = 'lighter'; glow(ctx, '#FFE2B0', lerp(this.x0 - 30, this.x0 + this.cw + 30, EASE.inOut(k)), y, 70, 0.55 * Math.sin(Math.PI * k)); ctx.globalCompositeOperation = 'source-over'; } }
      // 짜고 있는 사람의 북(shuttle) 머리
      if (this.warpOn > 0.5 && this.live.o !== 'line') {
        const hx = this.x0 + (this.live.dir > 0 ? this.p : this.nW - this.p) * this.cell, hy = ly + this.rh / 2, col = glowc(this.colors[this.live.o]);
        const act = clamp(this.speed / (this.nW * 0.8)), a = (0.3 + 0.7 * act) * this.alpha;
        ctx.globalCompositeOperation = 'lighter'; glow(ctx, col, hx, hy, 28, 0.5 * a); glow(ctx, '#FFF7EA', hx, hy, 5, 0.95 * a);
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
    const cw = L.cell, rh = L.rh, warp = T.warp, wHi = shade(warp, 0.12), wLo = shade(warp, -0.2);
    for (let c = 0; c < L.nW; c++) {
      const cell = row.cells[c]; if (!cell) continue;
      const cx = x + c * cw;
      if (cell.t === 1) {
        ctx.fillStyle = cell.col; ctx.fillRect(cx, y + rh * 0.06, cw + 0.4, rh * 0.88);
        ctx.fillStyle = shade(cell.col, 0.13); ctx.fillRect(cx, y + rh * 0.12, cw + 0.4, rh * 0.22);
        ctx.fillStyle = shade(cell.col, -0.2); ctx.fillRect(cx, y + rh * 0.74, cw + 0.4, rh * 0.2);
      } else if (cell.t === 0) {
        ctx.fillStyle = shade(cell.col, -0.3); ctx.fillRect(cx, y + rh * 0.1, cw + 0.4, rh * 0.8);
        ctx.fillStyle = warp; ctx.fillRect(cx + cw * 0.2, y - 0.3, cw * 0.6, rh + 0.6);
        ctx.fillStyle = wHi; ctx.fillRect(cx + cw * 0.22, y, cw * 0.16, rh);
        ctx.fillStyle = wLo; ctx.fillRect(cx + cw * 0.64, y, cw * 0.14, rh);
      } else if (cell.t === 2) {
        ctx.fillStyle = rgba(warp, 0.55); ctx.fillRect(cx + cw * 0.38, y, cw * 0.24, rh);
      } else {
        ctx.fillStyle = cell.col; ctx.fillRect(cx, y + rh * 0.32, cw + 0.4, rh * 0.36);
      }
    }
    // 식서(가장자리)에서 실이 꺾여 돌아가는 고리
    if (row.o !== 'line' && row.o !== 'coat' && row.done) {
      const endRight = row.dir > 0, ex = endRight ? x + L.nW * cw : x - 2, first = row.cells[endRight ? L.nW - 1 : 0];
      if (first && first.col) { ctx.fillStyle = shade(first.col, -0.05); ctx.fillRect(ex, y + rh * 0.3, 2, rh * 1.4); }
    }
  }

  /* ---------- 무늬 모양 ---------- */
  function prepMotif(m, L) {
    const r = m.rand, nW = L.nW;
    m.c0 = clamp(m.c0, 4, nW - 5);
    if (m.kind === 'star') { m.pts = []; const k = 3 + Math.floor(r() * 4); for (let i = 0; i < k; i++) m.pts.push([Math.floor(2 + r() * Math.max(1, m.rows - 4)), Math.floor(3 + r() * (nW - 6)), r() < 0.45 ? 2 : 1]); }
    if (m.kind === 'drip') { m.cols = []; const k = 4 + Math.floor(r() * 5); for (let i = 0; i < k; i++) m.cols.push([Math.floor(2 + r() * (nW - 4)), Math.floor(r() * 4), 4 + Math.floor(r() * Math.max(1, m.rows - 4))]); }
    if (m.kind === 'bloom') { m.ctr = [[Math.round(m.rows / 2), clamp(m.c0, 6, nW - 7)]]; if (nW > 40 && r() < 0.7) m.ctr.push([Math.round(m.rows / 2) + (r() < 0.5 ? -2 : 2), ((m.c0 + Math.round(nW / 2)) % (nW - 12)) + 6]); }
    if (m.kind === 'wave') m.ph = r() * 6.28;
    m.seed = Math.floor(r() * 1e6);
  }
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
      case 'band': return c % 8 === 3 && dr % 2 === 1 ? { t: 0 } : { t: 1, col };
      case 'dots': return c % 5 === m.seed % 5 && dr % 3 === 1 ? { t: 1, col } : null;
      case 'name': return { t: 1, col };
      default: return null;
    }
  }

  /* ================= 마주하기: 한 점의 직물로 다시 그리기 ================= */
  I.renderPiece = (L, coats = {}) => {
    const rows = []; for (const r of L.rows) if (r.done && r.cells.some(Boolean)) rows.push(r);
    const out = [];
    rows.forEach((r, k) => {
      out.push(r); const next = rows[k + 1];
      if (coats[r.ch] && r.o !== 'line' && (!next || next.ch !== r.ch || next.o === 'line'))
        for (let j = 0; j < 2; j++) out.push({ o: 'coat', ch: r.ch, dir: 1, done: true, cells: new Array(L.nW).fill(0).map((_, c) => ({ t: (c + j * 3) % 6 === 0 ? 0 : 1, col: j ? '#E9C77B' : '#F3D892' })) });
    });
    const sc = 2, pw = L.cw + MARGIN * 2, ph = Math.max(L.rh * 8, out.length * L.rh);
    const c = document.createElement('canvas'); c.width = Math.ceil(pw * sc); c.height = Math.ceil(ph * sc); const x = c.getContext('2d'); x.scale(sc, sc);
    out.forEach((r, k) => drawRowCells(x, r, L, MARGIN, k * L.rh));
    const ranges = [null, null, null, null], amber = []; let a = -1;
    out.forEach((r, k) => { if (r.o === 'line') return; const ch = r.ch; if (!ranges[ch]) ranges[ch] = [k, k]; else ranges[ch][1] = k; if (r.amber && a < 0) a = k; if (!r.amber && a >= 0) { amber.push([a, k - 1]); a = -1; } });
    if (a >= 0) amber.push([a, out.length - 1]);
    const n = Math.max(1, out.length);
    return { canvas: c, pw, ph, rows: out.length, ranges: ranges.map((r) => r && [r[0] / n, (r[1] + 1) / n]), amber: amber.map(([p, q]) => [p / n, (q + 1) / n]) };
  };

  /* ================= 관계조율사의 빛 (스프링 + 배회 + 잔광) ================= */
  class Light {
    constructor() { Object.assign(this, { x: -100, y: -100, vx: 0, vy: 0, tx: 0, ty: 0, ax: 0, ay: 0, mode: 'idle', alpha: 0, amber: 0, k: 70, zeta: 0.62, wander: 1, size: 1 }); this.trail = []; this.sparks = []; }
    place(x, y) { this.x = this.tx = this.ax = x; this.y = this.ty = this.ay = y; this.vx = this.vy = 0; this.trail.length = 0; this._sweep = this._done = null; this.mode = 'idle'; }
    rest(x, y) { this.ax = x; this.ay = y; this.mode = 'idle'; }
    goTo(x, y, o = {}) {
      this._sweep = null; this.mode = 'goto'; this.tx = x; this.ty = y; this.k = o.k || 55; this.zeta = o.zeta || 0.58;
      return new Promise((res) => {
        const t0 = S.t;
        this._done = () => { if ((Math.hypot(this.x - x, this.y - y) < 2.5 && Math.hypot(this.vx, this.vy) < 30) || S.t - t0 > ((o.max || 1.3) * SPEED)) { this._done = null; this.rest(x, y); this.k = 70; this.zeta = 0.62; res(); } };
      });
    }
    // 글줄을 따라 지나가며 글자를 깨움
    sweep(x0, x1, y, dur, onX) {
      this._done = null; this.mode = 'sweep'; this.k = 320; this.zeta = 0.72; const t0 = S.t, D = (dur * SPEED) / 1000;
      return new Promise((res) => {
        this._sweep = () => {
          const k = clamp((S.t - t0) / D), e = EASE.glide(k);
          this.tx = lerp(x0, x1, e); this.ty = y - Math.sin(Math.PI * k) * 4;
          if (onX) onX(this.x);
          if (k >= 1) { this._sweep = null; if (onX) onX(1e9); this.rest(x1, y); this.k = 70; this.zeta = 0.62; res(); }
        };
      });
    }
    update(dt) {
      if (this._sweep) this._sweep();
      let tx = this.tx, ty = this.ty;
      if (this.mode === 'idle') { tx = this.ax + (noise(S.t * 0.32, 3.1) - 0.5) * 30 * this.wander; ty = this.ay + (noise(S.t * 0.29, 7.7) - 0.5) * 16 * this.wander; }
      const sub = 3, h = dt / sub, w = Math.sqrt(this.k), c = 2 * this.zeta * w;
      for (let i = 0; i < sub; i++) { this.vx += (w * w * (tx - this.x) - c * this.vx) * h; this.vy += (w * w * (ty - this.y) - c * this.vy) * h; this.x += this.vx * h; this.y += this.vy * h; }
      if (this._done) this._done();
      this.trail.push([this.x, this.y]); if (this.trail.length > 26) this.trail.shift();
      const sp = Math.hypot(this.vx, this.vy);
      if (this.alpha > 0.3 && sp > 80 && Math.random() < sp / 500) this.sparks.push({ x: this.x, y: this.y, vx: (Math.random() - 0.5) * 34 - this.vx * 0.06, vy: (Math.random() - 0.5) * 34 - this.vy * 0.06 - 10, life: 0.6 + Math.random() * 0.6, age: 0 });
      for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.97; s.vy = s.vy * 0.97 - 6 * dt; if (s.age > s.life) this.sparks.splice(i, 1); }
    }
    draw(ctx) {
      if (this.alpha <= 0.01) return;
      const col = mix('#FFE3B4', '#FFAE52', this.amber), a = this.alpha, br = 1 + 0.12 * Math.sin(S.t * 2.2);
      ctx.globalCompositeOperation = 'lighter';
      const n = this.trail.length; for (let j = 0; j < n - 1; j++) { const k = j / n, [x, y] = this.trail[j]; glow(ctx, col, x, y, 3 + 9 * k, 0.16 * k * k * a); }
      for (const s of this.sparks) glow(ctx, col, s.x, s.y, 4, 0.6 * (1 - s.age / s.life) * a);
      glow(ctx, col, this.x, this.y, 40 * this.size * br, 0.36 * a);
      glow(ctx, '#FFF3DE', this.x, this.y, 12 * this.size, 0.85 * a);
      glow(ctx, '#FFFFFF', this.x, this.y, 3.2, a);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }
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
        const sx = rect.x + xx, sy = rect.y + yy, [tx, ty] = tgt(xx / w);
        parts.push({ kind: 'v', sx, sy, x: sx, y: sy, tx, ty, cx: sx + (Math.random() - 0.5) * 160, cy: Math.min(sy, ty) - 40 - Math.random() * 140, delay: (xx / w) * 0.45 + Math.random() * 0.08, dur: 0.9 + Math.random() * 0.7, age: 0, col: color, done: false,
          arrive() { arrived++; if (onArrive && (arrived === 1 || arrived % 40 === 0 || arrived === total)) onArrive(arrived / total); } });
      }
    },
    puff(x, y, col) { for (let i = 0; i < 3; i++) parts.push({ kind: 'p', x, y, vx: (Math.random() - 0.5) * 40, vy: 10 + Math.random() * 30, age: 0, life: 0.8 + Math.random() * 0.6, col }); },
  };
  function drawParts(ctx, dt) {
    if (!parts.length) return; ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt;
      if (p.kind === 'v') {
        if (p.age < p.delay) { ctx.globalAlpha = 0.9; ctx.fillStyle = T.paper; ctx.fillRect(p.sx, p.sy, 1.4, 1.4); continue; }
        const k = clamp((p.age - p.delay) / p.dur), e = EASE.inOut(k), q = 1 - e;
        p.x = q * q * p.sx + 2 * q * e * p.cx + e * e * p.tx + Math.sin(p.age * 6 + p.sy) * 6 * Math.sin(Math.PI * k);
        p.y = q * q * p.sy + 2 * q * e * p.cy + e * e * p.ty;
        ctx.globalAlpha = (1 - k ** 6) * 0.9; ctx.fillStyle = mix(T.paper, p.col, Math.min(1, k * 1.6)); const s = 1.4 - k * 0.5; ctx.fillRect(p.x, p.y, s, s);
        if (k >= 1) { if (!p.done) { p.done = true; p.arrive(); } parts.splice(i, 1); }
      } else {
        const k = p.age / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt;
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.8; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 1.6, 1.6);
        if (k >= 1) parts.splice(i, 1);
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  /* ================= 반딧불이 (엠버빛) ================= */
  class Fireflies {
    constructor() { this.list = []; this.region = null; this.gather = 0; this.sync = 0; this.warm = 0; this.alpha = 0; this.land = 0; }
    spawn(n, from) {
      const R = this.region && this.region(); if (!R) return;
      for (let i = 0; i < n; i++) {
        const sx = from ? from[0] + (Math.random() - 0.5) * 30 : R.x + Math.random() * R.w, sy = from ? from[1] + (Math.random() - 0.5) * 10 : R.y + R.h + 40 + Math.random() * 80;
        this.list.push({ x: sx, y: sy, hd: -Math.PI / 2 + (Math.random() - 0.5) * 2, sp: 16 + Math.random() * 22, ph: Math.random() * 3, per: 1.7 + Math.random() * 1.7, seed: Math.random() * 100, tr: [], lx: Math.random(), ly: Math.random() });
      }
    }
    clear() { this.list.length = 0; }
    update(dt) {
      const R = this.region && this.region(); if (!R || !this.list.length) return;
      for (const b of this.list) {
        let tx, ty;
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
        b.x += Math.cos(b.hd) * sp * dt; b.y += Math.sin(b.hd) * sp * dt + Math.sin(S.t * 2 + b.seed) * 4 * dt * (1 - this.land);
        b.tr.push([b.x, b.y]); if (b.tr.length > 7) b.tr.shift();
      }
    }
    level(b) { // 빠르게 켜지고 천천히 꺼지는 발광 리듬 · 모이면 함께 깜빡임
      const per = lerp(b.per, 2.1, this.sync), ph = ((((S.t + lerp(b.ph, 0, this.sync)) % per) + per) % per) / per;
      const f = ph < 0.07 ? ph / 0.07 : Math.exp(-(ph - 0.07) * 8);
      return lerp(0.08 + 0.92 * f, 0.72 + 0.12 * Math.sin(S.t * 1.7 + b.seed), this.warm);
    }
    draw(ctx) {
      if (this.alpha <= 0.01 || !this.list.length) return;
      ctx.globalCompositeOperation = 'lighter';
      const halo = mix('#FFB24F', '#F2CF7A', this.warm), core = mix('#FFF2B8', '#FFF6DE', this.warm);
      for (const b of this.list) {
        const L = this.level(b) * this.alpha;
        glow(ctx, halo, b.x, b.y, 80, 0.07 * L);
        for (let j = 0; j < b.tr.length - 1; j++) glow(ctx, halo, b.tr[j][0], b.tr[j][1], 4, 0.12 * (j / b.tr.length) * L);
        glow(ctx, halo, b.x, b.y, 10 + 22 * L, 0.6 * L);
        glow(ctx, core, b.x, b.y, 4.4, 0.95 * Math.max(L, 0.25 * this.alpha));
        glow(ctx, '#FFFFFF', b.x, b.y, 1.8, 0.9 * L);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }
  I.fireflies = new Fireflies();

  /* ================= 둘레를 도는 혜성 빛 (마주하기 등장) ================= */
  S.orbit = { u: -1, rect: null };
  function perim(R, u) { const p = 2 * (R.w + R.h); let d = ((((u % 1) + 1) % 1)) * p; if (d < R.w) return [R.x + d, R.y]; d -= R.w; if (d < R.h) return [R.x + R.w, R.y + d]; d -= R.h; if (d < R.w) return [R.x + R.w - d, R.y + R.h]; d -= R.w; return [R.x, R.y + R.h - d]; }
  function drawOrbit(ctx) {
    const O = S.orbit; if (O.u < 0 || !O.rect) return; const R = O.rect(); if (!R) return;
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 44; j++) { const u = O.u - j * 0.004; if (u < 0) break; const [x, y] = perim(R, u); glow(ctx, '#FFE6BE', x, y, 10 - j * 0.18, 0.5 * (1 - j / 44)); }
    const [hx, hy] = perim(R, O.u); glow(ctx, '#FFE6BE', hx, hy, 46, 0.4); glow(ctx, '#FFFFFF', hx, hy, 5, 1);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  /* ================= 주석 (단어 → 무늬, Igloo식 HUD) ================= */
  const pad = (n) => String(n).padStart(4, '0');
  function drawNotes(ctx) {
    const L = S.loom; if (!L || !L.notes.length || L.alpha < 0.05) return;
    ctx.save(); ctx.textBaseline = 'middle';
    const right = L.x0 + L.cw, lx = S.mobile ? 14 : right + 34;
    L.notes.forEach((n, k) => {
      const age = S.t - n.t0, a = clamp(age / 0.35) * clamp((6.5 - age) / 0.8) * L.alpha; if (a <= 0) return;
      if (S.mobile && k < L.notes.length - 3) return;
      const km = S.mobile ? k - Math.max(0, L.notes.length - 3) : k;
      const [cx, cy] = L.cellXY(n.r, n.c), ly = S.mobile ? 78 + km * 38 : clamp(cy - 30 - k * 40, 50, L.fellY - 10);
      ctx.globalAlpha = a; ctx.strokeStyle = rgba(T.paper, 0.4); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(cx, cy); if (!S.mobile) { ctx.lineTo(right + 14, ly); ctx.lineTo(lx - 6, ly); } else ctx.lineTo(lx + 60, ly + 16); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, n.col, cx, cy, 16, 0.9 * a); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
      ctx.fillStyle = n.col; ctx.beginPath(); ctx.arc(cx, cy, 2, 0, 7); ctx.fill();
      const t1 = `‘${n.word}’ → ${n.name}`, t2 = `R ${pad(n.r)} · C ${pad(n.c)}`;
      ctx.font = '500 11px "IBM Plex Mono", Pretendard, monospace';
      if (S.mobile) { const w = ctx.measureText(t1).width + 18; ctx.fillStyle = 'rgba(11,10,9,.78)'; ctx.fillRect(lx - 4, ly - 10, Math.max(w, 120), 32); }
      ctx.fillStyle = T.paper; ctx.fillText(t1, lx + 4, ly);
      ctx.fillStyle = rgba(T.paper, 0.5); ctx.font = '400 9.5px "IBM Plex Mono", ui-monospace, monospace'; ctx.fillText(t2, lx + 4, ly + 14);
    });
    ctx.restore();
  }

  /* ================= 루프 ================= */
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000; last = now; dt = Math.min(Math.max(dt, 0), 1 / 30); S.dt = dt; S.t += dt;
    runTweens();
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
    I.fireflies.update(dt); I.fireflies.draw(f);
    drawOrbit(f);
    I.light.update(dt); I.light.draw(f);
    if (S.onFrame) S.onFrame(dt);
    requestAnimationFrame(frame);
  }
  resize();
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
})();
