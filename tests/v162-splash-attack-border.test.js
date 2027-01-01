#!/usr/bin/env node
'use strict';
/* ============================================================================
   v162 병렬 5 — 스플래시 딥틸 일체화 · 전 직업 공격 무기 바닥 꽂힘 완치 · 마을↔숲 경계 표식
   실행: node tests/v162-splash-attack-border.test.js   (Node 전용 · 브라우저/Chromium 0 · jsdom + lib/three.min.js r149)

   승철님 실기기 제보:
     #68640 (44242) "시작 화면 뭐냐고 스플래시 · 배경 경계없이 자연스럽게 로고 일체 배경 그리고 · 아래 텍스트 지우고"
     #68665         "모든 캐릭 공격 이상하다니까??? 왜 바닥으로 칼을 넣는데"
     #68716·#68724  "마을인지 숲인지 경계도 모호하다고 ㅡㅡ"

   [0] 문법 · SAVE_KEY/SAVE_VERSION 불변 · 옛 초록 스플래시 잔존 0
   [1] 스플래시 — manifest name(PANGPANG PET WORLD 1줄)·딥틸 #0D454C(아이콘 가장자리 픽셀 실측 일치)·maskable 제거 ·
       아이콘 5종 + favicon.ico 바깥 라디얼 모서리 평탄화(경계 0 · 엠블럼 무접촉) · index.html meta/첫 페인트 · CSS #loading
   [2] 공격 바닥 꽂힘 완치 — attack() 6스타일 양수 pitch ≤ +0.11 rad · y ≥ 0(가라앉기 0) · 실루엣·타이밍 차별 유지 ·
       comboPose(v162) 와 합산한 실제 3연타·스킬·회전·찌르기 총 pitch ≤ 0.36 rad(≤ 21°) · 총 y ≥ -0.09m · 런타임 오버레이
   [3] 마을↔숲/사냥터 경계 — 대문 6곳 석재 아치·쐐기돌·목재 코벨 · 따뜻한 등불(아치 2 + 화로 2/게이트) ·
       양면 표지판 1메쉬(바깥 "마을" / 안쪽 "사냥터" · 캔버스 아틀라스 · UV/법선) · 문턱 밝은 돌길 ↔ 바깥 진한 숲 흙·풀띠 ·
       InstancedMesh 10콜 유지 · 드로우콜 ≤ 24 · 반경 18~49 · 충돌 0 · 저사양 캡
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const exists = (r) => fs.existsSync(P(r));
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL ' + name + (detail !== undefined ? ' ' + JSON.stringify(detail) : '')); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);
const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const STYLE_OF = { knight: 'swing', barbarian: 'chop', mage: 'cast', rogue: 'stab', ranger: 'draw', paladin: 'chop', ninja: 'stab', witch: 'cast', blackknight: 'chop', vampire: 'stab', druid: 'cast', cleric: 'cast' };
const DEW = { r: 13, g: 69, b: 76 };   /* #0D454C — icon 가장자리 실측 딥틸 */
const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const DEEP_TEAL = hex(DEW.r, DEW.g, DEW.b);

/* ================================================================ PNG 디코더 (RGB/RGBA 8bit · 필터 0~4) */
function decodePNGBuf(b, label) {
  let off = 8; const idat = []; let w = 0, h = 0, ct = 0, depth = 0;
  while (off < b.length) {
    const len = b.readUInt32BE(off); const type = b.slice(off + 4, off + 8).toString('latin1');
    if (type === 'IHDR') { w = b.readUInt32BE(off + 8); h = b.readUInt32BE(off + 12); depth = b[off + 16]; ct = b[off + 17]; }
    if (type === 'IDAT') idat.push(b.slice(off + 8, off + 8 + len));
    off += 12 + len;
  }
  const bpp = ct === 2 ? 3 : ct === 6 ? 4 : 0;
  if (!bpp) throw new Error('unsupported PNG colorType ' + ct + ' in ' + (label || 'buffer'));
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(w * h * bpp);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)];
    const line = Buffer.from(raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (ft === 1) v = (v + a) & 255;
      else if (ft === 2) v = (v + up) & 255;
      else if (ft === 3) v = (v + ((a + up) >> 1)) & 255;
      else if (ft === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c)) & 255; }
      line[i] = v;
    }
    line.copy(out, y * stride); prev = line;
  }
  return { w, h, ct, depth, bpp, buf: out, px(x, y) { const i = (y * w + x) * bpp; return [out[i], out[i + 1], out[i + 2]]; } };
}
function decodePNG(p) { return decodePNGBuf(fs.readFileSync(P(p)), p); }

const HTML = read('index.html');
const MAN = JSON.parse(read('manifest.json'));
const CSS = read('style-v148-title-returning.css');
const CA_SRC = read('js/petland-v161-char-anims.js');
const HERO_SRC = read('js/petland-hero.js');
const V152_SRC = read('js/petland-v152-village-expand.js');

/* ================================================================ [0] 문법 · 불변 */
console.log('\n=== [0] 문법 · SAVE_KEY/SAVE_VERSION 불변 · 옛 초록 스플래시 잔존 0 ===');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-v161-char-anims.js', 'js/petland-hero.js', 'js/petland-v152-village-expand.js', 'tests/v162-splash-attack-border.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 120); }
  }
  ok('node --check — 수정 3모듈 + 신규 테스트', syn, msg);
  const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37 · v24 / 24)',
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) &&
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
  ok('index.html · manifest.json · style-v148 에 옛 스플래시 초록 #5A9E43 잔존 0 (주석 제외)', !/5A9E43/i.test(HTML) && !/5A9E43/i.test(JSON.stringify(MAN)) && !/5A9E43/i.test(CSS.replace(/\/\*[\s\S]*?\*\//g, '')));
  ok('v148 CSS 중괄호 균형 · index.html style-v148 링크 유지(layer-lock 앞 · </head> 앞)', (CSS.match(/\{/g) || []).length === (CSS.match(/\}/g) || []).length && HTML.indexOf('style-v148-title-returning.css?v=162') > 0 && HTML.indexOf('style-v148-title-returning.css?v=162') < HTML.indexOf('style-v161-layer-lock.css?v=162') && HTML.indexOf('style-v161-layer-lock.css?v=162') < HTML.indexOf('</head>'));
}

/* ================================================================ [1] 스플래시 딥틸 일체화 (#68640·44242) */
console.log('\n=== [1] 스플래시 딥틸 일체화 — manifest · 아이콘 픽셀 평탄화 · 첫 페인트 ===');
{
  /* ① 아이콘 가장자리 픽셀 실측 → manifest 색과 1:1 일치(경계 0) */
  const ic512 = decodePNG('assets/brand/icon-512.png');
  const edge = ic512.px(256, 0);
  ok('icon-512 실측 딥틸 = ' + DEEP_TEAL + ' (' + edge.join(',') + ') — manifest background_color·theme_color 와 1:1 일치',
    edge[0] === DEW.r && edge[1] === DEW.g && edge[2] === DEW.b && MAN.background_color === DEEP_TEAL && MAN.theme_color === DEEP_TEAL, [MAN.background_color, MAN.theme_color, edge]);
  ok('manifest name = "PANGPANG PET WORLD" (1줄 · · 구분자/한글 없음) · short_name = "팡팡 펫 월드" · description·lang·start_url 유지',
    MAN.name === 'PANGPANG PET WORLD' && MAN.short_name === '팡팡 펫 월드' && MAN.name.indexOf('·') < 0 && MAN.lang === 'ko' && MAN.start_url === './index.html?source=pwa' && MAN.display === 'standalone');
  ok('manifest icons — 192 any · 512 any 2종 · purpose 에 maskable 0 (삼성 인터넷 PWA 스플래시 흰 박스 패딩 버그 회피)',
    Array.isArray(MAN.icons) && MAN.icons.length === 2 && MAN.icons[0].sizes === '192x192' && MAN.icons[0].purpose === 'any' && MAN.icons[1].sizes === '512x512' && MAN.icons[1].purpose === 'any' && MAN.icons.every((i) => !/maskable/.test(i.purpose) && /^assets\/brand\/icon-(192|512)\.png\?v=162$/.test(i.src)), MAN.icons.map((i) => i.sizes + ':' + i.purpose));

  /* ② 아이콘 5종 — colorType 2(RGB) · 둘레 전 픽셀 = 딥틸 · 모서리 평탄화(경계 0) · 엠블럼 픽셀 무접촉 */
  for (const [p, sz] of [['assets/brand/icon-512.png', 512], ['assets/brand/icon-192.png', 192], ['assets/brand/icon-180.png', 180], ['assets/brand/favicon-48.png', 48], ['assets/brand/favicon-32.png', 32]]) {
    const im = decodePNG(p);
    let perimBad = 0;
    for (let x = 0; x < sz; x++) for (const y of [0, sz - 1]) { const q = im.px(x, y); if (q[0] !== DEW.r || q[1] !== DEW.g || q[2] !== DEW.b) perimBad++; }
    for (let y = 0; y < sz; y++) for (const x of [0, sz - 1]) { const q = im.px(x, y); if (q[0] !== DEW.r || q[1] !== DEW.g || q[2] !== DEW.b) perimBad++; }
    let cornerBad = 0, blendMax = 0, strongMaxR = 0, emblemPx = 0;
    const c = (sz - 1) / 2, rh = sz / 2;
    for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
      const r = Math.hypot(x - c, y - c), q = im.px(x, y);
      const d = Math.max(Math.abs(q[0] - DEW.r), Math.abs(q[1] - DEW.g), Math.abs(q[2] - DEW.b));
      if (r >= rh && d !== 0) cornerBad++;
      if (r >= rh - 3 && d > blendMax) blendMax = d;
      if (d > 20) { strongMaxR = Math.max(strongMaxR, r); if (r < 0.6 * rh) emblemPx++; }
    }
    ok(p + ': ' + sz + '×' + sz + ' RGB(alpha 0) · 둘레 4변 전 픽셀 = ' + DEEP_TEAL + ' · 모서리(r≥반지름) 딥틸 평탄 ' + cornerBad + '건 위반 · 둘레 3px 안 최대 이탈 ' + blendMax,
      im.w === sz && im.h === sz && im.ct === 2 && im.depth === 8 && perimBad === 0 && cornerBad === 0 && blendMax <= 6, { perimBad, cornerBad, blendMax });
    ok(p + ': 엠블럼 무접촉 — 아트(딥틸과 차이>20) 최대 반경 ' + (strongMaxR / rh).toFixed(2) + '·반지름 (0.60~0.75 — 블렌드 시작 0.90 밖) · 중앙 엠블럼 픽셀 ' + emblemPx + '개 유지',
      strongMaxR / rh <= 0.75 && strongMaxR / rh >= 0.60 && emblemPx > sz * sz * 0.05, { maxR: +(strongMaxR / rh).toFixed(3), emblemPx });
  }
  /* ③ favicon.ico 3종 임베드 PNG 도 모서리 딥틸 · 루트 동일 */
  { const ico = fs.readFileSync(P('assets/brand/favicon.ico')); const n = ico.readUInt16LE(4); let allOK = n === 3; const det = [];
    for (let i = 0; i < n; i++) { const size = ico.readUInt32LE(6 + 16 * i + 8), off = ico.readUInt32LE(6 + 16 * i + 12); const png = ico.slice(off, off + size); const im = decodePNGBuf(png); const q = im.px(0, 0); if (q[0] !== DEW.r || q[1] !== DEW.g || q[2] !== DEW.b) allOK = false; det.push(q.join(',')); }
    ok('favicon.ico — ICO 매직 · 3종(16/32/48) PNG 임베드 모서리 전부 ' + DEEP_TEAL + ' · 루트 favicon.ico 동일', ico[0] === 0 && ico[1] === 0 && ico[2] === 1 && ico[3] === 0 && allOK && fs.readFileSync(P('favicon.ico')).equals(ico), det); }

  /* ④ index.html 첫 페인트 · CSS 로딩 바탕 */
  ok('index.html <meta name="theme-color" content="' + DEEP_TEAL + '">', HTML.includes('<meta name="theme-color" content="' + DEEP_TEAL + '">'));
  ok('index.html head 인라인 초기 배경 ' + DEEP_TEAL + ' — 첫 스타일시트보다 먼저', new RegExp('<style id="v148SplashBg">html,html body\\{background:' + DEEP_TEAL + ' !important\\}</style>').test(HTML) && HTML.indexOf('v148SplashBg') < HTML.indexOf('style.css?v=162'));
  ok('CSS: #loading.gds-loading 배경 ' + DEEP_TEAL + ' !important · color-scheme light only 유지', new RegExp('html body #loading\\.gds-loading \\{\\s*background: ' + DEEP_TEAL + ' !important;\\s*color-scheme: light only !important;\\s*\\}').test(CSS));
  ok('CSS: .gds-loading-art 이미지 로드 전 바탕 ' + DEEP_TEAL + ' + loading-bg-v145.webp cover', CSS.includes('background: ' + DEEP_TEAL + ' url("assets/ui/loading-bg-v145.webp") center center / cover no-repeat !important;'));
  ok('CSS: 로딩 끝나면 웜크림(#F5EFE4) 복원 유지 · index.html color-scheme light only 유지', CSS.includes('html:has(#loading.done) body { background-color: #F5EFE4 !important; }') && HTML.includes('<meta name="color-scheme" content="light only">'));
}

/* ================================================================ [2] 전 직업 공격 무기 바닥 꽂힘 완치 (#68665) */
console.log('\n=== [2] 공격 바닥 꽂힘 완치 — attack() 오버레이 + comboPose 합산 + 런타임 ===');
function bootCharAnims() {
  const W = {};
  const D = { app: { mode: 'field' }, game: { hero: { cls: 'knight' } }, W };
  W.field = { hero: null, player: { x: 0, z: 0, y: 0, jumping: false, speed: 0, hp: 100, maxHp: 100, facing: 0 } };
  W.dungeon = { hero: null, player: { x: 0, z: 0, y: 0, jumpY: 0, speed: 0, hp: 100, facing: 0 } };
  W.heroGear = () => ({ cls: 'knight', weaponOn: true, shieldOn: true, gearLv: 1, equipWeapon: 'knight_w0', equipShield: 'knight_s0' });
  W.V134W = { equip() {} }; W.WardrobeAttach = { getAttachment() { return null; } };
  W.heroReact = () => true;
  function mkNode() { return { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, order: 'YXZ' }, scale: { x: 1, y: 1, z: 1 } }; }
  function mkBone(name) { return { name, quaternion: { x: 0, y: 0, z: 0, w: 1 }, children: [] }; }
  function fakeHero(cls) {
    const node = mkNode(); const boneR = mkBone('handslotr'), boneL = mkBone('handslotl');
    const bones = {}; ['upperarmr', 'upperarml', 'lowerarmr', 'lowerarml', 'head'].forEach((n) => { bones[n] = mkBone(n); });
    const model = { getObjectByName(n) { return bones[n] || null; } };
    return {
      cls, nativeRig: false, _previewMode: true, height: 1.42, gearLv: 1, group: mkNode(), motionRoot: node, _mr: { node, bx: 0, by: 0, bz: 0, bs: 1 }, model, boneR, boneL,
      prop: { name: 'procProp', visible: true }, propL: null, shieldProp: null, cur: 'Idle', acts: {}, _swing: null, _atkT: 0, _mrDirty: false,
      play(n) { this.cur = n; }, cheer() { this.play('Cheer', 1, true); this._atkT = 0.8; },
      attack(o) { o = o || {}; this._swing = { type: o.skill ? 'skill' : 'atk', dur: o.dur || 0.4, t: 0 }; this._atkT = o.dur || 0.4; return {}; },
      update(dt) { const mr = this._mr, sw = this._swing; if (sw) { sw.t += dt; if (sw.t >= sw.dur) { this._swing = null; mr.node.position.y = 0; mr.node.rotation.x = 0; mr.node.rotation.y = 0; mr.node.rotation.z = 0; mr.node.scale.x = mr.node.scale.y = mr.node.scale.z = 1; } else { /* 3연타 포즈가 매 프레임 절대값(0.15)으로 덮어쓰는 상황 모사 */ mr.node.position.y = 0.30; mr.node.rotation.x = 0.15; mr.node.rotation.y = 0.20; mr.node.rotation.z = 0; mr.node.scale.x = mr.node.scale.y = mr.node.scale.z = 1; } } }
    };
  }
  W.makeClassHero = (cls, o) => fakeHero(cls, o);
  W.makePet = () => null; W.makePetMonster = () => null;
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, encodeURIComponent, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, CPL: D };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(CA_SRC, sandbox, { filename: 'petland-v161-char-anims.js' });
  return { sandbox, D, W };
}
const CA = bootCharAnims().sandbox.CharAnims;
{
  ok('CharAnims 노출 · version 161 · 12클래스 스타일 매핑 유지', !!CA && CA.version === 161 && CLASSES.every((c) => CA.styleFor(c) === STYLE_OF[c]) && new Set(CLASSES.map((c) => CA.styleFor(c))).size === 5);
  const fin = (p) => ['y', 'pitch', 'roll', 'yaw', 'sx', 'sy', 'sz'].every((k) => typeof p[k] === 'number' && isFinite(p[k]));
  const STY = ['swing', 'chop', 'stab', 'cast', 'draw', 'fist'];
  const sig = {}; let finite = true, endsOK = true, maxPosPitch = 0, minY = 0, maxY = -9, minNegPitch = 0;
  for (const s of STY) {
    const r = { maxP: -9, minP: 9, maxYaw: 0, maxY: -9, minY: 9, maxSz: 0, minSy: 9, maxSy: -9 };
    for (let i = 0; i <= 200; i++) {
      const p = CA.attack(s, i / 200); if (!fin(p)) finite = false;
      r.maxP = Math.max(r.maxP, p.pitch); r.minP = Math.min(r.minP, p.pitch); r.maxYaw = Math.max(r.maxYaw, Math.abs(p.yaw));
      r.maxY = Math.max(r.maxY, p.y); r.minY = Math.min(r.minY, p.y); r.maxSz = Math.max(r.maxSz, p.sz); r.minSy = Math.min(r.minSy, p.sy); r.maxSy = Math.max(r.maxSy, p.sy);
    }
    sig[s] = r; maxPosPitch = Math.max(maxPosPitch, r.maxP); minY = Math.min(minY, r.minY); maxY = Math.max(maxY, r.maxY); minNegPitch = Math.min(minNegPitch, r.minP);
    const z0 = CA.attack(s, 0), z1 = CA.attack(s, 1);
    if (z0.y || z0.pitch || z0.yaw || z0.roll || z0.sx !== 1 || z0.sy !== 1 || z0.sz !== 1 || z1.y || z1.pitch || z1.yaw || z1.roll || z1.sx !== 1 || z1.sy !== 1 || z1.sz !== 1) endsOK = false;
  }
  ok('attack 6스타일 유한 · u=0/1 항등 경계 유지', finite && endsOK);
  ok('공격 pitch — 양수 최대 ' + maxPosPitch.toFixed(3) + ' rad(≤ +0.11 · 과도한 앞숙임 0) · 음수 최소 ' + minNegPitch.toFixed(3) + ' rad(치켜들기만)',
    maxPosPitch <= 0.11 + 1e-9 && maxPosPitch >= 0.05 && minNegPitch >= -0.31 && minNegPitch < -0.2, { maxPosPitch: +maxPosPitch.toFixed(3), minNegPitch: +minNegPitch.toFixed(3) });
  ok('공격 y — 최소 ' + minY.toFixed(3) + ' m ≥ 0 (바닥 가라앉기 0) · 최대 ' + maxY.toFixed(3) + ' m 상향 리듬(≤ 0.09)',
    minY >= 0 && maxY > 0.03 && maxY <= 0.09, { minY: +minY.toFixed(3), maxY: +maxY.toFixed(3) });
  const key = (s) => [sig[s].maxP.toFixed(2), sig[s].minP.toFixed(2), sig[s].maxYaw.toFixed(2), sig[s].maxY.toFixed(2), sig[s].minSy.toFixed(2), sig[s].maxSz.toFixed(2)].join('/');
  const uniq = new Set(STY.map(key));
  ok('6스타일 수치 시그니처 6/6 고유 (스타일 차이 계약 유지)', uniq.size === 6, STY.map((s) => s + ':' + key(s)));
  ok('실루엣 유지 — 휘두르기 큰 가로 요(0.54) · 내려찍기 위로 치켜들기(-0.30)·찌그러짐(sy 0.82) · 찌르기 Z 스트레치(1.14) · 시전 상승 스트레치(1.09) · 활 당기기 요 반전(0.26)',
    sig.swing.maxYaw >= 0.5 && sig.chop.minP <= -0.25 && sig.chop.minSy <= 0.9 && sig.stab.maxSz >= 1.08 && sig.cast.maxSy >= 1.03 && sig.draw.maxYaw >= 0.24 && sig.fist.maxSz >= 1.08,
    { swingYaw: +sig.swing.maxYaw.toFixed(2), chopMinP: +sig.chop.minP.toFixed(2), chopSy: +sig.chop.minSy.toFixed(2), stabSz: +sig.stab.maxSz.toFixed(2), castSy: +sig.cast.maxSy.toFixed(2), drawYaw: +sig.draw.maxYaw.toFixed(2) });
  ok('공격 타이밍 5스타일 서로 다름 유지 (찌르기 .14/.42 가장 빠름 · 활 .42/.64 가장 느림)',
    new Set(['swing', 'chop', 'stab', 'cast', 'draw'].map((s) => CA.STYLES[s].windup + '/' + CA.STYLES[s].hitAt)).size === 5 && CA.STYLES.stab.windup === 0.14 && CA.STYLES.draw.hitAt === 0.64);
  ok('소스 계약 — 옛 바닥 꽂힘 계수 제거 (0.66·stab +0.34·-0.16 strike·-0.09/-0.05 y 가라앉기 · chop 옛 y)',
    !/0\.66 \* strike/.test(CA_SRC) && !/-0\.08 \* wind \+ 0\.34 \* strike/.test(CA_SRC) && !/- 0\.16 \* strike/.test(CA_SRC) && !/- 0\.09 \* strike/.test(CA_SRC) && !/- 0\.05 \* wind \* k/.test(CA_SRC) && !/- 0\.04 \* wind - 0\.10/.test(CA_SRC) && !/p\.y = \(0\.04 \* wind - 0\.16/.test(CA_SRC));
}

/* ---- hero.js comboPose (v162) + 합산 실측 : 12클래스 × 5스타일 × 3연타·스킬·회전·찌르기 ---- */
let W_HERO = null;
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  win.THREE = { Vector3: function () { this.set = () => this; this.copy = () => this; this.project = () => this; } };
  win.CPL = { W: {}, UI: {}, game: { settings: {} }, app: { mode: 'field' } };
  win.eval(HERO_SRC);
  W_HERO = win.CPL.W;
  const comboPose = W_HERO.comboPose;
  ok('W.comboPose 노출 · 소스에서 과숙임 계수 제거 (+1.00 hit · 0.34 s1 · 0.46 up · 0.30 hitS)', typeof comboPose === 'function' && !/\+ 1\.00 \* hit/.test(HERO_SRC) && !/0\.34 \* s1/.test(HERO_SRC) && !/0\.46 \* up/.test(HERO_SRC) && !/0\.30 \* hitS/.test(HERO_SRC));
  const rest = (p) => p.yaw === 0 && p.pitch === 0 && p.roll === 0 && p.y === 0 && p.sx === 1 && p.sy === 1 && p.sz === 1;
  const SW = (o) => Object.assign({ type: 'atk', step: 1, kind: 'melee', variant: 'slash' }, o);
  const cases = [
    ['1타', SW({ step: 1 })], ['2타 올려', SW({ step: 2 })], ['2타 찌르기', SW({ step: 2, variant: 'thrust' })],
    ['3타 내려꽂기', SW({ step: 3, motion: '1H_Melee_Attack_Chop' })], ['3타 회전', SW({ step: 3, spinClip: true, motion: '2H_Melee_Attack_Spin' })],
    ['스킬', SW({ type: 'skill', step: 3, motion: '1H_Melee_Attack_Chop' })]
  ];
  const rows = {};
  for (const [label, sw] of cases) {
    let mxP = -9, mnY = 0, mxYaw = 0, mnRoll = 0, mxRoll = 0, endOK = true;
    for (let i = 0; i <= 200; i++) {
      const u = i / 200, p = comboPose(sw, u);
      if (i === 0 || i === 200) { if (!rest(p)) endOK = false; }
      mxP = Math.max(mxP, p.pitch); mnY = Math.min(mnY, p.y); mxYaw = Math.max(mxYaw, Math.abs(p.yaw)); mnRoll = Math.min(mnRoll, p.roll); mxRoll = Math.max(mxRoll, p.roll);
    }
    rows[label] = { mxP, mnY, mxYaw, rollRange: mxRoll - mnRoll, endOK };
  }
  ok('comboPose v162 — 1타 pitch ≤ 0.16·y ≥ -0.05 / 2타 ≤ 0.15·y ≥ -0.06 / 찌르기 ≤ 0.16 / 3타 ≤ 0.25·y ≥ -0.08 / 회전 ≤ 0.14·y ≥ -0.05 / 스킬 ≤ 0.30·y ≥ -0.09 · 시작/끝 항등',
    rows['1타'].mxP <= 0.16 && rows['1타'].mnY >= -0.05 && rows['2타 올려'].mxP <= 0.15 && rows['2타 올려'].mnY >= -0.06 && rows['2타 찌르기'].mxP <= 0.16 && rows['2타 찌르기'].mnY >= -0.06 && rows['3타 내려꽂기'].mxP <= 0.25 && rows['3타 내려꽂기'].mnY >= -0.08 && rows['3타 회전'].mxP <= 0.14 && rows['3타 회전'].mnY >= -0.05 && rows['스킬'].mxP <= 0.30 && rows['스킬'].mnY >= -0.09 && cases.every(([l]) => rows[l].endOK),
    Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, [+v.mxP.toFixed(3), +v.mnY.toFixed(3)]])));
  ok('comboPose 리듬 유지 — 1타 |yaw| 1.8+ · 2타 1.4+ · 2타 롤 폭 0.5+ · 1타 돌진 딥 살아 있음(y < -0.02)',
    rows['1타'].mxYaw >= 1.8 && rows['2타 올려'].mxYaw >= 1.4 && rows['2타 올려'].rollRange >= 0.5 && rows['1타'].mnY < -0.02,
    { yaw1: +rows['1타'].mxYaw.toFixed(2), yaw2: +rows['2타 올려'].mxYaw.toFixed(2), roll2: +rows['2타 올려'].rollRange.toFixed(2) });

  /* 합산(실제 필드 = comboPose + char-anims attack()) — 전 클래스·전 타수 최대 pitch ≤ 0.36 rad(≤ 20.7°) · y ≥ -0.09m */
  let maxTotalPitch = 0, minTotalY = 0, worst = '';
  const swFor = (step, style, type, spin) => {
    const kind = (style === 'cast' || style === 'draw') ? (style === 'cast' ? 'magic' : 'bolt') : 'melee';
    if (step === 2) return SW({ step: 2, kind, variant: style === 'stab' ? 'thrust' : 'slash', type });
    if (step === 3) return SW({ step: 3, kind, spinClip: !!spin, motion: spin ? '2H_Melee_Attack_Spin' : '1H_Melee_Attack_Chop', type });
    return SW({ step: 1, kind, type });
  };
  for (const cls of CLASSES) {
    const style = STYLE_OF[cls];
    for (const [step, type, spin] of [[1, 'atk', false], [2, 'atk', false], [3, 'atk', false], [3, 'atk', true], [3, 'skill', false], [3, 'skill', true]]) {
      const sw = swFor(step, style, type, spin);
      for (let i = 1; i < 200; i++) {
        const u = i / 200, c = comboPose(sw, u), a = CA.attack(style, u);
        const tp = c.pitch + a.pitch, ty = c.y + a.y;
        if (tp > maxTotalPitch) { maxTotalPitch = tp; worst = cls + '/step' + step + '/' + type + (spin ? '/spin' : ''); }
        if (ty < minTotalY) minTotalY = ty;
      }
    }
  }
  ok('합산(comboPose + attack) 실측 — 12클래스 × 3연타·스킬 총 pitch 최대 ' + maxTotalPitch.toFixed(3) + ' rad(' + (maxTotalPitch * 180 / Math.PI).toFixed(1) + '° ≤ 21°) · 총 y 최소 ' + minTotalY.toFixed(3) + ' m(≥ -0.09)',
    maxTotalPitch <= 0.36 && minTotalY >= -0.09, { maxTotalPitch: +maxTotalPitch.toFixed(3), worst, minTotalY: +minTotalY.toFixed(3) });
}
{
  /* 런타임 — fakeHero(기본 절대 포즈 rotation.x=0.15 위에 가산) 5클래스 전수 스윕 */
  const out = {};
  let rxMax = -9, rxMin = 9, worst = null;
  for (const cls of ['knight', 'barbarian', 'ranger', 'mage', 'rogue']) {
    const env = bootCharAnims(); const h = env.W.makeClassHero(cls, {}); env.W.field.hero = h;
    h.attack({ dur: 0.4 });
    let mx = -9, mn = 9, minY = 9, sawAtk = false, nonFinite = false;
    for (let i = 0; i < 44; i++) {
      h.update(0.01);
      const n = h._mr.node;
      if (![n.rotation.x, n.rotation.y, n.rotation.z, n.position.y].every(isFinite)) nonFinite = true;
      const inAtk = env.sandbox.CharAnims.state(h).state === 'attack';
      if (inAtk) { sawAtk = true; minY = Math.min(minY, n.position.y); }
      mx = Math.max(mx, n.rotation.x); mn = Math.min(mn, n.rotation.x);
    }
    out[cls] = { rx: [+mn.toFixed(3), +mx.toFixed(3)], minY: +minY.toFixed(3), sawAtk, nonFinite };
    if (mx > rxMax) { rxMax = mx; worst = cls; } rxMin = Math.min(rxMin, mn);
  }
  ok('런타임 오버레이 5클래스 — attack 상태 진입 · 유한 · 기본 0.15 위 가산 총 rotation.x ∈ [-0.16, +0.26] rad(이전 -0.19~+0.81+) · y ≥ 0.30(가라앉기 0)',
    rxMax <= 0.26 + 1e-6 && rxMin >= -0.16 && Object.values(out).every((v) => v.sawAtk && !v.nonFinite && v.minY >= 0.30 - 1e-6), Object.assign({ rxMax: +rxMax.toFixed(3), rxMin: +rxMin.toFixed(3), worst }, out));
}

/* ================================================================ [3] 마을 ↔ 숲/사냥터 경계 (#68716·#68724) */
console.log('\n=== [3] 마을↔숲 경계 — 대문 6곳 석재 아치 · 따뜻한 등불 · 마을|사냥터 양면 표지판 · 문턱 돌길 ↔ 숲 흙·풀 띠 ===');
function stubCanvas() {
  const log = [];
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, fill() {}, stroke() {}, arc() {},
    fillText(t, x, y) { log.push({ t: String(t), x, y, font: this.font, fill: this.fillStyle }); }
  };
  const canvas = { width: 0, height: 0, getContext(k) { return k === '2d' ? ctx : null; } };
  const doc = { readyState: 'loading', hidden: false, createElement(t) { return t === 'canvas' ? canvas : {}; }, addEventListener() {}, removeEventListener() {} };
  return { doc, log };
}
function buildVillage(low) {
  const { doc, log } = stubCanvas();
  const W = low ? { lowspec: true } : {};
  const win = { THREE, CPL: { W }, document: doc };
  const sandbox = { window: win, console, Math, Date, Float32Array, Uint32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, Error, parseInt, parseFloat };
  vm.createContext(sandbox);
  vm.runInContext(V152_SRC, sandbox, { filename: 'petland-v152-v152-village-expand.js' });
  const V = win.VillageExpand;
  const scene = new THREE.Scene();
  const group = V.build(scene);
  const items = []; const b = V._state.batchItems; for (const k in b) for (const it of b[k]) items.push(it);
  return { V, scene, group, items, log, stats: V.stats() };
}
const VL = buildVillage(false);
{
  const { V, group, items, log, stats: ST } = VL;
  const count = (kind) => items.filter((it) => it.kind === kind).length;
  const ofKind = (kind) => items.filter((it) => it.kind === kind);
  const lum = (c) => (0.2126 * (c >> 16 & 255) + 0.7152 * (c >> 8 & 255) + 0.0722 * (c & 255)) / 255;
  /* 지각 밝기(선형) — 화면에 실제로 보이는 명도 차이 */
  const lumLin = (c) => { const ch = [(c >> 16 & 255), (c >> 8 & 255), (c & 255)].map((v) => Math.pow(v / 255, 2.2)); return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]; };
  const conv = (x, z) => { const a = Math.atan2(z, x) * 180 / Math.PI; return a < 0 ? a + 360 : a; };
  const gateDeg = V.outerFence.gates;
  const angDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  const nearGate = (x, z) => gateDeg.some((g) => angDist(conv(x, z), g) < 4.6);

  ok('공개 API gateBoundary — archY 3.06·rise 0.95·signFront "마을"·signBack "사냥터"·threshold/forestBand 반경', !!V.gateBoundary && V.gateBoundary.archY === 3.06 && V.gateBoundary.archRise === 0.95 && V.gateBoundary.signFront === '마을' && V.gateBoundary.signBack === '사냥터' && V.gateBoundary.threshold.join() === '46.1,46.72' && V.gateBoundary.forestBand.join() === '47.7,48.52');

  /* ① 상단 석재 아치 · 목재 코벨 · 금빛 쐐기돌 */
  const arch = ofKind('vGateArch');
  ok('상단 석재 아치 — 대문 6곳 × 7세그먼트 = 42 · 석재 2색 교대 · 전부 대문 위(y 3.2~4.0) · 반경 47.1~47.5',
    arch.length === 42 && new Set(arch.map((a) => a.color)).size === 2 && arch.every((a) => a.y > 3.2 && a.y < 4.05 && Math.hypot(a.x, a.z) > 47.0 && Math.hypot(a.x, a.z) < 47.5 && nearGate(a.x, a.z)),
    { n: arch.length, colors: [...new Set(arch.map((a) => '#' + a.color.toString(16)))], y: [Math.min(...arch.map((a) => a.y)).toFixed(2), Math.max(...arch.map((a) => a.y)).toFixed(2)] });
  ok('목재 코벨 12(게이트당 2 · 0x8C5F34) · 금빛 쐐기돌 6(게이트 정점 y > 4.0 · 0xFFD45E)',
    count('vGateArchCorbel') === 12 && ofKind('vGateArchCorbel').every((c) => c.color === 0x8C5F34 && c.y > 2.85 && c.y < 3.1) &&
    count('vGateKeystone') === 6 && ofKind('vGateKeystone').every((k) => k.color === 0xFFD45E && k.y > 4.0 && Math.abs(Math.hypot(k.x, k.z) - 47.2) < 0.05));

  /* ② 따뜻한 등불 — 아치 좌우 매다는 등불 2 + 문턱 양옆 화로 등불 2 (게이트당) */
  const al = ofKind('vGateArchLantern'), bf = ofKind('vGateBrazierFlame');
  ok('아치 좌우 따뜻한 등불 12(게이트당 2 · 높이 y > 3.0 · 0xFFE2A0) · 수직 봉 12 · lamp 발광 배치',
    al.length === 12 && count('vGateLanternRod') === 12 && al.every((l) => l.color === 0xFFE2A0 && l.y > 3.0 && l.y < 3.8 && nearGate(l.x, l.z) &&
      (group.children.find((m) => m.isInstancedMesh && m.name === 'VillageExpand_lamp').count > 0)),
    { n: al.length, y: +al[0].y.toFixed(2) });
  ok('문턱 양옆 화로 등불 12(게이트당 2 · 기둥 12 · 불꽃 y≈1.02 · 0xFFE2A0) · 개구부 안쪽 가장자리(r≈46.8)',
    count('vGateBrazierPost') === 12 && bf.length === 12 && bf.every((f) => f.color === 0xFFE2A0 && near(f.y, 1.02, 0.01) && Math.hypot(f.x, f.z) > 46.6 && Math.hypot(f.x, f.z) < 47.0 && nearGate(f.x, f.z)));
  ok('따뜻한 등불 색 — 0xFFE2A0 (R>G>B · 밝기 0.88) 로 차가운 기존 기둥 등불(0xFFF0C4)과 함께 발광',
    lum(0xFFE2A0) > 0.8 && ((0xFFE2A0 >> 16) & 255) > ((0xFFE2A0 >> 8) & 255) && ((0xFFE2A0 >> 8) & 255) > (0xFFE2A0 & 255));

  /* ③ 양면 표지판 1메쉬 — 바깥면 "마을" / 안쪽면 "사냥터" */
  const sign = V._state.gateSign;
  const geo = sign && sign.geometry;
  ok('양면 표지판 — group 자식 "VillageExpand_gateSigns" 1메쉬(BufferGeometry) · 12쿼드(정점 48 · 인덱스 72 · uv 48 · normal 48) · DoubleSide 캔버스 텍스처',
    !!sign && sign.name === 'VillageExpand_gateSigns' && group.children.includes(sign) && geo && geo.type === 'BufferGeometry' &&
    geo.attributes.position.count === 48 && geo.attributes.uv.count === 48 && geo.attributes.normal.count === 48 && geo.index.count === 72 &&
    !!sign.material.map && sign.material.side === THREE.DoubleSide && sign.userData.v162.gates === 6 && sign.userData.v162.faces === 12 && sign.userData.v162.front === '마을' && sign.userData.v162.back === '사냥터',
    geo ? { type: geo.type, pos: geo.attributes.position.count, idx: geo.index.count, side: sign.material.side } : null);
  ok('캔버스 아틀라스 — fillText "마을"(900 104px) · "사냥터"(900 92px) 두 글자 모두 그림', log.some((x) => x.t === '마을' && /900/.test(x.font)) && log.some((x) => x.t === '사냥터' && /900/.test(x.font)), log.filter((x) => /마을|사냥터/.test(x.t)).map((x) => x.t + ' ' + x.font.split(' ').slice(0, 2).join(' ')));
  { const pos = geo.attributes.position, uv = geo.attributes.uv, nor = geo.attributes.normal;
    let okUV = true, okNorm = true, okPos = true, okRead = true, okR = true; const uvRanges = new Set(); let outN = 0, inN = 0;
    for (let q = 0; q < 12; q++) {
      const o = q * 4; const u0 = uv.getX(o), u1 = uv.getX(o + 1); uvRanges.add(u0.toFixed(1) + '-' + u1.toFixed(1));
      const isOut = (q % 2 === 0);   /* 짝수 쿼드 = 바깥면(마을) · 홀수 = 안쪽면(사냥터) */
      if ((isOut && !(u0 === 0 && u1 === 0.5)) || (!isOut && !(u0 === 0.5 && u1 === 1))) okUV = false;
      const nx = nor.getX(o), nz = nor.getZ(o);
      const cx = (pos.getX(o) + pos.getX(o + 1)) / 2, cz = (pos.getZ(o) + pos.getZ(o + 1)) / 2, cy = (pos.getY(o) + pos.getY(o + 2)) / 2;
      const ca = Math.cos(Math.atan2(cz, cx)), sa = Math.sin(Math.atan2(cz, cx));
      const dotN = nx * ca + nz * sa;
      if (isOut) { outN++; if (dotN < 0.999) okNorm = false; } else { inN++; if (dotN > -0.999) okNorm = false; }
      const r = Math.hypot(cx, cz);
      if (!(Math.abs(cy - 2.3) < 1e-6) || (isOut ? !(r > 47.2 && r < 47.35) : !(r > 47.05 && r < 47.2))) okPos = false;
      /* 읽기 방향 — 보는 사람의 오른쪽 × 위 = 법선: (BL→BR)=(right) 이 (up × normal) 방향인지 */
      const rx = pos.getX(o + 1) - pos.getX(o), rzp = pos.getZ(o + 1) - pos.getZ(o);
      /* right × up = normal  ==>  (rx,0,rzp) × (0,1,0) = (-rzp, 0, rx) ∝ normal */
      if (!(Math.abs(-rzp * nx + rx * nz) > 0.999 * Math.hypot(rx, rzp))) okRead = false;
      /* 폭 1.58m · 높이 0.38m */
      if (!(Math.abs(Math.hypot(rx, rzp) - 1.58) < 0.01) || !(Math.abs((pos.getY(o + 2) - pos.getY(o)) - 0.38) < 0.01)) okR = false;
    }
    ok('양면 UV — 짝수 6쿼드 [0,0.5]=마을(바깥면·법선 +radial) / 홀수 6쿼드 [0.5,1]=사냥터(안쪽면·법선 -radial) · 12쿼드 전수', okUV && okNorm && outN === 6 && inN === 6 && uvRanges.size === 2, { uvRanges: [...uvRanges], outN, inN });
    ok('표지판 배치·판독 — y 2.30(현판 높이) · 바깥 47.27m/안쪽 47.12m · 폭 1.58×높이 0.38m · 양면 모두 왼→오른쪽 글씨(right×up=법선)', okPos && okRead && okR);
  }

  /* ④ 문턱 밝은 돌길(안쪽) ↔ 진한 숲 흙·풀 경계 띠(바깥쪽) */
  const th = ofKind('vGateThreshold'), fb = ofKind('vGateForestBand'), ft = ofKind('vGateForestTuft');
  const avgLumLin = (arr) => arr.reduce((s, it) => s + lumLin(it.color), 0) / Math.max(1, arr.length);
  ok('문턱 밝은 돌길 — 안쪽 46.1~46.75m 2줄 · ' + th.length + '개(≥ 55) · 웜스톤 3색(0xF7F0DF/0xEDE4CF/0xE2D8C0 · 선형 밝기 ' + avgLumLin(th).toFixed(2) + ') · 6대문 앞 전부',
    th.length >= 55 && th.every((it) => it.zone === 'border' && it.y < 0.1 && Math.hypot(it.x, it.z) >= 46.05 && Math.hypot(it.x, it.z) <= 46.8) && [0xF7F0DF, 0xEDE4CF, 0xE2D8C0].every((c) => th.some((it) => it.color === c)) &&
    gateDeg.every((g) => th.filter((it) => angDist(conv(it.x, it.z), g) < 3.0).length >= 8) && avgLumLin(th) > 0.65,
    { n: th.length, lumLin: +avgLumLin(th).toFixed(2), r: [Math.min(...th.map((i) => Math.hypot(i.x, i.z))).toFixed(2), Math.max(...th.map((i) => Math.hypot(i.x, i.z))).toFixed(2)] });
  ok('진한 숲 흙 경계 띠 — 바깥 47.65~48.3m 2줄 · ' + fb.length + '개(≥ 44) · 어두운 흙 3색(선형 밝기 ' + avgLumLin(fb).toFixed(3) + ') · ' + ft.length + '개(≥ 44) 짙은 숲 풀포기(48.1~48.55m · 선형 밝기 ' + avgLumLin(ft).toFixed(3) + ')',
    fb.length >= 44 && fb.every((it) => it.zone === 'border' && Math.hypot(it.x, it.z) >= 47.6 && Math.hypot(it.x, it.z) <= 48.4 && lumLin(it.color) < 0.08 && nearGate(it.x, it.z)) &&
    ft.length >= 44 && ft.every((it) => it.zone === 'border' && Math.hypot(it.x, it.z) >= 48.05 && Math.hypot(it.x, it.z) <= 49 && lumLin(it.color) < 0.13 && nearGate(it.x, it.z)),
    { band: fb.length, tuft: ft.length, bandLin: +avgLumLin(fb).toFixed(3), tuftLin: +avgLumLin(ft).toFixed(3) });
  ok('경계 대비 — 문턱(안쪽) 선형 밝기 / 숲 흙 띠(바깥쪽) = ' + (avgLumLin(th) / avgLumLin(fb)).toFixed(1) + '배(≥ 10배) · 풀포기 대비 ' + (avgLumLin(th) / avgLumLin(ft)).toFixed(1) + '배(≥ 4배) — 안쪽 밝음 ↔ 바깥쪽 어둠 한눈에 구분',
    avgLumLin(th) / avgLumLin(fb) >= 10 && avgLumLin(th) / avgLumLin(ft) >= 4, { ratio: +(avgLumLin(th) / avgLumLin(fb)).toFixed(1), tuftRatio: +(avgLumLin(th) / avgLumLin(ft)).toFixed(1) });

  /* ⑤ 저비용 · 밴드 · 충돌 · 결정성 */
  const inst = group.children.filter((m) => m.isInstancedMesh);
  ok('저비용 유지 — InstancedMesh 10콜 그대로(box·cyl·cone4·pine·ico·octa·lamp·dodeca·pot·torus) · 메쉬 총 22(≤ 24 드로우콜 예산) · 인스턴스 ' + ST.instances + '(≤ 2000)',
    inst.length === 10 && inst.map((m) => m.name.replace('VillageExpand_', '')).join(',') === 'box,cyl,cone4,pine,ico,octa,lamp,dodeca,pot,torus' && ST.meshes === 22 && ST.individualMeshes === 12 && ST.instances >= 1400 && ST.instances <= 2000);
  ok('신규 경계 프롭 전수 반경 18~49m(안전 구역 · 밴드) · 모두 border 구역 · collisionReport hits 0 · 평면 0', items.filter((it) => /GateArch|Keystone|LanternRod|ArchLantern|Brazier|Threshold|ForestBand|ForestTuft|GateSign/.test(it.kind)).every((it) => it.zone === 'border' && Math.hypot(it.x, it.z) >= 18 && Math.hypot(it.x, it.z) <= 49 && V.isInSafeZone(it.x, it.z)) && V.collisionReport().hits.length === 0 && ST.sprites === 0 && ST.rings === 0 && ST.planes === 0);
  ok('v161 기존 대문 요소 유지 — 경계 기둥 12 · 등불 12 · 상인방 6 · 딥틸 현판 6(0x0E4B52) · 울타리 기둥 88/가로대 154/캡 45', count('vGatePillar') === 12 && count('vGateLamp') === 12 && count('vGateBeam') === 6 && count('vGateSign') === 6 && ofKind('vGateSign').every((s) => s.color === 0x0E4B52) && count('vFencePost') === 88 && count('vFenceRail') === 154 && count('vFenceCap') === 45);

  /* ⑥ 저사양 캡 · dispose/재구축 */
  const LL = buildVillage(true);
  const lc = (k) => LL.items.filter((it) => it.kind === k).length;
  ok('저사양 — 경계 표식도 유지하되 축소(아치 5세그먼트=30 · 등불 12 · 문턱 ' + lc('vGateThreshold') + ' · 숲 띠 ' + lc('vGateForestBand') + ' · 풀 ' + lc('vGateForestTuft') + ') · 정상의 60% 이하(' + LL.stats.instances + '/' + ST.instances + ')',
    lc('vGateArch') === 30 && lc('vGateArchLantern') === 12 && lc('vGateKeystone') === 6 && lc('vGateThreshold') >= 20 && lc('vGateForestBand') >= 20 && lc('vGateForestTuft') >= 12 && LL.stats.low === true && LL.stats.instances <= ST.instances * 0.6 && LL.stats.instances >= 400 && LL.stats.zones.border < ST.zones.border && LL.V.collisionReport().hits.length === 0);
  const gBefore = V._state.gateSign;
  V.dispose();
  const signGone = V._state.gateSign === null && V.stats().built === false;
  const V2 = VL.V, g2 = V2.build(VL.scene); const sign2 = V2._state.gateSign;
  ok('dispose → gateSign null · 재구축 시 표지판 재생성 · 인스턴스 수 동일', signGone && !!sign2 && sign2 !== gBefore && g2.children.includes(sign2) && V2.stats().instances === ST.instances);
}

console.log('\n============================================================');
console.log('v162 splash-attack-border test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n  - ' + FAILS.join('\n  - ')); process.exit(1); }
console.log('ALL PASS');
