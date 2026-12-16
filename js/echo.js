/* IEUM 이음 — 되짚는 말 (와이어프레임 04 ③)
   '늘 웃어 주는 사람, 햇살 같은 노란빛' → '지수는 늘 웃어 주는, 햇살 같은 사람이군요.'
   들려준 모습은 그대로 살리고, 색은 이름 대신 그 색이 품은 이미지로 녹임.
   문장을 자연스럽게 옮길 자신이 없으면 억지로 만들지 않고 null을 돌려줌 (→ '마음에 오래 머문 사람'). 색 사전은 colors.js */
(function () {
  const I = window.IEUM;

  /* ---------- 한글 받침 ---------- */
  const code = (s) => s.charCodeAt(s.length - 1) - 0xac00;
  const jong = (s) => { const c = code(s); return c >= 0 && c < 11172 ? c % 28 : -1; };
  const setJong = (s, j) => { const c = code(s); return s.slice(0, -1) + String.fromCharCode(0xac00 + c - (c % 28) + j); };
  const N = 4, L = 8, M = 16, B = 17;

  /* ---------- 꾸미는 꼴로 바꾸기: '늘 웃어 줘요' → '늘 웃어 주는' ---------- */
  const VERB_HA = /(^|\s)(하|.*(좋아|싫어|사랑|말|일|생각|응원|위로|공감|노력|걱정|이해|존중|존경|배려|운동|공부|요리|노래|이야기|얘기|전화|연락|함께|같이|잘|못|칭찬|격려|의지|표현|행동|고민|장난|농담|자랑|기억|양보|희생|봉사|여행|축하|인사|대화|도전|열심히|먼저|소중히|귀하게)하)$/;
  const ROOT_HA = /(다정|따뜻|따듯|포근|온화|차분|조용|성실|착|친절|유쾌|명랑|활발|순수|순|섬세|신중|진지|듬직|우직|솔직|당당|든든|편안|편|상냥|엉뚱|독특|특별|소중|똑똑|꼼꼼|느긋|단단|강|선|쾌활|씩씩|담담|잔잔|고요|과묵|묵묵|무뚝뚝|털털|시크|산뜻|푸근|꾸준|한결같)$/;
  const VERB_V = /(주|보|가|오|챙기|즐기|다니|빛나|지키|웃기|가르치|지내|기다리|건네|보내|나누|아끼|키우|배우|채우|싸우|추|꾸|견디|버티|느끼|이기|살피|해내)$/;
  const ADJ_V = /(크|쁘|프|느리|여리|어리|세|비싸|멋지|값지|시|다르|빠르)$/;
  function adnominal(stem) {
    if (!stem) return null; const j = jong(stem);
    if (/(있|없|재밌)$/.test(stem)) return stem + '는';
    if (/하$/.test(stem)) return VERB_HA.test(stem) ? stem + '는' : setJong(stem, N);
    if (j === 0) return ADJ_V.test(stem) ? setJong(stem, N) : VERB_V.test(stem) ? stem + '는' : null;
    if (j === B) return /(입|잡|뽑|돕|굽|줍)$/.test(stem) ? stem + '는' : /좁$/.test(stem) ? stem + '은' : setJong(stem, 0) + '운';
    if (j === L) return /(힘들|길|멀|둥글|거칠|서툴)$/.test(stem) ? setJong(stem, N) : /(놀|알|살|만들|이끌|울|떠들)$/.test(stem) ? setJong(stem, 0) + '는' : null;
    if (/(많|같|좋|밝|깊|넓|작|높|맑|짧|젊|굳|얇|곧|낮|괜찮|닮|싶)$/.test(stem)) return stem + '은';
    if (/(웃|믿|듣|먹|읽|받|찾|걷|묻|참|품)$/.test(stem)) return stem + '는';
    return null;
  }
  const VOWEL = { 줘: '주', 해: '하', 뻐: '쁘', 빠: '쁘', 퍼: '프', 파: '프', 커: '크', 겨: '기', 려: '리', 켜: '키', 녀: '니', 쳐: '치', 져: '지', 셔: '시', 춰: '추', 눠: '누', 껴: '끼', 펴: '피', 텨: '티', 뎌: '디', 와: '오', 봐: '보', 가: '가', 나: '나', 내: '내', 네: '네', 세: '세' };
  function fromVowel(w) { // '웃어', '귀여워', '챙겨' → 어간
    if (/(잘|이야기를|얘기를|말을|귀)\s*들어$/.test(w)) return w.slice(0, -2) + '듣';
    if (/빨라$/.test(w)) return w.slice(0, -2) + '빠르'; if (/달라$/.test(w)) return w.slice(0, -2) + '다르'; if (/도와$/.test(w)) return w.slice(0, -2) + '돕';
    if (/(배워|싸워|키워|채워)$/.test(w)) return w.slice(0, -1) + '우';
    if (/워$/.test(w)) { const p = w.slice(0, -1); return p && jong(p) === 0 ? setJong(p, B) : null; }
    const v = VOWEL[w.slice(-1)]; if (v) return w.slice(0, -1) + v;
    if (/[어아]$/.test(w) && jong(w.slice(0, -1)) > 0) return w.slice(0, -1);
    return null;
  }
  function predicate(w) {
    let m;
    if ((m = w.match(/^(.*)(했|줬|주었)(어요?|습니다|다|고|지만|거든요?|죠)?$/))) return m[1] + (m[2] === '했' ? '한' : '준');
    if ((m = w.match(/^(.+?)(거든요?|네요|잖아요?|더라고요?|더라구요?|지요|죠|고요?|구요?|지만요?|면서요?|며)$/))) return adnominal(m[1]);
    if ((m = w.match(/^(.+)[은는]데요?$/))) return adnominal(m[1]);
    if (/데요?$/.test(w)) { const p = w.replace(/데요?$/, ''); return jong(p) === N ? adnominal(setJong(p, 0)) : null; }
    if ((m = w.match(/^(.*[가-힣]적)(이에요|예요|입니다|이야|이다|임)$/))) return m[1] + '인';
    if (/입니다$|이에요$|예요$|이다$|이야$/.test(w)) return null;
    if ((m = w.match(/^(.+)습니다$/))) return adnominal(m[1]);
    if ((m = w.match(/^(.+)니다$/))) return jong(m[1]) === B ? adnominal(setJong(m[1], 0)) : null;
    if ((m = w.match(/^(.+)는다$/))) return adnominal(m[1]);
    if ((m = w.match(/^(.+)다$/))) return adnominal(jong(m[1]) === N ? setJong(m[1], 0) : m[1]);
    if ((m = w.match(/^(.+[있없많좋밝깊])음$/))) return adnominal(m[1]);
    if (/[함줌]$/.test(w)) return adnominal(setJong(w, 0));
    if (ROOT_HA.test(w)) return /같$/.test(w) ? w + '은' : w + '한';
    const v = fromVowel(w.replace(/(서|요)$/, '')); return v && adnominal(v);
  }

  /* ---------- 들려준 모습 ---------- */
  const WHO = /^(.*\S)\s+(?:사람|친구|분|아이|애|녀석|존재|타입|스타일|성격|편)(?=\s*$|이에|이야|이고|이다|이며|이라|이지|이었|이죠|이네|이거|이면|이요|예요|에요|야|요|고|라서|입니|인데|인 |임|같아|같습)/;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function tidy(s, name) {
    s = s.trim().replace(/^(음+|그냥|아마도?|약간|좀|그리고|그래도|일단|뭐랄까|정말로)\s+/, '');
    if (name) s = s.replace(new RegExp(`^${esc(name)}(이?[은는가]|이)?\\s+`), '');
    s = s.replace(/^(그\s?사람|그\s?친구|그\s?분|그녀|그|걔|얘|쟤)[은는이가]\s+/, '').replace(/^(나|저|제|내)(한테|에게)[는]?\s+(?=가장|제일)/, '당신에게 ');
    // 말하는 이를 '당신'으로
    const me = [['제가|내가|저는|나는|난|전', '당신이'], ['저를|나를|절|날', '당신을'], ['저에게|나에게|제게|내게|저한테|나한테', '당신에게'], ['저와|나와|저랑|나랑|저하고|나하고', '당신과'], ['저보다|나보다', '당신보다'], ['제|내|저의|나의', '당신의']];
    for (const [a, b] of me) s = s.replace(new RegExp(`(^|\\s)(${a})(?=\\s)`, 'g'), `$1${b}`);
    s = s.replace(/말보다 글이 (더 )?(편한|편하고 좋은)/, '말보다 글로 마음을 건네는').replace(/당신의 일처럼/g, '자기 일처럼').replace(/\s+(한|그런)$/, '').replace(/\s+/g, ' ').trim();
    if (s.length > 40) { const m = s.match(/^.*(?:고|지만|면서|는데)\s(.+)$/); s = m ? m[1] : ''; }
    if (s.length < 2 || s.length > 40 || /^(그런|이런|저런|어떤|모르는|아는|잘 모르는|오래된|오랜|같은|것 같은|색|싶은)$/.test(s)) return null;
    return s;
  }
  function look(part, name) {
    let s = part.trim().replace(/^[\s"'“”‘’]+|[\s"'“”‘’~ㅎㅋㅠㅜ^;]+$/g, ''); if (!s) return null;
    const who = s.match(WHO);
    if (who) {
      let x = who[1], m = I.color.span(x);
      if (m) x = (x.slice(0, m.start) + ' ' + x.slice(m.end).replace(/^\s*(잘\s*)?(어울리는|어울릴|떠오르는|닮은|같은|느낌의)?/, '')).trim(); // 색 이름은 덜어 냄
      x = x.replace(/^.*(색|빛깔)[은는]\s+/, '').replace(/(^|\s)\S*색[이가]?\s+(잘\s+)?(어울리는|떠오르는)\s+/g, ' ').trim();
      if (!x || ![N, L].includes(jong(x))) return null;
      return tidy(x, name);
    }
    if (/사람|아니|모르|[?]/.test(s) && !/사람(들|을|에게|한테|마다)/.test(s)) return null;
    const m = I.color.span(s); if (m) s = s.slice(0, m.start).trim(); // 색을 말하기 전까지만
    if (!s || /(색|빛깔|느낌|이미지)[은는이가]?$/.test(s)) return null;
    const a = predicate(s); return a && tidy(a, name);
  }
  const LINK = /(고|지만|면서|는데|은데|한데|며)$/;
  function looks(text, name) {
    const out = [];
    for (const sent of text.split(/[.!?…。\n;]+/)) {
      const parts = sent.split(/[,，、]/).map((x) => x.trim()).filter(Boolean); let carry = '';
      parts.forEach((p, i) => {
        if (LINK.test(p) && i < parts.length - 1) { carry = (carry + ' ' + p).trim(); return; }
        let d = look(carry ? carry + ' ' + p : p, name); if (!d && carry) d = look(carry, name) || look(p, name);
        carry = ''; if (d && !out.includes(d)) out.push(d);
      });
    }
    return out;
  }
  // '늘 웃어 주는, 햇살 같은' — 사람 앞에 올 말. 옮길 수 없으면 null
  function portrait(text, name, col) {
    const own = text.match(/(?:^|[,.])\s*([가-힣]{1,6}(?: [가-힣]{1,6})? 같은)\s+[가-힣]*(?:빛|색)/), ds = looks(text, name), img = own ? own[1] : col && col.image; // 색을 직접 비유했으면 그 말 그대로
    if (!ds.length) return img || null;
    const d = ds[0];
    if (img && !/(같은|처럼|닮은)/.test(d) && !(col.word && d.includes(col.word))) return `${d}, ${img}`;
    if (ds[1] && d.length + ds[1].length <= 24) return `${d}, ${ds[1]}`;
    return d;
  }

  // 나에 대한 한마디 (03 ③): '저는 조용한 사람이에요' → '조용한'
  const self = (text, name) => portrait(text.replace(/(^|[.!?,\n]\s*)(저는|나는|전|난|제가|내가|저|나)\s+/g, '$1'), name, null);

  I.echo = { portrait, self };
})();
