/*
 * 정미록 (JEONGMINOK) — 2027 정미년 신년운세 계산 엔진 v2.0 (정통 사주명리)
 * ======================================================================
 * 100% 브라우저 로컬 계산. 서버 전송·저장 없음.
 *
 * v2에서 새로 갖춘 정통 명리 7대 요소 (assets/myeongri.js):
 *   1. 지장간(藏干) 12지지 본기·중기·여기 일수(30일) 가중 오행 분포
 *   2. 십신(十神) — 천간·지지 본기·지장간·세운·월운 전체
 *   3. 12운성(十二運星) — 4주 지지·2027 未·12개월 월운
 *   4. 신강/신약 5단계 + 용신·희신·기신·구신·한신 + 조후용신
 *   5. 10년 대운 — 양남음녀 순행/음남양녀 역행, 대운수(절입일÷3), 2027 전환
 *   6. 신살(천을귀인·문창·역마·도화·화개·양인·백호·홍염·괴강·공망) + 2027 발동
 *   7. 2027 未·월운과 원국 4주의 육합·삼합·방합·충·형·파·해·원진 + 궁(宮) 해석
 *
 * + 정밀 절입 시각(태양 황경, Meeus)으로 월주 경계·대운수 계산.
 * + 유료 3~12장: 명리 근거 인용 + 구체적 행동 지침 3~5문단.
 */
(function (global) {
  'use strict';

  var M = global.Myeongri;
  var STEMS = M.STEMS, STEMS_H = M.STEMS_H, STEM_ELEM = M.STEM_ELEM;
  var BRANCHES = M.BRANCHES, BRANCHES_H = M.BRANCHES_H, BRANCH_ELEM = M.BRANCH_ELEM;
  var ELEM_KO = M.ELEM_KO, ELEM_H = M.ELEM_H;
  var ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var ANIMALS_EN = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];

  /* ============================================================
   * 1. 상수 · 설명 사전
   * ============================================================ */
  var ELEM_INFO = [
    { ko: '목', h: '木', trait: '성장·기획', season: '봄', colorName: '딥 포레스트 그린', colorHex: '#3F5B45', direction: '동쪽', number: '3·8', time: '오전 5시~9시', item: '화분·나무 소재 소품' },
    { ko: '화', h: '火', trait: '표현·확산', season: '여름', colorName: '딥 버건디', colorHex: '#7E2F2A', direction: '남쪽', number: '2·7', time: '오전 9시~오후 1시', item: '작은 조명·따뜻한 색 포인트' },
    { ko: '토', h: '土', trait: '중재·축적', season: '환절기', colorName: '웜 샌드', colorHex: '#B0895E', direction: '중앙·남서쪽', number: '5·0', time: '오후 1시~5시', item: '도자기·황토색 패브릭' },
    { ko: '금', h: '金', trait: '결단·정리', season: '가을', colorName: '실버 그레이', colorHex: '#9A9DA1', direction: '서쪽', number: '4·9', time: '오후 5시~9시', item: '금속 소재·시계·펜' },
    { ko: '수', h: '水', trait: '지혜·유연', season: '겨울', colorName: '딥 네이비', colorHex: '#1F3A54', direction: '북쪽', number: '1·6', time: '밤 9시~새벽 1시', item: '유리·물병·남색 노트' }
  ];

  var REL_KEYS = ['비화', '식상', '재성', '관성', '인성'];
  var REL_KO = { '비화': '비화(比和)', '식상': '식상(食傷)', '재성': '재성(財星)', '관성': '관성(官星)', '인성': '인성(印星)' };
  var GROUP_KO = { '비겁': '비겁(比劫)', '식상': '식상(食傷)', '재성': '재성(財星)', '관성': '관성(官星)', '인성': '인성(印星)' };
  var GROUP_MEAN = {
    '비겁': '나와 같은 기운 — 자립·동료·경쟁',
    '식상': '내가 밖으로 내보내는 기운 — 표현·창작·생산',
    '재성': '내가 다스리는 기운 — 재물·성과·현실',
    '관성': '나를 규율하는 기운 — 책임·명예·조직',
    '인성': '나를 채워 주는 기운 — 배움·보호·문서'
  };

  var DAYMASTER = {
    '甲': { img: '곧게 뻗는 큰 나무', traits: ['방향이 정해지면 밀고 나가는 추진력', '윗사람에게도 할 말은 하는 소신', '큰 그림을 먼저 그리는 기획력'], caution: '유연함을 잃으면 부러지기 쉬우니, 휘어질 줄도 알아야 합니다.' },
    '乙': { img: '담을 타고 오르는 덩굴', traits: ['상황에 맞춰 길을 찾는 적응력', '부드럽지만 끈질긴 생존력', '사람 사이를 잇는 감각'], caution: '남의 기준에 맞추다 내 방향을 잃지 않도록 중심을 자주 확인하세요.' },
    '丙': { img: '환하게 비추는 태양', traits: ['주변을 밝히는 에너지와 표현력', '숨기지 않는 솔직함', '큰 자리에서 빛나는 존재감'], caution: '감정이 앞서면 말이 커지기 쉬우니, 한 박자 쉬어 가는 습관이 필요합니다.' },
    '丁': { img: '은은하게 길을 비추는 등불', traits: ['섬세하게 살피는 관찰력', '한 사람에게 깊게 닿는 따뜻함', '조용히 오래 가는 집중력'], caution: '혼자 안고 밤을 새우지 말고, 생각을 밖으로 꺼내 놓으세요.' },
    '戊': { img: '묵직하게 자리를 지키는 산', traits: ['어떤 일에도 흔들리지 않는 중심', '끝까지 책임지는 신뢰감', '큰 흐름을 읽는 안목'], caution: '변화를 늦추면 기회도 함께 느려집니다. 작은 시도부터 열어 두세요.' },
    '己': { img: '부드럽게 키워내는 밭흙', traits: ['사람과 일을 정성껏 돌보는 힘', '실무를 세밀하게 챙기는 감각', '두루 어울리는 포용력'], caution: '이것저것 떠안으면 정작 내 몫이 줄어듭니다. 거절도 실력입니다.' },
    '庚': { img: '단단하게 벼려내는 원석', traits: ['결단이 빠르고 앞뒤가 분명함', '불의를 참지 못하는 기개', '조직을 정리하는 추진력'], caution: '칼날 같은 말이 사람을 베지 않도록, 부드러운 표현을 한 겹 더하세요.' },
    '辛': { img: '정교하게 빛나는 보석', traits: ['디테일을 놓치지 않는 완성도', '미적 감각과 취향', '자존심과 원칙'], caution: '완벽을 기다리다 시작을 미루지 말고, 80%에서 먼저 꺼내 보세요.' },
    '壬': { img: '크게 흐르는 바다', traits: ['스케일이 크고 틀에 얽매이지 않음', '새로운 것을 두려워하지 않는 도전', '큰 정보를 삼키는 흡수력'], caution: '흐름이 넓은 만큼 방향을 자주 점검해야 길을 잃지 않습니다.' },
    '癸': { img: '조용히 스며드는 이슬비', traits: ['상대의 마음을 읽는 촉', '꼼꼼하고 섬세한 사고', '조용히 쌓아 올리는 지혜'], caution: '생각이 많아지면 몸이 먼저 지칩니다. 잠과 일상을 먼저 챙기세요.' }
  };

  // 2027 지지 未와의 관계 (띠별 SEO 안내 · 앱 띠 배너용)
  var ZODIAC_2027 = [
    { idx: 0, animal: '쥐', hanja: '子', code: '해', label: '子未 해(害)·원진', tone: -1, theme: '관계의 피로', score: 68, summary: '쥐띠에게 2027년은 사람과 일 사이에서 에너지 소모가 생기기 쉬운 해입니다. 멀리 돌아가는 설명 대신 짧고 분명한 대화가 관계를 지켜 줍니다.' },
    { idx: 1, animal: '소', hanja: '丑', code: '충', label: '丑未 충(沖)·형', tone: -2, theme: '변동과 재정비', score: 62, summary: '소띠에게 2027년은 丑未 충으로 크고 작은 변화가 함께 찾아오는 해입니다. 계획에 여유분을 두고, 큰 결정은 한 번 더 확인하는 침착함이 힘이 됩니다.' },
    { idx: 2, animal: '호랑이', hanja: '寅', code: '무난', label: '寅未 무난', tone: 0, theme: '자기 속도의 해', score: 74, summary: '호랑이띠에게 2027년은 특별한 충돌 없이 자기 속도를 유지하기 좋은 해입니다. 꾸준히 쌓아 온 일이 조용히 결실을 맺습니다.' },
    { idx: 3, animal: '토끼', hanja: '卯', code: '삼합', label: '亥卯未 삼합', tone: 2, theme: '확장과 성장', score: 86, summary: '토끼띠에게 2027년은 亥卯未 삼합의 목(木) 기운이 살아나는 해입니다. 새로 배우고 시작하는 일이 사람을 통해 열리고, 배움·자격·콘텐츠에서 좋은 반응이 옵니다.' },
    { idx: 4, animal: '용', hanja: '辰', code: '무난', label: '辰未 무난', tone: 0, theme: '기반 정리의 해', score: 72, summary: '용띠에게 2027년은 큰 굴곡 없이 기반을 다지기 좋은 해입니다. 벌려 둔 일 중 불필요한 것을 덜어 내면 남은 일의 성과가 선명해집니다.' },
    { idx: 5, animal: '뱀', hanja: '巳', code: '방합', label: '巳未 방합', tone: 2, theme: '실무의 해', score: 73, summary: '뱀띠에게 2027년은 巳午未 방합의 화(火) 기운이 함께하는 해입니다. 손에 익은 일을 체계로 만들면 내년의 발판이 됩니다.' },
    { idx: 6, animal: '말', hanja: '午', code: '육합', label: '午未 육합·방합', tone: 2, theme: '인연과 협력', score: 88, summary: '말띠에게 2027년은 午未 육합으로 사람과 인연이 힘을 실어 주는 해입니다. 협력·소개·계약처럼 함께하는 일에서 특히 좋은 결실이 나옵니다.' },
    { idx: 7, animal: '양', hanja: '未', code: '비화', label: '未未 비화', tone: 1, theme: '기운이 겹치는 해', score: 78, summary: '양띠에게 2027년은 해의 기운이 자기 띠와 겹치는 해입니다. 자신감과 추진력이 올라오는 대신 고집과 과열도 함께 올라오니, 내 속도를 조절하는 것이 핵심입니다.' },
    { idx: 8, animal: '원숭이', hanja: '申', code: '무난', label: '申未 무난', tone: 0, theme: '활동 반경 확장', score: 75, summary: '원숭이띠에게 2027년은 크게 부딪히지 않고 활동 반경을 넓히기 좋은 해입니다. 움직임이 많은 만큼 체력 분배를 신경 쓰세요.' },
    { idx: 9, animal: '닭', hanja: '酉', code: '무난', label: '酉未 무난', tone: 0, theme: '완성도의 해', score: 74, summary: '닭띠에게 2027년은 조용히 기준을 세우고 마무리하기 좋은 해입니다. 디테일을 다듬은 결과물이 평가로 돌아옵니다.' },
    { idx: 10, animal: '개', hanja: '戌', code: '형', label: '未戌 형(刑)·파', tone: -1, theme: '권한·관계 조율', score: 66, summary: '개띠에게 2027년은 未戌 형으로 가까운 사이일수록 말과 역할을 조율해야 하는 해입니다. 감정 대신 약속을 문서로 남기는 습관이 도움이 됩니다.' },
    { idx: 11, animal: '돼지', hanja: '亥', code: '삼합', label: '亥卯未 삼합', tone: 2, theme: '확장과 성장', score: 85, summary: '돼지띠에게 2027년은 亥卯未 삼합의 목(木) 기운이 살아나는 해입니다. 새로운 배움이나 모임이 다음 기회로 이어지기 쉬운 한 해입니다.' }
  ];

  // 신강도 5단계별 2027 세운 관계 선호도
  var FAV_BY_LEVEL = {
    '극신강': { '비화': -2.2, '식상': 2.0, '재성': 1.6, '관성': 1.6, '인성': -2.4 },
    '신강': { '비화': -1.2, '식상': 1.8, '재성': 1.8, '관성': 1.0, '인성': -1.8 },
    '중화': { '비화': 0.3, '식상': 1.2, '재성': 1.2, '관성': 0.6, '인성': 0.8 },
    '신약': { '비화': 1.8, '식상': -1.0, '재성': -1.2, '관성': -1.6, '인성': 2.0 },
    '극신약': { '비화': 2.2, '식상': -1.6, '재성': -1.8, '관성': -2.0, '인성': 2.4 }
  };

  var REL_PHRASE = {
    '육합': '사람과 인연이 힘을 실어 주는 달', '삼합': '사람과 일이 같은 방향으로 움직이는 달',
    '방합': '같은 편끼리 기운이 뭉치는 달', '비화': '평소 리듬을 유지하기 좋은 달',
    '무난': '무리 없이 흐르는 달', '해': '체력과 감정 소모를 줄여야 하는 달',
    '형': '가까운 관계일수록 말을 아껴야 하는 달', '파': '약속과 계획이 틀어지기 쉬운 달',
    '원진': '서운함이 쌓이지 않게 말로 풀어야 하는 달', '충': '계획이 흔들리기 쉬워 여유분이 필요한 달'
  };

  var PALACE_REL_TEXT = {
    '충': { effect: '변동·재정비', text: '충(沖)이 걸려 계획의 변동·이동·역할 변화가 생기기 쉽습니다. 일정에 여유분을 두고 큰 결정은 하루 한 번 더 확인하는 침착함이 필요합니다.' },
    '형': { effect: '마찰·조율', text: '형(刑)이 걸려 가까운 사이일수록 말과 역할을 조율해야 합니다. 감정 대신 약속을 글로 남기는 습관이 관계를 지켜 줍니다.' },
    '해': { effect: '은근한 피로', text: '해(害)가 걸려 겉으로 드러나지 않는 마찰과 피로가 쌓이기 쉽습니다. 거리를 적당히 두고, 감정을 혼자 삭이지 마세요.' },
    '원진': { effect: '서운함·서먹함', text: '원진(怨嗔)이 겹쳐 이유 없이 서운함이 생기기 쉽습니다. 기대를 말로 분명히 하고 오해는 그날 안에 풀어 두는 편이 좋습니다.' },
    '파': { effect: '틀어짐·흠', text: '파(破)가 걸려 묶여 있던 일정·약속이 틀어지거나 흠이 생기기 쉽습니다. 계약·일정은 세부 조항까지 확인하세요.' },
    '육합': { effect: '인연·결합', text: '육합(六合)이 들어와 사람과 일이 하나로 묶이는 결합의 기운이 흐릅니다. 협력·소개·계약처럼 함께하는 일에 힘이 실립니다.' },
    '삼합': { effect: '확장·결집', text: '삼합(三合)이 들어와 같은 방향의 기운이 모입니다. 사람과 자원이 한곳으로 모여 확장의 발판이 되기 쉽습니다.' },
    '방합': { effect: '뭉침·세력', text: '방합(方合)이 들어와 같은 계절·방위의 기운이 뭉칩니다. 같은 편과의 결집력이 커지는 대신 안과 밖의 경계가 뚜렷해질 수 있습니다.' },
    '비화': { effect: '기운 겹침', text: '같은 기운이 겹쳐 자신감과 추진력이 올라옵니다. 그만큼 고집과 과열도 함께 오르니 속도를 조절하세요.' },
    '무난': { effect: '평이한 흐름', text: '특별한 합·충 없이 평소 리듬을 유지하기 좋은 자리입니다.' }
  };

  var PALACE_MEANING = {
    year: { name: '년궁', short: '년지', meaning: '조상·사회·초년·대외 환경', sentence: '대외 환경과 초년의 바탕이 되는 자리입니다.' },
    month: { name: '월궁', short: '월지', meaning: '부모·직장·청년기·마음의 바탕', sentence: '일터와 사회적 기반, 마음의 바탕이 되는 자리입니다.' },
    day: { name: '일궁', short: '일지', meaning: '나·배우자·가정', sentence: '내 몸과 짝·가정, 가장 가까운 관계의 자리입니다.' },
    hour: { name: '시궁', short: '시지', meaning: '자녀·말년·미래·부하', sentence: '뒷날의 결실과 다음 세대, 미래의 자리입니다.' }
  };

  // 12운성 — 지지별로 주는 한마디
  var STAGE_PALACE_NOTE = {
    '장생': '새 일이 싹트는 자리 — 시작과 배움이 잘 붙습니다.',
    '목욕': '환경이 바뀌고 감각이 열리는 자리 — 변화 속에서 취향과 인연이 드러납니다.',
    '관대': '관을 쓰고 자리 잡는 자리 — 사회적 역할과 책임이 커집니다.',
    '건록': '스스로 서서 봉록을 얻는 자리 — 자립과 전문성의 힘이 있습니다.',
    '제왕': '기운이 정점에 오르는 자리 — 추진력이 크지만 과열을 경계하세요.',
    '쇠': '여물고 정리하는 자리 — 속도보다 마무리와 저장이 중요합니다.',
    '병': '기력이 약해지고 돌봄이 필요한 자리 — 쉼과 회복을 일정에 넣으세요.',
    '사': '추진이 꺾이고 안으로 가라앉는 자리 — 생각이 깊어지는 대신 몸이 먼저 지칩니다.',
    '묘': '거두어 저장하고 감추는 자리 — 축적·비밀·정리의 기운입니다.',
    '절': '끊어지고 다시 시작하는 자리 — 단절보다 전환이라는 뜻으로 읽습니다.',
    '태': '새 씨앗을 품는 자리 — 계획과 준비가 다음 기회를 만듭니다.',
    '양': '길러지고 준비하는 자리 — 보호와 양육의 기운이 있습니다.'
  };

  // 섞임 방지용 풀
  var KW_POOL_A = ['정확한 우선순위', '한 박자 쉬는 용기', '작은 실천의 누적', '관계의 정리', '루틴의 회복', '말보다 기록', '선택과 집중', '느린 확장'];

  /* ============================================================
   * 2. 음력 → 양력 (KASI 계열 데이터, 1920~2030)
   * ============================================================ */
  function lunarData(y) { return global.KL_LUNAR_DATA.data[y - global.KL_LUNAR_DATA.baseYear]; }
  function lunarLeapMonth(y) { return (lunarData(y) >> 12) & 15; }
  function lunarYearDays(y) { return (lunarData(y) >> 17) & 511; }
  function solarLeap(y) { var d = lunarData(y); return ((d >> 30) & 1) > 0; }

  function lunarMonthDays(y, m, isLeap) {
    var d = lunarData(y);
    var big;
    if (isLeap && lunarLeapMonth(y) === m) big = ((d >> 16) & 1) > 0;
    else big = ((d >> (12 - m)) & 1) > 0;
    return big ? 30 : 29;
  }
  function lunarDaysBeforeBaseYear(y) {
    var s = 0;
    for (var i = global.KL_LUNAR_DATA.baseYear; i < y; i++) s += lunarYearDays(i);
    return s;
  }
  function lunarDaysBeforeBaseMonth(y, m, withLeap) {
    var days = 0;
    for (var base = 1; base < m + 1; base++) days += lunarMonthDays(y, base, false);
    if (withLeap) {
      var lm = lunarLeapMonth(y);
      if (lm > 0 && lm < m + 1) days += lunarMonthDays(y, lm, true);
    }
    return days;
  }
  var LUNAR_SOLAR_BASE_SHIFT = 7;
  function lunarAbsDays(y, m, d, isLeap) {
    var days = lunarDaysBeforeBaseYear(y) + lunarDaysBeforeBaseMonth(y, m - 1, true) + d + LUNAR_SOLAR_BASE_SHIFT;
    if (isLeap && lunarLeapMonth(y) === m) days += lunarMonthDays(y, m, false);
    return days;
  }
  function solarYearDays(y) { return solarLeap(y) ? 366 : 365; }
  function solarMonthDays(y, m) {
    if (m === 2) return solarLeap(y) ? 29 : 28;
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  function solarDaysBeforeBaseYear(y) {
    var s = 0;
    for (var i = global.KL_LUNAR_DATA.baseYear; i < y; i++) s += solarYearDays(i);
    return s;
  }
  function solarAbsDays(y, m, d) {
    var s = solarDaysBeforeBaseYear(y) + d - 43;
    for (var mm = 1; mm < m; mm++) s += solarMonthDays(y, mm);
    return s;
  }
  function isValidLunar(y, m, d, isLeap) {
    if (!(y >= 1920 && y <= 2030) || !(m >= 1 && m <= 12) || d < 1) return false;
    if (!isLeap && d > lunarMonthDays(y, m, false)) return false;
    if (isLeap) {
      if (lunarLeapMonth(y) !== m) return false;
      if (d > lunarMonthDays(y, m, true)) return false;
    }
    return true;
  }
  function lunarToSolar(y, m, d, isLeap) {
    y = +y; m = +m; d = +d;
    if (!isValidLunar(y, m, d, !!isLeap)) return null;
    var abs = lunarAbsDays(y, m, d, !!isLeap);
    var sy = abs < solarAbsDays(y + 1, 1, 1) ? y : y + 1;
    for (var sm = 12; sm >= 1; sm--) {
      var a = solarAbsDays(sy, sm, 1);
      if (abs >= a) return { year: sy, month: sm, day: abs - a + 1 };
    }
    return null;
  }

  /* ============================================================
   * 3. 공통 헬퍼
   * ============================================================ */
  function jdn(y, m, d) { return M.jdn(y, m, d); }
  function hash32(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var nav = Math.imul(a ^ (a >>> 15), 1 | a);
      var t = (nav + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function f1(n) { return String(Math.round(n * 10) / 10); }
  function gradeOf(score) {
    if (score >= 90) return '최상';
    if (score >= 82) return '상';
    if (score >= 72) return '중상';
    if (score >= 62) return '중';
    if (score >= 52) return '중하';
    return '주의';
  }
  function gradeTone(score) {
    if (score >= 82) return '흐름이 힘을 실어 주는 해';
    if (score >= 72) return '고르게 열리는 해';
    if (score >= 62) return '균형을 잡아 가는 해';
    if (score >= 52) return '속도를 조절하며 가는 해';
    return '쉬어 가며 기반을 다지는 해';
  }
  function josaEi(elIdx) { return elIdx === 0 || elIdx === 3 ? '이' : '가'; } // 목·금은 받침
  function hasBatchim(word) {
    var s = String(word).replace(/[^가-힣]/g, '');
    if (!s) return false;
    return (s.charCodeAt(s.length - 1) - 0xAC00) % 28 !== 0;
  }
  function josaEuro(word) { return word + (hasBatchim(word) ? '으로' : '로'); }
  function josaEun(word) { return word + (hasBatchim(word) ? '은' : '는'); }
  function josaRa(word) { return word + (hasBatchim(word) ? '이라' : '라'); }
  function josaYi(elIdx) { return elIdx === 0 || elIdx === 3 ? '이' : '가'; }
  function safeName(name) {
    return String(name == null ? '' : name).trim().slice(0, 10).replace(/[<>&"'`\\{}[\]()]/g, '').trim();
  }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function relGroupKey(dayElem, elem) {
    var g = M.groupOfElem(dayElem, elem);
    return g === '비겁' ? '비화' : g;
  }

  // 지지 관계 — v0.1 호환 shape ({code,label,tone,text:{name,tone,desc,phrase}})
  function branchRelation(a, b) {
    var rs = M.relationSummary(a, b);
    return {
      code: rs.code, label: rs.label, tone: rs.tone,
      names: rs.names,
      text: { name: rs.name, tone: rs.tone, desc: rs.desc, phrase: REL_PHRASE[rs.code] || REL_PHRASE['무난'] }
    };
  }

  function relBias(sk, bk, map) { return (map[sk] || 0) + (map[bk] || 0); }

  function legacyRel(rs) {
    return {
      code: rs.code, label: rs.label, tone: rs.tone, names: rs.names, name: rs.name, desc: rs.desc,
      text: { name: rs.name, desc: rs.desc, tone: rs.tone, phrase: REL_PHRASE[rs.code] || REL_PHRASE['무난'] }
    };
  }

  /* ============================================================
   * 4. 핵심 분석
   * ============================================================ */
  function analyze(rawInput) {
    var inp = rawInput || {};
    var calendar = inp.calendar === 'lunar' ? 'lunar' : 'solar';
    var isLeap = !!inp.isLeap && calendar === 'lunar';
    var year = parseInt(inp.year, 10), month = parseInt(inp.month, 10), day = parseInt(inp.day, 10);
    if (!(year >= 1920 && year <= 2030) || !(month >= 1 && month <= 12) || !(day >= 1 && day <= 31)) {
      return { error: '생년월일을 다시 확인해 주세요. (1920~2030년)' };
    }
    var solar = { year: year, month: month, day: day };
    var lunar = null;
    if (calendar === 'lunar') {
      var conv = lunarToSolar(year, month, day, isLeap);
      if (!conv) return { error: '음력 날짜를 확인해 주세요. 해당 연·월에 없는 날짜(또는 윤달)입니다.' };
      solar = conv;
      lunar = { year: year, month: month, day: day, isLeap: isLeap };
    } else {
      var dim = solarMonthDays(solar.year, solar.month);
      if (solar.day > dim) return { error: '양력 날짜를 확인해 주세요. ' + solar.year + '년 ' + solar.month + '월은 ' + dim + '일까지입니다.' };
      if (solar.year < 1920 || solar.year > 2030) return { error: '출생 연도는 1920~2030년 범위에서 입력해 주세요.' };
    }
    var hour = (inp.hour === null || inp.hour === undefined || inp.hour === '' || inp.hour === 'unknown') ? null : parseInt(inp.hour, 10);
    if (hour !== null && (isNaN(hour) || hour < 0 || hour > 23)) hour = null;
    var gender = inp.gender === 'female' ? 'female' : 'male';
    var focus = ['wealth', 'love', 'work', 'health'].indexOf(inp.focus) >= 0 ? inp.focus : 'wealth';
    var name = safeName(inp.name);
    var callName = name ? name + '님' : '당신';

    /* ---- 4.1 정통 명리 엔진 (Myeongri) ---- */
    var mr = M.fullAnalysis({ year: solar.year, month: solar.month, day: solar.day, hour: hour, gender: gender });
    var pillarList = mr.pillars;
    var dayStem = mr.dayStem, dayElem = mr.dayElem;
    var dm = DAYMASTER[STEMS_H[dayStem]];
    var yp = mr.yearPillar, dp = mr.dayPillar;

    /* ---- 4.2 오행 집계 (지장간 일수 가중) ---- */
    var weights = mr.weighted.weights;
    var pct = mr.weighted.pct;
    var counts = [0, 0, 0, 0, 0];
    pillarList.forEach(function (p) { counts[p.stemElem] += 1; counts[p.branchElem] += 1; });
    var totalLetters = pillarList.length * 2;
    var maxW = Math.max.apply(null, weights), minW = Math.min.apply(null, weights);
    var strongest = weights.indexOf(maxW), weakest = weights.indexOf(minW);
    var tv = 0; pct.forEach(function (p) { tv += Math.abs(p - 20); }); tv = tv / 2;
    var balance = clamp(100 - tv * 1.6, 15, 100);

    /* ---- 4.3 신강/신약 · 용신 ---- */
    var strengthLevel = mr.strength.level;
    var strengthIndex = mr.strength.index;
    var strengthRatio = mr.strength.supportPct;
    var FAV = FAV_BY_LEVEL[strengthLevel];
    var inElem = (dayElem + 4) % 5, sikElem = (dayElem + 1) % 5, jaeElem = (dayElem + 2) % 5, gwanElem = (dayElem + 3) % 5;
    var ys = mr.yongshin;
    var yongElem = ys.yong, huiElem = ys.hui, giElem = ys.gi;
    var favInfo = ELEM_INFO[yongElem];

    /* ---- 4.4 2027 정미년 ---- */
    var Y2027 = M.Y2027; // 丁未
    var relF = relGroupKey(dayElem, STEM_ELEM[Y2027.stem]);   // 丁 火
    var relE = relGroupKey(dayElem, BRANCH_ELEM[Y2027.branch]); // 未 土
    var fav2027 = (FAV[relF] + FAV[relE]) / 2;
    var y2027Detail = mr.rel2027.y2027;
    var yRel = branchRelation(yp.branch, Y2027.branch);
    var dRel = branchRelation(dp.branch, Y2027.branch);
    var mRel = branchRelation(mr.monthPillar.branch, Y2027.branch);
    var hRel = mr.hourPillar ? branchRelation(mr.hourPillar.branch, Y2027.branch) : null;

    /* ---- 4.5 시드 난수 ---- */
    var seedStr = [solar.year, solar.month, solar.day, hour === null ? 'x' : hour, gender].join('|');
    var rnd = mulberry32(hash32(seedStr));
    var r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd();

    /* ---- 4.6 월별 2027 간지 + 십신 + 12운성 + 점수 ---- */
    var months = [];
    for (var mi = 0; mi < 12; mi++) {
      var md = mr.months[mi];
      var sRelKey = relGroupKey(dayElem, md.stemElem);
      var bRelKey = relGroupKey(dayElem, md.branchElem);
      var favM = (FAV[sRelKey] + FAV[bRelKey]) / 2;
      var relToneTotal = md.relations.totalTone;
      var jitter = (rnd() - 0.5) * 12;
      var raw = 66 + favM * 5.4 + relToneTotal * 0.95 + jitter;
      var score = clamp(Math.round(raw), 42, 97);
      var yongBonus = (md.stemElem === yongElem || md.branchElem === yongElem) ? 3 : ((md.stemElem === huiElem || md.branchElem === huiElem) ? 1.5 : 0);
      var giPenalty = (md.stemElem === giElem || md.branchElem === giElem) ? -2 : 0;

      var wealthM = clamp(Math.round(score + relBias(sRelKey, bRelKey, { '재성': 6, '식상': 3, '관성': -1, '인성': -3, '비화': -2 }) + relToneTotal * 1.1 + yongBonus), 35, 98);
      var loveM = clamp(Math.round(score + relBias(sRelKey, bRelKey, { '인성': 3, '식상': 2, '재성': 0, '관성': -1, '비화': -1 }) + yRel.tone * 2.4 + relToneTotal * 0.6), 35, 98);
      var workM = clamp(Math.round(score + relBias(sRelKey, bRelKey, { '관성': 6, '식상': 3, '재성': 1, '비화': -1, '인성': -2 }) + relToneTotal * 0.8 + giPenalty), 35, 98);
      var healthM = clamp(Math.round(score + (favM < 0 ? -3 : 2) + relToneTotal * 0.9 + (md.stage.tone ? md.stage.tone * 1.2 : 0)), 35, 98);

      months.push({
        month: md.month, stem: md.stem, branch: md.branch,
        pillarKo: md.ko, pillarHanja: md.hanja,
        stemElem: md.stemElem, branchElem: md.branchElem,
        stemElemKo: md.stemElemKo, branchElemKo: md.branchElemKo,
        sRel: sRelKey, bRel: bRelKey,
        stemTenGod: md.stemTenGod, branchTenGod: md.branchTenGod,
        stage: md.stage.name, stageHanja: md.stage.hanja, stageDesc: md.stage.desc,
        hidden: md.hidden,
        relY: legacyRel(md.relations.relY), relD: legacyRel(md.relations.relD), relSeun: legacyRel(md.relations.relSeun),
        relEach: md.relations.each, relToneTotal: relToneTotal,
        structures: md.structures, fromLabel: md.fromLabel, toLabel: md.toLabel,
        jeol: md.jeol, nextJeol: md.nextJeol,
        score: score, grade: gradeOf(score),
        field: { wealth: wealthM, love: loveM, work: workM, health: healthM }
      });
    }
    var sortedByScore = months.slice().sort(function (a, b) { return b.score - a.score || a.month - b.month; });
    var bestMonths = sortedByScore.slice(0, 2).sort(function (a, b) { return a.month - b.month; });
    var cautionMonth = sortedByScore[sortedByScore.length - 1];
    months.forEach(function (mm) {
      mm.isBest = bestMonths.some(function (b) { return b.month === mm.month; });
      mm.isCaution = mm.month === cautionMonth.month;
      var pos = [], neg = [];
      var POSC = { '육합': 1, '삼합': 1, '방합': 1 }, NEGC = { '충': 1, '형': 1, '파': 1, '해': 1, '원진': 1 };
      mm.relEach.forEach(function (r) {
        if (POSC[r.rel.code]) pos.push(r.label + ' ' + r.rel.names.join('·'));
        else if (NEGC[r.rel.code]) neg.push(r.label + ' ' + r.rel.names.join('·'));
      });
      if (mm.relSeun && POSC[mm.relSeun.code]) pos.push('세운 ' + mm.relSeun.names.join('·'));
      else if (mm.relSeun && NEGC[mm.relSeun.code]) neg.push('세운 ' + mm.relSeun.names.join('·'));
      mm.why = '천간 ' + mm.stemTenGod + ' · 지지 ' + mm.branchTenGod + (pos.length ? ' · ' + pos.join(', ') + '의 합' : '') + (neg.length ? ' · ' + neg.join(', ') + '의 충·형·해' : '');
    });
    var monthAvg = months.reduce(function (s, x) { return s + x.score; }, 0) / 12;

    function topMonths(field, n) {
      return months.slice().sort(function (a, b) { return b.field[field] - a.field[field] || a.month - b.month; }).slice(0, n || 3);
    }
    function bottomMonth(field) {
      return months.slice().sort(function (a, b) { return a.field[field] - b.field[field] || a.month - b.month; })[0];
    }

    /* ---- 4.7 무료 2장 점수 ---- */
    var overallRaw = 71 + fav2027 * 4.8 + yRel.tone * 1.5 + dRel.tone * 1.0 + (balance - 70) * 0.10 + (monthAvg - 66) * 0.30 + (r1 - 0.5) * 8;
    var overall = clamp(Math.round(overallRaw), 55, 97);
    var wealthScore = clamp(Math.round(63 + weights[jaeElem] * 3.2 + fav2027 * 2.8 + yRel.tone * 1.4 + weights[sikElem] * 1.4 + (r2 - 0.5) * 9), 50, 97);
    var loveScore = clamp(Math.round(64 + weights[inElem] * 2.2 + weights[sikElem] * 1.6 + yRel.tone * 2.0 + dRel.tone * 1.6 + (balance - 60) * 0.07 + (r3 - 0.5) * 9), 50, 97);
    var workScore = clamp(Math.round(63 + weights[gwanElem] * 3.4 + weights[sikElem] * 1.6 + fav2027 * 2.2 + (r4 - 0.5) * 9), 50, 97);
    var healthScore = clamp(Math.round(67 + (balance - 50) * 0.28 + fav2027 * 1.8 - (maxW - minW) * 0.9 + (r5 - 0.5) * 8), 50, 97);
    var scores = { overall: overall, wealth: wealthScore, love: loveScore, work: workScore, health: healthScore };

    /* ---- 4.8 키워드 3개 ---- */
    var KW_REL = {
      '비화': ['내 속도', '집중과 과열', '자기 확신'],
      '식상': ['표현력', '드러내기', '새로운 시도'],
      '재성': ['현실적 결실', '관리와 축적', '성과의 문'],
      '관성': ['책임의 크기', '공식적 기회', '기준 세우기'],
      '인성': ['배움과 자격', '재충전', '문서와 기록']
    };
    var KW_FOCUS = { wealth: '현금흐름', love: '인연의 온도', work: '커리어 전환', health: '리듬 회복' };
    var KW_RELCODE = {
      '육합': '사람과의 결합', '삼합': '확장의 결합', '방합': '같은 편의 결집', '충': '변화의 재정비',
      '형': '관계의 조율', '파': '틀어진 것을 다시 맞추기', '해': '거리 조절', '원진': '서운함을 말로 풀기',
      '비화': '겹치는 기운', '무난': null
    };
    var kwA = KW_REL[relF][Math.floor(rnd() * 3)];
    var kwB = KW_RELCODE[yRel.code] || KW_POOL_A[Math.floor(rnd() * KW_POOL_A.length)];
    var keywords = [kwA, kwB, KW_FOCUS[focus]];

    /* ---- 4.9 2027에 필요한 오행 문장 ---- */
    var year2027ElemNote = build2027ElemNote(dayElem, ys, y2027Detail);

    /* ---- 4.10 결과 조립 ---- */
    var luck = {
      elem: yongElem, yongRel: ys.yongRel,
      colorName: favInfo.colorName, colorHex: favInfo.colorHex,
      number: favInfo.number, direction: favInfo.direction, time: favInfo.time, item: favInfo.item,
      huiElem: huiElem, huiKo: ELEM_KO[huiElem], huiRel: ys.huiRel,
      giElem: giElem, giKo: ELEM_KO[giElem], giRel: ys.giRel,
      johu: ys.johu, johuKo: ys.johu !== null ? ELEM_KO[ys.johu] : null,
      basis: strengthLevel === '신강' || strengthLevel === '극신강'
        ? '일간의 기운이 강한 편이라 덜어 내는 방향(' + ELEM_KO[yongElem] + ')이 균형에 도움이 됩니다.'
        : (strengthLevel === '신약' || strengthLevel === '극신약'
          ? '일간의 기운이 약한 편이라 채워 주는 방향(' + ELEM_KO[yongElem] + ')이 균형에 도움이 됩니다.'
          : '일간의 기운이 고른 편이라 밖으로 펼치는 방향(' + ELEM_KO[yongElem] + ')이 흐름을 열어 줍니다.')
    };

    var ctx = {
      version: '2.0',
      input: { name: name, callName: callName, gender: gender, genderLabel: gender === 'male' ? '남성' : '여성', focus: focus, focusLabel: FOCUS_LABEL[focus], hour: hour, calendar: calendar, isLeap: isLeap },
      solar: solar, lunar: lunar,
      pillars: pillarList,
      saju: {
        dayStem: dayStem, dayStemKo: STEMS[dayStem], dayStemHanja: STEMS_H[dayStem],
        dayElem: dayElem, dayElemKo: ELEM_KO[dayElem], dayElemHanja: ELEM_H[dayElem],
        dayMasterImg: dm.img, dayMasterTraits: dm.traits, dayMasterCaution: dm.caution,
        zodiac: { animal: ANIMALS[yp.branch], animalEn: ANIMALS_EN[yp.branch], hanja: BRANCHES_H[yp.branch], idx: yp.branch },
        counts: counts, weights: weights.map(function (x) { return Math.round(x * 100) / 100; }), pct: pct, totalLetters: totalLetters,
        strongest: strongest, weakest: weakest,
        strongestKo: ELEM_KO[strongest], weakestKo: ELEM_KO[weakest],
        balance: Math.round(balance),
        strength: strengthLevel, strengthIndex: strengthIndex, strengthRatio: strengthRatio,
        deungRyeong: mr.strength.deungRyeong, deungJi: mr.strength.deungJi, deungSe: mr.strength.deungSe,
        favElem: yongElem, favElemKo: ELEM_KO[yongElem],
        yongElem: yongElem, yongKo: ELEM_KO[yongElem], yongRel: ys.yongRel,
        huiElem: huiElem, huiKo: ELEM_KO[huiElem], huiRel: ys.huiRel,
        giElem: giElem, giKo: ELEM_KO[giElem], giRel: ys.giRel,
        guElem: ys.gu, guKo: ELEM_KO[ys.gu], guRel: ys.guRel,
        hanElem: ys.han, hanKo: ELEM_KO[ys.han], hanRel: ys.hanRel,
        johuElem: ys.johu, johuKo: ys.johu !== null ? ELEM_KO[ys.johu] : null, johuReason: ys.johuReason,
        johuConflict: ys.johuConflict, johuAligned: ys.johuAligned
      },
      relations2027: {
        stemHanja: '丁', stemKo: '정', stemElemKo: '화', branchHanja: '未', branchKo: '미', branchElemKo: '토',
        relF: relF, relE: relE, relFKo: REL_KO[relF], relEKo: REL_KO[relE],
        fav: round1(fav2027),
        yRel: { code: yRel.code, label: yRel.label, name: yRel.text.name, tone: yRel.tone, desc: yRel.text.desc, names: yRel.names },
        dRel: { code: dRel.code, label: dRel.label, name: dRel.text.name, tone: dRel.tone, desc: dRel.text.desc, names: dRel.names },
        mRel: { code: mRel.code, label: mRel.label, name: mRel.text.name, tone: mRel.tone, desc: mRel.text.desc, names: mRel.names },
        hRel: hRel ? { code: hRel.code, label: hRel.label, name: hRel.text.name, tone: hRel.tone, desc: hRel.text.desc, names: hRel.names } : null,
        y2027: y2027Detail
      },
      mr: mr,
      year2027ElemNote: year2027ElemNote,
      scores: scores, keywords: keywords, summary: null, focusNote: null,
      months: months, bestMonths: bestMonths, cautionMonth: cautionMonth, monthAvg: Math.round(monthAvg * 10) / 10,
      top: {
        wealth: topMonths('wealth', 3), love: topMonths('love', 3), work: topMonths('work', 3), health: topMonths('health', 3),
        wealthLow: bottomMonth('wealth'), loveLow: bottomMonth('love'), workLow: bottomMonth('work'), healthLow: bottomMonth('health')
      },
      luck: luck, name: name
    };

    ctx.summary = buildSummary(ctx);
    var focusTop = ctx.top[focus].slice(0, 2).sort(function (a, b) { return a.month - b.month; });
    ctx.focusNote = FOCUS_NOTE[focus](callName, focusTop[0].month, focusTop[1].month, scores[focus], gradeOf(scores[focus]));
    ctx.chapters = buildChapters(ctx);
    return ctx;
  }

  function build2027ElemNote(dayElem, ys, y2027) {
    var parts = [];
    var stemElem = y2027.stemElem, branchElem = y2027.branchElem;
    function roleOf(e) {
      if (e === ys.yong) return '용신';
      if (e === ys.hui) return '희신';
      if (e === ys.gi) return '기신';
      if (e === ys.gu) return '구신';
      if (e === ys.han) return '한신';
      return '중립';
    }
    var r1 = roleOf(stemElem), r2 = roleOf(branchElem);
    parts.push('2027년 천간 丁(화)은 일간에게 ' + josaEuro(y2027.stemTenGod) + ' ' + roleOf(stemElem) + ', 지지 未(토)는 ' + josaEuro(y2027.branchTenGod) + ' ' + roleOf(branchElem) + '에 해당합니다.');
    if ((r1 === '용신' || r1 === '희신') && (r2 === '용신' || r2 === '희신')) {
      parts.push('세운의 두 글자가 모두 용신·희신과 맞아, 필요한 기운이 들어오는 해입니다. 다만 들어온 기운을 쓰는 것은 준비와 행동의 몫입니다.');
    } else if (r1 === '기신' || r2 === '기신') {
      parts.push('세운에 기신에 해당하는 기운이 들어오므로 과열·과다를 경계하고, 용신 ' + ELEM_H[ys.yong] + ' ' + ELEM_KO[ys.yong] + ' 기운을 일상에서 의식적으로 채우는 것이 좋습니다.');
    } else {
      parts.push('용신 ' + ELEM_H[ys.yong] + ' ' + ELEM_KO[ys.yong] + ' 기운을 평소처럼 채우면서, 들어오는 십신의 역할을 살펴 활용하는 해입니다.');
    }
    return parts.join(' ');
  }

  /* ============================================================
   * 5. 무료 2장 · 요약 문장
   * ============================================================ */
  var FOCUS_LABEL = { wealth: '재물', love: '연애', work: '직장', health: '건강' };
  var FOCUS_NOTE = {
    wealth: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 재물입니다. 2027년 재물 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 흐름이 가장 좋습니다. 이 두 달에 협상·계약·성과 정리를 배치해 보세요.'; },
    love: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 연애입니다. 2027년 연애 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 인연의 기운이 가장 밝습니다. 새로운 자리·소개에 얼굴을 내비치기 좋은 달입니다.'; },
    work: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 직장입니다. 2027년 직장 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 제안·이직·역할 조정을 시도하기 좋습니다. 준비는 그 전달에 끝내 두세요.'; },
    health: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 건강입니다. 2027년 건강 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 컨디션의 흐름이 가장 좋습니다. 수면과 운동 루틴을 이 두 달에 새로 고정해 보세요.'; }
  };

  function buildSummary(ctx) {
    var s = ctx.saju, rel = ctx.relations2027, y27 = rel.y2027;
    var dmName = s.dayMasterImg;
    var relText = '천간 丁(화)은 ' + josaEuro(REL_KO[rel.relF]) + ', 지지 未(토)는 ' + josaEuro(REL_KO[rel.relE]) + ' 작용하고, 12운성은 ' + y27.stage.name + '(' + y27.stage.hanja + ')입니다';
    var toneLine = rel.fav > 0.6 ? '올해의 기운은 당신 편에 서 있습니다.'
      : (rel.fav < -0.6 ? '올해는 밀어붙이기보다 속도를 조절할 때 힘이 남습니다.' : '올해는 무리하지 않는 선에서 고르게 펼치기 좋습니다.');
    var relationLine;
    if (rel.yRel.code === '육합' || rel.yRel.code === '삼합' || rel.yRel.code === '방합') relationLine = josaRa(rel.yRel.label) + ' 사람을 통한 일이 잘 붙습니다.';
    else if (rel.yRel.code === '충') relationLine = josaRa(rel.yRel.label) + ' 계획의 변동을 염두에 두고 여유분을 두세요.';
    else if (rel.yRel.code === '형') relationLine = josaRa(rel.yRel.label) + ' 가까운 관계일수록 말을 아끼는 편이 좋습니다.';
    else if (rel.yRel.code === '해') relationLine = josaRa(rel.yRel.label) + ' 사람과 일 사이의 피로를 살피세요.';
    else if (rel.yRel.code === '원진') relationLine = josaRa(rel.yRel.label) + ' 서운함이 쌓이지 않게 말로 확인하세요.';
    else if (rel.yRel.code === '파') relationLine = josaRa(rel.yRel.label) + ' 약속과 일정의 틀어짐을 살피세요.';
    else if (rel.yRel.code === '비화') relationLine = josaRa(rel.yRel.label) + ' 자신감과 경쟁심이 함께 올라옵니다.';
    else relationLine = '해와의 특별한 충돌은 적어 평소 리듬을 지키기 좋습니다.';

    return ctx.input.callName + '의 일간은 ' + s.dayStemHanja + ' ' + s.dayElemKo + ' — ' + dmName + '입니다. ' +
      '지장간까지 30일 일수로 환산한 오행은 ' + ELEM_H[s.strongest] + ' ' + s.strongestKo + '(' + f1(s.pct[s.strongest]) + '%)' + josaEi(s.strongest) + ' 가장 많고 ' +
      ELEM_H[s.weakest] + ' ' + s.weakestKo + '(' + f1(s.pct[s.weakest]) + '%)' + josaEi(s.weakest) + ' 가장 적습니다. ' +
      '월령·일지·나머지 글자의 비겁·인성 비율로 본 일간 강약은 ' + s.strength + '(신강도 ' + s.strengthIndex + '), ' +
      '용신은 ' + ELEM_H[s.yongElem] + ' ' + ELEM_KO[s.yongElem] + '(' + REL_KO[s.yongRel] + '), 기신은 ' + ELEM_H[s.giElem] + ' ' + ELEM_KO[s.giElem] + '(' + REL_KO[s.giRel] + ')입니다. ' +
      '2027 정미년, ' + relText + '. ' + toneLine + ' 띠 기준으로는 ' + relationLine + ' ' +
      '2027년 종합 점수는 ' + ctx.scores.overall + '점으로, ' + gradeTone(ctx.scores.overall) + '입니다.';
  }

  /* ============================================================
   * 6. 무료 2장 · 정통 명리 블록 HTML (원국표·용신·대운·신살)
   * ============================================================ */
  function elemSpan(e, text) {
    return '<span style="color:' + ELEM_INFO[e].colorHex + '">' + text + '</span>';
  }

  function manseTableHtml(ctx) {
    var ps = ctx.pillars;
    var empty = ps.length < 4;
    var head = '<thead><tr><th scope="col" class="mt-rowhead">구분</th>' + ps.map(function (p) {
      return '<th scope="col">' + p.label + '<small>' + p.meaning + '</small></th>';
    }).join('') + (empty ? '<th scope="col" class="mt-rowhead">시주<small>모름</small></th>' : '') + '</tr></thead>';

    function row(label, cls, cellFn) {
      var tds = ps.map(function (p, i) { return '<td>' + cellFn(p, i) + '</td>'; }).join('');
      if (empty) tds += '<td class="mt-none">—</td>';
      return '<tr class="' + cls + '"><th scope="row">' + label + '</th>' + tds + '</tr>';
    }

    var godRow = row('십신', 'mt-gods', function (p, i) {
      return i === 2 ? '<span class="mt-god mt-self">일간</span>' : '<span class="mt-god">' + p.stemTenGod + '</span>';
    });
    var stemRow = row('천간', 'mt-chars', function (p) {
      return '<span class="mt-h" style="color:' + ELEM_INFO[p.stemElem].colorHex + '">' + p.stemHanja + '</span><span class="mt-e">' + p.stemElemKo + '</span>';
    });
    var branchRow = row('지지', 'mt-chars', function (p) {
      return '<span class="mt-h" style="color:' + ELEM_INFO[p.branchElem].colorHex + '">' + p.branchHanja + '</span><span class="mt-e">' + p.branchElemKo + '</span>';
    });
    var hiddenRow = row('지장간', 'mt-hidden', function (p) {
      return p.hidden.map(function (h) {
        return '<span class="hs"><b class="hs-stem" style="color:' + ELEM_INFO[h.elem].colorHex + '">' + h.hanja + '</b>' +
          '<span class="hs-god">' + h.tenGod + '</span><span class="hs-pct">' + f1(h.pct) + '%</span></span>';
      }).join('');
    });
    var stageRow = row('12운성', 'mt-stage', function (p) {
      return '<span class="mt-st">' + p.stage.name + '</span><span class="mt-sth">' + p.stage.hanja + '</span>';
    });

    return '<div class="manse-wrap"><table class="manse-table"><caption class="sr-only">정통 사주 원국표 — 십신, 천간, 지지, 지장간, 12운성</caption>' +
      head + '<tbody>' + godRow + stemRow + branchRow + hiddenRow + stageRow + '</tbody></table></div>';
  }

  function yongshinHtml(ctx) {
    var s = ctx.saju, ys = ctx.mr.yongshin, st = ctx.mr.strength;
    var rows = [
      { k: '용신 用神', e: ys.yong, rel: ys.yongRel, cls: 'ys-yong', note: '가장 먼저 채워야 할 오행' },
      { k: '희신 喜神', e: ys.hui, rel: ys.huiRel, cls: 'ys-hui', note: '용신을 받쳐 주는 보조 오행' },
      { k: '기신 忌神', e: ys.gi, rel: ys.giRel, cls: 'ys-gi', note: '가장 과하게 들어온 불리 오행' },
      { k: '구신 仇神', e: ys.gu, rel: ys.guRel, cls: 'ys-gu', note: '기신을 돕는 불리 오행' },
      { k: '한신 閑神', e: ys.han, rel: ys.hanRel, cls: 'ys-han', note: '급하지 않은 중립 오행' }
    ];
    // 표기 순서를 관계 이름으로(예: 식상, 인성)
    function relPrint(r) { return r; }
    var tableRows = rows.map(function (r) {
      var e = r.e;
      return '<tr class="' + r.cls + '"><th scope="row">' + r.k + '</th><td><strong style="color:' + ELEM_INFO[e].colorHex + '">' + ELEM_H[e] + ' ' + ELEM_KO[e] + '</strong></td>' +
        '<td>' + relPrint(r.rel) + '</td><td>' + f1(ctx.mr.weighted.weights[e]) + '</td><td class="ys-note">' + r.note + '</td></tr>';
    }).join('');

    var meterW = clamp(st.index, 0, 100);
    var johuTxt = ys.johu === null ? '해당 없음' : ELEM_H[ys.johu] + ' ' + ELEM_KO[ys.johu];
    var johuTag = ys.johu === null ? '<span class="ys-tag">계절 치우침 적음</span>'
      : (ys.johuConflict ? '<span class="ys-tag ys-tag-warn">기신과 겹침 — 과하지 않게</span>'
        : (ys.johuAligned ? '<span class="ys-tag ys-tag-ok">억부 용신과 일치</span>' : '<span class="ys-tag">보조로 함께 쓰는 오행</span>'));

    return '<section class="mr-block" id="yongshin-block" aria-labelledby="ys-title">' +
      '<div class="mr-head"><h4 class="mr-title" id="ys-title">신강·신약과 용신(用神)</h4>' +
      '<p class="mr-sub">월령(月令)·일지(日支)·나머지 글자의 비겁·인성 비율로 5단계 판정 · 조후(調候) 보정 포함</p></div>' +
      '<div class="ys-grid">' +
        '<div class="ys-card ys-strength">' +
          '<span class="ys-k">일간 강약</span>' +
          '<strong class="ys-v">' + st.level + '</strong>' +
          '<span class="ys-score">신강도 ' + st.index + ' / 100</span>' +
          '<div class="ys-meter" role="img" aria-label="신강도 ' + st.index + '점"><span style="width:' + meterW + '%"></span></div>' +
          '<div class="ys-facts"><span>득령 <b>' + st.deungRyeong + '</b></span><span>득지 <b>' + st.deungJi + '</b></span><span>득세 <b>' + st.deungSe + '</b></span></div>' +
          '<p class="ys-desc">' + M.STRENGTH_TEXT[st.level] + '</p>' +
        '</div>' +
        '<div class="ys-card ys-card-yong">' +
          '<span class="ys-k">용신(用神) · 필요한 오행</span>' +
          '<strong class="ys-v"><span style="color:' + ELEM_INFO[ys.yong].colorHex + '">' + ELEM_H[ys.yong] + ' ' + ELEM_KO[ys.yong] + '</span> <small>' + ys.yongRel + '</small></strong>' +
          '<p class="ys-desc">' + ELEM_KO[ys.yong] + ' 기운은 ' + ELEM_INFO[ys.yong].trait + '의 기운입니다. 관계로는 ' + GROUP_KO[ys.yongRel] + '으로, ' + ys.source + '. 사주 안 가중치는 ' + f1(ys.yongWeight) + '입니다.</p>' +
          '<div class="ys-mini"><span>희신 <b style="color:' + ELEM_INFO[ys.hui].colorHex + '">' + ELEM_H[ys.hui] + ' ' + ELEM_KO[ys.hui] + '</b></span>' +
          '<span>기신 <b style="color:' + ELEM_INFO[ys.gi].colorHex + '">' + ELEM_H[ys.gi] + ' ' + ELEM_KO[ys.gi] + '</b></span>' +
          '<span>기신 가중치 <b>' + f1(ys.giWeight) + '</b></span></div>' +
        '</div>' +
        '<div class="ys-card">' +
          '<span class="ys-k">조후(調候) · 계절 보정</span>' +
          '<strong class="ys-v">' + johuTxt + '</strong>' +
          johuTag +
          '<p class="ys-desc">' + ys.johuReason + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="ys-table-wrap"><table class="ys-table"><thead><tr><th scope="col">구분</th><th scope="col">오행</th><th scope="col">십신 관계</th><th scope="col">가중치</th><th scope="col">뜻</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      '<div class="ys-2027"><span class="ys-2027-k">2027 정미년에 필요한 오행</span><p>' + ctx.year2027ElemNote + '</p></div>' +
      '</section>';
  }

  function daeunDesc(ctx, d, relSeun) {
    var gStem = M.TEN_GOD_INFO[d.stemTenGod], gBranch = M.TEN_GOD_INFO[d.branchTenGod];
    var stInfo = M.STAGE_INFO.filter(function (x) { return x.key === d.stage; })[0] || { desc: '' };
    var s = d.hanja + ' 대운은 천간 ' + STEMS_H[d.stem] + '(' + gStem.group + '·' + d.stemTenGod + ')과 지지 ' + BRANCHES_H[d.branch] + '(' + gBranch.group + '·' + d.branchTenGod + ')이 들어오는 10년입니다. ';
    s += '12운성 ' + d.stage + '(' + d.stageHanja + ') — ' + stInfo.desc + '의 구간입니다. ';
    s += '2027 세운 未와는 ' + relSeun.label + ' — ' + (PALACE_REL_TEXT[relSeun.code] || PALACE_REL_TEXT['무난']).text + ' ';
    return s;
  }

  function daeunHtml(ctx) {
    var d = ctx.mr.daeun;
    var cur = d.at2027.current;      // 2027년 중반 기준
    var start = d.at2027Start.current; // 2027년 초 기준
    var tr = d.transitions2027 && d.transitions2027.length ? d.transitions2027[0] : null;
    var html = '<section class="mr-block" id="daeun-block" aria-labelledby="dx-title">' +
      '<div class="mr-head"><h4 class="mr-title" id="dx-title">10년 대운(大運) 한눈에 보기</h4>' +
      '<p class="mr-sub">' + STEMS_H[ctx.mr.yearPillar.stem] + BRANCHES_H[ctx.mr.yearPillar.branch] + '년(' + (ctx.mr.yearPillar.stem % 2 === 0 ? '양간' : '음간') + ') ' + ctx.input.genderLabel + ' → ' + d.direction + ' · 대운수 ' + d.startLabel + ' (' + d.prevJeol + '↔' + d.nextJeol + ' ' + f1(d.daysToJeol) + '일 ÷ 3)</p></div>';

    if (cur) {
      var relSeun = M.relationSummary(cur.branch, 7);
      html += '<div class="dx-current">' +
        '<div class="dx-now">' +
          '<span class="dx-k">2027년 현재 대운</span>' +
          '<strong class="dx-pillar">' + cur.hanja + ' <small>' + cur.stemTenGod + ' · ' + cur.branchTenGod + '</small></strong>' +
          '<span class="dx-stage">12운성 ' + cur.stage + '(' + cur.stageHanja + ') · ' + cur.startAge + '세~' + cur.endAge + '세</span>' +
        '</div>' +
        (tr ? '<div class="dx-change">2027년 ' + tr.month + '월경 ' + (tr.from ? tr.from.hanja : '대운 전') + ' → <strong>' + tr.d.hanja + '</strong> 대운으로 전환합니다.</div>' : '') +
        '<p class="dx-desc">' + daeunDesc(ctx, cur, relSeun) + '</p>' +
        (start && cur && start.hanja !== cur.hanja && tr
          ? '<p class="dx-desc dx-desc-2">2027년 상반기까지는 ' + start.hanja + '(' + start.stemTenGod + '·' + start.branchTenGod + '/12운성 ' + start.stage + ') 대운이 이어지고, ' + tr.month + '월 전환 이후 ' + cur.hanja + ' 대운으로 넘어갑니다. 상반기는 ' + start.stemTenGod + '의 결로 준비하고, 하반기부터 ' + cur.stemTenGod + '의 결로 실행하는 순서가 자연스럽습니다.</p>'
          : '') +
        '</div>';
    } else {
      html += '<div class="dx-current"><div class="dx-now"><span class="dx-k">2027년 현재</span><strong class="dx-pillar">대운 전 <small>첫 대운 ' + d.startLabel + ' 시작</small></strong></div>' +
        '<p class="dx-desc">첫 대운이 시작되기 전 구간입니다. 월주 ' + ctx.mr.pillars[1].hanja + '의 기운을 바탕으로 성장기를 보내고, ' + d.startLabel + '부터 첫 대운 ' + d.list[0].hanja + '이 시작됩니다.</p></div>';
    }

    html += '<div class="dx-strip" role="list" aria-label="10년 대운 10개">';
    d.list.forEach(function (x) {
      var isNow = cur && x.k === cur.k;
      var isBefore = start && x.k === start.k && tr && (!cur || start.k !== cur.k);
      html += '<div class="dx-cell' + (isNow ? ' is-now' : '') + (isBefore ? ' is-before' : '') + '" role="listitem">' +
        '<span class="dx-age">' + x.startAge + '세</span>' +
        '<strong class="dx-h">' + x.hanja + '</strong>' +
        '<span class="dx-god">' + x.stemTenGod + '·' + x.branchTenGod + '</span>' +
        '<span class="dx-st">' + x.stage + '</span></div>';
    });
    html += '</div>';
    html += '<p class="fine">' + d.note + ' 양남음녀 순행·음남양녀 역행(년간 음양 + 성별)을 적용했습니다.</p></section>';
    return html;
  }

  function sinsalHtml(ctx) {
    var ss = ctx.mr.sinsal;
    var natal = ss.natal || [];
    var hits = ss.hit2027 || [];
    var h = '<section class="mr-block" id="sinsal-block" aria-labelledby="ss-title">' +
      '<div class="mr-head"><h4 class="mr-title" id="ss-title">신살(神殺)과 2027 발동</h4>' +
      '<p class="mr-sub">천을귀인·문창귀인·역마·도화·화개·양인·백호대살·홍염·괴강·공망 — 원국 지지와 2027 未 기준</p></div>';

    h += '<div class="ss-group"><span class="ss-label">원국 신살</span><div class="ss-badges">';
    if (natal.length) {
      natal.forEach(function (s) {
        h += '<span class="ss-badge" title="' + s.desc + '"><b>' + s.name + '</b><span>' + s.branchHanja + ' · ' + s.pillars.join('·') + '</span></span>';
      });
    } else {
      h += '<span class="ss-empty">원국에 두드러진 신살이 없습니다.</span>';
    }
    h += '</div></div>';

    h += '<div class="ss-group ss-group-hit"><span class="ss-label">2027 정미년 발동</span><div class="ss-badges">';
    if (hits.length) {
      hits.forEach(function (s) {
        h += '<span class="ss-badge ss-hit" title="' + s.desc + '"><b>' + s.name + '</b><span>' + s.branchHanja + '</span></span>';
      });
    } else {
      h += '<span class="ss-empty">2027 未와 직접 겹치는 신살은 없습니다.</span>';
    }
    h += '</div></div>';

    h += '<p class="fine">공망(空亡): ' + ss.emptyBranches.map(function (b) { return BRANCHES_H[b]; }).join('·') + (ss.y2027Empty ? ' — 2027 未가 공망에 해당해 힘이 덜 실릴 수 있습니다.' : ' — 2027 未는 공망에 해당하지 않습니다.') + ' 신살은 전통 명리의 참고 지표이며 결과를 단정하지 않습니다.</p></section>';
    return h;
  }

  function relShortText(m) {
    var arr = [];
    m.relEach.forEach(function (r) {
      if (r.rel.code === '무난') return;
      arr.push(r.label + ' ' + r.rel.names.join('·'));
    });
    if (m.relSeun && m.relSeun.code !== '무난') arr.push('세운 ' + m.relSeun.names.join('·'));
    return arr.length ? arr.join(' / ') : '—';
  }

  function monthManseryeHtml(ctx) {
    var h = '<div class="mm-table" role="table" aria-label="2027 월별 간지·십신·12운성 요약">' +
      '<div class="mm-row mm-head" role="row"><span>월</span><span>간지</span><span>십신</span><span>12운성</span><span>원국 합충</span></div>';
    ctx.months.forEach(function (m) {
      h += '<div class="mm-row' + (m.isBest ? ' is-best' : '') + (m.isCaution ? ' is-caution' : '') + '" role="row">' +
        '<span class="mm-m">' + m.month + '월</span>' +
        '<span class="mm-p">' + m.pillarHanja + '</span>' +
        '<span class="mm-g">' + m.stemTenGod + '/' + m.branchTenGod + '</span>' +
        '<span class="mm-s">' + m.stage + '</span>' +
        '<span class="mm-r">' + relShortText(m) + '</span></div>';
    });
    h += '</div>';
    return h;
  }

  /* ============================================================
   * 7. 월별 서술 (유료 5장)
   * ============================================================ */
  var REL_NARR = {
    '비화': { long: '나와 같은 결의 기운이 겹쳐지는 자리입니다. 자신감과 추진력이 올라오는 대신 고집과 과열도 함께 올라올 수 있습니다. 내 속도를 조절하는 일이 올해의 핵심입니다.', action: '내 페이스를 지키되 다른 의견을 먼저 듣기' },
    '식상': { long: '내 안의 기운이 밖으로 흘러나가는 자리입니다. 말, 글, 기획, 콘텐츠처럼 드러내는 일에서 성과가 나기 쉽고 새로운 시도가 잘 붙습니다. 다만 말이 앞서거나 에너지를 과하게 쏟지 않도록 페이스를 살펴야 합니다.', action: '머릿속에만 두지 말고 눈에 보이는 결과물로 남기기' },
    '재성': { long: '내가 노력해서 다루는 대상이 눈앞에 놓이는 자리입니다. 수입, 성과, 계약처럼 현실적인 결실을 다루는 일이 늘어납니다. 기회가 와도 관리하지 않으면 흩어지기 쉬우니, 들어오는 것보다 남기는 구조를 먼저 만드는 것이 좋습니다.', action: '새 수입원보다 기존 흐름의 누수부터 점검하기' },
    '관성': { long: '나를 규율하는 기준과 책임이 커지는 자리입니다. 승진, 시험, 계약, 조직 내 역할처럼 공식적인 자리에서 평가받을 일이 생기기 쉽습니다. 부담을 책임감으로 바꾸면 성장의 해가 되지만, 압박을 그대로 안고 있으면 지치기 쉽습니다.', action: '해야 할 일을 문서와 일정으로 정리해 책임의 범위를 분명히 하기' },
    '인성': { long: '나를 채워 주는 배움과 보호의 기운이 들어오는 자리입니다. 공부, 자격, 문서, 휴식처럼 나를 다시 세우는 일에 힘이 실립니다. 다만 생각이 길어지고 실행이 늦어지기 쉬우니, 배운 것을 작게라도 바로 써 보는 것이 중요합니다.', action: '배운 것을 한 가지 행동으로 연결해 보기' }
  };

  var MONTH_DO = {
    '비화': { do: '동료·친구와 힘을 합치고 내 계획을 다시 정리하기', dont: '감정이 앞선 경쟁이나 성급한 비교' },
    '식상': { do: '새로운 제안·콘텐츠·시도를 꺼내 보기', dont: '말이 앞서는 약속과 과한 에너지 소모' },
    '재성': { do: '수입·지출 결산, 성과 정리, 값 협상', dont: '충동 지출과 무리한 확장' },
    '관성': { do: '책임·역할 정리, 자격·시험 준비, 이직 서류 손보기', dont: '윗사람·기관과의 정면 충돌' },
    '인성': { do: '공부·자격·문서 정리, 휴식과 재충전', dont: '생각만 하다 실행을 미루기' }
  };

  var MONTH_HEADLINES = {
    best: ['기회가 모이는 달', '결실을 맺기 좋은 달', '흐름이 열리는 달', '힘이 실리는 달', '문이 활짝 열리는 달', '밀어붙이기 좋은 달'],
    good: ['고르게 나아가는 달', '무난히 밀고 가는 달', '리듬을 타는 달', '차분히 쌓는 달', '호흡이 잘 맞는 달', '한 걸음 앞서는 달'],
    mid: ['균형을 다지는 달', '속도를 살피는 달', '정리와 점검이 어울리는 달', '작은 실천이 쌓이는 달', '중심을 잡는 달', '틈을 메우는 달'],
    low: ['한 박자 쉬어 가는 달', '정비가 필요한 달', '속도를 낮추는 달', '여유분을 두는 달', '안쪽을 돌보는 달', '숨을 고르는 달']
  };
  function monthHeadlineIndex(m) { return hash32(m.month + ':' + m.stem + ':' + m.branch + ':' + m.score) % 6; }
  function tierOf(score) { return score >= 80 ? 'best' : (score >= 70 ? 'good' : (score >= 60 ? 'mid' : 'low')); }

  function monthRelationsText(m) {
    var parts = [];
    m.relEach.forEach(function (r) {
      if (r.rel.code === '무난') return;
      parts.push(r.label + '(' + BRANCHES_H[r.branch] + ')은 ' + r.rel.label + ' — ' + r.rel.desc + '의 관계');
    });
    if (m.relSeun && m.relSeun.code !== '무난') parts.push('세운 未와는 ' + m.relSeun.label + ' 관계로, ' + m.relSeun.desc + '의 결이 한 겹 더해집니다');
    if (!parts.length) return '원국 지지와 특별한 합·충 없이 무난하게 흐르는 달입니다.';
    return parts.join('. ') + '.';
  }

  function monthStructuresText(m) {
    if (!m.structures || !m.structures.length) return '';
    return m.structures.map(function (s) {
      return s.name + ' ' + s.type + '이 성립해 ' + s.elemKo + ' 기운이 뭉칩니다(' + s.labels.join(', ') + ').';
    }).join(' ');
  }

  function monthNarrative(ctx, m) {
    var tier = tierOf(m.score);
    var headline = MONTH_HEADLINES[tier][monthHeadlineIndex(m) % MONTH_HEADLINES[tier].length];
    var f = REL_NARR[m.sRel], b = REL_NARR[m.bRel];
    var s = m.month + '월은 ' + m.pillarHanja + '(' + m.pillarKo + ')의 달입니다. ';
    s += '천간 ' + STEMS_H[m.stem] + '(' + ELEM_KO[m.stemElem] + ')은 ' + m.stemTenGod + ', 지지 ' + BRANCHES_H[m.branch] + '(' + ELEM_KO[m.branchElem] + ')은 본기 ' + josaEuro(m.branchTenGod) + ' 들어옵니다. ';
    s += '지지의 12운성은 ' + m.stage + '(' + m.stageHanja + ') — ' + m.stageDesc + '입니다. ';
    s += monthRelationsText(m) + ' ' + monthStructuresText(m) + ' ';
    if (tier === 'best') s += '2027년 흐름에서 특히 힘이 실리는 달이니, 미뤄 둔 중요한 결정을 이 달 안에 배치해 보세요.';
    else if (tier === 'good') s += '무리하지 않는 선에서 밀고 나가기 좋은 달입니다. 해야 할 일의 우선순위를 먼저 정리하면 성과가 남습니다.';
    else if (tier === 'mid') s += '큰 변화보다 점검과 정리에 어울리는 달입니다. 새 일을 벌이기보다 지금 가진 것을 다듬는 쪽이 이득입니다.';
    else s += '에너지가 들쭉날쭉해지기 쉬운 달입니다. 큰 지출·계약·감정적 결정은 한 번 쉬었다가 진행하세요.';
    return { headline: headline, body: s };
  }

  /* ============================================================
   * 8. 유료 3~12장
   * ============================================================ */
  function glowBar(label, val, pct, color) {
    var w = clamp(pct, 2, 100);
    return '<div class="gw-row"><span class="gw-l">' + label + '</span><span class="gw-track"><span class="gw-fill" style="width:' + w + '%;background:' + color + '"></span></span><span class="gw-v">' + val + '</span></div>';
  }

  function buildChapters(ctx) {
    var ch = [];
    var s = ctx.scores;
    var best = ctx.bestMonths, ca = ctx.cautionMonth;
    var rel = ctx.relations2027;
    var yRel = rel.yRel, dRel = rel.dRel;
    var relF = rel.relF, relE = rel.relE;
    var saju = ctx.saju;
    var mr = ctx.mr;
    var dayStem = saju.dayStem, dayElem = saju.dayElem;
    var inElem = (dayElem + 4) % 5, sikElem = (dayElem + 1) % 5, jaeElem = (dayElem + 2) % 5, gwanElem = (dayElem + 3) % 5;
    var y27 = rel.y2027;
    var calName = ctx.lunar ? ('음력 ' + ctx.lunar.year + '.' + ctx.lunar.month + '.' + ctx.lunar.day + (ctx.lunar.isLeap ? ' (윤달)' : '') + ' → 양력 ' + ctx.solar.year + '.' + ctx.solar.month + '.' + ctx.solar.day) : ('양력 ' + ctx.solar.year + '.' + ctx.solar.month + '.' + ctx.solar.day);
    var hourTxt = ctx.input.hour === null ? '시간 모름(정오 기준)' : (ctx.input.hour + '시');
    var ys = mr.yongshin;

    /* ============ CH 03 — 사주 원국과 오행 밸런스 (정통 심화) ============ */
    var hiddenAll = ctx.pillars.map(function (p) {
      return p.label + ' ' + p.branchHanja + '에는 ' + p.hidden.map(function (h) {
        return h.hanja + '(' + h.role + ' ' + f1(h.pct) + '%·' + h.tenGod + ')';
      }).join(', ') + '이 숨어 있습니다.';
    }).join(' ');
    var rootsTxt = mr.roots.length
      ? '일간 ' + STEMS_H[dayStem] + ' ' + ELEM_KO[dayElem] + '의 뿌리(통근)는 ' + mr.roots.map(function (r) { return r.pillar + ' ' + r.branchHanja + '의 ' + r.stemHanja + '(' + r.role + ' ' + f1(r.pct) + '%)'; }).join(', ') + '입니다. 뿌리가 있다는 것은 내 것이 바닥에 닿아 있다는 뜻으로, 지치지 않고 버티는 힘이 됩니다.'
      : '일간 ' + STEMS_H[dayStem] + ' ' + ELEM_KO[dayElem] + '이 같은 오행의 지장간에 뿌리를 두지 못한 무근(無根) 구조입니다. 스스로를 세우기보다 주변의 도움과 환경을 잘 고르는 것이 중요합니다.';
    var groupRows = ['비겁', '식상', '재성', '관성', '인성'].map(function (g) {
      var w = mr.groupW[g];
      var p = mr.weighted.total ? Math.round(w / mr.weighted.total * 1000) / 10 : 0;
      return glowBar(GROUP_KO[g], f1(w), p, ELEM_INFO[M.elemOfGroup(dayElem, g)].colorHex);
    }).join('');
    var godRank = M.TEN_GODS.slice().map(function (g) { return { g: g, w: mr.godW[g] }; }).sort(function (a, b) { return b.w - a.w; });
    var topGods = godRank.slice(0, 3), zeroGods = godRank.filter(function (x) { return x.w === 0; }).map(function (x) { return x.g; });
    var stageText = ctx.pillars.map(function (p) {
      return p.label + ' ' + p.branchHanja + '는 ' + p.stage.name + '(' + p.stage.hanja + ') — ' + p.stage.desc;
    }).join('. ') + '.';
    var strengthNote = '득령 ' + mr.strength.deungRyeong + ' / 득지 ' + mr.strength.deungJi + ' / 득세 ' + mr.strength.deungSe + ' → 신강도 ' + mr.strength.index + '(100점 만점). ' +
      '월지 ' + ctx.pillars[1].branchHanja + '에서 일간을 돕는 비겁·인성의 비중이 ' + mr.strength.deungRyeong + '%이고, 일지 ' + ctx.pillars[2].branchHanja + '에서는 ' + mr.strength.deungJi + '%, 나머지 글자에서는 ' + mr.strength.deungSe + '%입니다. ' +
      '이를 40 : 20 : 40의 비중으로 합산해 ' + josaEuro(mr.strength.level) + ' 판정했습니다.';

    var yongLines = [
      ['용신(用神)', saju.yongElem, saju.yongRel, '가장 먼저 채워야 할 오행입니다. 이 기운이 들어오는 달과 사람·색·방향을 가까이 두세요.'],
      ['희신(喜神)', saju.huiElem, saju.huiRel, '용신을 돕고 받쳐 주는 기운입니다. 용신과 함께 쓰면 균형이 한층 안정됩니다.'],
      ['기신(忌神)', saju.giElem, saju.giRel, '지장간 포함 가중치 ' + f1(ys.giWeight) + '로 가장 과하게 들어온 불리 오행입니다. 이 기운을 더 밀어붙이면 과열·과다가 됩니다.'],
      ['구신(仇神)', saju.guElem, saju.guRel, '기신을 도와 불리함을 키우는 오행입니다. 기신과 함께 들어오는 해에는 특히 경계합니다.'],
      ['한신(閑神)', saju.hanElem, saju.hanRel, '급하지는 않지만 흐름을 한쪽으로 기울게 할 수 있는 오행입니다.']
    ].map(function (row) {
      return '<li><strong>' + row[0] + ' — ' + ELEM_H[row[1]] + ' ' + ELEM_KO[row[1]] + ' (' + GROUP_KO[row[2]] + ')</strong> ' + row[3] + '</li>';
    }).join('');

    var sinsalNatalTxt = mr.sinsal.natal.length
      ? mr.sinsal.natal.map(function (x) { return x.name + '(' + x.hanja + ') ' + x.branchHanja + '·' + x.pillars.join('·') + ' — ' + x.desc; }).join(' ')
      : '원국에 두드러진 신살은 없습니다. 신살보다 오행과 십신의 균형을 먼저 읽는 편이 정확합니다.';

    ch.push({
      no: 3, id: 'ch-saju', premium: false, title: '사주 원국과 오행 밸런스 · 정통 명리 심화',
      teaser: saju.dayStemHanja + saju.dayElemHanja + ' 일간 · ' + saju.strength + '(신강도 ' + saju.strengthIndex + ') · 용신 ' + ELEM_H[saju.yongElem] + ' ' + ELEM_KO[saju.yongElem] + ' · 기신 ' + ELEM_H[saju.giElem] + ' ' + ELEM_KO[saju.giElem],
      html:
        '<p class="ch-lead">' + ctx.input.callName + '의 사주는 ' + (ctx.pillars.length === 4 ? '네 기둥 여덟 글자' : '세 기둥 여섯 글자(시주 제외)') + '로, 일간(나를 뜻하는 글자)은 <strong>' + saju.dayStemHanja + ' ' + saju.dayStemKo + '(' + saju.dayElemKo + ')</strong> — ' + saju.dayMasterImg + '의 기운입니다. 이 장에서는 겉글자만 세던 간이 집계를 넘어, 12지지 안에 숨은 <strong>지장간(藏干)</strong>을 본기·중기·여기 30일 일수로 환산해 오행의 실제 세력을 읽고, 그로부터 강약·용신·신살까지 정통 명리의 순서대로 짚습니다.</p>' +
        '<h4>정통 사주 원국표 — 십신·지장간·12운성</h4>' +
        manseTableHtml(ctx) +
        '<h4>지장간(藏干) 읽기 — 겉글자 뒤에 숨은 세력</h4><p>' + hiddenAll + '</p><p>' + rootsTxt + '</p>' +
        '<h4>지장간 가중 오행 분포</h4>' +
        '<div class="el-bars">' + ctx.saju.pct.map(function (p, i) { return elemBarHtml(p, i); }).join('') + '</div>' +
        '<div class="kv-grid"><div><span>가장 많은 기운</span><strong>' + ELEM_H[saju.strongest] + ' ' + saju.strongestKo + ' · 가중치 ' + f1(saju.weights[saju.strongest]) + ' (' + f1(saju.pct[saju.strongest]) + '%)</strong></div>' +
        '<div><span>가장 적은 기운</span><strong>' + ELEM_H[saju.weakest] + ' ' + saju.weakestKo + ' · 가중치 ' + f1(saju.weights[saju.weakest]) + ' (' + f1(saju.pct[saju.weakest]) + '%)</strong></div>' +
        '<div><span>일간 강약 (5단계)</span><strong>' + saju.strength + ' · 신강도 ' + saju.strengthIndex + '</strong></div>' +
        '<div><span>오행 균형도</span><strong>' + saju.balance + '점</strong></div></div>' +
        '<p>천간은 글자마다 1.0, 지지는 지장간 일수(합 30일)를 그대로 비율로 나눠 합산했습니다. ' + ELEM_H[saju.strongest] + ' ' + saju.strongestKo + ' 기운이 ' + f1(saju.pct[saju.strongest]) + '%로 가장 많아 ' + ELEM_INFO[saju.strongest].trait + ' 쪽 성향이 두드러지고, ' + ELEM_H[saju.weakest] + ' ' + saju.weakestKo + ' 기운은 ' + f1(saju.pct[saju.weakest]) + '%로 가장 적어 의식적으로 채워 줄 때 균형이 완성됩니다.</p>' +
        '<h4>십신(十神) 분포 — 일간을 중심으로 본 다섯 가족</h4>' +
        '<div class="gw-list">' + groupRows + '</div>' +
        '<p>가장 두터운 십신은 <strong>' + topGods.map(function (x) { return x.g + '(' + f1(x.w) + ')'; }).join(', ') + '</strong>입니다. ' +
        (topGods[0] ? M.TEN_GOD_INFO[topGods[0].g].desc : '') + ' ' +
        (zeroGods.length ? '반면 ' + zeroGods.join('·') + '은(는) 지장간에도 드러나지 않아, 이 영역의 경험은 의식적으로 쌓아야 합니다.' : '다섯 십신이 모두 사주 안에 자리해 역할이 두루 갖춰져 있습니다.') + '</p>' +
        '<p>비겁은 자립과 동료, 식상은 표현과 생산, 재성은 성과와 재물, 관성은 책임과 명예, 인성은 배움과 보호를 뜻합니다. 이 분포를 보면 어떤 일이 자연스럽고 어떤 일에 힘이 더 드는지가 드러납니다.</p>' +
        '<h4>12운성(十二運星) — 일간이 각 지지에서 누리는 기운</h4><p>' + stageText + '</p>' +
        '<p>12운성은 일간이 12지지를 지나며 겪는 기운의 열두 단계입니다. 양간은 순행, 음간은 역행으로 배열하며, 같은 지지라도 일간에 따라 전혀 다른 이름이 붙습니다. 이 사주에서 눈여겨볼 자리는 <strong>' + ctx.pillars[2].label + ' ' + ctx.pillars[2].branchHanja + '의 ' + ctx.pillars[2].stage.name + '</strong> — ' + ctx.pillars[2].stage.desc + '입니다.</p>' +
        '<h4>신강·신약 5단계 판정</h4><p>' + strengthNote + '</p><p>' + M.STRENGTH_TEXT[mr.strength.level] + '</p>' +
        '<h4>용신·희신·기신·구신·한신</h4><ul class="dot-list">' + yongLines + '</ul>' +
        '<p><strong>조후(調候) 보정</strong> — ' + ys.johuReason + (ys.johu !== null ? ' 조후 용신은 <strong>' + ELEM_H[ys.johu] + ' ' + ELEM_KO[ys.johu] + '</strong>입니다.' + (ys.johuConflict ? ' 다만 억부 기준 기신과 겹치므로 과하게 쓰기보다 보조로만 활용하는 편이 좋습니다.' : (ys.johuAligned ? ' 억부 용신·희신과 일치해 올해 특히 힘이 실리는 오행입니다.' : ' 억부 용신과 함께 두 축으로 기억해 두세요.')) : '') + '</p>' +
        '<h4>신살(神殺)과 공망</h4><p>' + sinsalNatalTxt + '</p>' +
        '<p>공망(空亡)은 일주 ' + ctx.pillars[2].hanja + '가 속한 순(旬)에서 비어 있는 두 지지 <strong>' + mr.sinsal.emptyBranches.map(function (b) { return BRANCHES_H[b]; }).join('·') + '</strong>입니다. 공망에 놓인 글자는 힘이 덜 실리거나 뜻밖의 방향으로 쓰이기 쉽습니다.</p>' +
        '<p class="fine">계산 기준: ' + calName + ' · ' + hourTxt + ' · ' + ctx.input.genderLabel + '. 년주·월주는 태양 황경으로 계산한 정밀 절입(입춘 ' + ctx.solar.year + '년 기준) 시각을 경계로 삼았고, 일주는 율리우스일(JDN), 시주는 2시간 시진과 오자시(五子時) 법으로 계산했습니다. 대운수는 생일과 절입일 사이 일수를 3일=1년으로 환산했습니다.</p>'
    });

    /* ============ CH 04 — 2027 정미년 총운 심화 ============ */
    var yGod = M.TEN_GOD_INFO[y27.stemTenGod], ybGod = M.TEN_GOD_INFO[y27.branchTenGod];
    var yHidden = y27.hidden.map(function (h) { return h.hanja + '(' + h.role + ' ' + f1(h.pct) + '%·' + h.tenGod + ')'; }).join(', ');
    var palaceCards = mr.rel2027.hits.map(function (h) {
      var pm = PALACE_MEANING[h.key];
      var relTxt = PALACE_REL_TEXT[h.rel.code] || PALACE_REL_TEXT['무난'];
      var namesTxt = h.rel.names.map(function (n) { return n; }).join('·');
      var extra = '';
      if (h.gan) extra += ' 천간 ' + h.gan.label + '(' + (h.gan.type === '천간합' ? '합' : '충') + ')도 함께 봅니다.';
      return '<div class="palace-card' + (h.tone < 0 ? ' is-neg' : (h.tone > 0 ? ' is-pos' : '')) + '">' +
        '<div class="pc-head"><span class="pc-palace">' + h.palace + ' <small>' + pm.meaning + '</small></span>' +
        '<span class="pc-branch">' + h.branchHanja + '</span>' +
        '<span class="pc-rel">' + h.rel.label + '</span>' +
        '<span class="pc-tone">' + (h.tone > 0 ? '+' : '') + h.tone + '</span></div>' +
        '<p><strong>' + pm.sentence + '</strong> ' + relTxt.text + extra + ' (주된 관계: ' + namesTxt + ' — ' + relTxt.effect + ')</p></div>';
    }).join('');
    var structureTxt = mr.rel2027.structures.length
      ? mr.rel2027.structures.map(function (st) {
        return '<strong>' + st.name + ' ' + st.type + '</strong>이 성립합니다(' + st.labels.join(', ') + '). ' + st.elemKo + ' 기운이 한 방향으로 뭉쳐, ' + st.labels.join('·') + '의 자리가 서로 힘을 보탭니다.';
      }).join(' ')
      : '2027 未와 원국 지지 사이에 亥卯未·寅午戌·巳酉丑·申子辰 삼합이나 寅卯辰·巳午未·申酉戌·亥子丑 방합은 완전히 성립하지 않습니다. 합으로 뭉치기보다 각 궁의 합·충을 따로 읽는 편이 정확합니다.';
    var ganTxt = mr.rel2027.ganHits.length
      ? mr.rel2027.ganHits.map(function (g) {
        return g.pillar + ' ' + g.stemHanja + '과 丁이 ' + g.rel.label + '을 이룹니다(' + (g.rel.type === '천간합' ? '서로 묶이는 합' : (g.rel.type === '천간충' ? '부딪히는 충' : '같은 기운')) + ').';
      }).join(' ')
      : '천간 丁과 원국 천간 사이에 합·충은 없습니다. 그래서 천간은 십신 관계로만 작용합니다 — ' + ctx.pillars.map(function (p, i) { return (i === 2 ? '일간 ' : p.label + ' ') + p.stemHanja + '(' + (i === 2 ? '일간' : p.stemTenGod) + ')'; }).join(', ') + '.';

    var daeunCur = mr.daeun.at2027.current;
    var daeunStart = mr.daeun.at2027Start.current;
    var tr27 = mr.daeun.transitions2027 && mr.daeun.transitions2027.length ? mr.daeun.transitions2027[0] : null;
    var daeunTxt = '';
    if (daeunCur) {
      var relDaeunSeun = M.relationSummary(daeunCur.branch, 7);
      var relDaeunStem = M.stemRelation(daeunCur.stem, 3);
      daeunTxt = '2027년 현재 대운은 <strong>' + daeunCur.hanja + '</strong>(천간 ' + daeunCur.stemTenGod + ' · 지지 ' + daeunCur.branchTenGod + ' · 12운성 ' + daeunCur.stage + ')입니다. ' +
        '세운 未와 대운 지지 ' + BRANCHES_H[daeunCur.branch] + '는 ' + relDaeunSeun.label + ' — ' + relDaeunSeun.desc + '의 관계이고, ' +
        (relDaeunStem ? '대운 천간 ' + STEMS_H[daeunCur.stem] + '은 丁과 ' + relDaeunStem.label + '을 이룹니다. ' : '대운 천간 ' + STEMS_H[daeunCur.stem] + '은 丁과 같은 火 기운으로 인성의 결이 겹칩니다. ') +
        (tr27 ? '또 2027년 ' + tr27.month + '월경 ' + (tr27.from ? tr27.from.hanja + ' 대운에서 ' : '') + '<strong>' + tr27.d.hanja + '</strong> 대운으로 전환합니다. 상반기에는 ' + (daeunStart || daeunCur).stemTenGod + '의 결로 준비하고, 하반기부터 ' + daeunCur.stemTenGod + '의 결로 실행하는 순서가 자연스럽습니다.' : '') +
        ' 대운은 10년 단위의 큰 물줄기, 세운은 그 해의 날씨입니다. 세운이 좋아도 대운이 거스르면 체감이 늦고, 반대로 대운이 받쳐 주면 세운의 작은 기회도 오래 남습니다.';
    } else {
      daeunTxt = '2027년은 첫 대운이 시작되기 전 구간입니다. ' + mr.daeun.startLabel + '부터 첫 대운 ' + mr.daeun.list[0].hanja + '이 시작되며, 그 전까지는 월주 ' + ctx.pillars[1].hanja + '의 기운이 바탕이 됩니다.';
    }

    var avg = function (arr) { return arr.reduce(function (a, b) { return a + b.score; }, 0) / arr.length; };
    var a1 = avg(ctx.months.slice(0, 4)), a2 = avg(ctx.months.slice(4, 8)), a3 = avg(ctx.months.slice(8, 12));
    function phaseTxt(name, v) {
      if (v >= 76) return name + '는 평균 ' + Math.round(v) + '점으로 흐름이 힘을 실어 주는 구간입니다. 중요한 결정과 계약을 이때 배치해 보세요.';
      if (v >= 66) return name + '는 평균 ' + Math.round(v) + '점으로 고르게 열리는 구간입니다. 준비한 일을 차분히 밀고 나가기 좋습니다.';
      if (v >= 58) return name + '는 평균 ' + Math.round(v) + '점으로 균형을 잡아 가는 구간입니다. 무리한 확장보다 다지는 데 집중하세요.';
      return name + '는 평균 ' + Math.round(v) + '점으로 속도를 낮추는 구간입니다. 큰 지출과 감정적 결정은 한 박자 늦추는 편이 좋습니다.';
    }

    ch.push({
      no: 4, id: 'ch-2027', premium: false, title: '2027 정미년 총운 심화 — 세운·대운·궁(宮)',
      teaser: '丁未(정미) · ' + M.TEN_GOD_INFO[y27.stemTenGod].group + '/' + M.TEN_GOD_INFO[y27.branchTenGod].group + ' · 12운성 ' + y27.stage.name + ' · 궁별 합충',
      html:
        '<p class="ch-lead">2027년은 천간 <strong>丁(정·화)</strong>과 지지 <strong>未(미·토)</strong>가 만난 <strong>정미년(丁未年)</strong>, 붉은 양의 해입니다. 未는 여름의 끝자락에서 열기를 머금은 땅이자 곡식이 여무는 밭의 기운으로, 드러난 열기(丁)가 땅(未)에서 결실을 맺는 한 해로 읽습니다.</p>' +
        '<div class="rel-duo">' +
        '<div class="rel-card"><span class="rc-k">세운 천간 丁(화) → 일간 ' + saju.dayStemHanja + '(' + saju.dayElemKo + ')</span><strong>' + y27.stemTenGod + ' <small>' + yGod.h + ' · ' + yGod.group + '</small></strong><p>' + REL_NARR[relF].long + '</p></div>' +
        '<div class="rel-card"><span class="rc-k">세운 지지 未(토) → 일간 ' + saju.dayStemHanja + '(' + saju.dayElemKo + ')</span><strong>' + y27.branchTenGod + ' <small>' + ybGod.h + ' · ' + ybGod.group + '</small></strong><p>' + REL_NARR[relE].long + '</p></div></div>' +
        '<div class="kv-grid"><div><span>2027 세운 지장간 (未)</span><strong>' + yHidden + '</strong></div>' +
        '<div><span>2027 세운 12운성</span><strong>' + y27.stage.name + '(' + y27.stage.hanja + ') — ' + y27.stage.desc + '</strong></div>' +
        '<div><span>띠(' + saju.zodiac.hanja + ' ' + saju.zodiac.animal + ') ↔ 未</span><strong>' + yRel.label + '</strong></div>' +
        '<div><span>일지(' + ctx.pillars[2].branchHanja + ') ↔ 未</span><strong>' + dRel.label + '</strong></div></div>' +
        '<h4>2027 未가 흔드는 궁(宮) — 어느 자리가 움직이는가</h4>' +
        '<div class="palace-list">' + palaceCards + '</div>' +
        '<p class="fine">궁 해석 전통: 년궁은 조상·사회·초년, 월궁은 부모·직장·청년기, 일궁은 나·배우자·가정, 시궁은 자녀·말년·미래의 자리로 봅니다. 2027 未와 원국 4주 지지의 육합·삼합·방합·충·형·파·해·원진을 모두 계산한 결과입니다.</p>' +
        '<h4>삼합·방합은 성립했는가</h4><p>' + structureTxt + '</p>' +
        '<h4>천간 丁의 작용</h4><p>' + ganTxt + '</p>' +
        '<h4>10년 대운과 2027 세운의 상호작용</h4><p>' + daeunTxt + '</p>' +
        '<h4>한 해를 세 구간으로 나누면</h4><div class="phase"><span class="ph-tag">1~4월</span><p>' + phaseTxt('상반기', a1) + '</p></div>' +
        '<div class="phase"><span class="ph-tag">5~8월</span><p>' + phaseTxt('중반기', a2) + '</p></div>' +
        '<div class="phase"><span class="ph-tag">9~12월</span><p>' + phaseTxt('하반기', a3) + '</p></div>' +
        '<div class="callout"><span class="co-k">2027 핵심 한 줄</span><p>' + REL_NARR[relF].action + '. 올해의 열쇠는 ' + ctx.keywords[0] + '와 ' + ctx.keywords[1] + '입니다. ' + ctx.year2027ElemNote + '</p></div>'
    });

    /* ============ CH 05 — 월별 실행 전략 12개월 ============ */
    var tierGroups = {};
    ctx.months.forEach(function (m) { var t = tierOf(m.score); (tierGroups[t] = tierGroups[t] || []).push(m); });
    var headlineMap = {};
    Object.keys(tierGroups).forEach(function (t) {
      tierGroups[t].forEach(function (m, i) { headlineMap[m.month] = MONTH_HEADLINES[t][i % MONTH_HEADLINES[t].length]; });
    });
    var monthItems = ctx.months.map(function (m) {
      var nar = monthNarrative(ctx, m);
      var d = MONTH_DO[m.sRel], dB = MONTH_DO[m.bRel];
      var badges = (m.isBest ? '<span class="m-badge m-best">가장 좋은 달</span>' : '') + (m.isCaution ? '<span class="m-badge m-caution">조심할 달</span>' : '');
      var relChips = m.relEach.filter(function (r) { return r.rel.code !== '무난'; }).map(function (r) {
        return '<span class="rel-chip' + (r.rel.tone < 0 ? ' is-neg' : ' is-pos') + '">' + r.label + ' ' + r.rel.names.join('·') + '</span>';
      }).join('');
      return '<div class="month-item' + (m.isBest ? ' is-best' : '') + (m.isCaution ? ' is-caution' : '') + '">' +
        '<div class="mi-head"><span class="mi-no">' + (m.month < 10 ? '0' : '') + m.month + '월</span><span class="mi-pillar">' + m.pillarHanja + ' ' + m.pillarKo + '</span>' + badges + '<span class="mi-score"><strong>' + m.score + '</strong>점 · ' + m.grade + '</span></div>' +
        '<p class="mi-gods"><span>천간 ' + m.stemTenGod + '</span><span>지지 ' + m.branchTenGod + '</span><span>12운성 ' + m.stage + '</span><span>절입 ' + m.fromLabel + '~' + m.toLabel + '</span></p>' +
        (relChips ? '<p class="mi-checks">' + relChips + '</p>' : '') +
        '<p class="mi-headline">' + nar.headline + '</p>' +
        '<p class="mi-body">' + nar.body + '</p>' +
        '<p class="mi-do"><span>할 일</span>' + d.do + ' / <span>피할 일</span>' + dB.dont + '</p>' +
        '</div>';
    }).join('');
    ch.push({
      no: 5, id: 'ch-months', premium: false, title: '월별 실행 전략 12개월 — 십신·12운성·합충',
      teaser: '1월~12월 간지·십신·12운성·원국 합충·점수·할 일·피할 일',
      html: '<p class="ch-lead">2027년 12개월을 정밀 절입(절기) 시각 기준 월주로 나눠, 각 달의 <strong>천간·지지 십신과 12운성, 원국 지지와의 합·충·형·파·해·원진</strong>을 계산하고 점수와 행동 포인트를 정리했습니다. 가장 좋은 달은 <strong>' + best[0].month + '월·' + best[1].month + '월</strong>, 조심할 달은 <strong>' + ca.month + '월</strong>입니다.</p>' + monthItems
    });

    /* ============ CH 06 — 재물 ============ */
    var wTop = ctx.top.wealth, wLow = ctx.top.wealthLow;
    var jaeInfo = ELEM_INFO[jaeElem];
    var jaeW = ctx.saju.weights[jaeElem], sikW = ctx.saju.weights[sikElem];
    var jeongJae = mr.godW['정재'], pyeonJae = mr.godW['편재'];
    var sikGodW = mr.godW['식신'] + mr.godW['상관'];
    var jaePattern;
    if (sikGodW > jaeW * 1.4) jaePattern = '<strong>식상생재(食傷生財)</strong> 구조 — 표현·생산(식상 ' + f1(sikGodW) + ')이 재성(' + f1(jaeW) + ')보다 훨씬 두터워, 만들고 말하는 힘은 넘치지만 그것을 값으로 바꾸는 정산·계약·가격표가 약합니다. 결과물을 숫자로 남기는 습관이 재물의 열쇠입니다.';
    else if (jaeW > sikGodW * 1.4) jaePattern = '<strong>재성 과다</strong> 구조 — 재성(' + f1(jaeW) + ')이 식상(' + f1(sikGodW) + ')을 앞질러, 기회와 거래는 많으나 내가 만들어 내는 힘이 따라야 합니다. 혼자 다 하기보다 역할을 나누고, 들어오는 돈을 남기는 구조를 먼저 만드세요.';
    else jaePattern = '<strong>식상·재성 균형</strong> 구조 — 생산하는 힘(' + f1(sikGodW) + ')과 다스리는 힘(' + f1(jaeW) + ')이 고르게 받쳐 주어, 만든 것을 현실의 소득으로 연결하기에 유리한 편입니다.';
    var jaeStrengthNote;
    if ((saju.strength === '신약' || saju.strength === '극신약') && jaeW >= 1.5) jaeStrengthNote = '일간이 약한데 재성이 무거운 <strong>재다신약(財多身弱)</strong> 결이라, 큰 지출·확장보다 현금을 지키고 체력을 아끼는 것이 먼저입니다. 무리한 동업·보증·큰 투자는 신중하게 판단하세요.';
    else if ((saju.strength === '신강' || saju.strength === '극신강') && jaeW < 1.5) jaeStrengthNote = '일간이 강한데 재성이 가벼운 <strong>신강재약(身强財弱)</strong> 결이라, 힘을 값으로 바꾸는 일(상품화·계약·성과 기록)을 의식적으로 만들어야 재물이 따라옵니다.';
    else jaeStrengthNote = '신강·신약과 재성의 세기가 크게 어긋나지 않아, 무리하지 않는 범위에서 들어오는 성과를 꾸준히 쌓는 쪽이 잘 맞습니다.';
    var y27JaeRel = '2027년 천간 丁은 ' + y27.stemTenGod + ', 지지 未는 ' + y27.branchTenGod + '이므로 재성을 직접 키우는 해라기보다 ' +
      (y27.stemTenGod === '정재' || y27.stemTenGod === '편재' || y27.branchTenGod === '정재' || y27.branchTenGod === '편재'
        ? '재성의 기운이 직접 들어와 성과가 눈에 보이는 결과로 이어지기 쉬운 해입니다. 들어온 기회를 놓치지 않도록 가격표·계약서를 미리 준비해 두세요.'
        : (M.TEN_GOD_INFO[y27.stemTenGod].group === '인성' || M.TEN_GOD_INFO[y27.branchTenGod].group === '인성'
          ? '배움·자격·문서(인성)의 기운이 들어와 당장의 현금보다 다음 수입을 만드는 준비가 중요한 해입니다. 수입의 일부를 배움에 배분하되, 계획 없는 지출은 줄이세요.'
          : '동료·경쟁·책임의 기운이 함께 들어와, 내 몫을 지키는 협상과 역할 분담이 재물의 관건이 되는 해입니다.'));
    ch.push({
      no: 6, id: 'ch-wealth', premium: false, title: '재물 · 수입과 투자 타이밍',
      teaser: '재물 ' + s.wealth + '점 · 정재 ' + f1(jeongJae) + '·편재 ' + f1(pyeonJae) + ' · ' + wTop[0].month + '·' + wTop[1].month + '월에 흐름 최고',
      html:
        '<div class="score-line"><span class="sl-k">재물 점수</span><span class="sl-v"><strong>' + s.wealth + '</strong>점 · ' + gradeOf(s.wealth) + '</span></div>' +
        '<p class="ch-lead">' + ctx.input.callName + '에게 재물은 일간이 직접 다루는 <strong>' + jaeInfo.h + ' ' + jaeInfo.ko + '(재성)</strong> 기운과 연결됩니다. 지장간까지 포함한 재성은 <strong>' + f1(jaeW) + '(' + f1(ctx.mr.weighted.pct[jaeElem]) + '%)</strong>이고, 그중 <strong>정재 ' + f1(jeongJae) + ' · 편재 ' + f1(pyeonJae) + '</strong>입니다. 정재는 꾸준한 월급·적금처럼 안정적인 재물, 편재는 사업·유동 자산·인복의 기운입니다.</p>' +
        '<h4>재물 구조 읽기</h4><p>' + jaePattern + '</p><p>' + jaeStrengthNote + '</p>' +
        '<h4>2027 정미년과 재물</h4><p>' + y27JaeRel + '</p>' +
        '<h4>2027년 재물의 창(窓)</h4><div class="three-months">' +
        wTop.map(function (m, i) { return '<div class="tm-card"><span class="tm-i">' + (i + 1) + '</span><strong>' + m.month + '월 · ' + m.pillarKo + '</strong><span class="tm-s">' + m.field.wealth + '점 · ' + m.stemTenGod + '/' + m.branchTenGod + '</span></div>'; }).join('') +
        '</div><p>재물 흐름이 가장 좋은 달은 <strong>' + wTop[0].month + '월(' + wTop[0].pillarKo + ' · ' + wTop[0].stemTenGod + '/' + wTop[0].branchTenGod + ')</strong>, 이어 <strong>' + wTop[1].month + '월</strong>과 <strong>' + wTop[2].month + '월</strong>입니다. 이 달들에는 연봉·단가 협의, 계약, 미수금 정리처럼 "값을 정하는 일"을 배치해 보세요. 반대로 <strong>' + wLow.month + '월(' + wLow.field.wealth + '점 · ' + wLow.stemTenGod + '/' + wLow.branchTenGod + ')</strong>에는 큰 지출과 확장을 미루고 고정비부터 점검하는 편이 좋습니다.</p>' +
        '<p>월별로 보면 월주 천간·지지의 십신이 재물 점수를 크게 좌우합니다. 재성·식상이 들어오는 달에는 값을 정하고 성과를 정리하고, 인성·비겁만 들어오는 달에는 배움과 동료에 쓰되 현금 유출을 잠그는 식으로 나누면 12개월 흐름이 안정됩니다.</p>' +
        '<h4>재물의 창 3개월 실행 목록</h4><ul class="dot-list">' +
        '<li><strong>' + wTop[0].month + '월(' + wTop[0].pillarKo + '):</strong> 단가표·견적서를 다시 쓰고, 미수금·정산 일정을 달력에 박아 두세요.</li>' +
        '<li><strong>' + wTop[1].month + '월(' + wTop[1].pillarKo + '):</strong> 계약·협상·성과급 협의처럼 “값을 정하는 대화”를 배치하세요.</li>' +
        '<li><strong>' + wTop[2].month + '월(' + wTop[2].pillarKo + '):</strong> 새 수입원을 하나만 시험하고, 수입의 10~20%를 먼저 떼어 두세요.</li>' +
        '<li><strong>' + wLow.month + '월(' + wLow.pillarKo + '):</strong> 구독·할부·충동 지출을 점검하고, 고정비를 10% 줄이는 목표를 세우세요.</li></ul>' +
        '<h4>2027년 재물 3원칙</h4><ol class="num-list">' +
        '<li><strong>' + wTop[0].month + '월에 값을 정하기.</strong> ' + wTop[0].month + '월 ' + wTop[0].pillarKo + '의 기운을 타고 협상·계약·단가 조정을 모아 두면 흐름이 자연스럽습니다.</li>' +
        '<li><strong>' + wLow.month + '월은 지키기.</strong> ' + wLow.month + '월에는 새 구독·할부·충동 지출을 멈추고, 나가는 돈의 목록을 먼저 적어 보세요.</li>' +
        '<li><strong>수입이 늘어난 달에도 먼저 떼어 두기.</strong> 당신에게 부족한 ' + saju.weakestKo + ' 기운을 채우는 습관으로, 수입의 10~20%는 들어온 날 바로 별도 계좌에 옮겨 두는 것이 좋습니다.</li>' +
        '</ol>' +
        '<p class="fine">이 내용은 전통 명리 관점의 참고이며, 특정 금융 상품·종목의 투자 권유나 자문이 아닙니다. 투자·계약 결정은 본인의 판단과 전문가의 도움을 받으세요.</p>'
    });

    /* ============ CH 07 — 연애·인연·귀인 ============ */
    var lTop = ctx.top.love, lLow = ctx.top.loveLow;
    var fi = ELEM_INFO[saju.yongElem];
    var spouseGroup = ctx.input.gender === 'male' ? '재성' : '관성';
    var spouseGods = ctx.input.gender === 'male' ? ['정재', '편재'] : ['정관', '편관'];
    var spouseW = mr.godW[spouseGods[0]] + mr.godW[spouseGods[1]];
    var spouseTxt = ctx.input.gender === 'male'
      ? '남성 사주에서 인연과 배우자는 재성(정재·편재)으로 읽습니다. 이 사주에는 정재 ' + f1(mr.godW['정재']) + ' · 편재 ' + f1(mr.godW['편재']) + ' — 합계 ' + f1(spouseW) + '입니다. ' + (spouseW >= 1.5 ? '인연의 기운이 두터워 관계를 현실적인 가정·생활로 이어 가려는 힘이 있습니다.' : '인연의 기운이 가벼운 편이라, 감정만으로 다가가기보다 생활의 리듬이 맞는 사람을 천천히 알아 가는 쪽이 잘 맞습니다.')
      : '여성 사주에서 인연과 배우자는 관성(정관·편관)으로 읽습니다. 이 사주에는 정관 ' + f1(mr.godW['정관']) + ' · 편관 ' + f1(mr.godW['편관']) + ' — 합계 ' + f1(spouseW) + '입니다. ' + (spouseW >= 1.5 ? '관성의 기운이 두터워 책임감 있고 반듯한 관계를 바라보는 힘이 있습니다.' : '관성의 기운이 가벼운 편이라, 관계에서 내 기준과 속도를 분명히 말해 주는 것이 중요합니다.');
    var ilji = ctx.pillars[2];
    var iljiHidden = ilji.hidden.map(function (h) { return h.hanja + '(' + h.tenGod + ' ' + f1(h.pct) + '%)'; }).join(', ');
    var iljiRel = dRel;
    var dohwa = mr.sinsal.natal.filter(function (x) { return x.key === '도화살' || x.key === '홍염살'; });
    var cheoneul = mr.sinsal.natal.filter(function (x) { return x.key === '천을귀인'; });
    var dohwaTxt = dohwa.length
      ? dohwa.map(function (x) { return x.name + ' ' + x.branchHanja + '(' + x.pillars.join('·') + ')'; }).join(', ') + '이 사주에 자리해 사람을 끄는 매력과 연애 감성이 있습니다.'
      : '원국에 도화살·홍염살이 두드러지지 않아, 화려한 인연보다 가까운 곳에서 천천히 쌓이는 인연이 더 잘 맞습니다.';
    var hitLove = mr.sinsal.hit2027.filter(function (x) { return x.key === '도화살' || x.key === '화개살'; });
    var hitLoveTxt = hitLove.length
      ? '2027년에는 ' + hitLove.map(function (x) { return x.name.replace('2027 ', '').replace(' 세운 도래', ' 도래'); }).join(', ') + '의 기운이 함께해 연애·인연의 온도가 오르는 달과 계절을 살펴볼 만합니다.'
      : '2027년 未와 직접 겹치는 도화·홍염의 발동은 크지 않아, 꾸준한 연락과 만남의 리듬이 인연을 지켜 줍니다.';

    ch.push({
      no: 7, id: 'ch-love', premium: false, title: '연애 · 인연 · 귀인',
      teaser: '연애 ' + s.love + '점 · ' + lTop[0].month + '·' + lTop[1].month + '월 인연의 문 · ' + (cheoneul.length ? '천을귀인 ' + cheoneul[0].branchHanja : '귀인의 결'),
      html:
        '<div class="score-line"><span class="sl-k">연애 점수</span><span class="sl-v"><strong>' + s.love + '</strong>점 · ' + gradeOf(s.love) + '</span></div>' +
        '<p class="ch-lead">연애운은 배우자성을 뜻하는 ' + GROUP_KO[spouseGroup] + '의 세기와, 배우자궁인 일지(日支) ' + ilji.branchHanja + '가 2027 未와 맺는 <strong>' + iljiRel.label + '</strong>으로 함께 읽습니다. 일지의 십신·지장간과 도화·홍염·천을귀인도 같이 봅니다.</p>' +
        '<h4>배우자성(配偶者星) 읽기</h4><p>' + spouseTxt + '</p>' +
        '<h4>배우자궁 — 일지 ' + ilji.branchHanja + '(' + ilji.branchTenGod + ')</h4>' +
        '<p>일지 ' + ilji.branchHanja + '에는 ' + iljiHidden + '이 숨어 있고, 일지 본기의 십신은 <strong>' + ilji.branchTenGod + '</strong>, 12운성은 ' + ilji.stage.name + '입니다. ' + ilji.stage.desc + '의 자리로, 가까운 관계에서 ' + (ilji.branchTenGod === '비견' || ilji.branchTenGod === '겁재' ? '친구처럼 편한 동반자를 원하면서도 주도권을 나누는 연습이 필요합니다.' : (ilji.branchTenGod === '정재' || ilji.branchTenGod === '편재' ? '현실적이고 생활력 있는 동반자와 잘 맞습니다.' : (ilji.branchTenGod === '정관' || ilji.branchTenGod === '편관' ? '책임감 있고 반듯한 동반자를 원합니다.' : (ilji.branchTenGod === '식신' || ilji.branchTenGod === '상관' ? '표현과 대화가 잘 통하는 동반자를 원합니다.' : '정서적 안정과 배움을 주는 동반자를 원합니다.')))) + '</p>' +
        '<p>2027 未와 일지 ' + ilji.branchHanja + '는 <strong>' + iljiRel.label + '</strong> — ' + iljiRel.desc + '의 관계입니다. ' + (iljiRel.tone >= 1 ? '일지가 합으로 묶여 가까운 관계가 안정되고 결혼·동거·소개에 힘이 실립니다.' : (iljiRel.tone <= -1 ? '일지에 충·형·해·원진이 걸려 가까운 관계일수록 감정의 온도차와 오해가 생기기 쉬우니, 추측 대신 말로 확인하는 습관이 중요합니다.' : '큰 파동 없이 평소의 관계 리듬이 이어집니다.')) + '</p>' +
        '<h4>도화·홍염·천을귀인</h4><p>' + dohwaTxt + ' ' + hitLoveTxt + '</p>' +
        '<h4>2027년 인연의 달</h4><p>인연의 기운이 가장 밝은 달은 <strong>' + lTop[0].month + '월(' + lTop[0].pillarKo + ' · ' + lTop[0].stemTenGod + '/' + lTop[0].branchTenGod + ')</strong>과 <strong>' + lTop[1].month + '월</strong>, 이어 <strong>' + lTop[2].month + '월</strong>입니다. 반대로 <strong>' + lLow.month + '월(' + lLow.field.love + '점)</strong>에는 사소한 서운함이 쌓이기 쉬우니 감정을 추측하지 말고 말로 확인하는 편이 좋습니다.</p>' +
        '<p><strong>솔로라면</strong> — ' + lTop[0].month + '월과 ' + lTop[1].month + '월에 ' + fi.direction + ' 쪽 모임·소개·취미 활동에서 인연이 닿기 쉽습니다. 먼저 다가가는 쪽이 유리합니다. <strong>연인이 있다면</strong> — ' + lLow.month + '월에 감정의 온도차가 생기지 않도록, 중요한 이야기는 낮 시간에 얼굴을 보고 나누세요.</p>' +
        '<h4>인연을 만드는 3가지 행동</h4><ol class="num-list">' +
        '<li><strong>' + lTop[0].month + '월·' + lTop[1].month + '월에는 약속을 미루지 마세요.</strong> 소개·모임·취미 수업처럼 얼굴을 보는 자리가 인연의 문을 엽니다.</li>' +
        '<li><strong>대화의 주제를 하나 정해 두세요.</strong> ' + fi.trait + '와 연결된 취미·배움 이야기는 첫 만남의 어색함을 줄여 줍니다.</li>' +
        '<li><strong>' + lLow.month + '월에는 서운함을 그날 안에 말로 확인하세요.</strong> 추측한 채로 두면 원진의 결이 커집니다.</li></ol>' +
        '<div class="callout"><span class="co-k">귀인(貴人)의 결</span><p>' + (cheoneul.length ? '사주에 <strong>천을귀인 ' + cheoneul.map(function (x) { return x.branchHanja + '(' + x.pillars.join('·') + ')'; }).join(', ') + '</strong>이 있어 악재 속에서도 도움을 주는 사람이 생기는 자리입니다. ' : '') + '2027년 당신에게 힘이 되는 사람은 <strong>' + fi.h + ' ' + fi.ko + '</strong> 기질 — ' + fi.trait + '의 성격을 가진 사람입니다. ' + fi.direction + ' 방향, ' + fi.time + '에 인연이 닿기 쉬우며, ' + fi.colorName + ' 계열 소품이 대화의 문을 열어 줍니다. ' + ctx.year2027ElemNote + '</p></div>'
    });

    /* ============ CH 08 — 직장·커리어 ============ */
    var kTop = ctx.top.work, kLow = ctx.top.workLow;
    var gwanW = ctx.saju.weights[gwanElem], inW = ctx.saju.weights[inElem];
    var jeongGwan = mr.godW['정관'], pyeonGwan = mr.godW['편관'];
    var stageCount = {};
    ctx.pillars.forEach(function (p) { stageCount[p.stage.name] = (stageCount[p.stage.name] || 0) + 1; });
    var geonrokPillars = ctx.pillars.filter(function (p) { return p.stage.name === '건록' || p.stage.name === '제왕' || p.stage.name === '관대'; });
    var guaninTxt;
    if (gwanW >= 0.8 && inW >= 0.8) guaninTxt = '관성 ' + f1(gwanW) + '과 인성 ' + f1(inW) + '이 고르게 받쳐 주는 <strong>관인상생</strong>의 결입니다. 윗사람의 기대를 배움과 문서로 받아내어 공식적인 평가에서 결과를 내기 좋은 구조입니다. 자격·교육에 시간을 투자하면 그것이 곧 승진·직책으로 이어집니다.';
    else if (gwanW >= 0.8 && inW < 0.8) guaninTxt = '관성 ' + f1(gwanW) + '에 비해 인성 ' + f1(inW) + '이 가벼워, 책임과 압박은 먼저 느끼는데 그것을 받쳐 줄 배움·문서·휴식이 부족합니다. 일을 줄이기보다 내 편의 기준서·매뉴얼을 직접 만드는 것이 부담을 줄이는 방법입니다.';
    else if (gwanW < 0.8 && inW >= 0.8) guaninTxt = '관성 ' + f1(gwanW) + '보다 인성 ' + f1(inW) + '이 두터워, 정해진 직책보다 전문성·자격·배경지식으로 인정받기 쉬운 구조입니다. 발표보다 문서·연구·컨설팅처럼 실력이 남는 일에서 강점이 드러납니다.';
    else guaninTxt = '관성과 인성이 모두 가벼우면 조직의 틀에 기대기보다 내가 만든 방식으로 일할 때 성과가 납니다. 다만 윗사람과의 소통을 정기적으로 남겨 두어야 오해를 줄일 수 있습니다.';
    var careerKey;
    if (relF === '관성' || relE === '관성') careerKey = '관성의 기운이 들어오는 해입니다. 승진·평가·자격처럼 공식적인 자리에서 결과가 나기 쉬운 대신, 책임의 부담도 커집니다. 해야 할 일을 문서로 남겨 책임의 범위를 분명히 하는 것이 핵심입니다.';
    else if (relF === '식상' || relE === '식상') careerKey = '식상의 기운이 들어오는 해입니다. 기획·발표·콘텐츠처럼 내 생각을 밖으로 드러내는 일에서 좋은 평가가 옵니다. 다만 말이 앞서지 않도록, 제안에는 숫자와 일정을 붙여 주세요.';
    else if (relF === '재성' || relE === '재성') careerKey = '재성의 기운이 들어오는 해입니다. 성과가 눈에 보이는 결과로 이어지기 쉽고, 성과급·단가·계약처럼 "값"을 정하는 자리가 생깁니다. 결과를 기록으로 남기는 습관이 다음 기회를 부릅니다.';
    else if (relF === '인성' || relE === '인성') careerKey = '인성의 기운이 들어오는 해입니다. 자격증·교육·문서 작업처럼 실력을 쌓는 일에 힘이 실립니다. 배운 것을 업무에 바로 적용해 성과로 보여 주는 것이 중요합니다.';
    else careerKey = '비화의 기운이 들어오는 해입니다. 함께 일하는 동료·동업의 힘이 커지기 쉽고, 내 주장만 앞세우면 마찰이 생길 수 있습니다. 역할을 나누고 기록으로 남기세요.';

    ch.push({
      no: 8, id: 'ch-work', premium: false, title: '직장 · 이직 · 커리어',
      teaser: '직장 ' + s.work + '점 · 관성 ' + f1(gwanW) + '·인성 ' + f1(inW) + ' · ' + kTop[0].month + '·' + kTop[1].month + '월 제안·이직 적기',
      html:
        '<div class="score-line"><span class="sl-k">직장 점수</span><span class="sl-v"><strong>' + s.work + '</strong>점 · ' + gradeOf(s.work) + '</span></div>' +
        '<p class="ch-lead">직장운은 나를 규율하는 관성(官星)과 나를 채워 주는 인성(印星), 그리고 12운성의 자리로 읽습니다. 이 사주의 관성은 <strong>' + ELEM_H[gwanElem] + ' ' + ELEM_KO[gwanElem] + '</strong> 기운으로 가중치 <strong>' + f1(gwanW) + '(' + f1(ctx.mr.weighted.pct[gwanElem]) + '%)</strong>, 그중 정관 ' + f1(jeongGwan) + ' · 편관 ' + f1(pyeonGwan) + '입니다. 인성은 <strong>' + ELEM_H[inElem] + ' ' + ELEM_KO[inElem] + '</strong> ' + f1(inW) + '입니다.</p>' +
        '<p>' + (gwanW >= 1.5 ? '관성이 두터워 조직 안에서 책임과 역할을 맡기 쉬운 사주입니다. ' : (gwanW < 0.6 ? '관성이 가벼워 정해진 틀보다 내 방식이 통하는 일에서 힘을 내기 쉽습니다. ' : '관성이 고르게 자리해 조직과 개인의 균형을 잡기 좋은 사주입니다. ')) +
        (inW >= 1.5 ? '인성이 받쳐 주어 자격·학습·문서로 실력을 쌓는 데 강합니다.' : '인성이 가벼워 배움을 실무에 바로 연결하는 자기주도 학습이 효과적입니다.') + '</p>' +
        '<h4>12운성으로 본 일의 자리</h4><p>' + ctx.pillars.map(function (p) { return p.label + ' ' + p.branchHanja + ' ' + p.stage.name; }).join(' · ') + '. ' +
        (geonrokPillars.length ? geonrokPillars.map(function (p) { return p.label + '이 ' + p.stage.name + ' — ' + STAGE_PALACE_NOTE[p.stage.name]; }).join(' ') : '건록·제왕은 아니어도, 각 주의 12운성을 보면 어느 시기·자리에서 힘이 실리는지 알 수 있습니다.') + '</p>' +
        '<h4>관성과 인성의 균형 — 관인상생(官印相生)</h4>' +
        '<p>' + guaninTxt + '</p>' +
        '<h4>십신으로 본 직장 내 역할</h4>' +
        '<p>이 사주에서 가장 두터운 십신은 <strong>' + topGods.map(function (x) { return x.g + '(' + f1(x.w) + ')'; }).join(', ') + '</strong>입니다. ' +
        topGods.slice(0, 2).map(function (x) { return josaEun(x.g) + ' ' + ({ '비견': '동료·경쟁 속에서 내 몫을 지키는 역할', '겁재': '추진과 승부가 필요한 자리', '식신': '기획·생산·교육처럼 결과물을 만들어 내는 자리', '상관': '발표·콘텐츠·개선처럼 개성이 드러나는 자리', '편재': '사업·영업·거래처럼 흐름을 다루는 자리', '정재': '재무·관리·정산처럼 꾸준함이 필요한 자리', '편관': '강한 추진과 권한이 필요한 자리', '정관': '직책·평가·공식 자리', '편인': '전문·직관·연구가 필요한 자리', '정인': '배움·자격·문서가 중요한 자리' }[x.g]) + '에 강점을 보입니다'; }).join('. ') + '. ' +
        '반대로 ' + godRank[godRank.length - 1].g + '(' + f1(godRank[godRank.length - 1].w) + ')의 영역은 약하니, 그 일을 맡게 될 때는 일정을 평소보다 1.5배 넉넉히 잡아 두세요.</p>' +
        '<h4>이직·역할 확대를 준비한다면</h4><ol class="num-list">' +
        '<li><strong>성과 1장을 먼저 만드세요.</strong> 지금 회사에서 끝낸 일을 숫자·기간과 함께 한 장으로 정리하면 ' + kTop[0].month + '월 면접·제안에서 근거가 됩니다.</li>' +
        '<li><strong>포트폴리오는 3장 이내로 좁히세요.</strong> 미완성 작업보다 완료된 결과물 2~3개가 평가에 유리합니다.</li>' +
        '<li><strong>이직 사유를 숫자로 말하세요.</strong> 감정 대신 기간·성장·조건처럼 비교해야 할 기준으로 설명하면 협상력이 올라갑니다.</li>' +
        '<li><strong>계약·연봉은 ' + kTop[0].month + '월과 ' + kTop[1].month + '월에 정하세요.</strong> 제안을 먼저 받고 하루를 두고 답해도 늦지 않습니다.</li>' +
        '</ol>' +
        '<h4>2027년 커리어 키워드</h4><p>' + careerKey + '</p>' +
        '<p>직장 흐름이 가장 좋은 달은 <strong>' + kTop[0].month + '월(' + kTop[0].pillarKo + ' · ' + kTop[0].stemTenGod + '/' + kTop[0].branchTenGod + ')</strong>, <strong>' + kTop[1].month + '월</strong>, <strong>' + kTop[2].month + '월</strong>입니다. 이직·부서 이동·역할 확대를 생각하고 있다면 서류와 포트폴리오는 그 전달에 끝내 두고, ' + kTop[0].month + '월에 면접·제안을 배치하는 편이 좋습니다.</p>' +
        '<p><strong>피할 달:</strong> ' + kLow.month + '월(' + kLow.field.work + '점 · ' + kLow.stemTenGod + '/' + kLow.branchTenGod + ')</strong>에는 사직·계약 해지·감정적인 상사 응대를 미루고, ' + kTop[0].month + '월에 다시 움직이는 편이 안전합니다.</p>' +
        '<div class="callout"><span class="co-k">2027년 대운과 커리어</span><p>' + (daeunCur ? '2027년 ' + (tr27 ? tr27.month + '월경 ' + daeunCur.hanja + ' 대운으로의 전환기를 지나며, ' : '대운 ' + daeunCur.hanja + '(' + daeunCur.stemTenGod + '·' + daeunCur.branchTenGod + ')이 이어지며, ') + '대운의 십신 ' + daeunCur.stemTenGod + '·' + daeunCur.branchTenGod + '이 커리어의 결을 만듭니다. 대운에서 ' + daeunCur.stemTenGod + '은 ' + GROUP_MEAN[M.TEN_GOD_INFO[daeunCur.stemTenGod].group] + '의 결로, 이 10년의 일이 어떤 방향으로 쌓여야 하는지 보여 줍니다.' : '첫 대운 전이므로 월주 ' + ctx.pillars[1].hanja + '의 기운을 바탕으로 기본기를 다지는 시기입니다.') + '</p></div>'
    });

    /* ============ CH 09 — 건강·멘탈 ============ */
    var hTop = ctx.top.health, hLow = ctx.top.healthLow;
    var strongInfo = ELEM_INFO[saju.strongest], weakInfo = ELEM_INFO[saju.weakest];
    var elemBody = ['눈·힘줄·간과 스트레스성 긴장', '심장·혈액순환·수면의 온도', '소화·체중·근육의 밀도', '호흡기·피부·건조함', '신장·요통·수분 대사'];
    var weakStagePillars = ctx.pillars.filter(function (p) { return ['병', '사', '묘', '절'].indexOf(p.stage.name) >= 0; });
    ch.push({
      no: 9, id: 'ch-health', premium: false, title: '건강 · 멘탈 케어',
      teaser: '건강 ' + s.health + '점 · 과다 ' + saju.strongestKo + ' ' + f1(saju.pct[saju.strongest]) + '% · 부족 ' + saju.weakestKo + ' ' + f1(saju.pct[saju.weakest]) + '% · ' + hLow.month + '월 관리 주의',
      html:
        '<div class="score-line"><span class="sl-k">건강 점수</span><span class="sl-v"><strong>' + s.health + '</strong>점 · ' + gradeOf(s.health) + '</span></div>' +
        '<p class="ch-lead">건강운은 지장간까지 반영한 오행의 균형도(' + saju.balance + '점)와 가장 많은 기운·가장 적은 기운, 그리고 12운성의 자리로 읽습니다. 사주에서 가장 많은 기운은 <strong>' + strongInfo.h + ' ' + strongInfo.ko + ' · 가중치 ' + f1(saju.weights[saju.strongest]) + '(' + f1(saju.pct[saju.strongest]) + '%)</strong>, 가장 적은 기운은 <strong>' + weakInfo.h + ' ' + weakInfo.ko + ' · ' + f1(saju.weights[saju.weakest]) + '(' + f1(saju.pct[saju.weakest]) + '%)</strong>입니다.</p>' +
        '<h4>과다한 오행과 부족한 오행</h4>' +
        '<p>전통 오행 관점에서 ' + strongInfo.ko + ' 기운은 ' + elemBody[saju.strongest] + '과 묶여 설명됩니다. ' + strongInfo.ko + ' 기운이 ' + f1(saju.pct[saju.strongest]) + '%로 두터우면 이 영역에 부담이 몰리거나 과하게 쓰이기 쉬워, ' + (saju.strongest === 0 ? '스트레칭과 쉬는 호흡으로 긴장을 풀어 주는 것' : saju.strongest === 1 ? '수면 시간을 고정하고 열기를 식히는 것' : saju.strongest === 2 ? '규칙적인 식사와 걷기로 소화 리듬을 맞추는 것' : saju.strongest === 3 ? '실내 습도와 보습, 호흡을 고르는 유산소' : '수분 섭취와 허리·하체를 풀어 주는 움직임') + '이 균형에 도움이 됩니다.</p>' +
        '<p>반대로 ' + weakInfo.ko + ' 기운(' + f1(saju.pct[saju.weakest]) + '%)은 ' + elemBody[saju.weakest] + '과 묶이며, 컨디션이 흔들릴 때 이 부분을 먼저 살펴보라는 신호로 읽습니다. 부족한 기운을 채우는 가장 간단한 방법은 아래 10장의 행운 포인트를 일상에 하나씩 두는 것입니다.</p>' +
        '<h4>12운성으로 본 컨디션 자리</h4><p>' + ctx.pillars.map(function (p) { return p.label + ' ' + p.branchHanja + '는 ' + p.stage.name + '(' + p.stage.hanja + ')'; }).join(', ') + '입니다. ' +
        (weakStagePillars.length ? weakStagePillars.map(function (p) { return p.label + '의 ' + p.stage.name + '은 ' + STAGE_PALACE_NOTE[p.stage.name]; }).join(' ') + ' 일정이 몰리는 달일수록 잠드는 시각을 먼저 지키세요.' : '병·사·묘·절에 놓인 주가 크지 않아, 기본 루틴만 지켜도 컨디션 회복이 빠른 편입니다.') + '</p>' +
        '<h4>2027년 컨디션 흐름</h4><p>2027 세운 未는 일간에게 ' + josaEuro(y27.branchTenGod) + ' 작용하고, 세운의 12운성은 ' + y27.stage.name + '(' + y27.stage.hanja + ')입니다. ' +
        (y27.stage.tone < 0 ? '세운의 12운성이 ' + josaRa(y27.stage.name) + ' 체력이 떨어지기 쉬운 달에는 일정을 조금 비워 두는 편이 좋습니다. ' : '세운의 12운성이 ' + josaRa(y27.stage.name) + ' 기운을 회복하기에 무난한 편입니다. ') +
        '가장 컨디션 흐름이 좋은 달은 <strong>' + hTop[0].month + '월(' + hTop[0].field.health + '점)</strong>과 <strong>' + hTop[1].month + '월(' + hTop[1].field.health + '점)</strong>, 신경 써야 할 달은 <strong>' + hLow.month + '월(' + hLow.field.health + '점 · ' + hLow.stemTenGod + '/' + hLow.branchTenGod + ')</strong>입니다. ' + hLow.month + '월에는 일정을 10% 비워 두고 수면 시간을 먼저 지키세요.</p>' +
        '<h4>2027년 멘탈·체력 3가지 습관</h4><ol class="num-list">' +
        '<li><strong>수면 시간을 고정하기.</strong> ' + hLow.month + '월처럼 일정이 몰리는 달일수록 잠드는 시각을 먼저 지키세요.</li>' +
        '<li><strong>' + weakInfo.ko + ' 기운을 채우는 움직임.</strong> ' + (saju.weakest === 0 ? '산책·스트레칭처럼 몸을 늘여 주는 가벼운 운동' : saju.weakest === 1 ? '햇빛을 쬐는 낮 산책과 짧은 유산소' : saju.weakest === 2 ? '규칙적인 식사와 걷기' : saju.weakest === 3 ? '호흡을 고르는 유산소와 실내 습도 관리' : '물을 자주 마시고 허리·하체를 풀어 주는 스트레칭') + '을 주 3회, 20분씩.</li>' +
        '<li><strong>한 달에 한 번은 비우는 주말.</strong> ' + hTop[0].month + '월과 ' + hTop[1].month + '월에 새 루틴을 시작하면 오래갑니다.</li>' +
        '</ol>' +
        '<p class="fine">이 내용은 전통 오행 관점의 참고이며 의학적 진단이나 의료 행위를 대신하지 않습니다. 증상이 있으면 의료 전문가와 상담하세요.</p>'
    });

    /* ============ CH 10 — 행운 + 체크리스트 ============ */
    var luck = ctx.luck;
    var huiInfo = ELEM_INFO[luck.huiElem];
    var checklist = [
      '새해 목표는 3개 이하로 추리기 — 1월 첫째 주에 2시간만 써서 정리',
      best[0].month + '월: 가장 중요한 결정·계약·제안을 이 달에 배치하기',
      best[1].month + '월: 새 시도·새 인연·새 학습을 꺼내 보기',
      ca.month + '월: 큰 지출·계약·감정적 결정은 보름 뒤로 미루기',
      wTop[0].month + '월: 수입·지출을 결산하고 값 협상 타이밍 잡기',
      kTop[0].month + '월: 이직·직무 제안서와 포트폴리오 손보기',
      lTop[0].month + '월: 소개·모임·약속에 얼굴 내비치기',
      hTop[0].month + '월: 수면·운동 루틴을 새로 고정하기',
      (tr27 ? tr27.month + '월: ' + (tr27.from ? tr27.from.hanja + '→' : '') + tr27.d.hanja + ' 대운 전환 — 그전에 진행 중인 일의 매듭을 정리하기' : '분기마다 한 번: 대운의 십신에 맞게 목표를 점검하기'),
      '매달 마지막 주: 다음 달 꼭 해야 할 일 3가지만 달력에 표시',
      '용신 ' + luck.colorName + ' 소품 1개를 책상이나 가방에 두기 (희신 ' + huiInfo.colorName + ' 함께)',
      '12월: 한 해 결산 노트 1장 쓰고 2028년 예산·일정 준비'
    ];
    ch.push({
      no: 10, id: 'ch-luck', premium: false, title: '행운의 색·숫자·방위 & 액션 체크리스트',
      teaser: '용신 ' + ELEM_H[luck.elem] + ' ' + ELEM_KO[luck.elem] + ' 기반 행운 포인트 5 + 체크리스트 12',
      html:
        '<p class="ch-lead">행운 포인트는 막연한 감이 아니라 <strong>용신 ' + ELEM_H[luck.elem] + ' ' + ELEM_KO[luck.elem] + '(' + REL_KO[luck.yongRel] + ')</strong>과 희신 ' + ELEM_H[luck.huiElem] + ' ' + ELEM_KO[luck.huiElem] + '을 기준으로 정했습니다. ' + luck.basis + ' 조후 보정은 ' + (luck.johuKo ? '<strong>' + luck.johuKo + '</strong> 기운입니다.' : '크지 않습니다.') + '</p>' +
        '<div class="luck-grid">' +
        '<div class="luck-card"><span class="lk-k">행운의 색</span><span class="lk-swatch" style="background:' + luck.colorHex + '"></span><strong>' + luck.colorName + '</strong><span class="lk-h">' + luck.colorHex + ' · 희신 ' + huiInfo.colorName + '</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 숫자</span><strong>' + luck.number + '</strong><span class="lk-h">' + ELEM_H[luck.elem] + ' ' + ELEM_KO[luck.elem] + ' 기운</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 방위</span><strong>' + luck.direction + '</strong><span class="lk-h">책상·자리 배치 참고</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 시간</span><strong>' + luck.time + '</strong><span class="lk-h">중요한 일정 참고</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 아이템</span><strong>' + luck.item + '</strong><span class="lk-h">' + luck.basis + '</span></div>' +
        '</div>' +
        '<h4>왜 이 색·방위인가</h4><p>' + ELEM_H[luck.elem] + ' ' + ELEM_KO[luck.elem] + ' 기운은 ' + ELEM_INFO[luck.elem].trait + '의 결을 가진 오행으로, 계절로는 ' + ELEM_INFO[luck.elem].season + ', 색은 ' + luck.colorName + ', 방위는 ' + luck.direction + ', 숫자는 ' + luck.number + '에 대응합니다. 옷·소품·노트 표지처럼 매일 눈에 닿는 곳에 한 가지씩 두면 좋습니다. 반대로 기신 ' + ELEM_H[luck.giElem] + ' ' + ELEM_KO[luck.giElem] + ' 기운이 과해지지 않도록 ' + ELEM_INFO[luck.giElem].colorName + ' 계열은 포인트 정도로만 쓰세요.</p>' +
        '<h4>행운 포인트를 쓰는 법</h4><ul class="dot-list">' +
        '<li><strong>색 —</strong> ' + luck.colorName + ' 계열 소품 하나(노트·가방·목도리 등)를 책상이나 가방에 두고, ' + luck.item + '처럼 매일 눈에 닿는 곳에 놓으세요.</li>' +
        '<li><strong>숫자 —</strong> ' + luck.number + '은 일정 잡기·좌석 번호 같은 가벼운 선택에만 참고로 쓰세요. 결과를 좌우하는 조건이 아닙니다.</li>' +
        '<li><strong>방위·시간 —</strong> ' + luck.direction + ' 쪽 자리, 또는 ' + luck.time + '의 중요한 약속을 의식해 보세요.</li></ul>' +
        '<h4>2027년 액션 체크리스트</h4><ul class="check-list">' + checklist.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>' +
        '<p class="fine">행운 포인트는 오행의 부족·과다를 바탕으로 한 상징 조언입니다. 결과를 단정하지 않습니다.</p>'
    });

    /* ============ CH 11 (프리미엄) — 평생 사주 오행 심층 ============ */
    var extraElem = saju.strongest, lackElem = saju.weakest;
    var topGodLines = topGods.map(function (x) {
      var gi = M.TEN_GOD_INFO[x.g];
      return '<li><strong>' + x.g + '(' + gi.h + ' · ' + gi.group + ') ' + f1(x.w) + '</strong> — ' + gi.desc + ' 이 사주의 ' + x.g + '은(는) ' + (x.w >= 2.5 ? '매우 두터워 성향의 중심축이 됩니다.' : (x.w >= 1.2 ? '고르게 자리해 일상에서 자주 쓰이는 힘입니다.' : '가볍게 자리해 의식적으로 쓸 때 빛을 봅니다.')) + '</li>';
    }).join('');
    var daeunRows = mr.daeun.list.map(function (x) {
      var isNow = daeunCur && x.k === daeunCur.k;
      return '<tr class="' + (isNow ? 'row-best' : '') + '"><td>' + x.k + '번</td><td>' + x.startAge + '~' + x.endAge + '세</td><td>' + x.hanja + ' <small>' + x.pillarKo + '</small></td><td>' + x.stemTenGod + ' · ' + x.branchTenGod + '</td><td>' + x.stage + '</td><td>' + daeunKeyword(x) + '</td></tr>';
    }).join('');
    function daeunKeyword(x) {
      var g = M.TEN_GOD_INFO[x.stemTenGod].group;
      var base = { '비겁': '자립·동료·경쟁', '식상': '표현·생산·창작', '재성': '재물·성과·현실', '관성': '책임·명예·조직', '인성': '배움·자격·문서' }[g];
      return base + ' / ' + x.stage;
    }
    var futureDaeun = mr.daeun.list.filter(function (x) { return !daeunCur || x.k >= daeunCur.k; }).slice(0, 4);
    var futureTxt = futureDaeun.map(function (x) {
      return '<div class="phase"><span class="ph-tag">' + x.startAge + '세</span><p><strong>' + x.hanja + '(' + x.stemTenGod + '·' + x.branchTenGod + ' / 12운성 ' + x.stage + ')</strong> — ' + M.DAEUN_STAGE_NOTE[x.stage] + ' 10년입니다. ' + daeunKeyword(x) + '의 결로, 이 시기의 핵심 과제는 ' + ({ '비겁': '내 몫과 동료의 경계를 세우기', '식상': '만든 것을 밖으로 꺼내 평가받기', '재성': '성과를 값으로 바꾸고 관리하기', '관성': '책임의 범위를 정하고 공식 자리를 잡기', '인성': '배움과 자격으로 기반을 다지기' }[M.TEN_GOD_INFO[x.stemTenGod].group]) + '입니다.</p></div>';
    }).join('');

    ch.push({
      no: 11, id: 'ch-premium-saju', premium: true, title: '평생 사주 오행 심층 & 10년 대운 전체',
      teaser: '일간의 결 · 십신 구조 · 통근/공망 · 10개 대운 표 · 앞으로의 4개 대운',
      html:
        '<p class="ch-lead">이 장은 2027년을 벗어나 타고난 사주 구조 자체를 읽습니다. 일간 <strong>' + saju.dayStemHanja + ' ' + saju.dayStemKo + '(' + saju.dayElemKo + ')</strong> — ' + saju.dayMasterImg + '의 결을 중심으로 십신 구조·통근·신살을 정리하고, 10개 대운의 흐름까지 펼쳐 보입니다.</p>' +
        '<h4>일간의 결 — ' + saju.dayMasterImg + '</h4><ul class="dot-list">' + saju.dayMasterTraits.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><p>' + saju.dayMasterCaution + '</p>' +
        '<h4>십신 구조 심층 — 가장 강한 세 십신</h4><ul class="dot-list">' + topGodLines + '</ul>' +
        '<p>' + (zeroGods.length ? '반면 ' + zeroGods.join('·') + '은(는) 지장간에도 드러나지 않습니다. 이 십신이 뜻하는 영역 — ' + zeroGods.map(function (g) { return M.TEN_GOD_INFO[g].short; }).join(', ') + ' — 은 타고난 힘이라기보다 살면서 의식적으로 길러야 하는 영역입니다.' : '십신이 모두 자리해 어느 역할이든 필요할 때 꺼내 쓸 수 있는 사주입니다.') + '</p>' +
        '<h4>통근(通根) — 일간이 뿌리내린 자리</h4><p>' + rootsTxt + '</p>' +
        '<h4>신살·공망 심층</h4><p>' + sinsalNatalTxt + '</p><p>공망은 <strong>' + mr.sinsal.emptyBranches.map(function (b) { return BRANCHES_H[b]; }).join('·') + '</strong>. ' + (mr.sinsal.emptyBranches.some(function (b) { return ctx.pillars.some(function (p) { return p.branch === b; }); }) ? '원국에 공망 지지가 들어 있어, 그 자리의 일은 힘이 덜 실리거나 예상 밖의 방향으로 흐르기 쉽습니다. 공망을 아쉬워하기보다 남는 것에 집중하는 것이 좋습니다.' : '원국 지지에는 공망이 없어, 공망의 영향은 상대적으로 약합니다.') + '</p>' +
        '<h4>10년 대운 전체 — ' + mr.daeun.direction + ' · 대운수 ' + mr.daeun.startLabel + '</h4>' +
        '<div class="cal-wrap"><table class="cal-table"><thead><tr><th scope="col">순서</th><th scope="col">나이(만)</th><th scope="col">간지</th><th scope="col">십신</th><th scope="col">12운성</th><th scope="col">키워드</th></tr></thead><tbody>' + daeunRows + '</tbody></table></div>' +
        '<h4>앞으로의 대운 흐름</h4>' + futureTxt +
        '<h4>많은 기운과 부족한 기운</h4>' +
        '<p><strong>많은 기운 — ' + ELEM_H[extraElem] + ' ' + ELEM_KO[extraElem] + ' (' + f1(saju.weights[extraElem]) + ' · ' + f1(saju.pct[extraElem]) + '%)</strong> ' + ELEM_H[extraElem] + ' ' + ELEM_KO[extraElem] + '의 기운이 강하게 자리하면 ' + ELEM_INFO[extraElem].trait + ' 쪽 성향이 장점으로 드러나지만, 같은 방향으로만 밀어붙이면 지치기 쉽습니다. 일할 때는 성과를 기록으로 남기고, 관계에서는 상대의 속도를 한 번 더 물어보는 습관이 과다한 기운을 다스립니다.</p>' +
        '<p><strong>부족한 기운 — ' + ELEM_H[lackElem] + ' ' + ELEM_KO[lackElem] + ' (' + f1(saju.weights[lackElem]) + ' · ' + f1(saju.pct[lackElem]) + '%)</strong> ' + ELEM_H[lackElem] + ' ' + ELEM_KO[lackElem] + '의 기운은 타고난 약점이라기보다, 의식적으로 채워 줄 때 균형이 완성되는 영역입니다. 부족한 기운과 같은 결의 사람·공간·습관을 가까이 두는 것이 가장 현실적인 보완법입니다. ' + ELEM_INFO[lackElem].direction + '을 향한 자리, ' + ELEM_INFO[lackElem].colorName + ' 색, ' + ELEM_INFO[lackElem].time + '에 중요한 약속을 두는 것을 시도해 보세요.</p>' +
        '<div class="two-col"><div><span class="tc-k">타고난 강점</span><p>' + saju.dayMasterTraits[0] + '은 오래 유지되는 힘입니다. 어려운 시기에 결국 이 강점으로 다시 일어섭니다.</p></div><div><span class="tc-k">보완점</span><p>' + saju.dayMasterCaution + '</p></div></div>'
    });

    /* ============ CH 12 (프리미엄) — 월별 액션 캘린더 & 2028 ============ */
    var calRows = ctx.months.map(function (m) {
      var d = MONTH_DO[m.sRel];
      var tag = m.isBest ? '★ 최적기' : (m.isCaution ? '▲ 조심' : (m.score >= 70 ? '○ 무난' : '– 정비'));
      return '<tr class="' + (m.isBest ? 'row-best' : '') + (m.isCaution ? ' row-caution' : '') + '"><td>' + m.month + '월</td><td>' + m.pillarHanja + ' ' + m.pillarKo + '</td><td>' + m.stemTenGod + ' / ' + m.branchTenGod + '</td><td>' + m.stage + '</td><td>' + m.score + '점</td><td>' + tag + '</td><td>' + d.do + '</td></tr>';
    }).join('');
    // 2028 戊申 (무신)
    var y28 = M.pillarDetail(4, 8, dayStem);
    var rel28 = ctx.pillars.map(function (p) {
      var rs = M.relationSummary(p.branch, 8);
      return p.label + ' ' + p.branchHanja + ' ↔ 申: ' + rs.label;
    }).join(' · ');
    var rel28Tone = ctx.pillars.reduce(function (s, p) { return s + M.relationSummary(p.branch, 8).tone; }, 0);
    ch.push({
      no: 12, id: 'ch-calendar', premium: true, title: '월별 액션 캘린더 & 2028 미리보기',
      teaser: '한눈에 보는 12개월 실행표 · 2028 戊申년 십신·12운성·합충 · 인쇄용 PDF 안내',
      html:
        '<p class="ch-lead">2027년 12개월을 한 표로 정리했습니다. 각 달의 간지·십신·12운성·점수와 실행 항목을 담았으니, 인쇄하거나 PDF로 저장해 책상 위에 두고 월초마다 확인하기 좋습니다.</p>' +
        '<div class="cal-wrap"><table class="cal-table cal-table-wide"><thead><tr><th>월</th><th>간지</th><th>십신</th><th>12운성</th><th>점수</th><th>구분</th><th>이 달의 실행</th></tr></thead><tbody>' + calRows + '</tbody></table></div>' +
        '<h4>2028 戊申(무신)년 미리보기</h4>' +
        '<p>2028년은 천간 <strong>戊(토)</strong>와 지지 <strong>申(금)</strong>이 만난 해입니다. 당신의 일간 ' + saju.dayStemHanja + '에게 戊는 <strong>' + y28.stemTenGod + '(' + M.TEN_GOD_INFO[y28.stemTenGod].h + ')</strong>, 申은 <strong>' + y28.branchTenGod + '(' + M.TEN_GOD_INFO[y28.branchTenGod].h + ')</strong>으로 들어오고, 12운성은 <strong>' + y28.stage.name + '(' + y28.stage.hanja + ')</strong>입니다.</p>' +
        '<p>' + y28.stemTenGod + '의 기운은 ' + M.TEN_GOD_INFO[y28.stemTenGod].desc + ' 2028년에는 2027년에 쌓은 ' + ctx.keywords[0] + '의 결을 ' + M.TEN_GOD_INFO[y28.stemTenGod].short + '의 방식으로 바꿔 쓰는 해가 됩니다. 원국 지지와의 관계는 ' + rel28 + ' — 전체적으로 ' + (rel28Tone > 0.5 ? '합의 기운이 우세해 사람과 일이 붙기 쉽습니다.' : (rel28Tone < -0.5 ? '충·형의 기운이 섞여 변동을 염두에 둔 계획이 필요합니다.' : '무난한 흐름으로 평소 리듬을 이어 가기 좋습니다.')) + '</p>' +
        '<p>2027년 12월에 한 해 결산을 해 두면 2028년의 전환을 훨씬 수월하게 맞이할 수 있습니다. 특히 ' + best[0].month + '월·' + best[1].month + '월에 배치한 일의 결과를 기록으로 남겨 두세요.</p>' +
        '<h4>인쇄용 PDF 소장</h4><p>이 리포트는 브라우저 인쇄 기능으로 PDF로 저장할 수 있습니다. 아래 버튼을 누르면 인쇄용 레이아웃이 열리고, ' + (ctx.input.name ? ctx.input.name : '당신') + '님의 2027 리포트 전체를 24쪽 분량의 소장본으로 만들 수 있습니다.</p>' +
        '<p class="fine">2028 미리보기는 戊申년의 간지와 일간·원국 지지 관계를 기준으로 계산한 간이 해설입니다.</p>'
    });

    return ch;
  }

  /* ============================================================
   * 9. 무료 2장 · 오행 바
   * ============================================================ */
  function elemBarHtml(pct, idx, small) {
    var info = ELEM_INFO[idx];
    var w = pct <= 0 ? 0 : Math.max(3, Math.round(pct * 3));
    return '<div class="el-bar' + (small ? ' el-bar-sm' : '') + '">' +
      '<span class="el-name">' + info.h + ' ' + info.ko + '</span>' +
      '<span class="el-track"><span class="el-fill" style="width:' + Math.min(100, w) + '%;background:' + info.colorHex + '"></span></span>' +
      '<span class="el-val">' + pct + '%</span></div>';
  }

  /* ============================================================
   * 10. 공개 API
   * ============================================================ */
  global.FortuneEngine = {
    analyze: analyze,
    lunarToSolar: lunarToSolar,
    isValidLunar: isValidLunar,
    blocks: {
      manseTableHtml: manseTableHtml,
      yongshinHtml: yongshinHtml,
      daeunHtml: daeunHtml,
      sinsalHtml: sinsalHtml,
      monthManseryeHtml: monthManseryeHtml,
      elemBarHtml: elemBarHtml
    },
    _internals: {
      jdn: jdn, yearPillar: function (y, m, d) { return M.yearPillar(y, m, d, 12); },
      monthPillar: function (y, m, d) { return M.monthPillar(y, m, d, 12); },
      dayPillar: M.dayPillar, hourPillar: M.hourPillar,
      branchRelation: branchRelation, relKey: function (dayElem, otherElem) { return relGroupKey(dayElem, otherElem); },
      lunarAbsDays: lunarAbsDays, solarAbsDays: solarAbsDays, lunarMonthDays: lunarMonthDays, lunarYearDays: lunarYearDays, lunarLeapMonth: lunarLeapMonth, lunarDaysBeforeBaseYear: lunarDaysBeforeBaseYear,
      STEMS: STEMS, STEMS_H: STEMS_H, BRANCHES: BRANCHES, BRANCHES_H: BRANCHES_H,
      ANIMALS: ANIMALS, ZODIAC_2027: ZODIAC_2027, ELEM_INFO: ELEM_INFO, gradeOf: gradeOf,
      DAYMASTER: DAYMASTER, FAV_BY_LEVEL: FAV_BY_LEVEL
    }
  };
})(window);
