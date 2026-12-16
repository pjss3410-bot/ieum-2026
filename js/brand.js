/* IEUM 이음 — 브랜드 소개 페이지 (와이어프레임 v36 최종 A · 데스크톱 16:9 '화면마다 한 장' · 펼친 라이브러리 V6)
   체험 화면 아래에서 올라오는 한 장의 페이지. 들어오는 길 세 가지:
   ① 오른쪽 위 홈 버튼 — 곧장, 천천히 브랜드 첫 화면으로
   ② 첫 결과 화면 '브랜드 살펴보기' — 스크롤이 풀리며 화면이 아래로 살짝 내려가고, 이어서 아래로 내리면 브랜드 화면
   ③ 다른 직조물 구경하기 — 어느 정도 둘러본 뒤 아래 화살표가 생기면, 아래로 내리거나 화살표를 눌러 ②와 같이
   브랜드 화면으로 넘어갈 때 완성한 내 천은 보관함에 저절로 담김. 맨 위에서 위로 올리면 다시 체험 화면으로 */
(function () {
  const I = window.IEUM; if (!I) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), eOut = (t) => 1 - Math.pow(1 - t, 4);
  const fx = (n) => { try { I.sound && I.sound.fx(n); } catch (e) {} };
  const PEEK = 0.22; // '브랜드 살펴보기'로 살짝 내려갔을 때 올라와 보이는 브랜드 화면의 몫
  const LIB = window.IEUM_BRAND_LIB || { W: 1, rooms: [], divs: [], figs: [] };
  const RD = I.RING_DATA || {};
  const RING_IMG = { parent: 'parent', sibling: 'sibling', couple: 'couple', spouse: 'spouse', friend: 'friend', cowork: 'colleague' };
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const XICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15.5l6-6"/></svg>';
  const words = (html, base = 0) => html.split(/(<br>)/).map((part) => (part === '<br>' ? '<br>' : part.split(' ').filter(Boolean).map((w) => `<span class="w" style="--i:${base++}">${w}</span>`).join(' '))).join('');

  /* ---------- 화면 짜기 ---------- */
  const plans = [
    { n: '한 가닥', w: '마음에 걸리는 한 사람', p: 6900, e: '한 사람 기준', img: 'plan-1', inc: '이렇게 시작해요', li: ['관계 1개 엮기·보관', '대화 준비 코칭 연 4회', '일정·장소 조율'] },
    { n: '실타래', w: '가족과 가까운 친구들', p: 14900, e: '5명이면 한 사람당 2,980원', img: 'plan-2', badge: '가장 많이 고르는', inc: '한 가닥의 모든 것, 그리고', li: ['관계 5개까지 엮기·보관', '대화 준비 코칭 연 12회', '이동·식사 비용 지원 연 2회'] },
    { n: '베틀', w: '팀과 공동체', p: 39000, e: '20명이면 한 사람당 1,950원', img: 'plan-3', inc: '실타래의 모든 것, 그리고', li: ['관계 20개까지 엮기·보관', '관계조율사 정기 상담', '모임 일정·장소 조율', '이동·식사 비용 지원 연 6회'] },
  ];
  // 우리의 방식 (v35 수정): 걸리는 직조물 〈같은 방, 다른 책상〉을 눕힌 그림 위 네 자리를 동그란 빛이 비춤. [번호, 제목, 설명, [빛 가운데 x%, y%, 반지름(그림 폭 1000 기준 px)]]
  const ways = [
    ['01', '실의 색상', '두 사람의 성격은 실의 색으로 나타나요. 나를 상징하는 색 하나, 그 사람을 상징하는 색 하나가 한 장의 천에 함께 짜여요.', [15, 22, 295]],
    ['02', '뜨개 코의 축적', '오랜 만남과 교류는 겹겹이 쌓인 두꺼운 직조로, 새롭거나 가벼운 관계는 얇은 직조로 나타나요.', [50, 42, 268]],
    ['03', '무늬 패턴', '들려주는 이야기에 따라 긍정과 부정 두 가지 반응으로 나뉘어 각각의 패턴이 직조물에 남습니다.', [85.5, 64, 160]], /* (v141+) 오른쪽 가장자리의 마름모 무늬를 비춤 */
    ['04', '앰버빛과 상호작용', '문제가 생긴 관계의 직조물에서는 앰버빛이 점멸해요. 시선을 이끌어 관계의 비상신호를 알려요.', [38, 80, 214]],
  ];
  // 영상 플레이어: 브랜드 필름 · 시네마 필름은 각자 따로인 영상 (소리 · 재생 위치 · 전체 화면 모두 그 영상만). (v10) 영상 파일이 들어옴: video/brand.mp4 · video/cinema.mp4 (띠의 반복 화면은 video/cinema-loop.mp4)
  // 평소: 오른쪽 아래 작은 바(소리 · 소리 크기 · 전체 화면). 전체 화면: 작은 바 대신 아래 가운데에 긴 바가 나타남(재생 · 소리 · 재생 바 · 전체 화면), 가만히 있으면 사라지고 마우스를 움직이면 다시
  const SVG_SND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="i-w" d="M15.5 8.5a5 5 0 0 1 0 7"/><path class="i-w" d="M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="i-x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  const SVG_FULL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-o" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="i-c" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  const VOL = (v) => `<span class="mvol${v ? ' vert' : ''}" role="slider" tabindex="0" aria-label="영상 소리 크기" aria-orientation="${v ? 'vertical' : 'horizontal'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><i></i><b></b></span>`;
  const MCTL = `<span class="bar"><i></i></span><span class="cplay" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7.6 5.5v13L18.6 12z"/></svg></span>`
    + `<div class="mctl"><button type="button" class="mmute" aria-label="영상 소리 끄기">${SVG_SND}</button>${VOL(0)}<span class="msep"></span><button type="button" class="mfull" aria-label="전체 화면으로 보기">${SVG_FULL}</button></div>`
    + `<div class="mfs"><button type="button" class="mplay" aria-label="재생"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M7.5 5.2v13.6L19 12z"/><path class="pa" d="M8.5 5.5v13M15.5 5.5v13"/></svg></button>`
    + `<span class="msnd"><button type="button" class="mmute" aria-label="영상 소리 끄기">${SVG_SND}</button><span class="mvpop">${VOL(1)}</span></span>`
    + `<span class="mprog" role="slider" tabindex="0" aria-label="재생 위치" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span><button type="button" class="mfull" aria-label="전체 화면 끝내기">${SVG_FULL}</button></div>`;
  // 아쉬움 띠(오른쪽 앰버빛 자리)에 떠 있는 반딧불: 자리 · 크기 · 깜빡임 박자를 조금씩 다르게
  const FLIES = Array.from({ length: 16 }, (_, i) => { const r = (k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; return `<i style="left:${(86 - r(2) * 76).toFixed(1)}%;top:${(72 + r(1) * 25).toFixed(1)}%;--fd:${(5.5 + r(3) * 4.5).toFixed(2)}s;--fdl:-${(r(4) * 9).toFixed(2)}s;--fx:${((r(5) - 0.5) * 22).toFixed(1)}px;--fy:${(-6 - r(6) * 14).toFixed(1)}px;--fo:${(0.45 + r(7) * 0.5).toFixed(2)};--fs:${(0.6 + r(8) * 0.7).toFixed(2)}"></i>`; }).join('');
  const people = Object.keys(RD).map((k) => ({ k, ...RD[k] }));
  // 사람 카드에 쓰는 짧은 글 (와이어프레임 최종 · 데스크톱 ①). 둘러보기 이야기 패널은 ring-data.js의 긴 글을 그대로 씀
  const CARD = {
    parent: { q: '물은 일주일에 한 번이면 돼. 잊어도 또 물어볼게.', s: '독립하던 날 아빠가 실어 준 고무나무 덕분에 두 사람은 물 주는 날마다 사진을 주고받아요. 서로에게 가장 자주 하는 말을 묻자, 둘 다 ‘화분’이라고 적었어요.', l: '줄지어 선 나무들 사이, 마지막 띠에 금실 별이 놓였어요.' },
    sibling: { s: '서울과 부산으로 흩어진 자매는 시험 기간마다 영상통화를 켜 둔 채 각자 공부해요. 자정이 되면 “잘 자” 한마디를 남기고 통화를 끊어요.', l: '마주 선 두 줄기 사이, 마지막 띠에 금실 별이 놓였어요.' },
    couple: { s: '취미가 하나도 겹치지 않던 두 사람은 주말마다 서로의 취미를 번갈아 따라가 보기로 했어요. 도윤 님이 빚은 첫 컵은 지금 나은 님 책상 위에 있어요.', l: '크기도 무늬도 다른 문장들 사이, 마지막 띠에 금실 별이 놓였어요.' },
    spouse: { s: '명절마다 말없이 서운함이 쌓이던 두 사람은 새 달력 첫 장에 명절 순서를 함께 적었어요. 이제는 돌아오는 길에 서로의 가족 이야기를 나눠요.', l: '서로를 향해 말리던 코루 한 쌍 곁에, 마지막 띠에 금실 별이 놓였어요.' },
    friend: { s: '다른 도시로 흩어져 반년 동안 연락이 끊겼던 두 친구는 두 집 사이 딱 중간 역에서 다시 만났어요. 그 뒤로 한 달에 한 번, 처음 가 보는 동네로 떠나요.', l: '되풀이되던 겹마름모 사이, 마지막 띠에 금실 별이 놓였어요.' },
    cowork: { s: '3년 동안 같은 팀에서 각자 일하던 입사 동기는 최종 파일이 두 개가 된 날 처음 마주 앉아 한 장씩 맞춰 봤어요. 그 뒤로 둘이 쓰는 폴더는 하나예요.', l: '엇갈렸던 블록들 아래, 마지막 띠 사이에 금실 꽃이 놓였어요.' },
  };
  let cardN = 0;
  const card = (d, dup) => `<article class="pc" style="--ci:${cardN++}" data-k="${d.k}"${dup ? ' aria-hidden="true" tabindex="-1"' : ` role="button" tabindex="0" aria-label="〈${esc(d.title)}〉 직조물 자세히 보기"`}><div class="pim"><img src="img/${d.image || ('ring/' + d.k + '.webp')}?r=40" alt="〈${esc(d.title)}〉 걸리는 직조물" loading="lazy"></div>
    <div class="pb"><p class="pr">${esc(d.rel)} · ${esc(d.who)}</p><p class="pt">〈${esc(d.title)}〉</p><p class="pq">“${esc((CARD[d.k] || {}).q || d.quote)}”</p><p class="ps">${esc((CARD[d.k] || {}).s || d.story)}</p>
    <p class="pl"><b>천에 남은 것</b> · ${esc((CARD[d.k] || {}).l || d.left)}</p></div></article>`;
  const imgOf = (f) => (f[4] ? `img/weaves/${f[4]}.jpg` : `img/brand/lib/${f[3]}.jpg`);

  const root = document.createElement('div'); root.id = 'brand'; root.setAttribute('role', 'region'); root.setAttribute('aria-label', '이음 브랜드 소개'); root.setAttribute('aria-hidden', 'true'); root.tabIndex = -1;
  root.innerHTML = `
  <header class="bh">
    <button class="logo" data-go="top" aria-label="브랜드 소개 맨 위로"><img src="img/ieum-logo.png" alt=""><b>IEUM</b><span>이음</span></button>
    <nav aria-label="주 메뉴">
      <button data-go="weave">관계 짜기</button><button data-go="top" class="cur" aria-current="page">브랜드 소개</button><button data-go="lib">직조물 라이브러리</button>
      <button class="arch" data-go="archive">보관함 <i>0</i></button>
      <span class="bmus"><button class="bmusic" aria-label="음악" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="note"><path d="M9.5 17.2V6.6l9-1.9v10.4"/><circle cx="7.3" cy="17.2" r="2.2"/><circle cx="16.3" cy="15.1" r="2.2"/></g><path class="slash" d="M4.5 19.5 19.5 4.5"/></svg></button><span class="bvol"><input type="range" min="0" max="100" step="1" aria-label="배경 음악 음량"></span></span>
    </nav>
  </header>
  <main>
    <section class="hero bp" id="b-top">
      <p class="ey rv">브랜드 소개</p>
      <img class="hlogo rv" style="--d:.15s" src="img/ieum-logo.png" alt="IEUM 이음 로고">
      <h1 class="words">${words('마음과 마음 사이')}</h1>
      <p class="lead words"></p>
      <p class="scroll mono">SCROLL ↓</p>
    </section>
    <div class="thread rv0" aria-hidden="true"><span></span><i></i></div>
    <section class="film dk" id="b-film"><div class="wrap">
      <p class="ey rv">브랜드 필름</p>
      <h2 class="hd rv" style="--d:.1s">한 사람과의 이야기가<br>한 장의 천이 되기까지</h2>
      <div class="poster rv" style="--d:.2s" role="button" tabindex="0" aria-label="브랜드 필름 재생"><img src="img/brand/film-poster.jpg" alt="" loading="lazy"><video class="mv" src="video/brand.mp4" playsinline preload="none"></video><span class="pcap mono">BRAND FILM · 이음</span><span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7.6 5.5v13L18.6 12z"/></svg></span>${MCTL}</div>
    </div></section>
    <section class="why bp" id="b-why"><div class="wrap two">
      <div class="band rv"><img src="img/brand/why.jpg" alt="윗단부터 조용히 풀리고 있는 천" loading="lazy"></div>
      <div class="tx"><p class="ey rv">우리가 시작한 이유</p><h2 class="hd words" style="--d0:200ms">${words('연락은 쉬워졌는데,<br>마음은 멀어졌다고<br>느낀 적 있나요?')}</h2>
      <p class="big rv">가까운 사이일수록,<br>달라지는 순간은 조용히 지나갑니다.</p><p class="body rv" style="--d:.15s">메신저, 영상통화, 알림. 언제든 닿을 수 있는 시대인데, ‘다음에 보자’는 말만 쌓이고 달라진 거리는 잘 보이지 않아요. 그래서 이음은 멀어지기 전에 그 순간을 알아차리고, 다시 다가갈 수 있도록 곁에 있기로 했어요.</p></div>
    </div></section>
    <section class="way dk" id="b-way"><div class="wrap">
      <div class="pic"><div class="frame rv" style="--sx:${ways[0][3][0]}%;--sy:${ways[0][3][1]}%;--sr:calc(${ways[0][3][2]} * var(--u) * var(--wk, 1))"><img class="cl" decoding="async" src="img/brand/way-unlit-v.jpg" alt="세로로 걸린 직조물 〈같은 방, 다른 책상〉. 고른 자리를 노란 빛이 비추고, 아쉬움의 띠에서는 앰버빛이 은은하게 반짝여요"><img class="glow" decoding="async" src="img/brand/way-glow.jpg" alt="" aria-hidden="true" style="--gs:1"><div class="dim"></div><div class="lit"></div><div class="ff" aria-hidden="true">${FLIES}</div></div></div>
      <div class="txt"><p class="ey rv">우리의 방식</p><h2 class="hd rv" style="--d:.1s">관계가 읽히는<br>네 가지 규칙</h2><p class="sub rv" style="--d:.2s">관계를 평가하기보다, 평소 놓치기 쉬운 변화를 발견하는 시각 언어예요.</p>
      <div class="cols rv" style="--d:.3s">${ways.map((w, i) => `<button class="col${i ? '' : ' on'}" data-w="${i}" aria-pressed="${!i}"><span class="n">${w[0]}</span><span class="t">${w[1]}</span><span class="d">${w[2]}</span></button>`).join('')}</div></div>
    </div></section>
    <div class="thread rv0" aria-hidden="true"><span></span><i></i></div>
    <section class="cinema dk" id="b-cinema">
      <div class="ctx"><p class="ey rv">시네마 필름</p><h2 class="hd rv" style="--d:.1s">한 올씩 엮인 시간이<br>천이 되어 남아요</h2><div class="rv" style="--d:.2s"><button type="button" class="cgo">시네마 필름 보러 가기</button></div></div>
      <div class="copen"><div class="wrap"><div class="chead"><div><p class="ey">시네마 필름</p><h2 class="hd">여섯 관계가<br>한 장의 천으로 남기까지</h2></div><span class="cctl"><button class="skip">건너뛰기 →</button></span></div><div class="cslot"></div></div></div>
      <div class="cine" aria-label="시네마 필름"><video class="lv" src="video/cinema-loop.mp4" muted loop playsinline preload="auto" aria-hidden="true"></video><video class="mv" src="video/cinema.mp4" poster="img/brand/cinema-first.jpg" playsinline preload="none"></video><span class="lfade" aria-hidden="true"></span>
      ${MCTL}
    </div></section>
    <div class="fade" aria-hidden="true"></div>
    <section class="people bp" id="b-people">
      <div class="ph"><p class="ey rv">이음과 함께한 사람들</p><h2 class="hd rv" style="--d:.1s">같은 질문에도,<br>관계마다 다른 천이 짜여요</h2></div>
      <div class="marq" aria-label="관계마다 짜인 천"><div class="track" style="--md:${people.length * 13}s">${people.map((d) => card(d)).join('')}${people.map((d) => card(d, 1)).join('')}</div><div class="fl"></div><div class="fr"></div></div>
    </section>
    <section class="lib" id="b-lib" aria-label="직조물 라이브러리">
      <div class="pin">
        <div class="lbar"><span class="sf">IEUM</span><nav aria-label="관계">${LIB.rooms.map((r, i) => `<button data-room="${i}">${esc(r[3])}</button>`).join('')}</nav><div class="slot-bar"></div></div>
        <div class="lfold"><p class="k">WEAVE LIBRARY · RELATIONSHIP</p>
          <div class="row"><h2>여섯 관계, 여섯 개의 전시실</h2><div class="slot-fold"><div class="lbtns"><button class="lgo">라이브러리 펼치기</button></div></div></div>
          <p class="ls">여섯 관계, 여섯 개의 전시실. 옆으로 넘기며 천마다 다른 무늬를 만나 보세요.</p></div>
        <div class="lview"><div class="ltrack" style="width:${LIB.W}px">
          <div class="lintro"><div><p class="k">WEAVE LIBRARY · RELATIONSHIP</p><h3>여섯 관계<br>여섯 개의 전시실</h3><p class="s">여섯 관계, 여섯 개의 전시실.<br>옆으로 넘기며 천마다 다른 무늬를 만나 보세요.</p></div>
            <div class="list">${LIB.rooms.map((r, i) => `<span><b>0${i + 1}</b>&nbsp;&nbsp;${esc(r[3])} — ${esc(r[2])}</span>`).join('')}</div></div>
          ${LIB.divs.map((x) => `<div class="ldiv" style="left:${x}px"></div>`).join('')}
          ${LIB.rooms.map((r) => `<div class="lroom" style="left:${r[0]}px"><div><p class="a">${esc(r[1])}</p><p class="b">${esc(r[2])}</p><p class="c">${esc(r[3])}</p></div><div class="n"><span>PIECES</span><em>${r[4]}</em><span class="r">대표</span><em class="r">${esc(r[5])}</em></div></div>`).join('')}
          ${LIB.figs.map((f, i) => `<figure class="${f[6] ? 'rep' : ''}" data-i="${i}" style="left:${f[0]}px;top:${f[1]}px;width:${f[2]}px;height:${f[7] || f[2]}px"><div class="fi"><img data-src="${imgOf(f)}" decoding="async" alt="${esc(f[3] + ' ' + f[5])}"></div><figcaption><b>${esc(f[3])}</b> ${esc(f[5])}</figcaption></figure>`).join('')}
        </div><div class="lprog"><i></i></div><p class="lhint">SCROLL →</p></div>
      </div>
    </section>
    <section class="belief bp" id="b-belief">
      <div class="in0"><p class="ey rv">우리가 믿는 것</p><h2><span class="fw">관계의 영속성</span> 대신,<br>기회와 행동을 보장합니다.</h2>
        <div class="g"><div></div><p class="rv">멀어지기 전에 먼저 알아차리고, 알림에서 끝나지 않고 실제로 돕되, 다가갈지는 언제나 당신이 정합니다.</p></div></div>
      <div class="belt"><img src="img/brand/belief.jpg" alt="두 가닥의 실이 만났다 멀어지고 다시 만나며 꼬여 올라가는 천" loading="lazy"></div>
    </section>
    <section class="price bp" id="b-price"><div class="wrap">
      <div class="ph"><div><p class="ey rv">구독 서비스</p><h2 class="hd rv" style="--d:.1s">지키고 싶은 관계만큼,<br>알맞게 골라요</h2><p class="s rv" style="--d:.2s">다시 이어 보기로 마음먹은 순간부터 쓸 수 있어요. 엮은 천은 어느 요금제에서나 보관돼요.</p></div>
        <div class="pick rv" style="--d:.25s"><p>몇 명과의 관계를 지키고 싶나요?</p><div class="seg" role="radiogroup" aria-label="지킬 관계 수"><span class="knob"></span><button role="radio" aria-checked="false" data-n="0">1명</button><button role="radio" aria-checked="true" data-n="1">2~5명</button><button role="radio" aria-checked="false" data-n="2">6~20명</button></div></div></div>
      <div class="cards">${plans.map((p, i) => `<div class="plan rv${i === 1 ? ' feat' : ''}" style="--d:${0.1 * i}s" data-i="${i}"><div class="pimg"><img src="img/brand/${p.img}.jpg" alt="${p.n} 천" loading="lazy"></div>${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <div class="pb"><p class="pn">${p.n}</p><p class="pw">${p.w}</p><p class="pp"><span>월</span><b data-v="${p.p}">0</b><span>원</span></p><p class="pe">${p.e}</p><button class="btn b2 start">${p.n}${p.n === '실타래' ? '로' : '으로'} 시작하기</button>
        <div class="inc"><p>${p.inc}</p><ul>${p.li.map((x) => `<li>${CHECK}${x}</li>`).join('')}</ul></div><button class="more">자세한 보장 보기</button></div></div>`).join('')}</div>
      <div class="all rv"><p>모든 요금제에<br>함께 들어 있어요</p><div><b>엮은 천 보관</b><span>요금제를 바꾸거나 쉬어 가도 지금까지 짠 천은 그대로 남아요.</span></div><div><b>첫 달 무료</b><span>30일 동안 써 보고 계속할지 정해요.</span></div><div><b>언제든 멈추기</b><span>위약금 없이 쉬어 가거나 해지할 수 있어요.</span></div><div><b>먼저 연락하지 않기</b><span>이음은 알리고 제안만 해요. 다가갈지는 당신이 정해요.</span></div></div>
      <p class="note">요금과 보장 횟수는 2035년 가상 브랜드를 위한 예시입니다.</p>
    </div></section>
    <section class="cta"><div class="wrap"><div><p class="t">관계는 촘촘히 엮이기도, 느슨해지기도 합니다</p><p class="s">이음은 그 사이의 실을 엮어 천으로 남기고, 지켜 드립니다.</p></div>
      <div class="bs"><button class="btn b1" data-go="mine">내 천 다시 펼쳐 보기</button><button class="btn b3" data-go="again">다른 관계로 한 번 더 짜기</button></div></div></section>
    <footer class="foot"><div class="wrap">
      <div class="r1"><button class="fl" data-go="top"><i><img src="img/ieum-logo.png" alt=""></i><b>IEUM</b><span>이음</span></button><nav aria-label="사이트 메뉴"><button data-go="weave">관계 짜기</button><button data-go="lib">직조물 라이브러리</button><button data-go="top" class="cur">브랜드 소개</button></nav></div>
      <div class="r2"><p>팀 구현진 · 박진섭 · 장명환 · 장정우 · 차예찬<br>© 2035 IEUM. All rights reserved.</p><p>사용한 툴<br>Higgsfield · Claude Code · Figma</p></div>
    </div></footer>
    <div class="cred"><div class="wrap">
      <p>본 프로젝트는 2026년 공주대학교 영상학과 전공 수업의 일환으로 학생이 작업한 2035년 가상 브랜드 디자인이며, 콘셉트 이미지와 직조 이미지, 브랜드 영상은 Higgsfield로 제작했습니다.</p>
      <p>직물 출처 · 메트로폴리탄 미술관 · 쿠퍼 휴잇 스미스소니언 디자인 박물관 · 빅토리아 앤드 앨버트 박물관(V&amp;A) · LACMA · 시카고 미술관 · 하버드 피바디 박물관 · 캐나다 직물박물관 · 브루클린 미술관 · 클리블랜드 미술관 · 미니애폴리스 미술관 · 빅토리아 국립미술관 · UBC 인류학박물관 · 빈 자연사박물관 · 싱가포르 아시아문명박물관 · 미국 민속미술관 · 호주 박물관 · 구글 아츠앤컬처 · 유네스코 무형유산 · 아름지기 등의 소장품과 자료를 참고했습니다. 천별 세부 출처는 직조물 라이브러리의 ‘출처’에 정리되어 있습니다.</p>
      <p>음악 · ‘There is a Place’ by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au · 효과음은 Freesound · Mixkit · Pixabay의 CC0 · 무료 소리를 다듬어 썼습니다.</p>
    </div></div>
  </main>`;
  document.body.appendChild(root);
  const shade = document.createElement('div'); shade.id = 'brandShade'; document.body.appendChild(shade);
  const peekHint = document.createElement('div'); peekHint.id = 'bpeek'; peekHint.setAttribute('aria-hidden', 'true'); peekHint.innerHTML = '<span>아래로 내려 이음 살펴보기</span><svg viewBox="0 0 32 17" aria-hidden="true"><path d="M1 2L16 9L31 2"/><path d="M1 8L16 15L31 8"/></svg>'; document.body.appendChild(peekHint);
  const arch = document.createElement('div'); arch.id = 'archive'; arch.hidden = true; arch.setAttribute('role', 'dialog'); arch.setAttribute('aria-modal', 'true'); arch.setAttribute('aria-label', '보관함');
  arch.innerHTML = `<div class="ap"><header><div><p class="ey">보관함</p><h3>내가 엮은 천</h3><p class="s">이음에서 엮은 천은 이 브라우저에 보관돼요.</p></div><button class="x" aria-label="닫기">${XICON}</button></header><div class="al"></div></div>`;
  document.body.appendChild(arch);
  const view = document.createElement('div'); view.id = 'bview'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-modal', 'true'); document.body.appendChild(view);
  const btoast = document.createElement('div'); btoast.id = 'btoast'; btoast.setAttribute('role', 'status'); document.body.appendChild(btoast);
  const head = $('.bh', root), lib = $('.lib', root), pin = $('.pin', lib), track = $('.ltrack', lib), cine = $('.cine', root), poster = $('.poster', root), cinema = $('.cinema', root), peopleSec = $('.people', root), fadeEl = $('.fade', root);

  /* ---------- 크기: 1920 폭(와이어프레임 v36 데스크톱 16:9) 기준 비례 ---------- */
  let VW = innerWidth, VH = innerHeight, S = 1, DIST = 0; const K_MIN = 0.62; // 글자를 읽을 수 있는 가장 작은 배율
  function sizes() {
    VW = innerWidth; VH = innerHeight;
    // 폭과 높이 중 더 빠듯한 쪽에 맞춤: 창을 낮고 넓게(또는 좁고 길게) 줄여도 한 화면 = 한 장면(16:9) 비율이 그대로
    const k = VW < 760 ? 0.72 : clamp(Math.min(VW / 1920, VH / 1080), K_MIN, 1.4); root.style.setProperty('--u', k.toFixed(4) + 'px');
    S = VH / 1080; lib.style.setProperty('--s', S.toFixed(4) + 'px'); track.style.transform = `translate3d(${-libX}px,0,0) scale(${S})`;
    DIST = Math.max(0, LIB.W * S - VW);
    if (lib.classList.contains('open')) lib.style.height = VH + DIST + 'px';
    apply(); cineGeo(); onScroll(); knobFit();
  }
  function knobFit() { const s = $('.seg', root); if (!s) return; const b = $('[aria-checked="true"]', s) || $$('button', s)[1], k = $('.knob', s); k.style.width = b.offsetWidth + 'px'; k.style.transform = `translateX(${b.offsetLeft}px)`; } // 화면 크기나 글꼴이 바뀌면 고른 칸에 다시 맞춤

  /* ---------- 올라오고 내려가기 ---------- */
  const B = { p: 0, target: 0, mode: 'closed', from: 'peek', anim: null };
  let raf = 0;
  function apply() {
    const p = B.p;
    root.style.transform = p >= 0.9995 ? 'none' : `translate3d(0,${((1 - p) * VH).toFixed(1)}px,0)`;
    root.style.visibility = p <= 0.0005 ? 'hidden' : 'visible';
    shade.style.opacity = (Math.min(1, p / 0.85) * 0.62).toFixed(3); shade.style.pointerEvents = p > 0.0005 ? 'auto' : 'none';
    peekHint.style.bottom = `${(p * VH + 16).toFixed(0)}px`;
    I.covered = p >= 0.9995; // 다 덮이면 체험 화면은 그리기를 쉼
  }
  function loop() {
    raf = 0; let moving = false;
    if (B.anim) { const a = B.anim, k = clamp((performance.now() - a.t0) / a.d, 0, 1); B.p = lerp(a.from, a.to, a.e(k)); if (k >= 1) { B.anim = null; a.done && a.done(); } else moving = true; }
    else if (B.mode === 'drag') { const d = B.target - B.p; B.p += d * 0.2; if (Math.abs(d) > 0.0004) moving = true; else B.p = B.target; }
    apply(); if (moving || B.anim) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  function go(to, d, done, e = eIO) { B.anim = { from: B.p, to, t0: performance.now(), d: RM ? 220 : d, e, done }; kick(); }
  let first = true;
  function prep() {
    root.setAttribute('aria-hidden', 'false');
    if (document.activeElement && document.activeElement !== document.body && !root.contains(document.activeElement)) document.activeElement.blur(); // 체험 화면의 입력칸에 글이 들어가지 않게
    const c = mine();
    $('.lead', root).innerHTML = words(c ? '방금 짠 천에는 당신과 그 사람의 시간이 담겼어요.<br>이음은 그 실이 끊기지 않도록 지키는 관계 보험이에요.' : '당신과 그 사람 사이에는 함께 지나온 시간만큼의 실이 있어요.<br>이음은 그 실이 끊기지 않도록 지키는 관계 보험이에요.', 3);
    musicPaint(); count(); requestAnimationFrame(knobFit); $('.cta [data-go="mine"]', root).textContent = c ? '내 천 다시 펼쳐 보기' : '관계 짜러 가기';
    if (first) { first = false; watch(); }
  }
  function open(src) {
    if (B.mode === 'open') return;
    const fromClosed = B.p < 0.01; if (fromClosed) prep();
    save(); B.mode = 'anim'; peekHint.classList.remove('on');
    if (fromClosed) root.scrollTop = 0;
    if (src === 'home') fx('chapter');
    go(1, src === 'home' ? 1700 : src === 'drag' ? 650 : 1000, () => { B.mode = 'open'; root.classList.add('on'); root.focus({ preventScroll: true }); onScroll(); }, src === 'drag' ? eOut : eIO);
  }
  function peek(src) {
    if (B.mode !== 'closed') return;
    prep(); save(); root.scrollTop = 0; B.mode = 'anim'; B.from = 'peek'; peekFrom = src; fx('chapter');
    go(PEEK, 1150, () => { B.mode = 'peek'; peekHint.classList.add('on'); }, eOut);
  }
  let peekFrom = '';
  function close() {
    if (B.mode === 'closed') return;
    B.mode = 'anim'; root.classList.remove('on'); peekHint.classList.remove('on'); fx('close');
    go(0, B.p > 0.5 ? 1100 : 700, () => { B.mode = 'closed'; root.setAttribute('aria-hidden', 'true'); stopFilm(); });
  }
  function startDrag() { B.anim = null; B.from = B.p > 0.98 ? 'open' : 'peek'; B.mode = 'drag'; B.target = B.p; root.classList.remove('on'); peekHint.classList.remove('on'); }
  let snapT = 0;
  function armSnap() { clearTimeout(snapT); snapT = setTimeout(snap, 170); }
  function snap() {
    if (B.mode !== 'drag') return; const p = B.target;
    if (p >= 0.5) { B.mode = 'anim'; open('drag'); }
    else if (B.from === 'open' || p < 0.1) close();
    else { B.mode = 'anim'; go(PEEK, 600, () => { B.mode = 'peek'; peekHint.classList.add('on'); }, eOut); }
  }
  const modal = () => !arch.hidden || !view.hidden;
  const ringArmed = () => { const r = $('#ring'); return !!(r && !r.hidden && !r.classList.contains('open') && $('#ring .down.on')); };
  let acc = 0, accT = 0;
  function push(dy, e) { // 아래로 내리는 만큼 브랜드 화면이 올라옴. 펼친 뒤 맨 위에서 위로 올리면 다시 내려감
    if (modal()) return false;
    if (B.mode === 'closed') {
      if (!ringArmed() || dy <= 0) return false;
      if (performance.now() - accT > 400) acc = 0; accT = performance.now(); acc += dy; if (e) { e.preventDefault(); e.stopPropagation(); }
      if (acc > 50) { acc = 0; peek('ring'); } return true;
    }
    if (B.mode === 'open') { if (!(root.scrollTop <= 0 && dy < 0)) return false; startDrag(); }
    else if (B.mode === 'anim') { if (B.anim && (B.anim.to !== PEEK || B.p < PEEK * 0.85)) { if (e) { e.preventDefault(); e.stopPropagation(); } return true; } startDrag(); } // 살짝 내려가는 도중에 이어 들어온 휠은 그 움직임을 끊지 않음
    else if (B.mode !== 'drag') startDrag();
    if (e) { e.preventDefault(); e.stopPropagation(); }
    B.target = clamp(B.target + dy / (VH * 0.95), 0, 1); kick(); armSnap(); return true;
  }
  addEventListener('wheel', (e) => { push(e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY, e); }, { passive: false, capture: true });
  let ty = null, tx = null;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true, capture: true });
  addEventListener('touchmove', (e) => { if (ty == null) return; const y = e.touches[0].clientY, x = e.touches[0].clientX, dy = ty - y, dx = tx - x; ty = y; tx = x; if (Math.abs(dy) < Math.abs(dx) && B.mode === 'closed') return; push(dy * 1.4, e); }, { passive: false, capture: true });
  addEventListener('touchend', () => { ty = tx = null; if (B.mode === 'drag') snap(); }, { capture: true });
  shade.addEventListener('click', () => { if (B.mode === 'peek') close(); });
  root.addEventListener('click', (e) => { if (B.mode === 'peek') { e.preventDefault(); e.stopPropagation(); open('drag'); } }, true);
  document.addEventListener('click', (e) => { const d = e.target.closest && e.target.closest('#ring .down.on'); if (d && B.mode === 'closed') { e.stopPropagation(); peek('ring'); } }, true);
  addEventListener('keydown', (e) => {
    if (modal()) { if (e.key === 'Escape') { shutModal(); e.stopPropagation(); } return; }
    if (B.mode === 'closed') return;
    if (B.mode === 'peek') { if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); open('drag'); } else if (e.key === 'Escape' || e.key === 'ArrowUp') close(); e.stopPropagation(); return; }
    const pc = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.pc[role="button"]'); if (pc && root.contains(pc)) { e.preventDefault(); openPerson(pc.dataset.k); } // 사람 카드: 키보드로도 작은 창 열기
    e.stopPropagation(); // 덮여 있는 동안 체험 화면의 키(고리 돌리기 등)가 움직이지 않게
  }, true);
  addEventListener('resize', () => { clearTimeout(sizes.t); if (fsHost()) return; sizes.t = setTimeout(sizes, 80); }); // 영상이 전체 화면인 동안(창 크기가 화면 크기로 바뀜)은 뒤의 페이지 배율을 그대로 둠: 나올 때 커졌다 작아지는 버벅임이 없게

  /* ---------- 보관함 ---------- */
  const KEY = 'ieum.archive';
  const load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  function store(list) { for (let n = list.length; n >= 0; n--) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, n))); return; } catch (e) {} } } // 자리가 모자라면 오래된 천부터 덜어냄
  let fresh = '';
  function mine() { try { return I.myCloth ? I.myCloth() : null; } catch (e) { return null; } }
  function save() {
    const c = mine(); if (!c) return;
    const list = load(), i = list.findIndex((x) => x.key === c.key);
    if (i >= 0) { list[i] = Object.assign(list[i], c); store(list); return; }
    list.unshift(c); store(list); fresh = c.key; count(true);
    const jo = (() => { const k = (c.title || ' ').trim().slice(-1).charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 && k % 28 ? '을' : '를'; })(); setTimeout(() => toast(`내 천 <b>「${esc(c.title)}」</b>${jo} 보관함에 담았어요`), 500);
  }
  function count(bump) { const b = $('.arch', head); $('i', b).textContent = load().length; if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
  const fmt = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
  const CH = ['01 처음', '02 순간', '03 아쉬움', '04 지금'];
  function openArchive(key) {
    const list = load(), al = $('.al', arch);
    if (key) {
      const c = list.find((x) => x.key === key); if (!c) return openArchive();
      al.innerHTML = `<div class="det"><button class="back">← 목록으로</button><div class="im">${c.img ? `<img src="${c.img}" alt="${esc(c.title)}">` : ''}</div><h4>${esc(c.title)}</h4><p class="m">${esc(c.me)} × ${esc(c.them)}${c.rel ? ' · ' + esc(c.rel) : ''} · ${fmt(c.at)}</p>
        <ol>${(c.lines || []).map((s, i) => (s ? `<li class="${i === 2 ? 'amb' : ''}"><i>${CH[i]}</i>${esc(s)}</li>` : '')).join('')}</ol>${c.key === (mine() || {}).key ? '<button class="go">이 천 다시 펼쳐 보기</button>' : ''}</div>`;
      $('.back', al).onclick = () => openArchive(); const g = $('.go', al); if (g) g.onclick = () => { shutModal(); close(); };
    } else {
      al.innerHTML = list.length ? `<div class="grid">${list.map((c, i) => `<button class="it" data-k="${esc(c.key)}" style="--i:${i}"><span class="im">${c.img ? `<img src="${c.img}" alt="">` : ''}${c.key === fresh ? '<span class="new">방금 담음</span>' : ''}</span><span class="t">${esc(c.title)}</span><span class="w">${esc(c.me)} × ${esc(c.them)} · ${fmt(c.at)}</span></button>`).join('')}</div>`
        : '<div class="empty"><b>아직 보관한 천이 없어요</b>관계 짜기에서 한 사람과의 이야기를 들려주면<br>완성된 천이 이곳에 담겨요.</div>';
      $$('.it', al).forEach((b) => (b.onclick = () => openArchive(b.dataset.k)));
    }
    if (arch.hidden) { arch.hidden = false; requestAnimationFrame(() => arch.classList.add('on')); fx('open'); setTimeout(() => $('.x', arch).focus({ preventScroll: true }), 50); }
  }
  function shutModal() { for (const m of [arch, view]) if (!m.hidden) { m.classList.remove('on'); setTimeout(() => { m.hidden = true; }, 450); } fx('close'); root.focus({ preventScroll: true }); }
  arch.addEventListener('click', (e) => { if (e.target === arch || e.target.closest('.x')) shutModal(); });
  view.addEventListener('click', (e) => { if (e.target === view || e.target.closest('.x')) shutModal(); });
  function toast(html) { btoast.innerHTML = html; btoast.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => btoast.classList.remove('on'), 3200); }

  /* ---------- 머리 막대 · 길잡이 ---------- */
  const G = { raf: 0 };
  function glide(y, done) {
    cancelAnimationFrame(G.raf); const y0 = root.scrollTop, dy = y - y0;
    if (Math.abs(dy) < 2 || RM) { root.scrollTop = y; done && done(); return; }
    const d = clamp(520 + Math.abs(dy) * 0.11, 700, 1500), t0 = performance.now();
    const step = (now) => { const k = clamp((now - t0) / d, 0, 1); root.scrollTop = y0 + dy * eIO(k); if (k < 1) G.raf = requestAnimationFrame(step); else { G.raf = 0; done && done(); } };
    G.raf = requestAnimationFrame(step);
  }
  const unglide = () => { if (G.raf) { cancelAnimationFrame(G.raf); G.raf = 0; } };
  root.addEventListener('wheel', unglide, { passive: true }); root.addEventListener('touchstart', unglide, { passive: true });
  function goTo(where) {
    if (where === 'weave' || where === 'mine') return close();
    if (where === 'again') { try { sessionStorage.setItem('ieum.again', '1'); } catch (_) {} location.reload(); return; }
    if (where === 'archive') return openArchive();
    if (where === 'top') { if (lib.classList.contains('open')) foldLib(true); root.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); return; }
    if (where === 'lib') { lazyFigs(true); glide(lib.offsetTop, () => { if (!lib.classList.contains('open')) unfoldLib(); }); } // 라이브러리 자리까지 미끄러지듯 간 뒤, 도착하면 펼침
  }
  root.addEventListener('click', (e) => {
    if (B.mode !== 'open') return; const b = e.target.closest('[data-go]'); if (!b) return;
    if (b.dataset.go !== 'archive') fx('tap'); goTo(b.dataset.go);
  });
  const musicBtn = $('.bmusic', head);
  function musicPaint() { const on = !I.sound || I.sound.on; musicBtn.setAttribute('aria-pressed', on); musicBtn.title = on ? '음악 끄기' : '음악 켜기'; }
  // 영상마다 따로인 상태 (페이지 음악과 무관). 영상이 들어오면 그 <video>에 그대로 적용됨
  const MED = new Map(), medOf = (h) => MED.get(h) || MED.set(h, { muted: false, vol: 0.6 }).get(h), hostOf = (m) => m.closest('.poster, .cine');
  function mctlPaint() {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    [poster, cine].forEach((h) => {
      const st = medOf(h), fs = fsEl === h || h.classList.contains('max'), was = h.classList.contains('isfs');
      h.classList.toggle('isfs', fs); if (fs !== was) wakeCtl(h);
      $$('.mctl, .mfs', h).forEach((m) => m.classList.toggle('off', st.muted));
      $$('.mmute', h).forEach((b) => b.setAttribute('aria-label', st.muted ? '영상 소리 켜기' : '영상 소리 끄기'));
      $$('.mfull', h).forEach((b) => b.setAttribute('aria-label', fs ? '전체 화면 끝내기' : '전체 화면으로 보기'));
      $$('.mvol', h).forEach((s) => { s.style.setProperty('--v', (st.vol * 100).toFixed(1) + '%'); s.setAttribute('aria-valuenow', Math.round(st.vol * 100)); });
      const v = $('video.mv', h); if (v) { v.muted = st.muted; v.volume = st.vol; }
    });
  }
  function wakeCtl(h) { // 전체 화면에서 마우스를 움직이면 긴 바가 나타나고, 재생 중에 잠시 가만히 있으면 사라짐
    h.classList.remove('idle'); clearTimeout(h.idleT); if (!h.classList.contains('isfs')) return;
    h.idleT = setTimeout(() => { if (isPlaying(h) && !$('.mfs:hover, .mfs .drag, .mfs :focus-visible', h)) h.classList.add('idle'); }, 2600);
  }  const toggleMusic = () => { const m = document.getElementById('music'); if (m) m.click(); setTimeout(musicPaint, 30); };
  musicBtn.addEventListener('click', toggleMusic);
  // 음악 버튼에 마우스를 올리면 아래에 음량 바 (직조 화면의 음악 버튼과 같은 음량). 조절하고 버튼과 바에서 벗어나면 천천히 사라짐
  const bvol = $('.bvol', head), bvIn = $('input', bvol);
  const bvPaint = () => { bvIn.value = Math.round((I.sound ? I.sound.vol : 0.7) * 100); bvol.style.setProperty('--v', bvIn.value + '%'); };
  let bvT = 0; const bvShow = (on) => { clearTimeout(bvT); if (on) { bvPaint(); bvol.classList.add('on'); } else bvT = setTimeout(() => { if (!bvol.matches(':hover') && !musicBtn.matches(':hover') && !bvol.classList.contains('drag')) bvol.classList.remove('on'); }, 700); };
  for (const x of [musicBtn, bvol]) { x.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && bvShow(true)); x.addEventListener('pointerleave', () => bvShow(false)); }
  bvIn.addEventListener('input', () => { if (!I.sound) return; I.sound.volume(bvIn.value / 100); bvPaint(); if (!I.sound.on && bvIn.value > 0) toggleMusic(); });
  bvIn.addEventListener('pointerdown', () => bvol.classList.add('drag')); addEventListener('pointerup', () => { if (bvol.classList.contains('drag')) { bvol.classList.remove('drag'); bvShow(false); } });

  /* ---------- 스크롤에 따라 ---------- */
  let ticking = false, libX = 0, wayIdx = 0;
  // 우리의 방식: 고른 자리로 동그란 빛이 천천히 옮겨 가 비춤. 스크롤과는 상관없이, 아래 01~04(번호 · 제목 · 설명 · 위의 선)를 누를 때만 그 자리로
  // 우리의 방식 그림: 늦게 불러지는 그림이 글보다 늦게 '뚝' 나타나지 않게, 그림이 다 불러진 뒤 부드럽게 드러남
  $$('.way .frame > img', root).forEach((im) => { const ok = () => im.classList.add('ok'); if (im.complete && im.naturalWidth) ok(); else im.addEventListener('load', ok, { once: true }); });
  function pickWay(wi) { wayIdx = wi; const s = ways[wi][3], fr = $('.way .frame', root); fr.style.setProperty('--sx', s[0] + '%'); fr.style.setProperty('--sy', s[1] + '%'); fr.style.setProperty('--sr', `calc(${s[2]} * var(--u) * var(--wk, 1))`); $('.glow', fr).style.setProperty('--gs', (s[2] / ways[0][3][2]).toFixed(3)); $$('.way .col', root).forEach((b, i) => { b.classList.toggle('on', i === wi); b.setAttribute('aria-pressed', i === wi); }); }
  $('.way .cols', root).addEventListener('click', (e) => { const b = e.target.closest('.col'); if (!b || B.mode !== 'open') return; fx('tap'); pickWay(+b.dataset.w); });
  function onScroll() {
    ticking = false; const top = root.scrollTop;
    // 머리 막대: 내려 읽어도 늘 위에 고정. 라이브러리 전시실을 펼쳐 그 안에 들어가 있는 동안만 전시실 바에 자리를 내줌
    const inLib = lib.classList.contains('open') && top >= lib.offsetTop - 2 && top <= lib.offsetTop + DIST + 2;
    head.classList.toggle('hide', inLib);
    // 브랜드 필름 포스터: (v12) 스크롤에 따라 당겨지던 움직임은 없앰
    { const pr = poster.getBoundingClientRect(); if (isPlaying(poster) && !fsHost() && (pr.bottom < VH * 0.2 || pr.top > VH * 0.8)) pauseMedia(poster); } // 브랜드 필름을 보다가 화면 밖으로 내려가면 멈춤
    // 라이브러리: 펼친 동안은 내려 읽는 만큼 옆으로
    if (lib.classList.contains('open')) {
      libX = clamp(top - lib.offsetTop, 0, DIST); track.style.transform = `translate3d(${(-libX).toFixed(1)}px,0,0) scale(${S})`;
      $('.lprog i', lib).style.transform = `scaleX(${DIST ? (libX / DIST).toFixed(4) : 0})`; $('.lhint', lib).classList.toggle('off', libX > 60);
      let on = 0; LIB.rooms.forEach((r, i) => { if (libX + VW * 0.45 >= r[0] * S) on = i; }); $$('.lbar nav button', lib).forEach((b, i) => b.classList.toggle('on', i === on));
      lazyFigs();
    }
    // 우리가 믿는 것: '관계의 영속성'이 진한 글씨에서 천천히 연해짐 → 아래 천이 가운데부터 화면 가득 펼쳐짐
    const h2 = $('.belief h2', root), ht = clamp((VH * 0.72 - h2.getBoundingClientRect().top) / (VH * 0.4), 0, 1), c0 = [48, 47, 43], c1 = [214, 206, 193];
    h2.style.setProperty('--fwc', `rgb(${c0.map((v, i) => Math.round(lerp(v, c1[i], ht))).join(',')})`);
    // 우리가 믿는 것: 띠가 화면에 3분의 1 넘게 들어오면 가운데부터 저절로 펼쳐지고, 화면에서 완전히 벗어나면 다시 접혀 다음에 또 펼쳐짐 (스크롤 양과는 상관없이 스스로 재생)
    const belt = $('.belief .belt', root), bl = belt.getBoundingClientRect(), bv = (Math.min(bl.bottom, VH) - Math.max(bl.top, 0)) / Math.max(1, bl.height);
    if (bv >= 0.35) belt.classList.add('open'); else if (bl.bottom <= 0 || bl.top >= VH) belt.classList.remove('open');
    // 사람들 줄은 화면 밖에선 멈춤
    const mr = $('.marq', root).getBoundingClientRect(); M.vis = !(mr.bottom < 0 || mr.top > VH); if (M.vis) marqKick();
    filmCheck();
  }
  root.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- 나타나기 ---------- */
  let io = null;
  function watch() {
    // 나타나는 효과: 화면에 들어올 때마다 다시 재생. 화면에서 완전히 벗어나면 처음 상태로 돌려 두었다가, 올리든 내리든 다시 들어오면 또 나타남
    io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) en.target.classList.add('in'); }), { root, threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    const gone = new IntersectionObserver((es) => es.forEach((en) => { if (!en.isIntersecting) en.target.classList.remove('in'); }), { root, threshold: 0 });
    $$('.rv, .words, .thread', root).forEach((el) => { io.observe(el); gone.observe(el); });
    // 서비스 가격: 화면에 들어올 때마다 숫자가 0부터 다시 차오름. 벗어나면 0으로 돌려 둠
    const pio = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) ticker(en.target); else untick(en.target); }), { root, threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    $$('.plan', root).forEach((el) => pio.observe(el));
  }
  function ticker(card) { // 값이 0에서 차오름 (21st.dev 'number ticker' 결)
    const b = $('.pp b', card), v = +b.dataset.v, t0 = performance.now(), d = RM ? 1 : 1400, tk = (card._tk = (card._tk || 0) + 1);
    b.textContent = '0';
    const step = () => { if (card._tk !== tk) return; const k = clamp((performance.now() - t0) / d, 0, 1); b.textContent = Math.round(v * eOut(k)).toLocaleString('ko-KR'); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function untick(card) { card._tk = (card._tk || 0) + 1; $('.pp b', card).textContent = '0'; }

  /* ---------- 이음과 함께한 사람들: 저절로 흐르다가, 마우스를 올리면 멈추고, 누른 채 좌우로 끌면 그만큼 따라 움직임 ---------- */
  const marq = $('.marq', root), mtrack = $('.track', marq);
  const M = { x: 0, v: 0, hover: false, drag: false, vis: false, raf: 0, last: 0, px: 0, pt: 0, moved: 0 };
  const half = () => mtrack.scrollWidth / 2;
  const speed = () => (RM ? 0 : half() / (people.length * 10)); // (v8) 조금 더 빠르게: 카드 한 장이 지나가는 데 13초 → 10초 (약 1.3배)
  function marqDraw() { const h = half(); if (h > 0) { M.x = ((M.x % h) + h) % h; } mtrack.style.transform = `translate3d(${(-M.x).toFixed(2)}px,0,0)`; }
  function marqTick(now) {
    M.raf = 0; const dt = Math.min(0.05, (now - M.last) / 1000); M.last = now;
    if (!M.drag) {
      if (Math.abs(M.v) > 4) { M.x += M.v * dt; M.v *= Math.pow(0.04, dt); } // 놓은 뒤 조금 미끄러지다 멈춤
      else { M.v = 0; if (!M.hover && view.hidden) M.x += speed() * dt; } // 팝업이 열린 동안은 멈춤
    }
    marqDraw();
    if (M.vis && B.mode !== 'closed') M.raf = requestAnimationFrame(marqTick);
  }
  function marqKick() { if (!M.raf) { M.last = performance.now(); M.raf = requestAnimationFrame(marqTick); } }
  marq.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') M.hover = true; });
  marq.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') M.hover = false; });
  marq.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || B.mode !== 'open') return;
    M.drag = true; M.v = 0; M.px = e.clientX; M.pt = performance.now(); M.moved = 0; M.card = e.target.closest('.pc'); marq.classList.add('grab');
    try { marq.setPointerCapture(e.pointerId); } catch (_) {}
    marqKick();
  });
  marq.addEventListener('pointermove', (e) => {
    if (!M.drag) return; const dx = e.clientX - M.px, now = performance.now(), dt = Math.max(1, now - M.pt);
    M.x -= dx; M.moved += Math.abs(dx); M.v = lerp(M.v, (-dx / dt) * 1000, 0.35); M.px = e.clientX; M.pt = now; marqDraw();
  });
  const marqUp = (e) => { if (!M.drag) return; M.drag = false; marq.classList.remove('grab'); if (performance.now() - M.pt > 90) M.v = 0; M.v = clamp(M.v, -2600, 2600); try { marq.releasePointerCapture(e.pointerId); } catch (_) {} marqKick(); };
  marq.addEventListener('pointerup', marqUp); marq.addEventListener('pointercancel', marqUp);
  marq.addEventListener('click', (e) => { if (M.moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true); // 끌고 난 뒤의 클릭은 무시
  marq.addEventListener('dragstart', (e) => e.preventDefault());
  /* 사람 카드를 누르면 작은 창: 왼쪽 직조물 전경, 오른쪽 이야기 (본편 13 둘러보기와 같은 글 · ring-data.js) */
  function openPerson(k) {
    const d = RD[k]; if (!d) return; fx('open');
    const th = (t) => (t ? `<span class="th"><i style="background:${esc(t[2])}"></i>${esc(t[0])} · ${esc(t[1])}</span>` : '');
    view.innerHTML = `<div class="bv pv"><button class="x" aria-label="닫기">${XICON}</button><div class="pvi"><img src="img/${d.image || ('ring/' + k + '.webp')}?r=40" alt="〈${esc(d.title)}〉 걸리는 직조물 전경"></div><div class="pvt"><p class="k">${esc(d.rel)} · ${esc(d.who)}</p><h4>〈${esc(d.title)}〉</h4><p class="ths">${th(d.me)}${th(d.them)}</p><p class="q">“${esc(d.quote)}”</p><p class="ds">${esc(d.story)}</p><p class="lf"><b>천에 남은 것</b>${esc(d.left)}</p><p class="mt">무늬 · ${esc(d.weave || '')}${d.date ? ' · ' + esc(d.date) : ''}</p></div></div>`;
    view.setAttribute('aria-label', `〈${d.title}〉 직조물 자세히 보기`); view.hidden = false; requestAnimationFrame(() => view.classList.add('on')); setTimeout(() => $('.x', view).focus({ preventScroll: true }), 50);
  }
  marq.addEventListener('click', (e) => { const c = e.target.closest('.pc') || M.card; M.card = null; if (c && B.mode === 'open') openPerson(c.dataset.k); }); // 끌기용으로 포인터를 붙잡아 두어 클릭이 카드가 아닌 흐름에 떨어지므로, 누를 때의 카드를 씀
  marq.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { M.x += e.deltaX; M.v = 0; marqDraw(); e.preventDefault(); } }, { passive: false }); // 트랙패드로 옆으로 밀어도 같은 방향으로

  /* ---------- 서비스 가격: 몇 명을 고르면 맞는 요금제가 앞으로 ---------- */
  const seg = $('.seg', root), knob = $('.knob', seg);
  function pickPlan(n) {
    $$('button', seg).forEach((b, i) => b.setAttribute('aria-checked', i === n)); const b = $$('button', seg)[n];
    knob.style.width = b.offsetWidth + 'px'; knob.style.transform = `translateX(${b.offsetLeft}px)`;
    $$('.plan', root).forEach((c, i) => { c.classList.toggle('feat', i === n); const st = $('.start', c); st.classList.toggle('b2', i !== n); });
  }
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { fx('tap'); pickPlan(+b.dataset.n); } });
  root.addEventListener('click', (e) => { if (e.target.closest('.plan .start, .plan .more')) { fx('tap'); toast('이음은 2035년 가상 브랜드라 가입은 열려 있지 않아요 · 지금은 <b>관계 짜기</b>를 체험할 수 있어요'); } });

  /* ---------- 시네마 필름 (v10 · 와이어프레임 v36): 평소엔 띠 한 줄 — 왼쪽 글과 버튼, 오른쪽을 꽉 채운 반복 영상.
     '시네마 필름 보러 가기'를 누르면(띠 자체는 눌러도 그대로) 화면이 필름 자리로 미끄러지고, 오른쪽 영상 화면이 16:9 틀로 커지며 펼쳐져 첫 장면에서 멈춘 채 기다림 → 재생을 눌러야 시작.
     펼친 창은 스크롤로 벗어나도 접히지 않고(보던 중이면 멈춤) 그대로 기다림.
     끝나거나 '건너뛰기'를 누르면 영상 화면이 다시 띠로 접히고, 아래 '이음과 함께한 사람들'로 이어짐 ---------- */
  const PV = { t: 0, on: false, last: 0, dur: 42 }; // 브랜드 필름: 영상 파일을 못 읽을 때만 쓰는 자리 시간(초)
  const C = { open: false, glide: false, t: 0 };
  const lv = $('video.lv', cine), cslot = $('.cslot', cinema);
  const vidOf = (h) => $('video.mv', h);
  const mvC = vidOf(cine);
  function cineGeo() { // 펼친 높이(상단 바 아래 한 화면)와, 그 안 16:9 틀의 자리를 재서 영상 화면을 그 자리에
    if (!fsHost()) cinema.style.setProperty('--oh', Math.round(innerHeight - head.offsetHeight) + 'px');
    if (!C.open) { ['--kx', '--ky', '--kw', '--kh'].forEach((k) => cine.style.removeProperty(k)); return; }
    const a = cinema.getBoundingClientRect(), b = cslot.getBoundingClientRect();
    cine.style.setProperty('--kx', (b.left - a.left).toFixed(1) + 'px'); cine.style.setProperty('--ky', (b.top - a.top).toFixed(1) + 'px');
    cine.style.setProperty('--kw', b.width.toFixed(1) + 'px'); cine.style.setProperty('--kh', b.height.toFixed(1) + 'px');
  }
  function cineAnim() { cinema.classList.add('anim'); clearTimeout(C.t); C.t = setTimeout(() => cinema.classList.remove('anim'), RM ? 60 : 1400); }
  function openCine() {
    if (C.open || B.mode !== 'open') return; C.open = true; warmPeople(); /* 소리: 버튼 누름 공통 소리(시나리오 감상 버튼과 같은 톡) */
    if (isPlaying(poster)) pauseMedia(poster); warmVid(mvC); if (mvC.currentTime > 0.05) mvC.currentTime = 0; // 누르는 순간부터 영상을 읽기 시작 · 브랜드 필름이 흐르고 있으면 멈춤(두 소리가 겹치지 않게)
    cineAnim(); cinema.classList.add('open'); cineGeo(); cine.tabIndex = 0; lv.pause(); cine.classList.add('mvon'); /* 펼치는 순간 반복 영상은 멈추고 본 영상의 첫 장면(영상이 읽히기 전엔 같은 장면 그림)으로 바뀌어 멈춘 채 기다림 */
    requestAnimationFrame(() => C.open && cineGeo()); [250, 700, 1300].forEach((ms) => setTimeout(() => C.open && !fsHost() && cineGeo(), ms)); // 처음 펼칠 때 글자 자리가 늦게 잡혀도 틀이 제자리로 (움직이는 중이면 부드럽게 이어서)
    C.glide = true; glide(cinema.offsetTop - head.offsetHeight, () => { C.glide = false; }); paintPlay();
  }
  function closeCine(how) { // how: 'people'(끝 · 건너뛰기: 접힌 뒤 사람들로) | 'quiet'(화면 밖으로 멀리 벗어났을 때: 움직임 없이 조용히 접음)
    if (!C.open) return; C.open = false; C.glide = false;
    if (fsHost() === cine) exitFull();
    mvC.pause(); cine.classList.remove('mvon'); cine.removeAttribute('tabindex');
    if (how === 'quiet') { // 필름이 화면 위로 지나간 뒤 접히면 그만큼 아래 내용이 당겨 올라오므로, 보던 자리가 그대로 남게 스크롤을 맞춤
      const above = cinema.getBoundingClientRect().bottom <= 0, h0 = cinema.offsetHeight;
      cinema.classList.remove('anim', 'open'); cineGeo(); if (above) root.scrollTop -= h0 - cinema.offsetHeight;
    } else {
      const shrink = cinema.offsetHeight - $('.ctx', cinema).offsetHeight; // 접히며 줄어들 높이: 사람들 자리를 접힌 뒤 기준으로 미리 잼
      cineAnim(); cinema.classList.remove('open'); cineGeo();
      if (how === 'people') { const to = peopleSec.offsetTop - shrink - head.offsetHeight; setTimeout(() => glide(to), RM ? 0 : 450); }
    }
    paintPlay(); filmCheck();
  }
  function filmCheck() {
    if (B.mode !== 'open') { if (!lv.paused) lv.pause(); return; }
    posterCheck();
    const r = cinema.getBoundingClientRect(), inV = r.bottom > 0 && r.top < VH;
    if (inV && !C.open && !cine.classList.contains('mvon')) { if (lv.paused) { const p = lv.play(); if (p && p.catch) p.catch(() => {}); } } else if (!lv.paused) lv.pause(); // 반복 화면은 보일 때만 돎
    if (!C.open || C.glide || fsHost()) return;
    const c = cine.getBoundingClientRect(), vis = (Math.min(c.bottom, VH) - Math.max(c.top, 0)) / Math.max(1, c.height);
    if (vis < 0.3 && isPlaying(cine)) pauseMedia(cine); // 보다가 화면 밖으로 벗어나면 멈춤 (창은 펼친 그대로 기다림: 끝나거나 건너뛰기를 눌러야 접힘)
  }
  function posterCheck() { // 브랜드 필름: 가까워지면 미리 읽어 두고, 보다가 화면 밖으로 벗어나면 멈춤
    const r = poster.getBoundingClientRect(), pv = vidOf(poster);
    if (pv && r.top < VH * 1.5 && r.bottom > -VH * 0.5) warmVid(pv);
    const vis = (Math.min(r.bottom, VH) - Math.max(r.top, 0)) / Math.max(1, r.height);
    if (vis < 0.3 && isPlaying(poster) && fsHost() !== poster) pauseMedia(poster);
  }
  function warmVid(v) { if (v.preload === 'auto') return; v.preload = 'auto'; if (v.readyState === 0) v.load(); } // preload만 바꿔서는 읽기를 시작하지 않는 브라우저가 있어 직접 시작
  function stopFilm() { PV.on = false; $$('video', root).forEach((x) => x.pause()); paintPlay(); }
  function isPlaying(h) { const v = vidOf(h); if (v) return !v.paused && !v.ended; return h === poster && PV.on; }
  function playMedia(h) {
    const o = h === poster ? cine : poster; if (isPlaying(o)) pauseMedia(o); // 한 번에 한 영상만: 다른 필름이 흐르고 있으면 멈춤
    const v = vidOf(h); if (v) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    else if (h === poster) { if (PV.t >= PV.dur) PV.t = 0; PV.on = true; PV.last = performance.now(); requestAnimationFrame(posterTick); }
    paintPlay();
  }
  function pauseMedia(h) { const v = vidOf(h); if (v) v.pause(); else PV.on = false; paintPlay(); }
  const togglePlay = (h) => (isPlaying(h) ? pauseMedia(h) : playMedia(h));
  function posterTick(now) {
    if (!PV.on) return; PV.t += (now - PV.last) / 1000; PV.last = now; setProg(poster, PV.t / PV.dur);
    if (PV.t >= PV.dur) { PV.on = false; PV.t = 0; setProg(poster, 0); if (fsHost() === poster) exitFull(); paintPlay(); return; }
    requestAnimationFrame(posterTick);
  }
  function paintPlay() { // 재생 중 / 멈춤 표시: 가운데 재생 표시 · 긴 바의 재생↔일시정지 아이콘
    [poster, cine].forEach((h) => {
      const on = isPlaying(h), v = vidOf(h), began = v ? v.currentTime > 0.05 || on : h === poster && (PV.on || PV.t > 0);
      h.classList.toggle('playing', on); h.classList.toggle('paused', !on && (h === poster || C.open)); /* 시네마 필름: 펼친 뒤 재생을 누르기 전까지 첫 장면에서 재생 표시와 함께 기다림 */
      $$('.mplay', h).forEach((b) => { b.classList.toggle('on', on); b.setAttribute('aria-label', on ? '일시정지' : '재생'); });
      wakeCtl(h);
    });
    const pv = vidOf(poster), held = pv ? pv.currentTime > 0.05 || !pv.paused : PV.on || PV.t > 0;
    poster.classList.toggle('held', held); poster.classList.toggle('started', !!pv && held); /* 한 번 재생한 뒤 멈춘 동안은 스크롤 당김도 멈춰, 멈춘 화면이 그대로 · 재생하면 포스터 그림 대신 영상 */
    const loud = [poster, cine].some((h) => { const v = vidOf(h); return v && !v.paused && !v.ended && !v.muted && v.volume > 0.01; });
    if (I.sound && I.sound.duck) I.sound.duck(loud ? 0 : 1); // 영상이 소리를 내는 동안 배경 음악은 천천히 비켜 줌
  }
  function warmPeople() { // 카드 그림을 미리 풀어 둠: 올라오는 순간 그림을 처음 읽느라 멈칫하지 않게
    if (warmPeople.done) return; warmPeople.done = true;
    $$('.people img', root).forEach((im) => { im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); });
  }
  $('.skip', cinema).addEventListener('click', () => { fx('tap'); closeCine('people'); });
  $('.cgo', cinema).addEventListener('click', () => openCine());
  mvC.addEventListener('loadeddata', () => { if (C.open) cine.classList.add('mvon'); }); // 펼친 뒤 첫 장면이 준비되면 반복 화면 위로 그 장면이 스며들어 멈춘 채 기다림
  mvC.addEventListener('playing', () => cine.classList.add('mvon'));
  mvC.addEventListener('ended', () => closeCine('people'));
  const pvV = vidOf(poster); pvV.addEventListener('ended', () => { if (fsHost() === poster) exitFull(); pvV.currentTime = 0; setProg(poster, 0); paintPlay(); }); // 끝나면 포스터로 돌아옴
  // 화면을 누르면 그 영상만 재생 ↔ 일시정지. 시네마 필름은 띠일 때 누르면 펼쳐짐
  poster.addEventListener('click', (e) => { if (e.target.closest('.mctl, .mfs, .bar')) return; togglePlay(poster); });
  poster.addEventListener('keydown', (e) => { if (e.target === poster && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); togglePlay(poster); } });
  cine.addEventListener('click', (e) => { if (!C.open || e.target.closest('.mctl, .mfs, .bar')) return; togglePlay(cine); }); // 띠일 땐 눌러도 그대로 (버튼으로만 펼침)
  cine.addEventListener('keydown', (e) => { if (C.open && e.target === cine && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); togglePlay(cine); } });
  [poster, cine].forEach((h) => { ['pointermove', 'pointerdown'].forEach((ev) => h.addEventListener(ev, () => { if (h.classList.contains('isfs')) wakeCtl(h); })); });

  /* 영상 조절 바: 그 영상만의 소리 켜고 끄기 · 소리 크기 · 재생 위치 · 전체 화면 */
  const fsHost = () => document.fullscreenElement || document.webkitFullscreenElement || $('.poster.max, .cine.max', root);
  const maxOn = (h, v) => { h.classList.toggle('max', v); if (!v && (innerWidth !== VW || innerHeight !== VH)) sizes(); mctlPaint(); onScroll(); }; // 브라우저 전체 화면이 막힌 곳(액자 안 등)에서는 창을 가득 채움
  const exitFull = () => { const mx = $('.poster.max, .cine.max', root); if (mx) return maxOn(mx, false); const x = document.exitFullscreen || document.webkitExitFullscreen; if (fsHost() && x) { const p = x.call(document); if (p && p.catch) p.catch(() => {}); } };
  window.addEventListener('keydown', (e) => { const mx = e.key === 'Escape' && $('.poster.max, .cine.max', root); if (mx) { e.stopPropagation(); maxOn(mx, false); } }, true); // 다른 Esc 처리(창 닫기 등)보다 먼저: 전체 창만 닫음
  function goFull(h) { // 그 영상을 화면 가득 (시네마 필름은 펼친 동안만)
    if (fsHost()) return exitFull();
    if (h === cine && !C.open) return;
    const rq = h.requestFullscreen || h.webkitRequestFullscreen, ok = document.fullscreenEnabled || document.webkitFullscreenEnabled;
    if (!rq || !ok) return maxOn(h, true);
    const p = rq.call(h); if (p && p.catch) p.catch(() => maxOn(h, true));
  }
  function setProg(h, p) { // 재생 위치: 영상 아래 가는 줄과 전체 화면 긴 바의 재생 바를 함께
    const k = clamp(p, 0, 1), t = `scaleX(${k.toFixed(4)})`; $$('.mprog i, .bar i', h).forEach((i) => (i.style.transform = t)); $('.mprog', h).setAttribute('aria-valuenow', Math.round(k * 100));
  }
  function seek(h, p) { // 재생 바를 눌러 옮기기
    const v = vidOf(h); if (v && v.duration) { v.currentTime = p * v.duration; return setProg(h, p); }
    if (v) { warmVid(v); v.addEventListener('loadedmetadata', () => { v.currentTime = p * v.duration; }, { once: true }); return setProg(h, p); } // 아직 영상 정보를 읽기 전이면 읽히는 대로 그 자리로
    if (h === poster) { PV.t = p * PV.dur; return setProg(poster, p); }
  }
  function drag(el, at) { // 누르고 끌어서 값 바꾸기
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('drag'); at(e); });
    el.addEventListener('pointermove', (e) => { if (el.classList.contains('drag')) at(e); });
    const up = () => { el.classList.remove('drag'); const h = hostOf(el); if (h) wakeCtl(h); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  const ratio = (el, e) => { const r = el.getBoundingClientRect(); return el.classList.contains('vert') ? clamp((r.bottom - e.clientY) / r.height, 0, 1) : clamp((e.clientX - r.left) / r.width, 0, 1); };
  [poster, cine].forEach((h) => {
    const st = medOf(h), v = vidOf(h);
    $$('.mctl, .mfs', h).forEach((m) => m.addEventListener('click', (e) => e.stopPropagation())); // 조절 바를 누른 것이 화면 누르기(재생 · 멈춤)로 번지지 않게
    $$('.mmute', h).forEach((b) => b.addEventListener('click', () => { st.muted = !st.muted; if (!st.muted && st.vol < 0.05) st.vol = 0.6; mctlPaint(); }));
    $$('.mfull', h).forEach((b) => b.addEventListener('click', () => { fx('tap'); goFull(h); }));
    $$('.mplay', h).forEach((b) => b.addEventListener('click', () => togglePlay(h)));
    $$('.mvol', h).forEach((s) => {
      drag(s, (e) => { st.vol = ratio(s, e); st.muted = st.vol < 0.01; mctlPaint(); });
      s.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key]; if (d) { e.preventDefault(); st.vol = clamp(st.vol + d, 0, 1); st.muted = st.vol < 0.01; mctlPaint(); } });
    });
    const pg = $('.mprog', h); drag(pg, (e) => seek(h, ratio(pg, e)));
    const bar = $('.bar', h); if (bar) { drag(bar, (e) => seek(h, ratio(bar, e))); bar.addEventListener('click', (e) => e.stopPropagation()); } // (v11) 아래 가는 줄도 눌러 · 끌어 옮기기 (작은 화면에서도)
    pg.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.05, ArrowLeft: -0.05 }[e.key]; if (d) { e.preventDefault(); seek(h, clamp(+pg.getAttribute('aria-valuenow') / 100 + d, 0, 1)); } });
    if (v) ['play', 'pause', 'ended'].forEach((ev) => v.addEventListener(ev, paintPlay)), v.addEventListener('timeupdate', () => v.duration && setProg(h, v.currentTime / v.duration)); // 영상 파일이 들어오면 그 상태를 그대로 따름
  });  mctlPaint(); paintPlay();
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { if (!fsHost() && (innerWidth !== VW || innerHeight !== VH)) { clearTimeout(sizes.t); sizes(); } mctlPaint(); onScroll(); }));

  /* ---------- 직조물 라이브러리: 접힌 바 ↔ 가로 전시실 ---------- */
  const btns = $('.lbtns', lib), slotFold = $('.slot-fold', lib), slotBar = $('.slot-bar', lib);
  function moveBtns(to) { // 두 버튼이 제목 줄 끝 ↔ 위쪽 바 끝으로 미끄러져 옮겨 감
    const a = btns.getBoundingClientRect(); to.appendChild(btns); const b = btns.getBoundingClientRect();
    btns.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: RM ? 1 : 900, easing: 'cubic-bezier(.65,0,.35,1)' });
  }
  function unfoldLib(room) {
    if (lib.classList.contains('open')) return jumpRoom(room);
    fx('tap'); sizes(); lib.classList.add('open'); lib.style.height = VH + DIST + 'px'; onScroll(); // 이미 그 자리에 와 있으면 스크롤이 없으니 머리 막대 자리를 바로 다시 정함
    $('.lgo', btns).textContent = '라이브러리 나가기';
    moveBtns(slotBar);
    glide(lib.offsetTop);
    const vx = (VW / S) + 200; // 화면에 보이는 천만 차례로 떠오르고, 나머지는 조용히 자리만 잡음 (한꺼번에 수십 개가 움직이며 버벅이지 않게)
    $$('figure', track).filter((f) => parseFloat(f.style.left) < vx).forEach((f, i) => { f.style.opacity = 0; f.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 300 + Math.min(i, 14) * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).onfinish = () => { f.style.opacity = ''; }; });
    lazyFigs(true); if (room != null) setTimeout(() => jumpRoom(room), RM ? 0 : 900);
  }
  function foldLib(quiet) {
    if (!lib.classList.contains('open')) return;
    if (!quiet) fx('tap');
    const inside = root.scrollTop > lib.offsetTop; if (inside && !quiet) root.scrollTop = lib.offsetTop;
    lib.classList.remove('open'); lib.style.height = ''; libX = 0; track.style.transform = `translate3d(0,0,0) scale(${S})`;
    $('.lgo', btns).textContent = '라이브러리 펼치기';
    moveBtns(slotFold); $$('.lbar nav button', lib).forEach((b) => b.classList.remove('on')); onScroll();
  }
  function jumpRoom(i) { if (i == null) return; const r = LIB.rooms[i]; if (!r) return; root.scrollTo({ top: lib.offsetTop + clamp(r[0] * S - 80 * S, 0, DIST), behavior: RM ? 'auto' : 'smooth' }); }
  btns.addEventListener('click', () => { if (lib.classList.contains('open')) foldLib(); else unfoldLib(); });
  $('.lbar nav', lib).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; fx('tap'); const i = +b.dataset.room; if (lib.classList.contains('open')) jumpRoom(i); else unfoldLib(i); });
  root.addEventListener('wheel', (e) => { // 전시실 안에서 옆으로 미는 트랙패드도 같은 방향으로
    if (!lib.classList.contains('open') || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; const t = root.scrollTop;
    if (t >= lib.offsetTop - 2 && t <= lib.offsetTop + DIST + 2) { root.scrollTop += e.deltaX; e.preventDefault(); }
  }, { passive: false });
  function lazyFigs(ahead) { // 화면 가까이 온 천부터 그림을 불러옴 (펼치기 전에는 첫 화면 몫을 미리)
    const x0 = libX / S - 400, x1 = (libX + VW) / S + (ahead ? 2400 : 1400);
    $$('figure', track).forEach((f) => { const im = $('img', f); if (im.src || !im.dataset.src) return; const x = parseFloat(f.style.left); if (x > x0 && x < x1) { im.onload = () => im.classList.add('ld'); im.src = im.dataset.src; } });
  }
  track.addEventListener('click', (e) => {
    const f = e.target.closest('figure'); if (!f) return; const d = LIB.figs[+f.dataset.i], w = d[4] && I.weaveOf ? I.weaveOf(d[4]) : null; fx('open');
    view.innerHTML = `<div class="bv"><button class="x" aria-label="닫기">${XICON}</button><img src="${imgOf(d)}" alt="${esc(d[3] + ' ' + d[5])}"><div><p class="k">${esc(d[3])}${w && w.region ? ' · ' + esc(w.region) : ''}</p><h4>${esc(w ? w.name : d[5])}</h4>${w && w.sub ? `<p class="sb">${esc(w.sub)}</p>` : d[5] && w ? '' : ''}${w && w.from ? `<p class="fr">${esc(w.from)}</p>` : ''}${w && w.desc ? `<p class="ds">${esc(w.desc)}</p>` : ''}</div></div>`;
    view.setAttribute('aria-label', d[3] + ' 크게 보기'); view.hidden = false; requestAnimationFrame(() => view.classList.add('on')); setTimeout(() => $('.x', view).focus({ preventScroll: true }), 50);
  });

  /* ---------- 들어오는 길 ---------- */
  I.onHome = () => open('home'); // ① 홈 버튼: 곧장, 천천히 브랜드 첫 화면으로
  I.onBrand = () => peek('result'); // ② 첫 결과 화면 '브랜드 살펴보기': 스크롤이 풀리며 살짝 내려감 → 이어서 내리면 브랜드 화면
  I.brand = { open, peek, close, get mode() { return B.mode; }, get p() { return B.p; }, openArchive, save }; // ③ 구경하기의 아래 화살표 · 아래로 내리기는 위 wheel · touch · click에서

  sizes(); count(); pickPlan(1); if (document.fonts) document.fonts.ready.then(knobFit);
})();
