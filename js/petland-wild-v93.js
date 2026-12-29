/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.3 — 200×200m 광활한 오픈월드 확장
   + 해골 성채 관문(0,-92) · 달빛 호수 아치 다리(-66,56) · 깊은 숲(-72,-62) · 바람 언덕 모래해안(74,-56)
   + 살아있는 숲 몬스터 생태계: 광장 안전지대(몬스터 0) · 해골 패트롤/캠프 · 보물 상자 · 갇힌 펫 구출 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI; const THREE = window.THREE;
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WILD = W.wildV93 = { inited: false, mobs: [], pool: [], chests: [], cages: [], camps: [], arrows: [], t: 0, safeR: 20, lastHurtT: 0, kills: 0, rescues: 0, opened: 0,
  /* v88: 돌발 레이드 — 황금 보물 슬라임 (일정 간격/처치 누적마다 광장 외곽 출현) */
  raid: { active: false, ent: null, group: null, beam: null, beam2: null, ring: null, parts: null, spot: null, t: 0, dur: 72, next: 48, killsAtLast: 0, count: 0, dyingT: 0, bannerT: 0, hudT: 0, bannerEl: null } };
const CAMP_DEFS = [
  // v9.4: 1차 링 순찰 캠프 — 광장 안전지대(r 20) 바로 밖 r 24~38m, 북·동·서·남·북서·북동 대로변 (즉시 몬스터 조우)
  { x: 0, z: -30, boss: false }, { x: 34, z: 6, boss: false }, { x: -34, z: -4, boss: false }, { x: 4, z: 34, boss: false },
  { x: -24, z: -27, boss: false }, { x: 27, z: -24, boss: true },
  // 2차 링 먼 외곽 캠프
  { x: -88, z: -70, boss: false }, { x: -93, z: -38, boss: false }, { x: -56, z: -90, boss: false },
  { x: 72, z: -52, boss: false }, { x: 88, z: -30, boss: false },
  { x: 0, z: -68, boss: false }, { x: -18, z: -86, boss: true }, { x: 18, z: -86, boss: true },
  /* v90: 서리 설원 전용 캠프 + 미니 보스(거대 얼음 골렘 '서리 수호자') */
  { x: 46, z: -79.5, boss: true, snow: true }
];
const CHEST_DEFS = [[-88, -66], [-90, -34], [70, -56], [0, -70], [-56, -86], [86, -34], [42.5, -70.5, 'snow']]; /* v90: 설원 전용 보물상자 추가 */
const CAGE_DEFS = [[-88, -56], [-84, -48], [-60, 50], [62, -40], [20, -72], [-34, 44]];
const LANDMARKS = { citadel: { x: 0, z: -84, r: 14 }, lake: { x: -66, z: 56, r: 13 }, deepforest: { x: -72, z: -62, r: 22 }, hill: { x: 74, z: -56, r: 18 }, snowfield: { x: 46, z: -74, r: 18 } };
/* v78: 지역별 몬스터 로스터 — 보유 3D 몬스터 팩(해골 4종 · 미스터리 7클래스 · 모래 해안 해양 생물 6종)을 캠프 지역 테마에 맞춰 섞는다 (역할·밸런스·드롭은 기존 그대로) */
const REGION_ROSTER = {
  citadel: { warrior: 'warrior', rogue: 'rogue', archer: 'mage', boss: 'warrior' },
  patrol:  { warrior: 'blackknight', rogue: 'ninja', archer: 'witch', boss: 'blackknight' },
  forest:  { warrior: 'druid', rogue: 'ninja', archer: 'witch', boss: 'vampire' },
  meadow:  { warrior: 'paladin', rogue: 'rogue', archer: 'cleric', boss: 'paladin' },
  wraith:  { warrior: 'vampire', rogue: 'rogue', archer: 'witch', boss: 'druid' },
  shore:   { warrior: 'octopus', rogue: 'fish_striped', archer: 'jellyfish', boss: 'reef_shark' },
  tide:    { warrior: 'sea_turtle', rogue: 'reef_shark', archer: 'manta_ray', boss: 'octopus' },
  snow:    { warrior: 'blackknight', rogue: 'ninja', archer: 'cleric', boss: 'paladin' }   /* v90: 서리 설원 로스터 */
};
const CAMP_REGION = ['citadel', 'patrol', 'forest', 'meadow', 'wraith', 'patrol', 'wraith', 'forest', 'wraith', 'shore', 'tide', 'citadel', 'citadel', 'patrol', 'snow'];
const FOE_HOVER = { jellyfish: 0.8, manta_ray: 0.95, fish_striped: 0.12 };

function makeSkel(srcKey, h){
  const sk = W.ASSETS.skeletons || {}, foes = W.ASSETS.foes || {};
  const g = foes[srcKey] || sk[srcKey]; if (!g || !g.scene) return null;
  const isHero = !!(foes[srcKey] && !(g.animations && g.animations.length));
  const model = THREE.SkeletonUtils.clone(g.scene);
  try { if (model.rotation && Math.abs(model.rotation.x) > 3.0) model.rotation.x = 0; } catch (e) {}
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model); const rawH = Math.max(0.01, box.max.y - box.min.y); const sc = h / rawH;
  model.scale.setScalar(sc); model.position.y = -box.min.y * sc;
  const mats = []; model.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false; if (o.material) { let mm = o.material.clone(); mm.userData = mm.userData || {}; mm.userData.baseEmissive = mm.emissive ? mm.emissive.getHex() : 0; mm.userData.baseEmissiveI = mm.emissiveIntensity != null ? mm.emissiveIntensity : 1; if ((srcKey === 'mage' || srcKey === 'witch' || srcKey === 'cleric') && mm.emissive) { mm.emissive.setHex(0x2a1455); mm.emissiveIntensity = 0.5; mm.userData.baseEmissive = 0x2a1455; mm.userData.baseEmissiveI = 0.5; } if (W.toonifyMat) mm = W.toonifyMat(mm); o.material = mm; mats.push(mm); } } });
  const byName = {};
  if (g.animations && g.animations.length) (g.animations || []).forEach(c => byName[c.name] = c);
  else { const shared = W.foeSharedClips ? W.foeSharedClips(model, sk.warrior || sk.minion) : {}; Object.keys(shared).forEach(k => { byName[k] = shared[k]; }); }
  const mixer = new THREE.AnimationMixer(model);
  const pickClip = (names) => { for (const n of names) if (byName[n]) return byName[n]; return null; };
  const firstAny = (g.animations && g.animations[0]) || null;
  const mk = (clip, once) => { if (!clip) return null; const a = mixer.clipAction(clip); if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity); return a; };
  const cIdle = pickClip(['Idle', 'idle']) || firstAny;
  const cRun = pickClip(['Running_A', 'Swimming_Fast', 'run']) || cIdle;
  const cWalk = pickClip(['Walking_A', 'walk']) || cRun;
  const cAtk = pickClip(['1H_Melee_Attack_Chop', 'Attack', '1H_Melee_Attack_Slice_Diagonal']);
  const cCast = pickClip(['Spellcast_Shoot', 'Spellcast_Raise']);
  const cDie = pickClip(['Death_A', 'Death']);
  const acts = { idle: mk(cIdle), run: mk(cRun), walk: mk(cWalk), atk: mk(cAtk, true), cast: mk(cCast, true), die: mk(cDie, true) };
  const group = new THREE.Group(); group.add(model);
  /* v78: 클립 없는 미스터리 7클래스는 공유 리그 클립을 Idle 포즈로 샘플링해 스킨 키를 정확히 h 로 맞춘다 (T포즈·짜부 방지) */
  if (isHero && acts.idle) {
    try {
      acts.idle.play(); const _v = new THREE.Vector3(); let yMin = 1e9, yMax = -1e9, cnt = 0;
      for (let k6 = 0; k6 < 6; k6++) { mixer.update(0.12); model.updateMatrixWorld(true); model.traverse(o => { if ((o.isSkinnedMesh || o.isMesh) && o.geometry && o.visible !== false) { const pa = o.geometry.attributes && o.geometry.attributes.position; if (!pa) return; const step = Math.max(1, Math.floor(pa.count / 140)); for (let i = 0; i < pa.count; i += step) { _v.fromBufferAttribute(pa, i); try { if (o.isSkinnedMesh && o.boneTransform) o.boneTransform(i, _v); else if (o.isSkinnedMesh && o.applyBoneTransform) o.applyBoneTransform(i, _v); } catch (e) {} _v.applyMatrix4(o.matrixWorld); if (!isFinite(_v.y)) continue; if (_v.y < yMin) yMin = _v.y; if (_v.y > yMax) yMax = _v.y; cnt++; } } }); }
      const hNow = yMax - yMin; if (cnt > 8 && isFinite(hNow) && hNow > 0.05) { const kk2 = h / hNow; if (Math.abs(kk2 - 1) > 0.02) { const p0 = model.position.y; model.scale.multiplyScalar(kk2); model.position.y = kk2 * (p0 - yMin); model.updateMatrixWorld(true); } }
      acts.idle.stop(); try { mixer.setTime(0); } catch (e) {}
    } catch (e) {}
  }
  return { group, model, mixer, mats, acts, cur: null, flashT: 0 };
}
function play(m, name, ts, force){
  const a = m && m.acts && m.acts[name]; if (!a) return;
  if (m.cur === a && !force) { if (ts) a.timeScale = ts; return; }
  const pv = m.cur; a.reset(); a.timeScale = ts || 1; a.setEffectiveWeight(1); a.play();
  if (pv && pv !== a) { try { a.crossFadeFrom(pv, 0.12, false); } catch (e) { try { pv.stop(); } catch (er) {} } }
  m.cur = a;
}
function flash(m, ms){ if (!m) return; const dur = ms || 0.12; m.flashT = dur; for (const mm of m.mats) { if (!mm) continue; if (!mm.userData) mm.userData = {}; if (!mm.userData._fOrig) mm.userData._fOrig = { c: mm.color ? mm.color.getHex() : null, e: mm.emissive ? mm.emissive.getHex() : null, ei: mm.emissiveIntensity != null ? mm.emissiveIntensity : 1 }; if (mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.3; } } if (m._flashTo) clearTimeout(m._flashTo); const _mm2 = m; m._flashTo = setTimeout(() => { try { unflash(_mm2); _mm2.flashT = 0; } catch (e) {} }, Math.max(80, Math.round(dur * 1000))); }
function unflash(m){ if (!m) return; for (const mm of m.mats) { if (!mm) continue; if (mm.userData && mm.userData._fOrig) { const o = mm.userData._fOrig; if (mm.emissive && o.e != null) { mm.emissive.setHex(o.e); mm.emissiveIntensity = o.ei != null ? o.ei : 1; } mm.userData._fOrig = undefined; } } }

/* v9.9: 몬스터 공격 예고 연출 — 붉은 발광 틴트 + 붉은 바닥 링(사거리) + 전방 부채꼴 아크 */
function mobTele(M, on, u){
  try {
    const _big = M.role === 'boss' || M.elite;   /* v83: 보스·정예 전용 대형 예고 링 */
    if (!M.tele && on) {
      M.tele = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      M.tele.rotation.x = -Math.PI / 2; M.tele.position.y = 0.085; M.tele.visible = false; M.group.add(M.tele);
      M.teleArc = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.0, 18, 1, -0.62, 1.24), new THREE.MeshBasicMaterial({ color: 0xff7a5a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      M.teleArc.rotation.x = -Math.PI / 2; M.teleArc.rotation.z = 0; M.teleArc.position.y = 0.09; M.teleArc.visible = false; M.group.add(M.teleArc);
      if (_big) {
        M.teleFill = new THREE.Mesh(new THREE.CircleGeometry(0.97, 32), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
        M.teleFill.rotation.x = -Math.PI / 2; M.teleFill.position.y = 0.075; M.teleFill.visible = false; M.group.add(M.teleFill);
        M.teleWarn = new THREE.Mesh(new THREE.RingGeometry(0.972, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        M.teleWarn.rotation.x = -Math.PI / 2; M.teleWarn.position.y = 0.095; M.teleWarn.visible = false; M.group.add(M.teleWarn);
      }
    }
    const _ru = u || 0; const _ringMax = M.role === 'boss' ? 2.45 : (M.role === 'archer' ? 2.4 : 2.2);
    if (M.tele) { M.tele.visible = !!on; M.tele.scale.setScalar(_ringMax * (0.55 + 0.45 * _ru)); M.tele.material.opacity = (_big ? 0.32 + 0.62 * _ru : 0.25 + 0.55 * _ru); }
    if (M.teleArc) { M.teleArc.visible = !!on && M.role !== 'archer'; M.teleArc.scale.setScalar((M.role === 'boss' ? 2.62 : 2.35) * (0.55 + 0.45 * _ru)); M.teleArc.material.opacity = 0.22 + 0.5 * _ru; }
    if (M.teleFill) { M.teleFill.visible = !!on; M.teleFill.scale.setScalar(_ringMax * (0.55 + 0.45 * _ru)); M.teleFill.material.opacity = 0.06 + 0.26 * _ru * _ru; }
    if (M.teleWarn) { M.teleWarn.visible = !!on; M.teleWarn.scale.setScalar(_ringMax * (0.55 + 0.45 * _ru)); M.teleWarn.material.opacity = 0.35 + 0.55 * _ru; }
    if (M.m && M.m.mats) M.m.mats.forEach(mm => { if (mm.emissive) { if (on) { mm.emissive.setHex(0xff2a1a); mm.emissiveIntensity = 0.6 + 0.65 * (u || 0); } else { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 1; } } });
  } catch (e) {}
}

/* ---------------- 확장 지형/랜드마크 빌드 ---------------- */
function buildLandmarks(){
  const Fd = W.field; const sc = Fd.scene; if (!sc || WILD._landBuilt) return; WILD._landBuilt = true;
  const kk = W.ASSETS.kk || {};
  const put = (name, x, z, opt) => { try { if (!kk[name]) return null; const o = W.cloneGltf(kk[name], opt || {}); o.model.position.x = x; o.model.position.z = z; sc.add(o.model); return o.model; } catch (e) { return null; } };
  // 1) 거대 해골 성채 관문 (북쪽 0,-84) — 광장에서도 우뚝 보이는 랜드마크
  try {
    const GZ = -84;
    const dark = new THREE.MeshStandardMaterial({ color: 0x4a4560, roughness: 0.85 });
    const darker = new THREE.MeshStandardMaterial({ color: 0x2c2840, roughness: 0.8 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xff5e4d });
    for (const sx of [-1, 1]) {
      // v9.4: 광장에서 더 웅장하게 — 타워 36m·아치 29m·포탈 글로우 확대
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.8, 36, 8), dark); tw.position.set(sx * 11.6, 18, GZ); sc.add(tw);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(5.7, 8.6, 8), darker); cap.position.set(sx * 11.6, 40.2, GZ); sc.add(cap);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 15.5, 2.6), dark); b1.position.set(sx * 6.4, 15, GZ); sc.add(b1);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.25), glow); rune.position.set(sx * 6.4, 18.4, GZ + 1.3); sc.add(rune);
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xff6a5a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); lamp.position.set(sx * 6.4, 18.4, GZ + 1.7); lamp.scale.setScalar(9.5); sc.add(lamp);
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(13.0, 6.2, 3.2), darker); arch.position.set(0, 29.0, GZ); sc.add(arch);
    const door = new THREE.Mesh(new THREE.BoxGeometry(7.6, 22.0, 0.9), new THREE.MeshStandardMaterial({ color: 0x14101c, roughness: 0.6, emissive: 0x4a0c20, emissiveIntensity: 1.1 })); door.position.set(0, 11.0, GZ - 0.4); sc.add(door);
    const portalGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xff5e4d, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); portalGlow.position.set(0, 11.4, GZ + 0.9); portalGlow.scale.setScalar(28); sc.add(portalGlow); WILD.portalGlow = portalGlow;
    for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1; const z = GZ + 12 + Math.floor(i / 2) * 2.5; const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 5), new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.8 })); sp.position.set(sx * 6.8, 1.6, z); sc.add(sp); }
    for (let i = 0; i < 6; i++) { put('column', -9.4 + i * 3.76, GZ + 12 - (i % 2) * 1.2, { h: 4.2, center: true }); }
    /* v78: 해골 성채 타워·성벽·기둥도 충돌체 등록 — 캐릭터가 성벽을 뚫고 지나가지 않게 */
    if (Fd.solids) { const addC = (cx, cz, cr, ck) => { if (!Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck || 'ruin' }); };
      addC(11.6, GZ, 4.35, 'tower'); addC(-11.6, GZ, 4.35, 'tower'); addC(6.4, GZ, 2.45, 'wall'); addC(-6.4, GZ, 2.45, 'wall');
      for (let i = 0; i < 6; i++) addC(-9.4 + i * 3.76, GZ + 12 - (i % 2) * 1.2, 0.56, 'column'); }
  } catch (e) {}
  // 2) 달빛 호수 + 아치 나무다리 (남서 -66,56)
  try {
    const L = LANDMARKS.lake;
    const water = new THREE.Mesh(new THREE.CircleGeometry(L.r, 48), new THREE.MeshStandardMaterial({ color: 0x58c2ee, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.9, envMapIntensity: 1.5 })); water.rotation.x = -Math.PI / 2; water.position.set(L.x, 0.05, L.z); sc.add(water);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(L.r + 0.1, 0.35, 8, 56), new THREE.MeshStandardMaterial({ color: 0xcdbf9c, roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.position.set(L.x, 0.1, L.z); sc.add(rim);
    // 아치 다리 (호수 남북을 가로지름)
    const wood = new THREE.MeshStandardMaterial({ color: 0xa9743f, roughness: 0.82 }); const woodD = new THREE.MeshStandardMaterial({ color: 0x7a5228, roughness: 0.85 });
    const n = 26; for (let i = 0; i < n; i++) { const u = i / (n - 1); const z = L.z - L.r - 1.2 + u * (L.r * 2 + 2.4); const y = 0.35 + Math.sin(u * Math.PI) * 1.6; const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.05), wood); plank.position.set(L.x, y, z); plank.rotation.x = Math.cos(u * Math.PI) * 0.32; sc.add(plank); if (i % 4 === 0) for (const sx of [-1.25, 1.25]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), woodD); post.position.set(L.x + sx, y + 0.5, z); sc.add(post); const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 4.4), woodD); rail.position.set(L.x + sx, y + 0.95, z + 1.9); rail.rotation.x = Math.cos(u * Math.PI) * 0.3; sc.add(rail); } }
    put('post_lantern', L.x - 4.8, L.z - 12.6, { h: 2.0, center: true }); put('post_lantern', L.x + 4.8, L.z + 12.6, { h: 2.0, center: true });
    put('tree_single_a', L.x - 15, L.z + 4, { h: 4.4, ry: 0.4, center: true }); put('tree_single_a', L.x + 15, L.z - 6, { h: 4.0, ry: 1.7, center: true });
    if (Fd.solids) { [[L.x - 4.8, L.z - 12.6, 0.34, 'lamp'], [L.x + 4.8, L.z + 12.6, 0.34, 'lamp'], [L.x - 15, L.z + 4, 0.56, 'tree'], [L.x + 15, L.z - 6, 0.52, 'tree']].forEach(([cx, cz, cr, ck]) => { if (!Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck }); }); }
    WILD.lakeWater = water;
  } catch (e) {}
  // 3) 바람 언덕 · 모래 해안 (북동 74,-56)
  try {
    const H = LANDMARKS.hill;
    const sand = new THREE.Mesh(new THREE.CircleGeometry(H.r, 40), new THREE.MeshStandardMaterial({ map: W.tex.sand, color: 0xf3e2b0, roughness: 0.96 })); sand.rotation.x = -Math.PI / 2; sand.position.set(H.x, 0.03, H.z); sc.add(sand);
    put('building_windmill_green', H.x + 4, H.z - 6, { h: 6.4, ry: 0.8, center: true });
    put('flag_green', H.x - 8, H.z + 6, { h: 1.8, center: true }); put('flag_green', H.x + 10, H.z + 8, { h: 1.8, center: true });
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (i % 3) * 0.4, 0), new THREE.MeshStandardMaterial({ color: 0xb9a98c, roughness: 0.9 })); r.position.set(H.x - 12 + i * 6, 0.5, H.z + 12 - (i % 2) * 3); sc.add(r); }
    /* v78: 바람 언덕 풍차·모래 바위 충돌체 */
    if (Fd.solids) { const addH = (cx, cz, cr, ck) => { if (!Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck || 'rock' }); };
      addH(H.x + 4, H.z - 6, 2.0, 'building');
      for (let i = 0; i < 5; i++) addH(H.x - 12 + i * 6, H.z + 12 - (i % 2) * 3, (0.9 + (i % 3) * 0.4) * 0.95, 'rock'); }
  } catch (e) {}
  // 4) 깊은 숲 외곽 혼합 숲 (v81: 소나무 62 + 둥근 활엽수 34 = 96그루 · 크기/회전 변주 · 실시간 그림자) — (-72,-62) 중심
  try {
    const er = D._rng(9313); const N = 96, NP = 62, NB = N - NP;
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.95 }), N);
    const lv = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.6, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), NP);
    const bl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.72, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), NB);
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler(); const cc = new THREE.Color();
    const outerSpots = []; /* v82: 깊은 숲 외곽 나무도 카메라-플레이어 가림 페이드 대상으로 등록 */
    for (let i = 0; i < N; i++) {
      const a = er() * 6.28, r = 16 + er() * 26; const x = clamp(-72 + Math.cos(a) * r, -99, 99), z = clamp(-62 + Math.sin(a) * r, -99, 99);
      const sc0 = 0.8 + er() * 0.9; e4.set(0, er() * 6.28, 0); q4.setFromEuler(e4);
      s4.set(sc0, sc0 * (0.9 + er() * 0.25), sc0); p4.set(x, 1.1 * sc0, z); m4.compose(p4, q4, s4); tr.setMatrixAt(i, m4);
      if (i < NP) { p4.set(x, 3.25 * sc0, z); m4.compose(p4, q4, s4); lv.setMatrixAt(i, m4); cc.setHSL(0.33 + er() * 0.05, 0.52 + er() * 0.14, 0.25 + er() * 0.09); lv.setColorAt(i, cc); }
      else { p4.set(x, 2.95 * sc0, z); s4.set(sc0 * 1.08, sc0 * 0.98, sc0 * 1.04); m4.compose(p4, q4, s4); bl.setMatrixAt(i - NP, m4); cc.setHSL(0.285 + er() * 0.07, 0.5 + er() * 0.16, 0.26 + er() * 0.1); bl.setColorAt(i - NP, cc); }
      if (Fd.solids) Fd.solids.push({ x: x, z: z, r: 0.38, kind: 'tree' });
      outerSpots.push([x, z, (i < NP ? 1.5 : 1.72 * 1.08) * sc0 + 0.15]);
    }
    tr.instanceMatrix.needsUpdate = lv.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = true;
    if (lv.instanceColor) lv.instanceColor.needsUpdate = true; if (bl.instanceColor) bl.instanceColor.needsUpdate = true;
    tr.castShadow = true; lv.castShadow = true; bl.castShadow = true; lv.receiveShadow = true; bl.receiveShadow = true;
    sc.add(tr); sc.add(lv); sc.add(bl); WILD.outerTrees = N; WILD.outerPines = NP; WILD.outerBroad = NB;
    try {
      if (W._mkInstFade && Fd.occluders) {
        const trF = W._mkInstFade(tr, N), lvF = W._mkInstFade(lv, NP), blF = W._mkInstFade(bl, NB);
        for (let oi = 0; oi < N; oi++) {
          const attrs = oi < NP ? [[trF, oi], [lvF, oi]] : [[trF, oi], [blF, oi - NP]];
          Fd.occluders.push({ kind: 'inst', x: outerSpots[oi][0], z: outerSpots[oi][1], r: outerSpots[oi][2], cur: 1, _last: 1, _hit: false, _flag: false, attrs: attrs, mesh: oi < NP ? lv : bl });
        }
        WILD.outerOccluders = N;
      }
    } catch (e) {}
  } catch (e) {}
  // 6) v89: 서리 설원 (외곽 북동 46,-74 · r 18) — 설원 바닥 · 눈 덮인 소나무 · 얼음 수정 · 눈사람 · 눈길
  try {
    const SN = LANDMARKS.snowfield; const sr = D._rng(9389);
    const addSolid = (cx, cz, cr, ck) => { if (Fd.solids && !Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck || 'prop' }); };
    /* ① 설원 바닥 — 눈 텍스처 원형 18.6m + 하얀 눈턱 링 */
    const snowTex = (W.tex.snow || W.tex.sand).clone(); snowTex.needsUpdate = true; snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(4, 4);
    const snowFloor = new THREE.Mesh(new THREE.CircleGeometry(SN.r + 0.6, 56), new THREE.MeshStandardMaterial({ map: snowTex, color: 0xe6f1ff, roughness: 0.84, envMapIntensity: 0.45 }));
    snowFloor.rotation.x = -Math.PI / 2; snowFloor.position.set(SN.x, 0.045, SN.z); snowFloor.receiveShadow = true; sc.add(snowFloor);
    const rim2 = new THREE.Mesh(new THREE.RingGeometry(SN.r + 0.3, SN.r + 1.0, 56), new THREE.MeshStandardMaterial({ color: 0xeef8ff, roughness: 0.9, transparent: true, opacity: 0.85 }));
    rim2.rotation.x = -Math.PI / 2; rim2.position.set(SN.x, 0.052, SN.z); sc.add(rim2);
    /* ② 눈 덮인 소나무 22그루 (인스턴싱) — 가장자리 링 위주, 남서 입구(광장 쪽)는 비워 둔다 */
    const N_SN = 22; const snSpots = []; let snTry = 0;
    while (snSpots.length < N_SN && snTry++ < 900) {
      const a = sr() * Math.PI * 2; const rr = snSpots.length < 16 ? 10.5 + sr() * 6.6 : 5.4 + sr() * 4.2;
      const x = SN.x + Math.cos(a) * rr, z = SN.z + Math.sin(a) * rr * 0.94;
      /* 입구(남서쪽 = 광장 방향) 통로 비움 */
      const ang = Math.atan2(z - SN.z, x - SN.x);
      if (ang > 2.42 && ang < 3.12 && rr < 13.5) continue;
      if (Math.hypot(x - (SN.x + 1.2), z - (SN.z + 4.6)) < 2.2) continue;   /* 눈사람 자리 */
      if (Math.hypot(x - 46, z + 79.5) < 5.6) continue;   /* v90: 서리 수호자 캠프 자리 */
      if (snSpots.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.85)) continue;
      snSpots.push([x, z, 0.82 + sr() * 0.72]);
    }
    const snTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.25, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.95 }), N_SN);
    const snLow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.14, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true }), N_SN);
    const snMid = new THREE.InstancedMesh(new THREE.ConeGeometry(0.88, 1.32, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }), N_SN);
    const snCap = new THREE.InstancedMesh(new THREE.ConeGeometry(0.6, 1.12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, flatShading: true }), N_SN);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), pp = new THREE.Vector3(), ss = new THREE.Vector3(), ee = new THREE.Euler(), cl = new THREE.Color();
    snSpots.forEach((sp, i) => {
      const x = sp[0], z = sp[1], k = sp[2]; ee.set(0, sr() * 6.28, 0); qq.setFromEuler(ee);
      ss.set(k, k, k); pp.set(x, 0, z); mm.compose(pp, qq, ss); snTrunk.setMatrixAt(i, mm);
      pp.set(x, 0.72 * k, z); mm.compose(pp, qq, ss); snLow.setMatrixAt(i, mm); cl.setHSL(0.57 + sr() * 0.03, 0.5 + sr() * 0.12, 0.32 + sr() * 0.08); snLow.setColorAt(i, cl);
      pp.set(x, 1.46 * k, z); mm.compose(pp, qq, ss); snMid.setMatrixAt(i, mm); cl.setHSL(0.57, 0.28 + sr() * 0.12, 0.68 + sr() * 0.08); snMid.setColorAt(i, cl);
      pp.set(x, 1.98 * k, z); mm.compose(pp, qq, ss); snCap.setMatrixAt(i, mm); cl.set(0xffffff); snCap.setColorAt(i, cl);
      addSolid(x, z, 0.42, 'tree');
    });
    [snTrunk, snLow, snMid, snCap].forEach(m => { m.count = snSpots.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; sc.add(m); });
    /* ③ 얼음 수정 7개 — 꺠끗한 하늘빛 발광 결정 + 글로우 스프라이트 */
    const snCryGeo = new THREE.OctahedronGeometry(0.36, 0); snCryGeo.scale(1, 2.7, 1);
    const snCryMat = new THREE.MeshStandardMaterial({ color: 0x8fe2ff, emissive: 0x2f9fff, emissiveIntensity: 0.72, roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.95 });
    const snCry = new THREE.InstancedMesh(snCryGeo, snCryMat, 7);
    const crySpots = [[-6.5, -5.5, 1.0], [7.2, -6.2, 0.85], [10.8, 3.6, 1.05], [-9.6, 4.4, 0.9], [2.6, -10.6, 1.15], [-3.2, 9.8, 0.8], [6.4, 8.8, 0.92]];
    crySpots.forEach((c, i) => {
      const x = SN.x + c[0], z = SN.z + c[1], k = c[2]; ee.set((i % 3 - 1) * 0.14, i * 1.1, (i % 2 ? 1 : -1) * 0.16); qq.setFromEuler(ee);
      ss.set(k, k, k); pp.set(x, 0.92 * k, z); mm.compose(pp, qq, ss); snCry.setMatrixAt(i, mm);
      addSolid(x, z, 0.36 * k + 0.1, 'crystal');
      if (W.ASSETS && W.ASSETS.vfx && W.ASSETS.vfx.light_01) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01, color: 0x6fc8ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.position.set(x, 1.25 * k, z); gl.scale.setScalar(1.5 * k); sc.add(gl); }
    });
    snCry.instanceMatrix.needsUpdate = true; snCry.castShadow = true; sc.add(snCry);
    /* ④ 눈사람 — 눈덩이 3단 + 당근 코 + 숯 눈·단추 + 모자 + 나뭇가지 팔 */
    {
      const g = new THREE.Group(); g.position.set(SN.x + 1.2, 0, SN.z + 4.6); g.rotation.y = Math.PI * 0.92;
      const msnow = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, envMapIntensity: 0.35 });
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 14), msnow); s1.position.y = 0.72; g.add(s1);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), msnow); s2.position.y = 1.62; g.add(s2);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), msnow); s3.position.y = 2.36; g.add(s3);
      const mcoal = new THREE.MeshStandardMaterial({ color: 0x24222c, roughness: 0.6 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), mcoal); eyeL.position.set(-0.15, 2.46, 0.37); g.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), mcoal); eyeR.position.set(0.15, 2.46, 0.37); g.add(eyeR);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), mcoal); b.position.set(0, 1.84 - k * 0.24, 0.505 - k * 0.045); g.add(b); }
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0xff8a2e, roughness: 0.55 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.36, 0.62); g.add(nose);
      const hatMat = new THREE.MeshStandardMaterial({ color: 0x2e2c44, roughness: 0.7 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 16), hatMat); brim.position.y = 2.72; g.add(brim);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.36, 16), hatMat); hat.position.y = 2.92; g.add(hat);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0xe84545, roughness: 0.6 })); band.position.y = 2.79; g.add(band);
      const armMat = new THREE.MeshStandardMaterial({ color: 0x7a4f28, roughness: 0.9 });
      const aL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), armMat); aL.position.set(-0.72, 1.82, 0.05); aL.rotation.z = 1.02; g.add(aL);
      const aR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), armMat); aR.position.set(0.72, 1.86, 0.05); aR.rotation.z = -0.94; g.add(aR);
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      sc.add(g); WILD.snowman = g; addSolid(SN.x + 1.2, SN.z + 4.6, 0.78, 'snowman');
    }
    /* ⑤ 눈길 — 기존 북동 북쪽 길 끝(18,-80) → 설원 입구(36,-74) · 입구 → 중앙(42,-72.5) */
    {
      const pathMat = new THREE.MeshStandardMaterial({ map: W.tex.snow, color: 0xf2fbff, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 });
      const strip2 = (x1, z1, x2, z2, w) => { const dx = x2 - x1, dz = z2 - z1; const len = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), pathMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dx, dz); m.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2); m.receiveShadow = true; sc.add(m); };
      strip2(18, -80, 31.5, -75.5, 2.6); strip2(31.5, -75.5, 40, -73.5, 3.4);
    }
    WILD.snowInfo = { x: SN.x, z: SN.z, r: SN.r, trees: snSpots.length, crystals: crySpots.length, snowman: true, floor: !!snowFloor, flakes: 44, camp: { x: 46, z: -79.5 }, chest: { x: 42.5, z: -70.5 }, harvestSpots: 3, snowBoss: true };
  } catch (e) { WILD.snowErr = String(e && e.stack || e); }
  // 5) 외곽 흙길 (평면 스트립)
  try {
    const sandTex = W.tex.sand.clone(); sandTex.needsUpdate = true; sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping; sandTex.repeat.set(2, 10);
    const mat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });
    const strip = (x1, z1, x2, z2, w) => { const dx = x2 - x1, dz = z2 - z1; const len = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dx, dz); m.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2); m.receiveShadow = true; sc.add(m); };
    strip(0, -46, 0, -82, 3.8); strip(-42, -42, -62, -54, 2.8); strip(-62, -54, -86, -68, 2.8); strip(-86, -68, -90, -38, 2.4); strip(32, -28, 70, -54, 2.8); strip(-36, 28, -62, 52, 2.8); strip(0, -40, -18, -80, 2.4); strip(0, -40, 18, -80, 2.4);
  } catch (e) {}
}

/* ---------------- 몬스터 · 상자 · 우리 초기화 ---------------- */
function buildEcosystem(){
  const Fd = W.field; const sc = Fd.scene; if (!sc || WILD._ecoBuilt || !W.ASSETS.skeletons || !W.ASSETS.skeletons.minion) return; WILD._ecoBuilt = true;
  // v78: 캠프별 지역 테마 로스터로 몬스터 풀 생성 — 같은 역할(근접·도적·원거리·보스)이라도 지역마다 다른 3D 모델이 나온다
  const ROLE_H = { warrior: 1.25, rogue: 1.08, archer: 1.05, boss: 1.9 };
  CAMP_DEFS.forEach((cd, ci) => {
    const reg = REGION_ROSTER[CAMP_REGION[ci] || 'citadel'] || REGION_ROSTER.citadel;
    const comp = cd.boss ? ['boss', 'warrior', 'rogue', 'archer'] : ['warrior', 'rogue', 'archer'];
    const camp = { x: cd.x, z: cd.z, boss: cd.boss, snow: !!cd.snow, region: CAMP_REGION[ci] || 'citadel', mobs: [] };
    comp.forEach((role, k) => {
      if (cd.snow && role === 'boss') return;   /* v90: 설원 보스는 거대 얼음 골렘(별도 메시) */
      const src = reg[role] || role; const m = makeSkel(src, ROLE_H[role]) || makeSkel('minion', ROLE_H[role]); if (!m) return;
      m.group.visible = false; sc.add(m.group);
      WILD.pool.push({ m, role, src: m && m.src ? m.src : src, hover: FOE_HOVER[src] || 0, active: false, dying: false, dieT: 0 });
      const a = k / comp.length * 6.28 + ci * 0.7; const r = 1.6 + (k % 2) * 1.4;
      const ent = spawnMob(role, cd.x + Math.cos(a) * r, cd.z + Math.sin(a) * r, cd.x, cd.z, src);
      if (ent) camp.mobs.push(ent);
    });
    if (cd.snow) buildSnowGolem(sc, camp);
    WILD.camps.push(camp);
  });
  // 보물 상자
  CHEST_DEFS.forEach(([x, z, tag], i) => {
    const o = W.cloneGltf(W.ASSETS.kk && W.ASSETS.kk.chest_gold ? W.ASSETS.kk.chest_gold : (W.ASSETS.kk && W.ASSETS.kk.crate_a_big) || { scene: null }, { h: 1.0, ry: i * 0.7, center: true });
    if (!o || !o.model) return; o.model.position.set(x, 0, z); sc.add(o.model);
    WILD.chests.push({ x, z, model: o.model, opened: false, respawn: 0, snow: tag === 'snow' });
  });
  // 갇힌 펫 우리
  const bars = new THREE.MeshStandardMaterial({ color: 0x8a6a3c, roughness: 0.7, metalness: 0.3 });
  CAGE_DEFS.forEach(([x, z], i) => {
    const grp = new THREE.Group(); grp.position.set(x, 0, z);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 5), bars); bar.position.set(Math.cos(a) * 0.9, 0.85, Math.sin(a) * 0.9); grp.add(bar); }
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 16), bars); top.rotation.x = Math.PI / 2; top.position.y = 1.7; grp.add(top);
    const key = D.PET_KEYS[(i * 5 + 3) % D.PET_KEYS.length]; const pet = W.makePet(key, { height: 0.62, shadow: false });
    if (pet) { pet.group.position.set(0, 0, 0); grp.add(pet.group); }
    sc.add(grp);
    WILD.cages.push({ x, z, grp, pet, key, freed: false, t: i });
  });
  /* v90: 서리 설원 채집 수정 3개 — 가까이 가면 채집(코인+사탕+XP · 75초 뒤 재생) */
  WILD.snowHarvest = [];
  try {
    const hMat = new THREE.MeshStandardMaterial({ color: 0xa8f0ff, emissive: 0x3fc0ff, emissiveIntensity: 1.0, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.95, flatShading: true });
    [[49.8, -75.2], [43.0, -72.0], [51.3, -69.3]].forEach(([hx, hz], i) => {
      const grp = new THREE.Group(); grp.position.set(hx, 0, hz);
      const g1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), hMat); g1.scale.set(1, 2.5, 1); g1.position.set(0, 0.78, 0); g1.rotation.z = 0.12; grp.add(g1);
      const g2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), hMat); g2.scale.set(1, 2.1, 1); g2.position.set(0.36, 0.5, 0.12); g2.rotation.z = -0.4; grp.add(g2);
      const g3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), hMat); g3.scale.set(1, 1.9, 1); g3.position.set(-0.34, 0.46, -0.08); g3.rotation.z = 0.42; grp.add(g3);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; grp.add(ring);
      let glow = null; try { if (W.ASSETS.vfx && W.ASSETS.vfx.light_01) { glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01, color: 0x7fe0ff, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 0.9, 0); glow.scale.setScalar(2.4); grp.add(glow); } } catch (e) {}
      sc.add(grp);
      WILD.snowHarvest.push({ x: hx, z: hz, grp, ring, glow, alive: true, respawn: 0, t: i * 1.3, harvested: 0 });
    });
  } catch (e) {}
}
/* ================================================================ v90: 서리 수호자 — 거대 얼음 골렘 (2× 크기 · 푸른 얼음 오라) */
function buildSnowGolem(sc, camp){
  let m = null;
  try {
    const g = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, emissive: 0x2a7fd0, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.08, flatShading: true, transparent: true, opacity: 0.96 });
    const iceDark = new THREE.MeshStandardMaterial({ color: 0x6fb8e8, emissive: 0x14509a, emissiveIntensity: 0.5, roughness: 0.22, metalness: 0.1, flatShading: true });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xbff6ff, toneMapped: false });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x9ff0ff, emissive: 0x4fd0ff, emissiveIntensity: 1.3, roughness: 0.1, transparent: true, opacity: 0.95, flatShading: true });
    const add = (geo, mat, x, y, z, rx, ry, rz) => { const mm = new THREE.Mesh(geo, mat); mm.position.set(x, y, z); if (rx || ry || rz) mm.rotation.set(rx || 0, ry || 0, rz || 0); mm.castShadow = true; g.add(mm); return mm; };
    add(new THREE.BoxGeometry(1.9, 1.0, 1.5), iceDark, 0, 0.55, 0);
    add(new THREE.BoxGeometry(2.3, 2.1, 1.7), iceMat, 0, 2.12, 0);
    add(new THREE.BoxGeometry(1.0, 0.95, 0.95), iceMat, 0, 3.64, 0.08);
    add(new THREE.DodecahedronGeometry(0.86, 0), iceDark, -1.4, 3.16, 0);
    add(new THREE.DodecahedronGeometry(0.86, 0), iceDark, 1.4, 3.16, 0);
    add(new THREE.BoxGeometry(0.62, 1.95, 0.66), iceMat, -1.5, 1.86, 0.12, 0, 0, 0.08);
    add(new THREE.BoxGeometry(0.62, 1.95, 0.66), iceMat, 1.5, 1.86, 0.12, 0, 0, -0.08);
    add(new THREE.DodecahedronGeometry(0.56, 0), iceDark, -1.56, 0.72, 0.32);
    add(new THREE.DodecahedronGeometry(0.56, 0), iceDark, 1.56, 0.72, 0.32);
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), eyeMat); eL.position.set(-0.25, 3.68, 0.575); g.add(eL);
    const eR = eL.clone(); eR.position.x = 0.25; g.add(eR);
    const core = add(new THREE.OctahedronGeometry(0.34, 0), coreMat, 0, 2.32, 0.98); core.scale.set(1, 1.5, 1);
    [[-1.4, 3.95, 0, -0.25], [1.4, 3.95, 0, 0.25], [-0.9, 4.05, -0.42, 0.1], [0.9, 4.05, -0.42, -0.1]].forEach(c => { const s2 = add(new THREE.OctahedronGeometry(0.26, 0), coreMat, c[0], c[1], c[2], 0, 0, c[3]); s2.scale.set(1, 2.2, 1); });
    /* 푸른 얼음 오라: 지면 이중 링 + 회전 결정 + 글로우 스프라이트 */
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.05, 44), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ring1.rotation.x = -Math.PI / 2; ring1.position.y = 0.09; g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.95, 40), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 2.3; g.add(ring2);
    let glow = null; try { if (W.ASSETS.vfx && W.ASSETS.vfx.light_01) { glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01, color: 0x5fd0ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 2.5, 0); glow.scale.setScalar(11.5); g.add(glow); } } catch (e) {}
    const orbit = new THREE.Group(); orbit.position.y = 2.7;
    for (let k = 0; k < 3; k++) { const c2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat); c2.scale.set(1, 1.8, 1); const a2 = k / 3 * Math.PI * 2; c2.position.set(Math.cos(a2) * 2.25, Math.sin(a2 * 1.3) * 0.3, Math.sin(a2) * 2.25); orbit.add(c2); }
    g.add(orbit);
    g.visible = false; sc.add(g);
    m = { group: g, model: g, mixer: new THREE.AnimationMixer(g), mats: [iceMat, iceDark, coreMat], acts: {}, cur: null, flashT: 0, parts: { ring1, ring2, glow, orbit, core } };
  } catch (e) { return null; }
  const ent = { m, role: 'boss', src: 'icegolem', snowBoss: true, hover: 0, active: false, dying: false, dieT: 0 };
  WILD.pool.push(ent); WILD.snowBoss = ent;
  return spawnSnowGolem(camp, ent);
}
function spawnSnowGolem(camp, ent){
  const P = ent || WILD.snowBoss; if (!P || !P.m) return null;
  P.active = true; P.dying = false; P.dieT = 0; P.sqT = 0; P.sqAmt = 0; P.group = P.m.group; P.m.group.visible = true; if (P.m._flashTo) clearTimeout(P.m._flashTo); unflash(P.m); P.m.flashT = 0;
  P.x = camp.x; P.z = camp.z + 0.4; P.hx = camp.x; P.hz = camp.z; P.ang = 0; P.ph = 0;
  const atk = Math.max(6, (W.heroGear ? W.heroGear().atk : 12)); P.maxHp = Math.round(atk * 48); P.hp = P.maxHp; P.sx = camp.x; P.sz = camp.z + 0.4; /* v92 시뮬: 설원 골렘 30→48 (전사 12.1s·숙련 10.4s → 19.4s·16.6s) */
  P.spd = 2.2; P.dmg = 18; P.atkCd = 0; P.atkT = 0; P.phase = ''; P.phaseT = 0; P.swingHit = true; P.wanderT = 2; P.state = 'idle';
  P.group.position.set(P.x, 0, P.z); P.group.rotation.y = Math.PI; P.group.scale.set(1, 1, 1); mobTele(P, false, 0);
  play(P.m, 'idle', 1, true);
  if (camp && camp.mobs.indexOf(P) < 0) camp.mobs.push(P);
  return P;
}
function harvestSnowCrystal(H){
  if (!H || !H.alive) return false;
  H.alive = false; H.grp.visible = false; H.respawn = 75; H.harvested = (H.harvested || 0) + 1; WILD.snowHarvested = (WILD.snowHarvested || 0) + 1;
  const g = D.game; const coins = 25 + Math.floor(Math.random() * 26); g.coins += coins; try { D.trackDaily && D.trackDaily('coinsEarned', coins); } catch (e) {}
  g.treats = (g.treats || 0) + 1; try { D.addHeroXp && D.addHeroXp(6); } catch (e) {}
  floatAt('+' + coins + ' 코인', H.x, 2.0, H.z, '#ffe033', true); floatAt('사탕 +1', H.x, 2.45, H.z, '#8fe6ff', true); /* v91: 짧은 단어 2줄 분리 */
  const Fd = W.field; if (Fd && Fd.fx) { Fd.fx.burst(H.x, 1.0, H.z, { color: 0x9fe8ff, count: 18, speed: 2.8, up: 2.6, size: 0.3, life: 0.6, tex: 'star_01' }); Fd.fx.ring(H.x, H.z, { color: 0x7fe0ff, r0: 0.3, r1: 2.2, life: 0.45 }); }
  try { Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud();
  return true;
}

/* v92(가상 플레이어 시뮬): 몹 HP = 공격력 × 배율 — 일반 6 · 정예(warrior) 9 · 캠프 보스 30 (전사 TTK 1.7s · 2.5s · 8.6s / 숙련 로그 1.5s · 2.2s · 7.5s) */
function mobMaxHpFor(role, _hatk){ return role === 'boss' ? Math.round(_hatk * 30) : role === 'warrior' ? Math.round(_hatk * 9) : Math.round(_hatk * 6); }
function respawnMobFrom(P, x, z, hx, hz){
  P.active = true; P.dying = false; P.dieT = 0; P.sqT = 0; P.sqAmt = 0; P.group = P.m.group; P.m.group.scale.set(1, 1, 1); P.m.group.visible = true; if (P.m._flashTo) clearTimeout(P.m._flashTo); unflash(P.m); P.m.flashT = 0; P.x = x; P.z = z; P.hx = hx; P.hz = hz; P.sx = x; P.sz = z; P.ang = Math.random() * 6.28; P.ph = Math.random() * 6.28; P.state = 'idle';
  { const _hatk = Math.max(6, (W.heroGear ? W.heroGear().atk : 12)); P.maxHp = mobMaxHpFor(P.role || 'rogue', _hatk); P.hp = P.maxHp; }
  P.atkCd = 0; P.atkT = 0; P.phase = ''; P.phaseT = 0; P.swingHit = true; P.wanderT = 1 + Math.random() * 2; P.group.position.set(x, 0, z); P.group.rotation.y = Math.PI; mobTele(P, false, 0);
  try { P.m.mixer.stopAllAction(); } catch (e) {} play(P.m, 'idle', 1, true);
  return P;
}
function spawnMob(role, x, z, hx, hz, src){
  const P = WILD.pool.find(q => q.role === role && (!src || q.src === src) && !q.active && !q.dying); if (!P) return null;
  respawnMobFrom(P, x, z, hx, hz);
  P.role = role; P.spd = role === 'boss' ? 2.6 : role === 'rogue' ? 4.6 : 3.0 + (role === 'warrior' ? 0.2 : 0.7); P.dmg = role === 'boss' ? 16 : role === 'warrior' ? 10 : 7;
  return P;
}
function floatAt(text, x, y, z, color, big, crit){ try { if (UI.floatTextWorld && W.field.cam) UI.floatTextWorld(text, x + (Math.random() - 0.5) * (big ? 0.5 : 1.7), y + (Math.random() - 0.5) * (big ? 0.5 : 0.9), z, color || '#fff3c4', W.field.cam, { dur: crit ? 0.95 : 0.8, big: !!big, crit: !!crit }); } catch (e) {} }

/* ================================================================ v88 — 돌발 레이드: 황금 보물 슬라임 (필드 광장 외곽) + 황금 빛기둥 + 슬림 이벤트 배너 */
const RAID_SPOTS = [[0, -25, '북쪽'], [26, -13, '북동쪽'], [-24, 8, '서쪽'], [4, 24, '남쪽'], [18, -19, '북동쪽'], [-19, -17, '북서쪽']];
function raidEnsureBuilt(){
  const R = WILD.raid; if (R.group) return;
  const Fd = W.field; const sc = Fd && Fd.scene; if (!sc) return;
  const g = new THREE.Group(); g.visible = false;
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc93a, roughness: 0.18, metalness: 0.55, emissive: 0x8a5200, emissiveIntensity: 0.55 });
  const liteMat = new THREE.MeshStandardMaterial({ color: 0xffe680, roughness: 0.15, metalness: 0.5, emissive: 0xa86a00, emissiveIntensity: 0.6 });
  [goldMat, liteMat].forEach(mm => { mm.userData = mm.userData || {}; mm.userData.baseE = mm.emissive.getHex(); mm.userData.baseEI = mm.emissiveIntensity; });
  /* 젤리 몸통: 큰 구체 1 + 머리 + 윗 혹 3개(융합 실루엣) — 황금 PBR + 금속 광택 */
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.55, 28, 20), goldMat); body.scale.set(1.12, 0.86, 1.06); body.position.y = 1.32; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.98, 24, 16), goldMat); head.position.set(0, 2.42, 0.12); head.castShadow = true; g.add(head);
  const bump = new THREE.Mesh(new THREE.SphereGeometry(0.7, 18, 12), liteMat); bump.position.set(0, 3.02, -0.25); bump.scale.set(1.1, 0.7, 1.0); g.add(bump);
  const bumpL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), liteMat); bumpL.position.set(-1.05, 1.5, 0.72); g.add(bumpL);
  const bumpR = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), liteMat); bumpR.position.set(1.08, 1.42, 0.68); g.add(bumpR);
  /* 얼굴: 반짝이는 검은 눈 2 + 흰 글린트 + 큼직한 미소 */
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2a1c08, roughness: 0.25, metalness: 0.1 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), eyeMat); eyeL.position.set(-0.34, 2.62, 0.98); g.add(eyeL);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), eyeMat); eyeR.position.set(0.34, 2.62, 0.98); g.add(eyeR);
  const glMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glMat); glL.position.set(-0.29, 2.69, 1.11); g.add(glL);
  const glR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glMat); glR.position.set(0.39, 2.69, 1.11); g.add(glR);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16, Math.PI), eyeMat); mouth.rotation.z = Math.PI; mouth.position.set(0, 2.32, 1.02); g.add(mouth);
  /* 보물 왕관: 금띠 + 보석(빨강·파랑) + 뾰족 5개 */
  const crown = new THREE.Group(); crown.position.set(0, 3.36, 0.02);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffd94a, roughness: 0.22, metalness: 0.85, emissive: 0x6a3e00, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.24, 16, 1, true), crownMat); crown.add(band);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const sp2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), crownMat); sp2.position.set(Math.cos(a) * 0.46, 0.26, Math.sin(a) * 0.46); crown.add(sp2); }
  const gemR = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ color: 0xff4a6a, emissive: 0x8a1020, emissiveIntensity: 0.8, roughness: 0.2 })); gemR.position.set(0, 0.02, 0.5); crown.add(gemR);
  const gemB = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshStandardMaterial({ color: 0x4ac8ff, emissive: 0x0e4a7a, emissiveIntensity: 0.8, roughness: 0.2 })); gemB.position.set(0.42, 0.02, 0.22); crown.add(gemB);
  g.add(crown);
  /* 회전하는 황금 코인 고리 + 아래 발광 */
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.07, 8, 44), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.rotation.x = Math.PI / 2; halo.position.y = 1.7; g.add(halo);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xffd45e, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 1.8, 0); glow.scale.setScalar(7.2); g.add(glow);
  const tele = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); tele.rotation.x = -Math.PI / 2; tele.position.y = 0.08; tele.visible = false; g.add(tele);
  sc.add(g);
  /* 황금 빛기둥 (광장에서도 보이는 안내 기둥) */
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); beam.position.y = 17; beam.visible = false; sc.add(beam);
  const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); beam2.position.y = 17; beam2.visible = false; sc.add(beam2);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 48), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ring.visible = false; sc.add(ring);
  R.group = g; R.beam = beam; R.beam2 = beam2; R.ring = ring; R.parts = { body, head, bump, bumpL, bumpR, crown, halo, glow, tele, mats: [goldMat, liteMat] };
  let bn = document.getElementById('fieldRaidBanner');
  if (!bn) { bn = document.createElement('div'); bn.id = 'fieldRaidBanner'; bn.className = 'field-raid-banner'; bn.setAttribute('aria-live', 'polite'); (document.getElementById('hud') || document.body).appendChild(bn); }
  if (!bn._frbBound) { bn._frbBound = true; bn.addEventListener('click', function(e){ if (e.target && e.target.closest && e.target.closest('.frb-x')) { e.preventDefault(); e.stopPropagation(); raidBannerDismiss(); } }); }
  R.bannerEl = bn;
}
/* v91(?v=92): 돌발 레이드 배지 — 우선순위 큐로 동시 1개만. 다른 배지에 밀리면 대기 후 재개
   v113(#57666·#57677): 미니게임(오락실) 플레이 중 전면 숨김 + 1탭 × 닫기 + 6~8초 자동 페이드 */
function raidBannerInGame(){
  try {
    if (document.querySelector('#arcadePlay.show, #arcadeResult.show')) return true;
    if (W.arcade && (W.arcade.active || W.arcade.paused)) return true;
    /* v114(#57835): 오락실 허브·미니게임 단계·도감 등 어떤 모달이 열려 있어도 돌발 레이드 배너를 모달 위로 띄우지 않는다 */
    if (document.querySelector('.v9-modal.open, .v9-modal[aria-hidden="false"]')) return true;
  } catch (e) {}
  return false;
}
function raidBannerApply(){ const R = WILD.raid; const el = R && R.bannerEl; if (!el) return; if ((D.app && D.app.mode && D.app.mode !== 'field') || raidBannerInGame() || R.bannerDismissed) { el.className = 'field-raid-banner'; return; } /* 필드 밖(던전·오락실)에서는 배지 숨김 */ el.className = R.bannerCls || 'field-raid-banner'; el.innerHTML = R.bannerHtml || ''; }
function raidBannerHide(){ const R = WILD.raid; const el = R && R.bannerEl; if (el) el.className = 'field-raid-banner'; }
function raidBannerDismiss(){ const R = WILD.raid; if (!R) return; R.bannerDismissed = true; R.bannerT = 0; raidBannerClear(); raidBannerHide(); }
function raidBannerSet(cls, html){
  const R = WILD.raid; if (!R || !R.bannerEl || R.bannerDismissed) return;
  R.bannerCls = 'field-raid-banner ' + (cls || ''); R.bannerHtml = (html || '') + '<button type="button" class="frb-x" aria-label="레이드 알림 닫기">×</button>';
  try { if (UI && UI.alert) UI.alert.show('raid', 60, raidBannerApply, raidBannerHide, 0); else raidBannerApply(); } catch (e) { raidBannerApply(); }
}
function raidBannerClear(){ try { if (UI && UI.alert) UI.alert.clear('raid'); else raidBannerHide(); } catch (e) {} }
function raidSpawn(){
  const R = WILD.raid; raidEnsureBuilt(); if (!R.group) return false;
  const Fd = W.field; const P = Fd.player;
  const spot = RAID_SPOTS[(R.count + Math.floor(Math.random() * RAID_SPOTS.length)) % RAID_SPOTS.length]; R.count++;
  const g = D.game; const atk = Math.max(8, (W.heroGear ? W.heroGear().atk : 12));
  const hp = Math.max(140, Math.round(atk * 50)); /* v92 시뮬: 레이드 슬라임 38→50 (전사 11.0s → 14.4s) */
  R.spot = spot; R.ent = { x: spot[0], z: spot[1], hx: spot[0], hz: spot[1], hp, maxHp: hp, active: true, awake: false, phase: '', phaseT: 0, spd: 2.3, dmg: 14, teleDur: 0.72, flashT: 0, swingHit: true, id: R.count };
  R.active = true; R.t = 0; R.dur = 72; R.dyingT = 0; R.killsAtLast = WILD.kills; R.bannerT = 7.0; R.bannerDismissed = false;
  R.group.visible = true; R.group.position.set(spot[0], 0, spot[1]); R.group.scale.setScalar(1); R.group.rotation.y = Math.PI;
  R.parts.tele.visible = false;
  R.beam.position.set(spot[0], 17, spot[1]); R.beam.visible = true; R.beam2.position.set(spot[0], 17, spot[1]); R.beam2.visible = true;
  R.ring.position.set(spot[0], 0.07, spot[1]); R.ring.visible = true;
  const dist = Math.round(Math.hypot(spot[0] - P.x, spot[1] - P.z));
  raidBannerSet('on spawn', '<span class="frb-kicker">돌발 레이드!</span><b>황금 보물 슬라임</b><em>' + spot[2] + ' ' + dist + 'm</em>');
  try { UI.toast('돌발 레이드! 황금 빛기둥이 가리키는 ' + spot[2] + '쪽으로 가 보세요!', 'good'); } catch (e) {}
  try { const S = window.GameAudio || {}; if (S.horn) S.horn(); if (S.roar) S.roar(); } catch (e) {}
  try { if (Fd.fx) { Fd.fx.ring(spot[0], spot[1], { color: 0xffd45e, r0: 1.2, r1: 7.0, life: 0.8, opacity: 1 }); Fd.fx.burst(spot[0], 2.0, spot[1], { color: 0xffe066, count: 28, speed: 4.2, up: 4.0, size: 0.34, life: 0.8, tex: 'star_01', grav: 4 }); } } catch (e) {}
  Fd.kick = Math.max(Fd.kick || 0, 0.35);
  try { if (navigator.vibrate && g.settings.vibration !== false) navigator.vibrate([20, 30, 40]); } catch (e) {}
  return true;
}
function raidHit(dmg){
  const R = WILD.raid; const E = R.ent; if (!R.active || !E || E.hp <= 0) return 0;
  dmg = Math.max(1, Math.round(dmg || 1));
  const crit = Math.random() < 0.18; if (crit) dmg = Math.max(1, Math.round(dmg * 1.6));
  E.hp -= dmg; E.flashT = 0.1; E.awake = true;
  R.parts.mats.forEach(mm => { if (mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.5; } });
  floatAt((crit ? '★' : '') + dmg, E.x, 3.5, E.z, crit ? '#FFB020' : '#fff7c8', crit, crit);
  const Fd = W.field; if (Fd.fx) Fd.fx.burst(E.x, 1.9, E.z, { color: 0xffe066, count: crit ? 10 : 5, speed: 2.6, up: 2.0, size: 0.26, life: 0.34, tex: 'star_01' });
  try { const S = window.GameAudio || {}; if (S.thud) S.thud(); } catch (e) {}
  if (E.hp <= 0) raidKill();
  return dmg;
}
function raidKill(){
  const R = WILD.raid; const E = R.ent; const Fd = W.field; const P = Fd.player; const g = D.game;
  E.hp = 0; R.active = false; R.dyingT = 0.65; WILD.kills++;
  R.parts.tele.visible = false; R.beam.visible = false; R.beam2.visible = false; R.ring.visible = false;
  /* 보상: 대량 코인 분수 + 확정 희귀~전설 장비/진화 사탕 */
  const coins = 140 + Math.floor(Math.random() * 90) + ((g.daily && g.daily.day) || 1) * 10; /* v94(?v=94 밸런스): 레이드 220+130 → 140+90 (평균 295→185, -37%) — 필드 분당 골드 과잉 교정 */
  const treats = 4 + Math.floor(Math.random() * 3);
  try { D.addHeroXp && D.addHeroXp(60); } catch (e) {}
  /* v105: 레이드 보상도 전부 드랍 아이템으로 — 전설 황금 기둥 + 장비 등급 빔 */
  const drops = [{ kind: 'coin', n: coins }, { kind: 'treat', n: treats }, { kind: 'goldcandy', n: 1 }];
  let eqTxt = ''; let eqId = null;
  try {
    const cls = (g.hero || {}).cls || 'knight'; g.hero.owned = g.hero.owned || {};
    const cand = [cls + '_w1', cls + '_s1', cls + '_w2']; const wt = { [cls + '_w1']: 0.55, [cls + '_s1']: 0.30, [cls + '_w2']: 0.15 };
    const pool = cand.filter(id => D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id] && !g.hero.owned[id]);
    if (pool.length) {
      let tot = 0; pool.forEach(id => tot += (wt[id] || 0.2)); let r = Math.random() * tot; eqId = pool[0];
      for (const id of pool) { r -= (wt[id] || 0.2); if (r <= 0) { eqId = id; break; } }
      const ee = D.EQUIPS_BY_ID[eqId];
      eqTxt = (ee.rarity === 'legend' ? '전설' : ee.rarity === 'epic' ? '영웅' : '희귀') + ' 장비 「' + ee.ko + '」';
      const _rid = eqId; drops.push({ kind: 'gear', n: 1, rarity: ee.rarity === 'legend' ? 'legend' : ee.rarity === 'epic' ? 'epic' : 'rare', text: eqTxt + ' 획득!', fn: () => { g.hero.owned[_rid] = true; try { UI.toast(eqTxt + ' 획득!', 'good'); } catch (er) {} } });
    } else if (D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[cls + '_w2']) {
      const id = cls + '_w2'; g.hero.equipLv = g.hero.equipLv || {}; const lv = g.hero.equipLv[id] || 0;
      if (lv < 5) { g.hero.equipLv[id] = lv + 1; eqTxt = '전설 장비 「' + D.EQUIPS_BY_ID[id].ko + '」 +' + (lv + 1); }
      drops.push({ kind: 'gear', n: 1, rarity: 'legend', text: eqTxt + ' 강화!', fn: () => { try { UI.toast(eqTxt + ' 강화!', 'good'); } catch (er) {} } });
    }
  } catch (e) {}
  if (!eqTxt) { drops.push({ kind: 'treat', n: 3 }); eqTxt = '진화 사탕 +3'; }
  if (Fd.fx) {
    for (let i = 0; i < 7; i++) setTimeout(() => { try { if (Fd.fx) Fd.fx.burst(E.x + (Math.random() - 0.5) * 2.6, 2.2 + Math.random() * 1.6, E.z + (Math.random() - 0.5) * 2.6, { color: 0xffd84a, count: 22, speed: 4.6, up: 8.6, size: 0.36, life: 1.15, tex: 'star_01', grav: 12 }); } catch (e) {} }, 120 + i * 90);
    Fd.fx.ring(E.x, E.z, { color: 0xffd45e, r0: 0.6, r1: 6.8, life: 0.7, opacity: 1 });
    Fd.fx.ring(E.x, E.z, { color: 0xfff3c4, r0: 0.3, r1: 3.6, life: 0.5, opacity: 0.95 });
    Fd.fx.burst(E.x, 2.4, E.z, { color: 0xffe066, count: 44, speed: 5.6, up: 5.2, size: 0.34, life: 0.95, tex: 'star_01', grav: 9 });
  }
  try { if (D.Sakuga && W.svSak && Fd.scene) W.svSak(Fd.scene, 'ko_finisher', { x: E.x, y: 2.4, z: E.z, pal: 'impact_amber', size: 11, add: true }); } catch (e) {}
  Fd.hitstop = Math.max(Fd.hitstop || 0, 0.18); Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.2); Fd.kick = Math.max(Fd.kick || 0, 0.6);
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', drops, E.x, E.z, { boss: true });
  else { g.coins += coins; g.treats = (g.treats || 0) + treats; }
  try { UI.toast('황금 보물 슬라임 격파! 떨어진 황금 보물을 주워 보세요!', 'good'); } catch (e) {}
  R.bannerT = 3.4; R.bannerDismissed = false; raidBannerSet('on kill', '<span class="frb-kicker">레이드 격파!</span><b>+' + coins + ' 코인</b><em>' + eqTxt + '</em>');
  try { const S = window.GameAudio || {}; if (S.bossFanfare) S.bossFanfare(); else if (S.victory) S.victory(); if (S.jingleJackpot) S.jingleJackpot(); } catch (e) {}
  try { if (navigator.vibrate && g.settings.vibration !== false) navigator.vibrate([40, 30, 80]); } catch (e) {}
  R.next = 55 + Math.random() * 25; R.killsAtLast = WILD.kills;
  D.save(); UI.refreshHud && UI.refreshHud(); if (UI.updateHeroStatus) UI.updateHeroStatus();
}
function raidEscape(){
  const R = WILD.raid; R.active = false; R.dyingT = 0.45;
  if (R.beam) R.beam.visible = false; if (R.beam2) R.beam2.visible = false; if (R.ring) R.ring.visible = false; if (R.parts) R.parts.tele.visible = false;
  R.next = 32 + Math.random() * 20; R.killsAtLast = WILD.kills; R.bannerDismissed = true;
  try { UI.toast('황금 슬라임이 보물을 감추고 사라졌어요… 다음 레이드를 노려 보세요!', 'warn'); } catch (e) {}
  raidBannerClear();
}
function raidUpdate(dt, t){
  const R = WILD.raid; const Fd = W.field; const P = Fd.player; const g = D.game;
  if (!R.active && R.dyingT <= 0) {
    R.next -= dt;
    if (R.next <= 0 || (WILD.kills - R.killsAtLast) >= 26) { if (D.app && D.app.mode === 'field') raidSpawn(); }
    if (R.bannerT > 0) { R.bannerT -= dt; if (R.bannerT <= 0) raidBannerClear(); }
    return;
  }
  if (R.dyingT > 0) {
    R.dyingT -= dt; const u = Math.max(0, R.dyingT / 0.65);
    if (R.group) { R.group.scale.setScalar(Math.max(0.001, u)); R.group.position.y = (1 - u) * 0.8; }
    if (R.dyingT <= 0 && R.group) { R.group.visible = false; R.group.scale.setScalar(1); }
    return;
  }
  const E = R.ent; if (!E) return;
  R.t += dt;
  const dP = Math.hypot(P.x - E.x, P.z - E.z);
  /* 빛기둥·고리·왕관·고리 애니메이션 */
  if (R.beam) R.beam.material.opacity = 0.2 + 0.1 * Math.sin(t * 2.6);
  if (R.beam2) R.beam2.material.opacity = 0.07 + 0.04 * Math.sin(t * 1.8);
  if (R.ring) { R.ring.scale.setScalar(1 + 0.08 * Math.sin(t * 3.1)); R.ring.material.opacity = 0.42 + 0.26 * Math.sin(t * 3.3); }
  if (R.parts) { R.parts.halo.rotation.z = t * 1.7; R.parts.crown.rotation.y = Math.sin(t * 1.4) * 0.32; R.parts.glow.material.opacity = 0.5 + 0.2 * Math.sin(t * 4.2); }

  if (E.flashT > 0) { E.flashT -= dt; if (E.flashT <= 0) { R.parts.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(mm.userData.baseE); mm.emissiveIntensity = mm.userData.baseEI; } }); } }

  /* AI: 9m 안이면 깨어나 추격 → 0.72초 예고 링 → 강타(3m) */
  if (!E.awake && dP < 8.5) { E.awake = true; try { UI.toast('황금 보물 슬라임이 반응했어요!', 'warn'); } catch (e) {} }
  if (E.awake && dP > 26) E.awake = false;
  if (E.awake) {
    const dx = P.x - E.x, dz = P.z - E.z; const dd = dP || 1;
    R.group.rotation.y = Math.atan2(dx, dz);
    if (E.phase === 'windup') {
      E.phaseT -= dt; R.parts.tele.visible = true; R.parts.tele.position.set(E.x, 0.08, E.z);
      const uu = 1 - Math.max(0, E.phaseT) / E.teleDur; R.parts.tele.scale.setScalar(3.0 * (0.6 + 0.4 * uu)); R.parts.tele.material.opacity = 0.25 + 0.55 * uu;
      R.parts.mats.forEach(mm => { if (mm.emissive) { mm.emissive.setHex(0xff5a2a); mm.emissiveIntensity = 0.5 + 0.6 * uu; } });
      if (E.phaseT <= 0) {
        E.phase = 'swing'; E.phaseT = 0.22; E.swingHit = false; R.parts.tele.visible = false;
        if (Fd.fx) Fd.fx.ring(E.x, E.z, { color: 0xff8a3a, r0: 0.3, r1: 3.2, life: 0.32, opacity: 0.9 });
      }
    } else if (E.phase === 'swing') {
      E.phaseT -= dt;
      if (!E.swingHit) {
        if (dd > 2.2) { const nx = E.x + dx / dd * E.spd * 1.4 * dt, nz = E.z + dz / dd * E.spd * 1.4 * dt; if (W.canWalk(nx, nz)) { E.x = nx; E.z = nz; } }
        if (E.phaseT <= 0.12) { E.swingHit = true;
          if (dd <= 3.0) { hurtHero(E.dmg, E); if (Fd.fx) Fd.fx.ring(E.x, E.z, { color: 0xffb03a, r0: 0.4, r1: 3.6, life: 0.36, opacity: 0.95 }); Fd.kick = Math.max(Fd.kick || 0, 0.4); try { const S = window.GameAudio || {}; if (S.thud) S.thud(); } catch (e) {} }
        }
      }
      if (E.phaseT <= 0) { E.phase = 'cool'; E.phaseT = 1.05; }
    } else if (E.phase === 'cool') {
      E.phaseT -= dt; if (dd > 3.0) { const nx = E.x + dx / dd * E.spd * dt, nz = E.z + dz / dd * E.spd * dt; if (W.canWalk(nx, nz)) { E.x = nx; E.z = nz; } }
      if (E.phaseT <= 0 && dd < 3.4) { E.phase = 'windup'; E.teleDur = 0.72; E.phaseT = E.teleDur; }
    } else if (dd > 3.0) {
      const nx = E.x + dx / dd * E.spd * dt, nz = E.z + dz / dd * E.spd * dt; if (W.canWalk(nx, nz)) { E.x = nx; E.z = nz; }
    } else { E.phase = 'windup'; E.teleDur = 0.72; E.phaseT = E.teleDur; }
  } else if (E.phase === 'windup') { E.phase = ''; R.parts.tele.visible = false; }
  /* 점프 젤리 바운드 + 흔들림 */
  const hop = Math.abs(Math.sin(t * 3.2)) * 0.2; R.group.position.set(E.x, hop, E.z);
  const sc = 1 + 0.05 * Math.sin(t * 6.4);
  R.parts.body.scale.set(1.12 * sc, 0.86 / sc, 1.06 * sc);
  /* 시간 초과 → 도망 */
  if (R.t >= R.dur) { raidEscape(); return; }
  /* 슬림 이벤트 배너 갱신 (0.25초) */
  R.hudT -= dt; R.bannerT -= dt;
  if (R.bannerT <= 0 && !R.bannerDismissed) { R.bannerDismissed = true; raidBannerClear(); raidBannerHide(); } /* v113: 6~8초 뒤 자동 페이드 아웃(다음 스폰·격파 때 재등장) */
  if (R.hudT <= 0) {
    R.hudT = 0.25;
    if (R.bannerEl && !R.bannerDismissed) {
      const left = Math.max(0, Math.ceil(R.dur - R.t)); const dist = Math.round(dP);
      if (R.t < 3.8) { /* 출현 강조 배너 유지 */ }
      else { raidBannerSet('on live', '<span class="frb-kicker">돌발 레이드</span><b>황금 슬라임</b><em>' + (E.awake ? '교전 중' : (R.spot[2] + ' ' + dist + 'm')) + ' · ' + left + '초</em>'); }
    }
  }
}
/* v9.4: 해골 궁수 발광 화살 — 실제로 날아가 명중하는 마법 화살 메시 */
function makeArrowMesh(){
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.62), new THREE.MeshBasicMaterial({ color: 0xe6ccff })); shaft.position.z = 0.06; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); tip.rotation.x = Math.PI / 2; tip.position.z = 0.48; g.add(tip);
  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: 0xff7ad0 })); fletch.position.z = -0.26; g.add(fletch);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xc58bff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.25); glow.position.z = 0.2; g.add(glow);
  g.visible = false; g.userData.glow = glow; return g;
}
function spawnArrow(M){
  const Fd = W.field; const P = Fd.player; if (!Fd || !Fd.scene) return;
  if (!WILD._arrowRoot) { WILD._arrowRoot = new THREE.Group(); Fd.scene.add(WILD._arrowRoot); }
  let A = WILD.arrows.find(q => !q.alive);
  if (!A) { const mesh = makeArrowMesh(); WILD._arrowRoot.add(mesh); A = { alive: false, mesh }; WILD.arrows.push(A); }
  A.alive = true; A.sx = M.x; A.sz = M.z; A.tx = P.x; A.tz = P.z; A.t = 0; A.dur = Math.max(0.24, Math.hypot(P.x - M.x, P.z - M.z) / 17); A.dmg = Math.round(M.dmg * 0.7);
  A.mesh.visible = true; A.mesh.position.set(M.x, 1.15, M.z); A.mesh.lookAt(P.x, 1.05, P.z);
  try { Sfx().bowShot && Sfx().bowShot(); } catch (e) {}
  if (Fd.fx) Fd.fx.burst(M.x, 1.2, M.z, { color: 0xc58bff, count: 8, speed: 1.8, up: 1.2, size: 0.24, life: 0.4, tex: 'magic_01' });
}

/* ---------------- v81(#54235): 필드 위에 시트·시트·미니게임 오버레이가 열려 있으면 몬스터 AI 정지 + 플레이어 무적 ---------------- */
function wildUiPaused(){
  try {
    if (D.app && D.app.mode !== 'field') return true;
    if (W.arcade && (W.arcade.active || W.arcade.paused)) return true;
    if (document.querySelector('.v9-modal.open')) return true;            /* 가방·도감·상점·오락실 허브·월드맵·설정·출석 등 모든 시트 */
    if (document.querySelector('#arcadePlay.show, #arcadeResult.show')) return true;
    if (document.body && (document.body.classList.contains('aeg-open') || document.body.classList.contains('creator-open'))) return true;
    const egg = document.getElementById('aquaEggModal'); if (egg && egg.classList.contains('open')) return true;
    const rm = document.getElementById('v101Roadmap'); if (rm && rm.classList.contains('open')) return true;
    const aux = document.getElementById('arcadePause'); if (aux && aux.open) return true;
    return false;
  } catch (e) { return false; }
}
W.wildUiPaused = wildUiPaused;
/* ---------------- 매 프레임: 몬스터 AI · 상자 · 우리 ---------------- */
function updateWild(dt){
  const Fd = W.field; if (!Fd || !Fd.scene) return;
  if (D.app.mode !== 'field') return;
  /* v81(#54235): 오버레이 열림 = 필드 몬스터 완전 일시정지(이동·공격·화살·상자·회복 타이머 모두 정지) */
  const _uiP = wildUiPaused(); WILD._uiPaused = _uiP; if (_uiP) return;
  if (!WILD._ecoBuilt) { W.initWildV93(); if (!WILD._ecoBuilt) return; }
  /* v83: 보스 격파 슬로모 — 야생 몬스터·화살·상자도 같은 배율로 감속 */
  if ((Fd.slowmoT || 0) > 0) dt *= 0.28;
  const P = Fd.player; const g = D.game; const t = (WILD.t += dt);
  const level = g.hero?.lvl || 1, gearLevel = g.hero?.gearLv || 1;
  if (P.hp == null || P.hpLevel !== level || P.hpGearLevel !== gearLevel) {
    P.hpLevel = level;
    P.hpGearLevel = gearLevel;
    W.syncHeroHealth();
  }
  const pSafe = Math.hypot(P.x, P.z) < WILD.safeR;
  // 몬스터
  for (const M of WILD.pool) {
    if (!M.active) continue;
    if (M.dying) { M.dieT -= dt; if (M.dieT > 0) { M.m.mixer.update(dt); } else { M.dying = false; M.active = false; M.m.group.visible = false; M.hp = 0; if (M.state === 'chase' && !M.boss) {} } continue; }
    if (M.flashT > 0) { M.flashT -= dt; if (M.flashT <= 0) unflash(M.m); }
    const dHome = Math.hypot(M.x - M.hx, M.z - M.hz), dP = Math.hypot(P.x - M.x, P.z - M.z);
    const leash = pSafe || dHome > 26;
    if (leash && M.phase) { M.phase = ''; M.phaseT = 0; mobTele(M, false, 0); }
    if (!leash && dP < 12.5 && !pSafe) M.state = 'chase';
    else if (dP > 20 || leash) M.state = 'idle';
    if (M.state === 'chase') {
      const stopD = M.role === 'archer' ? 7.5 : 1.7;
      if (M.phase === 'windup') {
        /* v9.9: 0.45초 예고 — 붉은 틴트 + 붉은 바닥 링/부채꼴이 차오르고, 웅크리며 뒤로 당김 → 그 사이에 피하면 회피! */
        /* v83: 보스는 0.72초 대형 예고 링(채움 원 + 경고 이중 링)으로 강화 */
        M.phaseT -= dt; M.group.rotation.y = Math.atan2(P.x - M.x, P.z - M.z);
        const uu = clamp(1 - M.phaseT / (M.teleDur || 0.45), 0, 1); mobTele(M, true, uu);
        play(M.m, 'idle', 1);
        if (dP > (M.role === 'archer' ? 13 : 4.2)) { M.phase = ''; mobTele(M, false, 0); }
        else if (M.phaseT <= 0) {
          M.phase = 'swing'; M.phaseT = 0.24; M.swingHit = false; mobTele(M, false, 0);
          play(M.m, M.role === 'archer' ? 'cast' : 'atk', 1.7, true);
          if (M.role === 'archer') spawnArrow(M);
          if (Fd.fx) Fd.fx.ring(M.x + Math.sin(M.group.rotation.y) * 1.0, M.z + Math.cos(M.group.rotation.y) * 1.0, { color: 0xff6a5a, r0: 0.3, r1: M.role === 'archer' ? 1.0 : 1.8, life: 0.28 });
          try { Sfx().whoosh && Sfx().whoosh(0); Sfx().moleTap && 0; } catch (e) {}
        }
      } else if (M.phase === 'swing') {
        /* v9.9: 실제 스윙 — 앞으로 돌진 + 타격 프레임(0.12s)에 데미지 + 붉은/흰 검기 아크 */
        M.phaseT -= dt;
        const dirx = Math.sin(M.group.rotation.y), dirz = Math.cos(M.group.rotation.y);
        if (!M.swingHit) {
          if (M.role !== 'archer' && dP > 1.25) { const nx = M.x + dirx * 6.4 * dt, nz = M.z + dirz * 6.4 * dt; const po = W.pushOutSolid ? W.pushOutSolid(nx, nz, 0.4) : [nx, nz]; M.x = po[0]; M.z = po[1]; }
          if (M.phaseT <= 0.12) {
            M.swingHit = true;
            if (M.role !== 'archer') {
              const dx2 = P.x - M.x, dz2 = P.z - M.z; const d2 = Math.hypot(dx2, dz2) || 1; const dot = (dx2 * dirx + dz2 * dirz) / d2;
              if (Fd.fx) Fd.fx.burst(M.x + dirx * 1.2, 1.05, M.z + dirz * 1.2, { color: 0xff9a7a, count: 10, speed: 3.0, up: 1.7, size: 0.28, life: 0.32, tex: 'star_08' });
              if (d2 <= 2.45 && dot > 0.05) hurtHero(M.dmg, M);
            }
          }
        }
        if (M.phaseT <= 0) { M.phase = 'cool'; M.phaseT = M.role === 'archer' ? 1.5 : 0.8; }
      } else if (M.phase === 'cool') {
        M.phaseT -= dt;
        if (dP > stopD) { M.phase = ''; }
        else { M.group.rotation.y = Math.atan2(P.x - M.x, P.z - M.z); play(M.m, 'idle', 1); if (M.phaseT <= 0) { M.phase = 'windup'; M.teleDur = M.role === 'boss' ? 0.72 : 0.45; M.phaseT = M.teleDur; } }
      } else if (dP > stopD) {
        const dx = (P.x - M.x) / dP, dz = (P.z - M.z) / dP; const nx = M.x + dx * M.spd * dt, nz = M.z + dz * M.spd * dt; if (W.canWalk(nx, nz)) { M.x = nx; M.z = nz; } M.group.rotation.y = Math.atan2(dx, dz); play(M.m, M.role === 'archer' && dP < 9 ? 'idle' : 'run', 1.15 + Math.min(0.5, M.spd * 0.06));
      } else {
        M.group.rotation.y = Math.atan2(P.x - M.x, P.z - M.z); play(M.m, 'idle', 1); M.phase = 'windup'; M.teleDur = M.role === 'boss' ? 0.72 : 0.45; M.phaseT = M.teleDur; mobTele(M, false, 0);
      }
      if (W.pushOutSolid) { const po = W.pushOutSolid(M.x, M.z, 0.4); M.x = po[0]; M.z = po[1]; }
    } else {
      M.wanderT -= dt; if (M.wanderT <= 0) { M.wanderT = 2 + Math.random() * 3; M.ang = Math.random() * 6.28; M.moving = Math.random() < 0.6; }
      if (M.moving) { const nx = M.x + Math.sin(M.ang) * 0.9 * dt, nz = M.z + Math.cos(M.ang) * 0.9 * dt; if (Math.hypot(nx - M.hx, nz - M.hz) < 4 && W.canWalk(nx, nz)) { M.x = nx; M.z = nz; } M.group.rotation.y = M.ang; play(M.m, 'walk', 0.9); }
      else play(M.m, 'idle', 1);
      if (dHome > 22) { const dx = (M.hx - M.x) / dHome, dz = (M.hz - M.z) / dHome; M.x += dx * M.spd * 0.7 * dt; M.z += dz * M.spd * 0.7 * dt; }
      if (W.pushOutSolid) { const po = W.pushOutSolid(M.x, M.z, 0.4); M.x = po[0]; M.z = po[1]; }
      M.hp = Math.min(M.maxHp, M.hp + dt * 3);
    }
    /* v80: 피격 스쿼시·스트레치 — 맞은 순간 세로로 눌리고 가로로 퍼졌다가 0.13초 만에 복원 */
    if (M.sqT > 0) { M.sqT -= dt; const _sq = Math.max(0, M.sqT / 0.13); const _sv = Math.sin(_sq * Math.PI) * (M.sqAmt || 0.22); M.group.scale.set(1 + _sv * 0.55, 1 - _sv, 1 + _sv * 0.55); if (M.sqT <= 0) M.group.scale.set(1, 1, 1); }
    M.group.position.set(M.x, M.hover ? M.hover + Math.sin(t * 2.4 + (M.ph || 0)) * 0.12 : 0, M.z); M.m.mixer.update(dt);
    if (M.snowBoss && M.m.parts) { const pz2 = M.m.parts; pz2.orbit.rotation.y = t * 1.2; pz2.ring1.rotation.z = t * 0.4; pz2.ring2.rotation.z = -t * 0.7; pz2.ring1.material.opacity = 0.32 + 0.16 * Math.sin(t * 2.3); if (pz2.glow) pz2.glow.material.opacity = 0.42 + 0.18 * Math.sin(t * 3.1); if (pz2.core) pz2.core.material.emissiveIntensity = 1.1 + 0.35 * Math.sin(t * 4.2); }
  }
  // v9.4: 궁수 발광 화살 비행 · 명중
  for (const A of WILD.arrows) {
    if (!A.alive) continue;
    A.t += dt; const u = Math.min(1, A.t / A.dur);
    const ax = A.sx + (A.tx - A.sx) * u, az = A.sz + (A.tz - A.sz) * u; const ay = 1.15 + Math.sin(u * Math.PI) * 0.55 - u * 0.12;
    A.mesh.position.set(ax, ay, az);
    if (A.mesh.userData.glow) A.mesh.userData.glow.material.opacity = 0.75 + 0.25 * Math.sin(t * 30 + ax);
    if (Fd.fx && Math.random() < 0.4) Fd.fx.burst(ax, ay, az, { color: 0xc58bff, count: 1, speed: 0.5, up: 0.3, size: 0.17, life: 0.24, tex: 'magic_01' });
    if (u >= 1) { A.alive = false; A.mesh.visible = false; if (Fd.fx) Fd.fx.burst(A.tx, 1.1, A.tz, { color: 0xc58bff, count: 7, speed: 1.7, up: 1.2, size: 0.22, life: 0.32, tex: 'magic_01' }); if (Math.hypot(P.x - A.tx, P.z - A.tz) <= 0.85) hurtHero(A.dmg, null); }
  }
  // 보물 상자 열기 (가까이 가면)
  for (const C of WILD.chests) {
    if (C.opened) { C.respawn -= dt; if (C.respawn <= 0) { C.opened = false; C.model.visible = true; } continue; }
    C.model.position.y = Math.sin(t * 2 + C.x) * 0.04;
    /* v80: 보물상자 주변 부드러운 반짝이 — 8m 안일 때만, 0.9~1.7초 간격 2개 */
    if (Fd.fx && Math.hypot(P.x - C.x, P.z - C.z) < 8) { C.sparkT = (C.sparkT || 0) - dt; if (C.sparkT <= 0) { C.sparkT = 0.9 + Math.random() * 0.8; Fd.fx.burst(C.x + (Math.random() - 0.5) * 0.7, 0.78 + Math.random() * 0.35, C.z + (Math.random() - 0.5) * 0.7, { color: 0xffe08a, count: 2, speed: 0.5, up: 1.1, size: 0.2, life: 0.6, tex: 'star_01' }); } }
    if (Math.hypot(P.x - C.x, P.z - C.z) < 1.7) openChest(C);
  }
  // v90: 서리 설원 채집 수정 — 접근 시 채집 · 75초 뒤 재생
  if (WILD.snowHarvest) for (const H of WILD.snowHarvest) {
    if (!H.alive) { H.respawn -= dt; if (H.respawn <= 0) { H.alive = true; H.grp.visible = true; H.grp.scale.setScalar(0.01); H.growT = 0; } continue; }
    if (H.growT != null && H.growT < 1) { H.growT = Math.min(1, H.growT + dt * 2.4); H.grp.scale.setScalar(0.01 + 0.99 * H.growT); }
    const dH = Math.hypot(P.x - H.x, P.z - H.z);
    if (dH < 26) { H.grp.rotation.y = t * 0.8 + H.t; if (H.glow) H.glow.material.opacity = 0.34 + 0.16 * Math.sin(t * 3 + H.t); if (H.ring) H.ring.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4 + H.t)); }
    if (dH < 1.75) harvestSnowCrystal(H);
  }
  // 갇힌 펫 구출
  for (const Cg of WILD.cages) {
    if (Cg.freed) { if (Cg.pet) { Cg.pet.group.position.y = Math.abs(Math.sin(t * 6)) * 0.18; } continue; }
    if (Cg.pet) { Cg.pet.group.rotation.y = Math.sin(t * 1.4 + Cg.t) * 0.5; }
    if (Math.hypot(P.x - Cg.x, P.z - Cg.z) < 1.5) freeCage(Cg);
  }
  /* v92 시뮬: 캠프 리스폰 — 캠프 전멸 후 45초(설원 90초) 뒤 플레이어가 30m 밖이면 재소환. 리스폰이 없어 필드 48마리가 3.6~5.5분에 전멸하고 이후 10여 분간 빈 필드가 되던 문제 해결 */
  for (const c of WILD.camps) {
    if (!c.mobs || !c.mobs.length) continue;
    let aliveN = 0; for (const M of c.mobs) if (M.active && !M.dying) { aliveN++; break; }
    if (aliveN > 0) { c.restT = 0; c.restWait = 0; continue; }
    if (!c.restWait) { c.restWait = c.snow ? 90 : 45; c.restT = c.restWait; continue; }
    c.restT -= dt;
    if (c.restT > 0) continue;
    if (Math.hypot(P.x - c.x, P.z - c.z) < 30) { c.restT = 0.25; continue; }
    for (const M of c.mobs) {
      if (M.active || M.dying) continue;
      if (M.snowBoss) spawnSnowGolem(c, M); else respawnMobFrom(M, M.sx != null ? M.sx : c.x, M.sz != null ? M.sz : c.z, c.x, c.z);
    }
    c.restWait = 0; c.restT = 0;
  }
  // v88: 돌발 레이드 (황금 보물 슬라임)
  try { raidUpdate(dt, t); } catch (e) { try { window.__v88err = 'raid:' + (e && e.stack || e); } catch (er) {} }
  // 안전지대 밖 체력 자연 회복
  if (t - WILD.lastHurtT > 4.5 && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + dt * 5);
}
function hurtHero(dmg, M){
  const Fd = W.field; const P = Fd.player; if (P.hp == null) return;
  /* v81(#54235): 시트·미니게임 오버레이가 열려 있는 동안 무적 */
  if (WILD._uiPaused || wildUiPaused()) return;
  const g = D.game; if (Fd.dodgeT > 0 || g.flags?.god) return;
  /* v83: 피격 직후 0.75s 짧은 무적(깜빡임) — 연속 피격 폭사 방지 */
  if ((Fd.invulnT || 0) > 0) return;
  dmg = W.heroDamageTaken(P, dmg);
  P.hp = Math.max(0, P.hp - dmg); WILD.lastHurtT = WILD.t;
  /* v44(?v=44): 피격·넉백이 시선을 뒤집지 못하게 잠금 — Sticky Target Lock 유지 (#47938) */
  Fd.facingLockT = Math.max(Fd.facingLockT || 0, 0.9);
  floatAt('-' + dmg, P.x, 2.0, P.z, '#ff8a7a');
  try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
  if (navigator.vibrate && g.settings.vibration !== false) { try { navigator.vibrate(18); } catch (e) {} }
  Fd.kick = 0.25; Fd.heroSquash = 0.4; Fd.heroSquashDir = -1;
  /* v9.9: 피격 리코일 — 맞은 반대 방향으로 넉백 + 붉은 충격 링 */
  if (M) { const ax = P.x - M.x, az = P.z - M.z; const al = Math.hypot(ax, az) || 1; P.vx = (P.vx || 0) + ax / al * 6.5; P.vz = (P.vz || 0) + az / al * 6.5; }
  Fd.hurtFlashT = 0.3; Fd.invulnT = 0.75;
  if (Fd.fx) Fd.fx.ring(P.x, P.z, { color: 0xff6a5a, r0: 0.3, r1: 1.5, life: 0.26 });
  if (P.hp <= 0) { P.hp = P.maxHp; P.x = 0; P.z = 5.6; P.vx = 0; P.vz = 0; UI.toast('해골들에게 둘러싸였지만 광장에서 다시 일어났어요!', 'warn'); if (Fd.fx) Fd.fx.ring(0, 5.6, { color: 0xffe08a, r0: 0.3, r1: 3.0, life: 0.6 }); }
  UI.updateHeroStatus && UI.updateHeroStatus();
}
function hitMob(M, dmg, opt){
  const Fd = W.field; const P = Fd.player; opt = opt || {};
  dmg = Math.max(1, Math.round(dmg || 1)); /* v10.0: 0 데미지 팝업 금지 */
  const crit = Math.random() < 0.15; if (crit) dmg = Math.max(1, Math.round(dmg * 1.7));
  /* v44(?v=44): 타격한 적을 Sticky Target Lock 으로 고정 — 기존 락이 없거나 이 적이 락 대상일 때만 (다른 적 공격으로 시선 뺏김 방지) */
  try { if (W.lockTarget) { const _cur = W.getLockedTarget ? W.getLockedTarget('field') : null; if (!_cur || _cur === M) W.lockTarget('field', M); } } catch (e) {}
  M.hp -= dmg; flash(M.m, 0.09); M.sqT = 0.13; M.sqAmt = crit ? 0.36 : 0.22; M.state = 'chase';
  const dx = M.x - P.x, dz = M.z - P.z; const dd = Math.hypot(dx, dz) || 1; const kb = opt.kb != null ? opt.kb : 1.0; M.x += dx / dd * kb; M.z += dz / dd * kb;
  floatAt((crit ? '★' : '') + dmg, M.x, 1.75, M.z, crit ? '#FFB020' : '#ffffff', crit, crit);
  if (Fd.fx && Math.random() < 0.6) Fd.fx.burst(M.x, 1.0, M.z, { color: 0xfff0d8, count: crit ? 6 : 3, speed: 2.0, up: 1.6, size: 0.22, life: 0.32, tex: 'smoke_03' });
  if (M.hp <= 0) killMob(M);
  return { dmg, crit };
}
function killMob(M){
  const Fd = W.field; const P = Fd.player; const g = D.game;
  M.dying = true; M.dieT = 0.6; M.hp = 0; M.state = 'dead'; M.sqT = 0.17; M.sqAmt = 0.42; play(M.m, 'die', 1.7, true);
  WILD.kills++; g.flags = g.flags || {};
  const boss = M.role === 'boss';
  const snowB = !!M.snowBoss;
  /* v105: RPG 정석 드랍 — 코인·진화 사탕·물약·부적을 발밑에 실제 아이템으로 떨어뜨린다 (2회 바운스 → 등급별 빛기둥 → 자석 흡입 → 합산 팝) */
  const coins = Math.round((boss ? 45 : 9) + Math.random() * (boss ? 25 : 8));
  const drops = [{ kind: 'coin', n: coins }];
  if (Math.random() < (boss ? 1 : 0.24)) drops.push({ kind: 'treat', n: boss ? 3 : 1 });
  if (Math.random() < (boss ? 1 : 0.12)) drops.push({ kind: 'scroll', n: 1 });
  if (Math.random() < (boss ? 0.55 : 0.12)) drops.push({ kind: 'potion', n: 1 });
  if (Math.random() < (boss ? 0.4 : 0.07)) drops.push({ kind: 'charm', n: 1 });
  if (boss) { D.addHeroXp(20); }
  if (snowB) {
    /* v105: 서리 수호자 격파 보상 — 코인·사탕·희귀 장비도 드랍으로 */
    const bCoins = 140 + Math.floor(Math.random() * 60); try { D.addHeroXp(40); } catch (e) {}
    drops.push({ kind: 'coin', n: bCoins }, { kind: 'treat', n: 4 });
    let eqTxt2 = ''; try { const cls = (g.hero || {}).cls || 'knight'; g.hero.owned = g.hero.owned || {}; const cand = [cls + '_w1', cls + '_s1']; const id0 = cand.find(id => D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id] && !g.hero.owned[id]); if (id0) { const ee = D.EQUIPS_BY_ID[id0]; eqTxt2 = (ee.rarity === 'legend' ? '전설' : ee.rarity === 'epic' ? '영웅' : '희귀') + ' 장비 「' + ee.ko + '」'; drops.push({ kind: 'gear', n: 1, rarity: ee.rarity === 'legend' ? 'legend' : ee.rarity === 'epic' ? 'epic' : 'rare', text: eqTxt2 + ' 획득!', fn: () => { g.hero.owned[id0] = true; try { UI.toast(eqTxt2 + ' 획득!', 'good'); } catch (er) {} } }); } else { drops.push({ kind: 'goldcandy', n: 1 }); } } catch (e) {}
    WILD.snowBossKills = (WILD.snowBossKills || 0) + 1;
    /* v110: 서리 수호자(설원 보스) — 미보유 공룡이 있으면 공룡 알 100% 확정 드랍(전설 황금 빛기둥 7m · '공룡 알 획득!' POP · 부화 연출) */
    try {
      const dk = D.dinoPick ? D.dinoPick(['rare', 'legendary']) : null;
      if (dk) {
        drops.unshift({ kind: 'dinoegg', n: 1, rarity: 'legend', nm: '공룡 알', col: 0xFFC83D, popCol: '#FFD43B', text: '공룡 알 획득!', hold: 1.5, fn: () => {
          try { D.grantPet(dk, { allowDup: true }); D.save && D.save(); } catch (er) {}
          try { UI.toast('공룡 「' + D.PETS[dk].ko + '」 부화 성공! (' + D.dinoCount() + '/' + D.DINO_KEYS.length + ')', 'good'); } catch (er) {}
          try { W.spawnPartyPets && W.spawnPartyPets(); } catch (er) {}
          try { window.CPL_POP && window.CPL_POP.show('공룡 알 획득!', D.PETS[dk].ko + ' 부화 성공', 'levelup', window.innerWidth * 0.5, window.innerHeight * 0.42); } catch (er) {}
          try { Sfx().eggHatch && Sfx().eggHatch(); } catch (er) {} /* v111: 전설 공룡 알 부화 팡파르 */
          try { if (UI.poke) UI.poke({ key: dk, title: '공룡 알 부화!', text: D.PETS[dk].ko + '가 도감 ' + D.codexCount() + '/' + D.PET_TOTAL + '에 등록되었어요!' }); } catch (er) {}
          try { if (D.advanceStory) D.advanceStory('friend'); } catch (er) {}
        } });
      }
    } catch (e) {}
    try { UI.toast('서리 수호자 격파! 떨어진 보물을 주워 보세요!', 'good'); } catch (e) {}
    try { Sfx().bossFanfare && Sfx().bossFanfare(); Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {}
  }
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', drops, M.x, M.z, { boss: !!boss || snowB });
  else { drops.forEach(d => { if (d.kind === 'coin') { g.coins += d.n; D.trackDaily && D.trackDaily('coinsEarned', d.n); } else if (d.kind === 'treat') g.treats = (g.treats || 0) + d.n; else if (d.kind === 'potion') g.potions = (g.potions || 0) + d.n; else if (d.kind === 'charm') g.charms = (g.charms || 0) + d.n; else if (d.kind === 'goldcandy') g.evoGold = (g.evoGold || 0) + d.n; else if (d.kind === 'scroll') D.addHeroXp(6 * d.n); }); }
  if (Fd.fx) { Fd.fx.burst(M.x, 1.0, M.z, { color: 0xf2ead8, count: boss ? 24 : 10, speed: boss ? 3.6 : 2.4, up: 2.4, size: boss ? 0.34 : 0.26, life: 0.5, tex: 'smoke_03' }); Fd.fx.ring(M.x, M.z, { color: 0xffe9a8, r0: 0.25, r1: boss ? 3.2 : 1.6, life: 0.35 }); Fd.fx.burst(M.x, 0.9, M.z, { color: 0xffd84a, count: boss ? 18 : 6, speed: boss ? 3.4 : 2.2, up: 4.2, size: boss ? 0.3 : 0.24, life: 0.62, tex: 'star_01', grav: 9 }); if (boss) Fd.fx.ring(M.x, M.z, { color: 0xffd45e, r0: 0.4, r1: 4.6, life: 0.5, opacity: 1 }); }
  Fd.kick = Math.max(Fd.kick || 0, boss ? 0.58 : 0.22);
  /* v83: 보스 격파 — 짧은 히트스톱 0.20s + 슬로모 0.22s + 코인·파티클 버스트 */
  if (boss) {
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.20); Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.22);
    if (Fd.fx) {
      Fd.fx.burst(M.x, 1.3, M.z, { color: 0xffd84a, count: 40, speed: 5.4, up: 4.8, size: 0.3, life: 0.9, tex: 'star_01', grav: 9 });
      Fd.fx.burst(M.x, 1.1, M.z, { color: 0xfff3b0, count: 26, speed: 3.9, up: 3.4, size: 0.24, life: 0.72, tex: 'circle_03', grav: 7 });
      Fd.fx.ring(M.x, M.z, { color: 0xffe066, r0: 0.5, r1: 5.6, life: 0.62, opacity: 1 });
    }
    try { if (D.Sakuga && Fd.scene) D.Sakuga.play(Fd.scene, 'ko_finisher', { x: M.x, y: 2.2, z: M.z, pal: 'crimson_fury', size: 12 }); } catch (e) {}
  }
  try { Sfx().monsterDie && Sfx().monsterDie(); } catch (e) {}
  if (navigator.vibrate && g.settings.vibration !== false) { try { navigator.vibrate(boss ? 30 : 10); } catch (e) {} }
  D.save(); UI.refreshHud && UI.refreshHud();
}
function openChest(C){
  const g = D.game; C.opened = true; C.respawn = 150; if (C.model) C.model.visible = false; WILD.opened++;
  /* v89+: 설원 보물상자(snow)는 코인 90~149 + 진화 사탕 +2 + XP 16 */
  const coins = C.snow ? 60 + Math.floor(Math.random() * 40) : 28 + Math.floor(Math.random() * 36); /* v94(?v=94 밸런스): 상자 40~89→28~63(평균 65→46) · 설원 90~149→60~99(평균 120→80) */
  const tr = C.snow ? (2 + (Math.random() < 0.5 ? 1 : 0)) : (1 + (Math.random() < 0.4 ? 1 : 0)); D.addHeroXp(C.snow ? 16 : 10);
  /* v105: 상자 보상도 드랍으로 — 코인·사탕 + 물약/부적/황금 사탕 */
  const drops = [{ kind: 'coin', n: coins }, { kind: 'treat', n: tr }];
  if (Math.random() < (C.snow ? 0.5 : 0.32)) drops.push({ kind: 'potion', n: 1 });
  if (Math.random() < (C.snow ? 0.35 : 0.15)) drops.push({ kind: 'charm', n: 1 });
  if (C.snow && Math.random() < 0.5) drops.push({ kind: 'goldcandy', n: 1 });
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', drops, C.x, C.z, { boss: !!C.snow });
  else { g.coins += coins; g.treats = (g.treats || 0) + tr; }
  try { Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {}
  const Fd = W.field; if (Fd.fx) { Fd.fx.burst(C.x, 1.0, C.z, { color: 0xffe08a, count: 22, speed: 3.0, up: 2.6, size: 0.32, life: 0.7, tex: 'star_01' }); Fd.fx.ring(C.x, C.z, { color: 0xffe08a, r0: 0.3, r1: 2.6, life: 0.5 }); }
  try { Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud();
}
function freeCage(Cg){
  const g = D.game; Cg.freed = true; WILD.rescues++;
  const Fd = W.field;
  Cg.grp.children.filter(o => o.geometry && o.geometry.type === 'CylinderGeometry' || (o.geometry && o.geometry.type === 'TorusGeometry')).forEach(o => { o.visible = false; });
  const coins = 20 + Math.floor(Math.random() * 20);
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', [{ kind: 'coin', n: coins }, { kind: 'treat', n: 1 }], Cg.x, Cg.z); else { g.coins += coins; g.treats += 1; }
  let petName = '';
  if (Math.random() < 0.35) { const pool = D.PET_KEYS.filter(k => !D.hasPet(k)); if (pool.length) { const key = pool[(Math.random() * pool.length) | 0]; D.grantPet(key); petName = D.PETS[key].ko; UI.toast('갇혔던 「' + petName + '」를 구출했어요!', 'good'); } }
  /* v91: 긴 한 줄 → 짧은 단어로 분리(+코인 / 사탕 +1 / 새 친구는 토스트) */
  if (petName) setTimeout(function(){ try { floatAt(petName + ' 구출!', Cg.x, 3.1, Cg.z, '#ffe033', true); } catch (e) {} }, 220);
  if (Fd.fx) { Fd.fx.burst(Cg.x, 1.0, Cg.z, { color: 0x8ce690, count: 20, speed: 2.8, up: 2.6, size: 0.3, life: 0.7, tex: 'star_06' }); Fd.fx.ring(Cg.x, Cg.z, { color: 0x8ce690, r0: 0.3, r1: 2.4, life: 0.5 }); }
  try { Sfx().capturePop && Sfx().capturePop(); } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud();
}

/* ---------------- 영웅 공격이 실제 몬스터에 적중 ---------------- */
function strike(r, isSkill){
  const Fd = W.field; if (!Fd || !WILD._ecoBuilt) return 0;
  const P = Fd.player; const g = W.heroGear(); let hits = 0;
  const range = isSkill ? 5.2 : Math.max(3.4, g.range * 0.92 + 1.4); const arc = isSkill ? 2.4 : 1.0;
  const sx = isSkill ? P.x + Math.sin(P.facing) * 2.2 : P.x, sz = isSkill ? P.z + Math.cos(P.facing) * 2.2 : P.z;
  const baseDmg = isSkill ? Math.round(g.atk * 2.4 * 1.6) : r.dmg;
  for (const M of WILD.pool) {
    if (!M.active || M.dying || M.hp <= 0) continue;
    const dx = M.x - sx, dz = M.z - sz; const d = Math.hypot(dx, dz); if (d > range + (M.role === 'boss' ? 1.2 : 0.3)) continue;
    if (!isSkill) { const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.facing), Math.cos(Math.atan2(dx, dz) - P.facing))); if (da > arc) continue; }
    hitMob(M, baseDmg, { kb: isSkill ? 1.8 : (r.finisher ? 1.4 : 0.7) }); hits++;
  }
  // v88: 돌발 레이드 — 황금 보물 슬라임도 타격 대상
  if (WILD.raid && WILD.raid.active) {
    const RE = WILD.raid.ent;
    if (RE && RE.hp > 0) {
      const dx = RE.x - sx, dz = RE.z - sz; const d = Math.hypot(dx, dz);
      if (d <= range + 1.5) { const hitRaid = isSkill || Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.facing), Math.cos(Math.atan2(dx, dz) - P.facing))) <= arc; if (hitRaid) { raidHit(baseDmg); hits++; } }
    }
  }
  // v9.9: 부술 수 있는 바위도 스킬 범위에 포함 (일반 공격은 _heroFieldCommit 에서 처리)
  if (isSkill && Fd.rocks && W.hitRock) for (const rk of Fd.rocks) { if (!rk.alive) continue; const dd = Math.hypot(rk.x - sx, rk.z - sz); if (dd > range + rk.r) continue; W.hitRock(rk, baseDmg); hits++; }
  // 공격으로 상자/우리도 열 수 있음
  for (const C of WILD.chests) if (!C.opened && Math.hypot(C.x - sx, C.z - sz) < range) openChest(C);
  for (const Cg of WILD.cages) if (!Cg.freed && Math.hypot(Cg.x - P.x, Cg.z - P.z) < Math.max(1.9, range * 0.8)) freeCage(Cg);
  return hits;
}

// Native starter combat geometry. Projectiles use swept XZ contact (no tunnelling).
function starterContact(shape,x,z,r){
  if(shape.kind==='segment'){
    const dx=shape.b.x-shape.a.x,dz=shape.b.z-shape.a.z,ox=shape.a.x-x,oz=shape.a.z-z;
    const rr=r+shape.radius,A=dx*dx+dz*dz,C=ox*ox+oz*oz-rr*rr;
    if(C<=0)return 0;if(A<=1e-9)return null;
    const B=2*(ox*dx+oz*dz),disc=B*B-4*A*C;if(disc<0)return null;
    const t=(-B-Math.sqrt(disc))/(2*A);return t>=0&&t<=1?t:null;
  }
  const dx=x-shape.x,dz=z-shape.z,d=Math.hypot(dx,dz);
  if(d>shape.range+r)return null;
  if(shape.kind==='sector'&&d>.65&&Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-shape.angle),Math.cos(Math.atan2(dx,dz)-shape.angle)))>shape.arc)return null;
  return d;
}
W.starterContact=starterContact;
W.resolveStarterImpact=function(scope,shape){
  const Fd=W.field;if(!Fd||!WILD._ecoBuilt)return null;
  const candidates=[];
  for(const m of WILD.pool)if(m.active&&!m.dying&&m.hp>0)candidates.push({o:m,kind:'mob',r:m.role==='boss'?.9:.45});
  if(WILD.raid&&WILD.raid.active&&WILD.raid.ent&&WILD.raid.ent.hp>0)candidates.push({o:WILD.raid.ent,kind:'raid',r:1.6});
  for(const r of Fd.rocks||[])if(r.alive&&W.hitRock)candidates.push({o:r,kind:'rock',r:r.r||.5});
  for(const c of WILD.chests)if(!c.opened)candidates.push({o:c,kind:'chest',r:.6});
  for(const c of WILD.cages)if(!c.freed)candidates.push({o:c,kind:'cage',r:.7});
  const found=candidates.filter(c=>!scope.seen.has(c.o)).map(c=>({...c,t:starterContact(shape,c.o.x,c.o.z,c.r)})).filter(c=>c.t!==null).sort((a,b)=>a.t-b.t);
  if(!found.length)return null;
  let targets=found,contact={x:found[0].o.x,z:found[0].o.z};
  if(shape.kind==='segment'){
    const f=found[0];contact={x:shape.a.x+(shape.b.x-shape.a.x)*f.t,z:shape.a.z+(shape.b.z-shape.a.z)*f.t};
    targets=[f];
    if(shape.splash)targets.push(...candidates.filter(c=>c.o!==f.o&&!scope.seen.has(c.o)&&Math.hypot(c.o.x-contact.x,c.o.z-contact.z)<=shape.splash+c.r));
  }
  for(const c of targets){
    const o=c.o;scope.seen.add(o);
    if(c.kind==='mob'){
      hitMob(o,scope.dmg,{kb:scope.skill?1.5:.7});
      if(scope.skill&&scope.g.cls==='knight'&&!o.dying){o.phase='cool';o.phaseT=o.role==='boss'?.25:.75;mobTele(o,false,0);}
    }else if(c.kind==='rock')W.hitRock(o,scope.dmg);
    else if(c.kind==='raid')raidHit(scope.dmg);
    else if(c.kind==='chest')openChest(o);else if(c.kind==='cage')freeCage(o);
    const color=scope.g.cls==='mage'?0xc2a0ff:0xffe5a0;
    Fd.fx?.burst(o.x,1.05,o.z,{color,count:scope.skill?12:7,speed:2.4,up:1.8,size:.22,life:.35,tex:'star_08'});
    if(scope.skill)Fd.fx?.ring(o.x,o.z,{color,r0:.25,r1:1.7,life:.30});
  }
  return {count:targets.length,contact};
};

W.commitWildStrike = r=>strike(r,false);
W.initWildV93 = function(){
  const Fd = W.field; if (!Fd || !Fd.scene) return;
  if (!WILD._landBuilt) buildLandmarks();
  if (!WILD._ecoBuilt) { buildEcosystem(); if (!WILD._ecoBuilt) return; }
  if (WILD.inited) return; WILD.inited = true;
  try { Fd.scene.fog = new THREE.Fog(0xd6ecff, 132, 440); } catch (e) {}
  try { Fd.camPitch = 0.46; } catch (e) {}
  // W.updateField 래핑 (몬스터/상자/우리 업데이트)
  if (W.updateField && !W.updateField._wildV93) { const _u = W.updateField; W.updateField = function(dt, input){ _u.apply(this, arguments); try { updateWild(dt); } catch (e) {} }; W.updateField._wildV93 = true; }
  if (W.resetCam && !W.resetCam._wildV93) { const _r = W.resetCam; W.resetCam = function(){ const r = _r.apply(this, arguments); try { W.field.camPitch = 0.46; } catch (e) {} return r; }; W.resetCam._wildV93 = true; }
  if (W.heroFieldAttack && !W.heroFieldAttack._wildV93) { const _a = W.heroFieldAttack; W.heroFieldAttack = function(){ const r = _a.apply(this, arguments); if (r && r.ok && !r.pending) { try { r.hits = strike(r, false); } catch (e) {} } return r; }; W.heroFieldAttack._wildV93 = true; }
  if (W.heroFieldSkill && !W.heroFieldSkill._wildV93) { const _s = W.heroFieldSkill; W.heroFieldSkill = function(){ const r = _s.apply(this, arguments); if (r && r.ok && !r.pending) { try { r.hits = strike(r, true); } catch (e) {} } return r; }; W.heroFieldSkill._wildV93 = true; }
};
function R2(v){ return +(v || 0).toFixed(1); }
W.raidSpawn = raidSpawn; W.raidKill = raidKill; W.raidHit = raidHit;
W.wildState = function(){
  const P = W.field ? W.field.player : null; const mobs = WILD.pool.filter(M => M.active && !M.dying);
  return { inited: WILD.inited, eco: !!WILD._ecoBuilt, land: !!WILD._landBuilt, bound: D.WORLD_BOUND, safeR: WILD.safeR,
    snowfield: (function(){ const s0 = WILD.snowInfo || null; if (!s0) return null; const camp = WILD.camps.find(c => c.snow); const hList = WILD.snowHarvest || []; const sb = WILD.snowBoss; const ch = WILD.chests.find(c => c.snow); return Object.assign({}, s0, { camp: camp ? { x: camp.x, z: camp.z, mobs: camp.mobs.length } : null, boss: sb ? { alive: !!(sb.active && !sb.dying), hp: Math.round(sb.hp || 0), maxHp: sb.maxHp || 0, x: +(sb.x || 0).toFixed(1), z: +(sb.z || 0).toFixed(1), kind: 'icegolem', name: '서리 수호자' } : null, harvest: { total: hList.length, alive: hList.filter(h => h.alive).length, harvested: WILD.snowHarvested || 0 }, chest: ch ? { x: ch.x, z: ch.z, opened: !!ch.opened } : null, bossKills: WILD.snowBossKills || 0 }); })(), snowErr: WILD.snowErr || null,
    pool: WILD.pool.length, mobs: mobs.length, mobsDetail: mobs.slice(0, 14).map(M => ({ role: M.role, src: M.src, x: +M.x.toFixed(1), z: +M.z.toFixed(1), hp: M.hp, state: M.state })),
    camps: WILD.camps.length, chests: WILD.chests.length, chestsOpened: WILD.opened, cages: WILD.cages.length, rescues: WILD.rescues, kills: WILD.kills,
    heroHp: P && P.hp != null ? Math.round(P.hp) : null, heroMaxHp: P ? Math.round(P.maxHp || 0) : null, campsDetail: WILD.camps.map(c => ({ x: c.x, z: c.z, mobs: c.mobs.length, boss: c.boss })),
    outerTrees: WILD.outerTrees || 0, landmarks: LANDMARKS,
    raid: { active: !!WILD.raid.active, t: +R2(WILD.raid.t), dur: WILD.raid.dur, next: +R2(WILD.raid.next), count: WILD.raid.count, spot: WILD.raid.spot, ent: WILD.raid.ent ? { x: +WILD.raid.ent.x.toFixed(1), z: +WILD.raid.ent.z.toFixed(1), hp: Math.round(WILD.raid.ent.hp), maxHp: WILD.raid.ent.maxHp, awake: !!WILD.raid.ent.awake, phase: WILD.raid.ent.phase || '' } : null, banner: WILD.raid.bannerEl ? { cls: WILD.raid.bannerEl.className, text: WILD.raid.bannerEl.textContent } : null },
    heroInvulnT: +((W.field && W.field.invulnT) || 0).toFixed(2), slowmoT: +((W.field && W.field.slowmoT) || 0).toFixed(2), hurtFlashT: +((W.field && W.field.hurtFlashT) || 0).toFixed(2), hitstop: +((W.field && W.field.hitstop) || 0).toFixed(3) };
};
W.wildForceRespawn = function(){ // 테스트/복구: 캠프 몬스터 재소환 (지역 로스터 유지)
  WILD.pool.forEach(M => { if (!M.dying) { M.active = false; M.m.group.visible = false; } });
  WILD.camps.forEach((c, ci) => { c.mobs = []; const reg = REGION_ROSTER[CAMP_REGION[ci] || 'citadel'] || REGION_ROSTER.citadel; const comp = c.boss ? ['boss', 'warrior', 'rogue', 'archer'] : ['warrior', 'rogue', 'archer']; comp.forEach((role, k) => { if (c.snow && role === 'boss') return; const a = k / comp.length * 6.28 + ci * 0.7; const r = 1.6 + (k % 2) * 1.4; const ent = spawnMob(role, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, c.x, c.z, reg[role] || role); if (ent) c.mobs.push(ent); }); if (c.snow) spawnSnowGolem(c); });
  return WILD.pool.filter(M => M.active).length;
};
})(window.CPL);
