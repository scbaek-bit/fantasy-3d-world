/* 🌊 v171 병렬 5 — 오션 먹방! 전역 z-index 층위 기준(style-v171-aqua-root.css) · 좌측 3칩/알 부화하기 실제 클릭 복구 ·
   44589 초슬림 내 이름표 + 적 이름표 + 시야 안 먹이 20+ · 44591 드로어 헤더 잘림 · #71092/#71098 DPR 안정화
   실행: node tests/v171-aqua-root.test.js   (Node + jsdom · Playwright/Chromium/스크린샷 미사용)
   검증:
     [A] 문법(node --check) · 신규 CSS · index 링크(최후미) · :root 사다리 7토큰
     [B] 사다리 적용(z-index) · 드로어/모달 열림 시 HUD ≤100·숨김 · 44591 헤더 잘림 · 별 아이콘 축소 · blur 0
     [C] jsdom 캐스케이드 — 기존 !important 리터럴(z 200/120/95/94/93/89)을 이기고 var(--z-*) 가 계산된다
     [D] jsdom 실제 클릭 4/4 — 알 부화하기 · 물고기 로그 · 상점 · 퀘스트 (HUD 재생성 후에도 리스너 유지)
     [E] 44589 이름표 — 내 이름표 8.6px(하한 6.0) · 반투명 슬림 알약 · shadowBlur 0 · 라이벌 8.0px
     [F] 44589 적 이름표 + 시야 안 먹이 — aqViewSpawnPos 시야 사각형·은신처 회피·위쪽 열린 물 · 라이벌 첫 3마리 시야 안
     [G] #71092/#71098 DPR — 고화질 1.5 · 중간 1.25 · 저사양 1.0 · frame 하한 0.62× */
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

const CSS_PATH = 'style-v171-aqua-root.css';
const CSS = read(CSS_PATH);
const CSSX = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const V106 = read('js/petland-v106-games.js');
const V168 = read('js/petland-v168-aqua-roblox.js');
const V108 = read('js/petland-v108-aqua3d.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t + ' ==='); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const line = (src, needle) => { const i = src.indexOf(needle); return i < 0 ? '' : src.slice(Math.max(0, src.lastIndexOf('\n', i) + 1), src.indexOf('\n', i) < 0 ? src.length : src.indexOf('\n', i)); };

/* ================================================================ A) 문법 · 파일 · index · 사다리 */
section('[A] 문법 · style-v171-aqua-root.css · index 링크(최후미) · :root 사다리 7토큰');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v106-games.js', 'js/petland-v168-aqua-roblox.js', 'js/petland-v108-aqua3d.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 140); }
  }
  ok('node --check — v106 · v168 HUD · v108 aqua3d', syn, err || undefined);
  ok('신규 CSS 존재 — style-v171-aqua-root.css', fs.existsSync(P(CSS_PATH)));
  const ob = (CSSX.match(/\{/g) || []).length, cb = (CSSX.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (20쌍 이상)', ob === cb && ob >= 20, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · url( 0', !/@import/i.test(CSSX) && !/url\s*\(/i.test(CSSX));
  ok('index.html — style-v171-aqua-root.css 최후미(style-v171-field-modals.css 다음 · </head> 직전) 정확히 1회',
    (HTML.match(/style-v171-aqua-root\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v170-aqua-modals.css?v=178">\n<link rel="stylesheet" href="style-v171-hud-map.css?v=178">\n<link rel="stylesheet" href="style-v171-field-modals.css?v=178">\n<link rel="stylesheet" href="style-v171-aqua-root.css?v=178">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=178">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=178">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=178">\n</head>'));

  const ladder = [
    ['--z-canvas', '0'], ['--z-hud', '100'], ['--z-hud-pop', '200'], ['--z-drawer', '500'], ['--z-modal', '700'], ['--z-dialog', '900'], ['--z-toast', '1100']
  ];
  ok(':root 사다리 7토큰 — canvas 0 · hud 100 · hud-pop 200 · drawer 500 · modal 700 · dialog 900 · toast 1100',
    ladder.every(([k, v]) => new RegExp('\\' + k + ':\\s*' + v + ';').test(CSSX)) && /:root\s*\{[^}]*--z-canvas/.test(CSSX));
}

/* ================================================================ B) 사다리 적용 · 열림 시 HUD ≤100/숨김 · 44591 · 별 */
section('[B] 사다리 적용(z-index) · 드로어/모달 열림 시 HUD ≤100·숨김 · 44591 헤더 잘림 · 별 아이콘 축소 · blur 0');
{
  ok('#aquaHud 스태킹 컨텍스트 해제 — z-index: auto !important (#arcadePlay 88 컨텍스트로 올린다)',
    /#arcadePlay#arcadePlay\[data-game="aqua"\] #aquaHud#aquaHud \{\s*\n\s*z-index: auto !important;/.test(CSSX));
  ok('캔버스 레이어 — #aquaHud .v96-stage { z-index: var(--z-canvas) }', /#aquaHud#aquaHud \.v96-stage \{\s*\n\s*z-index: var\(--z-canvas\) !important;/.test(CSSX));
  const zOn = (sel) => { const i = CSSX.indexOf(sel); if (i < 0) return null; const j = CSSX.indexOf('}', i); const b = CSSX.slice(i, j); const m = /z-index:\s*var\((--z-[a-z-]+)\)\s*!important/.exec(b); return m ? m[1] : null; };
  ok('HUD 층 — #aqV168 · #v59Hud · #aquaRoomBar · #aquaEggBar · #aqRankMini → var(--z-hud)',
    zOn('#arcadePlay#arcadePlay[data-game="aqua"] #aqV168#aqV168') === '--z-hud' &&
    zOn('#arcadePlay.v59#arcadePlay.v59#arcadePlay.v59[data-game="aqua"] #v59Hud#v59Hud') === '--z-hud' &&
    zOn('#arcadePlay#arcadePlay[data-game="aqua"] #aquaRoomBar#aquaRoomBar') === '--z-hud' &&
    zOn('#arcadePlay#arcadePlay[data-game="aqua"] #aquaEggBar#aquaEggBar') === '--z-hud' &&
    zOn('#arcadePlay#arcadePlay[data-game="aqua"] #aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini') === '--z-hud');
  ok('HUD 팝 — #aqRankChip → var(--z-hud-pop) · 드로어 #v59InfoDrawer → var(--z-drawer)',
    zOn('#aqTraitsFx#aqTraitsFx #aqRankChip') === '--z-hud-pop' && zOn('#arcadePlay#arcadePlay[data-game="aqua"] #v59InfoDrawer#v59InfoDrawer') === '--z-drawer');
  ok('모달 — #aquaEggModal(aeg-open 포함) · #aquaRoomModal · #aquaFishPick → var(--z-modal)',
    zOn('#arcadePlay#arcadePlay[data-game="aqua"] #aquaEggModal#aquaEggModal#aquaEggModal') === '--z-modal' &&
    zOn('#arcadePlay#arcadePlay[data-game="aqua"] #aquaRoomModal#aquaRoomModal#aquaRoomModal') === '--z-modal' &&
    zOn('#aquaFishPick#aquaFishPick#aquaFishPick') === '--z-modal' &&
    /html body\.aeg-open #arcadePlay#arcadePlay #aquaHud#aquaHud #aquaEggModal#aquaEggModal#aquaEggModal \{\s*\n\s*z-index: var\(--z-modal\) !important;/.test(CSSX));
  ok('대화상자 #arcadePause → var(--z-dialog) · 토스트 #toastLayer → var(--z-toast)(오션 먹방 중)',
    zOn('#arcadePause.v59m#arcadePause.v59m') === '--z-dialog' && /html body:has\(#arcadePlay\.show\[data-game="aqua"\]\) #toastLayer#toastLayer \{\s*\n\s*z-index: var\(--z-toast\) !important;/.test(CSSX));

  ok('드로어/모달 열림 → body 직속 #aqTraitsFx(먹이 폭주 카운트다운·별·행운/XP 바) 완전히 숨김 (:has 4종 + aeg-open)',
    /html body:has\(#arcadePlay\[data-game="aqua"\] #v59InfoDrawer\.on\) #aqTraitsFx/.test(CSSX) &&
    /html body:has\(#arcadePlay\[data-game="aqua"\] #aquaEggModal\.open\) #aqTraitsFx/.test(CSSX) &&
    /html body:has\(#arcadePlay\[data-game="aqua"\] #aquaRoomModal\.open\) #aqTraitsFx/.test(CSSX) &&
    /html body:has\(#aquaFishPick\.open\) #aqTraitsFx/.test(CSSX) &&
    /html body\.aeg-open #aqTraitsFx \{\s*\n\s*display: none !important;/.test(CSSX));
  ok('드로어/8인방 열림 → 인게임 HUD(#aqV168 · #aqRankMini · #v59Hud) 숨김 + #aqV168 z-index var(--z-hud) 고정(≤100)',
    /:has\(#v59InfoDrawer\.on\) #aqV168,/.test(CSSX) && /:has\(#v59InfoDrawer\.on\) #aqRankMini,/.test(CSSX) && /:has\(#v59InfoDrawer\.on\) #v59Hud,/.test(CSSX) &&
    /:has\(#aquaRoomModal\.open\) #aqV168,/.test(CSSX) && /:has\(#aquaEggModal\.open\) #aqRankMini \{\s*\n\s*display: none !important;/.test(CSSX) &&
    /:has\(#aquaRoomModal\.open\) #aqV168 \{\s*\n\s*z-index: var\(--z-hud\) !important;/.test(CSSX));

  ok('44591 — 드로어 본문 자식 flex: 0 0 auto (눌려서 윗부분 잘림 0) · 본문 padding-top 12px · 통계 margin-top 0',
    /#v59InfoDrawer \.v59-info-body \{\s*\n\s*padding-top: 12px !important;/.test(CSSX) &&
    /#v59InfoDrawer \.v59-info-body > \* \{\s*\n\s*flex: 0 0 auto !important;/.test(CSSX) &&
    /#v59InfoDrawer \.v59m-stats \{\s*\n\s*margin-top: 0 !important;/.test(CSSX));
  ok('44589 — 이름표 위 별(왕관) 아이콘 축소 11/11/12/13/15px (17/15/17/19/23 →)', /\.aqsc \{\s*\n\s*width: 11px !important; height: 11px !important;/.test(CSSX) && /\.aqsc\.s2 \{ width: 12px !important; height: 12px !important; \}/.test(CSSX) && /\.aqsc\.s3 \{ width: 13px !important; height: 13px !important;/.test(CSSX) && /\.aqsc\.s4 \{ width: 15px !important; height: 15px !important;/.test(CSSX));
  ok('60fps — 오션 HUD 전 레이어 backdrop-filter: none !important', /#aqV168 \*,[\s\S]{0,400}#aqTraitsFx \* \{\s*\n\s*-webkit-backdrop-filter: none !important;\s*\n\s*backdrop-filter: none !important;/.test(CSSX));
}

/* ================================================================ C) jsdom 캐스케이드 */
section('[C] jsdom 캐스케이드 — 기존 !important 리터럴을 이기고 var(--z-*) 가 계산된다');
const FIXTURE = `
<div id="arcadePlay" data-game="aqua" class="v59 show">
  <div id="v59Hud" class="v59-hud" data-game="aqua"></div>
  <div id="aquaHud" class="v96-hud arc-hud on">
    <div class="v96-screen"><div class="v96-stage"></div></div>
    <div id="aqRankMini" class="collapsed" role="list"><div class="aqrm-list"></div></div>
    <div id="aquaRoomBar" class="aq-pill"></div>
    <div id="aquaRoomModal" aria-hidden="true"></div>
    <div id="aquaEggBar"></div>
    <div id="aquaEggModal" aria-hidden="true"><div class="aeg-card"></div></div>
  </div>
  <div id="v59InfoDrawer" class="v59-info" aria-hidden="true"><div class="v59-info-sheet"><div class="v59-info-head"></div><div class="v59-info-body"><div class="v59m-stats"></div></div></div></div>
  <dialog id="arcadePause" class="v59m"></dialog>
</div>
<div id="aqTraitsFx"><div id="aqFrenzyCd" class="aqfc on"></div><div id="aqSlimBar" class="aqsl"></div><button type="button" id="aqRankChip" class="aqrc-pill"></button></div>
<div id="aquaFishPick"></div>
<div id="toastLayer"></div>
`;
{
  /* 기존 파일들의 경쟁 규칙(리터럴 !important)을 그대로 흉내 낸 rival */
  const RIVAL = [
    '.v96-hud { position: fixed; inset: 0; z-index: 60; display: none; }',
    '.v96-hud.on { display: block; }',
    'html body #arcadePlay.v59 #v59Hud { position: absolute; inset: 0; z-index: 93; pointer-events: none; }',
    'html body #aqV168 { position: fixed; inset: 0; z-index: 94; pointer-events: none; }',
    'html body.aeg-open #arcadePlay #aquaHud { z-index: 140 !important; }',
    'html body.aeg-open #arcadePlay #aquaHud #aquaEggModal { z-index: 200 !important; }',
    '#aquaEggModal { position: fixed; inset: 0; z-index: 76; display: none; }',
    '#aquaRoomModal { position: fixed; inset: 0; z-index: 72; display: none; }',
    'html body #v59InfoDrawer { position: fixed; inset: 0; z-index: 120; display: none; }',
    '#aqTraitsFx { position: fixed; inset: 0; z-index: 89; pointer-events: none; }',
    '#aqTraitsFx #aqRankChip { position: fixed; z-index: 96; display: none; }',
    '#aqRankMini { z-index: 95; }'
  ].join('\n');
  const RIVAL_INJ = [
    '#aquaFishPick { position: fixed; inset: 0; z-index: 97; display: none; }',
    'html body #aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini { z-index: 95 !important; }',
    'html body #arcadePlay.v59#arcadePlay.v59#arcadePlay.v59#arcadePlay.v59[data-game="aqua"] #aquaHud#aquaHud#aquaHud#aquaHud #aquaRoomBar#aquaRoomBar#aquaRoomBar#aquaRoomBar { z-index: 94 !important; }',
    'html body #arcadePlay.v59#arcadePlay.v59#arcadePlay.v59#arcadePlay.v59[data-game="aqua"] #aquaHud#aquaHud#aquaHud#aquaHud #aquaEggBar#aquaEggBar#aquaEggBar#aquaEggBar { z-index: 94 !important; }',
    'html body #toastLayer { z-index: 110 !important; }'
  ].join('\n');
  const dom = new JSDOM('<!doctype html><html><head><style>' + RIVAL + '</style><style id="aquaV116Css">' + RIVAL_INJ + '</style><style>' + CSS + '</style></head><body class="aeg-open">' + FIXTURE + '</body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true });
  const w = dom.window, d = w.document;
  const cs = (sel) => { const el = d.querySelector(sel); return el ? w.getComputedStyle(el) : null; };
  const rootCs = w.getComputedStyle(d.documentElement);
  ok('jsdom :root 사다리 값 — --z-hud 100 · --z-drawer 500 · --z-modal 700 · --z-toast 1100',
    rootCs.getPropertyValue('--z-hud').trim() === '100' && rootCs.getPropertyValue('--z-drawer').trim() === '500' && rootCs.getPropertyValue('--z-modal').trim() === '700' && rootCs.getPropertyValue('--z-toast').trim() === '1100' && rootCs.getPropertyValue('--z-hud-pop').trim() === '200' && rootCs.getPropertyValue('--z-dialog').trim() === '900' && rootCs.getPropertyValue('--z-canvas').trim() === '0');
  ok('#aquaHud — rival z 60 / aeg-open z 140 !important 를 이기고 z-index auto(스태킹 컨텍스트 해제)', cs('#aquaHud').zIndex === 'auto', cs('#aquaHud').zIndex);
  ok('#v59Hud — rival z 93 을 이기고 var(--z-hud)', cs('#v59Hud').zIndex === 'var(--z-hud)', cs('#v59Hud').zIndex);
  ok('#v59InfoDrawer — rival z 120 을 이기고 var(--z-drawer)', cs('#v59InfoDrawer').zIndex === 'var(--z-drawer)', cs('#v59InfoDrawer').zIndex);
  ok('#aquaEggModal — body.aeg-open rival z 200 !important 를 이기고 var(--z-modal)', cs('#aquaEggModal').zIndex === 'var(--z-modal)', cs('#aquaEggModal').zIndex);
  ok('#aquaRoomModal — rival z 72 를 이기고 var(--z-modal)', cs('#aquaRoomModal').zIndex === 'var(--z-modal)', cs('#aquaRoomModal').zIndex);
  ok('#aquaFishPick — 런타임 주입 <style> rival z 97 을 이기고 var(--z-modal)', cs('#aquaFishPick').zIndex === 'var(--z-modal)', cs('#aquaFishPick').zIndex);
  ok('#aqRankMini — 5중 id rival z 95 !important 를 이기고 var(--z-hud)', cs('#aqRankMini').zIndex === 'var(--z-hud)', cs('#aqRankMini').zIndex);
  ok('#aqTraitsFx #aqRankChip — rival z 96 을 이기고 var(--z-hud-pop)', cs('#aqRankChip').zIndex === 'var(--z-hud-pop)', cs('#aqRankChip').zIndex);
  ok('#toastLayer — rival z 110 을 이기고 var(--z-toast) (오션 먹방 진행 중)', cs('#toastLayer').zIndex === 'var(--z-toast)', cs('#toastLayer').zIndex);
  ok('#aqTraitsFx — body.aeg-open 이면 완전히 숨김(display none) — 모달 위로 뚫던 먹이 폭주·행운/XP 바', cs('#aqTraitsFx').display === 'none', cs('#aqTraitsFx').display);
  ok('#arcadePause — var(--z-dialog)', cs('#arcadePause').zIndex === 'var(--z-dialog)', cs('#arcadePause').zIndex);
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ D) jsdom 실제 클릭 4/4 */
section('[D] jsdom 실제 클릭 4/4 — 알 부화하기 · 물고기 로그 · 상점 · 퀘스트 (HUD 재생성 후에도)');
{
  const dom = new JSDOM('<!doctype html><html><head></head><body>' + FIXTURE + '</body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  const state = { active: true, over: false, lv: 1, goalLv: 30, eats: 0, coins: 0, goldEggs: 0, chestNextIn: 33, chestDrop: null, curtain: { el: true, off: true }, eggUi: { modalOpen: false, bodyAegOpen: false } };
  const toasts = [];
  const D = {
    W: { aquaState: () => state },
    UI: { toast: (msg) => { toasts.push(String(msg)); } },
    V106: {
      aquaRankToggle: () => { state.showRanks = !state.showRanks; const rm = doc.getElementById('aqRankMini'); if (rm) rm.classList.toggle('collapsed', !state.showRanks); return state.showRanks; },
      aquaV168: {
        /* 실제 aqHatchFromBank 와 같은 순서: 황금알 ≥1 → 즉시 부화 · 코인 ≥8 → 알까기 모달 · 아니면 안내 */
        hatch: () => {
          /* 실제 aqHatchFromBank(v106) 미러: 황금알 ≥1 → 즉시 부화 · 코인 ≥8 → 알까기 모달 · 아니면 캔버스 배너 + DOM UI.toast */
          if (state.goldEggs >= 1) { state.goldEggs -= 1; return { ok: true, via: 'goldEgg', left: state.goldEggs }; }
          if (state.coins >= 8) { const md = doc.getElementById('aquaEggModal'); md.classList.add('open'); md.setAttribute('aria-hidden', 'false'); doc.body.classList.add('aeg-open'); return { ok: true, via: 'modal' }; }
          toasts.push('canvas:황금알이 모자라요'); D.UI.toast('황금알이 모자라요 — 물고기 12마리 먹기 · 보물상자로 모아요! (황금알 ' + state.goldEggs + ' · 코인 ' + state.coins + ')', 'warn');
          return { ok: false, reason: 'noEgg', goldEggs: state.goldEggs, coins: state.coins };
        },
        toast: (t) => { toasts.push('canvas:' + t); return true; },
        questToast: () => { toasts.push('canvas:퀘스트'); return true; }
      }
    },
    V59: {
      info: null,
      openInfo() { const dr = doc.getElementById('v59InfoDrawer'); if (!dr) return; D.V59.info = dr; if (dr.classList.contains('on')) return; dr.classList.add('on'); dr.setAttribute('aria-hidden', 'false'); },
      openMenu() { const dlg = doc.getElementById('arcadePause'); if (dlg) dlg.setAttribute('open', ''); },
      closeInfo() { const dr = doc.getElementById('v59InfoDrawer'); if (dr) { dr.classList.remove('on'); dr.setAttribute('aria-hidden', 'true'); } }
    }
  };
  win.CPL = D;
  win.eval(V168);
  const A = win.CPL.AquaRoblox168;
  A.tick();
  const click = (sel) => { const el = doc.querySelector(sel); if (!el) return false; el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
  const drawerOn = () => doc.getElementById('v59InfoDrawer').classList.contains('on');
  const eggOpen = () => doc.getElementById('aquaEggModal').classList.contains('open');

  /* 1) 물고기 로그 → 실시간 순위 펼침 (기본 접힘 → 클릭 후 펼쳐짐) */
  const r0 = doc.getElementById('aqRankMini').classList.contains('collapsed');
  click('[data-aq168="log"]');
  ok('① 물고기 로그 클릭 → #aqRankMini 접힘 해제(펼침) · showRanks true', r0 === true && doc.getElementById('aqRankMini').classList.contains('collapsed') === false && state.showRanks === true, { r0, collapsed: doc.getElementById('aqRankMini').classList.contains('collapsed') });
  click('[data-aq168="log"]');

  /* 2) 상점 → #v59InfoDrawer.on */
  click('[data-aq168="shop"]');
  ok('② 상점 클릭 → 상세 정보 드로어 #v59InfoDrawer.on 열림', drawerOn() === true);
  D.V59.closeInfo();

  /* 3) 퀘스트 → #v59InfoDrawer.on (openInfo 가 열리면 통과) */
  click('[data-aq168="quest"]');
  ok('③ 퀘스트 클릭 → 상세 정보 드로어 #v59InfoDrawer.on 열림(목표·강화·팁 한 화면)', drawerOn() === true && toasts.length === 0);
  D.V59.closeInfo();

  /* 4a) 알 부화하기 — 황금알 0 · 코인 0 → DOM 토스트(#toastLayer)로 반드시 안내 */
  toasts.length = 0;
  click('#aqHatchBtn');
  ok('④-a 알 부화하기(황금알 0 · 코인 0) → 모달은 안 열리지만 DOM 토스트로 "황금알이 모자라요" 안내(무반응 0)', eggOpen() === false && toasts.some(t => /황금알이 모자라요/.test(t)) && toasts.some(t => /코인/.test(t)), toasts);

  /* 4b) 코인 12 → 알까기 모달 열림 */
  state.coins = 12;
  click('#aqHatchBtn');
  ok('④-b 알 부화하기(코인 12) → 알까기 모달 #aquaEggModal.open + body.aeg-open', eggOpen() === true && doc.body.classList.contains('aeg-open'));
  doc.getElementById('aquaEggModal').classList.remove('open'); doc.body.classList.remove('aeg-open');

  /* 4c) 황금알 1 → 즉시 부화(황금알 1 소모) */
  state.goldEggs = 1; state.coins = 0;
  click('#aqHatchBtn');
  ok('④-c 알 부화하기(황금알 1) → 즉시 부화(황금알 1 → 0) · 모달 안 열림', state.goldEggs === 0 && eggOpen() === false);

  /* 4d) HUD 재생성 후에도 클릭이 살아 있다 — RUN.bound 전역 1회 버그 회귀 방지 */
  const oldRoot = doc.getElementById('aqV168'); if (oldRoot && oldRoot.parentNode) oldRoot.parentNode.removeChild(oldRoot);
  A.tick();   /* 새 #aqV168 · 새 #aqV168Chips 를 만든다 */
  const newChips = doc.getElementById('aqV168Chips');
  click('[data-aq168="shop"]');
  ok('④-d HUD 를 다시 만들어도(#aqV168 재생성) 좌측 칩 클릭이 계속 동작 — 리스너를 요소 자신에 묶는다(_v168click)', !!newChips && newChips._v168click === true && drawerOn() === true);
  D.V59.closeInfo();
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ E) 44589 이름표 */
section('[E] 44589 이름표 — 내 이름표 8.6px(하한 6.0) · 반투명 슬림 알약 · shadowBlur 0 · 라이벌 8.0px');
{
  ok('폰트 상수 — AQ_LABEL_FS_PLAYER 8.6 · PLAYER_MIN 6.0 · OTHER 8.0 · OTHER_MIN 4.2',
    /const AQ_LABEL_FS_PLAYER = 8\.6, AQ_LABEL_FS_OTHER = 8\.0, AQ_LABEL_ZOOM_POW = 0\.72, AQ_LABEL_FS_PLAYER_MIN = 6\.0, AQ_LABEL_FS_OTHER_MIN = 4\.2;/.test(V106));
  const SRC = (function () { const i = V106.indexOf('const AQ_LABEL_FS_PLAYER'); const j = V106.indexOf('/* ================================================================ 1-a)'); return V106.slice(i, j); })();
  const box = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
  vm.createContext(box);
  vm.runInContext(SRC + '\nthis.f = aqLabelFontSize;', box);
  const LF = box.f;
  ok('aqLabelFontSize — 줌 1× 8.6px(8.0~9.0) · 줌아웃 하한 6.0px · 라이벌 8.0px', LF(1, true) === 8.6 && LF(1, true) >= 8.0 && LF(1, true) <= 9.0 && near(LF(0.46, true), 6.0, 0.01) && LF(0.05, true) === 6.0 && LF(1, false) === 8.0 && LF(0.05, false) === 4.2, [LF(1, true), LF(0.46, true), LF(0.05, true), LF(1, false)]);
  ok('내 이름표 하한 0.70× (8.6 → 6.02) · 알약 높이 max(10.5, fs×1.55) · 여백 14 × fk (기존 20 → 절반 이하)',
    /const fs = c\.isPlayer \? Math\.max\(AQ_LABEL_FS_PLAYER \* 0\.70, fsRaw \* clamp\(0\.5 \+ 0\.5 \* zE, 0\.50, 1\)\) : fsRaw;/.test(V106) &&
    /const ph = c\.isPlayer \? Math\.max\(10\.5, fs \* 1\.55\)/.test(V106) &&
    /x\.measureText\(c\.nm\)\.width \+ \(c\.isPlayer \? 14 : 10\) \* Math\.max\(0\.55, fk\)/.test(V106));
  ok('내 이름표 알약 — 은은한 반투명 슬림(rgba(12,20,30,0.58)) + 얇은 골드 림(rgba(255,226,122,0.65)) · 크림 골드 글씨 #FFE9AE',
    /if \(c\.isPlayer\) \{[\s\S]{0,420}x\.fillStyle = 'rgba\(12,20,30,0\.58\)'; x\.fill\(\);[\s\S]{0,200}x\.strokeStyle = 'rgba\(255,226,122,0\.65\)'; x\.stroke\(\);[\s\S]{0,120}x\.fillStyle = '#FFE9AE'/.test(V106));
  ok('노란 그라데이션 알약(#FFD338 · #FFF3A8 · #FFB21F) 폐기 · 내 이름표 shadowBlur 6 제거',
    !/#FFD338/.test(V106.slice(V106.indexOf('function aqDrawLabels'), V106.indexOf('function aqDrawHatch'))) &&
    !/x\.shadowBlur = 6/.test(V106));
  ok('라이벌 이름표 — 이름+크기 캐시(r._nmTxt) 로 매 프레임 문자열 할당 절감', /if \(r\._nmKey !== _nmKey\) \{ r\._nmKey = _nmKey; r\._nmTxt = r\.name \+ ' ' \+ formatAqSize\(rel\.rCm\)/.test(V106) && /nm: r\._nmTxt,/.test(V106));
}

/* ================================================================ F) 44589 적 이름표 + 시야 안 먹이 */
section('[F] 44589 적 이름표 + 시야 안 먹이 — aqViewSpawnPos(시야 사각형 · 은신처 회피 · 위쪽 열린 물) · 화면 안 라이벌 이름표 강제 배치');
{
  const i0 = V106.indexOf('/* v171(#44589): 화면 안 스폰 전용 시드 PRNG');
  const i1 = V106.indexOf('function aqSpawnRival(');
  ok('aqViewRnd · aqViewSpawnPos 헬퍼 실재 (전역 Math.random 무소비 전용 PRNG)', i0 > 0 && i1 > i0);
  const SRC = V106.slice(i0, i1);
  const COV = [
    { id: 's-plank', x: 8760, y: 9510, r: 136 }, { id: 's-arch', x: 9235, y: 9470, r: 140 }, { id: 's-crate1', x: 8700, y: 9120, r: 118 },
    { id: 's-arch2', x: 8990, y: 9020, r: 138 }, { id: 's-kelp', x: 9310, y: 8980, r: 152 }, { id: 's-crate2', x: 9235, y: 9780, r: 120 }, { id: 's-plank2', x: 8775, y: 9830, r: 135 }
  ];
  const box = { Math, TAU: Math.PI * 2, AWW: 18000, AWH: 10000, AQ_TANK_TOP_LOG: -220, AQ_COVERS: COV, rnd: (a, b) => a + Math.random() * (b - a), clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
  vm.createContext(box);
  vm.runInContext(SRC + '\nthis.aqViewSpawnPos = aqViewSpawnPos;', box);
  const G = { viewW: 700, viewH: 1500, camX: 9000, camY: 9731, p: { x: 9000, y: 9610 } };
  let inView = 0, coverHit = 0, tooClose = 0, topOpen = 0, N = 200;
  for (let i = 0; i < N; i++) {
    const p = box.aqViewSpawnPos(G, 18, { minD: 95, topBias: 0.62 });
    if (Math.abs(p.x - G.camX) <= 0.44 * 700 + 1e-6 && Math.abs(p.y - G.camY) <= 0.44 * 1500 + 1e-6) inView++;
    for (const c of COV) if (Math.hypot(p.x - c.x, p.y - c.y) < c.r + 18 + 12) coverHit++;
    if (Math.hypot(p.x - G.p.x, p.y - G.p.y) < 95 - 1e-6) tooClose++;
    if (p.y < G.p.y) topOpen++;
  }
  ok('aqViewSpawnPos 200회 — 전부 시야 사각형 안(±0.44·view) · 은신처 원 안 0 · 플레이어 코앞(<95) 0', inView === N && coverHit === 0 && tooClose === 0, { inView, coverHit, tooClose });
  ok('위쪽 열린 물 비중(topBias 0.62) — 절반 이상이 플레이어 위쪽', topOpen > N * 0.5, { topOpen, N });
  /* 고리 모드(rMin 95 · rMax 300) — 320px 안 바로 먹을 수 있는 작은 먹이 22+ 보장 */
  let ringOk = 0, ringCover = 0; const RN = 80;
  for (let i = 0; i < RN; i++) {
    const p = box.aqViewSpawnPos(G, 18, { minD: 95, topBias: 0.62, rMin: 95, rMax: 300 });
    const d = Math.hypot(p.x - G.p.x, p.y - G.p.y);
    if (d >= 95 - 1e-6 && d <= 300 + 1e-6) ringOk++;
    for (const c of COV) if (Math.hypot(p.x - c.x, p.y - c.y) < c.r + 18 + 12) ringCover++;
  }
  ok('고리 모드(근거리 30마리) — 95~300px 안 100% · 은신처 피함 0', ringOk === RN && ringCover === 0, { ringOk, RN, ringCover });
  ok('전역 Math.random 무소비 — aqViewSpawnPos 는 전용 PRNG(aqViewRnd)만 쓴다(시뮬레이션 결정성 보존)', !/Math\.random\s*\(/.test(SRC));

  ok('시작 먹이 — 근거리 30(고리 95~300 · 320px 안 22+ 보장) + 무리 18(시야 안) + 펠릿 14(시야 안) = 시야 안 60+마리', /const _startN = 42, _nearN = 30;/.test(V106) && /aqViewSpawnPos\(G, 18, \{ minD: 95, topBias: 0\.62, rMin: 95, rMax: 300 \}\)/.test(V106) && /for \(let i = 0; i < 18; i\+\+\) \{ const t = \['shrimp', 'clown', 'blue_tang', 'shrimp'\]\[i % 4\]/.test(V106) && /for \(let i = 0; i < 14; i\+\+\) \{ const pf = aqSpawnSpecial\(G, 'pellet'\); if \(pf\) \{ const _p = aqViewSpawnPos\(G, 8,/.test(V106) && 30 + 18 + 14 >= 20);
  ok('라이벌 스폰은 기존 유지(1100~3400px) — 봇도 나와 같은 아기 크기로 출발 · 코앞 과밀 0', /d0 = rnd\(1100, 3400\)/.test(V106) && !/const _n = \(AQ\.rivals/.test(V106));
  ok('라이벌 이름표 강제 배치를 세로에서도 — v170 가로 한정(_wideLbl) 조건 제거 (화면 안 라이벌이면 이름+크기 반드시 뜬다)', /if \(ty2 == null && !c\.isPlayer\) \{/.test(V106) && !/if \(ty2 == null && !c\.isPlayer && _wideLbl\) \{/.test(V106) && /if \(ty2 == null\) \{ let ty = clamp\(ty0, 40, AQH - 10\); if \(_hitPl\(ty\)\) ty = clamp\(_pl\.b \+ ph \/ 2 \+ 4, 40, AQH - 10\);/.test(V106));
}

/* ================================================================ G) DPR 안정화 */
section('[G] #71092/#71098 — 고화질 DPR 상한 1.5 · 중간 1.25 · 저사양 1.0 · frame 하한 0.62×');
{
  const i0 = V108.indexOf('function _aquaHighQuality()');
  const i1 = V108.indexOf('/* ================================================================ v168(44391)');
  const SRC = V108.slice(i0, i1);
  const mk = (mode, tier, dev) => {
    const box = { Math, W: { qualityMode: mode }, window: { devicePixelRatio: dev }, CPL_LOWSPEC: { status: () => ({ tier: tier, mode: mode }) } };
    vm.createContext(box);
    vm.runInContext(SRC + '\nthis.cap = _aquaDprQualityCap; this.hq = _aquaHighQuality;', box);
    return box;
  };
  const hi = mk('high', null, 3.0), mid = mk('mid', 'mid', 3.0), lo = mk('low', 'low', 3.0), auto = mk(null, null, 3.0);
  ok('고화질(devicePixelRatio 3 · baseDpr 1.75) → 1.5 상한 (2.0 → 1.5, 픽셀 78% 절감) · baseDpr 1.0 도 1.5 까지 선명하게', hi.cap(1.75) === 1.5 && hi.cap(1.0) === 1.5 && hi.cap(0.8) === 1.5 && hi.hq() === true, [hi.cap(1.75), hi.cap(1.0), hi.cap(0.8)]);
  ok('중간 → 1.25 상한 · 저사양 → 1.0 상한', mid.cap(1.75) === 1.25 && lo.cap(1.75) === 1.0 && lo.cap(0.8) === 0.8, [mid.cap(1.75), lo.cap(1.75)]);
  ok('자동 → 1.5 상한 (심각한 픽셀 부하 차단)', auto.cap(1.75) === 1.5 && auto.cap(1.2) === 1.2, auto.cap(1.75));
  ok('frame 동적 DPR 하한 — 고화질도 0.62×baseDpr 까지 내려간다(0.85 폐기)', /if \(_aquaHighQuality\(\)\) d0 = Math\.max\(baseDpr \* 0\.62, d0\);/.test(V108) && !/baseDpr \* 0\.85/.test(V108));
}

/* ================================================================ H) 회귀 — 세이브/기존 계약 */
section('[H] 회귀 — 세이브 키 불변 · 알 부화하기 DOM 토스트 · 기존 API 유지');
{
  ok('SAVE_KEY · SAVE_VERSION 무접촉 — CSS·v168 에 cube-pet-land / SAVE_VERSION 0', !/cube-pet-land|SAVE_VERSION/.test(CSSX) && !/SAVE_VERSION|SAVE_KEY/.test(V168));
  ok('알 부화하기 — 황금알 부족 시 캔버스 배너 + UI.toast(DOM) 둘 다', /aqToast\(G, '황금알이 모자라요 — 물고기를 먹거나 보물상자를 열어 모으세요!', '#FFE066', 1\.8\);/.test(V106) && /if \(D\.UI && typeof D\.UI\.toast === 'function'\) D\.UI\.toast\('황금알이 모자라요/.test(V106));
  ok('chipDiag · chipTap 노출 유지 · D.AquaRoblox168', /chipTap: chipTap, chipDiag: chipDiag/.test(V168) && /aquaV168 = \{/.test(V106));
  ok('세이브/기존 축출 — aqViewSpawnPos·aqInAnyCover 는 v106 안에만(신규 파일 0)', V168.indexOf('aqViewSpawnPos') < 0 && V108.indexOf('aqViewSpawnPos') < 0);
}

console.log('\n==================================================');
console.log('v171-aqua-root  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
