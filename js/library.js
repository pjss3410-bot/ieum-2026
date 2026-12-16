/* IEUM 이음 — 11 무늬 라이브러리
   실뭉치 › 무늬: 작은 창(s) → 더 보기(m) → 크게 보기(l). 휴대폰에서는 아래에서 올라오는 시트(m)로 바로 열림.
   이야기를 짜는 동안에는 고른 무늬로 이어서 짜고, 마주하기에서는 완성된 천을 다른 무늬로 미리 보기만 함 */
(function () {
  const I = window.IEUM, W = I.WEAVES, byId = new Map(W.map((w) => [w.id, w]));
  I.weaveOf = (id) => byId.get(id);
  const CATS = [['tree', '나무와 넝쿨'], ['pair', '엮인 두 줄기'], ['circle', '원과 고리'], ['spiral', '나선과 소용돌이'], ['diamond', '마름모와 꼭짓점'], ['block', '결과 블록']];
  const catName = Object.fromEntries(CATS);
  const FIRST = ['new_p05', 'new_c54', 'new_sp01', 'new_f56', 'world_kasuri', 'new_sp31', 'ref_couple_tang']; // 작은 창에 먼저 보이는 무늬
  const REGIONS = ['동아시아', '서아시아', '유럽', '아프리카', '아메리카', '오세아니아'];
  // '새'처럼 짧은 말은 다른 낱말 속에서도 걸리므로, 자주 찾는 것은 무엇이 든 무늬인지로 읽음
  const HAS = {
    나무: /나무(?!와 넝쿨)|세계수|가지가|측백/, 꽃: /꽃|모란|팔메트|카네이션/, 새: /새가|새 한|새를|짝 새|짝지은 새|마주한 새|새나|와 새/, 잎: /잎|새순|고사리|넝쿨/, 물결: /물결|구름|강에/, 원: /원문|원을|원이|원 |세 원|고리|메달리온|문장|구슬|동심원|버블|원$/, 소용돌이: /소용돌이|나선|도모에|코루/, 마름모: /마름모/, 지그재그: /지그재그|헤링본|셰브론|톱니|꺾이/, 줄: /줄무늬|띠|체크/,
  };
  const SHAPES = ['나무', '꽃', '잎', '새', '물결', '원', '소용돌이', '마름모', '지그재그', '줄'];
  const textOf = (w) => `${w.name} ${w.sub} ${w.from} ${w.desc}`;
  const has = (w, q) => { q = q.trim(); if (!q) return true; return q.split(/[\s,]+/).every((k) => (HAS[k] ? HAS[k].test(`${w.name} ${w.sub} ${w.desc}`) : (textOf(w) + ' ' + w.num + ' ' + w.region).toLowerCase().includes(k.toLowerCase()))); };

  // 관계로 첫 무늬의 묶음을 정함 (사용자에게는 알리지 않음). 여섯 관계가 아니면 빈 값 → 전체에서 뽑음
  const REL = [
    ['spouse', /남편|아내|부부|배우자|와이프|신랑|신부|집사람/], ['couple', /연인|애인|커플|(남자|여자)\s*친구|남친|여친|사귀/],
    ['sibling', /형제|자매|남매|언니|오빠|누나|동생|쌍둥이|(^|\s|우리|친)형(\s|$|이|님)/], ['parent', /엄마|아빠|어머니|아버지|부모|자녀|자식|딸|아들|모녀|모자|부녀|부자/],
    ['colleague', /동료|회사|직장|상사|팀장|사수|부장|과장|대리|입사/], ['friend', /친구|절친|베프|단짝|짝꿍/],
  ];
  I.bundleOf = (t) => { for (const [k, re] of REL) if (re.test(t)) return k; return ''; };
  I.firstWeave = (bundle) => { // 같은 관계로 다시 오면 지난번 무늬는 피함
    const key = 'ieum.weave.' + (bundle || 'any'); let last = ''; try { last = localStorage.getItem(key) || ''; } catch (e) {}
    const pool = W.filter((w) => (!bundle || w.rel === bundle) && w.id !== last), w = pool[Math.floor(Math.random() * pool.length)]; try { localStorage.setItem(key, w.id); } catch (e) {} return w.id;
  };

  I.library = (A) => {
    const el = document.getElementById('lib'), esc = A.esc, S = I.scene; let size = '', mode = 'loom', cat = 'tree', sel = '', ours = false, at = 0, q = '', shape = '', ground = '', region = '';
    let favs = []; try { favs = JSON.parse(localStorage.getItem('ieum.favs') || '[]').filter((id) => byId.has(id)); } catch (e) {}
    const now = () => A.current(), img = (w, big) => `img/weaves/${big ? '' : 's/'}${w.id}.jpg`;
    const heart = (id) => `<button type="button" class="heart" data-heart="${id}" aria-pressed="${favs.includes(id)}" aria-label="마음에 두기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.500C6 15.200 4 12.300 4 9.300A4 4 0 0 1 8 5.200c1.700 0 3.100.900 4 2.400.900-1.500 2.300-2.400 4-2.400a4 4 0 0 1 4 4.100c0 3-2 5.900-8 10.200Z"/></svg></button>`;
    const dots = (w) => `<span class="dots">${w.pal.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
    const card = (w) => { const cur = now().id === w.id; return `<button type="button" class="wc${cur ? ' cur' : ''}" data-id="${w.id}" aria-pressed="${size === 's' ? cur : w.id === sel}"><span class="im"><img src="${img(w)}" alt="" loading="lazy" draggable="false">${cur ? '<em>지금 무늬</em>' : ''}</span><b>${esc(w.name)}</b></button>`; };
    const list = () => W.filter((w) => (cat === 'all' || (cat === 'fav' ? favs.includes(w.id) : w.cat === cat)) && has(w, q) && (!shape || HAS[shape].test(`${w.name} ${w.sub} ${w.desc}`)) && (!ground || w.light === +ground) && (!region || w.region === region));
    const goText = () => '이 무늬로 바꾸기';
    const useBtn = (html) => (mode === 'piece' ? '' : html); // 11: 완성된 뒤에는 무늬를 바꾸지 않으므로 바꾸기 버튼 없이 ♡만
    const x = '<button type="button" class="x" aria-label="닫기">×</button>';

    function small() {
      const c = now(), rest = FIRST.filter((id) => id !== c.id).slice(0, 5).map((id) => byId.get(id)), cw = byId.get(c.id);
      el.innerHTML = `${x}<header><h3>무늬</h3><span class="n">87가지</span></header><p class="say">예쁜 무늬가 많이 준비되어 있어요. ${mode === 'piece' ? '완성된 천의 무늬는 그대로 두어요. 마음에 드는 무늬는 ♡로 담아 두었다가 다음 천에서 골라 보세요.' : '마음에 드는 무늬를 고르면 그 무늬로 이어서 짜 드려요.'}</p>
        <div class="few">${(cw ? [cw] : []).concat(rest).map(card).join('')}</div><footer>${back()}<button type="button" class="more">더 보기 →</button></footer>`;
    }
    const back = () => (mode === 'piece' && A.previewing() ? '<button type="button" class="orig">원래 무늬로</button>' : '');
    function opts(name, label, all, rows, v) { return `<label class="sel${v ? ' on' : ''}"><select data-f="${name}" aria-label="${label}"><option value="">${label}</option>${rows.map(([k, t]) => `<option value="${k}"${v === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`; }
    function big() {
      const n = (k) => (k === 'all' ? 87 : k === 'fav' ? favs.length : W.filter((w) => w.cat === k).length), nav = (k, t) => `<button type="button" data-cat="${k}" aria-current="${cat === k}"><span>${t}</span><i>${n(k)}</i></button>`;
      el.innerHTML = `${x}<nav><h3>${S.mobile ? '무늬 찾기' : '무늬 갈래'}</h3><div class="cats">${nav('all', '모든 무늬')}${CATS.map(([k, t]) => nav(k, t)).join('')}${nav('fav', '마음에 둔 무늬')}</div>${back()}</nav>
        <section><div class="tools"><input type="search" placeholder="무늬에 든 것을 찾아요 · 나무, 새, 원…" aria-label="무늬 찾기" value="${esc(q)}">${opts('shape', '모양', '', SHAPES.map((k) => [k, k]), shape)}${opts('ground', '바탕', '', [['1', '밝은 바탕'], ['0', '어두운 바탕']], ground)}${opts('region', '지역', '', REGIONS.map((k) => [k, k]), region)}</div><div class="grid"></div><p class="cnt"></p></section>
        <aside></aside>`;
      grid(); side();
      const g = el.querySelector('.grid'); g.addEventListener('scroll', count, { passive: true }); setTimeout(count, 750); /* 창이 다 커진 뒤 다시 셈 */
      el.querySelector('input').addEventListener('input', (e) => { q = e.target.value; grid(); });
      el.querySelectorAll('select').forEach((s) => s.addEventListener('change', () => { if (s.dataset.f === 'shape') shape = s.value; else if (s.dataset.f === 'ground') ground = s.value; else region = s.value; s.parentNode.classList.toggle('on', !!s.value); grid(); }));
      if (S.mobile) { const c = el.querySelector('[data-cat][aria-current="true"]'); if (c) c.parentNode.scrollLeft = c.offsetLeft - 20; }
    }
    function grid() {
      const g = el.querySelector('.grid'); if (!g) return; const l = list(); g.scrollTop = 0;
      g.innerHTML = l.length ? l.map(card).join('') : `<p class="none">${cat === 'fav' && !favs.length ? '♡를 누른 무늬가 여기에 모여요.' : '그런 무늬는 아직 없어요. 다른 말로 찾아보세요.'}</p>`; requestAnimationFrame(count);
    }
    function count() { // 지금 눈에 들어온 만큼
      const g = el.querySelector('.grid'), p = el.querySelector('.cnt'); if (!g || !p) return; const cs = [...g.querySelectorAll('.wc')], bottom = g.scrollTop + g.clientHeight, n = cs.filter((c) => c.offsetTop - g.offsetTop + c.offsetHeight * 0.5 < bottom).length;
      p.textContent = !cs.length ? '' : n < cs.length ? `${cs.length}가지 중 ${n}가지 · 스크롤로 더 보기` : `${cs.length}가지`;
    }
    function side() {
      const a = el.querySelector('aside'); if (!a) return; const w = byId.get(sel); if (!w) { a.innerHTML = ''; return; }
      a.innerHTML = `<button type="button" class="zoom" data-big="${w.id}" aria-label="크게 보기"><img src="${img(w)}" alt="${esc(w.name)}"></button><p class="k">${w.num} · ${catName[w.cat]}</p><h4>${esc(w.name)}${w.sub ? `<small>${esc(w.sub)}</small>` : ''}</h4>${dots(w)}<p class="d">${esc(w.desc)}${w.from ? `<br><span>${esc(w.from)}</span>` : ''}</p><div class="go">${useBtn(`<button type="button" class="pill solid" data-use="${w.id}">${goText()}</button>`)}${heart(w.id)}</div>`;
    }
    function large() {
      const w = byId.get(sel), c = now();
      el.innerHTML = `${x}<button type="button" class="prev">← 무늬 목록</button><figure><img src="${img(w, 1)}" alt="${esc(w.name)}"></figure><div class="info"><p class="k">${catName[w.cat]} · ${w.num}</p><h2>${esc(w.name)}</h2>${w.sub || w.from ? `<p class="sub">${esc([w.sub, w.from].filter(Boolean).join(' — '))}</p>` : ''}<p class="d">${esc(w.desc)}</p>${w.src.length ? `<p class="src">${w.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</p>` : ''}
        <p class="lab">실 색</p><div class="seg" role="radiogroup" aria-label="실 색"><button type="button" role="radio" data-ours="" aria-checked="${!ours}">무늬 색 그대로${dots(w)}</button><button type="button" role="radio" data-ours="1" aria-checked="${ours}">우리 실 색으로<span class="dots"><i style="background:${w.pal[0]}"></i>${A.colors().map((h) => `<i style="background:${h}"></i>`).join('')}</span></button></div>
        <div class="go">${useBtn(`<button type="button" class="pill solid" data-use="${w.id}"${c.id === w.id && c.ours === ours ? ' disabled' : ''}>${c.id === w.id && c.ours === ours ? '지금 무늬예요' : goText()}</button>`)}<button type="button" class="pill fav" data-heart="${w.id}" aria-pressed="${favs.includes(w.id)}">${favs.includes(w.id) ? '♥ 마음에 둔 무늬' : '♡ 마음에 두기'}</button></div></div>`;
    }
    function show(v) { const was = size; size = v; el.hidden = false; el.className = 'glass ' + v + (was ? ' grown' : ''); v === 's' ? small() : v === 'm' ? big() : large(); }
    function open(m = 'loom') { if (I.sound) I.sound.fx('open'); mode = m; at = performance.now(); q = shape = ground = region = ''; const c = now(), w = byId.get(c.id); ours = !!c.ours; sel = w ? w.id : 'new_p05'; cat = byId.get(sel).cat; size = ''; show(S.mobile ? 'm' : 's'); }
    function close() { if (el.hidden) return; if (I.sound) I.sound.fx('close'); el.hidden = true; el.innerHTML = ''; size = ''; }
    function use(id, o = ours) { if (now().id === id && !!now().ours === o) { close(); return; } close(); A.use({ id, ours: o }, byId.get(id), mode); }
    function like(id) { favs = favs.includes(id) ? favs.filter((v) => v !== id) : favs.concat(id); try { localStorage.setItem('ieum.favs', JSON.stringify(favs)); } catch (e) {} }

    el.addEventListener('click', (e) => {
      e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (b.classList.contains('x')) close();
      else if (b.classList.contains('more')) show('m');
      else if (b.classList.contains('prev')) show('m');
      else if (b.classList.contains('orig')) { close(); A.use(null, null, mode); }
      else if (d.cat) { cat = d.cat; el.querySelectorAll('[data-cat]').forEach((c) => c.setAttribute('aria-current', c === b)); grid(); }
      else if (d.use) use(d.use);
      else if (d.heart) { like(d.heart); if (size === 'l') large(); else { side(); const n = el.querySelector('[data-cat="fav"] i'); if (n) n.textContent = favs.length; if (cat === 'fav') grid(); } }
      else if (d.big) { sel = d.big; show('l'); }
      else if (d.ours !== undefined) { ours = !!d.ours; large(); }
      else if (d.id) {
        if (size === 's') return use(d.id, false);
        if (S.mobile || sel === d.id) { sel = d.id; return show('l'); } // 한 번 누르면 오른쪽에 뜻이, 다시 누르면 크게
        sel = d.id; el.querySelectorAll('.wc').forEach((c) => c.setAttribute('aria-pressed', c === b)); side();
      }
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); size === 'l' ? show('m') : close(); } });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) { size === 'l' ? show('m') : close(); } });
    document.addEventListener('click', (e) => { if (!el.hidden && e.timeStamp > at && !el.contains(e.target)) close(); });
    return { open, close, get on() { return !el.hidden; } };
  };
})();
