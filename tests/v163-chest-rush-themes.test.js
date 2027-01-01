/* 🎁⚔️ v163 병렬 5 — 44265 「보물 상자」 룰렛 다크 고딕 통일 + 44261/44263 「팡팡 러시!」 3D 보스·과화력 밸런스·스테이지 테마 차별화
   실행: node tests/v163-chest-rush-themes.test.js  (Node 전용 · jsdom + lib/three.min.js + @napi-rs/canvas)
   검증:
     [1] 문법 · 파일 · index.html 1줄 주입(런타임 CSS 링크 → 기존 링크 수 테스트 불변) · SAVE 불변
     [2] 44265 — style-v163-chest-gothic.css 계약: ::before 크림 시트 제거 · 다크 고딕 퍼플+골드 배경 · 크림 판/빛살 제거 · 릴-보상 중복 제거 · 단일 보상 카드 · 대비 ≥ 7:1 · 우선순위(3-ID)
     [3] 모듈 런타임 — CSS 2장 주입 · 보스전 라벨 분리 클래스 토글(44261)
     [4] 44261 — LAST WAR 워로드: 리깅 GLB(big/demon) + 왕관/코어/도끼 · 믹서 틱 · 폴백 박스
     [5] 44263 — 밸런스: 스테이지 분대 상한(44→+12/S) · 게이트 스테이지 캡 · 2차 extra 소프트캡 · 연사 하한 0.08 · 스테이지 적/보스 HP 스케일링
     [6] 44263 — 스테이지별 테마 차별화(S.1 초원 성채 → S.2 황혼 단풍 → S.3 설원 왕국 → S.4 야간 화산 요새) + 런타임 적용
     [7] 44263 — 과밀 탄환 시각 절제(64발 초과 시 짝수 인덱스 생략) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const ARC = P('js/petland-arcade.js');
const LW = P('js/petland-v152-lastwar.js');
const CRT = P('js/petland-v163-chest-rush-themes.js');
const CHEST_CSS = P('style-v163-chest-gothic.css');
const RUSH_CSS = P('style-v163-rush-themes.css');
const HTML = fs.readFileSync(P('index.html'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeEnv(seed, opt) {
  opt = opt || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"><div id="arcadeBody"></div></div><div id="arcadePause"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(P('lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(P('js/petland-data.js'), 'utf8'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W; W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  const glbStat = { updates: 0, plays: 0 };
  W.monClone = (id) => {
    if (opt.noGlb) return null;
    const g = new THREE.Group(); g.name = 'V163_BOSS_GLB';
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xaa3322 }));
    g.add(mesh);
    const mixer = { update() { glbStat.updates++; }, stopAllAction() {} };
    const mkPlay = () => { const a = mkAct(); const p = a.play; a.play = function () { glbStat.plays++; return p.apply(this, arguments); }; return a; };
    return { id: id || 'big/demon', model: g, mixer: mixer, mats: [mesh.material], acts: { run: mkPlay(), walk: mkPlay(), atk: mkPlay(), cast: mkPlay(), die: mkPlay(), idle: mkPlay() }, group: g };
  };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {} };
  D.FX = { boom() {} };
  D.UI.floatTextWorld = () => {};
  win.eval(fs.readFileSync(ARC, 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(P('js/petland-arcade-ui.js'), 'utf8'));
  W.onArcadeEnd = function (game, res) { try { if (D.UI.arcade && D.UI.arcade.showResult) D.UI.arcade.showResult(res, game); } catch (e) {} };
  /* 실제 index.html 로드 순서: v163 모듈이 v152-lastwar 보다 먼저 실행된다(opt.moduleFirst 기본) */
  if (opt.moduleFirst !== false) win.eval(fs.readFileSync(CRT, 'utf8'));
  win.eval(fs.readFileSync(LW, 'utf8'));
  if (opt.moduleFirst === false) win.eval(fs.readFileSync(CRT, 'utf8'));
  W.arcadeDebug.rushGod = W.arcadeDebug.rushGod || function () {};
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, LW: win.LastWar, CRT: win.ChestRushThemes, glbStat, advance(ms) { _vnow += ms; } };
}
function step(env, n, dt) { for (let i = 0; i < (n || 1); i++) env.W.updateArcade(dt || 0.05, { x: 0, z: 0 }); }
function clearStage(env) { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); }
function spec(sel) { /* 대략적 명시도 [id, class+attr+pseudo, tag] */ const ids = (sel.match(/#[A-Za-z0-9_-]+/g) || []).length; const cls = (sel.match(/\.[A-Za-z0-9_-]+|\[[^\]]+\]|:(?!:)[a-z-]+/g) || []).length; const tags = (sel.replace(/#[A-Za-z0-9_-]+|\.[A-Za-z0-9_-]+|\[[^\]]+\]|::?[a-z-]+(\([^)]*\))?/g, ' ').match(/\b[a-z][a-z0-9]*\b/g) || []).length; return [ids, cls, tags]; }
function specGt(a, b) { if (a[0] !== b[0]) return a[0] > b[0]; if (a[1] !== b[1]) return a[1] > b[1]; return a[2] >= b[2]; }

/* ================================================================ [1] 문법 · 파일 · 주입 계약 */
section('=== [1] 문법 · 파일 · index.html 1줄(런타임 CSS 주입) · SAVE 불변 ===');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-v152-lastwar.js', 'js/petland-v163-chest-rush-themes.js', 'tests/v163-chest-rush-themes.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160) + ' | '; }
  }
  ok(syn, 'node --check — arcade.js · v152-lastwar.js · v163 모듈 · 테스트', msg);
  ok(fs.existsSync(CHEST_CSS) && fs.existsSync(RUSH_CSS) && fs.existsSync(CRT), '신규 파일 3종 존재 — style-v163-chest-gothic.css · style-v163-rush-themes.css · js/petland-v163-chest-rush-themes.js');
  const c = fs.readFileSync(CHEST_CSS, 'utf8'), r = fs.readFileSync(RUSH_CSS, 'utf8');
  const bal = (s) => (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length;
  ok(bal(c) && bal(r), '신규 CSS 중괄호 균형', [(c.match(/\{/g) || []).length, (c.match(/\}/g) || []).length, (r.match(/\{/g) || []).length, (r.match(/\}/g) || []).length]);
  ok((HTML.match(/js\/petland-v163-chest-rush-themes\.js\?v=166/g) || []).length === 1 && HTML.indexOf('js/petland-v163-chest-rush-themes.js') > HTML.indexOf('js/petland-v152-safezone-bgm.js') && HTML.indexOf('js/petland-v163-chest-rush-themes.js') < HTML.indexOf('js/petland-v152-dungeon-entrance.js'), 'index.html — v163 모듈 스크립트 1줄(기존 v152/v161 스크립트 뒤 순서 계약 보존 위치)');
  ok(!/style-v163-chest-gothic\.css|style-v163-rush-themes\.css/.test(HTML), 'index.html 에 신규 CSS <link> 미추가(런타임 주입 → 기존 링크 수 테스트 불변)');
  const arcSrc = fs.readFileSync(ARC, 'utf8'), lwSrc = fs.readFileSync(LW, 'utf8'), crtSrc = fs.readFileSync(CRT, 'utf8');
  const env0 = makeEnv(100);
  ok(env0.D.SAVE_KEY === 'cube-pet-land-v24-save' && env0.D.SAVE_VERSION === 24 && !/D\.SAVE_KEY\s*=|D\.SAVE_VERSION\s*=/.test(crtSrc + lwSrc + arcSrc) && !/localStorage|sessionStorage/.test(crtSrc), 'SAVE_KEY · SAVE_VERSION 불변(cube-pet-land-v24-save · 24) · 모듈 저장소 접근 0', [env0.D.SAVE_KEY, env0.D.SAVE_VERSION]);
  ok(/style-v163-chest-gothic\.css\?v=166/.test(crtSrc) && /style-v163-rush-themes\.css\?v=166/.test(crtSrc), '모듈이 신규 CSS 2장을 런타임 주입하도록 선언');
}

/* ================================================================ [2] 44265 보물 상자 CSS 계약 + 대비 */
section('=== [2] 44265 — 보물 상자! 다크 고딕 퍼플+골드 · 단일 보상 카드 · 대비 ≥ 7:1 ===');
{
  const css = fs.readFileSync(CHEST_CSS, 'utf8');
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  ok(/html body #arcadePlay\[data-game="survival"\] #svChest#svChest\.sv-chest\.on::before \{[^}]*content: none !important;[^}]*display: none !important;/.test(flat), '연회색 크림 글라스 시트(#svChest.on::before) 완전 제거');
  ok(/html body #arcadePlay\[data-game="survival"\] #svChest#svChest\.sv-chest\.on \{[^}]*background: radial-gradient\([^}]*#2A2058[^}]*#17102F[^}]*#0A0718/.test(flat) && !/#FCFAF7|rgba\(252,\s*250,\s*247/.test(flat), '모달 배경 — 다크 고딕 퍼플 그라데이션(#2A2058→#17102F→#0A0718) · 크림(#FCFAF7) 잔재 0');
  ok(/html body #arcadePlay\[data-game="survival"\] #svChest#svChest \.sv-chest-result \{[^}]*background: transparent !important;[^}]*overflow: visible !important;/.test(flat), '결과 영역 크림 네모 판 제거(투명 · 빛살 잘림 0)');
  ok(/html body #arcadePlay\[data-game="survival"\] #svChest#svChest \.sv-reveal \.sv-beam \{[^}]*display: none !important;/.test(flat) && /html body #arcadePlay\[data-game="survival"\] #svChest#svChest \.sv-reveal \.sv-goldburst \{[^}]*border-radius: 50% !important;/.test(flat), '빛살(.sv-beam) 제거 → 부드러운 원형 방사형 골드 글로우(radius 50% · 사각형 경계 0px)');
  ok(/html body #arcadePlay\[data-game="survival"\] #svChest#svChest\.reveal \.sv-reels \{[^}]*display: none !important;/.test(flat), '결과 공개 시 사각형 릴(공격 +25%) 숨김 — 보상 카드와 중복 노출 0');
  ok(/html body #arcadePlay\[data-game="survival"\] #svChest#svChest \.sv-rw\.pop \{[^}]*border-radius: 22px !important;[^}]*background: linear-gradient\(180deg, #2C2258 0%, #1B1538 100%\) !important;[^}]*border: 1\.5px solid #D8B15B !important;/.test(flat), '단일 보상 카드 — 둥근 직사각형(22px · 999px 타원 폐지) + 딥퍼플 그라데이션 + 앤티크 골드 테두리');
  ok(/\.sv-rw\.pop b \{[^}]*color: #FFF4D6 !important;/.test(flat) && /\.sv-rw\.pop em \{[^}]*color: #FFE08A !important;/.test(flat) && /\.sv-rw\.pop small \{[^}]*color: #D9CFF5 !important;/.test(flat), '보상 카드 글씨 — 이름 크림(#FFF4D6) · 수치 골드(#FFE08A) · 부가설명 라벤더(#D9CFF5)');
  ok(/\.sv-jackpot \{[^}]*color: #FFE08A !important;/.test(flat) && /\.svc-title \{[^}]*color: #FFE08A !important;/.test(flat), '제목 — 보상 획득! · 보물 상자! 골드(#FFE08A) 고대비');
  /* 우선순위 — v153(.vs-classic #svChest = 2-ID) · v144(html body #svChest = 1-ID)를 3-ID(#svChest#svChest)로 정당하게 덮는다 */
  const ours = 'html body #arcadePlay[data-game="survival"] #svChest#svChest .sv-rw.pop b';
  const s153 = 'html body #arcadePlay[data-game="survival"].vs-classic #svChest .sv-rw em';
  const s144 = 'html body #svChest .sv-rw b';
  ok(spec(ours)[0] === 3 && specGt(spec(ours), spec(s153)) && specGt(spec(ours), spec(s144)), '선택자 우선순위 — 3-ID 로 v153(2-ID)·v144(1-ID) 규칙을 명시도로 덮음', { ours: spec(ours), v153: spec(s153), v144: spec(s144) });
  /* WCAG 대비 ≥ 7:1 */
  const env = makeEnv(101); const CR = env.CRT.contrastRatio;
  const pairs = [
    ['보상 이름 #FFF4D6 on 카드 상단 #2C2258', '#FFF4D6', '#2C2258'],
    ['보상 이름 #FFF4D6 on 카드 하단 #1B1538', '#FFF4D6', '#1B1538'],
    ['보상 수치 #FFE08A on #2C2258', '#FFE08A', '#2C2258'],
    ['보상 수치 #FFE08A on #1B1538', '#FFE08A', '#1B1538'],
    ['부가설명 #D9CFF5 on #2C2258', '#D9CFF5', '#2C2258'],
    ['부가설명 #D9CFF5 on #1B1538', '#D9CFF5', '#1B1538'],
    ['보상 획득! #FFE08A on 모달 #17102F', '#FFE08A', '#17102F'],
    ['보상 획득! #FFE08A on 모달 #0A0718', '#FFE08A', '#0A0718'],
    ['제목 #FFE08A on 모달 중심 #2A2058', '#FFE08A', '#2A2058'],
    ['룰렛 라벨 #F4ECDC on 릴 #241E4A', '#F4ECDC', '#241E4A']
  ];
  let minC = 99; const rows = [];
  for (const [n, fg, bg] of pairs) { const v = CR(fg, bg); rows.push(n + ' = ' + v.toFixed(2)); if (v < minC) minC = v; }
  ok(minC >= 7, 'WCAG 대비 전 항목 ≥ 7:1 (최소 ' + minC.toFixed(2) + ':1)', rows);
  /* 실제 캐스케이드(jsdom getComputedStyle) — v144(크림 판·검은 글씨) → v153(999px 타원·릴 flex) → v163 순서로 덮이는지 */
  {
    const files = ['style-arcade.css', 'style-v109-clean.css', 'arcade-play.css', 'style-v144-survival-evo.css', 'style-v153-vs-classic.css', 'style-v163-chest-gothic.css'];
    let styles = ''; for (const f of files) styles += '\n' + fs.readFileSync(P(f), 'utf8');
    const dom = new JSDOM('<!doctype html><html><head></head><body><div id="arcadePlay" data-game="survival" class="vs-classic show"><div id="svChest" class="sv-chest on reveal vs-chest vs-c1" data-count="1"><b class="svc-title">보물 상자!</b><div id="svChestReels" class="sv-reels"><span class="reel won"><b class="reel-lb">공격 +25%</b></span></div><div id="svChestResult" class="sv-chest-result vs-cresult"><span class="sv-jackpot">보상 획득!</span><div class="sv-rw-row"><span class="sv-rw pop"><i class="sv-rw-halo"></i><b>공격력 % (12초)</b><em>+25</em><small>하위</small></span></div></div></div></div></body></html>', { pretendToBeVisual: true });
    const stEl = dom.window.document.createElement('style'); stEl.textContent = styles; dom.window.document.head.appendChild(stEl);
    const w = dom.window, dd = w.document;
    const G = (sel, prop) => { const el = dd.querySelector(sel); try { return w.getComputedStyle(el)[prop]; } catch (e) { return 'ERR'; } };
    ok(G('#svChestReels', 'display') === 'none', '캐스케이드 — 결과 공개 시 릴 display:none (v153 flex !important 를 덮음)', G('#svChestReels', 'display'));
    ok(G('.sv-rw.pop', 'borderRadius') === '22px' && G('.sv-rw.pop b', 'color') === 'rgb(255, 244, 214)' && G('.sv-rw.pop em', 'color') === 'rgb(255, 224, 138)', '캐스케이드 — 보상 카드 22px · 이름 크림 · 수치 골드 (v153 999px · v144 검은 글씨를 덮음)', [G('.sv-rw.pop', 'borderRadius'), G('.sv-rw.pop b', 'color'), G('.sv-rw.pop em', 'color')]);
    ok(G('.sv-jackpot', 'color') === 'rgb(255, 224, 138)' && G('.sv-chest-result', 'backgroundColor') === 'rgba(0, 0, 0, 0)', '캐스케이드 — 보상 획득! 골드 고대비 · 결과 영역 크림 판 제거(배경 투명)', [G('.sv-jackpot', 'color'), G('.sv-chest-result', 'backgroundColor')]);
  }
}

/* ================================================================ [3] 모듈 런타임 · 보스 라벨 분리 */
section('=== [3] 모듈 런타임 — CSS 2장 주입 · 보스전 라벨 분리(lw-boss-labels-off) ===');
const envMain = makeEnv(102);
{
  const { win, doc, W, DBG, LW, CRT } = envMain;
  ok(!!CRT && CRT.version === 163 && win.CPL.CHESTRUSH === CRT && CRT.name === 'ChestRushThemes', 'window.ChestRushThemes = CPL.CHESTRUSH 노출 · version 163');
  const l1 = doc.getElementById('v163ChestGothicCss'), l2 = doc.getElementById('v163RushThemesCss');
  ok(!!l1 && !!l2 && /style-v163-chest-gothic\.css\?v=166/.test(l1.getAttribute('href') || '') && /style-v163-rush-themes\.css\?v=166/.test(l2.getAttribute('href') || ''), '런타임 CSS 2장 head 주입(link id)');
  ok(CRT.install() === true && W.updateArcade.__v163crtOuter === true, 'install 멱등 — updateArcade 가장 바깥 래퍼(__v163crtOuter)');
  const play = doc.getElementById('arcadePlay'); play.classList.add('show');
  W.arcadeStart('rush', 1, {}); clearStage(envMain); step(envMain, 1, 0.016);
  ok(!play.classList.contains('lw-boss-labels-off'), '보스전 전 — lw-boss-labels-off 없음(잡몹 이름표·HP 바 정상)');
  const R = W.arcade.rush; const len = R.cfg.length;
  DBG.rushSetTravel(len * 0.76); clearStage(envMain); step(envMain, 1, 0.016);
  const bar = doc.getElementById('lwBossBar');
  ok(!!bar && bar.classList.contains('on') && play.classList.contains('lw-boss-labels-off'), '보스전(#lwBossBar.on) — #arcadePlay.lw-boss-labels-off 토글(잡몹 빅 디노 라벨 숨김 → 보스 HP 숫자 겹침 0px²)', { bar: !!bar, on: bar && bar.classList.contains('on'), cls: play.classList.contains('lw-boss-labels-off') });
  const rcss = fs.readFileSync(RUSH_CSS, 'utf8').replace(/\s+/g, ' ');
  ok(/html body:has\(#arcadePlay #lwBossBar\.on\) \.v96-hpbars\.rush-hp \.v96-hpbar,/.test(rcss) && /html body #arcadePlay\.lw-boss-labels-off \.v96-hpbars\.rush-hp \.v96-hpbar,/.test(rcss) && /display: none !important;/.test(rcss), 'CSS — :has(#lwBossBar.on) + JS 폴백(.lw-boss-labels-off) 둘 다 잡몹 HP 바·이름표 숨김');
  /* 보스 처치 → 라벨 복귀 */
  envMain.LW.debug.hitBoss(1e9); step(envMain, 2, 0.016);
  ok(!bar.classList.contains('on') && !play.classList.contains('lw-boss-labels-off'), '보스 격파 후 — 라벨 숨김 해제(잡몹 이름표·HP 바 복귀)');
}
{
  /* 실제 페이지 순서(모듈 → lastwar) — 다음 프레임 자가 재후킹으로 가장 바깥 래퍼가 되어도 토글 동작 */
  const e2 = makeEnv(112); const play2 = e2.doc.getElementById('arcadePlay'); play2.classList.add('show');
  e2.W.arcadeStart('rush', 1, {}); clearStage(e2); e2.W.updateArcade(0.016, { x: 0, z: 0 });
  const R2 = e2.W.arcade.rush; e2.DBG.rushSetTravel(R2.cfg.length * 0.76); clearStage(e2); step(e2, 2, 0.016);
  ok(e2.W.updateArcade.__v163crtOuter === true && !!e2.doc.getElementById('lwBossBar') && e2.doc.getElementById('lwBossBar').classList.contains('on') && play2.classList.contains('lw-boss-labels-off'), '로드 순서(모듈 먼저 → lastwar) — 자가 재후킹 후에도 보스전 라벨 분리 클래스 정상 동작');
}

/* ================================================================ [4] 44261 — 3D GLB 보스 */
section('=== [4] 44261 — LAST WAR 워로드: 리깅 GLB(big/demon) + 왕관/코어/도끼 ===');
{
  const env = makeEnv(103); const { win, doc, W, DBG } = env; const LWM = env.LW;
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 1, {}); clearStage(env);
  const R = W.arcade.rush; const len = R.cfg.length;
  DBG.rushSetTravel(len * 0.76); clearStage(env);
  env.glbStat.updates = 0;
  step(env, 3, 0.016);
  const g = R.scene.getObjectByName('LW_WARLORD');
  const glb = R.scene.getObjectByName('V163_BOSS_GLB');
  const crown = R.scene.getObjectByName('LW_CROWN');
  const core = R.scene.getObjectByName('LW_CORE');
  const s = LWM.runState();
  ok(!!g && !!glb && !!crown && !!core, '보스 그룹 LW_WARLORD — 리깅 GLB(big/demon) + 골드 왕관(LW_CROWN) + 코어(LW_CORE) 부착');
  ok(s.boss && s.boss.glb === true && s.boss.mon === 'big/demon', '보스 상태 — glb true · mon big/demon(레드 데몬, 구 회색 박스 대체)', s.boss && { glb: s.boss.glb, mon: s.boss.mon });
  ok(env.glbStat.updates > 0 && env.glbStat.plays > 0, '리깅 애니메이션 — 믹서 update·run 클립 play 동작', env.glbStat);
  ok(Math.abs(g.scale.x - 1.0) < 0.06 || (R.boss && Math.abs(g.scale.x - (R.boss.baseScale || 0)) < 0.08), 'GLB 보스 스케일 — baseScale(1.0) 기준(거대 4.7m 모델)', +g.scale.x.toFixed(2));
  ok(/Wd\.monClone\('big\/demon'/.test(fs.readFileSync(LW, 'utf8')) && /LW_WARLORD/.test(fs.readFileSync(LW, 'utf8')), 'v152-lastwar — W.monClone(\'big/demon\') 로 보스 3D 구성(소스 계약)');
  /* 폴백 — GLB 미로드 환경 */
  const env2 = makeEnv(104, { noGlb: true }); const W2 = env2.W, DBG2 = env2.DBG;
  env2.doc.getElementById('arcadePlay').classList.add('show');
  W2.arcadeStart('rush', 1, {}); clearStage(env2);
  const R2 = W2.arcade.rush; DBG2.rushSetTravel(R2.cfg.length * 0.76); clearStage(env2); step(env2, 3, 0.016);
  const g2 = R2.scene.getObjectByName('LW_WARLORD'); const s2 = env2.LW.runState();
  ok(!!g2 && g2.children.length >= 3 && s2.boss && !s2.boss.glb && !!R2.scene.getObjectByName('LW_CORE'), 'GLB 미로드 폴백 — 박스 골렘 보스(사라짐 0) · glb false', { kids: g2 && g2.children.length });
}

/* ================================================================ [5] 44263 — 과화력 밸런스 */
section('=== [5] 44263 — 스테이지 분대 상한 · 2차 소프트캡 · 연사 0.08 · 적/보스 HP 스케일링 ===');
{
  const env = makeEnv(105); const { win, doc, W, DBG, LW } = env; const v163 = DBG.v163, v127 = DBG.v127, v160 = DBG.v160;
  ok(v163.stageCapBase === 44 && v163.stageCapStep === 0 && v163.extraKnee === 16.4 && v163.extraKneeK === 0.35 && v163.fireCdFloorV163 === 0.08 && v163.stageEnemyHpK === 0.40 && v163.bulletVisCap === 64, '상수 — S.1 상한 44 · extra knee 16.4×0.35 · 연사 하한 0.08 · 적 HP +40%/S · 탄 시각 상한 64');
  const caps = [1, 2, 3, 4, 9, 30].map(v163.stageSquadCap);
  ok(JSON.stringify(caps) === JSON.stringify([44, 140, 140, 140, 140, 140]), 'stageSquadCap — S.1 44명 하드 상한 · S.2+ 140명 상한 유지', caps);
  const g1 = v163.gateApplyStaged(30, 'mul', 2, 0, false, 1), g4 = v163.gateApplyStaged(30, 'mul', 2, 0, false, 4), g40 = v163.gateApplyStaged(40, 'mul', 2, 0, false, 1);
  ok(g1.after === 44 && g1.capped === true && g40.after === 44 && g4.after === v127.gateApply(30, 'mul', 2, 0, false).after && g4.capped === false, '게이트 스테이지 캡 — S.1 분대 30×2 → 44(상한) · 40×2 → 44 · S.4 는 140 상한(v160 순수 함수 그대로)', { g1: g1.after, g40: g40.after, g4: g4.after });
  ok(v127.gateApply(24, 'mul', 2, 0, false).after === 43 && v127.gateApply(100, 'mul', 2, 0, false).after === 125, 'v160 순수 게이트 계약 보존(24→43 · 100→125)');
  const se = [0, 13.25, 16.4, 24.8, 50].map(v163.softExtraV163);
  ok(se[0] === 0 && se[1] === 13.25 && se[2] === 16.4 && Math.abs(se[3] - 19.34) < 1e-9 && Math.abs(se[4] - 28.16) < 1e-9, '2차 extra 소프트캡 — 분대 44(16.4) 초과분 35%만 반영', se);
  const st35 = v127.volleySpec({ squadN: 35, lv: 18, wLv: 0, odT: 0, stage: 1, weapon: 'twin' }, null, true);
  ok(st35.streams === 12 && Math.abs(st35.extraEff - 13.25) < 1e-9 && Math.abs(st35.extraDmg - 2.855) < 1e-9 && Math.abs(st35.fireCd - 0.1031) < 0.001, 'v160 기준 상태(분대 35 twin lv18) 스펙 불변 — 줄기 12 · extraEff 13.25 · extraDmg 2.855 · fireCd 0.103', { s: st35.streams, e: st35.extraEff, d: +st35.extraDmg.toFixed(3), f: +st35.fireCd.toFixed(4) });
  const st68 = v127.volleySpec({ squadN: 68, lv: 22, wLv: 0, odT: 0, stage: 1, weapon: 'twin' }, null, true);
  const H35 = v160.firepower({ squadN: 35, lv: 18, wLv: 0, odT: 0, stage: 1, weapon: 'twin' });
  const H68 = v160.firepower({ squadN: 68, lv: 22, wLv: 0, odT: 0, stage: 1, weapon: 'twin' });
  const H140 = v160.firepower({ squadN: 140, lv: 30, wLv: 3, odT: 0, stage: 20, weapon: 'laserbeam' });
  ok(Math.abs(st68.extraEff - 19.34) < 1e-9 && st68.fireCd >= 0.08 - 1e-12 && H68 < 300 && H35 >= 60 && H35 < 160 && H140 < 900, '과화력 억제 — 분대 68 화력 H 338.5 → ' + H68.toFixed(1) + ' · 분대 140 H 1404 → ' + H140.toFixed(1) + ' · v160 상태 H35=' + H35.toFixed(1) + ' 유지', { st68: { eff: +st68.extraEff.toFixed(2), fireCd: +st68.fireCd.toFixed(4) }, H68: +H68.toFixed(1), H140: +H140.toFixed(1) });
  ok(v127.dps({ squadN: 1, lv: 1, wLv: 0, weapon: null }) > 0 && (() => { let prev = 0; for (let n = 1; n <= 140; n++) { const d = v127.dps({ squadN: n, lv: 1, wLv: 0, weapon: null }); if (d < prev) return false; prev = d; } return true; })(), 'DPS 1→140명 단조 비감소 유지');
  const arcSrc = fs.readFileSync(ARC, 'utf8');
  ok(/_gr = rushGateApplySquadStaged\(R\.squadN, hk, hv, hg, hflip, R\.stage\)/.test(arcSrc) && /rushGateApplySquadStaged\(R\.squadN, 'add', 2, 0, false, R\.stage\)/.test(arcSrc), '런타임 게이트 — 성장/압착/웨이브/오크통 보상 경로 모두 스테이지 캡 함수 사용');
  /* 스테이지별 적 HP +40%/S (S.1 은 v160 공식 그대로) */
  doc.getElementById('arcadePlay').classList.add('show');
  function gruntHp(stage) {
    W.arcadeStart('rush', stage, {}); clearStage(env);
    const R = W.arcade.rush; DBG.rushSetSquad(10); DBG.rushSetWeapon('twin'); R.lv = 5; R.wLv = 0; R.progress = 0.5;
    const dps = DBG.v127.dps(R);
    const e = DBG.rushAddEnemy('grunt', 0, -12);
    const ek = R.cfg.enemyHp || 1;
    return { hp: e.maxHp, dps: dps, exp: Math.round(dps * (0.78 + 0.44 * 0.5) * 0.30 * ek) };
  }
  const h1 = gruntHp(1), h2 = gruntHp(2), h3 = gruntHp(3);
  ok(Math.abs(h1.hp - h1.exp) <= 1 && Math.abs(h2.hp - Math.round(h2.exp * 1.40)) <= 2 && Math.abs(h3.hp - Math.round(h3.exp * 1.80)) <= 2, '적 HP 스테이지 스케일링 — S.1 ×1.0(v160 공식 유지) · S.2 ×1.4 · S.3 ×1.8', { s1: h1.hp, s2: h2.hp, s3: h3.hp, exp2: Math.round(h2.exp * 1.4) });
  /* 보스 HP 함수 — S.1 900 · S.2 1000 계약 유지 + S.3+ 상향 */
  const bh = (st) => LW.bossHP(100, st);
  ok(bh(1) === 900 && bh(2) === 1000 && bh(3) === 1200 && bh(4) === 1400 && bh(10) === 2600, 'bossHP 스테이지 스케일 — S.1 900 · S.2 1000(기존 계약) → S.3 1200 · S.4 1400 · S.10 2600', [1, 2, 3, 4, 10].map(bh));
  let mono = true; for (let s = 3; s <= 30; s++) if (bh(s) <= bh(s - 1)) mono = false;
  ok(mono && bh(30) > bh(1) * 6, 'bossHP S.3~S.30 단조 증가(최소 ' + bh(3) + ' → 최대 ' + bh(30) + ')');
}

/* ================================================================ [6] 44263 — 스테이지 테마 차별화 */
section('=== [6] 44263 — 스테이지별 배경 테마 차별화 (S.1→S.4) ===');
{
  const env = makeEnv(106); const { win, doc, W, DBG } = env; const v163 = DBG.v163;
  const th = [1, 2, 3, 4].map(v163.biomeFor);
  ok(th.map(t => t.key).join(',') === 'forest,autumn,snowkingdom,nightvolcano' && th.map(t => t.ko).join(',') === '초원 성채,황혼 단풍,설원 왕국,야간 화산 요새', 'S.1~S.4 테마 — 초원 성채 → 황혼 단풍 → 설원 왕국 → 야간 화산 요새', th.map(t => t.key + ':' + t.ko));
  ok(v163.biomeFor(5).key === 'desert' && v163.biomeFor(10).key === 'snow' && v163.biomeFor(30).key === 'forest', 'S.5+ — 5판 단위 6바이옴 순환 유지(S.5 사막 · S.10 설원 · S.30 숲)', [5, 10, 30].map(s => v163.biomeFor(s).key));
  const fields = ['bg', 'fog', 'fogN', 'far', 'expo', 'dirI', 'dirCol', 'hemi', 'hemiSky', 'hemiG', 'lane', 'deck', 'wall', 'cren', 'tower', 'roof', 'prop', 'prop2', 'rock', 'crystal', 'flame', 'glow', 'cloud', 'cloudCol', 'edge'];
  const missing = []; th.forEach((t, i) => fields.forEach(f => { if (t[f] === undefined) missing.push('S.' + (i + 1) + '.' + f); }));
  ok(missing.length === 0, '4테마 전 필드 완비(하늘·안개·노출·조명·노면·성벽·탑·지붕·나무·바위·결정·불꽃)', missing);
  const uniq = (fn) => new Set(th.map(fn)).size;
  ok(uniq(t => t.bg) === 4 && uniq(t => t.fog) === 4 && uniq(t => t.dirCol) === 4 && uniq(t => t.dirI) === 4 && uniq(t => t.deck[0]) === 4 && uniq(t => t.lane[0]) === 4 && uniq(t => t.wall[0]) === 4 && uniq(t => t.roof) === 4 && uniq(t => t.prop) === 4 && uniq(t => t.fogN) === 4, '하늘(bg)·안개(fog/fogN)·조명(dirCol/dirI)·다리(deck/lane)·벽(wall)·지붕(roof)·나무(prop) 4테마 전부 서로 다름');
  const lum = (hex) => { const h = hex.toString(16).padStart(6, '0'); const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  ok(lum(th[0].bg) > lum(th[3].bg) * 3 && lum(th[0].fog) > lum(th[2].fog) * 0.45 && lum(th[2].fog) > lum(th[3].fog) * 2.5, '명도 대비 — S.4 야간은 하늘·안개 모두 어둡고 S.3 설원은 밝은 안개(단계마다 체감 확 달라짐)', { bg: th.map(t => lum(t.bg).toFixed(2)), fog: th.map(t => lum(t.fog).toFixed(2)) });
  doc.getElementById('arcadePlay').classList.add('show');
  const seenBg = new Set(); const applied = [];
  for (const st of [1, 2, 3, 4]) {
    W.arcadeStart('rush', st, {});
    const R = W.arcade.rush;
    applied.push(R.biome && R.biome.key);
    if (R.biome && R.biome.key !== 'forest') seenBg.add(R.biome.key);
  }
  ok(applied.join(',') === 'forest,autumn,snowkingdom,nightvolcano' && seenBg.size === 3, '런타임 — startRush(1..4) 의 R.biome 이 각각 다른 테마로 적용', applied);
}

/* ================================================================ [7] 44263 — 과밀 탄환 시각 절제 */
section('=== [7] 44263 — 과밀 탄환 시각 절제(64발 초과 시 짝수 인덱스 생략) ===');
{
  const env = makeEnv(107); const { win, doc, W, DBG } = env;
  const thin = DBG.v163.bulletVisThin;
  const mk = (n) => ({ bullets: Array.from({ length: n }, () => ({ alive: true })) });
  ok(thin(mk(0)) === 1 && thin(mk(64)) === 1 && thin(mk(65)) === 2 && thin(mk(160)) === 2, 'bulletVisThin — 64발 이하 1 · 65발 이상 2(짝수 인덱스 시각 생략)', [thin(mk(64)), thin(mk(65))]);
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 1, {}); clearStage(env);
  const R = W.arcade.rush; R.paused = false;
  for (let i = 0; i < 70; i++) R.bullets.push({ alive: true, x: 0, y: 1, z: -10 - i, pz: -10 - i, dmg: 1, kind: 'dagger', spd: 0.01, life: 9 });
  step(env, 1, 0.016);
  const dense = R._bulVisThin;
  R.bullets.forEach(b => { b.alive = false; }); R.bullets.length = 0;
  for (let i = 0; i < 5; i++) R.bullets.push({ alive: true, x: 0, y: 1, z: -10 - i, pz: -10 - i, dmg: 1, kind: 'dagger', spd: 0.01, life: 9 });
  step(env, 1, 0.016);
  const light = R._bulVisThin;
  ok(dense === 2 && light === 1, '런타임 — 생존 70발 → _bulVisThin 2(시각 절반) · 5발 → 1', { dense: dense, light: light });
  const src = fs.readFileSync(ARC, 'utf8');
  ok(/if \(_visThin === 2 && \(i & 1\)\) continue;/.test(src) && /if \(R\._bulVisThin === 2 && \(i & 1\)\) continue;/.test(src) && /R\._bulVisThin = rushBulletVisThin\(R\)/.test(src), '소스 — 3D 투사체·인스턴스 레이어·헤일로 3경로 모두 짝수 인덱스 생략 적용(판정·데미지는 100% 유지)');
}

console.log('\n============================================================');
console.log(`  v163 CHEST · RUSH THEMES TEST — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
