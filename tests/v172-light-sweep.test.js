/* v172 병렬 3 — 전 CSS 옛 흰/크림 잔재 전수 스캔 & 원신 다크 슬레이트 100% 소탕 (style-v172-light-sweep.css)
   실행: node tests/v172-light-sweep.test.js   (Node + jsdom · 브라우저/스크린샷 미사용)
   검증:
   A. 문법 · CSS 존재 · rrweb-cssom 파싱 · 중괄호 균형 · 외부 요청 0 · index 최후미 link 1줄 · 원신 토큰 · 모든 규칙 접두사
   B. 보존 경계 — 병렬 1(#arenaLadder · #dungeonUI · #dgMapPanel · #m3HelpSheet · .lw-*) ·
      병렬 2(#arcadePlay · #v59Hud · #arcadeResult · 미니게임 HUD) 무접촉 ·
      보드 타일/캔버스/월드 스카이/월드 일러스트(.v153-wh-thumb·.v153-wh-emblem) 무접촉 · blur 0 · 4px 골드 스크롤바
   C. jsdom 실제 매칭 — 314개 셀렉터 전부 1건 이상 매칭 (0-hit 0)
   D. 실기기 제보 44614(#v153WorldModal) · 44616(#v161HouseInterior) 반영값
   E. 소탕 커버리지 17계열
   F. 계약 — v171/v170/v169/v168 CSS 무수정 · docs/UI-UNIFICATION-AUDIT-V172.md 존재 */
'use strict';
const fs = require('fs');
const path = require('path');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const CSSOM = require('rrweb-cssom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

const CSS_PATH = 'style-v172-light-sweep.css';
const CSS_RAW = read(CSS_PATH);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const PREFIX = 'html body:not(#v172la):not(#v172lb):not(#v172lc)';

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }
/* 최상위 콤마만 분리 (:is(...) · :not(...) 내부 콤마 보존) */
function splitTop(sel) {
  const out = []; let cur = '', dep = 0;
  for (const ch of sel) {
    if (ch === '(' || ch === '[') dep++;
    else if (ch === ')' || ch === ']') dep--;
    if (ch === ',' && dep === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/* ================================================================ [A] */
section('[A] 문법 · 파일 · index 최후미 link · 원신 토큰 · 접두사');
ok('신규 CSS 존재 — style-v172-light-sweep.css', fs.existsSync(P(CSS_PATH)));
{
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('중괄호 균형', ob === cb && ob > 250, { open: ob, close: cb });
  let sheet = null, parseErr = null;
  try { sheet = CSSOM.parse(CSS); } catch (e) { parseErr = e.message; }
  ok('rrweb-cssom 파싱 성공 · 규칙 250+', !!sheet && sheet.cssRules.length > 250, { err: parseErr, n: sheet && sheet.cssRules.length });
  const sels = [];
  (function walk(rules) { for (const r of rules) { if (r.cssRules) walk(r.cssRules); if (r.selectorText) sels.push(r.selectorText); } })(sheet.cssRules);
  global.__V172_RULES = sels;
  ok('셀렉터 규칙 수 300+', sels.length >= 300, { n: sels.length });
  let bad = [];
  for (const st of sels) {
    const parts = splitTop(st);
    for (const p of parts) {
      const t = p.trim();
      if (!t) continue;
      const head = /^html body(?:\.[A-Za-z-]+)?((?::not\([^)]*\))+)/.exec(t);
      const okPre = !!head && t.indexOf(':not(#v172la)') > 0 && t.indexOf(':not(#v172lb)') > 0 && t.indexOf(':not(#v172lc)') > 0 && head[1].split(':not(').slice(1).every(x => /^(#v172l[abc]|\.mode-field)\)/.test(x));
      if (!okPre) bad.push(t.slice(0, 90));
    }
  }
  ok('모든 셀렉터에 v172 접두사(html body:not(#v172la):not(#v172lb):not(#v172lc))', bad.length === 0, bad.slice(0, 5));
  ok('@import 0 · 외부 http(s) 요청 0', !/@import/i.test(CSS) && !/url\(\s*['"]?https?:/i.test(CSS));
  ok('index.html — style-v172-light-sweep.css?v=185 정확히 1회 · 최후미(aqua-root 다음 · </head> 직전)', (HTML.match(/style-v172-light-sweep\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v171-aqua-root.css?v=185">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=185">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=185">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=185">\n</head>'));
  ok('index.html — 캐시버스터 ?v=185 유지', (HTML.match(/\?v=185/g) || []).length >= 150);
  // 원신 토큰
  for (const tok of ['--v172ls-slate: rgba(16, 24, 38, .94)', '--v172ls-tile: rgba(30, 44, 68, .86)', '--v172ls-rim: rgba(232, 199, 122, .48)', '--v172ls-cream: #F5ECD6', '--v172ls-gold: #FFE27A', '--v172ls-gold-ink: #231A08', 'linear-gradient(180deg, #FFE58C 0%, #F3C65B 52%, #D9A23C 100%)']) {
    ok('토큰 ' + tok, CSS.includes(tok));
  }
  const bfVals = [...CSS.matchAll(/(?:^|[;{\s])-?backdrop-filter:\s*([^;!]+)/g)].map(m => m[1].trim());
  ok('backdrop-filter: none !important 규칙 존재 · blur 값 0', /backdrop-filter:\s*none\s*!important/.test(CSS) && bfVals.length > 0 && bfVals.every(v => v === 'none'), [...new Set(bfVals)]);
  ok('4px 골드 스크롤바 규칙 존재', /width:\s*4px\s*!important/.test(CSS) && /rgba\(232, 199, 122, \.40\)\s*!important/.test(CSS));
}

/* ================================================================ [B] */
section('[B] 보존 경계 — 병렬 1/2 · 보드/캔버스 · 월드 일러스트 무접촉');
for (const t of ['#arenaLadder', '#dungeonUI', '#dgMapPanel', '#m3HelpSheet', '.lw-', '#arcadePlay', '#v59Hud', '#arcadeResult', '#svDraft', '#svChest', '#svOffer', '#m3Board', '.m3-cell', '.pd-board', '.v161hi-sky', '.v161hi-canvas', '.v153-wh-thumb', '.v153-wh-emblem']) {
  ok('CSS 에 없음 — ' + t, CSS.indexOf(t) === -1);
}
ok('#v171·#v170·#v169·#v168 CSS 무수정 (v171-field-modals 의 #v153WorldModal 규칙 그대로 존재)',
  read('style-v171-field-modals.css').includes('html body:not(#v170ga):not(#v170gb):not(#v170gc) #v153WorldModal > .v153-wh-sheet') &&
  read('style-v168-worldhub-44425.css').includes('#v153WorldModal#v153WorldModal .v153-wh-card') &&
  read('style-v169-genshin-hud.css').includes('html body.mode-field #hud#hud #flMini') &&
  read('style-v170-genshin-modals.css').includes('#arcadeHubModal'));

/* ================================================================ [C] jsdom 매칭 */
section('[C] jsdom 실제 매칭 — 전 셀렉터 0-hit 0');
const index = HTML;
const extra = `
<div id="v143StoryLayer" class="is-open"><div class="v143st-dim"></div><div class="v143st-sheet"><div class="v143st-grip"></div><div class="v143st-head"><div class="v143st-headtxt"><span class="v143st-kicker">k</span><h2 class="v143st-title">t</h2></div><button class="v143st-x"><svg><path/></svg></button></div><div class="v143st-strip"><ol class="v143st-steps"><li class="v143st-step is-done is-cur is-sel"><button class="v143st-stepbtn"><span class="v143st-dot"><b>1</b></span><span class="v143st-stepno">1</span></button></li></ol></div><div class="v143st-body"><button class="v143st-row is-ready is-done is-locked"><span class="v143st-row-no">1</span><span class="v143st-row-title">t</span><span class="v143st-row-state">s</span></button><div class="v143st-card is-done is-ready is-locked"><div class="v143st-banner"><img class="v143st-badge"></div><span class="v143st-bno">1</span><span class="v143st-bstate">s</span><div class="v143st-cardbody"><h3 class="v143st-ctitle">t</h3><p class="v143st-csub">c</p><div class="v143st-sec"><span class="v143st-seclab"><b>1</b></span><div class="v143st-quote is-clear"><p>q</p></div></div><ul class="v143st-goals"><li class="v143st-goal is-done"><span class="v143st-goal-ic"><img></span><span class="v143st-goal-tx">g</span></li></ul><div class="v143st-rews"><span class="v143st-rew is-title">r</span></div><button class="v143st-claim is-wait">c</button><div class="v143st-done-note">d</div><div class="v143st-locknote">l</div></div></div><div class="v143st-reward is-on"><div class="v143st-rw-panel"><span class="v143st-rw-kick">k</span><h3 class="v143st-rw-title">t</h3><ul class="v143st-rw-list"><li class="is-title"><span>r</span></li></ul><p class="v143st-rw-next">n</p><button class="v143st-rw-ok">o</button></div></div></div></div></div>
<button class="v143st-mini"><img class="v143st-mini-ic"><span class="v143st-mini-txt"><b>1</b> t</span><span class="v143st-mini-prog is-claim">p</span></button>
<div id="questRewardPop" class="on"><div class="qrp-in"><span class="qrp-ico"><img></span><div class="qrp-body"><span class="qrp-kicker">k</span><b class="qrp-title">t</b><div class="qrp-chips"><span class="qrp-chip">c</span></div></div><span class="qrp-next">n</span></div></div>
<div id="flPop" class="v152-fl-pop on"><img class="v152-fl-ico-img"><span class="v152-fl-poptx">t</span></div>
<div id="flCard" class="v152-fl-card open"><div class="v152-fl-head"><div class="v152-fl-tabs"><button class="v152-fl-tab on">a</button><button class="v152-fl-tab">b</button></div><button class="v152-fl-x">x</button></div><div class="v152-fl-rows"><div class="v152-fl-row ready"><span class="v152-fl-ico"><img class="v152-fl-ico-img"></span><span class="v152-fl-mid"><b class="v152-fl-title">t</b><span class="v152-fl-sub">s</span><span class="v152-fl-bar"><em></em></span></span><span class="v152-fl-state done">d</span><button class="v152-fl-claimbtn">c</button></div><div class="v152-fl-att"><div class="v152-fl-att-top"><span class="v152-fl-att-streak"><em>1</em></span><span class="v152-fl-att-status">s</span></div><div class="v152-fl-att-grid"><div class="v152-fl-att-cell done ready grand"><span class="v152-fl-att-day">d</span><span class="v152-fl-att-ico"><img class="v152-fl-ico-img"></span><b class="v152-fl-att-main">m</b><span class="v152-fl-att-sub">s</span></div></div><div class="v152-fl-att-foot"><button class="v152-fl-att-btn">b</button><button class="v152-fl-att-done">d</button></div></div></div><div class="v152-fl-foot"><b>f</b></div></div>
<div id="v152mhCtx" class="v152mh-ctx show"><span class="v152mh-ctx-ico"><img></span><span class="v152mh-ctx-txt"><b class="v152mh-ctx-title">t</b><small class="v152mh-ctx-sub">s</small></span><span class="v152mh-ctx-chev">v</span></div>
<div id="v161HouseInterior" class="v9-modal open"><div class="v161hi-stage"><div class="v161hi-sky"></div><canvas class="v161hi-canvas"></canvas></div><div class="v161hi-top"><div class="v161hi-badge"><span class="v161hi-badge-ico">h</span><b>달이님의 집</b><em>2D</em></div><button class="v161hi-exit">나가기</button></div><div class="v161hi-hint">안내</div><div class="v161hi-ctrl"><button class="v161hi-cbtn">↺</button><button class="v161hi-cbtn">↻</button></div><div class="v161hi-fallback">f</div></div>
<div id="cafeCook" class="on done perfect stage-fail stage-success"><div class="cck-head"><span class="cck-title">t</span><span class="cck-hint">h</span></div><div class="cck-bar"><span class="cck-zone mint"></span><span class="cck-zone gold"></span><span class="cck-mark"></span></div><div class="cck-legend"><span class="cck-lg g">g</span><span class="cck-lg m">m</span><span class="cck-lg x">x</span></div><div class="cck-res">r</div><span class="cck-note">n</span></div>
<div id="cafeCook" class="done good"><div class="cck-res">r</div></div>
<div id="cafeCook" class="done miss"><div class="cck-res">r</div></div>
<div id="cafeTop3"><div class="ct3-h"><b>t</b><span>s</span><button class="ct3-more"><span class="ico chibi-ico"><img class="rot180"></span></button></div><div class="ct3-row"><button class="ct3-card on atk candy off"><span class="ct3-name">n</span><span class="ct3-badge"><em>b</em></span><span class="ct3-act">a</span></button></div><button class="ct3-bar"><b>b</b><span class="ct3-chev"></span></button></div>
<div id="cafeMenuBoard"><button class="cm-item"><img><b>n</b></button></div>
<div id="cafeOrderLayer"><div class="co-badge fresh co-served"><img><b>n</b><em>e</em><span class="co-bar"><u></u></span></div></div>
<div id="cafeVip" class="cafe-vip-react cafe-react-joy cafe-react-upset" data-react-line="x"></div>
<div id="cafePetCard" class="cafe-pet-card glass on cafe-dock"><div class="cd-line">l</div><div class="cd-top"><div class="cd-id"><b>n</b><em>Lv.1</em><span>s</span></div><div class="cd-needs"><span class="cd-need"><span>s</span><i><em></em></i></span></div><button class="cd-close"><svg></svg></button></div><div class="cd-acts"><button class="cd-act" data-pet-act="tease">t</button><button class="cd-act" data-pet-act="pet">p</button><button class="cd-act" data-pet-act="snack">s</button><button class="cd-act" data-pet-act="trick">t</button><button class="cd-act" data-pet-act="play">p</button></div></div>
<div id="v96Npc" class="v96-npc on">n</div>
<div id="v105Quick"><div class="v105-qlist"><button class="v105-qslot"><i class="v105-qcd"></i><b class="v105-qn">×5</b><span class="v105-ql">물약</span></button></div><button class="v105-qtoggle"><img></button></div>
<div id="v105ChatLayer"><div class="v105-chatb"><span class="v105-cb-name">n</span><span class="v105-cb-text">t</span></div></div>
<div id="v101Radial" class="v101-radial fan on"><button class="v101-rad-item class"><i class="v101-rad-ico"><span class="ico"></span></i><b>스킬</b><small>s</small></button><button class="v101-rad-item off"><i class="v101-rad-ico"><img></i><small>s</small></button><button class="v101-rad-close"><svg class="v162-gl"></svg></button></div>
<div class="bubble3d v101-say"><span class="v101-say-chip"><img></span></div>
<div id="v99NoTicket" class="v9-modal v96-modal open v99-notk"><div class="v96-sheet notk-sheet"><div class="notk-ico"><svg></svg></div><b class="notk-title">t</b><p class="notk-text">x</p><div class="notk-btns"><button class="v9-btn solid">b</button><button class="v9-btn">c</button></div></div></div>
<div id="fullscreenNotice" class="gds-fs-notice">n</div>
<div id="v100Curtain" class="on"><div class="gds-front gds-brand gds-brand-small"><span class="gds-brand-ko">팡팡 펫 월드</span></div></div>
<div id="toastLayer"><div class="v9-toast on good warn">t</div></div>
<div id="emoteLayer"><div class="bubble3d">b</div><div class="float3d">f</div></div>
<div class="poi-label door near"><span>p</span></div><div class="wild-label near">w</div>
<div id="v153WorldModal" class="v9-modal v153-wh-modal open"><div class="v153-wh-sheet"><header class="v153-wh-head"><div class="v153-wh-titlewrap"><span class="v153-wh-kicker">GAME WORLD HUB</span><h2 class="v153-wh-title">게임 속 세상</h2></div><button class="v153-wh-wardrobe"><svg class="v153-wh-coat"></svg><span class="v153-wh-wardtext">옷장</span></button><button class="v153-wh-close"><svg><path/></svg></button></header><div class="v153-wh-grid" id="v153WhGrid"><button class="v153-wh-card current"><span class="v153-wh-thumb"><svg class="v153-wh-emblem"></svg></span><span class="v153-wh-info"><span class="v153-wh-namerow"><span class="v153-wh-tag preview">p</span><span class="v153-wh-tag ready">r</span><span class="v153-wh-cur">현재</span></span><b class="v153-wh-name">n</b><span class="v153-wh-desc">d</span></span></button></div><p class="v153-wh-foot">f</p></div></div>
<div id="titleScr" class="gds-front gds-title"><button id="btnTitleReset">처음부터 시작</button></div>
`;
const creatorExtra = '<div class="cr-card on"><span class="cr-medallion"></span><b>b</b><small>s</small></div><button class="cr-color on"></button><div class="cr-toast on">t</div><div class="cr-name invalid"><input id="crNameInput"><div class="cr-name-hint need-ticket">h</div><span class="cr-ticket-bar"><span class="miss">m</span><span class="ok">o</span></span></div><button class="cr-start">s</button><button class="cr-motion">m</button>';
function makeDom(bodyClass) {
  let html = index.replace('<body class="boot mode-title">', '<body class="' + bodyClass + '">');
  html = html.replace('</body>', extra + '\n</body>');
  const dom = new JSDOM(html, { pretendToBeVisual: true });
  const d = dom.window.document;
  d.querySelector('#hud').appendChild(d.querySelector('#flCard'));
  d.querySelector('#hud').appendChild(d.querySelector('#flPop'));
  const cu = d.querySelector('#cafeUI');
  ['cafeTop3', 'cafeMenuBoard', 'cafePetCard', 'cafeVip'].forEach(id => { const el = d.querySelector('#' + id); if (el) cu.appendChild(el); });
  const cr = d.querySelector('#creatorScr'); if (cr) cr.insertAdjacentHTML('beforeend', creatorExtra);
  const sw = d.querySelector('#hudEditSwap'); if (sw) sw.classList.add('on');
  const st = d.querySelector('#arenaStreak'); if (st) st.classList.add('hot');
  const tr = d.querySelector('#arenaTrainer'); if (tr) tr.innerHTML = '<span class="at-who">w</span><span class="at-line">l</span>';
  const sk = d.querySelector('#arenaSkill'); if (sk) sk.classList.add('ready');
  const ar = d.querySelector('#arenaResult'); if (ar) ar.innerHTML = '<div class="res-card"><div class="res-btns"><button class="v9-btn solid">a</button><button class="v9-btn">b</button></div></div>';
  return dom;
}
const doms = [makeDom(''), makeDom('mode-field mode-cafe mode-dungeon mode-arena'), makeDom('mode-field')];
function sanitize(sel) {
  let s = sel;
  s = s.replace(/::[a-zA-Z-]+(\([^)]*\))?/g, '');
  s = s.replace(/:(active|hover|focus-visible|focus|disabled)/g, '');
  s = s.replace(/:not\(\[disabled\]\)/g, '');
  return s.trim();
}
{
  const sels = global.__V172_RULES;
  let zero = [], matched = 0, skipped = 0;
  for (const sel of sels) {
    const parts = splitTop(sel).map(x => sanitize(x)).filter(Boolean);
    let okm = false, skip = false;
    for (const p of parts) {
      if (/:has\(|:nth-|:not\(\s*\[/.test(p)) { skip = true; continue; }
      try { if (doms.some(d => d.window.document.querySelector(p))) { okm = true; break; } } catch (e) { skip = true; }
    }
    if (okm) matched++; else { zero.push(sel.replace(/\s+/g, ' ').slice(0, 140)); if (skip) skipped++; }
  }
  ok('jsdom 매칭 — 0-hit 셀렉터 0 (전 셀렉터 1건 이상 매칭)', zero.length === 0, { matched, total: sels.length, zero: zero.slice(0, 6), skipped });
}

/* ================================================================ [D] */
section('[D] 실기기 제보 44614 · 44616 반영값');
{
  // 44614 #v153WorldModal — v168(2 ID)를 이기도록 #v153WorldModal#v153WorldModal (5 ID) 사용
  ok('44614 — #v153WorldModal#v153WorldModal 셸: 다크 슬레이트 + 골드 림 · blur 0',
    CSS.includes(PREFIX + ' #v153WorldModal#v153WorldModal > .v153-wh-sheet') &&
    /#v153WorldModal#v153WorldModal > \.v153-wh-sheet \{[\s\S]*?rgba\(16, 24, 38, \.96\)[\s\S]*?inset 0 0 0 1px var\(--v172ls-rim\)/.test(CSS));
  ok('44614 — 초록 헤더 제거(transparent · border-bottom 골드) · 타이틀/킥커 크림·골드',
    /#v153WorldModal#v153WorldModal \.v153-wh-head \{[\s\S]*?background: transparent !important;[\s\S]*?border-bottom: 1px solid rgba\(232, 199, 122, \.22\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-title \{[\s\S]*?color: var\(--v172ls-cream\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-kicker \{[\s\S]*?color: var\(--v172ls-gold\)/.test(CSS));
  ok('44614 — 흰 카드 제거(다크 슬레이트 그라디언트) · 현재 카드 골드 링',
    /#v153WorldModal#v153WorldModal \.v153-wh-card \{[\s\S]*?linear-gradient\(180deg, rgba\(32, 46, 70, \.92\) 0%, rgba\(18, 28, 46, \.94\) 100%\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-card\.current \{[\s\S]*?inset 0 0 0 1\.5px var\(--v172ls-rim-hi\)/.test(CSS));
  ok('44614 — 옷장 버튼 다크 슬레이트+골드 림 · 닫기 X 골드 스트로크',
    /#v153WorldModal#v153WorldModal \.v153-wh-wardrobe \{[\s\S]*?rgba\(30, 44, 68, \.92\)[\s\S]*?inset 0 0 0 1px var\(--v172ls-rim\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-wardrobe \.v153-wh-coat \{[\s\S]*?var\(--v172ls-gold\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-close \{[\s\S]*?border-radius: 50% !important;[\s\S]*?color: var\(--v172ls-gold\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-close svg \{[\s\S]*?stroke: var\(--v172ls-gold\)/.test(CSS));
  ok('44614 — 태그/현재 칩 · 이름/소개/하단 텍스트 다크+크림/골드 · 6종 일러스트(thumb/emblem) 무접촉',
    /#v153WorldModal#v153WorldModal \.v153-wh-tag\.ready \{[\s\S]*?rgba\(255, 226, 122, \.14\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-cur \{[\s\S]*?var\(--v172ls-gold-btn\)[\s\S]*?var\(--v172ls-gold-ink\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-name \{[\s\S]*?color: var\(--v172ls-cream\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-desc \{[\s\S]*?color: var\(--v172ls-sub\)/.test(CSS) &&
    /#v153WorldModal#v153WorldModal \.v153-wh-foot \{[\s\S]*?background: transparent !important/.test(CSS));

  // 44616 #v161HouseInterior
  ok('44616 — #v161HouseInterior 배지·나가기·↺↻ 버튼: rgba(12,20,30,0.72) + 골드 림 rgba(232,199,122,0.46) + 크림/골드',
    CSS.includes('rgba(12, 20, 30, .72) !important') && CSS.includes('rgba(232, 199, 122, .46)') &&
    /#v161HouseInterior \.v161hi-badge,\n[\s\S]*?#v161HouseInterior \.v161hi-exit,\n[\s\S]*?#v161HouseInterior \.v161hi-cbtn \{[\s\S]*?rgba\(12, 20, 30, \.72\)[\s\S]*?rgba\(232, 199, 122, \.46\)[\s\S]*?rgba\(12, 20, 30, \.72\)|#v161HouseInterior \.v161hi-badge,[\s\S]*?rgba\(12, 20, 30, \.72\) !important/.test(CSS));
  ok('44616 — 안내 알약 힌트·폴백도 다크+골드 림 · 하늘/캔버스(.v161hi-sky/.v161hi-canvas) 무접촉',
    /#v161HouseInterior \.v161hi-hint \{[\s\S]*?rgba\(12, 20, 30, \.72\)[\s\S]*?rgba\(232, 199, 122, \.46\)/.test(CSS) &&
    /#v161HouseInterior \.v161hi-fallback \{[\s\S]*?rgba\(12, 20, 30, \.88\)/.test(CSS) &&
    CSS.indexOf('.v161hi-sky') === -1 && CSS.indexOf('.v161hi-canvas') === -1);
}

/* ================================================================ [E] */
section('[E] 소탕 커버리지 17계열');
for (const [name, tok] of [
  ['스토리 1~5장 #v143StoryLayer', '#v143StoryLayer .v143st-sheet'],
  ['요약 카드 .v143st-mini', '.v143st-mini {'],
  ['모험가 선택 #creatorScr', '#creatorScr.gds-creator {'],
  ['가로 회전 안내 #v109Rotate', '#v109Rotate {'],
  ['퀘스트 보상 팝 #questRewardPop', '#questRewardPop .qrp-in'],
  ['HUD 편집 바 #hudEditBar', '#hudEditBar.v9-editbar'],
  ['FunLoop 미션 카드 #flCard', '#hud #flCard.v152-fl-card {'],
  ['FunLoop 리워드 팝 #flPop', '#hud #flPop.v152-fl-pop {'],
  ['마이홈 놀러가기 #v152mhCtx', '#v152mhCtx.v152mh-ctx {'],
  ['마이홈 3D 실내 #v161HouseInterior', '#v161HouseInterior .v161hi-badge'],
  ['게임 속 세상 #v153WorldModal', '#v153WorldModal#v153WorldModal > .v153-wh-sheet'],
  ['카페 #cafeCook', '#cafeCook {'],
  ['카페 #cafeTop3 · #cafeMenuBoard', '#cafeUI #cafeTop3'],
  ['카페 #cafePetCard 자식', '#cafePetCard.cafe-dock .cd-line'],
  ['카페 #v96Npc · .co-badge · #cafeVip', '#v96Npc.v96-npc {'],
  ['카페 .cafe-tools .cp-btn', '#cafeUI .cafe-tools .cp-btn {'],
  ['결투장 #arenaUI #arenaBattle', '#arenaUI.v9-arena .arena-acts .abtn,'],
  ['결투장 결과 #arenaResult', '#arenaResult .res-card {'],
  ['결투장 조이스틱', 'mode-arena:not(#v172la):not(#v172lb):not(#v172lc) #hud #joyKnob'],
  ['던전 모드 잔여 (조이스틱 · #v105Quick · 토스트)', 'html body.mode-dungeon:not(#v172la):not(#v172lb):not(#v172lc) #v105Quick .v105-qslot'],
  ['필드 월드 라벨 .poi-label/.wild-label', '.wild-label.near {'],
  ['필드 3D 채팅 .v105-chatb', '#v105ChatLayer .v105-chatb {'],
  ['필드 스킬 레디얼 #v101Radial', '.v101-radial .v101-rad-ico {'],
  ['변경권 없음 팝 .v99-notk', '.v99-notk .notk-sheet {'],
  ['전체화면 안내 #fullscreenNotice', '#fullscreenNotice.gds-fs-notice {'],
  ['전환 커튼 #v100Curtain', '#v100Curtain {'],
  ['비-field 토스트 #toastLayer', ':not(.mode-field):not(#v172la):not(#v172lb):not(#v172lc) #toastLayer .v9-toast {'],
  ['비-field 말풍선 #emoteLayer .bubble3d', ':not(.mode-field):not(#v172la):not(#v172lb):not(#v172lc) #emoteLayer .bubble3d {'],
  ['타이틀 보조 버튼 #btnTitleReset', '#titleScr #btnTitleReset {']
]) ok('커버리지 — ' + name, CSS.includes(tok));

/* ================================================================ [F] docs */
section('[F] 감사 문서');
ok('docs/UI-UNIFICATION-AUDIT-V172.md 존재 · 전수 스캔 표/88 파일 근거 포함', fs.existsSync(P('docs/UI-UNIFICATION-AUDIT-V172.md')) && (() => { const d = read('docs/UI-UNIFICATION-AUDIT-V172.md'); return d.length > 3000 && d.includes('#v153WorldModal') && d.includes('#v143StoryLayer') && d.includes('1,014'); })());

console.log('\nv172-light-sweep  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL > 0) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
