/* 모바일 · 태블릿 안내 화면 (v.8 · 모바일 안내 화면)
   이음은 PC 화면을 기준으로 만들어서, 휴대폰 · 태블릿(터치 기기)으로 들어오면 오프닝보다 먼저 이 화면을 띄움.
   · 주소 복사하기: 사이트 주소를 클립보드에 복사
   · 그래도 둘러보기: 안내 화면을 닫고 사이트로 들어감 (이 탭에서는 다시 묻지 않음)
   app.js는 window.IEUM_GATE가 풀릴 때까지 오프닝을 시작하지 않음.
   PC에서 확인할 때는 주소 끝에 ?gate 를 붙이면 안내 화면이 나옴. */
(function () {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const nav = navigator, ua = nav.userAgent || '';
  const mq = (q) => !!(window.matchMedia && matchMedia(q).matches);
  const touch = mq('(hover: none) and (pointer: coarse)') // 손가락으로만 조작하는 기기 (휴대폰 · 태블릿). 터치 화면이 달린 노트북은 마우스가 주 입력이라 빠짐
    || /Android|iPhone|iPad|iPod|Mobile/i.test(ua)
    || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1); // 데스크톱 모드로 들어오는 아이패드
  let seen = false; try { seen = sessionStorage.getItem('ieum.gate') === 'pass'; } catch (e) {}
  const show = qs.has('gate') || (touch && !seen && !qs.has('demo'));
  if (!show) { window.IEUM_GATE = null; return; }

  const root = document.documentElement; root.classList.add('m-gate');
  window.IEUM_GATE_OPEN = true; // sound.js: 이 값이 켜져 있는 동안 배경 음악을 시작하지 않음
  let pass; window.IEUM_GATE = new Promise((res) => (pass = res));

  // 안내하는 주소: 이음의 대표 주소(GitHub Pages, 대지의 QR 코드와 같은 곳). 화면에는 https:// 와 끝의 / 를 덜어 보여 줌
  const url = 'https://pjss3410-bot.github.io/ieum2035/';
  const shown = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const STARS = [[300, 250], [318, 148], [344, 402], [46, 588], [86, 136, 1], [226, 96], [332, 632, 1], [162, 700]]; // 대지(390 × 844) 위 자리 → 화면 비율로
  const html = `
    <span class="gw a"></span><span class="gw b"></span>
    ${STARS.map(([x, y, b]) => `<span class="st${b ? ' b' : ''}" style="left:${(x / 390 * 100).toFixed(2)}%;top:${(y / 844 * 100).toFixed(2)}%"></span>`).join('')}
    <div class="in">
      <div class="top"><img src="img/ieum-logo.png" alt=""><b>IEUM</b></div>
      <div class="ct">
        <svg class="art" viewBox="0 0 150 106" fill="none" aria-hidden="true">
          <rect x="22" y="10" width="106" height="68" rx="4" stroke="rgba(237,230,216,.34)" stroke-width="1.2"/>
          <path d="M66 78v12M84 78v12M56 92h38" stroke="rgba(237,230,216,.34)" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M0 34C22 34 30 26 46 30s22 20 38 18 26-14 44-12" stroke="#C47A4E" stroke-width="2" stroke-linecap="round"/>
          <path d="M150 54c-20 0-30 8-46 4s-22-20-38-18-26 14-44 12" stroke="#7F9BC0" stroke-width="2" stroke-linecap="round"/>
          <circle cx="75" cy="44" r="3.2" fill="#FFE2B0"/>
          <circle cx="75" cy="44" r="9" fill="rgba(255,178,92,.18)"/>
        </svg>
        <p class="lab">IEUM · 이음</p>
        <p class="h" id="mgateTitle">두 사람의 천은<br>넓은 화면에서 짜여요</p>
        <p class="bx">실이 엮여 한 장의 천이 되어 가는 시간을 <mark>PC 화면에 맞춰</mark> 준비했어요. 큰 화면에서 다시 찾아와 주세요.</p>
        <div class="url"><span id="mgateUrl"></span><i>PC</i></div>
      </div>
      <div class="bt">
        <button type="button" class="p1" id="mgateCopy">주소 복사하기</button>
        <p class="p2"><button type="button" id="mgateGo">그래도 둘러보기</button> · 화면이 일부 어긋날 수 있어요</p>
      </div>
      <p class="ft">© 2035 IEUM</p>
    </div>`;

  let el = null, copyT = 0, closing = false;
  function copyText(t) {
    if (nav.clipboard && window.isSecureContext) return nav.clipboard.writeText(t).catch(() => legacy(t));
    return legacy(t);
  }
  function legacy(t) { // 클립보드 API를 못 쓰는 브라우저: 숨긴 입력칸을 골라 복사
    return new Promise((res, rej) => {
      const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;font-size:16px';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); ok ? res() : rej();
    });
  }
  function onCopy() {
    const b = el.querySelector('#mgateCopy');
    copyText(url).then(() => { b.textContent = '주소를 복사했어요'; b.classList.add('done'); }, () => {
      b.textContent = '주소를 길게 눌러 복사해 주세요';
      const r = document.createRange(); r.selectNodeContents(el.querySelector('#mgateUrl')); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    });
    clearTimeout(copyT); copyT = setTimeout(() => { b.textContent = '주소 복사하기'; b.classList.remove('done'); }, 2400);
  }
  function onGo() {
    if (closing) return; closing = true; window.IEUM_GATE_OPEN = false; // 이 클릭이 sound.js까지 흘러가 음악이 바로 시작됨
    try { sessionStorage.setItem('ieum.gate', 'pass'); } catch (e) {}
    root.classList.remove('m-gate'); el.classList.add('out');
    setTimeout(() => { el.remove(); }, 750);
    pass();
  }

  // 소리는 '그래도 둘러보기'를 누를 때만 깨움: 안내 화면의 다른 손길(복사 · 빈 곳)이 배경 음악을 먼저 틀지 않게
  // (sound.js보다 먼저 창에 걸어 둔 손길 받기에서 막음. 복사 버튼의 클릭은 여기서 직접 처리)
  ['pointerdown', 'mousedown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach((ev) => addEventListener(ev, (e) => {
    if (!el || closing || !el.contains(e.target)) return;
    if (e.target.closest && e.target.closest('#mgateGo')) { if (ev === 'click') onGo(); return; } // 둘러보기는 그대로 흘려 보내 소리도 함께 허락됨
    e.stopImmediatePropagation();
    if (ev === 'click' && e.target.closest && e.target.closest('#mgateCopy')) onCopy(); // 키보드의 Enter · Space도 클릭으로 들어옴
  }, { capture: true }));

  function mount() {
    el = document.createElement('div'); el.id = 'mgate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'mgateTitle');
    el.innerHTML = html; el.querySelector('#mgateUrl').textContent = shown;
    document.body.appendChild(el);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
