/* v144 병렬 2 — 펫 서바이벌 '몬스터 웨이브!' 보스 연출 · 진화 카드 수치/짝 칩 · 초반 템포 알림 뱃지
   실행: node tests/v144-survival-evo.test.js   (jsdom + 실제 js/petland-arcade.js · js/petland-arcade-ui.js · js/petland-v144-survival-evo.js 로드)
   검증: ① node --check 2파일 ② index.html link/script 순서 ③ style-v144 CSS 계약(좌표 0px² · 카드 칩 · 보스 바 · 알림)
         ④ 순수 계산 — 카드 핵심 수치 칩 · 진화 짝 조합식(조건 충족/미충족/진화 완성/없음)
         ⑤ 실제 renderSurvivalHud 래핑 DOM — 카드 보강(수치·조합식 3아이콘·desc 숨김·멱등) · 보스 경고 띠(중간/최종/만료/모달 숨김) ·
            웨이브 배너 클래스 · 정예 등장/격파 · 보물 상자 카운트다운 · 황금 몹/보너스 · 최대 3개 · 2.4초 만료 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const ROOT = path.resolve(__dirname, '..');
const ARC = path.join(ROOT, 'js/petland-arcade.js');
const UI = path.join(ROOT, 'js/petland-arcade-ui.js');
const V144 = path.join(ROOT, 'js/petland-v144-survival-evo.js');
const CSS = path.join(ROOT, 'style-v144-survival-evo.css');
const INDEX = path.join(ROOT, 'index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- 실제 게임 파일 로더 (v127 테스트 하네스와 동일 + v144 스크립트) ---------------- */
const SV_MARKUP =
  '<div id="arcadePlay" data-game="survival"></div>' +
  '<div id="arcadeResult"></div><div id="v59Hud"></div><div id="cplFtueTip"></div>' +
  '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
  '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div>';
function makeEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' + SV_MARKUP + '</body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8'));
  const D = win.CPL;
  D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W;
  W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = (src, o) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    g.add(mesh);
    return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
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
  win.eval(fs.readFileSync(UI, 'utf8'));
  /* v144: 실제 서바이벌 DOM 골격 주입 후 new 스크립트 로드 (index.html 과 같은 순서 — arcade-ui 다음) */
  const play = win.document.getElementById('arcadePlay');
  play.innerHTML =
    '<div id="arcadeFloatLayer" aria-hidden="true"></div>' +
    '<div id="svBanner" class="sv-banner" aria-live="polite"><b></b><span></span></div>' +
    '<div id="svEvoBanner" class="sv-evobanner" aria-live="polite"><b>진화 완성!</b><span></span></div>' +
    '<div id="survivalHud" class="arc-hud on">' +
      '<div class="sv-top glass"><span id="svTimer" class="sv-timer">0:00 / 3:00</span><div class="sv-tbar"><i id="svTimerFill"></i></div><button type="button" id="svExit" class="v9-back">나가기</button></div>' +
      '<div class="sv-stats glass"><div class="sv-hp"><span>HP</span><div class="bar"><i id="svHpFill"></i></div><b id="svHp">130/130</b></div><div class="sv-xp"><b id="svLv">Lv.1</b><div class="bar"><i id="svXpFill"></i></div><span id="svGems">0 젬</span><span id="svKills">0 처치</span><span id="svGold" class="sv-gold">생존 골드 0</span></div></div>' +
      '<div id="svWeapons" class="sv-weapons"></div>' +
      '<div id="svBoss" class="sv-boss glass"><b>보스</b><div class="bar"><i id="svBossFill"></i></div><span id="svBossTxt"></span></div>' +
      '<div id="svDamageFlash" class="sv-damage"></div>' +
      '<div id="svDraft" class="sv-draft"><div class="svd-head"><b>LEVEL UP!</b><span>카드를 골라 빌드를 완성하세요</span></div><div id="svDraftEvo" class="svd-evo"></div><div id="svDraftCards" class="sv-draft-cards"></div><div id="svDraftMore" class="svd-more" aria-hidden="true">▼ 아래로 스크롤 · 카드 더보기</div></div>' +
      '<div id="svChest" class="sv-chest"><b class="svc-title">보물 상자!</b><div id="svChestReels" class="sv-reels"><span class="reel">코인</span></div><div id="svChestResult" class="sv-chest-result"></div><button type="button" id="svChestSpin" class="cp-btn big">돌리기!</button></div>' +
      '<div id="svOffer" class="sv-offer"><div class="svo-card"><div class="svo-btns"><button type="button" data-sv-offer="settle">정산</button></div></div></div>' +
    '</div>';
  win.eval(fs.readFileSync(V144, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, AUI: D.UI.arcade, DBG: W.arcadeDebug, V: W.V144, play, advance(ms) { _vnow += ms; } };
}
/* HUD 스냅샷 → 실제 렌더 래퍼 호출 (가상 시계 120ms 전진으로 80ms 스로틀 무력화) */
function render(env) {
  env.advance(120);
  env.AUI.renderSurvivalHud(env.W.arcadeHud().survival);
}

/* ================================================================ [1] node --check */
console.log('=== [1] node --check ===');
{
  let okAll = true;
  for (const f of ['js/petland-v144-survival-evo.js', 'js/petland-arcade.js', 'js/petland-arcade-ui.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); }
    catch (e) { okAll = false; console.log('   syntax fail:', f, String(e.stderr || e).slice(0, 200)); }
  }
  ok(okAll, 'node --check — v144 + arcade + arcade-ui 3파일 문법 통과');
}

/* ================================================================ [2] index.html link/script 순서 */
console.log('=== [2] index.html — style-v144 link · js/petland-v144 script ===');
{
  const html = fs.readFileSync(INDEX, 'utf8');
  const i142 = html.indexOf('style-v142-combat-juice.css');
  const i144 = html.indexOf('style-v144-survival-evo.css?v=144');
  ok(i142 > 0 && i144 > i142, 'style-v144 링크가 style-v142-combat-juice 다음', { i142, i144 });
  /* v144 통합 머지: title-hud·park·cafe 스타일이 뒤에 이어진다 — v143 스타일들 뒤·</head> 앞이면 된다 */
  const i143mk = html.indexOf('style-v143-multiskill.css');
  ok(i143mk > 0 && i143mk < i144 && i144 < html.indexOf('</head>'), 'style-v144 링크가 v143 스타일들 뒤 · </head> 앞 (기존 링크 순서 유지)', { i143mk, i144 });
  const j134 = html.indexOf('js/petland-v134-weapons3d.js');
  const j144 = html.indexOf('js/petland-v144-survival-evo.js?v=144');
  ok(j134 > 0 && j144 > j134, 'petland-v144 스크립트가 petland-v134-weapons3d 다음(마지막 스크립트)');
  /* v144 통합 머지: title3d·cafe-3d 가 뒤에 이어진다 — v143-opening 뒤·</body> 앞이고 1회만 로드되면 된다 */
  ok(j144 < html.indexOf('</body>') && (html.match(/js\/petland-v144-survival-evo\.js\?v=144/g) || []).length === 1, 'petland-v144 가 v143-opening 뒤 · </body> 앞 · 1회 로드 (통합 순서)', { j144 });
  /* 기존 무접촉 파일은 이 작업에서 변경하지 않는다 — 마크업 카운트 sanity */
  ok((html.match(/id="svBossWarn"/g) || []).length === 0 && (html.match(/id="svNotiLayer"/g) || []).length === 0, 'index.html 본문 마크업 무접촉(신규 요소는 JS 런타임 생성)');
}

/* ================================================================ [3] CSS 계약 */
console.log('=== [3] style-v144 CSS 계약 — 좌표 0px² · 카드 칩 · 보스 바 · 알림 뱃지 ===');
{
  const css = fs.readFileSync(CSS, 'utf8');
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  /* ① 카드 핵심 수치 칩 */
  ok(/\.sv-card\.svc-no-desc > span:not\(\.svc-ico\) \{ display: none !important; \}/.test(flat), '① desc 숨김은 span:not(.svc-ico) 만 (아이콘 유지)');
  ok(/\.sv-card \.svc-stat \{[^}]*padding: 5px 9px !important;[^}]*line-height: 1\.28 !important;/.test(flat), '① .svc-stat 안여백 5px 9px · line-height 1.28');
  ok(/\.sv-card \.svc-stat \{[\s\S]*?text-box-trim: none !important;/.test(flat), '① .svc-stat text-box-trim: none');
  ok(/\.svc-k \{[^}]*word-break: keep-all !important;/.test(flat) && /\.svc-tx \{[^}]*word-break: keep-all !important;/.test(flat), '① 칩·진화 문구 word-break: keep-all');
  ok(/\.svc-evo \.svc-ic \{[^}]*width: 16px !important; height: 16px !important;/.test(flat), '① 진화 조합식 아이콘 16px ×3');
  ok(/\.svc-evo\.r-ready,[\s\S]*?\.svc-evo\.r-evo \{[\s\S]*?linear-gradient\(180deg, #FFF3C2 0%, #FFD86B 100%\)/.test(flat), '① 진화 가능/완성 골드 강조');
  ok(/\.sv-card\.k-evo \.svc-stat \{/.test(flat), '① 진화 카드 수치 칩 골드 톤');
  /* ② 보스 경고 띠 — 좌표 */
  const topM = flat.match(/#svBossWarn\.sv-boss-warn \{[^}]*top: calc\(var\(--v59-top, env\(safe-area-inset-top, 0px\)\) \+ (\d+)px\) !important;/);
  ok(!!topM && +topM[1] === 234, '② 경고 띠 top = safe + 234px', topM && topM[1]);
  /* 실측 상단 HUD 좌표(390×844): ← 104~136 · 슬롯 148~184 (v105 --hud-r*) · 플로트 118~146 · 배너 190~224 (v138) */
  const ribbonTop = 234, ribbonBot = ribbonTop + 56;
  ok(ribbonTop - (104 + 32) >= 4, '② 경고 띠 ↔ ← 버튼 0px² (234 - 136 = ' + (ribbonTop - 136) + 'px)');
  ok(ribbonTop - (148 + 36) >= 4, '② 경고 띠 ↔ v59 슬롯 0px² (234 - 184 = ' + (ribbonTop - 184) + 'px)');
  ok(ribbonTop - (118 + 28) >= 4, '② 경고 띠 ↔ 플로트 알약 0px² (234 - 146 = ' + (ribbonTop - 146) + 'px)');
  ok(ribbonTop - (190 + 34) >= 4, '② 경고 띠 ↔ 배너 0px² (234 - 224 = ' + (ribbonTop - 224) + 'px)');
  ok(/display: none !important;/.test(flat) && /#svBossWarn\.sv-boss-warn\.on \{ display: flex !important; animation: v144BossWarnIn/.test(flat), '② 경고 띠 기본 숨김 → .on flex + 등장 애니메이션');
  ok(/\.svbw-kick \{[^}]*background: #FFD45E !important; color: #6A1200 !important;/.test(flat) && /\.svbw-title \{[^}]*font-size: 16px !important;/.test(flat), '② WARNING 골드 배지 + 보스 출현! 16px');
  ok(/#svBossWarn\.final \{/.test(flat) && /#svBossWarn\.final \.svbw-kick \{/.test(flat), '② 최종 보스 크림슨+골드 변형');
  /* ③ 웨이브 배너 */
  ok(/\.sv-banner\.wave\.on \{[\s\S]*?border-color: rgba\(255, 214, 102, \.92\) !important;[\s\S]*?animation: v144WaveGlow/.test(flat), '③ .sv-banner.wave.on 앰버 링 + 글로우 펄스');
  /* ④ 보스 HP 바 — 위치·높이 불변, 색만 */
  ok(!/#svBoss(?![A-Za-z])[^{]*\{[^}]*(?:^|[;\s])(bottom|top|height):/.test(flat), '④ #svBoss 규칙은 위치·높이를 건드리지 않음 (v142 bottom +53px 유지)');
  ok(/#svBoss#svBoss \.bar i \{[\s\S]*?linear-gradient\(90deg, #E02B2B 0%, #FF6A3D 55%, #FFD45E 100%\)/.test(flat), '④ 보스 HP 필 빨강→금빛 그라데이션');
  ok(/#svBoss#svBoss\.final \.bar i \{[\s\S]*?linear-gradient\(90deg, #7A0F2A 0%, #E84545 38%, #FFB43A 72%, #FFE066 100%\)/.test(flat), '④ 최종 보스 필 크림슨→골드');
  /* ⑤ 알림 뱃지 */
  const nTopM = flat.match(/#svNotiLayer\.sv-noti-layer \{[^}]*top: calc\(var\(--v59-top, env\(safe-area-inset-top, 0px\)\) \+ (\d+)px\) !important;/);
  ok(!!nTopM && +nTopM[1] === 300, '⑤ 알림 레이어 top = safe + 300px', nTopM && nTopM[1]);
  ok(300 - ribbonBot >= 4, '⑤ 알림 레이어 ↔ 경고 띠 0px² (300 - 290 = ' + (300 - ribbonBot) + 'px)');
  ok(/#svNotiLayer\.sv-noti-layer \{[^}]*right: 10px !important;[^}]*pointer-events: none !important;/.test(flat), '⑤ 우측 정렬 · 터치 간섭 0(pointer-events none)');
  ok(/\.sv-noti \{[\s\S]*?padding: 5px 10px 5px 6px !important;/.test(flat) && /\.sv-ni-tx \{[^}]*word-break: keep-all !important;/.test(flat), '⑤ 뱃지 안여백 · 문구 keep-all');
  ok(/\.sv-noti\.tone-elite \{/.test(flat) && /\.sv-noti\.tone-chest \{/.test(flat), '⑤ 정예(퍼플)·보물 상자(골드) 톤');
  /* 종료·다른 게임 잔상 0 */
  ok(/#arcadePlay:not\(\.show\) #svBossWarn/.test(flat) && /#arcadePlay:not\(\[data-game="survival"\]\) #svNotiLayer \{ display: none !important; \}/.test(flat), '⑤ 서바이벌 show 중에만 표시(잔상 0)');
}

/* ================================================================ [4] 순수 계산 — 카드 수치 · 진화 짝 */
console.log('=== [4] 순수 계산 — 핵심 수치 칩 · 진화 짝 조합식 ===');
{
  const env = makeEnv(1); const { V, W } = env;
  ok(!!V && typeof V.statChips === 'function' && typeof V.evoHint === 'function' && V.WARN_TOP === 234 && V.NOTI_TOP === 300, 'W.V144 훅 노출(statChips·evoHint·좌표)', { warn: V.WARN_TOP, noti: V.NOTI_TOP });
  const svA = { levelups: 1, weapons: [{ id: 'slash', lvl: 1, evolved: false }, { id: 'holy', lvl: 2, evolved: false }], passives: {} };
  let c = V.statChips({ kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.2' }, svA);
  ok(c.length === 2 && c[0].k === '피해' && c[0].v === '+88%' && c[1].k === '범위' && c[1].v === '+33%', '성스러운 베기 Lv.1→2 — 피해 +88% · 범위 +33%', c);
  c = V.statChips({ kind: 'wup', wid: 'holy', title: '회전 성검 Lv.3' }, svA);
  ok(c[0].v === '+50%' && c[1].v === '+20%', '회전 성검 Lv.2→3 — 피해 +50% · 범위 +20%', c);
  c = V.statChips({ kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.2' }, { weapons: [], passives: {} });
  ok(c[0].v === '+88%' && c[1].v === '+33%', '보유 목록 비어도 제목 Lv.N 으로 계산', c);
  c = V.statChips({ kind: 'wnew', wid: 'arrow', title: '관통 화살 비 습득' }, svA);
  ok(c.length === 2 && c[0].k === '피해' && c[0].v === '9' && c[1].k === '범위' && c[1].v === '11m', '신규 무기 관통 화살 비 — 피해 9 · 범위 11m', c);
  c = V.statChips({ kind: 'wnew', wid: 'aura', title: '달빛 오라 습득' }, svA);
  ok(c[0].v === '4' && c[1].v === '1.5m', '신규 무기 달빛 오라 — 피해 4 · 범위 1.5m', c);
  c = V.statChips({ kind: 'pup', pid: 'might', title: '힘의 문장 Lv.1' }, svA);
  ok(c.length === 1 && c[0].k === '피해' && c[0].v === '+16%', '패시브 힘의 문장 — 피해 +16%', c);
  const pk = Object.keys(V.PASSIVE_CHIPS);
  let allChips = pk.length === 8;
  for (const p of pk) { const cc = V.statChips({ kind: 'pup', pid: p, title: 'x' }, svA); if (!cc.length || cc.some(x => !x.k || !x.v)) allChips = false; }
  ok(allChips, '패시브 8종 모두 비어있지 않은 수치 칩 (magnet·clover 포함)', pk.length);
  c = V.statChips({ kind: 'evo', wid: 'slash', title: '진화! 천상의 검기' }, svA);
  ok(c.length === 1 && c[0].k === '진화' && c[0].v === '각성', '진화 카드 — 진화 각성 칩', c);

  /* 진화 짝 — 미충족(pair) · 조건 충족(ready) · 진화 완성(evo) · 없음(null) */
  let h = V.evoHint({ kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.2', pair: false }, svA);
  ok(h && h.state === 'pair' && h.wid === 'slash' && h.pid === 'might' && h.text === '힘의 문장', '무기 카드(짝 패시브 부족) → pair · 짝 이름 "힘의 문장"', h && { state: h.state, text: h.text });
  ok(V.artName('slash', false) === 'holy_slash' && V.artName('might', false) === 'power' && V.artName('slash', true) === 'celestial_slash', '조합식 아이콘 아트 — holy_slash + power = celestial_slash');
  h = V.evoHint({ kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.3', pair: true }, { weapons: [{ id: 'slash', lvl: 2, evolved: false }], passives: { might: 2 } });
  ok(h && h.state === 'ready' && h.text === '진화 가능!', 'Lv.2→3 + 짝 패시브 Lv.2 → ready "진화 가능!"', h && { state: h.state, text: h.text });
  h = V.evoHint({ kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.3', pair: false }, { weapons: [{ id: 'slash', lvl: 2, evolved: false }], passives: { might: 1 } });
  ok(h && h.state === 'pair' && h.text === '힘의 문장', '짝 패시브 Lv.1 → 아직 pair', h && h.text);
  h = V.evoHint({ kind: 'wnew', wid: 'holy', title: '회전 성검 습득' }, svA);
  ok(h && h.state === 'pair' && h.pid === 'might' && h.text === '힘의 문장', '신규 무기여도 진화 짝 안내(회전 성검 → 힘의 문장)', h && { state: h.state, text: h.text });
  h = V.evoHint({ kind: 'pup', pid: 'might', title: '힘의 문장 Lv.2' }, { weapons: [{ id: 'holy', lvl: 3, evolved: false }], passives: { might: 1 } });
  ok(h && h.state === 'ready' && h.wid === 'holy' && h.text === '진화 가능!', '패시브 카드(보유 회전 성검 Lv.3 · 현재 Lv.1→2) → ready', h && { state: h.state, text: h.text, wid: h.wid });
  h = V.evoHint({ kind: 'pup', pid: 'might', title: '힘의 문장 Lv.1' }, { weapons: [{ id: 'holy', lvl: 2, evolved: false }], passives: {} });
  ok(h && h.state === 'pair' && h.wid === 'holy' && h.text === '회전 성검', '패시브 카드(보유 무기 Lv.2) → pair · 보유 무기 이름', h && { state: h.state, text: h.text });
  h = V.evoHint({ kind: 'pup', pid: 'blast', title: '폭발의 보주 Lv.1' }, svA);
  ok(h && h.state === 'pair' && h.wid === 'bolt' && h.text === '폭발 화염구', '패시브 폭발의 보주 → 미보유 진화 무기 "폭발 화염구"', h && h.text);
  h = V.evoHint({ kind: 'pup', pid: 'magnet', title: '자석 문장 Lv.1' }, svA);
  ok(h === null, '진화 무기 없는 패시브(magnet) → 짝 칩 없음');
  h = V.evoHint({ kind: 'wup', wid: 'whip', title: '달빛 채찍 Lv.2' }, svA);
  ok(h === null, '진화 없는 무기(달빛 채찍) → 짝 칩 없음');
  h = V.evoHint({ kind: 'evo', wid: 'slash', title: '진화! 천상의 검기' }, svA);
  ok(h && h.state === 'evo' && h.text === '진화 완성!' && h.evoName === '천상의 검기', '진화 카드 → evo "진화 완성!"', h && { state: h.state, text: h.text });
}

/* ================================================================ [5] 실제 renderSurvivalHud 래핑 DOM */
console.log('=== [5-A] 레벨업 3택 카드 보강 — 수치 칩 · 진화 조합식 · desc 숨김 · 멱등 ===');
{
  const env = makeEnv(2); const { doc, W, AUI, DBG, V, play } = env;
  ok(V && V.installed() === true && AUI.renderSurvivalHud !== undefined, '로드 즉시 UI.arcade.renderSurvivalHud 래핑 설치');
  play.classList.add('show'); play.setAttribute('data-game', 'survival');
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' }); DBG.svGod(true);
  const S = W.arcade.sv;
  render(env);
  ok(!!doc.getElementById('svBossWarn') && !doc.getElementById('svBossWarn').classList.contains('on'), '첫 렌더 — 경고 띠 생성 · 기본 숨김');
  ok(!!doc.getElementById('svNotiLayer'), '알림 레이어 생성');

  S.weapons = [{ id: 'slash', lvl: 1, evolved: false, cdT: 0 }, { id: 'holy', lvl: 2, evolved: false, cdT: 0 }];
  S.passives = { might: 1 };
  S.levelups = 1;
  S.draft = { cards: [
    { kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.2', desc: '피해·범위 증가', icon: 'sword', pair: false },
    { kind: 'pup', pid: 'blast', title: '폭발의 보주 Lv.1', desc: '무기 범위 +12%', icon: 'passive', pair: false },
    { kind: 'wnew', wid: 'holy', title: '회전 성검 습득', desc: '새 무기 +1', icon: 'sword' }
  ] };
  S.paused = 'draft';
  render(env);
  const draft = doc.getElementById('svDraft');
  const cards = doc.querySelectorAll('#svDraftCards .sv-card');
  ok(draft.classList.contains('on') && cards.length === 3, '#svDraft 열림 · 카드 3장', cards.length);
  /* card 0 — wup slash Lv.1→2 */
  const c0 = cards[0];
  ok(c0.classList.contains('svc-no-desc') && c0.getAttribute('data-svc') === '1', '카드0 desc 숨김 클래스 · 보강 표식');
  const s0 = c0.querySelectorAll('.svc-stat');
  ok(s0.length === 2 && s0[0].textContent === '피해+88%' && s0[1].textContent === '범위+33%', '카드0 수치 칩 — 피해+88% · 범위+33%', Array.from(s0).map(x => x.textContent));
  ok(!c0.querySelector('.svc-stat span, .svc-stat em, .svc-stat b, .svc-stat i'), '카드0 수치 칩 내부에 기존 .sv-card span/em 스타일 태그 없음(div 만)');
  const e0 = c0.querySelector('.svc-evo');
  ok(!!e0 && e0.classList.contains('r-pair') && e0.querySelector('.svc-tx').textContent === '힘의 문장', '카드0 진화 짝 칩 — pair · "힘의 문장"', e0 && e0.querySelector('.svc-tx').textContent);
  const im0 = e0.querySelectorAll('.svc-ic');
  ok(im0.length === 3 && /survival-aqua\/holy_slash\.webp\?v=144$/.test(im0[0].getAttribute('src')) && /survival-aqua\/power\.webp\?v=144$/.test(im0[1].getAttribute('src')) && /survival-aqua\/celestial_slash\.webp\?v=144$/.test(im0[2].getAttribute('src')), '카드0 조합식 아이콘 3개 — holy_slash + power = celestial_slash', Array.from(im0).map(x => x.getAttribute('src').split('/').pop()));
  ok(c0.lastElementChild.tagName === 'EM' && c0.lastElementChild.textContent === '무기', '카드0 마지막 <em>무기</em> 유지(원본 구조 보존)');
  /* card 1 — pup blast */
  const c1 = cards[1];
  ok(c1.querySelector('.svc-stat').textContent === '범위+12%' && c1.classList.contains('svc-no-desc'), '카드1 패시브 수치 칩 — 범위+12%', c1.querySelector('.svc-stat').textContent);
  const e1 = c1.querySelector('.svc-evo');
  ok(!!e1 && e1.classList.contains('r-pair') && e1.querySelector('.svc-tx').textContent === '폭발 화염구' && e1.querySelectorAll('.svc-ic').length === 3, '카드1 진화 짝 칩 — "폭발 화염구" + 아이콘 3개', e1 && e1.querySelector('.svc-tx').textContent);
  ok(c1.lastElementChild.tagName === 'EM' && c1.lastElementChild.textContent === '패시브', '카드1 <em>패시브</em> 유지');
  /* card 2 — wnew holy */
  const c2 = cards[2];
  const s2 = c2.querySelectorAll('.svc-stat');
  ok(s2.length === 2 && s2[0].textContent === '피해9' && s2[1].textContent === '범위3.2m', '카드2 신규 무기 수치 — 피해9 · 범위3.2m', Array.from(s2).map(x => x.textContent));
  ok(c2.querySelector('.svc-evo .svc-tx').textContent === '힘의 문장' && /celestial_sword\.webp\?v=144$/.test(c2.querySelectorAll('.svc-evo .svc-ic')[2].getAttribute('src')), '카드2 신규 무기 진화 짝 — 힘의 문장 · 진화 아이콘 celestial_sword');
  /* 멱등 — 같은 초안에서 다시 render 해도 노드 재생성 0 */
  const ref0 = s0[0], refEvo = e0;
  render(env); render(env);
  ok(cards[0].querySelector('.svc-stat') === ref0 && cards[0].querySelector('.svc-evo') === refEvo && doc.querySelectorAll('#svDraftCards .svc-stat').length === 5, '같은 초안 재렌더 — 노드 재생성 0(멱등)', doc.querySelectorAll('#svDraftCards .svc-stat').length);

  /* 두 번째 초안 — ready/evo/pup */
  S.weapons = [{ id: 'slash', lvl: 2, evolved: false, cdT: 0 }];
  S.passives = { might: 2 };
  S.levelups = 2;
  S.draft = { cards: [
    { kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.3', desc: '다음 레벨에 「천상의 검기」 진화 가능!', icon: 'sword', pair: true },
    { kind: 'evo', wid: 'slash', title: '진화! 천상의 검기', desc: '전방을 가르는 거대 황금 검기', icon: 'star', evolved: true },
    { kind: 'pup', pid: 'might', title: '힘의 문장 Lv.3', desc: '모든 피해 +16%', icon: 'passive', pair: false }
  ] };
  render(env);
  const cards2 = doc.querySelectorAll('#svDraftCards .sv-card');
  ok(cards2.length === 3 && cards2[0].getAttribute('data-svc') === '1', '새 초안 — 원본 재렌더 후 즉시 재보강', cards2.length);
  const w2 = cards2[0];
  const ws2 = w2.querySelectorAll('.svc-stat');
  ok(ws2[0].textContent === '피해+53%' && ws2[1].textContent === '범위+25%', '카드0 Lv.2→3 수치 — 피해+53% · 범위+25%', Array.from(ws2).map(x => x.textContent));
  ok(w2.querySelector('.svc-evo').classList.contains('r-ready') && w2.querySelector('.svc-evo .svc-tx').textContent === '진화 가능!', '카드0 조건 충족 → r-ready "진화 가능!"');
  const ev = cards2[1];
  ok(!ev.classList.contains('svc-no-desc') && ev.querySelector('.svc-stat').textContent === '진화각성', '진화 카드 — desc 유지 · "진화 각성" 칩', ev.querySelector('.svc-stat').textContent);
  const eh = ev.querySelector('.svc-evo');
  ok(eh.classList.contains('r-evo') && eh.querySelector('.svc-tx').textContent === '진화 완성!' && eh.querySelectorAll('.svc-ic').length === 1 && /celestial_slash\.webp\?v=144$/.test(eh.querySelector('.svc-ic').getAttribute('src')), '진화 카드 — r-evo "진화 완성!" · 진화 아이콘 1개');
  ok(cards2[2].querySelector('.svc-evo').classList.contains('r-pair') && cards2[2].querySelector('.svc-evo .svc-tx').textContent === '성스러운 베기', '카드2 패시브(무기 Lv.2) → pair · "성스러운 베기"');
  /* 패시브 ready — 보유 무기 Lv.3 · 현재 Lv.1 */
  S.weapons = [{ id: 'holy', lvl: 3, evolved: false, cdT: 0 }]; S.passives = { might: 1 }; S.levelups = 3;
  S.draft = { cards: [{ kind: 'pup', pid: 'might', title: '힘의 문장 Lv.2', desc: '모든 피해 +16%', icon: 'passive', pair: false }] };
  render(env);
  ok(doc.querySelector('#svDraftCards .svc-evo').classList.contains('r-ready') && doc.querySelector('#svDraftCards .svc-evo .svc-tx').textContent === '진화 가능!', '패시브 카드(무기 Lv.3 · Lv.1→2) → r-ready "진화 가능!"');
  S.paused = null; S.draft = null;
  render(env);
  ok(!draft.classList.contains('on'), '초안 닫힘 → #svDraft on 해제');
}

console.log('=== [5-B] 보스 등장 경고 띠 — WARNING · 보스 출현! + 이름 · 최종 변형 · 만료 · 모달 숨김 ===');
{
  const env = makeEnv(3); const { doc, W, DBG, play } = env;
  play.classList.add('show'); play.setAttribute('data-game', 'survival');
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' }); DBG.svGod(true);
  const S = W.arcade.sv;
  render(env);
  /* 중간 보스 */
  S.t = 20; S.preBossWarned = true; S.bossT = 0.05; S.bossN = 0; S.boss = null;
  DBG.svStep(4, 0.016);
  ok(!!S.boss && S.bossName === '중간 보스 · 오크 대장' && S.bossFinal === false, '중간 보스 스폰 확인', { boss: !!S.boss, name: S.bossName });
  render(env);
  const warn = doc.getElementById('svBossWarn');
  ok(warn.classList.contains('on') && !warn.classList.contains('final'), '보스 스폰 → 경고 띠 .on (중간)');
  ok(warn.querySelector('.svbw-kick').textContent === 'WARNING' && warn.querySelector('.svbw-sep').textContent === '·' && warn.querySelector('.svbw-title').textContent === '보스 출현!', '경고 띠 문구 — WARNING · 보스 출현!', warn.textContent);
  ok(warn.querySelector('.svbw-name').textContent === '중간 보스 · 오크 대장', '경고 띠 보스 이름 — 중간 보스 · 오크 대장');
  ok(doc.getElementById('svBoss').classList.contains('on'), '#svBoss.on 동시 표시(체력 바)');
  /* 만료 2.6초 */
  env.advance(2700); render(env);
  ok(!warn.classList.contains('on'), '2.7초 뒤 경고 띠 자동 해제');
  /* 보스 격파 → 다음 보스(최종) */
  DBG.svKills();
  ok(S.boss === null && S.bossKills >= 1, '보스 격파(다음 보스 키 변경 준비)', { bossKills: S.bossKills });
  render(env);
  ok(!warn.classList.contains('on'), '보스 격파 직후 경고 띠 꺼짐');
  S.t = 100; S.bossN = 1; S.mode = 'quick'; S.preBossWarned = true; S.bossT = 0.05;
  DBG.svStep(4, 0.016);
  ok(!!S.boss && S.bossFinal === true && S.bossName === '최종 보스 · 수호자 왕', '최종 보스 스폰 확인', { name: S.bossName, fin: S.bossFinal });
  render(env);
  ok(warn.classList.contains('on') && warn.classList.contains('final'), '최종 보스 → 경고 띠 .on.final');
  ok(warn.querySelector('.svbw-kick').textContent === 'FINAL WARNING' && warn.querySelector('.svbw-name').textContent === '최종 보스 · 수호자 왕', '최종 — FINAL WARNING · 최종 보스 · 수호자 왕');
  /* 웨이브 전환 배너 클래스 */
  S.banner = { text: '웨이브 3!', sub: '', kind: 'wave', t: 0, dur: 4 };
  render(env);
  const bn = doc.getElementById('svBanner');
  ok(bn.classList.contains('on') && bn.classList.contains('wave') && bn.querySelector('b').textContent === '웨이브 3!', '웨이브 전환 배너 — #svBanner.on.wave (CSS 앰버 링/글로우)', bn.className);
  S.banner = null; render(env);
  /* 모달(이어가기 제안) 중에는 숨김 */
  S.paused = 'offer'; S.offer = {};
  render(env);
  ok(!warn.classList.contains('on') && doc.getElementById('svNotiLayer').classList.contains('is-hidden'), '모달(이어가기) 중 — 경고 띠 숨김 · 알림 레이어 숨김');
  S.paused = null; S.offer = null;
  render(env);
  ok(!doc.getElementById('svNotiLayer').classList.contains('is-hidden'), '모달 닫힘 — 알림 레이어 표시 복귀');
}

console.log('=== [5-C] 초반 템포 알림 뱃지 — 정예 등장/격파 · 보물 상자 카운트다운 · 황금 몹/보너스 · 최대 3 · 2.4초 만료 ===');
{
  const env = makeEnv(4); const { doc, W, DBG, play } = env;
  play.classList.add('show'); play.setAttribute('data-game', 'survival');
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' }); DBG.svGod(true);
  const S = W.arcade.sv;
  render(env);
  const layer = doc.getElementById('svNotiLayer');
  const notis = () => Array.from(layer.querySelectorAll('.sv-noti'));
  ok(layer && notis().length === 0, '시작 직후 알림 0');
  /* 정예 등장 */
  DBG.svSpawnAt('warrior', 2, 1, { elite: true });
  render(env);
  let ns = notis();
  ok(ns.length === 1 && ns[0].classList.contains('tone-elite') && ns[0].querySelector('.sv-ni-k').textContent === 'ELITE' && ns[0].querySelector('.sv-ni-tx').textContent === '정예 몬스터 등장!', '정예 등장 → 뱃지 "ELITE · 정예 몬스터 등장!"', ns.map(x => x.textContent));
  ok(/crown_rank\.png\?v=144$/.test(ns[0].querySelector('.sv-ni-img').getAttribute('src')), '정예 등장 아이콘 chibi crown_rank');
  /* 같은 정예 재렌더 — 중복 알림 0 */
  render(env); render(env);
  ok(notis().length === 1, '같은 정예 재렌더 — 중복 알림 0');
  /* 정예 격파 */
  DBG.svKills();
  render(env);
  ns = notis();
  ok(ns.some(x => x.querySelector('.sv-ni-k').textContent === 'ELITE 처치' && x.querySelector('.sv-ni-tx').textContent === '정예 격파! 보너스 골드'), '정예 격파 → 뱃지 "ELITE 처치 · 정예 격파! 보너스 골드"', ns.map(x => x.textContent));
  /* 만료 */
  env.advance(2600); render(env);
  ok(notis().length === 0, '2.6초 뒤 알림 만료 0');
  /* 보물 상자 — 카운트다운 뱃지 */
  S.chest = null; if (S.chestMesh) S.chestMesh.visible = false;
  DBG.svSpawnChest();
  render(env);
  let chestN = layer.querySelector('.sv-noti.tone-chest');
  ok(!!chestN && chestN.querySelector('.sv-ni-k').textContent === '보물 상자' && chestN.querySelector('.sv-ni-tx').textContent === '열기까지' && /^\d+초$/.test(chestN.querySelector('.sv-ni-v').textContent), '보물 상자 등장 → "보물 상자 · 열기까지 N초" 뱃지', chestN && chestN.textContent);
  ok(/chest_treasure\.png\?v=144$/.test(chestN.querySelector('.sv-ni-img').getAttribute('src')), '보물 상자 뱃지 아이콘 chibi chest_treasure');
  const v1 = parseInt(chestN.querySelector('.sv-ni-v').textContent, 10);
  S.chest.t = 12.8; /* ~1.2초 경과와 동일(상자 픽업 방지 — updateStepping 없이) */
  render(env);
  chestN = layer.querySelector('.sv-noti.tone-chest');
  const v2 = chestN ? parseInt(chestN.querySelector('.sv-ni-v').textContent, 10) : -1;
  ok(chestN && v2 < v1 && chestN === layer.firstChild, '보물 상자 카운트다운 감소 · 레이어 맨 위 고정', { v1, v2 });
  env.advance(3000); render(env);
  ok(!!layer.querySelector('.sv-noti.tone-chest'), '상자 남아 있으면 3초 지나도 카운트다운 유지(자가 만료 아님)');
  S.chest = null; if (S.chestMesh) S.chestMesh.visible = false;
  render(env);
  ok(!layer.querySelector('.sv-noti.tone-chest'), '상자 사라짐 → 카운트다운 뱃지 제거');
  /* 돌발 황금 몹 등장 → 보너스 획득 */
  S.bonusMob = null; S.bonusMobT = 0.01; S.bonusFlip = 0; S.bonusLog = null;
  DBG.svStep(2, 0.016);
  ok(!!S.bonusMob && S.bonusMob.bonusKind === 'golden', '돌발 황금 몹 스폰', S.bonusMob && S.bonusMob.bonusKind);
  render(env);
  ns = notis();
  ok(ns.some(x => x.querySelector('.sv-ni-k').textContent === '보너스' && x.querySelector('.sv-ni-tx').textContent === '황금 몹 등장!'), '황금 몹 등장 → 뱃지 "보너스 · 황금 몹 등장!"', ns.map(x => x.textContent));
  DBG.svKills(); /* 황금 몹 처치 → svGrantBonus */
  ok(!!S.bonusLog && (S.bonusMobsKilled || 0) >= 1, '황금 몹 처치 → bonusLog 기록', S.bonusLog);
  render(env);
  ns = notis();
  const bN = ns.filter(x => x.querySelector('.sv-ni-k').textContent === '보너스 획득!')[0];
  ok(!!bN && /^\+\d+ 코인$/.test(bN.querySelector('.sv-ni-v').textContent) && ['전체 젬 흡입!', '주변 폭발!', '체력 회복!'].indexOf(bN.querySelector('.sv-ni-tx').textContent) >= 0, '보너스 획득 → "보너스 획득! · 효과 · +N 코인"', bN && bN.textContent);
  ok(/coin\.png\?v=144$/.test(bN.querySelector('.sv-ni-img').getAttribute('src')), '보너스 획득 아이콘 chibi coin');
  /* 최대 3개 캡 */
  env.advance(2600); render(env);
  for (let i = 0; i < 4; i++) DBG.svSpawnAt('warrior', 1 + i * 0.2, 1, { elite: true });
  render(env);
  ok(notis().length === 3, '한꺼번에 4건이어도 동시 최대 3개', notis().length);
  ok(notis().every(x => x.classList.contains('tone-elite')), '남은 알림은 최신 정예들');
  /* 만료 후 0 */
  env.advance(2500); render(env);
  ok(notis().length === 0, '2.5초 뒤 모두 만료');
  /* 종료 → 정리 */
  DBG.svSpawnAt('warrior', 1, 1, { elite: true }); render(env);
  ok(notis().length >= 1, '종료 직전 알림 존재');
  S.over = true; render(env);
  ok(notis().length === 0 && !doc.getElementById('svBossWarn').classList.contains('on'), '게임 종료(over) → 알림 0 · 경고 띠 해제');
}

console.log('');
console.log('============================================================');
console.log(`  v144 SURVIVAL EVO TEST — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) console.log('  FAILS: ' + FAILS.join(' | '));
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
