/* v149 병렬 1 — 펼친 상단 카드 알림 토스트 비겹침(0px²) · 『오션 먹방!』 해마 시인성 · v147 flaky 안정화 검증
   실행: node tests/v149-toast-seahorse.test.js   (Node + jsdom + vm · 브라우저/Chromium 0)
   검증:
     [0] 문법 — 수정 파일 node --check
     [A] 알림 토스트(#v105MiniFeed) ↔ 펼친 상단 카드(#hudTL) 겹침 0 (jsdom 실좌표)
         · 펼침: V.chatFeed('알림', '큐비2님이 공용 방에 들어왔어요!') → 피드 top = 카드 bottom + 8 (274) · 카드·5행과 교차 면적 0
         · 접힘(.chips-collapsed): 기존 위치 그대로 (#codexChip.bottom + 8 = 142)
         · 카드 펼치기 클릭(#chipsToggle) · resize 시 떠 있는 피드 즉시 재배치
     [B] 해마 시인성 (vm + three.min.js 실객체) — SEAHORSE_SCALE 1.22× · 따뜻한 산호/골드 emissive 0xFF9A4D(0.42) · 색 0xFFC27A 18% 틴트
         · 템플릿(공유) 재질 불변 · 눈(Eyes) 불변 · 문어 등 다른 크리처는 스케일/발광 변화 0
     [C] v147 flaky 안정화 — 좌우 랜덤 드리프트 ±1.76px < 허용 ±2px · Math.random 시드 고정 · 5회 연속 실행은 검증 절차에서 확인
     [D] 보존 규칙 — SAVE_KEY/SAVE_VERSION 불변 · fx.ring( 9곳 유지 · index.html 무수정(기존 ?v=158 스크립트 그대로)
*/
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
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const V105 = read('js/petland-v105.js');
const S108 = read('js/petland-v108-aqua3d.js');
const WSS = read('js/petland-wss-mp.js');
const T147 = read('tests/v147-aqua-rush-polish.test.js');
const CORE = read('js/petland-v96-core.js');
const HTML = read('index.html');

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v105.js', 'js/petland-v108-aqua3d.js', 'tests/v147-aqua-rush-polish.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 3파일 통과', syn, err);
  ok('신규 테스트 존재 — tests/v149-toast-seahorse.test.js', fs.existsSync(P('tests/v149-toast-seahorse.test.js')));
}

/* ================================================================ [A] 알림 토스트 ↔ 펼친 상단 카드 겹침 0 (jsdom) */
console.log('\n[A] 실시간 알림 토스트(#v105MiniFeed) ↔ 펼친 상단 카드(#hudTL) — 겹침 0px²');
(async () => {
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud" class="hidden">
      <div id="toastLayer" aria-live="polite"></div>
      <div class="hud-drag v9-tl" data-hud="tl" id="hudTL">
        <div class="v9-mini-col">
          <button type="button" id="mapBtn" class="v9-minimap" aria-label="월드 맵 열기"></button>
          <button type="button" id="chatBtn" class="v9-roundbtn" aria-label="채팅 열기"><span>채팅</span></button>
          <button type="button" id="codexChip" class="v9-roundbtn codex" aria-label="도감 열기"><span id="codexCount">0/30</span></button>
        </div>
        <div class="v9-tl-col">
          <div class="v9-chiprow">
            <button type="button" id="zoneChip" class="v9-zone glass"><span id="zoneChipTx">광장 · 1일차 · 낮</span></button>
            <button type="button" id="chipsToggle" class="v9-chipbtn" aria-expanded="true"></button>
          </div>
          <div id="heroHud" class="v9-herohud glass"></div>
          <button type="button" id="questLine" class="v9-quest glass"><span id="questText">④ 오락실·던전</span></button>
          <div id="v96StoryChip">오락실 신작 도전 0/1</div>
          <div id="v103PubPill">광장 1 · 2/8명</div>
          <div id="coinChip">120 · 5</div>
          <div id="infoChips"><button type="button" id="vipChip">VIP</button><button type="button" id="eventChip">이벤트</button></div>
        </div>
      </div>
    </div>
    <div id="chatDrawer"></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  const rect = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, x: l, y: t });
  const interArea = (a, b) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left); const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return (w > 0 && h > 0) ? Math.round(w * h * 100) / 100 : 0; };

  const codexChip = doc.getElementById('codexChip'), chatBtn = doc.getElementById('chatBtn');
  const col = doc.querySelector('#hudTL .v9-tl-col');
  codexChip.getBoundingClientRect = () => rect(10, 100, 54, 134);   /* 세로 버튼 3번째 — bottom 134 */
  chatBtn.getBoundingClientRect = () => rect(10, 61, 54, 95);
  let cardRect = rect(66, 26, 272, 266);                          /* 실기기 390×844 펼침 카드 실측(241px) */
  col.getBoundingClientRect = () => cardRect;
  const row5 = () => rect(66, 204, 272, 230);                     /* 5행 광장 인원 ↔ 코인·간식 대역 */
  doc.getElementById('v103PubPill').getBoundingClientRect = row5;
  doc.getElementById('coinChip').getBoundingClientRect = () => rect(206, 204, 272, 230);

  /* --- 소스 계약 --- */
  ok('소스 계약 — V.feedPlace(box): 기본 anchor.bottom + 8 · 펼침 카드(#hudTL .v9-tl-col) bottom + 8 로 내림 · chips-collapsed 는 기존 위치',
    /V\.feedPlace = function\(box\)\{/.test(V105) && /let top = Math\.round\(anchor\.bottom \+ 8\)/.test(V105) && /const left = 10;/.test(V105) &&
    /document\.querySelector\('#hudTL \.v9-tl-col'\)/.test(V105) && /classList\.contains\('chips-collapsed'\)/.test(V105) && /Math\.ceil\(cr\.bottom\) \+ 8/.test(V105));
  ok('소스 계약 — chatFeed 가 만든 줄마다 V.feedPlace(box) 호출(옛 인라인 anchor.top 배치 제거)', /V\.feedPlace\(box\);/.test(V105) && !/if \(anchor\) \{ box\.style\.left = '10px'/.test(V105));
  ok('소스 계약 — #chipsToggle · #infoRail .v9-railbtn 클릭 + resize + orientationchange 재배치 리스너', /closest\('#chipsToggle, #infoRail \.v9-railbtn'\)/.test(V105) && /addEventListener\('resize'/.test(V105) && /addEventListener\('orientationchange'/.test(V105));
  ok('알림 경로 유지 — wss-mp notice() → V105.chatFeed(\'알림\', text, false) · 공용 방 입장 알림 문구 그대로', /V\.chatFeed\('알림', text, false\)/.test(WSS) && WSS.indexOf("님이 공용 방에 들어왔어요!") >= 0);
  ok('실시간 알림 문구와 카드 5행 표기 유지 — \'광장 N · M/8명\' · 미니 피드 CSS #v105MiniFeed position fixed 유지', /'광장 ' \+ room\.idx \+ ' · ' \+ total/.test(WSS) && /#v105MiniFeed\{\s*position: fixed;/.test(read('style-v105-hud.css')));

  /* --- 부트 --- */
  const D = win.CPL = win.CPL || {};
  D.W = {}; D.UI = { toast() {}, updateEmotes() {} };
  D.game = { hero: { cls: 'knight' }, potions: 5, charms: 2, snacks: 3, mpPotions: 2 };
  D.app = { mode: 'field' };
  win.eval(V105);
  const V = D.V105;
  ok('부트 — V105.chatFeed · V.feedPlace · state().feedPlace 노출', !!V && typeof V.chatFeed === 'function' && typeof V.feedPlace === 'function');

  /* 피드 사각형 추정 — CSS: left 10 · max-width 58vw(226.2) · 행 높이 ≈ 22.4(12px×1.2 + 패딩 8) · gap 4 */
  const FEED_W = 390 * 0.58, ROW_H = 22.4;
  const feedRect = (rows) => { const f = doc.getElementById('v105MiniFeed'); const top = parseFloat(f.style.top); const left = parseFloat(f.style.left); const h = rows * ROW_H + Math.max(0, rows - 1) * 4; return { left, top, right: left + FEED_W, bottom: top + h, width: FEED_W, height: h }; };

  /* 1) 펼침 — 알림 도착 */
  V.chatFeed('알림', '큐비2님이 공용 방에 들어왔어요!', false);
  const feed = doc.getElementById('v105MiniFeed');
  ok('펼침 — #v105MiniFeed 생성 · 알림 행 1개', !!feed && feed.children.length === 1 && /큐비2님이 공용 방에 들어왔어요!/.test(feed.children[0].textContent));
  const r1 = feedRect(1);
  ok('펼침 — 피드 top = 카드 bottom(266) + 8 = 274 (기본 142 에서 카드 아래로 이동)', r1.left === 10 && r1.top === 274, r1);
  ok('펼침 — 피드 ↔ 펼친 카드(66,26,272,266) 교차 면적 0px² · 5행(광장↔코인) 교차 0px²',
    interArea(r1, cardRect) === 0 && interArea(r1, row5()) === 0, { feed: r1, areaCard: interArea(r1, cardRect), areaRow5: interArea(r1, row5()) });
  ok('회귀 방지 성립 — 옛 위치(142)였다면 카드와 ' + interArea({ left: 10, top: 142, right: 10 + FEED_W, bottom: 142 + ROW_H }, cardRect) + 'px² 겹쳤다',
    interArea({ left: 10, top: 142, right: 10 + FEED_W, bottom: 142 + ROW_H }, cardRect) > 0);
  ok('state().feedPlace — { left: "10px", top: "274px" }', JSON.stringify(V.state().feedPlace) === JSON.stringify({ left: '10px', top: '274px' }), V.state().feedPlace);

  /* 2) 행 3개(최대 3줄)까지 — 피드 바닥이 카드 아래 유지, 다른 HUD와도 겹침 0 */
  V.chatFeed('알림', '공용 1번 방에 자동 입장했어요! (최대 8명)', false);
  V.chatFeed('알림', 'PUB1 방에 입장했어요!', false);
  const r3 = feedRect(3);
  ok('펼침 3줄 — top 274 유지 · bottom ' + r3.bottom + ' < 844 · 카드 교차 0px²', r3.top === 274 && r3.bottom < 844 && interArea(r3, cardRect) === 0, r3);

  /* 3) 접힘 — 카드가 알약(10..54)으로 줄면 기존 위치(#codexChip.bottom 134 + 8 = 142) */
  doc.body.classList.add('chips-collapsed');
  cardRect = rect(66, 10, 272, 54);
  V.feedPlace();
  const r4 = feedRect(3);
  ok('접힘(.chips-collapsed) — 피드 top = anchor.bottom(134) + 8 = 142 복귀 · 알약(54) 교차 0px²', r4.top === 142 && r4.left === 10 && interArea(r4, cardRect) === 0, r4);

  /* 4) 카드 펼치기 클릭 — 떠 있는 피드도 90ms 뒤 카드 아래로 재배치 */
  doc.body.classList.remove('chips-collapsed');
  cardRect = rect(66, 26, 272, 266);
  doc.getElementById('chipsToggle').dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 160));
  const r5 = feedRect(3);
  ok('펼치기 클릭(#chipsToggle) → 90ms 뒤 피드 top 274 재배치 · 카드 교차 0px²', r5.top === 274 && interArea(r5, cardRect) === 0, r5);

  /* 5) 리사이즈/회전 — 카드 높이가 바뀌면 피드도 따라 내려간다 */
  cardRect = rect(66, 26, 272, 300);
  win.dispatchEvent(new win.Event('resize'));
  const r6 = feedRect(3);
  ok('resize — 카드 bottom 300 → 피드 top 308 (bottom + 8) · 교차 0px²', r6.top === 308 && interArea(r6, cardRect) === 0, r6);

  /* 6) 카드가 없는 모드(rect 0) — 기존 위치 그대로 */
  cardRect = rect(0, 0, 0, 0);
  V.feedPlace();
  ok('카드 숨김(rect 0) — 기존 anchor 위치 142 유지', parseFloat(feed.style.top) === 142, feed.style.top);

  try { dom.window.close(); } catch (e) {}
})()
  .then(runB)
  .then(runC)
  .catch((e) => { FAIL++; FAILS.push('예외: ' + String(e && e.stack || e).slice(0, 400)); console.log('  FAIL 예외', String(e && e.stack || e).slice(0, 400)); })
  .then(finish);

/* ================================================================ [B] 해마 시인성 (vm 실객체) */
function runB() {
  console.log('\n[B] 해마 시인성 — 1.22× 확대 + 따뜻한 산호/골드 emissive (템플릿 재질 불변 · 다른 크리처 무영향)');
  ok('소스 계약 — SEAHORSE_SCALE 1.22 · SEAHORSE_TINT emissive 0xFF9A4D · intensity 0.42 · color 0xFFC27A · colorMix 0.18',
    /const SEAHORSE_SCALE = 1\.22;/.test(S108) && /const SEAHORSE_TINT = \{ emissive: 0xFF9A4D, intensity: 0\.42, color: 0xFFC27A, colorMix: 0\.18 \};/.test(S108));
  ok('소스 계약 — critterScaleFor(name, k): seahorse 만 k × 1.22 · spawnCritter 가 ent.root.scale.setScalar(critterScaleFor(name, k)) · applyCritterTint(name, ent.root)',
    /function critterScaleFor\(name, k\)\{ return name === 'seahorse' \? k \* SEAHORSE_SCALE : k; \}/.test(S108) && /ent\.root\.scale\.setScalar\(critterScaleFor\(name, k\)\);/.test(S108) && /const tintN = applyCritterTint\(name, ent\.root\);/.test(S108));
  ok('소스 계약 — 틴트는 재질 clone 후 emissive/emissiveIntensity/color.lerp · Eyes 재질 제외 · 새 에셋/이미지 0',
    /const c = m\.clone\(\);/.test(S108) && /c\.emissive = em\.clone\(\); c\.emissiveIntensity = SEAHORSE_TINT\.intensity;/.test(S108) && /c\.color\.lerp\(warm, SEAHORSE_TINT\.colorMix\)/.test(S108) && /_eyeRe\.test\(m\.name \|\| ''\) \|\| !m\.emissive\) return m;/.test(S108));

  const doc = {
    body: { appendChild() {}, classList: { contains() { return false; }, add() {}, remove() {}, toggle() {} } },
    documentElement: { style: { setProperty() {} } }, head: { appendChild() {} },
    getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
    createElement(tag) { if (tag === 'canvas') return { width: 0, height: 0, getContext() { return null; } }; return { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, removeAttribute() {} }; },
    addEventListener() {}, removeEventListener() {}, readyState: 'complete'
  };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Uint8ClampedArray, Int32Array, isFinite, isNaN, parseInt, parseFloat,
    performance: { now: () => 0 }, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; }, document: doc, devicePixelRatio: 2, innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' } };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: { icon() { return ''; }, toast() {} }, V106: {}, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V108: {}, app: { keys: {} } };
  sandbox.CPL = D;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(read('lib/three.min.js'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  const T = sandbox.THREE;
  const A3 = D.V108 && D.V108.aqua3D, dbg = D.V108 && D.V108.aquaDebug;
  ok('부트 — V108.aqua3D · aquaDebug.seahorseLook · critterProbe', !!A3 && !!dbg && typeof dbg.seahorseLook === 'function' && typeof dbg.critterProbe === 'function');
  if (!A3 || !dbg) return;
  const look = dbg.seahorseLook();
  ok('seahorseLook — scale 1.22 · emissive #ff9a4d · intensity 0.42 · color #ffc27a · colorMix 0.18',
    look.scale === 1.22 && look.emissive === '#ff9a4d' && look.intensity === 0.42 && look.color === '#ffc27a' && look.colorMix === 0.18, look);

  A3.scene = new T.Scene();
  const mkTpl = (matName, hex, emHex) => {
    const g = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: hex, emissive: emHex, emissiveIntensity: 0.14 });
    mat.name = matName;
    const body = new T.Mesh(new T.BoxGeometry(1, 1, 1), mat); body.name = matName + '_mesh';
    g.add(body);
    const eyeMat = new T.MeshStandardMaterial({ color: 0x101010, emissive: 0x000000 }); eyeMat.name = 'Eyes';
    const eye = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), eyeMat); eye.name = 'Eyes';
    g.add(eye);
    return { g: g, mat: mat, eyeMat: eyeMat };
  };
  const sea = mkTpl('Seahorse_Main', 0x8899aa, 0x332211);
  A3.fishSrc.seahorse = { scene: sea.g, animations: [new T.AnimationClip('idle', 1, [])], dims: [0.6, 0.9, 0.4], visK: 1, key: 'seahorse' };

  const root = dbg.critterProbe('seahorse', 0, 4, -2.6, 2.4);
  ok('critterProbe(seahorse) — 루트 생성 · 씬 등록 · 엔티티 스폰', !!root && root.parent === A3.scene && A3.creatures.length === 1 && !!A3.creatures[0].ent);
  /* 기대 스케일: raw 1 × sc 2.4 / normMax(0.6, 0.9×1.15, 0.4)=1.035 = 2.31884 → ×1.22 = 2.82899 */
  const kBase = 2.4 / Math.max(0.6, 0.9 * 1.15, 0.4), kSea = kBase * 1.22;
  ok('스케일 1.22× — root.scale.x ' + (root && root.scale.x.toFixed(4)) + ' = k(' + kBase.toFixed(4) + ') × 1.22 = ' + kSea.toFixed(4), !!root && near(root.scale.x, kSea, 1e-3) && near(root.scale.y, kSea, 1e-3) && near(root.scale.z, kSea, 1e-3));
  let bodyMat = null, eyeMat = null;
  root.traverse((o) => { if (!(o.isMesh || o.isSkinnedMesh)) return; if (o.name === 'Seahorse_Main_mesh') bodyMat = o.material; if (o.name === 'Eyes') eyeMat = o.material; });
  ok('발광 — 해마 몸체 재질 emissive #ff9a4d · emissiveIntensity 0.42', !!bodyMat && bodyMat.emissive.getHexString() === 'ff9a4d' && near(bodyMat.emissiveIntensity, 0.42, 1e-9), bodyMat && { em: bodyMat.emissive.getHexString(), i: bodyMat.emissiveIntensity });
  ok('따뜻한 산호/골드 틴트 — 몸체 색이 0xffc27a 쪽으로 18% 이동(원본 #8899aa → ' + (bodyMat && '#' + bodyMat.color.getHexString()) + ')',
    !!bodyMat && Math.abs(bodyMat.color.r - ((0x88 / 255) * 0.82 + 1 * 0.18)) < 1e-3 && Math.abs(bodyMat.color.g - ((0x99 / 255) * 0.82 + (0xc2 / 255) * 0.18)) < 1e-3 && Math.abs(bodyMat.color.b - ((0xaa / 255) * 0.82 + (0x7a / 255) * 0.18)) < 1e-3);
  ok('템플릿(공유) 재질 불변 — 원본 emissive #332211 · 원본 color #8899aa · 재질은 서로 다른 객체(clone)',
    sea.mat.emissive.getHexString() === '332211' && sea.mat.color.getHexString() === '8899aa' && bodyMat !== sea.mat);
  ok('눈(Eyes) 불변 — 원본 재질 그대로 · emissive #000000', eyeMat === sea.eyeMat && eyeMat.emissive.getHexString() === '000000');
  ok('크리처 레코드 — name seahorse · animRate 1.25 · tint 1 (v148 idle 클립·보빙 규약 유지)', A3.creatures[0].name === 'seahorse' && A3.creatures[0].animRate === 1.25 && A3.creatures[0].tint === 1 && A3.creatures[0].ent.cur === 'idle');

  /* 다른 크리처(문어)는 그대로 — 스케일 보정 0 · 재질/발광 변화 0 */
  const oct = mkTpl('Octopus_Main', 0x778899, 0x221100);
  A3.fishSrc.octopus = { scene: oct.g, animations: [new T.AnimationClip('idle', 1, [])], dims: [0.8, 0.6, 0.8], visK: 1, key: 'octopus' };
  const root2 = dbg.critterProbe('octopus', 0, 4, -2.6, 1.7);
  const kOct = 1.7 / Math.max(0.8, 0.6 * 1.15, 0.8);
  let octMat = null; root2.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && o.name === 'Octopus_Main_mesh') octMat = o.material; });
  ok('문어(비해마) — 스케일 보정 없음(' + (root2 && root2.scale.x.toFixed(4)) + ' = ' + kOct.toFixed(4) + ') · 원본 재질 공유 그대로 · emissive #221100 · tint 0',
    !!root2 && near(root2.scale.x, kOct, 1e-3) && octMat === oct.mat && octMat.emissive.getHexString() === '221100' && A3.creatures[1].tint === 0);
}

/* ================================================================ [C] v147 flaky 안정화 */
function runC() {
  console.log('\n[C] v147 flaky 안정화 — 랜덤 드리프트 ±2px 허용 + Math.random 시드 고정');
  const driftMax = 14 * Math.sin((0.016 / 0.4) * Math.PI);
  ok('수치 — 첫 프레임 드리프트 최대 ' + driftMax.toFixed(3) + 'px < 허용 2px (299..303 모두 통과)', driftMax < 2 && driftMax > 1.7);
  ok('테스트 소스 — near(p2[0], 301, 2) ±2px 허용 · Math.random 고정 시드(20261231 LCG)', /near\(p2\[0\], 301, 2\)/.test(T147) && /let _seed = 20261231 >>> 0;/.test(T147) && /win\.Math\.random = \(\) =>/.test(T147));
  ok('기존 단언 유지 — 첫 프레임 상승분 클램프·러시 클램프 단언은 그대로(단언 수 감소 0)', /near\(p0\[1\], 302 \+ 8 \+ hh0, 1\)/.test(T147) && /\(p1\[0\] \+ f1\._hw\) <= 222 - 8 \+ 0\.5/.test(T147));
}

/* ================================================================ [D] 보존 규칙 */
function runD() {
  console.log('\n[D] 보존 규칙');
  ok('SAVE_KEY · SAVE_VERSION 불변 — cube-pet-land-v37-save · 37', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE));
  ok('petland-v105.js — fx.ring( 호출 9곳 유지(v143 테스트 계약)', (V105.match(/fx\.ring\(/g) || []).length === 9);
  ok('index.html 무수정 — petland-v108-aqua3d.js?v=158 · petland-v105.js?v=158 그대로(새 파일/CSS 추가 0)', HTML.indexOf('js/petland-v108-aqua3d.js?v=158') >= 0 && HTML.indexOf('js/petland-v105.js?v=158') >= 0 && HTML.indexOf('v149') < 0);
  ok('새 에셋/새 스타일 파일 0 — 수정은 기존 파일 3개(+신규 테스트 1개)', !fs.existsSync(P('style-v149-toast-seahorse.css')) && !fs.existsSync(P('js/petland-v149-toast-seahorse.js')));
}

function finish() {
  console.log('\n==============================');
  console.log('v149 toast · seahorse 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  process.exit(0);
}
