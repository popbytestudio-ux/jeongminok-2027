/*
 * 정미록 (JEONGMINOK) — 2027 정미년 신년운세 계산 엔진 v0.1
 * ------------------------------------------------------------------
 * 100% 브라우저 로컬 계산. 서버 전송·저장 없음.
 *
 * 사용하는 명리 규칙 (전통 만세력의 간이 계산):
 *   - 년주: 입춘(2월 4일경) 경계 기준 60갑자 — 2027년 = 丁未
 *   - 월주: 12절(입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설·소한)의
 *           대략적 절입일(각 월 4~8일경) 기준. 절입 시각 오차는 하루 전후.
 *   - 일주: 율리우스일(JDN)+49 mod 60 (2000-01-01 = 戊午日 검증)
 *   - 시주: 2시간 단위 시진, 일간 기준 오자시(五子時) 법
 *   - 음력→양력: KASI 계열 음양력 데이터(1920~2030) 내장 → 브라우저에서 변환
 *   - 오행: 천간 4자 + 지지 4자의 본기 오행(시간 모름이면 6자) 단순 집계
 *
 * 점수는 위 구조(일간·오행 균형·2027 丁未 상성·지지 합충)에
 * 생년월일 기반 결정적 난수(같은 입력 → 같은 결과)를 더해 산출합니다.
 */
(function (global) {
  'use strict';

  /* ============================================================
   * 1. 상수
   * ============================================================ */
  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEMS_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]; // 목 화 토 금 수
  var STEM_YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];

  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCHES_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var ANIMALS_EN = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];

  var ELEM_KO = ['목', '화', '토', '금', '수'];
  var ELEM_H = ['木', '火', '土', '金', '水'];
  var ELEM_EN = ['wood', 'fire', 'earth', 'metal', 'water'];

  var ELEM_INFO = [
    { ko: '목', h: '木', trait: '성장·기획', season: '봄', colorName: '딥 포레스트 그린', colorHex: '#3F5B45', direction: '동쪽', number: '3·8', time: '오전 5시~9시', item: '화분·나무 소재 소품' },
    { ko: '화', h: '火', trait: '표현·확산', season: '여름', colorName: '딥 버건디', colorHex: '#7E2F2A', direction: '남쪽', number: '2·7', time: '오전 9시~오후 1시', item: '작은 조명·따뜻한 색 포인트' },
    { ko: '토', h: '土', trait: '중재·축적', season: '환절기', colorName: '웜 샌드', colorHex: '#B0895E', direction: '중앙·남서쪽', number: '5·0', time: '오후 1시~5시', item: '도자기·황토색 패브릭' },
    { ko: '금', h: '金', trait: '결단·정리', season: '가을', colorName: '실버 그레이', colorHex: '#9A9DA1', direction: '서쪽', number: '4·9', time: '오후 5시~9시', item: '금속 소재·시계·펜' },
    { ko: '수', h: '水', trait: '지혜·유연', season: '겨울', colorName: '딥 네이비', colorHex: '#1F3A54', direction: '북쪽', number: '1·6', time: '밤 9시~새벽 1시', item: '유리·물병·남색 노트' }
  ];

  var REL_KEYS = ['비화', '식상', '재성', '관성', '인성'];
  var REL_KO = { '비화': '비화(比和)', '식상': '식상(食傷)', '재성': '재성(財星)', '관성': '관성(官星)', '인성': '인성(印星)' };
  var REL_SHORT = { '비화': '같은 기운', '식상': '표현·생산', '재성': '성과·재물', '관성': '책임·조직', '인성': '배움·보호' };

  // 일간 10천간 설명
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

  // 2027 지지 未와의 합·충 관계 (지지 인덱스 → 톤/주제)
  var ZODIAC_2027 = [
    { idx: 0, animal: '쥐', hanja: '子', code: '해', label: '子未 해(害)', tone: -1, theme: '관계의 피로', score: 68, summary: '쥐띠에게 2027년은 사람과 일 사이에서 에너지 소모가 생기기 쉬운 해입니다. 멀리 돌아가는 설명 대신 짧고 분명한 대화가 관계를 지켜 줍니다.' },
    { idx: 1, animal: '소', hanja: '丑', code: '충', label: '丑未 충(沖)', tone: -2, theme: '변동과 재정비', score: 62, summary: '소띠에게 2027년은 丑未 충으로 크고 작은 변화가 함께 찾아오는 해입니다. 계획에 여유분을 두고, 큰 결정은 한 번 더 확인하는 침착함이 힘이 됩니다.' },
    { idx: 2, animal: '호랑이', hanja: '寅', code: '무난', label: '寅未 무난', tone: 0, theme: '자기 속도의 해', score: 74, summary: '호랑이띠에게 2027년은 특별한 충돌 없이 자기 속도를 유지하기 좋은 해입니다. 꾸준히 쌓아 온 일이 조용히 결실을 맺습니다.' },
    { idx: 3, animal: '토끼', hanja: '卯', code: '삼합', label: '亥卯未 삼합', tone: 2, theme: '확장과 성장', score: 86, summary: '토끼띠에게 2027년은 亥卯未 삼합의 목(木) 기운이 살아나는 해입니다. 새로 배우고 시작하는 일이 사람을 통해 열리고, 배움·자격·콘텐츠에서 좋은 반응이 옵니다.' },
    { idx: 4, animal: '용', hanja: '辰', code: '무난', label: '辰未 무난', tone: 0, theme: '기반 정리의 해', score: 72, summary: '용띠에게 2027년은 큰 굴곡 없이 기반을 다지기 좋은 해입니다. 벌려 둔 일 중 불필요한 것을 덜어 내면 남은 일의 성과가 선명해집니다.' },
    { idx: 5, animal: '뱀', hanja: '巳', code: '무난', label: '巳未 무난', tone: 0, theme: '실무의 해', score: 73, summary: '뱀띠에게 2027년은 화려한 변화보다 실무가 쌓이는 해입니다. 손에 익은 일을 체계로 만들면 내년의 발판이 됩니다.' },
    { idx: 6, animal: '말', hanja: '午', code: '육합', label: '午未 육합(六合)', tone: 2, theme: '인연과 협력', score: 88, summary: '말띠에게 2027년은 午未 육합으로 사람과 인연이 힘을 실어 주는 해입니다. 협력·소개·계약처럼 함께하는 일에서 특히 좋은 결실이 나옵니다.' },
    { idx: 7, animal: '양', hanja: '未', code: '비화', label: '未未 비화', tone: 1, theme: '기운이 겹치는 해', score: 78, summary: '양띠에게 2027년은 해의 기운이 자기 띠와 겹치는 해입니다. 자신감과 추진력이 올라오는 대신 고집과 과열도 함께 올라오니, 내 속도를 조절하는 것이 핵심입니다.' },
    { idx: 8, animal: '원숭이', hanja: '申', code: '무난', label: '申未 무난', tone: 0, theme: '활동 반경 확장', score: 75, summary: '원숭이띠에게 2027년은 크게 부딪히지 않고 활동 반경을 넓히기 좋은 해입니다. 움직임이 많은 만큼 체력 분배를 신경 쓰세요.' },
    { idx: 9, animal: '닭', hanja: '酉', code: '무난', label: '酉未 무난', tone: 0, theme: '완성도의 해', score: 74, summary: '닭띠에게 2027년은 조용히 기준을 세우고 마무리하기 좋은 해입니다. 디테일을 다듬은 결과물이 평가로 돌아옵니다.' },
    { idx: 10, animal: '개', hanja: '戌', code: '형', label: '未戌 형(刑)', tone: -1, theme: '권한·관계 조율', score: 66, summary: '개띠에게 2027년은 未戌 형으로 가까운 사이일수록 말과 역할을 조율해야 하는 해입니다. 감정 대신 약속을 문서로 남기는 습관이 도움이 됩니다.' },
    { idx: 11, animal: '돼지', hanja: '亥', code: '삼합', label: '亥卯未 삼합', tone: 2, theme: '확장과 성장', score: 85, summary: '돼지띠에게 2027년은 亥卯未 삼합의 목(木) 기운이 살아나는 해입니다. 새로운 배움이나 모임이 다음 기회로 이어지기 쉬운 한 해입니다.' }
  ];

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
  function lunarDaysBeforeBaseYear(y) { // sum for baseYear .. y-1
    var s = 0;
    for (var i = global.KL_LUNAR_DATA.baseYear; i < y; i++) s += lunarYearDays(i);
    return s;
  }
  function lunarDaysBeforeBaseMonth(y, m /* months 1..m */, withLeap) {
    var days = 0;
    for (var base = 1; base < m + 1; base++) days += lunarMonthDays(y, base, false);
    if (withLeap) {
      var lm = lunarLeapMonth(y);
      if (lm > 0 && lm < m + 1) days += lunarMonthDays(y, lm, true);
    }
    return days;
  }
  // 음력 절대일. 1920-01-01(음) = 1920-02-20(양)이 되도록 +7 보정(KLC 원본 시스템과 동일한 정렬).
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
   * 3. 사주 간지 계산
   * ============================================================ */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  // 2027 정미년 기준 절입일 (월별 대략치: 4~8일경). 하루 전후 오차 가능.
  var TERM_DAY = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7]; // Jan..Dec 절입일

  // 節月 순번: 1=인월(2/4~) ... 12=축월(1/6~)
  function jeolMonthOrder(m, d) {
    var cut = TERM_DAY[m - 1];
    var after = d >= cut;
    switch (m) {
      case 1: return after ? 12 : 11; // 소한 이후 축 / 이전 자
      case 2: return after ? 1 : 12;  // 입춘 이후 인 / 이전 축
      case 3: return after ? 2 : 1;
      case 4: return after ? 3 : 2;
      case 5: return after ? 4 : 3;
      case 6: return after ? 5 : 4;
      case 7: return after ? 6 : 5;
      case 8: return after ? 7 : 6;
      case 9: return after ? 8 : 7;
      case 10: return after ? 9 : 8;
      case 11: return after ? 10 : 9;
      case 12: return after ? 11 : 10;
    }
    return 1;
  }

  // 사주 년도(입춘 기준): 2/4 이전이면 전년
  function sajuYear(y, m, d) {
    if (m < 2) return y - 1;
    if (m === 2 && d < TERM_DAY[1]) return y - 1;
    return y;
  }

  function yearPillar(y, m, d) {
    var sy = sajuYear(y, m, d);
    var idx = ((sy - 4) % 60 + 60) % 60;
    return { idx: idx, stem: idx % 10, branch: idx % 12, year: sy };
  }

  function monthPillar(y, m, d) {
    var k = jeolMonthOrder(m, d);                 // 1=인 .. 12=축
    var sy = sajuYear(y, m, d);
    var ys = (((sy - 4) % 10) + 10) % 10;         // 사주 년도 천간
    var stem = ((ys * 2 + 2) + (k - 1)) % 10;     // 五虎遁: 甲己之年丙作首
    var branch = (k + 1) % 12;
    return { stem: stem, branch: branch, order: k };
  }

  function dayPillar(y, m, d) {
    var idx = ((jdn(y, m, d) + 49) % 60 + 60) % 60;
    return { idx: idx, stem: idx % 10, branch: idx % 12 };
  }

  function hourBranch(hour) { return Math.floor(((hour + 1) % 24) / 2); }
  function hourPillar(dayStem, hour) {
    var b = hourBranch(hour);
    var s = ((dayStem % 5) * 2 + b) % 10;
    return { stem: s, branch: b };
  }

  /* ---------- 지지 관계 ---------- */
  var LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var CHONG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var SANHE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var XING = [[2, 5], [2, 8], [5, 8], [1, 10], [10, 7], [7, 1], [0, 3]];
  var HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];

  function hasPair(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      if ((list[i][0] === a && list[i][1] === b) || (list[i][0] === b && list[i][1] === a)) return true;
    }
    return false;
  }
  function inTriple(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (t.indexOf(a) >= 0 && t.indexOf(b) >= 0) return true;
    }
    return false;
  }

  var BRANCH_REL_TEXT = {
    '육합': { name: '육합(六合)', tone: 2, desc: '서로 끌어당겨 하나로 묶이는 관계', phrase: '사람과 인연이 힘을 실어 주는 달' },
    '삼합': { name: '삼합(三合)', tone: 1.5, desc: '같은 방향으로 기운이 모이는 관계', phrase: '사람과 일이 같은 방향으로 움직이는 달' },
    '비화': { name: '비화(比和)', tone: 0.6, desc: '같은 기운이 겹쳐진 관계', phrase: '평소 리듬을 유지하기 좋은 달' },
    '무난': { name: '무난(無難)', tone: 0, desc: '특별한 합·충 없이 흐르는 관계', phrase: '무리 없이 흐르는 달' },
    '해': { name: '해(害)', tone: -1, desc: '은근한 마찰과 피로가 생기기 쉬운 관계', phrase: '체력과 감정 소모를 줄여야 하는 달' },
    '형': { name: '형(刑)', tone: -1.5, desc: '가까울수록 조율이 필요한 마찰 관계', phrase: '가까운 관계일수록 말을 아껴야 하는 달' },
    '충': { name: '충(沖)', tone: -2, desc: '움직임과 변화를 부르는 충돌 관계', phrase: '계획이 흔들리기 쉬워 여유분이 필요한 달' }
  };

  function branchRelation(a, b) {
    if (a === b) return { code: '비화', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 비화', tone: BRANCH_REL_TEXT['비화'].tone, text: BRANCH_REL_TEXT['비화'] };
    if (hasPair(CHONG, a, b)) return { code: '충', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 충', tone: -2, text: BRANCH_REL_TEXT['충'] };
    if (hasPair(LIUHE, a, b)) return { code: '육합', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 육합', tone: 2, text: BRANCH_REL_TEXT['육합'] };
    if (inTriple(SANHE, a, b)) {
      var triName = '';
      for (var i = 0; i < SANHE.length; i++) if (SANHE[i].indexOf(a) >= 0 && SANHE[i].indexOf(b) >= 0) triName = SANHE[i].map(function (x) { return BRANCHES_H[x]; }).join('');
      return { code: '삼합', label: triName + ' 삼합', tone: 1.5, text: BRANCH_REL_TEXT['삼합'] };
    }
    if (hasPair(XING, a, b)) return { code: '형', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 형', tone: -1.5, text: BRANCH_REL_TEXT['형'] };
    if (hasPair(HAI, a, b)) return { code: '해', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 해', tone: -1, text: BRANCH_REL_TEXT['해'] };
    return { code: '무난', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 무난', tone: 0, text: BRANCH_REL_TEXT['무난'] };
  }

  /* ---------- 오행 관계 ---------- */
  function relKey(dayElem, otherElem) {
    var d = (otherElem - dayElem + 5) % 5;
    return REL_KEYS[d]; // 0 비화 1 식상 2 재성 3 관성 4 인성
  }
  function relElem(dayElem, key) {
    var off = { '비화': 0, '식상': 1, '재성': 2, '관성': 3, '인성': 4 }[key];
    return (dayElem + off) % 5;
  }

  function relBias(sk, bk, map) { return (map[sk] || 0) + (map[bk] || 0); }
  function sameOrTone(code) { return (code === '육합' || code === '삼합') ? 1 : (code === '충' || code === '형' || code === '해' ? -1 : 0); }

  /* ---------- 결정적 난수 ---------- */
  function hash32(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function round1(n) { return Math.round(n * 10) / 10; }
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
  function josaEi(elIdx) { return elIdx === 0 || elIdx === 3 ? '이' : '가'; } // 목·금은 받침 있음
  function safeName(name) {
    return String(name == null ? '' : name).trim().slice(0, 10).replace(/[<>&"'`\\{}[\]()]/g, '').trim();
  }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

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

    /* ---- 4.1 사주 4주 ---- */
    var yp = yearPillar(solar.year, solar.month, solar.day);
    var mp = monthPillar(solar.year, solar.month, solar.day);
    var dp = dayPillar(solar.year, solar.month, solar.day);
    var hp = hour === null ? null : hourPillar(dp.stem, hour);

    var pillarList = [
      { key: 'year', label: '년주', stem: yp.stem, branch: yp.branch },
      { key: 'month', label: '월주', stem: mp.stem, branch: mp.branch },
      { key: 'day', label: '일주', stem: dp.stem, branch: dp.branch }
    ];
    if (hp) pillarList.push({ key: 'hour', label: '시주', stem: hp.stem, branch: hp.branch });

    var dayStem = dp.stem;
    var dayElem = STEM_ELEM[dayStem];
    var dm = DAYMASTER[STEMS_H[dayStem]];

    /* ---- 4.2 오행 집계 ---- */
    var counts = [0, 0, 0, 0, 0];
    pillarList.forEach(function (p) {
      counts[STEM_ELEM[p.stem]] += 1;
      counts[BRANCH_ELEM[p.branch]] += 1;
    });
    var totalLetters = pillarList.length * 2;
    var pct = counts.map(function (c) { return Math.round((c / totalLetters) * 1000) / 10; });
    var maxC = Math.max.apply(null, counts), minC = Math.min.apply(null, counts);
    var strongest = counts.indexOf(maxC), weakest = counts.indexOf(minC);
    var tv = 0; pct.forEach(function (p) { tv += Math.abs(p - 20); }); tv = tv / 2;
    var balance = clamp(100 - tv * 1.6, 15, 100);

    /* ---- 4.3 일간 강약 (간이) ---- */
    var inElem = (dayElem + 4) % 5, sikElem = (dayElem + 1) % 5, jaeElem = (dayElem + 2) % 5, gwanElem = (dayElem + 3) % 5;
    var supportAvg = (counts[dayElem] + counts[inElem]) / 2;
    var drainAvg = (counts[sikElem] + counts[jaeElem] + counts[gwanElem]) / 3;
    var strengthRatio = supportAvg + drainAvg === 0 ? 0.5 : supportAvg / (supportAvg + drainAvg);
    var strength = strengthRatio > 0.58 ? '신강' : (strengthRatio < 0.42 ? '신약' : '중화');

    // 용신 방향(간이): 신강 → 식상·재성, 신약 → 인성·비화, 중화 → 식상
    var favElem = strength === '신강' ? sikElem : (strength === '신약' ? inElem : sikElem);
    var favInfo = ELEM_INFO[favElem];

    var FAV = strength === '신강'
      ? { '비화': -1, '식상': 1.5, '재성': 2, '관성': 1, '인성': -2 }
      : (strength === '신약'
        ? { '비화': 2, '식상': -1, '재성': -1, '관성': -2, '인성': 2 }
        : { '비화': 0.3, '식상': 1.2, '재성': 1.2, '관성': 0.5, '인성': 0.8 });

    /* ---- 4.4 2027 정미년 상성 ---- */
    var Y2027 = { stem: 3, branch: 7 }; // 丁未
    var relF = relKey(dayElem, 1); // 丁 화
    var relE = relKey(dayElem, 2); // 未 토
    var fav2027 = (FAV[relF] + FAV[relE]) / 2;
    var yRel = branchRelation(yp.branch, 7); // 띠 ↔ 未
    var dRel = branchRelation(dp.branch, 7); // 일지 ↔ 未

    /* ---- 4.5 시드 난수 ---- */
    var seedStr = [solar.year, solar.month, solar.day, hour === null ? 'x' : hour, gender].join('|');
    var rnd = mulberry32(hash32(seedStr));
    var r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd();

    /* ---- 4.6 월별 2027 간지 + 점수 ---- */
    var months = [];
    for (var m = 1; m <= 12; m++) {
      var mp27 = monthPillar(2027, m, 15);
      var sRelKey = relKey(dayElem, STEM_ELEM[mp27.stem]);
      var bRelKey = relKey(dayElem, BRANCH_ELEM[mp27.branch]);
      var favM = (FAV[sRelKey] + FAV[bRelKey]) / 2;
      var relY = branchRelation(yp.branch, mp27.branch);
      var relD = branchRelation(dp.branch, mp27.branch);
      var jitter = (rnd() - 0.5) * 12;
      var raw = 66 + favM * 6.0 + relY.tone * 3.0 + relD.tone * 2.0 + jitter;
      var score = clamp(Math.round(raw), 42, 97);

      // 분야별 월 점수
      var wealthM = clamp(Math.round(score + relBias(sRelKey, bRelKey, { '재성': 6, '식상': 3, '관성': -1, '인성': -3, '비화': -2 }) + (sameOrTone(relY.code) * 3)), 35, 98);
      var loveM = clamp(Math.round(score + relBias(sRelKey, bRelKey, { '인성': 3, '식상': 2, '재성': 0, '관성': -1, '비화': -1 }) + relY.tone * 4), 35, 98);
      var workM = clamp(Math.round(score + relBias(sRelKey, bRelKey, { '관성': 6, '식상': 3, '재성': 1, '비화': -1, '인성': -2 }) + (relY.code === '육합' || relY.code === '삼합' ? 3 : 0)), 35, 98);
      var healthM = clamp(Math.round(score + (favM < 0 ? -3 : 2) + (relD.code === '충' || relD.code === '형' || relD.code === '해' ? -4 : 0)), 35, 98);

      months.push({
        month: m,
        stem: mp27.stem, branch: mp27.branch,
        pillarKo: STEMS[mp27.stem] + BRANCHES[mp27.branch],
        pillarHanja: STEMS_H[mp27.stem] + BRANCHES_H[mp27.branch],
        stemElem: STEM_ELEM[mp27.stem], branchElem: BRANCH_ELEM[mp27.branch],
        sRel: sRelKey, bRel: bRelKey,
        relY: relY, relD: relD,
        score: score,
        grade: gradeOf(score),
        field: { wealth: wealthM, love: loveM, work: workM, health: healthM }
      });
    }
    var sortedByScore = months.slice().sort(function (a, b) { return b.score - a.score || a.month - b.month; });
    var bestMonths = sortedByScore.slice(0, 2).sort(function (a, b) { return a.month - b.month; });
    var cautionMonth = sortedByScore[sortedByScore.length - 1];
    months.forEach(function (mm) {
      mm.isBest = bestMonths.some(function (b) { return b.month === mm.month; });
      mm.isCaution = mm.month === cautionMonth.month;
    });
    var monthAvg = months.reduce(function (s, x) { return s + x.score; }, 0) / 12;

    function topMonths(field, n) {
      return months.slice().sort(function (a, b) { return b.field[field] - a.field[field] || a.month - b.month; }).slice(0, n || 3);
    }
    function bottomMonth(field) {
      return months.slice().sort(function (a, b) { return a.field[field] - b.field[field] || a.month - b.month; })[0];
    }

    /* ---- 4.7 무료 2장 점수 ---- */
    var overallRaw = 71 + fav2027 * 5.0 + yRel.tone * 2.8 + dRel.tone * 1.8 + (balance - 70) * 0.10 + (monthAvg - 66) * 0.30 + (r1 - 0.5) * 8;
    var overall = clamp(Math.round(overallRaw), 55, 97);
    var wealthScore = clamp(Math.round(63 + counts[jaeElem] * 3.2 + fav2027 * 2.8 + yRel.tone * 1.5 + counts[sikElem] * 1.4 + (r2 - 0.5) * 9), 50, 97);
    var loveScore = clamp(Math.round(64 + counts[inElem] * 2.2 + counts[sikElem] * 1.6 + yRel.tone * 2.6 + dRel.tone * 2.0 + (balance - 60) * 0.07 + (r3 - 0.5) * 9), 50, 97);
    var workScore = clamp(Math.round(63 + counts[gwanElem] * 3.4 + counts[sikElem] * 1.6 + fav2027 * 2.2 + (r4 - 0.5) * 9), 50, 97);
    var healthScore = clamp(Math.round(67 + (balance - 50) * 0.28 + fav2027 * 1.8 - (maxC - minC) * 0.9 + (r5 - 0.5) * 8), 50, 97);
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
    var kwA = KW_REL[relF][Math.floor(rnd() * 3)];
    var kwB = yRel.code === '육합' ? '사람과의 결합' : yRel.code === '삼합' ? '확장의 결합' : yRel.code === '충' ? '변화의 재정비' : yRel.code === '형' ? '관계의 조율' : yRel.code === '해' ? '거리 조절' : yRel.code === '비화' ? '겹치는 기운' : KW_POOL_A[Math.floor(rnd() * KW_POOL_A.length)];
    var keywords = [kwA, kwB, KW_FOCUS[focus]];

    /* ---- 4.9 한 줄 총평 ---- */
    var summary = buildSummary({ callName: callName, yp: yp, dayStem: dayStem, dayElem: dayElem, dm: dm, relF: relF, relE: relE, fav2027: fav2027, yRel: yRel, scores: scores, strongest: strongest, weakest: weakest, counts: counts, focus: focus, strength: strength });

    /* ---- 4.10 관심 분야 노트 ---- */
    var focusField = focus; // wealth | love | work | health
    var focusTop = topMonths(focusField, 2).sort(function (a, b) { return a.month - b.month; });
    var focusNote = FOCUS_NOTE[focus](callName, focusTop[0].month, focusTop[1].month, scores[focusField], gradeOf(scores[focusField]));

    /* ---- 4.11 결과 조립 ---- */
    var luck = {
      elem: favElem,
      colorName: favInfo.colorName, colorHex: favInfo.colorHex,
      number: favInfo.number, direction: favInfo.direction, time: favInfo.time, item: favInfo.item,
      basis: strength === '신강' ? '기운이 강한 편이라 덜어 내는 방향(' + ELEM_KO[favElem] + ')이 균형에 도움이 됩니다.'
        : (strength === '신약' ? '기운이 약한 편이라 채워 주는 방향(' + ELEM_KO[favElem] + ')이 균형에 도움이 됩니다.'
          : '기운이 고른 편이라 밖으로 펼치는 방향(' + ELEM_KO[favElem] + ')이 흐름을 열어 줍니다.')
    };

    var ctx = {
      input: { name: name, callName: callName, gender: gender, genderLabel: gender === 'male' ? '남성' : '여성', focus: focus, focusLabel: FOCUS_LABEL[focus], hour: hour, calendar: calendar, isLeap: isLeap },
      solar: solar, lunar: lunar,
      pillars: pillarList.map(function (p) {
        return {
          key: p.key, label: p.label,
          stem: p.stem, branch: p.branch,
          stemKo: STEMS[p.stem], stemHanja: STEMS_H[p.stem],
          branchKo: BRANCHES[p.branch], branchHanja: BRANCHES_H[p.branch],
          stemElem: STEM_ELEM[p.stem], branchElem: BRANCH_ELEM[p.branch],
          stemElemKo: ELEM_KO[STEM_ELEM[p.stem]], branchElemKo: ELEM_KO[BRANCH_ELEM[p.branch]],
          hanja: STEMS_H[p.stem] + BRANCHES_H[p.branch],
          ko: STEMS[p.stem] + BRANCHES[p.branch]
        };
      }),
      saju: {
        dayStem: dayStem, dayStemKo: STEMS[dayStem], dayStemHanja: STEMS_H[dayStem],
        dayElem: dayElem, dayElemKo: ELEM_KO[dayElem], dayElemHanja: ELEM_H[dayElem],
        dayMasterImg: dm.img, dayMasterTraits: dm.traits, dayMasterCaution: dm.caution,
        zodiac: { animal: ANIMALS[yp.branch], animalEn: ANIMALS_EN[yp.branch], hanja: BRANCHES_H[yp.branch], idx: yp.branch },
        counts: counts, pct: pct, totalLetters: totalLetters,
        strongest: strongest, weakest: weakest,
        strongestKo: ELEM_KO[strongest], weakestKo: ELEM_KO[weakest],
        balance: Math.round(balance), strength: strength, strengthRatio: round1(strengthRatio * 100),
        favElem: favElem, favElemKo: ELEM_KO[favElem]
      },
      relations2027: {
        stemHanja: '丁', stemKo: '정', stemElemKo: '화', branchHanja: '未', branchKo: '미', branchElemKo: '토',
        relF: relF, relE: relE, relFKo: REL_KO[relF], relEKo: REL_KO[relE],
        fav: round1(fav2027),
        yRel: { code: yRel.code, label: yRel.label, name: yRel.text.name, tone: yRel.tone, desc: yRel.text.desc },
        dRel: { code: dRel.code, label: dRel.label, name: dRel.text.name, tone: dRel.tone, desc: dRel.text.desc }
      },
      scores: scores, keywords: keywords, summary: summary, focusNote: focusNote,
      months: months, bestMonths: bestMonths, cautionMonth: cautionMonth, monthAvg: Math.round(monthAvg * 10) / 10,
      top: {
        wealth: topMonths('wealth', 3), love: topMonths('love', 3), work: topMonths('work', 3), health: topMonths('health', 3),
        wealthLow: bottomMonth('wealth'), loveLow: bottomMonth('love'), workLow: bottomMonth('work'), healthLow: bottomMonth('health')
      },
      luck: luck, name: name
    };
    ctx.chapters = buildChapters(ctx);
    return ctx;
  }

  /* ============================================================
   * 5. 문장 생성
   * ============================================================ */
  var FOCUS_LABEL = { wealth: '재물', love: '연애', work: '직장', health: '건강' };
  var FOCUS_NOTE = {
    wealth: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 재물입니다. 2027년 재물 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 흐름이 가장 좋습니다. 이 두 달에 협상·계약·성과 정리를 배치해 보세요.'; },
    love: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 연애입니다. 2027년 연애 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 인연의 기운이 가장 밝습니다. 새로운 자리·소개에 얼굴을 내비치기 좋은 달입니다.'; },
    work: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 직장입니다. 2027년 직장 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 제안·이직·역할 조정을 시도하기 좋습니다. 준비는 그 전달에 끝내 두세요.'; },
    health: function (n, m1, m2, s, g) { return n + '이 고른 관심 분야는 건강입니다. 2027년 건강 점수는 ' + s + '점(' + g + ')으로, ' + m1 + '월과 ' + m2 + '월에 컨디션의 흐름이 가장 좋습니다. 수면과 운동 루틴을 이 두 달에 새로 고정해 보세요.'; }
  };

  function buildSummary(c) {
    var dmName = c.dm.img;
    var relText = '천간 丁(화)은 ' + REL_KO[c.relF] + ', 지지 未(토)는 ' + REL_KO[c.relE] + '으로 작용합니다';
    var toneLine = c.fav2027 > 0.6 ? '올해의 기운은 당신 편에 서 있습니다.'
      : (c.fav2027 < -0.6 ? '올해는 밀어붙이기보다 속도를 조절할 때 힘이 남습니다.' : '올해는 무리하지 않는 선에서 고르게 펼치기 좋습니다.');
    var relationLine = c.yRel.code === '육합' || c.yRel.code === '삼합' ? c.yRel.label + '이라 사람을 통한 일이 잘 붙습니다.'
      : c.yRel.code === '충' ? c.yRel.label + '이라 계획의 변동을 염두에 두고 여유분을 두세요.'
        : c.yRel.code === '형' ? c.yRel.label + '이라 가까운 관계일수록 말을 아끼는 편이 좋습니다.'
          : c.yRel.code === '해' ? c.yRel.label + '이라 사람과 일 사이의 피로를 살피세요.'
            : '해와의 특별한 충돌은 적어 평소 리듬을 지키기 좋습니다.';
    return c.callName + '의 일간은 ' + STEMS_H[c.dayStem] + ' ' + ELEM_KO[c.dayElem] + ' — ' + dmName + '입니다. ' +
      '오행은 ' + ELEM_KO[c.strongest] + josaEi(c.strongest) + ' ' + c.counts[c.strongest] + '개로 가장 많고 ' + ELEM_KO[c.weakest] + josaEi(c.weakest) + ' ' + c.counts[c.weakest] + '개로 가장 적습니다. ' +
      '2027 정미년, ' + relText + '. ' + toneLine + ' 띠 기준으로는 ' + relationLine + ' ' +
      '2027년 종합 점수는 ' + c.scores.overall + '점으로, ' + gradeTone(c.scores.overall) + '입니다.';
  }

  function elemBarHtml(pct, idx, small) {
    var info = ELEM_INFO[idx];
    var w = pct <= 0 ? 0 : Math.max(3, Math.round(pct * 3));
    return '<div class="el-bar' + (small ? ' el-bar-sm' : '') + '">' +
      '<span class="el-name">' + info.h + ' ' + info.ko + '</span>' +
      '<span class="el-track"><span class="el-fill" style="width:' + Math.min(100, w) + '%;background:' + info.colorHex + '"></span></span>' +
      '<span class="el-val">' + pct + '%</span></div>';
  }

  function pillarTableHtml(ctx) {
    var cols = ctx.pillars.map(function (p) {
      return '<div class="pillar"><span class="p-label">' + p.label + '</span>' +
        '<span class="p-char p-stem" style="color:' + ELEM_INFO[p.stemElem].colorHex + '">' + p.stemHanja + '</span>' +
        '<span class="p-char p-branch" style="color:' + ELEM_INFO[p.branchElem].colorHex + '">' + p.branchHanja + '</span>' +
        '<span class="p-ko">' + p.ko + '</span>' +
        '<span class="p-el">' + p.stemElemKo + '·' + p.branchElemKo + '</span></div>';
    }).join('');
    if (ctx.pillars.length === 3) {
      cols += '<div class="pillar pillar-empty"><span class="p-label">시주</span><span class="p-char p-empty">?</span><span class="p-char p-empty">?</span><span class="p-ko">모름</span><span class="p-el">시주 제외</span></div>';
    }
    return '<div class="pillar-table">' + cols + '</div>';
  }

  function monthlySvg(months) {
    var W = 720, H = 190, padL = 28, padR = 14, padT = 26, padB = 30;
    var innerW = W - padL - padR, innerH = H - padT - padB;
    var n = months.length;
    var step = innerW / n;
    var bw = Math.min(34, step * 0.56);
    var out = '<svg class="month-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="2027년 1월부터 12월까지 월별 운세 점수 그래프">';
    // grid lines 50/70/90
    [50, 60, 70, 80, 90].forEach(function (g) {
      var y = padT + innerH - ((g - 40) / 60) * innerH;
      out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#E6DFCF" stroke-width="1"/>';
      out += '<text x="' + (padL - 6) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="#8B8474">' + g + '</text>';
    });
    months.forEach(function (m, i) {
      var h = Math.max(4, ((m.score - 40) / 60) * innerH);
      var x = padL + i * step + (step - bw) / 2;
      var y = padT + innerH - h;
      var fill = m.isBest ? '#B8955A' : (m.isCaution ? '#8E3B32' : '#27364A');
      var op = m.isBest || m.isCaution ? 0.95 : 0.72;
      out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.5" fill="' + fill + '" opacity="' + op + '"/>';
      out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="600" fill="' + (m.isBest ? '#8C6A2F' : (m.isCaution ? '#8E3B32' : '#475467')) + '">' + m.score + '</text>';
      out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#4B5563">' + m.month + '월</text>';
    });
    out += '</svg>';
    return out;
  }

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

  function monthNarrative(ctx, m, headlineMap) {
    var tier = tierOf(m.score);
    var headline = (headlineMap && headlineMap[m.month]) || MONTH_HEADLINES[tier][monthHeadlineIndex(m) % MONTH_HEADLINES[tier].length];
    var relF = REL_NARR[m.sRel], relB = REL_NARR[m.bRel];
    var s = m.month + '월은 ' + m.pillarHanja + '(' + m.pillarKo + ')의 달입니다. ';
    s += '천간 ' + STEMS_H[m.stem] + '(' + ELEM_KO[m.stemElem] + ')' + josaEi(m.stemElem) + ' ' + REL_KO[m.sRel] + ', 지지 ' + BRANCHES_H[m.branch] + '(' + ELEM_KO[m.branchElem] + ')' + josaEi(m.branchElem) + ' ' + REL_KO[m.bRel] + '으로 들어옵니다. ';
    s += m.relY.text.phrase + '이고, 일지 기준으로는 ' + m.relD.text.desc + '입니다. ';
    if (tier === 'best') s += '2027년 흐름에서 특히 힘이 실리는 달이니, 미뤄 둔 중요한 결정을 이 달 안에 배치해 보세요.';
    else if (tier === 'good') s += '무리하지 않는 선에서 밀고 나가기 좋은 달입니다. 해야 할 일의 우선순위를 먼저 정리하면 성과가 남습니다.';
    else if (tier === 'mid') s += '큰 변화보다 점검과 정리에 어울리는 달입니다. 새 일을 벌이기보다 지금 가진 것을 다듬는 쪽이 이득입니다.';
    else s += '에너지가 들쭉날쭉해지기 쉬운 달입니다. 큰 지출·계약·감정적 결정은 한 번 쉬었다가 진행하세요.';
    return { headline: headline, body: s };
  }

  function buildChapters(ctx) {
    var ch = [];
    var s = ctx.scores;
    var best = ctx.bestMonths, ca = ctx.cautionMonth;
    var yRel = ctx.relations2027.yRel, dRel = ctx.relations2027.dRel;
    var relF = ctx.relations2027.relF, relE = ctx.relations2027.relE;
    var calName = ctx.lunar ? ('음력 ' + ctx.lunar.year + '.' + ctx.lunar.month + '.' + ctx.lunar.day + (ctx.lunar.isLeap ? ' (윤달)' : '') + ' → 양력 ' + ctx.solar.year + '.' + ctx.solar.month + '.' + ctx.solar.day) : ('양력 ' + ctx.solar.year + '.' + ctx.solar.month + '.' + ctx.solar.day);
    var hourTxt = ctx.input.hour === null ? '시간 모름' : (ctx.input.hour + '시');

    /* ---------- CH 03 ---------- */
    var elBars = ctx.saju.pct.map(function (p, i) { return elemBarHtml(p, i); }).join('');
    var strongLine = ctx.saju.strength === '신강' ? '주변을 통제하고 끝까지 밀고 나가는 힘이 있습니다. 다만 내 주장이 세어지기 쉬우니, 덜어 내는 연습(나누기·위임·쉬기)이 균형을 만듭니다.'
      : ctx.saju.strength === '신약' ? '주변의 영향을 잘 받는 편이라 사람과 환경이 결과를 크게 좌우합니다. 나를 채워 주는 배움·휴식·좋은 관계를 의식적으로 가까이 두는 것이 힘이 됩니다.'
        : '치우치지 않은 균형형입니다. 어느 한쪽에 과하게 기대지 않고 상황에 따라 강약을 조절할 수 있습니다.';
    ch.push({
      no: 3, id: 'ch-saju', premium: false, title: '사주 원국과 오행 밸런스',
      teaser: ctx.saju.dayStemHanja + ctx.saju.dayElemHanja + ' 일간 · ' + ctx.saju.strength + ' · 오행 균형 ' + ctx.saju.balance + '점',
      html:
        '<p class="ch-lead">' + ctx.input.callName + '의 사주는 ' + (ctx.pillars.length === 4 ? '네 기둥 여덟 글자' : '세 기둥 여섯 글자(시주 제외)') + '로 이뤄져 있습니다. 일간(나 자신을 뜻하는 글자)은 <strong>' + ctx.saju.dayStemHanja + ' ' + ctx.saju.dayStemKo + '(' + ctx.saju.dayElemKo + ')</strong>, ' + ctx.saju.dayMasterImg + '의 기운입니다.</p>' +
        pillarTableHtml(ctx) +
        '<div class="el-bars">' + elBars + '</div>' +
        '<div class="kv-grid"><div><span>가장 많은 기운</span><strong>' + ELEM_H[ctx.saju.strongest] + ' ' + ctx.saju.strongestKo + ' ' + ctx.saju.counts[ctx.saju.strongest] + '개</strong></div>' +
        '<div><span>가장 적은 기운</span><strong>' + ELEM_H[ctx.saju.weakest] + ' ' + ctx.saju.weakestKo + ' ' + ctx.saju.counts[ctx.saju.weakest] + '개</strong></div>' +
        '<div><span>일간 강약(간이)</span><strong>' + ctx.saju.strength + '</strong></div>' +
        '<div><span>오행 균형도</span><strong>' + ctx.saju.balance + '점</strong></div></div>' +
        '<div class="callout"><span class="co-k">일간의 결</span><p>' + ctx.saju.dayMasterImg + ' — ' + ctx.saju.dayMasterTraits.join(', ') + '. ' + ctx.saju.dayMasterCaution + '</p></div>' +
        '<h4>일간 강약 읽기</h4><p>' + strongLine + '</p>' +
        '<h4>많은 기운과 적은 기운</h4><p>' + ctx.saju.strongestKo + ' 기운이 ' + ctx.saju.counts[ctx.saju.strongest] + '개로 가장 많아 ' + ELEM_INFO[ctx.saju.strongest].trait + ' 쪽 성향이 두드러집니다. 반대로 ' + ctx.saju.weakestKo + ' 기운은 ' + ctx.saju.counts[ctx.saju.weakest] + '개로 적어, 이 기운이 필요한 순간에는 평소보다 의식적으로 채워 주는 편이 좋습니다. 부족한 기운을 채우는 가장 간단한 방법은 아래 10장의 행운 포인트를 일상에 하나씩 두는 것입니다.</p>' +
        '<p class="fine">계산 기준: ' + calName + ' · ' + hourTxt + ' · ' + ctx.input.genderLabel + '. 년주는 입춘(2월 4일경) 경계, 월주는 12절의 절입일(4~8일경) 기준으로 계산했습니다.</p>'
    });

    /* ---------- CH 04 ---------- */
    var avg = function (arr) { return arr.reduce(function (a, b) { return a + b.score; }, 0) / arr.length; };
    var a1 = avg(ctx.months.slice(0, 4)), a2 = avg(ctx.months.slice(4, 8)), a3 = avg(ctx.months.slice(8, 12));
    function phaseTxt(name, v) {
      var t = gradeTone(v);
      if (v >= 76) return name + '는 평균 ' + Math.round(v) + '점으로 흐름이 힘을 실어 주는 구간입니다. 중요한 결정과 계약을 이때 배치해 보세요.';
      if (v >= 66) return name + '는 평균 ' + Math.round(v) + '점으로 고르게 열리는 구간입니다. 준비한 일을 차분히 밀고 나가기 좋습니다.';
      if (v >= 58) return name + '는 평균 ' + Math.round(v) + '점으로 균형을 잡아 가는 구간입니다. 무리한 확장보다 다지는 데 집중하세요.';
      return name + '는 평균 ' + Math.round(v) + '점으로 속도를 낮추는 구간입니다. 큰 지출과 감정적 결정은 한 박자 늦추는 편이 좋습니다.';
    }
    ch.push({
      no: 4, id: 'ch-2027', premium: false, title: '2027 정미년 총운 심화',
      teaser: '丁未(정미) · ' + ctx.relations2027.relFKo + ' / ' + ctx.relations2027.relEKo + ' · 상·중·하반기 흐름',
      html:
        '<p class="ch-lead">2027년은 천간 <strong>丁(정·화)</strong>과 지지 <strong>未(미·토)</strong>가 만난 <strong>정미년(丁未年)</strong>, 붉은 양의 해입니다. 未는 여름의 끝자락에서 열기를 머금은 땅이자 곡식이 여무는 밭의 기운으로, 드러난 열기(丁)가 땅(未)에서 결실을 맺는 한 해로 읽습니다.</p>' +
        '<div class="rel-duo"><div class="rel-card"><span class="rc-k">천간 丁(화) → 일간 ' + ctx.saju.dayStemHanja + '(' + ctx.saju.dayElemKo + ')</span><strong>' + ctx.relations2027.relFKo + '</strong><p>' + REL_NARR[relF].long + '</p></div>' +
        '<div class="rel-card"><span class="rc-k">지지 未(토) → 일간 ' + ctx.saju.dayStemHanja + '(' + ctx.saju.dayElemKo + ')</span><strong>' + ctx.relations2027.relEKo + '</strong><p>' + REL_NARR[relE].long + '</p></div></div>' +
        '<h4>띠와 일지에서 본 2027</h4><p>태어난 해의 지지(' + ctx.saju.zodiac.hanja + ' ' + ctx.saju.zodiac.animal + ')는 未와 <strong>' + yRel.label + '</strong> — ' + yRel.desc + '의 관계입니다. 일지(' + ctx.pillars[2].branchHanja + ')는 未와 <strong>' + dRel.label + '</strong> — ' + dRel.desc + '으로 읽힙니다.</p>' +
        '<h4>한 해를 세 구간으로 나누면</h4><div class="phase"><span class="ph-tag">1~4월</span><p>' + phaseTxt('상반기', a1) + '</p></div>' +
        '<div class="phase"><span class="ph-tag">5~8월</span><p>' + phaseTxt('중반기', a2) + '</p></div>' +
        '<div class="phase"><span class="ph-tag">9~12월</span><p>' + phaseTxt('하반기', a3) + '</p></div>' +
        '<div class="callout"><span class="co-k">2027 핵심 한 줄</span><p>' + REL_NARR[relF].action + '. 올해의 열쇠는 ' + ctx.keywords[0] + '와 ' + ctx.keywords[1] + '입니다.</p></div>'
    });

    /* ---------- CH 05 ---------- */
    var tierGroups = {};
    ctx.months.forEach(function (m) { var t = tierOf(m.score); (tierGroups[t] = tierGroups[t] || []).push(m); });
    var headlineMap = {};
    Object.keys(tierGroups).forEach(function (t) {
      tierGroups[t].forEach(function (m, i) { headlineMap[m.month] = MONTH_HEADLINES[t][i % MONTH_HEADLINES[t].length]; });
    });
    var monthItems = ctx.months.map(function (m) {
      var nar = monthNarrative(ctx, m, headlineMap);
      var d = MONTH_DO[m.sRel], dB = MONTH_DO[m.bRel];
      var badges = (m.isBest ? '<span class="m-badge m-best">가장 좋은 달</span>' : '') + (m.isCaution ? '<span class="m-badge m-caution">조심할 달</span>' : '');
      return '<div class="month-item' + (m.isBest ? ' is-best' : '') + (m.isCaution ? ' is-caution' : '') + '">' +
        '<div class="mi-head"><span class="mi-no">' + (m.month < 10 ? '0' : '') + m.month + '월</span><span class="mi-pillar">' + m.pillarHanja + ' ' + m.pillarKo + '</span>' + badges + '<span class="mi-score"><strong>' + m.score + '</strong>점 · ' + m.grade + '</span></div>' +
        '<p class="mi-headline">' + nar.headline + '</p>' +
        '<p class="mi-body">' + nar.body + '</p>' +
        '<p class="mi-do"><span>할 일</span>' + d.do + ' / <span>피할 일</span>' + dB.dont + '</p>' +
        '</div>';
    }).join('');
    ch.push({
      no: 5, id: 'ch-months', premium: false, title: '월별 실행 전략 12개월',
      teaser: '1월부터 12월까지 간지·점수·할 일·피할 일',
      html: '<p class="ch-lead">2027년 12개월을 절입(절기) 기준 월주로 나눠 점수와 행동 포인트를 정리했습니다. 가장 좋은 달은 <strong>' + best[0].month + '월·' + best[1].month + '월</strong>, 조심할 달은 <strong>' + ca.month + '월</strong>입니다.</p>' + monthItems
    });

    /* ---------- CH 06 재물 ---------- */
    var wTop = ctx.top.wealth, wLow = ctx.top.wealthLow;
    var jaeInfo = ELEM_INFO[relElem(ctx.saju.dayElem, '재성')];
    var jaeCnt = ctx.saju.counts[relElem(ctx.saju.dayElem, '재성')];
    ch.push({
      no: 6, id: 'ch-wealth', premium: false, title: '재물 · 투자 타이밍',
      teaser: '재물 ' + s.wealth + '점 · ' + wTop[0].month + '·' + wTop[1].month + '월에 흐름 최고',
      html:
        '<div class="score-line"><span class="sl-k">재물 점수</span><span class="sl-v"><strong>' + s.wealth + '</strong>점 · ' + gradeOf(s.wealth) + '</span></div>' +
        '<p class="ch-lead">' + ctx.input.callName + '에게 재물은 일간이 직접 다루는 <strong>' + jaeInfo.h + ' ' + jaeInfo.ko + '</strong> 기운과 연결됩니다. 사주에 ' + jaeInfo.ko + ' 기운이 <strong>' + jaeCnt + '개</strong> 들어 있고, 2027 정미년의 기운은 ' + (ctx.relations2027.fav > 0 ? '재물의 흐름을 밀어 주는 쪽' : '재물을 서두르기보다 관리하는 쪽') + '으로 작용합니다.</p>' +
        '<h4>2027년 재물의 창(窓)</h4><div class="three-months">' +
        wTop.map(function (m, i) { return '<div class="tm-card"><span class="tm-i">' + (i + 1) + '</span><strong>' + m.month + '월 · ' + m.pillarKo + '</strong><span class="tm-s">' + m.field.wealth + '점</span></div>'; }).join('') +
        '</div><p>재물 흐름이 가장 좋은 달은 <strong>' + wTop[0].month + '월</strong>, 이어 <strong>' + wTop[1].month + '월</strong>과 <strong>' + wTop[2].month + '월</strong>입니다. 이 달들에는 연봉·단가 협의, 계약, 미수금 정리처럼 "값을 정하는 일"을 배치해 보세요. 반대로 <strong>' + wLow.month + '월(' + wLow.field.wealth + '점)</strong>에는 큰 지출과 확장을 미루고 고정비부터 점검하는 편이 좋습니다.</p>' +
        '<h4>2027년 재물 3원칙</h4><ol class="num-list">' +
        '<li><strong>' + wTop[0].month + '월에 값을 정하기.</strong> ' + wTop[0].month + '월 ' + wTop[0].pillarKo + '의 기운을 타고 협상·계약·단가 조정을 모아 두면 흐름이 자연스럽습니다.</li>' +
        '<li><strong>' + wLow.month + '월은 지키기.</strong> ' + wLow.month + '월에는 새 구독·할부·충동 지출을 멈추고, 나가는 돈의 목록을 먼저 적어 보세요.</li>' +
        '<li><strong>수입이 늘어난 달에도 먼저 떼어 두기.</strong> 당신에게 부족한 ' + ctx.saju.weakestKo + ' 기운을 채우는 습관으로, 수입의 10~20%는 들어온 날 바로 별도 계좌에 옮겨 두는 것이 좋습니다.</li>' +
        '</ol>' +
        '<p class="fine">이 내용은 전통 명리 관점의 참고이며, 특정 금융 상품·종목의 투자 권유나 자문이 아닙니다. 투자·계약 결정은 본인의 판단과 전문가의 도움을 받으세요.</p>'
    });

    /* ---------- CH 07 연애 ---------- */
    var lTop = ctx.top.love, lLow = ctx.top.loveLow;
    var fi = ELEM_INFO[ctx.saju.favElem];
    ch.push({
      no: 7, id: 'ch-love', premium: false, title: '연애 · 인연 · 귀인',
      teaser: '연애 ' + s.love + '점 · ' + lTop[0].month + '·' + lTop[1].month + '월 인연의 문',
      html:
        '<div class="score-line"><span class="sl-k">연애 점수</span><span class="sl-v"><strong>' + s.love + '</strong>점 · ' + gradeOf(s.love) + '</span></div>' +
        '<p class="ch-lead">연애운은 일간을 감싸 주는 ' + ELEM_H[(ctx.saju.dayElem + 4) % 5] + ' ' + ELEM_KO[(ctx.saju.dayElem + 4) % 5] + ' 기운과, 2027 未가 띠·일지와 맺는 <strong>' + yRel.label + '</strong>·<strong>' + dRel.label + '</strong> 관계에서 함께 읽습니다.</p>' +
        '<p>2027년 인연의 기운이 가장 밝은 달은 <strong>' + lTop[0].month + '월</strong>과 <strong>' + lTop[1].month + '월</strong>, 이어 <strong>' + lTop[2].month + '월</strong>입니다. 반대로 <strong>' + lLow.month + '월</strong>에는 사소한 서운함이 쌓이기 쉬우니, 감정을 추측하지 말고 말로 확인하는 편이 좋습니다.</p>' +
        '<h4>' + (yRel.tone >= 1.5 ? '올해는 사람이 기회를 데려옵니다' : (yRel.tone <= -1 ? '올해는 관계의 거리 조절이 핵심입니다' : '올해는 꾸준한 리듬이 인연을 만듭니다')) + '</h4>' +
        '<p>' + (yRel.tone >= 1.5
          ? '띠가 未와 ' + yRel.label + '을 이루는 해입니다. 소개, 모임, 협업처럼 "사람을 통해" 이어지는 인연이 특히 잘 붙습니다. ' + lTop[0].month + '월에는 약속을 미루지 말고 얼굴을 내비치는 것이 좋습니다.'
          : (yRel.tone <= -1
            ? '띠가 未와 ' + yRel.label + '을 이루는 해입니다. 가까운 사이일수록 작은 오해가 커지기 쉬우니, 기대를 말로 표현하고 상대의 속도도 존중해 주세요. ' + lTop[0].month + '·' + lTop[1].month + '월에는 분위기가 부드러워지는 달이라 짧은 여행이나 식사 자리가 도움이 됩니다.'
            : '특별한 충돌 없이 잔잔하게 흐르는 해입니다. 큰 이벤트보다 꾸준한 연락과 작은 약속이 신뢰를 쌓습니다. ' + lTop[0].month + '월과 ' + lTop[1].month + '월에 새로운 자리나 모임에 나가 보면 좋은 인연이 닿기 쉽습니다.')) + '</p>' +
        '<p><strong>솔로라면</strong> — ' + lTop[0].month + '월과 ' + lTop[1].month + '월에 ' + fi.direction + ' 쪽 모임·소개·취미 활동에서 인연이 닿기 쉽습니다. 먼저 다가가는 쪽이 유리합니다. <strong>연인이 있다면</strong> — ' + lLow.month + '월에 감정의 온도차가 생기지 않도록, 중요한 이야기는 낮 시간에 얼굴을 보고 나누세요.</p>' +
        '<div class="callout"><span class="co-k">귀인(貴人)의 결</span><p>2027년 당신에게 힘이 되는 사람은 <strong>' + fi.h + ' ' + fi.ko + '</strong> 기질 — ' + fi.trait + '의 성격을 가진 사람입니다. ' + fi.direction + ' 방향, ' + fi.time + '에 인연이 닿기 쉬우며, ' + fi.colorName + ' 계열 소품이 대화의 문을 열어 줍니다.</p></div>'
    });

    /* ---------- CH 08 직장 ---------- */
    var kTop = ctx.top.work, kLow = ctx.top.workLow;
    ch.push({
      no: 8, id: 'ch-work', premium: false, title: '직장 · 이직 · 커리어',
      teaser: '직장 ' + s.work + '점 · ' + kTop[0].month + '·' + kTop[1].month + '월 제안·이직 적기',
      html:
        '<div class="score-line"><span class="sl-k">직장 점수</span><span class="sl-v"><strong>' + s.work + '</strong>점 · ' + gradeOf(s.work) + '</span></div>' +
        '<p class="ch-lead">직장운은 나를 규율하는 관성(官星) 기운과 2027 정미년의 상성으로 읽습니다. 당신의 사주에는 관성에 해당하는 <strong>' + ELEM_H[(ctx.saju.dayElem + 3) % 5] + ' ' + ELEM_KO[(ctx.saju.dayElem + 3) % 5] + '</strong> 기운이 <strong>' + ctx.saju.counts[(ctx.saju.dayElem + 3) % 5] + '개</strong> 있습니다.</p>' +
        '<p>직장 흐름이 가장 좋은 달은 <strong>' + kTop[0].month + '월</strong>, <strong>' + kTop[1].month + '월</strong>, <strong>' + kTop[2].month + '월</strong>입니다. 이직·부서 이동·역할 확대를 생각하고 있다면 서류와 포트폴리오는 그 전달에 끝내 두고, ' + kTop[0].month + '월에 면접·제안을 배치하는 편이 좋습니다.</p>' +
        '<h4>2027년 커리어 키워드</h4><p>' + (relF === '관성' || relE === '관성'
          ? '관성의 기운이 들어오는 해입니다. 승진·평가·자격처럼 공식적인 자리에서 결과가 나기 쉬운 대신, 책임의 부담도 커집니다. 해야 할 일을 문서로 남겨 책임의 범위를 분명히 하는 것이 핵심입니다.'
          : (relF === '식상' || relE === '식상'
            ? '식상의 기운이 들어오는 해입니다. 기획·발표·콘텐츠처럼 내 생각을 밖으로 드러내는 일에서 좋은 평가가 옵니다. 다만 말이 앞서지 않도록, 제안에는 숫자와 일정을 붙여 주세요.'
            : (relF === '재성' || relE === '재성'
              ? '재성의 기운이 들어오는 해입니다. 성과가 눈에 보이는 결과로 이어지기 쉽고, 성과급·단가·계약처럼 "값"을 정하는 자리가 생깁니다. 결과를 기록으로 남기는 습관이 다음 기회를 부릅니다.'
              : (relF === '인성' || relE === '인성'
                ? '인성의 기운이 들어오는 해입니다. 자격증·교육·문서 작업처럼 실력을 쌓는 일에 힘이 실립니다. 배운 것을 업무에 바로 적용해 성과로 보여 주는 것이 중요합니다.'
                : '비화의 기운이 들어오는 해입니다. 함께 일하는 동료·동업의 힘이 커지기 쉽고, 내 주장만 앞세우면 마찰이 생길 수 있습니다. 역할을 나누고 기록으로 남기세요.')))) + '</p>' +
        '<p><strong>피할 달:</strong> ' + kLow.month + '월(' + kLow.field.work + '점)에는 사직·계약 해지·감정적인 상사 응대를 미루고, ' + kTop[0].month + '월에 다시 움직이는 편이 안전합니다.</p>'
    });

    /* ---------- CH 09 건강 ---------- */
    var hTop = ctx.top.health, hLow = ctx.top.healthLow;
    var weakInfo = ELEM_INFO[ctx.saju.weakest];
    var elemBody = ['눈·힘줄·스트레스성 긴장', '심장·혈액순환·수면의 온도', '소화·체중·근육의 밀도', '호흡기·피부·건조함', '신장·요통·수분 대사'];
    ch.push({
      no: 9, id: 'ch-health', premium: false, title: '건강 · 멘탈 케어',
      teaser: '건강 ' + s.health + '점 · ' + hLow.month + '월 컨디션 관리 주의',
      html:
        '<div class="score-line"><span class="sl-k">건강 점수</span><span class="sl-v"><strong>' + s.health + '</strong>점 · ' + gradeOf(s.health) + '</span></div>' +
        '<p class="ch-lead">건강운은 오행의 균형도(' + ctx.saju.balance + '점)와 가장 부족한 기운을 기준으로 읽습니다. 사주에서 가장 적은 기운은 <strong>' + weakInfo.h + ' ' + weakInfo.ko + '(' + ctx.saju.counts[ctx.saju.weakest] + '개)</strong>입니다.</p>' +
        '<p>전통 명리에서는 ' + weakInfo.ko + ' 기운이 ' + elemBody[ctx.saju.weakest] + '과 묶여 설명됩니다. 컨디션이 흔들릴 때 이 부분을 먼저 살펴보라는 신호로 읽으면 됩니다. 가장 컨디션 흐름이 좋은 달은 <strong>' + hTop[0].month + '월</strong>과 <strong>' + hTop[1].month + '월</strong>, 신경 써야 할 달은 <strong>' + hLow.month + '월</strong>입니다.</p>' +
        '<h4>2027년 멘탈·체력 3가지 습관</h4><ol class="num-list">' +
        '<li><strong>수면 시간을 고정하기.</strong> ' + hLow.month + '월처럼 일정이 몰리는 달일수록 잠드는 시각을 먼저 지키세요.</li>' +
        '<li><strong>' + weakInfo.ko + ' 기운을 채우는 움직임.</strong> ' + (ctx.saju.weakest === 0 ? '산책·스트레칭처럼 몸을 늘여 주는 가벼운 운동' : ctx.saju.weakest === 1 ? '햇빛을 쬐는 낮 산책과 짧은 유산소' : ctx.saju.weakest === 2 ? '규칙적인 식사와 걷기' : ctx.saju.weakest === 3 ? '호흡을 고르는 유산소와 실내 습도 관리' : '물을 자주 마시고 허리·하체를 풀어 주는 스트레칭') + '을 주 3회, 20분씩.</li>' +
        '<li><strong>한 달에 한 번은 비우는 주말.</strong> ' + hTop[0].month + '월과 ' + hTop[1].month + '월에 새 루틴을 시작하면 오래갑니다.</li>' +
        '</ol>' +
        '<p class="fine">이 내용은 전통 오행 관점의 참고이며 의학적 진단·치료 조언이 아닙니다. 증상이 있으면 의료 전문가와 상담하세요.</p>'
    });

    /* ---------- CH 10 행운 + 체크리스트 ---------- */
    var luck = ctx.luck;
    var checklist = [
      '새해 목표는 3개 이하로 추리기 — 1월 첫째 주에 2시간만 써서 정리',
      best[0].month + '월: 가장 중요한 결정·계약·제안을 이 달에 배치하기',
      best[1].month + '월: 새 시도·새 인연·새 학습을 꺼내 보기',
      ca.month + '월: 큰 지출·계약·감정적 결정은 보름 뒤로 미루기',
      wTop[0].month + '월: 수입·지출을 결산하고 값 협상 타이밍 잡기',
      kTop[0].month + '월: 이직·직무 제안서와 포트폴리오 손보기',
      lTop[0].month + '월: 소개·모임·약속에 얼굴 내비치기',
      '매달 마지막 주: 다음 달 꼭 해야 할 일 3가지만 달력에 표시',
      '행운의 색 ' + luck.colorName + ' 소품 1개를 책상이나 가방에 두기',
      '12월: 한 해 결산 노트 1장 쓰고 2028년 예산·일정 준비'
    ];
    ch.push({
      no: 10, id: 'ch-luck', premium: false, title: '행운의 색·숫자·방위 & 액션 체크리스트',
      teaser: '행운 포인트 5가지 + 2027년 체크리스트 10개',
      html:
        '<div class="luck-grid">' +
        '<div class="luck-card"><span class="lk-k">행운의 색</span><span class="lk-swatch" style="background:' + luck.colorHex + '"></span><strong>' + luck.colorName + '</strong><span class="lk-h">' + luck.colorHex + '</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 숫자</span><strong>' + luck.number + '</strong><span class="lk-h">' + ELEM_H[luck.elem] + ' ' + ELEM_KO[luck.elem] + ' 기운</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 방위</span><strong>' + luck.direction + '</strong><span class="lk-h">책상·자리 배치 참고</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 시간</span><strong>' + luck.time + '</strong><span class="lk-h">중요한 일정 참고</span></div>' +
        '<div class="luck-card"><span class="lk-k">행운의 아이템</span><strong>' + luck.item + '</strong><span class="lk-h">' + luck.basis + '</span></div>' +
        '</div>' +
        '<h4>2027년 액션 체크리스트</h4><ul class="check-list">' + checklist.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>' +
        '<p class="fine">행운 포인트는 오행의 부족·과다를 바탕으로 한 상징 조언입니다. 결과를 보장하지 않습니다.</p>'
    });

    /* ---------- CH 11 (프리미엄) ---------- */
    var extraElem = ctx.saju.strongest, lackElem = ctx.saju.weakest;
    ch.push({
      no: 11, id: 'ch-premium-saju', premium: true, title: '평생 사주 오행 심층',
      teaser: '일간의 결 · 과다 기운 · 부족 기운 · 타고난 강점과 보완점',
      html:
        '<p class="ch-lead">이 장은 2027년을 벗어나 타고난 사주 구조 자체를 읽습니다. 일간 <strong>' + ctx.saju.dayStemHanja + ' ' + ctx.saju.dayStemKo + '(' + ctx.saju.dayElemKo + ')</strong> — ' + ctx.saju.dayMasterImg + '의 결을 중심으로 오행의 과다(過多)와 부족(不足)을 정리했습니다.</p>' +
        '<h4>일간의 결 — ' + ctx.saju.dayMasterImg + '</h4><ul class="dot-list">' + ctx.saju.dayMasterTraits.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><p>' + ctx.saju.dayMasterCaution + '</p>' +
        '<h4>많은 기운 — ' + ELEM_H[extraElem] + ' ' + ELEM_KO[extraElem] + ' (' + ctx.saju.counts[extraElem] + '개)</h4><p>' + ELEM_H[extraElem] + ' ' + ELEM_KO[extraElem] + '의 기운이 강하게 자리하면 ' + ELEM_INFO[extraElem].trait + ' 쪽 성향이 장점으로 드러나지만, 같은 방향으로만 밀어붙이면 지치기 쉽습니다. 일할 때는 성과를 기록으로 남기고, 관계에서는 상대의 속도를 한 번 더 물어보는 습관이 과다한 기운을 다스립니다.</p>' +
        '<h4>부족한 기운 — ' + ELEM_H[lackElem] + ' ' + ELEM_KO[lackElem] + ' (' + ctx.saju.counts[lackElem] + '개)</h4><p>' + ELEM_H[lackElem] + ' ' + ELEM_KO[lackElem] + '의 기운은 타고난 약점이라기보다, 의식적으로 채워 줄 때 균형이 완성되는 영역입니다. 부족한 기운과 같은 결의 사람·공간·습관을 가까이 두는 것이 가장 현실적인 보완법입니다. ' + ELEM_INFO[lackElem].direction + '을 향한 자리, ' + ELEM_INFO[lackElem].colorName + ' 색, ' + ELEM_INFO[lackElem].time + '에 중요한 약속을 두는 것을 시도해 보세요.</p>' +
        '<h4>타고난 강점과 보완점 요약</h4><div class="two-col"><div><span class="tc-k">강점</span><p>' + ctx.saju.dayMasterTraits[0] + '은 오래 유지되는 힘입니다. 어려운 시기에 결국 이 강점으로 다시 일어섭니다.</p></div><div><span class="tc-k">보완점</span><p>' + ctx.saju.dayMasterCaution + '</p></div></div>'
    });

    /* ---------- CH 12 (프리미엄) ---------- */
    var calRows = ctx.months.map(function (m) {
      var d = MONTH_DO[m.sRel];
      var tag = m.isBest ? '★ 최적기' : (m.isCaution ? '▲ 조심' : (m.score >= 70 ? '○ 무난' : '– 정비'));
      return '<tr class="' + (m.isBest ? 'row-best' : '') + (m.isCaution ? ' row-caution' : '') + '"><td>' + m.month + '월</td><td>' + m.pillarHanja + ' ' + m.pillarKo + '</td><td>' + m.score + '점</td><td>' + tag + '</td><td>' + d.do + '</td></tr>';
    }).join('');
    // 2028 戊申 (무신)
    var y2028 = ((2028 - 4) % 60 + 60) % 60; // 44 → 戊申
    var s28 = y2028 % 10, b28 = y2028 % 12;
    var r28a = relKey(ctx.saju.dayElem, STEM_ELEM[s28]);
    var r28b = relKey(ctx.saju.dayElem, BRANCH_ELEM[b28]);
    ch.push({
      no: 12, id: 'ch-calendar', premium: true, title: '월별 액션 캘린더 & 2028 미리보기',
      teaser: '한눈에 보는 12개월 실행표 + 2028 戊申년 초입 + 인쇄용 PDF 안내',
      html:
        '<p class="ch-lead">2027년 12개월을 한 표로 정리했습니다. 인쇄하거나 PDF로 저장해 책상 위에 두고 월초마다 확인하기 좋습니다.</p>' +
        '<div class="cal-wrap"><table class="cal-table"><thead><tr><th>월</th><th>간지</th><th>점수</th><th>구분</th><th>이 달의 실행</th></tr></thead><tbody>' + calRows + '</tbody></table></div>' +
        '<h4>2028 戊申(무신)년 미리보기</h4><p>2028년은 천간 戊(토)와 지지 申(금)이 만난 해입니다. 당신의 일간에는 戊가 <strong>' + REL_KO[r28a] + '</strong>, 申이 <strong>' + REL_KO[r28b] + '</strong>으로 들어옵니다. 2027년에 ' + ctx.keywords[0] + '를 잘 정리해 둔다면, 2028년은 그 결실을 다른 형태로 바꾸는 해가 됩니다. 2027년 12월에 한 해 결산을 해 두시길 권합니다.</p>' +
        '<h4>인쇄용 PDF 소장</h4><p>이 리포트는 브라우저 인쇄 기능으로 PDF로 저장할 수 있습니다. 아래 버튼을 누르면 인쇄용 레이아웃이 열리고, ' + (ctx.input.name ? ctx.input.name : '당신') + '님의 2027 리포트 전체를 24쪽 분량의 소장본으로 만들 수 있습니다.</p>' +
        '<p class="fine">2028 미리보기는 戊申년의 간지와 일간 관계만 반영한 간이 해설입니다.</p>'
    });

    return ch;
  }

  /* ============================================================
   * 6. 공개 API
   * ============================================================ */
  global.FortuneEngine = {
    analyze: analyze,
    lunarToSolar: lunarToSolar,
    isValidLunar: isValidLunar,
    // 테스트용 내부 함수
    _internals: {
      jdn: jdn, yearPillar: yearPillar, monthPillar: monthPillar, dayPillar: dayPillar,
      hourPillar: hourPillar, branchRelation: branchRelation, relKey: relKey,
      lunarAbsDays: lunarAbsDays, solarAbsDays: solarAbsDays, lunarMonthDays: lunarMonthDays, lunarYearDays: lunarYearDays, lunarLeapMonth: lunarLeapMonth, lunarDaysBeforeBaseYear: lunarDaysBeforeBaseYear,
      STEMS: STEMS, STEMS_H: STEMS_H, BRANCHES: BRANCHES, BRANCHES_H: BRANCHES_H,
      ANIMALS: ANIMALS, ZODIAC_2027: ZODIAC_2027, ELEM_INFO: ELEM_INFO, gradeOf: gradeOf
    }
  };
})(window);
