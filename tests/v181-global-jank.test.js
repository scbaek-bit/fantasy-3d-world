/* v181 병렬 3 — #72462 "#72473 전 게임 공통 끊김" · #72484 "미니게임이 메인" — 전 게임 공통 메인스레드 범인 색출 & 압살
   실행: node tests/v181-global-jank.test.js  (Node + jsdom + vm · Chromium/Playwright/스샷 0)
   [0] 문법 — 신규 1 + 수정 10 파일 node --check
   [1] 전수 감사 (전 → 후) — MutationObserver(21) · body 전역 subtree(4) 필터/배치 · setInterval(54) 고빈도 가드 ·
       CSS :has(294/187/157) · shadowBlur(37) FX 가드 · D.save(169) 1200ms 디바운스 · 숨은 rAF/arcade 분기
   [2] VM 실동작 — CPL.ActiveMode + CPL.MinigameExclusive: 미니게임 5종 진입 → 본게임 레이어 display:none ·
       2D·아쿠아는 #scene 까지 숨김(rush·survival 은 캔버스 유지) · 본게임 보조 루프 0건 · 종료 후 100% 원복 · 예외 안전
   [3] 배선 — index.html 로드 1줄 · 패치 마커 */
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

const MX_PATH = 'js/petland-v181-minigame-exclusive.js';
const MX_SRC = read(MX_PATH);
const SHELL = read('js/bundle-v170-shell.js');
const V96 = read('js/bundle-v96-mega.js');
const HUB = read('js/bundle-v98-101-hub.js');
const H125 = read('js/bundle-v114-125-hud.js');
const SYS = read('js/bundle-v105-168-systems.js');
const FX = read('js/bundle-v134-163-fx.js');
const DATA = read('js/petland-data.js');
const QT = read('js/petland-v173-quest-tame.js');
const ECON = read('js/petland-v175-econ-loop.js');
const AUI = read('js/petland-arcade-ui.js');
const WORLD = read('js/petland-world.js');
const HTML = read('index.html');
const MOD_FILES = [MX_PATH, 'js/petland-data.js', 'js/petland-world.js', 'js/petland-arcade-ui.js', 'js/petland-v173-quest-tame.js',
  'js/petland-v175-econ-loop.js', 'js/bundle-v96-mega.js', 'js/bundle-v98-101-hub.js', 'js/bundle-v114-125-hud.js',
  'js/bundle-v105-168-systems.js', 'js/bundle-v134-163-fx.js'];

/* ================================================================ [0] 문법 */
section('[0] 문법 — 신규 1 + 수정 10 파일');
for (const f of MOD_FILES) {
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
  catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
  ok('node --check ' + f, okc, msg);
}
ok('신규 모듈 존재 · 저장/네트워크 호출 0', fs.existsSync(P(MX_PATH)) && MX_SRC.length > 3000 && !/localStorage|sessionStorage|fetch\(|XMLHttpRequest|\.save\(/.test(MX_SRC));

/* ================================================================ [1] 전수 감사 (전 → 후) */
section('[1] 전수 감사 — 전 → 후 수치 (전: v180 f72146e)');
{
  const jsFiles = fs.readdirSync(P('js')).filter((n) => n.endsWith('.js')).map((n) => 'js/' + n);
  const cssFiles = fs.readdirSync(ROOT).filter((n) => n.endsWith('.css'));
  const count = (re, files) => files.reduce((a, f) => a + ((read(f).match(re) || []).length), 0);

  /* [1-1] MutationObserver — 총량 21 유지(삭제 대신 관련성 필터·배치) */
  const moTotal = count(/new\s+(?:[A-Za-z0-9_.]+\s*\.\s*)?MutationObserver\s*\(/g, jsFiles);
  ok('MutationObserver 생성자 21개 유지(전 21 → 후 21 · 제거 대신 필터/배치)', moTotal === 21, moTotal);
  ok('body 전역 subtree 관찰자 4개 — 전부 v181 가드 보유', (HUB.match(/v181 병렬 3/g) || []).length >= 3 && (H125.match(/v181 병렬 3/g) || []).length >= 2);
  ok('[548] body class 감시 — 지울 말풍선·이모트 0이면 anyModalOpen 전체 querySelector 0',
    /if \(!\(\(UI\._bubbles && UI\._bubbles\.length\) \|\| \(UI\._emotes && UI\._emotes\.length\)\)\) return; if \(anyModalOpen\(\)\) clearBubbles\(\);/.test(HUB));
  ok('[694] body childList 감시 — 상점·교환소 관련 mutation 만 decorateItems(관련 없으면 0 scan)',
    /t\.closest\('#shopBody'\) \|\| t\.closest\('#shopModal'\) \|\| t\.closest\('#v96ExchangeModal'\)/.test(HUB) && /if \(!rel\) return;\n      if \(\$\('#v96ExchangeModal'\)\) decorateItems/.test(HUB));
  ok('[699] 결과 카드 감시 — #arcadeResult 밖 mutation 즉시 무시(res.contains)', /if \(t === res \|\| \(t && res\.contains && res\.contains\(t\)\)\) \{ rel = true; break; \}/.test(HUB) && /if \(!rel\) return;/.test(HUB));
  ok('[v121-ui] 추가 노드 스캔 — 80ms 배치 + 연결 노드만(matches+querySelectorAll 즉시 호출 0)', /_qt = setTimeout\(flushScan, 80\)/.test(H125) && /if \(nd && nd\.isConnected\) scan\(nd\)/.test(H125) && /_q\.length < 256/.test(H125));

  /* [1-2] setInterval — 54 유지(신규 0) · 고빈도(≤350ms) 전수 가드 */
  const ivTotal = count(/\bsetInterval\s*\(/g, jsFiles);
  /* v184 병렬 1: :has() 박멸 상태 미러 250ms 체크 1개 추가(54→55) · document.hidden 스킵 가드 보유 */
  ok('setInterval 55개 — 전 54 + v184 상태 미러 1개(250ms · document.hidden 스킵 가드)', ivTotal === 55 && /if \(dd && dd\.hidden\)/.test(read('js/petland-v184-no-has.js')), ivTotal);
  ok('[120ms] 러시 콤보 배지 — rush 활성일 때만 DOM(그 외 조회·생성·토글 0)',
    /if \(!AR \|\| AR\.active !== 'rush'\) \{\n      if \(_rcbShown\)/.test(V96) && /if \(on !== _rcbShown\) \{ _rcbShown = on; b\.classList\.toggle\('on', on\); \}/.test(V96));
  ok('[300ms] 받아치기 바 — 카페 전용(필드·미니게임에서 전체 문서 querySelector 0)',
    /if \(mode !== 'cafe'\) \{ if \(_retMode !== null \|\| _retShown\) \{ _retMode = null; _retBufferReset\(\); \} return; \}/.test(V96) && /if \(tx !== _retBuffTxt\) \{ _retBuffTxt = tx; el\.textContent = tx; \}/.test(V96));
  ok('[350ms] V125 스킬 버튼 동기화 — arcade·title 조기 반환', /_md === 'arcade' \|\| _md === 'title'\) return; \} catch \(e\) \{\}\n    syncSkillBtn\(false\);/.test(H125));
  ok('[350ms] V169 스킬 아이콘 동기화 — arcade·title 조기 반환', /_md === 'arcade' \|\| _md === 'title'\) return; \} catch \(e\) \{\}\n    sync\(false\);/.test(FX));
  ok('[300ms] v101Radial 폴링 — field·dungeon 에서만 조회', /if \(_md !== 'field' && _md !== 'dungeon'\) return;/.test(SYS));
  ok('[350ms] QuestTame 틱 — 미니게임 배타 모드 스킵(MX.isOn → skipped)', /root\.CPL\.MinigameExclusive;\n    if \(_MX && typeof _MX\.isOn === 'function' && _MX\.isOn\(\)\) \{ _stat\('skipped'\); return; \}/.test(QT));
  ok('[400ms] EconLoop 틱 — 미니게임 배타 모드 스킵(아쿠아 패널 예외)', /_MX\.isOn\(\) && !\(_AR && _AR\.active === 'aqua'\)\) \{ stats\.skipped = \(stats\.skipped \|\| 0\) \+ 1; return stats\.ticks; \}/.test(ECON));

  /* [1-3] CSS :has() — 총량 불변(신규 0) · 배타 모드는 body.class(hide 36 ID) 로 대체 */
  const hasTotal = count(/:has\(/g, cssFiles);
  const bodyHas = count(/body\s*:has\(/g, cssFiles);
  /* v184 병렬 1: 활성 :has() 294(주석 8 포함) → 0 박멸 · body.v184-h-* 상태 클래스 미러로 1:1 치환 */
  ok('CSS :has( 0 · body:has( 0 — v184 병렬 1 전량 박멸(294→0) · 주석 잔존 0', hasTotal === 0 && bodyHas === 0, { hasTotal, bodyHas });
  ok('배타 모드 hide 규칙은 :has 없이 body.mg-exclusive class 로만(모듈 내 :has 0 · hide ID ≥ 30)',
    !/:has\(/.test(MX_SRC) && (MX_SRC.match(/'[a-zA-Z0-9]+'/g) || []).length > 50 && /'hudTL', 'hudTR', 'hudBottom', 'heroHud', 'actionCluster'/.test(MX_SRC) && /'flMini', 'flPop'/.test(MX_SRC));
  ok('러시·서바이벌 캔버스 공유 — CANVAS_HIDE = match3·tileking·aqua 만', /var CANVAS_HIDE = \['match3', 'tileking', 'aqua'\];/.test(MX_SRC));

  /* [1-4] shadowBlur — 총량 37 불변 · FX 오버레이(파티클·글자) 모바일/저사양 가드 */
  const sbTotal = count(/shadowBlur\s*=/g, jsFiles);
  ok('shadowBlur 대입 37 유지(전 37 → 후 37 · 신규 0)', sbTotal === 37, sbTotal);
  ok('[FX] 파티클 shadowBlur(14) — 저사양·모바일 OFF(_fxGlow)', /const _fxGlow = !lowFxMode\(\) && !\(W && W\.isMobile\);/.test(V96) && /if \(_fxGlow\) \{ ctx\.shadowColor = p\.color; ctx\.shadowBlur = 14; \}/.test(V96));
  ok('[FX] 팝업 글씨 글자별 shadowBlur — 저사양·모바일 OFF(외곽선 strokeText 유지)', /if \(_fxGlow\) \{ ctx\.shadowColor = 'rgba\(10,12,8,\.42\)'; ctx\.shadowBlur = Math\.max\(3, _fs \* 0\.16\);/.test(V96) && /if \(_fxGlow\) \{ ctx\.shadowColor = 'transparent'; ctx\.shadowBlur = 0; ctx\.shadowOffsetY = 0; \}/.test(V96));
  ok('[survival HUD] 10Hz 무조건 className/style 쓰기 → 바뀔 때만(배너·타이머·HP·XP·보스·피격 플래시)',
    /if \(bn\.className !== _bcl\) bn\.className = _bcl;/.test(AUI) && /if \(tf\.style\.width !== _tfw\) tf\.style\.width = _tfw;/.test(AUI) && /if \(df\.style\.opacity !== _dfo\) df\.style\.opacity = _dfo;/.test(AUI) && /if \(wh\.innerHTML !== html\) wh\.innerHTML = html;/.test(AUI));

  /* [1-5] D.save — 직접 호출 169 유지(주석 제외) · saveDebounced(1200ms) 내부 flush 3곳만 추가 · 잦은 3곳 라우팅 */
  const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const saveSites = jsFiles.reduce((a, f) => a + ((stripC(read(f)).match(/D\.save\s*\(/g) || []).length), 0);
  const saveOther = jsFiles.filter((f) => f !== 'js/petland-data.js').reduce((a, f) => a + ((stripC(read(f)).match(/D\.save\s*\(/g) || []).length), 0);
  ok('D.save( 직접 호출 — 주석 제외 전 166 → 후 168(디바운스 내부 flush 3곳 추가 · 게임 파일 145→144 · 고빈도 2곳은 saveDebounced 로 이동)', saveSites === 168 && saveOther === 144, { saveSites, saveOther });
  ok('petland-data — SAVE_DEBOUNCE_MS 1200 · saveDebounced · flushSave · pagehide/beforeunload/visibilitychange flush',
    /D\.SAVE_DEBOUNCE_MS = 1200;/.test(DATA) && /D\.saveDebounced = function\(\)\{/.test(DATA) && /D\.flushSave = function\(\)\{/.test(DATA) &&
    /addEventListener\('pagehide', function\(\)\{ try \{ D\.flushSave\(\); \}/.test(DATA) && /addEventListener\('beforeunload', function\(\)\{ try \{ D\.flushSave\(\); \}/.test(DATA) &&
    /if \(document\.hidden\) D\.flushSave\(\);/.test(DATA));
  ok('디바운스 라우팅 3곳 — QuestTame _save · SAI.progress(킬 진행) · 바위 격파',
    /var _sf = \(typeof D\.saveDebounced === 'function'\) \? D\.saveDebounced : D\.save;/.test(QT) &&
    /typeof D\.saveDebounced === 'function' \? D\.saveDebounced\(\) : D\.save\(\)\); SAI\.renderQuest\(true\);/.test(V96) &&
    /if \(D && typeof D\.saveDebounced === 'function'\) D\.saveDebounced\(\); else if \(D && D\.save\) D\.save\(\); if \(D\.UI && D\.UI\.refreshHud\) D\.UI\.refreshHud\(\)/.test(WORLD));

  /* [1-6] 숨은 rAF — 본게임 frame 은 arcade 분기에서 필드 업데이트·렌더 0 · 포털 rAF는 field 전용 */
  const frameStart = read('js/bundle-minigames-v92-151.js').indexOf('function frame(ts){');
  const frameEnd = read('js/bundle-minigames-v92-151.js').indexOf('/* ------------------------------------------------------------------ 로딩 & 부트 */');
  const frameSrc = read('js/bundle-minigames-v92-151.js').slice(frameStart, frameEnd);
  const arcIdx = frameSrc.indexOf("if (app.mode === 'arcade') {");
  const arcSeg = frameSrc.slice(arcIdx);
  ok('frame() arcade 분기 — updateArcade 만 호출(W.updateField · renderer.render(field) 0)', arcIdx > 0 && !/W\.updateField\(/.test(arcSeg) && !/W\.renderer\.render\(W\.field/.test(arcSeg) && /W\.updateArcade\(dt/.test(arcSeg));
  ok('포털 rAF — ActiveMode.register(\'v152-portal\') when m===\'field\' 전용', /AM0\.register\('v152-portal', \{ when: function \(m\) \{ return m === 'field'; \}/.test(read('js/bundle-v152-163-field.js')));
}

/* ================================================================ [2] VM 실동작 */
section('[2] VM 실동작 — ActiveMode + MinigameExclusive · 미니게임 5종 진입/종료/원복');
{
  const m0 = SHELL.indexOf('/* ─── [1/3] petland-v170-active-mode.js ─── */');
  const m1 = SHELL.indexOf('/* ─── [2/3] petland-fullscreen.js ─── */');
  const AM_SRC = SHELL.slice(m0, m1);
  ok('ActiveMode 원문 추출(bundle-v170-shell 청크 1)', m0 > 0 && m1 > m0 && /C\.ActiveMode = AM;/.test(AM_SRC));

  const DOM_HTML = '<!doctype html><html><head></head><body>' +
    '<div id="hud">' +
      '<div id="hudTL"><div id="heroHud"></div><canvas id="minimap"></canvas></div>' +
      '<div id="hudTR"></div><div id="hudBottom"><div id="actionCluster"></div></div>' +
      '<div id="joyZone"></div><div id="joyBase"></div><div id="poiLayer"></div><div id="poke"></div>' +
      '<div id="fieldHurtVig"></div><div id="fieldFlash"></div><div id="evoFlash"></div><div id="v143UltFx"></div>' +
      '<div id="toastLayer"></div>' +
      '<div id="arcadePlay" class="show"><canvas id="scene"></canvas><div id="v59Hud"></div></div>' +
      '<div id="arcadeResult"></div>' +
    '</div>' +
    '<div id="v163vlLayer"></div><div id="enemyHpLayer"></div><div id="v96Retort"></div><div id="v105Quick"></div>' +
    '</body></html>';

  function boot() {
    const dom = new JSDOM(DOM_HTML, { pretendToBeVisual: true, runScripts: 'outside-only' });
    const win = dom.window;
    win.eval(AM_SRC);
    win.eval(MX_SRC);
    return { dom, win, doc: win.document, AM: win.CPL.ActiveMode, MX: win.CPL.MinigameExclusive };
  }
  const env = boot();
  const { win, doc, AM, MX } = env;
  ok('window.CPL.MinigameExclusive 노출 · API 9종', !!MX && typeof MX.isOn === 'function' && typeof MX.enter === 'function' && typeof MX.exit === 'function' &&
    typeof MX.forceRestore === 'function' && typeof MX.sync === 'function' && typeof MX.state === 'function' && typeof MX.workAllowed === 'function' && typeof MX.isMinigame === 'function' && typeof MX.current === 'function');
  ok('초기 — isOn false · workAllowed true · body 에 mg-exclusive 없음', MX.isOn() === false && MX.workAllowed() === true && !doc.body.classList.contains('mg-exclusive'));
  ok('ActiveMode.state() loops 에 v181-exclusive 등재', AM.state().loops.some((l) => l.id === 'v181-exclusive'));

  /* 본게임 보조 루프 시뮬레이터 — MinigameExclusive.workAllowed() 가 false 면 아무 일도 하지 않는다 */
  const world = { ticks: 0, renders: 0 };
  function worldTick() { if (!MX.workAllowed()) return; world.ticks++; world.renders++; }

  const S = {
    rush:     { twoD: false, canvas: false },
    survival: { twoD: false, canvas: false },
    aqua:     { twoD: true,  canvas: true  },
    match3:   { twoD: true,  canvas: true  },
    tileking: { twoD: true,  canvas: true  }
  };
  for (const mode of ['rush', 'survival', 'aqua', 'match3', 'tileking']) {
    const spec = S[mode];
    AM.set(mode);
    const st = MX.state();
    const disp = (id) => win.getComputedStyle(doc.getElementById(id)).display;
    ok('[' + mode + '] 진입 — isOn · current · twoD=' + spec.twoD + ' · canvasHidden=' + spec.canvas,
      MX.isOn() === true && MX.current() === mode && st.twoD === spec.twoD && st.canvasHidden === spec.canvas);
    ok('[' + mode + '] body.mg-exclusive' + (spec.twoD ? ' + mg-exclusive-2d' : '') + ' · CSS 1회 주입',
      doc.body.classList.contains('mg-exclusive') && doc.body.classList.contains('mg-exclusive-2d') === spec.twoD && doc.querySelectorAll('#mgExclusiveCss').length === 1 && st.cssInjected === true);
    const hidden = ['hudTL', 'hudTR', 'hudBottom', 'heroHud', 'actionCluster', 'joyZone', 'joyBase', 'poiLayer', 'poke', 'fieldHurtVig', 'v143UltFx', 'v163vlLayer', 'enemyHpLayer', 'v96Retort', 'v105Quick']
      .filter((id) => disp(id) !== 'none');
    ok('[' + mode + '] 본게임 레이어 15개 전부 display:none', hidden.length === 0, hidden);
    ok('[' + mode + '] 미니게임 DOM(#arcadePlay·#v59Hud·#toastLayer)는 그대로 보임', disp('arcadePlay') !== 'none' && disp('v59Hud') !== 'none' && disp('toastLayer') !== 'none');
    ok('[' + mode + '] #scene 캔버스 — ' + (spec.canvas ? '숨김(2D·자체 렌더러)' : '유지(본게임 renderer 공유)'), spec.canvas ? disp('scene') === 'none' : disp('scene') !== 'none', disp('scene'));
    const t0 = world.ticks, r0 = world.renders;
    for (let i = 0; i < 6; i++) worldTick();          /* 미니게임 중 본게임 보조 루프 6회 시도 */
    ok('[' + mode + '] 미니게임 중 본게임 활동 0건 (tick 0 · render 0)', world.ticks - t0 === 0 && world.renders - r0 === 0);

    AM.set('field');                                   /* 종료 → 본게임 복귀 */
    const restoreHidden = ['hudTL', 'hudTR', 'hudBottom', 'heroHud', 'actionCluster', 'joyZone', 'joyBase', 'poiLayer', 'poke', 'v163vlLayer', 'scene']
      .filter((id) => disp(id) === 'none');
    ok('[' + mode + '] 종료(field) — 클래스 제거 · display:none 잔존 0 · isOn false', MX.isOn() === false && !doc.body.classList.contains('mg-exclusive') && !doc.body.classList.contains('mg-exclusive-2d') && restoreHidden.length === 0, restoreHidden);
    const t1 = world.ticks; worldTick();
    ok('[' + mode + '] 복귀 후 본게임 루프 재개(1틱)', world.ticks - t1 === 1);
  }

  /* 비(非) 미니게임 모드 — 절대 잠그지 않는다 */
  for (const m of ['field', 'title', 'cafe', 'arena', 'dungeon', 'arcade']) {
    AM.set(m);
    ok('[' + m + '] 미니게임 아님 — isOn false · body 클래스 0 · workAllowed true', MX.isOn() === false && !doc.body.classList.contains('mg-exclusive') && MX.workAllowed() === true);
  }

  /* 예외 안전 — 잘못된 모드·예외 주입에도 클래스 잔존 0 */
  AM.set('survival');
  ok('예외 시험 전 — 잠김 확인', MX.isOn() === true && doc.body.classList.contains('mg-exclusive'));
  const addOrig = doc.body.classList.add.bind(doc.body.classList);
  let threw = false;
  doc.body.classList.add = function () { threw = true; throw new Error('boom'); };
  let syncRet = null, syncThrew = false;
  try { syncRet = MX.sync('match3'); } catch (e) { syncThrew = true; }
  doc.body.classList.add = addOrig;
  ok('sync 중 예외 발생 → 던지지 않고 forceRestore 로 클래스 잔존 0', threw && !syncThrew && syncRet === false && !doc.body.classList.contains('mg-exclusive') && !doc.body.classList.contains('mg-exclusive-2d') && MX.isOn() === false);
  ok('sync(null)·sync(\'unknown\') 예외 0', (() => { try { MX.sync(null); MX.sync('unknown'); return MX.isOn() === false; } catch (e) { return false; } })());
  ok('forceRestore — 수동 잠김 후에도 완전 원복', (() => { MX.enter('rush'); const on = MX.isOn(); MX.forceRestore(); return on && MX.isOn() === false && !doc.body.classList.contains('mg-exclusive'); })());
  ok('ActiveMode is3DPaused/isMainWorldPaused 기존 계약 보존(rush·survival false · match3·tileking·aqua true)',
    (() => { AM.set('rush'); const a = AM.is3DPaused() === false && AM.isMainWorldPaused() === false; AM.set('survival'); const b = AM.is3DPaused() === false && AM.isMainWorldPaused() === false;
      AM.set('match3'); const c = AM.is3DPaused() === true && AM.isMainWorldPaused() === true; AM.set('aqua'); const d = AM.is3DPaused() === false && AM.isMainWorldPaused() === true; AM.set('field'); return a && b && c && d; })());
}

/* ================================================================ [3] 배선 */
section('[3] 배선 — index.html · 패치 마커');
{
  const tag = '<script src="js/petland-v181-minigame-exclusive.js?v=185"></script>';
  ok('index.html 로드 1줄 · ?v=185 · </body> 앞', (HTML.split(tag).length - 1) === 1 && HTML.indexOf(tag) < HTML.indexOf('</body>'));
  ok('로드 순서 — petland-v177-2d-snappy 다음 · petland-v178-intro 앞', HTML.indexOf('js/petland-v177-2d-snappy.js?v=185') < HTML.indexOf(tag) && HTML.indexOf(tag) < HTML.indexOf('js/petland-v178-intro.js?v=185'));
  ok('수정 10파일 전부 "v181 병렬 3" 마커 보유', MOD_FILES.slice(1).every((f) => read(f).includes('v181 병렬 3')));
}

console.log('\n============================================================');
console.log('  v181-global-jank — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
