/* IEUM 이음 — 감정 반응 (와이어프레임 v.4 · 09 감정 반응 · 문맥 읽기 v3.8)
   ① 이야기에서 감정 단어를 읽고(강도 · 축소 · 뒤집기 · 따옴표) ② 긍정 5 · 부정 5 가운데 한 답에 부정 1 + 긍정 1까지 고르고
   ③ 그 답의 띠 안, 정해진 크기 안에서만 칸의 색(col)과 짜임(t)을 바꿈. 무늬 칸은 덮지 않고, 앞선 자리를 고치는 '다시 잇기'는 없음 */
(function () {
  const I = (window.IEUM = window.IEUM || {});

  /* ---------- 감정 단어 읽기 (v.2의 말 목록을 그대로 읽고, 아래 MERGE로 v.3의 10가지에 합침) ---------- */
  const pos = '#F0D08C', neg = '#A9A0CF';
  const RX = {
    P1: { name: '온기 번짐', short: '온기', sign: 1, rows: 8, feel: { near: 1, glow: 1, lift: 4 }, sub: '두 실이 서로 기울며 따뜻해짐',
      re: '따뜻|따듯|따스|따끈|포근|푸근|아늑|훈훈|뭉클|편했|편안|편해졌|편하|안심|든든|다정|안아 ?[주줬줘]|안겼|안겨|품에|손을? ?잡|토닥|쓰다듬|위로[해했받]|위로가|녹았|마음이 ?놓' },
    P2: { name: '자수 꽃', short: '웃음', sign: 1, rows: 8, feel: { hop: 14, glow: 1, lift: 10, near: 0.5 }, sub: '두 실이 들리며 밝아짐 · 간격 좁힘',
      re: '웃었|웃어|웃고|웃으|웃음|웃기|웃겨|웃긴|웃던|웃는|웃더|웃게|미소|깔깔|킥킥|빵 ?터|행복|설레|설렘|설렜|신나|신났|재밌|재미있|즐거|즐겼|들뜬|들떴|장난|농담|놀았|까르르|유쾌' },
    P3: { name: '꼬임', short: '사랑', sign: 1, rows: 8, feel: { near: 1, glow: 0.9, lift: 6, cross: 1 }, sub: '두 실의 색이 서로를 감음',
      re: '사랑|좋아해|좋아했|좋아하|아껴|아끼|아꼈|소중|애틋|애정|예뻐|예뻤|예쁘|귀여|귀엽|자랑스|대견|뽀뽀|정이 ?들|정들|마음이 ?갔|꼭 ?안' },
    P4: { name: '금사 별', short: '고마움', sign: 1, rows: 8, feel: { glow: 0.8, lift: 6, near: 0.6, sheen: 1 }, sub: '두 실 위로 금빛이 흐름',
      re: '(먹으러 ?|놀러 ?|보러 ?)?가자고 ?해 ?줘서|고마|고맙|감사|덕분|덕택|해 ?줘서|해 ?주셔서|챙겨 ?줘서|와 ?줘서|들어 ?줘서|있어 ?줘서|힘이 ?됐|힘이 ?되|버팀목|은혜|빚졌|수고했|고생했' },
    P5: { name: '나란히 · 간격 좁힘', short: '함께', sign: 1, rows: 8, feel: { near: 1, glow: 0.5, lift: 6 }, sub: '두 실의 간격이 좁아짐',
      re: '같이|함께|우리 ?둘|둘이서?|둘만|셋이서|가족끼리|(먹으러 ?|놀러 ?|보러 ?)?가자|나란히|마주 ?앉|곁에|옆에|같은 ?편|동행|산책|데이트|여행' },
    P6: { name: '고정 땀', short: '간직', sign: 1, rows: 8, feel: { glow: 0.7, hold: 1.3 }, sub: '빛이 맺혀 잠시 멈춤', spot: 'stitch',
      re: '붙여 ?[줬놓두뒀주놨]|붙였|간직|보관|소장|기억나|기억해|기억이 ?[나났있]|기억한|기억하|기억에|남아 ?있|남겨|모아 ?[두뒀]|모았|걸어 ?[두뒀]|꽂아|사진|액자|잊지 ?못|잊을 ?수 ?없|생생' },
    P7: { name: '이어질 땀 5단', short: '약속', sign: 1, rows: 5, feel: { lift: 8, glow: 0.5 }, sub: '다음 단이 금빛 점선으로 놓임', spot: 'promise',
      re: '약속|계획|기대[돼된하했]|언젠가|내년|앞으로|하자(?=[\\s.,!?”"’\']|고|$)' },
    P8: { name: '글줄 결', short: '말', sign: 1, rows: 8, feel: { lift: 14, glow: 0.7, who: 'say' }, sub: '말한 사람의 실이 앞으로 나섬',
      re: '편지|쪽지|메모|카드|엽서|문자|메시지|카톡|디엠|전화|통화|답장|일기|읽더니|읽고|읽어 ?[줬주보]|소리 ?내|목소리|대화|수다|이야기[했하를해]|얘기[했하를해]|노래' },
    P9: { name: '밝아짐', short: '좋음', sign: 1, rows: 8, feel: { glow: 1.3, lift: 8 }, sub: '두 실의 빛이 함께 밝아짐',
      re: '좋았|좋아서|좋더|좋은 ?날|좋아졌|좋아요|기뻤|기쁘|기뻐|다행|뿌듯|벅차|벅찼|감동|반가|반갑|신기|후련|개운|만족|최고|맛있' },
    P10: { name: '감쌈', short: '돌봄', sign: 1, rows: 8, feel: { lift: 16, glow: 0.8, who: 'them', near: 1 }, sub: '그 사람의 실이 다가와 감쌈',
      re: '챙겨|챙겼|넣어 ?[뒀줬놨]|밥은? ?먹었|밥 ?해 ?[주줬]|도시락|데려다|데리러|마중|걱정해 ?[줘줬주]|기다려 ?[줬주]|업어 ?[줬주]|덮어 ?[줬주]|깨워 ?[줬주]|안부|약을? ?사|간호|용돈|보살|돌봐' },
    N1: { name: '엇갈림', short: '엇갈림', sign: -1, rows: 10, feel: { wave: 15, gap: 30 }, sub: '두 실이 반대로 출렁임 · 간격 벌어짐',
      re: '서운|섭섭|엇갈|어긋|오해|다투|다퉜|다툼|싸웠|싸움|싸우|삐졌|삐쳤|토라|딴소리|동문서답|몰라줘|무시|핀잔|잔소리|혼났|혼냈|화냈|화났|화가 ?[나났]|짜증|미웠|미워' },
    N2: { name: '실 멈춤', short: '닫힘', sign: -1, rows: 10, feel: { sag: 28, dark: 1, who: 'say', hold: 4.2 }, sub: '실이 처지고 빛이 꺼짐 · 간격 벌어짐',
      re: '됐어|그만[해하]|그만(?=[\\s”"’\'.,!]|$)|싫어|싫다고|[하읽보오가묻걸][지] ?마(?=[\\s.,!?”"’\'세라요]|$)|문을? ?닫|대꾸|대답도? ?안|대답을 ?안|등을? ?돌|외면|모른 ?척|피했|숨었|차단|쾅' },
    N2H: { name: '구멍', short: '구멍', sign: -1, rows: 8, feel: { dark: 0.9, sag: 14, hold: 3.4 }, sub: '두 실이 함께 멈추고 어두워짐', spot: 'hole',
      re: '방에 ?들어갔|방으로 ?들어갔|방에 ?들어가|나가 ?버렸|집을 ?나[갔왔]|가출|며칠 ?동안 ?말|말도 ?안 ?하고|한동안 ?말|다시는|끝이었|마지막이었|절교|손절|인연을? ?끊' },
    N3: { name: '빈 땀', short: '빈 땀', sign: -1, rows: 6, feel: { dark: 0.9, sag: 10, hold: 0.9 }, sub: '실 끝의 빛이 꺼졌다 켜짐', spot: 'blank',
      re: '못 ?했|말을? ?못|못 ?꺼냈|꺼내지 ?못|하지 ?못|전하지 ?못|표현을? ?못|말[은도을]? ?안 ?했|삼켰|입을 ?다물|묻어 ?뒀|참았|속으로만|아무 ?말도|후회|아쉬|아쉽|잘할 ?걸|미안' },
    N4: { name: '되감김', short: '망설임', sign: -1, rows: 10, feel: { wave: 6, sag: 8, rewind: 1 }, sub: '북이 앞뒤로 되감김',
      re: '썼다 ?지웠다|썼다가 ?지웠|쓰고 ?지우|망설|머뭇|주저|고민|괜히|오글|쑥스|민망|부끄|어색|쭈뼛|몇 ?번이나|미루|미뤘|할까 ?말까|쓸까 ?말까|고쳐 ?[썼쓴]' },
    N5: { name: '조임', short: '긴장', sign: -1, rows: 10, feel: { near: 1, shake: 1.8 }, sub: '실이 팽팽해지며 가늘게 떨림',
      re: '걱정|긴장|떨렸|떨려|떨리|불안|무서|무섭|겁이|겁나|초조|조마조마|두근|압박|스트레스|숨 ?막|진땀' }, // 시험 · 수능 · 면접 · 발표 · 마감 · 입시 · 성적표는 일이 일어난 자리(상황)일 뿐 — 감정 단어가 아니라서 뺌(v3.8)
    N6: { name: '성김', short: '무심', sign: -1, rows: 10, feel: { sag: 24, gap: 12 }, sub: '실이 느슨하게 늘어짐',
      re: '그냥|[‘\'“"]?응[’\'”"]?만|ㅇㅇ|대충|별로(?=였|야|예|라|더|인|네|다)|관심도? ?없|시큰둥|귀찮|건성|무뚝뚝|단답|읽씹|신경 ?안|됐고|알아서 ?해' },
    N7: { name: '번짐', short: '눈물', sign: -1, rows: 12, feel: { sag: 28, dark: 0.45 }, sub: '실이 무겁게 처짐',
      re: '눈물|울었|울어|울고|울컥|울먹|엉엉|펑펑|훌쩍|글썽|슬프|슬펐|슬퍼|서러|그리워|그리웠|그립|아팠|아파|마음 ?아|먹먹|허전|쓸쓸|외로|외롭|힘들|돌아가셨|세상을 ?떠' },
    N8: { name: '벌어짐', short: '거리', sign: -1, rows: 12, feel: { gap: 46, sag: 8 }, sub: '두 실의 간격이 크게 벌어짐',
      re: '멀어|멀리|이사(?!람)|연락을? ?[끊못]|연락이 ?[끊뜸]|뜸해|뜸했|바빠|바빴|바쁘|떨어져|유학|기숙사|자취|군대|해외|서먹|소원해|헤어|못 ?본 ?지' },
    N10: { name: '엉킴', short: '엉킴', sign: -1, rows: 11, feel: { wave: 8, shake: 0.9 }, sub: '두 실이 엉키며 멈칫',
      re: '답답|복잡|헷갈|모르겠|꼬였|꼬여|엉망|엉켜|엉킨|얽혀|뒤죽박죽|막막|애매|갈팡질팡|혼란|이해가 ?안|이해를? ?못|왜 ?그랬는지|미묘' },
    R1: { name: '금빛 수선', short: '다시 잇기', sign: 1, rows: 4, feel: { glow: 1, near: 0.8, sheen: 1 }, sub: '멈췄던 실이 다시 합류함',
      re: '그날 ?밤|다음 ?날|그 ?뒤로|그 ?후로|며칠 ?[뒤후]|얼마 ?[뒤후]|다시 ?만[나났]|다시 ?이야기|다시 ?연락|나중에|사실|결국|화해|풀었|풀렸|사과[했하를]|미안하다고|손을? ?내밀|먼저 ?연락|찾아갔|다가갔|다가와' },
    R2: { name: '무늬 되돌아옴', short: '이해', sign: 1, rows: 8, feel: { glow: 0.6, near: 0.7 }, sub: '두 실이 같은 박자로 출렁임',
      re: '알았|알게 ?[됐돼]|알게 ?되었|느껴져|느꼈|느껴졌|느껴지|제대로|이해했|이해가 ?됐|이해해|깨달|그제야|이제야|받아들|그럴 ?수도|납득' },
    R3: { name: '비워 둔 땀', short: '바람', sign: 0, rows: 8, feel: { glow: 0.5, lift: 5 }, sub: '실 끝에 작은 빛이 맺혀 기다림', spot: 'wish',
      re: '해 ?주고 ?싶|[가-힣]고 ?싶|면 ?좋겠|바랐|바라요|바래요|원해|돌아간다면|할 ?수 ?있다면' },
    R4: { name: '변화', short: '변화', sign: 1, rows: 9, feel: { near: 0.9, glow: 0.4 }, sub: '느슨하던 실이 고르게 당겨짐',
      re: '어릴 ?때보다|예전보다|전보다|달라졌|바뀌었|바뀐|변했|자랐|나아졌|점점|조금씩' },
    R5: { name: '실마리', short: '실마리', sign: 0, rows: 6, feel: { glow: 1, hold: 0.6 }, sub: '되풀이되는 말이 금빛으로 이어짐', spot: 'clue', re: null },
  };
  // v.3의 대표 단어 (ieum-reactions-v3.3.json). v.2 묶음과 겹치면 이쪽이 먼저
  const V3 = { P1: '따뜻 포근 든든 편안 편해졌 다정 챙겨 돌봐 위로 안아 토닥 마음이_놓', P2: '웃음 웃었 즐거 재밌 신나 기뻐 행복 좋아 좋았 뿌듯 기억 간직 추억', P3: '사랑 소중 아껴 아끼 애틋 설레 설렘 보고_싶 예뻐 자랑스', P4: '고마 고맙 감사 덕분 해_줘서 와_줘서 챙겨_줘서 들어_줘서', P5: '함께 같이 우리 곁 둘이 이야기했 말했 약속 다음에_또', N1: '서운 외로 쓸쓸 멀어졌 뜸해 혼자 연락이_없 빈자리', N2: '다퉜 싸웠 오해 어색 답답 안_맞 각자 엇갈 서로_달라', N3: '미안 후회 못_했 안_했 깜빡 놓쳤 참았 말없이', N4: '걱정 불안 짜증 화가 복잡 긴장 초조 헷갈', N5: '상처 아팠 슬펐 울었 눈물 끊겼 잃었 무너' };
  for (const id in V3) RX['V:' + id] = { re: V3[id].split(' ').map((w) => w.replace(/_/g, ' ?')).join('|') };
  for (const id in RX) { const d = RX[id]; if (d.re) d.rx = new RegExp(d.re, 'g'); }
  // v.2 → v.3 (ieum-reactions-v3.3.json · merged_from_v2). 다시 잇기(R1~R5)는 없음
  const MERGE = { 'V:P1': 'P1', 'V:P2': 'P2', 'V:P3': 'P3', 'V:P4': 'P4', 'V:P5': 'P5', 'V:N1': 'N1', 'V:N2': 'N2', 'V:N3': 'N3', 'V:N4': 'N4', 'V:N5': 'N5', P1: 'P1', P10: 'P1', P2: 'P2', P6: 'P2', P9: 'P2', P3: 'P3', P4: 'P4', P5: 'P5', P7: 'P5', P8: 'P5', N6: 'N1', N2: 'N1', N8: 'N1', N1: 'N2', N7: 'N2', N3: 'N3', N4: 'N3', N9: 'N3', N10: 'N4', N5: 'N4', N2H: 'N5' };

  /* ---------- 반응 10가지 ----------
     feel: 단어를 다 쓰는 순간 두 실의 움직임 (lift 들림 · sag 처짐 · near 다가감 · gap 벌어짐 · glow 밝아짐 · dark 꺼짐 · hop 통통 · wave 출렁임 · shake 떨림 · hold 머무는 초) */
  const DEF = {
    P1: { name: '온기', sign: 1, sub: '두 사람의 실이 무늬를 테두리처럼 감쌈', feel: { near: 1, glow: 1, lift: 4 } },
    P2: { name: '자수 꽃', sign: 1, sub: '빈 바탕에 작은 자수 꽃', feel: { hop: 14, glow: 1, lift: 10, near: 0.5 } },
    P3: { name: '꼬임', sign: 1, sub: '두 실이 물결처럼 서로를 감음', feel: { near: 1, glow: 0.9, lift: 6, cross: 1 } },
    P4: { name: '금사 별', sign: 1, sub: '빈 바탕에 금실 팔각별', feel: { glow: 0.8, lift: 6, near: 0.6, sheen: 1 } },
    P5: { name: '나란히', sign: 1, sub: '두 실이 한 단 간격으로 나란히', feel: { near: 1, glow: 0.5, lift: 6 } },
    N1: { name: '성김', sign: -1, sub: '한 구간에서 씨실이 빠져 날실이 비침', feel: { sag: 24, gap: 12 } },
    N2: { name: '엇갈림', sign: -1, sub: '띠의 아래쪽 절반이 밀려 무늬가 어긋남', feel: { wave: 15, gap: 30 } },
    N3: { name: '빈 땀', sign: -1, sub: '한 단에 듬성듬성 땀이 빠짐', feel: { dark: 0.9, sag: 10, hold: 0.9 } },
    N4: { name: '엉킴', sign: -1, sub: '한 곳에서 두 실이 어둡게 뭉침', feel: { wave: 8, shake: 0.9 } },
    N5: { name: '구멍', sign: -1, sub: '작은 구멍 하나, 가장자리 올이 풀림', feel: { dark: 0.9, sag: 14, hold: 3.4 } },
  };
  for (const id in DEF) { const d = DEF[id]; d.id = id; d.col = d.sign < 0 ? neg : pos; }
  I.REACT = DEF;
  // 여러 단어가 걸리면 하나만: 부정은 구멍 › 엇갈림 › 엉킴 › 성김 › 빈 땀, 긍정은 금사 별 › 꼬임 › 온기 › 자수 꽃 › 나란히
  I.REACT_ORDER = { neg: ['N5', 'N2', 'N4', 'N1', 'N3'], pos: ['P4', 'P3', 'P1', 'P2', 'P5'] };

  // 'ㄹ게'(해 줄게 · 갈게 · 할께): 받침 ㄹ + 게. '길게 · 힘들게'처럼 꾸미는 말은 빼고
  const PROMISE = new RegExp(`[${Array.from({ length: 399 }, (_, i) => String.fromCharCode(0xac00 + i * 28 + 8)).join('')}][게께](?=[\\s.,!?~”"’'요]|$)`, 'g');
  const NOT_PROMISE = /[길멀들늘잘달글칠툴]$/;
  const MASK = /불편[했하한]|(새벽|바보|거짓말|감쪽|한결|꿈|하나)같이|잘못[했하]|서울고|안아프|어울[리려렸]|그냥저냥/g; // 다른 뜻으로 쓰인 말
  const BIG = /(진짜|정말|너무|가장|제일|엄청|완전|많이)\s*$/, SMALL = /(조금|살짝|좀)\s*$/;
  const FLIP = { 'V:P1': 'N6', 'V:P2': 'N6', 'V:P3': 'N8', 'V:P4': 'N3', 'V:P5': 'N8', P1: 'N6', P2: 'N6', P3: 'N8', P4: 'N3', P5: 'N8', P6: 'N6', P7: 'N2', P9: 'N1', P10: 'N6' };
  const WEAK = /^(그날|다음|그 ?[뒤후]|며칠|얼마|나중|사실|결국)/; // 고칠 자리가 있을 때만 수선으로 읽는 말
  // 되풀이되면 실마리가 되는 것들: 음식 · 사물 · 장소 · 놀이
  const CLUES = new RegExp('떡볶이|라면|김밥|치킨|피자|커피|국밥|김치찌개|된장찌개|미역국|삼겹살|짜장면|냉면|만두|붕어빵|호떡|아이스크림|케이크|과자|사탕|초콜릿|수박|딸기|반찬|냉장고|식탁|소파|자전거|우산|가방|운동화|신발|목도리|장갑|시계|반지|인형|이불|피아노|카메라|만화책|영화|놀이터|운동장|도서관|교실|기차역|정류장|버스|지하철|골목|시장|병원|공원|카페|식당|분식집|편의점|노래방|극장|집 ?앞|옥상|계단|강아지|고양이|축구|야구|농구|탁구|게임|등산|낚시', 'g');

  /* ---------- 문장 나누기: 따옴표 안의 마침표 · 물음표에서는 끊지 않음 ---------- */
  function layout(text) {
    const sents = [], quotes = []; let a = 0, open = -1, mark = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (open < 0 && (/[“‘]/.test(ch) || (/["']/.test(ch) && (!i || /[\s.,!?(]/.test(text[i - 1]))))) { open = i; mark = { '“': '”', '‘': '’' }[ch] || ch; }
      else if (open >= 0 && ch === mark) { quotes.push([open, i + 1]); open = -1; }
      else if (open < 0 && /[.!?…\n]/.test(ch)) { let e = i + 1; while (e < text.length && /[.!?…]/.test(text[e])) e++; sents.push([a, e]); a = e; i = e - 1; }
    }
    if (open >= 0) quotes.push([open, text.length]);
    if (a < text.length) sents.push([a, text.length]);
    return { sents, quotes };
  }
  const inside = (list, at) => list.find(([a, b]) => at >= a && at < b) || null;

  // 그 자리의 문장. 긴 따옴표 안이면 그 안의 한 문장만
  function said(text, s, qt, at) {
    if (qt && qt[0] <= s[0] + 1 && text.slice(qt[1], s[1]).trim().length < 4) {
      const inner = text.slice(qt[0] + 1, qt[1]).replace(/[”’"']$/, ''), rx = /[^.!?…\n]+[.!?…]*/g; let m, n = 0, hit = ''; while ((m = rx.exec(inner))) { n++; if (qt[0] + 1 + m.index <= at) hit = m[0].trim(); }
      if (n > 1 && hit) return '“' + hit + '”';
    }
    return text.slice(s[0], s[1]).trim();
  }

  /* ---------- 문맥 (v3.8) ----------
     ① 풀린 문장: 부정 단어 뒤 같은 문장 안에 '는데 · 지만 · 그런데 · 근데 · 그래도 · 덕분에 · 니까'로 돌아선 다음 마음이 좋아진 말(온기 · 웃음 · 사랑 · 고마움 · 좋음)이 오면 그 부정은 반응하지 않음
     ② 예전과 지금: '예전엔/옛날엔/그때는/전에는 … 요즘/지금은/이제는/이젠' 사이에 있는 부정은 이미 지나간 모습이라 반응하지 않음 (지금 쪽 말로 변화를 읽음)
     ③ 뒤집힌 긍정: '고맙다는 말은 안 했어요'처럼 긍정 단어가 안 · 못으로 뒤집혀 부정이 되는 것은 아쉬움 장이거나, 그 답의 흐름이 부정 쪽(뒤집히지 않은 부정 ≥ 긍정)일 때만. 나머지 장에서 답 전체가 따뜻하면 반응하지 않음 */
  const TURN = /(는데|은데|ㄴ데|지만|그런데|근데|그래도|덕분에|니까)/;
  /* ---------- 아쉬움 장의 부정 레퍼런스 (v4.0) ----------
     아쉬움 장(03)에서만 읽는 '후회하는 말'. 부정 반응 다섯 가지가 고르게 나오도록 장면별로 나눔.
     빈 땀 = 하지 못한 말 · 엇갈림 = 마음과 다르게 한 말 · 성김 = 무심했던 것 · 엉킴 = 스스로도 모르겠는 마음 · 구멍 = 대화를 끊고 닫아 버린 것 */
  const REGRET = [
    [/말해 ?보고 ?싶|말해 ?볼 ?걸|말할 ?걸|말했더라면|말했으면 ?좋았|하지 ?못한 ?말|못 ?한 ?말|못 ?했던 ?말|전하지 ?못|꺼내지 ?못|표현하지 ?못|물어보지 ?못|물어볼 ?걸|해 ?줄 ?걸|해 ?드릴 ?걸|안아 ?줄 ?걸|들어 ?줄 ?걸|(고맙|미안|사랑한)다고 ?할 ?걸|사과하지 ?못|사과를 ?못|끝내 ?못|결국 ?못|그냥 ?넘어갔|넘겨 ?버렸/g, 'V:N3'],
    [/(다고|라고|냐고)만 ?했|아닌 ?척|괜찮은 ?척|모르는 ?척|모른 ?척|척만 ?했|퉁명|툭 ?내뱉|쏘아붙|마음에도 ?없는|마음과 ?다르게|반대로 ?말|틱틱|버럭|짜증만|화만 ?냈|괜히 ?화|말을? ?돌렸|딴소리/g, 'V:N2'],
    [/무뚝뚝|시큰둥|건성으로|대충 ?대답|대답만 ?했|본체만체|못 ?본 ?척|신경을? ?못 ?썼|신경 ?안 ?썼|무심했|소홀했|쳐다보지도|눈도 ?안 ?마주/g, 'V:N1'],
    [/왜 ?그랬는지|왜 ?그랬을까|왜 ?그렇게 ?(말|굴|했)|마음이 ?복잡|뒤엉|내 ?마음도 ?모르|(오글|쑥스|민망|창피|부끄)러워서/g, 'V:N4'],
    [/문을? ?(쾅 ?)?닫|문 ?쾅|전화를 ?(먼저 ?)?끊|먼저 ?끊|자리를 ?피했|등을 ?돌렸|답장을? ?안 ?했|읽고 ?답을? ?안/g, 'V:N5'],
  ];
  /* ---------- 문맥 (v4.0) ----------
     ④ 부정을 부정한 말: '후회는 없어요 · 서운하진 않았어요 · 걱정 안 했어요 · 아쉬운 건 별로 없어요 · 안 서운했어요'처럼
        부정 단어가 같은 마디(쉼표 · 마침표 · ~는데 · ~지만 · ~니까 전까지) 안에서 없 · 않 · 아니 · 안 · ~지 마로 부정되면 반응하지 않음.
        '아무 말도 안 했어요 · 대답을 안 했어요'처럼 안 · 못이 그 말의 뜻인 것(빈 땀 · 닫힘)은 그대로
     ⑤ 긍정을 부정한 말: '안 좋았어요 · 즐거운 기억이 없어요 · 고마운 줄 몰랐어요'도 뒤집힌 긍정(③)으로 읽음 */
  const NEG_SELF = /못|안|않|없|척|마$|말도|말을|말은|대답|대꾸|입을|속으로|삼켰|참았|끊|닫|들어갔|나가/;
  const NEGATED = /(^|\s)(안|아니)(?=\s|$|[했하돼되])|않|없|아니|지 ?[마말]|전혀/, NEG_BEFORE = /(^|\s)(안|전혀 ?안|하나도 ?안|조금도 ?안|별로 ?안)\s*$/;
  const clauseWords = (after, n) => { const c = after.split(/[.!?…,“”"]/)[0], w = c.trim() ? c.trim().split(/\s+/) : []; const out = []; for (const x of w) { out.push(x); if (out.length >= n || /(는데|은데|지만|니까|어서|아서|해서|더니|요|다|죠)$/.test(x)) break; } return out.join(' '); };
  const FEEL_POS = new Set(['P1', 'P2', 'P3', 'P4', 'P9', 'P10', 'V:P1', 'V:P2', 'V:P3', 'V:P4']);
  const PAST_NOW = /(예전|옛날|그때는|전에는|어릴 ?때는)[^\n]{0,70}?(요즘|지금은|이제는|이젠)/g;

  /* ---------- 이야기 읽기 ----------
     level: 0 쓰는 중(마지막 어절은 아직 모름) · 1 잠깐 멈춤 · 2 보냄
     돌려주는 것: [{ id, at, end, word, sent, who, big, small, again, wait }] (나온 순서대로) */
  I.readStory = (text, o = {}) => {
    const level = o.level || 0, them = o.them || '', amber = !!o.amber, { sents, quotes } = layout(text), t = text.replace(MASK, (m) => '▒'.repeat(m.length)), raw = [];
    const add = (id, at, end) => { if (end > at) raw.push({ id, at, end }); };
    for (const id in RX) if (RX[id].rx) { const rx = RX[id].rx; rx.lastIndex = 0; let m; while ((m = rx.exec(t))) { add(id, m.index, m.index + m[0].length); if (!m[0].length) rx.lastIndex++; } }
    { let m; PROMISE.lastIndex = 0; while ((m = PROMISE.exec(t))) if (!NOT_PROMISE.test(m[0][0])) { let a = m.index; while (a > 0 && !/[\s“”"‘’']/.test(t[a - 1])) a--; add('P7', Math.max(a, m.index - 3), m.index + 2); } }
    if (amber) { const rx = /숙제|공부|성적/g; let m; while ((m = rx.exec(t))) if (inside(quotes, m.index)) add('N1', m.index, m.index + m[0].length); } // 아쉬움 장에서 딴 이야기로 넘어가는 말
    if (amber) for (const [rx, id] of REGRET) { rx.lastIndex = 0; let m; while ((m = rx.exec(t))) { add(id, m.index, m.index + m[0].length); raw[raw.length - 1].regret = 1; } } // (v4.0) 아쉬움 장의 후회하는 말 — 문맥 규칙 ①②⑤로 지우지 않음
    { const rx = /(예전|옛날|그때는|전에는)[^\n]{0,70}?(요즘|지금은|이제는|이젠)/g; let m; while ((m = rx.exec(t))) { const e = m.index + m[0].length; add('R4', e - m[2].length, e); raw[raw.length - 1].from = 1; } } // 예전엔 … 요즘엔
    // 긴 구절을 먼저, 겹치는 자리는 하나만
    raw.sort((a, b) => b.end - b.at - (a.end - a.at) || a.at - b.at || (b.id[0] === 'V') - (a.id[0] === 'V')); const hits = []; for (const h of raw) if (!hits.some((k) => h.at < k.end && h.end > k.at)) hits.push(h);
    hits.sort((a, b) => a.at - b.at);
    const past = []; { let m; PAST_NOW.lastIndex = 0; while ((m = PAST_NOW.exec(t))) past.push([m.index, m.index + m[0].length - m[2].length]); } // ② 예전 쪽 구간
    const out = [], eaten = [], dropped = [], drop = (h, why) => { if (h.id[0] === 'N' || h.id.startsWith('V:N')) dropped.push({ at: h.at, end: h.end, why }); }; // (v6) 문맥으로 뺀 말: 입력창에 점선 밑줄 + 한 줄 이유
    for (const h of hits) {
      const s = inside(sents, h.at) || [0, text.length], qt = inside(quotes, h.at), stop = qt ? qt[1] : s[1], after = t.slice(h.end, stop), before = t.slice(s[0], h.at);
      const tail = (after.match(/^[^\s.,!?…“”"‘’]*/) || [''])[0], done = h.end + tail.length < text.length; // 이 어절이 끝났는지
      if (!done && level < 1) continue;
      let id = h.id;
      // 겹치는 단어는 앞뒤를 보고
      if (id === 'N5' && /두근/.test(t.slice(h.at, h.end)) && !/시험|발표|면접|수능|무대/.test(t.slice(s[0], s[1]))) id = 'P2';
      if (id === 'N5' && /^(시험|수능|면접|발표)$/.test(t.slice(h.at, h.end)) && /^[이가을를]? ?(끝|잘|합격|붙)/.test(after)) { drop(h, '상황을 말한 단어라 반응하지 않았어요'); continue; }
      if (id === 'N6' && /^그냥$/.test(t.slice(h.at, h.end)) && /^\s*(좋|웃|같이|함께|고마|행복)/.test(after)) continue;
      if (id === 'R1' && WEAK.test(t.slice(h.at, h.end)) && !(o.broken && o.broken())) continue;
      if (/^(V:)?N/.test(id) && !h.regret) { // 문맥 (v3.8) · 아쉬움 장의 후회하는 말은 그대로 (v4.0)
        if (past.some(([a, b]) => h.at >= a && h.at < b)) { drop(h, '지나간 모습이라 반응하지 않았어요'); continue; } // ② 예전 모습
        const rest = t.slice(h.end, s[1]), k = rest.search(TURN);
        if (k >= 0 && hits.some((g) => FEEL_POS.has(g.id) && g.at >= h.end + k && g.at < s[1])) { drop(h, '같은 문장에서 좋게 풀린 말이라 반응하지 않았어요'); continue; } // ① 같은 문장에서 좋게 풀림
      }
      if (/^(V:)?N/.test(id) && !h.regret && !NEG_SELF.test(t.slice(h.at, h.end) + tail.slice(0, 2))) { // ④ 부정을 부정한 말 (v4.0)
        const cw = clauseWords(after, 4), nm = cw.match(NEGATED);
        if (nm) { const p = h.end + Math.max(0, after.indexOf(nm[0])); eaten.push([p - 1, p + nm[0].length + 3]); drop(h, '부정을 부정한 말이라 반응하지 않았어요'); continue; } // 그 부정의 '안 했'은 빈 땀으로도 읽지 않음
        if (NEG_BEFORE.test(before)) { drop(h, '부정을 부정한 말이라 반응하지 않았어요'); continue; }
      }
      if (/^[하읽보오가묻걸]지 ?마/.test(t.slice(h.at, h.end)) && /(걱정|울|미안해|신경 ?쓰|아파|무리)$/.test(t.slice(Math.max(s[0], h.at - 4), h.at))) { drop(h, '다독이는 말이라 반응하지 않았어요'); continue; } // '걱정하지 마 · 울지 마'는 다독이는 말 (v4.0)
      // 부정 뒤집기: 뒤따르는 세 어절 안의 안 · 않 · 못 · ~지 마. 부탁으로 묻는 말과 '잊지 못'은 그대로
      let wait = false;
      if (FLIP[id] && !/잊/.test(t.slice(h.at, h.end))) {
        const clause = after.split(/[.!?…,“”"]/)[0], words = clause.trim() ? clause.split(/\s+/) : [''], near = words.slice(0, 4).join(' '), m = near.match(/(^|\s)(안|못)(?=\s|$|[했하돼되가와왔봤])|않|지 ?못|지 ?[마말]/), ask = /\?/.test(after.slice(0, after.search(/[.!…]/) < 0 ? undefined : after.search(/[.!…]/) + 1)) && !!qt;
        const pre = !m && before.match(/(^|\s)(안|못)\s*$/), m2 = !m && !pre && clauseWords(after, 3).match(/없|몰랐|몰라|모르고/); // ⑤ (v4.0) '안 좋았어요' · '즐거운 기억이 없어요'
        if ((pre || m2) && !ask) { id = FLIP[id]; h.flip = true; }
        else if (m && !ask) { id = FLIP[id]; const p = h.end + (after.indexOf(m[0]) < 0 ? 0 : after.indexOf(m[0])); eaten.push([p - 1, p + m[0].length + 3]); h.flip = true; }
        else if (/^(다는|다고|단|하다는|하다고|한다는|는 말|ㅂ다는)/.test(after) && words.length < 4 && clause.length === after.length && level < 2) wait = true; // '고맙다는 말은…' 뒤를 더 들어 봄
      }
      if (wait) continue;
      // 누구의 말 · 누구의 일: 따옴표 속 말은 말한 사람, 아니면 가장 가까운 주어
      const span = (qt ? t.slice(s[0], qt[0]) : before) , me = Math.max(span.lastIndexOf('저는'), span.lastIndexOf('제가'), span.lastIndexOf('나는'), span.lastIndexOf('내가'), span.lastIndexOf('전 '), span.lastIndexOf('난 '));
      const subj = (str) => them ? Math.max(...['이', '가', '은', '는', '께서', '이가', '이는', '도'].map((j) => str.lastIndexOf(them + j))) : -1;
      let w = subj(span), who = w > me ? 'them' : 'me'; if (w < 0 && me < 0 && qt && s[0] > 0) { const p = t.slice(0, s[0]), pm = Math.max(p.lastIndexOf('저는'), p.lastIndexOf('제가'), p.lastIndexOf('내가')); if (subj(p) > pm && !/[“‘]/.test(p.slice(subj(p)))) who = 'them'; }
      if (w < 0 && me < 0 && !qt && /더니|더라|셨|시더/.test(t.slice(h.at, h.end) + tail)) who = 'them'; // 본 것을 전하는 말은 그 사람의 일
      if (id === 'P10' && !h.flip) who = me > w ? 'me' : 'them';
      const ws = (() => { let a = h.at; while (a > s[0] && !/[\s“”"‘’'.,]/.test(text[a - 1])) a--; return a; })(), we = h.end + tail.length;
      let word = text.slice(ws, we).trim(); if (h.flip) word = text.slice(ws, Math.min(stop, h.end + after.search(/[.!?…,“”"]|$/))).trim(); if (qt && h.id[0] === 'N' && qt[1] - qt[0] <= 16) word = text.slice(qt[0] + 1, qt[1]).replace(/[”’"']$/, ''); if (word.length > 14) word = word.slice(0, 13) + '…';
      if (id === 'P7' && h.id === 'P7') { const p = text.slice(s[0], ws).match(/(^|\s)([가-힣]{1,2}) $/); if (p) word = p[2] + ' ' + word; } // '써 줄게'
      out.push({ id, at: h.at, end: we, word, sent: said(text, s, qt, h.at), who, quote: !!qt, big: BIG.test(before), small: /^[가-힣]{0,5}만(?![가-힣])/.test(after) || SMALL.test(before), again: /자주|매일|맨날|항상/.test(t.slice(s[0], s[1])) && id[0] !== 'R', flip: !!h.flip, from: h.from });
    }
    const res = out.filter((h) => !((h.id === 'N3' || h.id === 'V:N3') && !h.flip && eaten.some(([a, b]) => h.at < b && h.end > a))).map((h) => Object.assign(h, { from2: h.id, id: MERGE[h.id] })).filter((h) => h.id);
    // ③ 뒤집힌 긍정은 아쉬움 장이거나 답의 흐름이 부정 쪽일 때만 (v3.8)
    const posN = res.filter((h) => !h.flip && h.id[0] === 'P').length, negN = res.filter((h) => !h.flip && h.id[0] === 'N').length;
    const fin = amber || negN >= posN ? res : res.filter((h) => !h.flip); fin.dropped = dropped; return fin;
  };

  /* ---------- 칸이 바뀌는 방식 (reaction-cells-v3.3 → ieum-reactions-v3.7) ----------
     B: 한 반응 구간 { rows: [{ cells }], nW, cols: { me, them }, g: 바탕색, rand, shifted(y, x, off): 옆으로 밀린 자리의 칸, ctx: 천 하나에 한 번인 것 }
     칸: { t: 1 씨실 위 · 0 날실 위 · 2 빈칸 · 3 굵은 실, col, pat: 무늬 칸, edge: 가장자리(두 사람의 실), emb: 자수 } */
  const hx = (h) => I.util.hexToRgb(h);
  const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shade = (h, k) => { const [r, g, b] = hx(h); return k >= 0 ? toHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) : toHex(r * (1 + k), g * (1 + k), b * (1 + k)); };
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const lum = (h) => { const [r, g, b] = hx(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
  // 두 사람의 실이 이 무늬의 바탕 위에서 읽히도록: 어두운 바탕에선 밝게, 밝은 바탕에선 짙게 (밝기 대비 20% 이상)
  // (v5.2) 실 색을 바탕과 밝기 차 need만큼만 벌림. 이미 바탕보다 짙은(밝은) 실은 같은 쪽으로 모자란 만큼만 — 예전 식은 짙은 실을 한 번 더 짙게 해 검은 덩어리가 됐음. 최대 50%까지만 짙게/밝게(실의 빛깔이 남게)
  const fit = (col, ground, need = 0.2) => { const lc = lum(col), lg = lum(ground), d = lc - lg; if (Math.abs(d) >= need) return col; const up = d >= 0 ? lg + need <= 0.95 : lg - need < 0.05; if (up) return shade(col, Math.min(0.5, Math.max(0, (lg + need - lc) / Math.max(0.01, 1 - lc)))); return shade(col, -Math.min(0.5, Math.max(0, 1 - (lg - need) / Math.max(0.01, lc)))); };
  const GOLD = '#E9C77B', GOLD_HI = '#F3D892', CREAM = '#FBEFD0', WARM = '#E3995C';

  /* 작은 자수 문양: 정사각 땀으로 그리고 7 × 4.5 칸에 맞춰 세로 1.5배. a/b/c/d = 색 자리
     십자 꽃 · 씨앗(팔레스타인 타트리즈), 매화(조선 버선본집 자수), 팔각별(노르웨이 셀부 장미 · 발칸 자수) */
  const MOTIF = {
    cross: ['..b..', '.aba.', 'bacab', '.aba.', '..b..'],
    plum: ['.a.a.', 'aabaa', '.bcb.', 'aabaa', '.a.a.'],
    seed: ['..a..', '.aba.', 'abcba', '.aba.', '..a..'],
    tiny: ['.a.', 'aca', '.a.'],
    tiny2: ['.aa.', 'acca', '.aa.'], // v3.7: 가운데 축에 정확히 놓이는 짝수 폭 매듭
    pair: ['..a....b..', '.aaa..bbb.', 'aaaaabbbbb', '.aaa..bbb.', '..a....b..'], // 나란히: 맞닿은 두 마름모
    pairS: ['.a..b.', 'aaabbb', '.a..b.'],
    twist: ['a...b', '.a.b.', '..c..', '.b.a.', 'b...a'], // 꼬임 자리가 없을 때: 작은 X자 땀
    ember: ['..ab..', '.aabb.', 'aaccbb', '.aabb.', '..ab..'], // 온기 불씨(v3.7): 한 마름모의 왼쪽 반은 나, 오른쪽 반은 그 사람, 가운데 크림
    star: ['..a.a..', '..aba..', 'aa.b.aa', '.bbcbb.', 'aa.b.aa', '..aba..', '..a.a..'],
  };
  const cellsOf = (m) => { const out = []; const H = Math.round(m.length * 1.5); for (let y = 0; y < H; y++) { const r = m[Math.min(m.length - 1, Math.floor(y / 1.5))]; for (let x = 0; x < r.length; x++) if (r[x] !== '.') out.push([x, y, r[x]]); } return { w: m[0].length, h: H, cells: out }; };
  const free = (c) => c && !c.pat && !c.edge && !c.emb && !c.rsv && !c.neg && !c.nstar; // nstar: 이름 별 칸도 긍정 반응이 덮지 않음 // 긍정 반응이 놓일 수 있는 칸 (v3.6)
  /* ---- 이하 ieum-reactions-v3.7.js (긍정 반응 좌우 대칭 · 온기 활) 그대로. 홈페이지에 맞춘 곳: N3 · N5의 B.info, 구멍은 구간 id로, 금실 테두리 칸은 자수 칸(emb) ---- */
  /**
   * 문양을 띠 안 빈자리에 n개까지 수놓음. 띠 가운데 높이를 먼저, 서로 gap칸 이상 떨어뜨림.
   * mode: 'ground'(기본: 문양+margin칸이 모두 빈 바탕) | 'flat'(한 가지 색 무늬 면 위) | 'any'(잔무늬 위)
   * 한 띠 안에서 여러 번 부르면 앞에서 놓은 자리를 이어서 피함(B._placed). 이번에 놓은 개수가 아니라 누적 개수를 돌려줌.
   */
  function stitch(B, lib, pal, n, gap, margin = 1, mode = 'ground') {
    const { rows, nW } = B, H = rows.length, shapes = lib.map(cellsOf), placed = B._placed || (B._placed = []), start = placed.length;
    const fits = (sh, x0, y0) => {
      let base = null;
      for (let y = y0 - margin; y < y0 + sh.h + margin; y++) for (let x = x0 - margin; x < x0 + sh.w + margin; x++) {
        const r = rows[y], c = r && r.cells[x];
        if (!r || !c || c.edge || c.emb || c.rsv || c.neg || c.nstar) return false;
        if (mode === 'any') continue;
        if (mode === 'flat') { if (!c.pat) return false; if (base === null) base = c.pat; else if (c.pat !== base) return false; } else if (c.pat) return false;
      }
      return true;
    };
    const cand = [];
    for (const [k, sh] of shapes.entries()) for (let y = 1; y + sh.h < H; y++) for (let x = 3; x + sh.w < nW - 3; x++) cand.push([k, x, y, Math.abs(y + sh.h / 2 - H / 2) + ((x * 13 + y * 7 + k * 5) % 9) * 0.15]);
    cand.sort((p, q) => p[3] - q[3]);
    for (const [k, x, y] of cand) {
      if (placed.length >= n) break;
      const sh = shapes[(k + placed.length - start) % shapes.length];
      if (!fits(sh, x, y)) continue;
      const cx = x + sh.w / 2; if (placed.some((p) => Math.abs(p - cx) < gap)) continue;
      const under = rows[y + 1].cells[x + 1].col;
      sh.cells.forEach(([dx, dy, slot]) => { const c = rows[y + dy].cells[x + dx]; c.t = 3; c.col = mode === 'ground' ? (pal[slot] || pal.a) : fit(pal[slot] || pal.a, under, 0.25); c.emb = 1; });
      placed.push(cx);
    }
    return placed.length;
  }
  /** 단계별로 이어서 채우기: steps = [[lib, n, gap, margin, mode], ...], 누적 min개가 되면 멈춤 */
  const fill = (B, pal, min, steps) => { let got = 0; for (const [lib, n, gap, margin, mode] of steps) { got = stitch(B, lib, pal, n, gap, margin, mode); if (got >= min) break; } return got; };

  /**
   * v3.7 좌우 대칭 자수: 천 가운데 세로축(x ↔ nW-1-x)을 기준으로
   *  - 'c' 가운데 하나(문양 폭이 짝수일 때만 축에 정확히 맞음) 또는
   *  - 'p' 거울 쌍(왼쪽 x0, 오른쪽 nW-x0-w, 같은 높이)으로만 놓음. 문양 자체도 좌우 대칭 모양.
   * 두 자리 모두 빈 바탕일 때만 놓으므로 한쪽만 생기는 일이 없음. n = 누적 개수(쌍은 2개로 셈)
   * prefer: 쌍의 가운데가 천 폭의 어디쯤 오면 좋은지(0~0.5, 왼쪽 기준)
   */
  function stitchSym(B, lib, pal, n, gap, margin = 1, mode = 'ground', opt = {}) {
    const { rows, nW } = B, H = rows.length, shapes = lib.map(cellsOf), placed = B._placed || (B._placed = []);
    const center = opt.center !== false, pairs = opt.pairs !== false, prefer = opt.prefer || 0.27;
    const fits = (sh, x0, y0) => {
      let base = null, cov = 0;
      for (let y = y0 - margin; y < y0 + sh.h + margin; y++) for (let x = x0 - margin; x < x0 + sh.w + margin; x++) {
        const r = rows[y], c = r && r.cells[x];
        if (!r || !c || c.edge || c.emb || c.rsv || c.neg || c.nstar || c.seam) return false;
        if (mode === 'any') continue;
        if (mode === 'patch') { if (c.pat) cov++; continue; }
        if (mode === 'flat') { if (!c.pat) return false; if (base === null) base = c.pat; else if (c.pat !== base) return false; } else if (c.pat) return false;
      }
      return mode !== 'patch' || cov <= (sh.w + 2) * (sh.h + 2) * 0.6; // (v3.8) 받침 땀: 무늬를 60% 넘게 덮는 자리는 쓰지 않음
    };
    const put = (sh, x0, y0) => {
      if (mode === 'patch') return patch(B, sh, x0, y0, pal);
      const under = rows[y0 + 1].cells[x0 + 1].col;
      sh.cells.forEach(([dx, dy, slot]) => { const c = rows[y0 + dy].cells[x0 + dx]; c.t = 3; c.col = mode === 'ground' ? (pal[slot] || pal.a) : fit(pal[slot] || pal.a, under, 0.25); c.emb = 1; });
    };
    const cand = [];
    for (const [k, sh] of shapes.entries()) for (let y = 1; y + sh.h < H; y++) {
      const vy = Math.abs(y + sh.h / 2 - H / 2);
      const cv = (x) => { if (mode !== 'patch') return 0; let k2 = 0; for (let yy = y - 1; yy <= y + sh.h; yy++) for (let xx = x - 1; xx <= x + sh.w; xx++) { const c = rows[yy] && rows[yy].cells[xx]; if (c && c.pat) k2++; } return (k2 / ((sh.w + 2) * (sh.h + 2))) * 40; }; // 받침 땀은 무늬를 덜 덮는 자리부터
      if (center && sh.w % 2 === 0) cand.push(['c', k, (nW - sh.w) / 2, y, vy - 0.5 + cv((nW - sh.w) / 2)]);
      if (pairs) for (let x = 3; x <= nW / 2 - sh.w - gap / 2 + 0.5; x++) cand.push(['p', k, x, y, vy + Math.abs((x + sh.w / 2) / nW - prefer) * 6 + cv(x)]);
    }
    cand.sort((p, q) => p[4] - q[4]);
    for (const [kind, k, x, y] of cand) {
      if (placed.length >= n) break;
      const sh = shapes[k];
      if (kind === 'c') {
        const cx = nW / 2; if (placed.some((p) => Math.abs(p - cx) < gap) || !fits(sh, x, y)) continue;
        put(sh, x, y); placed.push(cx);
      } else {
        if (placed.length + 2 > n) continue;
        const xr = nW - x - sh.w, cl = x + sh.w / 2, cr = nW - cl;
        if (placed.some((p) => Math.abs(p - cl) < gap || Math.abs(p - cr) < gap) || !fits(sh, x, y) || !fits(sh, xr, y)) continue;
        put(sh, x, y); put(sh, xr, y); placed.push(cl, cr);
      }
    }
    return placed.length;
  }
  /** 대칭 단계별 채우기: steps = [[lib, n, gap, margin, mode, opt], ...]. 대칭으로 하나도 못 놓으면 last가 true일 때만 예전 방식(한 자리)으로 */
  /**
   * v3.8 받침 땀 자수(patch): 빈 바탕이 없을 만큼 무늬가 빽빽한 띠에서 작은 땀(tiny)으로 줄어들어 안 보이던 것을 고침.
   * 문양 둘레 한 칸까지(네 모서리는 둥글게 뺌) 한 가지 색으로 먼저 촘촘히 덮고 그 위에 원래 크기의 문양을 수놓음.
   * 받침 색은 바탕이 밝은 무늬면 크림, 어두운 무늬면 바탕을 42% 짙게 한 색. 문양 실은 받침과 밝기 차 0.34 이상. 거울 쌍 · 가운데 하나만이라 대칭은 그대로
   */
  function patch(B, sh, x0, y0, pal) { // (v5.2) 받침을 한 가지 색 네모로 칠하지 않음: 그 자리 원래 무늬를 둘레 평균 색 쪽으로 65% 눌러 잔잔하게 만든 뒤 수놓음 (예전엔 짙은 네모가 무늬 속에서 튀었음)
    const { rows } = B, on = new Set(sh.cells.map(([dx, dy]) => dx + ',' + dy)), spots = [];
    for (let dy = -1; dy <= sh.h; dy++) for (let dx = -1; dx <= sh.w; dx++) {
      if ((dx === -1 || dx === sh.w) && (dy === -1 || dy === sh.h)) continue; // 모서리
      const c = rows[y0 + dy] && rows[y0 + dy].cells[x0 + dx]; if (!c || c.edge || c.neg || c.seam || c.nstar) continue; spots.push([c, on.has(dx + ',' + dy)]);
    }
    let R = 0, G = 0, Bl = 0; for (const [c] of spots) { const [r, g, b] = hx(c.col); R += r; G += g; Bl += b; }
    const n = spots.length || 1, avg = toHex(R / n, G / n, Bl / n);
    for (const [c, mark] of spots) if (!mark) c.rsv = 1; // (v7) emb로 표시하면 굵은 실로 그려져 네모가 비쳤음 → 자리만 잡는 rsv. (v6.1) 둘레는 칠하지 않음(흐린 네모가 남던 것) — 다른 무늬가 겹쳐 놓이지 않게 자리만 잡아 둠
    sh.cells.forEach(([dx, dy, slot]) => { const c = rows[y0 + dy].cells[x0 + dx]; c.t = 3; c.col = fit(pal[slot] || pal.a, avg, 0.34); c.emb = 1; });
  }  const fillSym = (B, pal, min, steps) => {
    let got = 0; for (const [lib, n, gap, margin, mode, opt] of steps) { got = stitchSym(B, lib, pal, n, gap, margin, mode, opt); if (got >= min) break; }
    if (got === 0) for (const [lib, n, gap, mode, opt] of LAST) { got = stitchSym(B, lib, pal, n, gap, 0, mode, opt); if (got) break; } // 부정 반응이 한쪽을 막아 대칭 자리가 없을 때: 가운데 작은 매듭 하나 → 가까운 작은 쌍
    return got;
  };
  const LAST = [[[MOTIF.tiny2], 1, 4, 'ground', { pairs: false }], [[MOTIF.tiny], 2, 4, 'ground', { center: false, prefer: 0.4 }], [[MOTIF.tiny2], 1, 4, 'flat', { pairs: false }], [[MOTIF.tiny], 2, 4, 'flat', { center: false, prefer: 0.4 }], [[MOTIF.tiny2], 1, 4, 'any', { pairs: false }], [[MOTIF.tiny], 2, 4, 'any', { center: false, prefer: 0.4 }]];

  /* ---------- 반응 ---------- */
  const FX = {
    /* 긍정: 바탕 칸에만 두 사람의 실을 더함. 무늬 칸 · 가장자리 · 부정 반응 자리는 건드리지 않음 */
    P1(B) { // 온기(v3.7): 두 사람의 실이 그 띠를 양쪽 가장자리에서 둥글게 감싸 안음 — 왼쪽은 나, 오른쪽은 그 사람. 거울 대칭, 무늬 칸은 건드리지 않음
      const { rows, nW, cols, g } = B, H = rows.length, me = fit(cols.me, g, 0.28), th = fit(cols.them, g, 0.28);
      const flatAt = (x, y) => { const c = rows[y] && rows[y].cells[x]; if (!c || c.edge || c.emb || c.rsv || c.neg || c.nstar) return false; if (!c.pat) return true; // 빈 바탕, 또는 한 가지 색 무늬 면의 안쪽(둘레 8칸이 같은 무늬 색)
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const r = rows[y + dy], n = r && r.cells[x + dx]; if (n && n.pat !== c.pat && !(n.edge)) return false; } return true; };
      const ok = ([x, y]) => flatAt(x, y) && flatAt(nW - 1 - x, y); // 양쪽이 다 놓일 수 있어야 함 → 항상 대칭. 잔무늬 · 무늬 윤곽 위로는 지나가지 않음
      // 활 = '(' 모양: 가운데 높이가 가장 바깥(xb), 위아래 끝은 안쪽으로 bulge칸 휘어 들어옴. 오른쪽은 거울 ')'
      const makeArc = (xb, bulge, f0, f1) => { const y0 = Math.round((H - 1) * f0), y1 = Math.round((H - 1) * f1), arc = []; let px = null; for (let y = y0; y <= y1; y++) { const x = xb + Math.round(bulge * (1 - Math.pow(Math.sin(Math.PI * (y - y0 + 0.5) / (y1 - y0 + 1)), 0.9))); const xs = px === null ? [x] : Array.from({ length: Math.abs(x - px) + 1 }, (_, i) => Math.min(x, px) + i); xs.forEach((xx) => arc.push([xx, y])); px = x; } return { arc, y0, y1 }; }; // 단 사이가 끊기지 않게 가로로 이음
      const B0 = Math.max(3, Math.min(5, H * 0.35));
      // 가장자리 쪽(띠 전체를 감쌈)부터 찾고, 무늬에 걸리면 활을 위아래로 짧게 · 납작하게 · 조금씩 안쪽으로(가운데 무늬나 빈 바탕을 감쌈)
      for (const [f0, f1] of [[0, 1], [0.12, 0.88], [0.22, 0.78]]) for (const bulge of [B0, Math.max(2, B0 * 0.6)]) for (let xb = 3; xb <= nW / 2 - bulge - 6; xb++) {
        const { arc, y0, y1 } = makeArc(xb, bulge, f0, f1); if (y1 - y0 < 3) continue;
        const good = arc.filter(ok); if (good.length < arc.length * 0.92) continue; // 활이 끊겨 보이면 쓰지 않음
        good.forEach(([x, y]) => { [[x, cols.me], [nW - 1 - x, cols.them]].forEach(([xx, col]) => { const c = rows[y].cells[xx]; c.t = 3; c.col = fit(col, c.col, 0.28); c.emb = 1; }); }); // 지나는 칸의 색에 맞춰 대비
        const ky = Math.round((y0 + y1) / 2); // 가운데 높이, 활 안쪽으로 맞잡은 작은 매듭(크림)
        [[xb + 1, ky], [xb + 2, ky], [xb + 1, ky - 1], [xb + 1, ky + 1]].filter(ok).forEach(([x, y]) => { [x, nW - 1 - x].forEach((xx) => { const c = rows[y].cells[xx]; c.t = 3; c.col = fit(CREAM, c.col, 0.25); c.emb = 1; }); });
        return;
      }
      // 가장자리까지 무늬가 꽉 찬 띠: 가운데에 불씨 하나(한 마름모의 왼쪽 반은 나, 오른쪽 반은 그 사람)
      const pal = { a: me, b: th, c: CREAM };
      fillSym(B, pal, 1, [[[MOTIF.ember], 1, 8, 1, 'ground', { pairs: false }], [[MOTIF.ember], 1, 8, 1, 'patch', { pairs: false }], [[MOTIF.ember], 1, 8, 0, 'ground', { pairs: false }], [[MOTIF.ember], 1, 8, 0, 'flat', { pairs: false }], [[MOTIF.ember], 1, 8, 0, 'any', { pairs: false }]]);
    },
    P2(B) { // 자수 꽃(v3.7): 같은 꽃을 거울 쌍으로. 띠당 최대 2쌍(4송이) · 최소 1쌍
      const { cols, g } = B, pal = { a: fit(cols.me, g, 0.3), b: fit(cols.them, g, 0.3), c: CREAM };
      fillSym(B, pal, 2, [[[MOTIF.cross, MOTIF.plum, MOTIF.seed], 4, 10, 1, 'ground', { center: false, prefer: 0.27 }], [[MOTIF.cross, MOTIF.plum, MOTIF.seed], 2, 12, 1, 'patch', { center: false, prefer: 0.27 }], [[MOTIF.tiny], 4, 8, 0, 'ground', { center: false }], [[MOTIF.tiny], 4, 8, 0, 'flat', { center: false }], [[MOTIF.tiny], 2, 10, 0, 'any', { center: false }]]);
    },
    P3(B) { // 꼬임(v3.7): 좌우 모두 비어 있는 토막에서만, 가운데 축을 기준으로 거울처럼 감김. 토막 최대 20칸, 천 폭의 45%까지
      const { rows, nW, cols, g } = B, H = rows.length, half = nW / 2;
      const runsAt = (mid, A) => {
        const y0 = Math.floor(mid - A - 1), y1 = Math.ceil(mid + A + 1); if (y0 < 0 || y1 > H - 1) return null; const one = [];
        for (let x = 0; x < nW; x++) { let ok = x >= 2 && x < nW - 2; for (let y = y0; ok && y <= y1; y++) for (let d = -1; d <= 1; d++) { if (!free(rows[y].cells[x + d])) { ok = false; break; } } one.push(ok); }
        const open = one.map((v, x) => v && one[nW - 1 - x]); // 거울 자리도 비어야 함
        const runs = []; for (let x = 0; x < half;) { if (!open[x]) { x++; continue; } let e = x; while (e < nW && open[e]) e++; if (e - x >= 8 || e > half) runs.push([x, e]); x = e; } return runs; // 왼쪽 절반에서 시작하는 토막(가운데를 지나는 토막 포함)
      };
      let best = null, bs = -1;
      for (const A of [Math.max(2, H * 0.26), Math.max(1.5, H * 0.16), 1]) {
        for (let mid = 1; mid < H - 1; mid += 0.5) { const r = runsAt(mid, A); if (!r) continue; const tot = r.reduce((a, [p, q]) => a + (q > half ? (q - p) : 2 * (q - p)), 0), sc = tot - Math.abs(mid - (H - 1) / 2) * 0.8; if (tot >= 16 && sc > bs) { bs = sc; best = { mid, A, runs: r }; } }
        if (best) break;
      }
      if (!best) { const pal = { a: fit(cols.me, g, 0.3), b: fit(cols.them, g, 0.3), c: CREAM }; fillSym(B, pal, 1, [[[MOTIF.twist], 2, 12, 1, 'ground', { center: false }], [[MOTIF.twist], 2, 14, 1, 'patch', { center: false }], [[MOTIF.twist], 2, 12, 0, 'ground', { center: false }], [[MOTIF.twist], 2, 12, 0, 'flat', { center: false }], [[MOTIF.twist], 2, 14, 0, 'any', { center: false }]]); return; }
      const { mid, A } = best, groups = []; // 그룹 = 가운데 토막 하나 또는 거울 쌍
      const split = (p, q) => { const out = []; if (q - p <= 20) return [[p, q]]; const k = Math.ceil((q - p + 6) / 20), L = Math.floor((q - p - 6 * (k - 1)) / k); for (let i = 0; i < k; i++) out.push([p + i * (L + 6), p + i * (L + 6) + L]); return out; };
      for (const [p, q] of best.runs) {
        if (q > half) { // 가운데를 지나는 토막: 가운데 20칸 + 바깥은 거울 쌍
          const L = nW - 2 * p; if (L <= 20) { groups.push([[p, nW - p]]); continue; }
          const a0 = Math.round(half - 10); groups.push([[a0, nW - a0]]);
          split(p, a0 - 6).filter(([u, v]) => v - u >= 6).forEach(([u, v]) => groups.push([[u, v], [nW - v, nW - u]]));
        } else split(p, q).forEach(([u, v]) => groups.push([[u, v], [nW - v, nW - u]]));
      }
      groups.sort((a, b) => Math.abs((a[0][0] + a[0][1]) / 2 - half) - Math.abs((b[0][0] + b[0][1]) / 2 - half)); // 가운데부터
      const cap = (nW - 4) * 0.45; let used = 0; const runs = [];
      for (let gr of groups) { let w = gr.reduce((s0, [u, v]) => s0 + v - u, 0); if (used && used + w > cap) continue;
        if (w > cap) { const L = Math.floor(cap / gr.length); if (gr.length === 1) { const L2 = L - (L % 2); gr = [[(nW - L2) / 2, (nW + L2) / 2]]; } else { const [u, v] = gr[0], a0 = Math.round((u + v) / 2 - L / 2); gr = [[a0, a0 + L], [nW - a0 - L, nW - a0]]; } w = gr.reduce((s0, [u, v]) => s0 + v - u, 0); } // 첫 그룹이 한도보다 길면 가운데 쪽으로 줄임(거울 위치는 그대로)
        used += w; runs.push(...gr); }
      const me = fit(cols.me, g), th = fit(cols.them, g), c0 = (nW - 1) / 2;
      for (const [a, b] of runs) { const L = b - a; for (let x = a; x < b; x++) { const env = Math.sin(Math.PI * (x - a + 0.5) / L), s0 = Math.cos(((x - c0) / 12) * Math.PI * 2) * env; // cos: 가운데 축 기준 짝함수 → 거울 대칭
        [[mid + A * s0, me], [mid - A * s0, th]].forEach(([yy, col]) => { const c = rows[Math.round(yy)].cells[x]; if (free(c) || (c && c.emb && c._p3)) { c.t = 1; c.col = shade(col, 0.06); c.emb = 1; c._p3 = 1; } }); } }
    },
    P4(B) { // 금사 별(v3.7): 거울 쌍 한 쌍(별 2개). 자리가 없으면 씨앗 쌍 → 작은 금빛 땀 쌍
      const { cols, g } = B, light = lum(g) > 0.5;
      const pal = { a: light ? '#A8741C' : fit(GOLD, g, 0.22), b: light ? '#C8922E' : fit(GOLD_HI, g, 0.22), c: fit(cols.me, g), d: fit(cols.them, g) };
      const pt = { a: pal.a, b: pal.b, c: '#FFF0C0' };
      fillSym(B, pal, 2, [[[MOTIF.star], 2, 14, 1, 'ground', { center: false, prefer: 0.3 }], [[MOTIF.star], 2, 14, 1, 'patch', { center: false, prefer: 0.3 }], [[MOTIF.seed], 2, 12, 0, 'ground', { center: false }]]) >= 2 || fillSym(B, pt, 2, [[[MOTIF.tiny], 2, 10, 0, 'ground', { center: false }], [[MOTIF.tiny], 2, 10, 0, 'flat', { center: false }], [[MOTIF.tiny], 2, 12, 0, 'any', { center: false }]]);
    },
    P5(B) { // 나란히(v3.7): 짝 마름모(왼쪽 나, 오른쪽 그 사람)를 천 가운데 축에 하나, 자리가 있으면 거울 쌍 하나 더(최대 3)
      const { cols, g } = B, pal = { a: fit(cols.me, g, 0.3), b: fit(cols.them, g, 0.3), c: CREAM };
      fillSym(B, pal, 1, [[[MOTIF.pair], 3, 16, 1, 'ground', { prefer: 0.2 }], [[MOTIF.pairS], 3, 12, 1, 'ground', { prefer: 0.22 }], [[MOTIF.pair], 3, 16, 1, 'patch', { prefer: 0.2 }], [[MOTIF.pairS], 3, 12, 0, 'ground', { prefer: 0.22 }], [[MOTIF.pairS], 3, 12, 0, 'flat'], [[MOTIF.pairS], 1, 14, 0, 'any', { pairs: false }]]);
    },

    /* 부정: 짜임이 띠의 일부에서만 성글어짐. 무늬 윤곽은 끝까지 읽힘 */
    N1(B) { // 성김: 폭 28~38% 구간에서 세 단에 한 단씩 씨실이 빠짐
      const { rows, nW, rand } = B, w = Math.round(nW * (0.28 + rand() * 0.1)), a = 3 + Math.floor(rand() * (nW - 6 - w));
      rows.forEach((r, y) => { if (y % 3 !== 1) return; for (let x = a; x < a + w; x++) r.cells[x].t = 2; });
    },
    N2(B) { // 엇갈림: 띠 폭 40~55% 구간의 아래 절반이 7칸 옆으로 밀림. 무늬가 가장 많은 구간을 고름
      const { rows, nW, rand } = B, H = rows.length, half = Math.floor(H / 2), off = 7, w = Math.round(nW * (0.4 + rand() * 0.15));
      let a = 3, bestS = -1;
      for (let s = 3; s + w <= nW - 3; s++) { let k = 0; for (let y = half; y < H; y++) for (let x = s; x < s + w; x++) if (rows[y].cells[x].pat) k++; const sc = k - Math.abs(s + w / 2 - nW / 2) * 0.3; if (sc > bestS) { bestS = sc; a = s; } }
      let patN = 0;
      for (let y = half; y < H; y++) for (let x = a; x < a + w; x++) { const b = B.shifted(y, x, off); if (b.pat) patN++; rows[y].cells[x] = { ...b }; }
      for (let x = a + 1; x < a + w - 1; x += 2) rows[half].cells[x].t = 2; // 경계: 그 구간에만 한 칸 걸러 빈 땀
      if (patN < w * (H - half) * 0.08) for (let y = half; y < H; y += 2) { rows[y].cells[a].t = 2; rows[y].cells[a + w - 1].t = 2; } // 무늬가 적어 밀린 게 안 보이면 구간 양옆에 어긋난 솔기
    },
    N3(B) { // 빈 땀: 두 단에 엇갈려 3칸짜리 빈 땀 5군데씩
      const { rows, nW } = B, H = rows.length, k = 5, gap = (nW - 12) / k; B.info.blank = Math.round(H * 0.45);
      [[Math.round(H * 0.45), 0.25], [Math.min(H - 2, Math.round(H * 0.45) + 2), 0.7]].forEach(([y, ph]) => { for (let i = 0; i < k; i++) { const x0 = Math.round(6 + i * gap + gap * ph); for (let x = x0; x < x0 + 3; x++) rows[y].cells[x].t = 2; } });
    },
    N4(B) { // 엉킴: 가로 13칸 × 세로 8단 이하 타원 안에서 두 실이 어둡게 뭉침
      const { rows, nW, cols, rand } = B, cx = Math.round(nW * (0.25 + rand() * 0.5)), cy = (rows.length - 1) / 2;
      for (let y = 0; y < rows.length; y++) for (let x = cx - 6; x <= cx + 6; x++) { const d = ((x - cx) / 6) ** 2 + ((y - cy) / Math.min(4, rows.length * 0.3)) ** 2; if (d > 1) continue; if (rand() < 0.62) { const c = rows[y].cells[x]; c.t = rand() < 0.75 ? 3 : 2; c.col = shade(rand() < 0.5 ? cols.me : cols.them, -0.18); } }
    },
    N5(B) { // 구멍: 작은 구멍 하나, 가장자리 올이 풀림 — 천 하나에 한 번 (홈페이지: 같은 구간을 다시 계산할 때는 그 구간의 구멍을 다시 짬)
      if (B.ctx.hole && B.ctx.hole !== B.id) return; B.ctx.hole = B.id;
      const { rows, nW, rand } = B, cx = Math.round(nW * (0.3 + rand() * 0.4)), cy = (rows.length - 1) / 2, rx = 4, ry = Math.min(4, rows.length * 0.3); B.info.hole = [cx, cy];
      for (let y = 0; y < rows.length; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) { const d = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) + (rand() - 0.5) * 0.25, c = rows[y].cells[x]; if (d < 1) c.t = 2; else if (d < 1.25) { c.t = 3; c.col = shade(c.col, -0.15); } }
    },
  };

  /** 천의 마지막 ‘고마움’ 띠: 작고 고른 무늬 하나에 금실 테두리 (속은 원래 색 + 금색 28%). 맞는 무늬가 없으면 생략 */
  function gold(B) {
    const { rows, nW } = B, H = rows.length, seen = new Set(), comps = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < nW; x++) {
      const c = rows[y].cells[x]; if (!c.pat || c.edge || c.neg || seen.has(y * nW + x)) continue;
      const q = [[x, y]], comp = []; seen.add(y * nW + x);
      while (q.length) { const [a, b] = q.pop(); comp.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = a + dx, v = b + dy; if (v < 0 || v >= H || u < 0 || u >= nW) continue; const n = rows[v].cells[u]; if (!n.pat || n.edge || n.neg || seen.has(v * nW + u)) continue; seen.add(v * nW + u); q.push([u, v]); } }
      comps.push(comp);
    }
    let best = null, bs = 1e9;
    for (const comp of comps) {
      if (comp.length < 10 || comp.length > 240) continue;
      const xs = comp.map((p) => p[0]), ys = comp.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const w = x1 - x0 + 1, h = y1 - y0 + 1, r = (w * 7) / (h * 4.5);
      if (comp.length / (w * h) < 0.4 || y0 === 0 || y1 === H - 1 || x0 < 3 || x1 > nW - 4 || w > 24 || w < 3 || h < 3 || r > 2.6 || r < 0.38) continue;
      const sc = Math.abs((x0 + x1) / 2 - nW / 2) + Math.abs((y0 + y1) / 2 - H / 2) * 0.6 - comp.length * 0.02;
      if (sc < bs) { bs = sc; best = comp; }
    }
    // v3.7: 좌우 대칭을 먼저 — 가운데 축에 걸친 자기 대칭 무늬, 아니면 거울 쌍 무늬 둘
    const key = (comp) => comp.map(([x, y]) => y * nW + x).sort((p, q) => p - q).join(',');
    const mkey = (comp) => key(comp.map(([x, y]) => [nW - 1 - x, y]));
    const ok = comps.filter((comp) => { if (comp.length < 10 || comp.length > 240) return false; const xs = comp.map((p) => p[0]), ys = comp.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0 + 1, h = y1 - y0 + 1, r = (w * 7) / (h * 4.5); return !(comp.length / (w * h) < 0.4 || y0 === 0 || y1 === H - 1 || x0 < 3 || x1 > nW - 4 || w > 24 || w < 3 || h < 3 || r > 2.6 || r < 0.38); });
    const byKey = new Map(ok.map((c) => [key(c), c])); let symBest = null, ss = 1e9;
    for (const comp of ok) { const mk = mkey(comp), self = mk === key(comp), mate = self ? null : byKey.get(mk); if (!self && !mate) continue; const ys = comp.map((p) => p[1]), sc = Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - H / 2) * 0.6 + (self ? 0 : 3) - comp.length * 0.02; if (sc < ss) { ss = sc; symBest = self ? comp : comp.concat(mate); } }
    if (symBest) best = symBest; // 대칭 무늬가 없으면(무늬 반복이 천 가운데와 어긋난 경우가 많음) 예전처럼 가운데에 가장 가까운 무늬 하나 — 금빛 강조 한 송이
    if (!best) return false;
    const inC = new Set(best.map(([x, y]) => y * nW + x));
    for (const [x, y] of best) {
      const c = rows[y].cells[x], rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inC.has((y + dy) * nW + x + dx));
      if (rim) { c.col = lum(c.col) > 0.62 ? ((x + y) % 3 ? '#B9832A' : '#D29A35') : ((x + y) % 3 ? '#E8B95A' : '#F6D888'); c.t = 3; c.emb = 1; } else c.col = mix(c.col, '#E8B95A', 0.28);
    }
    return true;
  }

  /**
   * 무늬 바꿈 띠 (무늬를 새로 골랐을 때만): 5단. 위 1단 나의 실 · 가운데 3단 짝 마름모 · 아래 1단 그 사람의 실
   * gPrev/gNext: 이전 · 새 무늬의 바탕색. edgeCell(x, y): 가장자리 칸(두 사람의 실)을 사이트 방식대로 돌려주는 함수
   */
  function seamRows(nW, cols, gPrev, gNext, edgeCell) {
    const g = shade(mix(gPrev, gNext, 0.5), -0.3), me = fit(cols.me, g, 0.25), th = fit(cols.them, g, 0.25), mid = ['.a..b.', 'aaabbb', '.a..b.'], out = [];
    for (let y = 0; y < 5; y++) {
      const cells = [];
      for (let x = 0; x < nW; x++) {
        if (x < 2 || x >= nW - 2) { cells.push(edgeCell(x, y)); continue; }
        let col = shade(g, 0.06), t = 1;
        if (y === 0) { col = me; t = 3; } else if (y === 4) { col = th; t = 3; } else { const ch = mid[y - 1][(x - 2) % 7] || '.'; if (ch === 'a') { col = me; t = 3; } else if (ch === 'b') { col = th; t = 3; } }
        cells.push({ t, col, pat: 0, emb: 1, seam: 1 });
      }
      out.push({ cells, seam: true });
    }
    return out;
  }

  /* ---------- v3.8 또렷하게: 긍정 자수가 바탕 무늬와 비슷한 색이면 밝기를 벌리고, 그래도 묻히면 한 칸 테두리(받침 땀) ----------
     새로 생긴 자수 칸을 이어진 덩어리로 묶고, 덩어리 둘레 2칸의 색(10% 이상 차지하는 색)과 밝기 차가 NEED 이상이 될 때까지
     덩어리 전체를 같은 비율로 밝게/짙게 함(두 사람의 실 색은 그대로 알아볼 수 있게 최대 70%까지). 둘레에 밝은 색과 어두운 색이
     섞여 어느 쪽으로도 안 되거나, 둘레가 세 가지 이상의 색이 섞인 잔무늬라 문양이 묻히면, 무늬 칸이 아닌 둘레 칸에 반대 밝기의 받침 땀 한 줄을 둘러 테두리를 만듦 */
  const LEG = { need: 0.18, low: 0.08, share: 0.1, near: 2, max: 0.4, haloK: 0.2 }; // (v5.2) 너무 튀지 않게: 밝기는 최대 40%까지만 벌리고, 받침 땀은 둘레 색보다 20%만 짙게/밝게
  function legible(B, before) {
    const { rows, nW } = B, H = rows.length, key = (x, y) => y * nW + x, isNew = (x, y) => { const c = rows[y].cells[x]; return c.emb && !c.edge && !c.neg && before[y][x] !== c.col + '|' + c.t + '|' + (c.emb || 0); };
    const seen = new Set(), comps = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < nW; x++) {
      if (seen.has(key(x, y)) || !isNew(x, y)) continue;
      const comp = [], st = [[x, y]]; seen.add(key(x, y));
      while (st.length) { const [cx, cy] = st.pop(); comp.push([cx, cy]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= nW || ny >= H || seen.has(key(nx, ny)) || !isNew(nx, ny)) continue; seen.add(key(nx, ny)); st.push([nx, ny]); } }
      comps.push(comp);
    }
    let n = 0; const ring = new Map();
    for (const comp of comps) {
      if (comp.some(([x, y]) => rows[y].cells[x].halo)) continue; // 받침 땀 자수는 이미 또렷함
      const inC = new Set(comp.map(([x, y]) => key(x, y))), cnt = new Map(), kinds = new Map(); let tot = 0;
      let kt = 0;
      for (const [x, y] of comp) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const nx = x + dx, ny = y + dy, c = rows[ny] && rows[ny].cells[nx]; if (!c || c.edge || inC.has(key(nx, ny))) continue;
        const q = c.pat ? 'p' + c.pat : 'g'; kinds.set(q, (kinds.get(q) || 0) + 1); kt++; // 잔무늬인지는 둘레 4칸까지 봄
        if (Math.abs(dx) > LEG.near || Math.abs(dy) > LEG.near) continue;
        cnt.set(c.col, (cnt.get(c.col) || 0) + 1); tot++;
      }
      if (!tot) continue;
      const around = [...cnt].map(([col, k]) => [lum(col), k / tot]), main = around.filter(([, s]) => s >= LEG.share).map(([l]) => l), all = around.filter(([, s]) => s >= 0.03).map(([l]) => l);
      const edgeOf = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inC.has(key(x + dx, y + dy))), cols = [...new Set(comp.filter(edgeOf).map(([x, y]) => rows[y].cells[x].col))]; // 둘레에 닿는 칸의 색만 (가운데 크림 매듭 등은 문양 안의 색과 대비)
      const worst = (k) => { let w = 9; for (const c of cols) { const L = lum(k ? shade(c, k) : c); for (const l of main) w = Math.min(w, Math.abs(L - l) / LEG.need); for (const l of all) w = Math.min(w, Math.abs(L - l) / LEG.low); } return w; };
      const busy = [...kinds.values()].filter((k) => k / kt >= 0.12).length >= 3; // 둘레에 바탕 · 무늬 색이 세 가지 이상 섞인 잔무늬 자리
      if (worst(0) >= 1 && !busy) continue;
      const avg = around.reduce((a, [l, s]) => a + l * s, 0), dir = cols.reduce((a, c) => a + lum(c), 0) / cols.length >= avg ? 1 : -1;
      let best = 0, bw = worst(0);
      for (const d of [dir, -dir]) for (let k = 0.1; k <= LEG.max + 0.001; k += 0.1) { const w = worst(d * k); if (w >= 1) { if (bw < 1 || Math.abs(d * k) < Math.abs(best)) { best = d * k; bw = w; } break; } if (w > bw && bw < 1) { best = d * k; bw = w; } }
      if (best) for (const [x, y] of comp) { const c = rows[y].cells[x]; c.col = shade(c.col, best); }
      n++;
    }
    // (v7) 받침 땀 테두리(둘레 칸을 짙게/밝게 칠하던 것)는 쓰지 않음: 무늬 둘레 바탕만 다른 색으로 번져 보였음. 무늬는 바탕에 그대로 수놓음
    return n;
  }

  // 한 구간에 부정 하나, 긍정 하나 (v3.6~3.7 순서: 부정 먼저 → 바뀐 칸에 neg 표시 → 긍정은 neg 칸을 피함). last: 천의 마지막 고마움이면 금실 테두리
  /* ---------- 마음 한 땀 (수선) ----------
     마주하기에서 고른 긍정 무늬로 부정 반응 자리를 수선함. 부정의 흔적은 지우지 않고 그 위에 덧댐(기억은 남고, 수선한 자국이 보이게).
     구멍 → 와펜: 구멍보다 한 칸 큰 둥근 천 조각을 덧대고 가장자리를 블랭킷 땀으로 두른 뒤 가운데에 고른 문양
     빈 땀 · 성김 → 짜깁기: 빠진 칸을 고른 무늬의 실로 엇갈려 메움(나 · 그 사람 실을 번갈아), 메운 줄 양끝에 매듭
     엇갈림 → 맞춤 땀: 어긋난 경계를 따라 두 사람의 실로 사선 땀을 놓아 묶음
     엉킴 → 덧대 수: 엉킨 자리 한가운데 받침 천을 깔고 고른 문양을 수놓음
     posId: 'P1'~'P5' · 실: 금사 별은 금실, 온기는 따뜻한 크림, 나머지는 두 사람의 실 */
  const MEND_MOTIF = { P1: 'ember', P2: 'plum', P3: 'twist', P4: 'star', P5: 'pairS' };
  function mend(B, posId, negId) {
    const { rows, nW } = B, H = rows.length, me = B.cols.me, them = B.cols.them;
    const pal = posId === 'P4' ? { a: GOLD, b: GOLD_HI, c: CREAM } : posId === 'P1' ? { a: WARM, b: CREAM, c: GOLD } : { a: me, b: them, c: CREAM };
    const neg = []; for (let y = 0; y < H; y++) for (let x = 0; x < nW; x++) if (rows[y].cells[x].neg) neg.push([x, y]);
    if (!neg.length) return null;
    const xs = neg.map((p) => p[0]), ys = neg.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const holes = neg.filter(([x, y]) => rows[y].cells[x].t === 2), kind = negId || (holes.length > 20 && x1 - x0 < 14 ? 'N5' : holes.length ? 'N3' : 'N2');
    const set = (x, y, col, t = 3) => { const c = rows[y] && rows[y].cells[x]; if (!c || c.edge) return; c.col = col; c.t = t; c.mend = 1; };
    const motifAt = (cx, cy, back) => { const sh = cellsOf(MOTIF[MEND_MOTIF[posId]]), ox = Math.round(cx - sh.w / 2), oy = Math.round(cy - sh.h / 2); sh.cells.forEach(([dx, dy, k]) => set(ox + dx, oy + dy, fit(pal[k] || pal.a, back, 0.3))); return [ox, oy, sh.w, sh.h]; };
    if (kind === 'N5') { // 와펜
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 2.2, ry = (y1 - y0) / 2 + 1.8, felt = posId === 'P4' ? '#2B2F45' : lum(B.g) > 0.5 ? '#EFE4CC' : '#3A2F2A', edge = posId === 'P4' ? GOLD : lum(felt) > 0.5 ? shade(me, -0.3) : CREAM;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d > 1.05) continue;
        set(x, y, d > 0.72 ? ((x + y) % 2 ? edge : shade(edge, -0.12)) : shade(felt, ((x * 7 + y * 3) % 5) * 0.012));
      }
      motifAt(cx, cy, felt); return { kind: 'patch', box: [Math.round(cx - rx), Math.round(cy - ry), Math.round(rx * 2), Math.round(ry * 2)] };
    }
    if (kind === 'N3' || kind === 'N1') { // 짜깁기
      for (const [x, y] of holes) set(x, y, (x + y) % 2 ? pal.a : pal.b); // 실 색 그대로: 메운 자리가 수선 자국으로 보이게
      const byRow = {}; holes.forEach(([x, y]) => { (byRow[y] = byRow[y] || []).push(x); });
      for (const y in byRow) { const r = byRow[y].sort((a, b) => a - b); set(r[0] - 1, +y, pal.c); set(r[r.length - 1] + 1, +y, pal.c); }
      return { kind: 'darn', box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
    }
    if (kind === 'N2') { // 맞춤 땀: 어긋난 아래 절반의 윗선을 따라 사선 땀
      const seam = Math.round((y0 + y1) / 2);
      for (let x = x0; x <= x1; x += 2) { set(x, seam, (x / 2) % 2 ? pal.a : pal.b); set(x + 1, seam + 1, (x / 2) % 2 ? pal.b : pal.a); }
      motifAt((x0 + x1) / 2, seam, rows[seam].cells[Math.round((x0 + x1) / 2)].col);
      return { kind: 'bind', box: [x0, seam - 1, x1 - x0 + 1, 3] };
    }
    // N4 엉킴: 받침 천 위에 문양
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, back = lum(B.g) > 0.5 ? '#EFE4CC' : '#2E2723';
    for (let y = Math.floor(cy - 4); y <= Math.ceil(cy + 4); y++) for (let x = Math.floor(cx - 5); x <= Math.ceil(cx + 5); x++) if (((x - cx) / 5.2) ** 2 + ((y - cy) / 4.3) ** 2 <= 1) set(x, y, back);
    motifAt(cx, cy, back); return { kind: 'cover', box: [Math.round(cx - 5), Math.round(cy - 4), 11, 9] };
  }

  /* 12-2 마음 한 땀: reactBand로 부정이 짜인 띠(B, c.neg 표시가 남아 있는 상태)에 고른 긍정으로 수선. 돌려주는 값 { kind: 'patch'|'darn'|'bind'|'cover', box: [x, y, w, h] } — 이름표 · 호버 자리 */
  I.reactMend = (B, posId, negId) => mend(B, posId, negId);
  /* (v6) 반응이 실제로 놓인 자리. 바뀐 칸을 이어진 덩어리로 묶어 상자를 만들고, 이름표는 천 오른쪽에 붙으므로 부호마다 가장 오른쪽 덩어리의 가운데를 핀으로 */
  function pins(B, snap) {
    const { rows, nW } = B, H = rows.length, seen = new Set(), boxes = [], out = { boxes };
    const sign = (x, y) => { const c = rows[y].cells[x]; if (c.edge) return null; if (c.neg) return 'neg'; return snap[y][x] !== c.col + '|' + c.t + '|' + (c.emb || 0) ? 'pos' : null; };
    for (let y = 0; y < H; y++) for (let x = 0; x < nW; x++) {
      const sg = sign(x, y); if (!sg || seen.has(y * nW + x)) continue;
      let x0 = x, x1 = x, y0 = y, y1 = y; const st = [[x, y]]; seen.add(y * nW + x);
      while (st.length) { const [a, b] = st.pop(); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = a + dx, v = b + dy; if (u < 0 || v < 0 || u >= nW || v >= H || seen.has(v * nW + u) || sign(u, v) !== sg) continue; seen.add(v * nW + u); st.push([u, v]); } }
      boxes.push({ sign: sg, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    }
    for (const sg of ['neg', 'pos']) { const bs = boxes.filter((b) => b.sign === sg && b.w * b.h >= 3); if (!bs.length) continue; const b = bs.reduce((m, b) => (b.x + b.w / 2 > m.x + m.w / 2 ? b : m)); out[sg] = [b.x + b.w / 2, b.y + b.h / 2]; }
    return out;
  }
  I.reactBand = (B, ids, last) => {
    B.info = {};
    for (const id of ids.filter((c) => c[0] === 'N' && FX[c])) { const before = B.rows.map((r) => r.cells.map((c) => c.col + '|' + c.t)); FX[id](B, B.ctx); B.rows.forEach((r, y) => r.cells.forEach((c, x) => { if (!c.edge && before[y][x] !== c.col + '|' + c.t) c.neg = 1; })); }
    const snap = B.rows.map((r) => r.cells.map((c) => c.col + '|' + c.t + '|' + (c.emb || 0)));
    for (const id of ids.filter((c) => c[0] === 'P' && FX[c])) FX[id](B, B.ctx);
    legible(B, snap); // (v3.8) 긍정 자수가 바탕 무늬에 묻히지 않게
    if (last) B.info.gold = gold(B) ? 1 : 0;
    B.info.pin = pins(B, snap); // (v6) 이름표 · 호버 · 렌즈가 가리킬 칸: { neg: [x, y], pos: [x, y], boxes: [{ sign, x, y, w, h }] }
    return B.info;
  };

  /* ---------- 풍경과 시간의 단어 읽기 (v4.0) ----------
     예전에는 글자 그대로 찾아서 '별로 없어요'의 '별', 한글을 조합하는 도중의 '별롱'까지 별빛으로 읽고, 지웠다 다시 쓸 때마다 또 짰음.
     이제는 ① 다 쓴 어절(뒤에 띄어쓰기나 문장부호가 온 말)만 읽고 ② 어절의 첫머리에서 시작하는 말만(밤하늘 · 샛별처럼 붙어 쓰는 말은 따로 허용)
     ③ 뜻이 다른 말은 뺌(별로 · 별일 · 별다른 · 이별 · 특별 · 준비가 · 돌봄 …) ④ 같은 마디 안에서 없 · 안 · 못으로 부정되면 뺌('별이 하나도 없었어요') ⑤ 한 문장에 같은 풍경은 한 번
     돌려주는 것: [{ def, at, word, big }] 나온 순서대로. 한 답 안에서 무늬마다 몇 번 나왔는지는 app.js가 세고, 늘어났을 때만 한 번 짬 */
  const SCENE_NOT = {
    star: /^(별(로|일|다른|다르|거|것|걸|게|말|수|명|도|난|나|짓|미|개|반|의별|안간|세|장|채|관|실)|새벽같이|새벽부터 ?일)/,
    bloom: /^(꽃게|꽃뱀|봄이[라란]|피어싱|피어나지)/,
    wave: /^(비가 ?오는데도)/, time: /^(계속해서 ?말)/, first: /^(시작종)/,
  };
  const SCENE_START = { star: /^(별|하늘)/, bloom: /^(봄|피어|정원|향기)/, wave: /^(비|강가|호수|수영)/, first: /^(만났|만난|시작|첫)/, time: /^(오래|아직|계속|여전)/ }; // 어절 첫머리에서만 읽는 말
  const SCENE_PREFIX = { star: /^(샛|별똥|밤하늘의?|새벽)$/, bloom: /^(늦|이른|초|올|새)$/ }; // 붙어 써도 되는 앞말 (꽃은 첫머리 규칙이 없어 들꽃 · 안개꽃도 꽃)
  const SCENE_NEG = /^(하나도 ?|전혀 ?|별로 ?|잘 ?|거의 ?)?(없|안 |못 |아니|않)/;
  I.readScenery = (text) => {
    const out = [], { sents } = layout(text), once = new Set(); // ⑤ 한 문장에 같은 풍경은 한 번 ('밤하늘에 별이' = 별빛 하나)
    for (const def of I.MOTIFS || []) {
      const rx = new RegExp(def.re.source, 'g'); let m;
      while ((m = rx.exec(text))) {
        if (!m[0].length) { rx.lastIndex++; continue; }
        let a = m.index; while (a > 0 && !/[\s“”"‘’'(.,!?…~]/.test(text[a - 1])) a--;
        let b = m.index + m[0].length; while (b < text.length && !/[\s“”"‘’').,!?…~]/.test(text[b])) b++;
        if (b >= text.length) continue; // ① 아직 쓰는 중인 어절
        const word = text.slice(a, b), pre = text.slice(a, m.index);
        if (pre && SCENE_START[def.id] && SCENE_START[def.id].test(m[0]) && !(SCENE_PREFIX[def.id] && SCENE_PREFIX[def.id].test(pre))) continue; // ② 준비가 · 돌봄이 · 이별
        if (SCENE_NOT[def.id] && SCENE_NOT[def.id].test(text.slice(m.index, b + 6))) continue; // ③ 별로 · 별일 · 꽃게
        const rest = text.slice(b).replace(/^[\s]+/, ''), next = rest.split(/[.,!?…\n“”"]/)[0];
        const w = next.split(/\s+/).slice(0, 2).join(' ');
        if (SCENE_NEG.test(w)) continue; // ④ 없는 풍경 ('별이 하나도 없었어요 · 바다는 못 갔어요')
        const si = sents.findIndex(([p, q]) => a >= p && a < q), k = def.id + ':' + si; if (once.has(k)) continue; once.add(k);
        out.push({ def, at: a, word: word.length > 8 ? word.slice(0, 8) + '…' : word, big: I.INTENSIFIER ? I.INTENSIFIER.test(text.slice(Math.max(0, a - 10), a)) : false });
      }
    }
    return out.sort((p, q) => p.at - q.at);
  };
  I.reactSeamRows = seamRows;  I.reactName = (b) => (DEF[b.id] || {}).name || '';
})();