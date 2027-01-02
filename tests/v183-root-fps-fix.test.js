/* v183 병렬 4 — 실측 배지 기반 루트 FPS 수술 검증
   [0] 문법 · 배선 — js/petland-v183-root-fps.js · petland-arcade.js · petland-v182-fps-hud.js · index.html · 번들 무접촉
   [1] CSS — 타일 트리오 배경 복구 · 튜토리얼 배너 1줄 · 계속하기 버튼 균형 (루트 37장 · blur/text-stroke/:has 0)
   [2] 2D 게임 뒤 본게임 3D 차단 — 정적 증명(frame arcade 분기 render 0 · updateArcade rush/survival 만 render)
   [3] RootFps 게이트 실동작 — match3/tileking/aqua/suika render 0 · 월드 update 0 · 모바일 아케이드 DPR 1.0 고정 · CPL_POP 안전구역 이동
   [4] CPL.FpsHud v183 — 2D 게임 dc0·tri0·sm0 · aqua 자체 렌더러 실측 · perfTier(W.arcadeDebug) t 표시
   [5] 몬스터 웨이브! 모바일 최적화 실동작 — svAdaptQuality no-op setPixelRatio 0 · mixer 10Hz · 적 상한 32 · 충격파 130ms · 데미지 숫자/DOM 예산
   실행: node tests/v183-root-fps-fix.test.js (순수 Node · Playwright/Chromium/스크린샷 미사용) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }

const MOD = read('js/petland-v183-root-fps.js');
const SARC = read('js/petland-arcade.js');
const HUD = read('js/petland-v182-fps-hud.js');
const HTML = read('index.html');
const CSS = read('arcade-play.css');
const SHELL = read('js/bundle-v170-shell.js');

/* ================================================================ [0] 문법 · 배선 */
section('[0] 문법 · 배선 — v183 루트 FPS 게이트 · index.html 1줄 · 번들 무접촉');
for (const f of ['js/petland-v183-root-fps.js', 'js/petland-arcade.js', 'js/petland-v182-fps-hud.js']) {
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e.stderr || e.message).slice(0, 220); }
  ok('node --check ' + f, okc, msg);
}
{
  const tag = 'js/petland-v183-root-fps.js?v=183';
  ok('index.html — v183 모듈 <script> 정확히 1줄 · </body> 앞 · v182 HUD 뒤',
    (HTML.split(tag).length - 1) === 1 && HTML.indexOf(tag) < HTML.indexOf('</body>') && HTML.indexOf('petland-v182-fps-hud.js') < HTML.indexOf(tag));
  /* v183 통합 릴리스 정규화: 캐시버스터 승격 완료(?v=182 → ?v=183) */
  ok('index.html — ?v=183 캐시버스터 승격 완료(통합 릴리스 · ?v=182 잔존 0)', /petland-v183-root-fps\.js\?v=183/.test(HTML) && !/petland-v183-root-fps\.js\?v=182/.test(HTML));
  const bundles = fs.readdirSync(P('js')).filter((f) => /^bundle-.*\.js$/.test(f));
  /* v183 통합 릴리스 정규화: 병렬 3(데미지 숫자)이 번들 4개를 정당 수정(v183 주석 포함) — 병렬 4 루트 FPS 마커 한정으로 검사 */
  ok('번들 11개 — v183 루트 FPS 수정 0 (root-fps 마커·RootFps·v183-root 0)', bundles.length === 11 && bundles.every((f) => !/v183-root|RootFps|__v183Root/.test(read('js/' + f))), bundles.length);
  ok('v183 모듈 — 타이머 0 · MutationObserver 0 · shadowBlur 0 · 저장/네트워크 0',
    !/setInterval|setTimeout|MutationObserver|shadowBlur|localStorage|fetch\(|XMLHttpRequest/.test(MOD));
}

/* ================================================================ [1] CSS */
section('[1] CSS — 타일 트리오 배경 복구 · 미션 배너 1줄 · 계속하기 버튼 균형');
{
  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  ok('루트 CSS 37장 유지(신규 CSS 파일 0 — arcade-play.css 에 추가)', cssFiles.length === 37, cssFiles.length);
  const at = CSS.lastIndexOf('/* ================================================================ v183 병렬 4');
  ok('arcade-play.css — v183 블록 존재(파일 끝)', at > 0 && CSS.length - at < 9000, CSS.length - at);
  const block = CSS.slice(at);
  ok('v183 CSS — :has( · blur( · text-stroke 0 (게이트 계약)', !/:has\(/.test(block) && !/blur\(/.test(block) && !/text-stroke/.test(block));
  ok('타일 트리오 배경 복구 — tileking-bg.jpg + 챕터 틴트 + mg-exclusive 고특이도(v153 스킨 단색을 이김)',
    /\[data-game="tileking"\] #tileHud#tileHud#tileHud \.v96-screen/.test(block) && /url\('assets\/minigames\/tileking-bg\.jpg\?v=37'\)/.test(block) && /--tk-tint-a/.test(block) && /background-size: cover, cover/.test(block));
  ok('타일 보드(.v96-stage) — 반투명 웜크림 매트 복원(뒤 일러스트 비침)', /\[data-game="tileking"\] #tileHud#tileHud#tileHud \.v96-stage/.test(block) && /rgba\(255, 245, 228, \.80\)/.test(block));
  ok('44728 미션(튜토리얼) 배너 — width:max-content + max-width 100vw-16px (5줄 깨짐 → 1줄)', /\.v163-jp-mission[\s\S]{0,220}width: max-content !important/.test(block) && /max-width: calc\(100vw - 16px\) !important/.test(block));
  ok('44744 계속하기(.v59m-go) — 46px · 얇은 1px 립 · font 14.5px (v172 48px+4px 립+18px 그림자 대체)',
    /#arcadePause#arcadePause#arcadePause#arcadePause\.v59m > button\.v59m-go \{[\s\S]{0,400}height: 46px !important/.test(block) &&
    /box-shadow: inset 0 1px 0 rgba\(255, 255, 255, \.40\), 0 1px 0 rgba\(138, 100, 32, \.78\) !important/.test(block) &&
    /font: 900 14\.5px\/1 'Jalnan', sans-serif !important/.test(block) && !/0 4px 0 var\(--v172m-edge\)/.test(block));
  ok('계속하기 — 골드 톤 유지(포인트) · 가로 낮은 화면 42px 축소 규칙', /linear-gradient\(180deg, #F8DC86 0%, #E6B954 100%\)/.test(block) && /@media \(max-height: 460px\)[\s\S]{0,260}height: 42px !important/.test(block));
}

/* ================================================================ [2] 2D 게임 뒤 본게임 3D 차단 — 정적 증명 */
section('[2] 2D 게임 뒤 본게임 3D 차단 — frame arcade 분기 render 0 · updateArcade 는 rush·survival 만');
{
  const FR = read('js/bundle-minigames-v92-151.js');
  const fa = FR.indexOf("  if (app.mode === 'arcade') {");
  const fb = FR.indexOf('/* ------------------------------------------------------------------ 로딩 & 부트 */', fa);
  const arcBranch = FR.slice(fa, fb);
  ok('frame() arcade 분기 — renderer.render( 0회 · updateArcade + updateArcadeUI + updateEmotes 만',
    fa > 0 && fb > fa && !/renderer\.render\(/.test(arcBranch) && /W\.updateArcade\(dt, \{ x: ix, z: iz \}\)/.test(arcBranch));
  ok('frame() 상단 — 2D/아쿠아(isMainWorldPaused)면 본게임·타이틀 분기 진입 전 return',
    /if \(app\.mode !== 'arcade' && window\.CPL && window\.CPL\.ActiveMode && window\.CPL\.ActiveMode\.isMainWorldPaused && window\.CPL\.ActiveMode\.isMainWorldPaused\(\)\) return;/.test(FR));
  const ua = SARC.indexOf('W.updateArcade = function(dt, input){');
  const ub = SARC.indexOf('W.arcadeHud = function', ua);
  const seg = SARC.slice(ua, ub);
  const rlines = seg.match(/[^\n]*renderer\.render\([^\n]*/g) || [];
  ok('updateArcade — renderer.render 는 정확히 2곳(rush·survival) 뿐', rlines.length === 2 && /AR\.active === 'rush'/.test(rlines[0]) && /AR\.active === 'survival'/.test(rlines[1]), rlines.length);
  ok('updateArcade — match3·tileking·suika·mole·petdoku 분기에는 renderer.render 0',
    /else if \(AR\.active === 'match3'\) \{ AR\.t \+= dt; if \(W\.updateMatch3\) W\.updateMatch3\(dt\); \}/.test(seg) &&
    /else if \(AR\.active === 'suika'\) \{ AR\.t \+= dt; if \(W\.updateSuika\) W\.updateSuika\(dt\); \}/.test(seg) &&
    !/(match3|tileking|suika|mole|petdoku)[^\n]*renderer\.render/.test(seg));
  ok('ActiveMode — TWO_D=[match3,tileking] · isMainWorldPaused = 2D + aqua', /var TWO_D = \['match3', 'tileking'\];/.test(SHELL) && /function isMainWorldPaused\(\) \{ return is3DPaused\(\) \|\| S\.mode === 'aqua'; \}/.test(SHELL));
  ok('미니게임 배타(v181) — 2D·aqua 는 #scene 캔버스까지 숨김', /var CANVAS_HIDE = \['match3', 'tileking', 'aqua'\];/.test(read('js/petland-v181-minigame-exclusive.js')));
}

/* ================================================================ [3] RootFps 게이트 실동작 */
section('[3] RootFps 게이트 실동작 — 2D 중 render 0 · 월드 update 0 · DPR 1.0 고정 · 타일 POP 안전구역');
{
  const calls = { render: 0, orig: 0, origPr: 0, world: 0 };
  const renderer = {
    _pr: 1.0, info: { render: { calls: 0, triangles: 0 } },
    render() { calls.render++; },
    setPixelRatio(v) { calls.origPr++; this._pr = +v; }, getPixelRatio() { return this._pr; }
  };
  const W = { isMobile: true, renderer, arcade: { active: null },
    updateField() { calls.world++; }, updateTitle() { calls.world++; }, updateCafe() { calls.world++; },
    updateArena() { calls.world++; }, updateArenaCrowd() { calls.world++; }, updateDungeon() { calls.world++; } };
  const doc = { addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
    createElement() { return { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }; }, head: null, body: null };
  const win = { document: doc, performance: { now: () => 1000 }, addEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, CPL: { W } };
  win.window = win; win.self = win;
  const ctx = vm.createContext(win);
  vm.runInContext(SHELL, ctx, { filename: 'bundle-v170-shell.js' });
  vm.runInContext(MOD, ctx, { filename: 'petland-v183-root-fps.js' });
  const AM = win.CPL.ActiveMode, RF = win.CPL.RootFps;
  ok('모듈 로드 — CPL.RootFps · render/dpr/world 래퍼 장착 · W 노출', !!RF && RF.VERSION === 183 && RF.state().renderWrapped === 1 && RF.state().dprWrapped === 1 && RF.state().worldWrapped === 6, RF && RF.state());
  const rr = W.renderer;

  AM.set('match3'); W.arcade.active = 'match3'; RF._resetCounters();
  rr.render({}, {}); rr.render({}, {});
  W.updateField(0.016); W.updateTitle(0.016); W.updateCafe(0.016); W.updateArena(0.016); W.updateArenaCrowd(0.016); W.updateDungeon(0.016);
  let st = RF.state();
  ok('match3 활성 — renderer.render 2회 호출 → 실제 렌더 0(blocked3d 2) · 월드 update 6회 → 0(blockedWorld 6)',
    calls.render === 0 && st.blocked3d === 2 && st.blockedWorld === 6 && st.allowedRender === 0 && calls.world === 0, { calls, st: { b3: st.blocked3d, bw: st.blockedWorld } });
  ok('is2DActive() === true', RF.is2DActive() === true);

  AM.set('tileking'); W.arcade.active = 'tileking'; RF._resetCounters();
  rr.render({}, {}); W.updateField(0.016);
  ok('tileking 활성 — render 0 · updateField 0', calls.render === 0 && RF.state().blocked3d === 1 && calls.world === 0);
  ok('is2DActive() === true (tileking)', RF.is2DActive() === true);

  AM.set('aqua'); W.arcade.active = 'aqua'; RF._resetCounters();
  rr.render({}, {});
  ok('aqua 활성(자체 렌더러) — 본게임 renderer.render 0 유지(blocked3d 1)', calls.render === 0 && RF.state().blocked3d === 1 && RF.is2DActive() === true);

  AM.set('arcade'); W.arcade.active = 'suika'; RF._resetCounters();
  rr.render({}, {});
  ok('suika(ActiveMode=arcade) — W.arcade.active 기준 차단(blocked3d 1)', calls.render === 0 && RF.state().blocked3d === 1);

  AM.set('rush'); W.arcade.active = 'rush'; RF._resetCounters();
  rr.render({}, {}); rr.render({}, {});
  ok('rush 활성 — 렌더 허용(allowedRender 2 · 실제 2회)', calls.render === 2 && RF.state().allowedRender === 2 && RF.state().blocked3d === 0);

  AM.set('survival'); W.arcade.active = 'survival'; RF._resetCounters();
  rr.render({}, {});
  ok('survival 활성 — 렌더 허용(allowedRender 1)', calls.render === 3 && RF.state().allowedRender === 1);

  AM.set('field'); W.arcade.active = null; RF._resetCounters();
  rr.render({}, {}); W.updateField(0.016);
  ok('field 복귀 — 렌더·월드 update 정상 통과(원복 100%)', calls.render === 4 && RF.state().allowedRender === 1 && RF.state().blockedWorld === 0 && RF.is2DActive() === false);

  /* DPR 래퍼 — 모바일 아케이드(rush·survival) 1.0 고정 · 같은 값 no-op */
  AM.set('survival'); W.arcade.active = 'survival';
  const before = { orig: calls.origPr, pr: rr.getPixelRatio() };
  RF._resetCounters();
  rr.setPixelRatio(0.85);   /* 저사양 DRS 가 내려도 */
  const afterLow = rr.getPixelRatio();
  rr.setPixelRatio(1.0);    /* 이미 1.0 → no-op */
  rr.setPixelRatio(1.5);    /* 올리려 해도 */
  st = RF.state();
  ok('모바일 survival DPR — 0.85/1.5 요청 무시하고 1.0 고정(dprBlocked 2) · 1.0 중복 요청은 no-op(원본 호출 0)',
    afterLow === 1.0 && rr.getPixelRatio() === 1.0 && st.dprBlocked === 2 && st.dprNoop === 3 && calls.origPr === before.orig, { afterLow, pr: rr.getPixelRatio(), st: { db: st.dprBlocked, dn: st.dprNoop }, origDelta: calls.origPr - before.orig });
  AM.set('survival'); W.arcade.active = 'rush';
  rr.setPixelRatio(0.9);
  ok('모바일 rush DPR — 1.0 고정 동일', rr.getPixelRatio() === 1.0);
  AM.set('field'); W.arcade.active = null; W.isMobile = false;
  rr.setPixelRatio(1.5);
  ok('데스크톱/필드 — setPixelRatio 정상 적용(1.5)', rr.getPixelRatio() === 1.5);

  /* CPL_POP — 타일 트리오 '획득!' 을 보드 위 상단 안전 구역으로 */
  const boardRect = { top: 232, left: 0, width: 412, height: 600, bottom: 832, right: 412 };
  win.document.querySelector = (sel) => (String(sel).indexOf('#tileHud') >= 0 ? { getBoundingClientRect() { return boardRect; } } : null);
  let lastPop = null;
  win.CPL_POP = { show(text, sub, kind, x, y) { lastPop = { text, sub, kind, x, y }; } };   /* petland-pop-text.js 가 나중에 로드되는 경로 재현 */
  AM.set('tileking'); W.arcade.active = 'tileking';
  win.CPL_POP.show('획득!', '가구 설계도 조각 +1', 'combo', 206, 232 + 600 * 0.36);
  const movedY = lastPop && lastPop.y;
  ok('타일 트리오 POP — 보드 정중앙(y=448) → 보드 상단 위 안전 구역(y=198 = top 232 − 34) · x 유지',
    movedY === 198 && lastPop.x === 206 && RF.state().popMoved === 1, lastPop);
  AM.set('survival'); W.arcade.active = 'survival';
  win.CPL_POP.show('클리어!', '웨이브 1', 'crit', 206, 400);
  ok('다른 게임 POP — 위치 그대로(y=400 무변경)', lastPop.y === 400 && RF.state().popMoved === 1, lastPop);
}

/* ================================================================ [4] CPL.FpsHud v183 */
section('[4] CPL.FpsHud v183 — 2D 게임 dc0·tri0·sm0 · aqua 실측 · perfTier(W.arcadeDebug) 표시');
{
  const THREE = require(P('lib/three.min.js'));
  const scene2D = new THREE.Group();
  const mkSkin = () => { const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); sm.bind(new THREE.Skeleton([new THREE.Bone()])); return sm; };
  for (let i = 0; i < 4; i++) scene2D.add(mkSkin());
  const svScene = new THREE.Group(); svScene.add(mkSkin()); svScene.add(mkSkin());
  const created = [];
  const doc = { readyState: 'complete', body: { appendChild(c) { created.push(c); return c; } }, documentElement: { appendChild() {} },
    createElement() { return { id: '', style: {}, textContent: '', setAttribute() { return ''; }, getBoundingClientRect() { return { left: 100, right: 300, top: 880, bottom: 894, width: 200, height: 14 }; } }; },
    getElementById() { return null; }, addEventListener() {} };
  let tierNow = 1;
  const W = { isMobile: true, renderer: { info: { render: { calls: 596, triangles: 518400 } }, getPixelRatio() { return 1.0; } },
    arcade: { active: 'tileking' }, field: { scene: scene2D } };
  const win = { document: doc, navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-G991N) Mobile Safari/537.36' }, matchMedia: () => ({ matches: true }),
    performance: { now: () => 1000 }, addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, devicePixelRatio: 2.625,
    CPL: { W, V108: { aqua3D: { renderInfo: { calls: 40, tris: 12345, dpr: 1 } } } } };
  W.arcadeDebug = { v182: { tier() { return tierNow; } }, v127: {} };
  win.window = win; win.self = win;
  const ctx = vm.createContext(win);
  vm.runInContext(HUD, ctx, { filename: 'petland-v182-fps-hud.js' });
  const H = win.CPL.FpsHud;
  ok('v182 HUD 모듈 정상 로드(계약 유지)', !!H && H.version === 182 && H.state().started === true);

  H._internals.sample(10000);
  let ts = 10000;
  for (let k = 0; k < 8; k++) { ts += 16.7; H._internals.sample(ts); }
  let txt = H.text();
  ok('타일 트리오(2D) — renderer.info 잔존값(dc596·tri518.4k) 무시 → dc0 · tri0 · sm0 · dpr1.0 · t1  ["' + txt + '"]',
    /^60fps · 17ms · dc0 · tri0 · sm0 · dpr1\.0 · t1$/.test(txt), txt);
  ok('2D에서 field.scene(128 스킨) 을 세지 않음 — countSkinned 0 · resolveScene null', H._internals.countSkinned() === 0 && H._internals.resolveScene() === null);
  ok('perfTier — W.arcadeDebug.v182.tier() 를 읽는다(v182 는 CPL.arcadeDebug 만 읽어 t0 고정)', H._internals.perfTier() === 1);

  tierNow = 2;
  W.arcade.active = 'survival'; W.arcade.sv = { scene: svScene };
  H.refresh(); txt = H.text();
  ok('몬스터 웨이브! — 살아있는 renderer.info(dc596·tri518.4k) + sv.scene 스킨 2 · t2 표시  ["' + txt + '"]',
    /dc596 · tri518\.4k · sm2 · dpr1\.0 · t2$/.test(txt), txt);

  W.arcade.active = 'aqua'; H.refresh(); txt = H.text();
  ok('오션 먹방!(자체 렌더러) — V108.aqua3D.renderInfo 실측 dc40 · tri12.3k · sm0 · dpr1.0  ["' + txt + '"]',
    /dc40 · tri12\.3k · sm0 · dpr1\.0 · t2$/.test(txt), txt);

  W.arcade.active = 'rush'; W.arcade.rush = { scene: svScene }; H.refresh(); txt = H.text();
  ok('팡팡 러시! — 본게임 renderer 실측 유지(dc596 · sm2)', /dc596 · tri518\.4k · sm2 · dpr1\.0 · t2$/.test(txt), txt);
}

/* ================================================================ [5] 몬스터 웨이브! 모바일 최적화 */
section('[5] 몬스터 웨이브! 모바일 최적화 — 전→후 실동작 + 정적 계약');
{
  /* (a) svAdaptQuality — 모바일 DPR 1.0 계약에서 setPixelRatio 호출 0 (캔버스 버퍼 재할당 0) */
  const q0 = SARC.indexOf('function svAdaptQuality(dt, S){');
  const q1 = SARC.indexOf('/* v59(?v=59): 달리며 자동 공격 무끊김', q0);
  ok('svAdaptQuality 추출', q0 > 0 && q1 > q0);
  function mkAdapt(curPr) {
    const rec = { pr: [], now: 1000 };
    const W = { quality: 'mid', particleScale: 1, renderer: { setPixelRatio(v) { rec.pr.push(+v); }, getPixelRatio() { return curPr; } } };
    const fn = new Function('W', 'performance', 'svLowSpec', 'SV_LOW_DPR_FLOOR', 'SV_SAFE_MIN_DPR', 'RUSH_V179_SV_DOWN_GAP_MS',
      SARC.slice(q0, q1) + '\nreturn svAdaptQuality;')(W, { now: () => rec.now }, () => false, 0.45, 1.15, 700);
    return { fn, rec };
  }
  {
    const a = mkAdapt(1.0);
    const S = { _basePr: 1.0, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _aliveCount: 20 };
    for (let i = 0; i < 60; i++) { a.rec.now += 33; a.fn(0.033, S); }
    ok('모바일(low·기본 DPR 1.0) 33ms 60프레임 — _qMul 은 하강(0.86→)하지만 setPixelRatio 호출 0 (전: 하강마다 1.0 재설정)',
      S._qMul < 1 && a.rec.pr.length === 0, { pr: a.rec.pr.length, mul: S._qMul });
  }
  {
    const a = mkAdapt(1.5);
    const S = { _basePr: 1.5, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _aliveCount: 20 };
    for (let i = 0; i < 20; i++) { a.rec.now += 50; a.fn(0.05, S); }   /* 비저사양 eval 기준 avg > 46ms */
    ok('데스크톱(mid·기본 DPR 1.5) — 하강 시 실제 값이 바뀔 때만(pr 1.29 < 1.5) setPixelRatio 호출',
      a.rec.pr.length >= 1 && a.rec.pr[0] < 1.5 && a.rec.pr[0] >= 1.15, a.rec.pr);
  }
  ok('기존 계약 보존 — pr 하한식·하향 간격식 그대로', /const pr = Math\.max\(Math\.min\(S\._basePr, SV_SAFE_MIN_DPR\), S\._basePr \* mul\);/.test(SARC) && /const canDown = !\(S\._qDownAt > 0\) \|\| \(now - S\._qDownAt\) >= RUSH_V179_SV_DOWN_GAP_MS;/.test(SARC));

  /* (b) sv183MobMixerStep · sv183MobileCap 실동작 */
  const mm0 = SARC.indexOf('function sv183MobMixerStep(S, _lowM){');
  const mm1 = SARC.indexOf('let _svScr = null;', mm0);
  const mkMixer = (mobile) => new Function('rush182Mobile', 'SV_V183_MOBILE_MIXER_STEP', 'SV_V183_MOBILE_ENEMY_CAP', 'RUSH_V182_ENEMY_ANIM_STEP',
    SARC.slice(SARC.indexOf('function sv183MobileCap(S){'), SARC.indexOf('function rush182Mobile(){')) +
    SARC.slice(mm0, mm1) + '\nreturn { sv183MobMixerStep, sv183MobileCap };')(() => mobile, 0.1, 32, 0.1);
  const mob = mkMixer(true), desk = mkMixer(false);
  ok('sv183MobMixerStep — 모바일 0.1s(10Hz) 통일 · 데스크톱은 기존 혼잡 상한(26↑ 0.033 / 40↑ 0.05 / 평시 0=매프레임)',
    mob.sv183MobMixerStep({ _aliveCount: 12 }, false) === 0.1 && mob.sv183MobMixerStep({ _aliveCount: 40 }, true) === 0.1 &&
    desk.sv183MobMixerStep({ _aliveCount: 30 }, false) === 0.033 && desk.sv183MobMixerStep({ _aliveCount: 45 }, false) === 0.05 && desk.sv183MobMixerStep({ _aliveCount: 20 }, false) === 0);
  ok('sv183MobileCap — 모바일 적 상한 32(58→32) · 데스크톱 58 유지', mob.sv183MobileCap({ enemyCap: 58 }) === 32 && desk.sv183MobileCap({ enemyCap: 58 }) === 58);
  ok('배선 — svSpawnEnemy 가 sv183MobileCap(S) 사용 · svUpdateModels 가 sv183MobMixerStep(S, _lowM) 사용 · dying mixer 도 모바일 10Hz',
    /S\.enemies\.length < sv183MobileCap\(S\)/.test(SARC) && /const _mi = sv183MobMixerStep\(S, _lowM\);/.test(SARC) && /p\._dieAcc = \(p\._dieAcc \|\| 0\) \+ dt; if \(p\._dieAcc >= SV_V183_MOBILE_MIXER_STEP\)/.test(SARC));
  ok('기존 상수 계약 유지 — S.enemyCap = 58 줄 그대로(테스트 계약) · 모바일 먼 적 25m', /S\.enemyCap = 58; S\.enemyMesh = null; S\.enemyEyes = null;/.test(SARC) && /SV_V183_MOBILE_FAR2 = 625/.test(SARC));

  /* (c) mixer.update 호출 수 전→후 (44742 초반: 적 12 · 600프레임 dt=1/60) */
  {
    const alive = 12, N = 600, dt = 1 / 60;
    let oldCalls = 0, newCalls = 0;
    const acc = new Array(alive).fill(0);
    for (let f = 0; f < N; f++) {
      for (let i = 0; i < alive; i++) {
        oldCalls++;                                         /* 구: 26마리 이하 → 매 프레임 mixer.update(dt) */
        acc[i] += dt; if (acc[i] >= mob.sv183MobMixerStep({ _aliveCount: alive }, false)) { acc[i] = 0; newCalls++; }   /* 신: 0.1s 누적 시 */
      }
    }
    ok('믹서 갱신 횟수 전→후 — 적 12 · 600프레임: ' + oldCalls + '회 → ' + newCalls + '회 (−' + Math.round((1 - newCalls / oldCalls) * 100) + '%)', newCalls <= oldCalls / 5 && newCalls > 0, { oldCalls, newCalls });
  }

  /* (d) svShock144 — 모바일 130ms 간격(V.shockwave 신규 BufferGeometry+ShaderMaterial 생성 억제) */
  {
    const s0 = SARC.indexOf('function svShock144(S, x, z, o){');
    const s1 = SARC.indexOf('/* ================================================================ v164 — 몬스터 웨이브! 잔여 2D 스프라이트', s0);
    const mkShock = (mobile) => {
      const c = { shocks: 0, bursts: 0, now: 1000 };
      const D = { V144VFX: { shockwave() { c.shocks++; return {}; } } };
      const fn = new Function('D', 'svLowSpec', 'rush182Mobile', 'SV_V183_SHOCK_GAP_MS', 'arcadeLpBurst', 'performance',
        SARC.slice(s0, s1) + '\nreturn svShock144;')(D, () => true, () => mobile, 130, () => { c.bursts++; }, { now: () => c.now });
      return { fn, c };
    };
    const S1 = { scene: {}, fx: { burst() {} } };
    {
      const m = mkShock(true); m.fn(S1, 0, 0, {}); m.c.now += 95; m.fn(S1, 0, 0, {}); const after95 = m.c.shocks; m.c.now += 40; m.fn(S1, 0, 0, {});
      ok('모바일 충격파 간격 130ms — 0ms 1회 · 95ms 차단(구 90ms 통과분) · 135ms 통과', after95 === 1 && m.c.shocks === 2, m.c);
    }
    {
      const S2 = { scene: {}, fx: { burst() {} } };
      const d = mkShock(false); d.fn(S2, 0, 0, {}); d.c.now += 95; d.fn(S2, 0, 0, {});
      ok('데스크톱 충격파 간격 90ms 유지', d.c.shocks === 2, d.c);
    }
  }

  /* (e) 44742 나머지 — 데미지 숫자 DOM·Sakuga 예산 · 시작 시 perfTier 리셋 */
  ok('svDamageEnemy 모바일 예산 — 치명타 프레임당 1개 · 일반 140ms · Sakuga 130ms (전 3/90/65)', /const _mob183 = rush182Mobile\(\);/.test(SARC) && /_domOk = \(S\._dmgDomN \|\| 0\) < \(_mob183 \? 1 : 3\)/.test(SARC) && />= \(_mob183 \? 140 : 90\)/.test(SARC) && />= \(_mob183 \? 130 : 65\)/.test(SARC));
  ok('svUpdateAuraVisual — 별가루 color setHex 캐시(불변 시 setHex 0)', /if \(sp\._v183c !== _ch\) \{ sp\._v183c = _ch; sp\.material\.color\.setHex\(_ch\); \}/.test(SARC));
  ok('startSurvival — 새 판 perfTier t0 리셋(rush182ResetPerf) + 모바일 DPR 1.0 하한/상한 계약', /try \{ rush182ResetPerf\(\); S\._qPr = 0; S\._v183ShockT = 0; if \(rush182Mobile\(\)\) \{ W\.arcadeMinDpr = RUSH_V182_MOBILE_DPR; W\.arcadeMaxDpr = RUSH_V182_MOBILE_DPR; \} \} catch \(e\) \{\}/.test(SARC));
  ok('v182-real-60fps 계약 보존 — updateSurvival dt 0.05 클램프 2곳 · S._hitSeq · _lowM 줄 그대로',
    /if \(!\(dt > 0\)\) dt = 0; else if \(dt > 0\.05\) dt = 0\.05;\n  const rdt = dt;/.test(SARC) && /S\._hitSeq = \(S\._hitSeq \|\| 0\) \+ 1; e\._hitSeq = S\._hitSeq;/.test(SARC) && /const _lowM = svLowSpec\(S\);/.test(SARC));
}

console.log('\n==============================================================');
console.log('  v183-root-fps-fix — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('==============================================================');
if (FAIL) { console.log(FAILS.join('\n')); process.exit(1); }
