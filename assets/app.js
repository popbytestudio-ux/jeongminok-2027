/* ============================================================
 * 정미록 JEONGMINOK — app.js (UI + 퍼널 + 데모 결제)
 * ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
   * CONFIG — 배포/페이드림 연결 시 여기만 수정
   * ------------------------------------------------------------ */
  var CONFIG = {
    brand: '정미록',
    // 실제 결제 오픈 전에는 demoMode: true → 모의 결제 모달로 전체 리포트를 엽니다.
    // 페이드림 상품 등록 후: 아래 URL을 채우고 demoMode: false 로 바꾸면 결제 페이지로 이동합니다.
    demoMode: true,
    checkoutUrls: {
      basic: '',            // 예: 'https://paydream.io/p/jeongminok-basic'
      premium: '',          // 예: 'https://paydream.io/p/jeongminok-premium'
      premiumUpgrade: ''    // (선택) 베이직 구매자용 차액 결제 링크
    },
    prices: { basic: 5900, premium: 19900, premiumUpgrade: 14000 },
    labels: { basic: '베이직', premium: '프리미엄 종합', premiumUpgrade: '프리미엄 종합 (차액)' }
  };
  window.FORTUNE_CONFIG = CONFIG;

  var ELEM_INFO = window.FortuneEngine._internals.ELEM_INFO;
  var ZODIAC_2027 = window.FortuneEngine._internals.ZODIAC_2027;
  var BRANCHES = window.FortuneEngine._internals.BRANCHES;
  var BRANCHES_H = window.FortuneEngine._internals.BRANCHES_H;

  var LOCKED_PREVIEW = [
    { no: 3, title: '사주 원국과 오행 밸런스', teaser: '일간·오행 균형·강약 — 나의 타고난 결' },
    { no: 4, title: '2027 정미년 총운 심화', teaser: '丁未(정미) 상성 · 상·중·하반기 흐름' },
    { no: 5, title: '월별 실행 전략 12개월', teaser: '1월~12월 점수 · 할 일 · 피할 일' },
    { no: 6, title: '재물 · 투자 타이밍', teaser: '재물의 창 3개월 · 재물 3원칙' },
    { no: 7, title: '연애 · 인연 · 귀인', teaser: '인연의 달 · 귀인의 결 · 방향' },
    { no: 8, title: '직장 · 이직 · 커리어', teaser: '제안·이직 적기 · 커리어 키워드' },
    { no: 9, title: '건강 · 멘탈 케어', teaser: '부족한 오행 · 멘탈·체력 3습관' },
    { no: 10, title: '행운의 색·숫자·방위 & 체크리스트', teaser: '행운 포인트 5 · 액션 체크리스트 10' }
  ];

  var HOUR_RANGE = ['23:00~00:59', '01:00~02:59', '03:00~04:59', '05:00~06:59', '07:00~08:59', '09:00~10:59', '11:00~12:59', '13:00~14:59', '15:00~16:59', '17:00~18:59', '19:00~20:59', '21:00~22:59'];
  var FOCUS_LABEL = { wealth: '재물', love: '연애', work: '직장', health: '건강' };

  var state = { report: null, unlocked: null, pendingPlan: null, lastFocus: null };

  /* ------------------------------------------------------------
   * DOM helpers
   * ------------------------------------------------------------ */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function branchOfHour(h) { return Math.floor(((h + 1) % 24) / 2); }
  function gradeOf(s) { return window.FortuneEngine._internals.gradeOf(s); }

  var els = {};

  /* ------------------------------------------------------------
   * Init selects
   * ------------------------------------------------------------ */
  function populateYears() {
    var sel = els.year, html = '<option value="">연도</option>';
    for (var y = 2026; y >= 1920; y--) html += '<option value="' + y + '">' + y + '년</option>';
    sel.innerHTML = html;
  }
  function populateMonths() {
    var html = '<option value="">월</option>';
    for (var m = 1; m <= 12; m++) html += '<option value="' + m + '">' + m + '월</option>';
    els.month.innerHTML = html;
  }
  function daysInMonth() {
    var y = parseInt(els.year.value, 10), m = parseInt(els.month.value, 10);
    var cal = document.querySelector('input[name="calendar"]:checked').value;
    var leap = els.leap.checked;
    if (!y || !m) return 31;
    if (cal === 'lunar') {
      if (window.FortuneEngine.isValidLunar(y, m, 30, leap)) return 30;
      return 29;
    }
    return new Date(y, m, 0).getDate();
  }
  function populateDays(keepValue) {
    var cur = keepValue !== undefined ? keepValue : els.day.value;
    var max = daysInMonth();
    var html = '<option value="">일</option>';
    for (var d = 1; d <= max; d++) html += '<option value="' + d + '">' + d + '일</option>';
    els.day.innerHTML = html;
    if (cur && parseInt(cur, 10) <= max) els.day.value = cur;
  }
  function populateHours() {
    var html = '<option value="unknown" selected>모름 / 모르겠음</option>';
    for (var h = 0; h < 24; h++) {
      var b = branchOfHour(h);
      html += '<option value="' + h + '">' + pad2(h) + ':00 · ' + BRANCHES[b] + '시(' + BRANCHES_H[b] + ')</option>';
    }
    els.hour.innerHTML = html;
  }
  function updateHourHint() {
    var v = els.hour.value;
    if (v === 'unknown') {
      els.hourHint.textContent = '모르면 시주를 빼고 6글자로 계산합니다.';
    } else {
      var h = parseInt(v, 10), b = branchOfHour(h);
      els.hourHint.textContent = BRANCHES_H[b] + ' ' + BRANCHES[b] + '시(' + HOUR_RANGE[b] + ')로 계산됩니다.';
    }
  }

  /* ------------------------------------------------------------
   * Static chapter preview (before input)
   * ------------------------------------------------------------ */
  function renderStaticPreview() {
    els.chapterList.innerHTML = LOCKED_PREVIEW.map(function (c) {
      var blur = c.title + ' 장의 본문은 생년월일을 입력하면 나에게 맞는 내용으로 계산되어 이 자리에 채워집니다. 월별 점수, 할 일과 피할 일, 행운 포인트까지 이 장에서 이어집니다.';
      return '<div class="chapter-row"><span class="cr-no">' + pad2(c.no) + '</span><div class="cr-main">' +
        '<h3 class="cr-title">' + esc(c.title) + '</h3><p class="cr-teaser">' + esc(c.teaser) + '</p>' +
        '<p class="cr-blur" aria-hidden="true">' + esc(blur) + '</p></div><span class="cr-lock">LOCKED</span></div>';
    }).join('');
  }

  function renderChapterPreview(report) {
    var rows = report.chapters.filter(function (c) { return !c.premium; });
    els.chapterList.innerHTML = rows.map(function (c) {
      var tmp = document.createElement('div');
      tmp.innerHTML = c.html;
      var text = (tmp.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 170);
      return '<div class="chapter-row"><span class="cr-no">' + pad2(c.no) + '</span><div class="cr-main">' +
        '<h3 class="cr-title">' + esc(c.title) + '</h3><p class="cr-teaser">' + esc(c.teaser) + '</p>' +
        '<p class="cr-blur" aria-hidden="true">' + esc(text) + '</p></div><span class="cr-lock">LOCKED</span></div>';
    }).join('');
  }

  /* ------------------------------------------------------------
   * Free result rendering
   * ------------------------------------------------------------ */
  function pillarMiniHtml(r) {
    var html = r.pillars.map(function (p) {
      return '<div class="pm"><span class="pm-k">' + p.label + '</span>' +
        '<span class="pm-h" style="color:' + ELEM_INFO[p.stemElem].colorHex + '">' + p.stemHanja + '</span>' +
        '<span class="pm-h" style="color:' + ELEM_INFO[p.branchElem].colorHex + '">' + p.branchHanja + '</span>' +
        '<span class="pm-sub">' + p.ko + ' · ' + p.stemElemKo + '·' + p.branchElemKo + '</span></div>';
    }).join('');
    if (r.pillars.length === 3) {
      html += '<div class="pm pm-empty"><span class="pm-k">시주</span><span class="pm-h">?</span><span class="pm-h">?</span><span class="pm-sub">모름 · 제외</span></div>';
    }
    return html;
  }

  function scoreRowHtml(label, val, isOverall, isFocus) {
    return '<div class="sb-row' + (isOverall ? ' sb-overall' : '') + (isFocus ? ' sb-focus' : '') + '">' +
      '<span class="sb-label">' + label + '</span>' +
      '<span class="sb-track"><span class="sb-fill" data-w="' + val + '"></span></span>' +
      '<span class="sb-num">' + val + '</span></div>';
  }

  function monthlySvg(months) {
    var W = 720, H = 190, padL = 28, padR = 14, padT = 26, padB = 30;
    var innerW = W - padL - padR, innerH = H - padT - padB;
    var n = months.length, step = innerW / n, bw = Math.min(34, step * 0.56);
    var out = '<svg class="month-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="2027년 1월부터 12월까지 월별 운세 점수 그래프">';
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
      var op = (m.isBest || m.isCaution) ? 0.95 : 0.72;
      out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.5" fill="' + fill + '" opacity="' + op + '"/>';
      out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="600" fill="' + (m.isBest ? '#8C6A2F' : (m.isCaution ? '#8E3B32' : '#475467')) + '">' + m.score + '</text>';
      out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#4B5563">' + m.month + '월</text>';
    });
    out += '</svg>';
    return out;
  }

  function calTextOf(r) {
    if (r.lunar) {
      return '음력 ' + r.lunar.year + '.' + r.lunar.month + '.' + r.lunar.day + (r.lunar.isLeap ? ' (윤달)' : '') + ' → 양력 ' + r.solar.year + '.' + r.solar.month + '.' + r.solar.day;
    }
    return '양력 ' + r.solar.year + '.' + r.solar.month + '.' + r.solar.day;
  }

  function renderFree(r) {
    var s = r.scores;
    var callName = r.input.callName;
    var hourTxt = r.input.hour === null ? '시간 모름' : (r.input.hour + '시');
    var best = r.bestMonths, ca = r.cautionMonth;

    var html1 =
      '<article class="report-card" id="free-ch1" aria-labelledby="free-ch1-title">' +
        '<div class="rc-top"><span class="rc-num">REPORT 01 / 12 — 무료 총평</span><h3 class="rc-title" id="free-ch1-title">2027 정미년, ' + esc(callName) + '의 자리</h3></div>' +
        '<div class="free1-grid">' +
          '<div>' +
            '<div class="score-main">' +
              '<span class="sm-k">2027 종합 점수</span>' +
              '<div><span class="sm-num">' + s.overall + '<small>/100</small></span><span class="sm-grade">' + gradeOf(s.overall) + '</span></div>' +
              '<div class="sm-track"><span class="sm-fill" data-w="' + s.overall + '"></span></div>' +
              '<p class="sm-cap">' + esc(r.months && s.overall ? gradeTone(s.overall) : '') + '</p>' +
            '</div>' +
            '<div class="pillar-mini" aria-label="사주 원국">' + pillarMiniHtml(r) + '</div>' +
            '<div class="mini-facts"><span>일간 <strong>' + r.saju.dayStemHanja + ' ' + r.saju.dayStemKo + '(' + r.saju.dayElemKo + ')</strong></span><span>' + r.saju.zodiac.animal + '띠 <strong>' + r.saju.zodiac.hanja + '</strong></span><span>' + calTextOf(r) + ' · ' + hourTxt + '</span></div>' +
          '</div>' +
          '<div>' +
            '<div class="kw-list" aria-label="핵심 키워드 3개">' + r.keywords.map(function (k) { return '<span class="kw-tag">' + esc(k) + '</span>'; }).join('') + '</div>' +
            '<p class="summary-text">' + esc(r.summary) + '</p>' +
            '<div class="score-bars" aria-label="분야별 점수">' +
              scoreRowHtml('종합', s.overall, true, r.input.focus === 'overall') +
              scoreRowHtml('재물', s.wealth, false, r.input.focus === 'wealth') +
              scoreRowHtml('연애', s.love, false, r.input.focus === 'love') +
              scoreRowHtml('직장', s.work, false, r.input.focus === 'work') +
              scoreRowHtml('건강', s.health, false, r.input.focus === 'health') +
            '</div>' +
            '<div class="callout"><span class="co-k">관심 분야 · ' + FOCUS_LABEL[r.input.focus] + '</span><p>' + esc(r.focusNote) + '</p></div>' +
          '</div>' +
        '</div>' +
      '</article>';

    function bestCard(m, idx) {
      return '<div class="best-card"><span class="bc-k">가장 좋은 달 · TOP ' + (idx + 1) + '</span>' +
        '<div class="bc-month">' + m.month + '월<small>' + m.pillarHanja + ' ' + m.pillarKo + ' · ' + m.score + '점</small></div>' +
        '<p class="bc-desc">' + esc(m.relY.text.desc) + '. 2027년 흐름이 가장 힘을 실어 주는 달입니다.</p></div>';
    }

    var html2 =
      '<article class="report-card" id="free-ch2" aria-labelledby="free-ch2-title">' +
        '<div class="rc-top"><span class="rc-num">REPORT 02 / 12 — 무료 타이밍</span><h3 class="rc-title" id="free-ch2-title">2027년 가장 좋은 달 &amp; 조심할 달</h3></div>' +
        '<div class="free2-grid">' +
          '<div class="best-block">' +
            bestCard(best[0], 0) +
            bestCard(best[1], 1) +
            '<div class="best-card bc-caution"><span class="bc-k">조심할 달 · 1개</span>' +
              '<div class="bc-month">' + ca.month + '월<small>' + ca.pillarHanja + ' ' + ca.pillarKo + ' · ' + ca.score + '점</small></div>' +
              '<p class="bc-desc">' + esc(ca.relY.text.desc) + '. 큰 지출·계약·감정적 결정은 한 박자 늦추세요.</p></div>' +
          '</div>' +
          '<div>' +
            '<div class="chart-wrap">' +
              '<div class="chart-head"><span class="chart-title">1~12월 월별 운세 점수</span>' +
              '<span class="chart-legend"><span><i class="lg-best"></i>좋은 달</span><span><i class="lg-caution"></i>조심할 달</span><span><i class="lg-base"></i>월별</span></span></div>' +
              monthlySvg(r.months) +
            '</div>' +
            '<div class="month-strip" aria-label="월별 점수 요약">' + r.months.map(function (m) {
              return '<div class="ms-cell' + (m.isBest ? ' ms-best' : '') + (m.isCaution ? ' ms-caution' : '') + '"><span class="ms-m">' + m.month + '월</span><span class="ms-s">' + m.score + '</span></div>';
            }).join('') + '</div>' +
            '<p class="fine" style="margin-top:12px">월별 점수는 2027년 절입(절기) 기준 월주와 일간의 관계, 띠·일지와의 합·충을 계산한 값입니다. 12개월 평균 ' + r.monthAvg + '점.</p>' +
          '</div>' +
        '</div>' +
      '</article>';

    els.resultBody.innerHTML = html1 + html2;
    $('result-name').textContent = r.input.name ? r.input.name : '당신';
    $('result-meta').textContent = calTextOf(r) + ' · ' + hourTxt + ' · ' + r.input.genderLabel + ' · 관심 분야 ' + FOCUS_LABEL[r.input.focus] + ' · 일간 ' + r.saju.dayStemHanja + r.saju.dayElemHanja + ' · ' + r.saju.zodiac.animal + '띠';

    // animate bars
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        var fills = els.resultBody.querySelectorAll('.sb-fill, .sm-fill');
        for (var i = 0; i < fills.length; i++) fills[i].style.width = fills[i].getAttribute('data-w') + '%';
      });
    });
  }

  function gradeTone(score) {
    if (score >= 82) return '흐름이 힘을 실어 주는 해';
    if (score >= 72) return '고르게 열리는 해';
    if (score >= 62) return '균형을 잡아 가는 해';
    if (score >= 52) return '속도를 조절하며 가는 해';
    return '쉬어 가며 기반을 다지는 해';
  }

  /* ------------------------------------------------------------
   * Unlocked report rendering
   * ------------------------------------------------------------ */
  function chapterHtml(c) {
    return '<article class="chapter-card' + (c.premium ? ' is-premium' : '') + '" id="' + c.id + '">' +
      '<header class="ch-head"><span class="ch-no">CHAPTER ' + pad2(c.no) + (c.premium ? ' — PREMIUM' : '') + '</span>' +
      '<h3 class="ch-title">' + esc(c.title) + '</h3><p class="ch-teaser">' + esc(c.teaser) + '</p></header>' +
      '<div class="ch-body">' + c.html + '</div></article>';
  }

  function nowStamp() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function renderUnlocked() {
    var r = state.report;
    if (!r) return;
    var premium = state.unlocked === 'premium';
    var chapters = r.chapters.filter(function (c) { return premium || !c.premium; });
    var hourTxt = r.input.hour === null ? '시간 모름' : (r.input.hour + '시');
    var callName = r.input.callName;
    var planLabel = premium ? '프리미엄 종합 19,900원' : '베이직 5,900원';
    if (state.purchasedUpgrade) planLabel = '베이직 5,900원 + 프리미엄 차액 14,000원';

    els.receipt.innerHTML =
      '<div><strong>' + planLabel + ' · 테스트 결제 완료</strong> <span class="receipt-demo">— 실제 결제가 아닌 데모입니다 (페이드림 상품 등록 전)</span></div>' +
      '<span>결제 시각 ' + nowStamp() + ' · 리포트 번호 DEMO-2027-' + r.solar.year + pad2(r.solar.month) + pad2(r.solar.day) + '</span>';

    var printCover = '<div class="print-cover"><div class="pc-brand">정미록 JEONGMINOK</div><div class="pc-glyph">丁未</div>' +
      '<div class="pc-title">' + esc(callName) + '의 2027 정미년 신년운세 리포트</div>' +
      '<div class="pc-meta">' + esc(calTextOf(r)) + ' · ' + hourTxt + ' · ' + r.input.genderLabel + ' · 관심 분야 ' + FOCUS_LABEL[r.input.focus] +
      '<br>2027 新年運勢 · ' + (premium ? '프리미엄 종합 24쪽 소장본' : '베이직 10쪽 리포트') + '</div></div>';

    els.unlockedBody.innerHTML = printCover + chapters.map(chapterHtml).join('');
    $('unlocked-name').textContent = r.input.name ? r.input.name : '당신';
    $('unlocked-meta').textContent = calTextOf(r) + ' · ' + hourTxt + ' · ' + r.input.genderLabel + ' · 일간 ' + r.saju.dayStemHanja + ' ' + r.saju.dayStemKo + '(' + r.saju.dayElemKo + ') · 총 ' + chapters.length + '개 장';

    if (!premium) {
      els.upsellSlot.innerHTML =
        '<div class="upsell-card"><div><h3>11~12장 + 인쇄용 PDF 24쪽 — 프리미엄 종합</h3>' +
        '<p>평생 사주 오행 심층(11장)과 월별 액션 캘린더·2028 미리보기(12장), 인쇄용 PDF 24쪽 소장본이 프리미엄 종합(19,900원)에 포함됩니다. 베이직 구매자는 차액 14,000원으로 열 수 있습니다.</p></div>' +
        '<button type="button" class="btn btn-ink js-buy" data-plan="premiumUpgrade">프리미엄으로 열기 (차액 14,000원)</button></div>';
    } else {
      els.upsellSlot.innerHTML =
        '<div class="upsell-card"><div><h3>인쇄용 PDF 24쪽 소장본</h3>' +
        '<p>브라우저 인쇄 창에서 대상(프린터)을 “PDF로 저장”으로 선택하세요. 표지 포함 A4 기준 약 24쪽 분량으로 인쇄됩니다.</p></div>' +
        '<button type="button" class="btn btn-ink js-print">PDF로 저장 / 인쇄하기</button></div>';
    }
    bindDynamicButtons();

    els.paywall.hidden = true;
    els.unlocked.hidden = false;
  }

  function applyUnlock(planKey) {
    var wasBasic = state.unlocked === 'basic';
    if (planKey === 'premium' || planKey === 'premiumUpgrade') {
      state.unlocked = 'premium';
      state.purchasedUpgrade = wasBasic && planKey === 'premiumUpgrade';
    } else {
      state.unlocked = 'basic';
      state.purchasedUpgrade = false;
    }
    if (planKey === 'premium' && wasBasic) state.purchasedUpgrade = true;
    renderUnlocked();
    window.setTimeout(function () {
      els.unlocked.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    }, 30);
  }

  /* ------------------------------------------------------------
   * Modal (demo checkout)
   * ------------------------------------------------------------ */
  function prefersReduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function startCheckout(planKey) {
    if (!state.report) {
      els.formError.textContent = '먼저 생년월일을 입력해 무료 2장을 연 뒤 결제할 수 있습니다.';
      els.formError.hidden = false;
      $('input').scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    var url = CONFIG.checkoutUrls[planKey];
    if (!CONFIG.demoMode && url) {
      window.location.href = url;
      return;
    }
    openModal(planKey);
  }

  function openModal(planKey) {
    state.pendingPlan = planKey;
    state.lastFocus = document.activeElement;
    var amount = CONFIG.prices[planKey];
    var label = CONFIG.labels[planKey];
    var r = state.report;
    var planName = planKey === 'basic' ? '베이직 (3~10장 · 10쪽 분량)' : (planKey === 'premium' ? '프리미엄 종합 (3~12장 + 인쇄용 PDF 24쪽)' : '프리미엄 종합 차액 결제 (11~12장 + PDF 추가)');
    $('modal-title').textContent = label + ' 리포트 열기';
    $('modal-summary').innerHTML =
      '<div class="modal-line"><span>상품</span><strong>' + esc(planName) + '</strong></div>' +
      '<div class="modal-line"><span>리포트</span><strong>2027 정미년 신년운세 — ' + esc(r && r.input.name ? r.input.name + '님' : '내 사주') + '</strong></div>' +
      '<div class="modal-line"><span>결제 방식</span><strong>1회 단건 · 자동결제 없음</strong></div>' +
      '<div class="modal-line ms-total"><span>결제 금액 (VAT 포함)</span><strong>' + priceKo(amount) + '</strong></div>';
    els.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('modal-confirm').disabled = false;
    $('modal-confirm').textContent = '모의 결제 완료 → 리포트 열기';
    $('modal-confirm').focus();
  }

  function priceKo(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }

  function closeModal() {
    els.modal.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocus && state.lastFocus.focus) { try { state.lastFocus.focus(); } catch (e) {} }
  }

  function confirmModal() {
    var planKey = state.pendingPlan;
    if (!planKey) return;
    var btn = $('modal-confirm');
    btn.disabled = true;
    btn.classList.add('is-loading');
    btn.textContent = '결제 확인 중…';
    window.setTimeout(function () {
      btn.classList.remove('is-loading');
      closeModal();
      applyUnlock(planKey);
    }, 650);
  }

  /* ------------------------------------------------------------
   * Form flow
   * ------------------------------------------------------------ */
  function collectForm() {
    var calendar = document.querySelector('input[name="calendar"]:checked').value;
    var genderEl = document.querySelector('input[name="gender"]:checked');
    var focusEl = document.querySelector('input[name="focus"]:checked');
    return {
      name: els.name.value,
      year: els.year.value, month: els.month.value, day: els.day.value,
      calendar: calendar, isLeap: els.leap.checked,
      hour: els.hour.value, gender: genderEl ? genderEl.value : '', focus: focusEl ? focusEl.value : 'wealth'
    };
  }

  function showFormError(msg) {
    els.formError.textContent = msg;
    els.formError.hidden = false;
  }

  function handleSubmit(e) {
    e.preventDefault();
    els.formError.hidden = true;
    var f = collectForm();
    if (!f.year || !f.month || !f.day) return showFormError('생년월일(연·월·일)을 모두 선택해 주세요.');
    if (!f.gender) return showFormError('성별을 선택해 주세요.');
    var input = {
      name: f.name, year: parseInt(f.year, 10), month: parseInt(f.month, 10), day: parseInt(f.day, 10),
      calendar: f.calendar, isLeap: f.isLeap,
      hour: f.hour === 'unknown' ? null : parseInt(f.hour, 10),
      gender: f.gender, focus: f.focus
    };
    var report;
    try {
      report = window.FortuneEngine.analyze(input);
    } catch (err) {
      return showFormError('계산 중 문제가 발생했습니다. 입력값을 확인해 주세요.');
    }
    if (report.error) return showFormError(report.error);

    state.report = report;
    state.unlocked = null;
    state.purchasedUpgrade = false;

    renderFree(report);
    renderChapterPreview(report);

    els.result.hidden = false;
    els.paywall.hidden = false;
    els.unlocked.hidden = true;
    els.upsellSlot.innerHTML = '';

    window.setTimeout(function () {
      els.result.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    }, 40);
  }

  /* ------------------------------------------------------------
   * Dynamic bindings & zodiac note
   * ------------------------------------------------------------ */
  function bindDynamicButtons() {
    var scope = $('unlocked');
    var buys = scope.querySelectorAll('.js-buy');
    for (var i = 0; i < buys.length; i++) {
      buys[i].addEventListener('click', function () { startCheckout(this.getAttribute('data-plan')); });
    }
    var prints = scope.querySelectorAll('.js-print');
    for (var j = 0; j < prints.length; j++) prints[j].addEventListener('click', function () { window.print(); });
  }

  function handleQuery() {
    var params = new URLSearchParams(window.location.search);
    var z = params.get('zodiac');
    if (!z) return;
    var slugs = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
    var hit = null;
    for (var i = 0; i < slugs.length; i++) {
      if (slugs[i] === z.toLowerCase()) { hit = ZODIAC_2027[i]; break; }
    }
    if (!hit) return;
    els.zodiacNote.innerHTML = '<strong>' + hit.animal + '띠 2027 정미년 운세</strong>를 보고 오셨네요. 띠 기준으로는 ' +
      esc(hit.label) + ' — ' + esc(hit.theme) + '의 해(띠 기준 ' + hit.score + '점). 생년월일과 태어난 시간까지 넣으면 일간·오행·월별 타이밍을 계산한 무료 2장을 보여드립니다.';
    els.zodiacNote.hidden = false;
  }

  /* ------------------------------------------------------------
   * Init
   * ------------------------------------------------------------ */
  function init() {
    els = {
      year: $('f-year'), month: $('f-month'), day: $('f-day'), hour: $('f-hour'), hourHint: $('hour-hint'),
      leap: $('f-leap'), leapWrap: $('leap-wrap'), name: $('f-name'),
      form: $('fortune-form'), formError: $('form-error'),
      result: $('result'), resultBody: $('result-body'),
      paywall: $('paywall'), chapterList: $('chapter-list'),
      unlocked: $('unlocked'), unlockedBody: $('unlocked-body'), unlockedMeta: $('unlocked-meta'),
      receipt: $('receipt'), upsellSlot: $('upsell-slot'),
      modal: $('payModal'), zodiacNote: $('zodiac-note')
    };

    populateYears();
    populateMonths();
    populateHours();
    populateDays();
    updateHourHint();
    renderStaticPreview();
    handleQuery();

    els.year.addEventListener('change', function () { populateDays(); });
    els.month.addEventListener('change', function () { populateDays(); });
    els.hour.addEventListener('change', updateHourHint);
    els.leap.addEventListener('change', function () { populateDays(); });

    var cals = document.querySelectorAll('input[name="calendar"]');
    for (var i = 0; i < cals.length; i++) {
      cals[i].addEventListener('change', function () {
        var isLunar = document.querySelector('input[name="calendar"]:checked').value === 'lunar';
        els.leapWrap.hidden = !isLunar;
        if (!isLunar) els.leap.checked = false;
        populateDays();
      });
    }

    els.form.addEventListener('submit', handleSubmit);

    var buyButtons = document.querySelectorAll('.js-buy');
    for (var b = 0; b < buyButtons.length; b++) {
      buyButtons[b].addEventListener('click', function () { startCheckout(this.getAttribute('data-plan')); });
    }

    $('modal-confirm').addEventListener('click', confirmModal);
    $('modal-cancel').addEventListener('click', closeModal);
    els.modal.addEventListener('click', function (e) { if (e.target.getAttribute('data-close')) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !els.modal.hidden) closeModal();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
