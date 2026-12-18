/* 이음 · 소리 (방향: 몽환 · 별자리. 출처는 audio/CREDITS.md)
   배경 음악: Scott Buckley 'There is a Place' (CC BY 4.0). 받는 대로 흘려 틀며(v12), 3초~248초 구간을 6초씩 겹쳐 끊김 없이 되풀이.
   낮은 음역은 살짝 덜어(140Hz 아래 -6dB) 무겁거나 어둡게 들리지 않게.
   효과음: Mixkit 효과음(무료 라이선스) · Freesound CC0 천 소리. 모두 배경 음악보다 작게.
   시작 기준: 효과음은 미리 받아 풀어 두고, 곡은 브라우저가 소리를 허락하는 순간(대개 첫 클릭 · 첫 키 입력 · 첫 터치) 바로 흘려 틀며 페이드 인.
   오른쪽 위 음악 버튼 하나로 음악과 효과음을 함께 켜고 끔. 버튼에 마우스를 올리면 아래에 음량 바 */
(() => {
  const I = (window.IEUM = window.IEUM || {});
  const MUS = 'bgm_there-is-a-place', LOOP = [3, 248], XF = 6, TOP = 0.55; // 되풀이 구간(초) · 겹치는 시간 · 음량 바 끝의 실제 크기
  const FX = { // 이름: f 파일 · g 크기 · lp 높은 음을 부드럽게 깎음(Hz) · hp 낮은 울림을 덜어냄(Hz) · r 빠르기(음높이) · n 작게 녹음된 파일은 크기를 맞춰 씀
    //       off 파일의 이 자리(초)부터 · fi 이 시간에 걸쳐 스며들 듯 시작(초) · dur 이 시간 뒤 부드럽게 사라짐(초)
    tap: { f: 'ui_tap', g: 0.12, lp: 3400 }, key: { f: 'ui_key', g: 0.34, lp: 2200, r: 0.8, dry: 1 }, /* 글자 입력: 잔향 없이 낮고 짧은 톡 (여러 번 겹쳐 종소리처럼 울리지 않게) · 크기는 버튼 소리와 같게 (둘 다 10ms 기준 -33dB) */
    send: { f: 'fx_send', g: 0.09, lp: 3000, hp: 200, n: 1, fi: 0.12 }, // 글이 실로 스며들 때: 음높이가 오르내리지 않는 낮고 부드러운 숨결 같은 바람
    open: { f: 'ui_cloth', g: 0.28, lp: 5000, n: 1 }, close: { f: 'ui_air', g: 0.09, lp: 4000 }, turn: { f: 'ui_air', g: 0.045, lp: 3400 }, /* 천을 눌러 이야기를 열 때는 천 스침을 조금 더 또렷하게 · 다른 직조물을 돌릴 때는 작게 */
    chapter: { f: 'fx_helix', g: 0.06, lp: 2400, hp: 200, r: 0.92, n: 1, off: 4.5, fi: 0.45, dur: 0.8, fo: 1.2 }, /* 첫 결과 화면에서 천을 눌러 CHAPTER 창이 열릴 때: 부드러운 바람이 스며들 듯 차올랐다가 2초 남짓에 걸쳐 잦아듦 (나올 때 소리보다 조금 작게) */
    zoomIn: { f: 'ui_air', g: 0.045, lp: 2800, fi: 0.12 }, zoomOut: { f: 'ui_air', g: 0.035, lp: 2600, fi: 0.08 }, /* 다른 직조물을 눌러 자세히 볼 때 / 나올 때: 낮은 바람만 은은하게 */ switch: { f: 'ui_switch', g: 0.14, lp: 4500 },
    shine: { f: 'fx_shine', g: 0.15, lp: 3800, r: 0.92 }, spin: { f: 'fx_spin', g: 0.09, lp: 2600, r: 0.86, fi: 0.15 }, // 원이 풀릴 때: 작고 낮게, 첫소리도 스며들 듯
    done: { f: 'fx_done', g: 0.22, hp: 180, lp: 4000, r: 0.84, n: 1, fi: 0.3 }, // 완성: 같은 소리를 낮고 부드럽게, 스며들 듯
    logo: { f: 'amb_glitter', g: 0.2, lp: 3200, hp: 300, r: 0.76, n: 1, off: 6, fi: 0.5, dur: 0.7, fo: 0.7 }, /* 로고: 짧게 스며들었다가 IEUM 글자가 나오기 전에 사라짐 (사이에 잠깐 쉼) */ // 로고: 빛이 글을 지을 때와 같은 잔잔한 별가루가 낮게 스며들었다 사라짐
    word: { f: 'fx_word', g: 0.05, lp: 2800, hp: 300, r: 0.8, fi: 0.15, dur: 1.8 }, // IEUM 글자: 맑은 별 하나가 낮고 작게 반짝
    rush: { f: 'fx_rush', g: 0.13, lp: 3000, hp: 150, r: 0.8, fi: 0.25 }, /* 선이 늘어날 때: 같은 바람을 느리고 낮게 늘여, 가장 커지는 때를 선이 가장 빨라지는 때(1.2~1.6초)에 맞춤 */
    rush2: { f: 'amb_glitter', g: 0.13, lp: 3000, hp: 350, r: 0.72, n: 1, off: 10, fi: 0.9, dur: 1.3, fo: 1.8 }, /* 바람이 가장 커진 뒤로 로고와 같은 별가루가 꼬리처럼 옅게 차올랐다 사라짐 */
    sheen: { f: 'fx_sheen', g: 0.038, lp: 2500, r: 0.74, fi: 0.35 }, sheen2: { f: 'fx_sheen2', g: 0.038, lp: 2500, r: 0.76, fi: 0.35 }, /* 소개 문장마다 빛이 선을 지날 때: 낮고 작게, 스며들 듯 */ // 소개 문장마다 번갈아, 높지 않게
    warp: { f: 'fx_warp', g: 0.1, lp: 4800, hp: 240, n: 1, fi: 0.9, dur: 4.5 }, // 날실이 내려올 때: 메아리처럼 번지는 부드러운 패드가 깔리고, 그 위로 글을 지을 때와 같은 반짝이는 가루가 옅게 흩날림
    helix: { f: 'fx_helix', g: 0.07, lp: 2600, hp: 180, n: 1, off: 0.6, fi: 0.9, dur: 1.6 }, // 두 실이 화면 밖으로 빠져나갈 때: 부드러운 바람만 옅게
    /* (v6) 반응 박자 소리: 모두 작고 낮게 — 온기 · 자수 꽃 · 꼬임 · 금사 별 · 나란히 / 성김(낮은 바람) · 엇갈림 · 빈 땀(짧은 쉼) · 엉킴 · 구멍(낮은 실 끊김) */
    rxP1: { f: 'fx_sheen', g: 0.032, lp: 2400, r: 0.76, fi: 0.2 }, rxP2: { f: 'fx_shine', g: 0.06, lp: 3000, r: 0.88 }, rxP3: { f: 'fx_helix', g: 0.045, lp: 2400, hp: 200, n: 1, off: 0.6, fi: 0.3, dur: 1.1 }, rxP4: { f: 'fx_stars', g: 0.05, lp: 2800, r: 0.86, fi: 0.2 }, rxP5: { f: 'fx_swirl', g: 0.05, lp: 3000, fi: 0.25 },
    rxN1: { f: 'ui_air', g: 0.045, lp: 1600, r: 0.7, fi: 0.2 }, rxN2: { f: 'fx_rush', g: 0.05, lp: 2400, hp: 150, r: 0.75, fi: 0.2, dur: 1 }, rxN3: { f: 'ui_tap', g: 0.03, lp: 1600, r: 0.7 }, rxN4: { f: 'fx_spin', g: 0.045, lp: 2200, r: 0.8, fi: 0.15 }, rxN5: { f: 'ui_tap', g: 0.06, lp: 1300, r: 0.55 },
    mend: { f: 'fx_shine', g: 0.07, lp: 3000, r: 0.8, fi: 0.15 }, pulse: { f: 'fx_word', g: 0.022, lp: 2400, hp: 300, r: 0.86, fi: 0.05, dur: 0.8 }, // 마음 한 땀 · 렌즈가 반응 자리에 닿을 때
    swirl: { f: 'fx_swirl', g: 0.09, lp: 3400, fi: 0.4 }, stars: { f: 'fx_stars', g: 0.07, lp: 3000, r: 0.88, fi: 0.5 }, // 완성 뒤 빛이 천을 감쌀 때: 아주 옅게 깔림
  };
  let on = true, vol = 0.7; try { on = localStorage.getItem('ieum.music') !== 'off'; const v = parseFloat(localStorage.getItem('ieum.vol')); if (v >= 0 && v <= 1) vol = v; } catch (e) {}
  let ctx = null; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  if (!ctx) { I.sound = { on, vol, live: true, heard: true, unlock: () => Promise.resolve(), set() {},volume() {}, scene() {}, duck() {}, fx() {}, weave() {}, pass() {}, rub() {}, swell: () => () => {} }; return; }
  const now = () => ctx.currentTime;
  // 효과음은 모두 한 공간을 지나감: 높은 음을 한 번 더 둥글게 깎고, 넓은 잔향을 옅게 입히고, 튀는 소리는 눌러 서로 한 결로 들리게 (헤드셋에서도 정신없지 않게)
  const fxBus = ctx.createGain(); fxBus.gain.value = on ? 1 : 0; const fxTone = ctx.createBiquadFilter(); fxTone.type = 'lowpass'; fxTone.frequency.value = 5000; fxTone.Q.value = 0.4;
  const fxComp = ctx.createDynamicsCompressor(); fxComp.threshold.value = -26; fxComp.knee.value = 18; fxComp.ratio.value = 4; fxComp.attack.value = 0.01; fxComp.release.value = 0.4;
  const fxOut = ctx.createGain(); fxOut.gain.value = 0.62; fxBus.connect(fxTone); fxTone.connect(fxComp); fxComp.connect(fxOut); fxOut.connect(ctx.destination);
  const room = ctx.createConvolver(), wet = ctx.createGain(); wet.gain.value = 0.22; { const L = Math.round(ctx.sampleRate * 3.2), ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { y = 0.82 * y + 0.18 * (Math.random() * 2 - 1); d[i] = y * Math.pow(1 - i / L, 2.6); } } room.buffer = ir; } fxComp.connect(room); room.connect(wet); wet.connect(fxOut); // 잔향: 어둡고 긴 꼬리
  const low = ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 140; low.gain.value = -6; // 무거운 저음을 덜어냄
  const mus = ctx.createGain(); mus.gain.value = 0; low.connect(mus); mus.connect(ctx.destination);
  const loomG = ctx.createGain(); loomG.gain.value = 0; loomG.connect(fxBus);
  const buf = {}, load = (name, file) => fetch('audio/' + (/\.\w+$/.test(file) ? file : file + '.mp3')).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((d) => (buf[name] = d)).catch(() => null);
  const peak = {}, files = new Set(Object.values(FX).map((x) => x.f).filter((f) => !f.startsWith('amb_'))); // 파일 하나는 한 번만 받아 여러 소리에 씀 (amb_ 파일은 아래에서 따로)
  const loadF = (f) => load(f, f).then((d) => { if (!d) return; const x = d.getChannelData(0), W = Math.round(d.sampleRate * 0.02); let pk = 0, s = 0; for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if ((i + 1) % W === 0) { pk = Math.max(pk, Math.sqrt(s / W)); s = 0; } } peak[f] = pk || 1; });
  files.forEach(loadF); loadF('fx_shuttle'); loadF('amb_twinkle'); loadF('amb_glitter'); // 효과음은 화면이 열리자마자 미리 받아 둠

  /* ---- 배경 음악 (v12): 12MB 곡을 통째로 받아 풀 때까지 기다리던 방식 → 받는 대로 흘려 트는 오디오 둘을 번갈아 씀.
     소리가 허락되는 순간 바로 시작하고, 되풀이 구간 끝 6초 전에 다른 쪽이 3초 지점부터 겹쳐 들어오며 부드럽게 이어짐 ---- */
  let playing = false, scale = 1, timer = 0, cur = null, started = 0;
  const decks = [0, 1].map((i) => { const a = new Audio(); a.preload = i ? 'none' : 'auto'; a.src = 'audio/' + MUS + '.mp3'; const g = ctx.createGain(); g.gain.value = 0; ctx.createMediaElementSource(a).connect(g); g.connect(low); return { a, g }; }); // 두 번째는 첫 회차가 끝날 무렵에야 받음 (처음엔 한 번만 내려받게)
  const ramp = (g, v, t) => { g.gain.cancelScheduledValues(now()); g.gain.setValueAtTime(g.gain.value, now()); g.gain.linearRampToValueAtTime(v, now() + t); };
  function watch() { // 지금 트는 쪽이 되풀이 구간 끝 6초 전에 닿으면 다른 쪽을 겹쳐 틂
    clearTimeout(timer); if (!playing || !cur) return;
    const left = LOOP[1] - cur.a.currentTime;
    if (left <= XF) {
      const old = cur, nx = decks[decks[0] === cur ? 1 : 0], fo = Math.max(0.3, left);
      nx.a.preload = 'auto'; nx.a.currentTime = LOOP[0]; nx.g.gain.setValueAtTime(0, now()); ramp(nx.g, 1, XF); nx.a.play().catch(() => {}); cur = nx;
      ramp(old.g, 0, fo); setTimeout(() => { if (cur !== old) old.a.pause(); }, fo * 1000 + 200);
    }
    timer = setTimeout(watch, 250);
  }
  let dk = 1; // 브랜드 페이지의 영상이 소리를 내며 재생되는 동안 배경 음악을 낮춤 (영상 소리와 겹치지 않게)
  function level(t = 0.6) { const g = mus.gain, v = on ? vol * TOP * scale * dk : 0; g.cancelScheduledValues(now()); g.setValueAtTime(g.value, now()); g.linearRampToValueAtTime(v, now() + t); }
  function begin() { // 소리가 허락되는 순간 바로 (곡은 받는 대로 흘려 틂)
    if (playing || ctx.state !== 'running' || window.IEUM_GATE_OPEN) return; playing = true; const d = decks[0]; // 휴대폰 · 태블릿 안내 화면(gate.js)이 떠 있는 동안은 틀지 않음
    d.a.currentTime = 0; d.g.gain.setValueAtTime(1, now());
    d.a.play().then(() => { cur = d; started = performance.now(); mus.gain.setValueAtTime(0, now()); if (on) level(3.2); watch(); }, () => { playing = false; }); // 처음엔 3초에 걸쳐 천천히 · 아직 허락 전이면 다음 손길에서 다시
  }
  const wake = () => { if (ctx.state !== 'running') ctx.resume().then(begin, () => {}); else begin(); };
  ctx.onstatechange = begin; wake(); // 이미 허락된 브라우저(전에 이 사이트에서 소리를 켠 적이 있는 경우 등)는 오프닝부터 바로
  ['pointerdown', 'mousedown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach((ev) => addEventListener(ev, wake, { capture: true, passive: true })); // 브라우저마다 소리를 허락하는 손길이 달라 모두 받음 (사파리는 touchend · click)
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ctx.suspend(); decks.forEach((d) => d.a.pause()); } else if (playing) { ctx.resume(); if (cur) cur.a.play().catch(() => {}); } }); // 다른 탭으로 가면 쉼

  /* ---- 짜는 동안: 실을 실은 북이 날실 사이를 지나가는 부드러운 천 스침(Freesound CC0 'Shirt Whoosh 1').
     한 단이 짜일 때마다 한 번(0.5초에 한 번까지), 실이 가는 방향을 따라 왼쪽→오른쪽 · 오른쪽→왼쪽으로 번갈아 흐름.
     (글을 쓰는 동안 깔리던 별가루 소리는 배경 음악과 겹쳐 뺌) ---- */
  const SHUTTLE = [[0.4, 1.05, 1.5], [1.8, 1.05, 2], [6.7, 0.8, 1], [7.95, 0.85, 2], [9.6, 0.75, 1.25]]; // 파일 안의 스침 다섯 개 [시작, 길이, 크기 맞춤]
  let loomOn = 0, lastPass = 0, passK = -1, passDir = 1;
  function weave(k) {
    k = Math.max(0, Math.min(1, k)); if (Math.abs(k - loomOn) < 0.02) return; loomOn = k;
    const g = loomG.gain; g.cancelScheduledValues(now()); g.setValueAtTime(g.value, now()); g.linearRampToValueAtTime(k, now() + (k > 0 ? 1.2 : 1.8));
  }
  function pass() { // 한 단이 짜일 때 부름
    const d = buf.fx_shuttle, t = now(); if (!on || !d || loomOn <= 0 || ctx.state !== 'running' || t - lastPass < 0.5) return; lastPass = t;
    let k = Math.floor(Math.random() * SHUTTLE.length); if (k === passK) k = (k + 1) % SHUTTLE.length; passK = k; passDir = -passDir;
    const [a, len, m] = SHUTTLE[k], r = 0.88 + Math.random() * 0.1, T = len / r;
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), g = ctx.createGain();
    s.buffer = d; s.playbackRate.value = r; hp.type = 'highpass'; hp.frequency.value = 160; lp.type = 'lowpass'; lp.frequency.value = 2600;
    s.connect(hp); hp.connect(lp); lp.connect(pan); pan.connect(g); g.connect(loomG);
    const v = Math.min(6, (0.011 / (peak.fx_shuttle || 0.03)) * m) * (0.8 + Math.random() * 0.3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.1); g.gain.setValueAtTime(v, t + T * 0.55); g.gain.linearRampToValueAtTime(0, t + T);
    pan.pan.setValueAtTime(-0.45 * passDir, t); pan.pan.linearRampToValueAtTime(0.45 * passDir, t + T); // 실이 가는 쪽으로 소리도 지나감
    s.start(t, a); s.stop(t + T + 0.05);
  }  // 천을 만질 때: 같은 천 스침의 앞부분만 짧게. 누르면 또렷하게, 손끝으로 쓸면 빠르기만큼 (0.3초에 한 번까지). x(0~1)는 화면의 좌우 자리
  let lastRub = 0;
  function rub(k = 1, x = 0.5) {
    const d = buf.fx_shuttle, t = now(); if (!on || !d || ctx.state !== 'running' || t - lastRub < (k >= 1 ? 0.12 : 0.3)) return; lastRub = t;
    const [a, , m] = SHUTTLE[Math.floor(Math.random() * SHUTTLE.length)], r = 1.02 + Math.random() * 0.12, T = (k >= 1 ? 0.42 : 0.55) / r;
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), g = ctx.createGain();
    s.buffer = d; s.playbackRate.value = r; hp.type = 'highpass'; hp.frequency.value = 200; lp.type = 'lowpass'; lp.frequency.value = 3200; pan.pan.value = Math.max(-0.6, Math.min(0.6, (x - 0.5) * 1.2));
    s.connect(hp); hp.connect(lp); lp.connect(pan); pan.connect(g); g.connect(fxBus);
    const v = Math.min(8, (0.022 / (peak.fx_shuttle || 0.03)) * m) * Math.max(0.35, Math.min(1, k)) * (0.85 + Math.random() * 0.25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (k >= 1 ? 0.02 : 0.07)); g.gain.linearRampToValueAtTime(0, t + T); s.start(t, a + 0.15); s.stop(t + T + 0.05);
  }  /* ---- 효과음 ---- */
  let pend = 0, lastKey = 0; const live = new Set(); // 지금 울리고 있는 효과음 (브랜드 페이지가 덮을 때 거둠)
  function play(name, gain = 1, rate = 1) {
    const x = FX[name], d = x && buf[x.f]; if (!on || !d || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = d; s.playbackRate.value = (x.r || 1) * rate; g.gain.value = x.g * gain * (x.n ? Math.min(12, 0.2 / (peak[x.f] || 0.2)) : 1);
    let n = s; for (const [type, hz] of [['lowpass', x.lp], ['highpass', x.hp]]) if (hz) { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = hz; n.connect(fl); n = fl; }
    n.connect(g); g.connect(x.dry ? fxOut : fxBus); live.add(g); s.onended = () => live.delete(g); g.src = s; const v = g.gain.value; if (x.fi) { g.gain.setValueAtTime(0, now()); g.gain.linearRampToValueAtTime(v, now() + x.fi); } s.start(now(), x.off || 0);
    if (x.dur) { const t = now() + x.dur, fo = x.fo || 1.6; g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + fo); s.stop(t + fo + 0.1); }
  }
  // 빛이 글을 짓는 동안 반짝이는 가루 소리가 은은하게 깔렸다가, 다 지으면 부드럽게 사라짐 (끝내는 함수를 돌려줌). 첫 소리 없이 스며들 듯 시작.
  // 03 아쉬움 장은 지금까지의 별빛 소리(amb_twinkle)를 그대로 써서 색과 함께 다르게 들림
  const BED = { glitter: { f: 'amb_glitter', a: 2, z: 2, from: [2, 18], hp: 350, lp: 2800, lv: 0.0085, r: 0.7, fin: 1.6, fout: 2.2 }, /* 빛이 글을 짓는 동안: 낮고 작게, 은은하게만 */ twinkle: { f: 'amb_twinkle', a: 7.5, z: 1, from: [7.5, 6], hp: 300, lp: 6500, lv: 0.036 } }; /* 03 아쉬움 장: 같은 소리를 조금 작게 */
  function swell(kind = 'glitter') {
    const B = BED[kind] || BED.glitter, d = buf[B.f]; if (!on || !d || ctx.state !== 'running') return () => {};
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = d; s.loop = true; s.loopStart = B.a; s.loopEnd = d.duration - B.z; if (B.r) s.playbackRate.value = B.r;
    hp.type = 'highpass'; hp.frequency.value = B.hp; lp.type = 'lowpass'; lp.frequency.value = B.lp; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(fxBus);
    const lv = Math.min(3, B.lv / (peak[B.f] || 0.25)); g.gain.setValueAtTime(0, now()); g.gain.linearRampToValueAtTime(lv, now() + (B.fin || 0.9)); s.start(now(), B.from[0] + Math.random() * B.from[1]);
    live.add(g); g.src = s; s.onended = () => live.delete(g); let done = false; return () => { if (done) return; done = true; const t = now(); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + (B.fout || 1.3)); s.stop(t + (B.fout || 1.3) + 0.1); };
  }
  let sheenK = 0;
  I.sound = {
    get on() { return on; }, get vol() { return vol; }, get live() { return ctx.state === 'running'; }, // 브라우저가 소리를 허락했는지
    unlock: () => new Promise((res) => { const f = () => { if (ctx.state !== 'running') return; ctx.removeEventListener('statechange', f); res(); }; ctx.addEventListener('statechange', f); f(); }), // 소리가 허락되는 순간(첫 손길) 풀림
    get heard() { return playing && !!cur && performance.now() - started > 600; }, // 음악이 실제로 들리기 시작했는지 (음악 버튼이 첫 손길에 꺼 버리지 않게)
    set(v) { // 켜고 끌 때 모두 천천히(켤 때 2.4초 · 끌 때 0.6초). 버튼 소리는 내지 않음
      on = !!v; try { localStorage.setItem('ieum.music', on ? 'on' : 'off'); } catch (e) {}
      fxBus.gain.setTargetAtTime(on ? 1 : 0, now(), 0.15); wake(); level(on ? 2.4 : 0.6);
    },
    volume(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('ieum.vol', vol.toFixed(2)); } catch (e) {} level(0.15); },
    scene(name) { scale = name === 'weave' ? 0.8 : 1; level(2.6); }, // 짜는 동안은 음악을 조금 낮춰 베틀 소리가 들리게
    duck(k) { k = Math.max(0, Math.min(1, k)); if (k === dk) return; dk = k; level(k < 1 ? 0.9 : 2.2); }, /* (v10) 영상이 소리를 내는 동안 음악을 천천히 낮추고, 멈추거나 끝나면 천천히 되돌림 */
    weave, swell, pass, rub,
    hush() { const t = now(); live.forEach((g) => { try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.35); g.src.stop(t + 0.4); } catch (_) {} }); live.clear(); }, // 체험 화면에서 울리던 효과음만 부드럽게 거둠 (음악은 그대로)
    fx(name, gain = 1) { // 'tap'은 한 박자 기다림: 같은 손길에서 더 알맞은 소리(열기 · 보내기 등)가 나면 그쪽만
      if (name === 'tap') { clearTimeout(pend); pend = setTimeout(() => play('tap', gain), 0); return; }
      if (name === 'key') { const t = performance.now(); if (t - lastKey < 45) return; lastKey = t; return play('key', gain, 0.97 + Math.random() * 0.06); }
      if (name === 'sheen') return play(sheenK++ % 2 ? 'sheen2' : 'sheen', gain, 0.95 + Math.random() * 0.1); // 같은 소리가 연달아 나지 않게 두 소리를 번갈아
      if (name === 'rush') play('rush2', gain); // 두 겹으로
      if (name === 'warp') { const stop = swell('glitter'); setTimeout(stop, 3600); } // 날실 위로 반짝이는 가루가 옅게 흩날렸다 사라짐
      clearTimeout(pend); play(name, gain);
    },
    state: () => ({ on, vol, ctx: ctx.state, playing, gain: +mus.gain.value.toFixed(3), deck: decks.indexOf(cur), t: cur ? +cur.a.currentTime.toFixed(1) : 0, loaded: Object.keys(buf).length, loom: +loomG.gain.value.toFixed(3), peaks: Object.keys(peak).length }), // 점검용
  };
})();
