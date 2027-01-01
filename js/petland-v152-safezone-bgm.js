/* 🏘️ v152 병렬 2 — 마을 안전 구역(몬스터 진입 0) & 구역별 BGM 자동 전환 (#66941)
   "던전이나 마을 배경 음악이 달라야지 ㅠㅠ 마을 안은 평화롭고 몬스터 나오는곳부터 긴장감을 있게 마을안에는 몬스터 못들어오게"
   ────────────────────────────────────────────────────────────────────────────────────────────
   v161(#44184) "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
     · 초대형 안전 마을 확장 — 광장 안전 반지름 20 → 49m (마이홈 8채 + 카페/상점가 꽃길 + 피크닉/달빛 호수 부두 + 외곽 울타리 47.2m 전부 안).
     · 몬스터 1차 링 캠프 6곳을 확장 마을 울타리 바깥(반경 57~65m)으로 이전 — 스폰 링 3m 까지 안전 구역 밖(최소 5m 여유).
     · 돌발 레이드 6지점도 울타리 바깥 전용 지점으로 이전 — 안쪽에서 스폰되면 첫 프레임에 바깥 지점으로 옮기고 빛기둥·링·그룹 좌표까지 동기화.
     · 지역 칩(UI.arcade.zoneInfo) 래핑 — 안전 구역 안에서 '들판' 대신 '마을 · N일차'. (기존 명소 id 는 그대로)

   ① 마을 안전 구역 (window.VillageSafeZone)
      - 실제 월드 좌표 측정값(광장 코블 12.7 · 오락실 줄 11.7 · 분수 0,-2.5 · 우물 -15.8,10.6 · 카페 -16,-6.5 r 5.4 ·
        결투장 기둥 링 22.5,7.8 r 6.4 · 달빛 연못 -30,24 r 6.2 + 부두 · 연못 오솔길)으로 만든 원 5개의 합집합.
      - 몬스터 캠프 최근접(0,-30) (34,6) (-34,-4) (4,34) (-24,-27) (27,-24) 와 돌발 레이드 6개 지점은 모두 경계 바깥.
      - 필드 몬스터가 안전 구역 안에 들어오면 → 경계 바깥으로 즉시 밀어내기(클램프) + 어그로 해제 + 공격 예고 취소 + 스폰 지점 복귀(leash).
      - 플레이어가 안전 구역 안에 있을 때는 → 몬스터 선공/투사체 발사 0(궁수 화살은 안전 구역 목표면 제거) · 돌발 레이드 슬라임도 비활성.
      - W.updateField / W.initWildV93 를 런타임에 감싸기만 한다(기존 파일 무수정 · v150/v151 병렬과 충돌 0).
   ② 구역별 BGM 자동 전환
      - W.fieldMood 를 덮어써서 마을 안 = village(낮)·night(밤) / 마을 밖 = danger(긴장) / 명소(성채·숲·호수·설원)는 기존 고유곡 유지 / 던전 = dungeon(기존).
      - 경계 잡음 0: 안전 구역을 벗어나면 즉시 몬스터 구역 BGM, 안으로 들어올 때는 2m 안쪽까지 들어와야 마을 BGM(히스테리시스).
      - 같은 구역 안에서는 setMood 를 다시 호출하지 않는다(재시작 0). 전환은 audio.js 의 0.8s/0.7s 크로스페이드.
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W || (D.W = {});
const Sfx = function(){ try { return window.GameAudio || {}; } catch (e) { return {}; } };

/* ================================================================ 1) 마을 안전 구역 지오메트리 (petland-world.js 실측) */
const VILLAGE_SAFE_RADIUS = 49;     /* v161(#44184): 초대형 안전 마을 — 광장 20 → 49m. 마이홈 8채(최대 42.3m)+마당(45.4m)+외곽 울타리(47.2m) 전부 안 */
const SAFE_CIRCLES = [
  { id: 'hub',   ko: '마을',       x: 0,    z: 0,    r: 49 },    /* v161: 초대형 마을 전체 — 광장·오락실·분수·우물·결투장·카페·상점가 꽃길·마이홈 8채·외곽 울타리 */
  { id: 'cafe',  ko: '내 카페',     x: -16,  z: -6.5, r: 10 },    /* 카페 건물 반지름 5.4 + 앞마당·배럴 */
  { id: 'arena', ko: '결투장',     x: 22.5, z: 7.8,  r: 8.5 },   /* 결투장 기둥 링 6.4 + 관람 여유 */
  { id: 'trail', ko: '연못 오솔길', x: -14,  z: 16,   r: 8.5 },   /* 광장 ↔ 연못 흙길(곡선 좌표 -11.5,14.5 ~ -19,18.6) */
  { id: 'pond',  ko: '달빛 연못',   x: -30,  z: 24,   r: 11 }     /* 연못 6.2 + 부두(-28.8,23) + 등불 — 남서쪽 0.4m 돌출 */
];
/* v161(#44184): 몬스터 1차 링 캠프 6곳을 확장 마을 울타리(반경 47.2m) 바깥으로 이전 — 스폰 링 3m 까지 안전 구역 밖(최소 5.2m 여유).
   petland-wild-v93.js 무수정 — initWildV93 직후 WILD.camps[0..5] 와 소속 몬스터·스폰 홈을 좌표 이동한다. */
const VILLAGE_CAMP_DEFS = [
  { x: 10,  z: -62 },   /* 0 북   — 기존 (0,-30) → r 62.8 (안전 여유 13.8m) */
  { x: 56,  z: 16 },    /* 1 동   — 기존 (34,6)  → r 58.2 (여유 9.2m) */
  { x: -56, z: -12 },   /* 2 서   — 기존 (-34,-4) → r 57.3 (여유 8.3m) */
  { x: 8,   z: 57 },    /* 3 남   — 기존 (4,34)  → r 57.6 (여유 8.6m) */
  { x: -38, z: -52 },   /* 4 북서 — 기존 (-24,-27) → r 64.4 (여유 15.4m) */
  { x: 44,  z: -40 }    /* 5 북동(보스) — 기존 (27,-24) → r 59.5 (여유 10.5m) */
];
/* v161: 돌발 레이드 6지점 — 확장 마을 울타리 바깥(안전 구역 밖, 최소 5.6m 여유) */
const VILLAGE_RAID_SPOTS = [
  [0, -55, '북쪽'], [30, -46, '북동쪽'], [-55, 0, '서쪽'],
  [-8, 54, '남쪽'], [25, -50, '북동쪽'], [-36, -42, '북서쪽']
];
const SAFE_MARGIN = 0.45;           /* 몬스터를 경계 바깥으로 밀어낼 때의 여유(m) */
const GUARD_MARGIN = 0.6;          /* 경계 0.6m 이내 = 이번 프레임에 걸어 들어올 수 있음 → 선공 금지 가드 */
const RAID_PARK_MARGIN = 30;        /* 안전 구역 안 플레이어를 향해 레이드 슬라임을 잠시 세워 두는 거리(이번 프레임만) */
const ZONE_HYSTERESIS = 2.0;        /* 안전 구역으로 들어올 때 2m 안쪽까지 — 경계 떨림 0 */
const SAFE_HINT_CD = 90;            /* 안전 구역 안내 토스트 쿨다운(초) — 스팸 금지 */
const LANDMARK_MOODS = { citadel: 'citadel', forest: 'forest', deepforest: 'forest', lake: 'lake', snowfield: 'snow' };

const state = { inVillage: true, s: -99, x: 0, z: 5.6, t: 0, lastMood: null, lastToastT: -1e9, changes: 0, combatT: -1e9 };
const stats = { steps: 0, clamps: 0, aggroResets: 0, phaseCancels: 0, arrowsCulled: 0, raidDisengage: 0, raidRelocated: 0, campsMoved: 0, leashes: 0, moodSwitches: 0, restarts: 0, toasts: 0 };

/* ---- 순수 지오메트리 ---- */
function signedDist(x, z){
  let s = Infinity;
  for (let i = 0; i < SAFE_CIRCLES.length; i++) { const c = SAFE_CIRCLES[i]; const d = Math.hypot(x - c.x, z - c.z) - c.r; if (d < s) s = d; }
  return s;
}
function isSafe(x, z){ return signedDist(x, z) <= 0; }
function isInSafeZone(x, z){ return isSafe(x, z); }   /* v161: 별칭 — 테스트·외부 조회용 */
function circleAt(x, z){
  let best = null, bd = 1e9;
  for (let i = 0; i < SAFE_CIRCLES.length; i++) { const c = SAFE_CIRCLES[i]; const d = Math.hypot(x - c.x, z - c.z) - c.r; if (d <= 0 && d < bd) { bd = d; best = c; } }
  return best;
}
function zoneKey(x, z){ return isSafe(x, z) ? 'village' : 'field'; }
function zoneName(x, z){ const k = zoneKey(x, z); return k === 'village' ? '마을 안전 구역' : '몬스터 구역'; }
/* 원 합집합 바깥으로 밀어내기 — 안에 있으면 가장 가까운 바깥(림 + margin)까지. 겹친 원 때문에 밀려들어간 경우 반복 수렴 */
function clampOut(x, z, margin){
  const m = margin == null ? SAFE_MARGIN : margin;
  let px = x, pz = z, pushed = false;
  for (let iter = 0; iter < 16; iter++) {
    let inside = false;
    for (let i = 0; i < SAFE_CIRCLES.length; i++) {
      const c = SAFE_CIRCLES[i]; const dx = px - c.x, dz = pz - c.z; const d = Math.hypot(dx, dz); const lim = c.r + m;
      if (d < lim) {
        const ux = d < 1e-6 ? 1 : dx / d, uz = d < 1e-6 ? 0 : dz / d;
        px = c.x + ux * lim; pz = c.z + uz * lim; pushed = true; inside = true;
      }
    }
    if (!inside) break;
  }
  /* 최후 안전망: 16회 안에 못 나오면 광장 중심에서 방사형으로 확실히 바깥으로 (연못 돌출부까지 재검사) */
  if (signedDist(px, pz) <= 0) {
    const d = Math.hypot(px, pz) || 1; const lim = VILLAGE_SAFE_RADIUS + m;
    px = px / d * lim; pz = pz / d * lim; pushed = true;
    for (let i = 0; i < SAFE_CIRCLES.length; i++) {
      const c = SAFE_CIRCLES[i]; const dx = px - c.x, dz = pz - c.z; const dd = Math.hypot(dx, dz); const lm = c.r + m;
      if (dd < lm) { const ux = dd < 1e-6 ? 1 : dx / dd, uz = dd < 1e-6 ? 0 : dz / dd; px = c.x + ux * lm; pz = c.z + uz * lm; }
    }
  }
  return { x: px, z: pz, pushed: pushed };
}

/* ---- 구역 상태 (히스테리시스): 밖으로 나가면 즉시 field, 안으로는 2m 깊이 들어와야 village ---- */
function update(x, z){
  const s = signedDist(x, z);
  const prev = state.inVillage;
  if (prev) { if (s > 0) state.inVillage = false; }
  else if (s < -ZONE_HYSTERESIS) state.inVillage = true;
  const changed = prev !== state.inVillage;
  state.x = x; state.z = z; state.s = s;
  if (changed) state.changes++;
  return { inVillage: state.inVillage, changed: changed, s: s };
}
function isNightNow(){
  const t = (D.game && typeof D.game.time === 'number') ? D.game.time : 0.3;
  return (t >= 0.62 && t < 0.88) || t >= 0.88 || t < 0.08;   /* petland-v95 zoneMoodFor 의 밤 판정과 동일 */
}
function zoneId(){
  try { if (D.UI && D.UI.arcade && D.UI.arcade.zoneInfo) return D.UI.arcade.zoneInfo().id || 'field'; } catch (e) {}
  return 'field';
}
function moodFromState(night, zone){
  if (state.inVillage) return night ? 'night' : 'village';
  if (!night) { const lm = LANDMARK_MOODS[zone || zoneId()]; if (lm && !landmarkCombatHot()) return lm; }
  return 'danger';
}
/* 테스트·디버그용: (x,z) 로 이동했을 때의 무드 — 히스테리시스 상태를 함께 갱신한다 */
function moodAt(x, z, night, zone){
  update(x, z);
  return moodFromState(night === undefined ? isNightNow() : !!night, zone);
}
/* v161(#68133): 마을 밖 명소(성채·숲·호수·설원)에서도 실제 교전/돌발 레이드가 벌어지면 평화 명소곡 대신 전투곡(danger)!
   - 돌발 레이드 슬라임이 깨어 있거나(awake), 필드 몬스터가 추격/공격 예고 중이면 전투 열기(combat hot)로 판정
   - 추격이 끊긴 뒤에도 4초간은 전투곡을 유지(경계 떨림 0) — fieldCombatHot 은 updateField 훅(매 프레임)에서 state.t 를 갱신한다 */
const COMBAT_HOLD_SEC = 4.0;
function fieldCombatHot(){
  try {
    const WILD = W.wildV93; const Fd = W.field; const p = Fd && Fd.player; if (!WILD || !p) return false;
    const R = WILD.raid;
    if (R && R.active && R.ent && R.ent.awake) { state.combatT = state.t + COMBAT_HOLD_SEC; return true; }
    const pool = WILD.pool || [];
    for (let i = 0; i < pool.length; i++) {
      const M = pool[i]; if (!M || !M.active || M.dying) continue;
      if (M.state === 'chase' || M.phase) { state.combatT = state.t + COMBAT_HOLD_SEC; return true; }
    }
  } catch (e) {}
  return state.t < state.combatT;
}
function landmarkCombatHot(){ try { return state.t < state.combatT || fieldCombatHot(); } catch (e) { return false; } }

/* ================================================================ 2) window.VillageSafeZone 공개 API */
const SZ = window.VillageSafeZone = {
  version: 'v152',
  radius: VILLAGE_SAFE_RADIUS,
  circles: SAFE_CIRCLES,
  margin: SAFE_MARGIN,
  hysteresis: ZONE_HYSTERESIS,
  hintCooldown: SAFE_HINT_CD,
  state: state,
  stats: stats,
  signedDist: signedDist,
  isSafe: isSafe,
  isInSafeZone: isInSafeZone,
  campDefs: VILLAGE_CAMP_DEFS,
  raidSpots: VILLAGE_RAID_SPOTS,
  circleAt: circleAt,
  clampOut: clampOut,
  zoneKey: zoneKey,
  zoneName: zoneName,
  update: update,
  moodAt: moodAt,
  moodFromState: function(night, zone){ return moodFromState(!!night, zone); },
  reset: function(x, z){
    state.inVillage = true; state.s = -99; state.t = 0; state.lastMood = null; state.lastToastT = -1e9; state.changes = 0; state.combatT = -1e9;
    stats.steps = stats.clamps = stats.aggroResets = stats.phaseCancels = stats.arrowsCulled = stats.raidDisengage = stats.raidRelocated = stats.campsMoved = stats.leashes = stats.moodSwitches = stats.restarts = stats.toasts = 0;
    if (typeof x === 'number' && typeof z === 'number') { state.x = x; state.z = z; state.inVillage = isSafe(x, z); }
    return state;
  },
  install: install,
  installed: false
};

/* ================================================================ 3) BGM 무드 — W.fieldMood 덮어쓰기 */
const origFieldMood = (typeof W.fieldMood === 'function') ? W.fieldMood : null;
W.v152OrigFieldMood = origFieldMood;
W.fieldMood = function(){
  const Fd = W.field; const p = Fd && Fd.player;
  const night = isNightNow();
  if (!p) return night ? 'night' : 'village';
  update(p.x, p.z);
  /* v161(#68133): 마을 밖에서 교전/레이드 중이면 명소 평화곡 대신 danger (전투곡) */
  if (!state.inVillage && fieldCombatHot()) return 'danger';
  return moodFromState(night);
};

/* ================================================================ 4) 필드 몬스터 안전 구역 강제 */
function cancelMobAttack(M){
  if (M.phase) { M.phase = ''; M.phaseT = 0; stats.phaseCancels++; }
  const teleOn = !!(M.tele && M.tele.visible);
  if (teleOn) {
    if (M.m && M.m.mats) M.m.mats.forEach(function(mm){
      if (mm && mm.emissive) {
        const base = (mm.userData && mm.userData.baseEmissive != null) ? mm.userData.baseEmissive : 0;
        mm.emissive.setHex(base);
        mm.emissiveIntensity = (mm.userData && mm.userData.baseEmissiveI != null) ? mm.userData.baseEmissiveI : 1;
      }
    });
  }
  if (M.tele) M.tele.visible = false;
  if (M.teleArc) M.teleArc.visible = false;
  if (M.teleFill) M.teleFill.visible = false;
  if (M.teleWarn) M.teleWarn.visible = false;
}
/* 안쪽 업데이트(updateWild) 직전: 안전 구역 안의 플레이어면 이번 프레임 pSafe=true 가 되도록 safeR 를 크게.
   돌발 레이드 슬라임은 안전 구역 안의 플레이어에게 닿지 못하게 바깥으로 3.6m 더 밀어 둔다(프레임 끝에 원복) */
function preField(safe){
  const WILD = W.wildV93 || {};
  const pool = WILD.pool || [];
  for (let i = 0; i < pool.length; i++) { const M = pool[i]; if (M && M.active && !M.dying) M._v152Chase = (M.state === 'chase'); }
  const R = WILD.raid;
  if (!R || !R.active || !R.ent) return null;
  const E = R.ent; const st = { x: E.x, z: E.z };
  if (safe) {
    /* 이번 프레임만 경계에서 30m 밖으로 세워 둔다(렌더 전에 원위치 복구) — 안전 구역 안 플레이어에게 닿지도, 반응하지도 못하게 */
    const out = clampOut(E.x, E.z, SAFE_MARGIN + RAID_PARK_MARGIN);
    E.x = out.x; E.z = out.z; E.awake = false; E.phase = ''; E.phaseT = 0;
  }
  return st;
}
/* v161: 레이드 빛기둥·링·그룹 좌표를 엔티티 위치와 동기화 */
function syncRaidVisuals(R, E){
  try {
    if (R.group) { R.group.position.x = E.x; R.group.position.z = E.z; }
    if (R.beam) { R.beam.position.x = E.x; R.beam.position.z = E.z; }
    if (R.beam2) { R.beam2.position.x = E.x; R.beam2.position.z = E.z; }
    if (R.ring) { R.ring.position.x = E.x; R.ring.position.z = E.z; }
  } catch (e) {}
}
/* v161: 안쪽에서 스폰된 돌발 레이드를 울타리 바깥 전용 지점으로 — 원래 방향과 가까운 순환 순서 */
function reclaimRaidSpot(R, E){
  const base = (R.count || 0) % VILLAGE_RAID_SPOTS.length;
  for (let k = 0; k < VILLAGE_RAID_SPOTS.length; k++) {
    const sp = VILLAGE_RAID_SPOTS[(base + k) % VILLAGE_RAID_SPOTS.length];
    if (isSafe(sp[0], sp[1])) continue;
    E.x = sp[0]; E.z = sp[1]; E.hx = sp[0]; E.hz = sp[1];
    if (typeof E.sx === 'number') E.sx = sp[0];
    if (typeof E.sz === 'number') E.sz = sp[1];
    if (R.spot && R.spot.length) { R.spot[0] = sp[0]; R.spot[1] = sp[1]; if (sp[2]) R.spot[2] = sp[2]; }
    else R.spot = [sp[0], sp[1], sp[2]];
    stats.raidRelocated++;
    return sp;
  }
  return null;
}
function postRaid(safe, stash){
  if (!stash) return;
  const R = W.wildV93 && W.wildV93.raid; const E = R && R.ent; if (!E) return;
  if (safe) {
    E.x = stash.x; E.z = stash.z; E.awake = false; E.phase = ''; E.phaseT = 0;
    if (R.parts && R.parts.tele) R.parts.tele.visible = false;
    stats.raidDisengage++;
  }
  if (isSafe(E.x, E.z)) {
    const sp = reclaimRaidSpot(R, E);
    if (!sp) { const o = clampOut(E.x, E.z); if (o.pushed) { E.x = o.x; E.z = o.z; stats.clamps++; } }
  }
  syncRaidVisuals(R, E);
}
/* v161: 1차 링 몬스터 캠프 6곳을 확장 마을 울타리 바깥으로 이전 (petland-wild-v93.js 무수정 · initWildV93 직후 1회) */
function relocateVillageCamps(){
  const WILD = W.wildV93; if (!WILD || !WILD.camps || !WILD.camps.length) return 0;
  let moved = 0;
  for (let i = 0; i < VILLAGE_CAMP_DEFS.length && i < WILD.camps.length; i++) {
    const c = WILD.camps[i], n = VILLAGE_CAMP_DEFS[i];
    if (!c || !n || c._v161Moved) continue;
    const dx = n.x - (c.x || 0), dz = n.z - (c.z || 0);
    c.x = n.x; c.z = n.z; c._v161Moved = true;
    const mobs = c.mobs || [];
    for (let k = 0; k < mobs.length; k++) {
      const M = mobs[k]; if (!M) continue;
      if (typeof M.x === 'number') M.x += dx; if (typeof M.z === 'number') M.z += dz;
      if (typeof M.sx === 'number') M.sx += dx; if (typeof M.sz === 'number') M.sz += dz;
      M.hx = n.x; M.hz = n.z;
      if (M.group && M.group.position) { M.group.position.x = M.x; M.group.position.z = M.z; }
    }
    moved++;
  }
  if (moved) stats.campsMoved = (stats.campsMoved || 0) + moved;
  return moved;
}
function enforceField(dt, safe, raidStash){
  const WILD = W.wildV93; if (!WILD) return;
  const pool = WILD.pool || [];
  for (let i = 0; i < pool.length; i++) {
    const M = pool[i]; if (!M.active || M.dying) continue;
    let wasClamped = false;
    if (isSafe(M.x, M.z)) {
      const o = clampOut(M.x, M.z);
      if (o.pushed) {
        wasClamped = true;
        M.x = o.x; M.z = o.z; stats.clamps++;
        cancelMobAttack(M);
        if (M.state !== 'idle') { M.state = 'idle'; stats.aggroResets++; }
        if (M.group) { M.group.position.x = M.x; M.group.position.z = M.z; }
        if (typeof M.hx === 'number' && isSafe(M.hx, M.hz)) { M.hx = M.x; M.hz = M.z; }   /* 스폰 지점이 안에 있으면 밖으로 옮긴다 */
        M._v152Return = true;
      }
    }
    const wasChase = !!M._v152Chase; M._v152Chase = false;
    /* 플레이어가 안전 구역 안 → 어그로·공격 예고 해제(프레임 시작에 추격 중이었어도 idle 로) */
    if (safe && (M.state === 'chase' || (!wasClamped && wasChase && M.state === 'idle'))) {
      M.state = 'idle'; cancelMobAttack(M);
      if (!wasClamped) stats.aggroResets++;
      M._v152Return = true;
    }
    /* 제자리(스폰 지점) 복귀 — 쫓아와 경계에 걸린 몬스터가 캠프로 걸어 돌아간다 */
    if (M._v152Return && M.state === 'idle' && typeof M.hx === 'number') {
      const dx = M.hx - M.x, dz = M.hz - M.z; const dh = Math.hypot(dx, dz);
      if (dh <= 1.2 || dh > 26) M._v152Return = false;
      else {
        const step = Math.min(dh, (M.spd || 2) * 0.9 * dt);
        const nx = M.x + dx / dh * step, nz = M.z + dz / dh * step;
        if (!isSafe(nx, nz) && (!W.canWalk || W.canWalk(nx, nz))) {
          M.x = nx; M.z = nz; stats.leashes++;
          if (M.group) { M.group.position.x = M.x; M.group.position.z = M.z; }
        }
      }
    }
  }
  /* 궁수 화살 — 착탄 지점이 안전 구역 안이면 즉시 제거(안전 구역 안 피격 0) */
  const arrows = WILD.arrows || [];
  for (let i = 0; i < arrows.length; i++) {
    const A = arrows[i];
    if (A.alive && isSafe(A.tx, A.tz)) { A.alive = false; if (A.mesh) A.mesh.visible = false; stats.arrowsCulled++; }
  }
  postRaid(safe, raidStash);
}

/* ================================================================ 5) 구역 전환 감지 · BGM 요청 · 안내 토스트 */
function toastSafe(text, cls){ try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(text, cls); } catch (e) {} }
function requestMood(mood){
  if (state.lastMood === mood) { stats.restarts++; return false; }   /* 같은 무드 재요청 = 재시작 — 정상 경로에선 0건 */
  state.lastMood = mood; stats.moodSwitches++;
  try { const S = Sfx(); if (S.setMood) S.setMood(mood); } catch (e) {}
  return true;
}
function tickZone(dt, P){
  state.t += dt;
  const res = update(P.x, P.z);
  if (!res.changed) return;
  /* v161: 밖으로 나가는 순간 이미 교전 중이면(돌발 레이드 포함) 곧바로 전투곡으로 */
  requestMood((!res.inVillage && fieldCombatHot()) ? 'danger' : moodFromState(isNightNow()));
  if (state.t - state.lastToastT > SAFE_HINT_CD) {
    state.lastToastT = state.t; stats.toasts++;
    if (!res.inVillage) toastSafe('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn');
    else toastSafe('마을 안전 구역 — 몬스터가 들어오지 못해요', 'good');
  }
}

/* ================================================================ 6) 런타임 훅 (기존 파일 무수정) */
function v152UpdateField(prev, ctx, args, dt){
  if (!SZ.zoneWrapped) { try { wrapZoneInfo(); } catch (e) {} }
  const Fd = W.field; const P = Fd && Fd.player; const WILD = W.wildV93;
  if (!P || !WILD || !WILD._ecoBuilt || (D.app && D.app.mode && D.app.mode !== 'field')) return prev.apply(ctx, args);
  if (!(dt > 0)) dt = 0.016;
  /* 가드: 경계 안이거나 경계 0.6m 이내(이번 프레임에 걸어 들어올 수 있음) → 이번 프레임은 pSafe=true 로 격리 */
  const guard = signedDist(P.x, P.z) < GUARD_MARGIN;
  const prevSafeR = WILD.safeR;
  if (guard) WILD.safeR = 1e9;        /* 이번 프레임 pSafe=true — 선공·어그로·궁수 발사 0 */
  let raidStash = null;
  try { raidStash = preField(guard); } catch (e) {}
  let r;
  try { r = prev.apply(ctx, args); } finally { WILD.safeR = prevSafeR; }
  const safe = guard || isSafe(P.x, P.z);
  try { enforceField(dt, safe, raidStash); } catch (e) {}
  try { tickZone(dt, P); } catch (e) {}
  stats.steps++;
  return r;
}
function hookUpdateField(){
  if (!W.updateField || W.updateField._v152) return false;
  const prev = W.updateField;
  const wrapped = function(dt, input){ return v152UpdateField(prev, this, arguments, dt); };
  wrapped._v152 = true; wrapped._orig = prev; if (prev._wildV93) wrapped._wildV93 = true; W.updateField = wrapped;
  return true;
}
function wrapInit(){
  if (!W.initWildV93 || W.initWildV93._v152) return false;
  const orig = W.initWildV93;
  const wrapped = function(){ const r = orig.apply(this, arguments); try { relocateVillageCamps(); } catch (e) {} try { hookUpdateField(); } catch (e) {} return r; };
  wrapped._v152 = true; wrapped._orig = orig; W.initWildV93 = wrapped;
  return true;
}
/* v161: 지역 칩(UI.arcade.zoneInfo) 래핑 — 확장 안전 구역 안에서는 절대 '들판'이 아니라 '마을 · N일차'.
   기존 명소 id(citadel·lake·deepforest·snowfield·plaza·cafe·arena·pond·ruins·dungeon 등)는 그대로 통과. */
function wrapZoneInfo(){
  try {
    const A = D.UI && D.UI.arcade;
    if (!A || typeof A.zoneInfo !== 'function' || A.zoneInfo._v161) return false;
    const orig = A.zoneInfo;
    const w = function(){
      const r = orig.apply(this, arguments);
      try {
        if (r && r.id === 'field') {
          const p = W.field && W.field.player;
          if (p && typeof p.x === 'number' && typeof p.z === 'number' && isSafe(p.x, p.z)) {
            const day = r.day || (D.game && D.game.daily && D.game.daily.day) || 1;
            const phase = r.phase || '낮';
            return { zone: '마을', id: 'village', day: day, phase: phase, text: '마을 · ' + day + '일차' };
          }
        }
      } catch (e) {}
      return r;
    };
    w._v161 = true; w._orig = orig;
    A.zoneInfo = w; SZ.zoneWrapped = true;
    return true;
  } catch (e) { return false; }
}
function install(){
  if (SZ.installed) return true;
  try { wrapInit(); } catch (e) {}
  /* WILD(_wildV93) 가 W.updateField 를 감싼 뒤에만 우리 훅을 그 위에 얹는다 — 순서: WILD updateWild → 안전 구역 강제 */
  try { if (W.updateField && W.updateField._wildV93) hookUpdateField(); } catch (e) {}
  try { wrapSetMood(); } catch (e) {}
  try { wrapZoneInfo(); } catch (e) {}
  SZ.installed = true;
  return true;
}
/* 미니게임·결투장을 빠져나오며 setMood('day')/('plaza') 를 직접 부르는 기존 호출을 필드에서는 구역 무드로 바꿔 준다 */
function wrapSetMood(){
  const S = Sfx(); if (!S || typeof S.setMood !== 'function' || S.setMood._v152) return false;
  const orig = S.setMood;
  const w = function(m){
    try {
      if ((m === 'day' || m === 'plaza') && W.field && W.field.player && D.app && D.app.mode === 'field') m = W.fieldMood();
    } catch (e) {}
    return orig.call(S, m);
  };
  w._v152 = true; w._orig = orig;
  S.setMood = w;
  SZ.setMoodWrapped = true;
  return true;
}
install();

})(window.CPL);
