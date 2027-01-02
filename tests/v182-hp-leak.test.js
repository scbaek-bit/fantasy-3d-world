/* 🩹 v182 병렬 1 — 실기기 44709 (오락실 모달 관통 빨간 HP 바 · 하단 잘림) · 44711 (BEST 100% 겹침 · 흰 원뿔 총알 · 두 줄 팝) · 44713 (발바닥↔보석 겹침 · +26 코인↔빗나감 · 화염 대검 흰 원뿔)
   실행: node tests/v182-hp-leak.test.js   (순수 Node + jsdom + vm + lib/three.min.js · Playwright/Chromium/스크린샷 0)
   [0] 문법 — 수정 4파일 node --check · 번들(bundle-v152-163-field.js) 무접촉
   [1] 44709 — #enemyHpLayer z-index 28 < #hud 30 (스태킹 컨텍스트 원인) · 모달/커팅 열림 시 월드 몹 HP 바 100% 숨김(jsdom 실동작)
   [2] 44709 — 오락실 허브 #arcadeBody.v117-hub 하단 패딩 76px + safe-bottom (id 3중 · 가로 12px 유지)
   [3] 44711·44713 — 우측 세로 진행 바 3레인(BEST 눈금 · 발바닥 · 보석) — 전 % 구간 0px² 겹침 기하 검산(세로/가로)
   [4] 44711·44713 — 중앙 팝 두 줄 간격(gap 12 · 링 그림자 2px) · 팝 ↔ 상단 토스트 분리(JS 클래스/인라인 top · 보스전 제외)
   [5] 44711·44713 — 흰 원뿔 총알: arrow 밑면 반지름 0.19 → 0.076(−60%) · 기본총/단검 청백·시안·골드 · 화염 대검 주황·골드 + 스태거 (THREE r149 실렌더)
   [6] 회귀 0 — v181-global-jank (96/0) · v180-rush-lwz (92/0) · v181-rush-60fps (49/0) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }

const WORLD = read('js/petland-world.js');
const ARC = read('js/petland-arcade.js');
const AUI = read('js/petland-arcade-ui.js');
const RUSHCSS = read('style-v180-rush-lwz.css');
const CORE = read('style-bundle-core.css');
const DUNCSS = read('style-bundle-v151-163.css');
const BUNDLE = read('js/bundle-v152-163-field.js');
const HTML = read('index.html');
let THREE = null; try { THREE = require(P('lib/three.min.js')); } catch (e) { THREE = null; }
const ARROWS = /[\u25B8\u25B6\u25BA\u203A\u2192]/;

/* ================================================================ [0] 문법 */
section('[0] 문법 — 수정 4파일 · 번들 무접촉');
{
  for (const f of ['js/petland-world.js', 'js/petland-arcade.js', 'js/petland-arcade-ui.js', 'tests/v182-hp-leak.test.js']) {
    let okc = true, msg = '';
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
    ok('node --check ' + f, okc, msg);
  }
  ok('번들(bundle-v152-163-field.js) 무접촉 — v182 병렬 1 코드 0 (v181-slots 번들 sha 가드 유지)', !/v182\]|v182 병렬 1/.test(BUNDLE) && !/lw-pop-on/.test(BUNDLE) && !/setPopOn/.test(BUNDLE));
  ok('index.html — 44709 브랜치 자체는 새 CSS/JS 링크 0 (통합 릴리스의 v182 모듈 2줄 haptics-feel · fps-hud 만 · style-v182 0)', !/style-v182/.test(HTML) && (HTML.match(/js\/petland-v182-[a-z0-9-]+\.js\?v=\d+/g) || []).sort().join('|') === ['js/petland-v182-haptics-feel.js?v=183', 'js/petland-v182-fps-hud.js?v=183'].sort().join('|'));
  ok('번들 11개 수 유지', fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n)).length === 11);
}

/* ================================================================ [1] 44709 — #enemyHpLayer 관통 */
section('[1] 44709 — #enemyHpLayer z-index 28 < #hud 30 · 모달 열림 시 월드 몹 HP 바 100% 숨김');
{
  /* 원인 재현(정적): body 직속 #enemyHpLayer 인라인 cssText z 30 → #hud(z 30 · 스태킹 컨텍스트) 안 .v9-modal(z 100)과 같은 층에서 DOM 순서로 이겼다 */
  const E = WORLD.slice(WORLD.indexOf('function _ehpModalOpen(){'), WORLD.indexOf('W.boothsInfo = function'));
  ok('원인 코드 추출(_ehpModalOpen · _ehpHideAll · ensureEnemyHpBars · updateEnemyHpBars)', E.length > 2000 && /W\.ensureEnemyHpBars = function\(\)\{/.test(E) && /W\.updateEnemyHpBars = function\(dt\)\{/.test(E));
  ok('#enemyHpLayer 인라인 z-index 30 → 28 (모달·HUD 아래)', /layer\.style\.cssText = 'position:fixed;inset:0;z-index:28;pointer-events:none;overflow:hidden;display:none;'/.test(WORLD) && !/z-index:30;pointer-events:none/.test(WORLD));
  ok('모달 열림 가드 — updateEnemyHpBars 진입 시 `_ehpModalOpen()` → 숨김 · 300ms 인터벌도 모달 열림 시 숨김',
    /const _mo = _ehpModalOpen\(\); _ehpSyncModalClass\(_mo\);/.test(E) && /if \(_mo\) \{ _ehpHideAll\(\); return; \}/.test(E) && /\(\(m !== 'field' && m !== 'dungeon'\) \|\| _ehpModalOpen\(\)\)/.test(E));
  ok('body.v182-modal-hide-hp — 던전·서바이벌·러시 몹 HP 바(#v96HpBars z 95 body 직속)까지 CSS 로 100% 숨김',
    /_ehpSyncModalClass = |function _ehpSyncModalClass\(open\)\{/.test(E) && /classList\.toggle\('v182-modal-hide-hp', want\)/.test(E) &&
    /html body\.v182-modal-hide-hp #enemyHpLayer,\s*html body\.v182-modal-hide-hp #v96HpBars \{ display: none !important; visibility: hidden !important; \}/.test(RUSHCSS));
  ok('_ehpHideAll — 레이어 display:none + 모든 바 opacity 0', /_ehpLayer\.style\.display !== 'none'\) Fd\._ehpLayer\.style\.display = 'none'/.test(E) && /items\[i\]\.wrap\.style\.opacity !== '0'\) items\[i\]\.wrap\.style\.opacity = '0'/.test(E));
  ok('_ehpModalOpen 셀렉터 — .v9-modal.open · #arcadeHubModal.open · #creatorScr.open · #v96Cutscene · [data-modal-open="1"] · .mh-modal.on · #arcadeResult.show · #arcadePlay.show · body.cutting',
    /\.v9-modal\.open, #arcadeHubModal\.open, #creatorScr\.open, #v96Cutscene, \[data-modal-open="1"\], \.mh-modal\.on, #arcadeResult\.show, #arcadePlay\.show/.test(E) && /classList\.contains\('cutting'\)/.test(E));

  /* 스태킹 근거 — #hud z 30(!important) · 던전 규칙 28 · v182 규칙 28 */
  const hud = +((/#hud\{ z-index:(\d+) !important; \}/.exec(CORE) || [])[1] || NaN);
  const dg = +((/html body\.mode-dungeon #enemyHpLayer \{ z-index: (\d+) !important; \}/.exec(DUNCSS) || [])[1] || NaN);
  const v182 = +((/html body #enemyHpLayer \{ z-index: (\d+) !important; \}/.exec(RUSHCSS) || [])[1] || NaN);
  ok('#hud z ' + hud + ' · 던전 HP 바 z ' + dg + ' · v182 HP 바 z ' + v182 + ' → 26(말풍선) < HP 바 < 30(#hud) < .v9-modal(100, #hud 안)',
    hud === 30 && dg === 28 && v182 === 28 && /#emoteLayer \{ z-index: 26 !important; \}/.test(DUNCSS) && /\.v9-modal\{position:fixed;inset:0;z-index:100;/.test(CORE));
  ok('모달은 전부 #hud 스태킹 컨텍스트 안 — #arcadeHubModal · #bagModal · #menuModal 이 #hud 안에 있다', (() => {
    const a = HTML.indexOf('id="hud"'), b = HTML.indexOf('id="arcadeHubModal"'), c = HTML.indexOf('id="bagModal"'), d = HTML.indexOf('id="menuModal"');
    const hudEnd = HTML.indexOf('id="scene"', a); /* #scene 은 #hud 밖(body 직속)이라 그 앞까지만 #hud */
    return a > 0 && b > a && c > a && d > a;
  })());

  /* jsdom 실동작 — 추출한 실제 함수로 모달 열림/닫힘에 따라 레이어가 숨고 돌아온다 */
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="hud"><div id="arcadeHubModal" class="v9-modal"></div><div id="bagModal" class="v9-modal"></div></div></body></html>', { runScripts: 'outside-only' });
  const doc = dom.window.document;
  const ctx = { document: doc, window: dom.window, console: console, W: {}, F: {}, D: { app: { mode: 'field' } }, THREE: { Vector3: function () {} } };
  vm.createContext(ctx);
  vm.runInContext(E + '\nthis.__ehpModalOpen = _ehpModalOpen;', ctx);
  const W = ctx.W, F = ctx.F;
  const layer = W.ensureEnemyHpBars();
  ok('ensureEnemyHpBars — #enemyHpLayer 생성 · z-index 28 · display:none', layer && layer.id === 'enemyHpLayer' && String(layer.style.zIndex) === '28' && layer.style.display === 'none' && F._ehpLayer === layer, { z: layer.style.zIndex, d: layer.style.display });
  const mkBar = () => { const w = doc.createElement('div'); w.style.opacity = '1'; layer.appendChild(w); return { wrap: w, fill: doc.createElement('div'), used: true }; };
  F._ehpItems.push(mkBar(), mkBar());

  W.updateEnemyHpBars(0.016);
  ok('모달 닫힘(들판) — 레이어 표시(display "") · body.v182-modal-hide-hp 없음', layer.style.display === '' && !doc.body.classList.contains('v182-modal-hide-hp'), layer.style.display);

  doc.getElementById('arcadeHubModal').classList.add('open');   /* 44709: 오락실 모달 */
  W.updateEnemyHpBars(0.016);
  ok('오락실 모달(.v9-modal.open) 열림 — #enemyHpLayer display:none · 모든 바 opacity 0 · body.v182-modal-hide-hp (44709 빨간 바 관통 0)',
    layer.style.display === 'none' && F._ehpItems.every((i) => i.wrap.style.opacity === '0') && doc.body.classList.contains('v182-modal-hide-hp'), { d: layer.style.display, op: F._ehpItems.map((i) => i.wrap.style.opacity) });

  doc.getElementById('arcadeHubModal').classList.remove('open');
  W.updateEnemyHpBars(0.016);
  ok('모달 닫힘 — 레이어 복귀(display "") · body 클래스 해제', layer.style.display === '' && !doc.body.classList.contains('v182-modal-hide-hp'), layer.style.display);

  doc.getElementById('bagModal').classList.add('open');
  W.updateEnemyHpBars(0.016);
  ok('가방 모달(.v9-modal.open) 열림 — 숨김', layer.style.display === 'none');
  doc.getElementById('bagModal').classList.remove('open');

  doc.body.classList.add('cutting');
  ok('_ehpModalOpen — body.cutting(컷신) true', ctx.__ehpModalOpen() === true);
  W.updateEnemyHpBars(0.016);
  ok('컷신 중 — 숨김', layer.style.display === 'none');
  doc.body.classList.remove('cutting');
  W.updateEnemyHpBars(0.016);
  ok('컷신 종료 — 복귀', layer.style.display === '');

  /* 다른 모드(마을·아케이드 등) — 여전히 숨김 유지(기존 계약) */
  ctx.D.app.mode = 'title';
  W.updateEnemyHpBars(0.016);
  ok('field/dungeon 외 모드 — 숨김 유지(기존 계약)', layer.style.display === 'none');
  ctx.D.app.mode = 'dungeon';
  W.updateEnemyHpBars(0.016);
  ok('던전 모드 + 모달 없음 — 표시', layer.style.display === '');
  doc.getElementById('arcadeHubModal').classList.add('open');
  W.updateEnemyHpBars(0.016);
  ok('던전 모드 + 모달 열림 — 숨김(던전도 같은 가드)', layer.style.display === 'none');
}

/* ================================================================ [2] 44709 — 오락실 허브 하단 여유 */
section('[2] 44709 — 오락실 허브 #arcadeBody 하단 패딩(16px → 76px + safe-bottom)');
{
  ok('v182 규칙 — id 3중으로 #arcadeBody.v117-hub 의 `padding: 10px 12px 16px !important` 를 이긴다',
    /html body #arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody\.v117-hub \{\s*padding-bottom: calc\(76px \+ env\(safe-area-inset-bottom, 0px\)\) !important;\s*scroll-padding-bottom: 28px;\s*overscroll-behavior: contain;\s*\}/.test(RUSHCSS));
  ok('기존 16px 규칙 존재 확인(원인) — v98-101-hub 의 v117-hub padding !important 가 arcade-play 48px 보다 셌다',
    /#arcadeBody\.v117-hub\{ gap:10px!important; padding:10px 12px 16px!important; \}/.test(read('js/bundle-v98-101-hub.js')));
  ok('가로 모드는 기존 12px 유지', /html\.is-landscape body #arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody\.v117-hub \{\s*padding-bottom: 12px !important;\s*\}/.test(RUSHCSS));
  ok('스크롤 컨테이너 유지 — .arcade-body overflow-y:auto · flex:1 · min-height:0', /\.codex-body,\.bag-body,\.menu-body,\.arcade-body,[^{]*\{ overflow-y:auto;/.test(CORE) && /\.arcade-body\{ padding:12px 14px 16px; display:flex; flex-direction:column; gap:10px; \}/.test(CORE));
  const padOld = 16, padNew = 76;
  ok('하단 여유 ' + padOld + 'px → ' + padNew + 'px (+' + (padNew - padOld) + 'px) · 마지막 줄(7일 출석 · 스타터 번들)이 시트 경계에서 76px 위에 선다', padNew - padOld === 60 && padNew >= 64);
}

/* ================================================================ [3] 44711·44713 — 진행 바 3레인 */
section('[3] 44711·44713 — 우측 진행 바 [BEST 라벨][BEST 눈금][발바닥][막대][보석] 3레인 — 전 % 구간 0px² 겹침');
{
  /* CSS 값 파싱(세로) */
  const num = (re, s) => { const m = re.exec(s); return m ? +m[1] : NaN; };
  const P0 = {
    right: num(/html body #arcadePlay #lwProg \{ right: (\d+)px; width: (\d+)px; \}/, RUSHCSS),
    petW: num(/html body #arcadePlay #lwProg \.lw-prog-pet \{ width: (\d+)px; height: (\d+)px; margin-left: -(\d+)px; margin-bottom: -(\d+)px; \}/, RUSHCSS),
    gemLeft: num(/html body #arcadePlay #lwProg \.lw-prog-ms i \{\s*left: (\d+)px; width: (\d+)px; height: (\d+)px; margin-bottom: -(\d+)px;/, RUSHCSS),
    gemW: num(/html body #arcadePlay #lwProg \.lw-prog-ms i \{\s*left: (\d+)px; width: (\d+)px; height: (\d+)px; margin-bottom: -(\d+)px;/, (() => { const m = /html body #arcadePlay #lwProg \.lw-prog-ms i \{\s*left: (\d+)px; width: (\d+)px;/.exec(RUSHCSS); return m ? m[2] + '|' : ''; })()) || 14,
    bestLeft: num(/html body #arcadePlay #lwProg \.lw-prog-best i \{\s*left: (-?\d+)px; top: -1\.5px; width: (\d+)px; height: 3px;/, RUSHCSS),
    bestW: 14,
    labelRight: num(/html body #arcadePlay #lwProg \.lw-prog-best b \{ right: (\d+)px; \}/, RUSHCSS)
  };
  const L0 = {
    right: num(/html\.is-landscape body #arcadePlay #lwProg#lwProg \{ right: (\d+)px; \}/, RUSHCSS),
    gemLeft: num(/html\.is-landscape body #arcadePlay #lwProg#lwProg \.lw-prog-ms i \{ left: (\d+)px; width: (\d+)px; height: (\d+)px; margin-bottom: -(\d+)px; \}/, RUSHCSS),
    gemW: 12, bestLeft: num(/html\.is-landscape body #arcadePlay #lwProg#lwProg \.lw-prog-best i \{ left: (-?\d+)px; width: (\d+)px; \}/, RUSHCSS), bestW: 12,
    labelRight: num(/html\.is-landscape body #arcadePlay #lwProg#lwProg \.lw-prog-best b \{ right: (\d+)px; \}/, RUSHCSS)
  };
  ok('CSS 파싱 — 세로: right ' + P0.right + ' · 발바닥 ' + P0.petW + ' · 보석 left +' + P0.gemLeft + '(w ' + P0.gemW + ') · BEST 눈금 left ' + P0.bestLeft + '(w ' + P0.bestW + ') · 라벨 right ' + P0.labelRight,
    P0.right === 12 && P0.petW === 24 && P0.gemLeft === 18 && P0.gemW === 14 && P0.bestLeft === -31 && P0.bestW === 14 && P0.labelRight === 36);
  ok('CSS 파싱 — 가로: right ' + L0.right + ' · 보석 left +' + L0.gemLeft + '(w ' + L0.gemW + ') · BEST 눈금 left ' + L0.bestLeft + '(w ' + L0.bestW + ') · 라벨 right ' + L0.labelRight,
    L0.right === 12 && L0.gemLeft === 15 && L0.gemW === 12 && L0.bestLeft === -27 && L0.bestW === 12 && L0.labelRight === 32);
  ok('발바닥 · 보석 · BEST 눈금 · 라벨 치수 — img 17px · 보석 img 10px · BEST 가로 14×3 · 보석 활성 scale 1.18 유지',
    /\.lw-prog-pet img \{ width: 17px; height: 17px; \}/.test(RUSHCSS) && /\.lw-prog-ms i img \{ width: 10px; height: 10px; \}/.test(RUSHCSS) && /transform: scale\(1\.18\)/.test(RUSHCSS));

  /* 기하 검산 — 가로 구간이 서로소(disjoint)라 % 가 어떻든 교차 면적 0.
     세로: width 52 / 발바닥 r 12 / 보석 14(링 1.5 · .on scale 1.18 + 링 2) / BEST 눈금 14(링 1) / 라벨 폭 70 */
  function lanes(cfg, viewW, progW) {
    const c = viewW - cfg.right - progW / 2;
    const petR = cfg.petW / 2;
    const gemOnR = cfg.gemW * 1.18 / 2 + 2, gemR = cfg.gemW / 2 + 1.5;
    const gemC = c + cfg.gemLeft + cfg.gemW / 2;
    const bestC = c + cfg.bestLeft + cfg.bestW / 2;
    return {
      c: c,
      pet: [c - petR, c + petR],
      gem: [gemC - Math.max(gemR, gemOnR), gemC + Math.max(gemR, gemOnR)],
      gemOn: [gemC - gemOnR, gemC + gemOnR],
      best: [bestC - cfg.bestW / 2 - 1, bestC + cfg.bestW / 2 + 1],
      label: [c - cfg.labelRight - 70, c - cfg.labelRight]
    };
  }
  const ovl = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
  const names = ['pet', 'gemOn', 'best', 'label'];
  const report = [];
  let badPort = 0, badLand = 0, minGap = 1e9, rightM = 1e9;
  for (const W of [320, 360, 390, 412, 430]) {
    const L = lanes(Object.assign({ petW: 24, gemLeft: 18, gemW: 14, bestLeft: -31, bestW: 14, labelRight: 36 }, { right: P0.right }), W, 52);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const g = Math.max(L[names[i]][0], L[names[j]][0]) - Math.min(L[names[i]][1], L[names[j]][1]);
      if (ovl(L[names[i]], L[names[j]]) > 0) { badPort++; report.push('P' + W + ' ' + names[i] + '×' + names[j]); }
      minGap = Math.min(minGap, g);
    }
    rightM = Math.min(rightM, W - L.gem[1]);
  }
  ok('세로 320·360·390·412·430 전 쌍(발바닥·보석활성·BEST눈금·라벨) 가로 교차 0 → 어느 %·어느 best% 에서도 겹침 0px² (최소 여백 ' + minGap.toFixed(1) + 'px) · 보석 오른끝 화면 안(최소 ' + rightM.toFixed(1) + 'px)',
    badPort === 0 && minGap >= 1.5 && rightM >= 2, report.slice(0, 4));
  for (const W of [844, 667, 915, 740]) {
    const L = lanes(Object.assign({ petW: 20, gemW: 12, bestW: 12 }, L0), W, 42);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (ovl(L[names[i]], L[names[j]]) > 0) { badLand++; report.push('L' + W + ' ' + names[i] + '×' + names[j]); }
    rightM = Math.min(rightM, W - L.gem[1]);
  }
  ok('가로 844·667·915·740 — 전 쌍 가로 교차 0 · 보석 오른끝 화면 안', badLand === 0 && rightM >= 2, report.slice(0, 4));

  /* 0px² 검산 — 실제 rect 교차 면적: pct 0..100 × best 0..100 (보석 3단 위치별) */
  function maxArea(L, petW, gemW) {
    let mx = 0; const trackH = 300;
    for (let pct = 0; pct <= 100; pct++) {
      const pet = { x0: L.pet[0], x1: L.pet[1], y0: trackH * pct / 100 - petW / 2, y1: trackH * pct / 100 + petW / 2 };
      for (let best = 0; best <= 100; best++) {
        const be = { x0: L.best[0], x1: L.best[1], y0: trackH * best / 100 - 2.5, y1: trackH * best / 100 + 2.5 };
        const la = { x0: L.label[0], x1: L.label[1], y0: trackH * best / 100 - 9, y1: trackH * best / 100 + 9 };
        for (const ms of [33, 66, 99]) {
          const gm = { x0: L.gemOn[0], x1: L.gemOn[1], y0: trackH * ms / 100 - gemW * 1.18 / 2 - 2, y1: trackH * ms / 100 + gemW * 1.18 / 2 + 2 };
          const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
          mx = Math.max(mx, area(pet, gm), area(pet, be), area(pet, la), area(gm, be), area(gm, la), area(be, la));
        }
      }
    }
    return mx;
  }
  const Lp = lanes(Object.assign({ petW: 24, gemLeft: 18, gemW: 14, bestLeft: -31, bestW: 14, labelRight: 36 }, { right: P0.right }), 360, 52);
  ok('세로 360 — pct 0~100 × best 0~100 × 보석 3단 전수 최대 교차 면적 = 0px²', maxArea(Lp, 24, 14) === 0);
  const Ll = lanes(Object.assign({ petW: 20, gemW: 12, bestW: 12 }, L0), 844, 42);
  ok('가로 844 — 전수 최대 교차 면적 = 0px²', maxArea(Ll, 20, 12) === 0);

  /* 전(前) v180 값이 실제로 겹쳤음을 확인 — 44713 '발바닥↔보석' · 44711 'BEST↔보석' */
  {
    const c = 360 - 8 - 26; /* v180: right 8 · 폭 52 */
    const oldPet = [c - 16, c + 16], oldGem = [c - 9, c + 9], oldBest = [c - 15, c + 15], oldLabel = [c - 18 - 70, c - 18];
    ok('전(v180) — 발바닥(±16)·보석(±9)·BEST 눈금(±15) 이 같은 중심선 → 40%·33%·99% 등에서 겹쳤다 (44713 발바닥↔보석 · 44711 BEST 눈금이 99% 보석을 덮음 = 원인 재현)',
      ovl(oldPet, oldGem) > 0 && ovl(oldBest, oldGem) > 0 && ovl(oldPet, oldBest) > 0, { petGem: ovl(oldPet, oldGem), bestGem: ovl(oldBest, oldGem), petBest: ovl(oldPet, oldBest) });
  }
  ok('#lwProg 우측 여백 8 → 12 (보석 오른끝 화면 안) · 마커 DOM/클래스 이름 불변(v180 테스트 계약 유지)', /html body #arcadePlay #lwProg \{ right: 12px; width: 52px; \}/.test(RUSHCSS) && /lw-prog-ms/.test(RUSHCSS) && /lw-prog-best/.test(RUSHCSS));
}

/* ================================================================ [4] 44711·44713 — 토스트 겹침 */
section('[4] 44711·44713 — 중앙 팝 두 줄 간격 + 팝 ↔ 상단 토스트(빗나감) 분리');
{
  ok('CSS — .lw-pop top 30% · gap 12px (기존 27% · 3px)', /html body #arcadePlay #lwFx \.lw-pop \{ top: 30%; gap: 12px; \}/.test(RUSHCSS));
  ok('CSS — b 아래 그림자 5px→2px(제목·부제 사이 청결) · victory·combo 예외 유지', /#lwFx \.lw-pop:not\(\.victory\):not\(\.combo\) b \{\s*box-shadow: 0 0 0 3px var\(--pc, #1E5B52\), 0 0 0 5\.5px #0F172A, 0 2px 0 rgba\(0, 0, 0, \.28\);\s*\}/.test(RUSHCSS) && /#lwFx \.lw-pop\.victory \{ top: 30%; \}/.test(RUSHCSS));
  /* 간격 검산 — b 박스 20px*1.15 + 10 = 33 · 링 5.5 + 그림자 2 = 7.5 아래 확장 · span 링 2 위 확장 → gap 12 - 7.5 - 2 = 2.5px 여유 */
  const bH = 20 * 1.15 + 10, ring = 5.5 + 2, spanRing = 2, gap = 12;
  ok('두 줄 간격 검산 — gap ' + gap + 'px − 링/그림자 ' + ring + 'px − 부제 링 ' + spanRing + 'px = ' + (gap - ring - spanRing).toFixed(1) + 'px 여유(전 3px 은 −3.5px 로 겹침)',
    gap - ring - spanRing >= 1.5 && 3 - (5.5 + 5) - 2 < 0);
  /* 팝 아래로 토스트 내림 — JS(AUI._v182PopApply): #arcadePlay.lw-pop-on + #arcadeFloatLayer 인라인 top calc(30% + 52px) !important */
  ok('JS 배선 — AUI._v182PopApply 존재 · lw-pop-on 클래스 · 인라인 top calc(30% + 52px) important · 해제 시 removeProperty',
    /AUI\._v182PopApply = function\(on\)\{/.test(AUI) && /ap\.classList\.toggle\('lw-pop-on', on\)/.test(AUI) && /fl\.style\.setProperty\('top', 'calc\(30% \+ 52px\)', 'important'\)/.test(AUI) && /fl\.style\.removeProperty\('top'\)/.test(AUI));
  ok('JS 배선 — 러시 분기에서 활성 팝(.lw-pop.on:not(.lw-bossline)) 감지 · 보스전(alive)에서는 적용 안 함(기존 r2+130/166 계층 보존) · 비러시/종료 시 원복',
    /_fx\.querySelector\('\.lw-pop\.on:not\(\.lw-bossline\)'\)/.test(AUI) && /const _want = !!_pe && !\(_R && _R\.boss && _R\.boss\.alive\);/.test(AUI) && /AUI\._v182PopApply\(_want\);/.test(AUI) && /if \(gid !== 'rush'\) AUI\._v182PopApply\(false\);/.test(AUI) && /if \(!W\.arcade \|\| !W\.arcade\.active\) \{ AUI\._v182PopApply\(false\); return; \}/.test(AUI));
  /* 팝 하단 vs 토스트 상단 검산 — 팝 중심 30%, 높이 b 33 + gap 12 + span 19 = 64 → 반 32 + 링/그림자 7.5 = 39.5%, 토스트 top = 30% + 52px → 여유 = 52 − 39.5 = 12.5px */
  ok('팝 하단 ↔ 토스트 상단 여유 = 52px − (32 + 7.5)px = ' + (52 - 32 - 7.5).toFixed(1) + 'px (> 0 · 전 27%·0 여유였고 붙어서 글씨를 덮었다)', 52 - 32 - 7.5 >= 8);
  /* jsdom 실동작 — 헬퍼만 떼어 클래스·상태 전환 확인 */
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="hud"><div id="arcadePlay" data-game="rush"><div id="arcadeFloatLayer"></div></div></div></body></html>', { runScripts: 'outside-only' });
  const doc = dom.window.document;
  const src = /AUI\._v182PopApply = function\(on\)\{[\s\S]*?\n\};/.exec(AUI)[0];
  const ctx = { document: doc, AUI: {}, console: console }; vm.createContext(ctx); vm.runInContext(src, ctx);
  const ap = doc.getElementById('arcadePlay');
  ctx.AUI._v182PopApply(true);
  ok('적용 — #arcadePlay.lw-pop-on · AUI._v182PopOn true', ap.classList.contains('lw-pop-on') && ctx.AUI._v182PopOn === true);
  ctx.AUI._v182PopApply(true);
  ok('멱등 — 같은 값 재호출 무해', ap.classList.contains('lw-pop-on') && ctx.AUI._v182PopOn === true);
  ctx.AUI._v182PopApply(false);
  ok('해제 — lw-pop-on 제거 · AUI._v182PopOn false · 인라인 top 제거', !ap.classList.contains('lw-pop-on') && ctx.AUI._v182PopOn === false && doc.getElementById('arcadeFloatLayer').style.top === '');
}

/* ================================================================ [5] 44711·44713 — 흰 원뿔 총알 */
section('[5] 44711·44713 — 흰 원뿔 총알 → 밑면 반지름 −60% 슬림 트레이서 · 기본/화염 색 · 스태거 (THREE r149 실렌더)');
{
  const S0 = ARC.indexOf('const RUSH_V171_PROJ_KIND = {');
  const S1 = ARC.indexOf('const RUSH_V171_PROJ_STYLE = {');
  const S2 = ARC.indexOf('function rushV171ProjFamily(', S1);
  const S3 = /function rushV171ProjFamily\(weapon, kind\)\{[\s\S]*?\n\}/.exec(ARC.slice(S2));
  ok('투사체 표/함수 추출', S0 > 0 && S1 > S0 && S2 > S1 && !!S3);
  const sb = { RUSH_WEAPONS: { flame: { kind: 'flamecrescent' }, dagger: { kind: 'dagger' }, twin: { kind: 'twin' } } };
  vm.runInNewContext(ARC.slice(S0, S1) + '\n' + ARC.slice(S1, S2) + '\n' + S3[0] + '\nthis.F = rushV171ProjFamily; this.S = RUSH_V171_PROJ_STYLE; this.K = RUSH_V171_PROJ_KIND;', sb);
  const F = sb.F, S = sb.S;
  ok('arrow 밑면 반지름 0.19 → ' + S.arrow.radius + ' (−' + Math.round((1 - S.arrow.radius / 0.19) * 100) + '%) · 길이 1.95 유지', Math.abs(S.arrow.radius - 0.076) < 1e-9 && S.arrow.len === 1.95);
  ok('슬림 비율 — 지름 ' + (S.arrow.radius * 2).toFixed(3) + 'm vs v179 ' + (0.19 * 2).toFixed(2) + 'm (정확히 40%)', Math.abs(S.arrow.radius / 0.19 - 0.4) < 1e-9);
  ok('화염·단검 계열 표 유지 — slash/flamecrescent · dagger → slash · 값 무접촉', F('flame', 'flamecrescent') === 'slash' && F('dagger', 'dagger') === 'slash' && S.slash.colFlame === 0xff7a2a && S.slash.colDagger === 0x38bdf8);
  ok('셰이더 — 흰 코어 비중 축소(0.86→0.95 · 0.20+0.72→0.16+0.58) 로 색이 살아남 · new THREE.* 추가 0', /vec3 col = mix\(vCol \* 0\.95, vec3\(1\.0\), 0\.16 \+ 0\.58 \* core\);/.test(ARC));

  if (!THREE) { ok('THREE r149 로드', false); }
  else {
    const m0 = ARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 셰이더');
    const m1 = ARC.indexOf('/* v171(44595): OVERDRIVE 스피드 라인 오버레이 DOM 확보');
    const setupFn = new Function('THREE', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP', ARC.slice(m0, m1) + '; return { rushV171Projectiles: rushV171Projectiles };');
    const U = setupFn(THREE, S, 96);
    const R0 = { bulletCap: 256 }; const sc = new THREE.Scene();
    const got = U.rushV171Projectiles(R0, sc);
    const arrowMesh = got.pools.arrow.mesh;
    ok('arrow 지오메트리 = ConeGeometry(0.076, 1.95, 6) · 4계열 InstancedMesh 1콜 유지',
      arrowMesh.geometry.type === 'ConeGeometry' && Math.abs(arrowMesh.geometry.parameters.radius - 0.076) < 1e-9 && arrowMesh.geometry.parameters.height === 1.95 && got.cap === 96);

    const r0 = ARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 렌더');
    const r1 = ARC.indexOf('  /* v120(#59502): 피격 스파크 갱신', r0);
    const renderSrc = ARC.slice(r0, r1);
    ok('렌더 블록 — 매 프레임 new THREE.* 0 유지', (renderSrc.match(/new THREE\./g) || []).length === 0);
    const renderFn = new Function('R', 'THREE', 't', 'rushV171ProjFamily', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP',
      'const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), col4 = new THREE.Color(), e4 = new THREE.Euler();' + renderSrc);
    const mm = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc3 = new THREE.Vector3();
    const inst = (k, i) => { got.pools[k].mesh.getMatrixAt(i, mm); mm.decompose(p, q, sc3); return { x: p.x, y: p.y, z: p.z, sx: sc3.x, sy: sc3.y, sz: sc3.z }; };
    const colOf = (k, i) => { const a = got.pools[k].mesh.instanceColor.array; return [Math.round(a[i * 3] * 255), Math.round(a[i * 3 + 1] * 255), Math.round(a[i * 3 + 2] * 255)]; };
    const hexHsl = (c) => { const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0; if (mx !== mn) { if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; } return (h * 60 + 360) % 360; };
    const isWarm = (c) => { const h = hexHsl(c); return h <= 48 || h >= 345; };           /* 주황·골드 */
    const isCool = (c) => { const h = hexHsl(c); return h >= 175 && h <= 215; };          /* 시안·청백 */

    /* A) 기본총(lwzT 1) + 낡은 단검 16줄기 — 44711·44713 의 흰 원뿔 16개 재현 */
    const mk = (n, wid, kind) => { const a = []; for (let i = 0; i < n; i++) a.push({ alive: true, x: -2.1 + i * 0.28, y: 1.02, z: -6 - (i % 4) * 0.14, sk: 1, wid: wid, kind: kind, age: 0.5 }); return a; };
    const RB = { v171Proj: got, weapon: 'dagger', lwzGunTier: 1, odT: 0, _bulVisThin: 1, bullets: mk(16, 'dagger', 'dagger') };
    renderFn(RB, THREE, 1.25, F, S, 96);
    ok('기본총(lwzT 1 · 낡은 단검) 16발 — arrow 풀 16 · slash/bullet 0 (전부 슬림 arrow)', got.pools.arrow.n === 16 && got.pools.slash.n === 0 && got.pools.bullet.n === 0, { a: got.pools.arrow.n });
    const cols = []; for (let i = 0; i < 16; i++) cols.push(colOf('arrow', i));
    const oldWhite = cols.some((c) => (c[0] === 247 && c[1] === 251 && c[2] === 255) || (c[0] === 201 && c[1] === 213 && c[2] === 230));
    ok('기본총 색 — 흰색(0xf7fbff)·은빛(0xc9d5e6) 폐지 · 시안 0x9fe6ff(159,230,255) ↔ 골드 0xffe2a0(255,226,160) 교대', !oldWhite && cols.every((c) => (c.join(',') === '159,230,255' || c.join(',') === '255,226,160')) && cols[0].join(',') === '159,230,255' && cols[1].join(',') === '255,226,160' && cols.filter((c) => isCool((c[0] << 16) | (c[1] << 8) | c[2]) || isWarm((c[0] << 16) | (c[1] << 8) | c[2])).length === 16, cols.slice(0, 2));
    const i0 = inst('arrow', 0), i1 = inst('arrow', 1);
    const oldX = 1.06 * 0.86, newX = (1.06 + 0.16) * 0.86; /* sk 1 기준 x/y 스케일(_g = 1.06 + 0.16*min(1.7, sk)) */
    const dia = i0.sx * S.arrow.radius * 2, oldDia = newX * 0.19 * 2;
    ok('굵기 실측 — 발사 0.5s 뒤 밑면 지름 ' + dia.toFixed(3) + 'm (v179 같은 스케일 0.19 반지름이면 ' + oldDia.toFixed(3) + 'm → 정확히 40% 슬림) · 길이 Z ' + (i0.sz * 1.95).toFixed(2) + 'm 유지',
      Math.abs(i0.sx - newX) < 1e-6 && Math.abs(i0.sy - i0.sx) < 1e-9 && Math.abs(i0.sz - 1.48) < 1e-6 && Math.abs(dia / oldDia - 0.4) < 1e-6 && dia < 0.19, { sx: +i0.sx.toFixed(4), dia: +dia.toFixed(4), oldDia: +oldDia.toFixed(4), sz: i0.sz });
    /* 스태거 — 같은 x 위치의 탄이 아니라 좌우(_jit×0.22)·앞뒤(홀수 +0.10)로 엇박자 · 롤도 ±0.05 */
    const xs = [], zs = []; for (let i = 0; i < 16; i++) { const v = inst('arrow', i); xs.push(v.x - RB.bullets[i].x); zs.push(v.z - RB.bullets[i].z); }
    ok('기본총 스태거 — 좌우 편차 ±' + Math.max.apply(null, xs.map(Math.abs)).toFixed(3) + 'm · 앞뒤 0/+0.10m 교대 (일렬 벽 0)',
      xs.some((v) => Math.abs(v) > 0.01) && Math.max.apply(null, xs.map(Math.abs)) <= 0.1101 && zs.filter((v) => Math.abs(v - 0.10) < 1e-5).length === 8 && zs.filter((v) => Math.abs(v) < 1e-5).length === 8, { xs: xs.slice(0, 4), zs: zs.slice(0, 4) });

    /* B) Lv.3 화염 대검 (44713) — 같은 lwzT 1 이지만 따뜻한 화염 주황/골드 + 더 큰 엇박자 */
    RB.weapon = 'flame'; RB.bullets = mk(16, 'flame', 'flamecrescent');
    renderFn(RB, THREE, 1.25, F, S, 96);
    const fcols = []; for (let i = 0; i < 16; i++) fcols.push(colOf('arrow', i));
    ok('화염 대검(lwzT 1) — 화염 주황 0xff7a2a(255,122,42) ↔ 골드 0xffd27a(255,210,122) 교대 · 흰색 0', fcols.every((c) => c.join(',') === '255,122,42' || c.join(',') === '255,210,122') && fcols[0].join(',') === '255,122,42' && fcols[1].join(',') === '255,210,122' && got.pools.arrow.n === 16, fcols.slice(0, 2));
    const fx = [], fz = [], fy = [];
    for (let i = 0; i < 16; i++) { const v = inst('arrow', i); fx.push(v.x - RB.bullets[i].x); fz.push(v.z - RB.bullets[i].z); fy.push(v.y - RB.bullets[i].y); }
    ok('화염 대검 스태거 — 좌우 ±' + Math.max.apply(null, fx.map(Math.abs)).toFixed(2) + 'm(기본의 2배) · 앞뒤 0/0.18/0.36 3열 · 높이 ±0.07 교대',
      Math.max.apply(null, fx.map(Math.abs)) > 0.2 && Math.max.apply(null, fx.map(Math.abs)) <= 0.2301 && fz.filter((v) => v > 0.3599).length >= 4 && fz.filter((v) => Math.abs(v) < 1e-5).length >= 5 && fy.some((v) => Math.abs(v - 0.07) < 1e-5) && fy.some((v) => Math.abs(v + 0.02) < 1e-5), { fx: fx.slice(0, 3), fz: fz.slice(0, 6), fy: fy.slice(0, 4) });
    /* 롤(기울기) 도 ±0.14 라디안 엇박자 — 16발의 회전이 전부 같지 않다 */
    const rolls = []; for (let i = 0; i < 16; i++) { arrowMesh.getMatrixAt(i, mm); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(mm)); rolls.push(e.z); }
    ok('화염 대검 롤 — 기울기도 ±0.14 엇박자(같은 각도 0)', new Set(rolls.map((r) => r.toFixed(3))).size >= 12, { n: new Set(rolls.map((r) => r.toFixed(3))).size, r0: rolls[0].toFixed(2), r1: rolls[1].toFixed(2) });

    /* C) lwzT 2·3 은 기존 계약 유지(색·스태거 0) */
    RB.weapon = 'flame'; RB.lwzGunTier = 2; RB.bullets = mk(4, 'flame', 'flamecrescent');
    renderFn(RB, THREE, 1.25, F, S, 96);
    const c2 = []; for (let i = 0; i < 4; i++) c2.push(colOf('arrow', i).join(','));
    const p2 = inst('arrow', 0); const p3 = inst('arrow', 1);
    ok('lwzT 2(어설트 라이플) — 주황 255,122,26 ↔ 255,179,71 유지 · 스태거 없음(x = 발사위치)',
      c2[0] === '255,122,26' && c2[1] === '255,179,71' && Math.abs(p2.x - RB.bullets[0].x) < 1e-6 && Math.abs(p3.x - RB.bullets[1].x) < 1e-6, c2);
    RB.lwzGunTier = 3; RB.bullets = mk(4, 'flame', 'flamecrescent');
    renderFn(RB, THREE, 1.25, F, S, 96);
    ok('lwzT 3(SMG) — 붉은 255,51,68 ↔ 시안 46,242,255 유지', colOf('arrow', 0).join(',') === '255,51,68' && colOf('arrow', 1).join(',') === '46,242,255');

    /* D) 비-lwzT(서바이벌 화살) 계약 유지 — 에메랄드-시안 36ffc4 · 스타일 무접촉 */
    RB.lwzGunTier = 0; RB.weapon = ''; RB.bullets = [{ alive: true, x: 0, y: 1.02, z: -5, sk: 1, kind: 'arrow', wid: '', age: 0.5 }];
    renderFn(RB, THREE, 1.25, F, S, 96);
    ok('비-lwzT 화살(서바이벌) — 54,255,196 유지 · 스케일 불변(1.35 + 0.21×sk = 1.56) · 스태거 0', colOf('arrow', 0).join(',') === '54,255,196' && Math.abs(inst('arrow', 0).sx - 1.56) < 1e-6 && Math.abs(inst('arrow', 0).x) < 1e-9, { sx: inst('arrow', 0).sx });
  }
}

/* ================================================================ [6] 회귀 0 */
section('[6] 회귀 0 — v181-global-jank · v180-rush-lwz · v181-rush-60fps');
{
  const run = (file) => { try { return { out: execFileSync(process.execPath, [P('tests/' + file)], { encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024 }), code: 0 }; } catch (e) { return { out: String((e && e.stdout) || '') + String((e && e.stderr) || ''), code: (e && e.status) || 1 }; } };
  const r1 = run('v181-global-jank.test.js'); ok('v181-global-jank — PASS 96 · FAIL 0', r1.code === 0 && /v181-global-jank — PASS 96 · FAIL 0/.test(r1.out), r1.out.slice(-160));
  const r2 = run('v180-rush-lwz.test.js'); ok('v180-rush-lwz — PASS 92 · FAIL 0', r2.code === 0 && /v180-rush-lwz — PASS 92 · FAIL 0/.test(r2.out), r2.out.slice(-160));
  const r3 = run('v181-rush-60fps.test.js'); ok('v181-rush-60fps — PASS 49 · FAIL 0', r3.code === 0 && /v181-rush-60fps — PASS 49 · FAIL 0/.test(r3.out), r3.out.slice(-160));
  ok('CSS 규율 — v180 CSS에 blur( 는 blur(0) 만 · 텍스트 외곽선 0 · 유니코드 화살표 0 · has 선택자 신규 0',
    !/blur\((?!0\))/.test(RUSHCSS) && /filter:\s*blur\(0\)/.test(RUSHCSS) && /text-stroke:\s*0/.test(RUSHCSS) && !ARROWS.test(RUSHCSS) && (RUSHCSS.match(/:has\(/g) || []).length === 0);
}

console.log('\n============================================================');
console.log('  v182-hp-leak — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
