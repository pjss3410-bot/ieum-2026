/* IEUM 이음 — 흐름: 01 오프닝 → 02 소개 → 03 나의 실 → 04 그 사람 → 05 이야기(직조) → 08 마주하기 */
(function () {
  const I = window.IEUM, S = I.scene, U = I.util, C = I.COPY, LT = I.light, FF = I.fireflies;
  const $ = (s) => document.querySelector(s);
  const E = {
    pct: $('#pct'), logoMark: $('#logoMark'), logoWord: $('#logoWord'), introText: $('#introText'), introLine: $('#introLine'),
    qbox: $('#qbox'), question: $('#question'), qsmall: $('#qsmall'), bar: $('#bar'), answer: $('#answer'), skein: $('#skein'), mic: $('#mic'), notice: $('#notice'),
    menu: $('#skeinMenu'), sheet: $('#sheet'), panel: $('#panel'), summary: $('#summary'), hint: $('#hint'), toast: $('#toast'),
    lblMe: $('#lblMe'), lblThem: $('#lblThem'), hud: $('#hud'), hudCh: $('#hudCh'), hudMeta: $('#hudMeta'), hudRow: $('#hudRow'),
    pieceStage: $('#pieceStage'), pieceTilt: $('#pieceTilt'), piece: $('#piece'), pieceHi: $('#pieceHi'), pieceShadow: $('#pieceShadow'), annots: $('#annots'), play: $('#play'), cloth: $('#cloth'), clothTip: $('#clothTip'), marks: $('#marks'),
  };
  const tween = I.tween, wait = I.wait, SP = I.RM ? 0.35 : 1;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n, k = 4) => String(n).padStart(k, '0');
  const params = new URLSearchParams(location.search), DEMO = params.has('demo'); let FAST = params.get('demo') === 'fast';
  const AGAIN = (() => { try { const a = sessionStorage.getItem('ieum.again') === '1'; sessionStorage.removeItem('ieum.again'); return a; } catch (_) { return false; } })(); // '다시 엮기'로 다시 열린 바로 그 한 번만 소개 문장을 건너뜀 (새로고침하면 처음처럼)

  const st = {
    me: { name: '', color: '#D9D0C0', colorName: '' }, them: { name: '', color: '#BDB4A6', colorName: '' },
    rel: '', cls: 'common', answers: [[], [], [], []], amberExtra: [], added: {}, coats: {}, summaries: [null, null, null, null],
    motifs: new Set(), place: null, title: '', curQ: '', curCh: -1, view: '', panelCh: -1, hinted: false,
  };

  /* ---------- 한국어 조사 ---------- */
  function jong(w) { const ch = (w || '').trim().slice(-1); if (!ch) return false; const c = ch.charCodeAt(0); if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 > 0; return /[0136789lmnr]$/i.test(ch); }
  function fill(t, name = st.them.call || st.them.name) {
    const j = jong(name), m = { '을(를)': j ? '을' : '를', '이(가)': j ? '이' : '가', '은(는)': j ? '은' : '는', '과(와)': j ? '과' : '와' };
    return t.replace(/OO(을\(를\)|이\(가\)|은\(는\)|과\(와\))/g, (x, p) => name + m[p]).replace(/OO/g, name);
  }
  /* ---------- 호칭과 높임 (00 · 07): 관계의 윗사람에게는 이음이 쓰는 말만 높임. 사용자가 쓴 답의 말투는 그대로 ---------- */
  const FAM_UP = /^(외?할머니|외?할아버지|엄마|아빠|어머니|아버지|어머님|아버님|시어머니|시아버지|장인|장모|큰아버지|작은아버지|큰어머니|작은어머니|큰엄마|작은엄마|이모부?|고모부?|외?삼촌|숙모|숙부)/;
  const OUT_UP = /(선생님?|교수님?|스승님?|은사님?|선배님?|사수님?|상사님?|팀장님?|부장님?|과장님?|차장님?|실장님?|대표님?|원장님?|사장님?|이사님?|목사님?|신부님?|스님|코치님?|감독님?|멘토님?|박사님?)$/;
  const REL_FAM = /엄마|아빠|어머|아버|할머|할아|부모|이모|고모|삼촌|장인|장모|시어|시아|숙모|숙부/, REL_OUT = /선생|교수|스승|은사|선배|사수|상사|팀장|부장|과장|차장|실장|대표|원장|사장|이사|목사|신부|스님|코치|감독|멘토|박사/;
  const REL_NOT = /친구|동기|동창|후배|동생|연인|애인|남자\s?친구|여자\s?친구|남친|여친|남편|아내|배우자|와이프|부인|형제|자매|남매|언니|오빠|누나|형(?!님)|조카|아들|딸|손주|썸/;
  function honorOf(name, rel = '') {
    let h = FAM_UP.test(name) ? 'fam' : OUT_UP.test(name) ? 'out' : null; // 처음 부른 호칭으로 먼저 정하고
    if (rel) { if (REL_FAM.test(rel)) h = h || 'fam'; else if (REL_OUT.test(rel)) h = 'out'; else if (REL_NOT.test(rel)) h = null; } // '친구 같은 엄마'처럼 섞여도 윗사람 말이 먼저 // 관계 답으로 확정
    return h;
  }
  function callName(name, h, rel = '') {
    if (h !== 'out') return name; // 가족 윗사람은 부른 그대로, '님' 없이
    if (/님$/.test(name)) return name;
    const t = name.match(OUT_UP); if (t) return name.replace(/(선생|교수|스승|은사|선배|사수|상사|팀장|부장|과장|차장|실장|대표|원장|사장|이사|목사|신부|코치|감독|멘토|박사)$/, '$1님');
    const given = /^[가-힣]{3}$/.test(name) ? name.slice(1) : name, rt = (rel.match(REL_OUT) || [])[0]; // 이름만 쓰면 '민호 님', 관계가 함께 있으면 '민호 선배님'
    return rt && rt !== '선생' ? `${given} ${rt}님` : rt === '선생' ? `${given} 선생님` : `${given} 님`;
  }
  function setHonor(rel) { st.hon = honorOf(st.them.name, rel); st.them.call = callName(st.them.name, st.hon, rel); }
  // 기본 질문 → 높임 질문 (07 대조표 + 같은 원칙으로 나머지)
  const HON = {
    '그때 OO은(는) 어떤 표정이었나요?': '그때 OO은(는) 어떤 표정이셨나요?',
    'OO이(가) 당신을 위해 해 준 일 중 오래 남은 것이 있나요?': 'OO이(가) 당신을 위해 해 주신 일 중 오래 남은 것이 있나요?',
    '그때 고맙다고 말했나요?': '그때 고맙다고 말씀드렸나요?',
    'OO에게 조금 더 잘할 걸 하고 떠오르는 순간이 있나요?': 'OO께 조금 더 잘할 걸 하고 떠오르는 순간이 있나요?',
    '그 마음을 OO도 알고 있을까요?': '그 마음을 OO도 알고 계실까요?',
    'OO에게 지금 해 주고 싶은 말이 있나요?': 'OO께 지금 드리고 싶은 말이 있나요?',
    'OO에게 처음 무언가를 배운 순간이 기억나나요?': 'OO께 처음 무언가를 배운 순간이 기억나나요?',
    'OO에게 들은 말 중 지금도 기억나는 말이 있나요?': 'OO께 들은 말씀 중 지금도 기억나는 말씀이 있나요?',
    '그 말을 들은 건 어떤 상황이었나요?': '그 말씀을 들은 건 어떤 상황이었나요?',
    '그 말이 지금의 당신에게 어떻게 남아 있나요?': '그 말씀이 지금의 당신에게 어떻게 남아 있나요?',
    'OO에게 고마움을 제대로 전하지 못했던 순간이 있나요?': 'OO께 고마움을 제대로 전하지 못했던 순간이 있나요?',
    'OO이(가) 지금의 당신을 본다면 뭐라고 할 것 같나요?': 'OO이(가) 지금의 당신을 보신다면 뭐라고 하실 것 같나요?',
    '그때 OO은(는) 어떤 역할을 했나요?': '그때 OO은(는) 어떤 역할을 하셨나요?',
    'OO에게 미안했거나, 조금 더 챙길 걸 하는 순간이 있나요?': 'OO께 죄송했거나, 조금 더 챙겨 드릴 걸 하는 순간이 있나요?',
    'OO에게 배운 것이 있다면요?': 'OO께 배운 것이 있다면요?',
    '지금 OO은(는) 당신에게 어떤 동료인가요?': '지금 OO은(는) 당신에게 어떤 동료이신가요?',
    'OO에게 아직 하지 못한 말이 있나요?': 'OO께 아직 드리지 못한 말씀이 있나요?',
    'OO의 곁에 있어 주지 못했던 때가 있나요?': 'OO의 곁에 있어 드리지 못했던 때가 있나요?',
    'OO은(는) 어떤 사람인가요?\n그 사람에게 어울리는 색이 있다면 함께 들려주세요.': 'OO은(는) 어떤 분인가요?\n그분에게 어울리는 색이 있다면 함께 들려주세요.',
  };
  const hon = (t) => (st.hon ? (HON[t] || t).replace(/OO에게/g, 'OO께') : t);
  const ege = () => (st.hon ? '께' : '에게');
  // 되짚는 말(04): '~ 사람이군요' → '~ 분이군요', 동사에 '-시-'
  const honPortrait = (p) => (st.hon ? p.replace(/([가-힣]+)어 주는/g, '$1어 주시는').replace(/([가-힣]+)아 주는/g, '$1아 주시는').replace(/주는(?=[, ]|$)/g, '주시는').replace(/하는(?=[, ]|$)/g, '하시는').replace(/있는(?=[, ]|$)/g, '계신').replace(/머무는(?=[, ]|$)/g, '머무시는') : p);  function cleanName(s) {
    s = s.trim().replace(/[.!?~…]+$/, '');
    s = s.replace(/\s*(이?라고\s*(불러\s*(주세요|줘요?|주면 돼요)?|해\s*주세요|하면 돼요)|이에요|예요|입니다|이요|요)$/, '');
    s = s.replace(/^(제\s*이름은|저는|나는|전|난)\s*/, '');
    return (s || '나').slice(0, 12);
  }
  const wa = (w) => (jong(w) ? '과' : '와');

  /* ---------- 색 ---------- */
  const pal = (p) => ({ name: p.name, hex: U.tone(p.hex) });
  function moodColor(text) { for (const [re, i] of I.MOOD) if (re.test(text)) return pal(I.PALETTE[i]); return pal(I.PALETTE[U.strHash(text) % I.PALETTE.length]); }
  const hue = (hex) => U.rgbToHsl(...U.hexToRgb(hex))[0];
  const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  // 그 사람의 실 색: 답에 색 이름이나 비유가 있으면 그 색, 없으면 모습을 말한 분위기 단어로 정함.
  // 내 실과 색상 차이가 55°보다 작으면 가장 가까운 다른 색으로 옮겨, 두 실이 천에서 늘 구분되게 함
  function themColor(text, said) {
    const c = said && said.hex ? said : moodColor(text), [h, s, l] = U.rgbToHsl(...U.hexToRgb(c.hex)), [mh, ms, ml] = U.rgbToHsl(...U.hexToRgb(st.me.color)), g = s < 0.16, mg = ms < 0.16;
    if (g && mg) return Math.abs(l - ml) >= 0.22 ? c : Object.assign({}, c, { hex: U.hslToHex(h, s, ml > 0.64 ? ml - 0.26 : ml + 0.26) }); // 둘 다 무채색이면 밝기로 구분
    if (g || mg || hueDist(h, mh) >= 55) return c; // 무채색과 색은 그대로도 구분됨
    const opts = I.PALETTE.map(pal).filter((p) => hueDist(hue(p.hex), mh) >= 55).sort((a, b) => hueDist(hue(a.hex), h) - hueDist(hue(b.hex), h));
    return opts[0] || c;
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
    chars.forEach((el) => { const r = S.rect(el), last = lines[lines.length - 1]; if (!last || Math.abs(last.top - r.top) > r.height * 0.5) lines.push({ top: r.top, items: [] }); lines[lines.length - 1].items.push({ el, r }); });
    return lines;
  }
  let lightOn = false;
  // 빛이 기대고 있는 글자(또는 입력칸). 창 크기가 바뀌면 그 요소가 옮겨간 만큼 빛도 함께 옮김
  let anchorEl = null, anchorAt = null;
  function anchorTo(el) { anchorEl = el; anchorAt = S.rect(el); }
  function followAnchor() {
    if (!anchorEl || !anchorEl.isConnected) return;
    const r = S.rect(anchorEl); LT.shift(r.left - anchorAt.left, r.top - anchorAt.top); anchorAt = r;
  }
  async function lightReveal(chars) {
    const lines = lineGroups(chars); if (!lines.length) return;
    const hush = SND.swell(st.curCh === I.AMBER_CHAPTER ? 'twinkle' : 'glitter'); // 빛이 글을 짓는 동안 반짝이는 소리가 은은하게 깔렸다가, 다 지으면 부드럽게 사라짐 (03 아쉬움 장은 지금 소리 그대로)
    for (let li = 0; li < lines.length; li++) {
      const items = lines[li].items; for (const it of items) it.r = S.rect(it.el); // 줄마다 지금 자리를 다시 잼
      anchorTo(items[0].el.closest('p'));
      const a = items[0].r, b = items[items.length - 1].r, y = a.top + a.height * 0.62, x0 = a.left - 4, x1 = b.right + 8;
      if (!lightOn) { if (LT.alpha < 0.05) { LT.place(x0 - (S.mobile ? 30 : 64), y + (S.mobile ? 14 : 28)); LT.alpha = 0; } tween(LT, { alpha: 1 }, 600); lightOn = true; } // 아직 사라지는 중이면 있던 자리에서 이어감
      let k = 0; const dur = U.clamp(items.length * 92, 1200, 3500) * (FAST ? 0.6 : 1);
      await LT.write(x0, x1, y, dur, (lx) => { while (k < items.length && items[k].r.left + items[k].r.width * 0.5 <= lx + 6) items[k++].el.classList.add('on'); }, { lim: li ? [980, 7200, 15] : [760, 4600, 14], pre: a.width * 0.6, on: li < lines.length - 1, style: LT.pick('write', ['wave', 'arc', 'loop']) });
    }
    hush(); LT.wander = 0.7;
  }
  async function showQuestion(text, o = {}) {
    erasing++;
    E.qbox.style.opacity = 1; E.question.classList.remove('out');
    E.question.classList.toggle('amber', !!o.amber); tween(LT, { amber: o.amber ? 1 : 0 }, 700);
    const chars = splitText(E.question, text); st.curQ = text;
    await nextFrame(); await lightReveal(chars);
  }
  // 물음이 있던 자리 둘레를 빛이 자유롭게 떠다님
  function floatLight() {
    const q = textRect() || S.rect(E.question), b = S.rect(E.bar), cy = q.top + q.height / 2; anchorTo(E.question);
    LT.float(q.left + q.width * (S.mobile ? 0.36 : 0.26), cy, U.clamp(q.width * 0.24, S.mobile ? 70 : 170, S.mobile ? 105 : 260), // 다음 글이 시작될 왼쪽 가까이에서
      U.clamp(b.top - cy - 46, 22, S.mobile ? 60 : 105), LT.pick('float', ['infinity', 'ring', 'swing', 'stroll']));
  }
  // 답을 보냈거나 안내 문장을 다 읽는 동안, 빛은 다음 글이 시작될 왼쪽으로 천천히 건너가 기다림
  function textRect() { // 글상자가 아니라 실제 글자가 놓인 자리
    const R = [...E.question.querySelectorAll('.c')].map((c) => S.rect(c)); if (!R.length) return null;
    const left = Math.min(...R.map((r) => r.left)), right = Math.max(...R.map((r) => r.right)), top = Math.min(...R.map((r) => r.top)), bottom = Math.max(...R.map((r) => r.bottom)); return { left, top, width: right - left, height: bottom - top };
  }
  function homeLight() {
    if (!lightOn || LT.follow || I.RM) return;
    const q = textRect(); if (!q) return; anchorTo(E.question);
    LT.head(S.W / 2 - (S.mobile ? 140 : 440), q.top + q.height * 0.5 + (S.mobile ? 22 : 34)); LT.wander = 0.7;
  }
  let erasing = 0;
  let keepLight = false; // 천이 완성된 뒤에는 빛이 사라지지 않고 손끝에 머묾
  function hideQ() { E.qbox.style.opacity = 0; if (!keepLight) { tween(LT, { alpha: 0 }, 700); lightOn = false; } E.qsmall.textContent = ''; }

  /* ---------- 입력 ---------- */
  const H = { onInput: null, onSubmit: null, onMic: null, demo: null };
  // ▶ 시나리오 감상하기: 준비된 이야기가 한 글자씩 입력되며 처음부터 끝까지 이어짐. ❚❚로 멈추고, 직접 쓰기 시작하면 사라짐
  let demo = DEMO, paused = false, own = false, demoRun = 0;
  // 개발용: ?demo=fast&ring=parent → 13 둘러보기 대표 천을 홈페이지의 베틀 그대로 다시 짤 때 (그 시나리오의 이름 · 실 색 · 무늬 · 답 · 반응으로)
  const RD = (DEMO && I.RING_DATA && I.RING_DATA[new URLSearchParams(location.search).get('ring')]) || null; I.RING_DEV = RD ? 229 / (0.347 * RD.chapters.reduce((a, c) => a + c.qa.reduce((b, q) => b + q.a.length, 0), 0)) : 0; // 한 글자 ≈ 0.347단 → 약 229단(폭 1 : 길이 2.3)
  function markPlay() { const on = demo && !paused; E.bar.classList.toggle('play', !own); E.play.setAttribute('aria-label', on ? '잠시 멈추기' : demo ? '이어서 감상하기' : '시나리오 감상하기'); E.play.classList.toggle('on', on); E.play.querySelector('span').textContent = on ? '잠시 멈추기' : demo ? '이어서 감상하기' : '시나리오 감상하기'; }
  function takeOver() { if (own) return; own = true; demo = paused = false; markPlay(); }
  const beat = async (ms) => { await wait(ms); while (demo && (paused || LIB.on)) await wait(120); return demo; }; // 감상하는 동안의 박자. 멈추면 기다리고, 직접 하기 시작하면 거짓
  E.play.addEventListener('mousedown', (e) => e.preventDefault());
  E.play.addEventListener('click', () => { if (demo) paused = !paused; else { demo = true; paused = false; E.answer.blur(); if (H.onSubmit && H.demo != null) demoType(H.demo); } markPlay(); });
  const mine = () => { const had = demo; takeOver(); if (had && E.answer.value) { E.answer.value = ''; E.answer.dispatchEvent(new Event('input')); } }; // 감상하다 직접 쓰기 시작하면 준비된 글은 비움
  E.answer.addEventListener('keydown', (e) => { if (demo && e.isTrusted && !e.ctrlKey && !e.altKey && !e.metaKey && (e.key.length === 1 || e.key === 'Process' || e.key === 'Unidentified' || e.key === 'Backspace')) mine(); });
  addEventListener('pointerdown', (e) => { if (demo && e.isTrusted && st.open && !E.play.contains(e.target)) takeOver(); }, true); // 마주하기에서 손을 대면 그때부터는 직접
  markPlay();
  let lastSubmit = 0, typingT = 0, idleT = 0;
  function openBar(o = {}) {
    E.bar.classList.remove('hidden'); requestAnimationFrame(() => E.bar.classList.add('open'));
    E.bar.classList.toggle('weave', !!o.weave); E.answer.readOnly = false;
    if (!demo && (matchMedia('(pointer: fine)').matches || document.activeElement === E.answer)) E.answer.focus({ preventScroll: true });
    armIdle();
  }
  function closeBar() { E.bar.classList.add('hidden'); E.bar.classList.remove('weave', 'idle', 'typing'); E.answer.readOnly = true; E.answer.blur(); I.mic.stop(true); closeMenu(); closeSheet(); }
  function armIdle() { clearTimeout(idleT); E.bar.classList.remove('idle'); if (E.bar.classList.contains('weave') && !I.mic.on()) idleT = setTimeout(() => E.bar.classList.add('idle'), 4000); }
  E.answer.addEventListener('input', (e) => {
    if (e.isTrusted) { I.mic.stop(true); if (demo && !e.isComposing && e.data) E.answer.value = e.data; takeOver(); } // 손으로 쓰기 시작하면 그만 들음
    E.bar.classList.add('typing'); clearTimeout(typingT); typingT = setTimeout(() => E.bar.classList.remove('typing'), 1200); armIdle();
    if (H.onInput) H.onInput(E.answer.value, (e.inputType || '').startsWith('delete'));
  });
  E.bar.addEventListener('submit', (e) => {
    e.preventDefault();
    setTimeout(() => { if (performance.now() - lastSubmit < 250 || !H.onSubmit) return; lastSubmit = performance.now(); const v = E.answer.value.trim(); if (v) { I.mic.stop(true); SND.fx('send'); } H.onSubmit(v); }, 0);
  });
  // 말로 들려주기: 들은 말이 입력칸에 쌓이고, 실과 천은 글을 쓸 때와 똑같이 움직임. 천의 무늬는 다 들은 말만 읽음 (듣는 중인 말은 바뀔 수 있어서)
  let heard = '', first = true, quiet = 0;
  function hear(live, n) {
    clearTimeout(quiet); E.toast.classList.remove('on'); E.answer.value = heard + live; E.answer.scrollLeft = E.answer.scrollWidth;
    E.bar.classList.add('typing'); clearTimeout(typingT); typingT = setTimeout(() => E.bar.classList.remove('typing'), 1200); armIdle();
    if (H.onInput) H.onInput(heard, false, E.answer.value, n);
  }
  const join = (t) => { if (!heard.trim()) return t.trimStart(); return first && !/\s$/.test(heard) && !/^\s/.test(t) ? ' ' + t : t; };
  const MIC_SAY = { not_granted: '브라우저에서 마이크를 허용해 주세요', no_mic: '연결된 마이크가 없어요', retry: '마이크를 한 번 더 눌러 주세요', rate_limited: '잠시 뒤에 다시 눌러 주세요', upstream_error: '지금은 말을 듣지 못해요. 글로 들려주세요', unavailable: '이 화면에서는 글로만 들려줄 수 있어요' };
  // 마이크를 쓸 수 없는 화면에서도 아이콘은 흐리게 보이고, 누르면 글로 들려 달라고 안내함
  let micOk = null; const micCan = (ok) => { micOk = ok; E.mic.classList.toggle('off', ok === false); E.mic.setAttribute('aria-label', ok === false ? '마이크를 쓸 수 없음' : '말로 들려주기'); };
  if (!DEMO) { E.mic.hidden = false; E.bar.classList.add('mic'); setTimeout(() => { if (micOk === null) micCan(false); }, 12000); } // 답이 늦으면 우선 흐리게 두었다가, 쓸 수 있게 되면 밝힘
  if (!DEMO) I.mic.find({
    state(s, why) {
      const on = s !== 'idle'; E.mic.classList.toggle('on', s === 'listening'); E.mic.classList.toggle('wait', s === 'starting'); E.mic.setAttribute('aria-pressed', on);
      E.mic.setAttribute('aria-label', on ? '그만 듣기' : '말로 들려주기'); clearTimeout(quiet); if (s === 'listening') quiet = setTimeout(() => toast('소리가 들리지 않아요. 마이크를 확인해 주세요', true), 7000); // 듣는 동안 아무 말도 들어오지 않으면 알려 줌
      if (H.onMic) H.onMic(on); armIdle(); if (s === 'listening') E.toast.classList.remove('on');
      if (!on) { if (MIC_SAY[why]) toast(MIC_SAY[why], true); if (why === 'unavailable') micCan(false); }
    },
    partial(t) { if (!H.onSubmit || E.answer.readOnly || !t) return; const a = E.answer.value.length; t = join(t); hear(t, Math.max(0, heard.length + t.length - a)); },
    final(t) { if (!H.onSubmit || E.answer.readOnly) return; const a = E.answer.value.length; heard += join(t); first = false; hear('', Math.max(0, heard.length - a)); },
  }).then(micCan);
  E.mic.addEventListener('click', () => {
    mine(); if (I.mic.on()) I.mic.stop(); else if (!micOk) toast(micOk === null ? '마이크를 준비하고 있어요' : MIC_SAY.unavailable, true); else if (H.onSubmit && !E.answer.readOnly) { heard = E.answer.value; first = true; I.mic.start(); }
    if (matchMedia('(pointer: fine)').matches) E.answer.focus({ preventScroll: true }); // 엔터로 바로 보낼 수 있게
  });
  function shake() { E.bar.classList.remove('shake'); void E.bar.offsetWidth; E.bar.classList.add('shake'); }
  // 보낸 글자가 입자가 되어 실(천)로 흘러 들어감 (21st · Vanish Input)
  const mctx = document.createElement('canvas').getContext('2d');
  function vanishText(text, el, target, onArrive, color) {
    const r = S.rect(el), cs = getComputedStyle(el), font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    mctx.font = font; const pl = parseFloat(cs.paddingLeft) || 0, w = Math.min(r.width - pl, mctx.measureText(text).width + 6);
    I.fx.vanish(text, { x: r.left + pl, y: r.top, w, h: r.height }, font, color || '#FFE7C4', target, onArrive);
  }

  // 한 화면, 한 질문
  function ask(text, o = {}) {
    return new Promise(async (resolve) => {
      H.onInput = H.onSubmit = H.demo = null; E.answer.readOnly = true;
      await showQuestion(text, o); if (o.shown) await o.shown();
      openBar(o); if (o.start) o.start();
      let typed = false;
      H.onInput = (v, del, live, n) => { if (!typed && (live || v).trim()) { typed = true; if (o.first) o.first(); } if (o.type) o.type(v, del, n); }; // 쓰는 동안에는 질문이 그대로 남아 있음
      H.onSubmit = (v) => {
        if (!v && !o.allowEmpty) { shake(); return; }
        H.onInput = H.onSubmit = H.demo = null; if (v) { erasing++; E.question.classList.add('out'); homeLight(); } // 보내는 순간 질문이 사르르 사라짐
        if (v && o.target) vanishText(v, E.answer, o.target, o.arrive, o.color);
        E.answer.value = ''; resolve({ text: v, q: st.curQ });
      };
      H.demo = o.demo || ''; if (demo) demoType(H.demo);
    });
  }
  async function say(text, ms = 1700, o = {}) { E.answer.readOnly = true; await showQuestion(text, o); const id = erasing; setTimeout(() => { if (id === erasing) homeLight(); }, Math.min(600, ms * 0.35) * SP); await wait(ms); }

  /* ---------- HUD ---------- */
  function hudMeta() {
    E.hudMeta.innerHTML = `<span class="dot" style="color:${I.vis(st.me.color)}"></span><i>${esc(st.me.name)}</i> × <span class="dot" style="color:${I.vis(st.them.color)}"></span><i>${esc(st.them.name)}</i> · ${esc(I.REL_NAME[st.cls])}`;
  }
  function hudCh(ch) { E.hudCh.innerHTML = ch < 0 ? '' : `<b>${pad(ch + 1, 2)}</b> / 04 — ${I.CHAPTERS[ch]}`; }
  let hudTick = 0;

  /* ---------- 01 오프닝 ---------- */
  const imgReady = (img) => new Promise((r) => (img.complete ? r() : (img.onload = img.onerror = r)));
  // 트랜지션 없이 제자리에 놓기 (등장 전 시작 위치)
  function place(el, x, y) { el.style.transition = 'none'; el.style.transform = `translate(${x}px, ${y}px)`; void el.offsetWidth; el.style.transition = ''; }
  // IEUM 글자의 실제 폭(마지막 자간 제외)과 기준선·대문자 높이
  function wordMetrics(el) {
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0, lh = parseFloat(cs.lineHeight) || fs;
    mctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const m = mctx.measureText(el.textContent), asc = m.fontBoundingBoxAscent || fs * 0.88, desc = m.fontBoundingBoxDescent || fs * 0.24;
    return { w: el.offsetWidth - ls, base: (lh - (asc + desc)) / 2 + asc, cap: m.actualBoundingBoxAscent || fs * 0.7 };
  }
  // 로고 이미지에서 실제로 그려진 부분의 좌우 끝(투명 여백 제외)을 0~1 비율로
  const INK = [23 / 360, 337 / 360]; // ieum-logo.png(360px)에서 잰 값. 픽셀을 못 읽는 환경(아티팩트 등)에서 사용
  function markInk(img) {
    try {
      const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) return INK;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, w, Math.round(h * 0.79)).data, rows = Math.round(h * 0.79); let L = w, R = -1;
      for (let yy = 0; yy < rows; yy += 2) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 40) { if (xx < L) L = xx; if (xx > R) R = xx; }
      return R > L ? [L / w, (R + 1) / w] : INK;
    } catch (e) { return INK; }
  }
  async function opening() {
    document.body.classList.add('opening');
    S.lockMode = true; const O = I.buildOpeningPath();
    E.pct.style.top = O.cy + 'px'; E.pct.style.left = O.cx + 'px'; // 숫자는 원의 처음 중심에 고정. 창 크기가 바뀌면 #opening 층 전체가 새 가운데로 옮겨 감(--ox · --oy). left 50%로 두면 층 폭도 함께 바뀌어 가로로 두 번 밀렸음
    let ready = false; Promise.all([document.fonts ? document.fonts.ready : 0, imgReady(E.logoMark)]).then(() => (ready = true));
    const t0 = I.now(), need = (FAST ? 1300 : 2600) * SP; // 체험 화면의 시계: 홈 버튼으로 덮인 동안은 숫자도 멈춤
    // ① 처음부터 얇은 선의 원. 안에서 숫자가 0 → 100으로 오르고, 그만큼 원이 살짝 커짐 (ZOZO Ambient Weaving 로딩 원의 절반 정도)
    await new Promise((res) => {
      const tick = () => {
        const k = Math.min(1, (I.now() - t0) / need), p = ready ? k : Math.min(k, 0.9);
        O.p = p; O.r = U.lerp(O.R0, O.Rmax, U.EASE.out(p)); E.pct.textContent = String(Math.round(p * 100));
        if (k >= 1 && ready) res(); else requestAnimationFrame(tick);
      };
      tick();
    });
    // (v145) 브라우저가 아직 소리를 막아 둔 처음 방문이면 100에서 멈추고 원 아래 안내 → 화면을 누르면 소리와 함께 원이 풀림 (이미 허락된 경우 · 음악을 꺼 둔 경우는 기다리지 않음)
    if (SND.on && !SND.live) {
      const hint = document.getElementById('tapHint');
      hint.style.left = O.cx + 'px'; hint.style.top = O.cy + O.Rmax + (S.mobile ? 26 : 34) + 'px';
      hint.classList.add('on'); document.body.classList.add('tapwait');
      await SND.unlock();
      document.body.classList.remove('tapwait'); hint.classList.remove('on'); hint.classList.add('gone');
      await wait(260);
    }
    // ② 100이 되면 숫자는 흐려지며 사라지고, 원은 다 커진 크기의 2/3로 살짝 작아졌다가 다시 그 크기로 돌아옴
    E.pct.classList.add('done');
    await wait(120);
    const Rfull = O.r;
    await tween(O, { r: Rfull * (2 / 3) }, 520, 'inOut');
    O.R = Rfull; O.gy = O.cy + O.R;
    // ③ 다시 커지는 도중에 원이 풀리기 시작함 (커지는 것과 풀리는 것이 한 동작). 머리가 원 밖으로 조금 더 크게 한 바퀴 돌며 부드러운 곡선으로 펴지고, 꼬리는 줄어들며 따라와 밑줄이 됨
    //    밑줄 길이는 로고의 실제 그림 폭과 똑같이
    const mh = E.logoMark.offsetHeight || 96, mw = E.logoMark.offsetWidth || 100, ink = markInk(E.logoMark);
    const inkL = mw * ink[0], inkW = mw * (ink[1] - ink[0]);
    const lineY = Math.round(O.cy + O.R + 26), Lline = inkW;
    I.buildSnake(O, lineY, Lline);
    const grow = tween(O, { r: Rfull }, 620, 'inOut');
    await wait(60); O.mode = 'snake'; SND.fx('spin'); // 원이 풀리며 한 바퀴 도는 소리
    await Promise.all([grow, tween(O, { k: 1 }, 2300, 'linear')]);
    O.mode = 'line'; O.lineXa = O.cx - Lline / 2; O.lineXb = O.cx + Lline / 2; O.lineY = lineY; O.even = 0;
    // ④ 선이 되자마자 로고가 밑줄 위로 드러남 (로고의 그림 양 끝 = 밑줄 양 끝)
    const markH = mh * 0.79, logoTop = lineY - 16 - markH, logoX0 = O.lineXa - inkL;
    place(E.logoMark, logoX0, logoTop + 8);
    E.logoMark.classList.add('on'); E.logoMark.style.transform = `translate(${logoX0}px, ${logoTop}px)`; SND.fx('logo');
    await wait(1400);
    // ⑤ 로고가 살짝 왼쪽으로 가면 밑줄 전체가 함께 왼쪽으로(길이 그대로). 이어서 IEUM이 로고에서 빠져나오듯 오른쪽으로 나오고,
    //    밑줄은 왼쪽 끝은 로고에 고정된 채 오른쪽 끝만 글자 속도에 맞춰 글자 끝까지 늘어남
    const wm = wordMetrics(E.logoWord), gap = S.mobile ? 16 : 26, T = inkW + gap + wm.w, X = O.cx - T / 2, dx = X - O.lineXa;
    const wordTop = logoTop + markH / 2 - (wm.base - wm.cap / 2); // 글자 대문자 높이의 가운데를 로고 가운데에 맞춤
    const wordX = X + inkW + gap, clip = document.getElementById('logoWordClip'), clipX = X + inkW + gap * 0.3, wordH = E.logoWord.offsetHeight;
    Object.assign(clip.style, { left: clipX + 'px', top: wordTop - 12 + 'px', width: wordX + wm.w - clipX + 40 + 'px', height: wordH + 24 + 'px' });
    // 로고·글자·밑줄을 하나의 값(O.mx, O.wx)으로 같은 프레임에 함께 움직임 (CSS 전환과 캔버스 곡선이 달라 로고가 밀리던 문제)
    const sx = wordX - clipX;
    E.logoMark.style.transition = 'opacity 1.3s cubic-bezier(.33,0,.2,1)';
    place(E.logoWord, sx - wm.w * 0.55, 12);
    E.logoWord.style.transition = 'opacity .9s cubic-bezier(.33,0,.2,1)';
    // 밑줄 오른쪽 끝은 글자의 진행률(wp 0→1)에 맞춰 로고 끝에서 글자 끝까지 이어서 늘어남 (시작할 때 튀지 않게)
    const wx0 = sx - wm.w * 0.55;
    O.mx = logoX0; O.wx = wx0; O.wordOn = false;
    O.follow = () => {
      E.logoMark.style.transform = `translate(${O.mx}px, ${logoTop}px)`;
      O.lineXa = O.mx + inkL;
      let xb = O.lineXa + inkW;
      if (O.wordOn) { E.logoWord.style.transform = `translate(${O.wx}px, 12px)`; xb = U.lerp(xb, wordX + wm.w, (O.wx - wx0) / (sx - wx0)); }
      O.lineXb = xb;
    };
    // 로고가 멈추기 전에 글자가 나오기 시작해 두 움직임이 끊김 없이 이어짐
    const markMove = tween(O, { mx: logoX0 + dx }, 900, 'inOut');
    await wait(480);
    O.wordOn = true; E.logoWord.classList.add('on'); SND.fx('word');
    // 속도 0에서 부드럽게 출발해 빨라졌다가 천천히 멈춤 (로고가 멈추는 흐름을 이어받음)
    const emerge = (k) => { const a = k * k * (3 - 2 * k), b = 1 - (1 - k) ** 3; return a + (b - a) * k; };
    await Promise.all([markMove, tween(O, { wx: sx }, 1050, emerge)]);
    O.follow = null;
    tween(O, { even: 1 }, 800);
    await wait(1000);
    // ⑥ 밑줄의 오른쪽 끝이 화면 밖으로 쭉 뻗어 나가고, 화면이 그 끝을 따라 오른쪽으로 흘러감
    //    → 로고·IEUM·밑줄 왼쪽 끝은 왼쪽으로 밀려나 자연스럽게 화면 밖으로 사라짐 (배경 먼지도 같은 속도로 왼쪽으로)
    const markX = logoX0 + dx, lineA0 = O.lineXa, lineB0 = O.lineXb, panD = lineB0 + 140;
    E.logoMark.style.transition = 'none'; clip.style.transition = 'none';
    O.pan = 0;
    O.follow = () => {
      O.pan = S.pan;
      E.logoMark.style.transform = `translate(${markX - O.pan}px, ${logoTop}px)`; // 위아래로는 움직이지 않음
      clip.style.transform = `translate(${-O.pan}px, 0px)`;
      O.lineXa = Math.max(-60 - S.ox, lineA0 - O.pan);
      // 선의 머리는 화면과 같은 흐름으로 가되 조금 더 빨라(lead배) 화면보다 앞서 나가다 끝에 화면 밖으로 넘어감
      O.lineXb = lineB0 + (lead - 1) * O.pan;
    };
    const lead = 1 + (S.W + 80 - lineB0) / panD;
    // 화면과 선이 카메라 속도 하나로 함께 움직임: 훅 치고 나가 → 길게 느려지며 순항 (멈춤은 소개가 끝난 뒤 intro에서).
    // 빛은 그 흐름에 실려 꼬리가 생기고, 속도가 붙은 뒤부터 오른쪽에서 점점 더 들어옴
    SND.fx('rush'); // 선이 훅 뻗어 나가며 화면이 따라 흐르는 바람 소리
    await I.cameraRun({ dist: panD });
    O.follow = null; O.full = true;
    // 이미 화면 밖이므로 페이드 없이 즉시 숨김 (페이드 중에 원래 자리로 돌아가 글자가 잠깐 보이던 문제)
    E.logoWord.style.transition = 'none'; E.logoMark.style.transition = 'none';
    E.logoMark.classList.remove('on'); E.logoWord.classList.remove('on'); document.body.classList.remove('opening');
    clip.style.transform = ''; E.logoMark.style.transform = '';
    S.lockMode = false; I.resize();
    // 화면은 멈추지 않고 계속 흐름. 선은 밑줄이던 높이 그대로 이어짐
    await wait(600);
  }

  /* ---------- 02 소개 ---------- */
  // 선 위에 문장 하나: 가운데에서 살짝 오른쪽에 맺혀 흘러 들어오고, 머무는 동안 아주 천천히 흐르다, 살짝 왼쪽으로 흘러가며 사라짐
  function introSay(text) {
    const el = E.introLine, inn = 850, hold = FAST ? 500 : 1450, out = 700, /* 읽기 편한 조금 빠른 박자 */ D = inn + hold + out, m = I.RM ? 0 : S.mobile ? 0.6 : 1;
    const at = (x) => `translate(calc(-50% + ${x * m}px), -100%)`;
    el.textContent = text; el.style.top = S.opening.lineY - (S.mobile ? 22 : 28) + 'px';
    return el.animate([
      { offset: 0, opacity: 0, transform: at(54), easing: 'cubic-bezier(.2,.7,.3,1)' },
      { offset: inn / D, opacity: 1, transform: at(5), easing: 'linear' },
      { offset: (inn + hold) / D, opacity: 1, transform: at(-5), easing: 'cubic-bezier(.6,0,.8,.4)' },
      { offset: 1, opacity: 0, transform: at(-54) },
    ], { duration: D }).finished;
  }
  async function intro() {
    const O = S.opening, again = AGAIN;
    if (again) await wait(FAST ? 300 : 700); // 두 번째부터는 브랜드 소개 문장을 건너뛰고, 선이 뻗어 나가는 흐름에서 곧장 실로
    else for (const text of C.intro) {
      O.sheen = 0; tween(O, { sheen: 1 }, FAST ? 2000 : 2700, 'inOut'); SND.fx('sheen'); // 문장마다 빛이 선을 따라 오른쪽→왼쪽으로 한 번 (빛이 지나가는 소리)
      await introSay(text);
      await wait(120);
    }
    O.sheen = -1;
    // 마지막 문장이 사라지면 그제야 속도가 잦아들기 시작하고, 느려지는 동안 선이 실로 풀림
    const settled = I.cameraSettle(6, 0.3);
    await wait(300);
    // 선이 그대로 실이 됨: 오른쪽 끝에서부터 올이 풀리고, 그 뒤를 따라 물결도 오른쪽 끝에서 들어와 왼쪽으로 번져 감.
    // 화면의 흐름이 잦아드는 동안 함께 진행되어, 흐르던 선이 끊기지 않고 유영으로 이어짐
    const me = new I.Thread({ color: '#D9D0C0', y: O.lineY + S.oy, amp: 1, splitFront: 0, waveFront: 0, labelEl: E.lblMe, seed: 11.3 });
    me.sw = 9.97; // 물결의 시작 위치: 끝이 가운데에 다가올 때 물결의 오르막이 높이 이동과 겹쳐 위로 들려 보이지 않게
    S.threads.push(me); st.me.th = me; O.mode = 'off';
    // 앞서가던 실의 끝을 화면이 따라잡음: 끝이 오른쪽 밖에서 들어와 화면 가운데에 놓이고, 그 뒤로는 실과 화면이 나란히 흘러감
    // 높이도 같은 시간, 같은 흐름으로 함께 옮겨 감 (가운데에 도착한 뒤에 따로 위로 올라가지 않게)
    tween(me, { tip: 1, y: Math.round(S.VH * (S.mobile ? 0.34 : 0.4)) }, 5600, U.smooth);
    await Promise.all([settled, tween(me, { splitFront: 1.35, waveFront: 1.65 }, 5200, 'linear')]);
  }

  /* ---------- 03 나의 실 ---------- */
  function dyeTo(th, hex, ms = 1500) { th.prev = th.shown(); th.color = hex; tween(th, { cycleK: 0 }, 16); th.cycleK = 0; th.dye = 0; return tween(th, { dye: 1.15 }, ms, 'inOut'); }
  const intoThread = (th) => (u) => th.pointAt(0.14 + u * 0.6);
  const charge = (th, x = 0.2) => () => { if (th) th.energy = Math.min(2.5, th.energy + x); };
  async function myThread() {
    const me = st.me.th; E.qbox.classList.add('wide');
    E.notice.textContent = C.notice; E.notice.classList.remove('hidden');
    const n = await ask(C.askName, { demo: '현아', type: () => (me.energy += 0.08), target: intoThread(me), arrive: charge(me) });
    E.notice.classList.add('hidden');
    st.me.name = cleanName(n.text); E.lblMe.textContent = st.me.name; tween(me, { labelAlpha: 1 }, 900);
    const self = await ask(C.askSelf, { demo: '말보다 글이 편한 사람', first: () => tween(me, { cycleK: 1 }, 1200), type: () => (me.energy += 0.08), target: intoThread(me), arrive: charge(me) });
    const mood = moodColor(self.text); st.me.color = mood.hex; st.me.colorName = mood.name; st.me.self = self.text;
    // 실이 물드는 동안 들려준 한마디를 한 문장으로 되짚고, 그 말이 흐려지면 원하는 색을 물음 (옮기기 어려운 답이면 되짚지 않고 바로 물음)
    const mine = I.echo.self(self.text, st.me.name);
    await wait(500);
    if (mine) { dyeTo(me, mood.hex, 1500); await say(`${mine} 사람이군요.`, 2300); E.question.classList.add('out'); await wait(900); }
    else await dyeTo(me, mood.hex, 1500);
    const req = await ask(C.askColor, { allowEmpty: true, demo: '노을 같은 주황빛이요', type: () => (me.energy += 0.08), target: intoThread(me), arrive: charge(me) });
    if (req.text) {
      const c = I.color.find(req.text);
      if (c && c.hex) { st.me.color = c.hex; st.me.colorName = c.name; await wait(400); dyeTo(me, c.hex, 1900); await say(c.feel, 2100); }
      else await say(C.colorNear, 2200);
    } else await say(C.colorKeep, 1900);
  }

  /* ---------- 04 그 사람의 실과 관계 → 이중나선 → 베틀 ---------- */
  async function theirThread() {
    const me = st.me.th;
    // 그 사람의 실은 질문과 함께 화면 위에서 머리부터 내려옴. 쓰는 빠르기와 상관없이 같은 흐름이고(drop),
    // 이름을 일찍 보내 내 실 곁으로 다가가는 움직임(y)이 겹쳐도 하나의 곡선으로 이어짐
    const th = new I.Thread({ color: '#BDB4A6', y: Math.round(S.VH * 0.17), amp: 1, tip: 1.3, drop: 0, labelEl: E.lblThem, seed: 47.9 });
    S.threads.push(th); st.them.th = th;
    const landed = tween(th, { drop: 1 }, 7600, 'linear'); tween(th, { tip: 1.06 }, 5200, U.smooth);
    const n = await ask(C.askThem, { demo: '엄마', type: () => (th.energy += 0.1), target: intoThread(th), arrive: charge(th) });
    st.them.name = cleanName(n.text); E.lblThem.textContent = st.them.name; setHonor('');
    me.labelBelow = true;
    tween(th, { y: me.y - 40, labelAlpha: 1 }, 3000, U.smooth);
    // 그 사람은 어떤 사람인지: 모습과 어울리는 색을 한 번에 물음. 쓰는 동안 그 실이 여러 색을 오가다, 답에서 정해진 색으로 왼쪽 끝부터 물듦
    const who = await ask(fill(hon(C.askThemSelf)), { demo: '말없이 챙겨 주는 사람, 새벽 하늘 같은 푸른빛', first: () => tween(th, { cycleK: 1 }, 1200), type: () => (th.energy += 0.08), target: intoThread(th), arrive: charge(th) });
    const said = I.color.find(who.text, st.them.name), tc = themColor(who.text, said); st.them.self = who.text; st.them.color = tc.hex; st.them.colorName = tc.name;
    // 실이 물드는 동안 들려준 말을 한 문장으로 되짚음. 정해진 색은 말하지 않고, 그 말이 흐려지면 관계를 물음
    await wait(400); dyeTo(th, tc.hex, 1900);
    await say(fill(`OO은(는) ${honPortrait(I.echo.portrait(who.text, st.them.name, said) || I.color.pick(C.themVague))} ${st.hon ? '분' : '사람'}이군요.`), 2300);
    E.question.classList.add('out'); await wait(900);
    const r = await ask(fill(C.askRel), { demo: '가족, 우리 엄마', type: () => { me.energy += 0.05; th.energy += 0.05; }, target: (u) => (u < 0.5 ? me : th).pointAt(0.2 + u * 0.5), arrive: () => { me.energy += 0.1; th.energy += 0.1; } });
    st.rel = r.text; st.cls = classify(r.text); st.bundle = I.bundleOf(r.text); setHonor(r.text);
    // 어떤 관계든 실에 빗댄 한 줄로 받아 줌. 같은 관계가 다시 나오면 다음 줄과 번갈아
    { const k = st.cls === 'mentor' && /선배|사수|멘토/.test(r.text) && !/스승|선생|교수|은사/.test(r.text) ? 'senior' : st.cls, L = C.relLines[k], key = 'ieum.rel.' + k; /* 회사 · 학교 선배에게는 '스승이군요' 대신 '선배군요' */ let n = 0; try { n = +localStorage.getItem(key) || 0; localStorage.setItem(key, n + 1); } catch (e) {} await say(L[n % L.length], 2000); }
    await Promise.all([wait(300), landed]);
    // ⑤ 이중나선 공명: 화면 가운데에 놓인 두 실의 머리가 나란히 오른쪽으로 나아가며, 지나간 자리에 위아래로 엇갈리는 나선을 그림
    closeBar(); hideQ(); E.qbox.classList.remove('wide');
    tween(me, { labelAlpha: 0 }, 1000); tween(th, { labelAlpha: 0 }, 1000);
    const Hx = S.helix; Object.assign(Hx, { yc: Math.round((me.y + th.y) / 2), w: S.mobile ? 30 : 44, x0: S.W / 2, shift: 0, v: 0 });
    me.side = 1; th.side = -1; tween(Hx, { k: 1 }, 2000, U.smooth); tween(me, { amp: 0.6 }, 2000); tween(th, { amp: 0.6 }, 2000);
    await wait(500);
    // 두 실이 나선을 그리는 동안은 소리를 내지 않음 (빠져나갈 때만 바람이 옅게)
    const drawn = Promise.all([me, th].map((t) => tween(t, { tip: 0 }, 4800, U.smooth)));
    await wait(1900); // 머리가 한 바퀴 남짓 그린 뒤, 꼬임이 왼쪽으로도 번져 화면 전체가 하나의 나선이 됨
    tween(Hx, { v: 70 }, 3000, U.smooth); tween(Hx, { x0: -S.W * 0.25 }, 3800, U.smooth);
    await drawn; await wait(FAST ? 900 : 1700);
    // 꼬리도 머리를 따라 오른쪽으로 완전히 빠져나감
    SND.fx('helix'); // 두 실이 화면 밖으로 빠져나갈 때 부드러운 바람이 옅게
    await Promise.all([me, th].map((t) => tween(t, { out: 1 }, 3000, (k) => k ** 2.1)));
    Object.assign(Hx, { k: 0, v: 0, shift: 0 }); me.side = th.side = 0;
    // ⑥ 빈 가운데에 날실이 가운데 실부터 양옆으로 한 가닥씩, 삼각형을 이루며 내려옴. 그 사이 두 실이 양옆에서 다시 들어와 베틀에 걸림
    const idx = Math.max(0, I.PATTERNS.findIndex((p) => p.id === I.REL_PATTERN[st.cls]));
    if (RD) { st.me.name = RD.me[0]; st.them.name = RD.them[0]; st.me.color = RD.me[2]; st.them.color = RD.them[2]; }
    const Lm = (S.loom = new I.Loom({ pattern: idx, bundle: st.bundle, lib: demo ? { id: RD ? RD.pattern_id : 'new_p53', ours: false, off: 40 } : { id: I.firstWeave(st.bundle), ours: false }, colors: { me: st.me.color, them: st.them.color }, names: { me: st.me.name, them: st.them.name } }));
    me.owner = 'me'; me.feedSide = -1; th.owner = 'them'; th.feedSide = 1;
    for (const t of [me, th]) { Object.assign(t, { out: 0, tip: 0, feed: 1, reach: 0, amp: 0.55 }); t.pulses.length = 0; }
    const order = [...Lm.warpDrop.keys()].sort((a, b) => Math.abs(a - Lm.nW / 2) - Math.abs(b - Lm.nW / 2)), per = 2100 / Lm.nW;
    SND.fx('warp'); // 날실이 내려오는 동안 별빛이 쏟아져 내리는 소리가 잔잔하게
    const warps = Promise.all(order.map((k, j) => wait(j * per).then(() => tween(Lm.warpDrop, { [k]: 1 }, 2100, 'linear'))));
    await wait(1300);
    await Promise.all([warps, ...[me, th].map((t) => tween(t, { reach: 1 }, 3000, U.smooth))]);
    me.labelBelow = false; Lm.warpOn = 1;
    tween(me, { labelAlpha: 0.85 }, 900); tween(th, { labelAlpha: 0.85 }, 900);
    hudMeta(); E.hud.classList.remove('off');
  }

  /* ---------- 05 관계 이야기 · 직조 ---------- */
  const DEMO_ANS = [
    ['한글을 막 배웠을 때 종이에 ‘엄마 사랑해’를 써서 보여줬어요. 글자가 삐뚤빼뚤했는데 엄마가 소리 내서 읽고 냉장고에 붙여줬어요.', '눈을 가늘게 뜨고 한 글자씩 읽더니, 다 읽고 나서는 저를 보고 웃었어요.', '일곱 살쯤이요. 글자보다 제 이름을 더 크게 쓴 건 기억나요.'],
    ['중학교 때 시험 보러 가는데 엄마가 가방에 쪽지를 넣어뒀어요. ‘끝나면 떡볶이 먹으러 가자’라고 적혀 있었어요.', '고맙다는 말은 안 했어요. 시험 끝나자마자 전화해서 떡볶이 먹으러 가자고만 했어요.', '아침에는 시험 생각밖에 없었는데, 그거 읽고 나니까 끝나고 할 일이 하나 생긴 거잖아요. 그게 생각보다 마음이 편했어요.'],
    ['고등학교 때 엄마 생일 편지를 썼어요. 괜히 오글거리는 것 같아서 며칠 동안 썼다 지웠다 했어요. 그런데 엄마가 편지를 받아서 식탁에 놓더니 “숙제는 다 했어?”라고 물었어요. 저는 “됐어, 읽지 마” 하고 방에 들어갔어요.', '“엄마, 나 이거 며칠 동안 썼어. 지금 한 번만 읽어보면 안 돼?”라고 말해 보고 싶어요. 읽을 때 어떤 표정일지 보고 싶었거든요.', '그날 밤 엄마가 편지를 읽고 “너 그 떡볶이 쪽지 아직도 기억해?” 하고 물었어요. 저는 기억한다고만 했는데, 사실 그 말을 들으니까 엄마가 제대로 읽었다는 게 느껴져서 좋았어요.'],
    ['요즘엔 엄마가 문자로 밥 먹었냐고 자주 물어요. 예전엔 그냥 ‘응’만 보냈는데, 요즘엔 뭐 먹었는지도 보내요.', '지난 주말에 같이 떡볶이 먹었어요. 엄마가 제가 어릴 때보다 매운 걸 잘 먹는다고 하더라고요.', '“엄마, 그 편지에 썼던 거 기억나? 그때 떡볶이 먹으러 가자고 해줘서 진짜 좋았어. 올해 생일에도 편지 써 줄게.”'],
  ];
  function wordAt(text, i) { let a = i, b = i; while (a > 0 && !/\s/.test(text[a - 1])) a--; while (b < text.length && !/[\s.,!?…]/.test(text[b])) b++; let w = text.slice(a, b) || text.slice(i, i + 2); if (w.length > 8) w = w.slice(0, 8) + '…'; return w; }
  // 쓰는 문장을 읽으며 단어가 나오면 그 자리의 무늬를 바꿈
  // 시연의 답은 15 시연 시나리오에 적힌 반응 그대로 (부정 → 긍정)
  const DEMO_FX = [[['P3'], ['P2'], ['P2']], [['P1'], ['P5'], ['P1']], [['N5', 'P5'], ['N3'], ['N2', 'P2']], [['P1'], ['P5'], ['P4']]];
  if (RD) RD.chapters.forEach((c, i) => { DEMO_ANS[i] = c.qa.map((q) => q.a); DEMO_FX[i] = c.qa.map((q) => q.fx); }); // v.4: 02 순간 · 04 지금의 부정 반응을 뺌(시험 · 뒤집힌 고마움 · 예전 모습) · v4.0: 03 아쉬움에 빈 땀(말해 보고 싶어요) · 엇갈림(기억한다고만 했는데)
  // 쓰는 글을 읽어 한 답에 부정 1 + 긍정 1까지. 여러 단어가 걸리면 우선순위가 높은 하나 (09 감정 반응)
  function makeScanner(ch, k) {
    const seen = {}, on = { pos: null, neg: null }; let pauseT = 0, marks = [];
    const SIGN = { pos: 1, neg: -1 }, rank = (sign, id) => I.REACT_ORDER[sign].indexOf(id);
    function react(text, level) {
      const Lm = S.loom, o = { them: st.them.name, amber: Lm.amberLive || st.curCh === I.AMBER_CHAPTER };
      const keep = demo && ch !== undefined && DEMO_ANS[ch] && (DEMO_ANS[ch][k] || '').startsWith(text.trim()) ? DEMO_FX[ch][k] : null;
      if (RD && keep) { // 대표 천: 시나리오에 표시된 단어([p:…] · [n:…])를 다 쓴 순간 그 반응 그대로
        const ids = { pos: keep.filter((i) => i[0] === 'P'), neg: keep.filter((i) => i[0] === 'N') }, used = { pos: 0, neg: 0 }; let cut = 0;
        for (const m of RD.chapters[ch].qa[k].marked.matchAll(/\[(p|n):([^\]]+)\]/g)) { const sign = m[1] === 'p' ? 'pos' : 'neg', id = ids[sign][used[sign]++], end = m.index - cut + m[2].length; cut += 4; if (id && !on[sign] && text.length >= end) { on[sign] = Lm.setReact(sign, id, { word: m[2], sent: text, who: st.them.name, at: end - m[2].length, end }); st.motifs.add(I.REACT[id].name); signal(on[sign]); } }
        marks = ['pos', 'neg'].filter((sg) => on[sg] && on[sg].at !== undefined).map((sg) => ({ at: on[sg].at, end: on[sg].end, k: sg })); paintInk(text, marks);
        return;
      }
      const read = (lv) => I.readStory(text, Object.assign({ level: lv }, o)).filter((h) => (!keep || keep.includes(h.id)) && !(h.id === 'N5' && Lm.holeTaken()));
      const now = read(level), all = level ? now : read(1); // now: 다 쓴 단어 · all: 쓰는 중인 단어까지
      for (const sign of ['neg', 'pos']) {
        const list = I.REACT_ORDER[sign], best = (hits) => { let b = null; for (const h of hits) if (list.includes(h.id) && (!b || rank(sign, h.id) < rank(sign, b.id))) b = h; return b; };
        const cur = on[sign], hNow = best(now);
        if (cur && !all.some((h) => h.id === cur.id)) { Lm.setReact(sign, null); on[sign] = null; } // 지웠거나 뒤에 온 말로 뜻이 바뀜
        if (!hNow) continue;
        if (on[sign] && on[sign].id === hNow.id) { const s = on[sign]; if (hNow.word.startsWith(s.word)) s.word = hNow.word; s.sent = hNow.sent; s.who = hNow.who; s.at = hNow.at; s.end = hNow.end; continue; }
        if (on[sign] && rank(sign, hNow.id) > rank(sign, on[sign].id)) continue;
        on[sign] = Lm.setReact(sign, hNow.id, { word: hNow.word, sent: hNow.sent, who: hNow.who, at: hNow.at, end: hNow.end });
        st.motifs.add(I.REACT[hNow.id].name); feel(hNow, 1); signal(on[sign]);
      }
      marks = [...['pos', 'neg'].filter((sg) => on[sg] && on[sg].at !== undefined).map((sg) => ({ at: on[sg].at, end: on[sg].end, k: sg })), ...(now.dropped || []).map((d) => ({ at: d.at, end: d.end, k: 'drop', why: d.why }))]; paintInk(text, marks);
      const net = (on.pos ? 1 : 0) - (on.neg ? 1 : 0); if (on.pos || on.neg) tone(net);
    }
    const scan = (text, final) => {
      const Lm = S.loom; if (!Lm) return;
      clearTimeout(pauseT); react(text, final ? 2 : 0); if (final) return; pauseT = setTimeout(() => { if (H.onInput && E.answer.value === text) react(text, 1); }, 900);
      { const cnt = {}; // (v4.0) 풍경 · 시간의 단어는 react.js readScenery로: 다 쓴 어절만, 뜻이 다른 말(별로 · 별일 · 이별 · 준비가 …)과 없는 풍경은 빼고 읽음
        for (const h of I.readScenery(text)) { const id = h.def.id; cnt[id] = (cnt[id] || 0) + 1; if (cnt[id] > (seen[id] || 0)) { Lm.addMotif(h.def, h.word, h.big); st.motifs.add(h.def.name); pulse(); seen[id] = cnt[id]; } } // 센 수는 줄지 않음: 같은 말을 지웠다 다시 쓰거나 한글을 조합하는 동안 또 짜지 않음
      }
      const nm = st.them.name;
      if (nm) { // 그 사람이 언급되면 그 사람의 실로만 작은 하트 하나. 한 답에 처음 언급될 때 한 번, 하트끼리는 20단 이상 떨어지게 (v.4)
        const n = text.split(nm).length - 1;
        if (n > 0 && !seen._h && Lm.live.i - (Lm.starRow ?? -99) >= 20) { const m = Lm.addMotif({ id: 'name', name: `${nm}의 별`, kind: 'nstar', rows: 5, color: 'them' }, nm, false); seen._h = true; if (!m.skip) { Lm.starRow = m.r0; pulse(); } } // (v.5) 이름이 나오면 그 사람의 실로 작은 별 하나
        seen._n = n;
      }
      const b = (text.match(/!/g) || []).length; if (b > (seen._b || 0)) Lm.addMotif({ id: 'bang', name: '불티', kind: 'spark', rows: 6, color: '#FFE2A8' }, '!', false); seen._b = b;
    };
    scan.marks = () => marks; return scan;
  }
  // 단어를 다 쓰는 순간 두 실이 먼저 반응하고, 그 다음 단부터 천이 따라 바뀜
  function feel(h, k) {
    const F = I.REACT[h.id].feel, Lm = S.loom, me = st.me.th, th = st.them.th; if (!me || !th) return;
    for (const [t, who] of [[me, 'me'], [th, 'them']]) {
      const mine = !F.who || (F.who === 'them' ? who === 'them' : who === h.who), e = k * (h.big ? 1.3 : h.small ? 0.65 : 1) * (mine ? 1 : 0.3), to = {};
      for (const p of ['lift', 'sag', 'near', 'gap', 'glow', 'dark', 'hop', 'wave', 'shake']) if (F[p]) to[p] = F[p] * (p === 'dark' && !mine ? 0 : e);
      t.feel(to, F.hold || 2.6); if (F.glow && mine) t.energy = Math.min(2.5, t.energy + 0.8);
      if (F.sheen || F.cross) for (const p of t.pulses) p.col = F.sheen ? '#E9C77B' : Lm.colors[who === 'me' ? 'them' : 'me']; // 고마움: 금빛이 흐름 · 사랑: 서로의 색이 오감
    }
  }
  // 답변의 결: 긍정이 많으면 촘촘하고 두 실이 가까이, 부정이 많으면 성기고 멀리
  function tone(net) {
    const Lm = S.loom; Lm.moodTo = U.clamp(net / 3, -1, 1); const rest = net >= 2 ? { near: 0.45, glow: 0.2 } : net <= -1 ? { gap: Math.min(26, 8 - net * 6), sag: 5 } : {};
    for (const t of [st.me.th, st.them.th]) if (t) t.rest = rest;
  }
  function pulse() { for (const t of S.threads) t.energy = Math.min(2.5, t.energy + 0.9); }
  function energize(x = 0.1) { const Lm = S.loom; for (const t of S.threads) if (!Lm || t.owner === Lm.live.o) t.energy = Math.min(2.5, t.energy + x); }
  function weaveAsk(text, ch, k, o = {}) {
    const Lm = S.loom, scan = makeScanner(ch, k);
    return ask(text, Object.assign({
      weave: true, amber: ch === I.AMBER_CHAPTER && k === 0,
      start: () => { Lm.setMark(); Lm.beginAnswer(); },
      type: (v, del, n) => { if (del) Lm.unweave(6); else if (n !== 0) { Lm.typed(n); energize(); } scan(v); },
      target: () => Lm.shuttle(), arrive: () => energize(0.25),
      demo: (DEMO_ANS[ch] || [])[k] || '그랬던 것 같아요.',
    }, o)).then((r) => { scan(r.text, true); r.marks = scan.marks(); paintInk('', []); Lm.endAnswer({ q: text, text: r.text }); return r; }); // 보낸 글 전체를 마지막으로 한 번 더 읽음
  }
  // (v5.1) 쓰는 동안에만 짬: 보낸 뒤에도, 장이 끝날 때도 저절로 짜지 않음. 다 짜이지 않은 반응은 예약된 채로 남아 다음 답을 쓰기 시작하면 이어 짜임
  //        천이 완성되는 마지막 장(04)이 끝날 때만, 남은 반응을 최소 8단까지 마저 짜고 마무리함 (마지막 금사 별이 천에 남도록)
  async function ensureRows(end) { // (v6) 보낼 때 저절로 짜지 않음: 짧은 답의 반응만 8단까지 마저. 천이 완성되는 마지막(04 끝)에만 남은 반응 · 이름 별을 끝까지
    const Lm = S.loom; while (Lm.beats && Lm.beats.length) await wait(80); const last = end && st.curCh >= 3; let need;
    if (last) { const tail = Lm.motifs.reduce((a, m) => Math.max(a, m.skip ? 0 : m.r0 + m.rows - 1 - Lm.live.i), 0), wn = Lm.wins.reduce((a, w) => (w.goldOnly ? a : Math.max(a, w.r0 + w.rows - 1 - Lm.live.i)), 0); need = Math.max(tail, wn); }
    else need = Lm.closeWins(8);
    if (need > 0) await Lm.weaveAuto(need);
  }
  const amberRegion = (a, z) => () => ({ x: V.x - 120, y: V.y + V.h * a - 34, w: V.w + 240, h: V.h * (z - a) + 68 });
  function record(ch, res) { st.answers[ch].push({ q: res.q, a: res.text, marks: res.marks }); st.summaries[ch] = null; }

  // 06 · 150자 이상이면 엠버빛 아쉬움 질문 하나만 작게 · 약 10초가 지나면 조용히 사라짐
  function amberSmall() {
    return new Promise(async (resolve) => {
      const Lm = S.loom, scan = makeScanner(); let drift = false;
      const chars = splitText(E.qsmall, I.AMBER_SMALL); E.qsmall.classList.remove('out'); E.qbox.style.opacity = 1;
      tween(LT, { amber: 1 }, 700); await nextFrame(); await lightReveal(chars);
      Lm.setMark(); Lm.beginAnswer();
      const done = (v) => { clearTimeout(tm); H.onInput = H.onSubmit = H.onMic = null; Lm.amberLive = false; Lm.endAnswer({ q: I.AMBER_SMALL, text: v }); E.qsmall.classList.add('out'); tween(LT, { amber: 0 }, 900); resolve(v); };
      let tm = setTimeout(() => done(null), demo ? 2600 : 10000);
      H.onMic = (on) => { clearTimeout(tm); if (!on && !E.answer.value.trim()) tm = setTimeout(() => done(null), 10000); }; // 듣는 동안에는 사라지지 않고 기다림
      H.onInput = (v, del, live, n) => { if (!(live || v).trim()) return; clearTimeout(tm); Lm.amberLive = true; if (del) Lm.unweave(6); else if (n !== 0) { Lm.typed(n); energize(); } scan(v); if (!drift) { drift = true; floatLight(); } };
      H.onSubmit = (v) => { if (!v) return done(null); homeLight(); scan(v, true); paintInk('', []); vanishText(v, E.answer, () => Lm.shuttle()); E.answer.value = ''; done(v); };
    });
  }
  function fireflyPreview(on) { // 아쉬움을 쓰는 동안 베틀 위로 반딧불이 몇 마리
    const Lm = S.loom;
    if (on) { FF.region = () => ({ x: Lm.x0 - 150, y: Lm.fellY - S.VH * 0.16, w: Lm.cw + 300, h: S.VH * 0.24 }); FF.home = null; FF.clear(); FF.warm = FF.land = FF.sync = FF.gather = 0; FF.spawn(S.mobile ? 3 : 5, Lm.shuttle()); tween(FF, { alpha: 0.85 }, 1600); }
    else tween(FF, { alpha: 0 }, 1400).then(() => { if (FF.alpha < 0.05) FF.clear(); });
  }
  async function story() {
    const Q = I.QUESTIONS[st.cls], Lm = S.loom; SND.scene('weave'); // 짜는 동안은 피아노를 뺀 쪽으로 천천히
    for (let ch = 0; ch < 4; ch++) {
      st.curCh = ch; Lm.chapter = ch; hudCh(ch); for (const w of Lm.wins) if (w.r0 + w.rows > Lm.live.i) w.pending = true; // 예약된 반응은 새 장의 바탕으로 다시 계산
      if (ch === I.AMBER_CHAPTER) fireflyPreview(true);
      const [q0, f1, f2] = Q[ch].map((t) => fill(hon(t)));
      const a1 = await weaveAsk(q0, ch, 0); record(ch, a1); await ensureRows();
      const len = demo ? 0 : a1.text.length; // 데모에서는 시나리오의 꼬리 질문까지 모두 이어짐
      if (len >= 150 && ch !== I.AMBER_CHAPTER) {
        fireflyPreview(true);
        const extra = await amberSmall();
        if (extra) { st.amberExtra.push({ ch, q: I.AMBER_SMALL, a: extra }); st.summaries[I.AMBER_CHAPTER] = null; await ensureRows(); }
        fireflyPreview(false);
      } else if (len < 40) {
        const a2 = await weaveAsk(f1, ch, 1); record(ch, a2); await ensureRows();
        if (demo || a2.text.length < 40) { const a3 = await weaveAsk(f2, ch, 2); record(ch, a3); await ensureRows(); }
      } else if (len < 150) {
        const a2 = await weaveAsk(f1, ch, 1); record(ch, a2); await ensureRows();
      }
      if (ch === I.AMBER_CHAPTER) fireflyPreview(false);
      await ensureRows(true); if (ch < 3) await wait(500); // 05: 장 사이에 선을 짜지 않음. 무늬가 그대로 이어지고, 장 구분은 천 옆 장 번호와 03 장의 옅은 앰버빛 바탕으로만
    }
  }

  /* ---------- 요약 ---------- */
  function chapterText(ch) { const a = (st.answers[ch] || []).map((x) => x.a); if (ch === I.AMBER_CHAPTER) st.amberExtra.forEach((x) => a.push(x.a)); return a.filter(Boolean).join('\n'); }
  function excerpt(t) { const s = (t.split('\n').map((x) => x.trim()).find(Boolean) || '').replace(/\s+/g, ' '), m = s.match(/^.{6,}?[.!?。…](?=\s|$)/); let x = m ? m[0] : s; if (x.length > 48) x = x.slice(0, 46).trim() + '…'; return x; }
  // 요약(로컬): 그 장 첫 답의 첫 문장. 마침표 없이 쓴 답도 다음 답과 이어 붙지 않게 답 하나 안에서만 자름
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
    placeMenu();
    E.menu.classList.add('on'); E.skein.setAttribute('aria-expanded', 'true');
  }
  function placeMenu() {
    const r = S.rect(E.skein);
    E.menu.style.right = S.mobile ? '' : Math.max(12, S.W - r.right - 6) + 'px';
    E.menu.style.bottom = S.H - r.top + 14 + 'px';
  }
  function closeMenu() { E.menu.classList.remove('on'); E.skein.setAttribute('aria-expanded', 'false'); }
  E.skein.addEventListener('click', (e) => { e.stopPropagation(); closeSheet(); toggleMenu(); });
  E.menu.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(); openSheet(b.dataset.opt); });
  document.addEventListener('click', (e) => {
    if (!E.menu.contains(e.target) && !E.skein.contains(e.target)) closeMenu();
    if (!E.sheet.hidden && !E.sheet.contains(e.target) && !E.menu.contains(e.target) && !E.skein.contains(e.target)) closeSheet();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !RING.on) { closeMenu(); closeSheet(); if (!E.panel.hidden) closePanel(); } });
  function closeSheet() { E.sheet.hidden = true; E.sheet.innerHTML = ''; E.sheet.classList.remove('sofarS'); clearInterval(sofarTick); }
  // (v7) 지금까지: 받은 질문 · 들려준 답이 바뀌면(답을 보내거나 장이 넘어가면) 열려 있는 창도 다시 그림. 장이 바뀌면 그 장이 보이게 스크롤
  let sofarTick = 0, sofarSig = '';
  function fillSofar(first) {
    const sh = E.sheet, Lm = S.loom;
    const sig = JSON.stringify([st.answers.map((l) => (l || []).map((x) => [x.q, x.a])), st.amberExtra.length, st.curCh, st.curQ, !!H.onSubmit]);
    if (!first && sig === sofarSig) return; const chMoved = first || JSON.parse(sofarSig || '[0,0,-9]')[2] !== st.curCh; sofarSig = sig;
    const keep = sh.scrollTop;
    // 장마다 받은 질문과 들려준 답을 차례로: 첫 질문 → 꼬리 질문들 → (다른 장에서 덧붙인 아쉬움 한 줄). 지금 묻고 있는 질문도 맨 끝에
    const qa = (k, cls, q, a, mk) => `<div class="qa ${cls}"><span class="k">${k}</span><p class="q">${esc(q || '')}</p><p class="a">${a == null ? '쓰는 중이에요…' : markText(a, mk)}</p></div>`;
    sh.innerHTML = `<button class="x" aria-label="닫기">×</button><h3>지금까지</h3><p class="sub">받은 질문과 들려준 답을 장별로 모았어요 · 장 이름을 누르면 천에서 그 자리를 가리켜요</p>` + [0, 1, 2, 3].map((c) => {
      const list = (st.answers[c] || []).filter((x) => x.a).map((x, i) => qa(i ? '꼬리 질문' : '질문', i ? 'tail' : '', x.q, x.a, x.marks));
      st.amberExtra.filter((x) => x.ch === c).forEach((x) => list.push(qa('아쉬움 한 줄', 'tail amber', x.q, x.a)));
      if (c === st.curCh && H.onSubmit && st.curQ) list.push(qa(list.length ? '지금 꼬리 질문' : '지금 질문', (list.length ? 'tail ' : '') + 'now', st.curQ, null));
      return `<section class="ch ${list.length ? '' : 'empty'} ${c === I.AMBER_CHAPTER ? 'amber' : ''}" data-ch="${c}"><button class="chh" data-ch="${c}"><b>${pad(c + 1, 2)}</b><span>${I.CHAPTER_SHORT[c]}</span>${list.length ? '<i>천에서 보기 ›</i>' : ''}</button>${list.length ? list.join('') : '<p class="none">아직 들려주지 않았어요</p>'}</section>`;
    }).join('');
    const cur = sh.querySelector(`.ch[data-ch="${Math.max(0, st.curCh)}"]`);
    if (chMoved) { if (cur && st.curCh > 0) sh.scrollTop = cur.offsetTop - 70; } // 지금 장이 보이게
    else { sh.scrollTop = keep; const now = sh.querySelector('.qa.now') || (cur && cur.lastElementChild); if (now && now.offsetTop + now.offsetHeight > sh.scrollTop + sh.clientHeight) sh.scrollTo({ top: now.offsetTop + now.offsetHeight - sh.clientHeight + 16, behavior: 'smooth' }); } // 새 답이 아래에 붙으면 거기까지 부드럽게
    sh.querySelector('.x').addEventListener('click', closeSheet);
    sh.querySelectorAll('.ch:not(.empty) .chh').forEach((b) => b.addEventListener('click', () => {
      const c = +b.dataset.ch, row = Lm.rows.find((r) => r.ch === c && r.o !== 'line'); if (!row) return;
      Lm.notes.push({ r: row.i, c: Math.floor(Lm.nW / 2), word: I.CHAPTER_SHORT[c], name: '여기부터', col: '#E9C77B', t0: S.t }); if (Lm.notes.length > 4) Lm.notes.shift();
    }));
  }

  function threadPreview(cv, hex) {
    const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 340, h = 30, g = cv.getContext('2d'); cv.width = w * d; cv.height = h * d; g.scale(d, d);
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    for (let f = 0; f < 6; f++) { g.strokeStyle = U.shade(I.vis(hex), ((f % 3) - 1) * 0.07); g.globalAlpha = 0.85; g.lineWidth = 1.1; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h / 2 + Math.sin(x * 0.024 + f * 1.05) * 3 + Math.sin(x * 0.01 + S.t) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  function openSheet(kind) {
    if (kind === 'pattern') return LIB.open(st.open ? 'piece' : 'loom'); // 완성된 뒤에는 무늬를 바꾸지 않는 구경 모드로
    const sh = E.sheet, Lm = S.loom; sh.hidden = false; const ch = Math.max(0, st.curCh);
    const head = (t, s) => `<button class="x" aria-label="닫기">×</button><h3>${t}</h3>${s ? `<p class="sub">${s}</p>` : ''}`;
    if (kind === 'alt') {
      const alts = I.ALT_QUESTIONS[ch].map((t) => fill(hon(t)));
      sh.innerHTML = head('다른 질문', `${pad(ch + 1, 2)} ${I.CHAPTERS[ch]} · 대체 질문`) + alts.map((t) => `<button class="alt">${esc(t)}</button>`).join('') + '<p class="fine">고르면 빛이 기존 질문을 거두고 새 질문을 건네요.</p>';
      sh.querySelectorAll('.alt').forEach((b, i) => b.addEventListener('click', async () => {
        closeSheet(); E.question.classList.add('out'); await wait(500);
        await showQuestion(alts[i], { amber: E.question.classList.contains('amber') }); E.answer.focus({ preventScroll: true });
      }));
    } else if (kind === 'sofar') {
      sh.classList.add('sofarS'); fillSofar(true);
      clearInterval(sofarTick); sofarTick = setInterval(() => { if (E.sheet.hidden || !E.sheet.classList.contains('sofarS')) { clearInterval(sofarTick); return; } fillSofar(false); }, 400); /* (v7) 열어 둔 채로 답을 보내도 바로 고쳐짐 */
    } else if (kind === 'color') {
      if (!Lm) { sh.hidden = true; return; } /* (v9) 베틀이 생기기 전에는 실 색을 열지 않음 */
      let who = 'me', sel = Lm.colors.me, selName = st.me.colorName;
      sh.innerHTML = head('실 색', '지금 짜이는 단부터 바뀌어요') + `<div class="tabs"><button data-w="me" aria-pressed="true">${esc(st.me.name)}의 실</button><button data-w="them" aria-pressed="false">${esc(st.them.name)}의 실</button></div>
        <p class="lab">이음 팔레트</p><div class="sw">${I.PALETTE.map((p, i) => `<button data-i="${i}" title="${p.name}" aria-label="${p.name}" style="background:${I.vis(U.tone(p.hex))};color:${I.vis(U.tone(p.hex))}"></button>`).join('')}</div>
        <p class="lab">직접 고르기</p><canvas class="pick" height="110"></canvas><canvas class="pv"></canvas><div class="row"><button class="pill solid apply">적용</button></div>`;
      const pk = sh.querySelector('.pick'), pv = sh.querySelector('.pv');
      const drawPick = () => { const d = Math.min(2, devicePixelRatio || 1), w = pk.clientWidth, h = 110, g = pk.getContext('2d'); pk.width = w * d; pk.height = h * d; g.scale(d, d); for (let x = 0; x < w; x += 2) for (let y = 0; y < h; y += 2) { g.fillStyle = I.vis(U.hslToHex((x / w) * 360, 0.5, 0.78 - (y / h) * 0.34)); g.fillRect(x, y, 2, 2); } };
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
    }
    sh.querySelector('.x').addEventListener('click', closeSheet);
  }

  /* ---------- 08 마주하기 — 전시된 한 점의 직물 ---------- */
  let P = null, base = { x: 0, y: 0, w: 0, h: 0 }, hot = -1;
  const B = { x: 0, y: 0, w: 0, h: 0, on: false }; // 제 크기의 천이 지금 있는 자리 (base로 부드럽게 옮겨감)
  const V = { x: 0, y: 0, w: 0, h: 0 }; // 화면에 보이는 천의 자리 (B에 확대와 끌어 본 만큼을 더함)
  const CL = I.Cloth ? new I.Cloth(E.cloth) : { ok: false };
  // 개발용: 다 짜이면 한 장을 로컬 수신기(8091)로 보내고, &chain=1이면 다음 대표 천으로
  async function ringSave() { const Lm = S.loom, key = new URLSearchParams(location.search).get('ring'); while (Lm.budget > 1 || Lm.auto || (Lm.beats && Lm.beats.length)) await wait(500); await wait(3000); const s = I.ringShot(); if (s) { await fetch('http://localhost:8091/save?name=' + key + '.webp', { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: s.url }).catch(() => {}); const m = myTale(); await fetch('http://localhost:8091/save?name=' + key + '.json', { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ bands: m.bands.map((b) => b.map((v) => +v.toFixed(4))), ranges: m.ranges, px: m.px.map(({ u0, u1, f0, f1, sg, id, word, name, n }) => ({ u0, u1, f0, f1, sg, id, word, name, n })) }) }).catch(() => {}); } /* (v7) 천과 함께 실제 자리(답의 띠 · 장 구역 · 무늬 상자)도 */ const ks = Object.keys(I.RING_DATA), nx = new URLSearchParams(location.search).get('chain') && ks[ks.indexOf(key) + 1]; if (nx) location.href = location.pathname + '?demo=fast&chain=1&ring=' + nx; }
  if (RD) I.ringShot = () => { const sn = CL.ok && CL.snapshot(440, 56); if (!sn) return null; const c = document.createElement('canvas'); c.width = 552; c.height = 1125; c.getContext('2d').drawImage(sn.canvas, 0, 0, 552, 1125); return { url: c.toDataURL('image/webp', 0.9), h: sn.h }; }; // 개발용: 대표 천 한 장 (552×1125, snapshot(440, 56)과 같은 여백)
  function useCloth() { E.pieceStage.classList.toggle('gl', CL.ok); } CL.onLost = useCloth; useCloth();
  function pieceCenter() {
    if (S.mobile) return [S.W / 2, S.VH * 0.27];
    if (st.panelCh >= 0) return [S.W * 0.33, S.VH * 0.46];
    if (st.view === 'summary') return [S.W * 0.62, S.VH * 0.45];
    return [S.W * 0.5, S.VH * 0.385]; // 이름을 묻는 동안: 아래 물음과 겹치지 않게 위로
  }
  function layoutPiece(snap) {
    if (!P) return;
    const mob = S.mobile, maxH = mob ? S.VH * 0.36 : S.VH * (st.view === 'summary' || st.panelCh >= 0 ? 0.62 : 0.57), maxW = mob ? S.W * 0.56 : S.W * 0.28;
    const aspect = Math.min(P.ph / P.pw, 2.4); let h = maxH, w = h / aspect; if (w > maxW) { w = maxW; h = w * aspect; }
    const [cx, cy] = pieceCenter(); base = { x: cx - w / 2, y: cy - h / 2, w, h };
    if (!B.on || snap) { const v0 = { x: V.x, y: V.y, w: V.w }; Object.assign(B, base, { on: true }); zoomView(); if (v0.w > 0) { const r = V.w / v0.w; FF.map((x, y) => [V.x + (x - v0.x) * r, V.y + (y - v0.y) * r]); } } // 천이 한 번에 제자리로 옮겨갈 때 반딧불이도 함께
    Object.assign(E.clothTip.style, { left: cx + 'px', top: (mob && st.panelCh >= 0 ? base.y - 17 : base.y + h + (mob ? 28 : Math.max(66, w * 0.1 + 34))) + 'px' });
    layoutAnnots();
  }
  function placeView() {
    Object.assign(E.pieceTilt.style, { left: V.x + 'px', top: V.y + 'px', width: V.w + 'px', height: V.h + 'px' });
    Object.assign(E.pieceShadow.style, { left: V.x - V.w * 0.4 + 'px', top: V.y + V.h + 26 + 'px', width: V.w * 1.8 + 'px' });
    placeAnnots();
  }
  function buildPiece() {
    P = I.renderPiece(S.loom, st.coats);
    E.piece.width = P.canvas.width; E.piece.height = P.canvas.height; E.piece.getContext('2d').drawImage(P.canvas, 0, 0);
    layoutPiece(); CL.set && CL.set(P.cellRows, S.loom.nW, base.h / base.w);
  }
  function layoutAnnots() {
    if (!P) return;
    buildMarks();
    if (!E.annots.children.length) {
      E.annots.innerHTML = [0, 1, 2, 3].map((c) => P.ranges[c] ? `<button data-ch="${c}" class="${c === I.AMBER_CHAPTER ? 'amber' : ''}"><span>${pad(c + 1, 2)}</span><b>${I.CHAPTERS[c]}</b></button>` : '').join('');
      E.annots.querySelectorAll('button').forEach((b) => { b.addEventListener('click', () => openPanel(+b.dataset.ch)); b.addEventListener('pointerenter', () => setHot(+b.dataset.ch)); b.addEventListener('pointerleave', () => setHot(-1)); });
    }
    placeAnnots();
  }
  function placeAnnots() {
    placeMarks();
    if (P) E.annots.querySelectorAll('button').forEach((b) => {
      const c = +b.dataset.ch, [a, z] = P.ranges[c], y = V.y + V.h * (a + z) / 2;
      b.style.left = V.x + V.w + (lane ? (S.mobile ? 20 : 34) : 10) + 'px'; b.style.top = y - 14 + 'px'; b.style.setProperty('--len', (S.mobile ? 18 : 44) + 'px');
    });
  }
  /* 이야기가 남은 자리: 구멍 · 빈 땀은 왼쪽에 이름, 되풀이된 말(실마리)은 오른쪽 가장자리에 금빛 점으로. 이어진 자리끼리는 점선으로 (12) */
  let places = [], lane = false, markP = null, markKey = '';
  const TYPE = { hole: '구멍', blank: '빈 땀', stitch: '고정 땀', clue: '실마리' };
  const NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  function buildMarks() {
    if (markP === P) { markKey = ''; return; } markP = P; markKey = ''; const Lm = S.loom, nW = Lm.nW, on = E.marks.classList.contains('on'); places = [];
    for (const s of Lm.spots) if (s.b.started && TYPE[s.type] && s.type !== 'clue') { const b = s.b, hole = s.type === 'hole'; places.push({ type: s.type, s, ch: s.ch, f: P.at(b.r0 + (hole || s.type === 'stitch' ? (b.rows - 1) / 2 : 2)), h: Math.max(0.012, ((hole ? b.rows : 5) * 0.5) / P.rows), u: hole ? b.hx / nW : 0.5, w: hole ? 0.24 : 0.5 }); }
    lane = false;
    E.marks.innerHTML = '<svg aria-hidden="true"></svg>' + places.map((p, i) => p.type === 'hole' || p.type === 'blank' ? `<button type="button" class="gap" data-i="${i}" aria-label="${I.CHAPTERS[p.ch]} · ${TYPE[p.type]} 돌아보기">${TYPE[p.type]}</button>` : p.type === 'clue' ? p.fs.map((f, j) => `<button type="button" class="dia" data-i="${i}" data-j="${j}" title="실마리 · ${esc(p.word)}" aria-label="실마리 ${esc(p.word)} ${j + 1}번째"></button>`).join('') : '').join('');
    E.marks.classList.toggle('on', on);
    E.marks.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => openPlace(places[+b.dataset.i])));
  }
  function placeMarks() {
    if (!P || markP !== P) return; const key = [V.x, V.y, V.w, V.h].map((v) => v.toFixed(1)).join(); if (key === markKey) return; markKey = key;
    const mob = S.mobile, x1 = V.x + V.w, lx = x1 + (mob ? 8 : 13), yAt = (f) => V.y + V.h * f; let d = '', thin = '', low = -1e9;
    const gaps = [...E.marks.querySelectorAll('.gap')].map((b) => ({ b, p: places[+b.dataset.i] })).sort((a, b) => a.p.f - b.p.f);
    for (const { b, p } of gaps) { const y = yAt(p.f), t = Math.max(y, low + 24); low = t; b.style.right = S.W - V.x + (mob ? 16 : 34) + 'px'; b.style.top = t - 13 + 'px'; thin += `M${V.x - (mob ? 14 : 30)} ${t}L${V.x - 8} ${y}L${V.x + (p.type === 'hole' ? V.w * Math.max(0, p.u - 0.2) : 0)} ${y}`; }
    places.forEach((p, i) => { if (p.type !== 'clue') return; p.fs.forEach((f, j) => { const b = E.marks.querySelector(`.dia[data-i="${i}"][data-j="${j}"]`); b.style.left = lx - 14 + 'px'; b.style.top = yAt(f) - 14 + 'px'; if (j && yAt(f) - yAt(p.fs[j - 1]) > 14) d += `M${lx} ${yAt(p.fs[j - 1]) + 7}L${lx} ${yAt(f) - 7}`; }); });
    E.marks.firstChild.innerHTML = `<path class="thin" d="${thin}"/><path class="link" d="${d}"/>`;
  }
  // 손끝이 가리키는 자리 (구멍 · 빈 땀 · 고정 땀)
  function placeAt(e) {
    const [x, y] = at(e), u = (x - V.x) / V.w, f = (y - V.y) / V.h; let best = null, q = 1.35;
    for (const p of places) if (p.s) { const d = Math.max(Math.abs(u - p.u) / p.w, Math.abs(f - p.f) / Math.max(p.h, 9 / V.h)); if (d < q && !(p.type === 'stitch' && (d > 1 || Math.abs((((u * S.loom.nW) % 16) + 16) % 16 - 8.5) > 3.5))) { q = d; best = p; } }
    return best;
  }
  function openPlace(p) { if (!P || !st.open || !p) return; openPanel(p.ch, p); }
  function placeHTML(p) {
    const Lm = S.loom, them = st.them.call || st.them.name, head = (c) => `${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}`, para = (t) => `<p class="sum">${t}</p>`, sents = (l) => [...new Set(l)];
    let k, story, link, way;
    if (p.type === 'clue') {
      const n = p.list.length; k = `실마리 · ${esc(p.word)} ${NUM[n] || n} 번`;
      story = `<ol class="trail">${p.list.map((q) => `<li><b>${head(q.ch)}</b>${esc(q.sent)}</li>`).join('')}</ol>`;
      link = `${NUM[n] || n} 자리가 천의 오른쪽 가장자리에서 금빛 점선으로 이어져 있어요.`; way = `둘 사이에 자꾸 돌아오는 말은 ‘${esc(p.word)}’였어요.`;
    } else {
      k = `${pad(p.ch + 1, 2)} ${I.CHAPTERS[p.ch]} · ${TYPE[p.type]}`; story = `<blockquote class="${p.type === 'stitch' ? 'calm' : ''}">${esc(p.s.sent)}</blockquote>`;
      if (p.type === 'stitch') link = '오래 간직하고 싶은 자리라, 빠지지 않게 땀을 박아 두었어요.';
      else { const md = st.mends.some((m) => m.win === p.s.win); link = (p.type === 'hole' ? '천 하나에 한 번만 남는 작은 구멍이에요. ' : '땀이 듬성듬성 빠진 자리예요. ') + (md ? '마음 한 땀으로 수선했어요.' : '마음 한 땀으로 수선할 수 있어요.'); }
    }
    // 다시 이을 방법: 직접 말한 바람(비워 둔 땀)과 약속(이어질 땀)에서 먼저 가져오고, 없을 때만 새로 제안함
    const ways = []; if (way) ways.push(way);
    if (!ways.length || (ways.length < 2 && way)) ways.push({ hole: `멈췄던 그날의 이야기를 ${esc(them)}${ege()} 짧게 먼저 꺼내 보세요. 길지 않아도 괜찮아요.`, blank: `그때 하지 못한 말을 한 줄로 적어 ${esc(them)}${ege()} 보내 보세요.`, stitch: `이 기억을 ${esc(them)}도 간직하고 ${st.hon ? '계신지 여쭤 보세요' : '있는지 물어보세요'}.`, clue: `다음에 만나면 ‘${esc(p.word)}’ 이야기로 시작해 보세요.` }[p.type]);
    return `<p class="k">${k}</p><div class="story place"><p class="cap">이 자리에 담긴 이야기</p>${story}<p class="cap">천에 남은 모습</p>${para(link)}<p class="cap">다시 이을 방법</p>${ways.map(para).join('')}${p.s && p.s.win && (p.type === 'hole' || p.type === 'blank') ? '<button type="button" class="mendgo">마음 한 땀으로 수선하기 →</button>' : ''}</div>`;
  }
  function setHot(ch) {
    hot = ch; if (!P) return;
    E.annots.querySelectorAll('button').forEach((b) => b.classList.toggle('hot', +b.dataset.ch === ch || +b.dataset.ch === st.panelCh));
    const c = ch >= 0 ? ch : st.panelCh;
    if (c >= 0 && P.ranges[c]) { const [a, z] = P.ranges[c]; E.pieceHi.style.top = a * 100 + '%'; E.pieceHi.style.height = (z - a) * 100 + '%'; E.pieceHi.classList.add('on'); } else E.pieceHi.classList.remove('on');
    const amberHot = c === I.AMBER_CHAPTER;
    tween(FF, { gather: amberHot ? 1 : 0, sync: amberHot ? 1 : 0 }, 900);
  }
  const chAt = (e) => { const r = E.pieceTilt.getBoundingClientRect(), f = (e.clientY - r.top) / r.height; for (let c = 0; c < 4; c++) { const g = P && P.ranges[c]; if (g && f >= g[0] - 0.01 && f <= g[1] + 0.01) return c; } return -1; };
  let rubAt = null; // 손끝으로 천을 쓸 때 빠르기만큼 천 스침이 남 (마우스만)
  E.pieceTilt.addEventListener('pointermove', (e) => { if (grab || pinch) return; const c = chAt(e); if (c !== hot) setHot(c);
    if (e.pointerType === 'mouse') { const t = performance.now(); if (rubAt) { const sp = Math.hypot(e.clientX - rubAt.x, e.clientY - rubAt.y) / Math.max(8, t - rubAt.t) * 1000 / S.K; if (sp > 260) SND.rub(Math.min(0.8, sp / 1800), e.clientX / innerWidth); } rubAt = { x: e.clientX, y: e.clientY, t }; } });
  E.pieceTilt.addEventListener('pointerleave', () => setHot(-1));

  /* 천을 만지기 — 첫 화면(이름·요약)에서는 어디든 누르면 그 자리의 장(CHAPTER)이 열림.
     CHAPTER 화면에서는 휠을 밀면(위로) 가까이, 당기면(아래로) 멀리(원래 크기까지). 가까이 온 천은 잡고 끌어 위아래로 훑어봄. 천은 늘 정면을 봄 */
  const zoom = { k: 0, c: 0, pan: 0, vy: 0, ay: 0 }; let grab = null, pinch = null, overCloth = false; // k 가려는 확대(0 원래 크기 · 1 가장 가까이) · c 지금 확대 · pan 위아래로 끌어 본 만큼 · ay 가까워지는 기준 높이
  const fingers = new Map();
  const at = (e) => [e.clientX / S.K, e.clientY / S.K], uv = (x, y) => [(x - V.x) / V.w, (y - V.y) / V.w];
  const zoomW = () => Math.max(B.w, S.mobile ? S.W * 0.92 : Math.min(S.W * 0.46, 1200));
  function panRange(h) { // 위아래 끝이 화면 가운데쯤 올 때까지
    const vh = S.mobile ? S.VH * 0.5 : S.VH, y0 = B.y + B.h / 2 - h / 2, a = vh * 0.68 - h, b = vh * 0.3, q = U.clamp(zoom.c * 2.5); return a < b ? [(a - y0) * q, (b - y0) * q] : [0, 0];
  }
  function zoomView() { const w = U.lerp(B.w, zoomW(), zoom.c), h = (w * B.h) / B.w; Object.assign(V, { w, h, x: B.x + B.w / 2 - w / 2, y: B.y + B.h / 2 - h / 2 + zoom.pan }); if (DV.c > 0) deepView(); placeView(); }
  function zoomTo(k, ay) {
    zoom.k = U.clamp(k); zoom.ay = ay; zoom.vy = 0; document.body.classList.toggle('zoomed', zoom.k > 0.12);
    if (zoom.k > 0) E.clothTip.classList.add('hidden'), (st.zoomed = true);
  }
  addEventListener('wheel', (e) => {
    if (!P || st.panelCh < 0 || RING.on || LIB.on || E.panel.contains(e.target) || (I.brand && I.brand.mode !== 'closed')) return; e.preventDefault();
    const px = -e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); /* 휠을 밀면 가까이 */ zoomTo(zoom.k + U.clamp(px, -240, 240) * 0.0014, overCloth ? e.clientY / S.K : V.y + V.h / 2);
  }, { passive: false });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && zoom.k > 0) zoomTo(0, zoom.ay); });
  E.pieceTilt.addEventListener('mousedown', (e) => e.preventDefault()); // 답을 쓰던 입력칸이 그대로 열려 있게
  E.pieceTilt.addEventListener('pointerenter', () => (overCloth = true)); E.pieceTilt.addEventListener('pointerleave', () => (overCloth = false));
  const spread = () => { const [a, b] = [...fingers.values()]; return [Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), (a[1] + b[1]) / 2]; };
  E.pieceTilt.addEventListener('pointerdown', (e) => {
    if (e.button || !keepLight || DV.leaving) return; const [x, y] = at(e); try { E.pieceTilt.setPointerCapture(e.pointerId); } catch (_) {}
    fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2) { if (CL.ok) CL.release(); grab = null; if (st.panelCh >= 0) pinch = { d: spread()[0], w: V.w }; return; } // 두 손가락: 벌리면 가까이, 오므리면 멀리
    if (grab || fingers.size > 2) return;
    if (st.panelCh >= 0) SND.rub(1, e.clientX / innerWidth); /* CHAPTER 창에서 천을 누르면 천 스침 (첫 화면에서는 창이 열리는 비단 소리가 대신) */
    grab = { id: e.pointerId, x0: x, y0: y, x, y, t: S.t, moved: false, ch: nearCh(e), place: placeAt(e), box: st.title ? boxAtXY(x, y) : null }; S.mouse.x = x; S.mouse.y = y; zoom.vy = 0;
    if (CL.ok) CL.press(...uv(x, y), U.lerp(0.14, 0.085, zoom.c), U.lerp(0.05, 0.032, zoom.c));
  });
  E.pieceTilt.addEventListener('pointermove', (e) => {
    const [x, y] = at(e); if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]);
    if (pinch && fingers.size === 2) { const [d, my] = spread(), w1 = zoomW(); zoomTo((pinch.w * (d / pinch.d) - B.w) / Math.max(1, w1 - B.w), my); return; }
    if (!grab || e.pointerId !== grab.id) return; const dy = y - grab.y, dt = Math.max(0.008, S.t - grab.t);
    if (!grab.moved && Math.hypot(x - grab.x0, y - grab.y0) > 9) grab.moved = true;
    if (grab.moved && zoom.c > 0.02) { const [a, b] = panRange(V.h), out = zoom.pan < a || zoom.pan > b; zoom.pan += dy * (out ? 0.35 : 1); zoom.vy = U.lerp(zoom.vy, dy / dt, 0.4); }
    Object.assign(grab, { x, y, t: S.t });
  });
  const drop = (e) => {
    fingers.delete(e.pointerId); if (pinch) { if (!fingers.size) pinch = null; return; }
    if (!grab || e.pointerId !== grab.id) return; const g = grab; grab = null; if (S.t - g.t > 0.08) zoom.vy = 0; if (CL.ok) CL.release();
    if (!g.moved && e.type === 'pointerup' && g.ch >= 0) { try { localStorage.setItem('ieum.tapped', '1'); } catch (_) {} E.hint.classList.add('hidden'); }
    if (!g.moved && e.type === 'pointerup' && DV.on) { if (g.box) { const j = DV.list.findIndex((b) => (g.box.m ? b.m === g.box.m : b.s === g.box.s)); if (j >= 0) deepGo(j - DV.i); } return; }
    if (!g.moved && e.type === 'pointerup' && g.ch >= 0) setTimeout(() => (g.box ? deepIn(g.box) : g.place ? openPlace(g.place) : openPanel(g.ch)), 160 * SP); // (v6) 반응 자리를 누르면 깊이 들어가기 // 눌린 느낌이 전해진 다음 그 자리의 이야기가 열림
  };
  const nearCh = (e) => { const r = E.pieceTilt.getBoundingClientRect(), f = (e.clientY - r.top) / r.height; let best = -1, d = 9; for (let c = 0; c < 4; c++) { const g = P && P.ranges[c]; if (!g) continue; const q = Math.max(g[0] - f, f - g[1], 0); if (q < d) { d = q; best = c; } } return best; };
  E.pieceTilt.addEventListener('pointerup', drop); E.pieceTilt.addEventListener('pointercancel', drop);
  // 빛이 머물 손끝: 천 위에서는 커서 대신, 천 밖에서는 커서 곁에. 처음 손끝으로 갈 때는 천천히 떠나 부드럽게 다가감
  let handT = -1;
  function fingertip() {
    const m = S.mouse; if (!grab && (!m.on || m.x < -999)) { handT = -1; return null; }
    if (handT < 0) handT = S.t; const r = U.smooth(U.clamp((S.t - handT) / (3 * SP))), k = (v) => U.lerp(2.2, v, r * r * r), cap = r > 0.97 ? 0 : U.lerp(S.mobile ? 260 : 420, 1500, r * r * r); // 손끝에 닿기까지는 서두르지 않음
    E.pieceStage.classList.toggle('hand', r > 0.97);
    if (grab) return [grab.x, grab.y, k(900), cap];
    return overCloth ? [m.x, m.y, k(900), cap] : [m.x + 17, m.y + 19, k(190), cap];
  }
  function moveCloth(dt) {
    const v0 = { x: V.x, y: V.y, w: V.w, h: V.h }, bx = B.x + B.w / 2, by = B.y + B.h / 2, k = 1 - Math.exp(-dt * 5.5);
    for (const p of ['x', 'y', 'w', 'h']) B[p] += (base[p] - B[p]) * k;
    const c0 = zoom.c; zoom.c += (zoom.k - zoom.c) * (1 - Math.exp(-dt * 8)); if (Math.abs(zoom.k - zoom.c) < 0.0005) zoom.c = zoom.k;
    if (zoom.c !== c0) { const w0 = U.lerp(B.w, zoomW(), c0), r = U.lerp(B.w, zoomW(), zoom.c) / w0, cy = B.y + B.h / 2 + zoom.pan; zoom.pan += (zoom.ay - cy) * (1 - r); } // 손끝이 가리키는 자리가 그대로 있게 가까워짐
    const [a, b] = panRange((U.lerp(B.w, zoomW(), zoom.c) * B.h) / B.w);
    if (!(grab && grab.moved)) { zoom.pan += zoom.vy * dt; zoom.vy *= Math.exp(-dt * 3.2); const c = U.clamp(zoom.pan, a, b); if (c !== zoom.pan) { zoom.pan += (c - zoom.pan) * (zoom.k < zoom.c ? 1 : 1 - Math.exp(-dt * 9)); zoom.vy *= Math.exp(-dt * 12); } }
    zoomView();
    // 주변의 빛도 천과 함께: 반딧불이는 천에 붙어 그대로, 떠 있는 빛은 천이 자리를 옮긴 만큼 곧바로
    const mx = B.x + B.w / 2 - bx, my = B.y + B.h / 2 - by; if (Math.abs(mx) + Math.abs(my) > 0.01) S.dustShift(mx, my);
    if (v0.w > 0) { const r = V.w / v0.w; FF.map((x, y) => [V.x + (x - v0.x) * r, V.y + (y - v0.y) * r]); }
    if (!CL.ok) return;
    if (grab) CL.movePress(...uv(grab.x, grab.y));
    const [lx, ly] = uv(LT.x, LT.y), sp = Math.hypot(LT.vx, LT.vy) / V.w, near = lx > -0.1 && lx < 1.1 && ly > -0.1 && ly < CL.asp + 0.1 && LT.dep >= 0;
    if (near && !grab && LT.alpha > 0.3) CL.push(lx, ly, U.lerp(0.1, 0.07, zoom.c), -Math.min(sp, 1.5) * 0.8 * dt); // 빛이 스치면 천이 아주 살짝 눌림
    CL.light = [lx, ly, (LT.dep < 0 ? 0.3 : 0.16) * U.lerp(1, 0.7, zoom.c), LT.alpha * (grab ? 0.4 : 0.55) * (LT.dep < 0 ? 0.55 : 1)];
    CL.frame(dt, V);
  }
  async function facing() { // (v9) 빛 가루가 천에 다 닿음 → '이제 직조를 마무리할게요.' → 짜던 화면이 천천히 사라짐 2.2 → 완성 소리와 함께 천이 떠오름 2.0 → 빛이 감싸 내려옴 3.6 → 쉼 1.2 → 이름 묻는 글 2.0
    closeBar(); hudCh(-1); st.curCh = -1;
    const Lm = S.loom;
    let skip = false; const T = (ms) => wait(skip ? Math.min(ms, 220) : ms);
    // ① 마지막 답의 빛 가루가 천에 다 닿을 때까지 기다림 (날아가는 도중에 화면이 바뀌지 않게)
    for (let i = 0; i < 40 && I.fx.flying(); i++) await wait(100);
    await wait(500);
    // ② 마무리 한 줄. 다 읽을 틈을 둔 뒤 글은 흩어짐
    await say('이제 직조를 마무리할게요.', 1800);
    const sk = skipBtn(() => (skip = true)); // 아래에 옅게 '건너뛰기' — 남은 장면을 1.5초 안에
    E.question.classList.add('out'); await T(700); hideQ();
    // ③ 짜던 화면(베틀 · 두 실)이 천천히 어둠으로 잠김
    SND.scene('main'); // 다 짠 천과 마주하는 동안 피아노가 다시 돌아옴
    tween(Lm, { alpha: 0 }, skip ? 400 : 2200, 'inOut'); for (const t of S.threads) tween(t, { alpha: 0, labelAlpha: 0 }, skip ? 400 : 2000, 'inOut');
    tween(S.atmo, { focus: 1, k: 0.85 }, skip ? 400 : 2600);
    await T(2000);
    // ④ 거의 다 잠겼을 때, 완성 소리와 함께 완성된 천이 그림자와 함께 떠오름
    SND.fx('done');
    document.body.classList.add('facing'); buildPiece(); E.pieceStage.hidden = false; await nextFrame(); E.pieceStage.classList.add('in');
    await T(1600 + 400);
    // ④ 관계조율사의 빛이 천을 감싸듯 돌며 내려옴. 앞을 지날 때는 실을 밝히고, 뒤로 돌 때는 천에 가려짐
    keepLight = lightOn = true; LT.amber = 0; LT.place(...ringPath(0)); LT.alpha = 0; tween(LT, { alpha: 1 }, 700);
    tween(CL, { lit: 1 }, skip ? 900 : 3600, 'inOut'); setTimeout(() => E.pieceTilt.style.setProperty('--lit', '1'), (skip ? 300 : 1200) * SP);
    SND.fx('swirl'); setTimeout(() => SND.fx('stars'), (skip ? 400 : 1700) * SP);
    await LT.path(ringPath, skip ? 1000 : 3600); CL.lit = 1; sk.classList.remove('on'); setTimeout(() => sk.remove(), 900);
    S.threads.length = 0; LT.wander = 1; st.open = true; tween(S, { alive: 1 }, 2600);
    if (P.amber.length) { // 아쉬움 구간 주변에 반딧불이
      const [a, z] = P.amber[0];
      FF.region = amberRegion(a, z); FF.home = () => ({ x: V.x, y: V.y, w: V.w, h: V.h, m: B.w * (S.mobile ? 0.3 : 0.34), amber: P.amber.length ? P.amber[0] : [0, 1] });
      FF.clear(); FF.warm = FF.land = FF.sync = FF.gather = 0; FF.spawn(S.mobile ? 4 : 7); tween(FF, { alpha: 1 }, 2200);
    }
    E.annots.querySelectorAll('button').forEach((b, i) => setTimeout(() => b.classList.add('on'), (300 + i * 160) * SP)); setTimeout(() => E.marks.classList.add('on'), 900 * SP);
    aiSummaries();
    await T(1200); // ⑤ 쉼 — 그다음 이름 묻는 글이 한 글자씩
    titleAsk();
  }  // 천을 감싸고 도는 길: 위 뒤쪽에서 나타나 한 바퀴 반을 돌며 아래로. 도는 폭과 기울기가 조금씩 달라져 자유로운 곡선이 됨
  function ringPath(k) {
    const a = 0.16, e = (k < a ? (k * k) / (2 * a) : k > 1 - a ? 1 - a - ((1 - k) * (1 - k)) / (2 * a) : k - a / 2) / (1 - a), th = -0.35 * Math.PI + e * Math.PI * 2.85, cx = base.x + base.w / 2, R = base.w * 0.5 + (S.mobile ? 34 : 105), n = Math.sin(e * 7.3 + 0.6), tilt = Math.max(R * 0.2, base.h * 0.13) * (1 + 0.25 * Math.sin(e * 5.1));
    const x = cx + R * (1 + 0.16 * n) * Math.cos(th), dep = Math.sin(th), y = base.y + base.h * (0.06 + 0.82 * e) + tilt * dep - tilt * 0.25 * Math.cos(th) * n;
    const inside = U.smooth(U.clamp((base.w / 2 + 12 - Math.abs(x - cx)) / 26)), behind = U.smooth(U.clamp(-dep * 5));
    return [x, y, dep, 1 - 0.96 * inside * behind];
  }
  function showHint() {
    let tapped = false; try { tapped = localStorage.getItem('ieum.tapped') === '1'; } catch (_) {} if (tapped || !P || !P.amber.length) return; // 천을 한 번 눌러 본 뒤로는 나오지 않음
    E.hint.textContent = S.mobile ? '빛나는 곳을 눌러 보세요' : '빛나는 곳을 눌러 보세요 →';
    E.hint.classList.remove('hidden'); placeHint();
    setTimeout(() => E.hint.classList.add('hidden'), 8000);
  }
  function placeHint() {
    const [a, z] = P.amber[0], y = base.y + base.h * (a + z) / 2;
    const w = E.hint.offsetWidth;
    if (S.mobile) { E.hint.style.left = S.W / 2 - w / 2 + 'px'; E.hint.style.top = base.y + base.h + 28 + 'px'; }
    else { E.hint.style.left = base.x - w - 40 + 'px'; E.hint.style.top = y - 8 + 'px'; }
  }
  async function titleAsk() {
    if (st.title || st.asking) return; st.asking = true;
    const free = async () => { while (st.panelCh >= 0 || RING.on) await wait(120); }; // 이야기 창이 열려 있으면 닫힐 때까지 기다림
    await free(); st.shown = true;
    // 빛은 물음을 끝까지 쓴 다음에야 손끝으로 가서, 사라지지 않고 따라다님
    const shown = async () => { await wait(350); LT.follow = fingertip; await free(); };
    const r = await ask(C.askTitle, { demo: '펼쳐 보지 않은 편지', shown, target: () => { const fx = 0.12 + Math.random() * 0.76, fy = 0.1 + Math.random() * 0.8; return () => [V.x + V.w * fx, V.y + V.h * fy]; } }); /* 이름의 글자는 천 위 곳곳으로 흩뿌려짐: 천이 결과 화면 자리로 옮겨 가도 지금 보이는 천을 따라감 */
    st.asking = false;
    st.title = r.text || `${st.them.name}${wa(st.them.name)} 나`;
    closeBar(); hideQ(); await wait(1200); showSummary(); if (RD) ringSave(); if (demo) beat(FAST ? 1500 : 2600).then((ok) => ok && demoEnding()); /* (v6) 이름을 붙이고 1.2초 쉰 뒤 요약 · 감상은 천 살피기와 마음 한 땀으로 끝남 */ // 감상의 마지막: 이름을 붙인 뒤 아쉬움 장을 열어 한 줄을 덧붙이고 거기서 멈춤
  }

  // 돌아보기 패널
  function openPanel(ch, place) {
    if (st.panelCh < 0) SND.fx('chapter');
    if (!P || !st.open) return; if (st.panelCh >= 0 && !E.panel.hidden) { if (st.panelCh !== ch || st.place !== (place || null)) { st.panelCh = ch; st.place = place || null; renderPanel(); } setHot(ch); return; } // 이미 열려 있으면 그 장으로 넘김
    E.hint.classList.add('hidden'); st.panelCh = ch; st.place = place || null;
    if (!st.title) { closeBar(); hideQ(); }
    E.clothTip.classList.toggle('hidden', !CL.ok || !!st.zoomed); E.clothTip.textContent = (S.mobile ? '두 손가락으로 벌려 가까이, 끌어서 위아래로' : '휠을 밀면 가까이, 당기면 멀리 · 가까이에서는 끌어서 위아래로') + '\n금빛 테두리가 생기는 무늬를 눌러 보세요 · 그 말이 짠 자리가 크게 열려요'; E.summary.hidden = true; E.panel.hidden = false; renderPanel(); layoutPiece(); setHot(ch);
  }
  function renderPanel() {
    const ch = st.panelCh, text = chapterText(ch), amber = ch === I.AMBER_CHAPTER, edit = st.editing === ch && !!st.added[ch]; if (!edit) st.editing = -1;
    E.marks.querySelectorAll('button').forEach((b) => b.classList.toggle('hot', !!st.place && places[+b.dataset.i] === st.place));
    const tabs = `<nav>${[0, 1, 2, 3].map((c) => `<button data-ch="${c}" class="${c === I.AMBER_CHAPTER ? 'amber' : ''}" aria-current="${c === ch && !st.place}">${I.CHAPTER_SHORT[c]}</button>`).join('')}</nav>`, lib = '<button type="button" class="lib">다른 직조물 구경하기</button>';
    const bind = () => { E.panel.querySelector('.x').addEventListener('click', closePanel); E.panel.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => { st.panelCh = +b.dataset.ch; st.place = null; renderPanel(); setHot(st.panelCh); })); E.panel.querySelector('.lib').addEventListener('click', () => RING.enter()); };
    if (st.place) { E.panel.innerHTML = `<button class="x" aria-label="닫기">×</button>${placeHTML(st.place).replace('<div class="story', tabs + '<div class="story')}${lib}`; bind(); bindMendRows(); return; } // 구멍 · 빈 땀 · 실마리에 담긴 이야기
    E.panel.innerHTML = `<button class="x" aria-label="닫기">×</button>
      <p class="k">Chapter ${pad(ch + 1, 2)} / 04${amber ? ' · Amber' : ''}</p>
      <h2>${I.CHAPTERS[ch]}</h2>
      ${tabs}
      <div class="story"><p class="cap">그때 당신이 들려준 이야기</p>
      <blockquote class="${amber ? '' : 'calm'}">${text ? chapHTML(ch) : '이 장에서는 아직 들려준 이야기가 없어요.'}</blockquote>
      ${st.summaries[ch] ? `<p class="sum">${esc(st.summaries[ch])}</p>` : ''}
      ${mendRows(ch)}</div>
      ${text ? `<button type="button" class="ask mendask">${C.askMore} <i>→</i></button>` : ''}
      ${lib}`;
    bind(); bindMendRows(ch);
    const ma = E.panel.querySelector('.mendask'); if (ma) ma.addEventListener('click', () => openMend({ ch })); // (v6) 한 줄 덧붙이기 → 마음 한 땀
  }
  function bindMendRows() {
    E.panel.querySelectorAll('.mendrow').forEach((r) => { const m = st.mends[+r.dataset.k]; r.querySelector('.ed').addEventListener('click', () => openMend({ edit: m })); r.querySelector('.del').addEventListener('click', () => removeMend(m)); });
    const g = E.panel.querySelector('.mendgo'); if (g && st.place && st.place.s) g.addEventListener('click', () => openMend({ w: st.place.s.win }));
  }  // 이야기가 길면 창을 잡고 끌어 위아래로 (터치는 원래의 스크롤 그대로)
  let pull = null;
  E.panel.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button || e.target.closest('button, input')) return; const s = E.panel.querySelector('.story'), r = s.getBoundingClientRect(); if (s.scrollHeight <= s.clientHeight || (s.contains(e.target) && e.clientX > r.right - 12 * S.K)) return; pull = { s, y: e.clientY, v: 0 }; E.panel.classList.add('pull'); });
  addEventListener('pointermove', (e) => { if (!pull) return; const d = (pull.y - e.clientY) / S.K; pull.s.scrollTop += d; pull.v = U.lerp(pull.v, d, 0.5); pull.y = e.clientY; });
  const letGo = () => { if (!pull) return; const { s, v } = pull; pull = null; E.panel.classList.remove('pull'); let q = v; (function glide() { if (pull || Math.abs(q) < 0.4) return; s.scrollTop += q; q *= 0.9; requestAnimationFrame(glide); })(); };
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
  // 한 코 더하기 — 글자가 그 구간으로 흘러가 빈 바탕에 작은 금실 땀 3개가 놓이고, 반딧불이는 따뜻한 빛으로 내려앉음
  async function addHeart(ch, v, inp) {
    const [a, z] = P.ranges[ch], again = !!st.added[ch]; st.editing = -1;
    vanishText(v, inp, (u) => [V.x + V.w * (0.15 + u * 0.7), V.y + V.h * z], null, '#F3D892');
    st.added[ch] = v; st.coats[ch] = true; renderPanel();
    await wait(1300);
    buildPiece(); setHot(st.panelCh);
    if (ch === I.AMBER_CHAPTER && P.amber.length) { const [aa, zz] = P.amber[0]; FF.region = amberRegion(aa, zz); tween(FF, { warm: 1 }, 2600); }
    toast(again ? '덧붙인 마음을 고쳤어요' : '그 구간에 금실 땀이 더해졌어요');
    if (demo && (await beat(1500))) takeOver(); // 감상은 여기서 끝: 창은 그대로 열어 둠
  }
  function closePanel() {
    if (st.panelCh >= 0) SND.fx('close');
    E.panel.hidden = true; st.place = null; E.marks.querySelectorAll('.hot').forEach((b) => b.classList.remove('hot')); st.panelCh = -1; st.editing = -1; setHot(-1); zoomTo(0, B.y + B.h / 2); E.clothTip.classList.add('hidden');
    if (st.title) showSummary(); else { layoutPiece(); if (st.asking) { if (st.shown) E.qbox.style.opacity = 1; if (H.onSubmit) openBar(); } else titleAsk(); }
  }
  function showSummary() {
    st.view = 'summary'; st.done = true; st.key = st.key || Date.now().toString(36); E.hint.classList.add('hidden');
    E.clothTip.textContent = '천을 누르면 그 자리의 이야기가 열려요'; E.clothTip.classList.remove('hidden');
    E.summary.hidden = false; renderSummary(); layoutPiece(); setTimeout(showHint, 700 * SP); }
  function renderSummary() {
    const lines = [0, 1, 2, 3].map((c) => ({ c, s: summaryOf(c) })).filter((x) => x.s), d = new Date();
    const motifs = [...st.motifs].slice(0, 6).join(' · ');
    E.summary.innerHTML = `<p class="k">IEUM · ${d.getFullYear()}.${pad(d.getMonth() + 1, 2)}.${pad(d.getDate(), 2)} · ${esc(I.REL_NAME[st.cls])}</p>
      <h2>${esc(st.title)}</h2>
      <p class="tone"><i style="color:${I.vis(st.me.color)};background:${I.vis(st.me.color)}"></i>${esc(st.me.name)} · ${esc(st.me.colorName)} &nbsp;×&nbsp; <i style="color:${I.vis(st.them.color)};background:${I.vis(st.them.color)}"></i>${esc(st.them.name)} · ${esc(st.them.colorName)}${motifs ? `<br>무늬 — ${esc(motifs)}` : ''}<br>이 천에서 찾은 무늬 ${st.found.size}가지${st.mends.length ? ` · ${mendCount()}` : ''}</p>
      <dl>${lines.map(({ c, s }) => `<dt class="${c === I.AMBER_CHAPTER ? 'amber' : ''}">${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}</dt><dd data-ch="${c}">${esc(s)}${st.mends.filter((m) => m.ch === c).map((m) => `<em>+ 마음 한 땀 · ${esc(m.line)}</em>`).join('')}</dd>`).join('')}</dl>
      <div class="acts"><button class="pill solid keep">간직하기</button><button class="pill tour">다른 직조물 구경하기</button><button class="pill brand">브랜드 살펴보기<svg class="arr" viewBox="0 0 10 12" aria-hidden="true"><path d="M5 1v9.4M1.6 7.2 5 10.6l3.4-3.4"/></svg></button><button class="link again">처음부터 다시 엮기</button></div>`;
    E.summary.querySelectorAll('dd').forEach((dd) => dd.addEventListener('click', () => openPanel(+dd.dataset.ch)));
    E.summary.querySelector('.keep').addEventListener('click', keep); E.summary.querySelector('.tour').addEventListener('click', () => RING.enter()); E.summary.querySelector('.brand').addEventListener('click', (e) => { e.stopPropagation(); if (I.onBrand) I.onBrand(); else toast('이음의 브랜드 이야기는 곧 이어서 열려요'); }); // 아래로 내려가며 브랜드 소개가 열릴 자리 (다음 단계)
    E.summary.querySelector('.again').addEventListener('click', () => { try { sessionStorage.setItem('ieum.again', '1'); } catch (_) {} location.reload(); }); // 다시 엮으면 오프닝부터, 소개 문장은 건너뜀
  }

  // 간직하기 · 천 이미지와 요약, 덧붙인 한 줄만 담은 카드 (원문은 담지 않음)
  function wrapText(g, text, x, y, mw, lh) { let line = ''; for (const ch of text) { if (g.measureText(line + ch).width > mw && line) { g.fillText(line, x, y); y += lh; line = ch === ' ' ? '' : ch; } else line += ch; } if (line) { g.fillText(line, x, y); y += lh; } return y; }
  async function keep() {
    const Wc = 1080, Hc = 1350, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc; const g = cv.getContext('2d');
    const day = I.isDay(), ink = day ? '#2E271F' : '#EDE6D8', inkA = (a) => (day ? `rgba(46,39,31,${Math.min(1, a + 0.16)})` : `rgba(237,230,216,${a})`); // 지금 모드의 종이와 글씨로
    g.fillStyle = day ? '#F6F1E6' : '#0B0A09'; g.fillRect(0, 0, Wc, Hc);
    const rg = g.createRadialGradient(300, 260, 0, 300, 260, 900); rg.addColorStop(0, day ? 'rgba(239,168,119,.4)' : 'rgba(156,74,36,.32)'); rg.addColorStop(1, day ? 'rgba(239,168,119,0)' : 'rgba(156,74,36,0)'); g.fillStyle = rg; g.fillRect(0, 0, Wc, Hc);
    const rb = g.createRadialGradient(980, 1250, 0, 980, 1250, 900); rb.addColorStop(0, day ? 'rgba(157,183,210,.45)' : 'rgba(34,64,106,.35)'); rb.addColorStop(1, day ? 'rgba(157,183,210,0)' : 'rgba(34,64,106,0)'); g.fillStyle = rb; g.fillRect(0, 0, Wc, Hc);
    g.fillStyle = ink; g.font = '300 34px "Noto Serif KR", serif'; g.fillText('I E U M', 80, 110);
    g.fillStyle = inkA(0.5); g.font = '400 15px "IBM Plex Mono", monospace'; g.fillText('RELATIONSHIP LOOM · 한 사람과의 관계가, 한 장의 직조물이 됩니다', 80, 146);
    const aspect = Math.min(P.ph / P.pw, 2.4), ch = 860, cw = Math.min(460, ch / aspect), cx = 80, cy = 220, chh = cw * aspect;
    g.save(); g.shadowColor = day ? 'rgba(88,62,34,.45)' : 'rgba(0,0,0,.8)'; g.shadowBlur = 60; g.shadowOffsetY = 30; g.fillStyle = day ? '#8F8069' : '#000'; g.fillRect(cx + 8, cy + 8, cw - 16, chh - 16); g.restore();
    const sn = CL.ok && CL.snapshot(cw, 56); if (sn) g.drawImage(sn.canvas, cx - 56, cy - 56, sn.w, sn.h); else g.drawImage(P.canvas, cx, cy, cw, chh);
    const tx = cx + cw + 60, tw = Wc - tx - 70; let y = cy + 30;
    g.fillStyle = ink; g.font = '300 46px "Noto Serif KR", serif'; y = wrapText(g, st.title, tx, y + 20, tw, 58);
    g.fillStyle = inkA(0.6); g.font = '400 16px "IBM Plex Mono", monospace'; y = wrapText(g, `${st.me.name} · ${st.me.colorName}  ×  ${st.them.name} · ${st.them.colorName}`, tx, y + 10, tw, 26);
    if (st.motifs.size) y = wrapText(g, '무늬 — ' + [...st.motifs].slice(0, 6).join(' · '), tx, y + 2, tw, 26);
    y += 30;
    for (let c = 0; c < 4; c++) {
      const s = summaryOf(c); if (!s) continue;
      g.fillStyle = c === I.AMBER_CHAPTER ? (day ? '#A0590C' : '#FFC27A') : inkA(0.5); g.font = '500 15px "IBM Plex Mono", monospace'; g.fillText(`${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}`, tx, y); y += 30;
      g.fillStyle = ink; g.font = '300 22px "Noto Serif KR", serif'; y = wrapText(g, s, tx, y, tw, 34);
      if (st.added[c]) { g.fillStyle = day ? '#80600F' : '#F3D892'; y = wrapText(g, '+ ' + st.added[c], tx, y, tw, 34); }
      y += 22;
    }
    const d = new Date(); g.fillStyle = inkA(0.45); g.font = '400 15px "IBM Plex Mono", monospace';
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
    if (!ov) { ov = document.createElement('div'); ov.id = 'keepView'; document.getElementById('app').appendChild(ov); ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.x')) ov.hidden = true; }); }
    ov.hidden = false;
    ov.innerHTML = `<figure><img src="${url}" alt="간직한 천 카드"><figcaption>${S.mobile ? '이미지를 길게 눌러 저장하세요' : '이미지를 우클릭해 저장하세요'}</figcaption><button class="x pill" aria-label="닫기">닫기</button></figure>`;
  }
  function toast(m, over) { E.toast.textContent = m; E.toast.classList.toggle('over', !!over); E.toast.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => E.toast.classList.remove('on'), 2600); }

  /* ---------- 매 프레임: 천의 움직임 · HUD ---------- */
  let rowsHeard = 0;
  S.onFrame = (dt) => {
    if (S.loom && ++hudTick % 8 === 0) {
      const Lm = S.loom, n = Lm.rows.length - 1;
      E.hudRow.firstChild.innerHTML = `ROW <i>${pad(n)}</i> · ${Lm.lib ? I.weaveOf(Lm.lib.id).name : I.PATTERNS[Lm.pattern].name} · ${Lm.speed > 1 ? '<i>weaving</i>' : 'idle'}`;
    }
    if (P && !E.pieceStage.hidden && !RING.on) moveCloth(dt);
    const Lw = S.loom, wv = Lw && Lw.alpha > 0.5 && Lw.speed > 1; I.sound.weave(wv ? 1 : 0); /* 천이 짜이는 동안만 */
    const nR = Lw ? Lw.rows.length : 0; if (wv && nR > rowsHeard) I.sound.pass(); rowsHeard = nR; /* 한 단이 짜일 때마다 북이 지나가는 천 스침 */
  };

  /* ---------- 데모 (?demo · ?demo=fast) ---------- */
  const follow = () => { const a = E.answer, n = a.value.length; if (document.activeElement === a) a.setSelectionRange(n, n); a.scrollLeft = a.scrollWidth; }; // 직접 쓸 때처럼 글 끝이 늘 보이게
  async function demoType(text) {
    if (!text) text = '';
    const id = ++demoRun, live = async (ms) => (await beat(ms)) && id === demoRun && !!H.onSubmit; // 멈췄다 다시 눌러도 하나만 이어짐
    if (!(await live(FAST ? 250 : 1100 + Math.random() * 700))) return; // 쓰기 전에 잠깐 생각
    const chars = [...text], R = Math.random;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i], nx = chars[i + 1] || '';
      E.answer.value += ch; E.answer.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: ch })); follow();
      // 사람의 손: 한 글자씩 고르지 않은 박자로, 문장 끝과 쉼표에서는 숨을 고르고, 띄어쓰기 뒤에서 가끔 다음 말을 고름
      let ms = 78 + R() * 70;
      if (/[.!?…]/.test(ch) && nx !== '.' ) ms += 650 + R() * 650;
      else if (/[,，·]/.test(ch)) ms += 320 + R() * 380;
      else if (ch === ' ' && R() < 0.16) ms += 380 + R() * 720;
      else if (R() < 0.04) ms += 220 + R() * 300;
      if (!(await live(FAST ? 22 : ms))) return;
    }
    if (await live(FAST ? 200 : 900 + Math.random() * 600)) E.bar.requestSubmit(); // 다 쓴 글을 한 번 훑어보고 보냄
  }
  // 시나리오 마지막: CHAPTER 창이 열리면 이야기를 천천히 내려 읽고, 마지막 칸에 한 글자씩 써서 덧붙임
  const glide = (s, to, dur) => new Promise((done) => { // 읽는 속도로 부드럽게 스크롤 (사용자가 직접 움직이면 그 자리에서 멈춤)
    const from = s.scrollTop; let el = 0, prev = performance.now(), set = from;
    (function f(now) { if (!demo || Math.abs(s.scrollTop - set) > 2) return done(); if (!paused) el += now - prev; prev = now; const k = Math.min(1, el / dur); s.scrollTop = from + (to - from) * (0.5 - Math.cos(Math.PI * k) / 2); set = s.scrollTop; if (k < 1) requestAnimationFrame(f); else done(); })(prev);
  });
  async function demoAdd(ch, text) {
    const live = async (ms) => (await beat(ms)) && st.panelCh === ch && !E.panel.hidden && !st.added[ch], R = Math.random, F = FAST ? 0.3 : 1;
    if (!(await live(1300 * F))) return; // 창이 열리고 잠깐 바라봄
    const s = E.panel.querySelector('.story');
    if (s) {
      const to = s.scrollHeight - s.clientHeight, d = to - s.scrollTop, rd = (px) => Math.min(4200, Math.max(1600, (px / S.K) * 22)) * F; // 22ms/px 쯤 — 눈으로 따라 읽는 속도
      if (d > s.clientHeight * 0.6) { const mid = s.scrollTop + d * 0.55; await glide(s, mid, rd(d * 0.55)); if (!(await live((700 + R() * 400) * F))) return; await glide(s, to, rd(d * 0.45)); }
      else if (d > 4) await glide(s, to, rd(d));
      if (!(await live((900 + R() * 500) * F))) return; // 다 읽고 잠깐 생각
    }
    const inp = E.panel.querySelector('form input'); if (!inp) return;
    inp.focus({ preventScroll: true }); if (!(await live((700 + R() * 500) * F))) return;
    const chars = [...text];
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i]; inp.value += c; inp.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: c })); inp.setSelectionRange(inp.value.length, inp.value.length); inp.scrollLeft = inp.scrollWidth;
      let ms = 95 + R() * 80; // 메인 입력보다 조금 더 조심스럽게
      if (c === ' ' && R() < 0.3) ms += 380 + R() * 620; else if (R() < 0.05) ms += 220 + R() * 300;
      if (!(await live(FAST ? 30 : ms))) return;
    }
    if (await live((1000 + R() * 600) * F)) E.panel.querySelector('form').requestSubmit(); // 한 번 훑어보고 덧붙임
  }
  /* ---------- (v6) 반응이 읽히는 순간 · 무늬 사전 · 천 살피기(렌즈 · 깊이 들어가기) · 마음 한 땀 ---------- */
  const MEAN = { P1: '돌봄', P2: '함께 웃음', P3: '아끼는 마음', P4: '고마움', P5: '함께함', N1: '무심함', N2: '엇나간 말', N3: '하지 못한 말', N4: '복잡한 마음', N5: '닫힌 대화' };
  const HINT = { P1: '돌봐 준 순간을 떠올려 보세요', P2: '함께 웃었던 날은요?', P3: '아끼고 그리운 마음을 말해 보세요', P4: '고마웠던 일을 말해 보세요', P5: '함께한 일이나 약속은요?', N1: '무심했던 순간이 있었나요', N2: '마음과 다르게 말한 적은요?', N3: '하지 못한 말이 있나요', N4: '마음이 복잡했던 때', N5: '대화를 닫아 버린 순간' };
  const RX_IDS = ['P1', 'P2', 'P3', 'P4', 'P5', 'N1', 'N2', 'N3', 'N4', 'N5'];
  const RXC = { pos: '#E9C77B', neg: '#B9AFC9', mend: '#F0B86A' };
  const ordN = ['첫', '두 번째', '세 번째', '네 번째', '다섯 번째'];
  const ul = (w) => (w || '').replace(/…$/, '');

  // 밑줄빛: 반응을 일으킨 말은 금빛(긍정) · 연보라(부정), 문맥으로 뺀 말은 점선 + 한 줄 이유
  function markText(text, marks) {
    if (!text) return ''; if (!marks || !marks.length) return esc(text);
    const ms = marks.filter((m) => m.at >= 0 && m.end <= text.length && m.end > m.at).sort((a, b) => a.at - b.at); let o = '', p = 0;
    for (const m of ms) { if (m.at < p) continue; o += esc(text.slice(p, m.at)) + `<u class="mk ${m.k}"${m.why ? ` data-why="${esc(m.why)}" title="${esc(m.why)}"` : ''}>${esc(text.slice(m.at, m.end))}</u>`; p = m.end; }
    return o + esc(text.slice(p));
  }
  const ink = document.createElement('div'); ink.id = 'ink'; ink.setAttribute('aria-hidden', 'true'); ink.innerHTML = '<span></span>'; E.answer.after(ink);
  function placeInk() { const a = E.answer; Object.assign(ink.style, { left: a.offsetLeft + 'px', top: a.offsetTop + 'px', width: a.offsetWidth + 'px', height: a.offsetHeight + 'px' }); ink.firstChild.style.transform = `translateX(${-a.scrollLeft}px)`; }
  function paintInk(text, marks) { ink.firstChild.innerHTML = text && marks && marks.length ? markText(text, marks) : ''; placeInk(); }
  E.answer.addEventListener('scroll', placeInk); addEventListener('resize', placeInk);

  // 반응을 알아본 순간: 꼬리표(이름 · 마음)가 그 말 위에 잠깐 → 가루가 되어 북으로 흘러감 → 베틀이 그 반응으로 짬 (scene.js beat)
  const tagEl = document.createElement('div'); tagEl.id = 'rxTag'; document.body.appendChild(tagEl);
  function signal(s) {
    if (!s || !s.def) return; const id = s.id, neg = id[0] === 'N', col = neg ? RXC.neg : RXC.pos; found(id);
    SND.fx('rx' + id); if (S.loom) S.loom.sig = { col, t0: S.t + 0.8, neg };
    requestAnimationFrame(() => {
      const u = [...ink.querySelectorAll(`.mk.${neg ? 'neg' : 'pos'}`)].pop(), r = (u || E.answer).getBoundingClientRect();
      tagEl.textContent = `${I.REACT[id].name} · ${MEAN[id]}`; tagEl.className = 'on ' + (neg ? 'neg' : 'pos');
      tagEl.style.left = Math.max(16, Math.min(innerWidth - 16, u ? r.left + r.width / 2 : r.left + 60)) + 'px'; tagEl.style.top = r.top - 8 + 'px';
      clearTimeout(signal.t); signal.t = setTimeout(() => { if (S.loom && tagEl.classList.contains('on')) vanishText(tagEl.textContent, tagEl, () => S.loom.shuttle(), null, col); tagEl.className = ''; }, 320);
    });
  }

  // 무늬 사전: 천을 짜며 처음 만난 무늬가 채워짐 (브라우저에 남음)
  let dex = new Set(); try { dex = new Set(JSON.parse(localStorage.getItem('ieum.dex') || '[]')); } catch (_) {}
  st.found = new Set(); st.mends = [];
  E.hudRow.innerHTML = '<span class="rt"></span><button type="button" id="dexB" aria-label="무늬 사전 열기">무늬 사전 <i></i> / 10</button>';
  const dexB = E.hudRow.querySelector('#dexB'), dexN = () => (dexB.querySelector('i').textContent = dex.size); dexN();
  const newEl = document.createElement('div'); newEl.id = 'dexNew'; newEl.className = 'glass'; newEl.setAttribute('role', 'status'); document.body.appendChild(newEl);
  function found(id) {
    st.found.add(id); if (dex.has(id)) return; dex.add(id); try { localStorage.setItem('ieum.dex', JSON.stringify([...dex])); } catch (_) {} dexN();
    newEl.innerHTML = `<p class="k">새 무늬를 찾았어요</p><canvas></canvas><div><b>${I.REACT[id].name}</b><span>${MEAN[id]}</span></div>`; sample(id, newEl.querySelector('canvas'));
    newEl.classList.add('on'); clearTimeout(found.t); found.t = setTimeout(() => newEl.classList.remove('on'), 2400);
  }
  const SAMP = {};
  function sample(id, cv) { // 그 무늬가 실제로 짜인 견본 (지금 두 사람의 실로)
    const nW = 30, H = 14, cs = 4, me = I.vis(st.me.color || '#C47A4E'), th = I.vis(st.them.color || '#5C8C84'), g = I.isDay() ? '#D8CDB8' : '#2B2522', key = id + me + th + g;
    let rows = SAMP[key];
    if (!rows) {
      const neg = id[0] === 'N', mk = (x, y) => { const e = x < 2 || x >= nW - 2, c = { t: (x + y) % 2, col: e ? (y % 4 < 2 ? me : th) : g, raw: 1 }; if (e) c.edge = 1; // (v6.1) 부정 견본은 잔잔한 마름모 무늬 위에 짜서 밀림 · 빈 땀 · 구멍이 보이게
        else if (neg) { const k = Math.floor((x - 2) / 9), d = Math.abs(((x - 2) % 9) - 4) + Math.abs(y - 6.5); if (d >= 2.5 && d < 4.5) { c.col = k % 2 ? me : th; c.pat = 1; c.t = 1; } } return c; };
      let sd = 7; const B = { rows: Array.from({ length: H }, (_, y) => ({ cells: Array.from({ length: nW }, (_, x) => mk(x, y)) })), nW, cols: { me, them: th }, g, rand: () => (sd = (sd * 16807) % 2147483647) / 2147483647, ctx: {}, id: {}, shifted: (y, x) => mk(Math.max(0, Math.min(nW - 1, x)), y) };
      try { I.reactBand(B, [id], false); } catch (_) {} rows = SAMP[key] = B.rows;
    }
    cv.width = nW * cs; cv.height = H * cs; const x = cv.getContext('2d'); x.fillStyle = I.isDay() ? '#7D7364' : '#0B0908'; x.fillRect(0, 0, cv.width, cv.height); // 빈 땀 · 구멍은 천 뒤가 비쳐 보이게
    rows.forEach((r, y) => r.cells.forEach((c, k) => { if (c.t === 2) return; x.globalAlpha = c.t === 0 ? 0.8 : 1; x.fillStyle = c.col; x.fillRect(k * cs, y * cs, cs - 0.5, cs - 0.5); })); x.globalAlpha = 1;
  }
  const dexEl = document.createElement('div'); dexEl.id = 'dex'; dexEl.className = 'glass'; dexEl.setAttribute('role', 'dialog'); dexEl.setAttribute('aria-label', '무늬 사전'); dexEl.hidden = true; document.body.appendChild(dexEl);
  function openDex() {
    dexEl.innerHTML = `<button class="x" aria-label="닫기">×</button><p class="k">무늬 사전 · ${dex.size} / 10</p><h2>천에 남는 열 가지 무늬</h2><p class="sub">이야기 속 마음에 따라 짜이는 무늬예요. 아직 찾지 못한 무늬는 흐릿하게 남아 있어요.</p>
      <div class="grid">${RX_IDS.map((id) => { const got = dex.has(id); return `<div class="cell ${got ? 'got' : 'no'} ${id[0] === 'N' ? 'neg' : 'pos'}"><div class="sw"><canvas data-id="${id}"></canvas>${got ? '' : '<i>?</i>'}</div><b>${got ? I.REACT[id].name : '?'}</b><span>${got ? `${MEAN[id]} · ${I.REACT[id].sub}` : HINT[id]}</span></div>`; }).join('')}</div>`;
    dexEl.querySelectorAll('canvas').forEach((c) => sample(c.dataset.id, c)); dexEl.hidden = false; dexEl.querySelector('.x').addEventListener('click', closeDex);
  }
  function closeDex() { dexEl.hidden = true; } // 여닫는 소리는 다른 버튼과 같은 톡(전역 버튼 소리)
  dexB.addEventListener('click', () => (dexEl.hidden ? openDex() : closeDex()));

  // 천에 남은 반응 자리 (완성된 천 위의 비율 상자)
  /* (v8) 무늬가 실제로 짜인 높이: 반응 구간이 짜이는 도중 앞뒤로 밀리면(쓰다 멈춤 · 지웠다 다시 씀) 상자와 천의 무늬가 몇 단 어긋날 수 있어,
     구간이 계산한 칸(w.out)과 완성된 천의 칸을 위아래 ±12단에서 맞대어 가장 잘 맞는 높이를 씀. 어디에도 반 넘게 맞지 않으면 그 자리엔 테두리를 띄우지 않음 */
  function snapY(Lm, w, b) {
    if (!w.out) return 0; const same = (c, o) => c && o && c.t === o.t && (c.col === o.col || c.col === o.full || c.full === o.col);
    let best = null, bs = -1, tot = 0;
    for (let d = -12; d <= 12; d++) {
      let ok = 0, n = 0;
      for (let y = b[1]; y < b[1] + b[3]; y++) { const o = w.out[y]; if (!o) continue; for (let x = b[0]; x < b[0] + b[2]; x++) { const oc = o[x]; if (!oc || (oc.t !== 3 && !oc.neg)) continue; n++; const r = Lm.rows[w.r0 + y + d]; if (r && same(r.cells[x], oc)) ok++; } }
      if (!n) return 0; tot = n; const sc = ok - Math.abs(d) * 0.01; if (sc > bs) { bs = sc; best = d; }
    }
    return bs >= tot * 0.5 ? best : null;
  }
  function rxBoxes() {
    const Lm = S.loom; if (!P || !Lm) return []; const nW = Lm.nW, out = [];
    for (const w of Lm.wins) {
      if (!w.info || !w.started || w.goldOnly) continue;
      const add = (sign, s, b, m) => { const d = m ? 0 : snapY(Lm, w, b); if (d === null) return; if (d) b = [b[0], b[1] + d, b[2], b[3]]; out.push({ w, sign, s, m, ch: w.ch, u0: b[0] / nW, u1: (b[0] + b[2]) / nW, f0: P.at(w.r0 + b[1]) - 0.5 / P.rows, f1: P.at(w.r0 + b[1] + b[3] - 1) + 0.5 / P.rows }); };
      const M = w.mend || (w.over && w.add); if (M && M.res) add('mend', w.over ? w.pos : w.neg, M.res.box, M);
      const pin = w.info.pin; if (!pin || !pin.boxes || w.over) continue;
      for (const sg of ['neg', 'pos']) { const s = w[sg]; if (!s || (sg === 'neg' && w.mend && w.mend.res)) continue; for (const b of pin.boxes) if (b.sign === sg && b.w * b.h >= 3) add(sg, s, [b.x, b.y, b.w, b.h]); }
    }
    return out;
  }
  let boxP = null, boxL = [];
  const boxes = () => (boxP === P ? boxL : ((boxP = P), (boxL = rxBoxes())));
  function boxAtXY(x, y) {
    if (!P || !S.loom) return null; const u = (x - V.x) / V.w, f = (y - V.y) / V.h, pu = 1.2 / S.loom.nW, pf = 1.4 / P.rows; let best = null, ar = 9;
    for (const b of boxes()) if (u >= b.u0 - pu && u <= b.u1 + pu && f >= b.f0 - pf && f <= b.f1 + pf) { const a = (b.u1 - b.u0) * (b.f1 - b.f0) * (b.sign === 'mend' ? 0.5 : 1); if (a < ar) { ar = a; best = b; } }
    return best;
  }
  function ansOf(b) { const a = b.w.a, Lm = S.loom; if (!a) return { q: '', n: 0 }; return { q: a.q || '', n: Lm.answers.filter((x) => x.ch === a.ch).indexOf(a) + 1 }; }
  function boxHead(b) { const { n } = ansOf(b); return `${pad(b.ch + 1, 2)} ${I.CHAPTER_SHORT[b.ch]}${n ? ` · ${ordN[n - 1] || n + '번째'} 답` : ''}`; }
  function sentHTML(s) { const t = (s && s.sent) || '', w = ul(s && s.word); if (!w) return esc(t); const i = t.indexOf(w); return i < 0 ? esc(t) : markText(t, [{ at: i, end: i + w.length, k: s.id[0] === 'N' ? 'neg' : 'pos' }]); }
  function boxInfo(b) { // 이름 · 뜻 · 한 줄 이유
    const m = b.m, s = b.s, id = m ? m.pos : s.id;
    if (m) return { cls: 'mend', name: `마음 한 땀 · ${I.REACT[m.pos].name}`, mean: m.line ? `“${esc(m.line)}”` : '', why: m.given ? '전한 마음 · 금빛 매듭을 지었어요' : m.faint ? '마음이 무늬와 꼭 맞지 않아 옅은 점선 땀으로 남았어요' : b.w.over ? '빈 자리에 새로 더한 무늬' : '어긋났던 자리를 수선했어요' };
    return { cls: b.sign, name: I.REACT[id].name, mean: `${MEAN[id]} · ${I.REACT[id].sub}`, why: `‘${esc(ul(s.word))}’에서 ${MEAN[id]}${jong(MEAN[id]) ? '을' : '를'} 읽었어요` };
  }

  // 호버 안내: 반응 자리에 손을 대면 그 덩어리만 밝아지고(나머지 12% 어둡게) 0.15초 뒤 이유 카드
  const rxHi = document.createElement('div'); rxHi.id = 'rxHi'; E.pieceStage.appendChild(rxHi);
  const rxCard = document.createElement('div'); rxCard.id = 'rxCard'; rxCard.className = 'glass'; document.body.appendChild(rxCard);
  let hovB = null, hovT = 0, hovE = null;
  function cardHTML(b, full) {
    const f = boxInfo(b), { q } = ansOf(b);
    return `<p class="k">${boxHead(b)}</p><b class="${f.cls}">${f.name}</b><span class="mean">${f.mean}</span>${full && q ? `<p class="q">${esc(q)}</p>` : ''}${b.s && b.s.sent && !b.m ? `<p class="s">${sentHTML(b.s)}</p>` : ''}<p class="why">${f.why}</p>${b.sign === 'neg' ? '<button type="button" class="mendgo">마음 한 땀으로 수선하기 →</button>' : ''}<p class="go">무늬를 누르면 그 자리를 크게 볼 수 있어요 ›</p>`;
  }
  function fillCard(b, full) { rxCard.innerHTML = cardHTML(b, full); const g = rxCard.querySelector('.mendgo'); if (g) g.addEventListener('click', () => { const w = b.w; hideHover(); openMend({ w }); }); }
  function placeCard() {
    if (!hovB) return; const k = S.K, lx = (LN.on ? LN.x + LN.r + 18 : (hovE ? hovE[0] / k + 22 : V.x + V.w * hovB.u1 + 18)) * k, ly = (LN.on ? LN.y - LN.r : hovE ? hovE[1] / k - 24 : V.y + V.h * hovB.f0) * k, w = rxCard.offsetWidth || 300;
    rxCard.style.left = (lx + w > innerWidth - 12 ? Math.max(12, lx - w - (LN.on ? 2 * LN.r * k + 36 : 44)) : lx) + 'px'; rxCard.style.top = Math.max(12, Math.min(innerHeight - rxCard.offsetHeight - 12, ly)) + 'px';
  }
  function frameBox(el, b) { const cw = V.w / (S.loom ? S.loom.nW : 60), p = Math.max(10, cw * 1.6); Object.assign(el.style, { left: V.x + V.w * b.u0 - p + 'px', top: V.y + V.h * b.f0 - p + 'px', width: V.w * (b.u1 - b.u0) + 2 * p + 'px', height: V.h * (b.f1 - b.f0) + 2 * p + 'px' }); el.style.setProperty('--c', RXC[b.sign]); } // (v6.1) 무늬를 넉넉히 감싸게: 둘레로 1.6칸(최소 10px)
  function placeHi() { if (hovB) frameBox(rxHi, hovB); }
  function showHover(b, e) {
    if (e) hovE = [e.clientX, e.clientY];
    if (b === hovB) { if (b && !rxCard.matches(':hover')) placeCard(); return; }
    if (!b) { if (hovB) { clearTimeout(hovT); hovT = setTimeout(() => { if (!rxCard.matches(':hover')) hideHover(); }, 380); } return; }
    hovB = b; clearTimeout(hovT); rxCard.classList.remove('on'); placeHi(); rxHi.classList.add('on');
    hovT = setTimeout(() => { if (hovB !== b) return; fillCard(b, true); placeCard(); rxCard.classList.add('on'); }, 150);
  }
  function hideHover() { hovB = null; clearTimeout(hovT); rxCard.classList.remove('on'); rxHi.classList.remove('on'); }
  rxCard.addEventListener('pointerleave', () => { if (!overCloth) hideHover(); });

  // 렌즈: 결과 화면에서 천 위에 손을 대면 늘 따라다니는 둥근 확대경(2.6배 · 바깥 38% 어둡게). 반응 자리에서 두 번 맥박, 1.2초 머물면 커지며 질문과 문장 전체
  const lens = document.createElement('canvas'); lens.id = 'lens'; E.pieceStage.appendChild(lens);
  const LN = { on: false, x: 0, y: 0, r: 110, b: null, since: 0, big: true };
  let lensHinted = false; try { lensHinted = localStorage.getItem('ieum.lens') === '1'; } catch (_) {}
  function clothHint(force) {
    if (lensHinted && !force) return; lensHinted = true; try { localStorage.setItem('ieum.lens', '1'); } catch (_) {}
    const t = E.clothTip, old = t.textContent; t.textContent = '천에 손을 대고 천천히 움직여 보세요'; t.classList.remove('hidden'); setTimeout(() => { if (t.textContent.startsWith('천에 손을')) t.textContent = old; }, 4000);
  }
  const hoverOK = () => !!(P && st.title && !DV.on && !DV.peek && !grab && !pinch && !RING.on && !LIB.on && !(I.brand && I.brand.mode !== 'closed') && mendEl.hidden && dexEl.hidden);
  const lensOK = () => hoverOK() && E.panel.hidden; // (v6.1) 장 창(CHAPTER)이 열려 있을 때는 이미 휠로 가까이 볼 수 있어 렌즈 없이 금빛 테두리만
  function lensAt(x, y, e) {
    LN.x = x; LN.y = y; if (LN.on && lensOK()) clothHint();
    const b = hoverOK() ? boxAtXY(x, y) : null;
    if (b !== LN.b) { LN.b = b; LN.since = S.t; if (b && lensOK()) SND.fx('pulse'); }
    showHover(b, e);
  }
  E.pieceTilt.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || grab || DV.on) return; const [x, y] = at(e); LN.on = true; lensAt(x, y, e); });
  E.pieceTilt.addEventListener('pointerleave', () => { LN.on = false; LN.b = null; showHover(null); });
  function drawLens() {
    const show = LN.on && lensOK(); lens.classList.toggle('on', show); if (!show) return;
    LN.r = S.mobile ? 84 : 110; const R = LN.r, d = Math.ceil(R * 2), dpr = Math.min(2, devicePixelRatio || 1);
    if (lens.width !== Math.ceil(d * dpr)) lens.width = lens.height = Math.ceil(d * dpr);
    const cy = S.mobile ? LN.y - 90 : LN.y; Object.assign(lens.style, { width: d + 'px', height: d + 'px', left: LN.x - R + 'px', top: cy - R + 'px' });
    const g = lens.getContext('2d'), Lm = S.loom, cv = P.canvas, sx = cv.width / P.pw, m = CL.ok ? (P.pw - Lm.cw) / 2 : 0, wv = CL.ok ? Lm.cw : P.pw;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, d, d); g.save(); g.beginPath(); g.arc(R, R, R - 1, 0, 7); g.clip();
    g.fillStyle = I.isDay() ? '#EFE7D6' : '#0B0A09'; g.fillRect(0, 0, d, d);
    const u = (LN.x - V.x) / V.w, f = (LN.y - V.y) / V.h, sc = ((V.w / wv) * 2.6) / sx; // 화면 1px = 원본 1/sc px
    g.imageSmoothingEnabled = false; g.drawImage(cv, (m + u * wv) * sx - R / sc, f * cv.height - R / sc, (2 * R) / sc, (2 * R) / sc, 0, 0, d, d);
    const am = P.ranges[I.AMBER_CHAPTER]; if (am && f >= am[0] && f <= am[1]) { g.fillStyle = 'rgba(232,150,70,.15)'; g.fillRect(0, 0, d, d); } // 03 아쉬움 띠에서는 렌즈에 엠버빛
    if (LN.b) {
      const col = RXC[LN.b.sign], k = (S.t - LN.since) / 0.55; g.strokeStyle = col;
      if (k < 2) { g.globalAlpha = 0.9 * Math.sin(Math.PI * (k % 1)); g.lineWidth = 3; g.beginPath(); g.arc(R, R, R * (0.45 + 0.45 * (k % 1)), 0, 7); g.stroke(); }
      g.globalAlpha = 1;
    }
    g.restore(); g.strokeStyle = LN.b ? RXC[LN.b.sign] : 'rgba(255,240,215,.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(R, R, R - 1, 0, 7); g.stroke();
  }

  // 깊이 들어가기: 반응 자리를 누르면 1.4초에 걸쳐 천 폭의 4배쯤으로 다가가 그 자리 하나만. 휠로 다음 · 앞 자리, Esc · 바깥 누르기로 1초에 걸쳐 나옴
  const DV = { on: false, c: 0, u: 0.5, f: 0.5, list: [], i: 0, lock: 0 };
  const deepEl = document.createElement('div'); deepEl.id = 'deep'; deepEl.innerHTML = '<div class="shade"></div><div class="txt"></div><canvas class="mini" aria-hidden="true"></canvas><button type="button" class="out" aria-label="천 전체로 돌아가기">×</button>'; document.body.appendChild(deepEl);
  function deepList() { const seen = new Set(); return boxes().filter((b) => { const k = b.m || b.s; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.f0 - b.f0); }
  const dvHi = document.createElement('div'); dvHi.id = 'dvHi'; E.pieceStage.appendChild(dvHi); // (v6.1) 깊이 보기 · 수선 뒤 살펴보기: 지금 이야기하는 무늬에 금빛 테두리(손을 대지 않아도)
  const FB = { u0: 0, u1: 0, f0: 0, f1: 0, sign: 'pos', src: null }; // (v7) 테두리는 천 위의 자리로 옮겨 가고(카메라와 같은 1초 inOut), 화면 자리는 매 프레임 천에서 다시 계산 → 늦게 따라오거나 지나쳤다 돌아오지 않음
  function flashFrame() { dvHi.classList.remove('flash'); void dvHi.offsetWidth; dvHi.classList.add('flash'); }
  function deepView() { const zk = DV.peek ? 2.2 : S.mobile ? 3 : 4, W4 = B.w * zk, H4 = (W4 * B.h) / B.w, T = { w: W4, h: H4, x: (DV.peek || S.mobile ? S.W * 0.5 : S.W * 0.64) - DV.u * W4, y: S.VH * (S.mobile ? 0.36 : 0.5) - DV.f * H4 }; for (const p of ['x', 'y', 'w', 'h']) V[p] = U.lerp(V[p], T[p], DV.c); }
  function deepIn(b) {
    const L = deepList(); if (!L.length || DV.on) return; DV.list = L; DV.i = Math.max(0, L.findIndex((x) => (b.m ? x.m === b.m : x.s === b.s)));
    const t = L[DV.i]; DV.u = (t.u0 + t.u1) / 2; DV.f = (t.f0 + t.f1) / 2; DV.on = true; DV.lock = S.t + 1.4; hideHover(); LN.on = false;
    document.body.classList.add('deep'); deepText(); deepEl.classList.remove('txton'); SND.fx('zoomIn');
    const g = (DV.gen = (DV.gen || 0) + 1), live = () => DV.on && !DV.leaving && DV.gen === g; // (v6.1) 들어가는 도중 Esc · 바깥 누르기가 오면 남은 단계는 하지 않음
    setTimeout(() => { if (!live()) return; tween(DV, { c: 1 }, 1600, 'inOut'); setTimeout(() => { if (live()) { deepEl.classList.add('on', 'txton'); flashFrame(); } }, 900); }, 280); // 주변이 먼저 옅어진 뒤 다가감(한꺼번에 하면 첫 순간이 버벅였음)
  }
  function deepGo(d) {
    const i = DV.i + d; if (!DV.on || i < 0 || i >= DV.list.length || S.t < DV.lock) return; DV.i = i; DV.lock = S.t + 1.4; const t = DV.list[i];
    deepEl.classList.remove('txton'); SND.fx('turn'); tween(DV, { u: (t.u0 + t.u1) / 2, f: (t.f0 + t.f1) / 2 }, 1000, 'inOut'); setTimeout(() => { if (DV.on && !DV.leaving) { deepText(); flashFrame(); } }, 620);
  }
  async function deepOut() { if (!DV.on || DV.leaving) return; DV.leaving = true; DV.gen = (DV.gen || 0) + 1; deepEl.classList.remove('on', 'txton'); await wait(260); SND.fx('zoomOut'); await tween(DV, { c: 0 }, 1000, 'inOut'); DV.on = DV.leaving = false; document.body.classList.remove('deep'); }
  function deepText() {
    const b = DV.list[DV.i], f = boxInfo(b), { q } = ansOf(b), s = b.s;
    deepEl.querySelector('.txt').innerHTML = `<p class="k">${boxHead(b)}</p>${q ? `<p class="q">${esc(q)}</p>` : ''}${b.m ? (b.m.line ? `<p class="s">“${esc(b.m.line)}”</p>` : '') : s && s.sent ? `<p class="s">${sentHTML(s)}</p>` : ''}<p class="m"><b class="${f.cls}">${f.name}</b><span>${b.m ? f.why : f.mean}</span></p>${b.sign === 'neg' ? '<button type="button" class="mendgo">마음 한 땀으로 수선하기 →</button>' : ''}<div class="nav">${DV.i < DV.list.length - 1 ? '<button type="button" class="next">다음 자리 ↓</button>' : ''}<span>${DV.i + 1} / ${DV.list.length}</span></div>`;
    if (deepEl.classList.contains('on')) deepEl.classList.add('txton');
    const g = deepEl.querySelector('.mendgo'); if (g) g.addEventListener('click', () => { const w = b.w; deepOut().then(() => openMend({ w })); });
    const nx = deepEl.querySelector('.next'); if (nx) nx.addEventListener('click', () => deepGo(1));
  }
  function drawMini() {
    const c = deepEl.querySelector('.mini'), w = 64, h = Math.round((w * P.ph) / P.pw); if (c.width !== w * 2) { c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px'; }
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.globalAlpha = 0.85; g.drawImage(P.canvas, 0, 0, c.width, c.height); g.globalAlpha = 1;
    const x0 = -V.x / V.w, x1 = (S.W - V.x) / V.w, y0 = -V.y / V.h, y1 = (S.VH - V.y) / V.h; g.strokeStyle = '#E9C77B'; g.lineWidth = 2; g.strokeRect(Math.max(0, x0) * c.width, Math.max(0, y0) * c.height, (Math.min(1, x1) - Math.max(0, x0)) * c.width, (Math.min(1, y1) - Math.max(0, y0)) * c.height);
  }
  deepEl.querySelector('.out').addEventListener('click', deepOut);
  deepEl.querySelector('.shade').addEventListener('click', deepOut);
  addEventListener('wheel', (e) => { if (!DV.on) return; e.preventDefault(); e.stopImmediatePropagation(); if (Math.abs(e.deltaY) < 4 || S.t < DV.lock) return; if (e.deltaY < 0 && DV.i === 0) return deepOut(); deepGo(e.deltaY > 0 ? 1 : -1); }, { passive: false, capture: true }); // (v7) 휠을 당기면 다음 자리, 밀면 앞 자리 (맨 앞에서 밀면 나옴)
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (DV.on) { e.stopImmediatePropagation(); deepOut(); } else if (!mendEl.hidden) { e.stopImmediatePropagation(); closeMend(); } else if (!dexEl.hidden) { e.stopImmediatePropagation(); closeDex(); } }, true);
  addEventListener('pointerdown', (e) => { if (DV.on && !DV.leaving && !E.pieceTilt.contains(e.target) && !deepEl.querySelector('.txt').contains(e.target) && !deepEl.querySelector('.out').contains(e.target)) deepOut(); }, true);
  (function v6Loop() {
    if (P && !E.pieceStage.hidden) { drawLens(); if (hovB) placeHi(); if (rings.length) placeRings(); if (DV.on) drawMini(); const fb = DV.on ? DV.list[DV.i] : DV.peek, show = !!fb && DV.c > 0.6; if (fb) { if (fb !== FB.src) { const to = { u0: fb.u0, u1: fb.u1, f0: fb.f0, f1: fb.f1 }; if (FB.src && dvHi.classList.contains('on') && DV.on) tween(FB, to, 1000, 'inOut'); else Object.assign(FB, to); FB.src = fb; } FB.sign = fb.sign; frameBox(dvHi, FB); } else FB.src = null; dvHi.classList.toggle('on', show); }
    // (v6.1) 지킴이: 조작이 겹쳐도 어두운 막이 남아 멈춰 보이지 않게
    if (!DV.on && !DV.peek) { if (document.body.classList.contains('deep') && DV.c < 0.02) document.body.classList.remove('deep'); if (deepEl.classList.contains('on')) deepEl.classList.remove('on', 'txton'); }
    if (!hovB && rxHi.classList.contains('on')) rxHi.classList.remove('on'); if (hovB && !hoverOK()) hideHover();
    if (E.pieceStage.hidden || RING.on || LIB.on) { LN.on = false; if (DV.on && !DV.leaving) { DV.on = false; DV.c = 0; document.body.classList.remove('deep'); } }
    requestAnimationFrame(v6Loop);
  })();

  // 마음 한 땀 (12-2): 자리 고르기 → 무늬 고르기 → 마음 한 줄 → 수선 → 전하기
  const REC = { N5: ['P4', 'P1'], N3: ['P2'], N2: ['P3', 'P5'], N4: ['P1'], N1: ['P5', 'P1'] };
  const SAY = { P1: ['“밥은 챙겨 먹었어?”', '“따뜻하게 입어”', '“괜찮아, 내가 있잖아”'], P2: ['“그때 진짜 재밌었다”', '“같이 웃었던 거 기억나?”'], P3: ['“보고 싶어”', '“소중해”', '“늘 자랑스러워”'], P4: ['“고마워”', '“덕분에”', '“와 줘서 고마워”'], P5: ['“다음에 같이 ~하자”', '“우리 둘이”'] };
  const DO = { P1: '먼저 안부 묻기 · 챙겨 주기 · 안아 주기', P2: '함께 웃을 일 · 추억 꺼내기', P3: '먼저 연락하기 · 마음 말하기', P4: '고마운 일을 구체적으로 말하기', P5: '약속 잡고 지키기 · 곁에 있기' };
  const MF = { w: null, ch: -1, pos: null, line: '', step: 1, edit: null, ok: false, rec: null };
  const mendEl = document.createElement('div'); mendEl.id = 'mend'; mendEl.className = 'glass'; mendEl.setAttribute('role', 'dialog'); mendEl.setAttribute('aria-label', '마음 한 땀'); mendEl.hidden = true; document.body.appendChild(mendEl);
  const negSpots = () => { const seen = new Set(); return boxes().filter((b) => b.sign === 'neg' && !seen.has(b.w) && seen.add(b.w)); };
  // (v6.1) 마음 한 줄은 넓게 읽음: 고른 무늬의 말(예시 문장이 아니어도 그 뜻의 낱말) → 꼭 맞음 · 다른 긍정의 말이라도 마음이 담기면 그대로 수놓음 · 부정만 있거나 마음이 읽히지 않을 때만 옅은 점선 땀
  const STEM = { P1: /챙기|챙겨|걱정|괜찮|아프지|따뜻|밥|안부|건강|보살|돌봐|돌볼|쉬어|힘내|응원|안아|지켜|보듬|위로|토닥|감싸|조심/, P2: /웃|재밌|재미있|즐거|즐겁|행복|신나|신났|추억|기억나|놀자|놀러|장난|설레|기뻐|기쁘|좋았/, P3: /사랑|보고 ?싶|그립|그리워|소중|아껴|아끼|자랑|좋아해|예뻐|생각나|생각해|미안|아낀|귀해|최고/, P4: /고마|감사|덕분|고맙|땡큐|은혜|잊지 않|갚/, P5: /같이|함께|우리|약속|언제든|곁|옆에|만나|가자|하자|여행|자주|매일|다음에|또 /, };
  function matchPos(v, id) {
    const hits = I.readStory(v, { level: 2, them: st.them.name }), pos = hits.filter((h) => h.id[0] === 'P' && !h.flip), negOnly = !pos.length && hits.some((h) => h.id[0] === 'N' && !h.flip);
    if (pos.some((h) => h.id === id) || STEM[id].test(v)) return 'ok'; if (negOnly) return '';
    if (pos.length || Object.values(STEM).some((re) => re.test(v))) return 'near'; return v.replace(/\s/g, '').length >= 10 ? 'near' : ''; // 열 자 넘게 마음을 적었으면 그 마음으로
  }
  function openMend(o = {}) {
    if (st.mends.length >= 5 && !o.edit) { toast('마음 한 땀은 천 하나에 다섯 번까지 더할 수 있어요'); return; }
    if (o.w && !o.edit && st.mends.some((m) => m.win === o.w)) { const m = st.mends.find((x) => x.win === o.w); o = { edit: m }; }
    const ed = o.edit; Object.assign(MF, { w: ed ? (ed.win.over ? null : ed.win) : o.w || null, ch: ed ? ed.ch : o.ch ?? -1, pos: ed ? ed.pos : null, line: ed ? ed.line : '', edit: ed || null, rec: ed || null, step: ed ? 3 : o.w ? 2 : 1 });
    hideHover(); LN.on = false; mendEl.hidden = false; SND.fx('open'); renderMend();
  }
  function closeMend() { if (!mendEl.hidden) SND.fx('close'); mendEl.hidden = true; ringsOff(); }
  /* (v8) 창을 열어 둔 채 다른 버튼(다른 직조물 구경하기 · 홈 · 장 넘기기 등)이나 천을 누르면 창이 0.28초에 걸쳐 조용히 사라짐. 바느질이 진행 중일 때(away)와 창을 여는 버튼은 제외 */
  addEventListener('click', (e) => {
    if (mendEl.hidden || mendEl.classList.contains('away')) return; const t = e.target; if (!t || !t.closest || mendEl.contains(t) || t.closest('.mendask, .mendrow .ed, .mendgo')) return;
    if (!t.closest('button, a, [role="button"], [role="menuitem"], [role="switch"], canvas')) return;
    ringsOff(); const a = mendEl.animate ? mendEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-out' }) : null;
    if (a) a.onfinish = () => { mendEl.hidden = true; }; else mendEl.hidden = true;
  }, true);
  function renderMend() {
    const them = st.them.call || st.them.name, R = (id) => I.REACT[id].name; let body = '';
    if (MF.step === 1) {
      const ns = negSpots();
      body = `<h2>어디에 마음 한 땀을 더할까요?</h2><p class="sub">천 위에서 숨 쉬듯 빛나는 자리가 마음이 어긋났던 자리예요.</p><div class="spots">${ns.map((b, i) => `<button type="button" class="spot neg" data-i="${i}"><b>${R(b.s.id)}${st.mends.some((m) => m.win === b.w) ? '<em>수선함</em>' : ''}</b><span>${boxHead(b)} · ‘${esc(ul(b.s.word))}’</span></button>`).join('')}${[0, 1, 2, 3].filter((c) => P.ranges[c]).map((c) => `<button type="button" class="spot add" data-ch="${c}"><b>빈 자리에 새 무늬</b><span>${pad(c + 1, 2)} ${I.CHAPTER_SHORT[c]}</span></button>`).join('')}</div>`;
      ringsOn(ns);
    } else ringsOff();
    if (MF.step === 2) {
      const negId = MF.w && MF.w.neg && MF.w.neg.id, rec = (negId && REC[negId]) || [], ids = [...rec, ...['P1', 'P2', 'P3', 'P4', 'P5'].filter((i) => !rec.includes(i))];
      body = `<h2>어떤 무늬로 ${MF.w ? '수선할까요' : '더할까요'}?</h2><p class="sub">${MF.w ? `${R(negId)} 자리에 덧대어 수놓아요. 어긋났던 흔적은 지우지 않고, 수선한 자국으로 남아요.` : '무늬마다 짜이는 말과 행동이 있어요.'}</p><div class="pats">${ids.map((id) => `<button type="button" class="pat" data-id="${id}"><canvas data-id="${id}"></canvas><div><b>${R(id)}${rec.includes(id) ? '<em>추천</em>' : ''}</b><span class="say">이런 말 — ${SAY[id].join(' · ')}</span><span class="do">이런 행동 — ${DO[id]}</span></div></button>`).join('')}</div><button type="button" class="back">‹ 자리 다시 고르기</button>`;
    }
    if (MF.step === 3) body = `<h2>${R(MF.pos)}에 담을 마음 한 줄</h2><p class="sub">${esc(them)}${ege()} 하고 싶은 말을 적어 주세요. 80자까지.</p><form><input type="text" maxlength="80" enterkeyhint="send" aria-label="마음 한 줄" value="${esc(MF.line)}"><button aria-label="수놓기">→</button></form><p class="chk" aria-live="polite"></p>${MF.edit ? '' : '<button type="button" class="back">‹ 무늬 다시 고르기</button>'}`;
    if (MF.step === 4) body = `<h2>이 마음을 ${esc(them)}${ege()} 전해 볼까요?</h2><p class="sub">“${esc(MF.line)}”</p><div class="give"><button type="button" class="pill solid share">메시지로 보내기</button><button type="button" class="pill say">직접 말할게요</button><button type="button" class="pill later">다음에</button></div><p class="soon" hidden>아직 구현 중이에요</p><div class="when" hidden><input type="date" aria-label="전할 날"><button type="button" class="pill ics">일정에 담기</button></div>`;
    mendEl.innerHTML = `<button class="x" aria-label="닫기">×</button><p class="k">마음 한 땀 · ${MF.step} / 4</p>${body}`; bindMend();
  }
  function bindMend() {
    const q = (s) => mendEl.querySelector(s);
    q('.x').addEventListener('click', closeMend);
    mendEl.querySelectorAll('.back').forEach((b) => b.addEventListener('click', () => { MF.step--; renderMend(); }));
    mendEl.querySelectorAll('.spot').forEach((b) => b.addEventListener('click', () => { if (b.dataset.ch) { MF.w = null; MF.ch = +b.dataset.ch; } else { const w = negSpots()[+b.dataset.i].w, m = st.mends.find((x) => x.win === w); if (m) return openMend({ edit: m }); MF.w = w; MF.ch = w.ch; } MF.step = 2; SND.fx('tap'); renderMend(); }));
    mendEl.querySelectorAll('canvas[data-id]').forEach((c) => sample(c.dataset.id, c));
    mendEl.querySelectorAll('.pat').forEach((b) => b.addEventListener('click', () => { MF.pos = b.dataset.id; MF.step = 3; SND.fx('tap'); renderMend(); }));
    const f = q('form');
    if (f) {
      const inp = f.querySelector('input'), chk = q('.chk'), p = MF.pos;
      const check = () => { const v = inp.value.trim(); MF.line = v; const mt = v ? matchPos(v, p) : ''; MF.ok = !!mt; chk.className = 'chk ' + (v ? (MF.ok ? 'ok' : 'no') : ''); chk.textContent = !v ? '' : mt === 'ok' ? `✓ ${MEAN[p]}${jong(MEAN[p]) ? '이' : '가'} 담겼어요 — ${I.REACT[p].name}${ro(I.REACT[p].name)} 수놓아요` : mt === 'near' ? `✓ 마음이 담겼어요 — ${I.REACT[p].name}${ro(I.REACT[p].name)} 수놓아요` : `${SAY[p][0]} 같은 말이면 ${I.REACT[p].name}${ro(I.REACT[p].name)} 짜여요 · 이대로 보내면 옅은 점선 땀만 남아요`; };
      inp.addEventListener('input', check); check(); if (matchMedia('(pointer: fine)').matches) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }
      f.addEventListener('submit', (e) => { e.preventDefault(); if (inp.value.trim()) applyMend(inp); });
    }
    if (q('.share')) {
      q('.share').addEventListener('click', () => { const n = q('.soon'); n.hidden = false; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); }); // (v7) 메시지 보내기는 아직 만들지 않음: 아래에 작게 안내만
      q('.say').addEventListener('click', giveDone);
      q('.later').addEventListener('click', () => { q('.when').hidden = false; const d = new Date(Date.now() + 864e5 * 7); q('.when input').value = d.toISOString().slice(0, 10); });
      q('.ics').addEventListener('click', () => { const d = q('.when input').value; if (!d) return; ics(d); closeMend(); toast('일정에 담았어요 · 그날 마음을 전해 보세요'); });
    }
  }
  function centerOf(w, ch) { const b = w && boxes().find((x) => x.w === w), r = P.ranges[ch]; return b ? [(b.u0 + b.u1) / 2, (b.f0 + b.f1) / 2] : [0.5, r ? (r[0] + r[1]) / 2 : 0.5]; }
  async function applyMend(inp) {
    const Lm = S.loom, pos = MF.pos, line = MF.line, faint = !MF.ok, [cu, cf] = centerOf(MF.w, MF.ch);
    vanishText(line, inp, () => [V.x + V.w * cu, V.y + V.h * cf], null, '#F3D892'); SND.fx('mend');
    let rec = MF.rec; if (rec) Object.assign(rec, { pos, line, faint }); else { rec = { pos, line, faint, given: false, at: Date.now(), ch: MF.w ? MF.w.ch : MF.ch }; st.mends.push(rec); }
    if (MF.w) { const w = (rec.win = MF.w); w.mend = { pos, faint, given: rec.given, line }; Lm.computeWin(w, true); refresh(w); }
    else {
      let w = rec.win;
      if (!w) { const rows = Lm.rows.filter((r) => r.done && r.ch === rec.ch && r.o !== 'line'), mid = rows.length ? rows[Math.floor(rows.length / 2)].i : Lm.live.i - 6; w = { r0: Math.max(0, mid - 6), rows: 12, over: true, ch: rec.ch, seed: 991 + st.mends.length, started: true, t0: -9, a: null, neg: null }; Lm.wins.push(w); rec.win = w; }
      w.pos = { id: pos, def: I.REACT[pos], sg: 'pos', word: '', sent: line }; w.add = { pos, faint, given: rec.given, line }; Lm.computeWin(w, true);
    }
    MF.rec = rec; mendEl.classList.add('away'); await wait(700); buildPiece(); if (st.panelCh >= 0) { setHot(st.panelCh); renderPanel(); } else if (st.view === 'summary') renderSummary();
    await peekAt(rec.win); mendEl.classList.remove('away');
    toast(`${I.REACT[pos].name}${ro(I.REACT[pos].name)} 그 자리를 ${rec.win.over ? '채웠어요' : '수선했어요'}`);
    MF.step = 4; renderMend();
  }
  async function peekAt(w) { // (v6.1) 수선한 자리로 화면이 부드럽게 다가가 금빛 테두리가 두 번 반짝 → 다시 천 전체로
    const b = boxes().find((x) => x.w === w && (x.m || x.sign === 'mend')) || boxes().find((x) => x.w === w); if (!b) return;
    DV.u = (b.u0 + b.u1) / 2; DV.f = (b.f0 + b.f1) / 2; DV.peek = b; hideHover(); LN.on = false;
    await tween(DV, { c: 1 }, 1300, 'inOut'); flashFrame(); SND.fx('pulse'); await wait(1900); await tween(DV, { c: 0 }, 1000, 'inOut'); DV.peek = null;
  }
  function refresh(w) { const Lm = S.loom; for (const g of Lm.wins) if ((g.goldOnly || g.over) && g !== w && g.r0 < w.r0 + w.rows && g.r0 + g.rows > w.r0) Lm.computeWin(g, true); }
  function giveDone() {
    const rec = MF.rec; if (!rec) return closeMend(); rec.given = true; const M = rec.win.mend || rec.win.add; if (M) M.given = true; S.loom.computeWin(rec.win, true); refresh(rec.win);
    buildPiece(); if (st.panelCh >= 0) renderPanel(); else if (st.view === 'summary') renderSummary(); closeMend(); toast('전한 마음에 금빛 매듭을 지었어요');
  }
  function removeMend(m) {
    const Lm = S.loom, w = m.win; if (w.over) { Lm.wins.splice(Lm.wins.indexOf(w), 1); Lm.repaint(w.r0, w.r0 + w.rows); } else { w.mend = null; Lm.computeWin(w, true); refresh(w); }
    st.mends.splice(st.mends.indexOf(m), 1); buildPiece(); if (st.panelCh >= 0) renderPanel(); toast('마음 한 땀을 거두었어요');
  }
  function ics(d) {
    const day = d.replace(/-/g, ''), them = st.them.call || st.them.name, txt = (s) => s.replace(/[\\,;]/g, (c) => '\\' + c);
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IEUM//Loom//KO', 'BEGIN:VEVENT', `UID:${Date.now()}@ieum`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${txt(them + ege() + ' 마음 전하기')}`, `DESCRIPTION:${txt(MF.line)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = 'ieum-마음-한-땀.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  let rings = [];
  function ringsOn(ns) { ringsOff(); rings = ns.map((b) => { const d = document.createElement('div'); d.className = 'mring'; E.pieceStage.appendChild(d); return { d, b }; }); placeRings(); }
  function ringsOff() { rings.forEach((r) => r.d.remove()); rings = []; }
  function placeRings() { for (const { d, b } of rings) { const cx = V.x + (V.w * (b.u0 + b.u1)) / 2, cy = V.y + (V.h * (b.f0 + b.f1)) / 2, r = Math.max(13, V.w * (b.u1 - b.u0) * 0.75, V.h * (b.f1 - b.f0) * 0.75); Object.assign(d.style, { left: cx - r + 'px', top: cy - r + 'px', width: 2 * r + 'px', height: 2 * r + 'px' }); } }
  function chapHTML(ch) { const a = (st.answers[ch] || []).filter((x) => x.a).map((x) => markText(x.a, x.marks)); if (ch === I.AMBER_CHAPTER) st.amberExtra.forEach((x) => x.a && a.push(esc(x.a))); return a.join('\n'); }
  function mendRows(ch) { return st.mends.filter((m) => m.ch === ch).map((m) => `<div class="added mendrow" data-k="${st.mends.indexOf(m)}">+ 마음 한 땀 · ${esc(m.line)}<button type="button" class="ed">고치기</button><button type="button" class="del">지우기</button></div>`).join(''); }
  function mendCount() { const n = (f) => st.mends.filter(f).length, l = [['수선', n((m) => !m.win.over)], ['더한 무늬', n((m) => m.win.over)], ['전한 마음', n((m) => m.given)]].filter((x) => x[1]); return l.map(([k, v]) => `${k} ${v}`).join(' · '); }
  function skipBtn(fn) { const b = document.createElement('button'); b.type = 'button'; b.id = 'skipF'; b.textContent = '건너뛰기'; document.body.appendChild(b); requestAnimationFrame(() => b.classList.add('on')); b.addEventListener('click', () => { fn(); b.classList.remove('on'); SND.fx('tap'); }); return b; }

  // 시연의 끝 (15): 이름을 붙인 뒤 렌즈로 천을 훑고 → 구멍에 깊이 들어가 → 03의 빈 땀 · 엇갈림을 거쳐 → 구멍을 금사 별 와펜으로 수선 → 전하기 창에서 '직접 말할게요' → 첫 직조 완료 화면에서 끝
  async function demoEnding() {
    const F = FAST ? 0.35 : 1, ok = async (ms) => (await beat(ms * F)) && demo && !own; if (!P) return;
    const L = deepList(), hole = L.find((b) => b.s && b.s.id === 'N5') || L.find((b) => b.sign === 'neg'); if (!hole) return;
    const ctr = (b) => [V.x + (V.w * (b.u0 + b.u1)) / 2, V.y + (V.h * (b.f0 + b.f1)) / 2];
    const glideL = async (to, ms) => { const x0 = LN.x, y0 = LN.y, t0 = performance.now(); for (;;) { const k = Math.min(1, (performance.now() - t0) / (ms * F)), e = 0.5 - Math.cos(Math.PI * k) / 2; lensAt(x0 + (to[0] - x0) * e, y0 + (to[1] - y0) * e); if (k >= 1 || !demo) return demo; await nextFrame(); } };
    LN.on = true; lensAt(V.x + V.w * 0.5, V.y + V.h * 0.04); clothHint(true);
    if (!(await ok(3000))) return;
    for (const b of L.filter((x) => x.ch <= 1 && x.sign === 'pos').slice(0, 3)) { if (!(await glideL(ctr(b), 1300))) return; if (!(await ok(700))) return; }
    if (!(await glideL(ctr(hole), 1500))) return; if (!(await ok(2600))) return;
    LN.on = false; deepIn(hole); if (!(await ok(6000))) return;
    for (const id of ['N3', 'N2']) { const j = DV.list.findIndex((b) => b.s && b.s.id === id && b.sign === 'neg'); if (j >= 0 && j !== DV.i) { deepGo(j - DV.i); if (!(await ok(3400))) return; } }
    const hj = DV.list.findIndex((b) => b.s === hole.s); if (hj >= 0 && hj !== DV.i) { deepGo(hj - DV.i); if (!(await ok(2600))) return; }
    const g = deepEl.querySelector('.mendgo'); if (!g) return; g.click(); for (let k = 0; k < 60 && mendEl.hidden; k++) await wait(100); if (!(await ok(2800))) return; // 깊이에서 나오는(1.3초) 동안 기다렸다가
    const pb = mendEl.querySelector('.pat[data-id="P4"]'); if (!pb) return; pb.click(); if (!(await ok(1400))) return;
    const inp = mendEl.querySelector('form input'), R = Math.random; if (!inp) return;
    for (const c of '엄마, 그때 쪽지 정말 고마웠어. 이번 생일엔 편지 같이 읽자.') { inp.value += c; inp.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: c })); inp.scrollLeft = inp.scrollWidth; if (!(await ok(c === ' ' && R() < 0.3 ? 420 + R() * 500 : 95 + R() * 80))) return; }
    if (!(await ok(1200))) return; mendEl.querySelector('form').requestSubmit();
    for (let k = 0; k < 120 && !(MF.step === 4 && mendEl.querySelector('.say')); k++) if (!(await ok(100))) return; // 수선한 자리를 살펴본 뒤 전하기 창이 뜨면
    if (!(await ok(2600))) return; const sy = mendEl.querySelector('.say'); if (!sy) return; sy.click(); // (v7) '직접 말할게요'를 누르고
    if (st.panelCh >= 0) { if (!(await ok(1200))) return; closePanel(); } // 첫 직조 완료 화면으로 돌아와
    if (await beat(2400)) takeOver(); // 거기서 끝
  }

  /* ---------- 11 무늬 라이브러리 · 13 다른 직조물 ---------- */
  const ro = (w) => { const c = w.trim().charCodeAt(w.trim().length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0 && c % 28 !== 8 ? '으로' : '로'; };
  const LIB = I.library({
    esc, colors: () => [I.vis(st.me.color), I.vis(st.them.color)], previewing: () => !!st.preview,
    current: () => st.preview || (S.loom && S.loom.lib) || { id: '' },
    use(v, w, mode) {
      if (st.open || mode === 'piece') { toast('완성된 천의 무늬는 바꾸지 않아요'); return; } // 11: 완성된 뒤(마주하기)에는 무늬를 바꾸지 않음
      S.loom.setWeave(v); toast(`‘${w.name}’${ro(w.name)} 이어서 짜 드려요`, true); if (!S.mobile && H.onSubmit) E.answer.focus({ preventScroll: true });
    },
  });
  // 둘러보기에서 내 천의 이야기: 장마다 질문 · 답 · 그 답이 남긴 반응, 그리고 천에서 그 답의 띠
  function myTale() {
    const Lm = S.loom, all = Lm.answers, LA = all.filter((a) => a.text), chapters = [], bands = []; let gold = -1;
    for (let c = 0; c < 4; c++) { const qa = LA.filter((a) => a.ch === c); if (qa.length) chapters.push({ name: `${pad0(c + 1)} ${I.CHAPTERS[c]}`, qa: qa.map((a) => { const s = [a.slot.neg, a.slot.pos].filter(Boolean); return { q: a.q, a: a.text, fx: s.map((x) => x.id), words: s.map((x) => [x.word, x.id[0] === 'N' ? 'n' : 'p']) }; }) }); }
    chapters.flatMap((c) => c.qa).forEach((x, n) => { const a = LA.find((y) => y.text === x.a && y.q === x.q), k = all.indexOf(a), end = k + 1 < all.length ? all[k + 1].r0 : Lm.rows.length - 1; bands.push([P.at(a.r0), P.at(end - 1)]); if (Lm.wins.some((w) => w.goldOnly && w.a === a && w.info && w.info.gold)) gold = n; });
    // (v7) 무늬 하나하나의 상자: 둘러보기에서도 결과 화면처럼 무늬마다 금빛 테두리 · 카드
    const flatA = chapters.flatMap((c) => c.qa).map((x) => LA.find((y) => y.text === x.a && y.q === x.q)), r4 = (v) => +v.toFixed(4);
    const px = boxes().map((b) => { const n = flatA.indexOf(b.w.a), id = b.m ? b.m.pos : b.s && b.s.id; if (!id) return null; return { u0: r4(b.u0), u1: r4(b.u1), f0: r4(b.f0), f1: r4(b.f1), sg: b.sign, id, word: b.m ? '' : ul(b.s.word), name: b.m ? `마음 한 땀 · ${I.REACT[b.m.pos].name}` : I.REACT[id].name, n: n >= 0 ? n : 0 }; }).filter(Boolean);
    return { chapters, bands, gold, px, ranges: P.ranges.map((r) => r && r.map(r4)) };
  }
  // 브랜드 페이지 · 보관함에 담을 내 천 (완성된 뒤에만). 작은 그림과 네 장의 요약
  I.myCloth = (w = 300, pad = 30) => {
    if (!st.done) return null; let url = '';
    try { const sn = CL.ok && CL.snapshot(w, pad), c = sn ? sn.canvas : P.canvas; url = c.toDataURL('image/webp', 0.82); } catch (e) {}
    return { key: st.key, title: st.title || `${st.them.name}${wa(st.them.name)} 나`, me: st.me.name, them: st.them.name, rel: I.REL_NAME[st.cls] || '', cols: [I.vis(st.me.color), I.vis(st.them.color)], lines: [0, 1, 2, 3].map(summaryOf), img: url, at: new Date().toISOString() };
  };
  const RING = I.ring({
    esc, place: () => V, rect: () => E.pieceTilt.getBoundingClientRect(), touched: takeOver,
    rxInfo: (id, word) => ({ mean: MEAN[id] ? `${MEAN[id]} · ${I.REACT[id].sub}` : '', why: word && MEAN[id] ? `‘${esc(ul(word))}’에서 ${MEAN[id]}${jong(MEAN[id]) ? '을' : '를'} 읽었어요` : '' }), // (v7) 둘러보기 무늬 카드의 뜻 · 이유
    mine() {
      const w = 440, pad = 56, sn = CL.ok && CL.snapshot(w, pad), asp = CL.ok ? CL.asp : P.ph / P.pw, d = new Date(), lib = S.loom.lib && I.weaveOf(S.loom.lib.id), lines = [0, 1, 2, 3].map(summaryOf).filter(Boolean);
      return { bundle: st.bundle, title: st.title || `${st.them.name}${wa(st.them.name)} 나`, cols: [I.vis(st.me.color), I.vis(st.them.color)], names: `${st.me.name} · ${st.me.colorName} × ${st.them.name} · ${st.them.colorName}`, date: `${d.getFullYear()}.${pad0(d.getMonth() + 1)}.${pad0(d.getDate())}`, count: st.answers.flat().length + st.amberExtra.length, weave: lib ? `${lib.num} ${lib.name}` : '', quote: '', story: lines, left: [...st.motifs].slice(0, 6).join(' · '),
        cloth: { canvas: sn ? sn.canvas : P.canvas, sw: sn ? sn.w : w, sh: sn ? sn.h : w * asp, pad: sn ? pad : 0, cw: w, asp }, ...myTale() };
    },
    hide(on) { if (on) { LIB.close(); zoomTo(0, B.y + B.h / 2); } else { E.pieceStage.style.transition = 'none'; if (CL.ok) CL.frame(1 / 60, V); } }, // 전시용 사진을 찍느라 덮인 천 화면을, 보이기 전에 제자리 크기로 다시 그림
    home() { if (st.panelCh >= 0) closePanel(); zoom.k = zoom.c = zoom.pan = 0; document.body.classList.remove('zoomed'); layoutPiece(true); },
    back() { // 고리가 사라지는 바로 그 프레임: 요약과 버튼은 천천히 나타나고, 천에 붙어 있던 반딧불이도 다시 켜짐
      setTimeout(() => (E.pieceStage.style.transition = ''), 160); if (st.panelCh >= 0) closePanel();
      const ease = { duration: I.RM ? 200 : 900, easing: 'cubic-bezier(.22,.61,.36,1)' }; if (!E.summary.hidden && E.summary.animate) E.summary.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], ease);
      for (const x of [E.annots, E.marks, E.clothTip]) if (x && x.animate) x.animate([{ opacity: 0 }, { opacity: 1 }], ease);
      if (FF.home && FF.list.length) tween(FF, { alpha: 1 }, 1400);
    },
  });
  const pad0 = (n) => String(n).padStart(2, '0');

  /* ---------- 키보드 · 크기 변화 ---------- */
  // 무대 크기가 바뀐 바로 그 순간(scene.js resize) 글·빛·천·메뉴를 함께 새 비율의 자리로
  S.onResize = (old) => {
    document.body.classList.toggle('kb', S.kb > 0);
    followAnchor(); layoutPiece(true); RING.resize();
    if (P && !E.hint.classList.contains('hidden')) placeHint();
    if (E.menu.classList.contains('on')) placeMenu();
    for (const b of FF.list) { b.x += (S.W - old.W) / 2; b.y *= S.VH / old.VH; for (const p of b.tr) { p[0] += (S.W - old.W) / 2; p[1] *= S.VH / old.VH; } }
  };

  /* ---------- 라이트 모드 · 다크 모드 ---------- */
  // 홈 · 음악 (00 공통 · 오른쪽 위). 홈 화면이 생기면 I.onHome으로 연결. 음악은 처음엔 켜짐, 끄고 켤 때 0.6초 페이드, 고른 상태는 이 브라우저에 남음
  const SND = I.sound, musicBtn = $('#music');
  const showMusic = () => { musicBtn.setAttribute('aria-pressed', SND.on); musicBtn.title = SND.on ? '음악 끄기' : '음악 켜기'; };
  musicBtn.addEventListener('click', () => { SND.set(SND.on && !SND.heard ? true : !SND.on); showMusic(); }); /* 아직 음악이 들리기 전에 누르면(브라우저가 소리를 막아 둔 경우) 끄지 않고 켬 */ showMusic(); // 켜고 끌 때는 버튼 소리 없이, 음악만 천천히
  // 음악 버튼에 마우스를 올리면 아래에 음량 바. 조절하고 손을 떼면(버튼과 바에서 벗어나면) 천천히 사라짐
  const volBox = document.createElement('div'); volBox.id = 'vol'; volBox.innerHTML = '<input type="range" min="0" max="100" step="1" aria-label="배경 음악 음량">'; document.getElementById('app').appendChild(volBox);
  const volIn = volBox.querySelector('input'), paintVol = () => { volIn.value = Math.round(SND.vol * 100); volBox.style.setProperty('--v', volIn.value + '%'); }; paintVol();
  let volT = 0; const volShow = (on) => { clearTimeout(volT); if (on) { paintVol(); volBox.classList.add('on'); } else volT = setTimeout(() => { if (!volBox.matches(':hover') && !musicBtn.matches(':hover') && !volBox.classList.contains('drag')) volBox.classList.remove('on'); }, 700); };
  for (const x of [musicBtn, volBox]) { x.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && volShow(true)); x.addEventListener('pointerleave', () => volShow(false)); }
  volIn.addEventListener('input', () => { SND.volume(volIn.value / 100); paintVol(); if (!SND.on && volIn.value > 0) { SND.set(true); showMusic(); } });
  volIn.addEventListener('pointerdown', () => volBox.classList.add('drag')); addEventListener('pointerup', () => { if (volBox.classList.contains('drag')) { volBox.classList.remove('drag'); volShow(false); } });
  // 글자를 쓸 때마다(직접 쓸 때 · 시나리오가 쓸 때 모두) 아주 작은 타자 소리
  document.addEventListener('input', (e) => { const t = e.target; if (t && t.matches && t.matches('input[type="text"], input:not([type]), textarea') && e.inputType && /^(insert|delete)/.test(e.inputType)) SND.fx('key'); }, true);
  // 버튼을 누르면 짧고 부드러운 소리 (스위치는 스위치 소리, 간직하기는 반짝이는 소리). 보내기 · 열기 · 닫기는 각자의 자리에서
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (!b || b.id === 'music' || b.type === 'submit') return; SND.fx(b.id === 'theme' ? 'switch' : b.classList.contains('keep') ? 'shine' : 'tap'); }, true);
  $('#home').addEventListener('click', () => { if (I.onHome) return I.onHome(); toast(S.loom ? '짜던 천은 그대로 남아요 · 홈 화면은 곧 이어서 열려요' : '홈 화면은 곧 이어서 열려요'); });  const themeBtn = $('#theme');
  function markTheme() { const d = I.isDay(); themeBtn.setAttribute('aria-checked', d); themeBtn.title = d ? '다크 모드로 바꾸기' : '라이트 모드로 바꾸기'; }
  S.onTheme = () => { // 색을 글로 박아 둔 곳과 완성된 천을 새 모드의 색으로
    markTheme(); if (st.them.name && S.loom) hudMeta();
    if (P) buildPiece(); if (st.view === 'summary' && !E.summary.hidden) renderSummary();
  };
  themeBtn.addEventListener('pointerdown', (e) => e.preventDefault()); themeBtn.addEventListener('mousedown', (e) => e.preventDefault()); // 답을 쓰던 입력칸을 놓치지 않게
  themeBtn.addEventListener('click', () => {
    const day = !I.isDay(); try { localStorage.setItem('ieum.theme', day ? 'light' : 'dark'); } catch (e) {}
    const go = () => { if (I.isDay() !== day) I.setTheme(day); }; // 화면 전체가 겹쳐지며 부드럽게 넘어감. 지원하지 않는 브라우저에서는 바로 바뀜
    if (document.startViewTransition && !I.RM) { const v = document.startViewTransition(go); for (const k of ['ready', 'finished', 'updateCallbackDone']) v[k].catch(() => {}); setTimeout(go, 500); } else go(); // 화면을 겹칠 준비가 늦어지면 기다리지 않고 바꿈
  });
  markTheme();

  /* ---------- 시작 ---------- */
  E.hud.classList.add('off');
  (async function run() {
    if (window.IEUM_GATE) await window.IEUM_GATE; // 휴대폰 · 태블릿: 안내 화면(gate.js)에서 '그래도 둘러보기'를 누른 뒤에 오프닝 시작
    await opening();
    await intro();
    await myThread();
    await theirThread();
    await story();
    await facing();
  })();
})();
