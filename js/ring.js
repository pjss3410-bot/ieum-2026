/* IEUM 이음 — 13 다른 직조물 둘러보기 (와이어프레임 v.3)
   내 천을 앞자리에 두고 여섯 점이 둥근 고리에 60°씩 바깥을 보고 섬. 모든 천은 마주하기의 천과 같은 비율(폭 1 : 길이 2.3).
   끌거나 옆의 천을 누르거나 ← → 로 돌리고, 앞자리 천을 누르면 천은 왼쪽에 걸리고 오른쪽 유리 패널에 이야기 전체가 열림 */
(function () {
  const I = window.IEUM, S = I.scene, U = I.util;
  const ASP = 2.3, TILT = 6, N = 6, STEP = 360 / N, SHORT = ['처음', '순간', '아쉬움', '지금'];
  // 시나리오의 답이 천에서 차지하는 띠: 천을 짤 때와 같은 셈 (모두 222단 · 답 사이 1단 · 장 사이 3단 · 띠 높이는 답 길이의 제곱근에 비례)
  function bandsOf(chs) {
    const ans = []; chs.forEach((c, ch) => c.qa.forEach((x) => ans.push({ ch, len: [...x.a].length })));
    const R = Math.round((ASP * 62 * 7) / 4.5); let nSep = 0; ans.forEach((s, i) => { if (i) nSep += s.ch !== ans[i - 1].ch ? 3 : 1; });
    const tot = ans.reduce((a, s) => a + Math.sqrt(s.len), 0), avail = R - nSep, H = ans.map((s) => Math.max(10, Math.round((avail * Math.sqrt(s.len)) / tot)));
    H[H.length - 1] += avail - H.reduce((a, b) => a + b, 0);
    const out = []; let n = 0; ans.forEach((s, i) => { if (i) n += s.ch !== ans[i - 1].ch ? 3 : 1; out.push([n / R, (n + H[i]) / R]); n += H[i]; });
    return out;
  }
  const D = I.RING_DATA || {}, META = I.RING_META || {}, CLOTHS = {}; // (v7) RING_META: 대표 천을 짤 때 함께 적어 둔 실제 자리(답의 띠 · 장 구역 · 무늬 하나하나의 상자)
  for (const k in D) { const d = D[k]; CLOTHS[k] = { key: k, rel: d.rel, who: d.who, title: d.title, quote: d.quote, story: d.story, left: d.left, weave: d.weave, date: d.date, cols: [d.me[2], d.them[2]], names: `${d.me[0]} · ${d.me[1]} × ${d.them[0]} · ${d.them[1]}`, chapters: d.chapters, bands: (META[k] && META[k].bands) || bandsOf(d.chapters), px: META[k] ? META[k].px : null, ranges: META[k] ? META[k].ranges : null }; }

  // 천의 너울에 쓰는 결: 옆으로 흔들지 않고(R은 가운데 값), 위에서 아래로 흘러내리는 물결(G)로 천 면이 앞뒤로 너울지는 느낌.
  // 세기(ENV)는 위쪽은 0으로 매달려 있고 아래로 갈수록 커짐. LENS는 손끝이 지나는 자리가 살짝 들어가 보이게 하는 오목한 결
  let WAVE = '', ENV = '', LENS = '';
  function waveImages() {
    if (WAVE) return; const c = document.createElement('canvas'), x = c.getContext('2d'), w = 64, h = 512; c.width = w; c.height = h;
    const img = x.createImageData(w, h), T = Math.PI * 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / w, v = j / h, o = (j * w + i) * 4, g = Math.sin(T * 4 * v + 0.55 * Math.sin(T * u)) * 0.8 + Math.sin(T * 8 * v + 1.1 + 0.4 * Math.cos(T * u)) * 0.2;
      img.data[o] = 128; img.data[o + 1] = Math.round(128 + 127 * g); img.data[o + 2] = 128; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); WAVE = c.toDataURL();
    for (let j = 0; j < h; j++) { const yy = -0.2 + (1.45 * j) / h, e = Math.pow(U.smooth(U.clamp((yy - 0.3) / 0.7)), 1.3); for (let i = 0; i < w; i++) { const o = (j * w + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.round(255 * e); img.data[o + 3] = 255; } }
    x.putImageData(img, 0, 0); ENV = c.toDataURL();
    const L = document.createElement('canvas'), lx = L.getContext('2d'), n = 96; L.width = L.height = n; const li = lx.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (i + 0.5) / n * 2 - 1, dy = (j + 0.5) / n * 2 - 1, r = Math.hypot(dx, dy), f = r < 1 ? Math.sin(Math.PI * r) * (1 - r) * 1.6 : 0, o = (j * n + i) * 4, k = r > 0 ? f / r : 0; li.data[o] = Math.round(128 + 127 * U.clamp(dx * k, -1, 1)); li.data[o + 1] = Math.round(128 + 127 * U.clamp(dy * k, -1, 1)); li.data[o + 2] = 128; li.data[o + 3] = 255; }
    lx.putImageData(li, 0, 0); LENS = L.toDataURL();
  }
  I.ring = (A) => {
    const el = document.getElementById('ring'), esc = A.esc, R = { on: false, rot: 0, goal: 0, prev: 0, om: 0, fw: 0, fh: 0, r: 0, cx: 0, cy: 0 };
    let waves = [], items = [], mine = null, tw = null, raf = 0, last = 0, drag = null, ready = false, flies = [], lit = 0, cur = -1, mem = {}, sway = [], seen = { turns: 0, t: 0 };
    // 이야기를 펼친 천 가까이 보기: s 확대(1 원래) · y 위아래로 끌어 본 만큼 (천의 제 크기 단위) · 목표값(zs, zy)을 향해 부드럽게 따라감
    const Z = { s: 1, x: 0, y: 0, zs: 1, zx: 0, zy: 0, p: 1, pt: 1, base: '', k: 1, box: null }; const hist = [];
    const q = (s) => el.querySelector(s), front = () => ((Math.round(R.rot / STEP) % N) + N) % N, pad = (n) => String(n).padStart(2, '0');

    function sizes() {
      const m = S.mobile; R.fh = m ? Math.min(S.VH * 0.5, S.W * 0.4 * ASP) : Math.min(S.VH * 0.58, S.W * 0.3); R.fw = R.fh / ASP; R.r = R.fw * (m ? 1.9 : 2.55); R.cx = S.W / 2; R.cy = S.VH * (m ? 0.4 : 0.44);
      const st = el.style; st.setProperty('--fw', R.fw + 'px'); st.setProperty('--fh', R.fh + 'px'); st.setProperty('--r', R.r + 'px'); st.setProperty('--cy', R.cy + 'px'); st.setProperty('--persp', R.fw * 9 + 'px');
      const th = (TILT * Math.PI) / 180, bottom = R.cy + (R.fh / 2) * Math.cos(th) + R.r * Math.sin(th); st.setProperty('--cap', bottom + (m ? 30 : 46) + 'px');
      if (mine) { const a = mine.asp > ASP ? R.fh / mine.asp : R.fw; mine.w = a; mine.h = a * mine.asp; const k = a / mine.cw; for (const c of el.querySelectorAll('.own')) Object.assign(c.style, { width: mine.sw * k + 'px', height: mine.sh * k + 'px', left: (R.fw - mine.sw * k) / 2 + 'px', top: -mine.pad * k + 'px' }); }
      if (cur >= 0) mark(cur, true); amber();
    }
    function build() {
      waveImages(); const own = A.mine(), keys = Object.keys(CLOTHS), drop = keys.includes(own.bundle) ? own.bundle : keys[Math.floor(Math.random() * keys.length)];
      items = [own].concat(['sibling', 'couple', 'spouse', 'friend', 'colleague', 'parent'].filter((k) => k !== drop && CLOTHS[k]).map((k) => CLOTHS[k])).slice(0, N);
      mine = own.cloth; const pic = (it) => (it.key ? `<img class="pic" src="img/ring/${it.key}.webp?r=40" alt="" draggable="false"><span class="tas" style="--a:${it.cols[0]};--b:${it.cols[1]}"></span>` : '') + '<i class="sh"></i>';
      el.innerHTML = `<div class="space"><div class="still"><div class="floor"></div>${'<i class="fly"></i>'.repeat(9)}</div><div class="wheel">${items.map((it, i) => `<div class="wv" data-i="${i}" style="transform:rotateY(${-i * STEP}deg) translateZ(var(--r))"><div class="mv"><div class="sw"><div class="f fr">${pic(it)}<i class="amb">${amberFlies()}</i><i class="rp"></i><i class="dn"></i><i class="lum"></i><i class="hl"></i><i class="rh"><b></b></i></div><div class="f bk">${pic(it)}</div></div></div></div>`).join('')}</div></div>
        <button type="button" class="home">← 직조 결과 보러가기</button><p class="num"></p><button type="button" class="self">↺ 나의 천으로</button><p class="cap" aria-live="polite"></p><aside class="tale glass" role="dialog" aria-label="천의 이야기" hidden></aside>
        <p class="ztip">${S.mobile ? '<span>끌어서 옮기기</span><i>|</i><span>누르면 그 답으로</span>' : '<span>휠 · 가까이</span><i>|</i><span>끌어서 옮기기</span><i>|</i><span>누르면 그 답으로</span>'}</p><p class="zlab"></p><div class="mini" aria-hidden="true"><i class="vw"></i></div>
        <div class="down" aria-hidden="true"><svg viewBox="0 0 32 17"><path d="M1 2L16 9L31 2"/><path d="M1 8L16 15L31 8"/></svg></div>
        <svg class="waves" width="0" height="0" aria-hidden="true"><defs>${items.map((_, i) => `<filter id="rw${i}" x="-0.2" y="-0.2" width="1.4" height="1.45" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB"><feFlood flood-color="#808080" result="g"/><feImage class="ln" href="${LENS}" x="0.4" y="0.4" width="0.2" height="0.1" preserveAspectRatio="none" result="l0"/><feComposite in="l0" in2="g" operator="over" result="l"/><feDisplacementMap class="dm" in="SourceGraphic" in2="l" scale="0" xChannelSelector="R" yChannelSelector="G" result="s"/><feImage class="wi" href="${WAVE}" x="-0.2" y="-1" width="1.4" height="2" preserveAspectRatio="none" result="w"/><feImage href="${ENV}" x="-0.2" y="-0.2" width="1.4" height="1.45" preserveAspectRatio="none" result="e"/><feComposite in="w" in2="e" operator="arithmetic" k1="1" k2="0" k3="-0.5" k4="0.5" result="d"/><feDisplacementMap class="wm" in="s" in2="d" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('')}</defs></svg>`;
      waves = items.map((_, i) => ({ img: q(`#rw${i} .wi`), map: q(`#rw${i} .wm`), ln: q(`#rw${i} .ln`), dm: q(`#rw${i} .dm`), wv: q(`.wv[data-i="${i}"]`), e: 0, ph: Math.random() * 0.5, on: false, sc: -1, dd: 0, dt: 0, dx: 0.5, dy: 0.5, ds: -1 }));
      // 천마다 조금씩 다른 무게: 흔들리는 주기와 바람을 타는 때가 달라 함께 움직여도 한 몸처럼 딱딱하지 않음
      sway = items.map(() => ({ a: 0, v: 0, ta: 0, T: 0.95 + Math.random() * 0.35, ph: Math.random() * 6.28, lag: Math.random() * 0.14, b: 0, bv: 0, bT: 2.1 + Math.random() * 0.7, bp: Math.random() * 6.28, bs: 0.8 + Math.random() * 0.45 })); /* 천마다 무게 · 바람을 타는 때 · 늦게 따라오는 정도가 달라, 한꺼번에 똑같이 움직이지 않음 */ hist.length = 0;
      seen = { turns: 0, t: 0 }; Object.assign(Z, { s: 1, x: 0, y: 0, zs: 1, zx: 0, zy: 0, p: 1, pt: 1, box: null });
      el.querySelectorAll('.wv[data-i="0"] .f').forEach((f) => { const c = document.createElement('canvas'); c.className = 'own'; c.width = mine.canvas.width; c.height = mine.canvas.height; c.getContext('2d').drawImage(mine.canvas, 0, 0); f.prepend(c); });
      flies = [...el.querySelectorAll('.fly')].map((f, i) => ({ f, a: i * 40 + Math.random() * 20, v: 5 + Math.random() * 4, r: 1.05 + Math.random() * 0.4, y: 0.36 + Math.random() * 0.22, s: Math.random() * 6 }));
      q('.home').addEventListener('click', leave); q('.self').addEventListener('click', () => to(0)); mem = {}; sizes();
    }
    function paint() {
      q('.wheel').style.transform = `translateZ(${-R.r}px) rotateX(${-TILT}deg) rotateY(${R.rot}deg)`; const f = front(), open = el.classList.contains('open');
      el.querySelectorAll('.wv').forEach((w, i) => {
        const c = Math.cos(((R.rot - i * STEP) * Math.PI) / 180), b = 0.42 + 0.58 * ((c + 1) / 2) ** 0.9;
        const p = sway[i] || { a: 0, v: 0 };
        w.style.setProperty('--br', b.toFixed(3)); w.style.setProperty('--op', open && i !== f ? 0.16 : 1); w.style.setProperty('--sw', p.a.toFixed(2) + 'deg'); w.style.setProperty('--bx', (p.b || 0).toFixed(2) + 'deg'); w.style.setProperty('--ts', U.clamp((p.ta - p.a) * 3.2, -14, 14).toFixed(2) + 'deg'); w.style.setProperty('--sh', (50 - p.a * 9).toFixed(1) + '%'); w.style.setProperty('--sho', Math.min(1, Math.abs(p.a) / 3).toFixed(2));
      });
      if (open) { const m = q(`.wv[data-i="${f}"] .mv`); if (m && Z.base) m.style.transform = `${Z.base} translate(${Z.x.toFixed(2)}px, ${Z.y.toFixed(2)}px) scale(${(Z.s * Z.p).toFixed(4)})`; }
    }
    // 걸린 천의 움직임(13 ②-c): 천은 판처럼 통째로 기울지 않고 위쪽 끝에 매달린 채, 아래쪽이 늦게 따라와 끄는 반대쪽으로 처짐(skewX · 속도에 비례, 최대 6°).
    // 놓으면 진자처럼 두세 번 잦아들며 1.2초 안에 멈춤(무겁게, 튕기지 않게). 옆자리 천일수록 0.05초씩 늦게 · 술은 천보다 한 박자 늦게 · 가만히 있을 땐 1° 안쪽으로 숨 쉬듯
    function physics(now, dt) {
      if (dt <= 0) return; const om = (R.rot - R.prev) / dt; R.prev = R.rot; R.om += (om - R.om) * Math.min(1, dt * 12);
      hist.push([now, U.clamp(-R.om * 0.013, -3.5, 3.5), R.om]); while (hist.length > 2 && hist[1][0] < now - 0.9) hist.shift();
      const at = (t, j = 1) => { for (let k = hist.length - 1; k >= 0; k--) if (hist[k][0] <= t) return hist[k][j]; return hist[0][j]; };
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      sway.forEach((p, i) => {
        const away = el.classList.contains('leaving'), ang = ((((R.rot - i * STEP + 180) % 360) + 360) % 360) - 180, d = Math.abs(ang) / STEP, K = ((2 * Math.PI) / p.T) ** 2, D = 2 * (away ? 0.9 : 0.3) * Math.sqrt(K), dl = 0.1 * d + p.lag;
        const still = I.RM || el.classList.contains('leaving') || (el.classList.contains('open') && i === front()); // 이야기를 펼친 천 · 결과 화면으로 돌아가는 천은 가만히
        const goal = at(now - dl) + (still ? 0 : 0.4 * Math.sin(now * 0.61 + p.ph) + 0.25 * Math.sin(now * 0.37 + p.ph * 1.3));
        for (let s = 0; s < n; s++) { p.v += (-K * (p.a - goal) - D * p.v) * h; p.a += p.v * h; }
        p.ta += (p.a - p.ta) * Math.min(1, dt * 6.5);
        // 얇은 이불이 바람을 맞듯: 위쪽 끝을 축으로 밑단이 앞뒤로 너울짐. 돌리면 바람을 받아 밑단이 뒤로 크게 들렸다가, 놓으면 두세 번 오가며 잦아듦. 가만히 있을 때도 약한 바람에 조금씩
        const KB = ((2 * Math.PI) / p.bT) ** 2, DB = 2 * (away ? 0.95 : 0.24) * Math.sqrt(KB), gust = still ? 0 : p.bs * (1.0 * Math.sin(now * 0.41 + p.bp) + 0.55 * Math.sin(now * 0.23 + p.bp * 2.1) + 0.3 * Math.sin(now * 0.83 + p.bp * 0.7));
        const bg = gust - (still ? 0 : U.clamp(Math.abs(at(now - dl * 1.6, 2)) * 0.05, 0, 6.5) * p.bs); // 돌리면 바람을 받아 밑단이 살짝 들림: 천마다 조금씩 늦게, 다른 크기로
        for (let s = 0; s < n; s++) { p.bv += (-KB * (p.b - bg) - DB * p.bv) * h; p.b += p.bv * h; }
        if (away) { const z = Math.exp(-dt * 5); p.a *= z; p.v *= z; p.b *= z; p.bv *= z; } // 결과 화면으로 돌아가는 동안: 흔들림을 부드럽게 잦아들게 해 반듯한 모양으로 결과 화면의 천과 맞물림
      });
      flutter(dt);
    }
    // 천 면의 너울: 밑단으로 갈수록 크게, 위에서 아래로 흘러내리는 물결(옆으로는 흔들지 않음) + 물결을 따라 흐르는 옅은 그늘.
    // 손끝이 천 위를 지나면 그 자리가 살짝 들어감(마주하기의 천과 같은 손길). 가만히 있을 땐 초당 20번만 고쳐 그려 부담을 줄임
    let flT = 0;
    function flutter(dt) {
      flT += dt; const calm = waves.every((w) => w.e < 0.04 && w.dd < 0.02 && w.dt < 0.02); if (calm && flT < 0.05) return; const step = flT; flT = 0; const f = front(), open = el.classList.contains('open'), away = el.classList.contains('leaving');
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i], p = sway[i]; if (!w || !w.map || !p) continue; const still = I.RM || away || (open && i === f);
        const want = still ? 0 : U.clamp(Math.max(0, Math.abs(p.v) - 1.5) / 20 + Math.abs(R.om) / 240 + Math.abs(p.bv) / 40);
        w.e += (want - w.e) * Math.min(1, step * (want > w.e ? 4 : 0.9)); w.ph = (w.ph + step * (0.12 + 0.6 * w.e)) % 0.5;
        const breeze = still ? 0 : 0.0045 * (0.6 + 0.4 * Math.sin(performance.now() / 1000 * 0.41 + i * 1.9)); // 약한 바람
        const sc = +(breeze + 0.02 * w.e).toFixed(4); w.dd += ((i === f ? w.dt : 0) - w.dd) * Math.min(1, step * (w.dt > w.dd ? 9 : 4));
        const ds = +(0.022 * w.dd).toFixed(4), on = sc > 0.0012 || ds > 0.001;
        if (on !== w.on) { w.on = on; if (on) w.wv.style.setProperty('--flt', `url(#rw${i})`); else w.wv.style.removeProperty('--flt'); }
        const fr = w.wv.querySelector('.fr'); fr.style.setProperty('--rpy', ((w.ph / 0.5) * R.fh * 0.5).toFixed(1) + 'px'); fr.style.setProperty('--rpo', Math.min(1, sc * 90).toFixed(3));
        if (!on) continue; if (sc !== w.sc) { w.map.setAttribute('scale', sc); w.sc = sc; } w.img.setAttribute('y', (w.ph - 1).toFixed(4));
        if (ds !== w.ds) { w.dm.setAttribute('scale', ds); w.ds = ds; }
        if (ds > 0) { const rw = 0.17, rh = (rw * R.fw) / R.fh; w.ln.setAttribute('x', (w.dx - rw).toFixed(4)); w.ln.setAttribute('y', (w.dy - rh).toFixed(4)); w.ln.setAttribute('width', 2 * rw); w.ln.setAttribute('height', (2 * rh).toFixed(4)); }
        fr.style.setProperty('--do', Math.min(1, w.dd).toFixed(3));
      }
    }    /* ---- 마주하기의 빛을 그대로 이어 받음: 손끝을 따라오는 빛 · 아쉬움 구간의 반딧불이 · 빛이 스치면 천이 밝아지고 살짝 흔들림 ---- */
    const LT = I.light, FF = I.fireflies; let keep = null;
    function boxOf(i) { // 앞자리 천이 지금 화면에 보이는 자리(장면 좌표)
      const fr = q(`.wv[data-i="${i}"] .fr`), it = items[i]; if (!fr || !it) return null; const r = fr.getBoundingClientRect(), k = S.K || 1; if (!r.width) return null;
      const sc = r.width / k / R.fw, w = (it.key ? R.fw : mine.w) * sc, h = (it.key ? R.fh : mine.h) * sc; return { x: r.left / k + (r.width / k - w) / 2, y: r.top / k, w, h, fx: r.left / k, fy: r.top / k, fw: r.width / k, fh: r.height / k };
    }
    function amberOf(it) { const chs = it && it.chapters; if (!chs || chs.length < 3 || !it.bands) return null; const s0 = chs[0].qa.length + chs[1].qa.length, b0 = it.bands[s0], b1 = it.bands[s0 + chs[2].qa.length - 1]; return b0 && b1 ? [b0[0], b1[1]] : null; }
    function link(dt) {
      const i = front(), b = boxOf(i);
      if (keep) FF.alpha = Math.max(0, FF.alpha - dt * 3.5); // 결과 화면의 반딧불이는 그 천에 붙은 채 잠시 쉬고, 고리에서는 천마다 제 03 구간의 반딧불이(.amb)가 함께 움직임
      const over = !!(S.mouse.on && q('.tale:not([hidden])') && (() => { const r = q('.tale').getBoundingClientRect(), k = S.K || 1; return S.mouse.x * k > r.left && S.mouse.y * k > r.top && S.mouse.y * k < r.bottom; })());
      LT.vis += ((over ? 0.25 : 1) - LT.vis) * Math.min(1, dt * 5); // 이야기 글 위에서는 빛이 옅어져 글을 가리지 않음
      const lum = b && q(`.wv[data-i="${i}"] .lum`); if (!lum) return;
      const lx = (LT.x - b.x) / b.w, ly = (LT.y - b.y) / b.h, near = U.clamp(1 - Math.max(0, Math.abs(lx - 0.5) - 0.5) * 5) * U.clamp(1 - Math.max(0, Math.abs(ly - 0.5) - 0.5) * 8), a = near * LT.alpha * LT.vis;
      const fx = (LT.x - b.fx) / b.fw, fy = (LT.y - b.fy) / b.fh, fr = lum.parentNode; for (const s of [lum, fr.querySelector('.dn')]) { s.style.setProperty('--lx', (fx * 100).toFixed(1) + '%'); s.style.setProperty('--ly', (fy * 100).toFixed(1) + '%'); } lum.style.setProperty('--lo', a.toFixed(3)); // 빛이 지나는 자리가 천 위에서 은은히 밝아짐
      const w = waves[i], on = S.mouse.on && fx > -0.05 && fx < 1.05 && fy > -0.03 && fy < 1.03; if (w) { const sp = Math.min(1, Math.hypot(LT.vx, LT.vy) / Math.max(60, b.w * 2.5)); w.dt = on ? U.clamp(LT.alpha * LT.vis) * (0.55 + 0.45 * sp) : 0; w.dx = fx; w.dy = fy; } fr.style.setProperty('--dr', (R.fw * 0.17).toFixed(1) + 'px'); // 손끝이 지나는 자리가 살짝 들어감
      if (a > 0.05 && sway[i]) sway[i].v += U.clamp(LT.vx / b.w, -4, 4) * 16 * a * dt; // 빛이 스치면 천이 그 방향으로 살짝 흔들림
    }
    function linkOn(on) {
      if (on) { keep = { home: FF.home }; return; }
      if (!keep) return; if (!keep.home) FF.clear(); keep = null; LT.vis = 1; // 돌아가면 결과 화면이 반딧불이를 다시 켬(A.back)
    }
    function label() {
      const f = front(), it = items[f]; q('.num').textContent = `${f + 1} / ${N}`; q('.self').classList.toggle('on', f !== 0);
      q('.cap').innerHTML = `<span class="${f ? '' : 'me'}">${f ? `${esc(it.rel)} · ${esc(it.who)}` : '나의 천'}</span><b>〈${esc(it.title)}〉</b>`;
    }
    function loop(t) {
      if (!R.on) return; raf = requestAnimationFrame(loop); const now = t / 1000, dt = Math.min(0.05, now - (last || now)); last = now; const f0 = front();
      if (tw) { const k = Math.min(1, (now - tw.t) / tw.d); R.rot = tw.f(k); if (k >= 1) { const d = tw.done; tw = null; if (d) d(); } }
      physics(now, dt); link(dt);
      if (el.classList.contains('open')) { const k = Math.min(1, dt * 9); Z.s += (Z.zs - Z.s) * k; Z.x += (Z.zx - Z.x) * k; Z.y += (Z.zy - Z.y) * k; Z.p += (Z.pt - Z.p) * Math.min(1, dt * (Z.pt < 1 ? 20 : 4.5)); mini(); } // 눌린 천은 빠르게 들어갔다 천천히 펴짐
      if (ready && !seen.on) { seen.t += dt; if (seen.turns >= 2 || seen.t > 8) { seen.on = true; q('.down').classList.add('on'); } } // 어느 정도 둘러본 뒤에 아래로 내려가는 화살표
      for (const p of flies) { const a = ((p.a + now * p.v) * Math.PI) / 180, r = R.r * p.r; p.f.style.transform = `translate3d(${Math.sin(a) * r}px, ${R.fh * p.y + Math.sin(now * 0.8 + p.s) * 9}px, ${Math.cos(a) * r}px)`; p.f.style.opacity = (0.35 + 0.55 * Math.sin(now * 1.3 + p.s) ** 2) * lit; }
      lit += ((el.classList.contains('lit') ? 1 : 0) - lit) * Math.min(1, dt * 1.6); // 반딧불이는 천천히 나타나고 사라짐
      paint(); if (front() !== f0) label();
    }
    const clock = () => performance.now() / 1000;
    // 고리는 부드럽게 출발해 부드럽게 멈춤(손으로 민 뒤에는 그 빠르기를 이어받아 감속만). 흔들림은 physics가 맡음
    function spin(target, d = 0.95, fling) { const a = R.rot, b = target; if (ready && I.sound && Math.abs(b - a) > 1) I.sound.fx('turn'); /* 돌릴 때 한 번, 부드러운 바람 소리 (결과로 돌아가며 저절로 돌 때는 없음) */ seen.turns += Math.abs(Math.round(a / STEP) - Math.round(b / STEP)); tw = { t: clock(), d: I.RM ? 0.2 : d, f: (k) => a + (b - a) * (fling ? 1 - (1 - k) ** 3 : k * k * k * (k * (6 * k - 15) + 10)), done: () => { R.rot = b; label(); } }; }
    const turn = (n) => { shut(); spin((Math.round(R.rot / STEP) - n) * STEP); }; // n>0: 오른쪽 천이 앞으로
    function to(i) { let d = i * STEP - R.rot; d = ((((d + 180) % 360) + 360) % 360) - 180; shut(); spin(Math.round((R.rot + d) / STEP) * STEP, Math.abs(d) > 100 ? 1.25 : 0.95); }

    /* ---- 이야기: 위쪽(관계 · 제목 · 두 실 · 대표 한 줄)은 그대로, 아래 이야기만 스크롤. 읽는 답의 띠가 왼쪽 천에서 금빛 테로 ---- */
    const said = (x) => { // 반응을 낳은 말에 밑줄빛
      if (x.marked) return esc(x.marked).replace(/\[([pn]):([^\]]+)\]/g, (_, s, w) => `<mark class="${s}">${w}</mark>`);
      let h = esc(x.a); for (const [w, s] of x.words || []) { const e = esc(w); if (e && h.includes(e)) h = h.replace(e, `<mark class="${s}">${e}</mark>`); } return h;
    };
    const fxOf = (x, gold) => (x.fx && x.fx.length ? x.fx.map((c) => `<span class="${c[0] === 'N' ? 'n' : 'p'}">→ ${esc((I.REACT[c] || {}).name || c)}${c === 'P4' && gold ? ' · 금실 테두리' : ''}</span>`).join('') : '<span class="o">반응 없음 · 무늬만 짜임</span>');
    function tale() {
      const i = front(), it = items[i], p = q('.tale'); if (!ready || tw) return; if (I.sound && !el.classList.contains('open')) I.sound.fx('zoomIn');
      const chs = it.chapters || [], all = chs.flatMap((c) => c.qa), lastP4 = all.map((x, n) => ((x.fx || []).includes('P4') ? n : -1)).reduce((a, b) => Math.max(a, b), -1), gold = it.key ? lastP4 : it.gold;
      let n = 0; const body = [].concat(it.story || []).map((s) => `<p class="story">${esc(s)}</p>`).join('') + chs.map((c, j) => `<section data-c="${j}" class="${j === 2 ? 'amber' : ''}"><h3>${esc(c.name)}</h3>${c.qa.map((x) => { const k = n++; return `<div class="qa" data-n="${k}">${x.q ? `<p class="q">${esc(x.q)}</p>` : ''}<p class="a">${said(x)}</p><p class="fx">${fxOf(x, k === gold)}</p></div>`; }).join('')}</section>`).join('');
      p.innerHTML = `<button type="button" class="x" aria-label="닫기">×</button>
        <header><p class="k ${i ? '' : 'me'}">${i ? `${esc(it.rel)} · ${esc(it.who)}` : '나의 천'}</p><h2>〈${esc(it.title)}〉</h2><p class="m two"><i style="background:${it.cols[0]}"></i><i style="background:${it.cols[1]}"></i>${esc(it.names)} · 답 ${all.length || it.count || 0}개</p>${it.quote ? `<blockquote>“${esc(it.quote)}”</blockquote>` : ''}</header>
        <div class="rd">${chs.length ? `<nav class="chs" aria-label="장">${chs.map((c, j) => `<button type="button" data-c="${j}" class="${j === 2 ? 'amber' : ''}"><b>${pad(j + 1)}</b>${SHORT[j] || esc(c.name)}</button>`).join('')}</nav>` : ''}
        <div class="body">${body}<div class="end">${it.left ? `<p class="left"><b>천에 남은 것</b>${esc(it.left)}</p>` : ''}<p class="m wv">${[it.weave, 'IEUM', it.date].filter(Boolean).map(esc).join(' · ')}</p><button type="button" class="next">다음 이야기 ›</button></div></div></div>`;
      p.hidden = false; el.classList.add('open'); cur = -1; amber(); const mv = q(`.wv[data-i="${i}"] .mv`);
      Z.k = S.mobile ? 0.62 : 1.1; Z.base = S.mobile ? `translate3d(0, ${-S.VH * 0.2}px, 0) scale(.62)` : `translate3d(${-S.W * 0.2}px, ${-R.r * Math.sin((TILT * Math.PI) / 180)}px, ${R.fw * 0.6}px) scale(1.1)`; Object.assign(Z, { s: 1, x: 0, y: 0, zs: 1, zx: 0, zy: 0, p: 1, pt: 1, box: null });
      mv.style.transform = Z.base + ' translate(0.00px, 0.00px) scale(1.0000)';
      const mm = q('.mini'); mm.querySelectorAll('img, canvas').forEach((x) => x.remove()); if (it.key) { const im = new Image(); im.src = `img/ring/${it.key}.webp?r=40`; im.alt = ''; mm.prepend(im); } else { const c = document.createElement('canvas'); c.width = 92; c.height = Math.round(92 * mine.asp); c.getContext('2d').drawImage(mine.canvas, mine.pad * (mine.canvas.width / mine.sw), mine.pad * (mine.canvas.width / mine.sw), mine.canvas.width * (mine.cw / mine.sw), mine.canvas.width * (mine.cw / mine.sw) * mine.asp, 0, 0, c.width, c.height); mm.prepend(c); }
      mm.classList.toggle('own', !it.key); setTimeout(() => { if (el.classList.contains('open')) { place(); } }, I.RM ? 60 : 520);
      q('.x').addEventListener('click', shut); q('.next').addEventListener('click', next);
      const b = q('.tale .body'); b.scrollTop = mem[i] || 0; lockT = 0; b.addEventListener('scroll', track, { passive: true }); for (const ev of ['wheel', 'pointerdown', 'touchstart', 'keydown']) b.addEventListener(ev, unlock, { passive: true }); // 직접 스크롤하면 바로 다시 따라감
      p.querySelectorAll('.chs button').forEach((k) => k.addEventListener('click', () => { const s = b.querySelector(`section[data-c="${k.dataset.c}"]`); if (s) b.scrollTo({ top: s.offsetTop - b.offsetTop - 4, behavior: I.RM ? 'auto' : 'smooth' }); }));
      requestAnimationFrame(track);
    }
    // 03 아쉬움 장: 이야기를 열면 천의 그 장 구간에 엠버빛이 옅게 번짐 (마주하기 · 장별 돌아보기의 03 앰버와 같은 빛)
    // 03 아쉬움: 그 구간 둘레에 반딧불이 몇 마리가 떠서 제자리 가까이 천천히 맴돌며 깜빡임 (대부분 천의 양옆, 가끔 천 위)
    function amberFlies(n = 6) {
      const r = Math.random, f = (v) => v.toFixed(1); let s = '';
      for (let k = 0; k < n; k++) {
        const side = r(), x = side < 0.35 ? -12 + r() * 16 : side < 0.7 ? 96 + r() * 16 : 18 + r() * 64, y = 8 + (k + r()) / n * 84;
        s += `<b style="--x:${f(x)}%;--y:${f(y)}%;--dx:${f((r() - 0.5) * 44)}px;--dy:${f((r() - 0.5) * 36)}px;--d:${f(6 + r() * 5)}s;--bd:${f(2.6 + r() * 2.2)}s;--dl:-${f(r() * 5)}s"></b>`;
      }
      return s;
    }
    function amber() { // 천마다 제 03 아쉬움 구간 둘레에 반딧불이: 천 안에 들어 있어 돌고 · 흔들리고 · 왼쪽으로 옮겨질 때 그대로 함께
      el.querySelectorAll('.wv').forEach((w) => {
        const it = items[+w.dataset.i], a = w.querySelector('.amb'), am = amberOf(it); if (!a || !am) return;
        const H = it.key ? R.fh : mine.h, W = it.key ? R.fw : mine.w, pad = Math.min(14, (am[1] - am[0]) * H * 0.18);
        Object.assign(a.style, { top: am[0] * H - pad + 'px', height: (am[1] - am[0]) * H + pad * 2 + 'px', left: (R.fw - W) / 2 + 'px', width: W + 'px' }); a.classList.add('on');
      });
    }    // 패널 가운데에 걸린 답 → 천의 그 띠에 금빛 테, 장 표시도 따라 바뀜
    // 띠를 눌러 그 답으로 미끄러져 가는 동안에는 지나치는 답마다 테가 따라가지 않게 잠가 둠 (테는 누른 띠로 한 번에 옮겨감)
    let lockT = 0; const unlock = () => (lockT = 0);
    function track() {
      const b = q('.tale .body'); if (!b || q('.tale').hidden || clock() < lockT) return; const r = b.getBoundingClientRect(), y = r.top + r.height * 0.42; let best = -1, bd = 1e9;
      b.querySelectorAll('.qa').forEach((x) => { const e = x.getBoundingClientRect(), d = y < e.top ? e.top - y : y > e.bottom ? y - e.bottom : 0; if (d < bd) { bd = d; best = +x.dataset.n; } });
      if (b.scrollTop < 8 && best > 0 && bd > 0) best = -1; // 맨 위(이야기 첫 문단)를 읽는 동안은 테 없이
      mark(best);
    }
    function mark(n, force) {
      if (n === cur && !force) return; cur = n; const b = q('.tale .body'); if (!b) return;
      b.querySelectorAll('.qa').forEach((x) => x.classList.toggle('cur', +x.dataset.n === n));
      const sec = n >= 0 ? b.querySelector(`.qa[data-n="${n}"]`).closest('section').dataset.c : '0'; q('.tale').querySelectorAll('.chs button').forEach((k) => k.classList.toggle('on', k.dataset.c === sec));
      curSec = n >= 0 ? +sec : -1; zone();
    }
    // (v7) 장 구역(위아래 가는 선 + 옅은 빛): 결과 화면의 CHAPTER 화면처럼 손끝이 있는 장으로 따라가고, 손을 떼면 읽고 있는 장으로 돌아옴
    let curSec = -1, hovCh = -1;
    function zone() {
      const i = front(), it = items[i], hl = q(`.wv[data-i="${i}"] .hl`); if (!hl || !it) return; const c = hovCh >= 0 ? hovCh : curSec;
      const H = it.key ? R.fh : mine.h, W = it.key ? R.fw : mine.w, cr = c >= 0 ? chapRange(it, c) : null;
      hl.classList.toggle('on', !!cr); if (cr) Object.assign(hl.style, { top: cr[0] * H + 'px', height: Math.max(6, (cr[1] - cr[0]) * H) + 'px', left: (R.fw - W) / 2 - W * 0.03 + 'px', width: W * 1.06 + 'px' });
    }
    function chapRange(it, ch) { if (it.ranges && it.ranges[ch]) return it.ranges[ch]; const chs = it.chapters, b = it.bands; if (!chs || !b || !chs[ch]) return null; let s = 0; for (let j = 0; j < ch; j++) s += chs[j].qa.length; const e = s + chs[ch].qa.length - 1; return b[s] && b[e] ? [b[s][0], b[e][1]] : null; }
    // (v7) 펼친 천 위의 무늬 테두리: 결과 화면과 같은 얇은 금빛 네모가 무늬 하나를 넉넉히 감싸고(부정은 보랏빛), 0.15초 뒤 그 무늬의 이유 카드. 누르면 그 자리로 가까이
    const card = document.createElement('div'); card.className = 'rcard glass'; document.body.appendChild(card);
    let hovB = null, pinB = null, cardT = 0, pt = [0, 0];
    const ORD = ['첫', '두 번째', '세 번째', '네 번째', '다섯 번째'];
    function hideCard() { clearTimeout(cardT); card.classList.remove('on'); }
    function clothAt(e, i) { const it = items[i], fr = q(`.wv[data-i="${i}"] .fr`); if (!fr || !it) return null; const r = fr.getBoundingClientRect(); if (!r.width) return null; const sc = r.width / R.fw, W = it.key ? R.fw : mine.w, H = it.key ? R.fh : mine.h, x0 = (R.fw - W) / 2; return { u: ((e.clientX - r.left) / sc - x0) / W, f: (e.clientY - r.top) / sc / H }; }
    function pxAt(it, c) {
      if (it.px && it.px.length) { const pu = 1.2 / 62, pf = 0.006; let b = null, ar = 9; for (const x of it.px) if (c.u >= x.u0 - pu && c.u <= x.u1 + pu && c.f >= x.f0 - pf && c.f <= x.f1 + pf) { const a = (x.u1 - x.u0) * (x.f1 - x.f0); if (a < ar) { ar = a; b = x; } } return b; }
      const flat = it.chapters.flatMap((c) => c.qa), k = it.bands ? it.bands.findIndex(([a, z]) => c.f >= a - 0.004 && c.f <= z + 0.004) : -1, fx = k >= 0 && flat[k] && flat[k].fx; if (!fx || !fx.length || c.u < -0.04 || c.u > 1.04) return null; // 자리 정보가 없는 천: 그 답의 띠 전체
      return { band: 1, u0: 0.04, u1: 0.96, f0: it.bands[k][0], f1: it.bands[k][1], sg: fx.every((x) => x[0] === 'N') ? 'neg' : 'pos', name: fx.map((x) => (I.REACT[x] || {}).name || x).join(' · '), id: fx[0], n: k, key: 'b' + k };
    }
    function frameTo(i, b) {
      const it = items[i], rh = q(`.wv[data-i="${i}"] .rh`); if (!rh) return; if (!b) { rh.classList.remove('on'); return; }
      const H = it.key ? R.fh : mine.h, W = it.key ? R.fw : mine.w, x0 = (R.fw - W) / 2, p = b.band ? Math.max(5, W * 0.035) : Math.max(6, (W * 1.6) / 62);
      Object.assign(rh.style, { top: b.f0 * H - p + 'px', height: (b.f1 - b.f0) * H + 2 * p + 'px', left: x0 + b.u0 * W - p + 'px', width: (b.u1 - b.u0) * W + 2 * p + 'px' }); rh.style.setProperty('--c', b.sg === 'neg' ? '#B9AFC9' : b.sg === 'mend' ? '#F0B86A' : '#E9C77B');
      rh.querySelector('b').textContent = ''; rh.classList.add('on');
    }
    function fillCard(it, b) {
      const flat = it.chapters.flatMap((c, j) => c.qa.map((x) => ({ x, j }))), a = flat[b.n] || { x: {}, j: 0 }, x = a.x, j = a.j, k = flat.slice(0, b.n).filter((y) => y.j === j).length, inf = b.id && A.rxInfo ? A.rxInfo(b.id, b.word) : null;
      card.innerHTML = `<p class="k">${pad(j + 1)} ${SHORT[j] || ''} · ${ORD[k] || k + 1 + '번째'} 답</p><b class="${b.sg}">${esc(b.name)}</b>${inf && !b.band ? `<span class="mean">${inf.mean}</span>` : ''}${x.q ? `<p class="q">${esc(x.q)}</p>` : ''}${x.a ? `<p class="s">${said(x)}</p>` : ''}${inf && inf.why ? `<p class="why">${inf.why}</p>` : ''}<p class="go">무늬를 누르면 그 자리를 크게 볼 수 있어요 ›</p>`;
    }
    function placeCard() { const w = card.offsetWidth || 300, h = card.offsetHeight || 160, lx = pt[0] + 22; card.style.left = (lx + w > innerWidth - 12 ? Math.max(12, pt[0] - w - 22) : lx) + 'px'; card.style.top = Math.max(12, Math.min(innerHeight - h - 12, pt[1] - 24)) + 'px'; }
    function hover(e) {
      const i = front(), it = items[i]; el.querySelectorAll('.rh.on').forEach((x) => +x.closest('.wv').dataset.i !== i && x.classList.remove('on'));
      const open = el.classList.contains('open'), on = !!(e && it && it.chapters && open && e.target.closest && e.target.closest(`.wv[data-i="${i}"]`)), c = on ? clothAt(e, i) : null; if (e) pt = [e.clientX, e.clientY];
      let ch = -1; if (c) for (let k = 0; k < 4; k++) { const g = chapRange(it, k); if (g && c.f >= g[0] - 0.01 && c.f <= g[1] + 0.01) { ch = k; break; } }
      if (ch !== hovCh) { hovCh = ch; zone(); }
      const b = c ? pxAt(it, c) : null;
      if (!b) { if (hovB) { hovB = null; frameTo(i, pinB); } if (!card.matches(':hover')) hideCard(); return; }
      if (!hovB || (b.key || b) !== (hovB.key || hovB)) { hovB = b; frameTo(i, b); hideCard(); cardT = setTimeout(() => { if (hovB === b && el.classList.contains('open')) { fillCard(it, b); placeCard(); card.classList.add('on'); } }, 150); } else if (card.classList.contains('on')) placeCard();
    }
    function flash(i) { const rh = q(`.wv[data-i="${i}"] .rh`); if (!rh) return; rh.classList.remove('flash'); void rh.offsetWidth; rh.classList.add('flash'); }
    // 무늬를 누르면: 이야기 패널은 그 답으로, 천은 그 무늬가 가운데 오게 가까이(결과 화면에서 무늬를 눌렀을 때처럼) · 테두리는 머물며 한 번 반짝
    function pick(e, w) {
      const i = front(), it = items[i]; if (+w.dataset.i !== i || !it || !it.chapters) return false; const c = clothAt(e, i), b = c && pxAt(it, c); if (!b) return false;
      const bd = q('.tale .body'), x = bd && bd.querySelector(`.qa[data-n="${b.n}"]`); lockT = clock() + 1.2; if (x) bd.scrollTo({ top: x.offsetTop - bd.offsetTop - bd.clientHeight * 0.3, behavior: I.RM ? 'auto' : 'smooth' }); mark(b.n);
      if (!b.band) { const H = it.key ? R.fh : mine.h, W = it.key ? R.fw : mine.w, cx = (R.fw - W) / 2 + ((b.u0 + b.u1) / 2) * W - R.fw / 2, cy = ((b.f0 + b.f1) / 2) * H - R.fh / 2, s = Math.min(zMax(), 2.4); Z.zs = s; pan(-cx * s, -cy * s); if (I.sound) I.sound.fx('zoomIn'); }
      pinB = b; hovB = b; frameTo(i, b); flash(i); hideCard(); return true;
    }    // 이야기를 펼친 천(13 ④-c): 마주하기의 완성된 천과 같은 손길. 천 위에서 휠을 밀면 가리킨 자리를 중심으로 가까이(화면 폭 46%까지), 당기면 원래 크기.
    // 가까이 본 상태에서는 끌어서 위아래 · 좌우로 옮기고, 오른쪽 위 작은 지도에 지금 보는 자리. 두 번 누르면 원래 크기
    const KK = () => S.K || 1, zMax = () => Math.max(1.3, ((S.mobile ? 0.92 : 0.46) * innerWidth) / ((Z.box && Z.box.w) || R.fw * Z.k * KK())); // 가장 가까이 와도 천 폭이 화면 폭의 46%
    function pan(x, y) {
      const z = Z.zs > 1.001, lx = (R.fw * (Z.zs - 1)) / 2 + (z ? R.fw * 0.1 : 0), ly = (R.fh * (Z.zs - 1)) / 2 + (z ? R.fh * 0.12 : 0);
      Z.zx = U.clamp(x, -lx, lx); Z.zy = U.clamp(y, -ly, ly); el.classList.toggle('zm', z || Math.abs(Z.zy) > 0.5 || Math.abs(Z.zx) > 0.5);
    }
    function zoomAt(e) {
      const fr = q(`.wv[data-i="${front()}"] .fr`); if (!fr) return; A.touched(); place();
      const px = -e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), r = fr.getBoundingClientRect(), over = e.clientX > r.left - 40 && e.clientX < r.right + 40 && e.clientY > r.top - 40 && e.clientY < r.bottom + 40;
      const s0 = Z.zs, s1 = U.clamp(Math.exp(Math.log(s0) + U.clamp(px, -240, 240) * 0.0016), 1, zMax()); if (s1 === s0) return;
      const ux = over ? ((e.clientX - (r.left + r.width / 2)) / r.width) * R.fw : 0, uy = over ? ((e.clientY - (r.top + r.height / 2)) / r.height) * R.fh : 0; // 가리킨 자리(천의 제 크기 단위)
      Z.zs = s1; pan(Z.zx + ux * (s0 - s1), Z.zy + uy * (s0 - s1));
    }
    function home() { Z.zs = 1; pan(0, 0); pinB = null; if (!hovB) frameTo(front(), null); }
    // 천이 왼쪽에 걸린 자리(원래 크기)를 재 두고, 그 곁에 안내 · 배율 · 작은 지도를 놓음
    function place() {
      if (Z.box || !el.classList.contains('open')) return; const fr = q(`.wv[data-i="${front()}"] .fr`); if (!fr) return;
      const r = fr.getBoundingClientRect(), k = KK(); Z.box = { l: r.left / k, t: r.top / k, r: r.right / k, b: r.bottom / k, w: r.width };
      const tip = q('.ztip'), lab = q('.zlab'), mm = q('.mini'), cx = (Z.box.l + Z.box.r) / 2;
      Object.assign(tip.style, { left: cx + 'px', top: Z.box.b + 26 + 'px' }); Object.assign(lab.style, { left: cx + 'px', top: Z.box.b + 26 + 'px' });
      const tr = q('.tale').getBoundingClientRect(); Object.assign(mm.style, { left: tr.left / k - 46 - 20 + 'px', top: tr.top / k + 'px' }); el.classList.add('placed'); // 작은 지도: 천이 보이는 자리의 오른쪽 위, 이야기 패널 바로 옆
    }
    function mini() {
      const z = Z.s > 1.04, mm = q('.mini'); if (!mm) return; mm.classList.toggle('on', z && !S.mobile); if (!z) return; // 배율 문구(×1.6 · 두 번 누르면…)는 두지 않음
      const fr = q(`.wv[data-i="${front()}"] .fr`), tl = q('.tale'); if (!fr) return; const r = fr.getBoundingClientRect(), lim = (S.mobile ? 0.92 : 0.46) * innerWidth;
      if (r.width > lim * 1.01 && Z.zs >= Z.s - 0.01) { Z.zs = Math.max(1, (Z.s * lim) / r.width); pan(Z.zx, Z.zy); } // 실제로 보이는 폭으로 한 번 더 맞춤: 화면 폭 46%를 넘지 않게
      const wr = S.mobile ? S.W * KK() : tl.getBoundingClientRect().left - 12;
      const u0 = U.clamp((0 - r.left) / r.width), u1 = U.clamp((wr - r.left) / r.width), v0 = U.clamp((0 - r.top) / r.height), v1 = U.clamp((S.VH * KK() - r.top) / r.height);
      Object.assign(q('.mini .vw').style, { left: u0 * 100 + '%', width: Math.max(4, (u1 - u0) * 100) + '%', top: v0 * 100 + '%', height: Math.max(3, (v1 - v0) * 100) + '%' });
    }    // 천의 띠를 누르면 그 답으로
    function jump(e, w) {
      const i = front(), it = items[i]; if (+w.dataset.i !== i || !it.bands) return false; const f = w.querySelector('.fr').getBoundingClientRect(), H = it.key ? 1 : mine.h / R.fh, y = (e.clientY - f.top) / f.height / H;
      let n = -1, bd = 1e9; it.bands.forEach(([a, z], k) => { const d = y < a ? a - y : y > z ? y - z : 0; if (d < bd) { bd = d; n = k; } }); if (n < 0 || bd > 0.04) return false;
      const b = q('.tale .body'), x = b.querySelector(`.qa[data-n="${n}"]`); lockT = clock() + 1.2; if (x) b.scrollTo({ top: x.offsetTop - b.offsetTop - b.clientHeight * 0.3, behavior: I.RM ? 'auto' : 'smooth' }); mark(n); return true;
    }
    function next() { shut(); turn(1); const go = () => (tw ? requestAnimationFrame(go) : tale()); setTimeout(go, 80); } // 고리가 한 칸 돌아 옆 천의 이야기가 열림
    function shut() {
      if (!el.classList.contains('open')) return; if (I.sound) I.sound.fx('zoomOut'); const b = q('.tale .body'); if (b) mem[front()] = b.scrollTop;
      Object.assign(Z, { s: 1, x: 0, y: 0, zs: 1, zx: 0, zy: 0, p: 1, pt: 1, base: '', box: null }); el.classList.remove('open', 'zm', 'placed'); q('.mini').classList.remove('on'); q('.tale').hidden = true; hideCard(); hovB = pinB = null; hovCh = curSec = -1; el.querySelectorAll('.rh').forEach((h) => h.classList.remove('on', 'flash')); /* 작은 지도도 이야기 창과 함께 사라짐 */ cur = -1; el.querySelectorAll('.mv').forEach((m) => (m.style.transform = '')); el.querySelectorAll('.hl').forEach((h) => h.classList.remove('on'));
    }

    /* ---- 들어오고 나가기: 화면이 끊기지 않고, 걸려 있던 내 천이 그대로 앞자리로 ---- */
    let fitC = null; // 고리 안의 천은 원근 때문에 조금 크게 보임: 실제로 보이는 자리를 재서, 마주하기의 천과 꼭 겹치게 맞춘 값
    function flipBase() {
      const V = A.place(), th = (TILT * Math.PI) / 180, y0 = R.cy + R.r * Math.sin(th);
      return { s: V.w / mine.w, dx: V.x + V.w / 2 - R.cx, dy: V.y - (y0 - R.fh / 2) };
    }
    function flip(k) { // 0: 마주하기에서 걸려 있던 자리 · 1: 고리의 앞자리
      const m = q('.wv[data-i="0"] .mv'), c = fitC || flipBase();
      const e = U.smooth(k), sc = U.lerp(c.s, 1, e); m.style.transform = k >= 1 ? '' : `translate3d(${c.dx * (1 - e)}px, ${c.dy * (1 - e) + ((sc - 1) * R.fh) / 2}px, 0) scale(${sc})`;
    }
    function fit() { // 천이 바뀌는 순간 크기·자리가 튀지 않도록, 화면에 보이는 크기로 두 번 재어 맞춤
      fitC = null; paint(); const fr = q('.wv[data-i="0"] .fr'), T = A.rect && A.rect(); if (!fr || !T || !T.width) return; // 고리의 기울기·돌림이 먼저 그려진 뒤에 잼
      const c = flipBase(); fitC = c; flip(0); let a = fr.getBoundingClientRect(); if (!a.width) { fitC = null; return; }
      c.s *= T.width / ((a.width * mine.w) / R.fw); flip(0); a = fr.getBoundingClientRect(); /* 틀(.fr)이 아니라 그 안의 천 폭을 맞춤: 세로로 긴 천은 틀보다 좁아서, 틀을 맞추면 천이 작게 도착해 바뀌는 순간 툭 커졌음 */
      const F = a.width / (c.s * R.fw); c.dx += (T.left + T.width / 2 - (a.left + a.width / 2)) / F; c.dy += (T.top - a.top) / F; flip(0);
    }
    const run = (d, f) => new Promise((res) => { const t = clock(), tick = () => { const k = Math.min(1, (clock() - t) / d); f(k); k < 1 ? requestAnimationFrame(tick) : res(); }; tick(); });
    async function enter() {
      if (R.on) return; R.on = true; ready = false; R.rot = R.goal = R.prev = R.om = lit = 0; tw = drag = null; last = 0; build(); linkOn(true); el.hidden = false; el.className = ''; flip(0); label(); fit(); document.body.classList.add('ringing'); A.hide(true); raf = requestAnimationFrame(loop);
      await run(I.RM ? 0.2 : 1.1, flip); if (!R.on) return; el.classList.add('lit');
      [1, 5, 2, 4, 3].forEach((i, n) => setTimeout(() => { const w = q(`.wv[data-i="${i}"]`); if (w) w.classList.add('on'); }, n * 150));
      if (!I.RM) await new Promise((res) => { tw = { t: clock() + 0.25, d: 1.9, f: (k) => { k = U.clamp(k); return 12 * (k < 0.5 ? U.smooth(k * 2) : 1 - U.smooth((k - 0.5) * 2)); }, done: res }; }); // 살짝 지나쳐 돌았다가 되돌아옴: 돌릴 수 있다는 첫 신호
      R.rot = 0; ready = true; el.classList.add('ready');
    }
    async function leave() {
      if (!ready) return; ready = false; shut(); A.touched(); if (front() !== 0) { to(0); await new Promise((r) => setTimeout(r, 950)); }
      el.classList.remove('ready', 'lit'); el.classList.add('leaving'); el.querySelectorAll('.wv.on').forEach((w) => w.classList.remove('on')); await new Promise((r) => setTimeout(r, 350));
      // 천이 기울거나 너울진 채로 크기를 재면 결과 화면의 천과 어긋나 도착하는 순간 툭 커짐: 흔들림을 0으로 둔 반듯한 모양으로 재고, 같은 프레임 안에 되돌림(보이는 모양은 그대로).
      // 돌아가는 1초 동안 흔들림은 부드럽게 잦아들어, 반듯해진 모양으로 결과 화면의 천과 정확히 맞물림
      const keep = sway[0] && { ...sway[0] }; if (keep) Object.assign(sway[0], { a: 0, v: 0, ta: 0, b: 0, bv: 0 });
      if (A.home) A.home(); // 열려 있던 CHAPTER 창은 보이지 않는 동안 닫고, 천은 첫 결과 화면의 자리로 곧장 돌아감
      q('.wv[data-i="0"] .mv').style.transform = ''; fit(); flip(1); if (keep) { Object.assign(sway[0], keep); paint(); }
      await run(I.RM ? 0.2 : 1.05, (k) => flip(1 - k));
      // 결과 화면의 천을 고리의 천 바로 아래에 먼저 그려 두고, 고리의 천이 그 위에서 0.4초에 걸쳐 스러짐: 자리 · 크기가 끊기지 않고 그대로 이어짐
      A.hide(false); document.body.classList.remove('ringing'); linkOn(false); A.back(); el.classList.add('fading');
      await new Promise((r) => setTimeout(r, I.RM ? 60 : 420)); el.style.visibility = 'hidden';
      setTimeout(() => { R.on = false; cancelAnimationFrame(raf); el.hidden = true; el.innerHTML = ''; el.style.visibility = ''; el.classList.remove('fading'); }, 60);
    }

    /* ---- 끌기: 천천히 — 손이 290px(화면 배율 기준) 가야 한 칸, 110px 넘게 끌어야 넘어가고, 아주 빠르게 밀어야 두 칸. 이야기가 열려 있는 동안 고리는 끌리지 않음 ---- */
    el.addEventListener('pointerdown', (e) => { if (!ready || e.button || e.target.closest('button, .tale')) return; A.touched(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: clock(), px: e.clientX, pt: clock(), v: 0, rot: R.rot, moved: false, open: el.classList.contains('open') }; if (drag.open && I.sound && e.target.closest(`.wv[data-i="${front()}"]`)) I.sound.rub(1, e.clientX / innerWidth); /* 펼친 천을 누르면 천 스침 */ if (!drag.open) { tw = null; R.goal = R.rot; drag.rot = R.rot; } /* 이야기를 펼친 천은 눌러도 크기가 그대로: 금빛 네모만 옮겨 감 */ try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    let rubAt = null; // 펼친 천 위를 손끝으로 쓸면 빠르기만큼 천 스침
    el.addEventListener('pointerleave', () => hover(null)); card.addEventListener('pointerleave', (e) => { if (!e.relatedTarget || !el.contains(e.relatedTarget)) { hideCard(); hovB = null; } });
    el.addEventListener('pointermove', (e) => {
      if (!drag && e.pointerType === 'mouse') hover(e);
      if (!drag && e.pointerType === 'mouse' && I.sound && el.classList.contains('open') && e.target.closest(`.wv[data-i="${front()}"]`)) { const t = performance.now(); if (rubAt) { const sp = Math.hypot(e.clientX - rubAt.x, e.clientY - rubAt.y) / Math.max(8, t - rubAt.t) * 1000 / KK(); if (sp > 260) I.sound.rub(Math.min(0.8, sp / 1800), e.clientX / innerWidth); } rubAt = { x: e.clientX, y: e.clientY, t }; }
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, t = clock(); if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; if (!drag.open) el.classList.add('grab'); }
      if (drag.open) { if (Z.zs > 1.001) { if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; Z.pt = 1; el.classList.add('grab'); } if (drag.moved) pan(Z.zx + (e.clientX - (drag.ppx || drag.x)) / KK() / Z.k, Z.zy + (e.clientY - (drag.py || drag.y)) / KK() / Z.k); } drag.ppx = e.clientX; drag.py = e.clientY; return; }
      const v = (e.clientX - drag.px) / Math.max(0.008, t - drag.pt); drag.v = U.lerp(drag.v, v, 0.5); drag.px = e.clientX; drag.pt = t; if (drag.moved) R.rot = R.goal = drag.rot + (dx / KK()) * (STEP / 290); // 고리는 손을 그대로 따름 · 천의 처짐은 physics
    });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; Z.pt = 1; el.classList.remove('grab'); if (clock() - d.pt > 0.09) d.v = 0;
      if (d.open) { if (!d.moved && e.type === 'pointerup') { const w = (document.elementFromPoint(e.clientX, e.clientY) || el).closest('.wv'); if (!(w && (pick(e, w) || jump(e, w)))) shut(); } return; } // 바깥을 누르면 닫힘
      if (!d.moved) { if (e.type !== 'pointerup') return; R.rot = Math.round(R.rot / STEP) * STEP; const w = (document.elementFromPoint(e.clientX, e.clientY) || el).closest('.wv'); if (w && w.classList.contains('wv')) { const i = +w.dataset.i; i === front() ? tale() : to(i); } return; }
      const dx = (e.clientX - d.x) / KK(), vv = d.v / KK(), s = Math.sign(dx), n = Math.abs(dx) < 110 && Math.abs(vv) < 700 ? 0 : Math.max(1, Math.round(Math.abs(dx) / 290), Math.abs(vv) > 2200 ? 2 : 1); spin((Math.round(d.rot / STEP) + s * n) * STEP, 1.3, true); // 가장 가까운 칸으로 천천히 감겨 들어가 멈춤
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('dblclick', (e) => { if (ready && el.classList.contains('open') && e.target.closest(`.wv[data-i="${front()}"]`)) home(); }); // 두 번 누르면 원래 크기
    let wheelT = 0; el.addEventListener('wheel', (e) => { if (e.target.closest('.tale')) return; e.preventDefault(); if (ready && el.classList.contains('open')) { zoomAt(e); return; } const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0; if (!ready || el.classList.contains('open') || Math.abs(d) < 14 || clock() - wheelT < 0.5) return; wheelT = clock(); A.touched(); turn(d > 0 ? 1 : -1); }, { passive: false }); // 트랙패드 두 손가락 밀기
    addEventListener('keydown', (e) => { if (!R.on || !ready) return; if (e.key === 'ArrowRight') { A.touched(); turn(1); } else if (e.key === 'ArrowLeft') { A.touched(); turn(-1); } else if (e.key === 'Escape') shut(); else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button, .tale'))) tale(); });
    return { enter, leave, turn, to, tale, shut, resize: () => { if (R.on) sizes(); }, get on() { return R.on && !el.classList.contains('fading'); } /* 스러지는 동안에는 결과 화면의 천이 이미 움직이며 그려짐 */, get ready() { return ready; } };
  };
})();
