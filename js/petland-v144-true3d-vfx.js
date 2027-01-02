/* 🐾 팡팡 펫 월드 ?v=168 — True-3D 오픈소스 VFX 전면 적용 (평면 링 0 · 실제 3D 무기 GLB 투사체 · 볼륨 빔 · 24fps 프랙탈 번개 · 3D 아크 리본 · 사면체 파편)
   ────────────────────────────────────────────────────────────────────────────────
   참고한 MIT 오픈소스 기법을 외부 의존 0 으로 직접 구현 (CDN 추가 0 · 기존 CC0 GLB 만 사용)
     · bgbg108555/vfx3d-arsenal (MIT) — RibbonTrail3D · SlashArc3D · GpuSparkPool3D  → 평면 마법진/링 0
     · majidmanzarpour/threejs-game-skills VfxGeometry (MIT) — Tapered banking arc ribbon · 24fps stepped fractal lightning strip
     · achrefelouafi/LinearAbiltyCastingThreeJS — 3겹 볼륨 레이저(halo + sheath + axis core + helix coil)
   CPL.V144VFX API
     createArcRibbon(opts)                 → THREE.Mesh  3D 테이퍼드·뱅크드 아크 리본 (ShaderMaterial · 스윕 uHead · 페이드 uOpacity)
     createLightningStrip(a, b, opts)      → THREE.Mesh  24fps 스텝 프랙탈 지그재그 3D 번개 스트립 (userData.rebuild 로 제자리 재생성)
     createVolumetricBeam(len, radius, col)→ THREE.Group 3겹 볼륨 빔(halo·sheath·core) + 나선 코일
     createSpinningWeaponProj(glbKey,opt)  → THREE.Group 등록된 3D 무기 GLB/형태 템플릿 복제 + 고속 회전 + 가벼운 리본 꼬리
     createSparkBurst(pos, color, count)   → number      3D 사면체 파편 버스트 (평면 동그라미 아님 · 풀 재사용)
     shockwave(scene, x, z, opts)          → 3D 아크 리본 방사 + 사면체 파편 (구 평면 링 호출 대체)
     strike(scene, a, b, opts)             → 24fps 번개 낙뢰 스트립 (수명 동안 재점멸)
     ultimate(scene, {cls,x,z,facing,color})→ 12직업 궁극기 전용 True-3D 연출 (0.9~1.2s · 황금 볼륨 빔 + 입체 십자 + 낙뢰 + 파편)
     getWeaponBatch(key, cap, scene)       → 실제 GLB 메시 지오메트리를 InstancedMesh 로 인스턴싱한 투사체 배치 (begin/push/commit)
     registerWeaponTemplate(key, obj3D) / spinProj(group, t) / registerWeapons(wp, kits)
     update(dt) · clear(scene) · stats()
   성능 예산: 충격파 6 · 낙뢰 8 · 파편 72 · 궁극기 2 · 무기 배치 128/키(InstancedMesh = 드로우콜 최소)
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
var W = D.W || (D.W = {});
var TAU = Math.PI * 2;

function _THREE() { return (typeof window !== 'undefined' && window.THREE) ? window.THREE : null; }
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function _vec(p) {
  if (!p) return { x: 0, y: 0, z: 0 };
  if (Array.isArray(p)) return { x: +p[0] || 0, y: +p[1] || 0, z: +p[2] || 0 };
  return { x: +p.x || 0, y: +p.y || 0, z: +p.z || 0 };
}
function _log(kind) { var a = V._events[kind]; if (!a) return; a.push(Date.now()); if (a.length > 96) a.shift(); }
function _recent(kind) { var a = V._events[kind], now = Date.now(), n = 0; if (!a) return 0; for (var i = 0; i < a.length; i++) if (now - a[i] <= 5000) n++; return n; }

var V = D.V144VFX = {
  version: 144,
  templates: {},       /* key → THREE.Object3D (GLB/형태 템플릿) */
  templateSrc: {},     /* key → 'glb:…' | 'held:…' | 'fallback' */
  projs: [],           /* createSpinningWeaponProj 로 만든 그룹들 */
  batches: {},         /* key → 무기 투사체 InstancedMesh 배치 */
  shocks: [],          /* 3D 아크 충격파 (구 평면 링 대체) */
  strikes: [],         /* 24fps 번개 낙뢰 */
  shards: [],          /* 3D 사면체 파편 풀 활성 목록 */
  ults: [],            /* 12직업 궁극기 True-3D 연출 */
  plays: { arc: 0, lightning: 0, beam: 0, proj: 0, spark: 0, shock: 0, strike: 0, batch: 0, ult: 0, lowpoly: 0 },
  caps: { shocks: 6, strikes: 8, shards: 72, ults: 2 },
  _events: { arc: [], lightning: [], beam: [], proj: [], spark: [], shock: [], strike: [], ult: [], lowpoly: [] },
  _scene: null
};
W.V144VFX = V;
/* ================================================================ v152(#66917) LowPolyVFX 실전 연동 — 각진 로우폴리 3D 메쉬가 이펙트의 주인공
   승철님: "이펙트 들이 2d 라서 뭔가 더 조화롭지 못하나?"
   window.LowPolyVFX(공용 엔진)가 있으면 ULT 폭발을 3D 다면체 빛기둥(pillar) + 테마 폭발(burst) + 지면 가시(spikes)로 깔고,
   평면 2D 스프라이트 팩은 짧은 코어 섬광만 남긴다. 엔진이 없으면 기존 연출 그대로(예외 0). */
function _lowPoly() {
  try {
    var L = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : (D && D.LowPolyVFX);
    if (!L) return null;
    if (typeof L.burst !== 'function' || typeof L.pillar !== 'function' || typeof L.spikes !== 'function' || typeof L.update !== 'function' || typeof L.attach !== 'function') return null;
    return L;
  } catch (e) { return null; }
}
V._lowPoly = _lowPoly;
/* 12직업 → LowPolyVFX 테마 8종 매핑 (기사·성기사·사제 holy · 버서커 fire · 마법사·마녀 arcane · 도적·닌자·암흑·뱀파 shadow · 레인저·드루이드 earth · 얼음 ice) */
var ULT_LP_THEME = V.ULT_LP_THEME = {
  knight: 'holy', paladin: 'holy', cleric: 'holy',
  barbarian: 'fire',
  mage: 'arcane', witch: 'arcane',
  rogue: 'shadow', ninja: 'shadow', blackknight: 'shadow', vampire: 'shadow',
  ranger: 'earth', druid: 'earth',
  ice: 'ice'
};
function _lpThemeOf(cls) { return ULT_LP_THEME[cls] || 'holy'; }
V._lpThemeOf = _lpThemeOf;
/* v149: 저사양/저FPS 시 True-3D VFX 동시 상한 50% 캡 (충격파 6→3 · 낙뢰 8→4 · 파편 72→36 · 궁극기 2→1)
   생성량(파편·충격파 아크)도 절반으로 — 파편 최소 1개·충격파 아크 최소 1개로 타격감 유지 */
function _lowFx() {
  try {
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
  } catch (e) {}
  return false;
}
function _capOf(name) {
  var b = V.caps[name] != null ? V.caps[name] : 0;
  if (!_lowFx() || b <= 1) return b;
  return Math.max(1, Math.ceil(b * 0.5));
}
V.effectiveCaps = function () {
  return { shocks: _capOf('shocks'), strikes: _capOf('strikes'), shards: _capOf('shards'), ults: _capOf('ults'), low: _lowFx() };
};

/* ================================================================ 무기 메타 — 회전 속도·꼬리 색·모드 (키 매핑 전수) */
V.WEAPON_META = {
  dagger:     { color: 0x9fe8ff, trail: 0x59c8ff, spinZ: 26, spinY: 8,  scale: 1.25, mode: 'model', tier: 1, ko: '낡은 단검' },
  twin:       { color: 0xbfe4ff, trail: 0xdfe9ff, spinZ: 24, spinY: 9,  scale: 1.20, mode: 'model', tier: 2, ko: '쌍검' },
  flame:      { color: 0xff7a2a, trail: 0xff8a3c, spinZ: 17, spinY: 5,  scale: 1.25, arc: true, mode: 'model', tier: 3, ko: '화염 대검' },
  thunder:    { color: 0xffe84a, trail: 0xffe84a, spinZ: 0,  spinY: 0,  scale: 1.00, mode: 'lightning', tier: 4, ko: '번개 포격' },
  laserbeam:  { color: 0xc77dff, trail: 0xc77dff, beamColor: 0x8a3cff, spinZ: 0,  spinY: 0,  scale: 1.00, mode: 'beam', tier: 4, ko: '초고속 레이저' },
  rapid:      { color: 0xffd23a, trail: 0xffe066, spinZ: 22, spinY: 7,  scale: 1.05, mode: 'model', ko: '연사 블래스터' },
  shotgun:    { color: 0xff8a3c, trail: 0xffc07a, spinZ: 20, spinY: 6,  scale: 1.05, mode: 'model', ko: '산탄 샷건' },
  holy:       { color: 0xffc21a, trail: 0xfff0b0, spinZ: 16, spinY: 5,  scale: 1.15, mode: 'model', ko: '관통 성검' },
  fire:       { color: 0xff6a2a, trail: 0xff9a3c, spinZ: 18, spinY: 6,  scale: 1.08, mode: 'model', ko: '폭발 화염구' },
  ice:        { color: 0x7fe6ff, trail: 0xc8f4ff, spinZ: 24, spinY: 8,  scale: 1.10, mode: 'model', ko: '빙결 창' },
  lightning:  { color: 0xffe84a, trail: 0xfff3a0, spinZ: 20, spinY: 6,  scale: 1.08, mode: 'model', ko: '번개 사슬' },
  axe:        { color: 0x62e2ff, trail: 0x9fefff, spinZ: 30, spinY: 8,  scale: 1.15, 双: true, mode: 'model', ko: '회전 쌍도끼' },
  laser:      { color: 0xc77dff, trail: 0xe0b6ff, beamColor: 0x8a3cff, spinZ: 22, spinY: 6,  scale: 1.05, mode: 'model', ko: '초고속 레이저' },
  /* 구(레거시) 총알 kind → 같은 형태의 3D 무기 키로 1:1 매핑 */
  crescent:   { map: 'holy' },
  rocket:     { map: 'fire' },
  beam:       { map: 'laser' },
  shard:      { map: 'ice' },
  bolt:       { map: 'lightning' },
  needle:     { map: 'rapid' },
  pellet:     { map: 'shotgun' },
  arrow:      { map: 'ice' },
  star:       { map: 'holy' },
  orb:        { map: 'dagger' }
};
function _canonKey(k) {
  var m = V.WEAPON_META[k];
  if (m && m.map) return m.map;
  return V.WEAPON_META[k] ? k : 'dagger';
}
function _metaOf(key) { return V.WEAPON_META[_canonKey(key)] || V.WEAPON_META.dagger; }

/* ================================================================ 1) createArcRibbon — 3D 테이퍼드·뱅크드 아크 리본 */
var _arcVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
var _arcFS = [
  'uniform vec3 uColor; uniform float uHead; uniform float uOpacity; uniform float uFlame; varying vec2 vUv;',
  'void main(){',
  '  float d = uHead - vUv.x;',
  '  float lead = smoothstep(0.0, 0.055, d);',
  '  float fade = 1.0 - clamp(d / 0.96, 0.0, 1.0);',
  '  float a = lead * pow(fade, 1.2);',
  '  float edge = 1.0 - vUv.y;',                                  /* v=0 절삭날(바깥) → v=1 안쪽 꼬리 */
  '  float core = pow(max(edge, 0.0), 3.6);',
  '  vec3 col = mix(uColor * 1.5, vec3(1.0), core * 0.9);',
  '  if (uFlame > 0.5) { col = mix(col, vec3(1.0, 0.62, 0.22) * (1.1 + 0.3 * sin(vUv.x * 20.0)), 0.38 * vUv.y); }',
  '  a *= 0.10 + 0.90 * pow(max(edge, 0.0), 1.3);',
  '  a *= uOpacity;',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

/* 아크 리본 지오메트리 — 로컬 XZ 평면 호(+Z 정면) · 뱅크로 폭 방향을 위로 비틀어 입체 · 양끝 폭 0 테이퍼 */
function _buildArcGeo(T, o) {
  o = o || {};
  var N = Math.max(4, Math.min(32, o.segments || 14));
  var R = o.radius != null ? _num(o.radius, 1) : 1;
  var Wd = o.width != null ? _num(o.width, 0.42 * R) : 0.42 * R;
  var A = o.arc != null ? _num(o.arc, 1.9) : 1.9;
  var bank = o.bank != null ? _num(o.bank, 0.65) : 0.65;
  var rise = o.rise != null ? _num(o.rise, 0.12 * R) : 0.12 * R;
  var taper = o.taper != null ? _num(o.taper, 0.62) : 0.62;
  var twistK = o.twist != null ? _num(o.twist, 0.35) : 0.35;
  var pos = [], uv = [], idx = [], i;
  for (i = 0; i <= N; i++) {
    var t = i / N, ang = -A / 2 + A * t;
    var sa = Math.sin(ang), ca = Math.cos(ang);
    var px = sa * R, py = rise * Math.sin(Math.PI * t), pz = ca * R;
    /* 접선(호 방향) */ var tx = ca, ty = 0, tz = -sa;
    /* 폭 방향: 반지름 방향을 up 축 둘레로 bank 만큼 비틀고, t 에 따라 twist */
    var cb = Math.cos(bank), sb = Math.sin(bank);
    var bx = sa * cb, by = sb, bz = ca * cb;
    var bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= bl; by /= bl; bz /= bl;
    var tw = twistK * Math.sin(Math.PI * t);
    if (tw) {
      /* b 를 접선 T 둘레로 tw 만큼 회전 (Rodrigues) */
      var dot = tx * bx + ty * by + tz * bz;
      var cx = ty * bz - tz * by, cy = tz * bx - tx * bz, cz = tx * by - ty * bx;
      var ct = Math.cos(tw), st = Math.sin(tw);
      bx = bx * ct + cx * st + tx * dot * (1 - ct);
      by = by * ct + cy * st + ty * dot * (1 - ct);
      bz = bz * ct + cz * st + tz * dot * (1 - ct);
    }
    var w = Wd * Math.pow(Math.sin(Math.PI * t), taper);
    pos.push(px + bx * w * 0.5, py + by * w * 0.5, pz + bz * w * 0.5); uv.push(t, 0);
    pos.push(px - bx * w * 0.5, py - by * w * 0.5, pz - bz * w * 0.5); uv.push(t, 1);
  }
  for (i = 0; i < N; i++) { var a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  geo.userData = { ribbon: 'arc', radius: R, width: Wd, arc: A, bank: bank, rise: rise, segments: N, verts: pos.length / 3 };
  return geo;
}

V.createArcRibbon = function (o) {
  o = o || {};
  var T = _THREE(); if (!T || !T.BufferGeometry) return null;
  var geo = _buildArcGeo(T, o);
  var mat = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(o.color != null ? o.color : 0xffe08a) },
      uHead: { value: o.head != null ? _num(o.head, 1) : 1 },
      uOpacity: { value: o.opacity != null ? _num(o.opacity, 1) : 1 },
      uFlame: { value: o.flame ? 1 : 0 }
    },
    vertexShader: _arcVS, fragmentShader: _arcFS,
    transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
  });
  var m = new T.Mesh(geo, mat);
  m.frustumCulled = false; m.renderOrder = 6; m.name = 'CPL_V144_ArcRibbon';
  m.userData = { isV144ArcRibbon: true, kind: 'arc', geo: geo, mat: mat, radius: geo.userData.radius, width: geo.userData.width, segments: geo.userData.segments };
  V.plays.arc++; _log('arc');
  return m;
};

/* ================================================================ 2) createLightningStrip — 24fps 스텝 프랙탈 3D 번개 스트립 */
var _ltVS = [
  'varying vec2 vUv;',
  'void main(){',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING',
  '    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  #else',
  '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '  #endif',
  '}'
].join('\n');
var _ltFS = [
  'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);',
  '  float core = pow(clamp(edge, 0.0, 1.0), 2.4);',
  '  vec3 col = mix(uColor * 1.6, vec3(1.0), core * 0.95);',
  '  float a = pow(clamp(edge, 0.0, 1.0), 1.2) * uOpacity;',
  '  if (a < 0.01) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _hashRand(seed) {
  var s = ((seed | 0) || 7) & 0x7fffffff; if (s <= 0) s = 7;
  return function () { s = (s * 16807) % 2147483647; if (s <= 0) s += 2147483646; return (s & 0xffff) / 0xffff; };
}
/* 지그재그 번개 중심선·폭을 outPos(정점 3×2×(segs+1)) 에 직접 기록 — 할당 0 */
function _lightningPoints(a, b, opts, seed, outPos, outUv) {
  var segs = opts.segs || 9, width = opts.width != null ? +opts.width : 0.26, ampK = opts.amp != null ? +opts.amp : 0.16;
  var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
  var tx = dx / len, ty = dy / len, tz = dz / len;
  /* 폭 방향 = 접선 × 시선(+Z) → 카메라를 향해 선 폭. 접선과 시선이 평행하면 X 축 */
  var sx = ty * 1 - tz * 0, sy = tz * 0 - tx * 1, sz = tx * 0 - ty * 0;
  var sl = Math.sqrt(sx * sx + sy * sy + sz * sz);
  if (sl < 0.22) { sx = 1; sy = 0; sz = 0; sl = 1; }
  sx /= sl; sy /= sl; sz /= sl;
  /* 지그재그 축 = 접선 × 폭방향 */
  var ux = ty * sz - tz * sy, uy = tz * sx - tx * sz, uz = tx * sy - ty * sx;
  var amp = Math.min(1.8, len * ampK);
  var rnd = _hashRand(seed != null ? seed : 7);
  var prevOx = 0, prevOy = 0, i;
  for (i = 0; i <= segs; i++) {
    var t = i / segs, env = Math.sin(Math.PI * t), ox = 0, oy = 0;
    if (i > 0 && i < segs) {
      /* 1차 큰 꺾임 + 2차 미세 지터(이전 꺾임의 25% 이어짐) — 프랙탈 계단식 · 보간 없는 24fps 스텝 */
      ox = (rnd() - 0.5) * 2 * amp * env + prevOx * 0.25;
      oy = (rnd() - 0.5) * 2 * amp * 0.85 * env + prevOy * 0.25;
      prevOx = ox; prevOy = oy;
    }
    var cx = a.x + dx * t + sx * ox + ux * oy;
    var cy = a.y + dy * t + sy * ox + uy * oy;
    var cz = a.z + dz * t + sz * ox + uz * oy;
    var w = width * (0.30 + 0.70 * env);                 /* 양끝 테이퍼 · 가운데 최대 */
    outPos[i * 6 + 0] = cx + sx * w * 0.5; outPos[i * 6 + 1] = cy + sy * w * 0.5; outPos[i * 6 + 2] = cz + sz * w * 0.5;
    outPos[i * 6 + 3] = cx - sx * w * 0.5; outPos[i * 6 + 4] = cy - sy * w * 0.5; outPos[i * 6 + 5] = cz - sz * w * 0.5;
    if (outUv) {
      outUv[i * 4 + 0] = t; outUv[i * 4 + 1] = 0;
      outUv[i * 4 + 2] = t; outUv[i * 4 + 3] = 1;
    }
  }
}

V.createLightningStrip = function (a, b, o) {
  o = o || {};
  var T = _THREE(); if (!T || !T.BufferGeometry) return null;
  a = _vec(a); b = _vec(b);
  var segs = Math.max(3, Math.min(20, (o.segs | 0) || 9));
  var pos = new Float32Array((segs + 1) * 6), uv = new Float32Array((segs + 1) * 4);
  var idx = [], i;
  for (i = 0; i < segs; i++) { var a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
  var opts = { segs: segs, width: o.width != null ? _num(o.width, 0.26) : 0.26, amp: o.amp != null ? _num(o.amp, 0.16) : 0.16 };
  _lightningPoints(a, b, opts, o.seed != null ? o.seed : ((Math.random() * 1e6) | 0) + 1, pos, uv);
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  var mat = new T.ShaderMaterial({
    uniforms: { uColor: { value: new T.Color(o.color != null ? o.color : 0xffe84a) }, uOpacity: { value: o.opacity != null ? _num(o.opacity, 1) : 1 } },
    vertexShader: _ltVS, fragmentShader: _ltFS,
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
  });
  var m = new T.Mesh(geo, mat);
  m.frustumCulled = false; m.renderOrder = 7; m.name = 'CPL_V144_LightningStrip';
  m.userData = {
    isV144LightningStrip: true, kind: 'lightning', segs: segs, opts: opts, pos: pos, uv: uv, seed: o.seed | 0,
    rebuild: function (na, nb, nseed) {
      _lightningPoints(_vec(na), _vec(nb), opts, nseed != null ? nseed : ((Math.random() * 1e6) | 0) + 1, pos, uv);
      geo.attributes.position.needsUpdate = true;
      geo.computeBoundingSphere();
      m.userData.seed = nseed | 0;
    },
    setOpacity: function (v) { mat.uniforms.uOpacity.value = v; },
    setColor: function (c) { mat.uniforms.uColor.value.setHex(c); }
  };
  V.plays.lightning++; _log('lightning');
  return m;
};

/* ================================================================ 3) createVolumetricBeam — 3겹 볼륨 레이저(헤일로 + 시스 + 축 코어 + 나선 코일) */
var _beamVS = [
  'uniform float uMode; varying vec3 vN; varying vec3 vView; varying vec2 vUv;',
  'void main(){',
  '  vUv = uv; vec4 wp; mat3 nm;',
  '  #ifdef USE_INSTANCING',
  '    wp = modelMatrix * instanceMatrix * vec4(position, 1.0);',
  '    nm = mat3(modelMatrix) * mat3(instanceMatrix);',
  '  #else',
  '    wp = modelMatrix * vec4(position, 1.0);',
  '    nm = mat3(modelMatrix);',
  '  #endif',
  '  vN = normalize(nm * normal);',
  '  vView = normalize(cameraPosition - wp.xyz);',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}'
].join('\n');
var _beamFS = [
  'uniform vec3 uColor; uniform vec3 uMul; uniform float uOpacity; uniform float uTime; uniform float uRimMix; uniform float uWhite; uniform float uFlow;',
  'varying vec3 vN; varying vec3 vView; varying vec2 vUv;',
  'void main(){',
  '  float ndv = abs(dot(normalize(vN), normalize(vView)));',
  '  float rim = 1.0 - ndv;',
  '  float g = mix(pow(max(rim, 0.0), 2.0), pow(max(ndv, 0.0), 1.6), uRimMix);',   /* 0=림 가중 껍데기 · 1=축 가중 코어 */
  '  float flow = 1.0 - uFlow * 0.55 * (0.5 + 0.5 * sin(vUv.y * 26.0 - uTime * 30.0));',
  '  vec3 col = mix(uColor * uMul, vec3(1.0), clamp(pow(max(ndv, 0.0), 3.5) * uWhite, 0.0, 1.0));',
  '  float a = g * flow * uOpacity;',
  '  if (uFlow > 0.0) a *= smoothstep(0.0, 0.18, fract(vUv.y * 1.6 - uTime * 2.6));',
  '  if (a < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _beamGeo(T, r) { /* 단위 길이 1 · +Z 로 z=0(머리) → z=1(꼬리) */
  var g = new T.CylinderGeometry(r, r, 1, 14, 1, true);
  g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5);
  return g;
}
function _beamMat(T, color, o) {
  return new T.ShaderMaterial({
    blending: (o && o.normal) ? T.NormalBlending : T.AdditiveBlending,
    uniforms: {
      uColor: { value: new T.Color(color) },
      uMul: { value: new T.Color(o && o.mul != null ? o.mul : 0xffffff) },
      uOpacity: { value: o && o.op != null ? o.op : 0.8 },
      uTime: { value: 0 },
      uRimMix: { value: o && o.rim != null ? o.rim : 0 },
      uWhite: { value: o && o.white != null ? o.white : 0.3 },
      uFlow: { value: o && o.flow ? 1 : 0 },
      uMode: { value: 0 }
    },
    vertexShader: _beamVS, fragmentShader: _beamFS,
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false
  });
}
function _coilGeo(T) {
  var turns = 2.2, pts = [], i;
  for (i = 0; i <= 28; i++) { var t = i / 28, ang = t * turns * TAU; pts.push(new T.Vector3(Math.cos(ang) * 1.45, Math.sin(ang) * 1.45, t)); }
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 44, 0.16, 5, false);
}
var BEAM_LAYERS = [
  { name: 'halo',   r: 1.90, rim: 0,   op: 0.12, white: 0.0,  flow: 0, mul: 0xffffff, order: 4 },
  { name: 'sheath', r: 1.25, rim: 0.25, op: 0.26, white: 0.0,  flow: 1, mul: 0xffffff, order: 5 },
  { name: 'core',   r: 0.50, rim: 1,   op: 0.90, white: 0.08, flow: 0, mul: 0xffffff, order: 6, normal: true }
];

V.createVolumetricBeam = function (len, radius, color) {
  var T = _THREE(); if (!T) return null;
  len = _num(len, 5.2); radius = _num(radius, 0.17); color = color != null ? color : 0xc77dff;
  var g = new T.Group(); g.name = 'CPL_V144_VolumetricBeam';
  var layers = [], i;
  for (i = 0; i < BEAM_LAYERS.length; i++) {
    var L = BEAM_LAYERS[i];
    var geo = _beamGeo(T, L.r);
    var mat = _beamMat(T, color, { op: L.op, rim: L.rim, white: L.white, flow: L.flow, mul: L.mul, normal: !!L.normal });
    var m = new T.Mesh(geo, mat); m.name = L.name; m.frustumCulled = false; m.renderOrder = L.order;
    g.add(m); layers.push({ mesh: m, role: L.name, radius: L.r });
  }
  var coilGeo = _coilGeo(T);
  var coilMat = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.88, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  try { coilMat.color.lerp(new T.Color(0xffffff), 0.35); } catch (e) {}
  var coil = new T.Mesh(coilGeo, coilMat); coil.name = 'coil'; coil.frustumCulled = false; coil.renderOrder = 7;
  g.add(coil); layers.push({ mesh: coil, role: 'coil', radius: 1.45 });
  g.scale.set(radius, radius, len);
  g.userData = {
    isV144VolumetricBeam: true, kind: 'beam', len: len, radius: radius, color: color, layers: layers,
    halo: layers[0].mesh, sheath: layers[1].mesh, core: layers[2].mesh, coil: coil
  };
  V.plays.beam++; _log('beam');
  return g;
};

/* ================================================================ 4) 3D 무기 템플릿 · createSpinningWeaponProj */
function _fbMat(T, color, em, ei) {
  return new T.MeshLambertMaterial({ color: color, emissive: em != null ? em : 0x000000, emissiveIntensity: ei != null ? ei : 0.35 });
}
function _fbDagger(T, g, steel, dark, gold, x, rz) {
  var mk = function (geo, mat, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (rz) m.rotation.z = rz; g.add(m); return m; };
  mk(new T.BoxGeometry(0.10, 0.62, 0.045), steel, 0.30, 0);
  var tip = mk(new T.ConeGeometry(0.075, 0.20, 4), steel, 0.70, 0); tip.rotation.y = Math.PI / 4; if (rz) tip.rotation.z = rz;
  mk(new T.BoxGeometry(0.28, 0.06, 0.07), gold, 0.0, 0);
  mk(new T.CylinderGeometry(0.036, 0.042, 0.22, 6), dark, -0.14, 0);
}
/* GLB 템플릿이 아직 없을 때도 항상 보이는 3D 폴백 무기 — 실제 손에 드는 형태와 같은 실루엣의 입체 지오메트리 */
function _fallbackWeapon(key) {
  var T = _THREE();
  key = _canonKey(key);
  var g = new T.Group(); g.name = 'v144_fb_' + key;
  var steel = _fbMat(T, 0xdce8f6, 0x2a6aa8, 0.45), dark = _fbMat(T, 0x4a3a2c, 0x120a04, 0.3), gold = _fbMat(T, 0xffd24a, 0x6a3a00, 0.55);
  var hot = _fbMat(T, 0xffb070, 0xff4a08, 0.95), cyan = _fbMat(T, 0x8feaff, 0x1a8ad0, 0.7), violet = _fbMat(T, 0xd6b0ff, 0x7a2ae0, 0.8);
  var add = function (geo, mat, x, y, z, rx, ry, rz) {
    var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m;
  };
  var i, sd;
  switch (key) {
    case 'twin':
      _fbDagger(T, g, steel, dark, gold, -0.09, 0.38);
      _fbDagger(T, g, steel, dark, gold, 0.09, -0.38);
      break;
    case 'flame':
      add(new T.BoxGeometry(0.20, 1.05, 0.06), hot, 0, 0.52, 0);
      var ftip = add(new T.ConeGeometry(0.14, 0.34, 4), hot, 0, 1.21, 0); ftip.rotation.y = Math.PI / 4;
      add(new T.BoxGeometry(0.56, 0.10, 0.12), dark, 0, 0.0, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.36, 6), dark, 0, -0.24, 0);
      break;
    case 'thunder':
      add(new T.CylinderGeometry(0.05, 0.065, 1.3, 8), dark, 0, 0.35, 0);
      add(new T.IcosahedronGeometry(0.17, 1), gold, 0, 1.15, 0);
      for (i = 0; i < 4; i++) { var a = i * Math.PI / 2; var pr = add(new T.ConeGeometry(0.05, 0.3, 4), gold, Math.cos(a) * 0.22, 1.15, Math.sin(a) * 0.22); pr.rotation.z = -Math.cos(a) * 1.1; pr.rotation.x = Math.sin(a) * 1.1; }
      break;
    case 'laserbeam':
    case 'laser':
      add(new T.BoxGeometry(0.16, 0.72, 0.18), dark, 0, 0.40, 0);
      add(new T.CylinderGeometry(0.08, 0.10, 0.40, 8), violet, 0, 0.90, 0);
      add(new T.BoxGeometry(0.30, 0.06, 0.12), violet, 0, 0.62, 0);
      break;
    case 'rapid':
      add(new T.BoxGeometry(0.18, 0.55, 0.20), dark, 0, 0.30, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.5, 8), gold, -0.07, 0.85, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.5, 8), gold, 0.07, 0.85, 0);
      add(new T.BoxGeometry(0.34, 0.07, 0.14), gold, 0, 0.60, 0);
      break;
    case 'shotgun':
      add(new T.BoxGeometry(0.13, 0.36, 0.17), dark, 0, 0.05, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.95, 8), steel, -0.06, 0.62, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.95, 8), steel, 0.06, 0.62, 0);
      add(new T.BoxGeometry(0.26, 0.17, 0.20), hot, 0, 0.38, 0);
      break;
    case 'holy':
      add(new T.BoxGeometry(0.14, 1.30, 0.05), gold, 0, 0.72, 0);
      var htip = add(new T.ConeGeometry(0.10, 0.34, 4), gold, 0, 1.52, 0); htip.rotation.y = Math.PI / 4;
      add(new T.BoxGeometry(0.46, 0.09, 0.11), gold, 0, 0.02, 0);
      for (sd = -1; sd <= 1; sd += 2) { var hw = add(new T.BoxGeometry(0.26, 0.05, 0.08), gold, sd * 0.30, 0.05, 0); hw.rotation.z = -sd * 0.5; }
      add(new T.CylinderGeometry(0.04, 0.04, 0.30, 6), dark, 0, -0.2, 0);
      break;
    case 'fire':
      add(new T.CylinderGeometry(0.05, 0.06, 1.15, 7), dark, 0, 0.40, 0);
      add(new T.TorusGeometry(0.16, 0.035, 7, 16), gold, 0, 1.0, 0, Math.PI / 2, 0, 0);
      add(new T.IcosahedronGeometry(0.18, 1), hot, 0, 1.10, 0);
      break;
    case 'ice':
      add(new T.CylinderGeometry(0.04, 0.05, 0.72, 6), dark, 0, 0.34, 0);
      var cd = add(new T.OctahedronGeometry(0.18, 0), cyan, 0, 1.0, 0); cd.scale.set(0.7, 2.3, 0.7);
      for (sd = -1; sd <= 1; sd += 2) { var fin = add(new T.OctahedronGeometry(0.09, 0), cyan, sd * 0.18, 0.86, 0); fin.scale.set(0.6, 1.8, 0.6); fin.rotation.z = sd * 0.5; }
      break;
    case 'lightning':
      add(new T.CylinderGeometry(0.07, 0.09, 0.85, 8), dark, 0, 0.40, 0);
      for (i = 0; i < 3; i++) { var lp = add(new T.ConeGeometry(0.06, 0.42, 4), gold, (i - 1) * 0.11, 1.06 + (i === 1 ? 0.12 : 0), 0); lp.rotation.z = (i - 1) * 0.3; }
      add(new T.TorusGeometry(0.14, 0.03, 6, 14), gold, 0, 0.62, 0, Math.PI / 2, 0, 0);
      break;
    case 'axe':
      add(new T.CylinderGeometry(0.045, 0.05, 1.25, 6), dark, 0, 0.45, 0);
      for (sd = -1; sd <= 1; sd += 2) {
        var bl = add(new T.CylinderGeometry(0.30, 0.30, 0.055, 12, 1, false, 0, Math.PI), cyan, sd * 0.24, 0.95, 0);
        bl.rotation.set(Math.PI / 2, 0, sd > 0 ? 0 : Math.PI);
      }
      add(new T.ConeGeometry(0.07, 0.22, 6), gold, 0, 1.16, 0);
      break;
    default: /* dagger */
      _fbDagger(T, g, steel, dark, gold, 0, 0);
      break;
  }
  g.userData.isV144Fallback = true;
  return g;
}
function _copyTpl(T, tpl) {
  /* 템플릿 복제 — 지오메트리는 공유(캐시), 재질은 공유(틴트 완료본) → 할당 최소 */
  var c = tpl.clone(true);
  return c;
}

V.registerWeapons = function (weapons, kits) {
  try {
    var k, w;
    if (weapons) for (k in weapons) { w = weapons[k]; if (V.WEAPON_META[k] && w && w.col != null) V.WEAPON_META[k].color = w.col; }
    if (kits) for (k in kits) { w = kits[k]; if (V.WEAPON_META[k] && w && w.col != null) V.WEAPON_META[k].color = w.col; }
  } catch (e) {}
  return true;
};

V.registerWeaponTemplate = function (key, tpl) {
  if (!key || !tpl) return false;
  var k = _canonKey(key);
  V.templates[k] = tpl;
  if (!V.templateSrc[k] || V.templateSrc[k] === 'fallback') V.templateSrc[k] = 'template';
  for (var i = 0; i < V.projs.length; i++) {
    var g = V.projs[i];
    if (g && g.userData && g.userData.key === k && g.userData.usedFallback) _fillProjSpin(g, k);
  }
  var b = V.batches[k];
  if (b && b.rebuild) b.rebuild();
  return true;
};

/* 가벼운 리본 꼬리 — 십자 2겹 테이퍼드 스트립(어느 각도에서도 보임) · 그라디언트 CanvasTexture(1회 생성) */
var _trailTexCache;
function _trailTexture(T) {
  if (_trailTexCache !== undefined) return _trailTexCache;
  try {
    if (typeof document === 'undefined' || !document.createElement || !T.CanvasTexture) { _trailTexCache = null; return null; }
    var cv = document.createElement('canvas'); cv.width = 8; cv.height = 64; var x = cv.getContext('2d');
    if (!x) { _trailTexCache = null; return null; }
    var gr = x.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.48)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 8, 64);
    var t = new T.CanvasTexture(cv); t.flipY = false; t.needsUpdate = true;
    _trailTexCache = t; return t;
  } catch (e) { _trailTexCache = null; return null; }
}
function _buildTrailGeo(T, len, w) {
  var pos = [], uv = [], idx = [], base = 0;
  function strip(ax, ay) {
    var steps = [0, 0.35, 0.75, 1.0], i;
    for (i = 0; i < steps.length; i++) {
      var t = steps[i], ww = w * (1 - t) * (1 - t) * 0.5 + 0.006, z = len * t;
      pos.push(ax * ww, ay * ww, z); uv.push(0, t);
      pos.push(-ax * ww, -ay * ww, z); uv.push(1, t);
    }
    for (i = 0; i < steps.length - 1; i++) { var a0 = base + i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    base += steps.length * 2;
  }
  strip(1, 0); strip(0, 1);
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}
function _trailMat(T, color) {
  return new T.MeshBasicMaterial({
    color: color != null ? color : 0x9fe8ff, map: _trailTexture(T), transparent: true, depthWrite: false,
    side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, opacity: 0.95
  });
}

function _fillProjSpin(g, key) {
  var T = _THREE(); var spin = g.userData.spin;
  while (spin.children.length) spin.remove(spin.children[0]);
  var tpl = V.templates[key];
  if (tpl) { spin.add(_copyTpl(T, tpl)); g.userData.usedFallback = false; }
  else { spin.add(_fallbackWeapon(key)); g.userData.usedFallback = true; }
  var meta = V.WEAPON_META[key] || {};
  if (meta.arc) {
    var arc = V.createArcRibbon({ radius: 0.95, width: 0.62, arc: 2.1, bank: 0.85, color: meta.color, flame: true, twist: 0.4 });
    if (arc) { arc.position.z = -0.05; spin.add(arc); }
  }
}

/* 실제 3D 무기 GLB/형태 템플릿을 복제해 고속 회전하는 단일 투사체 그룹을 만든다 (드로우콜이 중요한 대량 탄은 getWeaponBatch 사용) */
V.createSpinningWeaponProj = function (glbKey, opts) {
  opts = opts || {};
  var T = _THREE(); if (!T) return null;
  var key = _canonKey(glbKey);
  var meta = V.WEAPON_META[key] || V.WEAPON_META.dagger;
  var g = new T.Group(); g.name = 'CPL_V144_WeaponProj_' + key;
  var spin = new T.Group(); spin.name = 'spin'; g.add(spin);
  var trail = null;
  if (opts.trail !== false) {
    trail = new T.Mesh(_buildTrailGeo(T, 1, 0.46), _trailMat(T, meta.trail != null ? meta.trail : meta.color));
    trail.name = 'trail'; trail.frustumCulled = false; trail.renderOrder = 4;
    var tl = opts.trailLen != null ? +opts.trailLen : 1.8;
    trail.scale.set(1, 1, tl);
    g.add(trail);
  }
  g.userData = { isV144WeaponProj: true, key: key, spin: spin, trail: trail, phase: opts.phase != null ? +opts.phase : Math.random() * TAU, scale: opts.scale || 1, usedFallback: false, isFallback: false };
  _fillProjSpin(g, key);
  V.projs.push(g); if (V.projs.length > 64) V.projs.shift();
  V.plays.proj++; _log('proj');
  return g;
};
V.spinProj = function (g, t) {
  if (!g || !g.userData || !g.userData.spin) return;
  var meta = V.WEAPON_META[g.userData.key] || V.WEAPON_META.dagger;
  var sz = meta.spinZ != null ? meta.spinZ : 22, sy = meta.spinY != null ? meta.spinY : 6;
  var ph = g.userData.phase || 0; t = +t || 0;
  g.userData.spin.rotation.z = t * sz + ph;
  g.userData.spin.rotation.y = t * sy + ph;
  g.userData.spin.rotation.x = Math.sin(t * 3.1 + ph) * 0.24;
};

/* ================================================================ 5) createSparkBurst — 3D 사면체/뾰족 파편 버스트 */
var _shardGeoCache = null, _shardMatCache = {}, _shardPool = [];
function _shardGeo(T) {
  if (!_shardGeoCache) _shardGeoCache = new T.TetrahedronGeometry(0.095, 0);
  return _shardGeoCache;
}
function _shardMat(T, color) {
  var k = String(color);
  if (!_shardMatCache[k]) _shardMatCache[k] = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  return _shardMatCache[k];
}
function _shardRelease(s) {
  if (!s) return; s.active = false;
  try { if (s.mesh && s.mesh.parent && s.mesh.parent.remove) s.mesh.parent.remove(s.mesh); s.mesh.visible = false; } catch (e) {}
}
V.createSparkBurst = function (pos, color, count) {
  var T = _THREE(); if (!T || !T.TetrahedronGeometry) return 0;
  var p = _vec(pos || {});
  var scene = (pos && pos.scene) ? pos.scene : V._scene;
  if (!scene) return 0;
  var n = Math.max(1, Math.min(24, Math.round(count == null ? 8 : +count)));
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));   /* v149: 저사양/저FPS → 사면체 파편 50% 캡 */
  var col = color != null ? color : 0xffe4a0;
  var made = 0, i;
  for (i = 0; i < n; i++) {
    var s = null;
    for (var k = 0; k < _shardPool.length; k++) if (!_shardPool[k].active) { s = _shardPool[k]; break; }
    if (!s) {
      if (_shardPool.length >= _capOf('shards')) { s = _shardPool.shift(); _shardPool.push(s); _shardRelease(s); }
      else { s = { mesh: new T.Mesh(_shardGeo(T), _shardMat(T, col)), active: false }; _shardPool.push(s); }
    }
    s.active = true; s.scene = scene;
    if (s.mesh.parent !== scene) scene.add(s.mesh);
    s.mesh.visible = true;
    s.mesh.material = _shardMat(T, i % 3 === 0 ? 0xffffff : col);
    s.mesh.position.set(p.x, p.y, p.z);
    var a = Math.random() * TAU, sp = 2.4 + Math.random() * 3.0;
    var hl = Math.sqrt((Math.random() - 0.5) * (Math.random() - 0.5));
    s.vx = Math.cos(a) * sp; s.vz = Math.sin(a) * sp * 0.7; s.vy = 1.8 + Math.random() * 3.2;
    s.max = 0.30 + Math.random() * 0.26; s.t = 0; s.grav = 12; s.size = 0.62 + Math.random() * 0.85;
    s.mesh.scale.set(s.size * 0.9, s.size * 1.25, s.size * 0.9);
    s.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    s.vr = 8 + Math.random() * 8;
    V.shards.push(s); made++;
  }
  while (V.shards.length > _capOf('shards')) { _shardRelease(V.shards.shift()); }
  V.plays.spark++; _log('spark');
  return made;
};

/* v170(44508) — 레벨 비례 VFX 스케일 (Lv.1~2 절제 0.52 · Lv.3~5 0.75~0.88 · Lv.6+ 1.0→1.25) */
V.levelK = function (lv) {
  lv = +lv || 1;
  if (lv <= 2) return 0.52;
  if (lv <= 3) return 0.75;
  if (lv <= 4) return 0.80;
  if (lv <= 5) return 0.88;
  if (lv <= 6) return 1.0;
  return Math.min(1.25, 1.0 + (lv - 6) * 0.05);
};
function _heroLvNow() {
  try { var C = (typeof root !== 'undefined' && root) ? root : (typeof window !== 'undefined' ? window : null); var g = C && C.CPL && C.CPL.game && C.CPL.game.hero; return (g && g.lvl) || 1; } catch (e) { return 1; }
}

/* ================================================================ 6) shockwave — 3D 아크 리본 방사 충격파 (평면 링 완전 대체) */
V.shockwave = function (scene, x, z, o) {
  o = o || {};
  var T = _THREE(); if (!scene || !T || !T.BufferGeometry) return null;
  V._scene = scene;
  if (V.shocks.length >= _capOf('shocks')) return null;
  var col = o.color != null ? o.color : 0xffe08a;
  var r1 = Math.max(0.5, _num(o.r1, 2.0)), r0 = Math.max(0.05, _num(o.r0, 0.2));
  var life = Math.max(0.16, Math.min(0.68, _num(o.life, 0.42)));
  var y = o.y != null ? _num(o.y, 0.55) : 0.55;
  var op = o.opacity != null ? _num(o.opacity, 0.95) : 0.95;
  var n = r1 >= 3.2 ? 4 : r1 >= 1.4 ? 3 : 2;
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));   /* v149: 저사양/저FPS → 아크 리본 50% 캡 */
  var baseYaw = Math.random() * TAU;
  var rec = { kind: 'shock', parts: [], scene: scene, t: 0, life: life, r0: r0, r1: r1, color: col, op: op };
  for (var i = 0; i < n; i++) {
    var dir = i % 2 ? -1 : 1;
    var mesh = V.createArcRibbon({ radius: 1.0, width: 0.60, arc: 1.5, bank: 0.72 + 0.14 * i, color: col, opacity: op, twist: 0.42 });
    if (!mesh) continue;
    mesh.rotation.set(dir * 0.35 * (i ? 1 : -0.6), baseYaw + i * (TAU / n), i * 0.5);
    mesh.position.set(+x || 0, y + i * 0.10, (z == null ? 0 : +z) + (i % 2 ? 0.05 : -0.05));
    try { mesh.material.uniforms.uHead.value = 1; } catch (e) {}
    scene.add(mesh);
    rec.parts.push({ mesh: mesh, geo: mesh.geometry, mat: mesh.material, spin: (i % 2 ? -1 : 1) * (1.6 + i * 0.4) });
  }
  V.shocks.push(rec); V.plays.shock++; _log('shock');
  try { V.createSparkBurst({ x: +x || 0, y: Math.max(0.3, y - 0.1), z: (z == null ? 0 : +z), scene: scene }, col, Math.max(3, Math.min(8, Math.round(2 + r1 * 1.3)))); } catch (e) {}
  return rec;
};

/* ================================================================ 7) strike — 24fps 번개 낙뢰 스트립 (수명 동안 재점멸) */
V.strike = function (scene, a, b, o) {
  o = o || {};
  var T = _THREE(); if (!scene || !T || !T.BufferGeometry) return null;
  V._scene = scene;
  if (V.strikes.length >= _capOf('strikes')) return null;
  var mesh = V.createLightningStrip(a, b, o);
  if (!mesh) return null;
  scene.add(mesh);
  var rec = { kind: 'strike', mesh: mesh, geo: mesh.geometry, mat: mesh.material, scene: scene, t: 0, life: _num(o.life, 0.34), a: _vec(a), b: _vec(b), seed0: (o.seed | 0) || 11, tick: -1, color: o.color != null ? o.color : 0xffe84a };
  V.strikes.push(rec); V.plays.strike++; _log('strike');
  try { var bb = rec.b; V.createSparkBurst({ x: bb.x, y: bb.y, z: bb.z, scene: scene }, rec.color, o.sparks != null ? o.sparks : 10); } catch (e) {}
  return rec;
};

/* ================================================================ 8) ultimate — 12직업 궁극기 True-3D 연출 (0.9~1.15s 선명) */
/* 공용 파츠 빌더들 ---------------------------------------------------------------- */
function _ultBeam(T, scene, x, y, z, len, rad, color, o) {
  o = o || {};
  var beam = V.createVolumetricBeam(len, rad, color);
  if (!beam) return null;
  /* 빔은 +Z 로 뻗으므로 위로 세우려면 rotation.x = -90° (로컬 +Z → +Y) */
  /* 화면 과노출 방지 — 궁극기 기둥은 halo 반지름 1.9×rad 이므로 rad 를 0.64× 로 압축해 색·형태가 읽히게 */
  var rk = rad * 0.5;
  beam.scale.set(rk, rk, len);
  beam.position.set(x, y, z);
  beam.rotation.set(o.rx != null ? o.rx : -Math.PI / 2, o.ry || 0, o.rz || 0);
  beam.userData.v144Part = { role: 'beam', baseScale: [rk, rk, len], baseOpacity: 1, fade: 1, opK: o.opK != null ? o.opK : 0.72 };
  scene.add(beam);
  return beam;
}
function _ultArc(T, scene, x, y, z, o) {
  o = o || {};
  var arc = V.createArcRibbon({ radius: o.radius != null ? o.radius : 2.2, width: o.width != null ? o.width : 0.9, arc: o.arc != null ? o.arc : 2.2, bank: o.bank != null ? o.bank : 0.8, color: o.color != null ? o.color : 0xffe08a, flame: !!o.flame, twist: 0.45 });
  if (!arc) return null;
  arc.position.set(x, y, z);
  arc.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  try { arc.material.uniforms.uHead.value = 1; } catch (e) {}
  arc.userData.v144Part = { role: 'arc', spin: o.spin || 0, bob: o.bob != null ? o.bob : 0, baseOpacity: 0.95 };
  scene.add(arc);
  return arc;
}
function _ultCross(T, scene, x, y, z, color, size) {
  /* 입체 3D 황금 십자 — 교차하는 2개의 블레이드 박스 + 발광 외곽 2겹 */
  var g = new T.Group(); g.name = 'CPL_V144_UltCross';
  var s = size || 1;
  var mCore = new T.MeshBasicMaterial({ color: 0xfff6d6, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  var mGold = new T.MeshBasicMaterial({ color: color != null ? color : 0xffd23a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
  var mRim = new T.MeshBasicMaterial({ color: color != null ? color : 0xffc21a, transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  var add = function (w, h, d, mat, yy, xx) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(xx || 0, yy || 0, 0); m.frustumCulled = false; m.renderOrder = 9; g.add(m); return m; };
  /* 입체 십자 — 교차하는 2개 금빛 블레이드(세로검신·가로날) + 좁은 흰 심 + 옅은 외곽 글로우(과노출 0) */
  add(0.86 * s, 5.4 * s, 0.36 * s, mGold, 0, 0);
  add(3.0 * s, 0.9 * s, 0.36 * s, mGold, 0.85 * s, 0);
  add(0.24 * s, 4.6 * s, 0.42 * s, mCore, 0, 0);
  add(2.5 * s, 0.26 * s, 0.42 * s, mCore, 0.85 * s, 0);
  add(1.15 * s, 5.9 * s, 0.16 * s, mRim, 0, 0);
  add(3.5 * s, 1.3 * s, 0.16 * s, mRim, 0.85 * s, 0);
  g.position.set(x, y, z);
  g.scale.setScalar(1.6);
  g.userData.v144Part = { role: 'cross', spinY: 1.4, mats: [mCore, mGold, mRim], baseScale: 1.6 };
  scene.add(g);
  return g;
}

/* ================================================================ 8-a) v151(#66734) ULT 이펙트 팩 총동원 — Kenney Particle Pack(CC0) + Sakuga + 3D 토러스/빛살
   실기기: "심판 기술 더 화려하게 ㅠㅠ 우리 이펙트 팩좀 다 쓰자"
   → assets/vfx/kenney/*.webp · assets/kenney/particles/*.png (빛·불꽃·스파크·별·룬·소용돌이·연기·유성 꼬리) 를 궁극기에 다층으로 깐다:
     빛기둥 섬광(flare_01/light_01) · 부유 룬(symbol_01/magic_04/magic_01) · 방사형 스파크(spark_07/spark_04) ·
     떨어지는 유성(trace_02+star_06/08) · 여운 빛가루 · 3D 토러스 홀 3겹(TorusGeometry) · 방사형 3D 빛살(원뿔 12).
   모두 빌보드 스프라이트 또는 3D 메시 — 평면 링·평면 판 0. V.update 가 페이드·궤도·낙하를 진행하고 0.78~1.12s 후 회수한다. */
var _V144_WEBP = ['magic_04', 'symbol_01', 'twirl_03', 'spark_07', 'trace_02', 'flame_05', 'slash_02', 'smoke_06', 'dirt_01'];
var _V144_TEX_ALL = ['light_01', 'flare_01', 'symbol_01', 'magic_04', 'magic_01', 'magic_02', 'twirl_03', 'twirl_01', 'star_01', 'star_03', 'star_05', 'star_06', 'star_08', 'spark_01', 'spark_02', 'spark_04', 'spark_07', 'trace_01', 'trace_02', 'slash_01', 'slash_02', 'flame_02', 'flame_05', 'smoke_03', 'smoke_06', 'dirt_01', 'window_01'];
V.TEX_NAMES = _V144_TEX_ALL;
V._texCache = {};
V._texLoading = {};
V.tex = function (name) {
  if (!name) return null;
  if (Object.prototype.hasOwnProperty.call(V._texCache, name)) return V._texCache[name] || null;
  try { if (D.W && D.W.ASSETS && D.W.ASSETS.vfx && D.W.ASSETS.vfx[name]) { V._texCache[name] = D.W.ASSETS.vfx[name]; return V._texCache[name]; } } catch (e) {}
  var T = _THREE();
  if (typeof document === 'undefined' || !T || !T.TextureLoader) return null;   /* Node/무문서: 텍스처 없이 스프라이트 배치만 */
  if (V._texLoading[name]) return null;
  V._texLoading[name] = true;
  try {
    var isWebp = _V144_WEBP.indexOf(name) >= 0;
    var url = isWebp ? ('assets/vfx/kenney/' + name + '.webp') : ('assets/kenney/particles/' + name + '.png');
    new T.TextureLoader().load(url, function (tex) {
      try { tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; } catch (e) {}
      V._texCache[name] = tex;
    }, undefined, function () { V._texCache[name] = null; });
  } catch (e) { return null; }
  return null;
};
/* 클래스별 궁극기 팔레트 + 이펙트 팩 텍스처 매핑 (12직업 전수) */
var ULT_FX_PRESET = {
  knight:      { a: 0xffd23a, b: 0xfff4c2, runes: ['symbol_01', 'magic_04', 'magic_01'], sparks: ['spark_07', 'spark_04', 'star_01'], stars: ['star_06', 'star_08', 'star_05'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  paladin:     { a: 0xffe066, b: 0xfffbe0, runes: ['symbol_01', 'magic_04', 'magic_02'], sparks: ['spark_07', 'spark_04', 'star_05'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  barbarian:   { a: 0xff6a2a, b: 0xffd23a, runes: ['magic_01', 'twirl_01', 'magic_04', 'twirl_03'], sparks: ['spark_04', 'spark_07', 'flame_02', 'dirt_01'], stars: ['star_01', 'flame_05', 'smoke_06'], trail: 'flame_05', glow: 'flare_01', flash: 'flare_01' },
  mage:        { a: 0x9a6bff, b: 0xd6b0ff, runes: ['magic_04', 'twirl_03', 'symbol_01', 'magic_01'], sparks: ['spark_07', 'spark_04', 'star_01', 'spark_02'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  rogue:       { a: 0xbfe4ff, b: 0xffffff, runes: ['slash_02', 'trace_02', 'twirl_03', 'symbol_01'], sparks: ['slash_01', 'spark_01', 'spark_07', 'spark_04'], stars: ['star_05', 'star_06', 'star_03'], trail: 'slash_02', glow: 'light_01', flash: 'flare_01' },
  ranger:      { a: 0x3fb8ff, b: 0xd8f4ff, runes: ['symbol_01', 'trace_02', 'slash_02', 'trace_01'], sparks: ['spark_01', 'spark_04', 'spark_07', 'spark_02'], stars: ['star_03', 'star_06', 'star_05'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  ninja:       { a: 0xffb020, b: 0xffe84a, runes: ['slash_02', 'symbol_01', 'magic_04', 'twirl_03'], sparks: ['spark_07', 'spark_04', 'spark_01', 'spark_02'], stars: ['star_08', 'star_06', 'trace_01'], trail: 'slash_02', glow: 'light_01', flash: 'flare_01' },
  witch:       { a: 0xb08cff, b: 0xf0e0ff, runes: ['magic_04', 'twirl_03', 'symbol_01', 'magic_01'], sparks: ['spark_07', 'spark_04', 'star_01', 'spark_02'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  blackknight: { a: 0x8a4bff, b: 0xd6b0ff, runes: ['magic_04', 'magic_01', 'symbol_01'], sparks: ['spark_04', 'spark_07', 'spark_01'], stars: ['star_08', 'star_06', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  vampire:     { a: 0xff3b4e, b: 0xff9ec4, runes: ['symbol_01', 'magic_04', 'magic_01'], sparks: ['spark_01', 'spark_04', 'spark_07'], stars: ['star_01', 'star_06', 'star_08'], trail: 'flame_05', glow: 'light_01', flash: 'flare_01' },
  druid:       { a: 0x2fd67a, b: 0x7dff9a, runes: ['magic_01', 'symbol_01', 'magic_04', 'twirl_03'], sparks: ['spark_04', 'spark_01', 'spark_07', 'dirt_01'], stars: ['star_03', 'star_05', 'trace_01'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  cleric:      { a: 0xffe066, b: 0xfff4c2, runes: ['symbol_01', 'magic_04', 'magic_02'], sparks: ['spark_04', 'spark_07', 'star_05'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' }
};
V.ULT_FX_PRESET = ULT_FX_PRESET;
/* v168: 2D 빌보드 스프라이트(_ultSprite) 폐지 — 궁극기 이펙트 팩은 각진 3D 오브(팔면체) 메시로만 깐다.
   텍스처 로드 0 · SpriteMaterial 0 · NormalBlending(화이트아웃 0) · 소형 · 저투명(0.18~0.5). */
var _ultOrbGeoCache = null;
function _ultOrb(T, scene, x, y, z, color, size, info) {
  if (!_ultOrbGeoCache) { _ultOrbGeoCache = new T.OctahedronGeometry(1, 0); try { _ultOrbGeoCache.userData.ultShared = true; } catch (e) {} }
  var op = info && info.opacity != null ? info.opacity : 0.5;
  var mat = new T.MeshBasicMaterial({ color: color != null ? color : 0xffffff, transparent: true, opacity: Math.min(0.55, op), depthWrite: false, blending: T.NormalBlending, toneMapped: false });
  var m = new T.Mesh(_ultOrbGeoCache, mat);
  m.name = 'CPL_V144_UltOrb3D';
  m.position.set(x, y, z); m.scale.setScalar(size); m.renderOrder = 10; m.frustumCulled = false;
  var part = { role: 'orb3d', tex: null, baseSize: size, baseOpacity: Math.min(0.55, op), waitTex: false };
  for (var k in info) part[k] = info[k];
  part.baseOpacity = Math.min(0.55, op);
  m.userData.v144Part = part;
  scene.add(m);
  return m;
}
function _ultPack(T, scene, x, z, cls, col, ulife) {
  var P = ULT_FX_PRESET[cls] || ULT_FX_PRESET.knight;
  var out = [];
  var low = _lowFx();
  var n = function (v) { return low ? Math.max(1, Math.ceil(v * 0.5)) : v; };
  var push = function (p) { if (p) out.push(p); };
  var UF = Math.max(0.5, Math.min(1.2, +ulife || 1.12));
  var r, s, m, d, q;
  /* ① 코어 섬광/광휘 — 3D 팔면체 오브 2개(작게 · 저투명) */
  push(_ultOrb(T, scene, x, 0.9, z, P.b, 1.35, { delay: 0, life: Math.min(0.24, UF * 0.36), grow: 0.7, shrink: 0.85, opacity: 0.34 }));
  push(_ultOrb(T, scene, x, 3.0, z, P.a, 1.05, { delay: 0.02, life: Math.min(0.36, UF * 0.5), grow: 0.4, shrink: 0.7, opacity: 0.28, rise: 0.4 }));
  /* ② 부유 문양 — 빛기둥을 도는 3D 오브 (상승 궤도 회전) */
  var nr = n(6);
  for (r = 0; r < nr; r++) {
    var ang = (r / nr) * TAU + 0.4;
    push(_ultOrb(T, scene, x + Math.cos(ang) * 1.9, 0.9, z + Math.sin(ang) * 1.9, r % 2 ? P.a : P.b, 0.42, { delay: 0.02 + r * 0.025, life: UF * 0.84, orbit: { r: 1.9 + (r % 2) * 0.5, w: (r % 2 ? -1 : 1) * (1.5 + r * 0.12), phase: ang, y0: 0.7, y1: 3.4 }, spin: (r % 2 ? -1.6 : 1.6), grow: 0.25, opacity: 0.45 }));
  }
  /* ③ 방사형 파편 — 중심에서 사방으로 뻗는 3D 오브 */
  var ns = n(8);
  for (s = 0; s < ns; s++) {
    var sa = (s / ns) * TAU + 0.15;
    push(_ultOrb(T, scene, x, 1.1, z, s % 3 === 0 ? 0xffffff : P.a, 0.36, { delay: 0.01 * (s % 3), life: Math.min(0.34, UF * 0.46), radial: { ang: sa, r0: 0.5, r1: (3.2 + (s % 2) * 0.9) * (low ? 0.75 : 1) }, y: 1.05 + (s % 3) * 0.35, spin: (s % 2 ? -1 : 1) * 5.2, grow: 0.5, shrink: 0.7, opacity: 0.42 }));
  }
  /* ④ 내리꽂히는 유성 — 하늘에서 떨어지는 3D 오브 2겹 */
  var nm = n(5);
  for (m = 0; m < nm; m++) {
    var ma = (m / 5) * TAU + 0.8, mr = 0.9 + (m % 3) * 0.65;
    var ox = Math.cos(ma) * mr, oz = Math.sin(ma) * mr;
    var dl = 0.03 + m * 0.035;
    push(_ultOrb(T, scene, x + ox, 9.0, z + oz, P.a, 0.5, { delay: dl, life: 0.30, fall: { ox: ox, oz: oz, yTop: 9.0, yBot: 1.2 }, spin: 0.8, opacity: 0.4 }));
    push(_ultOrb(T, scene, x + ox, 9.0, z + oz, P.b, 0.34, { delay: dl + 0.02, life: 0.30, fall: { ox: ox, oz: oz, yTop: 9.0, yBot: 0.45 }, spin: (m % 2 ? -1 : 1) * 3.4, opacity: 0.46 }));
  }
  /* ⑤ 여운 빛가루 — 지면을 감싸 도는 3D 오브 링 */
  var nd = n(12);
  for (d = 0; d < nd; d++) {
    var da = (d / nd) * TAU + 0.2;
    push(_ultOrb(T, scene, x + Math.cos(da) * 2.6, 0.45, z + Math.sin(da) * 2.6, d % 2 ? P.b : P.a, 0.26, { delay: 0.10 + (d % 6) * 0.02, life: UF * 0.7, orbit: { r: 2.6 - (d % 3) * 0.3, w: (d % 2 ? -1 : 1) * 2.2, phase: da, y0: 0.35, y1: 1.5 }, spin: 4.0, grow: 0.3, opacity: 0.34 }));
  }
  /* ⑥ 3D 토러스 홀 3겹 — 바닥·허리·상단을 감싸며 회전 (평면 링 금지 → TorusGeometry) */
  var tori = [[2.3, 0.07, 0.28, 0.5, 0.8, 1.6], [1.6, 0.055, 1.5, 1.1, -0.6, 1.1], [1.15, 0.05, 3.2, 0.4, 0, 1.3]];
  var nq = low ? 2 : tori.length;
  for (q = 0; q < nq; q++) {
    var td = tori[q];
    var tor = new T.Mesh(new T.TorusGeometry(td[0], td[1], 8, 48), new T.MeshBasicMaterial({ color: q === 1 ? P.b : P.a, transparent: true, opacity: 0.78, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    tor.rotation.x = Math.PI / 2 - 0.12;
    tor.position.set(x, td[2], z); tor.renderOrder = 8; tor.frustumCulled = false;
    tor.userData.v144Part = { role: 'torus', baseScale: 1, baseOpacity: 0.78, spinX: td[3], spinY: td[4], spinZ: td[5] };
    scene.add(tor); push(tor);
  }
  /* ⑦ 방사형 빛살 — 중심에서 360° 퍼지는 3D 원뿔 빛살 12개 (그룹 회전 전부 3D 메시) */
  var rays = new T.Group(); rays.name = 'CPL_V144_UltRays'; rays.position.set(x, 0, z);
  var rn = n(12), rlen = 4.2;
  var rayMat = new T.MeshBasicMaterial({ color: P.a, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide });
  var UP = new T.Vector3(0, 1, 0);
  for (var ri = 0; ri < rn; ri++) {
    var ra = (ri / rn) * TAU;
    var cone = new T.Mesh(new T.ConeGeometry(0.12 + (ri % 2) * 0.05, rlen * (ri % 2 ? 0.8 : 1), 5), rayMat);
    var dir = new T.Vector3(Math.cos(ra), 0, Math.sin(ra));
    cone.position.set(dir.x * (rlen * 0.5 + 0.4), 1.0, dir.z * (rlen * 0.5 + 0.4));
    cone.quaternion.setFromUnitVectors(UP, dir);
    cone.renderOrder = 7; cone.frustumCulled = false;
    rays.add(cone);
  }
  rays.userData.v144Part = { role: 'ray', baseScale: 1, baseOpacity: 0.55, spinY: 0.9 };
  scene.add(rays); push(rays);
  /* ⑧ LowPolyVFX 3D 파편·가시·기둥은 V.ultimate 의 _ultLowPoly 가 담당(중복 생성 금지) */
  V.plays.ultPack = (V.plays.ultPack || 0) + 1;
  return out;
}

/* 직업별 궁극기 연출 구성 */
function _buildUlt(T, scene, o) {
  var cls = o.cls || 'knight';
  var x = o.x || 0, z = o.z || 0;
  var col = o.color != null ? o.color : 0xffd45e;
  var parts = [];
  var push = function (p) { if (p) parts.push(p); };
  var gold = 0xffd23a, white = 0xfff4c2;
  switch (cls) {
    case 'knight':
    case 'paladin': {
      /* 성십자 심판 / 천상의 심판 — 하늘 3D 볼륨 황금 빛기둥 + 입체 황금 십자 + 사면체 파편 + 24fps 번개 2줄기 */
      push(_ultBeam(T, scene, x, 0.15, z, 11.5, cls === 'paladin' ? 1.15 : 1.0, gold, { opK: 0.72 }));
      push(_ultBeam(T, scene, x, 0.15, z, 10.5, 0.52, white, { opK: 0.26 }));
      var cr = _ultCross(T, scene, x, 4.3, z + 0.2, gold, 1.05);
      if (cr) { cr.userData.v144Part.fullOpacityMats = true; push(cr); }
      var cr2 = _ultCross(T, scene, x, 2.1, z + 0.4, white, 0.6);
      if (cr2) { cr2.userData.v144Part.fullOpacityMats = true; cr2.rotation.y = Math.PI / 2; push(cr2); }
      for (var k = 0; k < 2; k++) {
        var lx = x + (k ? 1.55 : -1.55), lz = z + (k ? -0.5 : 0.4);
        var la = { x: lx, y: 9.5, z: lz }, lb = { x: lx, y: 0.15, z: lz };
        var lm = V.createLightningStrip(la, lb, { color: 0xffe84a, width: 0.36, seed: 101 + k * 37, amp: 0.24 });
        if (lm) { scene.add(lm); lm.userData.v144Part = { role: 'lightning', a: la, b: lb }; push(lm); }
      }
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, gold, 24); V.createSparkBurst({ x: x, y: 2.6, z: z, scene: scene }, white, 14); } catch (e) {}
      break;
    }
    case 'barbarian': {
      /* 폭풍 회오리 — 회전 화염 아크 리본 4겹 + 화염 볼륨 기둥 + 불티 */
      push(_ultBeam(T, scene, x, 0.15, z, 8.0, 0.95, 0xff6a2a));
      for (var b1 = 0; b1 < 4; b1++) push(_ultArc(T, scene, x, 0.7 + b1 * 0.55, z, { radius: 2.4 + b1 * 0.28, width: 1.0, arc: 2.5, bank: 0.9 + b1 * 0.12, color: b1 % 2 ? 0xffd23a : 0xff5a1e, flame: true, spin: (b1 % 2 ? -1 : 1) * (5.5 + b1), ry: b1 * 0.9 }));
      try { V.createSparkBurst({ x: x, y: 1.0, z: z, scene: scene }, 0xff9a3c, 22); } catch (e) {}
      break;
    }
    case 'mage': {
      /* 별의 심판 — 하늘에서 내리꽂히는 보랏빛 볼륨 빔 + 별빛 아크 + 파편 */
      push(_ultBeam(T, scene, x + Math.sin(o.facing || 0) * 1.6, 0.2, z + Math.cos(o.facing || 0) * 1.6, 12.0, 1.05, 0x7a2dff));
      push(_ultArc(T, scene, x, 1.2, z, { radius: 2.6, width: 1.0, arc: 2.3, bank: 0.8, color: 0xd6b0ff, spin: 4.5, rz: 0.4 }));
      push(_ultArc(T, scene, x, 1.6, z, { radius: 2.0, width: 0.8, arc: 2.0, bank: 0.7, color: 0xfff4c2, spin: -5.5, rx: 0.5 }));
      try { V.createSparkBurst({ x: x, y: 1.4, z: z, scene: scene }, 0xb08cff, 24); } catch (e) {}
      break;
    }
    case 'rogue': {
      /* 천 개의 칼날 — 교차 검기 아크 리본 6장 + 흰 파편 폭발 */
      for (var r1 = 0; r1 < 6; r1++) push(_ultArc(T, scene, x, 1.1 + (r1 % 3) * 0.35, z, { radius: 2.2 + (r1 % 2) * 0.5, width: 0.72, arc: 2.2, bank: 0.78, color: r1 % 2 ? 0xbfe4ff : white, spin: (r1 % 2 ? -1 : 1) * (4.0 + r1 * 0.6), ry: r1 * (Math.PI / 3), rx: (r1 % 3 - 1) * 0.3 }));
      try { V.createSparkBurst({ x: x, y: 1.1, z: z, scene: scene }, 0xbfe4ff, 24); } catch (e) {}
      break;
    }
    case 'ranger': {
      /* 화살 비 — 하늘에서 내리꽂는 슬림 볼륨 빔 5줄기 + 아크 + 파편 */
      for (var a1 = 0; a1 < 5; a1++) { var ox = (a1 - 2) * 0.85; push(_ultBeam(T, scene, x + ox, 0.2, z - 0.4, 9.0, 0.34, 0x3fb8ff, { opK: 0.8 })); }
      push(_ultArc(T, scene, x, 1.3, z, { radius: 2.3, width: 0.7, arc: 2.2, bank: 0.8, color: 0xbfe4ff, spin: 5.0 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, 0x9fe8ff, 20); } catch (e) {}
      break;
    }
    case 'ninja': {
      /* 연옥 폭풍 — 회전 황금 아크 4겹 + 볼륨 빔 + 파편 */
      push(_ultBeam(T, scene, x, 0.2, z, 8.5, 0.8, 0xffb020));
      for (var n1 = 0; n1 < 4; n1++) push(_ultArc(T, scene, x, 0.9 + n1 * 0.45, z, { radius: 2.5, width: 0.85, arc: 2.4, bank: 0.9, color: n1 % 2 ? 0xffe84a : 0xff7a2a, spin: (n1 % 2 ? -1 : 1) * (5.0 + n1), ry: n1 * 0.8, flame: n1 % 2 === 1 }));
      try { V.createSparkBurst({ x: x, y: 1.1, z: z, scene: scene }, 0xffb020, 22); } catch (e) {}
      break;
    }
    case 'witch': {
      /* 별의 노래 — 24fps 번개 2줄기 + 보랏빛 아크 + 유성 볼륨 빔 + 파편 */
      for (var w1 = 0; w1 < 2; w1++) { var wx = x + (w1 ? 1.3 : -1.3), wz = z - 0.6; var wa = { x: wx, y: 9.5, z: wz }, wb = { x: wx, y: 0.15, z: wz }; var wlm = V.createLightningStrip(wa, wb, { color: 0xd6b0ff, width: 0.34, seed: 211 + w1 * 53, amp: 0.22 }); if (wlm) { scene.add(wlm); wlm.userData.v144Part = { role: 'lightning', a: wa, b: wb }; push(wlm); } }
      push(_ultArc(T, scene, x, 1.4, z, { radius: 2.5, width: 0.85, arc: 2.2, bank: 0.8, color: 0xb08cff, spin: 4.8, rx: 0.4 }));
      push(_ultBeam(T, scene, x, 0.2, z, 10.0, 0.7, 0x6a2dff));
      try { V.createSparkBurst({ x: x, y: 1.3, z: z, scene: scene }, 0xd6b0ff, 22); } catch (e) {}
      break;
    }
    case 'blackknight': {
      /* 심연의 낙하 — 거대 보랏빛 볼륨 빔 + 어두운 검이 아크 3겹 + 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 12.0, 1.2, 0x6a1fe0));
      for (var b2 = 0; b2 < 3; b2++) push(_ultArc(T, scene, x, 1.0 + b2 * 0.6, z, { radius: 2.6 + b2 * 0.3, width: 0.95, arc: 2.2, bank: 0.85, color: b2 % 2 ? 0xd6b0ff : 0x7a2ae0, spin: (b2 % 2 ? -1 : 1) * (4.2 + b2), ry: b2 * 1.1, rx: b2 * 0.25 }));
      try { V.createSparkBurst({ x: x, y: 1.3, z: z, scene: scene }, 0xb08cff, 24); } catch (e) {}
      break;
    }
    case 'vampire': {
      /* 핏빛 월광 — 붉은 볼륨 빔 + 핏빛 아크 3겹 + 붉은 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 10.5, 1.0, 0xff2d3a));
      for (var v1 = 0; v1 < 3; v1++) push(_ultArc(T, scene, x, 1.0 + v1 * 0.5, z, { radius: 2.4 + v1 * 0.35, width: 0.85, arc: 2.3, bank: 0.82, color: v1 % 2 ? 0xff3b4e : 0xff9ec4, spin: (v1 % 2 ? -1 : 1) * (4.6 + v1), ry: v1 * 1.2, rx: v1 * 0.3 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, 0xff5a6a, 22); } catch (e) {}
      break;
    }
    case 'druid': {
      /* 세계수의 분노 — 에메랄드 볼륨 빔 + 대지 아크 3겹 + 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 10.5, 1.05, 0x2fd67a));
      for (var d1 = 0; d1 < 3; d1++) push(_ultArc(T, scene, x, 0.9 + d1 * 0.55, z, { radius: 2.2 + d1 * 0.3, width: 0.8, arc: 2.2, bank: 0.8, color: d1 % 2 ? 0x7dff9a : 0x2fd67a, spin: (d1 % 2 ? -1 : 1) * (4.0 + d1), ry: d1 * 1.2, rx: d1 * 0.3 }));
      try { V.createSparkBurst({ x: x, y: 1.1, z: z, scene: scene }, 0x7dff9a, 22); } catch (e) {}
      break;
    }
    case 'cleric': {
      /* 대축복 — 황금 볼륨 빔 2겹 + 십자 + 아크 + 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 11.0, 1.1, 0xffc41a, { opK: 0.72 }));
      push(_ultBeam(T, scene, x, 0.15, z, 10.0, 0.5, white, { opK: 0.26 }));
      var cc = _ultCross(T, scene, x, 3.6, z + 0.2, 0xffe066, 0.85);
      if (cc) { cc.userData.v144Part.fullOpacityMats = true; push(cc); }
      push(_ultArc(T, scene, x, 1.2, z, { radius: 2.4, width: 0.8, arc: 2.3, bank: 0.8, color: 0xffe066, spin: 4.5 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, 0xffe066, 22); } catch (e) {}
      break;
    }
    default: {
      push(_ultBeam(T, scene, x, 0.15, z, 10.0, 1.0, gold));
      push(_ultArc(T, scene, x, 1.2, z, { radius: 2.4, width: 0.8, arc: 2.2, bank: 0.8, color: gold, spin: 4.5 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, gold, 20); } catch (e) {}
      break;
    }
  }
  /* v151(#66734): 이펙트 팩 총동원 — 클래스별 팔레트로 빛기둥 섬광·부유 룬·방사 스파크·유성/빛가루·3D 토러스 홀·방사 빛살을 다층으로 */
  try { var pack = _ultPack(T, scene, x, z, cls, col, o && o.life); for (var pk = 0; pk < pack.length; pk++) parts.push(pack[pk]); } catch (e) {}
  return parts;
}

/* ================================================================ v152(#66917) ULT 로우폴리 3D 메쉬 폭발 — LowPolyVFX 안전 연동 (없으면 null · 기존 연출 그대로)
   직업별 테마의 7각 프레넬 빛기둥(pillar) + 테마 폭발(burst: 파편·불티·연기·가시) + 지면 가시 링(spikes) */
function _ultLowPoly(scene, x, z, cls, col, ulife) {
  var LP = _lowPoly(); if (!LP || !scene) return null;
  var theme = _lpThemeOf(cls);
  var TH = (LP.THEMES && LP.THEMES[theme]) || null;
  var cols = (TH && TH.colors) || null;
  var life = Math.max(0.45, Math.min(1.15, _num(ulife, 1.12)));
  var c1 = (cols && cols[0] != null) ? cols[0] : (col != null ? col : 0xffd45e);
  var out = { theme: theme, pillar: 0, burst: 0, spikes: 0, grouped: true };
  try { LP.attach(scene); } catch (e) {}
  try {
    var p1 = LP.pillar({ x: x, y: 0.05, z: z }, { radius: 1.3, height: 7.2, life: life, color: c1, color2: 0xffffff, opacity: 0.82, segments: 7, spin: 0.6 });
    if (p1) out.pillar++;
  } catch (e) {}
  try {
    var b1 = LP.burst({ x: x, y: 0.15, z: z }, theme, { density: 1.25, size: 1.15, power: 1.15, life: Math.min(1.3, life + 0.15), groundY: 0 });
    if (b1) out.burst = b1.total | 0;
  } catch (e) {}
  try {
    out.spikes = LP.spikes({ x: x, y: 0, z: z }, { count: 8, radius: 2.6, height: 1.4, width: 1.1, life: 0.9, stagger: 0.16, colors: cols || [c1, 0xffffff], groundY: 0 }) | 0;
  } catch (e) {}
  V.plays.lowpoly = (V.plays.lowpoly || 0) + 1;
  _log('lowpoly');
  return out;
}
V._ultLowPoly = _ultLowPoly;

V.ultimate = function (scene, o) {
  o = o || {};
  var T = _THREE(); if (!scene || !T) return null;
  V._scene = scene;
  while (V.ults.length >= _capOf('ults')) { _disposeUlt(V.ults.shift()); }
  var parts = _buildUlt(T, scene, o);
  /* v152: LowPolyVFX 있으면 각진 3D 메쉬 폭발을 같이 쌓는다 (없으면 무해 no-op) */
  var lp = null;
  try { lp = _ultLowPoly(scene, o.x || 0, o.z || 0, o.cls || 'knight', o.color != null ? o.color : null, _num(o.life, 1.12)); } catch (e) {}
  /* v170(44508): ULT 연출도 레벨 비례 스케일 — 초반엔 절제, 성장할수록 웅장하게 */
  var _ulk = o.levelK != null ? _num(o.levelK, 1) : V.levelK(_heroLvNow());
  _ulk = Math.max(0.4, Math.min(1.25, _ulk));
  var rec = { kind: 'ultimate', cls: o.cls || 'knight', ko: o.ko || '', parts: parts, scene: scene, t: 0, life: _num(o.life, 1.12), x: o.x || 0, z: o.z || 0, seedT: 0, lowpoly: lp, scaleK: _ulk };
  V.ults.push(rec); V.plays.ult++; _log('ult');
  return rec;
};
function _disposeUlt(rec) {
  if (!rec) return;
  for (var i = 0; i < rec.parts.length; i++) {
    var p = rec.parts[i];
    try { if (p.parent) p.parent.remove(p); } catch (e) {}
    try { p.traverse && p.traverse(function (o) { if (o.geometry && o.geometry !== _shardGeoCache && !o.isSprite && !(o.geometry.userData && o.geometry.userData.ultShared)) { try { o.geometry.dispose(); } catch (e) {} } if (o.material) { try { o.material.dispose(); } catch (e) {} } }); } catch (e) {}
    /* v151: 스프라이트는 three 내부 공유 지오메트리를 쓰므로 geometry dispose 금지 — material 만 회수 */
    if (p.isSprite && p.material) { try { p.material.dispose(); } catch (e) {} }
  }
  rec.parts.length = 0;
}

/* ================================================================ 9) 무기 투사체 InstancedMesh 배치 — 실제 GLB 메시 지오메트리 그대로 인스턴싱 */
var _arcBatchVS = [
  'varying vec2 vUv;',
  'void main(){',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING',
  '    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  #else',
  '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '  #endif',
  '}'
].join('\n');
var _arcBatchFS = [
  'uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float edge = 1.0 - vUv.y;',
  '  float core = pow(max(edge, 0.0), 4.2);',
  '  float wob = 0.70 + 0.30 * sin(vUv.x * 18.0 - uTime * 26.0 + vUv.y * 6.0);',
  '  float tip = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));',
  '  float a = (0.10 + 0.72 * pow(max(edge, 0.0), 1.35)) * wob * tip * uOpacity;',
  '  vec3 col = mix(uColor * 1.35, vec3(1.0), core * 0.5);',
  '  if (a < 0.01) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _collectTemplateMeshes(T, tpl) {
  var out = [];
  if (!tpl) return out;
  try { tpl.updateMatrixWorld(true); } catch (e) {}
  var rootInv = new T.Matrix4();
  try { rootInv.copy(tpl.matrixWorld).invert(); } catch (e) { rootInv.identity(); }
  tpl.traverse(function (o) {
    if (!o || o.isSprite || !o.isMesh || !o.geometry) return;
    if (o.geometry.type === 'SpriteMaterial') return;
    var mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat) return;
    var local = new T.Matrix4();
    try { local.multiplyMatrices(rootInv, o.matrixWorld); } catch (e) { local.copy(o.matrix); }
    out.push({ geo: o.geometry, mat: mat, local: local });
  });
  return out;
}
function _makeIM(T, geo, mat, cap, order) {
  var im = new T.InstancedMesh(geo, mat, cap);
  im.frustumCulled = false; im.renderOrder = order || 5; im.count = 0; im.visible = false; im.name = 'CPL_V144_Batch';
  var off = new T.Matrix4().makeTranslation(0, -80, 0);
  for (var i = 0; i < cap; i++) im.setMatrixAt(i, off);
  try { im.instanceMatrix.needsUpdate = true; } catch (e) {}
  return im;
}

function _newBatch(key, cap) {
  var T = _THREE(); if (!T) return null;
  var canon = _canonKey(key);
  var meta = V.WEAPON_META[canon] || V.WEAPON_META.dagger;
  var mode = meta.mode || 'model';
  var b = {
    key: canon, mode: mode, cap: cap || 128, count: 0, layers: [], scene: null, usingTemplate: false,
    t24: -1, _t: 0, lightning: null, rebuild: null,
    begin: function (t) { this.count = 0; this._t = +t || 0; if (this.mode === 'beam') { for (var i = 0; i < this.layers.length; i++) { var L = this.layers[i]; if (L.role === 'coil' && L.local) L.local.makeRotationZ(this._t * 11); if (L.mesh && L.mesh.material && L.mesh.material.uniforms && L.mesh.material.uniforms.uTime) L.mesh.material.uniforms.uTime.value = this._t; } } },
    push: function (m4) {
      if (this.count >= this.cap) return false;
      if (!_mT) _mT = new T.Matrix4();
      var idx = this.count++;
      for (var k = 0; k < this.layers.length; k++) {
        var L = this.layers[k];
        if (L.local) _mT.multiplyMatrices(m4, L.local); else _mT.copy(m4);
        L.mesh.setMatrixAt(idx, _mT);
      }
      return true;
    },
    commit: function (t) {
      var i, L; this._t = +t || 0;
      for (i = 0; i < this.layers.length; i++) {
        L = this.layers[i];
        if (!L.mesh) continue;
        if (L.mesh.count !== this.count) L.mesh.count = this.count;
        L.mesh.visible = this.count > 0;
        if (this.count > 0) L.mesh.instanceMatrix.needsUpdate = true;
        if (L.mesh.material && L.mesh.material.uniforms) {
          if (L.mesh.material.uniforms.uTime) L.mesh.material.uniforms.uTime.value = this._t;
          if (L.mesh.material.uniforms.uOpacity && L.baseOpacity != null) L.mesh.material.uniforms.uOpacity.value = L.baseOpacity * (0.82 + 0.18 * Math.sin(this._t * 22 + i));
        }
      }
      if (this.mode === 'lightning' && this.lightning) {
        var tick = Math.floor(this._t * 24);
        if (tick !== this.t24) { this.t24 = tick; this.lightning.rebuild(((tick * 131 + 17) % 9973) + 7); }
      }
    }
  };
  _buildBatchLayers(b, T, canon, meta);
  b.rebuild = function () { _buildBatchLayers(b, T, canon, meta); };
  V.plays.batch++; _log('proj');
  return b;
}
var _mT = null;

function _buildBatchLayers(b, T, canon, meta) {
  /* 기존 레이어 제거 */
  for (var i = 0; i < b.layers.length; i++) {
    var ol = b.layers[i];
    try { if (ol.mesh && ol.mesh.parent) ol.mesh.parent.remove(ol.mesh); } catch (e) {}
    try { if (ol.ownedGeo && ol.mesh.geometry) ol.mesh.geometry.dispose(); } catch (e) {}
  }
  b.layers = [];
  var cap = b.cap;
  if (b.mode === 'lightning') {
    var segs = 9;
    var pos = new Float32Array((segs + 1) * 6), uv = new Float32Array((segs + 1) * 4);
    var idx = [];
    for (var s0 = 0; s0 < segs; s0++) { var a0 = s0 * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
    var lopts = { segs: segs, width: 0.34, amp: 0.22 };
    _lightningPoints({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, lopts, 13, pos, uv);
    var lgeo = new T.BufferGeometry();
    lgeo.setAttribute('position', new T.BufferAttribute(pos, 3));
    lgeo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    lgeo.setIndex(idx);
    lgeo.computeBoundingSphere();
    var lmat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(meta.color != null ? meta.color : 0xffe84a) }, uOpacity: { value: 1 } },
      vertexShader: _ltVS, fragmentShader: _ltFS, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
    });
    var lim = _makeIM(T, lgeo, lmat, cap, 7);
    b.scene && b.scene.add(lim);
    b.layers.push({ mesh: lim, role: 'lightning', local: null, baseOpacity: 1 });
    b.lightning = { geo: lgeo, pos: pos, uv: uv, opts: lopts, rebuild: function (seed) { _lightningPoints({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, lopts, seed, pos, uv); lgeo.attributes.position.needsUpdate = true; lgeo.computeBoundingSphere(); } };
    return;
  }
  if (b.mode === 'beam') {
    var col = meta.beamColor != null ? meta.beamColor : (meta.color != null ? meta.color : 0x8a3cff);
    for (var bi = 0; bi < BEAM_LAYERS.length; bi++) {
      var BL = BEAM_LAYERS[bi];
      var bg = _beamGeo(T, BL.r);
      var bm = _beamMat(T, col, { op: BL.op, rim: BL.rim, white: BL.white, flow: BL.flow, mul: BL.mul, normal: !!BL.normal });
      var bim = _makeIM(T, bg, bm, cap, BL.order);
      b.scene && b.scene.add(bim);
      b.layers.push({ mesh: bim, role: BL.name, local: new T.Matrix4(), baseOpacity: BL.op, ownedGeo: false });
    }
    var cg = _coilGeo(T);
    var cm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    try { cm.color.lerp(new T.Color(0xffffff), 0.35); } catch (e) {}
    var cim = _makeIM(T, cg, cm, cap, 7);
    b.scene && b.scene.add(cim);
    b.layers.push({ mesh: cim, role: 'coil', local: new T.Matrix4(), baseOpacity: 0.85, ownedGeo: false });
    return;
  }
  /* mode 'model' — 등록된 3D 무기 GLB/형태 템플릿(없으면 3D 폴백) 메시를 그대로 InstancedMesh 레이어로 */
  var tpl = V.templates[canon];
  b.usingTemplate = !!tpl;
  var meshes = _collectTemplateMeshes(T, tpl || _fallbackWeapon(canon));
  for (var mi = 0; mi < meshes.length && mi < 10; mi++) {
    var mm = meshes[mi];
    var im = _makeIM(T, mm.geo, mm.mat, cap, 5);
    b.scene && b.scene.add(im);
    b.layers.push({ mesh: im, role: 'mesh', local: mm.local, baseOpacity: null });
  }
  /* 리본 꼬리 (가벼운 3D 스트립 · 십자 2겹 · 좁고 길게 — 과노출 0) */
  var trailGeo = _buildTrailGeo(T, 1, 0.42);
  var trailMat = _trailMat(T, meta.trail != null ? meta.trail : meta.color);
  trailMat.opacity = 0.82;
  var tim = _makeIM(T, trailGeo, trailMat, cap, 4);
  b.scene && b.scene.add(tim);
  var tlocal = new T.Matrix4().makeScale(1, 1, meta.trailLen != null ? meta.trailLen : 1.75);
  b.layers.push({ mesh: tim, role: 'trail', local: tlocal, baseOpacity: null });
  /* 화염 대검 — 3D 테이퍼드·뱅크드 화염 아크 리본 레이어 */
  if (meta.arc) {
    var ageo = _buildArcGeo(T, { radius: 0.82, width: 0.40, arc: 2.15, bank: 0.86, segments: 14, twist: 0.45 });
    var amat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(meta.color != null ? meta.color : 0xff7a2a) }, uTime: { value: 0 }, uOpacity: { value: 1 } },
      vertexShader: _arcBatchVS, fragmentShader: _arcBatchFS, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
    });
    var aim = _makeIM(T, ageo, amat, cap, 6);
    b.scene && b.scene.add(aim);
    b.layers.push({ mesh: aim, role: 'arc', local: new T.Matrix4().makeTranslation(0, 0, -0.08), baseOpacity: 1, ownedGeo: true });
  }
}

function _attachBatch(b, scene) {
  if (!scene) return;
  b.scene = scene;
  for (var i = 0; i < b.layers.length; i++) {
    var m = b.layers[i].mesh;
    if (m && m.parent !== scene) scene.add(m);
  }
}

V.getWeaponBatch = function (key, cap, scene) {
  var T = _THREE(); if (!T) return null;
  var canon = _canonKey(key);
  var b = V.batches[canon];
  if (!b) { b = _newBatch(canon, cap || 128); V.batches[canon] = b; }
  if (scene && b.scene !== scene) _attachBatch(b, scene);
  if (scene) V._scene = scene;
  return b;
};
V.setScene = function (scene) { if (scene) V._scene = scene; };

/* ================================================================ 10) update(dt) — 충격파·낙뢰·파편·궁극기 */
var _qT = null, _eT = null;
function _fadeEnv(u, inK, outK) {
  if (u < inK) return u / Math.max(1e-4, inK);
  if (u > 1 - outK) return Math.max(0, (1 - u) / Math.max(1e-4, outK));
  return 1;
}
V.update = function (dt) {
  dt = +dt || 0; if (!(dt > 0)) return; if (dt > 0.1) dt = 0.1;
  var i, j;
  /* v152: LowPolyVFX 프레임 진행(단일 틱 소유자) — v143 tick 이 필드·던전 모두에서 V144VFX.update 를 매 프레임 호출한다 */
  try { var LPu = _lowPoly(); if (LPu) LPu.update(dt); } catch (e) {}
  /* 충격파 아크 — 바깥으로 확장 + 페이드 · 회전 */
  for (i = V.shocks.length - 1; i >= 0; i--) {
    var sh = V.shocks[i]; sh.t += dt;
    var u = Math.min(1, sh.t / sh.life);
    var e = 1 - Math.pow(1 - u, 2.2);
    var sc = (sh.r0 + (sh.r1 - sh.r0) * e) / 1.0;
    var op = sh.op * Math.pow(1 - u, 1.15);
    for (j = 0; j < sh.parts.length; j++) {
      var pt = sh.parts[j];
      pt.mesh.scale.set(sc, sc, sc);
      pt.mesh.rotation.y += dt * pt.spin;
      try { pt.mat.uniforms.uOpacity.value = op; pt.mat.uniforms.uHead.value = 1; } catch (err) {}
    }
    if (u >= 1) {
      for (j = 0; j < sh.parts.length; j++) { try { if (sh.parts[j].mesh.parent) sh.parts[j].mesh.parent.remove(sh.parts[j].mesh); sh.parts[j].geo.dispose(); sh.parts[j].mat.dispose(); } catch (err) {} }
      V.shocks.splice(i, 1);
    }
  }
  /* 낙뢰 스트립 — 24fps 재지터 + 점멸 */
  for (i = V.strikes.length - 1; i >= 0; i--) {
    var st = V.strikes[i]; st.t += dt;
    var su = st.t / st.life;
    var tick = Math.floor(st.t * 24);
    if (tick !== st.tick) {
      st.tick = tick;
      try { st.mesh.userData.rebuild(st.a, st.b, st.seed0 + tick * 37); } catch (err) {}
    }
    var sop = su < 0.12 ? (0.5 + 0.5 * Math.sin((su / 0.12) * Math.PI)) : su < 0.3 ? 0.12 : Math.max(0, 1 - (su - 0.3) / 0.7);
    try { st.mat.uniforms.uOpacity.value = sop; } catch (err) {}
    if (su >= 1) { try { if (st.mesh.parent) st.mesh.parent.remove(st.mesh); st.geo.dispose(); st.mat.dispose(); } catch (err) {} V.strikes.splice(i, 1); }
  }
  /* 사면체 파편 — 탄도 + 중력 + 회전 + 축소 */
  for (i = V.shards.length - 1; i >= 0; i--) {
    var s = V.shards[i]; s.t += dt;
    var qu = s.t / s.max;
    if (qu >= 1) { _shardRelease(s); V.shards.splice(i, 1); continue; }
    s.vy -= s.grav * dt;
    var px = s.mesh.position.x + s.vx * dt, py = s.mesh.position.y + s.vy * dt, pz = s.mesh.position.z + s.vz * dt;
    if (py < 0.05) { py = 0.05; s.vy = -s.vy * 0.35; }
    s.mesh.position.set(px, py, pz);
    s.mesh.rotation.x += dt * s.vr; s.mesh.rotation.y += dt * s.vr * 0.8;
    var ss = Math.max(0.01, s.size * (1 - qu * 0.8));
    s.mesh.scale.set(ss * 0.9, ss * 1.25, ss * 0.9);
  }
  /* 궁극기 — 1.12s 페이드 인/아웃 + 회전 + 24fps 번개 재지터 */
  for (i = V.ults.length - 1; i >= 0; i--) {
    var ul = V.ults[i]; ul.t += dt;
    var uu = Math.min(1, ul.t / ul.life);
    var env = _fadeEnv(uu, 0.10, 0.26);
    var grow = 0.82 + 0.18 * (1 - Math.pow(1 - Math.min(1, ul.t / 0.22), 3));
    var _ulk = ul.scaleK != null ? ul.scaleK : 1;   /* v170: 레벨 비례 ULT 스케일 */
    for (j = 0; j < ul.parts.length; j++) {
      var p = ul.parts[j];
      var info = p.userData && p.userData.v144Part;
      if (!info) continue;
      if (info.role === 'beam') {
        var bs = info.baseScale;
        var opK = info.opK != null ? info.opK : 0.72;
        p.scale.set(bs[0] * (0.8 + 0.2 * env) * _ulk, bs[0] * (0.8 + 0.2 * env) * _ulk, bs[2] * grow * _ulk);
        for (var ci = 0; ci < p.children.length; ci++) {
          var ch = p.children[ci];
          if (ch.material && ch.material.uniforms) {
            if (ch.material.uniforms.uTime) ch.material.uniforms.uTime.value = ul.t;
            if (ch.material.uniforms.uOpacity) {
              var bop = ch.name === 'halo' ? 0.30 : ch.name === 'sheath' ? 0.62 : 0.86;
              ch.material.uniforms.uOpacity.value = bop * opK * env * (0.86 + 0.14 * Math.sin(ul.t * 20 + ci));
            }
          } else if (ch.material) {
            ch.material.opacity = 0.8 * opK * env;
            if (ch.name === 'coil') ch.rotation.z = ul.t * 8;
          }
        }
      } else if (info.role === 'arc') {
        p.rotation.y += dt * (info.spin || 0);
        if (info.bob) p.position.y += Math.sin(ul.t * 4 + j) * dt * info.bob;
        try { p.material.uniforms.uOpacity.value = env * (info.baseOpacity || 0.95) * (0.8 + 0.2 * Math.sin(ul.t * 16 + j * 1.7)); } catch (e) {}
        try { p.material.uniforms.uHead.value = 1; } catch (e) {}
        p.scale.setScalar((0.7 + 0.45 * grow) * _ulk);
      } else if (info.role === 'cross') {
        p.rotation.y = ul.t * (info.spinY || 1.4);
        p.scale.setScalar((info.baseScale || 1.6) * grow * (1 + 0.05 * Math.sin(ul.t * 16)) * _ulk);
        if (info.mats) for (var mi = 0; mi < info.mats.length; mi++) {
          var baseOp = mi === 0 ? 0.85 : mi === 1 ? 0.95 : 0.22;
          info.mats[mi].opacity = baseOp * Math.min(1, env * 1.25);
        }
      } else if (info.role === 'lightning') {
        var tick2 = Math.floor(ul.t * 24);
        if (tick2 !== ul.seedT) {
          ul.seedT = tick2;
          try { p.userData.rebuild(info.a, info.b, 300 + ((tick2 * 97 + j * 31) % 997)); } catch (e) {}
        }
        try { p.material.uniforms.uOpacity.value = env * (0.72 + 0.28 * Math.sin(ul.t * 46)); } catch (e) {}
      } else if (info.role === 'orb3d') {
        /* v168: 3D 오브 — 스프라이트와 같은 지연/궤도/낙하/방사/상승 운동을 메시 스케일로 */
        var ob0 = info.delay || 0, ot = ul.t - ob0;
        var olife = info.life != null ? info.life : Math.max(0.12, ul.life - ob0);
        var ou = ot <= 0 ? 0 : Math.min(1, ot / olife);
        var oenv = ot <= 0 ? 0 : _fadeEnv(ou, 0.08, 0.35);
        p.visible = ot > 0;
        if (ot <= 0) continue;
        if (info.fall) { var ofl = info.fall; p.position.set(ul.x + ofl.ox, ofl.yTop + (ofl.yBot - ofl.yTop) * (ou * ou), ul.z + ofl.oz); }
        else if (info.orbit) { var oob = info.orbit, ooa = oob.phase + oob.w * ul.t; p.position.set(ul.x + Math.cos(ooa) * oob.r, oob.y0 + (oob.y1 - oob.y0) * ou, ul.z + Math.sin(ooa) * oob.r); }
        else if (info.radial) { var orb = info.radial, orr = orb.r0 + (orb.r1 - orb.r0) * (1 - Math.pow(1 - ou, 2.4)); p.position.set(ul.x + Math.cos(orb.ang) * orr, info.y != null ? info.y : 1.1, ul.z + Math.sin(orb.ang) * orr); }
        else if (info.rise) { p.position.y += info.rise * dt; }
        if (info.spin) p.rotation.y += info.spin * dt;
        var osc = (info.baseSize || 0.4) * (1 + (info.grow || 0) * ou);
        if (info.shrink) osc *= Math.max(0.12, 1 - info.shrink * ou);
        p.scale.set(osc * _ulk, osc * 1.15 * _ulk, osc * _ulk);
        if (p.material) p.material.opacity = Math.max(0, Math.min(0.55, (info.baseOpacity || 0.45) * oenv * (0.82 + 0.18 * Math.sin(ul.t * 22 + j * 1.9))));
      } else if (info.role === 'sprite') {
        /* v151(#66734): 이펙트 팩 스프라이트 — 텍스처 지연 로드·페이드·궤도/낙하/상승/방사 운동 */
        if (info.waitTex && p.material && !p.material.map) {
          var tx = V.tex(info.tex);
          if (tx) { p.material.map = tx; info.waitTex = false; p.material.needsUpdate = true; }
        }
        var st0 = info.delay || 0;
        var pt = ul.t - st0;
        var plife = info.life != null ? info.life : Math.max(0.12, ul.life - st0);
        var pu = pt <= 0 ? 0 : Math.min(1, pt / plife);
        /* 지연 스프라이트는 visible 은 그대로 두고 불투명도만 0 (테스트·문서 visible 검사와 호환) */
        var denv = pt <= 0 ? 0 : _fadeEnv(pu, 0.08, 0.35);
        if (!info.waitTex && p.material) p.material.opacity = Math.max(0, Math.min(1, info.baseOpacity * env * denv * (0.82 + 0.18 * Math.sin(ul.t * 22 + j * 1.9))));
        if (pt <= 0) continue;
        if (info.fall) {
          var fl = info.fall;
          p.position.set(ul.x + fl.ox + Math.sin(ul.t * 30 + j) * 0.05 * (1 - pu), fl.yTop + (fl.yBot - fl.yTop) * (pu * pu), ul.z + fl.oz);
        } else if (info.orbit) {
          var ob = info.orbit, oa = ob.phase + ob.w * ul.t;
          p.position.set(ul.x + Math.cos(oa) * ob.r, ob.y0 + (ob.y1 - ob.y0) * pu, ul.z + Math.sin(oa) * ob.r);
        } else if (info.radial) {
          var rb = info.radial, rr = rb.r0 + (rb.r1 - rb.r0) * (1 - Math.pow(1 - pu, 2.4));
          p.position.set(ul.x + Math.cos(rb.ang) * rr, info.y != null ? info.y : 1.1, ul.z + Math.sin(rb.ang) * rr);
        } else if (info.rise) {
          p.position.y += info.rise * dt;
        }
        if (info.spin && p.material) p.material.rotation += info.spin * dt;
        var sc = info.baseSize * (1 + (info.grow || 0) * pu);
        if (info.shrink) sc *= Math.max(0.12, 1 - info.shrink * pu);
        p.scale.set(sc * _ulk, sc * _ulk, 1);
      } else if (info.role === 'torus') {
        /* v151: 3D 토러스 홀 — 회전·확장·페이드 (평면 링 아님) */
        p.rotation.x = (info.rx || 0) + ul.t * (info.spinX || 0);
        p.rotation.y = (info.ry || 0) + ul.t * (info.spinY || 0);
        p.rotation.z = (info.rz || 0) + ul.t * (info.spinZ || 0);
        var ts = (info.baseScale || 1) * (0.55 + 0.45 * grow) * (1 + 0.05 * Math.sin(ul.t * 18 + j));
        p.scale.set(ts * _ulk, ts * _ulk, ts * _ulk);
        if (p.material) p.material.opacity = (info.baseOpacity != null ? info.baseOpacity : 0.78) * env;
      } else if (info.role === 'ray') {
        /* v151: 방사형 3D 빛살 그룹 — 회전 + 페이드 */
        p.rotation.y = ul.t * (info.spinY || 0.9);
        var rs = (info.baseScale || 1) * (0.6 + 0.4 * grow);
        p.scale.set(rs * _ulk, 1, rs * _ulk);
        for (var rj = 0; rj < p.children.length; rj++) { var rc = p.children[rj]; if (rc.material) rc.material.opacity = (info.baseOpacity != null ? info.baseOpacity : 0.55) * env; }
      }
    }
    if (uu >= 1) { _disposeUlt(ul); V.ults.splice(i, 1); }
  }
};

V.clear = function (scene) {
  var i;
  for (i = V.shocks.length - 1; i >= 0; i--) if (!scene || V.shocks[i].scene === scene) {
    var sh = V.shocks[i];
    for (var j = 0; j < sh.parts.length; j++) { try { if (sh.parts[j].mesh.parent) sh.parts[j].mesh.parent.remove(sh.parts[j].mesh); sh.parts[j].geo.dispose(); sh.parts[j].mat.dispose(); } catch (e) {} }
    V.shocks.splice(i, 1);
  }
  for (i = V.strikes.length - 1; i >= 0; i--) if (!scene || V.strikes[i].scene === scene) {
    var st = V.strikes[i]; try { if (st.mesh.parent) st.mesh.parent.remove(st.mesh); st.geo.dispose(); st.mat.dispose(); } catch (e) {}
    V.strikes.splice(i, 1);
  }
  for (i = V.shards.length - 1; i >= 0; i--) if (!scene || V.shards[i].scene === scene) { _shardRelease(V.shards[i]); V.shards.splice(i, 1); }
  for (i = V.ults.length - 1; i >= 0; i--) if (!scene || V.ults[i].scene === scene) { _disposeUlt(V.ults[i]); V.ults.splice(i, 1); }
  for (var kk in V.batches) { var b = V.batches[kk]; if (b && (!scene || b.scene === scene)) { b.count = 0; for (var li = 0; li < b.layers.length; li++) { var m = b.layers[li].mesh; if (m) { m.count = 0; m.visible = false; } } } }
  /* v152: LowPolyVFX 풀도 함께 회수 (다른 씬이면 엔진이 스스로 skip) */
  try { var LPc = _lowPoly(); if (LPc && typeof LPc.clear === 'function') LPc.clear(scene); } catch (e) {}
};

V.stats = function () {
  var batches = {};
  for (var k in V.batches) {
    var b = V.batches[k];
    var gtypes = [];
    for (var i = 0; i < b.layers.length; i++) { var g = b.layers[i].mesh && b.layers[i].mesh.geometry; gtypes.push(g ? g.type : 'none'); }
    batches[k] = { mode: b.mode, cap: b.cap, count: b.count, layers: b.layers.length, usingTemplate: !!b.usingTemplate, geom: gtypes };
  }
  var vShells = 0;
  for (var q = 0; q < V.ults.length; q++) vShells += V.ults[q].parts.length;
  return {
    version: 144, shocks: V.shocks.length, strikes: V.strikes.length, shards: V.shards.length, ults: V.ults.length, ultParts: vShells,
    templates: Object.keys(V.templates), templateSrc: JSON.parse(JSON.stringify(V.templateSrc)),
    batches: batches, plays: JSON.parse(JSON.stringify(V.plays)),
    lowpoly: { plays: V.plays.lowpoly || 0, themeMap: JSON.parse(JSON.stringify(ULT_LP_THEME)) },
    recent: { arc: _recent('arc'), lightning: _recent('lightning'), beam: _recent('beam'), shock: _recent('shock'), spark: _recent('spark'), ult: _recent('ult') }
  };
};

/* 테스트·검증용 내부 훅 */
V._buildArcGeo = _buildArcGeo;
V._fallbackWeapon = _fallbackWeapon;
V._lightningPoints = _lightningPoints;
V._canonKey = _canonKey;
V._ultPack = _ultPack;
/* v151: 웹p 전용 Kenney 텍스처 선로드 (브라우저만 · 로드 전 ULT 가 나와도 스프라이트가 로드 후 표시된다) */
try { if (typeof document !== 'undefined' && typeof setTimeout === 'function') setTimeout(function () { for (var ti = 0; ti < _V144_TEX_ALL.length; ti++) V.tex(_V144_TEX_ALL[ti]); }, 1400); } catch (e) {}

})(window.CPL);
