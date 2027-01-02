/* 🧊 팡팡 펫 월드 v152 병렬 1 — 로우폴리 3D 메쉬 VFX 공용 엔진 (InstancedMesh · 0 평면 스프라이트 · 0 평면 링 · Node 고속)
   ────────────────────────────────────────────────────────────────────────────────
   브롤스타즈/로블록스식 "각진 3D 조각 파티클" 공용 엔진. 캐릭터와 같은 3D 빛 반응(flat-shaded MeshLambertMaterial)을 쓰는
   실제 메쉬 조각만 사용한다 — 평면 스프라이트·평면 링·캔버스 2D 는 단 1개도 쓰지 않는다.
   window.LowPolyVFX 로 노출 (CPL.LowPolyVFX 별칭). 신규 독립 모듈 — 기존 파일 무접촉.

   API
     attach(scene)                 → 씬에 풀 그룹 부착(재부착 시 이동) · 반환 V
     smoke(pos, opts)              → IcosahedronGeometry(r,0) 각진 구름/먼지 퍼프 군집 (부풀어 오르고 작아지며 소멸) · 생성 수 반환
     debris(pos, opts)             → BoxGeometry / TetrahedronGeometry 각진 돌·나무·얼음 파편 (중력 포물선 + 바닥 바운스 + 3축 회전)
     sparks(pos, opts)             → OctahedronGeometry 회전 다이아 불티/별 결정 (방사형 가속 + 스케일 테이퍼)
     spikes(pos, opts)             → ConeGeometry 3D 솟는 돌/얼음/에너지 가시 링 (지면에서 0→1→0 팝업 · 던전 보스 강타/스킬 임팩트)
     burst(pos, theme, opts)       → 테마 프리셋 8종(fire·ice·holy·shadow·poison·arcane·earth·candy) 통합 폭발 · {theme,smoke,debris,sparks,spikes,total}
     slashRibbon(pos, dir, opts)   → 실제 3D 곡면 초승달 리본 메쉬(다이아 단면 닫힌 솔리드 · 정면/측면/위 어느 각도에서도 입체) · THREE.Mesh
     pillar(pos, opts)             → 3D 다면체 빛기둥 (CylinderGeometry 다각 볼륨 + 프레넬풍 그라데이션 셰이더 · ULT/포탈/던전 입구) · THREE.Group
     update(dt)                    → 시뮬레이션 1스텝 (dt ≤ 0.05 클램프 · NaN/0/음수 무시 · document.hidden 정지)
     clear(scene?)                 → 활성 파티클·리본·기둥 전부 회수(씬 인자 시 그 씬 소속만)
     stats()                       → { version, low, pools, active, caps, dropped, spawned, ribbons, pillars, ... }

   성능 예산 (풀별 InstancedMesh 고정 상한 — 저사양·저FPS 시 자동 50% 캡)
     smoke 96 · debris 96 · sparks 128 · spikes 48 · slashRibbon 8 · pillar 4
     저사양 판정: CPL.W.lowspec / quality==='low'|'ultra' / particleScale ≤ 0.5 / autoFps < 42 / lowFps
     0 GC: 매 프레임 THREE.Vector3/Matrix4/Quaternion/Euler/Color new 할당 0건 — 모듈 전역 스크래치 재사용
   ──────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var VERSION = 152;
var MAX_DT = 0.05;                 /* document.hidden·탭 복귀 시 프레임 폭주 방어 상한 */
var TAU = Math.PI * 2;
var POOL_NAMES = ['smoke', 'debris', 'sparks', 'spikes'];

/* ================================================================ 0) 순수 수학 헬퍼 (할당 0) */
function _THREE() { return (root && root.THREE) ? root.THREE : null; }
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _rand(a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); }
function _smooth(t) { if (t <= 0) return 0; if (t >= 1) return 1; return t * t * (3 - 2 * t); }
function _easeOutCubic(t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); var k = 1 - t; return 1 - k * k * k; }
function _easeInCubic(t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); return t * t * t; }
function _easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1, k = t - 1; return 1 + c3 * k * k * k + c1 * k * k; }

/* 저사양 판정 — 저사양 최적화 모듈·v144 VFX 와 동일한 플래그를 읽는다 */
function _lowFx() {
  try {
    var W = (root.CPL && root.CPL.W) ? root.CPL.W : null;
    if (!W) return false;
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (W.fxPoolScale != null && W.fxPoolScale <= 0.5) return true;
  } catch (e) {}
  return false;
}
function _effCap(cap) {
  if (!_lowFx()) return cap;
  return Math.max(1, Math.ceil(cap * 0.5));
}

/* ================================================================ 1) 공개 객체 · 내부 상태 */
var V = {
  version: VERSION,
  MAX_DT: MAX_DT,
  name: 'LowPolyVFX',
  POOL_CAPS: { smoke: 96, debris: 96, sparks: 128, spikes: 48 },
  RIBBON_MAX: 8,
  PILLAR_MAX: 4,
  themeNames: ['fire', 'ice', 'holy', 'shadow', 'poison', 'arcane', 'earth', 'candy'],
  THEMES: null
};

/* ================================================================ v170 — 소프트 셰이더 먼지 (44476 "무슨 덩어리가 자꾸 나와")
   기존 smoke = 불투명 IcosahedronGeometry 회색 돌덩이 → 소프트 라디얼 그라디언트 알파 캔버스 텍스처 + InstancedMesh 빌보드 쿼드 1드로우콜
   · depthWrite: false · NormalBlending · 카메라 정면 빌보드(버텍스 셰이더) · aFade 인스턴스별 알파 페이드아웃 · 0 GC */
var _SOFT_VS = [
  'attribute float aFade;',
  'varying vec2 vUv; varying vec3 vCol; varying float vFade;',
  'void main(){',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING',
  '    vec4 cen = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
  '    float sx = length(instanceMatrix[0].xyz);',
  '    float sy = length(instanceMatrix[1].xyz);',
  '  #else',
  '    vec4 cen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
  '    float sx = 1.0; float sy = 1.0;',
  '  #endif',
  '  cen.xy += position.xy * vec2(sx, sy);',
  '  gl_Position = projectionMatrix * cen;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vCol = instanceColor;',
  '  #else',
  '    vCol = vec3(1.0);',
  '  #endif',
  '  vFade = aFade;',
  '}'
].join('\n');
var _SOFT_FS = [
  'uniform sampler2D uMap; uniform float uOpacity;',
  'varying vec2 vUv; varying vec3 vCol; varying float vFade;',
  'void main(){',
  '  float a = texture2D(uMap, vUv).a * uOpacity * vFade;',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(vCol, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');
var _softTexCache = null;
function _softDustTexture(T){
  if (_softTexCache) return _softTexCache;
  try {
    if (typeof document === 'undefined' || !document.createElement || !T.CanvasTexture) { _softTexCache = null; return null; }
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var x = cv.getContext('2d');
    if (!x) { _softTexCache = null; return null; }
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0.0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.20)'); g.addColorStop(1.0, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    var t = new T.CanvasTexture(cv); t.needsUpdate = true;
    _softTexCache = t; return t;
  } catch (e) { _softTexCache = null; return null; }
}
function _mkSoftPool(name, cap){
  var T = T3, items = [], i, j;
  var geo = new T.PlaneGeometry(1, 1);
  var fadeArr = new Float32Array(cap);
  for (i = 0; i < cap; i++) fadeArr[i] = 0;
  geo.setAttribute('aFade', new T.InstancedBufferAttribute(fadeArr, 1));
  var mat = new T.ShaderMaterial({
    uniforms: { uMap: { value: _softDustTexture(T) }, uOpacity: { value: 0.26 } },
    vertexShader: _SOFT_VS, fragmentShader: _SOFT_FS,
    transparent: true, depthWrite: false, depthTest: true, blending: T.NormalBlending, toneMapped: false, side: T.DoubleSide
  });
  mat.name = 'LP_' + name + '_soft';
  var im = new T.InstancedMesh(geo, mat, cap);
  im.name = 'LowPolyVFX_' + name;
  im.frustumCulled = false; im.count = 0; im.visible = false; im.renderOrder = 4;
  try { im.instanceMatrix.setUsage(T.DynamicDrawUsage); } catch (e) {}
  _v3.set(0, 0, 0); _s3.set(0.0001, 0.0001, 0.0001); _q.identity(); _m4.compose(_v3, _q, _s3);
  _c.setHex(0xffffff);
  for (j = 0; j < cap; j++) { im.setMatrixAt(j, _m4); im.setColorAt(j, _c); }
  try { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } catch (e) {}
  group.add(im);
  var parts = [{ mesh: im, geo: geo, mat: mat, w: 0 }];
  for (i = 0; i < cap; i++) items.push(_mkItem());
  return { name: name, cap: cap, parts: parts, items: items, active: 0, cursor: 0, dropped: 0, spawned: 0, soft: true };
}

var T3 = null;              /* THREE (지연 확보) */
var built = false;
var pools = null;           /* { smoke, debris, sparks, spikes } */
var group = null;           /* THREE.Group — 풀 InstancedMesh 묶음 */
var _scene = null;
var ribbons = [];
var pillars = [];
var _events = { smoke: [], debris: [], sparks: [], spikes: [], burst: [], ribbon: [], pillar: [] };

/* 모듈 전역 스크래치 — 프레임 중 new 0건의 핵심 */
var _m4 = null, _v3 = null, _s3 = null, _q = null, _e = null, _c = null;

/* 색 팔레트 스크래치 (최대 4색) */
var _pal = { n: 0, c: [0, 0, 0, 0] };
var SMOKE_COLS = [0xcfc8bc, 0xb8b0a2, 0xdad3c6];
var DEBRIS_COLS = [0xb9b2a6, 0x8f887c, 0xd6cfc2];
var SPARK_COLS = [0xffe08a, 0xffffff, 0xffb347];
var SPIKE_COLS = [0xb9a88f, 0x9c8b74, 0xd8c8ae];

/* burst 전용 옵션 스크래치 (이벤트마다 새 객체 0) */
var _oSmoke = {}, _oDebris = {}, _oSparks = {}, _oSpikes = {};

function _log(kind) { var a = _events[kind]; if (!a) return; a.push(Date.now()); if (a.length > 64) a.shift(); }

function _px(p) { if (!p) return 0; return Array.isArray(p) ? _num(p[0], 0) : _num(p.x, 0); }
function _py(p) { if (!p) return 0; return Array.isArray(p) ? _num(p[1], 0) : _num(p.y, 0); }
function _pz(p) { if (!p) return 0; return Array.isArray(p) ? _num(p[2], 0) : _num(p.z, 0); }

function _palette(opts, def) {
  var n = 0, i, src = opts && opts.colors;
  if (src && src.length) {
    for (i = 0; i < src.length && n < 4; i++) _pal.c[n++] = src[i];
  } else if (opts && opts.color != null) {
    _pal.c[n++] = opts.color;
  }
  if (!n) for (i = 0; i < def.length && n < 4; i++) _pal.c[n++] = def[i];
  _pal.n = n;
  return _pal;
}
function _applyColor(val, pr) {
  if (typeof val === 'number' && isFinite(val)) { _c.setHex(val); }
  else if (typeof val === 'string') { try { _c.setStyle(val); } catch (e) { _c.setHex(0xffffff); } }
  else if (val && typeof val === 'object' && val.r != null) { _c.setRGB(_num(val.r, 1), _num(val.g, 1), _num(val.b, 1)); }
  else { _c.setHex(0xffffff); }
  pr.r = _c.r; pr.g = _c.g; pr.b = _c.b;
}
function _pickColor(pal, pr) { _applyColor(pal.c[(Math.random() * pal.n) | 0], pr); }

/* ================================================================ 2) 지오메트리 · 풀 구축 */
function _flatGeo(g) {
  var out = g;
  var src = g.type;
  if (g.index) {
    out = g.toNonIndexed();
    try { g.dispose(); } catch (e) {}
  }
  try { out.computeVertexNormals(); } catch (e) {}   /* 비공유 정점 → 면별 플랫 노멀 (각진 로우폴리) */
  try { out.computeBoundingSphere(); } catch (e) {}
  try { out.userData.lpSrc = src; } catch (e) {}
  return out;
}

function _mkItem() {
  return {
    alive: false, vis: false, part: 0,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
    age: 0, life: 1, size: 0.3, h: 1, w: 1, spin: 0,
    groundY: 0, grav: 14, bounce: 0.42, bounceN: 0, drag: 1.4, accel: 0,
    r: 1, g: 1, b: 1,
    sx: 0.001, sy: 0.001, sz: 0.001
  };
}

function _mkPool(name, cap, geos) {
  var T = T3, parts = [], items = [], i, j;
  for (i = 0; i < geos.length; i++) {
    var mat = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    mat.name = 'LP_' + name + '_' + i;
    var im = new T.InstancedMesh(geos[i], mat, cap);
    im.name = 'LowPolyVFX_' + name + (geos.length > 1 ? ('_' + i) : '');
    im.frustumCulled = false;
    im.count = 0;
    im.visible = false;
    im.renderOrder = 4;
    try { im.instanceMatrix.setUsage(T.DynamicDrawUsage); } catch (e) {}
    /* 미사용 슬롯 초기화 + instanceColor 버퍼 1회 선할당 (프레임 중 할당 0) */
    _v3.set(0, 0, 0); _s3.set(0.0001, 0.0001, 0.0001); _q.identity();
    _m4.compose(_v3, _q, _s3);
    _c.setHex(0xffffff);
    for (j = 0; j < cap; j++) { im.setMatrixAt(j, _m4); im.setColorAt(j, _c); }
    try { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } catch (e) {}
    parts.push({ mesh: im, geo: geos[i], mat: mat, w: 0 });
    group.add(im);
  }
  for (i = 0; i < cap; i++) items.push(_mkItem());
  return { name: name, cap: cap, parts: parts, items: items, active: 0, cursor: 0, dropped: 0, spawned: 0 };
}

function _ensure() {
  if (built) return true;
  var T = _THREE();
  if (!T || !T.InstancedMesh || !T.InstancedBufferAttribute) return false;
  T3 = T;
  _m4 = new T.Matrix4(); _v3 = new T.Vector3(); _s3 = new T.Vector3();
  _q = new T.Quaternion(); _e = new T.Euler(); _c = new T.Color(0xffffff);
  group = new T.Group();
  group.name = 'LowPolyVFX';

  var gIco = _flatGeo(new T.IcosahedronGeometry(1, 0));
  var gBox = _flatGeo(new T.BoxGeometry(1, 1, 1));
  var gTet = _flatGeo(new T.TetrahedronGeometry(0.82, 0));
  var gOct = _flatGeo(new T.OctahedronGeometry(1, 0));
  var gCone = _flatGeo(new T.ConeGeometry(0.42, 1, 5, 1));
  gCone.translate(0, 0.5, 0);   /* 밑면 y=0 → scale.y 가 위로 솟는 높이 */

  pools = {
    smoke: _mkSoftPool('smoke', V.POOL_CAPS.smoke),   /* v170: 불투명 Icosahedron 돌덩이 → 소프트 빌보드 먼지 1드로우콜 */
    debris: _mkPool('debris', V.POOL_CAPS.debris, [gBox, gTet]),
    sparks: _mkPool('sparks', V.POOL_CAPS.sparks, [gOct]),
    spikes: _mkPool('spikes', V.POOL_CAPS.spikes, [gCone])
  };
  built = true;
  if (_scene) _attachInternal(_scene);
  return true;
}

function _alloc(pool) {
  if (pool.active >= _effCap(pool.cap)) { pool.dropped++; return null; }
  var items = pool.items, n = items.length, c = pool.cursor | 0, i, pr;
  for (i = 0; i < n; i++) {
    pr = items[(c + i) % n];
    if (!pr.alive) {
      pool.cursor = (c + i + 1) % n;
      pr.alive = true;
      pool.active++;
      pool.spawned++;
      return pr;
    }
  }
  pool.dropped++;
  return null;
}

/* ================================================================ 3) 풀 스폰 API */
V.smoke = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), y = _py(pos), z = _pz(pos);
  var lk = _clamp(_num(opts.levelK, 1), 0.3, 1.3);   /* v170: 레벨 비례 VFX 스케일(초반 작게 · 후반 풀) */
  var n = Math.round(_num(opts.count, 6)); n = n < 1 ? 1 : (n > 24 ? 24 : n);
  if (lk < 0.95) n = Math.max(1, Math.round(n * (0.55 + 0.45 * lk)));
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var size = _clamp(_num(opts.size, 0.55) * lk * 0.7, 0.05, 4); /* v171(44595): 흰 먼지 덩어리 축소 — 0.7× 더 작고(opacity ≤ 0.28) 연하게 */
  var power = _clamp(_num(opts.power, 1), 0.1, 4);
  var spread = _clamp(_num(opts.spread, size * 0.9), 0, 6);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var pal = _palette(opts, SMOKE_COLS);
  var pool = pools.smoke, made = 0, i, pr, a, sp;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    a = Math.random() * TAU; sp = _rand(0.25, 1.0) * power;
    pr.part = 0;
    pr.x = x + _rand(-1, 1) * spread * 0.55;
    pr.y = y + _rand(-0.12, 0.5) * size;
    pr.z = z + _rand(-1, 1) * spread * 0.55;
    pr.vx = Math.cos(a) * sp * spread; pr.vz = Math.sin(a) * sp * spread;
    pr.vy = _rand(0.45, 1.3) * power;
    pr.rx = 0; pr.ry = 0; pr.rz = 0;   /* 빌보드 — 회전 없음(셰이더가 카메라 정면) */
    pr.vrx = 0; pr.vry = 0; pr.vrz = 0;
    pr.age = 0; pr.life = _rand(0.62, 1.0) * lifeK;
    pr.size = size * _rand(0.75, 1.35);
    pr.drag = 1.6; pr.vis = true; pr.fade = 0;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 1;
    made++;
  }
  if (made) _log('smoke');
  return made;
};

V.debris = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), y = _py(pos), z = _pz(pos);
  var n = Math.round(_num(opts.count, 8)); n = n < 1 ? 1 : (n > 32 ? 32 : n);
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var size = _clamp(_num(opts.size, 0.22), 0.05, 3);
  var power = _clamp(_num(opts.power, 1), 0.1, 4);
  var groundY = _num(opts.groundY, 0);
  var grav = _clamp(_num(opts.gravity, 16), 0, 80);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var spread = _clamp(_num(opts.spread, 0.25), 0, 5);
  var kindOpt = opts.kind;
  var pal = _palette(opts, DEBRIS_COLS);
  var pool = pools.debris, made = 0, i, pr, a, sp;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    pr.part = (kindOpt === 'box') ? 0 : (kindOpt === 'tetra') ? 1 : (Math.random() < 0.5 ? 0 : 1);
    a = Math.random() * TAU; sp = _rand(1.5, 4.0) * power;
    pr.x = x + _rand(-1, 1) * spread;
    pr.y = y + _rand(0.05, 0.35) * size * 2;
    pr.z = z + _rand(-1, 1) * spread;
    pr.vx = Math.cos(a) * sp; pr.vz = Math.sin(a) * sp; pr.vy = _rand(2.6, 5.6) * power;
    pr.rx = _rand(0, TAU); pr.ry = _rand(0, TAU); pr.rz = _rand(0, TAU);
    pr.vrx = _rand(-9, 9); pr.vry = _rand(-9, 9); pr.vrz = _rand(-9, 9);
    pr.age = 0; pr.life = _rand(0.95, 1.45) * lifeK;
    pr.size = size * _rand(0.75, 1.3);
    pr.groundY = groundY; pr.grav = grav; pr.bounce = 0.42; pr.bounceN = 0; pr.vis = true;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 0.001;
    made++;
  }
  if (made) _log('debris');
  return made;
};

V.sparks = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), y = _py(pos), z = _pz(pos);
  var lk = _clamp(_num(opts.levelK, 1), 0.3, 1.3);   /* v170: 레벨 비례 VFX 스케일 */
  var n = Math.round(_num(opts.count, 12)); n = n < 1 ? 1 : (n > 40 ? 40 : n);
  if (lk < 0.95) n = Math.max(1, Math.round(n * (0.5 + 0.5 * lk)));
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var size = _clamp(_num(opts.size, 0.15) * lk, 0.03, 2);
  var power = _clamp(_num(opts.power, 1), 0.1, 4);
  var speed = _clamp(_num(opts.speed, 1) * power, 0.2, 3);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var spread = _clamp(_num(opts.spread, 0.1), 0, 4);
  var pal = _palette(opts, SPARK_COLS);
  var pool = pools.sparks, made = 0, i, pr, th, cy, rr, sp;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    pr.part = 0;
    /* 구면 균일 방향 + 위쪽 바이어스 */
    cy = _rand(-0.35, 1.0);
    rr = Math.sqrt(Math.max(0, 1 - cy * cy));
    th = Math.random() * TAU;
    sp = _rand(2.6, 6.2) * speed;
    pr.x = x + _rand(-1, 1) * spread;
    pr.y = y + _rand(-0.5, 1) * spread * 0.4;
    pr.z = z + _rand(-1, 1) * spread;
    pr.vx = rr * Math.cos(th) * sp; pr.vy = cy * sp + 0.5; pr.vz = rr * Math.sin(th) * sp;
    pr.accel = _rand(6, 14) * speed; pr.drag = 1.4;
    pr.rx = _rand(0, TAU); pr.ry = _rand(0, TAU); pr.rz = _rand(0, TAU);
    pr.vrx = _rand(-14, 14); pr.vry = _rand(-14, 14); pr.vrz = _rand(-14, 14);
    pr.age = 0; pr.life = _rand(0.32, 0.62) * lifeK;
    pr.size = size * _rand(0.7, 1.35);
    pr.vis = true;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 0.001;
    made++;
  }
  if (made) _log('sparks');
  return made;
};

V.spikes = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), z = _pz(pos);
  var baseY = _py(pos);
  var n = Math.round(_num(opts.count, 8)); n = n < 1 ? 1 : (n > 24 ? 24 : n);
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var radius = _clamp(_num(opts.radius, 1.0), 0.1, 8);
  var height = _clamp(_num(opts.height, 0.9), 0.1, 6);
  var width = _clamp(_num(opts.width, 1), 0.3, 4);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var groundY = opts.groundY != null ? _num(opts.groundY, baseY) : baseY;
  var yaw = _num(opts.yaw, Math.random() * TAU);
  var stagger = _clamp(_num(opts.stagger, 0.12), 0, 1);
  var pal = _palette(opts, SPIKE_COLS);
  var pool = pools.spikes, made = 0, i, pr, ang, rr, tilt;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    pr.part = 0;
    ang = yaw + (i / n) * TAU + _rand(-0.12, 0.12);
    rr = radius * (0.82 + 0.18 * Math.random());
    pr.x = x + Math.cos(ang) * rr;
    pr.z = z + Math.sin(ang) * rr;
    pr.y = groundY;
    tilt = _rand(0.10, 0.30);
    pr.rx = tilt * Math.sin(ang);
    pr.ry = Math.random() * TAU;
    pr.rz = -tilt * Math.cos(ang);
    pr.spin = _rand(-1.5, 1.5);
    pr.w = _rand(0.8, 1.3) * (0.42 + radius * 0.24) * width;
    pr.h = height * _rand(0.7, 1.25);
    pr.age = -(stagger * (i / n + _rand(0, 0.3)));   /* 링 지연 팝업 (stagger 0 → 즉시) */
    pr.life = _rand(0.55, 0.78) * lifeK;
    pr.vis = false;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 0.001;
    made++;
  }
  if (made) _log('spikes');
  return made;
};

/* ================================================================ 4) 테마 프리셋 8종 + burst */
var THEMES = {
  fire: {
    ko: '불', colors: [0xff7a1f, 0xffc23a, 0xff3d12], smoke: [0x6a5142, 0x4a382e],
    counts: { smoke: 6, debris: 0, sparks: 18, spikes: 3 },
    sizes: { smoke: 0.55, debris: 0.22, sparks: 0.16, spikes: 0.75 },
    speed: 1.15, radius: 0.95
  },
  ice: {
    ko: '얼음', colors: [0x9fe8ff, 0x4fc3ff, 0xffffff], smoke: [0xcfefff, 0x9fd4f0],
    counts: { smoke: 3, debris: 10, sparks: 10, spikes: 6 },
    sizes: { smoke: 0.45, debris: 0.24, sparks: 0.15, spikes: 0.9 },
    speed: 1.05, radius: 1.0
  },
  holy: {
    ko: '신성', colors: [0xffe680, 0xfff6c8, 0xffc93a], smoke: [0xfff1c0, 0xffe2a0],
    counts: { smoke: 4, debris: 2, sparks: 18, spikes: 5 },
    sizes: { smoke: 0.5, debris: 0.2, sparks: 0.17, spikes: 0.95 },
    speed: 1.1, radius: 0.95
  },
  shadow: {
    ko: '암흑', colors: [0x8a4dff, 0x4a1f8a, 0xc9a0ff], smoke: [0x33224a, 0x241736],
    counts: { smoke: 9, debris: 4, sparks: 12, spikes: 3 },
    sizes: { smoke: 0.62, debris: 0.22, sparks: 0.15, spikes: 0.85 },
    speed: 0.95, radius: 1.05
  },
  poison: {
    ko: '독', colors: [0x7dff4a, 0x2fc23a, 0xd4ff7a], smoke: [0x3f5f2d, 0x2c4a24],
    counts: { smoke: 9, debris: 4, sparks: 10, spikes: 3 },
    sizes: { smoke: 0.6, debris: 0.2, sparks: 0.14, spikes: 0.8 },
    speed: 0.95, radius: 1.05
  },
  arcane: {
    ko: '비전', colors: [0xc77dff, 0x5ad8ff, 0xff7ae0], smoke: [0x4a3a7a, 0x3a2a6a],
    counts: { smoke: 4, debris: 4, sparks: 18, spikes: 4 },
    sizes: { smoke: 0.5, debris: 0.2, sparks: 0.16, spikes: 0.9 },
    speed: 1.1, radius: 1.0
  },
  earth: {
    ko: '대지', colors: [0xb07a3a, 0x8a5a2a, 0xd9b06a], smoke: [0x7a6248, 0x5a4733],
    counts: { smoke: 8, debris: 14, sparks: 4, spikes: 7 },
    sizes: { smoke: 0.6, debris: 0.3, sparks: 0.13, spikes: 1.05 },
    speed: 1.0, radius: 1.1
  },
  candy: {
    ko: '캔디', colors: [0xff7ac8, 0x7ae8ff, 0xfff27a], smoke: [0xffd0ec, 0xffe6f5],
    counts: { smoke: 4, debris: 8, sparks: 16, spikes: 2 },
    sizes: { smoke: 0.45, debris: 0.24, sparks: 0.16, spikes: 0.7 },
    speed: 1.05, radius: 0.95
  }
};
V.THEMES = THEMES;

V.burst = function (pos, theme, opts) {
  var out = { theme: '', smoke: 0, debris: 0, sparks: 0, spikes: 0, total: 0 };
  if (!_ensure()) return out;
  opts = opts || {};
  var key = (typeof theme === 'string' && THEMES[theme]) ? theme : 'fire';
  var th = THEMES[key];
  var dens = _clamp(_num(opts.density, 1), 0.1, 3);
  var sizeK = _clamp(_num(opts.size, 1), 0.2, 3);
  var power = _clamp(_num(opts.power, 1), 0.2, 3) * th.speed;
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var groundY = _num(opts.groundY, _py(pos));
  var lvK = _clamp(_num(opts.levelK, 1), 0.3, 1.3);   /* v170: 레벨 비례 VFX 스케일 (smoke·sparks) */

  /* smoke */
  _oSmoke.count = Math.round(th.counts.smoke * dens);
  _oSmoke.size = th.sizes.smoke * sizeK;
  _oSmoke.colors = th.smoke; _oSmoke.color = null;
  _oSmoke.power = power; _oSmoke.spread = th.radius * sizeK; _oSmoke.life = lifeK; _oSmoke.levelK = lvK;
  /* debris */
  _oDebris.count = Math.round(th.counts.debris * dens);
  _oDebris.size = th.sizes.debris * sizeK;
  _oDebris.colors = th.colors; _oDebris.color = null;
  _oDebris.power = power; _oDebris.spread = th.radius * 0.25 * sizeK; _oDebris.life = lifeK;
  _oDebris.groundY = groundY; _oDebris.gravity = 16; _oDebris.kind = 'auto';
  /* sparks */
  _oSparks.count = Math.round(th.counts.sparks * dens);
  _oSparks.size = th.sizes.sparks * sizeK;
  _oSparks.colors = th.colors; _oSparks.color = null;
  _oSparks.power = power; _oSparks.speed = th.speed; _oSparks.spread = th.radius * 0.12 * sizeK; _oSparks.life = lifeK; _oSparks.levelK = lvK;
  /* spikes */
  _oSpikes.count = Math.round(th.counts.spikes * dens);
  _oSpikes.radius = th.radius * sizeK; _oSpikes.height = th.sizes.spikes * sizeK; _oSpikes.width = 1;
  _oSpikes.colors = th.colors; _oSpikes.color = null;
  _oSpikes.life = lifeK; _oSpikes.groundY = groundY; _oSpikes.stagger = 0.12;

  if (th.counts.smoke > 0) out.smoke = V.smoke(pos, _oSmoke);
  if (th.counts.debris > 0) out.debris = V.debris(pos, _oDebris);
  if (th.counts.sparks > 0) out.sparks = V.sparks(pos, _oSparks);
  if (th.counts.spikes > 0) out.spikes = V.spikes(pos, _oSpikes);
  out.theme = key;
  out.total = out.smoke + out.debris + out.sparks + out.spikes;
  _log('burst');
  return out;
};

/* ================================================================ 5) slashRibbon — 3D 곡면 초승달 솔리드 리본 */
var RIB_VS = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  vUv = uv;',
  '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
  '  vView = -mv.xyz;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');
var RIB_FS = [
  'uniform vec3 uColor;',
  'uniform vec3 uColor2;',
  'uniform float uOpacity;',
  'uniform float uHead;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.5);',
  '  float sweep = 1.0 - smoothstep(max(uHead - 0.16, 0.0), uHead + 0.001, vUv.x);',
  '  float tip = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));',
  '  float ridge = 0.55 + 0.45 * cos(vUv.y * 6.2831853);',
  '  float wob = 0.84 + 0.16 * sin(vUv.x * 22.0 - uTime * 30.0);',
  '  float a = (0.30 + 0.70 * rim) * ridge * sweep * tip * wob * uOpacity;',
  '  if (a < 0.008) discard;',
  '  vec3 col = mix(uColor, uColor2, clamp(rim * 0.85 + ridge * 0.25, 0.0, 1.0));',
  '  gl_FragColor = vec4(col * 1.15, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _releaseRibbon(rb) {
  if (!rb) return;
  try { if (rb.mesh && rb.mesh.parent) rb.mesh.parent.remove(rb.mesh); } catch (e) {}
  try { if (rb.geo) rb.geo.dispose(); } catch (e) {}
  try { if (rb.mat) rb.mat.dispose(); } catch (e) {}
  if (rb.mesh) rb.mesh.visible = false;
}

V.slashRibbon = function (pos, dir, opts) {
  if (!_ensure()) return null;
  opts = opts || {};
  var T = T3;
  var x = _px(pos), y = _py(pos) + _num(opts.y, 0), z = _pz(pos);
  var yaw = 0;
  if (typeof dir === 'number') yaw = _num(dir, 0);
  else if (Array.isArray(dir)) yaw = Math.atan2(_num(dir[0], 0), _num(dir[2], 1));
  else if (dir && typeof dir === 'object') {
    if (dir.yaw != null) yaw = _num(dir.yaw, 0);
    else if (dir.x != null || dir.z != null) yaw = Math.atan2(_num(dir.x, 0), _num(dir.z, 1));
  }
  yaw += _num(opts.yaw, 0);

  var R = _clamp(_num(opts.radius, 1.55), 0.2, 12);
  var Wd = _clamp(_num(opts.width, 0.62), 0.05, 5);
  var arc = _clamp(_num(opts.arc, 2.1), 0.4, 6.0);
  var seg = Math.round(_clamp(_num(opts.segments, 12), 6, 32));
  var life = _clamp(_num(opts.life, 0.30), 0.08, 2.0);
  var arch = _clamp(_num(opts.arch, Wd * 0.55), -2, 4);
  var col = opts.color != null ? opts.color : 0xbfeaff;
  var col2 = opts.color2 != null ? opts.color2 : 0xffffff;
  var op = _clamp(_num(opts.opacity, 0.95), 0, 1);
  var spin = _num(opts.spin, 0);
  var roll = _num(opts.roll, 0);

  /* 3D 곡면 초승달 — 단면이 다이아몬드(4각)인 닫힌 솔리드라 정면/측면/위 어느 각도에서도 입체 */
  var rows = seg + 1, vcount = rows * 4;
  var posArr = new Float32Array(vcount * 3);
  var uvArr = new Float32Array(vcount * 2);
  var idx = [];
  var i, k, s, th, taper, w, yb, sinT, cosT, rr, yy, vi, vv;
  for (i = 0; i < rows; i++) {
    s = i / seg;
    th = (s - 0.5) * arc;
    taper = Math.pow(Math.sin(Math.PI * s), 0.72);
    w = Wd * taper;
    yb = arch * Math.sin(Math.PI * s);
    sinT = Math.sin(th); cosT = Math.cos(th);
    for (k = 0; k < 4; k++) {
      if (k === 0) { rr = R - w * 0.5; yy = yb; }
      else if (k === 1) { rr = R; yy = yb + w * 0.42; }
      else if (k === 2) { rr = R + w * 0.5; yy = yb; }
      else { rr = R; yy = yb - w * 0.42; }
      vi = i * 4 + k;
      posArr[vi * 3] = sinT * rr; posArr[vi * 3 + 1] = yy; posArr[vi * 3 + 2] = cosT * rr;
      uvArr[vi * 2] = s; uvArr[vi * 2 + 1] = k / 4;
    }
  }
  for (i = 0; i < seg; i++) {
    for (k = 0; k < 4; k++) {
      var a0 = i * 4 + k, b0 = i * 4 + ((k + 1) % 4), c0 = (i + 1) * 4 + ((k + 1) % 4), d0 = (i + 1) * 4 + k;
      idx.push(a0, b0, c0, a0, c0, d0);
    }
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(posArr, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvArr, 2));
  geo.setIndex(idx);
  try { geo.computeVertexNormals(); } catch (e) {}
  try { geo.computeBoundingSphere(); } catch (e) {}

  var mat = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(col) },
      uColor2: { value: new T.Color(col2) },
      uOpacity: { value: op },
      uHead: { value: 0.02 },
      uTime: { value: 0 }
    },
    vertexShader: RIB_VS,
    fragmentShader: RIB_FS,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false
  });
  var mesh = new T.Mesh(geo, mat);
  mesh.name = 'LowPolyVFX_SlashRibbon';
  mesh.position.set(x, y, z);
  mesh.rotation.set(0, yaw, roll);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;

  var cap = _capList(V.RIBBON_MAX);
  while (ribbons.length >= cap) _releaseRibbon(ribbons.shift());
  var rec = {
    mesh: mesh, geo: geo, mat: mat, t: 0, life: life, yaw0: yaw, roll0: roll,
    spin: spin, scale0: _clamp(_num(opts.scale, 1), 0.1, 6), opacity: op
  };
  ribbons.push(rec);
  if (_scene && mesh.parent !== _scene) _scene.add(mesh);
  _log('ribbon');
  return mesh;
};

/* ================================================================ 6) pillar — 3D 다면체 빛기둥 (프레넬풍 그라데이션 셰이더) */
var PIL_VS = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  vUv = uv;',
  '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
  '  vView = -mv.xyz;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');
var PIL_FS = [
  'uniform vec3 uColor;',
  'uniform vec3 uColor2;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'uniform float uFresPow;',
  'uniform float uCore;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  float nv = abs(dot(normalize(vNormal), normalize(vView)));',
  '  float fres = pow(1.0 - nv, uFresPow);',
  '  float grad = (0.10 + 0.90 * pow(1.0 - vUv.y, 1.45)) * (1.0 - smoothstep(0.70, 1.0, vUv.y));',
  '  float flick = 0.84 + 0.16 * sin(uTime * 16.0 + vUv.y * 9.0 + vUv.x * 12.566);',
  '  float a = ((1.0 - uCore) * (0.12 + 0.88 * fres) + uCore * (0.45 + 0.55 * fres)) * grad * flick * uOpacity;',
  '  if (a < 0.008) discard;',
  '  vec3 col = mix(uColor, uColor2, clamp(pow(fres, 1.5) * 0.9 + uCore * 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(col * 1.1, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _pillarGeo(T, rTop, rBot, seg, hseg) {
  var g = new T.CylinderGeometry(rTop, rBot, 1, seg, hseg, true);
  var out = _flatGeo(g);       /* 비인덱스 + 면별 노멀 = 다면체 각진 기둥 */
  out.translate(0, 0.5, 0);    /* 밑면 y=0 → scale.y = 높이 */
  return out;
}
function _pillarMat(T, col, col2, op, fresPow, core) {
  return new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(col) },
      uColor2: { value: new T.Color(col2) },
      uOpacity: { value: op },
      uTime: { value: 0 },
      uFresPow: { value: fresPow },
      uCore: { value: core }
    },
    vertexShader: PIL_VS,
    fragmentShader: PIL_FS,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false
  });
}
function _releasePillar(rec) {
  if (!rec) return;
  try { if (rec.group && rec.group.parent) rec.group.parent.remove(rec.group); } catch (e) {}
  if (rec.parts) {
    for (var i = 0; i < rec.parts.length; i++) {
      try { rec.parts[i].geo.dispose(); } catch (e) {}
      try { rec.parts[i].mat.dispose(); } catch (e) {}
    }
  }
}

V.pillar = function (pos, opts) {
  if (!_ensure()) return null;
  opts = opts || {};
  var T = T3;
  var x = _px(pos), y = _py(pos) + _num(opts.y, 0), z = _pz(pos);
  var R = _clamp(_num(opts.radius, 0.85), 0.1, 8);
  var H = _clamp(_num(opts.height, 4.2), 0.5, 24);
  var life = _clamp(_num(opts.life, 0.9), 0.12, 5);
  var seg = Math.round(_clamp(_num(opts.segments, 7), 5, 14));
  var col = opts.color != null ? opts.color : 0xffe08a;
  var col2 = opts.color2 != null ? opts.color2 : 0xffffff;
  var op = _clamp(_num(opts.opacity, 0.9), 0, 1);

  var outerGeo = _pillarGeo(T, R * 0.80, R, seg, 3);
  var coreGeo = _pillarGeo(T, R * 0.32, R * 0.46, 5, 1);
  var outerMat = _pillarMat(T, col, col2, op, 2.05, 0.0);
  var coreMat = _pillarMat(T, col, col2, op, 1.15, 1.0);
  var outer = new T.Mesh(outerGeo, outerMat);
  outer.name = 'outer'; outer.frustumCulled = false; outer.renderOrder = 6;
  var core = new T.Mesh(coreGeo, coreMat);
  core.name = 'core'; core.frustumCulled = false; core.renderOrder = 7;
  var g = new T.Group();
  g.name = 'LowPolyVFX_Pillar';
  g.add(outer); g.add(core);
  g.position.set(x, y, z);
  g.scale.set(0.8, 0.001, 0.8);

  var cap = _capList(V.PILLAR_MAX);
  while (pillars.length >= cap) _releasePillar(pillars.shift());
  var rec = {
    group: g,
    parts: [{ mesh: outer, geo: outerGeo, mat: outerMat }, { mesh: core, geo: coreGeo, mat: coreMat }],
    t: 0, life: life, height: H, opacity: op,
    spin: _num(opts.spin, 0.55), grip: _clamp(_num(opts.scale, 1), 0.25, 5)
  };
  pillars.push(rec);
  if (_scene && g.parent !== _scene) _scene.add(g);
  _log('pillar');
  return g;
};

function _capList(max) { return _lowFx() ? Math.max(1, Math.ceil(max * 0.5)) : max; }

/* ==== V152:UPDATE_BEGIN (0 GC 구간 — 이 구간에는 객체 할당이 0건이어야 한다) ==== */
var _UPD = {
  smoke: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    var u = pr.age / pr.life;
    var k = Math.exp(-pr.drag * dt);
    pr.vx *= k; pr.vz *= k; pr.vy = pr.vy * k + 0.9 * dt;   /* 부양 + 감쇠 */
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
    /* v170 소프트 먼지 — smoothstep 으로 부드럽게 커지며 떠오르고 → 끝에서 스르르 알파 페이드아웃 */
    var swell = _smooth(Math.min(1, u / 0.42));
    var fade = 1 - _smooth((u - 0.38) / 0.62);
    var s = pr.size * (0.34 + 0.66 * swell);
    if (s < 0.0005) s = 0.0005;
    pr.sx = s; pr.sy = s; pr.sz = 1;
    pr.fade = fade;
    pr.vis = fade > 0.01;
    return true;
  },
  debris: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    var u = pr.age / pr.life;
    if (pr.grav > 0) pr.vy -= pr.grav * dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
    var hs = pr.size * 0.45;
    if (pr.y - hs < pr.groundY) {                            /* 바닥 바운스 */
      pr.y = pr.groundY + hs;
      if (pr.vy < 0) {
        pr.vy = -pr.vy * pr.bounce;
        pr.vx *= 0.62; pr.vz *= 0.62;
        pr.vrx *= 0.7; pr.vry *= 0.7; pr.vrz *= 0.7;
        pr.bounceN++;
        if (pr.bounceN >= 3 || pr.vy < 1.0) {
          pr.vy = 0; pr.grav = 0;
          pr.vx *= 0.5; pr.vz *= 0.5;
          pr.vrx *= 0.35; pr.vry *= 0.35; pr.vrz *= 0.35;
        }
      }
    }
    pr.rx += pr.vrx * dt; pr.ry += pr.vry * dt; pr.rz += pr.vrz * dt;   /* 3축 회전 */
    var taper = 1 - _smooth((u - 0.74) / 0.26);
    var s = pr.size * taper;
    if (s < 0.0005) s = 0.0005;
    pr.sx = s * 0.92; pr.sy = s * 1.12; pr.sz = s * 0.92;
    return true;
  },
  sparks: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    var u = pr.age / pr.life;
    var sp = Math.sqrt(pr.vx * pr.vx + pr.vy * pr.vy + pr.vz * pr.vz);
    if (sp > 0.0001) {                                       /* 방사형 가속(속도 방향) */
      var add = pr.accel * dt;
      pr.vx += (pr.vx / sp) * add;
      pr.vy += (pr.vy / sp) * add;
      pr.vz += (pr.vz / sp) * add;
    }
    var k = Math.exp(-pr.drag * dt);
    pr.vx *= k; pr.vy *= k; pr.vz *= k;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
    pr.rx += pr.vrx * dt; pr.ry += pr.vry * dt; pr.rz += pr.vrz * dt;
    var taper = Math.pow(1 - u, 1.35);                       /* 스케일 테이퍼 */
    var pop = pr.age * 45; if (pop > 1) pop = 1;
    var s = pr.size * taper * pop;
    if (s < 0.0005) s = 0.0005;
    pr.sx = s; pr.sy = s * 1.25; pr.sz = s;
    return true;
  },
  spikes: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    if (pr.age < 0) { pr.vis = false; return true; }          /* 링 지연 대기 */
    pr.vis = true;
    var u = pr.age / pr.life;
    var pop;
    if (u < 0.20) pop = _easeOutBack(u / 0.20);               /* 0 → 1 (살짝 오버슈트) */
    else if (u < 0.68) pop = 1;                               /* 유지 */
    else pop = 1 - _easeInCubic((u - 0.68) / 0.32);           /* 1 → 0 팝업 다운 */
    if (pop < 0.001) pop = 0.001;
    var hs = pr.w * (0.5 + 0.5 * (pop > 1 ? 1 : pop));
    pr.sx = hs; pr.sz = hs; pr.sy = pr.h * pop;
    pr.ry += pr.spin * dt;
    return true;
  }
};

function _tickPools(dt) {
  var q, name, pool, items, parts, i, j, pr, part, w, alive, fn, arr;
  for (q = 0; q < POOL_NAMES.length; q++) {
    name = POOL_NAMES[q];
    pool = pools[name];
    if (!pool) continue;
    items = pool.items; parts = pool.parts;
    for (j = 0; j < parts.length; j++) parts[j].w = 0;
    alive = 0; fn = _UPD[name];
    for (i = 0; i < items.length; i++) {
      pr = items[i];
      if (!pr.alive) continue;
      if (!fn(pr, dt)) { pr.alive = false; pr.vis = false; continue; }
      alive++;
      if (!pr.vis) continue;
      part = parts[pr.part] || parts[0];
      w = part.w;
      if (w >= pool.cap) continue;
      if (pool.soft) {
        _q.identity();
      } else {
        _e.set(pr.rx, pr.ry, pr.rz);
        _q.setFromEuler(_e);
      }
      _v3.set(pr.x, pr.y, pr.z);
      _s3.set(pr.sx, pr.sy, pool.soft ? 1 : pr.sz);
      _m4.compose(_v3, _q, _s3);
      part.mesh.setMatrixAt(w, _m4);
      arr = part.mesh.instanceColor.array;
      arr[w * 3] = pr.r; arr[w * 3 + 1] = pr.g; arr[w * 3 + 2] = pr.b;
      if (pool.soft) {
        var fArr = part.mesh.geometry.attributes.aFade.array; fArr[w] = pr.fade == null ? 1 : pr.fade;
      }
      part.w = w + 1;
    }
    pool.active = alive;
    for (j = 0; j < parts.length; j++) {
      part = parts[j];
      if (part.mesh.count !== part.w) part.mesh.count = part.w;
      part.mesh.visible = part.w > 0;
      if (part.w > 0) {
        part.mesh.instanceMatrix.needsUpdate = true;
        part.mesh.instanceColor.needsUpdate = true;
        if (pool.soft) part.mesh.geometry.attributes.aFade.needsUpdate = true;
      }
    }
  }
}

function _tickRibbons(dt) {
  var i, rb, u, head, env, sc, tail;
  for (i = ribbons.length - 1; i >= 0; i--) {
    rb = ribbons[i];
    rb.t += dt;
    u = rb.t / rb.life;
    if (u >= 1) { _releaseRibbon(rb); ribbons.splice(i, 1); continue; }
    head = u / 0.42; if (head > 1) head = 1; head = 1 - (1 - head) * (1 - head);
    env = (u < 0.12 ? u / 0.12 : 1) * (u > 0.35 ? Math.pow(1 - (u - 0.35) / 0.65, 1.3) : 1);
    tail = 1 - u;
    sc = rb.scale0 * (0.86 + 0.22 * (1 - tail * tail * tail));
    rb.mesh.scale.set(sc, sc, sc);
    rb.mesh.rotation.y = rb.yaw0 + rb.spin * rb.t;
    rb.mesh.rotation.z = rb.roll0 * (1 - 0.35 * u);
    rb.mat.uniforms.uHead.value = head;
    rb.mat.uniforms.uOpacity.value = rb.opacity * env;
    rb.mat.uniforms.uTime.value = rb.t;
  }
}

function _tickPillars(dt) {
  var i, j, rec, u, grow, gk, fade, sc;
  for (i = pillars.length - 1; i >= 0; i--) {
    rec = pillars[i];
    rec.t += dt;
    u = rec.t / rec.life;
    if (u >= 1) { _releasePillar(rec); pillars.splice(i, 1); continue; }
    grow = u / 0.22; if (grow > 1) grow = 1;
    gk = 1 - grow; grow = 1 - gk * gk * gk;
    fade = u < 0.60 ? 1 : 1 - _smooth((u - 0.60) / 0.40);
    sc = (0.78 + 0.22 * grow) * rec.grip;
    rec.group.scale.set(sc, Math.max(0.001, grow * rec.height), sc);
    rec.group.rotation.y += dt * rec.spin;
    for (j = 0; j < rec.parts.length; j++) {
      rec.parts[j].mat.uniforms.uTime.value = rec.t;
      rec.parts[j].mat.uniforms.uOpacity.value = rec.opacity * fade;
    }
  }
}

/* v170 — 레벨 비례 VFX 스케일 계수 (44508 "처음부터 너무 기술이 화려하다")
   Lv.1~2: 0.45~0.6× (절제된 타격) · Lv.3~5: 0.75~0.9× · Lv.6+: 1.0→1.25× (풀 이펙트) */
V.levelK = function (lv) {
  lv = +lv || 1;
  if (lv <= 2) return 0.52;
  if (lv <= 3) return 0.75;
  if (lv <= 4) return 0.80;
  if (lv <= 5) return 0.88;
  if (lv <= 6) return 1.0;
  return Math.min(1.25, 1.0 + (lv - 6) * 0.05);
};
V.SOFT_DUST = true;   /* v170: smoke = 소프트 알파 빌보드(1드로우콜) — 불투명 다면체 덩어리 0 */

V.update = function (dt) {
  dt = +dt;
  if (!(dt > 0) || !isFinite(dt)) return;      /* NaN · 0 · 음수 방어 */
  if (dt > MAX_DT) dt = MAX_DT;                /* 탭 복귀·hidden 프레임 폭주 방어 (≤ 0.05) */
  if (root && root.document && root.document.hidden) return;   /* hidden 정지 */
  if (!built) return;
  _tickPools(dt);
  _tickRibbons(dt);
  _tickPillars(dt);
};
/* ==== V152:UPDATE_END ==== */

/* ================================================================ 7) attach · clear · stats */
function _attachInternal(scene) {
  if (!scene || !group) return;
  var i;
  if (group.parent && group.parent !== scene) { try { group.parent.remove(group); } catch (e) {} }
  if (group.parent !== scene) scene.add(group);
  for (i = 0; i < ribbons.length; i++) {
    if (ribbons[i].mesh.parent !== scene) {
      try { if (ribbons[i].mesh.parent) ribbons[i].mesh.parent.remove(ribbons[i].mesh); } catch (e) {}
      scene.add(ribbons[i].mesh);
    }
  }
  for (i = 0; i < pillars.length; i++) {
    if (pillars[i].group.parent !== scene) {
      try { if (pillars[i].group.parent) pillars[i].group.parent.remove(pillars[i].group); } catch (e) {}
      scene.add(pillars[i].group);
    }
  }
}

V.attach = function (scene) {
  if (!scene) return V;
  _scene = scene;
  if (_ensure()) _attachInternal(scene);
  return V;
};

V.clear = function (scene) {
  var i, j, q, pool, part;
  if (scene && _scene && scene !== _scene) return V;
  if (built && pools) {
    for (q = 0; q < POOL_NAMES.length; q++) {
      pool = pools[POOL_NAMES[q]];
      if (!pool) continue;
      for (i = 0; i < pool.items.length; i++) { pool.items[i].alive = false; pool.items[i].vis = false; }
      pool.active = 0;
      for (j = 0; j < pool.parts.length; j++) {
        part = pool.parts[j];
        part.w = 0;
        part.mesh.count = 0;
        part.mesh.visible = false;
      }
    }
  }
  for (i = ribbons.length - 1; i >= 0; i--) { _releaseRibbon(ribbons[i]); ribbons.splice(i, 1); }
  for (i = pillars.length - 1; i >= 0; i--) { _releasePillar(pillars[i]); pillars.splice(i, 1); }
  return V;
};

V.stats = function () {
  var out = {
    version: VERSION, low: _lowFx(), maxDt: MAX_DT, built: built, attached: !!_scene,
    pools: {}, active: {}, caps: {}, dropped: {}, spawned: {},
    ribbons: ribbons.length, pillars: pillars.length,
    ribbonCap: _capList(V.RIBBON_MAX), pillarCap: _capList(V.PILLAR_MAX)
  };
  var q, name, pool, cap, total = 0;
  for (q = 0; q < POOL_NAMES.length; q++) {
    name = POOL_NAMES[q];
    cap = V.POOL_CAPS[name];
    pool = (built && pools) ? pools[name] : null;
    out.caps[name] = cap;
    out.pools[name] = { cap: cap, capEff: _effCap(cap), alive: pool ? pool.active : 0, parts: pool ? pool.parts.length : 0 };
    out.active[name] = pool ? pool.active : 0;
    out.dropped[name] = pool ? pool.dropped : 0;
    out.spawned[name] = pool ? pool.spawned : 0;
    total += out.active[name];
  }
  out.active.total = total;
  return out;
};

/* 테스트·검증용 훅 */
V._effCaps = function () {
  return {
    low: _lowFx(),
    smoke: _effCap(V.POOL_CAPS.smoke), debris: _effCap(V.POOL_CAPS.debris),
    sparks: _effCap(V.POOL_CAPS.sparks), spikes: _effCap(V.POOL_CAPS.spikes),
    ribbon: _capList(V.RIBBON_MAX), pillar: _capList(V.PILLAR_MAX)
  };
};

/* ================================================================ 8) 노출 (window.LowPolyVFX · CPL.LowPolyVFX) */
if (root) {
  root.LowPolyVFX = V;
  try {
    if (root.CPL) root.CPL.LowPolyVFX = V;
    else root.CPL = { LowPolyVFX: V };
  } catch (e) {}
}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = V; } catch (e) {} }

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
