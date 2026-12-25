/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.1 — 멀티룸 Delaunay+MST 전설 펫 던전 (InstancedMesh) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const W = D.W;
const clamp = D.clamp, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const distSeg = (px, pz, x1, z1, x2, z2) => { const dx = x2 - x1, dz = z2 - z1; const l2 = dx * dx + dz * dz; let t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0; t = clamp(t, 0, 1); return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)); };

/* ---------------- Delaunay (Bowyer-Watson) + Kruskal MST ---------------- */
function delaunay(pts){
  const P = pts.map((q, i) => ({ x: q.x, y: q.z, i }));
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  P.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
  const dmax = Math.max(maxX - minX, maxY - minY) * 20 || 100; const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
  const S1 = { x: midX - dmax, y: midY - dmax, i: -1 }, S2 = { x: midX + dmax, y: midY - dmax, i: -2 }, S3 = { x: midX, y: midY + dmax, i: -3 };
  const circ = (a, b, c) => {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-9) return null;
    const ux = ((a.x * a.x + a.y * a.y) * (b.y - c.y) + (b.x * b.x + b.y * b.y) * (c.y - a.y) + (c.x * c.x + c.y * c.y) * (a.y - b.y)) / d;
    const uy = ((a.x * a.x + a.y * a.y) * (c.x - b.x) + (b.x * b.x + b.y * b.y) * (a.x - c.x) + (c.x * c.x + c.y * c.y) * (b.x - a.x)) / d;
    return { x: ux, y: uy, r2: (a.x - ux) ** 2 + (a.y - uy) ** 2 };
  };
  let tris = [{ a: S1, b: S2, c: S3, cc: circ(S1, S2, S3) }];
  for (const p of P) {
    const bad = [], keep = [];
    for (const t of tris) { const c = t.cc; if (c && (p.x - c.x) ** 2 + (p.y - c.y) ** 2 < c.r2) bad.push(t); else keep.push(t); }
    const edges = [];
    for (const t of bad) { [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach(e => { const k = [e[0].i, e[1].i].sort((q, w) => q - w).join('_'); const ex = edges.find(q => q.k === k); if (ex) ex.n++; else edges.push({ k, a: e[0], b: e[1], n: 1 }); }); }
    tris = keep;
    for (const e of edges) if (e.n === 1) { const cc = circ(e.a, e.b, p); if (cc) tris.push({ a: e.a, b: e.b, c: p, cc }); }
  }
  const set = {};
  tris.forEach(t => { const ids = [t.a.i, t.b.i, t.c.i]; if (ids.some(i => i < 0)) return; for (let k = 0; k < 3; k++) { const a = Math.min(ids[k], ids[(k + 1) % 3]), b = Math.max(ids[k], ids[(k + 1) % 3]); set[a + '_' + b] = [a, b]; } });
  return Object.values(set);
}
function generateDungeon(seed){
  const rng = D._rng(seed); const count = 8;
  // 결정적 방 배치: 입구(남쪽) → 보스(북쪽) + 무작위 6개 (최소 간격)
  const pts = [{ x: 0, z: 30 }];
  let guard = 0;
  while (pts.length < count - 1 && guard++ < 800) {
    const x = (rng() * 2 - 1) * 30, z = -18 + rng() * 38;
    if (pts.some(q => Math.hypot(q.x - x, q.z - z) < 8.2)) continue;
    pts.push({ x, z });
  }
  while (pts.length < count - 1) pts.push({ x: (pts.length * 9 - 30), z: 4 });
  pts.push({ x: 0, z: -28 }); // 보스 방
  const edges = delaunay(pts);
  // Kruskal MST
  const sorted = edges.map(e => ({ a: e[0], b: e[1], w: Math.hypot(pts[e[0]].x - pts[e[1]].x, pts[e[0]].z - pts[e[1]].z) })).sort((p, q) => p.w - q.w);
  const par = pts.map((_, i) => i); const find = (i) => par[i] === i ? i : (par[i] = find(par[i]));
  const mst = [], loops = [];
  for (const e of sorted) { const ra = find(e.a), rb = find(e.b); if (ra !== rb) { par[ra] = rb; mst.push(e); } else loops.push(e); }
  // 루프 회랑 1~2개 (짧은 것)
  const extra = loops.filter(e => e.w < 26).slice(0, 2);
  const all = mst.concat(extra);
  // 방 타입: 입구(최남) / 보스(최북) / 나머지 결정적
  const types = pts.map((p, i) => i === 0 ? 'entry' : i === count - 1 ? 'boss' : null);
  const rest = pts.map((p, i) => i).filter(i => types[i] == null);
  const order = rest.slice().sort((a, b) => pts[a].x - pts[b].x || pts[a].z - pts[b].z);
  const assign = ['hall', 'shrine', 'treasure', 'hall', 'treasure', 'hall'];
  order.forEach((idx, k) => { types[idx] = assign[k % assign.length]; });
  const radii = types.map(t2 => t2 === 'entry' ? 4.4 : t2 === 'boss' ? 6.4 : t2 === 'shrine' ? 5.2 : t2 === 'treasure' ? 4.3 : 5.0);
  const rooms = pts.map((p, i) => ({ id: i, type: types[i], ko: D.DUNGEON.biomes[types[i]].ko, x: p.x, z: p.z, r: radii[i], visited: false, cleared: false }));
  return { rooms, edges: all.map(e => ({ a: e.a, b: e.b })), mstCount: mst.length, loopCount: extra.length };
}

const G = W.dungeon = {
  scene: null, cam: null, fx: null, t: 0, state: 'idle',
  player: { x: 0, z: 30, hp: 100, maxHp: 100, facing: Math.PI, speed: 0, vx: 0, vz: 0, atkCd: 0 },
  rooms: [], edges: [], roomNow: 0, layoutSeed: 9101,
  boss: null, chests: [], torches: [], runRewards: null, bossResult: null, teleRing: null, hitFx: 0, atkFxT: 0
};

G.roomAt = function(x, z){
  for (const r of G.rooms) if (Math.hypot(x - r.x, z - r.z) < r.r + 0.35) return r;
  return null;
};
G.canWalk = function(x, z){
  for (const r of G.rooms) if (Math.hypot(x - r.x, z - r.z) < r.r - 0.35) return true;
  for (const e of G.edges) { const a = G.rooms[e.a], b = G.rooms[e.b]; if (distSeg(x, z, a.x, a.z, b.x, b.z) < 1.25) return true; }
  return false;
};

W.buildDungeonScene = function(){
  if (G.scene) return G.scene;
  const layout = generateDungeon(G.layoutSeed);
  G.rooms = layout.rooms; G.edges = layout.edges; G.layoutMeta = { mstCount: layout.mstCount, loopCount: layout.loopCount };
  const sc = new THREE.Scene(); G.scene = sc;
  sc.background = new THREE.Color(0x160f2b);
  sc.fog = new THREE.Fog(0x1a1233, 14, 52);
  if (W.envTex) sc.environment = W.envTex;
  const hemi = new THREE.HemisphereLight(0x9a8ce0, 0x2a2140, 0.5); sc.add(hemi);
  const amb = new THREE.AmbientLight(0x6a5aa8, 0.3); sc.add(amb);
  const pl = new THREE.PointLight(0xffd9a0, 1.25, 16, 2); sc.add(pl); G.playerLight = pl;
  const cam = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 140); G.cam = cam;

  /* 바닥 베이스 (심연) */
  const abyss = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: 0x120c24 })); abyss.rotation.x = -Math.PI / 2; abyss.position.y = -0.6; sc.add(abyss);
  /* 방 바닥 (원형, 타입별 색) + 룬 링 */
  G.rooms.forEach(r => {
    const col = new THREE.Color(D.DUNGEON.biomes[r.type].color).multiplyScalar(0.52);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(r.r, 30), new THREE.MeshStandardMaterial({ color: col, roughness: 0.86, envMapIntensity: 0.3 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(r.x, 0.02, r.z); fl.receiveShadow = true; sc.add(fl);
    const rl = new THREE.Mesh(new THREE.RingGeometry(r.r * 0.55, r.r * 0.62, 36), new THREE.MeshBasicMaterial({ color: r.type === 'boss' ? 0xff5a5a : 0x9a8cff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    rl.rotation.x = -Math.PI / 2; rl.position.set(r.x, 0.05, r.z); sc.add(rl);
  });
  /* 복도 바닥 리본 */
  const corMat = new THREE.MeshStandardMaterial({ color: 0x5a5478, roughness: 0.9, envMapIntensity: 0.25 });
  G.edges.forEach(e => {
    const a = G.rooms[e.a], b = G.rooms[e.b]; const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.5), corMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dz, dx); m.position.set((a.x + b.x) / 2, 0.03, (a.z + b.z) / 2); m.receiveShadow = true; sc.add(m);
  });

  /* 벽 InstancedMesh: 방 둘레 (복도 입구 갭 제외) + 복도 양옆 */
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a4470, roughness: 0.88, envMapIntensity: 0.35, flatShading: true });
  const wallGeo = new THREE.BoxGeometry(1.9, 4.2, 0.8);
  const wallList = [];
  G.rooms.forEach(r => {
    const gaps = [];
    G.edges.forEach(e => { if (e.a !== r.id && e.b !== r.id) return; const o = G.rooms[e.a === r.id ? e.b : e.a]; gaps.push({ a: Math.atan2(o.x - r.x, o.z - r.z), w: Math.asin(clamp(1.55 / r.r, 0.05, 0.9)) }); });
    const n = Math.round(r.r * 4.4);
    for (let k = 0; k < n; k++) {
      const ang = k / n * TAU; let inGap = false;
      for (const g of gaps) { let d = Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))); if (d < g.w) { inGap = true; break; } }
      if (inGap) continue;
      const rr = r.r + 0.25; wallList.push({ x: r.x + Math.sin(ang) * rr, z: r.z + Math.cos(ang) * rr, ry: ang, y: 2.1, h: 1 });
    }
  });
  G.edges.forEach(e => {
    const a = G.rooms[e.a], b = G.rooms[e.b]; const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); const nx = -dz / len, nz = dx / len; const ang = Math.atan2(dx, dz);
    const steps = Math.max(2, Math.floor(len / 2.0));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps; const px = a.x + dx * t, pz = a.z + dz * t;
      if (G.rooms.some(r => Math.hypot(px - r.x, pz - r.z) < r.r - 0.4)) continue;
      for (const s of [-1, 1]) wallList.push({ x: px + nx * s * 1.68, z: pz + nz * s * 1.68, ry: ang, y: 2.1, h: 1 });
    }
  });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, wallList.length);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler();
  wallList.forEach((w, i) => { p4.set(w.x, w.y, w.z); e4.set(0, w.ry, 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4); walls.setMatrixAt(i, m4); });
  walls.castShadow = true; walls.receiveShadow = true; walls.instanceMatrix.needsUpdate = true; sc.add(walls); G.walls = walls;

  /* 기둥 InstancedMesh (회랑·보스 방) + 횃불 불꽃 */
  const pillarList = [];
  G.rooms.forEach(r => {
    if (r.type === 'hall' || r.type === 'boss') { const n = r.type === 'boss' ? 6 : 4; for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.4; pillarList.push({ x: r.x + Math.cos(a) * r.r * 0.58, z: r.z + Math.sin(a) * r.r * 0.58, h: 4.0 }); } }
    if (r.type === 'shrine') { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4; pillarList.push({ x: r.x + Math.cos(a) * r.r * 0.5, z: r.z + Math.sin(a) * r.r * 0.5, h: 3.2 }); } }
  });
  const pilGeo = new THREE.CylinderGeometry(0.34, 0.42, 1, 8); pilGeo.translate(0, 0.5, 0);
  const pillars = new THREE.InstancedMesh(pilGeo, new THREE.MeshStandardMaterial({ color: 0x7a72a8, roughness: 0.82 }), pillarList.length);
  pillarList.forEach((p2, i) => { p4.set(p2.x, 0, p2.z); e4.set(0, i * 1.3, 0); q4.setFromEuler(e4); s4.set(1, p2.h, 1); m4.compose(p4, q4, s4); pillars.setMatrixAt(i, m4); });
  pillars.castShadow = true; pillars.instanceMatrix.needsUpdate = true; sc.add(pillars);
  /* 횃불: 방마다 벽 쪽 발광 스프라이트 + 기둥 불꽃 (InstancedMesh 횃불 받침) */
  const torchList = [];
  G.rooms.forEach(r => { const n = r.type === 'boss' ? 4 : 2; for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.8 + r.id; torchList.push({ x: r.x + Math.cos(a) * (r.r - 0.7), z: r.z + Math.sin(a) * (r.r - 0.7) }); } });
  const flameTex = W.ASSETS.vfx.flame_02 || W.ASSETS.vfx.light_01;
  torchList.forEach(pt => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffb060, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(pt.x, 1.55, pt.z); sp.scale.setScalar(0.95); sc.add(sp);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || flameTex, color: 0xffc27a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(pt.x, 1.55, pt.z); glow.scale.setScalar(3.2); sc.add(glow);
    G.torches.push({ sp, glow, ph: Math.random() * 6 });
  });

  /* 방별 장식: 입구 아치 · 제단 · 보물 상자 · 보스 문 */
  const entry = G.rooms[0]; const bossRoom = G.rooms[G.rooms.length - 1];
  if (W.ASSETS.arch) { const a = W.cloneGltf(W.ASSETS.arch, { h: 4.8, center: true }); a.model.position.set(entry.x, 0, entry.z + entry.r - 0.9); sc.add(a.model); }
  (G.chests = []);
  G.rooms.forEach(r => {
    if (r.type === 'shrine') {
      const alt = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x9a92c8, roughness: 0.6 })); alt.position.set(r.x, 0.3, r.z); sc.add(alt);
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffc04a, emissiveIntensity: 1.0, roughness: 0.2 })); cr.position.set(r.x, 1.6, r.z); sc.add(cr); r.crystal = cr;
    }
    if (r.type === 'treasure') {
      for (let k = 0; k < 2; k++) {
        const cx = r.x + (k ? 1.3 : -1.3), cz = r.z + (k ? -0.8 : 0.9);
        let m = null;
        try { if (W.ASSETS.kk.chest_gold) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 0.95, ry: k * 1.2, center: true }); o.model.position.set(cx, 0, cz); sc.add(o.model); m = o.model; } } catch (e) {}
        if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.6, roughness: 0.3 })); m.position.set(cx, 0.3, cz); sc.add(m); }
        G.chests.push({ x: cx, z: cz, opened: false, mesh: m, room: r.id });
      }
    }
  });
  /* 보스 문 + 수호자 */
  const bossGate = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x3a2a5e, roughness: 0.8, emissive: 0x4a1a6a, emissiveIntensity: 0.5 }));
  bossGate.position.set(bossRoom.x, 2.2, bossRoom.z - bossRoom.r - 0.3); sc.add(bossGate);
  /* 텔레그래프 링 (보스 내려찍기) */
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.0, 36), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ring.visible = false; sc.add(ring); G.teleRing = ring;

  // 플레이어 모험가 모델 (클래스별)
  if (G.hero) { try { sc.remove(G.hero.group); } catch (e) {} G.hero = null; }
  G.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null;
  if (G.hero) { sc.add(G.hero.group); }
  G.fx = W.createFX(sc);
  return sc;
};

/* 보스 수호자 생성 (KayKit skeleton_axe) */
function makeBoss(){
  const room = G.rooms[G.rooms.length - 1];
  let group = new THREE.Group(), model = null, mixer = null, mats = [];
  const gl = W.ASSETS.skeleton;
  if (gl) {
    const o = W.cloneGltf(gl, { h: 2.7, center: true, shadow: true });
    model = o.model; group.add(model);
    model.traverse(m => { if (m.isMesh) { mats.push(m.material); } });
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.9), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.8 })); m.position.y = 1.1; group.add(m); model = m;
  }
  group.position.set(room.x, 0, room.z - 1.2);
  G.scene.add(group);
  return { group, model, x: room.x, z: room.z - 1.2, homeX: room.x, homeZ: room.z - 1.2, hp: D.DUNGEON.bossHp, maxHp: D.DUNGEON.bossHp, state: 'sleep', t: 0, tele: null, flashT: 0, alive: true, hitCd: 0, mats, range: 2.4, spd: 2.0 };
}

W.enterDungeon = function(){
  W.buildDungeonScene();
  const G2 = G; const entry = G2.rooms[0];
  G2.state = 'play'; G2.t = 0; G2.runRewards = { coins: 0, chests: 0 }; G2.bossResult = null; G2.hitFx = 0;
  G2.player.x = entry.x; G2.player.z = entry.z + 0.6; G2.player.hp = G2.player.maxHp; G2.player.facing = Math.PI; G2.player.vx = 0; G2.player.vz = 0; G2.player.atkCd = 0;
  G2.roomNow = 0; G2.rooms.forEach(r => r.visited = r.id === 0);
  G2.chests.forEach(c => { c.opened = false; });
  // 보스 재생성
  if (G2.boss && G2.boss.group) { try { G2.scene.remove(G2.boss.group); } catch (e) {} }
  G2.boss = makeBoss();
  G2.cam.position.set(entry.x, 9.2, entry.z + 8.0);
  G2.strike = { combo: 0 }; G2.lastStrike = ''; G2.skillCd = 0; G2.dodgeCd = 0; G2.heroReactT = 0; G2.heroSquash = 0;
  if (G2.hero) { try { G2.scene.remove(G2.hero.group); } catch (e) {} }
  G2.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null;
  if (G2.hero) { G2.scene.add(G2.hero.group); G2.hero.group.position.set(G2.player.x, 0, G2.player.z); }
  try { window.GameAudio && window.GameAudio.setMood && window.GameAudio.setMood('dungeon'); window.GameAudio && window.GameAudio.door && window.GameAudio.door(); } catch (e) {}
  return { ok: true, rooms: G2.rooms.length, entry: { x: entry.x, z: entry.z } };
};
W.exitDungeon = function(){
  if (G.state !== 'play' && G.state !== 'clear') return;
  G.state = 'idle';
  try { window.GameAudio && window.GameAudio.setMood && window.GameAudio.setMood('day'); } catch (e) {}
};

W.dungeonHitBoss = function(dmg){
  const B = G.boss; if (!B || !B.alive) return null;
  B.hp = Math.max(0, B.hp - dmg); B.flashT = 0.16;
  B.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1; } });
  addFloatD('-'+dmg, B.x, 2.9, B.z, '#ffe033', true);
  if (G.fx) { G.fx.burst(B.x, 1.6, B.z, { color: 0xffd45e, count: 14, speed: 3.2, up: 2.6, size: 0.32, life: 0.6, tex: 'star_01' }); }
  try { window.GameAudio && window.GameAudio.clash && window.GameAudio.clash({ heavy: true, vol: 0.85 }); } catch (e) {}
  if (B.hp <= 0) {
    B.alive = false; B.state = 'dead'; B.t = 0;
    G.state = 'clear';
    const res = D.dungeonBossReward(); G.bossResult = res;
    if (G.fx) { for (let i = 0; i < 5; i++) G.fx.burst(B.x + rand2(-2, 2), 1.2 + Math.random(), B.z + rand2(-2, 2), { color: [0xffd45e, 0xb08cff, 0x8fd3ff][i % 3], count: 20, speed: 3.4, up: 3.6, size: 0.36, life: 1.0, tex: 'star_01' }); }
    try { window.GameAudio && window.GameAudio.victory && window.GameAudio.victory(); } catch (e) {}
    // 필드 희귀/신화 야생 스폰 해금
    try { W.spawnWildPets && W.spawnWildPets(); } catch (e) {}
    if (typeof W.onDungeonClear === 'function') { try { W.onDungeonClear(res); } catch (e) {} }
    return res;
  }
  return null;
};
function rand2(a, b){ return a + Math.random() * (b - a); }
function addFloatD(text, x, y, z, color, big){ if (G.fx) G.fx.ring(x, z, { color: 0xffe08a, r0: 0.2, r1: 1.2, life: 0.35 }); G.lastFloat = { text, t: 0 }; }

/* v9.2: 던전 수동 액션 (공격! · 기술! · 회피!) */
W.dungeonForceAttack = function(){
  const G2 = G; if (!G2 || G2.state !== 'play') return { ok: false };
  const p = G2.player; const B = G2.boss; if (!B || !B.alive || B.state === 'sleep') return { ok: false, reason: 'noboss' };
  const st2 = W.heroDungeonStrike && W.heroDungeonStrike(p.x, p.z, B.x, B.z, G2.strike || (G2.strike = { combo: 0 }));
  if (!st2) { if (G2.hero) G2.hero.attack(); p.atkCd = 0.2; return { ok: true, hit: false }; }
  p.atkCd = st2.cd; G2.atkFxT = 0.2; G2.lastStrike = st2.text || ''; if (G2.hero && G2.hero.attack) G2.hero.attack();
  W.dungeonHitBoss(st2.dmg); G2.heroSquash = 0.5; G2.heroReactT = 0.3;
  if (D.UI && D.UI.emoteAt) D.UI.emoteAt(['exclamation', 'star', 'faceHappy'][(G2.strike.combo || 0) % 3], p.x, 1.9, p.z, G2.cam, 1.1);
  try { window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(1); } catch (e) {}
  try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(14); } catch (e) {}
  const xp = D.addHeroXp ? D.addHeroXp(2) : null; if (xp && xp.ups && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl, 'good');
  return { ok: true, hit: true, dmg: st2.dmg, text: st2.text || '' };
};
W.dungeonForceSkill = function(){
  const G2 = G; if (!G2 || G2.state !== 'play') return { ok: false };
  if ((G2.skillCd || 0) > 0) return { ok: false, reason: 'cd', cd: +G2.skillCd.toFixed(2) };
  const p = G2.player; const B = G2.boss; const g = W.heroGear(); G2.skillCd = 6.0;
  if (G2.hero) { G2.hero.attack(); G2.hero._atkT = 0.55; }
  G2.heroSquash = 0.7; G2.heroReactT = 0.5; G2.heroReactKind = 'victory';
  const col = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff;
  if (G2.fx) {
    G2.fx.ring(p.x, p.z, { color: col, r0: 0.4, r1: g.cls === 'barbarian' || g.cls === 'knight' ? 4.6 : 3.0, life: 0.55 });
    G2.fx.burst(p.x + Math.sin(p.facing) * 1.6, 1.0, p.z + Math.cos(p.facing) * 1.6, { color: col, count: 30, speed: 3.8, up: 2.6, size: 0.36, life: 0.65, tex: 'star_08' });
    if (B && B.alive) { G2.fx.ring(B.x, B.z, { color: 0xffe033, r0: 0.4, r1: 3.2, life: 0.5 }); G2.fx.burst(B.x, 1.5, B.z, { color: 0xffe033, count: 26, speed: 3.8, up: 3.0, size: 0.38, life: 0.7, tex: 'star_01' }); }
  }
  let hit = false, dmg = 0;
  if (B && B.alive && B.state !== 'sleep' && Math.hypot(B.x - p.x, B.z - p.z) < g.range + (g.cls === 'mage' || g.cls === 'ranger' ? 4.5 : 2.0)) { dmg = Math.round(g.atk * 2.6); W.dungeonHitBoss(dmg); hit = true; }
  G2.lastStrike = g.skill + '!';
  if (D.UI) { if (D.UI.toast) D.UI.toast('★ ' + g.skill + '!', 'good'); if (D.UI.emoteAt) D.UI.emoteAt('stars', p.x, 1.9, p.z, G2.cam, 1.4); }
  try { window.GameAudio && window.GameAudio.ult && window.GameAudio.ult(); window.GameAudio && window.GameAudio.spell && window.GameAudio.spell(); } catch (e) {}
  try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(30); } catch (e) {}
  const xp = D.addHeroXp ? D.addHeroXp(5) : null; if (xp && xp.ups && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl, 'good');
  return { ok: true, skill: g.skill, dmg, hit };
};
W.dungeonDodge = function(){
  const G2 = G; if (!G2 || G2.state !== 'play') return { ok: false };
  if ((G2.dodgeCd || 0) > 0) return { ok: false, reason: 'cd' };
  const p = G2.player; const ix = G2._inX || 0, iz = G2._inZ || 0; let dx = ix, dz = iz; if (Math.hypot(dx, dz) < 0.2) { dx = -Math.sin(p.facing); dz = -Math.cos(p.facing); }
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const nx = p.x + dx * 3.0, nz = p.z + dz * 3.0;
  if (G2.canWalk(nx, p.z)) p.x = nx; if (G2.canWalk(p.x, nz)) p.z = nz;
  G2.dodgeCd = 1.0; G2.heroSquash = 0.6; G2.heroReactT = 0.25; if (G2.hero && G2.hero.dash) G2.hero.dash();
  if (G2.fx) G2.fx.burst(p.x, 0.25, p.z, { color: 0xf2e7cf, count: 10, speed: 1.6, up: 0.9, size: 0.3, life: 0.45, tex: 'smoke_03' });
  try { window.GameAudio && window.GameAudio.roll && window.GameAudio.roll(); } catch (e) {}
  try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(12); } catch (e) {}
  return { ok: true };
};

W.updateDungeon = function(dt, input){
  const G2 = G; if (!G2.scene || G2.state === 'idle') return;
  G2.t += dt; const t = G2.t; const p = G2.player;
  G2.skillCd = Math.max(0, (G2.skillCd || 0) - dt); G2.dodgeCd = Math.max(0, (G2.dodgeCd || 0) - dt);
  G2.heroReactT = Math.max(0, (G2.heroReactT || 0) - dt); G2.heroSquash = Math.max(0, (G2.heroSquash || 0) - dt * 2.8);
  G2._inX = input.x; G2._inZ = input.z;
  // 이동 (카메라 고정 탑다운, 속도 6.2)
  let ix = input.x, iz = input.z; const mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; }
  const SPD = 6.2; const tvx = ix * SPD, tvz = iz * SPD;
  p.vx += (tvx - p.vx) * Math.min(1, dt * 20); p.vz += (tvz - p.vz) * Math.min(1, dt * 20);
  if (G2.state === 'play') {
    const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    if (G2.canWalk(nx, p.z)) p.x = nx; else p.vx = 0;
    if (G2.canWalk(p.x, nz)) p.z = nz; else p.vz = 0;
    if (Math.hypot(p.vx, p.vz) > 0.3) p.facing = Math.atan2(p.vx, p.vz);
  }
  p.speed = Math.hypot(p.vx, p.vz);
  // 현재 방 판정
  const rm = G2.roomAt(p.x, p.z);
  if (rm && rm.id !== G2.roomNow) { G2.roomNow = rm.id; if (!rm.visited) { rm.visited = true; if (D.UI && D.UI.toast) D.UI.toast('『' + D.DUNGEON.biomes[rm.type].ko + '』에 들어섰다!', 'good'); } }
  // 보물 상자
  G2.chests.forEach(c => {
    if (c.opened || G2.state !== 'play') return;
    if (Math.hypot(p.x - c.x, p.z - c.z) < 1.25) {
      c.opened = true; const gain = 25 + Math.floor(Math.random() * 20); D.game.coins += gain; D.trackDaily('coinsEarned', gain); D.save(); G2.runRewards.coins += gain; G2.runRewards.chests++;
      if (G2.fx) { G2.fx.burst(c.x, 0.8, c.z, { color: 0xffd45e, count: 18, speed: 2.6, up: 2.8, size: 0.3, life: 0.8, tex: 'circle_03' }); G2.fx.ring(c.x, c.z, { color: 0xffd45e, r0: 0.3, r1: 2.0, life: 0.5 }); }
      try { window.GameAudio && window.GameAudio.coin && window.GameAudio.coin(); } catch (e) {}
      if (D.UI && D.UI.toast) D.UI.toast('보물 상자! 코인 +' + gain, 'good');
      if (Math.random() < 0.6 && W.heroGearUp) { const gh = W.heroGearUp(1); if (gh) { G2.runRewards.gear = gh.gearLv; if (D.UI && D.UI.toast) D.UI.toast('무기 강화! 「' + gh.weapon + '」 → ATK ' + gh.atk, 'good'); } }
      if (D.UI && D.UI.refreshHud) D.UI.refreshHud();
      c.mesh.visible = false;
    }
  });
  // 보스 AI
  const B = G2.boss;
  if (B) {
    if (B.alive) {
      const d = Math.hypot(p.x - B.x, p.z - B.z);
      if (B.state === 'sleep' && d < 7.5 && G2.state === 'play') { B.state = 'idle'; if (D.UI && D.UI.toast) D.UI.toast('던전 수호자가 깨어났다! 응원 돌진으로 처치하자!', 'warn'); try { window.GameAudio && window.GameAudio.roar && window.GameAudio.roar(); } catch (e) {} }
      if (B.state === 'idle' && G2.state === 'play') {
        if (d > 2.2) { B.x += (p.x - B.x) / d * B.spd * dt; B.z += (p.z - B.z) / d * B.spd * dt; }
        B.group.rotation.y = Math.atan2(p.x - B.x, p.z - B.z);
        B.t += dt; if (B.t > 3.4) { B.t = 0; B.tele = { x: p.x, z: p.z, r: 2.1, t: 1.05 }; G2.teleRing.visible = true; }
        // 플레이어 자동 공격 — 모험가 클래스별 무기 동작 (사거리·속도·피해·연출 상이)
        p.atkCd -= dt;
        if (p.atkCd <= 0 && W.heroDungeonStrike) {
          const st2 = W.heroDungeonStrike(p.x, p.z, B.x, B.z, G2.strike || (G2.strike = { combo: 0 }));
          if (st2) { p.atkCd = st2.cd; G2.atkFxT = 0.2; G2.lastStrike = st2.text || ''; if (G2.hero && G2.hero.attack && Math.random() < 0.75) G2.hero.attack(); W.dungeonHitBoss(st2.dmg); }
        }
      }
      if (B.tele) {
        B.tele.t -= dt; G2.teleRing.position.set(B.tele.x, 0.07, B.tele.z); const u = clamp(1 - B.tele.t / 1.05, 0, 1); G2.teleRing.scale.setScalar(0.4 + 0.6 * u); G2.teleRing.material.opacity = 0.35 + 0.5 * u;
        if (B.tele.t <= 0) {
          G2.teleRing.visible = false;
          if (G2.fx) { G2.fx.ring(B.tele.x, B.tele.z, { color: 0xff4a3a, r0: 0.4, r1: 4.2, life: 0.5 }); G2.fx.burst(B.tele.x, 0.5, B.tele.z, { color: 0xff8a6a, count: 16, speed: 3.0, up: 2.2, size: 0.3, life: 0.6, tex: 'smoke_03' }); }
          if (Math.hypot(p.x - B.tele.x, p.z - B.tele.z) < B.tele.r) { let dd = 16; const hc = (D.game.hero || {}).cls; if (hc === 'knight') dd = Math.round(dd * 0.75); else if (hc === 'barbarian') dd = Math.round(dd * 1.15); else if (hc === 'rogue') dd = Math.round(dd * 1.05); p.hp = Math.max(0, p.hp - dd); G2.hitFx = 0.35; try { window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {} }
          try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
          B.tele = null; B.state = 'stun'; B.t = 0;
          if (p.hp <= 0) { // 기절 → 입구 리스폰 (보스 체력 일부 회복)
            p.hp = p.maxHp; const en = G2.rooms[0]; p.x = en.x; p.z = en.z; if (D.UI && D.UI.toast) D.UI.toast('기절! 입구에서 다시 일어났어요. 보스 체력이 조금 회복됐어요.', 'warn');
            B.hp = Math.min(B.maxHp, B.hp + 12); B.x = B.homeX; B.z = B.homeZ; B.state = 'sleep'; B.t = 0;
          }
        }
      } else if (B.state === 'stun') { B.t += dt; if (B.t > 0.8) { B.state = 'idle'; B.t = 2.0; } }
      // 피격 플래시
      if (B.flashT > 0) { B.flashT -= dt; if (B.flashT <= 0) B.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(0x000000); mm.emissiveIntensity = 0; } }); }
      B.group.position.set(B.x, Math.abs(Math.sin(t * 2.6)) * 0.08, B.z);
    } else if (B.state === 'dead') {
      B.t += dt; const u = clamp(B.t / 0.9, 0, 1); B.group.scale.setScalar(Math.max(0.001, 1 - u)); B.group.rotation.z = u * 1.2; if (u >= 1) B.group.visible = false;
    }
  }
  // 방 크리스탈 회전
  G2.rooms.forEach((r, i) => { if (r.crystal) { r.crystal.rotation.y = t * 1.4; r.crystal.position.y = 1.6 + Math.sin(t * 2 + i) * 0.16; } });
  // 횃불 일렁임
  for (let i = 0; i < G2.torches.length; i++) { const q = G2.torches[i]; q.sp.material.opacity = 0.78 + 0.2 * Math.sin(t * 9 + q.ph); q.sp.scale.setScalar(0.9 + 0.12 * Math.sin(t * 7 + q.ph)); q.glow.material.opacity = 0.36 + 0.12 * Math.sin(t * 5 + q.ph); }
  // 플레이어 모험가 비주얼
  if (G2.hero) {
    const hop = p.speed > 0.5 ? Math.abs(Math.sin(t * 11)) * 0.08 : 0;
    const sq = G2.heroSquash || 0; const bounce = G2.heroReactT > 0 ? Math.abs(Math.sin(G2.heroReactT * 16)) * 0.14 : 0;
    G2.hero.group.position.set(p.x, hop + bounce, p.z); G2.hero.group.rotation.y = p.facing;
    G2.hero.group.scale.set(1 + sq * 0.2, 1 - sq * 0.16, 1 + sq * 0.2);
    if (G2.hero.cur !== 'Attack' && G2.hero.cur !== 'Block' && G2.hero.cur !== 'Dodge') G2.hero.play(p.speed > 0.5 ? 'Running_A' : 'Idle', p.speed > 0.5 ? clamp(p.speed / 6.4, 0.6, 1.3) : 1);
    G2.hero.update(dt);
  }
  // 플레이어 조명 · 카메라
  G2.playerLight.position.set(p.x, 2.6, p.z + 0.6);
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  G2.cam.fov = portrait ? 62 : 56; G2.cam.aspect = asp; G2.cam.updateProjectionMatrix();
  const ck = Math.min(1, dt * 7);
  G2.cam.position.x = lerp(G2.cam.position.x, p.x, ck); G2.cam.position.y = lerp(G2.cam.position.y, portrait ? 10.6 : 9.2, ck); G2.cam.position.z = lerp(G2.cam.position.z, p.z + (portrait ? 8.8 : 7.6), ck);
  G2.cam.lookAt(p.x, 1.0, p.z - 1.2);
  if (G2.scene.fog) G2.scene.fog.near = 14; G2.scene.fog.far = 52;
  if (G2.fx) G2.fx.update(dt);
};

W.dungeonState = function(){
  const G2 = G; const p = G2.player; const B = G2.boss;
  // 경로 연결성 BFS (입구 → 모든 방)
  const adj = G2.rooms.map(() => []); G2.edges.forEach(e => { adj[e.a].push(e.b); adj[e.b].push(e.a); });
  const seen = new Set([0]); const q = [0]; while (q.length) { const a = q.shift(); adj[a].forEach(b => { if (!seen.has(b)) { seen.add(b); q.push(b); } }); }
  return {
    active: G2.state !== 'idle', state: G2.state, roomNow: G2.roomNow, roomType: G2.rooms[G2.roomNow] ? G2.rooms[G2.roomNow].type : null,
    rooms: G2.rooms.map(r => ({ id: r.id, type: r.type, ko: r.ko, x: +r.x.toFixed(1), z: +r.z.toFixed(1), r: r.r, visited: !!r.visited })),
    edges: G2.edges.map(e => ({ a: e.a, b: e.b })), mstCount: G2.layoutMeta ? G2.layoutMeta.mstCount : 0, loopCount: G2.layoutMeta ? G2.layoutMeta.loopCount : 0,
    reachable: seen.size, roomCount: G2.rooms.length,
    player: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), hp: p.hp, maxHp: p.maxHp, facing: +p.facing.toFixed(2) },
    boss: B ? { alive: B.alive, hp: B.hp, maxHp: B.maxHp, state: B.state, x: +B.x.toFixed(1), z: +B.z.toFixed(1), tele: B.tele ? { x: +B.tele.x.toFixed(1), z: +B.tele.z.toFixed(1), t: +B.tele.t.toFixed(2) } : null } : null,
    bossDefeated: !!D.game.dungeon.bossDefeated, rareUnlocked: !!D.game.dungeon.rareUnlocked, cleared: D.game.dungeon.cleared || 0,
    chests: G2.chests.map(c => ({ x: +c.x.toFixed(1), z: +c.z.toFixed(1), opened: !!c.opened })), runRewards: G2.runRewards, bossResult: G2.bossResult,
    instWalls: G2.walls ? G2.walls.count : 0, renderCalls: W.renderer ? W.renderer.info.render.calls : 0
  };
};
W.dungeonTeleport = function(roomIdx){ const r = G.rooms[clamp(roomIdx | 0, 0, G.rooms.length - 1)]; if (!r) return null; G.player.x = r.x; G.player.z = r.z + (r.type === 'boss' ? r.r * 0.42 : 0); G.player.vx = 0; G.player.vz = 0; G.roomNow = r.id; return { x: G.player.x, z: G.player.z, type: r.type }; };
W.onDungeonClear = null;

})(window.CPL);
