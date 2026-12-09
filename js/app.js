/* IEUM 이음 — 흐름: 01 오프닝 → 02 소개 → 03 나의 실 → 04 그 사람 → 05 이야기(직조) → 08 마주하기 */
(function () {
  const I = window.IEUM, S = I.scene, U = I.util, C = I.COPY, LT = I.light, FF = I.fireflies;
  const $ = (s) => document.querySelector(s);
  const E = {
    pct: $('#pct'), logoMark: $('#logoMark'), logoWord: $('#logoWord'), introText: $('#introText'), intro1: $('#intro1'), intro2: $('#intro2'),
    qbox: $('#qbox'), question: $('#question'), qsmall: $('#qsmall'), bar: $('#bar'), answer: $('#answer'), skein: $('#skein'), notice: $('#notice'),
    menu: $('#skeinMenu'), sheet: $('#sheet'), panel: $('#panel'), summary: $('#summary'), hint: $('#hint'), toast: $('#toast'),
    lblMe: $('#lblMe'), lblThem: $('#lblThem'), hud: $('#hud'), hudCh: $('#hudCh'), hudMeta: $('#hudMeta'), hudRow: $('#hudRow'),
    pieceStage: $('#pieceStage'), pieceTilt: $('#pieceTilt'), piece: $('#piece'), pieceHi: $('#pieceHi'), pieceShadow: $('#pieceShadow'), annots: $('#annots'),
  };
  const tween = I.tween, wait = I.wait, SP = I.RM ? 0.35 : 1;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n, k = 4) => String(n).padStart(k, '0');
  const params = new URLSearchParams(location.search), DEMO = params.has('demo'), FAST = params.get('demo') === 'fast';

  const st = {
    me: { name: '', color: '#D9D0C0', colorName: '' }, them: { name: '', color: '#BDB4A6', colorName: '' },
    rel: '', cls: 'common', answers: [[], [], [], []], amberExtra: [], added: {}, coats: {}, summaries: [null, null, null, null],
    motifs: new Set(), title: '', curQ: '', curCh: -1, view: '', panelCh: -1, hinted: false,
  };

  /* ---------- 한국어 조사 ---------- */
  function jong(w) { const ch = (w || '').trim().slice(-1); if (!ch) return false; const c = ch.charCodeAt(0); if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 > 0; return /[0136789lmnr]$/i.test(ch); }
  function fill(t, name = st.them.name) {
    const j = jong(name), m = { '을(를)': j ? '을' : '를', '이(가)': j ? '이' : '가', '은(는)': j ? '은' : '는', '과(와)': j ? '과' : '와' };
    return t.replace(/OO(을\(를\)|이\(가\)|은\(는\)|과\(와\))/g, (x, p) => name + m[p]).replace(/OO/g, name);
  }
  function cleanName(s) {
    s = s.trim().replace(/[.!?~…]+$/, '');
    s = s.replace(/\s*(이?라고\s*(불러\s*(주세요|줘요?|주면 돼요)?|해\s*주세요|하면 돼요)|이에요|예요|입니다|이요|요)$/, '');
    s = s.replace(/^(제\s*이름은|저는|나는|전|난)\s*/, '');
    return (s || '나').slice(0, 12);
  }
  const wa = (w) => (jong(w) ? '과' : '와');

  /* ---------- 색 ---------- */
  const pal = (p) => ({ name: p.name, hex: U.tone(p.hex) });
  function moodColor(text) { for (const [re, i] of I.MOOD) if (re.test(text)) return pal(I.PALETTE[i]); return pal(I.PALETTE[U.strHash(text) % I.PALETTE.length]); }
  function parseColor(text) {
    let best = null, at = Infinity;
    for (const w of I.COLOR_WORDS) { const i = text.indexOf(w[0]); if (i >= 0 && (i < at || (i === at && w[0].length > best[0].length))) { best = w; at = i; } }
    return best ? { hex: U.tone(best[1]), name: best[2] } : null;
  }
  const hue = (hex) => U.rgbToHsl(...U.hexToRgb(hex))[0];
  const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  function themColor() {
    const mh = hue(st.me.color), opts = I.PALETTE.filter((p) => hueDist(hue(p.hex), mh) > 55), list = opts.length ? opts : I.PALETTE;
    return pal(list[U.strHash(st.them.name + '|' + st.rel) % list.length]);
  }
  function classify(t) { for (const [k, re] of I.RELATIONS) if (re.test(t)) return k; return 'common'; }

  /* ---------- 글자 단위로 쪼개기 · 빛이 지나간 자리부터 맺힘 ---------- */
  function splitText(el, text) {
    el.textContent = ''; const chars = []; let i = 0;
    text.split('\n').forEach((line, li) => {
      if (li) el.appendChild(document.createElement('br'));
      line.split(' ').forEach((word, wi) => {
        if (wi) el.appendChild(document.createTextNode(' '));
        const w = document.createElement('span'); w.className = 'w';
        for (const ch of word) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; c.style.setProperty('--i', i++); w.appendChild(c); chars.push(c); }
        el.appendChild(w);
      });
    });
    return chars;
  }
  function lineGroups(chars) {
    const lines = [];
    chars.forEach((el) => { const r = el.getBoundingClientRect(), last = lines[lines.length - 1]; if (!last || Math.abs(last.top - r.top) > r.height * 0.5) lines.push({ top: r.top, items: [] }); lines[lines.length - 1].items.push({ el, r }); });
    return lines;
  }
  let lightOn = false;
  async function lightReveal(chars) {
    const lines = lineGroups(chars); if (!lines.length) return;
    for (let li = 0; li < lines.length; li++) {
      const items = lines[li].items, a = items[0].r, b = items[items.length - 1].r, y = a.top + a.height * 0.62, x0 = a.left - 16, x1 = b.right + 12;
      if (!lightOn) { LT.place(x0 - 70, y + 24); LT.alpha = 0; tween(LT, { alpha: 1 }, 800); lightOn = true; await LT.goTo(x0, y, { k: 26, zeta: 0.55, max: 1.4 }); }
      else if (Math.hypot(LT.x - x0, LT.y - y) > 6) await LT.goTo(x0, y, li ? { k: 110, zeta: 0.75, max: 0.55 } : { k: 34, zeta: 0.56, max: 1.5 });
      let k = 0; const dur = U.clamp(items.length * 46, 420, 1500) * (FAST ? 0.6 : 1);
      await LT.sweep(x0, x1, y, dur, (lx) => { while (k < items.length && items[k].r.left + items[k].r.width * 0.5 <= lx + 6) items[k++].el.classList.add('on'); });
    }
    const L = lines[lines.length - 1].items, r = L[L.length - 1].r;
    LT.rest(r.right + 28, r.top + r.height * 0.62); LT.wander = 0.7;
  }
  async function showQuestion(text, o = {}) {
    E.qbox.style.opacity = 1; E.question.classList.remove('out');
    E.question.classList.toggle('amber', !!o.amber); tween(LT, { amber: o.amber ? 1 : 0 }, 700);
    const chars = splitText(E.question, text); st.curQ = text;
    await nextFrame(); await lightReveal(chars);
  }
  function restLight() { // 쓰기 시작하면 빛은 입력선 왼쪽 끝으로 내려와 숨 쉬듯 기다림
    if (E.bar.classList.contains('hidden')) return;
    const r = E.answer.getBoundingClientRect(); LT.wander = 0.35;
    LT.goTo(r.left - 26, r.top + r.height / 2, { k: 22, zeta: 0.7, max: 2.2 });
  }
  function fadeQuestion() { E.question.classList.add('out'); restLight(); }
  function hideQ() { E.qbox.style.opacity = 0; tween(LT, { alpha: 0 }, 700); lightOn = false; E.qsmall.textContent = ''; }

  /* ---------- 입력 ---------- */
  const H = { onInput: null, onSubmit: null };
  let lastSubmit = 0, typingT = 0, idleT = 0;
  function openBar(o = {}) {
    E.bar.classList.remove('hidden'); requestAnimationFrame(() => E.bar.classList.add('open'));
    E.bar.classList.toggle('weave', !!o.weave); E.answer.readOnly = false;
    if (!DEMO && (matchMedia('(pointer: fine)').matches || document.activeElement === E.answer)) E.answer.focus({ preventScroll: true });
    armIdle();
  }
  function closeBar() { E.bar.classList.add('hidden'); E.bar.classList.remove('weave', 'idle', 'typing'); E.answer.readOnly = true; E.answer.blur(); closeMenu(); closeSheet(); }
  function armIdle() { clearTimeout(idleT); E.bar.classList.remove('idle'); if (E.bar.classList.contains('weave')) idleT = setTimeout(() => E.bar.classList.add('idle'), 4000); }
  E.answer.addEventListener('input', (e) => {
    E.bar.classList.add('typing'); clearTimeout(typingT); typingT = setTimeout(() => E.bar.classList.remove('typing'), 1200); armIdle();
    if (H.onInput) H.onInput(E.answer.value, (e.inputType || '').startsWith('delete'));
  });
  E.bar.addEventListener('submit', (e) => {
    e.preventDefault();
    setTimeout(() => { if (performance.now() - lastSubmit < 250 || !H.onSubmit) return; lastSubmit = performance.now(); H.onSubmit(E.answer.value.trim()); }, 0);
  });
  function shake() { E.bar.classList.remove('shake'); void E.bar.offsetWidth; E.bar.classList.add('shake'); }
  // 보낸 글자가 입자가 되어 실(천)로 흘러 들어감 (21st · Vanish Input)
  const mctx = document.createElement('canvas').getContext('2d');
  function vanishText(text, el, target, onArrive, color) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el), font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    mctx.font = font; const pl = parseFloat(cs.paddingLeft) || 0, w = Math.min(r.width - pl, mctx.measureText(text).width + 6);
    I.fx.vanish(text, { x: r.left + pl, y: r.top, w, h: r.height }, font, color || '#FFE7C4', target, onArrive);
  }

  // 한 화면, 한 질문
  function ask(text, o = {}) {
    return new Promise(async (resolve) => {
      H.onInput = H.onSubmit = null; E.answer.readOnly = true;
      await showQuestion(text, o);
      openBar(o); if (o.start) o.start();
      let typed = false;
      H.onInput = (v, del) => { if (!typed && v.trim()) { typed = true; fadeQuestion(); if (o.first) o.first(); } if (o.type) o.type(v, del); };
      H.onSubmit = (v) => {
        if (!v && !o.allowEmpty) { shake(); return; }
        H.onInput = H.onSubmit = null;
        if (v && o.target) vanishText(v, E.answer, o.target, o.arrive, o.color);
        E.answer.value = ''; resolve({ text: v, q: st.curQ });
      };
      if (DEMO) demoType(o.demo);
    });
  }
  async function say(text, ms = 1700, o = {}) { E.answer.readOnly = true; await showQuestion(text, o); await wait(ms); }

  /* ---------- HUD ---------- */
  function hudMeta() {
    E.hudMeta.innerHTML = `<span class="dot" style="color:${st.me.color}"></span><i>${esc(st.me.name)}</i> × <span class="dot" style="color:${st.them.color}"></span><i>${esc(st.them.name)}</i> · ${esc(I.REL_NAME[st.cls])}`;
  }
  function hudCh(ch) { E.hudCh.innerHTML = ch < 0 ? '' : `<b>${pad(ch + 1, 2)}</b> / 04 — ${I.CHAPTERS[ch]}`; }
  let hudTick = 0;

  /* ---------- 01 오프닝 ---------- */
  const imgReady = (img) => new Promise((r) => (img.complete ? r() : (img.onload = img.onerror = r)));
  async function opening() {
    document.body.classList.add('opening');
    const O = I.buildOpeningPath();
    E.pct.style.top = O.cy + O.R + 28 + 'px';
    let ready = false; Promise.all([document.fonts ? document.fonts.ready : 0, imgReady(E.logoMark)]).then(() => (ready = true));
    const t0 = performance.now(), need = (FAST ? 1100 : 2100) * SP;
    // ① 한 획으로 그려지는 원 (21st · Apple Hello)
    await new Promise((res) => { const tick = () => { const k = Math.min(1, (performance.now() - t0) / need), p = U.EASE.hello(ready ? k : Math.min(k, 0.9)); O.p = p; E.pct.textContent = pad(Math.round(p * 100), 3); if (k >= 1 && ready) res(); else requestAnimationFrame(tick); }; tick(); });
    E.pct.style.opacity = 0;
    await wait(300);
    // ② 곧 깔릴 밑줄이 가운데 오도록 살짝 떠오르듯 옮겨 감
    await tween(O, { ux: O.cx + O.L / 2 }, 1000, 'inOut');
    // ③ 원 모양 그대로 반시계로 한 바퀴 구르며, 바닥에 닿은 실부터 밑줄로 풀림
    O.x0 = O.ux; O.gy = O.uy + O.R; O.s = 0; O.u0 = 0; O.mode = 'roll';
    await tween(O, { s: O.L }, 2800, 'inOut');
    O.mode = 'line'; O.lineXa = O.x0 - O.L; O.lineXb = O.x0; O.lineY = O.gy; tween(O, { even: 1 }, 1400);
    // ④ 밑줄 위로 로고와 IEUM
    const mh = E.logoMark.offsetHeight || 58, mw = E.logoMark.offsetWidth || 61, ww = E.logoWord.offsetWidth || 170, wh = E.logoWord.offsetHeight || 40;
    const gap = 22, total = mw + gap + ww, x = S.W / 2 - total / 2;
    E.logoMark.style.transform = `translate(${x}px, ${O.gy - 18 - mh * 0.79}px)`;
    E.logoWord.style.transform = `translate(${x + mw + gap}px, ${O.gy - 16 - wh * 0.9}px)`;
    E.logoMark.classList.add('on'); setTimeout(() => E.logoWord.classList.add('on'), 280 * SP);
    await tween(O, { lineXa: Math.min(O.lineXa, x - 26), lineXb: Math.max(O.lineXb, x + total + 14) }, 1200, 'inOut');
    await wait(1400);
    E.logoMark.classList.remove('on'); E.logoWord.classList.remove('on'); document.body.classList.remove('opening');
    await wait(500);
    // ⑤ 밑줄만 남아 화면 가운데로 올라서며 양쪽 끝까지 뻗음
    await tween(O, { lineY: Math.round(S.VH * 0.5), lineXa: -60, lineXb: S.W + 60 }, 1700, 'inOut');
  }

  /* ---------- 02 소개 ---------- */
  async function intro() {
    const O = S.opening, c1 = splitText(E.intro1, C.intro1), c2 = splitText(E.intro2, C.intro2);
    E.introText.classList.remove('out');
    O.sheen = 0; tween(O, { sheen: 1 }, 2800, 'inOut');
    c1.forEach((c, i) => setTimeout(() => c.classList.add('on'), (120 + i * 36) * SP));
    c2.forEach((c, i) => setTimeout(() => c.classList.add('on'), (760 + i * 36) * SP));
    await wait(Math.max(120 + c1.length * 36, 760 + c2.length * 36) + (FAST ? 1100 : 2300));
    O.sheen = -1; E.introText.classList.add('out');
    await wait(700);
    // 선이 그대로 실이 됨: 한 가닥이 여러 올로 풀리고, 장력을 받아 흐르기 시작
    const me = new I.Thread({ color: '#D9D0C0', y: O.lineY, amp: 0, split: 0, splitFront: -0.15, labelEl: E.lblMe, seed: 11.3 });
    S.threads.push(me); st.me.th = me; O.mode = 'off';
    tween(me, { splitFront: 1.35, split: 1 }, 2000, 'inOut');
    await tween(me, { amp: 1 }, 1600, 'inOut');
    await tween(me, { y: Math.round(S.VH * (S.mobile ? 0.34 : 0.4)) }, 1500, 'inOut');
  }

  /* ---------- 03 나의 실 ---------- */
  function dyeTo(th, hex, ms = 1500) { th.prev = th.shown(); th.color = hex; th.cycleK = 0; th.dye = 0; return tween(th, { dye: 1.15 }, ms, 'inOut'); }
  const intoThread = (th) => (u) => th.pointAt(0.14 + u * 0.6);
  const charge = (th, x = 0.2) => () => { if (th) th.energy = Math.min(2.5, th.energy + x); };
  async function myThread() {
    const me = st.me.th;
    E.notice.textContent = C.notice; E.notice.classList.remove('hidden');
    const n = await ask(C.askName, { demo: '민서', type: () => (me.energy += 0.08), target: intoThread(me), arrive: charge(me) });
    E.notice.classList.add('hidden');
    st.me.name = cleanName(n.text); E.lblMe.textContent = st.me.name; tween(me, { labelAlpha: 1 }, 900);
    const self = await ask(C.askSelf, { demo: '조용하지만 오래 곁에 있는 사람이요', first: () => tween(me, { cycleK: 1 }, 1200), type: () => (me.energy += 0.08), target: intoThread(me), arrive: charge(me) });
    const mood = moodColor(self.text); st.me.color = mood.hex; st.me.colorName = mood.name; st.me.self = self.text;
    await wait(500); await dyeTo(me, mood.hex, 1500);
    const req = await ask(C.askColor, { allowEmpty: true, demo: '노을 같은 주황빛이요', type: () => (me.energy += 0.08), target: intoThread(me), arrive: charge(me) });
    if (req.text) {
      const c = parseColor(req.text);
      if (c) { st.me.color = c.hex; st.me.colorName = c.name; await wait(400); dyeTo(me, c.hex, 1900); await say(`${c.name} 실이 되었어요.`, 1900); }
      else await say(`알맞은 색을 찾지 못해 가장 가까운 ${st.me.colorName} 실로 두었어요.`, 2200);
    } else await say(`${st.me.colorName} 실 그대로 둘게요.`, 1700);
  }

  /* ---------- 04 그 사람의 실과 관계 → 이중나선 → 베틀 ---------- */
  async function theirThread() {
    const me = st.me.th;
    const spawn = () => {
      if (st.them.th) return;
      const th = new I.Thread({ color: '#BDB4A6', y: -60, amp: 1, alpha: 0, cycleK: 1, labelEl: E.lblThem, seed: 47.9 });
      S.threads.push(th); st.them.th = th; tween(th, { alpha: 1, y: Math.round(S.VH * 0.17) }, 4200, 'out');
    };
    const n = await ask(C.askThem, { demo: '지수', first: spawn, type: () => st.them.th && (st.them.th.energy += 0.1), target: (u) => (st.them.th || me).pointAt(0.14 + u * 0.6), arrive: () => st.them.th && (st.them.th.energy += 0.2) });
    spawn();
    st.them.name = cleanName(n.text); E.lblThem.textContent = st.them.name;
    const th = st.them.th; me.labelBelow = true;
    tween(th, { y: me.y - 40, labelAlpha: 1 }, 2600, 'inOut');
    const r = await ask(fill(C.askRel), { demo: '대학 동기', type: () => { me.energy += 0.05; th.energy += 0.05; }, target: (u) => (u < 0.5 ? me : th).pointAt(0.2 + u * 0.5), arrive: () => { me.energy += 0.1; th.energy += 0.1; } });
    st.rel = r.text; st.cls = classify(r.text);
    if (st.cls === 'common') await say(C.newRel, 2300);
    const tc = themColor(); st.them.color = tc.hex; st.them.colorName = tc.name;
    await dyeTo(th, tc.hex, 1400);
    await wait(300);
    // ⑤ 이중나선 공명
    closeBar(); hideQ();
    tween(me, { labelAlpha: 0 }, 1000); tween(th, { labelAlpha: 0 }, 1000);
    const yc = Math.round((me.y + th.y) / 2); S.helix.yc = yc; S.helix.w = S.mobile ? 30 : 44;
    me.side = 1; th.side = -1; tween(me, { y: yc, amp: 0.6 }, 1700); tween(th, { y: yc, amp: 0.6 }, 1700);
    await tween(S.helix, { k: 1 }, 1900, 'inOut');
    await wait(FAST ? 1200 : 2400);
    // ⑥ 두 실이 풀리며 양옆으로 물러나 베틀에 걸림 — 사라지지 않고 그대로 이어짐
    const idx = Math.max(0, I.PATTERNS.findIndex((p) => p.id === I.REL_PATTERN[st.cls]));
    const Lm = (S.loom = new I.Loom({ pattern: idx, colors: { me: st.me.color, them: st.them.color }, names: { me: st.me.name, them: st.them.name } }));
    me.owner = 'me'; me.feedSide = -1; th.owner = 'them'; th.feedSide = 1;
    const order = [...Lm.warpDrop.keys()].sort((a, b) => Math.abs(a - Lm.nW / 2) - Math.abs(b - Lm.nW / 2)), per = Math.min(26, 1500 / Lm.nW);
    order.forEach((k, j) => setTimeout(() => tween(Lm.warpDrop, { [k]: 1 }, 1300, 'out'), (500 + j * per) * SP));
    tween(S.helix, { k: 0 }, 2200, 'inOut');
    tween(me, { feed: 1, amp: 0.55 }, 2600, 'inOut'); await tween(th, { feed: 1, amp: 0.55 }, 2600, 'inOut');
    me.side = th.side = 0; me.labelBelow = false; Lm.warpOn = 1;
    tween(me, { labelAlpha: 0.85 }, 900); tween(th, { labelAlpha: 0.85 }, 900);
    hudMeta(); E.hud.classList.remove('off');
  }

  /* ---------- 05 관계 이야기 · 직조 ---------- */
  const DEMO_ANS = [
    ['신입생 오리엔테이션 날 처음 만났어요. 지수가 먼저 웃으면서 말을 걸어 줬어요.', '조금 무뚝뚝해 보였는데 따뜻한 사람이었어요.'],
    ['2학년 여름 바다에서 밤새 이야기했던 게 아직도 생생해요. 파도 소리 사이로 별이 정말 많았어요!', '괜찮다고, 천천히 가도 된다고 말해 줬어요.'],
    ['취업 준비하느라 1년 가까이 연락을 못 했어요. 지수가 먼저 안부를 물어봐 줬는데 바쁘다는 말만 했어요. 그때 왜 그랬는지 미안해요.', '여유가 없다는 핑계로 마음을 닫아 두었던 것 같아요.'],
    ['요즘은 가끔 연락하며 서로를 응원해요. 고맙다고, 다음엔 함께 바다에 가자고 말하고 싶어요.', '다음엔 내가 먼저 연락할게.'],
  ];
  function wordAt(text, i) { let a = i, b = i; while (a > 0 && !/\s/.test(text[a - 1])) a--; while (b < text.length && !/[\s.,!?…]/.test(text[b])) b++; let w = text.slice(a, b) || text.slice(i, i + 2); if (w.length > 8) w = w.slice(0, 8) + '…'; return w; }
  // 쓰는 문장을 읽으며 단어가 나오면 그 자리의 무늬를 바꿈
  function makeScanner() {
    const seen = {};
    return (text) => {
      const Lm = S.loom; if (!Lm) return;
      for (const def of I.MOTIFS) {
        const re = new RegExp(def.re.source, 'g'); let m, n = 0, at = -1;
        while ((m = re.exec(text))) { n++; at = m.index; if (!m[0].length) re.lastIndex++; }
        if (n > (seen[def.id] || 0)) { Lm.addMotif(def, wordAt(text, at), I.INTENSIFIER.test(text.slice(Math.max(0, at - 10), at))); st.motifs.add(def.name); pulse(); }
        seen[def.id] = n;
      }
      const nm = st.them.name;
      if (nm) { const n = text.split(nm).length - 1; if (n > (seen._n || 0)) { Lm.addMotif({ id: 'name', name: `${nm}의 실`, kind: 'name', rows: 2, color: 'them' }, nm, false); pulse(); } seen._n = n; }
      const b = (text.match(/!/g) || []).length; if (b > (seen._b || 0)) Lm.addMotif({ id: 'bang', name: '불티', kind: 'spark', rows: 6, color: '#FFE2A8' }, '!', false); seen._b = b;
    };
  }
  function pulse() { for (const t of S.threads) t.energy = Math.min(2.5, t.energy + 0.9); }
  function energize(x = 0.1) { const Lm = S.loom; for (const t of S.threads) if (!Lm || t.owner === Lm.live.o) t.energy = Math.min(2.5, t.energy + x); }
  function weaveAsk(text, ch, k, o = {}) {
    const Lm = S.loom, scan = makeScanner();
    return ask(text, Object.assign({
      weave: true, amber: ch === I.AMBER_CHAPTER && k === 0,
      start: () => Lm.setMark(),
      type: (v, del) => { if (del) Lm.unweave(6); else { Lm.typed(); energize(); } scan(v); },
      target: () => Lm.shuttle(), arrive: () => energize(0.25),
      demo: (DEMO_ANS[ch] || [])[Math.min(k, 1)] || '그랬던 것 같아요.',
    }, o));
  }
  async function ensureRows() { const Lm = S.loom, since = Lm.live.i - Lm.mark.row; if (since < 8) await Lm.weaveAuto(8 - since); }
  // 반딧불이는 천 위가 아니라 그 구간 둘레의 어둠에서 빛나야 보임
  const amberRegion = (a, z) => () => ({ x: base.x - 120, y: base.y + base.h * a - 34, w: base.w + 240, h: base.h * (z - a) + 68 });
  function record(ch, res) { st.answers[ch].push({ q: res.q, a: res.text }); st.summaries[ch] = null; }

  // 06 · 150자 이상이면 엠버빛 아쉬움 질문 하나만 작게 · 약 10초가 지나면 조용히 사라짐
  function amberSmall() {
    return new Promise(async (resolve) => {
      const Lm = S.loom, scan = makeScanner();
      const chars = splitText(E.qsmall, I.AMBER_SMALL); E.qsmall.classList.remove('out'); E.qbox.style.opacity = 1;
      tween(LT, { amber: 1 }, 700); await nextFrame(); await lightReveal(chars);
      Lm.setMark();
      const done = (v) => { clearTimeout(tm); H.onInput = H.onSubmit = null; Lm.amberLive = false; E.qsmall.classList.add('out'); tween(LT, { amber: 0 }, 900); resolve(v); };
      const tm = setTimeout(() => done(null), DEMO ? 2600 : 10000);
      H.onInput = (v, del) => { if (!v.trim()) return; clearTimeout(tm); Lm.amberLive = true; if (del) Lm.unweave(6); else { Lm.typed(); energize(); } scan(v); restLight(); };
      H.onSubmit = (v) => { if (!v) return done(null); vanishText(v, E.answer, () => Lm.shuttle()); E.answer.value = ''; done(v); };
    });
  }
  function fireflyPreview(on) { // 아쉬움을 쓰는 동안 베틀 위로 반딧불이 몇 마리
    const Lm = S.loom;
    if (on) { FF.region = () => ({ x: Lm.x0 - 150, y: Lm.fellY - S.VH * 0.16, w: Lm.cw + 300, h: S.VH * 0.24 }); FF.clear(); FF.warm = FF.land = FF.sync = FF.gather = 0; FF.spawn(S.mobile ? 3 : 5, Lm.shuttle()); tween(FF, { alpha: 0.85 }, 1600); }
    else tween(FF, { alpha: 0 }, 1400).then(() => { if (FF.alpha < 0.05) FF.clear(); });
  }
  async function story() {
    const Q = I.QUESTIONS[st.cls], Lm = S.loom;
    for (let ch = 0; ch < 4; ch++) {
      st.curCh = ch; Lm.chapter = ch; hudCh(ch);
      if (ch === I.AMBER_CHAPTER) fireflyPreview(true);
      const [q0, f1, f2] = Q[ch].map((t) => fill(t));
      const a1 = await weaveAsk(q0, ch, 0); record(ch, a1); await ensureRows();
      const len = a1.text.length;
      if (len >= 150 && ch !== I.AMBER_CHAPTER) {
        fireflyPreview(true);
        const extra = await amberSmall();
        if (extra) { st.amberExtra.push({ ch, q: I.AMBER_SMALL, a: extra }); st.summaries[I.AMBER_CHAPTER] = null; await ensureRows(); }
        fireflyPreview(false);
      } else if (len < 40) {
        const a2 = await weaveAsk(f1, ch, 1); record(ch, a2); await ensureRows();
        if (a2.text.length < 40) { const a3 = await weaveAsk(f2, ch, 2); record(ch, a3); await ensureRows(); }
      } else if (len < 150) {
        const a2 = await weaveAsk(f1, ch, 1); record(ch, a2); await ensureRows();
      }
      if (ch === I.AMBER_CHAPTER) fireflyPreview(false);
      if (ch < 3) { Lm.addLine(); await wait(1300); }
    }
  }

  /* ---------- 요약 ---------- */
  function chapterText(ch) { const a = st.answers[ch].map((x) => x.a); if (ch === I.AMBER_CHAPTER) st.amberExtra.forEach((x) => a.push(x.a)); return a.filter(Boolean).join('\n'); }
  function excerpt(t) { const s = t.replace(/\s+/g, ' ').trim(), m = s.match(/^.{6,}?[.!?。…](?=\s|$)/); let x = m ? m[0] : s; if (x.length > 48) x = x.slice(0, 46).trim() + '…'; return x; }
  function summaryOf(ch) { if (st.summaries[ch]) return st.summaries[ch]; const t = chapterText(ch); return t ? `“${excerpt(t)}”` : null; }
  let aiBusy = false;
  async function aiSummaries() { // claude.ai 아티팩트로 열면 Claude가 2인칭 요약을 씀. 로컬에서는 원문 첫 문장
    const cl = window.claude; if (aiBusy || !cl || typeof cl.complete !== 'function') return;
    aiBusy = true;
    try {
      const parts = [0, 1, 2, 3].map((ch) => `${I.CHAPTERS[ch]}: ${chapterText(ch) || '(없음)'}`).join('\n');
      const out = await cl.complete(`다음은 '${st.me.name}'이(가) '${st.them.name}'(${st.rel})과의 관계에 대해 장별로 쓴 글이다. 장마다 2인칭("당신과 ${st.them.name}은…")으로, 판단하지 말고 담담한 한 문장(40자 안팎)으로 요약하라. 글이 없는 장은 null. JSON 배열 4개만 출력.\n\n${parts}`);
      const arr = JSON.parse(String(out).match(/\[[\s\S]*\]/)[0]);
      arr.forEach((s, i) => { if (typeof s === 'string' && s.trim()) st.summaries[i] = s.trim(); });
      if (st.view === 'summary') renderSummary(); if (st.panelCh >= 0) renderPanel();
    } catch (e) { /* 원문 첫 문장으로 둠 */ }
    aiBusy = false;
  }

  /* ---------- 07 실뭉치 · 보조 옵션 ---------- */
  function toggleMenu() {
    if (E.menu.classList.contains('on')) return closeMenu();
    const r = E.skein.getBoundingClientRect();
    if (!S.mobile) E.menu.style.right = Math.max(12, innerWidth - r.right - 6) + 'px';
    E.menu.style.bottom = innerHeight - r.top + 14 + 'px';
    E.menu.classList.add('on'); E.skein.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() { E.menu.classList.remove('on'); E.skein.setAttribute('aria-expanded', 'false'); }
  E.skein.addEventListener('click', (e) => { e.stopPropagation(); closeSheet(); toggleMenu(); });
  E.menu.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(); openSheet(b.dataset.opt); });
  document.addEventListener('click', (e) => {
    if (!E.menu.contains(e.target) && !E.skein.contains(e.target)) closeMenu();
    if (!E.sheet.hidden && !E.sheet.contains(e.target) && !E.menu.contains(e.target) && !E.skein.contains(e.target)) closeSheet();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); closeSheet(); if (!E.panel.hidden) closePanel(); } });
  function closeSheet() { E.sheet.hidden = true; E.sheet.innerHTML = ''; }

  function patternThumb(cv, p, size = 120) {
    const d = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d'); cv.width = cv.height = size * d; g.scale(d, d);
    const cell = size / 16, f = I.PATTERNS[p].f, cols = S.loom ? S.loom.colors : { me: st.me.color, them: st.them.color };
    g.fillStyle = '#100E0C'; g.fillRect(0, 0, size, size);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) { const v = f(r, c); if (v === null) continue; g.fillStyle = v ? ((r >> 1) % 2 ? cols.them : cols.me) : c % 2 ? '#8C8273' : '#776E61'; g.fillRect(c * cell, r * cell + 0.6, cell + 0.3, cell - 0.6); }
  }
  function threadPreview(cv, hex) {
    const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 340, h = 30, g = cv.getContext('2d'); cv.width = w * d; cv.height = h * d; g.scale(d, d);
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    for (let f = 0; f < 6; f++) { g.strokeStyle = U.shade(hex, ((f % 3) - 1) * 0.07); g.globalAlpha = 0.85; g.lineWidth = 1.1; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h / 2 + Math.sin(x * 0.024 + f * 1.05) * 3 + Math.sin(x * 0.01 + S.t) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  function openSheet(kind) {
    const sh = E.sheet, Lm = S.loom; sh.hidden = false; const ch = Math.max(0, st.curCh);
    const head = (t, s) => `<button class="x" aria-label="닫기">×</button><h3>${t}</h3>${s ? `<p class="sub">${s}</p>` : ''}`;
    if (kind === 'alt') {
      const alts = I.ALT_QUESTIONS[ch].map((t) => fill(t));
      sh.innerHTML = head('다른 질문', `${pad(ch + 1, 2)} ${I.CHAPTERS[ch]} · 대체 질문`) + alts.map((t) => `<button class="alt">${esc(t)}</button>`).join('') + '<p class="fine">고르면 빛이 기존 질문을 거두고 새 질문을 건네요.</p>';
      sh.querySelectorAll('.alt').forEach((b, i) => b.addEventListener('click', async () => {
        closeSheet(); E.question.classList.add('out'); await wait(500);
        await showQuestion(alts[i], { amber: E.question.classList.contains('amber') }); E.answer.focus({ preventScroll: true });
      }));
    } else if (kind === 'sofar') {
      sh.innerHTML = head('지금까지', '누르면 천에서 그 장이 시작된 자리를 가리켜요') + [0, 1, 2, 3].map((c) => { const s = summaryOf(c); return `<button class="sofar ${s ? '' : 'empty'}" data-ch="${c}"><b>${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}</b><span>${s ? esc(s) : '아직 들려주지 않았어요'}</span></button>`; }).join('');
      sh.querySelectorAll('.sofar:not(.empty)').forEach((b) => b.addEventListener('click', () => {
        const c = +b.dataset.ch, row = Lm.rows.find((r) => r.ch === c && r.o !== 'line'); if (!row) return;
        Lm.notes.push({ r: row.i, c: Math.floor(Lm.nW / 2), word: I.CHAPTER_SHORT[c], name: '여기부터', col: '#E9C77B', t0: S.t }); if (Lm.notes.length > 4) Lm.notes.shift();
      }));
    } else if (kind === 'color') {
      let who = 'me', sel = Lm.colors.me, selName = st.me.colorName;
      sh.innerHTML = head('실 색', '지금 짜이는 단부터 바뀌어요') + `<div class="tabs"><button data-w="me" aria-pressed="true">${esc(st.me.name)}의 실</button><button data-w="them" aria-pressed="false">${esc(st.them.name)}의 실</button></div>
        <p class="lab">이음 팔레트</p><div class="sw">${I.PALETTE.map((p, i) => `<button data-i="${i}" title="${p.name}" aria-label="${p.name}" style="background:${U.tone(p.hex)};color:${U.tone(p.hex)}"></button>`).join('')}</div>
        <p class="lab">직접 고르기</p><canvas class="pick" height="110"></canvas><canvas class="pv"></canvas><div class="row"><button class="pill solid apply">적용</button></div>`;
      const pk = sh.querySelector('.pick'), pv = sh.querySelector('.pv');
      const drawPick = () => { const d = Math.min(2, devicePixelRatio || 1), w = pk.clientWidth, h = 110, g = pk.getContext('2d'); pk.width = w * d; pk.height = h * d; g.scale(d, d); for (let x = 0; x < w; x += 2) for (let y = 0; y < h; y += 2) { g.fillStyle = U.hslToHex((x / w) * 360, 0.5, 0.78 - (y / h) * 0.34); g.fillRect(x, y, 2, 2); } };
      const sync = () => { sh.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === who)); sh.querySelectorAll('.sw button').forEach((b) => b.setAttribute('aria-pressed', U.tone(I.PALETTE[b.dataset.i].hex) === sel)); threadPreview(pv, sel); };
      sh.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { who = b.dataset.w; sel = Lm.colors[who]; selName = st[who].colorName; sync(); }));
      sh.querySelectorAll('.sw button').forEach((b) => b.addEventListener('click', () => { const p = I.PALETTE[b.dataset.i]; sel = U.tone(p.hex); selName = p.name; sync(); }));
      const at = (e) => { const r = pk.getBoundingClientRect(), x = U.clamp((e.clientX - r.left) / r.width), y = U.clamp((e.clientY - r.top) / r.height); sel = U.hslToHex(x * 360, 0.5, 0.78 - y * 0.34); selName = '고른 빛'; sync(); };
      pk.addEventListener('pointerdown', (e) => { pk.setPointerCapture(e.pointerId); at(e); pk.onpointermove = at; });
      pk.addEventListener('pointerup', () => (pk.onpointermove = null));
      sh.querySelector('.apply').addEventListener('click', () => {
        Lm.colors[who] = sel; st[who].color = sel; st[who].colorName = selName; const th = st[who].th; if (th) dyeTo(th, sel, 1400);
        hudMeta(); closeSheet(); toast(`${st[who].name}의 실을 바꿨어요`);
      });
      requestAnimationFrame(() => { drawPick(); sync(); });
    } else if (kind === 'pattern') {
      let sel = Lm.pattern;
      sh.innerHTML = head('무늬', '바탕 조직 · 테두리가 지금 무늬') + `<div class="pats">${I.PATTERNS.map((p, i) => `<button data-i="${i}" aria-pressed="${i === sel}"><canvas></canvas>${p.name}</button>`).join('')}</div><div class="row"><button class="pill solid apply">적용</button></div>`;
      sh.querySelectorAll('.pats button').forEach((b) => { patternThumb(b.querySelector('canvas'), +b.dataset.i); b.addEventListener('click', () => { sel = +b.dataset.i; sh.querySelectorAll('.pats button').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.i === sel)); }); });
      sh.querySelector('.apply').addEventListener('click', () => { Lm.pattern = sel; closeSheet(); toast(`지금부터 ${I.PATTERNS[sel].name}으로 짜요`); });
    }
    sh.querySelector('.x').addEventListener('click', closeSheet);
  }

  /* ---------- 08 마주하기 — 전시된 한 점의 직물 ---------- */
  let P = null, base = { x: 0, y: 0, w: 0, h: 0 }, rx = 0, ry = 0, hot = -1;
  function pieceCenter() {
    if (S.mobile) return [S.W / 2, S.VH * 0.27];
    if (st.panelCh >= 0) return [S.W * 0.33, S.VH * 0.46];
    if (st.view === 'summary') return [S.W * 0.62, S.VH * 0.45];
    return [S.W * 0.5, S.VH * 0.42];
  }
  function layoutPiece() {
    if (!P) return;
    const mob = S.mobile, maxH = mob ? S.VH * 0.36 : S.VH * 0.62, maxW = mob ? S.W * 0.56 : S.W * 0.28;
    const aspect = Math.min(P.ph / P.pw, 2.4); let h = maxH, w = h / aspect; if (w > maxW) { w = maxW; h = w * aspect; }
    const [cx, cy] = pieceCenter(); base = { x: cx - w / 2, y: cy - h / 2, w, h };
    Object.assign(E.pieceTilt.style, { left: base.x + 'px', top: base.y + 'px', width: w + 'px', height: h + 'px' });
    Object.assign(E.pieceShadow.style, { left: cx - w * 0.9 + 'px', top: base.y + h + 26 + 'px', width: w * 1.8 + 'px' });
    layoutAnnots();
  }
  const pieceRect = () => ({ x: base.x, y: base.y, w: base.w, h: base.h });
  function buildPiece() {
    P = I.renderPiece(S.loom, st.coats);
    E.piece.width = P.canvas.width; E.piece.height = P.canvas.height; E.piece.getContext('2d').drawImage(P.canvas, 0, 0);
    layoutPiece();
  }
  function layoutAnnots() {
    if (!P) return;
    if (!E.annots.children.length) {
      E.annots.innerHTML = [0, 1, 2, 3].map((c) => P.ranges[c] ? `<button data-ch="${c}" class="${c === I.AMBER_CHAPTER ? 'amber' : ''}"><span>${pad(c + 1, 2)}</span><b>${I.CHAPTERS[c]}</b></button>` : '').join('');
      E.annots.querySelectorAll('button').forEach((b) => { b.addEventListener('click', () => openPanel(+b.dataset.ch)); b.addEventListener('pointerenter', () => setHot(+b.dataset.ch)); b.addEventListener('pointerleave', () => setHot(-1)); });
    }
    E.annots.querySelectorAll('button').forEach((b) => {
      const c = +b.dataset.ch, [a, z] = P.ranges[c], y = base.y + base.h * (a + z) / 2;
      b.style.left = base.x + base.w + 10 + 'px'; b.style.top = y - 14 + 'px'; b.style.setProperty('--len', (S.mobile ? 18 : 44) + 'px');
    });
  }
  function setHot(ch) {
    hot = ch; if (!P) return;
    E.annots.querySelectorAll('button').forEach((b) => b.classList.toggle('hot', +b.dataset.ch === ch || +b.dataset.ch === st.panelCh));
    const c = ch >= 0 ? ch : st.panelCh;
    if (c >= 0 && P.ranges[c]) { const [a, z] = P.ranges[c]; E.pieceHi.style.top = a * 100 + '%'; E.pieceHi.style.height = (z - a) * 100 + '%'; E.pieceHi.classList.add('on'); } else E.pieceHi.classList.remove('on');
    const amberHot = c === I.AMBER_CHAPTER && FF.warm < 0.5;
    tween(FF, { gather: amberHot ? 1 : 0, sync: amberHot ? 1 : 0 }, 900);
  }
  const chAt = (e) => { const r = E.pieceTilt.getBoundingClientRect(), f = (e.clientY - r.top) / r.height; for (let c = 0; c < 4; c++) { const g = P && P.ranges[c]; if (g && f >= g[0] - 0.01 && f <= g[1] + 0.01) return c; } return -1; };
  E.pieceTilt.addEventListener('pointermove', (e) => { const c = chAt(e); if (c !== hot) setHot(c); });
  E.pieceTilt.addEventListener('pointerleave', () => setHot(-1));
  E.pieceTilt.addEventListener('click', (e) => { const c = chAt(e); if (c >= 0) openPanel(c); });

  async function facing() {
    closeBar(); hideQ(); hudCh(-1); st.curCh = -1;
    const Lm = S.loom;
    await wait(500);
    // ① 카메라가 물러나며 베틀과 실이 어둠으로 잠기고, 천 한 점만 남음
    tween(Lm, { alpha: 0 }, 1500); for (const t of S.threads) tween(t, { alpha: 0, labelAlpha: 0 }, 1400);
    tween(S.atmo, { focus: 1, k: 0.85 }, 2400);
    buildPiece(); E.pieceStage.hidden = false; await nextFrame(); E.pieceStage.classList.add('in');
    await wait(1600);
    // ② 관계조율사의 빛이 천 둘레를 한 바퀴 돌고, 지나간 뒤 조명이 켜짐
    S.orbit.rect = pieceRect; S.orbit.u = 0; tween(E.pieceTilt.style, {}, 0);
    setTimeout(() => E.pieceTilt.style.setProperty('--lit', '1'), 900 * SP);
    await tween(S.orbit, { u: 1 }, 2100, 'inOut'); S.orbit.u = -1;
    S.threads.length = 0;
    // ③ 아쉬움 구간 주변에 반딧불이
    if (P.amber.length) {
      const [a, z] = P.amber[0];
      FF.region = amberRegion(a, z);
      FF.clear(); FF.warm = FF.land = FF.sync = FF.gather = 0; FF.spawn(S.mobile ? 8 : 13); tween(FF, { alpha: 1 }, 2200);
    }
    E.annots.querySelectorAll('button').forEach((b, i) => setTimeout(() => b.classList.add('on'), (300 + i * 160) * SP));
    aiSummaries();
    await wait(900); showHint();
    titleAsk();
    if (DEMO) setTimeout(() => openPanel(I.AMBER_CHAPTER), FAST ? 3500 : 5000);
  }
  function showHint() {
    if (st.hinted || !P || !P.amber.length) return; st.hinted = true;
    const [a, z] = P.amber[0], y = base.y + base.h * (a + z) / 2;
    E.hint.textContent = S.mobile ? '빛나는 곳을 눌러 보세요' : '빛나는 곳을 눌러 보세요 →';
    E.hint.classList.remove('hidden');
    const w = E.hint.offsetWidth;
    if (S.mobile) { E.hint.style.left = S.W / 2 - w / 2 + 'px'; E.hint.style.top = base.y + base.h + 16 + 'px'; }
    else { E.hint.style.left = base.x - w - 40 + 'px'; E.hint.style.top = y - 8 + 'px'; }
    setTimeout(() => E.hint.classList.add('hidden'), 8000);
  }
  async function titleAsk() {
    if (st.title || st.asking) return; st.asking = true;
    const r = await ask(C.askTitle, { demo: `${st.them.name}${wa(st.them.name)} 나`, target: () => [base.x + base.w / 2, base.y + base.h * 0.5] });
    st.asking = false;
    st.title = r.text || `${st.them.name}${wa(st.them.name)} 나`;
    closeBar(); hideQ(); showSummary();
  }

  // 돌아보기 패널
  function openPanel(ch) {
    if (!P) return;
    E.hint.classList.add('hidden'); st.panelCh = ch;
    if (!E.bar.classList.contains('hidden')) { closeBar(); hideQ(); }
    E.summary.hidden = true; E.panel.hidden = false; renderPanel(); layoutPiece(); setHot(ch);
    if (DEMO && !st.added[ch]) setTimeout(() => { const i = E.panel.querySelector('input'); if (i) { i.value = '다음엔 내가 먼저 연락하고 싶어요'; E.panel.querySelector('form').requestSubmit(); } }, 2400);
  }
  function renderPanel() {
    const ch = st.panelCh, text = chapterText(ch), amber = ch === I.AMBER_CHAPTER;
    E.panel.innerHTML = `<button class="x" aria-label="닫기">×</button>
      <p class="k">Chapter ${pad(ch + 1, 2)} / 04${amber ? ' · Amber' : ''}</p>
      <h2>${I.CHAPTERS[ch]}</h2>
      <nav>${[0, 1, 2, 3].map((c) => `<button data-ch="${c}" class="${c === I.AMBER_CHAPTER ? 'amber' : ''}" aria-current="${c === ch}">${I.CHAPTER_SHORT[c]}</button>`).join('')}</nav>
      <p class="cap">그때 당신이 들려준 이야기</p>
      <blockquote class="${amber ? '' : 'calm'}">${text ? esc(text) : '이 장에서는 아직 들려준 이야기가 없어요.'}</blockquote>
      ${st.summaries[ch] ? `<p class="sum">${esc(st.summaries[ch])}</p>` : ''}
      ${st.added[ch] ? `<p class="added">+ ${esc(st.added[ch])}</p>` : text ? `<p class="ask">${C.askMore}</p><form><input type="text" aria-label="${C.askMore}" maxlength="80" enterkeyhint="send"><button aria-label="덧붙이기">→</button></form>` : ''}`;
    E.panel.querySelector('.x').addEventListener('click', closePanel);
    E.panel.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => { st.panelCh = +b.dataset.ch; renderPanel(); setHot(st.panelCh); }));
    const f = E.panel.querySelector('form');
    if (f) {
      const inp = f.querySelector('input'); if (matchMedia('(pointer: fine)').matches) inp.focus({ preventScroll: true });
      f.addEventListener('submit', (e) => { e.preventDefault(); setTimeout(() => { const v = inp.value.trim(); if (v) addHeart(ch, v, inp); }, 0); });
    }
  }
  // 한 코 더하기 — 글자가 그 구간으로 흘러가 금빛 두 단이 짜이고, 반딧불이는 따뜻한 빛으로 내려앉음
  async function addHeart(ch, v, inp) {
    const [a, z] = P.ranges[ch];
    vanishText(v, inp, (u) => [base.x + base.w * (0.15 + u * 0.7), base.y + base.h * z], null, '#F3D892');
    st.added[ch] = v; st.coats[ch] = true; renderPanel();
    await wait(1300);
    buildPiece(); setHot(ch);
    if (ch === I.AMBER_CHAPTER && P.amber.length) { const [aa, zz] = P.amber[0]; FF.region = amberRegion(aa, zz); tween(FF, { warm: 1, land: 1, sync: 0, gather: 0 }, 2600); }
    toast('그 구간에 금빛 실 두 단이 더해졌어요');
    await wait(2000); if (st.panelCh === ch) closePanel();
  }
  function closePanel() {
    E.panel.hidden = true; st.panelCh = -1; setHot(-1);
    if (st.title) showSummary(); else { layoutPiece(); titleAsk(); }
  }
  function showSummary() { st.view = 'summary'; E.summary.hidden = false; renderSummary(); layoutPiece(); }
  function renderSummary() {
    const lines = [0, 1, 2, 3].map((c) => ({ c, s: summaryOf(c) })).filter((x) => x.s), d = new Date();
    const motifs = [...st.motifs].slice(0, 6).join(' · ');
    E.summary.innerHTML = `<p class="k">IEUM · ${d.getFullYear()}.${pad(d.getMonth() + 1, 2)}.${pad(d.getDate(), 2)} · ${esc(I.REL_NAME[st.cls])}</p>
      <h2>${esc(st.title)}</h2>
      <p class="tone"><i style="color:${st.me.color};background:${st.me.color}"></i>${esc(st.me.name)} · ${esc(st.me.colorName)} &nbsp;×&nbsp; <i style="color:${st.them.color};background:${st.them.color}"></i>${esc(st.them.name)} · ${esc(st.them.colorName)}${motifs ? `<br>무늬 — ${esc(motifs)}` : ''}</p>
      <dl>${lines.map(({ c, s }) => `<dt class="${c === I.AMBER_CHAPTER ? 'amber' : ''}">${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}</dt><dd data-ch="${c}">${esc(s)}${st.added[c] ? `<em>+ ${esc(st.added[c])}</em>` : ''}</dd>`).join('')}</dl>
      <div class="acts"><button class="pill solid keep">간직하기</button><button class="link again">처음부터 다시 엮기</button></div>`;
    E.summary.querySelectorAll('dd').forEach((dd) => dd.addEventListener('click', () => openPanel(+dd.dataset.ch)));
    E.summary.querySelector('.keep').addEventListener('click', keep);
    E.summary.querySelector('.again').addEventListener('click', () => location.reload());
  }

  // 간직하기 · 천 이미지와 요약, 덧붙인 한 줄만 담은 카드 (원문은 담지 않음)
  function wrapText(g, text, x, y, mw, lh) { let line = ''; for (const ch of text) { if (g.measureText(line + ch).width > mw && line) { g.fillText(line, x, y); y += lh; line = ch === ' ' ? '' : ch; } else line += ch; } if (line) { g.fillText(line, x, y); y += lh; } return y; }
  async function keep() {
    const Wc = 1080, Hc = 1350, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc; const g = cv.getContext('2d');
    g.fillStyle = '#0B0A09'; g.fillRect(0, 0, Wc, Hc);
    const rg = g.createRadialGradient(300, 260, 0, 300, 260, 900); rg.addColorStop(0, 'rgba(156,74,36,.32)'); rg.addColorStop(1, 'rgba(156,74,36,0)'); g.fillStyle = rg; g.fillRect(0, 0, Wc, Hc);
    const rb = g.createRadialGradient(980, 1250, 0, 980, 1250, 900); rb.addColorStop(0, 'rgba(34,64,106,.35)'); rb.addColorStop(1, 'rgba(34,64,106,0)'); g.fillStyle = rb; g.fillRect(0, 0, Wc, Hc);
    g.fillStyle = '#EDE6D8'; g.font = '300 34px "Noto Serif KR", serif'; g.fillText('I E U M', 80, 110);
    g.fillStyle = 'rgba(237,230,216,.5)'; g.font = '400 15px "IBM Plex Mono", monospace'; g.fillText('RELATIONSHIP LOOM · 한 사람과의 관계가, 한 장의 직조물이 됩니다', 80, 146);
    const aspect = Math.min(P.ph / P.pw, 2.4), ch = 860, cw = Math.min(460, ch / aspect), cx = 80, cy = 220, chh = cw * aspect;
    g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 60; g.shadowOffsetY = 30; g.fillStyle = '#000'; g.fillRect(cx, cy, cw, chh); g.restore();
    g.drawImage(P.canvas, cx, cy, cw, chh);
    const tx = cx + cw + 60, tw = Wc - tx - 70; let y = cy + 30;
    g.fillStyle = '#EDE6D8'; g.font = '300 46px "Noto Serif KR", serif'; y = wrapText(g, st.title, tx, y + 20, tw, 58);
    g.fillStyle = 'rgba(237,230,216,.6)'; g.font = '400 16px "IBM Plex Mono", monospace'; y = wrapText(g, `${st.me.name} · ${st.me.colorName}  ×  ${st.them.name} · ${st.them.colorName}`, tx, y + 10, tw, 26);
    if (st.motifs.size) y = wrapText(g, '무늬 — ' + [...st.motifs].slice(0, 6).join(' · '), tx, y + 2, tw, 26);
    y += 30;
    for (let c = 0; c < 4; c++) {
      const s = summaryOf(c); if (!s) continue;
      g.fillStyle = c === I.AMBER_CHAPTER ? '#FFC27A' : 'rgba(237,230,216,.5)'; g.font = '500 15px "IBM Plex Mono", monospace'; g.fillText(`${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}`, tx, y); y += 30;
      g.fillStyle = '#EDE6D8'; g.font = '300 22px "Noto Serif KR", serif'; y = wrapText(g, s, tx, y, tw, 34);
      if (st.added[c]) { g.fillStyle = '#F3D892'; y = wrapText(g, '+ ' + st.added[c], tx, y, tw, 34); }
      y += 22;
    }
    const d = new Date(); g.fillStyle = 'rgba(237,230,216,.45)'; g.font = '400 15px "IBM Plex Mono", monospace';
    g.fillText(`${d.getFullYear()}.${pad(d.getMonth() + 1, 2)}.${pad(d.getDate(), 2)} · ${P.rows} ROWS`, 80, Hc - 70);
    try { const list = JSON.parse(localStorage.getItem('ieum.keep') || '[]'); list.unshift({ title: st.title, me: st.me.name, them: st.them.name, at: d.toISOString(), summaries: [0, 1, 2, 3].map(summaryOf), added: st.added }); localStorage.setItem('ieum.keep', JSON.stringify(list.slice(0, 20))); } catch (e) {}
    cv.toBlob((b) => {
      if (!b) return toast('이미지를 만들지 못했어요');
      const url = URL.createObjectURL(b);
      // 내려받기가 막힌 환경(claude.ai 아티팩트 등)에서도 간직할 수 있게 카드를 화면에 띄움
      showKeep(url);
      try { const a = document.createElement('a'); a.href = url; a.download = `IEUM-${st.title.replace(/[\\/:*?"<>|]/g, '')}.png`; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
    }, 'image/png');
  }
  function showKeep(url) {
    let ov = document.getElementById('keepView');
    if (!ov) { ov = document.createElement('div'); ov.id = 'keepView'; document.body.appendChild(ov); ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.x')) ov.hidden = true; }); }
    ov.hidden = false;
    ov.innerHTML = `<figure><img src="${url}" alt="간직한 천 카드"><figcaption>${S.mobile ? '이미지를 길게 눌러 저장하세요' : '이미지를 우클릭해 저장하세요'}</figcaption><button class="x pill" aria-label="닫기">닫기</button></figure>`;
  }
  function toast(m) { E.toast.textContent = m; E.toast.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => E.toast.classList.remove('on'), 2600); }

  /* ---------- 매 프레임: 천의 기울기 · 조명 · HUD ---------- */
  S.onFrame = (dt) => {
    if (S.loom && ++hudTick % 8 === 0) {
      const Lm = S.loom, n = Lm.rows.length - 1;
      E.hudRow.innerHTML = `ROW <i>${pad(n)}</i> · ${I.PATTERNS[Lm.pattern].name} · ${Lm.speed > 1 ? '<i>weaving</i>' : 'idle'}`;
    }
    if (P && !E.pieceStage.hidden) {
      const m = S.mouse, cx = base.x + base.w / 2, cy = base.y + base.h / 2, has = m.x > -999;
      const tx = has ? ((m.y - cy) / S.VH) * -8 : Math.sin(S.t * 0.35) * 2, ty = has ? ((m.x - cx) / S.W) * 12 : Math.cos(S.t * 0.28) * 3;
      const k = 1 - Math.exp(-dt * 3); rx += (tx - rx) * k; ry += (ty - ry) * k;
      E.pieceTilt.style.setProperty('--rx', rx.toFixed(2) + 'deg'); E.pieceTilt.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      E.pieceTilt.style.setProperty('--lx', (50 + ry * 5).toFixed(1) + '%'); E.pieceTilt.style.setProperty('--ly', (-8 - rx * 5).toFixed(1) + '%');
    }
  };

  /* ---------- 데모 (?demo · ?demo=fast) ---------- */
  async function demoType(text) {
    if (!text) text = '';
    await wait(FAST ? 250 : 700);
    for (const ch of text) { E.answer.value += ch; E.answer.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: ch })); await wait(FAST ? 22 : 55 + Math.random() * 50); }
    await wait(FAST ? 200 : 500); E.bar.requestSubmit();
  }

  /* ---------- 키보드 · 크기 변화 ---------- */
  const syncKb = () => { document.body.classList.toggle('kb', S.kb > 0); layoutPiece(); };
  addEventListener('resize', syncKb); if (window.visualViewport) visualViewport.addEventListener('resize', syncKb);

  /* ---------- 시작 ---------- */
  E.hud.classList.add('off');
  (async function run() {
    await opening();
    await intro();
    await myThread();
    await theirThread();
    await story();
    await facing();
  })();
})();
