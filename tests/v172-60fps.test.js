/* 🐾 v172 병렬 5 — #71271 전 미니게임 60fps 대수술(본게임 3D 정지 · 보조 WebGL 컨텍스트 정리 · 모바일 antialias OFF) + 44612·44622 말풍선 겹침
   실행: node tests/v172-60fps.test.js   (Node + jsdom + vm · Chromium/Playwright 0)
   [A] 문법 — 이번 판에서 손댄 JS 전부 node --check
   [B] CPL.ActiveMode.isMainWorldPaused — match3·tileking·aqua 만 true (field·dungeon·rush·survival·arcade·title 은 false)
   [C] 배선 계약 — frame() 정지 가드 · enterArcade 보조 컨텍스트 해제 · world updateTitle/updateField · 포털/아쿠아 특성 rAF · 마을/들판 게이트
   [D] WebGL 컨텍스트 — 보조 프리뷰 모바일 antialias OFF · dispose/forceContextLoss 해제 · 상시 사는 컨텍스트 최소화
   [E] 말풍선(#44612·#44622) — worldBubbleSafe 상단 중앙 안전 구역(18%~52%) · clearWorldBubble 전역 1개 · 호출부 소스 계약 */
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
function section(t) { console.log('\n=== ' + t + ' ==='); }

const AM_PATH = 'js/petland-v170-active-mode.js';
const FILES = [
  AM_PATH, 'js/petland.js', 'js/petland-world.js', 'js/petland-hero.js', 'js/petland-life.js', 'js/petland-v95.js',
  'js/petland-v110.js', 'js/petland-v161-house-interior.js', 'js/petland-v152-dungeon-entrance.js',
  'js/petland-aqua-traits.js', 'js/petland-v163-village-life.js', 'js/petland-v171-field-life.js',
  'js/petland-v92.js', 'js/petland-story-ai.js', 'js/petland-v108-aqua3d.js', 'js/petland-lowspec.js'
];
const SRC = {};
for (const f of FILES) SRC[f] = read(f);
const PL = SRC['js/petland.js'], PW = SRC['js/petland-world.js'], HERO = SRC['js/petland-hero.js'], LIFE = SRC['js/petland-life.js'];
const V95 = SRC['js/petland-v95.js'], V110 = SRC['js/petland-v110.js'], V161 = SRC['js/petland-v161-house-interior.js'];
const DE = SRC['js/petland-v152-dungeon-entrance.js'], AT = SRC['js/petland-aqua-traits.js'];
const VL = SRC['js/petland-v163-village-life.js'], FL = SRC['js/petland-v171-field-life.js'];
const V92 = SRC['js/petland-v92.js'], SAI = SRC['js/petland-story-ai.js'], AQ = SRC['js/petland-v108-aqua3d.js'], LOW = SRC['js/petland-lowspec.js'];

/* ================================================================ [A] 문법 */
section('[A] node --check — 손댄 JS ' + FILES.length + '파일');
{
  let bad = '';
  for (const f of FILES) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { bad = f + ': ' + String(e.stderr || e).slice(0, 200); break; }
  }
  ok('node --check ' + FILES.length + '파일 통과', bad === '', bad);
}

/* ================================================================ [B] ActiveMode.isMainWorldPaused */
section('[B] CPL.ActiveMode.isMainWorldPaused — 2D 미니게임 + 아쿠아');
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window;
  win.eval(SRC[AM_PATH]);
  const AM = win.CPL && win.CPL.ActiveMode;
  ok('API — isMainWorldPaused 함수 노출', !!AM && typeof AM.isMainWorldPaused === 'function');
  ok('초기(mode null) — isMainWorldPaused false', AM.isMainWorldPaused() === false && AM.state().isMainWorldPaused === false);
  const yes = {}, no = {};
  for (const m of ['match3', 'tileking', 'aqua']) { AM.set(m); yes[m] = AM.isMainWorldPaused(); }
  for (const m of ['field', 'dungeon', 'rush', 'survival', 'arcade', 'title', 'cafe', 'arena']) { AM.set(m); no[m] = AM.isMainWorldPaused(); }
  ok('match3 · tileking · aqua → isMainWorldPaused() true', yes.match3 === true && yes.tileking === true && yes.aqua === true, yes);
  ok('field · dungeon · rush · survival · arcade · title · cafe · arena → false', Object.keys(no).every(k => no[k] === false), no);
  AM.set('aqua');
  ok('aqua — isMainWorldPaused true · state().isMainWorldPaused true · is3DPaused() false(기존 계약 유지)', AM.isMainWorldPaused() === true && AM.state().isMainWorldPaused === true && AM.is3DPaused() === false && AM.is3D() === true);
  AM.set('match3');
  ok('match3 — 기존 is3DPaused() true 도 그대로', AM.is3DPaused() === true && AM.isMainWorldPaused() === true);
  AM.set('rush');
  ok('rush — isMainWorldPaused false(메인 W.renderer 공유 게임은 프레임 arcade 분기에서만 렌더)', AM.isMainWorldPaused() === false && AM.isGame() === true);
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ [C] 배선 계약 */
section('[C] 배선 — frame 정지 · enterArcade 정리 · world 가드 · 보조 rAF');
{
  const fStart = PL.indexOf('function frame(ts)');
  const fSeg = PL.slice(fStart, PL.indexOf('/* ------------------------------------------------------------------ 로딩 & 부트'));
  ok('petland.js frame() — isMainWorldPaused() 면 본게임 3D 업데이트·렌더 통째로 스킵 (기존 is3DPaused 가드 유지)',
    /app\.mode !== 'arcade' && window\.CPL && window\.CPL\.ActiveMode && window\.CPL\.ActiveMode\.isMainWorldPaused && window\.CPL\.ActiveMode\.isMainWorldPaused\(\)\) return;/.test(fSeg) &&
    /app\.mode !== 'arcade' && window\.CPL && window\.CPL\.ActiveMode && window\.CPL\.ActiveMode\.is3DPaused\(\)\) return;/.test(fSeg));
  const iHidden = fSeg.indexOf('if (document.hidden) return;'), iMwp = fSeg.indexOf('ActiveMode.isMainWorldPaused && window.CPL.ActiveMode.isMainWorldPaused()) return;'), iFrames = fSeg.indexOf('app.frames++; app.t += dt;');
  ok('frame 스킵 위치 — document.hidden 뒤 · app.frames++ 앞', iHidden >= 0 && iMwp > iHidden && iMwp < iFrames, { iHidden, iMwp, iFrames });
  ok('petland.js enterArcade — 보조 WebGL 컨텍스트 해제 3종(releasePortraitRig · releaseThumbRig · releaseEquipThumbRig) 호출',
    /v172 병렬 5 \(#71271\): 미니게임 진입 시 보조 WebGL 컨텍스트 정리/.test(PL) &&
    /\['releasePortraitRig', 'releaseThumbRig', 'releaseEquipThumbRig'\]\.forEach\(function\(k\)\{ if \(typeof W\[k\] === 'function'\) W\[k\]\(\); \}\)/.test(PL));
  ok('petland-world.js updateTitle · updateField — isMainWorldPaused 가드 2줄 (본문 가드 뒤)', (PW.match(/ActiveMode\.isMainWorldPaused && window\.CPL\.ActiveMode\.isMainWorldPaused\(\)\) return;/g) || []).length === 2);
  ok('petland-v152-dungeon-entrance.js — 포털 rAF 는 field 전용(when: m === \'field\') + tick 가드',
    /AM0\.register\('v152-portal', \{ when: function \(m\) \{ return m === 'field'; \}, pause: pausePortalLoop, resume: function \(\) \{ ensureLoop\(\); \} \}\)/.test(DE) &&
    /_am\.isMainWorldPaused && _am\.isMainWorldPaused\(\)\) \{ loopLast = 0; return; \}/.test(DE));
  ok('petland-aqua-traits.js — 아쿠아 특성 rAF 는 aqua 전용(when: m === \'aqua\') + init 게이트(AM.wants)',
    /_AM\.register\('v144-aqua-traits', \{\s*\/\*[^*]*\*\/\s*when: function \(m\) \{ return m === 'aqua'; \}/.test(AT) &&
    /var _go = !_amw \|\| typeof _amw\.wants !== 'function' \|\| _amw\.wants\('v144-aqua-traits'\)/.test(AT));
  ok('petland-v163-village-life.js — updateField 래퍼·tick 모두 isMainWorldPaused 게이트 (아케이드 중 마을 NPC 업데이트 0)',
    /if \(!\(_am && _am\.isMainWorldPaused && _am\.isMainWorldPaused\(\)\)\) tick\(dt\);/.test(VL) &&
    /if \(_amp && _amp\.isMainWorldPaused && _amp\.isMainWorldPaused\(\)\) \{ if \(state\.bubble && state\.bubble\.visible\) hideBubble\(\); if \(state\.layer\) state\.layer\.style\.display = 'none'; return state\.light; \}/.test(VL));
  ok('petland-lowspec.js — 아케이드(rush·survival) 중 그림자 패스 4Hz(250ms) 상한 (기존 모바일 100ms → 게임 중 250ms)',
    /var mini = false; try \{ mini = !!\(D\.app && D\.app\.mode === 'arcade'\); \} catch \(e\) \{\}/.test(LOW) &&
    /return \(low \|\| mini\) \? SHADOW_LOW_MS : SHADOW_THROTTLE\.mobileMs;/.test(LOW));
  ok('petland-v171-field-life.js — packTick · updateField 래퍼 isMainWorldPaused 게이트 (아케이드 중 들판 몹 무리 0)',
    /if \(_am && _am\.isMainWorldPaused && _am\.isMainWorldPaused\(\)\) return;/.test(FL) &&
    /if \(!\(_am && _am\.isMainWorldPaused && _am\.isMainWorldPaused\(\)\)\) packTick\(\+dt \|\| 0\.016\);/.test(FL));
}

/* ================================================================ [D] WebGL 컨텍스트 */
section('[D] WebGL 컨텍스트 — 모바일 antialias OFF · dispose/forceContextLoss · 상시 컨텍스트 최소화');
{
  const all = fs.readdirSync(P('js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f);
  let litTrue = [];
  for (const f of all) {
    const s = read(f);
    const re = /new\s+[A-Za-z0-9_.]*WebGLRenderer\s*\(\s*\{[^}]*\}/g; let m;
    while ((m = re.exec(s))) { if (/antialias\s*:\s*true\b/.test(m[0])) litTrue.push(f + ': ' + m[0].slice(0, 120)); }
  }
  ok('전 js — WebGLRenderer antialias:true 하드코딩 0곳 (전부 기기/모바일 분기)', litTrue.length === 0, litTrue.slice(0, 4));

  ok('petland-hero.js — 미리보기 렌더러 모바일 antialias OFF · dispose 에서 dispose+forceContextLoss',
    /renderer = new THREE\.WebGLRenderer\(\{ canvas: canvas, antialias: !\(W && W\.isMobile\), alpha: true, preserveDrawingBuffer: false \}\)/.test(HERO) &&
    /renderer\?\.dispose\(\); try \{ renderer\?\.forceContextLoss\?\.\(\); \}/.test(HERO));
  ok('petland-hero.js — 미리보기 세션마다 새 <canvas> 교체(forceContextLoss 뒤 lost 컨텍스트 재사용 0)',
    /canvas\.parentNode\.replaceChild\(_fresh, canvas\);\s*canvas = _fresh;/.test(HERO));
  ok('petland-hero.js — 백그라운드 탭(document.hidden) 렌더 0', /if \(typeof document !== 'undefined' && document\.hidden\) \{ last = performance\.now\(\); return; \}/.test(HERO));

  ok('petland-life.js — 썸네일 렌더러 모바일 antialias OFF · releaseThumbRig(dispose+forceContextLoss) · bakeThumbs finally 해제',
    /_tr = new THREE\.WebGLRenderer\(\{ canvas: c, antialias: !\(W && W\.isMobile\), alpha: true, preserveDrawingBuffer: false \}\)/.test(LIFE) &&
    /W\.releaseThumbRig = function\(\)\{\s*try \{ if \(_tr\) \{ _tr\.dispose\(\); try \{ _tr\.forceContextLoss\(\); \} catch \(e\) \{\} \} \} catch \(e\) \{\}/.test(LIFE) &&
    /W\.bakeThumbs = function\(\)\{ try \{/.test(LIFE) && /\} finally \{ try \{ W\.releaseThumbRig\(\); \} catch \(e\) \{\} \}/.test(LIFE));

  ok('petland-v95.js — 장비 썸네일 렌더러 모바일 antialias OFF · releaseEquipThumbRig · bakeEquips finally 해제 · 재베이킹 시 컨텍스트 재생성 0',
    /const r = new THREE\.WebGLRenderer\(\{ canvas: c, antialias: !\(W && W\.isMobile\), alpha: true, preserveDrawingBuffer: false \}\)/.test(V95) &&
    /W\.releaseEquipThumbRig = function\(\)\{/.test(V95) && /_eqRig\.r\.forceContextLoss\(\)/.test(V95) &&
    /\} catch \(e\) \{\} finally \{ try \{ W\.releaseEquipThumbRig\(\); \} catch \(e\) \{\} \}/.test(V95) &&
    /!D\.HERO_ORDER\.some\(cls => D\.EQUIPS\.some\(e => e\.cls === cls && !W\._thumbs\['eq:' \+ e\.id\]\)\)\) \{ try \{ W\.releaseEquipThumbRig\(\); \} catch \(e\) \{\} return; \}/.test(V95));

  ok('petland-world.js — 포트레이트 렌더러 모바일 antialias OFF · releasePortraitRig · renderAllPortraits finally 해제 · W.portrait 재호출 시 lazy 재생성',
    /_pr = new THREE\.WebGLRenderer\(\{ canvas: c, antialias: !MOBILE_DEVICE, alpha: true, preserveDrawingBuffer: false \}\)/.test(PW) &&
    /W\.releasePortraitRig = function\(\)\{\s*try \{ if \(_pr\) \{ _pr\.dispose\(\); try \{ _pr\.forceContextLoss\(\); \} catch \(e\) \{\} \} \} catch \(e\) \{\}/.test(PW) &&
    /\} finally \{ try \{ W\.releasePortraitRig\(\); \} catch \(e\) \{\} \}/.test(PW) && /if \(_pr\) return;/.test(PW));

  ok('petland-v110.js — 도감 미리보기 렌더러 모바일 antialias OFF · hidden 렌더 0 · 기존 teardown 의 forceContextLoss 유지',
    /const renderer = new THREE\.WebGLRenderer\(\{ canvas: canvas, antialias: !\(W && W\.isMobile\), alpha: true, powerPreference: 'low-power' \}\)/.test(V110) &&
    /rig\.raf = requestAnimationFrame\(loop\);\s*if \(typeof document !== 'undefined' && document\.hidden\) return;/.test(V110) &&
    /function teardownRig\(\)\{/.test(V110) && /rig\.renderer\.forceContextLoss\(\)/.test(V110));

  ok('petland-v161-house-interior.js — 집 실내 렌더러 모바일 antialias OFF · 닫을 때 dispose+forceContextLoss 유지',
    /new T\.WebGLRenderer\(\{ canvas: state\.canvas, antialias: !\(D\.W && D\.W\.isMobile\), alpha: true, powerPreference: 'default' \}\)/.test(V161) &&
    /state\.renderer\.dispose\(\); \} catch \(e\) \{\}\s*try \{ if \(typeof state\.renderer\.forceContextLoss === 'function'\) state\.renderer\.forceContextLoss\(\); \}/.test(V161));

  ok('petland-v108-aqua3d.js — 아쿠아 렌더러는 aquaRendererOptions(_isMob) 경유 · antialias:true 하드코딩 0',
    AQ.indexOf('pf.aquaRendererOptions(_isMob)') >= 0 && !/antialias\s*:\s*true/.test(AQ));
  /* perf-fixes 실런타임 — 모바일 옵션 antialias false */
  try {
    const PF = read('js/petland-v153-perf-fixes.js');
    const sb = { window: null, navigator: { userAgent: 'Android Mobile' }, matchMedia: () => ({ matches: true }) };
    sb.window = sb; vm.createContext(sb); vm.runInContext(PF, sb, { filename: 'perf-fixes' });
    const PFX = sb.CPL && sb.CPL.PERF_FIXES;
    const om = PFX && PFX.aquaRendererOptions(true), od = PFX && PFX.aquaRendererOptions(false);
    ok('PERF_FIXES.aquaRendererOptions — 모바일 antialias false · 데스크톱 true', !!om && om.antialias === false && od.antialias === true, { om, od });
  } catch (e) { ok('PERF_FIXES.aquaRendererOptions 런타임', false, String(e && e.message || e)); }

  /* 상시 사는 보조 렌더러 수: 부팅 베이킹(_pr·_tr·_eqRig)은 finally 해제 → 평상시 본게임 렌더러 1개(+아쿠아/미리보기 사용 중에만) */
  const persistent = [];
  if (/_tr\s*=\s*new THREE\.WebGLRenderer/.test(LIFE) && !/W\.releaseThumbRig = function/.test(LIFE)) persistent.push('life:_tr');
  if (/_pr = new THREE\.WebGLRenderer/.test(PW) && !/W\.releasePortraitRig = function/.test(PW)) persistent.push('world:_pr');
  if (/_eqRig = \{ r, sc, cam/.test(V95) && !/W\.releaseEquipThumbRig = function/.test(V95)) persistent.push('v95:_eqRig');
  ok('부팅 베이킹 보조 렌더러 3종(_pr·_tr·_eqRig) 전부 해제 경로 보유 → 상시 WebGL 컨텍스트 = 본게임 1개', persistent.length === 0, persistent);
}

/* ================================================================ [E] 말풍선 — 전역 1개 + 안전 구역 */
section('[E] 말풍선(#44612 · #44622) — worldBubbleSafe · clearWorldBubble · updateEmotes 클램프');
{
  const dom = new JSDOM('<!doctype html><html><body><div id="emoteLayer"></div><div id="fairyBubble" class="fairy-say on"></div><div id="v163vlBubble" style="display:flex"></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  const segStart = V92.indexOf('UI.BUBBLE_BLOCK_SEL = ');
  const segEnd = V92.indexOf('/* ====================================================================== 3) 모달/화면 열기');
  const seg = V92.slice(segStart, segEnd);
  ok('v92 말풍선 세그먼트 추출 — worldBubbleSafe · clearWorldBubble 포함', seg.length > 1500 && seg.includes('UI.WORLD_BUBBLE_SAFE = ') && seg.includes('UI.worldBubbleSafe = function') && seg.includes('UI.clearWorldBubble = function'));

  let villageHides = 0;
  const UI = { _bubbles: [], _floats: [], _v3: null, worldBubblesBlocked: () => false, updateEmotes: function () {} };
  const D = win.CPL = { app: { mode: 'field' }, UI: UI, W: { field: { fairySayT: 0, fairySayDur: 2.8 } }, VillageLife: { hideBubble() { villageHides++; } } };
  const $ = (s) => doc.querySelector(s);
  win.eval('(function(UI, D, $){\n' + seg + '\n})(window.CPL.UI, window.CPL, function(s){ return document.querySelector(s); })');

  /* 1) 순수 함수 — 18%~52% 안전 구역 */
  const Wd = 390, Hd = 844, bw = 120, bh = 40;
  const low = UI.worldBubbleSafe(370, 820, Wd, Hd, bw, bh);   /* 하단 오른쪽(ULT 부근) → 안전 구역으로 */
  ok('worldBubbleSafe — 아래끝 ≤ 화면 52% (하단 ULT·스킬 버튼 영역 침범 0)', low.y <= Hd * 0.52 + 1e-6, { y: low.y, cap: Hd * 0.52 });
  ok('worldBubbleSafe — 위끝 ≥ 화면 18% (y - bh ≥ 0.18H)', low.y - bh >= Hd * 0.18 - 1e-6, { top: low.y - bh, floor: Hd * 0.18 });
  ok('worldBubbleSafe — 좌우 클램프(말풍선 절반 + 6px 여백, 중앙 밴드)', low.x <= Wd - Math.min(Wd * 0.42, bw * 0.5 + 6) - 4 + 1e-6 && low.x >= Math.min(Wd * 0.42, bw * 0.5 + 6) + 4 - 1e-6, low);
  const high = UI.worldBubbleSafe(200, 10, Wd, Hd, bw, bh);
  ok('worldBubbleSafe — 위로 벗어난 말풍선도 18% 바닥선 안으로', high.y - bh >= Hd * 0.18 - 1e-6 && high.y <= Hd * 0.52 + 1e-6, high);
  const mid = UI.worldBubbleSafe(195, 300, Wd, Hd, bw, bh);
  ok('worldBubbleSafe — 이미 안전 구역 안이면 그대로', Math.abs(mid.x - 195) < 1e-6 && Math.abs(mid.y - 300) < 1e-6, mid);
  ok('WORLD_BUBBLE_SAFE 상수 — TOP 0.18 · BOTTOM 0.52', UI.WORLD_BUBBLE_SAFE.TOP === 0.18 && UI.WORLD_BUBBLE_SAFE.BOTTOM === 0.52);
  const land = UI.worldBubbleSafe(200, 800, 844, 390, 120, 40);   /* 가로모드 390 높이 */
  ok('worldBubbleSafe 가로모드(844×390) — 위끝 ≥ 18% · 아래끝 ≤ 52% (minY>maxY 여도 붕괴 0)', land.y <= 390 * 0.52 + 1e-6 && land.y - 40 >= 390 * 0.18 - 1e-6, land);

  /* 2) clearWorldBubble — 요정·마을주민·UI._bubbles 전부 내림 */
  const e1 = doc.createElement('div'); e1.className = 'bubble3d'; doc.getElementById('emoteLayer').appendChild(e1);
  UI._bubbles.push({ el: e1, x: 0, y: 1, z: 0, t: 0, dur: 2 });
  D.W.field.fairySayT = 0; D.W.field.fairySayDur = 2.8;
  UI.clearWorldBubble();
  const fb = doc.getElementById('fairyBubble');
  ok('clearWorldBubble — UI._bubbles 전부 제거 · DOM 0', UI._bubbles.length === 0 && !doc.getElementById('emoteLayer').querySelector('.bubble3d'));
  ok('clearWorldBubble — 요정 말풍선 on 제거 · opacity 0 · fairySayT=Dur(종료)', !fb.classList.contains('on') && fb.style.opacity === '0' && D.W.field.fairySayT >= 2.8);
  ok('clearWorldBubble — VillageLife.hideBubble 호출', villageHides === 1, villageHides);

  /* 3) updateEmotes 실런타임 — 하단으로 투영되는 말풍선도 52% 위로 클램프해 표시 */
  const Wd2 = win.innerWidth || 1024, Hd2 = win.innerHeight || 768;
  UI._v3 = { x: 0, y: 0, z: 0, set() { return this; }, project(cam) { this.x = cam.nx; this.y = cam.ny; this.z = cam.nz; return this; } };
  D.app.mode = 'field';
  const el = doc.createElement('div'); el.className = 'bubble3d'; el.textContent = '나 안 귀여워?'; doc.getElementById('emoteLayer').appendChild(el);
  UI._bubbles.push({ el, x: 0, y: 0, z: 0, cam: { nx: 0.92, ny: -0.94, nz: 0.2 }, t: 0, dur: 3 });
  UI.updateEmotes(0.05);
  const tr = el.style.transform || ''; const mt = tr.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
  const py = mt ? +mt[2] : NaN, px = mt ? +mt[1] : NaN;
  ok('updateEmotes 필드 — 하단(94% 높이)에 투영된 펫 말풍선을 52% 위로 클램프해 표시', el.style.visibility === 'visible' && isFinite(py) && py <= Hd2 * 0.52 + 1, { py, px, cap: +(Hd2 * 0.52).toFixed(1), tr: tr.slice(0, 80) });
  ok('updateEmotes 필드 — 말풍선 위끝이 18% 아래 (y - 40 ≥ 0.18H)', isFinite(py) && py - 40 >= Hd2 * 0.18 - 1, { top: py - 40, floor: +(Hd2 * 0.18).toFixed(1) });
  ok('updateEmotes 필드 — 화면 오른쪽 끝 92% → 중앙 밴드로 클램프', isFinite(px) && px <= Wd2 - Math.min(Wd2 * 0.40, 120 * 0.5 + 8) + 1, { px, cap: Wd2 - Math.min(Wd2 * 0.40, 68) });
  /* 던전도 같은 안전 구역 */
  UI._bubbles.length = 0; try { el.remove(); } catch (e) {}
  D.app.mode = 'dungeon';
  const el2 = doc.createElement('div'); el2.className = 'bubble3d'; el2.textContent = '여긴 못 들어와!'; doc.getElementById('emoteLayer').appendChild(el2);
  UI._bubbles.push({ el: el2, x: 0, y: 0, z: 0, cam: { nx: 0.92, ny: -0.94, nz: 0.2 }, t: 0, dur: 3 });
  UI.updateEmotes(0.05);
  const mt2 = (el2.style.transform || '').match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
  ok('updateEmotes 던전 — 같은 상단 중앙 안전 구역(top 18%~52%)', el2.style.visibility === 'visible' && mt2 && +mt2[2] <= Hd2 * 0.52 + 1 && +mt2[2] - 40 >= Hd2 * 0.18 - 1, mt2 && { x: +mt2[1], y: +mt2[2] });
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ [E-2] 말풍선 호출부 소스 계약 */
section('[E-2] 호출부 — 전역 동시 1개(최신 우선 교체) · 안전 구역 클램프 배선');
{
  ok('petland-v95.js UI.say — 새 말풍선 전 UI.clearWorldBubble() 로 이전 말풍선(요정·주민·펫·적) 교체',
    /if \(typeof UI\.clearWorldBubble === 'function'\) UI\.clearWorldBubble\(\);/.test(V95) &&
    /\/\* v172 병렬 5 \(#44612·#44622\): 월드 말풍선은 전역 동시 최대 1개/.test(V95));
  ok('petland-world.js W.fairySay — 요정 말풍선 전 UI.clearWorldBubble() 호출',
    /W\.fairySay = function\(text, force\)\{[\s\S]{0,600}if \(D\.UI && D\.UI\.clearWorldBubble\) D\.UI\.clearWorldBubble\(\);[\s\S]{0,200}const line = String\(text \|\| W\.fairyLine\(\)/.test(PW));
  ok('petland-world.js _fairySayTick — 요정 말풍선도 worldBubbleSafe 로 클램프(18%~52%)',
    /if \(D\.UI && typeof D\.UI\.worldBubbleSafe === 'function'\) \{ const _sf = D\.UI\.worldBubbleSafe\(_fx, _fy, Wd, Hd, 150, 34\); sx = _sf\.x; sy = _sf\.y; \}/.test(PW));
  ok('petland-v163-village-life.js showBubble — 주민 말풍선 전 clearWorldBubble() · updateBubblePos — worldBubbleSafe 클램프 · hideBubble API 공개',
    /showBubble\(walker, text\) \{[\s\S]{0,500}if \(D\.UI && typeof D\.UI\.clearWorldBubble === 'function'\) D\.UI\.clearWorldBubble\(\);/.test(VL) &&
    /var _sf = _U\.worldBubbleSafe\(_sx, _sy, w, h, \(bb\.el\.offsetWidth \|\| 150\), \(bb\.el\.offsetHeight \|\| 34\)\)/.test(VL) &&
    /hideBubble: hideBubble,/.test(VL));
  ok('petland-story-ai.js sayAt — 필드 티키타카 연속 대사도 clearWorldBubble 로 1개 유지',
    /function sayAt\(text, x, y, z, dur\)\{[\s\S]{0,500}if \(D\.app && D\.app\.mode === 'field' && typeof UI\.clearWorldBubble === 'function'\) UI\.clearWorldBubble\(\);/.test(SAI));
  ok('v92 updateEmotes — 필드·던전 _bmaxY = Hd*0.52 · _bminY = Hd*0.18 + _bh · 중앙 밴드 x 클램프',
    /const _worldMode = \(_bmode === 'field' \|\| _bmode === 'dungeon'\);/.test(V92) &&
    /const _bmaxY = _worldMode \? Hd \* 0\.52 : Hd \* 0\.80;/.test(V92) &&
    /let _bminY = \(_worldMode \? Hd \* 0\.18 : Hd \* 0\.10\) \+ _bh;/.test(V92) &&
    /if \(_worldMode\) \{ const _hx = Math\.min\(Wd \* 0\.40, _bwFull \* 0\.5 \+ 8\); sx = Math\.min\(Wd - _hx, Math\.max\(_hx, sx\)\); \}/.test(V92));
  ok('기존 말풍선 계약 보존 — bubbleAt alive 인자 · worldBubblesBlocked · AABB 6px 분리',
    /UI\.bubbleAt = function\(text, x, y, z, cam, dur, alive\)\{/.test(V92) && /sx \+ _hw > p\.left - 6 && sx - _hw < p\.right \+ 6/.test(V92) && /UI\.worldBubblesBlocked = function\(\)\{/.test(V92));
}

console.log('\n====================================================');
console.log('v172 60fps test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' - ' + f)); process.exit(1); }
console.log('ALL PASS ✔');
