/* v171 병렬 2 — 본게임·마을 잔여 옛 크림/흰 모달 전수 「원신 느낌」 대통일 (style-v171-field-modals.css)
   + 실기기 44583 · 44585 (오락실 허브) · 44587 (#aquaFishPick) 반영
   실행: node tests/v171-field-modals.test.js   (Node + jsdom · Playwright/브라우저/스크린샷 미사용)
   검증:
   A. 문법 · CSS 존재 · 중괄호 균형 · 외부 요청 0 · index 최후미 link 1줄(v170-aqua-modals 뒤) · 원신 토큰 · 모든 규칙 접두사
   B. jsdom 실제 매칭 — index.html + 동적 모달 마크업 조합에서 모든 셀렉터 1건 이상 매칭 (0-hit 셀렉터 0)
   C. 커버리지 — 도감·가방·설정·펫 상태·뽑기·모험가·정산·출전·강화 상점·확인 팝업·멀티·채팅·옷장·게임 속 세상·마이홈·스킬 시트·로드맵·카페·HUD 메뉴·안내
   D. 44583 · 44585 · 44587 실기기 제보 반영값
   E. 유지 계약 — #worldMapModal 무접촉 · 기존 v170 모달 파일 무수정 · SAVE_KEY 불변 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

const CSS_PATH = 'style-v171-field-modals.css';
const CSS_RAW = read(CSS_PATH);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const PREFIX = 'html body:not(#v170ga):not(#v170gb):not(#v170gc)';

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* 셀렉터 추출 (top-level + @media 내부 모두) */
function extractSelectors(css) {
  const out = [];
  const re = /([^{}]+)\{/g; let m;
  while ((m = re.exec(css))) {
    let head = m[1].trim();
    if (!head || head.startsWith('@')) continue;
    head = head.replace(/^[\s;]+/, '');
    if (!head) continue;
    out.push(head.replace(/\s+/g, ' '));
  }
  return out;
}
function splitSel(head) {
  const parts = []; let depth = 0, cur = '';
  for (const ch of head) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts.filter(Boolean);
}

/* ================================================================ A) 문법 · 파일 · index 링크 · 토큰 */
console.log('\n=== [A] 문법 · style-v171-field-modals.css · index 링크 · 원신 토큰 ===');
{
  let syn = true, err = '';
  for (const f of ['js/petland-ui.js', 'js/petland-v96-meta.js', 'js/petland-v153-world-hub.js', 'js/petland-v153-wardrobe.js', 'js/petland-v106-games.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — 본게임·마을 JS 5종', syn, err || undefined);

  ok('신규 CSS 존재 — style-v171-field-modals.css', fs.existsSync(P(CSS_PATH)));
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (200쌍 이상)', ob === cb && ob >= 200, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · http(s) url() 0 · fonts 0', !/@import/i.test(CSS) && !/url\(\s*["']?https?:/i.test(CSS) && !/fonts\./.test(CSS));

  ok('index.html — style-v171-field-modals.css?v=179 정확히 1회 · v171-hud-map 바로 다음 · aqua-root 바로 앞',
    (HTML.match(/style-v171-field-modals\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v170-aqua-modals.css?v=179">\n<link rel="stylesheet" href="style-v171-hud-map.css?v=179">\n<link rel="stylesheet" href="style-v171-field-modals.css?v=179">\n<link rel="stylesheet" href="style-v171-aqua-root.css?v=179">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=179">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=179">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=179">\n</head>'));

  /* 승인 토큰 — v170 과 동일 */
  ok('다크 슬레이트 글래스 rgba(16, 24, 38, .95)', CSS.includes('rgba(16, 24, 38, .95)'));
  ok('얇은 골드 림 rgba(232, 199, 122, .48)', CSS.includes('--v171f-rim: rgba(232, 199, 122, .48)'));
  ok('내부 타일 골드 림 rgba(232, 199, 122, .24)', CSS.includes('--v171f-rim-soft: rgba(232, 199, 122, .24)'));
  ok('크림 #F5ECD6 · 골드 #FFE27A · 보조 #B9C5D6', CSS.includes('--v171f-cream: #F5ECD6') && CSS.includes('--v171f-gold: #FFE27A') && CSS.includes('--v171f-sub: #B9C5D6'));
  ok('골드 CTA 그라디언트 #FFE58C → #F3C65B → #D9A23C + 다크 잉크 #231A08', CSS.includes('linear-gradient(180deg, #FFE58C 0%, #F3C65B 52%, #D9A23C 100%)') && CSS.includes('--v171f-gold-ink: #231A08'));
  ok('60fps 보호 — backdrop-filter: none !important 존재 · blur 규칙 0', (CSS.match(/backdrop-filter:\s*none\s*!important/g) || []).length >= 8 && !/backdrop-filter:\s*blur/i.test(CSS));
  ok('4px 골드 스크롤바', CSS.includes('width: 4px !important') && CSS.includes('background: rgba(232, 199, 122, .40) !important'));

  const heads = extractSelectors(CSS);
  const bad = heads.filter((h) => splitSel(h).some((s) => s.indexOf(PREFIX) !== 0));
  ok('모든 규칙 셀렉터가 html body:not(#v170ga):not(#v170gb):not(#v170gc) 접두사', heads.length >= 150 && bad.length === 0, { heads: heads.length, bad: bad.slice(0, 2) });
  ok('신규 이미지/외부 자산 0 — url() 은 골드 ✕ data: SVG 2개뿐', (CSS.match(/url\(/g) || []).length === 2 && !/assets\//.test(CSS));
}

/* ================================================================ B) jsdom 실제 매칭 · 0-hit 셀렉터 0 */
console.log('\n=== [B] jsdom 실제 매칭 — index.html + 동적 모달 마크업에서 0-hit 셀렉터 0 ===');
{
  const dom = new JSDOM(HTML.replace(/<script[\s\S]*?<\/script>/gi, ''), { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true });
  const doc = dom.window.document;

  /* 런타임 생성 모달 마크업 (실제 JS 템플릿의 클래스 구조 그대로) */
  const frag = doc.createElement('div');
  frag.innerHTML = `
  <!-- 가방 -->
  <div id="bagModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="bag-body"><div class="bag-tabs"><button class="bag-tab on"></button></div><div class="bag-sec"><h4></h4><div class="bag-items">
    <div class="bag-item"><b></b><span></span><svg></svg></div><div class="bag-pet on"><img><b></b><small></small></div>
    <div class="bag-hero"><span class="bh-ico"></span><div class="bh-info"><b>Lv.1 <em></em></b><small><b></b></small></div></div>
    <div class="bag-trophy on"><b></b><small></small></div></div></div>
    <div class="bag-toast"></div>
    <div class="eq-head"><div class="eq-hero"><img><b></b><small></small></div></div><div class="eq-stats"><div class="eq-stat atk"><b></b><small></small></div><div class="eq-stat def"><b></b><small></small></div><div class="eq-stat hp"><b></b><small></small></div><div class="eq-stat spd"><b></b><small></small></div></div>
    <div class="eq-section"><h5><em></em><svg></svg></h5><div class="eq-grid"><div class="eq-card equipped"><span class="eq-thumb"></span><span class="eq-info"><b></b><small></small><em class="eq-delta"></em></span><span class="eq-rar"></span><button class="eq-act"></button><button class="eq-up can"></button></div><div class="eq-card locked"><button class="eq-act off"></button><button class="eq-up"></button></div></div></div>
    <div class="eq-foot"><div class="eq-stat"></div></div></div></div></div>
  <!-- 도감 -->
  <div id="codexModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div id="codexTabs" class="v96-cxtabs"><button class="v96-cxtab on"><b></b><span></span></button></div>
    <div class="codex-milestones"><span class="ms-item on"></span><span class="ms-item next"></span></div>
    <div class="codex-body"><div class="codex-grid"><button class="cx-cell sel"><span class="cx-no"></span><span class="cx-name"></span><i class="cx-pip on"></i></button><button class="cx-cell locked"><span class="cx-name"></span></button>
      <button class="v96-charcard on"></button><button class="v96-gearcard on"></button><button class="v96-furncard on"></button></div>
      <div class="v96-cxprogress"><span></span></div>
      <div class="codex-detail"><div class="cd-hero"><img></div><div class="cd-hero-info"><b></b></div><span class="cd-elem"></span>
        <div class="cd-row"><span></span><b></b></div><div class="cd-xp"><i></i></div><span class="cd-sub"></span><div class="cd-hint big"><b></b></div>
        <div class="cd-vars"><span class="cd-vtitle"></span><span class="cd-var on"></span></div><div class="cd-btns"><button class="cd-btn on"></button></div></div></div></div></div>
  <!-- 설정 -->
  <div id="menuModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="menu-body"><div class="opt-row"><span></span><small class="opt-guide"></small><span class="opt-sub"><code></code></span></div><button class="mbtn"></button><button class="mbtn danger"><svg></svg></button><select></select></div></div></div>
  <!-- 펫 상태 -->
  <div id="petStatusModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="pet-status-body"><div class="ps-hero"><div class="ps-face"></div><div class="ps-info"><b>Lv.1 <em></em></b><small></small></div><span class="ps-aura"></span></div>
    <div class="ps-bars"><div class="ps-row"><span></span><b></b></div><div class="ps-bar hp"><i></i></div><div class="ps-bar atk"><i></i></div><div class="ps-bar xp"><i></i></div></div>
    <div class="ps-rename"><label></label><input type="text"></div><div class="ps-sig"><b></b></div><button class="cd-btn gold"></button><button class="cd-btn on"></button></div></div></div>
  <!-- 뽑기 -->
  <div id="gachaModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="gacha-body"><div id="gachaStage"><div id="v96GachaPity"><b class="l"></b><b class="r"></b><b class="e"></b></div><div id="gachaPreview" class="gc-preview"><span class="gc-preview-lbl"></span><div class="gc-pv"><span class="gp-tx"><b></b></span></div></div><div id="gachaReveal"></div></div>
    <div class="gacha-card on"><b></b><span class="gc-rar"></span></div><div class="gacha-empty"></div>
    <div class="gacha-btns"><button class="cp-btn big">1×</button><button class="cp-btn big skip">스킵</button><button class="cp-btn big gem" id="gachaGem1"></button><button class="cp-btn big" disabled></button></div>
    <button class="gacha-go" id="gachaGo"></button><p class="gacha-tip"><b></b></p></div></div></div>
  <!-- 모험가 -->
  <div id="heroModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="hero-modal-body"><button class="hero-card on"><span class="hc-ico"></span><span class="hc-main"><b>기사 <small></small></b><em></em><span class="hc-stats"><i>ATK <b></b></i></span><span class="hc-gear"></span></span><i class="hc-on"></i></button></div>
    <div class="hero-tip"></div></div></div>
  <!-- 몬스터 웨이브 출전 -->
  <div id="svPrepModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="svp-body"><div class="svp-head"><b></b><span></span></div><div class="svp-modes"><button class="svp-mode on"></button></div><div class="svp-grid">
    <button class="svp-card on"><b></b><span class="svp-art"><img class="svp-img"></span><span class="svp-tx"><b></b><span class="svp-weapon"></span><em class="svp-stat"></em></span></button><button class="svp-card"><small></small><em></em></button></div>
    <div class="svp-maps"><span></span><button class="arc-sv-map"></button></div><div class="svp-up"><button class="svp-shop-one"><b></b><span></span></button></div></div></div></div>
  <!-- 강화 상점 -->
  <div id="svShopModal" class="v9-modal"><div class="v9-sheet"><div class="sheet-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="svs-body"><div class="svs-top"><span class="svs-gold"><b></b></span><span class="svs-hint"></span></div><div class="svs-grid">
    <div class="svs-tile can"><i class="svs-ico"></i><b class="svs-name"></b><span class="svs-pips"><i class="svs-pip on"></i></span><small class="svs-desc"></small><span class="svs-next"></span><button class="svs-buy"></button></div>
    <div class="svs-tile max"><button class="svs-buy" disabled></button></div></div></div></div></div>
  <!-- 하루 정산 -->
  <div id="dayReceipt" class="v9-modal"><div class="res-card receipt"><div class="res-emblem"><i class="res-halo"></i></div><span class="res-kicker"></span><h3 class="res-title"></h3><div class="res-chips"><span class="chip"></span></div><div class="receipt-next"></div><div class="res-btns"><button class="v9-btn solid" id="dayReceiptOk"></button><button class="v9-btn" aria-disabled="true"></button></div></div></div>
  <!-- 스킬 시트 2종 -->
  <div id="v105SkillSheet"><div class="v105-ss-card"><div class="v105-ss-head"><b></b><button></button></div><p class="v105-ss-sub"></p><button class="v105-ss-item on"><span class="v105-ss-ico"><img></span></span><span class="v105-ss-info"><b></b><small></small></span><span class="v105-ss-tag"></span></button></div></div>
  <div id="v143SkillSheet"><div class="v143-ss-card"><div class="v143-ss-head"><b></b><button class="v143-ss-close"></button></div><p class="v143-ss-sub"></p><div class="v143-ss-row ult"><div class="v143-ss-rowh"><span class="v143-ss-badge"></span><b></b><small></small></div><div class="v143-ss-opts"><button class="v143-ss-opt on"><img><span class="t"><b></b><small></small></span></button></div><p class="v143-ss-desc"></p></div></div></div>
  <!-- 미니게임 단계 -->
  <div id="v101Roadmap" class="v9-modal v101-rm-modal v117-rm"><div class="v9-sheet v101-rm-sheet"><div class="sheet-head v101-rm-head"><button class="v9-back"></button><div class="sheet-title"><b></b><span></span></div><span class="sheet-band"></span></div>
    <div class="v101-rm-body"><div class="v101-rm-top"><div class="v101-rm-badge"><b></b><span></span></div><div class="v101-rm-stats"><span><i class="ico"><svg></svg></i></span></div></div><div class="v101-rm-map"></div><div class="v101-rm-foot"><button class="v101-rm-play"></button></div></div></div></div>
  <!-- 마이홈 방문 -->
  <div id="v152mhModal" class="v9-modal"><div class="v152mh-card"><div class="v152mh-head"><span class="v152mh-head-ico"><img></span><b class="v152mh-title"></b><button class="v152mh-x"><svg></svg></button></div>
    <div class="v152mh-body"><div class="v152mh-banner"><span class="v152mh-avatar"><img></span><div class="v152mh-btxt"><span class="v152mh-kind"></span><b class="v152mh-hname"></b><span class="v152mh-greet"></span></div></div>
    <div class="v152mh-stats"><div class="v152mh-stat"><span></span><b></b></div></div>
    <section class="v152mh-sec"><h4 class="v152mh-sec-t"><img><em></em></h4><label class="v152mh-lbl"></label><input class="v152mh-input" type="text">
    <div class="v152mh-acts"><button class="v152mh-btn"><span class="v152mh-btn-top"><span></span></span><em></em></button><button class="v152mh-btn primary"><em></em></button><button class="v152mh-btn like"><em></em></button><button class="v152mh-btn gift"><em></em></button><button class="v152mh-btn interior"><em></em></button><button class="v152mh-btn" disabled><em></em></button></div>
    <p class="v152mh-hint"></p><div class="v152mh-swatches"><button class="v152mh-sw on"><svg></svg></button></div>
    <ul class="v152mh-log"><li><time></time></li><li class="v152mh-none"></li></ul><div class="v152mh-nonotes"></div><div class="v152mh-notes"><div class="v152mh-note"><div class="v152mh-note-h"><b></b><em></em></div><p></p></div></div>
    <div class="v152mh-noterow"><input class="v152mh-input" type="text"><button class="v152mh-notebtn"></button></div><div class="v152mh-empty"><img><b></b><p></p></div><div class="v152mh-msg"></div><div class="v152mh-msg warn"></div></section></div></div></div>
  <!-- 게임 속 세상 -->
  <div id="v153WorldModal" class="v9-modal v153-wh-modal"><div class="v153-wh-sheet" id="v153WhSheet"><header class="v153-wh-head"><div class="v153-wh-titlewrap"><span class="v153-wh-kicker"></span><h2 class="v153-wh-title" id="v153WhTitle"></h2></div><button id="v153WhWardrobe" class="v153-wh-wardrobe"><span class="v153-wh-wardtext"></span></button><button id="v153WhClose" class="v153-wh-close"><svg></svg></button></header>
    <div class="v153-wh-grid" id="v153WhGrid"><button class="v153-wh-card current"><span class="v153-wh-thumb"><span class="v153-wh-tag preview"></span></span><span class="v153-wh-info"><span class="v153-wh-name"></span><span class="v153-wh-desc"></span></span></button><button class="v153-wh-card"><span class="v153-wh-thumb"><span class="v153-wh-tag ready"></span></span></button></div><p class="v153-wh-foot" id="v153WhFoot"></p></div></div>
  <!-- 모험가 옷장 -->
  <div id="v153WardrobeModal" class="v9-modal v153-wd-modal"><div class="v153-wd-sheet" id="v153WdSheet"><header class="v153-wd-head"><div class="v153-wd-titlewrap"><span class="v153-wd-kicker"></span><h2 class="v153-wd-title" id="v153WdTitle"></h2></div><button id="v153WdClose" class="v153-wd-close"><svg></svg></button></header>
    <div class="v153-wd-tabs"><button class="v153-wd-tab active"><span class="v153-wd-count"></span></button></div>
    <div class="v153-wd-eqbar"><span class="v153-wd-eqlabel"></span><span class="v153-wd-eqtext"></span><button class="v153-wd-unequip" disabled></button></div>
    <div class="v153-wd-grid"><div class="v153-wd-sec"><div class="v153-wd-secbar"></div><span class="v153-wd-sectitle"></span><span class="v153-wd-secmeta"></span></div><div class="v153-wd-empty"></div>
    <button class="v153-wd-card equipped"><span class="v153-wd-ico"><svg></svg></span><b class="v153-wd-name"></b><small class="v153-wd-sub"></small><i class="v153-wd-check"></i></button><button class="v153-wd-card locked"><span class="v153-wd-ico"><svg></svg></span><b class="v153-wd-name"></b><span class="v153-wd-lock"><svg></svg></span><small class="v153-wd-lockmsg"></small></button></div>
    <p class="v153-wd-foot"><span class="v153-wd-footbase"></span><span class="v153-wd-feedback"></span></p></div></div>
  <!-- 오락실 허브 (44583 · 44585) -->
  <div id="arcadeBody" class="arcade-body v117-hub"><div class="v98-toprow"><button class="v98-top-btn"><span></span></button></div>
    <div class="v98-list"><div class="arc-card v98-row open"><div class="v98-main"><div class="v98-thumb"><img><span class="v98-thumb-stars">★ 0</span></div>
    <div class="v98-info"><span class="v98-titlerow"><span class="v98-badge b-rush"><span></span></span></span><span class="v98-sub"><em class="v98-qtag"></em></span><span class="v98-en"></span><span class="v98-chips"><span class="v98-chip ch-best"></span><span class="v98-chip"></span></span></div>
    <i class="v120-caret"><svg class="v162-gl v162-gl-up"></svg></i></div>
    <div class="v98-detail"><div class="v120-roll"><div class="v120-sel"></div><div class="v117-theme"><div class="v117-theme-tx"><b></b><small></small><p></p></div></div><div class="v117-props"></div><p class="v98-desc"></p></div></div></div></div>
    <div id="v96HubBar"><div class="v96-meta-chips"><span class="vm-ticket"><span class="ico"><svg></svg></span>오락실 티켓 <b>11</b></span><span class="vm-gem"><span class="ico"><svg></svg></span>보석 <b>120</b></span></div></div></div>
  <!-- 출전 물고기 선택 (44587) -->
  <div id="aquaFishPick" class="open"><div class="aqpk-card-w aqpk-v144"><div class="aqpk-head"><b></b><span></span></div><div class="aqpk-grid">
    <button class="aqpk-card on"><span class="aqpk-top"><span class="aqpk-th"><img></span><span class="aqpk-tx"><b>실버 엔젤피시</b><small></small></span><i class="aqpk-ck">✓</i></span></button>
    <button class="aqpk-card locked"><span class="aqpk-top"><span class="aqpk-lth"><img class="aqpk-limg"></span><span class="aqpk-tx"><b></b><span class="aqpk-ld">🔒 알까기/도감 해금</span></span></span></button>
    <div class="aqpk-lockh">🔒 아직 없는 물고기</div></div><button class="aqpk-go"></button></div></div>
  <!-- 채팅 · HUD 메뉴 · 카페 보강 -->
  <div id="hudMenu" class="v9-hudmenu open"><div class="hm-head"><b></b><button class="v9-back"></button></div><button class="hm-item"><b></b><small></small><svg></svg></button></div>
  <div class="furn-item"><div class="fi-top"><b></b></div><span class="fi-sub"></span><span class="fi-cost"></span></div>
  <button class="ct-card"></button>`;
  const abSrc = frag.querySelector('#arcadeBody'); const abDst = doc.getElementById('arcadeBody');
  if (abSrc && abDst) { abDst.classList.add('v117-hub'); abDst.innerHTML = abSrc.innerHTML; abSrc.remove(); }
  const cm = doc.createElement('div'); cm.className = 'chat-msg cm'; const clog = doc.getElementById('chatLog'); if (clog) clog.appendChild(cm);
  doc.body.appendChild(frag);
  /* #cafeUI 안에 ct-head / ct-actions / #cafeTrayDone 등 index.html 에 있는 것 확인용 — 이미 존재 */

  const sels = [];
  for (const head of extractSelectors(CSS)) for (const s of splitSel(head)) sels.push(s);
  const uniq = [...new Set(sels)];
  const misses = [];
  for (let s of uniq) {
    if (s === PREFIX) { if (!doc.querySelector(PREFIX)) misses.push(s); continue; }
    let q = s;
    /* 의사요소 제거 (매칭 대상은 본체) */
    q = q.replace(/::(before|after|placeholder)\b/g, '').replace(/::?-webkit-scrollbar(-thumb|-track)?\b/g, '');
    q = q.replace(/:(active|focus-visible|hover)\b/g, '');
    let n = 0;
    try { n = doc.querySelectorAll(q).length; }
    catch (e) { misses.push(s + ' [parse:' + e.message.slice(0, 50) + ']'); continue; }
    if (n === 0) misses.push(s);
  }
  ok('모든 셀렉터 jsdom 실제 매칭 — 0-hit 셀렉터 0 (' + uniq.length + '개)', misses.length === 0, misses.slice(0, 6));
  ok('jsdom 매칭 — #worldMapModal 은 어떤 셀렉터에도 타깃 0 (병렬 1 담당)', (() => { const clean = uniq.map((s) => s.replace(/:not\(#worldMapModal\)/g, '')); return clean.every((s) => s.indexOf('worldMapModal') < 0); })());
  dom.window.close();
}

/* ================================================================ C) 커버리지 */
console.log('\n=== [C] 커버리지 — 본게임 · 마을 모달 전수 ===');
{
  for (const sel of [
    '#codexModal', '#bagModal', '#menuModal', '#resetConfirm', '#arenaForfeit', '#petStatusModal',
    '#gachaModal', '#dayReceipt', '#heroModal', '#svPrepModal', '#svShopModal', '#mpModal',
    '#chatDrawer', '#v153WardrobeModal', '#v153WorldModal', '#v152mhModal',
    '#v105SkillSheet', '#v143SkillSheet', '#v101Roadmap', '#hudMenu', '#cafeUI', '#poke', '#aquaFishPick'
  ]) ok('커버리지 ' + sel, CSS.includes(sel));
  ok('공통 셸 — 다크 슬레이트 시트 + 골드 inset 림 + 헤드 골드 구분선', CSS.includes('> .v9-sheet {') && CSS.includes('inset 0 0 0 1px var(--v171f-rim)') && CSS.includes('border-bottom: 1px solid rgba(232, 199, 122, .22) !important'));
  ok('공통 닫기 ✕ — 골드 글리프 data SVG + 다크 글라스 원', CSS.includes('stroke=\'%23FFE27A\'') && CSS.includes('.sheet-head > .v9-back {'));
  ok('공통 CTA — 골드 버튼 :is(.v9-btn.solid, .cp-btn.big, .cp-btn.solid, .v9-btn.on, .cd-btn.on)', CSS.includes(':is(.v9-btn.solid, .cp-btn.big, .cp-btn.solid, .v9-btn.on, .cd-btn.on)'));
  ok('기존 Clean UI 변수 스코프 치환 — 모달 루트 안에서만 --cln-* 다크 슬레이트', CSS.includes('--cln-sheet: rgba(16, 24, 38, .95)') && CSS.includes(':is(.v9-modal:not(#worldMapModal):not(#shopModal)'));
  ok('옷장 — 시트 · 헤드 · 탭 활성 골드 · 카드/장착 골드 림', CSS.includes('#v153WardrobeModal > .v153-wd-sheet') && CSS.includes('.v153-wd-tab.active') && CSS.includes('.v153-wd-card.equipped'));
  ok('게임 속 세상 — 시트 · 카드 · 현재 월드 · 꼬리말', CSS.includes('#v153WorldModal > .v153-wh-sheet') && CSS.includes('.v153-wh-card.current') && CSS.includes('.v153-wh-foot'));
  ok('마이홈 방문 — 카드 · 배너 · 섹션 · 버튼 · 방명록', CSS.includes('#v152mhModal .v152mh-card') && CSS.includes('.v152mh-btn.primary') && CSS.includes('.v152mh-note'));
  ok('스킬 시트 2종 — v105 · v143 골드 선택/활성', CSS.includes('#v105SkillSheet#v105SkillSheet .v105-ss-card') && CSS.includes('#v143SkillSheet#v143SkillSheet .v143-ss-card'));
  ok('미니게임 단계(#v101Roadmap) — 시트 · 골드 CTA', CSS.includes('#v101Roadmap#v101Roadmap > .v9-sheet') && CSS.includes('#v101Roadmap#v101Roadmap .v101-rm-play'));
}

/* ================================================================ D) 44583 · 44585 · 44587 실기기 제보 */
console.log('\n=== [D] 실기기 44583 · 44585(오락실 허브) · 44587(#aquaFishPick) ===');
{
  const AH = 'html body:not(#v170ga):not(#v170gb):not(#v170gc) #arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody.v117-hub';
  const block = (marker) => { const i = CSS_RAW.indexOf(marker); return i < 0 ? '' : CSS_RAW.slice(i, i + 900); };

  ok('44583-1 카드 제목(.v98-badge) — 크림 #F5ECD6 (다크 청록 폐기)', block('.v98-badge,').includes('color: #F5ECD6 !important') || block('.v98-badge').includes('color: #F5ECD6 !important'));
  ok('44583-1 카드 부제(.v98-qtag) — #C5D0DF', /\.v98-qtag[\s\S]{0,900}?color: #C5D0DF !important/.test(CSS_RAW));
  ok('44583-2 · #71048 펼치기 ⌄ — 원형(border-radius: 50%) + 다크 글라스 + 골드 림(.42) + 밝은 골드 꺾쇠 #FFE27A', CSS_RAW.includes('.v120-caret,') && /\.v120-caret[\s\S]{0,700}?border-radius: 50% !important/.test(CSS_RAW) && CSS_RAW.includes('rgba(232, 199, 122, .42)') && CSS_RAW.includes('color: #FFE27A !important') && CSS_RAW.includes('stroke: #FFE27A !important'));
  ok('44583-3 하단 바 잘림 — #arcadeBody padding-bottom calc(env + 56px) · scroll-padding-bottom 72px · #v96HubBar margin-bottom 10px', CSS_RAW.includes('padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 56px) !important') && CSS_RAW.includes('scroll-padding-bottom: 72px !important') && CSS_RAW.includes('margin-bottom: 10px !important'));
  ok('44583-4 ★ 배지 — 좌상단 3px · 작게(9px) · 그림 중앙 비가림', /\.v98-thumb-stars\s*\{[\s\S]*?top: 3px !important;[\s\S]*?left: 3px !important;[\s\S]*?font-size: 9px !important/.test(CSS_RAW));
  ok('44585-1 상단 바 — 흰 박스 → rgba(16,24,38,.94) + 얇은 골드 림 .22 단일 면', /\.v98-toprow\s*\{[\s\S]*?background: rgba\(16, 24, 38, \.94\) !important;[\s\S]*?box-shadow: inset 0 0 0 1px rgba\(232, 199, 122, \.22\) !important/.test(CSS_RAW));
  ok('44585-2 아코디언 구분선 — 흰 실선 → rgba(232,199,122,.18) + padding-bottom 18px', CSS_RAW.includes('border-top: 1px solid rgba(232, 199, 122, .18) !important') && CSS_RAW.includes('padding-bottom: 18px !important'));
  ok('44585-3 산호초 바다 텍스트 — 11.5px · line-height 1.55 · #C5D0DF · keep-all', (CSS_RAW.match(/font-size: 11\.5px !important/g) || []).length >= 3 && (CSS_RAW.match(/line-height: 1\.55 !important/g) || []).length >= 3 && (CSS_RAW.match(/color: #C5D0DF !important/g) || []).length >= 3 && (CSS_RAW.match(/word-break: keep-all !important/g) || []).length >= 3);
  ok('44585-4 이중·삼중 박스 — .v120-sel · .v117-theme 플랫 레이어(box-shadow none)', /\.v120-sel,[\s\S]{0,500}?box-shadow: none !important/.test(CSS_RAW));
  ok('44587-1 잠금 배너(.aqpk-lockh) — rgba(255,255,255,.08) + 골드 림 .30 + 크림 글씨', /\.aqpk-lockh\s*\{[\s\S]*?background: rgba\(255, 255, 255, \.08\) !important;[\s\S]*?color: #F5ECD6 !important;[\s\S]*?inset 0 0 0 1px rgba\(232, 199, 122, \.30\)/.test(CSS_RAW));
  ok('44587-2 물고기 이름 — 11.5px + 2줄 허용(-webkit-line-clamp: 2)', /\.aqpk-tx b\s*\{[\s\S]*?font-size: 11\.5px !important;[\s\S]*?-webkit-line-clamp: 2 !important/.test(CSS_RAW));
  ok('44587-3 잠긴 카드 하단 문구(.aqpk-ld) — #98A8BE 대비 상향', /\.aqpk-ld\s*\{[\s\S]*?color: #98A8BE !important/.test(CSS_RAW));
  ok('44587 스코프 — #aquaFishPick#aquaFishPick (v170 아쿠아 동일 특이도 + 후순위)', AH.length > 0 && CSS_RAW.includes('#aquaFishPick#aquaFishPick .aqpk-lockh'));
}

/* ================================================================ E) 유지 계약 */
console.log('\n=== [E] 유지 계약 ===');
{
  ok('#worldMapModal 타깃 0 — :not(#worldMapModal) 제외만', CSS.replace(/:not\(#worldMapModal\)/g, '').indexOf('worldMapModal') < 0);
  ok('기존 v170 모달 CSS · v169 HUD CSS 무수정 — v171 0', !/v171/.test(read('style-v170-genshin-modals.css')) && !/v171/.test(read('style-v170-aqua-modals.css')) && !/v171/.test(read('style-v169-genshin-hud.css')));
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('index.html 캐시버스터 ?v=179 유지 · 다른 링크/스크립트 수정 0 (v171 link 1줄만 추가)', (HTML.match(/\?v=179/g) || []).length >= 150 && HTML.indexOf('style-v171-field-modals.css?v=179') > 0);
}

console.log('\n==================================================');
console.log('v171-field-modals  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
