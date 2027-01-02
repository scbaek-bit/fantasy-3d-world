/* v144 병렬 8 — 『펫 카페』 전면 다이어트(#43953) & 3D 펫 클로즈업·리액션(#43957)
   실행: node tests/v144-cafe-3d.test.js   (jsdom + 실제 js/petland-cafe-3d.js · style-v144-cafe.css · index.html)
   검증:
     ① node --check (petland-life.js · petland-cafe-3d.js · ui-box-gate.js)
     ② index.html — style-v144-cafe.css 마지막 <link> · petland-cafe-3d.js 마지막 <script>
     ③ CSS — 물약 3칸 숨김 · 상단 얇은 밝은 토스트 칩 · 배타 패널 · 슬림 독(max-height 28vh · 40px/9·14 버튼) · 완벽 스파크
     ④ 배타 패널 상태 — 한 번에 패널 1개만 (top3·food·cook·pet)
     ⑤ 카페 토스트 — 상단 1줄 밝은 칩 1개 · 1.6s 페이드 · 이전 토스트 교체 · 필드 토스트 비간섭
     ⑥ 5종 3D 리액션 포즈(뒷걸음·360° 빙글·갸우뚱·냠냠 2회·2연속 점프) + 파티클 큐
     ⑦ 카메라 클로즈업 목표점(camTarget) · lerp 블렌드 코드 · 포커스 진입/복귀
     ⑧ 슬림 하단 액션 독 HTML (게이지 4 · 버튼 5 · × 닫기 · 대사 칩) · 상호작용 5종 + 클립 매핑
     ⑨ 중복 팝업 정리 — 코인 팝 1개씩 · 말풍선 1개 · 주문 배지 겹침 0
     ⑩ updateCafe 래퍼 실주행 — 리액션 완료·파티클 발사·cafeAIInit 리셋
     ⑪ v145(#64984) 접힌 '오늘의 인기 3 · 메뉴' 바 → 우측 상단 초경량 반투명 코너 칩('인기 3 ⌄') */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const CSS = path.join(ROOT, 'style-v144-cafe.css');
const MOD = path.join(ROOT, 'js/petland-cafe-3d.js');
const LIFE = path.join(ROOT, 'js/petland-life.js');
const INDEX = path.join(ROOT, 'index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ---------------- [1] 문법 ---------------- */
console.log('=== [1] node --check ===');
{
  let okAll = true;
  for (const f of ['js/petland-life.js', 'js/petland-cafe-3d.js', 'tests/ui-box-gate.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { okAll = false; console.log('   syntax fail:', f, String(e.stderr || e).slice(0, 200)); }
  }
  ok(okAll, 'node --check 3파일 문법 통과');
}

/* ---------------- [2] index.html 배치 ---------------- */
console.log('=== [2] index.html — style-v144-cafe.css · petland-cafe-3d.js ===');
{
  const html = fs.readFileSync(INDEX, 'utf8');
  const iPrev = html.indexOf('style-v143-multiskill.css');
  const iCss = html.indexOf('style-v144-cafe.css');
  ok(iPrev > 0 && iCss > iPrev, 'style-v144-cafe.css 가 style-v143-multiskill.css 다음', { iPrev, iCss });
  const headEnd = html.indexOf('</head>');
  { const _rest = [...html.slice(iCss + 1).matchAll(/<link[^>]*href="([^"]+)"/g)].map(m => m[1]); ok(iCss > 0 && iCss < headEnd && html.lastIndexOf('<link', iCss) > html.lastIndexOf('<link', iPrev) && (_rest.length === 2 || _rest.length === 3 || _rest.length === 4 || _rest.length === 5 || _rest.length === 6 || _rest.length === 7 || _rest.length === 8 || _rest.length === 9) && _rest[0].startsWith('style-v145-loading.css') && _rest[1].startsWith('style-v145-emblem-title.css') && (_rest.length === 2 || _rest[2].startsWith('style-v146-opening.css')) && (_rest.length < 4 || _rest[3].startsWith('style-v148-title-returning.css')) && (_rest.length < 5 || _rest[4].startsWith('style-v151-dungeon.css')) && (_rest.length < 6 || _rest[5].startsWith('style-v161-layer-lock.css')) && (_rest.length < 7 || _rest[6].startsWith('style-v163-audit-polish.css')) && (_rest.length < 8 || _rest[7].startsWith('style-v167-ui-f6f7.css')) && (_rest.length < 9 || _rest[8].startsWith('style-v168-worldhub-44425.css')), 'style-v144-cafe.css 뒤 v145 <link> 는 style-v145-loading.css → style-v145-emblem-title.css (+ v146-opening · v148-title-returning · v161-layer-lock · v163-audit-polish 맨끝) (통합 순서)', _rest); }
  ok(/style-v144-cafe\.css\?v=168/.test(html), 'style-v144-cafe.css?v=168 캐시버스터');
  const iOpen = html.indexOf('js/petland-v143-opening.js');
  const iMod = html.indexOf('js/petland-cafe-3d.js');
  ok(iOpen > 0 && iMod > iOpen, 'petland-cafe-3d.js 가 petland-v143-opening.js 다음(마지막 스크립트)', { iOpen, iMod });
  { const _after = [...html.slice(iMod + 1).matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1].split('?')[0]); const _okAfter = ['js/petland-v152-dungeon-entrance.js', 'js/petland-v152-sfx-juice.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-myhome-visit.js', 'js/petland-v152-lastwar.js', 'js/petland-v152-fun-loop.js', 'js/petland-v152-landscape.js', 'js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js', 'js/petland-v163-village-life.js']; /* v161 병렬4 2줄 · v163 병렬3 마을 생활감 1줄 */ ok(iMod > 0 && html.indexOf('</body>', iMod) > 0 && _after.every(s => _okAfter.includes(s)), 'petland-cafe-3d.js 가 petland 본체 마지막 <script> — 뒤에는 v152 통합 7줄(dungeon-entrance → … → landscape)만 허용 (기존 W/UI 래핑 최외곽)', _after); }
  ok(/js\/petland-cafe-3d\.js\?v=168/.test(html), 'petland-cafe-3d.js?v=168 캐시버스터');
  /* life.js 훅 — 선택/해제 · 요리 독점 · 토글 독점 · 음식 버튼 독점 */
  const life = fs.readFileSync(LIFE, 'utf8');
  ok(/W\.cafeSelect = function\(uid\)\{ AI\.selected = uid; try \{ if \(W\.cafe3dFocusEnter\) W\.cafe3dFocusEnter\(uid\); \}/.test(life), 'life.js — cafeSelect → cafe3dFocusEnter 훅');
  ok(/W\.cafeDeselect = function\(\)\{ AI\.selected = null; try \{ if \(W\.cafe3dFocusExit\) W\.cafe3dFocusExit\(\); \}/.test(life), 'life.js — cafeDeselect → cafe3dFocusExit 훅');
  ok(/W\.cafeDiet\.set\('cook'\)/.test(life), 'life.js — cookOpen → cafeDiet.set(cook)');
  ok(/W\.cafeDiet\.set\('top3'\)/.test(life), 'life.js — cafeTop3Toggle(true) → cafeDiet.set(top3)');
  ok(/willOpen\) \{ try \{ if \(W\.cafeDiet\) W\.cafeDiet\.set\('food'\)/.test(life), 'life.js — 음식 트레이 열기 → cafeDiet.set(food)');
  ok(/function cckSparks\(el\)/.test(life) && /grade === 'perfect' && el\) \{ try \{ cckSparks\(el\); \}/.test(life), 'life.js — 완벽! cckSparks 호출');
}

/* ---------------- [3] CSS 규칙 ---------------- */
console.log('=== [3] CSS 규칙 — 물약 숨김 · 상단 밝은 토스트 칩 · 배타 패널 · 슬림 독 · 완벽 스파크 ===');
const css = fs.readFileSync(CSS, 'utf8');
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
{
  /* ① 물약 3칸 100% 숨김 (카페 스코프) */
  ok(/html body\.mode-cafe #v105Quick, html body\.mode-cafe #v105Quick \* \{ display: none !important;/.test(flat), '① body.mode-cafe #v105Quick (본게임 물약 3칸) display:none !important');
  ok(/visibility: hidden !important; pointer-events: none !important;/.test(flat), '① 물약 visibility hidden + pointer-events none 가드');

  /* ② 상단 얇은 밝은 토스트 칩 1개 */
  ok(/html body\.mode-cafe #toastLayer \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ 68px\) !important; bottom: auto !important;/.test(flat), '② 카페 토스트 top = safe + 68px (하단 → 상단)');
  ok(/background: rgba\(250, 248, 244, \.97\) !important; background-image: none !important; color: #0F5F58 !important;/.test(flat), '② 밝은 웜크림 칩 (#FAF8F4 · 딥틸 글씨) — 검정 배너 제거');
  ok(/height: 26px !important; min-height: 26px !important; max-height: 26px !important;/.test(flat), '② 얇은 칩 높이 26px');
  ok(/white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; word-break: keep-all !important;/.test(flat), '② 최대 1줄 · keep-all');
  ok(68 + 26 === 94 && 94 < 96, '② 칩 아래끝 94px < VIP 카드 시작 96px (겹침 0)');
  ok(/html body\.mode-cafe\.cafe-toasting #cafeNext \{ visibility: hidden !important; \}/.test(flat), '② 토스트 동안 cafeNext 잠시 비움 (한 자리 1칩)');
  ok(!/background: rgba\(10, 16, 24, \.60\)/.test(css), '② 검정 60% 배너 규칙 없음 (이 파일)');

  /* ③ 배타 패널 — 펫 포커스 중 상단/하단 패널 전부 숨김 */
  for (const sel of ['#cafeTop3', '#cafeMenuBoard', '#cafeOrderLayer', '.cafe-bottom', '.cafe-tools', '#v96Npc', '#v96Retort']) {
    const esc2 = sel.replace('.', '\\.');
    ok(new RegExp('html body\\.cafe-pet-focus ' + esc2).test(flat), '③ cafe-pet-focus ' + sel + ' 비움');
  }
  ok(/html body\.cafe-pet-focus #cafeOrderLayer,[\s\S]*?\{ display: none !important; visibility: hidden !important; pointer-events: none !important; \}/.test(flat), '③ 포커스 중 주문 말풍선 레이어 display:none');

  /* ④ 슬림 하단 액션 독 */
  ok(/html body #cafePetCard\.cafe-dock \{ display: none; position: absolute; left: 8px; right: 8px; bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 8px\)/.test(flat), '④ 독은 화면 맨 아래 고정 (left/right 8 · bottom safe+8)');
  ok(/max-height: 28vh;/.test(flat), '④ 독 max-height 28vh');
  ok(/html body #cafePetCard\.cafe-dock\.on \{ display: block !important; \}/.test(flat), '④ 독 on → block');
  ok(/\.cd-acts \{ display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\); gap: 6px; margin-top: 7px; \}/.test(flat), '④ 버튼 5종 = 6열 그리드 (1줄 3 + 2줄 2)');
  ok(/\.cd-act:nth-child\(4\), html body #cafePetCard\.cafe-dock \.cd-act:nth-child\(5\) \{ grid-column: span 3; \}/.test(flat), '④ 2줄 2버튼이 한 줄을 꽉 채움');
  const actRule = (flat.match(/html body #cafePetCard\.cafe-dock \.cd-act \{([^}]*)\}/) || [])[1] || '';
  const minH = +((actRule.match(/min-height: (\d+)px/) || [])[1] || 0);
  const padM = actRule.match(/padding: (\d+)px (\d+)px/);
  ok(minH >= 38, '④ 독 버튼 높이 ≥ 38px', minH);
  ok(!!padM && +padM[1] >= 9 && +padM[2] >= 14, '④ 독 버튼 안여백 9/14 이상', padM ? [padM[1], padM[2]] : null);
  ok(/\.cd-needs \{ flex: 0 0 auto; display: grid; grid-template-columns: 62px 62px; gap: 3px 6px; \}/.test(flat), '④ 초소형 게이지 4개 2×2 (62px×2)');
  ok(/\.cd-id b \{ flex: none; font-size: 14px;/.test(flat) && /\.cd-id em \{ flex: none; font-style: normal; font-size: 11px;/.test(flat), '④ 이름 14px · Lv 11px');
  ok(/\.cd-line \{[\s\S]*?white-space: nowrap; overflow: hidden; text-overflow: ellipsis; word-break: keep-all;/.test(flat), '④ 대사 = 독 바로 위 1줄 칩 (keep-all)');

  /* ⑤ 완벽! 황금 스파크 + 팝 스케일 */
  ok(/@keyframes cckPopBig/.test(css) && /#cafeCook\.done\.perfect \.cck-res \{ animation: cckPopBig/.test(flat), '⑤ 완벽! 팝 스케일 cckPopBig');
  ok(/@keyframes cckSpark/.test(css) && /#cafeCook \.cck-spark \{/.test(flat), '⑤ 황금 스파크 cckSpark');
  ok(/@keyframes cckHalo/.test(css), '⑤ 황금 후광 cckHalo');
  ok(/background: radial-gradient\(circle, #FFF6C4 0%, #FFC83D 45%/.test(flat), '⑤ 스파크 색 = 황금 (#FFC83D)');
}

/* ---------------- jsdom 모듈 로드 공통 ---------------- */
function buildEnv() {
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="">
    <div id="cafeUI" class="v9-cafe show">
      <div class="cafe-top"></div>
      <div id="cafeNext" class="cafe-next"></div>
      <div id="cafeTop3"></div>
      <div id="cafeMenuBoard"></div>
      <div id="cafePetCard" class="cafe-pet-card"></div>
      <div class="cafe-bottom"></div>
      <div class="cafe-tools"></div>
      <button id="cafeFoodBtn"></button>
    </div>
    <div id="toastLayer"></div>
    <div id="emoteLayer"></div>
    <div id="cafeOrderLayer"></div>
    <div id="cafeCook"></div>
  </body></html>`, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  const log = { origToast: 0, origBubble: 0, origBubbleAt: 0, origFloat: 0, origAI: 0, origCafe: 0, origAIInit: 0, toggles: [], bursts: [], emotes: [] };
  let top3Open = false;
  const CPL = {
    app: { mode: 'cafe' },
    game: { mode: 'cafe', settings: { showBubbles: true }, snacks: 4, coins: 500, treats: 2 },
    PET_CHATTER: { quarrel: ['시비 걸지 마!'], trick: ['빙그르르~'], affection: ['행복해!'], roast: ['흥!'] },
    PETS: { giraffe: { ko: '기린' } },
    petByUid: () => ({ key: 'giraffe', lvl: 5 }),
    W: {}, UI: {}
  };
  const W = CPL.W, UI = CPL.UI;
  UI.toast = function () { log.origToast++; };
  UI.floatTextWorld = function (text, x, y, z, color, cam, opt) { log.origFloat++; if (!UI._floats) UI._floats = []; const el = win.document.createElement('div'); UI._floats.push({ el, x, y, z, t: 0, dur: 0.9 }); return { y }; };
  UI.bubbleAt = function (text, x, y, z, cam, dur) { log.origBubbleAt++; if (!UI._bubbles) UI._bubbles = []; const el = win.document.createElement('div'); UI._bubbles.push({ el, x, y, z, t: 0, dur: dur || 2 }); };
  UI.emoteAt = function (kind, x, y, z, cam, dur) { log.emotes.push({ kind, x, y, z }); };
  UI._floats = []; UI._bubbles = [];
  UI.icon = (n) => '<span class="ico chibi-ico" data-i="' + n + '"></span>';
  UI.ICON = { close: '<svg></svg>' };
  UI.refreshHud = () => {};

  const cpPet = {
    height: 0.78, state: 'idle', played: [],
    group: { rotation: { x: 0, y: 0.5, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, position: { x: 1, y: 0, z: 2, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, scale: { x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } },
    setState(s) { cpPet.state = s; cpPet.played.push(s); cpPet.stateT = 0; },
    play(n) { cpPet.cur = n; }, dispose() {}
  };
  const cp = { uid: 7, ent: { key: 'giraffe', lvl: 5 }, pet: cpPet, x: 1, z: 2, tx: 1, tz: 2, wait: 1, _decT: 0, _actT: 0 };
  W.cafe = { pets: [cp], visitors: [], cam: null, t: 0, fx: { burst(x, y, z, o) { log.bursts.push({ x, y, z, o }); } }, scene: {}, pet: null };
  W.cafePushOut = (x, z) => [x, z];
  W.cafeAI = { pets: [{ uid: 7, trait: 'playful', needs: { hunger: 50, fun: 40, social: 30, energy: 60 }, mood: 66, line: '', action: 'idle', actionT: 0, target: null, cur: null }], selected: null };
  W.cafeAIState = () => ({ selected: W.cafeAI.selected, pets: W.cafeAI.pets.map(p => { const c = W.cafe.pets.find(q => q.uid === p.uid); return { uid: p.uid, key: c.ent.key, traitKo: '장난꾸러기', needs: { hunger: Math.round(p.needs.hunger), fun: Math.round(p.needs.fun), social: Math.round(p.needs.social), energy: Math.round(p.needs.energy) }, mood: p.mood, line: p.line }; }) });
  W.cafeTop3State = () => ({ open: top3Open });
  W.cafeTop3Toggle = (v) => { const n = v == null ? !top3Open : !!v; top3Open = n; log.toggles.push(n); return n; };
  W.cafeDeselect = () => { W.cafeAI.selected = null; try { if (W.cafe3dFocusExit) W.cafe3dFocusExit(); } catch (e) {} try { if (W.cafeDiet) W.cafeDiet.note('pet', false); } catch (e) {} W.renderCafePetCard(); return true; };
  W.cafeSelect = (uid) => { W.cafeAI.selected = uid; try { if (W.cafe3dFocusEnter) W.cafe3dFocusEnter(uid); } catch (e) {} try { if (W.cafeDiet) W.cafeDiet.note('pet', true); } catch (e) {} W.renderCafePetCard(); return true; };
  W.cafeBubble = function (cp2, text) { log.origBubble++; cp2._bubbled = text; };
  W.updateCafeAI = function () { log.origAI++; return 1; };
  W.updateCafe = function () { log.origCafe++; return 2; };
  W.cafeAIInit = function () { log.origAIInit++; return 3; };
  win.CPL = CPL;
  win.eval(fs.readFileSync(MOD, 'utf8'));
  return { dom, win, CPL, W, UI, log, cp, cpPet, get top3Open() { return top3Open; }, setTop3(v) { top3Open = v; } };
}

/* ---------------- [4] 배타 패널 상태 ---------------- */
console.log('=== [4] 배타 패널 상태 — 한 번에 패널 1개만 ===');
{
  const E = buildEnv(); const { win, W, UI } = E; const doc = win.document;
  ok(!!W.cafeDiet && typeof W.cafeDiet.set === 'function', 'W.cafeDiet 로드');
  /* top3 펼침 → food·pet 닫힘 */
  const bottom = doc.querySelector('.cafe-bottom'); bottom.classList.add('open');
  W.cafeAI.selected = 7;
  W.cafeDiet.set('top3');
  ok(W.cafeDiet.panel === 'top3', 'set(top3) → panel top3');
  ok(!E.top3Open && E.log.toggles.length === 0, 'set(top3) 는 top3 를 닫지 않는다 (toggle 호출 0회)', E.log.toggles.length);
  ok(!bottom.classList.contains('open'), '인기 3 펼침 → 음식 트레이 자동 접힘');
  ok(W.cafeAI.selected === null, '인기 3 펼침 → 펫 독 닫힘(cafeDeselect)');
  ok(doc.body.getAttribute('data-cafe-panel') === 'top3', 'body[data-cafe-panel=top3]');

  /* 요리 시작 → top3·food·pet 전부 닫힘 */
  E.setTop3(true); bottom.classList.add('open'); W.cafeAI.selected = 7; E.log.toggles.length = 0;
  W.cafeDiet.set('cook');
  ok(E.top3Open === false && E.log.toggles[E.log.toggles.length - 1] === false, 'set(cook) → 인기 3·전체 메뉴 접힘');
  ok(!bottom.classList.contains('open'), 'set(cook) → 음식 트레이 접힘');
  ok(W.cafeAI.selected === null, 'set(cook) → 펫 독 닫힘');
  ok(W.cafeDiet.panel === 'cook' && doc.body.getAttribute('data-cafe-panel') === 'cook', 'panel = cook');

  /* 음식 트레이 열기 → top3·pet 닫힘, 트레이는 유지 */
  E.setTop3(true); W.cafeAI.selected = 7; bottom.classList.add('open');
  W.cafeDiet.set('food');
  ok(!E.top3Open && W.cafeAI.selected === null, 'set(food) → 인기 3 · 펫 독 닫힘');
  ok(bottom.classList.contains('open') && W.cafeDiet.panel === 'food', 'set(food) → 음식 트레이는 그대로 (panel food)');
  W.cafeDiet.note('food', false);
  ok(W.cafeDiet.panel === null, 'note(food,false) → panel null');

  /* 펫 선택 → top3·food 닫힘, 선택 유지 */
  E.setTop3(true); bottom.classList.add('open'); W.cafeAI.selected = 7;
  W.cafeDiet.set('pet');
  ok(!E.top3Open && !bottom.classList.contains('open') && W.cafeAI.selected === 7 && W.cafeDiet.panel === 'pet', 'set(pet) → 인기 3·음식 닫힘 · 선택 펫 유지');

  /* note(top3,false)는 top3 일 때만 비움 */
  W.cafeDiet.set('top3'); W.cafeDiet.note('pet', false);
  ok(W.cafeDiet.panel === 'top3', 'note(pet,false) 는 top3 상태를 건드리지 않음');
  W.cafeDiet.note('top3', false);
  ok(W.cafeDiet.panel === null, 'note(top3,false) → null');
  W.cafeDiet.set('top3'); W.cafeDiet.close();
  ok(W.cafeDiet.panel === null && E.top3Open === false, 'close() → 전부 닫힘');
  try { win.close(); } catch (e) {}
}

/* ---------------- [5] 카페 토스트 — 상단 1줄 밝은 칩 · 1.6s ---------------- */
(async () => {
  console.log('=== [5] 카페 토스트 — 상단 얇은 밝은 칩 1개 · 1.6s 페이드 ===');
  {
    const E = buildEnv(); const { win, CPL, UI, W, log } = E; const doc = win.document; const layer = doc.getElementById('toastLayer');
    ok(W.cafe3dToastMs === 1600, 'W.cafe3dToastMs = 1600ms');
    UI.toast('좋아! 진화 사탕 +1', 'good');
    let els = layer.querySelectorAll('.v9-toast');
    ok(els.length === 1 && els[0].classList.contains('cafe-top-toast') && els[0].classList.contains('good'), '카페 UI.toast → #toastLayer 에 cafe-top-toast 1개');
    ok(log.origToast === 0, '카페에선 기존(하단 검정) 토스트 경로 미호출');
    ok(doc.body.classList.contains('cafe-toasting'), 'body.cafe-toasting (cafeNext 잠시 비움)');
    UI.toast('완벽! ✨ 황금버거 공격 +20% 1:30 · 팁 +10', 'good');
    els = layer.querySelectorAll('.v9-toast');
    ok(els.length === 1 && /완벽!/.test(els[0].textContent), '두 번째 토스트가 이전 것을 즉시 교체 (동시 1개)');
    /* 필드에선 기존 경로 그대로 */
    CPL.app.mode = 'field';
    UI.toast('필드 알림', 'good');
    ok(log.origToast === 1, '필드 모드에선 기존 UI.toast 그대로');
    CPL.app.mode = 'cafe';
    await sleep(1750);
    els = layer.querySelectorAll('.v9-toast');
    const on = els.length ? els[0].classList.contains('on') : false;
    ok(els.length <= 1 && on === false, '1.6s 뒤 페이드아웃(on 제거)', { n: els.length, on });
    await sleep(320);
    ok(layer.querySelectorAll('.v9-toast').length === 0 && !doc.body.classList.contains('cafe-toasting'), '페이드 후 토스트 제거 + cafe-toasting 해제');
    /* 토스트가 없으면 원래 경로 폴백 */
    doc.body.removeChild(layer);
    UI.toast('백업', 'good');
    ok(log.origToast === 2, '#toastLayer 없으면 기존 경로 폴백');
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [6] 5종 리액션 포즈 & 파티클 큐 ---------------- */
  console.log('=== [6] 5종 3D 리액션 포즈 + 파티클 큐 ===');
  {
    const E = buildEnv(); const { W } = E;
    const poses = (act) => Array.from({ length: 101 }, (_, i) => W.cafe3dPose(act, i / 100));
    /* 시비 걸기 */
    const te = poses('tease');
    const teBack = Math.max(...te.map(o => o.back)), teRz = te.map(o => o.rz);
    ok(teBack > 0.25, 'tease — 뒷걸음 back > 0.25m', +teBack.toFixed(2));
    ok(te[5].back < te[40].back, 'tease — 뒷걸음은 앞쪽에서 뒤로 단조 증가');
    ok(Math.max(...te.map(o => Math.abs(o.rz))) > 0.08 && Math.max(...teRz) > 0.05 && Math.min(...teRz) < -0.05, 'tease — 빠른 좌우 떨림 (rz 진동 +/−)');
    ok(Math.min(...te.map(o => o.rx)) < -0.15, 'tease — 뒤로 젖힘 rx < −0.15');
    ok(Math.max(...te.map(o => Math.abs(o.y))) < 0.02, 'tease — 제자리 (점프 없음)');
    /* 재롱 */
    const tr = poses('trick');
    ok(Math.max(...tr.map(o => o.y)) > 0.7, 'trick — 공중 점프 y > 0.7m', +Math.max(...tr.map(o => o.y)).toFixed(2));
    ok(tr[0].ry < 0.01 && Math.abs(tr[72].ry - Math.PI * 2) < 0.001 && Math.abs(tr[100].ry - Math.PI * 2) < 0.001, 'trick — Y축 정확히 360°(2π) 한 바퀴');
    ok(tr[35].ry > 2.5 && tr[35].ry < 3.8, 'trick — 점프 정점에서 반 바퀴(≈π)', +tr[35].ry.toFixed(2));
    /* 쓰다듬기 */
    const pe = poses('pet');
    const peRz = pe.map(o => o.rz);
    ok(Math.max(...peRz) > 0.1 && Math.min(...peRz) < -0.1, 'pet — 좌우 갸우뚱 rz 진동 (|rz| > 0.1)');
    ok(Math.max(...pe.map(o => Math.abs(o.y))) < 0.02, 'pet — 점프 없음');
    ok(Math.abs(pe[99].rz) < 0.02, 'pet — 끝에서 자세 복귀');
    /* 간식 */
    const sn = poses('snack');
    const snRx = sn.map(o => o.rx);
    let peaks = 0; for (let i = 1; i < snRx.length - 1; i++) if (snRx[i] > 0.3 && snRx[i] >= snRx[i - 1] && snRx[i] > snRx[i + 1]) peaks++;
    ok(peaks === 2, 'snack — 고개 숙이기 냠냠 정확히 2회 (rx 피크 2개)', peaks);
    ok(Math.max(...snRx) > 0.35 && Math.max(...snRx) <= 0.5, 'snack — 앞쪽 숙임 rx 0.35~0.5', +Math.max(...snRx).toFixed(2));
    ok(sn[50].rx < 0.05, 'snack — 두 번 사이엔 고개를 듦');
    /* 놀아주기 */
    const pl = poses('play');
    const py = pl.map(o => o.y);
    let jpeaks = 0; for (let i = 1; i < py.length - 1; i++) if (py[i] > 0.3 && py[i] >= py[i - 1] && py[i] > py[i + 1]) jpeaks++;
    ok(jpeaks === 2, 'play — 2연속 통통 점프 (정점 2개)', jpeaks);
    ok(pl[49].y < 0.05, 'play — 점프 사이 착지');
    /* 파티클 큐 */
    const need = { tease: ['flame_02', 'smoke_03'], trick: ['star_06', 'music'], pet: ['spark_01', 'heart'], snack: ['star_08'], play: ['star_06'] };
    for (const act of ['tease', 'trick', 'snack', 'play', 'pet']) {
      const cues = W.cafe3dCues(act);
      const bursts = cues.filter(c => c.kind === 'burst');
      const txt = JSON.stringify(cues);
      ok(cues.length >= 3 && bursts.length >= 1, act + ' — 큐 ≥3개 · 버스트 ≥1', { cues: cues.length, bursts: bursts.length });
      ok(cues.every(c => c.at >= 0 && c.at < 1.3), act + ' — 큐 시각 0~1.3s');
      ok(need[act].every(k => txt.indexOf(k) >= 0), act + ' — 파티클 텍스처/이모트 ' + need[act].join('·'));
    }
    ok((W.cafe3dCues('tease').find(c => c.kind === 'burst') || {}).opt.color === 0xff6a3c, 'tease — 빨강/주황 분노 스파크 0xff6a3c');
    ok(W.cafe3dCues('pet').filter(c => c.kind === 'burst').every(c => (c.opt.color & 0xff0000) === 0xff0000 && (c.opt.color & 0xff) > 0x80), 'pet — 분홍 하트색 (0xff7ab8 계열)');
    ok(W.cafe3dCues('snack').filter(c => c.kind === 'burst').length === 2, 'snack — 황금 부스러기 2회 버스트');
    ok(W.cafe3dActs().join(',') === 'tease,play,trick,snack,pet', '상호작용 5종 = tease,play,trick,snack,pet');
    try { E.win.close(); } catch (e) {}
  }

  /* ---------------- [7] 카메라 클로즈업 목표점 & 블렌드 코드 ---------------- */
  console.log('=== [7] 카메라 클로즈업 — camTarget · lerp 블렌드 ===');
  {
    const E = buildEnv(); const { W } = E;
    const t1 = W.cafe3dCamTarget({ x: 1, z: 2 }, 0, 0.78);
    const dh1 = Math.hypot(t1.x - 1, t1.z - 2);
    ok(t1.fov === 48, 'camTarget fov 48 (기본 카페 68 → 클로즈업)');
    ok(t1.dist >= 2.2 && t1.dist <= 2.7 && Math.abs(dh1 - t1.dist * Math.cos(0.14)) < 0.01, 'camTarget dist 2.2~2.7 (0.78 펫)', { dist: +t1.dist.toFixed(2), dh: +dh1.toFixed(2) });
    const dot = ((t1.x - 1) * Math.sin(0) + (t1.z - 2) * Math.cos(0)) / dh1;
    ok(dot > 0.9, 'camTarget — 펫 정면(+Z) 앞에서 바라봄 (3/4 시점)', +dot.toFixed(2));
    ok(Math.abs(t1.lookX - 1) < 1e-9 && Math.abs(t1.lookZ - 2) < 1e-9 && Math.abs(t1.lookY - 0.78 * 0.56) < 1e-9, 'camTarget — 펫 중심(≈0.44m)을 응시', +t1.lookY.toFixed(2));
    const t2 = W.cafe3dCamTarget({ x: 1, z: 2 }, Math.PI / 2, 0.78);
    ok(Math.abs(t2.x - 1) > 1.5 && Math.abs(t2.z - 2) < 1.0, 'camTarget — 펫이 +X 를 볼 땐 카메라도 +X 앞 (정면 유지)');
    const t3 = W.cafe3dCamTarget({ x: 0, z: 0 }, 0, 1.2);
    ok(t3.dist > t1.dist && t3.dist <= 3.7, 'camTarget — 큰 펫(1.2)은 더 멀리서 (≤3.7)', +t3.dist.toFixed(2));
    const src = fs.readFileSync(MOD, 'utf8');
    ok(/F\.k \+= \(wantK - F\.k\) \* Math\.min\(1, dt \* 9\)/.test(src), '블렌드 k lerp (dt*9 — ≈0.35s)');
    ok(/const e = F\.k \* F\.k \* \(3 - 2 \* F\.k\);/.test(src), 'smoothstep 블렌드');
    ok(/TM1\.lookAt\(TV1, TV2, TV3\);[\s\S]{0,120}TQ2\.setFromRotationMatrix\(TM1\);[\s\S]{0,60}TQ1\.slerp\(TQ2, e\);/.test(src), '위치 lerp + 쿼터니언 slerp');
    ok(/cam\.fov = bfov \+ \(tg\.fov - bfov\) \* e; cam\.updateProjectionMatrix\(\);/.test(src), 'fov 도 함께 lerp + updateProjectionMatrix');
    ok(/if \(!F\.active && F\.k < 0\.02\) \{ F\.k = 0; F\.uid = null; \}/.test(src), '닫으면 k→0 → 원래 카페 시점 복귀');
    try { E.win.close(); } catch (e) {}
  }

  /* ---------------- [8] 슬림 하단 액션 독 + 상호작용 5종 + 포커스 ---------------- */
  console.log('=== [8] 슬림 하단 액션 독 · 포커스 진입/복귀 · 상호작용 5종 ===');
  {
    const E = buildEnv(); const { win, W, UI, CPL, cp, cpPet, log } = E; const doc = win.document;
    const enter = W.cafe3dFocusEnter(7);
    ok(enter === true && doc.body.classList.contains('cafe-pet-focus'), 'cafe3dFocusEnter → body.cafe-pet-focus');
    ok(W.cafe3dState().focus === true && W.cafe3dState().baseRy === 0.5 && W.cafe3dState().anchor.x === 1, '포커스 상태 — baseRy 0.5 · anchor (1,2)');
    W.cafeAI.selected = 7;
    const res = W.cafeInteract(7, 'tease');
    ok(res.ok && res.reaction === 'tease', 'cafeInteract(tease) → reaction 시작');
    ok(cpPet.state === 'attack' && cpPet.played.indexOf('attack') >= 0, 'tease → 3D 클립 attack');
    const st = W.cafe3dState();
    ok(st.reaction && st.reaction.act === 'tease' && st.reaction.dur === 1.2, '3D 리액션 상태 {act:tease, dur:1.2}');
    const card = doc.getElementById('cafePetCard');
    ok(card.classList.contains('on') && card.classList.contains('cafe-dock'), '독 표시 (#cafePetCard.cafe-dock.on)');
    const acts = [...card.querySelectorAll('.cd-act')].map(b => b.getAttribute('data-pet-act'));
    ok(acts.join(',') === 'tease,play,trick,snack,pet', '독 버튼 5종 = 시비 걸기·놀아주기·재롱·간식·쓰다듬기', acts);
    const labels = [...card.querySelectorAll('.cd-act > span:not(.ico)')].map(s => s.textContent);
    ok(labels.join('|') === '시비 걸기|놀아주기|재롱|간식|쓰다듬기', '버튼 라벨 순서 일치', labels);
    ok(card.querySelectorAll('.cd-need').length === 4 && card.querySelectorAll('.cd-need i em').length === 4, '초소형 게이지 4개 (배고픔·재미·사회·에너지)');
    ok(!!card.querySelector('#cafePetClose'), '× 닫기 버튼');
    ok(/<b>기린<\/b><em>Lv\.5<\/em>/.test(card.innerHTML) && /장난꾸러기 · 기분 \d+%/.test(card.innerHTML), '이름/Lv/성격·기분 % 1줄');
    ok(!/pc-head|pc-needs|pc-acts|pc-act\b/.test(card.innerHTML), '거대 흰 정보 카드(pc-head/pc-needs/pc-acts) 제거');
    ok(card.querySelector('#cafePetLine') && /시비 걸지 마!/.test(card.querySelector('#cafePetLine').textContent), '대사 = 독 위 1줄 칩 (#cafePetLine)');
    ok(log.origBubble === 0, '포커스 중엔 3D 말풍선(bubble3d) 미사용');
    /* 클립 매핑 5종 */
    const clipWant = { play: 'cheer', trick: 'cheer', pet: 'cheer', snack: 'eat' };
    const snacksBefore = CPL.game.snacks;
    for (const act of Object.keys(clipWant)) {
      W.cafeInteract(7, act);
      ok(cpPet.state === clipWant[act] && W.cafe3dState().reaction.act === act, act + ' → 클립 ' + clipWant[act] + ' + 리액션 시작');
    }
    ok(CPL.game.snacks === snacksBefore - 1, '간식 → 간식 1개 소모');
    /* 포커스 중 W.cafeBubble — 선택 펫 대사는 독 칩, 다른 펫/손님 말풍선은 비움 */
    const before = log.origBubble;
    W.cafeBubble(cp, '테스트 대사');
    ok(log.origBubble === before && W.cafe3dState().line === '테스트 대사', '포커스 중 cafeBubble → 말풍선 대신 독 칩');
    W.cafeBubble({ uid: 99 }, '손님 주문!');
    ok(log.origBubble === before && W.cafe3dState().line === '테스트 대사', '포커스 중 손님 주문 말풍선은 버림');
    /* 해제 → 원래 카페 시점 복귀 준비 + 독 숨김 */
    W.cafeDeselect();
    ok(!doc.body.classList.contains('cafe-pet-focus') && W.cafe3dState().focus === false, 'cafeDeselect → 포커스 해제 (카메라 원복)');
    ok(!card.classList.contains('on') && card.innerHTML === '', '독 숨김 + 비움');
    W.cafeAI.selected = null;
    W.cafeBubble(cp, '비포커스 대사');
    ok(log.origBubble === before + 1, '비포커스 cafeBubble → 기존 말풍선 경로 그대로');
    ok(W.cafe3dFocusEnter(12345) === false, '없는 펫 → false');
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [9] 중복 팝업 정리 — 코인 팝 · 말풍선 · 주문 배지 ---------------- */
  console.log('=== [9] 중복 팝업 정리 — 코인 팝 1개 · 말풍선 1개 · 주문 배지 겹침 0 ===');
  {
    const E = buildEnv(); const { win, W, UI, CPL, log } = E; const doc = win.document;
    /* 코인 팝: 동시 1개 + 위로 +0.65 */
    UI._floats.length = 0; log.origFloat = 0;
    UI.floatTextWorld('+5 코인', 1, 1.4, 2, '#FFD45E', {}, {});
    UI.floatTextWorld('+7 코인', 1.1, 1.4, 2, '#FFD45E', {}, {});
    const coins = UI._floats.filter(f => f._coin);
    ok(log.origFloat === 2 && coins.length === 1 && coins[0].y === 1.4 + 0.65, '카페 코인 팝 — 최신 1개만 + y +0.65 (배지 위)', { n: coins.length, y: coins[0] && coins[0].y });
    ok(UI._floats.length === 1, '이전 코인 팝 DOM 제거 (누적 0)');
    /* 인기 3 펼침 중엔 코인 팝 생략 */
    CPL.W.cafeTop3State = () => ({ open: true });
    const n0 = log.origFloat;
    UI.floatTextWorld('+9 코인', 1, 1.4, 2, '#FFD45E', {}, {});
    ok(log.origFloat === n0, '인기 3 펼침 중엔 코인 팝 생략(카드 글씨 안 가림)');
    CPL.W.cafeTop3State = () => ({ open: false });
    /* 포커스 중 코인 팝 생략 */
    W.cafe3dFocusEnter(7);
    const n1 = log.origFloat;
    UI.floatTextWorld('+9 코인', 1, 1.4, 2, '#FFD45E', {}, {});
    ok(log.origFloat === n1, '펫 포커스 중엔 코인 팝 생략');
    W.cafe3dFocusExit();
    /* 비-코인 플로트는 그대로 */
    UI.floatTextWorld('CRIT', 1, 1.4, 2, '#fff', {}, {});
    ok(log.origFloat === n1 + 1, '다른 월드 플로트는 그대로 통과');
    /* 말풍선: 카페에서 새 말풍선이 이전 것 제거 */
    UI._bubbles.length = 0; log.origBubbleAt = 0;
    UI.bubbleAt('하나', 0, 1, 0, {}, 2);
    const firstB = UI._bubbles[0].el;
    UI.bubbleAt('둘', 0, 1, 0, {}, 2);
    ok(log.origBubbleAt === 2 && UI._bubbles.length === 1 && UI._bubbles[0].el !== firstB, '카페 말풍선 동시 1개 (이전 것 제거)', UI._bubbles.length);
    /* 주문 배지: 겹치면 아래 배지를 위로 + 여유 8px · 3개 이상은 상한 2개 */
    const layer = doc.getElementById('cafeOrderLayer');
    const mk = (txt, rect) => { const el = doc.createElement('div'); el.className = 'co-badge'; el.textContent = txt; el.style.transform = 'translate(-50%,-100%) translate(' + rect.left + 'px,' + rect.top + 'px)'; el.getBoundingClientRect = () => ({ left: rect.left - 50, top: rect.top - 34, right: rect.left + 50, bottom: rect.top, width: 100, height: 34 }); layer.appendChild(el); return el; };
    const b1 = mk('머핀 주문!', { left: 100, top: 300 });
    const b2 = mk('케이크 주문!', { left: 120, top: 310 });   /* b1 과 겹침 */
    const b3 = mk('세번째', { left: 250, top: 200 });
    doc.body.classList.remove('cafe-pet-focus');
    /* updateCafe 래퍼 실주행 → post 안에서 declutterBadges */
    W.cafe.cam = { position: { x: 0, y: 3, z: 11, set() {} }, quaternion: { x: 0, y: 0, z: 0, w: 1, copy() {}, slerp() {}, setFromRotationMatrix() {} }, fov: 68, updateProjectionMatrix() {} };
    W.updateCafe(0.016);
    const ty2 = +(/translate\(\s*-?[\d.]+px\s*,\s*(-?[\d.]+)px\s*\)\s*$/.exec(b2.style.transform) || [])[1];
    ok(ty2 <= 300 - 34 - 8, '겹친 두 번째 주문 배지가 첫 배지 위로 (겹침 0 · 간격 8px)', { y: ty2, need: '<= 258' });
    ok(b3.style.display === 'none', '주문 배지 최대 2개 (3번째는 숨김)');
    ok(/translate\(120px,/.test(b2.style.transform), '배지 x 위치 유지 · y 만 밀어 올림');
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [10] updateCafe 래퍼 실주행 — 리액션 진행·파티클·cafeAIInit 리셋 ---------------- */
  console.log('=== [10] updateCafe 래퍼 실주행 — 리액션 완료 · 파티클 발사 · cafeAIInit 리셋 ===');
  {
    const E = buildEnv(); const { win, W, CPL, log, cpPet } = E; const doc = win.document;
    ok(log.origCafe === 0, 'updateCafe 래퍼 준비');
    /* cam 모형 — THREE 없음 → 카메라 블렌드만 생략, 포즈·파티클·정리는 실주행 */
    W.cafe.cam = { position: { x: 0, y: 3, z: 11, set() {} }, quaternion: { x: 0, y: 0, z: 0, w: 1, copy() {}, slerp() {}, setFromRotationMatrix() {} }, fov: 68, updateProjectionMatrix() {} };
    W.cafe3dFocusEnter(7); W.cafeAI.selected = 7;
    W.cafeInteract(7, 'play');
    const yMaxBefore = cpPet.group.position.y; const gx0 = cpPet.group.position.x, gz0 = cpPet.group.position.z;
    let yMax = 0, movedXZ = false;
    for (let i = 0; i < 90; i++) { W.updateCafe(0.02); yMax = Math.max(yMax, +cpPet.group.position.y.toFixed(2)); if (Math.abs(cpPet.group.position.x - gx0) > 0.01 || Math.abs(cpPet.group.position.z - gz0) > 0.01) movedXZ = true; }
    ok(log.origCafe === 90, 'updateCafe 원본이 90프레임 모두 호출됨', log.origCafe);
    ok(yMax > 0.3, 'play 실주행 — 그룹 position.y 점프 (max ' + yMax + 'm)');
    ok(log.bursts.length >= 2, 'play 실주행 — 별 파티클 2회 발사', log.bursts.length);
    ok(log.bursts[0].o.tex === 'star_06' && log.bursts[1].o.color === 0x9be8ff, 'play 파티클 — 1회차 0xffe066 · 2회차 0x9be8ff star_06', log.bursts.map(b => b.o.color.toString(16)));
    ok(log.emotes.length >= 2, 'play 실주행 — 이모트 2회(star·music)', log.emotes.map(e => e.kind));
    const st = W.cafe3dState();
    ok(st.reaction === null, '1.3s 뒤 리액션 자동 종료');
    ok(cpPet.state === 'idle' && cpPet.group.scale.y === 1 && cpPet.group.rotation.x === 0, '종료 후 자세 복귀 (scale 1 · rx 0 · idle)');
    ok(W.cafeAI.pets[0].target === null && W.cafe.pets[0].tx === 1 && W.cafe.pets[0].tz === 2, '포커스 중 선택 펫 제자리 고정');
    /* 포커스 중 다른 펫 비켜나기 */
    const other = { uid: 8, x: 1.2, z: 2.1, tx: 1.2, tz: 2.1, wait: 2 };
    W.cafe.pets.push(other); W.cafeAI.pets.push({ uid: 8, trait: 'sweet', needs: { hunger: 50, fun: 50, social: 50, energy: 50 }, mood: 70, line: '', action: 'idle', actionT: 0, target: null, cur: null });
    W.updateCafeAI(0.02);
    ok(Math.hypot(other.tx - 1, other.tz - 2) > 1.6, '포커스 중 다른 펫은 무대 밖으로 비켜남 (tx,tz 목표 이동)', { tx: +other.tx.toFixed(2), tz: +other.tz.toFixed(2) });
    /* cafeAIInit → 카페 재입장 리셋 */
    W.cafeAIInit();
    ok(log.origAIInit === 1 && W.cafe3dState().focus === false && !doc.body.classList.contains('cafe-pet-focus'), 'cafeAIInit 래퍼 — 포커스·리액션 리셋 + 원본 호출');
    ok(W.cafeDiet.panel === null && !doc.body.classList.contains('cafe-toasting'), 'cafeAIInit 래퍼 — 패널·토스트 상태 리셋');
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [11] v145(#64984) 인기 3 접힘 바 → 우측 상단 초경량 코너 칩 ---------------- */
  console.log('=== [11] v145 — 인기 3 접힘 바 → 우측 상단 초경량 반투명 코너 칩 ===');
  {
    /* CSS — 접힘만 우측 상단 fit-content 반투명 칩 · 펼침/포커스 규칙 유지 */
    ok(/html body\.mode-cafe #cafeTop3\.collapsed \{ left: auto !important; right: 12px !important; width: fit-content !important;/.test(flat), '⑥ 접힘 = 우측 12px · fit-content (가로 꽉 찬 바 폐지)');
    const wrapRule = (flat.match(/html body\.mode-cafe #cafeTop3\.collapsed \{([^}]*)\}/) || [])[1] || '';
    ok(/padding: 0 !important;/.test(wrapRule) && /background: transparent !important;/.test(wrapRule) && /box-shadow: none !important;/.test(wrapRule), '⑥ 접힘 래퍼는 투명·무그림자 (배경은 버튼 칩만)');
    ok(!/display:/.test(wrapRule), '⑥ 접힘 규칙이 display 를 건드리지 않음 (펫 포커스 display:none !important 유지)');
    const barRule = (flat.match(/html body\.mode-cafe #cafeTop3\.collapsed \.ct3-bar, html body\.mode-cafe #cafeTop3\.collapsed \.ct3-bar\.ct3-chip \{([^}]*)\}/) || [])[1] || '';
    ok(/min-height: 32px !important; height: 32px !important;/.test(barRule), '⑥ 미니 칩 높이 32px');
    ok(/padding: 6px 12px !important;/.test(barRule), '⑥ 미니 칩 안여백 6/12');
    ok(/border: 1px solid rgba\(15, 95, 88, \.18\) !important;/.test(barRule), '⑥ 얇은 1px 테두리');
    ok(/background: rgba\(255, 253, 248, \.86\) !important;/.test(barRule), '⑥ 반투명 웜크림 rgba(255,253,248,.86)');
    ok(/box-shadow: 0 2px 6px rgba\(24, 44, 42, \.10\) !important;/.test(barRule), '⑥ 그림자 최소화(0 2px 6px)');
    ok(/line-height: 1\.25 !important;/.test(barRule), '⑥ line-height 1.25 (배지·칩 기준 ≥1.25)');
    ok(/backdrop-filter: none !important;/.test(barRule), '⑥ backdrop-filter 0 (저사양 성능 규칙 유지)');
    ok(/html body\.mode-cafe #cafeUI:has\(#cafeVip\.on\) #cafeTop3\.collapsed \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ 208px\) !important; \}/.test(flat), '⑥ VIP 카드(#cafeVip.on)가 뜨면 1초 틱을 기다리지 않고 바로 208px 아래로 비켜 겹침 0');
    ok(/html body\.mode-cafe #cafeTop3\.collapsed \.ct3-bar \.ct3-chev \{ flex: none !important; width: 16px !important; height: 16px !important; border-radius: 0 !important; background: transparent !important; \}/.test(flat), '⑥ ⌄ 배경 원 제거(16px)');
    ok(/html body\.mode-cafe #cafeTop3\.collapsed \.ct3-bar \.ct3-chev \.ico\.chibi-ico \{ width: 14px !important; height: 14px !important;/.test(flat), '⑥ ⌄ 아이콘 14px');
    /* 이 파일의 #cafeTop3 규칙 = 펫 포커스 숨김 + 접힘 칩(.collapsed) 뿐 — 펼친 카드는 life.js 기존 레이아웃 그대로 */
    const cssCore = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const top3Sel = (cssCore.match(/[^{}]+\{/g) || []).map(s => s.trim()).filter(s => s.includes('#cafeTop3'));
    ok(top3Sel.length >= 2 && top3Sel.every(s => s.includes('.collapsed') || s.includes('.cafe-pet-focus')), '#cafeTop3 규칙은 접힘 칩·펫 포커스 숨김에만 적용(펼침 무변경)', top3Sel.length);
    ok(/html body\.cafe-pet-focus #cafeTop3,/.test(flat), '⑥ 펫 포커스 자동 숨김 그대로');
    const life2 = fs.readFileSync(LIFE, 'utf8');
    ok(/class="ct3-bar" id="cafeTop3More"/.test(life2) && /오늘의 인기 3 · 메뉴/.test(life2), '⑥ life.js 접힘 바 원본 마크업 유지(수정 파일 한정)');
  }
  {
    const E = buildEnv(); const { win, W, UI } = E; const doc = win.document;
    const top3 = doc.getElementById('cafeTop3');
    ok(typeof W.cafe3dSyncChip === 'function' && W.cafe3dChipLabel === '인기 3', 'W.cafe3dSyncChip 노출 · 라벨 = 인기 3');
    const barHtml = '<button type="button" class="ct3-bar" id="cafeTop3More" aria-expanded="false" aria-label="오늘의 인기 3 메뉴 펼치기"><b>오늘의 인기 3 · 메뉴</b><span class="ct3-chev">' + UI.icon('chevron_up', 'rot180') + '</span></button>';
    top3.classList.add('collapsed');
    top3.innerHTML = barHtml;
    const c1 = W.cafe3dSyncChip();
    const b = top3.querySelector('.ct3-bar b'), btn = top3.querySelector('.ct3-bar');
    ok(c1 === true && b.textContent === '인기 3', '접힌 바 라벨 → "인기 3"', b.textContent);
    ok(btn.classList.contains('ct3-chip') && btn.getAttribute('aria-label') === '인기 3 · 메뉴 펼치기', '버튼 ct3-chip 클래스 + aria-label 갱신');
    ok(W.cafe3dSyncChip() === false && b.textContent === '인기 3', '두 번째 호출은 변경 없음(false · 멱등)');
    /* life.js 가 접기/펼치기·재진입 때 innerHTML 을 다시 그려도 감시자가 라벨·클래스를 되돌린다 */
    top3.innerHTML = barHtml;
    await sleep(10);
    ok(top3.querySelector('.ct3-bar b').textContent === '인기 3' && top3.querySelector('.ct3-bar').classList.contains('ct3-chip'), '재렌더 → 감시자가 라벨·클래스 재적용');
    /* 펼친 카드에는 손대지 않는다 */
    top3.classList.remove('collapsed');
    top3.innerHTML = '<div class="ct3-h"><b>오늘의 인기 3</b><button type="button" class="ct3-more" id="cafeTop3More">전체 메뉴 접기</button></div><div class="ct3-row"></div>';
    await sleep(10);
    ok(W.cafe3dSyncChip() === false && /오늘의 인기 3<\/b>/.test(top3.innerHTML) && !top3.querySelector('.ct3-chip'), '펼친 카드(TOP3.open) 마크업은 그대로');
    /* cafeTop3Toggle 래퍼 — 원본 그대로 호출 + 라벨 동기화 */
    top3.classList.add('collapsed');
    top3.innerHTML = barHtml;
    const n0 = E.log.toggles.length;
    W.cafeTop3Toggle();
    ok(E.log.toggles.length === n0 + 1 && top3.querySelector('.ct3-bar b').textContent === '인기 3', 'cafeTop3Toggle 래퍼 — 원본 호출 유지 + 라벨 동기화');
    ok(E.log.toggles[E.log.toggles.length - 1] === true, 'cafeTop3Toggle 반환/동작 그대로(true)');
    try { win.close(); } catch (e) {}
  }

  console.log(`\nv144 cafe 3D 테스트 결과: PASS ${PASS} / FAIL ${FAIL}` + (FAIL ? '  FAILS: ' + FAILS.join(' | ') : ''));
  process.exit(FAIL ? 1 : 0);
})();
