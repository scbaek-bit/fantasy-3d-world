/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.1 — 오락실 3대장 (펫 러시 게이트 · 펫도쿠 · 펫 서바이벌) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const W = D.W;
const clamp = D.clamp, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const Sfx = () => window.GameAudio || {};

const SV_UPGRADES = W.SV_UPGRADES = [
  { id: 'atk', ko: '공격력', ic: 'bolt', desc: '모든 무기 피해 +8%', max: 8, cost: lv => 30 + lv * 25 },
  { id: 'hp', ko: '최대 HP', ic: 'heart', desc: '최대 체력 +14', max: 8, cost: lv => 28 + lv * 22 },
  { id: 'regen', ko: '회복', ic: 'heal', desc: '초당 체력 +0.5 회복', max: 5, cost: lv => 36 + lv * 30 },
  { id: 'spd', ko: '이동속도', ic: 'dash', desc: '이동 속도 +4%', max: 6, cost: lv => 24 + lv * 20 },
  { id: 'magnet', ko: '자석 범위', ic: 'target', desc: '젬 흡수 범위 +0.35m', max: 6, cost: lv => 22 + lv * 18 },
  { id: 'cd', ko: '쿨타임 감소', ic: 'spin', desc: '무기 쿨다운 -4%', max: 6, cost: lv => 32 + lv * 28 },
  { id: 'proj', ko: '투사체 +1', ic: 'spark', desc: '투사체 무기 +1개', max: 3, cost: lv => 70 + lv * 70 },
  { id: 'xp', ko: '경험치 +', ic: 'star', desc: '획득 경험치 +8%', max: 6, cost: lv => 26 + lv * 22 }
];
W.arcadeBuyUpgrade = function(id){
  const def = SV_UPGRADES.find(u => u.id === id); const up = D.game.arcade.svUpgrades; if (!def || !up) return { ok: false };
  const lv = up[id] || 0; if (lv >= def.max) return { ok: false, reason: 'max' };
  const cost = def.cost(lv); const sg = D.game.arcade.survivalGold || 0;
  if (sg < cost) return { ok: false, reason: 'coins', cost };
  D.game.arcade.survivalGold = sg - cost; up[id] = lv + 1; D.save();
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
  return { ok: true, id, lv: up[id], cost, gold: D.game.arcade.survivalGold };
};
W.arcadeUpgradeSpent = function(up){ let sum = 0; SV_UPGRADES.forEach(u => { const lv = (up && up[u.id]) || 0; for (let i = 0; i < lv; i++) sum += u.cost(i); }); return sum; };
W.arcadeRefundUpgrades = function(){
  const a = D.game.arcade; const sum = W.arcadeUpgradeSpent(a.svUpgrades); if (!sum) return { ok: false, refund: 0 };
  a.survivalGold = (a.survivalGold || 0) + sum; SV_UPGRADES.forEach(u => { a.svUpgrades[u.id] = 0; }); D.save();
  try { Sfx().coin && Sfx().coin(); } catch (e) {}
  return { ok: true, refund: sum, gold: a.survivalGold };
};
const AR = W.arcade = {
  active: null, t: 0, stage: 1, mode: null, lastResult: null, hot: null,
  rush: { scene: null, cam: null },
  sv: { scene: null, cam: null },
  pd: null
};
const ELEM_COL = { fire: 0xff8a4c, moon: 0x8fd3ff, gold: 0xffd45e, leaf: 0x8ce690 };

/* ================================================================ 공용 헬퍼 */
function arcadeFloat(text, color, big){ AR.floats.push({ text: String(text), color: color || '#ffe033', big: !!big, t: 0 }); if (AR.floats.length > 5) AR.floats.shift(); }
AR.floats = [];

function startGame(gameId, stage, opts){
  opts = opts || {};
  const def = D.ARCADE_GAMES[gameId]; if (!def) return { ok: false };
  stage = clamp(Math.round(stage || 1), 1, 30);
  AR.active = gameId; AR.stage = stage; AR.t = 0; AR.lastResult = null; AR.mode = opts.mode || null; AR.floats = []; AR.hot = D.arcadeHotInfo();
  AR.paused = false;
  try { Sfx().setMood && Sfx().setMood('arcade'); Sfx().unlock && Sfx().unlock(); Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {}
  if (gameId === 'rush') startRush(stage);
  else if (gameId === 'petdoku') startPetdoku(stage);
  else if (gameId === 'survival') startSurvival(stage, opts.mode || 'quick');
  return { ok: true, game: gameId, stage };
}
W.arcadeStart = startGame;
W.arcadeQuit = function(){
  AR.active = null; AR.paused = false; AR.lastResult = null; AR.floats = [];
  try { Sfx().setMood && Sfx().setMood('day'); } catch (e) {}
  return true;
};
W.arcadeInput = function(x, z){ AR.input = { x: x || 0, z: z || 0 }; return true; };
W.arcadePointerDrag = function(dx, dy){
  if (AR.active === 'rush') { AR.rush.targetX = clamp(AR.rush.targetX + dx * 0.022, -4.7, 4.7); AR.rush.dragging = 0.3; }
  return true;
};

/* ================================================================ 1) 펫 러시 게이트 (3D KayKit 다리) */
function startRush(stage){
  buildRushScene();
  const R = AR.rush; const cfg = D.rushStage(stage);
  R.cfg = cfg; R.stage = stage; R.t = 0; R.over = false; R.won = false; R.result = null;
  R.squadN = cfg.startSquad; R.squadX = 0; R.targetX = 0; R.traveled = 0; R.score = 0; R.kills = 0; R.hp = 3;
  if (!R.gates) R.gates = []; if (!R.enemies) R.enemies = []; R.gates.forEach(g => disposeGate(g)); R.gates = []; R.enemies.forEach(e => e.alive = false); R.enemies = [];
  R.bullets = []; R.floaters = []; R.fireCd = 0; R.spawnT = 0.4; R.gateT = 0.3; R.boss = null; R.bossSpawned = false; R.bossDead = false; R.dragging = 0;
  R.bestSquad = cfg.startSquad;
  // 리더 펫 모델
  if (R.leader) { try { R.scene.remove(R.leader.group); R.leader.dispose(); } catch (e) {} R.leader = null; }
  const lead = D.leader(); const key = lead && D.PETS[lead.key] ? lead.key : 'dog';
  const pet = W.makePet(key, { height: 0.86 });
  if (pet) { R.scene.add(pet.group); R.leader = pet; R.leaderKey = key; R.squadColor = new THREE.Color(ELEM_COL[D.PETS[key].elem] || 0xffd45e); }
  if (AR.cam) AR.cam.position.set(0, 6.6, 10.6);
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
  R.cam.position.set(0, 6.6, 10.6); R.cam.lookAt(0, 0.8, -4);
}
function gateTex(kind, val){
  const c = document.createElement('canvas'); c.width = 128; c.height = 144; const x = c.getContext('2d');
  const good = kind === 'add' || kind === 'mul';
  x.fillStyle = good ? '#2e8bff' : '#ff4d4d'; x.fillRect(0, 0, 128, 144);
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 8; x.strokeRect(6, 6, 116, 132);
  x.fillStyle = '#ffffff'; x.font = 'bold 60px Fredoka, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const txt = kind === 'add' ? '+' + val : kind === 'mul' ? '×' + val : kind === 'sub' ? '-' + val : '÷' + val;
  x.fillText(txt, 64, 76);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function spawnGatePair(cfg, stage){
  const R = AR.rush; const z = -72 - (R.gates.length ? 0 : 0);
  const mk = () => { const good = Math.random() < cfg.gateGood; if (good) return Math.random() < 0.5 ? { kind: 'add', val: 2 + ((Math.random() * (4 + stage * 0.3)) | 0) } : { kind: 'mul', val: stage >= 8 && Math.random() < 0.35 ? 3 : 2 }; return Math.random() < 0.5 ? { kind: 'sub', val: 1 + ((Math.random() * (2 + stage * 0.15)) | 0) } : { kind: 'div', val: 2 }; };
  let a = mk(), b = mk();
  // 한쪽은 반드시 좋은 게이트, 한쪽은 나쁜 게이트 (트레이드오프)
  const goodA = a.kind === 'add' || a.kind === 'mul', goodB = b.kind === 'add' || b.kind === 'mul';
  if (goodA === goodB) { if (goodA) b = { kind: 'div', val: 2 }; else a = { kind: 'add', val: 2 + ((Math.random() * (4 + stage * 0.3)) | 0) }; }
  const split = 1.35 + Math.random() * 1.4; const x1 = -split, x2 = split;
  const g = new THREE.Group();
  const paneMat1 = new THREE.MeshBasicMaterial({ map: gateTex(a.kind, a.val), transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const paneMat2 = new THREE.MeshBasicMaterial({ map: gateTex(b.kind, b.val), transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const paneGeo = new THREE.PlaneGeometry(1.9, 2.15);
  const p1 = new THREE.Mesh(paneGeo, paneMat1); p1.position.set(x1, 1.2, 0); g.add(p1);
  const p2 = new THREE.Mesh(paneGeo, paneMat2); p2.position.set(x2, 1.2, 0); g.add(p2);
  const postGeo = new THREE.BoxGeometry(0.16, 2.6, 0.16); const postMat = new THREE.MeshStandardMaterial({ color: 0x4a4260, roughness: 0.6 });
  [-split - 1.05, -split + 1.05, split - 1.05, split + 1.05].forEach(px => { const po = new THREE.Mesh(postGeo, postMat); po.position.set(px, 1.3, 0); g.add(po); });
  g.position.z = z;
  R.scene.add(g);
  const gate = { z, x1, x2, a, b, moving: stage >= cfg.movingFrom && Math.random() < 0.5, mx: 0, mdir: Math.random() < 0.5 ? 1 : -1, group: g, p1, p2, mats: [paneMat1, paneMat2], passed: false, alpha: 1 };
  R.gates.push(gate);
}
function disposeGate(g){
  try { AR.rush.scene.remove(g.group); g.mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } catch (e) {}
}

function buildRushScene(){
  const R = AR.rush; if (R.scene) return R.scene;
  const sc = new THREE.Scene(); R.scene = sc;
  sc.background = new THREE.Color(0x232c55);
  sc.fog = new THREE.Fog(0x232c55, 34, 118);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(new THREE.HemisphereLight(0xc8d8ff, 0x3a3352, 0.72));
  const dir = new THREE.DirectionalLight(0xffd9a8, 0.9); dir.position.set(-7, 15, 9); sc.add(dir);
  const cam = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 240); R.cam = cam;
  // 다리 바닥 (InstancedMesh 타일 5×70)
  const deckGeo = new THREE.BoxGeometry(2.28, 0.3, 2.28);
  const deck = new THREE.InstancedMesh(deckGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, envMapIntensity: 0.3 }), 5 * 70);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler(), col = new THREE.Color();
  let di = 0;
  for (let r = 0; r < 70; r++) for (let c = 0; c < 5; c++) {
    p4.set((c - 2) * 2.3, -0.15, 12 - r * 2.28); q4.identity(); m4.compose(p4, q4, s4); deck.setMatrixAt(di, m4);
    col.setHex((r + c) % 2 ? 0x7f86a4 : 0x6e7594); deck.setColorAt(di, col); di++;
  }
  deck.instanceMatrix.needsUpdate = true; if (deck.instanceColor) deck.instanceColor.needsUpdate = true; sc.add(deck);
  // 좌우 성벽 + 총안 (InstancedMesh)
  const wallGeo = new THREE.BoxGeometry(0.8, 1.5, 2.28); const wallCount = 2 * 70;
  const walls = new THREE.InstancedMesh(wallGeo, new THREE.MeshStandardMaterial({ color: 0x9a96b8, roughness: 0.86 }), wallCount);
  let wi = 0;
  for (let r = 0; r < 70; r++) for (const s of [-1, 1]) { p4.set(s * 6.05, 0.75, 12 - r * 2.28); q4.identity(); m4.compose(p4, q4, s4); walls.setMatrixAt(wi, m4); col.setHex(r % 2 ? 0x8f8bb0 : 0x9f9bc2); walls.setColorAt(wi, col); wi++; }
  walls.instanceMatrix.needsUpdate = true; if (walls.instanceColor) walls.instanceColor.needsUpdate = true; sc.add(walls);
  const crenGeo = new THREE.BoxGeometry(0.85, 0.55, 1.05);
  const crens = new THREE.InstancedMesh(crenGeo, new THREE.MeshStandardMaterial({ color: 0xb0acd0, roughness: 0.82 }), 140);
  let ci = 0; for (let r = 0; r < 70; r++) for (const s of [-1, 1]) { p4.set(s * 6.05, 1.75, 12 - r * 2.28); q4.identity(); m4.compose(p4, q4, s4); crens.setMatrixAt(ci++, m4); }
  crens.instanceMatrix.needsUpdate = true; sc.add(crens);
  // 성탑 · 횃불 · 원경 성
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x6a648e, roughness: 0.9 });
  for (let i = 0; i < 6; i++) { const z = 6 - i * 22; for (const s of [-1, 1]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 9 + (i % 2) * 2, 8), towerMat); tw.position.set(s * 11.5, 4.2, z); sc.add(tw); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x36406e, roughness: 0.8 })); rf.position.set(s * 11.5, 10.4, z); sc.add(rf); } }
  const gateArch = new THREE.Mesh(new THREE.BoxGeometry(9, 8, 1.6), new THREE.MeshStandardMaterial({ color: 0x554f7a, roughness: 0.85 })); gateArch.position.set(0, 4, -148); sc.add(gateArch);
  const fl = W.ASSETS.vfx.flame_02;
  for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fl || null, color: 0xffb060, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(i % 2 ? 5.6 : -5.6, 2.5, 4 - (i >> 1) * 18); sp.scale.setScalar(1.1); sc.add(sp); }
  // 별
  const starGeo = new THREE.BufferGeometry(); const sN = 120; const sPos = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) { sPos[i * 3] = rnd(-60, 60); sPos[i * 3 + 1] = rnd(14, 34); sPos[i * 3 + 2] = rnd(-140, -10); }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sc.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.8, depthWrite: false })));
  // 아군 분대 (InstancedMesh 몸통+귀)
  R.squadCap = 140;
  const sqGeo = new THREE.BoxGeometry(0.56, 0.56, 0.56); const sqEar = new THREE.BoxGeometry(0.15, 0.18, 0.13);
  R.squadMesh = new THREE.InstancedMesh(sqGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, envMapIntensity: 0.5 }), R.squadCap);
  R.squadEars = new THREE.InstancedMesh(sqEar, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }), R.squadCap * 2);
  R.squadMesh.frustumCulled = false; R.squadEars.frustumCulled = false; sc.add(R.squadMesh); sc.add(R.squadEars);
  // 적 스켈레톤 (InstancedMesh)
  R.enemyCap = 120;
  R.enemyMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.95, 0.42), new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.75 }), R.enemyCap);
  R.enemyMesh.frustumCulled = false; sc.add(R.enemyMesh);
  R.enemyEye = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xff5a4a }), R.enemyCap); R.enemyEye.frustumCulled = false; sc.add(R.enemyEye);
  // 탄환 (InstancedMesh)
  R.bulletCap = 70;
  R.bulletMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe45e }), R.bulletCap); R.bulletMesh.frustumCulled = false; sc.add(R.bulletMesh);
  // 게이트 그룹 컨테이너
  R.gateRoot = new THREE.Group(); sc.add(R.gateRoot);
  // 보스 (KayKit skeleton_axe) — lazy clone
  R.bossGroup = new THREE.Group(); R.bossGroup.visible = false; sc.add(R.bossGroup);
  if (W.ASSETS.skeleton) { R.bossModel = W.cloneGltf(W.ASSETS.skeleton, { h: 2.9, center: true, shadow: false }).model; R.bossGroup.add(R.bossModel); R.bossModel.traverse(o => { if (o.material && o.material.emissive) { o.material.emissive.setHex(0x552222); o.material.emissiveIntensity = 0.5; } }); }
  R.fx = W.createFX(sc);
  return sc;
}
function updateRushInstances(){
  const R = AR.rush; const t = R.t;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler();
  // 아군 대형
  const n = Math.min(R.squadN, R.squadCap); const cols = Math.max(1, Math.min(12, Math.ceil(Math.sqrt(n * 2.2))));
  const sqCol = R.squadColor || new THREE.Color(0xffd45e);
  for (let i = 0; i < R.squadCap; i++) {
    if (i >= n) { p4.set(0, -50, 0); e4.set(0, 0, 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4); R.squadMesh.setMatrixAt(i, m4); R.squadEars.setMatrixAt(i * 2, m4); R.squadEars.setMatrixAt(i * 2 + 1, m4); if (R.squadMesh.setColorAt) {} continue; }
    const row = Math.floor(i / cols), colI = i % cols; const ox = (colI - (cols - 1) / 2) * 0.64, oz = -row * 0.62;
    const hop = Math.abs(Math.sin(t * 10 + i * 0.7)) * 0.12;
    const px = R.squadX + ox + Math.sin(t * 3 + i) * 0.04, pz = oz + 0.2;
    p4.set(px, 0.38 + hop, pz); e4.set(0, Math.sin(t * 4 + i) * 0.15, 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4); R.squadMesh.setMatrixAt(i, m4);
    const c = sqCol.clone().offsetHSL(0, 0, ((i * 37) % 10 - 5) * 0.012);
    try { R.squadMesh.setColorAt(i, c); } catch (e) {}
    p4.set(px - 0.16, 0.38 + hop + 0.33, pz); m4.compose(p4, q4, s4); R.squadEars.setMatrixAt(i * 2, m4); R.squadEars.setColorAt && R.squadEars.setColorAt(i * 2, c);
    p4.set(px + 0.16, 0.38 + hop + 0.33, pz); m4.compose(p4, q4, s4); R.squadEars.setMatrixAt(i * 2 + 1, m4); R.squadEars.setColorAt && R.squadEars.setColorAt(i * 2 + 1, c);
  }
  R.squadMesh.instanceMatrix.needsUpdate = true; if (R.squadMesh.instanceColor) R.squadMesh.instanceColor.needsUpdate = true;
  R.squadEars.instanceMatrix.needsUpdate = true; if (R.squadEars.instanceColor) R.squadEars.instanceColor.needsUpdate = true;
  // 적
  for (let i = 0; i < R.enemyCap; i++) {
    const e = R.enemies[i];
    if (!e || !e.alive) { p4.set(0, -50, 0); q4.identity(); m4.compose(p4, q4, s4); R.enemyMesh.setMatrixAt(i, m4); R.enemyEye.setMatrixAt(i, m4); continue; }
    const hop = Math.abs(Math.sin(t * 8 + e.ph)) * 0.14;
    p4.set(e.x, 0.46 + hop, e.z); e4.set(0, Math.PI, Math.sin(t * 8 + e.ph) * 0.1); q4.setFromEuler(e4); m4.compose(p4, q4, s4); R.enemyMesh.setMatrixAt(i, m4);
    p4.set(e.x, 0.62 + hop, e.z); m4.compose(p4, q4, s4); R.enemyEye.setMatrixAt(i, m4);
  }
  R.enemyMesh.instanceMatrix.needsUpdate = true; R.enemyEye.instanceMatrix.needsUpdate = true;
  // 탄환
  for (let i = 0; i < R.bulletCap; i++) {
    const b = R.bullets[i];
    if (!b || !b.alive) { p4.set(0, -50, 0); q4.identity(); m4.compose(p4, q4, s4); R.bulletMesh.setMatrixAt(i, m4); continue; }
    p4.set(b.x, 1.05, b.z); q4.identity(); s4.set(1, 0.5, 2.2); m4.compose(p4, q4, s4); R.bulletMesh.setMatrixAt(i, m4);
  }
  s4.set(1, 1, 1); R.bulletMesh.instanceMatrix.needsUpdate = true;
}

function updateRush(dt, input){
  const R = AR.rush; const cfg = R.cfg; if (!cfg) return;
  R.t += dt; if (R.over) { R.fx.update(dt); updateRushInstances(); return; }
  const t = R.t;
  // 좌우 조종 (조이스틱 또는 드래그)
  if (input && Math.abs(input.x) > 0.06) R.targetX = clamp(R.targetX + input.x * 9.5 * dt, -4.7, 4.7);
  if (R.dragging > 0) R.dragging -= dt;
  R.squadX = lerp(R.squadX, R.targetX, Math.min(1, dt * 13));
  // 전진
  const canAdvance = R.traveled < cfg.length && (!R.bossSpawned || R.bossDead || !cfg.boss || R.traveled < cfg.length - 24);
  if (R.traveled < cfg.length) R.traveled = Math.min(cfg.length, R.traveled + cfg.speed * dt * 0.42);
  // 게이트 스폰/이동
  R.gateT -= dt; if (R.gateT <= 0 && R.traveled < cfg.length - 6) { R.gateT = Math.max(1.25, cfg.gateEvery / (cfg.speed * 0.42)); spawnGatePair(cfg, R.stage); }
  for (let i = R.gates.length - 1; i >= 0; i--) {
    const g = R.gates[i]; g.z += cfg.speed * 0.42 * dt;
    if (g.moving) { g.mx += g.mdir * dt * 1.6; if (Math.abs(g.mx) > 1.1) g.mdir *= -1; g.group.position.x = g.mx; }
    g.group.position.z = g.z;
    if (!g.passed && g.z > -0.5) {
      g.passed = true;
      let hit = null, vx = null;
      if (Math.abs(R.squadX - (g.x1 + (g.moving ? g.mx : 0))) < 1.0) { hit = g.a; vx = g.x1 + (g.moving ? g.mx : 0); }
      else if (Math.abs(R.squadX - (g.x2 + (g.moving ? g.mx : 0))) < 1.0) { hit = g.b; vx = g.x2 + (g.moving ? g.mx : 0); }
      if (hit) {
        const before = R.squadN;
        if (hit.kind === 'add') R.squadN += hit.val; else if (hit.kind === 'mul') R.squadN *= hit.val; else if (hit.kind === 'sub') R.squadN -= hit.val; else R.squadN = Math.floor(R.squadN / hit.val);
        R.squadN = clamp(R.squadN, 0, 140); R.bestSquad = Math.max(R.bestSquad, R.squadN);
        const good = hit.kind === 'add' || hit.kind === 'mul';
        arcadeFloat((hit.kind === 'add' ? '+' : hit.kind === 'mul' ? '×' : hit.kind === 'sub' ? '-' : '÷') + hit.val + ' (' + before + ' → ' + R.squadN + ')', good ? '#8fd3ff' : '#ff8a7a', true);
        try { Sfx()[(good ? 'gateGood' : 'gateBad')] && Sfx()[good ? 'gateGood' : 'gateBad'](); } catch (e) {}
        if (R.fx) R.fx.burst(R.squadX, 1.0, 0, { color: good ? 0x63c7f5 : 0xff5a4a, count: 14, speed: 2.6, up: 2.2, size: 0.28, life: 0.5 });
        if (R.squadN <= 0) { finishRush(false); return; }
      }
    }
    if (g.z > 7) { disposeGate(g); R.gates.splice(i, 1); }
  }
  // 자동 사격
  R.fireCd -= dt;
  if (R.fireCd <= 0) {
    R.fireCd = 0.2;
    const shots = Math.min(4, 1 + Math.floor(R.squadN / 14));
    for (let k = 0; k < shots; k++) {
      const b = R.bullets.find(q => !q.alive) || (R.bullets.length < R.bulletCap ? (R.bullets.push({ alive: true, x: 0, z: 0 }) && R.bullets[R.bullets.length - 1]) : null);
      if (b) { b.alive = true; b.x = R.squadX + (k - (shots - 1) / 2) * 0.45 + rnd(-0.1, 0.1); b.z = -0.4; }
    }
    try { Sfx().rushShoot && Sfx().rushShoot(); } catch (e) {}
  }
  for (const b of R.bullets) { if (!b.alive) continue; b.z -= 36 * dt; if (b.z < -88) b.alive = false; }
  // 적 스폰
  R.spawnT -= dt;
  if (R.spawnT <= 0 && R.traveled < cfg.length - 4) {
    R.spawnT = Math.max(0.16, 0.66 / cfg.enemyRate);
    const e = R.enemies.find(q => !q.alive) || (R.enemies.length < R.enemyCap ? (R.enemies.push({ alive: true }) && R.enemies[R.enemies.length - 1]) : null);
    if (e) { e.alive = true; e.x = rnd(-4.4, 4.4); e.z = -66 - rnd(0, 12); e.hp = Math.max(1, Math.round((1.6 + R.stage * 0.14) * cfg.enemyHp / 2)); e.spd = rnd(1.9, 3.0) * (1 + R.stage * 0.022); e.ph = rnd(0, 6); e.hitT = 0; }
  }
  for (const e of R.enemies) {
    if (!e.alive) continue; e.z += e.spd * dt; if (e.hitT > 0) e.hitT -= dt;
    // 탄환 충돌
    for (const b of R.bullets) {
      if (!b.alive) continue;
      if (Math.abs(b.x - e.x) < 0.62 && Math.abs(b.z - e.z) < 0.8) {
        b.alive = false; e.hp -= 1; e.hitT = 0.1;
        if (e.hp <= 0) { e.alive = false; R.kills++; R.score += 10; if (R.fx) R.fx.burst(e.x, 0.8, e.z, { color: 0xffe9a8, count: 5, speed: 1.8, up: 1.8, size: 0.22, life: 0.36, tex: 'smoke_03' }); }
        break;
      }
    }
    if (!e.alive) continue;
    // 보스 충돌
    if (R.boss && R.boss.alive && Math.abs(b0X(e) - R.boss.x) < 1.3 && Math.abs(e.z - R.boss.z) < 1.4) { e.alive = false; R.boss.hp = Math.max(0, R.boss.hp - 1); if (R.boss.hp <= 0) killRushBoss(); continue; }
    if (e.z > -0.3) { e.alive = false; R.squadN = Math.max(0, R.squadN - 1); arcadeFloat('스켈레톤 침투! -1', '#ff8a7a'); try { Sfx().hurt && Sfx().hurt(); } catch (er) {} if (R.squadN <= 0) { finishRush(false); return; } }
  }
  // 보스
  if (cfg.boss && !R.bossSpawned && R.traveled >= cfg.length - 24) {
    R.bossSpawned = true; R.boss = { alive: true, hp: Math.round(cfg.bossHp), maxHp: Math.round(cfg.bossHp), x: 0, z: -24, spd: 0.55 };
    R.bossGroup.visible = true; R.bossGroup.position.set(0, 0, -24); R.bossGroup.scale.setScalar(1);
    arcadeFloat('게이트 보스 등장!', '#ff8a7a', true); try { Sfx().roar && Sfx().roar(); } catch (e) {}
  }
  if (R.boss && R.boss.alive) {
    R.boss.z += R.boss.spd * dt; R.bossGroup.position.z = R.boss.z; R.bossGroup.position.y = Math.abs(Math.sin(t * 2.8)) * 0.1;
    for (const b of R.bullets) { if (!b.alive) continue; if (Math.abs(b.x - R.boss.x) < 1.4 && Math.abs(b.z - R.boss.z) < 1.6) { b.alive = false; R.boss.hp = Math.max(0, R.boss.hp - 1); if (R.fx) R.fx.burst(b.x, 1.2, b.z, { color: 0xffe9a8, count: 4, speed: 1.6, up: 1.8, size: 0.22, life: 0.3 }); if (R.boss.hp <= 0) { killRushBoss(); break; } } }
    if (R.boss && R.boss.alive && R.boss.z > -1.2) { R.squadN = Math.max(0, R.squadN - 3); arcadeFloat('보스 돌진! -3', '#ff6a5a', true); R.boss.z = -6; R.bossGroup.position.z = -6; if (R.squadN <= 0) { finishRush(false); return; } }
  }
  // 리더 펫 · 카메라 · FX
  if (R.leader) { const hop = Math.abs(Math.sin(t * 10)) * 0.16; R.leader.group.position.set(R.squadX, hop, 0.6); R.leader.group.rotation.y = Math.PI; R.leader.setState('run'); R.leader.play('run', { timeScale: 1.3 }); R.leader.update(dt); }
  R.cam.position.x = lerp(R.cam.position.x, R.squadX * 0.42, Math.min(1, dt * 5)); R.cam.lookAt(R.squadX * 0.35, 0.9, -4.2);
  const asp = window.innerWidth / window.innerHeight;
  R.cam.fov = asp < 0.85 ? 60 : 52; R.cam.aspect = asp; R.cam.updateProjectionMatrix();
  if (R.fx) R.fx.update(dt);
  updateRushInstances();
  // 클리어 판정
  if (R.traveled >= cfg.length && (!cfg.boss || R.bossDead)) finishRush(true);
  // 보스 없는데 traveled 끝 도달 + boss 미dead는 위에서 처리됨 (boss 있으면 killRushBoss 후)
  if (!cfg.boss && R.traveled >= cfg.length) finishRush(true);
}
function b0X(e){ return e.x; }
function killRushBoss(){
  const R = AR.rush; if (!R.boss || !R.boss.alive) return; R.boss.alive = false; R.bossDead = true; R.score += 200; R.bossGroup.visible = false;
  arcadeFloat('보스 격파!', '#ffe033', true);
  if (R.fx) R.fx.burst(R.boss.x, 1.4, R.boss.z, { color: 0xffd45e, count: 30, speed: 4.0, up: 3.2, size: 0.4, life: 0.9, tex: 'star_01' });
  try { Sfx().victory && Sfx().victory(); } catch (e) {}
}
function finishRush(won){
  const R = AR.rush; if (R.over) return; R.over = true; R.won = won;
  const stage = R.stage; const stars = won ? (R.bestSquad >= 24 ? 3 : R.bestSquad >= 8 ? 2 : 1) : 0;
  const coins = won ? Math.round(28 + stage * 7 + R.bestSquad * 1.5 + R.kills * 0.4) : Math.round(8 + stage * 2 + R.kills * 0.3);
  const res = D.arcadeResult('rush', { win: won, stage, stars, coins, xp: 18 + stage * 3, score: R.score, maxCombo: R.bestSquad });
  R.result = res; AR.lastResult = res;
  try { if (won) Sfx().jingleWin && Sfx().jingleWin(); else Sfx().koCall && Sfx().koCall(); } catch (e) {}
  if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('rush', res); } catch (e) {} }
}

/* ================================================================ 2) 펫도쿠 (Star Battle / Queens) */
const PD_COLORS = ['#ff8a7a', '#63c7f5', '#8ce690', '#ffd45e', '#b08cff', '#ff8ad0', '#5fd6c8', '#ffa25c'];
function startPetdoku(stage){
  const st = D.petdokuStage(stage); const pz = D.petdokuPuzzle(stage);
  AR.pd = { stage, n: st.size, seed: st.seed, solution: pz.solution, regions: pz.regions, par: st.par,
    grid: new Array(st.size * st.size).fill(0), // 0 none, 1 X, 2 pet
    mistakes: 0, hints: 0, time: 0, done: false, won: false, stars: 0, result: null, lastReason: null, shakes: 0, cell: null, selected: null };
  try { Sfx().open && Sfx().open(); } catch (e) {}
}
function pdPlacedPets(){ const p = AR.pd; const out = []; for (let i = 0; i < p.grid.length; i++) if (p.grid[i] === 2) out.push({ r: Math.floor(i / p.n), c: i % p.n, reg: p.regions[i] }); return out; }
function pdConflict(p, r, c){
  const reg = p.regions[r * p.n + c];
  for (const q of pdPlacedPets()) {
    if (q.r === r && q.c === c) continue;
    if (q.r === r || q.c === c) return true;
    if (Math.abs(q.r - r) === 1 && Math.abs(q.c - c) === 1) return true;
    if (q.reg === reg) return true;
  }
  return false;
}
function pdCheckWin(p){
  const pets = pdPlacedPets(); if (pets.length !== p.n) return false;
  const rows = new Set(), cols = new Set(), regs = new Set();
  for (const q of pets) {
    if (rows.has(q.r) || cols.has(q.c) || regs.has(q.reg)) return false;
    rows.add(q.r); cols.add(q.c); regs.add(q.reg);
    for (const w of pets) { if (w === q) continue; if (Math.abs(w.r - q.r) === 1 && Math.abs(w.c - q.c) === 1) return false; }
  }
  return rows.size === p.n && cols.size === p.n && regs.size === p.n;
}
W.arcadePetdokuTap = function(r, c, action){
  const p = AR.pd; if (!p || p.done) return p ? { ok: false, done: true } : null;
  if (action === 'hint') return W.arcadePetdokuHint();
  const idx = r * p.n + c;
  if (action === 'x') {
    if (p.grid[idx] === 2) return { ok: false, reason: 'pet' };
    p.grid[idx] = p.grid[idx] === 1 ? 0 : 1; p.cell = { r, c };
    try { Sfx().pdMark && Sfx().pdMark(); } catch (e) {}
    return { ok: true, grid: p.grid.slice() };
  }
  if (action === 'place') {
    if (p.grid[idx] === 2) { p.grid[idx] = 0; p.cell = { r, c }; try { Sfx().pdPick && Sfx().pdPick(); } catch (e) {} return { ok: true, removed: true }; }
    if (pdConflict(p, r, c)) {
      p.mistakes++; p.shakes++; p.lastReason = 'conflict'; p.cell = { r, c };
      try { Sfx().pdError && Sfx().pdError(); } catch (e) {}
      if (p.mistakes >= 6) { /* 실패는 아니고 별점만 낮아짐 */ }
      return { ok: false, reason: 'conflict', mistakes: p.mistakes, shake: true };
    }
    p.grid[idx] = 2; p.cell = { r, c };
    try { Sfx().pdPlace && Sfx().pdPlace(); } catch (e) {}
    if (pdCheckWin(p)) {
      p.done = true; p.won = true;
      const stars = p.mistakes <= 1 ? 3 : p.mistakes <= 3 ? 2 : 1; p.stars = stars;
      const res = D.arcadeResult('petdoku', { win: true, stage: p.stage, stars, coins: 24 + p.stage * 6 + (stars === 3 ? 20 : 0), xp: 16 + p.stage * 3, score: p.par });
      p.result = res; AR.lastResult = res;
      try { Sfx().pdWin && Sfx().pdWin(); Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
      if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('petdoku', res); } catch (e) {} }
      return { ok: true, won: true, stars, result: res };
    }
    return { ok: true, grid: p.grid.slice() };
  }
  return { ok: false };
};
W.arcadePetdokuHint = function(){
  const p = AR.pd; if (!p || p.done) return null;
  for (let r = 0; r < p.n; r++) {
    let has = false; for (let c = 0; c < p.n; c++) if (p.grid[r * p.n + c] === 2) has = true;
    if (has) continue;
    const c = p.solution[r]; const idx = r * p.n + c;
    if (p.grid[idx] !== 2) { for (let cc = 0; cc < p.n; cc++) if (p.grid[r * p.n + cc] === 1) p.grid[r * p.n + cc] = 0; p.grid[idx] = 2; }
    p.hints++; p.cell = { r, c };
    try { Sfx().hint && Sfx().hint(); } catch (e) {}
    if (pdCheckWin(p)) { p.done = true; p.won = true; p.stars = p.mistakes <= 1 ? 2 : 1; const res = D.arcadeResult('petdoku', { win: true, stage: p.stage, stars: p.stars, coins: 24 + p.stage * 6, xp: 16 + p.stage * 3 }); p.result = res; AR.lastResult = res; if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('petdoku', res); } catch (e) {} } }
    return { ok: true, r, c, hint: true };
  }
  return { ok: false };
};
W.arcadePetdokuReset = function(){ if (AR.pd) { AR.pd.grid.fill(0); AR.pd.mistakes = 0; AR.pd.hints = 0; AR.pd.done = false; AR.pd.won = false; } return true; };
function updatePetdoku(dt){ const p = AR.pd; if (!p || p.done) return; p.time += dt; AR.t += dt; }

/* ================================================================ 3) 펫 서바이벌 (뱀서 5기둥) */
const SV_WEAPONS = {
  aura: { ko: '달빛 오라', ic: 'aura', cd: [0.55, 0.45, 0.36], dmg: [6, 9, 13], r: [2.4, 2.8, 3.3], col: 0x8fd3ff, evo: { passive: 'damage', name: '달빛 폭발' } },
  spin: { ko: '회전 방패', ic: 'spin', cd: [0.4, 0.36, 0.32], dmg: [7, 10, 14], r: [2.0, 2.3, 2.6], col: 0xffd45e, evo: { passive: 'cooldown', name: '무지개 폭풍' } },
  bolt: { ko: '별똥 발사', ic: 'bolt', cd: [0.75, 0.62, 0.5], dmg: [10, 14, 19], r: [10, 12, 14], col: 0xffe066, evo: { passive: 'growth', name: '유성우' } },
  flame: { ko: '불꽃 장판', ic: 'flame', cd: [1.6, 1.35, 1.1], dmg: [5, 7, 10], r: [1.9, 2.2, 2.6], col: 0xff7a4c, evo: { passive: 'armor', name: '용암 폭풍' } },
  boom: { ko: '부메랑', ic: 'boom', cd: [1.1, 0.95, 0.8], dmg: [9, 13, 18], r: [8, 9.5, 11], col: 0xb08cff, evo: { passive: 'speed', name: '폭풍 부메랑' } },
  whip: { ko: '번개 채찍', ic: 'whip', cd: [0.8, 0.68, 0.56], dmg: [8, 12, 16], r: [4.8, 5.4, 6.0], col: 0x63c7f5, evo: { passive: 'magnet', name: '천둥 폭풍' } }
};
const SV_PASSIVES = {
  cooldown: { ko: '빠른 쿨다운', desc: '무기 재사용 -10%' }, damage: { ko: '공격력', desc: '모든 피해 +15%' },
  speed: { ko: '이동 속도', desc: '이동 +8%' }, magnet: { ko: '자석 범위', desc: '젬 흡수 +25%' },
  armor: { ko: '단단한 갑옷', desc: '받는 피해 -10%' }, growth: { ko: '경험 성장', desc: '경험치 +15%' }
};
W.SV_EVO_LIST = Object.keys(SV_WEAPONS).filter(k => SV_WEAPONS[k].evo).map(k => ({ wid: k, ko: SV_WEAPONS[k].ko, ic: SV_WEAPONS[k].ic, pid: SV_WEAPONS[k].evo.passive, pko: SV_PASSIVES[SV_WEAPONS[k].evo.passive].ko, name: SV_WEAPONS[k].evo.name }));
W.SV_WEAPONS = SV_WEAPONS; W.SV_PASSIVES = SV_PASSIVES;

function startSurvival(stage, mode){
  buildSurvivalScene();
  const S = AR.sv; const cfg = D.survivalStage(stage);
  S.cfg = cfg; S.stage = stage; S.mode = mode || 'quick'; S.limit = S.mode === 'quick' ? 180 : S.mode === 'regular' ? 900 : 99999;
  S.t = 0; S.over = false; S.won = false; S.result = null; S.paused = null; S.pendingOffer = false; S.revived = false;
  S.player = { x: 0, z: 0, hp: 130, maxHp: 130, speed: 5.2, lvl: 1, xp: 0, xpNeed: 8, iframe: 0, face: 0, moving: false };
  S.weapons = [{ id: 'aura', lvl: 1, evolved: false, cdT: 0.3 }]; S.passives = {}; S.weaponSlots = 6; S.passiveSlots = 6;
  S.kills = 0; S.levelups = 0; S.gemsGot = 0; S.gemStreak = 0; S.gemStreakT = 0; S.chests = 0; S.bossKills = 0; S.damageTaken = 0;
  if (!S.enemies) S.enemies = []; if (!S.gems) S.gems = []; if (!S.projectiles) S.projectiles = []; if (!S.fxZones) S.fxZones = []; if (!S.pending) S.pending = []; S.enemies.forEach(e => e.alive = false); S.enemies = []; S.gems = []; S.projectiles = []; S.fxZones = []; S.pending = [];
  S.spawnT = 0.2; S.bossT = S.mode === 'quick' ? 80 : 240; S.bossN = 0; S.boss = null; S.chestT = 38; S.nextChestJackpot = true; S.draft = null; S.chest = null; S.offer = null; S.damageFlash = 0;
  S.cam.position.set(0, 24, 10); S.cam.lookAt(0, 0, 0); S.shake = 0;
  // 플레이어 히어로(선택한 5클래스 KayKit 모험가) 모델 + 리드 펫 사이드킥
  if (S.hero) { try { S.scene.remove(S.hero.group); } catch (e) {} S.hero = null; }
  if (S.pet) { try { S.scene.remove(S.pet.group); S.pet.dispose(); } catch (e) {} S.pet = null; }
  const cls = (D.game.hero || {}).cls || 'knight';
  const hero = W.makeClassHero ? W.makeClassHero(cls, { height: 1.52 }) : null;
  if (hero) { S.scene.add(hero.group); S.hero = hero; hero.play('Idle', 1); }
  S.heroCls = cls;
  const lead = D.leader(); const key = lead && D.PETS[lead.key] ? lead.key : 'dog';
  const pet = W.makePet(key, { height: 0.62 }); if (pet) { S.scene.add(pet.group); S.pet = pet; S.petKey = key; S.petPos = { x: 0.9, z: 0.7 }; S.petCd = 1.0; }
  // 클래스 시작 특성 (스타터 공격 느낌)
  const cm = ({ knight: { dmg: 1.0, hp: 24, speed: 1.0, label: '방패 수호 · 최대 HP +24' }, barbarian: { dmg: 1.18, hp: 0, speed: 0.96, label: '분노의 일격 · 피해 +18%' }, mage: { dmg: 1.06, hp: 0, speed: 1.0, aura: 1.22, label: '마법 공명 · 오라 범위 +22%' }, rogue: { dmg: 0.95, hp: 0, speed: 1.14, label: '그림자 질주 · 이동 +14%' }, ranger: { dmg: 1.0, hp: 0, speed: 1.06, xp: 1.15, label: '사냥꾼의 눈 · 경험치 +15%' } })[cls] || { dmg: 1, hp: 0, speed: 1, label: '' };
  const up = D.game.arcade.svUpgrades || {};
  const cm2 = { dmg: cm.dmg * (1 + 0.08 * (up.atk || 0)), hp: cm.hp + 14 * (up.hp || 0), regen: 0.5 * (up.regen || 0), speed: cm.speed * (1 + 0.04 * (up.spd || 0)), aura: cm.aura, xp: (cm.xp || 1) * (1 + 0.08 * (up.xp || 0)), cd: 1 - 0.04 * (up.cd || 0), magnet: 0.35 * (up.magnet || 0), proj: up.proj || 0, label: cm.label };
  S.classMod = cm2; S.extraProj = cm2.proj || 0; S.shake = 0; S.gold = 0;
  S.player.maxHp += cm2.hp; S.player.hp = S.player.maxHp; S.player.speed *= cm2.speed;
  // 파티 동료 2마리 자동 포탑 비주얼
  S.orbiters = [];
  // 무기 비주얼: 오라 링
  if (S.auraMesh) S.auraMesh.visible = true;
  updateSurvivalAura();
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
}
function buildSurvivalScene(){
  const S = AR.sv; if (S.scene) return S.scene;
  const sc = new THREE.Scene(); S.scene = sc;
  sc.background = new THREE.Color(0x1c2b3a);
  sc.fog = new THREE.Fog(0x1c2b3a, 34, 70);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(new THREE.HemisphereLight(0xcfe6ff, 0x2e4a3a, 0.75));
  const dir = new THREE.DirectionalLight(0xfff0cc, 0.9); dir.position.set(-8, 18, 10); sc.add(dir);
  const cam = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 160); S.cam = cam;
  // 들판 바닥
  const gt = W.tex.grass.clone(); gt.needsUpdate = true; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(18, 18);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(42, 48), new THREE.MeshStandardMaterial({ map: gt, color: 0x9fc48a, roughness: 0.96 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(14.5, 14.8, 48), new THREE.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.3, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; sc.add(ring);
  // v9.2: 생존 들판 환경 — 소나무 숲 · 바위 · 묘비 · 등불 (플레이 반경 r 15 밖)
  try {
    const er = D._rng(4242); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler();
    const mkInst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; sc.add(im); return im; };
    const NT = 46; const trunks = mkInst(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x3a2410, roughness: 0.95, envMapIntensity: 0.25 }), NT);
    const leafA = mkInst(new THREE.ConeGeometry(1.0, 2.2, 7), new THREE.MeshStandardMaterial({ color: 0x0e5a2e, roughness: 0.95, envMapIntensity: 0.25 }), NT);
    const leafB = mkInst(new THREE.ConeGeometry(1.0, 2.2, 7), new THREE.MeshStandardMaterial({ color: 0x146a38, roughness: 0.95, envMapIntensity: 0.25 }), NT);
    let ci = 0, cb = 0;
    for (let i = 0; i < NT; i++) { const a = i / NT * Math.PI * 2 + er() * 0.22; const r = 12.6 + er() * 12; const sc0 = 0.75 + er() * 0.7; const x = Math.cos(a) * r, z = Math.sin(a) * r;
      p4.set(x, 0.7 * sc0, z); e4.set(0, er() * 6.28, 0); q4.setFromEuler(e4); s4.set(sc0, sc0, sc0); m4.compose(p4, q4, s4); trunks.setMatrixAt(i, m4);
      p4.set(x, 2.1 * sc0, z); m4.compose(p4, q4, s4); if (i % 2) leafA.setMatrixAt(ci++, m4); else leafB.setMatrixAt(cb++, m4);
      if (er() < 0.5) { p4.set(x, 2.95 * sc0, z); s4.set(sc0 * 0.72, sc0 * 0.72, sc0 * 0.72); m4.compose(p4, q4, s4); if (i % 2) leafA.setMatrixAt(ci++, m4); else leafB.setMatrixAt(cb++, m4); } }
    trunks.count = NT; leafA.count = ci; leafB.count = cb; trunks.instanceMatrix.needsUpdate = leafA.instanceMatrix.needsUpdate = leafB.instanceMatrix.needsUpdate = true;
    const NR = 26; const rocks = mkInst(new THREE.DodecahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: 0x3e4754, roughness: 0.95, envMapIntensity: 0.25 }), NR);
    for (let i = 0; i < NR; i++) { const a = er() * 6.28, r = 11.6 + er() * 10; const s0 = 0.55 + er() * 1.1; p4.set(Math.cos(a) * r, 0.25 * s0, Math.sin(a) * r); e4.set(er() * 3, er() * 6, er() * 3); q4.setFromEuler(e4); s4.set(s0, s0 * 0.75, s0); m4.compose(p4, q4, s4); rocks.setMatrixAt(i, m4); }
    rocks.instanceMatrix.needsUpdate = true;
    const NG = 16; const graves = mkInst(new THREE.BoxGeometry(0.62, 0.9, 0.24), new THREE.MeshStandardMaterial({ color: 0x2e3540, roughness: 0.95, envMapIntensity: 0.25 }), NG);
    for (let i = 0; i < NG; i++) { const a = i / NG * Math.PI * 2 + 0.4 + er() * 0.2; const r = 11.9 + er() * 4.2; p4.set(Math.cos(a) * r, 0.4, Math.sin(a) * r); e4.set((er() - 0.5) * 0.3, -a + Math.PI / 2 + (er() - 0.5) * 0.4, (er() - 0.5) * 0.3); q4.setFromEuler(e4); s4.set(1, 0.8 + er() * 0.45, 1); m4.compose(p4, q4, s4); graves.setMatrixAt(i, m4); }
    graves.instanceMatrix.needsUpdate = true;
    // 등불 기둥 + 빛무리
    const postGeo = new THREE.CylinderGeometry(0.09, 0.12, 2.1, 6); const postMat = new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.95, envMapIntensity: 0.25 });
    S.lanterns = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.15; const r = 11.8; const x = Math.cos(a) * r, z = Math.sin(a) * r; const pp = new THREE.Mesh(postGeo, postMat); pp.position.set(x, 1.05, z); sc.add(pp);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xffc56a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(x, 2.25, z); gl.scale.setScalar(2.4); sc.add(gl); S.lanterns.push(gl); }
    // 반딧불이
    S.fireflies = [];
    for (let i = 0; i < 26; i++) { const ff = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xfff2a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); const a = er() * 6.28, r = 3.5 + er() * 9; ff.position.set(Math.cos(a) * r, 1.2 + er() * 2.6, Math.sin(a) * r); ff.scale.setScalar(0.45 + er() * 0.5); ff.userData = { bx: ff.position.x, bz: ff.position.z, ph: er() * 6.28 }; sc.add(ff); S.fireflies.push(ff); }
  } catch (e) {}
  // 보물 상자 (단일 메시, 활성 시에만 표시)
  S.chestMesh = new THREE.Group();
  let cm = null; try { if (W.ASSETS.kk.chest_gold) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 0.95, center: true }); cm = o.model; S.chestMesh.add(cm); } } catch (e) {}
  if (!cm) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.6), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.6, roughness: 0.3 })); m.position.y = 0.35; S.chestMesh.add(m); }
  const chGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xffd45e, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); chGlow.position.y = 0.9; chGlow.scale.setScalar(3.2); S.chestMesh.add(chGlow);
  S.chestMesh.visible = false; sc.add(S.chestMesh);
  // 적 풀 (InstancedMesh 220) + 보스
  S.enemyCap = 220;
  S.enemyMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, envMapIntensity: 0.4 }), S.enemyCap); S.enemyMesh.frustumCulled = false; sc.add(S.enemyMesh);
  S.enemyEyes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: 0x1c2436 }), S.enemyCap); S.enemyEyes.frustumCulled = false; sc.add(S.enemyEyes);
  // 젬 (InstancedMesh 160)
  S.gemCap = 160;
  S.gemMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0x7fe8ff }), S.gemCap); S.gemMesh.frustumCulled = false; sc.add(S.gemMesh);
  // 아군 무기 비주얼
  S.auraMesh = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); S.auraMesh.rotation.x = -Math.PI / 2; S.auraMesh.position.y = 0.08; sc.add(S.auraMesh);
  S.spinOrbs = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), new THREE.MeshBasicMaterial({ color: 0xffd45e })); m.visible = false; sc.add(m); S.spinOrbs.push(m); }
  S.bossGroup = new THREE.Group(); S.bossGroup.visible = false; sc.add(S.bossGroup);
  if (W.ASSETS.skeleton) { const bm = W.cloneGltf(W.ASSETS.skeleton, { h: 2.6, center: true, shadow: false }).model; bm.traverse(o => { if (o.material && o.material.emissive) { o.material.emissive.setHex(0x661111); o.material.emissiveIntensity = 0.6; } }); S.bossGroup.add(bm); }
  S.fx = W.createFX(sc);
  // 스폰 웨이브 마커 불필요
  return sc;
}
function svAliveEnemies(){ const S = AR.sv; const out = []; for (const e of S.enemies) if (e.alive) out.push(e); return out; }
function svSpawnEnemy(x, z, opt){
  const S = AR.sv; opt = opt || {};
  const e = S.enemies.find(q => !q.alive) || (S.enemies.length < S.enemyCap ? (S.enemies.push({ alive: false }) && S.enemies[S.enemies.length - 1]) : null);
  if (!e) return null;
  e.alive = true; e.x = x; e.z = z; e.elite = !!opt.elite; e.boss = !!opt.boss;
  e.maxHp = Math.round((opt.hp != null ? opt.hp : (3 + S.stage * 0.55 + S.t * 0.018) * S.cfg.hpMul * (opt.elite ? 3 : 1)));
  e.hp = e.maxHp; e.spd = (opt.spd != null ? opt.spd : rnd(1.5, 2.3) + S.stage * 0.014) * S.cfg.spdMul; e.ph = rnd(0, 6); e.orb = rnd(0, 6); e.touchCd = 0;
  return e;
}
function svDamageEnemy(e, dmg, col){
  const S = AR.sv; e.hp -= dmg;
  if (S.fx && Math.random() < 0.45) S.fx.burst(e.x, 0.6, e.z, { color: col || 0xffffff, count: 2, speed: 1.5, up: 1.2, size: 0.2, life: 0.3 });
  if (e.hp <= 0) {
    e.alive = false; S.kills++;
    { const gd = e.boss ? 25 : e.elite ? 5 : 1 + Math.floor(S.stage / 6); S.gold = (S.gold || 0) + gd; D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + gd; if (e.boss) D.save(); }
    // 타격감: 죽음 폭발 버스트 + 주변 연쇄 넉백/팝 + 마이크로 화면 흔들림
    S.shake = Math.max(S.shake || 0, e.boss ? 0.75 : e.elite ? 0.28 : 0.1);
    if (S.fx) { S.fx.burst(e.x, 0.7, e.z, { color: col || 0xffe9a8, count: e.boss ? 26 : 7, speed: e.boss ? 3.6 : 2.4, up: 2.2, size: e.boss ? 0.36 : 0.26, life: 0.45 }); if (e.boss || e.elite) S.fx.ring(e.x, e.z, { color: col || 0xffe9a8, r0: 0.3, r1: e.boss ? 4.2 : 2.0, life: 0.38, opacity: 0.8 }); }
    for (const o of S.enemies) { if (o.alive && o !== e) { const dx = o.x - e.x, dz = o.z - e.z, dd = Math.hypot(dx, dz); if (dd < 1.9 && dd > 0.01) { const psh = (1 - dd / 1.9) * 0.9; o.x += dx / dd * psh; o.z += dz / dd * psh; } } }
    if (e.boss) { S.bossKills++; S.boss = null; S.bossGroup.visible = false; spawnChestAt(e.x, e.z, true); arcadeFloat('보스 격파! 보물 상자!', '#ffe033', true); }
    // 젬 드랍
    const n = e.boss ? 12 : e.elite ? 3 : 1;
    for (let i = 0; i < n; i++) { const g = S.gems.find(q => !q.alive) || (S.gems.length < S.gemCap ? (S.gems.push({ alive: false }) && S.gems[S.gems.length - 1]) : null); if (g) { g.alive = true; g.x = e.x + rnd(-0.4, 0.4); g.z = e.z + rnd(-0.4, 0.4); g.v = e.boss ? 5 : e.elite ? 3 : 1; g.pulled = false; } }
  }
}
function updateSurvivalAura(){ const S = AR.sv; const w = S.weapons.find(q => q.id === 'aura'); if (!w) { if (S.auraMesh) S.auraMesh.visible = false; return; } const D2 = SV_WEAPONS.aura; const r = D2.r[w.lvl - 1] * (w.evolved ? 1.45 : 1); if (S.auraMesh) { S.auraMesh.visible = true; S.auraMesh.scale.setScalar(r); S.auraMesh.material.color.setHex(w.evolved ? 0xffffff : D2.col); } }
function svDraftCards(){
  const S = AR.sv; const opts = [];
  // 진화 가능 옵션
  for (const w of S.weapons) {
    const def = SV_WEAPONS[w.id];
    if (w.lvl >= 3 && !w.evolved && (S.passives[def.evo.passive] || 0) >= 2) opts.push({ kind: 'evo', wid: w.id, title: '진화! ' + def.evo.name, desc: '「' + def.ko + '」가 진화해 강력한 힘을 얻어요!', icon: 'star' });
  }
  for (const w of S.weapons) if (w.lvl < 3) opts.push({ kind: 'wup', wid: w.id, title: SV_WEAPONS[w.id].ko + ' Lv.' + (w.lvl + 1), desc: '피해·범위 증가', icon: SV_WEAPONS[w.id].ic });
  if (S.weapons.length < S.weaponSlots) for (const id in SV_WEAPONS) if (!S.weapons.find(w => w.id === id)) opts.push({ kind: 'wnew', wid: id, title: SV_WEAPONS[id].ko + ' 습득', desc: '새 무기 +1', icon: SV_WEAPONS[id].ic });
  for (const id in SV_PASSIVES) { const lv = S.passives[id] || 0; if (lv < 3) opts.push({ kind: 'pup', pid: id, title: SV_PASSIVES[id].ko + ' Lv.' + (lv + 1), desc: SV_PASSIVES[id].desc, icon: 'passive' }); }
  const picked = [];
  while (picked.length < 3 && opts.length) { const i = (Math.random() * opts.length) | 0; picked.push(opts.splice(i, 1)[0]); }
  return picked;
}
function svApplyCard(c){
  const S = AR.sv; if (!c) return;
  if (c.kind === 'evo') { const w = S.weapons.find(q => q.id === c.wid); if (w) { w.evolved = true; w.cdT = 0; S.shake = Math.max(S.shake || 0, 0.5); arcadeFloat('진화! ' + SV_WEAPONS[w.id].evo.name, '#ffe033', true); if (S.fx) S.fx.ring(P.x, P.z, { color: 0xffe033, r0: 0.4, r1: 5.2, life: 0.5, opacity: 0.9 }); try { Sfx().jingleLevel && Sfx().jingleLevel(); } catch (e) {} } updateSurvivalAura(); }
  else if (c.kind === 'wup') { const w = S.weapons.find(q => q.id === c.wid); if (w) w.lvl = Math.min(3, w.lvl + 1); updateSurvivalAura(); }
  else if (c.kind === 'wnew') { if (S.weapons.length < S.weaponSlots) S.weapons.push({ id: c.wid, lvl: 1, evolved: false, cdT: 0.2 }); updateSurvivalAura(); }
  else if (c.kind === 'pup') { S.passives[c.pid] = Math.min(3, (S.passives[c.pid] || 0) + 1); if (c.pid === 'magnet') S.player.magnet = true; }
  S.levelups++;
  try { Sfx().cardPick && Sfx().cardPick(); } catch (e) {}
}
W.arcadeDraftPick = function(i){
  const S = AR.sv; if (!S || S.over || !S.paused || !S.draft) return null;
  const c = S.draft.cards[i]; if (!c) return null;
  svApplyCard(c); S.draft = null; S.paused = null;
  return { ok: true, picked: c.kind, wid: c.wid || null, pid: c.pid || null };
};
function spawnChestAt(x, z, jackpot){
  const S = AR.sv; if (S.chest) return;
  S.chest = { x, z, t: 14, jackpot: !!jackpot || S.nextChestJackpot, spins: 0, tim: 0 };
  S.chestMesh.visible = true; S.chestMesh.position.set(x, 0, z);
  if (S.nextChestJackpot) S.nextChestJackpot = false;
  arcadeFloat('보물 상자 등장!', '#ffe033', true);
}
W.arcadeChestSpin = function(){
  const S = AR.sv; if (!S || !S.chest) return null;
  const c = S.chest;
  const spins = c.jackpot ? 3 : (Math.random() < 0.12 ? 5 : 1);
  const rewards = []; const pool = ['coins', 'heal', 'buff', 'magnet', 'upgrade'];
  for (let i = 0; i < spins; i++) {
    const k = pool[(Math.random() * pool.length) | 0]; let label = '';
    if (k === 'coins') { const n = 40 + S.stage * 8 + Math.floor(Math.random() * 30); D.game.coins += n; D.trackDaily('coinsEarned', n); D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + 12; S.gold = (S.gold || 0) + 12; label = '코인 +' + n + ' · 생존 골드 +12'; }
    else if (k === 'heal') { S.player.hp = Math.min(S.player.maxHp, S.player.hp + 45); label = '체력 +45'; }
    else if (k === 'buff') { S.buffT = 12; S.buffMul = 1.25; label = '공격력 +25% (12초)'; }
    else if (k === 'magnet') { for (const g of S.gems) if (g.alive) g.pulled = true; label = '전체 젬 흡입!'; }
    else if (k === 'upgrade') { const w = S.weapons.filter(q => q.lvl < 3)[0]; if (w) { w.lvl++; label = SV_WEAPONS[w.id].ko + ' Lv.' + w.lvl; } else { D.game.coins += 60; label = '코인 +60'; } }
    rewards.push({ kind: k, label });
  }
  S.chests++; S.chest = null; S.chestMesh.visible = false;
  D.save();
  try { Sfx().casinoWin && Sfx().casinoWin(spins); } catch (e) {}
  S.lastChest = { spins, rewards };
  return { ok: true, spins, rewards, jackpot: spins >= 3 };
};
W.arcadeSurvivalContinue = function(choice){
  const S = AR.sv; if (!S || S.over || S.paused !== 'offer') return null;
  if (choice === 'settle') { finishSurvival(true); return { ok: true, settled: true, result: S.result }; }
  if (choice === 'regular') { S.mode = 'regular'; S.limit = 900; S.paused = null; S.offer = null; S.pendingOffer = false; arcadeFloat('15분 정규 끝판 이어가기!', '#ffe033', true); return { ok: true, mode: 'regular', limit: 900 }; }
  if (choice === 'infinite') { S.mode = 'infinite'; S.limit = 99999; S.paused = null; S.offer = null; S.pendingOffer = false; arcadeFloat('무한 모드 돌입!', '#8fd3ff', true); return { ok: true, mode: 'infinite', limit: 99999 }; }
  return null;
};
function finishSurvival(win){
  const S = AR.sv; if (S.over) return; S.over = true; S.won = !!win; S.paused = null; S.offer = null; D.save();
  const stars = win ? (S.mode === 'quick' ? (1 + (S.bossKills > 0 ? 1 : 0) + (S.player.lvl >= 5 ? 1 : 0)) : 3) : (S.player.lvl >= 4 ? 1 : 0);
  const coins = win ? Math.round(32 + S.stage * 8 + S.kills * 0.35) : Math.round(10 + S.stage * 2 + S.kills * 0.25);
  const res = D.arcadeResult('survival', { win: !!win, stage: S.stage, stars: clamp(stars, 0, 3), coins, xp: 20 + S.stage * 3, score: S.kills, maxCombo: S.levelups });
  S.result = res; AR.lastResult = res;
  try { if (win) Sfx().jingleWin && Sfx().jingleWin(); else Sfx().koCall && Sfx().koCall(); } catch (e) {}
  if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('survival', res); } catch (e) {} }
}

function svDamagePlayer(dmg){
  const S = AR.sv; const P = S.player; if (P.iframe > 0 || S.over) return;
  const arm = 1 - Math.min(0.4, (S.passives.armor || 0) * 0.1);
  const real = Math.max(1, Math.round(dmg * arm));
  P.hp -= real; P.iframe = 0.55; S.damageTaken += real; S.damageFlash = 0.35;
  try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
  if (D.game.settings.vibration && navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
  if (P.hp <= 0) {
    if ((D.game.arcade.buffTickets || 0) > 0 && !S.revived) { D.game.arcade.buffTickets--; S.revived = true; P.hp = P.maxHp; P.iframe = 1.5; arcadeFloat('부활 티켓 발동!', '#ffe033', true); for (const e of svAliveEnemies()) if (Math.hypot(e.x - P.x, e.z - P.z) < 6) svDamageEnemy(e, 999, 0xffe033); try { Sfx().spell && Sfx().spell(); } catch (e) {} D.save(); }
    else finishSurvival(false);
  }
}

function updateSurvival(dt, input){
  const S = AR.sv; if (!S || !S.cfg) return;
  const P = S.player;
  S.damageFlash = Math.max(0, S.damageFlash - dt);
  if (S.over) { updateSurvivalInstances(); if (S.fx) S.fx.update(dt); return; }
  if (S.paused) { if (S.fx) S.fx.update(dt * 0.2); updateSurvivalInstances(); updateSurvivalCamera(); return; }
  S.t += dt; AR.t += dt;
  // 시간 제한 / 이벤트 제안
  if (S.t >= S.limit && !S.pendingOffer) {
    if (S.mode === 'quick') { S.pendingOffer = true; S.paused = 'offer'; S.offer = { t: S.t, mode: S.mode }; try { Sfx().bell && Sfx().bell(); } catch (e) {} return; }
    if (S.mode === 'regular') { finishSurvival(true); return; }
  }
  // 플레이어 이동
  let ix = input.x, iz = input.z; const mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; }
  const spd = P.speed * (1 + 0.08 * (S.passives.speed || 0));
  P.moving = mag > 0.08;
  if (P.moving) { P.x += ix * spd * dt; P.z += iz * spd * dt; P.face = Math.atan2(ix, iz); const r = Math.hypot(P.x, P.z); if (r > 13.5) { P.x = P.x / r * 13.5; P.z = P.z / r * 13.5; } }
  if (P.iframe > 0) P.iframe -= dt;
  if (S.classMod && S.classMod.regen) P.hp = Math.min(P.maxHp, P.hp + S.classMod.regen * dt);
  // 젬 스트릭
  if (S.gemStreakT > 0) { S.gemStreakT -= dt; if (S.gemStreakT <= 0) S.gemStreak = 0; }
  const cdMul = (1 - Math.min(0.45, (S.passives.cooldown || 0) * 0.09)) * (S.classMod && S.classMod.cd ? S.classMod.cd : 1);
  const dmgMul = (1 + (S.passives.damage || 0) * 0.16) * (S.buffT > 0 ? (S.buffMul || 1.25) : 1) * ((S.classMod && S.classMod.dmg) || 1);
  if (S.buffT > 0) S.buffT -= dt;
  // 무기 발동
  for (const w of S.weapons) {
    const def = SV_WEAPONS[w.id]; w.cdT -= dt; if (w.cdT > 0) continue;
    const ev = w.evolved; const lvlDmg = def.dmg[w.lvl - 1] * dmgMul * (ev ? 1.6 : 1); const rng = def.r[w.lvl - 1] * (ev ? 1.35 : 1) * ((w.id === 'aura' && S.classMod && S.classMod.aura) || 1);
    if (w.id === 'aura') {
      w.cdT = def.cd[w.lvl - 1] * cdMul * (ev ? 0.8 : 1);
      for (const e of svAliveEnemies()) if (Math.hypot(e.x - P.x, e.z - P.z) < rng + 0.3) svDamageEnemy(e, lvlDmg, def.col);
      if (S.fx) S.fx.ring(P.x, P.z, { color: def.col, r0: rng * 0.4, r1: rng, life: 0.3, opacity: 0.6 });
    } else if (w.id === 'spin') {
      w.cdT = def.cd[w.lvl - 1] * cdMul; const n = w.lvl + (ev ? 2 : 0) + (S.extraProj || 0); const rr = rng * 0.55;
      for (const e of svAliveEnemies()) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < rr + 0.5 && d > rr - 0.9) svDamageEnemy(e, lvlDmg, def.col); }
    } else if (w.id === 'bolt') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const list = svAliveEnemies().filter(e => Math.hypot(e.x - P.x, e.z - P.z) < rng + 4).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, w.lvl + (ev ? 2 : 0) + (S.extraProj || 0));
      for (const e of list) { S.projectiles.push({ kind: 'bolt', x: P.x, z: P.z, tx: e.x, tz: e.z, target: e, spd: 17, dmg: lvlDmg, life: 1.4, col: def.col, splash: ev ? 2.2 : (w.lvl >= 3 ? 1.4 : 0) }); }
    } else if (w.id === 'flame') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const near = svAliveEnemies().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      const fx2 = near ? near.x : P.x, fz2 = near ? near.z : P.z;
      S.fxZones.push({ x: fx2, z: fz2, r: rng * (ev ? 1.3 : 1), dps: lvlDmg * 1.6, life: 2.4, col: def.col, tick: 0 });
      if (S.fx) S.fx.burst(fx2, 0.4, fz2, { color: def.col, count: 8, speed: 1.6, up: 1.2, size: 0.26, life: 0.4, tex: 'flame_02' });
    } else if (w.id === 'boom') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const n = 1 + (w.lvl - 1) + (ev ? 2 : 0) + (S.extraProj || 0); const dirE = svAliveEnemies().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      const baseA = dirE ? Math.atan2(dirE.x - P.x, dirE.z - P.z) : P.face;
      for (let k = 0; k < n; k++) S.projectiles.push({ kind: 'boom', x: P.x, z: P.z, ang: baseA + (k - (n - 1) / 2) * 0.5, dist: 0, maxD: rng, dmg: lvlDmg, col: def.col, life: 2.6, hitSet: [] });
    } else if (w.id === 'whip') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const list = svAliveEnemies().filter(e => { const dx = e.x - P.x, dz = e.z - P.z; const d = Math.hypot(dx, dz); if (d > rng) return false; const a = Math.atan2(dx, dz); let da = Math.abs(Math.atan2(Math.sin(a - P.face), Math.cos(a - P.face))); return da < 1.1; });
      for (const e of list) svDamageEnemy(e, lvlDmg, def.col);
      if (S.fx && list.length) { const tx = P.x + Math.sin(P.face) * rng * 0.6, tz = P.z + Math.cos(P.face) * rng * 0.6; S.fx.ring(tx, tz, { color: def.col, r0: 0.3, r1: rng * 0.8, life: 0.28, opacity: 0.7 }); }
    }
  }
  // 지속 장판
  for (let i = S.fxZones.length - 1; i >= 0; i--) {
    const z = S.fxZones[i]; z.life -= dt; z.tick -= dt;
    if (z.tick <= 0) { z.tick = 0.5; for (const e of svAliveEnemies()) if (Math.hypot(e.x - z.x, e.z - z.z) < z.r + 0.3) svDamageEnemy(e, z.dps, z.col); if (S.fx) S.fx.ring(z.x, z.z, { color: z.col, r0: z.r * 0.4, r1: z.r, life: 0.45, opacity: 0.5 }); }
    if (z.life <= 0) S.fxZones.splice(i, 1);
  }
  // 투사체
  for (let i = S.projectiles.length - 1; i >= 0; i--) {
    const p = S.projectiles[i]; p.life -= dt;
    if (p.kind === 'bolt') {
      if (p.target && p.target.alive) { p.tx = p.target.x; p.tz = p.target.z; }
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz) || 1; const step = p.spd * dt;
      if (d <= step + 0.3) {
        if (p.splash > 0) { for (const e of svAliveEnemies()) if (Math.hypot(e.x - p.tx, e.z - p.tz) < p.splash) svDamageEnemy(e, p.dmg, p.col); if (S.fx) S.fx.ring(p.tx, p.tz, { color: p.col, r0: 0.3, r1: p.splash + 0.6, life: 0.3 }); }
        else if (p.target && p.target.alive) svDamageEnemy(p.target, p.dmg, p.col);
        if (S.fx) S.fx.burst(p.tx, 0.7, p.tz, { color: p.col, count: 5, speed: 1.8, up: 1.4, size: 0.24, life: 0.35 });
        S.projectiles.splice(i, 1); continue;
      }
      p.x += dx / d * step; p.z += dz / d * step;
      if (p.life <= 0) S.projectiles.splice(i, 1);
    } else if (p.kind === 'boom') {
      p.dist += 12 * dt; const out = p.dist < p.maxD ? p.dist : Math.max(0, p.maxD * 2 - p.dist); const px2 = P.x + Math.sin(p.ang) * out, pz2 = P.z + Math.cos(p.ang) * out; p.x = px2; p.z = pz2;
      for (const e of svAliveEnemies()) { if (p.hitSet.includes(e)) continue; if (Math.hypot(e.x - px2, e.z - pz2) < 0.85) { p.hitSet.push(e); svDamageEnemy(e, p.dmg, p.col); } }
      if (p.dist >= p.maxD * 2) S.projectiles.splice(i, 1);
    }
  }
  // 적 스폰
  S.spawnT -= dt;
  if (S.spawnT <= 0) {
    S.spawnT = Math.max(0.08, 0.62 / (S.cfg.spawnMul * (1 + S.t / 110)));
    const cnt = 1 + Math.floor(Math.min(3, S.t / 60));
    for (let k = 0; k < cnt; k++) {
      const a = Math.random() * TAU, rr = rnd(15, 19.5);
      const e = svSpawnEnemy(P.x + Math.cos(a) * rr, P.z + Math.sin(a) * rr, { elite: S.cfg.gimmick === 'elite' && S.t > 30 && Math.random() < 0.07 });
      if (e) e.x = clamp(e.x, -15.5, 15.5), e.z = clamp(e.z, -15.5, 15.5);
    }
  }
  // 보스 타이머
  S.bossT -= dt;
  if (S.bossT <= 0 && !S.boss) {
    S.bossN++; S.bossT = S.mode === 'quick' ? 9999 : 120;
    const a = Math.random() * TAU; const bx = P.x + Math.cos(a) * 11, bz = P.z + Math.sin(a) * 11;
    const b = svSpawnEnemy(clamp(bx, -13, 13), clamp(bz, -13, 13), { hp: 70 + S.stage * 14 + S.bossN * 30, spd: 1.15, boss: true });
    if (b) { S.boss = b; S.bossGroup.visible = true; arcadeFloat(b.bossN ? '보스 ' + b.bossN + ' 등장!' : '중간 보스 등장!', '#ff8a7a', true); try { Sfx().roar && Sfx().roar(); } catch (e) {} }
  }
  // 적 행동
  for (const e of svAliveEnemies()) {
    let dx = P.x - e.x, dz = P.z - e.z; const d = Math.hypot(dx, dz) || 1;
    let mx = dx / d, mz = dz / d;
    if (e.boss) { /* 보스는 느리게 추격 */ }
    e.x += mx * e.spd * dt; e.z += mz * e.spd * dt;
    if (e.touchCd > 0) e.touchCd -= dt;
    if (d < (e.boss ? 1.6 : 0.75) && e.touchCd <= 0) { e.touchCd = 0.7; svDamagePlayer(e.boss ? 18 : 8); if (e.boss) { e.x -= mx * 1.0; e.z -= mz * 1.0; } }
    if (e.boss) { S.bossGroup.position.set(e.x, Math.abs(Math.sin(S.t * 2.6)) * 0.1, e.z); S.bossGroup.rotation.y = Math.atan2(P.x - e.x, P.z - e.z); }
  }
  // 보물 상자 픽업/타이머
  if (S.chest) {
    S.chest.t -= dt; S.chestMesh.position.y = Math.sin(S.t * 3) * 0.08;
    if (Math.hypot(P.x - S.chest.x, P.z - S.chest.z) < 1.1) { S.paused = 'chest'; S.chestT0 = S.t; try { Sfx().casinoSpin && Sfx().casinoSpin(); } catch (e) {} }
    else if (S.chest.t <= 0) { S.chest = null; S.chestMesh.visible = false; }
  } else { S.chestT -= dt; if (S.chestT <= 0 && S.t > 20) { S.chestT = rnd(42, 58); const a = Math.random() * TAU, r = rnd(3, 8); spawnChestAt(clamp(P.x + Math.cos(a) * r, -11, 11), clamp(P.z + Math.sin(a) * r, -11, 11), false); } }
  // 젬 마그넷
  const mr = 2.3 + (S.passives.magnet || 0) * 0.75 + (S.classMod && S.classMod.magnet ? S.classMod.magnet : 0);
  for (const g of S.gems) {
    if (!g.alive) continue; const dx = P.x - g.x, dz = P.z - g.z, d = Math.hypot(dx, dz) || 1;
    if (!g.pulled && d < mr) g.pulled = true;
    if (g.pulled) { const sp = Math.min(16, 5 + 14 / Math.max(0.4, d)); g.x += dx / d * sp * dt; g.z += dz / d * sp * dt; }
    if (d < 0.55) {
      g.alive = false; const gain = Math.ceil(g.v * (1 + 0.15 * (S.passives.growth || 0)) * ((S.classMod && S.classMod.xp) || 1)); S.player.xp += gain; S.gemsGot++; S.gemStreak++; S.gemStreakT = 1.1;
      try { Sfx().gemChime && Sfx().gemChime(Math.min(14, S.gemStreak)); } catch (e) {}
      // 레벨업
      while (S.player.xp >= S.player.xpNeed) { S.player.xp -= S.player.xpNeed; S.player.lvl++; S.player.xpNeed = 8 + S.player.lvl * 5; S.player.maxHp += 10; S.player.hp = Math.min(S.player.maxHp, S.player.hp + 12); S.draft = { cards: svDraftCards() }; S.paused = 'draft'; try { Sfx().levelup && Sfx().levelup(); } catch (e) {} break; }
    }
  }
  // 플레이어 히어로(선택한 클래스) · 리드 펫 사이드킥 · 카메라 · FX
  if (S.hero) {
    const HG = S.hero.group; HG.position.set(P.x, 0, P.z); HG.rotation.y = P.face;
    if (P.moving) S.hero.play('Running_A', 1.05); else S.hero.play('Idle', 1);
    S.hero.update(dt);
  }
  if (S.pet) {
    const sideX = P.x + Math.cos(P.face) * 0.8 + 0.85 + Math.sin(S.t * 1.2) * 0.32, sideZ = P.z - Math.sin(P.face) * 0.8 - 0.6 + Math.cos(S.t * 1.0) * 0.32;
    if (!S.petPos) S.petPos = { x: sideX, z: sideZ };
    const lx = sideX - S.petPos.x, lz = sideZ - S.petPos.z, ld = Math.hypot(lx, lz);
    if (ld > 0.02) { const k = Math.min(ld, Math.max(3.2, P.speed * 0.72) * dt); S.petPos.x += lx / ld * k; S.petPos.z += lz / ld * k; }
    const smoving = ld > 0.2; const hop = smoving ? Math.abs(Math.sin(S.t * 11)) * 0.14 : Math.abs(Math.sin(S.t * 3)) * 0.05;
    S.pet.group.position.set(S.petPos.x, hop, S.petPos.z);
    if (smoving) S.pet.group.rotation.y += Math.atan2(Math.sin(Math.atan2(lx, lz) - S.pet.group.rotation.y), Math.cos(Math.atan2(lx, lz) - S.pet.group.rotation.y)) * Math.min(1, dt * 10);
    S.pet.setState(smoving ? 'run' : 'idle'); S.pet.update(dt);
    // 사이드킥 지원 공격: 가까운 적에게 작은 마법탄
    S.petCd = (S.petCd == null ? 1.0 : S.petCd) - dt;
    if (S.petCd <= 0) {
      const near = svAliveEnemies().filter(e => Math.hypot(e.x - P.x, e.z - P.z) < 8.5).sort((a, b) => Math.hypot(a.x - S.petPos.x, a.z - S.petPos.z) - Math.hypot(b.x - S.petPos.x, b.z - S.petPos.z))[0];
      if (near) {
        S.petCd = Math.max(0.55, 1.35 - S.player.lvl * 0.05); const sdmg = 5 + S.player.lvl * 2.2 + S.stage * 0.8;
        S.projectiles.push({ kind: 'bolt', x: S.petPos.x, z: S.petPos.z, tx: near.x, tz: near.z, target: near, spd: 15, dmg: sdmg, life: 1.4, col: (ELEM_COL[D.PETS[S.petKey || 'dog'].elem] || 0xffd45e), splash: 0 });
        S.pet.setState('attack', { restart: true }); if (S.fx) S.fx.burst(S.petPos.x, 0.7, S.petPos.z, { color: ELEM_COL[D.PETS[S.petKey || 'dog'].elem] || 0xffd45e, count: 4, speed: 1.4, up: 1.2, size: 0.18, life: 0.3 });
      } else S.petCd = 0.35;
    }
  }
  if (S.auraMesh) S.auraMesh.position.set(P.x, 0.08, P.z);
  updateSurvivalCamera();
  if (S.fx) S.fx.update(dt);
  updateSurvivalInstances();
}
function updateSurvivalCamera(){
  const S = AR.sv; const P = S.player; const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  S.cam.fov = portrait ? 56 : 48; S.cam.aspect = asp; S.cam.updateProjectionMatrix();
  const dist = portrait ? 21 : 17.5;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - 0.04);
  const shk = S.shake || 0; const sx = (Math.random() - 0.5) * shk * 1.4, sy = (Math.random() - 0.5) * shk * 1.0;
  S.cam.position.x = lerp(S.cam.position.x, P.x, 0.12) + sx; S.cam.position.y = dist + sy; S.cam.position.z = lerp(S.cam.position.z, P.z + dist * 0.46, 0.12) + sx * 0.5;
  S.cam.lookAt(P.x + sx * 0.4, 0, P.z);
}
function updateSurvivalInstances(){
  const S = AR.sv; if (!S.enemyMesh) return; const t = S.t;
  if (S.fireflies) for (let i = 0; i < S.fireflies.length; i++) { const ff = S.fireflies[i]; const u = ff.userData; ff.position.x = u.bx + Math.sin(t * 0.5 + u.ph) * 1.4; ff.position.z = u.bz + Math.cos(t * 0.4 + u.ph * 1.3) * 1.4; ff.position.y = 1.4 + Math.sin(t * 0.9 + u.ph) * 0.5; ff.material.opacity = 0.32 + 0.3 * Math.sin(t * 2.1 + u.ph); }
  if (S.lanterns) for (let i = 0; i < S.lanterns.length; i++) S.lanterns[i].material.opacity = 0.5 + 0.16 * Math.sin(t * 4 + i * 1.3);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < S.enemyCap; i++) {
    const e = S.enemies[i];
    if (!e || !e.alive) { p4.set(0, -60, 0); q4.identity(); m4.compose(p4, q4, s4); S.enemyMesh.setMatrixAt(i, m4); S.enemyEyes.setMatrixAt(i, m4); continue; }
    const sc = e.boss ? 2.3 : e.elite ? 1.4 : 1; const hop = Math.abs(Math.sin(t * 7 + e.ph)) * 0.14;
    p4.set(e.x, 0.34 * sc + hop, e.z); e4.set((e.x - S.player.x) * 0.02, 0, Math.sin(t * 7 + e.ph) * 0.12); q4.setFromEuler(e4); s4.set(sc, sc, sc); m4.compose(p4, q4, s4); S.enemyMesh.setMatrixAt(i, m4);
    col.setHex(e.boss ? 0xf2457e : e.elite ? 0xf0782a : 0x5a48b8); try { S.enemyMesh.setColorAt(i, col); } catch (er) {}
    p4.set(e.x, 0.42 * sc + hop, e.z + 0.3 * sc); e4.set(0, 0, 0); q4.setFromEuler(e4); s4.set(sc, sc, sc); m4.compose(p4, q4, s4); S.enemyEyes.setMatrixAt(i, m4);
  }
  s4.set(1, 1, 1); S.enemyMesh.instanceMatrix.needsUpdate = true; if (S.enemyMesh.instanceColor) S.enemyMesh.instanceColor.needsUpdate = true; S.enemyEyes.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < S.gemCap; i++) {
    const g = S.gems[i];
    if (!g || !g.alive) { p4.set(0, -60, 0); q4.identity(); m4.compose(p4, q4, s4); S.gemMesh.setMatrixAt(i, m4); continue; }
    p4.set(g.x, 0.45 + Math.sin(t * 5 + i) * 0.1, g.z); e4.set(0, t * 3 + i, 0.5); q4.setFromEuler(e4); m4.compose(p4, q4, s4); S.gemMesh.setMatrixAt(i, m4);
  }
  S.gemMesh.instanceMatrix.needsUpdate = true;
}

/* ================================================================ 디스패치 · 상태 */
W.updateArcade = function(dt, input){
  if (!AR.active) return;
  if (AR.active === 'rush') updateRush(dt, input || { x: 0, z: 0 });
  else if (AR.active === 'petdoku') updatePetdoku(dt);
  else if (AR.active === 'survival') updateSurvival(dt, input || { x: 0, z: 0 });
  AR.floats.forEach(f => f.t += dt); for (let i = AR.floats.length - 1; i >= 0; i--) if (AR.floats[i].t > 1.8) AR.floats.splice(i, 1);
  if (AR.active === 'rush' && AR.rush.scene) W.renderer.render(AR.rush.scene, AR.rush.cam);
  else if (AR.active === 'survival' && AR.sv.scene) W.renderer.render(AR.sv.scene, AR.sv.cam);
};
W.arcadeHud = function(){
  const out = { active: AR.active, floats: AR.floats.map(f => ({ text: f.text, color: f.color, big: f.big, t: +f.t.toFixed(2) })) };
  if (AR.active === 'rush' && AR.rush.cfg) {
    const R = AR.rush; out.rush = { squad: R.squadN, bestSquad: R.bestSquad, traveled: Math.round(R.traveled), length: R.cfg.length, progress: +clamp(R.traveled / R.cfg.length, 0, 1).toFixed(3), score: R.score, kills: R.kills, over: R.over, won: R.won, stage: R.stage, boss: R.boss ? { hp: R.boss.hp, maxHp: R.boss.maxHp } : null, bossSpawned: R.bossSpawned, gates: R.gates.length, enemies: R.enemies.filter(e => e.alive).length, leaderKey: R.leaderKey || null };
  } else if (AR.active === 'petdoku' && AR.pd) {
    const p = AR.pd; out.petdoku = { stage: p.stage, n: p.n, grid: p.grid.slice(), regions: p.regions, mistakes: p.mistakes, hints: p.hints, time: +p.time.toFixed(1), done: p.done, won: p.won, stars: p.stars, par: p.par, solution: p.solution, lastReason: p.lastReason, cell: p.cell };
  } else if (AR.active === 'survival' && AR.sv.cfg) {
    const S = AR.sv; const P = S.player;
    out.survival = { t: +S.t.toFixed(1), limit: S.limit, mode: S.mode, stage: S.stage, hp: Math.max(0, Math.round(P.hp)), maxHp: Math.round(P.maxHp), lvl: P.lvl, xp: P.xp, xpNeed: P.xpNeed, kills: S.kills, levelups: S.levelups, gems: S.gemsGot, gemStreak: S.gemStreak, flat: true,
      weapons: S.weapons.map(w => ({ id: w.id, lvl: w.lvl, evolved: !!w.evolved, ko: w.evolved ? SV_WEAPONS[w.id].evo.name : SV_WEAPONS[w.id].ko })), passives: Object.assign({}, S.passives),
      paused: S.paused, draft: S.draft ? S.draft.cards : null, chest: S.chest ? { x: +S.chest.x.toFixed(1), z: +S.chest.z.toFixed(1), t: +S.chest.t.toFixed(1), jackpot: S.chest.jackpot } : null, lastChest: S.lastChest || null,
      offer: S.offer, boss: S.boss ? { hp: S.boss.hp, maxHp: S.boss.maxHp } : null, bossKills: S.bossKills, revived: S.revived, over: S.over, won: S.won, damageFlash: +S.damageFlash.toFixed(2),
      enemiesAlive: S.enemies.filter(e => e.alive).length, projectiles: S.projectiles.length, zones: S.fxZones.length, chestsOpened: S.chests, enemyCap: S.enemyCap, gemCap: S.gemCap, enemyInstances: S.enemyMesh ? S.enemyMesh.count : 0 };
  }
  return out;
};
W.arcadeState = function(){
  return {
    active: AR.active, stage: AR.stage, mode: AR.mode, t: +AR.t.toFixed(2), paused: AR.paused, lastResult: AR.lastResult,
    hot: D.arcadeHotInfo(), master: { lv: D.game.arcade.master.lv, xp: D.game.arcade.master.xp, need: D.arcadeMasterNeed(D.game.arcade.master.lv), bonus: +D.arcadeMasterBonus().toFixed(2) },
    hud: W.arcadeHud(), rush: AR.active === 'rush' && AR.rush.cfg ? { squadN: AR.rush.squadN, bestSquad: AR.rush.bestSquad, traveled: AR.rush.traveled, length: AR.rush.cfg.length, gates: AR.rush.gates.map(g => ({ z: +g.z.toFixed(1), a: g.a, b: g.b, x1: g.x1, x2: g.x2, passed: g.passed })), bulletsAlive: AR.rush.bullets.filter(b => b.alive).length, enemiesAlive: AR.rush.enemies.filter(e => e.alive).length, over: AR.rush.over, won: AR.rush.won, result: AR.rush.result, cam: AR.rush.cam.position.toArray().map(v => +v.toFixed(2)), instanced: { squad: AR.rush.squadMesh ? AR.rush.squadMesh.count : 0, enemies: AR.rush.enemyMesh ? AR.rush.enemyMesh.count : 0, bullets: AR.rush.bulletMesh ? AR.rush.bulletMesh.count : 0 } } : null,
    petdoku: AR.pd ? { stage: AR.pd.stage, n: AR.pd.n, grid: AR.pd.grid.slice(), solution: AR.pd.solution, regions: AR.pd.regions, mistakes: AR.pd.mistakes, hints: AR.pd.hints, done: AR.pd.done, won: AR.pd.won, stars: AR.pd.stars, result: AR.pd.result } : null,
    survival: AR.sv.cfg ? { gold: AR.sv.gold || 0, goldTotal: D.game.arcade.survivalGold || 0, upgrades: Object.assign({}, D.game.arcade.svUpgrades || {}), extraProj: AR.sv.extraProj || 0, heroCls: AR.sv.heroCls, sidekick: AR.sv.petKey, classMod: AR.sv.classMod ? AR.sv.classMod.label : '', hasHero: !!AR.sv.hero, sidekickCd: AR.sv.petCd != null ? +AR.sv.petCd.toFixed(2) : null, stage: AR.sv.stage, mode: AR.sv.mode, limit: AR.sv.limit, t: +AR.sv.t.toFixed(1), paused: AR.sv.paused, lvl: AR.sv.player.lvl, hp: Math.round(AR.sv.player.hp), weapons: AR.sv.weapons.map(w => ({ id: w.id, lvl: w.lvl, evolved: !!w.evolved })), passives: Object.assign({}, AR.sv.passives), kills: AR.sv.kills, gems: AR.sv.gemsGot, levelups: AR.sv.levelups, draft: AR.sv.draft ? AR.sv.draft.cards : null, chest: AR.sv.chest, lastChest: AR.sv.lastChest || null, offer: AR.sv.offer, boss: AR.sv.boss ? { hp: AR.sv.boss.hp, maxHp: AR.sv.boss.maxHp } : null, bossKills: AR.sv.bossKills, over: AR.sv.over, won: AR.sv.won, result: AR.sv.result, instances: { enemies: AR.sv.enemyMesh ? AR.sv.enemyMesh.count : 0, gems: AR.sv.gemMesh ? AR.sv.gemMesh.count : 0 } } : null
  };
};


/* 테스트/검증용 디버그 훅 */
W.arcadeDebug = {
  svLevelUp(){ const S = AR.sv; if (!S || S.paused || S.over) return null; S.player.lvl++; S.player.xpNeed = 8 + S.player.lvl * 5; S.draft = { cards: svDraftCards() }; S.paused = 'draft'; return { lvl: S.player.lvl, cards: S.draft.cards }; },
  svSpawnChest(){ const S = AR.sv; if (!S || S.over) return null; spawnChestAt(S.player.x + 0.4, S.player.z + 0.4, true); return { x: S.chest.x, z: S.chest.z, jackpot: S.chest.jackpot }; },
  svSetT(t){ const S = AR.sv; if (S) S.t = t; return S.t; },
  svGod(on){ const S = AR.sv; if (S) S.player.god = !!on; return !!on; },
  svKills(){ const S = AR.sv; if (!S) return 0; let n = 0; for (const e of S.enemies) if (e.alive) { svDamageEnemy(e, 99999, 0xffffff); n++; } return n; },
  svAddGems(n){ const S = AR.sv; if (!S) return 0; for (let i = 0; i < n; i++) { const g = S.gems.find(q => !q.alive) || (S.gems.length < S.gemCap ? (S.gems.push({ alive: false }) && S.gems[S.gems.length - 1]) : null); if (g) { g.alive = true; g.x = S.player.x + rnd(-1.5, 1.5); g.z = S.player.z + rnd(-1.5, 1.5); g.v = 1; g.pulled = false; } } return S.gems.length; },
  rushGod(on){ const R = AR.rush; if (R) R.god = !!on; return !!on; },
  rushTravel(frac){ const R = AR.rush; if (!R || !R.cfg) return 0; R.traveled = R.cfg.length * frac; return R.traveled; }
};

})(window.CPL);