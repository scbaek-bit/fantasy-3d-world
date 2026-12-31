/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 보스 밸런스 · 적/보스 HP 바 오버레이 · 50% 분노 2페이즈 · 난이도 커브 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* v100(#55693): 팡팡 러시! 보스 체구 — 균일 4.2×(x=y=z 1:1:1) · 비균일 가로 확장 제거해 해골 찌그러짐 완치 · 머리 위 HP 바 높이 */
const RUSH_BOSS_SIZE_V99 = 4.2, RUSH_BOSS_WIDE_V99 = 1.0, RUSH_BOSS_BAR_Y = 10.0; /* v104: T-Rex 8.4m 머리 위 */
/* v148(#65879): 몬스터 웨이브! 적 HP 바 상한 — 몹 수(시원한 맛)는 그대로 두고 '검은 HP 바'만 보스 + 정예 + 최근 피격 상위 N마리로 제한(44012 화면 지저분함·DOM 갱신 병목 동시 해결) */
const SV_BAR_CAP = 12, SV_BAR_CAP_LOW = 8, SV_BAR_ELITE_CAP = 4, SV_BAR_CROWD_X = 26, SV_BAR_CROWD_Y = 10, SV_BAR_TOP_SAFE = 190;

/* 1) 던전 보스 HP 상향 + 2페이즈 */
D.DUNGEON.bossHp = 150; D.DUNGEON.bossAtk = 9;

/* 2) 난이도 커브: 첫 1~2스테이지·첫 1분은 부드럽게, 이후 뚜렷하게 상승 */
const _survivalStage = D.survivalStage;
D.survivalStage = function(n){
  const s = _survivalStage(n); n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const nn = n <= 30 ? n : 30 + (n - 30) * 0.55; /* v84: 30 이후 완만 스케일 */
  if (nn <= 2) { s.hpMul = 0.80 + nn * 0.12; s.spawnMul = 0.78 + nn * 0.10; s.spdMul = 0.97 + nn * 0.01; }
  else { s.hpMul = 1.04 + (nn - 2) * 0.10; s.spawnMul = 0.98 + (nn - 2) * 0.045; s.spdMul = 0.99 + (nn - 2) * 0.014; }
  return s;
};
const _rushStage = D.rushStage;
D.rushStage = function(n){
  const s = _rushStage(n); n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const nn = n <= 30 ? n : 30 + (n - 30) * 0.55; /* v84: 30 이후 완만 스케일 */
  if (nn <= 2) { s.enemyHp = 0.75 + nn * 0.12; s.enemyRate = 0.7 + nn * 0.08; s.speed = 9.4 + nn * 0.4; }
  else { s.enemyHp = 1.0 + (nn - 2) * 0.085; s.enemyRate = 0.86 + (nn - 2) * 0.07; s.speed = 10.2 + (nn - 2) * 0.6; }
  s.speed *= 1 + Math.max(0, nn - 8) * 0.006;
  return s;
};

// 실제 게임 시간으로 이동과 예고를 동기화한다. 충돌과 렌더링은 같은 좌표를 쓴다.
function rushPattern(R){
  if (!R || R.over) return;
  for (const e of R.enemies) {
    if (!e.alive || !e.ep) continue;
    const heavy = e.role === 'brute';
    const scale = (e.elite ? 1.2 : 1) * (heavy ? 1.16 : 1.05);
    const recoil = Math.max(0, e.hitT) * 1.4;
    e.ep.group.scale.set(scale * (1 + recoil), scale * (1 - recoil), scale);
  }
  const B = R.boss;
  if (!B || !B.alive) return;
  if (B.spawnTime == null) { B.spawnTime = R.t; B.baseSpeed = B.spd; }
  const rage = B.phase >= 2;
  const age = R.t - B.spawnTime;
  const pattern = (R.stage - 1) % 3;
  /* v56(기준표 §14-5): 돌진 예고 1.1초(윈드업) → 0.7초 돌진 — 지면 레인 스트립 + 예고 링으로 회피 창을 명확히 */
  const cycleLen = 6.25 - pattern * 0.45 - R.stage * 0.025;
  const cycle = age % cycleLen;
  const warnAt = 2.0, warnDur = 1.1, dashDur = 0.7;
  const warn = cycle >= warnAt && cycle < warnAt + warnDur;
  const dash = cycle >= warnAt + warnDur && cycle < warnAt + warnDur + dashDur;
  if (!warn && !dash) {
    const sweep = Math.sin(age * (1 + pattern * 0.35));
    B.x = (pattern === 2 ? sweep * sweep * sweep : sweep) * (rage ? 2.1 : 1.35);
    R.bossGroup.position.x = B.x;
  }
  B.spd = B.baseSpeed * (rage ? 1.55 : 1) * (warn ? 0.15 : dash ? 3.6 : 1);
  if (rage) B.waveT = Math.min(B.waveT, 4.5 - R.stage * 0.05);
  if (warn && !B.warning) {
    if (R.fx) { R.fx.ring(B.x, B.z, { color: 0xff532b, r0: 4.2, r1: 0.6, life: 0.95, opacity: 1 }); R.fx.ring(B.x, B.z + 4, { color: 0xff2d3a, r0: 1.0, r1: 4.4, life: 0.55, opacity: 0.85 }); }
    /* v121: 레드 데몬 돌진 예고 — 거대 '!' POP + 붉은 레인 스트립 */
    try { if (window.CPL_POP && window.CPL_POP.show) window.CPL_POP.show('!', '레드 데몬 돌진 예고', 'boom', undefined, window.innerHeight * 0.34); } catch (e) {}
    try { if (navigator.vibrate && D.game && D.game.settings && D.game.settings.vibration !== false) navigator.vibrate(25); } catch (e) {}
  }
  /* 지면 돌진 레인 스트립 — 보스 위치에서 분대 앞까지 붉은 띠로 돌진 범위를 미리 보여 준다 */
  try {
    if (!R.bossTele && R.scene && window.THREE) {
      const g = new window.THREE.PlaneGeometry(2.9, 10); g.rotateX(-Math.PI / 2);
      const m = new window.THREE.MeshBasicMaterial({ color: 0xE01E32, transparent: true, opacity: 0.3, depthWrite: false, side: window.THREE.DoubleSide });
      const mesh = new window.THREE.Mesh(g, m); mesh.visible = false; mesh.renderOrder = 1; R.scene.add(mesh); R.bossTele = mesh;
    }
    if (R.bossTele) {
      R.bossTele.visible = warn || dash;
      if (warn || dash) {
        const z0 = B.z, z1 = 0.8; const len = Math.max(1.2, z1 - z0);
        R.bossTele.position.set(B.x, 0.085, (z0 + z1) / 2); R.bossTele.scale.set(1, 1, len / 10);
        R.bossTele.material.opacity = warn ? (0.24 + 0.14 * Math.abs(Math.sin(age * 9))) : 0.46;
      }
    }
  } catch (e) {}
  /* v84: 공격·돌진 예고 링 — 보스 발밑에서 조여드는 붉은 링 → 돌진 순간 황금 링 */
  try {
    if (!R.bossTeleRing && R.scene && window.THREE) {
      const rg = new window.THREE.RingGeometry(0.78, 1, 56); rg.rotateX(-Math.PI / 2);
      const rm = new window.THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, depthWrite: false, side: window.THREE.DoubleSide, blending: window.THREE.AdditiveBlending, toneMapped: false });
      const rmesh = new window.THREE.Mesh(rg, rm); rmesh.visible = false; rmesh.renderOrder = 2; R.scene.add(rmesh); R.bossTeleRing = rmesh;
    }
    if (R.bossTeleRing) {
      R.bossTeleRing.visible = warn || dash;
      if (warn || dash) {
        const u = clamp((cycle - warnAt) / warnDur, 0, 1);
        const rad = dash ? 2.6 : (2.6 * (1 - u * 0.6) + 0.25);
        R.bossTeleRing.position.set(B.x, 0.1, B.z); R.bossTeleRing.scale.setScalar(rad);
        R.bossTeleRing.material.color.setHex(dash ? 0xffe066 : 0xff2d1e);
        R.bossTeleRing.material.opacity = dash ? 0.95 : 0.55 + 0.4 * Math.abs(Math.sin(age * 14));
      }
    }
  } catch (e) {}
  B.warning = warn;
  const size = (rage ? 1.08 : 1) * RUSH_BOSS_SIZE_V99; /* v100(#55693): 균일 스케일 4.2× — 격노 1.08 · 경고/피격 순간에도 x=y=z 1:1:1 유지(해골 찌그러짐 0) */
  R.bossGroup.scale.setScalar(size * (warn ? 0.93 : 1) * (1 + Math.min(0.06, (B.flashT || 0) * 0.6)));
  if (R.bossAura) {
    const mat = R.bossAura.material;
    mat.color.setHex(B.flashT > 0 ? 0xfff5ad : warn || rage ? 0xff3020 : 0xff7a24);
    mat.opacity = warn ? 0.45 + 0.22 * Math.sin(age * 25) : 0.26 + B.flashT * 3; /* v100(#55693): 과한 발광 0.52 → 0.26 */
  }
}

/* 3) 화면 공간 적/보스 HP 바 오버레이 */
let layer = null; const pool = []; let tickT = 0; let syncT = 0;
function ensureLayer(){
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement('div'); layer.id = 'v96HpBars'; layer.className = 'v96-hpbars'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer); return layer;
}
function barFor(i){
  if (pool[i]) return pool[i];
  const el = document.createElement('div'); el.className = 'v96-hpbar'; el.innerHTML = '<span class="hb-name"></span><div class="hb-track"><i></i><em></em></div>';
  ensureLayer().appendChild(el); pool[i] = el; return el;
}
const _v3 = window.THREE ? new THREE.Vector3() : null;
function project(x, y, z, cam){ if (!_v3 || !cam) return null; _v3.set(x, y, z).project(cam); if (_v3.z > 1) return null; return { x: (_v3.x * 0.5 + 0.5) * window.innerWidth, y: (-_v3.y * 0.5 + 0.5) * window.innerHeight }; }
function rageBanner(text){
  /* v91(?v=92): 던전은 dgBossBanner 1개만(겹침 0) · 콘페티/번쩍임 절제 */
  try {
    const ap = document.getElementById('arcadePlay') || document.body;
    const isDg = !!(D.app && D.app.mode === 'dungeon');
    if (V96.banner && !isDg) V96.banner(ap, text || '분노 폭주! 2페이즈', 'fever');
    V96.confetti(ap, 10, ['#E84545', '#F4B63F', '#FCFAF7']); V96.sfx('fever'); V96.haptic([20, 30, 20]);
    if (!isDg && D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.4, intensity: 0.7, text: 'RAGE!', size: 16, color: '#E84545', sound: 'boom', spread: 0.5 });
  } catch (e) {}
}
function pushBar(out, pos, hp, max, kind, name){
  if (!pos || out.length >= 26) return;
  out.push({ x: pos.x, y: pos.y, pct: clamp(hp / Math.max(1, max), 0, 1), kind, name: name || '' });
}
function tickBars(){
  const out = [];
  try {
    const AR = W.arcade, gid = AR && AR.active;
    if (gid === 'survival' && AR.sv && AR.sv.enemies) {
      const S = AR.sv; const cam = S.cam;
      /* v148: 보스(항상) + 정예(최대 4) + 피격 최근 상위 몹만 — 최대 12개(저사양·저FPS 8개). 몹 자체는 줄이지 않는다. */
      const lowQ = !!(W.quality === 'low' || W.quality === 'ultra' || (W.particleScale != null && W.particleScale <= 0.5) || (S._qMul != null && S._qMul < 0.8) || (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42));
      const cap = lowQ ? SV_BAR_CAP_LOW : SV_BAR_CAP;
      const mobs = []; let eliteN = 0;
      for (const e of S.enemies) {
        if (!e.alive) continue;
        const elite = e.elite || e.boss; const damaged = e.hp < e.maxHp;
        if (!elite && !damaged) continue;
        const ed = Math.hypot(e.x - S.player.x, e.z - S.player.z);
        if (ed > 22) continue;
        if (e.boss) {
          if (out.length < cap) { const pos = project(e.x, 3.35, e.z, cam); if (pos) pushBar(out, pos, e.hp, e.maxHp, 'boss', '거대 오크 왕'); }
        } else if (e.elite) {
          if (eliteN < SV_BAR_ELITE_CAP && out.length < cap) { const pos = project(e.x, 2.05, e.z, cam); if (pos && pos.y >= SV_BAR_TOP_SAFE) { pushBar(out, pos, e.hp, e.maxHp, 'elite', '정예 몬스터'); eliteN++; } }
        } else mobs.push(e);
        if (e.boss && !e._v96rage && e.hp / Math.max(1, e.maxHp) <= 0.5) { e._v96rage = true; try { e.spd *= 1.4; e._v96rageAt = S.t; } catch (er) {} rageBanner('보스 분노 폭주! 2페이즈'); }
        if (e.elite && !e._v96rage && e.hp / Math.max(1, e.maxHp) <= 0.45) { e._v96rage = true; try { e.spd *= 1.25; } catch (er) {} }
      }
      /* 몹 HP 바 — 최근 피격(_hitSeq) 우선 · 같으면 가까운 순 · 화면 상단 HUD(y<190)와 겹치는 위치·이미 뜬 바와 붙는 자리는 생략 */
      mobs.sort((a, b) => ((b._hitSeq || 0) - (a._hitSeq || 0)) || (Math.hypot(a.x - S.player.x, a.z - S.player.z) - Math.hypot(b.x - S.player.x, b.z - S.player.z)));
      for (let mi = 0; mi < mobs.length && out.length < cap; mi++) {
        const e = mobs[mi];
        const pos = project(e.x, 1.7, e.z, cam);
        if (!pos || pos.y < SV_BAR_TOP_SAFE) continue;
        let crowd = false;
        for (let oi = 0; oi < out.length; oi++) { const o = out[oi]; if (o.kind === 'boss') continue; if (Math.abs(o.x - pos.x) < SV_BAR_CROWD_X && Math.abs(o.y - pos.y) < SV_BAR_CROWD_Y) { crowd = true; break; } }
        if (crowd) continue;
        pushBar(out, pos, e.hp, e.maxHp, 'mob', '');
      }
      const b = S.boss; if (b && b.alive && b.hp / Math.max(1, b.maxHp) <= 0.5 && !S._v96rage) { S._v96rage = true; rageBanner('보스 분노 폭주! 2페이즈'); }
      if (b && b.alive && b.hp / Math.max(1, b.maxHp) > 0.6) S._v96rage = false;
    } else if (gid === 'rush' && AR.rush && AR.rush.enemies) {
      const R = AR.rush; const cam = R.cam; const B = R.boss;
      /* v10.11(?v=42): 팡팡 러시! 모든 몬스터 머리 위 미니 HP 바 — 졸개 38px · 방패/돌진 중형·정예 52px */
      for (const e of R.enemies) {
        if (!e.alive || !e.maxHp) continue; if (e.z > 1.5 || e.z < -58) continue;
        /* v104: T-Rex 거구(앞 8.4m·뒤 9m) 뒤·몸통에 가려지는 졸개 HP 바는 숨김 — 보스 실루엣 깔끔 */
        if (B && B.alive && Math.abs(e.x - B.x) < 2.9 && e.z <= B.z + 8.6 && e.z >= B.z - 9.2) continue;
        const isB = e.role === 'brute';
        const pos = project(e.x, (isB ? (e.elite ? 4.2 : 3.5) : (e.elite ? 2.05 : 1.9)), e.z, cam); /* v117(#58334): 적 크기 +35~45% 확대(정예 +18~26%)에 맞춘 머리 위 높이(기존 2.55/1.42 + 정예 0.12) */
        if (!pos) continue;
        if (!isB) { /* v100(#55693): 졸개 바끼리 뭉치지 않게 최소 간격(수평 30px·수직 10px) */ let crowd = false; for (let oi = 0; oi < out.length; oi++) { const o = out[oi]; if (o.kind === 'boss') continue; if (Math.abs(o.x - pos.x) < 30 && Math.abs(o.y - pos.y) < 10) { crowd = true; break; } } if (crowd) continue; }
        const _dko = (e.ep && e.ep.ko) || '';
        pushBar(out, pos, e.hp, e.maxHp, isB ? 'elite' : 'mob', isB ? (e.elite ? '정예 ' + (_dko || '빅 디노') : (_dko || '빅 디노')) : '');
      }
      if (B && B.alive) {
        const pos = project(B.x, RUSH_BOSS_BAR_Y, B.z, cam); /* v100(#55693): 균일 4.2× 거대 보스 머리 위 — 잘리지 않게 */
        pushBar(out, pos, B.hp, B.maxHp, 'boss', B.warning ? '⚠ 돌진 준비' : '레드 데몬');
        if (!B._v96rage && B.hp / Math.max(1, B.maxHp) <= 0.5) { B._v96rage = true; rageBanner('레드 데몬 분노! 2페이즈'); }
      }
    } else if (gid === 'dungeon' || (D.app && D.app.mode === 'dungeon')) {
      const st = W.dungeonState ? W.dungeonState() : null; const B = st && st.boss;
      if (B && B.alive && B.state && B.state !== 'sleep') {
        if (!tickBars._dgRage && B.hp / Math.max(1, B.maxHp) <= 0.5) { tickBars._dgRage = true; rageBanner('수호자 분노 폭주! 2페이즈'); }
        if (B.hp / Math.max(1, B.maxHp) > 0.6) tickBars._dgRage = false;
      }
    }
  } catch (e) {}
  // DOM 반영 — v10.11(?v=42): out 길이만큼 HP 바 풀을 실제로 생성(그동안 barFor 미호출로 아무 바도 안 떴음)
  try { while (out.length > pool.length) barFor(pool.length); } catch (e) {}
  /* v56(기준표 §14-4): 슬림 HP 바 스타일은 팡팡 러시!에서만 — 다른 모드 HP 바는 그대로 */
  /* v148: 서바이벌은 survival-hp 클래스 — body 직속 레이어(z 95)를 #arcadePlay(88) 아래 87 로 내려 뱃지·HUD를 가리지 않는다 */
  try {
    if (W.arcade && W.arcade.active === 'rush') { const l = ensureLayer(); l.classList.add('rush-hp'); l.classList.remove('survival-hp'); }
    else if (W.arcade && W.arcade.active === 'survival') { const l = ensureLayer(); l.classList.add('survival-hp'); l.classList.remove('rush-hp'); }
    else if (layer) { layer.classList.remove('rush-hp'); layer.classList.remove('survival-hp'); }
  } catch (e) {}
  if (layer) {
    for (let i = 0; i < pool.length; i++) {
      const el = pool[i]; const b = out[i];
      if (!b) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      el.style.display = 'flex'; el.className = 'v96-hpbar ' + b.kind + (b.pct <= 0.3 ? ' low' : '');
      el.style.transform = 'translate(-50%,-100%) translate(' + b.x.toFixed(0) + 'px,' + b.y.toFixed(0) + 'px)';
      const fill = el.querySelector('.hb-track i'); if (fill) fill.style.width = Math.round(b.pct * 100) + '%';
      const nm = el.querySelector('.hb-name'); if (nm) { const t = b.kind === 'mob' ? '' : b.name; if (nm.textContent !== t) nm.textContent = t; nm.style.display = t ? '' : 'none'; }
      const tick = el.querySelector('.hb-track em'); if (tick) tick.style.display = b.kind === 'boss' ? '' : 'none';
    }
    if (!out.length && layer.style.display !== 'none') layer.style.display = 'none'; else if (out.length) layer.style.display = 'block';
  }
}
// One reusable ground marker per scene, independent of animated characters.
function markLeader(state, rush) {
  const group = rush ? state?.leader?.group : state?.hero?.group;
  if (!group || !state.scene || state.over) {
    if (state?.marker) state.marker.visible = false;
    return;
  }
  let ring = state.marker;
  if (!ring || ring.parent !== state.scene) {
    ring = state.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.92, 40),
      new THREE.MeshBasicMaterial({transparent:true, opacity:0.88, depthWrite:false})
    );
    ring.rotation.x = -Math.PI / 2;
    state.scene.add(ring);
  }
  ring.visible = group.visible;
  ring.position.set(group.position.x, 0.09, group.position.z);
  const critical = !rush && state.player.hp <= state.player.maxHp * 0.25;
  ring.material.color.setHex(critical ? 0xff6745 : 0x61ffdf);
  ring.scale.setScalar((rush ? 0.79 : 1) + 0.05 * Math.sin(state.t * (critical ? 10 : 4)));
}
const _updateArcade = W.updateArcade;
W.updateArcade = function(dt){
  const r = _updateArcade ? _updateArcade.apply(this, arguments) : undefined;
  if (W.arcade?.active === 'rush') {
    rushPattern(W.arcade.rush);
    markLeader(W.arcade.rush, true);
  } else if (W.arcade?.active === 'survival') markLeader(W.arcade.sv, false);
  try { tickT += dt; if (tickT >= 0.05) { tickT = 0; tickBars(); } } catch (e) {}
  return r;
};
const _updateDungeon = W.updateDungeon;
if (_updateDungeon) W.updateDungeon = function(dt){ const r = _updateDungeon.apply(this, arguments); try { syncT += dt; if (syncT >= 0.1) { syncT = 0; tickBars(); } } catch (e) {} return r; };
// 오락실/던전 아닐 때 HP 바 정리
setInterval(() => { try { const md = D.app && D.app.mode; const AR = W.arcade; if (layer && md !== 'arcade' && md !== 'dungeon') { for (const el of pool) el.style.display = 'none'; layer.style.display = 'none'; } if (md === 'arcade' && AR && AR.active === 'survival' && AR.sv && AR.sv.boss && AR.sv.boss.alive && AR.sv.boss.hp / AR.sv.boss.maxHp <= 0.5 && !AR.sv._v96rage) { AR.sv._v96rage = true; rageBanner('보스 분노 폭주! 2페이즈'); } } catch (e) {} }, 400);

/* 4) 생존 무기 레벨업 시각 스케일링 (발사체 크기·글로우 → 등급이 오를수록 확실히 커짐) */
function weaponScale(S){ try { let mx = 1; for (const w of (S.weapons || [])) mx = Math.max(mx, 1 + (w.lvl - 1) * 0.22 + (w.evolved ? 0.35 : 0)); return mx; } catch (e) { return 1; } }
const _svSpawn = null;

Object.assign(V96.api, {
  svHpBars(){ return { cap: SV_BAR_CAP, capLow: SV_BAR_CAP_LOW, eliteCap: SV_BAR_ELITE_CAP, crowdX: SV_BAR_CROWD_X, crowdY: SV_BAR_CROWD_Y, topSafe: SV_BAR_TOP_SAFE, visible: pool.filter(e => e.style.display !== 'none').length, pool: pool.length }; },
  tickBarsNow(){ try { tickBars(); } catch (e) {} return pool.filter(e => e.style.display !== 'none').length; },
  bossInfo(){ const AR = W.arcade; const out = {}; try { if (AR && AR.sv && AR.sv.boss) out.survival = { hp: Math.round(AR.sv.boss.hp), maxHp: AR.sv.boss.maxHp, rage: !!AR.sv.boss._v96rage || !!AR.sv._v96rage }; if (AR && AR.rush && AR.rush.boss) out.rush = { hp: AR.rush.boss.hp, maxHp: AR.rush.boss.maxHp, rage: !!AR.rush.boss._v96rage }; const ds = W.dungeonState ? W.dungeonState() : null; if (ds && ds.boss) out.dungeon = { hp: ds.boss.hp, maxHp: ds.boss.maxHp, state: ds.boss.state, rage: !!tickBars._dgRage }; } catch (e) {} out.hpBars = pool.filter(e => e.style.display !== 'none').length; out.barsDom = !!layer; return out; }
});
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
