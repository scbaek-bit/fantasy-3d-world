/* 🐾 팡팡 펫 월드 — v143 전투 3D VFX (평면 동그란 링 0 · 진짜 3D 검기 리본 · 방향성 스파크 · 환경 임팩트 5종)
   CPL.V143VFX API
     slash(scene, { x, y, z, facing, kind:'h'|'diag'|'cross'|'spin'|'helix'|'line', color, size, width, life, owner, pal })
       → 월드 공간에 고정된 3D 리본 메시(빌보드 아님 · 평면 링 지오메트리 미사용) — ShaderMaterial 로 코어(흰색)→스킬색 그라디언트,
         머리(head)가 휩쓸고 지나가며 꼬리가 사라지는 스윕 애니메이션. 저사양(W.lowspec/gfx:'low')은 Sakuga 스프라이트 3연발 폴백.
     sparks(scene, x, y, z, { count, color, dirX, dirZ, spread, speed, up, life }) → 옥타헤드론 3D 스파크(풀 재사용).
     impact(scene, type, x, z, opts) → 'crack'(바닥 균열 데칼) · 'fire'(불기둥) · 'lightning'(번개 줄기) · 'lightpillar'(빛기둥) · 'meteor'(유성 낙하).
     marker(scene, x, z, { color, r, life }) → 4코너 브래킷 지면 마커(링 금지 규칙의 조준 표시).
     update(dt) — hero.update 안에서 매 프레임 호출. stats() → 최근 5초 리본/스파크/임팩트 수(자동 검수 훅).
   성능 예산: 동시 리본 4 · 임팩트 8 · 스파크 16 · 마커 6. ShaderMaterial 2종(리본 / 기둥). 지오메트리·캔버스 텍스처는 캐시/1회 생성. */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
var W = D.W || (D.W = {});
var TAU = Math.PI * 2;

var V = D.V143VFX = {
  version: 143,
  ribbons: [],
  _sparks: [],
  impacts: [],
  markers: [],
  plays: { ribbon: 0, spark: 0, impact: 0, marker: 0 },
  _events: { ribbon: [], spark: [], impact: [], marker: [] },
  caps: { ribbon: 4, impact: 8, spark: 16, marker: 6 }
};

function _log(kind) { var a = V._events[kind]; a.push(Date.now()); if (a.length > 96) a.shift(); }
function _recent(kind) { var a = V._events[kind], now = Date.now(), n = 0; for (var i = 0; i < a.length; i++) if (now - a[i] <= 5000) n++; return n; }
function _lowSpec() {
  try {
    if (W.lowspec) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (D.game && D.game.settings && D.game.settings.gfx === 'low') return true;
  } catch (e) {}
  return false;
}
/* v149: 저사양/저FPS 시 동시 VFX 상한 50% 캡 (리본 4→2 · 스파크 16→8 · 임팩트 8→4 · 마커 6→3) — 타격감은 Sakuga·스파크 최소치로 유지 */
function _cap(name) {
  var base = (V.caps && V.caps[name]) || 0;
  if (!_lowSpec() || base <= 1) return base;
  return Math.max(1, Math.ceil(base * 0.5));
}
V.effectiveCaps = function () {
  return { ribbon: _cap('ribbon'), impact: _cap('impact'), spark: _cap('spark'), marker: _cap('marker'), low: _lowSpec() };
};
function _three() { return (typeof window !== 'undefined' && window.THREE) ? window.THREE : null; }
/* v167: 저사양 검기 폴백용 LowPolyVFX 지연 조회 (미탑재·구형에서는 null → Sakuga 폴백 유지) */
function _lp3d() {
  try {
    var LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || typeof LP.attach !== 'function' || typeof LP.slashRibbon !== 'function' || typeof LP.sparks !== 'function') return null;
    return LP;
  } catch (e) { return null; }
}
function _sceneAlive(scene) { return !!(scene && scene.isScene !== false); }

/* ================================================================ stats (자동 검수 훅) */
V.stats = function () {
  var meshes = 0, i;
  for (i = 0; i < V.ribbons.length; i++) meshes += V.ribbons[i].meshes || 1;
  for (i = 0; i < V._sparks.length; i++) meshes += 1;
  for (i = 0; i < V.impacts.length; i++) meshes += V.impacts[i].meshes || 1;
  for (i = 0; i < V.markers.length; i++) meshes += 1;
  return {
    ribbons: V.ribbons.length, sparks: V._sparks.length, impacts: V.impacts.length, markers: V.markers.length, meshes: meshes,
    plays: { ribbon: V.plays.ribbon, spark: V.plays.spark, impact: V.plays.impact, marker: V.plays.marker },
    recent: { ribbon: _recent('ribbon'), spark: _recent('spark'), impact: _recent('impact'), marker: _recent('marker') }
  };
};
W.combatVfxStats = V.stats;

/* ================================================================ 1) SlashRibbon — 진짜 3D 검기 리본 */
var RIB_N = 12;
var RIB_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
var RIB_FS = [
  'uniform vec3 uColor; uniform float uHead; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float d = uHead - vUv.x;',
  '  float lead = smoothstep(0.0, 0.035, d);',
  '  float fade = 1.0 - clamp(d / 0.92, 0.0, 1.0);',
  '  float a = lead * pow(fade, 1.25);',
  '  float edge = 1.0 - vUv.y;',
  '  float core = pow(max(edge, 0.0), 4.0);',
  '  vec3 col = mix(uColor * 1.45, vec3(1.0), core);',
  '  col += uColor * (0.5 * pow(max(edge, 0.0), 2.0));   /* v151(#66734): 검기 발광↑ — 궤적 외곽까지 색광이 살아나게 */',
  '  a *= 0.12 + 0.88 * pow(max(edge, 0.0), 1.35);',
  '  a = clamp(a * 1.2 + 0.02, 0.0, 1.0);',
  '  a *= uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

/* 리본 띠 스펙 — 로컬 좌표(전방 +z, 오른쪽 +x, 위 +y). 각 샘플 { p:[x,y,z] 중심, b:[x,y,z] 띠 폭 방향, w:폭, t:0..1 } */
function _ribbonStrip(kind, R, Wd, arc) {
  var pts = [], i, t, ang, half, x, y, z, w, bx, by, bz, p;
  if (kind === 'line') {
    for (i = 0; i <= RIB_N; i++) {
      t = i / RIB_N;
      pts.push({ p: [0, 0.28 * t * t, R * t], b: [0, 1, 0], w: Wd * Math.pow(Math.sin(Math.PI * t), 0.6), t: t });
    }
    return pts;
  }
  if (kind === 'spin' || kind === 'helix') {
    var turns = kind === 'spin' ? 1.12 : 1.5, rad = kind === 'spin' ? R : R * 0.62;
    var y0 = kind === 'spin' ? -0.42 : -0.5, y1 = kind === 'spin' ? 0.42 : 1.35;
    for (i = 0; i <= RIB_N; i++) {
      t = i / RIB_N;
      ang = -turns * Math.PI + t * turns * TAU;
      y = y0 + (y1 - y0) * t;
      w = Wd * (kind === 'spin' ? 1.15 : 0.95) * Math.pow(Math.sin(Math.PI * t), 0.55);
      pts.push({ p: [Math.sin(ang) * rad, y, Math.cos(ang) * rad], b: [0, 1, 0], w: w, t: t });
    }
    return pts;
  }
  if (kind === 'diag') {
    /* 대각 검기 — 오른쪽 아래 → 왼쪽 위로 휘어 오르는 사선 리본 */
    var a = 0.86, ca = Math.cos(a), sa = Math.sin(a);
    half = arc || 1.02;
    for (i = 0; i <= RIB_N; i++) {
      t = i / RIB_N;
      ang = half - 2 * half * t;            /* +half(아래) → -half(위) */
      var s = Math.sin(ang) * R, c = Math.cos(ang) * R;
      x = s * ca; y = s * sa; z = c;
      bx = Math.sin(ang) * ca; by = Math.sin(ang) * sa; bz = Math.cos(ang);
      w = Wd * Math.pow(Math.sin(Math.PI * t), 0.62);
      pts.push({ p: [x, y, z], b: [bx, by, bz], w: w, t: t });
    }
    return pts;
  }
  /* 'h' — 가로 베기: 수평면 호(살짝 위로 들림) */
  half = arc || 1.08;
  for (i = 0; i <= RIB_N; i++) {
    t = i / RIB_N;
    ang = -half + 2 * half * t;
    x = Math.sin(ang) * R; z = Math.cos(ang) * R; y = 0.12 * Math.sin(Math.PI * t);
    bx = Math.sin(ang); by = 0.1 * Math.cos(Math.PI * t); bz = Math.cos(ang);
    w = Wd * Math.pow(Math.sin(Math.PI * t), 0.62);
    pts.push({ p: [x, y, z], b: [bx, by, bz], w: w, t: t });
  }
  return pts;
}

function _buildRibbonGeometry(THREE, strips) {
  var pos = [], uv = [], idx = [], base = 0, s, i, q, P, B, hw, tx, ty, tz;
  for (s = 0; s < strips.length; s++) {
    var pts = strips[s];
    for (i = 0; i < pts.length; i++) {
      q = pts[i]; P = q.p; B = q.b; hw = q.w * 0.5;
      /* 삼각함수 없이 정규화 */
      var bl = Math.sqrt(B[0] * B[0] + B[1] * B[1] + B[2] * B[2]) || 1;
      tx = B[0] / bl * hw; ty = B[1] / bl * hw; tz = B[2] / bl * hw;
      pos.push(P[0] + tx, P[1] + ty, P[2] + tz); uv.push(q.t, 0);   /* v=0 절삭날(바깥) */
      pos.push(P[0] - tx, P[1] - ty, P[2] - tz); uv.push(q.t, 1);   /* v=1 안쪽 꼬리 */
    }
    for (i = 0; i < pts.length - 1; i++) {
      var a0 = base + i * 2;
      idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3);
    }
    base += pts.length * 2;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function _killRibbon(i) {
  var r = V.ribbons[i]; if (!r) return;
  try { if (r.group && r.group.removeFromParent) r.group.removeFromParent(); else if (r.group && r.group.parent) r.group.parent.remove(r.group); } catch (e) {}
  try { r.geo.dispose(); } catch (e) {}
  try { r.mat.dispose(); } catch (e) {}
  V.ribbons.splice(i, 1);
}

V.slash = function (scene, o) {
  o = o || {};
  var THREE = _three(); if (!scene || !THREE || !THREE.BufferGeometry) return null;
  var kind = o.kind || 'h';
  /* v151(#66734): 3연타 동작·검기 확대 — 아크 크기 4.4→6.4 · 두께 0.95→1.5 상한 상향 */
  var size = Math.max(1.0, Math.min(6.4, +o.size || 2.2));
  var width = Math.max(0.12, Math.min(1.5, o.width != null ? +o.width : size * 0.22));
  var life = Math.max(0.12, Math.min(0.5, +o.life || 0.2));
  var color = o.color != null ? o.color : 0x8fd0ff;
  if (_lowSpec()) {
    /* v167: 저사양 검기도 2D Sakuga 스프라이트 대신 3D LowPolyVFX(초승달 리본 + 불티) — 던전·필드 Sprite 0.
       LowPolyVFX 미탑재(단독 로드·구형)에서만 아래 Sakuga 3연발 폴백을 그대로 쓴다. */
    var LP3 = _lp3d();
    if (LP3) {
      try {
        var yaw3 = +o.facing || 0, dx3 = Math.sin(yaw3), dz3 = Math.cos(yaw3);
        var px3 = +o.x || 0, py3 = o.y != null ? +o.y : 1.05, pz3 = +o.z || 0;
        LP3.attach(scene);
        LP3.slashRibbon({ x: px3 + dx3 * size * 0.20, y: py3 - 0.12, z: pz3 + dz3 * size * 0.20 }, yaw3, {
          radius: Math.max(0.55, Math.min(4.2, size * 0.46)), width: Math.max(0.22, Math.min(0.95, width * 0.9)),
          arc: (kind === 'cross' || kind === 'spin') ? 4.4 : 2.2, life: kind === 'cross' ? 0.28 : 0.22,
          color: color, color2: 0xffffff, opacity: 0.85, spin: kind === 'spin' ? 5.5 : 0
        });
        LP3.sparks({ x: px3 + dx3 * size * 0.4, y: py3, z: pz3 + dz3 * size * 0.4 }, { count: 6, size: 0.13, power: 1.05, life: 0.3, spread: 0.2, colors: [color, 0xffffff] });
      } catch (e) {}
      V.plays.ribbon++; _log('ribbon');
      return { low: true, lp3d: true, kind: kind };
    }
    /* 저사양 · LowPolyVFX 미탑재: Sakuga 검기 스프라이트 3연발 폴백(링 금지) */
    try {
      if (D.Sakuga && D.Sakuga.play) {
        var eff = (kind === 'cross' || kind === 'spin') ? 'slash_cross' : kind === 'diag' ? 'slash_rising' : kind === 'line' ? 'thrust_pierce' : 'slash_horizontal';
        var yaw = +o.facing || 0, fx = Math.sin(yaw), fz = Math.cos(yaw);
        for (var k = 0; k < 3; k++) D.Sakuga.play(scene, eff, { x: (o.x || 0) + fx * (0.5 + k * 0.35) * size * 0.5, y: o.y != null ? o.y : 1.05, z: (o.z || 0) + fz * (0.5 + k * 0.35) * size * 0.5, pal: o.pal || 'azure_steel', size: size * (0.9 + k * 0.12), flip: fx < -0.08, rot: k ? (fx >= 0 ? 0.1 : -0.1) : 0 });
      }
    } catch (e) {}
    V.plays.ribbon++; _log('ribbon');
    return { low: true, kind: kind };
  }
  var strips = [];
  if (kind === 'cross') strips = [_ribbonStrip('h', size, width, 1.0), _ribbonStrip('diag', size * 1.02, width * 0.92, 1.0)];
  else strips = [_ribbonStrip(kind, size, width, 0)];
  var geo = _buildRibbonGeometry(THREE, strips);
  var mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uHead: { value: 0 }, uOpacity: { value: 1 } },
    vertexShader: RIB_VS, fragmentShader: RIB_FS,
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
  });
  var mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'CPL_SlashRibbon_' + kind;
  var group = new THREE.Group(); group.add(mesh);
  group.position.set(+o.x || 0, o.y != null ? +o.y : 1.04, +o.z || 0);
  group.rotation.y = +o.facing || 0;
  scene.add(group);
  while (V.ribbons.length >= _cap('ribbon')) _killRibbon(0);
  var rec = { kind: kind, group: group, mesh: mesh, meshes: 1, geo: geo, mat: mat, scene: scene, t: 0, life: life, sweepDur: life * 0.42, owner: o.owner || null, head: 0 };
  V.ribbons.push(rec);
  V.plays.ribbon++; _log('ribbon');
  return mesh;
};

/* ================================================================ 2) Spark3D — 방향성 타격 스파크 (옥타헤드론 풀) */
var _sparkGeo = null, _sparkMats = {}, _sparkPool = [];
function _sparkMat(THREE, color) {
  var key = String(color);
  if (!_sparkMats[key]) _sparkMats[key] = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  return _sparkMats[key];
}
V.sparks = function (scene, x, y, z, o) {
  o = o || {};
  var THREE = _three(); if (!scene || !THREE || !THREE.OctahedronGeometry) return 0;
  if (!_sparkGeo) _sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
  var _ps = (W.particleScale != null ? W.particleScale : 1);
  if (_lowSpec()) _ps = Math.min(_ps, 0.5);   /* v149: 저사양/저FPS → 스파크 생성량 최대 50% */
  var n = Math.max(1, Math.round((o.count || 12) * _ps));
  var sparkCap = _cap('spark');
  n = Math.min(n, sparkCap);
  var color = o.color != null ? o.color : 0xffe4a0;
  var dirGiven = (o.dirX != null || o.dirZ != null);
  var baseAng = dirGiven ? Math.atan2(+o.dirX || 0, +o.dirZ || 0) : 0;
  var spread = o.spread != null ? +o.spread : (dirGiven ? 1.5 : TAU);
  var spd = o.speed != null ? +o.speed : 1;
  var made = 0;
  for (var i = 0; i < n; i++) {
    var a = dirGiven ? (baseAng + (Math.random() - 0.5) * spread) : (Math.random() * TAU);
    var v = (3.2 + Math.random() * 1.8) * spd;
    var p = null, j;
    for (j = 0; j < _sparkPool.length; j++) if (!_sparkPool[j].active) { p = _sparkPool[j]; break; }
    if (!p) {
      if (_sparkPool.length >= sparkCap * 2) { p = _sparkPool[0]; _sparkRelease(p); }
      else { p = { mesh: new THREE.Mesh(_sparkGeo, _sparkMat(THREE, color)), active: false }; _sparkPool.push(p); }
    }
    p.active = true; p.scene = scene;
    if (p.mesh.parent !== scene) scene.add(p.mesh);
    p.mesh.visible = true; p.mesh.material = _sparkMat(THREE, i % 2 ? color : 0xfff3c4);
    p.mesh.position.set(+x || 0, +y || 0, +z || 0);
    p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; p.vy = (o.up != null ? +o.up : 2.0) + Math.random() * 2.0;
    p.max = (o.life != null ? +o.life : 0.36) + Math.random() * 0.14;
    p.size = 0.72 + Math.random() * 0.7; p.grav = o.grav != null ? +o.grav : 11; p.t = 0;
    p.mesh.scale.setScalar(p.size);
    p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    V._sparks.push(p); made++;
  }
  while (V._sparks.length > sparkCap) { var old = V._sparks.shift(); _sparkRelease(old); }
  V.plays.spark++; _log('spark');
  return made;
};
function _sparkRelease(p) { if (!p) return; p.active = false; try { if (p.mesh) { p.mesh.visible = false; if (p.mesh.parent && p.mesh.parent.remove) p.mesh.parent.remove(p.mesh); } } catch (e) {} }

/* ================================================================ 3) 환경 임팩트 5종 — ①균열 ②불기둥 ③번개 ④빛기둥 ⑤유성 */
var _crackTexCache = null;
function _crackTexture(THREE) {
  if (_crackTexCache !== null) return _crackTexCache;
  try {
    if (typeof document === 'undefined' || !document.createElement || !THREE.CanvasTexture) { _crackTexCache = null; return null; }
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    var g = cv.getContext('2d'); if (!g) { _crackTexCache = null; return null; }
    g.clearRect(0, 0, 256, 256);
    var c = 128; var grd = g.createRadialGradient(c, c, 2, c, c, 112);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(0.28, 'rgba(255,236,190,0.55)'); grd.addColorStop(0.7, 'rgba(255,180,80,0.12)'); grd.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(c, c, 112, 0, TAU); g.fill();
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff; }
    for (var k = 0; k < 6; k++) {
      var ang = (k / 6) * TAU + (rnd() - 0.5) * 0.4;
      var px = c, py = c, len = 0, w0 = 7.5;
      g.lineCap = 'round'; g.strokeStyle = 'rgba(255,250,235,0.95)'; g.shadowColor = 'rgba(255,170,60,0.9)'; g.shadowBlur = 8;
      for (var s = 0; s < 7; s++) {
        var step = 12 + rnd() * 9; len += step;
        var jitter = (rnd() - 0.5) * 0.55;
        var nx = px + Math.cos(ang + jitter) * step, ny = py + Math.sin(ang + jitter) * step;
        g.lineWidth = Math.max(1.2, w0 * (1 - s / 7.5));
        g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        if (s === 3) { g.lineWidth *= 0.6; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(ang + jitter + 0.9) * 18, ny + Math.sin(ang + jitter + 0.9) * 18); g.stroke(); }
        px = nx; py = ny;
      }
    }
    g.shadowBlur = 0;
    var tex = new THREE.CanvasTexture(cv); tex.needsUpdate = true;
    _crackTexCache = tex; return tex;
  } catch (e) { _crackTexCache = null; return null; }
}

var PILLAR_VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vView; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
var FIRE_FS = [
  'uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vView;',
  'void main(){',
  '  float y = vUv.y;',
  '  float wave = 0.62 + 0.38 * sin(y * 16.0 - uTime * 11.0 + vUv.x * 12.566);',
  '  float core = pow(clamp(1.0 - y, 0.0, 1.0), 1.3);',
  '  vec3 col = mix(uColor * 1.5, vec3(1.0, 0.95, 0.72), core * 0.55 * wave);',
  '  float a = core * wave * uOpacity;',
  '  a *= 0.55 + 0.45 * abs(dot(normalize(vN), normalize(vView)));',
  '  if (a < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');
var LIGHT_FS = [
  'uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vView;',
  'void main(){',
  '  float y = vUv.y;',
  '  float core = pow(clamp(1.0 - y, 0.0, 1.0), 0.9);',
  '  float shimmer = 0.82 + 0.18 * sin(y * 22.0 - uTime * 6.0 + vUv.x * 6.283);',
  '  vec3 col = mix(uColor, vec3(1.0), core * 0.7);',
  '  float a = core * shimmer * uOpacity;',
  '  a *= 0.35 + 0.65 * abs(dot(normalize(vN), normalize(vView)));',
  '  if (a < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _evictImpact() {
  var old = V.impacts.shift();
  if (old) _disposeImpact(old);
}
function _disposeImpact(rec) {
  if (!rec) return;
  try { if (rec.group && rec.group.parent) rec.group.removeFromParent ? rec.group.removeFromParent() : rec.group.parent.remove(rec.group); else if (rec.mesh && rec.mesh.parent) rec.mesh.removeFromParent ? rec.mesh.removeFromParent() : rec.mesh.parent.remove(rec.mesh); } catch (e) {}
  try { rec.group && rec.group.traverse ? rec.group.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }) : 0; } catch (e) {}
  try { if (!rec.group) { if (rec.geo) rec.geo.dispose(); if (rec.mat) rec.mat.dispose(); } } catch (e) {}
}
function _pushImpact(rec) {
  while (V.impacts.length >= _cap('impact')) _evictImpact();
  V.impacts.push(rec); V.plays.impact++; _log('impact');
}

function _spawnCrack(scene, x, z, r, color, o) {
  var THREE = _three(); if (!THREE) return null;
  var geo = new THREE.PlaneGeometry(r * 2, r * 2);
  var tex = _crackTexture(THREE);
  var mat = new THREE.MeshBasicMaterial({ color: tex ? 0xffffff : color, map: tex || null, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(+x || 0, 0.03 + (o.y || 0), +z || 0); m.renderOrder = 3; m.name = 'CPL_CrackDecal';
  scene.add(m);
  var rec = { kind: 'crack', mesh: m, geo: geo, mat: mat, scene: scene, t: 0, life: o.life != null ? +o.life : 3.6, owner: o.owner || null };
  _pushImpact(rec);
  V.sparks(scene, x, 0.3, z, { count: o.debris != null ? o.debris : 8, color: color, dirX: 0, dirZ: 0, up: 2.6, grav: 11 });
  try { if (D.Sakuga && D.Sakuga.play && o.sakuga !== false) D.Sakuga.play(scene, 'ground_slam', { x: x, y: 0.85, z: z, pal: o.pal || 'impact_amber', size: Math.max(2.4, r * 1.5) }); } catch (e) {}
  return rec;
}

function _spawnPillar(scene, kind, x, z, o) {
  var THREE = _three(); if (!THREE) return null;
  var isFire = kind === 'fire';
  var h = o.h != null ? +o.h : (isFire ? 4.2 : 6);
  var rTop = isFire ? 0.95 : 0.4, rBot = isFire ? 0.55 : 0.4;
  var geo = new THREE.CylinderGeometry(rTop, rBot, h, 12, 1, true);
  geo.translate(0, h / 2, 0);
  var color = o.color != null ? o.color : (isFire ? 0xff8a2a : 0xfff2c0);
  var mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: PILLAR_VS, fragmentShader: isFire ? FIRE_FS : LIGHT_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
  });
  var m = new THREE.Mesh(geo, mat); m.position.set(+x || 0, 0.02, +z || 0); m.renderOrder = 4; m.frustumCulled = false; m.name = isFire ? 'CPL_FirePillar' : 'CPL_LightPillar';
  scene.add(m);
  var rise = 0.12, hold = isFire ? 0.42 : 0.75, fade = isFire ? 0.22 : 0.25;
  var rec = { kind: isFire ? 'fire' : 'lightpillar', mesh: m, geo: geo, mat: mat, scene: scene, t: 0, rise: rise, hold: hold, fade: fade, life: rise + hold + fade, owner: o.owner || null };
  _pushImpact(rec);
  if (isFire) V.sparks(scene, x, 0.4, z, { count: 10, color: 0xffb347, dirX: 0, dirZ: 0, up: 3.2, spread: TAU });
  return rec;
}

function _boltGeometry(THREE, x, z, topY, hw, segs) {
  var pos = [], i, ax = x, ay = topY, az = z;
  for (i = 1; i <= segs; i++) {
    var t = i / segs;
    var nx = x + (i === segs ? 0 : (Math.random() - 0.5) * 1.5 * (1 - t)), nz = z + (i === segs ? 0 : (Math.random() - 0.5) * 1.5 * (1 - t));
    var ny = i === segs ? 0.12 : topY * (1 - t);
    /* X 방향 쿼드 */
    pos.push(ax - hw, ay, az, ax + hw, ay, az, nx + hw, ny, nz, ax - hw, ay, az, nx + hw, ny, nz, nx - hw, ny, nz);
    /* Z 방향 쿼드(십자) */
    pos.push(ax, ay, az - hw, ax, ay, az + hw, nx, ny, nz + hw, ax, ay, az - hw, nx, ny, nz + hw, nx, ny, nz - hw);
    ax = nx; ay = ny; az = nz;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeBoundingSphere();
  return geo;
}
function _spawnLightning(scene, x, z, color, o) {
  var THREE = _three(); if (!THREE) return null;
  var topY = o.top != null ? +o.top : 6.0, segs = 6;
  var geo = _boltGeometry(THREE, x, z, topY, 0.09, segs);
  var mat = new THREE.MeshBasicMaterial({ color: color != null ? color : 0xbfe6ff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 7; m.name = 'CPL_LightningBolt';
  scene.add(m);
  var rec = { kind: 'lightning', mesh: m, geo: geo, mat: mat, scene: scene, t: 0, life: 0.28, x: x, z: z, topY: topY, hw: 0.09, segs: segs, flashed: false, owner: o.owner || null };
  _pushImpact(rec);
  try { if (D.Sakuga && D.Sakuga.play) D.Sakuga.play(scene, 'parry_clash', { x: x, y: 1.1, z: z, pal: o.pal || 'azure_steel', size: 2.4 }); } catch (e) {}
  V.sparks(scene, x, 0.4, z, { count: 8, color: color != null ? color : 0xbfe6ff, up: 2.8, spread: TAU });
  return rec;
}

function _spawnMeteor(scene, x, z, color, o) {
  var THREE = _three(); if (!THREE) return null;
  var fall = o.fall != null ? +o.fall : 0.5;
  var tx = (+x || 0) + (o.jitter != null ? (Math.random() - 0.5) * +o.jitter : (Math.random() - 0.5) * 0.6);
  var tz = (+z || 0) + (o.jitter != null ? (Math.random() - 0.5) * +o.jitter : (Math.random() - 0.5) * 0.6);
  var startY = o.startY != null ? +o.startY : 8.5;
  var rad = o.rad != null ? +o.rad : 0.35;
  var grp = new THREE.Group(); grp.name = 'CPL_Meteor';
  var sphere = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), new THREE.MeshBasicMaterial({ color: color != null ? color : 0xff8a2a, toneMapped: false, transparent: true, opacity: 0.95 }));
  var tail = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.85, rad * 4.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  tail.position.y = rad * 2.5;
  grp.add(sphere); grp.add(tail);
  grp.position.set(tx, startY, tz);
  scene.add(grp);
  V.marker(scene, tx, tz, { color: color != null ? color : 0x9b72e9, r: Math.max(0.95, (o.r || 1.7) * 0.72), life: fall, owner: o.owner || null });
  var rec = { kind: 'meteor', group: grp, meshes: 2, scene: scene, t: 0, life: fall, x: tx, z: tz, startY: startY, color: color != null ? color : 0xff8a2a, r: o.r != null ? +o.r : 1.7, pal: o.pal || 'void_violet', owner: o.owner || null, landed: false };
  _pushImpact(rec);
  return rec;
}

V.impact = function (scene, type, x, z, o) {
  o = o || {};
  if (!scene) return null;
  var color = o.color != null ? o.color : 0xffc24d;
  var r = o.r != null ? +o.r : 1.8;
  if (type === 'crack') return _spawnCrack(scene, x, z, r, color, o);
  if (type === 'fire') {
    if (_lowSpec() && V.impacts.filter(function (i) { return i.kind === 'fire' || i.kind === 'lightpillar'; }).length >= 2) return null;
    return _spawnPillar(scene, 'fire', x, z, Object.assign({ color: color }, o));
  }
  if (type === 'lightpillar') {
    if (_lowSpec() && V.impacts.filter(function (i) { return i.kind === 'fire' || i.kind === 'lightpillar'; }).length >= 2) return null;
    return _spawnPillar(scene, 'light', x, z, o);
  }
  if (type === 'lightning') return _spawnLightning(scene, x, z, color, o);
  if (type === 'meteor') return _spawnMeteor(scene, x, z, color, o);
  return null;
};

/* 4코너 브래킷 지면 마커 — 링 금지 규칙의 조준/착탄 표시 */
var _markerGeo = null;
function _markerGeometry(THREE) {
  if (_markerGeo) return _markerGeo;
  var pos = [], quads = 8, i = 0;
  /* 단위 사각(r=1, len=0.42r, th=0.09r) 을 8개 쿼드로 */
  var len = 0.42, th = 0.09;
  function quad(x0, z0, x1, z1) { pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z0, x1, 0, z1, x0, 0, z1); }
  for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
    /* X 방향 바(코너에서 안쪽으로) */
    quad(sx, sz, sx - sx * len, sz + sz * th);
    /* Z 방향 바 */
    quad(sx, sz, sx - sx * th, sz - sz * len);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeBoundingSphere();
  _markerGeo = geo; return geo;
}
V.marker = function (scene, x, z, o) {
  o = o || {};
  var THREE = _three(); if (!scene || !THREE || !THREE.BufferGeometry) return null;
  var r = o.r != null ? +o.r : 1.4;
  var mat = new THREE.MeshBasicMaterial({ color: o.color != null ? o.color : 0xffc24d, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var m = new THREE.Mesh(_markerGeometry(THREE), mat); m.position.set(+x || 0, 0.045, +z || 0); m.scale.set(r, 1, r); m.renderOrder = 3; m.name = 'CPL_MarkBracket';
  scene.add(m);
  while (V.markers.length >= _cap('marker')) { var old = V.markers.shift(); _killMarker(old); }
  var rec = { mesh: m, mat: mat, scene: scene, t: 0, life: o.life != null ? +o.life : 0.6, owner: o.owner || null };
  V.markers.push(rec);
  V.plays.marker++; _log('marker');
  return rec;
};
function _killMarker(rec) { if (!rec) return; try { if (rec.mesh && rec.mesh.parent) rec.mesh.removeFromParent ? rec.mesh.removeFromParent() : rec.mesh.parent.remove(rec.mesh); } catch (e) {} try { rec.mat.dispose(); } catch (e) {} }

/* ================================================================ 4) update — 매 프레임 */
V.update = function (dt) {
  dt = +dt || 0; if (!(dt > 0)) return; if (dt > 0.1) dt = 0.1;
  var i;
  /* 리본: head 스윕 → 페이드 */
  for (i = V.ribbons.length - 1; i >= 0; i--) {
    var r = V.ribbons[i]; r.t += dt;
    var head = Math.min(1, r.t / r.sweepDur); r.head = head;
    try { r.mat.uniforms.uHead.value = head; } catch (e) {}
    var op = 1; var f0 = r.life * 0.45;
    if (r.t > f0) { op = Math.max(0, 1 - (r.t - f0) / (r.life - f0)); op = op * op * (3 - 2 * op); }
    try { r.mat.uniforms.uOpacity.value = op; } catch (e) {}
    if (r.t >= r.life) _killRibbon(i);
  }
  /* 스파크: 탄도 + 축소 */
  for (i = V._sparks.length - 1; i >= 0; i--) {
    var p = V._sparks[i]; p.t += dt;
    var u = p.t / p.max;
    if (u >= 1) { _sparkRelease(p); V._sparks.splice(i, 1); continue; }
    p.vy -= p.grav * dt;
    var px = p.mesh.position.x + p.vx * dt, py = p.mesh.position.y + p.vy * dt, pz = p.mesh.position.z + p.vz * dt;
    if (py < 0.05) { py = 0.05; p.vy = -p.vy * 0.35; }
    p.mesh.position.set(px, py, pz);
    p.mesh.rotation.x += dt * 9; p.mesh.rotation.y += dt * 7;
    p.mesh.scale.setScalar(Math.max(0.01, p.size * (1 - u * 0.85)));
  }
  /* 임팩트 */
  for (i = V.impacts.length - 1; i >= 0; i--) {
    var k = V.impacts[i]; k.t += dt; var done = false;
    if (k.kind === 'crack') {
      var t = k.t, life = k.life;
      if (t < 0.6) k.mat.opacity = 0.95 * (1 - t / 0.6) + 0.32 * (t / 0.6);
      else if (t < life - 0.5) k.mat.opacity = 0.32;
      else k.mat.opacity = Math.max(0, 0.32 * (1 - (t - (life - 0.5)) / 0.5));
      if (t >= life) done = true;
      /* 살짝 번져나가는 스케일(0.72 → 1) */
      if (t < 0.22) { var gs = 0.72 + 0.28 * (t / 0.22); k.mesh.scale.set(gs, gs, 1); }
    } else if (k.kind === 'fire' || k.kind === 'lightpillar') {
      var tt = k.t;
      k.mat.uniforms.uTime.value = tt;
      var sy = Math.min(1, tt / k.rise); sy = 1 - Math.pow(1 - sy, 3);
      k.mesh.scale.set(1, Math.max(0.02, sy), 1);
      var o2 = sy;
      if (tt > k.rise + k.hold) o2 = Math.max(0, 1 - (tt - k.rise - k.hold) / k.fade);
      k.mat.uniforms.uOpacity.value = o2;
      if (tt >= k.life) done = true;
    } else if (k.kind === 'lightning') {
      var lt = k.t;
      if (!k.flashed && lt >= 0.13) { k.flashed = true; var ng = _boltGeometry(_three(), k.x, k.z, k.topY, k.hw, k.segs); k.mesh.geometry.dispose(); k.mesh.geometry = ng; k.geo = ng; }
      var o3 = lt < 0.12 ? (0.35 + 0.65 * Math.sin((lt / 0.12) * Math.PI)) : lt < 0.2 ? 0.08 : lt < 0.28 ? 0.95 * (1 - (lt - 0.2) / 0.08) : 0;
      k.mat.opacity = Math.max(0, o3);
      if (lt >= k.life) done = true;
    } else if (k.kind === 'meteor') {
      var mt = k.t, mf = Math.min(1, mt / k.life);
      k.group.position.y = k.startY * (1 - mf * mf);
      if (mf >= 1 && !k.landed) {
        k.landed = true; done = true;
        try {
          _spawnCrack(k.scene, k.x, k.z, Math.max(1.2, k.r), k.color, { pal: k.pal, life: 2.6, sakuga: true, owner: k.owner });
          _spawnPillar(k.scene, 'fire', k.x, k.z, { color: k.color, h: 3.4, owner: k.owner });
          V.sparks(k.scene, k.x, 0.4, k.z, { count: 12, color: k.color, dirX: 0, dirZ: 0, up: 3.2, spread: TAU });
        } catch (e) {}
      }
    }
    if (done) { _disposeImpact(k); V.impacts.splice(i, 1); }
  }
  /* 마커 */
  for (i = V.markers.length - 1; i >= 0; i--) {
    var mk = V.markers[i]; mk.t += dt; var mu = mk.t / mk.life;
    if (mu >= 1) { _killMarker(mk); V.markers.splice(i, 1); continue; }
    mk.mat.opacity = (0.5 + 0.3 * Math.sin(mk.t * 14)) * (1 - mu * 0.7);
  }
  /* 검수 훅 — W.field.combatVfxStats() */
  try { if (W.field && !W.field.combatVfxStats) W.field.combatVfxStats = V.stats; if (W.dungeon && !W.dungeon.combatVfxStats) W.dungeon.combatVfxStats = V.stats; } catch (e) {}
};

V.clearOwner = function (owner) {
  for (var i = V.ribbons.length - 1; i >= 0; i--) if (V.ribbons[i].owner === owner) _killRibbon(i);
  for (i = V.impacts.length - 1; i >= 0; i--) if (V.impacts[i].owner === owner) { _disposeImpact(V.impacts[i]); V.impacts.splice(i, 1); }
  for (i = V.markers.length - 1; i >= 0; i--) if (V.markers[i].owner === owner) { _killMarker(V.markers[i]); V.markers.splice(i, 1); }
};
V.clear = function (scene) {
  var i;
  for (i = V.ribbons.length - 1; i >= 0; i--) if (!scene || V.ribbons[i].scene === scene) _killRibbon(i);
  for (i = V._sparks.length - 1; i >= 0; i--) if (!scene || V._sparks[i].scene === scene) { _sparkRelease(V._sparks[i]); V._sparks.splice(i, 1); }
  for (i = V.impacts.length - 1; i >= 0; i--) if (!scene || V.impacts[i].scene === scene) { _disposeImpact(V.impacts[i]); V.impacts.splice(i, 1); }
  for (i = V.markers.length - 1; i >= 0; i--) if (!scene || V.markers[i].scene === scene) { _killMarker(V.markers[i]); V.markers.splice(i, 1); }
};

/* 순수 스펙 노출(테스트용) — 리본 정점 수·테이퍼 0 확인 */
V._ribbonStrip = _ribbonStrip;
V._RIB_N = RIB_N;

})(window.CPL);
