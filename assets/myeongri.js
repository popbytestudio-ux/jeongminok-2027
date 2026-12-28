/*
 * 정미록 (JEONGMINOK) — 정통 사주명리학 엔진 v2 (Myeongri)
 * ==================================================================
 * 100% 브라우저 로컬 계산. 서버 전송·저장 없음.
 *
 * 담당 범위 (v0.1 간이 규칙 → v2 정통 명리):
 *   1. 지장간(藏干) 12지지 전체 — 본기·중기·여기 일수(30일) 가중 오행 분포
 *   2. 십신(十神) — 일간 기준 천간·지지 본기·지장간 전체의 정확한 십신
 *   3. 12운성(十二運星) — 일간 기준 4주 지지·세운·월운의 12단계
 *   4. 신강/신약 5단계(극신약·신약·중화·신강·극신강) — 득령·득지·득세
 *      + 용신·희신·기신·구신·한신 + 조후(調候) 용신
 *   5. 10년 대운 — 양남음녀 순행 / 음남양녀 역행, 대운수(절입일 ÷ 3),
 *      현재 대운 · 2027년 대운 전환 · 대운 십신/12운성
 *   6. 신살(神殺) — 천을귀인·문창귀인·역마·도화·화개·양인·백호대살·
 *      홍염·괴강·공망 + 2027 정미년 발동 여부
 *   7. 지지 관계 — 육합·삼합·방합·충·형·파·해·원진 + 삼합/방합 성립,
 *      궁(년=조상·사회 / 월=부모·직장 / 일=나·배우자 / 시=자녀·말년) 해석
 *   8. 정밀 절입 시각 — 태양 황경(Meeus 저정밀)으로 12절 절입 시각을
 *      분 단위 근사(KST) → 월주 경계·대운수 정밀 계산
 *
 * 검증: qa/verify_units.py (전통 명리 표 대조) · qa/verify_playwright.py
 */
(function (global) {
  'use strict';

  /* ============================================================
   * 1. 기본 상수
   * ============================================================ */
  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEMS_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];       // 목 화 토 금 수
  var STEM_YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];       // 1=양간

  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCHES_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var BRANCH_YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0];

  var ELEM_KO = ['목', '화', '토', '금', '수'];
  var ELEM_H = ['木', '火', '土', '金', '水'];
  var ELEM_EN = ['wood', 'fire', 'earth', 'metal', 'water'];

  /* ---------- 지장간 (藏干) — 12지지, 일수 합계 30 ----------
   * 각 지지의 지장간: [천간 인덱스, 일수(30일), 역할]
   * 역할 순서: 본기(정기) → 중기 → 여기
   * 출처: 전통 지장간 일수표(三命通會 계열, 한국 만세력 통용)
   */
  var HIDDEN_TABLE = [
    /* 子 */ [[9, 20, '본기'], [8, 10, '여기']],
    /* 丑 */ [[5, 18, '본기'], [7, 3, '중기'], [9, 9, '여기']],
    /* 寅 */ [[0, 16, '본기'], [2, 7, '중기'], [4, 7, '여기']],
    /* 卯 */ [[1, 20, '본기'], [0, 10, '여기']],
    /* 辰 */ [[4, 18, '본기'], [9, 3, '중기'], [1, 9, '여기']],
    /* 巳 */ [[2, 16, '본기'], [6, 7, '중기'], [4, 7, '여기']],
    /* 午 */ [[3, 11, '본기'], [5, 9, '중기'], [2, 10, '여기']],
    /* 未 */ [[5, 18, '본기'], [3, 3, '중기'], [1, 9, '여기']],
    /* 申 */ [[6, 16, '본기'], [8, 7, '중기'], [4, 7, '여기']],
    /* 酉 */ [[7, 20, '본기'], [6, 10, '여기']],
    /* 戌 */ [[4, 18, '본기'], [3, 3, '중기'], [7, 9, '여기']],
    /* 亥 */ [[8, 16, '본기'], [0, 7, '중기'], [4, 7, '여기']]
  ];

  /* ---------- 십신 (十神) ---------- */
  var TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  var TEN_GOD_INFO = {
    '비견': { h: '比肩', group: '비겁', short: '자립·동료', desc: '나와 같은 오행·같은 음양. 자립심과 자기 주장, 동료·경쟁의 기운입니다.' },
    '겁재': { h: '劫財', group: '비겁', short: '추진·승부', desc: '나와 같은 오행·다른 음양. 추진력과 승부욕, 함께 나누는 힘입니다.' },
    '식신': { h: '食神', group: '식상', short: '표현·복록', desc: '내가 낳아 밖으로 내보내는 기운. 표현력·여유·먹을 복을 뜻합니다.' },
    '상관': { h: '傷官', group: '식상', short: '재능·개성', desc: '재능과 개성이 밖으로 뻗는 기운. 말과 표현이 앞서기 쉽습니다.' },
    '편재': { h: '偏財', group: '재성', short: '유동·사업', desc: '내가 다스리는 유동 자산·사업·인복의 기운입니다.' },
    '정재': { h: '正財', group: '재성', short: '안정·봉급', desc: '꾸준히 쌓는 안정적인 재물과 현실 감각의 기운입니다.' },
    '편관': { h: '偏官', group: '관성', short: '권한·압박', desc: '나를 강하게 규율하는 힘. 추진력·권한·외부 압박을 뜻합니다(칠살).' },
    '정관': { h: '正官', group: '관성', short: '명예·직책', desc: '사회적 기준과 책임·명예·공식 지위의 기운입니다.' },
    '편인': { h: '偏印', group: '인성', short: '직관·전문', desc: '나를 생해 주는 기운. 직관·전문성·독특한 배움의 힘입니다.' },
    '정인': { h: '正印', group: '인성', short: '배움·보호', desc: '학문·자격·보호·지원의 기운입니다.' }
  };
  var TEN_GOD_GROUPS = ['비겁', '식상', '재성', '관성', '인성'];
  var GROUP_INFO = {
    '비겁': { elemOff: 0, desc: '나와 같은 기운 — 자립·동료·경쟁' },
    '식상': { elemOff: 1, desc: '내가 내보내는 기운 — 표현·창작·생산' },
    '재성': { elemOff: 2, desc: '내가 다스리는 기운 — 재물·성과·현실' },
    '관성': { elemOff: 3, desc: '나를 규율하는 기운 — 책임·명예·조직' },
    '인성': { elemOff: 4, desc: '나를 채워 주는 기운 — 배움·보호·문서' }
  };

  /* ---------- 12운성 (十二運星) ----------
   * 양간은 순행(+1), 음간은 역행(-1). 0=장생 지지에서 출발.
   */
  var STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var STAGES_H = ['長生', '沐浴', '冠帶', '建祿', '帝王', '衰', '病', '死', '墓', '絕', '胎', '養'];
  var STAGE_INFO = [
    { key: '장생', h: '長生', desc: '새로 태어나 자라나는 기운', tone: 2 },
    { key: '목욕', h: '沐浴', desc: '변화와 유혹, 감각이 열리는 기운', tone: 0 },
    { key: '관대', h: '冠帶', desc: '관을 쓰고 세상에 나서는 성장의 기운', tone: 1.5 },
    { key: '건록', h: '建祿', desc: '스스로 서서 봉록을 받는 자립의 기운', tone: 2 },
    { key: '제왕', h: '帝王', desc: '기운이 정점에 오른 왕성함', tone: 1.5 },
    { key: '쇠', h: '衰', desc: '성장이 멈추고 여무는 기운', tone: -0.5 },
    { key: '병', h: '病', desc: '기력이 약해지고 돌봄이 필요한 기운', tone: -1.5 },
    { key: '사', h: '死', desc: '추진력이 꺾이고 안으로 가라앉는 기운', tone: -2 },
    { key: '묘', h: '墓', desc: '거두어 저장하고 감추는 기운', tone: -1 },
    { key: '절', h: '絕', desc: '끊어지고 다시 시작하는 기운', tone: -1.5 },
    { key: '태', h: '胎', desc: '또 하나의 씨앗이 잉태되는 기운', tone: 0.5 },
    { key: '양', h: '養', desc: '길러지고 준비하는 기운', tone: 1 }
  ];
  // 일간 10천간 → 장생(長生) 지지
  var STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 甲亥 乙午 丙寅 丁酉 戊寅 己酉 庚巳 辛子 壬申 癸卯

  /* ---------- 신살 (神殺) — 십간 기준 ---------- */
  var CHEONEUL = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]]; // 甲戊庚 丑未 / 乙己 子申 / 丙丁 亥酉 / 辛 午寅 / 壬癸 卯巳
  var MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];  // 甲巳 乙午 丙申 丁酉 戊申 己酉 庚亥 辛子 壬寅 癸卯
  var YANGIN = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11];    // 甲卯 乙寅 丙午 丁巳 戊午 己巳 庚酉 辛申 壬子 癸亥
  var BAEKHO = [4, 7, 10, 1, 4, 7, 10, 1, 4, 7];   // 甲辰 乙未 丙戌 丁丑 戊辰 己未 庚戌 辛丑 壬辰 癸未
  var HONGYEOM = [6, 8, 2, 7, 4, 4, 10, 9, 0, 8];  // 甲午 乙申 丙寅 丁未 戊辰 己辰 庚戌 辛酉 壬子 癸申
  var GWEEGANG = [[6, 4], [6, 10], [8, 4], [4, 10]]; // 庚辰 庚戌 壬辰 戊戌

  var SINSAL_INFO = {
    '천을귀인': { h: '天乙貴人', desc: '가장 큰 길한 귀인. 위기에서 손을 내미는 사람, 윗사람의 지원을 뜻합니다.' },
    '문창귀인': { h: '文昌貴人', desc: '학업·시험·글쓰기의 재능과 문서운을 뜻합니다.' },
    '역마살': { h: '驛馬殺', desc: '이동·여행·이사·변화의 기운. 움직일 때 열리는 자리입니다.' },
    '도화살': { h: '桃花殺', desc: '매력·인연·대중의 시선. 연애와 인기의 기운입니다.' },
    '화개살': { h: '華蓋殺', desc: '예술·종교·자기 몰입. 고독과 재능이 함께 오는 기운입니다.' },
    '양인살': { h: '羊刃殺', desc: '강한 결단과 추진력. 과하면 칼날 같은 마찰이 생깁니다.' },
    '백호대살': { h: '白虎大煞', desc: '강한 기세와 변동. 건강과 사고 예방을 한 번 더 살피는 자리입니다.' },
    '홍염살': { h: '紅艶殺', desc: '연애 감성과 매력. 사람을 끄는 분위기의 기운입니다.' },
    '괴강살': { h: '魁罡殺', desc: '남다른 기개와 권위, 강한 자존심의 기운입니다.' },
    '공망': { h: '空亡', desc: '비어 있는 자리. 힘이 덜 실리거나 뜻밖의 결과가 나오기 쉽습니다.' }
  };

  /* ---------- 지지 관계 ---------- */
  var LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];          // 육합
  var CHONG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];          // 충
  var PO = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];             // 파: 子酉 丑辰 寅亥 卯午 巳申 未戌
  var HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];            // 해: 子未 丑午 寅巳 卯辰 申亥 酉戌
  var WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];         // 원진: 子未 丑午 寅酉 卯申 辰亥 巳戌
  var SANHE = [
    { branches: [8, 0, 4], elem: 4, name: '申子辰', elemKo: '수' },
    { branches: [2, 6, 10], elem: 1, name: '寅午戌', elemKo: '화' },
    { branches: [5, 9, 1], elem: 3, name: '巳酉丑', elemKo: '금' },
    { branches: [11, 3, 7], elem: 0, name: '亥卯未', elemKo: '목' }
  ];
  var BANHAP = [
    { branches: [2, 3, 4], elem: 0, name: '寅卯辰', elemKo: '목' },
    { branches: [5, 6, 7], elem: 1, name: '巳午未', elemKo: '화' },
    { branches: [8, 9, 10], elem: 3, name: '申酉戌', elemKo: '금' },
    { branches: [11, 0, 1], elem: 4, name: '亥子丑', elemKo: '수' }
  ];
  var XING_GROUPS = [[2, 5, 8], [1, 10, 7], [0, 3]]; // 寅巳申, 丑戌未, 子卯
  var SELF_XING = [4, 6, 9, 11]; // 辰午酉亥

  var STEM_HAP = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];   // 甲己 乙庚 丙辛 丁壬 戊癸
  var STEM_CHONG = [[0, 6], [1, 7], [2, 8], [3, 9]];         // 甲庚 乙辛 丙壬 丁癸

  var REL_TEXT = {
    '육합': { name: '육합(六合)', tone: 2, desc: '서로 끌어당겨 하나로 묶이는 관계' },
    '삼합': { name: '삼합(三合)', tone: 1.5, desc: '같은 방향으로 기운이 모이는 관계' },
    '방합': { name: '방합(方合)', tone: 1.5, desc: '같은 계절·방위의 기운이 뭉치는 관계' },
    '비화': { name: '비화(比和)', tone: 0.5, desc: '같은 기운이 겹쳐지는 관계' },
    '무난': { name: '무난(無難)', tone: 0, desc: '특별한 합·충 없이 흐르는 관계' },
    '충': { name: '충(沖)', tone: -2, desc: '정면으로 부딪혀 변화를 부르는 관계' },
    '형': { name: '형(刑)', tone: -1.5, desc: '가까울수록 조율이 필요한 마찰 관계' },
    '파': { name: '파(破)', tone: -1, desc: '묶인 것이 틀어지거나 흠이 생기는 관계' },
    '해': { name: '해(害)', tone: -1, desc: '은근한 마찰과 피로가 생기기 쉬운 관계' },
    '원진': { name: '원진(怨嗔)', tone: -1.5, desc: '이유 없이 서운함·서먹함이 생기기 쉬운 관계' }
  };
  // 주(主) 관계 우선순위: 충 → 형 → 해 → 육합 → 삼합 → 방합 → 파 → 원진 → 비화
  var REL_PRIORITY = ['충', '형', '해', '육합', '삼합', '방합', '파', '원진', '비화', '무난'];

  var TERMS = [
    { name: '소한', deg: 285 }, { name: '입춘', deg: 315 }, { name: '경칩', deg: 345 },
    { name: '청명', deg: 15 }, { name: '입하', deg: 45 }, { name: '망종', deg: 75 },
    { name: '소서', deg: 105 }, { name: '입추', deg: 135 }, { name: '백로', deg: 165 },
    { name: '한로', deg: 195 }, { name: '입동', deg: 225 }, { name: '대설', deg: 255 }
  ];

  /* ============================================================
   * 2. 절입 시각 (태양 황경 기반 정밀 근사, KST)
   * ============================================================ */
  var _termCache = {};
  function toRad(d) { return d * Math.PI / 180; }
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function kstTs(y, m, d, hour, min) {
    return Date.UTC(y, m - 1, d, (hour || 0) - 9, min || 0);
  }
  function tsParts(ts) {
    var d = new Date(ts + 9 * 3600000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() };
  }
  function tsToJd(ts) { return ts / 86400000 + 2440587.5; }
  function jdToTs(jd) { return (jd - 2440587.5) * 86400000; }

  // 태양 겉보기 황경 (Meeus, Astronomy Algorithms 저정밀, 오차 ~0.01° ≈ 15분)
  function sunLongitude(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = toRad(M);
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
      + 0.000289 * Math.sin(3 * Mr);
    var omega = 125.04 - 1934.136 * T;
    var lam = L0 + C - 0.00569 - 0.00478 * Math.sin(toRad(omega));
    return ((lam % 360) + 360) % 360;
  }
  function signedDiff(lon, target) { return ((lon - target + 540) % 360) - 180; }

  function termTs(year, idx) {
    var key = year + ':' + idx;
    if (_termCache[key] !== undefined) return _termCache[key];
    var target = TERMS[idx].deg;
    var jd0 = tsToJd(kstTs(year, 1, 1, 0));
    var jd1 = tsToJd(kstTs(year + 1, 1, 1, 0));
    var prev = jd0, fp = signedDiff(sunLongitude(prev), target);
    var res = null;
    for (var jd = jd0 + 1; jd <= jd1; jd += 1) {
      var fc = signedDiff(sunLongitude(jd), target);
      if (fp < 0 && fc >= 0 && fc - fp < 90) {
        var lo = prev, hi = jd;
        for (var it = 0; it < 44; it++) {
          var mid = (lo + hi) / 2;
          if (signedDiff(sunLongitude(mid), target) < 0) lo = mid; else hi = mid;
        }
        res = jdToTs((lo + hi) / 2);
        break;
      }
      prev = jd; fp = fc;
    }
    _termCache[key] = res;
    return res;
  }

  function getTerms(year) {
    var out = [];
    for (var i = 0; i < 12; i++) {
      var ts = termTs(year, i);
      out.push({ idx: i, name: TERMS[i].name, deg: TERMS[i].deg, order: i === 0 ? 12 : i, ts: ts, kst: tsParts(ts), gy: year });
    }
    return out;
  }

  // 12절 경계 중 생일 시각 직전·직후 절입
  function getBoundaries(ts) {
    var y = tsParts(ts).y;
    var list = [];
    [y - 1, y, y + 1].forEach(function (gy) {
      getTerms(gy).forEach(function (t) { list.push(t); });
    });
    list.sort(function (a, b) { return a.ts - b.ts; });
    var prev = null, next = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].ts <= ts) prev = list[i];
      if (list[i].ts > ts) { next = list[i]; break; }
    }
    return { prev: prev, next: next, list: list, monthOrder: prev ? prev.order : 1 };
  }

  function sajuYearOf(ts) {
    var y = tsParts(ts).y;
    var ipchun = termTs(y, 1);
    return ts >= ipchun ? y : y - 1;
  }

  /* ============================================================
   * 3. 사주 간지 계산 (정밀 절입 기준)
   * ============================================================ */
  function yearPillar(y, m, d, hour) {
    var ts = kstTs(y, m, d, hour === undefined || hour === null ? 12 : hour, 0);
    var sy = sajuYearOf(ts);
    var idx = ((sy - 4) % 60 + 60) % 60;
    return { idx: idx, stem: idx % 10, branch: idx % 12, year: sy };
  }
  function monthPillar(y, m, d, hour) {
    var ts = kstTs(y, m, d, hour === undefined || hour === null ? 12 : hour, 0);
    var sy = sajuYearOf(ts);
    var b = getBoundaries(ts);
    var k = b.prev.order; // 1=인월 .. 12=축월
    var ys = (((sy - 4) % 10) + 10) % 10;
    var stem = ((ys * 2 + 2) + (k - 1)) % 10;
    var branch = (k + 1) % 12;
    return { stem: stem, branch: branch, order: k, jeol: b.prev.name, nextJeol: b.next.name };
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
  function pillarIndex(stem, branch) {
    for (var i = 0; i < 60; i++) if (i % 10 === stem && i % 12 === branch) return i;
    return 0;
  }

  /* ============================================================
   * 4. 지장간 · 십신 · 12운성
   * ============================================================ */
  function hiddenOf(branch) {
    return HIDDEN_TABLE[branch].map(function (row) {
      var stem = row[0];
      return {
        stem: stem, stemKo: STEMS[stem], hanja: STEMS_H[stem],
        days: row[1], pct: Math.round(row[1] / 30 * 1000) / 10,
        role: row[2], elem: STEM_ELEM[stem], elemKo: ELEM_KO[STEM_ELEM[stem]]
      };
    });
  }
  function mainStemOf(branch) { return HIDDEN_TABLE[branch][0][0]; }
  function mainBranchElem(branch) { return BRANCH_ELEM[branch]; }

  // 십신: 일간(dayStem) 기준 다른 천간(otherStem)
  function tenGod(dayStem, otherStem) {
    var dEl = STEM_ELEM[dayStem], oEl = STEM_ELEM[otherStem];
    var diff = (oEl - dEl + 5) % 5;
    var same = (dayStem % 2) === (otherStem % 2);
    switch (diff) {
      case 0: return same ? '비견' : '겁재';
      case 1: return same ? '식신' : '상관';
      case 2: return same ? '편재' : '정재';
      case 3: return same ? '편관' : '정관';
      case 4: return same ? '편인' : '정인';
    }
    return '비견';
  }
  function tenGodGroup(name) { return TEN_GOD_INFO[name] ? TEN_GOD_INFO[name].group : '비겁'; }
  function groupOfElem(dayElem, elem) {
    var diff = (elem - dayElem + 5) % 5;
    return TEN_GOD_GROUPS[diff]; // 0 비겁 1 식상 2 재성 3 관성 4 인성
  }
  function elemOfGroup(dayElem, group) {
    var off = { '비겁': 0, '식상': 1, '재성': 2, '관성': 3, '인성': 4 }[group];
    return (dayElem + off) % 5;
  }

  // 12운성: 일간 → 지지
  function twelveStage(dayStem, branch) {
    var dir = (dayStem % 2 === 0) ? 1 : -1; // 양간 순행, 음간 역행
    var idx = (((branch - STAGE_START[dayStem]) * dir) % 12 + 12) % 12;
    return { index: idx, name: STAGES[idx], hanja: STAGES_H[idx], tone: STAGE_INFO[idx].tone, desc: STAGE_INFO[idx].desc };
  }

  /* ============================================================
   * 5. 지장간 가중 오행 분포 · 신강/신약 · 용신
   * ============================================================ */
  // pillars: [{stem, branch}, ...] (년·월·일·시)
  function weightedElements(pillars) {
    var stemW = [0, 0, 0, 0, 0], branchW = [0, 0, 0, 0, 0];
    pillars.forEach(function (p) { stemW[STEM_ELEM[p.stem]] += 1; });
    pillars.forEach(function (p) {
      HIDDEN_TABLE[p.branch].forEach(function (row) {
        branchW[STEM_ELEM[row[0]]] += row[1] / 30;
      });
    });
    var weights = [0, 0, 0, 0, 0];
    var total = 0;
    for (var i = 0; i < 5; i++) { weights[i] = stemW[i] + branchW[i]; total += weights[i]; }
    var pct = weights.map(function (w) { return Math.round(w / total * 1000) / 10; });
    return { stem: stemW, branch: branchW, weights: weights, total: total, pct: pct };
  }

  function supportShare(branch, dayElem) {
    var inElem = (dayElem + 4) % 5;
    var s = 0;
    HIDDEN_TABLE[branch].forEach(function (row) {
      var e = STEM_ELEM[row[0]];
      if (e === dayElem || e === inElem) s += row[1] / 30;
    });
    return s;
  }

  function strengthOf(pillars) {
    var dayStem = pillars[2].stem, dayElem = STEM_ELEM[dayStem];
    var inElem = (dayElem + 4) % 5;
    var deungRyeong = supportShare(pillars[1].branch, dayElem);
    var deungJi = supportShare(pillars[2].branch, dayElem);
    var otherSupport = 0, units = 0;
    pillars.forEach(function (p, i) {
      if (i === 2) return; // 일간(나 자신) 제외, 일지는 득지로 따로 계산
      if (i !== 1) {
        units += 1;
        if (STEM_ELEM[p.stem] === dayElem || STEM_ELEM[p.stem] === inElem) otherSupport += 1;
      }
      if (i === 0 || i === 3) {
        units += 1;
        otherSupport += supportShare(p.branch, dayElem);
      }
    });
    var deungSe = units ? otherSupport / units : 0;
    var index = Math.round((0.4 * deungRyeong + 0.2 * deungJi + 0.4 * deungSe) * 100);
    var level;
    if (index < 22) level = '극신약';
    else if (index < 40) level = '신약';
    else if (index <= 60) level = '중화';
    else if (index <= 78) level = '신강';
    else level = '극신강';

    var w = weightedElements(pillars);
    var supportW = w.weights[dayElem] + w.weights[inElem];
    var drainW = w.total - supportW;
    return {
      index: index, level: level,
      deungRyeong: Math.round(deungRyeong * 100), deungJi: Math.round(deungJi * 100), deungSe: Math.round(deungSe * 100),
      supportW: Math.round(supportW * 100) / 100, drainW: Math.round(drainW * 100) / 100,
      supportPct: Math.round(supportW / w.total * 1000) / 10,
      dayElem: dayElem, inElem: inElem,
      hasRyeong: deungRyeong >= 0.5, hasJi: deungJi >= 0.5, hasSe: deungSe >= 0.5
    };
  }

  var STRENGTH_TEXT = {
    '극신약': '일간이 받쳐 주는 기운이 매우 적어, 나를 채워 주는 인성·비겁의 도움이 절실한 구조입니다. 무리한 확장보다 배움·휴식·좋은 관계로 나를 세우는 것이 먼저입니다.',
    '신약': '일간이 약한 편으로, 주변 환경과 사람의 영향을 크게 받습니다. 인성·비겁으로 힘을 보강하고, 재성·관성의 부담을 나눠 가지는 것이 균형의 열쇠입니다.',
    '중화': '일간의 힘이 치우치지 않고 균형을 이룹니다. 상황에 따라 밀고 나가기도, 물러서기도 하며 식상·재성으로 흐름을 여는 것이 좋습니다.',
    '신강': '일간이 힘이 넘치는 편으로, 밖으로 덜어 내고 표현하는 식상·재성의 기운이 균형을 만듭니다. 고집과 과열을 경계하면 큰 추진력이 됩니다.',
    '극신강': '일간의 기운이 매우 강합니다. 힘을 안으로만 쌓아 두면 답답해지기 쉬우니, 식상으로 표현하고 재성으로 결실을 만들며 관성으로 절제하는 연습이 필요합니다.'
  };

  function yongshinOf(pillars, strength, weighted) {
    var dayElem = strength.dayElem;
    var w = weighted.weights;
    var yongKey, huiKey, guKey, hanKey;
    if (strength.level === '신강' || strength.level === '극신강') {
      yongKey = '식상'; huiKey = '재성'; guKey = '관성'; hanKey = '비겁';
    } else if (strength.level === '신약' || strength.level === '극신약') {
      yongKey = '인성'; huiKey = '비겁'; guKey = '재성'; hanKey = '관성';
    } else {
      yongKey = '식상'; huiKey = '재성'; guKey = '관성'; hanKey = '인성';
    }
    var yong = elemOfGroup(dayElem, yongKey);
    var hui = elemOfGroup(dayElem, huiKey);
    var gu = elemOfGroup(dayElem, guKey);
    var han = elemOfGroup(dayElem, hanKey);

    // 기신 = 가장 과다한 불리 오행
    var giCandidates = [];
    for (var e = 0; e < 5; e++) if (e !== yong && e !== hui) giCandidates.push(e);
    giCandidates.sort(function (a, b) { return w[b] - w[a] || a - b; });
    var gi = giCandidates[0];
    var guFinal = giCandidates[1];
    var hanFinal = giCandidates[2];
    // 구신·한신은 관계 기준 라벨과 함께
    var giRel = groupOfElem(dayElem, gi);
    var guRel = groupOfElem(dayElem, guFinal);
    var hanRel = groupOfElem(dayElem, hanFinal);

    // 조후용신: 여름(巳午未) → 水, 겨울(亥子丑) → 火
    var mb = pillars[1].branch;
    var johu = null, johuReason = '';
    if (mb === 5 || mb === 6 || mb === 7) {
      johu = 4;
      johuReason = '여름(巳午未월) 출생으로 열기를 식혀 줄 水 기운이 조후의 열쇠입니다.';
    } else if (mb === 11 || mb === 0 || mb === 1) {
      johu = 1;
      johuReason = '겨울(亥子丑월) 출생으로 한기를 데워 줄 火 기운이 조후의 열쇠입니다.';
    } else {
      johuReason = '봄·가을 출생으로 계절의 치우침이 크지 않아 조후 보정은 약하게 봅니다.';
    }
    var johuConflict = (johu !== null && johu === gi);
    var johuAligned = (johu !== null && (johu === yong || johu === hui));

    var yongSource = (strength.level === '신강' || strength.level === '극신강') ? '신강 → 식상으로 덜어 냄'
      : ((strength.level === '신약' || strength.level === '극신약') ? '신약 → 인성으로 채움' : '중화 → 식상으로 펼침');
    return {
      yong: yong, hui: hui, gi: gi, gu: guFinal, han: hanFinal,
      yongRel: yongKey, huiRel: huiKey, giRel: giRel, guRel: guRel, hanRel: hanRel,
      johu: johu, johuReason: johuReason, johuConflict: johuConflict, johuAligned: johuAligned,
      source: yongSource,
      giWeight: Math.round(w[gi] * 100) / 100,
      yongWeight: Math.round(w[yong] * 100) / 100
    };
  }

  /* ============================================================
   * 6. 10년 대운 (大運)
   * ============================================================ */
  var DAEUN_STAGE_NOTE = {
    '장생': '새로운 일이 싹트는', '목욕': '환경이 바뀌고 감각이 열리는', '관대': '관을 쓰고 자리 잡는',
    '건록': '스스로 서서 봉록을 얻는', '제왕': '기운이 정점에 오르는', '쇠': '여물고 정리하는',
    '병': '기력이 약해져 돌봄이 필요한', '사': '추진이 꺾이고 안으로 가라앉는', '묘': '거두어 저장하는',
    '절': '끊어지고 다시 시작하는', '태': '새 씨앗을 품는', '양': '길러지고 준비하는'
  };

  function daeunOf(o) {
    // o: {birthTs, yearStem, monthStem, monthBranch, dayStem, gender, birthYear}
    var yearStem = o.yearStem;
    var forward = ((yearStem % 2 === 0) && o.gender === 'male') || ((yearStem % 2 === 1) && o.gender === 'female');
    var bounds = getBoundaries(o.birthTs);
    var days = forward ? (bounds.next.ts - o.birthTs) / 86400000 : (o.birthTs - bounds.prev.ts) / 86400000;
    if (days < 0) days = 0;
    var totalMonths = days * 4; // 1일 = 4개월
    var startYears = Math.floor(totalMonths / 12);
    var startMonths = Math.floor(totalMonths % 12 + 1e-9);
    if (startMonths >= 12) { startYears += 1; startMonths = 0; }
    var startAgeExact = startYears + startMonths / 12;

    var monthIdx = pillarIndex(o.monthStem, o.monthBranch);
    var dir = forward ? 1 : -1;
    var list = [];
    for (var k = 1; k <= 10; k++) {
      var idx = ((monthIdx + dir * k) % 60 + 60) % 60;
      var st = idx % 10, br = idx % 12;
      var tgS = tenGod(o.dayStem, st);
      var tgB = tenGod(o.dayStem, mainStemOf(br));
      var stage = twelveStage(o.dayStem, br);
      var a0 = startAgeExact + (k - 1) * 10;
      list.push({
        k: k, idx: idx, stem: st, branch: br,
        pillarKo: STEMS[st] + BRANCHES[br], hanja: STEMS_H[st] + BRANCHES_H[br],
        stemElem: STEM_ELEM[st], branchElem: BRANCH_ELEM[br],
        stemTenGod: tgS, branchTenGod: tgB,
        stage: stage.name, stageHanja: stage.hanja,
        startAge: Math.round(a0 * 10) / 10, endAge: Math.round((a0 + 10) * 10) / 10,
        startLabel: ageLabel(a0), endLabel: ageLabel(a0 + 10)
      });
    }
    function ageLabel(a) {
      var y = Math.floor(a + 1e-9), m = Math.round((a - y) * 12);
      if (m === 12) { y += 1; m = 0; }
      return y + '세' + (m > 0 ? ' ' + m + '개월' : '');
    }
    function daeunAt(targetTs) {
      var age = (targetTs - o.birthTs) / (365.2425 * 86400000);
      var ageR = Math.round(age * 10) / 10;
      var current = null, beforeFirst = true, idxOf = -1;
      for (var i = 0; i < list.length; i++) {
        if (age >= list[i].startAge && age < list[i].endAge) { current = list[i]; idxOf = i; beforeFirst = false; break; }
      }
      if (age < startAgeExact) beforeFirst = true;
      return { age: ageR, current: current, index: idxOf, beforeFirst: beforeFirst };
    }
    // 대운 전환일 계산: birthTs + startAge*365.2425일
    function startTsOf(d) { return o.birthTs + d.startAge * 365.2425 * 86400000; }
    function transitionsInYear(year) {
      var y0 = kstTs(year, 1, 1, 0), y1 = kstTs(year + 1, 1, 1, 0);
      var out = [];
      list.forEach(function (d, i) {
        var ts = startTsOf(d);
        if (ts >= y0 && ts < y1) {
          var p = tsParts(ts);
          out.push({ d: d, from: i > 0 ? list[i - 1] : null, date: p.y + '.' + p.m + '.' + p.d, month: p.m, ts: ts });
        }
      });
      return out;
    }
    var at2027 = daeunAt(kstTs(2027, 7, 1, 12, 0));
    var at2027Start = daeunAt(kstTs(2027, 1, 1, 0, 0));
    var atNow = daeunAt(Date.now());
    return {
      forward: forward, direction: forward ? '순행' : '역행',
      directionReason: forward ? '양간 해(+) 남성 또는 음간 해(+) 여성은 순행' : '음간 해(+) 남성 또는 양간 해(+) 여성은 역행',
      startYears: startYears, startMonths: startMonths,
      startAge: Math.round(startAgeExact * 10) / 10,
      startLabel: ageLabel(startAgeExact),
      daysToJeol: Math.round(days * 10) / 10,
      prevJeol: bounds.prev.name, nextJeol: bounds.next.name,
      list: list,
      at2027: at2027, at2027Start: at2027Start, atNow: atNow,
      transitions2027: transitionsInYear(2027),
      note: '대운수는 생일에서 이전(역행)·다음(순행) 절입일까지의 일수를 3일=1년(1일=4개월)으로 환산한 값입니다. 시간을 모르면 정오 기준 근사입니다.'
    };
  }

  /* ============================================================
   * 7. 지지 관계 (합·충·형·파·해·원진·삼합·방합)
   * ============================================================ */
  function hasPair(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      if ((list[i][0] === a && list[i][1] === b) || (list[i][0] === b && list[i][1] === a)) return true;
    }
    return false;
  }
  function inGroup(groups, a, b) {
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].indexOf(a) >= 0 && groups[i].indexOf(b) >= 0) return groups[i];
    }
    return null;
  }

  function relations(a, b) {
    var out = [];
    if (a === b) {
      if (SELF_XING.indexOf(a) >= 0) {
        out.push({ type: '형', code: '형', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 자형', tone: -1.5, text: REL_TEXT['형'], self: true });
      } else {
        out.push({ type: '비화', code: '비화', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 비화', tone: REL_TEXT['비화'].tone, text: REL_TEXT['비화'] });
      }
      return out;
    }
    if (hasPair(CHONG, a, b)) out.push({ type: '충', code: '충', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 충', tone: REL_TEXT['충'].tone, text: REL_TEXT['충'] });
    if (hasPair(LIUHE, a, b)) out.push({ type: '육합', code: '육합', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 육합', tone: REL_TEXT['육합'].tone, text: REL_TEXT['육합'] });
    var sh = inGroup(SANHE.map(function (x) { return x.branches; }), a, b);
    if (sh) {
      var sObj = null;
      SANHE.forEach(function (x) { if (x.branches === sh) sObj = x; });
      out.push({ type: '삼합', code: '삼합', label: sObj.name + ' 삼합(반합)', tone: REL_TEXT['삼합'].tone, text: REL_TEXT['삼합'], elem: sObj.elem, elemKo: sObj.elemKo, group: sObj.name });
    }
    var bh = inGroup(BANHAP.map(function (x) { return x.branches; }), a, b);
    if (bh) {
      var bObj = null;
      BANHAP.forEach(function (x) { if (x.branches === bh) bObj = x; });
      out.push({ type: '방합', code: '방합', label: bObj.name + ' 방합(반합)', tone: REL_TEXT['방합'].tone, text: REL_TEXT['방합'], elem: bObj.elem, elemKo: bObj.elemKo, group: bObj.name });
    }
    if (inGroup(XING_GROUPS, a, b)) out.push({ type: '형', code: '형', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 형', tone: REL_TEXT['형'].tone, text: REL_TEXT['형'] });
    if (hasPair(PO, a, b)) out.push({ type: '파', code: '파', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 파', tone: REL_TEXT['파'].tone, text: REL_TEXT['파'] });
    if (hasPair(HAI, a, b)) out.push({ type: '해', code: '해', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 해', tone: REL_TEXT['해'].tone, text: REL_TEXT['해'] });
    if (hasPair(WONJIN, a, b)) out.push({ type: '원진', code: '원진', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 원진', tone: REL_TEXT['원진'].tone, text: REL_TEXT['원진'] });
    if (!out.length) out.push({ type: '무난', code: '무난', label: BRANCHES_H[a] + BRANCHES_H[b] + ' 무난', tone: 0, text: REL_TEXT['무난'] });
    return out;
  }

  function relationSummary(a, b) {
    var list = relations(a, b);
    var primary = list[0];
    var best = null;
    REL_PRIORITY.forEach(function (code) {
      if (best) return;
      for (var i = 0; i < list.length; i++) if (list[i].code === code) { best = list[i]; break; }
    });
    primary = best || list[0];
    var tone = 0;
    var names = [];
    var tokens = [];
    list.forEach(function (r) {
      tone += r.tone;
      if (names.indexOf(r.code) < 0) names.push(r.code);
      var tok = r.group ? (r.group + ' ' + r.code) : r.code;
      if (tokens.indexOf(tok) < 0) tokens.push(tok);
    });
    tone = Math.max(-3, Math.min(2.5, tone));
    return {
      list: list, primary: primary, code: primary.code,
      label: BRANCHES_H[a] + BRANCHES_H[b] + ' ' + tokens.join('·'),
      name: primary.text.name, desc: primary.text.desc, phrase: primary.text.desc,
      tone: tone, names: names
    };
  }
  function relationTone(a, b) { return relationSummary(a, b).tone; }

  // 원국 + 세운/월운 지지 목록에서 삼합·방합 성립 검사
  // entries: [{branch, label}]  (예: [{branch:7,label:'년지'},...,{branch:7,label:'2027 세운'}])
  function detectStructures(entries) {
    var out = [];
    function check(def, type) {
      var labels = [];
      var ok = true;
      def.branches.forEach(function (b) {
        var hit = null;
        for (var i = 0; i < entries.length; i++) if (entries[i].branch === b) { hit = entries[i]; break; }
        if (hit) labels.push(hit.label + '(' + BRANCHES_H[b] + ')'); else ok = false;
      });
      if (ok) out.push({ type: type, name: def.name, elem: def.elem, elemKo: def.elemKo, labels: labels });
    }
    SANHE.forEach(function (d) { check(d, '삼합'); });
    BANHAP.forEach(function (d) { check(d, '방합'); });
    return out;
  }

  function stemRelation(a, b) {
    if (a === b) return { type: '비화', label: STEMS_H[a] + STEMS_H[b] + ' 비화', tone: 0 };
    if (hasPair(STEM_HAP, a, b)) return { type: '천간합', label: STEMS_H[a] + STEMS_H[b] + ' 합', tone: 1.5 };
    if (hasPair(STEM_CHONG, a, b)) return { type: '천간충', label: STEMS_H[a] + STEMS_H[b] + ' 충', tone: -1.5 };
    return null;
  }

  /* ============================================================
   * 8. 신살 · 공망
   * ============================================================ */
  function emptyBranchesOf(dayIdx) {
    var xunStart = dayIdx - (dayIdx % 10);
    var startBranch = xunStart % 12;
    return [(startBranch + 10) % 12, (startBranch + 11) % 12];
  }

  function sinsalOf(pillars, dayStem, dayIdx) {
    var natal = [];
    var names = ['년지', '월지', '일지', '시지'];
    var byBranch = {};
    pillars.forEach(function (p, i) { (byBranch[p.branch] = byBranch[p.branch] || []).push(names[i]); });

    function add(key, branch, ref) {
      var found = [];
      pillars.forEach(function (p, i) { if (p.branch === branch) found.push(names[i]); });
      if (!found.length) return;
      natal.push({
        key: key, name: key, h: SINSAL_INFO[key].h, branch: branch, branchHanja: BRANCHES_H[branch],
        pillars: found, ref: ref, desc: SINSAL_INFO[key].desc
      });
    }
    CHEONEUL[dayStem].forEach(function (b) { add('천을귀인', b, '일간 ' + STEMS_H[dayStem]); });
    add('문창귀인', MUNCHANG[dayStem], '일간 ' + STEMS_H[dayStem]);
    add('양인살', YANGIN[dayStem], '일간 ' + STEMS_H[dayStem]);
    add('백호대살', BAEKHO[dayStem], '일간 ' + STEMS_H[dayStem]);
    add('홍염살', HONGYEOM[dayStem], '일간 ' + STEMS_H[dayStem]);

    // 삼합 기준 신살: 년지·일지 각각
    var refs = [{ branch: pillars[0].branch, label: '년지 ' + BRANCHES_H[pillars[0].branch] }, { branch: pillars[2].branch, label: '일지 ' + BRANCHES_H[pillars[2].branch] }];
    var samhapTargets = {
      '역마살': { 8: 2, 0: 2, 4: 2, 2: 8, 6: 8, 10: 8, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 },
      '도화살': { 8: 9, 0: 9, 4: 9, 2: 3, 6: 3, 10: 3, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0 },
      '화개살': { 8: 4, 0: 4, 4: 4, 2: 10, 6: 10, 10: 10, 5: 1, 9: 1, 1: 1, 11: 7, 3: 7, 7: 7 }
    };
    ['역마살', '도화살', '화개살'].forEach(function (key) {
      var map = samhapTargets[key];
      var seen = {};
      refs.forEach(function (r) {
        var tb = map[r.branch];
        if (tb === undefined || seen[tb]) return;
        seen[tb] = true;
        var found = [];
        pillars.forEach(function (p, i) { if (p.branch === tb) found.push(names[i]); });
        if (found.length) {
          natal.push({ key: key, name: key, h: SINSAL_INFO[key].h, branch: tb, branchHanja: BRANCHES_H[tb], pillars: found, ref: r.label, desc: SINSAL_INFO[key].desc });
        }
      });
    });

    // 괴강살 (일주 기준)
    GWEEGANG.forEach(function (pair) {
      if (pillars[2].stem === pair[0] && pillars[2].branch === pair[1]) {
        natal.push({ key: '괴강살', name: '괴강살', h: SINSAL_INFO['괴강살'].h, branch: pair[1], branchHanja: BRANCHES_H[pair[1]], pillars: ['일주'], ref: '일주', desc: SINSAL_INFO['괴강살'].desc });
      }
    });

    // 공망
    var empties = emptyBranchesOf(dayIdx);
    empties.forEach(function (eb) {
      var found = [];
      pillars.forEach(function (p, i) { if (p.branch === eb) found.push(names[i]); });
      if (found.length) {
        natal.push({ key: '공망', name: '공망', h: SINSAL_INFO['공망'].h, branch: eb, branchHanja: BRANCHES_H[eb], pillars: found, ref: '일주 ' + STEMS_H[pillars[2].stem] + BRANCHES_H[pillars[2].branch] + ' 기준', desc: SINSAL_INFO['공망'].desc });
      }
    });

    // ---- 2027 정미년(未) 발동 ----
    var hit2027 = [];
    var hitKeys = {};
    var yBranch = 7; // 未
    // 1) 2027 未가 원국의 신살 지지와 겹침
    natal.forEach(function (s) {
      if (s.branch === yBranch) {
        hitKeys[s.key + ':' + yBranch] = true;
        hit2027.push({ name: s.name + ' 세운 도래', key: s.key, branch: yBranch, branchHanja: '未', desc: '2027 未가 원국의 ' + s.key + '(' + s.branchHanja + ') 자리와 겹칩니다. ' + s.desc });
      }
    });
    // 2) 2027 未의 삼합(亥卯未) 기준 신살이 원국 지지에 닿음
    var ySinsal = { '역마살': 5, '도화살': 0, '화개살': 7 };
    Object.keys(ySinsal).forEach(function (key) {
      var tb = ySinsal[key];
      if (hitKeys[key + ':' + tb]) return;
      var found = [];
      pillars.forEach(function (p, i) { if (p.branch === tb) found.push(names[i]); });
      if (found.length) {
        hitKeys[key + ':' + tb] = true;
        hit2027.push({ name: '2027 ' + key + ' 발동', key: key, branch: tb, branchHanja: BRANCHES_H[tb], desc: '2027 未(亥卯未)의 ' + key + '이(가) 원국 ' + found.join('·') + '(' + BRANCHES_H[tb] + ')에 닿습니다. ' + SINSAL_INFO[key].desc });
      }
    });
    // 3) 2027 丁 천간이 일간과 맺는 인연은 engine에서 십신으로 해석

    // 공망 여부 요약(세운 未가 공망인지)
    var y2027Empty = empties.indexOf(yBranch) >= 0;

    return { natal: natal, hit2027: hit2027, emptyBranches: empties, y2027Empty: y2027Empty };
  }

  /* ============================================================
   * 9. 2027 정미년 · 월운 확장
   * ============================================================ */
  var Y2027 = { stem: 3, branch: 7 }; // 丁未

  function pillarDetail(stem, branch, dayStem) {
    var hidden = hiddenOf(branch).map(function (h) {
      h.tenGod = tenGod(dayStem, h.stem);
      h.tenGodH = TEN_GOD_INFO[h.tenGod].h;
      h.tenGodGroup = TEN_GOD_INFO[h.tenGod].group;
      return h;
    });
    return {
      stem: stem, branch: branch,
      stemKo: STEMS[stem], stemHanja: STEMS_H[stem],
      branchKo: BRANCHES[branch], branchHanja: BRANCHES_H[branch],
      ko: STEMS[stem] + BRANCHES[branch], hanja: STEMS_H[stem] + BRANCHES_H[branch],
      stemElem: STEM_ELEM[stem], branchElem: BRANCH_ELEM[branch],
      stemElemKo: ELEM_KO[STEM_ELEM[stem]], branchElemKo: ELEM_KO[BRANCH_ELEM[branch]],
      stemTenGod: tenGod(dayStem, stem),
      branchTenGod: tenGod(dayStem, mainStemOf(branch)),
      hidden: hidden,
      stage: twelveStage(dayStem, branch)
    };
  }

  function relations2027Of(pillars, dayStem) {
    var palace = [
      { key: 'year', name: '년궁', short: '년지', meaning: '조상·사회·초년·대외 환경' },
      { key: 'month', name: '월궁', short: '월지', meaning: '부모·직장·청년기·마음의 바탕' },
      { key: 'day', name: '일궁', short: '일지', meaning: '나·배우자·가정' },
      { key: 'hour', name: '시궁', short: '시지', meaning: '자녀·말년·미래·부하' }
    ];
    var hits = [];
    var totalTone = 0;
    pillars.forEach(function (p, i) {
      var rs = relationSummary(p.branch, Y2027.branch);
      totalTone += rs.tone;
      var gan = stemRelation(p.stem, Y2027.stem);
      hits.push({
        key: palace[i].key, palace: palace[i].name, meaning: palace[i].meaning,
        pillarLabel: ['년주', '월주', '일주', '시주'][i],
        branch: p.branch, branchHanja: BRANCHES_H[p.branch],
        rel: rs, tone: rs.tone, gan: gan
      });
    });
    var entries = pillars.map(function (p, i) { return { branch: p.branch, label: ['년지', '월지', '일지', '시지'][i] }; });
    entries.push({ branch: Y2027.branch, label: '2027 세운 未' });
    var structures = detectStructures(entries);

    var yDetail = pillarDetail(Y2027.stem, Y2027.branch, dayStem);
    var ganHits = [];
    pillars.forEach(function (p, i) {
      var gr = stemRelation(p.stem, Y2027.stem);
      if (gr) ganHits.push({ pillar: ['년간', '월간', '일간', '시간'][i], stem: p.stem, stemHanja: STEMS_H[p.stem], rel: gr });
    });
    return { hits: hits, totalTone: Math.round(totalTone * 10) / 10, structures: structures, y2027: yDetail, ganHits: ganHits };
  }

  function monthDetail2027(m, dayStem) {
    var mp = monthPillar(2027, m, 15, 12);
    var d = pillarDetail(mp.stem, mp.branch, dayStem);
    d.month = m;
    d.jeol = mp.jeol;
    d.nextJeol = mp.nextJeol;
    var b = getBoundaries(kstTs(2027, m, 15, 12, 0));
    d.from = b.prev.kst; d.to = b.next.kst;
    d.fromLabel = b.prev.name + ' ' + b.prev.kst.m + '/' + b.prev.kst.d;
    d.toLabel = b.next.name + ' ' + b.next.kst.m + '/' + b.next.kst.d;
    return d;
  }

  function relationsMonth2027(mp, pillars) {
    var out = [];
    var totalTone = 0;
    pillars.forEach(function (p, i) {
      var rs = relationSummary(p.branch, mp.branch);
      totalTone += rs.tone;
      out.push({ label: ['년지', '월지', '일지', '시지'][i], branch: p.branch, rel: rs });
    });
    var relY = relationSummary(pillars[0].branch, mp.branch);
    var relD = relationSummary(pillars[2].branch, mp.branch);
    var relS = relationSummary(Y2027.branch, mp.branch);
    return { each: out, totalTone: Math.round(totalTone * 10) / 10, relY: relY, relD: relD, relSeun: relS };
  }

  /* ============================================================
   * 10. 종합 분석 (full)
   * ============================================================ */
  function fullAnalysis(o) {
    // o: {year (solar), month, day, hour (null 가능), gender}
    var hour = (o.hour === null || o.hour === undefined) ? null : o.hour;
    var ts = kstTs(o.year, o.month, o.day, hour === null ? 12 : hour, 0);
    var yp = yearPillar(o.year, o.month, o.day, hour);
    var mp = monthPillar(o.year, o.month, o.day, hour);
    var dp = dayPillar(o.year, o.month, o.day);
    var hp = hour === null ? null : hourPillar(dp.stem, hour);

    var pillars = [
      { key: 'year', label: '년주', short: '년', palace: '조상·사회·초년', stem: yp.stem, branch: yp.branch },
      { key: 'month', label: '월주', short: '월', palace: '부모·직장·청년', stem: mp.stem, branch: mp.branch },
      { key: 'day', label: '일주', short: '일', palace: '나·배우자', stem: dp.stem, branch: dp.branch }
    ];
    if (hp) pillars.push({ key: 'hour', label: '시주', short: '시', palace: '자녀·말년', stem: hp.stem, branch: hp.branch });

    var dayStem = dp.stem, dayElem = STEM_ELEM[dayStem];
    var names = ['년지', '월지', '일지', '시지'];
    pillars.forEach(function (p, i) {
      p.stemKo = STEMS[p.stem]; p.stemHanja = STEMS_H[p.stem];
      p.branchKo = BRANCHES[p.branch]; p.branchHanja = BRANCHES_H[p.branch];
      p.ko = p.stemKo + p.branchKo; p.hanja = p.stemHanja + p.branchHanja;
      p.stemElem = STEM_ELEM[p.stem]; p.branchElem = BRANCH_ELEM[p.branch];
      p.stemElemKo = ELEM_KO[p.stemElem]; p.branchElemKo = ELEM_KO[p.branchElem];
      p.stemTenGod = (i === 2) ? '일간' : tenGod(dayStem, p.stem);
      p.stemTenGodH = (i === 2) ? '日干' : TEN_GOD_INFO[p.stemTenGod].h;
      p.stemTenGodGroup = (i === 2) ? '일간' : TEN_GOD_INFO[p.stemTenGod].group;
      p.hidden = hiddenOf(p.branch).map(function (h) {
        h.tenGod = tenGod(dayStem, h.stem);
        h.tenGodH = TEN_GOD_INFO[h.tenGod].h;
        h.tenGodGroup = TEN_GOD_INFO[h.tenGod].group;
        return h;
      });
      p.branchTenGod = p.hidden[0].tenGod;
      p.branchTenGodH = TEN_GOD_INFO[p.branchTenGod].h;
      p.branchTenGodGroup = TEN_GOD_INFO[p.branchTenGod].group;
      p.stage = twelveStage(dayStem, p.branch);
      p.palaceName = ['년궁', '월궁', '일궁', '시궁'][i];
      p.meaning = ['조상·사회·초년', '부모·직장·청년기', '나·배우자·가정', '자녀·말년·미래'][i];
    });

    var weighted = weightedElements(pillars);
    var strength = strengthOf(pillars);
    var yongshin = yongshinOf(pillars, strength, weighted);
    var daeun = daeunOf({
      birthTs: ts, yearStem: yp.stem, monthStem: mp.stem, monthBranch: mp.branch,
      dayStem: dayStem, gender: o.gender === 'female' ? 'female' : 'male', birthYear: o.year
    });
    var sinsal = sinsalOf(pillars, dayStem, dp.idx);
    var rel2027 = relations2027Of(pillars, dayStem);
    var months = [];
    for (var m = 1; m <= 12; m++) {
      var md = monthDetail2027(m, dayStem);
      md.relations = relationsMonth2027(md, pillars);
      md.entries = pillars.map(function (p, i) { return { branch: p.branch, label: names[i] }; });
      md.entries.push({ branch: 7, label: '2027 세운 未' });
      md.entries.push({ branch: md.branch, label: m + '월 월운' });
      md.structures = detectStructures(md.entries);
      months.push(md);
    }

    // 십신 가중 분포 (지장간 포함)
    var groupW = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0 };
    var godW = {};
    TEN_GODS.forEach(function (g) { godW[g] = 0; });
    pillars.forEach(function (p) {
      if (p.key !== 'day') { // 일간 자신은 십신 집계에서 제외
        groupW[tenGodGroup(tenGod(dayStem, p.stem))] += 1;
        godW[tenGod(dayStem, p.stem)] += 1;
      }
      p.hidden.forEach(function (h) {
        groupW[h.tenGodGroup] += h.days / 30;
        godW[h.tenGod] += h.days / 30;
      });
    });
    Object.keys(groupW).forEach(function (k) { groupW[k] = Math.round(groupW[k] * 100) / 100; });
    Object.keys(godW).forEach(function (k) { godW[k] = Math.round(godW[k] * 100) / 100; });

    // 통근(通根): 일간이 어느 지지의 지장간에 뿌리를 두는지
    var roots = [];
    pillars.forEach(function (p, i) {
      p.hidden.forEach(function (h) {
        if (h.elem === dayElem) roots.push({ pillar: names[i], branchHanja: p.branchHanja, stemHanja: h.hanja, stemKo: h.stemKo, role: h.role, pct: h.pct, tenGod: h.tenGod });
      });
    });

    return {
      ts: ts, sajuYear: yp.year,
      pillars: pillars, dayStem: dayStem, dayElem: dayElem,
      yearPillar: yp, monthPillar: mp, dayPillar: dp, hourPillar: hp,
      boundaries: { prev: mp.jeol, next: mp.nextJeol },
      weighted: weighted, strength: strength, yongshin: yongshin,
      daeun: daeun, sinsal: sinsal, rel2027: rel2027, months: months,
      groupW: groupW, godW: godW, roots: roots,
      strengthText: STRENGTH_TEXT[strength.level]
    };
  }

  /* ============================================================
   * 11. 공개 API
   * ============================================================ */
  global.Myeongri = {
    STEMS: STEMS, STEMS_H: STEMS_H, STEM_ELEM: STEM_ELEM, STEM_YANG: STEM_YANG,
    BRANCHES: BRANCHES, BRANCHES_H: BRANCHES_H, BRANCH_ELEM: BRANCH_ELEM, BRANCH_YANG: BRANCH_YANG,
    ELEM_KO: ELEM_KO, ELEM_H: ELEM_H, ELEM_EN: ELEM_EN,
    HIDDEN_TABLE: HIDDEN_TABLE, HIDDEN_NAMES: ['본기', '중기', '여기'],
    TEN_GODS: TEN_GODS, TEN_GOD_INFO: TEN_GOD_INFO, TEN_GOD_GROUPS: TEN_GOD_GROUPS, GROUP_INFO: GROUP_INFO,
    STAGES: STAGES, STAGES_H: STAGES_H, STAGE_INFO: STAGE_INFO, STAGE_START: STAGE_START,
    SINSAL_INFO: SINSAL_INFO, REL_TEXT: REL_TEXT, DAEUN_STAGE_NOTE: DAEUN_STAGE_NOTE,
    STRENGTH_TEXT: STRENGTH_TEXT,
    TERMS: TERMS, Y2027: Y2027,

    jdn: jdn, kstTs: kstTs, tsParts: tsParts,
    sunLongitude: sunLongitude, termTs: termTs, getTerms: getTerms, getBoundaries: getBoundaries, sajuYearOf: sajuYearOf,
    yearPillar: yearPillar, monthPillar: monthPillar, dayPillar: dayPillar, hourPillar: hourPillar, hourBranch: hourBranch,
    pillarIndex: pillarIndex,
    hiddenOf: hiddenOf, mainStemOf: mainStemOf,
    tenGod: tenGod, tenGodGroup: tenGodGroup, groupOfElem: groupOfElem, elemOfGroup: elemOfGroup,
    twelveStage: twelveStage,
    weightedElements: weightedElements, supportShare: supportShare, strengthOf: strengthOf, yongshinOf: yongshinOf,
    daeunOf: daeunOf,
    relations: relations, relationSummary: relationSummary, relationTone: relationTone,
    detectStructures: detectStructures, stemRelation: stemRelation,
    emptyBranchesOf: emptyBranchesOf, sinsalOf: sinsalOf,
    pillarDetail: pillarDetail, monthDetail2027: monthDetail2027, relationsMonth2027: relationsMonth2027,
    fullAnalysis: fullAnalysis
  };
})(typeof window !== 'undefined' ? window : this);
