/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 대성당급 거대 던전 (Diablo/Zelda 스케일)
   총 범위 ~170×210m · 12개 연결 방 (28~36m 방 · 11m 회랑 · 19~22m 천장 · r36 보스 대성당) · InstancedMesh 벽/기둥/화로
   방마다 KayKit 스켈레톤 무리 + 보물 상자 + 미니보스 + 보스 수호자 · 전체 방 미니맵 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const W = D.W;
const clamp = D.clamp, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const distSeg = (px, pz, x1, z1, x2, z2) => { const dx = x2 - x1, dz = z2 - z1; const l2 = dx * dx + dz * dz; let t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0; t = clamp(t, 0, 1); return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)); };
const rand2 = (a, b) => a + Math.random() * (b - a);

/* ---------------- 거대 던전 레이아웃: 12개 방 · 15개 회랑 (결정적) ---------------- */
const CORR_HALF = 5.5;              // 회랑 폭 11m
const ROOM_DEFS = [
  { id: 0,  type: 'entry',    x: 0,   z: 76,  r: 15, h: 18 },
  { id: 1,  type: 'hall',     x: -44, z: 58,  r: 16, h: 19 },
  { id: 2,  type: 'hall',     x: 44,  z: 54,  r: 17, h: 19 },
  { id: 3,  type: 'treasure', x: -74, z: 26,  r: 14, h: 18 },
  { id: 4,  type: 'shrine',   x: -8,  z: 30,  r: 16, h: 20 },
  { id: 5,  type: 'hall',     x: 66,  z: 16,  r: 16, h: 19 },
  { id: 6,  type: 'treasure', x: -36, z: -10, r: 14, h: 18 },
  { id: 7,  type: 'miniboss', x: 32,  z: -12, r: 18, h: 20 },
  { id: 8,  type: 'hall',     x: -62, z: -42, r: 16, h: 19 },
  { id: 9,  type: 'treasure', x: 60,  z: -46, r: 15, h: 18 },
  { id: 10, type: 'fountain', x: -4,  z: -52, r: 17, h: 19 },   /* v90: 회복의 샘 방 */
  { id: 11, type: 'boss',     x: 0,   z: -84, r: 36, h: 22 }
];
const ROOM_EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [4, 6], [4, 7], [5, 7], [6, 8], [7, 9], [7, 10], [6, 10], [8, 11], [10, 11], [9, 11]];
const ROOM_KO = { entry: '고대 입구', hall: '기둥 회랑', shrine: '빛의 제단', treasure: '보물 방', miniboss: '정예 대장의 방', boss: '수호자의 대성당', fountain: '회복의 샘' };
const ROOM_COL = { entry: '#b8a888', hall: '#8f9cb8', shrine: '#d8b878', treasure: '#d8b04a', miniboss: '#c0603a', boss: '#8a2f42', fountain: '#3fb6ff' };

function generateDungeon(){
  const rooms = ROOM_DEFS.map(d => ({ id: d.id, type: d.type, ko: ROOM_KO[d.type], x: d.x, z: d.z, r: d.r, h: d.h, visited: false, cleared: false, mobs: [] }));
  const edges = ROOM_EDGES.map(e => ({ a: e[0], b: e[1] }));
  return { rooms, edges };
}

const G = W.dungeon = {
  scene: null, cam: null, fx: null, t: 0, state: 'idle', floor: 1, theme: null,
  camYaw: 0, camPitch: 0.96, camDist: null, camTouched: 0, /* v10.5: 55° 쿼터뷰 궤도 카메라 */
  player: { x: 0, z: 76, hp: 180, maxHp: 180, facing: Math.PI, speed: 0, vx: 0, vz: 0, atkCd: 0 },
  rooms: [], edges: [], roomNow: 0,
  boss: null, chests: [], torches: [], mobs: [], mobPool: null, runRewards: null, bossResult: null, teleRing: null, hitFx: 0, atkFxT: 0,
  mapT: 0, maxHp: 100,
  /* v112: 2페이즈 '분노 폭발' 고대비 예고 원 · 히트스톱 · 층 토스트 타이머(전환/재도전 시 전부 정리) */
  rageWarn: null, lastRageWarn: null, hitstopT: 0, rageRing: null, rageCue: null, _lastFloorToast: null, _floorToastTimer: null,
  /* v151 (#66951·#66963): 승리 연출·클리어 통계·귀환 포탈·쓰러짐·슬로모 · 3D 돌가시/불꽃 스파이크 풀 */
  victory: null, clearStats: null, downInfo: null, portal: null, portalChest: null, slowmoT: 0, returning: null,
  teleCue: null, rockBursts: [], flashFx: [], magicTexDisc: null, magicTexRing: null
};

/* ================================================================ v152(#66917): LowPolyVFX — 각진 로우폴리 3D 메쉬 이펙트
   보스 강타·분노 폭발·함정 발동·보스 격파 순간에 3D 파편/가시/연기/빛기둥을 보태 평면 스프라이트와의 이질감을 없앤다.
   window.LowPolyVFX 미탑재 시 null → 기존 연출 그대로(예외 0). 스폰 직전 attach(scene) 로 현재 던전 씬에 부착. */
function dgLP(){
  try {
    const L = (typeof window !== 'undefined') ? window.LowPolyVFX : null;
    if (!L) return null;
    if (typeof L.burst !== 'function' || typeof L.spikes !== 'function' || typeof L.smoke !== 'function' || typeof L.attach !== 'function') return null;
    return L;
  } catch (e) { return null; }
}
/* 층 테마 6종 → LowPolyVFX 테마 8종 매핑 */
const DG_LP_THEME = { stone: 'earth', desert: 'earth', frost: 'ice', swamp: 'poison', volcano: 'fire', sky: 'arcane' };
function dgLpTheme(){ const k = (G.theme && G.theme.key) || 'stone'; return DG_LP_THEME[k] || 'earth'; }
/* 보스 강타·분노 폭발 — 3D 테마 폭발 + 지면 가시 링 + 연기 */
function dgLpGroundBlast(x, z, radius, kind){
  const LP = dgLP(), sc = G.scene; if (!LP || !sc) return null;
  const r = Math.max(1.2, +radius || 4.6);
  const th = dgLpTheme(), TH = (LP.THEMES && LP.THEMES[th]) || null;
  const cols = (TH && TH.colors) || [0xffc46a, 0xffffff], smk = (TH && TH.smoke) || [0x8a7a66, 0x6a5a4a];
  const big = kind === 'rage';
  LP.attach(sc);
  const b = LP.burst({ x: x, y: 0.2, z: z }, th, { density: big ? 1.7 : 1.25, size: Math.min(2.4, 0.78 + r * 0.13) * (big ? 1.15 : 1), power: big ? 1.3 : 1.12, life: big ? 1.05 : 0.92, groundY: 0 });
  const sp = LP.spikes({ x: x, y: 0, z: z }, { count: big ? 16 : 12, radius: Math.max(1.4, r * 0.72), height: big ? 1.7 : 1.35, width: 1.1, life: big ? 0.8 : 0.72, stagger: 0.14, colors: cols, groundY: 0 });
  const sm = LP.smoke({ x: x, y: 0.3, z: z }, { count: big ? 10 : 8, size: Math.min(1.6, 0.7 + r * 0.09), spread: Math.min(3.2, r * 0.5), power: 1.25, life: 0.85, colors: smk });
  G.lastLp = { where: kind || 'slam', theme: th, x: +(+x).toFixed(1), z: +(+z).toFixed(1), burst: b ? b.total | 0 : 0, spikes: sp | 0, smoke: sm | 0 };
  return G.lastLp;
}

/* ================================================================ v165 — 던전 잔여 2D Sprite·Sakuga 전면 폐지 (3D 로우폴리 + LowPolyVFX)
   ?v=163 실기기 "2d 이펙트 다 걷어 낸다면서ㅠ 게임들 느려" → v164 몬스터 웨이브! 에 이어 던전도
   평면 빌보드(횃불·화로·샘·보스 오라·귀환 포탈 소용돌이·Kenney 플래시)와 Sakuga 2D 스프라이트시트 재생을 전부 3D 로 바꾼다.
   · 횃불·화로 = InstancedMesh 4개(불꽃·글로우 각 1콜 — 빌보드 ~206장 → 4콜) · 나머지 글로우 = 로우폴리 다면체 메시
   · 파편 버스트 = G.fx(3D 퍼사드) → LowPolyVFX.sparks/smoke · 프레임 예산 고 5 / 저 3 · 저사양 50% 캡
   · Sakuga → 3D 초승달 리본(slashRibbon)·3D 파편·V144VFX.shockwave. LowPolyVFX 미탑재 시에만 기존 D.Sakuga 폴백(안전 강등 계약) */
const DG_FX3D_BUDGET_HIGH = 5, DG_FX3D_BUDGET_LOW = 3;
const DG_SAK3D_COL = { impact_amber: 0xffd45e, azure_steel: 0x9fe8ff, crimson_fury: 0xff6a4a, void_violet: 0xc78bff, stone_dust: 0xd8c2a0 };
const DG_SLASH_KINDS = { slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1 };
function dgLowFx(){ try { return (W.quality === 'low' || W.quality === 'ultra') || W.lowFps === true || (W.particleScale != null && W.particleScale <= 0.5) || (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42); } catch (e) { return false; } }
function dgLpBurst3D(x, y, z, color, k, force){
  try {
    const LP = dgLP(), sc = G.scene; if (!LP || !sc) return 0;
    let n = Math.max(1, Math.min(10, Math.round(+k || 3)));
    if (!force) {
      const cap = dgLowFx() ? DG_FX3D_BUDGET_LOW : DG_FX3D_BUDGET_HIGH;
      if ((G._lpFrameN || 0) >= cap) return 0;
      G._lpFrameN = (G._lpFrameN || 0) + 1;
      if (dgLowFx()) n = Math.max(1, Math.round(n * 0.5));   /* 저사양 50% 캡 */
    }
    LP.attach(sc);
    const c = color != null ? color : 0xffe08a;
    let made = LP.sparks({ x: +x || 0, y: y != null ? +y : 1.0, z: +z || 0 }, { colors: [c, 0xffffff], count: n, size: 0.75, speed: 1.2, life: 0.9 });
    if (n >= 6) { try { made += LP.smoke({ x: +x || 0, y: (y != null ? +y : 1.0) + 0.2, z: +z || 0 }, { colors: [0x8f8fa2, 0xd8d2c6], count: 2, size: 0.5, life: 0.8 }); } catch (e) {} }
    return made || 0;
  } catch (e) { return 0; }
}
/* 스프라이트 풀(W.createFX) 퍼사드 — burst/ring/lure 전부 3D 로만 나가고 Sprite 는 한 장도 만들지 않는다. */
function dgMakeFx3D(base){
  const fx = {
    isFx3D: true,
    burst(x, y, z, o){
      o = o || {};
      const col = o.color != null ? o.color : 0xffe08a;
      return dgLpBurst3D(x, y, z, col, Math.max(1, Math.round((o.count || 4) * 0.6)), !!o.force);
    },
    ring(x, z, o){
      o = o || {};
      const col = o.color != null ? o.color : 0xffe08a; const r1 = Math.max(0.6, +o.r1 || 2.0); const life = o.life || 0.45;
      try {
        const V = D.V143VFX;
        if (V && V.impact && r1 >= 2.8 && life <= 0.72 && r1 < 8.2) {
          if (V.impact(G.scene, 'crack', x, z, { color: col, r: Math.min(2.2, 0.9 + r1 * 0.24), life: 1.2 + life * 1.6, debris: 6 })) return;
        }
      } catch (e) {}
      if (r1 >= 2.2 && (G._shockFrameN || 0) < 2) {
        try {
          const V14 = D.V144VFX;
          if (V14 && V14.shockwave && G.scene) {
            G._shockFrameN = (G._shockFrameN || 0) + 1;
            if (V14.shockwave(G.scene, x, z, { color: col, r0: +o.r0 || 0.2, r1: r1, life: life, opacity: o.opacity != null ? o.opacity : 0.95, y: 0.55 })) return dgLpBurst3D(x, 0.45, z, col, 3, false);
          }
        } catch (e) {}
      }
      return dgLpBurst3D(x, 0.45, z, col, Math.max(1, Math.round((3 + r1 * 2.4) * 0.6)), false);
    },
    lure(x, y, z, tx, ty, tz, o){ o = o || {}; return dgLpBurst3D(x, y, z, o.color != null ? o.color : 0x7fd8ff, 2, false); },
    update(dt){ G._lpFrameN = 0; G._shockFrameN = 0; if (base && base.update) base.update(dt); }
  };
  return fx;
}
/* Sakuga 2D 플립북 → 3D LowPolyVFX(초승달 리본·파편·충격파). 처리했으면 true, LowPolyVFX 미탑재 시 false(호출부가 D.Sakuga 폴백) */
function dgSak3D(scene, effect, o){
  try {
    const LP = dgLP(); if (!LP || !scene) return false;
    o = o || {}; const x = o.x || 0, y = o.y != null ? o.y : 1.0, z = o.z || 0;
    const col = DG_SAK3D_COL[o.pal] != null ? DG_SAK3D_COL[o.pal] : 0xffd45e;
    const size = Math.max(0.4, +o.size || 2.4);
    if (DG_SLASH_KINDS[effect]) {
      LP.attach(scene);
      const dir = o.dir != null ? +o.dir : ((o.rot != null ? +o.rot : 0) + (o.flip ? Math.PI : 0));
      LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir, { radius: Math.max(0.5, Math.min(4.5, size * 0.42)), width: Math.max(0.25, Math.min(1.2, size * 0.16)), arc: effect === 'slash_spin' ? 4.6 : 2.2, life: effect === 'slash_spin' ? 0.34 : 0.24, color: col, color2: 0xffffff, opacity: 0.95, spin: o.spin || 0 });
      return true;
    }
    if (effect === 'hit_spark_light' || effect === 'hit_spark_heavy' || effect === 'critical_hit' || effect === 'impact_splash') {
      const force = effect === 'critical_hit' || effect === 'hit_spark_heavy';
      dgLpBurst3D(x, y, z, col, effect === 'impact_splash' ? 3 : (force ? 5 : 2), force);
      return true;
    }
    if (effect === 'ground_slam' || effect === 'ko_finisher') {
      try { const V = D.V144VFX; if (V && V.shockwave) V.shockwave(scene, x, z, { color: col, r0: 0.3, r1: Math.max(2.4, Math.min(6.5, size * 0.55)), life: 0.45, opacity: 0.9, y: 0.55 }); } catch (e1) {}
      dgLpBurst3D(x, Math.max(0.5, y * 0.4), z, col, effect === 'ko_finisher' ? 8 : 6, true);
      return true;
    }
    if (effect === 'charge_aura') { dgLpBurst3D(x, y, z, col, 4, false); return true; }
    dgLpBurst3D(x, y, z, col, 2, false);
    return true;
  } catch (e) { return false; }
}
/* v168: D.Sakuga 폴백 삭제 — 2D 스프라이트 0. LowPolyVFX 미탑재면 아무것도 그리지 않는다(no-op). */
function dgSak(scene, effect, o){
  if (dgSak3D(scene, effect, o)) return { played: 1, v165: '3d' };
  return null;
}
function dgSakHit(scene, x, y, z, o){
  o = o || {}; o.x = x; o.y = y; o.z = z;
  if (dgSak3D(scene, o.heavy ? 'hit_spark_heavy' : (o.crit ? 'critical_hit' : 'hit_spark_light'), o)) return true;
  return false;
}
function dgDropAura(h){
  if (!h) return; if (h && h.v165 === '3d') return;
  try { if (D.Sakuga && D.Sakuga.remove) D.Sakuga.remove(h); } catch (e) {}
}
/* 킬·타격 SFX/진동 스로틀 (v164 몬스터 웨이브! 70ms·140ms 기준) */
const _dgThr = {};
function dgThrottle(kind, ms){ const n = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (n - (_dgThr[kind] || 0) < ms) return false; _dgThr[kind] = n; return true; }
/* 인스턴스 행렬 쓰기 — 힙 할당 0 (임시 벡터·쿼터니언·행렬 재사용) */
let _dgT3 = null, _dgQ3 = null, _dgS3 = null, _dgM4 = null;
function dgInstSet(im, i, x, y, z, s){
  if (!im) return;
  if (!_dgT3) { _dgT3 = new THREE.Vector3(); _dgQ3 = new THREE.Quaternion(); _dgS3 = new THREE.Vector3(); _dgM4 = new THREE.Matrix4(); }
  _dgT3.set(x, y, z); _dgS3.set(s, s, s); _dgM4.compose(_dgT3, _dgQ3.identity(), _dgS3); im.setMatrixAt(i, _dgM4);
}

/* ================================================================ v151: Kenney 마법진 텍스처 데칼 (44106·44112·44110)
   평면 민무늬 원판·RingGeometry 를 대체하는 회전 마법진 — 캔버스에 룬 링·켄니 파티클(magic_01/circle_03)을 합성해 붉은 톤으로 물들인다. */
function dgMagicCircleTex(kind){
  try {
    const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext && c.getContext('2d');
    if (!x) return null;
    const tc = document.createElement('canvas'); tc.width = tc.height = S; const g = tc.getContext('2d'); if (!g) return null;
    const cx = S / 2, cy = S / 2, R = S * 0.47, inner = kind === 'ring' ? 0.36 : 0;
    const paint = function(imgs){
      g.clearRect(0, 0, S, S);
      if (inner > 0) { g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.arc(cx, cy, R * inner, 0, TAU, true); g.closePath(); g.clip(); }
      /* 은은한 바탕 광 */
      let gr = g.createRadialGradient(cx, cy, R * 0.08, cx, cy, R); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.68, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,.03)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      /* Kenney magic_01 — 소환진 오망성 (중앙) */
      const k1 = imgs && imgs.magic;
      if (k1 && (k1.width || k1.videoWidth)) { try { const ks = R * 1.72; g.save(); g.globalAlpha = 0.95; g.drawImage(k1, cx - ks / 2, cy - ks / 2, ks, ks); g.restore(); } catch (e) {} }
      /* Kenney circle_03 — 발광 이중 링 */
      const k2 = imgs && imgs.circle;
      if (k2 && (k2.width || k2.videoWidth)) { try { const ks2 = R * 2.08; g.save(); g.globalAlpha = 0.9; g.drawImage(k2, cx - ks2 / 2, cy - ks2 / 2, ks2, ks2); g.restore(); } catch (e) {} }
      /* 룬 이중 원 · 눈금 · 문양 */
      g.strokeStyle = 'rgba(255,255,255,.98)'; g.lineWidth = 3.4; g.beginPath(); g.arc(cx, cy, R - 3, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.82)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R - 12, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.78)'; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy, R * 0.62, 0, TAU); g.stroke();
      g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.92)';
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; const r0 = R - 24, r1 = R - 13; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU + 0.2; const rr = R * 0.76; const gx = cx + Math.cos(a) * rr, gy = cy + Math.sin(a) * rr;
        g.save(); g.translate(gx, gy); g.rotate(a + Math.PI / 2); g.lineWidth = 2.0; g.strokeStyle = 'rgba(255,255,255,.96)';
        g.beginPath(); g.moveTo(-5, -6); g.lineTo(0, 6); g.lineTo(5, -4); g.moveTo(0, 6); g.lineTo(0, 10); g.stroke(); g.restore();
      }
      if (inner > 0) g.restore();
      /* 붉은 톤 합성 */
      x.clearRect(0, 0, S, S); x.globalCompositeOperation = 'source-over';
      x.fillStyle = kind === 'ring' ? '#ff5a3a' : '#ff4b2e'; x.fillRect(0, 0, S, S);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(tc, 0, 0); x.globalCompositeOperation = 'source-over';
      tex.needsUpdate = true;
    };
    const imgs = { magic: null, circle: null };
    const tex = new THREE.CanvasTexture(c); try { tex.encoding = THREE.sRGBEncoding; if (THREE.LinearFilter) tex.minFilter = THREE.LinearFilter; } catch (e) {}
    paint(imgs);
    try {
      const ld = new THREE.TextureLoader();
      ld.load('assets/vfx/kenney/magic_01.webp', function(t){ imgs.magic = (t && t.image) || t; paint(imgs); }, undefined, function(){});
      ld.load('assets/vfx/kenney/circle_03.webp', function(t){ imgs.circle = (t && t.image) || t; paint(imgs); }, undefined, function(){});
    } catch (e) {}
    return tex;
  } catch (e) { return null; }
}

G.roomAt = function(x, z){
  // v9.5: 겹치는 구역에서는 '가장 깊이 들어간' 방을 고른다 (10번 회랑-보스 대성당 경계에서 보스 방이 제대로 인식)
  let best = null, bestScore = 1e9;
  for (const r of G.rooms) { const d = Math.hypot(x - r.x, z - r.z); if (d < r.r + 0.4) { const sc = d - r.r; if (sc < bestScore) { bestScore = sc; best = r; } } }
  return best;
};
G.canWalk = function(x, z){
  for (const r of G.rooms) if (Math.hypot(x - r.x, z - r.z) < r.r - 0.6) return true;
  for (const e of G.edges) { const a = G.rooms[e.a], b = G.rooms[e.b]; if (distSeg(x, z, a.x, a.z, b.x, b.z) < CORR_HALF - 0.45) return true; }
  return false;
};
/* v10.5 (#44254): 던전 360° 시점 드래그(pitch 45~66° 클램프, 기본 55° 쿼터뷰) · 핀치/휠 줌(8~24m, 방 벽 안쪽 클램프) */
W.dungeonOrbit = function(dx, dy, sens){ const k = (sens || 1); G.camYaw -= dx * 0.0065 * k; G.camPitch = clamp((G.camPitch == null ? 0.96 : G.camPitch) + dy * 0.0042 * k, 0.78, 1.15); G.camTouched = 2.2; return W.dungeonCamInfo(); };
W.dungeonZoom = function(ratio){ G.camDist = clamp((G.camDist || 15.5) * ratio, 8, 24); G.camTouched = 2.0; return G.camDist; };
W.dungeonSetCam = function(o){ if (!o) return W.dungeonCamInfo(); if (o.yaw != null) G.camYaw = o.yaw; if (o.pitch != null) G.camPitch = clamp(o.pitch, 0.78, 1.15); if (o.dist != null) G.camDist = clamp(o.dist, 8, 24); G.camTouched = 2.5; return W.dungeonCamInfo(); };
W.dungeonCamInfo = function(){ return { yaw: +(G.camYaw || 0).toFixed(3), pitchDeg: +((G.camPitch == null ? 0.96 : G.camPitch) * 180 / Math.PI).toFixed(1), dist: +(G.camDist || 15.5).toFixed(2), pos: G.cam ? G.cam.position.toArray().map(v => +v.toFixed(2)) : null, clamped: !!G._camClamped }; };
W.dungeonResetCam = function(){ G.camYaw = 0; G.camPitch = 0.96; G.camDist = null; G.camTouched = 0; };


/* ================================================================ v84: 던전 6바이옴 테마 (층마다 순환) */
const DG_THEMES = [
  { key: 'stone',   ko: '고대 석실',      badge: '#8fa6c8', bg: 0x0a0c11, fog: 0x0d1017, fogN: 26, fogF: 140, hemiSky: 0x9fb2d6, hemiGnd: 0x14171e, hemiI: 0.44, amb: 0x515c72, ambI: 0.20, sunCol: 0xbcccff, sunI: 0.26, abyss: 0x05060a, floor: 0xbfc7d8, cor: 0xaab2c4, corTrim: 0x2d323c, wall: 0x2e323c, fade: 0x4a5060, pillar: 0x3a3f4a, pillarFade: 0x6a708a, cap: 0x4a505c, ring: 0x9a8a6a, warm: 0xffc98a, warmO: 0.42, flame: 0xff9a3a, glow: 0xffa64a, bowlEm: 0x4a2a0a, playerLight: 0xffbe6e, playerI: 2.1, bossLight: 0xff6a3c, bossI: 2.0, gate: 0x20163a, gateEm: 0x5a1a7a, rune: 0xff6a5a, crystal: 0xffc04a },
  { key: 'desert',  ko: '황금 사막 신전', badge: '#f0b24a', bg: 0x1a1108, fog: 0x3a2a14, fogN: 28, fogF: 150, hemiSky: 0xffd894, hemiGnd: 0x2a1a08, hemiI: 0.52, amb: 0x8a6a3a, ambI: 0.26, sunCol: 0xffe0a0, sunI: 0.44, abyss: 0x0a0703, floor: 0xf2c87a, cor: 0xd8a860, corTrim: 0x4a3520, wall: 0x6a4a26, fade: 0x8a6a40, pillar: 0x7a5a30, pillarFade: 0xa08050, cap: 0x8a6a3a, ring: 0xffd45e, warm: 0xffd08a, warmO: 0.50, flame: 0xffb04a, glow: 0xffc060, bowlEm: 0x6a4a0a, playerLight: 0xffd27a, playerI: 2.4, bossLight: 0xff8a3c, bossI: 2.2, gate: 0x4a3410, gateEm: 0xc88a1a, rune: 0xffd45e, crystal: 0xffe066 },
  { key: 'frost',   ko: '서리 빙하 동굴', badge: '#7fd0f0', bg: 0x08121c, fog: 0x122838, fogN: 24, fogF: 130, hemiSky: 0xbfe8ff, hemiGnd: 0x102030, hemiI: 0.55, amb: 0x4a6a8a, ambI: 0.28, sunCol: 0xcfeaff, sunI: 0.42, abyss: 0x03080e, floor: 0xa8dcf2, cor: 0x8cc4e0, corTrim: 0x25425a, wall: 0x3a5a78, fade: 0x6a92b0, pillar: 0x4a6e8a, pillarFade: 0x7ab0cc, cap: 0x5a82a0, ring: 0x9fe8ff, warm: 0x9fd8ff, warmO: 0.36, flame: 0x8fe0ff, glow: 0x7fd4ff, bowlEm: 0x0a3a5a, playerLight: 0x9fe0ff, playerI: 2.3, bossLight: 0x5ac0ff, bossI: 2.4, gate: 0x122a44, gateEm: 0x2a7ab0, rune: 0x7fe0ff, crystal: 0xbfefff },
  { key: 'swamp',   ko: '독안개 늪',      badge: '#8fd070', bg: 0x0a140c, fog: 0x1c3320, fogN: 16, fogF: 95,  hemiSky: 0xa8e090, hemiGnd: 0x14200c, hemiI: 0.46, amb: 0x4a7a3a, ambI: 0.26, sunCol: 0xd0ffb0, sunI: 0.30, abyss: 0x040a04, floor: 0x8fae78, cor: 0x7a9a66, corTrim: 0x2a3a1e, wall: 0x3a4a2c, fade: 0x60804a, pillar: 0x44583a, pillarFade: 0x7aa060, cap: 0x52683e, ring: 0xb8ff7a, warm: 0xb0ff7a, warmO: 0.40, flame: 0xa0ff6a, glow: 0x86ff5a, bowlEm: 0x1a4a0a, playerLight: 0xb8ff8a, playerI: 2.1, bossLight: 0x7aff4a, bossI: 2.2, gate: 0x1a2a12, gateEm: 0x3a7a1a, rune: 0x9cff5a, crystal: 0xc8ff8a },
  { key: 'volcano', ko: '화산 용암굴',    badge: '#ff7a4a', bg: 0x140605, fog: 0x32100a, fogN: 22, fogF: 120, hemiSky: 0xff9a6a, hemiGnd: 0x200806, hemiI: 0.42, amb: 0x7a2a1a, ambI: 0.24, sunCol: 0xffb080, sunI: 0.36, abyss: 0x0a0202, floor: 0xc47a5a, cor: 0x9a523a, corTrim: 0x3a1a12, wall: 0x4a2620, fade: 0x7a4436, pillar: 0x3e2420, pillarFade: 0x8a5a48, cap: 0x4c2c26, ring: 0xff8a4a, warm: 0xff8a4a, warmO: 0.58, flame: 0xff7a2a, glow: 0xff5a1e, bowlEm: 0x7a1a00, playerLight: 0xff9a4a, playerI: 2.5, bossLight: 0xff4a1a, bossI: 2.8, gate: 0x2a0c0c, gateEm: 0xa02a0a, rune: 0xff6a3a, crystal: 0xff7a3a },
  { key: 'sky',     ko: '하늘섬 유적',    badge: '#9fa8ff', bg: 0x141a33, fog: 0x2a3660, fogN: 34, fogF: 180, hemiSky: 0xd8e4ff, hemiGnd: 0x2a3350, hemiI: 0.62, amb: 0x6a7ab8, ambI: 0.30, sunCol: 0xffffff, sunI: 0.50, abyss: 0x0a0e20, floor: 0xc8c8f2, cor: 0xb0b4e4, corTrim: 0x3a3e6a, wall: 0x4a4e7a, fade: 0x8088c0, pillar: 0x565a8a, pillarFade: 0x9aa2e0, cap: 0x666ca0, ring: 0xd0b8ff, warm: 0xc0c8ff, warmO: 0.42, flame: 0xd8b0ff, glow: 0xb090ff, bowlEm: 0x3a2a7a, playerLight: 0xcfd8ff, playerI: 2.2, bossLight: 0x9a7aff, bossI: 2.4, gate: 0x2a2a5a, gateEm: 0x6a5ad0, rune: 0xb090ff, crystal: 0xd0c0ff }
];
function dgThemeFor(floor){ const i = ((Math.max(1, Math.round(floor || 1)) - 1) % DG_THEMES.length + DG_THEMES.length) % DG_THEMES.length; return DG_THEMES[i]; }
function dgFloorMul(){ return 1 + (Math.max(1, G.floor || 1) - 1) * 0.26; }
W.dungeonThemeFor = dgThemeFor;
/* v127: 층 전환 1줄 라벨 — 토스트·HUD 공용 (중복 배너 제거) */
W.dungeonFloorLabel = function(floor){
  const fl = Math.max(1, Math.round(Number(floor) || 1)); const th = dgThemeFor(fl);
  return { floor: fl, theme: th.ko, themeKey: th.key, label: fl + '층' + (th && th.ko ? ' · ' + th.ko : '') };
};
/* v127: 던전 보상 요약 — 화면에는 핵심 수치 1~2줄만 (보물 상자 · 층 클리어 공용 순수 함수) */
W.dungeonRewardSummary = function(kind, data){
  data = data || {}; const parts = [];
  const add = (label, v) => { const n = Number(v) || 0; if (n > 0) parts.push(label + ' +' + n); };
  if (kind === 'chest') {
    add('코인', data.coins); add('진화 사탕', data.treats);
    if (data.equip) parts.push(String(data.equip));
    return (parts.length ? '보물 상자 · ' : '') + parts.join(' · ');
  }
  if (kind === 'clear') {
    add('코인', data.coins); add('진화 사탕', data.treats); add('황금 진화 사탕', data.evoGold);
    return parts.join(' · ');
  }
  return '';
};
W.dungeonApplyTheme = function(floor){
  const G2 = G; const th = dgThemeFor(floor); G2.floor = Math.max(1, Math.round(floor || 1)); G2.theme = th;
  const sc = G2.scene; if (!sc) return th;
  try {
    if (sc.background && sc.background.setHex) sc.background.setHex(th.bg);
    if (sc.fog) { sc.fog.color.setHex(th.fog); sc.fog.near = th.fogN; sc.fog.far = th.fogF; }
  } catch (e) {}
  try {
    if (G2.hemi) { G2.hemi.color.setHex(th.hemiSky); G2.hemi.groundColor.setHex(th.hemiGnd); G2.hemi.intensity = th.hemiI; }
    if (G2.amb) { G2.amb.color.setHex(th.amb); G2.amb.intensity = th.ambI; }
    if (G2.sun) { G2.sun.color.setHex(th.sunCol); G2.sun.intensity = th.sunI; }
    if (G2.abyssMat) G2.abyssMat.color.setHex(th.abyss);
    if (G2.floorMats) G2.floorMats.forEach(m => { if (m && m.color) m.color.setHex(th.floor); });
    if (G2.corMats) G2.corMats.forEach(m => { if (m && m.color) m.color.setHex(th.cor); });
    if (G2.corTrimMat) G2.corTrimMat.color.setHex(th.corTrim);
    if (G2.wallMat) G2.wallMat.color.setHex(th.wall);
    if (G2.wallFadeMat) G2.wallFadeMat.color.setHex(th.fade);
    if (G2.pillarMat) G2.pillarMat.color.setHex(th.pillar);
    if (G2.pillarFadeMat) G2.pillarFadeMat.color.setHex(th.pillarFade);
    if (G2.capMat) G2.capMat.color.setHex(th.cap);
    if (G2.floorRings) G2.floorRings.forEach(r => { r.mat.color.setHex(r.type === 'boss' ? th.rune : r.type === 'miniboss' ? th.flame : th.ring); });
    if (G2.warmGlow) { G2.warmGlow.material.color.setHex(th.warm); G2.warmGlow.material.opacity = th.warmO; }
    if (G2.torchFlameIM) G2.torchFlameIM.material.color.setHex(th.flame);
    if (G2.torchGlowIM) G2.torchGlowIM.material.color.setHex(th.glow);
    if (G2.brazierFlameIM) G2.brazierFlameIM.material.color.setHex(th.flame);
    if (G2.brazierGlowIM) G2.brazierGlowIM.material.color.setHex(th.glow);
    if (G2.bowlMat && G2.bowlMat.emissive) G2.bowlMat.emissive.setHex(th.bowlEm);
    if (G2.playerLight) { G2.playerLight.color.setHex(th.playerLight); G2.playerLight.intensity = th.playerI; }
    if (G2.bossLight) { G2.bossLight.color.setHex(th.bossLight); G2.bossLight.intensity = th.bossI; }
    if (G2.bossGateMat) { G2.bossGateMat.color.setHex(th.gate); if (G2.bossGateMat.emissive) G2.bossGateMat.emissive.setHex(th.gateEm); }
    if (G2.bossRune) G2.bossRune.material.color.setHex(th.rune);
    G2.rooms.forEach(r => { if (r.crystal && r.crystal.material) { r.crystal.material.emissive.setHex(th.crystal); r.crystal.material.color.setHex(th.crystal); } });
  } catch (e) {}
  return th;
};

/* ---------------- 씬 빌드 ---------------- */
W.buildDungeonScene = function(){
  if (G.scene) return G.scene;
  const layout = generateDungeon();
  G.rooms = layout.rooms; G.edges = layout.edges; G.layoutMeta = { mstCount: 11, loopCount: 4 };
  const sc = new THREE.Scene(); G.scene = sc;
  sc.background = new THREE.Color(0x0a0c11); /* v9.6: 무드 있는 다크 슬레이트 던전 */
  sc.fog = new THREE.Fog(0x0d1017, 26, 140);
  // v9.5: 던전은 환경맵 미사용(밝은 하늘 반사로 씻겨 보이는 것 방지) — 조명은 아래 포인트/헤미만
  // 밝고 풍성한 조명 (거대한 공간이 비지 않도록) — v84: 6바이옴 테마가 실시간 교체
  G.hemi = new THREE.HemisphereLight(0x9fb2d6, 0x14171e, 0.44); sc.add(G.hemi);
  G.amb = new THREE.AmbientLight(0x515c72, 0.20); sc.add(G.amb);
  const sun = G.sun = new THREE.DirectionalLight(0xbcccff, 0.26); sun.position.set(12, 40, 18); sc.add(sun);
  const pl = new THREE.PointLight(0xffbe6e, 2.1, 36, 1.6); sc.add(pl); G.playerLight = pl;
  const bossLight = new THREE.PointLight(0xff6a3c, 2.0, 110, 1.2); const br = G.rooms[11]; bossLight.position.set(br.x, 14, br.z); sc.add(bossLight); G.bossLight = bossLight;
  const cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 260); G.cam = cam;

  /* 바닥 베이스 (심연) */
  const abyss = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshBasicMaterial({ color: 0x05060a })); abyss.rotation.x = -Math.PI / 2; abyss.position.set(0, -0.8, -10); sc.add(abyss); G.abyssMat = abyss.material;

  /* v9.8: 사전 제작 이끼 낀 석재 바닥 텍스처 (assets/dungeon-floor-stone.png) — 밋밋한 보라 바닥 교체
     v9.9: 회랑 바닥이 방 원 안을 가로질러 밝은 흰 십자 띠가 되던 문제 수정 — 텍스처 1장 공유 + 지오메트리 UV 배율(scaleUV),
           회랑 리본은 방 경계~방 경계까지만 깔고, 밝은 흰/보라 발광 링은 따뜻한 횃불빛 바닥 글로우로 교체 */
  let stoneTex0 = null;
  try { stoneTex0 = new THREE.TextureLoader().load('assets/dungeon-floor-stone.png'); stoneTex0.wrapS = stoneTex0.wrapT = THREE.RepeatWrapping; stoneTex0.encoding = THREE.sRGBEncoding; stoneTex0.anisotropy = 4; } catch (e) { stoneTex0 = null; }
  G.floorTex = stoneTex0;
  const scaleUV = (geo, ru, rv) => { try { const uv = geo.attributes && geo.attributes.uv; if (!uv) return geo; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); uv.needsUpdate = true; } catch (e) {} return geo; };
  const stoneMatFor = (tint) => stoneTex0 ? new THREE.MeshStandardMaterial({ map: stoneTex0, color: tint, roughness: 0.88, envMapIntensity: 0.3 }) : null;
  /* 따뜻한 횃불빛 바닥 글로우 텍스처 (radial) */
  const warmTex = (() => { try { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(0.38, 'rgba(255,168,86,0.62)'); g.addColorStop(0.72, 'rgba(255,130,50,0.2)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; } catch (e) { return null; } })();
  G.warmTex = warmTex;
  const glowPoolList = [];
  /* 방 바닥 (원형, 타입별 색) — 잉크빛의 아주 은은한 룬 링 1개만 */
  G.floorMats = []; G.floorRings = []; G.corMats = [];
  G.rooms.forEach(r => {
    const col = new THREE.Color(ROOM_COL[r.type]).multiplyScalar(0.16).lerp(new THREE.Color(0x2a303c), 0.62);
    const uvRep = Math.max(2, Math.round(r.r * 0.42));
    const stoneMat = stoneMatFor(new THREE.Color(0xbfc7d8).lerp(new THREE.Color(ROOM_COL[r.type]), 0.14));
    const flGeo = scaleUV(new THREE.CircleGeometry(r.r, Math.max(40, Math.round(r.r * 2.2))), uvRep, uvRep);
    const fl = new THREE.Mesh(flGeo, stoneMat || new THREE.MeshStandardMaterial({ color: col, roughness: 0.86, envMapIntensity: 0.3 })); fl.rotation.x = -Math.PI / 2; fl.position.set(r.x, 0.02, r.z); fl.receiveShadow = false; sc.add(fl); G.floorMats.push(fl.material);
    const rl = new THREE.Mesh(new THREE.RingGeometry(r.r * 0.648, r.r * 0.662, 56), new THREE.MeshBasicMaterial({ color: r.type === 'boss' ? 0xff8a66 : r.type === 'miniboss' ? 0xffb46a : 0x9a8a6a, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false })); rl.rotation.x = -Math.PI / 2; rl.position.set(r.x, 0.042, r.z); sc.add(rl); G.floorRings.push({ mat: rl.material, type: r.type });
    // 방 중앙 은은한 횃불빛 풀 (따뜻한 주황 · additive)
    if (warmTex) glowPoolList.push({ x: r.x, z: r.z, s: r.r * 1.45, o: 0.34 });
  });
  /* 회랑 바닥 리본 (11m 폭) — 방 원 안은 잘라내고 방 경계~방 경계까지만 깐다 */
  const corMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.92, envMapIntensity: 0.15 });
  const corTrim = new THREE.MeshStandardMaterial({ color: 0x2d323c, roughness: 0.9 }); G.corTrimMat = corTrim; G.corMat = corMat;
  G.edges.forEach(e => {
    const a = G.rooms[e.a], b = G.rooms[e.b]; const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1; const ux = dx / len, uz = dz / len;
    const t0 = Math.min(len * 0.5, a.r * 0.9), t1 = len - Math.min(len * 0.5, b.r * 0.9); const segLen = t1 - t0; if (segLen < 1.0) return;
    const mx = a.x + ux * (t0 + t1) / 2, mz = a.z + uz * (t0 + t1) / 2; const angZ = -Math.atan2(dz, dx);
    const corGeo = scaleUV(new THREE.PlaneGeometry(segLen, CORR_HALF * 2), Math.max(1, segLen / 5), (CORR_HALF * 2) / 5);
    const corStone = stoneMatFor(new THREE.Color(0xaab2c4));
    const m = new THREE.Mesh(corGeo, corStone || corMat); m.rotation.x = -Math.PI / 2; m.rotation.z = angZ; m.position.set(mx, 0.015, mz); sc.add(m); if (m.material && m.material.color) G.corMats.push(m.material);
    for (const s of [-1, 1]) { const t2 = new THREE.Mesh(new THREE.PlaneGeometry(segLen, 1.0), corTrim); t2.rotation.x = -Math.PI / 2; t2.rotation.z = angZ; const nx = -dz / len, nz = dx / len; t2.position.set(mx + nx * s * (CORR_HALF - 0.5), 0.018, mz + nz * s * (CORR_HALF - 0.5)); sc.add(t2); }
  });

  /* 벽 InstancedMesh: 방 둘레(회랑 입구 갭 제외) + 회랑 양옆 — 높이 18~22m */
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x2e323c, roughness: 0.92, envMapIntensity: 0.15, flatShading: true }); G.wallMat = wallMat;
  const wallGeo = new THREE.BoxGeometry(3.4, 1, 1.5); wallGeo.translate(0, 0.5, 0);
  const wallList = [];
  G.rooms.forEach(r => {
    const gaps = [];
    G.edges.forEach(e => { if (e.a !== r.id && e.b !== r.id) return; const o = G.rooms[e.a === r.id ? e.b : e.a]; gaps.push({ a: Math.atan2(o.x - r.x, o.z - r.z), w: Math.asin(clamp((CORR_HALF + 0.6) / r.r, 0.05, 0.92)) }); });
    const n = Math.round(r.r * TAU / 3.3);
    for (let k = 0; k < n; k++) {
      const ang = k / n * TAU; let inGap = false;
      for (const g of gaps) { const d = Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))); if (d < g.w) { inGap = true; break; } }
      if (inGap) continue;
      wallList.push({ x: r.x + Math.sin(ang) * (r.r + 0.3), z: r.z + Math.cos(ang) * (r.r + 0.3), ry: ang, h: r.h });
    }
  });
  G.edges.forEach(e => {
    const a = G.rooms[e.a], b = G.rooms[e.b]; const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); const nx = -dz / len, nz = dx / len; const ang = Math.atan2(dx, dz);
    const steps = Math.max(2, Math.floor(len / 3.3)); const hh = Math.max(a.h, b.h);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps; const px = a.x + dx * t, pz = a.z + dz * t;
      if (G.rooms.some(r => Math.hypot(px - r.x, pz - r.z) < r.r - 1.0)) continue;
      for (const s of [-1, 1]) wallList.push({ x: px + nx * s * (CORR_HALF + 0.75), z: pz + nz * s * (CORR_HALF + 0.75), ry: ang, h: hh });
    }
  });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, wallList.length);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler();
  wallList.forEach((w, i) => { p4.set(w.x, 0, w.z); e4.set(0, w.ry, 0); q4.setFromEuler(e4); s4.set(1, w.h, 1); m4.compose(p4, q4, s4); walls.setMatrixAt(i, m4); });
  walls.instanceMatrix.needsUpdate = true; sc.add(walls); G.walls = walls;
  /* v10.0: 카메라↔히어로 벽 가림 페이드(0.20) — 가리고 있는 벽 인스턴스는 숨기고 반투명 미러 메시로 대체 */
  G.wallList = wallList; G.wallBaseM = wallList.map(w => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, w.ry, 0), p = new THREE.Vector3(w.x, 0, w.z), s = new THREE.Vector3(1, w.h, 1); q.setFromEuler(e); m.compose(p, q, s); return m; });
  G.wallZeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  G.wallFadeMat = new THREE.MeshStandardMaterial({ color: 0x4a5060, roughness: 0.9, transparent: true, opacity: 0.2, depthWrite: false, flatShading: true });
  G.wallFadePool = []; for (let i = 0; i < 10; i++) { const fm = new THREE.Mesh(wallGeo, G.wallFadeMat); fm.visible = false; fm.frustumCulled = false; sc.add(fm); G.wallFadePool.push(fm); }
  G.wallFadedIdx = []; G._wallFadeT = 0;

  /* 거대 기둥 InstancedMesh (천장까지 닿는 석주) */
  const pillarList = [];
  G.rooms.forEach(r => {
    const addRing = (n, rf, ph) => { for (let k = 0; k < n; k++) { const a = k / n * TAU + ph; pillarList.push({ x: r.x + Math.cos(a) * r.r * rf, z: r.z + Math.sin(a) * r.r * rf, h: r.h - 1.2 }); } };
    if (r.type === 'boss') { addRing(6, 0.34, 0.2); addRing(12, 0.84, 0.36); }
    else if (r.type === 'hall') addRing(8, 0.66, 0.3);
    else if (r.type === 'miniboss') addRing(6, 0.66, 0.3);
    else if (r.type === 'shrine') addRing(4, 0.62, Math.PI / 4);
    else if (r.type === 'treasure') addRing(4, 0.68, 0.5);
    else if (r.type === 'entry') addRing(4, 0.74, 0.4);
  });
  const pilGeo = new THREE.CylinderGeometry(1.0, 1.35, 1, 10); pilGeo.translate(0, 0.5, 0);
  const pillars = new THREE.InstancedMesh(pilGeo, new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.88, flatShading: true, envMapIntensity: 0.1 }), pillarList.length);
  pillarList.forEach((p2, i) => { p4.set(p2.x, 0, p2.z); e4.set(0, i * 1.3, 0); q4.setFromEuler(e4); s4.set(1, p2.h, 1); m4.compose(p4, q4, s4); pillars.setMatrixAt(i, m4); });
  pillars.instanceMatrix.needsUpdate = true; sc.add(pillars); G.pillars = pillars; G.pillarMat = pillars.material;
  /* v10.5: 기둥 컷어쎄이 — 카메라↔히어로를 가리는 기둥은 숨기고 반투명 미러로 대체 */
  G.pillarList = pillarList; G.pillarGeo = pilGeo;
  G.pillarBaseM = pillarList.map(p2 => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0), p = new THREE.Vector3(p2.x, 0, p2.z), s = new THREE.Vector3(1, p2.h, 1); q.setFromEuler(e); m.compose(p, q, s); return m; });
  G.pillarFadeMat = new THREE.MeshStandardMaterial({ color: 0x6a708a, roughness: 0.9, transparent: true, opacity: 0.16, depthWrite: false, flatShading: true });
  G.pillarFadePool = []; for (let i = 0; i < 6; i++) { const fm = new THREE.Mesh(pilGeo, G.pillarFadeMat); fm.visible = false; fm.frustumCulled = false; sc.add(fm); G.pillarFadePool.push(fm); }
  G.pillarFadedIdx = [];
  // 기둥 대들보 캐피탈 (InstancedMesh 박스)
  const capGeo = new THREE.BoxGeometry(3.2, 1.2, 3.2);
  const caps = new THREE.InstancedMesh(capGeo, new THREE.MeshStandardMaterial({ color: 0x4a505c, roughness: 0.86, envMapIntensity: 0.1 }), pillarList.length);
  pillarList.forEach((p2, i) => { p4.set(p2.x, p2.h - 0.4, p2.z); e4.set(0, 0, 0); q4.setFromEuler(e4); s4.set(1, 1, 1); m4.compose(p4, q4, s4); caps.setMatrixAt(i, m4); });
  caps.instanceMatrix.needsUpdate = true; sc.add(caps); G.capMat = caps.material;

  /* 화로/횃불: 방마다 벽쪽 불꽃(3D 로우폴리 원뿔·발광 오브) + 받침 InstancedMesh — v165: 빌보드 Sprite 2장/개 → 인스턴스 2콜 */
  const torchList = [];
  G.rooms.forEach(r => { const n = r.type === 'boss' ? 12 : r.type === 'hall' ? 8 : 5; for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.5 + r.id * 0.37; torchList.push({ x: r.x + Math.cos(a) * (r.r - 2.2), z: r.z + Math.sin(a) * (r.r - 2.2), y: 3.6, big: r.type === 'boss' }); } });
  const bowlGeo = new THREE.CylinderGeometry(0.7, 0.45, 1.0, 8); const bowlMat = new THREE.MeshStandardMaterial({ color: 0x1e1838, roughness: 0.6, metalness: 0.4, emissive: 0x4a2a0a, emissiveIntensity: 0.6, envMapIntensity: 0.1 }); G.bowlMat = bowlMat;
  const bowls = new THREE.InstancedMesh(bowlGeo, bowlMat, torchList.length);
  const dgFlameGeo = new THREE.ConeGeometry(0.46, 1.25, 5); dgFlameGeo.translate(0, 0.625, 0);
  const dgOrbGeo = new THREE.IcosahedronGeometry(0.5, 1);
  /* v166: 횃불·화로 화이트아웃 제거 — 불꽃·글로우 모두 NormalBlending + 호박색(#FF8C24) 틴트, 글로우는 0.30~0.35× 축소·저투명 */
  const dgFlameMat = new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false });
  const dgGlowMat = new THREE.MeshBasicMaterial({ color: 0xff8c24, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false });
  const torchFlameIM = new THREE.InstancedMesh(dgFlameGeo, dgFlameMat, torchList.length);
  const torchGlowIM = new THREE.InstancedMesh(dgOrbGeo, dgGlowMat, torchList.length);
  torchFlameIM.frustumCulled = false; torchGlowIM.frustumCulled = false; torchFlameIM.renderOrder = 4; torchGlowIM.renderOrder = 3;
  const tmT = new THREE.Vector3(), tmQ = new THREE.Quaternion(), tmS = new THREE.Vector3(), tmM = new THREE.Matrix4();
  const dgWr = (fmt, i, x, y, z, s) => { tmT.set(x, y, z); tmS.set(s, s, s); fmt.setMatrixAt(i, tmM.compose(tmT, tmQ.identity(), tmS)); };
  torchList.forEach((pt, i) => {
    p4.set(pt.x, 0.5, pt.z); e4.set(0, 0, 0); q4.setFromEuler(e4); s4.set(1, pt.big ? 1.35 : 1, 1); m4.compose(p4, q4, s4); bowls.setMatrixAt(i, m4);
    if (warmTex) glowPoolList.push({ x: pt.x, z: pt.z, s: pt.big ? 7.2 : 5.4, o: pt.big ? 0.62 : 0.5 });
    const scF = pt.big ? 2.35 : 1.72, scG = (pt.big ? 2.6 : 1.9) * 0.57; /* v166: 글로우 반지름 0.30× 축소 */
    const ph = Math.random() * 6;
    dgWr(torchFlameIM, i, pt.x, pt.y - 0.95, pt.z, scF);
    dgWr(torchGlowIM, i, pt.x, pt.y, pt.z, scG);
    G.torches.push({ i, x: pt.x, y: pt.y, z: pt.z, big: pt.big, ph, gs: scG });
  });
  torchFlameIM.instanceMatrix.needsUpdate = true; torchGlowIM.instanceMatrix.needsUpdate = true;
  sc.add(torchFlameIM); sc.add(torchGlowIM); G.torchFlameIM = torchFlameIM; G.torchGlowIM = torchGlowIM;
  bowls.instanceMatrix.needsUpdate = true; sc.add(bowls);

  /* v9.9: 따뜻한 횃불빛 바닥 글로우 (InstancedMesh 1장 — 밝은 흰 링 대체) */
  if (warmTex && glowPoolList.length) {
    try {
      const gGeo = new THREE.PlaneGeometry(1, 1); gGeo.rotateX(-Math.PI / 2);
      const gMat = new THREE.MeshBasicMaterial({ map: warmTex, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.NormalBlending, color: 0xffc98a });
      const glowI = new THREE.InstancedMesh(gGeo, gMat, glowPoolList.length);
      const gp = new THREE.Vector3(), gq = new THREE.Quaternion(), gs = new THREE.Vector3(), gm = new THREE.Matrix4();
      glowPoolList.forEach((p2, i) => { gp.set(p2.x, 0.05, p2.z); gq.identity(); gs.set(p2.s, 1, p2.s); gm.compose(gp, gq, gs); glowI.setMatrixAt(i, gm); });
      glowI.instanceMatrix.needsUpdate = true; glowI.renderOrder = 1; sc.add(glowI); G.warmGlow = glowI;
    } catch (e) {}
  }

  /* v9.9: KayKit Dungeon 소품 — 상자·통·자루·잔해·기둥·깃발·촛대·무기 거치대를 방 가장자리(r 0.80~0.90)에만 배치.
     회랑 입구 각도와 방 중앙 이동 통로(r < 0.72)는 비워 두고, 벽을 등지고 방 중앙을 바라보게 회전. */
  G.propCount = 0;
  (function placeDungeonProps(){
    const KKD = W.ASSETS.kk || {};
    const bank = ['crates_stacked', 'crate_a_big', 'barrel_large', 'sack', 'rubble_large', 'pillar_decorated', 'banner_red', 'candle_lit', 'weaponrack'].filter(n => KKD[n]);
    if (!bank.length) return;
    let seed = 91731; const rndP = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const sizes = { crates_stacked: 1.55, crate_a_big: 1.05, barrel_large: 1.15, sack: 0.8, rubble_large: 0.85, pillar_decorated: 7.5, banner_red: 2.7, candle_lit: 0.8, weaponrack: 1.5 };
    const draw = { crates_stacked: 'crate', crate_a_big: 'crate', barrel_large: 'barrel', sack: 'sack', rubble_large: 'rubble', pillar_decorated: 'pillar', banner_red: 'banner', candle_lit: 'candle', weaponrack: 'rack' };
    G.rooms.forEach(r => {
      const gaps = [];
      G.edges.forEach(e => { if (e.a !== r.id && e.b !== r.id) return; const o = G.rooms[e.a === r.id ? e.b : e.a]; gaps.push({ a: Math.atan2(o.x - r.x, o.z - r.z), w: Math.asin(clamp((CORR_HALF + 2.0) / r.r, 0.12, 0.9)) }); });
      const inGap = (ang) => gaps.some(g => Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))) < g.w);
      const n = r.type === 'boss' ? 12 : r.type === 'hall' ? 9 : r.type === 'entry' ? 5 : r.type === 'treasure' ? 3 : 5;
      const slots = [];
      for (let k = 0; k < n * 4 && slots.length < n; k++) {
        const ang = rndP() * TAU; if (inGap(ang)) continue;
        const rf = (r.type === 'boss' ? 0.84 : 0.80) + rndP() * 0.09;
        if (slots.some(sg => Math.abs(Math.atan2(Math.sin(ang - sg.ang), Math.cos(ang - sg.ang))) * r.r < 3.4)) continue;
        slots.push({ ang, rf });
      }
      slots.forEach((sg, i) => {
        const px = r.x + Math.sin(sg.ang) * r.r * sg.rf, pz = r.z + Math.cos(sg.ang) * r.r * sg.rf;
        const roll = rndP();
        let name;
        if (r.type === 'treasure') name = i === 0 ? 'barrel_large' : i === 1 ? 'crate_a_big' : 'sack';
        else if (roll < 0.17) name = 'crates_stacked';
        else if (roll < 0.33) name = 'crate_a_big';
        else if (roll < 0.49) name = 'barrel_large';
        else if (roll < 0.61) name = 'sack';
        else if (roll < 0.73) name = 'pillar_decorated';
        else if (roll < 0.83) name = 'banner_red';
        else if (roll < 0.91) name = 'candle_lit';
        else if (roll < 0.96) name = 'rubble_large';
        else name = 'weaponrack';
        if (!KKD[name]) name = bank[i % bank.length];
        if (!KKD[name]) return;
        let h = sizes[name] || 1.2; if (name === 'pillar_decorated') h = Math.min(8.5, Math.max(5.5, r.h * 0.55));
        try {
          const o = W.cloneGltf(KKD[name], { h, ry: sg.ang + Math.PI + (rndP() - 0.5) * 0.6, center: true });
          o.model.position.set(px, 0.02, pz); sc.add(o.model); G.propCount++;
          (G.props = G.props || []).push({ name, type: draw[name], x: px, z: pz, r: r.id, h });
        } catch (e) {}
      });
    });
  })();

  /* v10.5 (#44254/#44240): 방마다 화로 2개 · 해골 더미 · 오크통 · 나무 상자 절차 소품 (P1-14 따뜻한 클레이 톤) */
  (function placeRoomExtras(){
    const bStone = new THREE.MeshStandardMaterial({ color: 0x9a8f7a, roughness: 0.9, flatShading: true, envMapIntensity: 0.2 });
    const bStoneD = new THREE.MeshStandardMaterial({ color: 0x7a6f5c, roughness: 0.92, flatShading: true, envMapIntensity: 0.18 });
    const bIron = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.6, metalness: 0.45, emissive: 0x5a2a0a, emissiveIntensity: 0.45, envMapIntensity: 0.2, flatShading: true });
    const emberMat = new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff5a1e, emissiveIntensity: 1.2, roughness: 0.6 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe9e1cd, roughness: 0.82, envMapIntensity: 0.25, flatShading: true });
    const boneD = new THREE.MeshStandardMaterial({ color: 0xcfc5ab, roughness: 0.86, flatShading: true });
    const woodA = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.86, envMapIntensity: 0.2 });
    const woodB = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.88, envMapIntensity: 0.2 });
    G.braziers = []; G.skulls = 0;
    let seed = 44117; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    G.rooms.forEach(r => {
      const gaps = [];
      G.edges.forEach(e => { if (e.a !== r.id && e.b !== r.id) return; const o = G.rooms[e.a === r.id ? e.b : e.a]; gaps.push({ a: Math.atan2(o.x - r.x, o.z - r.z), w: Math.asin(clamp((CORR_HALF + 2.4) / r.r, 0.12, 0.9)) }); });
      const inGap = (ang) => gaps.some(g => Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))) < g.w);
      const pickAng = (start) => { for (let k = 0; k < 24; k++) { const a = start + k * 0.37; if (!inGap(a)) return a; } return start; };
      // 화로 2개 (방 중앙 통로 바깥 · r 0.56)
      for (let bi = 0; bi < 2; bi++) {
        const ang = pickAng(r.id * 1.1 + bi * Math.PI + 0.35); const rr = r.r * (r.type === 'boss' ? 0.5 : 0.58);
        const bx = r.x + Math.sin(ang) * rr, bz = r.z + Math.cos(ang) * rr;
        const g = new THREE.Group(); g.position.set(bx, 0, bz);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.32, 8), bStoneD); base.position.y = 0.16; g.add(base);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.68, 8), bStone); stem.position.y = 0.64; g.add(stem);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.36, 10), bIron); bowl.position.y = 1.14; g.add(bowl);
        const emb = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.3, 0.1, 10), emberMat); emb.position.y = 1.31; g.add(emb);
        sc.add(g);
        /* v165: 빌보드 Sprite 2장 → 화로 불꽃·글로우 InstancedMesh(방 밑에서 일괄 2콜) */
        G.braziers.push({ i: G.braziers.length, x: bx, z: bz, ph: rnd() * 6 });
        glowPoolList.push({ x: bx, z: bz, s: 5.6, o: 0.5 });
      }
      // 해골 더미 1~2개 (해골 3 + 뼈다귀 5)
      const nSk = r.type === 'boss' ? 2 : 1;
      for (let si = 0; si < nSk; si++) {
        const ang = pickAng(r.id * 2.3 + si * 2.1 + 0.9); const rr = r.r * (0.7 + rnd() * 0.1);
        const sx = r.x + Math.sin(ang) * rr, sz = r.z + Math.cos(ang) * rr;
        const sg = new THREE.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = rnd() * 6.28;
        for (let k = 0; k < 3; k++) {
          const sk = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 7), k === 0 ? boneMat : boneD); sk.scale.set(0.95, 0.9, 1.05); sk.position.set((k - 1) * 0.26 + rnd() * 0.08, 0.19 + (k === 0 ? 0.14 : 0), (rnd() - 0.5) * 0.25); sg.add(sk);
          const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.16), boneD); jaw.position.set(sk.position.x, sk.position.y - 0.17, sk.position.z + 0.06); sg.add(jaw);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), new THREE.MeshBasicMaterial({ color: 0x1a1410 })); eye.position.set(sk.position.x - 0.07, sk.position.y + 0.02, sk.position.z + 0.17); sg.add(eye);
          const eye2 = eye.clone(); eye2.position.x = sk.position.x + 0.07; sg.add(eye2);
        }
        for (let k = 0; k < 5; k++) { const bn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.55 + rnd() * 0.2, 5), boneMat); bn.position.set((rnd() - 0.5) * 0.9, 0.07, (rnd() - 0.5) * 0.8); bn.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.4, rnd() * 6.28, 0); sg.add(bn); }
        sc.add(sg); G.skulls++;
      }
      // 오크통 1 + 나무 상자 1 (방마다 · 방 가장자리)
      try {
        if (W.ASSETS.kk && W.ASSETS.kk.barrel_large) { const ang = pickAng(r.id * 0.7 + 2.2); const o = W.cloneGltf(W.ASSETS.kk.barrel_large, { h: 1.25, ry: ang + Math.PI, center: true }); o.model.position.set(r.x + Math.sin(ang) * r.r * 0.8, 0.02, r.z + Math.cos(ang) * r.r * 0.8); sc.add(o.model); G.propCount++; }
        if (W.ASSETS.kk && W.ASSETS.kk.crate_a_big) { const ang = pickAng(r.id * 0.7 + 4.1); const o = W.cloneGltf(W.ASSETS.kk.crate_a_big, { h: 1.05, ry: ang + Math.PI + 0.4, center: true }); o.model.position.set(r.x + Math.sin(ang) * r.r * 0.82, 0.02, r.z + Math.cos(ang) * r.r * 0.82); sc.add(o.model); G.propCount++; }
      } catch (e) {}
    });
    /* v165: 화로 불꽃·글로우 InstancedMesh — 방당 2개×2장 빌보드(48장) → 2콜 */
    const nBr = G.braziers.length;
    if (nBr) {
      const bFl = new THREE.InstancedMesh(dgFlameGeo, dgFlameMat, nBr);
      const bGl = new THREE.InstancedMesh(dgOrbGeo, dgGlowMat, nBr);
      bFl.frustumCulled = false; bGl.frustumCulled = false; bFl.renderOrder = 4; bGl.renderOrder = 3;
      const bt = new THREE.Vector3(), bq = new THREE.Quaternion(), bs = new THREE.Vector3(), bm = new THREE.Matrix4();
      for (let i = 0; i < nBr; i++) {
        const bz = G.braziers[i];
        bt.set(bz.x, 1.48, bz.z); bs.set(1.32, 1.32, 1.32); bFl.setMatrixAt(i, bm.compose(bt, bq.identity(), bs));
        bt.set(bz.x, 1.7, bz.z); bs.set(0.75, 0.75, 0.75); bGl.setMatrixAt(i, bm.compose(bt, bq.identity(), bs)); /* v166: 화로 글로우 0.75(≈0.3×) */
        bz.gs = 0.75;
      }
      bFl.instanceMatrix.needsUpdate = true; bGl.instanceMatrix.needsUpdate = true;
      sc.add(bFl); sc.add(bGl); G.brazierFlameIM = bFl; G.brazierGlowIM = bGl;
    }
  })();
  /* 방별 장식: 입구 아치 · 제단 · 보물 상자 · 보스 문 */
  const entry = G.rooms[0]; const bossRoom = G.rooms[11];
  if (W.ASSETS.arch) { try { const a = W.cloneGltf(W.ASSETS.arch, { h: 11, center: true }); a.model.position.set(entry.x, 0, entry.z + entry.r - 2.0); a.model.rotation.y = Math.PI; sc.add(a.model); } catch (e) {} }
  G.chests = [];
  G.rooms.forEach(r => {
    if (r.type === 'shrine') {
      const alt = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.0, 1.4, 16), new THREE.MeshStandardMaterial({ color: 0x4a4678, roughness: 0.6 })); alt.position.set(r.x, 0.7, r.z); sc.add(alt);
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffc04a, emissiveIntensity: 1.2, roughness: 0.2 })); cr.position.set(r.x, 5.2, r.z); sc.add(cr); r.crystal = cr;
    }
    if (r.type === 'treasure') {
      const nC = 4;
      for (let k = 0; k < nC; k++) {
        const a = k / nC * TAU + 0.7; const cx = r.x + Math.cos(a) * r.r * 0.46, cz = r.z + Math.sin(a) * r.r * 0.46;
        let m = null;
        try { if (W.ASSETS.kk && W.ASSETS.kk.chest_gold) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 1.8, ry: k * 1.2, center: true }); o.model.position.set(cx, 0, cz); sc.add(o.model); m = o.model; } } catch (e) {}
        if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.0), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.6, roughness: 0.3 })); m.position.set(cx, 0.5, cz); sc.add(m); }
        G.chests.push({ x: cx, z: cz, opened: false, mesh: m, room: r.id });
      }
    }
    if (r.type === 'miniboss') {
      const cx = r.x, cz = r.z; let m = null; try { if (W.ASSETS.kk && W.ASSETS.kk.chest_gold) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 2.2, center: true }); o.model.position.set(cx, 0, cz); sc.add(o.model); m = o.model; } } catch (e) {}
      if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.6, roughness: 0.3 })); m.position.set(cx, 0.6, cz); sc.add(m); }
      G.chests.push({ x: cx, z: cz, opened: false, mesh: m, room: r.id });
    }
  });
  /* ================================================================ v90: 던전 탐험 기믹 — ① 회복의 샘(HP 45% 회복·방당 1회 팡파르) ② 주기 바닥 함정 타일(경고 링 → 가시 솟음·피해 10) */
  G.traps = []; G.fountains = []; G.trapHits = 0; G.lastTrapHit = null; G.lastHeal = null;
  try {
    const SP_LOCAL = [[0, 0], [0.72, 0.25], [-0.72, 0.25], [0.25, 0.78], [-0.25, 0.78], [0.68, 0.68], [-0.68, 0.68], [0.68, -0.42], [-0.68, -0.42]];
    const trapDefs = [];
    G.rooms.forEach(r => {
      if (r.type === 'fountain') {
        const g = new THREE.Group(); g.position.set(r.x, 0, r.z);
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x8aa0c4, roughness: 0.68, metalness: 0.2 });
        const rimBase = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.3, 0.55, 36), rimMat); rimBase.position.y = 0.275; g.add(rimBase);
        const rimTop = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.34, 10, 44), rimMat); rimTop.rotation.x = Math.PI / 2; rimTop.position.y = 0.62; g.add(rimTop);
        const water = new THREE.Mesh(new THREE.CircleGeometry(3.42, 48), new THREE.MeshStandardMaterial({ color: 0x2aa8f0, emissive: 0x1668d8, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.94 }));
        water.rotation.x = -Math.PI / 2; water.position.y = 0.58; g.add(water);
        const ringA = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.42, 40), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ringA.rotation.x = -Math.PI / 2; ringA.position.y = 0.62; g.add(ringA);
        const ringB = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.55, 44), new THREE.MeshBasicMaterial({ color: 0x4fc8ff, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ringB.rotation.x = -Math.PI / 2; ringB.position.y = 0.61; g.add(ringB);
        const bubbles = []; const bubMat = new THREE.MeshStandardMaterial({ color: 0xd6f6ff, emissive: 0x67c8ff, emissiveIntensity: 0.9, roughness: 0.1, transparent: true, opacity: 0.85 });
        for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13 + (k % 3) * 0.05, 10, 8), bubMat); const rr0 = 0.7 + (k % 3) * 0.8, aa0 = k * 1.7; b.userData = { ph: k * 0.37, r: rr0, a: aa0 }; b.position.set(Math.cos(aa0) * rr0, 0.6, Math.sin(aa0) * rr0); g.add(b); bubbles.push(b); }
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.3, 13, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); beam.position.y = 7.0; g.add(beam);
        let glow = null; try { const gtex = W.ASSETS.vfx && W.ASSETS.vfx.light_01; if (gtex) { glow = new THREE.Mesh(dgOrbGeo, new THREE.MeshBasicMaterial({ color: 0x5fd0ff, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false })); glow.position.set(0, 1.5, 0); glow.scale.setScalar(2.0); glow.renderOrder = 3; g.add(glow); } } catch (e) {}
        const fl = new THREE.PointLight(0x4fc8ff, 2.6, 32, 1.5); fl.position.set(0, 2.8, 0); g.add(fl);
        sc.add(g);
        const fnt = { group: g, water, ringA, ringB, bubbles, beam, glow, light: fl, healed: false, x: r.x, z: r.z, rad: 4.05, room: r.id, healAmt: 0 };
        r.fountain = fnt; G.fountains.push(fnt);
      }
      if (r.type === 'hall' || r.type === 'shrine' || r.type === 'fountain' || r.type === 'treasure') {
        const offs = r.type === 'treasure' ? [[0, 0]] : [[-r.r * 0.3, r.r * 0.15], [r.r * 0.31, -r.r * 0.17]];
        offs.forEach((o, ti) => {
          let tx = r.x + o[0], tz = r.z + o[1];
          if (r.type === 'fountain') { const dl = Math.hypot(tx - r.x, tz - r.z) || 1; if (dl < 5.2) { tx = r.x + (tx - r.x) / dl * 5.2; tz = r.z + (tz - r.z) / dl * 5.2; } }
          trapDefs.push({ x: tx, z: tz, room: r.id, ti: ti });
        });
      }
    });
    /* v151 (44106): 살구색 민무늬 평면 원판·평면 링 전면 제거 → Kenney 마법진 회전 데칼 + 어두운 3D 석재 받침 + 흑철 가시(InstancedMesh) */
    const nT = trapDefs.length, nS = SP_LOCAL.length;
    const trapMagicTex = dgMagicCircleTex('disc');
    const baseGeo = new THREE.CylinderGeometry(1.36, 1.46, 0.12, 16); baseGeo.translate(0, 0.06, 0);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x343947, roughness: 0.88, metalness: 0.18, flatShading: true, envMapIntensity: 0.2 });
    const spikeGeo = new THREE.ConeGeometry(0.24, 1.5, 5); spikeGeo.translate(0, 0.75, 0);
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x5b6170, roughness: 0.42, metalness: 0.62, emissive: 0x6a1408, emissiveIntensity: 0.42, flatShading: true, envMapIntensity: 0.35 });
    const decalGeo = new THREE.PlaneGeometry(3.0, 3.0);
    const spInst = new THREE.InstancedMesh(spikeGeo, spikeMat, Math.max(1, nT * nS));
    const bsInst = new THREE.InstancedMesh(baseGeo, baseMat, Math.max(1, nT));
    spInst.frustumCulled = false; bsInst.frustumCulled = false;
    const m4t = new THREE.Matrix4(), p4t = new THREE.Vector3(), q4t = new THREE.Quaternion(), s4t = new THREE.Vector3(1, 1, 1);
    trapDefs.forEach((d, i) => {
      const decal = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: trapMagicTex || null, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }));
      decal.rotation.x = -Math.PI / 2; decal.position.set(d.x, 0.155, d.z); decal.visible = false; decal.renderOrder = 2; sc.add(decal);
      p4t.set(d.x, 0.02, d.z); q4t.identity(); s4t.set(1, 1, 1); m4t.compose(p4t, q4t, s4t); bsInst.setMatrixAt(i, m4t);
      const period = 3.0 + (d.ti % 2) * 0.5 + (d.room % 3) * 0.35;
      const tr = { i, x: d.x, z: d.z, room: d.room, r: 1.25, ring: decal, decal, period, ph: (d.room * 0.85 + d.ti * 1.7) % 4.4, warnDur: 0.9, activeDur: 0.42, hitCycle: -1, rise: -1, dmg: 10, warnNow: false, activeNow: false, nS };
      for (let k = 0; k < nS; k++) { p4t.set(d.x + SP_LOCAL[k][0], -1.6, d.z + SP_LOCAL[k][1]); m4t.compose(p4t, q4t, s4t); spInst.setMatrixAt(i * nS + k, m4t); }
      G.traps.push(tr);
    });
    spInst.count = nT * nS; bsInst.count = nT;
    spInst.instanceMatrix.needsUpdate = true; bsInst.instanceMatrix.needsUpdate = true;
    sc.add(spInst); sc.add(bsInst); G.trapSpikes = spInst; G.trapBases = bsInst; G._spLocal = SP_LOCAL;
  } catch (e) { G._gimmickErr = String(e && e.stack || e); }

  /* 보스 대성당: 거대한 보스 문 + 제단 */
  const bossGate = new THREE.Mesh(new THREE.BoxGeometry(16, 17, 2.0), new THREE.MeshStandardMaterial({ color: 0x20163a, roughness: 0.8, emissive: 0x5a1a7a, emissiveIntensity: 0.5 })); G.bossGateMat = bossGate.material; bossGate.position.set(bossRoom.x, 8.5, bossRoom.z - bossRoom.r + 1.0); sc.add(bossGate);
  const bossRune = new THREE.Mesh(new THREE.RingGeometry(5.0, 6.2, 40), new THREE.MeshBasicMaterial({ color: 0xff6a5a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); bossRune.rotation.x = -Math.PI / 2; bossRune.position.set(bossRoom.x, 0.07, bossRoom.z - 4); sc.add(bossRune); G.bossRune = bossRune;
  /* v151 (44112·44110): 보스 강타/충격파/분노 예고 — 평면 RingGeometry 원판·테두리 링 전면 제거
     → Kenney 마법진 텍스처 데칼(점점 밝아지며 수축) + 입체 TorusGeometry(슬림·반투명) + 3D 돌 가시/불꽃 스파이크 */
  const discTex = dgMagicCircleTex('disc'), rngTex = dgMagicCircleTex('ring');
  G.magicTexDisc = discTex; G.magicTexRing = rngTex;
  function dgBuildTelegraph(withInner, orderNo) {
    const grp = new THREE.Group(); grp.visible = false; grp.renderOrder = orderNo || 20; sc.add(grp);
    const mkDecal = (tex) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex || null, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.076; m.visible = false; m.renderOrder = orderNo || 20; grp.add(m); return m;
    };
    const mkTorus = (tube, color, op) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 8, 72), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.082; m.visible = false; m.renderOrder = (orderNo || 20) + 1; grp.add(m); return m;
    };
    return { group: grp, decalDisc: mkDecal(discTex), decalRing: withInner ? mkDecal(rngTex) : null,
      torusOuter: mkTorus(0.032, 0xff5a3c, 0.75), torusInner: withInner ? mkTorus(0.03, 0x75ffdb, 0.85) : null, torusTimer: mkTorus(0.022, 0xffe08a, 0.9) };
  }
  const teleT = dgBuildTelegraph(true, 20);
  G.teleRing = teleT.group; G.teleCue = teleT;   /* 기존 G.teleRing 이름 유지 — 가시성 플래그·테스트 계약 */
  const rageT = dgBuildTelegraph(false, 22);
  G.rageRing = rageT.group; G.rageCue = rageT;

  // 플레이어 모험가 모델 (클래스별)
  if (G.hero) { try { G.hero.dispose?.(); sc.remove(G.hero.group); } catch (e) {} G.hero = null; }
  G.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null;
  if (G.hero) sc.add(G.hero.group);
  G.fx = dgMakeFx3D(W.createFX(sc));   /* v165: 스프라이트 풀 → 3D 퍼사드(LowPolyVFX 파편 · 프레임 예산 고 5/저 3 */
  // 스켈레톤 무리 풀 (방마다 배치 — enter 때 활성화)
  svBuildMobs(sc);
  return sc;
};

/* ---------------- 방별 스켈레톤 무리 ---------------- */
/* v10.1: 기본 공격 3~4방 밸런스 + 역할별 예고 모션·링 크기·색 구분 */
const MOB_ROLES = {
  /* v121: Quaternius Ultimate Monsters (CC0 1.0) — 해골·인물형 몹 100% 제거, manifest targetHeight 기준 (blob 1.4m · flying 1.5m · big 2.2m · 정예 2.8m) */
  minion:  { src: 'blob/green_blob',        ko: '그린 블롭',   hp: 36, spd: 2.6, dmg: 6,  h: 1.4, teleT: 0.46, teleCol: 0xff4a3a, teleR: 1.9 },
  warrior: { src: 'big/orc',                ko: '빅 오크',     hp: 48, spd: 2.2, dmg: 9,  h: 2.2, teleT: 0.56, teleCol: 0xff5a2a, teleR: 2.15 },
  rogue:   { src: 'blob/alien',             ko: '미니 에일리언', hp: 40, spd: 3.1, dmg: 7,  h: 1.4, teleT: 0.34, teleCol: 0xffd23a, teleR: 1.55 }, /* v146(#65537): 검정 둥근 몹 영구 제외 */
  mage:    { src: 'flying/squidle',         ko: '스퀴들 술사', hp: 38, spd: 2.0, dmg: 8,  h: 1.5, ranged: true, teleT: 0.66, teleCol: 0xa64dff, teleR: 2.6 },
  elite:   { src: 'big/orc_skull',          ko: '붉은눈 오크 스컬', hp: 96, spd: 2.4, dmg: 13, h: 2.8, elite: true, teleT: 0.72, teleCol: 0xff2a1a, teleR: 2.45 },
  bomber:  { src: 'blob/green_spiky_blob',  ko: '자폭 스파이키', hp: 26, spd: 3.4, dmg: 8,  h: 1.4, teleT: 0.4, teleCol: 0xff8a2a, teleR: 1.7 }
};
/* v121: 방 종류별 몬스터 로스터 — 같은 역할(근접·도적·원거리·폭탄·정예)의 능력치는 그대로, 몬스터 모델만 방 테마별로 교체 */
const ROOM_SRC = {
  entry:    { },
  hall:     { warrior: 'big/cactoro', rogue: 'blob/alien', mage: 'flying/ghost' },
  treasure: { warrior: 'big/tribal' },
  shrine:   { rogue: 'blob/orc', mage: 'flying/ghost_skull' },
  miniboss: { elite: 'big/blue_demon' },
  boss:     { warrior: 'big/monkroose', rogue: 'blob/yeti', mage: 'flying/ghost' },
  fountain: { rogue: 'blob/cactoro', mage: 'flying/armabee_evolved' }
};
/* v121: 층 테마별 던전 보스 — Quaternius boss 모델 (거대 보스 스케일 유지 5.0m) */
const DG_BOSS_BY_THEME = { stone: 'big/orc_skull', desert: 'big/mushroom_king', frost: 'big/yeti', swamp: 'blob/mushnub_evolved', volcano: 'big/demon', sky: 'flying/dragon_evolved' };
function dgBossMon(){ const th = (G.theme && G.theme.key) || 'stone'; return DG_BOSS_BY_THEME[th] || 'big/orc_skull'; }
/* v10.4: 던전 밸런스 — 일반 몹 3~4타 / 엘리트 6~8타 / 보스 15~25타 (현재 모험가 ATK 기준, 장비 강화로 한방 컷 되는 것 방지) */
function dgHitDmg(){ try { const g = W.heroGear ? W.heroGear() : null; return Math.max(6, Math.round(((g && g.atk) || 12) * 1.05)); } catch (e) { return 13; } }
function dgMobHpFor(role, base){ const d = dgHitDmg(); const hits = role === 'elite' ? 7 : role === 'warrior' ? 4 : role === 'rogue' ? 4 : role === 'mage' ? 3 : 3; return Math.round(Math.max(base, d * hits) * dgFloorMul()); } /* v84: 층 배율 */
function dgBossHpFor(){ const g = (function(){ try { return W.heroGear ? W.heroGear() : { atk: 12, cls: 'knight' }; } catch (e) { return { atk: 12, cls: 'knight' }; } })(); const atk = g.atk || 12; const avgMul = g.cls === 'knight' ? 1.1167 : g.cls === 'rogue' ? 1.35 : 1; return Math.round(Math.max(D.DUNGEON.bossHp, Math.round(66 * atk * avgMul)) * dgFloorMul()); } /* v84: 층 배율 · v92 시뮬: 1층 보스 18→66 (전사 6.6s → 24.2s · 5클래스 20~39s) */
function mobPlan(){
  const plan = [];
  G.rooms.forEach(r => {
    /* v51(#48905): 몹 수 상향 — 방마다 4~6마리 → 7~12마리, 역할 혼합 (한 방에 6~10초 교전 유지) */
    const RS = ROOM_SRC[r.type] || {};
    if (r.type === 'entry') { for (let k = 0; k < 4; k++) { const rl = k % 2 ? 'rogue' : 'minion'; plan.push({ room: r.id, role: rl, src: RS[rl] || null }); } return; } /* 시작 회랑 경비병 4명 */
    let n = 8, roles = ['minion', 'minion', 'warrior', 'rogue', 'minion', 'bomber', 'rogue', 'minion'];
    if (r.type === 'hall') { n = 11; roles = ['minion', 'minion', 'warrior', 'rogue', 'mage', 'minion', 'warrior', 'bomber', 'rogue', 'minion', 'mage']; }
    else if (r.type === 'treasure') { n = 7; roles = ['rogue', 'minion', 'minion', 'warrior', 'bomber', 'rogue', 'minion']; }
    else if (r.type === 'shrine') { n = 9; roles = ['mage', 'mage', 'minion', 'warrior', 'rogue', 'bomber', 'mage', 'minion', 'warrior']; }
    else if (r.type === 'fountain') { n = 6; roles = ['minion', 'rogue', 'minion', 'warrior', 'bomber', 'mage']; }
    else if (r.type === 'miniboss') { n = 10; roles = ['elite', 'warrior', 'warrior', 'rogue', 'minion', 'mage', 'bomber', 'warrior', 'rogue', 'mage']; }
    else if (r.type === 'boss') { n = 7; roles = ['warrior', 'warrior', 'mage', 'rogue', 'minion', 'bomber', 'mage']; }
    for (let k = 0; k < n; k++) { const rl = roles[k % roles.length]; plan.push({ room: r.id, role: rl, src: RS[rl] || null }); }
  });
  return plan;
}
function svBuildMobs(sc){
  G.mobPool = [];
  const plan = mobPlan();
  plan.forEach((spec, idx) => {
    const RT = MOB_ROLES[spec.role]; const fSrc = spec.src || RT.src;
    const group = new THREE.Group();
    let model, mixer, acts = {}, mats = [];
    try {
      const mc = W.monClone(fSrc, {
        h: RT.h, shadow: false, env: 0.6,
        tint: spec.role === 'elite' ? 0xff6a5a : (spec.role === 'mage' ? 0xb06cff : (spec.role === 'bomber' ? 0xff5a2e : null)),
        tintK: spec.role === 'elite' ? 0.32 : (spec.role === 'mage' ? 0.30 : (spec.role === 'bomber' ? 0.5 : 0)),
        emissive: spec.role === 'elite' ? 0xaa1a1a : (spec.role === 'mage' ? 0x6a2aff : null),
        emissiveI: spec.role === 'elite' ? 0.8 : (spec.role === 'mage' ? 0.7 : null)
      });
      if (!mc) return;
      model = mc.model; mixer = mc.mixer; mats = mc.mats;
      const A2 = mc.acts;
      acts.idle = A2.idle; acts.walk = A2.walk || A2.idle; acts.run = A2.run || A2.walk || A2.idle;
      acts.atks = [A2.atk, A2.cast].filter(Boolean); if (!acts.atks.length) acts.atks = [A2.idle].filter(Boolean);
      acts.atk = acts.atks[0] || acts.idle;
      acts.hit = A2.hit; acts.dodge = A2.run || A2.walk || A2.hit; acts.die = A2.die;
      if (acts.idle) acts.idle.play();
      group.add(model);
    } catch (e) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, RT.h, 0.6), new THREE.MeshStandardMaterial({ color: 0xe8e4d8 })); m.position.y = RT.h / 2; group.add(m); model = m; }
    group.visible = false; sc.add(group);
    G.mobPool.push({ idx, spec, src: fSrc, role: spec.role, RT, group, model, mixer, acts, mats, cur: 'idle', active: false, dying: false, dieT: 0, flashT: 0, hp: RT.hp, maxHp: RT.hp, x: 0, z: 0, homeX: 0, homeZ: 0, room: spec.room, atkCd: 0, atkT: 0, aggro: false, ph: idx * 1.7, state: 'idle', alive: false });
  });
}
function spawnMobsForRun(){
  const roomMobs = {}; G.rooms.forEach(r => r.mobs = []);
  G.mobs = [];
  G.mobPool.forEach(p => {
    const r = G.rooms[p.room]; if (!r) return;
    const k = r.mobs.length; const n = mobPlan().filter(q => q.room === r.id).length;
    const a = k / Math.max(1, n) * TAU + r.id * 0.6; const rr = r.type === 'boss' ? r.r * 0.5 : r.r * 0.55;
    p.x = p.homeX = r.x + Math.cos(a) * rr; p.z = p.homeZ = r.z + Math.sin(a) * rr;
    p.hp = p.maxHp = dgMobHpFor(p.role, p.RT.hp); p.alive = true; p.active = true; p.dying = false; p.aggro = false; p.atkCd = 0.6 + Math.random() * 0.6; p.atkT = 0; p.flashT = 0; p.state = 'idle'; p.windup = 0; p.swingT = 0; p.swingHit = false; p.atkN = p.idx | 0; if (p.tele) p.tele.visible = false;
    p.group.visible = true; p.group.position.set(p.x, 0, p.z); p.group.rotation.set(0, Math.atan2(r.x - p.x, r.z - p.z) || 0, 0); p.group.scale.setScalar(1);
    if (p.mixer) { try { p.mixer.stopAllAction(); if (p.acts.idle) { p.acts.idle.reset().play(); p.cur = 'idle'; } } catch (e) {} }
    r.mobs.push(p); G.mobs.push(p);
  });
}

/* ---------------- 보스 수호자 ---------------- */
function makeBoss(){
  const room = G.rooms[11];
  const group = new THREE.Group(); let model = null, mats = []; const actions = {};
  /* v121: 던전 수호자 = Quaternius Ultimate Monsters 층 테마별 boss (big/mushroom_king · big/orc_skull · big/yeti · blob/mushnub_evolved · big/demon · flying/dragon_evolved) — 기존 거대 스케일 5.0m 유지 */
  let mc = null;
  try { mc = W.monClone(dgBossMon(), { h: 5.0, ground: true, shadow: false, tint: 0xd03a2a, tintK: 0.22, emissive: 0x2a0806, emissiveI: 0.35 }); } catch (e) { mc = null; }
  let mixer = null;
  if (mc) {
    model = mc.model; group.add(mc.group); mats = mc.mats; mixer = mc.mixer;
    actions.Idle = mc.acts.idle; actions.Running_A = mc.acts.walk || mc.acts.run; actions['Running_B'] = mc.acts.run || mc.acts.walk;
    actions['1H_Melee_Attack_Chop'] = mc.acts.atk; actions['Hit_A'] = mc.acts.hit; actions['Death_A'] = mc.acts.die;
    if (actions.Idle) actions.Idle.play();
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.0, 2.0), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.8 })); m.position.y = 2.5; group.add(m); model = m;
  }
  const bx = room.x, bz = room.z - 6;
  group.position.set(bx, 0, bz);
  G.scene.add(group);
  const _bglOrb = (G._dgBossOrbGeo || (G._dgBossOrbGeo = new THREE.IcosahedronGeometry(0.5, 1)));
  const glow = new THREE.Mesh(_bglOrb, new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false })); glow.position.set(0, 4.6, 0); glow.scale.setScalar(2.6); glow.renderOrder = 3; group.add(glow);
  const bhp = dgBossHpFor();
  return { group, model, mixer, actions, x: bx, z: bz, homeX: bx, homeZ: bz, hp: bhp, maxHp: bhp, state: 'sleep', t: 0, tele: null, flashT: 0, alive: true, hitCd: 0, mats, range: 3.4, spd: 3.0, glow, mon: mc ? mc.id : null };
}

W.enterDungeon = function(floor, opt){
  W.buildDungeonScene();
  const _fl = Math.max(1, Math.round(floor || (D.game && D.game.dungeon && D.game.dungeon.floor) || 1)); /* v84: 다음 층 무한 */
  /* v112: 층 전환·재진입 — 이전 층의 예고 원/링·배너·오라·히트스톱·층 토스트 타이머를 먼저 전부 걷어낸다 (누수 0) */
  dgClearBossCue(G);
  /* v151: 이전 판의 승리 연출·귀환 포탈·쓰러짐·돌가시/불꽃 풀 전부 정리 */
  dgClearPortal(); G.victory = null; G.clearStats = null; G.downInfo = null; G.slowmoT = 0; G.returning = null; G.dodgeT = 0;
  try { if (G.rockBursts) while (G.rockBursts.length) { const rb = G.rockBursts.pop(); if (rb.group && rb.group.parent) rb.group.parent.remove(rb.group); try { rb.geo.dispose(); rb.mat.dispose(); } catch (e2) {} } } catch (e) {}
  try { if (G.flashFx) while (G.flashFx.length) { const ff = G.flashFx.pop(); if (ff.sp && ff.sp.parent) ff.sp.parent.remove(ff.sp); try { ff.sp.material.dispose(); } catch (e2) {} } } catch (e) {}
  try { const clr = document.getElementById('dungeonClear'); if (clr) { clr.classList.remove('on'); clr.innerHTML = ''; } } catch (e) {}
  G.lastRageWarn = null; G._lastFloorToast = null;
  G.floor = _fl; try { D.game.dungeon.floor = _fl; D.save && D.save(); } catch (e) {}
  try { W.dungeonApplyTheme(_fl); } catch (e) {}
  const entry = G.rooms[0];
  G.state = 'play'; G.t = 0; G.runRewards = { coins: 0, chests: 0, mobs: 0 }; G.bossResult = null; G.hitFx = 0;
  G.lockedTarget = null; G.facingLockT = 0; /* v44(#47938): 던전 입장 시 타깃 락 초기화 */
  G.player.x = entry.x; G.player.z = entry.z - 2.0; G.player.hp = G.player.maxHp; G.player.facing = Math.PI; G.player.vx = 0; G.player.vz = 0; G.player.atkCd = 0;
  G.roomNow = 0; G.rooms.forEach(r => { r.visited = r.id === 0; r.cleared = false; });
  G.chests.forEach(c => { c.opened = false; if (c.mesh) c.mesh.visible = true; });
  try { dgResetGimmicks(); } catch (e) {}
  spawnMobsForRun();
  if (G.boss) {
    G.scene.remove(G.boss.group);
    G.boss.mixer?.stopAllAction();
    G.boss.mats.forEach(material => material.dispose());
    G.boss.glow.material.dispose();
  }
  if (G.teleRing) G.teleRing.visible = false;
  G.boss = makeBoss();
  W.dungeonResetCam(); if (G.player.maxHp < 180) { G.player.maxHp = 180; } G.player.hp = G.player.maxHp;
  { const _pd0 = window.innerWidth / window.innerHeight < 0.85 ? 17.2 : 15.2; G.camDist = _pd0; const _pp = Math.sin(0.96); G.cam.position.set(entry.x, 1.35 + _pp * _pd0, entry.z + Math.cos(0.96) * _pd0); }
  G.strike = { combo: 0 }; G.lastStrike = ''; G.skillCd = 0; G.dodgeCd = 0; G.dodgeT = 0; G._inX = G._inZ = 0; G.heroReactT = 0; G.heroSquash = 0; G.combo = 0; G.comboT = 0; G.bestCombo = 0;
  if (G.hero) { try { G.hero.dispose?.(); G.scene.remove(G.hero.group); } catch (e) {} }
  G.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null;
  if (G.hero) { G.scene.add(G.hero.group); G.hero.group.position.set(G.player.x, 0, G.player.z); }
  try { window.GameAudio && window.GameAudio.setMood && window.GameAudio.setMood('dungeon'); if (!(opt && opt.nextFloor)) { window.GameAudio && window.GameAudio.door && window.GameAudio.door(); } } catch (e) {}
  G._mapInit = false; G.mapBig = false; G.bossCam = 0; G._bossIntroDone = false; G.bossIntro = null; G.camShake = 0; if (G._bossRageAura) { try { dgDropAura(G._bossRageAura); } catch (e) {} G._bossRageAura = null; } if (G._bossGoldAura) { try { dgDropAura(G._bossGoldAura); } catch (e) {} G._bossGoldAura = null; } { const ui = document.getElementById('dungeonUI'); if (ui) ui.classList.remove('map-open'); }
  /* v112: 다음 층 이동 — 깔끔한 1줄 토스트 `N층 · <바이옴>` (descendFloor의 기존 토스트 직후 같은 슬롯에서 교체) */
  if (opt && opt.nextFloor) {
    try {
      if (G._floorToastTimer) { clearTimeout(G._floorToastTimer); G._floorToastTimer = null; }
      const _tf = _fl, _th = (G.theme && G.theme.ko) || '';
      const _flabel = W.dungeonFloorLabel ? W.dungeonFloorLabel(_tf) : { label: _tf + '층' + (_th ? ' · ' + _th : '') };
      G._floorToastTimer = setTimeout(function(){
        G._floorToastTimer = null;
        if (G.state !== 'play' || G.floor !== _tf) return;
        const msg = _flabel.label;
        G._lastFloorToast = { floor: _tf, text: msg, theme: _th };
        try { if (D.UI && D.UI.toast) D.UI.toast(msg, 'good'); } catch (e) {}
      }, 20);
    } catch (e) {}
  }
  return { ok: true, floor: _fl, theme: (G.theme && G.theme.ko) || '', rooms: G.rooms.length, entry: { x: entry.x, z: entry.z }, span: { x: 170, z: 210 }, mobs: G.mobs.length };
};
W.exitDungeon = function(){
  if (G.state !== 'play' && G.state !== 'clear' && G.state !== 'down' && G.state !== 'victory') return;
  G.state = 'idle';
  /* v112: 던전 종료 — 남은 예고 링·배너·오라·히트스톱·층 토스트 타이머 정리 */
  dgClearBossCue(G);
  /* v151: 귀환 포탈·승리 연출·쓰러짐 상태 정리 */
  dgClearPortal(); G.victory = null; G.downInfo = null; G.slowmoT = 0; G.returning = null;
  try { window.GameAudio && window.GameAudio.setMood && window.GameAudio.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
};

/* ================================================================ v151 (#66951·#66963): 승리 연출 · 클리어 카드 · 귀환 포탈 · 쓰러짐 · 3D 돌가시/Kenney 스파이크 */
function dgShowClearCard(res){
  try { if (typeof W.onDungeonClear === 'function') W.onDungeonClear(res); } catch (e) {}
}
function dgTickVictory(rdt){
  const g = G; const v = g && g.victory; if (!v || v.shown) return v || null;
  v.t += (rdt || 0);
  if (v.t >= (v.dur || 0.8)) {
    v.shown = true;
    if (g.state === 'victory') g.state = 'clear';
    dgSpawnReturnPortal();
    dgShowClearCard(v.res || g.bossResult);
  }
  return v;
}
/* 보스 방 3D 귀환 포탈 — TorusGeometry 아치 프레임 + 토러스 소용돌이 코일 + Kenney 스프라이트 + 딥틸/골드 라벨 배지 (평면 원판·링 0) */
function dgPortalBadgeTex(){
  try {
    const c = document.createElement('canvas'); c.width = 512; c.height = 148; const x = c.getContext && c.getContext('2d'); if (!x) return null;
    const rr = function(rx, ry, w, h, r){ r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(rx + r, ry); x.lineTo(rx + w - r, ry); x.quadraticCurveTo(rx + w, ry, rx + w, ry + r); x.lineTo(rx + w, ry + h - r); x.quadraticCurveTo(rx + w, ry + h, rx + w - r, ry + h); x.lineTo(rx + r, ry + h); x.quadraticCurveTo(rx, ry + h, rx, ry + h - r); x.lineTo(rx, ry + r); x.quadraticCurveTo(rx, ry, rx + r, ry); x.closePath(); };
    rr(10, 10, 492, 128, 34); x.fillStyle = 'rgba(9,48,44,.94)'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#FFC94A'; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 50px Jalnan, Jua, sans-serif'; x.fillStyle = '#FFF7E6'; x.fillText('마을 귀환 포탈', 256, 58);
    x.font = '800 27px Jalnan, Jua, sans-serif'; x.fillStyle = '#FFD98A'; x.fillText('들어가면 마을로 돌아가요', 256, 108);
    const t = new THREE.CanvasTexture(c); try { t.encoding = THREE.sRGBEncoding; } catch (e) {}
    return t;
  } catch (e) { return null; }
}
function dgSpawnReturnPortal(){
  const g = G; if (g.portal && g.portal.active) return g.portal;
  const room = (g.rooms && g.rooms[11]) || { x: 0, z: -84, r: 36 };
  const px = room.x, pz = room.z - 15;      /* 보스 방 북쪽 */
  const portal = { active: true, visible: true, x: px, z: pz, r: 2.0, group: null, t: 0, used: false, chest: null };
  g.portal = portal;
  try {
    if (THREE && g.scene && THREE.Group) {
      const grp = new THREE.Group(); grp.position.set(px, 0, pz); grp.name = 'dgReturnPortal';
      /* 3D 아치 프레임 (Torus) — 평면 원판·링 0 */
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x0d7a70, roughness: 0.45, metalness: 0.55, emissive: 0x1a8a7c, emissiveIntensity: 0.85 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc94a, roughness: 0.32, metalness: 0.7, emissive: 0xffa020, emissiveIntensity: 0.6 });
      const frame = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.24, 12, 48), frameMat); frame.position.y = 2.55; grp.add(frame);
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.08, 10, 44), goldMat); innerRing.position.y = 2.55; grp.add(innerRing);
      /* 발광 소용돌이 — 3D 토러스 코일 + Kenney 스프라이트 (평면 디스크 아님) */
      const swirl = new THREE.Group(); swirl.position.set(0, 2.55, 0); grp.add(swirl);
      const coils = [];
      for (let k = 0; k < 5; k++) {
        const cr = 1.58 - k * 0.3;
        const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(k % 2 ? 0x7fe8ff : 0x4fd0ff).convertSRGBToLinear(), transparent: true, opacity: 0.72 - k * 0.08, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
        const c = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.035, 6, 36), cm); c.position.z = 0.06 * k - 0.12; c.userData.spin = (k % 2 ? -1 : 1) * (1.4 + k * 0.7); swirl.add(c); coils.push(c);
      }
      const A = (W.ASSETS && W.ASSETS.vfx) || {};
      const stex = A.twirl_01 || A.circle_03 || A.magic_01 || null;
      const sprites = [];
      /* v165: 평면 빌보드 8장 → 3D 로우폴리 결정 조각(4각 원뿔) 8개 — 궤도·투명도 애니메이션 유지 */
      if (stex) {
        const shardGeo = new THREE.ConeGeometry(0.11, 0.4, 4);
        for (let k = 0; k < 8; k++) {
          const a = k / 8 * TAU;
          const sm = new THREE.MeshBasicMaterial({ color: k % 2 ? 0x8feaff : 0xbff6ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
          const sp = new THREE.Mesh(shardGeo, sm);
          sp.userData = { a: a, rr: 0.35 + (k % 4) * 0.34, spd: 1.6 + (k % 3) * 0.5 }; sp.position.set(Math.cos(a) * sp.userData.rr, 2.55 + Math.sin(a) * sp.userData.rr, 0.16); sp.scale.setScalar(0.8); sp.renderOrder = 5; grp.add(sp); sprites.push(sp);
        }
      }
      const light = new THREE.PointLight(0x5fd8ff, 2.4, 22, 1.6); light.position.set(0, 2.5, 0.6); grp.add(light);
      /* 고대비 딥틸/골드 상호작용 배지 — v165: 빌보드 Sprite → 3D 텍스트 판(양면 복제 상자) + 카메라 방향 회전(3D 빌보드) */
      const badgeTex = dgPortalBadgeTex(); if (badgeTex) { const bsp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.33, 0.05), new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, depthWrite: false, toneMapped: false })); bsp.position.set(0, 5.55, 0); bsp.renderOrder = 9; grp.add(bsp); portal.badge = bsp; }
      g.scene.add(grp);
      portal.group = grp; portal.swirl = swirl; portal.sprites = sprites; portal.light = light; portal.coils = coils; portal.frame = frame;
    }
  } catch (e) { portal.visErr = String((e && e.message) || e); }
  /* 포탈 옆 보너스 황금 보물 상자 (기존 상자 시스템 재사용) */
  try {
    const cx = px + 4.2, cz = pz + 0.6; let m = null;
    if (W.ASSETS && W.ASSETS.kk && W.ASSETS.kk.chest_gold && W.cloneGltf) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 2.0, ry: 0.5, center: true }); if (g.scene) g.scene.add(o.model); o.model.position.set(cx, 0, cz); m = o.model; }
    if (!m && THREE && g.scene) { m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.3), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.6, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.5 })); m.position.set(cx, 0.65, cz); g.scene.add(m); }
    const ch = { x: cx, z: cz, opened: false, mesh: m, room: 11, bonus: true };
    if (!g.chests.some(c => c.bonus)) g.chests.push(ch);
    portal.chest = ch; g.portalChest = ch;
  } catch (e) {}
  return portal;
}
function dgClearPortal(){
  const g = G; const p = g.portal; if (!p) return;
  try { if (p.group && p.group.parent) p.group.parent.remove(p.group); } catch (e) {}
  try { if (p.chest) { if (p.chest.mesh && p.chest.mesh.parent) p.chest.mesh.parent.remove(p.chest.mesh); g.chests = (g.chests || []).filter(c => c !== p.chest); } } catch (e) {}
  g.portal = null; g.portalChest = null;
}
function dgUpdatePortal(dt){
  const p = G.portal; if (!p || !p.active) return;
  p.t += dt || 0; const t = p.t;
  if (p.swirl) p.swirl.rotation.z = t * 0.6;
  if (p.coils) for (const c of p.coils) { c.rotation.z += (dt || 0) * c.userData.spin; }
  if (p.sprites) for (const sp of p.sprites) { const ud = sp.userData; const a = ud.a + t * ud.spd; sp.position.set(Math.cos(a) * ud.rr, 2.55 + Math.sin(a) * ud.rr, 0.18); sp.material.opacity = 0.55 + 0.3 * Math.sin(t * 4 + ud.a * 2); }
  if (p.badge && G.cam && G.cam.position) p.badge.rotation.y = Math.atan2(G.cam.position.x - p.x, G.cam.position.z - p.z);   /* v165: 3D 배지 판을 카메라 쪽으로 */
  if (p.light) p.light.intensity = 2.2 + 0.5 * Math.sin(t * 3.2);
  if (p.frame) p.frame.rotation.z = Math.sin(t * 0.8) * 0.03;
}
function dgPortalTick(){
  const p = G.portal; if (!p || !p.active || p.used) return { entered: false, active: false };
  if (G.state !== 'play') return { entered: false, state: G.state };
  const pl = G.player; if (!pl) return { entered: false };
  const d = Math.hypot(pl.x - p.x, pl.z - p.z);
  if (d <= p.r) { p.used = true; const ok = dgReturnToTown('portal'); return { entered: true, ok: ok, dist: +d.toFixed(2) }; }
  return { entered: false, dist: +d.toFixed(2) };
}
function dgReturnToTown(reason){
  const g = G; if (!g || (g.state !== 'play' && g.state !== 'clear' && g.state !== 'victory' && g.state !== 'down')) return false;
  g.returning = { reason: reason || 'portal', t: +(g.t || 0).toFixed(2) };
  try {
    if (D.app && typeof D.app.exitDungeon === 'function') { D.app.exitDungeon(); return true; }
    if (typeof W.exitDungeon === 'function') { W.exitDungeon(); return true; }
  } catch (e) {}
  return false;
}
/* v151 (#66951): 플레이어가 쓰러졌을 때 — 조용히 입구로 튕기지 않고 `쓰러졌어요` 모달로 선택지 제공 */
function dgPlayerDown(cause){
  const g = G; const p = g && g.player; if (!g || !p) return false;
  if (g.state !== 'play') return false;
  dgClearRageWarn(g);
  if (g.teleRing) g.teleRing.visible = false;
  if (g.boss) { g.boss.tele = null; g.boss.counterUsed = false; }
  p.vx = 0; p.vz = 0; p.hp = 0;
  g.state = 'down';
  g.downInfo = { cause: cause || 'hit', room: g.roomNow, floor: g.floor || 1, t: +(g.t || 0).toFixed(2) };
  try { window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {}
  let modal = false;
  try { if (typeof W.onDungeonDown === 'function') { W.onDungeonDown(g.downInfo); modal = true; } } catch (e) {}
  if (!modal) { try { if (D.UI && D.UI.toast) D.UI.toast('쓰러졌어요… 다시 도전할 수 있어요!', 'warn'); } catch (e) {} }
  try { if (D.UI && D.UI.refreshHud) D.UI.refreshHud(); } catch (e) {}
  return true;
}
W.dungeonRevive = function(){
  const g = G; const p = g && g.player;
  if (!g || !p || g.state !== 'down') return { ok: false, reason: 'state', state: g ? g.state : 'none' };
  p.hp = p.maxHp; const en = g.rooms[0]; p.x = en.x; p.z = en.z - 2; p.vx = 0; p.vz = 0; p.jumpY = 0; p.jumpVy = 0;
  g.roomNow = 0; g.combo = 0; g.comboT = 0;
  const B = g.boss; if (B && B.alive) { B.hp = Math.min(B.maxHp, B.hp + 12); resetGuardian(B); }
  for (const q of (g.mobs || [])) { if (q.alive) { q.aggro = false; q.x = q.homeX; q.z = q.homeZ; q.atkCd = 1.2; q.windup = 0; q.swingT = 0; setMobTele(q, false, 0); } }
  dgClearRageWarn(g); if (g.teleRing) g.teleRing.visible = false;
  g.state = 'play'; g.downInfo = null; g.hitFx = 0; g.hurtFxT = 0;
  try { if (D.UI && D.UI.toast) D.UI.toast('입구에서 다시 일어났어요!', 'good'); } catch (e) {}
  try { if (D.UI && D.UI.refreshHud) D.UI.refreshHud(); } catch (e) {}
  return { ok: true };
};
/* 3D 돌가시 버스트 — 예고 폭발 순간 바닥에서 솟구쳐 가라앉는다 */
function dgSpawnRockBurst(x, z, radius, opt){
  opt = opt || {};
  try {
    const sc = G.scene; if (!sc || !THREE || !THREE.ConeGeometry) return null;
    if (!G.rockBursts) G.rockBursts = [];
    while (G.rockBursts.length >= 3) { const old = G.rockBursts.shift(); try { if (old.group.parent) old.group.parent.remove(old.group); old.geo.dispose(); old.mat.dispose(); } catch (e) {} }
    const count = Math.max(4, Math.min(26, opt.count || 14));
    const inner = +opt.innerK || 0; const r = Math.max(1, radius || 4);
    const geo = new THREE.ConeGeometry(1, 1, 5); geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: opt.hot ? 0x5d5560 : 0x4a4f5c, roughness: 0.72, metalness: 0.12, flatShading: true, emissive: opt.hot ? 0x7a1a08 : 0x000000, emissiveIntensity: opt.hot ? 0.55 : 0, envMapIntensity: 0.2 });
    const group = new THREE.Group(); group.position.set(x, 0, z);
    const spikes = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (i % 3) * 0.31;
      const rr = r * (inner + (1 - inner) * Math.pow(0.16 + 0.84 * ((i * 37 % 100) / 100), 0.72));
      const h = (opt.h || 1.5) * (0.7 + 0.62 * ((i * 53 % 100) / 100));
      const w = 0.22 + 0.15 * ((i * 17 % 100) / 100);
      const m = new THREE.Mesh(geo, mat);
      const delay = 0.09 * ((i * 29 % 100) / 100);
      m.position.set(Math.cos(a) * rr, -h, Math.sin(a) * rr);
      m.scale.set(w, h, w);
      m.rotation.set(Math.cos(a) * 0.2, a, Math.sin(a) * 0.2);
      m.visible = false; group.add(m);
      spikes.push({ m: m, h: h, delay: delay });
    }
    sc.add(group);
    const rec = { group: group, geo: geo, mat: mat, spikes: spikes, t: 0, life: opt.life || 0.62 };
    G.rockBursts.push(rec);
    return rec;
  } catch (e) { return null; }
}
function dgUpdateRockBursts(dt){
  const arr = G.rockBursts; if (!arr || !arr.length) return;
  for (let i = arr.length - 1; i >= 0; i--) {
    const b = arr[i]; b.t += dt || 0;
    const u = b.t / b.life;
    for (const sp of b.spikes) {
      const lu = clamp((b.t - sp.delay) / Math.max(0.08, b.life * 0.42), 0, 1);
      const inU = lu < 0.34 ? (lu / 0.34) : 1;
      const outU = u > 0.72 ? clamp((u - 0.72) / 0.28, 0, 1) : 0;
      const up = Math.sin(Math.min(1, inU) * Math.PI / 2);
      sp.m.visible = lu > 0;
      sp.m.position.y = -sp.h * (1 - up) - sp.h * outU;
      sp.m.scale.y = sp.h;
    }
    if (u >= 1) {
      try { if (b.group.parent) b.group.parent.remove(b.group); b.geo.dispose(); b.mat.dispose(); } catch (e) {}
      arr.splice(i, 1);
    }
  }
}
/* Kenney 불꽃·충격 스파크 스프라이트 (flare/flame/spark) — 예고 폭발·보스 격파 순간 */
function dgKenneyFlash(x, z, radius, opt){
  opt = opt || {};
  try {
    const sc = G.scene; if (!sc || !THREE) return 0;
    const A = (W.ASSETS && W.ASSETS.vfx) || {};
    const pick = function(names){ for (let i = 0; i < names.length; i++) if (A[names[i]]) return A[names[i]]; return null; };
    const r = Math.max(1.5, radius || 4);
    const defs = [
      { tex: pick(['flare_01', 'light_01']), col: opt.color != null ? opt.color : 0xffc46a, s0: r * 0.9, s1: r * 2.0, life: 0.36, y: 0.5, delay: 0 },
      { tex: pick(['flame_02', 'flame_05']), col: 0xff7a3a, s0: r * 0.5, s1: r * 1.25, life: 0.42, y: 0.9, delay: 0.02, ox: r * 0.28 },
      { tex: pick(['flame_02', 'flame_05']), col: 0xffb04a, s0: r * 0.42, s1: r * 1.05, life: 0.4, y: 0.8, delay: 0.05, ox: -r * 0.3 },
      { tex: pick(['spark_07', 'spark_04', 'spark_01']), col: 0xfff2c4, s0: r * 0.4, s1: r * 1.2, life: 0.3, y: 1.1, delay: 0, oz: r * 0.2 }
    ];
    let n = 0;
    if (!G.flashFx) G.flashFx = [];
    for (const d of defs) {
      if (!d.tex) continue;
      /* v165: Kenney 빌보드 Sprite 4장 → 3D 로우폴리 로우폴리 발광 원뿔 플래시(색·확장·페이드 동일) */
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, d.col === 0xfff2c4 ? 4 : 6), new THREE.MeshBasicMaterial({ color: d.col, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
      sp.position.set(x + (d.ox || 0), d.y, z + (d.oz || 0)); sp.scale.setScalar(d.s0); sp.renderOrder = 8;
      sc.add(sp);
      G.flashFx.push({ sp: sp, t: -(d.delay || 0), life: d.life, s0: d.s0, s1: d.s1, rot: (Math.random() - 0.5) * 2 });
      n++;
    }
    return n;
  } catch (e) { return 0; }
}
function dgUpdateFlashFx(dt){
  const arr = G.flashFx; if (!arr || !arr.length) return;
  for (let i = arr.length - 1; i >= 0; i--) {
    const f = arr[i]; f.t += dt || 0;
    if (f.t < 0) { f.sp.material.opacity = 0; continue; }
    const u = Math.min(1, f.t / f.life);
    const e = 1 - Math.pow(1 - u, 2.2);
    f.sp.scale.setScalar(f.s0 + (f.s1 - f.s0) * e);
    f.sp.material.opacity = 0.95 * Math.pow(1 - u, 1.4);
    if (f.sp.isMesh) f.sp.rotation.y += f.rot * (dt || 0); else f.sp.material.rotation += f.rot * (dt || 0);
    if (u >= 1) { try { if (f.sp.parent) f.sp.parent.remove(f.sp); f.sp.material.dispose(); } catch (e) {} arr.splice(i, 1); }
  }
}
/* v151 (#66845): 던전 스킬 피해 — 반경/부채꼴 내 몹·보스 타격 (v143 스킬 라우팅용) */
W.dungeonDealAoe = function(x, z, r, dmg, opts){
  const G2 = G; opts = opts || {};
  const out = { mobs: 0, boss: false, bossDmg: 0, killed: 0, total: 0 };
  if (!G2 || G2.state !== 'play' || !G2.player) return out;
  const fcs = opts.facing != null ? opts.facing : G2.player.facing;
  const fx = Math.sin(fcs), fz = Math.cos(fcs);
  const arc = opts.arc; const knock = +opts.knock || 0; const d = Math.max(0, +dmg || 0);
  for (const m of (G2.mobs || [])) {
    if (!m.alive) continue;
    const dx = m.x - x, dz = m.z - z; const dist = Math.hypot(dx, dz) || 0.0001;
    if (dist > r + 0.7) continue;
    if (arc != null && dist > 1.0 && (dx * fx + dz * fz) / dist < arc) continue;
    if (opts.seen && opts.seen.has(m)) continue;
    if (opts.seen) opts.seen.add(m);
    if (knock > 0) { const nx = m.x + dx / dist * knock, nz = m.z + dz / dist * knock; if (G2.canWalk(nx, m.z)) m.x = nx; if (G2.canWalk(m.x, nz)) m.z = nz; }
    if (d > 0) { const wasAlive = m.alive; damageMob(m, Math.max(1, Math.round(d)), opts.color || 0xfff0b0); out.mobs++; out.total += d; if (wasAlive && !m.alive) out.killed++; }
    else out.mobs++;
  }
  const B = G2.boss;
  if (B && B.alive && B.state !== 'sleep' && d > 0) {
    const dx = B.x - x, dz = B.z - z; const dist = Math.hypot(dx, dz);
    if (dist <= r + 2.6 && !(arc != null && dist > 2.4 && (dx * fx + dz * fz) / dist < arc)) {
      out.bossDmg = Math.max(1, Math.round(d)); out.boss = true; out.total += out.bossDmg;
      W.dungeonHitBoss(out.bossDmg);
    }
  }
  return out;
};

/* ---------------- 보스 피해 / 던전 액션 ---------------- */
W.dungeonHitBoss = function(dmg){
  const B = G.boss; if (!B || !B.alive) return null;
  /* v44(?v=44): 보스 타격 → Sticky Target Lock (#47938) */
  try { if (W.lockTarget) { const _cur = W.getLockedTarget ? W.getLockedTarget('dungeon') : null; if (!_cur || _cur === B) W.lockTarget('dungeon', B); } } catch (e) {}
  /* v49: 반격 창(기절 직후 첫 타격)에 1회 +25% — 던전 수호자 카운터 */
  if (B.state === 'stun' && !B.counterUsed && dmg > 0) {
    B.counterUsed = true;
    dmg = Math.round(dmg * 1.25);
    D.UI?.toast?.('반격! 피해 +25%', 'good');
  }
  B.hp = Math.max(0, B.hp - dmg); B.flashT = 0.16; { G.combo = (G.combo || 0) + 1; G.comboT = 1.6; G.bestCombo = Math.max(G.bestCombo || 0, G.combo); } try { if (D.UI && D.UI.say) { if (B.hp <= 0) D.UI.say('boss:die', '크아악… 성역이…!', B.x, 9.4, B.z, G.cam, 2.2); else if (B.hp / B.maxHp < 0.25) D.UI.say('boss:low', '말도 안 돼…!', B.x, 9.4, B.z, G.cam, 1.8); } } catch (e) {}
  B.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1; } });
  addFloatD('-' + dmg, B.x, 5.6, B.z, '#ffe033', true);
  if (G.fx) G.fx.burst(B.x, 3.0, B.z, { color: 0xffd45e, count: 16, speed: 4.2, up: 3.2, size: 0.4, life: 0.6, tex: 'star' });
  try { if (G.scene) dgSakHit(G.scene, B.x + rand2(-0.8, 0.8), 2.8 + rand2(-0.5, 1.2), B.z + rand2(-0.8, 0.8), { heavy: true, crit: Math.random() < 0.25, pal: 'impact_amber', size: 3.6 }); } catch (e) {}
  try { window.GameAudio && window.GameAudio.clash && window.GameAudio.clash({ heavy: true, vol: 0.85 }); } catch (e) {}
  if (B.hp <= 0) {
    /* v151 (#66951·#66963): 보스 격파 — 절대 조용히 입구로 쫓아내지 않는다.
       0.8s 승리 연출(슬로모·3D 폭발·팡파르) → `던전 클리어!` 보상 카드 + 보스 방 귀환 포탈 개방 */
    dgClearBossCue(G); G.bossIntro = null;
    B.alive = false; B.state = 'dead'; B.t = 0;
    G.state = 'victory';
    G.slowmoT = 0.8; G.camShake = Math.max(G.camShake || 0, 0.9); G.hitstopT = Math.max(G.hitstopT || 0, 0.07);
    G.dodgeT = Math.max(G.dodgeT || 0, 1.2);
    /* 보스 방에 남은 졸개는 조용히 쓰러뜨려 승리 연출에 집중 */
    for (const q of (G.mobs || [])) { if (q.alive && q.room === 11) { q.alive = false; q.dying = true; q.dieT = 0.7; q.state = 'die'; if (q.acts && q.acts.die) { try { q.acts.die.reset(); q.acts.die.setLoop(THREE.LoopOnce, 1); q.acts.die.clampWhenFinished = true; q.acts.die.play(); q.cur = 'die'; } catch (e) {} } } }
    const res = D.dungeonBossReward(G.floor); G.bossResult = res; /* v84: 층 스케일 보상 */
    let xpGain = 0;
    try { const _xp = 40 * Math.max(1, G.floor | 0); xpGain = _xp; const xr = D.addHeroXp ? D.addHeroXp(_xp) : null; if (xr && xr.ups && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xr.lvl, 'good'); } catch (e) {}
    G.clearStats = { floor: G.floor || 1, time: Math.round(G.t || 0), combo: G.bestCombo || G.combo || 0, bestCombo: G.bestCombo || 0, xp: xpGain, chests: (G.runRewards && G.runRewards.chests) || 0, runCoins: (G.runRewards && G.runRewards.coins) || 0, kills: (G.runRewards && G.runRewards.mobs) || 0 };
    G.victory = { t: 0, dur: 0.8, shown: false, res: res };
    try { if (G.scene) { dgSak(G.scene, 'ko_finisher', { x: B.x, y: 3.4, z: B.z, pal: 'crimson_fury', size: 10.5 }); dgSak(G.scene, 'ground_slam', { x: B.x, y: 1.2, z: B.z, pal: 'impact_amber', size: 12 }); } } catch (e) {}
    try { const V14 = D.V144VFX; if (V14 && G.scene) { if (V14.ultimate) V14.ultimate(G.scene, { cls: (D.game && D.game.hero && D.game.hero.cls) || 'knight', x: B.x, z: B.z, facing: 0, color: 0xffd45e, ko: '', life: 1.0 }); if (V14.shockwave) V14.shockwave(G.scene, B.x, B.z, { color: 0xffe08a, r0: 0.6, r1: 8.5, life: 0.6, y: 0.6 }); } } catch (e) {}
    if (G.fx) { for (let i = 0; i < 7; i++) G.fx.burst(B.x + rand2(-3, 3), 2.0 + Math.random() * 2, B.z + rand2(-3, 3), { color: [0xffd45e, 0xb08cff, 0x8fd3ff][i % 3], count: 22, speed: 4.6, up: 4.2, size: 0.46, life: 1.1, tex: 'star' }); }
    dgKenneyFlash(B.x, B.z, 7.5, { color: 0xffd45e });
    dgSpawnRockBurst(B.x, B.z, 7.2, { count: 20, h: 1.9, hot: false, life: 0.85 });
    /* v152: LowPolyVFX — 보스 격파 순간 각진 3D 황금 폭발·지면 가시·연기·빛기둥 */
    try {
      const LPV = dgLP();
      if (LPV && G.scene) {
        LPV.attach(G.scene);
        const b = LPV.burst({ x: B.x, y: 0.3, z: B.z }, 'holy', { density: 2.0, size: 1.9, power: 1.35, life: 1.15, groundY: 0 });
        const sp = LPV.spikes({ x: B.x, y: 0, z: B.z }, { count: 18, radius: 6.4, height: 2.0, width: 1.2, life: 0.95, stagger: 0.16, colors: [0xffd45e, 0xfff4c2, 0xb08cff], groundY: 0 });
        const sm = LPV.smoke({ x: B.x, y: 0.5, z: B.z }, { count: 12, size: 1.6, spread: 3.0, power: 1.4, life: 1.0, colors: [0xe8dcc0, 0xcbb894] });
        const pl = LPV.pillar({ x: B.x, y: 0.05, z: B.z }, { radius: 1.5, height: 10.5, life: 1.0, color: 0xffd45e, color2: 0xfff4c2, opacity: 0.8, segments: 7, spin: 0.7 });
        G.lastLp = { where: 'bossKill', theme: 'holy', x: +B.x.toFixed(1), z: +B.z.toFixed(1), burst: b ? b.total | 0 : 0, spikes: sp | 0, smoke: sm | 0, pillar: pl ? 1 : 0 };
      }
    } catch (e) {}
    try { if (window.GameAudio) { if (window.GameAudio.bossFanfare) window.GameAudio.bossFanfare(); else if (window.GameAudio.victory) window.GameAudio.victory(); } } catch (e) {}
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('victory', { src: 'dg.bossClear', shake: 5, flash: '#ffe066', flashOp: 0.18 }); else if (D.game && D.game.settings && D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate([30, 40, 70]); } catch (e) {}
    try { if (D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.38, intensity: 0.8, color: '#F4B63F', kind: 'flare', sound: 'boom', spread: 0.55 }); } catch (e) {}
    try { W.spawnWildPets && W.spawnWildPets(); } catch (e) {}
    return res;
  }
  return null;
};
function addFloatD(text, x, y, z, color, big){ if (G.fx) G.fx.ring(x, z, { color: 0xffe08a, r0: 0.2, r1: 1.4, life: 0.35 }); G.lastFloat = { text, t: 0 }; }

const _DG_SPOT = ['누구냐!', '침입자다!', '여긴 못 들어와!'];
const _DG_HIT = ['크악!', '아야!', '덤벼!', '으르렁!'];
const _DG_LOW = ['살려줘…!', '버틸 수가 없어…', '으악 도망쳐!'];
const _DG_DIE = ['크윽…', '으악…!', '꺄악…'];
function dgSay(m, kind){
  /* v151: 몹 HP 바(enemyHpLayer · 머리 위 h+0.34)와 말풍선이 겹치지 않게 말풍선 앵커를 h+1.15 로 분리 */
  try { if (!D.UI || !D.UI.say || !G.cam) return; const arr = kind === 'spot' ? _DG_SPOT : kind === 'low' ? _DG_LOW : kind === 'die' ? _DG_DIE : _DG_HIT; const key = 'dg' + m.idx + ':' + kind; D.UI.say(key, arr[(Math.random() * arr.length) | 0], m.x, (m.RT ? m.RT.h : 1.4) + 1.15, m.z, G.cam, 1.7); } catch (e) {}
}
/* v9.9: 해골 공격 예고 연출 헬퍼 — 붉은 바닥 링 + 붉은 발광 틴트 */
function mobBaseEmissive(m){ const el = m.RT.elite; return { hex: el ? 0xaa1a1a : (m.role === 'mage' ? 0x6a2aff : 0x000000), i: el ? 0.8 : (m.role === 'mage' ? 0.7 : 0) }; }
function setMobTele(m, on, u){
  try {
    const RTd = m.RT || {}; const tR = RTd.teleR || 2.0; const tCol = RTd.teleCol || 0xff4a3a;
    if (!m.tele && on) {
      const g = new THREE.RingGeometry(tR * 0.72, tR, 30);
      m.tele = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: tCol, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      m.tele.rotation.x = -Math.PI / 2; m.tele.position.y = 0.09; m.tele.visible = false; m.group.add(m.tele);
    }
    if (m.tele) { m.tele.visible = !!on; if (on) { m.tele.material.color.setHex(tCol); m.tele.scale.setScalar(0.55 + 0.45 * (u || 0)); m.tele.material.opacity = 0.28 + 0.5 * (u || 0); } }
    if (m.mats) m.mats.forEach(mm => { if (mm && mm.emissive) { if (on) { mm.emissive.setHex(tCol); mm.emissiveIntensity = 0.55 + 0.6 * (u || 0); } else { const b = mobBaseEmissive(m); mm.emissive.setHex(b.hex); mm.emissiveIntensity = b.i; } } });
    m._tintOn = !!on;
  } catch (e) {}
}
function damageMob(m, dmg, col){
  if (!m || !m.alive) return false;
  /* v44(?v=44): 타격한 적을 Sticky Target Lock 으로 고정 (#47938) */
  try { if (W.lockTarget) { const _cur = W.getLockedTarget ? W.getLockedTarget('dungeon') : null; if (!_cur || _cur === m) W.lockTarget('dungeon', m); } } catch (e) {}
  m.hp = Math.max(0, m.hp - dmg); m.flashT = 0.14; m.aggro = true; { G.combo = (G.combo || 0) + 1; G.comboT = 1.5; G.bestCombo = Math.max(G.bestCombo || 0, G.combo); } if (m.hp <= 0) dgSay(m, 'die'); else if (m.hp / m.maxHp < 0.25) dgSay(m, 'low'); else if (Math.random() < 0.35) dgSay(m, 'hit');
  /* v51(#48935): 피격 리액션 모션(때때로) */
  if (m.hp > 0 && !m.windup && !m.swingT && m.acts.hit && Math.random() < 0.3 && m.cur !== 'hit') { try { m.acts.hit.reset(); m.acts.hit.timeScale = 1.8; m.acts.hit.play(); m.cur = 'hit'; } catch (e) {} }
  m.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1; } });
  if (G.fx) G.fx.burst(m.x, m.RT.h * 0.7, m.z, { color: col || 0xffe08a, count: 8, speed: 3.0, up: 2.0, size: 0.28, life: 0.35, tex: 'star' });
  try { if (dgThrottle('mobHurt', 70)) window.GameAudio && window.GameAudio.monsterHurt && window.GameAudio.monsterHurt(); } catch (e) {}
  if (m.hp <= 0) {
    m.alive = false; m.dying = true; m.dieT = 0.7; m.state = 'die';
    if (m.acts.die) { try { m.acts.die.reset(); m.acts.die.setLoop(THREE.LoopOnce, 1); m.acts.die.clampWhenFinished = true; m.acts.die.play(); m.cur = 'die'; } catch (e) {} }
    G.runRewards.mobs = (G.runRewards.mobs || 0) + 1;
    const gold = 4 + Math.floor(Math.random() * 8) + Math.floor(G.rooms[m.room].id * 1.5);
    /* v105: 던전 몹 드랍 — 코인 + 확률로 진화 사탕/물약/부적 */
    const dgDrops = [{ kind: 'coin', n: gold, on: (n) => { try { G.runRewards.coins += n; } catch (e) {} } }];
    if (Math.random() < 0.22) dgDrops.push({ kind: 'treat', n: 1 });
    if (Math.random() < 0.14) dgDrops.push({ kind: 'potion', n: 1 });
    if (Math.random() < 0.06) dgDrops.push({ kind: 'charm', n: 1 });
    if (W.Loot && W.Loot.drop) W.Loot.drop('dungeon', dgDrops, m.x, m.z); else { D.game.coins += gold; G.runRewards.coins += gold; }
    if (G.fx) G.fx.ring(m.x, m.z, { color: 0xffe08a, r0: 0.2, r1: 1.6, life: 0.35 });
    try { if (dgThrottle('mobDie', 70)) window.GameAudio && window.GameAudio.monsterDie && window.GameAudio.monsterDie(); } catch (e) {}
    /* v127: 방마다 "정리 완료" 토스트 남발 제거 — 정예 대장 방만 짧게 알림 */
    const rm = G.rooms[m.room]; if (rm && rm.mobs.every(q => !q.alive)) { rm.cleared = true; if (rm.type === 'miniboss' && D.UI && D.UI.toast) D.UI.toast('정예 대장 격파!', 'good'); }
    return true;
  }
  return false;
}
function hitMobsInRange(px, pz, range, arc, dmg){
  let hits = 0; const fx = Math.sin(G.player.facing), fz = Math.cos(G.player.facing);
  for (const m of G.mobs) {
    if (!m.alive) continue;
    const dx = m.x - px, dz = m.z - pz; const d = Math.hypot(dx, dz);
    if (d > range + 0.6) continue;
    if (arc && d > 0.8 && (dx * fx + dz * fz) / d < arc) continue;
    damageMob(m, dmg, 0xfff0b0); hits++;
  }
  return hits;
}

/* v9.5: 던전 수동 액션 (공격! · 기술! · 회피!) — 보스 + 잡몹 모두 타격 */
W.dungeonForceAttack = function(){
  const G2 = G; if (!G2 || G2.state !== 'play') return { ok: false };
  const p = G2.player; const B = G2.boss; const g = W.heroGear ? W.heroGear() : { atk: 12, range: 2.6 };
  if (p.atkCd > 0) return { ok: false, reason: 'cd', cd: p.atkCd };
  const range = (g.range || 2.6) + 0.6; const dmg = Math.max(6, Math.round((g.atk || 12) * 1.05));
  /* v10.8(#41579): 소프트 오토에임 — 5.5m 내 가장 가까운 적(잡몹/보스) 방향으로 스윙 전에 자동 회전 (v52: 조이스틱 입력 중이면 조이스틱 방향 우선) */
  const _aim = W.faceNearestEnemy ? W.faceNearestEnemy(5.5) : null;
  /* v52: 4연타 스윙 단계 (1 가로 → 2 대각/내려 → 3 올려 → 4 찌르기 피니시) — 모션·Sakuga·히트스파크 모두 단계별로 다르게 */
  { const _now = performance.now(); if (_now - (G2.lastAtkAt || 0) > 950) G2.swingCombo = 0; G2.swingCombo = ((G2.swingCombo || 0) % 4) + 1; G2.lastAtkAt = _now; }
  const _swStep = G2.swingCombo || 1;
  const mobHits = hitMobsInRange(p.x, p.z, range, 0.15, dmg);
  let hitBoss = false;
  if (B && B.alive && B.state !== 'sleep' && Math.hypot(B.x - p.x, B.z - p.z) < range + 2.2) {
    const st2 = W.heroDungeonStrike ? W.heroDungeonStrike(p.x, p.z, B.x, B.z, G2.strike || (G2.strike = { combo: 0 })) : { dmg, cd: 0.4 };
    if (st2) { p.atkCd = Math.max(0.40, st2.cd); G2.lastStrike = st2.text || ''; W.dungeonHitBoss(st2.dmg); hitBoss = true; } /* v92 시뮬: 로그 0.24s 난사 → 필드와 같은 0.40s 바닥(로그 보스 TTK 4.0s → 23.4s) */
  }
  try { if (G2.scene && !hitBoss) { const _dx = Math.sin(p.facing), _dz = Math.cos(p.facing); const _pal = (D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(g.cls) : 'azure_steel'; const _stp = _swStep - 1;
    const _k2 = g.cls === 'barbarian' ? (_swStep === 4 ? 'slash_spin' : 'slash_overhead') : g.cls === 'rogue' ? ['slash_cross', 'slash_horizontal', 'slash_rising', 'thrust_pierce'][_stp] : g.cls === 'mage' ? 'slash_rising' : g.cls === 'ranger' ? 'thrust_pierce' : ['slash_horizontal', 'slash_overhead', 'slash_rising', 'thrust_pierce'][_stp];
    const _pal2 = g.cls === 'knight' ? ['azure_steel', 'impact_amber', 'void_violet', 'crimson_fury'][_stp] : _pal;
    dgSak(G2.scene, _k2, { x: p.x + _dx * 1.3, y: 1.15, z: p.z + _dz * 1.3, pal: _pal2, size: Math.max(2.4, (g.range || 2.6) * [0.8, 0.9, 1.0, 1.2][_stp]), flip: _dx < -0.08, rot: _dx >= 0 ? 0.08 : -0.08 });
    if (_swStep === 4 && (g.cls === 'knight' || g.cls === 'barbarian')) dgSak(G2.scene, 'slash_cross', { x: p.x + _dx * 1.5, y: 1.3, z: p.z + _dz * 1.5, pal: 'impact_amber', size: Math.max(2.8, (g.range || 2.6) * 1.1), flip: _dx < -0.08 });
    for (const m of G2.mobs) { if (m.alive && Math.hypot(m.x - p.x, m.z - p.z) < range + 0.4) dgSakHit(G2.scene, m.x, 1.2, m.z, { pal: _pal2, size: _swStep === 4 ? 2.0 : 1.3, crit: _swStep === 4, heavy: _swStep === 4 }); } } } catch (e) {}
  if (G2.hero && G2.hero.attack) G2.hero.attack({ dur: 0.34, alt: Math.random() < 0.5, combo: _swStep });
  p.atkCd = Math.max(p.atkCd, g.cd || 0.3); G2.atkFxT = 0.2; G2.heroSquash = 0.5; G2.heroReactT = 0.3;
  if (mobHits || hitBoss) { try { if (dgThrottle('atkWhoosh', 70)) window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(1); } catch (e) {} try { if (dgThrottle('hitVib', 140)) { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse(hitBoss ? 'heavy' : 'hit', { src: 'dg.hit' }); else if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(14); } } catch (e) {} }
  const xp = hitBoss || mobHits ? (D.addHeroXp ? D.addHeroXp(2) : null) : null; if (xp && xp.ups && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl, 'good');
  return { ok: true, hit: mobHits > 0 || hitBoss, mobs: mobHits, boss: hitBoss, dmg, aim: _aim || null };
};
W.dungeonForceSkill = function(){
  const G2 = G; if (!G2 || G2.state !== 'play') return { ok: false };
  if ((G2.skillCd || 0) > 0) return { ok: false, reason: 'cd', cd: +G2.skillCd.toFixed(2) };
  const p = G2.player; const B = G2.boss; const g = W.heroGear ? W.heroGear() : { atk: 12, cls: 'knight', skill: '스킬' }; G2.skillCd = 6.0;
  /* v10.8(#41579): 스킬도 소프트 오토에임 */
  const _aim = W.faceNearestEnemy ? W.faceNearestEnemy(5.5) : null;
  if (G2.hero) { G2.hero.attack({ dur: 0.55, skill: true }); }
  G2.heroSquash = 0.7; G2.heroReactT = 0.5; G2.heroReactKind = 'victory';
  const col = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff;
  if (G2.fx) {
    G2.fx.ring(p.x, p.z, { color: col, r0: 0.6, r1: 7.5, life: 0.6 }); G2.fx.ring(p.x, p.z, { color: 0xffe033, r0: 0.4, r1: 4.6, life: 0.45 });
    G2.fx.burst(p.x + Math.sin(p.facing) * 2.2, 1.2, p.z + Math.cos(p.facing) * 2.2, { color: col, count: 36, speed: 4.8, up: 3.0, size: 0.42, life: 0.7, tex: 'star' });
  }
  try { if (G2.scene) { const _pal = (D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(g.cls) : 'azure_steel'; const _dx = Math.sin(p.facing), _dz = Math.cos(p.facing); dgSak(G2.scene, g.cls === 'barbarian' ? 'ground_slam' : g.cls === 'mage' ? 'slash_spin' : g.cls === 'ranger' ? 'slash_cross' : 'slash_spin', { x: p.x + _dx * 2.0, y: 1.3, z: p.z + _dz * 2.0, pal: _pal, size: 6.4 }); dgSak(G2.scene, 'critical_hit', { x: p.x + _dx * 2.0, y: 1.6, z: p.z + _dz * 2.0, pal: 'impact_amber', size: 4.4 }); } } catch (e) {}
  const dmg = Math.round((g.atk || 12) * 2.6);
  const mobHits = hitMobsInRange(p.x, p.z, 7.0, 0, dmg);
  let hit = mobHits > 0, bdmg = 0;
  if (B && B.alive && B.state !== 'sleep' && Math.hypot(B.x - p.x, B.z - p.z) < 10) { bdmg = dmg; W.dungeonHitBoss(dmg); hit = true; }
  G2.lastStrike = (g.skill || '스킬') + '!';
  if (D.UI) { if (D.UI.toast) D.UI.toast('★ ' + (g.skill || '스킬') + '!', 'good'); }
  try { window.GameAudio && window.GameAudio.ult && window.GameAudio.ult(); window.GameAudio && window.GameAudio.spell && window.GameAudio.spell(); } catch (e) {}
  try { if (dgThrottle('skillVib', 140)) { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('crit', { src: 'dg.skill', hitstop: 24 }); else if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(30); } } catch (e) {}
  const xp = D.addHeroXp ? D.addHeroXp(5) : null; if (xp && xp.ups && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl, 'good');
  return { ok: true, skill: g.skill, dmg, hit, mobs: mobHits, boss: bdmg > 0 };
};
W.dungeonDodge = function(){
  const G2 = G; if (!G2 || G2.state !== 'play') return { ok: false };
  if ((G2.dodgeCd || 0) > 0) return { ok: false, reason: 'cd' };
  const p = G2.player; const ix = G2._inX || 0, iz = G2._inZ || 0; let dx = ix, dz = iz; if (Math.hypot(dx, dz) < 0.2) { dx = -Math.sin(p.facing); dz = -Math.cos(p.facing); }
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const nx = p.x + dx * 3.6, nz = p.z + dz * 3.6;
  if (G2.canWalk(nx, p.z)) p.x = nx; if (G2.canWalk(p.x, nz)) p.z = nz;
  G2.dodgeCd = 1.0; G2.dodgeT = 0.2; G2.heroSquash = 0.6; G2.heroReactT = 0.25; G2._ghostTick = 0.085; if (G2.hero && G2.hero.dash) G2.hero.dash();
  /* v52: 깜빡임(visible/opacity 토글) 제거 → 반투명 잔상 고스트 + Sakuga dash_burst */
  try { if (W.spawnDashGhost) W.spawnDashGhost('dungeon', 2); } catch (e) {}
  if (G2.fx) G2.fx.burst(p.x, 0.25, p.z, { color: 0xf2e7cf, count: 10, speed: 1.8, up: 1.0, size: 0.34, life: 0.45, tex: 'smoke' });
  try { if (G2.scene) dgSak(G2.scene, 'dash_burst', { x: p.x, y: 0.42, z: p.z, pal: 'stone_dust', size: 2.8, flip: dx < -0.08 }); } catch (e) {}
  /* v170(#70835): 던전 회피 시전음 — skillSfx('dodge') 우선 · 없으면 GameAudio.roll 폴백 */
  try { var _vsd = (window.CPL && window.CPL.V143S) ? window.CPL.V143S.skillSfx : null; if (_vsd) _vsd('dodge', (D.game && D.game.hero && D.game.hero.cls) || (W.heroGear && W.heroGear() || {}).cls, ''); else window.GameAudio && window.GameAudio.roll && window.GameAudio.roll(); } catch (e) {}
  try { if (dgThrottle('dodgeVib', 120)) { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('tap', { src: 'dg.dodge', shake: 1.6, shakeMs: 70 }); else if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(12); } } catch (e) {}
  return { ok: true };
};

/* ---------------- 미니맵 (전체 방) ---------------- */
function getMapCanvas(){
  let c = document.getElementById('dungeonMinimap');
  if (!c) { const ui = document.getElementById('dungeonUI'); if (ui) { c = document.createElement('canvas'); c.id = 'dungeonMinimap'; ui.appendChild(c); } }
  return c;
}
/* ================================================================ v52(?v=54): 던전 지도 — 문서/도표 탈피, 진짜 게임 던전 맵 UI
   따뜻한 석판 타일 방(실제 방 크기·복도 폭·문 연결감) + 현재/탐험/미탐험/보스/보물 색 구분
   + 영웅 화살표 · 보스 해골 아이콘 · 보물 상자 아이콘 · 클리어 체크 배지 */
const DG_MAP_IMG = {};
function _dgMapImg(src){ if (!DG_MAP_IMG[src]) { const im = new Image(); im.src = src; DG_MAP_IMG[src] = im; } return DG_MAP_IMG[src]; }
function _dgRR(x, rx, ry, w, h, r){
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  x.beginPath(); x.moveTo(rx + r, ry); x.lineTo(rx + w - r, ry); x.quadraticCurveTo(rx + w, ry, rx + w, ry + r);
  x.lineTo(rx + w, ry + h - r); x.quadraticCurveTo(rx + w, ry + h, rx + w - r, ry + h); x.lineTo(rx + r, ry + h);
  x.quadraticCurveTo(rx, ry + h, rx, ry + h - r); x.lineTo(rx, ry + r); x.quadraticCurveTo(rx, ry, rx + r, ry); x.closePath();
}
function _dgMapDom(){
  const ui = document.getElementById('dungeonUI'); if (!ui) return null;
  let p = document.getElementById('dgMapPanel');
  if (!p) {
    p = document.createElement('div'); p.id = 'dgMapPanel'; p.className = 'dg-map-panel'; p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '<div class="dgm-head"><b>던전 지도</b><span id="dgMapProg">방 0 / 12</span><button type="button" id="dgMapClose" aria-label="지도 닫기">✕</button></div>' +
      '<div class="dgm-legend"><span><i class="sw cur"></i>현재</span><span><i class="sw done"></i>탐험</span><span><i class="sw new"></i>미탐험</span><span><img src="assets/artpack/mechanics/bomb_skull.webp" alt="">보스</span><span><img src="assets/items/p1/wooden-chest.webp" alt="">보물</span></div>' +
      '<div class="dgm-foot">지도를 탭하거나 ✕ 로 닫아요</div>';
    ui.appendChild(p);
    const cl = p.querySelector('#dgMapClose'); if (cl) cl.addEventListener('click', (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} if (W.dungeonToggleMap) W.dungeonToggleMap(); });
  }
  return p;
}
function drawDungeonMap(){
  const c = getMapCanvas(); if (!c) return;
  const big = !!G.mapBig; const dpr = 2; const cw = big ? 336 : 148, ch = big ? 336 : 148;
  if (c.width !== cw * dpr) { c.width = cw * dpr; c.height = ch * dpr; }
  const x = c.getContext('2d'); if (!x) return;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, cw, ch);
  const bossImg = _dgMapImg('assets/artpack/mechanics/bomb_skull.webp'); const chestImg = _dgMapImg('assets/items/p1/wooden-chest.webp');
  // 전체 방 경계
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  G.rooms.forEach(r => { minX = Math.min(minX, r.x - r.r); maxX = Math.max(maxX, r.x + r.r); minZ = Math.min(minZ, r.z - r.r); maxZ = Math.max(maxZ, r.z + r.r); });
  const padX = big ? 14 : 7, padT = big ? 54 : 7, padB = big ? 58 : 7;
  const sc = Math.min((cw - padX * 2) / (maxX - minX), (ch - padT - padB) / (maxZ - minZ));
  const ox = (cw - (maxX - minX) * sc) / 2 - minX * sc, oz = padT + (ch - padT - padB - (maxZ - minZ) * sc) / 2 - minZ * sc;
  const px = (wx) => ox + wx * sc, pz = (wz) => oz + wz * sc;
  const RH = (r) => Math.max(big ? 11 : 4.6, r.r * sc * 0.9);
  const corW = Math.max(big ? 8 : 3.0, CORR_HALF * 2 * sc);
  x.lineCap = 'round'; x.lineJoin = 'round';
  // 복도(석회랑) — 바깥 벽 라인 + 안쪽 흙길 + 자갈 점
  G.edges.forEach(e => {
    const a = G.rooms[e.a], b = G.rooms[e.b]; const x1 = px(a.x), y1 = pz(a.z), x2 = px(b.x), y2 = pz(b.z);
    const seen = !!(a.visited || b.visited); const cur = (a.id === G.roomNow) || (b.id === G.roomNow);
    x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.strokeStyle = seen ? '#6b5a48' : 'rgba(112,104,94,.55)'; x.lineWidth = corW + (big ? 5 : 2.2); x.stroke();
    x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.strokeStyle = seen ? (cur ? '#f3e6cc' : '#dfd2b8') : 'rgba(206,198,182,.62)'; x.lineWidth = Math.max(2, corW - (big ? 1 : 0.4)); x.stroke();
  });
  if (big) {
    x.save();
    G.edges.forEach(e => {
      const a = G.rooms[e.a], b = G.rooms[e.b]; const x1 = px(a.x), y1 = pz(a.z), x2 = px(b.x), y2 = pz(b.z);
      const len = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(2, Math.floor(len / 9)); const seen = !!(a.visited || b.visited);
      for (let i = 1; i < n; i++) { const t = i / n; x.beginPath(); x.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 1.05, 0, TAU); x.fillStyle = seen ? 'rgba(120,96,70,.34)' : 'rgba(86,80,72,.24)'; x.fill(); }
    });
    x.restore();
  }
  // 방(석판 타일 방)
  G.rooms.forEach(r => {
    const cx = px(r.x), cz = pz(r.z), hw = RH(r), hh = RH(r); const rx = cx - hw, ry = cz - hh;
    const rad = Math.min(hw * 0.42, big ? 15 : 5);
    const cur = r.id === G.roomNow; const vis = !!r.visited; const boss = r.type === 'boss', mini = r.type === 'miniboss', tre = r.type === 'treasure';
    let floor, edge, edgeW;
    if (cur) { floor = '#ffe39a'; edge = '#e08a00'; edgeW = big ? 3.4 : 1.6; }
    else if (vis) {
      if (boss) { floor = '#e78979'; edge = '#8e2a20'; }
      else if (mini) { floor = '#f2bd88'; edge = '#a85a1c'; }
      else if (tre) { floor = '#f6e0a2'; edge = '#2c8b7f'; }
      else if (r.type === 'fountain') { floor = '#bfe6ff'; edge = '#1c7fb8'; }
      else { floor = '#efe3cb'; edge = '#2c8b7f'; }
      edgeW = big ? 2.6 : 1.2;
    } else { floor = boss ? 'rgba(126,72,72,.72)' : 'rgba(124,118,110,.64)'; edge = 'rgba(70,64,58,.78)'; edgeW = big ? 2 : 1; }
    // 바깥 벽 + 그림자
    x.save(); if (big) { x.shadowColor = 'rgba(40,30,20,.34)'; x.shadowBlur = 9; x.shadowOffsetY = 3; }
    _dgRR(x, rx - 2.2, ry - 2.2, hw * 2 + 4.4, hh * 2 + 4.4, rad + 2.2);
    x.fillStyle = cur ? '#a86a12' : (vis ? '#6b5a48' : 'rgba(84,78,70,.82)'); x.fill(); x.restore();
    // 바닥 + 타일 패턴
    x.save(); _dgRR(x, rx, ry, hw * 2, hh * 2, rad); x.clip();
    x.fillStyle = floor; x.fillRect(rx, ry, hw * 2, hh * 2);
    const ts = big ? 10 : 4.6;
    for (let ty = ry, iy = 0; ty < ry + hh * 2; ty += ts, iy++) for (let tx = rx, ix = 0; tx < rx + hw * 2; tx += ts, ix++) {
      if (((ix + iy) & 1) === 0) { x.fillStyle = cur ? 'rgba(255,255,255,.30)' : vis ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.08)'; x.fillRect(tx, ty, ts, ts); }
    }
    x.fillStyle = cur ? 'rgba(255,255,255,.34)' : vis ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.10)'; x.fillRect(rx, ry, hw * 2, Math.max(2, hh * 0.26));
    x.restore();
    // 테두리
    _dgRR(x, rx, ry, hw * 2, hh * 2, rad); x.lineWidth = edgeW; x.strokeStyle = edge; x.stroke();
    if (cur) { x.save(); _dgRR(x, rx - 1, ry - 1, hw * 2 + 2, hh * 2 + 2, rad + 1); x.lineWidth = big ? 3.2 : 1.8; x.strokeStyle = '#ffb020'; x.shadowColor = 'rgba(255,176,32,.85)'; x.shadowBlur = big ? 11 : 5; x.stroke(); x.restore(); }
    // 아이콘 (보스 해골 · 미니보스 · 보물 상자)
    const imgOk = (im) => im && im.complete && im.naturalWidth > 0;
    if (boss && big && imgOk(bossImg)) { const isz = Math.min(hw * 1.15, 46); x.globalAlpha = (vis || cur) ? 0.96 : 0.62; x.drawImage(bossImg, cx - isz / 2, cz - isz / 2, isz, isz); x.globalAlpha = 1; }
    if (mini && big && imgOk(bossImg)) { const isz = Math.min(hw * 0.95, 26); x.globalAlpha = (vis || cur) ? 0.92 : 0.48; x.drawImage(bossImg, cx - isz / 2, cz - isz / 2, isz, isz); x.globalAlpha = 1; }
    if (tre && imgOk(chestImg)) { const isz = big ? Math.min(hw * 1.05, 24) : Math.min(hw * 1.25, 9.5); x.globalAlpha = (vis || cur) ? 0.96 : 0.55; x.drawImage(chestImg, cx - isz / 2, cz - isz / 2 + (big ? 1.5 : 0), isz, isz); x.globalAlpha = 1; }
    if (vis && !cur && big) { // 탐험 완료 체크 배지
      const bx = rx + hw * 2 - rad * 0.5, by = ry + rad * 0.5;
      x.beginPath(); x.arc(bx, by, 6.6, 0, TAU); x.fillStyle = r.cleared ? '#f2b01e' : '#128a7e'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = '#fff'; x.font = "900 9px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✓', bx, by + 0.6);
    }
    if (big && !vis && !cur && !boss && !mini && !(tre && imgOk(chestImg))) { x.fillStyle = 'rgba(255,255,255,.80)'; x.font = "900 15px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', cx, cz); }
  });
  // 현재 위치 영웅 화살표
  const p = G.player; const fx = Math.sin(p.facing), fz = Math.cos(p.facing); const ax = px(p.x), az = pz(p.z); const s = big ? 1.55 : 1;
  if (big) { x.beginPath(); x.arc(ax, az, 12.5, 0, TAU); x.fillStyle = 'rgba(13,122,112,.18)'; x.fill(); x.beginPath(); x.arc(ax, az, 7.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill(); }
  x.beginPath(); x.moveTo(ax + fx * 7.5 * s, az + fz * 7.5 * s); x.lineTo(ax - fz * 4.6 * s - fx * 5 * s, az + fx * 4.6 * s - fz * 5 * s); x.lineTo(ax + fx * 1.2 * s, az + fz * 1.2 * s); x.lineTo(ax + fz * 4.6 * s - fx * 5 * s, az - fx * 4.6 * s - fz * 5 * s); x.closePath();
  x.fillStyle = '#0D7A70'; x.strokeStyle = '#ffffff'; x.lineWidth = big ? 2.2 : 1.6; x.lineJoin = 'round'; x.fill(); x.stroke();
  // 살아있는 보스 위치 점
  if (G.boss && G.boss.alive) { x.beginPath(); x.arc(px(G.boss.x), pz(G.boss.z), big ? 5.5 : 3.4, 0, TAU); x.fillStyle = '#ff3a3a'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.stroke(); }
  const visN = G.rooms.filter(r => r.visited).length;
  G._mapDrawn = { big: big, w: cw, h: ch, visited: visN, total: G.rooms.length, style: 'v52-game-rooms' };
  const panel = _dgMapDom();
  if (panel) { const pr = panel.querySelector('#dgMapProg'); if (pr) pr.textContent = '방 ' + visN + ' / ' + G.rooms.length + ' · ' + Math.round(visN / G.rooms.length * 100) + '%'; panel.setAttribute('aria-hidden', big ? 'false' : 'true'); }
}
W.dungeonToggleMap = function(){
  const G2 = G; G2.mapBig = !G2.mapBig;
  const ui = document.getElementById('dungeonUI'); if (ui) ui.classList.toggle('map-open', !!G2.mapBig);
  drawDungeonMap(); return { open: !!G2.mapBig };
};
W.dungeonMapState = function(){ return { open: !!G.mapBig, drawn: G._mapDrawn || null, el: !!document.getElementById('dungeonMinimap') }; };

/* v10.5: 카메라↔히어로 사이의 벽·기둥 인스턴스를 찾아 투명도 0.2로 컷어웨이 (궤도 카메라 360° 대응) */
function dgWallFade(){
  const G2 = G; if (!G2.walls || !G2.wallList || !G2.cam || !G2.player) return;
  const cx = G2.cam.position.x, cz = G2.cam.position.z, cy = G2.cam.position.y;
  const hx = G2.player.x, hz = G2.player.z, hy = 0.9;
  const dx = hx - cx, dz = hz - cz; const L2 = dx * dx + dz * dz || 1;
  const out = [];
  for (let i = 0; i < G2.wallList.length; i++) {
    if (out.length >= 10) break;
    const w = G2.wallList[i];
    const t = ((w.x - cx) * dx + (w.z - cz) * dz) / L2; if (t < 0.03 || t > 0.97) continue;
    const qx = cx + dx * t, qz = cz + dz * t; const dist = Math.hypot(w.x - qx, w.z - qz);
    if (dist > 2.9) continue;
    const camY = cy + (hy - cy) * t; if (camY > w.h + 0.5) continue;
    out.push(i);
  }
  const prev = G2.wallFadedIdx || [];
  if (!(out.length === prev.length && out.every((v, k) => v === prev[k]))) {
    const prevSet = new Set(prev), outSet = new Set(out);
    for (const i of prevSet) if (!outSet.has(i)) { try { G2.walls.setMatrixAt(i, G2.wallBaseM[i]); } catch (e) {} }
    for (const i of outSet) if (!prevSet.has(i)) { try { G2.walls.setMatrixAt(i, G2.wallZeroM); } catch (e) {} }
    try { G2.walls.instanceMatrix.needsUpdate = true; } catch (e) {}
    G2.wallFadePool.forEach((fm, k) => { if (k < out.length) { const w = G2.wallList[out[k]]; fm.position.set(w.x, 0, w.z); fm.rotation.set(0, w.ry, 0); fm.scale.set(1, w.h, 1); fm.visible = true; } else fm.visible = false; });
    G2.wallFadedIdx = out;
  }
  /* v10.5: 기둥 컷어웨이 */
  if (G2.pillars && G2.pillarList && G2.pillarBaseM) {
    const pout = [];
    for (let i = 0; i < G2.pillarList.length; i++) {
      if (pout.length >= 6) break;
      const w = G2.pillarList[i];
      const t = ((w.x - cx) * dx + (w.z - cz) * dz) / L2; if (t < 0.03 || t > 0.97) continue;
      const qx = cx + dx * t, qz = cz + dz * t; const dist = Math.hypot(w.x - qx, w.z - qz);
      if (dist > 2.05) continue;
      const camY = cy + (hy - cy) * t; if (camY > w.h + 0.5) continue;
      pout.push(i);
    }
    const prevP = G2.pillarFadedIdx || [];
    if (!(pout.length === prevP.length && pout.every((v, k) => v === prevP[k]))) {
      const prevSet = new Set(prevP), outSet = new Set(pout);
      for (const i of prevSet) if (!outSet.has(i)) { try { G2.pillars.setMatrixAt(i, G2.pillarBaseM[i]); } catch (e) {} }
      for (const i of outSet) if (!prevSet.has(i)) { try { G2.pillars.setMatrixAt(i, G2.wallZeroM); } catch (e) {} }
      try { G2.pillars.instanceMatrix.needsUpdate = true; } catch (e) {}
      G2.pillarFadePool.forEach((fm, k) => { if (k < pout.length) { const w = G2.pillarList[pout[k]]; fm.position.set(w.x, 0, w.z); fm.rotation.set(0, 0, 0); fm.scale.set(1, w.h, 1); fm.visible = true; } else fm.visible = false; });
      G2.pillarFadedIdx = pout;
    }
  }
}
/* ---------------- 업데이트 ---------------- */
/* ================================================================ v88 — 던전 보스룸 입장 드라마 + 2페이즈 분노(붉은 오라·격노 패턴) */
function dgBossBanner(title, sub, cls, ms){
  try {
    let el = document.getElementById('dgBossBanner');
    if (!el) { el = document.createElement('div'); el.id = 'dgBossBanner'; el.className = 'dg-boss-banner'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.innerHTML = '<b></b><span></span>';
    el.querySelector('b').textContent = title || ''; el.querySelector('span').textContent = sub || '';
    const _base = 'dg-boss-banner' + (cls ? ' ' + cls : '');
    const _show = function(){ try { el.className = _base + ' on'; } catch (e) {} };
    const _hide = function(){ try { el.className = _base; } catch (e) {} };
    /* v91(?v=92): 우선순위 큐 — 다른 배지와 동시 노출 금지(최우선 100) */
    if (D.UI && D.UI.alert) D.UI.alert.show('dgboss', 100, _show, _hide, ms || 2600);
    else { _show(); clearTimeout(el._t); el._t = setTimeout(_hide, ms || 2600); }
  } catch (e) {}
}
function dgStartBossIntro(G2){
  const B = G2 && G2.boss; if (!B || !B.alive) return;
  if (G2._bossIntroDone) return; G2._bossIntroDone = true;
  G2.bossIntro = { t: 0, dur: 1.9 };
  const fl = (G2.floor || 1);
  dgBossBanner(W.monName ? W.monName(dgBossMon()) : '수호자', fl + '층 대성당 · 성역의 집행자', 'boss', 2400);
  try { if (D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.36, intensity: 0.7, color: '#F4B63F', kind: 'flare', sound: 'boom', spread: 0.55 }); } catch (e) {}
  try { if (G2.scene) dgSak(G2.scene, 'ground_slam', { x: B.x, y: 1.4, z: B.z, pal: 'crimson_fury', size: 12 }); } catch (e) {}
  try { window.GameAudio && window.GameAudio.roar && window.GameAudio.roar(); } catch (e) {}
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('boss', { src: 'dg.bossAppear' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([30, 40, 60]); } catch (e) {}
}
/* ================================================================ v112 — 2페이즈 '분노 폭발' 고대비 바닥 예고 원 (NormalBlending 진홍 #D92D20 + 흰 테두리 · T-Rex 돌진 레인과 동일 기준)
   · 원 밖으로 걸어 나가거나 회피 무적(G2.dodgeT)으로 피할 수 있는 1회성 광역 폭발.
   · 전환/사망/재도전/종료 때 dgClearBossCue가 메시·상태·타이머를 전부 정리한다. */
const DG_RAGE_R = 8.5, DG_RAGE_DUR = 1.5, DG_RAGE_DMG = 32;
function dgClearBossAuras(G2){
  const g = G2 || G;
  try { if (g._bossRageAura) { dgDropAura(g._bossRageAura); } } catch (e) {} g._bossRageAura = null;
  try { if (g._bossGoldAura) { dgDropAura(g._bossGoldAura); } } catch (e) {} g._bossGoldAura = null;
  try { if (g._bossAura) { dgDropAura(g._bossAura); } } catch (e) {} g._bossAura = null;
}
function dgClearRageWarn(G2){
  const g = G2 || G;
  g.rageWarn = null;
  if (g.rageRing) g.rageRing.visible = false;
}
/* 층 전환·보스 처치·사망 재도전·던전 종료 공용 안전 정리 (idempotent) */
function dgClearBossCue(G2){
  const g = G2 || G;
  dgClearRageWarn(g);
  if (g.teleRing) g.teleRing.visible = false;
  if (g.boss) g.boss.tele = null;
  dgClearBossAuras(g);
  g.hitstopT = 0;
  try { if (g._floorToastTimer) { clearTimeout(g._floorToastTimer); g._floorToastTimer = null; } } catch (e) {}
  try {
    if (D.UI && D.UI.alert && D.UI.alert.clear) D.UI.alert.clear('dgboss');
    const el = document.getElementById('dgBossBanner'); if (el) { if (el._t) { clearTimeout(el._t); el._t = null; } el.classList.remove('on'); }
  } catch (e) {}
}
function dgStartRageWarn(G2, B){
  const g = G2 || G;
  g.rageWarn = { x: B.x, z: B.z, r: DG_RAGE_R, t: DG_RAGE_DUR, dur: DG_RAGE_DUR };
  const T = g.rageCue;
  if (g.rageRing) { g.rageRing.visible = true; g.rageRing.position.set(B.x, 0, B.z); }
  if (T) {
    if (T.decalDisc) { T.decalDisc.visible = true; T.decalDisc.material.opacity = 0.42; T.decalDisc.scale.set(DG_RAGE_R, DG_RAGE_R, 1); }
    if (T.torusOuter) { T.torusOuter.visible = true; T.torusOuter.scale.setScalar(DG_RAGE_R); T.torusOuter.material.opacity = 0.6; }
    if (T.torusTimer) { T.torusTimer.visible = true; T.torusTimer.scale.setScalar(0.2); }
  }
  return g.rageWarn;
}
function dgUpdateRageWarn(G2, dt){
  const g = G2 || G, w = g.rageWarn; if (!w) return;
  const p = g.player; w.t -= dt;
  const T = g.rageCue, ring = g.rageRing;
  const progress = clamp(1 - w.t / w.dur, 0, 1);
  const pulse = Math.abs(Math.sin((g.t || 0) * 11));
  if (ring) { ring.visible = true; ring.position.set(w.x, 0, w.z); }
  if (T) {
    if (T.decalDisc) {
      const sc = w.r * (1.0 - 0.12 * progress);   /* 점점 수축 */
      T.decalDisc.visible = true; T.decalDisc.scale.set(sc, sc, 1);
      T.decalDisc.rotation.z = (T.decalDisc.rotation.z || 0) + dt * (1.6 + 4.0 * progress);
      T.decalDisc.material.opacity = 0.40 + 0.5 * progress + 0.08 * pulse;
      T.decalDisc.material.color.setHex(progress > 0.82 ? 0xffe6b0 : 0xffffff);
    }
    if (T.torusOuter) { T.torusOuter.visible = true; T.torusOuter.scale.setScalar(w.r); T.torusOuter.material.opacity = 0.5 + 0.4 * pulse; T.torusOuter.material.color.setHex(progress > 0.82 ? 0xFFE88A : 0xff5a3c).convertSRGBToLinear(); }
    if (T.torusTimer) { T.torusTimer.visible = true; T.torusTimer.scale.setScalar(Math.max(0.06, w.r * progress)); T.torusTimer.material.opacity = 0.95; }
  }
  if (w.t > 0) return;
  /* 폭발 — 원 밖으로 나갔거나 회피 무적이면 안 맞는다 */
  const dist = Math.hypot(p.x - w.x, p.z - w.z);
  const inside = dist <= w.r + 0.2;
  const dodged = (g.dodgeT || 0) > 0;
  const hit = inside && !dodged;
  let dd = 0;
  if (hit) {
    dd = (W.heroDamageTaken ? W.heroDamageTaken(p, DG_RAGE_DMG, true) : DG_RAGE_DMG) || DG_RAGE_DMG;
    p.hp = Math.max(0, p.hp - dd);
    g.hitFx = 0.35; g.hurtFxT = 0.3; g.facingLockT = Math.max(g.facingLockT || 0, 0.9);
    try { window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {}
    try { window.CPL_HAPTICS?.play?.('hit'); } catch (e) {}
    try { if (D.UI && D.UI.toast) D.UI.toast('분노 폭발! HP -' + dd, 'warn'); } catch (e) {}
  } else {
    try { window.CPL_POP?.show?.('회피!', '분노 폭발', 'dodge', window.innerWidth * 0.5, window.innerHeight * 0.4); } catch (e) {}
  }
  /* v151: 평면 링 대신 3D 돌 가시 + Kenney 불꽃/스파크 스프라이트 + Sakuga */
  dgSpawnRockBurst(w.x, w.z, w.r, { count: 24, innerK: 0.12, hot: true, h: 1.7, life: 0.72 });
  dgKenneyFlash(w.x, w.z, w.r, { color: 0xff8a4a });
  /* v152: LowPolyVFX — 분노 폭발에도 각진 3D 파편·가시·연기 */
  try { dgLpGroundBlast(w.x, w.z, w.r, 'rage'); } catch (e) {}
  if (g.fx) { g.fx.burst(w.x, 1.4, w.z, { color: 0xff5a3a, count: 30, speed: 6.2, up: 3.4, size: 0.42, life: 0.7, tex: 'flame' }); }
  try { if (g.scene) { dgSak3D(g.scene, 'ground_slam', { x: w.x, y: 1.4, z: w.z, pal: 'crimson_fury', size: w.r * 2.2 }); dgSak(g.scene, 'impact_splash', { x: w.x, y: 1.2, z: w.z, pal: 'crimson_fury', size: w.r * 1.6 }); } } catch (e) {}
  try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
  g.camShake = Math.max(g.camShake || 0, 0.72);
  g.hitstopT = Math.max(g.hitstopT || 0, 0.07);
  g.lastRageWarn = { hit: !!hit, evaded: !hit, dodged: inside && dodged, dmg: dd, r: w.r, x: +w.x.toFixed(1), z: +w.z.toFixed(1), room: g.roomNow, floor: g.floor || 1, t: +(g.t || 0).toFixed(2) };
  dgClearRageWarn(g);
  /* v151 (#66951): 사망해도 입구로 조용히 튕기지 않는다 — 쓰러졌어요 모달로 [다시 도전]/[마을로] */
  if (hit && p.hp <= 0) dgPlayerDown('rage');
  try { if (D.UI && D.UI.refreshHud) D.UI.refreshHud(); } catch (e) {}
}
function dgBossPhase2(G2, B){
  if (!B || !B.alive || B.phase2) return;
  B.phase2 = true; B.spd *= 1.28; B.slamGap = 0.62; B.enragedAt = G2.t;
  /* v112: 전환 캐스트 — 진행 중이던 강타·예고를 걷어내고 '분노 폭발' 예고 원을 새로 그린다 */
  if (B.tele) { B.tele = null; if (G2.teleRing) G2.teleRing.visible = false; }
  try { if (G2._bossAura) { dgDropAura(G2._bossAura); } } catch (e) {}
  G2._bossAura = null;
  B.state = 'idle'; B.t = 0; B.counterUsed = false;
  if (B.glow) { try { B.glow.material.color.setHex(0xff2a1a); B.glow.scale.setScalar(10.5); } catch (e) {} }
  B.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(0x6a1208); mm.emissiveIntensity = 0.95; } });
  /* 황금·적홍 2겹 오라 */
  try { if (G2.scene && !G2._bossRageAura) G2._bossRageAura = dgSak(G2.scene, 'charge_aura', { x: B.x, y: 3.2, z: B.z, pal: 'crimson_fury', size: 11.5, loop: true, dur: 600, fade: false, follow: B }); } catch (e) {}
  try { if (G2.scene && !G2._bossGoldAura) G2._bossGoldAura = dgSak(G2.scene, 'charge_aura', { x: B.x, y: 2.4, z: B.z, pal: 'impact_amber', size: 9.0, loop: true, dur: 600, fade: false, follow: B }); } catch (e) {}
  if (G2.fx) { G2.fx.ring(B.x, B.z, { color: 0xffc84a, r0: 1.0, r1: 11, life: 0.6 }); G2.fx.ring(B.x, B.z, { color: 0xff3a22, r0: 1.0, r1: 13, life: 0.8 }); G2.fx.ring(B.x, B.z, { color: 0xffe9a8, r0: 0.5, r1: 7, life: 0.5 }); G2.fx.burst(B.x, 2.4, B.z, { color: 0xffc24a, count: 24, speed: 5.2, up: 4.2, size: 0.4, life: 0.9, tex: 'star' }); G2.fx.burst(B.x, 2.4, B.z, { color: 0xff5a3a, count: 28, speed: 5.6, up: 3.4, size: 0.4, life: 0.9, tex: 'flame' }); }
  G2.camShake = Math.max(G2.camShake || 0, 0.85);
  G2.hitstopT = Math.max(G2.hitstopT || 0, 0.14); /* v112: 짧은 히트스톱 */
  dgBossBanner('분노 2페이즈!', '붉은 원을 벗어나세요', 'rage', 2400);
  try { window.CPL_POP?.show?.('!', '분노 2페이즈!', 'boom', window.innerWidth * 0.5, window.innerHeight * 0.34); } catch (e) {}
  try { window.CPL_HAPTICS?.play?.('bossPhase'); } catch (e) {}
  try { if (D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.4, intensity: 0.8, color: '#E84545', kind: 'flare', text: 'RAGE!', size: 16, sound: 'fever', spread: 0.55 }); } catch (e) {}
  try { window.GameAudio && window.GameAudio.roar && window.GameAudio.roar(); } catch (e) {}
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('boss', { src: 'dg.bossRage' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([40, 30, 70]); } catch (e) {}
  dgStartRageWarn(G2, B);
}
function beginSlam(boss, player) {
  /* v88: 2페이즈 격노 — 강타가 빨라지고(0.62×) 충격파(바깥으로 피하는 도넛)와 일반 강타가 번갈아 온다 */
  const enr = !!boss.phase2;
  let wave;
  if (enr) { boss._slamN = (boss._slamN || 0) + 1; wave = (boss._slamN % 2 === 0); }
  else wave = boss.hp <= boss.maxHp / 2 && !boss.lastWave;
  if (wave) boss.lastWave = true;
  boss.lastWave = wave;
  boss.t = 0;
  const duration = (wave ? 1.4 : 1.15) * (enr ? 0.78 : 1);
  boss.tele = { x: wave ? boss.x : player.x, z: wave ? boss.z : player.z,
    r: wave ? 8 : 4.6, inner: wave ? 3 : 0, duration, t: duration };
  D.UI?.toast?.(wave ? '충격파! 안쪽 민트색 원이나 바깥으로!' : '강타! 붉은 원을 벗어나세요', 'warn');
  try { if (G.scene) { G._bossAura = dgSak(G.scene, 'charge_aura', { x: boss.x, y: 3.2, z: boss.z, pal: 'crimson_fury', size: 8.0, loop: true, dur: duration, fade: false, follow: boss }); } } catch (e) {}
}
function drawSlam(area) {
  const T = G.teleCue, grp = G.teleRing; if (!grp) return;
  const progress = clamp(1 - area.t / (area.duration || 1.15), 0, 1);
  grp.visible = true;
  grp.position.set(area.x, 0, area.z);
  const isWave = !!area.inner;
  const pulse = Math.abs(Math.sin((G.t || 0) * 12));
  if (T) {
    if (T.decalDisc) {
      T.decalDisc.visible = !isWave;
      if (!isWave) {
        const sc = area.r * (1.0 - 0.10 * progress);      /* Kenney 마법진 경고 — 점점 밝아지며 수축 */
        T.decalDisc.scale.set(sc, sc, 1);
        T.decalDisc.rotation.z = (T.decalDisc.rotation.z || 0) + 0.02 + 0.06 * progress;
        T.decalDisc.material.opacity = 0.40 + 0.55 * progress;
        T.decalDisc.material.color.setHex(progress > 0.82 ? 0xffe6b0 : 0xffffff);
      }
    }
    if (T.decalRing) {
      T.decalRing.visible = isWave;
      if (isWave) {
        const sc = area.r * (1.0 - 0.06 * progress);
        T.decalRing.scale.set(sc, sc, 1);
        T.decalRing.rotation.z = (T.decalRing.rotation.z || 0) - (0.02 + 0.05 * progress);
        T.decalRing.material.opacity = 0.46 + 0.5 * progress;
        T.decalRing.material.color.setHex(progress > 0.82 ? 0xffe6b0 : 0xffffff);
      }
    }
    if (T.torusOuter) {
      T.torusOuter.visible = true; T.torusOuter.scale.setScalar(area.r);
      T.torusOuter.material.opacity = 0.5 + 0.38 * pulse;
      T.torusOuter.material.color.setHex(progress > 0.82 ? 0xffe066 : 0xff5a3c).convertSRGBToLinear();
    }
    if (T.torusInner) {
      T.torusInner.visible = isWave;
      if (isWave) { T.torusInner.scale.setScalar(area.inner); T.torusInner.material.opacity = 0.7 + 0.25 * pulse; }
    }
    if (T.torusTimer) {
      T.torusTimer.visible = true;
      const start = (area.inner || 0);
      T.torusTimer.scale.setScalar(Math.max(0.06, start + (area.r - start) * progress));
      T.torusTimer.material.opacity = 0.86;
    }
  }
}
function resetGuardian(boss) {
  /* v112: 사망 후 재도전 — 이전 2페이즈 예고 원/오라/배너/히트스톱을 먼저 완전히 걷어낸다 */
  dgClearRageWarn(G);
  if (G.hitstopT) G.hitstopT = 0;
  if (!boss?.alive) return;
  if (G.teleRing) G.teleRing.visible = false;
  try { if (G._bossAura) { dgDropAura(G._bossAura); } } catch (e) {}
  G._bossAura = null;
  dgClearBossAuras(G);
  try {
    if (D.UI && D.UI.alert && D.UI.alert.clear) D.UI.alert.clear('dgboss');
    const el = document.getElementById('dgBossBanner'); if (el) el.classList.remove('on');
  } catch (e) {}
  boss.tele = null;
  boss.lastWave = false;
  boss.x = boss.homeX;
  boss.z = boss.homeZ;
  boss.state = 'sleep';
  boss.t = 0;
  /* 분노 색·오라 잔상 원복 (재도전 1페이즈가 붉게 남지 않게) */
  if (boss.glow) { try { boss.glow.material.color.setHex(0xff5a3a); boss.glow.scale.setScalar(7.5); boss.glow.material.opacity = 0.32; } catch (e) {} }
  boss.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(0x000000); mm.emissiveIntensity = 0; } });
  boss.phase2 = false; G._bossIntroDone = false; G.bossIntro = null;
}

/* ================================================================ v90: 기믹 헬퍼 — 회복의 샘 + 바닥 함정 타일 */
const _gmM = new THREE.Matrix4(), _gmP = new THREE.Vector3(), _gmQ = new THREE.Quaternion(), _gmS = new THREE.Vector3(1, 1, 1);
function dgSetTrapSpikes(tr, rise){
  const inst = G.trapSpikes, loc = G._spLocal; if (!inst || !loc) return;
  for (let k = 0; k < loc.length; k++) { _gmP.set(tr.x + loc[k][0], -1.6 + rise * 1.68, tr.z + loc[k][1]); _gmQ.identity(); _gmS.set(1, 1, 1); _gmM.compose(_gmP, _gmQ, _gmS); inst.setMatrixAt(tr.i * loc.length + k, _gmM); }
  inst.instanceMatrix.needsUpdate = true;
}
function dgResetGimmicks(){
  if (G.traps) G.traps.forEach(tr => { tr.hitCycle = -1; tr.rise = -1; tr.warnNow = false; tr.activeNow = false; if (tr.ring) tr.ring.visible = false; dgSetTrapSpikes(tr, 0); });
  if (G.fountains) G.fountains.forEach(f => { f.healed = false; f.healAmt = 0; });
  G.trapHits = 0; G.lastTrapHit = null; G.lastHeal = null; G.lastChest = null;
}
function dgUpdateGimmicks(G2, dt, t, p){
  /* ① 회복의 샘 — 반짝이는 푸른 샘물 · 접근 시 HP 45% 회복 + 방당 1회 팡파르 */
  if (G2.fountains) for (const f of G2.fountains) {
    const u = t * 1.6;
    if (f.ringA) { f.ringA.scale.setScalar(1 + 0.12 * Math.sin(u)); f.ringA.material.opacity = 0.42 + 0.2 * Math.sin(u * 1.3); }
    if (f.ringB) { f.ringB.scale.setScalar(1 + 0.08 * Math.sin(u + 1.2)); f.ringB.material.opacity = 0.28 + 0.14 * Math.sin(u * 0.9 + 1); }
    if (f.water) f.water.material.emissiveIntensity = (f.healed ? 0.38 : 0.85) + 0.15 * Math.sin(u * 0.8);
    if (f.beam) f.beam.material.opacity = (f.healed ? 0.05 : 0.13) + 0.035 * Math.sin(u);
    if (f.light) f.light.intensity = (f.healed ? 1.0 : 2.6) + 0.4 * Math.sin(u);
    if (f.bubbles) for (const b of f.bubbles) { const ud = b.userData; const k = ((t * 0.55 + ud.ph) % 1.6) / 1.6; b.position.set(Math.cos(ud.a + t * 0.5) * ud.r, 0.62 + k * 2.3, Math.sin(ud.a + t * 0.5) * ud.r); b.scale.setScalar(0.55 + 0.55 * Math.sin(k * Math.PI)); b.visible = k < 0.9; }
    if (G2.state === 'play' && !f.healed && Math.hypot(p.x - f.x, p.z - f.z) < 4.15) {
      f.healed = true;
      const before = p.hp; const heal = Math.round(p.maxHp * 0.45); p.hp = Math.min(p.maxHp, p.hp + heal); const got = Math.round(p.hp - before); f.healAmt = got;
      G2.runRewards.heals = (G2.runRewards.heals || 0) + 1; G2.lastHeal = { amount: got, t: +t.toFixed(2), room: G2.roomNow };
      if (G2.fx) { G2.fx.ring(f.x, f.z, { color: 0x5fd8ff, r0: 0.5, r1: 6.8, life: 0.8 }); G2.fx.ring(f.x, f.z, { color: 0xbff2ff, r0: 0.3, r1: 3.8, life: 0.6 }); G2.fx.burst(f.x, 1.6, f.z, { color: 0x8fe6ff, count: 34, speed: 4.4, up: 5.0, size: 0.36, life: 0.9, tex: 'star' }); G2.fx.burst(f.x, 1.2, f.z, { color: 0xffffff, count: 20, speed: 2.6, up: 5.8, size: 0.3, life: 0.8, tex: 'circle_03' }); }
      try { window.GameAudio && window.GameAudio.jingleWin && window.GameAudio.jingleWin(); } catch (e) {}
      try { window.GameAudio && window.GameAudio.victory && window.GameAudio.victory(); } catch (e) {}
      try { if (D.UI && D.UI.toast) D.UI.toast('회복의 샘! HP +' + got + ' (' + Math.round(p.hp) + '/' + Math.round(p.maxHp) + ')', 'good'); } catch (e) {}
      try { if (D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.42, intensity: 0.6, color: '#5FD8FF', kind: 'flare', sound: 'fever', spread: 0.5 }); } catch (e) {}
      /* v112: 회복 피드백 선명화 — 큰 POP(+got HP · 회복의 샘) */
      try { window.CPL_POP?.show?.('+' + got + ' HP', '회복의 샘', 'dodge', window.innerWidth * 0.5, window.innerHeight * 0.44); } catch (e) {}
      try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('combo', { src: 'dg.heal', flash: '#7CE86A', flashOp: 0.12 }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([16, 30, 24]); } catch (e) {}
      if (D.UI && D.UI.refreshHud) D.UI.refreshHud();
    }
  }
  /* ② 바닥 함정 타일 — 붉은 경고 링이 차오른 뒤 가시가 솟음(피해 10 · 회피 무적) */
  if (G2.traps) for (const tr of G2.traps) {
    const per = tr.period; const ph = ((t + tr.ph) % per + per) % per; const cyc = Math.floor((t + tr.ph) / per);
    const warnOn = ph < tr.warnDur; const activeOn = ph >= tr.warnDur && ph < tr.warnDur + tr.activeDur;
    tr.warnNow = warnOn; tr.activeNow = activeOn;
    let rise = 0;
    if (activeOn) { const u = (ph - tr.warnDur) / tr.activeDur; rise = u < 0.16 ? u / 0.16 : (u > 0.72 ? Math.max(0, (1 - u) / 0.28) : 1); }
    if (tr.decal) {
      /* v151 (44106): Kenney 마법진 데칼이 회전하며 점점 밝아지고, 작동 순간에는 더 빠르게 돈다 */
      if (warnOn) { const u = ph / tr.warnDur; tr.decal.visible = true; tr.decal.material.opacity = 0.34 + 0.62 * u; tr.decal.rotation.z = (tr.decal.rotation.z || 0) + dt * (2.0 + 3.2 * u); const sc = 0.84 + 0.16 * u; tr.decal.scale.set(sc, sc, 1); tr.decal.material.color.setHex(u > 0.72 ? 0xffe0a0 : 0xffffff); }
      else if (activeOn) { tr.decal.visible = true; tr.decal.material.opacity = 0.98; tr.decal.rotation.z = (tr.decal.rotation.z || 0) + dt * 7.5; tr.decal.scale.set(1, 1, 1); tr.decal.material.color.setHex(0xffd0b0); }
      else if (tr.decal.visible) tr.decal.visible = false;
    }
    if (Math.abs(rise - tr.rise) > 0.015 || (rise === 0 && tr.rise !== 0)) { tr.rise = rise; dgSetTrapSpikes(tr, rise); }
    /* v152: 함정 발동 — 가시가 솟는 순간(사이클당 1회) 가까운 함정에 각진 3D 파편·가시·먼지 */
    if (activeOn && ph < tr.warnDur + tr.activeDur * 0.4 && tr._lpCycle !== cyc) {
      tr._lpCycle = cyc;
      try {
        const LPt = dgLP();
        if (LPt && G2.scene && Math.hypot(p.x - tr.x, p.z - tr.z) < 30) {
          LPt.attach(G2.scene);
          const th = dgLpTheme(), TH = (LPt.THEMES && LPt.THEMES[th]) || null;
          const b = LPt.burst({ x: tr.x, y: 0.15, z: tr.z }, th, { density: 0.5, size: 0.7, power: 0.95, life: 0.6, groundY: 0 });
          const sp = LPt.spikes({ x: tr.x, y: 0, z: tr.z }, { count: 8, radius: Math.max(0.6, (tr.r || 1.2) * 0.8), height: 1.15, width: 1.0, life: 0.5, stagger: 0.1, colors: (TH && TH.colors) || [0xb9a88f, 0xd8c8ae], groundY: 0 });
          const sm = LPt.smoke({ x: tr.x, y: 0.15, z: tr.z }, { count: 4, size: 0.55, spread: 0.8, power: 0.9, life: 0.5, colors: (TH && TH.smoke) || [0x8a7a66] });
          G2.lastLp = { where: 'trap', theme: th, x: +tr.x.toFixed(1), z: +tr.z.toFixed(1), burst: b ? b.total | 0 : 0, spikes: sp | 0, smoke: sm | 0, room: tr.room };
        }
      } catch (e) {}
    }
    if (activeOn && rise > 0.3 && tr.hitCycle !== cyc && G2.state === 'play') {
      const d2 = Math.hypot(p.x - tr.x, p.z - tr.z);
      if (d2 < tr.r + 0.1 && !G2.dodgeT) {
        tr.hitCycle = cyc;
        const dd = tr.dmg; /* v90: 함정 피해는 방어력과 무관하게 정확히 10 */
        p.hp = Math.max(0, p.hp - dd); G2.hitFx = 0.35; G2.hurtFxT = 0.3; G2.facingLockT = Math.max(G2.facingLockT || 0, 0.9);
        G2.trapHits = (G2.trapHits || 0) + 1; G2.lastTrapHit = { dmg: dd, t: +t.toFixed(2), room: tr.room };
        if (G2.fx) { G2.fx.burst(p.x, 1.0, p.z, { color: 0xffa07a, count: 14, speed: 3.2, up: 2.4, size: 0.3, life: 0.45, tex: 'star_08' }); G2.fx.ring(p.x, p.z, { color: 0xff5a3a, r0: 0.3, r1: 1.8, life: 0.3 }); }
        try { window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {}
        try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(0.7); } catch (e) {}
        try { if (D.UI && D.UI.toast) D.UI.toast('가시 함정! HP -' + dd, 'warn'); } catch (e) {}
        /* v112: 함정 피드백 선명화 — 코랄 POP + hit 햅틱 */
        try { window.CPL_POP?.show?.('-' + dd, '가시 함정', 'boom', window.innerWidth * 0.5, window.innerHeight * 0.44); } catch (e) {}
        try { window.CPL_HAPTICS?.play?.('hit'); } catch (e) {}
        try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('hurt', { src: 'dg.trap' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(24); } catch (e) {}
        if (D.UI && D.UI.refreshHud) D.UI.refreshHud();
        if (p.hp <= 0) dgPlayerDown('trap');
      }
    }
  }
}

W.updateDungeon = function(dt, input){
  const G2 = G; if (!G2.scene || G2.state === 'idle') return;
  const _rdt = dt || 0;
  /* v165: 3D 파편 버스트 프레임 예산 카운터 리셋(휴·저 5/3회 · 충격파 리본 프레임당 2회) */
  G2._lpFrameN = 0; G2._shockFrameN = 0;
  /* v152: LowPolyVFX 프레임 진행 — 평소엔 v143 tick → V144VFX.update 가 단일 소유(중복 스텝 0). V144VFX 미탑재 시에만 여기서 보완 */
  try { const LPx = dgLP(); const Vx = D.V144VFX; if (LPx && typeof LPx.update === 'function' && !(Vx && typeof Vx.update === 'function')) LPx.update(_rdt); } catch (e) {}
  /* v112: 짧은 히트스톱 — 남은 시간 동안 게임 시간을 0으로 얼려 모든 시뮬레이션·타이머를 잠시 멈춘다 (렌더는 유지) */
  if (G2.hitstopT > 0) { G2.hitstopT = Math.max(0, G2.hitstopT - _rdt); dt = 0; }
  /* v151: 보스 격파 0.8s 슬로모션 — 승리 연출이 끝나면 클리어 카드 + 귀환 포탈 */
  else if (G2.slowmoT > 0) { G2.slowmoT = Math.max(0, G2.slowmoT - _rdt); dt = (dt || 0) * 0.34; }
  if (G2.victory && !G2.victory.shown) { try { dgTickVictory(_rdt); } catch (e) {} }
  G2.t += dt; const t = G2.t; const p = G2.player;
  G2.dodgeT = Math.max(0, (G2.dodgeT || 0) - dt);
  if (G2.dodgeT > 0) { G2._ghostTick = (G2._ghostTick == null ? 0.085 : G2._ghostTick) - dt; if (G2._ghostTick <= 0) { G2._ghostTick = 0.08; try { W.spawnDashGhost && W.spawnDashGhost('dungeon', 1); } catch (e) {} } }
  try { if (W.updateDashGhosts) W.updateDashGhosts(dt); } catch (e) {}
  G2.comboT = Math.max(0, (G2.comboT || 0) - dt); if (G2.comboT <= 0 && G2.combo) G2.combo = 0;
  /* v88: 보스룸 입장 카메라 줌-인/흔들림 타이머 */
  if (G2.bossIntro) { G2.bossIntro.t += (dt || 0); if (G2.bossIntro.t >= G2.bossIntro.dur) G2.bossIntro = null; }
  if (G2.camShake > 0) G2.camShake = Math.max(0, G2.camShake - (dt || 0) * 1.8);
  /* v51(#48868): 던전 점프 물리 + 착지 먼지 Sakuga */
  if (p.jumpY == null) p.jumpY = 0;
  if ((p.jumpY || 0) > 0 || p.jumpVy) {
    p.jumpVy = (p.jumpVy || 0) - 26 * dt; p.jumpY = (p.jumpY || 0) + p.jumpVy * dt;
    if (p.jumpY <= 0) { p.jumpY = 0; p.jumpVy = 0; G2.heroSquash = Math.max(G2.heroSquash || 0, 0.35);
      try { if (G2.scene) dgSak(G2.scene, 'landing_dust', { x: p.x, y: 0.35, z: p.z, pal: 'stone_dust', size: 2.2 }); } catch (e) {}
      try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(0.5); } catch (e) {}
      try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    }
  }
  G2.skillCd = Math.max(0, (G2.skillCd || 0) - dt); G2.dodgeCd = Math.max(0, (G2.dodgeCd || 0) - dt);
  G2.heroReactT = Math.max(0, (G2.heroReactT || 0) - dt); G2.heroSquash = Math.max(0, (G2.heroSquash || 0) - dt * 2.8);
  // 이동 (고정 탑다운 카메라: UP = -z 화면 안쪽 · RIGHT = +x)
  let ix = input.x, iz = input.z; const mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; }
  { const _cya = Math.cos(G2.camYaw || 0), _sya = Math.sin(G2.camYaw || 0); const _wx = ix * _cya + iz * _sya, _wz = -ix * _sya + iz * _cya; ix = _wx; iz = _wz; } /* v10.5: 카메라 기준 이동 */
  G2._inX = ix; G2._inZ = iz;
  const SPD = (p.moveSpeed ?? 7.4) * (8 / 7.4); const tvx = ix * SPD, tvz = iz * SPD;
  p.vx += (tvx - p.vx) * Math.min(1, dt * 20); p.vz += (tvz - p.vz) * Math.min(1, dt * 20);
  /* v44(?v=44): Sticky Target Lock 상태 — 피격·넉백·이동이 시선을 덮어쓰지 못한다 (#47938) */
  G2.facingLockT = Math.max(0, (G2.facingLockT || 0) - dt);
  const _lockTgt = (W.getLockedTarget ? W.getLockedTarget('dungeon') : null);
  if (G2.state === 'play') {
    const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    if (G2.canWalk(nx, p.z)) p.x = nx; else p.vx = 0;
    if (G2.canWalk(p.x, nz)) p.z = nz; else p.vz = 0;
    if (Math.hypot(p.vx, p.vz) > 0.3 && !_lockTgt && !(G2.facingLockT > 0) && !(G2.hero && G2.hero._atkT > 0)) p.facing = Math.atan2(p.vx, p.vz);
  }
  /* v52: 조이스틱 입력 중에는 공격 중에도 조이스틱 방향 최우선 */
  const _joyMag = Math.hypot(ix, iz);
  if (_joyMag > 0.15 && G2.state === 'play' && (G2.hero && ((G2.hero._atkT || 0) > 0 || G2.hero.inLayered && G2.hero.inLayered()))) p.facing = Math.atan2(ix, iz);
  p.speed = Math.hypot(p.vx, p.vz);
  /* v44(#47938): 락된 적이 살아 있고 6.5m 안에 있으면 계속 그 적을 바라본다 */
  if (_lockTgt) {
    const _la = Math.atan2(_lockTgt.x - p.x, _lockTgt.z - p.z);
    if (_joyMag > 0.15) p.facing = Math.atan2(ix, iz);
    else if ((G2.hero && (G2.hero._atkT || 0) > 0)) p.facing = _la;
    else { let _ld = _la - p.facing; while (_ld > Math.PI) _ld -= TAU; while (_ld < -Math.PI) _ld += TAU; p.facing += _ld * Math.min(1, dt * 12); }
  }
  try { dgWallFade(); } catch (e) {}
  // 현재 방 판정
  const rm = G2.roomAt(p.x, p.z);
  /* v127: 방 입장 토스트 제거 — 상단 HUD 바가 이미 `층 · 테마 · 방 이름 (i/12)` 를 1줄로 보여 준다 */
  if (rm && rm.id !== G2.roomNow) { G2.roomNow = rm.id; if (!rm.visited) rm.visited = true; if (rm.type === 'boss' && G2.boss && G2.boss.alive && G2.boss.state === 'sleep') { G2.boss.state = 'idle'; G2.boss.t = 2.4; if (D.UI && D.UI.say) D.UI.say('boss:awake', '감히 내 성역에…!', G2.boss.x, 9.4, G2.boss.z, G2.cam, 2.2); dgStartBossIntro(G2); } }
  // v9.5: 보스 대성당에 들어서면(텔레포트 포함) 수호자가 깨어난다
  if (G2.state === 'play' && G2.boss && G2.boss.alive && G2.boss.state === 'sleep' && (G2.roomNow === 11 || Math.hypot(G2.boss.x - p.x, G2.boss.z - p.z) < 18)) {
    G2.boss.state = 'idle'; G2.boss.t = 2.4;
    if (D.UI && D.UI.say) D.UI.say('boss:awake', '감히 내 성역에…!', G2.boss.x, 9.4, G2.boss.z, G2.cam, 2.2);
    dgStartBossIntro(G2);
  }
  // 보물 상자
  G2.chests.forEach(c => {
    if (c.opened || G2.state !== 'play') return;
    if (Math.hypot(p.x - c.x, p.z - c.z) < 2.2) {
      /* v90: 보물 상자 방 대강화 — 코인 120~240 + 진화 사탕 +2 + 희귀 장비 확률 드랍 */
      c.opened = true; const gain = 120 + Math.floor(Math.random() * 121); D.game.coins += gain; D.trackDaily('coinsEarned', gain); D.game.treats = (D.game.treats || 0) + 2; D.save(); G2.runRewards.coins += gain; G2.runRewards.chests = (G2.runRewards.chests || 0) + 1; G2.runRewards.treats = (G2.runRewards.treats || 0) + 2;
      let dgEqTxt = '';
      try {
        const cls = (D.game.hero || {}).cls || 'knight'; D.game.hero.owned = D.game.hero.owned || {};
        const cand = [cls + '_w1', cls + '_s1', cls + '_w2']; const wt = { [cls + '_w1']: 0.55, [cls + '_s1']: 0.32, [cls + '_w2']: 0.13 };
        const pool = cand.filter(id => D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id] && !D.game.hero.owned[id]);
        if (Math.random() < 0.55 && pool.length) {
          let tot = 0; pool.forEach(id => tot += (wt[id] || 0.2)); let r0 = Math.random() * tot; let id0 = pool[0];
          for (const id of pool) { r0 -= (wt[id] || 0.2); if (r0 <= 0) { id0 = id; break; } }
          D.game.hero.owned[id0] = true; const ee = D.EQUIPS_BY_ID[id0];
          dgEqTxt = (ee.rarity === 'legend' ? '전설' : ee.rarity === 'epic' ? '영웅' : '희귀') + ' 장비 「' + ee.ko + '」 획득!';
          G2.runRewards.gearDrop = dgEqTxt;
        } else if (Math.random() < 0.45 && W.heroGearUp) {
          const gh = W.heroGearUp(1); if (gh) { G2.runRewards.gear = gh.gearLv; dgEqTxt = '무기 강화 「' + gh.weapon + '」 → ATK ' + gh.atk; }
        }
      } catch (e) {}
      const dgSum = W.dungeonRewardSummary ? W.dungeonRewardSummary('chest', { coins: gain, treats: 2, equip: dgEqTxt || null }) : '';
      G2.lastChest = { coins: gain, treats: 2, equip: dgEqTxt || null, summary: dgSum, room: c.room, t: +G2.t.toFixed(2) };
      D.save();
      if (G2.fx) { G2.fx.burst(c.x, 1.6, c.z, { color: 0xffd45e, count: 20, speed: 3.4, up: 3.2, size: 0.4, life: 0.8, tex: 'star' }); G2.fx.ring(c.x, c.z, { color: 0xffd45e, r0: 0.4, r1: 3.0, life: 0.5 }); }
      /* v51(#48885·#48895): 황금 빛줄기 + 컬러 아이콘 바운스 팝 + 수량 + 상승 효과음 */
      if (G2.scene) { dgSak(G2.scene, 'impact_splash', { x: c.x, y: 1.4, z: c.z, pal: 'impact_amber', size: 4.0 }); dgSak(G2.scene, 'critical_hit', { x: c.x, y: 2.0, z: c.z, pal: 'impact_amber', size: 3.4 }); }
      /* v91(?v=92): 보물함 위 3줄 팝업(HP 텍스트 겹침) 제거 → 상단 슬림 1줄 토스트(safe-area + 96px)만 */
      try { window.GameAudio && window.GameAudio.coin && window.GameAudio.coin(); window.GameAudio && window.GameAudio.jingleLevel && window.GameAudio.jingleLevel(); } catch (e) {}
      if (D.UI && D.UI.toast) D.UI.toast(dgSum || ('보물 상자 · 코인 +' + gain + ' · 진화 사탕 +2' + (dgEqTxt ? ' · ' + dgEqTxt : '')), 'good');
      /* v112: 보물 상자 피드백 선명화 — 황금 POP + loot 햅틱 */
      try { window.CPL_POP?.show?.('+' + gain + ' 코인', '보물 상자', 'crit', window.innerWidth * 0.5, window.innerHeight * 0.42); } catch (e) {}
      try { window.CPL_HAPTICS?.play?.('loot'); } catch (e) {}
      try { window.GameAudio && window.GameAudio.jingleJackpot && window.GameAudio.jingleJackpot(); } catch (e) {}
      if (D.UI && D.UI.refreshHud) D.UI.refreshHud();
      if (c.mesh) c.mesh.visible = false;
    }
  });
  /* v90: 회복의 샘 + 바닥 함정 타일 */
  try { dgUpdateGimmicks(G2, dt, t, p); } catch (e) { try { window.__dgGimmickErr = String(e && e.stack || e); } catch (er) {} }
  /* v151: 3D 돌가시 버스트·Kenney 스파이크 페이드 */
  try { dgUpdateRockBursts(_rdt); } catch (e) {}
  try { dgUpdateFlashFx(_rdt); } catch (e) {}
  // 스켈레톤 무리 AI
  let nearestMob = null, nearestD = 1e9, mobAttackers = 0;
  for (const m of G2.mobs) {
    if (m.dying) { m.dieT -= dt; if (m.dieT <= 0) { m.dying = false; m.active = false; m.group.visible = false; } else if (m.mixer) m.mixer.update(dt); continue; }
    if (!m.alive) continue;
    const dx = p.x - m.x, dz = p.z - m.z; const d = Math.hypot(dx, dz);
    if (d < nearestD) { nearestD = d; nearestMob = m; }
    const home = Math.hypot(m.x - m.homeX, m.z - m.homeZ);
    if (G2.state === 'play' && (d < 12 || m.aggro)) { const wasA = m.aggro; m.aggro = true; if (!wasA) dgSay(m, 'spot'); }
    if (m.aggro && d < 26 && G2.state === 'play') {
      mobAttackers++;
      if (m.windup > 0) {
        /* v9.9: 0.45초 공격 예고 — 붉은 기운 + 붉은 바닥 링이 차오르고, 웅크리며 뒤로 당김 */
        const tDur = m.RT.teleT || 0.45;
        m.windup -= dt; m.state = 'windup';
        const u = clamp(1 - m.windup / tDur, 0, 1);
        if (d > 3.2) { m.windup = 0; setMobTele(m, false, 0); }
        else {
          setMobTele(m, true, u);
          if (m.windup <= 0) {
            setMobTele(m, false, 0);
            m.swingT = 0.26; m.swingHit = false; m.state = 'atk'; m.atkT = 0.34; m.atkCd = 1.25;
            { const _pool = (m.acts.atks && m.acts.atks.length) ? m.acts.atks : (m.acts.atk ? [m.acts.atk] : []); if (_pool.length) { const _a = _pool[(m.atkN = ((m.atkN || 0) + 1)) % _pool.length]; try { m.cur !== 'atk' && m.cur && m.acts.atks && (function(){ const old = _pool[(m.atkN - 2 + _pool.length * 4) % _pool.length]; if (old && old !== _a) old.fadeOut(0.08); })(); _a.reset(); _a.timeScale = m.role === 'rogue' ? 1.9 : m.role === 'mage' ? 1.35 : 1.7; _a.play(); m.cur = 'atk'; } catch (e) {} } }
            try { window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(0); } catch (e) {}
            if (G2.fx) G2.fx.ring(m.x + dx / Math.max(0.01, d) * 1.0, m.z + dz / Math.max(0.01, d) * 1.0, { color: 0xff6a5a, r0: 0.3, r1: 1.7, life: 0.28 });
            try { if (G2.scene) dgSak(G2.scene, m.role === 'rogue' ? 'thrust_pierce' : 'slash_horizontal', { x: m.x + dx / Math.max(0.01, d) * 1.0, y: 1.1, z: m.z + dz / Math.max(0.01, d) * 1.0, pal: 'crimson_fury', size: 1.9, flip: dx < 0 }); } catch (e) {}
          }
        }
      } else if (m.swingT > 0) {
        /* v9.9: 실제 스윙 — 앞으로 돌진하고 타격 프레임(0.14s)에 데미지 (그 전에 빠지면 회피!) */
        m.swingT -= dt;
        if (!m.swingHit) {
          if (d > 1.25) { m.x += dx / d * 6.4 * dt; m.z += dz / d * 6.4 * dt; }
          if (m.swingT <= 0.14) {
            m.swingHit = true;
            const d2 = Math.hypot(p.x - m.x, p.z - m.z);
            if (!G2.dodgeT && d2 <= Math.max(2.0, (m.RT.teleR || 2.0) + 0.35)) {
              const dd = W.heroDamageTaken(p, m.RT.dmg);
              p.hp = Math.max(0, p.hp - dd); G2.hitFx = 0.35; G2.hurtFxT = 0.3;
              G2.facingLockT = Math.max(G2.facingLockT || 0, 0.9); /* v44(#47938): 피격이 시선을 뒤집지 못하게 */
              try { window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {}
              if (G2.fx) G2.fx.burst(p.x, 1.25, p.z, { color: 0xffb0a0, count: 12, speed: 3.0, up: 2.0, size: 0.3, life: 0.4, tex: 'star_08' });
              /* v127: 피격마다 무작위 HP 감소 토스트 제거 — HP 바·피격음·버스트로 충분 */
              if (p.hp <= 0) dgPlayerDown('mob');
            }
          }
        }
        if (m.swingT <= 0) { m.swingT = 0; m.state = 'chase'; }
      } else {
        if (d > 1.6) { const sp = m.RT.spd; m.x += dx / d * sp * dt; m.z += dz / d * sp * dt; m.state = 'chase'; }
        else m.state = 'atk';
        m.atkCd = Math.max(0, m.atkCd - dt);
        if (d <= 2.0 && m.atkCd <= 0) {
          m.windup = m.RT.teleT || 0.45; m.state = 'windup';
          if (m.acts.idle) { try { m.acts.idle.reset().play(); m.cur = 'idle'; } catch (e) {} }
        }
      }
    } else {
      // 배회 (홈 주변)
      const a = t * 0.5 + m.ph; const tx = m.homeX + Math.cos(a) * 2.6, tz = m.homeZ + Math.sin(a) * 2.6; const hd = Math.hypot(tx - m.x, tz - m.z);
      if (hd > 0.4) { m.x += (tx - m.x) / hd * 1.3 * dt; m.z += (tz - m.z) / hd * 1.3 * dt; if (m.acts.walk && m.cur !== 'walk' && m.cur !== 'hit' && m.cur !== 'atk') { try { m.acts.walk.reset().play(); m.cur = 'walk'; } catch (e) {} } }
      m.state = 'idle'; m.windup = 0; m.swingT = 0;
      if (m.tele) m.tele.visible = false;
      if (m._tintOn) setMobTele(m, false, 0);
      m.atkCd = Math.max(0, m.atkCd - dt);
    }
    // 모델 갱신
    if (m.mixer) m.mixer.update(dt);
    if (m.atkT > 0) m.atkT -= dt;
    const face = m.aggro ? Math.atan2(dx, dz) : Math.atan2(Math.cos(t * 0.5 + m.ph), Math.sin(t * 0.5 + m.ph));
    m.group.position.set(m.x, m.state === 'chase' ? Math.abs(Math.sin(t * 9 + m.ph)) * 0.08 : 0, m.z);
    m.group.rotation.y = face;
    if (m.flashT > 0) { m.flashT -= dt; if (m.flashT <= 0) m.mats.forEach(mm => { if (mm && mm.emissive) { const el = m.RT.elite; mm.emissive.setHex(el ? 0xaa1a1a : (m.role === 'mage' ? 0x6a2aff : 0x000000)); mm.emissiveIntensity = el ? 0.8 : (m.role === 'mage' ? 0.7 : 0); } }); }
    if (m.state === 'chase' && m.acts.run && m.cur !== 'run' && m.cur !== 'hit' && m.cur !== 'atk') { try { m.acts.run.reset().play(); m.cur = 'run'; } catch (e) {} }
    if (m.state === 'atk' && m.cur !== 'atk' && m.cur !== 'hit' && m.acts.idle) { try { m.acts.idle.reset().play(); m.cur = 'idle'; } catch (e) {} }
    if (m.state === 'idle' && m.cur !== 'idle' && m.cur !== 'hit' && m.cur !== 'atk' && m.acts.idle && (m.cur === 'run' || m.cur === 'walk' || !m.cur)) { try { m.acts.idle.reset().play(); m.cur = 'idle'; } catch (e) {} }
  }
  // 자동 공격 (가까운 잡몹 또는 보스)
  if (G2.state === 'play') {
    p.atkCd = Math.max(0, p.atkCd - dt);
    /* v44(#47938): 락된 적이 있으면 가장 가까운 다른 적이 아니라 락된 적을 계속 공격 */
    const _lk = (W.getLockedTarget ? W.getLockedTarget('dungeon') : null);
    const _autoT = _lk || nearestMob; const _autoD = _autoT ? Math.hypot(_autoT.x - p.x, _autoT.z - p.z) : 1e9;
    if (p.atkCd <= 0 && _autoT && _autoD < 3.2) { if (!(_joyMag > 0.15)) p.facing = Math.atan2(_autoT.x - p.x, _autoT.z - p.z); W.dungeonForceAttack(); }
  }
  /* v112: 2페이즈 '분노 폭발' 고대비 예고 원 진행/폭발 (보스가 그 사이 죽어도 반드시 정리되도록 블록 밖에서 처리) */
  if (G2.rageWarn) dgUpdateRageWarn(G2, dt);
  // 보스 AI
  const B = G2.boss;
  if (B && B.alive) {
    const d = Math.hypot(p.x - B.x, p.z - B.z);
    /* v88: HP 50% 이하 → 2페이즈 분노 (v112: 분노 2페이즈! 배너 + 히트스톱 + 고대비 예고 원) */
    if (G2.state === 'play' && !B.phase2 && B.hp <= B.maxHp * 0.5 && B.state !== 'sleep') dgBossPhase2(G2, B);
    /* v127: 보스 깨우기 토스트 제거 — 입장 배너(dgBossBanner) 하나만 */
    if (B.state === 'sleep' && d < 15 && G2.state === 'play') { B.state = 'idle'; try { window.GameAudio && window.GameAudio.roar && window.GameAudio.roar(); } catch (e) {} }
    if (B.state === 'idle' && G2.state === 'play') {
      /* 분노 폭발 예고 중에는 보스가 제자리에서 힘을 모은다 (이동·강타 보류) */
      if (!B.tele && !G2.rageWarn && d > 4.2) { B.x += (p.x - B.x) / d * B.spd * dt; B.z += (p.z - B.z) / d * B.spd * dt; }
      B.group.rotation.y = Math.atan2(p.x - B.x, p.z - B.z);
      if (!B.tele && !G2.rageWarn) {
        B.t += dt;
        if (B.t > (B.phase2 ? 2.7 : 4.2)) beginSlam(B, p);
      }
      if (p.atkCd <= 0 && d < (W.heroGear ? W.heroGear().range : 2.6) + 3.0 && W.heroDungeonStrike) {
        const st2 = W.heroDungeonStrike(p.x, p.z, B.x, B.z, G2.strike || (G2.strike = { combo: 0 }));
        if (st2) { p.atkCd = Math.max(0.40, st2.cd); G2.atkFxT = 0.2; G2.lastStrike = st2.text || ''; if (G2.hero && G2.hero.attack) G2.hero.attack({ dur: 0.4 }); W.dungeonHitBoss(st2.dmg); } /* v92: 0.40s 바닥 */
      }
    }
    if (B.tele) {
      B.tele.t -= dt;
      drawSlam(B.tele);
      if (B.tele.t <= 0) {
        if (G2.teleRing) G2.teleRing.visible = false;
        if (G2.fx) { if (!B.tele.inner) G2.fx.burst(B.tele.x, 0.6, B.tele.z, { color: 0xff8a6a, count: 22, speed: 4.2, up: 2.8, size: 0.4, life: 0.7, tex: 'smoke' }); }
        /* v151 (44112·44110): 평면 원·흰 링 폭발 제거 → 3D 돌가시 솟음 + Kenney 불꽃/충격 스파이크 + Sakuga */
        dgSpawnRockBurst(B.tele.x, B.tele.z, B.tele.r || 4.6, { count: B.tele.inner ? 20 : 14, innerK: B.tele.inner ? (B.tele.inner / (B.tele.r || 4.6)) : 0, hot: true, h: 1.5, life: 0.62 });
        dgKenneyFlash(B.tele.x, B.tele.z, B.tele.r || 4.6, { color: 0xff8a4a });
        /* v152: LowPolyVFX — 보스 강타 폭발에 각진 3D 파편·가시·연기 합류 (기존 돌가시·불꽃·Sakuga 위에 겹침) */
        try { dgLpGroundBlast(B.tele.x, B.tele.z, B.tele.r || 4.6, 'slam'); } catch (e) {}
        try { if (G2.scene) { dgSak3D(G2.scene, 'ground_slam', { x: B.tele.x, y: 1.4, z: B.tele.z, pal: 'crimson_fury', size: (B.tele.r || 4.6) * 2.1 }); dgSak(G2.scene, 'impact_splash', { x: B.tele.x, y: 1.1, z: B.tele.z, pal: 'crimson_fury', size: (B.tele.r || 4.6) * 1.4 }); if (G2._bossAura) { dgDropAura(G2._bossAura); G2._bossAura = null; } } } catch (e) {}
        const distance = Math.hypot(p.x - B.tele.x, p.z - B.tele.z);
        const exposed = distance >= (B.tele.inner || 0) && distance < B.tele.r;
        if (!G2.dodgeT && exposed) { const dd = W.heroDamageTaken(p, 22, true); p.hp = Math.max(0, p.hp - dd); G2.hitFx = 0.35; G2.facingLockT = Math.max(G2.facingLockT || 0, 0.9); try { window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {} }
        try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
        B.counterUsed = exposed && !G2.dodgeT;
        if (!B.counterUsed) {
          G2.fx?.ring(B.x, B.z, {color:0x75ffdb, r0:2.5, r1:.6, life:.85});
          try { if (G2.scene) dgSak(G2.scene, 'parry_clash', { x: B.x, y: 2.6, z: B.z, pal: 'azure_steel', size: 4.4 }); } catch (e) {}
          D.UI?.say?.('boss:counter', '지금 반격!', B.x, 6, B.z, G2.cam, .9);
        }
        B.tele = null; B.state = 'stun'; B.t = 0;
        if (p.hp <= 0) dgPlayerDown('slam');
      }
    } else if (B.state === 'stun') { B.t += dt; if (B.t > (B.phase2 ? 0.7 : 0.9)) { B.state = 'idle'; B.t = B.phase2 ? 1.5 : 2.2; } }
    if (B.flashT > 0) { B.flashT -= dt; if (B.flashT <= 0) B.mats.forEach(mm => { if (mm && mm.emissive) { if (B.phase2) { mm.emissive.setHex(0x6a1208); mm.emissiveIntensity = 0.95; } else { mm.emissive.setHex(0x000000); mm.emissiveIntensity = 0; } } }); }
    const motion = B.tele ? '1H_Melee_Attack_Chop' : B.state === 'stun' ? 'Hit_A'
      : B.state === 'idle' && d > 4.2 ? 'Running_A' : 'Idle';
    const action = B.actions[motion] || B.actions.Idle;
    if (action && B.action !== action) {
      B.action?.fadeOut(.1);
      const once = !!B.tele || B.state === 'stun';
      action.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
      action.clampWhenFinished = once;
      action.setDuration(B.tele ? (B.tele.duration || 1.15) * 1.7 : B.state === 'stun' ? .9 : action.getClip().duration);
      action.fadeIn(.1).play();
      B.action = action;
    }
    B.mixer?.update(dt);
    B.group.position.set(B.x, 0, B.z);
    if (B.glow) { if (B.phase2) { try { B.glow.material.color.setHex(0xff2a1a); } catch (e) {} B.glow.material.opacity = 0.6 + 0.3 * Math.sin(t * 9); } else B.glow.material.opacity = 0.45 + 0.2 * Math.sin(t * 5); }
  } else if (B && B.state === 'dead') {
    B.t += dt; const u = clamp(B.t / 1.1, 0, 1); B.group.scale.setScalar(Math.max(0.001, 1 - u)); B.group.rotation.z = u * 1.2; if (u >= 1) B.group.visible = false;
  }
  // 방 크리스탈 회전
  G2.rooms.forEach((r, i) => { if (r.crystal) { r.crystal.rotation.y = t * 1.4; r.crystal.position.y = 5.2 + Math.sin(t * 2 + i) * 0.4; } });
  if (G2.bossRune) { G2.bossRune.rotation.z = t * 0.25; G2.bossRune.material.opacity = 0.35 + 0.2 * Math.sin(t * 2); }
  // 횃불 일렁임 — v165: InstancedMesh(불꽃·글로우 각 1콜) 행렬만 갱신(빌보드 0)
  if (G2.torches && G2.torches.length) {
    const _tF = G2.torchFlameIM, _tG = G2.torchGlowIM;
    for (let i = 0; i < G2.torches.length; i++) { const q = G2.torches[i]; const _ii = q.i != null ? q.i : i; dgInstSet(_tF, _ii, q.x, q.y - 0.95, q.z, (q.big ? 2.35 : 1.72) + 0.25 * Math.sin(t * 7 + q.ph)); dgInstSet(_tG, _ii, q.x, q.y, q.z, q.gs * (0.94 + 0.08 * Math.sin(t * 5 + q.ph))); }
    if (_tF) _tF.instanceMatrix.needsUpdate = true; if (_tG) _tG.instanceMatrix.needsUpdate = true;
  }
  if (G2.braziers && G2.braziers.length && G2.brazierFlameIM) {
    for (let i = 0; i < G2.braziers.length; i++) { const bz = G2.braziers[i]; dgInstSet(G2.brazierFlameIM, i, bz.x, 1.48, bz.z, 1.72 + 0.22 * Math.sin(t * 8.3 + bz.ph)); dgInstSet(G2.brazierGlowIM, i, bz.x, 1.7, bz.z, 0.75 * (0.94 + 0.1 * Math.sin(t * 5.6 + bz.ph))); }
    G2.brazierFlameIM.instanceMatrix.needsUpdate = true; G2.brazierGlowIM.instanceMatrix.needsUpdate = true;
  }
  // 플레이어 모험가 비주얼 (진짜 공격 애니메이션 유지)
  if (G2.hero) {
    /* v172(71383): 던전 보행도 필드와 같은 gait — 속도 비례 재생속도(0.7~1.45) · 걷기↔달리기 히스테리시스 · 정지 감쇠 · 보폭 동기 바운스 */
    const _GVd = W.V161CharAnims && W.V161CharAnims.v172;
    const _ggd = G2._v172Gait || (G2._v172Gait = (_GVd ? _GVd.newGait() : { mode: 'idle', clip: 'walk', k: 0, rate: 1, stride: 0.85, cadence: 0, bob: 0, speed: 0 }));
    if (_GVd) { try { _GVd.step(_ggd, p.speed, dt); } catch (e) {} }
    else {
      const _md = p.speed > 0.25 ? ((_ggd.mode === 'run' ? p.speed >= 2.55 : p.speed >= 3.0) ? 'run' : 'walk') : 'idle';
      _ggd.mode = _md; if (_md !== 'idle') { _ggd.clip = _md; _ggd.k = Math.min(1, _ggd.k + dt / 0.10); _ggd.rate = clamp(p.speed / (_md === 'walk' ? 2.6 : 7.4), 0.7, 1.45); } else { _ggd.k = Math.max(0, _ggd.k - dt / 0.20); _ggd.rate = 0.7 + (_ggd.rate - 0.7) * _ggd.k; }
      _ggd.stride += dt * 6.2831853 * (_ggd.clip === 'run' ? 1.62 : 1.05) * _ggd.rate;
      _ggd.bob = (_ggd.clip === 'run' ? 0.052 : 0.030) * Math.abs(Math.sin(_ggd.stride)) * _ggd.k;
    }
    const hop = _ggd.k > 0.02 ? Math.abs(Math.sin(_ggd.stride)) * (_ggd.clip === 'run' ? 0.1 : 0.06) * _ggd.k : 0;
    const sq = G2.heroSquash || 0; const bounce = G2.heroReactT > 0 ? Math.abs(Math.sin(G2.heroReactT * 16)) * 0.14 : 0;
    G2.hero.group.position.set(p.x, hop + bounce + (p.jumpY || 0), p.z); G2.hero.group.rotation.y = p.facing;
    if(G2.hero.nativeRig)G2.hero.group.scale.setScalar(1);else G2.hero.group.scale.set(1 + sq * 0.2, 1 - sq * 0.16, 1 + sq * 0.2);
    /* v116(감사 1 #1): 필드(petland-world.js)와 동일 기준 — GLB 3연타 클립명이 Attack2/3 이어도 공격 중 Idle 로 덮어쓰지 않는다 */
    const oneShot = (G2.hero._atkT || 0) > 0 && G2.hero.cur !== 'Idle' && G2.hero.cur !== 'Running_A' && G2.hero.cur !== 'Walking_A';
    if (!oneShot) {
      if (_ggd.mode === 'run') G2.hero.play('Running_A', _ggd.rate);
      else if (_ggd.mode === 'walk') G2.hero.play('Walking_A', _ggd.rate);
      else if (_ggd.k > 0.02) G2.hero.play(_ggd.clip === 'run' ? 'Running_A' : 'Walking_A', _ggd.rate);
      else G2.hero.play('Idle', 1);
    }
    G2.hero.update(dt);
  }
  // 플레이어 조명 · 카메라 (거대한 공간이 한눈에 들어오는 넓은 시야)
  G2.playerLight.position.set(p.x, 6.5, p.z + 3.0);
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  G2.cam.fov = portrait ? 62 : 58; G2.cam.aspect = asp; G2.cam.updateProjectionMatrix();
  /* v10.5: 55° 쿼터뷰 궤도 카메라 (yaw/pitch/zoom) + 방 벽 안쪽 클램프 */
  const ck = Math.min(1, dt * 7);
  if (G2.camDist == null) G2.camDist = portrait ? 17.2 : 15.2;
  const cpitch = clamp(G2.camPitch == null ? 0.96 : G2.camPitch, 0.78, 1.15);
  const cyaw = G2.camYaw || 0;
  /* v51(기준표 §1): 거대 보스(5.3m · 3.7×) 조우 시 카메라가 부드럽게 뒤로 빠져 전신 + 예고 링이 한 화면에 */
  { const _bo = !!(B && B.alive && B.state !== 'sleep' && G2.state === 'play'); G2.bossCam = clamp((G2.bossCam || 0) + ((_bo ? 1 : 0) - (G2.bossCam || 0)) * Math.min(1, dt * 2.4), 0, 1); }
  const _bck = G2.bossCam || 0;
  /* 보스 카메라: 뒤로만 빼면 기둥·문틀에 가려짐 → 피치를 함께 올려 더 높은 3/4 탑뷰로 */
  const _bp = Math.min(1.22, cpitch + 0.16 * _bck);
  /* v88: 보스룸 입장 드라마 — 1.9초 줌-인(ease) + 카메라 흔들림 */
  const _biU = G2.bossIntro ? clamp(G2.bossIntro.t / G2.bossIntro.dur, 0, 1) : 0;
  const _bi = G2.bossIntro ? Math.sin(_biU * Math.PI) : 0;
  const wantDist = clamp(G2.camDist, 8, 24) * (1 + 0.22 * _bck) * (1 - 0.30 * _bi);
  let cdist = wantDist; let _tp = null; G2._camClamped = false;
  for (let k = 0; k < 14; k++) { _tp = { x: p.x + Math.sin(cyaw) * Math.cos(_bp) * cdist, y: 1.35 + Math.sin(_bp) * cdist, z: p.z + Math.cos(cyaw) * Math.cos(_bp) * cdist }; if (G2.canWalk(_tp.x, _tp.z) || cdist <= 6.5) break; cdist *= 0.9; G2._camClamped = true; }
  G2.cam.position.x = lerp(G2.cam.position.x, _tp.x, ck); G2.cam.position.y = lerp(G2.cam.position.y, _tp.y, ck); G2.cam.position.z = lerp(G2.cam.position.z, _tp.z, ck);
  { const _sh = Math.max(_bi * 0.5, G2.camShake || 0); if (_sh > 0.001) { G2.cam.position.x += (Math.random() - 0.5) * _sh * 0.6; G2.cam.position.y += (Math.random() - 0.5) * _sh * 0.35; } }
  const _bck2 = Math.min(1, _bck + _bi * 0.9);
  const _blx = (B && B.alive) ? (B.x - p.x) * 0.40 * _bck2 : 0, _blz = (B && B.alive) ? (B.z - p.z) * 0.40 * _bck2 : 0;
  G2.cam.lookAt(p.x + _blx, 1.7 + 0.95 * _bck2, p.z + (portrait ? 0.25 : 0.55) + _blz);
  if (G2.scene.fog) { const _th = G2.theme || dgThemeFor(G2.floor || 1); G2.scene.fog.near = _th.fogN; G2.scene.fog.far = _th.fogF; } /* v84: 테마별 안개 */
  if (G2.fx) G2.fx.update(dt);
  // 미니맵 (≈8Hz)
  G2.mapT -= dt; if (G2.mapT <= 0) { G2.mapT = 0.12; drawDungeonMap(); }
  // 미니맵·방 이름 DOM 갱신
  if (D.UI && D.UI.dungeonHudTick) { try { D.UI.dungeonHudTick(rm); } catch (e) {} }
  /* v151: 귀환 포탈 회전·소용돌이 + 포탈 반경 진입 시 마을 귀환 (마지막에 실행 — 귀환 시 즉시 종료) */
  try { dgUpdatePortal(_rdt); } catch (e) {}
  try { dgPortalTick(); } catch (e) {}
};

W.dungeonState = function(){
  const G2 = G; const p = G2.player; const B = G2.boss;
  if (!G2 || !G2.rooms || !p) return { active: false, state: 'idle', roomNow: 0, player: null, boss: null };
  const adj = G2.rooms.map(() => []); G2.edges.forEach(e => { adj[e.a].push(e.b); adj[e.b].push(e.a); });
  const seen = new Set([0]); const q = [0]; while (q.length) { const a = q.shift(); adj[a].forEach(b => { if (!seen.has(b)) { seen.add(b); q.push(b); } }); }
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  G2.rooms.forEach(r => { minX = Math.min(minX, r.x - r.r); maxX = Math.max(maxX, r.x + r.r); minZ = Math.min(minZ, r.z - r.r); maxZ = Math.max(maxZ, r.z + r.r); });
  const aliveMobs = G2.mobs ? G2.mobs.filter(m => m.alive).length : 0;
  return {
    active: G2.state !== 'idle', state: G2.state, roomNow: G2.roomNow, roomType: G2.rooms[G2.roomNow] ? G2.rooms[G2.roomNow].type : null,
    rooms: G2.rooms.map(r => ({ id: r.id, type: r.type, ko: r.ko, x: +r.x.toFixed(1), z: +r.z.toFixed(1), r: r.r, h: r.h, visited: !!r.visited, cleared: !!r.cleared, mobs: r.mobs ? r.mobs.filter(m => m.alive).length : 0 })),
    edges: G2.edges.map(e => ({ a: e.a, b: e.b })), mstCount: G2.layoutMeta ? G2.layoutMeta.mstCount : 0, loopCount: G2.layoutMeta ? G2.layoutMeta.loopCount : 0,
    reachable: seen.size, roomCount: G2.rooms.length, span: { x: Math.round(maxX - minX), z: Math.round(maxZ - minZ), minX, maxX, minZ, maxZ }, corridorWidth: CORR_HALF * 2,
    mobs: { total: G2.mobs ? G2.mobs.length : 0, alive: aliveMobs, killed: G2.runRewards ? (G2.runRewards.mobs || 0) : 0 },
    combo: G2.combo || 0, comboT: +(G2.comboT || 0).toFixed(2), bestCombo: G2.bestCombo || 0, bossCam: +(G2.bossCam || 0).toFixed(2), mapBig: !!G2.mapBig, mapDrawn: G2._mapDrawn || null, mobTypes: (function(){ const k = {}; (G2.mobs || []).forEach(m => { if (m.alive) k[m.role] = (k[m.role] || 0) + 1; }); return k; })(), mobKinds: (function(){ const k = {}; (G2.mobs || []).forEach(m => { if (m.alive) { const kk = (m.src || (m.RT && m.RT.src) || '?') + ':' + m.role; k[kk] = (k[kk] || 0) + 1; } }); return k; })(),
    player: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), hp: Math.round(p.hp), maxHp: Math.round(p.maxHp), rawHp: p.hp, facing: +p.facing.toFixed(2), jumpY: +(p.jumpY || 0).toFixed(2) },
    boss: B ? { alive: B.alive, hp: Math.round(B.hp), maxHp: Math.round(B.maxHp), scaleH: (B.model && B.maxHp > 0 ? 5.3 : 5.3), state: B.state, x: +B.x.toFixed(1), z: +B.z.toFixed(1), phase2: !!B.phase2, rageAura: !!G2._bossRageAura, goldAura: !!G2._bossGoldAura, intro: G2.bossIntro ? +G2.bossIntro.t.toFixed(2) : null, banner: (function(){ var e = document.getElementById('dgBossBanner'); return e && e.classList.contains('on') ? e.textContent : ''; })(), tele: B.tele ? { r: B.tele.r, inner: B.tele.inner || 0, x: +B.tele.x.toFixed(1), z: +B.tele.z.toFixed(1), t: +B.tele.t.toFixed(2) } : null } : null,
    /* v112: 2페이즈 분노 폭발 예고 원·히트스톱·층 토스트 진단 */
    rageWarn: G2.rageWarn ? { x: +G2.rageWarn.x.toFixed(1), z: +G2.rageWarn.z.toFixed(1), r: G2.rageWarn.r, t: +G2.rageWarn.t.toFixed(2), dur: G2.rageWarn.dur, visible: !!(G2.rageRing && G2.rageRing.visible) } : null,
    rageRingVisible: !!(G2.rageRing && G2.rageRing.visible), lastRageWarn: G2.lastRageWarn || null, hitstopT: +(G2.hitstopT || 0).toFixed(3), floorToast: G2._lastFloorToast || null,
    bossDefeated: !!D.game.dungeon.bossDefeated, rareUnlocked: !!D.game.dungeon.rareUnlocked, cleared: D.game.dungeon.cleared || 0,
    floor: G2.floor || 1, theme: (G2.theme && G2.theme.ko) || '', themeKey: (G2.theme && G2.theme.key) || 'stone', nextFloor: (G2.floor || 1) + 1, bossHpMul: dgFloorMul(),
    chests: G2.chests.map(c => ({ x: +c.x.toFixed(1), z: +c.z.toFixed(1), opened: !!c.opened })), runRewards: G2.runRewards, bossResult: G2.bossResult,
    instWalls: G2.walls ? G2.walls.count : 0, instPillars: G2.pillars ? G2.pillars.count : 0, torches: G2.torches.length, renderCalls: W.renderer ? W.renderer.info.render.calls : 0,
    gimmicks: { fountain: (G2.fountains || []).map(f => ({ x: +f.x.toFixed(1), z: +f.z.toFixed(1), healed: !!f.healed, healAmt: f.healAmt || 0 })), traps: (G2.traps || []).map(tr => ({ x: +tr.x.toFixed(1), z: +tr.z.toFixed(1), room: tr.room, r: tr.r, warn: !!tr.warnNow, active: !!tr.activeNow, rise: +(tr.rise > 0 ? tr.rise : 0).toFixed(2) })), trapHits: G2.trapHits || 0, lastTrapHit: G2.lastTrapHit || null, lastHeal: G2.lastHeal || null, lastChest: G2.lastChest || null, gimmickErr: G2._gimmickErr || null },
    minimap: !!document.getElementById('dungeonMinimap'),
    /* v151: 승리 연출·클리어 통계·귀환 포탈·쓰러짐 진단 */
    victory: G2.victory ? { t: +(G2.victory.t || 0).toFixed(2), dur: G2.victory.dur, shown: !!G2.victory.shown } : null,
    clearStats: G2.clearStats || null, downInfo: G2.downInfo || null, slowmoT: +(G2.slowmoT || 0).toFixed(2), lowpoly: G2.lastLp || null,
    portal: G2.portal ? { active: !!G2.portal.active, visible: !!G2.portal.visible, x: +G2.portal.x.toFixed(1), z: +G2.portal.z.toFixed(1), r: G2.portal.r, used: !!G2.portal.used, hasGroup: !!G2.portal.group } : null,
    cam: W.dungeonCamInfo(), props: { braziers: G2.braziers ? G2.braziers.length : 0, skullPiles: G2.skulls || 0, total: G2.propCount || 0, pillars: G2.pillars ? G2.pillars.count : 0 }, cutaway: { walls: (G2.wallFadedIdx || []).length, pillars: (G2.pillarFadedIdx || []).length }
  };
};
W.dungeonTeleport = function(roomIdx){ const r = G.rooms[clamp(roomIdx | 0, 0, G.rooms.length - 1)]; if (!r) return null; G.player.x = r.x; G.player.z = r.z + (r.type === 'boss' ? 12 : 0); G.player.vx = 0; G.player.vz = 0; G.roomNow = r.id; G.rooms.forEach(q => { if (q.id === r.id) q.visited = true; }); return { x: G.player.x, z: G.player.z, type: r.type }; };
/* v152: LowPolyVFX 실전 연동 QA 진입점 (테마 매핑 · 지면 폭발 헬퍼) */
W.dungeonLpTheme = function(){ return dgLpTheme(); };
W.dungeonLpBlast = function(x, z, r, kind){ return dgLpGroundBlast(x, z, r, kind); };
/* v165: 3D 퍼사드·Sakuga→3D QA 진입점 (프레임 예산 · 스로틀 계약 검사) */
W.dungeonMakeFx3D = function(base){ return dgMakeFx3D(base); };
W.dungeonSak3D = function(scene, effect, o){ return dgSak3D(scene, effect, o); };
W.dungeonSak = function(scene, effect, o){ return dgSak(scene, effect, o); };
W.dungeonLowFx = function(){ return dgLowFx(); };
W.dungeonThrottle = function(kind, ms){ return dgThrottle(kind, ms); };
/* v151: 테스트·QA 진입점 */
W.dungeonTickVictory = function(dt){ try { return dgTickVictory(dt); } catch (e) { return null; } };
W.dungeonPortalTick = function(){ try { return dgPortalTick(); } catch (e) { return { entered: false }; } };
W.dungeonPortalState = function(){ const p = G.portal; return p ? { active: !!p.active, visible: !!p.visible, x: p.x, z: p.z, r: p.r, used: !!p.used, hasGroup: !!p.group } : null; };
W.dungeonDown = function(cause){ return dgPlayerDown(cause); };
W.onDungeonClear = null;

})(window.CPL);
