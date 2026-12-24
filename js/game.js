/* ⚔️ 몽글 용사단 — Quaternius Ultimate Monsters / Medieval Village / Stylized Nature / KayKit Adventurers + Three.js */
(function(){
'use strict';
const TAU = Math.PI * 2;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const Sfx = window.GameAudio;

/* 시드 고정 난수(월드 배치 재현) */
let _seed = 20261224;
function srand(){ _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; }
function srange(a,b){ return a + srand()*(b-a); }
function spick(arr){ return arr[(srand()*arr.length)|0]; }

/* ---------------------------------------------------------------- 렌더러/씬 */
function showFatal(msg){
  try {
    const loading = $('#loading'); if (loading) loading.classList.remove('done');
    const fill = $('#loadFill'); if (fill) fill.style.width = '100%';
    const sub = $('#loadSub'); if (sub) sub.textContent = msg;
    const card = document.querySelector('.load-card'); if (card) card.classList.add('error');
  } catch (e) {}
}
const canvas = $('#scene');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e1) {
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'default' }); }
  catch (e2) {
    showFatal('이 기기에서는 3D 그래픽(WebGL)을 열 수 없어요. 브라우저를 최신 버전으로 업데이트하거나 다른 기기에서 다시 열어 주세요.');
    return;
  }
}
if (!renderer) { showFatal('3D 그래픽을 시작하지 못했어요. 잠시 후 다시 열어 주세요.'); return; }
let ctxLostTimer = null;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  clearTimeout(ctxLostTimer);
  ctxLostTimer = setTimeout(() => { try { if (renderer.getContext().isContextLost()) showFatal('3D 그래픽이 일시적으로 끊겼어요. 화면을 다시 열어 주세요.'); } catch (err) {} }, 2500);
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(ctxLostTimer);
  try {
    const card = document.querySelector('.load-card'); if (card) card.classList.remove('error');
    const loading = $('#loading'); if (loading) loading.classList.add('done');
    renderer.shadowMap.needsUpdate = true;
  } catch (err) {}
}, false);
const GFX = { shadows: true, pixelRatio: Math.min(window.devicePixelRatio || 1, 1.75) };
renderer.setPixelRatio(GFX.pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffd9a8, 74, 250);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 520);
const SUN_DIR = new THREE.Vector3(-0.52, 0.74, 0.42).normalize();

/* ---------------------------------------------------------------- 절차적 텍스처 (PBR 디테일) */
function makeTex(w, h, draw, repeat, srgb){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb !== false) t.encoding = THREE.sRGBEncoding;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
const TEX = {};
TEX.grass = makeTex(512, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#69a844'); g.addColorStop(0.5, '#5f9c3c'); g.addColorStop(1, '#6ea947');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    const r = Math.random();
    x.strokeStyle = r < 0.3 ? 'rgba(64,128,46,.55)' : r < 0.55 ? 'rgba(126,186,78,.5)' : r < 0.8 ? 'rgba(48,104,40,.42)' : 'rgba(170,212,104,.4)';
    x.lineWidth = 1 + Math.random() * 1.6;
    const px = Math.random() * w, py = Math.random() * h, ln = 3 + Math.random() * 7, a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * ln, py + Math.sin(a) * ln); x.stroke();
  }
  for (let i = 0; i < 260; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,236,150,.5)' : 'rgba(255,255,240,.4)';
    x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 0, TAU); x.fill();
  }
}, [16, 16]);
TEX.grassBump = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4200; i++) {
    const v = Math.random() < 0.5 ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.28)';
    x.fillStyle = v;
    x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.4, 2 + Math.random() * 4, Math.random() * 3, 0, TAU); x.fill();
  }
}, [16, 16], false);
TEX.cobble = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#8a7048'; x.fillRect(0, 0, w, h);
  const cols = 5, rows = 5, cw = w / cols, ch = h / rows;
  const pal = ['#e2cfa4', '#d6bf90', '#cab17e', '#dcbf91', '#c5a873', '#ead9b3'];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ox = (r % 2 ? cw * 0.5 : 0), jx = (Math.random() - 0.5) * 4, jy = (Math.random() - 0.5) * 4;
    const base = pal[(Math.random() * pal.length) | 0];
    const px = c * cw + ox + jx, py = r * ch + jy, rw = cw - 8, rh = ch - 8, rr = 14;
    for (const wrap of [0, -w]) {
      const gr = x.createLinearGradient(px + wrap, py, px + wrap + rw, py + rh);
      gr.addColorStop(0, '#f3e4bf'); gr.addColorStop(0.45, base); gr.addColorStop(1, '#b99a68');
      x.fillStyle = gr;
      x.beginPath();
      x.moveTo(px + wrap + rr, py); x.arcTo(px + wrap + rw, py, px + wrap + rw, py + rh, rr);
      x.arcTo(px + wrap + rw, py + rh, px + wrap, py + rh, rr); x.arcTo(px + wrap, py + rh, px + wrap, py, rr);
      x.arcTo(px + wrap, py, px + wrap + rw, py, rr); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(120,92,56,.5)'; x.lineWidth = 2; x.stroke();
    }
  }
  for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(90,70,45,.14)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}, [3, 3]);
TEX.cobbleBump = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#3a3a3a'; x.fillRect(0, 0, w, h);
  const cols = 5, rows = 5, cw = w / cols, ch = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ox = (r % 2 ? cw * 0.5 : 0), px = c * cw + ox + 4, py = r * ch + 4, rw = cw - 8, rh = ch - 8;
    const gr = x.createRadialGradient(px + rw / 2, py + rh / 2, 2, px + rw / 2, py + rh / 2, rw * 0.72);
    gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(0.75, '#a8a8a8'); gr.addColorStop(1, '#5a5a5a');
    x.fillStyle = gr;
    for (const wrap of [0, -w]) { x.beginPath(); x.roundRect(px + wrap, py, rw, rh, 12); x.fill(); }
  }
}, [3, 3], false);
TEX.dirt = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#d3b27e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(176,140,92,.4)' : 'rgba(232,206,160,.4)';
    x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 3.4, 1 + Math.random() * 2.2, 0, 0, TAU); x.fill();
  }
}, [4, 12]);
TEX.dirtBump = makeTex(128, 128, (x, w, h) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 1.8, 0, TAU); x.fill(); }
}, [4, 12], false);
TEX.wood = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#9a6a3a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = Math.random() < 0.5 ? 'rgba(90,54,24,.35)' : 'rgba(190,138,80,.35)';
    x.lineWidth = 1 + Math.random() * 3;
    x.beginPath(); x.moveTo(0, Math.random() * h); x.bezierCurveTo(w * 0.3, Math.random() * h, w * 0.6, Math.random() * h, w, Math.random() * h); x.stroke();
  }
  for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(60,34,12,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke(); }
}, [2, 2]);
TEX.plaster = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#f1e3c4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(205,180,140,.28)' : 'rgba(255,250,232,.32)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 0.5 + Math.random() * 2.4, 0, TAU); x.fill(); }
}, [2, 2]);
TEX.stone = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#9b958a'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
    const ox = (r % 2 ? 32 : 0);
    x.fillStyle = ['#a9a399', '#8f897e', '#b6b0a4', '#9d978b'][(Math.random() * 4) | 0];
    x.fillRect(c * 64 + ox - 64, r * 51 + 2, 60, 47);
  }
  for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(60,56,48,.14)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}, [2, 2]);
TEX.glow = makeTex(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
TEX.spark = makeTex(64, 64, (x, w, h) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,240,190,.85)'); g.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.9)';
  for (let k = 0; k < 2; k++) { x.save(); x.translate(32, 32); x.rotate(k * Math.PI / 2); x.beginPath(); x.ellipse(0, 0, 30, 3.2, 0, 0, TAU); x.fill(); x.restore(); }
});
TEX.dust = makeTex(64, 64, (x, w, h) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,248,232,.95)'); g.addColorStop(0.5, 'rgba(240,226,198,.5)'); g.addColorStop(1, 'rgba(230,214,180,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
TEX.blob = makeTex(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(18,28,10,.78)'); g.addColorStop(0.55, 'rgba(18,28,10,.42)'); g.addColorStop(1, 'rgba(18,28,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const BLOB_GEO = new THREE.PlaneGeometry(1, 1);
function makeBlob(scale){
  const m = new THREE.Mesh(BLOB_GEO, new THREE.MeshBasicMaterial({ map: TEX.blob, transparent: true, opacity: 0.5, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(scale); m.renderOrder = 2;
  return m;
}
TEX.cloud = makeTex(256, 128, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) {
    const px = 40 + Math.random() * (w - 80), py = 58 + (Math.random() - 0.5) * 42, r = 18 + Math.random() * 30;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
  }
});
TEX.grassTuft = makeTex(64, 64, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const px = 8 + Math.random() * 48, ln = 22 + Math.random() * 30, lean = (Math.random() - 0.5) * 16;
    const gr = x.createLinearGradient(px, h, px + lean, h - ln);
    gr.addColorStop(0, 'rgba(46,96,32,.95)'); gr.addColorStop(1, 'rgba(140,198,84,.9)');
    x.strokeStyle = gr; x.lineWidth = 2.4 + Math.random() * 1.6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(px, h); x.quadraticCurveTo(px + lean * 0.4, h - ln * 0.55, px + lean, h - ln); x.stroke();
  }
});
TEX.flowerTex = makeTex(64, 64, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#3f7d34'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 64); x.lineTo(32, 26); x.stroke();
  const cols = ['#ffd6e2', '#ffe27a', '#c9b6ff', '#ffb38a', '#ffffff'];
  const col = cols[0];
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; x.fillStyle = col; x.beginPath(); x.ellipse(32 + Math.cos(a) * 9, 24 + Math.sin(a) * 9, 6.5, 5.5, a, 0, TAU); x.fill(); }
  x.fillStyle = '#ffc23a'; x.beginPath(); x.arc(32, 24, 5, 0, TAU); x.fill();
});

/* ---------------------------------------------------------------- 하늘·태양·구름·조명 (골든아워 ↔ 밤) */
const SKY_COL = {
  day: { top: new THREE.Color('#1f6ad8'), mid: new THREE.Color('#7cc4ff'), bot: new THREE.Color('#ffdca8') },
  night: { top: new THREE.Color('#050a1f'), mid: new THREE.Color('#122250'), bot: new THREE.Color('#2c3a6e') }
};
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    cTop: { value: SKY_COL.day.top.clone().convertSRGBToLinear() },
    cMid: { value: SKY_COL.day.mid.clone().convertSRGBToLinear() },
    cBot: { value: SKY_COL.day.bot.clone().convertSRGBToLinear() }
  },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec3 vP; uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; void main(){ float h = normalize(vP).y; vec3 c = mix(cBot, cMid, smoothstep(-0.03, 0.22, h)); c = mix(c, cTop, smoothstep(0.16, 0.78, h)); gl_FragColor = vec4(c, 1.0); }'
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 18), skyMat);
sky.renderOrder = -10;
scene.add(sky);

const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xfff2c4, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
sunSprite.position.copy(SUN_DIR).multiplyScalar(240);
sunSprite.scale.setScalar(96);
scene.add(sunSprite);
const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xd6e6ff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
moonSprite.position.set(-SUN_DIR.x * 200, 150, -SUN_DIR.z * 200); moonSprite.scale.setScalar(54);
scene.add(moonSprite);

const cloudSprites = [];
for (let i = 0; i < 8; i++) {
  const m = new THREE.SpriteMaterial({ map: TEX.cloud, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const s = new THREE.Sprite(m);
  const a = srange(0, TAU), r = srange(75, 170);
  s.position.set(Math.cos(a) * r, srange(36, 62), Math.sin(a) * r);
  s.scale.set(srange(40, 74), srange(17, 30), 1);
  s.userData.spd = srange(0.4, 1.1);
  scene.add(s); cloudSprites.push(s);
}

const hemi = new THREE.HemisphereLight(0x9fd0ff, 0x4c6b32, 0.62);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xbdd6ff, 0.12);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffd89a, 2.25);
sun.position.copy(SUN_DIR).multiplyScalar(46);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.near = 5; sun.shadow.camera.far = 118;
sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.024;
scene.add(sun); scene.add(sun.target);
const skyFill = new THREE.DirectionalLight(0x86b7ff, 0.38);
skyFill.position.set(-SUN_DIR.x * 32, 16, -SUN_DIR.z * 32);
scene.add(skyFill);
const rimLight = new THREE.DirectionalLight(0xffb060, 0.5);
rimLight.position.set(SUN_DIR.x * 26, 10, -SUN_DIR.z * 30);
scene.add(rimLight);
const moonLight = new THREE.DirectionalLight(0x8fb4ff, 0);
moonLight.position.set(-SUN_DIR.x * 30, 26, -SUN_DIR.z * 30);
scene.add(moonLight);

/* ---------------------------------------------------------------- 에셋 목록 */
const CATS = {
  village: ['wall_plaster_straight','wall_plaster_window_wide_round','wall_plaster_door_round','wall_plaster_window_thin_round','wall_uneven_brick_straight','wall_uneven_brick_window_wide_round','wall_uneven_brick_door_round','wall_arch','corner_exterior_wood','corner_exterior_brick','corner_exterior_wide_wood','roof_round_tiles_4x4','roof_round_tiles_6x6','roof_round_tiles_4x8','roof_front_brick4','roof_front_brick6','roof_tower_round_tiles','prop_chimney','door_1_round','door_4_round','window_wide_round1','window_thin_round1','prop_crate','prop_wagon','prop_wooden_fence_single','prop_wooden_fence_extension1','prop_metal_fence_simple','prop_vine1','prop_vine2','prop_vine4','stairs_exterior_straight','stairs_exterior_platform','floor_uneven_brick','roof_dormer_round_tile','wall_bottom_cover'],
  nature: ['common_tree_1','common_tree_3','common_tree_5','pine_1','pine_5','bush_common','bush_common_flowers','flower_3_single','flower_4_group','clover_1','fern_1','plant_1_big','grass_common_short','grass_common_tall','grass_wispy_tall','rock_medium_1','rock_medium_2','rock_path_round_small_1','pebble_round_1','pebble_square_1','mushroom_common','mushroom_laetiporus'],
  props: ['stall_empty','stall_cart_empty','crate_wooden','barrel','lantern_wall','torch_metal','candle_stick','cauldron','banner_1','banner_2','bench','table_large','stool','anvil','dummy','farm_crate_apple','bucket_wooden_1','coin_pile']
};
const MONSTER_FILES = ['orc','goblin','demon','yeti','giant','ghost','wizard','dragon','zombie','cactus','mushroom'];
const HERO_FILES = ['knight','barbarian','mage','rogue_hooded'];
const WEAPON_FILES = ['sword_1handed','sword_2handed','axe_1handed','axe_2handed','staff','dagger'];
const LIB = { village: {}, nature: {}, props: {}, monsters: {}, heroes: {}, weapons: {} };

/* ---------------------------------------------------------------- 월드 컨테이너 & 충돌체 */
const world = new THREE.Group(); scene.add(world);
const interiorGroup = new THREE.Group(); interiorGroup.visible = false; scene.add(interiorGroup);
const OBB = [];
const CIRCLES = [];
const SWAY = [];
const flickerLights = [];
const lanternGlows = [];
const WORLD_R = 62;
const ZONES = [
  { id: 'village', name: '마을 광장', x: 0, z: 0, r: 19, color: '#8bc153' },
  { id: 'forest', name: '속삭임 숲', x: -36, z: -30, r: 24, color: '#3c7f47' },
  { id: 'ruins', name: '고대 언덕', x: 36, z: -32, r: 23, color: '#b39b63' },
  { id: 'pond', name: '달빛 연못', x: -36, z: 32, r: 22, color: '#4a90c2' },
  { id: 'meadow', name: '햇살 들판', x: 2, z: 34, r: 18, color: '#93c45a' }
];
const ZONE_BY_ID = {}; ZONES.forEach(z => ZONE_BY_ID[z.id] = z);
const SIGNPOSTS = [
  { id: 'village', x: -5.4, z: 13.0, to: ['village', 'forest', 'ruins', 'pond'] },
  { id: 'forest', x: -21, z: -13, to: ['village', 'forest', 'ruins', 'pond'] },
  { id: 'ruins', x: 20, z: -14, to: ['village', 'forest', 'ruins', 'pond'] },
  { id: 'pond', x: -19, z: 16, to: ['village', 'forest', 'ruins', 'pond'] }
];
const ZONE_SPAWN = { village: [0, 8], forest: [-36, -27], ruins: [36, -28], pond: [-34, 33], meadow: [2, 34] };

function collideXZ(p, radius){
  for (let i = 0; i < OBB.length; i++) {
    const o = OBB[i];
    const dx = p.x - o.x, dz = p.z - o.z;
    let lx = dx * o.cos - dz * o.sin, lz = dx * o.sin + dz * o.cos;
    const ex = o.hw + radius, ez = o.hd + radius;
    if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
      const px = ex - Math.abs(lx), pz = ez - Math.abs(lz);
      if (px < pz) lx = (lx < 0 ? -1 : 1) * ex; else lz = (lz < 0 ? -1 : 1) * ez;
      p.x = o.x + lx * o.cos + lz * o.sin;
      p.z = o.z - lx * o.sin + lz * o.cos;
    }
  }
  for (let i = 0; i < CIRCLES.length; i++) {
    const c = CIRCLES[i];
    const dx = p.x - c.x, dz = p.z - c.z, min = c.r + radius;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min && d2 > 1e-6) {
      const d = Math.sqrt(d2), s = min / d;
      p.x = c.x + dx * s; p.z = c.z + dz * s;
    }
  }
  const dl = Math.hypot(p.x, p.z);
  if (dl > WORLD_R) { p.x *= WORLD_R / dl; p.z *= WORLD_R / dl; }
}

/* ---------------------------------------------------------------- 모델 인스턴스/배치 도우미 */
function cloneModel(gltf){ return THREE.SkeletonUtils.clone(gltf.scene); }

function placeStatic(cat, name, x, z, opts){
  opts = opts || {};
  const gltf = LIB[cat][name];
  if (!gltf) return null;
  const g = new THREE.Group();
  const m = cloneModel(gltf);
  if (opts.scale) m.scale.setScalar(opts.scale);
  if (opts.ry) m.rotation.y = opts.ry;
  g.add(m);
  g.position.set(x, opts.y || 0, z);
  if (opts.rotY) g.rotation.y = opts.rotY;
  (opts.parent || world).add(g);
  if (!opts.noGround) {
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    g.position.y += (opts.y || 0) - box.min.y;
  }
  if (opts.collide) CIRCLES.push({ x, z, r: opts.collide });
  if (opts.sway) SWAY.push({ obj: g, amp: opts.sway, speed: 0.9 + srand() * 0.7, phase: srand() * TAU });
  return g;
}

const actorGroup = new THREE.Group(); scene.add(actorGroup);
let waterMat = null;

/* ---------------------------------------------------------------- 지면·광장·길·연못 */
function addPath(x1, z1, x2, z2, width, mat){
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = -ang; m.position.set(cx, 0.03, cz); m.receiveShadow = true;
  world.add(m);
}
function buildGround(){
  const grassMat = new THREE.MeshStandardMaterial({ map: TEX.grass, bumpMap: TEX.grassBump, bumpScale: 0.12, roughness: 0.94, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(115, 72), grassMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  world.add(ground);

  // 바이옴 바닥 데칼 (이음새 없는 오픈월드 색 구분)
  const decal = (x, z, r, color, op) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ color, roughness: 0.96, transparent: true, opacity: op == null ? 0.92 : op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z); m.receiveShadow = true; m.renderOrder = 1; world.add(m); return m;
  };
  decal(-36, -30, 24, 0x3f7d43, 0.95);   // 속삭임 숲 이끼 바닥
  decal(36, -32, 23, 0xbfa66c, 0.95);    // 고대 언덕 흙·모래
  decal(-36, 32, 13, 0xd9c48e, 0.95);    // 연못 모래톱
  decal(2, 34, 18, 0x8fc45c, 0.85);      // 햇살 들판

  // 달빛 연못 (반짝이는 물결 셰이더)
  waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, uDay: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform float uTime; uniform float uDay; varying vec2 vUv;',
      'void main(){',
      '  vec2 p = vUv * 8.0;',
      '  float w1 = sin(p.x * 2.1 + uTime * 1.3) * 0.5 + 0.5;',
      '  float w2 = sin(p.y * 2.7 - uTime * 1.05 + sin(p.x * 1.3) * 1.2) * 0.5 + 0.5;',
      '  float w3 = sin((p.x + p.y) * 4.4 + uTime * 2.1) * 0.5 + 0.5;',
      '  float ripple = w1 * 0.45 + w2 * 0.35 + w3 * 0.2;',
      '  vec3 deep = mix(vec3(0.09, 0.28, 0.46), vec3(0.03, 0.08, 0.2), 1.0 - uDay);',
      '  vec3 shallow = mix(vec3(0.35, 0.72, 0.86), vec3(0.16, 0.3, 0.62), 1.0 - uDay);',
      '  vec3 c = mix(deep, shallow, smoothstep(0.15, 0.85, ripple));',
      '  float sp = smoothstep(0.86, 0.98, w3 * w1) * (0.5 + 0.5 * sin(uTime * 3.0 + p.x * 5.0));',
      '  c += vec3(1.0, 0.96, 0.82) * sp * (0.55 * uDay + 0.2);',
      '  gl_FragColor = vec4(c, 0.93);',
      '}'
    ].join('\n')
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(9.2, 64), waterMat);
  pond.rotation.x = -Math.PI / 2; pond.position.set(-36, 0.06, 32); world.add(pond);
  const pondRim = new THREE.Mesh(new THREE.RingGeometry(9.2, 9.9, 64), new THREE.MeshStandardMaterial({ color: 0x8d8468, roughness: 0.95 }));
  pondRim.rotation.x = -Math.PI / 2; pondRim.position.set(-36, 0.05, 32); world.add(pondRim);

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(9.3, 56), new THREE.MeshStandardMaterial({ map: TEX.cobble, bumpMap: TEX.cobbleBump, bumpScale: 0.16, color: 0xfff0d2, roughness: 0.9, metalness: 0 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.04; plaza.receiveShadow = true;
  world.add(plaza);
  const curb = new THREE.Mesh(new THREE.RingGeometry(9.3, 10.05, 64), new THREE.MeshStandardMaterial({ color: 0xa38d68, roughness: 0.95 }));
  curb.rotation.x = -Math.PI / 2; curb.position.y = 0.035; curb.receiveShadow = true; world.add(curb);

  const dirtMat = new THREE.MeshStandardMaterial({ map: TEX.dirt, bumpMap: TEX.dirtBump, bumpScale: 0.1, color: 0xe9d2aa, roughness: 0.96, metalness: 0 });
  addPath(0, 12, 0, 46, 3.6, dirtMat);            // 남쪽 광장길 → 햇살 들판
  addPath(-8, -8, -34, -30, 3.6, dirtMat);        // → 속삭임 숲
  addPath(8, -8, 34, -32, 3.4, dirtMat);          // → 고대 유적
  addPath(-8, 6, -36, 32, 3.2, dirtMat);          // → 달빛 연못
  addPath(0, 12, -18, 16.5, 2.4, dirtMat);
  addPath(9.6, 1.4, 20, -14, 2.4, dirtMat);
  addPath(-8, -6, -21, -13, 2.4, dirtMat);
}

/* ---------------------------------------------------------------- 중세 마을 모듈 조립 */
function addWallRow(house, list, w, d, style){
  list.forEach(it => {
    const wm = cloneModel(LIB.village[it.type]);
    wm.position.set(it.x, 0, it.z); wm.rotation.y = it.rot;
    if (it.flip) wm.scale.x = -1;
    house.add(wm);
    const ox = Math.sin(it.rot), oz = Math.cos(it.rot);
    if (it.door) {
      const dm = cloneModel(LIB.village[it.door]);
      dm.position.set(it.x + ox * 0.05 + (it.localDoorX || 0.5) * Math.cos(it.rot) * (it.flip ? -1 : 1), 0, it.z + oz * 0.05 - (it.localDoorX || 0.5) * Math.sin(it.rot) * (it.flip ? -1 : 1));
      dm.rotation.y = it.rot; house.add(dm);
    }
    if (it.win) {
      const nm = it.win === 'wide' ? 'window_wide_round1' : 'window_thin_round1';
      const wm2 = cloneModel(LIB.village[nm]);
      wm2.position.set(it.x + ox * 0.06, 0, it.z + oz * 0.06); wm2.rotation.y = it.rot; house.add(wm2);
    }
  });
}
function makeHouse(spec){
  const { x, z, w, d, rot, style, roofName, roofY, doorIdx, vine, banner } = spec;
  const house = new THREE.Group();
  house.position.set(x, 0, z); house.rotation.y = rot; world.add(house);
  const H = 3.12;
  const nx = Math.round(w / 2), nz = Math.round(d / 2);
  const M = {
    straight: style === 'brick' ? 'wall_uneven_brick_straight' : 'wall_plaster_straight',
    door: style === 'brick' ? 'wall_uneven_brick_door_round' : 'wall_plaster_door_round',
    winWide: style === 'brick' ? 'wall_uneven_brick_window_wide_round' : 'wall_plaster_window_wide_round',
    winThin: style === 'brick' ? 'wall_uneven_brick_straight' : 'wall_plaster_window_thin_round'
  };
  const walls = [];
  for (let i = 0; i < nx; i++) {
    const cx = -w / 2 + 1 + i * 2;
    if (i === doorIdx) walls.push({ x: cx, z: d / 2, rot: 0, type: M.door, door: style === 'brick' ? 'door_4_round' : 'door_1_round', localDoorX: 0.51 });
    else if ((i + doorIdx) % 2 === 1) walls.push({ x: cx, z: d / 2, rot: 0, type: M.winWide, win: 'wide' });
    else walls.push({ x: cx, z: d / 2, rot: 0, type: M.straight });
  }
  for (let i = 0; i < nx; i++) {
    const cx = -w / 2 + 1 + i * 2;
    if (i === (nx - 1 - doorIdx) || i === 0) walls.push({ x: cx, z: -d / 2, rot: Math.PI, type: M.winThin, win: 'thin' });
    else walls.push({ x: cx, z: -d / 2, rot: Math.PI, type: M.straight });
  }
  for (let i = 0; i < nz; i++) {
    const cz = -d / 2 + 1 + i * 2;
    if (i === Math.floor(nz / 2)) walls.push({ x: w / 2, z: cz, rot: Math.PI / 2, type: M.winWide, win: 'wide' });
    else walls.push({ x: w / 2, z: cz, rot: Math.PI / 2, type: M.straight });
  }
  for (let i = 0; i < nz; i++) {
    const cz = -d / 2 + 1 + i * 2;
    if (i === Math.floor((nz - 1) / 2) && nz > 2) walls.push({ x: -w / 2, z: cz, rot: -Math.PI / 2, type: M.winThin, win: 'thin' });
    else walls.push({ x: -w / 2, z: cz, rot: -Math.PI / 2, type: M.straight });
  }
  addWallRow(house, walls, w, d, style);
  const cornerName = style === 'brick' ? 'corner_exterior_brick' : 'corner_exterior_wood';
  [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]].forEach(([cx, cz]) => {
    const c = cloneModel(LIB.village[cornerName]); c.position.set(cx, 0, cz); c.rotation.y = Math.atan2(cx, cz); house.add(c);
  });
  const roof = cloneModel(LIB.village[roofName]); roof.position.set(0, roofY || H, 0); house.add(roof);
  const gableName = w >= 6 ? 'roof_front_brick6' : 'roof_front_brick4';
  if (LIB.village[gableName]) {
    const gf = cloneModel(LIB.village[gableName]); gf.position.set(0, roofY || H, d / 2 + 0.01); house.add(gf);
    const gb = cloneModel(LIB.village[gableName]); gb.position.set(0, roofY || H, -(d / 2 + 0.01)); gb.rotation.y = Math.PI; house.add(gb);
  }
  const ch = cloneModel(LIB.village['prop_chimney']); ch.position.set(w * 0.22, (roofY || H) + 0.85, -d * 0.14); house.add(ch);
  if (vine !== false) {
    const vn = cloneModel(LIB.village[vine || 'prop_vine1']);
    const vx = -w / 2 + (doorIdx === 0 ? 1.75 : 0.35);
    vn.position.set(vx, H - 0.28, d / 2 + 0.12); house.add(vn);
  }
  if (banner) {
    const bn = cloneModel(LIB.props[banner]);
    bn.position.set(-w / 2 + 1 + doorIdx * 2 - 1.05, H - 0.85, d / 2 + 0.16); house.add(bn);
  }
  const ln = cloneModel(LIB.props['lantern_wall']);
  ln.position.set(-w / 2 + 1 + doorIdx * 2 + 1.05, 1.15, d / 2 + 0.42); ln.rotation.y = 0; house.add(ln);
  const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  lg.position.set(-w / 2 + 1 + doorIdx * 2 + 1.05, 1.35, d / 2 + 0.55); lg.scale.setScalar(1.7); house.add(lg); lanternGlows.push({ sp: lg, base: 0.3 });
  house.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  OBB.push({ x, z, hw: w / 2 + 0.28, hd: d / 2 + 0.28, cos: Math.cos(rot), sin: Math.sin(rot) });
  return house;
}

function buildVillage(){
  makeHouse({ x: 0, z: -16.2, w: 6, d: 6, rot: 0, style: 'brick', roofName: 'roof_round_tiles_6x6', doorIdx: 1, vine: 'prop_vine2', banner: 'banner_1' });
  makeHouse({ x: -15.2, z: -6.4, w: 4, d: 8, rot: Math.atan2(15.2, 6.4), style: 'plaster', roofName: 'roof_round_tiles_4x8', doorIdx: 0, vine: 'prop_vine4', banner: 'banner_2' });
  makeHouse({ x: 15.6, z: -7.6, w: 4, d: 4, rot: Math.atan2(-15.6, 7.6), style: 'plaster', roofName: 'roof_round_tiles_4x4', doorIdx: 1, vine: 'prop_vine1' });
  makeHouse({ x: -13.4, z: 10.6, w: 4, d: 4, rot: Math.atan2(13.4, -10.6), style: 'brick', roofName: 'roof_round_tiles_4x4', doorIdx: 0, vine: 'prop_vine2' });
  makeHouse({ x: 13.6, z: 11.6, w: 4, d: 4, rot: Math.atan2(-13.6, -11.6), style: 'plaster', roofName: 'roof_round_tiles_4x4', doorIdx: 1, vine: 'prop_vine4' });
  placeStatic('village', 'prop_metal_fence_simple', -2.9, -11.6, { rotY: 0 });
  placeStatic('village', 'prop_metal_fence_simple', 2.9, -11.6, { rotY: 0 });
  placeStatic('village', 'wall_arch', 0, -11.6, { rotY: 0 });
  for (let i = 0; i < 3; i++) {
    placeStatic('village', i === 1 ? 'prop_wooden_fence_extension1' : 'prop_wooden_fence_single', -3.1, 13.2 + i * 2.0, { rotY: Math.PI / 2 });
    placeStatic('village', i === 1 ? 'prop_wooden_fence_extension1' : 'prop_wooden_fence_single', 3.1, 13.2 + i * 2.0, { rotY: Math.PI / 2 });
  }
  placeStatic('village', 'prop_wagon', -5.6, -3.4, { rotY: 0.9, collide: 1.5 });
  placeStatic('village', 'prop_crate', 4.6, -5.0, { rotY: 0.4 });
  placeStatic('village', 'prop_crate', 5.7, -5.4, { rotY: -0.2, scale: 0.85 });
  placeStatic('village', 'floor_uneven_brick', 0, 10.4, { rotY: 0, y: 0.04 });
  placeStatic('village', 'floor_uneven_brick', -4.6, 7.6, { rotY: 0.5, y: 0.04 });
  placeStatic('village', 'floor_uneven_brick', 4.8, 7.4, { rotY: -0.4, y: 0.04 });

  // 우물 (광장 북서쪽)
  const well = new THREE.Group(); well.position.set(-4.6, 0, -6.4);
  const wStone = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.75, 14), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.95 }));
  wStone.position.y = 0.38; wStone.castShadow = true; wStone.receiveShadow = true; well.add(wStone);
  const wWater = new THREE.Mesh(new THREE.CircleGeometry(0.72, 16), new THREE.MeshBasicMaterial({ color: 0x3a7fa8 }));
  wWater.rotation.x = -Math.PI / 2; wWater.position.y = 0.72; well.add(wWater);
  [[-0.75, 0], [0.75, 0]].forEach(p => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 0.12), new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.85 })); post.position.set(p[0], 1.0, 0); post.castShadow = true; well.add(post); });
  const wRoof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.75, 4), new THREE.MeshStandardMaterial({ color: 0xb5532a, roughness: 0.85 })); wRoof.position.y = 2.25; wRoof.rotation.y = Math.PI / 4; wRoof.castShadow = true; well.add(wRoof);
  world.add(well); CIRCLES.push({ x: -4.6, z: -6.4, r: 1.05 });

  // 광장 종 (밤 등불 디펜스 시작)
  const bell = new THREE.Group(); bell.position.set(3.6, 0, 7.4);
  const bPost = new THREE.MeshStandardMaterial({ color: 0x5f3c1e, roughness: 0.85 });
  [[-0.7, 0], [0.7, 0]].forEach(p => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), bPost); q.position.set(p[0], 1.25, 0); q.castShadow = true; bell.add(q); });
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.26), bPost); bTop.position.y = 2.5; bTop.castShadow = true; bell.add(bTop);
  const bMetal = new THREE.MeshStandardMaterial({ color: 0xd8a43a, roughness: 0.35, metalness: 0.7, emissive: 0x4a2c00, emissiveIntensity: 0.4 });
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.62, 14, 1, true), bMetal); bBody.position.y = 2.02; bBody.castShadow = true; bell.add(bBody);
  const bClap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bMetal); bClap.position.y = 1.72; bell.add(bClap);
  body_userData(bell); world.add(bell); CIRCLES.push({ x: 3.6, z: 7.4, r: 0.55 });
  window.__bellPos = { x: 3.6, z: 7.4 };
}
function body_userData(g){ /* placeholder for future hooks */ }

/* ---------------------------------------------------------------- 소품·시장·모닥불 */
const fireEmbers = [];
let campfire = null;
function buildProps(){
  placeStatic('props', 'stall_empty', 8.8, -0.6, { rotY: -Math.PI / 2 - 0.15, collide: 1.1 });
  placeStatic('props', 'stall_cart_empty', 9.2, 4.0, { rotY: -Math.PI / 2 + 0.35, collide: 1.3 });
  placeStatic('props', 'crate_wooden', 7.0, 2.2, { rotY: 0.3, collide: 0.55 });
  placeStatic('props', 'barrel', 6.2, -2.4, { rotY: 0.2, collide: 0.45 });
  placeStatic('props', 'barrel', 6.9, -2.7, { rotY: 1.1, collide: 0.45 });
  placeStatic('props', 'barrel', 8.3, 2.5, { rotY: 0.6, collide: 0.45 });
  placeStatic('props', 'farm_crate_apple', 7.6, 1.4, { rotY: 0.4 });
  placeStatic('props', 'bucket_wooden_1', 6.1, -1.6, { rotY: 0.5 });
  placeStatic('props', 'table_large', 11.4, 3.0, { rotY: 0.35, collide: 1.0 });
  placeStatic('props', 'bench', 11.2, 1.4, { rotY: -0.4, collide: 0.9 });
  placeStatic('props', 'candle_stick', 11.4, 3.0, { y: 0.81 });
  placeStatic('props', 'coin_pile', 11.7, 3.2, { y: 0.81 });
  // 시장 간판 천막 (상점 마커)
  const stallFlag = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  stallFlag.position.set(8.8, 3.2, -0.6); stallFlag.scale.setScalar(2.2); world.add(stallFlag); lanternGlows.push({ sp: stallFlag, base: 0.35 });

  campfire = new THREE.Group(); campfire.position.set(-7.2, 0, 5.6);
  const cauldron = cloneModel(LIB.props['cauldron']); cauldron.position.y = 0.28; campfire.add(cauldron);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b958a, roughness: 0.95 });
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), stoneMat);
    const a = i / 8 * TAU; s.position.set(Math.cos(a) * 0.72, 0.11, Math.sin(a) * 0.72);
    s.scale.set(1.15, 0.75, 1.0); s.rotation.y = a; s.castShadow = true; s.receiveShadow = true; campfire.add(s);
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa733, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 8), flameMat); flame.position.y = 0.42; campfire.add(flame); campfire.userData.flame = flame;
  const fl = new THREE.PointLight(0xff9a3c, 1.7, 13, 2); fl.position.set(0, 1.0, 0); campfire.add(fl); flickerLights.push({ light: fl, base: 1.7, speed: 9 });
  const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff9a3c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); fglow.position.y = 0.5; fglow.scale.setScalar(1.5); campfire.add(fglow); campfire.userData.glow = fglow;
  world.add(campfire); CIRCLES.push({ x: -7.2, z: 5.6, r: 1.05 });
  placeStatic('props', 'stool', -5.9, 6.1, { rotY: 0.4 });
  placeStatic('props', 'bench', -8.9, 6.3, { rotY: 0.75, collide: 0.9 });
  placeStatic('props', 'bucket_wooden_1', -7.6, 4.6, { rotY: 0.1 });
  placeStatic('props', 'barrel', -9.6, 4.2, { rotY: 0.3, collide: 0.45 });
  const emberGeo = new THREE.BufferGeometry();
  const N = 26, pos = new Float32Array(N * 3), data = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * TAU, r = Math.random() * 0.25;
    data.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: Math.random() * 1.6, vy: 0.5 + Math.random() * 0.9, sway: Math.random() * TAU });
    pos[i * 3] = -7.2 + data[i].x; pos[i * 3 + 1] = 0.4 + data[i].y; pos[i * 3 + 2] = 5.6 + data[i].z;
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const emberMat = new THREE.PointsMaterial({ map: TEX.spark, color: 0xffb046, size: 0.18, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const embers = new THREE.Points(emberGeo, emberMat); embers.frustumCulled = false; world.add(embers);
  fireEmbers.push({ points: embers, data, N });
  placeStatic('props', 'dummy', -3.4, 7.6, { rotY: -0.5, collide: 0.55 });
  placeStatic('props', 'anvil', -9.8, -0.6, { rotY: 0.7, collide: 0.6 });
  placeStatic('props', 'banner_2', -11.6, -0.4, { y: 2.4, rotY: Math.PI / 2, noGround: true });
}

/* ---------------------------------------------------------------- 자연 (오픈월드 4바이옴) */
function buildNature(){
  const treeTypes = ['common_tree_1', 'common_tree_3', 'common_tree_5', 'pine_1', 'pine_5'];
  const houses = [{ x: 0, z: -16.2, r: 6 }, { x: -15.2, z: -6.4, r: 5.8 }, { x: 15.6, z: -7.6, r: 4.4 }, { x: -13.4, z: 10.6, r: 4.4 }, { x: 13.6, z: 11.6, r: 4.4 }];
  function clearOfVillage(x, z, pad){
    pad = pad || 0;
    if (Math.hypot(x, z) < 10.8 + pad) return false;
    if (Math.abs(x) < 3.4 + pad && z > 9 && z < 48) return false;
    for (const h of houses) if (Math.hypot(x - h.x, z - h.z) < h.r + pad) return false;
    return true;
  }
  // 마을 바깥 숲 고리
  let placed = 0, tries = 0; const treeSpots = [];
  while (placed < 26 && tries < 400) {
    tries++;
    const a = srange(0, TAU), r = srange(21.5, 33);
    const x = Math.cos(a) * r + srange(-1, 1), z = Math.sin(a) * r + srange(-1, 1);
    if (!clearOfVillage(x, z, 1.8)) continue;
    if (treeSpots.some(s => Math.hypot(s.x - x, s.z - z) < 3.6)) continue;
    treeSpots.push({ x, z });
    const type = spick(treeTypes); const sc = type.startsWith('pine') ? srange(0.9, 1.3) : srange(0.85, 1.18);
    placeStatic('nature', type, x, z, { scale: sc, rotY: srange(0, TAU), sway: 0.012, collide: 0.45 }); placed++;
  }
  [[-17.6, 2.6, 'common_tree_3', 0.86], [17.4, 2.2, 'pine_5', 1.05], [-9.8, 13.6, 'common_tree_5', 0.92], [10.2, 15.2, 'common_tree_5', 0.88], [-18.6, 14.5, 'pine_1', 0.95], [18.4, 15.5, 'common_tree_1', 0.84]].forEach(t => {
    placeStatic('nature', t[2], t[0], t[1], { scale: t[3], rotY: srange(0, TAU), sway: 0.013, collide: 0.45 });
  });
  [[-7.4, -21.0, 'common_tree_3', 1.0], [7.2, -21.4, 'common_tree_1', 0.95], [-21.2, -13.2, 'pine_1', 1.0], [21.4, -14.0, 'common_tree_5', 0.92], [-20.4, 3.8, 'common_tree_3', 0.9], [20.2, 5.2, 'pine_5', 1.0], [-7.8, 22.8, 'common_tree_5', 0.95], [8.2, 23.2, 'pine_1', 0.95]].forEach(t => {
    placeStatic('nature', t[2], t[0], t[1], { scale: t[3], rotY: srange(0, TAU), sway: 0.013, collide: 0.45 });
  });

  // ---- 속삭임 숲: 빽빽한 나무 + 빛나는 버섯 + 열매 덤불 ----
  const forestC = ZONE_BY_ID.forest;
  for (let i = 0; i < 46; i++) {
    const a = srange(0, TAU), r = srange(3.5, 21);
    const x = forestC.x + Math.cos(a) * r, z = forestC.z + Math.sin(a) * r;
    if (Math.hypot(x - (-36), z - (-30)) < 3.2) continue;
    const type = spick(['pine_1', 'pine_5', 'common_tree_3', 'common_tree_5', 'common_tree_1']);
    placeStatic('nature', type, x, z, { scale: srange(0.95, 1.45), rotY: srange(0, TAU), sway: 0.014, collide: 0.45 });
  }
  for (let i = 0; i < 18; i++) {
    const a = srange(0, TAU), r = srange(2.2, 20);
    const x = forestC.x + Math.cos(a) * r, z = forestC.z + Math.sin(a) * r;
    const m = placeStatic('nature', srand() < 0.5 ? 'mushroom_laetiporus' : 'mushroom_common', x, z, { scale: srange(1.0, 1.9), rotY: srange(0, TAU) });
    if (m) {
      m.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(srand() < 0.5 ? '#4fd8ff' : '#ffe07a'); o.material.emissiveIntensity = 1.2; } });
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x6fe6ff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
      gs.position.y = 0.35; gs.scale.setScalar(1.1); m.add(gs); lanternGlows.push({ sp: gs, base: 0.28 });
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = srange(0, TAU), r = srange(2.5, 20);
    const x = forestC.x + Math.cos(a) * r, z = forestC.z + Math.sin(a) * r;
    placeStatic('nature', srand() < 0.6 ? 'bush_common_flowers' : 'bush_common', x, z, { scale: srange(0.75, 1.15), rotY: srange(0, TAU), sway: 0.02 });
  }
  for (let i = 0; i < 30; i++) {
    const a = srange(0, TAU), r = srange(2, 22);
    placeStatic('nature', spick(['fern_1', 'plant_1_big', 'grass_common_tall', 'grass_wispy_tall']), forestC.x + Math.cos(a) * r, forestC.z + Math.sin(a) * r, { scale: srange(0.5, 0.9), rotY: srange(0, TAU), sway: 0.035 });
  }

  // ---- 고대 언덕 & 유적: 아치·기둥·바닥 ----
  const ruinsC = ZONE_BY_ID.ruins;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.3;
    const x = ruinsC.x + Math.cos(a) * 8.6, z = ruinsC.z + Math.sin(a) * 8.6;
    placeStatic('village', 'wall_arch', x, z, { rotY: -a + Math.PI / 2, scale: 1.35, collide: 1.3 });
  }
  const pillarMat = new THREE.MeshStandardMaterial({ map: TEX.stone, color: 0xcfc6b2, roughness: 0.92 });
  [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5], [0, -9.5], [0, 9.5]].forEach(p => {
    const px = ruinsC.x + p[0], pz = ruinsC.z + p[1];
    const h = 2.4 + (Math.abs(p[0]) + Math.abs(p[1])) % 3 * 0.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, h, 10), pillarMat); col.position.set(px, h / 2, pz); col.castShadow = true; col.receiveShadow = true; world.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.15), pillarMat); cap.position.set(px, h + 0.1, pz); cap.castShadow = true; world.add(cap);
    CIRCLES.push({ x: px, z: pz, r: 0.65 });
  });
  for (let i = 0; i < 9; i++) {
    const a = srange(0, TAU), r = srange(0.5, 6.5);
    placeStatic('village', 'floor_uneven_brick', ruinsC.x + Math.cos(a) * r, ruinsC.z + Math.sin(a) * r, { rotY: srange(0, TAU), y: 0.045 });
  }
  // 유적 주변 언덕·바위·소나무
  for (let i = 0; i < 12; i++) {
    const a = srange(0, TAU), r = srange(12, 23);
    const x = ruinsC.x + Math.cos(a) * r, z = ruinsC.z + Math.sin(a) * r;
    if (srand() < 0.5) placeStatic('nature', 'rock_medium_1', x, z, { scale: srange(0.9, 1.7), rotY: srange(0, TAU), collide: 1.0 });
    else placeStatic('nature', srand() < 0.5 ? 'pine_5' : 'common_tree_5', x, z, { scale: srange(0.95, 1.4), rotY: srange(0, TAU), sway: 0.012, collide: 0.45 });
  }

  // ---- 달빛 연못: 바위·갈대·나무 ----
  const pondC = ZONE_BY_ID.pond;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + 0.2;
    const x = pondC.x + Math.cos(a) * 10.6, z = pondC.z + Math.sin(a) * 10.6;
    if (i % 2 === 0) placeStatic('nature', 'rock_medium_2', x, z, { scale: srange(0.6, 1.1), rotY: srange(0, TAU), collide: 0.8 });
    else placeStatic('nature', 'grass_wispy_tall', x, z, { scale: srange(0.8, 1.3), rotY: srange(0, TAU), sway: 0.04 });
  }
  for (let i = 0; i < 14; i++) {
    const a = srange(0, TAU), r = srange(13, 22);
    placeStatic('nature', spick(['common_tree_5', 'pine_1', 'common_tree_1']), pondC.x + Math.cos(a) * r, pondC.z + Math.sin(a) * r, { scale: srange(0.85, 1.3), rotY: srange(0, TAU), sway: 0.013, collide: 0.45 });
  }
  for (let i = 0; i < 10; i++) placeStatic('nature', 'flower_4_group', pondC.x + srange(-8, 8), pondC.z + srange(11, 13), { scale: 0.45, rotY: srange(0, TAU), sway: 0.03 });

  // ---- 마을/들판 꽃·풀 ----
  const flowers = ['flower_3_single', 'flower_3_single', 'flower_4_group', 'flower_4_group', 'clover_1', 'clover_1', 'fern_1', 'plant_1_big'];
  for (let i = 0; i < 54; i++) {
    const a = srange(0, TAU), r = srange(10.6, 24);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clearOfVillage(x, z, 0.1)) continue;
    if (Math.hypot(x, z - 14) < 2.2) continue;
    const roll = srand();
    let name, sc;
    if (roll < 0.42) { name = spick(['grass_common_short', 'grass_common_tall', 'grass_common_tall', 'grass_wispy_tall']); sc = srange(0.3, 0.5); }
    else if (roll < 0.78) { name = spick(['flower_3_single', 'flower_3_single', 'flower_4_group', 'flower_4_group', 'clover_1', 'fern_1', 'plant_1_big']); sc = srange(0.28, 0.46); }
    else if (roll < 0.9) { name = 'mushroom_common'; sc = srange(0.8, 1.25); }
    else { name = spick(['pebble_round_1', 'pebble_square_1', 'mushroom_laetiporus']); sc = srange(0.6, 0.9); }
    if (name === 'fern_1' || name === 'plant_1_big') sc *= 0.55;
    placeStatic('nature', name, x, z, { scale: sc, rotY: srange(0, TAU), sway: name.indexOf('flower') === 0 || name.indexOf('grass') === 0 || name === 'clover_1' || name === 'plant_1_big' ? 0.035 : 0 });
  }
  [[-2.6, 9.6, 'flower_4_group', 0.42], [2.8, 9.8, 'flower_3_single', 0.4], [-9.9, 1.6, 'flower_4_group', 0.4], [4.2, -8.9, 'flower_3_single', 0.4], [-4.4, -8.6, 'clover_1', 0.42], [10.8, -4.4, 'bush_common_flowers', 0.55]].forEach(f => {
    placeStatic('nature', f[2], f[0], f[1], { scale: f[3], rotY: srange(0, TAU), sway: 0.03 });
  });

  buildTerrain();
  buildFarForest();
  buildVillageLife();
  buildInstancedFlora();
}

/* ---------------------------------------------------------------- InstancedMesh 풀숲·들꽃 */
function buildInstancedFlora(){
  const rnd = (() => { let s = 1234567; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
  function scatter(count, rMin, rMax, filter){
    const out = []; let tries = 0;
    while (out.length < count && tries < count * 12) {
      tries++;
      const a = rnd() * TAU, r = rMin + Math.sqrt(rnd()) * (rMax - rMin);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x, z) < 10.4) continue;
      if (Math.abs(x) < 2.3 && z > 9) continue;
      if (Math.hypot(x + 36, z - 32) < 10.2) continue;
      if (Math.hypot(x - 36, z + 32) < 7.5) continue;
      if (filter && !filter(x, z)) continue;
      out.push({ x, z });
    }
    return out;
  }
  const plane = new THREE.PlaneGeometry(1, 1);
  // 풀숲 (교차 2장)
  const grassMat = new THREE.MeshStandardMaterial({ map: TEX.grassTuft, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });
  const gSpots = scatter(1150, 10.5, 58, (x, z) => !(Math.hypot(x - 8.8, z + 0.6) < 2.2) && !(Math.hypot(x, z + 16.2) < 5));
  const gInst = new THREE.InstancedMesh(new THREE.BufferGeometry(), grassMat, gSpots.length * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler();
  let gi = 0;
  const col = new THREE.Color();
  gSpots.forEach(s => {
    const s1 = 0.5 + rnd() * 0.85;
    for (let k = 0; k < 2; k++) {
      e.set(0, rnd() * Math.PI + (k ? Math.PI / 2 : 0), 0); q.setFromEuler(e);
      v.set(s.x, 0.24 * s1, s.z); sc.set(s1, s1, s1);
      m4.compose(v, q, sc); gInst.setMatrixAt(gi, m4);
      col.setHSL(0.27 + rnd() * 0.06, 0.45 + rnd() * 0.2, 0.42 + rnd() * 0.16); gInst.setColorAt(gi, col); gi++;
    }
  });
  gInst.geometry = plane; gInst.instanceMatrix.needsUpdate = true; if (gInst.instanceColor) gInst.instanceColor.needsUpdate = true;
  gInst.frustumCulled = false; gInst.castShadow = false; gInst.receiveShadow = false; world.add(gInst);
  // 들꽃 3색
  [0xffc6d8, 0xffe36a, 0xc9b4ff].forEach((c, ci) => {
    const fm = new THREE.MeshBasicMaterial({ map: TEX.flowerTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: c });
    const spots = scatter(120, 10.5, 54);
    const inst = new THREE.InstancedMesh(plane, fm, spots.length);
    spots.forEach((s, i) => {
      const s1 = 0.32 + rnd() * 0.3; e.set(0, rnd() * Math.PI, 0); q.setFromEuler(e); v.set(s.x, 0.24 * s1, s.z); sc.set(s1, s1, s1);
      m4.compose(v, q, sc); inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; world.add(inst);
  });
}

/* ---------------------------------------------------------------- 언덕 지형과 원경 숲 */
function buildTerrain(){
  const hillGeo = new THREE.SphereGeometry(1, 16, 10);
  function hill(x, z, sx, sy, sz, color, rotY){
    const m = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }));
    m.position.set(x, -sy * 0.34, z); m.scale.set(sx, sy, sz); m.rotation.y = rotY || 0;
    world.add(m);
  }
  const innerCols = [0x5f9c40, 0x57943a, 0x69a648, 0x529038, 0x70aa4c, 0x5a9640];
  // 바깥 완만한 풀언덕 (r 66~86)
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + srange(-0.08, 0.08); const d = srange(68, 88);
    hill(Math.cos(a) * d, Math.sin(a) * d, srange(11, 17), srange(3.8, 7.5), srange(10, 15), spick(innerCols), srange(0, TAU));
  }
  const farCols = [0x46834a, 0x3f7a4c, 0x4d874a, 0x3a7248];
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + srange(-0.1, 0.1); const d = srange(96, 126);
    hill(Math.cos(a) * d, Math.sin(a) * d, srange(20, 30), srange(9, 16), srange(18, 27), spick(farCols), srange(0, TAU));
  }
  const ridgeCols = [0x1b4658, 0x1e4f4c, 0x173d52, 0x22545a];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + srange(-0.07, 0.07); const d = srange(150, 190);
    hill(Math.cos(a) * d, Math.sin(a) * d, srange(32, 52), srange(18, 34), srange(30, 48), spick(ridgeCols), srange(0, TAU));
  }
  // 오픈월드 사이사이 작은 풀언덕 (시야 확 트이게)
  [[-22, 22, 8, 1.6, 7], [22, 22, 9, 1.8, 8], [-18, -32, 7, 1.4, 7], [16, -36, 8, 1.6, 7], [46, -8, 10, 2.2, 9], [-46, -6, 10, 2.0, 9], [24, 42, 9, 1.5, 8], [-24, 46, 8, 1.5, 7], [46, 18, 9, 1.7, 8], [-52, 14, 9, 1.8, 8]].forEach(h => hill(h[0], h[1], h[2], h[3], h[4], spick(innerCols), srange(0, TAU)));
}

function buildFarForest(){
  const types = ['pine_5', 'pine_5', 'pine_5', 'common_tree_5', 'common_tree_5', 'pine_1'];
  const spots = [];
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * TAU + srange(-0.06, 0.06); const r = srange(66, 82);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 4 && z > 40) continue;
    spots.push({ x, z, s: srange(1.1, 1.7), t: spick(types) });
  }
  for (let i = 0; i < 22; i++) {
    const a = srange(0, TAU), r = srange(70, 92);
    spots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: srange(1.2, 1.8), t: spick(types) });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  types.forEach(t => {
    const list = spots.filter(s => s.t === t); if (!list.length) return;
    const gltf = LIB.nature[t]; if (!gltf) return;
    const tmpl = gltf.scene; tmpl.updateMatrixWorld(true);
    const parts = []; tmpl.traverse(o => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, local: o.matrixWorld.clone() }); });
    parts.forEach(part => {
      const inst = new THREE.InstancedMesh(part.geo, part.mat, list.length);
      inst.castShadow = false; inst.receiveShadow = false; inst.frustumCulled = false;
      list.forEach((s, i) => { q.setFromAxisAngle(up, srange(0, TAU)); v.set(s.x, 0, s.z); sc.set(s.s, s.s, s.s); m4.compose(v, q, sc).multiply(part.local); inst.setMatrixAt(i, m4); });
      inst.instanceMatrix.needsUpdate = true; world.add(inst);
    });
  });
}

function buildVillageLife(){
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.85, metalness: 0 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffe6a6, emissive: 0xffb347, emissiveIntensity: 1.2, roughness: 0.5, metalness: 0 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3c2a18, roughness: 0.8, metalness: 0 });
  const lampSpots = [[-7.8, 7.8], [7.8, 7.8], [-7.8, -7.8], [7.8, -7.8], [5.4, 13.0], [-21, -13], [20, -14], [-19, 16], [-30, 24], [30, -24], [0, 30], [12, 18]];
  lampSpots.forEach(p => {
    const x = p[0], z = p[1];
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), postMat); pole.position.y = 1.1; pole.castShadow = true; g.add(pole);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.25), lanternMat); glow.position.y = 2.16; g.add(glow);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), capMat); head.position.y = 2.37; head.castShadow = true; g.add(head);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.3), capMat); base.position.y = 1.97; g.add(base);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 4), capMat); top.position.y = 2.62; top.rotation.y = Math.PI / 4; g.add(top);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.y = 2.16; sp.scale.setScalar(1.8); g.add(sp); lanternGlows.push({ sp, base: 0.3 });
    world.add(g); CIRCLES.push({ x, z, r: 0.26 });
  });
  // 마을·숲·들판 꽃 보강
  [[-10.4, 4.0, 'flower_4_group', 0.45], [-9.8, 8.6, 'flower_3_single', 0.42], [9.6, 8.8, 'flower_4_group', 0.45], [10.6, 2.4, 'flower_3_single', 0.4],
   [-5.8, -11.4, 'flower_4_group', 0.44], [5.6, -11.2, 'flower_3_single', 0.42], [-11.8, -1.8, 'bush_common_flowers', 0.62], [12.0, -2.2, 'bush_common_flowers', 0.62],
   [-6.2, 20.4, 'flower_4_group', 0.5], [6.4, 20.2, 'flower_3_single', 0.46], [-4.4, 16.4, 'clover_1', 0.44], [4.2, 16.8, 'flower_3_single', 0.4],
   [-19.0, 8.8, 'bush_common_flowers', 0.7], [18.8, 9.4, 'bush_common_flowers', 0.7], [-19.4, -14.2, 'bush_common', 0.8], [19.6, -14.8, 'bush_common', 0.8],
   [1.8, -11.0, 'flower_4_group', 0.4], [-1.4, -10.8, 'flower_3_single', 0.38]].forEach(f => {
    placeStatic('nature', f[2], f[0], f[1], { scale: f[3], rotY: srange(0, TAU), sway: 0.03 });
  });
  // 빠른 이동 표지판
  SIGNPOSTS.forEach(sp => {
    const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 8), postMat); pole.position.y = 0.95; pole.castShadow = true; g.add(pole);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xc99a55, roughness: 0.85 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.08), bMat); b1.position.set(0.22, 1.62, 0.05); b1.rotation.z = -0.08; b1.castShadow = true; g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.08), bMat); b2.position.set(-0.18, 1.28, -0.05); b2.rotation.z = 0.1; b2.castShadow = true; g.add(b2);
    world.add(g); CIRCLES.push({ x: sp.x, z: sp.z, r: 0.22 });
  });
}

/* ---------------------------------------------------------------- 공중 꽃가루 / 반딧불 */
let pollen = null;
function buildPollen(){
  const N = 300;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) {
    seed.push({ r: 3 + Math.random() * 44, y: Math.random() * 8, w: 0.3 + Math.random() * 0.8 });
    const a = Math.random() * TAU;
    pos[i * 3] = Math.cos(a) * seed[i].r; pos[i * 3 + 1] = seed[i].y; pos[i * 3 + 2] = Math.sin(a) * seed[i].r;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: TEX.spark, color: 0xffe08a, size: 0.21, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  pollen = new THREE.Points(geo, mat); pollen.frustumCulled = false; scene.add(pollen);
}

/* ---------------------------------------------------------------- 내 집 실내 (별도 그룹) */
const HOUSE_HOTSPOTS = [];
let interiorFire = null, interiorLights = [], interiorTrophies = [], interiorHide = [];
function buildInterior(){
  const G = interiorGroup;
  const woodMat = new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xd9a86e, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x6a4324, roughness: 0.85 });
  const plasterMat = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xfff0d2, roughness: 0.95 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.9 }));
  base.position.set(0, -0.32, 2.2); G.add(base);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), woodMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), new THREE.MeshStandardMaterial({ color: 0xa83a2e, roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.02, 0.2); G.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.5, 32), new THREE.MeshStandardMaterial({ color: 0xf0c86a, roughness: 0.9 })); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0.2, 0.025, 0.2); G.add(rug2);
  // 벽 4면 (두께 있는 박스)
  const wall = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plasterMat); m.position.set(x, y, z); m.receiveShadow = true; G.add(m); return m; };
  wall(13.6, 4, 0.3, 0, 2, -5.5); const frontWall = wall(13.6, 4, 0.3, 0, 2, 5.5); wall(0.3, 4, 11.3, -6.5, 2, 0); wall(0.3, 4, 11.3, 6.5, 2, 0);
  // 나무 기둥 빔
  [-5.2, -1.8, 1.8, 5.2].forEach(x => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), darkWood); b.position.set(x, 1.9, -5.3); G.add(b); });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(13, 0.26, 0.3), darkWood); beam.position.set(0, 3.7, 0); G.add(beam);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 11.4), new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.95, side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.9; G.add(ceil); interiorHide.push(frontWall, ceil);
  // 창문 (따뜻한 빛)
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  [[-3.2, -5.32], [3.2, -5.32]].forEach(p => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), winMat); w.position.set(p[0], 2.2, p[1]); G.add(w); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.08), darkWood); fr.position.set(p[0], 2.2, p[1] - 0.03); G.add(fr); });
  // 벽난로
  const fp = new THREE.Group(); fp.position.set(-5.0, 0, -4.7);
  const fpStone = new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.95 });
  const fpBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.9), fpStone); fpBase.position.y = 1.25; fpBase.castShadow = true; fp.add(fpBase);
  const fpHole = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 0.2), new THREE.MeshBasicMaterial({ color: 0x1a0a04 })); fpHole.position.set(0, 0.72, 0.42); fp.add(fpHole);
  const fpFire = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 8), new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); fpFire.position.set(0, 0.62, 0.5); fp.add(fpFire);
  const fpGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffa040, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); fpGlow.position.set(0, 0.85, 0.6); fpGlow.scale.setScalar(2.6); fp.add(fpGlow);
  const fpLight = new THREE.PointLight(0xff8a3a, 2.4, 15, 2); fpLight.position.set(0, 1.1, 0.9); fp.add(fpLight);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 1.0), darkWood); mantel.position.set(0, 2.55, 0.1); fp.add(mantel);
  G.add(fp); interiorFire = { flame: fpFire, glow: fpGlow, light: fpLight };
  flickerLights.push({ light: fpLight, base: 2.4, speed: 11 });
  // 침대
  const bed = new THREE.Group(); bed.position.set(3.6, 0, -3.5);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 2.3), darkWood); bedFrame.position.y = 0.28; bedFrame.castShadow = true; bed.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 2.14), new THREE.MeshStandardMaterial({ color: 0xfff6e2, roughness: 0.9 })); mattress.position.y = 0.58; bed.add(mattress);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.3), new THREE.MeshStandardMaterial({ color: 0xc8453a, roughness: 0.92 })); blanket.position.set(0, 0.74, 0.36); bed.add(blanket);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.45), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); pillow.position.set(0, 0.78, -0.78); bed.add(pillow);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.16), darkWood); headboard.position.set(0, 0.9, -1.12); headboard.castShadow = true; bed.add(headboard);
  G.add(bed);
  // 옷장 + 거울
  const wd = new THREE.Group(); wd.position.set(6.05, 0, 0.4); wd.rotation.y = -Math.PI / 2;
  const wdBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.5, 0.72), darkWood); wdBody.position.y = 1.25; wdBody.castShadow = true; wd.add(wdBody);
  [-0.43, 0.43].forEach(x => { const d = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.2, 0.08), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x8a5a2e, roughness: 0.8 })); d.position.set(x, 1.3, 0.38); wd.add(d); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.7, roughness: 0.3 })); kn.position.set(x + (x < 0 ? 0.28 : -0.28), 1.3, 0.44); wd.add(kn); });
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), new THREE.MeshStandardMaterial({ color: 0xcfeeff, emissive: 0x4a7aa8, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.8 })); mirror.position.set(0, 1.65, 0.41); wd.add(mirror);
  G.add(wd);
  // 트로피 선반
  const shelf = new THREE.Group(); shelf.position.set(-6.25, 0, 1.0); shelf.rotation.y = Math.PI / 2;
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.16), darkWood); sBack.position.y = 1.5; shelf.add(sBack);
  [0.75, 1.45, 2.15].forEach(y => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.5), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xc99a55 })); b.position.set(0, y, 0.28); b.castShadow = true; shelf.add(b); });
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 4), colI = i % 4;
    const isCup = i % 3 === 0;
    const t = new THREE.Mesh(isCup ? new THREE.CylinderGeometry(0.14, 0.09, 0.24, 10) : new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd45e, emissive: 0xffa020, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 }));
    t.position.set(-0.9 + colI * 0.6, [0.75, 1.45, 2.15][row] + 0.2, 0.3); t.visible = false; shelf.add(t); interiorTrophies.push(t);
  }
  G.add(shelf);
  // 테이블·의자·랜턴
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 16), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb07a44 })); table.position.set(-1.6, 0.95, 2.6); table.castShadow = true; G.add(table);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 10), darkWood); leg.position.set(-1.6, 0.45, 2.6); G.add(leg);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.5, 12), darkWood); stool.position.set(-0.4, 0.25, 2.9); G.add(stool);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0xffe7a3, emissive: 0xffb347, emissiveIntensity: 0.6 })); cup.position.set(-1.6, 1.1, 2.6); G.add(cup);
  const hang = new THREE.Group(); hang.position.set(0, 3.1, -0.4);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), darkWood); cord.position.y = 0.35; hang.add(cord);
  const lant = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.36), new THREE.MeshStandardMaterial({ color: 0xffe6a6, emissive: 0xffb347, emissiveIntensity: 1.4 })); lant.position.y = -0.1; hang.add(lant);
  const hglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); hglow.position.y = -0.1; hglow.scale.setScalar(3.6); hang.add(hglow);
  const hlight = new THREE.PointLight(0xffc070, 1.5, 14, 2); hlight.position.y = -0.3; hang.add(hlight); G.add(hang);
  // 출입문
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.2), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x8a5a2e, roughness: 0.8 })); door.position.set(0, 1.35, 5.32); G.add(door);
  const matExit = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); matExit.rotation.x = -Math.PI / 2; matExit.position.set(0, 0.04, 4.2); G.add(matExit);
  const exitArrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe08a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); exitArrow.position.set(0, 0.6, 4.3); exitArrow.scale.setScalar(1.6); G.add(exitArrow);
  const doorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe2a0, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); doorGlow.position.set(0, 1.5, 5.1); doorGlow.scale.setScalar(2.6); G.add(doorGlow); interiorHide.push(door, doorGlow);
  // 따뜻한 실내 보조 조명
  const fill = new THREE.PointLight(0xffd9a0, 0.9, 18, 2); fill.position.set(1.5, 2.6, 1.5); G.add(fill); interiorLights.push(fill);
  // 상호작용 지점
  HOUSE_HOTSPOTS.push({ id: 'bed', x: 3.6, z: -1.9, label: '휴식!', r: 1.9 });
  HOUSE_HOTSPOTS.push({ id: 'wardrobe', x: 5.0, z: 0.4, label: '옷장!', r: 1.9 });
  HOUSE_HOTSPOTS.push({ id: 'shelf', x: -5.3, z: 1.0, label: '도감!', r: 1.9 });
  HOUSE_HOTSPOTS.push({ id: 'exit', x: 0, z: 4.2, label: '나가기!', r: 1.8 });
}

/* ---------------------------------------------------------------- 이펙트 시스템 (v4: 3단 검기·스파크·충격파·포효 빔) */
const FX = { puffs: [], bursts: [], rings: [], slashes: [], orbs: [], beams: [], icons: [] };

function spawnPuff(x, y, z, opt){
  opt = opt || {};
  const n = opt.count || 1;
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: TEX.dust, color: opt.color || 0xf6ead2, transparent: true, opacity: opt.opacity || 0.55, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.position.set(x + rand(-0.15, 0.15), y + rand(0, 0.1), z + rand(-0.15, 0.15));
    const sc = (opt.size || 0.35) * rand(0.8, 1.2); s.scale.setScalar(sc); scene.add(s);
    FX.puffs.push({ s, life: 0, dur: opt.dur || 0.5, sc0: sc, sc1: sc * (opt.grow || 2.4), vy: opt.vy != null ? opt.vy : 0.4, vx: rand(-0.5, 0.5), vz: rand(-0.5, 0.5), op: opt.opacity || 0.55 });
  }
}
function spawnBurst(x, y, z, color, opt){
  opt = opt || {};
  const n = opt.count || 18;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    const a = Math.random() * TAU, e = rand(-0.35, 1.0), sp = (opt.speed || 5.6) * rand(0.45, 1.0);
    vel.push((Math.cos(a) * sp * 0.7) + (opt.dir ? opt.dir.x * sp * 0.6 : 0), (e * sp * 0.9) + (opt.up || 1.3), (Math.sin(a) * sp * 0.7) + (opt.dir ? opt.dir.z * sp * 0.6 : 0));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: TEX.spark, color: color || 0xfff0b0, size: opt.size || 0.26, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  FX.bursts.push({ pts, vel, life: 0, dur: opt.dur || 0.45, size: opt.size || 0.26, grav: opt.grav == null ? 7.5 : opt.grav });
}
function spawnRing(x, z, opt){
  opt = opt || {};
  const geo = new THREE.RingGeometry(0.72, 1.0, 44);
  const mat = new THREE.MeshBasicMaterial({ color: opt.color || 0xffe7a3, transparent: true, opacity: opt.opacity || 0.9, depthWrite: false, blending: opt.normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, opt.y != null ? opt.y : 0.08, z);
  m.scale.setScalar(opt.r0 || 0.5); scene.add(m);
  FX.rings.push({ m, life: 0, dur: opt.dur || 0.45, r0: opt.r0 || 0.5, r1: opt.r1 || 2.4, op: opt.opacity || 0.9 });
}
function spawnBeam(x, z, color, opt){
  opt = opt || {};
  const geo = new THREE.CylinderGeometry(opt.r || 0.6, opt.r || 0.8, opt.h || 16, 16, 1, true);
  const mat = new THREE.MeshBasicMaterial({ color: color || 0xffd45e, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.position.set(x, (opt.h || 16) / 2, z); scene.add(m);
  const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: color || 0xffd45e, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  gs.position.set(x, 0.8, z); gs.scale.setScalar(4.2); scene.add(gs);
  FX.beams.push({ m, gs, life: 0, dur: opt.dur || 2.6, r: opt.r || 0.7 });
}

/* 검기 크레센트 — additive 발광 + 3단 색(금→주황→진홍) + 잔상 페이드 */
const SLASH_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const SLASH_FS = 'uniform vec3 uColor; uniform float uOpacity; uniform float uProgress; varying vec2 vUv; void main(){ float g = pow(smoothstep(0.0, 1.0, vUv.y), 2.0); float ends = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.82, vUv.x); float core = smoothstep(0.76, 0.98, vUv.y); float sweep = 1.0 - smoothstep(uProgress, uProgress + 0.28, vUv.x); float a = clamp((g * ends * 0.9 + core * ends * 0.72) * uOpacity * sweep, 0.0, 0.95); vec3 col = mix(uColor, vec3(1.0, 0.985, 0.93), core * 0.78) * 1.22; gl_FragColor = vec4(col, a); }';
function makeSlashGeo(r0, r1, arc, seg, taper){
  const N = seg || 30; const pos = [], uv = [], idx = [];
  const thick = r1 * (taper || 0.28);
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = -arc / 2 + arc * t;
    const tap = 1 - Math.pow(Math.abs(t - 0.5) * 2, 1.7);
    const rout = r1 * (0.94 + 0.06 * Math.sin(t * Math.PI));
    const rin = Math.max(r0, rout - thick * tap - 0.02);
    const sx = Math.sin(a), cy = Math.cos(a);
    pos.push(sx * rin, cy * rin, 0, sx * rout, cy * rout, 0); uv.push(t, 0, t, 1);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
function spawnSlash(cfg){
  const group = new THREE.Group();
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  const dir = cfg.dir || 1;
  const stage = cfg.stage || (cfg.heavy ? 2 : 0);
  const grow = stage === 2 ? 1.12 : stage === 1 ? 1.06 : 1.0;
  const baseR = Math.max(1.25, cfg.range * 0.44) * grow;
  const defs = stage === 2 ? [
    { r1: baseR * 1.18, arc: 2.85, op: 1.0, tilt: -0.74, spin: 1.5, th: 0.34, col: cfg.color, delay: 0 },
    { r1: baseR * 1.0, arc: 2.45, op: 0.92, tilt: 0.82, spin: -1.3, th: 0.27, col: 0xffc24a, delay: 0.035 },
    { r1: baseR * 0.78, arc: 1.95, op: 0.85, tilt: -0.32, spin: 1.75, th: 0.24, col: 0xfff0c0, delay: 0.07 },
    { r1: baseR * 0.6, arc: 1.65, op: 0.95, tilt: 0.08, spin: 2.1, th: 0.4, col: 0xffffff, delay: 0.015 }
  ] : stage === 1 ? [
    { r1: baseR * 1.08, arc: 2.4, op: 1.0, tilt: -0.72, spin: 1.5, th: 0.32, col: cfg.color, delay: 0 },
    { r1: baseR * 0.86, arc: 2.0, op: 0.72, tilt: 0.55, spin: -1.15, th: 0.24, col: 0xffe9a8, delay: 0.03 },
    { r1: baseR * 0.62, arc: 1.6, op: 0.8, tilt: 0.12, spin: 1.9, th: 0.3, col: 0xfff6dc, delay: 0.01 }
  ] : [
    { r1: baseR, arc: 2.15, op: 1.0, tilt: dir > 0 ? -0.7 : 0.7, spin: dir > 0 ? 1.45 : -1.45, th: 0.31, col: cfg.color, delay: 0 },
    { r1: baseR * 0.8, arc: 1.75, op: 0.62, tilt: dir > 0 ? -0.4 : 0.4, spin: dir > 0 ? 1.2 : -1.2, th: 0.23, col: 0xfff3cf, delay: 0.02 }
  ];
  const maxR = Math.max.apply(null, defs.map(d => d.r1));
  group.position.set(player.pos.x + fx * 1.0, 1.18 + player.y - maxR * 0.8, player.pos.z + fz * 1.0);
  const tcx = camera.position.x - group.position.x, tcz = camera.position.z - group.position.z;
  group.rotation.y = Math.atan2(tcx, tcz);
  const meshes = [];
  defs.forEach((L, i) => {
    const geo = makeSlashGeo(0.24, L.r1, L.arc, 36, L.th);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(L.col) }, uOpacity: { value: 0 }, uProgress: { value: 0 } },
      vertexShader: SLASH_VS, fragmentShader: SLASH_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(geo, mat); m.rotation.z = L.tilt; m.position.z = i * 0.06; m.renderOrder = 8;
    group.add(m); meshes.push({ m, baseOp: L.op, tilt: L.tilt, spin: L.spin, delay: L.delay });
  });
  scene.add(group);
  FX.slashes.push({ group, meshes, life: 0, dur: cfg.dur || 0.3, heavy: cfg.heavy, stage });
  // 검기 반짝 잔상 스파크
  const sparks = stage === 2 ? 36 : stage === 1 ? 22 : 13;
  for (let i = 0; i < sparks; i++) {
    const a = player.facing + rand(-cfg.arc / 2, cfg.arc / 2), r = rand(1.0, cfg.range * 0.9);
    spawnBurst(player.pos.x + Math.sin(a) * r, 0.9 + rand(0, 0.8), player.pos.z + Math.cos(a) * r, i % 3 === 0 ? 0xfff6dc : cfg.color, { count: 2, speed: 1.9, dur: 0.36, size: 0.17, grav: 1.6, up: 0.5 });
  }
  if (stage === 2) {
    // 화이트-핫 중심 섬광
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xfff2d6, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
    fl.position.set(player.pos.x + fx * 1.7, 1.15, player.pos.z + fz * 1.7); fl.scale.setScalar(4.2); scene.add(fl);
    FX.icons.push({ s: fl, life: 0, dur: 0.26, sc0: 1.4, sc1: 5.2, op: 0.95, fade: true });
  }
}
function spawnFan(x, y, z, dir, color, count){
  const n = count || 16;
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    const base = Math.atan2(dir.x, dir.z), a = base + rand(-0.7, 0.7), sp = rand(4.2, 9.6);
    vel.push(Math.sin(a) * sp, rand(0.6, 3.6), Math.cos(a) * sp);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: TEX.spark, color: color || 0xfff0b0, size: 0.24, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  FX.bursts.push({ pts, vel, life: 0, dur: 0.5, size: 0.24, grav: 8.5 });
}
function triggerCritFlash(){ const el = $('#critFlash'); if (!el) return; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
function spawnCaptureOrb(from, to, cb){
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd45e, emissive: 0xffa620, emissiveIntensity: 1.4, roughness: 0.3 })); g.add(ball);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(0.9); g.add(glow);
  g.position.set(from.x, from.y, from.z); scene.add(g);
  FX.orbs.push({ g, from: { x: from.x, y: from.y, z: from.z }, to: { x: to.x, y: to.y, z: to.z }, life: 0, dur: 0.38, cb });
}

function spawnDamage(x, y, z, text, cls){
  const el = document.createElement('div');
  el.className = 'dmg' + (cls ? ' ' + cls : '');
  el.textContent = text;
  const p = project(x, y, z);
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  $('#fxLayer').appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 820);
}

function updateFX(dt, t){
  for (let i = FX.puffs.length - 1; i >= 0; i--) {
    const p = FX.puffs[i]; p.life += dt; const k = p.life / p.dur;
    if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); FX.puffs.splice(i, 1); continue; }
    p.s.scale.setScalar(lerp(p.sc0, p.sc1, 1 - Math.pow(1 - k, 2)));
    p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += p.vy * dt;
    p.s.material.opacity = p.op * (1 - k) * (1 - k * 0.3);
  }
  for (let i = FX.bursts.length - 1; i >= 0; i--) {
    const b = FX.bursts[i]; b.life += dt; const k = b.life / b.dur;
    if (k >= 1) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); FX.bursts.splice(i, 1); continue; }
    const arr = b.pts.geometry.attributes.position.array;
    for (let j = 0; j < b.vel.length / 3; j++) {
      b.vel[j * 3 + 1] -= b.grav * dt;
      arr[j * 3] += b.vel[j * 3] * dt; arr[j * 3 + 1] += b.vel[j * 3 + 1] * dt; arr[j * 3 + 2] += b.vel[j * 3 + 2] * dt;
    }
    b.pts.geometry.attributes.position.needsUpdate = true;
    b.pts.material.opacity = 1 - k; b.pts.material.size = b.size * (1 - 0.45 * k);
  }
  for (let i = FX.rings.length - 1; i >= 0; i--) {
    const r = FX.rings[i]; r.life += dt; const k = r.life / r.dur;
    if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); FX.rings.splice(i, 1); continue; }
    r.m.scale.setScalar(lerp(r.r0, r.r1, 1 - Math.pow(1 - k, 2.2))); r.m.material.opacity = r.op * (1 - k);
  }
  for (let i = FX.slashes.length - 1; i >= 0; i--) {
    const s = FX.slashes[i]; s.life += dt; const k = s.life / s.dur;
    if (k >= 1) { scene.remove(s.group); s.meshes.forEach(o => { o.m.geometry.dispose(); o.m.material.dispose(); }); FX.slashes.splice(i, 1); continue; }
    const ease = 1 - Math.pow(1 - k, 2.2);
    s.group.scale.setScalar(lerp(0.86, 1.18, ease));
    s.meshes.forEach((o) => {
      const kk = clamp((k - (o.delay || 0)) / Math.max(0.05, 1 - (o.delay || 0)), 0, 1);
      o.m.rotation.z = o.tilt + o.spin * (ease - 0.25);
      o.m.material.uniforms.uProgress.value = Math.min(1, kk * 1.9);
      const op = kk < 0.1 ? 0.75 + 0.25 * (kk / 0.1) : (kk < 0.5 ? 1 : Math.pow(1 - (kk - 0.5) / 0.5, 1.1));
      o.m.material.uniforms.uOpacity.value = o.baseOp * op;
    });
  }
  for (let i = FX.orbs.length - 1; i >= 0; i--) {
    const o = FX.orbs[i]; o.life += dt; const k = clamp(o.life / o.dur, 0, 1);
    const x = lerp(o.from.x, o.to.x, k), z = lerp(o.from.z, o.to.z, k), y = lerp(o.from.y, o.to.y, k) + Math.sin(k * Math.PI) * 1.4;
    o.g.position.set(x, y, z); o.g.rotation.y += dt * 12;
    if (k >= 1) { scene.remove(o.g); o.g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); FX.orbs.splice(i, 1); if (o.cb) o.cb(); }
  }
  for (let i = FX.beams.length - 1; i >= 0; i--) {
    const b = FX.beams[i]; b.life += dt; const k = b.life / b.dur;
    if (k >= 1) { scene.remove(b.m); scene.remove(b.gs); b.m.geometry.dispose(); b.m.material.dispose(); FX.beams.splice(i, 1); continue; }
    const a = k < 0.12 ? k / 0.12 : Math.pow(1 - (k - 0.12) / 0.88, 1.4);
    b.m.material.opacity = 0.7 * a; b.gs.material.opacity = 0.8 * a;
    b.m.scale.set(1 + 0.2 * Math.sin(t * 8), 1, 1 + 0.2 * Math.sin(t * 8));
  }
  for (let i = FX.icons.length - 1; i >= 0; i--) {
    const ic = FX.icons[i]; ic.life += dt; const k = ic.life / ic.dur;
    if (k >= 1) { scene.remove(ic.s); if (ic.s.material) ic.s.material.dispose(); FX.icons.splice(i, 1); continue; }
    ic.s.scale.setScalar(lerp(ic.sc0, ic.sc1, 1 - Math.pow(1 - k, 2))); ic.s.material.opacity = ic.op * (1 - k) * (1 - k * 0.3);
  }
}

/* ---------------------------------------------------------------- 영웅 & 무기 (KayKit Adventurers, CC0) */
const HEROES = {
  knight: { file: 'knight', name: '철갑 기사', short: '기사', role: '공격형', speed: 1.0, scale: 0.76, icon: 'sword' },
  barbarian: { file: 'barbarian', name: '광전사', short: '광전사', role: '돌격형', speed: 1.05, scale: 0.78, icon: 'axe' },
  mage: { file: 'mage', name: '별빛 마법사', short: '마법사', role: '균형형', speed: 1.0, scale: 0.66, icon: 'staff' },
  rogue_hooded: { file: 'rogue_hooded', name: '그림자 도적', short: '도적', role: '민첩형', speed: 1.09, scale: 0.84, icon: 'dagger' }
};
const WEAPONS = [
  { id: 'sword_1handed', name: '기사 검', dmg: 0, speed: 1.0 },
  { id: 'sword_2handed', name: '대검', dmg: 8, speed: 0.97 },
  { id: 'axe_1handed', name: '전투 도끼', dmg: 5, speed: 1.0 },
  { id: 'axe_2handed', name: '대도끼', dmg: 13, speed: 0.95 },
  { id: 'staff', name: '마법 지팡이', dmg: 4, speed: 1.02 },
  { id: 'dagger', name: '단검', dmg: 2, speed: 1.1 }
];
const WEAPON_BY_ID = {}; WEAPONS.forEach(w => WEAPON_BY_ID[w.id] = w);
const GLOW_COLORS = [0xffffff, 0xffe08a, 0xffb347, 0xff7a3c, 0xff4a6a, 0x6fe6ff];
const HERO_ICON = {
  sword: '<path d="M28 10l4-1-1 4-15 15-4 1 1-4z" fill="#ffe7a3" stroke="#fff6dc" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 24l6 6M8 30l4 2" stroke="#ffe7a3" stroke-width="2.6" stroke-linecap="round"/>',
  axe: '<path d="M12 29L27 14" stroke="#ffe7a3" stroke-width="2.8" stroke-linecap="round"/><path d="M21 10c5-2 9 1 9 6-4 0-7 2-9 5-3-2-3-8 0-11z" fill="#d7edff" stroke="#ffe7a3" stroke-width="1.8" stroke-linejoin="round"/>',
  staff: '<path d="M11 30L24 13" stroke="#ffe7a3" stroke-width="2.8" stroke-linecap="round"/><circle cx="26" cy="10" r="4.6" fill="#9fe8ff" stroke="#ffe7a3" stroke-width="1.8"/>',
  dagger: '<path d="M10 28L26 12l3-1-1 3-16 16z" fill="#d7edff" stroke="#ffe7a3" stroke-width="2" stroke-linejoin="round"/><path d="M9 25l6 6" stroke="#ffe7a3" stroke-width="2.8" stroke-linecap="round"/>'
};
const TINTS = [
  { id: 'orig', name: '기본', color: '#ffffff', dot: '#e7d7b8' },
  { id: 'sun', name: '햇살', color: '#ffe2b0', dot: '#f6c552' },
  { id: 'rose', name: '장미', color: '#ffc2bc', dot: '#e7635a' },
  { id: 'sky', name: '하늘', color: '#c8e8ff', dot: '#57aee8' },
  { id: 'leaf', name: '숲', color: '#cdf0bc', dot: '#5aa947' }
];

let CLIPS = {}, CLIP_DUR = {};
const CLIP_ALIAS = { Idle_Loop: 'Idle', Walk_Loop: 'Walking_A', Jog_Fwd_Loop: 'Walking_C', Sprint_Loop: 'Running_A', Jump_Start: 'Jump_Start', Jump_Loop: 'Jump_Idle', Jump_Land: 'Jump_Land', Roll: 'Dodge_Forward', Sword_Regular_A: '1H_Melee_Attack_Slice_Diagonal', Sword_Regular_B: '1H_Melee_Attack_Chop', Sword_Regular_C: '2H_Melee_Attack_Spin', Hit_Knockback: 'Hit_A', Death01: 'Death_A' };
let heroRoot = null, heroModel = null, heroMixer = null, heroActions = {}, currentAction = null, currentAnimName = '';
let heroMats = [], currentTint = '#ffffff';
let swordHolder = null, swordMesh = null, swordGlow = null, heroBlob = null, heroWeaponKey = 'sword_1handed';
let SWORD_ROT = { x: 0, y: 0, z: 0 }, SWORD_POS = { x: 0, y: 0, z: 0 };

function buildHeroClips(){
  const src = LIB.heroes.knight || LIB.heroes[Object.keys(LIB.heroes)[0]];
  if (!src || !src.animations) return;
  CLIPS = {}; CLIP_DUR = {};
  const byName = {}; src.animations.forEach(c => byName[c.name] = c);
  Object.keys(CLIP_ALIAS).forEach(alias => {
    const srcName = CLIP_ALIAS[alias];
    const c = byName[srcName];
    if (c) { CLIPS[alias] = c; CLIP_DUR[alias] = c.duration; }
  });
}
function playHero(name, opt){
  opt = opt || {};
  const next = heroActions[name];
  if (!next) return;
  const fade = opt.fade == null ? 0.14 : opt.fade;
  const ts = opt.ts == null ? 1 : opt.ts;
  if (currentAction === next && currentAction && opt.loop !== false && !opt.restart) { next.setEffectiveTimeScale(ts); return; }
  next.reset(); next.setEffectiveTimeScale(ts); next.setEffectiveWeight(1);
  if (opt.once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = !!opt.clamp; }
  else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
  next.play();
  if (currentAction && currentAction !== next && fade > 0) next.crossFadeFrom(currentAction, fade, false);
  else if (currentAction && currentAction !== next) currentAction.stop();
  currentAction = next; currentAnimName = name;
}
function applyTint(hex){
  currentTint = hex;
  const c = new THREE.Color(hex);
  heroMats.forEach(m => { m.color.copy(c); });
}
function attachWeapon(m){
  swordHolder = null; swordMesh = null; swordGlow = null;
  const hand = m.getObjectByName('handslot.r') || m.getObjectByName('hand_r') || m.getObjectByName('hand.r');
  const wg = LIB.weapons[heroWeaponKey] || LIB.weapons.sword_1handed;
  if (!hand || !wg) return;
  const holder = new THREE.Group();
  holder.rotation.set(SWORD_ROT.x, SWORD_ROT.y, SWORD_ROT.z);
  holder.position.set(SWORD_POS.x, SWORD_POS.y, SWORD_POS.z);
  const sword = cloneModel(wg);
  sword.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (o.material) o.material = o.material.clone(); } });
  holder.add(sword);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe08a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.position.set(0, 0.75, 0); gl.scale.setScalar(1.1); holder.add(gl);
  hand.add(holder);
  swordHolder = holder; swordMesh = sword; swordGlow = gl;
  updateWeaponGlow();
}
function updateWeaponGlow(){
  if (!swordGlow) return;
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  const col = GLOW_COLORS[Math.min(GLOW_COLORS.length - 1, lv)];
  swordGlow.material.color.setHex(col);
  swordGlow.material.opacity = lv <= 0 ? 0.16 : 0.34 + lv * 0.1;
  swordGlow.scale.setScalar(0.75 + lv * 0.22);
  if (swordMesh) swordMesh.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material.emissive.setHex(lv > 0 ? col : 0x000000); o.material.emissiveIntensity = lv > 0 ? 0.25 + lv * 0.16 : 0; } });
}
function setWeapon(id){
  if (!WEAPON_BY_ID[id]) return;
  heroWeaponKey = id; GAME.gear.weapon = id;
  if (heroModel) { attachWeapon(heroModel); }
  saveGame();
}
function setHero(key){
  if (!HEROES[key] || !LIB.heroes[HEROES[key].file]) key = 'knight';
  const def = HEROES[key];
  if (heroModel) { heroRoot.remove(heroModel); heroModel.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { if (o.geometry) {} if (o.material) o.material.dispose(); } }); }
  const m = cloneModel(LIB.heroes[def.file]);
  const s = def.scale || 0.78;
  m.scale.setScalar(s);
  const box = new THREE.Box3().setFromObject(m);
  m.position.y = -box.min.y;
  m.rotation.y = 0;
  m.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) { o.material = o.material.clone(); o.material.roughness = 0.72; o.material.metalness = 0.04; }
    }
  });
  heroModel = m; heroRoot.add(m);
  heroMixer = new THREE.AnimationMixer(m);
  heroActions = {};
  Object.keys(CLIPS).forEach(n => { heroActions[n] = heroMixer.clipAction(CLIPS[n]); });
  currentAction = null; currentAnimName = '';
  heroMats = [];
  m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material) heroMats.push(o.material); });
  applyTint(currentTint);
  attachWeapon(m);
  player.heroKey = key; GAME.gear.hero = key;
  player.speedMul = def.speed;
  playHero('Idle_Loop', { loop: true, fade: 0 });
  const hn = $('#heroName'); if (hn) hn.textContent = def.name;
  document.querySelectorAll('.hcard').forEach(el => el.classList.toggle('on', el.dataset.hero === key));
  saveGame();
}

/* ---------------------------------------------------------------- 플레이어 */
const COMBO = [
  { clip: 'Sword_Regular_A', dur: 0.44, hitAt: 0.15, dmg: 18, range: 3.0, arc: 2.2, knock: 3.4, color: 0xffd86a, sweep: 2.0, dir: 1, shake: 0.06, stop: 0.02, stage: 0, sfx: 0, name: '금빛 베기' },
  { clip: 'Sword_Regular_B', dur: 0.52, hitAt: 0.17, dmg: 25, range: 3.3, arc: 2.4, knock: 4.4, color: 0xff9a2e, sweep: 2.3, dir: -1, shake: 0.09, stop: 0.035, stage: 1, sfx: 1, name: '주황 회오리' },
  { clip: 'Sword_Regular_C', dur: 1.05, hitAt: 0.36, dmg: 46, range: 4.3, arc: 3.05, knock: 8.4, color: 0xff3040, sweep: 3.0, dir: 1, shake: 0.24, stop: 0.065, heavy: true, stage: 2, sfx: 2, name: '진홍 일섬' }
];
let camPunch = 0;

const player = {
  pos: new THREE.Vector3(0, 0, 11.6), y: 0, vy: 0, facing: Math.PI,
  state: 'idle', stateT: 0, hp: 100, maxHp: 100, sp: 100, maxSp: 100,
  spDelay: 0, invuln: 0, rollCd: 0, attackIdx: 0, attackHit: false, comboQueued: false,
  comboCount: 0, comboTimer: 0, knock: new THREE.Vector3(), rollDir: new THREE.Vector3(), rollSpeed: 0,
  heroKey: 'knight', speedMul: 1, stepT: 0, jumpStage: '', moving: false, speed: 0,
  previewQueue: [], previewIdx: 0, previewT: 0, tauntCd: 0
};

function faceDirInput(){
  const d = getMoveDir();
  if (d.lengthSq() > 0.01) { player.facing = Math.atan2(d.x, d.z); return true; }
  return false;
}
function clipTs(clipName, dur, k){ return Math.max(0.5, Math.min(4, (CLIP_DUR[clipName] || dur) / (dur * (k || 0.94)))); }
function startAttack(idx){
  const c = COMBO[idx];
  if (!faceDirInput()) {
    const t = nearestTarget(4.8, true);
    if (t) player.facing = Math.atan2(t.x - player.pos.x, t.z - player.pos.z);
  }
  player.state = 'attack'; player.stateT = 0; player.attackIdx = idx; player.attackHit = false; player.comboQueued = false;
  playHero(c.clip, { once: true, fade: 0.05, ts: clipTs(c.clip, c.dur), restart: true });
}
function doSlashHit(c){
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  const wDef = WEAPON_BY_ID[GAME.gear.weapon] || WEAPONS[0];
  const stage = c.stage || (c.heavy ? 2 : 0);
  spawnSlash({ range: c.range, arc: c.arc, color: c.color, sweep: c.sweep, dir: c.dir, dur: c.heavy ? 0.46 : 0.3, heavy: !!c.heavy, stage });
  Sfx.whoosh(c.sfx);
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  let landed = 0, anyCrit = false;
  const hitAll = getEnemyList();
  for (const e of hitAll) {
    if (e.state === 'dead' || e.state === 'captured') continue;
    const ex = e.pos.x - player.pos.x, ez = e.pos.y - player.pos.z;
    const d = Math.hypot(ex, ez);
    if (d > c.range + e.radius) continue;
    const ang = Math.acos(clamp((ex * fx + ez * fz) / (d || 0.001), -1, 1));
    if (ang > c.arc * 0.5 + 0.25 && d > 1.15) continue;
    const crit = Math.random() < 0.16;
    if (crit) anyCrit = true;
    const dmgBase = c.dmg * (1 + lv * 0.14 + (wDef.dmg || 0) * 0.03);
    const dmg = Math.round(dmgBase * (crit ? 1.7 : 1) * rand(0.92, 1.08));
    const dir = { x: ex / (d || 1), z: ez / (d || 1) };
    e.takeHit(dmg, dir, c.knock * (crit ? 1.3 : 1) * (stage === 2 ? 1.15 : 1), crit);
    spawnDamage(e.pos.x, 1.45 + e.height * 0.85, e.pos.y, String(dmg), crit ? 'crit' : '');
    spawnBurst(e.pos.x - dir.x * 0.35, 1.0 + e.height * 0.25, e.pos.y - dir.z * 0.35, crit ? 0xfff0a0 : c.color, { count: crit ? 30 : (stage === 2 ? 26 : 18), speed: crit ? 8.2 : 6.2, dir: { x: dir.x, z: dir.z }, size: crit ? 0.34 : 0.27 });
    spawnFan(e.pos.x, 1.05 + e.height * 0.25, e.pos.y, dir, crit ? 0xffe27a : c.color, crit ? 22 : (stage === 2 ? 20 : 12));
    spawnPuff(e.pos.x, 1.0, e.pos.y, { count: stage === 2 ? 3 : 2, size: 0.34, color: 0xfff0cc, opacity: 0.42, dur: 0.35, vy: 0.6 });
    spawnRing(e.pos.x, e.pos.y, { color: c.color, r0: 0.3, r1: crit ? 1.9 : 1.35, dur: 0.34, opacity: 0.78, y: 0.06 });
    if (crit) spawnRing(e.pos.x, e.pos.y, { color: 0xfff6d6, r0: 0.2, r1: 1.2, dur: 0.24, opacity: 0.9, y: 0.09 });
    landed++;
    player.comboCount = player.comboTimer > 0 ? player.comboCount + 1 : 1;
    player.comboTimer = 1.5; updateComboUI(true);
    Sfx.hit(crit || c.heavy);
    if (crit) Sfx.combo(player.comboCount);
    addExp(crit ? 7 : 4);
    onQuestKill(e);
  }
  if (landed) {
    shake = Math.max(shake, c.shake + (landed > 1 ? 0.05 : 0) + (anyCrit ? 0.07 : 0));
    hitstop = Math.max(hitstop, 0.035 + (anyCrit ? 0.025 : 0) + (c.heavy ? 0.03 : 0) + (landed > 1 ? 0.012 : 0));
    if (anyCrit) { camPunch = Math.max(camPunch, 0.6); triggerCritFlash(); }
    if (c.heavy) camPunch = Math.max(camPunch, 0.95);
    vibrate(anyCrit || c.heavy ? 24 : 12);
  } else shake = Math.max(shake, c.shake * 0.45);
  if (c.heavy) {
    const sx = player.pos.x + fx * 1.7, sz = player.pos.z + fz * 1.7;
    spawnRing(sx, sz, { color: 0xff7a48, r0: 0.6, r1: 4.6, dur: 0.52, opacity: 0.92 });
    spawnRing(sx, sz, { color: 0xffe0a0, r0: 0.4, r1: 3.4, dur: 0.38, opacity: 0.8, y: 0.1 });
    spawnRing(sx, sz, { color: 0xffffff, r0: 0.3, r1: 2.2, dur: 0.26, opacity: 0.85, y: 0.13 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spawnPuff(sx + Math.cos(a) * 1.4, 0.18, sz + Math.sin(a) * 1.4, { count: 1, size: 0.5, color: 0xffe6c8, opacity: 0.42, dur: 0.6, grow: 3.0, vy: 0.9 }); }
    shake = Math.max(shake, 0.26);
  }
  // 광장 나무통 미니게임 타격
  hitEventProps(c);
}

player.hurt = function(amount, fromPos2){
  if (player.invuln > 0 || player.state === 'down' || inHouse) return;
  if (player.state === 'roll' && player.stateT > 0.1 && player.stateT < 0.52) {
    spawnDamage(player.pos.x, 2.0, player.pos.z, '회피!', 'dodge'); return;
  }
  player.hp = Math.max(0, player.hp - amount);
  player.state = 'hit'; player.stateT = 0;
  const dx = player.pos.x - fromPos2.x, dz = player.pos.z - fromPos2.y;
  const dl = Math.hypot(dx, dz) || 1;
  player.knock.set(dx / dl * 5.2, 0, dz / dl * 5.2);
  playHero('Hit_Knockback', { once: true, ts: 2.0, fade: 0.04, restart: true });
  spawnDamage(player.pos.x, 1.95, player.pos.z, '-' + amount, 'hurt');
  spawnBurst(player.pos.x, 1.1, player.pos.z, 0xff7a5a, { count: 12, speed: 4.2 });
  hurtVignette(); shake = Math.max(shake, 0.2); hitstop = Math.max(hitstop, 0.035);
  Sfx.hurt(); vibrate(28); updateHpUI();
  if (player.hp <= 0) downPlayer();
};
function downPlayer(){
  player.state = 'down'; player.stateT = 0;
  playHero('Death01', { once: true, ts: 1.0, fade: 0.08, clamp: true, restart: true });
  $('#defeatVeil').classList.add('on'); Sfx.defeat();
}
function respawnPlayer(){
  player.hp = player.maxHp; player.sp = player.maxSp;
  player.pos.set(0, 0, 11.6); player.y = 0; player.vy = 0; player.knock.set(0, 0, 0);
  player.facing = Math.PI; player.state = 'idle'; player.stateT = 0; player.invuln = 1.8;
  player.comboCount = 0; player.comboTimer = 0; updateComboUI();
  $('#defeatVeil').classList.remove('on');
  playHero('Idle_Loop', { loop: true, fade: 0.2, restart: true });
  spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.4, r1: 2.8, dur: 0.7, opacity: 0.95 });
  spawnBurst(player.pos.x, 0.8, player.pos.z, 0xffe9a8, { count: 26, speed: 3.4, up: 2.4 });
  Sfx.respawn(); updateHpUI();
}

/* ---------------------------------------------------------------- 게임 진행 상태 · 저장 */
const SAVE_KEY = 'mongeul-v5-save';
const GAME = {
  coins: 120, berries: 3, orbs: 5, stones: 2, level: 1, exp: 0, expNext: 40,
  captured: [], petId: null, workers: [],
  gear: { hero: 'knight', weapon: 'sword_1handed', tint: 'orig' },
  upgrades: { weapon: 0 },
  items: { potion: 1, snack: 0, charm: 0, greatOrb: 0 },
  loot: { jelly: 0, fang: 0, shard: 0, scale: 0 },
  buffs: { dmgT: 0, charmT: 0 },
  owned: { sword_1handed: true, knight: true },
  quests: { active: null, prog: 0, done: [] },
  missionIdx: 0, missionProg: 0,
  bestBarrel: 0, bestLantern: 0, shinyCaught: 0, nextId: 1, defenseCleared: 0,
  dayKey: '', dailyDeal: 0, tutorialDone: false, started: false, shopTx: 0
};
function saveGame(){
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(GAME)); } catch (e) {}
}
function loadGame(){
  try {
    const s = localStorage.getItem(SAVE_KEY); if (!s) return;
    const d = JSON.parse(s);
    Object.keys(d).forEach(k => { if (k in GAME) { if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && GAME[k] && typeof GAME[k] === 'object' && !Array.isArray(GAME[k])) Object.assign(GAME[k], d[k]); else GAME[k] = d[k]; } });
  } catch (e) {}
  const today = new Date().toISOString().slice(0, 10);
  if (GAME.dayKey !== today) { GAME.dayKey = today; GAME.dailyDeal = (today.charCodeAt(9) + today.charCodeAt(8) * 3) % 6; }
}

/* ---------------------------------------------------------------- 아이템 · 상점 (경제) */
const SHOP_ITEMS = [
  { id: 'potion', name: '회복 물약', icon: '🧪', price: 30, desc: 'HP 50 회복 (가방에서 사용)', kind: 'item' },
  { id: 'orb', name: '포획 구슬', icon: '🔮', price: 25, desc: '기본 포획 구슬 +1', kind: 'orb' },
  { id: 'greatOrb', name: '고급 포획 구슬', icon: '💠', price: 70, desc: '포획 성공률 대폭 UP +1', kind: 'greatOrb' },
  { id: 'stone', name: '강화석', icon: '💎', price: 60, desc: '무기 강화 재료 +1', kind: 'stone' },
  { id: 'snack', name: '달콤 열매', icon: '🍓', price: 20, desc: '30초 공격력 +20%', kind: 'snack' },
  { id: 'charm', name: '황금 부적', icon: '🍀', price: 150, desc: '60초 Shiny 확률 x3', kind: 'charm' }
];
const NIGHT_ITEMS = [
  { id: 'greatOrb', name: '고급 구슬 (야시장)', icon: '💠', price: 48, desc: '암상인 특가! 포획 성공률 UP +1', kind: 'greatOrb' },
  { id: 'charm', name: 'Shiny 부적 (야시장)', icon: '🍀', price: 110, desc: '60초 Shiny 확률 x3', kind: 'charm' },
  { id: 'orb', name: '구슬 자루 (5개)', icon: '🔮', price: 90, desc: '포획 구슬 5개 묶음', kind: 'orb5' }
];
const SELL_PRICES = { berry: 12, jelly: 16, fang: 22, shard: 34, scale: 60 };
const LOOT_NAME = { jelly: '몬스터 젤리', fang: '송곳니', shard: '고대 조각', scale: '드래곤 비늘' };
let shopKind = 'day';
function priceOf(it){ return Math.round(it.price * ((shopKind === 'day' && SHOP_ITEMS.indexOf(it) === GAME.dailyDeal) ? 0.7 : 1)); }
function buyItem(id, kind){
  const list = shopKind === 'night' ? NIGHT_ITEMS : SHOP_ITEMS;
  const it = list.find(x => x.id === id) || SHOP_ITEMS.find(x => x.id === id);
  if (!it) return;
  const p = priceOf(it);
  if (GAME.coins < p) { toast('코인이 부족해요!'); Sfx.click(); return; }
  GAME.coins -= p; GAME.shopTx++;
  if (it.kind === 'item') GAME.items.potion++;
  else if (it.kind === 'orb') GAME.orbs++;
  else if (it.kind === 'orb5') GAME.orbs += 5;
  else if (it.kind === 'greatOrb') GAME.items.greatOrb++;
  else if (it.kind === 'stone') GAME.stones++;
  else if (it.kind === 'snack') GAME.items.snack++;
  else if (it.kind === 'charm') GAME.items.charm++;
  Sfx.coin(); vibrate(10); toast(it.name + ' 구매 완료!'); updateHUD(); saveGame(); renderShop();
}
function sellItem(key, amt){
  amt = amt == null ? 1 : amt;
  if (key === 'berry') { if (GAME.berries < amt) return; GAME.berries -= amt; GAME.coins += SELL_PRICES.berry * amt; }
  else { if ((GAME.loot[key] || 0) < amt) return; GAME.loot[key] -= amt; GAME.coins += SELL_PRICES[key] * amt; }
  GAME.shopTx++; Sfx.coin(); toast('판매 완료! +' + SELL_PRICES[key] * amt + ' 코인'); updateHUD(); saveGame(); renderShop();
}
function sellAllLoot(){
  let total = 0;
  Object.keys(GAME.loot).forEach(k => { total += GAME.loot[k] * SELL_PRICES[k]; GAME.loot[k] = 0; });
  total += GAME.berries * SELL_PRICES.berry; if (GAME.berries) total += 0;
  if (total <= 0) { toast('팔 물건이 없어요'); return; }
  GAME.coins += total; Sfx.coin(); toast('몬스터 전리품 판매! +' + total + ' 코인'); updateHUD(); saveGame(); renderShop();
}
const shopPanel = document.createElement('div');
shopPanel.id = 'shopPanel'; shopPanel.className = 'shop-panel frame-9'; shopPanel.setAttribute('aria-hidden', 'true');
shopPanel.innerHTML = '<div class="drawer-head"><b id="shopTitle">🛒 상점</b><span id="shopGold" class="shop-gold">🪙 0</span><button type="button" id="shopClose" class="mini-btn ghost">닫기</button></div><div id="shopBody" class="shop-body"></div>';
$('#hud').appendChild(shopPanel);
function renderShop(){
  const list = shopKind === 'night' ? NIGHT_ITEMS : SHOP_ITEMS;
  $('#shopTitle').textContent = shopKind === 'night' ? '🕯️ 밤의 암상인' : '🛒 마을 상점';
  $('#shopGold').textContent = '🪙 ' + GAME.coins;
  let h = '';
  if (shopKind === 'day') h += '<div class="mnote">오늘의 특가! <b>' + SHOP_ITEMS[GAME.dailyDeal].name + '</b> 30% 할인 — 하루마다 바뀌어요.</div>';
  h += '<div class="shop-grid">';
  list.forEach(it => {
    const deal = shopKind === 'day' && SHOP_ITEMS.indexOf(it) === GAME.dailyDeal;
    const p = priceOf(it);
    h += '<div class="shop-item' + (deal ? ' deal' : '') + '"><span class="si-ic">' + it.icon + '</span><span class="si-main"><b>' + it.name + '</b><small>' + it.desc + '</small></span>' + (deal ? '<em class="deal-badge">-30%</em>' : '') + '<button type="button" class="mbtn buy" data-buy="' + it.id + '">' + p + '🪙</button></div>';
  });
  h += '</div><div class="msec-title" style="margin-top:10px">💰 팔기 (전리품 · 열매)</div><div class="shop-sell">';
  h += '<div class="shop-item"><span class="si-ic">🍓</span><span class="si-main"><b>숲 열매</b><small>보유 ' + GAME.berries + '개 · 개당 ' + SELL_PRICES.berry + '🪙</small></span><button type="button" class="mbtn ghost" data-sell="berry">팔기</button></div>';
  ['jelly', 'fang', 'shard', 'scale'].forEach(k => {
    h += '<div class="shop-item"><span class="si-ic">' + (k === 'jelly' ? '🟢' : k === 'fang' ? '🦷' : k === 'shard' ? '🗿' : '🐉') + '</span><span class="si-main"><b>' + LOOT_NAME[k] + '</b><small>보유 ' + (GAME.loot[k] || 0) + '개 · 개당 ' + SELL_PRICES[k] + '🪙</small></span><button type="button" class="mbtn ghost" data-sell="' + k + '"' + ((GAME.loot[k] || 0) ? '' : ' disabled') + '>팔기</button></div>';
  });
  h += '<div class="mrow"><button type="button" class="mbtn" id="sellAll">전리품 전부 팔기</button></div></div>';
  $('#shopBody').innerHTML = h;
  $('#shopBody').querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyItem(b.dataset.buy)));
  $('#shopBody').querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => sellItem(b.dataset.sell, 1)));
  const sa = $('#sellAll'); if (sa) sa.addEventListener('click', sellAllLoot);
}
function openShop(kind){ shopKind = kind === 'night' ? 'night' : 'day'; renderShop(); shopPanel.classList.add('open'); shopPanel.setAttribute('aria-hidden', 'false'); Sfx.click(); closeDialog(); closeMenu(); }
function closeShop(){ shopPanel.classList.remove('open'); shopPanel.setAttribute('aria-hidden', 'true'); }
$('#shopClose').addEventListener('click', () => { Sfx.click(); closeShop(); });

/* ---------------------------------------------------------------- 몬스터 정의 (Ultimate Monsters CC0) */
const MON = {
  orc: { name: '오크 전사', hp: 78, dmg: 13, spd: 2.5, h: 2.1, ymin: 0, n: 3.02, elem: 'smoke', icon: '👹', loot: 'fang' },
  goblin: { name: '숲의 고블린', hp: 52, dmg: 9, spd: 3.0, h: 1.55, ymin: 0, n: 2.65, elem: 'smoke', icon: '👺', loot: 'jelly' },
  demon: { name: '붉은 악마', hp: 66, dmg: 12, spd: 2.8, h: 1.85, ymin: 0, n: 2.55, elem: 'fire', icon: '😈', loot: 'fang' },
  yeti: { name: '설원 예티', hp: 112, dmg: 16, spd: 2.25, h: 2.35, ymin: 0, n: 2.65, elem: 'ice', big: true, icon: '❄️', loot: 'shard' },
  giant: { name: '바위 거인', hp: 150, dmg: 19, spd: 1.9, h: 2.7, ymin: 0.02, n: 2.98, elem: 'smoke', big: true, icon: '🗿', loot: 'shard' },
  ghost: { name: '안개 유령', hp: 48, dmg: 10, spd: 2.6, h: 1.55, ymin: 1.52, n: 0.84, hover: 0.45, flying: true, elem: 'ice', icon: '👻', loot: 'jelly' },
  wizard: { name: '수상한 마법사', hp: 60, dmg: 14, spd: 2.2, h: 1.75, ymin: 0, n: 1.88, elem: 'fire', icon: '🧙', loot: 'shard' },
  dragon: { name: '화염 드래곤', hp: 260, dmg: 24, spd: 3.0, h: 2.4, ymin: 0.33, n: 2.67, hover: 0.25, flying: true, big: true, boss: true, elem: 'fire', icon: '🐉', loot: 'scale' },
  zombie: { name: '수상한 좀비', hp: 86, dmg: 14, spd: 1.95, h: 1.7, ymin: 0, n: 1.2, elem: 'smoke', icon: '🧟', loot: 'jelly' },
  cactus: { name: '가시 선인장', hp: 44, dmg: 8, spd: 2.2, h: 1.5, ymin: 0, n: 3.0, elem: 'smoke', icon: '🌵', loot: 'jelly' },
  mushroom: { name: '버섯 몬스터', hp: 40, dmg: 7, spd: 2.0, h: 1.45, ymin: 0, n: 3.05, elem: 'heal', icon: '🍄', loot: 'jelly' }
};
const TAUNTS = ['잡아봐~', '흥!', '어디 한번!', '냠냠~', '겁쟁이!', '따라와 봐!', '내가 이 마을 주인이다!'];
function mapActs(clips){
  const norm = c => (c.name || '').replace(/^.*\|/, '');
  const F = (re) => clips.find(c => re.test(norm(c)));
  const acts = {};
  acts.idle = F(/^Idle$/i) || F(/Flying_Idle/i) || F(/Idle/i) || clips[0];
  acts.walk = F(/^Walk$/i) || F(/Flying_Idle/i) || acts.idle;
  acts.run = F(/^Run$/i) || F(/Fast_Flying/i) || F(/Run2/i) || F(/Run_Arms/i) || acts.walk;
  acts.attack = F(/^Weapon$/i) || F(/Headbutt/i) || F(/Bite_Front/i) || F(/^Attack$/i) || F(/Idle_Attack/i) || F(/^Punch$/i) || acts.attack;
  acts.hit = F(/HitReact/i) || F(/HitRecieve/i) || F(/Hit/i);
  acts.death = F(/Death/i) || acts.hit;
  acts.taunt = F(/^No$/i) || F(/^Yes$/i) || F(/Dance/i) || acts.idle;
  return acts;
}

let enemies = [];
let guestMirror = false;

class Enemy {
  constructor(def){
    this.def = def; this.key = def.key; this.name = def.name; this.mon = MON[def.key];
    this.home = new THREE.Vector2(def.home[0], def.home[1]);
    this.pos = new THREE.Vector2(def.home[0], def.home[1]);
    this.level = def.level || 1;
    this.shiny = !!def.shiny;
    const mul = this.shiny ? 1.25 : 1;
    this.maxHp = Math.round((def.hp || this.mon.hp) * mul * (1 + (this.level - 1) * 0.12));
    this.hp = this.maxHp; this.dmg = Math.round(this.mon.dmg * mul * (1 + (this.level - 1) * 0.1));
    this.scale = this.mon.h / this.mon.n;
    this.radius = 0.42 * this.mon.h + 0.15;
    this.big = !!this.mon.big; this.boss = !!def.boss || !!this.mon.boss; this.flying = !!this.mon.flying;
    this.state = 'idle'; this.stateT = 0; this.facing = srange(0, TAU);
    this.knock = new THREE.Vector2(); this.zonePos = new THREE.Vector2();
    this.zoneR = 1.9; this.attackCd = 0; this.flashT = 0; this.hitDone = false;
    this.respawnT = 0; this.wanderTarget = null; this.wanderT = 0; this.anim = '';
    this.enraged = 0; this.slowT = 0; this.stunT = 0; this.tauntT = srange(4, 10); this.bubbleT = 0; this.bubble = '';
    this.mirror = !!def.mirror; this.frozen = false; this.netTarget = null;
    this.captureT = 0; this.capturing = false;
    this.isWave = !!def.wave; this.element = this.mon.elem;
    this.deadScale = 1;

    const tpl = LIB.monsters[this.key];
    const m = cloneModel(tpl);
    m.traverse(o => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        if (o.material) {
          const mm = o.material.clone();
          if (this.shiny) { mm.emissive = new THREE.Color(0xffc23a); mm.emissiveIntensity = 0.45; mm.color.multiply(new THREE.Color(0xffe9a0)); }
          mm.roughness = 0.68; mm.metalness = 0.02;
          o.material = mm;
        }
      }
    });
    this.model = m; this.group = new THREE.Group(); this.group.add(m); actorGroup.add(this.group);
    this.mats = []; m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material) this.mats.push(o.material); });
    m.scale.setScalar(this.scale);
    m.position.y = (this.mon.hover || 0) - this.mon.ymin * this.scale;
    m.rotation.y = 0;
    this.group.position.set(this.pos.x, 0, this.pos.y);
    this.blob = makeBlob(Math.min(1.75, 0.62 * this.mon.h + 0.25)); this.blob.position.y = 0.05; this.group.add(this.blob);
    this.height = this.mon.h;
    this.mixer = new THREE.AnimationMixer(m);
    const srcClips = tpl.animations || [];
    this.acts = mapActs(srcClips);
    this.actions = {};
    Object.keys(this.acts).forEach(k => { if (this.acts[k]) this.actions[k] = this.mixer.clipAction(this.acts[k]); });
    this.cur = null; this.anim = '';
    this.play('idle', { loop: true });
    // Shiny 황금 아우라
    if (this.shiny) {
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      gs.position.y = this.height * 0.55; gs.scale.setScalar(this.height * 1.5); this.group.add(gs); this.shinyGlow = gs;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.scale.setScalar(this.radius * 1.5); this.group.add(ring);
    }
    // 공격 예고 장판
    this.tele = new THREE.Group();
    const discMat = new THREE.MeshBasicMaterial({ color: 0xff2a14, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff1f0a, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
    this.teleDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 44), discMat); this.teleDisc.rotation.x = -Math.PI / 2;
    this.teleRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 56), ringMat); this.teleRing.rotation.x = -Math.PI / 2; this.teleRing.position.y = 0.012;
    this.teleRingInner = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.62, 48), ringMat.clone()); this.teleRingInner.rotation.x = -Math.PI / 2; this.teleRingInner.position.y = 0.012;
    this.tele.add(this.teleDisc); this.tele.add(this.teleRing); this.tele.add(this.teleRingInner);
    this.tele.visible = false; this.tele.renderOrder = 4; scene.add(this.tele);
    // DOM 이름표·체력바·말풍선
    this.barEl = document.createElement('div'); this.barEl.className = 'ebar';
    this.barEl.innerHTML = '<span class="ename"></span><span class="estun">💫 포획!</span><span class="ewarn">!</span><div class="ehp"><i></i></div>';
    this.barEl.querySelector('.ename').textContent = (this.shiny ? '✨ ' : '') + def.name;
    if (this.boss) this.barEl.classList.add('boss');
    this.barFill = this.barEl.querySelector('.ehp i'); $('#bars').appendChild(this.barEl);
    this.bubbleEl = document.createElement('div'); this.bubbleEl.className = 'rlabel bubble'; this.bubbleEl.style.display = 'none'; $('#bars').appendChild(this.bubbleEl);
    this.updateBar();
    if (this.shiny) this.play('idle', { loop: true });
  }
  play(name, opt){
    opt = opt || {};
    const next = this.actions[name];
    if (!next) return;
    if (this.anim === name && this.cur === next && opt.loop !== false && !opt.restart) { next.setEffectiveTimeScale(opt.ts == null ? 1 : opt.ts); return; }
    next.reset(); next.setEffectiveTimeScale(opt.ts == null ? 1 : opt.ts); next.setEffectiveWeight(1);
    if (opt.once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = !!opt.clamp; }
    else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
    next.play();
    if (this.cur && this.cur !== next && next.crossFadeFrom) next.crossFadeFrom(this.cur, opt.fade == null ? 0.12 : opt.fade, false);
    this.cur = next; this.anim = name;
  }
  say(text, dur){ this.bubble = text; this.bubbleT = dur || 1.6; this.bubbleEl.textContent = text; }
  takeHit(dmg, dir, knock, crit){
    if (this.state === 'dead' || this.state === 'captured' || this.capturing) return;
    if (this.mirror) { Net.sendHit(this, dmg, crit); return; }
    this.hp = Math.max(0, this.hp - dmg);
    this.flashT = 0.16;
    this.knock.set(dir.x * knock * (this.big ? 0.55 : 1), dir.z * knock * (this.big ? 0.55 : 1));
    this.hideTele();
    if (this.hp <= 0) { this.die(); return; }
    if (this.state === 'stunned') { this.stunT = Math.max(this.stunT, 5.0); this.updateBar(); return; }
    if (this.hp <= this.maxHp * 0.35 && !this.mon.boss && !this.stunned) {
      this.state = 'stunned'; this.stateT = 0; this.stunT = 7.0; this.stunned = true; this.play('hit', { once: true, ts: 0.8, clamp: true, restart: true });
      this.say('으앙… 포획해줘!', 2.2); this.barEl.classList.add('stun');
      spawnRing(this.pos.x, this.pos.y, { color: 0xffe08a, r0: 0.4, r1: 2.2, dur: 0.5, opacity: 0.9 });
      Sfx.telegraph(); this.updateBar(); return;
    }
    this.state = 'hit'; this.stateT = 0;
    this.play('hit', { once: true, ts: 1.7, fade: 0.04, restart: true });
    Sfx.monsterHurt(); this.updateBar();
    addExp(4);
  }
  die(){
    this.state = 'dead'; this.stateT = 0; this.respawnT = this.boss ? 0 : 8 + Math.random() * 5;
    this.play(this.actions.death ? 'death' : 'hit', { once: true, ts: 1.2, clamp: true, restart: true });
    this.hideTele(); this.barEl.classList.add('dead');
    Sfx.monsterDie(); vibrate(16);
    spawnRing(this.pos.x, this.pos.y, { color: this.shiny ? 0xffd45e : 0xffd27a, r0: 0.4, r1: 2.6, dur: 0.5, opacity: 0.85 });
    spawnBurst(this.pos.x, 0.9, this.pos.y, this.shiny ? 0xffd45e : 0xffd27a, { count: 20, speed: 4.6, up: 2.3 });
    // 보상
    const lvlMul = 1 + (this.level - 1) * 0.15;
    const coins = Math.round(rand(6, 13) * lvlMul * (this.shiny ? 2 : 1) * (this.boss ? 6 : this.big ? 1.8 : 1));
    GAME.coins += coins; addExp(this.boss ? 80 : this.big ? 16 : 8);
    if (Math.random() < (this.boss ? 1 : 0.45)) { const lk = this.mon.loot; GAME.loot[lk] = (GAME.loot[lk] || 0) + (this.boss ? 2 : 1); }
    if (Math.random() < (this.boss ? 1 : 0.14)) GAME.orbs += 1;
    if (this.boss) GAME.stones += 2;
    updateHUD();
    toast('+' + coins + ' 🪙');
    if (this.shiny) { banner('✨ 황금 ' + this.name + ' 처치! 보너스 보물!', 'shiny'); GAME.stones += 2; GAME.orbs += 2; updateHUD(); }
    if (this.onDie) this.onDie(this);
    if (this.isWave) { this.respawnT = 9999; }
    saveGame();
  }
  respawn(){
    this.frozen = false; this.hp = this.maxHp; this.state = 'idle'; this.stateT = 0; this.stunned = false; this.capturing = false;
    this.pos.copy(this.home); this.knock.set(0, 0); this.group.scale.setScalar(1); this.group.visible = true; this.model.position.y = (this.mon.hover || 0) - this.mon.ymin * this.scale;
    this.barEl.classList.remove('dead'); this.barEl.classList.remove('stun');
    this.updateBar(); this.play('idle', { loop: true, restart: true, fade: 0 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xb7f5ff, r0: 0.3, r1: 2.2, dur: 0.7, opacity: 0.9 });
    spawnBurst(this.pos.x, 0.8, this.pos.y, 0xb7f5ff, { count: 16, speed: 3.2, up: 2.5 });
  }
  showTele(){ this.tele.position.set(this.zonePos.x, 0.075, this.zonePos.y); this.tele.scale.setScalar(this.zoneR); this.tele.visible = true; this.barEl.classList.add('warn'); }
  hideTele(){ this.tele.visible = false; this.barEl.classList.remove('warn'); }
  updateBar(){ this.barFill.style.width = (this.hp / this.maxHp * 100) + '%'; }
  startCaptureAttempt(great){
    if (this.state !== 'stunned' && this.state !== 'hit') return;
    this.capturing = true; this.captureT = 0; this.captureGreat = !!great; this.captureShakes = 0; this.captureOk = Math.random() < (great ? 0.92 : 0.72) + (this.hp / this.maxHp < 0.2 ? 0.08 : 0);
    this.hideTele(); this.play('hit', { once: true, ts: 0.6, clamp: true, restart: true });
    // 포획 구슬 비주얼
    const orb = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffd45e, emissive: 0xffa620, emissiveIntensity: 1.2, roughness: 0.3 })); orb.add(ball);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(1.5); orb.add(gl);
    orb.position.set(0, this.height * 0.45 / this.scale, 0); orb.scale.setScalar(1 / this.scale); this.group.add(orb); this.captureOrbV = orb;
  }
  updateCapture(dt){
    this.captureT += dt;
    if (this.captureOrbV) {
      const wig = Math.sin(this.captureT * 22) * 0.18 * (Math.sin(this.captureT * 3.2) > 0 ? 1 : 0.3);
      this.captureOrbV.rotation.z = wig; this.captureOrbV.position.x = wig * 0.3;
    }
    const t = this.captureT;
    if (t > 0.35 && this.captureShakes < 1) { this.captureShakes = 1; Sfx.captureShake(0); spawnRing(this.pos.x, this.pos.y, { color: 0xffd45e, r0: 0.3, r1: 1.3, dur: 0.35, opacity: 0.8 }); this.say('1…', 0.4); }
    else if (t > 0.85 && this.captureShakes < 2) { this.captureShakes = 2; Sfx.captureShake(1); spawnRing(this.pos.x, this.pos.y, { color: 0xffd45e, r0: 0.3, r1: 1.5, dur: 0.35, opacity: 0.8 }); this.say('2…', 0.4); }
    else if (t > 1.35 && this.captureShakes < 3) { this.captureShakes = 3; Sfx.captureShake(2); spawnRing(this.pos.x, this.pos.y, { color: 0xffd45e, r0: 0.3, r1: 1.7, dur: 0.35, opacity: 0.8 }); this.say('3…', 0.4); }
    else if (t > 1.9) {
      this.capturing = false;
      if (this.captureOrbV) { this.group.remove(this.captureOrbV); this.captureOrbV = null; }
      if (this.captureOk) this.captureSuccess();
      else {
        this.state = 'idle'; this.stunT = 0; this.barEl.classList.remove('stun'); this.say('휴~ 빠져나왔다!', 1.6);
        this.hp = Math.round(this.maxHp * 0.45); this.updateBar(); this.play('attack', { once: true, ts: 1.3, restart: true }); Sfx.bite();
      }
    }
  }
  captureSuccess(){
    const entry = { id: GAME.nextId++, key: this.key, shiny: this.shiny, elem: this.element, name: (this.shiny ? '황금 ' : '') + this.name, lvl: 1 };
    GAME.captured.push(entry);
    if (this.shiny) GAME.shinyCaught++;
    banner('🔮 ' + entry.name + ' 포획 성공!', this.shiny ? 'shiny' : '');
    Sfx.capturePop(); vibrate([16, 40, 24]);
    spawnBurst(this.pos.x, 1.1, this.pos.y, 0xffe08a, { count: 34, speed: 5.6, up: 3.0 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xffe08a, r0: 0.4, r1: 3.2, dur: 0.7, opacity: 0.95 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xfff6d0, r0: 0.3, r1: 2.2, dur: 0.5, opacity: 0.9, y: 0.12 });
    this.state = 'captured'; this.stateT = 0; this.respawnT = 18; this.hideTele(); this.barEl.classList.add('dead');
    this.group.visible = false;
    // 펫/일꾼 자동 배치
    if (!GAME.petId) GAME.petId = entry.id;
    else if (GAME.workers.length < 5 && GAME.workers.indexOf(entry.id) < 0 && GAME.captured.length > 1) GAME.workers.push(entry.id);
    refreshPet(); refreshWorkers(); updateHUD(); advanceMission('capture'); onQuestEvent('capture'); saveGame();
  }
  update(dt, t){
    // DOM 말풍선·표지판 갱신은 항상
    if (this.mirror) {
      // 손님: 호스트 스냅샷으로 보간
      if (this.netTarget) {
        const nx = lerp(this.pos.x, this.netTarget.x, Math.min(1, dt * 10)), nz = lerp(this.pos.y, this.netTarget.z, Math.min(1, dt * 10));
        this.pos.set(nx, nz);
        const da = this.netTarget.f - this.facing; this.facing += da * Math.min(1, dt * 10);
        if (this.netTarget.anim && this.netTarget.anim !== this.anim) this.play(this.netTarget.anim, { loop: true });
      }
      this.group.position.set(this.pos.x, 0, this.pos.y); this.group.rotation.y = this.facing;
      this.mixer.update(dt); this.updateBar(); this.updateLabels(); return;
    }
    if (this.state === 'dead' || this.state === 'captured') {
      this.stateT += dt; this.respawnT -= dt;
      if (this.anim) this.mixer.update(dt);
      if (this.state === 'dead') {
        if (this.stateT > 1.05 && !this.isWave) { const k = clamp(1 - (this.stateT - 1.05) / 0.55, 0, 1); this.group.scale.setScalar(Math.max(0.001, k)); this.group.position.y = -(1 - k) * 0.4; }
      }
      if (this.respawnT <= 0 && !this.isWave && !this.def.wave) { this.group.position.y = 0; this.respawn(); }
      this.updateLabels();
      return;
    }
    if (this.capturing) { this.updateCapture(dt); this.group.position.set(this.pos.x, 0, this.pos.y); if (this.anim) this.mixer.update(dt); this.updateLabels(); return; }
    if (this.frozen) { this.group.position.x = this.pos.x; this.group.position.z = this.pos.y; this.group.rotation.y = this.facing; if (this.anim) this.mixer.update(dt); this.updateLabels(); return; }
    this.stateT += dt;
    if (this.slowT > 0) this.slowT -= dt;
    if (this.enraged > 0) this.enraged -= dt;
    if (this.bubbleT > 0) this.bubbleT -= dt;
    // 넉백
    if (this.knock.lengthSq() > 0.01) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.exp(-8.5 * dt)); }
    const px = player.pos.x, pz = player.pos.z;
    const dx = px - this.pos.x, dz = pz - this.pos.y, dist = Math.hypot(dx, dz) || 0.001;
    const playerDown = player.state === 'down' || inHouse;
    const spdMul = (this.slowT > 0 ? 0.45 : 1) * (this.enraged > 0 ? 1.25 : 1);
    const spd = this.mon.spd * spdMul;

    if (this.state === 'stunned') {
      this.stunT -= dt;
      if (this.stunT <= 0) { this.state = 'idle'; this.stunned = false; this.stunT = 0; this.barEl.classList.remove('stun'); this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.4)); this.updateBar(); this.play('idle', { loop: true }); this.say('풀려났다!', 1.2); }
      else if (Math.random() < dt * 0.8) { spawnBurst(this.pos.x, this.height + 0.3, this.pos.y, 0xffe08a, { count: 2, speed: 1.2, dur: 0.6, size: 0.14, grav: 0.5, up: 0.6 }); }
      this.group.position.set(this.pos.x, 0, this.pos.y); this.group.rotation.y = this.facing; this.mixer.update(dt); this.updateLabels(); return;
    }
    switch (this.state) {
      case 'idle': {
        if (dist < (this.boss ? 18 : 8.2) && !playerDown) { this.state = 'chase'; this.stateT = 0; this.play('run', { loop: true, ts: 1.0 }); break; }
        this.wanderT -= dt;
        if (!this.wanderTarget || this.wanderT <= 0 || this.pos.distanceTo(this.wanderTarget) < 0.4) {
          const a = srange(0, TAU), r = srange(1.4, this.isWave ? 2.2 : 4.2);
          this.wanderTarget = new THREE.Vector2(this.home.x + Math.cos(a) * r, this.home.y + Math.sin(a) * r); this.wanderT = srange(2.8, 5.4);
        }
        const wx = this.wanderTarget.x - this.pos.x, wz = this.wanderTarget.y - this.pos.y, wd = Math.hypot(wx, wz);
        if (wd > 0.3) { this.pos.x += wx / wd * spd * 0.45 * dt; this.pos.y += wz / wd * spd * 0.45 * dt; this.faceTo(wx, wz, 6 * dt); this.play('walk', { loop: true, ts: 1.0 }); }
        else this.play('idle', { loop: true });
        this.tauntT -= dt;
        if (this.tauntT <= 0) { this.tauntT = srange(6, 13); if (dist < 16 && !this.isWave) { this.say(pick(TAUNTS), 1.8); this.play('taunt', { once: true, ts: 1.1, restart: true }); } }
        break;
      }
      case 'chase': {
        if (dist > (this.boss ? 26 : 14) || playerDown) { this.state = 'idle'; this.stateT = 0; this.wanderTarget = null; this.play('idle', { loop: true }); break; }
        const atkRange = this.boss ? 3.4 : (this.big ? 2.9 : 2.5);
        if (dist < atkRange && !this.isMarching) {
          this.state = 'telegraph'; this.stateT = 0; this.hitDone = false; this.faceTo(dx, dz, 1);
          this.zonePos.set(this.pos.x + dx / dist * 0.9, this.pos.y + dz / dist * 0.9);
          this.zoneR = (this.boss ? 2.7 : 1.85) * (this.big ? 1.15 : 1);
          this.showTele(); this.play('idle', { loop: true, ts: 2.2, restart: true }); Sfx.telegraph();
          if (Math.random() < 0.5) this.say(pick(['받아라!', '흥!', '냠!']), 1.1);
          break;
        }
        this.pos.x += dx / dist * spd * dt; this.pos.y += dz / dist * spd * dt; this.faceTo(dx, dz, 9 * dt);
        this.play('run', { loop: true, ts: 1.0 });
        break;
      }
      case 'telegraph': {
        const k = clamp(this.stateT / 0.45, 0, 1);
        this.teleDisc.scale.setScalar(0.3 + 0.7 * k); this.teleDisc.material.opacity = 0.22 + 0.34 * k;
        this.teleRing.material.opacity = 0.65 + 0.35 * Math.abs(Math.sin(t * 26)); this.teleRing.scale.setScalar(1 + 0.045 * Math.sin(t * 26));
        this.teleRingInner.material.opacity = 0.5 + 0.35 * Math.abs(Math.sin(t * 18 + 1));
        this.faceTo(dx, dz, 2.2 * dt);
        if (this.stateT >= 0.45) {
          this.state = 'attack'; this.stateT = 0; this.hitDone = false; this.hideTele();
          this.play('attack', { once: true, ts: 1.5, fade: 0.05, restart: true }); Sfx.bite();
          spawnRing(this.zonePos.x, this.zonePos.y, { color: 0xff2f14, r0: this.zoneR * 0.6, r1: this.zoneR * 1.4, dur: 0.34, opacity: 0.9, y: 0.09, normal: true });
        }
        break;
      }
      case 'attack': {
        if (this.stateT < 0.2) {
          const tx = this.zonePos.x - this.pos.x, tz = this.zonePos.y - this.pos.y, tl = Math.hypot(tx, tz);
          if (tl > 0.05) { const dash = this.boss ? 6.5 : 4.6; this.pos.x += tx / tl * dash * dt; this.pos.y += tz / tl * dash * dt; }
        }
        if (!this.hitDone && this.stateT >= 0.12) {
          this.hitDone = true;
          const pd = Math.hypot(px - this.zonePos.x, pz - this.zonePos.y);
          const dm = Math.round(this.dmg * (this.enraged > 0 ? 1.15 : 1));
          if (pd < this.zoneR + 0.32 && !playerDown) player.hurt(dm, this.pos);
          if (this.boss) { spawnRing(this.zonePos.x, this.zonePos.y, { color: 0xff6a2a, r0: 0.5, r1: 4.0, dur: 0.45, opacity: 0.9 }); spawnBurst(this.zonePos.x, 0.6, this.zonePos.y, 0xff7a3a, { count: 20, speed: 5, up: 1.6 }); }
        }
        if (this.stateT >= 0.42) { this.state = 'recover'; this.stateT = 0; this.play('idle', { loop: true, ts: 1.3, restart: true }); }
        break;
      }
      case 'recover': {
        if (this.stateT >= 0.6) { this.state = dist < 10 && !playerDown ? 'chase' : 'idle'; this.stateT = 0; this.play(this.state === 'chase' ? 'run' : 'idle', { loop: true, ts: 1.2 }); }
        break;
      }
      case 'hit': {
        if (this.stateT >= 0.26) { this.state = dist < 10 && !playerDown ? 'chase' : 'idle'; this.stateT = 0; this.play(this.state === 'chase' ? 'run' : 'idle', { loop: true, ts: 1.2, restart: true }); }
        break;
      }
    }
    // 충돌
    const tmp = { x: this.pos.x, z: this.pos.y };
    if (!this.isWave && !this.isMarching) collideXZ(tmp, this.radius);
    else { const dl = Math.hypot(tmp.x, tmp.z); if (dl > WORLD_R) { tmp.x *= WORLD_R / dl; tmp.z *= WORLD_R / dl; } }
    if (!this.mirror) for (const o of getEnemyList()) {
      if (o === this || o.state === 'dead' || o.state === 'captured' || o.mirror) continue;
      const ox = tmp.x - o.pos.x, oz = tmp.z - o.pos.y, d = Math.hypot(ox, oz), min = this.radius + o.radius;
      if (d < min && d > 0.001) { tmp.x = o.pos.x + ox / d * min; tmp.z = o.pos.y + oz / d * min; }
    }
    this.pos.set(tmp.x, tmp.z);
    this.group.position.x = this.pos.x; this.group.position.z = this.pos.y; this.group.rotation.y = this.facing;
    // 피격 플래시 (발광 백색)
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt); const k = this.flashT / 0.16;
      this.mats.forEach(m => { if (m.emissive) { m.emissive.setRGB(1, 0.96, 0.86); m.emissiveIntensity = k * 1.15; } });
      this._flashing = true;
    } else if (this._flashing) {
      this.mats.forEach(m => { if (m.emissive) { if (this.shiny) { m.emissive.setHex(0xffc23a); m.emissiveIntensity = 0.45; } else { m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 1; } } });
      this._flashing = false;
    }
    if (this.shinyGlow) this.shinyGlow.material.opacity = 0.55 + 0.25 * Math.sin(t * 5 + this.home.x);
    this.mixer.update(dt);
    this.updateLabels();
  }
  faceTo(dx, dz, t){ const target = Math.atan2(dx, dz); let d = target - this.facing; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; this.facing += d * clamp(t, 0, 1); }
  updateLabels(){
    if (inHouse) { this.barEl.style.opacity = '0'; this.bubbleEl.style.display = 'none'; return; }
    if (this.state === 'dead' || this.state === 'captured' || this.group.visible === false) {
      this.barEl.style.opacity = '0'; this.bubbleEl.style.display = 'none';
      if (this.shiny) {} return;
    }
    const p = project(this.pos.x, this.height + 0.62, this.pos.y);
    const distP = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.y);
    if (!p.visible || p.x < 14 || p.x > window.innerWidth - 14 || p.y < -20 || p.y > window.innerHeight + 20 || distP > 28) { this.barEl.style.opacity = '0'; this.bubbleEl.style.display = 'none'; return; }
    this.barEl.style.opacity = '1';
    this.barEl.style.transform = 'translate(' + (p.x - 37) + 'px,' + (p.y - 24) + 'px)';
    if (this.bubbleT > 0 && this.bubble) {
      const bp = project(this.pos.x, this.height + 1.35, this.pos.y);
      this.bubbleEl.style.display = 'block'; this.bubbleEl.style.transform = 'translate(' + bp.x + 'px,' + bp.y + 'px) translate(-50%,-100%)';
    } else this.bubbleEl.style.display = 'none';
  }
  disposeDom(){ if (this.barEl && this.barEl.parentNode) this.barEl.parentNode.removeChild(this.barEl); if (this.bubbleEl && this.bubbleEl.parentNode) this.bubbleEl.parentNode.removeChild(this.bubbleEl); if (this.tele && this.tele.parentNode) scene.remove(this.tele); }
}

function getEnemyList(){ if (guestMirror) return enemies.concat(remoteEnemies); return enemies; }
const remoteEnemies = [];

function spawnEnemy(key, x, z, opts){
  opts = opts || {};
  const mon = MON[key]; if (!mon) return null;
  const shinyChance = 0.01 * (GAME.buffs.charmT > 0 ? 3 : 1) * (opts.shinyBoost || 1);
  const shiny = opts.shiny != null ? opts.shiny : (window.__forceShiny || Math.random() < shinyChance);
  const def = Object.assign({ key, name: mon.name, home: [x, z], shiny, level: opts.level || 1 }, opts);
  const e = new Enemy(def);
  if (opts.wave) { e.isWave = true; }
  enemies.push(e);
  if (shiny) { banner('✨ 황금 ' + mon.name + '가 나타났다!', 'shiny'); spawnBeam(x, z, 0xffd45e, { dur: 3.2, r: 0.7 }); Sfx.gem(); }
  return e;
}

const ZONE_SPAWNS = [
  ['orc', 14, 12], ['goblin', -13, 16], ['demon', 16, 6],
  ['cactus', -40, -24], ['mushroom', -34, -35], ['goblin', -30, -27], ['wizard', -43, -33], ['ghost', -37, -20],
  ['yeti', 42, -36], ['giant', 32, -38], ['orc', 38, -27], ['zombie', 44, -27], ['wizard', 30, -30],
  ['ghost', -40, 36], ['mushroom', -31, 38], ['demon', -39, 27], ['goblin', -27, 28],
  ['goblin', 4, 40], ['demon', -3, 36], ['cactus', 10, 34], ['orc', -8, 42]
];
function spawnWorldMonsters(){
  ZONE_SPAWNS.forEach(s => spawnEnemy(s[0], s[1], s[2]));
}

/* ---------------------------------------------------------------- 파트너 펫 & 마을 일꾼 */
const pet = { active: false, group: null, model: null, mixer: null, actions: null, key: null, pos: new THREE.Vector2(0, 0), cd: 3.0, bob: 0, labelEl: null, elem: 'smoke', shiny: false };
const workers = [];
const YARD = { x: -6.8, z: 16.5, r: 4.0 };

function makeMiniMonster(key, scaleMul){
  const tpl = LIB.monsters[key]; if (!tpl) return null;
  const mon = MON[key]; const m = cloneModel(tpl);
  const s = (mon.h / mon.n) * (scaleMul || 0.55);
  m.scale.setScalar(s); m.position.y = (mon.hover || 0) - mon.ymin * s; m.rotation.y = 0;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.roughness = 0.7; } } });
  const mixer = new THREE.AnimationMixer(m);
  const acts = mapActs(tpl.animations || []); const actions = {};
  Object.keys(acts).forEach(k => { if (acts[k]) actions[k] = mixer.clipAction(acts[k]); });
  const act = actions.run || actions.walk || actions.idle; if (act) act.play();
  return { model: m, mixer, actions, def: mon };
}
function refreshPet(){
  if (pet.group) { actorGroup.remove(pet.group); if (pet.labelEl && pet.labelEl.parentNode) pet.labelEl.parentNode.removeChild(pet.labelEl); }
  pet.active = false;
  const ent = GAME.captured.find(c => c.id === GAME.petId) || GAME.captured[0];
  if (ent) GAME.petId = ent.id;
  if (!ent) return;
  const mm = makeMiniMonster(ent.key, 0.62); if (!mm) return;
  pet.group = new THREE.Group(); pet.group.add(mm.model); actorGroup.add(pet.group);
  pet.model = mm.model; pet.mixer = mm.mixer; pet.actions = mm.actions; pet.key = ent.key; pet.elem = ent.elem || MON[ent.key].elem; pet.shiny = !!ent.shiny;
  pet.pos.set(player.pos.x + 1.5, player.pos.z + 1.5); pet.active = true; pet.cd = 2.5;
  if (ent.shiny) { const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gs.position.y = MON[ent.key].h * 0.35; gs.scale.setScalar(1.4); pet.group.add(gs); }
  pet.labelEl = document.createElement('div'); pet.labelEl.className = 'rlabel'; pet.labelEl.innerHTML = '<span class="em">' + (pet.elem === 'heal' ? '💚' : pet.elem === 'fire' ? '🔥' : pet.elem === 'ice' ? '❄️' : '💨') + '</span>' + (ent.shiny ? '✨ ' : '') + ent.name;
  $('#bars').appendChild(pet.labelEl);
}
function updatePet(dt, t){
  if (!pet.active || !pet.group) return;
  pet.group.visible = !inHouse;
  if (pet.labelEl) pet.labelEl.style.display = (inHouse || !pet.group.visible) ? 'none' : 'block';
  if (inHouse) return;
  // 플레이어 뒤를 부드럽게 따라옴
  const back = player.facing + Math.PI;
  const tx = player.pos.x + Math.sin(back) * 1.9 + Math.cos(back) * 0.6, tz = player.pos.z + Math.cos(back) * 1.9 - Math.sin(back) * 0.6;
  pet.pos.x = lerp(pet.pos.x, tx, Math.min(1, dt * 4.2)); pet.pos.y = lerp(pet.pos.y, tz, Math.min(1, dt * 4.2));
  const dx = tx - pet.pos.x, dz = tz - pet.pos.y; const moving = Math.hypot(dx, dz) > 0.15;
  pet.bob += dt;
  pet.group.position.set(pet.pos.x, Math.sin(pet.bob * 3) * 0.12 + 0.1, pet.pos.y);
  if (moving) pet.group.rotation.y = Math.atan2(player.pos.x - pet.pos.x, player.pos.z - pet.pos.y);
  const a = pet.actions; const want = moving ? (a.run || a.walk || a.idle) : a.idle;
  if (want && pet._cur !== want) { if (pet._cur) pet._cur.fadeOut(0.15); want.reset().fadeIn(0.15).play(); pet._cur = want; }
  pet.mixer.update(dt);
  // 속성 스킬
  pet.cd -= dt;
  if (pet.cd <= 0 && player.state !== 'down' && distToPlayer(pet.pos.x, pet.pos.y) < 16) {
    pet.cd = 6.5;
    castPetSkill();
  }
  if (pet.labelEl) {
    const p = project(pet.pos.x, MON[pet.key].h * 0.62 + 0.6, pet.pos.y);
    if (p.visible && distToPlayer(pet.pos.x, pet.pos.y) < 24) { pet.labelEl.style.opacity = '1'; pet.labelEl.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-100%)'; }
    else pet.labelEl.style.opacity = '0';
  }
}
function castPetSkill(){
  const px = pet.pos.x, pz = pet.pos.y;
  if (pet.elem === 'heal') {
    if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + 14); updateHpUI(); spawnBurst(player.pos.x, 1.2, player.pos.z, 0x8ff0a0, { count: 18, speed: 2.2, up: 2.0, dur: 0.8, size: 0.22 }); spawnRing(player.pos.x, player.pos.z, { color: 0x8ff0a0, r0: 0.4, r1: 2.0, dur: 0.6, opacity: 0.9 }); Sfx.rest(); spawnDamage(player.pos.x, 2.1, player.pos.z, '+14', 'dodge'); toast('🍄 펫 치유 +14'); }
  } else if (pet.elem === 'fire') {
    const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured');
    let best = null, bd = 9;
    list.forEach(e => { const d = Math.hypot(e.pos.x - px, e.pos.y - pz); if (d < bd) { bd = d; best = e; } });
    if (best) { best.takeHit(20 + GAME.level * 3, { x: 0, z: 0 }, 2, false); spawnBurst(best.pos.x, 1.2, best.pos.y, 0xff7a2e, { count: 22, speed: 4.6, up: 2.2 }); spawnRing(best.pos.x, best.pos.y, { color: 0xff7a2e, r0: 0.4, r1: 2.2, dur: 0.45, opacity: 0.9 }); Sfx.fire(); spawnDamage(best.pos.x, 1.8 + best.height * 0.6, best.pos.y, '🔥', ''); }
  } else if (pet.elem === 'ice') {
    let n = 0; getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured' || e.mirror) return; if (Math.hypot(e.pos.x - px, e.pos.y - pz) < 6.5) { e.slowT = 2.5; n++; spawnRing(e.pos.x, e.pos.y, { color: 0x8fe6ff, r0: 0.3, r1: 1.5, dur: 0.5, opacity: 0.9, y: 0.07 }); } });
    if (n) { spawnBurst(px, 1.0, pz, 0x8fe6ff, { count: 18, speed: 3.6, up: 1.4 }); Sfx.gem(); toast('❄️ 펫 냉기 — 적 둔화!'); }
  } else {
    const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror);
    let best = null, bd = 7;
    list.forEach(e => { const d = Math.hypot(e.pos.x - px, e.pos.y - pz); if (d < bd) { bd = d; best = e; } });
    if (best) { spawnPuff(best.pos.x, 0.9, best.pos.y, { count: 8, size: 0.7, color: 0xd8c8b8, opacity: 0.5, dur: 0.7, grow: 3.2 }); best.slowT = 1.8; if (best.state === 'chase') { best.state = 'idle'; best.wanderT = 1.6; } Sfx.roll(); toast('💨 펫 연막 — 적 혼란!'); }
  }
}
function distToPlayer(x, z){ return Math.hypot(player.pos.x - x, player.pos.z - z); }

function refreshWorkers(){
  workers.forEach(w => { if (w.group) { actorGroup.remove(w.group); } if (w.bubbleEl && w.bubbleEl.parentNode) w.bubbleEl.parentNode.removeChild(w.bubbleEl); });
  workers.length = 0;
  GAME.workers = GAME.workers.filter(id => GAME.captured.some(c => c.id === id));
  GAME.workers.slice(0, 5).forEach((id, i) => {
    const ent = GAME.captured.find(c => c.id === id); if (!ent) return;
    const mm = makeMiniMonster(ent.key, 0.5); if (!mm) return;
    const g = new THREE.Group(); g.add(mm.model); actorGroup.add(g);
    const a = i / Math.max(1, GAME.workers.length) * TAU, rr = 1.8 + (i % 3) * 0.8;
    const w = { id, ent, group: g, model: mm.model, mixer: mm.mixer, actions: mm.actions, key: ent.key, angle: a, rad: rr, target: null, produceT: 3 + i * 1.5, bubble: null, bubbleEl: document.createElement('div'), bob: Math.random() * 6 };
    w.bubbleEl.className = 'wbub'; w.bubbleEl.style.display = 'none'; $('#bars').appendChild(w.bubbleEl);
    workers.push(w);
  });
}
function updateWorkers(dt, t){
  const inside = inHouse;
  workers.forEach(w => {
    w.group.visible = !inside;
    if (inside) { if (w.bubbleEl) w.bubbleEl.style.display = 'none'; return; }
    w.produceT -= dt;
    if (w.produceT <= 0 && !w.bubble) {
      w.produceT = 8 + Math.random() * 5;
      const r = Math.random();
      w.bubble = r < 0.6 ? { type: 'coin', icon: '🪙', amt: Math.round(rand(8, 20)) } : r < 0.86 ? { type: 'berry', icon: '🍓', amt: 1 } : { type: 'stone', icon: '💎', amt: 1 };
    }
    // 목표(마당 안 랜덤)를 천천히 배회
    if (!w.target) { const a = Math.random() * TAU, r = Math.random() * YARD.r; w.target = new THREE.Vector2(YARD.x + Math.cos(a) * r, YARD.z + Math.sin(a) * r); }
    const dx = w.target.x - w.group.position.x, dz = w.target.y - w.group.position.z, d = Math.hypot(dx, dz);
    w.bob += dt;
    if (d > 0.25) { w.group.position.x += dx / d * 0.9 * dt; w.group.position.z += dz / d * 0.9 * dt; w.group.rotation.y = Math.atan2(dx, dz); const a = w.actions; const want = a.walk || a.idle; if (want && w._cur !== want) { if (w._cur) w._cur.fadeOut(0.15); want.reset().fadeIn(0.15).play(); w._cur = want; } }
    else { w.target = null; const a = w.actions; const want = a.idle; if (want && w._cur !== want) { if (w._cur) w._cur.fadeOut(0.15); want.reset().fadeIn(0.15).play(); w._cur = want; } }
    w.group.position.y = Math.sin(w.bob * 2.4) * 0.05;
    w.mixer.update(dt);
    if (w.bubble) {
      const p = project(w.group.position.x, MON[w.key].h * 0.62 + 0.7, w.group.position.z);
      if (p.visible) { w.bubbleEl.style.display = 'block'; w.bubbleEl.textContent = w.bubble.icon; w.bubbleEl.style.transform = 'translate(' + p.x + 'px,' + (p.y - 10 + Math.sin(t * 3 + w.bob) * 4) + 'px) translate(-50%,-100%)'; } else w.bubbleEl.style.display = 'none';
    } else w.bubbleEl.style.display = 'none';
  });
}
function harvestWorker(w){
  if (!w || !w.bubble) return false;
  const b = w.bubble; w.bubble = null; w.produceT = 7 + Math.random() * 4;
  if (b.type === 'coin') { GAME.coins += b.amt; toast('🪙 +' + b.amt + ' 수확!'); }
  else if (b.type === 'berry') { GAME.berries += b.amt; toast('🍓 열매 +' + b.amt + ' 수확!'); }
  else { GAME.stones += b.amt; toast('💎 강화석 +' + b.amt + ' 수확!'); }
  Sfx.coin(); vibrate(10); spawnBurst(w.group.position.x, 1.0, w.group.position.z, 0xffe08a, { count: 14, speed: 2.6, up: 2.2 });
  addExp(4); updateHUD(); advanceMission('harvest'); onQuestEvent('harvest'); saveGame(); return true;
}

/* ---------------------------------------------------------------- NPC (기본 3인 + 엉뚱한 철학자 + 밤의 암상인) */
const npcs = [];
function makeNpc(id, name, icon, heroFile, tintHex, x, z, ry, scaleMul){
  const tpl = LIB.heroes[heroFile] || LIB.heroes.knight; if (!tpl) return null;
  const m = cloneModel(tpl); const s = (HEROES[heroFile] ? HEROES[heroFile].scale : 0.78) * (scaleMul || 0.95);
  m.scale.setScalar(s); const box = new THREE.Box3().setFromObject(m); m.position.y = -box.min.y;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.color.set(tintHex || '#ffffff'); } } });
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); g.rotation.y = ry || 0; actorGroup.add(g);
  const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
  const idleClip = byName['Idle']; const act = idleClip ? mixer.clipAction(idleClip) : null; if (act) act.play();
  const labelEl = document.createElement('div'); labelEl.className = 'rlabel'; labelEl.innerHTML = '<span class="em">' + icon + '</span>' + name; $('#bars').appendChild(labelEl);
  const n = { id, name, icon, x, z, group: g, mixer, labelEl, r: 1.9, active: true };
  CIRCLES.push({ x, z, r: 0.42 });
  npcs.push(n); return n;
}
let nightMerchant = null;
function buildNPCs(){
  makeNpc('villager', '주민 미나', '🧑‍🌾', 'rogue_hooded', '#d8f0c0', 3.2, 3.6, -2.2, 0.92);
  makeNpc('merchant', '상인 도리스', '🧺', 'mage', '#ffe2b8', 10.4, 1.2, -1.2, 0.88);
  makeNpc('smith', '대장장이 그렌', '🔨', 'barbarian', '#e0c2a0', -9.0, 1.6, 1.4, 0.95);
  makeNpc('philosopher', '양파 마법사', '🧅', 'mage', '#d8c2ff', -1.2, 4.4, 2.6, 0.86);
  nightMerchant = makeNpc('nightMerchant', '밤의 암상인', '🕯️', 'rogue_hooded', '#8a7ab0', -8.4, 8.2, 1.0, 0.9);
  if (nightMerchant) { nightMerchant.active = false; nightMerchant.group.visible = false; nightMerchant.labelEl.style.display = 'none'; }
}
function updateNPCs(dt, t){
  npcs.forEach(n => {
    const vis = n.active && !inHouse; n.group.visible = vis;
    if (n.mixer) n.mixer.update(dt);
    if (!vis) { n.labelEl.style.opacity = '0'; return; }
    const p = project(n.x, 2.5, n.z);
    if (p.visible && distToPlayer(n.x, n.z) < 26) { n.labelEl.style.opacity = '1'; n.labelEl.style.transform = 'translate(' + p.x + 'px,' + (p.y + Math.sin(t * 2 + n.x) * 3) + 'px) translate(-50%,-100%)'; }
    else n.labelEl.style.opacity = '0';
  });
}

/* ---------------------------------------------------------------- 도둑! (잡으면 보물 주머니) */
const thief = { active: false, group: null, model: null, mixer: null, actions: null, pos: new THREE.Vector2(), target: null, state: 'sneak', t: 0, labelEl: null, bagEl: null, spawnT: 16 };
function spawnThief(){
  if (thief.active || inHouse || defense.active) return;
  const tpl = LIB.heroes.rogue_hooded; if (!tpl) return;
  const m = cloneModel(tpl); const s = 0.8; m.scale.setScalar(s); const box = new THREE.Box3().setFromObject(m); m.position.y = -box.min.y;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.color.set('#5a4a6a'); } } });
  const g = new THREE.Group(); g.add(m);
  const a = Math.random() * TAU, r = 17;
  thief.pos.set(Math.cos(a) * r, Math.sin(a) * r);
  actorGroup.add(g);
  const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
  const actions = {}; ['Idle', 'Walking_A', 'Running_A'].forEach(k => { if (byName[k]) actions[k] = mixer.clipAction(byName[k]); });
  thief.group = g; thief.model = m; thief.mixer = mixer; thief.actions = actions; thief.active = true; thief.state = 'sneak'; thief.t = 0;
  thief.target = new THREE.Vector2(srange(-6, 6), srange(-6, 6));
  if (!thief.labelEl) { thief.labelEl = document.createElement('div'); thief.labelEl.className = 'rlabel bubble'; $('#bars').appendChild(thief.labelEl); }
  if (actions.Running_A) actions.Running_A.play();
  toast('🦹 수상한 도둑이 나타났다! 잡아서 보물을 빼앗아라!');
  Sfx.click();
}
function updateThief(dt, t){
  if (!thief.active || !thief.group) return;
  thief.group.visible = !inHouse;
  if (inHouse) { thief.labelEl.style.display = 'none'; return; }
  thief.t += dt;
  const pd = distToPlayer(thief.pos.x, thief.pos.y);
  let sp = 1.6, animName = 'Walking_A';
  if (thief.state === 'sneak') {
    if (pd < 5.5) { thief.state = 'flee'; thief.t = 0; thief.sayT = 1.4; Sfx.telegraph(); vibrate(14); }
    else { const dx = thief.target.x - thief.pos.x, dz = thief.target.y - thief.pos.y, d = Math.hypot(dx, dz) || 1; if (d < 0.5) thief.target.set(srange(-8, 8), srange(-8, 8)); thief.pos.x += dx / d * sp * dt; thief.pos.y += dz / d * sp * dt; thief.group.rotation.y = Math.atan2(dx, dz); }
  } else if (thief.state === 'flee') {
    sp = 5.0; animName = 'Running_A';
    const dx = thief.pos.x - player.pos.x, dz = thief.pos.y - player.pos.z, d = Math.hypot(dx, dz) || 1;
    thief.pos.x += dx / d * sp * dt; thief.pos.y += dz / d * sp * dt; thief.group.rotation.y = Math.atan2(dx, dz);
    if (Math.hypot(thief.pos.x, thief.pos.y) > 36 || thief.t > 14) { thiefEscape(); return; }
  }
  // 도망가면 주기적으로 다시 추적 방향도 틀지 않고 직선 도주
  thief.group.position.set(thief.pos.x, 0, thief.pos.y); thief.mixer.update(dt);
  const a = thief.actions; const want = a[animName]; if (want && thief._cur !== want) { if (thief._cur) thief._cur.fadeOut(0.12); want.reset().fadeIn(0.12).play(); thief._cur = want; }
  const p = project(thief.pos.x, 2.35, thief.pos.y);
  if (p.visible && pd < 26) {
    thief.labelEl.style.display = 'block'; thief.labelEl.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-100%)';
    thief.labelEl.textContent = thief.state === 'flee' ? '🏃💨 히히 이건 내 거!' : '🦹 도둑! 💰';
  } else thief.labelEl.style.display = 'none';
}
function thiefEscape(){ thief.active = false; if (thief.group) actorGroup.remove(thief.group); if (thief.labelEl) thief.labelEl.style.display = 'none'; toast('도둑이 도망쳤다… 다시 나타날 거예요!'); }
function catchThief(){
  if (!thief.active) return;
  const gx = thief.pos.x, gz = thief.pos.y;
  thief.active = false; if (thief.group) actorGroup.remove(thief.group); if (thief.labelEl) thief.labelEl.style.display = 'none';
  const coins = Math.round(rand(45, 85)) + GAME.level * 6, orbs = 1 + (Math.random() < 0.4 ? 1 : 0);
  GAME.coins += coins; GAME.orbs += orbs; addExp(24);
  banner('🦹 도둑 체포! 보물 주머니 +' + coins + '🪙 +구슬' + orbs, 'shiny');
  Sfx.coin(); Sfx.gem(); vibrate([18, 40, 22]);
  spawnBurst(gx, 1.0, gz, 0xffd45e, { count: 30, speed: 5, up: 2.6 }); spawnRing(gx, gz, { color: 0xffd45e, r0: 0.4, r1: 2.8, dur: 0.6, opacity: 0.95 }); spawnBeam(gx, gz, 0xffd45e, { dur: 1.4, r: 0.4 });
  updateHUD(); advanceMission('thief'); saveGame();
}

/* ---------------------------------------------------------------- 내 집 (실내 토글) */
let inHouse = false;
function enterHouse(){
  if (inHouse) return;
  inHouse = true; closeDialog(); closeShop(); closeMenu();
  const v = $('#fadeVeil'); v.classList.add('on');
  setTimeout(() => {
    world.visible = false; actorGroup.visible = false; if (pollen) pollen.visible = false; interiorGroup.visible = true;
    player.pos.set(0, 0, 1.6); player.state = 'idle'; player.stateT = 0; player.y = 0; player.vy = 0; player.knock.set(0, 0, 0); player.facing = Math.PI;
    cam.yaw = 0; cam.pitch = 0.58; cam.dist = 18.0; cam.ty = 0.9;
    interiorHide.forEach(m => { if (m) m.visible = false; });
    camera.fov = (window.innerWidth / window.innerHeight < 0.8) ? 84 : 46; camera.updateProjectionMatrix();
    sun.intensity = 0.35; sun.castShadow = false; hemi.intensity = 0.5; ambient.intensity = 0.34; rimLight.intensity = 0.1;
    renderer.shadowMap.autoUpdate = true; renderer.shadowMap.needsUpdate = true;
    scene.fog.near = 200; scene.fog.far = 400;
    npcs.forEach(n => { if (n.labelEl) n.labelEl.style.opacity = '0'; });
    if (pet.labelEl) pet.labelEl.style.display = 'none';
    workers.forEach(w => { if (w.bubbleEl) w.bubbleEl.style.display = 'none'; });
    if (targetRing) targetRing.visible = false;
    syncTrophies();
    cam.target.set(0, 0.9, -0.8); cam.pos.set(0, 0.9 + Math.sin(cam.pitch) * cam.dist, -0.8 + Math.cos(cam.pitch) * cam.dist); camera.position.copy(cam.pos);
    v.classList.remove('on');
  }, 320);
  banner('🏠 내 집에 들어왔다! 편히 쉬어 가자', '');
}
function exitHouse(){
  if (!inHouse) return;
  const v = $('#fadeVeil'); v.classList.add('on');
  setTimeout(() => {
    inHouse = false; interiorGroup.visible = false; interiorHide.forEach(m => { if (m) m.visible = true; }); world.visible = true; actorGroup.visible = true; if (pollen) pollen.visible = true;
    camera.fov = (window.innerWidth / window.innerHeight < 0.8) ? 56 : 50; camera.updateProjectionMatrix();
    player.pos.set(0, 0, -11.8); player.facing = 0; player.state = 'idle'; player.stateT = 0; player.knock.set(0, 0, 0);
    cam.yaw = 0; cam.pitch = 0.32; cam.dist = 11.2; cam.ty = 1.35;
    const k0 = nightAmount(); sun.intensity = lerp(2.25, 0.22, k0); sun.castShadow = (typeof GFX !== 'undefined') ? GFX.shadows : true; hemi.intensity = lerp(0.62, 0.3, k0); ambient.intensity = lerp(0.12, 0.2, k0); rimLight.intensity = lerp(0.5, 0.16, k0);
    scene.fog.near = 74; scene.fog.far = 250;
    v.classList.remove('on');
  }, 320);
}
function syncTrophies(){ const n = Math.min(interiorTrophies.length, GAME.captured.length + GAME.defenseCleared + GAME.shinyCaught); interiorTrophies.forEach((t, i) => { t.visible = i < n; }); }
function restAtBed(){ player.hp = player.maxHp; player.sp = player.maxSp; updateHpUI(); Sfx.rest(); vibrate(12); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe2a0, { count: 26, speed: 2.4, up: 2.6, dur: 0.9, size: 0.24 }); spawnRing(player.pos.x, player.pos.z, { color: 0xffe2a0, r0: 0.4, r1: 2.6, dur: 0.7, opacity: 0.95 }); toast('🛏️ 꿀로 몸이 상쾌해졌다! HP 100%'); banner('💤 푹 쉬었더니 체력이 가득 찼다!', ''); }

/* ---------------------------------------------------------------- 미니게임 3종 (본 게임 보상 직결) */
const MG = { active: false, kind: null, t: 0, dur: 30, score: 0, combo: 0, comboT: 0, barrels: [], rings: [], ringIdx: 0, chest: null, chestPos: null, sparkle: null, beepT: 0, done: false };
function showEventHud(title, timer, score){ const h = $('#eventHud'); h.classList.add('show'); $('#eventTitle').textContent = title; $('#eventTimer').textContent = timer; $('#eventScore').textContent = score || ''; }
function hideEventHud(){ $('#eventHud').classList.remove('show'); }
function clearMinigameObjs(){
  MG.barrels.forEach(b => { if (b.group) world.remove(b.group); }); MG.barrels = [];
  MG.rings.forEach(r => { if (r.mesh) scene.remove(r.mesh); }); MG.rings = [];
  if (MG.chest) { world.remove(MG.chest); MG.chest = null; }
  if (MG.sparkle) { scene.remove(MG.sparkle); MG.sparkle = null; }
}
function startMinigame(kind){
  if (MG.active) endMinigame(false);
  closeMenu(); closeDialog(); closeShop();
  if (inHouse) exitHouse();
  MG.active = true; MG.kind = kind; MG.t = 0; MG.score = 0; MG.combo = 0; MG.comboT = 0; MG.done = false;
  if (kind === 'barrel') {
    MG.dur = 30;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + 0.2, r = srange(2.6, 8.2);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.95;
      const g = new THREE.Group(); const gltf = LIB.props['barrel']; if (!gltf) continue;
      const m = cloneModel(gltf); m.scale.setScalar(1.15); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(m);
      const box = new THREE.Box3().setFromObject(g); m.position.y = -box.min.y; g.position.set(x, 0, z); g.rotation.y = srange(0, TAU); world.add(g);
      MG.barrels.push({ group: g, x, z, hp: 2, dead: false });
    }
    player.pos.set(0, 0, 6.5); player.facing = Math.PI;
    banner('🪓 나무통 부수기! 30초 안에 최대한 부숴라!', ''); showEventHud('🪓 나무통 부수기', '30.0', '점수 0'); Sfx.horn();
  } else if (kind === 'lantern') {
    MG.dur = 45; MG.ringIdx = 0;
    const pts = [[0, 24], [-16, 26], [-30, 30], [-40, 16], [-28, 4], [-14, -8], [4, -22], [22, -22], [36, -30]];
    // 실제 루트: 마을 앞 → 들판 → 연못 → 숲 입구 → 유적 (8개 고리)
    const route = [[0, 20], [-14, 26], [-27, 36], [-39, 22], [-30, 2], [-16, -10], [6, -24], [24, -26], [36, -32]];
    route.forEach((p, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 10, 28), new THREE.MeshBasicMaterial({ color: i === 0 ? 0xffe08a : 0x8fe6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
      ring.position.set(p[0], 1.8, p[1]); scene.add(ring); MG.rings.push({ mesh: ring, x: p[0], z: p[1], got: false });
    });
    player.pos.set(0, 0, 14); player.facing = Math.PI;
    banner('🏮 등불 달리기! 빛의 고리 8개를 순서대로 통과해라!', ''); showEventHud('🏮 등불 달리기', '45.0', '0 / 8'); Sfx.horn();
  } else if (kind === 'treasure') {
    MG.dur = 60;
    const spots = [[-36, 32], [-30, 38], [-42, 26], [-36, -30], [-30, -38], [-42, -24], [36, -32], [42, -24], [30, -38], [0, 42]];
    const sp = pick(spots); MG.chestPos = sp;
    const g = new THREE.Group(); const cmat = new THREE.MeshStandardMaterial({ color: 0xb07832, roughness: 0.6, metalness: 0.3 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.7), cmat); base.position.y = 0.32; base.castShadow = true; g.add(base);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.0, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd8a43a, roughness: 0.4, metalness: 0.6 })); lid.rotation.z = Math.PI / 2; lid.position.y = 0.62; g.add(lid);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffa020, emissiveIntensity: 0.8 })); lock.position.set(0, 0.5, 0.38); g.add(lock);
    g.position.set(sp[0], 0, sp[1]); world.add(g); MG.chest = g;
    const sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp2.position.set(sp[0], 1.2, sp[1]); sp2.scale.setScalar(1.4); scene.add(sp2); MG.sparkle = sp2;
    banner('🗺️ 숨은 보물상자 찾기! 가까워질수록 반짝임·소리가 커져요!', ''); showEventHud('🗺️ 보물 탐지', '60.0', '소리 힌트 🔈'); Sfx.gem();
  }
  saveGame();
}
function endMinigame(success){
  if (!MG.active) return;
  const kind = MG.kind;
  MG.active = false; hideEventHud();
  if (kind === 'barrel') {
    const score = MG.score; if (score > GAME.bestBarrel) GAME.bestBarrel = score;
    const coins = 25 + Math.round(score * 1.8), orbs = Math.floor(score / 40);
    GAME.coins += coins; GAME.orbs += orbs; addExp(10 + Math.floor(score / 8));
    banner('🪓 나무통 부수기 종료! 점수 ' + score + ' · +' + coins + '🪙' + (orbs ? ' +구슬 ' + orbs : ''), 'shiny'); Sfx.gem(); advanceMission('minigame'); onQuestEvent('minigame');
  } else if (kind === 'lantern') {
    const cleared = MG.ringIdx; const coins = 20 + cleared * 12, stones = cleared >= 8 ? 2 : 0;
    GAME.coins += coins; GAME.stones += stones; if (cleared >= 8 && MG.dur - MG.t < GAME.bestLantern) GAME.bestLantern = MG.dur - MG.t;
    banner(cleared >= 8 ? '🏮 등불 달리기 완주! +' + coins + '🪙 +강화석 ' + stones : '🏮 등불 달리기 ' + cleared + '/8 · +' + coins + '🪙', cleared >= 8 ? 'shiny' : ''); Sfx.gem(); advanceMission('minigame'); onQuestEvent('minigame');
  } else if (kind === 'treasure' && !success) { banner('🗺️ 보물상자를 못 찾았다… 다시 도전!', ''); }
  clearMinigameObjs(); updateHUD(); saveGame();
}
function hitEventProps(c){
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  // 나무통
  if (MG.active && MG.kind === 'barrel') {
    for (const b of MG.barrels) {
      if (b.dead) continue; const d = Math.hypot(b.x - player.pos.x, b.z - player.pos.z);
      if (d > c.range + 0.6) continue;
      const ang = Math.acos(clamp(((b.x - player.pos.x) * fx + (b.z - player.pos.z) * fz) / (d || 1), -1, 1));
      if (ang > c.arc * 0.5 + 0.45 && d > 1.4) continue;
      b.hp--; b.group.rotation.z = rand(-0.12, 0.12); Sfx.wood(); spawnPuff(b.x, 0.8, b.z, { count: 3, size: 0.34, color: 0xe2c08a, opacity: 0.55, dur: 0.4 });
      if (b.hp <= 0) {
        b.dead = true; world.remove(b.group); MG.combo = MG.comboT > 0 ? MG.combo + 1 : 1; MG.comboT = 1.8;
        const pts = 10 * Math.min(5, MG.combo); MG.score += pts;
        spawnBurst(b.x, 0.8, b.z, 0xffd08a, { count: 18, speed: 4.2, up: 2.2 }); spawnRing(b.x, b.z, { color: 0xffd08a, r0: 0.3, r1: 1.6, dur: 0.35, opacity: 0.85, y: 0.06 });
        spawnDamage(b.x, 1.4, b.z, '+' + pts + (MG.combo > 1 ? ' x' + MG.combo : ''), 'crit'); vibrate(10); Sfx.hit(true); shake = Math.max(shake, 0.08);
      }
    }
  }
  // 도둑 체포
  if (thief.active && thief.state !== 'caught') {
    const d = Math.hypot(thief.pos.x - player.pos.x, thief.pos.y - player.pos.z);
    if (d < c.range + 0.9) catchThief();
  }
  // 유적 드래곤 보스 (방어전 보스
  if (defense.active && defense.wave === 3 && defense.boss && defense.boss.state !== 'dead') {
    // Enemy.takeHit 에서 처리
  }
}
function updateMinigame(dt, t){
  if (!MG.active) return;
  MG.t += dt; const left = Math.max(0, MG.dur - MG.t);
  if (MG.comboT > 0) { MG.comboT -= dt; if (MG.comboT <= 0) MG.combo = 0; }
  if (MG.kind === 'barrel') {
    $('#eventTimer').textContent = left.toFixed(1); $('#eventScore').textContent = '점수 ' + MG.score + (MG.combo > 1 ? ' · x' + MG.combo : '');
    if (left <= 0 || MG.barrels.every(b => b.dead)) endMinigame(true);
  } else if (MG.kind === 'lantern') {
    const next = MG.rings[MG.ringIdx];
    $('#eventTimer').textContent = left.toFixed(1); $('#eventScore').textContent = MG.ringIdx + ' / ' + MG.rings.length;
    MG.rings.forEach((r, i) => { r.mesh.rotation.y = t * (i === MG.ringIdx ? 2.2 : 0.8); r.mesh.material.opacity = i < MG.ringIdx ? 0.15 : i === MG.ringIdx ? 0.95 : 0.45; r.mesh.material.color.setHex(i === MG.ringIdx ? 0xffe08a : 0x8fe6ff); });
    if (next) {
      const d = Math.hypot(next.x - player.pos.x, next.z - player.pos.z);
      if (d < 1.9) { next.got = true; MG.ringIdx++; Sfx.gem(); spawnRing(next.x, next.z, { color: 0xffe08a, r0: 0.4, r1: 2.4, dur: 0.5, opacity: 0.95 }); spawnBurst(next.x, 1.6, next.z, 0xffe08a, { count: 18, speed: 3.4, up: 2.2 }); GAME.coins += 10; updateHUD(); toast('🏮 고리 ' + MG.ringIdx + '/8 통과! +10🪙'); if (MG.ringIdx >= MG.rings.length) endMinigame(true); }
    }
    if (left <= 0) endMinigame(false);
  } else if (MG.kind === 'treasure') {
    const cp = MG.chestPos; if (!cp) return;
    const d = Math.hypot(cp[0] - player.pos.x, cp[1] - player.pos.z);
    $('#eventTimer').textContent = left.toFixed(1); $('#eventScore').textContent = d < 2.4 ? '💎 여기다! 열어!' : ('소리 힌트 ' + (d < 8 ? '🔊🔊🔊' : d < 18 ? '🔊🔊' : '🔊'));
    if (MG.sparkle) { MG.sparkle.material.opacity = (0.35 + 0.55 * Math.abs(Math.sin(t * (2 + (30 - Math.min(28, d)) * 0.35)))) * (d < 20 ? 1 : 0.45); MG.sparkle.scale.setScalar(0.7 + Math.max(0, 1 - d / 24) * 1.8); }
    if (MG.chest) { MG.chest.rotation.y = Math.sin(t * 1.4) * 0.08; MG.chest.scale.setScalar(1 + Math.sin(t * 3) * 0.02); }
    MG.beepT -= dt;
    if (MG.beepT <= 0) { MG.beepT = clamp(d / 22, 0.22, 0.95); Sfx.combo(Math.round(clamp(8 - d / 4, 1, 8))); }
    if (left <= 0) endMinigame(false);
  }
}
function openTreasureChest(){
  if (!(MG.active && MG.kind === 'treasure' && MG.chestPos)) return;
  const cp = MG.chestPos; if (Math.hypot(cp[0] - player.pos.x, cp[1] - player.pos.z) > 2.6) return;
  const coins = Math.round(rand(60, 110)), orbs = 2, stone = 1;
  GAME.coins += coins; GAME.orbs += orbs; GAME.stones += stone; addExp(20);
  banner('🎁 보물상자 발견! +' + coins + '🪙 +구슬 ' + orbs + ' +강화석 ' + stone, 'shiny'); Sfx.capturePop(); vibrate([16, 30, 20]);
  spawnBurst(cp[0], 1.0, cp[1], 0xffe08a, { count: 34, speed: 5.4, up: 3.0 }); spawnBeam(cp[0], cp[1], 0xffe08a, { dur: 1.8, r: 0.5 });
  MG.done = true; endMinigame(true); updateHUD(); advanceMission('minigame'); saveGame();
}

/* ---------------------------------------------------------------- 밤 3분 등불 디펜스 (Co-op) */
const defense = { active: false, wave: 0, waveT: 0, lanternHp: 100, maxHp: 100, t: 0, list: [], boss: null, spawnDone: false, timer: 180, triggers: 0 };
function startDefense(fromBell){
  if (defense.active || inHouse) return;
  if (GAME.defenseCleared > 0 && !fromBell) { /* 밤 자동은 한 번만 */ }
  defense.active = true; defense.wave = 0; defense.waveT = 1.2; defense.lanternHp = defense.maxHp; defense.t = 0; defense.list = []; defense.boss = null; defense.spawnDone = false; defense.timer = 200;
  closeMenu(); closeDialog(); closeShop();
  banner('🏮 밤의 등불 디펜스 시작! 종을 지켜라!', 'danger'); Sfx.bell(); Sfx.horn(); vibrate([20, 40, 20]);
  showEventHud('🏮 등불 디펜스', '웨이브 0/3', '등불 100%');
  if (fromBell) spawnRing(3.6, 7.4, { color: 0xffe08a, r0: 0.5, r1: 5.5, dur: 0.8, opacity: 0.9 });
  // 보스 등장 대비 줌아웃
  cam.dist = Math.max(cam.dist, 14.5);
}
const WAVE_DEFS = [
  { name: '선인장·버섯 무리', list: ['cactus', 'mushroom', 'cactus', 'mushroom'] },
  { name: '고블린·예티 습격', list: ['goblin', 'yeti', 'goblin', 'zombie'] },
  { name: '화염 드래곤 보스', list: ['dragon'] }
];
function spawnDefenseWave(w){
  const def = WAVE_DEFS[w]; if (!def) return;
  defense.wave = w + 1; defense.spawnDone = true; defense.waveT = 0;
  banner('🌙 웨이브 ' + (w + 1) + ' · ' + def.name, 'danger'); Sfx.horn();
  def.list.forEach((key, i) => {
    const a = (i / def.list.length) * TAU + w * 0.7, r = 27;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const e = spawnEnemy(key, x, z, { wave: true, boss: key === 'dragon', name: MON[key].name });
    if (!e) return;
    e.isWave = true; e.isMarching = true; e.state = 'chase'; e.play('run', { loop: true });
    e.onDie = (en) => onDefenseKill(en);
    defense.list.push(e);
    if (key === 'dragon') defense.boss = e;
  });
  if (w === 2) { bossIntro(); }
}
function bossIntro(){
  const e = defense.boss; if (!e) return;
  banner('🐉 화염 드래곤 등장!!', 'danger');
  cam.dist = 17; shake = Math.max(shake, 0.35);
  spawnBeam(e.pos.x, e.pos.y, 0xff5a2a, { dur: 2.4, r: 1.0 }); spawnRing(e.pos.x, e.pos.y, { color: 0xff5a2a, r0: 0.8, r1: 6.5, dur: 0.8, opacity: 0.9 });
  Sfx.roar && Sfx.roar(); Sfx.telegraph(); vibrate([30, 60, 30]);
  // 붉은 등불 점등
  lanternGlows.forEach(g => { if (!g.red) { g.sp.material.color.setHex(0xff6a3a); g.red = true; } });
  setTimeout(() => { lanternGlows.forEach(g => { g.sp.material.color.setHex(0xffc46b); g.red = false; }); }, 6000);
}
function onDefenseKill(en){
  if (!defense.active) return;
  defense.list = defense.list.filter(x => x !== en);
  if (en === defense.boss) defense.boss = null;
}
function finishDefense(win){
  if (!defense.active) return;
  defense.active = false; hideEventHud();
  if (win) {
    GAME.defenseCleared++; const coins = 160, orbs = 3, stones = 3;
    GAME.coins += coins; GAME.orbs += orbs; GAME.stones += stones; addExp(60);
    banner('🏮 등불 디펜스 클리어! 보물상자 개방! +' + coins + '🪙 +구슬' + orbs + ' +강화석' + stones, 'shiny');
    Sfx.capturePop(); vibrate([20, 40, 20]);
    spawnBeam(0, 0, 0xffd45e, { dur: 2.6, r: 0.8 }); spawnRing(0, 0, { color: 0xffd45e, r0: 0.6, r1: 7, dur: 0.9, opacity: 0.95 });
    advanceMission('defense'); onQuestEvent('defense');
  } else {
    banner('🏮 등불이 꺼졌다… 다시 도전해 보자!', 'danger');
  }
  defense.list.forEach(e => { if (e && e.def.wave) { const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); e.disposeDom(); actorGroup.remove(e.group); } });
  defense.list = []; defense.boss = null;
  cam.dist = Math.min(cam.dist, 12.4);
  updateHUD(); saveGame();
}
function updateDefense(dt, t){
  if (!defense.active) return;
  defense.t += dt; defense.waveT += dt;
  const left = Math.max(0, defense.timer - defense.t);
  if (defense.wave === 0 && defense.waveT > 1.5) spawnDefenseWave(0);
  // 웨이브 클리어 판정
  if (defense.wave >= 1 && defense.wave <= 3 && defense.waveT > 1.5) {
    const alive = defense.list.filter(e => e.state !== 'dead' && e.state !== 'captured');
    if (!alive.length && !defense.waveT2) { defense.waveT2 = true; setTimeout(() => { defense.waveT2 = false; if (!defense.active) return; if (defense.wave >= 3) { finishDefense(true); return; } defense.waveT = 0; spawnDefenseWave(defense.wave); }, 1200); }
  }
  // 적은 종으로 행진 → 종에 닿으면 등불을 깎음
  let aliveN = 0;
  defense.list.forEach(e => {
    if (e.state === 'dead' || e.state === 'captured') return;
    aliveN++;
    const d = Math.hypot(e.pos.x, e.pos.y);
    if (d > 3.4) {
      const sp = e.boss ? 2.6 : (e.slowT > 0 ? 1.2 : 2.1);
      e.pos.x += -e.pos.x / (d || 1) * sp * dt; e.pos.y += -e.pos.y / (d || 1) * sp * dt;
      e.faceTo(-e.pos.x, -e.pos.y, 6 * dt);
      e.isMarching = true;
    } else {
      e.isMarching = false;
      if (!e.attackCd || e.attackCd <= 0) { e.attackCd = 1.0; defense.lanternHp -= e.boss ? 8 : 3; spawnRing(0, 0, { color: 0xff5a3a, r0: 0.4, r1: 2.4, dur: 0.35, opacity: 0.85 }); Sfx.wood(); }
      e.attackCd -= dt;
    }
  });
  if (defense.lanternHp <= 0) { defense.lanternHp = 0; finishDefense(false); return; }
  if (defense.timer - defense.t <= 0) { finishDefense(true); return; }
  $('#eventTimer').textContent = '웨이브 ' + Math.max(1, defense.wave) + '/3 · ' + Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2);
  $('#eventScore').textContent = '🏮 등불 ' + Math.ceil(defense.lanternHp) + '%';
  Net.broadcastDefense();
}

/* ---------------------------------------------------------------- 낮 · 노을 · 밤 사이클 */
const dayCycle = { t: 0.26, len: 150, autoDefenseDone: false };
function smoothstep(x){ x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function nightAmount(){ const t = dayCycle.t; if (t < 0.5) return 0; if (t < 0.62) return smoothstep((t - 0.5) / 0.12); if (t < 0.94) return 1; return 1 - smoothstep((t - 0.94) / 0.06); }
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
let lastMood = 'day';
function updateDayNight(dt){
  dayCycle.t += dt / dayCycle.len;
  if (dayCycle.t >= 0.5 && !dayCycle.autoDefenseDone) { dayCycle.autoDefenseDone = true; if (!defense.active && !inHouse && MG.kind !== 'defense') setTimeout(() => { if (!defense.active && !inHouse) startDefense(false); }, 600); }
  if (dayCycle.t >= 1) { dayCycle.t -= 1; dayCycle.autoDefenseDone = false; GAME.dayCount = (GAME.dayCount || 0) + 1; }
  const k = nightAmount();
  const mood = k > 0.5 ? 'night' : 'day';
  if (mood !== lastMood) { lastMood = mood; if (Sfx.setMood) Sfx.setMood(mood); if (mood === 'night') toast('🌙 해가 지고 마을에 등불이 켜졌다'); }
  skyMat.uniforms.cTop.value.copy(SKY_COL.day.top).lerp(SKY_COL.night.top, k).convertSRGBToLinear();
  skyMat.uniforms.cMid.value.copy(SKY_COL.day.mid).lerp(SKY_COL.night.mid, k).convertSRGBToLinear();
  skyMat.uniforms.cBot.value.copy(SKY_COL.day.bot).lerp(SKY_COL.night.bot, k).convertSRGBToLinear();
  _c1.setHex(0xffd9a8); _c2.setHex(0x0b1430); scene.fog.color.copy(_c1.lerp(_c2, k));
  if (!inHouse) {
    sun.intensity = lerp(2.25, 0.22, k); sun.color.setHex(0xffd89a).lerp(new THREE.Color(0xff9a6a), k);
    hemi.intensity = lerp(0.62, 0.3, k); ambient.intensity = lerp(0.12, 0.2, k);
    skyFill.intensity = lerp(0.38, 0.22, k); rimLight.intensity = lerp(0.5, 0.16, k); moonLight.intensity = k * 0.55;
    sunSprite.material.opacity = 0.95 * (1 - k); moonSprite.material.opacity = 0.9 * k;
    cloudSprites.forEach(c => c.material.opacity = lerp(0.85, 0.3, k));
  }
  if (waterMat) { waterMat.uniforms.uTime.value += dt; waterMat.uniforms.uDay.value = 1 - k; }
  lanternGlows.forEach(g => { g.sp.material.opacity = (g.base + k * 0.55) * (0.86 + 0.18 * Math.sin(timeNow * 3.1 + g.sp.position.x)); });
  if (pollen) { pollen.material.color.setHex(k > 0.5 ? 0xa8ffe0 : 0xffe08a); pollen.material.size = lerp(0.21, 0.3, k); pollen.material.opacity = 0.6 + 0.25 * Math.sin(timeNow * 0.8) + k * 0.15; }
  if (nightMerchant) {
    const on = k > 0.35;
    if (on !== nightMerchant.active) { nightMerchant.active = on; nightMerchant.group.visible = on && !inHouse; if (on) { toast('🕯️ 밤의 암상인이 등불 옆에 나타났다…'); Sfx.spell && Sfx.spell(); } }
  }
  // 플레이어 저체력 아우라
  if (lowHpAura) { const low = player.hp < player.maxHp * 0.3 && player.state !== 'down' && !inHouse; lowHpAura.visible = low; if (low) { lowHpAura.position.set(player.pos.x, 0.07, player.pos.z); lowHpAura.material.opacity = 0.4 + 0.25 * Math.sin(timeNow * 6); lowHpAura.scale.setScalar(1 + 0.08 * Math.sin(timeNow * 6)); } }
}

/* ---------------------------------------------------------------- 배너 · 토스트 · 미션 · 퀘스트 · HUD */
let bannerTimer = null;
function banner(text, cls){
  const b = $('#banner'); $('#bannerText').textContent = text;
  b.className = 'banner on' + (cls ? ' ' + cls : '');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('on'), 2800);
}
function toast(msg){
  const l = $('#toastLayer'); if (!l) return;
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; l.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2500);
}
function vibrate(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function updateHUD(){
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#curCoin', GAME.coins); set('#curBerry', GAME.berries); set('#curOrb', GAME.orbs); set('#curStone', GAME.stones); set('#curLv', 'Lv.' + GAME.level);
}
function addExp(n){
  GAME.exp += n;
  while (GAME.exp >= GAME.expNext) {
    GAME.exp -= GAME.expNext; GAME.level++; GAME.expNext = 40 + (GAME.level - 1) * 30;
    player.hp = player.maxHp; updateHpUI();
    banner('⭐ 레벨 업! Lv.' + GAME.level + ' — 체력 완전 회복!', 'shiny');
    Sfx.combo(8); Sfx.gem(); vibrate([18, 40, 20]);
    spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.4, dur: 0.7, opacity: 0.95 }); spawnRing(player.pos.x, player.pos.z, { color: 0xfff6d0, r0: 0.3, r1: 2.2, dur: 0.5, opacity: 0.9, y: 0.12 });
    spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe08a, { count: 36, speed: 5.4, up: 3.2 });
    spawnBeam(player.pos.x, player.pos.z, 0xffe08a, { dur: 1.6, r: 0.5 });
  }
  updateHUD();
}
const MISSIONS = [
  { kind: 'capture', icon: '🔮', label: '몬스터 1마리 포획', goal: 1, reward: { coins: 100 } },
  { kind: 'harvest', icon: '🧺', label: '일꾼 수확 1번', goal: 1, reward: { berries: 2 } },
  { kind: 'talk', icon: '💬', label: 'NPC와 대화', goal: 1, reward: { orbs: 2 } },
  { kind: 'minigame', icon: '🎮', label: '미니게임 도전', goal: 1, reward: { coins: 150 } },
  { kind: 'defense', icon: '🏮', label: '등불 디펜스 클리어', goal: 1, reward: { stones: 3 } }
];
function updateMissionUI(pop){
  const m = MISSIONS[GAME.missionIdx];
  const el = $('#missionBadge'), txt = $('#missionText'), ic = $('#missionIcon');
  if (!m) { if (txt) txt.textContent = '자유 모험 — 마음껏 즐겨요'; if (ic) ic.textContent = '🌟'; return; }
  if (ic) ic.textContent = m.icon;
  const rw = m.reward.coins ? '🪙+' + m.reward.coins : m.reward.berries ? '🍓+' + m.reward.berries : m.reward.orbs ? '🔮+' + m.reward.orbs : '💎+' + m.reward.stones;
  if (txt) txt.textContent = m.label + ' ' + Math.min(GAME.missionProg, m.goal) + '/' + m.goal + ' · ' + rw;
  if (pop && el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
}
function advanceMission(kind){
  const m = MISSIONS[GAME.missionIdx]; if (!m || m.kind !== kind) return;
  GAME.missionProg++;
  if (GAME.missionProg >= m.goal) {
    if (m.reward.coins) GAME.coins += m.reward.coins; if (m.reward.berries) GAME.berries += m.reward.berries; if (m.reward.orbs) GAME.orbs += m.reward.orbs; if (m.reward.stones) GAME.stones += m.reward.stones;
    toast('📜 미션 완료! 보상 획득!'); Sfx.gem(); GAME.missionIdx++; GAME.missionProg = 0; updateHUD(); saveGame();
  }
  updateMissionUI(true);
}
const QUESTS = {
  kill: { name: '마을 외곽 정화', npc: 'villager', icon: '🧑‍🌾', type: 'kill', goal: 3, desc: '마을 밖 몬스터 3마리 처치하기', reward: { coins: 90, orbs: 1 } },
  sell: { name: '상단의 장부', npc: 'merchant', icon: '🧺', type: 'sell', goal: 2, desc: '상점에서 물건 2번 판매하기', reward: { coins: 70, stones: 1 } },
  upgrade: { name: '대장장이의 부탁', npc: 'smith', icon: '🔨', type: 'upgrade', goal: 1, desc: '무기 1번 강화하기', reward: { coins: 60, stones: 2 } }
};
function onQuestEvent(type, n){
  n = n || 1;
  if (!GAME.quests.active) return;
  const q = QUESTS[GAME.quests.active]; if (!q || q.type !== type) return;
  GAME.quests.prog += n; if (GAME.quests.prog > q.goal) GAME.quests.prog = q.goal; saveGame();
}
function onQuestKill(e){ /* 레거시 훅 — 퀘스트는 onQuestEvent('kill') 사용 */ GAME.quests && onQuestEvent('kill'); }
function claimQuest(){
  if (!GAME.quests.active) return;
  const q = QUESTS[GAME.quests.active]; if (!q) return;
  if (GAME.quests.prog < q.goal) { toast('아직 의뢰를 다 못 끝냈어요 (' + GAME.quests.prog + '/' + q.goal + ')'); return; }
  if (q.reward.coins) GAME.coins += q.reward.coins; if (q.reward.orbs) GAME.orbs += q.reward.orbs; if (q.reward.stones) GAME.stones += q.reward.stones;
  if (GAME.quests.done.indexOf(GAME.quests.active) < 0) GAME.quests.done.push(GAME.quests.active);
  toast('✅ 의뢰 완료! 보상 수령!'); Sfx.gem(); banner('⭐ 의뢰 완료 — ' + q.name, 'shiny');
  GAME.quests.active = null; GAME.quests.prog = 0; addExp(25); updateHUD(); saveGame();
}

/* ---------------------------------------------------------------- 양피지 대화·퀘스트·상점 */
function showDialog(name, icon, text, opts){
  $('#dlgName').textContent = name; $('#dlgPortrait').textContent = icon || '💬'; $('#dlgText').textContent = text;
  const box = $('#dlgOpts'); box.innerHTML = '';
  (opts || []).forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mbtn' + (o.ghost ? ' ghost' : ''); b.textContent = o.label; b.addEventListener('click', () => { Sfx.click(); if (o.fn) o.fn(); }); box.appendChild(b); });
  const d = $('#dialog'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
}
function closeDialog(){ const d = $('#dialog'); if (d) { d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); } }

function talkTo(npc){
  if (!npc) return;
  advanceMission('talk'); onQuestEvent('talk');
  const closeBtn = { label: '닫기', ghost: true, fn: closeDialog };
  if (npc.id === 'villager') {
    const q = QUESTS.kill;
    if (GAME.quests.active === 'kill') {
      if (GAME.quests.prog >= q.goal) showDialog(npc.name, npc.icon, '"어머! 마을 밖이 정말 깨끗해졌네요!\n약속한 보상을 드릴게요~"', [{ label: '보상 받기!', fn: () => { claimQuest(); closeDialog(); } }, closeBtn]);
      else showDialog(npc.name, npc.icon, '"마을 밖 몬스터가 아직 ' + (q.goal - GAME.quests.prog) + '마리 남았어요!\n조심해서 돌아와요~"', [closeBtn]);
    } else if (GAME.quests.done.indexOf('kill') >= 0) showDialog(npc.name, npc.icon, '"오늘도 마을을 지켜 줘서 고마워요!\n저녁엔 등불 디펜스도 잊지 마세요~"', [closeBtn]);
    else showDialog(npc.name, npc.icon, '"안녕하세요 용사님! 마을 밖에 몬스터가 너무 많아요 ㅠㅠ\n몬스터 3마리만 처치해 주시면 사례할게요!"', [{ label: '의뢰 수락!', fn: () => { GAME.quests.active = 'kill'; GAME.quests.prog = 0; toast('📜 의뢰 수락: ' + q.name); closeDialog(); } }, closeBtn]);
  } else if (npc.id === 'merchant') {
    if (GAME.quests.active === 'sell') {
      if (GAME.quests.prog >= q2goal()) showDialog(npc.name, npc.icon, '"어머, 장부 정리가 끝났네요!\n약속한 사례는 여기 있어요~"', [{ label: '보상 받기!', fn: () => { claimQuest(); closeDialog(); } }, closeBtn]);
      else showDialog(npc.name, npc.icon, '"상점에서 물건을 2번 팔아 보세요!\n전리품이 좋은 값을 쳐 줄게요~"', [{ label: '상점 열기', fn: () => openShop('day') }, closeBtn]);
    } else if (GAME.quests.done.indexOf('sell') >= 0) showDialog(npc.name, npc.icon, '"오늘의 특가도 구경하세요!\n몬스터 전리품은 언제든 비싸게 사 드려요~"', [{ label: '상점 열기', fn: () => openShop('day') }, closeBtn]);
    else showDialog(npc.name, npc.icon, '"어서 오세요~ 오늘의 특가가 준비됐어요!\n상점에서 전리품을 2번 팔아 주시면 사례할게요!"', [{ label: '상점 열기', fn: () => openShop('day') }, { label: '의뢰 수락!', fn: () => { GAME.quests.active = 'sell'; GAME.quests.prog = 0; toast('📜 의뢰 수락: ' + QUESTS.sell.name); closeDialog(); } }, closeBtn]);
  } else if (npc.id === 'smith') {
    const lv = GAME.upgrades.weapon || 0;
    const stoneCost = 1 + lv, coinCost = 40 + lv * 30;
    if (GAME.quests.active === 'upgrade') {
      if (GAME.quests.prog >= 1) showDialog(npc.name, npc.icon, '"강화 솜씨 보소!\n약속한 강화석은 여기 있다!"', [{ label: '보상 받기!', fn: () => { claimQuest(); closeDialog(); } }, closeBtn]);
      else showDialog(npc.name, npc.icon, '"무기를 한 번 강화해 보소!\n강화석 ' + stoneCost + '개(보유 ' + GAME.stones + '), 코인 ' + coinCost + '이 필요해."', [{ label: '무기 강화 (' + stoneCost + '💎 ' + coinCost + '🪙)', fn: () => doUpgrade() }, closeBtn]);
    } else if (GAME.quests.done.indexOf('upgrade') >= 0) showDialog(npc.name, npc.icon, '"또 강화할 거야?\n강화석 ' + stoneCost + '개, 코인 ' + coinCost + '이 필요하다!"', [{ label: '무기 강화 (' + stoneCost + '💎 ' + coinCost + '🪙)', fn: () => doUpgrade() }, closeBtn]);
    else showDialog(npc.name, npc.icon, '"무기가 아직 허접해 보이는군!\n한 번 강화하면 보기만도 좋아! 의뢰를 받아 보겠소?"', [{ label: '의뢰 수락!', fn: () => { GAME.quests.active = 'upgrade'; GAME.quests.prog = 0; toast('📜 의뢰 수락: ' + QUESTS.upgrade.name); closeDialog(); } }, closeBtn]);
  } else if (npc.id === 'philosopher') {
    const lines = ['"나는 양파를 먹을 때만 진리를 깨닫는 마법사다.\n눈물이 나면 삼켜라. 그게 마법이다."', '"어제는 양파가 나에게 고맙다고 했다.\n나는 냉장고에 답했다. 아직도 친구다."', '"세상에서 가장 강한 방어 마법은?\n… 바로 도망치는 것이다. 한 번 시험해 보겠나?"', '"검을 휘두를 때마다 나는 생각한다.\n이게 다 양파 때문인가?"'];
    const jokes = ['"도둑을 잡을 때마다 나는 외친다: 후각이 아니라 정의다!"', '"왜 닭이 길을 건넜을까?\n… 반대편에 양파가 있었기 때문이다."', '"내 별명은 휘파람이다. 아무도 나를 부르지 않아서 그렇다."'];
    const luck = Math.random();
    showDialog(npc.name, '🧅', pick(lines), [
      { label: '오늘의 운세 (무료!)', fn: () => { if (luck < 0.5) { GAME.orbs++; toast('🧅 대길! "오늘 좋은 일이 있을 거야." +구슬 +1'); } else { GAME.coins += 30; toast('🧅 중길! "오늘 지갑이 조금 두둑해질 거야." +30🪙'); } updateHUD(); saveGame(); showDialog(npc.name, '🧅', pick(lines), [{ label: '또 보기', fn: () => talkTo(npc) }, { label: '닫기', ghost: true, fn: closeDialog }]); } },
      { label: '농담 듣기', fn: () => showDialog(npc.name, '🧅', pick(jokes), [{ label: '크크', fn: () => talkTo(npc) }, closeBtn]) },
      closeBtn
    ]);
  } else if (npc.id === 'nightMerchant') {
    showDialog(npc.name, '🕯️', '"히히… 밤에만 오는 특별한 물건들…\n원한다면 고급 구슬을 싸게 넘겨 주마."', [{ label: '야시장 구경!', fn: () => openShop('night') }, closeBtn]);
  }
  saveGame();
}
function q2goal(){ return QUESTS.sell.goal; }
function doUpgrade(){
  const lv = GAME.upgrades.weapon || 0;
  if (lv >= 5) { toast('이미 최고 강화 단계예요! (Lv.5)'); return; }
  const stoneCost = 1 + lv, coinCost = 40 + lv * 30;
  if (GAME.stones < stoneCost) { toast('강화석이 부족해요! (' + GAME.stones + '/' + stoneCost + ')'); return; }
  if (GAME.coins < coinCost) { toast('코인이 부족해요! (' + GAME.coins + '/' + coinCost + ')'); return; }
  GAME.stones -= stoneCost; GAME.coins -= coinCost; GAME.upgrades.weapon = lv + 1;
  updateWeaponGlow(); updateHUD(); Sfx.gem(); Sfx.hit(true); vibrate([16, 30, 20]);
  banner('⚔️ 무기 강화 성공! Lv.' + (lv + 1), 'shiny');
  spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.0, dur: 0.7, opacity: 0.95 }); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe08a, { count: 30, speed: 4.6, up: 2.8 });
  advanceMission('upgrade'); onQuestEvent('upgrade'); saveGame(); closeDialog();
}

/* ---------------------------------------------------------------- 메뉴 서랍 UI */
let menuTab = 'codex';
function openMenu(tab){ if (tab) menuTab = tab; const d = $('#menuDrawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); closeShop(); closeDialog(); renderMenu(); Sfx.click(); }
function closeMenu(){ const d = $('#menuDrawer'); d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); }
function renderMenu(){
  $('#menuDrawer').querySelectorAll('.mtab').forEach(b => b.classList.toggle('on', b.dataset.tab === menuTab));
  const body = $('#menuBody');
  if (menuTab === 'codex') {
    let h = '<div class="msec-title">📖 몬스터 도감 — 포획 ' + GAME.captured.length + '마리 · ✨황금 ' + GAME.shinyCaught + '</div><div class="mgrid">';
    Object.keys(MON).forEach(k => {
      const list = GAME.captured.filter(c => c.key === k); const mon = MON[k];
      if (list.length) h += '<div class="codex-cell' + (list.some(c => c.shiny) ? ' shiny' : '') + '"><span class="em">' + mon.icon + '</span>' + mon.name + '<small>x' + list.length + (list.some(c => c.shiny) ? ' ✨' : '') + '</small></div>';
      else h += '<div class="codex-cell locked"><span class="em">❓</span>???</div>';
    });
    h += '</div><div class="mnote">Stunned(HP 35% 이하) 몬스터에게 포획 구슬을 던져 포획하세요. 약 1% 확률로 황금 Shiny 변종이 나타납니다!</div>';
    body.innerHTML = h;
  } else if (menuTab === 'pets') {
    let h = '<div class="msec-title">🐾 파트너 펫 (1마리)</div>';
    if (!GAME.captured.length) h += '<div class="mnote">아직 포획한 몬스터가 없어요. HP 35% 이하로 만들어 「포획!」 버튼으로 잡아 보세요!</div>';
    else {
      h += '<div class="mlist">';
      GAME.captured.forEach(c => { h += '<div class="mitem"><span>' + (MON[c.key] ? MON[c.key].icon : '🐾') + (c.shiny ? '✨ ' : ' ') + c.name + ' <small>(' + (c.elem === 'heal' ? '치유' : c.elem === 'fire' ? '화염' : c.elem === 'ice' ? '냉기' : '연막') + ')</small></span><span>' + (GAME.petId === c.id ? '<b>파트너!</b>' : '<button type="button" class="mbtn ghost" data-pet="' + c.id + '">파트너로</button>') + '</span></div>'; });
      h += '</div><div class="msec-title">🧺 마을 일꾼 (' + GAME.workers.length + '/5)</div>';
      h += '<div class="mlist">';
      GAME.captured.forEach(c => {
        if (GAME.petId === c.id) return;
        const isW = GAME.workers.indexOf(c.id) >= 0;
        h += '<div class="mitem"><span>' + (MON[c.key] ? MON[c.key].icon : '🐾') + (c.shiny ? '✨ ' : ' ') + c.name + '</span>' + (isW ? '<button type="button" class="mbtn ghost" data-unworker="' + c.id + '">쉬게 하기</button>' : '<button type="button" class="mbtn" data-worker="' + c.id + '"' + (GAME.workers.length >= 5 ? ' disabled' : '') + '>일꾼으로</button>') + '</div>';
      });
      h += '</div><div class="mnote">일꾼은 마을 남쪽 마당(들어가는 길 왼쪽)을 돌아다니며 머리 위 아이콘으로 코인·열매·강화석을 생산합니다. 가까이 가서 「수확!」을 누르세요!</div>';
    }
    body.innerHTML = h;
    body.querySelectorAll('[data-pet]').forEach(b => b.addEventListener('click', () => { GAME.petId = +b.dataset.pet; refreshPet(); renderMenu(); updateHUD(); saveGame(); Sfx.click(); }));
    body.querySelectorAll('[data-worker]').forEach(b => b.addEventListener('click', () => { if (GAME.workers.length < 5 && GAME.workers.indexOf(+b.dataset.worker) < 0) { GAME.workers.push(+b.dataset.worker); refreshWorkers(); renderMenu(); Sfx.click(); saveGame(); } }));
    body.querySelectorAll('[data-unworker]').forEach(b => b.addEventListener('click', () => { GAME.workers = GAME.workers.filter(x => x !== +b.dataset.unworker); refreshWorkers(); renderMenu(); Sfx.click(); saveGame(); }));
  } else if (menuTab === 'gear') {
    const lv = GAME.upgrades.weapon || 0;
    let h = '<div class="msec-title">👗 의상 (영웅 복장)</div><div class="mgrid">';
    Object.keys(HEROES).forEach(k => { const d = HEROES[k]; h += '<button type="button" class="mcard' + (GAME.gear.hero === k ? ' on' : '') + '" data-hero="' + k + '"><b>' + d.short + '</b><small>' + d.role + '</small></button>'; });
    h += '</div><div class="msec-title" style="margin-top:10px">⚔️ 무기 (' + (WEAPON_BY_ID[GAME.gear.weapon] ? WEAPON_BY_ID[GAME.gear.weapon].name : '') + ' · 강화 Lv.' + lv + ')</div><div class="mgrid">';
    WEAPONS.forEach(w => { const owned = GAME.owned[w.id]; h += '<button type="button" class="mcard' + (GAME.gear.weapon === w.id ? ' on' : '') + (owned ? '' : ' locked') + '" data-weapon="' + w.id + '"><b>' + w.name + '</b><small>' + (owned ? '공격+' + w.dmg : '상점 구매 필요') + '</small></button>'; });
    h += '</div><div class="mrow"><button type="button" class="mbtn" id="gearUpgrade">🔨 무기 강화 (강화석 ' + (1 + lv) + '💎 · ' + (40 + lv * 30) + '🪙)</button></div>';
    h += '<div class="msec-title" style="margin-top:10px">🎒 가방 (소모품)</div><div class="mrow">';
    h += '<button type="button" class="mbtn ghost" id="usePotion">🧪 회복 물약 ×' + GAME.items.potion + '</button>';
    h += '<button type="button" class="mbtn ghost" id="useSnack">🍓 달콤 열매 ×' + GAME.items.snack + '</button>';
    h += '<button type="button" class="mbtn ghost" id="useCharm">🍀 황금 부적 ×' + GAME.items.charm + '</button></div>';
    h += '<div class="mnote">무기 강화 단계가 오를수록 검에서 빛나는 오라가 밝아지고 공격력이 +14%씩 오릅니다.</div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-hero]').forEach(b => b.addEventListener('click', () => { setHero(b.dataset.hero); renderMenu(); Sfx.click(); }));
    body.querySelectorAll('[data-weapon]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.weapon; if (!GAME.owned[id]) { toast('상점에서 먼저 구매하세요! (메뉴 → 미니게임 옆 상점)'); Sfx.click(); return; } setWeapon(id); renderMenu(); Sfx.click(); }));
    const gu = $('#gearUpgrade'); if (gu) gu.addEventListener('click', doUpgrade);
    const up = $('#usePotion'); if (up) up.addEventListener('click', () => { if (GAME.items.potion <= 0) { toast('물약이 없어요'); return; } if (player.hp >= player.maxHp) { toast('이미 체력이 가득해요'); return; } GAME.items.potion--; player.hp = Math.min(player.maxHp, player.hp + 50); updateHpUI(); Sfx.rest(); toast('🧪 HP +50 회복!'); renderMenu(); saveGame(); });
    const us = $('#useSnack'); if (us) us.addEventListener('click', () => { if (GAME.items.snack <= 0) { toast('간식이 없어요'); return; } GAME.items.snack--; GAME.buffs.dmgT = 30; Sfx.gem(); toast('🍓 30초 공격력 +20%!'); renderMenu(); saveGame(); });
    const uc = $('#useCharm'); if (uc) uc.addEventListener('click', () => { if (GAME.items.charm <= 0) { toast('부적이 없어요'); return; } GAME.items.charm--; GAME.buffs.charmT = 60; Sfx.gem(); toast('🍀 60초 동안 Shiny 확률 x3!'); renderMenu(); saveGame(); });
  } else if (menuTab === 'games') {
    let h = '<div class="msec-title">🎮 보상 직결 미니게임 3종</div><div class="mlist">';
    h += '<div class="mitem"><span>🪓 <b>나무통 부수기</b><small>30초 콤보 배율 · 최고 ' + GAME.bestBarrel + '점</small></span><button type="button" class="mbtn" id="mgBarrel">시작</button></div>';
    h += '<div class="mitem"><span>🏮 <b>등불 달리기</b><small>빛의 고리 8개 타임어택' + (GAME.bestLantern ? ' · 최고 ' + GAME.bestLantern.toFixed(1) + '초' : '') + '</small></span><button type="button" class="mbtn" id="mgLantern">시작</button></div>';
    h += '<div class="mitem"><span>🗺️ <b>숨은 보물상자</b><small>소리 힌트로 찾아 열기 · 60초</small></span><button type="button" class="mbtn" id="mgTreasure">시작</button></div>';
    h += '<div class="mitem"><span>🏮 <b>밤 등불 디펜스</b><small>3웨이브 → 드래곤 보스 · 클리어 ' + GAME.defenseCleared + '회</small></span><button type="button" class="mbtn" id="mgDefense">지금 시작</button></div>';
    h += '</div><div class="mnote">보상은 모두 코인·구슬·강화석으로 이어집니다. 밤이 되면 자동으로 등불 디펜스가 열려요!</div>';
    body.innerHTML = h;
    $('#mgBarrel').addEventListener('click', () => startMinigame('barrel'));
    $('#mgLantern').addEventListener('click', () => startMinigame('lantern'));
    $('#mgTreasure').addEventListener('click', () => startMinigame('treasure'));
    $('#mgDefense').addEventListener('click', () => { closeMenu(); startDefense(true); });
  } else if (menuTab === 'mp') {
    Net.renderPanel(body);
  } else {
    let h = '<div class="msec-title">⚙️ 사운드 · 그래픽</div><div class="mrow">';
    h += '<button type="button" class="mbtn ghost" id="optSound">' + (Sfx.isMuted() ? '🔇 소리 켜기' : '🔊 소리 끄기') + '</button>';
    h += '<button type="button" class="mbtn ghost" id="optShadow">' + (GFX.shadows ? '🌗 그림자 끄기 (빠르게)' : '🌞 그림자 켜기') + '</button>';
    h += '</div><div class="mnote">소리: CC0 음원(Quaternius/Kenney/OpenGameArt) + 따뜻한 리버브. 음악은 노을·밤에 따라 자동으로 바뀝니다.</div>';
    h += '<div class="msec-title" style="margin-top:10px">💾 저장</div><div class="mrow"><button type="button" class="mbtn ghost" id="optReset">저장 데이터 초기화</button></div>';
    h += '<div class="mnote">모험 기록은 이 기기(localStorage)에 자동 저장됩니다.</div>';
    body.innerHTML = h;
    $('#optSound').addEventListener('click', () => { const muted = Sfx.toggle(); $('#btnSound').classList.toggle('muted', muted); $('#btnSound').setAttribute('aria-pressed', muted ? 'true' : 'false'); renderMenu(); });
    $('#optShadow').addEventListener('click', () => { GFX.shadows = !GFX.shadows; renderer.shadowMap.enabled = GFX.shadows; sun.castShadow = GFX.shadows; if (sun.shadow && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } scene.traverse(o => { if (o.material) { if (Array.isArray(o.material)) o.material.forEach(m => m.needsUpdate = true); else o.material.needsUpdate = true; } }); renderMenu(); Sfx.click(); });
    $('#optReset').addEventListener('click', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} toast('저장 초기화 완료 — 새로고침하면 처음부터!'); });
  }
}

/* ---------------------------------------------------------------- 실시간 멀티 (PeerJS P2P · 0원/가입 0) */
const Net = (function(){
  const PREFIX = 'mongeul5-room-';
  let peer = null, hostConn = null, conns = [], isHost = false, room = null, status = 'offline', msg = '오프라인 — 혼자 모험 중', myId = 'p' + Math.random().toString(36).slice(2, 8);
  let name = '용사' + (100 + Math.floor(Math.random() * 900));
  const remotes = {}; let sendAcc = 0; let enemyAcc = 0; let lastChat = [];
  const EMOTES = ['👋', '❤️', '👏', '😜'];

  function setStatus(s, m){ status = s; msg = m || ''; if (menuTab === 'mp') renderMenu(); }
  function makeAvatar(data){
    const tpl = LIB.heroes[data.hero] || LIB.heroes.knight; if (!tpl) return null;
    const def = HEROES[data.hero] || HEROES.knight;
    const m = cloneModel(tpl); m.scale.setScalar(def.scale || 0.78); const box = new THREE.Box3().setFromObject(m); m.position.y = -box.min.y;
    m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) o.material = o.material.clone(); } });
    const g = new THREE.Group(); g.add(m); actorGroup.add(g);
    const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
    const actions = {}; ['Idle', 'Walking_A', 'Running_A'].forEach(k => { if (byName[k]) actions[k] = mixer.clipAction(byName[k]); });
    if (actions.Idle) actions.Idle.play();
    const labelEl = document.createElement('div'); labelEl.className = 'rlabel'; labelEl.innerHTML = '🟢 ' + (data.name || '용사'); $('#bars').appendChild(labelEl);
    const bubbleEl = document.createElement('div'); bubbleEl.className = 'rlabel bubble'; bubbleEl.style.display = 'none'; $('#bars').appendChild(bubbleEl);
    let petGroup = null;
    if (data.pet) { const mm = makeMiniMonster(data.pet, 0.55); if (mm) { petGroup = new THREE.Group(); petGroup.add(mm.model); actorGroup.add(petGroup); petGroup.userData.mixer = mm.mixer; petGroup.userData.actions = mm.actions; } }
    return { group: g, model: m, mixer, actions, cur: actions.Idle, labelEl, bubbleEl, petGroup, data: Object.assign({ x: 0, z: 0, f: 0, anim: 'idle', hp: 100 }, data), pos: new THREE.Vector2(data.x || 0, data.z || 0), bubbleT: 0, hero: data.hero };
  }
  function removeRemote(id){
    const r = remotes[id]; if (!r) return;
    actorGroup.remove(r.group); if (r.petGroup) actorGroup.remove(r.petGroup);
    if (r.labelEl && r.labelEl.parentNode) r.labelEl.parentNode.removeChild(r.labelEl);
    if (r.bubbleEl && r.bubbleEl.parentNode) r.bubbleEl.parentNode.removeChild(r.bubbleEl);
    delete remotes[id]; if (menuTab === 'mp') renderMenu();
  }
  function clearAll(){ Object.keys(remotes).forEach(removeRemote); conns = []; hostConn = null; isHost = false; room = null; guestMirror = false; clearMirrors(); }
  function clearMirrors(){ remoteEnemies.forEach(e => { e.disposeDom(); actorGroup.remove(e.group); }); remoteEnemies.length = 0; }
  function cleanupPeer(){ try { if (peer) peer.destroy(); } catch (e) {} peer = null; }
  function sendRaw(conn, obj){ try { if (conn && conn.open) conn.send(obj); } catch (e) {} }
  function sendHost(obj){ sendRaw(hostConn, obj); }
  function relay(obj, except){ conns.forEach(c => { if (c !== except) sendRaw(c, obj); }); }

  function myStateObj(){
    const petEnt = GAME.captured.find(c => c.id === GAME.petId);
    return { t: 's', id: myId, name, hero: GAME.gear.hero, weapon: GAME.gear.weapon, x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), f: +player.facing.toFixed(2), y: +player.y.toFixed(2), st: player.state, an: currentAnimName, hp: Math.round(player.hp), em: player.emote || '', pet: petEnt ? petEnt.key : null, petShiny: petEnt ? petEnt.shiny : false };
  }
  function broadcastDefense(){
    if (!isHost) return;
    enemyAcc += 1; if (enemyAcc < 6) return; enemyAcc = 0;
    const list = enemies.filter(e => e.state !== 'captured').map((e, i) => ({ i, k: e.key, x: +e.pos.x.toFixed(1), z: +e.pos.y.toFixed(1), f: +e.facing.toFixed(2), hp: e.hp, mx: e.maxHp, s: e.state, a: e.anim, sh: e.shiny ? 1 : 0, bs: e.boss ? 1 : 0, w: e.isWave ? 1 : 0 }));
    const world = { t: 'en', list, def: { active: defense.active, wave: defense.wave, lh: defense.lanternHp, mh: defense.maxHp, tm: defense.timer, el: defense.t } };
    relay(world, null); sendRaw(hostConn, world);
  }
  function onData(d, conn){
    if (!d || !d.t) return;
    if (d.t === 'hello') {
      if (isHost) {
        const r = makeAvatar(d.data); if (r) remotes[conn.peer] = r;
        sendRaw(conn, { t: 'welcome', id: conn.peer, name: '호스트', data: d.data, world: true });
        broadcastDefense();
      }
      if (menuTab === 'mp') renderMenu();
    } else if (d.t === 'welcome') {
      player.name = d.name; if (menuTab === 'mp') renderMenu();
    } else if (d.t === 's') {
      // 상태 업데이트 (호스트는 다른 손님에게 릴레이)
      const id = isHost ? conn.peer : (d.id || conn.peer); const src = d;
      if (isHost) relay(src, conn);
      let r = remotes[id];
      if (!r) { r = makeAvatar(src); if (r) remotes[id] = r; }
      if (r) { r.data = Object.assign(r.data, src); r.data.x = +src.x; r.data.z = +src.z; r.data.f = +src.f; r.data.an = src.an; r.data.st = src.st; r.data.hero = src.hero; if (src.em) { r.bubbleEl.textContent = src.em; r.bubbleEl.style.display = 'block'; r.bubbleT = 1.8; } }
    } else if (d.t === 'en') {
      // 손님: 미러 적 업데이트
      const list = d.list || [];
      const seen = {};
      list.forEach(item => {
        if (item.s === 'captured') return;
        seen[item.i] = true;
        let me = remoteEnemies.find(e => e.netId === item.i);
        if (!me) { me = new Enemy({ key: item.k, name: MON[item.k] ? MON[item.k].name : item.k, home: [item.x, item.z], mirror: true, shiny: !!item.sh }); me.netId = item.i; me.boss = !!item.bs; remoteEnemies.push(me); }
        me.netTarget = { x: item.x, z: item.z, f: item.f, anim: item.a || 'idle' }; me.hp = item.hp; me.maxHp = item.mx; me.state = item.s;
      });
      remoteEnemies.slice().forEach(me => { if (!seen[me.netId]) { me.disposeDom(); actorGroup.remove(me.group); remoteEnemies.splice(remoteEnemies.indexOf(me), 1); } });
      if (d.def) {
        if (d.def.active && !defense.active) { defense.active = true; defense.lanternHp = d.def.lh; defense.maxHp = d.def.mh; defense.wave = d.def.wave; defense.timer = d.def.tm; showEventHud('🏮 공동 등불 디펜스', '웨이브 ' + d.def.wave + '/3', '🏮 등불 ' + Math.ceil(d.def.lh) + '%'); }
        else if (!d.def.active && defense.active && !isHost) { defense.active = false; hideEventHud(); }
        else if (d.def.active) { defense.lanternHp = d.def.lh; defense.wave = d.def.wave; }
      }
    } else if (d.t === 'hit') {
      if (isHost) { const e = enemies.find(x => x.netId === d.id || x === enemies[d.id]); if (e && !e.mirror) { e.takeHit(d.dmg, { x: 0, z: 0 }, 2, !!d.crit); } }
    } else if (d.t === 'chat' || d.t === 'emote') {
      if (isHost) relay(d, conn);
      const r = remotes[d.id || conn.peer];
      if (r) { r.bubbleEl.textContent = d.t === 'emote' ? d.em : ('💬 ' + d.text); r.bubbleEl.style.display = 'block'; r.bubbleT = d.t === 'emote' ? 1.8 : 3.2; }
      if (d.t === 'chat') { lastChat.push({ from: d.name || '손님', text: d.text }); if (lastChat.length > 8) lastChat.shift(); if (menuTab === 'mp') renderMenu(); }
    } else if (d.t === 'bye') { removeRemote(conn.peer); }
  }
  function wireConn(conn){
    conn.on('open', () => {
      if (isHost) { conns.push(conn); setStatus('online', '방 코드 ' + room + ' · 접속 ' + (conns.length + 1) + '명'); }
      else { sendHost({ t: 'hello', data: { name, hero: GAME.gear.hero, weapon: GAME.gear.weapon, x: player.pos.x, z: player.pos.z, pet: (GAME.captured.find(c => c.id === GAME.petId) || {}).key || null } }); setStatus('online', '방 ' + room + '에 입장!'); }
    });
    conn.on('data', (d) => onData(d, conn));
    conn.on('close', () => { conns = conns.filter(c => c !== conn); removeRemote(conn.peer); if (menuTab === 'mp') renderMenu(); });
    conn.on('error', () => {});
  }
  function host(){ if (peer) return; const code = genCode(); room = code; isHost = true; guestMirror = false;
    if (typeof Peer === 'undefined') { setStatus('err', 'PeerJS 로드 실패 — 오프라인 모드'); return; }
    setStatus('connecting', '방 만드는 중…');
    peer = new Peer(PREFIX + code, { debug: 0 });
    peer.on('open', () => { setStatus('online', '방 코드 ' + code + ' · 친구를 초대하세요!'); enemies.forEach((e, i) => e.netId = i); saveGame(); if (menuTab === 'mp') renderMenu(); });
    peer.on('connection', (c) => { wireConn(c); c.on('open', () => { enemies.forEach((e, i) => e.netId = i); broadcastDefense(); }); });
    peer.on('error', (err) => { console.warn('PeerJS', err.type); if (err.type === 'unavailable-id') { setStatus('err', '이미 사용 중인 코드예요. 다시 시도!'); cleanupPeer(); room = null; } else { setStatus('err', '시그널 서버 연결 실패 — 오프라인으로 계속 놀 수 있어요'); cleanupPeer(); } });
  }
  function join(codeIn){ codeIn = (codeIn || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (codeIn.length !== 4) { setStatus('err', '4자리 방 코드를 입력해 주세요'); return; } if (peer) return;
    room = codeIn; isHost = false; guestMirror = true;
    if (typeof Peer === 'undefined') { setStatus('err', 'PeerJS 로드 실패 — 오프라인 모드'); return; }
    setStatus('connecting', '방 ' + codeIn + '에 접속 중…');
    peer = new Peer({ debug: 0 });
    peer.on('open', () => { hostConn = peer.connect(PREFIX + codeIn, { reliable: true }); wireConn(hostConn); hostConn.on('open', () => { enemies.forEach(e => { e.disposeDom(); actorGroup.remove(e.group); }); enemies.length = 0; clearMirrors(); }); });
    hostConn && hostConn.on('close', () => { setStatus('err', '호스트와 연결이 끊겼어요'); leave(); });
    peer.on('error', (err) => { console.warn('PeerJS', err.type); setStatus('err', err.type === 'peer-unavailable' ? '그 코드의 방을 찾을 수 없어요' : '시그널 서버 연결 실패 — 오프라인으로 계속 놀 수 있어요'); cleanupPeer(); room = null; hostConn = null; guestMirror = false; });
  }
  function leave(){ if (peer) { try { if (hostConn) sendHost({ t: 'bye' }); conns.forEach(c => sendRaw(c, { t: 'bye' })); } catch (e) {} } cleanupPeer(); clearAll(); setStatus('offline', '오프라인 — 혼자 모험 중'); if (!enemies.length) spawnWorldMonsters(); }
  function genCode(){ const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += chars[(Math.random() * chars.length) | 0]; return c; }
  function sendHit(enemy, dmg, crit){ if (!hostConn) return; sendHost({ t: 'hit', id: enemy.netId, dmg, crit }); }
  function tick(dt){
    sendAcc += dt;
    if (sendAcc >= 0.05) { sendAcc = 0; if ((isHost || hostConn) && peer) { const st = myStateObj(); if (isHost) relay(st, null); else sendHost(st); } }
    // 원격 아바타 보간
    Object.keys(remotes).forEach(id => {
      const r = remotes[id]; const d = r.data;
      r.pos.x = lerp(r.pos.x, d.x, Math.min(1, dt * 9)); r.pos.y = lerp(r.pos.y, d.z, Math.min(1, dt * 9));
      let da = d.f - r.group.rotation.y; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; r.group.rotation.y += da * Math.min(1, dt * 10);
      r.group.position.set(r.pos.x, 0, r.pos.y);
      r.model.visible = (d.st !== 'down');
      const moving = d.st === 'move' || d.st === 'jump' || d.st === 'roll' || (d.an && /Walk|Run|Jog|Sprint/.test(d.an));
      const want = moving ? (r.actions.Running_A || r.actions.Walking_A || r.actions.Idle) : r.actions.Idle;
      if (want && r.cur !== want) { if (r.cur) r.cur.fadeOut(0.12); want.reset().fadeIn(0.12).play(); r.cur = want; }
      r.mixer.update(dt);
      if (r.bubbleT > 0) { r.bubbleT -= dt; if (r.bubbleT <= 0) r.bubbleEl.style.display = 'none'; }
      const p = project(r.pos.x, 2.45, r.pos.y);
      if (p.visible) { r.labelEl.style.display = 'block'; r.labelEl.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-100%)'; if (r.bubbleT > 0) { r.bubbleEl.style.transform = 'translate(' + p.x + 'px,' + (p.y - 26) + 'px) translate(-50%,-100%)'; } }
      else { r.labelEl.style.display = 'none'; r.bubbleEl.style.display = 'none'; }
      if (r.petGroup) { const bx = r.pos.x - Math.sin(r.group.rotation.y) * 1.6, bz = r.pos.y - Math.cos(r.group.rotation.y) * 1.6; r.petGroup.position.set(lerp(r.petGroup.position.x, bx, Math.min(1, dt * 4)), 0.1, lerp(r.petGroup.position.z, bz, Math.min(1, dt * 4))); if (r.petGroup.userData.mixer) r.petGroup.userData.mixer.update(dt); }
    });
    if (isHost && defense.active) { /* broadcastDefense 는 updateDefense 에서 호출 */ }
  }
  function renderPanel(body){
    const invite = room ? (location.origin + location.pathname + '?room=' + room) : '';
    let h = '<div class="msec-title">🌐 실시간 멀티 (PeerJS P2P · 무료)</div>';
    h += '<div class="mp-status ' + (status === 'online' ? 'online' : status === 'err' ? 'err' : '') + '"><i></i>' + msg + '</div>';
    if (!room) {
      h += '<div class="mrow"><button type="button" class="mbtn" id="mpHost">방 만들기</button><input id="mpCode" class="minput" maxlength="4" placeholder="4자리 코드" inputmode="text" autocomplete="off"><button type="button" class="mbtn ghost" id="mpJoin">입장</button></div>';
      h += '<div class="mnote">방을 만들면 4자리 코드와 초대 링크가 생겨요. 친구는 코드를 입력하거나 링크를 1탭으로 열면 바로 입장! (같은 마을에서 함께 사냥·보스·등불 디펜스를 즐겨요)</div>';
    } else {
      h += '<div class="mlist"><div class="mitem"><span>방 코드: <b style="font-size:15px">' + room + '</b> ' + (isHost ? '(내가 방장)' : '(손님)') + '</span><button type="button" class="mbtn ghost" id="mpLeave">나가기</button></div>';
      h += '<div class="mitem"><span style="overflow:hidden;text-overflow:ellipsis;max-width:210px">🔗 ' + invite + '</span><button type="button" class="mbtn ghost" id="mpCopy">복사</button></div>';
      h += '<div class="mitem"><span>접속 인원: ' + (Object.keys(remotes).length + 1) + '명</span></div></div>';
      h += '<div class="msec-title">😊 감정 표현</div><div class="mrow">' + EMOTES.map(e => '<button type="button" class="mbtn ghost" data-emote="' + e + '" style="min-width:44px;padding:0 8px">' + e + '</button>').join('') + '</div>';
      h += '<div class="mrow"><input id="mpChat" class="minput" maxlength="40" placeholder="한 줄 채팅…" autocomplete="off"><button type="button" class="mbtn" id="mpSend">보내기</button></div>';
      if (lastChat.length) h += '<div class="mlist">' + lastChat.map(c => '<div class="mitem"><span>💬 ' + c.from + ': ' + c.text.replace(/</g, '&lt;') + '</span></div>').join('') + '</div>';
    }
    body.innerHTML = h;
    const bh = $('#mpHost'); if (bh) bh.addEventListener('click', () => { Sfx.click(); host(); });
    const bj = $('#mpJoin'); if (bj) bj.addEventListener('click', () => { Sfx.click(); join(($('#mpCode').value || '').toUpperCase()); });
    const bl = $('#mpLeave'); if (bl) bl.addEventListener('click', () => { Sfx.click(); leave(); });
    const bc = $('#mpCopy'); if (bc) bc.addEventListener('click', () => { try { navigator.clipboard.writeText(invite); } catch (e) {} toast('초대 링크 복사됨!'); });
    body.querySelectorAll('[data-emote]').forEach(b => b.addEventListener('click', () => { Sfx.click(); sendEmote(b.dataset.emote); }));
    const bs = $('#mpSend'); if (bs) bs.addEventListener('click', () => { const inp = $('#mpChat'); if (!inp || !inp.value.trim()) return; const text = inp.value.trim().slice(0, 40); inp.value = ''; const d = { t: 'chat', id: myId, name, text }; if (isHost) relay(d, null); else sendHost(d); showPlayerBubble('💬 ' + text, 3.0); Sfx.click(); });
  }
  function sendEmote(em){ const d = { t: 'emote', id: myId, em }; if (isHost) relay(d, null); else sendHost(d); showPlayerBubble(em, 1.8); player.emote = em; Sfx.click(); spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.3, r1: 1.6, dur: 0.4, opacity: 0.8 }); }
  function setCtor(clip){}
  return { host, join, leave, sendHit, tick, renderPanel, broadcastDefense, sendEmote, get room(){ return room; }, get status(){ return status; }, get isHost(){ return isHost; }, get remotes(){ return remotes; }, myId };
})();

/* ---------------------------------------------------------------- 플레이어 말풍선 · 도발 */
let playerBubbleEl = null, playerBubbleT = 0;
function showPlayerBubble(text, dur){ if (!playerBubbleEl) { playerBubbleEl = document.createElement('div'); playerBubbleEl.className = 'rlabel bubble'; playerBubbleEl.style.display = 'none'; $('#bars').appendChild(playerBubbleEl); } playerBubbleEl.textContent = text; playerBubbleEl.style.display = 'block'; playerBubbleT = dur || 2.0; }
function tryTaunt(){
  if (player.tauntCd > 0 || player.state === 'down') return;
  Sfx.unlock(); player.tauntCd = 2.2;
  player.state = 'idle'; player.stateT = 0;
  showPlayerBubble(pick(['😜 메롱~', '😤 덤벼!', '😎 어디 한번!', '🤪 너무 느려~']), 1.8);
  Sfx.click(); Sfx.combo(4);
  spawnRing(player.pos.x, player.pos.z, { color: 0xff9a2e, r0: 0.4, r1: 2.4, dur: 0.5, opacity: 0.9 });
  let n = 0;
  getEnemyList().forEach(e => {
    if (e.state === 'dead' || e.state === 'captured' || e.mirror || e.state === 'stunned') return;
    const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z);
    if (d < 9) { e.enraged = 5.5; e.say('😡 화났다!', 1.6); n++; }
  });
  if (n) toast('😜 도발 성공! ' + n + '마리 몬스터가 흥분했다 (빠르게 달려옴!)');
  vibrate(10);
}

/* ---------------------------------------------------------------- 자동 타겟 · 스마트 상황 버튼 · 안내 빛나비 · 미니맵 */
let ctxTarget = null, ctxList = [], targetRing = null, guideSprite = null, lowHpAura = null, minimapCanvas = null, minimapCtx = null, mapAcc = 0;
function findContextTargets(){
  const list = [];
  if (inHouse) {
    HOUSE_HOTSPOTS.forEach(h => { const d = Math.hypot(h.x - player.pos.x, h.z - player.pos.z); if (d < h.r) list.push({ type: 'house', id: h.id, label: h.label, x: h.x, z: h.z, ref: h, r: 1.2, hot: true, pri: 50 - d }); });
    list.sort((a, b) => b.pri - a.pri); return list;
  }
  getEnemyList().forEach(e => { if (e.state === 'stunned' && !e.capturing) { const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z); if (d < 5.8) list.push({ type: 'capture', label: '포획!', x: e.pos.x, z: e.pos.y, ref: e, r: e.radius + 0.3, hot: true, pri: 120 - d }); } });
  if (MG.active && MG.kind === 'treasure' && MG.chestPos) { const d = Math.hypot(MG.chestPos[0] - player.pos.x, MG.chestPos[1] - player.pos.z); if (d < 3.0) list.push({ type: 'chest', label: '열기!', x: MG.chestPos[0], z: MG.chestPos[1], r: 1.1, hot: true, pri: 130 - d }); }
  workers.forEach(w => { if (w.bubble) { const d = Math.hypot(w.group.position.x - player.pos.x, w.group.position.z - player.pos.z); if (d < 4.4) list.push({ type: 'harvest', label: '수확!', x: w.group.position.x, z: w.group.position.z, ref: w, r: 0.9, hot: true, pri: 100 - d }); } });
  npcs.forEach(n => { if (!n.active) return; const d = Math.hypot(n.x - player.pos.x, n.z - player.pos.z); if (d < 2.9) list.push({ type: 'talk', label: (n.id === 'merchant' || n.id === 'nightMerchant') ? '상점!' : '대화!', x: n.x, z: n.z, ref: n, r: 0.8, hot: n.id === 'merchant' || n.id === 'nightMerchant' || n.id === 'philosopher', pri: 110 - d }); });
  const bell = window.__bellPos;
  if (bell && !defense.active) { const d = Math.hypot(bell.x - player.pos.x, bell.z - player.pos.z); if (d < 2.7) list.push({ type: 'bell', label: '종 울리기!', x: bell.x, z: bell.z, r: 0.8, hot: true, pri: 115 - d }); }
  { const d = Math.hypot(0 - player.pos.x, -12.2 - player.pos.z); if (d < 2.5) list.push({ type: 'door', label: '들어가기!', x: 0, z: -12.2, r: 1.0, hot: true, pri: 118 - d }); }
  SIGNPOSTS.forEach(sp => { const d = Math.hypot(sp.x - player.pos.x, sp.z - player.pos.z); if (d < 2.5) list.push({ type: 'sign', label: '이동!', x: sp.x, z: sp.z, ref: sp, r: 0.7, pri: 95 - d }); });
  list.sort((a, b) => b.pri - a.pri); return list;
}
function nearestTarget(range, enemiesOnly){
  let best = null, bd = range || 99;
  getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured') return; const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z); if (d < bd) { bd = d; best = e; } });
  if (!best) return null;
  return { x: best.pos.x, z: best.pos.y, ref: best, type: 'enemy' };
}
function updateContext(dt){
  ctxList = (player.state === 'down' || !GAME.started) ? [] : findContextTargets();
  ctxTarget = ctxList[0] || null;
  const btn = $('#btnContext');
  if (btn) {
    if (ctxTarget) { btn.classList.add('show'); $('#ctxLabel').textContent = ctxTarget.label; btn.classList.toggle('hot', !!ctxTarget.hot); }
    else btn.classList.remove('show');
  }
  // 자동 타겟 링
  if (targetRing) {
    targetRing.visible = false;
    if (!inHouse && player.state !== 'down') {
      let tx = null, tz = null, tr = 1.1, colr = 0xffe08a;
      if (ctxTarget) { tx = ctxTarget.x; tz = ctxTarget.z; tr = ctxTarget.r || 1.1; colr = 0x7fe6ff; }
      else { const nt = nearestTarget(6.5); if (nt) { tx = nt.x; tz = nt.z; tr = nt.ref.radius + 0.1; colr = 0xff7a4a; } }
      if (tx != null) { targetRing.visible = true; targetRing.position.set(tx, 0.075, tz); targetRing.scale.setScalar(tr * 1.55 + 0.08 * Math.sin(timeNow * 5)); targetRing.material.color.setHex(colr); targetRing.material.opacity = 0.65 + 0.25 * Math.sin(timeNow * 5); }
    }
  }
  // 안내 빛나비
  if (guideSprite) {
    let gobj = null;
    if (!inHouse && player.state !== 'down') {
      const m = MISSIONS[GAME.missionIdx];
      if (m && m.kind === 'harvest') { const w = workers.find(x => x.bubble); if (w) gobj = { x: w.group.position.x, z: w.group.position.z }; }
      if (!gobj && m && m.kind === 'talk') { const n = npcs.find(x => x.id === 'philosopher' && x.active); if (n) gobj = { x: n.x, z: n.z }; }
      if (!gobj && m && m.kind === 'defense') gobj = { x: 3.6, z: 7.4 };
      if (!gobj && m && m.kind === 'capture') { const nt = nearestTarget(30); if (nt) gobj = { x: nt.x, z: nt.z }; }
      if (!gobj) gobj = { x: 10.4, z: 1.2 };
    }
    if (gobj) {
      const dx = gobj.x - player.pos.x, dz = gobj.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
      const gx = player.pos.x + dx / d * Math.min(2.4, d), gz = player.pos.z + dz / d * Math.min(2.4, d);
      guideSprite.visible = true;
      guideSprite.position.set(gx + Math.sin(timeNow * 2.2) * 0.3, 1.5 + Math.sin(timeNow * 4.4) * 0.22, gz + Math.cos(timeNow * 1.7) * 0.3);
      guideSprite.scale.setScalar(0.5 + 0.14 * Math.sin(timeNow * 6));
    } else guideSprite.visible = false;
  }
  // 내 말풍선
  if (playerBubbleEl) {
    if (playerBubbleT > 0 && !inHouse && player.state !== 'down') {
      playerBubbleT -= dt;
      const p = project(player.pos.x, 2.45 + player.y, player.pos.z);
      playerBubbleEl.style.display = p.visible ? 'block' : 'none';
      playerBubbleEl.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-100%)';
    } else playerBubbleEl.style.display = 'none';
  }
}
function ctxAction(){
  if (!ctxTarget) return;
  Sfx.unlock();
  const t = ctxTarget, r = t.ref;
  if (t.type === 'capture') throwCapture(r);
  else if (t.type === 'harvest') harvestWorker(r);
  else if (t.type === 'chest') openTreasureChest();
  else if (t.type === 'talk') { closeMenu(); talkTo(r); }
  else if (t.type === 'bell') { Sfx.bell(); startDefense(true); }
  else if (t.type === 'door') enterHouse();
  else if (t.type === 'sign') openSignDialog(r);
  else if (t.type === 'house') {
    if (t.id === 'bed') restAtBed();
    else if (t.id === 'wardrobe') openDrawer(true);
    else if (t.id === 'shelf') { openMenu('codex'); }
    else if (t.id === 'exit') exitHouse();
  }
}
function throwCapture(e){
  if (!e || e.state !== 'stunned' || e.capturing) return;
  let great = false;
  if (GAME.orbs > 0) GAME.orbs--;
  else if (GAME.items.greatOrb > 0) { GAME.items.greatOrb--; great = true; toast('💠 고급 구슬 사용!'); }
  else { toast('포획 구슬이 없어요! 상점에서 구매하세요'); Sfx.click(); return; }
  updateHUD();
  player.facing = Math.atan2(e.pos.x - player.pos.x, e.pos.y - player.pos.z);
  const from = { x: player.pos.x, y: 1.4, z: player.pos.z };
  const to = { x: e.pos.x, y: 1.0 + e.height * 0.35, z: e.pos.y };
  Sfx.captureThrow();
  spawnCaptureOrb(from, to, () => { e.startCaptureAttempt(great); });
  saveGame();
}
function openSignDialog(sp){
  const opts = sp.to.map(id => ({ label: ZONE_BY_ID[id].name, fn: () => { closeDialog(); fastTravel(id); } }));
  opts.push({ label: '닫기', ghost: true, fn: closeDialog });
  showDialog('여행 표지판', '🪧', '바람이 부는 곳으로 순식간에 이동해요!\n어디로 가볼까요?', opts);
}
function fastTravel(zoneId){
  const sp = ZONE_SPAWN[zoneId]; if (!sp) return;
  const v = $('#fadeVeil'); v.classList.add('on');
  setTimeout(() => {
    player.pos.set(sp[0], 0, sp[1] + 1.5); player.y = 0; player.vy = 0; player.state = 'idle'; player.stateT = 0; player.knock.set(0, 0, 0);
    cam.target.set(player.pos.x, cam.ty, player.pos.z); cam.pos.set(player.pos.x, cam.ty + Math.sin(cam.pitch) * cam.dist, player.pos.z + Math.cos(cam.pitch) * cam.dist); camera.position.copy(cam.pos);
    spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.2, dur: 0.7, opacity: 0.95 }); spawnBurst(player.pos.x, 1.0, player.pos.z, 0xffe08a, { count: 22, speed: 3.6, up: 2.6 });
    Sfx.gem(); v.classList.remove('on'); banner('🪧 ' + ZONE_BY_ID[zoneId].name + ' 도착!', '');
  }, 300);
}
function buildMinimap(){
  minimapCanvas = document.createElement('canvas'); minimapCanvas.id = 'minimap'; minimapCanvas.width = 200; minimapCanvas.height = 200;
  minimapCanvas.setAttribute('aria-label', '마을 미니맵');
  $('#hud').appendChild(minimapCanvas); minimapCtx = minimapCanvas.getContext('2d');
}
function drawMinimap(){
  if (!minimapCtx) return;
  const x = minimapCtx, W = 200, cx = 100, cy = 100, R = 94, sc = R / 64;
  x.clearRect(0, 0, W, W);
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip();
  x.fillStyle = 'rgba(24,36,26,.86)'; x.fillRect(0, 0, W, W);
  ZONES.forEach(z => { x.beginPath(); x.arc(cx + z.x * sc, cy + z.z * sc, z.r * sc, 0, TAU); x.fillStyle = z.color; x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1; });
  // 연못 물
  x.beginPath(); x.arc(cx - 36 * sc, cy + 32 * sc, 9.2 * sc, 0, TAU); x.fillStyle = '#3d8fd0'; x.fill();
  // 표지판
  SIGNPOSTS.forEach(sp => { x.fillStyle = '#d8b06a'; x.fillRect(cx + sp.x * sc - 1.5, cy + sp.z * sc - 1.5, 3, 3); });
  // 마커들
  const icon = (wx, wz, ch, size) => { x.font = (size || 11) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, cx + wx * sc, cy + wz * sc); };
  icon(0, -13.2, '🏠', 13); icon(10.4, 1.2, '🛒', 12); icon(3.6, 7.4, '🔔', 12);
  icon(36, -32, '🐉', 14); icon(-36, 32, '🌙', 11); icon(-36, -30, '🌲', 11);
  if (MG.active && MG.kind === 'treasure' && MG.chestPos) icon(MG.chestPos[0], MG.chestPos[1], '💎', 13);
  if (thief.active) icon(thief.pos.x, thief.pos.y, '🦹', 13);
  // 일꾼·펫·NPC
  workers.forEach(w => { x.fillStyle = '#ffd45e'; x.beginPath(); x.arc(cx + w.group.position.x * sc, cy + w.group.position.z * sc, 2.2, 0, TAU); x.fill(); });
  npcs.forEach(n => { if (n.active) { x.fillStyle = '#7fe6ff'; x.beginPath(); x.arc(cx + n.x * sc, cy + n.z * sc, 2, 0, TAU); x.fill(); } });
  getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured') return; x.fillStyle = e.state === 'stunned' ? '#ffe08a' : (e.boss ? '#ff3a2a' : '#ff6a5a'); x.beginPath(); x.arc(cx + e.pos.x * sc, cy + e.pos.y * sc, e.boss ? 4 : 2.4, 0, TAU); x.fill(); });
  if (pet.active) { x.fillStyle = '#ff9ad0'; x.beginPath(); x.arc(cx + pet.pos.x * sc, cy + pet.pos.y * sc, 2.2, 0, TAU); x.fill(); }
  Object.keys(Net.remotes).forEach(id => { const r = Net.remotes[id]; x.fillStyle = '#7dff8a'; x.beginPath(); x.arc(cx + r.pos.x * sc, cy + r.pos.y * sc, 3.4, 0, TAU); x.fill(); });
  // 플레이어 화살표
  const px = cx + player.pos.x * sc, py = cy + player.pos.z * sc, a = player.facing;
  x.save(); x.translate(px, py); x.rotate(Math.PI - a);
  x.fillStyle = '#ffffff'; x.strokeStyle = '#2a160a'; x.lineWidth = 1.3;
  x.beginPath(); x.moveTo(0, -6); x.lineTo(4.4, 5); x.lineTo(0, 2.6); x.lineTo(-4.4, 5); x.closePath(); x.fill(); x.stroke();
  x.restore();
  x.restore();
  x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.strokeStyle = 'rgba(246,200,76,.9)'; x.lineWidth = 3; x.stroke();
  x.beginPath(); x.arc(cx, cy, R - 3, 0, TAU); x.strokeStyle = 'rgba(61,36,18,.9)'; x.lineWidth = 1.5; x.stroke();
  // 컴퍼스 눈금 + N 마크
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; const r1 = R - 1.5, r0 = R - (k % 6 === 0 ? 7 : 4); x.strokeStyle = k % 6 === 0 ? 'rgba(243,222,176,.95)' : 'rgba(255,255,255,.35)'; x.lineWidth = k % 6 === 0 ? 1.6 : 1; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); }
  x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f3deb0';
  x.beginPath(); x.arc(cx, cy - R + 12, 8, 0, TAU); x.fillStyle = 'rgba(12,17,27,.85)'; x.fill(); x.fillStyle = '#f3deb0'; x.fillText('N', cx, cy - R + 12.5);
}

/* ---------------------------------------------------------------- 입력 (조이스틱 유지 + 키보드 + 버튼) */
const cam = { yaw: 0, pitch: 0.34, dist: 11.4, ty: 1.35, target: new THREE.Vector3(0, 1.5, 11.6), pos: new THREE.Vector3(0, 5, 22) };
let shake = 0, hitstop = 0, timeNow = 0;
const keys = Object.create(null);
const joy = { active: false, id: null, x: 0, y: 0, cx: 0, cy: 0, maxR: 46 };
const pointers = new Map();
let pinchDist = 0;

function getMoveDir(){
  let ix = 0, iy = 0;
  if (joy.active) { ix += joy.x; iy += -joy.y; }
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
  if (keys['KeyW'] || keys['ArrowUp']) iy += 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy -= 1;
  const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  return new THREE.Vector3(fx * iy + rx * ix, 0, fz * iy + rz * ix);
}
function inputMagnitude(){ const d = getMoveDir(); return Math.min(1, Math.hypot(d.x, d.z)); }
function tryAttack(){
  Sfx.unlock();
  if (player.state === 'attack') { if (player.stateT > 0.02) player.comboQueued = true; return; }
  if (player.state === 'idle' || player.state === 'move') startAttack(0);
  else if (player.state === 'jump' && player.y < 0.35) startAttack(0);
}
function tryRoll(){
  Sfx.unlock();
  if (player.state !== 'idle' && player.state !== 'move') return;
  if (player.rollCd > 0 || player.sp < 18 || player.y > 0.05) return;
  player.sp -= 18; player.spDelay = 0.65; player.rollCd = 0.78;
  player.state = 'roll'; player.stateT = 0;
  const d = getMoveDir();
  if (d.lengthSq() > 0.02) { player.rollDir.copy(d).normalize(); player.facing = Math.atan2(d.x, d.z); }
  else { player.rollDir.set(Math.sin(player.facing), 0, Math.cos(player.facing)); }
  player.rollSpeed = 8.6;
  playHero('Roll', { once: true, ts: clipTs('Roll', 0.62, 1.0), fade: 0.05, restart: true });
  spawnPuff(player.pos.x, 0.18, player.pos.z, { count: 4, size: 0.4, color: 0xf3e6cc, opacity: 0.5, dur: 0.45 });
  Sfx.roll(); updateSpUI();
}
function tryJump(){
  Sfx.unlock();
  if ((player.state !== 'idle' && player.state !== 'move') || player.y > 0.02) return;
  player.state = 'jump'; player.stateT = 0; player.vy = 6.6; player.jumpStage = 'start';
  playHero('Jump_Start', { once: true, ts: 1.0, fade: 0.06, restart: true });
  Sfx.jump(); spawnPuff(player.pos.x, 0.1, player.pos.z, { count: 3, size: 0.3, opacity: 0.4, dur: 0.4 });
}

function isUiTarget(t){ return !!(t && t.closest && t.closest('button, .drawer, .menu-drawer, .shop-panel, .dialog, .vitals, .top-tools, #joyZone, #actions, #btnContext, .hint, #minimap')); }
canvas.addEventListener('pointerdown', (e) => {
  Sfx.unlock();
  try { canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); } catch (err) {}
  if (e.pointerType === 'mouse' && e.button === 2) { tryRoll(); return; }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0, type: e.pointerType });
  if (pointers.size === 2) { const arr = [...pointers.values()]; pinchDist = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y); }
});
canvas.addEventListener('pointermove', (e) => {
  if (pinch.active) return;
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
  if (pinch.active || pointers.size > 1) return;
  if (p.moved > 3) { cam.yaw -= dx * 0.0068; cam.pitch = clamp(cam.pitch + dy * 0.0042, inHouse ? 0.25 : 0.06, 1.08); hideHint(); }
});
function endPointer(e){
  const p = pointers.get(e.pointerId); if (!p) return;
  pointers.delete(e.pointerId); if (pointers.size < 2) pinchDist = 0;
  if (p.type === 'mouse' && e.button === 0 && p.moved < 6 && performance.now() - p.t < 350) tryAttack();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinchDist = 0; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.09), ZOOM_MIN, zoomMax()); }, { passive: false });

/* 조이스틱 (pointer-events:auto + fixed 위치 + window 추적 — 기존 수정 유지) */
const joyZone = $('#joyZone'), joyBase = $('#joyBase'), joyKnob = $('#joyKnob');
function positionJoyRest(){ if (!joy.active) { joyBase.style.left = ''; joyBase.style.top = ''; joyBase.style.bottom = ''; joyBase.style.transform = ''; } }
positionJoyRest();
function startJoy(e){
  if (joy.active) return;
  e.preventDefault(); e.stopPropagation(); Sfx.unlock();
  joy.active = true; joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY;
  joyBase.style.left = joy.cx + 'px'; joyBase.style.top = joy.cy + 'px'; joyBase.style.bottom = 'auto'; joyBase.style.transform = 'translate(-50%,-50%)';
  joyBase.classList.add('active'); joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(0px,0px)'; hideHint();
}
function moveJoy(e){
  if (!joy.active || e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const d = Math.hypot(dx, dy);
  if (d > joy.maxR) { dx = dx / d * joy.maxR; dy = dy / d * joy.maxR; }
  joy.x = dx / joy.maxR; joy.y = dy / joy.maxR; joyKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
}
function endJoy(e){
  if (!joy.active || e.pointerId !== joy.id) return;
  joy.active = false; joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(0px,0px)'; joyBase.classList.remove('active'); positionJoyRest();
}
joyZone.addEventListener('pointerdown', startJoy);
joyBase.addEventListener('pointerdown', startJoy);
window.addEventListener('pointermove', moveJoy);
window.addEventListener('pointerup', endJoy);
window.addEventListener('pointercancel', endJoy);

/* 멀티터치: 어디든 2번째 손가락이 닿으면 조이스틱 드래그를 취소하고 두 손가락 핀치 줌으로 전환 */
const ZOOM_MIN = 4.2, ZOOM_MAX_OUT = 18.5;
function zoomMax(){ return inHouse ? 15 : ZOOM_MAX_OUT; }
const activePointers = new Map(); const pinch = { active: false, dist0: 1, dist: 1 };
function pinchPair(){ const it = [...activePointers.values()]; return it.length >= 2 ? [it[0], it[1]] : null; }
function cancelJoyForPinch(){
  if (!joy.active) return;
  joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
  try { joyKnob.style.transform = 'translate(0px,0px)'; joyBase.classList.remove('active'); positionJoyRest(); } catch (e) {}
}
function startPinch(){ const pair = pinchPair(); if (!pair) return; pinch.active = true; pinch.dist0 = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y) || 1; pinch.dist = pinch.dist0; cancelJoyForPinch(); pointers.clear(); hideHint(); }
function updatePinch(){ const pair = pinchPair(); if (!pair) return; const d = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y); if (d < 8) return; const ratio = d / Math.max(1, pinch.dist); cam.dist = clamp(cam.dist * ratio, ZOOM_MIN, zoomMax()); pinch.dist = d; }
window.addEventListener('pointerdown', (e) => { activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (activePointers.size >= 2) startPinch(); }, true);
window.addEventListener('pointermove', (e) => { const p = activePointers.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; } if (activePointers.size >= 2) { if (!pinch.active) startPinch(); updatePinch(); } }, true);
function releaseGlobalPointer(e){ activePointers.delete(e.pointerId); if (pinch.active && activePointers.size < 2) pinch.active = false; }
window.addEventListener('pointerup', releaseGlobalPointer, true);
window.addEventListener('pointercancel', releaseGlobalPointer, true);

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.repeat) { keys[e.code] = true; return; }
  keys[e.code] = true; Sfx.unlock();
  if (e.code === 'Space') { e.preventDefault(); tryJump(); }
  else if (e.code === 'KeyJ' || e.code === 'KeyF') tryAttack();
  else if (e.code === 'KeyK') tryRoll();
  else if (e.code === 'KeyE') ctxAction();
  else if (e.code === 'KeyT') tryTaunt();
  else if (e.code === 'Escape') { closeMenu(); closeDialog(); closeShop(); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function bindHold(el, fn){
  if (!el) return;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('pressed'); fn(); });
  const up = () => el.classList.remove('pressed');
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  el.addEventListener('click', (e) => { if (e.detail === 0) fn(); });
}
function bindUI(){
  bindHold($('#btnAttack'), tryAttack); bindHold($('#btnRoll'), tryRoll); bindHold($('#btnJump'), tryJump); bindHold($('#btnTaunt'), tryTaunt);
  $('#btnContext').addEventListener('pointerdown', (e) => { e.preventDefault(); ctxAction(); });
  $('#btnZoomIn').addEventListener('click', () => { Sfx.unlock(); Sfx.click(); cam.dist = clamp(cam.dist * 0.84, ZOOM_MIN, zoomMax()); });
  $('#btnZoomOut').addEventListener('click', () => { Sfx.unlock(); Sfx.click(); cam.dist = clamp(cam.dist * 1.18, ZOOM_MIN, zoomMax()); });
  const bo = $('#btnOutfit'); if (bo) bo.addEventListener('click', () => { Sfx.unlock(); openDrawer(!$('#drawer').classList.contains('open')); });
  const bs = $('#btnShopTop'); if (bs) bs.addEventListener('click', () => { Sfx.unlock(); if (player.state === 'down') return; openShop('day'); });
  const bm = $('#btnMultiTop'); if (bm) bm.addEventListener('click', () => { Sfx.unlock(); openMenu('mp'); });
  $('#btnSound').addEventListener('click', () => {
    Sfx.unlock(); const muted = Sfx.toggle();
    $('#btnSound').classList.toggle('muted', muted);
    $('#btnSound').setAttribute('aria-pressed', muted ? 'true' : 'false');
    $('#btnSound').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
    if (!muted) Sfx.click();
  });
  $('#btnDrawerClose').addEventListener('click', () => { Sfx.click(); openDrawer(false); });
  $('#btnMenu').addEventListener('click', () => { if ($('#menuDrawer').classList.contains('open')) { Sfx.click(); closeMenu(); } else openMenu(); });
  $('#btnMenuClose').addEventListener('click', () => { Sfx.click(); closeMenu(); });
  document.querySelectorAll('.mtab').forEach(b => b.addEventListener('click', () => { menuTab = b.dataset.tab; Sfx.click(); renderMenu(); }));
  $('#btnStart').addEventListener('click', () => startGame());
  $('#minimap') && $('#minimap').addEventListener('pointerdown', (e) => { e.preventDefault(); openDrawer(false); });
}
function openDrawer(open){
  const d = $('#drawer'); d.classList.toggle('open', open); $('#hud').classList.toggle('drawer-open', open); d.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (open) { closeMenu(); Sfx.click(); renderDrawer(); }
}
function renderDrawer(){
  document.querySelectorAll('.hcard').forEach(el => el.classList.toggle('on', el.dataset.hero === GAME.gear.hero));
  document.querySelectorAll('#weaponChips .chip').forEach(el => { el.classList.toggle('on', el.dataset.weapon === GAME.gear.weapon); el.style.opacity = GAME.owned[el.dataset.weapon] ? '1' : '0.45'; });
  document.querySelectorAll('#tints .chip').forEach(el => el.classList.toggle('on', el.dataset.tint === GAME.gear.tint));
}
function buildDrawerUI(){
  const cards = $('#heroCards');
  Object.keys(HEROES).forEach(k => {
    const def = HEROES[k];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hcard'; b.dataset.hero = k;
    b.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true">' + (HERO_ICON[def.icon] || '') + '</svg><span>' + def.short + '</span><small>' + def.role + '</small>';
    b.addEventListener('click', () => {
      Sfx.unlock(); Sfx.click(); if (player.state === 'preview') endPreview();
      setHero(k); renderDrawer();
      spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.3, r1: 1.8, dur: 0.45, opacity: 0.85 }); spawnBurst(player.pos.x, 1.0, player.pos.z, 0xffe7a3, { count: 14, speed: 2.6, up: 1.8 });
    });
    cards.appendChild(b);
  });
  const wc = $('#weaponChips');
  WEAPONS.forEach(w => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.weapon = w.id; b.textContent = w.name;
    b.title = '공격 +' + w.dmg; b.addEventListener('click', () => { Sfx.click(); if (!GAME.owned[w.id]) { toast('상점에서 먼저 구매하세요!'); return; } setWeapon(w.id); renderDrawer(); spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.3, r1: 1.5, dur: 0.4, opacity: 0.8 }); });
    wc.appendChild(b);
  });
  const tints = $('#tints');
  TINTS.forEach((t, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip swatch'; b.dataset.tint = t.id; b.setAttribute('aria-label', t.name + ' 색'); b.title = t.name;
    b.innerHTML = '<i style="background:' + t.dot + '"></i>';
    b.addEventListener('click', () => { Sfx.click(); GAME.gear.tint = t.id; applyTint(t.color); renderDrawer(); saveGame(); });
    tints.appendChild(b);
  });
  const prev = $('#previewChips');
  const PREV = [['대기', ['Idle_Loop'], 1.6, 1], ['걷기', ['Walk_Loop'], 1.4, 1], ['달리기', ['Sprint_Loop'], 1.4, 1], ['점프', ['Jump_Start', 'Jump_Loop', 'Jump_Land'], 1.7, 1], ['구르기', ['Roll'], 1.2, 1], ['3연격', ['Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C'], 2.6, 1]];
  PREV.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = p[0]; b.addEventListener('click', () => { Sfx.unlock(); Sfx.click(); startPreview(p); }); prev.appendChild(b); });
}
function startPreview(p){
  if (player.state !== 'idle' && player.state !== 'move') return;
  player.state = 'preview'; player.stateT = 0; player.previewClips = p[1]; player.previewDur = p[2]; player.previewTs = p[3]; player.previewIdx = -1; player.previewSlash = (p[0] === '3연격'); hideHint(); previewAdvance(0);
}
function previewAdvance(t){
  player.previewT = t; const clips = player.previewClips; let acc = 0, idx = 0; const ts = player.previewTs || 1;
  for (let i = 0; i < clips.length; i++) { const d = (CLIP_DUR[clips[i]] || 1) / ts; if (t < acc + d || i === clips.length - 1) { idx = i; break; } acc += d; }
  if (idx !== player.previewIdx) {
    player.previewIdx = idx; const name = clips[idx];
    const loop = (name === 'Idle_Loop' || name === 'Walk_Loop' || name === 'Sprint_Loop' || (name === 'Jump_Loop' && clips.length > 1));
    const once = (clips.length === 1 && !loop) || (clips.length > 1);
    playHero(name, { once: once, loop: loop && !once, ts: clipTs(name, (CLIP_DUR[name] || 1) / ts, 1), fade: 0.06, restart: true });
    if (player.previewSlash && name.indexOf('Sword') === 0) { const cmap = { Sword_Regular_A: COMBO[0], Sword_Regular_B: COMBO[1], Sword_Regular_C: COMBO[2] }; const c = cmap[name]; spawnSlash({ range: c.range, arc: c.arc, color: c.color, sweep: c.sweep, dir: c.dir, dur: c.heavy ? 0.4 : 0.27, heavy: !!c.heavy }); Sfx.whoosh(c.sfx); }
  }
}
function endPreview(){ player.state = 'idle'; player.stateT = 0; player.previewClips = null; playHero('Idle_Loop', { loop: true, fade: 0.18 }); }

/* ---------------------------------------------------------------- HUD 업데이트 */
function updateHpUI(){
  const pct = clamp(player.hp / player.maxHp * 100, 0, 100) + '%';
  const fill = $('#hpFill'), trail = $('#hpTrail'); if (fill) fill.style.width = pct; if (trail) trail.style.width = pct;
  const t = $('#hpText'); if (t) t.textContent = Math.max(0, Math.round(player.hp));
}
function updateSpUI(){ $('#spFill').style.width = (player.sp / player.maxSp * 100) + '%'; }
function updateComboUI(punch){
  const badge = $('#comboBadge'); if (!badge) return;
  if (player.comboCount >= 2 && player.comboTimer > 0) {
    const n = $('#comboNum'); if (n) n.textContent = player.comboCount;
    badge.classList.toggle('t1', player.comboCount >= 5 && player.comboCount < 10);
    badge.classList.toggle('t2', player.comboCount >= 10);
    badge.classList.add('on');
    if (punch) { badge.classList.remove('punch'); void badge.offsetWidth; badge.classList.add('punch'); }
    const bar = $('#comboBar'); if (bar) bar.style.width = clamp(player.comboTimer / 1.5 * 100, 0, 100) + '%';
  } else { badge.classList.remove('on', 't1', 't2'); }
}
let vignetteT = 0;
function hurtVignette(){ const v = $('#hitVignette'); v.classList.add('on'); vignetteT = 0.18; }
let hintHidden = false, hintTimer = null;
function hideHint(){ if (hintHidden) return; hintHidden = true; $('#hint').classList.add('gone'); }

/* ---------------------------------------------------------------- 플레이어 업데이트 */
function updatePlayer(dt, t){
  player.invuln = Math.max(0, player.invuln - dt); player.rollCd = Math.max(0, player.rollCd - dt); player.tauntCd = Math.max(0, player.tauntCd - dt);
  if (player.comboTimer > 0) { player.comboTimer -= dt; const cb = $('#comboBar'); if (cb) cb.style.width = clamp(player.comboTimer / 1.5 * 100, 0, 100) + '%'; if (player.comboTimer <= 0) { player.comboCount = 0; updateComboUI(); } }
  if (camPunch > 0) camPunch = Math.max(0, camPunch - dt * 3.4);
  if (GAME.buffs.dmgT > 0) GAME.buffs.dmgT -= dt; if (GAME.buffs.charmT > 0) GAME.buffs.charmT -= dt;
  if (player.spDelay > 0) player.spDelay -= dt; else if (player.state !== 'roll') player.sp = Math.min(player.maxSp, player.sp + 22 * dt);
  const dir = getMoveDir(); const mag = Math.min(1, Math.hypot(dir.x, dir.z));
  const kbMoving = !!(keys['KeyW'] || keys['KeyA'] || keys['KeyS'] || keys['KeyD'] || keys['ArrowUp'] || keys['ArrowDown'] || keys['ArrowLeft'] || keys['ArrowRight']);
  player.moving = false; player.speed = 0;
  switch (player.state) {
    case 'idle': case 'move': {
      let speed = 0, sprint = false;
      if (mag > 0.04) {
        sprint = (keys['ShiftLeft'] || keys['ShiftRight'] || (joy.active && !kbMoving && mag > 0.93)) && player.sp > 1;
        const base = (sprint ? 5.1 : 2.75) * ((WEAPON_BY_ID[GAME.gear.weapon] || {}).speed || 1);
        speed = base * mag * player.speedMul;
        if (sprint) { player.sp = Math.max(0, player.sp - 12.5 * dt); player.spDelay = 0.55; }
        const nx = dir.x / (Math.hypot(dir.x, dir.z) || 1), nz = dir.z / (Math.hypot(dir.x, dir.z) || 1);
        player.pos.x += nx * speed * dt; player.pos.z += nz * speed * dt;
        const target = Math.atan2(nx, nz); let da = target - player.facing; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; player.facing += da * Math.min(1, 14 * dt);
        player.moving = true; player.speed = speed;
        if (speed < 1.65) playHero('Walk_Loop', { loop: true, ts: clamp(speed / 1.35, 0.9, 1.5) });
        else if (sprint) playHero('Sprint_Loop', { loop: true, ts: clamp(speed / 4.6, 0.95, 1.25) });
        else playHero('Jog_Fwd_Loop', { loop: true, ts: clamp(speed / 2.7, 0.95, 1.3) });
        player.stepT -= dt;
        if (player.stepT <= 0) {
          player.stepT = sprint ? 0.2 : 0.3;
          spawnPuff(player.pos.x - nx * 0.25, 0.08, player.pos.z - nz * 0.25, { count: 1, size: sprint ? 0.34 : 0.24, opacity: 0.32, dur: 0.38, vy: 0.25 });
          Sfx.step();
        }
      } else playHero('Idle_Loop', { loop: true, ts: 1 });
      player.state = mag > 0.04 ? 'move' : 'idle'; player.stateT += dt; break;
    }
    case 'jump': {
      player.stateT += dt;
      if (mag > 0.04) {
        const nl = Math.hypot(dir.x, dir.z) || 1; const sp = 3.1 * mag * player.speedMul;
        player.pos.x += dir.x / nl * sp * dt; player.pos.z += dir.z / nl * sp * dt;
        const target = Math.atan2(dir.x, dir.z); let da = target - player.facing; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; player.facing += da * Math.min(1, 9 * dt);
      }
      player.vy -= 17.5 * dt; player.y += player.vy * dt;
      if (player.vy < 0 && player.jumpStage !== 'fall') { player.jumpStage = 'fall'; playHero('Jump_Loop', { loop: true, ts: 1.0, fade: 0.1, restart: true }); }
      if (player.y <= 0) {
        player.y = 0; player.vy = 0; player.state = 'idle'; player.stateT = 0; player.jumpStage = '';
        playHero('Jump_Land', { once: true, ts: 1.2, fade: 0.05, restart: true });
        spawnRing(player.pos.x, player.pos.z, { color: 0xfff0c0, r0: 0.25, r1: 1.35, dur: 0.36, opacity: 0.75, y: 0.07 });
        spawnPuff(player.pos.x, 0.1, player.pos.z, { count: 5, size: 0.36, opacity: 0.45, dur: 0.42 });
        Sfx.land(); vibrate(8);
      }
      break;
    }
    case 'roll': {
      player.stateT += dt; const k = clamp(player.stateT / 0.62, 0, 1); const sp = player.rollSpeed * (1 - k * 0.62);
      player.pos.x += player.rollDir.x * sp * dt; player.pos.z += player.rollDir.z * sp * dt;
      if (Math.random() < dt * 26) spawnPuff(player.pos.x, 0.14, player.pos.z, { count: 1, size: 0.34, opacity: 0.42, dur: 0.4, vy: 0.3 });
      if (player.stateT >= 0.62) { player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.12 }); }
      break;
    }
    case 'attack': {
      const c = COMBO[player.attackIdx]; player.stateT += dt;
      if (player.stateT < c.hitAt) { const fx = Math.sin(player.facing), fz = Math.cos(player.facing); player.pos.x += fx * (c.heavy ? 1.3 : 1.9) * dt; player.pos.z += fz * (c.heavy ? 1.3 : 1.9) * dt; }
      if (!player.attackHit && player.stateT >= c.hitAt) { player.attackHit = true; doSlashHit(c); }
      if (player.stateT >= c.dur) { if (player.comboQueued) startAttack((player.attackIdx + 1) % 3); else { player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.16 }); } }
      break;
    }
    case 'hit': { player.stateT += dt; if (player.stateT >= 0.34) { player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.14 }); } break; }
    case 'down': { player.stateT += dt; if (player.stateT >= 1.9) respawnPlayer(); break; }
    case 'preview': { player.stateT += dt; previewAdvance(player.stateT); if (player.stateT >= player.previewDur) endPreview(); break; }
  }
  if (player.knock.lengthSq() > 0.01) { player.pos.x += player.knock.x * dt; player.pos.z += player.knock.z * dt; player.knock.multiplyScalar(Math.exp(-9 * dt)); }
  if (inHouse) { player.pos.x = clamp(player.pos.x, -5.6, 5.6); player.pos.z = clamp(player.pos.z, -4.7, 4.5); }
  else collideXZ(player.pos, 0.42);
  heroRoot.position.set(player.pos.x, player.y, player.pos.z); heroRoot.rotation.y = player.facing;
  const blink = player.invuln > 0.55 && player.state !== 'down' ? (Math.floor(t * 16) % 2 === 0) : true;
  heroModel.visible = blink;
  if (heroMixer) heroMixer.update(dt);
  if (heroBlob) {
    heroBlob.position.set(player.pos.x, 0.052, player.pos.z);
    const bk = clamp(1 - player.y * 0.24, 0.5, 1); heroBlob.scale.set(1.5 * bk, 1.5 * bk, 1); heroBlob.material.opacity = 0.5 * bk; heroBlob.visible = player.state !== 'down';
  }
  if (swordGlow) { const lv = GAME.upgrades.weapon || 0; swordGlow.material.opacity = (lv <= 0 ? 0.14 : 0.3 + lv * 0.1) * (0.8 + 0.25 * Math.sin(t * 5)); }
  updateSpUI();
}

/* ---------------------------------------------------------------- 카메라 */
const _camTarget = new THREE.Vector3(), _camPos = new THREE.Vector3();
function updateCamera(dt){
  if (inHouse) _camTarget.set(player.pos.x * 0.2, 0.9, -0.8 + player.pos.z * 0.15);
  else _camTarget.set(player.pos.x, cam.ty + player.y * 0.55, player.pos.z);
  cam.target.lerp(_camTarget, 1 - Math.exp(-7 * dt));
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cd = Math.max(2.2, cam.dist - camPunch * 1.35);
  _camPos.set(cam.target.x + Math.sin(cam.yaw) * cp * cd, cam.target.y + sp * cd, cam.target.z + Math.cos(cam.yaw) * cp * cd);
  if (!inHouse && _camPos.y < 0.6) _camPos.y = 0.6;
  if (inHouse) { _camPos.x = clamp(_camPos.x, -2.5, 2.5); _camPos.y = clamp(_camPos.y, 5.5, 14); _camPos.z = clamp(_camPos.z, 10, 19.5); }
  cam.pos.lerp(_camPos, 1 - Math.exp(-8 * dt));
  camera.position.copy(cam.pos);
  if (shake > 0.001) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; camera.position.z += (Math.random() - 0.5) * shake; shake *= Math.exp(-11 * dt); }
  camera.lookAt(cam.target.x, cam.target.y + 0.25, cam.target.z);
  if (!inHouse) { sun.position.set(player.pos.x + SUN_DIR.x * 46, SUN_DIR.y * 46, player.pos.z + SUN_DIR.z * 46); sun.target.position.set(player.pos.x, 0, player.pos.z); rimLight.position.set(player.pos.x + SUN_DIR.x * 26, 10, player.pos.z - SUN_DIR.z * 30); }
}
const _pv = new THREE.Vector3();
function project(x, y, z){ _pv.set(x, y, z).project(camera); return { x: (_pv.x * 0.5 + 0.5) * window.innerWidth, y: (-_pv.y * 0.5 + 0.5) * window.innerHeight, visible: _pv.z < 1 && _pv.z > -1 }; }

/* ---------------------------------------------------------------- 앰비언트 · 프레임 루프 */
const clock = new THREE.Clock();
let frameCount = 0, thiefSpawnT = 14, simPaused = false;
function updateAmbient(dt, t){
  for (let i = 0; i < SWAY.length; i++) { const s = SWAY[i]; s.obj.rotation.z = Math.sin(t * s.speed + s.phase) * s.amp; s.obj.rotation.x = Math.cos(t * s.speed * 0.8 + s.phase * 1.3) * s.amp * 0.55; }
  if (pollen) {
    const arr = pollen.geometry.attributes.position.array, n = arr.length / 3;
    for (let i = 0; i < n; i++) {
      arr[i * 3 + 1] += dt * 0.16; arr[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.25 + dt * 0.12; arr[i * 3 + 2] += Math.cos(t * 0.4 + i * 1.7) * dt * 0.2;
      if (arr[i * 3 + 1] > 9.2) arr[i * 3 + 1] = 0.25;
      const r = Math.hypot(arr[i * 3], arr[i * 3 + 2]); if (r > 60) { arr[i * 3] *= 0.45; arr[i * 3 + 2] *= 0.45; arr[i * 3 + 1] = 0.6 + Math.random() * 3; }
    }
    pollen.geometry.attributes.position.needsUpdate = true;
  }
  for (const c of cloudSprites) { c.position.x += c.userData.spd * dt; if (c.position.x > 180) c.position.x = -180; }
  if (campfire) { const f = campfire.userData.flame, gl = campfire.userData.glow; const fl = 0.85 + 0.25 * Math.sin(t * 17) * Math.sin(t * 5.3); f.scale.set(1, fl, 1); f.rotation.y = t * 2.5; f.material.opacity = 0.65 + 0.25 * Math.sin(t * 21); gl.scale.setScalar(1.35 + 0.25 * Math.sin(t * 11)); }
  if (interiorFire) { const fl = 0.85 + 0.22 * Math.sin(t * 13) * Math.sin(t * 4.1); interiorFire.flame.scale.set(1, fl, 1); interiorFire.flame.rotation.y = t * 1.8; interiorFire.glow.scale.setScalar(2.3 + 0.3 * Math.sin(t * 9)); }
  for (const L of flickerLights) L.light.intensity = L.base * (0.82 + 0.22 * Math.sin(t * L.speed) * Math.sin(t * 3.7 + 1));
  for (const fe of fireEmbers) {
    const arr = fe.points.geometry.attributes.position.array;
    for (let i = 0; i < fe.N; i++) { const d = fe.data[i]; d.y += d.vy * dt; if (d.y > 2.4) { d.y = 0.35 + Math.random() * 0.2; d.x = (Math.random() - 0.5) * 0.5; d.z = (Math.random() - 0.5) * 0.5; } arr[i * 3] = -7.2 + d.x + Math.sin(t * 2.4 + d.sway) * 0.16; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = 5.6 + d.z + Math.cos(t * 2.1 + d.sway) * 0.16; }
    fe.points.geometry.attributes.position.needsUpdate = true; fe.points.material.opacity = 0.7 + 0.25 * Math.sin(t * 13);
  }
  if (vignetteT > 0) { vignetteT -= dt; if (vignetteT <= 0) $('#hitVignette').classList.remove('on'); }
}
function frame(){
  requestAnimationFrame(frame);
  const realDt = Math.min(clock.getDelta(), 0.05);
  let dt = realDt; if (hitstop > 0) { hitstop -= realDt; dt = realDt * 0.05; }
  timeNow += dt; frameCount++;
  if (simPaused) { updateCamera(realDt); renderer.render(scene, camera); return; }
  updateDayNight(realDt);
  updatePlayer(dt, timeNow);
  const list = getEnemyList();
  for (let i = 0; i < list.length; i++) list[i].update(dt, timeNow);
  if (!inHouse) {
    updatePet(dt, timeNow); updateWorkers(dt, timeNow); updateNPCs(dt, timeNow);
    // 도둑 등장
    thiefSpawnT -= realDt;
    if (thiefSpawnT <= 0) { thiefSpawnT = 26 + Math.random() * 22; if (!thief.active && !defense.active && dayCycle.t < 0.48 && MG.kind !== 'defense') spawnThief(); }
    updateThief(dt, timeNow);
    updateMinigame(dt, timeNow); updateDefense(dt, timeNow);
  }
  updateFX(dt, timeNow); updateAmbient(dt, timeNow);
  updateContext(realDt);
  updateCamera(realDt);
  if (Net) Net.tick(realDt);
  mapAcc += realDt; if (mapAcc > 0.12) { mapAcc = 0; drawMinimap(); }
  const modal = (!$('#titleScr').classList.contains('done')) || $('#dialog').classList.contains('open') || $('#shopPanel').classList.contains('open') || $('#menuDrawer').classList.contains('open') || $('#drawer').classList.contains('open');
  renderer.shadowMap.autoUpdate = !modal;
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------- 리사이즈 */
function onResize(){
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = inHouse ? (w / h < 0.8 ? 84 : 46) : (w / h < 0.8 ? 56 : 50); camera.updateProjectionMatrix(); positionJoyRest();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 200));

/* ---------------------------------------------------------------- 로딩 & 시작 */
function collectUrls(){
  const list = [];
  Object.keys(CATS).forEach(cat => CATS[cat].forEach(name => list.push({ cat, name, key: cat + '/' + name, kind: 'pack' })));
  MONSTER_FILES.forEach(n => list.push({ cat: 'monsters', name: n, url: 'assets/monsters/' + n + '.glb', kind: 'direct' }));
  HERO_FILES.forEach(n => list.push({ cat: 'heroes', name: n, url: 'assets/heroes/' + n + '.glb', kind: 'direct' }));
  WEAPON_FILES.forEach(n => list.push({ cat: 'weapons', name: n, url: 'assets/weapons/' + n + '.glb', kind: 'direct' }));
  return list;
}
function b64ToBuf(b64){ const bin = atob(b64); const len = bin.length; const u8 = new Uint8Array(len); for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i); return u8.buffer; }
const loadedLog = [];
function loadAll(){
  return new Promise((resolve) => {
    const items = collectUrls(); const loader = new THREE.GLTFLoader(); const failed = []; const PACK = window.GLB_DATA || {};
    let idx = 0, done = 0; const total = items.length;
    function setProgress(){ const pct = Math.round(done / total * 100); const fill = $('#loadFill'); if (fill) fill.style.width = pct + '%'; const sub = $('#loadSub'); if (sub) sub.textContent = '마을을 짓는 중… ' + pct + '%'; }
    function postProcess(gltf){
      gltf.scene.traverse(o => {
        if (o.isMesh || o.isSkinnedMesh) {
          o.castShadow = true; o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            if (!m) return;
            if (m.map) { m.map.anisotropy = 4; }
            if (/WindowGlass/i.test(m.name || '')) { m.emissive = new THREE.Color('#ffb55a'); m.emissiveIntensity = 0.55; m.roughness = 0.15; m.metalness = 0; }
            if (m.transparent) { m.depthWrite = false; }
          });
        }
      });
    }
    function parsePack(it){
      return new Promise(res => {
        const b64 = PACK[it.key];
        if (!b64) { failed.push(it.key); done++; res(); return; }
        let buf; try { buf = b64ToBuf(b64); } catch (e) { failed.push(it.key); done++; res(); return; }
        delete PACK[it.key];
        try {
          loader.parse(buf, '', (gltf) => { postProcess(gltf); LIB[it.cat][it.name] = gltf; loadedLog.push(it.key); done++; res(); }, (err) => { failed.push(it.key); done++; res(); });
        } catch (e) { failed.push(it.key); done++; res(); }
      });
    }
    function parseDirect(it){
      return new Promise(res => {
        fetch(it.url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('http ' + r.status)))
          .then(buf => new Promise((ok, bad) => loader.parse(buf, '', (gltf) => { postProcess(gltf); LIB[it.cat][it.name] = gltf; loadedLog.push(it.cat + '/' + it.name); ok(); }, (e) => bad(e))))
          .then(() => { done++; res(); })
          .catch(() => { failed.push(it.url); done++; res(); });
      });
    }
    let busy = false;
    async function step(){
      if (busy) return; busy = true;
      try {
        while (idx < total) {
          const it = items[idx++];
          if (it.kind === 'pack') await parsePack(it); else await parseDirect(it);
          setProgress();
          await new Promise(r => setTimeout(r, 0));
          if (it.kind === 'direct') break; // 큰 파일은 한 개씩 양보
          if (idx % 4 === 0) break;
        }
        busy = false;
        if (idx < total) setTimeout(step, 8);
        else { window.GLB_DATA = null; if (failed.length) console.warn('일부 에셋 로드 실패:', failed); resolve({ failed }); }
      } catch (err) { busy = false; window.GLB_DATA = null; resolve({ failed, error: err }); }
    }
    setProgress(); step();
  });
}

function warmupShaders(){
  try {
    interiorGroup.visible = true; actorGroup.visible = true;
    renderer.compile(scene, camera);
    const g = new THREE.Group();
    const sl = new THREE.Mesh(makeSlashGeo(0.2, 1.2, 1.5, 10, 0.3), new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(0xffd86a) }, uOpacity: { value: 0.0 }, uProgress: { value: 0.5 } },
      vertexShader: SLASH_VS, fragmentShader: SLASH_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    g.add(sl);
    g.add(new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.01, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 4, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.01, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: TEX.spark, size: 0.2, transparent: true, opacity: 0.01, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })));
    g.position.copy(camera.position); g.position.z -= 3; scene.add(g);
    renderer.compile(scene, camera); scene.remove(g);
    interiorGroup.visible = false;
  } catch (e) {}
}
let _booted = false;
function buildHeroAndEnemies(){
  heroRoot = new THREE.Group(); heroRoot.position.copy(player.pos); scene.add(heroRoot);
  heroBlob = makeBlob(1.5); heroBlob.position.set(player.pos.x, 0.052, player.pos.z); scene.add(heroBlob);
  buildHeroClips();
  targetRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  targetRing.rotation.x = -Math.PI / 2; targetRing.visible = false; targetRing.renderOrder = 5; scene.add(targetRing);
  guideSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: 0xffe08a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); guideSprite.scale.setScalar(0.55); scene.add(guideSprite);
  lowHpAura = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); lowHpAura.rotation.x = -Math.PI / 2; lowHpAura.visible = false; scene.add(lowHpAura);
  const tintDef = TINTS.find(t => t.id === GAME.gear.tint) || TINTS[0]; currentTint = tintDef.color;
  heroWeaponKey = GAME.gear.weapon || 'sword_1handed';
  setHero(GAME.gear.hero || 'knight');
  spawnWorldMonsters();
  refreshPet(); refreshWorkers();
}
function startGame(){
  if (GAME.started) { $('#titleScr').classList.add('done'); return; }
  GAME.started = true; $('#titleScr').classList.add('done'); Sfx.unlock(); Sfx.click();
  updateMissionUI(); updateHUD(); saveGame();
  hintHidden = false; const h = $('#hint'); if (h) h.classList.remove('gone'); clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 10000);
  try { const room = new URLSearchParams(location.search).get('room'); if (room && room.length === 4) { openMenu('mp'); Net.join(room); } } catch (e) {}
}
function boot(){
  if (_booted) return; _booted = true;
  try {
    loadGame();
    onResize();
    if (window.innerWidth / window.innerHeight < 0.8) { cam.dist = 12.4; cam.pitch = 0.35; } else { cam.dist = 11.2; cam.pitch = 0.32; }
    updateHpUI(); updateSpUI(); updateHUD();
    loadAll().then(({ failed, error }) => {
      if (error) { console.error(error); showFatal('마을을 불러오는 중 문제가 생겼어요: ' + (error && error.message ? error.message : error)); return; }
      if (!loadedLog.length) { showFatal('게임 데이터를 불러오지 못했어요. 앱을 완전히 닫았다가 다시 열어 주세요.'); return; }
      try {
        buildGround(); buildVillage(); buildProps(); buildNature(); buildPollen(); buildInterior(); buildNPCs(); buildMinigameHero();
        buildHeroAndEnemies(); buildDrawerUI(); buildMinimap(); bindUI();
        camera.position.set(0, 5.4, 22); camera.lookAt(0, 1.5, 11.6); warmupShaders();
        player.pos.set(0, 0, 11.6); player.facing = Math.PI; heroRoot.position.copy(player.pos); heroRoot.rotation.y = player.facing;
        camera.position.set(0, 5.4, 22);
        updateMissionUI();
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
        setTimeout(() => {
          $('#loading').classList.add('done'); $('#hud').classList.remove('hidden');
          window.FANTASY.ready = true;
        }, 260);
        setInterval(() => { if (GAME.started) saveGame(); }, 8000);
        console.log('[몽글 용사단] loaded', loadedLog.length, 'assets; clips', Object.keys(CLIPS).length);
      } catch (err) { console.error(err); showFatal('마을을 짓는 중 문제가 생겼어요: ' + (err && err.message ? err.message : err)); }
    }).catch(err => { console.error(err); showFatal('마을을 불러오지 못했어요: ' + (err && err.message ? err.message : err)); });
  } catch (err) { console.error(err); showFatal('시작 중 문제가 생겼어요: ' + (err && err.message ? err.message : err)); }
}
function buildMinigameHero(){ /* reserved */ }

/* ---------------------------------------------------------------- 테스트/검증 훅 */
window.FANTASY = {
  ready: false,
  three: THREE.REVISION,
  state(){
    return {
      ready: this.ready, started: GAME.started, frames: frameCount, time: +timeNow.toFixed(2),
      hero: player.heroKey, heroName: (HEROES[player.heroKey] || {}).name, weapon: GAME.gear.weapon, hp: player.hp, sp: +player.sp.toFixed(1),
      state: player.state, stateT: +player.stateT.toFixed(2), x: +player.pos.x.toFixed(2), y: +player.y.toFixed(2), z: +player.pos.z.toFixed(2), facing: +player.facing.toFixed(2),
      anim: currentAnimName, mixerTime: heroMixer ? +heroMixer.time.toFixed(2) : 0, combo: player.comboCount,
      level: GAME.level, exp: GAME.exp, coins: GAME.coins, berries: GAME.berries, orbs: GAME.orbs, stones: GAME.stones,
      captured: GAME.captured.map(c => ({ id: c.id, key: c.key, shiny: c.shiny, name: c.name })), petId: GAME.petId, workers: GAME.workers.slice(),
      enemies: getEnemyList().map(e => ({ key: e.key, name: e.name, hp: e.hp, maxHp: e.maxHp, state: e.state, x: +e.pos.x.toFixed(2), z: +e.pos.y.toFixed(2), anim: e.anim, shiny: e.shiny, boss: e.boss, mirror: e.mirror })),
      stats: { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries },
      loaded: loadedLog.length, clips: Object.keys(CLIPS),
      fx: { slashes: FX.slashes.length, bursts: FX.bursts.length, puffs: FX.puffs.length, rings: FX.rings.length, orbs: FX.orbs.length, beams: FX.beams.length },
      cam: { yaw: +cam.yaw.toFixed(2), pitch: +cam.pitch.toFixed(2), dist: +cam.dist.toFixed(2) },
      audio: Sfx.status(), day: +dayCycle.t.toFixed(3), night: +nightAmount().toFixed(2),
      house: { inHouse, hotspots: HOUSE_HOTSPOTS.map(h => ({ id: h.id, x: h.x, z: h.z })) },
      minigame: { active: MG.active, kind: MG.kind, t: +MG.t.toFixed(1), dur: MG.dur, score: MG.score, ringIdx: MG.ringIdx },
      defense: { active: defense.active, wave: defense.wave, lanternHp: defense.lanternHp, boss: !!defense.boss, alive: defense.list ? defense.list.filter(e => e.state !== 'dead' && e.state !== 'captured').length : 0 },
      thief: { active: thief.active, state: thief.state },
      npcs: npcs.map(n => ({ id: n.id, name: n.name, active: n.active, x: n.x, z: n.z })),
      mp: { status: Net.status, room: Net.room, isHost: Net.isHost, remotes: Object.keys(Net.remotes).length },
      ctx: ctxTarget ? { type: ctxTarget.type, label: ctxTarget.label } : null, paused: simPaused, shadowAuto: renderer.shadowMap.autoUpdate,
      mood: Sfx.getMood()
    };
  },
  api: {
    start(){ startGame(); }, pause(){ simPaused = true; }, resume(){ simPaused = false; },
    teleport(x, z, facing){ player.pos.set(x, 0, z); if (facing != null) player.facing = facing; player.state = 'idle'; player.knock.set(0, 0, 0); cam.target.set(x, cam.ty, z); },
    attack(){ tryAttack(); }, roll(){ tryRoll(); }, jump(){ tryJump(); }, taunt(){ tryTaunt(); },
    setHero(k){ setHero(k); }, setWeapon(id){ if (!GAME.owned[id]) GAME.owned[id] = true; setWeapon(id); },
    openDrawer(v){ openDrawer(v !== false); }, openMenu(tab){ openMenu(tab || 'codex'); }, closeMenu(){ closeMenu(); },
    preview(name){ const map = { '대기': ['Idle_Loop'], '걷기': ['Walk_Loop'], '달리기': ['Sprint_Loop'], '점프': ['Jump_Start', 'Jump_Loop', 'Jump_Land'], '구르기': ['Roll'], '3연격': ['Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C'] }; startPreview([name, map[name], name === '3연격' ? 2.6 : 1.4, 1.1]); },
    setCam(yaw, pitch, dist, ty){ if (yaw != null) cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; if (dist != null) cam.dist = dist; if (ty != null) cam.ty = ty; },
    snapCam(){ cam.target.set(player.pos.x, cam.ty, player.pos.z); const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); cam.pos.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist, cam.target.z + Math.cos(cam.yaw) * cp * cam.dist); camera.position.copy(cam.pos); },
    hurt(n){ player.invuln = 0; player.hurt(n, enemies[0] ? enemies[0].pos : { x: 0, y: 0 }); },
    heal(){ player.hp = player.maxHp; player.invuln = 0; updateHpUI(); },
    moveEnemy(i, x, z, facing){ const e = getEnemyList()[i]; if (e) { e.pos.set(x, z); e.home.set(x, z); if (facing != null) e.facing = facing; } },
    freezeEnemy(i, v){ const e = getEnemyList()[i]; if (e) { e.frozen = !!v; if (!v && e.state === 'telegraph') { e.hideTele(); e.state = 'idle'; } } },
    staggerEnemy(i, st){ const e = getEnemyList()[i]; if (e) { e.frozen = false; e.state = 'telegraph'; e.stateT = st == null ? 0.15 : st; e.hitDone = false; const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.y, d = Math.hypot(dx, dz) || 1; e.faceTo(dx, dz, 1); e.zonePos.set(e.pos.x + dx / d * 0.9, e.pos.y + dz / d * 0.9); e.showTele(); e.play('idle', { loop: true, ts: 2.2, restart: true }); } },
    damageEnemy(i, n){ const e = getEnemyList()[i]; if (e) e.takeHit(n, { x: 0, z: -1 }, 2, false); },
    setEnemyHp(i, hp){ const e = getEnemyList()[i]; if (e) { e.maxHp = Math.max(e.maxHp, hp); e.hp = hp; e.updateBar(); } },
    npcsVisible(v){ npcs.forEach(n => { n.active = !!v; n.group.visible = !!v && !inHouse; if (!v) n.labelEl.style.opacity = '0'; }); },
    clearFX(){
      FX.puffs.forEach(p => { scene.remove(p.s); if (p.s.material) p.s.material.dispose(); }); FX.puffs.length = 0;
      FX.bursts.forEach(b => { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); }); FX.bursts.length = 0;
      FX.rings.forEach(r => { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }); FX.rings.length = 0;
      FX.slashes.forEach(sl => { scene.remove(sl.group); sl.meshes.forEach(o => { o.m.geometry.dispose(); o.m.material.dispose(); }); }); FX.slashes.length = 0;
      FX.beams.forEach(b => { scene.remove(b.m); scene.remove(b.gs); }); FX.beams.length = 0;
      FX.icons.forEach(ic => { scene.remove(ic.s); if (ic.s.material) ic.s.material.dispose(); }); FX.icons.length = 0;
      hitstop = 0; camPunch = 0;
    },
    setCombo(n, t){ player.comboCount = n; player.comboTimer = t == null ? 1.5 : t; updateComboUI(true); },
    stunEnemy(i){ const e = getEnemyList()[i]; if (e && !e.mirror) { e.hp = Math.min(e.hp, Math.floor(e.maxHp * 0.3)); e.state = 'stunned'; e.stunT = 20; e.stunned = true; e.barEl.classList.add('stun'); e.play('hit', { once: true, ts: 0.7, clamp: true, restart: true }); e.updateBar(); } },
    captureNearest(){ { const list = findContextTargets().filter(t => t.type === 'capture'); if (list.length) throwCapture(list[0].ref); } },
    captureInstant(i){ const e = getEnemyList()[i]; if (!e) return; if (!e.shiny) {} e.state = 'stunned'; e.hp = Math.min(e.hp, Math.floor(e.maxHp * 0.2)); e.captureOk = true; e.startCaptureAttempt(true); },
    spawnEnemy(key, x, z, opts){ const e = spawnEnemy(key, x, z, opts); return !!e; },
    clearExtraEnemies(){ enemies.slice(4).forEach(e => { e.disposeDom(); actorGroup.remove(e.group); enemies.splice(enemies.indexOf(e), 1); }); },
    openShop(kind){ openShop(kind || 'day'); }, closeShop(){ closeShop(); }, buy(id){ buyItem(id); }, sell(k){ sellItem(k, 1); }, sellAll(){ sellAllLoot(); },
    talk(id){ const n = npcs.find(x => x.id === id); if (n) talkTo(n); }, closeDialog(){ closeDialog(); },
    enterHouse(){ enterHouse(); }, exitHouse(){ exitHouse(); }, rest(){ restAtBed(); }, fastTravel(id){ fastTravel(id); },
    startMinigame(k){ startMinigame(k); }, endMinigame(){ endMinigame(true); }, openTreasure(){ openTreasureChest(); },
    startDefense(v){ if (v === false) { defense.active = false; hideEventHud(); return; } startDefense(true); }, setDefenseWave(w){ defense.wave = w; },
    spawnDefenseWave(w){ spawnDefenseWave(w); }, defenseForceNext(){ if (defense.wave === 0) spawnDefenseWave(0); else if (defense.wave < 3) spawnDefenseWave(defense.wave); else { defense.waveT = 99; } }, endDefense(win){ finishDefense(win !== false); }, defenseKillAll(){ defense.list.slice().forEach(e => { if (e.state !== 'dead') { e.hp = 0; e.die(); } }); },
    spawnThief(){ spawnThief(); }, catchThief(){ catchThief(); }, moveThief(x, z){ if (thief.active) { thief.pos.set(x, z); } },
    setTime(t){ dayCycle.t = t; }, setShinyNext(v){ window.__forceShiny = !!v; },
    addCoins(n){ GAME.coins += n; updateHUD(); saveGame(); }, addOrbs(n){ GAME.orbs += n; updateHUD(); saveGame(); }, addStones(n){ GAME.stones += n; updateHUD(); saveGame(); }, addCaptured(key, shiny){ const e = { id: GAME.nextId++, key, shiny: !!shiny, elem: MON[key].elem, name: (shiny ? '황금 ' : '') + MON[key].name, lvl: 1 }; GAME.captured.push(e); if (!GAME.petId) GAME.petId = e.id; refreshPet(); refreshWorkers(); updateHUD(); saveGame(); return e.id; },
    assignWorker(id){ if (GAME.workers.length < 5 && GAME.workers.indexOf(id) < 0) { GAME.workers.push(id); refreshWorkers(); saveGame(); } },
    upgrade(){ doUpgrade(); },
    openMenuTab(tab){ openMenu(tab); },
    mpHost(){ openMenu('mp'); Net.host(); }, mpJoin(code){ openMenu('mp'); Net.join(code); }, mpLeave(){ Net.leave(); }, mpEmote(em){ Net.sendEmote(em || '👋'); },
    menuAudio(){ Sfx.click(); },
    stats(){ return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures }; },
    _dbg(){ return { FX, camera, scene, renderer, cam, player, GAME, MG, defense, thief, pet, workers, npcs, Net, dayCycle }; },
    boneInfo(name){ const b = heroModel && heroModel.getObjectByName(name); if (!b) return null; b.updateWorldMatrix(true, false); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); b.matrixWorld.decompose(p, q, s); return { pos: p.toArray().map(v => +v.toFixed(2)) }; },
    weaponPose(rot, pos){ if (rot) SWORD_ROT = rot; if (pos) SWORD_POS = pos; if (swordHolder) { if (rot) swordHolder.rotation.set(rot.x, rot.y, rot.z); if (pos) swordHolder.position.set(pos.x, pos.y, pos.z); } }
  }
};

window.addEventListener('DOMContentLoaded', boot);
if (document.readyState !== 'loading') boot();
})();
