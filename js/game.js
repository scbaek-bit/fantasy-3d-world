/* 🍳 보물 쿡! (Treasure Cook) v7.7 — KayKit Adventures/Skeletons/Medieval Hexagon/Dungeon/Restaurant/Furniture/Halloween Bits + Kenney Cube Pets (전부 무료 CC0) + Three.js */
(function(){
'use strict';
const TAU = Math.PI * 2;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const Sfx = window.GameAudio;
const V6L = window.V6Life || null;
const V6S = window.V6Seasons || null;
const V6ST = window.V6Story || null;
const ic = (id, size) => (window.V7Icons && V7Icons.has(id) && V7Icons.url(id)) ? V7Icons.img(id, size) : (V6L ? V6L.icon(id, size) : '');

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
    // v7.6: 컨텍스트 복구 후 three.js 텍스처 핸들이 깨져 바닥·건물이 검게 나오는 문제 방지 — 저장 후 새로고침
    if (window.GAME && GAME.started) { try { saveGame(); } catch (e) {} setTimeout(() => { try { location.reload(); } catch (e) {} }, 150); }
  } catch (err) {}
}, false);
const GFX = { shadows: true, pixelRatio: Math.min(window.devicePixelRatio || 1, 1.75) };
renderer.setPixelRatio(GFX.pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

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
  props: ['stall_empty','stall_cart_empty','crate_wooden','barrel','lantern_wall','torch_metal','candle_stick','cauldron','banner_1','banner_2','bench','table_large','stool','anvil','dummy','farm_crate_apple','bucket_wooden_1','coin_pile'],
  kk: ['building_windmill_green','building_blacksmith_green','building_well_green','building_market_green','building_castle_green','building_tavern_green','building_lumbermill_green','wall_straight','wall_straight_gate','wall_corner_a_gate','tent','weaponrack','flag_green','wheelbarrow','hills_a_trees','tree_single_a','crate_a_big','sack',
       'wall','wall_doorway','wall_corner','wall_arched','wall_archedwindow_open','wall_pillar','wall_broken','wall_half','floor_tile_large','floor_tile_small','floor_tile_small_decorated','floor_tile_big_spikes','floor_dirt_large','floor_tile_small_weeds_a','pillar','pillar_decorated','column','torch_mounted','torch_lit','chest','chest_gold','crates_stacked','barrel_large','table_medium','chair','shelf_large','shelf_small','bed_decorated','candle_lit','banner_red','stairs','sword_shield','sword_shield_gold','rubble_large','coin_stack_medium','trunk_large_a','barrier_column']
};
const HERO_FILES = ['knight','barbarian','mage','rogue','rogue_hooded']; // v7.6 KayKit Character Pack: Adventures (CC0) 5종
const WEAPON_FILES = ['sword_1handed','sword_2handed','axe_1handed','axe_2handed','staff','dagger'];
/* v7.6: KayKit Skeleton 4클래스 + 소켓 장비 / Kenney Cube Pets 24종 / Restaurant · Furniture · Halloween Bits (전부 무료 CC0) */
const SKEL_FILES = ['warrior','rogue','mage','minion','skeleton_blade','skeleton_axe','skeleton_staff','skeleton_crossbow','skeleton_shield_small_a','skeleton_shield_large_a','skeleton_shield_small_b','skeleton_shield_large_b'];
const PET_FILES = ['beaver','bee','bunny','cat','caterpillar','chick','cow','crab','deer','dog','elephant','fish','fox','giraffe','hog','koala','lion','monkey','panda','parrot','penguin','pig','polar','tiger'];
const COOK_FILES = ['bowl','bowl_small','chair_a','chair_b','chair_stool','crate_buns','crate_carrots','crate_cheese','crate_ham','crate_lettuce','crate_onions','crate_potatoes','crate_steak','crate_tomatoes','cuttingboard','dishrack_plates','extractorhood','floor_kitchen','food_burger','food_dinner','food_ingredient_bun_bottom','food_ingredient_bun_top','food_ingredient_burger_cooked','food_ingredient_burger_trash','food_ingredient_burger_uncooked','food_ingredient_carrot','food_ingredient_carrot_chopped','food_ingredient_onion','food_ingredient_onion_chopped','food_ingredient_potato','food_ingredient_potato_chopped','food_ingredient_steak','food_ingredient_steak_pieces','food_ingredient_tomato','food_ingredient_tomato_slice','food_stew','food_vegetableburger','fridge_a','fridge_a_decorated','jar_a_medium','jar_b_medium','jar_c_large','ketchup','kitchencabinet','kitchencounter_sink','kitchencounter_straight_a','kitchencounter_straight_a_backsplash','kitchencounter_straight_b','knife','lid_a','menu','mustard','oven','pan_a','pan_b','pillar_a','pillar_b','plate','plate_small','pot_a','pot_a_stew','pot_b','pot_b_stew','pot_large','shelf_papertowel_decorated','stew_bowl','stew_pot','stove_multi','stove_multi_countertop','stove_single','stove_single_countertop','table_round_a','table_round_a_decorated','wall','wall_doorway','wall_half','wall_orderwindow','wall_orderwindow_decorated','wall_window_open'];
const FURN_FILES = ['armchair','armchair_pillows','bed_double_a','bed_double_b','bed_single_a','book_set','cabinet_medium_decorated','cabinet_small_decorated','cactus_medium_a','cactus_small_a','chair_a','chair_a_wood','chair_b','chair_stool','couch','couch_pillows','lamp_standing','lamp_table','pictureframe_large_a','pictureframe_standing_a','pillow_a','rug_oval_a','rug_rectangle_a','rug_rectangle_stripes_a','shelf_a_big','shelf_a_small','shelf_b_large_decorated','shelf_b_small_decorated','table_low','table_medium','table_small'];
const HALL_FILES = ['arch','arch_gate','bone_a','candle_triple','coffin','coffin_decorated','crypt','fence','fence_broken','fence_gate','fence_pillar','fence_seperate','grave_a','grave_b','gravemarker_a','gravestone','lantern_standing','path_a','path_b','plaque_candles','post_lantern','post_skull','pumpkin_orange','pumpkin_orange_jackolantern','pumpkin_orange_small','pumpkin_yellow','pumpkin_yellow_jackolantern','pumpkin_yellow_small','ribcage','shrine_candles','skull','tree_dead_large','tree_dead_large_decorated','tree_dead_medium','tree_pine_orange_large','tree_pine_orange_medium','tree_pine_orange_small','tree_pine_yellow_large','tree_pine_yellow_medium'];
const LIB = { village: {}, nature: {}, props: {}, heroes: {}, weapons: {}, kk: {}, skeletons: {}, pets: {}, cook: {}, furn: {}, hall: {} };

/* ---------------------------------------------------------------- 월드 컨테이너 & 충돌체 */
const world = new THREE.Group(); scene.add(world);
const interiorGroup = new THREE.Group(); interiorGroup.visible = false; scene.add(interiorGroup);
const OBB = [];
const CIRCLES = [];
const SWAY = [];
const WINDMILLS = [];
const flickerLights = [];
const lanternGlows = [];
const WORLD_R = 62;
const ZONES = [
  { id: 'village', name: '보물 쿡! 광장', x: 0, z: 0, r: 19, color: '#8bc153' },
  { id: 'forest', name: '속삭임 숲', x: -36, z: -30, r: 24, color: '#3c7f47' },
  { id: 'ruins', name: '해골 군주 언덕 · 황혼 묘지', x: 36, z: -32, r: 23, color: '#b39b63' },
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
  if (opts.fade) registerFadeable(g, opts.fade === true ? 2.4 : +opts.fade);
  return g;
}

const FADEABLES = [], WIND_MATS = [];
function registerFadeable(obj, r){
  if (!obj) return;
  try {
    const map = new Map();
    obj.traverse(o => {
      if ((!o.isMesh && !o.isSkinnedMesh) || !o.material) return;
      if (Array.isArray(o.material)) o.material = o.material.map(m => { if (!map.has(m)) map.set(m, m.clone()); return map.get(m); });
      else { if (!map.has(o.material)) map.set(o.material, o.material.clone()); o.material = map.get(o.material); }
    });
    FADEABLES.push({ obj, mats: [...map.values()], r: r || 2.2, op: 1 });
  } catch (e) {}
}
let fadeAcc = 0;
const _occRay = new THREE.Raycaster();
const _occFrom = new THREE.Vector3(), _occTo = new THREE.Vector3(), _occDir = new THREE.Vector3();
let _occTargets = null, _occList = [];
function updateOcclusionFade(dt){
  // v7.8: 카메라→히어로 레이캐스트(매 프레임) + 페이드 시 depthWrite=false (히어로가 초록 유령 실루엣이 되지 않게)
  if (!player || !heroRoot) return;
  const cx = cam.pos.x, cy = cam.pos.y + 0.25, cz = cam.pos.z;
  const hx = player.pos.x, hy = (player.y || 0) + 1.15, hz = player.pos.z;
  _occFrom.set(cx, cy, cz); _occTo.set(hx, hy, hz); _occDir.subVectors(_occTo, _occFrom);
  const camDist = _occDir.length() || 1; _occDir.divideScalar(camDist);
  // v7.9: 카메라-히어로 주변 26m 이내 오브젝트만 레이캐스트 대상으로 (전체 371개 매 프레임 레이캐스트 방지)
  if (!updateOcclusionFade._t || timeNow - updateOcclusionFade._t > 0.22) {
    updateOcclusionFade._t = timeNow; _occList = [];
    for (let i = 0; i < FADEABLES.length; i++) { const o = FADEABLES[i].obj; const dx = o.position.x - hx, dz = o.position.z - hz; if (dx * dx + dz * dz < 676) _occList.push(o); }
    _occTargets = _occList;
  }
  for (let i = 0; i < FADEABLES.length; i++) { const f = FADEABLES[i]; f._hitNow = false; }
  try {
    _occRay.set(_occFrom, _occDir); _occRay.camera = camera; _occRay.far = Math.max(0.5, camDist - 0.7); _occRay.near = 0.2;
    const hits = _occRay.intersectObjects(_occTargets, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o) { const f = FADEABLES.find(x => x.obj === o); if (f) { f._hitNow = true; break; } o = o.parent; }
    }
  } catch (e) {}
  // 추가: 레이에 안 걸려도 카메라-히어로 선분이 페이더 반경을 스치면 부드럽게 흐리게(얇은 나무줄기·기둥 대비)
  const vx = hx - cx, vz = hz - cz; const len2 = vx * vx + vz * vz || 1;
  for (let i = 0; i < FADEABLES.length; i++) {
    const f = FADEABLES[i];
    if (!f._hitNow) {
      const ox = f.obj.position.x, oz = f.obj.position.z;
      const tp = ((ox - cx) * vx + (oz - cz) * vz) / len2;
      if (tp > 0.08 && tp < 0.9) { const px = cx + vx * tp, pz = cz + vz * tp; if (Math.hypot(ox - px, oz - pz) < f.r * 0.62) f._hitNow = true; }
    }
    const target = f._hitNow ? 0.28 : 1;
    if (Math.abs(target - f.op) > 0.004) {
      f.op += (target - f.op) * Math.min(1, dt * 10);
      const op = f.op;
      const matTrans = op < 0.985;
      f.mats.forEach(m => {
        if (!m) return;
        if (m.transparent !== matTrans) { m.transparent = matTrans; m.needsUpdate = true; }
        m.opacity = op;
        m.depthWrite = !matTrans;          // 페이드 중 depthWrite=false → 뒤의 히어로가 선명하게 보인다
        m.needsUpdate = false;
      });
    }
  }
}
function windify(mat, amp){
  if (!mat || mat.userData._wind) return; mat.userData._wind = true;
  try {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWindT = { value: 0 };
      sh.vertexShader = 'uniform float uWindT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  float wx0 = instanceMatrix[3].x; float wz0 = instanceMatrix[3].z;\n#else\n  float wx0 = 0.0; float wz0 = 0.0;\n#endif\n  float hgt = clamp(position.y + 0.5, 0.0, 1.0);\n  transformed.x += sin(uWindT * 1.7 + wx0 * 0.6 + wz0 * 0.8) * ' + (amp || 0.08).toFixed(3) + ' * hgt;\n  transformed.z += cos(uWindT * 1.3 + wx0 * 0.5) * ' + ((amp || 0.08) * 0.5).toFixed(3) + ' * hgt;');
      mat.userData._sh = sh;
    };
    mat.needsUpdate = true; WIND_MATS.push(mat);
  } catch (e) {}
}
const actorGroup = new THREE.Group(); scene.add(actorGroup);
let waterMat = null;
const POND = { x: -36, z: 32, r: 9.2 };
const POND_WADE_R = 6.0; // 깊은 중심부는 못 들어가고 가장자리만 첨벙거리며 걷는다 (반쯤 잠기던 문제 완치)
const POND_WATER_Y = 0.096; // v7.8: 분지(0.052) 위로 또렷이 뜬 수면 높이

/* ---------------------------------------------------------------- 지면·광장·길·연못 */
const V78_LAYER_Y = { decal: 0.024, path: 0.062, plaza: 0.066, ring: 0.082, curb: 0.074 };
function v78Poly(mat){ try { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; } catch (e) {} return mat; }
function addPath(x1, z1, x2, z2, width, mat){
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
  v78Poly(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = -ang; m.position.set(cx, V78_LAYER_Y.path, cz); m.receiveShadow = true; m.renderOrder = 2;
  world.add(m); return m;
}
function buildGround(){
  const grassMat = new THREE.MeshStandardMaterial({ map: TEX.grass, bumpMap: TEX.grassBump, bumpScale: 0.12, roughness: 0.94, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 84), grassMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  world.add(ground);

  // 바이옴 바닥 데칼 (이음새 없는 오픈월드 색 구분)
  const decal = (x, z, r, color, op) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ color, roughness: 0.96, transparent: true, opacity: op == null ? 0.92 : op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, V78_LAYER_Y.decal, z); m.receiveShadow = true; m.renderOrder = 1; world.add(m); return m;
  };
  decal(-36, -30, 24, 0x3f7d43, 0.95);   // 속삭임 숲 이끼 바닥
  decal(36, -32, 23, 0xbfa66c, 0.95);    // 고대 언덕 흙·모래
  decal(-36, 32, 13, 0xd9c48e, 0.95);    // 연못 모래톱
  decal(2, 34, 18, 0x8fc45c, 0.85);      // 햇살 들판

  // v7.8 달빛 연못 — 밝고 선명한 카툰 수면(불투명에 가까운 청록) + 물가 거품 링 + 분지 + 수련잎
  waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDay: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform float uTime; uniform float uDay; varying vec2 vUv;',
      'void main(){',
      '  vec2 c = vUv - 0.5; float r = length(c) * 2.0;',
      '  vec2 p = vUv * 8.0;',
      '  float w1 = sin(p.x * 2.4 + uTime * 1.35) * 0.5 + 0.5;',
      '  float w2 = sin(p.y * 3.0 - uTime * 1.1 + sin(p.x * 1.5) * 1.1) * 0.5 + 0.5;',
      '  float w3 = sin((p.x + p.y) * 4.6 + uTime * 2.0) * 0.5 + 0.5;',
      '  float ripple = w1 * 0.45 + w2 * 0.35 + w3 * 0.2;',
      '  vec3 turq = vec3(0.16, 0.82, 0.86);',   // 맑은 청록 카툰 수면
      '  vec3 deep = vec3(0.05, 0.56, 0.78);',
      '  vec3 col = mix(turq, deep, smoothstep(0.25, 1.0, r * 0.72 + ripple * 0.25));',
      '  col = mix(col, vec3(0.62, 0.97, 1.0), pow(smoothstep(0.35, 0.75, ripple), 2.0) * 0.34);',
      '  float w4 = sin(p.x * 6.4 + uTime * 1.9 + sin(p.y * 2.2) * 1.4) * 0.5 + 0.5;',
      '  float sp = smoothstep(0.86, 0.995, w3 * w1);',
      '  float sp2 = smoothstep(0.84, 0.99, w4 * (1.0 - w2 * 0.3));',
      '  col += vec3(1.0, 0.98, 0.85) * sp * (0.55 * uDay + 0.25);',
      '  col += vec3(0.85, 0.97, 1.0) * sp2 * 0.32;',
      '  float rippleRing = smoothstep(0.55, 0.62, abs(fract(r * 3.0 - uTime * 0.22) - 0.5) * 2.0) * 0.0 + smoothstep(0.86, 0.97, sin((p.x + p.y) * 3.0 - uTime * 1.4) * 0.5 + 0.5) * 0.22;',
      '  col += vec3(0.9, 1.0, 1.0) * rippleRing;',
      '  float moon = smoothstep(0.26, 0.05, length((vUv - vec2(0.5, 0.56)) * vec2(1.0, 1.5)));',   // 달빛 반사
      '  col += vec3(1.0, 0.95, 0.72) * moon * (0.30 * uDay) * (0.7 + 0.3 * sin(uTime * 1.8));',
      '  float foam = smoothstep(0.82, 0.97, r + sin(uTime * 1.7 + vUv.x * 22.0 + vUv.y * 17.0) * 0.035);',
      '  col = mix(col, vec3(0.98, 1.0, 1.0), foam * 0.95);',
      '  float a = mix(0.78, 0.9, smoothstep(0.0, 0.86, r));',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });
  // 분지(모래둑보다 낮은 어두운 수저) → 그 위에 수면이 또렷하게 뜬다
  const basin = new THREE.Mesh(new THREE.CircleGeometry(9.35, 64), new THREE.MeshStandardMaterial({ color: 0x3f9aa6, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  basin.rotation.x = -Math.PI / 2; basin.position.set(POND.x, 0.052, POND.z); basin.renderOrder = 3; world.add(basin);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(9.2, 64), waterMat);
  pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, POND_WATER_Y, POND.z); pond.renderOrder = 4; world.add(pond);
  const pondRim = new THREE.Mesh(new THREE.RingGeometry(9.2, 9.9, 64), new THREE.MeshStandardMaterial({ color: 0xd9c48e, roughness: 0.95 }));
  pondRim.rotation.x = -Math.PI / 2; pondRim.position.set(-36, 0.07, 32); world.add(pondRim);
  // 물가 거품 링 (가장자리에서 일렁임)
  const pondFoamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform float uTime; varying vec2 vUv;',
      'void main(){',
      '  float ang = atan(vUv.y - 0.5, vUv.x - 0.5);',
      '  float n = sin(ang * 26.0 + uTime * 1.6) * 0.5 + 0.5;',
      '  float n2 = sin(ang * 11.0 - uTime * 1.1) * 0.5 + 0.5;',
      '  float a = 0.55 + 0.35 * (n * n2);',
      '  vec3 col = mix(vec3(0.82, 0.97, 1.0), vec3(1.0), n);',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });
  const pondFoam = new THREE.Mesh(new THREE.RingGeometry(8.72, 9.18, 72), pondFoamMat);
  pondFoam.rotation.x = -Math.PI / 2; pondFoam.position.set(POND.x, POND_WATER_Y + 0.012, POND.z); pondFoam.renderOrder = 5; world.add(pondFoam);
  window.__pondFoamMat = pondFoamMat;
  // 수련잎 6장
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3fbf6a, roughness: 0.8, side: THREE.DoubleSide });
  const lilyFlowerMat = new THREE.MeshStandardMaterial({ color: 0xffd6ea, roughness: 0.7 });
  for (let li = 0; li < 6; li++) {
    const la = li * 1.07 + 0.4, lr = 3.2 + (li % 3) * 1.35;
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.62 + (li % 2) * 0.2, 9, 0.35, TAU - 0.55), lilyMat);
    pad.rotation.x = -Math.PI / 2; pad.rotation.z = la; pad.position.set(POND.x + Math.cos(la) * lr, POND_WATER_Y + 0.02, POND.z + Math.sin(la) * lr); pad.renderOrder = 6; world.add(pad);
    if (li % 2 === 0) { const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1, 0), lilyFlowerMat); fl.position.set(pad.position.x + 0.05, POND_WATER_Y + 0.09, pad.position.z); world.add(fl); }
  }

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(13.6, 72), new THREE.MeshStandardMaterial({ map: TEX.cobble, bumpMap: TEX.cobbleBump, bumpScale: 0.16, color: 0xfff0d2, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = V78_LAYER_Y.plaza; plaza.receiveShadow = true; plaza.renderOrder = 2;
  world.add(plaza);
  // v7.2: 광장 테두리 3겹 — 흙 블렌딩 → 자갈 → 풀
  const blend = new THREE.Mesh(new THREE.RingGeometry(13.0, 17.8, 72), new THREE.MeshStandardMaterial({ map: TEX.dirt, bumpMap: TEX.dirtBump, bumpScale: 0.08, color: 0xd9c49a, roughness: 0.98, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  blend.rotation.x = -Math.PI / 2; blend.position.y = 0.046; blend.receiveShadow = true; world.add(blend);
  const curb = new THREE.Mesh(new THREE.RingGeometry(13.6, 14.35, 80), new THREE.MeshStandardMaterial({ color: 0xa38d68, roughness: 0.95 }));
  curb.rotation.x = -Math.PI / 2; curb.position.y = V78_LAYER_Y.curb; curb.receiveShadow = true; world.add(curb);
  // 중앙 광장 장식 원 (밝은 석재 링)
  const ringDeco = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.75, 64), new THREE.MeshStandardMaterial({ color: 0xcdb488, roughness: 0.92 }));
  ringDeco.rotation.x = -Math.PI / 2; ringDeco.position.y = V78_LAYER_Y.ring; ringDeco.receiveShadow = true; world.add(ringDeco);
  const ringDeco2 = new THREE.Mesh(new THREE.RingGeometry(7.8, 8.05, 64), new THREE.MeshStandardMaterial({ color: 0xc4aa7a, roughness: 0.92, transparent: true, opacity: 0.7 }));
  ringDeco2.rotation.x = -Math.PI / 2; ringDeco2.position.y = V78_LAYER_Y.ring - 0.004; ringDeco2.receiveShadow = true; world.add(ringDeco2);

  const dirtMat = new THREE.MeshStandardMaterial({ map: TEX.dirt, bumpMap: TEX.dirtBump, bumpScale: 0.1, color: 0xe9d2aa, roughness: 0.96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  addPath(0, 16, 0, 50, 4.2, dirtMat);            // 남쪽 광장길 → 햇살 들판
  addPath(-12, -12, -36, -30, 4.0, dirtMat);      // → 속삭임 숲
  addPath(12, -12, 36, -32, 3.8, dirtMat);        // → 고대 유적
  addPath(-12, 9, -36, 32, 3.6, dirtMat);         // → 달빛 연못
  addPath(0, 15, -19, 21, 2.6, dirtMat);
  addPath(12, 2, 24, -12, 2.6, dirtMat);
  addPath(-12, -8, -22, -14, 2.6, dirtMat);
  // 광장 안 석재 길: 중앙 분수 → 각 출구
  const stoneMat = new THREE.MeshStandardMaterial({ map: TEX.cobble, bumpMap: TEX.cobbleBump, bumpScale: 0.12, color: 0xe6d6b6, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  addPath(0, 3.0, 0, 13.4, 2.2, stoneMat);
  addPath(-2.4, -2.4, -11.0, -11.0, 2.0, stoneMat);
  addPath(2.4, -2.4, 11.0, -11.0, 2.0, stoneMat);
  addPath(-2.6, 2.0, -11.6, 8.6, 2.0, stoneMat);
  addPath(2.6, 2.4, 11.6, 9.4, 2.0, stoneMat);
  addPath(0, -3.2, 0, -11.2, 2.2, stoneMat);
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
  registerFadeable(house, Math.max(w, d) * 0.62);
  return house;
}

function buildVillage(){
  // v7.6: 마을·광장 100% KayKit (Medieval Hexagon 건물 + Restaurant/Halloween Bits 소품) — 옛 Quaternius village 은퇴
  try {
    kkPlace(world, 'building_market_green', 0, -17.8, { scale: 3.6, rotY: 0, collide: 3.0, fade: 3.0 });
    kkPlace(world, 'building_lumbermill_green', -15.4, -6.8, { scale: 3.4, rotY: 1.17, collide: 2.4, fade: 2.8 });
    kkPlace(world, 'building_blacksmith_green', 15.8, -8.0, { scale: 3.3, rotY: -1.12, collide: 2.4, fade: 2.8 });
    kkPlace(world, 'building_tavern_green', -13.6, 10.8, { scale: 3.2, rotY: 2.24, collide: 2.2, fade: 2.8 });
    kkPlace(world, 'building_market_green', 13.8, 11.8, { scale: 3.1, rotY: -2.28, collide: 2.2, fade: 2.8 });
    // 내 집 앞 문 기둥 + 남쪽 광장 입구 아치 (KayKit Dungeon walls)
    kkPlace(world, 'barrier_column', -2.6, -11.6, { scale: 1.6, collide: 0.35 });
    kkPlace(world, 'barrier_column', 2.6, -11.6, { scale: 1.6, collide: 0.35 });
    kkPlace(world, 'flag_green', -3.2, 15.2, { scale: 4.0, rotY: 0.3, sway: 0.05 });
    kkPlace(world, 'flag_green', 3.2, 15.2, { scale: 4.0, rotY: -0.3, sway: 0.05 });
    // 소품: 손수레·상자·바닥 타일
    kkPlace(world, 'wheelbarrow', -5.8, -3.6, { scale: 2.6, rotY: 0.9, collide: 0.5 });
    kkPlace(world, 'crate_a_big', 4.6, -5.0, { scale: 2.4, rotY: 0.4, collide: 0.5 });
    kkPlace(world, 'crates_stacked', 5.7, -5.5, { scale: 2.2, rotY: -0.2, collide: 0.5 });
    // 광장 우물 (KayKit well)
    kkPlace(world, 'building_well_green', -4.6, -6.4, { scale: 1.8, rotY: 0.3, collide: 1.1 });
  } catch (e) { console.warn('village kk', e); }
  // 광장 종 (밤 등불 디펜스 시작)
  try {
    const bell = new THREE.Group(); bell.position.set(3.6, 0, 7.4);
    const bPost = new THREE.MeshStandardMaterial({ color: 0x5f3c1e, roughness: 0.85 });
    [[-0.7, 0], [0.7, 0]].forEach(p => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), bPost); q.position.set(p[0], 1.25, 0); q.castShadow = true; bell.add(q); });
    const bTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.26), bPost); bTop.position.y = 2.5; bTop.castShadow = true; bell.add(bTop);
    const bMetal = new THREE.MeshStandardMaterial({ color: 0xd8a43a, roughness: 0.35, metalness: 0.7, emissive: 0x4a2c00, emissiveIntensity: 0.4 });
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.62, 14, 1, true), bMetal); bBody.position.y = 2.02; bBody.castShadow = true; bell.add(bBody);
    const bClap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bMetal); bClap.position.y = 1.72; bell.add(bClap);
    body_userData(bell); world.add(bell); CIRCLES.push({ x: 3.6, z: 7.4, r: 0.55 });
    window.__bellPos = { x: 3.6, z: 7.4 };
  } catch (e) {}
}
function body_userData(g){ /* placeholder for future hooks */ }

/* ---------------------------------------------------------------- 소품·시장·모닥불 */
const fireEmbers = [];
let campfire = null;
function buildProps(){
  // v7.6: 시장·모닥불 소품 — KayKit Hexagon + Restaurant/Halloween Bits (Quaternius props 은퇴)
  try {
    kkPlace(world, 'tent', 8.8, -0.6, { scale: 2.7, rotY: -Math.PI / 2 - 0.15, collide: 1.1 });
    kkPlace(world, 'wheelbarrow', 9.2, 4.0, { scale: 2.5, rotY: -Math.PI / 2 + 0.35, collide: 0.5 });
    kkPlace(world, 'crate_a_big', 7.0, 2.2, { scale: 2.2, rotY: 0.3, collide: 0.5 });
    kkPlace(world, 'barrel_large', 6.2, -2.4, { scale: 2.2, rotY: 0.2, collide: 0.45 });
    kkPlace(world, 'barrel_large', 6.9, -2.7, { scale: 2.0, rotY: 1.1, collide: 0.45 });
    kkPlace(world, 'sack', 8.3, 2.5, { scale: 2.6, rotY: 0.6 });
    catPlace(world, 'cook', 'crate_carrots', 7.6, 1.4, { scale: 0.8, rotY: 0.4 });
    catPlace(world, 'cook', 'crate_tomatoes', 8.1, 2.1, { scale: 0.75, rotY: -0.3 });
    catPlace(world, 'cook', 'table_round_a_decorated', 11.4, 3.0, { scale: 0.8, rotY: 0.35, collide: 0.9 });
    catPlace(world, 'cook', 'chair_a', 10.4, 3.3, { scale: 0.9, rotY: 1.4 });
    catPlace(world, 'cook', 'chair_b', 12.4, 2.7, { scale: 0.9, rotY: -1.7 });
    catPlace(world, 'cook', 'menu', 8.2, -1.35, { scale: 0.8, y: 1.5, rotY: -Math.PI / 2 - 0.15, noGround: true });
    const stallFlag = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    stallFlag.position.set(8.8, 3.2, -0.6); stallFlag.scale.setScalar(2.2); world.add(stallFlag); lanternGlows.push({ sp: stallFlag, base: 0.35 });

    campfire = new THREE.Group(); campfire.position.set(-7.2, 0, 5.6);
    const _caul = LIB.cook['pot_large'] || LIB.cook['pot_a'];
    if (_caul) { const cauldron = cloneModel(_caul); cauldron.scale.setScalar(0.55); cauldron.position.y = 0.28; campfire.add(cauldron); }
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b958a, roughness: 0.95 });
    for (let i = 0; i < 8; i++) {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), stoneMat);
      const a = i / 8 * TAU; st.position.set(Math.cos(a) * 0.72, 0.11, Math.sin(a) * 0.72);
      st.scale.set(1.15, 0.75, 1.0); st.rotation.y = a; st.castShadow = true; st.receiveShadow = true; campfire.add(st);
    }
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa733, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 8), flameMat); flame.position.y = 0.42; campfire.add(flame); campfire.userData.flame = flame;
    const fl = new THREE.PointLight(0xff9a3c, 1.7, 13, 2); fl.position.set(0, 1.0, 0); campfire.add(fl); flickerLights.push({ light: fl, base: 1.7, speed: 9 });
    const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff9a3c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); fglow.position.y = 0.5; fglow.scale.setScalar(1.5); campfire.add(fglow); campfire.userData.glow = fglow;
    world.add(campfire); CIRCLES.push({ x: -7.2, z: 5.6, r: 1.05 });
    kkPlace(world, 'sack', -5.9, 6.1, { scale: 2.2, rotY: 0.4 });
    catPlace(world, 'furn', 'chair_a_wood', -8.9, 6.3, { scale: 0.62, rotY: 0.75, collide: 0.5 });
    kkPlace(world, 'barrel_large', -9.6, 4.2, { scale: 2.0, rotY: 0.3, collide: 0.45 });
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
    kkPlace(world, 'weaponrack', -3.4, 7.6, { scale: 3.4, rotY: -1.0, collide: 0.35 });
    kkPlace(world, 'banner_red', -11.6, -0.4, { scale: 2.4, rotY: Math.PI / 2, y: 2.4, noGround: true });
  } catch (e) { console.warn('props kk', e); }
}

/* ---------------------------------------------------------------- 자연 (오픈월드 4바이옴) */
function buildNature(){
  // v7.6: 자연물 — KayKit Hexagon 나무 + Halloween Bits 가을나무·호박으로 통일 (Quaternius nature 은퇴)
  try {
    const houses = [{ x: 0, z: -17.8, r: 7 }, { x: -15.4, z: -6.8, r: 5.6 }, { x: 15.8, z: -8.0, r: 5.4 }, { x: -13.6, z: 10.8, r: 5.0 }, { x: 13.8, z: 11.8, r: 5.0 }];
    function clearOfVillage(x, z, pad){
      pad = pad || 0;
      if (Math.hypot(x, z) < 15.4 + pad) return false;
      if (Math.abs(x) < 3.4 + pad && z > 9 && z < 48) return false;
      for (const h of houses) if (Math.hypot(x - h.x, z - h.z) < h.r + pad) return false;
      return true;
    }
    function putTree(x, z, sc, kindHint){
      const kind = kindHint == null ? (srand() < 0.42 ? 0 : 1 + (srand() * 3 | 0)) : kindHint;
      if (kind === 0) kkPlace(world, 'tree_single_a', x, z, { scale: sc * 4.3, rotY: srange(0, TAU), sway: 0.012, collide: 0.45, fade: 2.6 });
      else catPlace(world, 'hall', kind === 1 ? 'tree_pine_orange_medium' : kind === 2 ? 'tree_pine_yellow_medium' : kind === 3 ? 'tree_pine_orange_large' : 'tree_pine_yellow_large', x, z, { scale: sc * 1.0, rotY: srange(0, TAU), collide: 0.45, fade: 2.6, sway: 0.014 });
    }
    // 마을 바깥 숲 고리
    let placed = 0, tries = 0; const treeSpots = [];
    while (placed < 34 && tries < 600) {
      tries++;
      const a = srange(0, TAU), r = srange(21.5, 33);
      const x = Math.cos(a) * r + srange(-1, 1), z = Math.sin(a) * r + srange(-1, 1);
      if (!clearOfVillage(x, z, 1.8)) continue;
      if (Math.hypot(x - 31, z + 19.5) < 7.5) continue; // 던전 입구·묘지 진입로 확보
      if (treeSpots.some(t => Math.hypot(t.x - x, t.z - z) < 3.6)) continue;
      treeSpots.push({ x, z });
      putTree(x, z, srange(0.82, 1.18)); placed++;
    }
    // ---- 속삭임 숲: 빽빽한 가을 소나무 + 빛나는 호박 ----
    const forestC = ZONE_BY_ID.forest;
    for (let i = 0; i < 40; i++) {
      const a = srange(0, TAU), r = srange(4, 21);
      const x = forestC.x + Math.cos(a) * r, z = forestC.z + Math.sin(a) * r;
      if (Math.hypot(x - (-36), z - (-30)) < 3.6) continue;
      putTree(x, z, srange(0.95, 1.45), 1 + (i % 4));
    }
    for (let i = 0; i < 10; i++) {
      const a = srange(0, TAU), r = srange(3, 18);
      const x = forestC.x + Math.cos(a) * r, z = forestC.z + Math.sin(a) * r;
      const m = catPlace(world, 'hall', srand() < 0.5 ? 'pumpkin_orange_small' : 'pumpkin_yellow_small', x, z, { scale: srange(1.0, 1.5), rotY: srange(0, TAU) });
      if (m) { const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); gs.position.y = 0.4; gs.scale.setScalar(1.3); m.add(gs); lanternGlows.push({ sp: gs, base: 0.3 }); }
    }
    // ---- 달빛 연못: 주변 가을나무 ----
    const pondC = ZONE_BY_ID.pond;
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU + 0.2;
      const x = pondC.x + Math.cos(a) * 12.4, z = pondC.z + Math.sin(a) * 12.4;
      putTree(x, z, srange(0.8, 1.15), i % 2 === 0 ? 0 : 1 + (i % 3));
    }
    // 광장 주변 호박 소품
    [[-2.6, 13.8], [2.8, 14.1], [-14.6, 3.6], [14.2, -4.6], [-6.4, -13.4], [13.8, -6.2]].forEach(p => catPlace(world, 'hall', 'pumpkin_orange_small', p[0], p[1], { scale: 1.15, rotY: srange(0, TAU) }));
  } catch (e) { console.warn('nature kk', e); }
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
      if (Math.hypot(x, z) < 14.2) continue;
      if (Math.abs(x) < 2.6 && z > 13) continue;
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
  windify(grassMat, 0.09);
  const gSpots = scatter(1900, 14.6, 58, (x, z) => !(Math.hypot(x - 8.8, z + 0.6) < 2.2) && !(Math.hypot(x, z + 16.2) < 5));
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
    windify(fm, 0.07);
    const spots = scatter(230, 14.6, 54);
    const inst = new THREE.InstancedMesh(plane, fm, spots.length);
    spots.forEach((s, i) => {
      const s1 = 0.32 + rnd() * 0.3; e.set(0, rnd() * Math.PI, 0); q.setFromEuler(e); v.set(s.x, 0.24 * s1, s.z); sc.set(s1, s1, s1);
      m4.compose(v, q, sc); inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; world.add(inst);
  });
}

/* ---------------------------------------------------------------- 언덕 지형과 원경 숲 */
const TERRAIN_HILLS = [];
/* v7.9: 렌더된 언덕 메시(구 타원체)의 정확한 윗면 높이 — 플레이어·펫·몬스터·드롭을 모두 여기에 붙인다 */
function groundY(x, z){
  let best = 0;
  for (let i = 0; i < TERRAIN_HILLS.length; i++) {
    const h = TERRAIN_HILLS[i];
    const dx = x - h.x, dz = z - h.z;
    if (dx * dx + dz * dz > h.rmax2) continue;
    const lx = dx * h.c - dz * h.s, lz = dx * h.s + dz * h.c;
    const q = (lx * lx) / (h.sx * h.sx) + (lz * lz) / (h.sz * h.sz);
    if (q < 1) { const y = h.y0 + h.sy * Math.sqrt(1 - q); if (y > best) best = y; }
  }
  return best;
}
function buildTerrain(){
  const hillGeo = new THREE.SphereGeometry(1, 16, 10);
  function hill(x, z, sx, sy, sz, color, rotY){
    // v7.9: 달빛 연못 분지·물가 반경에는 언덕을 절대 놓지 않는다 (물/플레이어를 삼키던 원인)
    const dpc = Math.hypot(x - POND.x, z - POND.z);
    if (dpc < Math.max(sx, sz) + POND.r + 3.2) return;
    const m = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }));
    m.position.set(x, -sy * 0.34, z); m.scale.set(sx, sy, sz); m.rotation.y = rotY || 0;
    world.add(m);
    const ry = rotY || 0, rm = Math.max(sx, sz);
    TERRAIN_HILLS.push({ x, z, sx, sy, sz, y0: -sy * 0.34, ry, c: Math.cos(-ry), s: Math.sin(-ry), rmax2: rm * rm });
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
let pollen = null, fireflies = null, smokeT = 0, butterflies = null, butterflyData = [], blossomPetals = null;
const CHIMNEYS = [[0.2, 7.2, -18.6], [-16.3, 6.6, -8.2], [16.6, 6.5, -9.2], [-14.6, 6.3, 9.2], [14.8, 6.3, 10.4]];
function buildFireflies(){
  try {
    const N = 110; const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3); const seeds = [];
    for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 4 + Math.random() * 24; seeds.push({ r, a, y: 0.6 + Math.random() * 3.2, ph: Math.random() * 6, w: 0.3 + Math.random() * 0.6 }); pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = seeds[i].y; pos[i * 3 + 2] = Math.sin(a) * r; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: TEX.spark, color: 0xffe58a, size: 0.4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    fireflies = new THREE.Points(geo, mat); fireflies.frustumCulled = false; fireflies.userData.seeds = seeds; scene.add(fireflies);
  } catch (e) {}
}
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
/* v7.5 생동감 레이어: 꽃잎·나비 · 연못 잔물결 링 */
const POND_RIPPLES = [];
function buildLivingExtras(){
  try {
    // (1) 꽃잎 (봄 분홍 꽃잎이 광장·숲·연못 위를 천천히 흩날림)
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const cx2 = c.getContext('2d');
    const gr = cx2.createRadialGradient(32, 30, 3, 32, 32, 30); gr.addColorStop(0, 'rgba(255,240,246,1)'); gr.addColorStop(0.55, 'rgba(255,200,220,0.95)'); gr.addColorStop(1, 'rgba(255,180,205,0)');
    cx2.fillStyle = gr; cx2.beginPath(); cx2.ellipse(32, 32, 26, 18, -0.5, 0, TAU); cx2.fill();
    const petalTex = new THREE.CanvasTexture(c); petalTex.encoding = THREE.sRGBEncoding;
    const PN = 80; const pgeo = new THREE.BufferGeometry(); const ppos = new Float32Array(PN * 3); const pseed = [];
    const anchors = [[0, 6, 9], [-6, 15, 8], [8, 12, 7], [-34, -28, 10], [-36, 32, 10], [2, 32, 9]];
    for (let i = 0; i < PN; i++) { const a = anchors[i % anchors.length]; pseed.push({ ax: a[0], az: a[1], r: a[2], y: 1 + Math.random() * 6, ph: Math.random() * 6, w: 0.35 + Math.random() * 0.5 }); ppos[i * 3] = a[0] + (Math.random() - 0.5) * a[2] * 1.6; ppos[i * 3 + 1] = pseed[i].y; ppos[i * 3 + 2] = a[1] + (Math.random() - 0.5) * a[2] * 1.6; }
    pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
    const pmat = new THREE.PointsMaterial({ map: petalTex, color: 0xffd2e2, size: 0.34, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true });
    blossomPetals = new THREE.Points(pgeo, pmat); blossomPetals.frustumCulled = false; blossomPetals.userData.seeds = pseed; scene.add(blossomPetals);

    // (2) 나비 (InstancedMesh 날개 2장 × 14마리 — 드로우콜 1)
    const BN = 14; const wingGeo = new THREE.PlaneGeometry(0.17, 0.13);
    const bmat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
    butterflies = new THREE.InstancedMesh(wingGeo, bmat, BN * 2); butterflies.frustumCulled = false;
    const cols = [0xfff2b0, 0xffc0d8, 0xbfe8ff, 0xffd45e, 0xd8ffb0, 0xffffff];
    const bAnchors = [[0, 5, 10], [-2, 10, 9], [-8, 12, 8], [8, 12, 8], [2, 30, 10], [-36, 32, 9], [-36, -28, 10], [34, -24, 9]];
    for (let i = 0; i < BN; i++) {
      const a = bAnchors[i % bAnchors.length];
      butterflyData.push({ ax: a[0], az: a[1], ar: a[2], y: 0.75 + Math.random() * 1.3, ph: Math.random() * 6, sp: 0.35 + Math.random() * 0.4, rad: 1.2 + Math.random() * 3.2, col: cols[i % cols.length] });
      butterflies.setColorAt(i * 2, new THREE.Color(cols[i % cols.length])); butterflies.setColorAt(i * 2 + 1, new THREE.Color(cols[i % cols.length]));
    }
    if (butterflies.instanceColor) butterflies.instanceColor.needsUpdate = true;
    scene.add(butterflies);

    // (3) 연못 잔물결 링 5개
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 28), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; const a = i * 1.37 + 0.4, r = 1.5 + (i * 1.7) % 5.2;
      ring.position.set(POND.x + Math.cos(a) * r, 0.078, POND.z + Math.sin(a) * r); scene.add(ring);
      POND_RIPPLES.push({ mesh: ring, per: 2.6 + i * 0.55, ph: i * 0.23 });
    }
  } catch (e) { console.warn('living extras', e); }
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

/* ---------------- v7.6 내 집 가구 (KayKit Furniture Bits, 집 등급별 해금) ---------------- */
let furnTierParts = [];
function buildFurnitureInterior(){
  furnTierParts = [];
  const G = interiorGroup;
  const tier0 = (GAME.house && GAME.house.tier) || 0;
  const add = (tier, name, x, z, opts) => {
    opts = opts || {};
    const g = catPlace(G, 'furn', name, x, z, opts);
    if (g) { g.visible = tier0 >= tier; furnTierParts.push({ tier, group: g }); }
    return g;
  };
  // tier 0 — 기본 (러그·테이블·화분·의자)
  add(0, 'rug_rectangle_a', 0.2, 0.1, { scale: 1.3, y: 0.02, noGround: true, noShadow: true });
  add(0, 'table_low', 0.2, 0.2, { scale: 0.55 });
  add(0, 'chair_a_wood', 1.5, 0.6, { scale: 0.6, rotY: -1.15 });
  add(0, 'armchair_pillows', -3.9, -1.7, { scale: 0.5, rotY: 1.15 });
  add(0, 'cactus_medium_a', -5.85, 3.4, { scale: 0.72 });
  add(0, 'cactus_small_a', 5.9, 4.6, { scale: 0.85 });
  // tier 1 — 아늑한 거실 (소파·스탠드 조명·액자)
  add(1, 'couch_pillows', -2.8, -4.5, { scale: 0.5, rotY: 0 });
  add(1, 'pillow_a', -2.8, -4.22, { scale: 0.5, y: 0.45, noGround: true });
  add(1, 'lamp_standing', -0.9, -4.4, { scale: 0.55 });
  add(1, 'pictureframe_large_a', 0.2, -5.3, { scale: 0.85, y: 2.55, noGround: true });
  // tier 2 — 서재 (장식 선반·수납장·책상)
  add(2, 'shelf_b_large_decorated', 5.95, -2.1, { scale: 0.6, rotY: -Math.PI / 2 });
  add(2, 'cabinet_small_decorated', 5.95, 2.5, { scale: 0.62, rotY: -Math.PI / 2 });
  add(2, 'table_small', 4.2, 3.0, { scale: 0.5 });
  add(2, 'book_set', 4.2, 3.0, { scale: 0.5, y: 0.44, noGround: true });
  // tier 3 — 저택 응접실 (앤티크 의자·테이블 램프·스탠딩 액자)
  add(3, 'armchair', 4.5, 1.0, { scale: 0.5, rotY: -2.35 });
  add(3, 'cactus_medium_a', -2.6, 4.4, { scale: 0.6 });
  add(3, 'lamp_table', 4.2, 2.62, { scale: 0.5, y: 0.44, noGround: true });
  add(3, 'pictureframe_standing_a', 2.2, -4.95, { scale: 0.6 });
}

/* ---------------------------------------------------------------- 이펙트 시스템 (v4: 3단 검기·스파크·충격파·포효 빔) */
const FX = { puffs: [], bursts: [], rings: [], slashes: [], orbs: [], beams: [], icons: [], after: [] };

function spawnPuff(x, y, z, opt){
  opt = opt || {};
  const n = opt.count || 1;
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: (opt.tex || TEX.dust), color: opt.color || 0xf6ead2, transparent: true, opacity: opt.opacity || 0.55, depthWrite: false });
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
  const mat = new THREE.PointsMaterial({ map: (opt.tex || TEX.spark), color: color || 0xfff0b0, size: opt.size || 0.26, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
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
function clearAllFX(){
  try {
    FX.puffs.forEach(p => { scene.remove(p.s); if (p.s.material) p.s.material.dispose(); }); FX.puffs.length = 0;
    FX.bursts.forEach(b => { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); }); FX.bursts.length = 0;
    FX.rings.forEach(r => { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }); FX.rings.length = 0;
    FX.slashes.forEach(sl => { scene.remove(sl.group); sl.meshes.forEach(o => { o.m.geometry.dispose(); o.m.material.dispose(); }); }); FX.slashes.length = 0;
    FX.beams.forEach(b => { scene.remove(b.m); scene.remove(b.gs); }); FX.beams.length = 0;
    FX.icons.forEach(ic => { scene.remove(ic.s); if (ic.s.material) ic.s.material.dispose(); }); FX.icons.length = 0;
    hitstop = 0; camPunch = 0;
  } catch (e) {}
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
  if (GAME.settings && GAME.settings.showDamage === false) return;
  const el = document.createElement('div');
  el.className = 'dmg' + (cls ? ' ' + cls : '');
  el.textContent = text;
  const p = project(x, y, z);
  // v7.4: 떠오르는 숫자·+코인 토스트가 우하단 스킬/공격 버튼을 덮지 않도록 안전 영역으로 밀어낸다
  let vx = p.x, vy = p.y; const W = window.innerWidth, H = window.innerHeight;
  if (vx > W - 212 && vy > H - 258) vx = W - 236;
  if (vy > H - 84) vy = H - 92;
  if (vy < 46) vy = 46;
  el.style.left = vx + 'px'; el.style.top = vy + 'px';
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
  for (let i = FX.after.length - 1; i >= 0; i--) {
    const a = FX.after[i]; a.life += dt; const k = a.life / a.dur;
    if (k >= 1) { scene.remove(a.s); if (a.s.material) a.s.material.dispose(); FX.after.splice(i, 1); continue; }
    a.s.material.opacity = a.op * (1 - k) * (1 - k * 0.4);
  }
}
function spawnAfterimages(dir){
  try {
    for (let i = 1; i <= 4; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x8fe6ff, transparent: true, opacity: 0.6 - i * 0.1, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.set(player.pos.x - (dir ? dir.x : 0) * i * 0.5, 0.95, player.pos.z - (dir ? dir.z : 0) * i * 0.5);
      sp.scale.set(1.0 - i * 0.08, 2.0 - i * 0.18, 1); scene.add(sp);
      FX.after.push({ s: sp, life: 0, dur: 0.36 + i * 0.04, op: sp.material.opacity });
    }
  } catch (e) {}
}

/* ---------------------------------------------------------------- 영웅 & 무기 (KayKit Adventurers, CC0) */
const HEROES = {
  knight: { file: 'knight', name: '로즈 나이트', short: '로즈 나이트', role: '공격형', speed: 1.0, scale: 0.725, icon: 'sword', color: '#d85a6a' },
  barbarian: { file: 'barbarian', name: '크림슨 버서커', short: '크림슨', role: '돌격형', speed: 1.05, scale: 0.745, icon: 'axe', color: '#c23a44' },
  mage: { file: 'mage', name: '스카이 메이지', short: '스카이', role: '균형형', speed: 1.0, scale: 0.735, icon: 'staff', color: '#3f8fe0' },
  rogue: { file: 'rogue', name: '바이올렛 로그', short: '바이올렛', role: '쾌속형', speed: 1.07, scale: 0.745, icon: 'dagger', color: '#8a5ad8' },
  rogue_hooded: { file: 'rogue_hooded', name: '에메랄드 레인저', short: '에메랄드', role: '민첩형', speed: 1.09, scale: 0.735, icon: 'dagger', color: '#2f9e6e' }
};
const WEAPONS = [
  { id: 'wood_stick', name: '나무 몽둥이', dmg: -4, speed: 1.0, price: 0, model: 'wood_stick', tier: 0 },
  { id: 'rusty_blade', name: '녹슨 고철 검', dmg: 4, speed: 1.02, price: 130, model: 'sword_1handed', tier: 1 },
  { id: 'sword_1handed', name: '기사 검', dmg: 9, speed: 1.0, price: 320, model: 'sword_1handed', tier: 1 },
  { id: 'dagger', name: '그림자 단검', dmg: 13, speed: 1.12, price: 560, model: 'dagger', tier: 2 },
  { id: 'axe_1handed', name: '전투 도끼', dmg: 15, speed: 1.0, price: 520, model: 'axe_1handed', tier: 2 },
  { id: 'sword_2handed', name: '대검', dmg: 19, speed: 0.97, price: 700, model: 'sword_2handed', tier: 2 },
  { id: 'staff', name: '달빛 지팡이', dmg: 22, speed: 1.02, price: 1100, model: 'staff', tier: 3 },
  { id: 'axe_2handed', name: '대도끼', dmg: 27, speed: 0.95, price: 1400, model: 'axe_2handed', tier: 3 },
  { id: 'legend_sword', name: '달빛 등불 검', dmg: 40, speed: 1.05, price: 0, model: 'sword_2handed', tier: 4 }
];
const WEAPON_BY_ID = {}; WEAPONS.forEach(w => WEAPON_BY_ID[w.id] = w);
const WEAPON_NONE = { id: 'none', name: '맨손', dmg: 0, speed: 1.0, price: 0, model: 'none', tier: -1 }; // v7.7: '없음' — 빈손(무기 모델 없음, 추가 피해 0)
WEAPON_BY_ID.none = WEAPON_NONE;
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

let CLIPS = {}, CLIP_DUR = {}, CLIPS_F = {}, CLIP_DUR_F = {}, heroRig = 'm';
let creatorCheerT = 0, creatorCheerKind = 0;
let CLIPS_CUR = {}, CLIP_DUR_CUR = {};
const CLIP_ALIAS = { Idle_Loop: 'Idle', Walk_Loop: 'Walking_A', Jog_Fwd_Loop: 'Walking_B', Sprint_Loop: 'Running_A', Jump_Start: 'Jump_Full_Short', Jump_Loop: 'Jump_Idle', Jump_Land: 'Jump_Land', Roll: 'Dodge_Forward', Sword_Regular_A: '1H_Melee_Attack_Slice_Diagonal', Sword_Regular_B: '1H_Melee_Attack_Chop', Sword_Regular_C: '2H_Melee_Attack_Chop', Hit_Knockback: 'Hit_A', Death01: 'Death_A', Taunt: 'Cheer', Interact: 'Interact' };
const F_CLIP_ALIAS = CLIP_ALIAS;
let heroRoot = null, heroModel = null, heroMixer = null, heroActions = {}, currentAction = null, currentAnimName = '';
let heroMats = [], currentTint = '#ffffff';
let swordHolder = null, swordMesh = null, swordGlow = null, heroBlob = null, heroWeaponKey = 'sword_1handed';
let SWORD_ROT = { x: 0, y: Math.PI, z: 0 }, SWORD_POS = { x: 0, y: 0.0333, z: 0 }; // v7.8 WEAPON_GRIP 표준(기본값) — 실제 적용은 weaponGripQuat/Pos
/* ============================================================
   v7.8 WEAPON_GRIP — 5영웅 × 전 무기 공통 '손잡이 그립' 교정 표준
   1) KayKit 원본 1H_Sword/2H_Sword 노드(handslot.r 자식)의 정규 변환 = T(0, 0.0333, 0) · Ry(π) 를 기준 자세로 삼는다.
   2) 여기에 Rx(tilt) 로 칼날을 몸 바깥(영웅 오른쪽 = 모델 −X) + 앞(+Z) 쪽으로 기울인다 — 팔·어깨·머리·곰모자와 절대 교차하지 않음.
   3) gripY = 각 GLB 정점 분포에서 측정한 '손잡이 중심'(로컬 Y). mesh.position.y -= gripY 로 손잡이 한가운데가 handslot.r 원점에 잡힌다.
      (sword_1h: 손잡이 −0.37~0.10 → −0.12 / sword_2h: −0.40~0.10 → −0.13 / axe_1h: −0.27~0.25 → 0.00 /
       axe_2h: −0.43~0.25 → −0.06 / dagger: −0.22~0.10 → −0.05 / staff: −0.90~0.25 → −0.15 / wood_stick: 0.00)
   ============================================================ */
const WEAPON_GRIP = {
  wood_stick:    { tilt: -72, gripY: 0.00,  out: 0.00, fwd: 0.02, roll: 0 },
  sword_1handed: { tilt: -75, gripY: -0.12, out: 0.15, fwd: 0.02, roll: 0 },
  sword_2handed: { tilt: -78, gripY: -0.13, out: 0.15, fwd: 0.03, roll: 0 },
  axe_1handed:   { tilt: -74, gripY: 0.00,  out: 0.15, fwd: 0.02, roll: 0 },
  axe_2handed:   { tilt: -78, gripY: -0.06, out: 0.16, fwd: 0.03, roll: 0 },
  dagger:        { tilt: -70, gripY: -0.05, out: 0.14, fwd: 0.04, roll: 0 },
  staff:         { tilt: -74, gripY: -0.15, out: 0.15, fwd: 0.02, roll: 0 }
};
const WEAPON_GRIP_DEFAULT = { tilt: -75, gripY: null, out: 0.15, fwd: 0.02, roll: 0 };
function weaponGripKey(){
  const id = GAME.gear.weapon || 'wood_stick';
  if (id === 'wood_stick') return 'wood_stick';
  const w = WEAPON_BY_ID[id] || {};
  const mk = w.model || id;
  if (WEAPON_GRIP[mk]) return mk;
  if (WEAPON_GRIP[id]) return id;
  return 'sword_1handed';
}
/* 표준 그립 쿼터니언 — KayKit handslot.r 기준 정착 Idle 자세에서 측정: 칼날 = (−0.24, 0.95, 0.20) (위·바깥 오른쪽·살짝 앞), 칼면 = 정면(+Z) */
const WEAPON_GRIP_QUAT = [-0.3583, 0.7222, 0.4928, 0.3274]; // 칼날 = (−0.51, 0.84, 0.18) 위·바깥 오른쪽 — 머리·모자·어깨와 완전히 분리
function weaponGripQuat(key){
  const g = WEAPON_GRIP[key] || WEAPON_GRIP_DEFAULT;
  const q = new THREE.Quaternion(WEAPON_GRIP_QUAT[0], WEAPON_GRIP_QUAT[1], WEAPON_GRIP_QUAT[2], WEAPON_GRIP_QUAT[3]);
  if (g.spin) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), g.spin * Math.PI / 180));
  for (const k in WEAPON_GRIP) { if (WEAPON_GRIP[k].tilt != null) WEAPON_GRIP[k].tilt = -75; }
  return q;
}
function weaponGripPos(key){ const g = WEAPON_GRIP[key] || WEAPON_GRIP_DEFAULT; return new THREE.Vector3(g.out || 0, 0.0333 + (g.fwd || 0), 0); }
function applyWeaponGripToMesh(sword, key){
  if (!sword) return null;
  const g = WEAPON_GRIP[key] || WEAPON_GRIP_DEFAULT;
  try {
    sword.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sword);
    const span = Math.max(0.01, box.max.y - box.min.y);
    const gripY = (g.gripY != null) ? g.gripY : (box.min.y + span * 0.22);
    sword.position.y -= gripY;
    sword.userData = sword.userData || {};
    sword.userData.v78grip = { key, gripY: +gripY.toFixed(3), minY: +box.min.y.toFixed(3), maxY: +box.max.y.toFixed(3), span: +span.toFixed(3), tilt: g.tilt };
    sword.traverse(o => { if (o.isMesh || o.isSkinnedMesh) o.userData.v78weaponPart = true; });
    return sword.userData.v78grip;
  } catch (e) { return null; }
}
/* v7.7: KayKit Adventures 5종에 '모델 자체 내장'된 손 장비(도끼·검·지팡이·단검·석궁·방패·책·머그·투척물) — 전부 숨긴다.
   handslot.r / handslot.l 자식 메시는 이름과 무관하게 모두 숨기고, 5종 전체 이름 목록도 함께 처리(방어적). */
const BUILTIN_HERO_GEAR_RE = /^(1H_Axe_Offhand|Barbarian_Round_Shield|1H_Axe|2H_Axe|Mug|1H_Sword_Offhand|Badge_Shield|Rectangle_Shield|Round_Shield|Spike_Shield|1H_Sword|2H_Sword|Spellbook|Spellbook_open|1H_Wand|2H_Staff|Knife_Offhand|1H_Crossbow|2H_Crossbow|Knife|Throwable)$/;
let builtinHiddenNames = [];
function hideBuiltinHeroGear(m){
  builtinHiddenNames = [];
  if (!m) return 0;
  const mark = (o) => { if (o && o.visible !== false) { o.visible = false; if (builtinHiddenNames.indexOf(o.name || '') < 0) builtinHiddenNames.push(o.name || ''); } };
  // 1) 손 슬롯(handslotr / handslotl) 아래의 원본 자식 전부 — 이 함수는 우리 장착 부품(addLookPart)을 붙이기 전에만 호출한다
  ['handslotr', 'handslot.r', 'handslotl', 'handslot.l'].forEach(n => { const slot = m.getObjectByName(n); if (slot) slot.children.slice().forEach(ch => { if (ch) mark(ch); }); });
  // 2) 이름 기반 — 손 슬롯 밖에 붙어 있는 경우까지 방어
  m.traverse(o => { if (o !== m && BUILTIN_HERO_GEAR_RE.test(o.name || '')) mark(o); });
  m.userData = m.userData || {}; m.userData.builtinGearHidden = builtinHiddenNames.length;
  return builtinHiddenNames.length;
}

function buildHeroClips(){
  const src = LIB.heroes.knight || LIB.heroes[Object.keys(LIB.heroes)[0]];
  CLIPS = {}; CLIP_DUR = {};
  if (src && src.animations) {
    const byName = {}; src.animations.forEach(c => byName[c.name] = c);
    Object.keys(CLIP_ALIAS).forEach(alias => {
      const srcName = CLIP_ALIAS[alias];
      const c = byName[srcName];
      if (c) { CLIPS[alias] = c; CLIP_DUR[alias] = c.duration; }
    });
  }
  // v7.6: KayKit Adventures 단일 리그 — 별도 여성 리그 없음
  CLIPS_F = CLIPS; CLIP_DUR_F = CLIP_DUR;
}
function playHero(name, opt){
  opt = opt || {};
  const next = heroActions[name];
  if (!next) return;
  const fade = opt.fade == null ? 0.14 : opt.fade;
  const ts = opt.ts == null ? 1 : opt.ts;
  if (currentAction === next && currentAction && opt.loop !== false && !opt.restart) { next.setEffectiveTimeScale(ts); return; }
  const prev = currentAction, prevName = currentAnimName;
  next.reset(); next.setEffectiveTimeScale(ts); next.setEffectiveWeight(1);
  if (opt.once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = !!opt.clamp; }
  else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
  // v7.5: 걷기↔달리기 전환 시 발 위상(phase) 일치
  try {
    const locoRe = /^(Walk_Loop|Sprint_Loop|Jog_Fwd_Loop)$/;
    if (prev && prev !== next && locoRe.test(name) && locoRe.test(prevName || '')) { const pd = prev.getClip().duration || 1, nd = next.getClip().duration || 1; next.time = ((prev.time || 0) % pd) / pd * nd; }
  } catch (e) {}
  next.play();
  if (prev && prev !== next) {
    if (fade > 0) prev.crossFadeTo(next, fade, false);
    else prev.stop();
  }
  currentAction = next; currentAnimName = name;
  try { if (heroMixer) heroMixer.update(0.016); } catch (e) {}
}
function creatorCheer(kind){
  creatorCheerT = 0.85; creatorCheerKind = kind | 0;
  const lines = ['좋았어!', '하앗!', '냥!', '회전!'];
  try { if (window.GameAudio && GameAudio.grito) GameAudio.grito(kind | 0); } catch (e) {}
  try { if (window.Animalese && Animalese.unlock) { Animalese.unlock(); if (Animalese.speak) Animalese.speak(lines[(kind | 0) % lines.length], 'hero', { step: 0.05 }); } } catch (e) {}
  try {
    const clip = (kind | 0) === 1 ? 'Jump_Start' : (kind | 0) === 2 ? 'Taunt' : (kind | 0) === 3 ? 'Sword_Regular_A' : 'Idle_Loop';
    if (heroActions && heroActions[clip]) playHero(clip, { once: true, fade: 0.08, ts: 1.25, restart: true });
  } catch (e) {}
  try {
    const sx = CREATOR_SPOT.x, sz = CREATOR_SPOT.z;
    spawnRing(sx, sz, { color: 0xffe08a, r0: 0.3, r1: 1.7, dur: 0.5, opacity: 0.85, y: 0.08 });
    spawnBurst(sx, 1.2, sz, 0xffe08a, { count: 14, speed: 2.2, up: 1.8, dur: 0.7, size: 0.2, grav: -0.4 });
    spawnBurst(sx + 0.5, 1.7, sz + 0.3, 0xffffff, { count: 8, speed: 1.4, up: 1.2, dur: 0.6, size: 0.16, grav: -0.2 });
  } catch (e) {}
}
function applyTint(hex, strength){
  currentTint = hex || '#ffffff';
  // v7.4: 실제로 보이는 색만 적용 — main/armor/clothes 계열은 진하게, 피부(Skin)·머리(Hair)는 각각 전용 색으로.
  const _st = strength == null ? 1 : strength;
  const noTone = (!hex || hex === '#cbb48f' || strength === 0);
  const c = new THREE.Color(hex || '#ffffff').convertSRGBToLinear();
  const skinHex = gearColor('skin', GAME.gear.skin);
  const hairHex = gearColor('hair', GAME.gear.hair);
  const sk = skinHex ? new THREE.Color(skinHex).convertSRGBToLinear() : null;
  const hr = hairHex ? new THREE.Color(hairHex).convertSRGBToLinear() : null;
  heroMats.forEach(m => {
    const nm = (typeof m.name === 'string') ? m.name : '';
    if (!m.userData) m.userData = {};
    if (!m.userData.v7base) m.userData.v7base = m.color.clone();
    if (/^skin$/i.test(nm)) { if (sk) m.color.copy(m.userData.v7base).lerp(sk, 0.72); else m.color.copy(m.userData.v7base); return; }
    if (/^hair$/i.test(nm)) { if (hr) m.color.copy(m.userData.v7base).lerp(hr, 0.78); else m.color.copy(m.userData.v7base); return; }
    if (/^(face|eye|eyes)$/i.test(nm)) return;
    if (noTone) { m.color.copy(m.userData.v7base); return; }
    if (/_texture$/i.test(nm) || !/^(skin|hair|face|eye|eyes)$/i.test(nm)) { m.color.copy(m.userData.v7base).lerp(c, Math.min(0.42, 0.26 * _st)); return; }
    const main = /^(armor|clothes|main|light|tunic)$/i.test(nm);
    const w = main ? Math.min(0.86, 0.6 * _st) : Math.min(0.4, 0.16 * _st);
    m.color.copy(m.userData.v7base).lerp(c, w);
  });
}
function heroHasMat(re){ return heroMats.some(m => m && re.test(m.name || '')); }
let lookParts = [], weaponFx = [], heroHairMesh = null, heroAuraMesh = null;
let adminCrownPart = null;
function heroDisplayName(){ return GAME.name || ((HEROES[player.heroKey] || HEROES.knight).name); }
function gearColor(list, id){ const arr = (V6L && V6L.CREATOR && V6L.CREATOR[list]) || []; const f = arr.find(x => x.id === id); return f ? f.color : null; }
function armorColorHex(){
  const g = GAME.gear || {};
  if (!g.armor || g.armor === 'ragged' || g.armor === 'orig') return '#ffffff';
  if (g.armor === 'steel') return '#ffffff';
  return gearColor('armor', g.armor) || (TINTS.find(t => t.id === g.armor) || {}).color || '#ffffff';
}
function heroModelScale(){
  const def = HEROES[player.heroKey] || HEROES.knight;
  const female = (GAME.gear.style || 'A') === 'B';
  const base = female ? (def.fScale || def.scale || 0.56) : (def.scale || 0.56);
  const sc = ((V6L && V6L.CREATOR.scales.find(s => s.id === (GAME.gear.scale || 'm'))) || { v: 1 }).v;
  return base * sc * ((GAME.admin && GAME.admin.active) ? 1.1 : 1);
}
function boneOf(name){
  if (!heroModel) return null;
  const map = {
    head: ['head', 'Head'],
    chest: ['chest', 'Chest', 'spine', 'Torso'],
    spine: ['spine', 'Chest', 'Torso'],
    'handslot.r': ['handslotr', 'handslot.r', 'hand_r', 'hand.r', 'wrist.r', 'Wrist.R', 'Fist.R', 'FistR', 'hand.R'],
    'handslot.l': ['handslotl', 'handslot.l', 'hand_l', 'hand.l', 'wrist.l', 'Wrist.L', 'Fist.L', 'FistL', 'hand.L']
  };
  const cands = map[name] || [name];
  for (const n of cands) { const b = heroModel.getObjectByName(n); if (b) return b; }
  return null;
}
function addLookPart(parent, obj){ if (!parent) return obj; obj.traverse && obj.traverse(o => { o.userData = o.userData || {}; o.userData.lookPart = true; }); parent.add(obj); lookParts.push({ parent, obj }); return obj; }
function removeLookParts(){
  lookParts.forEach(p => { try { p.parent.remove(p.obj); } catch (e) {} try { p.obj.traverse(o => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); } catch (e) {} });
  lookParts = []; weaponFx = [];
}
function lookMat(color, o){
  o = o || {};
  const col = new THREE.Color(color); col.convertSRGBToLinear();
  const em = new THREE.Color(o.emissive || 0x000000); em.convertSRGBToLinear();
  return new THREE.MeshStandardMaterial({ color: col, roughness: o.rough == null ? 0.62 : o.rough, metalness: o.metal == null ? 0.22 : o.metal, emissive: em, emissiveIntensity: o.ei || 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity });
}
function equipOn(slot){ return !GAME.equipped || GAME.equipped[slot] !== false; }
function currentHeadId(){
  // v7.6: KayKit Adventures 캐릭터는 투구·모자가 모델에 포함(베이크) — 별도 합성 모자 없음
  return 'none';
}
function makeWeaponMesh(){
  const id = GAME.gear.weapon || 'wood_stick';
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  if (id === 'wood_stick') {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 1.05, 7), lookMat(0x8a5a2e, { rough: 0.95, metal: 0 }));
    shaft.position.y = 0.5; shaft.castShadow = true; g.add(shaft);
    const knot = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), lookMat(0x6e4422, { rough: 0.95, metal: 0 }));
    knot.position.y = 1.02; knot.scale.set(1.15, 1.0, 1.0); knot.castShadow = true; g.add(knot);
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.25, 5), lookMat(0x5a3818, { rough: 1, metal: 0 }));
    chip.position.set(0.1, 0.88, 0.02); chip.rotation.z = -0.7; g.add(chip);
    g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    return g;
  }
  const wg = LIB.weapons[id] || LIB.weapons[WEAPON_BY_ID[id] && WEAPON_BY_ID[id].model] || LIB.weapons.sword_1handed;
  if (!wg) return null;
  const m = cloneModel(wg);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (o.material) o.material = o.material.clone(); } });
  if (id === 'rusty_blade') m.traverse(o => { if (o.isMesh && o.material) { o.material.color.setHex(0xa88a6a); o.material.roughness = 0.92; o.material.metalness = 0.35; } });
  if (id === 'legend_sword') m.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material.emissive = new THREE.Color(0xffe08a); o.material.emissiveIntensity = 0.55; } });
  return m;
}
function attachWeapon(m){
  swordHolder = null; swordMesh = null; swordGlow = null;
  const hand = m.getObjectByName('handslotr') || m.getObjectByName('handslot.r') || m.getObjectByName('hand_r') || m.getObjectByName('hand.r') || m.getObjectByName('wrist.r') || m.getObjectByName('FistR');
  if (!hand) return;
  if (!equipOn('weapon') || (GAME.gear.weapon === 'none')) return;
  const holder = new THREE.Group();
  const _gk = weaponGripKey();
  holder.quaternion.copy(weaponGripQuat(_gk));
  const _gp = weaponGripPos(_gk);
  holder.position.set(_gp.x, _gp.y, _gp.z);
  const sword = makeWeaponMesh();
  if (sword) { applyWeaponGripToMesh(sword, _gk); holder.add(sword); }
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe08a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.position.set(0, 0.78, 0); gl.scale.setScalar(1.1); holder.add(gl);
  holder.userData = holder.userData || {}; holder.userData.lookTag = 'weapon';
  addLookPart(hand, holder);
  swordHolder = holder; swordMesh = sword; swordGlow = gl;
  // +7~9 불꽃/번개 입자
  weaponFx = [];
  if (lv >= 7) {
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: lv >= 9 ? (i % 2 ? 0x9fe6ff : 0xff8a3a) : lv >= 8 ? 0x9fe6ff : 0xff7a2e, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(0.28); sp.position.y = 0.4 + i * 0.16; holder.add(sp);
      weaponFx.push({ sp, ph: i * 1.7 });
    }
  }
  updateWeaponGlow();
}
function updateWeaponGlow(){
  if (!swordGlow) return;
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  let col, opacity, sc;
  if (lv <= 0) { col = 0xffffff; opacity = 0.05; sc = 0.6; }
  else if (lv <= 3) { col = 0xcfe2ff; opacity = 0.26 + lv * 0.05; sc = 0.7 + lv * 0.1; }         // 은빛
  else if (lv <= 6) { col = 0xffcf5a; opacity = 0.42 + (lv - 3) * 0.06; sc = 0.95 + (lv - 3) * 0.14; } // 황금
  else { col = lv >= 9 ? 0xfff0c0 : lv >= 8 ? 0x8fe6ff : 0xff7a2e; opacity = 0.62 + (lv - 6) * 0.08; sc = 1.35 + (lv - 6) * 0.16; } // 불꽃/번개
  // v8.0: 3장 「고대 던전 대연회 결전」 보상 — 무기 빛 오라 (강화 0이어도 은은한 달빛 림)
  const storyGlow = !!(GAME.story && GAME.story.flags && GAME.story.flags.weaponGlow);
  if (storyGlow) { if (lv <= 0) { col = 0x9fe6ff; opacity = 0.36; sc = 1.0; } else { opacity = Math.max(opacity, 0.44); sc = Math.max(sc, 1.0); } }
  swordGlow.material.color.setHex(col);
  swordGlow.material.opacity = opacity;
  swordGlow.scale.setScalar(sc);
  if (swordMesh) swordMesh.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material.emissive.setHex((lv > 0 || storyGlow) ? col : 0x000000); o.material.emissiveIntensity = lv > 0 ? (lv <= 3 ? 0.16 + lv * 0.06 : lv <= 6 ? 0.36 + (lv - 3) * 0.07 : 0.6 + (lv - 6) * 0.1) : (storyGlow ? 0.34 : 0); } });
}
function buildShieldMesh(id){
  if (!id || id === 'none') return null;
  const g = new THREE.Group();
  if (id === 'wooden_lid') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.035, 12), lookMat(0x9a6a3a, { rough: 0.95, metal: 0.02 }));
    disc.rotation.x = Math.PI / 2; disc.castShadow = true; g.add(disc);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.045), lookMat(0x6b4424, { rough: 0.9, metal: 0.05 })); g.add(band);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.045), lookMat(0x4a2e14, { rough: 1, metal: 0 })); chip.position.set(0.11, 0.09, 0.01); g.add(chip);
  } else {
    const steel = id === 'steel_shield';
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.045, 14), steel ? lookMat(0xb8c4d8, { metal: 0.75, rough: 0.3 }) : lookMat(0x8a5a2e, { rough: 0.85, metal: 0.05 }));
    base.rotation.x = Math.PI / 2; base.castShadow = true; g.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 6, 18), steel ? lookMat(0xffd45e, { metal: 0.8, rough: 0.3 }) : lookMat(0x6b4424, { rough: 0.9 }));
    g.add(rim);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lookMat(steel ? 0xffe08a : 0x4a2e14, { metal: 0.7, rough: 0.3 })); boss.position.z = 0.03; g.add(boss);
  }
  g.position.set(0, 0.017, 0.15); g.rotation.set(0.12, 0.35, 0.18); g.scale.setScalar(1.12);
  g.userData.v78shield = true;
  return g;
}
function buildHeadMesh(id){
  if (!id || id === 'none') return null;
  const g = new THREE.Group();
  if (id === 'knight_helm') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 12), lookMat(0xc8d2e0, { metal: 0.8, rough: 0.28 })); helm.position.y = 0.1; helm.castShadow = true; g.add(helm);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 10), lookMat(0xb8c4d8, { metal: 0.8, rough: 0.28 })); top.position.y = 0.26; g.add(top);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.06), lookMat(0x1c2434, { metal: 0.2, rough: 0.6 })); slit.position.set(0, 0.09, 0.145); g.add(slit);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), lookMat(0xc0282e, { rough: 0.8, metal: 0.05 })); plume.position.set(0, 0.33, -0.04); plume.rotation.x = -0.3; g.add(plume);
  } else if (id === 'adventurer_hat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.035, 14), lookMat(0x7a5230, { rough: 0.9, metal: 0.02 })); brim.position.y = 0.06; g.add(brim);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.25, 12), lookMat(0x8a5f38, { rough: 0.9, metal: 0.02 })); cap.position.y = 0.2; cap.castShadow = true; g.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.175, 0.04, 12), lookMat(0xd9a520, { rough: 0.5, metal: 0.5 })); band.position.y = 0.085; g.add(band);
  } else if (id === 'wizard_hat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.03, 16), lookMat(0x3a2a7a, { rough: 0.8 })); brim.position.y = 0.06; g.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 14), lookMat(0x4a34a0, { rough: 0.8, emissive: 0x3a2a8a, ei: 0.35 })); cone.position.y = 0.32; cone.rotation.z = 0.08; cone.castShadow = true; g.add(cone);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), lookMat(0xffe08a, { emissive: 0xffc23a, ei: 0.9, metal: 0.4 })); star.position.set(0.02, 0.34, 0.2); g.add(star);
  } else if (id === 'golden_crown') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.09, 12, 1, true), lookMat(0xffd45e, { metal: 0.85, rough: 0.22, emissive: 0x6a4200, ei: 0.5 })); ring.position.y = 0.12; ring.material.side = THREE.DoubleSide; g.add(ring);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), lookMat(0xffe08a, { metal: 0.85, rough: 0.22, emissive: 0x6a4200, ei: 0.6 })); spike.position.set(Math.cos(a) * 0.135, 0.21, Math.sin(a) * 0.135); g.add(spike); }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), lookMat(0xff3d4d, { emissive: 0xff2030, ei: 0.8, metal: 0.2 })); gem.position.set(0, 0.13, 0.16); g.add(gem);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.2; gl.scale.setScalar(0.9); g.add(gl);
  } else if (id === 'santa_hat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.06, 14), lookMat(0xffffff, { rough: 0.9, metal: 0 })); brim.position.y = 0.07; g.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 12), lookMat(0xd8283a, { rough: 0.85, metal: 0 })); cone.position.y = 0.27; g.add(cone);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lookMat(0xffffff, { rough: 0.9, metal: 0 })); pom.position.set(0.06, 0.45, 0); g.add(pom);
  } else if (id === 'cat_ears') {
    [-1, 1].forEach(s => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), lookMat(0x3a2a22, { rough: 0.9, metal: 0 })); ear.position.set(s * 0.1, 0.24, 0); ear.rotation.z = -s * 0.25; g.add(ear); const inn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), lookMat(0xffb8c8, { rough: 0.9, metal: 0 })); inn.position.set(s * 0.098, 0.23, 0.02); inn.rotation.z = -s * 0.25; g.add(inn); });
  } else if (id === 'halo') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 22), lookMat(0xfff0a0, { emissive: 0xffd45e, ei: 1.2, metal: 0.5, rough: 0.2 })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.36; g.add(halo);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe89a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.36; gl.scale.setScalar(1.1); g.add(gl);
  } else if (id === 'glasses') {
    [-0.07, 0.07].forEach(x => { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14), lookMat(0x2a2420, { rough: 0.4, metal: 0.5 })); rim.position.set(x, 0.12, 0.155); g.add(rim); });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.014), lookMat(0x2a2420, { rough: 0.4, metal: 0.5 })); bridge.position.set(0, 0.12, 0.155); g.add(bridge);
  } else if (id === 'bandana') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.04, 8, 16), lookMat(0xc0282e, { rough: 0.9, metal: 0 })); band.rotation.x = Math.PI / 2; band.position.y = 0.12; g.add(band);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.02), lookMat(0xa02026, { rough: 0.9, metal: 0 })); tail.position.set(0.16, 0.06, -0.08); tail.rotation.z = -0.5; g.add(tail);
  }
  g.position.set(0, 0.04, 0);
  return g;
}
function buildCapeMesh(colorHex, itemId, royal){
  const col = colorHex && colorHex !== 'none' ? colorHex : (royal ? '#6a1ea8' : '#c0282e');
  const g = new THREE.Group();
  const mat = lookMat(col, { rough: 0.85, metal: 0.08, double: true });
  if (royal || itemId === 'royal_cape' || itemId === 'star_cape') { mat.emissive = new THREE.Color(col); mat.emissiveIntensity = 0.18; }
  const main = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95, 3, 4), mat);
  const pos = main.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, -0.12 * (0.5 - y) * (0.5 - y) * 2 - Math.abs(x) * 0.08); }
  pos.needsUpdate = true; main.geometry.computeVertexNormals();
  main.castShadow = true; main.position.set(0, -0.46, 0); g.add(main);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 16), lookMat(royal ? '#ffd45e' : '#f3deb0', { metal: 0.7, rough: 0.3, emissive: royal ? 0x6a4200 : 0, ei: royal ? 0.5 : 0 })); collar.rotation.x = Math.PI / 2; collar.position.set(0, -0.02, 0.02); g.add(collar);
  if (royal) { const trim = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.08), lookMat('#ffd45e', { metal: 0.8, rough: 0.25, emissive: 0x8a5a00, ei: 0.5, double: true })); trim.position.set(0, -0.92, -0.12); g.add(trim); }
  g.position.set(0, -0.02, -0.15);
  return g;
}
function buildExtraMesh(id){
  if (!id || id === 'none') return null;
  if (id === 'scarf') {
    const g = new THREE.Group();
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 16), lookMat(0xd8283a, { rough: 0.9, metal: 0.02 })); wrap.rotation.x = Math.PI / 2; g.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.04), lookMat(0xc0202e, { rough: 0.9, metal: 0.02 })); tail.position.set(0.12, -0.24, -0.14); tail.rotation.x = 0.2; g.add(tail);
    return g;
  }
  if (id === 'wings') {
    const g = new THREE.Group();
    const mat = lookMat(0xffffff, { rough: 0.65, metal: 0.05, double: true, transparent: true, opacity: 0.94, emissive: 0xbfe8ff, ei: 0.42 });
    // v7.5: 한쪽 날개 모양을 좌우 대칭(scale.x = ±1)으로 배치 — 양쪽 깃털 3겹이 뚜렷하게 펼쳐짐
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.quadraticCurveTo(0.52, 0.52, 0.9, 0.2); shape.quadraticCurveTo(0.64, 0.22, 0.54, -0.05); shape.quadraticCurveTo(0.42, 0.07, 0.32, -0.17); shape.quadraticCurveTo(0.19, -0.05, 0, -0.27); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 12);
    [-1, 1].forEach(s => {
      const m = new THREE.Mesh(geo, mat); m.scale.set(s * 1.15, 1.15, 1); m.position.set(s * 0.1, 0.18, -0.19); m.rotation.y = -s * 0.5; g.add(m);
      const m2 = new THREE.Mesh(geo, mat); m2.scale.set(s * 0.72, 0.72, 1); m2.position.set(s * 0.16, 0.05, -0.2); m2.rotation.y = -s * 0.5; g.add(m2);
    });
    return g;
  }
  return null;
}
function applyHeroLook(){
  if (!heroModel) return;
  removeLookParts();
  const s = heroModelScale();
  heroModel.scale.setScalar(s);
  heroModel.position.set(0, 0, 0);
  heroModel.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(heroModel);
  heroModel.position.y = -box.min.y;
  // v7.4: 색상 — 실제 적용되는 톤(의상 메인 색) + 피부/머리 전용 틴트
  const gArmor = GAME.gear.armor || 'ragged';
  const _isDefaultTint = (gArmor === 'ragged' || gArmor === 'orig');
  const toneHex = armorColorHex();
  if (GAME.admin && GAME.admin.active) applyTint('#ffe08a'); else applyTint(toneHex, _isDefaultTint ? 1.15 : 1);
  // v7.5: 투구·모자 착용 시 여성 모델의 헤어 재질이 뚫고 나오지 않게 숨김
  const headBone = boneOf('head');
  const hairCol = gearColor('hair', GAME.gear.hair) || '#6b4424';
  const headIdNow = currentHeadId();
  const _coversHair = ['knight_helm', 'adventurer_hat', 'wizard_hat', 'santa_hat', 'golden_crown'].indexOf(headIdNow) >= 0;
  heroMats.forEach(m => { if (m && /^hair$/i.test(m.name || '')) m.visible = !(heroRig === 'f' && _coversHair); });
  if (false && headBone && heroRig !== 'f' && (headIdNow === 'none' || headIdNow === 'auto')) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 7, 0, TAU, 0, Math.PI * 0.62), lookMat(hairCol, { rough: 0.95, metal: 0 }));
    hair.position.set(0, 0.135, -0.025); hair.rotation.x = -0.22; hair.scale.set(1.02, 0.95, 1.05);
    addLookPart(headBone, hair); heroHairMesh = hair;
  }
  // 무기
  attachWeapon(heroModel);
  // 방패(왼손)
  if (equipOn('shield') && GAME.gear.shield && GAME.gear.shield !== 'none') {
    const lh = boneOf('handslot.l') || boneOf('hand.l');
    const sh = buildShieldMesh(GAME.gear.shield);
    if (sh) { sh.userData = sh.userData || {}; sh.userData.lookTag = 'shield'; }
    if (lh && sh) addLookPart(lh, sh);
  }
  // v7.6: KayKit Adventures — 합성 모자·망토·날개 부품 비활성(모델 자체 장비가 통일감 있음)
  // 오라 (발밑)
  if (heroAuraMesh) { heroRoot.remove(heroAuraMesh); if (heroAuraMesh.material) heroAuraMesh.material.dispose(); const gsp = heroAuraMesh.userData.glow; if (gsp) { heroRoot.remove(gsp); if (gsp.material) gsp.material.dispose(); } heroAuraMesh = null; }
  const auraId = (GAME.admin && GAME.admin.active) ? 'gold' : (GAME.gear.aura || 'none');
  if (auraId !== 'none') {
    const col = auraId === 'gold' ? 0xffd45e : auraId === 'cyan' ? 0x7fe6ff : auraId === 'rose' ? 0xff8ab0 : 0xffffff;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.86, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; heroRoot.add(ring); heroAuraMesh = ring;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.y = 1.0; sp.scale.setScalar(2.2); heroRoot.add(sp); ring.userData.glow = sp; heroAuraMesh.userData.glow = sp;
  }
  const hn = $('#heroName'); if (hn) hn.textContent = heroDisplayName();
  try { if (heroMixer && !creatorOpen && !cutscene.active) heroMixer.update(0.016); } catch (e) {}
}
function updateWeaponFx(t){
  if (!swordHolder) return;
  for (let i = 0; i < weaponFx.length; i++) {
    const f = weaponFx[i]; const a = t * 4 + f.ph;
    f.sp.position.set(Math.cos(a) * 0.12, 0.5 + Math.sin(a * 1.4) * 0.3, Math.sin(a) * 0.12);
    f.sp.material.opacity = 0.55 + 0.4 * Math.sin(a * 2.2);
  }
  if (heroAuraMesh) { const k = 0.55 + 0.25 * Math.sin(t * 4); heroAuraMesh.material.opacity = k; heroAuraMesh.scale.setScalar(1 + 0.06 * Math.sin(t * 4)); if (heroAuraMesh.userData.glow) heroAuraMesh.userData.glow.material.opacity = 0.25 + 0.15 * Math.sin(t * 3); }
}
function setWeapon(id){
  if (!WEAPON_BY_ID[id]) return;
  heroWeaponKey = WEAPON_BY_ID[id].model || id; GAME.gear.weapon = id; GAME.equipped.weapon = true;
  applyHeroLook();
  saveGame();
}
function setHero(key){
  if (!HEROES[key] || !LIB.heroes[HEROES[key].file]) key = 'knight';
  const def = HEROES[key];
  const wantFemale = false; heroRig = 'm'; if (GAME.gear) GAME.gear.style = 'A';
  const src = wantFemale ? LIB.heroes[def.fFile] : LIB.heroes[def.file];
  CLIPS_CUR = wantFemale ? CLIPS_F : CLIPS;
  CLIP_DUR_CUR = wantFemale ? CLIP_DUR_F : CLIP_DUR;
  removeLookParts();
  if (heroModel) { heroRoot.remove(heroModel); heroModel.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { if (o.material) o.material.dispose(); } }); }
  const m = cloneModel(src);
  m.rotation.y = 0;
  m.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) {
        o.material = o.material.clone();
        o.material.roughness = wantFemale ? 0.78 : 0.72; o.material.metalness = wantFemale ? 0.06 : 0.04;
        o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; o.material.userData.v7base = o.material.color.clone();
        if (wantFemale) o.material.name = o.material.name || (Array.isArray(src.materials) ? '' : '');
      }
    }
  });
  // v7.7: KayKit Adventures 5종 내장 손 장비 전부 숨김 — 무기 '없음'이면 빈손, 고르면 우리 무기 1개만
  hideBuiltinHeroGear(m);
  heroModel = m; heroRoot.add(m);
  heroMixer = new THREE.AnimationMixer(m);
  try { heroMixer.addEventListener('finished', (ev) => { try { if (ev && ev.action === currentAction && (player.state === 'idle' || player.state === 'move') && !creatorOpen && !cutscene.active) playHero('Idle_Loop', { loop: true, fade: 0.1, restart: true }); } catch (e) {} }); } catch (e) {}
  heroActions = {};
  Object.keys(CLIPS_CUR).forEach(n => { if (CLIPS_CUR[n]) heroActions[n] = heroMixer.clipAction(CLIPS_CUR[n]); });
  currentAction = null; currentAnimName = '';
  heroMats = [];
  m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(mm => { if (mm && heroMats.indexOf(mm) < 0) heroMats.push(mm); }); } });
  player.heroKey = key; GAME.gear.hero = key;
  player.speedMul = def.speed;
  applyHeroLook();
  playHero('Idle_Loop', { loop: true, fade: 0 });
  try { if (heroMixer) { heroMixer.update(0.016); } } catch (e) {}
  const hn = $('#heroName'); if (hn) hn.textContent = heroDisplayName();
  document.querySelectorAll('.hcard').forEach(el => el.classList.toggle('on', el.dataset.hero === key));
  saveGame();
}

/* ---------------------------------------------------------------- 플레이어 *//* ---------------------------------------------------------------- 플레이어 */
/* v7.8: 2→5연격 해금 콤보 체인 — KayKit Adventures 실제 클립 사용
   1·2타는 기본, 3타(Lv.3/구매) 2H_Melee_Attack_Spin, 4타(Lv.5/구매) 1H_Melee_Attack_Jump_Chop, 5타(Lv.8/구매) 1H_Melee_Attack_Stab 피니셔 */
const COMBO = [
  { clip: '1H_Melee_Attack_Slice_Horizontal', dur: 0.27, hitAt: 0.08, dmg: 22, range: 3.2, arc: 2.35, knock: 3.4, color: 0xffd86a, sweep: 2.0, dir: 1, shake: 0.06, stop: 0.02, stage: 0, sfx: 0, name: '가로 베기' },
  { clip: '1H_Melee_Attack_Slice_Diagonal', dur: 0.30, hitAt: 0.09, dmg: 30, range: 3.45, arc: 2.55, knock: 4.8, color: 0xff9a2e, sweep: 2.3, dir: -1, shake: 0.09, stop: 0.03, stage: 1, sfx: 1, name: '대각 베기' },
  { clip: '2H_Melee_Attack_Spin', dur: 0.46, hitAt: 0.15, dmg: 46, range: 4.5, arc: 3.05, knock: 8.2, color: 0xff7a2e, sweep: 3.0, dir: 1, shake: 0.2, stop: 0.05, stage: 2, sfx: 2, unlock: 3, name: '회오리 일섬' },
  { clip: '1H_Melee_Attack_Jump_Chop', dur: 0.50, hitAt: 0.16, dmg: 64, range: 4.7, arc: 3.05, knock: 9.6, color: 0xffa23a, sweep: 3.0, dir: -1, shake: 0.26, stop: 0.06, stage: 3, sfx: 2, unlock: 5, name: '점프 쪼개기' },
  { clip: '1H_Melee_Attack_Stab', dur: 0.64, hitAt: 0.20, dmg: 92, range: 5.0, arc: 3.05, knock: 12.8, color: 0xff3040, sweep: 3.0, dir: 1, shake: 0.34, stop: 0.1, heavy: true, stage: 4, sfx: 3, unlock: 8, name: '심장 찌르기' }
];
const COMBO_UNLOCK_LEVEL = [0, 0, 3, 5, 8];
const COMBO_UNLOCK_KEY = ['', '', 'c3', 'c4', 'c5'];
const COMBO_UNLOCK_COIN = [0, 0, 300, 500, 800];
function isComboUnlocked(idx){
  if (idx <= 1) return true;
  if ((GAME.level || 1) >= (COMBO_UNLOCK_LEVEL[idx] || 99)) return true;
  return !!(GAME.comboUnlocked && GAME.comboUnlocked[COMBO_UNLOCK_KEY[idx]]);
}
function v78CheckComboUnlocks(){
  if (!GAME.comboUnlocked) GAME.comboUnlocked = { c3: false, c4: false, c5: false };
  [2, 3, 4].forEach(i => { const k = COMBO_UNLOCK_KEY[i]; if (!GAME.comboUnlocked[k] && (GAME.level || 1) >= COMBO_UNLOCK_LEVEL[i]) { GAME.comboUnlocked[k] = true; banner('🌀 새 콤보 기술 해금! ' + (i + 1) + '연격 「' + COMBO[i].name + '」', 'shiny'); try { Sfx.justStrike(); } catch (e) {} } });
  GAME.comboRank = comboRankInfo().rank;
  try { updateComboProgress(); } catch (e) {}
}
let camPunch = 0;
let slowMoT = 0;

const player = {
  pos: new THREE.Vector3(0, 0, 11.6), y: 0, vy: 0, facing: Math.PI,
  state: 'idle', stateT: 0, hp: 100, maxHp: 100, sp: 100, maxSp: 100,
  spDelay: 0, invuln: 0, rollCd: 0, attackIdx: 0, attackHit: false, comboQueued: false,
  comboCount: 0, comboTimer: 0, knock: new THREE.Vector3(), rollDir: new THREE.Vector3(), rollSpeed: 0,
  heroKey: 'knight', speedMul: 1, stepT: 0, jumpStage: '', moving: false, speed: 0,
  previewQueue: [], previewIdx: 0, previewT: 0, tauntCd: 0, justWindow: 0, critWindow: 0, rollQueued: false, jumpQueued: false, perfectT: 0, perfectCount: 0, bufferT: 0, regenAcc: 0
};

function faceDirInput(){
  const d = getMoveDir();
  if (d.lengthSq() > 0.01) { player.facing = Math.atan2(d.x, d.z); return true; }
  return false;
}
function clipTs(clipName, dur, k){ return Math.max(0.5, Math.min(4, (CLIP_DUR_CUR[clipName] || CLIP_DUR[clipName] || dur) / (dur * (k || 0.94)))); }
function startAttack(idx){
  const c = COMBO[idx];
  if (!faceDirInput()) {
    const t = nearestTarget(4.8, true);
    if (t) player.facing = Math.atan2(t.x - player.pos.x, t.z - player.pos.z);
  }
  player.state = 'attack'; player.stateT = 0; player.attackIdx = idx; player.attackHit = false; player.comboQueued = false; player.rollQueued = false; player.jumpQueued = false;
  playHero(c.clip, { once: true, fade: 0.05, ts: clipTs(c.clip, c.dur), restart: true });
}
function playerElement(){
  const w = GAME.gear.weapon || 'wood_stick';
  if ((GAME.buffs && GAME.buffs.rainbowT > 0) || w === 'legend_sword') return 'gold';
  if (w === 'staff') return 'lightning';
  if (setBonusActive().some(s => s.id === 'fire')) return 'fire';
  if (w === 'axe_1handed' || w === 'axe_2handed' || w === 'sword_2handed') return 'fire';
  if (w === 'dagger') return 'ice';
  if (w === 'sword_1handed' || w === 'rusty_blade') return 'gold';
  return '';
}
function doSlashHit(c){
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  const wDef = WEAPON_BY_ID[GAME.gear.weapon] || WEAPONS[0];
  const stage = c.stage || (c.heavy ? 2 : 0);
  spawnSlash({ range: c.range, arc: c.arc, color: c.color, sweep: c.sweep, dir: c.dir, dur: c.heavy ? 0.42 : 0.26, heavy: !!c.heavy, stage });
  Sfx.whoosh(c.sfx, GAME.gear.weapon);
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  let landed = 0, anyCrit = false;
  const hitAll = getEnemyList();
  const comboDmg = player.comboTimer > 0 ? (player.comboCount >= 20 ? 1.25 : player.comboCount >= 10 ? 1.14 : player.comboCount >= 5 ? 1.07 : 1) : 1;
  const bf = GAME.buffs || {};
  const buffMul = (bf.dmgT > 0 ? 1.2 : 1) * (bf.atkUpT > 0 ? 1.4 : 1) * (bf.blessT > 0 ? 1.1 : 1) * (1 + bonusValue('atk')) * (player.roarT > 0 ? 1.25 : 1) * (player.berserkT > 0 ? 1.25 : 1);
  const critChance = 0.16 + (bf.critT > 0 ? 0.2 : 0) + (bf.blessT > 0 ? 0.06 : 0) + (bf.critUpT > 0 ? 0.25 : 0);
  const elem = playerElement();
  for (const e of hitAll) {
    if (e.state === 'dead' || e.state === 'captured') continue;
    const ex = e.pos.x - player.pos.x, ez = e.pos.y - player.pos.z;
    const d = Math.hypot(ex, ez);
    if (d > c.range + e.radius) continue;
    const ang = Math.acos(clamp((ex * fx + ez * fz) / (d || 0.001), -1, 1));
    if (ang > c.arc * 0.5 + 0.25 && d > 1.15) continue;
    const forceCrit = (player.critWindow || 0) > 0;
    const crit = forceCrit || Math.random() < critChance;
    if (forceCrit) { player.critWindow = 0; Sfx.justStrike(); }
    if (crit) anyCrit = true;
    const dmgBase = c.dmg * (1 + lv * 0.14 + (wDef.dmg || 0) * 0.03) * comboDmg * buffMul;
    let dmg = Math.round(dmgBase * (crit ? 1.7 : 1) * rand(0.92, 1.08));
    if ((e.slowT || 0) > 0 && (e.defDownT || 0) > 0) dmg = Math.round(dmg * 1.15);
    if (player.stealthAtk) { dmg = Math.round(dmg * 2); player.stealthAtk = false; player.stealthT = 0; spawnDamage(e.pos.x, 2.1 + e.height * 0.8, e.pos.y, '암습 ×2!', 'crit'); }
    if (e.markT > 0) dmg = Math.round(dmg * 1.3);
    if (player.berserkT > 0 && player.hp < player.maxHp * 0.3) { const ls = Math.round(dmg * 0.1); player.hp = Math.min(player.maxHp, player.hp + ls); updateHpUI(); }
    const dir = { x: ex / (d || 1), z: ez / (d || 1) };
    e.takeHit(dmg, dir, c.knock * (crit ? 1.3 : 1) * (stage === 2 ? 1.15 : 1), crit);
    spawnDamage(e.pos.x, 1.45 + e.height * 0.85, e.pos.y, String(dmg), crit ? 'crit' : '');
    if (crit || stage >= 4 || c.heavy) { try { v80RimFlash(e, dir, crit); } catch (er) {} }
    spawnBurst(e.pos.x - dir.x * 0.35, 1.0 + e.height * 0.25, e.pos.y - dir.z * 0.35, crit ? 0xfff0a0 : c.color, { count: crit ? 30 : (stage === 2 ? 26 : 18), speed: crit ? 8.2 : 6.2, dir: { x: dir.x, z: dir.z }, size: crit ? 0.34 : 0.27 });
    spawnFan(e.pos.x, 1.05 + e.height * 0.25, e.pos.y, dir, crit ? 0xffe27a : c.color, crit ? 22 : (stage === 2 ? 20 : 12));
    if (elem) spawnElementVFX(elem, e.pos.x, 1.0 + e.height * 0.25, e.pos.y, crit || stage === 2);
    if (bf.fireSlashT > 0) { spawnElementVFX('fire', e.pos.x, 1.0 + e.height * 0.25, e.pos.y, crit || stage >= 2); }
    if (crit) spawnKenneySprite(VFX_TEX && (VFX_TEX.star_06 || VFX_TEX.star_01), e.pos.x, 1.15 + e.height * 0.55, e.pos.y, 1.5, 0xfff3b0, 0.28);
    spawnPuff(e.pos.x, 1.0, e.pos.y, { count: stage === 2 ? 3 : 2, size: 0.34, color: 0xfff0cc, opacity: 0.42, dur: 0.35, vy: 0.6 });
    spawnRing(e.pos.x, e.pos.y, { color: c.color, r0: 0.3, r1: crit ? 1.9 : 1.35, dur: 0.34, opacity: 0.78, y: 0.06 });
    if (crit) spawnRing(e.pos.x, e.pos.y, { color: 0xfff6d6, r0: 0.2, r1: 1.2, dur: 0.24, opacity: 0.9, y: 0.09 });
    landed++;
    player.comboCount = player.comboTimer > 0 ? player.comboCount + 1 : 1;
    player.comboTimer = 2.8; updateComboUI(true);
    if (Sfx.impact) Sfx.impact(crit, stage, Sfx.skinMaterial ? Sfx.skinMaterial(e.key) : 'flesh', player.comboCount, GAME.gear.weapon); else Sfx.hit(crit, stage, player.comboCount, GAME.gear.weapon);
    if (crit) Sfx.combo(player.comboCount);
    try { if (player.comboCount >= 5 && player.comboCount % 5 === 0) Sfx.annCombo && Sfx.annCombo(); } catch (e) {}
    addUlt(1.6);
    addExp(crit ? 7 : 4);
    onQuestKill(e);
  }
  if (landed) {
    shake = Math.max(shake, c.shake + (landed > 1 ? 0.05 : 0) + (anyCrit ? 0.07 : 0));
    // v8.0: 크리스프 마이크로 히트스톱 20~34ms (일반 20ms · 크리 26ms · 피니셔 34ms)
    const _fin = c.heavy || (c.stage || 0) >= 4;
    hitstop = Math.max(hitstop, (_fin ? 0.034 : anyCrit ? 0.026 : 0.02) + (landed > 1 ? 0.004 : 0));
    if (anyCrit) { camPunch = Math.max(camPunch, 0.65); triggerCritFlash(); }
    if (c.heavy) camPunch = Math.max(camPunch, 0.95);
    vibrate(anyCrit || c.heavy ? 35 : 18);
  } else shake = Math.max(shake, c.shake * 0.45);
  if (c.heavy) {
    const sx = player.pos.x + fx * 1.7, sz = player.pos.z + fz * 1.7;
    spawnRing(sx, sz, { color: 0xff7a48, r0: 0.6, r1: 4.6, dur: 0.52, opacity: 0.92 });
    spawnRing(sx, sz, { color: 0xffe0a0, r0: 0.4, r1: 3.4, dur: 0.38, opacity: 0.8, y: 0.1 });
    spawnRing(sx, sz, { color: 0xffffff, r0: 0.3, r1: 2.2, dur: 0.26, opacity: 0.85, y: 0.13 });
    // v7.4: 3타 피니셔 강화 — 더 무거운 히트스톱·크리티컬 링·골드 충격파·미세 슬로우
    spawnRing(sx, sz, { color: 0xfff0c0, r0: 0.5, r1: 5.4, dur: 0.6, opacity: 0.95, y: 0.08 });
    spawnRing(sx, sz, { color: 0xffd45e, r0: 0.2, r1: 3.9, dur: 0.34, opacity: 0.9, y: 0.15 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spawnPuff(sx + Math.cos(a) * 1.4, 0.18, sz + Math.sin(a) * 1.4, { count: 1, size: 0.5, color: 0xffe6c8, opacity: 0.42, dur: 0.6, grow: 3.0, vy: 0.9 }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; spawnBurst(sx + Math.cos(a) * 0.7, 0.9, sz + Math.sin(a) * 0.7, 0xffdc8a, { count: 4, speed: 4.4, up: 2.4, dur: 0.42, size: 0.28, grav: 6 }); }
    shake = Math.max(shake, landed ? 0.36 : 0.28);
    if (landed) { hitstop = Math.max(hitstop, 0.07); camPunch = Math.max(camPunch, 1.2); slowMoT = Math.max(slowMoT, 0.09); vibrate([22, 26, 30]); }
  }
  hitEventProps(c);
  try { v78HitVFX(c, landed, anyCrit, elem); } catch (e) {}
}

function triggerPerfectDodge(fromPos){
  if ((player.justWindow || 0) <= 0 && player.state !== 'roll') { /* 외부 호출(테스트) 허용 */ }
  player.justWindow = 0; player.critWindow = 2.6; player.perfectT = 0.45;
  slowMoT = Math.max(slowMoT, 0.35);
  player.perfectCount = (player.perfectCount || 0) + 1;
  player.perfectLast = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  spawnAfterimages(player.rollDir);
  spawnDamage(player.pos.x, 2.15, player.pos.z, '저스트 회피!', 'dodge');
  banner('✨ 저스트 회피! 슬로우 + 확정 CRIT!', 'shiny');
  try { Sfx.perfectDodge(); Sfx.parry && Sfx.parry(); } catch (e) {}
  vibrate([12, 20, 12]);
  spawnRing(player.pos.x, player.pos.z, { color: 0x8fe6ff, r0: 0.4, r1: 2.9, dur: 0.5, opacity: 0.95 });
  spawnRing(player.pos.x, player.pos.z, { color: 0xffffff, r0: 0.25, r1: 1.7, dur: 0.3, opacity: 0.9, y: 0.1 });
  spawnBurst(player.pos.x, 1.2, player.pos.z, 0x8fe6ff, { count: 24, speed: 3.8, up: 2.4 });
  addUlt(10);
  if (eggCarry.active) {
    eggCarry.boostT = Math.max(eggCarry.boostT || 0, 2.2); eggCarry.parries = (eggCarry.parries || 0) + 1;
    const ch = eggCarry.chaser;
    if (ch) { ch.enraged = 0; if (!ch.boss) { ch.state = 'stunned'; ch.stunned = true; ch.stunT = 2.0; ch.hitDone = false; if (ch.hideTele) ch.hideTele(); } if (ch.say) ch.say('큭… 알을 지켰다고?!', 2.0); }
    spawnDamage(player.pos.x, 2.5, player.pos.z, '패리 성공!', 'dodge');
    toast('💨 알 도망치기 패리! 질주 부스트 + 추격자 경직!');
  }
  return true;
}
player.hurt = function(amount, fromPos2){
  if (GAME.admin && GAME.admin.active && GAME.admin.invincible) { spawnDamage(player.pos.x, 2.0, player.pos.z, '무적!', 'dodge'); return; }
  if (player.invuln > 0 || player.state === 'down' || inHouse) return;
  if (player.state === 'roll') {
    if ((player.justWindow || 0) > 0) { triggerPerfectDodge(fromPos2); return; }
    if (player.stateT > 0.05 && player.stateT < 0.4) { spawnDamage(player.pos.x, 2.0, player.pos.z, '회피!', 'dodge'); return; }
  }
  const shieldCut = equipOn('shield') ? (GAME.gear.shield === 'steel_shield' ? 0.16 : GAME.gear.shield === 'wood_shield' ? 0.08 : 0) : 0;
  const stance = (player.shieldT || 0) > 0;
  let dmg = Math.max(1, Math.round(amount * (1 - shieldCut) * (1 - bonusValue('def')) * (stance ? 0.4 : 1) * (player.berserkT > 0 ? 1.2 : 1)));
  if (stance) {
    spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 2.2, dur: 0.35, opacity: 0.95 });
    spawnDamage(player.pos.x, 2.15, player.pos.z, '반사!', 'dodge');
    const rf = skillEnemies(5.0, null, false)[0];
    if (rf) { const rd = Math.max(4, Math.round(amount * 0.4)); rf.takeHit(rd, { x: rf.pos.x - player.pos.x, z: rf.pos.y - player.pos.z }, 1.5, false); spawnDamage(rf.pos.x, 1.5 + rf.height * 0.8, rf.pos.y, String(rd), ''); }
    try { Sfx.impact(false, 1, 'armor'); } catch (e) {}
  }
  if ((player.stealthT || 0) > 0) { player.stealthT = 0; player.stealthAtk = false; }
  player.hp = Math.max(0, player.hp - dmg);
  player.state = 'hit'; player.stateT = 0;
  const dx = player.pos.x - fromPos2.x, dz = player.pos.z - fromPos2.y;
  const dl = Math.hypot(dx, dz) || 1;
  player.knock.set(dx / dl * 5.2, 0, dz / dl * 5.2);
  playHero('Hit_Knockback', { once: true, ts: 2.0, fade: 0.04, restart: true });
  spawnDamage(player.pos.x, 1.95, player.pos.z, '-' + dmg, 'hurt');
  spawnBurst(player.pos.x, 1.1, player.pos.z, 0xff7a5a, { count: 12, speed: 4.2 });
  hurtVignette(); shake = Math.max(shake, 0.2); hitstop = Math.max(hitstop, 0.035);
  Sfx.hurt(); vibrate(28); updateHpUI();
  if (player.hp <= 0) downPlayer();
};

function downPlayer(){
  player.state = 'down'; player.stateT = 0;
  const lost = Math.floor((GAME.coins || 0) * 0.1); if (lost > 0) GAME.coins -= lost; GAME._lostGold = lost;
  playHero('Death01', { once: true, ts: 1.0, fade: 0.08, clamp: true, restart: true });
  const dv = $('#defeatVeil span'); if (dv) dv.textContent = '쓰러졌어! 골드 ' + lost + '개 흘림 — 보물 쿡 주방 앞에서 부활!';
  $('#defeatVeil').classList.add('on'); Sfx.defeat(); try { Sfx.koCall && Sfx.koCall(); } catch (e) {} vibrate([40, 30, 80]); updateHUD(); saveGame();
}
function respawnPlayer(){
  player.hp = player.maxHp; player.sp = player.maxSp;
  player.pos.set(-20.2, 0, 0.8); player.y = 0; player.vy = 0; player.knock.set(0, 0, 0);
  if (GAME._lostGold) { toast('💛 골드 ' + GAME._lostGold + '개를 흘렸어요… 주방 앞에서 다시 일어났다!'); GAME._lostGold = 0; }
  player.facing = Math.PI; player.state = 'idle'; player.stateT = 0; player.invuln = 1.8;
  player.comboCount = 0; player.comboTimer = 0; updateComboUI();
  $('#defeatVeil').classList.remove('on');
  playHero('Idle_Loop', { loop: true, fade: 0.2, restart: true });
  spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.4, r1: 2.8, dur: 0.7, opacity: 0.95 });
  spawnBurst(player.pos.x, 0.8, player.pos.z, 0xffe9a8, { count: 26, speed: 3.4, up: 2.4 });
  Sfx.respawn(); try { Sfx.voice && Sfx.voice('cheer', { vol: 0.9 }); } catch (e) {} updateHpUI();
}

/* ---------------------------------------------------------------- 게임 진행 상태 · 저장 */
const SAVE_KEY = 'treasure-cook-v16-save';
const OLD_SAVE_KEY = 'treasure-cook-v15-save';
const OLD_SAVE_KEY2 = 'treasure-cook-v13-save';
const OLD_SAVE_KEY3 = 'treasure-cook-v12-save';
const CUTSCENE_VER = 12;
const GAME = {
  saveVersion: 16, started: false, creatorDone: false, haptics: true, dishes: 0,
  coins: 120, berries: 3, orbs: 5, stones: 2, level: 1, exp: 0, expNext: 40,
  name: '',
  creator: { style: 'A', armor: 'ragged', capeColor: 'none', skin: 'fair', hair: 'brown', head: 'auto', extra: 'none', scale: 'm', aura: 'none' },
  captured: [], petId: null, party: [], workers: [], petBond: {},
  gear: { hero: 'knight', weapon: 'none', tint: 'ragged', armor: 'ragged', shield: 'none', hat: 'auto', head: 'auto', cape: 'none', capeColor: 'none', extra: 'none', skin: 'fair', hair: 'brown', scale: 'm', aura: 'none', style: 'A' },
  equipped: { weapon: true, shield: true, hat: true, cape: false },
  upgrades: { weapon: 0 },
  scrolls: { normal: 1, bless: 0, curse: 0, protect: 0 },
  items: { potion: 1, snack: 0, charm: 0, greatOrb: 0, petSnack: 2 },
  loot: { jelly: 0, fang: 0, shard: 0, scale: 0 },
  seeds: { carrot: 3, strawberry: 1, goldenPumpkin: 0, moonflower: 0, moonHerb: 0 },
  crops: { carrot: 0, strawberry: 0, goldenPumpkin: 0, moonflower: 0, moonHerb: 0, goldenKoi: 0, moonEel: 0 },
  farm: [0, 1, 2, 3, 4, 5].map(() => ({ crop: null, grow: 0, watered: false, notified: false })),
  house: { tier: 0 }, decorOwned: {}, decorPlaced: {},
  buffs: { dmgT: 0, charmT: 0, spdT: 0, goldT: 0, critT: 0, blessT: 0, rainbowT: 0, wishDay: '' },
  owned: { wood_stick: true, knight: true, wooden_lid: true, none: true },
  quests: { active: null, prog: 0, done: [] },
  missionIdx: 0, missionProg: 0,
  bestBarrel: 0, bestLantern: 0, shinyCaught: 0, nextId: 1, defenseCleared: 0,
  dayKey: '', dailyDeal: 0, tutorialDone: false, started: false, shopTx: 0,
  story: { chapter: 0, prog: {}, fragments: 0, flags: { onionRecipe: false, thiefCatches: 0, thiefReformed: false, legendUnlocked: false, dragonFriend: false, lanternRestored: false, weaponGlow: false }, cutsceneSeen: false, cutsceneVer: 0 },
  forgeBonus: 0, roomsSeen: {},
  eggs: [], fishCaught: {}, ultGauge: 0,
  seasonId: 'spring', pass: { seasonId: 'spring', prog: {}, claimed: [] },
  admin: { active: false, invincible: false, fly: false, speed: 1, unlocked: false },
  mult: { drop: 1, shiny: 1, speed: 1 }, photo: false, dayCount: 0, _verTaps: 0,
  mode: 'story', gfx: 'mid', skillCd: [0, 0, 0, 0], eggRun: { banked: 0 },
  comboUnlocked: { c3: false, c4: false, c5: false }, comboRank: 0, v78Kills: 0,
  dailyOrder: { day: '', burgers: 0, skels: 0, claimed: false },
  gacha: { pulls: 0, pityRare: 0, pityLegend: 0, best: 0 },
  rescued: [], weather: { id: 'clear', t: 0 }, bestStyle: 0, chefStamps: 0,
  feast: { gauge: 0, bursts: 0, day: '' }, dishBag: { golden: 0, spicy: 0, moon: 0 }, petElem: { fire: 0, moon: 0, gold: 0 }, petHunger: {}, petNames: {}, mapFrags: [0, 0, 0, 0], mapDug: false, maxCombo: 0, lastDish: '', petEvo: {},
  settings: { bgm: 62, sfx: 95, voice: 95, muted: false, joyMode: 'floating', btnAlpha: 'mid', camSens: 100, showDamage: true, autoLoot: false, guideArrow: true, questTrack: true, vibe: true }
};
function saveGame(){
  try {
    GAME.saveVersion = 16;
    const payload = {}; Object.keys(GAME).forEach(k => { if (k !== 'started') payload[k] = GAME[k]; });
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (e) {}
}
function mergeSave(d){
  if (!d) return;
  Object.keys(d).forEach(k => {
    if (!(k in GAME)) return;
    if (k === 'started') return; // v7.3: 새로고침 시 '시작됨' 상태가 남아 시작 화면에서 멈추던 버그 제거
    const dv = d[k], gv = GAME[k];
    if (dv && typeof dv === 'object' && !Array.isArray(dv) && gv && typeof gv === 'object' && !Array.isArray(gv)) Object.assign(gv, dv);
    else GAME[k] = dv;
  });
}
function loadGame(){
  try {
    // v7.4: 새 세이브 키 mongeul-v10-save 전용. 이전 키(v8/v7/v6/v5)의 creatorDone·cutsceneSeen·started 등은 절대 자동 이관하지 않는다.
    let raw = localStorage.getItem(SAVE_KEY);
    // v8.0: v15 세이브는 스키마가 호환(추가 전용)이므로 조용히 이관하고 구 키를 정리한다
    if (!raw) { try { const old = localStorage.getItem('treasure-cook-v15-save'); if (old) { raw = old; localStorage.setItem(SAVE_KEY, old); localStorage.removeItem('treasure-cook-v15-save'); } } catch (e) {} }
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (d.started) delete d.started;
        mergeSave(d);
        if ((GAME.settings.sfx || 0) === 85 && (GAME.settings.voice || 0) === 80) { GAME.settings.sfx = 95; GAME.settings.voice = 95; }
      }
    }
    const today = new Date().toISOString().slice(0, 10);
    if (GAME.dayKey !== today) { GAME.dayKey = today; GAME.dailyDeal = (today.charCodeAt(9) + today.charCodeAt(8) * 3) % 6; }
    if (!GAME.scrolls) GAME.scrolls = { normal: 0, bless: 0, curse: 0, protect: 0 };
    if (!GAME.party) GAME.party = [];
    if (!GAME.party.length && GAME.petId && GAME.captured.some(c => c.id === GAME.petId)) GAME.party = [GAME.petId];
    if (!GAME.story) GAME.story = { chapter: 0, prog: {}, fragments: 0, flags: {} };
    if (!GAME.story.prog) GAME.story.prog = {};
    if (!GAME.story.flags) GAME.story.flags = { onionRecipe: false, thiefCatches: 0, thiefReformed: false, legendUnlocked: false, dragonFriend: false, lanternRestored: false, weaponGlow: false };
    if (GAME.story.flags.weaponGlow == null) GAME.story.flags.weaponGlow = false;
    if (!GAME.crops) GAME.crops = {}; ['carrot', 'strawberry', 'goldenPumpkin', 'moonflower', 'moonHerb', 'goldenKoi', 'moonEel'].forEach(k => { if (GAME.crops[k] == null) GAME.crops[k] = 0; });
    if (!GAME.seeds) GAME.seeds = {}; ['carrot', 'strawberry', 'goldenPumpkin', 'moonflower', 'moonHerb'].forEach(k => { if (GAME.seeds[k] == null) GAME.seeds[k] = 0; });
    if (!GAME.eggs) GAME.eggs = [];
    if (!GAME.mode) GAME.mode = 'story';
    if (!GAME.gfx) GAME.gfx = detectGfx();
    if (!GAME.skillCd) GAME.skillCd = [0, 0, 0, 0];
    if (!GAME.eggRun) GAME.eggRun = { banked: 0 };
    if (!GAME.comboUnlocked) GAME.comboUnlocked = { c3: false, c4: false, c5: false };
    if (!GAME.dailyOrder) GAME.dailyOrder = { day: '', burgers: 0, skels: 0, claimed: false };
    if (!GAME.gacha) GAME.gacha = { pulls: 0, pityRare: 0, pityLegend: 0, best: 0 };
    if (!GAME.rescued) GAME.rescued = [];
    if (!GAME.weather) GAME.weather = { id: 'clear', t: 0 };
    if (GAME.bestStyle == null) GAME.bestStyle = 0;
    if (GAME.chefStamps == null) GAME.chefStamps = 0;
    if (GAME.v78Kills == null) GAME.v78Kills = 0;
    if (!GAME.feast) GAME.feast = { gauge: 0, bursts: 0, day: '' };
    if (!GAME.dishBag) GAME.dishBag = { golden: 0, spicy: 0, moon: 0 };
    if (!GAME.petElem) GAME.petElem = { fire: 0, moon: 0, gold: 0 };
    if (!GAME.petHunger) GAME.petHunger = {};
    if (!GAME.petNames) GAME.petNames = {};
    if (!GAME.petEvo) GAME.petEvo = {};
    if (!Array.isArray(GAME.mapFrags) || GAME.mapFrags.length !== 4) GAME.mapFrags = [0, 0, 0, 0];
    if (GAME.mapDug == null) GAME.mapDug = false;
    if (GAME.maxCombo == null) GAME.maxCombo = 0;
    if (GAME.lastDish == null) GAME.lastDish = '';
    if (GAME.story && GAME.story.cutsceneSeen == null) GAME.story.cutsceneSeen = false;
    if (!GAME.fishCaught) GAME.fishCaught = {};
    if (!GAME.decorOwned) GAME.decorOwned = {};
    if (!GAME.decorPlaced) GAME.decorPlaced = {};
    if (GAME.forgeBonus == null) GAME.forgeBonus = 0;
    if (!GAME.roomsSeen) GAME.roomsSeen = {};
    const _ds = { bgm: 62, sfx: 95, voice: 95, muted: false, joyMode: 'floating', btnAlpha: 'mid', camSens: 100, showDamage: true, autoLoot: false, guideArrow: true, questTrack: true, vibe: true };
    if (!GAME.settings || typeof GAME.settings !== 'object') GAME.settings = Object.assign({}, _ds);
    Object.keys(_ds).forEach(k => { if (GAME.settings[k] == null) GAME.settings[k] = _ds[k]; });
    GAME.settings.bgm = clamp(Math.round(+GAME.settings.bgm || 0), 0, 100); GAME.settings.sfx = clamp(Math.round(+GAME.settings.sfx || 0), 0, 100); GAME.settings.voice = clamp(Math.round(+GAME.settings.voice || 0), 0, 100);
    if (GAME.settings.joyMode !== 'fixed') GAME.settings.joyMode = 'floating';
    if (['low', 'mid', 'high'].indexOf(GAME.settings.btnAlpha) < 0) GAME.settings.btnAlpha = 'mid';
    GAME.settings.camSens = clamp(Math.round(+GAME.settings.camSens || 100), 50, 200);
    if (GAME.haptics == null) GAME.haptics = true;
    GAME.creatorDone = !!GAME.creatorDone;
    GAME.started = false;
    (GAME.captured || []).forEach(c => { if (c.giant == null) c.giant = ['dragon', 'giant', 'yeti', 'yeti_king', 'dragon_lord', 'mushroom_king', 'ghost_king'].indexOf(c.key) >= 0; });
  } catch (e) {}
}
function resetSave(){
  try { [SAVE_KEY, 'treasure-cook-v15-save', 'treasure-cook-v14-save', 'treasure-cook-v13-save', 'treasure-cook-v12-save', 'mongeul-v10-save', 'mongeul-v8-save', 'mongeul-v7-save', 'mongeul-v6-save', 'mongeul-v5-save'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
  try { location.reload(); } catch (e) {}
}
/* ---------------------------------------------------------------- v7.5 옵션 · QoL 설정 */
function savePayload(){ const p = {}; Object.keys(GAME).forEach(k => { if (k !== 'started') p[k] = GAME[k]; }); return p; }
function applyAudioSettings(){
  const s = GAME.settings || {};
  try { if (window.GameAudio) { GameAudio.setVolumes({ bgm: (s.bgm == null ? 70 : s.bgm) / 100, sfx: (s.sfx == null ? 85 : s.sfx) / 100 }); GameAudio.setMuted(!!s.muted); } } catch (e) {}
  try { if (window.Animalese) { if (Animalese.setVolume) Animalese.setVolume((s.voice == null ? 80 : s.voice) / 100); if (Animalese.setMuted) Animalese.setMuted(!!s.muted); } } catch (e) {}
}
function applyScreenSettings(){
  const s = GAME.settings || {};
  try { document.body.dataset.btnAlpha = s.btnAlpha || 'mid'; document.body.classList.toggle('no-quest-track', s.questTrack === false); } catch (e) {}
}
function applyAllSettings(){ applyAudioSettings(); applyScreenSettings(); }
function setSetting(key, val){
  if (!GAME.settings) GAME.settings = {};
  const s = GAME.settings;
  if (key === 'haptics') { GAME.haptics = !!val; }
  else if (key === 'vibe') s.vibe = !!val;
  else if (key === 'muted') s.muted = !!val;
  else if (key === 'joyMode') s.joyMode = val === 'fixed' ? 'fixed' : 'floating';
  else if (key === 'btnAlpha') s.btnAlpha = ['low', 'mid', 'high'].indexOf(val) >= 0 ? val : 'mid';
  else if (key === 'camSens') s.camSens = clamp(Math.round(+val || 100), 50, 200);
  else if (key === 'bgm' || key === 'sfx' || key === 'voice') s[key] = clamp(Math.round(+val || 0), 0, 100);
  else if (typeof s[key] === 'boolean') s[key] = !!val;
  applyAllSettings(); saveGame(); return key === 'haptics' ? GAME.haptics : s[key];
}
function settingsSnapshot(){
  const s = GAME.settings || {};
  return { bgm: s.bgm, sfx: s.sfx, voice: s.voice, muted: !!s.muted, haptics: GAME.haptics !== false, vibe: s.vibe !== false, joyMode: s.joyMode, btnAlpha: s.btnAlpha, camSens: s.camSens, showDamage: s.showDamage !== false, autoLoot: !!s.autoLoot, guideArrow: s.guideArrow !== false, questTrack: s.questTrack !== false, btnAlphaAttr: document.body.dataset.btnAlpha || '', questHidden: document.body.classList.contains('no-quest-track'), audio: Sfx.status(), speech: window.Animalese && window.Animalese.status ? window.Animalese.status() : null };
}
function backupString(){ return JSON.stringify({ app: 'treasure-cook', version: 16, savedAt: new Date().toISOString(), data: savePayload() }, null, 2); }
function downloadBackup(){
  try {
    const blob = new Blob([backupString()], { type: 'application/json' }); const a = document.createElement('a'); const d = new Date(); const pad = n => ('0' + n).slice(-2);
    a.href = URL.createObjectURL(blob); a.download = 'treasure-cook-v7.7-save-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 600);
    toast('💾 세이브 백업 파일을 내려받았어요'); Sfx.gem(); return true;
  } catch (e) { toast('백업 파일을 만들지 못했어요'); return false; }
}
function legacyCopy(str, done){ try { const ta = document.createElement('textarea'); ta.value = str; ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done && done(); } catch (e) { toast('복사에 실패했어요'); } }
function copyBackup(){
  const str = backupString(); const done = () => { toast('📋 세이브 JSON을 복사했어요'); Sfx.click(); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(str).then(done).catch(() => legacyCopy(str, done)); return true; } } catch (e) {}
  legacyCopy(str, done); return true;
}
function importBackupText(text){
  try {
    const obj = JSON.parse(String(text || '')); const d = (obj && obj.data && typeof obj.data === 'object') ? obj.data : obj;
    if (!d || typeof d !== 'object' || !('coins' in d || 'level' in d || 'story' in d || 'captured' in d)) { toast('⚠️ 올바른 세이브 백업 파일이 아니에요'); return false; }
    delete d.started; localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    toast('✅ 세이브를 불러왔어요 — 잠시 후 새로고침!'); setTimeout(() => { try { location.reload(); } catch (e) {} }, 600); return true;
  } catch (e) { toast('⚠️ 백업 파일을 읽지 못했어요'); return false; }
}

/* ---------------------------------------------------------------- 아이템 · 상점 (경제) *//* ---------------------------------------------------------------- 아이템 · 상점 (경제) */
const SHOP_ITEMS = [
  { id: 'potion', name: '회복 물약', icon: 'potion', price: 30, desc: 'HP 50 회복 (가방에서 사용)', kind: 'item' },
  { id: 'orb', name: '포획 구슬', icon: 'orb', price: 25, desc: '기본 포획 구슬 +1', kind: 'orb' },
  { id: 'greatOrb', name: '고급 포획 구슬', icon: 'greatOrb', price: 70, desc: '포획 성공률 대폭 UP +1', kind: 'greatOrb' },
  { id: 'stone', name: '강화석', icon: 'stone', price: 60, desc: '무기 강화 재료 +1', kind: 'stone' },
  { id: 'snack', name: '달콤 열매', icon: 'snack', price: 20, desc: '30초 공격력 +20%', kind: 'snack' },
  { id: 'petSnack', name: '펫 별미 간식', icon: 'petSnack', price: 45, desc: '펫 친밀도 회복 · 삐침 달래기', kind: 'petSnack' },
  { id: 'charm', name: '황금 부적', icon: 'charm', price: 150, desc: '60초 Shiny 확률 x3', kind: 'charm' },
  { id: 'scrollNormal', name: '일반 강화 주문서', icon: 'item', price: 80, desc: '무기 강화 (+3까지 안전)', kind: 'scrollNormal' },
  { id: 'scrollBless', name: '축복 강화 주문서', icon: 'item', price: 220, desc: '성공률 UP · 실패해도 하락 없음', kind: 'scrollBless' },
  { id: 'scrollCurse', name: '저주 대박 주문서', icon: 'item', price: 140, desc: '도박: +45% +2 / 33% +1 / 22% -1', kind: 'scrollCurse' },
  { id: 'scrollProtect', name: '보호 부적', icon: 'charm', price: 180, desc: '강화 실패 시 하락 방지 (자동 소모)', kind: 'scrollProtect' }
];
const GEAR_SHOP = [];
WEAPONS.forEach(w => { if (w.price > 0) GEAR_SHOP.push({ id: w.id, name: w.name, icon: w.id, price: w.price, desc: '공격 +' + (w.dmg || 0) + (w.speed && w.speed !== 1 ? ' · 속도 ' + w.speed : ''), kind: 'gear', slot: 'weapon' }); });
if (V6L) {
  V6L.GEAR.shields.forEach(s => { if (s.price) GEAR_SHOP.push({ id: s.id, name: s.name, icon: s.id, price: s.price, desc: s.desc || '방패', kind: 'gear', slot: 'shield' }); });
  V6L.GEAR.hats.forEach(s => { if (s.price) GEAR_SHOP.push({ id: s.id, name: s.name, icon: s.id, price: s.price, desc: '머리장식', kind: 'gear', slot: 'hat' }); });
  V6L.GEAR.capes.forEach(s => { if (s.price) GEAR_SHOP.push({ id: s.id, name: s.name, icon: s.id, price: s.price, desc: '망토', kind: 'gear', slot: 'cape' }); });
}
const NIGHT_ITEMS = [
  { id: 'greatOrb', name: '고급 구슬 (야시장)', icon: 'greatOrb', price: 48, desc: '암상인 특가! 포획 성공률 UP +1', kind: 'greatOrb' },
  { id: 'charm', name: 'Shiny 부적 (야시장)', icon: 'charm', price: 110, desc: '60초 Shiny 확률 x3', kind: 'charm' },
  { id: 'orb', name: '구슬 자루 (5개)', icon: 'orb', price: 90, desc: '포획 구슬 5개 묶음', kind: 'orb5' },
  { id: 'scrollCurse', name: '저주 대박 주문서 (야시장)', icon: 'item', price: 99, desc: '도박: +45% +2 / 33% +1 / 22% -1', kind: 'scrollCurse' }
];
const SELL_PRICES = { berry: 12, jelly: 16, fang: 22, shard: 34, scale: 60, carrot: 22, strawberry: 46, goldenPumpkin: 150, moonflower: 210, moonHerb: 140, goldenKoi: 220, moonEel: 160 };
const LOOT_NAME = { goldenKoi: '황금 잉어', moonEel: '달빛 장어', moonHerb: '달빛 허브', jelly: '몬스터 젤리', fang: '송곳니', shard: '고대 조각', scale: '드래곤 비늘', carrot: '당근', strawberry: '딸기', goldenPumpkin: '황금호박', moonflower: '달빛꽃' };
let shopKind = 'day';
function priceOf(it){ return Math.round(it.price * ((shopKind === 'day' && SHOP_ITEMS.indexOf(it) === GAME.dailyDeal) ? 0.7 : 1)); }
function buyItem(id, kind){
  const list = shopKind === 'night' ? NIGHT_ITEMS : SHOP_ITEMS;
  const it = list.find(x => x.id === id) || SHOP_ITEMS.find(x => x.id === id) || GEAR_SHOP.find(x => x.id === id) || NIGHT_ITEMS.find(x => x.id === id);
  if (!it) return;
  if (it.kind === 'gear') {
    if (GAME.owned[id]) { toast('이미 보유 중인 장비예요! (장비 탭에서 착용)'); Sfx.click(); return; }
    if (GAME.coins < it.price) { toast('코인이 부족해요!'); Sfx.click(); return; }
    GAME.coins -= it.price; GAME.owned[id] = true; GAME.shopTx++; Sfx.forgeSuccess(); vibrate(12);
    toast('🛒 ' + it.name + ' 구매 완료! 장비 탭에서 착용하세요'); updateHUD(); saveGame(); renderShop(); return;
  }
  const p = priceOf(it);
  if (GAME.coins < p) { toast('코인이 부족해요!'); Sfx.click(); return; }
  GAME.coins -= p; GAME.shopTx++;
  if (it.kind === 'item') GAME.items.potion++;
  else if (it.kind === 'orb') GAME.orbs++;
  else if (it.kind === 'orb5') GAME.orbs += 5;
  else if (it.kind === 'greatOrb') GAME.items.greatOrb++;
  else if (it.kind === 'stone') GAME.stones++;
  else if (it.kind === 'snack') GAME.items.snack++;
  else if (it.kind === 'petSnack') GAME.items.petSnack = (GAME.items.petSnack || 0) + 1;
  else if (it.kind === 'charm') GAME.items.charm++;
  else if (it.kind === 'scrollNormal') GAME.scrolls.normal = (GAME.scrolls.normal || 0) + 1;
  else if (it.kind === 'scrollBless') GAME.scrolls.bless = (GAME.scrolls.bless || 0) + 1;
  else if (it.kind === 'scrollCurse') GAME.scrolls.curse = (GAME.scrolls.curse || 0) + 1;
  else if (it.kind === 'scrollProtect') GAME.scrolls.protect = (GAME.scrolls.protect || 0) + 1;
  Sfx.coin(); vibrate(10); toast(it.name + ' 구매 완료!'); updateHUD(); saveGame(); renderShop();
}
function sellItem(key, amt){
  amt = amt == null ? 1 : amt;
  if (key === 'berry') { if (GAME.berries < amt) return; GAME.berries -= amt; GAME.coins += SELL_PRICES.berry * amt; }
  else if (GAME.crops && GAME.crops[key] != null) { if (GAME.crops[key] < amt) return; GAME.crops[key] -= amt; GAME.coins += SELL_PRICES[key] * amt; }
  else { if ((GAME.loot[key] || 0) < amt) return; GAME.loot[key] -= amt; GAME.coins += SELL_PRICES[key] * amt; }
  GAME.shopTx++; Sfx.coin(); toast('판매 완료! +' + SELL_PRICES[key] * amt + ' 코인'); updateHUD(); saveGame(); renderShop();
}
function sellAllLoot(){
  let total = 0;
  Object.keys(GAME.loot).forEach(k => { total += (GAME.loot[k] || 0) * (SELL_PRICES[k] || 0); GAME.loot[k] = 0; });
  if (GAME.crops) Object.keys(GAME.crops).forEach(k => { total += (GAME.crops[k] || 0) * (SELL_PRICES[k] || 0); GAME.crops[k] = 0; });
  total += GAME.berries * SELL_PRICES.berry; GAME.berries = 0;
  if (total <= 0) { toast('팔 물건이 없어요'); return; }
  GAME.coins += total; Sfx.coin(); toast('몬스터 전리품 판매! +' + total + ' 코인'); updateHUD(); saveGame(); renderShop();
}
const shopPanel = document.createElement('div');
shopPanel.id = 'shopPanel'; shopPanel.className = 'shop-panel frame-9'; shopPanel.setAttribute('aria-hidden', 'true');
shopPanel.innerHTML = '<div class="drawer-head"><button type="button" class="nav-back" id="shopBack">← 뒤로가기</button><b id="shopTitle">마을 상점</b><span id="shopGold" class="shop-gold">0</span><button type="button" id="shopClose" class="chat-x" aria-label="상점 닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div id="shopBody" class="shop-body"></div>';
$('#hud').appendChild(shopPanel);
{ const sb2 = $('#shopBack'); if (sb2) sb2.addEventListener('click', (e) => { e.preventDefault(); closeShop(); Sfx.click(); }); }
function renderShop(){
  const list = shopKind === 'night' ? NIGHT_ITEMS : SHOP_ITEMS;
  $('#shopTitle').textContent = shopKind === 'night' ? '밤의 암상인' : '마을 상점';
  $('#shopGold').textContent = GAME.coins + ' 코인';
  let h = '';
  if (shopKind === 'day') h += '<div class="mnote">오늘의 특가 · <b>' + SHOP_ITEMS[GAME.dailyDeal % SHOP_ITEMS.length].name + '</b> 30% 할인 (하루마다 변경)</div>';
  h += '<div class="msec-title">소모품 · 주문서</div><div class="shop-grid">';
  list.forEach(it => {
    const deal = shopKind === 'day' && SHOP_ITEMS.indexOf(it) === GAME.dailyDeal;
    const p = priceOf(it);
    h += '<div class="shop-item' + (deal ? ' deal' : '') + '"><span class="si-ic">' + ic(it.icon, 34) + '</span><span class="si-main"><b>' + it.name + '</b><small>' + it.desc + '</small></span>' + (deal ? '<em class="deal-badge">-30%</em>' : '') + '<button type="button" class="mbtn buy" data-buy="' + it.id + '">' + p + ' 코인</button></div>';
  });
  h += '</div>';
  if (shopKind === 'day') {
    h += '<div class="msec-title">장비 상점 — 시작 장비부터 전설까지</div><div class="shop-grid">';
    GEAR_SHOP.forEach(it => {
      const owned = !!GAME.owned[it.id];
      h += '<div class="shop-item' + (owned ? ' owned' : '') + '"><span class="si-ic">' + ic(it.icon, 34) + '</span><span class="si-main"><b>' + it.name + '</b><small>' + it.desc + '</small></span><button type="button" class="mbtn buy" data-buy="' + it.id + '"' + (owned ? ' disabled' : '') + '>' + (owned ? '보유' : it.price + ' 코인') + '</button></div>';
    });
    h += '</div>';
  }
  h += '<div class="msec-title">팔기 — 전리품 · 열매 · 작물</div><div class="shop-sell">';
  h += '<div class="shop-item"><span class="si-ic">' + ic('berry', 34) + '</span><span class="si-main"><b>숲 열매</b><small>보유 ' + GAME.berries + '개 · 개당 ' + SELL_PRICES.berry + ' 코인</small></span><button type="button" class="mbtn ghost" data-sell="berry">팔기</button></div>';
  ['jelly', 'fang', 'shard', 'scale', 'carrot', 'strawberry', 'goldenPumpkin', 'moonflower'].forEach(k => {
    const have = (GAME.crops && GAME.crops[k] != null) ? GAME.crops[k] : (GAME.loot[k] || 0);
    h += '<div class="shop-item"><span class="si-ic">' + ic(k, 34) + '</span><span class="si-main"><b>' + LOOT_NAME[k] + '</b><small>보유 ' + have + '개 · 개당 ' + SELL_PRICES[k] + ' 코인</small></span><button type="button" class="mbtn ghost" data-sell="' + k + '"' + (have ? '' : ' disabled') + '>팔기</button></div>';
  });
  h += '<div class="mrow"><button type="button" class="mbtn" id="sellAll">전리품 전부 팔기</button></div></div>';
  $('#shopBody').innerHTML = h;
  $('#shopBody').querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyItem(b.dataset.buy)));
  $('#shopBody').querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => sellItem(b.dataset.sell, 1)));
  const sa = $('#sellAll'); if (sa) sa.addEventListener('click', sellAllLoot);
}
function openShop(kind){ shopKind = kind === 'night' ? 'night' : 'day'; renderShop(); shopPanel.classList.add('open'); shopPanel.setAttribute('aria-hidden', 'false'); Sfx.click(); closeDialog(); closeMenu(); try { toggleStoryPanel(false); ChatUI.setOpen(false); closeWorldMap(); } catch (e) {} ensureHistGuard(); try { v79SyncModal(); } catch (e) {} }
function closeShop(){ shopPanel.classList.remove('open'); shopPanel.setAttribute('aria-hidden', 'true'); try { v79SyncModal(); } catch (e) {} releaseHistGuard(); }
$('#shopClose').addEventListener('click', () => { Sfx.click(); closeShop(); });

/* ---------------------------------------------------------------- 몬스터 정의 (Ultimate Monsters CC0) *//* ---------------------------------------------------------------- 몬스터 정의 (Ultimate Monsters CC0) */
const MON = {
  /* v7.6 KayKit Skeleton Pack: 4 클래스(warrior/rogue/mage/minion) + 소켓 장비 + 크기/색/오라 변주 = 19 아키타입 (Quaternius 폐기) */
  goblin:   { name: '뼈 꼬마', skel: 'minion', gear: { r: 'skeleton_blade' }, h: 1.35, tint: 0xd8e6b0, elem: 'smoke', icon: '💀', loot: 'jelly', hp: 125, dmg: 9, spd: 3.0 },
  cactus:   { name: '가시 해골', skel: 'minion', h: 1.4, tint: 0x9be08a, elem: 'smoke', icon: '🌵', loot: 'jelly', hp: 105, dmg: 8, spd: 2.2 },
  mushroom: { name: '버섯 해골', skel: 'minion', h: 1.45, tint: 0xc9a2ff, elem: 'heal', icon: '🍄', loot: 'jelly', hp: 98, dmg: 7, spd: 2.0 },
  orc:      { name: '해골 병사', skel: 'warrior', gear: { r: 'skeleton_blade', l: 'skeleton_shield_small_a' }, h: 2.0, elem: 'smoke', icon: '⚔️', loot: 'fang', hp: 185, dmg: 13, spd: 2.5 },
  zombie:   { name: '썩은 해골 전사', skel: 'warrior', gear: { r: 'skeleton_axe' }, h: 1.95, tint: 0x9fc48a, elem: 'smoke', icon: '🧟', loot: 'jelly', hp: 205, dmg: 14, spd: 1.95 },
  demon:    { name: '홍염 해골 기사', skel: 'warrior', gear: { r: 'skeleton_axe', l: 'skeleton_shield_small_b' }, h: 2.0, tint: 0xff9a8a, aura: 0xff5a3a, elem: 'fire', icon: '😈', loot: 'fang', hp: 155, dmg: 12, spd: 2.8 },
  demon2:   { name: '화염 해골 술사', skel: 'mage', gear: { r: 'skeleton_staff' }, h: 1.95, tint: 0xffb07a, aura: 0xff7a3a, hover: 0.12, flying: true, elem: 'fire', icon: '👿', loot: 'fang', hp: 175, dmg: 13, spd: 2.9 },
  wizard:   { name: '해골 주술사', skel: 'mage', gear: { r: 'skeleton_staff' }, h: 2.0, aura: 0xb08cff, elem: 'lightning', icon: '🧙', loot: 'shard', hp: 145, dmg: 14, spd: 2.2 },
  ghost:    { name: '유령 해골', skel: 'minion', h: 1.45, tint: 0xbfe8ff, aura: 0x9fe6ff, hover: 0.45, flying: true, elem: 'ice', icon: '👻', loot: 'jelly', hp: 115, dmg: 10, spd: 2.6 },
  ghostskull: { name: '원혼 해골', skel: 'rogue', gear: { r: 'skeleton_blade' }, h: 1.6, tint: 0xbfe8ff, aura: 0x9fe6ff, hover: 0.45, flying: true, elem: 'ice', icon: '💀', loot: 'jelly', hp: 140, dmg: 12, spd: 2.8 },
  hywirl:   { name: '숲의 해골 요정', skel: 'mage', h: 1.4, tint: 0xb8ff9a, aura: 0x9cff8a, hover: 0.5, flying: true, elem: 'heal', icon: '🧚', loot: 'jelly', hp: 110, dmg: 8, spd: 2.6 },
  wolf2:    { name: '뼈 추적자', skel: 'rogue', gear: { r: 'skeleton_blade' }, h: 1.5, tint: 0xd8c4a0, elem: 'smoke', icon: '🐺', loot: 'fang', hp: 160, dmg: 13, spd: 3.4 },
  horse:    { name: '성급한 해골', skel: 'rogue', h: 1.7, tint: 0xf0e2c8, elem: 'smoke', icon: '🐎', loot: 'jelly', hp: 145, dmg: 11, spd: 3.8 },
  yeti:     { name: '서리 해골 거인', skel: 'warrior', gear: { r: 'skeleton_axe' }, h: 2.55, tint: 0xb8e6ff, aura: 0x8fe6ff, big: true, elem: 'ice', icon: '❄️', loot: 'shard', hp: 265, dmg: 16, spd: 2.25 },
  giant:    { name: '강철 해골 거신', skel: 'warrior', gear: { r: 'skeleton_axe', l: 'skeleton_shield_large_a' }, h: 2.75, tint: 0x9aa4b8, aura: 0xbfd0e8, big: true, elem: 'smoke', icon: '🗿', loot: 'shard', hp: 345, dmg: 19, spd: 1.9 },
  dragon:   { name: '해골 군주 · Giant Skeleton Lord', skel: 'warrior', gear: { r: 'skeleton_axe', l: 'skeleton_shield_large_a' }, h: 1.5, sizeMul: 2.2, tint: 0xd8b0ff, aura: 0xa070ff, big: true, boss: true, bossSkill: 'fire', lvl: 8, elem: 'fire', icon: '👑', loot: 'scale', hp: 2600, dmg: 34, spd: 3.0 },
  mushroom_king: { name: '곪은 해골 군주', skel: 'warrior', gear: { r: 'skeleton_axe' }, h: 3.1, tint: 0x9fdc8a, aura: 0x7be08a, big: true, boss: true, bossSkill: 'poison', bossSkill2: 'spore', lvl: 10, elem: 'heal', icon: '👑', loot: 'jelly', hp: 3400, dmg: 32, spd: 2.0 },
  ghost_king: { name: '원혼 리치', skel: 'mage', gear: { r: 'skeleton_staff' }, h: 3.0, tint: 0x9fe6ff, aura: 0x8fe6ff, hover: 0.4, flying: true, big: true, boss: true, bossSkill: 'orb', bossSkill2: 'blizzard', lvl: 11, elem: 'ice', icon: '👻', loot: 'shard', hp: 4000, dmg: 30, spd: 2.6 },
  yeti_king: { name: '서리 해골 군주', skel: 'warrior', gear: { r: 'skeleton_axe' }, h: 3.15, tint: 0xb8e6ff, aura: 0x8fe6ff, big: true, boss: true, bossSkill: 'stomp', bossSkill2: 'icewave', lvl: 12, elem: 'ice', icon: '❄️', loot: 'shard', hp: 4800, dmg: 38, spd: 2.5 },
  dragon_lord: { name: '해골 군주 대왕', skel: 'warrior', gear: { r: 'skeleton_axe', l: 'skeleton_shield_large_a' }, h: 1.65, sizeMul: 2.2, tint: 0xe8c86a, aura: 0xffd45e, big: true, boss: true, bossSkill: 'fire', bossSkill2: 'pillars', lvl: 14, elem: 'fire', icon: '👑', loot: 'scale', hp: 7200, dmg: 44, spd: 3.0 }
};
const TAUNTS = ['잡아봐~', '흥!', '어디 한번!', '냠냠~', '겁쟁이!', '따라와 봐!', '내가 이 마을 주인이다!'];
function mapActs(clips, kind){
  const norm = c => (c.name || '').replace(/^.*\|/, '');
  const F = (re) => clips.find(c => re.test(norm(c)));
  const acts = {};
  acts.idle = F(/^Idle$/i) || F(/Flying_Idle/i) || F(/^Idle_/i) || F(/Dragon_Flying/i) || clips[0];
  acts.walk = F(/^Walk$/i) || F(/^Walking_A$/i) || F(/^Walking_/i) || F(/Flying_Idle/i) || F(/Dragon_Flying/i) || F(/^Walk_/i) || acts.idle;
  acts.run = F(/^Run$/i) || F(/^Running_A$/i) || F(/^Running_/i) || F(/^Gallop$/i) || F(/Fast_Flying/i) || F(/Run2/i) || F(/Run_Arms/i) || F(/Dragon_Flying/i) || F(/^Run_/i) || acts.walk;
  if (kind === 'mage') acts.attack = F(/Spellcast_Shoot/i) || F(/1H_Melee_Attack_Slice_Diagonal/i) || F(/1H_Melee_Attack_Chop/i) || F(/^Attack$/i) || acts.idle;
  else acts.attack = F(/1H_Melee_Attack_Slice_Diagonal/i) || F(/1H_Melee_Attack_Chop/i) || F(/2H_Melee_Attack_Spin/i) || F(/^Dragon_Attack2$/) || F(/^Dragon_Attack$/) || F(/^Weapon$/i) || F(/Headbutt/i) || F(/Bite_Front/i) || F(/^Attack$/i) || F(/^Attack_/i) || F(/Idle_Attack/i) || F(/^Punch$/i) || acts.idle;
  acts.hit = F(/^Hit_A$/i) || F(/HitReact/i) || F(/HitRecieve/i) || F(/Hit/i);
  acts.death = F(/^Death_A$/i) || F(/Death/i) || acts.hit;
  acts.taunt = F(/^Cheer$/i) || F(/^Taunt$/i) || F(/^No$/i) || F(/^Yes$/i) || F(/Dance/i) || acts.idle;
  return acts;
}
function equipSkeleton(m, gear){
  if (!m || !gear) return;
  const put = (slotName, itemName, rot, pos) => {
    if (!itemName) return;
    const slot = m.getObjectByName(slotName); const g = LIB.skeletons[itemName];
    if (!slot || !g) return;
    const it = cloneModel(g);
    it.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; } } });
    if (rot) it.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    if (pos) it.position.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
    slot.add(it);
  };
  put('handslotr', gear.r, gear.rRot, gear.rPos);
  put('handslotl', gear.l, gear.lRot, gear.lPos);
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
    const isBossMon = !!this.mon.boss;
    if (isBossMon && def.level == null) this.level = this.mon.lvl || this.level;
    // v7: 보스는 mon.hp 표시값 그대로(2,600~7,200) — 레벨 배율 미적용, 일반 몬스터만 레벨 스케일
    this.maxHp = isBossMon ? Math.round((def.hp || this.mon.hp) * mul) : Math.round((def.hp || this.mon.hp) * mul * (1 + (this.level - 1) * 0.12));
    this.hp = this.maxHp; this.dmg = isBossMon ? Math.round(this.mon.dmg * mul) : Math.round(this.mon.dmg * mul * 2.0 * (1 + (this.level - 1) * 0.1)); // v7.8: 일반 해골 예고 공격 20~30% HP
    this.phase2 = false; this.phase2b = false; this.attackCount = 0; this.dotT = 0; this.dotDmg = 0;
    this.height = this.mon.h * (this.mon.sizeMul || 1);
    const tpl = LIB.skeletons[this.mon.skel || 'warrior'];
    const _rawH = (tpl && tpl.userData && tpl.userData.rawH) || this.mon.n || 2.5;
    this.scale = this.height / _rawH;
    this.radius = 0.42 * this.height + 0.15;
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

    const m = cloneModel(tpl);
    const _tint = this.mon.tint ? new THREE.Color(this.mon.tint) : null;
    m.traverse(o => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        if (o.material) {
          const mm = o.material.clone();
          if (this.shiny) { mm.emissive = new THREE.Color(0xffc23a); mm.emissiveIntensity = 0.45; mm.color.multiply(new THREE.Color(0xffe9a0)); }
          else if (_tint && !/glow|eye/i.test(mm.name || '')) mm.color.multiply(_tint);
          mm.roughness = 0.68; mm.metalness = 0.02;
          o.material = mm;
        }
      }
    });
    try { equipSkeleton(m, this.mon.gear); } catch (e) {}
    this.model = m; this.group = new THREE.Group(); this.group.add(m); actorGroup.add(this.group);
    this.mats = []; m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material) this.mats.push(o.material); });
    m.scale.setScalar(this.scale);
    m.position.y = (this.mon.hover || 0) - (this.mon.ymin || 0) * this.scale;
    m.rotation.y = 0;
    this.group.position.set(this.pos.x, groundY(this.pos.x, this.pos.y), this.pos.y);
    this.blob = makeBlob(Math.min(2.2, 0.62 * this.height + 0.25)); this.blob.position.y = 0.05; this.group.add(this.blob);
    this.mixer = new THREE.AnimationMixer(m);
    const srcClips = (tpl && tpl.animations) || [];
    this.acts = mapActs(srcClips, this.mon.skel);
    // v7.6: 색/오라 변주 — 해골 아키타입 차별화
    if (this.mon.aura) {
      const ac = this.mon.aura;
      const as = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: ac, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
      as.position.y = this.height * 0.5; as.scale.setScalar(this.height * 1.5); this.group.add(as); this.auraGlow = as;
      const ar = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 32), new THREE.MeshBasicMaterial({ color: ac, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      ar.rotation.x = -Math.PI / 2; ar.position.y = 0.06; ar.scale.setScalar(this.radius * 1.5); this.group.add(ar); this.auraRing = ar;
    }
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
    // v7.3 HP 35% 이하 포획 찬스 황금 링
    this.capRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.capRing.rotation.x = -Math.PI / 2; this.capRing.position.y = 0.07; this.capRing.scale.setScalar(this.radius * 1.5); this.capRing.visible = false; this.group.add(this.capRing);
    // DOM 이름표·체력바·말풍선
    this.barEl = document.createElement('div'); this.barEl.className = 'ebar';
    this.barEl.innerHTML = '<span class="ename"></span><span class="estun">포획 찬스!</span><span class="ewarn">!</span><div class="ehp"><i></i></div>';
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
  say(text, dur){ const _n = (typeof performance !== 'undefined' ? performance.now() : Date.now()); if (Enemy._lastSay && _n - Enemy._lastSay < 650 && !this.boss) return; Enemy._lastSay = _n; if (this.bubbleT > 0.25 && V79_BUB.length > 2) return; this.bubble = text; this.bubbleT = dur || 1.6; this.bubbleEl.textContent = text; }
  takeHit(dmg, dir, knock, crit){
    if (this.state === 'dead' || this.state === 'captured' || this.capturing) return;
    if (this.mirror) { Net.sendHit(this, dmg, crit); return; }
    if (this.markT > 0) dmg = Math.round(dmg * 1.3); // 도적 사형 선고 표식
    // v8.0: 2페이즈 분노의 함성(roar) 중 공격하면 카운터 +30% — 명확한 역공 보상 창
    if (this.boss && this.phase2b && this.state === 'roar') { dmg = Math.round(dmg * 1.3); if (!this._ctrShown) { this._ctrShown = true; try { spawnRing(this.pos.x, this.pos.y, { color: 0xffffff, r0: 0.5, r1: 3.6, dur: 0.36, opacity: 0.95, y: 0.12 }); spawnDamage(this.pos.x, 3.05, this.pos.y, '카운터! +30%', 'crit'); } catch (e) {} } }
    const wasStunned = this.state === 'stunned';
    this.hp = Math.max(0, this.hp - dmg);
    this.flashT = 0.16;
    this.knock.set(dir.x * knock * (this.big ? 0.55 : 1), dir.z * knock * (this.big ? 0.55 : 1));
    this.hideTele();
    // v7.2 포획 유예: 기절 전 일격으로 죽지 않고 1HP + 1초 기절 (지금 구슬을 던질 찬스!)
    if (this.hp <= 0 && !wasStunned && !this.isWave && !this.boss) {
      this.hp = 1; this.state = 'stunned'; this.stateT = 0; this.stunT = 1.0; this.stunned = true;
      this.play('hit', { once: true, ts: 0.8, clamp: true, restart: true });
      try { this.say(pick(MON_QUIPS.hurt), 1.2); } catch (e) {}
      this.barEl.classList.add('stun'); this.barEl.classList.add('chance');
      spawnRing(this.pos.x, this.pos.y, { color: 0xffe08a, r0: 0.4, r1: 2.4, dur: 0.45, opacity: 0.95 });
      spawnBurst(this.pos.x, 1.0, this.pos.y, 0xffe08a, { count: 16, speed: 3.2, up: 2.2 });
      try { Sfx.telegraph(); } catch (e) {} vibrate(30);
      banner('포획 찬스! ' + this.name + ' — 지금 구슬을 던져!', 'shiny');
      this.updateBar(); return;
    }
    if (this.hp <= 0) { this.die(); return; }
    // v7: 보스 50% HP 분노 2페이즈
    if (this.boss && !this.phase2 && this.hp <= this.maxHp * 0.5) this.enterPhase2();
    if (this.state === 'stunned') { this.stunT = Math.max(this.stunT, 5.0); this.updateBar(); return; }
    if (this.hp <= this.maxHp * (this.boss ? 0.25 : 0.35) && !this.stunned) {
      this.state = 'stunned'; this.stateT = 0; this.stunT = 7.0; this.stunned = true; this.play('hit', { once: true, ts: 0.8, clamp: true, restart: true });
      try { this.say(pick(MON_QUIPS.low), 1.8); } catch (e) {}
      this.barEl.classList.add('stun');
      spawnRing(this.pos.x, this.pos.y, { color: 0xffe08a, r0: 0.4, r1: 2.2, dur: 0.5, opacity: 0.9 });
      Sfx.telegraph(); this.updateBar(); return;
    }
    this.state = 'hit'; this.stateT = 0;
    this.play('hit', { once: true, ts: 1.7, fade: 0.04, restart: true });
    Sfx.monsterHurt(); this.updateBar();
    addExp(this.boss ? 0 : 4);
  }
  enterPhase2(){
    this.phase2 = true; this.phase2b = true;
    this.state = 'roar'; this.stateT = 0; this.roared = true; this.hideTele();
    this.play('taunt', { once: true, ts: 0.9, restart: true });
    shake = Math.max(shake, 0.35); hitstop = Math.max(hitstop, 0.06);
    banner('🔥 ' + (this.mon.name || this.name) + ' 분노! 2페이즈 돌입!', 'danger');
    toast('⚠️ ' + (this.mon.name || this.name) + ' 격노 — 함성 동안 공격하면 카운터 +30%!');
    Sfx.horn(); Sfx.telegraph(); vibrate([40, 30, 80]);
    try { this.say('배고파서 눈 뒤집힌다!!', 2.8); } catch (e) {}
    cam.zoomKick = Math.max(cam.zoomKick || 0, 1.9);
    // v8.0: 카메라 풀백 + 3겹 충격파 예고 링(층층이 퍼지는 붉은 파동)
    try { V80.bossCamT = 0.95; } catch (e) {}
    spawnRing(this.pos.x, this.pos.y, { color: 0xff2030, r0: 0.6, r1: 7.5, dur: 0.9, opacity: 0.95 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xff6a2a, r0: 0.4, r1: 5.5, dur: 0.7, opacity: 0.9, y: 0.1 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xfff0e0, r0: 1.2, r1: 10.6, dur: 1.2, opacity: 0.78, y: 0.07 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xff2030, r0: 0.3, r1: 9.4, dur: 1.05, opacity: 0.62, y: 0.13 });
    spawnBurst(this.pos.x, 1.2, this.pos.y, 0xff4030, { count: 34, speed: 7.0, up: 3.0 });
    this.barEl.classList.add('p2');
    if (this.mats) this.mats.forEach(m => { if (m.emissive) { m.emissive = new THREE.Color(0xff3020); m.emissiveIntensity = 0.4; } });
    this.updateBar();
  }
  die(){
    this.state = 'dead'; this.stateT = 0; this.respawnT = this.boss ? 70 : 8 + Math.random() * 5;
    this.play(this.actions.death ? 'death' : 'hit', { once: true, ts: 1.2, clamp: true, restart: true });
    this.hideTele(); this.barEl.classList.add('dead');
    Sfx.monsterDie(); vibrate(16);
    spawnRing(this.pos.x, this.pos.y, { color: this.shiny ? 0xffd45e : 0xffd27a, r0: 0.4, r1: 2.6, dur: 0.5, opacity: 0.85 });
    spawnBurst(this.pos.x, 0.9, this.pos.y, this.shiny ? 0xffd45e : 0xffd27a, { count: 20, speed: 4.6, up: 2.3 });
    // 보상
    const lvlMul = 1 + (this.level - 1) * 0.15;
    const coins = Math.round(rand(6, 13) * lvlMul * (this.shiny ? 2 : 1) * (this.boss ? 6 : this.big ? 1.8 : 1) * (GAME.buffs && GAME.buffs.goldT > 0 ? 1.3 : 1));
    GAME.coins += coins; addExp(this.boss ? 80 : this.big ? 16 : 8);
    if (Math.random() < (this.boss ? 1 : 0.45)) { const lk = this.mon.loot; GAME.loot[lk] = (GAME.loot[lk] || 0) + (this.boss ? 2 : 1); }
    if (Math.random() < (this.boss ? 1 : 0.14)) GAME.orbs += 1;
    if (this.boss) GAME.stones += 2;
    updateHUD();
    toast('+' + coins + ' 🪙');
    try { v78OnEnemyKilled(this); if (this.goldenChase) goldenCatch(this); } catch (e) {}
    if (this.boss) { slowMoT = Math.max(slowMoT, 0.85); try { confettiBurst(this.pos.x, this.pos.y); } catch (e) {} banner('👑 ' + (this.mon.name || this.name) + ' 격파! 축제 시작!!', 'shiny'); }
    if (this.shiny) { banner('✨ 황금 ' + this.name + ' 처치! 보너스 보물!', 'shiny'); GAME.stones += 2; GAME.orbs += 2; updateHUD(); }
    if (this.dungeonBoss) {
      // v7.5 고대 던전 보스 격파 — 승리 루팅 버스트(링·폭발·추가 드롭)
      shake = Math.max(shake, 0.45);
      for (let i = 0; i < 4; i++) spawnRing(this.pos.x, this.pos.y, { color: i % 2 ? 0xffe08a : 0x9fe6ff, r0: 0.4, r1: 6.5 + i * 1.4, dur: 0.7 + i * 0.12, opacity: 0.9, y: 0.1 });
      spawnBurst(this.pos.x, 1.4, this.pos.y, 0xffe08a, { count: 60, speed: 8.0, up: 4.5, dur: 1.4, size: 0.34, grav: 3.0 });
      spawnBurst(this.pos.x, 1.8, this.pos.y, 0xffffff, { count: 30, speed: 5.0, up: 4.0, dur: 1.1, size: 0.28, grav: 2.0 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const rr = i === 0 ? 'legend' : i === 1 ? 'rare' : 'uncommon'; spawnLootDrop(this.pos.x + Math.cos(a) * 1.3, this.pos.y + Math.sin(a) * 1.3, rr, makeLootPayload(rr, this)); }
      GAME.dungeonCleared = (GAME.dungeonCleared || 0) + 1;
      banner('🏆 고대 던전 보스 격파! 보물이 쏟아진다!', 'shiny');
      try { Sfx.forgeSuccess && Sfx.forgeSuccess(); Sfx.ult && Sfx.ult(); } catch (e) {}
    }
    dropLootForEnemy(this); storyEvent('kill', 1); passEvent('kill', 1);
    // v7.6: 해골 처치 시 확률(보스 100%)로 큐브 펫 동료 획득
    if (!this.isWave) {
      if (this.boss) { try { const _pe = grantCubePet(rollCubePet({ boss: true })); banner('🐾 보스가 큐브 펫 「' + _pe.name + '」(' + PET_RARITY[_pe.rarity].ko + ')을 떨어뜨렸다!', 'shiny'); } catch (e) {} }
      else if (Math.random() < 0.1) { try { const _pe = grantCubePet(rollCubePet({})); toast('🐾 큐브 펫 「' + _pe.name + '」(' + PET_RARITY[_pe.rarity].ko + ') 획득!'); } catch (e) {} }
    }
    if (this.onDie) this.onDie(this);
    if (this.isWave) { this.respawnT = 9999; }
    saveGame();
  }
  respawn(){
    this.frozen = false; this.hp = this.maxHp; this.state = 'idle'; this.stateT = 0; this.stunned = false; this.capturing = false;
    this.pos.copy(this.home); this.knock.set(0, 0); this.group.scale.setScalar(1); this.group.visible = true; this.model.position.y = (this.mon.hover || 0) - (this.mon.ymin || 0) * this.scale;
    this.barEl.classList.remove('dead'); this.barEl.classList.remove('stun');
    this.updateBar(); this.play('idle', { loop: true, restart: true, fade: 0 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xb7f5ff, r0: 0.3, r1: 2.2, dur: 0.7, opacity: 0.9 });
    spawnBurst(this.pos.x, 0.8, this.pos.y, 0xb7f5ff, { count: 16, speed: 3.2, up: 2.5 });
  }
  showTele(){ this.tele.position.set(this.zonePos.x, 0.075, this.zonePos.y); this.tele.scale.setScalar(this.zoneR); this.tele.visible = true; this.barEl.classList.add('warn');
    try { const c1 = this.phase2 ? 0xff2638 : 0xff8a3a; this.teleDisc.material.color.setHex(this.phase2 ? 0x4a0810 : 0x4a2608); this.teleRing.material.color.setHex(c1); this.teleRingInner.material.color.setHex(c1); this.teleRing.scale.setScalar(this.phase2 ? 1.0 : 0.9); this.teleRingInner.scale.setScalar(this.phase2 ? 0.72 : 0.6); } catch (e) {} }
  hideTele(){ this.tele.visible = false; this.barEl.classList.remove('warn'); }
  updateBar(){ this.barFill.style.width = (this.hp / this.maxHp * 100) + '%'; const th = this.boss ? 0.25 : 0.35; const ch = this.state !== 'dead' && this.state !== 'captured' && this.state !== 'stunned' && this.hp / this.maxHp <= th; this.barEl.classList.toggle('chance', ch); if (this.capRing) { this.capRing.visible = ch; this.capRing.material.opacity = 0.6 + 0.3 * Math.sin(timeNow * 6); } }
  startCaptureAttempt(great){
    if (this.state !== 'stunned' && this.state !== 'hit') return;
    this.capturing = true; this.captureT = 0; this.captureGreat = !!great; this.captureShakes = 0; this.captureOk = Math.random() < ((great ? 0.92 : 0.72) + (this.hp / this.maxHp < 0.2 ? 0.08 : 0)) * (this.boss ? 0.6 : 1);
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
    if (GAME.captured.length >= PET_STORAGE_CAP) { this.state = 'idle'; this.stunT = 0; this.barEl.classList.remove('stun'); this.hp = Math.round(this.maxHp * 0.45); this.updateBar(); banner('🧺 펫 보관함이 가득 찼어요 (' + GAME.captured.length + '/' + PET_STORAGE_CAP + ') — 파티·일꾼을 정리하세요!', 'danger'); Sfx.click(); return; }
    const _pid = rollCubePet({ boss: this.boss || !!this.mon.big, minRarity: this.mon.big ? 'rare' : 'common' });
    const entry = makeCubeEntry(_pid);
    GAME.captured.push(entry);
    if (this.shiny) GAME.shinyCaught++;
    const _rdef = PET_RARITY[entry.rarity] || PET_RARITY.common;
    banner('🔮 포획 성공! ' + entry.name + ' [' + _rdef.ko + '] 큐브 펫 획득!', this.shiny || entry.rarity === 'legendary' || entry.rarity === 'mythic' ? 'shiny' : '');
    Sfx.capturePop(); vibrate([16, 40, 24]);
    spawnBurst(this.pos.x, 1.1, this.pos.y, 0xffe08a, { count: 34, speed: 5.6, up: 3.0 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xffe08a, r0: 0.4, r1: 3.2, dur: 0.7, opacity: 0.95 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xfff6d0, r0: 0.3, r1: 2.2, dur: 0.5, opacity: 0.9, y: 0.12 });
    this.state = 'captured'; this.stateT = 0; this.respawnT = this.boss ? 70 : 18; this.hideTele(); this.barEl.classList.add('dead');
    this.group.visible = false;
    // 펫/일꾼 자동 배치 (파티 최대 3, 일꾼 최대 6)
    if (!GAME.party) GAME.party = [];
    if (!GAME.petId) GAME.petId = entry.id;
    if (GAME.party.indexOf(entry.id) < 0 && GAME.party.length < 3) GAME.party.push(entry.id);
    else if (GAME.workers.length < 6 && GAME.workers.indexOf(entry.id) < 0 && GAME.captured.length > 1) GAME.workers.push(entry.id);
    if (this.boss || Math.random() < 0.25) { const egg = grantEgg(undefined, true); const info = V6ST.EGGS.find(x => x.id === egg.rarity) || V6ST.EGGS[0]; toast('🥚 ' + info.name + '을(를) 얻었다! (펫 탭에서 부화)'); spawnBeam(this.pos.x, this.pos.y, 0xc08cff, { dur: 1.6, r: 0.4 }); }
    refreshPets(); refreshWorkers(); updateHUD(); advanceMission('capture'); onQuestEvent('capture'); addUlt(8);
    storyEvent('capture', 1); if (['goblin', 'mushroom', 'cactus', 'hywirl', 'wolf2'].indexOf(this.key) >= 0) storyEvent('captureForest', 1);
    saveGame();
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
      this.group.position.set(this.pos.x, groundY(this.pos.x, this.pos.y), this.pos.y); this.group.rotation.y = this.facing;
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
    if (this.capturing) { this.updateCapture(dt); this.group.position.set(this.pos.x, groundY(this.pos.x, this.pos.y), this.pos.y); if (this.anim) this.mixer.update(dt); this.updateLabels(); return; }
    if (this.frozen) { this.group.position.x = this.pos.x; this.group.position.z = this.pos.y; this.group.rotation.y = this.facing; if (this.anim) this.mixer.update(dt); this.updateLabels(); return; }
    this.stateT += dt;
    if (this.slowT > 0) this.slowT -= dt;
    if (this.defDownT > 0) this.defDownT -= dt;
    if (this.markT > 0) this.markT -= dt;
    if (this.dotT > 0) { this.dotT -= dt; this.dotAcc = (this.dotAcc || 0) + dt; if (this.dotAcc >= 0.5) { this.dotAcc = 0; this.hp = Math.max(1, this.hp - Math.round(this.dotDmg || 0)); this.updateBar(); spawnDamage(this.pos.x, 1.4 + this.height * 0.7, this.pos.y, String(Math.round(this.dotDmg || 0)), 'dot'); } }
    if (this.enraged > 0) this.enraged -= dt;
    if (this.bubbleT > 0) this.bubbleT -= dt;
    if (this.danceT > 0) { this.danceT -= dt; this.group.rotation.y += dt * 9; if (Math.random() < dt * 10) spawnBurst(this.pos.x, this.height + 0.4, this.pos.y, 0xff8ad0, { count: 2, speed: 1.2, up: 1.0, dur: 0.5, size: 0.16 }); }
    // 넉백
    if (this.knock.lengthSq() > 0.01) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.exp(-8.5 * dt)); }
    const px = player.pos.x, pz = player.pos.z;
    const dx = px - this.pos.x, dz = pz - this.pos.y, dist = Math.hypot(dx, dz) || 0.001;
    const playerDown = player.state === 'down' || inHouse;
    const spdMul = (this.slowT > 0 ? (this.slowT > 1.8 ? 0.4 : 0.85) : 1) * ((this.enraged > 0 || this.phase2) ? 1.25 : 1);
    const spd = this.mon.spd * spdMul;

    if (this.state === 'stunned') {
      this.stunT -= dt;
      if (this.stunT <= 0) { this.state = 'idle'; this.stunned = false; this.stunT = 0; this.barEl.classList.remove('stun'); this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.4)); this.updateBar(); this.play('idle', { loop: true }); this.say(pick(MON_QUIPS.hurt), 1.2); }
      else if (Math.random() < dt * 0.8) { spawnBurst(this.pos.x, this.height + 0.3, this.pos.y, 0xffe08a, { count: 2, speed: 1.2, dur: 0.6, size: 0.14, grav: 0.5, up: 0.6 }); }
      this.group.position.set(this.pos.x, groundY(this.pos.x, this.pos.y), this.pos.y); this.group.rotation.y = this.facing; this.mixer.update(dt); this.updateLabels(); return;
    }
    if (this.danceT > 0) { this.group.position.set(this.pos.x, groundY(this.pos.x, this.pos.y), this.pos.y); if (this.anim) this.mixer.update(dt); this.updateLabels(); return; }
    switch (this.state) {
      case 'roar': {
        if (this.stateT >= 1.4) { this.state = 'chase'; this.stateT = 0; this.phase2b = false; this._ctrShown = false; this.play('run', { loop: true, ts: 1.0 }); }
        break;
      }
      case 'idle': {
        const hidden = (player.stealthT || 0) > 0; // 도적 연막 은신
        const eggAggro = eggCarry.active && eggCarry.chaser === this;
        const homeOutside = Math.hypot(this.home.x, this.home.y) > V78_SAFE_R + 1;
        const inVillageRing = Math.hypot(this.pos.x, this.pos.y) < V78_SAFE_R + 1.5;
        if (!hidden && (eggAggro || (dist < (this.boss ? 18 : 8.2) && !playerDown && !(homeOutside && inVillageRing) && !(homeOutside && Math.hypot(player.pos.x, player.pos.z) < V78_SAFE_R)))) { this.state = 'chase'; this.stateT = 0; this.play('run', { loop: true, ts: 1.0 }); break; }
        this.wanderT -= dt;
        if (!this.wanderTarget || this.wanderT <= 0 || this.pos.distanceTo(this.wanderTarget) < 0.4) {
          const a = srange(0, TAU), r = srange(1.4, this.isWave ? 2.2 : 4.2);
          this.wanderTarget = new THREE.Vector2(this.home.x + Math.cos(a) * r, this.home.y + Math.sin(a) * r); this.wanderT = srange(2.8, 5.4);
        }
        const wx = this.wanderTarget.x - this.pos.x, wz = this.wanderTarget.y - this.pos.y, wd = Math.hypot(wx, wz);
        if (wd > 0.3) { this.pos.x += wx / wd * spd * 0.45 * dt; this.pos.y += wz / wd * spd * 0.45 * dt; this.faceTo(wx, wz, 6 * dt); this.play('walk', { loop: true, ts: 1.0 }); }
        else this.play('idle', { loop: true });
        this.tauntT -= dt;
        if (this.tauntT <= 0) { this.tauntT = srange(6, 13); if (dist < 16 && !this.isWave) { this.say(pick(this.boss ? MON_QUIPS.boss : MON_QUIPS.taunt), 1.8); this.play('taunt', { once: true, ts: 1.1, restart: true }); } }
        break;
      }
      case 'chase': {
        const eggAggro2 = eggCarry.active && eggCarry.chaser === this;
        if ((player.stealthT || 0) > 0 && !eggAggro2) { this.state = 'idle'; this.stateT = 0; this.play('idle', { loop: true }); break; }
        // v7.2: 마을 광장은 안전 구역 — 바깥 몬스터는 광장 안으로 쫓아오지 않는다
        if (!eggAggro2 && !this.isWave && !this.boss && Math.hypot(this.home.x, this.home.y) > V78_SAFE_R + 1 && Math.hypot(this.pos.x, this.pos.y) < V78_SAFE_R + 1.0) { this.state = 'idle'; this.stateT = 0; this.wanderTarget = new THREE.Vector2(this.home.x, this.home.y); this.wanderT = 8; this.play('idle', { loop: true }); break; }
        if (dist > (this.boss ? 26 : 14) && !eggAggro2 || playerDown) { this.state = 'idle'; this.stateT = 0; this.wanderTarget = null; this.play('idle', { loop: true }); break; }
        const atkRange = this.boss ? 3.4 : (this.big ? 2.9 : 2.5);
        if (dist < atkRange && !this.isMarching) {
          this.state = 'telegraph'; this.stateT = 0; this.hitDone = false; this.faceTo(dx, dz, 1);
          this.zonePos.set(this.pos.x + dx / dist * 0.9, this.pos.y + dz / dist * 0.9);
          this.zoneR = (this.boss ? 2.7 : 1.85) * (this.big ? 1.15 : 1);
          this.showTele(); this.play('idle', { loop: true, ts: 2.2, restart: true }); Sfx.telegraph();
          if (Math.random() < 0.65) this.say(pick(MON_QUIPS.attack), 1.1);
          break;
        }
        this.pos.x += dx / dist * spd * dt; this.pos.y += dz / dist * spd * dt; this.faceTo(dx, dz, 9 * dt);
        this.play('run', { loop: true, ts: 1.0 });
        break;
      }
      case 'telegraph': {
        const telDur = this.boss ? 0.88 : 0.45;
        const k = clamp(this.stateT / telDur, 0, 1);
        this.teleDisc.scale.setScalar(0.3 + 0.7 * k); this.teleDisc.material.opacity = 0.22 + 0.34 * k;
        this.teleRing.material.opacity = 0.65 + 0.35 * Math.abs(Math.sin(t * 26)); this.teleRing.scale.setScalar(1 + 0.045 * Math.sin(t * 26));
        this.teleRingInner.material.opacity = 0.5 + 0.35 * Math.abs(Math.sin(t * 18 + 1));
        this.faceTo(dx, dz, 2.2 * dt);
        if (this.stateT >= telDur) {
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
          const dm = Math.round(this.dmg * (this.enraged > 0 ? 1.15 : 1) * (this.phase2 ? 1.05 : 1));
          if (!playerDown) {
            if (player.state === 'roll' && (player.justWindow || 0) > 0 && pd < this.zoneR + 1.6) triggerPerfectDodge(this.pos);
            else if (pd < this.zoneR + 0.32) player.hurt(dm, this.pos);
          }
          if (this.boss) { spawnRing(this.zonePos.x, this.zonePos.y, { color: 0xff6a2a, r0: 0.5, r1: 4.0, dur: 0.45, opacity: 0.9 }); spawnBurst(this.zonePos.x, 0.6, this.zonePos.y, 0xff7a3a, { count: 20, speed: 5, up: 1.6 }); }
          if (this.boss && this.mon.bossSkill) {
            const sk = this.mon.bossSkill;
            if (sk === 'poison') { spawnRing(this.zonePos.x, this.zonePos.y, { color: 0x7be08a, r0: 0.5, r1: 4.8, dur: 0.7, opacity: 0.85 }); spawnPuff(this.zonePos.x, 0.6, this.zonePos.y, { count: 14, size: 0.9, color: 0x8fe08a, opacity: 0.4, dur: 1.1, grow: 3.2 }); setTimeout(() => { if (!inHouse && Math.hypot(player.pos.x - this.zonePos.x, player.pos.z - this.zonePos.y) < 3.4) player.hurt(Math.round(this.dmg * 0.5), this.pos); }, 420); }
            else if (sk === 'orb') { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; const ox = this.pos.x + Math.cos(a) * 2.4, oz = this.pos.y + Math.sin(a) * 2.4; spawnRing(ox, oz, { color: 0x9fe6ff, r0: 0.2, r1: 1.6, dur: 0.45, opacity: 0.9, y: 0.08 }); spawnBurst(ox, 0.8, oz, 0x9fe6ff, { count: 8, speed: 2.2, up: 1.2 }); } if (Math.random() < 0.45) { const ta = rand(0, TAU); this.pos.set(clamp(this.pos.x + Math.cos(ta) * 5, -58, 58), clamp(this.pos.y + Math.sin(ta) * 5, -58, 58)); spawnRing(this.pos.x, this.pos.y, { color: 0xc08cff, r0: 0.4, r1: 2.4, dur: 0.4, opacity: 0.9 }); } }
            else if (sk === 'stomp') { spawnRing(this.zonePos.x, this.zonePos.y, { color: 0x8fe6ff, r0: 0.6, r1: 5.6, dur: 0.6, opacity: 0.9 }); spawnBeam(this.zonePos.x, this.zonePos.y, 0x8fe6ff, { dur: 0.5, r: 0.3, h: 8 }); shake = Math.max(shake, 0.22); }
            else if (sk === 'fire') { spawnElementVFX('fire', this.zonePos.x, 1.0, this.zonePos.y, true); spawnRing(this.zonePos.x, this.zonePos.y, { color: 0xff5a2a, r0: 0.5, r1: 5.4, dur: 0.6, opacity: 0.95 }); }
            // 2페이즈 새 패턴
            const sk2 = this.phase2 ? (this.mon.bossSkill2 || sk) : null;
            if (sk2 === 'spore') { spawnRing(this.zonePos.x, this.zonePos.y, { color: 0xd8ff6a, r0: 0.5, r1: 6.2, dur: 0.8, opacity: 0.9 }); spawnPuff(this.zonePos.x, 0.8, this.zonePos.y, { count: 18, size: 1.1, color: 0xc8f06a, opacity: 0.45, dur: 1.2, grow: 3.4 }); setTimeout(() => { if (!inHouse && Math.hypot(player.pos.x - this.zonePos.x, player.pos.z - this.zonePos.y) < 4.6) player.hurt(Math.round(this.dmg * 0.7), this.pos); }, 520); }
            else if (sk2 === 'blizzard') { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; const bx = this.pos.x + Math.cos(a) * 5.5, bz = this.pos.y + Math.sin(a) * 5.5; spawnRing(bx, bz, { color: 0x9fe6ff, r0: 0.3, r1: 2.4, dur: 0.6, opacity: 0.9, y: 0.08 }); } setTimeout(() => { if (!inHouse && Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.y) < 6.2) { player.hurt(Math.round(this.dmg * 0.6), this.pos); player.slowT = (player.slowT || 0); } }, 650); }
            else if (sk2 === 'icewave') { for (let k = 1; k <= 3; k++) { setTimeout(() => { if (this.state === 'dead') return; spawnRing(this.pos.x, this.pos.y, { color: 0x8fe6ff, r0: 0.5, r1: 3.2 + k * 2.2, dur: 0.5, opacity: 0.9 }); if (!inHouse && Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.y) < 2.6 + k * 2.0) player.hurt(Math.round(this.dmg * 0.45), this.pos); shake = Math.max(shake, 0.18); }, k * 300); } }
            else if (sk2 === 'pillars') { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4; const px2 = this.zonePos.x + Math.cos(a) * 3.4, pz2 = this.zonePos.y + Math.sin(a) * 3.4; const g = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 3.2, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); g.position.set(px2, 1.6, pz2); scene.add(g); setTimeout(() => { scene.remove(g); g.geometry.dispose(); g.material.dispose(); }, 700); setTimeout(() => { if (!inHouse && Math.hypot(player.pos.x - px2, player.pos.z - pz2) < 1.8) player.hurt(Math.round(this.dmg * 0.8), { x: px2, y: pz2 }); }, 350); } }
          }
        }
        if (this.stateT >= 0.42) { this.state = 'recover'; this.stateT = 0; this.play('idle', { loop: true, ts: 1.3, restart: true }); if (this.boss) this.attackCount = (this.attackCount || 0) + 1; }
        break;
      }
      case 'recover': {
        const recDur = this.boss ? (this.phase2 ? 0.55 : 1.1) : 0.6;
        if (this.stateT >= recDur) { this.state = (dist < 14 || (eggCarry.active && eggCarry.chaser === this)) && !playerDown ? 'chase' : 'idle'; this.stateT = 0; this.play(this.state === 'chase' ? 'run' : 'idle', { loop: true, ts: 1.2 }); }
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
    if (!this.isWave && !this.mirror && !(this.def && this.def.wave) && !this.goldenChase && Math.hypot(tmp.x, tmp.z) < V78_SAFE_R) { const _sd = Math.hypot(tmp.x, tmp.z) || 0.001; const _sk = V78_SAFE_R / _sd; tmp.x *= _sk; tmp.z *= _sk; } // v7.8 안전 마을: 해골·보스는 담장 안으로 못 들어온다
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
    // v7.3: 적 체력바는 교전 중일 때만 표시
    const engaged = this.boss || this.state === 'chase' || this.state === 'hit' || this.state === 'stunned' || this.state === 'telegraph' || this.state === 'attack' || this.state === 'roar' || (this.bubbleT || 0) > 0 || this.hp < this.maxHp || this.capturing;
    if (!p.visible || p.x < 14 || p.x > window.innerWidth - 14 || p.y < -20 || p.y > window.innerHeight + 20 || distP > (engaged ? 22 : 12) || !engaged) { this.barEl.style.opacity = '0'; this.bubbleEl.style.display = 'none'; return; }
    const _bbar = document.getElementById('bossBar');
    const _minY = (_bbar && _bbar.classList.contains('show')) ? (_bbar.getBoundingClientRect().bottom + 26) : 66;
    const _barY = Math.max(_minY, p.y - 24);
    this.barEl.style.opacity = '1';
    this.barEl.style.transform = 'translate(' + (p.x - 37) + 'px,' + _barY + 'px)';
    if (this.bubbleT > 0 && this.bubble) {
      const bp = project(this.pos.x, this.height + 1.35, this.pos.y);
      let by = Math.max(_minY + 6, Math.min(window.innerHeight - 90, bp.y));
      const bx = Math.max(70, Math.min(window.innerWidth - 70, bp.x));
      // v7.9: 말풍선이 서로 겹치지 않게 세로로 비켜 쌓는다 (최대 3개)
      if (V79_BUB.indexOf(this) < 0) { if (V79_BUB.length >= 3) V79_BUB.shift(); V79_BUB.push(this); }
      for (let _bi = 0; _bi < V79_BUB.length; _bi++) { const o = V79_BUB[_bi]; if (o === this) break; if (o.bubbleEl && o.bubbleEl.style.display === 'block') { const oy = parseFloat((o.bubbleEl.style.transform.match(/,(\-?[0-9.]+)px\)/) || [0, 0])[1]) || 0; if (Math.abs(by - oy) < 34) by = oy - 34; } }
      this.bubbleEl.style.display = 'block'; this.bubbleEl.style.transform = 'translate(' + bx + 'px,' + by + 'px) translate(-50%,-100%)';
    } else { this.bubbleEl.style.display = 'none'; const _ix = V79_BUB.indexOf(this); if (_ix >= 0) V79_BUB.splice(_ix, 1); }
  }
  disposeDom(){ if (this.barEl && this.barEl.parentNode) this.barEl.parentNode.removeChild(this.barEl); if (this.bubbleEl && this.bubbleEl.parentNode) this.bubbleEl.parentNode.removeChild(this.bubbleEl); if (this.tele && this.tele.parentNode) scene.remove(this.tele); }
}

function getEnemyList(){ if (guestMirror) return enemies.concat(remoteEnemies); return enemies; }
const remoteEnemies = [];

function spawnEnemy(key, x, z, opts){
  opts = opts || {};
  const mon = MON[key]; if (!mon) return null;
  const shinyChance = 0.01 * (GAME.buffs.charmT > 0 ? 3 : 1) * (GAME.buffs.rainbowT > 0 ? 5 : 1) * ((GAME.mult && GAME.mult.shiny) || 1) * (opts.shinyBoost || 1);
  const shiny = opts.shiny != null ? opts.shiny : (window.__forceShiny || Math.random() < shinyChance);
  const def = Object.assign({ key, name: mon.name, home: [x, z], shiny, level: opts.level || 1 }, opts);
  if (!opts.wave) { const _dd = Math.hypot(x, z); if (_dd < V78_SAFE_R + 1) { const _k = (V78_SAFE_R + 2.5) / (_dd || 1); def.home = [x * _k, z * _k]; } }
  if (!def.name) def.name = mon.name; if (def.boss == null) def.boss = !!mon.boss;
  const e = new Enemy(def);
  if (opts.wave) { e.isWave = true; }
  enemies.push(e);
  if (shiny) { banner('✨ 황금 ' + mon.name + '가 나타났다!', 'shiny'); spawnBeam(x, z, 0xffd45e, { dur: 3.2, r: 0.7 }); Sfx.gem(); }
  return e;
}

const ZONE_SPAWNS = [
  ['orc', 22, 19], ['goblin', -20, 21], ['demon', 24, -4], ['horse', 8, 34], ['goblin', -12, 27],
  ['cactus', -40, -24], ['mushroom', -34, -35], ['goblin', -30, -27], ['wizard', -43, -33], ['ghost', -37, -20], ['hywirl', -29, -22], ['wolf2', -42, -18], ['demon2', -32, -40],
  ['yeti', 42, -36], ['giant', 32, -38], ['orc', 38, -27], ['zombie', 44, -27], ['wizard', 30, -30], ['wolf2', 44, -20], ['demon2', 28, -22],
  ['ghost', -40, 36], ['ghostskull', -32, 26], ['mushroom', -31, 38], ['demon2', -39, 27], ['goblin', -27, 28], ['hywirl', -42, 30],
  ['goblin', 4, 40], ['demon', -3, 36], ['cactus', 10, 34], ['orc', -8, 42], ['horse', 12, 40], ['ghostskull', -1, 30]
];
const WORLD_BOSSES = [['mushroom_king', -37, -36], ['ghost_king', -46, 41], ['yeti_king', 38, -34], ['dragon_lord', 42, -24]];
function spawnWorldMonsters(){
  ZONE_SPAWNS.forEach(s => { let x = s[1], z = s[2]; const d = Math.hypot(x, z); if (d < V78_SAFE_R + 1.5) { const k = (V78_SAFE_R + 2.5) / (d || 1); x *= k; z *= k; } spawnEnemy(s[0], x, z); });
  WORLD_BOSSES.forEach(b => spawnBoss(b[0], b[1], b[2]));
  window.V6MonIcon = {}; window.V6MonName = {}; Object.keys(MON).forEach(k => { window.V6MonIcon[k] = MON[k].icon; window.V6MonName[k] = MON[k].name; });
}

/* ---------------------------------------------------------------- 파트너 펫 & 마을 일꾼 *//* ---------------------------------------------------------------- 파트너 펫 & 마을 일꾼 */
const pet = { active: false, group: null, model: null, mixer: null, actions: null, key: null, pos: new THREE.Vector2(0, 0), cd: 3.0, bob: 0, labelEl: null, elem: 'smoke', shiny: false };
const pets = [];
const workers = [];
const YARD = { x: -5.2, z: -8.2, r: 3.2 };
const PET_ROLE_LABEL = { tank: '탱커', ranged: '원거리', support: '서포터' };
let ridingPet = null, synergy = { t1: 3, t2: 4, pairs: [] };
const PET_STORAGE_CAP = 24;
function petShortName(name){ const s0 = String(name || '').replace(/^[👑✨\s]+/, '').split(' ').filter(Boolean); const last = s0.length > 1 ? s0[s0.length - 1] : (s0[0] || '펫'); return last.slice(0, 3); }
function petRoleFor(ent){
  const k = ent.key; if (CUBE_PETS[k]) return CUBE_PETS[k].role;
  const el = ent.elem || (MON[k] || {}).elem;
  if (['giant', 'yeti', 'orc', 'dragon'].indexOf(k) >= 0) return 'tank';
  if (el === 'heal' || el === 'ice') return 'support';
  return 'ranged';
}
function isGiantPet(ent){ return !!(ent && (ent.giant || ent.boss || (ent.rarity && (ent.rarity === 'legendary' || ent.rarity === 'mythic')))); }
function petElemIcon(el){ return el === 'heal' ? '🌿' : el === 'fire' ? '🔥' : el === 'ice' ? '❄️' : el === 'lightning' ? '⚡' : '💨'; }
function getBond(id){ return GAME.petBond && GAME.petBond[id] != null ? GAME.petBond[id] : 72; }
function setBond(id, v){ if (!GAME.petBond) GAME.petBond = {}; GAME.petBond[id] = clamp(Math.round(v), 0, 100); }
function rewardPetBuff(){ pets.forEach(p => { p.betrayed = false; p.sulkT = 0; p.atkCd = 0; if (p.group) spawnBurst(p.group.position.x, p.height + 0.4, p.group.position.z, 0xff8ab0, { count: 10, speed: 2.2, up: 2.0, dur: 0.8, size: 0.2 }); }); }

/* ---------------- v7.6 Kenney Cube Pets 24종 + 희귀도 차별화 (Common 1.0× → Mythic 1.55×) ---------------- */
const PET_RARITY = {
  common:    { rank: 1, ko: '커먼',     scale: 1.00, color: '#cfd8e3' },
  uncommon:  { rank: 2, ko: '언커먼',   scale: 1.08, color: '#7fe08a' },
  rare:      { rank: 3, ko: '레어',     scale: 1.18, color: '#6fb0ff' },
  legendary: { rank: 4, ko: '레전더리', scale: 1.35, color: '#ffd45e' },
  mythic:    { rank: 5, ko: '미식',     scale: 1.55, color: '#ff8ad0' }
};
const CUBE_PETS = {
  dog:         { ko: '강아지',   icon: '🐶', rarity: 'common',    elem: 'smoke',     role: 'ranged' },
  cat:         { ko: '고양이',   icon: '🐱', rarity: 'common',    elem: 'smoke',     role: 'ranged' },
  bunny:       { ko: '토끼',     icon: '🐰', rarity: 'common',    elem: 'heal',      role: 'support' },
  chick:       { ko: '병아리',   icon: '🐥', rarity: 'common',    elem: 'heal',      role: 'support' },
  pig:         { ko: '돼지',     icon: '🐷', rarity: 'common',    elem: 'heal',      role: 'support' },
  cow:         { ko: '소',       icon: '🐮', rarity: 'common',    elem: 'smoke',     role: 'tank' },
  fish:        { ko: '물고기',   icon: '🐟', rarity: 'common',    elem: 'ice',       role: 'support' },
  crab:        { ko: '게',       icon: '🦀', rarity: 'common',    elem: 'ice',       role: 'tank' },
  fox:         { ko: '여우',     icon: '🦊', rarity: 'uncommon',  elem: 'fire',      role: 'ranged' },
  deer:        { ko: '사슴',     icon: '🦌', rarity: 'uncommon',  elem: 'smoke',     role: 'ranged' },
  penguin:     { ko: '펭귄',     icon: '🐧', rarity: 'uncommon',  elem: 'ice',       role: 'support' },
  bee:         { ko: '벌',       icon: '🐝', rarity: 'uncommon',  elem: 'lightning', role: 'ranged' },
  beaver:      { ko: '비버',     icon: '🦫', rarity: 'uncommon',  elem: 'smoke',     role: 'tank' },
  koala:       { ko: '코알라',   icon: '🐨', rarity: 'uncommon',  elem: 'heal',      role: 'support' },
  hog:         { ko: '멧돼지',   icon: '🐗', rarity: 'uncommon',  elem: 'fire',      role: 'tank' },
  parrot:      { ko: '앵무새',   icon: '🦜', rarity: 'uncommon',  elem: 'lightning', role: 'ranged' },
  caterpillar: { ko: '애벌레',   icon: '🐛', rarity: 'rare',      elem: 'heal',      role: 'support' },
  monkey:      { ko: '원숭이',   icon: '🐵', rarity: 'rare',      elem: 'lightning', role: 'ranged' },
  giraffe:     { ko: '기린',     icon: '🦒', rarity: 'rare',      elem: 'smoke',     role: 'support' },
  elephant:    { ko: '코끼리',   icon: '🐘', rarity: 'rare',      elem: 'ice',       role: 'tank' },
  lion:        { ko: '사자',     icon: '🦁', rarity: 'legendary', elem: 'fire',      role: 'tank' },
  panda:       { ko: '판다',     icon: '🐼', rarity: 'legendary', elem: 'heal',      role: 'tank' },
  tiger:       { ko: '호랑이',   icon: '🐯', rarity: 'mythic',    elem: 'fire',      role: 'ranged' },
  polar:       { ko: '북극곰',   icon: '🐻‍❄️', rarity: 'mythic',    elem: 'ice',       role: 'tank' }
};
const PET_BASE_H = 0.78;
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'legendary', 'mythic'];
function petMeta(key){
  const c = CUBE_PETS[key];
  if (c) { const r = PET_RARITY[c.rarity] || PET_RARITY.common; return { h: PET_BASE_H * r.scale, elem: c.elem, icon: c.icon, rarity: c.rarity, role: c.role, ko: c.ko }; }
  const m = MON[key] || {};
  return { h: (m.h || 1.5) * (m.sizeMul || 1), elem: m.elem || 'smoke', icon: m.icon || '🐾', rarity: 'common', role: 'ranged', ko: m.name || key };
}
function rollCubePet(opts){
  opts = opts || {};
  const minIdx = Math.max(0, RARITY_ORDER.indexOf(opts.minRarity || 'common'));
  const w = opts.boss ? { common: 14, uncommon: 26, rare: 30, legendary: 20, mythic: 10 } : { common: 52, uncommon: 26, rare: 14, legendary: 6, mythic: 2 };
  const total = RARITY_ORDER.slice(minIdx).reduce((a, k) => a + w[k], 0);
  let r = Math.random() * total, rarity = RARITY_ORDER[minIdx];
  for (let i = minIdx; i < RARITY_ORDER.length; i++) { const k = RARITY_ORDER[i]; r -= w[k]; if (r <= 0) { rarity = k; break; } rarity = k; }
  const pool = Object.keys(CUBE_PETS).filter(k => CUBE_PETS[k].rarity === rarity);
  return pick(pool.length ? pool : Object.keys(CUBE_PETS));
}
function makeCubeEntry(pid, opts){
  opts = opts || {};
  const def = CUBE_PETS[pid]; if (!def) return null;
  const rarity = opts.rarity || def.rarity;
  return { id: GAME.nextId++, key: pid, pet: true, cube: true, rarity, elem: def.elem, role: def.role, name: def.ko, lvl: 1, giant: rarity === 'legendary' || rarity === 'mythic', shiny: false };
}
function grantCubePet(pid, opts){
  opts = opts || {};
  let key = (pid && CUBE_PETS[pid]) ? pid : null;
  if (!key) key = rollCubePet(opts);
  const entry = makeCubeEntry(key, opts);
  GAME.captured.push(entry);
  if (!GAME.petId) GAME.petId = entry.id;
  if (!GAME.party) GAME.party = [];
  if (!GAME.party.length && GAME.party.length < 3) GAME.party.push(entry.id);
  refreshPets(); updateHUD(); saveGame();
  return entry;
}
function makeCubeCrown(H){
  const g = new THREE.Group(); g.name = 'cube_crown';
  const rs = clamp(H / 0.92, 0.3, 1.05);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.85, roughness: 0.25, emissive: 0x8a5a00, emissiveIntensity: 0.5 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * rs, 0.145 * rs, 0.07 * rs, 8), mat); band.position.y = H + 0.02; g.add(band);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const c = new THREE.Mesh(new THREE.ConeGeometry(0.035 * rs, 0.11 * rs, 4), mat); c.position.set(Math.cos(a) * 0.11 * rs, H + 0.1, Math.sin(a) * 0.11 * rs); g.add(c); }
  return g;
}
function makeMiniMonster(key, scaleMul){
  const def = CUBE_PETS[key]; const tpl = LIB.pets[key];
  if (!def || !tpl) return null;
  const rdef = PET_RARITY[def.rarity] || PET_RARITY.common;
  const m = cloneModel(tpl);
  const rawH = (tpl.userData && tpl.userData.rawH) || 1.5;
  const targetH = PET_BASE_H * rdef.scale * (scaleMul || 1);
  const s = targetH / rawH;
  m.scale.setScalar(s); m.position.y = -(tpl.userData && tpl.userData.rawMinY ? tpl.userData.rawMinY : 0) * s; m.rotation.y = 0;
  const mats = [];
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; o.material.roughness = 0.62; mats.push(o.material); } } });
  // 희귀도 차별화: Uncommon 밝은 2톤(자체 발광 tint) / Rare 푸른 스파클+왕관 / Legendary 금속 골드 시ーン / Mythic 무지개 오라(updatePets에서 순환)
  if (def.rarity === 'uncommon') mats.forEach(mm => { if (mm.emissive) { mm.emissive = new THREE.Color(0x2e5a2a); mm.emissiveIntensity = 0.16; } });
  else if (def.rarity === 'rare') mats.forEach(mm => { if (mm.emissive) { mm.emissive = new THREE.Color(0x1c3a6a); mm.emissiveIntensity = 0.22; } });
  else if (def.rarity === 'legendary') mats.forEach(mm => { mm.metalness = 0.85; mm.roughness = 0.24; mm.color.lerp(new THREE.Color(0xffd45e), 0.55); if (mm.emissive) { mm.emissive = new THREE.Color(0xffb020); mm.emissiveIntensity = 0.35; } });
  else if (def.rarity === 'mythic') mats.forEach(mm => { mm.metalness = 0.6; mm.roughness = 0.22; if (mm.emissive) { mm.emissive = new THREE.Color(0xff60c0); mm.emissiveIntensity = 0.3; } });
  const mixer = new THREE.AnimationMixer(m);
  const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
  const actions = {};
  ['idle', 'walk', 'run', 'eat'].forEach(n => { if (byName[n]) actions[n] = mixer.clipAction(byName[n]); });
  if (!actions.idle) { const c0 = (tpl.animations || [])[0]; if (c0) actions.idle = mixer.clipAction(c0); }
  if (actions.idle) actions.idle.play();
  return { model: m, mixer, actions, def, rarity: def.rarity, height: targetH, mats, scale: s };
}
function disposePets(){
  pets.forEach(p => { if (p.group) actorGroup.remove(p.group); if (p.labelEl && p.labelEl.parentNode) p.labelEl.parentNode.removeChild(p.labelEl); });
  pets.length = 0; ridingPet = null;
}
function refreshPets(){
  disposePets();
  GAME.captured = (GAME.captured || []).filter(c => c && CUBE_PETS[c.key]);
  GAME.party = (GAME.party || []).filter(id => GAME.captured.some(c => c.id === id)).slice(0, 3);
  if (!GAME.party.length && GAME.captured.length) {
    const first = (GAME.petId && GAME.captured.some(c => c.id === GAME.petId)) ? GAME.petId : GAME.captured[0].id;
    GAME.party = [first];
  }
  GAME.petId = GAME.party[0] || null;
  GAME.party.forEach((id, slot) => {
    const ent = GAME.captured.find(c => c.id === id); if (!ent) return;
    const def = CUBE_PETS[ent.key]; if (!def) return;
    const rarity = ent.rarity || def.rarity; const rdef = PET_RARITY[rarity] || PET_RARITY.common;
    const giant = isGiantPet(ent);
    const mm = makeMiniMonster(ent.key, 1); if (!mm) return;
    const g = new THREE.Group(); g.add(mm.model); actorGroup.add(g);
    const H = mm.height; const orbit = [];
    if (rarity === 'uncommon') { const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.43, 24), new THREE.MeshBasicMaterial({ color: 0x7fe08a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring); }
    if (rarity === 'rare') {
      for (let k = 0; k < 2; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: 0xbfe0ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.22); orbit.push(sp); g.add(sp); }
      g.add(makeCubeCrown(H));
    }
    if (rarity === 'legendary') {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending })); gs.position.y = H * 0.5; gs.scale.setScalar(H * 1.9); g.add(gs);
    }
    if (rarity === 'mythic') {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.64, 32), new THREE.MeshBasicMaterial({ color: 0xff8ad0, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending })); gs.position.y = H * 0.5; gs.scale.setScalar(H * 2.0); g.add(gs);
      for (let k = 0; k < 3; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: 0xfff2b8, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.24); orbit.push(sp); g.add(sp); }
      g.add(makeCubeCrown(H));
    }
    const labelEl = document.createElement('div'); labelEl.className = 'rlabel';
    labelEl.innerHTML = '<span class="em">' + def.icon + '</span>' + (ent.shiny ? '✨ ' : '') + (giant ? '👑 ' : '') + ent.name + ' <small>' + rdef.ko + ' · ' + PET_ROLE_LABEL[def.role] + '</small>';
    $('#bars').appendChild(labelEl);
    const pr = { id, ent, slot, giant, role: def.role, group: g, model: mm.model, mixer: mm.mixer, actions: mm.actions, key: ent.key, elem: ent.elem || def.elem, shiny: !!ent.shiny, rarity, mythic: rarity === 'mythic', height: H, mats: mm.mats, orbit, pos: new THREE.Vector2(player.pos.x + 1.5 + slot, player.pos.z + 1.5), cd: 2.0 + slot * 1.2, bob: Math.random() * 6, labelEl, mats: mm.mats, bond: getBond(id), whineT: 0, sulkT: 0, betrayed: false, sayT: 0, sayText: '', danceT: 0, healCd: 0, atkCd: 0, chatT: 4 + Math.random() * 8, assist: null, shortName: petShortName(ent.name), trailT: 0 };
    pets.push(pr);
  });
  pet.active = pets.length > 0;
  const main = pets[0];
  if (main) { pet.group = main.group; pet.model = main.model; pet.mixer = main.mixer; pet.actions = main.actions; pet.key = main.key; pet.elem = main.elem; pet.shiny = main.shiny; pet.labelEl = main.labelEl; pet.pos = main.pos; }
  else { pet.group = null; pet.model = null; pet.mixer = null; pet.actions = null; pet.key = null; pet.labelEl = null; }
  updateSynergy(); renderPetBar();
}
function refreshPet(){ refreshPets(); }
function updateSynergy(){
  const elems = pets.map(p => p.elem);
  const pairs = [];
  if (elems.indexOf('fire') >= 0 && elems.indexOf('heal') >= 0) pairs.push({ id: 'firePlant', name: '불꽃 회오리', desc: '불+풀 시너지' });
  if (elems.indexOf('ice') >= 0 && elems.indexOf('lightning') >= 0) pairs.push({ id: 'iceLight', name: '감전 냉기', desc: '얼음+번개 시너지' });
  synergy.pairs = pairs;
}
function setMainPet(id){
  if (!GAME.captured.some(c => c.id === id)) return;
  GAME.party = [id].concat((GAME.party || []).filter(x => x !== id)).slice(0, 3);
  refreshPets(); saveGame(); Sfx.click();
  toast('🐾 ' + ((GAME.captured.find(c => c.id === id) || {}).name || '펫') + ' 메인 교체!');
}
function petDisplayName(pr){ if (!pr) return '펫'; return (GAME.petNames && GAME.petNames[pr.id]) || pr.ent.name || pr.shortName || '펫'; }
function petHungerOf(pr){ const h = GAME.petHunger ? GAME.petHunger[pr.id] : null; return h == null ? 70 : clamp(Math.round(h), 0, 100); }
function petPortraitUrl(key){ let u = PORTRAITS['pet:' + key]; if (u === undefined) { try { const tpl = LIB.pets && LIB.pets[key]; u = tpl && tpl.scene ? v79RenderPortrait('pet:' + key, tpl.scene, { headAt: 0.56, frame: 0.92 }) : null; } catch (e) { u = null; } } return u; }
function v79Ring(r, color){ const C = 2 * Math.PI * 26; const d = Math.max(6, Math.round(C * r)); return '<circle class="ppr-bg" cx="30" cy="30" r="26"></circle><circle class="ppr-hp" cx="30" cy="30" r="26" stroke-dasharray="' + d + ' ' + C + '"></circle>'; }
function renderPetBar(){
  const bar = $('#petPartyBar'); if (!bar) return;
  bar.classList.toggle('has-pets', pets.length > 0);
  bar.classList.toggle('multi', pets.length > 1);
  const slots = bar.querySelector('.pp-slots'); if (!slots) return;
  let h = '';
  for (let i = 0; i < Math.max(1, Math.min(3, pets.length)); i++) {
    const pr = pets[i];
    if (pr) {
      const bond = Math.round(pr.bond), food = petHungerOf(pr), hpR = clamp((pr.hp == null ? 1 : pr.hp / (pr.maxHp || 100)), 0.06, 1);
      const url = petPortraitUrl(pr.key);
      const face = url ? '<span class="pp-face" style="background-image:url(' + url + ')"></span>' : '<span class="pp-face">' + petMeta(pr.key).icon + '</span>';
      h += '<button type="button" class="pp-slot' + (i === 0 ? ' on' : '') + (pr.betrayed ? ' angry' : '') + (pr.giant ? ' giant' : '') + '" data-petmain="' + pr.id + '" aria-label="' + petDisplayName(pr) + ' 상태 열기" title="' + petDisplayName(pr) + '">' +
        face + '<svg class="pp-ring" viewBox="0 0 60 60" aria-hidden="true"><circle class="ppr-bg" cx="30" cy="30" r="26"></circle>' +
        '<circle class="ppr-hp" cx="30" cy="30" r="26" stroke-dasharray="' + Math.round(163.4 * hpR) + ' 163.4"></circle>' +
        '<circle class="ppr-food" cx="30" cy="30" r="21" stroke-dasharray="' + Math.round(131.9 * food / 100) + ' 131.9" transform="rotate(90 30 30)"></circle></svg>' +
        '<span class="pp-name">' + petDisplayName(pr) + '</span></button>';
    } else {
      h += '<div class="pp-slot empty" aria-label="펫 없음"><span class="pp-face">🐾</span></div>';
    }
  }
  slots.innerHTML = h;
  slots.querySelectorAll('[data-petmain]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); openPetModal(); }));
}
function buildPetBar(){
  if ($('#petPartyBar')) return;
  const bar = document.createElement('div'); bar.id = 'petPartyBar'; bar.className = 'pet-party-bar';
  bar.innerHTML = '<div class="pp-count" id="ppCount"></div><div class="pp-slots"></div><div class="pp-acts" hidden></div><div class="pp-synergy"></div>';
  $('#hud').appendChild(bar);
  renderPetBar();
  try {
    $('#pmClose').addEventListener('click', () => closePetModal());
    $('#pmNameSave').addEventListener('click', () => { const inp = $('#pmNameInput'); if (inp) setPetName(pets[0] && pets[0].id, inp.value); });
    $('#pmFeed').addEventListener('click', () => { feedMainPet(); renderPetBar(); renderPetModal(); });
    $('#pmUlt').addEventListener('click', () => { closePetModal(); useUlt(); });
    $('#pmFollow').addEventListener('click', () => { const p = pets[0]; if (!p) return; p.follow = p.follow === false ? true : false; toast(p.follow ? '🐾 ' + petDisplayName(p) + ' 따라오기 ON' : '🐾 ' + petDisplayName(p) + ' 잠시 대기!'); renderPetModal(); });
    document.querySelectorAll('#pmDishRow [data-dish-feed]').forEach(b => b.addEventListener('click', () => { feedPetDish(b.dataset.dishFeed); renderPetBar(); renderPetModal(); }));
    $('#petModal').addEventListener('click', (e) => { if (e.target === $('#petModal')) closePetModal(); });
  } catch (e) {}
}
let petModalOpen = false;
function setPetName(id, raw){
  const p = pets.find(x => x.id === id) || pets[0]; if (!p) return false;
  const nm = String(raw || '').replace(/[<>]/g, '').trim().slice(0, 10);
  if (!nm) { toast('이름을 한 글자 이상 입력해 주세요!'); return false; }
  GAME.petNames[p.id] = nm; p.ent.name = nm; p.shortName = nm.slice(0, 4);
  try { if (p.labelEl) p.labelEl.textContent = nm; } catch (e) {}
  try { Sfx.gem(); Sfx.voice('cheer', { vol: 0.8, gap: 0 }); } catch (e) {}
  toast('🐾 이름을 「' + nm + '」(으)로 지어줬어요!'); renderPetBar(); saveGame(); return true;
}
function openPetModal(){
  if (!pets.length) { toast('🐾 아직 데리고 다니는 큐브 펫이 없어요!'); return; }
  const m = $('#petModal'); if (!m) return;
  petModalOpen = true; renderPetModal(); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); Sfx.click(); ensureHistGuard(); v79SyncModal();
}
function closePetModal(){ const m = $('#petModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } petModalOpen = false; releaseHistGuard(); v79SyncModal(); }
function renderPetModal(){
  const p = pets[0]; if (!p) return;
  const url = petPortraitUrl(p.key);
  const face = $('#pmFace'); if (face) { if (url) { face.style.backgroundImage = 'url(' + url + ')'; face.textContent = ''; } else { face.style.backgroundImage = 'none'; face.textContent = petMeta(p.key).icon; } }
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  const nm = petDisplayName(p), bond = Math.round(p.bond), food = petHungerOf(p), hp = Math.round(p.hp == null ? 100 : p.hp), mx = Math.round(p.maxHp || 100);
  set('#pmName', nm + (p.shiny ? ' ✨' : '') + (p.giant ? ' 👑' : ''));
  set('#pmSub', petMeta(p.key).ko + ' · ' + ({ common: '일반', uncommon: '고급', rare: '희귀', legendary: '전설', mythic: '신화' }[p.rarity] || '일반') + ' · ' + (PET_ROLE_LABEL[p.role] || '도우미') + ' · Lv.' + (p.level || 1));
  const hb = $('#pmHpBar'), fb = $('#pmFoodBar'), bb = $('#pmBondBar');
  if (hb) hb.style.width = clamp(hp / mx * 100, 0, 100) + '%'; if (fb) fb.style.width = food + '%'; if (bb) bb.style.width = bond + '%';
  set('#pmHpTxt', hp + '/' + mx); set('#pmFoodTxt', food + '%'); set('#pmBondTxt', bond + '%');
  const inp = $('#pmNameInput'); if (inp && document.activeElement !== inp) inp.value = (GAME.petNames && GAME.petNames[p.id]) || '';
  const evo = GAME.petElem || { fire: 0, moon: 0, gold: 0 };
  const evLv = { fire: evoLevel('fire'), moon: evoLevel('moon'), gold: evoLevel('gold') };
  set('#pmEvo', '🥩 매운 구이 ×' + (evo.fire || 0) + ' → 🔥 불꽃 오라 Lv.' + evLv.fire + ' · 🌙 달빛 수프 ×' + (evo.moon || 0) + ' → 🌙 달빛 오라 Lv.' + evLv.moon + ' · 🍔 황금버거 ×' + (evo.gold || 0) + ' → ✨ 황금 오라 Lv.' + evLv.gold + ' · 공격 +' + ((evLv.fire + evLv.moon + evLv.gold) * 4) + '%');
  const bag = GAME.dishBag || { golden: 0, spicy: 0, moon: 0 };
  document.querySelectorAll('#pmDishRow [data-dish-feed]').forEach(b => { const k = b.dataset.dishFeed; const n = k === 'golden' ? bag.golden : k === 'spicy' ? bag.spicy : bag.moon; b.textContent = (k === 'golden' ? '🍔 황금버거' : k === 'spicy' ? '🔥 매운 구이' : '🌙 달빛 수프') + ' 먹이기 (' + (n || 0) + ')'; b.disabled = !n; });
  const sw = $('#pmSwap');
  if (sw) {
    sw.innerHTML = (GAME.captured || []).slice(0, 12).map(c => '<button type="button" data-pms="' + c.id + '" class="' + ((GAME.party || []).indexOf(c.id) >= 0 ? 'on' : '') + '">' + (c.shiny ? '✨' : '') + (GAME.petNames && GAME.petNames[c.id] || c.name) + '</button>').join('') || '<small>보관 중인 펫이 없어요</small>';
    sw.querySelectorAll('[data-pms]').forEach(b => b.addEventListener('click', () => { setMainPet(+b.dataset.pms); renderPetModal(); renderPetBar(); }));
  }
}
function evoLevel(kind){ try { return Math.floor((GAME.petElem[kind] || 0) / 3); } catch (e) { return 0; } }
function feedPetDish(kind){
  const p = pets[0]; if (!p) return false;
  if (!GAME.dishBag) GAME.dishBag = { golden: 0, spicy: 0, moon: 0 };
  const k = kind === 'golden' ? 'golden' : kind === 'spicy' ? 'spicy' : 'moon';
  if ((GAME.dishBag[k] || 0) <= 0) { toast('🍳 먼저 보물 쿡 주방에서 요리를 만들어 오세요!'); return false; }
  GAME.dishBag[k]--;
  GAME.petHunger[p.id] = 100; p.bond = clamp(p.bond + 12, 0, 100); setBond(p.id, p.bond);
  const elem = k === 'golden' ? 'gold' : k === 'spicy' ? 'fire' : 'moon';
  if (!GAME.petElem) GAME.petElem = { fire: 0, moon: 0, gold: 0 };
  const before = evoLevel(elem); GAME.petElem[elem]++; const after = evoLevel(elem);
  const gx = p.pos.x, gz = p.pos.y;
  if (k === 'golden') { p.flipT = 0.9; spawnBurst(gx, 1.1, gz, 0xffe08a, { count: 26, speed: 4.2, up: 3.2, dur: 0.9, size: 0.24 }); spawnRing(gx, gz, { color: 0xffe08a, r0: 0.3, r1: 2.2, dur: 0.5, opacity: 0.95 }); popEmote(p.group, 'sparkle', { offY: 1.5, dur: 1.6 }); try { Sfx.panFlip && Sfx.panFlip(); Sfx.petHappy && Sfx.petHappy(); Sfx.voice && Sfx.voice('cheer', { vol: 0.85, gap: 0 }); } catch (e) {} toast('🍔 ' + petDisplayName(p) + ' 뒤집기 만점! 신난다!'); }
  else if (k === 'spicy') { for (let i = 0; i < 5; i++) spawnPuff(gx + Math.sin(p.group.rotation.y) * (0.5 + i * 0.25), 0.9 + i * 0.05, gz + Math.cos(p.group.rotation.y) * (0.5 + i * 0.25), { count: 2, size: 0.42 + i * 0.08, color: i < 2 ? 0xff7a2e : 0xffc46b, opacity: 0.65, dur: 0.6, grow: 2.8, vy: 0.7, tex: (typeof VFX_TEX !== 'undefined' && VFX_TEX.flame_02) || null }); popEmote(p.group, 'fire', { offY: 1.5, dur: 1.6 }); try { Sfx.fire && Sfx.fire(); Sfx.voice && Sfx.voice('hurt', { vol: 0.6, gap: 0 }); } catch (e) {} toast('🔥 ' + petDisplayName(p) + ' 매운맛에 불을 뿜었다!!'); }
  else { p.danceT = 1.8; popEmote(p.group, 'zzz', { offY: 1.55, dur: 2.2 }); spawnRing(gx, gz, { color: 0x9fe0ff, r0: 0.3, r1: 2.0, dur: 0.6, opacity: 0.85 }); try { Sfx.rest && Sfx.rest(); } catch (e) {} toast('🌙 ' + petDisplayName(p) + ' 달빛 수프를 먹고 몽글몽글 졸린다…'); }
  if (after > before) { p.evo = after; v79PetAura(p); banner('✨ ' + petDisplayName(p) + ' ' + ({ fire: '불꽃', moon: '달빛', gold: '황금' }[elem]) + ' 오라 Lv.' + after + ' 각성! (공격 +4%)', 'shiny'); try { Sfx.forgeSuccess && Sfx.forgeSuccess(); } catch (e) {} }
  updateHUD(); saveGame(); renderPetBar(); return true;
}
function v79PetAura(p){
  try {
    if (!p || !p.group) return;
    const ev = { fire: evoLevel('fire'), moon: evoLevel('moon'), gold: evoLevel('gold') };
    let top = 'gold', lv = 0; Object.keys(ev).forEach(k => { if (ev[k] > lv) { lv = ev[k]; top = k; } });
    if (!lv) return;
    if (!p.aura) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(1.9); sp.position.y = 0.5; p.group.add(sp);
      p.aura = { sp };
    }
    const col = top === 'fire' ? 0xff7a3a : top === 'moon' ? 0x8fd8ff : 0xffd45e;
    p.aura.sp.material.color.setHex(col); p.aura.sp.material.opacity = Math.min(0.85, 0.35 + lv * 0.12); p.aura.sp.scale.setScalar(1.7 + lv * 0.25);
    p.evoBonus = 1 + (ev.fire + ev.moon + ev.gold) * 0.04;
  } catch (e) {}
}
function petSay(p, text, dur){ if (!p) return; try { if (p.group && (p.sayT || 0) <= 0.05) popEmote(p.group, /흥|삐|싫|저쪽/.test(text || '') ? 'anger' : 'sparkle', { offY: 1.55, dur: 1.5 }); } catch (e) {} p.sayT = dur || 1.8; p.sayText = text; }
function setPetEmissive(p, hex, inten){ if (!p || !p.mats) return; p.mats.forEach(m => { if (m.emissive) { if (hex == null) { m.emissive.setHex(p.ent && p.ent.shiny ? 0xffc23a : 0x000000); m.emissiveIntensity = p.ent && p.ent.shiny ? 0.4 : 1; } else { m.emissive.setHex(hex); m.emissiveIntensity = inten == null ? 0.55 : inten; } } }); }
function forgivePet(p, text){
  if (!p) return;
  p.betrayed = false; p.sulkT = 0; p.whineT = 0; p.bond = clamp(p.bond + 20, 0, 100); setBond(p.id, p.bond);
  setPetEmissive(p, null);
  petSay(p, text || '죄송해요 ㅠㅠ', 2.4); Sfx.petHappy();
  spawnBurst(p.group.position.x, 1.2 + (p.giant ? 1.4 : 0), p.group.position.z, 0xff8ab0, { count: 16, speed: 2.6, up: 2.2, dur: 0.8, size: 0.22 });
  renderPetBar();
}
function petPlay(){
  const p = pets[0]; if (!p) { toast('함께할 펫이 없어요!'); return; }
  if (p.betrayed || p.sulkT > 0 || p.bond < 35) { forgivePet(p, '죄송해요 ㅠㅠ …기분 풀렸어!'); toast('🐾 ' + p.ent.name + '와 화해!'); saveGame(); return; }
  p.bond = clamp(p.bond + 5, 0, 100); setBond(p.id, p.bond);
  const r = Math.random();
  if (r < 0.34) { p.danceT = 1.8; petSay(p, '🎵 신난다~', 1.8); }
  else if (r < 0.67) { petSay(p, '헤헤 좋아!', 1.8); }
  else { p.bond = clamp(p.bond - 2, 0, 100); petSay(p, '으앙… 지금은 싫어!', 1.6); }
  Sfx.petHappy();
  for (let i = 0; i < 5; i++) spawnBurst(p.group.position.x + rand(-0.4, 0.4), 1.3 + (p.giant ? 1.5 : 0), p.group.position.z + rand(-0.4, 0.4), 0xff8ab0, { count: 2, speed: 1.2, up: 1.4, dur: 0.8, size: 0.24 });
  renderPetBar(); saveGame();
}
function petBonk(){
  const p = pets[0]; if (!p) { toast('함께할 펫이 없어요!'); return; }
  if (p.betrayed || p.sulkT > 0 || p.bond < 35) { forgivePet(p, '죄송해요 ㅠㅠ'); toast('🫶 꿀밤 한 대로 화해!'); saveGame(); return; }
  Sfx.bonk();
  const r = Math.random();
  if (r < 0.4) { p.bond = clamp(p.bond - 3, 0, 100); petSay(p, '앗! 뭐야~ 😤', 1.6); toast('😤 ' + p.ent.name + '가 토라졌다…'); }
  else { p.bond = clamp(p.bond + 3, 0, 100); p.danceT = 1.4; petSay(p, '🍬 꿀밤 달달~', 1.6); }
  setBond(p.id, p.bond); renderPetBar(); saveGame();
}
function feedMainPet(){
  const p = pets[0]; if (!p) return;
  if ((GAME.items.petSnack || 0) <= 0) { toast('펫 별미 간식이 없어요! (제작 탭에서 만들 수 있어요)'); return false; }
  GAME.items.petSnack--;
  GAME.petHunger[p.id] = 100; p.bond = clamp(p.bond + 8, 0, 100); setBond(p.id, p.bond); p.hp = p.maxHp || 100;
  forgivePet(p, '냠냠! 고마워~ ✨');
  try { Sfx.petHappy && Sfx.petHappy(); Sfx.voice && Sfx.voice('cheer', { vol: 0.85, gap: 0 }); } catch (e) {}
  toast('🍖 ' + p.ent.name + '가 맛있게 먹었다! 친밀도 UP');
  saveGame(); return true;
}
function castPetSkillFor(p){
  if (!p || !p.group) return;
  const px = p.group.position.x, pz = p.group.position.z;
  if (p.elem === 'heal') {
    if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + 14); updateHpUI(); spawnBurst(player.pos.x, 1.2, player.pos.z, 0x8ff0a0, { count: 18, speed: 2.2, up: 2.0, dur: 0.8, size: 0.22 }); spawnRing(player.pos.x, player.pos.z, { color: 0x8ff0a0, r0: 0.4, r1: 2.0, dur: 0.6, opacity: 0.9 }); Sfx.rest(); spawnDamage(player.pos.x, 2.1, player.pos.z, '+14', 'dodge'); }
  } else if (p.elem === 'fire') {
    const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror);
    let best = null, bd = 10; list.forEach(e => { const d = Math.hypot(e.pos.x - px, e.pos.y - pz); if (d < bd) { bd = d; best = e; } });
    if (best) { best.takeHit(20 + GAME.level * 3, { x: 0, z: 0 }, 2, false); spawnElementVFX('fire', best.pos.x, 1.2, best.pos.y, false); spawnDamage(best.pos.x, 1.8 + best.height * 0.6, best.pos.y, '🔥', 'skill'); }
  } else if (p.elem === 'ice') {
    let n = 0; getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured' || e.mirror) return; if (Math.hypot(e.pos.x - px, e.pos.y - pz) < 6.5) { e.slowT = 2.5; n++; spawnElementVFX('ice', e.pos.x, 0.9, e.pos.y, false); } });
    if (n) toast('❄️ ' + p.ent.name + ' 냉기 — 적 둔화!');
  } else if (p.elem === 'lightning') {
    const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror && Math.hypot(e.pos.x - px, e.pos.y - pz) < 9).slice(0, 3);
    list.forEach(e => { e.takeHit(16 + GAME.level * 3, { x: 0, z: 0 }, 1.5, false); e.slowT = Math.max(e.slowT || 0, 1.8); spawnElementVFX('lightning', e.pos.x, 1.0, e.pos.y, false); spawnDamage(e.pos.x, 1.8 + e.height * 0.6, e.pos.y, '⚡', ''); });
    if (list.length) Sfx.gem();
  } else {
    const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror);
    let best = null, bd = 7; list.forEach(e => { const d = Math.hypot(e.pos.x - px, e.pos.y - pz); if (d < bd) { bd = d; best = e; } });
    if (best) { spawnPuff(best.pos.x, 0.9, best.pos.y, { count: 8, size: 0.7, color: 0xd8c8b8, opacity: 0.5, dur: 0.7, grow: 3.2 }); best.slowT = 1.8; if (best.state === 'chase') { best.state = 'idle'; best.wanderT = 1.6; } toast('💨 ' + p.ent.name + ' 연막 — 적 혼란!'); }
  }
  addUlt(3);
}
function updatePets(dt, t){
  if (!pets.length) return;
  const back = player.facing + Math.PI;
  const bx = Math.sin(back), bz = Math.cos(back), rx = Math.cos(back), rz = -Math.sin(back);
  for (let i = 0; i < pets.length; i++) {
    const p = pets[i];
    p.group.visible = !inHouse;
    if (p.labelEl) p.labelEl.style.display = inHouse ? 'none' : 'block';
    if (inHouse) continue;
    // 감정/친밀도
    p.bond -= dt * 0.055; setBond(p.id, p.bond);
    if ((GAME.petHunger[p.id] == null)) GAME.petHunger[p.id] = 70;
    GAME.petHunger[p.id] = clamp(GAME.petHunger[p.id] - dt * 0.22, 0, 100);
    if (p.sayT > 0) p.sayT -= dt;
    if (p.flipT > 0) { p.flipT -= dt; const fk = 1 - clamp(p.flipT / 0.9, 0, 1); p.group.position.y = Math.sin(fk * Math.PI) * 1.25; p.group.rotation.x = fk * TAU; if (p.flipT <= 0) { p.group.rotation.x = 0; } }
    if (p.follow === false && !p.betrayed && !p.assist) { /* 대기 모드: 제자리에 머문다 */ }
    if (p.danceT > 0) p.danceT -= dt;
    if (p.sulkT > 0) { p.sulkT -= dt; if (p.sulkT <= 0 && p.betrayed) { const steal = Math.min(GAME.coins, Math.round(rand(10, 22))); if (steal > 0) { GAME.coins -= steal; toast('🦹 ' + p.ent.name + '가 코인 ' + steal + '개를 훔쳐 갔다…!'); updateHUD(); } p.betrayed = false; p.sulkT = 6; petSay(p, '히히 코인 냠냠! 흥!', 2.2); setPetEmissive(p, null); renderPetBar(); } }
    if (p.betrayed && p.sulkT <= 0) p.sulkT = 0.1;
    if (!p.betrayed && p.sulkT <= 0 && p.bond < 24 && Math.random() < dt * 0.5) {
      p.betrayed = true; p.sulkT = 8; petSay(p, '흥! 저쪽 편 할 거야!', 2.8); toast('💔 ' + p.ent.name + '가 삐져서 배신 모드! (간식이나 꿀밤으로 달래 주세요)');
      setPetEmissive(p, 0xff3d4d, 0.6); Sfx.petWhine(); renderPetBar();
    }
    if (!p.betrayed && p.bond < 48 && p.sayT <= 0 && Math.random() < dt * 0.14) { p.whineT = 2.2; petSay(p, pick(['배고파...', '나도 놀아줘!', '심심해…', '간식 줘~']), 2.0); Sfx.petWhine(); }
    if (p.whineT > 0) p.whineT -= dt;
    // v7.3 전투 지원: 가까운 적에게 대시해 공격 + 가끔 짧은 감탄사
    p.atkCd = Math.max(0, (p.atkCd || 0) - dt);
    p.chatT = (p.chatT == null ? 6 : p.chatT) - dt;
    if (p.chatT <= 0) { p.chatT = 9 + Math.random() * 10; if (!p.betrayed && p.sayT <= 0 && Math.random() < 0.7) petSay(p, pick(['배고파!', '내 거야!', '우당탕!', '한입만!', '따라와!', '냠냠!']), 1.9); }
    if (p.assist && (p.assist.state === 'dead' || p.assist.state === 'captured')) p.assist = null;
    if (!p.betrayed && !p.assist && p.atkCd <= 0 && ridingPet !== p && player.state !== 'down') {
      let tgt = null, td = 6.8;
      getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured' || e.mirror) return; const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z); if (d < td) { td = d; tgt = e; } });
      if (tgt) { p.assist = tgt; p.atkCd = 2.4 + Math.random(); }
    }
    // 위치: 탈것이면 플레이어 위치, 아니면 뒤쪽 슬롯 (지원 중이면 적에게 대시)
    let tx, tz, dashing = false;
    if (ridingPet === p) { tx = player.pos.x + Math.sin(player.facing) * 0.25; tz = player.pos.z + Math.cos(player.facing) * 0.25; p.pos.x = lerp(p.pos.x, tx, Math.min(1, dt * 14)); p.pos.y = lerp(p.pos.y, tz, Math.min(1, dt * 14)); }
    else if (p.assist && !p.betrayed) {
      dashing = true;
      tx = p.assist.pos.x - Math.sin(player.facing) * 0.7; tz = p.assist.pos.y - Math.cos(player.facing) * 0.7;
      p.pos.x = lerp(p.pos.x, tx, Math.min(1, dt * 9.5)); p.pos.y = lerp(p.pos.y, tz, Math.min(1, dt * 9.5));
      const ad = Math.hypot(p.assist.pos.x - p.pos.x, p.assist.pos.y - p.pos.y);
      if (ad < 1.6 && p.atkCd > 1.0) {
        const dmg = Math.round((9 + GAME.level * 2) * (p.giant ? 1.6 : 1) * (p.evoBonus || 1));
        p.assist.takeHit(dmg, { x: Math.sin(player.facing), z: Math.cos(player.facing) }, p.giant ? 2.4 : 1.3, false);
        spawnDamage(p.assist.pos.x, 1.5 + p.assist.height * 0.7, p.assist.pos.y, String(dmg), '');
        spawnBurst(p.assist.pos.x, 1.0, p.assist.pos.y, 0xffe0a0, { count: 10, speed: 3.0, up: 1.6, dur: 0.4, size: 0.2 });
        petSay(p, pick(['우당탕!', '받아라!', '냠!', '내 거야!']), 1.2);
        p.atkCd = 1.4; p.assist = null; addUlt(1.2);
      }
    }
    else if (p.follow === false) { tx = p.pos.x; tz = p.pos.y; }
    else {
      const dist = p.giant ? 1.4 : (i === 2 ? 0.9 : 0.2);
      const sideOff = p.giant ? -3.0 : (i === 0 ? -1.55 : i === 1 ? 1.55 : 0);
      tx = player.pos.x + bx * dist + rx * sideOff; tz = player.pos.z + bz * dist + rz * sideOff;
      p.pos.x = lerp(p.pos.x, tx, Math.min(1, dt * (p.giant ? 3.2 : 4.4))); p.pos.y = lerp(p.pos.y, tz, Math.min(1, dt * (p.giant ? 3.2 : 4.4)));
    }
    const mdx = tx - p.pos.x, mdz = tz - p.pos.y; const moving = Math.hypot(mdx, mdz) > 0.18 || dashing;
    p.bob += dt * (p.giant ? 0.8 : 1.0);
    const giantY = p.giant ? 0 : Math.sin(p.bob * 3) * 0.1 + 0.06;
    const squash = p.whineT > 0 ? 0.78 : 1;
    p.group.userData.v79Pet = true; p.group.position.set(p.pos.x, groundY(p.pos.x, p.pos.y) + giantY + (ridingPet === p ? 0 : 0.02), p.pos.y);
    p.group.scale.set(1, squash + (p.danceT > 0 ? 0.06 * Math.sin(t * 16) : 0), 1);
    if (p.danceT > 0) p.group.rotation.y = t * 7;
    else if (p.assist && !p.betrayed) p.group.rotation.y = Math.atan2(p.assist.pos.x - p.pos.x || Math.sin(player.facing), p.assist.pos.y - p.pos.y || Math.cos(player.facing));
    else if (ridingPet === p || moving) p.group.rotation.y = Math.atan2(player.pos.x - p.pos.x || Math.sin(player.facing), player.pos.z - p.pos.y || Math.cos(player.facing));
    const a = p.actions; const want = (moving || ridingPet === p) ? (a.run || a.walk || a.idle) : a.idle;
    if (want && p._cur !== want) { if (p._cur) p._cur.fadeOut(0.15); want.reset().fadeIn(0.15).play(); p._cur = want; }
    p.mixer.update(dt);
    if (ridingPet === p && p.mythic && Math.random() < dt * 22) spawnPuff(p.pos.x, 0.4, p.pos.y, { count: 1, size: 0.5, color: 0xff8ad0, opacity: 0.55, dur: 0.5, grow: 2.6, vy: 0.9 });
    if (p.mythic) { const mh = (t * 0.22 + i * 0.13) % 1; p.mats.forEach(mm => { if (mm.emissive) { mm.emissive.setHSL(mh, 0.85, 0.55); mm.emissiveIntensity = 0.42 + 0.14 * Math.sin(t * 5); } mm.color.setHSL((mh + 0.35) % 1, 0.6, 0.74); }); p.trailT -= dt; if (p.trailT <= 0) { p.trailT = 0.09; spawnBurst(p.pos.x, 0.5 + p.height * 0.5, p.pos.y, new THREE.Color().setHSL(mh, 0.9, 0.68).getHex(), { count: 2, speed: 0.7, up: 0.9, dur: 0.55, size: 0.2, grav: -0.3 }); } }
    if (p.orbit && p.orbit.length) p.orbit.forEach((sp, k) => { const oa = t * 2.4 + k * Math.PI * 2 / p.orbit.length; sp.position.set(Math.cos(oa) * 0.34, p.height * 0.82 + Math.sin(t * 4 + k) * 0.08, Math.sin(oa) * 0.34); });
    // 스킬
    p.cd -= dt;
    const pd = Math.hypot(player.pos.x - p.pos.x, player.pos.z - p.pos.y);
    if (p.cd <= 0 && !p.betrayed && player.state !== 'down' && pd < 20) { p.cd = 5.6 + i * 0.6; castPetSkillFor(p); }
    // 라벨/말풍선
    if (p.sayT > 0 && p.sayText) {
      const sp = project(p.pos.x, (p.giant ? p.height * 1.5 : p.height + 0.45) + 1.0, p.pos.y);
      if (p.labelEl && sp.visible) { p.labelEl.textContent = p.sayText; p.labelEl.style.opacity = '1'; p.labelEl.style.transform = 'translate(' + sp.x + 'px,' + sp.y + 'px) translate(-50%,-100%)'; }
    } else if (p.labelEl) {
      const pp = project(p.pos.x, (p.giant ? p.height * 1.5 : p.height + 0.42), p.pos.y);
      if (pp.visible && pd < 26) { p.labelEl.style.opacity = '1'; p.labelEl.style.transform = 'translate(' + pp.x + 'px,' + pp.y + 'px) translate(-50%,-100%)'; }
      else p.labelEl.style.opacity = '0';
    }
  }
  // 시너지
  if (pets.length >= 2) {
    for (const s of synergy.pairs) {
      if (s.id === 'firePlant') {
        synergy.t1 -= dt;
        if (synergy.t1 <= 0) { synergy.t1 = 6.5; const cx = player.pos.x, cz = player.pos.z; let n = 0; getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured' || e.mirror) return; if (Math.hypot(e.pos.x - cx, e.pos.y - cz) < 6) { e.takeHit(16 + GAME.level * 2, { x: 0, z: 0 }, 2, false); e.slowT = Math.max(e.slowT || 0, 1); spawnElementVFX('fire', e.pos.x, 1.0, e.pos.y, false); n++; } }); if (n) { spawnRing(cx, cz, { color: 0xff7a2e, r0: 0.5, r1: 5.5, dur: 0.6, opacity: 0.9 }); Sfx.fire(); toast('🔥 불+풀 시너지 — 불꽃 회오리!'); addUlt(4); } }
      } else if (s.id === 'iceLight') {
        synergy.t2 -= dt;
        if (synergy.t2 <= 0) { synergy.t2 = 6.0; let n = 0; getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured' || e.mirror) return; if ((e.slowT || 0) > 0 && Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z) < 9) { e.takeHit(18 + GAME.level * 2, { x: 0, z: 0 }, 1, false); spawnElementVFX('lightning', e.pos.x, 1.0, e.pos.y, false); n++; } }); if (n) { Sfx.gem(); toast('⚡ 얼음+번개 시너지 — 감전!'); addUlt(4); } }
      }
    }
  }
}
function updatePet(dt, t){ updatePets(dt, t); }
function addUlt(n){ GAME.ultGauge = clamp((GAME.ultGauge || 0) + n, 0, 100); updateUltUI(); }
function updateUltUI(){
  const b = $('#btnUlt'); if (!b) return;
  const ready = (GAME.ultGauge || 0) >= 100 && pets.length > 0;
  b.classList.toggle('show', ready);
  const fill = b.querySelector('.ult-fill'); if (fill) fill.style.height = (GAME.ultGauge || 0) + '%';
  const lb = b.querySelector('.ult-label'); if (lb) lb.textContent = ready ? '총공격!' : Math.floor(GAME.ultGauge || 0) + '%';
}
function useUlt(){
  if ((GAME.ultGauge || 0) < 100 || !pets.length) { toast('필살기 게이지가 아직 부족해요!'); return false; }
  GAME.ultGauge = 0; updateUltUI();
  banner('🍳 펫 셰프 총공격! — 쾅!!', 'shiny'); Sfx.ult(); vibrate([40, 30, 80]);
  camPunch = Math.max(camPunch, 1.9); slowMoT = Math.max(slowMoT, 0.24);
  try { cookSpeedLines(true); comicBang('쾅!!'); } catch (e) {}
  try { spawnKenneySprite(VFX_TEX && (VFX_TEX.flare_01 || VFX_TEX.star_08), player.pos.x, 1.4, player.pos.z, 5.0, 0xffe08a, 0.42); } catch (e) {}
  const enemiesAlive = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror);
  pets.forEach((p, i) => {
    const gx = p.group.position.x, gz = p.group.position.z;
    spawnBeam(gx, gz, p.elem === 'fire' ? 0xff7a2e : p.elem === 'ice' ? 0x8fe6ff : p.elem === 'lightning' ? 0xffe46a : p.elem === 'heal' ? 0x8ff0a0 : 0xffd45e, { dur: 1.2, r: 0.35 });
    spawnRing(gx, gz, { color: 0xffe08a, r0: 0.4, r1: 4.6, dur: 0.6, opacity: 0.95 });
  });
  let hits = 0;
  enemiesAlive.forEach(e => {
    if (Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z) > 13) return;
    const dmg = Math.round((55 + GAME.level * 6) * (1 + pets.length * 0.22));
    e.takeHit(dmg, { x: 0, z: 0 }, 4.5, true);
    spawnDamage(e.pos.x, 1.6 + e.height * 0.8, e.pos.y, String(dmg), 'crit');
    spawnElementVFX(pets[0].elem, e.pos.x, 1.1, e.pos.y, true);
    hits++;
  });
  addUlt(0); saveGame();
  toast('⚔️ 용사단 총공격! ' + hits + '마리 명중');
  return true;
}
function toggleMount(){
  if (ridingPet) { dismount(); return false; }
  const m = pets[0];
  if (!m || !m.giant) { toast('거대 펫(드래곤·예티·바위 거인)만 탈 수 있어요!'); return false; }
  ridingPet = m; cam.dist = Math.min(zoomMax(), Math.max(cam.dist, 14.5));
  banner('🐲 ' + m.ent.name + ' 탑승! 오픈월드 질주!', 'shiny'); Sfx.jump(); vibrate([14, 24, 14]);
  if (m.key === 'dragon') spawnBeam(player.pos.x, player.pos.z, 0xff7a2e, { dur: 1.0, r: 0.5 });
  renderPetBar(); return true;
}
function dismount(){
  if (!ridingPet) return false;
  ridingPet = null; player.y = 0; cam.dist = Math.min(cam.dist, 12.4); toast('펫에서 내렸어요'); renderPetBar(); return true;
}

function distToPlayer(x, z){ return Math.hypot(player.pos.x - x, player.pos.z - z); }

function refreshWorkers(){
  workers.forEach(w => { if (w.group) { actorGroup.remove(w.group); } if (w.bubbleEl && w.bubbleEl.parentNode) w.bubbleEl.parentNode.removeChild(w.bubbleEl); });
  workers.length = 0;
  GAME.workers = GAME.workers.filter(id => GAME.captured.some(c => c.id === id));
  GAME.workers.slice(0, 6).forEach((id, i) => {
    const ent = GAME.captured.find(c => c.id === id); if (!ent) return;
    const mm = makeMiniMonster(ent.key, 0.72); if (!mm) return;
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
    if (w.produceT <= 0) {
      w.produceT = 8 + Math.random() * 5;
      if (workerFarmHelp(w)) { w.bubble = null; }
      else if (!w.bubble) {
        const r = Math.random();
        w.bubble = r < 0.56 ? { type: 'coin', icon: '🪙', amt: Math.round(rand(8, 20)) } : r < 0.82 ? { type: 'berry', icon: '🍓', amt: 1 } : r < 0.94 ? { type: 'stone', icon: '💎', amt: 1 } : { type: 'seed', icon: '🌱', amt: 1 };
      }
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
      const p = project(w.group.position.x, petMeta(w.key).h * 0.62 + 0.7, w.group.position.z);
      if (p.visible) { w.bubbleEl.style.display = 'block'; w.bubbleEl.textContent = w.bubble.icon; w.bubbleEl.style.transform = 'translate(' + p.x + 'px,' + (p.y - 10 + Math.sin(t * 3 + w.bob) * 4) + 'px) translate(-50%,-100%)'; } else w.bubbleEl.style.display = 'none';
    } else w.bubbleEl.style.display = 'none';
  });
}
function harvestWorker(w){
  if (!w || !w.bubble) return false;
  const b = w.bubble; w.bubble = null; w.produceT = 7 + Math.random() * 4;
  if (b.type === 'coin') { GAME.coins += b.amt; toast('🪙 +' + b.amt + ' 수확!'); }
  else if (b.type === 'berry') { GAME.berries += b.amt; toast('🍓 열매 +' + b.amt + ' 수확!'); }
  else if (b.type === 'seed') { const sd = pick(['carrot', 'strawberry', 'goldenPumpkin', 'moonflower']); GAME.seeds[sd] = (GAME.seeds[sd] || 0) + 1; toast('🌱 ' + (V6L.ITEM_NAME[sd] || '씨앗') + ' 씨앗 +1 수확!'); }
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
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true;
    // v7.4: 피부·얼굴·머리는 원래 색 유지, 의상만 은은하게(0.42) 물들여 하얗게 뜨지 않게
    if (!o.material.userData.v7base) o.material.userData.v7base = o.material.color.clone();
    const nm = o.material.name || '';
    if (!/^(skin|face|hair|eye|eyes)$/i.test(nm)) { const tc = new THREE.Color(tintHex || '#ffffff').convertSRGBToLinear(); o.material.color.copy(o.material.userData.v7base).lerp(tc, 0.42); }
  } } });
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); g.rotation.y = ry || 0; actorGroup.add(g);
  const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
  const idleClip = byName['Idle']; const act = idleClip ? mixer.clipAction(idleClip) : null; if (act) act.play();
  const labelEl = document.createElement('div'); labelEl.className = 'rlabel'; labelEl.innerHTML = '<span class="em">' + icon + '</span>' + name; $('#bars').appendChild(labelEl);
  let markEl = null; const MK = { villager: '!', smith: '!', merchant: '?', philosopher: '?' };
  if (MK[id]) { markEl = document.createElement('div'); markEl.className = 'npc-mark' + (MK[id] === '?' ? ' q' : ' e'); markEl.textContent = MK[id]; markEl.style.opacity = '0'; $('#bars').appendChild(markEl); }
  const n = { id, name, icon, x, z, group: g, mixer, labelEl, markEl, r: 1.9, active: true, baseRy: ry || 0, ph: Math.random() * 6, waveT: 0 };
  CIRCLES.push({ x, z, r: 0.42 });
  npcs.push(n); return n;
}
let nightMerchant = null, thiefManager = null;
function buildNPCs(){
  makeNpc('villager', '주민 미나', '🧑‍🌾', 'rogue_hooded', '#d8f0c0', 3.2, 3.6, -2.2, 0.92);
  makeNpc('merchant', '상인 노리스', '🧺', 'mage', '#ffe2b8', 10.4, 1.2, -1.2, 0.88);
  makeNpc('smith', '대장장이 그렌', '🔨', 'barbarian', '#e0c2a0', -9.0, 1.6, 1.4, 0.95);
  makeNpc('philosopher', '양파 마법사', '🧅', 'mage', '#d8c2ff', -1.2, 4.4, 2.6, 0.86);
  nightMerchant = makeNpc('nightMerchant', '밤의 암상인', '🕯️', 'rogue_hooded', '#8a7ab0', -8.4, 8.2, 1.0, 0.9);
  if (nightMerchant) { nightMerchant.active = false; nightMerchant.group.visible = false; nightMerchant.labelEl.style.display = 'none'; }
  thiefManager = makeNpc('thiefManager', '일꾼 관리인', '🦹', 'rogue_hooded', '#8a9ab0', -4.6, 15.2, 0.8, 0.92);
  if (thiefManager) { const on = !!(GAME.story && GAME.story.flags && GAME.story.flags.thiefReformed); thiefManager.active = on; thiefManager.group.visible = on && !inHouse; if (!on) thiefManager.labelEl.style.display = 'none'; }
}
function updateNPCs(dt, t){
  npcs.forEach(n => {
    const vis = n.active && !inHouse; n.group.visible = vis;
    if (n.mixer) n.mixer.update(dt);
    if (!vis) { n.labelEl.style.opacity = '0'; if (n.markEl) n.markEl.style.opacity = '0'; return; }
    const pd = distToPlayer(n.x, n.z);
    // v7.3 NPC 생동감: 호흡 · 좌우로 고개 돌림 · 가까우면 가끔 손 흔들기
    const br = 1 + Math.sin(t * 1.7 + n.ph) * 0.018;
    n.group.scale.set(1, br, 1);
    if (n.waveT > 0) {
      n.waveT -= dt; n.group.position.y = Math.abs(Math.sin(t * 9)) * 0.16;
      n.group.rotation.y = Math.atan2(player.pos.x - n.x, player.pos.z - n.z);
      if (n.waveT <= 0) n.group.position.y = 0;
    } else {
      n.group.rotation.y = n.baseRy + Math.sin(t * 0.45 + n.ph) * 0.3;
      if (pd < 7 && Math.random() < dt * 0.22) n.waveT = 0.9;
    }
    const p = project(n.x, 2.45, n.z);
    if (p.visible && pd < 7.5) { n.labelEl.style.opacity = '1'; n.labelEl.style.transform = 'translate(' + p.x + 'px,' + (p.y + Math.sin(t * 2 + n.x) * 3) + 'px) translate(-50%,-100%)'; }
    else n.labelEl.style.opacity = '0';
    if (n.markEl) {
      const mp = project(n.x, 3.05 + Math.sin(t * 2.6 + n.ph) * 0.1, n.z);
      if (mp.visible && pd < 32 && pd >= 7.5) { n.markEl.style.opacity = '1'; n.markEl.style.transform = 'translate(' + mp.x + 'px,' + mp.y + 'px) translate(-50%,-100%)'; }
      else n.markEl.style.opacity = '0';
    }
  });
}

/* ---------------------------------------------------------------- 도둑! (잡으면 보물 주머니) */
const thief = { active: false, group: null, model: null, mixer: null, actions: null, pos: new THREE.Vector2(), target: null, state: 'sneak', t: 0, labelEl: null, bagEl: null, spawnT: 16 };
function spawnThief(){
  if (thief.active || inHouse || defense.active) return;
  const tpl = LIB.heroes.rogue_hooded; if (!tpl) return;
  const m = cloneModel(tpl); const s = 0.8; m.scale.setScalar(s); const box = new THREE.Box3().setFromObject(m); m.position.y = -box.min.y;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; o.material.color.copy(new THREE.Color('#5a4a6a').convertSRGBToLinear()); } } });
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
  const coins = Math.round((rand(45, 85) + GAME.level * 6) * (GAME.buffs && GAME.buffs.goldT > 0 ? 1.3 : 1)), orbs = 1 + (Math.random() < 0.4 ? 1 : 0);
  GAME.coins += coins; GAME.orbs += orbs; addExp(24); addUlt(6);
  const fl = GAME.story.flags; fl.thiefCatches = (fl.thiefCatches || 0) + 1;
  banner('🦹 도둑 체포! 보물 주머니 +' + coins + '🪙 +구슬' + orbs, 'shiny');
  Sfx.coin(); Sfx.gem(); vibrate([18, 40, 22]);
  spawnBurst(gx, 1.0, gz, 0xffd45e, { count: 30, speed: 5, up: 2.6 }); spawnRing(gx, gz, { color: 0xffd45e, r0: 0.4, r1: 2.8, dur: 0.6, opacity: 0.95 }); spawnBeam(gx, gz, 0xffd45e, { dur: 1.4, r: 0.4 });
  spawnLootDrop(gx, gz, 'rare', makeLootPayload('rare'));
  if (fl.thiefCatches >= 3 && !fl.thiefReformed) {
    fl.thiefReformed = true;
    if (thiefManager) { thiefManager.active = true; thiefManager.group.visible = !inHouse; }
    banner('🦹 ' + V6ST.NPC.thief.reformed, 'shiny'); Sfx.forgeSuccess();
    toast('🦹 도둑이 마을 일꾼 관리인으로 개과천선! (마당 근처에 등장)');
  } else if (fl.thiefCatches < 3) toast(V6ST.NPC.thief.caughtLines[fl.thiefCatches - 1] || '');
  updateHUD(); advanceMission('thief'); storyEvent('thief', 1);
  if (eventThiefLeft > 0) { eventThiefLeft--; setTimeout(() => { if (!thief.active && !inHouse) spawnThief(); }, 900); }
  saveGame();
}

/* ---------------------------------------------------------------- 내 집 (실내 토글) *//* ---------------------------------------------------------------- 내 집 (실내 토글) */
let inHouse = false, interiorKind = 'house';
const roomGroups = {};            // shop / forge / dungeon (house stays interiorGroup)
const ROOM_HOTSPOTS = { house: HOUSE_HOTSPOTS, shop: [], forge: [], dungeon: [] };
const ROOM_LABEL = { house: '내 집', shop: '마을 상점', forge: '대장간', dungeon: '고대 던전', tavern: '보물 쿡 주방' };
let dungeonChestOpen = false, dungeonArena = null, dungeonFlames = [], dungeonChestRing = null;
function enterHouse(){ enterRoom('house'); }
function enterRoom(kind){
  if (kind !== 'shop' && kind !== 'forge' && kind !== 'dungeon' && kind !== 'house' && kind !== 'tavern') kind = 'house';
  if (inHouse && interiorKind === kind) return;
  inHouse = true; interiorKind = kind; closeDialog(); closeShop(); closeMenu(); Sfx.door();
  try { clearAllFX(); clearEmotes(); } catch (e) {}
  GAME.roomsSeen = GAME.roomsSeen || {}; GAME.roomsSeen[kind] = (GAME.roomsSeen[kind] || 0) + 1;
  if (kind === 'dungeon') dungeonChestOpen = false;
  const v = $('#fadeVeil'); v.classList.add('on');
  setTimeout(() => {
    world.visible = false; actorGroup.visible = false; if (pollen) pollen.visible = false;
    interiorGroup.visible = (kind === 'house');
    Object.keys(roomGroups).forEach(k => { roomGroups[k].visible = (k === kind); });
    player.pos.set(0, 0, 1.6); player.state = 'idle'; player.stateT = 0; player.y = 0; player.vy = 0; player.knock.set(0, 0, 0); player.facing = Math.PI;
    cam.yaw = 0; cam.pitch = 0.58; cam.dist = 18.0; cam.ty = 0.9;
    if (kind === 'house') interiorHide.forEach(m => { if (m) m.visible = false; });
    camera.fov = (window.innerWidth / window.innerHeight < 0.8) ? 84 : 46; camera.updateProjectionMatrix();
    const dark = kind === 'dungeon';
    sun.intensity = dark ? 0.05 : 0.35; sun.castShadow = false; hemi.intensity = dark ? 0.20 : 0.5; ambient.intensity = dark ? 0.20 : 0.34; rimLight.intensity = dark ? 0.04 : 0.1;
    renderer.shadowMap.autoUpdate = true; renderer.shadowMap.needsUpdate = true;
    // v7.6: 실내(특히 던전)에서는 하늘·구름·해를 숨기고 배경을 어두운 슬레이트/인디고로 — 분홍 낮하늘이 석벽 뒤로 새지 않는다!
    try {
      sky.visible = false; sunSprite.visible = false; moonSprite.visible = false;
      cloudSprites.forEach(c => { c.visible = false; });
      const bgc = dark ? 0x0a0e1c : 0x0c1222;
      scene.background = new THREE.Color(bgc); scene.fog.color.setHex(dark ? 0x0b1020 : 0x0d1324);
      scene.fog.near = dark ? 26 : 8; scene.fog.far = dark ? 92 : 34;
    } catch (e) {}
    npcs.forEach(n => { if (n.labelEl) n.labelEl.style.opacity = '0'; });
    if (pet.labelEl) pet.labelEl.style.display = 'none';
    workers.forEach(w => { if (w.bubbleEl) w.bubbleEl.style.display = 'none'; });
    if (targetRing) targetRing.visible = false;
    if (kind === 'house') { syncTrophies(); applyDecor(); applySeason(seasonId, true); }
    if (kind === 'dungeon') { cam.pitch = 0.72; cam.dist = 24.5; cam.ty = 0.65; cam.target.set(0, 0.65, -4.0); cam.pos.set(0, 0.65 + Math.sin(cam.pitch) * cam.dist, -4.0 + Math.cos(cam.pitch) * cam.dist); }
    else { cam.target.set(0, 0.9, -0.8); cam.pos.set(0, 0.9 + Math.sin(cam.pitch) * cam.dist, -0.8 + Math.cos(cam.pitch) * cam.dist); }
    camera.position.copy(cam.pos);
    v.classList.remove('on');
    const msg = kind === 'shop' ? '🛒 마을 상점 — 노리스에게 말을 걸어 보자!'
      : kind === 'forge' ? '🔨 대장간 — 모루 앞에서 리듬 망치질로 강화 버프를 챙겨!'
      : kind === 'dungeon' ? '🕳️ 고대 던전 — 입구 화로를 지나 보물상자와 해골 군주 아레나로!'
      : kind === 'tavern' ? '🍳 보물 쿡 주방 — 스토브 앞에서 「요리 시작!」 PERFECT 타이밍으로 완성해!'
      : '🏠 내 집에 들어왔다! 편히 쉬어 가자';
    banner(msg, '');
  }, 320);
}
function exitHouse(){
  if (!inHouse) return;
  const kindWas = interiorKind;
  if (MG.active && MG.kind === 'cook') { try { endMinigame(false); } catch (e) {} }
  const v = $('#fadeVeil'); v.classList.add('on');
  const back = kindWas === 'shop' ? [17.9, 16.4] : kindWas === 'forge' ? [22.0, 4.4] : kindWas === 'dungeon' ? [31, -19.5] : kindWas === 'tavern' ? [-22.6, -0.6] : [0, -11.8];
  setTimeout(() => {
    inHouse = false; interiorKind = 'house';
    interiorGroup.visible = false; Object.keys(roomGroups).forEach(k => roomGroups[k].visible = false);
    if (kindWas === 'house') interiorHide.forEach(m => { if (m) m.visible = true; });
    world.visible = true; actorGroup.visible = true; if (pollen) pollen.visible = true;
    camera.fov = (window.innerWidth / window.innerHeight < 0.8) ? 56 : 50; camera.updateProjectionMatrix();
    player.pos.set(back[0], 0, back[1]); player.facing = kindWas === 'house' ? 0 : Math.PI; player.state = 'idle'; player.stateT = 0; player.knock.set(0, 0, 0);
    cam.yaw = 0; cam.pitch = 0.32; cam.dist = 11.2; cam.ty = 1.35;
    const k0 = nightAmount(); sun.intensity = lerp(2.25, 0.22, k0); sun.castShadow = (typeof GFX !== 'undefined') ? GFX.shadows : true; hemi.intensity = lerp(0.62, 0.3, k0); ambient.intensity = lerp(0.12, 0.2, k0); rimLight.intensity = lerp(0.5, 0.16, k0);
    scene.fog.near = 74; scene.fog.far = 250;
    try { sky.visible = true; sunSprite.visible = true; moonSprite.visible = true; cloudSprites.forEach(c => { c.visible = true; }); scene.background = null; updateDayNight(0); } catch (e) {}
    Sfx.door(); applyDecor(); applyStoryVisuals(); applySeason(seasonId, true);
    v.classList.remove('on');
  }, 320);
}
function openDungeonChest(){
  if (!(inHouse && interiorKind === 'dungeon') || dungeonChestOpen) return false;
  dungeonChestOpen = true;
  const coins = 220, stones = 2, orbs = 2;
  GAME.coins += coins; GAME.stones += stones; GAME.orbs += orbs; addExp(25); addUlt(8);
  let _cpet = null; try { _cpet = grantCubePet(rollCubePet({ minRarity: 'rare' })); } catch (e) {}
  try { grantEgg('rare', true); } catch (e) {}
  spawnBurst(8.2, 1.2, -12.4, 0xffe08a, { count: 42, speed: 5.8, up: 3.2 }); spawnRing(8.2, -12.4, { color: 0xffe08a, r0: 0.4, r1: 4.0, dur: 0.6, opacity: 0.95 });
  spawnBeam(8.2, -12.4, 0xffe08a, { dur: 1.5, r: 0.45 });
  banner('💰 던전 황금 보물상자! +' + coins + '🪙 +강화석 ' + stones + (_cpet ? ' +큐브 펫 「' + _cpet.name + '」' : '') + ' +희귀 알', 'shiny');
  try { Sfx.gem(); Sfx.capturePop(); } catch (e) {}
  vibrate([16, 30, 20]); updateHUD(); saveGame();
  return true;
}
function challengeDungeonBoss(){
  if (!(inHouse && interiorKind === 'dungeon')) return false;
  const key = GAME.level >= 10 ? 'ghost_king' : GAME.level >= 8 ? 'yeti_king' : 'mushroom_king';
  exitHouse();
  setTimeout(() => {
    const e = spawnBoss(key, 34.5, -25.5, { level: Math.max(3, Math.min(12, GAME.level)) });
    if (e) { e.dungeonBoss = true; banner('⚔️ 고대 던전의 주인이 깨어났다! ' + ((MON[key] || {}).name || '보스'), 'danger'); try { Sfx.horn(); Sfx.roar && Sfx.roar(); } catch (er) {} shake = Math.max(shake, 0.4); vibrate([24, 40, 24]); spawnRing(34.5, -25.5, { color: 0xff6a4a, r0: 0.6, r1: 9.0, dur: 0.9, opacity: 0.9 }); spawnRing(34.5, -25.5, { color: 0xffe08a, r0: 0.4, r1: 5.5, dur: 0.7, opacity: 0.85, y: 0.1 }); }
  }, 460);
  return true;
}
function syncTrophies(){ const cap = ((V6L.HOUSE_TIERS[((GAME.house && GAME.house.tier) || 0)] || V6L.HOUSE_TIERS[0]).trophies) || 12; const n = Math.min(interiorTrophies.length, cap, GAME.captured.length + GAME.defenseCleared + GAME.shinyCaught); interiorTrophies.forEach((t, i) => { t.visible = i < n; }); }
function restAtBed(){ player.hp = player.maxHp; player.sp = player.maxSp; updateHpUI(); Sfx.rest(); vibrate(12); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe2a0, { count: 26, speed: 2.4, up: 2.6, dur: 0.9, size: 0.24 }); spawnRing(player.pos.x, player.pos.z, { color: 0xffe2a0, r0: 0.4, r1: 2.6, dur: 0.7, opacity: 0.95 }); toast('🛏️ 꿀로 몸이 상쾌해졌다! HP 100%'); banner('💤 푹 쉬었더니 체력이 가득 찼다!', ''); }

/* ---------------------------------------------------------------- 미니게임 3종 (본 게임 보상 직결) */
const MG = { active: false, kind: null, t: 0, dur: 30, score: 0, combo: 0, comboT: 0, barrels: [], rings: [], ringIdx: 0, chest: null, chestPos: null, sparkle: null, beepT: 0, done: false };
function showEventHud(title, timer, score){ const h = $('#eventHud'); h.classList.add('show'); $('#eventTitle').textContent = title; $('#eventTimer').textContent = timer; $('#eventScore').textContent = score || ''; try { document.body.classList.add('ev-hud-on'); } catch (e) {} }
function hideEventHud(){ $('#eventHud').classList.remove('show'); try { document.body.classList.remove('ev-hud-on'); } catch (e) {} }
function clearMinigameObjs(){
  MG.barrels.forEach(b => { if (b.group) world.remove(b.group); }); MG.barrels = [];
  MG.rings.forEach(r => { if (r.mesh) scene.remove(r.mesh); }); MG.rings = [];
  if (MG.chest) { world.remove(MG.chest); MG.chest = null; }
  if (MG.sparkle) { scene.remove(MG.sparkle); MG.sparkle = null; }
}
function cookStageSet(stage, keep){
  const C = MG.cook; if (!C) return;
  C.stage = stage; C.idx = 0; C.swing = 0; C.hitDone = false;
  const R = tavernRefs;
  if (R) {
    if (R.carrotRaw) R.carrotRaw.visible = stage <= 0; if (R.carrotChopped) R.carrotChopped.visible = stage > 0 && stage <= 1;
    if (R.pattyRaw) R.pattyRaw.visible = stage === 1; if (R.pattyCooked) R.pattyCooked.visible = stage >= 2;
    if (R.dish) R.dish.visible = stage >= 3;
    if (R.pan) { R.pan.position.y = 0.0; if (R.pattyRaw && R.pattyRaw.children && R.pattyRaw.children[0]) R.pattyRaw.children[0].position.y = 0; }
  }
  if (stage === 0) { C.key = 'chop'; C.total = 3; banner('🔪 썰기 — 링이 금빛 선에 닿을 때 「상황 동작 / 공격」!', ''); try { Sfx.sizzle && Sfx.sizzle(false); } catch (e) {} }
  else if (stage === 1) { C.key = 'sizzle'; C.total = 3; banner('🍳 지글지글 굽기 — 타이밍에 맞춰 뒤집을 준비!', ''); try { Sfx.sizzle && Sfx.sizzle(true); } catch (e) {} }
  else if (stage === 2) { C.key = 'flip'; C.total = 1; banner('🥘 뒤집기! 링이 금빛에 딱 닿을 때 — PERFECT!', ''); try { Sfx.sizzle && Sfx.sizzle(true); Sfx.whoosh && Sfx.whoosh(1, 'sword_1handed'); } catch (e) {} }
  else if (stage === 3) { C.key = 'serve'; C.total = 1; banner('🍽️ 완성! 접시에 담아 서빙 — 「상황 동작」!', ''); try { Sfx.sizzle && Sfx.sizzle(false); Sfx.rest && Sfx.rest(); } catch (e) {} }
  try { Sfx.craft && Sfx.craft(); } catch (e) {}
  if (R && R.dish) R.dish.visible = stage >= 3;
}
function startMinigame(kind){
  if (MG.active) endMinigame(false);
  closeMenu(); closeDialog(); closeShop();
  if (inHouse && kind !== 'rhythm' && kind !== 'cook') exitHouse();
  MG.active = true; MG.kind = kind; MG.t = 0; MG.score = 0; MG.combo = 0; MG.comboT = 0; MG.done = false;
  if (kind === 'cook') {
    MG.dur = 40; MG.cook = { stage: -1, key: '', total: 1, idx: 0, swing: 0, perfect: 0, good: 0, miss: 0, flipT: -1, hitDone: false, dish: '보물 황금버거', streak: 0, fever: false, fly: null };
    try { if (tavernRefs && tavernRefs.group) MG.cook.flyParent = tavernRefs.group; } catch (e) {}
    try { Sfx.sizzle && Sfx.sizzle(false); Sfx.announce && Sfx.announce('annPrepare', { vol: 0.7 }); } catch (e) {}
    if (!(inHouse && interiorKind === 'tavern')) { toast('보물 쿡 주방에서만 요리할 수 있어요!'); MG.active = false; return; }
    try { const pad = $('#rhythmPad'); if (pad) pad.classList.add('show'); } catch (e) {}
    showEventHud('🔪 썰기 0/3', '0%', 'PERFECT 0');
    cookStageSet(0);
    try { Sfx.unlock(); Sfx.click(); } catch (e) {}
    return;
  }
  if (kind === 'rhythm') {
    MG.dur = 12; MG.rhythm = { idx: 0, total: 8, swing: 0, perfect: 0, good: 0, miss: 0 };
    try { const pad = $('#rhythmPad'); if (pad) pad.classList.add('show'); } catch (e) {}
    banner('🔨 리듬 대장장이 망치질! 링이 금빛 선에 닿을 때 공격 버튼!', '');
    try { Sfx.anvil(); } catch (e) {}
    return;
  }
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
  else if (kind === 'cook') {
    const C = MG.cook || { perfect: 0, good: 0 };
    try { const pad = $('#rhythmPad'); if (pad) pad.classList.remove('show'); } catch (e) {}
    hideEventHud();
    try { Sfx.sizzle && Sfx.sizzle(false); } catch (e) {}
    if (C.fly) { try { C.fly.visible = false; } catch (e) {} }
    if (tavernRefs) { if (tavernRefs.carrotRaw) tavernRefs.carrotRaw.visible = true; if (tavernRefs.carrotChopped) tavernRefs.carrotChopped.visible = false; if (tavernRefs.pattyRaw) tavernRefs.pattyRaw.visible = true; if (tavernRefs.pattyCooked) tavernRefs.pattyCooked.visible = false; if (tavernRefs.dish) tavernRefs.dish.visible = false; }
    if (success) {
      const fever = !!C.fever || (C.perfect || 0) >= 3;
      const dish = fever ? '황금버거' : ((C.perfect || 0) >= 2 ? '매운 허브 구이' : '달빛 수프');
      try { const _bk = dish === '황금버거' ? 'golden' : (dish === '매운 허브 구이' ? 'spicy' : 'moon'); GAME.dishBag = GAME.dishBag || { golden: 0, spicy: 0, moon: 0 }; GAME.dishBag[_bk] = (GAME.dishBag[_bk] || 0) + 1; GAME.lastDish = dish; v79AddFeast(34); v79CookReveal(dish, C, fever); } catch (e) {}
      const coins = Math.round((40 + (C.perfect || 0) * 20 + (C.good || 0) * 6) * (fever ? 2 : 1));
      GAME.coins += coins; addExp(14 + (C.perfect || 0) * 5);
      GAME.dishes = (GAME.dishes || 0) + 1;
      GAME.buffs = GAME.buffs || {};
      if (dish === '황금버거') { GAME.buffs.atkUpT = 90; GAME.buffs.fireSlashT = 90; GAME.buffs.dmgT = Math.max(GAME.buffs.dmgT || 0, 60); }
      else if (dish === '매운 허브 구이' || dish === '허브 스튜') { GAME.buffs.spdUpT = 90; GAME.buffs.regenT = 90; }
      else { GAME.buffs.critUpT = 90; }
      const buffTxt = dish === '황금버거' ? '공격력 +40% · 화염 베기(90초)' : dish === '매운 허브 구이' ? '이동 +25% · HP 재생(90초)' : '치명타 +25%(90초)';
      const doo = GAME.dailyOrder; if (doo) { const today = new Date().toISOString().slice(0, 10); if (doo.day !== today) { doo.day = today; doo.burgers = 0; doo.skels = 0; doo.claimed = false; } doo.burgers = (doo.burgers || 0) + 1; }
      pets.forEach(p => { p.bond = clamp(p.bond + 12, 0, 100); setBond(p.id, p.bond); });
      let gift = null;
      if ((C.perfect || 0) >= 2 || fever || Math.random() < 0.25) { try { gift = grantCubePet(rollCubePet({ minRarity: (C.perfect || 0) >= 4 || fever ? 'rare' : 'common' })); } catch (e) {} }
      if (pets.length) { rewardPetBuff(); }
      banner((fever ? '🔥 쿠킹 피버! ' : '🍔 ') + dish + ' 완성! PERFECT ' + (C.perfect || 0) + ' · GOOD ' + (C.good || 0) + ' · +' + coins + '🪙 · ' + buffTxt + (gift ? ' · 큐브 펫 「' + gift.name + '」!' : ''), fever || (C.perfect || 0) >= 2 ? 'shiny' : '');
      try { Sfx.gem(); Sfx.forgeSuccess && Sfx.forgeSuccess(); fever && Sfx.victory && Sfx.victory(); Sfx.voice && Sfx.voice('cheer', { vol: 0.95, gap: 0 }); } catch (e) {}
      if (fever) { try { cutFlashLike(); spawnKenneySprite(VFX_TEX && VFX_TEX.flare_01, player.pos.x, 1.5, player.pos.z, 3.6, 0xffd45e, 0.5); confettiBurst(player.pos.x, player.pos.z); } catch (e) {} }
      try { updateDailyOrderUI(); updateComboProgress(); } catch (e) {}
      spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.4, dur: 0.6, opacity: 0.95 });
      spawnBurst(player.pos.x, 1.4, player.pos.z, 0xffe08a, { count: 30, speed: 4.6, up: 2.8 });
      advanceMission('minigame'); onQuestEvent('minigame'); storyEvent('craft', 1); refreshPets();
    } else { banner('🍳 요리가 중단됐다… 다시 도전!', ''); }
    updateHUD(); saveGame();
  } else if (kind === 'rhythm') {
    const R = MG.rhythm || { perfect: 0, good: 0 };
    try { const pad = $('#rhythmPad'); if (pad) pad.classList.remove('show'); } catch (e) {}
    const coins = 18 + R.perfect * 15 + R.good * 5;
    GAME.coins += coins; addExp(10 + R.perfect * 4);
    const bonus = (R.perfect >= 4 ? 1 : 0) + Math.floor(R.perfect / 4);
    GAME.forgeBonus = Math.min(3, (GAME.forgeBonus || 0) + bonus);
    banner('🔨 망치질 완료! PERFECT ' + R.perfect + ' · GOOD ' + R.good + ' · +' + coins + '🪙' + (GAME.forgeBonus ? ' · 다음 강화 +' + (GAME.forgeBonus * 7) + '%' : ''), R.perfect >= 4 ? 'shiny' : '');
    try { Sfx.gem(); } catch (e) {}
    advanceMission('minigame'); onQuestEvent('minigame');
  }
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
  } else if (MG.kind === 'cook') {
    const C = MG.cook; if (!C) return;
    // 뒤집기 아크 애니메이션
    if (C.flipT >= 0) {
      C.flipT += dt; const fk = clamp(C.flipT / 0.62, 0, 1); const R = tavernRefs;
      if (!C.fly && LIB.cook.food_burger) { try { C.fly = catPlace(C.flyParent || scene, 'cook', 'food_burger', 0.42, -4.15, { scale: 0.3, y: 1.5, noGround: true }); } catch (e) {} }
      if (C.fly) { const p0 = R && R.pan ? R.pan.position : { x: 0.42, z: -4.15 }; C.fly.visible = true; C.fly.position.set(p0.x, 1.45 + Math.sin(fk * Math.PI) * 1.55, p0.z); C.fly.rotation.x = fk * TAU * 1.5; C.fly.rotation.y = fk * TAU; C.fly.scale.setScalar(0.3 + Math.sin(fk * Math.PI) * 0.1); }
      if (R && R.pattyCooked) { R.pattyCooked.visible = false; }
      if (fk >= 1 && C.flipT < 1.0 && C.stage === 2) { C.stage = 3; C.idx = 0; C.swing = 0; cookStageSet(3); }
      else if (C.flipT >= 1.0) { C.flipT = -1; if (C.fly) C.fly.visible = false; }
      $('#eventTimer').textContent = '뒤집기!';
      $('#eventScore').textContent = 'PERFECT ' + C.perfect + ' · GOOD ' + C.good;
      return;
    }
    C.swing += dt;
    const last = C.key === 'serve' || C.stage === 3;
    const SW = last ? 0.85 : 0.66;
    const k = clamp(C.swing / SW, 0, 1.3);
    const ring = $('#rpRing'); if (ring) ring.style.transform = 'scale(' + (1.55 - Math.min(1.15, k) * 0.95).toFixed(3) + ')';
    const hot = k >= 0.58 && k <= 0.78;
    const padEl = $('#rhythmPad'); if (padEl) padEl.classList.toggle('hot', hot);
    const names = ['🔪 썰기', '🍳 지글지글', '🥘 뒤집기', '🍽️ 서빙'];
    const titles = ['🔪 썰기', '🍳 지글지글', '🥘 뒤집기', '🍽️ 서빙'];
    $('#eventTitle').textContent = titles[Math.min(3, C.stage)] + ' ' + Math.min(C.idx, C.total) + '/' + C.total;
    $('#eventTimer').textContent = Math.round(left) + 's';
    $('#eventScore').textContent = 'PERFECT ' + C.perfect + ' · GOOD ' + C.good;
    // 지글지글 연출: 스팀·연기·스파크
    if (C.key === 'sizzle' && C.stage === 1 && Math.random() < dt * 14) {
      const R = tavernRefs; const sx = R && R.pan ? R.pan.position.x : 0.42, sz = R && R.pan ? R.pan.position.z : -4.15;
      if (C.fever) spawnPuff(sx + rand(-0.2, 0.2), 1.55, sz + rand(-0.15, 0.15), { count: 1, size: 0.42, color: 0xffd45e, opacity: 0.6, dur: 0.8, grow: 2.6, vy: 1.0, tex: (typeof VFX_TEX !== 'undefined' && VFX_TEX.flame_02) || null });
      else spawnPuff(sx + rand(-0.2, 0.2), 1.55, sz + rand(-0.15, 0.15), { count: 1, size: 0.34, color: 0xf2f2f6, opacity: 0.45, dur: 0.8, grow: 2.6, vy: 1.0 });
      if (Math.random() < 0.35) spawnBurst(sx + rand(-0.18, 0.18), 1.5, sz, 0xffc46b, { count: 2, speed: 1.4, up: 1.8, dur: 0.35, size: 0.14, grav: 2.0 });
    }
    if (C.swing >= SW) {
      if (C.key === 'serve') { endMinigame(true); return; }
      if (C.stage === 2) { C.stage = 3; C.idx = 0; C.swing = 0; C.hitDone = false; C.miss++; cookStageSet(3); return; }
      if (C.idx >= C.total - 1) { cookStageSet(C.stage + 1); return; }
      C.idx++; C.swing = 0; C.miss++;
      try { Sfx.wood(); } catch (e) {}
    }
  } else if (MG.kind === 'rhythm') {
    const R = MG.rhythm; if (!R) return;
    R.swing += dt;
    const k = clamp(R.swing / 0.85, 0, 1.3);
    const ring = $('#rpRing'); if (ring) ring.style.transform = 'scale(' + (1.55 - Math.min(1.15, k) * 0.95).toFixed(3) + ')';
    const padEl = $('#rhythmPad'); if (padEl) padEl.classList.toggle('hot', k >= 0.58 && k <= 0.78);
    $('#eventTimer').textContent = R.idx + ' / ' + R.total;
    $('#eventScore').textContent = 'PERFECT ' + R.perfect + ' · GOOD ' + R.good;
    if (R.swing >= 0.85) {
      if (R.idx >= R.total - 1) { R.idx = R.total; endMinigame(true); return; }
      R.idx++; R.swing = 0; R.miss++;
      try { Sfx.wood(); } catch (e) {}
    }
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
function cookTap(){
  if (!(MG.active && MG.kind === 'cook')) return false;
  const C = MG.cook; if (!C) return false;
  if (C.flipT >= 0) return true;
  const R = tavernRefs;
  const k = C.swing / (C.key === 'serve' ? 0.85 : 0.66);
  if (C.key === 'serve') {
    // 서빙 확정
    const px = 3.5, pz = -3.0;
    spawnBurst(px, 1.2, pz, 0xffe08a, { count: 26, speed: 4.2, up: 2.4, dur: 0.7, size: 0.26 });
    spawnRing(px, pz, { color: 0xffe08a, r0: 0.3, r1: 2.4, dur: 0.5, opacity: 0.95, y: 0.08 });
    spawnDamage(px, 1.7, pz, '🍔 서빙 완료!', 'crit');
    try { Sfx.coin(); Sfx.rest(); Sfx.panFlip && Sfx.panFlip(); Sfx.voice && Sfx.voice('cheer', { vol: 0.95, gap: 0 }); } catch (e) {} vibrate([12, 20, 14]);
    endMinigame(true); return true;
  }
  if (k >= 0.58 && k <= 0.78) {
    C.perfect++; C.streak = (C.streak || 0) + 1;
    if (C.streak >= 3 && !C.fever) { C.fever = true; banner('🔥 쿠킹 피버 타임! 점수 2배 · 전설의 황금버거 확률 UP!', 'shiny'); vibrate(35); confettiBurst(player.pos.x, player.pos.z); try { Sfx.forgeSuccess && Sfx.forgeSuccess(); } catch (e) {} }
    GAME.coins += (C.fever ? 24 : 12);
    try { if (C.stage === 0) { Sfx.craft && Sfx.craft(); Sfx.wood && Sfx.wood(); } else if (C.stage === 1) { Sfx.sizzle && Sfx.sizzle(true); Sfx.anvil && Sfx.anvil(); } else { Sfx.panFlip && Sfx.panFlip(); } Sfx.voice && Sfx.voice('attack', { vol: 0.85, gap: 0.2, chance: 0.75 }); Sfx.announce && Sfx.announce('annCombo', { vol: 0.6, rate: 1.1 + Math.min(0.3, C.streak * 0.05) }); } catch (e) {}
    const fx = C.stage === 0 ? -2.5 : 0.42, fz = C.stage === 0 ? -4.2 : -4.15, fy = C.stage === 0 ? 1.2 : 1.5;
    spawnBurst(fx, fy, fz, 0xffe08a, { count: 26, speed: 5.0, up: 2.6 });
    spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.3, r1: 2.6, dur: 0.45, opacity: 0.95, y: 0.08 });
    spawnPuff(fx, fy, fz, { count: 3, size: 0.45, color: 0xfff0c0, opacity: 0.5, dur: 0.4 });
    spawnDamage(fx, fy + 0.7, fz, 'PERFECT! +12🪙', 'crit');
    shake = Math.max(shake, 0.14); camPunch = Math.max(camPunch, 0.46); cam.zoomKick = Math.max(cam.zoomKick || 0, 1.3); cutFlashLike();
    try { Sfx.coin(); Sfx.gem(); } catch (e) {} vibrate(35); addUlt(3); addExp(3);
  } else if (k >= 0.32 && k <= 0.94) {
    C.good++; C.streak = 0; GAME.coins += 5;
    spawnDamage(player.pos.x, 1.8, player.pos.z, 'GOOD +5🪙', 'dodge');
    try { Sfx.anvil(); } catch (e) {} vibrate(8);
  } else {
    C.miss++; C.streak = 0; spawnPuff(player.pos.x, 0.5, player.pos.z, { count: 4, size: 0.5, color: 0x8890a0, opacity: 0.35, dur: 0.4 });
    try { Sfx.click(); } catch (e) {}
  }
  // 단계별 연출
  if (C.stage === 0) { C.idx++; C.swing = 0; if (C.idx >= C.total) cookStageSet(1); }
  else if (C.stage === 1) { C.idx++; C.swing = 0; if (C.idx >= C.total) cookStageSet(2); }
  else if (C.stage === 2) {
    // 뒤집기 성공 연출
    C.idx = C.total; C.flipT = 0;
    if (R) { if (R.pattyRaw) R.pattyRaw.visible = false; if (R.pattyCooked) R.pattyCooked.visible = true; }
    spawnBurst(0.42, 1.9, -4.15, 0xffd45e, { count: 30, speed: 5.6, up: 3.4, dur: 0.8, size: 0.28 });
    spawnRing(0.42, -4.15, { color: 0xffe08a, r0: 0.3, r1: 2.8, dur: 0.5, opacity: 0.95, y: 1.2 });
    try { Sfx.whoosh && Sfx.whoosh(1, 'sword_1handed'); Sfx.panFlip && Sfx.panFlip(); Sfx.justStrike && Sfx.justStrike(); Sfx.fire && Sfx.fire(); Sfx.voice && Sfx.voice('attack', { vol: 1.0, gap: 0, chance: 1, rate: 1.12 }); } catch (e) {}
    spawnPuff(0.42, 1.5, -4.15, { count: 7, size: 0.55, color: 0xffb04a, opacity: 0.68, dur: 0.7, grow: 3.0, vy: 1.9, tex: ((typeof VFX_TEX !== 'undefined' && VFX_TEX.flame_02) || null) });
    spawnBurst(0.42, 1.55, -4.15, 0xffffff, { count: 16, speed: 3.0, up: 2.6, dur: 0.55, size: 0.22 });
    shake = Math.max(shake, 0.2); camPunch = Math.max(camPunch, 0.6); cam.zoomKick = Math.max(cam.zoomKick || 0, 1.8); cutFlashLike(); vibrate([14, 24, 14]);
  }
  updateHUD();
  return true;
}
function cutFlashLike(){ try { const fl = $('#cutFlash'); if (!fl) return; fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 110); } catch (e) {} }
function rhythmTap(){
  if (MG.active && MG.kind === 'cook') return cookTap();
  if (!(MG.active && MG.kind === 'rhythm')) return false;
  const R = MG.rhythm; if (!R) return false;
  const k = R.swing / 0.85;
  const tx = player.pos.x + rand(-1.2, 1.2), tz = player.pos.z + rand(-1.2, 1.2);
  if (k >= 0.58 && k <= 0.78) {
    R.perfect++; GAME.coins += 12;
    spawnBurst(tx, 0.9, tz, 0xffe08a, { count: 26, speed: 5.2, up: 2.6 }); spawnRing(tx, tz, { color: 0xffe08a, r0: 0.3, r1: 2.8, dur: 0.45, opacity: 0.95, y: 0.08 });
    spawnPuff(tx, 0.7, tz, { count: 3, size: 0.5, color: 0xffd88a, opacity: 0.5, dur: 0.4 });
    spawnDamage(tx, 1.6, tz, 'PERFECT! +12🪙', 'crit');
    shake = Math.max(shake, 0.14); camPunch = Math.max(camPunch, 0.45);
    try { Sfx.anvil(); Sfx.coin(); } catch (e) {} vibrate([10, 18, 10]); addUlt(3); addExp(3);
  } else if (k >= 0.32 && k <= 0.94) {
    R.good++; GAME.coins += 5;
    spawnDamage(player.pos.x, 1.8, player.pos.z, 'GOOD +5🪙', 'dodge');
    spawnPuff(player.pos.x, 0.6, player.pos.z, { count: 4, size: 0.45, color: 0xd8dce4, opacity: 0.45, dur: 0.35 });
    try { Sfx.anvil(); } catch (e) {} vibrate(8);
  } else {
    R.miss++; spawnPuff(player.pos.x, 0.5, player.pos.z, { count: 4, size: 0.5, color: 0x8890a0, opacity: 0.35, dur: 0.4 });
    try { Sfx.click(); } catch (e) {}
  }
  R.idx++; R.swing = 0; updateHUD();
  if (R.idx >= R.total) { endMinigame(true); }
  return true;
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
  defense.active = true; defense.wave = 0; defense.dragonSeen = false; defense.waveT = 1.2; defense.lanternHp = defense.maxHp; defense.t = 0; defense.list = []; defense.boss = null; defense.spawnDone = false; defense.timer = 200;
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
    if (key === 'dragon') { defense.boss = e; defense.dragonSeen = true; }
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
    storyEvent('defense', 1); passEvent('defense', 1); addUlt(10);
    if (defense.dragonSeen || defense.wave >= 3) setTimeout(() => { if (GAME.started && !inHouse) dragonReveal(); }, 1500);
    GAME.defenseCleared++; const coins = 160, orbs = 3, stones = 3;
    GAME.coins += coins; GAME.orbs += orbs; GAME.stones += stones; addExp(60);
    banner('🏮 등불 디펜스 클리어! 보물상자 개방! +' + coins + '🪙 +구슬' + orbs + ' +강화석' + stones, 'shiny');
    Sfx.capturePop(); try { Sfx.victory && Sfx.victory(); } catch (e) {} vibrate([20, 40, 20]);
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
  if (!inHouse) {
    _c1.set((seasonDef && seasonDef.fog && seasonDef.fog.day) || '#ffd9a8'); _c2.set((seasonDef && seasonDef.fog && seasonDef.fog.night) || '#0b1430'); scene.fog.color.copy(_c1.lerp(_c2, k));
    const sm = (seasonDef && seasonDef.sun && seasonDef.sun.mult) || 1;
    sun.intensity = lerp(1.12 * sm, 0.16, k); sun.color.setHex((seasonDef && seasonDef.sun && seasonDef.sun.color) || '#ffd89a').lerp(new THREE.Color(k > 0.6 ? 0xff6a4a : 0xff9a6a), k);
    hemi.intensity = lerp(0.52, 0.26, k); ambient.intensity = lerp(0.1, 0.18, k);
    skyFill.intensity = lerp(0.24, 0.16, k); rimLight.intensity = lerp(0.3, 0.1, k); moonLight.intensity = k * 0.5;
    sunSprite.material.opacity = 0.95 * (1 - k); moonSprite.material.opacity = 0.9 * k;
    cloudSprites.forEach(c => c.material.opacity = lerp(0.85, 0.3, k));
  }
  // v7.5 소프트 컬러 그레이딩: 낮 → 노을(따뜻) → 밤(차가움) — 노출·태양색 완만 전환
  try { const _dusk = (dayCycle.t > 0.33 && dayCycle.t < 0.64) ? Math.sin(clamp((dayCycle.t - 0.33) / 0.31, 0, 1) * Math.PI) : 0; renderer.toneMappingExposure = lerp(1.0, 0.96, k) + _dusk * 0.05 + (cutscene.active ? 0.02 : 0); if (!inHouse && _dusk > 0.01) sun.color.lerp(new THREE.Color('#ff9a4a'), _dusk * 0.5); } catch (e) {}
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

/* ---------------------------------------------------------------- v7.9 통합 1슬롯 토스트 큐 (배너·날씨·스탯·보스/디펜스 전부 한 줄) */
let bannerLast = '', bannerLastAt = 0;
const V79_TOAST = { q: [], cur: null, until: 0 };
function v79ToastTick(){
  const l = $('#toastLayer'); if (!l) return;
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (V79_TOAST.cur && now < V79_TOAST.until) return;
  if (V79_TOAST.cur) { try { V79_TOAST.cur.remove(); } catch (e) {} V79_TOAST.cur = null; }
  const next = V79_TOAST.q.shift();
  if (!next) return;
  const el = document.createElement('div'); el.className = 'toast ' + (next.cls || ''); el.textContent = next.text; l.appendChild(el);
  V79_TOAST.cur = el; V79_TOAST.until = now + (next.dur || 2200);
  setTimeout(v79ToastTick, (next.dur || 2200) + 30);
}
function toast(msg, opt){
  opt = opt || {};
  const text = String(msg == null ? '' : msg);
  const pri = opt.pri == null ? 0 : opt.pri;
  // 저우선 토스트가 이미 대기/표시 중이면 과감히 생략 (큐는 항상 1슬롯)
  if (pri < 2 && V79_TOAST.q.length >= 1) { if (pri <= 0) return; V79_TOAST.q = V79_TOAST.q.filter(x => x.pri >= pri); }
  V79_TOAST.q.push({ text, pri, cls: opt.cls || '', dur: opt.dur || (pri >= 2 ? 2600 : 2100) });
  if (V79_TOAST.q.length > 3) V79_TOAST.q.splice(0, V79_TOAST.q.length - 3);
  v79ToastTick();
}
function banner(text, cls){
  const t = String(text == null ? '' : text);
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (t === bannerLast && now - bannerLastAt < 1500) return;
  bannerLast = t; bannerLastAt = now;
  const bt = $('#bannerText'); if (bt) bt.textContent = t;
  toast(t, { pri: 2, cls: 'queue-a' + (cls === 'danger' ? ' queue-danger' : ''), dur: 2600 });
}
/* 좌상단 원형 접기/펼치기 레일 */
const V79_RAIL = { open: null };
function v79ToggleRail(which, force){
  const cur = V79_RAIL.open;
  const next = force === true ? which : (cur === which ? null : which);
  V79_RAIL.open = next;
  const map = { goal: ['#goalPill', '#goalCircle'], daily: ['#dailyOrderBtn', '#dailyCircle'], combo: ['#comboNext', '#comboCircle'], feast: ['#feastCard', '#feastCircle'] };
  Object.keys(map).forEach(k => {
    const [cardSel, btnSel] = map[k]; const on = next === k;
    const card = $(cardSel), btn = $(btnSel);
    if (card) card.classList.toggle('open', on);
    if (btn) { btn.classList.toggle('on', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  });
  try { document.body.classList.toggle('hud-card-open', !!next); } catch (e) {}
  if (next) Sfx.click();
  return next;
}
function v79SyncModal(){
  try {
    const open = ['#dialog.open', '#shopPanel.open', '#menuDrawer.open', '#drawer.open', '#worldMap.open', '#gachaModal.open', '#petModal.open', '#creatorConfirm.open'].some(sel => !!document.querySelector(sel));
    document.body.classList.toggle('modal-open', open);
  } catch (e) {}
}
function v79ImpactText(text, opt){
  try {
    const l = $('#fxLayer') || $('#hud'); if (!l) return;
    const el = document.createElement('div'); el.className = 'impact-text'; el.textContent = text || 'LEVEL UP!';
    el.style.left = '50%'; el.style.top = (opt && opt.top ? opt.top : '33%');
    if (window.__v79FreezeImpact) { el.style.animation = 'none'; el.style.opacity = '1'; el.style.transform = 'translate(-50%,-50%) rotate(-4deg) scale(1.06)'; }
    l.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 3000);
  } catch (e) {}
}
/* v7.8 진동: 정상 타격 18ms · 크리/PERFECT 요리 35ms · 궁극기/보스 2페이즈/전설 뽑기 [40,30,80] (설정에서 ON/OFF) */
function vibrate(p){ try { if (GAME.settings && GAME.settings.vibe === false) return; if (GAME.haptics === false) return; if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function updateHUD(){
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#curCoin', GAME.coins); set('#curBerry', GAME.berries); set('#curOrb', GAME.orbs); set('#curStone', GAME.stones); set('#curLv', 'Lv.' + GAME.level);
  const hn = $('#heroName'); if (hn) hn.textContent = heroDisplayName();
  const ht = $('#heroTitle'); if (ht) ht.textContent = currentTitle();
  const pot = (GAME.items && GAME.items.potion) || 0, orb = GAME.orbs || 0;
  set('#qPotionN', pot); set('#qOrbN', orb);
  const qp = $('#qPotion'), qo = $('#qOrb'); if (qp) qp.classList.toggle('empty', pot <= 0); if (qo) qo.classList.toggle('empty', orb <= 0);
  if (typeof updateUltUI === 'function') updateUltUI();
  if (typeof updateSkillUI === 'function') updateSkillUI(false);
  if (typeof updateStoryUI === 'function') updateStoryUI();
  try { updateGoalPill(); updateDailyOrderUI(); updateStyleScoreUI(false); updateComboProgress(); } catch (e) {}
}
function addExp(n){
  GAME.exp += n;
  while (GAME.exp >= GAME.expNext) {
    GAME.exp -= GAME.expNext; GAME.level++; GAME.expNext = 40 + (GAME.level - 1) * 30;
    player.maxHp += 10; player.hp = player.maxHp; updateHpUI();
    banner('⭐ 레벨 업! Lv.' + GAME.level + ' — 체력 완전 회복!', 'shiny');
    Sfx.combo(8); Sfx.gem(); try { Sfx.forgeSuccess(); } catch (e) {} vibrate([18, 40, 20]);
    toast('✨ Lv.' + GAME.level + ' — 최대 체력 +10 · 공격력 +5% · ' + ((GAME.level === 3 || GAME.level === 6 || GAME.level === 10) ? '새 스킬 해금!' : '스탯 강화!'));
    try { levelUpVFX(player.pos.x, player.pos.z); } catch (e) {}
    try { v78CheckComboUnlocks(); } catch (e) {}
    try { GAME.dailyOrder && 0; } catch (e) {}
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
let dlgTypeTimer = null;
function dialogVoice(name, icon){
  const s = (name || '') + ' ' + (icon || '');
  if (/드래곤|🐉/.test(s)) return 'dragon';
  if (/양파|🧅/.test(s)) return 'onion';
  if (/그렌|대장장이|🔨/.test(s)) return 'gren';
  if (/노리스|상인|🛒|🕯/.test(s)) return 'merchant';
  if (/도둑|🦹/.test(s)) return 'thief';
  if (/미나|주민|🌼|🧑/.test(s)) return 'mina';
  return 'mina';
}
function showDialog(name, icon, text, opts){
  $('#dlgName').textContent = name; $('#dlgPortrait').textContent = icon || '💬';
  try { v78DialogAvatar(icon, name); } catch (e) {}
  const el = $('#dlgText'); const voice = dialogVoice(name, icon);
  if (dlgTypeTimer) { clearInterval(dlgTypeTimer); dlgTypeTimer = null; }
  try { window.Animalese && (Animalese.unlock(), Animalese.stop()); } catch (e) {}
  const chars = Array.from(String(text || ''));
  el.textContent = '';
  let i = 0;
  // Animalese 말소리와 1:1 동기화되는 타자기 텍스트
  dlgTypeTimer = setInterval(() => {
    const n = Math.min(chars.length, i + 2);
    for (; i < n; i++) { el.textContent += chars[i]; if (window.Animalese && (i % 2 === 0 || /[.!?…~]/.test(chars[i]))) { try { Animalese.blipChar(chars[i], voice, i); } catch (e) {} } }
    if (i >= chars.length) { clearInterval(dlgTypeTimer); dlgTypeTimer = null; }
  }, 30);
  const box = $('#dlgOpts'); box.innerHTML = '';
  (opts || []).forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mbtn' + (o.ghost ? ' ghost' : ''); b.textContent = o.label; b.addEventListener('click', () => { Sfx.click(); if (o.fn) o.fn(); }); box.appendChild(b); });
  const d = $('#dialog'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); ensureHistGuard(); try { v79SyncModal(); } catch (e) {}
}
function closeDialog(){ const d = $('#dialog'); if (d) { d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); } try { v79SyncModal(); } catch (e) {} releaseHistGuard(); if (dlgTypeTimer) { clearInterval(dlgTypeTimer); dlgTypeTimer = null; } try { window.Animalese && Animalese.stop(); } catch (e) {} }

function talkTo(npc){
  if (!npc) return;
  try { const _ek = npc.id === 'merchant' ? 'sparkle' : npc.id === 'philosopher' ? '?' : 'heart'; popEmote(npc.group, _ek, { offY: 2.35, dur: 1.5 }); if (window.Animalese) { Animalese.unlock(); } } catch (e) {}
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
      { label: '🧅 눈물 닦아주기 (레시피 전수)', fn: () => onionHelp(npc) },
      { label: '오늘의 운세 (무료!)', fn: () => { if (luck < 0.5) { GAME.orbs++; toast('🧅 대길! "오늘 좋은 일이 있을 거야." +구슬 +1'); } else { GAME.coins += 30; toast('🧅 중길! "오늘 지갑이 조금 두둑해질 거야." +30🪙'); } updateHUD(); saveGame(); showDialog(npc.name, '🧅', pick(lines), [{ label: '또 보기', fn: () => talkTo(npc) }, { label: '닫기', ghost: true, fn: closeDialog }]); } },
      { label: '농담 듣기', fn: () => showDialog(npc.name, '🧅', pick(jokes), [{ label: '크크', fn: () => talkTo(npc) }, closeBtn]) },
      closeBtn
    ]);
  } else if (npc.id === 'nightMerchant') {
    const canLegend = (GAME.story.fragments || 0) >= 2 || (GAME.story.flags && GAME.story.flags.ch3);
    const legendOwned = !!(GAME.story.flags && GAME.story.flags.legendUnlocked);
    const opts = [{ label: '야시장 구경!', fn: () => openShop('night') }];
    if (canLegend && !legendOwned) opts.unshift({ label: '🌙 전설 무기 받기!', fn: () => nightMerchantLegend(npc) });
    if (legendOwned) opts.unshift({ label: '🌙 전설 무기 이야기', fn: () => showDialog(npc.name, '🕯️', '"그 검은 등불의 빛을 닮았지… 잘 써라, 용사여."', [closeBtn]) });
    showDialog(npc.name, '🕯️', pick(['"히히… 밤에만 오는 특별한 물건들…\n원한다면 고급 구슬을 싸게 넘겨 주마."', V6ST.NPC.nightMerchant.secretHint]), opts.concat([closeBtn]));
  } else if (npc.id === 'thiefManager') {
    showDialog(npc.name, '🦹', '"형님! 이제 제가 마을 일꾼들을 관리할게요!\n텃밭 물주기랑 수확은 제가 책임집니다!"', [{ label: '잘됐다!', fn: closeDialog }]);
  }
  saveGame();
}
function q2goal(){ return QUESTS.sell.goal; }
function onionHelp(npc){
  const f = GAME.story.flags;
  if (!f.onionRecipe) { f.onionRecipe = true; banner('🧅 ' + V6ST.NPC.onion.thanks, 'shiny'); Sfx.forgeSuccess(); spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 2.6, dur: 0.6, opacity: 0.9 }); saveGame(); }
  else toast('🧅 양파 마법사: "이미 전수했지! 작업대에서 황금 부적을 만들어 보게."');
  showDialog(V6ST.NPC.onion.name, '🧅', '크흑… 고맙다! 이제 마음 놓고 마법을 연습할 수 있겠어.\n' + V6ST.NPC.onion.thanks, [{ label: '고마워요!', fn: closeDialog }]);
}
function nightMerchantLegend(npc){
  const f = GAME.story.flags;
  f.legendUnlocked = true; GAME.owned['legend_sword'] = true;
  banner(V6ST.NPC.nightMerchant.unlockText, 'shiny'); Sfx.forgeSuccess(); vibrate([18, 36, 24]);
  spawnBeam(player.pos.x, player.pos.z, 0xffe08a, { dur: 2.0, r: 0.5 }); spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.6, dur: 0.7, opacity: 0.95 });
  toast('⚔️ 전설 무기 「달빛 등불 검」 해금! 장비 탭에서 장착하세요');
  saveGame(); closeDialog();
}
function doUpgrade(){
  const lv = GAME.upgrades.weapon || 0;
  if (lv >= 9) { toast('이미 최고 강화 단계예요! (+9)'); return; }
  const stoneCost = 1 + lv, coinCost = 40 + lv * 30;
  if (GAME.stones < stoneCost) { toast('강화석이 부족해요! (' + GAME.stones + '/' + stoneCost + ')'); return; }
  if (GAME.coins < coinCost) { toast('코인이 부족해요! (' + GAME.coins + '/' + coinCost + ')'); return; }
  GAME.stones -= stoneCost; GAME.coins -= coinCost; GAME.upgrades.weapon = lv + 1;
  updateWeaponGlow(); applyHeroLook(); updateHUD(); Sfx.anvil(); setTimeout(() => Sfx.forgeSuccess(), 220); vibrate([16, 30, 20]);
  const wTitle = SCROLL_WEAPON_TITLES[GAME.upgrades.weapon] || '';
  banner('⚔️ 무기 강화 성공! +' + (lv + 1) + ' ' + wTitle + ' 무기', 'shiny');
  const lines = V6ST.NPC.rival.lines; const idx = clamp(Math.floor(GAME.upgrades.weapon / 3), 0, lines.length - 1);
  if (lines[idx]) toast(lines[idx].smith.slice(1, -1) + ' / ' + lines[idx].merchant.slice(1, -1));
  spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.0, dur: 0.7, opacity: 0.95 }); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe08a, { count: 30, speed: 4.6, up: 2.8 });
  advanceMission('upgrade'); onQuestEvent('upgrade'); saveGame(); closeDialog();
}

/* ---------------------------------------------------------------- 메뉴 서랍 UI *//* ---------------------------------------------------------------- 메뉴 서랍 UI */
let menuTab = 'codex';
function openMenu(tab){ if (tab) menuTab = tab; const d = $('#menuDrawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); closeShop(); closeDialog(); renderMenu(); Sfx.click(); ensureHistGuard(); try { v79SyncModal(); } catch (e) {} }
function closeMenu(){ const d = $('#menuDrawer'); d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); try { v79SyncModal(); } catch (e) {} releaseHistGuard(); }
function renderMenu(){
  $('#menuDrawer').querySelectorAll('.mtab').forEach(b => b.classList.toggle('on', b.dataset.tab === menuTab));
  try { const tabsEl = $('#menuDrawer').querySelector('.menu-tabs'); const onTab = tabsEl && tabsEl.querySelector('.mtab.on'); if (tabsEl && onTab) tabsEl.scrollLeft = Math.max(0, onTab.offsetLeft - tabsEl.clientWidth / 2 + onTab.clientWidth / 2); } catch (e) {}
  const body = $('#menuBody');
  if (menuTab === 'pets') { renderPetsTab(body); return; }
  if (menuTab === 'gear') { renderGearTab(body); return; }
  if (menuTab === 'life') { renderLifeTab(body); return; }
  if (menuTab === 'guide') { renderGuideTab(body); return; }
  if (menuTab === 'codex') {
    let h = '<div class="msec-title">🐾 큐브 펫 도감 — 보유 ' + GAME.captured.length + '/24</div><div class="mgrid">';
    Object.keys(CUBE_PETS).forEach(k => {
      const list = GAME.captured.filter(c => c.key === k); const mon = CUBE_PETS[k]; const rr = PET_RARITY[mon.rarity];
      if (list.length) h += '<div class="codex-cell' + (mon.rarity === 'legendary' || mon.rarity === 'mythic' ? ' shiny' : '') + '"><span class="em">' + mon.icon + '</span>' + mon.ko + '<small>' + rr.ko + ' ×' + rr.scale.toFixed(2) + '</small></div>';
      else h += '<div class="codex-cell locked"><span class="em">❓</span><small>' + rr.ko + '</small>???</div>';
    });
    h += '</div><div class="mnote">해골을 기절(HP 35% 이하·보스 25% 이하)시켜 「포획!」하면 큐브 펫이 됩니다. 던전 보물상자와 부화 알, 요리 PERFECT에서도 만날 수 있어요!</div>';
    h += rarityTableHTML();
    try { h += v78CodexSetsHTML(); } catch (e) {}
    body.innerHTML = h;
  } else if (menuTab === 'pets') {
    let h = '<div class="msec-title">🐾 파트너 펫 (1마리)</div>';
    if (!GAME.captured.length) h += '<div class="mnote">아직 포획한 몬스터가 없어요. HP 35% 이하로 만들어 「포획!」 버튼으로 잡아 보세요!</div>';
    else {
      h += '<div class="mlist">';
      GAME.captured.forEach(c => { h += '<div class="mitem"><span>' + petMeta(c.key).icon + (c.shiny ? '✨ ' : ' ') + c.name + ' <small>(' + (c.elem === 'heal' ? '치유' : c.elem === 'fire' ? '화염' : c.elem === 'ice' ? '냉기' : '연막') + ')</small></span><span>' + (GAME.petId === c.id ? '<b>파트너!</b>' : '<button type="button" class="mbtn ghost" data-pet="' + c.id + '">파트너로</button>') + '</span></div>'; });
      h += '</div><div class="msec-title">🧺 마을 일꾼 (' + GAME.workers.length + '/5)</div>';
      h += '<div class="mlist">';
      GAME.captured.forEach(c => {
        if (GAME.petId === c.id) return;
        const isW = GAME.workers.indexOf(c.id) >= 0;
        h += '<div class="mitem"><span>' + petMeta(c.key).icon + (c.shiny ? '✨ ' : ' ') + c.name + '</span>' + (isW ? '<button type="button" class="mbtn ghost" data-unworker="' + c.id + '">쉬게 하기</button>' : '<button type="button" class="mbtn" data-worker="' + c.id + '"' + (GAME.workers.length >= 5 ? ' disabled' : '') + '>일꾼으로</button>') + '</div>';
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
    h += '</div><div class="msec-title" style="margin-top:10px">⚔️ 무기 (' + (WEAPON_BY_ID[GAME.gear.weapon] ? WEAPON_BY_ID[GAME.gear.weapon].name : '맨손') + ' · 강화 Lv.' + lv + ')</div><div class="mgrid">';
    h += '<button type="button" class="mcard' + (GAME.gear.weapon === 'none' ? ' on' : '') + '" data-weapon="none"><b>없음</b><small>맨손 · 빈손</small></button>';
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
    const S = GAME.settings || {};
    const sw = (id, label, sub, on) => '<div class="opt-row"><div class="opt-lbl"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><button type="button" class="opt-sw' + (on ? ' on' : '') + '" id="' + id + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + label + '"><i></i></button></div>';
    const slider = (id, label, val, min, max, step, unit) => '<div class="opt-row opt-col"><div class="opt-lbl"><b>' + label + '</b><span class="opt-val" id="' + id + 'Val">' + val + (unit || '') + '</span></div><input type="range" class="opt-range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" aria-label="' + label + '"></div>';
    const seg = (id, label, items, cur) => '<div class="opt-row opt-col"><div class="opt-lbl"><b>' + label + '</b></div><div class="opt-seg" id="' + id + '" role="group" aria-label="' + label + '">' + items.map(it => '<button type="button" class="opt-seg-btn' + (it[0] === cur ? ' on' : '') + '" data-opt-val="' + it[0] + '">' + it[1] + '</button>').join('') + '</div></div>';
    let h = '';
    h += '<div class="msec-title">캐릭터</div><div class="opt-row"><div class="opt-lbl"><b>캐릭터 꾸미기</b><small>외형 · 닉네임 · 직업</small></div><button type="button" class="mbtn" id="optCreator">꾸미기</button></div>';
    h += '<div class="msec-title">소리 <small>실시간 반영 · 자동 저장</small></div>';
    h += sw('optSound', '음소거', '모든 소리 끄기', !!S.muted);
    h += slider('optBgm', '배경 음악', S.bgm == null ? 70 : S.bgm, 0, 100, 5, '');
    h += slider('optSfx', '효과음', S.sfx == null ? 85 : S.sfx, 0, 100, 5, '');
    h += slider('optVoice', '말소리', S.voice == null ? 80 : S.voice, 0, 100, 5, '');
    h += '<div class="msec-title">조작 · 화면</div>';
    h += seg('optJoy', '조이스틱 모드', [['floating', '플로팅'], ['fixed', '고정']], S.joyMode || 'floating');
    h += seg('optAlpha', '버튼 투명도', [['low', '낮음'], ['mid', '중간'], ['high', '높음']], S.btnAlpha || 'mid');
    h += slider('optSens', '카메라 감도', S.camSens == null ? 100 : S.camSens, 50, 200, 10, '%');
    h += sw('optHaptic', '진동 효과', '타격 18ms · PERFECT 35ms · 전설 뽑기 [40,30,80] (기본 ON)', S.vibe !== false);
    h += sw('optDmgNum', '데미지 숫자 표시', '타격 숫자 · 치명타 강조', S.showDamage !== false);
    h += '<div class="opt-row"><div class="opt-lbl"><b>전체화면</b><small>' + (document.fullscreenElement ? '전체화면 사용 중' : '전체화면으로 꽉 차게') + '</small></div><button type="button" class="mbtn ghost" id="optFull">전체화면</button></div>';
    h += '<div class="msec-title">편의 기능</div>';
    h += sw('optAutoLoot', '자동 루팅', '드롭 아이템 자동 흡수', !!S.autoLoot);
    h += sw('optGuide', '길안내 화살표', '목표 방향 반짝이 표시', S.guideArrow !== false);
    h += sw('optQuest', '퀘스트 추적', '좌상단 임무 칩 표시', S.questTrack !== false);
    h += '<div class="msec-title">그래픽 사양 <small>즉시 반영 · 저사양 발열 절감</small></div><div class="gfx-seg" role="group" aria-label="그래픽 사양">';
    [['low', '낮음'], ['mid', '보통'], ['high', '높음']].forEach(g => { h += '<button type="button" class="gfx-btn' + ((GAME.gfx || 'mid') === g[0] ? ' on' : '') + '" data-gfx="' + g[0] + '"><b>' + g[1] + '</b><small>' + ({ low: '그림자·꽃가루 끔', mid: '기본 (권장)', high: '고해상도·그림자 확장' }[g[0]]) + '</small></button>'; });
    h += '</div><div class="mnote">낮음: pixelRatio 1.0 · 그림자 OFF · 파티클 30% · 시야 190 / 보통: 1.5 · 그림자 2048 / 높음: 2.0 · PCFSoft 2048 ±48 · 구름 16개.</div>';
    h += '<div class="msec-title">저장 · 백업</div><div class="opt-row"><div class="opt-lbl"><b>세이브 백업</b><small>JSON 복사 · 내려받기 · 불러오기</small></div></div>';
    h += '<div class="opt-btnrow"><button type="button" class="mbtn ghost" id="optBackupCopy">JSON 복사</button><button type="button" class="mbtn ghost" id="optBackupDl">다운로드</button><button type="button" class="mbtn ghost" id="optBackupImport">불러오기</button><input type="file" id="optBackupFile" accept=".json,application/json" hidden></div>';
    h += '<div class="mrow"><button type="button" class="mbtn danger" id="optReset">처음부터 다시 시작</button><button type="button" class="mbtn ghost" id="optCut">오프닝 다시 보기</button></div>';
    h += '<div class="mnote">모험 기록은 이 기기(localStorage)에 자동 저장됩니다. 「처음부터 다시 시작」은 저장을 지우고 타이틀 → 캐릭터 꾸미기 → 오프닝 시네마틱부터 다시 시작해요. · <button type="button" id="verText" class="ver-text">v8.0.0</button></div>';
    body.innerHTML = h;
    const oc = $('#optCreator'); if (oc) oc.addEventListener('click', () => { closeMenu(); openCreator(false); });
    const vt = $('#verText'); if (vt) vt.addEventListener('click', () => { GAME._verTaps = (GAME._verTaps || 0) + 1; Sfx.click(); if (GAME._verTaps >= 5) { GAME._verTaps = 0; if (window.V6Admin && window.V6Admin.promptPin) window.V6Admin.promptPin(); } else toast('👀 ' + (5 - GAME._verTaps) + '번 더…'); });
    const bindSw = (id, key) => { const el = $('#' + id); if (!el) return; el.addEventListener('click', () => { const cur = key === 'vibe' ? (GAME.settings.vibe !== false) : ((key === 'haptics') ? (GAME.haptics !== false) : !!GAME.settings[key]); setSetting(key, !cur); el.classList.toggle('on', !cur); el.setAttribute('aria-checked', !cur ? 'true' : 'false'); if ((key === 'vibe' || key === 'haptics') && !cur) vibrate([12, 30, 12]); Sfx.click(); }); };
    bindSw('optSound', 'muted'); bindSw('optHaptic', 'vibe'); bindSw('optDmgNum', 'showDamage'); bindSw('optAutoLoot', 'autoLoot'); bindSw('optGuide', 'guideArrow'); bindSw('optQuest', 'questTrack');
    const bindSlider = (id, key) => { const el = $('#' + id); if (!el) return; const out = $('#' + id + 'Val'); const upd = () => { if (out) out.textContent = el.value + (key === 'camSens' ? '%' : ''); setSetting(key, +el.value); }; el.addEventListener('input', upd); el.addEventListener('change', upd); };
    bindSlider('optBgm', 'bgm'); bindSlider('optSfx', 'sfx'); bindSlider('optVoice', 'voice'); bindSlider('optSens', 'camSens');
    const bindSeg = (id, key) => { const el = $('#' + id); if (!el) return; el.querySelectorAll('[data-opt-val]').forEach(b => b.addEventListener('click', () => { setSetting(key, b.dataset.optVal); el.querySelectorAll('[data-opt-val]').forEach(x => x.classList.toggle('on', x === b)); Sfx.click(); })); };
    bindSeg('optJoy', 'joyMode'); bindSeg('optAlpha', 'btnAlpha');
    const ofb = $('#optFull'); if (ofb) ofb.addEventListener('click', () => { Sfx.click(); toggleFullscreen(); });
    const obc = $('#optBackupCopy'); if (obc) obc.addEventListener('click', () => copyBackup());
    const obd = $('#optBackupDl'); if (obd) obd.addEventListener('click', () => downloadBackup());
    const obi = $('#optBackupImport'); const obf = $('#optBackupFile');
    if (obi && obf) { obi.addEventListener('click', () => { try { obf.value = ''; obf.click(); } catch (e) {} }); obf.addEventListener('change', () => { const f = obf.files && obf.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => importBackupText(rd.result); rd.readAsText(f); }); }
    body.querySelectorAll('[data-gfx]').forEach(b => b.addEventListener('click', () => { setGfx(b.dataset.gfx); renderMenu(); }));
    const oct = $('#optCut'); if (oct) oct.addEventListener('click', () => { closeMenu(); GAME.story.cutsceneSeen = false; GAME.story.cutsceneVer = 0; startOpeningCutscene(true); });
    const ors = $('#optReset'); if (ors) ors.addEventListener('click', () => { resetSave(); });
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
    const m = cloneModel(tpl); m.scale.setScalar((def.scale || 0.78) * (data.scale === 's' ? 0.86 : data.scale === 'l' ? 1.14 : 1) * (data.style === 'B' ? 0.94 : 1)); const box = new THREE.Box3().setFromObject(m); m.position.y = -box.min.y;
    m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); if (data.armor && data.armor !== 'ragged' && data.armor !== 'steel' && data.armor !== 'orig') { const ac = gearColor('armor', data.armor); if (ac) o.material.color.set(ac); } } } });
    const g = new THREE.Group(); g.add(m); actorGroup.add(g);
    const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
    const actions = {}; ['Idle', 'Walking_A', 'Running_A'].forEach(k => { if (byName[k]) actions[k] = mixer.clipAction(byName[k]); });
    if (actions.Idle) actions.Idle.play();
    const labelEl = document.createElement('div'); labelEl.className = 'rlabel'; labelEl.innerHTML = '🟢 ' + (data.name || '용사') + (data.styleScore != null ? ' · 멋짐 ' + data.styleScore : ''); $('#bars').appendChild(labelEl);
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
    return { t: 's', id: myId, name: GAME.name || name, dishes: GAME.dishes || 0, maxCombo: GAME.maxCombo || 0, hero: GAME.gear.hero, weapon: GAME.gear.weapon, armor: GAME.gear.armor, cape: GAME.gear.cape, capeColor: GAME.gear.capeColor, head: GAME.gear.head, style: GAME.gear.style, scale: GAME.gear.scale, x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), f: +player.facing.toFixed(2), y: +player.y.toFixed(2), st: player.state, an: currentAnimName, hp: Math.round(player.hp), em: player.emote || '', pet: petEnt ? petEnt.key : null, petShiny: petEnt ? petEnt.shiny : false, petGiant: petEnt ? !!petEnt.giant : false, styleScore: (typeof styleScore === 'function' ? styleScore() : 0), title: (typeof currentTitle === 'function' ? currentTitle() : ''), aura: GAME.gear.aura || 'none', petRarity: petEnt ? petEnt.rarity : null, combos: (typeof comboRankInfo === 'function' ? comboRankInfo().rank : 2) };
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
      if (r) { r.data = Object.assign(r.data, src); r.data.x = +src.x; r.data.z = +src.z; r.data.f = +src.f; r.data.an = src.an; r.data.st = src.st; r.data.hero = src.hero; try { r.labelEl.innerHTML = '🟢 ' + (src.name || '용사') + (src.styleScore != null ? ' · 멋짐 ' + src.styleScore : '') + (src.title ? ' 「' + src.title + '」' : ''); } catch (e) {} if (src.em) { r.bubbleEl.textContent = src.em; r.bubbleEl.style.display = 'block'; r.bubbleT = 1.8; } }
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
      if (d.t === 'chat') { lastChat.push({ from: d.name || '손님', text: d.text }); if (lastChat.length > 8) lastChat.shift(); try { ChatUI.push(d.name || '손님', d.text, false); } catch (e) { if (e.message) { try { ChatUI.push(d.name || '손님', d.text, false); } catch (e2) {} } } if (menuTab === 'mp') renderMenu(); }
    } else if (d.t === 'feast') { if (isHost) relay(d, conn); try { const f = v79EnsureFeast(); if (d.g != null && d.g > f.gauge) { f.gauge = clamp(+d.g, 0, 100); v79UpdateRailBadges(); } } catch (e) {} }
    else if (d.t === 'notice') { banner(d.text, 'shiny'); toast(d.text); if (isHost) relay(d, conn); }
    else if (d.t === 'bye') { removeRemote(conn.peer); }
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
  function rawSend(obj){ if (isHost) relay(obj, null); else if (hostConn) sendHost(obj); }
  function broadcastNotice(text){ const d = { t: 'notice', text }; if (isHost) relay(d, null); else if (hostConn) sendHost(d); }
  const api = { host, join, leave, sendHit, tick, renderPanel, broadcastDefense, sendEmote, rawSend, broadcastNotice, get room(){ return room; }, get status(){ return status; }, get isHost(){ return isHost; }, get remotes(){ return remotes; }, myId };
  if (window.V6Net) window.V6Net.bindLegacy(api);
  return api;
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
  let n = 0, danced = 0;
  getEnemyList().forEach(e => {
    if (e.state === 'dead' || e.state === 'captured' || e.mirror || e.state === 'stunned') return;
    const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z);
    if (d < 9) {
      e.tauntCount = (e.tauntCount || 0) + 1;
      if (e.tauntCount >= 3) { e.tauntCount = 0; e.danceT = 3.4; e.enraged = 0; e.say('💃 신났다! 끼리끼리~', 2.6); e.play('taunt', { once: true, ts: 1.3, restart: true }); spawnBurst(e.pos.x, e.height * 0.8, e.pos.y, 0xff8ad0, { count: 16, speed: 2.6, up: 2.0 }); danced++; }
      else { e.enraged = 5.5; e.say('😡 화났다!', 1.6); n++; }
    }
  });
  if (danced) { toast('💃 도발 3번 성공! ' + danced + '마리 몬스터가 신나서 춤춘다!'); banner('💃 몬스터가 춤을 춘다!', 'shiny'); }
  else if (n) toast('😜 도발 성공! ' + n + '마리 몬스터가 흥분했다 (빠르게 달려옴!)');
  vibrate(10);
}

/* ---------------------------------------------------------------- 자동 타겟 · 스마트 상황 버튼 · 안내 빛나비 · 미니맵 *//* ---------------------------------------------------------------- 자동 타겟 · 스마트 상황 버튼 · 안내 빛나비 · 미니맵 */
let ctxTarget = null, ctxList = [], targetRing = null, guideSprite = null, lowHpAura = null, minimapCanvas = null, minimapCtx = null, mapAcc = 0;
function findContextTargets(){
  const list = [];
  if (inHouse) {
    const hsList = ROOM_HOTSPOTS[interiorKind] || HOUSE_HOTSPOTS;
    hsList.forEach(h => { if (h.id === 'dchest' && dungeonChestOpen) return; if (h.id === 'frag4' && GAME.mapFrags && GAME.mapFrags[3]) return; const d = Math.hypot(h.x - player.pos.x, h.z - player.pos.z); if (d < h.r) list.push({ type: 'house', id: h.id, label: h.label, x: h.x, z: h.z, ref: h, r: 1.2, hot: true, pri: 50 - d }); });
    list.sort((a, b) => b.pri - a.pri); return list;
  }
  getEnemyList().forEach(e => { if (e.state === 'stunned' && !e.capturing) { const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z); if (d < 5.8) { const locked = e.boss && !e.phase2; list.push({ type: 'capture', label: locked ? '2페이즈부터!' : '포획!', x: e.pos.x, z: e.pos.y, ref: e, r: e.radius + 0.3, hot: !locked, locked, pri: locked ? 60 - d : 120 - d }); } } });
  if (MG.active && MG.kind === 'treasure' && MG.chestPos) { const d = Math.hypot(MG.chestPos[0] - player.pos.x, MG.chestPos[1] - player.pos.z); if (d < 3.0) list.push({ type: 'chest', label: '열기!', x: MG.chestPos[0], z: MG.chestPos[1], r: 1.1, hot: true, pri: 130 - d }); }
  workers.forEach(w => { if (w.bubble) { const d = Math.hypot(w.group.position.x - player.pos.x, w.group.position.z - player.pos.z); if (d < 4.4) list.push({ type: 'harvest', label: '수확!', x: w.group.position.x, z: w.group.position.z, ref: w, r: 0.9, hot: true, pri: 100 - d }); } });
  // 텃밭
  for (let i = 0; i < FARM.plots.length; i++) {
    const pl = FARM.plots[i]; const d = Math.hypot(pl.x - player.pos.x, pl.z - player.pos.z); if (d > 2.1) continue;
    const f = GAME.farm[i]; if (!f) continue;
    let label = null, hot = false;
    if (!f.crop) { label = (GAME.seeds[FARM.selected] || 0) > 0 ? '🌱 심기!' : '🌱 씨앗 필요'; hot = (GAME.seeds[FARM.selected] || 0) > 0; }
    else { const def = V6L.CROP_BY[f.crop]; if (f.grow >= def.grow) { label = '🧺 수확!'; hot = true; } else if (!f.watered) { label = '💧 물주기!'; hot = true; } else { label = '⏳ 자라는 중'; hot = false; } }
    list.push({ type: 'farm', label, x: pl.x, z: pl.z, ref: { i }, r: 0.85, hot, pri: 106 - d });
  }
  // 낚시
  if (fishGame.active) {
    if (fishGame.phase === 'hook') list.push({ type: 'fishTap', label: '🎣 낚아채기!', x: player.pos.x, z: player.pos.z, r: 1.2, hot: true, pri: 260 });
    else if (fishGame.phase === 'rhythm') list.push({ type: 'fishTap', label: '🎣 리듬에 맞춰 탭!', x: player.pos.x, z: player.pos.z, r: 1.2, hot: true, pri: 262 });
  } else {
    const pdx = player.pos.x + 36, pdz = player.pos.z - 32, pd = Math.hypot(pdx, pdz);
    if (pd > 9.0 && pd < 13.2) { const ux = pdx / pd, uz = pdz / pd; list.push({ type: 'fish', label: '🎣 낚시!', x: -36 + ux * 9.3, z: 32 + uz * 9.3, r: 1.1, hot: true, pri: 104 - (pd - 9) }); }
  }
  // 정오 우물 소원
  { const d = Math.hypot(-4.6 - player.pos.x, -6.4 - player.pos.z); if (d < 2.9 && isNoon()) list.push({ type: 'well', label: '🪙 동전 던지기!', x: -4.6, z: -6.4, r: 0.9, hot: true, pri: 112 - d }); }
  // 밤 비밀 바위문
  { const d = Math.hypot(-14.6 - player.pos.x, 20.6 - player.pos.z); if (d < 2.8 && nightAmount() > 0.5) list.push({ type: 'rockdoor', label: '🪨 비밀 바위문!', x: -14.6, z: 20.6, r: 1.1, hot: true, pri: 116 - d }); }
  // v7: 황금 알 둥지 훔치기
  if (!eggCarry.active) EGG_NESTS.forEach(n => { if (!n.egg) return; const d = Math.hypot(n.x - player.pos.x, n.z - player.pos.z); if (d < 3.4) list.push({ type: 'steal', label: '🥚 알 훔치기!', x: n.x, z: n.z, ref: n, r: 1.4, hot: true, pri: 150 - d }); });
  // 삐진 펫 달래기
  if (pets[0] && (pets[0].betrayed || pets[0].sulkT > 0)) { const d = Math.hypot(pets[0].pos.x - player.pos.x, pets[0].pos.y - player.pos.z); if (d < 4) list.push({ type: 'petcalm', label: '🫶 달래기!', x: pets[0].pos.x, z: pets[0].pos.y, r: 1.0, hot: true, pri: 118 - d }); }
  npcs.forEach(n => { if (!n.active) return; const d = Math.hypot(n.x - player.pos.x, n.z - player.pos.z); if (d < 2.9) list.push({ type: 'talk', label: (n.id === 'merchant' || n.id === 'nightMerchant') ? '상점!' : '대화!', x: n.x, z: n.z, ref: n, r: 0.8, hot: n.id === 'merchant' || n.id === 'nightMerchant' || n.id === 'philosopher' || n.id === 'thiefManager', pri: 110 - d }); });
  const bell = window.__bellPos;
  if (bell && !defense.active) { const d = Math.hypot(bell.x - player.pos.x, bell.z - player.pos.z); if (d < 2.7) list.push({ type: 'bell', label: '종 울리기!', x: bell.x, z: bell.z, r: 0.8, hot: true, pri: 115 - d }); }
  ROOM_DOORS.forEach(dr => { const d = Math.hypot(dr.x - player.pos.x, dr.z - player.pos.z); if (d < 2.9) { const _ck = dr.kind === 'tavern' && (GAME.dishes || 0) < 1; list.push({ type: 'door', ref: dr, cook: dr.kind === 'tavern', label: _ck ? '🍳 요리하기!' : (dr.kind === 'tavern' ? '🍳 보물 쿡 주방 들어가기!' : dr.label), x: dr.x, z: dr.z, r: 1.0, hot: true, pri: 122 - d }); } });
  // v7.9 보물 지도 조각(필드) & 보물 발굴
  if (!inHouse) {
    for (let _fi = 0; _fi < V79.fragSprites.length; _fi++) { const f = V79.fragSprites[_fi]; if (!f.group.visible || (GAME.mapFrags && GAME.mapFrags[f.i])) continue; const d = Math.hypot(f.group.position.x - player.pos.x, f.group.position.z - player.pos.z); if (d < 2.7) list.push({ type: 'frag', label: '🗺️ 지도 조각 줍기!', x: f.group.position.x, z: f.group.position.z, ref: { i: f.i }, r: 0.9, hot: true, pri: 133 - d }); }
    if (V79.digChest && V79.digChest.visible && !GAME.mapDug) { const d = Math.hypot(5.2 - player.pos.x, 41.5 - player.pos.z); if (d < 3.0) list.push({ type: 'dig', label: '⛏️ 황금 보물 발굴!', x: 5.2, z: 41.5, r: 1.2, hot: true, pri: 136 - d }); }
  } else if (interiorKind === 'dungeon' && !(GAME.mapFrags && GAME.mapFrags[3])) { /* 던전 조각은 hotspot(frag4) 으로 처리 */ }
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
    if (ctxTarget) {
      const isCap = ctxTarget.type === 'capture';
      const e = isCap ? ctxTarget.ref : null;
      const chance = !!(e && (e.state === 'stunned' || e.hp <= e.maxHp * 0.35));
      btn.classList.add('show'); $('#ctxLabel').textContent = isCap ? (ctxTarget.locked ? '2페이즈부터' : (chance ? '포획 찬스!' : '포획')) : ctxTarget.label;
      btn.classList.toggle('hot', !!ctxTarget.hot); btn.classList.toggle('capture-hot', chance && !ctxTarget.locked);
      btn.classList.toggle('cook-cta', !!(ctxTarget.type === 'door' && ctxTarget.ref && ctxTarget.ref.kind === 'tavern' && (GAME.dishes || 0) < 1));
    } else { btn.classList.remove('show'); btn.classList.remove('cook-cta'); }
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
  // 안내 빛나비 (퀘스트 칩 클릭 시 지정 목표로 유도)
  if (guideSprite && GAME.settings && GAME.settings.guideArrow === false) { guideSprite.visible = false; }
  else if (guideSprite) {
    let gobj = null;
    if (guideOverrideT > 0) { guideOverrideT -= dt; if (guideOverride && Math.hypot(guideOverride.x - player.pos.x, guideOverride.z - player.pos.z) < 2.6) guideOverrideT = 0; }
    if (!inHouse && player.state !== 'down') {
      if (guideOverrideT > 0 && guideOverride) gobj = { x: guideOverride.x, z: guideOverride.z };
      if (!gobj) {
        const m = MISSIONS[GAME.missionIdx];
        if (m && m.kind === 'harvest') { const w = workers.find(x => x.bubble); if (w) gobj = { x: w.group.position.x, z: w.group.position.z }; }
        if (!gobj && m && m.kind === 'talk') { const n = npcs.find(x => x.id === 'philosopher' && x.active); if (n) gobj = { x: n.x, z: n.z }; }
        if (!gobj && m && m.kind === 'defense') gobj = { x: 3.6, z: 7.4 };
        if (!gobj && m && m.kind === 'capture') { const nt = nearestTarget(30); if (nt) gobj = { x: nt.x, z: nt.z }; }
        if (!gobj) gobj = { x: 10.4, z: 1.2 };
      }
    }
    if (gobj) {
      const dx = gobj.x - player.pos.x, dz = gobj.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
      const gx = player.pos.x + dx / d * Math.min(2.4, d), gz = player.pos.z + dz / d * Math.min(2.4, d);
      guideSprite.visible = true;
      guideSprite.position.set(gx + Math.sin(timeNow * 2.2) * 0.3, 1.5 + Math.sin(timeNow * 4.4) * 0.22, gz + Math.cos(timeNow * 1.7) * 0.3);
      guideSprite.scale.setScalar(0.5 + 0.14 * Math.sin(timeNow * 6));
      if (guideOverrideT > 0) guideSprite.material.color.setHex(0x9fe6ff);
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
  if (MG.active && (MG.kind === 'rhythm' || MG.kind === 'cook')) { rhythmTap(); return; }
  if (!ctxTarget) return;
  Sfx.unlock();
  const t = ctxTarget, r = t.ref;
  if (t.type === 'capture') throwCapture(r);
  else if (t.type === 'harvest') harvestWorker(r);
  else if (t.type === 'chest') openTreasureChest();
  else if (t.type === 'talk') { closeMenu(); talkTo(r); }
  else if (t.type === 'bell') { Sfx.bell(); startDefense(true); }
  else if (t.type === 'door') { const _k = (r && r.kind) || 'house'; enterRoom(_k); if (_k === 'tavern' && (GAME.dishes || 0) < 1) setTimeout(() => { try { if (inHouse && interiorKind === 'tavern' && !MG.active) startMinigame('cook'); } catch (e) {} }, 620); }
  else if (t.type === 'frag') v79CollectFrag(r.i);
  else if (t.type === 'dig') v79DigTreasure();
  else if (t.type === 'sign') openSignDialog(r);
  else if (t.type === 'farm') farmAction(r.i);
  else if (t.type === 'fish') castFish();
  else if (t.type === 'fishTap') fishTap();
  else if (t.type === 'well') wellWish();
  else if (t.type === 'rockdoor') openSecretDoor();
  else if (t.type === 'petcalm') { petBonk(); }
  else if (t.type === 'steal') { startEggCarry(r); }
  else if (t.type === 'house') {
    if (t.id === 'bed') restAtBed();
    else if (t.id === 'wardrobe') openDrawer(true);
    else if (t.id === 'shelf') { openMenu('codex'); }
    else if (t.id === 'exit') exitHouse();
    else if (t.id === 'shop') openShop('day');
    else if (t.id === 'rhythm') startMinigame('rhythm');
    else if (t.id === 'cook') startMinigame('cook');
    else if (t.id === 'dchest') openDungeonChest();
    else if (t.id === 'dboss') challengeDungeonBoss();
    else if (t.id === 'frag4') { if (v79CollectFrag(3) && V79.dungeonFrag) V79.dungeonFrag.visible = false; }
  }
}
function throwCapture(e){
  if (!e || e.state !== 'stunned' || e.capturing) return;
  if (e.boss && !e.phase2) { toast('👑 보스는 2페이즈(분노)에서만 포획할 수 있어요!'); Sfx.click(); return; }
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
  let cv = document.getElementById('minimap');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'minimap'; cv.width = 200; cv.height = 200; const zb = document.getElementById('mapBtn') || $('#hud'); zb.appendChild(cv); }
  cv.width = 200; cv.height = 200;
  minimapCanvas = cv; minimapCtx = cv.getContext('2d');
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
  try { ROOM_DOORS.forEach(dr => { if (dr.kind === 'house') return; icon(dr.x, dr.z, dr.kind === 'shop' ? '🛒' : dr.kind === 'forge' ? '🔨' : '🕳️', 12); }); } catch (e) {}
  icon(36, -32, '🐉', 14); icon(-36, 32, '🌙', 11); icon(-36, -30, '🌲', 11);
  if (MG.active && MG.kind === 'treasure' && MG.chestPos) icon(MG.chestPos[0], MG.chestPos[1], '💎', 13);
  if (thief.active) icon(thief.pos.x, thief.pos.y, '🦹', 13);
  if (worldEvent && worldEvent.id === 'meteor') icon(worldEvent.x, worldEvent.z, '🌠', 13);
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
  x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.strokeStyle = 'rgba(246,200,76,.9)'; x.lineWidth = 3; x.stroke();
  x.beginPath(); x.arc(cx, cy, R - 3, 0, TAU); x.strokeStyle = 'rgba(61,36,18,.9)'; x.lineWidth = 1.5; x.stroke();
  // 컴퍼스 눈금 + N 마크
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; const r1 = R - 1.5, r0 = R - (k % 6 === 0 ? 7 : 4); x.strokeStyle = k % 6 === 0 ? 'rgba(243,222,176,.95)' : 'rgba(255,255,255,.35)'; x.lineWidth = k % 6 === 0 ? 1.6 : 1; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); }
  x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f3deb0';
  x.beginPath(); x.arc(cx, cy - R + 12, 8, 0, TAU); x.fillStyle = 'rgba(12,17,27,.85)'; x.fill(); x.fillStyle = '#f3deb0'; x.fillText('N', cx, cy - R + 12.5);
}

/* v7.4 크리에이터 회전 드래그 (무대 영역 좌우 드래그 = 360° 턴테이블) */
window.addEventListener('pointerdown', (e) => {
  if (!creatorOpen) return;
  if (e.target && e.target.closest && e.target.closest('.creator-sheet, .creator-topbar, button, input')) return;
  creatorDrag = { id: e.pointerId, x: e.clientX }; creatorAutoYaw = false;
}, true);
window.addEventListener('pointermove', (e) => {
  if (!creatorOpen || !creatorDrag || e.pointerId !== creatorDrag.id) return;
  const dx = e.clientX - creatorDrag.x; creatorDrag.x = e.clientX;
  creatorYaw += dx * 0.012;
}, true);
window.addEventListener('pointerup', (e) => { if (creatorDrag && e.pointerId === creatorDrag.id) creatorDrag = null; }, true);
window.addEventListener('pointercancel', (e) => { if (creatorDrag && e.pointerId === creatorDrag.id) creatorDrag = null; }, true);

/* ---------------------------------------------------------------- 입력 (조이스틱 유지 + 키보드 + 버튼) */
const cam = { yaw: 0, pitch: 0.34, dist: 11.4, ty: 1.35, target: new THREE.Vector3(0, 1.5, 11.6), pos: new THREE.Vector3(0, 5, 22) };
let shake = 0, hitstop = 0, timeNow = 0;
const keys = Object.create(null);
const joy = { active: false, id: null, x: 0, y: 0, cx: 0, cy: 0, maxR: 46 };
const pointers = new Map();
let pinchDist = 0;

const _mvFwd = new THREE.Vector3();
function getMoveDir(){
  let ix = 0, iy = 0;
  if (joy.active) { ix += joy.x; iy += -joy.y; }
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
  if (keys['KeyW'] || keys['ArrowUp']) iy += 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy -= 1;
  const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
  return v78MoveVector(ix, iy);
}
function v78MoveVector(ix, iy){
  // v7.8: 실내·실외 모두 카메라의 실제 시선(getWorldDirection)을 XZ 평면에 투영 — 위로 밀면 항상 화면 위쪽으로 간다
  camera.getWorldDirection(_mvFwd);
  let fx = _mvFwd.x, fz = _mvFwd.z; const fl = Math.hypot(fx, fz);
  if (fl < 0.0001) { fx = -Math.sin(cam.yaw); fz = -Math.cos(cam.yaw); } else { fx /= fl; fz /= fl; }
  const rx = -fz, rz = fx; // forward × up → right
  return new THREE.Vector3(fx * iy + rx * ix, 0, fz * iy + rz * ix);
}
function inputMagnitude(){ const d = getMoveDir(); return Math.min(1, Math.hypot(d.x, d.z)); }
function tryAttack(){
  Sfx.unlock();
  if (MG.active && (MG.kind === 'rhythm' || MG.kind === 'cook')) { rhythmTap(); return; }
  if (player.state === 'attack') { if (player.stateT > 0.02) { player.comboQueued = true; player.bufferT = 0.18; } return; }
  if (player.state === 'idle' || player.state === 'move') startAttack(0);
  else if (player.state === 'jump' && player.y < 0.35) startAttack(0);
}
function tryRoll(){
  Sfx.unlock();
  if (MG.active && (MG.kind === 'rhythm' || MG.kind === 'cook')) { rhythmTap(); return; }
  if (player.state === 'attack' && !player.attackHit) { player.rollQueued = true; return; }
  const canCancel = player.state === 'attack' && player.attackHit;
  if (player.state !== 'idle' && player.state !== 'move' && !canCancel) return;
  if (player.rollCd > 0 || player.sp < 14 || (player.y > 0.05 && !(GAME.admin && GAME.admin.active && GAME.admin.fly))) return;
  player.sp -= 14; player.spDelay = 0.6; player.rollCd = 0.5;
  player.state = 'roll'; player.stateT = 0; player.justWindow = 0.30; player.rollQueued = false;
  const d = getMoveDir();
  if (d.lengthSq() > 0.02) { player.rollDir.copy(d).normalize(); player.facing = Math.atan2(d.x, d.z); }
  else { player.rollDir.set(Math.sin(player.facing), 0, Math.cos(player.facing)); }
  player.rollSpeed = 14.8; camPunch = Math.max(camPunch, 0.85);
  try { spawnAfterimages(player.rollDir); } catch (e) {}
  try { spawnBurst(player.pos.x, 0.45, player.pos.z, 0xfff3d6, { count: 10, speed: 2.0, up: 0.7, dur: 0.32, size: 0.34, tex: (typeof VFX_TEX !== 'undefined' && VFX_TEX.dirt_01) || null }); } catch (e) {}
  playHero('Roll', { once: true, ts: clipTs('Roll', 0.5, 1.0), fade: 0.05, restart: true });
  spawnPuff(player.pos.x, 0.18, player.pos.z, { count: 4, size: 0.4, color: 0xf3e6cc, opacity: 0.5, dur: 0.45 });
  Sfx.roll(); updateSpUI(); hideHint();
}
function tryJump(){
  Sfx.unlock();
  if (MG.active && (MG.kind === 'rhythm' || MG.kind === 'cook')) { rhythmTap(); return; }
  if (player.state === 'attack') { if (player.attackHit) { player.state = 'idle'; player.stateT = 0; } else { player.jumpQueued = true; return; } }
  if ((player.state !== 'idle' && player.state !== 'move') || player.y > 0.02) return;
  player.state = 'jump'; player.stateT = 0; player.vy = 6.6; player.jumpStage = 'start';
  playHero('Jump_Start', { once: true, ts: 1.0, fade: 0.06, restart: true });
  Sfx.jump(); spawnPuff(player.pos.x, 0.1, player.pos.z, { count: 3, size: 0.3, opacity: 0.4, dur: 0.4 });
}

function isUiTarget(t){ return !!(t && t.closest && t.closest('button, .drawer, .menu-drawer, .shop-panel, .dialog, .vitals, .top-tools, #joyZone, #actions, #btnContext, .hint, #minimap, #petPartyBar, #storyTracker, #bossBar, #fishAlert, #btnUlt, #seasonChip, .photo-exit, #creatorScr, #adminPanel, #skillBar, #chatDock, #eggChip, #bossBar, #modeChip, #openCut')); }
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
  if (p.moved > 3) { const _cs = ((GAME.settings && GAME.settings.camSens) || 100) / 100; cam.yaw -= dx * 0.0068 * _cs; cam.pitch = clamp(cam.pitch + dy * 0.0042 * _cs, inHouse ? 0.25 : 0.06, 1.08); hideHint(); }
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
  joy.active = true; joy.id = e.pointerId;
  const _fixed = !!(GAME.settings && GAME.settings.joyMode === 'fixed');
  if (_fixed) {
    const _r = joyBase.getBoundingClientRect(); joy.cx = _r.left + _r.width / 2; joy.cy = _r.top + _r.height / 2;
    joyBase.style.left = ''; joyBase.style.top = ''; joyBase.style.bottom = ''; joyBase.style.transform = '';
  } else {
    joy.cx = e.clientX; joy.cy = e.clientY;
    joyBase.style.left = joy.cx + 'px'; joyBase.style.top = joy.cy + 'px'; joyBase.style.bottom = 'auto'; joyBase.style.transform = 'translate(-50%,-50%)';
  }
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
const ZOOM_MIN = 4.2, ZOOM_MAX_OUT = 32;
function zoomMax(){ return inHouse ? 15 : ZOOM_MAX_OUT; }
const activePointers = new Map(); const pinch = { active: false, dist0: 1, dist: 1 };
function pinchPair(){ const it = [...activePointers.values()]; return it.length >= 2 ? [it[0], it[1]] : null; }
function cancelJoyForPinch(){
  if (!joy.active) return;
  if (activePointers.size && activePointers.has(joy.id)) { /* 조이스틱 손가락이 핀치에 포함된 경우에만 취소 */ } else return;
  joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
  try { joyKnob.style.transform = 'translate(0px,0px)'; joyBase.classList.remove('active'); positionJoyRest(); } catch (e) {}
}
function startPinch(){ const pair = pinchPair(); if (!pair) return; pinch.active = true; pinch.dist0 = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y) || 1; pinch.dist = pinch.dist0; cancelJoyForPinch(); pointers.clear(); hideHint(); }
function updatePinch(){ const pair = pinchPair(); if (!pair) return; const d = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y); if (d < 8) return; // v6: 벌리면(newDist>prevDist) ratio<1 → cam.dist 감소 = 줌인! 오므리면 줌아웃
  const ratio = pinch.dist / Math.max(1, d); cam.dist = clamp(cam.dist * ratio, ZOOM_MIN, zoomMax()); pinch.dist = d; }
/* v7 버그#3 수정: 핀치 후보는 '캔버스(씬)를 직접 만진 손가락'만! HUD 버튼(점프·공격·스킬…) 터치는 절대 핀치로 세지 않는다 */
function pinchCandidate(t){ return t === canvas; }
window.addEventListener('pointerdown', (e) => {
  if (!pinchCandidate(e.target)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size >= 2) startPinch();
}, true);
window.addEventListener('pointermove', (e) => {
  const p = activePointers.get(e.pointerId); if (!p) return;
  p.x = e.clientX; p.y = e.clientY;
  if (activePointers.size >= 2) { if (!pinch.active) startPinch(); updatePinch(); }
}, true);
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
  else if (e.code === 'KeyU') useUlt();
  else if (/^Digit[1-4]$/.test(e.code)) castSkill(+e.code.slice(5) - 1);
  else if (e.code === 'KeyM') toggleMount();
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
  const cxb = $('#btnContext'); if (cxb) cxb.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.unlock(); ctxAction(); });
  const bo = $('#btnOutfit'); if (bo) bo.addEventListener('click', () => openMenu('gear'));
  const bs = $('#btnShopTop'); if (bs) bs.addEventListener('click', () => { Sfx.unlock(); if (player.state === 'down') return; openShop('day'); });
  const bm = $('#btnMultiTop'); if (bm) bm.addEventListener('click', () => { Sfx.unlock(); openMenu('mp'); });
  const bbag = $('#btnBag'); if (bbag) bbag.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); openMenu('gear'); });
  const bn = $('#btnMenu'); if (bn) bn.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); if ($('#menuDrawer').classList.contains('open')) { Sfx.click(); closeMenu(); } else { Sfx.click(); openMenu('opt'); } });
  const bmc = $('#btnMenuClose'); if (bmc) bmc.addEventListener('click', () => { Sfx.click(); closeMenu(); });
  document.querySelectorAll('.mtab').forEach(b => b.addEventListener('click', () => { menuTab = b.dataset.tab; Sfx.click(); if (menuTab === 'shop') { closeMenu(); openShop('day'); return; } renderMenu(); }));
  const bst = $('#btnStart'); if (bst) { bst.addEventListener('click', (e) => { e.preventDefault(); onTitleStart(); }); bst.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { e.preventDefault(); onTitleStart(); } }); }
  const tmb = $('#titleMusic'); if (tmb) tmb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); try { Sfx.unlock(); if (!Sfx.isRunning || !Sfx.isRunning()) { Sfx.startTitle(); GAME.settings.muted = false; } else { GAME.settings.muted = !GAME.settings.muted; } applyAudioSettings(); saveGame(); } catch (er) {} updateTitleMusicBtn(); Sfx.click(); });
  const mbk = $('#menuBack'); if (mbk) mbk.addEventListener('click', (e) => { e.preventDefault(); Sfx.click(); closeMenu(); });
  const dbk = $('#dlgBack'); if (dbk) dbk.addEventListener('click', (e) => { e.preventDefault(); Sfx.click(); closeDialog(); });
  const wbk = $('#wmBack'); if (wbk) wbk.addEventListener('click', (e) => { e.preventDefault(); Sfx.click(); closeWorldMap(); });
  const bct = $('#btnCreatorTitle'); if (bct) bct.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); openCreator(true); });
  const bu = $('#btnUlt'); if (bu) bu.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.unlock(); useUlt(); });
  const fa = $('#fishAlert'); if (fa) fa.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.unlock(); fishTap(); });
  const pe = $('#photoExit'); if (pe) pe.addEventListener('click', () => { setPhotoMode(false); Sfx.click(); });
  const mb = $('#mapBtn'); if (mb) mb.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); openWorldMap(); });
  const mc = $('#mapClose'); if (mc) mc.addEventListener('click', () => { Sfx.click(); closeWorldMap(); });
  const wm = $('#worldMap'); if (wm) wm.addEventListener('pointerdown', (e) => { if (e.target === wm) closeWorldMap(); });
  const bf = $('#btnFull'); if (bf) bf.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); toggleFullscreen(); });
  for (let i = 0; i < 4; i++) { const b = $('#skill' + i); if (b) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); castSkill(i); }); }
  const skp = $('#openSkip'); if (skp) skp.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); Sfx.click(); skipCutscene(); });
  const pbs = $('#openPause'); if (pbs) pbs.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); toggleCutscenePause(); });
  // v7.3: 시네마틱은 '스킵' 버튼으로만 건너뛴다 (화면 아무 곳이나 탭해도 스킵되지 않음)
  const sb = $('#storyBtn'); if (sb) sb.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); toggleStoryPanel(); });
  const qc = $('#questChip'); if (qc) qc.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); startQuestGuide(); });
  // v7.8 interactive HUD handlers
  const gp = $('#goalPill'); if (gp) gp.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); aimAndGuide(); v79ToggleRail(null); });
  const dob = $('#dailyOrderBtn'); if (dob) dob.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); Sfx.click(); openDailyOrder(); v79ToggleRail(null); });
  const cnp = $('#comboNext'); if (cnp) cnp.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); buyNextCombo(); v79ToggleRail(null); });
  const bgc = $('#btnGacha'); if (bgc) bgc.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); openGacha(); });
  const _gc79 = $('#goalCircle'); if (_gc79) _gc79.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); v79ToggleRail('goal'); });
  const _dc79 = $('#dailyCircle'); if (_dc79) _dc79.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); v79ToggleRail('daily'); });
  const _cc79 = $('#comboCircle'); if (_cc79) _cc79.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); v79ToggleRail('combo'); });
  const _fc79 = $('#feastCircle'); if (_fc79) _fc79.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); v79ToggleRail('feast'); });
  const _fcd79 = $('#feastCard'); if (_fcd79) _fcd79.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); v79FeastClaim(); v79ToggleRail(null); });
  document.querySelectorAll('[data-v79emote]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); v79QuickEmote(b.dataset.v79emote); }));
  try { const fa = document.querySelector('#fishRhythm .fr-tap'); if (fa) fa.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); fishTap(); }); } catch (e) {}
  const gc = $('#gachaClose'); if (gc) gc.addEventListener('click', (e) => { e.preventDefault(); Sfx.click(); closeGacha(); });
  const gm = $('#gachaModal'); if (gm) gm.addEventListener('pointerdown', (e) => { if (e.target === gm) closeGacha(); });
  const g1 = $('#gacha1'); if (g1) g1.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); gachaPull(1); });
  const g5 = $('#gacha5'); if (g5) g5.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); gachaPull(5); });
  const grs = $('#grSkip'); if (grs) grs.addEventListener('click', (e) => { e.preventDefault(); hideGachaReveal(); });
  const grv = $('#gachaReveal'); if (grv) grv.addEventListener('click', (e) => { hideGachaReveal(); });
  const sp = $('#storyPanel'); if (sp) sp.addEventListener('click', (e) => {
    const m = e.target.closest && e.target.closest('#modeChip'); if (m) { e.preventDefault(); Sfx.click(); toggleMode(); return; }
    const g = e.target.closest && e.target.closest('#spGuide'); if (g) { e.preventDefault(); Sfx.click(); toggleStoryPanel(false); startQuestGuide(); return; }
  });
  const qp = $('#qPotion'); if (qp) qp.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); quickslotPotion(); });
  const qo = $('#qOrb'); if (qo) qo.addEventListener('click', (e) => { e.preventDefault(); Sfx.unlock(); quickslotOrb(); });
  // 모든 탭/클릭에서 오디오 잠금 해제 (효과음·Animalese 보장)
  const unlockAll = () => { try { Sfx.unlock(); window.Animalese && window.Animalese.unlock(); } catch (e) {} };
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, unlockAll, { capture: true, passive: true }));
  ChatUI.init();
  syncViewport();
}
function syncViewport(){
  try {
    const vv = window.visualViewport; const h = vv ? vv.height : window.innerHeight;
    document.documentElement.style.setProperty('--app-h', Math.round(h) + 'px');
    // v7.8 안드로이드 가로 키보드: 채팅 열림 + (화면 높이 460px 이하 또는 visualViewport가 줄어듦) → 한 줄 바 [입력][보내기][✕]를 키보드 바로 위에 고정
    const kbH = Math.max(0, Math.round(window.innerHeight - h));
    document.documentElement.style.setProperty('--kb-h', kbH + 'px');
    const chatOpen = !!(window.ChatUI && ChatUI.isOpen && ChatUI.isOpen());
    const inpFocused = document.activeElement && document.activeElement.id === 'chatInput';
    const short = window.innerHeight <= 460 || kbH > 110;
    document.body.classList.toggle('kbd-open', chatOpen && (short || inpFocused) && short);
  } catch (e) {}
}
window.addEventListener('resize', () => setTimeout(syncViewport, 60));
window.addEventListener('orientationchange', () => setTimeout(syncViewport, 240));
try { window.visualViewport && window.visualViewport.addEventListener('resize', syncViewport); window.visualViewport && window.visualViewport.addEventListener('scroll', syncViewport); } catch (e) {}
function quickslotPotion(){
  if (GAME.items.potion <= 0) { toast('회복 물약이 없어요 — 상점에서 구매하세요'); Sfx.click(); return; }
  if (player.hp >= player.maxHp) { toast('이미 체력이 가득해요'); Sfx.click(); return; }
  GAME.items.potion--; player.hp = Math.min(player.maxHp, player.hp + 50); updateHpUI(); updateHUD(); Sfx.rest();
  spawnRing(player.pos.x, player.pos.z, { color: 0x9fe6ff, r0: 0.3, r1: 1.8, dur: 0.5, opacity: 0.9 });
  toast('회복 물약 — HP +50'); saveGame();
}
function quickslotOrb(){
  if (ctxList && ctxList.length) { const t = ctxList.find(x => x.type === 'capture' && !x.locked); if (t) { throwCapture(t.ref); return; } }
  if (GAME.orbs <= 0) { toast('포획 구슬이 없어요 — 상점에서 구매하세요'); Sfx.click(); return; }
  toast('포획 구슬은 기절한 몬스터 가까이에서 던질 수 있어요'); Sfx.click();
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
  [{ id: 'none', name: '없음', dmg: 0 }].concat(WEAPONS).forEach(w => {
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
  if (player.comboCount > (GAME.maxCombo || 0)) GAME.maxCombo = player.comboCount;
  const badge = $('#comboBadge'); if (!badge) return;
  if (player.comboCount >= 2 && player.comboTimer > 0) {
    const n = $('#comboNum'); if (n) n.textContent = player.comboCount;
    badge.classList.toggle('t1', player.comboCount >= 5 && player.comboCount < 10);
    badge.classList.toggle('t2', player.comboCount >= 10 && player.comboCount < 20);
    badge.classList.toggle('t3', player.comboCount >= 20);
    badge.classList.add('on');
    if (punch) { badge.classList.remove('punch'); void badge.offsetWidth; badge.classList.add('punch'); }
    const bar = $('#comboBar'); if (bar) bar.style.width = clamp(player.comboTimer / 2.8 * 100, 0, 100) + '%';
  } else { badge.classList.remove('on', 't1', 't2', 't3'); }
}
let vignetteT = 0;
function hurtVignette(){ const v = $('#hitVignette'); v.classList.add('on'); vignetteT = 0.18; }
let hintHidden = false, hintTimer = null;
function hideHint(){ if (hintHidden) return; hintHidden = true; $('#hint').classList.add('gone'); }

/* ---------------------------------------------------------------- 플레이어 업데이트 */
function spawnWindStreak(x, z, facing, color){
  if (Math.random() > 0.55) return;
  const fx = -Math.sin(facing), fz = -Math.cos(facing);
  const sx = x + fx * 1.2 + rand(-0.5, 0.5), sz = z + fz * 1.2 + rand(-0.5, 0.5);
  spawnBurst(sx, 0.55 + rand(0, 0.9), sz, color || 0xffffff, { count: 2, speed: 1.3, dur: 0.26, size: 0.14, grav: 0, up: 0.2 });
}
function updatePlayer(dt, t){
  player.invuln = Math.max(0, player.invuln - dt); player.rollCd = Math.max(0, player.rollCd - dt); player.tauntCd = Math.max(0, player.tauntCd - dt);
  if (player.shieldT > 0) player.shieldT = Math.max(0, player.shieldT - dt);
  if (player.roarT > 0) player.roarT = Math.max(0, player.roarT - dt);
  if (player.berserkT > 0) player.berserkT = Math.max(0, player.berserkT - dt);
  if (player.stealthT > 0) { player.stealthT = Math.max(0, player.stealthT - dt); if (player.stealthT <= 0) player.stealthAtk = false; }
  tickSkills(dt);
  player.justWindow = Math.max(0, (player.justWindow || 0) - dt);
  if (player.perfectT > 0) player.perfectT = Math.max(0, player.perfectT - dt);
  if (player.critWindow > 0) player.critWindow = Math.max(0, player.critWindow - dt);
  if (player.comboTimer > 0) { player.comboTimer -= dt; const cb = $('#comboBar'); if (cb) cb.style.width = clamp(player.comboTimer / 2.8 * 100, 0, 100) + '%'; if (player.comboTimer <= 0) { player.comboCount = 0; updateComboUI(); } }
  if (camPunch > 0) camPunch = Math.max(0, camPunch - dt * 3.4);
  const bf = GAME.buffs || {};
  ['dmgT', 'charmT', 'spdT', 'goldT', 'critT', 'blessT', 'atkUpT', 'spdUpT', 'critUpT', 'regenT', 'fireSlashT'].forEach(k => { if (bf[k] > 0) bf[k] = Math.max(0, bf[k] - dt); });
  if (player.bufferT > 0) player.bufferT = Math.max(0, player.bufferT - dt);
  if (bf.regenT > 0 && player.hp < player.maxHp && player.state !== 'down') { player.hp = Math.min(player.maxHp, player.hp + 2.5 * dt); player.regenAcc = (player.regenAcc || 0) + dt; if (player.regenAcc >= 0.5) { player.regenAcc = 0; updateHpUI(); } }
  if (player.spDelay > 0) player.spDelay -= dt; else if (player.state !== 'roll') player.sp = Math.min(player.maxSp, player.sp + 22 * dt);
  const dir = getMoveDir(); const mag = Math.min(1, Math.hypot(dir.x, dir.z));
  const kbMoving = !!(keys['KeyW'] || keys['KeyA'] || keys['KeyS'] || keys['KeyD'] || keys['ArrowUp'] || keys['ArrowDown'] || keys['ArrowLeft'] || keys['ArrowRight']);
  player.moving = false; player.speed = 0;
  const comboSpdBonus = (player.comboTimer > 0 ? (player.comboCount >= 20 ? 1.18 : player.comboCount >= 10 ? 1.12 : player.comboCount >= 5 ? 1.07 : 1) : 1) * (1 + bonusValue('spd')) * (bf.spdT > 0 ? 1.15 : 1) * (bf.spdUpT > 0 ? 1.25 : 1);
  const adminMul = (GAME.admin && GAME.admin.active) ? (GAME.admin.fly ? 2.8 : 1.5) : 1;
  const rideMul = ridingPet ? 1.85 : 1;
  switch (player.state) {
    case 'idle': case 'move': {
      let speed = 0, sprint = false;
      if (mag > 0.04) {
        sprint = (keys['ShiftLeft'] || keys['ShiftRight'] || (joy.active && !kbMoving && mag > 0.93)) && player.sp > 1;
        const base = (sprint ? 9.3 : 5.1) * ((WEAPON_BY_ID[GAME.gear.weapon] || {}).speed || 1); // v7.8: 기본 이동 +35% · 스퍼트 9.3 (Hades/Brawl Stars 손맛)
        speed = base * mag * player.speedMul * comboSpdBonus * adminMul * rideMul * ((GAME.mult && GAME.mult.speed) || 1) * (eggCarry.active ? 0.86 : 1) * (eggCarry.boostT > 0 ? 1.42 : 1) * (player.roarT > 0 ? 1.1 : 1) * (player.inPond ? 0.84 : 1);
        if (sprint && !ridingPet) { player.sp = Math.max(0, player.sp - 12.5 * dt); player.spDelay = 0.55; }
        const nx = dir.x / (Math.hypot(dir.x, dir.z) || 1), nz = dir.z / (Math.hypot(dir.x, dir.z) || 1);
        player.pos.x += nx * speed * dt; player.pos.z += nz * speed * dt;
        const target = Math.atan2(nx, nz); let da = target - player.facing; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; player.facing += da * Math.min(1, 14 * dt);
        player.moving = true; player.speed = speed;
        if (speed < 2.2) playHero('Walk_Loop', { loop: true, ts: clamp(speed / 1.7, 0.9, 1.6) });
        else if (sprint || ridingPet) playHero('Sprint_Loop', { loop: true, ts: clamp(speed / 6.2, 1.22, 1.46) });
        else playHero('Jog_Fwd_Loop', { loop: true, ts: clamp(speed / 3.3, 1.08, 1.42) });
        player.stepT -= dt;
        if (player.stepT <= 0) {
          player.stepT = sprint || ridingPet ? 0.17 : 0.24;
          const onStone = Math.hypot(player.pos.x, player.pos.z) < 10.2 || (Math.abs(player.pos.x) < 2.4 && player.pos.z > 12);
          spawnPuff(player.pos.x - nx * 0.25, 0.08, player.pos.z - nz * 0.25, { count: sprint ? 2 : 1, size: sprint ? 0.42 : 0.26, opacity: 0.34, dur: 0.4, vy: 0.28 });
          Sfx.step(player.inPond ? 'water' : (onStone ? 'stone' : 'grass'));
          if (sprint || ridingPet) spawnWindStreak(player.pos.x, player.pos.z, player.facing, sprint ? 0xffffff : 0xffd0a0);
        }
      } else playHero('Idle_Loop', { loop: true, ts: 1 });
      player.state = mag > 0.04 ? 'move' : 'idle'; player.stateT += dt; break;
    }
    case 'jump': {
      player.stateT += dt;
      if (mag > 0.04) {
        const nl = Math.hypot(dir.x, dir.z) || 1; const sp = 4.2 * mag * player.speedMul;
        player.pos.x += dir.x / nl * sp * dt; player.pos.z += dir.z / nl * sp * dt;
        const target = Math.atan2(dir.x, dir.z); let da = target - player.facing; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; player.facing += da * Math.min(1, 9 * dt);
      }
      player.vy -= 17.5 * dt; player.y += player.vy * dt;
      const _gjy = inHouse ? 0 : groundY(player.pos.x, player.pos.z);
      if (player.vy < 0 && player.jumpStage !== 'fall') { player.jumpStage = 'fall'; playHero('Jump_Loop', { loop: true, ts: 1.0, fade: 0.1, restart: true }); }
      if (player.y <= _gjy) {
        player.y = _gjy; player.vy = 0; player.state = 'idle'; player.stateT = 0; player.jumpStage = '';
        playHero('Jump_Land', { once: true, ts: 1.2, fade: 0.05, restart: true });
        spawnRing(player.pos.x, player.pos.z, { color: 0xfff0c0, r0: 0.25, r1: 1.35, dur: 0.36, opacity: 0.75, y: 0.07 });
        spawnPuff(player.pos.x, 0.1, player.pos.z, { count: 5, size: 0.36, opacity: 0.45, dur: 0.42 });
        Sfx.land(); vibrate(8);
      }
      break;
    }
    case 'roll': {
      player.stateT += dt; const k = clamp(player.stateT / 0.44, 0, 1); const sp = player.rollSpeed * (1 - k * 0.62);
      player.pos.x += player.rollDir.x * sp * dt; player.pos.z += player.rollDir.z * sp * dt;
      if (Math.random() < dt * 30) spawnPuff(player.pos.x, 0.14, player.pos.z, { count: 1, size: 0.34, opacity: 0.42, dur: 0.4, vy: 0.3 });
      if (player.stateT >= 0.44) { player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.12 }); }
      break;
    }
    case 'attack': {
      const c = COMBO[player.attackIdx]; player.stateT += dt * (player.berserkT > 0 ? 1.4 : 1);
      if (player.stateT < c.hitAt) { const fx = Math.sin(player.facing), fz = Math.cos(player.facing); player.pos.x += fx * (c.heavy ? 1.6 : 2.3) * dt; player.pos.z += fz * (c.heavy ? 1.6 : 2.3) * dt; }
      if (!player.attackHit && player.stateT >= c.hitAt) { player.attackHit = true; doSlashHit(c); }
      // 대시 캔슬: 히트 직후 구르기/점프 입력이 들어오면 공격 후딜을 끊고 바로 회피·도약!
      if (player.attackHit && player.rollQueued) {
        player.rollQueued = false;
        if (player.rollCd <= 0 && player.sp >= 14) { player.state = 'idle'; player.stateT = 0; tryRoll(); break; }
      }
      if (player.attackHit && player.jumpQueued) {
        player.jumpQueued = false;
        if (player.y <= 0.02) { player.state = 'idle'; player.stateT = 0; tryJump(); break; }
      }
      if (player.stateT >= c.dur) {
        const nIdx = player.attackIdx + 1;
        if ((player.comboQueued || (player.bufferT || 0) > 0) && nIdx < COMBO.length && isComboUnlocked(nIdx)) { player.bufferT = 0; startAttack(nIdx); }
        else { player.comboQueued = false; player.attackIdx = 0; player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.12 }); }
      }
      break;
    }
    case 'hit': { player.stateT += dt; if (player.stateT >= 0.24) { player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.14 }); } break; }
    case 'down': { player.stateT += dt; if (player.stateT >= 1.9) respawnPlayer(); break; }
    case 'preview': { player.stateT += dt; previewAdvance(player.stateT); if (player.stateT >= player.previewDur) endPreview(); break; }
  }
  if (GAME.admin && GAME.admin.active && GAME.admin.fly && player.state !== 'jump') { player.y = 2.5 + Math.sin(t * 2.2) * 0.18; player.vy = 0; }
  if (player.knock.lengthSq() > 0.01) { player.pos.x += player.knock.x * dt; player.pos.z += player.knock.z * dt; player.knock.multiplyScalar(Math.exp(-9 * dt)); }
  if (inHouse) {
    // v7.9: 던전을 2배 이상 확장 (거대 석조 전당) — 던전만 넓은 경계
    if (interiorKind === 'dungeon') { player.pos.x = clamp(player.pos.x, -9.4, 9.4); player.pos.z = clamp(player.pos.z, -15.0, 12.0); }
    else { player.pos.x = clamp(player.pos.x, -5.6, 5.6); player.pos.z = clamp(player.pos.z, -4.7, 4.5); }
  }
  else {
    collideXZ(player.pos, 0.42);
    // v7.3 달빛 연못: 깊은 곳은 막고 얕은 가장자리만 첨벙이며 걷는다
    const pdx = player.pos.x - POND.x, pdz = player.pos.z - POND.z, pd = Math.hypot(pdx, pdz);
    if (pd < POND_WADE_R) { if (pd < 0.001) { player.pos.x = POND.x + POND_WADE_R; player.pos.z = POND.z; } else { const sc = POND_WADE_R / pd; player.pos.x = POND.x + pdx * sc; player.pos.z = POND.z + pdz * sc; } }
    const inPond = pd < POND.r + 0.35;
    if (inPond && !player.inPond) { spawnRing(player.pos.x, player.pos.z, { color: 0xd8f4ff, r0: 0.3, r1: 2.2, dur: 0.7, opacity: 0.85, y: 0.078 }); spawnBurst(player.pos.x, 0.2, player.pos.z, 0xcff4ff, { count: 12, speed: 2.6, up: 2.2, dur: 0.55, size: 0.18, grav: 4 }); }
    player.inPond = inPond;
    if (inPond) {
      player.wadeT = (player.wadeT || 0) - dt;
      if (player.wadeT <= 0 && (player.moving || player.state === 'move')) {
        player.wadeT = 0.32;
        spawnRing(player.pos.x, player.pos.z, { color: 0x8fe6ff, r0: 0.35, r1: 1.7, dur: 0.6, opacity: 0.8, y: 0.075 });
        spawnRing(player.pos.x, player.pos.z, { color: 0xd8f4ff, r0: 0.22, r1: 1.0, dur: 0.45, opacity: 0.7, y: 0.079 });
        spawnBurst(player.pos.x, 0.2, player.pos.z, 0xcff4ff, { count: 8, speed: 2.2, up: 1.8, dur: 0.45, size: 0.17 });
        if (Math.random() < 0.45) { try { Sfx.water(); } catch (e) {} }
      }
    }
  }
  // v7.9: 지형 높이 동기화 — 걷기/대기/구르기 중엔 렌더된 언덕 윗면(groundY)에 딱 붙는다. 점프/관리자 비행 중엔 그대로.
  if (!inHouse && player.state !== 'jump' && !(GAME.admin && GAME.admin.active && GAME.admin.fly)) {
    const _gy = groundY(player.pos.x, player.pos.z);
    if (Math.abs(_gy - player.y) > 1.2) player.y = _gy;
    else if (Math.abs(_gy - player.y) > 0.0005) player.y += (_gy - player.y) * Math.min(1, dt * 22);
    if (Math.abs(_gy - player.y) < 0.002) player.y = _gy;
  }
  if (inHouse && player.state !== 'jump' && player.y !== 0) player.y = 0;
  if (ridingPet) {
    heroRoot.position.set(player.pos.x, (player.y || 0) + 1.55 + Math.sin(t * 6) * 0.06, player.pos.z);
    heroRoot.rotation.y = player.facing;
  } else {
    heroRoot.position.set(player.pos.x, player.y, player.pos.z); heroRoot.rotation.y = creatorOpen ? heroRoot.rotation.y : player.facing;
  }
  const blink = player.invuln > 0.55 && player.state !== 'down' ? (Math.floor(t * 16) % 2 === 0) : true;
  heroModel.visible = blink;
  if (heroMixer) heroMixer.update(dt);
  if (player.state === 'idle' || player.state === 'move') ensureHeroPose();
  if (heroBlob) {
    heroBlob.position.set(player.pos.x, 0.052, player.pos.z);
    const bk = clamp(1 - player.y * 0.24, 0.5, 1); heroBlob.scale.set(1.5 * bk, 1.5 * bk, 1); heroBlob.material.opacity = 0.5 * bk; heroBlob.visible = player.state !== 'down' && !ridingPet;
  }
  if (swordGlow) { const lv = GAME.upgrades.weapon || 0; const base = lv <= 0 ? 0.05 : lv <= 3 ? 0.26 + lv * 0.05 : lv <= 6 ? 0.42 + (lv - 3) * 0.06 : 0.62 + (lv - 6) * 0.08; swordGlow.material.opacity = base * (0.82 + 0.24 * Math.sin(t * 5)); }
  updateSpUI();
}

/* ---------------------------------------------------------------- 카메라 *//* ---------------------------------------------------------------- 카메라 */
const _camTarget = new THREE.Vector3(), _camPos = new THREE.Vector3();
function updateCamera(dt){
  if (creatorOpen) {
    // v7.4: 세로 = 상단 55% 무대 중앙, 가로 = 좌측 50% 무대 중앙에 히어로 전신이 꽉 차게
    const W = window.innerWidth, H = window.innerHeight, land = W > H;
    const fov = land ? 40 : 44;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const hy = 0.98;                                  // 히어로 몸통 중심 높이
    const dist = land ? 4.3 : 6.6;
    const cx = land ? 0.25 : 0.5, cy = land ? 0.5 : 0.275; // 무대 중심(화면 비율)
    const halfH = Math.tan(fov * Math.PI / 360) * dist;
    const aspect = W / H || 1;
    const lookX = player.pos.x + 0.26 + (0.5 - cx) * 2 * halfH * aspect;
    const lookY = hy - (0.5 - cy) * 2 * halfH;
    const camY = hy + 0.22 + dist * 0.06;
    cam.pos.set(player.pos.x, camY, player.pos.z + dist);
    cam.target.set(lookX, lookY, player.pos.z);
    camera.position.copy(cam.pos);
    camera.lookAt(lookX, lookY, player.pos.z);
    return;
  }
  if (inHouse) { if (interiorKind === 'dungeon') _camTarget.set(player.pos.x * 0.45, 0.9, -6.0 + player.pos.z * 0.62); else _camTarget.set(player.pos.x * 0.2, 0.9, -0.8 + player.pos.z * 0.15); }
  else _camTarget.set(player.pos.x, cam.ty + player.y * 0.55, player.pos.z);
  cam.target.lerp(_camTarget, 1 - Math.exp(-7 * dt));
  try { v80UpdatePan(dt); } catch (e) {}
  if (cam.zoomKick > 0) cam.zoomKick = Math.max(0, cam.zoomKick - dt * 3.6);
  const _bossPull = (V80.bossCamT > 0) ? 3.4 * clamp(V80.bossCamT / 0.9, 0, 1) : 0;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cd = Math.max(2.2, cam.dist + (cam.zoomKick || 0) - camPunch * 1.35 + _bossPull);
  _camPos.set(cam.target.x + Math.sin(cam.yaw) * cp * cd, cam.target.y + sp * cd, cam.target.z + Math.cos(cam.yaw) * cp * cd);
  if (!inHouse && _camPos.y < 0.6) _camPos.y = 0.6;
  if (inHouse) { if (interiorKind === 'dungeon') { _camPos.x = clamp(_camPos.x, -11, 11); _camPos.y = clamp(_camPos.y, 8, 26); _camPos.z = clamp(_camPos.z, 10, 36); } else { _camPos.x = clamp(_camPos.x, -2.5, 2.5); _camPos.y = clamp(_camPos.y, 5.5, 14); _camPos.z = clamp(_camPos.z, 10, 19.5); } }
  cam.pos.lerp(_camPos, 1 - Math.exp(-8 * dt));
  camera.position.copy(cam.pos);
  if (shake > 0.001) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; camera.position.z += (Math.random() - 0.5) * shake; shake *= Math.exp(-11 * dt); }
  camera.lookAt(cam.target.x, cam.target.y + 0.25, cam.target.z);
  if (!inHouse) { sun.position.set(player.pos.x + SUN_DIR.x * 46, SUN_DIR.y * 46, player.pos.z + SUN_DIR.z * 46); sun.target.position.set(player.pos.x, 0, player.pos.z); rimLight.position.set(player.pos.x + SUN_DIR.x * 26, 10, player.pos.z - SUN_DIR.z * 30); }
  // v7: 줌 거리에 맞춘 동적 안개 (줌아웃 32에서도 지평선이 자연스럽게 먼 안개로 이어짐)
  if (scene.fog && scene.fog.isFog) {
    const gq = GAME.gfx || 'mid';
    const nearBase = gq === 'low' ? 3.6 : gq === 'high' ? 4.4 : 4.0;
    scene.fog.near = clamp(cam.dist * nearBase, 46, 150);
    scene.fog.far = clamp(cam.dist * (gq === 'low' ? 9 : 12.5), 195, 430);
    camera.far = Math.max(520, scene.fog.far + 120); camera.updateProjectionMatrix();
  }
}
const _pv = new THREE.Vector3();
function project(x, y, z){ _pv.set(x, y, z).project(camera); return { x: (_pv.x * 0.5 + 0.5) * window.innerWidth, y: (-_pv.y * 0.5 + 0.5) * window.innerHeight, visible: _pv.z < 1 && _pv.z > -1 }; }

/* ---------------------------------------------------------------- 앰비언트 · 프레임 루프 */
const clock = new THREE.Clock();
let frameCount = 0, thiefSpawnT = 14, simPaused = false;
function updateAmbient(dt, t){
  for (let i = 0; i < WIND_MATS.length; i++) { const sh = WIND_MATS[i].userData && WIND_MATS[i].userData._sh; if (sh && sh.uniforms && sh.uniforms.uWindT) sh.uniforms.uWindT.value = t; }
  for (let i = 0; i < SWAY.length; i++) { const s = SWAY[i]; s.obj.rotation.z = Math.sin(t * s.speed + s.phase) * s.amp; s.obj.rotation.x = Math.cos(t * s.speed * 0.8 + s.phase * 1.3) * s.amp * 0.55; }
  // v7.5 풍차 날개 회전
  for (let i = 0; i < WINDMILLS.length; i++) { try { WINDMILLS[i].node.rotation.z = t * WINDMILLS[i].speed; } catch (e) {} }
  // v7.5 꽃잎·나비·연못 윤슬
  if (blossomPetals && blossomPetals.visible) {
    const pa = blossomPetals.geometry.attributes.position.array; const ps = blossomPetals.userData.seeds; const PN = ps.length;
    for (let i = 0; i < PN; i++) { const d = ps[i]; pa[i * 3] += (Math.sin(t * 0.7 + d.ph) * 0.45 + 0.32) * dt; pa[i * 3 + 1] -= (0.28 + d.w * 0.22) * dt; pa[i * 3 + 2] += Math.cos(t * 0.55 + d.ph * 1.3) * 0.4 * dt; if (pa[i * 3 + 1] < 0.2) { pa[i * 3 + 1] = 6.5 + (i % 4) * 0.5; const a0 = Math.random() * TAU; pa[i * 3] = d.ax + Math.cos(a0) * d.r; pa[i * 3 + 2] = d.az + Math.sin(a0) * d.r; } }
    blossomPetals.geometry.attributes.position.needsUpdate = true;
  }
  if (butterflies && butterflies.visible) {
    const _bd = butterflies; const _o = window.__bfObj || (window.__bfObj = new THREE.Object3D());
    for (let i = 0; i < butterflyData.length; i++) { const b = butterflyData[i]; const ang = t * b.sp + b.ph; const bx = b.ax + Math.cos(ang) * b.rad + Math.sin(t * 1.7 + b.ph) * 0.5; const bz = b.az + Math.sin(ang * 0.85) * b.rad + Math.cos(t * 1.3 + b.ph) * 0.5; const by = b.y + Math.sin(t * 2.2 + b.ph) * 0.35; const yaw = Math.atan2(Math.cos(ang) * -1, Math.sin(ang * 0.85) * -1) + Math.PI * 0.5; const flap = Math.sin(t * 21 + b.ph) * 0.95; for (let w = 0; w < 2; w++) { _o.position.set(bx, by, bz); _o.rotation.set(0.35, yaw + (w ? -flap : flap), w ? -0.25 : 0.25); _o.scale.setScalar(1); _o.updateMatrix(); _bd.setMatrixAt(i * 2 + w, _o.matrix); } }
    _bd.instanceMatrix.needsUpdate = true;
  }
  for (let i = 0; i < POND_RIPPLES.length; i++) { const r = POND_RIPPLES[i]; const kk2 = ((t / r.per + r.ph) % 1); r.mesh.scale.setScalar(0.5 + kk2 * 2.4); r.mesh.material.opacity = (1 - kk2) * 0.42; }
  if (butterflies) { const showB = !inHouse && GAME.gfx !== 'low'; if (butterflies.visible !== showB) butterflies.visible = showB; }
  if (pollen) {
    const arr = pollen.geometry.attributes.position.array, n = arr.length / 3;
    const pt = seasonParticle || { type: 'pollen', speed: 0.5 };
    const fall = pt.type === 'snow' || pt.type === 'petal' || pt.type === 'leaf' || pt.type === 'rain';
    const rise = pt.type === 'bubble';
    for (let i = 0; i < n; i++) {
      if (fall) {
        arr[i * 3 + 1] -= (pt.speed || 0.6) * dt * (0.7 + (i % 5) * 0.12);
        arr[i * 3] += (Math.sin(t * 0.8 + i) * 0.5 + 0.35) * dt * (pt.type === 'rain' ? 0.3 : 1.4);
        arr[i * 3 + 2] += Math.cos(t * 0.6 + i * 1.7) * dt * (pt.type === 'rain' ? 0.1 : 1.1);
        if (arr[i * 3 + 1] < 0.15) arr[i * 3 + 1] = 9.0 + (i % 4) * 0.4;
      } else if (rise) {
        arr[i * 3 + 1] += (0.7 + (i % 3) * 0.2) * dt;
        arr[i * 3] += Math.sin(t * 0.9 + i) * dt * 0.4; arr[i * 3 + 2] += Math.cos(t * 0.7 + i * 1.3) * dt * 0.4;
        if (arr[i * 3 + 1] > 9.0) arr[i * 3 + 1] = 0.3;
      } else {
        arr[i * 3 + 1] += dt * 0.16; arr[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.25 + dt * 0.12; arr[i * 3 + 2] += Math.cos(t * 0.4 + i * 1.7) * dt * 0.2;
        if (arr[i * 3 + 1] > 9.2) arr[i * 3 + 1] = 0.25;
      }
      const r = Math.hypot(arr[i * 3], arr[i * 3 + 2]); if (r > 58) { arr[i * 3] *= 0.4; arr[i * 3 + 2] *= 0.4; arr[i * 3 + 1] = 0.6 + Math.random() * 3; }
    }
    pollen.geometry.attributes.position.needsUpdate = true;
  }
  if (!inHouse) { window.__founT = (window.__founT || 0) - dt; if (window.__founT <= 0) { window.__founT = 0.5; spawnRing(0, 0, { color: 0x9fe6ff, r0: 0.35, r1: 1.55, dur: 1.1, opacity: 0.45, y: 0.46 }); spawnRing(0, 0, { color: 0xd6f6ff, r0: 0.25, r1: 1.1, dur: 0.9, opacity: 0.4, y: 0.465 }); }
    window.__founDT = (window.__founDT || 0) - dt; if (window.__founDT <= 0) { window.__founDT = 0.2; spawnBurst(rand(-0.55, 0.55), 2.0, rand(-0.55, 0.55), 0xcfefff, { count: 3, speed: 1.15, up: 1.5, dur: 0.85, size: 0.14, grav: 7.0 }); if (Math.random() < 0.45) spawnPuff(rand(-0.4, 0.4), 1.45, rand(-0.4, 0.4), { count: 1, size: 0.5, color: 0xe6f7ff, opacity: 0.22, dur: 1.3, grow: 2.5, vy: 0.55 }); }
    window.__campSmoke = (window.__campSmoke || 0) - dt; if (window.__campSmoke <= 0) { window.__campSmoke = 0.5; spawnPuff(-7.2 + rand(-0.18, 0.18), 1.35, 5.6 + rand(-0.18, 0.18), { count: 1, size: 0.62, color: 0xd8d4ce, opacity: 0.26, dur: 2.2, grow: 3.2, vy: 0.9 }); }
  } else if (interiorKind === 'forge') {
    window.__forgeSmoke = (window.__forgeSmoke || 0) - dt; if (window.__forgeSmoke <= 0) { window.__forgeSmoke = 0.55; spawnPuff(rand(-0.2, 0.2), 2.0, -4.45 + rand(-0.1, 0.1), { count: 1, size: 0.58, color: 0xd8d0c8, opacity: 0.26, dur: 1.9, grow: 3.0, vy: 0.85 }); }
  } else if (interiorKind === 'dungeon') {
    window.__dunEmberT = (window.__dunEmberT || 0) - dt;
    if (window.__dunEmberT <= 0) { window.__dunEmberT = 0.26; spawnBurst(-2.35 + rand(-0.2, 0.2), 1.95, 3.35 + rand(-0.15, 0.15), 0xffb050, { count: 3, speed: 0.7, up: 1.9, dur: 1.0, size: 0.13, grav: -0.4 }); spawnBurst(2.35 + rand(-0.2, 0.2), 1.95, 3.35 + rand(-0.15, 0.15), 0xffb050, { count: 3, speed: 0.7, up: 1.9, dur: 1.0, size: 0.13, grav: -0.4 }); if (Math.random() < 0.5) spawnPuff(-2.35 + rand(-0.15, 0.15), 2.25, 3.35, { count: 1, size: 0.4, color: 0x8a8580, opacity: 0.25, dur: 1.4, grow: 2.6, vy: 0.65 }); if (Math.random() < 0.4) spawnBurst(rand(-1, 1) < 0 ? -2.6 : 2.6, 2.5, -4.6, 0xffa040, { count: 2, speed: 0.5, up: 1.4, dur: 0.8, size: 0.11, grav: -0.3 }); }
    const _ar = dungeonArena;
    if (_ar) { const pa = (t * 0.85) % 1, pb = (t * 0.85 + 0.5) % 1; _ar.ringA.scale.setScalar(0.88 + pa * 0.24); _ar.ringA.material.opacity = 0.8 * (1 - Math.abs(pa - 0.45) * 1.4); _ar.ringA.rotation.z = t * 0.32; _ar.ringB.scale.setScalar(0.92 + pb * 0.16); _ar.ringB.material.opacity = 0.62 * (1 - Math.abs(pb - 0.45) * 1.5); _ar.ringB.rotation.z = -t * 0.2; _ar.pips.forEach((m, i) => { m.rotation.y = t * 2 + i; m.position.y = 1.15 + Math.sin(t * 2.4 + i * 1.6) * 0.12; }); }
    if (dungeonChestRing) { dungeonChestRing.material.opacity = 0.42 + 0.24 * Math.sin(t * 3.2); dungeonChestRing.rotation.z = t * 0.4; }
    for (let i = 0; i < dungeonFlames.length; i++) { const f = dungeonFlames[i]; const fl = 0.86 + 0.22 * Math.sin(t * 15 + f.ph) * Math.sin(t * 6.1 + i); f.flame.scale.set(1, fl, 1); f.flame.rotation.y = t * 2.2; f.halo.scale.setScalar(2.5 + 0.25 * Math.sin(t * 9 + i)); }
  }
  for (let i = 0; i < V72JETS.length; i++) { const j = V72JETS[i]; const k = (t * 0.9 + j.ph) % 1; const rr2 = 0.35 + k * 1.15; j.sp.position.set(Math.cos(j.a) * rr2, 1.95 + Math.sin(k * Math.PI) * 0.85 - k * 0.4, Math.sin(j.a) * rr2); j.sp.material.opacity = 0.85 * (1 - k * 0.7); j.sp.scale.setScalar(0.18 + 0.1 * (1 - k)); }
  for (const c of cloudSprites) { c.position.x += c.userData.spd * dt; if (c.position.x > 180) c.position.x = -180; }
  if (campfire) { const f = campfire.userData.flame, gl = campfire.userData.glow; const fl = 0.85 + 0.25 * Math.sin(t * 17) * Math.sin(t * 5.3); f.scale.set(1, fl, 1); f.rotation.y = t * 2.5; f.material.opacity = 0.65 + 0.25 * Math.sin(t * 21); gl.scale.setScalar(1.35 + 0.25 * Math.sin(t * 11)); }
  if (interiorFire) { const fl = 0.85 + 0.22 * Math.sin(t * 13) * Math.sin(t * 4.1); interiorFire.flame.scale.set(1, fl, 1); interiorFire.flame.rotation.y = t * 1.8; interiorFire.glow.scale.setScalar(2.3 + 0.3 * Math.sin(t * 9)); }
  // v7.3 굴뚝 연기 · 반딧불
  if (!inHouse && !cutscene.active) {
    smokeT -= dt;
    if (smokeT <= 0) {
      smokeT = 0.38;
      const c = CHIMNEYS[(Math.random() * CHIMNEYS.length) | 0];
      spawnPuff(c[0] + rand(-0.15, 0.15), c[1], c[2] + rand(-0.15, 0.15), { count: 1, size: 0.7, color: 0xe8e4dc, opacity: 0.26, dur: 2.6, grow: 3.2, vy: 0.85 });
    }
  }
  if (fireflies) {
    const nk = nightAmount(); fireflies.material.opacity = clamp((nk - 0.2) * 0.9, 0, 0.9) * (0.75 + 0.25 * Math.sin(t * 2.3));
    fireflies.visible = nk > 0.2;
    if (fireflies.visible) {
      const arr = fireflies.geometry.attributes.position.array; const sd = fireflies.userData.seeds; const N = sd.length;
      for (let i = 0; i < N; i++) { const s0 = sd[i]; arr[i * 3] = Math.cos(s0.a + t * 0.05 * s0.w) * s0.r + Math.sin(t * s0.w + s0.ph) * 0.8; arr[i * 3 + 1] = s0.y + Math.sin(t * 0.8 + s0.ph) * 0.5; arr[i * 3 + 2] = Math.sin(s0.a + t * 0.05 * s0.w) * s0.r + Math.cos(t * s0.w * 0.8 + s0.ph) * 0.8; }
      fireflies.geometry.attributes.position.needsUpdate = true;
    }
  }
  for (const L of flickerLights) L.light.intensity = L.base * (0.82 + 0.22 * Math.sin(t * L.speed) * Math.sin(t * 3.7 + 1));
  for (const fe of fireEmbers) {
    const arr = fe.points.geometry.attributes.position.array;
    for (let i = 0; i < fe.N; i++) { const d = fe.data[i]; d.y += d.vy * dt; if (d.y > 2.4) { d.y = 0.35 + Math.random() * 0.2; d.x = (Math.random() - 0.5) * 0.5; d.z = (Math.random() - 0.5) * 0.5; } arr[i * 3] = -7.2 + d.x + Math.sin(t * 2.4 + d.sway) * 0.16; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = 5.6 + d.z + Math.cos(t * 2.1 + d.sway) * 0.16; }
    fe.points.geometry.attributes.position.needsUpdate = true; fe.points.material.opacity = 0.7 + 0.25 * Math.sin(t * 13);
  }
  if (vignetteT > 0) { vignetteT -= dt; if (vignetteT <= 0) $('#hitVignette').classList.remove('on'); }
}
let lastCombatMode = 'none', lastZoneId = null, zoneBannerTimer = null;
function showZoneBanner(name){
  try {
    const hud = $('#hud'); if (!hud) return;
    let el = $('#zoneBanner');
    if (!el) { el = document.createElement('div'); el.id = 'zoneBanner'; el.className = 'zone-banner'; hud.appendChild(el); }
    el.innerHTML = '<span class="zb-kicker">지역 발견</span><div class="zb-row"><i class="zb-line"></i><b>' + name + '</b><i class="zb-line r"></i></div>';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(zoneBannerTimer); zoneBannerTimer = setTimeout(() => el.classList.remove('on'), 2400);
  } catch (e) {}
}
function checkZone(){
  if (!GAME.started || cutscene.active || inHouse) return;
  let best = null, bd = 999;
  for (const z of ZONES) { const d = Math.hypot(player.pos.x - z.x, player.pos.z - z.z); if (d < z.r + 5 && d < bd) { bd = d; best = z; } }
  if (best && best.id !== lastZoneId) { const first = lastZoneId === null; lastZoneId = best.id; if (!first || GAME.story.cutsceneSeen) showZoneBanner(best.name); }
}
function frame(){
  requestAnimationFrame(frame);
  const realDt = Math.min(clock.getDelta(), 0.05);
  let dt = realDt;
  if (hitstop > 0) { hitstop -= realDt; dt = realDt * 0.05; }
  if (slowMoT > 0) { slowMoT -= realDt; dt = Math.min(dt, realDt * 0.32); }
  timeNow += dt; frameCount++;
  if (cutscene.active) { updateCutscene(realDt); renderer.render(scene, camera); return; }
  if (creatorOpen) {
    // v7.4 크리에이터 스튜디오: 히어로는 제자리에서 턴테이블처럼 회전, 카메라는 상단 무대 중앙 고정
    creatorIdleT += realDt; timeNow += realDt;
    if (creatorAutoYaw) creatorYaw += realDt * 0.42;
    player.pos.set(CREATOR_SPOT.x, 0, CREATOR_SPOT.z); player.y = 0; player.facing = 0;
    let _hop = 0, _tilt = 0;
    if (creatorCheerT > 0) {
      creatorCheerT -= realDt;
      const u = clamp(1 - creatorCheerT / 0.85, 0, 1), ck = creatorCheerKind;
      if (ck === 1) { _hop = Math.abs(Math.sin(u * Math.PI)) * 0.5; creatorYaw += realDt * 7.2 * (1 - u); _tilt = Math.sin(u * Math.PI * 2) * 0.12; }
      else if (ck === 2) { _hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.08; _tilt = Math.sin(u * Math.PI * 4) * 0.16; }
      else if (ck === 3) { creatorYaw += realDt * 9.5 * (1 - u * 0.5); _hop = Math.sin(u * Math.PI) * 0.18; }
      else { _hop = Math.sin(u * Math.PI) * 0.2; _tilt = Math.sin(u * Math.PI * 2) * 0.08; }
      if (creatorCheerT <= 0) { try { if (heroActions && heroActions['Idle_Loop']) playHero('Idle_Loop', { loop: true, fade: 0.18 }); } catch (e) {} }
    }
    if (heroRoot) { heroRoot.position.set(CREATOR_SPOT.x, _hop, CREATOR_SPOT.z); heroRoot.rotation.y = creatorYaw; heroRoot.rotation.z = _tilt; }
    if (creatorStudio) creatorStudio.disc.rotation.y = creatorYaw * 0.5;
    if (heroMixer) heroMixer.update(realDt);
    if (swordGlow) swordGlow.material.opacity = 0.05;
    updateWeaponFx(timeNow);
    try { updateFX(realDt, timeNow); } catch (e) {}
    updateCamera(realDt);
    renderer.render(scene, camera); return;
  }
  if (titleMode && !GAME.started) { updateTitleScene(realDt); renderer.render(scene, camera); return; }
  if (simPaused) { updateCamera(realDt); renderer.render(scene, camera); return; }
  updateDayNight(realDt);
  updatePlayer(dt, timeNow);
  checkZone();
  try { V79_BUB.length = 0; } catch (e) {}
  const list = getEnemyList();
  for (let i = 0; i < list.length; i++) list[i].update(dt, timeNow);
  if (!inHouse) {
    updatePet(dt, timeNow); updateWorkers(dt, timeNow); updateNPCs(dt, timeNow);
    updateFarm(realDt); updateFishing(realDt); updateWorldEvent(realDt, timeNow);
    if (Sfx.setAmbient) Sfx.setAmbient(nightAmount() > 0.5, distToPlayer(-7.2, 5.6) < 11);
    thiefSpawnT -= realDt;
    if (thiefSpawnT <= 0) { thiefSpawnT = 26 + Math.random() * 22; if (!thief.active && !defense.active && dayCycle.t < 0.48 && MG.kind !== 'defense') spawnThief(); }
    updateThief(dt, timeNow);
    updateDefense(dt, timeNow);
  }
  updateMinigame(dt, timeNow);
  updateLootDrops(dt, timeNow);
  updateFX(dt, timeNow); updateAmbient(dt, timeNow); try { updateEmotes(realDt); } catch (e) {}
  updateWeaponFx(timeNow);
  updateEggCarry(realDt, timeNow);
  if (inHouse && roomMixers.length) { for (let i = 0; i < roomMixers.length; i++) { const rm = roomMixers[i]; if (rm.room === interiorKind) rm.mixer.update(realDt); } }
  updateContext(realDt);
  updateCamera(realDt);
  try { v78Frame(realDt, timeNow); } catch (e) {}
  if (!inHouse) updateOcclusionFade(realDt);
  updateBossBar(); updateUltUI();
  // v7.3 전투/보스 BGM 모드 전환 (1.2초 크로스페이드)
  try {
    const el2 = getEnemyList(); let eng = false, bossOn = false;
    for (let i = 0; i < el2.length; i++) { const e = el2[i]; if (e.state === 'dead' || e.state === 'captured' || e.mirror) continue; const near = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z); if (e.boss && near < 30) { bossOn = true; eng = true; } else if (near < 11 && (e.state === 'chase' || e.state === 'telegraph' || e.state === 'attack' || e.state === 'hit' || e.state === 'roar' || e.hp < e.maxHp * 0.995)) eng = true; }
    if (eggCarry.active) eng = true;
    const mode = bossOn ? 'boss' : (eng ? 'combat' : 'none');
    if (mode !== lastCombatMode) { lastCombatMode = mode; if (Sfx.setCombatMode) Sfx.setCombatMode(mode); }
  } catch (e) {}
  if (Net) Net.tick(realDt);
  mapAcc += realDt; if (mapAcc > 0.12) { mapAcc = 0; drawMinimap(); }
  const modal = (!$('#titleScr').classList.contains('done')) || $('#dialog').classList.contains('open') || $('#shopPanel').classList.contains('open') || $('#menuDrawer').classList.contains('open') || $('#drawer').classList.contains('open');
  renderer.shadowMap.autoUpdate = !modal;
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------- 리사이즈 *//* ---------------------------------------------------------------- 리사이즈 */
function onResize(){
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = inHouse ? (w / h < 0.8 ? 84 : 46) : (w / h < 0.8 ? 56 : 50); camera.updateProjectionMatrix(); positionJoyRest();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 200));

/* ---------------------------------------------------------------- 로딩 & 시작 */
const LOAD_CARDS = [
  { img: 'assets/ui/cards/card-cook.webp', tag: '보물 쿡 주방', tip: '팁 · 보물 쿡 주방에서 썰기 → 지글지글 → 뒤집기 → 서빙! PERFECT 타이밍으로 황금버거를 완성하세요.' },
  { img: 'assets/ui/cards/card-plaza.webp', tag: '보물 쿡 광장', tip: '팁 · 광장의 상점·대장간·내 집·보물 쿡 주방·고대 던전 문 앞에서 「들어가기」를 누르면 진짜 실내로 들어가요.' },
  { img: 'assets/ui/cards/card-dungeon.webp', tag: '해골 군주 던전', tip: '팁 · 던전과 황혼 묘지에서 황금 보물상자를 열면 희귀 재료와 큐브 펫을 얻어요!' },
  { img: 'assets/ui/cards/card-pets.webp', tag: '큐브 펫 24종', tip: '팁 · 해골을 기절시켜 포획하면 큐브 펫이 돼요. 레전더리·미식은 몸집도 크고 오라가 번쩍여요!' }
];
let loadCardI = 0, loadCardTimer = null, loadCardPreloaded = [];
function setLoadCard(i){
  loadCardI = ((i % LOAD_CARDS.length) + LOAD_CARDS.length) % LOAD_CARDS.length;
  const c = LOAD_CARDS[loadCardI];
  try {
    // v7.7: 크로스페이드·opacity 페이드·Ken Burns 확대 연출 전부 제거 — 미리 받아 둔 이미지로 '딱' 한 번에 교체(번쩍임 0)
    const a = $('#loadCardImg');
    if (a) { if (a.getAttribute('src') !== c.img) a.setAttribute('src', c.img); a.alt = c.tag + ' 장면'; }
    const tag = $('#loadCardTag'); if (tag) tag.textContent = c.tag;
    const tip = $('#loadTip'); if (tip) tip.textContent = c.tip;
    const dots = document.querySelectorAll('#loadCardDots i'); dots.forEach((d, k) => d.classList.toggle('on', k === loadCardI));
  } catch (e) {}
}
function startLoadCards(){
  if (loadCardTimer) return;
  // v7.7: 4장 전부 미리 디코드해 두고 — 교체 순간 흰 밑바탕으로 '번쩍'임이 없게
  loadCardPreloaded = LOAD_CARDS.map(c => { try { const im = new Image(); im.src = c.img; return im; } catch (e) { return null; } });
  setLoadCard(0);
  loadCardTimer = setInterval(() => setLoadCard(loadCardI + 1), 1700);
}
function stopLoadCards(){ if (loadCardTimer) { clearInterval(loadCardTimer); loadCardTimer = null; } }
function collectUrls(){
  const list = [];
  Object.keys(CATS).forEach(cat => { if (cat !== 'kk') return; CATS[cat].forEach(name => list.push({ cat, name, key: cat + '/' + name, kind: 'pack' })); }); // v7.6: KayKit Hexagon만 팩으로 로드(Quaternius village/nature/props 은퇴)
  SKEL_FILES.forEach(n => list.push({ cat: 'skeletons', name: n, url: 'assets/skeletons/' + n + '.glb', kind: 'direct' }));
  PET_FILES.forEach(n => list.push({ cat: 'pets', name: n, url: 'assets/pets/' + n + '.glb', kind: 'direct' }));
  COOK_FILES.forEach(n => list.push({ cat: 'cook', name: n, url: 'assets/cook/' + n + '.glb', kind: 'direct' }));
  FURN_FILES.forEach(n => list.push({ cat: 'furn', name: n, url: 'assets/furn/' + n + '.glb', kind: 'direct' }));
  HALL_FILES.forEach(n => list.push({ cat: 'hall', name: n, url: 'assets/hall/' + n + '.glb', kind: 'direct' }));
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
    function setProgress(){ const pct = Math.round(done / total * 100); const fill = $('#loadFill'); if (fill) fill.style.width = pct + '%'; const sub = $('#loadSub'); if (sub) sub.textContent = '불러오는 중… ' + pct + '%'; }
    try { startLoadCards(); } catch (e) {}
    // v7.6: KayKit 신규 팩 텍스처(1024²×190장 ≈ 1GB VRAM)를 모바일 안전 해상도로 축소 — 컨텍스트 유실 방지
    const TEX_SHRINK = { skeletons: 512, pets: 256, cook: 256, furn: 256, hall: 256, weapons: 512 };
    function shrinkTex(tex, maxSize){
      try {
        const img = tex.image; if (!img) return;
        const w = img.width || 0, h = img.height || 0;
        if (!w || !h || (w <= maxSize && h <= maxSize)) return;
        const ratio = Math.min(maxSize / w, maxSize / h);
        const cw = Math.max(1, Math.round(w * ratio)), ch = Math.max(1, Math.round(h * ratio));
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        cx.drawImage(img, 0, 0, cw, ch);
        tex.image = cv; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
      } catch (e) {}
    }
    function postProcess(gltf, maxTex){
      const _shrunk = new Set();
      gltf.scene.traverse(o => {
        if (o.isMesh || o.isSkinnedMesh) {
          o.castShadow = true; o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            if (!m) return;
            m.userData = m.userData || {}; m.userData.v7glb = true;
            if (m.map) { m.map.anisotropy = 4; if (maxTex && !_shrunk.has(m.map)) { _shrunk.add(m.map); shrinkTex(m.map, maxTex); } }
            if (/WindowGlass/i.test(m.name || '')) { m.emissive = new THREE.Color('#ffb55a'); m.emissiveIntensity = 0.55; m.roughness = 0.15; m.metalness = 0; }
            if (m.transparent) { m.depthWrite = false; }
          });
        }
      });
      try { gltf.scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(gltf.scene); gltf.userData.rawH = Math.max(0.01, b.max.y - b.min.y); gltf.userData.rawMinY = b.min.y; gltf.userData.rawW = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); } catch (e) { gltf.userData.rawH = 0; }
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
          .then(buf => new Promise((ok, bad) => loader.parse(buf, '', (gltf) => { postProcess(gltf, TEX_SHRINK[it.cat] || 0); LIB[it.cat][it.name] = gltf; loadedLog.push(it.cat + '/' + it.name); ok(); }, (e) => bad(e))))
          .then(() => { done++; res(); })
          .catch(() => { failed.push(it.url); done++; res(); });
      });
    }
    let busy = false;
    async function step(){
      if (busy) return; busy = true;
      try {
        while (idx < total) {
          const probe = items[idx];
          if (probe.kind === 'direct') {
            // v7.6: 작은 GLB 팩 180+개는 8개씩 병렬로 (모바일 로드 시간 단축)
            const batch = [];
            while (idx < total && items[idx].kind === 'direct' && batch.length < 8) batch.push(items[idx++]);
            await Promise.all(batch.map(it => parseDirect(it).then(() => setProgress())));
            break;
          }
          const it = items[idx++];
          await parsePack(it);
          setProgress();
          await new Promise(r => setTimeout(r, 0));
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
let titleMode = true, titleT = 0, titleGroup = null, titleDragon = null, titleDragonMixer = null, titleEggMesh = null, titleFireT = 0.3, titleFxT = 0.6, titlePetalT = 0;
let titlePets = [], titleSkeletons = [];
let titleMusicShown = false, titleMusicT = 0;
function updateTitleMusicBtn(){
  try {
    const b = $('#titleMusic'); if (!b) return;
    const running = !!(Sfx.isRunning && Sfx.isRunning());
    const muted = !!(GAME.settings && GAME.settings.muted);
    const show = titleMode && !GAME.started;
    if (show !== titleMusicShown) { titleMusicShown = show; b.hidden = !show; b.classList.toggle('show', show); }
    b.classList.toggle('muted', muted || !running);
    const ico = $('#titleMusicIco'); if (ico) ico.textContent = (muted || !running) ? '🔇' : '🔊';
    b.setAttribute('aria-pressed', (!muted && running) ? 'true' : 'false');
    b.setAttribute('aria-label', (muted || !running) ? '소리 켜기' : '소리 끄기');
  } catch (e) {}
}
function initTitleBgm(){
  try {
    const running = !!(Sfx.startTitle && Sfx.startTitle());
    setTimeout(updateTitleMusicBtn, 80); setTimeout(updateTitleMusicBtn, 600);
    return running;
  } catch (e) { return false; }
}
function makeTitlePet(key, x, z, ry, height){
  const tpl = LIB.pets[key]; if (!tpl) return null;
  const m = cloneModel(tpl); const rawH = (tpl.userData && tpl.userData.rawH) || 1.5; const sc = height / rawH;
  m.scale.setScalar(sc); m.position.y = -(tpl.userData && tpl.userData.rawMinY ? tpl.userData.rawMinY : 0) * sc; m.rotation.y = ry || 0;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; } } });
  const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
  const act = byName.idle ? mixer.clipAction(byName.idle) : null; if (act) act.play();
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); titleGroup.add(g);
  return { group: g, model: m, mixer, x, z, ry: ry || 0, ph: Math.random() * 6, def: CUBE_PETS[key] };
}
function makeTitleSkeleton(kind, x, z, ry, height, gear, tint){
  const tpl = LIB.skeletons[kind]; if (!tpl) return null;
  const m = cloneModel(tpl); const rawH = (tpl.userData && tpl.userData.rawH) || 2.5; const sc = height / rawH;
  m.scale.setScalar(sc); m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; if (tint && !/glow|eye/i.test(o.material.name || '')) o.material.color.multiply(new THREE.Color(tint)); } } });
  try { equipSkeleton(m, gear); } catch (e) {}
  m.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(m);
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); g.rotation.y = ry || 0; titleGroup.add(g);
  const mixer = new THREE.AnimationMixer(m); const byName = {}; (tpl.animations || []).forEach(c => byName[c.name] = c);
  const act = byName.Idle ? mixer.clipAction(byName.Idle) : null; if (act) act.play();
  return { group: g, model: m, mixer, x, z, ry: ry || 0, ph: Math.random() * 6 };
}
function buildTitleScene(){
  if (titleGroup) return;
  try {
    titleGroup = new THREE.Group(); scene.add(titleGroup);
    // v7.6: 드래곤·황금 알(가짜 구체) 제거 — 살아있는 마을/주방 + 큐브 펫 + 해골들이 타이틀을 지킨다
    titlePets = [];
    const p1 = makeTitlePet('dog', -1.05, 5.05, 0.25, 0.8); if (p1) titlePets.push(p1);
    const p2 = makeTitlePet('cat', 1.65, 5.15, -0.2, 0.78); if (p2) titlePets.push(p2);
    const p3 = makeTitlePet('tiger', -2.15, 3.55, 0.6, 1.12); if (p3) titlePets.push(p3);
    const p4 = makeTitlePet('penguin', 2.55, 4.3, -0.45, 0.8); if (p4) titlePets.push(p4);
    titleSkeletons = [];
    const s1 = makeTitleSkeleton('minion', 1.95, 2.55, -0.3, 1.3, { r: 'skeleton_blade' }, 0xd8e6b0); if (s1) titleSkeletons.push(s1);
    const s2 = makeTitleSkeleton('minion', -2.95, 2.05, 0.4, 1.25, null, 0xbfe8ff); if (s2) titleSkeletons.push(s2);
    const s3 = makeTitleSkeleton('warrior', 3.0, 0.95, -0.5, 2.05, { r: 'skeleton_axe', l: 'skeleton_shield_small_a' }, 0xd8c0ff); if (s3) titleSkeletons.push(s3);
    // 타이틀 전용 요리 팬 (히어로 옆) — 지글지글 김 연출
    if (LIB.cook && LIB.cook.pan_a) {
      const pan = catPlace(titleGroup, 'cook', 'pan_a', 1.15, 9.05, { scale: 0.36, y: 0.86, noGround: true });
      const food = catPlace(titleGroup, 'cook', 'food_burger', 1.15, 9.0, { scale: 0.2, y: 0.94, noGround: true });
      titleGroup.userData.pan = { pan, food, y: 0.86 };
    }
  } catch (e) {}
}
function hideTitleScene(){
  if (titleGroup) titleGroup.visible = false;
  try { v79SignsVisible(true); } catch (e) {}
  if (titleEggMesh) titleEggMesh.visible = false;
  if (titleDragonMixer) { try { titleDragonMixer.stopAllAction(); } catch (e) {} }
  titlePets.forEach(p => { if (p.mixer) { try { p.mixer.stopAllAction(); } catch (e) {} } });
  titleSkeletons.forEach(s => { if (s.mixer) { try { s.mixer.stopAllAction(); } catch (e) {} } });
}
function updateTitleScene(dt){
  titleT += dt; const t = titleT;
  if (!titleGroup) buildTitleScene();
  if (titleGroup) titleGroup.visible = true;
  if (titleMode && GAME.started === false) v79SignsVisible(false);
  if (!titleMode) { /* noop */ } else if (t < 0.05) { npcs.forEach(n => { if (n.group) n.group.visible = false; if (n.labelEl) n.labelEl.style.opacity = '0'; if (n.markEl) n.markEl.style.opacity = '0'; }); }
  // 히어로: 광장 중앙에서 살랑살랑 호흡
  const hx = 0.72, hz = 4.75;
  heroRoot.position.set(hx, Math.abs(Math.sin(t * 2.1)) * 0.03, hz); heroRoot.rotation.y = -0.16; player.facing = -0.16;
  // 큐브 펫들: 폴짝폴짝 + 좌우로 살랑
  titlePets.forEach((p, i) => {
    if (!p.group) return;
    p.group.position.set(p.x + Math.sin(t * 0.9 + p.ph) * 0.22, Math.abs(Math.sin(t * 3.2 + p.ph)) * 0.16, p.z + Math.cos(t * 0.7 + i * 2) * 0.12);
    p.group.rotation.y = p.ry + Math.sin(t * 1.1 + p.ph) * 0.28;
    if (p.mixer) p.mixer.update(dt);
  });
  // 해골들: 뒷배경에서 어슬렁어슬렁
  titleSkeletons.forEach((sk, i) => {
    if (!sk.group) return;
    sk.group.position.set(sk.x + Math.sin(t * 0.5 + sk.ph) * 0.5, 0, sk.z + Math.cos(t * 0.42 + sk.ph) * 0.3);
    sk.group.rotation.y = sk.ry + Math.sin(t * 0.5 + sk.ph) * 0.4;
    if (sk.mixer) sk.mixer.update(dt);
  });
  if (heroMixer) heroMixer.update(dt * 1.0);
  // 지글지글 김 + 반짝이 꽃가루
  titleFxT -= dt; titlePetalT -= dt;
  if (titleFxT <= 0) {
    titleFxT = 0.55;
    spawnPuff(1.15 + rand(-0.12, 0.12), 1.0 + rand(0, 0.2), 9.05 + rand(-0.1, 0.1), { count: 1, size: 0.36, color: 0xf4f4f8, opacity: 0.4, dur: 1.3, grow: 2.6, vy: 0.9 });
    const ang = Math.random() * TAU, rr0 = 3.2 + Math.random() * 4.5;
    const fx = Math.cos(ang) * rr0, fz = 6.5 + Math.sin(ang) * rr0 * 0.55;
    spawnBurst(fx, 0.7 + Math.random() * 1.6, fz, 0xffe9c2, { count: 5, speed: 1.2, up: 1.8, dur: 1.8, size: 0.22, grav: -0.6 });
  }
  if (titlePetalT <= 0) {
    titlePetalT = 0.26;
    spawnPuff(rand(-6, 6), 4.4 + rand(0, 2), 4 + rand(-2, 4), { count: 1, size: 0.3, color: 0xffd6e0, opacity: 0.8, dur: 3.8, grow: 1.0, vy: -1.0 });
  }
  const portrait = window.innerWidth / window.innerHeight < 0.8;
  titleMusicT -= dt; if (titleMusicT <= 0) { titleMusicT = 0.35; updateTitleMusicBtn(); }
  if (titleZoom) {
    titleZoom.t += dt; const k = clamp(titleZoom.t / titleZoom.dur, 0, 1), e = easeIOc(k);
    const toPos = new THREE.Vector3(0.95, 1.75, 8.55), toLook = new THREE.Vector3(0.72, 1.35, 4.75);
    camera.position.lerpVectors(titleZoom.from, toPos, e);
    const lk = new THREE.Vector3().lerpVectors(titleZoom.fromLook, toLook, e);
    camera.lookAt(lk);
    if (k >= 1) { const z = titleZoom; titleZoom = null; const ts = $('#titleScr'); if (ts) ts.classList.remove('zooming'); try { titleContinue(); } catch (err) {} }
    updateAmbient(dt, t); updateFX(dt, t); updateWeaponFx(t); return;
  }
  // v7.9: 타이틀 라이브 카메라 — 광장·분수·히어로·펫·해골들을 천천히 훑는 오빗/스윕
  v79SignsVisible(false);
  const _swA = Math.sin(t * 0.21) * (portrait ? 0.5 : 0.66) + Math.sin(t * 0.11 + 1.1) * 0.14;
  const _R = portrait ? 12.6 : 11.7;
  const camY = (portrait ? 3.3 : 3.1) + Math.sin(t * 0.36) * 0.36 + Math.sin(t * 0.23 + 0.6) * 0.16;
  const _camX = Math.sin(_swA) * _R, _camZ = 4.7 + Math.cos(_swA) * _R;
  camera.position.set(_camX, camY, _camZ);
  camera.lookAt(0.35 + Math.sin(t * 0.17) * 1.5, 1.55 + Math.sin(t * 0.29) * 0.2, 4.5 + Math.cos(t * 0.15) * 0.8);
  heroRoot.rotation.y = _swA * 0.9 - 0.1;
  player.facing = heroRoot.rotation.y;
  try { sun.position.set(SUN_DIR.x * 46, SUN_DIR.y * 46, SUN_DIR.z * 46); sun.target.position.set(0, 0, 0); } catch (e) {}
  updateAmbient(dt, t); updateFX(dt, t); updateWeaponFx(t);
}
let _booted = false;
/* ---------- v7.3 helpers ---------- */
function hydrateGicons(){
  try {
    if (!window.GIcons) return;
    document.querySelectorAll('.gi[data-gi]').forEach(el => {
      if (el.dataset.giDone === '1') return;
      const id = el.dataset.gi, sz = +(el.dataset.gis || 20);
      if (GIcons.has(id)) { el.innerHTML = GIcons.svg(id, sz); el.dataset.giDone = '1'; }
    });
  } catch (e) {}
}
function calibrateSceneColors(){
  // r149는 색관리(legacy)라 hex 색이 그대로 linear로 들어가 하얗게 뜬다.
  // GLB(이미 linear)는 건드리지 않고, 코드로 지정한 재질 색만 sRGB→linear 보정.
  try {
    const seen = new Set();
    const conv = (m) => {
      if (!m || seen.has(m)) return; seen.add(m);
      if (m.userData && m.userData.v7glb) return;
      if (m.color && m.color.isColor) m.color.convertSRGBToLinear();
      if (m.emissive && m.emissive.isColor) m.emissive.convertSRGBToLinear();
      if (m.specular && m.specular.isColor) m.specular.convertSRGBToLinear();
    };
    scene.traverse(o => { if (o.material) { if (Array.isArray(o.material)) o.material.forEach(conv); else conv(o.material); } });
  } catch (e) {}
}
/* ---------- v7.3 뒤로가기(안드로이드 백 버튼 · 모달 닫기) ---------- */
let histGuard = false;
function anyModalOpen(){
  try {
    return !!creatorOpen
      || ($('#menuDrawer') && $('#menuDrawer').classList.contains('open'))
      || ($('#shopPanel') && $('#shopPanel').classList.contains('open'))
      || ($('#dialog') && $('#dialog').classList.contains('open'))
      || ($('#worldMap') && $('#worldMap').classList.contains('open'))
      || ($('#drawer') && $('#drawer').classList.contains('open'))
      || !!storyPanelOpen
      || (window.ChatUI && ChatUI.isOpen && ChatUI.isOpen());
  } catch (e) { return false; }
}
function ensureHistGuard(){ if (!histGuard && anyModalOpen()) { try { history.pushState({ mongeulGuard: 1 }, ''); histGuard = true; } catch (e) {} } }
function releaseHistGuard(){ if (histGuard && !anyModalOpen()) { histGuard = false; try { history.back(); } catch (e) {} } }
function closeTopModal(){
  try {
    if (creatorOpen) { closeCreator(); return true; }
    if ($('#menuDrawer') && $('#menuDrawer').classList.contains('open')) { closeMenu(); return true; }
    if ($('#shopPanel') && $('#shopPanel').classList.contains('open')) { closeShop(); return true; }
    if ($('#dialog') && $('#dialog').classList.contains('open')) { closeDialog(); return true; }
    if ($('#worldMap') && $('#worldMap').classList.contains('open')) { closeWorldMap(); return true; }
    if ($('#drawer') && $('#drawer').classList.contains('open')) { openDrawer(false); return true; }
    if (storyPanelOpen) { toggleStoryPanel(false); return true; }
    if (window.ChatUI && ChatUI.isOpen && ChatUI.isOpen()) { ChatUI.setOpen(false); return true; }
  } catch (e) {}
  return false;
}
window.addEventListener('popstate', () => {
  if (!histGuard) return;
  histGuard = false;
  closeTopModal();
  if (anyModalOpen()) ensureHistGuard();
});
/* ---------- v7.3 칭호 · 햅틱 ---------- */
const TITLES = [
  { id: 'ch3_chef', name: '고대 대연회 셰프', need: g => !!(g.story && g.story.flags && g.story.flags.ch3) },
  { id: 'ch2_thief', name: '달빛 야식 도둑', need: g => !!(g.story && g.story.flags && g.story.flags.ch2) },
  { id: 'treasure_hunter', name: '보물 사냥꾼', need: g => !!g.mapDug },
  { id: 'egg_thief', name: '초보 알 도둑', need: g => (g.eggRun && g.eggRun.banked || 0) >= 1 },
  { id: 'egg_legend', name: '전설의 알 도둑', need: g => (g.eggRun && g.eggRun.banked || 0) >= 3 },
  { id: 'guardian', name: '마을 파수꾼', need: g => (g.defenseCleared || 0) >= 1 },
  { id: 'thief_bane', name: '도둑의 천적', need: g => (g.story && g.story.flags && g.story.flags.thiefCatches || 0) >= 3 },
  { id: 'tamer', name: '몬스터 테이머', need: g => (g.captured ? g.captured.length : 0) >= 5 },
  { id: 'veteran', name: '숙련 용사', need: g => (g.level || 1) >= 10 },
  { id: 'master', name: '전설의 용사', need: g => (g.level || 1) >= 20 },
  { id: 'sprout', name: '새싹 모험가', need: () => true }
];
function currentTitle(){ for (const t of TITLES) { try { if (t.need(GAME)) return t.name; } catch (e) {} } return '새싹 모험가'; }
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
  try {
    const ts = $('#titleScr'); if (ts) { ts.classList.remove('behind'); ts.style.display = ''; ts.classList.add('done'); }
    if (GAME.started) return;
    GAME.started = true; titleMode = false; hideTitleScene(); clearAllFX(); titleGroup && (titleGroup.visible = false); if (titleEggMesh) titleEggMesh.visible = false; document.body.classList.remove('title-on');
    try { Sfx.unlock(); window.Animalese && window.Animalese.unlock(); } catch (e) {}
    if (typeof closeCreator === 'function' && creatorOpen) { creatorOpen = false; const el = $('#creatorScr'); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } document.body.classList.remove('creator-open'); }
    npcs.forEach(n => { if (n.group) n.group.visible = !!n.active; if (!n.active && n.labelEl) n.labelEl.style.opacity = '0'; });
    player.pos.set(0, 0, 11.6); player.y = 0; player.vy = 0; player.state = 'idle'; player.stateT = 0; player.facing = Math.PI; heroRoot.position.set(0, 0, 11.6); heroRoot.rotation.y = Math.PI; cam.yaw = 0; cam.target.set(0, cam.ty, 11.6); snapCameraBehind(); playHero('Idle_Loop', { loop: true, fade: 0.1 });
    updateMissionUI(); updateHUD(); saveGame();
    hintHidden = false; const h = $('#hint'); if (h) h.classList.remove('gone'); clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 10000);
    try { const room = new URLSearchParams(location.search).get('room'); if (room && room.length === 4) { openMenu('mp'); Net.join(room); } } catch (e) {}
    // v7.4: 새 세이브(v10)에서는 컷신을 반드시 한 번 보여 준다 — cutsceneVer가 없는 옛 저장값은 무시
    const seenCur = !!(GAME.story && GAME.story.cutsceneSeen && GAME.story.cutsceneVer === CUTSCENE_VER);
    if (!seenCur) setTimeout(() => { if (GAME.started && !cutscene.active && !creatorOpen) startOpeningCutscene(false); }, 360);
    else { try { banner('🍳 보물 쿡! 광장 — 맛있는 모험을 시작하자!', 'shiny'); } catch (e) {} }
  } catch (err) {
    console.error('[startGame]', err);
    try { GAME.started = true; titleMode = false; const ts = $('#titleScr'); if (ts) { ts.style.display = 'none'; ts.classList.add('done'); } } catch (e) {}
    try { toast('⚠️ 시작 중 문제가 생겼어요: ' + (err && err.message ? err.message : err)); } catch (e) {}
  }
}
let _titleTapAt = 0;
let titleZoom = null;
function onTitleStart(){
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (now - _titleTapAt < 300) return; _titleTapAt = now;
  try { try { Sfx.unlock(); window.Animalese && window.Animalese.unlock(); Sfx.startTitle && Sfx.startTitle(); } catch (e) {} }
  catch (e) {}
  // v7.8 씬 전환 #2: 로고 페이드 + 카메라가 살아있는 마을에서 히어로로 부드럽게 줌인 → 크리에이터
  try {
    if (!creatorOpen && !cutscene.active && !GAME.creatorDone && !titleZoom) {
      titleZoom = { t: 0, dur: 0.85, from: camera.position.clone(), fromLook: new THREE.Vector3(0.1, 2.7, 1.5) };
      const ts = $('#titleScr'); if (ts) ts.classList.add('zooming');
      return;
    }
  } catch (e) {}
  titleContinue();
}
function titleContinue(){
  if (titleZoom) { titleZoom = null; }
  try {
    if (creatorOpen || cutscene.active) return;
    if (!GAME.creatorDone) { try { openCreator(true); } catch (e) { console.error('[openCreator]', e); document.body.classList.remove('creator-open'); const ts = $('#titleScr'); if (ts) ts.style.display = ''; GAME.creatorDone = true; startGame(); } return; }
    startGame();
  } catch (err) {
    console.error('[onTitleStart]', err);
    try { toast('⚠️ 화면 전환 오류: ' + (err && err.message ? err.message : err)); } catch (e) {}
    try { const ts = $('#titleScr'); if (ts) { ts.style.display = 'none'; ts.classList.add('done'); } document.body.classList.remove('creator-open', 'title-on'); } catch (e) {}
  }
}
function boot(){
  if (_booted) return; _booted = true;
  try {
    try { startLoadCards(); } catch (e) {}
    hydrateGicons();
    loadGame();
    try { applyAllSettings(); } catch (e) {}
    try { initTitleBgm(); } catch (e) {}
    onResize();
    if (window.innerWidth / window.innerHeight < 0.8) { cam.dist = 12.4; cam.pitch = 0.35; } else { cam.dist = 11.2; cam.pitch = 0.32; }
    updateHpUI(); updateSpUI(); updateHUD();
    loadAll().then(({ failed, error }) => {
      if (error) { console.error(error); showFatal('마을을 불러오는 중 문제가 생겼어요: ' + (error && error.message ? error.message : error)); return; }
      if (!loadedLog.length) { showFatal('게임 데이터를 불러오지 못했어요. 앱을 완전히 닫았다가 다시 열어 주세요.'); return; }
      try {
        buildGround(); buildVillage(); buildProps(); buildNature(); buildPollen(); buildFireflies(); buildLivingExtras(); buildInterior(); buildFurnitureInterior(); buildNPCs(); buildMinigameHero();
        buildFarm(); buildHouseUpgrades(); buildDecor(); buildSeasonDecor(); buildStoryDecor(); buildExtraEggs();
        buildV7WorldExtras(); buildV72VillageExtras(); buildEggNests(); buildKayKitWorld(); buildHalloweenZone(); buildRooms();
        try { buildV78World(); } catch (e) { console.warn('v78 world', e); }
        try { buildV79World(); } catch (e) { console.warn('v79 world', e); }
        buildHeroAndEnemies(); buildPetBar(); buildDrawerUI(); buildMinimap(); bindUI();
        applyGfxQuality(); updateSkillUI();
        if (typeof ensureCreatorDOM === 'function') ensureCreatorDOM();
        applyHouseTier(); applyDecor(); applyStoryVisuals(); applySeason(GAME.seasonId || 'spring', true); updateStoryUI(); updateHUD(); renderPetBar(); updateUltUI();
        calibrateSceneColors();
        dayCycle.t = 0.24; lastMood = ''; try { updateDayNight(0); } catch (e) {}
        camera.position.set(0, 5.4, 22); camera.lookAt(0, 1.5, 11.6); warmupShaders();
        player.pos.set(0, 0, 11.6); player.facing = Math.PI; heroRoot.position.copy(player.pos); heroRoot.rotation.y = player.facing;
        camera.position.set(0, 5.4, 22);
        updateMissionUI();
        renderer.render(scene, camera);
        document.body.classList.add('title-on');
        buildTitleScene(); titleMode = true; GAME.started = false; playHero('Sprint_Loop', { loop: true, fade: 0 });
        try { buildCutActors(); } catch (e) {}
        setTimeout(() => { try { v79BuildPortraits(); } catch (e) {} }, 700);
        requestAnimationFrame(frame);
        setTimeout(() => {
          stopLoadCards();
          $('#loading').classList.add('done'); $('#hud').classList.remove('hidden');
          window.FANTASY.ready = true;
        }, 260);
        setInterval(() => { if (GAME.started) saveGame(); }, 8000);
        console.log('[보물 쿡!] loaded', loadedLog.length, 'assets; clips', Object.keys(CLIPS).length);
      } catch (err) { console.error(err); showFatal('마을을 짓는 중 문제가 생겼어요: ' + (err && err.message ? err.message : err)); }
    }).catch(err => { console.error(err); showFatal('마을을 불러오지 못했어요: ' + (err && err.message ? err.message : err)); });
  } catch (err) { console.error(err); showFatal('시작 중 문제가 생겼어요: ' + (err && err.message ? err.message : err)); }
}
function buildMinigameHero(){ /* reserved */ }

/* ================================================================
   v6 LIFE · STORY · SEASONS · EVENTS
   ================================================================ */
/* ---- 속성 이펙트 ---- */
function spawnElementVFX(elem, x, y, z, crit){
  if (elem === 'fire') { spawnBurst(x, y, z, 0xff7a2e, { count: crit ? 26 : 14, speed: 5.2, up: 2.2, size: 0.3 }); spawnRing(x, z, { color: 0xff6a2a, r0: 0.3, r1: crit ? 2.6 : 1.7, dur: 0.4, opacity: 0.9 }); if (Math.random() < 0.6) spawnPuff(x, y, z, { count: 2, size: 0.5, color: 0xff8a3a, opacity: 0.4, dur: 0.5, grow: 2.6, vy: 1.2 }); }
  else if (elem === 'ice') { spawnBurst(x, y, z, 0x9fe8ff, { count: 16, speed: 4.2, up: 1.8, size: 0.26, grav: 4 }); spawnRing(x, z, { color: 0x8fe6ff, r0: 0.3, r1: 2.0, dur: 0.45, opacity: 0.9 }); }
  else if (elem === 'lightning') { spawnBurst(x, y, z, 0xfff27a, { count: 18, speed: 7.5, up: 1.4, size: 0.24, grav: 2 }); spawnRing(x, z, { color: 0xffe46a, r0: 0.2, r1: 2.4, dur: 0.28, opacity: 0.95 }); spawnBeam(x, z, 0xfff27a, { dur: 0.35, r: 0.18, h: 7 }); }
  else if (elem === 'gold') { for (let i = 0; i < (crit ? 18 : 10); i++) spawnBurst(x + rand(-0.6, 0.6), y + 0.4, z + rand(-0.6, 0.6), 0xffd45e, { count: 3, speed: 3.2, up: 2.4, size: 0.3, grav: 6 }); spawnRing(x, z, { color: 0xffd45e, r0: 0.3, r1: 1.8, dur: 0.4, opacity: 0.9 }); }
  else { spawnBurst(x, y, z, 0xfff0b0, { count: 12, speed: 5.0, up: 1.6, size: 0.24 }); }
}

/* ---- 농사 (내 텃밭) ---- */
const FARM = { plots: [{ x: -9.8, z: -11.4 }, { x: -8.2, z: -11.4 }, { x: -6.6, z: -11.4 }, { x: -9.8, z: -13.6 }, { x: -8.2, z: -13.6 }, { x: -6.6, z: -13.6 }], groups: [], selected: 'carrot' };
function cropStage(f){ if (!f || !f.crop) return 0; const def = V6L.CROP_BY[f.crop]; if (!def) return 0; if (f.grow >= def.grow) return 3; if (f.grow >= def.grow * 0.45) return 2; if (f.grow > 0.4) return 1; return 0; }
function buildFarm(){
  FARM.groups = [];
  FARM.plots.forEach((pl) => {
    const g = new THREE.Group(); g.position.set(pl.x, 0, pl.z);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.42), new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.98 })); soil.position.y = 0.07; soil.receiveShadow = true; soil.castShadow = true; g.add(soil);
    for (let r = -1; r <= 1; r++) { const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.22), new THREE.MeshStandardMaterial({ color: 0x7a5634, roughness: 1 })); ridge.position.set(0, 0.15, r * 0.42); g.add(ridge); }
    const cropG = new THREE.Group(); cropG.position.y = 0.16; g.add(cropG);
    const drop = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x7fd8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); drop.position.set(0.58, 0.55, 0.58); drop.scale.setScalar(0.7); g.add(drop);
    world.add(g);
    FARM.groups.push({ root: g, soil, cropG, drop, stage: -1 });
  });
  if (!GAME.farm || GAME.farm.length !== 6) GAME.farm = [0, 1, 2, 3, 4, 5].map(i => (GAME.farm && GAME.farm[i]) || { crop: null, grow: 0, watered: false, notified: false });
  updateFarmVisuals(true);
}
function makeCropMesh(cropId, stage){
  const def = V6L.CROP_BY[cropId]; const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: 0x4f9a3a, roughness: 0.85 });
  if (stage <= 1) { const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.08, stage === 1 ? 0.24 : 0.1, 6), green); sprout.position.y = stage === 1 ? 0.11 : 0.05; g.add(sprout); return g; }
  if (cropId === 'carrot') {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 6), green); leaf.position.y = 0.22; g.add(leaf);
    if (stage === 3) { const root = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.7 })); root.position.y = 0.1; root.rotation.x = 0.25; g.add(root); }
  } else if (cropId === 'strawberry') {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), green); bush.position.y = 0.2; bush.scale.y = 0.8; g.add(bush);
    if (stage === 3) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshStandardMaterial({ color: 0xff3a5a, roughness: 0.6, emissive: 0x500010, emissiveIntensity: 0.3 })); b.position.set(Math.cos(a) * 0.17, 0.18, Math.sin(a) * 0.17); g.add(b); }
  } else if (cropId === 'goldenPumpkin') {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 6), green); leaf.position.y = 0.22; g.add(leaf);
    if (stage === 3) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.45, metalness: 0.35, emissive: 0x5a3a00, emissiveIntensity: 0.45 })); p.position.y = 0.22; p.scale.y = 0.78; g.add(p); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 5), green); stem.position.y = 0.44; g.add(stem); }
  } else if (cropId === 'moonHerb') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 5), green); stem.position.y = 0.18; g.add(stem);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; const lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshStandardMaterial({ color: 0x9fe8b0, emissive: 0x2f7a52, emissiveIntensity: 0.45, roughness: 0.6 })); lf.position.set(Math.cos(a) * 0.1, 0.24 + k * 0.07, Math.sin(a) * 0.1); lf.scale.set(1.25, 0.42, 1); g.add(lf); }
    if (stage === 3) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x9fe8c0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.4; gl.scale.setScalar(0.9); g.add(gl); }
  } else if (cropId === 'moonflower') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.46, 5), green); stem.position.y = 0.23; g.add(stem);
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x5ab8ff, emissiveIntensity: 0.9 })); bud.position.y = 0.5; g.add(bud);
    if (stage === 3) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; const petal = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x6ac8ff, emissiveIntensity: 0.8 })); petal.position.set(Math.cos(a) * 0.11, 0.52, Math.sin(a) * 0.11); petal.scale.set(1.3, 0.5, 1.3); g.add(petal); } const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x9fe8ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.52; gl.scale.setScalar(1.0); g.add(gl); }
  }
  return g;
}
function updateFarmVisuals(force){
  FARM.groups.forEach((fg, i) => {
    const f = GAME.farm[i]; const st = cropStage(f);
    const sig = st + (f.watered ? 10 : 0);
    if (force || fg.stage !== sig) {
      fg.stage = sig;
      while (fg.cropG.children.length) { const c = fg.cropG.children.pop(); if (c.traverse) c.traverse(o => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); }
      if (f.crop && st > 0) fg.cropG.add(makeCropMesh(f.crop, st));
      fg.soil.material.color.setHex(f.watered ? 0x4a321c : 0x6a4a2c);
      fg.drop.material.opacity = f.watered ? 0.35 : 0;
    }
  });
}
function updateFarm(dt){
  let dirty = false;
  for (let i = 0; i < GAME.farm.length; i++) {
    const f = GAME.farm[i]; if (!f.crop) continue; const def = V6L.CROP_BY[f.crop]; if (!def) continue;
    if (f.grow < def.grow) { f.grow += dt * (f.watered ? 1.55 : 1.0); if (f.grow >= def.grow) { f.grow = def.grow; dirty = true; if (!f.notified) { f.notified = true; toast('🌱 ' + def.name + '이(가) 다 자랐어요! 수확하러 가세요!'); Sfx.harvest(); } } }
  }
  if (dirty) updateFarmVisuals();
}
function buySeed(cropId){ const def = V6L.CROP_BY[cropId]; if (!def) return false; if (GAME.coins < def.seedPrice) { toast('코인이 부족해요!'); return false; } GAME.coins -= def.seedPrice; GAME.seeds[cropId] = (GAME.seeds[cropId] || 0) + 1; FARM.selected = cropId; Sfx.coin(); toast('🌱 ' + def.name + ' 씨앗 구매!'); updateHUD(); saveGame(); return true; }
function farmPlant(i, cropId, free, frac){
  const f = GAME.farm[i]; if (!f || f.crop) return false;
  cropId = cropId || FARM.selected; const def = V6L.CROP_BY[cropId]; if (!def) return false;
  if (!free) { if ((GAME.seeds[cropId] || 0) <= 0) { toast('🌱 ' + def.name + ' 씨앗이 없어요! (생활 탭에서 구매)'); return false; } GAME.seeds[cropId]--; }
  f.crop = cropId; f.grow = clamp((frac || 0) * def.grow, 0, def.grow); f.watered = false; f.notified = f.grow >= def.grow;
  updateFarmVisuals(true); Sfx.craft(); spawnPuff(FARM.plots[i].x, 0.2, FARM.plots[i].z, { count: 3, size: 0.3, color: 0x8a6a44, opacity: 0.5, dur: 0.4 });
  saveGame(); return true;
}
function farmWater(i){ const f = GAME.farm[i]; if (!f || !f.crop || f.watered) return false; f.watered = true; f.grow = Math.min(V6L.CROP_BY[f.crop].grow, f.grow + 2); updateFarmVisuals(true); Sfx.water(); spawnBurst(FARM.plots[i].x, 0.4, FARM.plots[i].z, 0x7fd8ff, { count: 12, speed: 1.8, up: 1.6, dur: 0.5, size: 0.18 }); saveGame(); return true; }
function farmHarvest(i, silent){
  const f = GAME.farm[i]; if (!f || !f.crop) return null; const def = V6L.CROP_BY[f.crop];
  if (f.grow < def.grow) { if (!silent) toast('아직 자라고 있어요~'); return null; }
  GAME.crops[f.crop] = (GAME.crops[f.crop] || 0) + 1;
  if (!silent) { toast('🧺 ' + def.name + ' 수확! (보유 ' + GAME.crops[f.crop] + '개)'); Sfx.harvest(); spawnBurst(FARM.plots[i].x, 0.6, FARM.plots[i].z, def.color, { count: 16, speed: 3.0, up: 2.4, dur: 0.6, size: 0.22 }); spawnRing(FARM.plots[i].x, FARM.plots[i].z, { color: def.color, r0: 0.3, r1: 1.6, dur: 0.4, opacity: 0.9 }); }
  else { toast('🧺 일꾼 펫이 ' + def.name + '을(를) 수확했어요!'); }
  f.crop = null; f.grow = 0; f.watered = false; f.notified = false; updateFarmVisuals(true);
  storyEvent('harvest', 1); passEvent('harvest', 1); addExp(6); saveGame(); return def;
}
function farmAction(i){
  const f = GAME.farm[i]; if (!f) return;
  if (!f.crop) { if (farmPlant(i, FARM.selected, false)) toast('🌱 ' + V6L.CROP_BY[FARM.selected].name + ' 심기 완료!'); }
  else {
    const def = V6L.CROP_BY[f.crop];
    if (f.grow >= def.grow) farmHarvest(i, false);
    else if (!f.watered) { farmWater(i); toast('💧 물 주기 완료! 성장이 빨라져요'); }
    else toast('💧 물을 준 밭이에요. 조금만 기다려요~');
  }
}
function workerFarmHelp(w){
  const gx = w.group.position.x, gz = w.group.position.z;
  let did = false;
  for (let i = 0; i < GAME.farm.length && !did; i++) {
    const f = GAME.farm[i]; if (!f.crop) continue; const def = V6L.CROP_BY[f.crop];
    if (f.grow >= def.grow && Math.random() < 0.55) { farmHarvest(i, true); spawnPuff(FARM.plots[i].x, 0.4, FARM.plots[i].z, { count: 3, size: 0.3, color: def.color, opacity: 0.45, dur: 0.5 }); did = true; }
    else if (!f.watered && Math.random() < 0.5) { f.watered = true; updateFarmVisuals(true); spawnBurst(FARM.plots[i].x, 0.4, FARM.plots[i].z, 0x7fd8ff, { count: 6, speed: 1.4, up: 1.2, dur: 0.4, size: 0.15 }); did = true; }
  }
  return did;
}

/* ---- 내 집 업그레이드 ---- */
let houseTierGroup = null, houseTierParts = [];
function buildHouseUpgrades(){
  houseTierGroup = new THREE.Group(); world.add(houseTierGroup);
  houseTierParts = [];
  const hx = 0, hz = -16.2;
  const mk = (tier, mesh, x, y, z) => { mesh.position.set(hx + x, y, hz + z); mesh.castShadow = !!mesh.isMesh; houseTierGroup.add(mesh); houseTierParts.push({ tier, mesh }); return mesh; };
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xd9b56a, roughness: 0.95 });
  const thatch = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.0, 4), strawMat); thatch.rotation.y = Math.PI / 4; mk(1, thatch, 0, 4.85, 0);
  const strawTrim = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.3, 0.28, 4), new THREE.MeshStandardMaterial({ color: 0xc49a4a, roughness: 0.95 })); strawTrim.rotation.y = Math.PI / 4; mk(1, strawTrim, 0, 3.82, 0);
  const winMatY = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb347, emissiveIntensity: 0.85, roughness: 0.5 });
  [[-1.6, 2.0, 3.08], [1.6, 2.0, 3.08]].forEach(p => { mk(1, new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 0.1), winMatY), p[0], p[1], p[2]); });
  const brickMat = new THREE.MeshStandardMaterial({ map: TEX.cobble, color: 0xc9a890, roughness: 0.9 });
  mk(2, new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.5, 5.6), brickMat), 0, 5.0, 0);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.8, 4), new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.85 })); roof2.rotation.y = Math.PI / 4; mk(2, roof2, 0, 7.1, 0);
  mk(2, new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.0), new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.85 })), 0, 3.72, 3.15);
  for (let k = 0; k < 5; k++) mk(2, new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.7, 0.09), new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.85 })), -2 + k, 4.12, 3.62);
  [[-1.5, 5.2, 2.88], [1.5, 5.2, 2.88], [0, 5.2, 2.88]].forEach(p => mk(2, new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.1), winMatY), p[0], p[1], p[2]));
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.85, roughness: 0.25, emissive: 0x6a4200, emissiveIntensity: 0.45 });
  const goldRoof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.2, 4), goldMat); goldRoof.rotation.y = Math.PI / 4; mk(3, goldRoof, 0, 7.6, 0);
  [-2.9, 2.9].forEach(x => { [-2.9, 2.9].forEach(z => { mk(3, new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.2, 10), goldMat), x, 2.1, z); }); });
  [-1.7, 1.7].forEach(x => { mk(3, new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.1, 10), goldMat), x, 2.05, 3.25); });
  mk(3, new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.4, 0.5), goldMat), 0, 4.3, 3.25);
  for (let k = 0; k < 3; k++) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(3.0); gl.position.set(hx + (k - 1) * 2.0, 4.5, hz + 3.5); houseTierGroup.add(gl); houseTierParts.push({ tier: 3, mesh: gl }); }
  applyHouseTier();
}
function applyHouseTier(){
  const tier = (GAME.house && GAME.house.tier) || 0;
  houseTierParts.forEach(p => { p.mesh.visible = tier >= p.tier; });
  if (typeof furnTierParts !== 'undefined' && furnTierParts) furnTierParts.forEach(p => { p.group.visible = tier >= p.tier; });
  const cap = (V6L.HOUSE_TIERS[tier] || V6L.HOUSE_TIERS[0]).trophies;
  if (interiorTrophies.length) interiorTrophies.forEach((t, i) => { if (i >= cap) t.visible = false; });
  if (typeof GAME !== 'undefined' && GAME.story && typeof applyStoryVisuals === 'function') { /* noop */ }
}
function upgradeHouse(free){
  const cur0 = (GAME.house && GAME.house.tier) || 0; const next = V6L.HOUSE_TIERS[cur0 + 1];
  if (!next) { toast('이미 최고급 저택이에요!'); return false; }
  if (!free) { if (GAME.coins < next.cost) { toast('코인이 부족해요! (' + next.cost + '🪙)'); return false; } GAME.coins -= next.cost; }
  GAME.house.tier = cur0 + 1; applyHouseTier(); Sfx.forgeSuccess(); vibrate([16, 30, 20]);
  banner('🏠 집 업그레이드! ' + next.name + ' — ' + next.desc, 'shiny');
  spawnRing(0, -12.6, { color: 0xffe08a, r0: 0.6, r1: 5.4, dur: 0.9, opacity: 0.95 }); spawnBurst(0, 2.4, -12.6, 0xffe08a, { count: 34, speed: 4.6, up: 3.0 });
  updateHUD(); saveGame(); return true;
}
function setHouseTier(n){ GAME.house.tier = clamp(n | 0, 0, 3); applyHouseTier(); syncTrophies(); saveGame(); return GAME.house.tier; }

/* ---- 마당 · 실내 꾸미기 ---- */
let decorGroup = null, interiorDecorGroup = null, decorMeshes = {};
const DECOR_SPOTS = { fountain: [-12.4, -7.6], streetlamp: [-4.4, -9.2], fence: [-8.2, -5.4], flowerbed: [-11.2, -11.0], bench: [-12.6, -13.8], statue: [-12.0, -16.4], rug: [0.2, 0.4], bookshelf: [1.8, -5.05], trophy: [-2.8, -4.4] };
const DECOR_FOUNTAIN_COL = { x: DECOR_SPOTS.fountain[0], z: DECOR_SPOTS.fountain[1], r: 1.65 };
function buildDecor(){
  decorGroup = new THREE.Group(); world.add(decorGroup);
  interiorDecorGroup = new THREE.Group(); interiorGroup.add(interiorDecorGroup);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.8, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.35 });
  const add = (id, mesh, x, y, z, interior) => { mesh.position.set(x, y, z); (interior ? interiorDecorGroup : decorGroup).add(mesh); mesh.visible = false; decorMeshes[id] = mesh; return mesh; };
  {
    const g = new THREE.Group();
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.45, 18), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9 })); basin.position.y = 0.22; basin.castShadow = true; g.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20), new THREE.MeshStandardMaterial({ color: 0x5bc8ff, roughness: 0.2, metalness: 0.1, emissive: 0x1a6a9a, emissiveIntensity: 0.4 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.46; g.add(water);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.5, 12), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9 })); pillar.position.y = 1.1; pillar.castShadow = true; g.add(pillar);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.3, 0.22, 14), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9 })); bowl.position.y = 1.92; g.add(bowl);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), goldMat); top.position.y = 2.2; g.add(top);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x8fe6ff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 1.3; gl.scale.setScalar(2.4); g.add(gl);
    add('fountain', g, DECOR_SPOTS.fountain[0], 0, DECOR_SPOTS.fountain[1], false);
  }
  {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x3a3a48, roughness: 0.7, metalness: 0.5 })); pole.position.y = 1.2; pole.castShadow = true; g.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.3), new THREE.MeshStandardMaterial({ color: 0xffe6a6, emissive: 0xffb347, emissiveIntensity: 1.3 })); lamp.position.y = 2.5; g.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 4), new THREE.MeshStandardMaterial({ color: 0x2a2a38 })); cap.position.y = 2.78; cap.rotation.y = Math.PI / 4; g.add(cap);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 2.5; gl.scale.setScalar(2.0); g.add(gl);
    add('streetlamp', g, DECOR_SPOTS.streetlamp[0], 0, DECOR_SPOTS.streetlamp[1], false);
  }
  {
    const g = new THREE.Group(); const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.9 });
    for (let k = 0; k < 9; k++) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), woodMat); post.position.set(-2.8 + k * 0.7, 0.45, 0); post.castShadow = true; g.add(post); }
    [0.35, 0.68].forEach(y => { const rail = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.1, 0.08), woodMat); rail.position.set(0, y, 0); g.add(rail); });
    add('fence', g, DECOR_SPOTS.fence[0], 0, DECOR_SPOTS.fence[1], false);
  }
  {
    const g = new THREE.Group(); const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 1 })); soil.position.y = 0.09; g.add(soil);
    [0xffc6d8, 0xffe36a, 0xc9b4ff, 0xff9a7a, 0xffffff, 0x8fd8ff].forEach((c, k) => { const a = k / 6 * TAU; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 5), new THREE.MeshStandardMaterial({ color: 0x3f7d34 })); st.position.set(Math.cos(a) * 0.6, 0.28, Math.sin(a) * 0.6); g.add(st); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15 })); fl.position.set(Math.cos(a) * 0.6, 0.48, Math.sin(a) * 0.6); fl.scale.y = 0.55; g.add(fl); });
    add('flowerbed', g, DECOR_SPOTS.flowerbed[0], 0, DECOR_SPOTS.flowerbed[1], false);
  }
  {
    const g = new THREE.Group(); const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.85 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.5), woodMat); seat.position.y = 0.48; seat.castShadow = true; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.1), woodMat); back.position.set(0, 0.82, -0.22); g.add(back);
    [-0.6, 0.6].forEach(x => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.46), new THREE.MeshStandardMaterial({ color: 0x4a4a52, metalness: 0.4, roughness: 0.6 })); leg.position.set(x, 0.24, 0); g.add(leg); });
    add('bench', g, DECOR_SPOTS.bench[0], 0, DECOR_SPOTS.bench[1], false);
  }
  {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.6, 10), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.92 })); base.position.y = 0.3; base.castShadow = true; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.4, 8), goldMat); body.position.y = 1.3; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), goldMat); head.position.y = 2.18; g.add(head);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.5, 0.09), goldMat); sword.position.set(0.42, 1.5, 0); sword.rotation.z = 0.2; g.add(sword);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 1.6; gl.scale.setScalar(2.2); g.add(gl);
    add('statue', g, DECOR_SPOTS.statue[0], 0, DECOR_SPOTS.statue[1], false);
  }
  {
    const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 2.4), new THREE.MeshStandardMaterial({ color: 0x3a6ab8, roughness: 0.95 })); add('rug', rug, DECOR_SPOTS.rug[0], 0.04, DECOR_SPOTS.rug[1], true);
    const bs = new THREE.Group(); const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x6a4324, roughness: 0.85 })); back.position.y = 1.1; bs.add(back);
    for (let k = 0; k < 3; k++) { const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: 0x8a5a2e })); shelf.position.set(0, 0.5 + k * 0.62, 0.06); bs.add(shelf); for (let b = 0; b < 7; b++) { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.28), new THREE.MeshStandardMaterial({ color: [0xc0282e, 0x2a4fa8, 0x2f7a3e, 0xd9a520, 0x6a3ea8][(b + k) % 5] })); bk.position.set(-0.66 + b * 0.22, 0.74 + k * 0.62, 0.1); bs.add(bk); } }
    add('bookshelf', bs, DECOR_SPOTS.bookshelf[0], 0, DECOR_SPOTS.bookshelf[1], true);
    const tr = new THREE.Group(); const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.7, 10), goldMat); ped.position.y = 0.35; tr.add(ped);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.42, 12), goldMat); cup.position.y = 0.95; tr.add(cup);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 1.0; gl.scale.setScalar(1.6); tr.add(gl);
    add('trophy', tr, DECOR_SPOTS.trophy[0], 0, DECOR_SPOTS.trophy[1], true);
  }
  applyDecor();
}
function applyDecor(){
  if (!GAME.decorPlaced) GAME.decorPlaced = {};
  Object.keys(decorMeshes).forEach(id => { const on = !!GAME.decorPlaced[id]; const isInterior = id === 'rug' || id === 'bookshelf' || id === 'trophy'; decorMeshes[id].visible = on && (isInterior ? inHouse : !inHouse); });
  const idx = CIRCLES.indexOf(DECOR_FOUNTAIN_COL);
  if (GAME.decorPlaced.fountain && idx < 0) CIRCLES.push(DECOR_FOUNTAIN_COL);
  if (!GAME.decorPlaced.fountain && idx >= 0) CIRCLES.splice(idx, 1);
}
function placeDecor(id, on){
  const def = V6L.DECOR_BY[id]; if (!def) return false;
  if (!GAME.decorOwned) GAME.decorOwned = {};
  if (on) { if (!GAME.decorOwned[id]) { if (GAME.coins < def.cost) { toast('코인이 부족해요! (' + def.cost + '🪙)'); return false; } GAME.coins -= def.cost; GAME.decorOwned[id] = true; } GAME.decorPlaced[id] = true; toast('🎨 ' + def.name + ' 배치!'); Sfx.craft(); }
  else { GAME.decorPlaced[id] = false; toast(def.name + ' 치웠어요'); }
  applyDecor(); updateHUD(); saveGame(); return true;
}

/* ---- 제작 · 요리 ---- */
function costAvailable(cost){ for (const k in cost) { const have = k === 'berry' ? GAME.berries : (GAME.crops && GAME.crops[k] != null ? GAME.crops[k] : (GAME.loot[k] || 0)); if (have < cost[k]) return false; } return true; }
function payCost(cost){ for (const k in cost) { if (k === 'berry') GAME.berries -= cost[k]; else if (GAME.crops && GAME.crops[k] != null) GAME.crops[k] -= cost[k]; else GAME.loot[k] = (GAME.loot[k] || 0) - cost[k]; } }
function grantOut(id, n){
  switch (id) {
    case 'potion': GAME.items.potion += n; break; case 'snack': GAME.items.snack += n; break; case 'petSnack': GAME.items.petSnack += n; break;
    case 'charm': GAME.items.charm += n; break; case 'greatOrb': GAME.items.greatOrb += n; break; case 'orb': GAME.orbs += n; break;
    default: GAME.items[id] = (GAME.items[id] || 0) + n;
  }
}
function craftItem(id){
  const r = V6L.RECIPES.find(x => x.id === id); if (!r) return false;
  if (r.need && !(GAME.story.flags && GAME.story.flags[r.need])) { toast('레시피가 아직 없어요! 양파 마법사를 도와주세요'); return false; }
  if (!costAvailable(r.cost)) { toast('재료가 부족해요!'); return false; }
  payCost(r.cost); grantOut(r.out, r.n); Sfx.craft(); toast('🔨 ' + r.name + ' 제작 완료!'); storyEvent('craft', 1); addExp(5); updateHUD(); saveGame(); return true;
}
function cookItem(id){
  const c = V6L.COOKS.find(x => x.id === id); if (!c) return false;
  if (c.need && !(GAME.story.flags && GAME.story.flags[c.need])) { toast('🔒 ' + (c.need === 'ch2' ? '2장' : '3장') + ' 클리어 보상으로 해금되는 레시피예요!'); return false; }
  if (!costAvailable(c.cost)) { toast('재료가 부족해요! 텃밭·연못에서 재료를 모아 보세요!'); return false; }
  payCost(c.cost);
  const buffKey = { dmg: 'dmgT', spd: 'spdT', gold: 'goldT', crit: 'critT' }[c.buff];
  if (buffKey) GAME.buffs[buffKey] = Math.max(GAME.buffs[buffKey] || 0, c.dur);
  const ex = c.extra || {};
  Object.keys(ex).forEach(k => {
    if (k === 'petBond') { pets.forEach(p => { p.bond = clamp(p.bond + ex.petBond, 0, 100); setBond(p.id, p.bond); }); try { renderPetBar(); } catch (e) {} }
    else if (typeof ex[k] === 'number') GAME.buffs[k] = Math.max(GAME.buffs[k] || 0, ex[k]);
  });
  if (ex.petBond) { try { rewardPetBuff(); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xff9ac0, { count: 18, speed: 2.6, up: 2.2, dur: 0.8, size: 0.22 }); } catch (e) {} }
  Sfx.craft(); Sfx.harvest(); toast('🍳 ' + c.name + ' 요리! ' + c.text); storyEvent('craft', 1); addExp(5); updateHUD(); saveGame(); return true;
}

/* ---- v8.0 리듬 낚시 — 찌 흔들림(!) → 리듬 존 타이밍 → 3D 물고기 점프 → 희귀 어종 재료 드롭 (요리 리듬과 같은 손맛) ---- */
const fishGame = { active: false, phase: 'idle', t: 0, wait: 0, hookT: 0, swing: 0, sw: 0.82, pull: 0, pick: null, perfect: 0, good: 0, miss: 0, tries: 0 };
const FISH_HOT = [0.58, 0.78];
function v80FishPick(){
  const r = Math.random(); let acc = 0, pickF = V6L.FISH[0];
  for (const f of V6L.FISH) { acc += f.chance; if (r <= acc) { pickF = f; break; } }
  return pickF;
}
function v80FishUi(show, hot){
  try {
    const el = $('#fishRhythm'); if (!el) return;
    el.classList.toggle('show', !!show); el.setAttribute('aria-hidden', show ? 'false' : 'true');
    el.classList.toggle('hot', !!hot);
    const nm = $('#frName'); if (nm) nm.textContent = (fishGame.phase === 'rhythm' && fishGame.pick) ? ('🎣 ' + fishGame.pick.name + (fishGame.pick.stars >= 4 ? ' ★' + fishGame.pick.stars : '')) : '물고기가 물었다!';
    const mk = $('#frMarker'); if (mk && fishGame.phase === 'rhythm') mk.style.left = (clamp(fishGame.swing / fishGame.sw, 0, 1) * 100).toFixed(1) + '%';
  } catch (e) {}
}
function castFish(){
  if (fishGame.active) return false;
  if (Math.hypot(player.pos.x + 36, player.pos.z - 32) > 15) { toast('달빛 연못 가까이에서 낚시할 수 있어요!'); return false; }
  fishGame.active = true; fishGame.phase = 'wait'; fishGame.t = 0; fishGame.wait = rand(0.9, 2.1); fishGame.hookT = 0; fishGame.swing = 0; fishGame.pick = null; fishGame.tries = 0;
  toast('🎣 낚싯대를 던졌다… 찌가 흔들리면 「!」를 탭!'); Sfx.captureThrow(); return true;
}
function fishTap(){
  if (!fishGame.active) return false;
  if (fishGame.phase === 'hook') {
    // 「!」 포획 → 리듬 존 진입: 한 번 더 타이밍 탭!
    if (!fishGame.pick) fishGame.pick = v80FishPick();
    fishGame.phase = 'rhythm'; fishGame.swing = 0; fishGame.sw = fishGame.pick && fishGame.pick.stars >= 4 ? 0.72 : 0.82; fishGame.t = 0; fishGame.tries++;
    const fa = $('#fishAlert'); if (fa) fa.classList.remove('show');
    try { Sfx.gem(); Sfx.whoosh && Sfx.whoosh(1, 'sword_1handed'); Sfx.telegraph && Sfx.telegraph(); } catch (e) {}
    spawnRing(-32.2, 32, { color: 0xd8f4ff, r0: 0.25, r1: 1.4, dur: 0.45, opacity: 0.9, y: POND_WATER_Y + 0.02 });
    spawnBurst(-32.2, POND_WATER_Y + 0.15, 32, 0xbfe9ff, { count: 14, speed: 2.4, up: 1.8, dur: 0.5, size: 0.18 });
    const hint = $('#frHint'); if (hint) hint.textContent = '타이밍에 맞춰 탭!';
    v80FishUi(true, false);
    return true;
  }
  if (fishGame.phase === 'rhythm') {
    const k = fishGame.swing / fishGame.sw; const pf = fishGame.pick || V6L.FISH[0];
    if (k >= FISH_HOT[0] && k <= FISH_HOT[1]) { v80FishCatch(pf, true); return true; }
    if (k >= 0.30 && k <= 0.94) { v80FishCatch(pf, false); return true; }
    return v80FishEscape('💦 너무 성급했다! 줄이 풀려 놓쳤어요… 다시 도전!');
  }
  toast('아직 물고기가 물지 않았어요!'); return false;
}
function v80FishEscape(msg){
  fishGame.active = false; fishGame.phase = 'idle'; fishGame.pick = null; fishGame.miss++;
  const fa = $('#fishAlert'); if (fa) fa.classList.remove('show');
  v80FishUi(false, false);
  toast(msg || '💦 앗, 놓쳤다… 다시 도전!');
  return false;
}
function v80FishJump(pf){
  try {
    if (V80.fishJump && V80.fishJump.g) { try { scene.remove(V80.fishJump.g); } catch (e) {} V80.fishJump = null; }
    let g = null;
    if (LIB.pets && LIB.pets.fish) { g = catPlace(scene, 'pets', 'fish', -32.0, 32.0, { scale: 0.62, y: POND_WATER_Y + 0.25, noGround: true, noShadow: true }); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); }
    if (!g) { g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: pf.id === 'goldenKoi' ? 0xffd45e : 0x8fe6ff, emissive: pf.id === 'goldenKoi' ? 0x805000 : 0x206080, emissiveIntensity: 0.7, roughness: 0.4 })); b.scale.set(1.6, 0.8, 0.7); g.add(b); scene.add(g); }
    g.visible = true;
    V80.fishJump = { g, t: 0, dur: 0.92, from: { x: -32.2, y: POND_WATER_Y + 0.1, z: 32 }, to: { x: player.pos.x + Math.sin(player.facing + 0.6) * 1.0, y: 1.15, z: player.pos.z + Math.cos(player.facing + 0.6) * 1.0 }, spin: pf.stars >= 4 ? 9 : 6.5 };
  } catch (e) {}
}
function v80UpdateFishJump(dt){
  const fj = V80.fishJump; if (!fj) return;
  fj.t += dt; const k = clamp(fj.t / fj.dur, 0, 1), e = easeOutCubic(k);
  fj.g.position.set(fj.from.x + (fj.to.x - fj.from.x) * e, fj.from.y + Math.sin(k * Math.PI) * 2.3 + (fj.to.y - fj.from.y) * e, fj.from.z + (fj.to.z - fj.from.z) * e);
  fj.g.rotation.y = fj.t * fj.spin; fj.g.rotation.z = Math.sin(k * Math.PI) * 0.9;
  if (k > 0.82) fj.g.scale.setScalar(Math.max(0.01, 1 - (k - 0.82) / 0.18));
  if (k >= 1) { try { scene.remove(fj.g); } catch (e) {} V80.fishJump = null; }
}
function v80FishCatch(pickF, perfect){
  fishGame.active = false; fishGame.phase = 'idle'; fishGame.pick = null; if (perfect) fishGame.perfect++; else fishGame.good++;
  const fa = $('#fishAlert'); if (fa) fa.classList.remove('show');
  v80FishUi(false, false);
  GAME.fishCaught[pickF.id] = (GAME.fishCaught[pickF.id] || 0) + 1;
  const gold = GAME.buffs.goldT > 0 ? 1.3 : 1;
  const gain = Math.round(pickF.price * gold * (perfect ? 1.5 : 1));
  GAME.coins += gain; addExp(8 + pickF.stars * 4 + (perfect ? 4 : 0));
  // v8.0: 희귀 어종(황금 잉어 · 달빛 장어)은 요리 재료로 드롭 — PERFECT면 2개!
  let ingTxt = '';
  if (pickF.ingredient) { const n = perfect ? 2 : 1; GAME.crops[pickF.ingredient] = (GAME.crops[pickF.ingredient] || 0) + n; ingTxt = ' · ' + (V6L.ITEM_NAME[pickF.ingredient] || pickF.ingredient) + ' ×' + n + ' 재료!'; }
  banner((perfect ? '✨ PERFECT! ' : '🎣 ') + pickF.name + ' 낚았다! +' + gain + '🪙' + ingTxt, (perfect || pickF.stars >= 4) ? 'shiny' : '');
  try { Sfx.harvest(); Sfx.gem(); if (perfect) { Sfx.coin(); Sfx.announce && Sfx.announce('annCombo', { vol: 0.6, rate: 1.15 }); } Sfx.voice && Sfx.voice('cheer', { vol: 0.8, gap: 0.2, chance: 0.6 }); } catch (e) {}
  vibrate(perfect ? [12, 24, 12] : [10, 18]);
  const px = player.pos.x, pz = player.pos.z;
  spawnBurst(px, 1.2, pz, pickF.ingredient ? 0xffd45e : 0x8fe6ff, { count: perfect ? 28 : 20, speed: perfect ? 4.0 : 3.2, up: 2.8 });
  spawnRing(px, pz, { color: pickF.ingredient ? 0xffd45e : 0x8fe6ff, r0: 0.4, r1: 2.6, dur: 0.6, opacity: 0.9 });
  spawnRing(-32.2, 32, { color: 0xd8f4ff, r0: 0.3, r1: 1.6, dur: 0.5, opacity: 0.85, y: POND_WATER_Y + 0.02 });
  spawnDamage(px, 2.05, pz, perfect ? 'PERFECT! +' + gain + '🪙' : '+' + gain + '🪙', perfect ? 'crit' : 'skill');
  if (perfect) { shake = Math.max(shake, 0.1); cutFlashLike(); }
  v80FishJump(pickF);
  storyEvent('fish', 1); updateHUD(); saveGame(); return true;
}
function updateFishing(dt){
  const fa = $('#fishAlert');
  if (!fishGame.active) { if (fa) fa.classList.remove('show'); return; }
  fishGame.t += dt;
  if (fishGame.phase === 'wait') {
    if (fishGame.t >= fishGame.wait) { fishGame.phase = 'hook'; fishGame.hookT = 0.95; fishGame.t = 0; fishGame.pick = v80FishPick(); Sfx.gem(); if (fa) fa.classList.add('show'); spawnRing(-32.2, 32, { color: 0xd8f4ff, r0: 0.2, r1: 1.1, dur: 0.5, opacity: 0.85, y: POND_WATER_Y + 0.02 }); }
  } else if (fishGame.phase === 'hook') {
    fishGame.hookT -= dt; if (fa) fa.style.setProperty('--k', clamp(fishGame.hookT / 0.95, 0, 1));
    if (fishGame.hookT <= 0) v80FishEscape('💦 앗, 놓쳤다… 다시 도전!');
  } else if (fishGame.phase === 'rhythm') {
    fishGame.swing += dt;
    const k = fishGame.swing / fishGame.sw;
    const hot = k >= FISH_HOT[0] && k <= FISH_HOT[1];
    v80FishUi(true, hot);
    const mk = $('#frMarker'); if (mk) mk.style.left = (clamp(k, 0, 1) * 100).toFixed(1) + '%';
    const hint = $('#frHint'); if (hint) hint.textContent = k < FISH_HOT[0] ? '아직… 기다려!' : hot ? '지금 탭!!' : '앗, 너무 늦었어!';
    if (k >= 1) v80FishEscape('💦 앗, 놓쳤다… 다시 도전!');
  }
}

/* ---- 사진 모드 ---- */
function setPhotoMode(v){ GAME.photo = !!v; document.body.classList.toggle('photo-mode', GAME.photo); return GAME.photo; }

/* ---- 시즌 엔진 ---- */
let seasonId = 'spring', seasonDef = null, seasonDecor = {}, seasonParticle = null, seasonTexCache = {}, snowGroundMesh = null, weatherMode = 'clear';
function seasonTex(type){
  if (seasonTexCache[type]) return seasonTexCache[type];
  const t = makeTex(64, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    if (type === 'petal') { x.fillStyle = 'rgba(255,205,225,1)'; x.beginPath(); x.ellipse(32, 32, 16, 9, 0.5, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,245,250,.7)'; x.beginPath(); x.ellipse(27, 28, 6, 3.5, 0.5, 0, TAU); x.fill(); }
    else if (type === 'leaf') { x.fillStyle = 'rgba(255,170,80,1)'; x.beginPath(); x.moveTo(32, 8); x.quadraticCurveTo(54, 30, 32, 56); x.quadraticCurveTo(10, 30, 32, 8); x.fill(); x.strokeStyle = 'rgba(140,70,20,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(32, 12); x.lineTo(32, 52); x.stroke(); }
    else if (type === 'snow') { const g = x.createRadialGradient(32, 32, 2, 32, 32, 26); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.65, 'rgba(240,248,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 26, 0, TAU); x.fill(); }
    else if (type === 'bubble') { x.strokeStyle = 'rgba(180,240,255,.95)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 20, 0, TAU); x.stroke(); x.fillStyle = 'rgba(200,245,255,.35)'; x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(25, 24, 4, 0, TAU); x.fill(); }
    else { x.strokeStyle = 'rgba(170,220,255,.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 6); x.lineTo(32, 58); x.stroke(); }
  }, null, true);
  seasonTexCache[type] = t; return t;
}
function buildSeasonDecor(){
  if (!V6S) return;
  seasonDecor = {};
  const mkRoot = (id) => { const g = new THREE.Group(); g.visible = false; world.add(g); seasonDecor[id] = g; return g; };
  {
    const g = mkRoot('spring');
    const spots = [[-15.4, 8.4], [15.6, 8.8], [-15.8, -11.6], [15.0, -11.2], [-13.4, 17.4], [13.8, 17.6], [-21.5, 13.5], [21.5, 12.8], [-6.8, 24.5], [7.2, 25.2]];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6a4a34, roughness: 0.95 });
    const blossomCols = [0xffb8d2, 0xffc8de, 0xff9ec2, 0xffdce8];
    spots.forEach((p, i) => {
      const gT = new THREE.Group(); const sc = 0.85 + (i % 3) * 0.12;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.34 * sc, 2.6 * sc, 8), trunkMat); trunk.position.y = 1.3 * sc; trunk.castShadow = true; gT.add(trunk);
      const bm = new THREE.MeshStandardMaterial({ color: blossomCols[i % 4], roughness: 0.88, emissive: 0x8a3a5a, emissiveIntensity: 0.16 });
      [[0, 2.95, 0, 1.05], [-0.62, 2.55, 0.28, 0.76], [0.66, 2.62, -0.22, 0.8], [0.08, 2.55, 0.66, 0.68]].forEach((b, k) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(b[3] * sc, 9, 7), bm); sp.position.set(b[0] * sc, b[1] * sc, b[2] * sc); sp.scale.y = 0.82; sp.castShadow = k === 0; gT.add(sp); });
      gT.position.set(p[0], 0, p[1]); g.add(gT);
    });
    [0xffb8d2, 0xffe0ec, 0xff9ec2].forEach((c, k) => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + k; const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2 })); fl.position.set(Math.cos(a) * 10.8, 0.16, Math.sin(a) * 10.8); fl.scale.y = 0.5; g.add(fl); } });
  }
  {
    const g = mkRoot('summer');
    [[2.8, 32.4], [5.6, 36.2], [-1.6, 37.0], [-31.0, 24.0]].forEach((p, i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0xe8e2d2 })); pole.position.set(p[0], 1.2, p[1]); g.add(pole);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.55, 12), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff6a5a : 0x4fd2ff, roughness: 0.8 })); canopy.position.set(p[0], 2.42, p[1]); canopy.castShadow = true; g.add(canopy);
      const towel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 1.7), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffe36a : 0xff9ad0 })); towel.position.set(p[0] + 1.2, 0.05, p[1] + 0.4); towel.rotation.y = 0.4; g.add(towel);
    });
    [[-2.6, 35.0, 0xffe36a], [4.0, 33.6, 0x4fd2ff]].forEach(p => { const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.4, 4, 8), new THREE.MeshStandardMaterial({ color: p[2], roughness: 0.5 })); board.position.set(p[0], 0.45, p[1]); board.rotation.set(Math.PI / 2, 0, 0.5); board.castShadow = true; g.add(board); });
  }
  {
    const g = mkRoot('autumn');
    [[-11.6, 7.2], [11.8, 7.6], [-9.4, -8.8], [10.4, -9.6], [3.6, 14.8], [-4.2, 15.6], [-15.0, 11.4], [15.2, 12.2]].forEach((p, i) => {
      const gltf = LIB.nature[i % 2 ? 'common_tree_5' : 'common_tree_3']; if (!gltf) return;
      const m = cloneModel(gltf); m.scale.setScalar(0.85 + (i % 3) * 0.1); m.position.set(p[0], 0, p[1]); m.rotation.y = i * 0.9;
      m.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color = new THREE.Color(0xff9a4a); if (o.material.emissive) { o.material.emissive = new THREE.Color(0x7a2a00); o.material.emissiveIntensity = 0.2; } } });
      g.add(m);
    });
    [[-5.2, 12.4, 0.7], [4.6, 12.8, 0.55], [0.8, 14.4, 0.42], [-8.2, 9.2, 0.5], [8.4, 9.4, 0.62], [2.2, 21.0, 0.48], [-2.4, 22.2, 0.4]].forEach(p => {
      const pk = new THREE.Mesh(new THREE.SphereGeometry(p[2], 10, 8), new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.6, emissive: 0x3a1400, emissiveIntensity: 0.3 })); pk.scale.y = 0.78; pk.position.set(p[0], p[2] * 0.62, p[1]); pk.castShadow = true; g.add(pk);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 5), new THREE.MeshStandardMaterial({ color: 0x3f6a2a })); st.position.set(p[0], p[2] * 1.28, p[1]); g.add(st);
    });
    [[-7.8, 7.8], [7.8, 7.8]].forEach(p => { const jack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.65 })); jack.scale.y = 0.85; jack.position.set(p[0], 0.95, p[1]); g.add(jack); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff8a2a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(p[0], 1.0, p[1]); gl.scale.setScalar(2.4); g.add(gl); });
  }
  {
    const g = mkRoot('winter');
    const tx = 5.2, tz = 11.6;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.9 })); trunk.position.set(tx, 0.5, tz); g.add(trunk);
    const green = new THREE.MeshStandardMaterial({ color: 0x1f6a3a, roughness: 0.85, emissive: 0x0a3a1a, emissiveIntensity: 0.15 });
    [2.6, 1.9, 1.25].forEach((h, i) => { const cone = new THREE.Mesh(new THREE.ConeGeometry([2.0, 1.55, 1.05][i], [2.2, 1.8, 1.5][i], 12), green); cone.position.set(tx, 1.7 + i * 1.15, tz); cone.castShadow = true; g.add(cone); });
    const colors = [0xff3d4d, 0xffe46a, 0x6fe6ff, 0x8ff0a0, 0xff8ad0];
    for (let i = 0; i < 22; i++) { const a = i * 2.4; const rr = 1.7 - (i % 5) * 0.22; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshStandardMaterial({ color: colors[i % 5], emissive: colors[i % 5], emissiveIntensity: 1.2 })); bulb.position.set(tx + Math.cos(a) * rr, 1.3 + (i % 7) * 0.42, tz + Math.sin(a) * rr); g.add(bulb); }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: 0xffe46a, emissive: 0xffc23a, emissiveIntensity: 1.3, metalness: 0.6 })); star.position.set(tx, 5.35, tz); g.add(star);
    const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe46a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); starGlow.position.set(tx, 5.35, tz); starGlow.scale.setScalar(3.4); g.add(starGlow);
    [[-4.8, 11.6], [2.8, 13.6], [6.8, 13.8]].forEach((p, i) => { const gift = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.62), new THREE.MeshStandardMaterial({ color: [0xc0282e, 0x2a6ac8, 0x2f8a4a][i] })); gift.position.set(p[0], 0.25, p[1]); gift.rotation.y = i * 0.5; gift.castShadow = true; g.add(gift); const rib = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: 0xffe46a })); rib.position.set(p[0], 0.3, p[1]); rib.rotation.y = i * 0.5; g.add(rib); });
    const sx = -4.8, sz = 13.4;
    [[0.62, 0.62], [0.44, 1.42], [0.3, 2.0]].forEach(b => { const sn = new THREE.Mesh(new THREE.SphereGeometry(b[0], 12, 10), new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.9, emissive: 0x8aa0c0, emissiveIntensity: 0.12 })); sn.position.set(sx, b[1], sz); sn.castShadow = true; g.add(sn); });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0xff7a2a })); nose.position.set(sx + 0.28, 2.0, sz + 0.1); nose.rotation.z = -Math.PI / 2; g.add(nose);
    [-1, 1].forEach(s => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshStandardMaterial({ color: 0x1a1a22 })); eye.position.set(sx + 0.24, 2.12, sz + s * 0.11); g.add(eye); });
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x2a2a34 })); hat.position.set(sx, 2.36, sz); g.add(hat); const hc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.32, 12), new THREE.MeshStandardMaterial({ color: 0x2a2a34 })); hc.position.set(sx, 2.54, sz); g.add(hc);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 16), new THREE.MeshStandardMaterial({ color: 0xc0282e })); scarf.rotation.x = Math.PI / 2; scarf.position.set(sx, 1.78, sz); g.add(scarf);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; const rr = 12.5 + (i % 3) * 2.2; const mound = new THREE.Mesh(new THREE.SphereGeometry(1.1 + (i % 2) * 0.6, 10, 6), new THREE.MeshStandardMaterial({ color: 0xf2f8ff, roughness: 0.95 })); mound.scale.y = 0.32; mound.position.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr); mound.receiveShadow = true; g.add(mound); }
    const snowRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.95 })); snowRoof.rotation.y = Math.PI / 4; snowRoof.position.set(0, 6.75, -16.2); g.add(snowRoof);
    CIRCLES.push({ x: tx, z: tz, r: 1.0 }, { x: sx, z: sz, r: 0.55 });
  }
  snowGroundMesh = new THREE.Mesh(new THREE.CircleGeometry(112, 64), new THREE.MeshBasicMaterial({ color: 0xf4f9ff, transparent: true, opacity: 0, depthWrite: false }));
  snowGroundMesh.rotation.x = -Math.PI / 2; snowGroundMesh.position.y = 0.012; snowGroundMesh.renderOrder = 1; snowGroundMesh.visible = false; world.add(snowGroundMesh);
  applySeason(GAME.seasonId || 'spring', true);
}
function applyWeather(w){
  weatherMode = w || 'clear';
  if (weatherMode === 'fog') { scene.fog.near = 26; scene.fog.far = 110; } else { scene.fog.near = 74; scene.fog.far = 250; }
  if (pollen) {
    if (weatherMode === 'snow') { pollen.material.map = seasonTex('snow'); pollen.material.color.setHex(0xffffff); pollen.material.size = 0.42; pollen.material.opacity = 0.95; pollen.material.blending = THREE.NormalBlending; pollen.material.needsUpdate = true; seasonParticle = { type: 'snow', color: 0xffffff, size: 0.42, speed: 1.2, opacity: 0.95 }; }
    else if (weatherMode === 'rain') { pollen.material.map = seasonTex('rain'); pollen.material.color.setHex(0x9fd0ff); pollen.material.size = 0.3; pollen.material.opacity = 0.75; pollen.material.blending = THREE.NormalBlending; pollen.material.needsUpdate = true; seasonParticle = { type: 'rain', color: 0x9fd0ff, size: 0.3, speed: 2.6, opacity: 0.75 }; }
    else if (weatherMode === 'clear') { applySeason(seasonId, true); }
  }
  toast('🌦️ 날씨: ' + ({ clear: '맑음', rain: '비', fog: '안개', snow: '눈' }[weatherMode] || weatherMode));
  return weatherMode;
}
function applySeason(id, silent){
  const def = V6S && V6S.get(id); if (!def) return false;
  seasonId = def.id; seasonDef = def; GAME.seasonId = def.id;
  if (!GAME.pass || GAME.pass.seasonId !== def.id) GAME.pass = { seasonId: def.id, prog: {}, claimed: [] };
  SKY_COL.day.top.set(def.sky.top); SKY_COL.day.mid.set(def.sky.mid); SKY_COL.day.bot.set(def.sky.bot);
  seasonParticle = def.particle;
  if (pollen) {
    const pt = def.particle;
    pollen.material.map = seasonTex(pt.type); pollen.material.needsUpdate = true;
    pollen.material.color.setHex(pt.color); pollen.material.size = pt.size; pollen.material.opacity = pt.opacity;
    pollen.material.blending = (pt.type === 'bubble') ? THREE.AdditiveBlending : THREE.NormalBlending;
  }
  Object.keys(seasonDecor).forEach(k => { seasonDecor[k].visible = (k === def.id) && !inHouse; });
  if (snowGroundMesh) { snowGroundMesh.visible = (def.snowGround || 0) > 0 && !inHouse; snowGroundMesh.material.opacity = def.snowGround || 0; }
  weatherMode = 'clear'; scene.fog.near = 74; scene.fog.far = 250;
  const chip = $('#seasonChip'); if (chip) chip.innerHTML = '<span>' + def.icon + '</span><b>' + def.name + '</b>';
  if (!silent) { banner(def.icon + ' 시즌 전환 — ' + def.name + '!', 'shiny'); Sfx.gem(); toast(def.icon + ' ' + def.name + ' 시즌이 시작됐어요!'); }
  saveGame(); return true;
}
function seasonNext(){ const nx = V6S ? V6S.next(seasonId) : null; if (nx) applySeason(nx.id); }

/* ---- 스토리 ---- */
let storyDecor = null;
const STORY_FOUNTAIN_COL = { x: 0, z: 1.2, r: 1.5 };
function buildStoryDecor(){
  storyDecor = {};
  const mk = (k) => { const g = new THREE.Group(); g.visible = false; world.add(g); storyDecor[k] = g; return g; };
  {
    const g = mk('flowers');
    [[-6.2, 9.0], [6.4, 9.2], [-10.8, 3.2], [10.8, 3.4], [-2.8, 12.8], [2.9, 13.0], [-12.2, 8.6], [12.4, 9.0]].forEach((p, i) => { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshStandardMaterial({ color: [0xffc6d8, 0xffe36a, 0xc9b4ff, 0xff9a7a, 0xffffff][k], emissive: 0x553322, emissiveIntensity: 0.15 })); fl.position.set(p[0] + Math.cos(a) * 0.55, 0.2, p[1] + Math.sin(a) * 0.55); fl.scale.y = 0.55; g.add(fl); } });
    [[-7.8, 7.8], [7.8, 7.8]].forEach(p => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffb8d2, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(p[0], 2.4, p[1]); sp.scale.setScalar(2.6); g.add(sp); });
  }
  {
    const g = mk('fountain'); const fx0 = 0, fz0 = 1.2;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.5, 18), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9 })); basin.position.set(fx0, 0.25, fz0); basin.castShadow = true; g.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 18), new THREE.MeshStandardMaterial({ color: 0x5bc8ff, roughness: 0.2, emissive: 0x1a6a9a, emissiveIntensity: 0.45 })); water.rotation.x = -Math.PI / 2; water.position.set(fx0, 0.51, fz0); g.add(water);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.2, 10), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9 })); col.position.set(fx0, 0.95, fz0); g.add(col);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.24, 0.18, 12), new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9 })); bowl.position.set(fx0, 1.58, fz0); g.add(bowl);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x8fe6ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(fx0, 1.2, fz0); gl.scale.setScalar(2.6); g.add(gl);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.6; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x6b4424 })); pole.position.set(fx0 + Math.cos(a) * 8.0, 1.3, fz0 + Math.sin(a) * 8.0); g.add(pole); const bn = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.06), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xc0282e : 0x2a4fa8, side: THREE.DoubleSide })); bn.position.set(fx0 + Math.cos(a) * 8.0, 2.35, fz0 + Math.sin(a) * 8.0); bn.rotation.y = -a + Math.PI / 2; g.add(bn); }
    [[-8.4, -1.4], [8.4, -1.0]].forEach(p => { const stall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 1.0), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xd9a86e })); stall.position.set(p[0], 0.55, p[1]); stall.castShadow = true; g.add(stall); const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.3), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb347, emissiveIntensity: 0.45 })); top.position.set(p[0], 2.0, p[1]); g.add(top); const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); lg.position.set(p[0], 1.9, p[1]); lg.scale.setScalar(2.4); g.add(lg); });
  }
  {
    const g = mk('gold');
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.85, roughness: 0.25, emissive: 0x6a4200, emissiveIntensity: 0.45 });
    [[-3.6, -13.2], [3.6, -13.2]].forEach(p => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.6, 10), goldMat); c.position.set(p[0], 1.3, p[1]); c.castShadow = true; g.add(c); const orb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), goldMat); orb.position.set(p[0], 2.85, p[1]); g.add(orb); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(p[0], 2.85, p[1]); gl.scale.setScalar(2.4); g.add(gl); });
  }
  {
    const g = mk('lantern'); const lx = 0, lz = 1.2, ly = 3.0;
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.8, roughness: 0.25, emissive: 0xffb020, emissiveIntensity: 0.9 });
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), goldMat); body.position.set(lx, ly, lz); g.add(body);
    const capT = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.42, 6), goldMat); capT.position.set(lx, ly + 0.8, lz); g.add(capT);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 24), goldMat); ring.rotation.x = Math.PI / 2; ring.position.set(lx, ly, lz + 1.1); g.add(ring);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(lx, ly, lz); gl.scale.setScalar(5.0); g.add(gl);
    storyDecor.lanternGlow = gl;
  }
  applyStoryVisuals();
}
function applyStoryVisuals(){
  if (!storyDecor) return;
  const f = (GAME.story && GAME.story.fragments) || 0;
  const fl = (GAME.story && GAME.story.flags) || {};
  if (storyDecor.flowers) storyDecor.flowers.visible = f >= 1 && !inHouse;
  if (storyDecor.fountain) {
    storyDecor.fountain.visible = f >= 2 && !inHouse;
    const idx = CIRCLES.indexOf(STORY_FOUNTAIN_COL);
    if (f >= 2 && idx < 0) CIRCLES.push(STORY_FOUNTAIN_COL);
    if (f < 2 && idx >= 0) CIRCLES.splice(idx, 1);
  }
  if (storyDecor.gold) storyDecor.gold.visible = f >= 3 && !inHouse;
  if (storyDecor.lantern) storyDecor.lantern.visible = !!(fl.lanternRestored || fl.ch5) && !inHouse;
}
function curChapter(){ return (V6ST && V6ST.CHAPTERS[GAME.story.chapter]) || null; }
function stepProgress(ch, i){ return ((GAME.story && GAME.story.prog) || {})[ch.id + ':' + i] || 0; }
function storyEvent(kind, n){
  n = n || 1;
  passEvent(kind, n);
  const ch = curChapter(); if (!ch || !GAME.story) return;
  GAME.story.prog = GAME.story.prog || {};
  let changed = false;
  ch.steps.forEach((st, i) => { if (st.kind !== kind) return; const key = ch.id + ':' + i; const cur0 = GAME.story.prog[key] || 0; const nv = Math.min(st.goal, cur0 + n); if (nv !== cur0) { GAME.story.prog[key] = nv; changed = true; } });
  if (changed) { saveGame(); updateStoryUI(); checkChapterComplete(); }
}
function checkChapterComplete(){ const ch = curChapter(); if (!ch) return; if (ch.steps.every((st, i) => stepProgress(ch, i) >= st.goal)) completeChapter(ch); }
function completeChapter(ch){
  GAME.story.chapter++;
  if (ch.fragment) GAME.story.fragments = Math.min(3, (GAME.story.fragments || 0) + 1);
  if (ch.final) { GAME.story.flags.lanternRestored = true; GAME.story.flags.dragonFriend = true; }
  GAME.story.flags['ch' + ch.id] = true;
  grantChapterGear(ch.id); applyStoryVisuals();
  try { v80ChapterReward(ch); } catch (e) {}
  banner(ch.icon + ' ' + ch.name + ' 완료! ' + ch.clearText, (ch.fragment || ch.final) ? 'shiny' : '');
  toast('📜 ' + ch.name + ' 완료! ' + (ch.fragment ? '등불 조각 ' + GAME.story.fragments + '/3' : ch.final ? '황금 등불 복원!' : ''));
  Sfx.forgeSuccess(); vibrate([18, 40, 22]); addExp(40);
  spawnBeam(player.pos.x, player.pos.z, 0xffe08a, { dur: 2.2, r: 0.6 }); spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.5, r1: 5.2, dur: 0.9, opacity: 0.95 });
  const nx = curChapter(); if (nx && nx.intro) setTimeout(() => { toast(nx.icon + ' ' + nx.name + ' 시작: ' + nx.intro); try { v80ChapterIntro(nx); } catch (e) {} }, 1600);
  updateStoryUI(); updateHUD(); saveGame();
}
function grantChapterGear(id){
  const rewards = { 1: ['rusty_blade', 'sword_1handed', 'adventurer_hat'], 2: ['axe_1handed', 'basic_cape'], 3: ['staff', 'wizard_hat'], 4: ['axe_2handed', 'golden_crown', 'royal_cape'], 5: ['legend_sword'] };
  const got = [];
  (rewards[id] || []).forEach(g => { if (!GAME.owned[g]) { GAME.owned[g] = true; got.push((WEAPON_BY_ID[g] && WEAPON_BY_ID[g].name) || g); } });
  if (got.length) toast('🎁 새 장비 해금: ' + got.join(', '));
}
/* ================================================================
   v8.0 — 챕터 보상 · 3D 초상화 대사 비트 · 지형지물 카메라 팬 · QoL 뱃지
   ================================================================ */
const V80 = { pan: null, fishJump: null, bossCamT: 0, rim: [], shocks: [], fishT: 0 };
function v80ChapterReward(ch){
  const rw = V6ST && V6ST.CHAPTER_REWARDS && V6ST.CHAPTER_REWARDS[ch.id]; if (!rw) return;
  try {
    if (rw.ingredients) Object.keys(rw.ingredients).forEach(k => { GAME.crops[k] = (GAME.crops[k] || 0) + rw.ingredients[k]; });
    if (rw.glow) { GAME.story.flags.weaponGlow = true; try { updateWeaponGlow(); } catch (e) {} }
    if (rw.title) GAME.story.flags['title_' + ch.id] = true;
    if (rw.toast) toast('🎁 ' + ch.name + ' 보상: ' + rw.toast + (rw.title ? ' · 칭호 「' + rw.title + '」' : ''), { pri: 2, dur: 3400 });
  } catch (e) {}
}
function v80PanTo(x, z, dur){
  try {
    const dx = (x == null ? player.pos.x : x) - player.pos.x, dz = (z == null ? player.pos.z : z) - player.pos.z;
    const yaw = Math.atan2(-dx, -dz);
    V80.pan = { t: 0, dur: dur || 2.4, yaw0: cam.yaw, yaw1: yaw, pitch0: cam.pitch, pitch1: Math.max(0.3, Math.min(0.52, cam.pitch + 0.12)), dist0: cam.dist, dist1: Math.min(16.5, cam.dist + 2.6) };
    return true;
  } catch (e) { return false; }
}
function v80UpdatePan(dt){
  try {
    if (V80.bossCamT > 0) V80.bossCamT = Math.max(0, V80.bossCamT - dt);
    const p = V80.pan; if (!p) return;
    p.t += dt; const k = clamp(p.t / p.dur, 0, 1), e = easeIOc(k);
    let dy = p.yaw1 - p.yaw0; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
    cam.yaw = p.yaw0 + dy * e;
    cam.pitch = p.pitch0 + (p.pitch1 - p.pitch0) * Math.sin(k * Math.PI) * 0.85;
    cam.dist = p.dist0 + (p.dist1 - p.dist0) * Math.sin(k * Math.PI);
    if (k >= 1) V80.pan = null;
  } catch (e) {}
}
function v80ChapterIntro(ch){
  if (!ch) return;
  const beats = (V6ST && V6ST.CHAPTER_BEATS && V6ST.CHAPTER_BEATS[ch.id]) || [];
  if (GAME.story.flags['beat' + ch.id]) return;
  GAME.story.flags['beat' + ch.id] = true;
  const tgt = questGuideTarget();
  if (tgt) v80PanTo(tgt.x, tgt.z, 2.6);
  if (!beats.length) return;
  let i = 0;
  const showNext = () => {
    if (i >= beats.length) { closeDialog(); try { showPlayerBubble('출발!!', 1.6); } catch (e) {} return; }
    const b = beats[i]; i++;
    showDialog(b.name, b.icon, b.text, [{ label: i >= beats.length ? '출발!' : '다음 ▶', fn: showNext }, { label: '닫기', ghost: true, fn: () => closeDialog() }]);
    try { Sfx.click(); } catch (e) {}
  };
  setTimeout(showNext, 260);
}
function v80RimFlash(e, dir, crit){
  try {
    if (!e || !e.group) return;
    const dy = 1.05 + (e.height || 1) * 0.35;
    const dx = dir && dir.x ? dir.x : 0, dz = dir && dir.z ? dir.z : 0;
    const tx = (VFX_TEX && (VFX_TEX.flare_01 || VFX_TEX.light_01)) || TEX.spark;
    spawnKenneySprite(tx, e.pos.x - dx * 0.55, dy, e.pos.y - dz * 0.55, crit ? 2.1 : 1.6, 0xffffff, 0.22);
    spawnKenneySprite(VFX_TEX && (VFX_TEX.star_06 || VFX_TEX.star_01), e.pos.x - dx * 0.2, dy + 0.1, e.pos.y - dz * 0.2, crit ? 1.25 : 0.9, 0xffffff, 0.18);
    e.flashT = Math.max(e.flashT || 0, crit ? 0.2 : 0.16);
  } catch (err) {}
}
function v80CanCook(){
  try { const fl = (GAME.story && GAME.story.flags) || {}; return V6L.COOKS.some(c => (!c.need || fl[c.need]) && costAvailable(c.cost)); } catch (e) { return false; }
}
function v80MapReady(){ return (GAME.mapFrags || []).filter(x => x).length >= 4 && !GAME.mapDug; }
function v80UpdateBadges(){
  try {
    const cook = v80CanCook(), mapR = v80MapReady();
    const bd = $('#bagDot'); if (bd) bd.hidden = !cook;
    const md = $('#mapDot'); if (md) md.hidden = !mapR;
    const lt = document.querySelector('.menu-tabs .mtab[data-tab="life"]'); if (lt) { let d = lt.querySelector('.badge-dot'); if (!d) { d = document.createElement('i'); d.className = 'badge-dot'; lt.appendChild(d); } d.hidden = !cook; }
    const ct = document.querySelector('.menu-tabs .mtab[data-tab="codex"]'); if (ct) { let d = ct.querySelector('.badge-dot'); if (!d) { d = document.createElement('i'); d.className = 'badge-dot'; ct.appendChild(d); } d.hidden = !mapR; }
  } catch (e) {}
}
let storyPanelOpen = false, guideOverride = null, guideOverrideT = 0;
function toggleStoryPanel(v){
  storyPanelOpen = v == null ? !storyPanelOpen : !!v;
  const p = $('#storyPanel'), b = $('#storyBtn');
  if (p) { p.classList.toggle('open', storyPanelOpen); p.setAttribute('aria-hidden', storyPanelOpen ? 'false' : 'true'); }
  if (b) { b.classList.toggle('on', storyPanelOpen); b.setAttribute('aria-expanded', storyPanelOpen ? 'true' : 'false'); }
  if (storyPanelOpen) { updateStoryUI(); ensureHistGuard(); } else releaseHistGuard();
}
function questGuideTarget(){
  const ch = curChapter();
  if (ch && GAME.mode !== 'free') {
    const stepi = ch.steps.findIndex((st, i) => stepProgress(ch, i) < st.goal);
    const st = stepi >= 0 ? ch.steps[stepi] : null;
    if (st) {
      const kind = st.kind;
      if (kind === 'dungeonBoss') return { x: 31.0, z: -19.5, label: '고대 던전' };
      if (kind === 'dragon') { const b = WORLD_BOSSES.find(w => w[0] === 'dragon_lord'); return b ? { x: b[1], z: b[2], label: '해골 군주' } : { x: 42, z: -24, label: '해골 군주' }; }
      if (ch.zone && ch.zone !== 'village' && ZONE_BY_ID[ch.zone] && kind !== 'minigame' && kind !== 'craft') { const z = ZONE_BY_ID[ch.zone]; return { x: z.x, z: z.z, label: z.name }; }
      if (kind === 'capture' || kind === 'captureForest' || kind === 'kill' || kind === 'dragon') { const nt = nearestTarget(90); if (nt) return { x: nt.x, z: nt.z, label: (nt.ref && nt.ref.name) || '몬스터' }; const z = ZONE_BY_ID.forest; return { x: z.x, z: z.z, label: z.name }; }
      if (kind === 'thief') return thief.active ? { x: thief.pos.x, z: thief.pos.y, label: '도둑' } : { x: 10.4, z: 1.2, label: '마을 광장' };
      if (kind === 'minigame') return { x: 3.6, z: 7.4, label: '광장 종' };
      if (kind === 'defense') return { x: 3.6, z: 7.4, label: '등불 종' };
      if (kind === 'fish') return { x: -30, z: 31, label: '달빛 연못' };
      if (kind === 'craft') return { x: -9.8, z: -0.6, label: '작업대' };
    }
  }
  const z = ZONE_BY_ID.meadow; return { x: z.x, z: z.z, label: z.name };
}
function startQuestGuide(){
  const g = questGuideTarget(); guideOverride = g; guideOverrideT = 24;
  GUIDE_TARGET = { x: g.x, z: g.z, label: g.label }; GUIDE_T = 32; window.__v80GuideGoalId = (currentGoal() || {}).id || null;
  try { const dx = g.x - player.pos.x, dz = g.z - player.pos.z; cam.yaw = Math.atan2(-dx, -dz); } catch (e) {}
  showPlayerBubble(g.label + ' 쪽!', 1.8); Sfx.gem();
  toast('🦋 빛나비가 ' + g.label + ' 쪽으로 안내해요 (' + Math.round(Math.hypot(g.x - player.pos.x, g.z - player.pos.z)) + 'm)');
}
function updateStoryUI(){
  if (!V6ST) return;
  const ch = curChapter();
  const frag = (GAME.story && GAME.story.fragments) || 0;
  const mode = GAME.mode === 'free' ? 'free' : 'story';
  const chipTitle = $('#questTitle'), chipText = $('#questText'), dot = $('#storyDot');
  const panel = $('#storyPanel');
  let headTitle = '완결', headEm = '조각 ' + frag + '/3', stepLines = '', progPct = 100, curText = '자유 사냥', curGoal = '';
  if (ch) {
    headTitle = ch.name; curText = ch.name.replace(/^.*·\s*/, '');
    const step = ch.steps.find((st, i) => stepProgress(ch, i) < st.goal) || ch.steps[ch.steps.length - 1];
    const si = ch.steps.indexOf(step); const pg = Math.min(step.goal, stepProgress(ch, si));
    curGoal = pg + '/' + step.goal;
    progPct = Math.round(pg / step.goal * 100);
    stepLines = ch.steps.map((st, i) => { const p = Math.min(st.goal, stepProgress(ch, i)); const done = p >= st.goal; return '<div class="sp-step' + (done ? ' done' : '') + '"><i></i><span>' + st.text + '</span><small>' + p + '/' + st.goal + '</small></div>'; }).join('');
    if (chipTitle) chipTitle.textContent = ch.name.split('·')[0].trim();
    if (chipText) chipText.textContent = (mode === 'free' ? '자유 모드' : step.text) + ' ' + curGoal;
  } else {
    if (chipTitle) chipTitle.textContent = '완결';
    if (chipText) chipText.textContent = '등불 복원 · 자유 모험';
    stepLines = '<div class="sp-step done"><i></i><span>잃어버린 등불의 마을 — 완결</span><small></small></div>';
  }
  if (dot) dot.style.display = (mode === 'story' && ch) ? '' : 'none';
  if (panel) {
    panel.innerHTML = '<div class="sp-head"><b>' + (mode === 'free' ? '자유 모드' : headTitle) + '</b><em>등불 조각 ' + frag + '/3</em></div>' +
      '<div class="sp-steps">' + stepLines + '</div>' +
      '<div class="sp-bar"><i style="width:' + (mode === 'free' ? 100 : progPct) + '%"></i></div>' +
      '<div class="sp-foot"><button type="button" id="modeChip" class="mode-chip ' + mode + '">' + (mode === 'free' ? '자유 모드' : '스토리 모드') + ' ⇄</button><button type="button" id="spGuide" class="sp-guide">🦋 길 따라가기</button></div>';
  }
}
function openWorldMap(){
  const wm = $('#worldMap'); if (!wm) return;
  closeMenu(); closeShop(); toggleStoryPanel(false); ChatUI.setOpen(false);
  try { v78RenderComicMap(); renderWorldMapList(); } catch (e) {}
  wm.classList.add('open'); wm.setAttribute('aria-hidden', 'false'); ensureHistGuard(); try { v79UpdateRailBadges(); v79SyncModal(); } catch (e) {}
}
function closeWorldMap(){ const wm = $('#worldMap'); if (!wm) return; wm.classList.remove('open'); wm.setAttribute('aria-hidden', 'true'); try { v79SyncModal(); } catch (e) {} releaseHistGuard(); }
function renderWorldMapList(){
  const list = $('#wmList'); if (!list) return;
  let here = 'village', best = 1e9;
  ZONES.forEach(z => { const d = Math.hypot(player.pos.x - z.x, player.pos.z - z.z); if (d < best) { best = d; here = z.id; } });
  list.innerHTML = '';
  ZONES.forEach(z => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wm-zone' + (z.id === here ? ' here' : ''); b.dataset.zone = z.id;
    const d = Math.round(Math.hypot(player.pos.x - z.x, player.pos.z - z.z));
    b.innerHTML = '<b>' + z.name + '</b><small>' + (z.id === here ? '현재 위치' : d + 'm · 빠른 이동') + '</small>';
    b.addEventListener('click', () => { Sfx.unlock(); Sfx.click(); closeWorldMap(); fastTravel(z.id); });
    list.appendChild(b);
  });
  try { v78RenderComicMap(); } catch (e) {}
}
function drawWorldMap(){ return; // v7.8: 만화 지도(v7.8RenderComicMap)로 대체
  const cv = document.getElementById('wmCanvas'); if (!cv) return;
  const x = cv.getContext('2d'), W = cv.width, H = cv.height;
  const sx = 6.6, sz = 6.8, ox = W / 2, oz = H / 2 + 8;
  const px = (wx) => ox + wx * sx, pz = (wz) => oz + wz * sz;
  x.clearRect(0, 0, W, H);
  const bg = x.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7);
  bg.addColorStop(0, '#22344a'); bg.addColorStop(1, '#0c1320');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  // grid
  x.strokeStyle = 'rgba(244,227,188,.06)'; x.lineWidth = 1;
  for (let i = 0; i <= 8; i++) { const g = i / 8 * W; x.beginPath(); x.moveTo(g, 0); x.lineTo(g, H); x.stroke(); x.beginPath(); x.moveTo(0, g); x.lineTo(W, g); x.stroke(); }
  // roads from village to each zone
  ZONES.forEach(z => { if (z.id === 'village') return; x.strokeStyle = 'rgba(226,206,166,.35)'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(px(0), pz(0)); x.lineTo(px(z.x), pz(z.z)); x.stroke(); x.strokeStyle = 'rgba(244,227,188,.55)'; x.lineWidth = 2; x.setLineDash([6, 8]); x.beginPath(); x.moveTo(px(0), pz(0)); x.lineTo(px(z.x), pz(z.z)); x.stroke(); x.setLineDash([]); });
  // zones
  ZONES.forEach(z => {
    const cx = px(z.x), cz = pz(z.z), r = z.r * sx;
    const g = x.createRadialGradient(cx, cz, 4, cx, cz, r);
    g.addColorStop(0, z.color); g.addColorStop(1, 'rgba(12,19,32,.25)');
    x.globalAlpha = 0.78; x.fillStyle = g; x.beginPath(); x.arc(cx, cz, r, 0, TAU); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = z.id === 'village' ? 'rgba(255,222,150,.9)' : 'rgba(244,227,188,.5)'; x.lineWidth = z.id === 'village' ? 3 : 1.6;
    x.beginPath(); x.arc(cx, cz, r, 0, TAU); x.stroke();
    x.fillStyle = '#fff6e2'; x.font = '600 20px Pretendard, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 8; x.fillText(z.name, cx, cz - r + 22); x.shadowBlur = 0;
  });
  // pond
  x.fillStyle = 'rgba(80,160,225,.85)'; x.beginPath(); x.arc(px(-36), pz(32), 9.2 * sx, 0, TAU); x.fill();
  // landmarks in village
  const dot = (wx, wz, col, r) => { x.fillStyle = col; x.beginPath(); x.arc(px(wx), pz(wz), r || 7, 0, TAU); x.fill(); x.strokeStyle = 'rgba(12,17,27,.9)'; x.lineWidth = 2; x.stroke(); };
  dot(0, -16.2, '#ffd45e', 8); dot(10.4, 1.2, '#8fd0ff', 8); dot(3.6, 7.4, '#ffb347', 7); dot(-5.2, -8.2, '#7fe08a', 7);
  EGG_NESTS.forEach(n => { if (n.egg) dot(n.x, n.z, '#ffe08a', 6); });
  WORLD_BOSSES.forEach(b => { dot(b[1], b[2], '#ff5a4a', 6); });
  // player arrow
  const ax = px(player.pos.x), az = pz(player.pos.z), a = player.facing;
  x.save(); x.translate(ax, az); x.rotate(Math.PI - a);
  x.fillStyle = '#ffffff'; x.strokeStyle = '#16202f'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(0, -16); x.lineTo(11, 12); x.lineTo(0, 6); x.lineTo(-11, 12); x.closePath(); x.fill(); x.stroke();
  x.restore();
  x.fillStyle = 'rgba(246,236,214,.75)'; x.font = '600 16px Pretendard, sans-serif'; x.textAlign = 'right'; x.fillText('N ↑  보물 쿡! 월드', W - 18, 28);
}
function dragonReveal(){
  const R = V6ST.DRAGON_REVEAL;
  showDialog(R.name, '🐉', R.text, [
    { label: '🤝 화해하고 친구 되기!', fn: () => { befriendDragon(); closeDialog(); } },
    { label: '나중에', ghost: true, fn: closeDialog }
  ]);
  Sfx.horn();
}
function befriendDragon(){
  if (GAME.captured.some(c => c.key === 'dragon' && c.giant)) return false;
  GAME.story.flags.dragonFriend = true;
  const entry = { id: GAME.nextId++, key: 'dragon', shiny: false, elem: 'fire', name: '수호 화염 드래곤', lvl: 1, giant: true, guardian: true };
  GAME.captured.push(entry);
  GAME.party = [entry.id].concat((GAME.party || []).filter(x => x !== entry.id)).slice(0, 3);
  refreshPets();
  banner(V6ST.DRAGON_REVEAL.relax, 'shiny'); Sfx.forgeSuccess(); vibrate([24, 50, 30]);
  spawnBeam(player.pos.x + 3, player.pos.z, 0xff7a2e, { dur: 2.4, r: 0.8 }); spawnRing(player.pos.x + 3, player.pos.z, { color: 0xff7a2e, r0: 0.6, r1: 6.5, dur: 0.9, opacity: 0.95 });
  toast('🐉 수호 화염 드래곤이 용사단 파티에 합류! [타기]로 탑승할 수 있어요!');
  storyEvent('dragon', 1); updateHUD(); saveGame(); return true;
}

/* ---- 희귀 알 ---- */
function eggRarityRoll(){ const r = Math.random(); let acc = 0; for (const e of V6ST.EGGS) { acc += e.chance; if (r <= acc) return e.id; } return 'normal'; }
function grantEgg(rarity, silent){
  if (!GAME.eggs) GAME.eggs = [];
  const e = { id: GAME.nextId++, rarity: rarity || eggRarityRoll() };
  GAME.eggs.push(e);
  if (!silent) { const info = V6ST.EGGS.find(x => x.id === e.rarity) || V6ST.EGGS[0]; toast('🥚 ' + info.name + ' 획득! (펫 탭에서 부화)'); }
  return e;
}
function hatchEgg(index){
  if (!GAME.eggs || !GAME.eggs[index]) return false;
  const egg = GAME.eggs[index];
  const info = V6ST.EGGS.find(x => x.id === egg.rarity) || V6ST.EGGS[0];
  GAME.eggs.splice(index, 1);
  const minR = { normal: 'common', high: 'uncommon', rare: 'rare', legend: 'legendary', mythic: 'mythic' }[egg.rarity] || 'common';
  const key = rollCubePet({ minRarity: minR });
  const entry = makeCubeEntry(key);
  GAME.captured.push(entry);
  if ((GAME.party || []).length < 3 && GAME.party.indexOf(entry.id) < 0) GAME.party.push(entry.id);
  refreshPets(); updateHUD(); saveGame();
  banner('🥚✨ ' + info.name + ' 부화! 큐브 펫 「' + entry.name + '」 [' + PET_RARITY[entry.rarity].ko + ']', 'shiny');
  Sfx.eggPop(); vibrate([18, 40, 26, 40]);
  spawnBeam(player.pos.x, player.pos.z, shiny ? 0xffd45e : 0xc08cff, { dur: 2.4, r: 0.6 });
  spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 4.2, dur: 0.8, opacity: 0.95 });
  spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe08a, { count: 36, speed: 5.4, up: 3.0 });
  if (Net && Net.broadcastNotice) Net.broadcastNotice('🥚✨ ' + (GAME.name || '용사') + '님이 ' + info.name + '에서 ' + entry.name + '을(를) 부화했습니다!');
  addExp(10); return entry;
}

/* ---- 월드 이벤트 · 이스터에그 ---- */
let worldEvent = null, worldEventT = 58, eventThiefLeft = 0, rockDoor = null, rockDoorT = 0;
function triggerWorldEvent(id){
  const def = V6ST.EVENTS.find(e => e.id === id); if (!def) return false;
  banner(def.text, id === 'thiefSwarm' ? 'danger' : 'shiny'); Sfx.horn();
  if (id === 'rainbow') { GAME.buffs.rainbowT = 30; document.body.classList.add('rainbow'); updateHUD(); }
  else if (id === 'thiefSwarm') { eventThiefLeft = 2; if (!thief.active) spawnThief(); }
  else if (id === 'meteor') {
    cleanupWorldEvent();
    const a = rand(0, TAU), r = rand(14, 24); const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const g = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: 0xffd45e, emissive: 0xffa020, emissiveIntensity: 1.0, metalness: 0.7, roughness: 0.3 })); rock.position.y = 1.4; rock.castShadow = true; g.add(rock);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 1.4; gl.scale.setScalar(3.2); g.add(gl);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 28), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
    g.position.set(x, 0, z); world.add(g);
    spawnBeam(x, z, 0xffd45e, { dur: 3.0, r: 0.7 });
    worldEvent = { id: 'meteor', x, z, group: g, t: 35, rock };
    toast('🌠 황금 별똥별 위치 — 미니맵의 🌠를 찾아가세요!');
  }
  saveGame(); return true;
}
function cleanupWorldEvent(){ if (worldEvent && worldEvent.group) world.remove(worldEvent.group); worldEvent = null; }
function updateWorldEvent(dt, t){
  worldEventT -= dt;
  if (worldEventT <= 0 && !worldEvent && !inHouse && !defense.active && !MG.active && GAME.started) { worldEventT = 75 + Math.random() * 40; triggerWorldEvent(pick(['meteor', 'thiefSwarm', 'rainbow'])); }
  if (worldEvent && worldEvent.id === 'meteor') {
    worldEvent.t -= dt;
    const g = worldEvent.group; g.rotation.y = t * 1.6; worldEvent.rock.position.y = 1.4 + Math.sin(t * 3) * 0.16;
    if (distToPlayer(worldEvent.x, worldEvent.z) < 2.0) {
      const gold = GAME.buffs.goldT > 0 ? 1.3 : 1;
      const coins = Math.round(rand(120, 240) * gold);
      GAME.coins += coins; GAME.stones += 1 + (Math.random() < 0.4 ? 1 : 0); GAME.orbs += 1;
      banner('🌠 황금 별똥별 획득! +' + coins + '🪙 +강화석 +구슬', 'shiny'); Sfx.forgeSuccess(); vibrate([16, 30, 20]);
      spawnBurst(worldEvent.x, 1.4, worldEvent.z, 0xffd45e, { count: 34, speed: 5.2, up: 2.8 }); spawnRing(worldEvent.x, worldEvent.z, { color: 0xffd45e, r0: 0.5, r1: 4.4, dur: 0.7, opacity: 0.95 });
      cleanupWorldEvent(); updateHUD(); saveGame();
    } else if (worldEvent.t <= 0) cleanupWorldEvent();
  }
  if (GAME.buffs.rainbowT > 0) { GAME.buffs.rainbowT -= dt; if (GAME.buffs.rainbowT <= 0) document.body.classList.remove('rainbow'); }
  if (rockDoorT > 0) rockDoorT -= dt;
}
function buildExtraEggs(){
  rockDoor = new THREE.Group(); rockDoor.position.set(-14.6, 0, 20.6);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 0.7), new THREE.MeshStandardMaterial({ map: TEX.stone, color: 0x9a9488, roughness: 0.95 })); slab.position.y = 1.5; slab.castShadow = true; rockDoor.add(slab);
  const rune = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 20), new THREE.MeshStandardMaterial({ color: 0x6fe6ff, emissive: 0x3ab8e8, emissiveIntensity: 0.9 })); rune.position.set(0, 1.7, 0.4); rockDoor.add(rune);
  world.add(rockDoor); CIRCLES.push({ x: -14.6, z: 20.6, r: 1.2 });
}
function openSecretDoor(){
  if (rockDoorT > 0) { toast('바위문은 아직 닫혀 있다… (다음 밤에 다시)'); return false; }
  if (nightAmount() < 0.5) { toast('바위문은 밤에만 열린다…'); return false; }
  rockDoorT = 120;
  const coins = Math.round(rand(80, 140)); GAME.coins += coins; GAME.stones += 2; GAME.orbs += 2; addExp(20);
  banner('🪨 밤의 비밀 바위문이 열렸다! +' + coins + '🪙 +강화석 2 +구슬 2', 'shiny'); Sfx.forgeSuccess();
  spawnRing(-14.6, 20.6, { color: 0x6fe6ff, r0: 0.5, r1: 4.2, dur: 0.8, opacity: 0.95 }); spawnBurst(-14.6, 1.4, 20.6, 0x6fe6ff, { count: 26, speed: 4.4, up: 2.6 });
  updateHUD(); saveGame(); return true;
}
function wellWish(){
  const today = GAME.dayKey || '';
  if (GAME.buffs.wishDay === today) { toast('오늘은 이미 소원을 빌었어요! 내일 정오에 또 오세요'); return false; }
  if (GAME.coins < 10) { toast('코인이 10개 이상 필요해요'); return false; }
  GAME.coins -= 10; GAME.buffs.wishDay = today; GAME.buffs.blessT = 120; GAME.buffs.critT = Math.max(GAME.buffs.critT || 0, 120);
  banner('🪙 정오의 우물 소원 성공! 2분간 행운 버프 (공격·치명타 UP)', 'shiny'); Sfx.coin(); Sfx.water();
  spawnRing(-4.6, -6.4, { color: 0x8fe6ff, r0: 0.4, r1: 2.6, dur: 0.6, opacity: 0.9 }); spawnBurst(-4.6, 1.2, -6.4, 0xffe08a, { count: 20, speed: 3.2, up: 2.6 });
  updateHUD(); saveGame(); return true;
}
function isNoon(){ return dayCycle.t >= 0.17 && dayCycle.t <= 0.34; }

/* ---- 시즌 패스 ---- */
function passEvent(kind, n){
  if (!GAME.pass || !V6S) return;
  const def = V6S.get(GAME.pass.seasonId || GAME.seasonId) || V6S.list()[0];
  GAME.pass.prog = GAME.pass.prog || {};
  let changed = false;
  def.pass.forEach(m => { if (m.kind !== kind) return; const cur0 = GAME.pass.prog[m.id] || 0; const nv = Math.min(m.goal, cur0 + (n || 1)); if (nv !== cur0) { GAME.pass.prog[m.id] = nv; changed = true; } });
  if (changed) saveGame();
}
function claimPassMission(id){
  if (!GAME.pass || !V6S) return false;
  const def = V6S.get(GAME.pass.seasonId || GAME.seasonId) || V6S.list()[0];
  const m = def.pass.find(x => x.id === id); if (!m) return false;
  if ((GAME.pass.prog[id] || 0) < m.goal) { toast('미션을 아직 완료하지 못했어요'); return false; }
  if ((GAME.pass.claimed || []).indexOf(id) >= 0) { toast('이미 보상을 받았어요'); return false; }
  GAME.pass.claimed = GAME.pass.claimed || []; GAME.pass.claimed.push(id);
  for (const k in m.reward) { if (k === 'coins') GAME.coins += m.reward.coins; else if (k === 'stones') GAME.stones += m.reward.stones; else if (k === 'orbs') GAME.orbs += m.reward.orbs; else if (k === 'berries') GAME.berries += m.reward.berries; }
  toast('🎫 시즌 패스 보상 수령: ' + m.label + '!'); Sfx.gem(); updateHUD(); saveGame(); return true;
}

/* ================================================================
   v6 LOOT DROP — 등급별 빛기둥 + 바운스 구슬 + 자동 흡수/마그넷
   ================================================================ */
const LOOT_RARITY = [
  { id: 'common', name: '일반', color: 0xfff4dc, hex: '#fff4dc', weightNormal: 60, weightShiny: 24, weightBoss: 0, desc: '코인 · 몬스터 전리품' },
  { id: 'uncommon', name: '고급', color: 0x4be08a, hex: '#4be08a', weightNormal: 27, weightShiny: 30, weightBoss: 14, desc: '열매 · 씨앗 · 물약 · 구슬' },
  { id: 'rare', name: '희귀', color: 0x4fc8ff, hex: '#4fc8ff', weightNormal: 10.5, weightShiny: 28, weightBoss: 42, desc: '장비 · 주문서 · 희귀 알' },
  { id: 'legend', name: '전설', color: 0xffc83a, hex: '#ffc83a', weightNormal: 2.2, weightShiny: 14, weightBoss: 32, desc: '전설 장비 · 축복 주문서 · 전설 알' },
  { id: 'mythic', name: '신화', color: 0xb06aff, hex: '#b06aff', weightNormal: 0.3, weightShiny: 4, weightBoss: 12, desc: '신화 알 · 신화 장비' }
];
const lootDrops = [];
let lootSeq = 1;
function spawnLootDrop(x, z, rarity, payload, opt){
  opt = opt || {};
  const def = LOOT_RARITY.find(r => r.id === rarity) || LOOT_RARITY[0];
  const g = new THREE.Group();
  const isEgg = payload && payload.kind === 'egg';
  const orb = new THREE.Mesh(isEgg ? new THREE.SphereGeometry(0.26, 12, 10) : new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: def.color, emissive: def.color, emissiveIntensity: 0.95, metalness: 0.5, roughness: 0.3 }));
  orb.scale.y = isEgg ? 1.25 : 1; orb.position.y = 0.45; orb.castShadow = true; g.add(orb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: def.color, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.5; glow.scale.setScalar(1.35); g.add(glow);
  const beamH = (rarity === 'legend' || rarity === 'mythic') ? 9.5 : 5.5;
  const beamOp = rarity === 'mythic' ? 0.82 : rarity === 'legend' ? 0.7 : rarity === 'rare' ? 0.55 : rarity === 'uncommon' ? 0.42 : 0.3;
  const beamMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: beamOp, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(rarity === 'mythic' ? 0.2 : 0.11, rarity === 'legend' || rarity === 'mythic' ? 0.2 : 0.15, beamH, 10, 1, true), beamMat); beam.position.y = beamH / 2; g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.46, 24), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  g.position.set(x, 0, z); scene.add(g);
  const ang = rand(0, TAU); const sp = rand(1.8, 3.4);
  const item = { id: lootSeq++, rarity, payload, group: g, orb, glow, beam, ring, beamOp, x, z, y: 0, vx: Math.cos(ang) * sp, vz: Math.sin(ang) * sp, vy: rand(3.6, 5.4), t: 0, life: 28, dead: false };
  lootDrops.push(item); return item;
}
function updateLootDrops(dt, t){
  for (let i = lootDrops.length - 1; i >= 0; i--) {
    const L = lootDrops[i]; if (L.dead) { scene.remove(L.group); lootDrops.splice(i, 1); continue; }
    L.t += dt; L.life -= dt;
    L.vy -= 15 * dt; L.y += L.vy * dt;
    const _lg = inHouse ? 0 : groundY(L.x, L.z);
    if (L.y < _lg) { L.y = _lg; L.vy = Math.abs(L.vy) * 0.42; if (L.vy < 0.7) L.vy = 0; }
    L.x += L.vx * dt; L.z += L.vz * dt; L.vx *= Math.exp(-4.2 * dt); L.vz *= Math.exp(-4.2 * dt);
    const dx = player.pos.x - L.x, dz = player.pos.z - L.z, d = Math.hypot(dx, dz);
    if (d < 3.8) { L.vx += dx / (d || 1) * 30 * dt; L.vz += dz / (d || 1) * 30 * dt; }
    if (GAME.settings && GAME.settings.autoLoot && d < 60) { const _p = (d < 3.8 ? 70 : 110) * dt; L.vx += dx / (d || 1) * _p; L.vz += dz / (d || 1) * _p; if (d < 1.5 && !inHouse) { collectLoot(L); continue; } }
    if (d < (GAME.settings && GAME.settings.autoLoot ? 1.5 : 0.78) && !inHouse) { collectLoot(L); continue; }
    L.group.position.set(L.x, L.y, L.z);
    L.orb.rotation.y = t * 3; L.orb.position.y = 0.45 + Math.sin(t * 4 + L.id) * 0.08;
    L.beam.material.opacity = L.beamOp * (0.78 + 0.22 * Math.sin(t * 6 + L.id));
    L.glow.scale.setScalar(1.25 + 0.25 * Math.sin(t * 5 + L.id));
    if (L.life <= 0) L.dead = true;
  }
}
function rollLootRarity(kind){
  const weights = LOOT_RARITY.map(r => kind === 'boss' ? r.weightBoss : kind === 'shiny' ? r.weightShiny : r.weightNormal);
  const total = weights.reduce((a, b) => a + b, 0); let r = Math.random() * total;
  for (let i = 0; i < LOOT_RARITY.length; i++) { r -= weights[i]; if (r <= 0) return LOOT_RARITY[i].id; }
  return 'common';
}
function makeLootPayload(rarity, e){
  const gold = (GAME.buffs && GAME.buffs.goldT > 0) ? 1.3 : 1; const r = Math.random();
  if (rarity === 'common') {
    if (r < 0.55) { const amt = Math.round(rand(8, 18) * gold); return { kind: 'coins', amt, label: '+' + amt + '🪙' }; }
    const lk = (e && e.mon && e.mon.loot) || 'jelly';
    return { kind: 'loot', item: lk, amt: 1, label: (V6L.ITEM_NAME[lk] || '전리품') + ' ×1' };
  }
  if (rarity === 'uncommon') {
    if (r < 0.32) return { kind: 'berries', amt: 2, label: '🍓 숲 열매 +2' };
    if (r < 0.56) return { kind: 'seed', item: pick(['carrot', 'strawberry', 'goldenPumpkin', 'moonflower']), amt: 1, label: '🌱 씨앗' };
    if (r < 0.78) return { kind: 'item', item: 'potion', amt: 1, label: '🧪 회복 물약' };
    if (r < 0.92) return { kind: 'orbs', amt: 2, label: '🔮 구슬 +2' };
    return { kind: 'snack', amt: 1, label: '🍓 달콤 간식' };
  }
  if (rarity === 'rare') {
    if (r < 0.3) return { kind: 'egg', rarity: 'rare', label: '🥚 희귀 알!' };
    if (r < 0.52) return { kind: 'scroll', item: 'normal', amt: 2, label: '📜 일반 강화 주문서 ×2' };
    if (r < 0.72) return { kind: 'gear', item: pick(['wood_shield', 'steel_shield', 'adventurer_hat', 'star_cape', 'wizard_hat']), label: '🛡️ 희귀 장비' };
    if (r < 0.9) return { kind: 'stones', amt: 2, label: '💎 강화석 +2' };
    return { kind: 'orbItem', amt: 1, label: '💠 고급 구슬' };
  }
  if (rarity === 'legend') {
    if (r < 0.3) return { kind: 'egg', rarity: 'legend', label: '🌟 전설 알!!' };
    if (r < 0.55) return { kind: 'scroll', item: 'bless', amt: 2, label: '✨ 축복 강화 주문서 ×2' };
    if (r < 0.72) return { kind: 'scroll', item: 'protect', amt: 1, label: '🧿 보호 부적' };
    if (r < 0.9) return { kind: 'gear', item: pick(['golden_crown', 'royal_cape', 'legend_sword', 'axe_2handed']), label: '⚔️ 전설 장비!' };
    return { kind: 'stones', amt: 4, label: '💎 강화석 +4' };
  }
  if (r < 0.5) return { kind: 'egg', rarity: 'mythic', label: '👑 신화 알!!!' };
  if (r < 0.78) return { kind: 'scroll', item: 'bless', amt: 3, label: '✨ 축복 주문서 ×3' };
  const amt = Math.round(600 * gold);
  return { kind: 'coins', amt, label: '👑 신화 보물 +' + amt + '🪙' };
}
function collectLoot(L){
  L.dead = true;
  const p = L.payload, def = LOOT_RARITY.find(r => r.id === L.rarity) || LOOT_RARITY[0];
  if (p.kind === 'coins') GAME.coins += p.amt;
  else if (p.kind === 'loot') GAME.loot[p.item] = (GAME.loot[p.item] || 0) + p.amt;
  else if (p.kind === 'berries') GAME.berries += p.amt;
  else if (p.kind === 'seed') GAME.seeds[p.item] = (GAME.seeds[p.item] || 0) + p.amt;
  else if (p.kind === 'orbs') GAME.orbs += p.amt;
  else if (p.kind === 'stones') GAME.stones += p.amt;
  else if (p.kind === 'orbItem') GAME.items.greatOrb += p.amt;
  else if (p.kind === 'snack') GAME.items.snack += p.amt;
  else if (p.kind === 'item') GAME.items[p.item] = (GAME.items[p.item] || 0) + p.amt;
  else if (p.kind === 'scroll') GAME.scrolls[p.item] = (GAME.scrolls[p.item] || 0) + p.amt;
  else if (p.kind === 'gear') GAME.owned[p.item] = true;
  else if (p.kind === 'egg') grantEgg(p.rarity, true);
  const gx = L.x, gz = L.z;
  spawnBurst(gx, 0.8, gz, def.color, { count: L.rarity === 'common' ? 8 : 20, speed: 3.4, up: 2.4, dur: 0.5, size: 0.22 });
  spawnRing(gx, gz, { color: def.color, r0: 0.25, r1: L.rarity === 'common' ? 1.1 : 1.9, dur: 0.35, opacity: 0.9, y: 0.07 });
  toast('✨ [' + def.name + '] ' + p.label);
  if (L.rarity === 'legend') { Sfx.forgeSuccess(); banner('🌟 전설 아이템 획득! ' + p.label, 'shiny'); vibrate([16, 30, 20]); }
  else if (L.rarity === 'mythic') { Sfx.ult(); banner('👑 신화 아이템 획득!! ' + p.label, 'shiny'); vibrate([20, 40, 30, 40]); if (Net && Net.broadcastNotice) Net.broadcastNotice('👑 ' + (GAME.name || '용사') + '님이 신화 아이템을 획득했습니다: ' + p.label); }
  else if (L.rarity === 'rare') Sfx.gem();
  else Sfx.coin();
  updateHUD(); saveGame();
}
function dropLootForEnemy(e){
  // v7.8 드롭 정리 — 일반 해골 1~2개(코인+가끔 재료), 보스는 의미 있는 3~4개만 (바닥 도배 0)
  const kind = e.boss ? 'boss' : e.shiny ? 'shiny' : 'normal';
  if (e.boss) {
    const cnt = 3 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < cnt; i++) {
      const a = i / cnt * TAU + 0.4, r = 1.15;
      const fx = e.pos.x + Math.cos(a) * r, fz = e.pos.y + Math.sin(a) * r;
      if (i === 0) { const rr = Math.random() < 0.45 ? 'legend' : 'rare'; spawnLootDrop(fx, fz, rr, makeLootPayload(rr, e)); }
      else if (i === 1) spawnLootDrop(fx, fz, 'rare', { kind: 'egg', rarity: 'rare', label: '🥚 희귀 알!' });
      else if (i === 2) spawnLootDrop(fx, fz, 'uncommon', { kind: 'stones', amt: 3, label: '💎 강화석 +3' });
      else spawnLootDrop(fx, fz, 'legend', { kind: 'scroll', item: Math.random() < 0.5 ? 'bless' : 'curse', amt: 1, label: '📜 보스 전용 주문서' });
    }
    return;
  }
  const n = kind === 'shiny' ? 2 : (Math.random() < 0.62 ? 2 : 1);
  for (let i = 0; i < n; i++) {
    const rarity = i === 0 ? 'common' : rollLootRarity(kind);
    spawnLootDrop(e.pos.x + rand(-0.32, 0.32), e.pos.y + rand(-0.32, 0.32), rarity, makeLootPayload(rarity, e));
  }
}
function spawnBoss(key, x, z, opts){
  const bmon = MON[key] || {};
  const e = spawnEnemy(key, x, z, Object.assign({ boss: true, level: bmon.lvl || 3 }, opts || {}));
  if (e) { e.boss = true; e.respawnT = 0; e.barEl.classList.add('boss'); e.updateBar(); }
  return e;
}
function updateBossBar(){
  const bar = $('#bossBar'); if (!bar) return;
  let best = null, bd = 42;
  getEnemyList().forEach(e => { if (!e.boss || e.state === 'dead' || e.state === 'captured' || e.mirror) return; const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z); if (d < bd) { bd = d; best = e; } });
  if (best && !inHouse) {
    bar.classList.add('show');
    const hudEl = $('#hud'); if (hudEl) hudEl.classList.add('boss-on');
    bar.classList.toggle('p2', !!best.phase2);
    const nm = bar.querySelector('.bb-name'); if (nm) nm.textContent = ((best.mon && best.mon.name) || best.name || '보스') + ' · Lv.' + (best.level || 1);
    const fl = bar.querySelector('.bb-fill'); if (fl) fl.style.width = clamp(best.hp / best.maxHp * 100, 0, 100) + '%';
    const sub = bar.querySelector('.bb-sub'); if (sub) sub.textContent = 'HP ' + Math.ceil(best.hp) + ' / ' + best.maxHp + (best.state === 'stunned' ? (best.phase2 ? ' · 포획 찬스!' : ' · 2페이즈부터 포획') : '');
    const pip2 = bar.querySelectorAll('.bb-phase i')[1]; if (pip2) pip2.classList.toggle('on', !!best.phase2);
    const pip1 = bar.querySelectorAll('.bb-phase i')[0]; if (pip1) pip1.classList.add('on');
  } else { bar.classList.remove('show'); const hudEl = $('#hud'); if (hudEl) hudEl.classList.remove('boss-on'); }
}

/* ================================================================
   v6 ADMIN MODE
   ================================================================ */
function adminEnsure(){ if (!GAME.admin) GAME.admin = { active: false, invincible: false, fly: false, speed: 1, unlocked: false }; return GAME.admin; }
function enterAdminMode(){
  const a = adminEnsure();
  a.active = true; a.unlocked = true; a.invincible = true; a.fly = false;
  closeMenu(); closeShop(); closeDialog();
  applyHeroLook();
  if (window.V6Admin && window.V6Admin.open) window.V6Admin.open();
  banner('🛡️ 관리자 모드 ON — 황금 왕관 · 왕실 망토 장착!', 'shiny');
  Sfx.forgeSuccess(); vibrate([16, 30, 16]);
  updateHUD(); saveGame();
}
function exitAdminMode(){
  const a = adminEnsure();
  a.active = false; a.invincible = false; a.fly = false; a.speed = 1;
  player.y = 0; player.vy = 0;
  applyHeroLook();
  if (window.V6Admin && window.V6Admin.close) window.V6Admin.close();
  toast('관리자 모드 종료'); updateHUD(); saveGame();
}
function adminGrant(type, amt){
  amt = Math.max(1, amt || 1);
  switch (type) {
    case 'coins': GAME.coins += 1000 * amt; break;
    case 'orbs': GAME.orbs += 10 * amt; break;
    case 'stones': GAME.stones += 10 * amt; break;
    case 'berries': GAME.berries += 10 * amt; break;
    case 'potion': GAME.items.potion += 5 * amt; break;
    case 'greatOrb': GAME.items.greatOrb += 5 * amt; break;
    case 'snack': GAME.items.snack += 5 * amt; break;
    case 'petSnack': GAME.items.petSnack += 5 * amt; break;
    case 'charm': GAME.items.charm += 3 * amt; break;
    case 'scrollNormal': GAME.scrolls.normal += 5 * amt; break;
    case 'scrollBless': GAME.scrolls.bless += 3 * amt; break;
    case 'scrollCurse': GAME.scrolls.curse += 3 * amt; break;
    case 'scrollProtect': GAME.scrolls.protect += 3 * amt; break;
    default: toast('알 수 없는 지급: ' + type); return false;
  }
  toast('🛡️ 지급 완료: ' + type); Sfx.coin(); updateHUD(); if ($('#menuDrawer').classList.contains('open')) renderMenu(); saveGame(); return true;
}
function adminGiveEgg(rarity){
  const e = grantEgg(rarity, true);
  const info = V6ST.EGGS.find(x => x.id === (rarity || e.rarity)) || V6ST.EGGS[0];
  toast('🥚 지급: ' + info.name); Sfx.gem(); if ($('#menuDrawer').classList.contains('open')) renderMenu(); saveGame(); return e;
}
function addCapturedEntry(key, opts){
  opts = opts || {};
  if (CUBE_PETS[key]) { const e = makeCubeEntry(key, opts); GAME.captured.push(e); return e; }
  // v7.6: 옛 몬스터 키로 지급하면 큐브 펫으로 변환 (Quaternius 몬스터 모델 폐기)
  const pid = rollCubePet({ minRarity: (opts.giant || opts.boss) ? 'legendary' : 'uncommon' });
  const e = makeCubeEntry(pid);
  GAME.captured.push(e); return e;
}
function adminGivePet(key, shiny, giant){
  const entry = addCapturedEntry(key, { shiny: !!shiny, giant: giant }); if (!entry) return false;
  if ((GAME.party || []).length < 3) GAME.party = (GAME.party || []).concat([entry.id]); else GAME.party = [entry.id].concat(GAME.party.slice(0, 2));
  refreshPets(); updateHUD(); saveGame();
  toast('🐾 지급: ' + entry.name + (entry.giant ? ' (거대 펫!)' : '')); Sfx.gem(); return entry;
}
function adminGiveGiantDragon(){
  let entry = GAME.captured.find(c => c.rarity === 'mythic' && c.giant);
  if (!entry) { entry = addCapturedEntry('polar', { giant: true }); }
  GAME.party = [entry.id].concat((GAME.party || []).filter(x => x !== entry.id)).slice(0, 3);
  GAME.story.flags.dragonFriend = true;
  refreshPets(); updateHUD(); saveGame();
  banner('🐾 미식(1.55×) 큐브 펫 「' + entry.name + '」 지급! [타기] 버튼으로 탑승 질주!', 'shiny');
  Sfx.forgeSuccess(); Sfx.ult(); vibrate([20, 40, 30]);
  spawnBeam(player.pos.x + Math.sin(player.facing) * 2, player.pos.z + Math.cos(player.facing) * 2, 0xff7a2e, { dur: 2.0, r: 0.8 });
  return entry;
}
function adminSpawn(key, opts){
  opts = opts || {};
  if (key === 'thief') { spawnThief(); return true; }
  if (!MON[key]) return false;
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  const r = opts.distance || 4.6, x = player.pos.x + fx * r + (Math.random() - 0.5) * 1.6, z = player.pos.z + fz * r + (Math.random() - 0.5) * 1.6;
  const e = spawnEnemy(key, x, z, { shiny: opts.shiny === true ? true : (opts.shiny === false ? false : undefined), boss: !!opts.boss || !!MON[key].boss, level: opts.level || 2, name: opts.name || MON[key].name });
  if (e && MON[key].boss) { e.boss = true; e.barEl.classList.add('boss'); e.updateBar(); }
  return !!e;
}
function adminClearEnemies(){
  const keep = new Set(); // 모두 제거
  enemies.slice().forEach(e => { if (e.mirror) return; e.disposeDom(); actorGroup.remove(e.group); const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); });
  defense.list = []; defense.boss = null; defense.active = false; hideEventHud();
  toast('🌀 모든 몬스터 제거'); return true;
}
function adminSetTime(t){ dayCycle.t = clamp(parseFloat(t) || 0.26, 0, 0.99); lastMood = ''; return dayCycle.t; }
function adminSetWeather(w){ return applyWeather(w); }
function adminSetSeason(id){ const ok = applySeason(id); if (ok && window.V6Admin && window.V6Admin.isOpen && window.V6Admin.isOpen()) window.V6Admin.render(); return ok; }
function adminTriggerEvent(id){ const ok = triggerWorldEvent(id); if (ok && window.V6Admin && window.V6Admin.isOpen && window.V6Admin.isOpen()) window.V6Admin.render(); return ok; }
function adminSetMult(name, val){ GAME.mult = GAME.mult || { drop: 1, shiny: 1 }; if (name in GAME.mult) GAME.mult[name] = clamp(val, 0.5, 20); saveGame(); return GAME.mult[name]; }
function adminBumpMult(name){ GAME.mult = GAME.mult || { drop: 1, shiny: 1 }; const steps = [1, 2, 3, 5, 10]; const cur0 = GAME.mult[name] || 1; const nx = steps[(steps.indexOf(cur0) + 1) % steps.length]; GAME.mult[name] = nx === 1 && cur0 === 1 ? 2 : nx; saveGame(); return GAME.mult[name]; }
function adminSetSpeedMult(v){ GAME.mult = GAME.mult || { drop: 1, shiny: 1, speed: 1 }; GAME.mult.speed = clamp(v, 0.5, 5); saveGame(); return GAME.mult.speed; }
function adminToggleInvincible(){ const a = adminEnsure(); a.invincible = !a.invincible; toast(a.invincible ? '🛡️ 무적 ON' : '무적 OFF'); Sfx.click(); saveGame(); return a.invincible; }
function adminToggleFly(){ const a = adminEnsure(); a.fly = !a.fly; if (a.fly) { player.y = Math.max(player.y, 2.4); toast('🕊️ 비행·초고속 ON'); } else { player.y = 0; player.vy = 0; toast('비행 OFF'); } Sfx.jump(); saveGame(); return a.fly; }
function adminNear(){ for (let i = 0; i < 3; i++) { const a = Math.random() * TAU; spawnEnemy(pick(['goblin', 'mushroom', 'demon', 'ghost']), player.pos.x + Math.cos(a) * 4, player.pos.z + Math.sin(a) * 4, { level: 2 }); } toast('📍 몬스터 3마리 소환'); return true; }
function adminState(){
  const a = adminEnsure();
  const def = (V6S && V6S.get(seasonId)) || { name: 'S1 봄 벚꽃', id: 'spring' };
  return { active: a.active, invincible: a.invincible, fly: a.fly, speed: GAME.mult && GAME.mult.speed || 1, season: def.id, seasonName: def.name, time: +dayCycle.t.toFixed(2), weather: weatherMode, mult: { drop: (GAME.mult && GAME.mult.drop) || 1, shiny: (GAME.mult && GAME.mult.shiny) || 1, speed: (GAME.mult && GAME.mult.speed) || 1 }, coins: GAME.coins, orbs: GAME.orbs, stones: GAME.stones, captured: GAME.captured.length, name: GAME.name };
}

/* ================================================================
   v6 CHARACTER CREATOR — 이름 · 직업 · 성별/스타일 · 색상 · 머리장식 · 무기 · 분위기
   ================================================================ */
let creatorOpen = false, creatorTab = 'class', creatorFromTitle = false, creatorCamBackup = null;
let creatorYaw = 0, creatorDrag = null, creatorStudio = null, creatorAutoYaw = true, creatorIdleT = 0;
const CREATOR_SPOT = { x: -2.2, z: 4.2 }; // v7.8: 가로등(5.7,9.9)이 크리에이터 카메라를 가리지 않는 자리로 이동
const CREATOR_TABS = [['class', '직업·이름'], ['color', '색상'], ['gear', '무기·방패'], ['mood', '분위기']];
function creatorData(){ return (V6L && V6L.CREATOR) || { armor: [], cape: [], skin: [], hair: [], head: [], extra: [], scales: [], auras: [], styles: [] }; }
function ensureCreatorDOM(){
  if ($('#creatorScr')) return;
  const el = document.createElement('div');
  el.id = 'creatorScr'; el.className = 'creator-scr'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="creator-topbar"><b>캐릭터 꾸미기</b><span id="creatorHintTop">드래그 없이 자동 회전 미리보기</span><button type="button" id="creatorDone" class="mbtn">완료</button></div>' +
    '<div class="creator-sheet" data-glass="1"><div class="creator-tabs" role="tablist"></div><div id="creatorBody" class="creator-body"></div>' +
    '<div class="creator-foot"><button type="button" id="creatorRandom" class="mbtn">랜덤 조합</button><button type="button" id="creatorReset" class="mbtn ghost">처음 모습으로</button></div></div>';
  document.body.appendChild(el);
  $('#creatorDone').addEventListener('click', () => { onCreatorDone(); });
  $('#creatorRandom').addEventListener('click', () => { randomizeCreator(); });
  $('#creatorReset').addEventListener('click', () => { resetCreatorLook(); });
}
function ensureCreatorStudio(){
  if (creatorStudio) return creatorStudio;
  try {
    const g = new THREE.Group(); g.name = 'creator_studio'; g.visible = false; scene.add(g);
    // 회전받침 페데스탈 (어두운 슬레이트 + 아이보리 헤어라인 링)
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.16, 40), new THREE.MeshStandardMaterial({ color: 0x2a303c, roughness: 0.72, metalness: 0.25 }));
    disc.position.y = -0.09; disc.receiveShadow = true; g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.024, 8, 48), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: 0.72 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = -0.005; g.add(rim);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.56, 48), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = -0.01; g.add(ring2);
    // 스튜디오 조명: 따뜻한 키라이트 + 차가운 림라이트
    const key = new THREE.SpotLight(0xffe6c2, 2.6, 22, 0.62, 0.55, 1.2); key.position.set(2.6, 3.6, 3.4); key.castShadow = false; g.add(key); key.target.position.set(0, 0.9, 0); g.add(key.target);
    const rimL = new THREE.PointLight(0xbfe0ff, 1.9, 14, 2); rimL.position.set(-2.6, 2.4, -2.2); g.add(rimL);
    const fill = new THREE.PointLight(0xfff0d8, 0.9, 12, 2); fill.position.set(-1.6, 1.2, 3.2); g.add(fill);
    creatorStudio = { group: g, disc, rim, key, rimL, fill };
  } catch (e) {}
  return creatorStudio;
}
function openCreator(fromTitle){
  try { ensureCreatorDOM(); } catch (e) {}
  document.body.classList.add('creator-open'); try { v79SignsVisible(false); closeMenu(); closeShop(); closeDialog(); closeWorldMap(); toggleStoryPanel(false); ChatUI.setOpen(false); } catch (e) {}
  const ts = $('#titleScr'); if (ts) { ts.style.display = 'none'; ts.classList.remove('behind'); }
  if (titleGroup) titleGroup.visible = false; if (titleEggMesh) titleEggMesh.visible = false;
  if (!GAME.started) { creatorFromTitle = true; fromTitle = true; }
  creatorOpen = true; creatorTab = 'class'; creatorYaw = 0.35; creatorAutoYaw = true; creatorDrag = null;
  const el = $('#creatorScr'); el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  const done = $('#creatorDone'); if (done) done.textContent = creatorFromTitle ? '선택 완료' : '완료';
  creatorConfirmOpen = false; const _cc0 = $('#creatorConfirm'); if (_cc0) _cc0.classList.remove('open');
  try { Sfx.annChoose(); } catch (e) {}
  creatorCamBackup = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, ty: cam.ty, facing: player.facing };
  // 히어로를 광장 남쪽 빈 자리로 옮겨 스튜디오에서 정면 촬영
  if (pets[0] && pets[0].group) pets[0].group.visible = false;
  npcs.forEach(n => { if (n.group) n.group.visible = false; if (n.labelEl) n.labelEl.style.opacity = '0'; if (n.markEl) n.markEl.style.opacity = '0'; });
  if (thief.group) thief.group.visible = false;
  CREATOR_SPOT.x = -2.2; CREATOR_SPOT.z = 4.2;
  player.pos.set(CREATOR_SPOT.x, 0, CREATOR_SPOT.z); player.y = 0; player.vy = 0; player.state = 'idle'; player.stateT = 0; player.facing = 0;
  heroRoot.position.set(CREATOR_SPOT.x, 0, CREATOR_SPOT.z); heroRoot.rotation.y = creatorYaw;
  const st = ensureCreatorStudio(); if (st) { st.group.position.set(CREATOR_SPOT.x, 0.02, CREATOR_SPOT.z); st.group.visible = true; }
  const oldFov = camera.fov; camera.fov = (window.innerWidth > window.innerHeight) ? 40 : 44; camera.updateProjectionMatrix();
  playHero('Idle_Loop', { loop: true, fade: 0.1, restart: true });
  try { renderCreator(); } catch (e) { console.error(e); }
  try { Sfx.click(); } catch (e) {}
  ensureHistGuard();
}
let creatorConfirmOpen = false, creatorConfirmBypass = false;
function v79CreatorLabel(list, id){
  try {
    const arr = (V6L && V6L.CREATOR && V6L.CREATOR[list]) || [];
    const f = arr.find(x => x.id === id); if (f && f.name) return f.name;
  } catch (e) {}
  const map = { none: '없음', ragged: '누더기', steel: '강철', orig: '기본', fair: '밝은 피부', brown: '갈색 머리', m: '보통 몸집', s: '작은 몸집', l: '큰 몸집', A: '클래식', B: '카툰' };
  return map[id] || id || '기본';
}
function showCreatorConfirm(){
  const hero = HEROES[GAME.gear.hero] || HEROES.knight;
  const wp = WEAPON_BY_ID[GAME.gear.weapon] || WEAPON_NONE;
  let shName = '없음';
  try { const sh = (V6L && V6L.GEAR && V6L.GEAR.shields || []).find(x => x.id === GAME.gear.shield); if (sh) shName = sh.name; else if (GAME.gear.shield && GAME.gear.shield !== 'none') shName = GAME.gear.shield; } catch (e) {}
  let el = $('#creatorConfirm');
  if (!el) { el = document.createElement('div'); el.id = 'creatorConfirm'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  el.innerHTML = '<div class="cc-card" role="dialog" aria-label="모험 시작 확인"><h3>이대로 모험을 떠날까요?</h3><p>직업 · 무기 · 방패 · 외형을 한 번 더 확인하세요!</p>' +
    '<div class="cc-row"><span>직업</span><b>' + hero.name + ' (' + hero.role + ')</b></div>' +
    '<div class="cc-row"><span>무기</span><b>' + (wp.name || '맨손') + '</b></div>' +
    '<div class="cc-row"><span>방패</span><b>' + shName + '</b></div>' +
    '<div class="cc-row"><span>외형</span><b>' + v79CreatorLabel('armor', GAME.gear.armor) + ' · ' + v79CreatorLabel('cape', GAME.gear.cape) + ' · ' + v79CreatorLabel('scale', GAME.gear.scale) + '</b></div>' +
    '<div class="cc-row"><span>이름</span><b>' + (GAME.name || hero.name) + '</b></div>' +
    '<div class="cc-btns"><button type="button" class="cc-edit" id="ccEdit">← 다시 꾸미기</button><button type="button" class="cc-ok" id="ccOk">이대로 시작!</button></div></div>';
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); creatorConfirmOpen = true;
  $('#ccEdit').addEventListener('click', () => { Sfx.click(); el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); creatorConfirmOpen = false; try { v79SyncModal(); } catch (e) {} });
  $('#ccOk').addEventListener('click', () => { Sfx.click(); el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); creatorConfirmOpen = false; creatorConfirmBypass = true; try { Sfx.annFight(); Sfx.grito(1); } catch (e) {} onCreatorDone(); });
  try { v79SyncModal(); } catch (e) {}
}
function onCreatorDone(){
  try { Sfx.click(); } catch (e) {}
  if (!creatorOpen) return;
  const wasTitle = creatorFromTitle;
  if (wasTitle && !creatorConfirmBypass) { try { showCreatorConfirm(); } catch (e) {} return; }
  creatorConfirmBypass = false;
  if (wasTitle) { GAME.creatorDone = true; try { saveGame(); } catch (e) {} }
  try { closeCreator(); } catch (e) { console.error('[closeCreator]', e); creatorOpen = false; document.body.classList.remove('creator-open'); const el = $('#creatorScr'); if (el) el.classList.remove('open'); const ts = $('#titleScr'); if (ts) ts.style.display = ''; if (creatorStudio) creatorStudio.group.visible = false; }
  if (wasTitle) { try { if (typeof releaseHistGuard === 'function') releaseHistGuard(); } catch (e) {} startGame(); }
}
function closeCreator(){
  if (!creatorOpen) return;
  const wasTitle = creatorFromTitle;
  creatorOpen = false; creatorDrag = null;
  const el = $('#creatorScr'); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); }
  document.body.classList.remove('creator-open');
  if (creatorStudio) creatorStudio.group.visible = false;
  if (creatorCamBackup) { cam.yaw = creatorCamBackup.yaw; cam.pitch = creatorCamBackup.pitch; cam.dist = creatorCamBackup.dist; cam.ty = creatorCamBackup.ty; player.facing = creatorCamBackup.facing; }
  creatorCamBackup = null;
  const ts = $('#titleScr'); if (ts) ts.style.display = '';
  if (creatorFromTitle) { creatorFromTitle = false; }
  camera.fov = (window.innerWidth / window.innerHeight < 0.8) ? 56 : 50; try { camera.updateProjectionMatrix(); } catch (e) {}
  if (heroRoot) heroRoot.rotation.y = player.facing;
  try { v79SignsVisible(!!GAME.started); } catch (e) {}
  if (GAME.started) { npcs.forEach(n => { if (n.group) n.group.visible = !!n.active; }); if (pet.group) pet.group.visible = !!pet.active; if (thief.active && thief.group) thief.group.visible = true; }
  const hn = $('#heroName'); if (hn) hn.textContent = heroDisplayName();
  saveGame(); updateHUD(); try { Sfx.click(); } catch (e) {}
  if (typeof releaseHistGuard === 'function') releaseHistGuard();
}
function setCreatorField(field, val){
  if (!GAME.creator) GAME.creator = {};
  if (field === 'name') {
    GAME.name = String(val || '').replace(/[<>]/g, '').slice(0, 12); GAME.creator.name = GAME.name;
    const hn = $('#heroName'); if (hn) hn.textContent = heroDisplayName();
    saveGame(); return;
  }
  if (field === 'hero') { setHero(val); renderCreator(); return; }
  if (field === 'style') { const nextStyle = (val === 'B' ? 'B' : 'A'); const changed = (GAME.gear.style || 'A') !== nextStyle; GAME.gear.style = nextStyle; GAME.creator.style = nextStyle; if (changed) { setHero(GAME.gear.hero || 'knight'); } }
  else if (field === 'armor') { GAME.gear.armor = val; GAME.gear.tint = val; GAME.creator.armor = val; }
  else if (field === 'capeColor') { GAME.gear.capeColor = val; GAME.creator.capeColor = val; }
  else if (field === 'skin') { GAME.gear.skin = val; GAME.creator.skin = val; }
  else if (field === 'hair') { GAME.gear.hair = val; GAME.creator.hair = val; }
  else if (field === 'head') { GAME.gear.head = val; GAME.gear.hat = val; GAME.equipped.hat = val !== 'none'; GAME.creator.head = val; }
  else if (field === 'extra') { GAME.gear.extra = val; GAME.creator.extra = val; }
  else if (field === 'scale') { GAME.gear.scale = val; GAME.creator.scale = val; }
  else if (field === 'aura') { GAME.gear.aura = val; GAME.creator.aura = val; }
  else if (field === 'weapon') { GAME.gear.weapon = val; GAME.equipped.weapon = val !== 'none'; GAME.creator.weapon = val; if (val !== 'none' && !GAME.owned[val]) GAME.owned[val] = true; heroWeaponKey = (WEAPON_BY_ID[val] && WEAPON_BY_ID[val].model) || val; }
  else if (field === 'shield') { GAME.gear.shield = val; GAME.equipped.shield = val !== 'none'; GAME.creator.shield = val; }
  else if (field === 'cape') { GAME.gear.cape = val; GAME.equipped.cape = val !== 'none'; GAME.creator.cape = val; }
  applyHeroLook(); renderCreator(); saveGame(); Sfx.click();
  if (field === 'name') return;
  const _cheerKind = field === 'hero' ? 1 : field === 'style' ? 2 : field === 'weapon' ? 3 : (field === 'extra' || field === 'head') ? 2 : 1;
  creatorCheer(_cheerKind);
  if (player) spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.25, r1: 1.4, dur: 0.35, opacity: 0.7 });
}
function chipRow(label, items, curId, field, dotKey){
  let h = '<div class="cr-group"><div class="cr-label">' + label + '</div><div class="cr-chips">';
  items.forEach(it => {
    const on = it.id === curId ? ' on' : '';
    const dot = dotKey && it[dotKey] && it[dotKey] !== 'transparent' ? '<i style="background:' + it[dotKey] + '"></i>' : '';
    h += '<button type="button" class="cr-chip' + on + '" data-cr-field="' + field + '" data-cr-val="' + it.id + '">' + dot + '<span>' + it.name + '</span></button>';
  });
  h += '</div></div>'; return h;
}
function renderCreator(){
  const el = $('#creatorScr'); if (!el) return;
  const D = creatorData();
  const tabs = el.querySelector('.creator-tabs');
  tabs.innerHTML = CREATOR_TABS.map(t => '<button type="button" class="mtab' + (creatorTab === t[0] ? ' on' : '') + '" data-cr-tab="' + t[0] + '">' + t[1] + '</button>').join('');
  tabs.querySelectorAll('[data-cr-tab]').forEach(b => b.addEventListener('click', () => { creatorTab = b.dataset.crTab; Sfx.click(); renderCreator(); }));
  const body = $('#creatorBody'); let h = '';
  if (creatorTab === 'class') {
    h += '<div class="cr-group"><div class="cr-label">닉네임 <small>HP 바 · 멀티 이름표에 표시</small></div><input id="crName" class="minput cr-name" maxlength="12" placeholder="보물 셰프" value="' + (GAME.name || '').replace(/"/g, '&quot;') + '"></div>';
    h += '<div class="cr-group"><div class="cr-label">직업 프리셋</div><div class="cr-heroes">';
    Object.keys(HEROES).forEach(k => { const d = HEROES[k]; h += '<button type="button" class="cr-hero' + (GAME.gear.hero === k ? ' on' : '') + '" data-cr-field="hero" data-cr-val="' + k + '"><svg viewBox="0 0 40 40" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (HERO_ICON[d.icon] || '') + '</svg><b>' + d.short + '</b><small>' + d.role + '</small></button>'; }); 
    h += '</div></div><div class="mnote">위쪽 무대의 영웅을 좌우로 드래그하면 360° 회전! 모든 옵션이 실제 3D 모델에 바로 반영됩니다.</div>';
  } else if (creatorTab === 'color') {
    h += chipRow('의상 주 색상', [{ id: 'ragged', name: '기본', dot: '#cbb48f' }].concat(D.armor), GAME.gear.armor || 'ragged', 'armor', 'dot');
    h += '<div class="mnote">의상 색상은 KayKit Adventures 모델의 은은한 색조 워시로 적용됩니다. 기본은 원본 색 그대로!</div>';
  } else if (creatorTab === 'gear') {
    const wItems = [{ id: 'none', name: '없음' }].concat(WEAPONS.map(w => ({ id: w.id, name: w.name })));
    h += chipRow('무기 (손에 즉시 장착)', wItems, GAME.gear.weapon || 'none', 'weapon');
    h += chipRow('방패 (왼손)', [{ id: 'none', name: '없음' }, { id: 'wooden_lid', name: '나무 뚜껑' }, { id: 'wood_shield', name: '나무 방패' }, { id: 'steel_shield', name: '강철 방패' }], GAME.gear.shield || 'none', 'shield');
  } else {
    h += chipRow('체형 크기', D.scales.map(s => ({ id: s.id, name: s.name })), GAME.gear.scale || 'm', 'scale');
    h += chipRow('발밑 오라', D.auras, GAME.gear.aura || 'none', 'aura');
    h += '<div class="mnote">랜덤 조합을 누르면 직업·색상·무기·오라가 한 번에 바뀌어요.</div>';
  }
  body.innerHTML = h;
  body.querySelectorAll('[data-cr-field]').forEach(b => b.addEventListener('click', () => setCreatorField(b.dataset.crField, b.dataset.crVal)));
  const ni = $('#crName'); if (ni) { ni.addEventListener('input', () => setCreatorField('name', ni.value)); ni.addEventListener('keydown', (e) => e.stopPropagation()); }
  const top = $('#creatorHintTop'); if (top) top.textContent = (GAME.name || '보물 셰프') + ' · ' + ((HEROES[GAME.gear.hero] || HEROES.knight).name);
}
function randomizeCreator(){
  const D = creatorData(); const rnd = (a) => a[(Math.random() * a.length) | 0];
  const armorList = ['ragged'].concat(D.armor.map(x => x.id));
  const capeItems = ['none', 'basic_cape', 'star_cape', 'royal_cape'];
  const heroes = Object.keys(HEROES);
  if (!GAME.creator) GAME.creator = {};
  GAME.gear.hero = rnd(heroes); GAME.creator.hero = GAME.gear.hero;
  GAME.gear.style = 'A'; GAME.gear.armor = rnd(armorList); GAME.gear.tint = GAME.gear.armor;
  GAME.gear.head = 'none'; GAME.gear.hat = 'none'; GAME.gear.extra = 'none'; GAME.gear.cape = 'none';
  GAME.gear.scale = rnd(D.scales).id; GAME.gear.aura = rnd(D.auras).id;
  GAME.gear.weapon = rnd(WEAPONS).id; GAME.equipped.weapon = true; GAME.owned[GAME.gear.weapon] = true;
  GAME.gear.shield = rnd(['none', 'wooden_lid', 'wood_shield', 'steel_shield']); GAME.equipped.shield = GAME.gear.shield !== 'none';
  GAME.equipped.hat = false; GAME.equipped.cape = false;
  heroWeaponKey = (WEAPON_BY_ID[GAME.gear.weapon] && WEAPON_BY_ID[GAME.gear.weapon].model) || GAME.gear.weapon;
  setHero(GAME.gear.hero);
  renderCreator(); creatorCheer(3); Sfx.gem(); toast('🎲 랜덤 조합 완성!'); saveGame();
}
function resetCreatorLook(){
  GAME.gear.hero = 'knight'; GAME.gear.style = 'A'; GAME.gear.armor = 'ragged'; GAME.gear.tint = 'ragged';
  GAME.gear.head = 'none'; GAME.gear.hat = 'none'; GAME.gear.extra = 'none'; GAME.gear.cape = 'none';
  GAME.gear.scale = 'm'; GAME.gear.aura = 'none'; GAME.gear.weapon = 'none'; GAME.gear.shield = 'none';
  GAME.equipped = { weapon: true, shield: true, hat: false, cape: false };
  GAME.creator = { style: 'A', armor: 'ragged', head: 'none', extra: 'none', scale: 'm', aura: 'none' };
  if (GAME.owned) { GAME.owned.wood_stick = true; GAME.owned.none = true; }
  heroWeaponKey = 'none';
  setHero('knight'); applyHeroLook(); renderCreator(); creatorCheer(2); saveGame(); toast('처음 모습으로 되돌렸어요');
}

/* ================================================================
   v6 MENU TABS — 펫/파티 · 장비/강화주문서 · 생활 · 안내 · 등급표
   ================================================================ */
const SCROLL_WEAPON_TITLES = (window.V6Story && window.V6Story.WEAPON_NAMES) || ['수련생의', '은빛', '은빛 각성', '푸른 달', '황금', '황금 폭풍', '성수', '화염', '뇌전', '전설'];
let forgeBusy = false;
function equipSlot(slot, id){
  if (slot === 'weapon') { if (WEAPON_BY_ID[id]) { setWeapon(id); } }
  else {
    if (slot === 'head' || slot === 'hat') { GAME.gear.head = id; GAME.gear.hat = id; GAME.equipped.hat = id !== 'none'; }
    else if (slot === 'shield') { GAME.gear.shield = id; GAME.equipped.shield = id !== 'none'; }
    else if (slot === 'cape') { GAME.gear.cape = id; GAME.equipped.cape = id !== 'none'; }
    else { GAME.gear[slot] = id; GAME.equipped[slot] = id !== 'none'; }
    if (GAME.owned) GAME.owned[id] = true;
    applyHeroLook(); saveGame();
  }
  Sfx.click(); renderMenu();
}
function toggleEquip(slot){
  if (!GAME.equipped) GAME.equipped = { weapon: true, shield: true, hat: true, cape: true };
  GAME.equipped[slot] = !GAME.equipped[slot];
  applyHeroLook(); renderMenu(); Sfx.click(); saveGame();
  toast(GAME.equipped[slot] ? '장비 장착!' : '장비 벗기 — 민첩한 몸으로!');
}
function doScroll(kind){
  if (forgeBusy) return false;
  const lv = GAME.upgrades.weapon || 0;
  if (lv >= 9) { toast('이미 최고 강화 (+9) 예요!'); return false; }
  if (!GAME.scrolls) GAME.scrolls = { normal: 0, bless: 0, curse: 0, protect: 0 };
  if ((GAME.scrolls[kind] || 0) <= 0) { toast('주문서가 없어요! (상점 · 보스 드랍 · 관리자 지급)'); return false; }
  GAME.scrolls[kind]--; forgeBusy = true;
  closeMenu();
  toast('🔨 캉! 캉! 강화 주문서 발동…'); Sfx.anvil();
  setTimeout(() => Sfx.anvil(), 260); setTimeout(() => Sfx.anvil(), 520);
  spawnRing(player.pos.x, player.pos.z, { color: kind === 'bless' ? 0xffe46a : kind === 'curse' ? 0xb06aff : 0xcfe2ff, r0: 0.3, r1: 1.8, dur: 0.4, opacity: 0.8 });
  setTimeout(() => { forgeBusy = false; resolveScroll(kind); }, 820);
  return true;
}
function resolveScroll(kind){
  const lv = GAME.upgrades.weapon || 0;
  let delta = 0, msg = '';
  const fb = Math.min(3, GAME.forgeBonus || 0); if (fb > 0) GAME.forgeBonus = 0;
  if (kind === 'bless') {
    const p = Math.min(0.97, (lv < 3 ? 0.98 : 0.78 - (lv - 3) * 0.05) + 0.14 + fb * 0.07);
    if (Math.random() < p) delta = 1; else { delta = 0; msg = '축복의 힘으로 하락 없이 유지!'; }
  } else if (kind === 'curse') {
    const r = Math.random() + fb * 0.06;
    if (r < 0.45) { delta = 2; msg = '대박! +2 점프!!'; }
    else if (r < 0.78) delta = 1;
    else { delta = -1; msg = '저주가 걸렸다… -1'; }
  } else {
    if (lv < 3) delta = 1;
    else { const p = Math.max(0.32, 0.8 - (lv - 3) * 0.07 + fb * 0.06); if (Math.random() < p) delta = 1; else { delta = -1; msg = '강화 실패…'; } }
  }
  if (fb > 0 && delta > 0) msg = (msg ? msg + ' · ' : '') + '🔨 망치 버프 +' + (fb * 7) + '%';
  if (delta < 0 && (GAME.scrolls.protect || 0) > 0) { GAME.scrolls.protect--; delta = 0; msg = '🧿 보호 부적 발동! 하락 방지!'; }
  const before = lv;
  GAME.upgrades.weapon = clamp(lv + delta, 0, 9);
  const wTitle = SCROLL_WEAPON_TITLES[GAME.upgrades.weapon] || '';
  if (delta > 0) {
    Sfx.forgeSuccess(); banner('⚔️ 강화 성공! +' + GAME.upgrades.weapon + ' ' + wTitle + ' 무기' + (delta >= 2 ? ' (대박 +2!)' : ''), 'shiny'); vibrate([16, 30, 24]);
    spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 3.4, dur: 0.7, opacity: 0.95 }); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffe08a, { count: 34, speed: 4.8, up: 3.0 }); spawnBeam(player.pos.x, player.pos.z, 0xffe08a, { dur: 1.4, r: 0.45 });
  } else if (delta < 0) {
    Sfx.forgeFail(); banner('💥 강화 실패! +' + before + ' → +' + GAME.upgrades.weapon + ' …', 'danger'); vibrate([20, 40]);
    spawnPuff(player.pos.x, 1.1, player.pos.z, { count: 10, size: 0.8, color: 0x8a8a8a, opacity: 0.6, dur: 0.9, grow: 3.0, vy: 1.0 });
  } else {
    Sfx.forgeFail(); banner('🛡️ ' + msg + ' (+' + GAME.upgrades.weapon + ' 유지)', '');
    spawnPuff(player.pos.x, 1.0, player.pos.z, { count: 6, size: 0.7, color: 0xd8d8d8, opacity: 0.5, dur: 0.7, grow: 2.6 });
  }
  const lines = V6ST.NPC.rival.lines; const idx = clamp(Math.floor(GAME.upgrades.weapon / 3), 0, lines.length - 1);
  if (lines[idx] && delta !== 0) setTimeout(() => { toast(lines[idx].smith.slice(1, -1) + ' / ' + lines[idx].merchant.slice(1, -1)); }, 1400);
  updateWeaponGlow(); applyHeroLook(); updateHUD(); if ($('#menuDrawer').classList.contains('open')) renderMenu(); saveGame();
  return GAME.upgrades.weapon;
}
function setBonusActive(){
  const sets = (V6L && V6L.SETS) || [];
  const g = GAME.gear;
  return sets.filter(s => {
    for (const slot in s.need) {
      const val = slot === 'hat' ? (g.head || g.hat) : g[slot];
      if (s.need[slot].indexOf(val) < 0) return false;
      if (slot === 'weapon' && !equipOn('weapon')) return false;
      if (slot === 'shield' && !equipOn('shield')) return false;
      if (slot === 'hat' && !equipOn('hat')) return false;
      if (slot === 'cape' && !equipOn('cape')) return false;
    }
    return true;
  });
}
function bonusValue(kind){
  const active = setBonusActive();
  if (kind === 'atk') return active.some(s => s.id === 'fire') ? 0.15 : 0;
  if (kind === 'spd') return active.some(s => s.id === 'wind') ? 0.12 : 0;
  if (kind === 'def') return active.some(s => s.id === 'guard') ? 0.15 : 0;
  if (kind === 'hp') return active.some(s => s.id === 'guard') ? 20 : 0;
  return 0;
}

function renderPetsTab(body){
  let h = '<div class="msec-title">🐾 펫 셰프 파티 (최대 3마리) <span class="mp-count">' + pets.length + '/3</span></div>';
  if (!GAME.captured.length) h += '<div class="mnote">아직 포획한 몬스터가 없어요. HP를 낮춰 기절시킨 뒤 「포획!」 버튼으로 잡아 보세요! 알을 부화시켜도 펫을 얻을 수 있어요.</div>';
  else {
    h += '<div class="party-row">';
    for (let i = 0; i < 3; i++) { const pr = pets[i]; if (pr) h += '<div class="party-slot' + (i === 0 ? ' on' : '') + '"><span class="ps-ic">' + petMeta(pr.key).icon + '</span><b>' + (pr.giant ? '👑 ' : '') + pr.ent.name + '</b><small>' + PET_ROLE_LABEL[pr.role] + ' · 친밀도 ' + Math.round(pr.bond) + '%' + (pr.betrayed ? ' · 💔삐짐' : '') + '</small></div>'; else h += '<div class="party-slot empty"><span class="ps-ic">＋</span><b>빈 자리</b><small>아래에서 편성</small></div>'; }
    h += '</div>';
    h += '<div class="mrow"><button type="button" class="mbtn" id="petFeedBtn">🍖 별미 간식 먹이기 (' + (GAME.items.petSnack || 0) + ')</button><button type="button" class="mbtn ghost" id="petOpenCreator">✨ 캐릭터 꾸미기</button></div>';
    h += '<div class="msec-title">📋 보유 펫 (' + GAME.captured.length + '마리)</div><div class="mlist">';
    GAME.captured.forEach(c => {
      const inP = (GAME.party || []).indexOf(c.id) >= 0; const isMain = (GAME.party || [])[0] === c.id;
      const bond = Math.round(getBond(c.id));
      h += '<div class="mitem"><span>' + petMeta(c.key).icon + (c.shiny ? '✨ ' : '') + (isGiantPet(c) ? '👑 ' : '') + c.name + ' <small>' + (c.elem === 'heal' ? '풀' : c.elem === 'fire' ? '불' : c.elem === 'ice' ? '얼음' : c.elem === 'lightning' ? '번개' : '바람') + ' · ' + PET_ROLE_LABEL[petRoleFor(c)] + ' · 💗' + bond + '%' + (isGiantPet(c) ? ' · 거대(탑승 가능)' : '') + '</small></span><span class="mitem-btns">' +
        (isMain ? '<b class="tag-main">메인</b>' : '<button type="button" class="mbtn" data-setmain="' + c.id + '">메인 교체</button>') +
        (inP ? '<button type="button" class="mbtn ghost" data-unparty="' + c.id + '">파티 빼기</button>' : '<button type="button" class="mbtn ghost" data-toparty="' + c.id + '"' + (pets.length >= 3 ? ' disabled' : '') + '>파티 넣기</button>') + '</span></div>';
    });
    h += '</div>';
  }
  h += '<div class="msec-title">🥚 알 보관함 (' + ((GAME.eggs || []).length) + '개)</div>';
  if (!(GAME.eggs || []).length) h += '<div class="mnote">몬스터를 포획하거나 보스를 잡으면 확률적으로 희귀 알을 떨어뜨려요! 일반 60% · 고급 27% · 희귀 10% · 전설 0.8% · 신화 0.2% (+황금 변종 중복!)</div>';
  else {
    h += '<div class="mlist">';
    GAME.eggs.forEach((e, i) => { const info = V6ST.EGGS.find(x => x.id === e.rarity) || V6ST.EGGS[0]; h += '<div class="mitem egg-' + e.rarity + '"><span>' + ic('egg', 20) + ' <b>' + info.name + '</b> <small>' + '★'.repeat(info.stars) + ' · 빛기둥 세레모니!</small></span><button type="button" class="mbtn" data-hatch="' + i + '">부화하기!</button></div>'; });
    h += '</div>';
  }
  h += '<div class="msec-title">🧺 마을 일꾼 (' + GAME.workers.length + '/6)</div><div class="mlist">';
  if (!GAME.captured.length) h += '<div class="mnote">펫을 포획하면 일꾼으로 보내 코인·열매·텃밭 일을 도울 수 있어요.</div>';
  GAME.captured.forEach(c => {
    if ((GAME.party || []).indexOf(c.id) >= 0) return;
    const isW = GAME.workers.indexOf(c.id) >= 0;
    h += '<div class="mitem"><span>' + petMeta(c.key).icon + (c.shiny ? '✨ ' : ' ') + c.name + '</span>' + (isW ? '<button type="button" class="mbtn ghost" data-unworker="' + c.id + '">쉬게 하기</button>' : '<button type="button" class="mbtn" data-worker="' + c.id + '"' + (GAME.workers.length >= 6 ? ' disabled' : '') + '>일꾼으로</button>') + '</div>';
  });
  h += '</div><div class="mnote">🔥 불+🌿풀 시너지 → 불꽃 회오리 · ❄️얼음+⚡번개 시너지 → 감전 · 3마리 편성 시 게이지 100%에 「용사단 총공격!」 필살기!</div>';
  body.innerHTML = h;
  const pb = $('#petOpenCreator'); if (pb) pb.addEventListener('click', () => { closeMenu(); openCreator(false); });
  const fb = $('#petFeedBtn'); if (fb) fb.addEventListener('click', () => { feedMainPet(); renderPetsTab(body); });
  body.querySelectorAll('[data-setmain]').forEach(b => b.addEventListener('click', () => { setMainPet(+b.dataset.setmain); renderPetsTab(body); }));
  body.querySelectorAll('[data-toparty]').forEach(b => b.addEventListener('click', () => { const id = +b.dataset.toparty; if ((GAME.party || []).length < 3 && GAME.party.indexOf(id) < 0) { GAME.party.push(id); refreshPets(); saveGame(); renderPetsTab(body); Sfx.click(); } }));
  body.querySelectorAll('[data-unparty]').forEach(b => b.addEventListener('click', () => { const id = +b.dataset.unparty; GAME.party = GAME.party.filter(x => x !== id); refreshPets(); saveGame(); renderPetsTab(body); Sfx.click(); }));
  body.querySelectorAll('[data-hatch]').forEach(b => b.addEventListener('click', () => { hatchEgg(+b.dataset.hatch); renderPetsTab(body); }));
  body.querySelectorAll('[data-worker]').forEach(b => b.addEventListener('click', () => { if (GAME.workers.length < 6 && GAME.workers.indexOf(+b.dataset.worker) < 0) { GAME.workers.push(+b.dataset.worker); refreshWorkers(); renderPetsTab(body); Sfx.click(); saveGame(); } }));
  body.querySelectorAll('[data-unworker]').forEach(b => b.addEventListener('click', () => { GAME.workers = GAME.workers.filter(x => x !== +b.dataset.unworker); refreshWorkers(); renderPetsTab(body); Sfx.click(); saveGame(); }));
}

function renderGearTab(body){
  const lv = GAME.upgrades.weapon || 0;
  const wDef = WEAPON_BY_ID[GAME.gear.weapon] || WEAPONS[0];
  let h = '<div class="mrow"><button type="button" class="mbtn" id="gearCreatorBtn">✨ 캐릭터 꾸미기 · 옷장</button><button type="button" class="mbtn ghost" id="gearUnallBtn">👕 장비 모두 벗기</button></div>';
  const slotInfo = [['weapon', '⚔️ 무기', GAME.gear.weapon, equipOn('weapon')], ['shield', '🛡️ 방패', GAME.gear.shield, equipOn('shield')], ['hat', '👑 머리장식', GAME.gear.head || GAME.gear.hat, equipOn('hat')], ['cape', '🧣 망토', GAME.gear.cape, equipOn('cape')]];
  h += '<div class="msec-title">🎽 착용 장비 — 1탭 벗기/입기</div><div class="equip-grid">';
  slotInfo.forEach(s => {
    const nameOf = { weapon: (wDef && wDef.name) || '맨손', shield: s[2] === 'none' || !s[2] ? '없음' : ({ wooden_lid: '나무 뚜껑', wood_shield: '나무 방패', steel_shield: '강철 방패' }[s[2]] || s[2]), hat: (s[2] === 'none' || s[2] === 'auto') ? (s[2] === 'auto' ? '직업 기본' : '없음') : ({ knight_helm: '기사 투구', adventurer_hat: '모험가 모자', wizard_hat: '마법사 삿갓', golden_crown: '황금 왕관', santa_hat: '산타 모자', cat_ears: '고양이 귀', halo: '천사 링', glasses: '안경', bandana: '두건' }[s[2]] || s[2]), cape: s[2] === 'none' || !s[2] ? '없음' : ({ basic_cape: '초보 망토', star_cape: '별빛 망토', royal_cape: '왕실 망토' }[s[2]] || s[2]) }[s[0]];
    h += '<div class="equip-cell' + (s[3] ? ' on' : ' off') + '"><span class="eq-ic">' + ic(s[0] === 'hat' ? (s[2] && s[2] !== 'none' && s[2] !== 'auto' ? s[2] : 'hat') : s[0] === 'cape' ? 'cape' : s[0] === 'weapon' ? GAME.gear.weapon : GAME.gear.shield, 22) + '</span><span class="eq-main"><small>' + s[1] + '</small><b>' + nameOf + '</b></span><button type="button" class="mbtn ghost" data-toggle-equip="' + s[0] + '">' + (s[3] ? '벗기' : '입기') + '</button></div>';
  });
  h += '</div>';
  h += '<div class="msec-title">⚔️ 무기 선택 (' + ((wDef && wDef.name) || '') + ' · 강화 +' + lv + ' ' + (SCROLL_WEAPON_TITLES[lv] || '') + ')</div><div class="gear-grid">';
  WEAPONS.forEach(w => { const owned = GAME.owned[w.id] || GAME.owned[w.id] === undefined && w.price === 0; h += '<button type="button" class="mcard' + (GAME.gear.weapon === w.id ? ' on' : '') + (owned ? '' : ' locked') + '" data-weapon="' + w.id + '"><span class="mc-ic">' + ic(w.id, 22) + '</span><b>' + w.name + '</b><small>공격+' + (w.dmg || 0) + (owned ? '' : ' · 상점/드랍') + '</small></button>'; });
  h += '</div><div class="msec-title">🛡️ 방패 · 👑 머리 · 🧣 망토</div><div class="gear-grid">';
  V6L.GEAR.shields.filter(s => s.id !== 'wooden_lid').forEach(s => { h += '<button type="button" class="mcard' + (GAME.gear.shield === s.id ? ' on' : '') + '" data-eq-slot="shield" data-eq-id="' + s.id + '"><b>' + s.name + '</b><small>' + (s.desc || '방패') + '</small></button>'; });
  V6L.GEAR.hats.filter(s => s.id !== 'none').forEach(s => { h += '<button type="button" class="mcard' + ((GAME.gear.head || '') === s.id ? ' on' : '') + '" data-eq-slot="head" data-eq-id="' + s.id + '"><b>' + s.name + '</b><small>' + (s.price ? s.price + '🪙' : '장식') + '</small></button>'; });
  V6L.GEAR.capes.filter(s => s.id !== 'none').forEach(s => { h += '<button type="button" class="mcard' + (GAME.gear.cape === s.id ? ' on' : '') + '" data-eq-slot="cape" data-eq-id="' + s.id + '"><b>' + s.name + '</b><small>' + (s.price ? s.price + '🪙' : '장식') + '</small></button>'; });
  h += '</div>';
  const bs = setBonusActive();
  h += '<div class="msec-title">✨ 세트 효과</div><div class="set-list">' + V6L.SETS.map(s => '<span class="set-chip' + (bs.some(x => x.id === s.id) ? ' on' : '') + '">' + s.name + ' — ' + s.bonus + '</span>').join('') + '</div>';

  h += '<div class="msec-title">📜 강화 주문서 (무기 +' + lv + ' / 최대 +9) — 3D 오라 진화</div>';
  h += '<div class="scroll-grid">' +
    '<div class="scroll-cell"><b>📜 일반 강화 주문서 ×' + (GAME.scrolls.normal || 0) + '</b><small>+3까지 안전 · 이후 실패 시 -1 위험</small><button type="button" class="mbtn" data-scroll="normal">캉! 캉! 강화</button></div>' +
    '<div class="scroll-cell bless"><b>✨ 축복받은 주문서 ×' + (GAME.scrolls.bless || 0) + '</b><small>성공률 UP · 실패해도 하락 없음</small><button type="button" class="mbtn" data-scroll="bless">축복 강화</button></div>' +
    '<div class="scroll-cell curse"><b>☠️ 저주받은 대박 주문서 ×' + (GAME.scrolls.curse || 0) + '</b><small>45% 대박 +2 · 33% +1 · 22% -1</small><button type="button" class="mbtn" data-scroll="curse">대박 도박!</button></div>' +
    '<div class="scroll-cell"><b>🧿 보호 부적 ×' + (GAME.scrolls.protect || 0) + '</b><small>실패 시 자동 소모되어 하락 방지</small><span class="mnote-inline">자동 발동</span></div>' +
    '</div>';
  h += '<div class="mrow"><button type="button" class="mbtn ghost" id="gearUpgrade">🔨 강화석 강화 (' + (1 + lv) + '💎 · ' + (40 + lv * 30) + '🪙)</button></div>';
  h += '<div class="msec-title">🎒 가방 (소모품)</div><div class="mrow">' +
    '<button type="button" class="mbtn ghost" id="usePotion">🧪 회복 물약 ×' + GAME.items.potion + '</button>' +
    '<button type="button" class="mbtn ghost" id="useSnack">🍓 달콤 간식 ×' + GAME.items.snack + '</button>' +
    '<button type="button" class="mbtn ghost" id="useCharm">🍀 황금 부적 ×' + GAME.items.charm + '</button>' +
    '<button type="button" class="mbtn ghost" id="usePetSnack">🍖 별미 간식 ×' + (GAME.items.petSnack || 0) + '</button></div>';
  h += '<div class="msec-title">🧺 재료 · 작물 — 황금 호박 · 달빛 허브 · 연못 희귀 어종</div><div class="ing-grid">';
  [['goldenPumpkin', '황금 호박', '황금호박 파이·만찬'], ['moonHerb', '달빛 허브', '달빛 허브 구이'], ['goldenKoi', '황금 잉어', '황금 잉어 구이'], ['moonEel', '달빛 장어', '달빛 장어 스튜'], ['moonflower', '달빛꽃', '달빛꽃 차'], ['carrot', '당근', '당근 스튜'], ['strawberry', '딸기', '딸기 잼'], ['jelly', '몬스터 젤리', '제작·물약'], ['fang', '송곳니', '판매'], ['shard', '고대 조각', '제작'], ['scale', '드래곤 비늘', '판매']].forEach(it => {
    const k = it[0]; const n = (k === 'jelly' || k === 'fang' || k === 'shard' || k === 'scale') ? (GAME.loot[k] || 0) : (GAME.crops[k] || 0);
    h += '<span class="ing-chip' + (n > 0 ? ' on' : '') + '">' + ic(k, 18) + '<b>' + it[1] + '</b><em>×' + n + '</em><small>' + it[2] + '</small></span>';
  });
  h += '</div><div class="mnote">재료가 충분하면 「생활」 탭 요리에 ✦ 표시가 켜지고 가방 버튼에 점이 깜빡여요. 황금 호박은 보물 발굴·텃밭·챕터 보상으로 얻을 수 있어요!</div>';
  h += '<div class="mnote">무기 +1~3 은빛 림 → +4~6 황금 오라 → +7~9 불꽃·번개 입자. 장비를 벗기면 3D 영웅에게 즉시 반영! 시작은 허름한 나무 몽둥이 + 나무 뚜껑이지만 강화·구매·스토리 보상으로 점점 눈부셔집니다.</div>';
  body.innerHTML = h;
  const gc = $('#gearCreatorBtn'); if (gc) gc.addEventListener('click', () => { closeMenu(); openCreator(false); });
  const gua = $('#gearUnallBtn'); if (gua) gua.addEventListener('click', () => { GAME.equipped = { weapon: false, shield: false, hat: false, cape: false }; applyHeroLook(); renderGearTab(body); Sfx.click(); saveGame(); });
  body.querySelectorAll('[data-toggle-equip]').forEach(b => b.addEventListener('click', () => toggleEquip(b.dataset.toggleEquip)));
  body.querySelectorAll('[data-weapon]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.weapon; if (!GAME.owned[id] && !(WEAPON_BY_ID[id] && WEAPON_BY_ID[id].price === 0)) { toast('상점·드랍·스토리 보상으로 먼저 해금하세요!'); Sfx.click(); return; } equipSlot('weapon', id); }));
  body.querySelectorAll('[data-eq-slot]').forEach(b => b.addEventListener('click', () => { const slot = b.dataset.eqSlot; const id = b.dataset.eqId; equipSlot(slot === 'head' ? 'head' : slot, slot === 'head' ? id : id); GAME.gear.hat = GAME.gear.head; renderGearTab(body); }));
  body.querySelectorAll('[data-scroll]').forEach(b => b.addEventListener('click', () => doScroll(b.dataset.scroll)));
  const gu = $('#gearUpgrade'); if (gu) gu.addEventListener('click', () => { doUpgrade(); renderGearTab(body); });
  const up = $('#usePotion'); if (up) up.addEventListener('click', () => { if (GAME.items.potion <= 0) { toast('물약이 없어요'); return; } if (player.hp >= player.maxHp) { toast('이미 체력이 가득해요'); return; } GAME.items.potion--; player.hp = Math.min(player.maxHp, player.hp + 50); updateHpUI(); Sfx.rest(); toast('🧪 HP +50 회복!'); renderGearTab(body); saveGame(); });
  const us = $('#useSnack'); if (us) us.addEventListener('click', () => { if (GAME.items.snack <= 0) { toast('간식이 없어요'); return; } GAME.items.snack--; GAME.buffs.dmgT = 30; Sfx.gem(); toast('🍓 30초 공격력 +20%!'); renderGearTab(body); saveGame(); });
  const uc = $('#useCharm'); if (uc) uc.addEventListener('click', () => { if (GAME.items.charm <= 0) { toast('부적이 없어요'); return; } GAME.items.charm--; GAME.buffs.charmT = 60; Sfx.gem(); toast('🍀 60초 동안 Shiny 확률 x3!'); renderGearTab(body); saveGame(); });
  const ups = $('#usePetSnack'); if (ups) ups.addEventListener('click', () => { feedMainPet(); renderGearTab(body); });
}

function renderLifeTab(body){
  const tier = (GAME.house && GAME.house.tier) || 0; const ti = V6L.HOUSE_TIERS[tier]; const nx = V6L.HOUSE_TIERS[tier + 1];
  let h = '<div class="msec-title">🏠 내 집 — ' + ti.name + '</div><div class="mrow">';
  h += nx ? '<button type="button" class="mbtn" id="lifeHouseUp">🏗️ ' + nx.name + ' 업그레이드 (' + nx.cost + '🪙)</button>' : '<span class="mnote-inline">👑 최고급 저택 완성!</span>';
  h += '<span class="mnote-inline">트로피 진열 ' + ti.trophies + '칸</span></div>';
  // 텃밭
  h += '<div class="msec-title">🌱 내 텃밭 — 씨앗 고르기 &amp; 밭 상태</div><div class="farm-seed-row">';
  V6L.CROPS.forEach(c => { h += '<button type="button" class="cr-chip' + (FARM.selected === c.id ? ' on' : '') + '" data-farm-select="' + c.id + '">' + ic(c.id, 18) + '<span>' + c.name + ' (' + (GAME.seeds[c.id] || 0) + ')</span></button>'; });
  h += '</div><div class="mrow">';
  V6L.CROPS.forEach(c => { h += '<button type="button" class="mbtn ghost" data-buyseed="' + c.id + '">🌱 ' + c.name + ' 씨앗 ' + c.seedPrice + '🪙</button>'; });
  h += '</div><div class="farm-list">';
  GAME.farm.forEach((f, i) => {
    const def = f.crop ? V6L.CROP_BY[f.crop] : null;
    const st = def ? (f.grow >= def.grow ? '🧺 수확 가능!' : f.watered ? '💧 물 줌 · 자라는 중 ' + Math.round(f.grow / def.grow * 100) + '%' : '🌱 자라는 중 ' + Math.round(f.grow / def.grow * 100) + '%') : '⬜ 빈 밭';
    h += '<div class="farm-cell' + (def && f.grow >= def.grow ? ' ready' : '') + '"><span class="fc-main">' + (def ? ic(f.crop, 18) + ' ' + def.name : '🟫 빈 밭') + ' <small>' + st + '</small></span><button type="button" class="mbtn ghost" data-farm-act="' + i + '">' + (!def ? '심기' : f.grow >= def.grow ? '수확!' : f.watered ? '기다리기' : '물주기!') + '</button></div>';
  });
  h += '</div><div class="mnote">수확한 작물은 요리(전투 버프)·펫 간식·판매로 이어집니다. 황금 호박·달빛 허브·연못 희귀 어종(황금 잉어·달빛 장어)은 강력한 요리 재료! 보유 재료는 가방 탭에서 확인하세요.</div>';
  // 꾸미기
  h += '<div class="msec-title">🎨 마당 · 실내 꾸미기</div><div class="decor-list">';
  V6L.DECOR.forEach(d => { const on = !!(GAME.decorPlaced && GAME.decorPlaced[d.id]); const owned = !!(GAME.decorOwned && GAME.decorOwned[d.id]); h += '<div class="decor-cell' + (on ? ' on' : '') + '"><span>' + ic(d.id, 20) + ' <b>' + d.name + '</b><small>' + d.desc + ' · ' + (owned ? '보유' : d.cost + '🪙') + '</small></span><button type="button" class="mbtn' + (on ? ' ghost' : '') + '" data-decor="' + d.id + '">' + (on ? '치우기' : owned ? '배치' : '구매·배치') + '</button></div>'; });
  h += '</div>';
  // 제작
  h += '<div class="msec-title">🔨 작업대 제작</div><div class="recipe-list">';
  V6L.RECIPES.forEach(r => {
    const locked = r.need && !(GAME.story.flags && GAME.story.flags[r.need]);
    const costTxt = Object.keys(r.cost).map(k => (V6L.ITEM_NAME[k] || k) + '×' + r.cost[k] + ' (' + (k === 'berry' ? GAME.berries : GAME.crops[k] != null ? GAME.crops[k] : (GAME.loot[k] || 0)) + ')').join(' · ');
    h += '<div class="recipe-cell' + (locked ? ' locked' : '') + '"><span>' + ic(r.out, 20) + ' <b>' + r.name + '</b><small>' + (locked ? '🔒 양파 마법사를 도와야 해금' : costTxt) + '</small></span><button type="button" class="mbtn" data-craft="' + r.id + '"' + (locked ? ' disabled' : '') + '>제작</button></div>';
  });
  h += '</div><div class="msec-title">🍳 모닥불 요리 (전투 버프)</div><div class="recipe-list">';
  V6L.COOKS.forEach(c => {
    const locked = c.need && !(GAME.story.flags && GAME.story.flags[c.need]);
    const costTxt = Object.keys(c.cost).map(k => (V6L.ITEM_NAME[k] || k) + '×' + c.cost[k] + ' (' + ((k === 'berry' ? GAME.berries : (GAME.crops[k] != null ? GAME.crops[k] : 0)) || 0) + ')').join(' · ');
    const ready = !locked && costAvailable(c.cost);
    h += '<div class="recipe-cell' + (locked ? ' locked' : '') + (ready ? ' ready' : '') + '"><span>' + ic(c.cost ? Object.keys(c.cost)[0] : 'item', 18) + ' <b>' + c.name + '</b><small>' + (locked ? '🔒 ' + (c.need === 'ch2' ? '2장' : '3장') + ' 클리어 보상으로 해금' : costTxt + ' → ' + c.text) + '</small></span><button type="button" class="mbtn" data-cook="' + c.id + '"' + (locked ? ' disabled' : '') + '>요리</button></div>';
  });
  h += '</div>';
  // 낚시 도감
  h += '<div class="msec-title">🎣 달빛 연못 낚시 도감</div><div class="fish-row">';
  V6L.FISH.forEach(f => { const n = (GAME.fishCaught && GAME.fishCaught[f.id]) || 0; h += '<span class="fish-chip' + (n ? ' on' : '') + '">' + ic(f.id, 16) + ' ' + f.name + ' <b>' + (n ? '×' + n : '?') + '</b></span>'; });
  h += '</div><div class="mnote">연못가에서 「낚시!」 → 「!」가 뜨면 탭 → 리듬 바가 청록 존에 닿을 때 한 번 더 탭! PERFECT면 코인 1.5배 + 황금 잉어·달빛 장어 재료 드롭!</div>';
  // 시즌 패스
  const sdef = V6S ? V6S.get(seasonId) : null;
  if (sdef) {
    h += '<div class="msec-title">🎫 ' + sdef.name + ' 시즌 패스</div><div class="pass-list">';
    sdef.pass.forEach(m => { const pg = (GAME.pass.prog && GAME.pass.prog[m.id]) || 0; const claimed = GAME.pass.claimed && GAME.pass.claimed.indexOf(m.id) >= 0; const rw = Object.keys(m.reward).map(k => ({ coins: '🪙', stones: '💎', orbs: '🔮', berries: '🍓' }[k] || k) + '+' + m.reward[k]).join(' '); h += '<div class="recipe-cell' + (pg >= m.goal ? ' ready' : '') + '"><span>' + m.icon + ' <b>' + m.label + '</b><small>' + Math.min(pg, m.goal) + '/' + m.goal + ' · 보상 ' + rw + '</small></span><button type="button" class="mbtn' + (claimed ? ' ghost' : '') + '" data-pass="' + m.id + '"' + (claimed || pg < m.goal ? ' disabled' : '') + '>' + (claimed ? '완료' : '보상') + '</button></div>'; });
    h += '</div>';
  }
  h += '<div class="mrow"><button type="button" class="mbtn ghost" id="lifePhotoBtn">📸 사진 모드 (UI 숨기기)</button><button type="button" class="mbtn ghost" id="lifeCreatorBtn">✨ 캐릭터 꾸미기</button></div>';
  body.innerHTML = h;
  const hu = $('#lifeHouseUp'); if (hu) hu.addEventListener('click', () => { upgradeHouse(); renderLifeTab(body); });
  body.querySelectorAll('[data-farm-select]').forEach(b => b.addEventListener('click', () => { FARM.selected = b.dataset.farmSelect; Sfx.click(); renderLifeTab(body); }));
  body.querySelectorAll('[data-buyseed]').forEach(b => b.addEventListener('click', () => { buySeed(b.dataset.buyseed); renderLifeTab(body); }));
  body.querySelectorAll('[data-farm-act]').forEach(b => b.addEventListener('click', () => { farmAction(+b.dataset.farmAct); renderLifeTab(body); }));
  body.querySelectorAll('[data-decor]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.decor; placeDecor(id, !(GAME.decorPlaced && GAME.decorPlaced[id])); renderLifeTab(body); }));
  body.querySelectorAll('[data-craft]').forEach(b => b.addEventListener('click', () => { craftItem(b.dataset.craft); renderLifeTab(body); }));
  body.querySelectorAll('[data-cook]').forEach(b => b.addEventListener('click', () => { cookItem(b.dataset.cook); renderLifeTab(body); }));
  body.querySelectorAll('[data-pass]').forEach(b => b.addEventListener('click', () => { claimPassMission(b.dataset.pass); renderLifeTab(body); }));
  const pb = $('#lifePhotoBtn'); if (pb) pb.addEventListener('click', () => { closeMenu(); setPhotoMode(true); toast('📸 사진 모드 — HUD를 숨겼어요. 오른쪽 위 ✕로 종료'); });
  const cb = $('#lifeCreatorBtn'); if (cb) cb.addEventListener('click', () => { closeMenu(); openCreator(false); });
}

function rarityTableHTML(){
  const rows = LOOT_RARITY.map(r => '<tr><td><i class="rt-dot" style="background:' + r.hex + ';box-shadow:0 0 8px ' + r.hex + '"></i>' + r.name + '</td><td>' + r.weightNormal + '%</td><td>' + r.weightShiny + '%</td><td>' + r.weightBoss + '%</td><td>' + r.desc + '</td></tr>').join('');
  return '<div class="msec-title">💎 등급표 — 드랍 광선 색 &amp; 확률</div><table class="rarity-table"><thead><tr><th>등급 · 광선</th><th>일반몹</th><th>황금</th><th>보스</th><th>주요 드랍</th></tr></thead><tbody>' + rows + '</tbody></table><div class="mnote">몬스터·보스 처치 시 빛나는 구슬이 튀어 오르며 가까이 가면 자동 흡수됩니다. 일반몹도 2.5% 확률로 전설/신화가 터져요! 보스와 황금 변종은 더 좋은 등급표를 굴립니다.</div>';
}
function renderGuideTab(body){
  const sec = (title, rows) => '<div class="msec-title">' + title + '</div><ul class="guide-list">' + rows.map(r => '<li>' + r + '</li>').join('') + '</ul>';
  let h = '';
  h += sec('🕹️ 조작', [
    '왼쪽 스틱: 이동 · 오른쪽 버튼: 공격(3연격)·구르기·점프·도발',
    '두 손가락 벌리기 = 줌인 · 오므리기 = 줌아웃 · 한 손가락 드래그 = 시점 회전',
    '구르기 직후 적 공격을 피하면 「저스트 대시」 — 0.3초 슬로우 + 확정 CRIT 창!',
    '공격 후딜 중 구르기로 대시 캔슬 가능 · 달리기 바람·먼지'
  ]);
  h += sec('⚔️ 전투 · 장비', [
    '연격 5 / 10 / 20 HIT마다 가속·화력 티어 상승 (유지 2.8초)',
    '3D 무기 강화: +1~3 은빛 → +4~6 황금 → +7~9 불꽃·번개',
    '강화 주문서: 일반(+3까지 안전) / 축복(하락 방지) / 저주(대박 +2 or -1) / 보호 부적',
    '장비 탭에서 무기·방패·모자·망토 1탭 벗기/입기 · 세트(화염·질풍·수호)',
    '속성: 불·얼음·번개·황금 코인 이펙트 + 펫 시너지'
  ]);
  h += sec('🔮 포획 · 알 · 펫', [
    'HP 35% 이하(보스는 15%) 기절 → 「포획!」 · 황금(Shiny)은 스탯 +25%',
    '알 등급: 일반/고급/희귀/전설/신화 (+황금 중복) — 부화 빛기둥 세레모니',
    '파티 3마리(탱커/원거리/서포터) · 초상화 1탭 메인 교체 · 100% 필살기 「용사단 총공격!」',
    '방치하면 찡얼대기 · 심하면 배신! 간식·꿀밤·쓰담으로 달래기 「죄송해요 ㅠㅠ」',
    '거대 펫(드래곤·예티·바위 거인)은 「🐲 타기」로 탑승 질주!'
  ]);
  h += sec('🏡 생활', [
    '집: 오두막 → 초가집 → 이층집 → 황금 저택 (트로피 칸 확장)',
    '텃밭: 씨앗 심기 → 물주기 → 수확 → 요리·간식·판매',
    '꾸미기: 분수대·가로등·울타리·꽃밭·벤치·동상 / 러그·책장·트로피',
    '달빛 연못 낚시(! 타이밍) · 사진 모드 · 정오 우물 소원 · 밤 비밀 바위문'
  ]);
  h += sec('🍃 시즌 · 🌐 멀티 · 🎁 드랍', [
    '시즌 4종(봄 벚꽃·여름 해변·가을 할로윈·겨울 크리스마스) — 하늘·파티클·장식·한정몹·패스 전환',
    '멀티 메뉴: 방 만들기(4자리 코드) / 코드·초대링크 입장 · 감정표현·채팅 · 원격엔 대표 펫 1마리',
    '몬스터 처치 시 등급 광선(일반·고급·희귀·전설·신화) — 도감 탭 등급표 참고',
    '월드 이벤트: 황금 별똥별 · 도둑 떼 · 무지개 안개(Shiny ×5)'
  ]);
  h += '<div class="mnote">히든: 설정 탭 버전(v6.0.0)을 5번 탭 → PIN 7777 = 관리자 모드 · 3번 도발하면 몬스터가 춤춰요!</div>';
  body.innerHTML = h;
}

/* ================================================================
   v7.1 MODULE — 그래픽 프리셋 · 직업 스킬 16종 · 황금 알 훔치기 · 채팅 필 · 풀스크린 · 오프닝 컷신 · 원경 세계
   ================================================================ */
function detectGfx(){
  try {
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (cores <= 4 || mem <= 3) return 'low';
    return 'mid';
  } catch (e) { return 'mid'; }
}
function applyGfxQuality(){
  const q = GAME.gfx || 'mid';
  const dpr = window.devicePixelRatio || 1;
  const pr = q === 'low' ? 1.0 : q === 'high' ? Math.min(dpr, 2.0) : Math.min(dpr, 1.5);
  GFX.pixelRatio = pr; try { renderer.setPixelRatio(pr); } catch (e) {}
  const shadows = q !== 'low';
  GFX.shadows = shadows; renderer.shadowMap.enabled = shadows; sun.castShadow = shadows;
  try { renderer.shadowMap.type = q === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; } catch (e) {}
  const bs = q === 'high' ? 48 : 34;
  try {
    if (sun.shadow) {
      sun.shadow.camera.left = -bs; sun.shadow.camera.right = bs; sun.shadow.camera.top = bs; sun.shadow.camera.bottom = -bs; sun.shadow.camera.updateProjectionMatrix();
      const ms = q === 'low' ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
  } catch (e) {}
  if (pollen) {
    pollen.visible = q !== 'low';
    try { pollen.geometry.setDrawRange(0, q === 'low' ? 0 : q === 'high' ? 300 : 220); } catch (e) {}
  }
  cloudSprites.forEach((c, i) => { c.visible = i < (q === 'low' ? 4 : q === 'high' ? 16 : 8); });
  const farHills = scene.getObjectByName('v7_far_hills'); if (farHills) farHills.visible = q !== 'low';
  try { scene.traverse(o => { if (o.material && o.userData !== undefined) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m && m.needsUpdate !== undefined) m.needsUpdate = true; }); } }); } catch (e) {}
  if (scene.fog) { const nearBase = q === 'low' ? 3.6 : q === 'high' ? 4.4 : 4.0; scene.fog.near = clamp(cam.dist * nearBase, 46, 150); scene.fog.far = clamp(cam.dist * (q === 'low' ? 9 : 12.5), 195, 430); }
  const hd = $('#hud'); if (hd) hd.dataset.gfx = q;
  return q;
}
function setGfx(q){
  GAME.gfx = (q === 'low' || q === 'high') ? q : 'mid';
  applyGfxQuality(); saveGame();
  toast('🎚️ 그래픽 사양: ' + ({ low: '낮음', mid: '보통', high: '높음' }[GAME.gfx]) + (GAME.gfx === 'low' ? ' (그림자·꽃가루 끔)' : GAME.gfx === 'high' ? ' (고해상도·그림자 확장)' : ''));
  return GAME.gfx;
}

/* ---------------- v7 원경 세계: 능선 링 + 추가 구름 + 숲 링 ---------------- */
const V72JETS = [];
function buildV72VillageExtras(){
  try {
    // ---- 중앙 분수대 (광장 0,0) ----
    const fg = new THREE.Group(); fg.position.set(0, 0, 0);
    const stoneM = new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.92, color: 0xd6cbb2 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.92, 0.52, 24), stoneM); basin.position.y = 0.26; basin.castShadow = true; basin.receiveShadow = true; fg.add(basin);
    const rimT = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.13, 8, 28), stoneM); rimT.rotation.x = Math.PI / 2; rimT.position.y = 0.52; rimT.castShadow = true; fg.add(rimT);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), new THREE.MeshStandardMaterial({ color: 0x2fb4d0, roughness: 0.06, metalness: 0.45, emissive: 0x0d4a66, emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.44; fg.add(water);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 1.3, 12), stoneM); pillar.position.y = 1.05; pillar.castShadow = true; fg.add(pillar);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.34, 0.28, 18), stoneM); bowl.position.y = 1.8; bowl.castShadow = true; fg.add(bowl);
    const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(0.76, 20), new THREE.MeshStandardMaterial({ color: 0x6fd8f0, emissive: 0x1a6f8a, emissiveIntensity: 0.55, roughness: 0.06, metalness: 0.45, transparent: true, opacity: 0.88 })); bowlWater.rotation.x = -Math.PI / 2; bowlWater.position.y = 1.95; fg.add(bowlWater);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc23a, emissiveIntensity: 0.9, roughness: 0.28, metalness: 0.5 })); orb.position.y = 2.16; fg.add(orb);
    const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x9fe0ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); fglow.position.y = 1.3; fglow.scale.setScalar(3.4); fg.add(fglow);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: 0xcfefff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.set(Math.cos(a) * 0.5, 1.95, Math.sin(a) * 0.5); sp.scale.setScalar(0.22); fg.add(sp);
      V72JETS.push({ sp, a, ph: k * 0.37 });
    }
    world.add(fg); CIRCLES.push({ x: 0, z: 0, r: 2.0 });

    // ---- 가로등 8개 (광장 테두리) ----
    const poleM = new THREE.MeshStandardMaterial({ color: 0x3b3027, roughness: 0.7, metalness: 0.35 });
    const lampM = new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffb347, emissiveIntensity: 1.4, roughness: 0.4, metalness: 0 });
    [0.5, 1.05, 2.1, 2.65, -0.5, -1.05, -2.1, -2.65].forEach(a => {
      const lx = Math.cos(a) * 11.4, lz = Math.sin(a) * 11.4;
      const g = new THREE.Group(); g.position.set(lx, 0, lz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.3, 8), poleM); base.position.y = 0.15; base.castShadow = true; g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.9, 8), poleM); pole.position.y = 1.6; pole.castShadow = true; g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.07), poleM); arm.position.set(a > 0 ? -0.22 : 0.22, 3.02, 0); arm.rotation.z = a > 0 ? 0.35 : -0.35; g.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.3), lampM); head.position.set(a > 0 ? -0.44 : 0.44, 2.96, 0); g.add(head);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 4), poleM); cap.position.set(a > 0 ? -0.44 : 0.44, 3.24, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
      const gls = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); gls.position.set(a > 0 ? -0.44 : 0.44, 2.96, 0); gls.scale.setScalar(1.7); g.add(gls);
      lanternGlows.push({ sp: gls, base: 0.32 });
      world.add(g); CIRCLES.push({ x: lx, z: lz, r: 0.28 });
    });

    // ---- 벤치 4개 (분수 주변) ----
    [[3.6, 3.2, -0.72], [-3.6, 3.2, 0.72], [3.6, -3.2, 2.42], [-3.6, -3.2, -2.42]].forEach(b => placeStatic('props', 'bench', b[0], b[1], { rotY: b[2], collide: 0.85 }));

    // ---- 시장 노점·수레·나무상자·통 ----
    placeStatic('props', 'stall_empty', -9.6, 8.8, { rotY: 1.15, collide: 1.1 });
    placeStatic('props', 'stall_cart_empty', 10.2, 9.4, { rotY: -1.0, collide: 1.3 });
    placeStatic('props', 'table_large', -9.4, -9.2, { rotY: 0.5, collide: 1.0 });
    placeStatic('props', 'barrel', -8.2, -8.6, { rotY: 0.4, collide: 0.45 });
    placeStatic('props', 'barrel', -10.4, -8.4, { rotY: 1.3, collide: 0.45 });
    placeStatic('props', 'crate_wooden', -8.6, 9.8, { rotY: 0.5, collide: 0.5 });
    placeStatic('props', 'bucket_wooden_1', 9.2, 8.4, { rotY: 0.8 });
    placeStatic('props', 'farm_crate_apple', 9.8, 10.6, { rotY: -0.3 });
    placeStatic('props', 'sack', 0, 0, { rotY: 0 }); // (없으면 무시)
    placeStatic('village', 'prop_wagon', 9.4, -9.8, { rotY: -0.7, collide: 1.5 });
    placeStatic('props', 'crate_wooden', 7.8, -9.4, { rotY: 0.2, collide: 0.5 });

    // ---- 꽃밭·화단 (광장 테두리) ----
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU + 0.22;
      if (Math.abs(Math.sin(a)) > 0.94) continue; // 남쪽 입구 제외
      const fx2 = Math.cos(a) * 12.75, fz2 = Math.sin(a) * 12.75;
      placeStatic('nature', (i % 2 ? 'flower_4_group' : 'flower_3_single'), fx2, fz2, { scale: 0.52, rotY: a, sway: 0.03 });
      if (i % 3 === 0) placeStatic('nature', 'bush_common_flowers', Math.cos(a + 0.12) * 13.9, Math.sin(a + 0.12) * 13.9, { scale: 0.62, rotY: a, sway: 0.02 });
    }
    // ---- 바닥 석재 디테일 패치 ----
    [[-6.8, 10.6, 0.4], [6.8, 11.4, -0.3], [-10.8, 1.4, 0.9], [11.2, 1.8, -0.6], [0.6, -11.2, 0.1], [-11.4, -4.4, 0.5], [11.6, -5.2, -0.4]].forEach(f => placeStatic('village', 'floor_uneven_brick', f[0], f[1], { rotY: f[2], y: 0.046 }));

    // ---- 입구 여행 표지판 (4방향) ----
    [[0, 16.2], [-12.2, -12.2], [12.6, -12.0], [-12.8, 10.2]].forEach(sp => {
      const g = new THREE.Group(); g.position.set(sp[0], 0, sp[1]);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 7), new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.9 })); post.position.y = 0.95; post.castShadow = true; g.add(post);
      const boardM = new THREE.MeshStandardMaterial({ color: 0xc9a068, roughness: 0.85 });
      [0.45, 1.15].forEach((y, k) => { const bd = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.07), boardM); bd.position.set(k ? -0.28 : 0.28, y + 0.4, 0.02); bd.rotation.y = k ? 0.5 : -0.35; bd.castShadow = true; g.add(bd); });
      world.add(g); CIRCLES.push({ x: sp[0], z: sp[1], r: 0.3 });
    });

    // ---- 길가 바위·덤불·나무 (마을 밖 링 강화) ----
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * TAU + srange(-0.08, 0.08), r = srange(18.5, 30);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 3.4 && z > 14) continue;            // 남쪽 길
      if (Math.hypot(x + 22, z + 18) < 4) continue;           // 숲 길
      if (Math.hypot(x - 24, z + 20) < 4) continue;           // 유적 길
      if (Math.hypot(x + 22, z - 16) < 4) continue;           // 연못 길
      const roll = srand();
      if (roll < 0.34) placeStatic('nature', srand() < 0.5 ? 'rock_medium_1' : 'rock_medium_2', x, z, { scale: srange(0.7, 1.3), rotY: srange(0, TAU), collide: 0.8, fade: 2.0 });
      else if (roll < 0.7) placeStatic('nature', 'bush_common_flowers', x, z, { scale: srange(0.7, 1.1), rotY: srange(0, TAU), sway: 0.022 });
      else placeStatic('nature', srand() < 0.5 ? 'pine_5' : 'common_tree_1', x, z, { scale: srange(0.9, 1.3), rotY: srange(0, TAU), sway: 0.013, collide: 0.45, fade: 2.6 });
    }

    // ---- 마을 근교 완만한 풀언덕 (지평선 레이어) ----
    try {
      const hillGeo = new THREE.SphereGeometry(1, 14, 9);
      [[34, 30, 8, 1.7, 7], [-34, 30, 8, 1.6, 7], [36, 6, 7, 1.5, 6], [-36, 4, 8, 1.5, 7], [30, -24, 7, 1.4, 6], [-30, -26, 7, 1.4, 6]].forEach(h => {
        // v7.9: 달빛 연못 분지에 걸치는 언덕은 세우지 않고, 남는 언덕은 groundY 지형 목록에 등록해 플레이어가 파묻히지 않게
        if (Math.hypot(h[0] - POND.x, h[1] - POND.z) < Math.max(h[2], h[4]) + POND.r + 3.2) return;
        const m = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ color: 0x5f9c40, roughness: 1 })); m.position.set(h[0], -h[3] * 0.35, h[1]); m.scale.set(h[2], h[3], h[4]); world.add(m);
        const rm = Math.max(h[2], h[4]); TERRAIN_HILLS.push({ x: h[0], z: h[1], sx: h[2], sy: h[3], sz: h[4], y0: -h[3] * 0.35, ry: 0, c: 1, s: 0, rmax2: rm * rm });
      });
    } catch (e) {}
  } catch (e) { console.warn('v72 extras', e); }
}

function buildV7WorldExtras(){
  try {
    // 원경 능선 링 (반경 165~320, 낮은 언덕 실루엣 — 수평선이 '원판 끝'이 아니라 언덕으로)
    const g = new THREE.Group(); g.name = 'v7_far_hills';
    const hillCols = [0x4f7a5e, 0x5a8a66, 0x6b9a70, 0x7aa87b, 0x8ab388];
    for (let ring = 0; ring < 2; ring++) {
      const R = ring === 0 ? 170 : 240;
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU + ring * 0.12 + srange(-0.05, 0.05);
        const rr0 = R + srange(-14, 16);
        const w = srange(26, 52), h = ring === 0 ? srange(10, 24) : srange(18, 40);
        const geo = new THREE.ConeGeometry(w, h, 7, 1);
        const mat = new THREE.MeshStandardMaterial({ color: hillCols[(i + ring * 2) % hillCols.length], roughness: 1, metalness: 0, flatShading: true });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(Math.cos(a) * rr0, h * 0.5 - 1.5, Math.sin(a) * rr0);
        m.scale.set(1.5, 1, srange(0.8, 1.3)); m.rotation.y = srange(0, TAU);
        m.receiveShadow = false; m.castShadow = false;
        g.add(m);
      }
    }
    scene.add(g);
    // 들판/숲 가장자리 나무 추가 링 (r 92~126)
    const types = ['pine_5', 'common_tree_5', 'pine_1', 'common_tree_3'];
    for (let i = 0; i < 44; i++) {
      const a = i / 44 * TAU + srange(-0.05, 0.05), r = srange(92, 126);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 5 && z > 40) continue;
      placeStatic('nature', spick(types), x, z, { scale: srange(1.6, 2.5), rotY: srange(0, TAU) });
    }
    // 구름 8개 추가 (총 16개)
    for (let i = 0; i < 8; i++) {
      const m = new THREE.SpriteMaterial({ map: TEX.cloud, transparent: true, opacity: 0.8, depthWrite: false, fog: false });
      const sp = new THREE.Sprite(m);
      const a = srange(0, TAU), r = srange(110, 230);
      sp.position.set(Math.cos(a) * r, srange(42, 86), Math.sin(a) * r);
      sp.scale.set(srange(60, 110), srange(22, 40), 1);
      sp.userData.spd = srange(0.25, 0.8);
      scene.add(sp); cloudSprites.push(sp);
    }
  } catch (e) {}
}

/* ================================================================
   v7.4 — REAL KayKit UNIFIED WORLD (Medieval Hexagon + Dungeon Remastered, CC0)
   ================================================================ */
const GROUND_AUDIT = [];
const ROOM_DOORS = [
  { kind: 'house',   x: 0,     z: -12.2, label: '🏠 내 집 들어가기!' },
  { kind: 'shop',    x: 17.9,  z: 16.4,  label: '🛒 상점 들어가기!' },
  { kind: 'forge',   x: 22.0,  z: 4.4,   label: '🔨 대장간 들어가기!' },
  { kind: 'dungeon', x: 31.0,  z: -19.5, label: '🕳️ 고대 던전 들어가기!' },
  { kind: 'tavern',  x: -22.6, z: -0.6,  label: '🍳 보물 쿡 주방 들어가기!' }
];
let tavernRefs = null;
function kkPlace(parent, name, x, z, opts){
  opts = opts || {};
  const gltf = LIB.kk[name]; if (!gltf) return null;
  const g = new THREE.Group(); const m = cloneModel(gltf);
  if (opts.scale) m.scale.setScalar(opts.scale);
  if (opts.ry) m.rotation.y = opts.ry;
  g.add(m); g.position.set(x, opts.y || 0, z); if (opts.rotY) g.rotation.y = opts.rotY;
  (parent || world).add(g);
  g.updateMatrixWorld(true);
  if (!opts.noGround) {
    const box = new THREE.Box3().setFromObject(g);
    g.position.y += (opts.y || 0) - box.min.y;
    g.updateMatrixWorld(true);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = opts.noShadow ? false : true; o.receiveShadow = true; o.frustumCulled = false; } });
  if (opts.collide) CIRCLES.push({ x, z, r: opts.collide });
  if (opts.fade) registerFadeable(g, opts.fade === true ? 2.4 : +opts.fade);
  if (opts.sway) SWAY.push({ obj: g, amp: opts.sway, speed: 1.25 + Math.random() * 0.7, phase: Math.random() * TAU });
  if (opts.audit !== false && !opts.noGround) GROUND_AUDIT.push({ name: (parent === world ? 'world:' : 'room:') + name, g });
  return g;
}
function catPlace(parent, cat, name, x, z, opts){
  opts = opts || {};
  const gltf = LIB[cat] && LIB[cat][name]; if (!gltf) return null;
  const g = new THREE.Group(); const m = cloneModel(gltf);
  if (opts.scale) m.scale.setScalar(opts.scale);
  if (opts.ry) m.rotation.y = opts.ry;
  g.add(m); g.position.set(x, opts.y || 0, z); if (opts.rotY) g.rotation.y = opts.rotY;
  (parent || world).add(g);
  g.updateMatrixWorld(true);
  if (!opts.noGround) { const box = new THREE.Box3().setFromObject(g); g.position.y += (opts.y || 0) - box.min.y; g.updateMatrixWorld(true); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = opts.noShadow ? false : true; o.receiveShadow = true; o.frustumCulled = false; } });
  if (opts.collide) CIRCLES.push({ x, z, r: opts.collide });
  if (opts.audit !== false && !opts.noGround && parent === world) GROUND_AUDIT.push({ name: 'hall:' + name, g });
  return g;
}
function makeTextSprite(text, color){
  try {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = '700 30px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(18,24,34,.78)'; const w = Math.min(248, x.measureText(text).width + 34);
    x.beginPath(); x.roundRect((256 - w) / 2, 12, w, 40, 20); x.fill();
    x.strokeStyle = 'rgba(240,242,246,.62)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = color || '#F2F4F7'; x.fillText(text, 128, 33);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
    sp.scale.set(2.2, 0.55, 1); sp.renderOrder = 8; return sp;
  } catch (e) { return null; }
}
function buildKayKitWorld(){
  try {
    // ---- 마을 랜드마크 (KayKit Medieval Hexagon, 초록 팩션 — 기존 마을 팔레트와 통일) ----
    const _wm = kkPlace(world, 'building_windmill_green', -25.5, 4.4, { scale: 4.4, rotY: 1.35, collide: 2.4, fade: 3.0 });
    if (_wm) { const _fan = _wm.getObjectByName('building_windmill_top_fan_green'); if (_fan) WINDMILLS.push({ node: _fan, speed: 0.95 }); }
    kkPlace(world, 'building_blacksmith_green', 24.5, 5.0, { scale: 3.9, rotY: -1.77, collide: 2.7, fade: 2.8 });
    kkPlace(world, 'building_market_green', 19.5, 18.2, { scale: 4.0, rotY: -2.32, collide: 3.0, fade: 3.0 });
    kkPlace(world, 'building_tavern_green', -26.2, -4.2, { scale: 4.2, rotY: 1.42, collide: 2.5, fade: 2.8 });
    kkPlace(world, 'building_well_green', -10.8, 13.6, { scale: 2.7, rotY: 0.4, collide: 1.2 });
    kkPlace(world, 'building_castle_green', 53.5, 10.5, { scale: 4.2, rotY: -0.4, collide: 4.4 });
    kkPlace(world, 'building_lumbermill_green', -34.0, -9.5, { scale: 3.8, rotY: 1.1, collide: 2.5, fade: 2.8 });
    // 마을 뒤성벽 + 중앙 성문 (스카이라인 프레임)
    [-13.2, -8.4, -3.6, 3.6, 8.4, 13.2].forEach(x => kkPlace(world, 'wall_straight', x, -25.6, { scale: 2.4, collide: 1.9 }));
    kkPlace(world, 'wall_straight_gate', 0, -25.6, { scale: 2.4, collide: 1.7 });
    kkPlace(world, 'wall_corner_a_gate', -17.4, -25.6, { scale: 2.4, rotY: 0 });
    kkPlace(world, 'wall_corner_a_gate', 17.4, -25.6, { scale: 2.4, rotY: Math.PI });
    // 소품: 천막·무기대·깃발·손수레·건초 상자·부대
    kkPlace(world, 'tent', 8.2, 22.4, { scale: 3.2, rotY: 0.4, collide: 0.9 });
    kkPlace(world, 'weaponrack', 21.4, 8.6, { scale: 4.2, rotY: -1.0, collide: 0.35 });
    kkPlace(world, 'flag_green', 16.6, 20.6, { scale: 4.4, rotY: 0.3, sway: 0.055 });
    kkPlace(world, 'flag_green', 22.8, 16.2, { scale: 4.4, rotY: -0.5, sway: 0.055 });
    kkPlace(world, 'flag_green', -9.0, 15.4, { scale: 4.2, rotY: 0.8, sway: 0.05 });
    kkPlace(world, 'wheelbarrow', 15.2, 15.2, { scale: 2.6, rotY: 1.1, collide: 0.4 });
    kkPlace(world, 'crate_a_big', 22.2, 12.8, { scale: 3.4, rotY: 0.5, collide: 0.55 });
    kkPlace(world, 'sack', 16.9, 18.6, { scale: 3.0, rotY: 0.2 });
    kkPlace(world, 'tree_single_a', 20.6, 22.8, { scale: 4.4, rotY: 0.7, collide: 0.45, sway: 0.012 });
    kkPlace(world, 'tree_single_a', -29.4, 10.2, { scale: 4.8, rotY: 2.1, collide: 0.45, sway: 0.012 });
    kkPlace(world, 'hills_a_trees', 66, -24, { scale: 16, rotY: 0.4, audit: true });
    kkPlace(world, 'hills_a_trees', -64, 34, { scale: 15, rotY: 1.9 });
    kkPlace(world, 'hills_a_trees', -58, -44, { scale: 14, rotY: 3.1 });
    // ---- 고대 던전 입구 (유적가 — KayKit Dungeon Remastered) ----
    const dg = new THREE.Group(); dg.position.set(31.0, 0, -22.6); world.add(dg);
    kkPlace(dg, 'wall_doorway', 0, 0, { scale: 1.35, rotY: 0, collide: 1.0 });
    kkPlace(dg, 'wall', -3.1, 0, { scale: 1.35, rotY: 0 });
    kkPlace(dg, 'wall', 3.1, 0, { scale: 1.35, rotY: 0 });
    kkPlace(dg, 'floor_tile_large', 0, 1.8, { scale: 1.0, noGround: true, y: 0.01 });
    kkPlace(dg, 'torch_lit', -1.5, 1.0, { scale: 1.5 });
    kkPlace(dg, 'torch_lit', 1.5, 1.0, { scale: 1.5 });
    const dglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x9fe6ff, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
    dglow.position.set(31.0, 2.2, -21.9); dglow.scale.setScalar(3.4); world.add(dglow); lanternGlows.push({ sp: dglow, base: 0.3 });
  } catch (e) { console.warn('kaykit world', e); }
}
/* v7.6 해골 군주 황혼 묘지 — KayKit Halloween Bits (호박·철문·비석·관·가을 나무) */
function buildHalloweenZone(){
  try {
    const HALL = [
      ['arch_gate', 30.6, -33.5, 1.15, 1.9, {}],
      ['crypt', 44.8, -38.8, 1.25, -0.75, { collide: 2.0 }],
      ['coffin_decorated', 37.0, -42.6, 0.9, 0.25, { collide: 1.0 }],
      ['coffin', 41.2, -41.4, 0.95, -0.4, { collide: 1.0 }],
      ['coffin', 45.9, -32.4, 0.95, -1.25, { collide: 1.0 }],
      ['grave_a', 35.4, -39.9, 0.95, 0.3, { collide: 0.8 }],
      ['grave_b', 38.2, -40.6, 0.95, -0.2, { collide: 0.8 }],
      ['gravestone', 41.4, -36.2, 1.0, 0.9, { collide: 0.6 }],
      ['gravemarker_a', 33.4, -36.2, 1.2, 0.2, { collide: 0.5 }],
      ['grave_a', 46.2, -27.2, 0.95, -1.2, { collide: 0.8 }],
      ['grave_b', 44.3, -20.6, 0.95, -0.5, { collide: 0.8 }],
      ['gravestone', 48.2, -33.6, 1.0, 1.4, { collide: 0.6 }],
      ['pumpkin_orange_jackolantern', 29.8, -25.2, 0.85, 0.3, {}],
      ['pumpkin_orange_jackolantern', 42.4, -29.4, 0.85, -0.5, {}],
      ['pumpkin_yellow_jackolantern', 47.2, -24.6, 0.8, 0.6, {}],
      ['pumpkin_orange', 33.2, -30.6, 0.75, 0.2, {}],
      ['pumpkin_orange_small', 32.1, -29.8, 1.0, 0, {}],
      ['pumpkin_orange_small', 34.3, -30.9, 1.0, 0.6, {}],
      ['pumpkin_orange', 46.3, -38.2, 0.75, 0.8, {}],
      ['pumpkin_yellow', 43.8, -43.4, 0.8, 0.1, {}],
      ['pumpkin_yellow_small', 44.9, -43.0, 1.0, 0, {}],
      ['pumpkin_orange_small', 30.0, -34.6, 1.0, 0, {}],
      ['tree_dead_large_decorated', 49.6, -40.2, 1.25, 0.4, { sway: 0.02 }],
      ['tree_dead_large', 29.8, -42.2, 1.2, 1.2, { sway: 0.02 }],
      ['tree_dead_medium', 47.8, -21.0, 1.25, 2.2, { sway: 0.03 }],
      ['tree_pine_orange_large', 41.4, -46.4, 1.35, 0.5, { sway: 0.015 }],
      ['tree_pine_yellow_large', 50.4, -30.2, 1.35, 1.8, { sway: 0.015 }],
      ['tree_pine_orange_medium', 27.6, -38.8, 1.5, 0.9, { sway: 0.02 }],
      ['tree_pine_yellow_medium', 40.6, -17.8, 1.35, 2.6, { sway: 0.02 }],
      ['tree_pine_orange_small', 34.4, -47.2, 1.5, 1.4, { sway: 0.02 }],
      ['fence_gate', 35.3, -19.6, 1.1, 1.15, {}],
      ['fence', 39.2, -19.0, 1.1, 1.15, {}],
      ['fence_broken', 43.1, -18.4, 1.1, 1.25, {}],
      ['fence_pillar', 31.4, -20.2, 1.3, 0, { collide: 0.4 }],
      ['fence_seperate', 47.0, -17.9, 1.1, 1.15, {}],
      ['ribcage', 40.0, -44.8, 0.9, 0.5, { collide: 0.7 }],
      ['skull', 38.6, -39.0, 1.1, 0.4, {}],
      ['bone_a', 34.2, -39.0, 1.2, 0.8, {}],
      ['post_skull', 28.6, -28.8, 1.2, 0.2, { collide: 0.3 }],
      ['post_skull', 46.6, -41.8, 1.1, -0.5, { collide: 0.3 }],
      ['post_lantern', 35.8, -36.0, 1.1, 0.2, { collide: 0.3 }],
      ['post_lantern', 42.0, -27.6, 1.1, -0.3, { collide: 0.3 }],
      ['lantern_standing', 43.9, -36.2, 1.1, 0, {}],
      ['shrine_candles', 44.8, -36.9, 1.0, 0.6, {}],
      ['candle_triple', 35.9, -39.5, 1.2, 0, {}],
      ['plaque_candles', 45.6, -36.4, 1.0, -0.4, {}]
    ];
    HALL.forEach(h => {
      const o = Object.assign({ rotY: h[4] }, h[5]);
      const g = catPlace(world, 'hall', h[0], h[1], h[2], o);
      if (g && o.sway) SWAY.push({ obj: g, amp: o.sway, speed: 1.1 + Math.random() * 0.5, phase: Math.random() * TAU });
      if (g && /jackolantern/.test(h[0])) {
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff9a3a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.copy(g.position); gl.position.y += 0.75; gl.scale.setScalar(2.4); world.add(gl); lanternGlows.push({ sp: gl, base: 0.4 });
      }
    });
    [[29.8, -25.2], [42.4, -29.4], [44.2, -37.5]].forEach(p => { const L = new THREE.PointLight(0xff8a3a, 1.4, 11, 2); L.position.set(p[0], 1.6, p[1]); world.add(L); flickerLights.push({ light: L, base: 1.4, speed: 6.5 }); });
  } catch (e) { console.warn('halloween zone', e); }
}
function roomFloorBase(G, tex, tint, y){
  const base = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.95 }));
  base.position.set(0, -0.32, 2.2); G.add(base);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshStandardMaterial({ map: tex, color: tint || 0xffffff, roughness: 0.88 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = y || 0; floor.receiveShadow = true; G.add(floor);
}
function roomBackWall(G, w, h, d, x, y, z, mat){ const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; G.add(m); return m; }
function buildRooms(){
  try {
    // ================= ① 마을 상점 =================
    {
      const G = new THREE.Group(); G.visible = false; scene.add(G); roomGroups.shop = G;
      const woodMat = new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xd9a86e, roughness: 0.82 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x6a4324, roughness: 0.85 });
      const plaster = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xfff0d2, roughness: 0.95 });
      roomFloorBase(G, TEX.wood, 0xe2b47c);
      const rug = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshStandardMaterial({ color: 0x8a3a34, roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.02, 0.4); G.add(rug);
      roomBackWall(G, 13.6, 4, 0.3, 0, 2, -5.5, plaster); roomBackWall(G, 0.3, 4, 11.3, -6.5, 2, 0, plaster); roomBackWall(G, 0.3, 4, 11.3, 6.5, 2, 0, plaster);
      [-5.2, -1.8, 1.8, 5.2].forEach(x => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), darkWood); b.position.set(x, 1.9, -5.3); G.add(b); });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(13, 0.26, 0.3), darkWood); beam.position.set(0, 3.72, -5.34); G.add(beam);
      // KayKit 선반 3단 × 4열 + 상자·통·금화
      [1.05, 2.0, 2.95].forEach(y => { [-4.2, -1.4, 1.4, 4.2].forEach(x => kkPlace(G, 'shelf_large', x, -5.05, { scale: 1.45, y, noGround: true })); });
      kkPlace(G, 'crates_stacked', -4.7, -3.2, { scale: 0.85, collide: 0 });
      kkPlace(G, 'barrel_large', 5.1, -3.4, { scale: 0.8 });
      kkPlace(G, 'barrel_large', -5.3, -1.2, { scale: 0.75 });
      kkPlace(G, 'trunk_large_a', 4.6, -1.6, { scale: 1.1 });
      kkPlace(G, 'sack', -3.9, -1.4, { scale: 3.2 });
      kkPlace(G, 'sack', -3.6, -0.9, { scale: 3.0, rotY: 0.7 });
      kkPlace(G, 'table_medium', 0, -2.9, { scale: 1.15 });
      kkPlace(G, 'coin_stack_medium', -0.6, -2.7, { y: 1.16, noGround: true, scale: 0.9 });
      kkPlace(G, 'candle_lit', 0.6, -2.8, { y: 1.16, noGround: true, scale: 0.7 });
      // 상인 노리스 (3D 모델 + 이름표)
      try {
        const tpl = LIB.heroes.mage; if (tpl) {
          const m = cloneModel(tpl); m.scale.setScalar(0.62); const bx = new THREE.Box3().setFromObject(m); m.position.y = -bx.min.y;
          m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; if (!/^(skin|face|hair)$/i.test(o.material.name || '')) o.material.color.lerp(new THREE.Color('#e8b86a').convertSRGBToLinear(), 0.35); } } });
          const g = new THREE.Group(); g.add(m); g.position.set(0, 0, -3.5); G.add(g);
          const mx = new THREE.AnimationMixer(m); const clips = tpl.animations || []; const idle = clips.find(c => /^Idle$/i.test(c.name)) || clips[0]; if (idle) mx.clipAction(idle).play();
          roomMixers.push({ mixer: mx, room: 'shop' });
          const lb = makeTextSprite('상인 노리스 · 🛒'); if (lb) { lb.position.set(0, 2.35, -3.5); G.add(lb); }
        }
      } catch (e) {}
      const cream = new THREE.MeshStandardMaterial({ color: 0xffdca0, roughness: 0.85 });
      [[-0.2, 4.55], [0.2, 4.55], [-0.2, 5.0], [0.2, 5.0]].forEach(p => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), new THREE.MeshBasicMaterial({ color: 0xffe6b0 })); w.position.set(p[0] * 4, p[1], -5.32); G.add(w); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 0.08), darkWood); fr.position.set(p[0] * 4, p[1], -5.36); G.add(fr); });
      // 출입문 + 발광 매트
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.18), woodMat); door.position.set(0, 1.4, 5.28); G.add(door);
      const matExit = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })); matExit.rotation.x = -Math.PI / 2; matExit.position.set(0, 0.04, 4.2); G.add(matExit);
      const dglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe2a0, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending })); dglow.position.set(0, 1.4, 5.0); dglow.scale.setScalar(2.4); G.add(dglow);
      const fill = new THREE.PointLight(0xffd9a0, 1.35, 20, 2); fill.position.set(1.4, 2.8, 1.4); G.add(fill);
      const lamp = new THREE.PointLight(0xffc070, 1.0, 13, 2); lamp.position.set(-0.4, 2.4, -3.4); G.add(lamp);
      ROOM_HOTSPOTS.shop = [
        { id: 'shop', x: 0, z: -1.9, label: '🛒 상점 열기!', r: 2.4 },
        { id: 'exit', x: 0, z: 4.2, label: '나가기!', r: 1.9 }
      ];
    }
    // ================= ② 대장간 =================
    {
      const G = new THREE.Group(); G.visible = false; scene.add(G); roomGroups.forge = G;
      const stoneMat = new THREE.MeshStandardMaterial({ map: TEX.stone, color: 0xb8b0a2, roughness: 0.95 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x4a321c, roughness: 0.88 });
      roomFloorBase(G, TEX.stone, 0x9a948a, 0.005);
      // KayKit 던전 석벽 3면 (4×4 타일) + 아치 중앙
      [-4, 0, 4].forEach(x => kkPlace(G, x === 0 ? 'wall_arched' : 'wall', x, -5.9, { scale: 1.0, rotY: 0 }));
      [-4.0, 0, 4.0].forEach(z => { kkPlace(G, 'wall', -6.2, z, { scale: 1.0, rotY: Math.PI / 2 }); kkPlace(G, 'wall', 6.2, z, { scale: 1.0, rotY: -Math.PI / 2 }); });
      kkPlace(G, 'pillar', -5.0, -4.4, { scale: 0.95 }); kkPlace(G, 'pillar', 5.0, -4.4, { scale: 0.95 });
      // 화로 (아치 안쪽 불꽃)
      const fr = new THREE.Group(); fr.position.set(0, 0, -5.1); G.add(fr);
      const fBase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.5, 1.0), new THREE.MeshStandardMaterial({ color: 0x35302b, roughness: 0.9 })); fBase.position.y = 0.75; fr.add(fBase);
      const fHole = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.2), new THREE.MeshBasicMaterial({ color: 0x1a0a04 })); fHole.position.set(0, 0.7, 0.48); fr.add(fHole);
      const fFire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.15, 8), new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); fFire.position.set(0, 0.72, 0.55); fr.add(fFire);
      const fGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffa040, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); fGlow.position.set(0, 0.95, 0.66); fGlow.scale.setScalar(3.0); fr.add(fGlow);
      const fLight = new THREE.PointLight(0xff8a3a, 2.4, 16, 2); fLight.position.set(0, 1.2, 1.1); fr.add(fLight); flickerLights.push({ light: fLight, base: 2.4, speed: 11 });
      // 모루·무기대·방패 장식
      try { const _anv = LIB.cook.stove_single || LIB.kk.crate_a_big; if (_anv) { const av = cloneModel(_anv); av.scale.setScalar(1.2); av.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); const ab = new THREE.Box3().setFromObject(av); av.position.set(0.2, -ab.min.y, -1.5); G.add(av); } } catch (e) {}
      kkPlace(G, 'weaponrack', -3.6, -5.2, { scale: 4.0 });
      kkPlace(G, 'sword_shield', 3.2, -5.35, { scale: 1.15, y: 2.5, noGround: true });
      kkPlace(G, 'torch_mounted', -1.9, -5.4, { scale: 1.2, y: 2.5, noGround: true });
      kkPlace(G, 'torch_mounted', 1.9, -5.4, { scale: 1.2, y: 2.5, noGround: true });
      kkPlace(G, 'barrel_large', -5.2, -2.2, { scale: 0.78 });
      kkPlace(G, 'crates_stacked', 4.7, -4.0, { scale: 0.8 });
      kkPlace(G, 'barrel_large', 5.0, -1.4, { scale: 0.72 });
      kkPlace(G, 'table_medium', -4.2, 1.2, { scale: 0.8, rotY: 0.3 });
      kkPlace(G, 'candle_lit', -4.2, 1.2, { y: 0.8, noGround: true, scale: 0.75 });
      kkPlace(G, 'floor_tile_big_spikes', 4.6, 1.6, { scale: 0.8 });
      // 대장장이 그렌
      try {
        const tpl = LIB.heroes.barbarian; if (tpl) {
          const m = cloneModel(tpl); m.scale.setScalar(0.66); const bx = new THREE.Box3().setFromObject(m); m.position.y = -bx.min.y;
          m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; if (!/^(skin|face|hair)$/i.test(o.material.name || '')) o.material.color.lerp(new THREE.Color('#8a6a4a').convertSRGBToLinear(), 0.35); } } });
          const g = new THREE.Group(); g.add(m); g.position.set(-2.2, 0, -2.8); g.rotation.y = 0.5; G.add(g);
          const mx = new THREE.AnimationMixer(m); const clips = tpl.animations || []; const idle = clips.find(c => /^Idle$/i.test(c.name)) || clips[0]; if (idle) mx.clipAction(idle).play();
          roomMixers.push({ mixer: mx, room: 'forge' });
          const lb = makeTextSprite('대장장이 그렌 · 🔨'); if (lb) { lb.position.set(-2.2, 2.4, -2.8); G.add(lb); }
        }
      } catch (e) {}
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.18), darkWood); door.position.set(0, 1.4, 5.28); G.add(door);
      const matExit = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })); matExit.rotation.x = -Math.PI / 2; matExit.position.set(0, 0.05, 4.2); G.add(matExit);
      const dglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe2a0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); dglow.position.set(0, 1.4, 5.0); dglow.scale.setScalar(2.2); G.add(dglow);
      const fill = new THREE.PointLight(0xffd0a0, 0.85, 20, 2); fill.position.set(1.2, 2.8, 1.8); G.add(fill);
      ROOM_HOTSPOTS.forge = [
        { id: 'rhythm', x: 0.2, z: -1.1, label: '🔨 리듬 망치질!', r: 2.3 },
        { id: 'exit', x: 0, z: 4.2, label: '나가기!', r: 1.9 }
      ];
    }
    // ================= ③ 고대 던전 (v7.9: 2배 이상 확장 — 거대 석조 전당 · 기둥 회랑 · 대형 보스 아레나) =================
    {
      const G = new THREE.Group(); G.visible = false; scene.add(G); roomGroups.dungeon = G;
      const stoneMat = new THREE.MeshStandardMaterial({ map: TEX.stone, color: 0x5c6270, roughness: 0.92, metalness: 0.04 });
      const stoneDark = new THREE.MeshStandardMaterial({ color: 0x3b404d, roughness: 0.9 });
      const stoneLight = new THREE.MeshStandardMaterial({ color: 0x808698, roughness: 0.84 });
      // ① 거대 석조 바닥 24 × 34 (x -11.5..11.5, z -16.5..13.5) + 중앙 길 + 바닥 타일
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 31.2), new THREE.MeshStandardMaterial({ map: TEX.stone, color: 0x4c5160, roughness: 0.95, metalness: 0.02 }));
      floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -1.6); floor.receiveShadow = true; G.add(floor);
      const under = new THREE.Mesh(new THREE.BoxGeometry(32, 0.6, 40), new THREE.MeshStandardMaterial({ color: 0x151922, roughness: 1 })); under.position.set(0, -0.36, -1.6); G.add(under);
      const aisle = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 25.5), new THREE.MeshStandardMaterial({ color: 0x6c7384, roughness: 0.9 })); aisle.rotation.x = -Math.PI / 2; aisle.position.set(0, 0.012, -3.0); aisle.receiveShadow = true; G.add(aisle);
      for (let i = 0; i < 11; i++) { const tile = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.75), new THREE.MeshStandardMaterial({ color: 0x7d8496, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); tile.rotation.x = -Math.PI / 2; tile.position.set(0, 0.024, 9.6 - i * 2.35); G.add(tile); }
      // ② 외벽 (높이 6.4) + 상단 띠
      const wallH = 6.4;
      const mkWall = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || stoneMat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; G.add(m); return m; };
      mkWall(25.0, wallH, 1.2, 0, wallH / 2, -17.0);
      mkWall(1.2, wallH, 31.6, -12.0, wallH / 2, -1.4);
      mkWall(1.2, wallH, 31.6, 12.0, wallH / 2, -1.4);
      mkWall(9.2, wallH, 1.2, -8.0, wallH / 2, 14.0);
      mkWall(9.2, wallH, 1.2, 8.0, wallH / 2, 14.0);
      mkWall(5.6, 1.9, 1.2, 0, 5.6, 14.0);
      mkWall(25.8, 0.45, 1.7, 0, wallH + 0.12, -17.0, stoneLight); mkWall(1.7, 0.45, 32.4, -12.0, wallH + 0.12, -1.4, stoneLight); mkWall(1.7, 0.45, 32.4, 12.0, wallH + 0.12, -1.4, stoneLight);
      // 벽면 부조 기둥 (외벽 안쪽 장식)
      for (let i = 0; i < 6; i++) { [-11.25, 11.25].forEach(wx => { const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, wallH, 1.1), stoneDark); pil.position.set(wx, wallH / 2, 10.0 - i * 5.0); G.add(pil); }); }
      for (let i = 0; i < 4; i++) { const pil = new THREE.Mesh(new THREE.BoxGeometry(1.3, wallH, 0.55), stoneDark); pil.position.set(-8.4 + i * 5.6, wallH / 2, -16.25); G.add(pil); }
      // ③ 기둥 회랑 — 좌우 4쌍의 거대 석주 (밑동 + 기둥 + 대문짝 캐피털)
      dungeonFlames = [];
      const pillZ = [7.2, 1.6, -3.8, -9.2];
      pillZ.forEach((pz, pi) => {
        [-7.8, 7.8].forEach((px, si) => {
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), stoneDark); base.position.set(px, 0.25, pz); base.castShadow = true; base.receiveShadow = true; G.add(base);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 5.9, 10), stoneMat); col.position.set(px, 3.45, pz); col.castShadow = true; G.add(col);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), stoneLight); cap.position.set(px, 6.6, pz); G.add(cap);
          try { kkPlace(G, 'wall_arched', px, pz, { scale: 1.05, y: 6.95, noGround: true, noShadow: true }); } catch (e) {}
          // 기둥마다 화염 그릇 + 글로우
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 8), new THREE.MeshBasicMaterial({ color: pi % 2 ? 0xff8a3a : 0x8fb4ff, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false })); flame.position.set(px + (si ? -0.8 : 0.8), 1.75, pz + 0.35); G.add(flame);
          const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: pi % 2 ? 0xffb060 : 0x9fc4ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.copy(flame.position); halo.scale.setScalar(2.0); G.add(halo);
          dungeonFlames.push({ flame, halo, ph: pi * 1.3 + si * 2.1 });
        });
      });
      // ④ 입구 아치웨이 (남쪽 z=14) + 출구 발광 매트
      [-2.9, 2.9].forEach(x => {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.2, 0.95), stoneMat); pl.position.set(x, 2.6, 13.6); pl.castShadow = true; pl.receiveShadow = true; G.add(pl);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.32, 1.25), stoneLight); cap.position.set(x, 5.25, 13.6); G.add(cap);
        const capB = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.3, 1.25), stoneDark); capB.position.set(x, 0.15, 13.6); G.add(capB);
      });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.46, 8, 22, Math.PI), stoneMat); arch.position.set(0, 5.3, 13.6); arch.castShadow = true; G.add(arch);
      const keystone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.6, 4), stoneLight); keystone.position.set(0, 8.5, 13.6); keystone.rotation.y = Math.PI / 4; G.add(keystone);
      const matExit = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false })); matExit.rotation.x = -Math.PI / 2; matExit.position.set(0, 0.06, 12.4); G.add(matExit);
      const exitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xdfe8ff, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending })); exitGlow.position.set(0, 2.0, 13.2); exitGlow.scale.setScalar(3.4); G.add(exitGlow);
      // 입구 좌우 화로 (불꽃·글로우·점광)
      [-4.0, 4.0].forEach((bx, bi) => {
        const bg = new THREE.Group(); bg.position.set(bx, 0, 11.4); G.add(bg);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x3c3a3a, roughness: 0.7, metalness: 0.5 })); stand.position.y = 0.6; stand.castShadow = true; bg.add(stand);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.28, 0.36, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.6, metalness: 0.55, side: THREE.DoubleSide })); bowl.position.y = 1.4; bg.add(bowl);
        const emberBed = new THREE.Mesh(new THREE.CircleGeometry(0.44, 12), new THREE.MeshBasicMaterial({ color: 0xff7a2a })); emberBed.rotation.x = -Math.PI / 2; emberBed.position.y = 1.48; bg.add(emberBed);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 8), new THREE.MeshBasicMaterial({ color: 0xffa63a, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })); flame.position.y = 1.95; bg.add(flame);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffb060, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = 1.9; halo.scale.setScalar(3.2); bg.add(halo);
        dungeonFlames.push({ flame, halo, ph: bi * 1.9 });
      });
      { const L = new THREE.PointLight(0xffa040, 2.6, 20, 2); L.position.set(0, 2.6, 11.4); G.add(L); flickerLights.push({ light: L, base: 2.6, speed: 10.6 }); }
      // 벽 횃불 + 점광 (북쪽·동·서)
      [-6.4, 0, 6.4].forEach((x, i) => { kkPlace(G, 'torch_mounted', x, -16.4, { scale: 1.35, y: 3.1, noGround: true }); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffb060, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(x, 3.35, -16.0); gl.scale.setScalar(2.6); G.add(gl); if (i !== 1) { const L = new THREE.PointLight(0xff9a3c, 2.0, 18, 2); L.position.set(x, 3.2, -15.6); G.add(L); flickerLights.push({ light: L, base: 2.0, speed: 9.5 }); } });
      [-10, -2, 5].forEach(z => { [-11.4, 11.4].forEach(x => { kkPlace(G, 'torch_mounted', x, z, { scale: 1.25, y: 3.0, noGround: true, rotY: x < 0 ? Math.PI / 2 : -Math.PI / 2 }); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffb060, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(x + (x < 0 ? 0.4 : -0.4), 3.2, z); gl.scale.setScalar(2.2); G.add(gl); }); });
      kkPlace(G, 'banner_red', -3.6, -16.3, { scale: 1.5, y: 2.6, noGround: true, sway: 0.055 }); kkPlace(G, 'banner_red', 3.6, -16.3, { scale: 1.5, y: 2.6, noGround: true, sway: 0.055 });
      kkPlace(G, 'sword_shield_gold', 0, -16.2, { scale: 1.7, y: 3.4, noGround: true });
      // ⑤ 보물상자 코너 (북동) — 황금 글로우 + 링 마커
      kkPlace(G, 'chest_gold', 8.6, -13.2, { scale: 1.45, rotY: -0.55 });
      kkPlace(G, 'coin_stack_medium', 7.4, -13.8, { scale: 1.0, rotY: 0.4 }); kkPlace(G, 'coin_stack_medium', 8.0, -12.2, { scale: 0.85, rotY: -0.3 });
      kkPlace(G, 'barrel_large', 10.4, -13.8, { scale: 0.95 }); kkPlace(G, 'crates_stacked', 10.2, -4.0, { scale: 0.9, rotY: 0.3 });
      dungeonChestRing = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.12, 36), new THREE.MeshBasicMaterial({ color: 0xFFE2A8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); dungeonChestRing.rotation.x = -Math.PI / 2; dungeonChestRing.position.set(8.2, 0.065, -12.2); G.add(dungeonChestRing);
      const chestHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd28a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); chestHalo.position.set(8.4, 1.3, -13.0); chestHalo.scale.setScalar(3.6); G.add(chestHalo);
      const chestLight = new THREE.PointLight(0xffc87a, 1.7, 13, 2); chestLight.position.set(8.2, 2.0, -12.2); G.add(chestLight); flickerLights.push({ light: chestLight, base: 1.7, speed: 3.4 });
      // ⑥ 거대 보스 아레나 (북쪽 중앙, 반지름 6.6) — 1페이즈/2페이즈 텔레그래프 링 + 크리스털 핍
      const arenaCx = 0, arenaCz = -9.6;
      kkPlace(G, 'floor_tile_small_weeds_a', -5.5, 6.0, { scale: 1.5, y: 0.01, noGround: true }); kkPlace(G, 'floor_tile_small_weeds_a', 5.2, 2.2, { scale: 1.4, y: 0.01, noGround: true });
      kkPlace(G, 'rubble_large', 5.6, -2.0, { scale: 0.7, rotY: -0.4 }); kkPlace(G, 'rubble_large', -5.4, -6.4, { scale: 0.62, rotY: 0.8 }); kkPlace(G, 'rubble_large', -8.6, 7.6, { scale: 0.6, rotY: 0.2 });
      try { kkPlace(G, 'coffin', -9.0, 4.2, { scale: 1.1, rotY: 0.5 }); kkPlace(G, 'coffin', 9.2, 4.6, { scale: 1.1, rotY: -0.4 }); kkPlace(G, 'coffin', -9.4, -8.4, { scale: 1.15, rotY: 1.2 }); } catch (e) {}
      try { kkPlace(G, 'bone_a', 3.6, -14.0, { scale: 1.2, rotY: 0.4 }); kkPlace(G, 'bone_a', -4.8, -11.6, { scale: 1.1, rotY: 1.6 }); } catch (e) {}
      const arenaRingA = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.26, 64), new THREE.MeshBasicMaterial({ color: 0xFFB060, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); arenaRingA.rotation.x = -Math.PI / 2; arenaRingA.position.set(arenaCx, 0.07, arenaCz); G.add(arenaRingA);
      const arenaRingB = new THREE.Mesh(new THREE.RingGeometry(6.3, 6.55, 80), new THREE.MeshBasicMaterial({ color: 0xFF7A8A, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); arenaRingB.rotation.x = -Math.PI / 2; arenaRingB.position.set(arenaCx, 0.068, arenaCz); G.add(arenaRingB);
      const pips = [];
      [[-4.5, -9.6, 0xFFB060], [4.5, -9.6, 0xFF7A8A]].forEach(([px, pz, col]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1, roughness: 0.4 })); m.position.set(px, 1.4, pz); G.add(m); pips.push(m); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: col, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(px, 1.4, pz); sp.scale.setScalar(1.6); G.add(sp); });
      dungeonArena = { ringA: arenaRingA, ringB: arenaRingB, pips, cx: arenaCx, cz: arenaCz };
      // 잠든 해골 군주 (거대 2.9×) — 아레나 북쪽 왕좌 앞
      try {
        const tpl = LIB.skeletons.warrior;
        if (tpl) {
          const m = cloneModel(tpl); const _rh = (tpl.userData && tpl.userData.rawH) || 2.6; m.scale.setScalar((1.5 * 2.9) / _rh);
          try { equipSkeleton(m, { r: 'skeleton_axe', l: 'skeleton_shield_large_a' }); } catch (er) {}
          const bx = new THREE.Box3().setFromObject(m); m.position.y = -(bx.min.y);
          m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; if (!/glow|eye/i.test(o.material.name || '')) o.material.color.multiply(new THREE.Color(0xc8a8ff)); } } });
          const g = new THREE.Group(); g.add(m); g.position.set(0, 0, -14.4); g.rotation.y = 0.2; G.add(g);
          const mx = new THREE.AnimationMixer(m); const clips = tpl.animations || []; const idle = clips.find(c => /^Idle$/i.test(c.name)) || clips[0]; if (idle) mx.clipAction(idle).play();
          roomMixers.push({ mixer: mx, room: 'dungeon' });
          const lb = makeTextSprite('해골 군주 · 👑'); if (lb) { lb.position.set(0, 5.2, -14.4); G.add(lb); }
          const dL = new THREE.PointLight(0x8fb4ff, 1.5, 16, 2); dL.position.set(0, 3.4, -12.6); G.add(dL);
        }
      } catch (e) {}
      // 던전 전용 유품: 지도 조각 4번째 (북서 코너)
      if (!(GAME.mapFrags && GAME.mapFrags[3])) {
        const fg = new THREE.Group(); fg.position.set(-9.2, 1.15, -13.6); fg.name = 'dungeon_frag4';
        const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.82), new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffb040, emissiveIntensity: 0.8, roughness: 0.6, side: THREE.DoubleSide })); fm.rotation.y = 0.5; fg.add(fm);
        const fgl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); fgl.scale.setScalar(1.9); fg.add(fgl);
        G.add(fg); V79.dungeonFrag = fg;
      }
      ROOM_HOTSPOTS.dungeon = [
        { id: 'dchest', x: 7.6, z: -12.2, label: '💰 보물상자 열기!', r: 2.6 },
        { id: 'dboss', x: 0, z: -4.6, label: '⚔️ 해골 군주 도전!', r: 2.8 },
        { id: 'frag4', x: -8.8, z: -13.2, label: '🗺️ 지도 조각 줍기!', r: 2.2 },
        { id: 'exit', x: 0, z: 12.4, label: '나가기!', r: 2.0 }
      ];
    }
    // ================= ④ 보물 쿡 주방 (v7.6 KayKit Restaurant Bits — 오버쿡드식 3D 요리) =================
    {
      const G = new THREE.Group(); G.visible = false; scene.add(G); roomGroups.tavern = G;
      // v7.6 포근한 주방 바닥: 따뜻한 오크 장판 + 크림 식탁 매트 (체커보드 제거, 단일 레이어 = Z-파이팅 0)
      {
        const _tbase = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.95 })); _tbase.position.set(0, -0.5, 2.2); G.add(_tbase);
        const _floor = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 11.2), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xd8a671, roughness: 0.86, metalness: 0 })); _floor.rotation.x = -Math.PI / 2; _floor.position.set(0, 0.02, 0); _floor.receiveShadow = true; G.add(_floor);
        // 장판 이음매 (얇은 짙은 오크 라인)
        for (let z = -4; z <= 4; z += 2) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 0.06), new THREE.MeshBasicMaterial({ color: 0x8a5e36, transparent: true, opacity: 0.35, depthWrite: false })); ln.rotation.x = -Math.PI / 2; ln.position.set(0, 0.026, z); G.add(ln); }
        // 크림·세이지 매트: 조리대 앞/스토브 앞/서빙 패스/홀
        const _matM = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xf4e4c2, roughness: 0.94 });
        const _matS = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xcfe0c0, roughness: 0.94 });
        [[-2.55, 0.03, -3.4, 3.4, 1.9, _matS], [0.9, 0.03, -3.5, 4.0, 1.9, _matM], [3.5, 0.03, -3.0, 2.4, 2.4, _matS], [2.0, 0.03, 1.6, 4.6, 3.0, _matM]].forEach(m => {
          const sq = new THREE.Mesh(new THREE.PlaneGeometry(m[3], m[4]), m[5]); sq.rotation.x = -Math.PI / 2; sq.position.set(m[0], m[1], m[2]); sq.receiveShadow = true; G.add(sq);
          const bd = new THREE.Mesh(new THREE.PlaneGeometry(m[3] + 0.14, m[4] + 0.14), new THREE.MeshBasicMaterial({ color: 0xb98c56, transparent: true, opacity: 0.55, depthWrite: false })); bd.rotation.x = -Math.PI / 2; bd.position.set(m[0], m[1] - 0.004, m[2]); G.add(bd);
        });
      }
      // 벽 3면 + 문/창/주문창
      roomBackWall(G, 13.6, 4.4, 0.3, 0, 2.2, -5.65, new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xfff0d2, roughness: 0.95 }));
      roomBackWall(G, 0.3, 4.4, 11.3, -6.62, 2.2, 0, new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xfff0d2, roughness: 0.95 }));
      roomBackWall(G, 0.3, 4.4, 11.3, 6.62, 2.2, 0, new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xfff0d2, roughness: 0.95 }));
      [-5.2, -1.7, 1.7, 5.2].forEach(x => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 0.22), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.88 })); b.position.set(x, 2.1, -5.45); G.add(b); });
      catPlace(G, 'cook', 'wall_orderwindow', 0.6, -5.28, { scale: 1.25, y: 1.25, noGround: true });
      catPlace(G, 'cook', 'wall_window_open', 3.6, -5.28, { scale: 1.25, y: 1.5, noGround: true });
      catPlace(G, 'cook', 'wall_window_open', -3.4, -5.28, { scale: 1.25, y: 1.5, noGround: true });
      catPlace(G, 'cook', 'extractorhood', 0.8, -5.05, { scale: 1.05, y: 2.55, noGround: true });
      // 냉장고 · 오븐 · 수납장
      catPlace(G, 'cook', 'fridge_a_decorated', -5.25, -4.55, { scale: 0.72, rotY: 0.12 });
      catPlace(G, 'cook', 'oven', 4.95, -4.55, { scale: 0.8, rotY: -0.1 });
      catPlace(G, 'cook', 'kitchencabinet', 5.75, -2.75, { scale: 0.9, rotY: -Math.PI / 2 });
      catPlace(G, 'cook', 'dishrack_plates', 5.9, -0.6, { scale: 0.9, rotY: -Math.PI / 2 });
      catPlace(G, 'cook', 'shelf_papertowel_decorated', -6.0, -1.9, { scale: 0.8, rotY: Math.PI / 2 });
      // 조리 카운터 (왼쪽: 썰기) — kitchencounter + cuttingboard + knife
      catPlace(G, 'cook', 'kitchencounter_straight_a', -2.55, -4.25, { scale: 0.95 });
      catPlace(G, 'cook', 'kitchencounter_straight_b', -0.55, -4.25, { scale: 0.95 });
      const board = catPlace(G, 'cook', 'cuttingboard', -2.55, -4.2, { scale: 0.72, y: 0.98, noGround: true });
      const knife = catPlace(G, 'cook', 'knife', -1.95, -4.05, { scale: 0.62, y: 1.0, noGround: true, ry: 0.5 });
      const carrotRaw = catPlace(G, 'cook', 'food_ingredient_carrot', -2.55, -4.2, { scale: 0.3, y: 1.02, noGround: true });
      const carrotChopped = catPlace(G, 'cook', 'food_ingredient_carrot_chopped', -2.5, -4.2, { scale: 0.26, y: 1.02, noGround: true });
      if (carrotChopped) carrotChopped.visible = false;
      // 스토브 (가운데: 지글지글 + 뒤집기) — stove_multi + pan_a + pot_a
      catPlace(G, 'cook', 'stove_multi', 0.9, -4.3, { scale: 0.98 });
      const pan = catPlace(G, 'cook', 'pan_a', 0.42, -4.15, { scale: 0.62, y: 1.16, noGround: true });
      catPlace(G, 'cook', 'pot_a', 1.42, -4.15, { scale: 0.55, y: 1.16, noGround: true });
      const pattyRaw = catPlace(G, 'cook', 'food_ingredient_burger_uncooked', 0.42, -4.15, { scale: 0.28, y: 1.2, noGround: true });
      const pattyCooked = catPlace(G, 'cook', 'food_ingredient_burger_cooked', 0.42, -4.15, { scale: 0.28, y: 1.2, noGround: true });
      if (pattyRaw) pattyRaw.visible = false; if (pattyCooked) pattyCooked.visible = false;
      // 서빙 패스 (오른쪽) — table_round_a + plate + 완성 접시
      catPlace(G, 'cook', 'table_round_a', 3.5, -3.0, { scale: 0.72 });
      const plate = catPlace(G, 'cook', 'plate', 3.5, -3.0, { scale: 0.55, y: 0.73, noGround: true });
      const dish = catPlace(G, 'cook', 'food_burger', 3.5, -3.0, { scale: 0.4, y: 0.76, noGround: true });
      if (dish) dish.visible = false;
      // 재료 상자 · 홀 테이블/의자 · 소품
      catPlace(G, 'cook', 'crate_carrots', -5.0, 2.6, { scale: 0.8, rotY: 0.25 });
      catPlace(G, 'cook', 'crate_tomatoes', -5.05, 3.9, { scale: 0.8, rotY: -0.15 });
      catPlace(G, 'cook', 'crate_onions', -5.0, 1.35, { scale: 0.8, rotY: 0.1 });
      catPlace(G, 'cook', 'crate_potatoes', 5.15, 3.6, { scale: 0.8, rotY: 0.3 });
      catPlace(G, 'cook', 'table_round_a_decorated', 2.6, 1.5, { scale: 0.78 });
      catPlace(G, 'cook', 'chair_a', 1.55, 1.5, { scale: 0.9, rotY: Math.PI / 2 });
      catPlace(G, 'cook', 'chair_b', 3.65, 1.5, { scale: 0.9, rotY: -Math.PI / 2 });
      catPlace(G, 'cook', 'table_round_a', 4.9, 1.75, { scale: 0.66, rotY: 0.4 });
      catPlace(G, 'cook', 'chair_stool', 4.1, 2.55, { scale: 1.0 });
      catPlace(G, 'cook', 'menu', 2.2, -5.28, { scale: 1.0, y: 2.45, noGround: true });
      catPlace(G, 'cook', 'jar_a_medium', 4.55, -4.0, { scale: 0.7, y: 1.66, noGround: true });
      catPlace(G, 'cook', 'jar_b_medium', 5.15, -4.05, { scale: 0.7, y: 1.66, noGround: true });
      catPlace(G, 'cook', 'ketchup', 1.75, -4.0, { scale: 0.7, y: 1.2, noGround: true });
      catPlace(G, 'cook', 'mustard', 1.64, -4.35, { scale: 0.7, y: 1.2, noGround: true });
      // 출입구 발광 매트 (앞쪽 출입문 패널은 카메라 시야를 가려 제외)
      const matExit = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })); matExit.rotation.x = -Math.PI / 2; matExit.position.set(0, 0.045, 4.2); G.add(matExit);
      const dglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe2a0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); dglow.position.set(0, 1.4, 5.0); dglow.scale.setScalar(2.3); G.add(dglow);
      const fill = new THREE.PointLight(0xffd9a0, 1.5, 22, 2); fill.position.set(1.0, 3.0, 0.8); G.add(fill);
      const stoveGlow = new THREE.PointLight(0xff9a4a, 1.2, 10, 2); stoveGlow.position.set(0.8, 1.9, -3.2); G.add(stoveGlow); flickerLights.push({ light: stoveGlow, base: 1.2, speed: 5.2 });
      const winGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe6b0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); winGlow.position.set(3.6, 2.1, -5.0); winGlow.scale.setScalar(3.0); G.add(winGlow);
      tavernRefs = { group: G, board, knife, carrotRaw, carrotChopped, pan, pattyRaw, pattyCooked, plate, dish };
      ROOM_HOTSPOTS.tavern = [
        { id: 'cook', x: 0.9, z: -2.35, label: '🍳 요리 시작!', r: 2.5 },
        { id: 'exit', x: 0, z: 4.2, label: '나가기!', r: 1.9 }
      ];
    }
  } catch (e) { console.warn('buildRooms', e); }
}
const roomMixers = [];

/* ---------------- 직업 스킬 16종 (Lv.1/3/6/10) ---------------- */
const CLASS_SKILLS = {
  knight: [
    { id: 'shield-bash', name: '방패 밀치기', lv: 1, cd: 8, icon: '🛡️', desc: '전방 부채꼴 3.5m · 120% 피해 + 6m 넉백 + 1.2초 기절' },
    { id: 'shield', name: '철벽 태세', lv: 3, cd: 14, icon: '🧱', desc: '3초간 받는 피해 -60% · 피격 시 40% 반사' },
    { id: 'lance', name: '돌진 베기', lv: 6, cd: 10, icon: '⚔️', desc: '8m 돌진(슈퍼아머) · 경로 적 관통 150%' },
    { id: 'scales', name: '정의의 심판', lv: 10, cd: 24, icon: '⚖️', desc: '4m 내 적 전체 220% + 2초 기절 · HP 15% 회복' }
  ],
  barbarian: [
    { id: 'axe-swing', name: '회전 도끼', lv: 1, cd: 7, icon: '🪓', desc: '주변 360° 3.2m · 2타 90%' },
    { id: 'roar', name: '전투 함성', lv: 3, cd: 16, icon: '📣', desc: '8초 공격력 +25% · 이동 +10% · 6m 내 적 도발' },
    { id: 'berserk', name: '광폭화', lv: 6, cd: 20, icon: '🔥', desc: '6초 공격속도 +40% · 받는 피해 +20% · HP 30% 이하 흡혈' },
    { id: 'earth-crack', name: '대지 분쇄', lv: 10, cd: 22, icon: '💥', desc: '전방 5m 충격파 250% + 1.5초 기절 + 3초 균열 도트' }
  ],
  mage: [
    { id: 'star-arrow', name: '별빛 화살', lv: 1, cd: 5, icon: '✨', desc: '12m 유도탄 2연발 · 110%' },
    { id: 'frozen-orb', name: '서리 장막', lv: 3, cd: 14, icon: '❄️', desc: '4m 내 적 2.5초 둔화 60% · 자신 HP +30 실드' },
    { id: 'lightning-arc', name: '번개 사슬', lv: 6, cd: 12, icon: '⚡', desc: '최대 4명 연쇄 130% · 0.6초 감전' },
    { id: 'meteor', name: '유성 낙하', lv: 10, cd: 25, icon: '☄️', desc: '6m 지정 · 0.8초 텔레그래프 후 320% 화염 폭발' }
  ],
  rogue_hooded: [
    { id: 'backstab', name: '그림자 찌르기', lv: 1, cd: 6, icon: '🗡️', desc: '4m 순간이동 후 140% (치명 확정)' },
    { id: 'smoke-bomb', name: '연막 폭탄', lv: 3, cd: 16, icon: '💨', desc: '2.5초 은신(적 타겟 해제) · 다음 공격 200%' },
    { id: 'blade-fan', name: '칼날 회오리', lv: 6, cd: 11, icon: '🌀', desc: '전방 부채꼴 3연타 70%×3' },
    { id: 'death-skull', name: '사형 선고', lv: 10, cd: 22, icon: '💀', desc: '8m 내 최저 HP 적 표식 5초(받는 피해 +30%) + 180% 일격 · 처치 시 CD 50% 반환' }
  ]
};
function heroSkills(){ return CLASS_SKILLS[player.heroKey] || CLASS_SKILLS.knight; }
function skillBase(){
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  const w = WEAPON_BY_ID[GAME.gear.weapon] || WEAPONS[0];
  const bf = GAME.buffs || {};
  return 34 * (1 + lv * 0.14 + (w.dmg || 0) * 0.03) * (player.roarT > 0 ? 1.25 : 1) * (player.berserkT > 0 ? 1.25 : 1) * (bf.dmgT > 0 ? 1.2 : 1) * (1 + bonusValue('atk'));
}
function skillEnemies(range, coneHalfDeg, useFacing){
  const out = []; const fx = Math.sin(player.facing), fz = Math.cos(player.facing); const ch = coneHalfDeg == null ? Math.PI : coneHalfDeg * Math.PI / 180;
  getEnemyList().forEach(e => {
    if (e.state === 'dead' || e.state === 'captured' || e.mirror) return;
    const ex = e.pos.x - player.pos.x, ez = e.pos.y - player.pos.z, d = Math.hypot(ex, ez);
    if (d > range + (e.radius || 0.4)) return;
    if (useFacing && d > 1.1) { const ang = Math.acos(clamp((ex * fx + ez * fz) / (d || 0.001), -1, 1)); if (ang > ch) return; }
    out.push(e);
  });
  return out;
}
function skillStun(e, dur){
  if (!e || e.state === 'dead' || e.state === 'captured' || e.boss) return; // 보스는 기절 면역(게이지로만)
  e.state = 'stunned'; e.stunned = true; e.stunT = Math.max(e.stunT || 0, dur); e.hitDone = false; e.hideTele();
  e.barEl.classList.add('stun'); e.play('hit', { once: true, ts: 0.8, clamp: true, restart: true });
}
function skillHit(e, mult, opt){
  opt = opt || {};
  if (!e || e.state === 'dead' || e.state === 'captured') return 0;
  const crit = opt.crit != null ? opt.crit : (Math.random() < 0.16);
  let dmg = Math.round(skillBase() * mult * (crit ? 1.7 : 1) * rand(0.94, 1.06));
  if (e.markT > 0) dmg = Math.round(dmg * 1.3);
  const dx = e.pos.x - player.pos.x, dz = e.pos.y - player.pos.z, d = Math.hypot(dx, dz) || 1;
  e.takeHit(dmg, { x: dx / d, z: dz / d }, opt.knock == null ? 3.2 : opt.knock, crit);
  spawnDamage(e.pos.x, 1.45 + e.height * 0.85, e.pos.y, String(dmg), crit ? 'crit' : (opt.cls || 'skill'));
  if (crit) { try { hitstop = Math.max(hitstop, 0.026); v80RimFlash(e, { x: dx / d, z: dz / d }, true); } catch (er) {} }
  spawnBurst(e.pos.x, 1.0 + e.height * 0.25, e.pos.y, opt.color || 0xffe08a, { count: crit ? 26 : 16, speed: 6.0, up: 2.0, size: 0.28 });
  spawnRing(e.pos.x, e.pos.y, { color: opt.color || 0xffe08a, r0: 0.3, r1: 1.5, dur: 0.32, opacity: 0.85, y: 0.07 });
  try { Sfx.impact(crit, opt.stage == null ? 1 : opt.stage, Sfx.skinMaterial ? Sfx.skinMaterial(e.key) : 'flesh', player.comboCount || 0); } catch (err) {}
  addUlt(2.5); addExp(3); onQuestKill(e);
  if (opt.stun) skillStun(e, opt.stun);
  if (opt.dot) { e.dotT = opt.dot.dur; e.dotDmg = Math.round(skillBase() * opt.dot.mult); }
  return dmg;
}
function runSkill(sk){
  const lv = (GAME.upgrades && GAME.upgrades.weapon) || 0;
  const sfx = (n) => { try { Sfx[n] && Sfx[n](); } catch (e) {} };
  switch (sk.id) {
    case 'shield-bash': {
      spawnSlash({ range: 3.5, arc: 2.1, color: 0x9fe6ff, sweep: 2.0, dir: 1, dur: 0.3, stage: 1 });
      const list = skillEnemies(3.5, 62, true);
      list.forEach(e => { skillHit(e, 1.2, { knock: 8, stun: 1.2, color: 0x9fe6ff }); });
      if (!list.length) { spawnRing(player.pos.x + Math.sin(player.facing) * 2, player.pos.z + Math.cos(player.facing) * 2, { color: 0x9fe6ff, r0: 0.4, r1: 2.6, dur: 0.35, opacity: 0.9 }); }
      shake = Math.max(shake, 0.16); sfx('anvil'); vibrate(16); break;
    }
    case 'shield': {
      player.shieldT = 3.0;
      spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.4, r1: 2.6, dur: 0.5, opacity: 0.95 });
      spawnBeam(player.pos.x, player.pos.z, 0xffe08a, { dur: 0.9, r: 0.35 });
      try { Sfx.impact(false, 1, 'armor'); } catch (e) {}
      toast('🧱 철벽 태세! 3초간 받는 피해 -60% · 반사 40%'); break;
    }
    case 'lance': {
      const fx = Math.sin(player.facing), fz = Math.cos(player.facing); const hitSet = [];
      player.invuln = Math.max(player.invuln, 0.45);
      for (let s = 1; s <= 8; s++) {
        const px2 = player.pos.x + fx * s, pz2 = player.pos.z + fz * s;
        getEnemyList().forEach(e => { if (hitSet.indexOf(e) < 0 && (e.state === 'dead' || e.state === 'captured')) return; if (hitSet.indexOf(e) < 0) { const d = Math.hypot(e.pos.x - px2, e.pos.y - pz2); if (d < (e.radius || 0.5) + 1.0) { hitSet.push(e); skillHit(e, 1.5, { knock: 5, color: 0x9fe6ff }); } } });
        if (s === 4) spawnSlash({ range: 3.4, arc: 2.0, color: 0x9fe6ff, sweep: 2.2, dir: 1, dur: 0.28, stage: 1 });
        if (s % 2 === 0) spawnPuff(px2, 0.15, pz2, { count: 2, size: 0.45, color: 0xdff4ff, opacity: 0.4, dur: 0.4 });
      }
      collideXZ({ x: player.pos.x + fx * 8, z: player.pos.z + fz * 8 }, 0.42);
      player.pos.x = clamp(player.pos.x + fx * 8, -WORLD_R, WORLD_R); player.pos.z = clamp(player.pos.z + fz * 8, -WORLD_R, WORLD_R);
      cam.target.set(player.pos.x, cam.ty, player.pos.z);
      sfx('whoosh'); vibrate(18); break;
    }
    case 'scales': {
      const list = skillEnemies(4.0, null, false);
      list.forEach(e => skillHit(e, 2.2, { knock: 4, stun: 2.0, color: 0xffd45e, stage: 2 }));
      const heal = Math.round(player.maxHp * 0.15); player.hp = Math.min(player.maxHp, player.hp + heal); updateHpUI();
      spawnRing(player.pos.x, player.pos.z, { color: 0xffd45e, r0: 0.5, r1: 5.0, dur: 0.65, opacity: 0.95 });
      spawnRing(player.pos.x, player.pos.z, { color: 0xfff4c8, r0: 0.3, r1: 3.4, dur: 0.45, opacity: 0.9, y: 0.1 });
      spawnBeam(player.pos.x, player.pos.z, 0xffd45e, { dur: 1.1, r: 0.5 });
      spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffd45e, { count: 30, speed: 5.5, up: 2.8 });
      shake = Math.max(shake, 0.24); camPunch = Math.max(camPunch, 0.7); sfx('ult'); vibrate([16, 30, 16]);
      toast('⚖️ 정의의 심판! ' + list.length + '명 타격 · HP +' + heal); break;
    }
    case 'axe-swing': {
      const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
      const spin = () => {
        const list = skillEnemies(3.2, null, false);
        list.forEach(e => skillHit(e, 0.9, { knock: 4.5, color: 0xff9a2e, stage: 1 }));
        spawnSlash({ range: 3.2, arc: TAU - 0.2, color: 0xff9a2e, sweep: 3.0, dir: 1, dur: 0.3, stage: 1 });
        spawnRing(player.pos.x, player.pos.z, { color: 0xff9a2e, r0: 0.4, r1: 3.2, dur: 0.36, opacity: 0.9 });
        sfx('whoosh');
      };
      spin(); setTimeout(() => { if (GAME.started) spin(); }, 220);
      vibrate(14); break;
    }
    case 'roar': {
      player.roarT = 8.0;
      spawnRing(player.pos.x, player.pos.z, { color: 0xff7a3c, r0: 0.4, r1: 6.0, dur: 0.6, opacity: 0.9 });
      spawnRing(player.pos.x, player.pos.z, { color: 0xffd86a, r0: 0.3, r1: 4.0, dur: 0.45, opacity: 0.85, y: 0.1 });
      skillEnemies(6.0, null, false).forEach(e => { e.enraged = Math.max(e.enraged, 5); if (e.state === 'idle') e.state = 'chase'; e.say('😡!', 1.2); });
      showPlayerBubble('📣 으라차차!!', 1.8); sfx('roar'); shake = Math.max(shake, 0.2); vibrate(20);
      toast('📣 전투 함성! 8초간 공격력 +25% · 이동 +10%'); break;
    }
    case 'berserk': {
      player.berserkT = 6.0;
      spawnBurst(player.pos.x, 1.2, player.pos.z, 0xff3040, { count: 26, speed: 4.5, up: 2.6 });
      spawnRing(player.pos.x, player.pos.z, { color: 0xff3040, r0: 0.4, r1: 2.8, dur: 0.5, opacity: 0.95 });
      sfx('horn'); vibrate([16, 24, 16]); toast('🔥 광폭화! 공격속도 +40% (받는 피해 +20%)'); break;
    }
    case 'earth-crack': {
      const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
      const cx2 = player.pos.x + fx * 2.6, cz2 = player.pos.z + fz * 2.6;
      const list = skillEnemies(5.0, 58, true);
      list.forEach(e => skillHit(e, 2.5, { knock: 7, stun: 1.5, color: 0xc98a4a, stage: 2, dot: { dur: 3.0, mult: 0.35 } }));
      spawnRing(cx2, cz2, { color: 0xc98a4a, r0: 0.5, r1: 5.2, dur: 0.6, opacity: 0.95 });
      spawnRing(cx2, cz2, { color: 0xffe0a0, r0: 0.3, r1: 3.2, dur: 0.4, opacity: 0.85, y: 0.1 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spawnPuff(cx2 + Math.cos(a) * 1.8, 0.2, cz2 + Math.sin(a) * 1.8, { count: 1, size: 0.6, color: 0xd8b48a, opacity: 0.5, dur: 0.7, grow: 3.0, vy: 1.1 }); }
      shake = Math.max(shake, 0.3); camPunch = Math.max(camPunch, 0.9); sfx('fire'); vibrate([20, 40]); break;
    }
    case 'star-arrow': {
      const targets = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror && Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z) < 12.5).sort((a, b) => Math.hypot(a.pos.x - player.pos.x, a.pos.y - player.pos.z) - Math.hypot(b.pos.x - player.pos.x, b.pos.y - player.pos.z)).slice(0, 2);
      const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
      for (let k = 0; k < 2; k++) {
        const tx = targets[k] ? targets[k].pos.x : player.pos.x + fx * 10, tz = targets[k] ? targets[k].pos.y : player.pos.z + fz * 10;
        spawnBeam(tx, tz, 0xbfe8ff, { dur: 0.4, r: 0.16, h: 5 });
        spawnRing(tx, tz, { color: 0xbfe8ff, r0: 0.2, r1: 1.6, dur: 0.35, opacity: 0.9, y: 0.07 });
        const tt = targets[k];
        setTimeout(() => { if (tt && tt.state !== 'dead' && tt.state !== 'captured') skillHit(tt, 1.1, { color: 0xbfe8ff, knock: 2 }); }, 110 + k * 90);
      }
      sfx('spell'); break;
    }
    case 'frozen-orb': {
      const list = skillEnemies(4.0, null, false);
      list.forEach(e => { e.slowT = Math.max(e.slowT || 0, 2.5); skillHit(e, 0.6, { color: 0x8fe6ff, knock: 1.5 }); e.play('hit', { once: true, ts: 0.5, restart: true }); });
      player.hp = Math.min(player.maxHp, player.hp + 30); updateHpUI();
      spawnRing(player.pos.x, player.pos.z, { color: 0x8fe6ff, r0: 0.4, r1: 4.0, dur: 0.6, opacity: 0.9 });
      spawnPuff(player.pos.x, 0.8, player.pos.z, { count: 10, size: 0.8, color: 0xcfefff, opacity: 0.4, dur: 0.9, grow: 2.6 });
      sfx('spell'); toast('❄️ 서리 장막! 적 둔화 + HP +30'); break;
    }
    case 'lightning-arc': {
      let cur = { pos: { x: player.pos.x, y: player.pos.z } }; const hit = []; let hops = 0, prevX = player.pos.x, prevZ = player.pos.z;
      for (let k = 0; k < 4; k++) {
        let best = null, bd = k === 0 ? 9 : 7;
        getEnemyList().forEach(e => { if (e.state === 'dead' || e.state === 'captured' || e.mirror || hit.indexOf(e) >= 0) return; const d = Math.hypot(e.pos.x - cur.pos.x, e.pos.y - cur.pos.y); if (d < bd) { bd = d; best = e; } });
        if (!best) break;
        hit.push(best);
        const mx = (prevX + best.pos.x) / 2, mz = (prevZ + best.pos.y) / 2;
        spawnBeam(best.pos.x, best.pos.y, 0xfff27a, { dur: 0.35, r: 0.16, h: 6 });
        spawnBurst(mx, 1.6, mz, 0xfff27a, { count: 8, speed: 3.0, up: 1.2, dur: 0.35 });
        skillHit(best, 1.3, { color: 0xfff27a, knock: 1.6 });
        if (!best.boss) skillStun(best, 0.6);
        prevX = best.pos.x; prevZ = best.pos.y; cur = { pos: { x: best.pos.x, y: best.pos.y } }; hops++;
      }
      spawnRing(player.pos.x, player.pos.z, { color: 0xfff27a, r0: 0.3, r1: 2.0, dur: 0.3, opacity: 0.9 });
      sfx('spell'); vibrate(14); toast('⚡ 번개 사슬! ' + hops + '명 연쇄'); break;
    }
    case 'meteor': {
      const tgt = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror).sort((a, b) => Math.hypot(a.pos.x - player.pos.x, a.pos.y - player.pos.z) - Math.hypot(b.pos.x - player.pos.x, b.pos.y - player.pos.z))[0];
      const mx = tgt ? tgt.pos.x : player.pos.x + Math.sin(player.facing) * 6, mz = tgt ? tgt.pos.y : player.pos.z + Math.cos(player.facing) * 6;
      const tel = new THREE.Mesh(new THREE.CircleGeometry(3.5, 36), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
      tel.rotation.x = -Math.PI / 2; tel.position.set(mx, 0.08, mz); scene.add(tel);
      spawnRing(mx, mz, { color: 0xff3020, r0: 3.5, r1: 0.5, dur: 0.8, opacity: 0.95, y: 0.09 });
      sfx('telegraph');
      setTimeout(() => { scene.remove(tel); tel.geometry.dispose(); tel.material.dispose(); }, 800);
      setTimeout(() => {
        if (!GAME.started) return;
        const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror && Math.hypot(e.pos.x - mx, e.pos.y - mz) < 3.5 + (e.radius || 0.4));
        list.forEach(e => skillHit(e, 3.2, { color: 0xff5a2a, knock: 8, stage: 2 }));
        spawnElementVFX('fire', mx, 1.0, mz, true);
        spawnRing(mx, mz, { color: 0xff5a2a, r0: 0.6, r1: 5.0, dur: 0.55, opacity: 0.95 });
        spawnBeam(mx, mz, 0xff8a3a, { dur: 0.6, r: 0.5, h: 9 });
        shake = Math.max(shake, 0.32); camPunch = Math.max(camPunch, 0.95); Sfx.fire(); vibrate([20, 40]); addUlt(6);
      }, 800);
      break;
    }
    case 'backstab': {
      const tgt = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror && Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z) < 4.6)[0];
      const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
      spawnPuff(player.pos.x, 0.5, player.pos.z, { count: 6, size: 0.6, color: 0x6a4a8a, opacity: 0.5, dur: 0.45 });
      if (tgt) {
        const dx = tgt.pos.x - player.pos.x, dz = tgt.pos.y - player.pos.z, d = Math.hypot(dx, dz) || 1; const ux = dx / d, uz = dz / d;
        player.pos.x = tgt.pos.x - ux * (1.1 + (tgt.radius || 0.4)); player.pos.z = tgt.pos.y - uz * (1.1 + (tgt.radius || 0.4)); player.facing = Math.atan2(ux, uz);
        cam.target.set(player.pos.x, cam.ty, player.pos.z);
        spawnPuff(player.pos.x, 0.5, player.pos.z, { count: 6, size: 0.6, color: 0x6a4a8a, opacity: 0.5, dur: 0.45 });
        skillHit(tgt, 1.4, { crit: true, color: 0xc08cff, knock: 3.5, stage: 1 });
        spawnSlash({ range: 2.2, arc: 1.6, color: 0xc08cff, sweep: 2.0, dir: 1, dur: 0.24, stage: 1 });
      } else {
        player.pos.x = clamp(player.pos.x + fx * 3, -WORLD_R, WORLD_R); player.pos.z = clamp(player.pos.z + fz * 3, -WORLD_R, WORLD_R);
        spawnSlash({ range: 2.2, arc: 1.6, color: 0xc08cff, sweep: 2.0, dir: 1, dur: 0.24, stage: 1 });
      }
      sfx('whoosh'); vibrate(12); break;
    }
    case 'smoke-bomb': {
      player.stealthT = 2.5; player.stealthAtk = true;
      spawnPuff(player.pos.x, 0.8, player.pos.z, { count: 14, size: 1.2, color: 0x8a8a96, opacity: 0.55, dur: 1.1, grow: 3.2 });
      spawnRing(player.pos.x, player.pos.z, { color: 0x9a9ab0, r0: 0.4, r1: 3.4, dur: 0.5, opacity: 0.8 });
      sfx('roll'); showPlayerBubble('💨 스르륵…', 1.6); toast('💨 연막! 2.5초 은신 · 다음 공격 200%'); break;
    }
    case 'blade-fan': {
      for (let k = 0; k < 3; k++) setTimeout(() => {
        if (!GAME.started) return;
        spawnSlash({ range: 3.5, arc: 2.0, color: 0xc08cff, sweep: 2.2, dir: k % 2 ? -1 : 1, dur: 0.24, stage: k === 2 ? 1 : 0 });
        skillEnemies(3.5, 58, true).forEach(e => skillHit(e, 0.7, { color: 0xc08cff, knock: 1.6 }));
        try { Sfx.whoosh && Sfx.whoosh(k); } catch (e) {}
      }, k * 120);
      vibrate(14); break;
    }
    case 'death-skull': {
      const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror && Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z) < 8.5).sort((a, b) => a.hp - b.hp);
      const tgt = list[0];
      if (!tgt) { toast('💀 8m 내에 표식할 적이 없어요'); return false; }
      tgt.markT = 5.0;
      spawnRing(tgt.pos.x, tgt.pos.y, { color: 0xc0282e, r0: 0.5, r1: 2.2, dur: 0.6, opacity: 0.9, y: 0.09 });
      spawnBeam(tgt.pos.x, tgt.pos.y, 0xc0282e, { dur: 0.8, r: 0.24, h: 7 });
      const dmg = skillHit(tgt, 1.8, { color: 0xc0282e, knock: 3, stage: 2 });
      const idx = GAME.skillCd.findIndex((v, i) => heroSkills()[i] && heroSkills()[i].id === 'death-skull');
      if (tgt.state === 'dead' && idx >= 0) { GAME.skillCd[idx] = Math.max(0, GAME.skillCd[idx] * 0.5); toast('💀 처형 성공! 쿨다운 50% 반환'); }
      else toast('💀 사형 선고! ' + Math.round(dmg) + ' 피해 · 5초간 받는 피해 +30%');
      sfx('anvil'); vibrate(18); break;
    }
    default: return false;
  }
  spawnRing(player.pos.x, player.pos.z, { color: 0xfff0c0, r0: 0.2, r1: 1.2, dur: 0.25, opacity: 0.6, y: 0.06 });
  return true;
}
let skillUiAcc = 0;
function castSkill(i){
  const sk = heroSkills()[i]; if (!sk) return false;
  if (cutscene.active || player.state === 'down' || !GAME.started) return false;
  if (GAME.level < sk.lv) { toast('🔒 ' + sk.name + ' — Lv.' + sk.lv + '에 해금!'); Sfx.click(); return false; }
  if (GAME.skillCd[i] > 0) { Sfx.click(); return false; }
  if (player.state === 'attack' || player.state === 'down') return false;
  player.facing = player.facing;
  const ok = runSkill(sk);
  if (ok === false) return false;
  GAME.skillCd[i] = sk.cd;
  updateSkillUI(true);
  return true;
}
const SKILL_ART = {
  shield: '<path d="M12 3l7 2.5v5.5c0 4.5-3 7.6-7 9.5-4-1.9-7-5-7-9.5V5.5L12 3Z"/><path d="M12 7.5v7.5"/>',
  scales: '<path d="M12 4v16M6 8h12M6 8l-2.5 5h5L6 8Zm12 0-2.5 5h5L18 8ZM8 20h8"/>',
  sword: '<path d="M19 4l1 1-9 11-3 2 2-3z"/><path d="M7 16l-2 3 3-1M13 10l2 2"/>',
  dagger: '<path d="M7 17L18 6l1.5-.5-.5 1.5L8 18z"/><path d="M6 15l4 4"/>',
  axe: '<path d="M5 20l11-13"/><path d="M12 5c4-2 7 0 7 4-3 0-5 2-7 4-2-2-3-5 0-8z"/>',
  roar: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2.2-4.6.3 1.6 1.2 2.4 2.2 2.6C11 8.6 11.2 5.4 12 3Z"/>',
  quake: '<path d="M3 18h18M5 14l3-4 3 5 3-6 3 5 2-3"/>',
  star: '<path d="M12 3l2.4 5.4 5.9.6-4.4 3.9 1.3 5.8L12 15.6 6.8 18.7 8.1 12.9 3.7 9l5.9-.6L12 3Z"/>',
  snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M12 6l-2.5-2M12 6l2.5-2M12 18l-2.5 2M12 18l2.5 2"/>',
  bolt: '<path d="M13 2 4 14h6.5L9.5 22 20 10h-6.5L13 2Z"/>',
  meteor: '<circle cx="17" cy="17" r="3.5"/><path d="M3 3l8.5 8.5M7 2.5 10.5 6M2.5 7 6 10.5"/>',
  smoke: '<path d="M6 18h11a3.5 3.5 0 0 0 .6-6.95A5 5 0 0 0 8 9.5 3.5 3.5 0 0 0 6 18Z"/>',
  fan: '<path d="M12 13 4 6M12 13l8-7M12 13v8M4 19l8-6 8 6"/>',
  skull: '<circle cx="12" cy="11" r="6.5"/><path d="M9.5 10.5h.01M14.5 10.5h.01M10 20v-2.5M14 20v-2.5"/>',
  rune: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M8 10l8 4M16 10l-8 4"/>'
};
const SKILL_ART_BY_ID = { 'shield-bash': 'shield', shield: 'shield', lance: 'sword', scales: 'scales', 'axe-swing': 'axe', roar: 'roar', berserk: 'flame', 'earth-crack': 'quake', 'star-arrow': 'star', 'frozen-orb': 'snow', 'lightning-arc': 'bolt', meteor: 'meteor', backstab: 'dagger', 'smoke-bomb': 'smoke', 'blade-fan': 'fan', 'death-skull': 'skull' };
function skillSvg(id){
  try { if (window.CobaltSkills && CobaltSkills[id]) return '<img class="sk-art" src="' + CobaltSkills[id] + '" width="30" height="30" alt="" aria-hidden="true" draggable="false">'; } catch (e) {}
  const k = SKILL_ART_BY_ID[id] || 'rune';
  if (window.GIcons && GIcons.has(k)) return GIcons.svg(k, 26);
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SKILL_ART[k] + '</svg>';
}
function updateSkillUI(punch){
  const list = heroSkills();
  for (let i = 0; i < 4; i++) {
    const btn = $('#skill' + i); if (!btn) continue;
    const sk = list[i]; if (!sk) continue;
    const locked = GAME.level < sk.lv;
    const cd = Math.max(0, GAME.skillCd[i] || 0);
    const icEl = btn.querySelector('.sk-ic'); if (icEl && icEl.dataset.sk !== sk.id) { icEl.dataset.sk = sk.id; icEl.innerHTML = skillSvg(sk.id); }
    const lk = btn.querySelector('.sk-lock'); if (lk) lk.textContent = locked ? 'Lv.' + sk.lv : '';
    const cdEl = btn.querySelector('.sk-cd'); if (cdEl) cdEl.textContent = cd > 0.05 ? (cd >= 10 ? Math.ceil(cd) : cd.toFixed(1)) : '';
    btn.classList.toggle('locked', locked);
    btn.classList.toggle('cooling', cd > 0.05);
    btn.classList.toggle('ready', !locked && cd <= 0.05);
    btn.style.setProperty('--cdp', cd > 0 ? Math.round(clamp(cd / sk.cd, 0, 1) * 100) + '%' : '0%');
    btn.setAttribute('aria-label', sk.name + (locked ? ' (Lv.' + sk.lv + ' 해금)' : cd > 0 ? ' 쿨다운 ' + cd.toFixed(1) + '초' : ' 사용 가능'));
    if (punch && !locked && cd <= 0.05) { btn.classList.remove('cast'); void btn.offsetWidth; btn.classList.add('cast'); }
  }
}
function tickSkills(dt){
  let changed = false;
  for (let i = 0; i < 4; i++) { if (GAME.skillCd[i] > 0) { GAME.skillCd[i] = Math.max(0, GAME.skillCd[i] - dt); changed = true; } }
  skillUiAcc += dt; if (skillUiAcc > 0.1) { skillUiAcc = 0; updateSkillUI(false); }
}

/* ---------------- 황금 알 훔치기 질주 루프 ---------------- */
const eggCarry = { active: false, nest: null, chaser: null, boostT: 0, mesh: null, time: 0 };
const EGG_NESTS = [
  { id: 'forest', name: '숲의 황금 둥지', x: -31, z: -32, r: 2.4, egg: true, parent: 'dragon', tier: 'high' },
  { id: 'yeti', name: '예티 왕의 둥지', x: 34, z: -39, r: 2.4, egg: true, parent: 'yeti_king', tier: 'rare' },
  { id: 'lair', name: '드래곤 군주의 둥지', x: 46, z: -20, r: 2.6, egg: true, parent: 'dragon_lord', tier: 'legend' }
];
const SAFE_ZONE = { x: -5.2, z: -8.2, r: 3.6 };
function buildEggNests(){
  EGG_NESTS.forEach(n => {
    if (n.group) return;
    const g = new THREE.Group(); g.position.set(n.x, 0, n.z);
    const nestBase = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.24, 8, 20), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.95 }));
    nestBase.rotation.x = Math.PI / 2; nestBase.position.y = 0.25; g.add(nestBase);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffa620, emissiveIntensity: 0.9, roughness: 0.32, metalness: 0.25 }));
    egg.scale.set(1, 1.32, 1); egg.position.y = 0.86; egg.castShadow = true; g.add(egg);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
    gl.position.y = 0.9; gl.scale.setScalar(3.0); g.add(gl);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 4.5; g.add(beam);
    world.add(g); n.group = g; n.glow = gl;
  });
}
function startEggCarry(nest){
  if (eggCarry.active || !nest || !nest.egg) return false;
  nest.egg = false; if (nest.group) nest.group.visible = false;
  eggCarry.active = true; eggCarry.nest = nest; eggCarry.boostT = 0; eggCarry.time = 0;
  const g = new THREE.Group();
  const eggM = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd45e, emissive: 0xffa620, emissiveIntensity: 1.0, roughness: 0.32, metalness: 0.25 }));
  eggM.scale.set(1, 1.3, 1); eggM.castShadow = true; g.add(eggM);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.scale.setScalar(1.7); g.add(gl);
  // v7.4: 알 운반 빛기둥은 은은한 짧은 광채만 (하얀 레이저 기둥 제거)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 2.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 1.0; g.add(beam);
  g.position.set(0, 1.55, -0.46);
  heroRoot.add(g); eggCarry.mesh = g;
  // 화난 부모 몬스터 / AI 도둑 추격
  let chaser = null;
  enemies.forEach(e => { if (!chaser && e.key === nest.parent && e.state !== 'dead' && e.state !== 'captured' && Math.hypot(e.pos.x - nest.x, e.pos.y - nest.z) < 18) chaser = e; });
  if (!chaser) chaser = spawnEnemy(nest.parent, nest.x + 2.4, nest.z + 2.2, { level: (MON[nest.parent] && MON[nest.parent].lvl) || 5 });
  eggCarry.chaser = chaser;
  if (chaser) { chaser.enraged = Math.max(chaser.enraged, 30); if (chaser.state === 'idle') { chaser.state = 'chase'; chaser.stateT = 0; } chaser.say('야! 내 알!!', 2.4); }
  banner('황금 알을 훔쳤다! 집 마당 안전지대로!', 'shiny');
  toast('알 운반 중엔 조금 느려요 · 저스트 대시로 질주 부스트!');
  // v7.2 연출: ! 경고 + 드래곤 포효 + 짧은 슬로모션 + 진동 120ms
  slowMoT = Math.max(slowMoT, 0.95); shake = Math.max(shake, 0.42);
  try { Sfx.gem(); Sfx.telegraph(); Sfx.horn(); } catch (e) {}
  vibrate(120);
  try {
    const al = document.createElement('div'); al.className = 'steal-alert'; al.textContent = '!';
    $('#hud').appendChild(al);
    setTimeout(() => { al.classList.add('out'); setTimeout(() => { if (al.parentNode) al.parentNode.removeChild(al); }, 420); }, 720);
  } catch (e) {}
  const el = $('#eggChip'); if (el) el.hidden = false;
  saveGame();
  return true;
}
function bankEgg(){
  if (!eggCarry.active) return false;
  const nest = eggCarry.nest;
  const rarity = nest && nest.tier === 'legend' ? 'legend' : nest && nest.tier === 'rare' ? 'rare' : 'high';
  eggCarry.active = false; eggCarry.boostT = 0;
  if (eggCarry.mesh) { heroRoot.remove(eggCarry.mesh); eggCarry.mesh = null; }
  const el = $('#eggChip'); if (el) el.hidden = true;
  if (eggCarry.chaser) { eggCarry.chaser.enraged = 0; eggCarry.chaser.say('으앙… 내 알…', 2.0); }
  eggCarry.chaser = null;
  GAME.eggRun.banked = (GAME.eggRun.banked || 0) + 1;
  const coins = rarity === 'legend' ? 400 : rarity === 'rare' ? 220 : 120;
  GAME.coins += coins;
  spawnRing(player.pos.x, player.pos.z, { color: 0xffd45e, r0: 0.5, r1: 4.2, dur: 0.7, opacity: 0.95 });
  spawnBeam(player.pos.x, player.pos.z, 0xffd45e, { dur: 1.8, r: 0.5 });
  spawnBurst(player.pos.x, 1.3, player.pos.z, 0xffe08a, { count: 36, speed: 5.6, up: 3.0 });
  grantEgg(rarity, true);
  const idx = (GAME.eggs || []).length - 1;
  const hatched = idx >= 0 ? hatchEgg(idx) : null;
  toast('🏠 황금 알 안전 확보! +' + coins + '🪙' + (hatched ? ' · ' + hatched.name + ' 부화!' : ''));
  if ((nest && nest.tier === 'legend') || Math.random() < 0.55) grantEgg('high', true);
  addExp(30); addUlt(12); updateHUD(); saveGame();
  return true;
}
function dropEggCarry(msg){
  if (!eggCarry.active) return;
  eggCarry.active = false; eggCarry.boostT = 0;
  if (eggCarry.mesh) { heroRoot.remove(eggCarry.mesh); eggCarry.mesh = null; }
  const el = $('#eggChip'); if (el) el.hidden = true;
  if (eggCarry.chaser) { eggCarry.chaser.enraged = 0; eggCarry.chaser.state = 'idle'; eggCarry.chaser.say('하! 알 돌려받았다!', 2.0); }
  eggCarry.chaser = null;
  if (eggCarry.nest) { eggCarry.nest.egg = true; if (eggCarry.nest.group) eggCarry.nest.group.visible = true; }
  if (msg) toast(msg);
}
function updateEggCarry(dt, t){
  if (!eggCarry.active) return;
  eggCarry.time += dt;
  if (eggCarry.boostT > 0) eggCarry.boostT = Math.max(0, eggCarry.boostT - dt);
  if (eggCarry.mesh) { eggCarry.mesh.position.y = 1.55 + Math.sin(t * 5) * 0.06; eggCarry.mesh.rotation.y = Math.sin(t * 3) * 0.15; }
  // 집 마당 안전지대 도착 → 확보 & 부화
  if (!inHouse && Math.hypot(player.pos.x - SAFE_ZONE.x, player.pos.z - SAFE_ZONE.z) < SAFE_ZONE.r) { bankEgg(); return; }
  if (player.state === 'down') { dropEggCarry('🥚 알을 떨어뜨렸다… 다시 노려 보자!'); }
  const fill = $('#eggBarFill'); if (fill) { const d = Math.hypot(player.pos.x - SAFE_ZONE.x, player.pos.z - SAFE_ZONE.z); fill.style.width = clamp(1 - (d - SAFE_ZONE.r) / 34, 0.02, 1) * 100 + '%'; }
}

/* ---------------- 접기/펼치기 온라인 채팅 필 ---------------- */
const ChatUI = (function(){
  let log = [], unread = 0, open = false, inited = false, soloHinted = false;
  function esc(t){ return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function renderLog(){
    const el = $('#chatLog'); if (!el) return;
    el.innerHTML = log.slice(-40).map(m => m.sys ? '<div class="chat-line sys">' + esc(m.text) + '</div>' : '<div class="chat-line' + (m.mine ? ' mine' : '') + '"><b>' + esc(m.from) + '</b>' + esc(m.text) + '</div>').join('') || '<div class="chat-empty">아직 대화가 없어요. 한 줄 남겨 보세요.</div>';
    el.scrollTop = el.scrollHeight;
  }
  function online(){ return !!(Net && (Net.status === 'online' || (Net.room && Net.status !== 'offline')) && Net.room); }
  function sync(){
    const room = Net && Net.room ? Net.room : '';
    const on = online();
    const st = $('#chatStatus'); if (st) st.textContent = on ? ('방 ' + room + ' · 온라인') : '혼자 모험 중';
    const rm = $('#chatRoom'); if (rm) rm.textContent = on ? ('방 ' + room + ' 채팅') : '온라인 채팅';
    const inp = $('#chatInput'); if (inp) inp.disabled = false;
    const b = $('#chatBtn'); if (b) b.classList.toggle('online', on);
  }
  function setOpen(v){
    open = !!v;
    const dock = $('#chatDock'); if (dock) dock.dataset.open = open ? '1' : '0';
    const p = $('#chatPanel'); if (p) p.setAttribute('aria-hidden', open ? 'false' : 'true');
    const b = $('#chatBtn'); if (b) { b.classList.toggle('on', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    if (open) { unread = 0; const u = $('#chatUnread'); if (u) { u.hidden = true; u.textContent = '0'; } renderLog(); try { setTimeout(() => { const i = $('#chatInput'); if (i && document.activeElement !== i) i.focus({ preventScroll: true }); try { syncViewport(); } catch (er) {} }, 120); } catch (e) {} }
    sync(); try { if (typeof syncViewport === 'function') syncViewport(); } catch (e) {}
    try { if (open) ensureHistGuard(); else releaseHistGuard(); } catch (e) {}
  }
  function push(from, text, mine, sys){
    log.push({ from: from || '용사', text: String(text || '').replace(/</g, '&lt;').slice(0, 80), mine: !!mine, sys: !!sys });
    if (log.length > 60) log.shift();
    if (!open && !sys) { unread++; const u = $('#chatUnread'); if (u) { u.hidden = false; u.textContent = unread > 9 ? '9+' : String(unread); } }
    renderLog(); sync();
  }
  function send(){
    const inp = $('#chatInput'); if (!inp) return false;
    const text = (inp.value || '').trim().slice(0, 40); if (!text) return false;
    inp.value = '';
    const name = GAME.name || '용사';
    push('[나] ' + name, text, true);
    if (online()) {
      try { if (Net && typeof Net.rawSend === 'function') Net.rawSend({ t: 'chat', id: Net.myId, name, text }); } catch (e) {}
    } else {
      if (!soloHinted) { soloHinted = true; push('', '혼자 모험 중이라 내 채팅 기록에만 저장돼요. 메뉴 → 멀티에서 방을 만들면 친구와 나눌 수 있어요.', false, true); }
    }
    try { showPlayerBubble(text, 3.0); } catch (e) {}
    try { Sfx.unlock(); Sfx.click(); } catch (e) {}
    try { inp.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }
  function init(){
    if (inited) return; inited = true;
    const btn = $('#chatBtn'), close = $('#chatClose'), sendB = $('#chatSend'), inp = $('#chatInput');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); try { Sfx.unlock(); window.Animalese && Animalese.unlock(); } catch (er) {} setOpen(!open); });
    if (close) close.addEventListener('click', (e) => { e.preventDefault(); setOpen(false); });
    if (sendB) sendB.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); send(); });
    if (inp) {
      inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); send(); }
      });
      inp.addEventListener('keyup', (e) => e.stopPropagation());
      inp.addEventListener('keypress', (e) => e.stopPropagation());
      inp.addEventListener('pointerdown', (e) => e.stopPropagation());
      inp.addEventListener('focus', () => { try { Sfx.unlock(); } catch (er) {} });
    }
    document.querySelectorAll('#chatDock [data-emote]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); push(GAME.name || '용사', b.dataset.emote, true); try { Net.sendEmote(b.dataset.emote); } catch (er) {} }));
    renderLog(); sync();
  }
  return { init, push, setOpen, sync, send, isOpen(){ return open; }, log(){ return log; } };
})();

/* ---------------- 풀스크린 토글 ---------------- */
function toggleFullscreen(){
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) {
        const p = el.requestFullscreen({ navigationUI: 'hide' });
        if (p && p.then) p.then(() => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
      } else { toast('이 브라우저는 전체 화면을 지원하지 않아요 — 홈 화면에 추가하면 꽉 찬 화면으로 즐길 수 있어요!'); return; }
    } else if (document.exitFullscreen) document.exitFullscreen();
  } catch (e) { toast('전체 화면을 열 수 없어요'); }
}
document.addEventListener('fullscreenchange', () => {
  const b = $('#btnFull'); if (b) { b.setAttribute('aria-pressed', document.fullscreenElement ? 'true' : 'false'); b.classList.toggle('on', !!document.fullscreenElement); }
  setTimeout(onResize, 120);
});

/* ---------------- 스토리 ↔ 자유 모드 전환 칩 ---------------- */
function toggleMode(){
  GAME.mode = GAME.mode === 'free' ? 'story' : 'free';
  updateStoryUI(); updateMissionUI(); saveGame(); Sfx.click();
  toast(GAME.mode === 'free' ? '🕊️ 자유 모드 — 퀘스트 없이 자유롭게! (보스·농사·미니게임 언제든)' : '📜 스토리 모드 — 1장부터 차근차근!');
  return GAME.mode;
}

/* ---------------- v7.6 3D 오프닝 코믹 시네마틱 「보물 쿡!」 (24.8초 · 7컷 · 단일 큐 테이블 · 스킵/일시정지) ---------------- */
const cutscene = { active: false, paused: false, t: 0, dur: 24.8, save: null, sub: '', line: '', onDone: null, fired: {}, curLine: null, curCue: null, cueIdx: -1, shake: 0, fxT: 0, slowT: 0, speed: 0, lord: null, minions: [], cutPets: [], pan: null, pattyRaw: null, pattyCooked: null, dish: null, panLight: null, cast: {} };
/* v7.6: 단일 큐 테이블 — 자막·카메라·FOV·배우 동작·FX·사운드가 같은 타임라인에 묶인다 */
const CUT_CUES = [
  { id: 1, t: 0.0, dur: 3.2, tag: '1 · 보물 쿡 광장', sub: '어느 평화로운 날, 보물 쿡 광장에 고소한 냄새가 퍼졌다…', voice: 'system',
    cam: [[-2.8, 2.8, 12.3], [0.2, 3.5, 11.5]], look: [[0.5, 2.65, 1.7], [0.1, 2.75, 1.4]], fov: [50, 48], ease: 'io', arc: 0.35 },
  { id: 2, t: 3.2, dur: 3.6, tag: '2 · 해골 군주 습격!', sub: '쾅! 해골 군주: "보물도… 요리도… 전부 내 것이다!"', voice: 'dragon',
    cam: [[-2.0, 1.2, 8.4], [-2.9, 1.65, 7.2]], look: [[-4.6, 2.3, 2.2], [-4.45, 2.75, 2.2]], fov: [56, 46], ease: 'out' },
  { id: 3, t: 6.8, dur: 3.4, tag: '3 · 펫들의 반응', sub: '강아지: "멍! 냄새가 나! …근데 해골이 너무 무서워!!"', voice: 'mina',
    cam: [[0.15, 1.15, 10.7], [0.55, 1.02, 9.9]], look: [[0.4, 0.72, 6.2], [0.5, 0.78, 6.25]], fov: [50, 56], ease: 'io' },
  { id: 4, t: 10.2, dur: 3.2, tag: '4 · 보물 쿡의 결심', sub: '셰프: "걱정 마! 오늘 저녁은 내가 해결한다 — 보물 쿡!"', voice: 'hero',
    cam: [[-2.0, 1.25, 14.3], [2.2, 1.55, 13.6]], look: [[0.62, 1.42, 9.4], [0.56, 1.36, 9.4]], fov: [42, 54], ease: 'io', fovKick: { at: 1.3, amt: 11 } },
  { id: 5, t: 13.4, dur: 3.6, tag: '5 · 지글지글 뒤집기!', sub: '팬에 재료를 올리고… 한 번에 뒤집어!! "PERFECT!!"', voice: 'chief',
    cam: [[2.7, 2.35, 15.9], [2.25, 2.2, 15.2]], look: [[1.42, 1.42, 9.85], [1.42, 1.5, 9.85]], fov: [58, 62], ease: 'io' },
  { id: 6, t: 17.0, dur: 3.6, tag: '6 · 냠냠, 같이 싸우자!', sub: '펫들: "냠냠! 힘났다!! 해골 군주, 각오해라!!"', voice: 'mina',
    cam: [[0.8, 1.7, 13.8], [0.35, 1.55, 13.4]], look: [[1.35, 0.95, 9.95], [1.25, 1.05, 9.7]], fov: [50, 54], ease: 'io' },
  { id: 7, t: 20.6, dur: 4.2, tag: '7 · 모험 시작!', sub: '해골 군주: "…잠깐. 그 냄새… 나도 한 입만!!" — 보물 쿡의 모험이 시작된다!', voice: 'dragon',
    cam: [[1.6, 2.1, 12.6], [-0.6, 1.8, 10.2]], look: [[-2.6, 1.9, 5.4], [-3.9, 2.4, 2.6]], fov: [46, 40], ease: 'out',
    cam2: { at: 1.25, dur: 1.0, cam: [[-0.6, 1.8, 10.2], [0.0, 4.4, 15.4]], look: [[-3.9, 2.4, 2.6], [0.9, 1.9, 6.4]], fov: [56, 58], ease: 'out' } }
];
const CUT_ACTOR_INTRO = { chief: 2, wizard: 2, thief: 2 };
const CUT_LINES = CUT_CUES.map(c => ({ t: c.t, tag: c.tag, text: c.sub, voice: c.voice }));
const CUT_DUR = CUT_CUES[CUT_CUES.length - 1].t + CUT_CUES[CUT_CUES.length - 1].dur;
function easeIOc(x){ x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function easeOutCubic(x){ x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
function easeOutBack(x){ x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
function cutLerp(a, b, k){ return a + (b - a) * k; }
function cutShake(amount){ cutscene.shake = Math.max(cutscene.shake || 0, amount); }
/* ---------- v7.5 만화풍 벡터 감정 팝업 마크 + 마이크로 표정 연기 (컷신 · NPC · 펫 공용) ---------- */
const EMOTES = [];
const EMOTE_SVG = {
  '!': '<svg viewBox="0 0 56 56" aria-hidden="true"><g class="em-ray" stroke="#F2F4F7" stroke-width="3.4" stroke-linecap="round"><path d="M28 3v6M12 8l4 5M44 8l-4 5M4 21h6M52 21h-6"/></g><path d="M28 12l-5 21h10z" fill="#F2F4F7"/><circle cx="28" cy="42" r="4.2" fill="#F2F4F7"/></svg>',
  '?': '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M17 20c1-8 7-12 14-12 8 0 13 5 13 11 0 9-11 9-12 17" fill="none" stroke="#F2F4F7" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="46" r="4.2" fill="#F2F4F7"/></svg>',
  'drop': '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M28 7c6 9 11 14 11 22a11 11 0 0 1-22 0c0-8 5-13 11-22z" fill="#BFE6FF" stroke="#F2F4F7" stroke-width="2.4"/><path d="M23 29c0 4 2 6 5 7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><g class="em-drip" fill="#BFE6FF"><circle class="d1" cx="12" cy="30" r="3"/><circle class="d2" cx="45" cy="36" r="2.6"/><circle class="d3" cx="18" cy="44" r="2.2"/></g></svg>',
  'anger': '<svg viewBox="0 0 56 56" aria-hidden="true"><g fill="none" stroke="#FF7A7A" stroke-width="5" stroke-linecap="round"><path d="M14 14c6 2 9 5 10 11M42 14c-6 2-9 5-10 11M14 42c6-2 9-5 10-11M42 42c-6-2-9-5-10-11"/></g></svg>',
  'cold': '<svg viewBox="0 0 56 56" aria-hidden="true"><g stroke="#BFE6FF" stroke-width="4" stroke-linecap="round"><path d="M28 5v46M8 16l40 24M48 16L8 40"/><path d="M23 9l5 5 5-5M23 47l5-5 5 5" stroke-width="3"/></g></svg>',
  'sparkle': '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M28 4l4.6 13.4L46 22l-13.4 4.6L28 40l-4.6-13.4L10 22l13.4-4.6z" fill="#FFF2B8" stroke="#F2F4F7" stroke-width="2"/><path d="M44 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F2F4F7"/><path d="M12 40l1.4 3.6L17 45l-3.6 1.4L12 50l-1.4-3.6L7 45l3.6-1.4z" fill="#BFE6FF"/></svg>',
  'heart': '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M28 47C12 36 7 28 7 20a11 11 0 0 1 21-5 11 11 0 0 1 21 5c0 8-5 16-21 27z" fill="#FF8FB0" stroke="#F2F4F7" stroke-width="2.4"/></svg>',
  'scream': '<svg viewBox="0 0 56 56" aria-hidden="true"><text x="28" y="45" font-size="46" text-anchor="middle">😱</text></svg>',
  'fire': '<svg viewBox="0 0 56 56" aria-hidden="true"><text x="28" y="45" font-size="46" text-anchor="middle">🔥</text></svg>',
  'laugh': '<svg viewBox="0 0 56 56" aria-hidden="true"><text x="28" y="45" font-size="46" text-anchor="middle">🤣</text></svg>',
  'zzz': '<svg viewBox="0 0 56 56" aria-hidden="true"><g fill="none" stroke="#CFE2FF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path class="z1" d="M8 34h12l-12 14h12"/><path class="z2" d="M24 20h14l-14 16h14"/><path class="z3" d="M38 6h12l-12 13h12"/></g></svg>'
};
function emoteModalOpen(){ try { return !!document.querySelector('#worldMap.open, #menuDrawer.open, #shopPanel.open, #dialog.open, #creatorScr.open'); } catch (e) { return false; } }
function popEmote(anchor, kind, opt){
  opt = opt || {}
  if (kind === 'heart' && anchor && anchor.userData && (anchor.userData.v79Pet || anchor.userData.isPet)) return;
  try {
    if (emoteModalOpen()) return null; // v7.7: 모달(지도·메뉴·상점·대화·꾸미기) 위로 감정 스티커가 떠오르지 않게
    let layer = document.getElementById('emoteLayer');
    if (!layer) { layer = document.createElement('div'); layer.id = 'emoteLayer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
    const el = document.createElement('div'); el.className = 'emote em-' + kind;
    el.innerHTML = EMOTE_SVG[kind] || EMOTE_SVG['!'];
    layer.appendChild(el);
    const e = { el, kind, anchor, offY: opt.offY == null ? 2.35 : opt.offY, t: 0, dur: opt.dur == null ? 1.6 : opt.dur, world: opt.world || null };
    EMOTES.push(e); return e;
  } catch (e) { return null; }
}
const _emV = new THREE.Vector3();
function updateEmotes(dt){
  if (!EMOTES.length) return;
  // v7.7: 모달이 열리면 떠 있던 감정/하트 스티커도 즉시 숨김
  const _el = document.getElementById('emoteLayer'); if (_el) _el.style.visibility = emoteModalOpen() ? 'hidden' : '';
  for (let i = EMOTES.length - 1; i >= 0; i--) {
    const e = EMOTES[i]; e.t += dt;
    if (e.t >= e.dur) { try { e.el.remove(); } catch (er) {} EMOTES.splice(i, 1); continue; }
    let x = 0, y = 0, z = 0;
    if (e.anchor && e.anchor.isObject3D) { e.anchor.getWorldPosition(_emV); x = _emV.x; y = _emV.y + e.offY; z = _emV.z; }
    else if (e.world) { x = e.world.x; y = e.world.y + e.offY; z = e.world.z; }
    else if (e.anchor) { x = e.anchor.x; y = (e.anchor.y || 0) + e.offY; z = e.anchor.z; }
    const p = project(x, y, z);
    if (!p.visible) { e.el.style.opacity = '0'; continue; }
    const k = e.t / e.dur;
    const popIn = e.t < 0.24 ? easeOutBack(e.t / 0.24) : 1;
    const fade = k > 0.82 ? Math.max(0, 1 - (k - 0.82) / 0.18) : 1;
    const float = Math.min(1, k) * 9;
    e.el.style.left = p.x.toFixed(1) + 'px'; e.el.style.top = (p.y - float).toFixed(1) + 'px';
    e.el.style.opacity = String(fade);
    const pulse = e.kind === 'anger' ? (1 + 0.08 * Math.sin(e.t * 17)) : 1;
    e.el.style.transform = 'translate(-50%,-100%) scale(' + (popIn * pulse).toFixed(3) + ')';
  }
}
function clearEmotes(){ EMOTES.slice().forEach(e => { try { e.el.remove(); } catch (er) {} }); EMOTES.length = 0; }

/* 자막은 타자기 효과 없이 전체 문장을 즉시 표시 */
function cutSubtitle(line){
  if (line && typeof line === 'object') line = line.text || '';
  cutscene.line = String(line || '');
  const el = $('#cutSub'); if (el) el.textContent = cutscene.line;
  try { window.Animalese && window.Animalese.stop && window.Animalese.stop(); } catch (e) {}
  try { const cur = CUT_LINES.find(l => l.text === cutscene.line); if (window.Animalese && window.Animalese.speak && cur) window.Animalese.speak(cutscene.line, cur.voice || 'system', { step: 0.05 }); } catch (e) {}
}
/* v7.6: AnimationAction reset().setEffectiveWeight(1).play() + crossFadeTo + mixer.update(0) — 컷 전환마다 확실히 리셋 */
function cutPlay(actor, name, opt){
  if (!actor || !actor.mixer) return;
  opt = opt || {};
  const next = actor.acts[name] || actor.acts.idle; if (!next) return;
  const prev = actor.curAction;
  next.reset(); next.setEffectiveWeight(1); next.setEffectiveTimeScale(opt.ts || 1);
  if (opt.once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; } else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
  next.play();
  if (prev && prev !== next) { try { prev.crossFadeTo(next, opt.fade == null ? 0.12 : opt.fade, false); } catch (e) { try { prev.stop(); } catch (er) {} } }
  actor.curAction = next; actor.curName = name;
  actor.mixer.update(0);
}
function heroCut(name, opt){
  opt = opt || {};
  const a = heroActions && heroActions[name]; if (!a) return;
  const prev = heroCut._cur;
  a.reset(); a.setEffectiveWeight(1); a.setEffectiveTimeScale(opt.ts || 1);
  if (opt.once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
  a.play();
  if (prev && prev !== a) { try { prev.crossFadeTo(a, opt.fade == null ? 0.12 : opt.fade, false); } catch (e) { try { prev.stop(); } catch (er) {} } }
  heroCut._cur = a; currentAnimName = name;
  if (heroMixer) heroMixer.update(0);
}
function resetCutPos(actor, x, z, ry){ if (!actor) return; actor.group.position.set(x, 0, z); actor.group.rotation.set(0, ry || 0, 0); actor.group.scale.setScalar(1); }
function makeCutSkel(kind, height, x, z, ry, gear, tint){
  const tpl = LIB.skeletons[kind]; if (!tpl) return null;
  const m = cloneModel(tpl); const rawH = (tpl.userData && tpl.userData.rawH) || 2.5; const sc = height / rawH;
  m.scale.setScalar(sc);
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; if (tint && !/glow|eye/i.test(o.material.name || '')) o.material.color.multiply(new THREE.Color(tint)); } } });
  try { equipSkeleton(m, gear); } catch (e) {}
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); g.rotation.y = ry || 0; g.visible = false; scene.add(g);
  const mixer = new THREE.AnimationMixer(m); const by = {}; (tpl.animations || []).forEach(c => by[c.name] = c);
  const mk = (n) => by[n] ? mixer.clipAction(by[n]) : null;
  const acts = { idle: mk('Idle') || mixer.clipAction((tpl.animations || [])[0]), walk: mk('Walking_A'), run: mk('Running_A'), attack: mk('1H_Melee_Attack_Slice_Diagonal') || mk('1H_Melee_Attack_Chop'), hit: mk('Hit_A'), cheer: mk('Cheer') };
  const actor = { group: g, model: m, mixer, acts, curAction: null, curName: '', base: { x, z, ry: ry || 0 } };
  return actor;
}
function makeCutPet(key, height, x, z, ry){
  const tpl = LIB.pets[key]; if (!tpl) return null;
  const m = cloneModel(tpl); const rawH = (tpl.userData && tpl.userData.rawH) || 1.5; const sc = height / rawH;
  m.scale.setScalar(sc); m.position.y = -(tpl.userData && tpl.userData.rawMinY ? tpl.userData.rawMinY : 0) * sc; m.rotation.y = ry || 0;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; o.material.userData.v7glb = true; } } });
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); g.rotation.y = ry || 0; g.visible = false; scene.add(g);
  const mixer = new THREE.AnimationMixer(m); const by = {}; (tpl.animations || []).forEach(c => by[c.name] = c);
  const mk = (n) => by[n] ? mixer.clipAction(by[n]) : null;
  const acts = { idle: mk('idle') || mixer.clipAction((tpl.animations || [])[0]), walk: mk('walk'), run: mk('run'), eat: mk('eat') };
  return { group: g, model: m, mixer, acts, curAction: null, curName: '', base: { x, z, ry: ry || 0 } };
}
function buildCutActors(){
  if (cutscene.cast.built) return;
  cutscene.cast.built = true;
  try {
    // 해골 군주 (Giant Skeleton Lord 2.2×) + 뼈 꼬마 2명
    const lord = makeCutSkel('warrior', 3.3, -4.5, 2.2, 0.62, { r: 'skeleton_axe', l: 'skeleton_shield_large_a' }, 0xc8a8ff);
    if (lord) {
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xa070ff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); gs.position.y = 1.7; gs.scale.setScalar(5.2); lord.group.add(gs);
      const rg = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.3, 36), new THREE.MeshBasicMaterial({ color: 0xa070ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.07; lord.group.add(rg);
    }
    cutscene.lord = lord;
    cutscene.minions = [makeCutSkel('minion', 1.55, -6.8, 4.6, 0.85, { r: 'skeleton_blade' }, 0xd8e6b0), makeCutSkel('minion', 1.5, -2.4, 3.6, 0.2, null, 0xbfe8ff)].filter(Boolean);
    // 큐브 펫 2마리 (강아지·고양이)
    cutscene.cutPets = [makeCutPet('dog', 0.98, -0.85, 6.1, 0.22), makeCutPet('cat', 0.9, 1.78, 6.45, -0.16)].filter(Boolean);
    // 요리 팬 · 패티 · 완성 버거 소품
    if (LIB.cook.pan_a) { cutscene.pan = catPlace(scene, 'cook', 'pan_a', 1.45, 9.92, { scale: 0.4, y: 0.86, noGround: true }); if (cutscene.pan) { cutscene.pan.visible = false; cutscene.pan.userData.baseY = 0.86; } }
    if (LIB.cook.food_ingredient_burger_uncooked) { cutscene.pattyRaw = catPlace(scene, 'cook', 'food_ingredient_burger_uncooked', 1.45, 9.92, { scale: 0.18, y: 0.98, noGround: true }); if (cutscene.pattyRaw) cutscene.pattyRaw.visible = false; }
    if (LIB.cook.food_ingredient_burger_cooked) { cutscene.pattyCooked = catPlace(scene, 'cook', 'food_ingredient_burger_cooked', 1.45, 9.92, { scale: 0.18, y: 0.98, noGround: true }); if (cutscene.pattyCooked) cutscene.pattyCooked.visible = false; }
    if (LIB.cook.food_burger) { cutscene.dish = catPlace(scene, 'cook', 'food_burger', 1.45, 10.0, { scale: 0.28, y: 0.06, noGround: true }); if (cutscene.dish) cutscene.dish.visible = false; }
    // v7.9: 오른손 소켓에 쥔 프라이팬 + 공중으로 높이 튀어오르는 3D 버거
    try {
      if (LIB.cook.pan_a) { const pm = cloneModel(LIB.cook.pan_a); pm.scale.setScalar(0.85); pm.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); const hg = new THREE.Group(); hg.add(pm); hg.visible = false; cutscene.panHand = hg; }
      if (LIB.cook.food_burger) { cutscene.burger = catPlace(scene, 'cook', 'food_burger', 1.62, 9.95, { scale: 0.36, y: 1.15, noGround: true }); if (cutscene.burger) { cutscene.burger.visible = false; cutscene.burger.traverse(o => { if (o.isMesh) o.castShadow = true; }); } }
    } catch (e) {}
    const pl = new THREE.PointLight(0xffb060, 0, 14, 2); pl.position.set(1.45, 2.1, 9.9); scene.add(pl); cutscene.panLight = pl;
  } catch (e) { console.warn('cut actors', e); }
}
function ensureCutDom(){
  try {
    const sp = $('#cutSpeed');
    if (sp && !sp.dataset.built) { sp.dataset.built = '1'; let h = ''; for (let i = 0; i < 24; i++) { const right = i % 2 === 1; const top = 3 + (i * 37 % 94); const len = 42 + (i * 53 % 92); const delay = ((i * 17) % 50) / 100; const dur = 0.3 + ((i * 13) % 27) / 100; h += '<i style="top:' + top.toFixed(1) + '%;' + (right ? 'right' : 'left') + ':-10px;width:' + len + 'px;animation-delay:' + delay.toFixed(2) + 's;animation-duration:' + dur.toFixed(2) + 's"></i>'; } sp.innerHTML = h; }
  } catch (e) {}
  try { if (!$('#openPause')) { const sk = $('#openSkip'); if (sk) { const pb = document.createElement('button'); pb.type = 'button'; pb.id = 'openPause'; pb.className = 'cut-skip'; pb.setAttribute('aria-label', '일시정지'); pb.textContent = '일시정지'; sk.parentNode.insertBefore(pb, sk); } } } catch (e) {}
}
function startOpeningCutscene(force){
  if (cutscene.active) return;
  if (!GAME.story) GAME.story = { chapter: 0, prog: {}, fragments: 0, flags: {} };
  if (GAME.story.cutsceneSeen && !force) return;
  clearAllFX(); clearEmotes();
  cutscene.active = true; cutscene.paused = false; cutscene.t = 0; cutscene.fired = {}; cutscene.curLine = null; cutscene.curCue = null; cutscene.cueIdx = -1; cutscene.shake = 0; cutscene.fxT = 0; cutscene.slowT = 0; cutscene.speed = 0;
  cutscene.save = { dayT: dayCycle.t, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, heroRot: heroRoot.rotation.y, fov: camera.fov };
  document.body.classList.add('cut-on'); document.body.classList.remove('cut-paused');
  try { v79SignsVisible(false); } catch (e) {}
  const oc = $('#openCut'); if (oc) { oc.style.display = ''; oc.style.opacity = ''; oc.style.visibility = ''; oc.classList.add('on'); oc.setAttribute('aria-hidden', 'false'); }
  ensureCutDom();
  const pb = $('#openPause'); if (pb) { pb.textContent = '일시정지'; pb.setAttribute('aria-label', '일시정지'); pb.classList.remove('on'); pb.disabled = false; }
  const pf = $('#cutProgFill'); if (pf) pf.style.width = '0%';
  buildCutActors();
  // 컷1부터 밝고 선명한 낮 (프레임 1 즉시 밝게!)
  npcs.forEach(n => { if (n.group) n.group.visible = false; if (n.labelEl) n.labelEl.style.opacity = '0'; if (n.markEl) n.markEl.style.opacity = '0'; });
  if (pet.group) pet.group.visible = false; workers.forEach(w => { if (w.group) w.group.visible = false; if (w.bubbleEl) w.bubbleEl.style.display = 'none'; });
  dayCycle.t = 0.24; lastMood = ''; try { updateDayNight(0); } catch (e) {}
  try { sun.intensity = 2.15; hemi.intensity = 0.62; skyFill.intensity = 0.36; rimLight.intensity = 0.45; renderer.toneMappingExposure = 1.02; } catch (e) {}
  if (Sfx.setMood) Sfx.setMood('day');
  try { Animalese.unlock(); } catch (e) {}
  if (typeof Sfx.setAmbient === 'function') Sfx.setAmbient(false, false);
  heroRoot.position.set(0.6, 0, 9.4); heroRoot.rotation.set(0, 0.35, 0); heroRoot.scale.setScalar(1); player.facing = 0.35; player.pos.set(0.6, 0, 9.4);
  try { if (heroActions && heroActions['Idle_Loop']) heroCut('Idle_Loop', { fade: 0.05 }); else playHero('Idle_Loop', { loop: true, fade: 0.1 }); } catch (e) {}
  if (cutscene.lord) resetCutPos(cutscene.lord, -9.5, -1.5, 0.5);
  cutscene.minions.forEach((m, i) => resetCutPos(m, -8.6 - i * 1.1, 0.8 + i * 1.3, 0.5));
  cutscene.cutPets.forEach(p => resetCutPos(p, p.base.x, p.base.z, p.base.ry));
  const sk = $('#openSkip'); if (sk) { sk.disabled = false; sk.textContent = '스킵'; }
  if (GAME.gfx === 'low') cloudSprites.forEach((c, i) => { if (i >= 4) c.visible = false; });
}
function toggleCutscenePause(){
  if (!cutscene.active) return false;
  cutscene.paused = !cutscene.paused;
  document.body.classList.toggle('cut-paused', cutscene.paused);
  const pb = $('#openPause'); if (pb) { pb.textContent = cutscene.paused ? '재생' : '일시정지'; pb.setAttribute('aria-label', cutscene.paused ? '재생' : '일시정지'); pb.classList.toggle('on', cutscene.paused); }
  if (cutscene.paused) { try { window.Animalese && window.Animalese.stop && window.Animalese.stop(); } catch (e) {} }
  try { Sfx.click(); } catch (e) {}
  return cutscene.paused;
}
function cutFlash(on){
  try { const fl = $('#cutFlash'); if (!fl) return; fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 110); } catch (e) {}
}
function cutAnnounce(text, size){
  try { const al = document.createElement('div'); al.className = 'steal-alert'; al.textContent = text; if (size) al.style.fontSize = size + 'px'; $('#hud').appendChild(al); setTimeout(() => { al.classList.add('out'); setTimeout(() => { if (al.parentNode) al.parentNode.removeChild(al); }, 420); }, 1000); } catch (e) {}
}
function enterCutCue(ci){
  const c = CUT_CUES[ci]; cutscene.cueIdx = ci; cutscene.curCue = c; cutscene.curLine = null; cutscene.fxT = 0;
  const lord = cutscene.lord, mins = cutscene.minions, cps = cutscene.cutPets;
  cutSubtitle(c.sub); const tg = $('#cutTag'); if (tg) tg.textContent = c.tag || '';
  if (lord) lord.group.visible = c.id >= 2;
  mins.forEach(m => { if (m) m.group.visible = c.id >= 2; });
  cps.forEach(p => { if (p) { p.group.visible = true; p.group.rotation.z = 0; } });
  if (cutscene.pan) cutscene.pan.visible = c.id === 5 && !cutscene.panHandOn;
  if (cutscene.panHand) cutscene.panHand.visible = c.id === 5;
  if (cutscene.burger && c.id !== 5) cutscene.burger.visible = false;
  if (cutscene.panLight) cutscene.panLight.intensity = c.id === 5 ? 2.0 : 0;
  if (cutscene.dish) cutscene.dish.visible = c.id >= 6;
  if (cutscene.pattyRaw) cutscene.pattyRaw.visible = false;
  if (cutscene.pattyCooked) cutscene.pattyCooked.visible = false;
  if (c.id === 1) {
    if (lord) { resetCutPos(lord, -9.5, -1.5, 0.5); cutPlay(lord, 'idle', { fade: 0.05, restart: true }); }
    mins.forEach((m, i) => { if (m) { resetCutPos(m, -8.6 - i * 1.1, 0.8 + i * 1.3, 0.5); cutPlay(m, 'idle', { fade: 0.05, restart: true }); } });
    cps.forEach(p => cutPlay(p, 'idle', { fade: 0.05, restart: true }));
    try { Sfx.bell && Sfx.bell(); } catch (e) {}
    popEmote(cps[0] && cps[0].group, 'sparkle', { offY: 1.35, dur: 1.7 });
  } else if (c.id === 2) {
    if (lord) { resetCutPos(lord, -8.2, -1.2, 0.65); cutPlay(lord, 'run', { ts: 0.9, restart: true }); }
    mins.forEach((m, i) => { if (m) { resetCutPos(m, -7.4 - i * 1.0, 0.8 + i * 1.4, 0.5); cutPlay(m, 'run', { ts: 0.95, restart: true }); } });
    cps.forEach(p => cutPlay(p, 'idle'));
    try { Sfx.whoosh && Sfx.whoosh(0); } catch (e) {}
  } else if (c.id === 3) {
    heroRoot.position.set(-2.8, 0, 9.8); heroRoot.rotation.set(0, 0.55, 0);
    cps.forEach(p => cutPlay(p, 'idle', { fade: 0.1 }));
    if (lord) { cutPlay(lord, 'idle', { fade: 0.1 }); }
    try { Sfx.petWhine && Sfx.petWhine(); } catch (e) {}
  } else if (c.id === 4) {
    heroRoot.position.set(0.6, 0, 9.4); heroRoot.rotation.set(0, 0.35, 0);
    cps.forEach(p => popEmote(p && p.group, 'sparkle', { offY: 1.3, dur: 1.5 }));
  } else if (c.id === 5) {
    try {
      const _hand = heroModel && (heroModel.getObjectByName('handslotr') || heroModel.getObjectByName('handslot.r') || heroModel.getObjectByName('hand_r') || heroModel.getObjectByName('wrist.r'));
      if (cutscene.panHand && _hand) { if (cutscene.panHand.parent) cutscene.panHand.parent.remove(cutscene.panHand); _hand.add(cutscene.panHand); cutscene.panHand.position.set(0.04, 0.12, 0.32); cutscene.panHand.rotation.set(-1.12, 0.18, 0.1); cutscene.panHand.visible = true; cutscene.panHandOn = true; }
    } catch (e) {}
    if (cutscene.pattyRaw) { cutscene.pattyRaw.visible = false; }
    if (cutscene.pan) cutscene.pan.position.set(1.62, 1.15, 9.95);
    popEmote(heroRoot, 'fire', { offY: 2.3, dur: 1.5 });
    popEmote(heroRoot, 'sparkle', { offY: 2.05, dur: 1.7 });
    popEmote(cps[0] && cps[0].group, 'sparkle', { offY: 1.3, dur: 1.5 });
  } else if (c.id === 6) {
    cps.forEach(p => cutPlay(p, 'eat', { restart: true, ts: 1.15 }));
    if (cutscene.dish) cutscene.dish.visible = true;
    if (lord) cutPlay(lord, 'idle', { fade: 0.1 });
  } else if (c.id === 7) {
    if (lord) { resetCutPos(lord, -4.6, 2.4, 0.62); cutPlay(lord, 'idle', { restart: true }); }
    cps.forEach(p => cutPlay(p, 'idle', { restart: true }));
    popEmote(lord && lord.group, '?', { offY: 3.85, dur: 1.7 });
    popEmote(lord && lord.group, 'anger', { offY: 4.15, dur: 1.9 });
  }
}
function updateCutsceneCam(c, lt, dur, realDt){
  let key = c, u;
  if (c.cam2 && lt >= c.cam2.at) { key = c.cam2; u = clamp((lt - c.cam2.at) / c.cam2.dur, 0, 1); }
  else { u = clamp(lt / dur, 0, 1); }
  const e = key.ease === 'out' ? easeOutCubic(u) : (key.ease === 'in' ? u * u : easeIOc(u));
  let cx = cutLerp(key.cam[0][0], key.cam[1][0], e), cy = cutLerp(key.cam[0][1], key.cam[1][1], e), cz = cutLerp(key.cam[0][2], key.cam[1][2], e);
  const lx = cutLerp(key.look[0][0], key.look[1][0], e), ly = cutLerp(key.look[0][1], key.look[1][1], e), lz = cutLerp(key.look[0][2], key.look[1][2], e);
  let fov = cutLerp(key.fov[0], key.fov[1], e);
  if (c.arc) cy += Math.sin(u * Math.PI) * c.arc;
  if (c.fovKick) { const kt = lt - c.fovKick.at; if (kt >= 0) fov += c.fovKick.amt * Math.exp(-kt * 5.5); }
  const sh = cutscene.shake;
  camera.position.set(cx + (Math.random() - 0.5) * sh, cy + (Math.random() - 0.5) * sh, cz + (Math.random() - 0.5) * sh * 0.5);
  camera.lookAt(lx, ly, lz);
  if (sh > 0.01) camera.rotateZ((Math.random() - 0.5) * sh * 0.045);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
function updateCutscene(realDt){
  if (cutscene.paused) { updateEmotes(0); return; }
  let step = realDt;
  if (cutscene.slowT > 0) { cutscene.slowT = Math.max(0, cutscene.slowT - realDt); step = realDt * 0.3; }
  cutscene.t = Math.min(CUT_DUR, cutscene.t + step);
  const t = cutscene.t;
  let ci = 0; for (let i = 0; i < CUT_CUES.length; i++) if (t >= CUT_CUES[i].t) ci = i;
  if (ci !== cutscene.cueIdx) enterCutCue(ci);
  const c = cutscene.curCue, lt = t - c.t;
  if (cutscene.curLine !== c.sub) { cutscene.curLine = c.sub; cutSubtitle(c.sub); const tg = $('#cutTag'); if (tg) tg.textContent = c.tag || ''; }
  cutscene.fxT -= step;
  const fired = cutscene.fired;
  const once = (key, at, fn) => { const k = c.id + ':' + key; if (!fired[k] && lt >= at) { fired[k] = true; try { fn(); } catch (e) {} } };
  const lord = cutscene.lord, mins = cutscene.minions, cps = cutscene.cutPets;
  cutscene.speed = 0;

  if (c.id === 1) {
    heroRoot.position.set(0.6, Math.abs(Math.sin(t * 2.1)) * 0.03, 9.4); heroRoot.rotation.set(0, 0.35 + Math.sin(t * 1.2) * 0.06, 0);
    cps.forEach((p, i) => { if (p) { p.group.position.set(p.base.x + Math.sin(t * 1.4 + i) * 0.15, Math.abs(Math.sin(t * 3 + i)) * 0.14, p.base.z); p.group.rotation.y = p.base.ry + Math.sin(t * 1.8 + i) * 0.25; } });
    once('spark', 0.35, () => { spawnBurst(0, 2.0, 1.2, 0xffe08a, { count: 18, speed: 1.8, up: 2.2, dur: 1.8, size: 0.22, grav: -0.3 }); spawnRing(0, 1.2, { color: 0xffe08a, r0: 0.4, r1: 2.4, dur: 1.2, opacity: 0.6, y: 0.4 }); });
    if (cutscene.fxT <= 0) { cutscene.fxT = 0.5; spawnPuff(rand(-5, 5), 3.8 + rand(0, 1.4), 3 + rand(-1, 4), { count: 1, size: 0.32, color: 0xffd6e0, opacity: 0.8, dur: 3.2, grow: 1.0, vy: -0.9 }); }
  } else if (c.id === 2) {
    // 해골 군주·뼈 꼬마 돌진 → 쾅! 착지
    const marchT = 1.35, k = clamp(lt / marchT, 0, 1), e = easeOutCubic(k);
    if (lord) { const bx = -8.2 + e * 3.7, bz = -1.2 + e * 3.4; lord.group.position.set(k >= 1 ? -4.5 : bx, Math.abs(Math.sin(lt * 11)) * 0.12 * (1 - k), k >= 1 ? 2.2 : bz); lord.group.rotation.y = 0.65 + Math.sin(lt * 3) * 0.05; }
    mins.forEach((m, i) => { if (!m) return; const sx = -7.4 - i * 1.0, sz = 0.8 + i * 1.4, tx = i === 0 ? -6.8 : -2.4, tz = i === 0 ? 4.6 : 3.6; m.group.position.set(sx + e * (tx - sx), Math.abs(Math.sin(lt * 12 + i)) * 0.1 * (1 - k), sz + e * (tz - sz)); });
    cutscene.speed = k < 0.95 ? 0.6 : Math.max(0, 1 - (lt - marchT) * 4);
    once('stomp', marchT, () => {
      try { Sfx.thud && Sfx.thud(); Sfx.horn && Sfx.horn(); Sfx.roar && Sfx.roar(); } catch (e) {}
      cutShake(0.5); cutscene.slowT = 0.3; cutFlash(1);
      spawnRing(-4.5, 2.2, { color: 0xfff0c0, r0: 0.6, r1: 8.5, dur: 0.7, opacity: 0.9 });
      spawnRing(-4.5, 2.2, { color: 0xffd28a, r0: 0.3, r1: 5.0, dur: 0.55, opacity: 0.8, y: 0.1 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spawnPuff(-4.5 + Math.cos(a) * 1.8, 0.3, 2.2 + Math.sin(a) * 1.8, { count: 2, size: 0.9, color: 0xf2e2c4, opacity: 0.5, dur: 0.9, grow: 3.4, vy: 0.8 }); }
      popEmote(lord && lord.group, 'anger', { offY: 3.95, dur: 2.2 });
      cps.forEach(p => popEmote(p && p.group, '!', { offY: 1.3, dur: 1.5 }));
    });
  } else if (c.id === 3) {
    // 펫들 부들부들 (무서워서 덜덜)
    cps.forEach((p, i) => { if (!p) return; const sh = Math.sin(lt * 30 + i * 2) * 0.022; p.group.position.set(p.base.x + sh, p.base.y + Math.abs(Math.sin(lt * 2.6 + i)) * 0.05, p.base.z); p.group.rotation.z = sh * 2.4; p.group.rotation.y = p.base.ry + Math.sin(lt * 1.4 + i) * 0.2; });
    once('sweat', 0.5, () => { popEmote(cps[0] && cps[0].group, 'drop', { offY: 1.25, dur: 2.0 }); popEmote(cps[1] && cps[1].group, 'anger', { offY: 1.2, dur: 2.0 }); });
    once('scared', 1.5, () => { popEmote(cps[0] && cps[0].group, 'scream', { offY: 1.35, dur: 1.8 }); });
    once('whine', 1.8, () => { try { Sfx.petWhine && Sfx.petWhine(); } catch (e) {} });
  } else if (c.id === 4) {
    heroRoot.position.set(0.6, 0, 9.4); heroRoot.rotation.set(0, 0.35 + Math.sin(lt * 1.4) * 0.08, 0);
    arcHero(heroRoot, lt, 0.2, 0.6, 0.32);
    once('wake', 0.2, () => { heroCut('Jump_Start', { once: true, ts: 1.15 }); try { Sfx.jump && Sfx.jump(); } catch (e) {} spawnBurst(0.6, 1.7, 9.4, 0xffe08a, { count: 14, speed: 2.2, up: 1.8, dur: 0.9, size: 0.22 }); });
    once('draw', 1.3, () => {
      heroCut('Sword_Regular_A', { once: true, ts: 1.15 });
      try { Sfx.whoosh && Sfx.whoosh(0); Sfx.justStrike && Sfx.justStrike(); } catch (e) {}
      cutShake(0.16);
      for (let i = 0; i < 11; i++) { const a = -0.95 + i * 0.19; const dd = 1.45 + (i % 2) * 0.25; spawnBurst(0.6 + Math.sin(0.35 + a) * dd, 1.35 + Math.sin(a) * 0.55, 9.4 + Math.cos(0.35 + a) * dd, i % 3 === 0 ? 0xffffff : 0xfff0b0, { count: 3, speed: 2.6, up: 0.7, dur: 0.34, size: 0.24, grav: 0 }); }
      spawnBurst(0.9, 1.6, 9.3, 0xfff0b0, { count: 30, speed: 4.6, up: 2.4, dur: 0.9, size: 0.3 });
      spawnRing(0.6, 9.4, { color: 0xffe08a, r0: 0.3, r1: 2.6, dur: 0.5, opacity: 0.95 });
      popEmote(heroRoot, 'sparkle', { offY: 2.3, dur: 1.8 });
    });
    once('idleBack', 2.3, () => { heroCut('Idle_Loop', { fade: 0.18 }); });
  } else if (c.id === 5) {
    // v7.9: 지글지글 → 진짜 스윙 → 팬 뒤집기 → 버거가 하늘 높이 회전하며 튀어오름 → PERFECT!! → 접시에 완성
    const flipT = 1.45, serveT = 2.75;
    heroRoot.position.set(1.32, Math.abs(Math.sin(lt * 4.2)) * 0.05, 9.42);
    heroRoot.rotation.set(0, 0.08 + Math.sin(lt * 2.2) * 0.08, 0);
    if (cutscene.panHand && cutscene.panHand.visible) cutscene.panHand.rotation.z = 0.15 + Math.sin(lt * 7.4) * 0.24;
    if (cutscene.burger) {
      if (lt >= flipT - 0.24 && lt < serveT) {
        cutscene.burger.visible = true;
        const fk = clamp((lt - (flipT - 0.24)) / 0.92, 0, 1);
        cutscene.burger.position.set(1.62, 1.2 + Math.sin(fk * Math.PI) * 2.35, 9.95);
        cutscene.burger.rotation.x = fk * TAU * 1.25; cutscene.burger.rotation.y = fk * TAU * 0.8;
        cutscene.burger.scale.setScalar(0.36 + Math.sin(fk * Math.PI) * 0.12);
      } else if (lt >= serveT) { cutscene.burger.visible = true; cutscene.burger.position.set(1.45, 0.32, 10.0); cutscene.burger.scale.setScalar(0.36); cutscene.burger.rotation.x = 0; cutscene.burger.rotation.y = lt * 1.4; }
      else cutscene.burger.visible = false;
    }
    if (cutscene.fxT <= 0 && lt > 0.15) {
      cutscene.fxT = 0.11;
      spawnPuff(1.62 + rand(-0.14, 0.14), 1.3, 9.95 + rand(-0.1, 0.1), { count: 1, size: 0.34, color: 0xf4f4f8, opacity: 0.42, dur: 0.8, grow: 2.6, vy: 1.1 });
      if (Math.random() < 0.62) spawnPuff(1.62 + rand(-0.1, 0.1), 1.22, 9.95, { count: 1, size: 0.38, color: 0xffb04a, opacity: 0.68, dur: 0.5, grow: 2.4, vy: 1.55, tex: (VFX_TEX.flame_02 || null) });
      if (Math.random() < 0.3) spawnBurst(1.62 + rand(-0.15, 0.15), 1.25, 9.95, 0xffe08a, { count: 2, speed: 1.8, up: 2.2, dur: 0.35, size: 0.13, grav: 2.4 });
    }
    once('szOn', 0.04, () => { try { Sfx.sizzle && Sfx.sizzle(true); Sfx.voice && Sfx.voice('attack', { vol: 0.8, gap: 0, chance: 1, rate: 0.95 }); } catch (e) {} });
    once('sw1', 0.42, () => { heroCut('Sword_Regular_A', { once: true, ts: 1.25, restart: true }); try { Sfx.whoosh && Sfx.whoosh(1, 'sword_1handed'); } catch (e) {} });
    once('sw2', 0.98, () => { heroCut('Sword_Regular_B', { once: true, ts: 1.3, restart: true }); try { Sfx.whoosh && Sfx.whoosh(2, 'sword_1handed'); Sfx.voice && Sfx.voice('attack', { vol: 0.95, gap: 0, chance: 1, rate: 1.02 }); } catch (e) {} });
    once('sw3', flipT - 0.26, () => { heroCut('Sword_Regular_C', { once: true, ts: 1.4, restart: true }); try { Sfx.whoosh && Sfx.whoosh(3, 'sword_1handed'); Sfx.voice && Sfx.voice('attack', { vol: 1.0, gap: 0, chance: 1, rate: 1.1 }); } catch (e) {} });
    once('flip', flipT, () => {
      cutShake(0.3); camPunch = Math.max(camPunch, 0.5); cutFlash(1); cutscene.slowT = 0.24;
      try { Sfx.panFlip && Sfx.panFlip(); Sfx.justStrike && Sfx.justStrike(); Sfx.fire && Sfx.fire(); Sfx.coin && Sfx.coin(); } catch (e) {}
      spawnBurst(1.62, 1.55, 9.95, 0xffd45e, { count: 38, speed: 6.4, up: 4.4, dur: 0.95, size: 0.3 });
      spawnRing(1.62, 9.95, { color: 0xffe08a, r0: 0.25, r1: 1.8, dur: 0.5, opacity: 0.85, y: 1.2 });
      spawnBurst(1.62, 1.4, 9.95, 0xffffff, { count: 18, speed: 3.2, up: 2.6, dur: 0.55, size: 0.24 });
      spawnPuff(1.62, 1.3, 9.95, { count: 6, size: 0.62, color: 0xffb04a, opacity: 0.68, dur: 0.7, grow: 3.0, vy: 1.8, tex: (VFX_TEX.flame_02 || null) });
      popEmote(heroRoot, 'sparkle', { offY: 2.3, dur: 1.6 });
      cutAnnounce('PERFECT!!', 30);
    });
    once('serve', serveT, () => { try { Sfx.sizzle && Sfx.sizzle(false); Sfx.rest && Sfx.rest(); Sfx.gem && Sfx.gem(); Sfx.petHappy && Sfx.petHappy(); } catch (e) {} spawnRing(1.45, 10.0, { color: 0xffe08a, r0: 0.3, r1: 2.2, dur: 0.5, opacity: 0.9, y: 0.08 }); spawnBurst(1.45, 0.7, 10.0, 0xffe08a, { count: 20, speed: 3.4, up: 2.2, dur: 0.8, size: 0.24 }); popEmote({ x: 1.45, y: 0.5, z: 10.0 }, 'sparkle', { offY: 1.8, dur: 1.8 }); heroCut('Taunt', { once: true, ts: 1.0, fade: 0.1 }); });
  } else if (c.id === 6) {
    cps.forEach((p, i) => { if (!p) return; const psp = i === 0 ? [0.55, 10.45] : [2.25, 10.35]; p.group.position.set(psp[0], Math.abs(Math.sin(lt * 5 + i * 1.4)) * 0.12, psp[1] + Math.sin(lt * 2 + i) * 0.06); p.group.rotation.y = Math.atan2(1.45 - psp[0], 10.0 - psp[1]) + Math.sin(lt * 2.4 + i) * 0.1; });
    if (cutscene.dish) { cutscene.dish.rotation.y = lt * 1.2; cutscene.dish.position.set(1.45, 0.06 + Math.sin(lt * 4) * 0.02, 10.0); cutscene.dish.scale.setScalar(0.28); }
    if (cutscene.fxT <= 0) { cutscene.fxT = 0.4; const p = cps[Math.floor(lt * 2) % cps.length]; if (p) spawnBurst(p.base.x, 1.0, p.base.z, 0xff8ab0, { count: 4, speed: 1.4, up: 1.3, dur: 0.7, size: 0.2 }); }
    once('heart', 0.5, () => { popEmote(cps[0] && cps[0].group, 'sparkle', { offY: 1.4, dur: 2.0 }); popEmote(cps[1] && cps[1].group, 'sparkle', { offY: 1.3, dur: 1.8 }); try { Sfx.petHappy && Sfx.petHappy(); } catch (e) {} });
    once('recoil', 2.2, () => { if (lord) cutPlay(lord, 'hit', { once: true, ts: 1.1, restart: true }); cutShake(0.2); popEmote(lord && lord.group, 'anger', { offY: 3.95, dur: 1.8 }); try { Sfx.bonk && Sfx.bonk(); } catch (e) {} });
    cutscene.speed = 0.7;
  } else if (c.id === 7) {
    if (lord) {
      const k = clamp(lt / 1.35, 0, 1);
      lord.group.position.set(-4.6 + k * 0.6, lord.group.position.y, 2.4 + k * 0.5);
      lord.group.rotation.set(0.06 * k, 0.62 - 0.12 * k, 0); lord.group.scale.setScalar(1 + 0.02 * Math.sin(lt * 6));
      if (cutscene.fxT <= 0) { cutscene.fxT = 0.35; spawnPuff(-4.0 + rand(-0.3, 0.3), 3.4, 2.9 + rand(-0.2, 0.2), { count: 1, size: 0.3, color: 0xffe08a, opacity: 0.5, dur: 1.4, grow: 2.4, vy: 0.7 }); }
    }
    if (cutscene.dish) { const fk = clamp((lt - 0.45) / 0.8, 0, 1), fe = easeOutCubic(fk); cutscene.dish.position.set(1.45 + (-4.0 - 1.45) * fe, 0.35 + Math.sin(fe * Math.PI) * 2.4 + fe * 1.9, 10.0 + (3.1 - 10.0) * fe); cutscene.dish.rotation.y = lt * 11; cutscene.dish.scale.setScalar(0.28 + fe * 0.3); }
    if (lt < 1.9) { const bk = clamp((lt - 0.4) / 0.5, 0, 1); heroRoot.position.set(1.32 + bk * 0.55, Math.sin(bk * Math.PI) * 0.55, 9.42 + bk * 0.95); heroRoot.rotation.set(0, 0.55 + Math.sin(lt * 12) * 0.03, 0); if (bk >= 1 && !cutscene.fired['7:shock']) { cutscene.fired['7:shock'] = true; popEmote(heroRoot, 'scream', { offY: 2.35, dur: 1.8 }); popEmote(heroRoot, 'drop', { offY: 2.0, dur: 1.5 }); cutShake(0.2); } }
    else {
      const k = lt - 1.9;
      heroRoot.position.set(1.32 - k * 2.6, Math.abs(Math.sin(k * 15)) * 0.14, 9.42 - k * 2.6); heroRoot.rotation.set(0, -2.4, 0);
      cutscene.speed = Math.max(0, 0.9 - k * 0.5);
      cps.forEach((p, i) => { if (p) { p.group.position.set(p.base.x - k * 2.3 + (i ? 0.5 : -0.4), Math.abs(Math.sin(k * 15 + i)) * 0.15, p.base.z - k * 2.2); p.group.rotation.y = -2.4; } });
      if (cutscene.fxT <= 0) { cutscene.fxT = 0.12; spawnPuff(heroRoot.position.x + 0.3, 0.15, heroRoot.position.z + 0.3, { count: 1, size: 0.45, color: 0xf3e6cc, opacity: 0.5, dur: 0.5, grow: 2.2, vy: 0.4 }); }
    }
    once('sniff', 0.5, () => { try { Sfx.telegraph && Sfx.telegraph(); Sfx.gem && Sfx.gem(); } catch (e) {} popEmote(lord && lord.group, '?', { offY: 3.85, dur: 1.9 }); popEmote(lord && lord.group, 'fire', { offY: 4.1, dur: 1.6 }); spawnBurst(-4.3, 3.3, 2.9, 0xffe46a, { count: 20, speed: 3.4, up: 1.8, dur: 0.9, size: 0.3 }); for (let hi = 0; hi < 4; hi++) spawnPuff(-4.2 + rand(-0.5, 0.5), 1.6 + hi * 0.35, 2.5 + rand(-0.4, 0.4), { count: 2, size: 0.6, color: 0xffd08a, opacity: 0.5, dur: 0.9, grow: 3.0, vy: 1.2 }); cutShake(0.14); });
    once('roar', 1.3, () => { try { Sfx.roar && Sfx.roar(); Sfx.horn && Sfx.horn(); Sfx.thud && Sfx.thud(); } catch (e) {} cutShake(0.65); cutscene.slowT = 0.36; cutFlash(1); spawnRing(-4.3, 2.8, { color: 0xff6a4a, r0: 0.5, r1: 9.0, dur: 0.9, opacity: 0.95 }); spawnBurst(-4.3, 2.8, 2.9, 0xff9a5a, { count: 30, speed: 6.0, up: 2.6, dur: 1.1, size: 0.3 }); popEmote(lord && lord.group, 'anger', { offY: 3.95, dur: 1.5 }); cutAnnounce('!', 34); });
    once('dash', 1.9, () => { heroCut('Sprint_Loop', { fade: 0.08 }); cps.forEach(p => cutPlay(p, 'run', { restart: true, ts: 1.3 })); try { Sfx.whoosh && Sfx.whoosh(2); Sfx.jump && Sfx.jump(); } catch (e) {} popEmote(heroRoot, '!', { offY: 2.3, dur: 1.5 }); });
  }
  // 배우들 애니메이션 업데이트
  if (lord && lord.mixer) lord.mixer.update(step);
  mins.forEach(m => { if (m && m.mixer) m.mixer.update(step); });
  cps.forEach(p => { if (p && p.mixer) p.mixer.update(step); });
  if (heroMixer) heroMixer.update(step);
  if (cutscene.shake > 0.001) cutscene.shake *= Math.exp(-6.2 * realDt); else cutscene.shake = 0;
  updateCutsceneCam(c, lt, c.dur, realDt);
  try { updateFX(step, t); } catch (e) {}
  try { updateAmbient(step, t); } catch (e) {}
  try { updateEmotes(step); } catch (e) {}
  const tg = $('#cutTag'); if (tg && tg.textContent !== c.tag) tg.textContent = c.tag || '';
  const pf = $('#cutProgFill'); if (pf) pf.style.width = ((t / CUT_DUR) * 100).toFixed(1) + '%';
  const spEl = $('#cutSpeed'); if (spEl) { const on = cutscene.speed > 0.15; if (on !== spEl.classList.contains('on')) spEl.classList.toggle('on', on); }
  if (t >= CUT_DUR) { endCutscene(); return; }
}
/* 컷신용 헬퍼: 구간 점프 아크 */
function arcHero(obj, lt, at, dur, h){ if (lt >= at && lt <= at + dur) { const k = (lt - at) / dur; obj.position.y = Math.sin(k * Math.PI) * h; } else if (obj.position.y !== 0 && lt > at + dur) obj.position.y = 0; }
function popEmoteOnce(key, anchor, kind, opt){ const fired = cutscene.fired; if (fired[key]) return; fired[key] = true; popEmote(anchor, kind, opt); }
function endCutscene(){
  if (!cutscene.active) return;
  cutscene.active = false; cutscene.paused = false;
  document.body.classList.remove('cut-on'); document.body.classList.remove('cut-paused');
  const oc = $('#openCut'); if (oc) { oc.classList.remove('on'); oc.setAttribute('aria-hidden', 'true'); oc.style.display = 'none'; }
  const sub = $('#cutSub'); if (sub) sub.textContent = '';
  const spEl = $('#cutSpeed'); if (spEl) spEl.classList.remove('on');
  const flEl = $('#cutFlash'); if (flEl) flEl.classList.remove('on');
  const pf = $('#cutProgFill'); if (pf) pf.style.width = '0%';
  const pb = $('#openPause'); if (pb) { pb.textContent = '일시정지'; pb.setAttribute('aria-label', '일시정지'); pb.classList.remove('on'); }
  clearEmotes();
  try { window.Animalese && window.Animalese.stop(); } catch (e) {}
  clearAllFX();
  if (cutscene.lord) cutscene.lord.group.visible = false;
  cutscene.minions.forEach(m => { if (m) { m.group.visible = false; resetCutPos(m, m.base.x, m.base.z, m.base.ry); } });
  cutscene.cutPets.forEach(p => { if (p) { p.group.visible = false; resetCutPos(p, p.base.x, p.base.z, p.base.ry); p.group.rotation.z = 0; } });
  if (cutscene.pan) cutscene.pan.visible = false;
  if (cutscene.pattyRaw) cutscene.pattyRaw.visible = false;
  if (cutscene.pattyCooked) cutscene.pattyCooked.visible = false;
  if (cutscene.dish) cutscene.dish.visible = false;
  if (cutscene.panHand) { cutscene.panHand.visible = false; try { if (cutscene.panHand.parent) cutscene.panHand.parent.remove(cutscene.panHand); } catch (e) {} cutscene.panHandOn = false; }
  if (cutscene.burger) cutscene.burger.visible = false;
  try { Sfx.sizzle && Sfx.sizzle(false); } catch (e) {}
  if (cutscene.panLight) cutscene.panLight.intensity = 0;
  if (titleGroup) titleGroup.visible = false;
  if (cutscene.save) { dayCycle.t = 0.26; lastMood = ''; cam.yaw = cutscene.save.yaw; cam.pitch = cutscene.save.pitch; cam.dist = cutscene.save.dist; }
  try { renderer.toneMappingExposure = 1.0; } catch (e) {}
  try { updateDayNight(0); } catch (e) {}
  if (Sfx.setMood) Sfx.setMood('day');
  camera.fov = (window.innerWidth / window.innerHeight < 0.8) ? 56 : 50; try { camera.updateProjectionMatrix(); } catch (e) {}
  cutscene.shake = 0; cutscene.slowT = 0; cutscene.speed = 0;
  heroRoot.position.set(0, 0, 11.6); heroRoot.rotation.set(0, Math.PI, 0); heroRoot.scale.setScalar(1); player.pos.set(0, 0, 11.6); player.facing = Math.PI;
  cam.target.set(player.pos.x, cam.ty, player.pos.z); snapCameraBehind(); heroCut._cur = null; currentAction = null; playHero('Idle_Loop', { loop: true, fade: 0.15 });
  npcs.forEach(n => { if (n.group) n.group.visible = !!n.active; }); if (pet.group) pet.group.visible = true; workers.forEach(w => { if (w.group) w.group.visible = true; });
  GAME.story.cutsceneSeen = true; GAME.story.cutsceneVer = CUTSCENE_VER; saveGame();
  banner('🍳 보물 쿡! 출발! — 1장 · 보물 쿡 광장', 'shiny');
  toast('📜 1장 · 보물 쿡 광장 — 주민 미나에게 말 걸기!');
  if (GAME.gfx === 'low') cloudSprites.forEach(c => { c.visible = false; });
  applyGfxQuality();
  updateMissionUI(); updateHUD();
  cutscene.onDone = null;
  try { v79SignsVisible(true); } catch (e) {}
}
function skipCutscene(){ if (cutscene.active) endCutscene(); }
function snapCameraBehind(){
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  cam.pos.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist, cam.target.z + Math.cos(cam.yaw) * cp * cam.dist);
  camera.position.copy(cam.pos); camera.lookAt(cam.target.x, cam.target.y + 0.25, cam.target.z);
}

/* ---------------------------------------------------------------- 테스트/검증 훅 */
try { window.ChatUI = ChatUI; } catch (e) {}
/* ================================================================
   v7.8 보물 쿡! — 지금 할 일 · 만화 지도 · 콤보 해금 · 뽑기 · 구출 ·
   스타일 점수 · 날씨 · 낚시 · 세트 보너스 · VFX · 안전 마을
   ================================================================ */
/* ---------- Kenney CC0 Particle Pack (미러 Calinou/kenney-particle-pack, CC0) ---------- */
const V78_SAFE_R = 24.5; // 마을 담장 안 = 100% 안전 지대 (해골·보스 진입 불가)
const VFX_TEX = {};
(function(){
  try {
    const names = ['star_01','star_06','star_08','flare_01','magic_01','magic_04','circle_03','smoke_03','spark_01','spark_07','spark_04','twirl_01','twirl_03','flame_02','flame_05','slash_02','light_01','trace_02','dirt_01'];
    const loader = new THREE.TextureLoader();
    names.forEach(n => { try { loader.load('assets/vfx/kenney/' + n + '.webp', (t) => { t.encoding = THREE.sRGBEncoding; VFX_TEX[n] = t; }, undefined, () => {}); } catch (e) {} });
  } catch (e) {}
})();
const V78_SPRITES = [], V78_RINGS = [], V78_SPIRAL = [], V78_CONFETTI = [];
function spawnKenneySprite(tex, x, y, z, size, color, dur){
  if (!tex) return null;
  try {
    const isDirt = tex === VFX_TEX.dirt_01 || tex === VFX_TEX.smoke_03;
    const mat = new THREE.SpriteMaterial({ map: tex, color: color == null ? 0xffffff : color, transparent: true, opacity: 0.95, depthWrite: false, blending: isDirt ? THREE.NormalBlending : THREE.AdditiveBlending });
    const sp = new THREE.Sprite(mat); sp.position.set(x, y, z); sp.scale.setScalar(size || 1.4); sp.userData.v78spin = (Math.random() - 0.5) * 5; scene.add(sp);
    V78_SPRITES.push({ sp, life: 0, dur: dur || 0.4, s0: size || 1.4, s1: (size || 1.4) * 1.55 });
    return sp;
  } catch (e) { return null; }
}
function comicRibbon(text, icon){
  try {
    const h = $('#hud'); if (!h) return;
    const el = document.createElement('div'); el.className = 'lv-ribbon'; el.innerHTML = '<i>' + (icon || '⭐') + '</i><b>' + text + '</b>';
    h.appendChild(el); setTimeout(() => { try { el.classList.add('out'); } catch (e) {} }, 1450); setTimeout(() => { try { el.remove(); } catch (e) {} }, 2050);
  } catch (e) {}
}
function comicBang(text){
  try {
    const l = $('#fxLayer') || $('#hud'); if (!l) return;
    const el = document.createElement('div'); el.className = 'comic-bang'; el.textContent = text || '쾅!!';
    el.style.left = (window.innerWidth * 0.5) + 'px'; el.style.top = (window.innerHeight * 0.42) + 'px';
    l.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 900);
  } catch (e) {}
}
function cookSpeedLines(on){
  try { const sp = $('#cutSpeed'); if (sp) { sp.classList.toggle('on', !!on); if (on) setTimeout(() => sp.classList.remove('on'), 520); } } catch (e) {}
}
function confettiBurst(x, z){
  const cols = [0xff5a6a, 0xffd45e, 0x6fe6ff, 0x9cff8a, 0xff8ad0, 0xffffff];
  for (let i = 0; i < 44; i++) {
    const a = Math.random() * TAU, sp = 2.2 + Math.random() * 4.6;
    const spr = spawnKenneySprite(VFX_TEX[i % 2 ? 'star_01' : 'circle_03'] || TEX.spark, x + rand(-0.6, 0.6), 1.1 + Math.random() * 0.9, z + rand(-0.6, 0.6), 0.26 + Math.random() * 0.24, cols[i % cols.length], 1.5);
    if (spr) { spr.material.blending = THREE.NormalBlending; V78_CONFETTI.push({ sp: spr, vx: Math.cos(a) * sp, vy: 3.2 + Math.random() * 3.8, vz: Math.sin(a) * sp, life: 0, dur: 1.7 + Math.random() * 0.8 }); }
  }
  comicBang('축제다!!');
}
/* 레벨업: 바닥 마법진 + 금빛 링 + 부드러운 라디얼 글로우 + 나선 상승 별/컨페티 (하드 빔 금지) */
function levelUpVFX(x, z){
  try {
    const tex = VFX_TEX.magic_04 || VFX_TEX.magic_01 || null;
    if (tex) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xffe08a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z); m.scale.setScalar(0.6); m.renderOrder = 7; scene.add(m);
      V78_RINGS.push({ m, life: 0, dur: 1.5, r0: 0.6, r1: 4.8, spin: 1.5 });
    }
    spawnRing(x, z, { color: 0xffe08a, r0: 0.5, r1: 4.2, dur: 0.9, opacity: 0.95, y: 0.1 });
    spawnRing(x, z, { color: 0xfff6d0, r0: 0.3, r1: 2.6, dur: 0.65, opacity: 0.9, y: 0.14 });
    spawnRing(x, z, { color: 0xffd45e, r0: 0.8, r1: 3.4, dur: 1.15, opacity: 0.7, y: 0.09 });
    const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe6a0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    gs.position.set(x, 1.1, z); gs.scale.setScalar(2.2); scene.add(gs);
    V78_SPRITES.push({ sp: gs, life: 0, dur: 1.25, s0: 2.2, s1: 6.8 });
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, rr = 0.5 + Math.random() * 0.9;
      const tname = ['star_01','star_06','spark_07','circle_03','twirl_01'][i % 5];
      const sp = spawnKenneySprite(VFX_TEX[tname] || VFX_TEX.star_01 || TEX.spark, x + Math.cos(a) * rr, 0.35 + Math.random() * 0.4, z + Math.sin(a) * rr, 0.46 + Math.random() * 0.36, i % 3 === 0 ? 0xfff3b0 : 0xffd45e, 1.2);
      if (sp) V78_SPIRAL.push({ sp, a, r: rr, y0: 0.35, vy: 1.5 + Math.random() * 1.3, om: 2.2 + Math.random() * 1.7, life: 0, dur: 1.35 + Math.random() * 0.45 });
    }
    spawnBurst(x, 1.0, z, 0xffe08a, { count: 26, speed: 3.4, up: 1.2, dur: 0.9, size: 0.24, grav: 1.6, tex: VFX_TEX.star_08 || null });
    v79ImpactText('LEVEL UP!');
    for (let si = 0; si < 10; si++) { const sa = si / 10 * TAU, sd = 1.6 + Math.random() * 1.4; spawnKenneySprite(VFX_TEX.star_01 || TEX.spark, x + Math.cos(sa) * sd, 1.5 + Math.random() * 0.9, z + Math.sin(sa) * sd, 0.34 + Math.random() * 0.2, si % 2 ? 0xffe65c : 0xffffff, 0.9); }
    try { Sfx.grito && Sfx.grito(1); Sfx.announce && Sfx.announce('annReady', { vol: 0.7 }); } catch (e) {}
    vibrate(35);
  } catch (e) {}
}
function v78HitVFX(c, landed, anyCrit, elem){
  if (!player) return;
  const stage = c.stage || 0;
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  const px = player.pos.x, pz = player.pos.z;
  if (!landed) return;
  if (stage === 2) {
    for (let k = 0; k < 3; k++) spawnRing(px, pz, { color: 0xffb04a, r0: 0.9 + k * 0.6, r1: 2.0 + k * 0.6, dur: 0.32, opacity: 0.75, y: 0.12 + k * 0.02 });
    spawnKenneySprite(VFX_TEX.twirl_01 || VFX_TEX.twirl_03, px + fx * 1.2, 1.1, pz + fz * 1.2, 3.4, 0xffc46b, 0.36);
    spawnBurst(px, 1.1, pz, 0xffd08a, { count: 22, speed: 4.8, up: 1.2, dur: 0.42, size: 0.3, tex: VFX_TEX.twirl_03 || null });
  } else if (stage === 3) {
    const sx = px + fx * 1.7, sz = pz + fz * 1.7;
    spawnPuff(sx, 0.22, sz, { count: 4, size: 0.7, tex: VFX_TEX.dirt_01 || null, dur: 0.7, grow: 3.4, color: 0xd8c4a0, opacity: 0.6 });
    spawnRing(sx, sz, { color: 0xffe0a0, r0: 0.5, r1: 4.0, dur: 0.42, opacity: 0.9, y: 0.09 });
    spawnKenneySprite(VFX_TEX.circle_03, sx, 0.9, sz, 3.0, 0xffd45e, 0.34);
  } else if (stage === 4) {
    spawnRing(px + fx * 1.4, pz + fz * 1.4, { color: 0xff4050, r0: 0.4, r1: 4.4, dur: 0.5, opacity: 0.95, y: 0.1 });
    spawnKenneySprite(VFX_TEX.slash_02, px + fx * 1.5, 1.15, pz + fz * 1.5, 2.6, 0xffe0a0, 0.32);
    spawnBurst(px + fx * 1.5, 1.15, pz + fz * 1.5, 0xffd45e, { count: 26, speed: 5.6, up: 1.6, dur: 0.48, size: 0.3, tex: VFX_TEX.star_08 || null });
  } else {
    spawnKenneySprite(stage === 0 ? (VFX_TEX.slash_02 || VFX_TEX.trace_02) : VFX_TEX.trace_02, px + fx * 1.5, 1.2, pz + fz * 1.5, 1.7, 0xfff0b0, 0.24);
  }
  if (anyCrit) spawnKenneySprite(VFX_TEX.flare_01 || VFX_TEX.star_06, px + fx * 1.5, 1.4, pz + fz * 1.5, 2.2, 0xfff3b0, 0.3);
}

/* ---------- 콤보 해금 진행 ---------- */
function comboRankInfo(){
  let rank = 2; for (let i = 2; i <= 4; i++) { if (isComboUnlocked(i)) rank = i + 1; }
  return { rank };
}
function nextComboLock(){
  for (let i = 2; i <= 4; i++) { if (!isComboUnlocked(i)) return i; }
  return -1;
}
function updateComboProgress(){
  const box = $('#comboNext'); if (!box) return;
  const nx = nextComboLock();
  const rankEl = $('#comboNextRank'); if (rankEl) rankEl.textContent = comboRankInfo().rank + '연격';
  const txt = $('#comboNextText'), bar = $('#comboNextBar');
  box.querySelectorAll('.cn-steps i').forEach(el => { const n = +el.dataset.cn; el.classList.toggle('on', n <= comboRankInfo().rank); });
  if (nx < 0) { if (txt) txt.textContent = '모든 콤보 해금! 최강 5연격!'; if (bar) bar.style.width = '100%'; box.classList.add('done'); return; }
  const lvNeed = COMBO_UNLOCK_LEVEL[nx];
  const curLv = GAME.level || 1;
  const pct = curLv >= lvNeed ? 100 : Math.max(6, Math.round((GAME.exp / Math.max(1, GAME.expNext)) * 100));
  if (bar) bar.style.width = pct + '%';
  if (txt) txt.textContent = curLv >= lvNeed ? ('탭해서 구매! ' + COMBO_UNLOCK_COIN[nx] + '🪙 · ' + COMBO[nx].name) : ('다음 콤보 기술까지 조금만 더! Lv.' + lvNeed + ' ' + COMBO[nx].name);
  box.classList.toggle('ready', curLv >= lvNeed);
}
function buyNextCombo(){
  const nx = nextComboLock(); if (nx < 0) { toast('모든 콤보 기술을 해금했어요!'); return false; }
  if ((GAME.level || 1) >= COMBO_UNLOCK_LEVEL[nx]) { GAME.comboUnlocked[COMBO_UNLOCK_KEY[nx]] = true; banner('🌀 콤보 해금! ' + (nx + 1) + '연격 「' + COMBO[nx].name + '」', 'shiny'); Sfx.forgeSuccess(); vibrate(35); updateComboProgress(); updateHUD(); saveGame(); return true; }
  const cost = COMBO_UNLOCK_COIN[nx];
  if ((GAME.coins || 0) < cost) { toast('🪙 콤보 구매에는 ' + cost + '골드가 필요해요 (Lv.' + COMBO_UNLOCK_LEVEL[nx] + '에 무료 해금)'); return false; }
  GAME.coins -= cost; GAME.comboUnlocked[COMBO_UNLOCK_KEY[nx]] = true;
  banner('🌀 콤보 구매! ' + (nx + 1) + '연격 「' + COMBO[nx].name + '」 해금!', 'shiny'); Sfx.forgeSuccess(); vibrate(35);
  updateComboProgress(); updateHUD(); saveGame(); return true;
}
function ensureHeroPose(){
  if (!heroMixer || !heroModel || creatorOpen || cutscene.active || titleMode) return;
  try {
    const a = currentAction;
    if (!a || !a.isRunning() || a.getEffectiveWeight() < 0.02) {
      if (player.state === 'down') playHero('Death01', { once: true, ts: 1.0, fade: 0.08, clamp: true, restart: true });
      else playHero('Idle_Loop', { loop: true, fade: 0.08, restart: true });
      heroMixer.update(0.016);
    }
  } catch (e) {}
}

const V79_BUB = [];
/* ---------- 해골 · 펫 투덜거림 (각 30+개) ---------- */
const MON_QUIPS = {
  taunt: ['흐흐흐… 여기가 보물 쿡 주방이냐?', '냄새만 맡아도 배가 고파 죽겠어!', '뼈만 남아서 속이 텅 비었어!', '치즈 냄새… 참을 수 없어!!', '네 놈 버거, 내가 먹는다!', '밥 한 끼만 주면 안 되겠니?', '해골도 배가 고프단 말이야!', '도망쳐도 소용없다~', '난 아직 씹을 이가 하나 남았어!', '보물도 좋고… 요리도 좋고!', '으르렁! 배에서 천둥이 친다!', '너도 곧 바비큐가 될 거야!', '내 가마솥이 비었다!', '오늘 메뉴는… 용사구이!', '갈비뼈가 시끄럽게 울린다!', '맛있는 냄새는 정신을 못 차리게 해!', '한 입만, 한 입만!', '우리 해골도 다이어트는 싫어!', '이 몸이 진짜 주방의 주인이다!', '주방 열쇠는 내가 쥐고 있다!', '버거 하나면 용서해 줄지도?', '배고프면 화가 나는 법!', '뚝배기보다 장맛이랬는데… 냄새가 장난 아니야!', '주문 들어간다 — 용사 정식!', '아직 한국인 해골은 아닌데 배고픈 건 같아!', '냠냠… 뭐, 냠냠냠!', '네 모자, 맛있어 보인다?', '해골의 불만: 배가 고픕니다!', '재료 좀 나눠 줘!', '그냥 지나가면 안 되는데…', '쉿, 주방 몰래 털자!', '오늘은 뼈 마디마디가 배고파!'],
  attack: ['받아라!', '흥! 한 방이다!', '냠!', '배고파서 눈이 뒤집힌다!', '닿을 수 있을까나!', '요리 목숨을 노린다!', '먹어 치운다!', '덤벼라, 용사!', '뼈가 부딪혀도 안 아프다!', '이거나 먹어라!', '아슬아슬, 한 그릇 뚝딱!', '화가 나면 뼈가 아프다구!'],
  hurt: ['아야! 뼈 금 갔어!', '으악, 뼛조각 날아간다!', '크윽… 아직 멀었어!', '따끔하잖아!', '흥, 간지럽네!', '로스트 치킨 될 뻔했어!', '아앗! 갈비뼈가!', '만만찮은데?', '이 정도는 배고픔의 반의 반!', '으읏, 살살 좀!'],
  low: ['으앙… 배고파서 못 일어나겠어!', '한 입만… 나도 한 입만 주면 일어날게…', '뼈마저 녹는다…', '항복… 쿠키 하나면…', '터진다… 배고픔이…', '도와줘… 밥 좀…'],
  boss: ['배고파서 눈 뒤집힌다!!', '이 몸의 저녁을 내놔라!', '보물 쿡… 그 냄새가 나를 미치게 한다!', '구름처럼 부풀어 오른 배고픔!', '해골 군주님도 배가 고프시다!', '한 입만… 아니 네 전부다!', '오늘의 만찬은 용사와 버거!', '지금부터 주방은 내 거다!', '배에서 북소리가 쿵쿵쿵!', '요리사… 감히 내 앞에서 요리를?!']
};
const PET_QUIPS = {
  hungry: ['배고파… 맛있는 냄새 나!', '내 간식 어디 갔어?!', '냠냠 시간은 언제 오지?', '버거 하나만!', '주방에서 뭐 해 먹어!', '배에서 꼬르륵 소리 났다…', '간식 안 주면 시무룩할 거야', '사실 조금… 많이 배고파', '요리사님, 저도 한 입!', '간식 냄새만 맡아도 신나!'],
  happy: ['냠냠, 행복해!', '야옹~ 최고야!', '멍! 맛있다!', '한 입 더 주세요!', '꼬리 흔들리는 게 멈추지 않아!', '이거 완전 내 스타일!', '쿠킹 피버 타임이다!', '뇌가 반짝반짝해졌어!', '우리 주방 최고!', '배부르고 행복하다~'],
  cheer: ['멍! 해골 군주 놀아 줘!', '함께라면 무섭지 않아!', '냥! 열심히 하자!', '내가 도와줄게!', '짝꿍, 멋지다!', '가자! 오늘 저녁은 우리 거야!', '으르렁! 나도 사납다고!', '펀치 한 방 보여 줄게!', '우리 마을을 지키자!', '냠냠 파워!'],
  scared: ['히잉… 해골 무서워!', '멍… 저 자리 비켜 줄래?', '으악, 뼈가 움직인다!', '눈 마주치지 않았으면…', '괜찮아, 괜찮아… 안 괜찮아!', '엄마, 해골 나왔어!', '죽은 척할게!', '날 보지 마, 해골아!'],
  idle: ['멍~', '냥~', '간식 냄새가 솔솔~', '오늘 날씨 좋아!', '주변에 맛있는 거 없나?', '내 꼬리 좀 봐, 신났어!', '배가… 조금 출출해!', '주방에서 뭐 먹지?', '모험 준비 완료!', '한숨 돌리자~']
};

/* ---------- 지금 할 일 1개 (목표 필 + 빛나비 + 점선 화살표) ---------- */
let GUIDE_DOTS = null, GUIDE_BFLY = null, GUIDE_TARGET = null, GUIDE_T = 0;
function currentGoal(){
  const g = GAME;
  const _ch = (g.started && g.mode !== 'free' && typeof curChapter === 'function') ? curChapter() : null;
  if (_ch) {
    const si = _ch.steps.findIndex((st, i) => stepProgress(_ch, i) < st.goal);
    const st = si >= 0 ? _ch.steps[si] : null;
    if (st) { const tt = questGuideTarget(); const pg = Math.min(st.goal, stepProgress(_ch, si)); return { id: 'ch' + _ch.id + ':' + si, x: tt.x, z: tt.z, text: (_ch.icon || '') + ' ' + st.text + ' ' + pg + '/' + st.goal, chapter: _ch.id, step: si }; }
  }
  if ((g.dishes || 0) < 1) return { id: 'kitchen', x: -22.6, z: -0.6, text: '🍳 보물 쿡 주방에서 첫 요리!' };
  if (thief.active) return { id: 'thief', x: thief.pos.x, z: thief.pos.y, text: '🦹 도둑을 쫓아 잡아라!' };
  if ((g.v78Kills || 0) < 3) return { id: 'camp', x: -30, z: -24, text: '💀 속삭임 숲 해골 캠프로!' };
  const d = v78EnsureDaily();
  if (!d.claimed) return { id: 'board', x: -6.2, z: 9.2, text: (dailyOrderReady() ? '📜 오늘의 주문 보상 받기!' : '📜 광장 게시판 오늘의 주문!') };
  const boss = WORLD_BOSSES.find(b => b[0] === 'dragon_lord') || ['dragon_lord', 42, -24];
  return { id: 'boss', x: boss[1], z: boss[2], text: '👑 해골 군주 퇴치!' };
}
function updateGoalPill(){
  const el = $('#goalText'); if (!el) return;
  const g = currentGoal();
  if (el.textContent !== g.text) el.textContent = g.text;
  const dEl = $('#goalDist'); if (dEl) dEl.textContent = Math.round(Math.hypot(g.x - player.pos.x, g.z - player.pos.z)) + 'm';
  window.__v78goal = g;
}
function aimAndGuide(goal){
  const g = goal || currentGoal();
  GUIDE_TARGET = { x: g.x, z: g.z, label: g.text.replace(/^[^가-힣A-Za-z]+/, '').trim() || '목표' };
  GUIDE_T = 30; window.__v80GuideGoalId = g.id || null;
  guideOverride = { x: g.x, z: g.z, label: GUIDE_TARGET.label }; guideOverrideT = 30;
  try {
    const dx = g.x - player.pos.x, dz = g.z - player.pos.z;
    cam.yaw = Math.atan2(-dx, -dz);
    showPlayerBubble(GUIDE_TARGET.label + ' 쪽!', 1.8);
    Sfx.gem(); toast('🦋 빛나비가 ' + GUIDE_TARGET.label + ' 쪽으로 안내해요');
  } catch (e) {}
}
function ensureGuideFx(){
  try {
    if (!GUIDE_DOTS) {
      GUIDE_DOTS = [];
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.115; m.visible = false; scene.add(m); GUIDE_DOTS.push(m);
      }
    }
    if (!GUIDE_BFLY) {
      GUIDE_BFLY = new THREE.Group();
      const wm = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const w1 = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8), wm); w1.position.x = -0.22; w1.scale.set(1, 0.75, 1); w1.rotation.y = 0.3;
      const w2 = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8), wm); w2.position.x = 0.22; w2.scale.set(1, 0.75, 1); w2.rotation.y = -0.3;
      GUIDE_BFLY.add(w1); GUIDE_BFLY.add(w2); GUIDE_BFLY.userData.w1 = w1; GUIDE_BFLY.userData.w2 = w2; GUIDE_BFLY.visible = false; scene.add(GUIDE_BFLY);
    }
  } catch (e) {}
}
function updateGuideFx(dt, t){
  ensureGuideFx();
  let tg = null;
  if (GUIDE_T > 0 && GUIDE_TARGET) {
    GUIDE_T -= dt;
    // v8.0: 단계/챕터가 바뀌면 빛나비·빛길이 다음 활성 목표로 자동으로 이어진다
    try { const cg = (GAME.started && !inHouse && typeof currentGoal === 'function') ? currentGoal() : null; if (cg && cg.id !== window.__v80GuideGoalId) { window.__v80GuideGoalId = cg.id; GUIDE_TARGET = { x: cg.x, z: cg.z, label: String(cg.text || '').replace(/^[^가-힣A-Za-z]+/, '').trim() || '목표' }; GUIDE_T = Math.max(GUIDE_T, 12); } } catch (e) {}
    tg = GUIDE_TARGET; if (Math.hypot(tg.x - player.pos.x, tg.z - player.pos.z) < 2.4) { GUIDE_T = 0; tg = null; window.__v80GuideGoalId = null; }
  }
  if (!tg || inHouse || player.state === 'down') {
    if (GUIDE_DOTS) GUIDE_DOTS.forEach(m => { m.visible = false; });
    if (GUIDE_BFLY) GUIDE_BFLY.visible = false;
    return;
  }
  const dx = tg.x - player.pos.x, dz = tg.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d;
  for (let i = 0; i < GUIDE_DOTS.length; i++) {
    const dist = 1.1 + i * 0.95;
    const m = GUIDE_DOTS[i];
    if (dist > d - 2.4) { m.visible = false; continue; }
    const wob = Math.sin(t * 6 - i * 0.7) * 0.06;
    m.visible = true; m.position.set(player.pos.x + ux * dist + -uz * wob, 0.115, player.pos.z + uz * dist + ux * wob);
    const k = (Math.sin(t * 5 - i * 0.8) * 0.5 + 0.5);
    m.scale.setScalar(0.7 + k * 0.7); m.material.opacity = 0.35 + k * 0.55;
  }
  const lead = Math.min(2.2, d - 0.6);
  const bx = player.pos.x + ux * lead, bz = player.pos.z + uz * lead;
  GUIDE_BFLY.visible = true;
  GUIDE_BFLY.position.set(bx + Math.sin(t * 3.1) * 0.22, 1.55 + Math.sin(t * 6.2) * 0.22, bz + Math.cos(t * 2.7) * 0.22);
  GUIDE_BFLY.rotation.y = Math.atan2(ux, uz);
  const flap = 0.55 + Math.abs(Math.sin(t * 16)) * 0.8;
  GUIDE_BFLY.userData.w1.scale.x = flap; GUIDE_BFLY.userData.w2.scale.x = flap;
  GUIDE_BFLY.userData.w1.rotation.y = 0.4 * flap; GUIDE_BFLY.userData.w2.rotation.y = -0.4 * flap;
}

/* ---------- 오늘의 주문 ---------- */
function v78Today(){ return new Date().toISOString().slice(0, 10); }
function v78EnsureDaily(){
  let d = GAME.dailyOrder;
  const td = v78Today();
  if (!d || d.day !== td) { GAME.dailyOrder = { day: td, burgers: 0, skels: 0, claimed: false }; d = GAME.dailyOrder; }
  return d;
}
function dailyOrderReady(){ const d = v78EnsureDaily(); return !d.claimed && d.burgers >= 2 && d.skels >= 3; }
function updateDailyOrderUI(){
  const d = v78EnsureDaily(); const el = $('#dailyOrderTxt'); if (!el) return;
  el.textContent = '🍔 ' + Math.min(2, d.burgers || 0) + '/2 · 💀 ' + Math.min(3, d.skels || 0) + '/3' + (d.claimed ? ' ✓완료' : (dailyOrderReady() ? ' 🎁받기!' : ''));
}
function v78AddDailySkels(n){
  const d = v78EnsureDaily(); d.skels = Math.min(9, (d.skels || 0) + (n || 1)); updateDailyOrderUI();
}
function openDailyOrder(){
  const d = v78EnsureDaily();
  const ready = dailyOrderReady();
  const body = '오늘의 주문: 황금버거 2개 굽기(' + (d.burgers || 0) + '/2) + 해골 3마리 물리치기(' + (d.skels || 0) + '/3).\n보상: 300🪙 + 셰프 도장 1개. 보상은 콤보 해금·보물 상자 뽑기에 쓰세요!';
  showDialog('오늘의 주문 게시판', '📜', body, [
    { label: ready ? '🎁 보상 받기 (+300🪙)' : (d.claimed ? '오늘은 완료!' : '아직 진행 중…'), fn: () => { claimDailyOrder(); closeDialog(); } },
    { label: '닫기', ghost: true, fn: closeDialog }
  ]);
}
function claimDailyOrder(){
  const d = v78EnsureDaily();
  if (d.claimed) { toast('오늘의 주문 보상은 이미 받았어요! 내일 또 봐요'); return false; }
  if (d.burgers < 2 || d.skels < 3) { toast('오늘의 주문 진행 중 — 🍔 ' + d.burgers + '/2 · 💀 ' + d.skels + '/3'); return false; }
  d.claimed = true; GAME.coins += 300; GAME.chefStamps = (GAME.chefStamps || 0) + 1;
  banner('📜 오늘의 주문 완료! +300🪙 · 셰프 도장 +1', 'shiny'); Sfx.gem(); vibrate(35); addExp(40); updateHUD(); updateDailyOrderUI(); saveGame(); return true;
}

/* ---------- 멋짐 점수 (Social Style Score) ---------- */
let _lastStyleScore = -1;
function styleScore(){
  try {
    let s = 0;
    const w = WEAPON_BY_ID[GAME.gear.weapon];
    if (w) s += Math.max(0, (w.tier == null ? 0 : w.tier + 1)) * 12 + Math.min(40, Math.round((w.price || 0) / 25));
    if (GAME.gear.shield && GAME.gear.shield !== 'none') s += 15;
    if (GAME.gear.aura && GAME.gear.aura !== 'none') s += 30;
    if (GAME.gear.armor && GAME.gear.armor !== 'ragged' && GAME.gear.armor !== 'orig') s += 12;
    if (GAME.gear.cape && GAME.gear.cape !== 'none') s += 10;
    if (GAME.gear.capeColor && GAME.gear.capeColor !== 'none' && GAME.gear.capeColor !== 'auto') s += 8;
    const petEnt = (GAME.captured || []).find(c => c.id === GAME.petId);
    if (petEnt) { const ri = RARITY_ORDER.indexOf(petEnt.rarity); s += 12 + Math.max(0, ri) * 14 + (petEnt.rarity === 'legendary' || petEnt.rarity === 'mythic' ? 25 : 0); }
    s += (comboRankInfo().rank - 2) * 12;
    s += Math.min(60, (GAME.dishes || 0) * 2);
    s += (GAME.upgrades && GAME.upgrades.weapon || 0) * 6;
    s += Math.min(40, (GAME.rescued || []).length * 10);
    if (GAME.admin && GAME.admin.active) s += 99;
    return Math.round(s);
  } catch (e) { return 0; }
}
function updateStyleScoreUI(pop){
  const v = styleScore();
  const el = $('#styleScoreVal'); if (el && el.textContent !== String(v)) el.textContent = v;
  if (pop || _lastStyleScore < 0) { const box = $('#styleScore'); if (box) { box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); } }
  if (v > (GAME.bestStyle || 0)) { GAME.bestStyle = v; try { updatePodiumLabel(); } catch (e) {} }
  _lastStyleScore = v;
  window.__styleScore = v;
  return v;
}
function updatePodiumLabel(){
  try {
    if (!window.__podiumLabel) return;
    const nm = GAME.name || heroDisplayName() || '용사';
    const t = '🏆 베스트 셰프 · ' + nm + ' · 멋짐 ' + (GAME.bestStyle || styleScore());
    window.__podiumLabel.material.map.dispose(); window.__podiumLabel.material.map = v78TextTex(t, '#FFE08A', '#2B1C10'); window.__podiumLabel.material.needsUpdate = true;
  } catch (e) {}
}

/* ---------- 뽑기 (보물 상자 뽑기 · 게임 골드 전용) ---------- */
const GACHA_RATES = [
  { rarity: 'common', ko: '일반', pct: 55, color: '#9fb3c8' },
  { rarity: 'uncommon', ko: '고급', pct: 25, color: '#7ee08a' },
  { rarity: 'rare', ko: '희귀', pct: 12, color: '#6fb8ff' },
  { rarity: 'legendary', ko: '전설', pct: 6, color: '#ffd45e' },
  { rarity: 'mythic', ko: '신화', pct: 2, color: '#ff7ae6' }
];
const GACHA_COST1 = 60, GACHA_COST5 = 270, GACHA_PITY_RARE = 10, GACHA_PITY_LEGEND = 30;
function gachaRollOne(){
  const g = GAME.gacha; g.pulls = (g.pulls || 0) + 1; g.pityRare = (g.pityRare || 0) + 1; g.pityLegend = (g.pityLegend || 0) + 1;
  let minIdx = 0;
  if (g.pityLegend >= GACHA_PITY_LEGEND) minIdx = 3;
  else if (g.pityRare >= GACHA_PITY_RARE) minIdx = 2;
  const r = Math.random() * 100; let acc = 0, picked = 'common';
  for (const row of GACHA_RATES) { acc += row.pct; if (r < acc) { picked = row.rarity; break; } }
  let idx = Math.max(0, RARITY_ORDER.indexOf(picked));
  if (idx < minIdx) idx = minIdx;
  const rarity = RARITY_ORDER[idx];
  if (idx >= 2) g.pityRare = 0; if (idx >= 3) g.pityLegend = 0;
  const ko = GACHA_RATES[idx].ko;
  const reward = { rarity, ko, icon: '🪙', name: '', desc: '' };
  if (rarity === 'common') { const c = 30 + Math.floor(Math.random() * 40); GAME.coins += c; reward.icon = '🪙'; reward.name = '금화 주머니'; reward.desc = '+' + c + '🪙'; }
  else if (rarity === 'uncommon') { const c = 90 + Math.floor(Math.random() * 60); GAME.coins += c; GAME.orbs += 1; reward.icon = '💰'; reward.name = '은화 자루'; reward.desc = '+' + c + '🪙 · 구슬 +1'; }
  else if (rarity === 'rare') { const pet = grantCubePet(rollCubePet({ minRarity: 'rare' })); reward.icon = (CUBE_PETS[pet.key] || {}).icon || '🐾'; reward.name = pet.name; reward.desc = '큐브 펫 [' + ((PET_RARITY[pet.rarity] || {}).ko || '희귀') + ']'; }
  else if (rarity === 'legendary') { const pet = grantCubePet(rollCubePet({ minRarity: 'legendary' })); GAME.coins += 200; reward.icon = (CUBE_PETS[pet.key] || {}).icon || '🌟'; reward.name = pet.name; reward.desc = '큐브 펫 [전설] · +200🪙'; }
  else { const pet = grantCubePet(rollCubePet({ minRarity: 'mythic' })); GAME.coins += 500; GAME.stones += 3; reward.icon = (CUBE_PETS[pet.key] || {}).icon || '🌈'; reward.name = pet.name; reward.desc = '큐브 펫 [신화] · +500🪙 · 강화석 +3'; }
  if (globalThis.__forceGachaMin) { /* 테스트 훅 */ }
  updateHUD(); saveGame(); refreshPets();
  return reward;
}
function renderGacha(){
  const g = GAME.gacha;
  const coinEl = $('#gachaCoin'); if (coinEl) coinEl.textContent = '🪙 ' + (GAME.coins || 0);
  const pr = $('#gachaPityRare'), pl = $('#gachaPityLegend');
  if (pr) pr.textContent = '희귀 확정까지 ' + Math.max(1, GACHA_PITY_RARE - (g.pityRare || 0)) + '회';
  if (pl) pl.textContent = '전설 확정까지 ' + Math.max(1, GACHA_PITY_LEGEND - (g.pityLegend || 0)) + '회';
  const rates = $('#gachaRates');
  if (rates) rates.innerHTML = GACHA_RATES.map(r => '<span><b style="color:' + r.color + '">' + r.ko + '</b> ' + r.pct + '%</span>').join('') + '<span style="grid-column:1/3;opacity:.7">10회 이내 희귀+ · 30회 이내 전설+ 확정</span>';
  const b1 = $('#gacha1'), b5 = $('#gacha5');
  if (b1) { b1.textContent = '1회 · ' + GACHA_COST1 + '🪙'; b1.disabled = (GAME.coins || 0) < GACHA_COST1; }
  if (b5) { b5.textContent = '5연 · ' + GACHA_COST5 + '🪙'; b5.disabled = (GAME.coins || 0) < GACHA_COST5; }
}
function openGacha(){
  closeMenu(); closeShop(); toggleStoryPanel(false); ChatUI.setOpen(false);
  const m = $('#gachaModal'); if (!m) return;
  renderGacha(); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); ensureHistGuard(); try { v79SyncModal(); } catch (e) {} Sfx.click();
}
function closeGacha(){ const m = $('#gachaModal'); if (!m) return; m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); hideGachaReveal(); try { v79SyncModal(); } catch (e) {} releaseHistGuard(); }
function hideGachaReveal(){ const r = $('#gachaReveal'); if (!r) return; r.classList.remove('on', 'legend', 'mythic', 'rare'); r.setAttribute('aria-hidden', 'true'); }
function showGachaReveal(best, all){
  const r = $('#gachaReveal'); if (!r) return;
  r.className = 'gacha-reveal on ' + (best.rarity === 'legendary' ? 'legend' : best.rarity === 'mythic' ? 'mythic' : best.rarity === 'rare' ? 'rare' : 'common'); r.setAttribute('aria-hidden', 'false');
  const card = $('#grCard');
  if (card) card.innerHTML = '<span class="gr-ico">' + best.icon + '</span><b class="gr-name">' + best.name + '</b><span class="gr-rarity">★ ' + best.ko + '</span><small>' + best.desc + '</small>' + (all && all.length > 1 ? '<small style="opacity:.75">외 ' + (all.length - 1) + '개</small>' : '');
  const ban = $('#grBanner');
  if (ban) { ban.textContent = best.rarity === 'mythic' ? '★ 신화 등장! ★' : best.rarity === 'legendary' ? '★ 전설 등장! ★' : best.rarity === 'rare' ? '★ 희귀 등장! ★' : '✨ 뽑기 결과'; }
  try { if (best.rarity === 'legendary' || best.rarity === 'mythic') { Sfx.forgeSuccess && Sfx.forgeSuccess(); Sfx.horn && Sfx.horn(); vibrate([40, 30, 80]); confettiBurst(player.pos.x, player.pos.z); } else Sfx.gem(); } catch (e) {}
}
function gachaPull(n){
  const cnt = n >= 5 ? 5 : 1;
  const cost = cnt === 5 ? GACHA_COST5 : GACHA_COST1;
  if ((GAME.coins || 0) < cost) { toast('🪙 골드가 부족해요! (필요 ' + cost + ')'); return null; }
  GAME.coins -= cost; updateHUD();
  const chest = $('#gachaChest'); if (chest) { chest.classList.add('shake'); setTimeout(() => chest.classList.remove('shake'), 950); }
  const results = []; for (let i = 0; i < cnt; i++) results.push(gachaRollOne());
  let best = results[0]; results.forEach(x => { if (RARITY_ORDER.indexOf(x.rarity) > RARITY_ORDER.indexOf(best.rarity)) best = x; });
  setTimeout(() => { try { showGachaReveal(best, results); } catch (e) {} renderGacha(); }, 900);
  return results;
}

/* ---------- 골든 해골 추격전 ---------- */
const goldenChase = { e: null, t: 0, spawnT: 26 };
function spawnGoldenChase(){
  try {
    if (goldenChase.e && goldenChase.e.state !== 'dead' && goldenChase.e.state !== 'captured') return false;
    const ang = rand(0, TAU), r = rand(27, 40);
    const x = Math.cos(ang) * r, z = Math.sin(ang) * r;
    const e = spawnEnemy(pick(['goblin', 'orc', 'horse']), x, z, { shiny: true, level: Math.max(2, Math.round((GAME.level || 1) * 0.8)) });
    if (!e) return false;
    e.goldenChase = true; goldenChase.e = e; goldenChase.t = 12;
    e.say('잡아봐라~!', 2.2); banner('✨ 황금 해골 출현! 12초 안에 잡으면 잭팟!', 'shiny');
    return true;
  } catch (err) { return false; }
}
function goldenCatch(e){
  try {
    goldenChase.e = null;
    const gold = 150 + Math.floor(Math.random() * 150);
    GAME.coins += gold; GAME.loot.goldenPumpkin = (GAME.loot.goldenPumpkin || 0) + 1;
    banner('💰 황금 해골 포획! +' + gold + '🪙 · 희귀 재료 +1', 'shiny');
    Sfx.gem(); Sfx.forgeSuccess && Sfx.forgeSuccess(); vibrate(35);
    spawnBurst(e.pos.x, 1.2, e.pos.y, 0xffd45e, { count: 40, speed: 6.4, up: 3.2, tex: VFX_TEX.star_01 || null });
    updateHUD(); saveGame();
  } catch (err) {}
}
function updateGoldenChase(dt){
  if (goldenChase.e) {
    const e = goldenChase.e;
    if (e.state === 'dead' || e.state === 'captured' || !e.group.visible && e.state === 'dead') { goldenChase.e = null; }
    else {
      goldenChase.t -= dt;
      if ((e.bubbleT || 0) <= 0 && Math.random() < dt * 0.5) e.say(pick(['잡아봐라~!', '금빛 도망자 등장!', '잡으면 부자 된다~', '금 냄새 나지?']), 1.8);
      if (goldenChase.t <= 0) { e.say('도망칠게~!', 1.6); e.state = 'dead'; e.group.visible = false; e.barEl.classList.add('dead'); goldenChase.e = null; toast('💨 황금 해골이 도망쳤어요… 다음 기회에!'); }
    }
  } else {
    goldenChase.spawnT -= dt;
    if (goldenChase.spawnT <= 0) { goldenChase.spawnT = rand(55, 95); if (GAME.started && !inHouse && GAME.level >= 2) spawnGoldenChase(); }
  }
}

/* ---------- 다이나믹 날씨 이벤트 ---------- */
const V78_WEATHER = { nextT: 40, id: 'clear', t: 0 };
function weatherPill(){
  let el = $('#weatherPill');
  if (!el) { const h = $('#hud'); if (!h) return null; el = document.createElement('div'); el.id = 'weatherPill'; el.className = 'weather-pill glass'; h.appendChild(el); }
  return el;
}
function setV78Weather(id, dur){
  V78_WEATHER.id = id; V78_WEATHER.t = dur || 0;
  GAME.weather = { id, t: dur || 0 };
  const el = weatherPill();
  if (el) { el.textContent = id === 'goldrain' ? '✨ 황금 비 · 코인 2배!' : id === 'moonfog' ? '🌫 달빛 안개 · 희귀 큐브펫 확률 UP!' : ''; el.classList.toggle('on', id !== 'clear'); }
  try {
    document.body.classList.toggle('wx-goldrain', id === 'goldrain'); document.body.classList.toggle('wx-moonfog', id === 'moonfog');
    if (id === 'moonfog') { if (scene.fog) { scene.fog.near = 30; scene.fog.far = 130; } }
    if (id === 'clear') { /* 안개 원복은 updateCamera가 처리 */ }
  } catch (e) {}
  if (id !== 'clear') { banner(id === 'goldrain' ? '✨ 황금 비 이벤트! 필드 코인 2배!' : '🌫 달빛 안개가 내렸다 — 희귀 큐브 펫 확률 UP!', 'shiny'); try { Sfx.bell && Sfx.bell(); } catch (e) {} }
}
function updateV78Weather(dt, t){
  if (V78_WEATHER.t > 0) {
    V78_WEATHER.t -= dt;
    if (V78_WEATHER.id === 'goldrain' && Math.random() < dt * 1.6 && player.state !== 'down') {
      const a = rand(0, TAU), r = rand(2.5, 7.5);
      spawnLootDrop(player.pos.x + Math.cos(a) * r, player.pos.z + Math.sin(a) * r, 'uncommon', { kind: 'coins', amt: 10, label: '🪙 +10 (황금 비)' });
    }
    if (V78_WEATHER.id === 'moonfog' && Math.random() < dt * 1.4) {
      spawnPuff(player.pos.x + rand(-7, 7), 0.8, player.pos.z + rand(-7, 7), { count: 1, size: 1.4, color: 0xb8d4ff, opacity: 0.2, dur: 2.4, grow: 3.4, vy: 0.2, tex: VFX_TEX.smoke_03 || null });
    }
    if (V78_WEATHER.t <= 0) { setV78Weather('clear', 0); }
  } else {
    V78_WEATHER.nextT -= dt;
    if (V78_WEATHER.nextT <= 0) { V78_WEATHER.nextT = rand(70, 120); if (GAME.started && !inHouse && !defense.active) setV78Weather(Math.random() < 0.55 ? 'goldrain' : 'moonfog', 24); }
  }
}

/* ---------- 세트 보너스 (도감) ---------- */
function v78CodexSets(){
  const cap = GAME.captured || [];
  const farmKeys = ['chick', 'pig', 'cow', 'bee', 'bunny', 'caterpillar', 'dog', 'cat'];
  const farmPets = cap.filter(c => farmKeys.indexOf(c.key) >= 0 || (c.elem === 'heal'));
  const rarePets = cap.filter(c => c.rarity === 'rare' || c.rarity === 'legendary' || c.rarity === 'mythic');
  const dishes = GAME.dishes || 0;
  return [
    { id: 'farm3', name: '농장 큐브 펫 3마리', desc: '요리 버프 +20%', cur: Math.min(3, farmPets.length), need: 3, on: farmPets.length >= 3 },
    { id: 'rare3', name: '희귀 레시피 3접시', desc: '황금 오라 해금', cur: Math.min(3, dishes), need: 3, on: dishes >= 3 },
    { id: 'collect5', name: '큐브 펫 도감 5종', desc: '멋짐 점수 +15', cur: Math.min(5, new Set(cap.map(c => c.key)).size), need: 5, on: new Set(cap.map(c => c.key)).size >= 5 }
  ];
}
function v78CodexSetsHTML(){
  const sets = v78CodexSets();
  let h = '<div class="set-bonus-row">';
  sets.forEach(s => { h += '<span class="set-chip' + (s.on ? ' on' : '') + '">' + (s.on ? '✓ ' : '') + s.name + ' <b>' + s.cur + '/' + s.need + '</b><small>' + s.desc + '</small></span>'; });
  h += '</div>';
  return h;
}
function v78ApplySetBonuses(){
  const sets = v78CodexSets();
  window.__v78sets = sets;
  if (sets[1].on && !GAME._goldAuraGiven) { GAME._goldAuraGiven = true; if (GAME.gear.aura !== 'gold') { GAME.gear.aura = 'gold'; try { applyHeroLook(); } catch (e) {} banner('✨ 세트 보너스 달성 — 황금 오라 해금!', 'shiny'); saveGame(); } }
  if (sets[0].on) GAME._farmBuff = 0.2; else GAME._farmBuff = 0;
}

/* ---------- 만화 지도 렌더 ---------- */
const WM_ANCHORS = [
  { id: 'village', x: 0, z: 0, mx: 444, my: 282 },
  { id: 'forest', x: -36, z: -27, mx: 222, my: 190 },
  { id: 'ruins', x: 36, z: -28, mx: 668, my: 190 },
  { id: 'pond', x: -36, z: 32, mx: 226, my: 386 },
  { id: 'meadow', x: 2, z: 34, mx: 664, my: 386 }
];
function worldToComic(wx, wz){
  let num = 0, den = 0, sx = 0, sy = 0;
  WM_ANCHORS.forEach(a => { const d2 = (wx - a.x) * (wx - a.x) + (wz - a.z) * (wz - a.z) + 60; const w = 1 / d2; num += w; sx += a.mx * w; sy += a.my * w; });
  return { x: sx / num, y: sy / num };
}
function v78RenderComicMap(){
  const host = $('#wmHot'); const pin = $('#wmPin');
  if (host && !host.dataset.built) {
    host.dataset.built = '1'; host.innerHTML = '';
    const spots = [ { id: 'village', mx: 444, my: 268, r: 128, label: '보물 쿡! 광장' }, { id: 'forest', mx: 222, my: 190, r: 122, label: '속삭임 숲' }, { id: 'ruins', mx: 668, my: 190, r: 124, label: '해골 군주 언덕' }, { id: 'pond', mx: 226, my: 386, r: 122, label: '달빛 연못' }, { id: 'meadow', mx: 664, my: 386, r: 124, label: '햇살 들판' } ];
    spots.forEach(sp => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.zone = sp.id; b.dataset.label = sp.label; b.setAttribute('aria-label', sp.label + ' 빠른 이동');
      b.style.left = (sp.mx / 888 * 100) + '%'; b.style.top = (sp.my / 584 * 100) + '%';
      b.style.width = (sp.r * 2 / 888 * 100) + '%'; b.style.aspectRatio = '1';
      b.addEventListener('click', () => { Sfx.unlock(); Sfx.click(); closeWorldMap(); fastTravel(sp.id); });
      host.appendChild(b);
    });
  }
  if (pin) { const p = worldToComic(player.pos.x, player.pos.z); pin.style.left = (p.x / 888 * 100) + '%'; pin.style.top = (p.y / 584 * 100) + '%'; }
  const kb = $('#wmKitchen'); if (kb && !kb.dataset.built) { kb.dataset.built = '1'; kb.addEventListener('click', () => { Sfx.unlock(); Sfx.click(); closeWorldMap(); fastTravel('village'); setTimeout(() => { try { aimAndGuide({ x: -22.6, z: -0.6, text: '보물 쿡 주방' }); } catch (e) {} }, 60); toast('🍳 보물 쿡 주방으로! 초록 문 앞에서 [들어가기]'); }); }
}

/* ---------- NPC 대화 초상화 프레임 ---------- */
/* v7.9: 진짜 3D 캐릭터 얼굴 스냅샷 초상화 (별도 소형 WebGL 렌더러 → dataURL 캐시, 이모지 대체 금지) */
const PORTRAITS = {};
let _portRA = null, _portScene = null, _portCam = null;
function v79PortraitRenderer(){
  if (_portRA) return _portRA;
  try {
    _portRA = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    _portRA.setPixelRatio(1); _portRA.setSize(160, 160, false); _portRA.outputEncoding = THREE.sRGBEncoding;
    _portScene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a94a8, 1.05); _portScene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1dc, 1.35); key.position.set(1.2, 1.6, 2.4); _portScene.add(key);
    const rim = new THREE.DirectionalLight(0xbfd8ff, 0.7); rim.position.set(-1.6, 1.2, -1.4); _portScene.add(rim);
    _portCam = new THREE.PerspectiveCamera(26, 1, 0.01, 40);
  } catch (e) { _portRA = null; }
  return _portRA;
}
function v79RenderPortrait(id, src, opt){
  if (!id || PORTRAITS[id] !== undefined) return PORTRAITS[id];
  opt = opt || {};
  let ra = null;
  try {
    ra = v79PortraitRenderer(); if (!ra || !src) { PORTRAITS[id] = null; return null; }
    const clone = THREE.SkeletonUtils && THREE.SkeletonUtils.clone ? THREE.SkeletonUtils.clone(src) : src.clone(true);
    clone.position.set(0, 0, 0); clone.rotation.set(0, 0, 0);
    if (opt.scale) clone.scale.setScalar(opt.scale);
    clone.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.userData = o.material.userData || {}; } } });
    clone.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(clone); const sz = bb.getSize(new THREE.Vector3()); const c = bb.getCenter(new THREE.Vector3());
    const H = sz.y || 1;
    const headY = bb.min.y + H * (opt.headAt == null ? 0.80 : opt.headAt);
    const frame = H * (opt.frame == null ? 0.46 : opt.frame);
    const dist = (frame * 0.5) / Math.tan(26 * Math.PI / 360) * 1.15;
    _portScene.add(clone);
    _portCam.position.set(c.x, headY + frame * 0.06, c.z + dist);
    _portCam.lookAt(c.x, headY, c.z);
    _portCam.near = Math.max(0.01, dist - frame * 3); _portCam.far = dist + frame * 4; _portCam.updateProjectionMatrix();
    ra.render(_portScene, _portCam);
    const url = ra.domElement.toDataURL('image/png');
    _portScene.remove(clone);
    clone.traverse(o => { if (o.material && o.material.dispose) { try { o.material.dispose(); } catch (e) {} } });
    PORTRAITS[id] = url; return url;
  } catch (e) { try { if (_portScene && clone) _portScene.remove(clone); } catch (er) {} PORTRAITS[id] = null; return null; }
}
function v79BuildPortraits(){
  try {
    npcs.forEach(n => { try { const src = n.group && n.group.children && n.group.children[0]; if (src && src.children && src.children.length) v79RenderPortrait(n.id, src); } catch (e) {} });
    try { if (heroModel) v79RenderPortrait('hero', heroModel); } catch (e) {}
    // 대표 큐브 펫 미리 렌더
    try { Object.keys(CUBE_PETS).forEach(k => { const tpl = LIB.pets && LIB.pets[k]; if (tpl && tpl.scene) v79RenderPortrait('pet:' + k, tpl.scene, { headAt: 0.56, frame: 0.92 }); }); } catch (e) {}
    try { v79RenderPortrait('thief', LIB.heroes && LIB.heroes.rogue_hooded ? LIB.heroes.rogue_hooded.scene : null); } catch (e) {}
  } catch (e) {}
}
function v79PortraitIdFor(name, icon){
  const nm = String(name || '');
  if (/주민 미나/.test(nm)) return 'villager';
  if (/노리스/.test(nm)) return 'merchant';
  if (/그렌|대장장이/.test(nm)) return 'smith';
  if (/양파/.test(nm)) return 'philosopher';
  if (/암상인/.test(nm)) return 'nightMerchant';
  if (/관리인/.test(nm)) return 'thiefManager';
  if (/도둑/.test(nm)) return 'thief';
  if (/용사|모험가|기사|버서커|메이지|로그|레인저/.test(nm) || nm === (GAME.name || '') || /^hero$/.test(nm)) return 'hero';
  return null;
}
function v78DialogAvatar(icon, name){
  try {
    const head = document.querySelector('#dialog .dlg-head'); if (!head) return;
    let av = head.querySelector('.dlg-avatar');
    if (!av) { av = document.createElement('span'); av.className = 'dlg-avatar'; head.insertBefore(av, head.firstChild); }
    const pid = v79PortraitIdFor(name, icon);
    let url = pid ? PORTRAITS[pid] : null;
    if (pid && !url) { // 아직 렌더 전이면 즉시 렌더 시도
      try { const n = npcs.find(x => x.id === pid); if (n && n.group && n.group.children[0]) url = v79RenderPortrait(pid, n.group.children[0]); else if (pid === 'hero' && heroModel) url = v79RenderPortrait('hero', heroModel); else if (pid === 'thief' && LIB.heroes && LIB.heroes.rogue_hooded) url = v79RenderPortrait('thief', LIB.heroes.rogue_hooded.scene); } catch (e) {}
    }
    if (url) {
      av.style.background = '#243044'; av.style.backgroundImage = 'url(' + url + ')'; av.style.backgroundSize = 'cover'; av.style.backgroundPosition = 'center 22%';
      av.innerHTML = '<img src="' + url + '" alt="" draggable="false">'; av.setAttribute('data-portrait', pid || '');
    } else {
      // 렌더 불가 시: 이모지 금지 — 슬레이트 타일에 이름 첫 글자
      const pal = ['#FFB65C', '#7FD6FF', '#B89CFF', '#9BE08A', '#FF8FB0', '#FFD45E'];
      let h = 0; for (let i = 0; i < String(name || '').length; i++) h = (h * 31 + String(name || '').charCodeAt(i)) % 997;
      av.style.background = pal[h % pal.length]; av.style.backgroundImage = 'none';
      av.innerHTML = '<b>' + (String(name || '?').replace(/[^가-힣A-Za-z0-9]/g, '').slice(0, 1) || '?') + '</b>'; av.setAttribute('data-portrait', '');
    }
    av.setAttribute('aria-hidden', 'true');
  } catch (e) {}
}

/* ---------- v7.8 월드: 간판 · 마을 장식 · 랜드마크 · 구출 캠프 · 단상 · 게시판 ---------- */
function v78TextTex(text, color, bg){
  try {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.clearRect(0, 0, 512, 128);
    x.font = '800 54px "Jua","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = Math.min(500, x.measureText(text).width + 64);
    x.fillStyle = bg || '#2B1C10'; x.beginPath(); x.roundRect((512 - w) / 2, 16, w, 96, 34); x.fill();
    x.strokeStyle = color || '#FFE08A'; x.lineWidth = 7; x.stroke();
    x.fillStyle = color || '#FFE08A'; x.fillText(text, 256, 66);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  } catch (e) { return null; }
}
const SIGN_SPRITES = [];
function v78SignSprite(text, x, y, z, w){
  try {
    const tex = v78TextTex(text, '#FFE08A', '#2B1C10'); if (!tex) return null;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    sp.position.set(x, y, z); sp.scale.set(w || 3.4, (w || 3.4) * 0.25, 1); sp.renderOrder = 30; sp.userData.v79sign = true; world.add(sp); SIGN_SPRITES.push(sp); return sp;
  } catch (e) { return null; }
}
function v79SignsVisible(v){ for (let i = 0; i < SIGN_SPRITES.length; i++) { try { SIGN_SPRITES[i].visible = !!v; } catch (e) {} } }
const RESCUE_CAMPS = [ { id: 'chick', x: -30, z: -24, key: 'chick' }, { id: 'bunny', x: -41, z: -19.5, key: 'bunny' } ];
function v78BuildRescueCamp(camp){
  try {
    const g = new THREE.Group(); g.position.set(camp.x, 0, camp.z);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.9 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6), wood); bar.position.set(Math.cos(a) * 0.85, 0.7, Math.sin(a) * 0.85); bar.castShadow = true; g.add(bar); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 20), wood); ring.rotation.x = Math.PI / 2; ring.position.y = 1.35; g.add(ring);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xd8a43a, roughness: 0.7 })); roof.position.y = 1.75; g.add(roof);
    const tpl = LIB.pets[camp.key]; let petM = null;
    if (tpl) { petM = cloneModel(tpl); const rawH = (tpl.userData && tpl.userData.rawH) || 1.2; petM.scale.setScalar(0.75 / rawH); petM.position.y = -(tpl.userData && tpl.userData.rawMinY ? tpl.userData.rawMinY : 0) * petM.scale.x; petM.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); g.add(petM); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffe08a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.9; glow.scale.setScalar(2.2); g.add(glow);
    world.add(g); CIRCLES.push({ x: camp.x, z: camp.z, r: 1.0 });
    camp.group = g; camp.petM = petM; camp.glow = glow;
    v78SignSprite('🆘 갇힌 큐브 펫', camp.x, 3.2, camp.z, 3.0);
  } catch (e) {}
}
function v78UpdateRescue(dt, t){
  if (inHouse || player.state === 'down') return;
  RESCUE_CAMPS.forEach(camp => {
    if (!camp.group || (GAME.rescued || []).indexOf(camp.id) >= 0) return;
    if (camp.petM) camp.petM.rotation.y += dt * 1.2;
    if (camp.glow) camp.glow.material.opacity = 0.35 + 0.25 * Math.sin(t * 4 + camp.x);
    const d = Math.hypot(player.pos.x - camp.x, player.pos.z - camp.z);
    if (d < 3.6) v78RescuePet(camp);
  });
}
function v78RescuePet(camp){
  if ((GAME.rescued || []).indexOf(camp.id) >= 0) return false;
  GAME.rescued = GAME.rescued || []; GAME.rescued.push(camp.id);
  const entry = grantCubePet(CUBE_PETS[camp.key] ? camp.key : rollCubePet({ minRarity: 'uncommon' }), {});
  try { if (camp.petM) camp.petM.visible = false; } catch (e) {}
  if (camp.group) { camp.group.children.forEach(ch => { if (ch.isMesh && ch.geometry && ch.geometry.type === 'CylinderGeometry') ch.visible = false; }); }
  const p = pets[pets.length - 1];
  try { if (p) { p.bond = 100; setBond(p.id, 100); } } catch (e) {}
  try { popEmote({ x: camp.x, y: 1.6, z: camp.z }, 'sparkle', { offY: 1.2, dur: 1.6 }); } catch (e) {}
  banner('🎉 갇힌 큐브 펫 구출! 「' + (entry ? entry.name : camp.key) + '」 합류! (친밀도 MAX)', 'shiny');
  Sfx.capturePop(); vibrate(35);
  spawnBurst(camp.x, 1.2, camp.z, 0xff8ab0, { count: 26, speed: 4.2, up: 2.8, tex: VFX_TEX.star_01 || null });
  spawnRing(camp.x, camp.z, { color: 0xffe08a, r0: 0.4, r1: 3.2, dur: 0.7, opacity: 0.95 });
  updateHUD(); saveGame(); return true;
}
function buildV78World(){
  // 1) 건물 간판 (문 위 크고 뚜렷한 플로팅 사인)
  const SIGN_TXT = { house: '🏠 내 집', shop: '🏪 상점', forge: '⚒️ 대장간', dungeon: '💀 던전', tavern: '🍳 보물 쿡 주방' };
  ROOM_DOORS.forEach(d => { const txt = SIGN_TXT[d.kind]; if (txt) v78SignSprite(txt, d.x, 3.6, d.z, 3.8); });
  // 2) 마을 확장 장식 (KayKit 에셋 + 절차적 화단·깃발·랜턴)
  try {
    kkPlace(world, 'tent', -10.6, 6.6, { scale: 2.3, rotY: 0.8, collide: 1.0 });
    kkPlace(world, 'tent', 11.0, 6.4, { scale: 2.3, rotY: -0.8, collide: 1.0 });
    kkPlace(world, 'flag_green', -9.4, 15.6, { scale: 3.0, rotY: 0.2, sway: 0.05 });
    kkPlace(world, 'flag_green', 9.4, 15.6, { scale: 3.0, rotY: -0.2, sway: 0.05 });
    // v7.9: 광장 한가운데 식탁·의자·거대 붉은 배너를 치워 타이틀/컷신/히어로 시야를 막지 않게 한다 (대장간 간판도 가리지 않게)
    kkPlace(world, 'banner_red', 16.4, 10.6, { scale: 1.35, rotY: -1.2, y: 3.0, noGround: true });
    kkPlace(world, 'chair', -14.4, 8.2, { scale: 1.7, rotY: 1.5, collide: 0.3 });
    kkPlace(world, 'chair', -12.4, 8.7, { scale: 1.7, rotY: -1.3, collide: 0.3 });
    kkPlace(world, 'table_medium', -13.3, 8.3, { scale: 1.7, rotY: 0.1, collide: 0.5 });
    kkPlace(world, 'crate_a_big', -9.8, 3.4, { scale: 2.0, rotY: 0.6, collide: 0.5 });
    // 꽃밭 (광장 가장자리, 절차적 꽃)
    const petalCols = [0xff6b9d, 0xffd45e, 0xff8a5a, 0x9be0ff, 0xd6a8ff];
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * TAU + 0.15; if (Math.abs(Math.sin(a)) > 0.95) continue;
      const rr = 12.2 + (i % 3) * 0.55, fx = Math.cos(a) * rr, fz = Math.sin(a) * rr;
      const fg = new THREE.Group(); fg.position.set(fx, 0, fz);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 5), new THREE.MeshStandardMaterial({ color: 0x4f9a45, roughness: 0.9 })); stem.position.y = 0.17; fg.add(stem);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 5), new THREE.MeshStandardMaterial({ color: petalCols[i % petalCols.length], roughness: 0.7, emissive: petalCols[i % petalCols.length], emissiveIntensity: 0.12 })); head.position.y = 0.38; head.scale.y = 0.7; fg.add(head);
      world.add(fg); SWAY.push({ obj: fg, amp: 0.05, speed: 1.1 + (i % 3) * 0.2, phase: i });
    }
    // 저녁 랜턴 포스트 6개 (길가)
    [[-14, 20], [14, -14], [-20, 8], [18, 8], [-8, 26], [10, 26]].forEach(p => {
      const g = new THREE.Group(); g.position.set(p[0], 0, p[1]);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.4, 7), new THREE.MeshStandardMaterial({ color: 0x4a3b2a, roughness: 0.7, metalness: 0.3 })); pole.position.y = 1.2; pole.castShadow = true; g.add(pole);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffb347, emissiveIntensity: 1.5, roughness: 0.4 })); lamp.position.y = 2.46; g.add(lamp);
      const gls = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); gls.position.y = 2.46; gls.scale.setScalar(1.6); g.add(gls);
      lanternGlows.push({ sp: gls, base: 0.3 }); world.add(g); CIRCLES.push({ x: p[0], z: p[1], r: 0.22 });
    });
  } catch (e) {}
  // 3) 랜드마크
  try {
    // 숲: 거대 나무·거대 버섯 + 구출 캠프 2곳
    kkPlace(world, 'tree_single_a', -42, -36, { scale: 5.2, rotY: 0.4, collide: 1.4 });
    const gmush = new THREE.Group(); gmush.position.set(-33, 0, -39);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 2.2, 10), new THREE.MeshStandardMaterial({ color: 0xf2e6cc, roughness: 0.9 })); st.position.y = 1.1; st.castShadow = true; gmush.add(st);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 8, 0, TAU, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0xe0483c, roughness: 0.7 })); cap.position.y = 2.2; cap.castShadow = true; gmush.add(cap);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const dot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.8 })); dot.position.set(Math.cos(a) * 1.35, 2.75 + (i % 2) * 0.3, Math.sin(a) * 1.35); gmush.add(dot); }
    world.add(gmush); CIRCLES.push({ x: -33, z: -39, r: 1.6 });
    RESCUE_CAMPS.forEach(c => { if ((GAME.rescued || []).indexOf(c.id) < 0) v78BuildRescueCamp(c); });
    // 언덕: 횃불 오르막 + 해골 관문 + 보스 투기장 링
    [[26, -22], [30, -25], [34, -28], [40, -25], [44, -30]].forEach(p => { const g = kkPlace(world, 'torch_lit', p[0], p[1], { scale: 2.2, collide: 0.25 }); if (g) { const ls = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff9a3c, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); ls.position.set(p[0], 1.6, p[1]); ls.scale.setScalar(2.0); world.add(ls); lanternGlows.push({ sp: ls, base: 0.3 }); } });
    kkPlace(world, 'wall_corner_a_gate', 28.0, -21.5, { scale: 2.6, rotY: 0.9, collide: 1.8 });
    const arena = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.2, 48), new THREE.MeshStandardMaterial({ color: 0x59425f, roughness: 0.9, emissive: 0x3a1c50, emissiveIntensity: 0.5 })); arena.rotation.x = -Math.PI / 2; arena.position.set(38, 0.07, -32); world.add(arena);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; const pole = kkPlace(world, 'post_skull', 38 + Math.cos(a) * 6.0, -32 + Math.sin(a) * 6.0, { scale: 2.4, collide: 0.3 }); }
    [[-38, -34], [-37, -31], [-39, -30]].forEach(p => placeStatic('hall', 'gravestone', p[0], p[1], { scale: 1.0, rotY: p[0] * 0.3 }));
    placeStatic('hall', 'skull', -30, -22.4, { scale: 1.2, rotY: 0.4 });
  } catch (e) {}
  try {
    // 연못: 나무 부두 + 랜턴
    const pier = new THREE.Group(); pier.position.set(-26.2, 0, 32);
    const plankM = new THREE.MeshStandardMaterial({ color: 0xa8763c, roughness: 0.9 });
    for (let i = 0; i < 9; i++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.52), plankM); pl.position.set(-i * 0.56, 0.22, 0); pl.castShadow = true; pl.receiveShadow = true; pier.add(pl); }
    for (let i = 0; i < 3; i++) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.7, 6), new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.9 })); post.position.set(-i * 2.2, 0.3, 0.72); pier.add(post); const lp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffb347, emissiveIntensity: 1.4 })); lp.position.set(-i * 2.2, 1.2, 0.72); pier.add(lp); }
    world.add(pier);
    // 던전 입구 횃불
    [[28.6, -18.2], [33.4, -20.8]].forEach(p => { kkPlace(world, 'torch_lit', p[0], p[1], { scale: 2.0, collide: 0.25 }); });
  } catch (e) {}
  try {
    // 4) 베스트 셰프 단상 (광장 6.4, 6.4)
    const pg = new THREE.Group(); pg.position.set(8.8, 0, 4.6);
    const stoneM = new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.88 });
    const st1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.22, 20), stoneM); st1.position.y = 0.11; st1.receiveShadow = true; pg.add(st1);
    const st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.82, 0.24, 18), stoneM); st2.position.y = 0.34; st2.castShadow = true; pg.add(st2);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.36, 12), new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.8, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.5 })); cup.position.y = 0.66; pg.add(cup);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(Math.cos(a) * 0.9, 0.7 + (i % 2) * 0.2, Math.sin(a) * 0.9); sp.scale.setScalar(0.28); pg.add(sp); }
    world.add(pg); CIRCLES.push({ x: 8.8, z: 4.6, r: 1.2 });
    const tex = v78TextTex('🏆 베스트 셰프 · 모험가 · 멋짐 0', '#FFE08A', '#2B1C10');
    if (tex) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })); sp.position.set(8.8, 2.5, 4.6); sp.scale.set(4.2, 1.05, 1); sp.renderOrder = 30; world.add(sp); window.__podiumLabel = sp; }
    // 5) 오늘의 주문 게시판 (4.4, 8.8)
    const bg = new THREE.Group(); bg.position.set(-6.2, 0, 9.2);
    const bpost = new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.9 });
    [[-0.6, 0], [0.6, 0]].forEach(p => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 0.12), bpost); q.position.set(p[0], 0.95, 0); q.castShadow = true; bg.add(q); });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.08), new THREE.MeshStandardMaterial({ color: 0xc9a068, roughness: 0.85 })); board.position.y = 1.7; board.castShadow = true; bg.add(board);
    world.add(bg); CIRCLES.push({ x: -6.2, z: 9.2, r: 0.7 });
    v78SignSprite('📜 오늘의 주문', -6.2, 2.9, 9.2, 2.8);
  } catch (e) {}
  try { updatePodiumLabel(); } catch (e) {}
}

/* ---------- 1탭 연못 낚시 (부두 근처) ---------- */
let _fishPromptEl = null, _bobber = null;
function updateFishingPrompt(dt, t){
  try {
    if (!_fishPromptEl) { _fishPromptEl = document.createElement('button'); _fishPromptEl.type = 'button'; _fishPromptEl.id = 'fishPrompt'; _fishPromptEl.className = 'fish-prompt glass'; _fishPromptEl.textContent = '🎣 탭해서 낚시!'; const h = $('#hud'); if (h) h.appendChild(_fishPromptEl); _fishPromptEl.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); if (fishGame.active) fishTap(); else castFish(); }); }
    const near = !inHouse && Math.hypot(player.pos.x - (-29.5), player.pos.z - 32) < 7.5 && GAME.started && player.state !== 'down';
    _fishPromptEl.classList.toggle('show', near && !fishGame.active);
    if (fishGame.active) {
      if (!_bobber) { _bobber = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff4a3d, emissive: 0x802020, emissiveIntensity: 0.5 })); scene.add(_bobber); }
      const px = -32.2, pz = 32;
      const _act = (fishGame.phase === 'hook' || fishGame.phase === 'rhythm');
      _bobber.visible = true; _bobber.position.set(px, POND_WATER_Y + 0.06 + (_act ? Math.abs(Math.sin(t * 22)) * 0.16 : Math.sin(t * 2.2) * 0.025), pz);
      if (_act && Math.random() < dt * 6) spawnRing(px, pz, { color: 0xd8f4ff, r0: 0.2, r1: 1.1, dur: 0.5, opacity: 0.8, y: POND_WATER_Y + 0.02 });
    } else if (_bobber) _bobber.visible = false;
  } catch (e) {}
}

/* ---------- v7.8 프레임 ---------- */
function v78Frame(dt, t){
  // VFX 업데이트
  for (let i = V78_SPRITES.length - 1; i >= 0; i--) { const s = V78_SPRITES[i]; s.life += dt; const k = clamp(s.life / s.dur, 0, 1); s.sp.material.opacity = (1 - k) * 0.95; const sc = s.s1 != null ? (s.s0 + (s.s1 - s.s0) * k) : s.s0 * (1 + k * 0.5); s.sp.scale.setScalar(sc); if (s.sp.userData && s.sp.userData.v78spin) s.sp.material.rotation = (s.sp.material.rotation || 0) + s.sp.userData.v78spin * dt; if (k >= 1) { scene.remove(s.sp); if (s.sp.material) s.sp.material.dispose(); V78_SPRITES.splice(i, 1); } }
  for (let i = V78_RINGS.length - 1; i >= 0; i--) { const r = V78_RINGS[i]; r.life += dt; const k = clamp(r.life / r.dur, 0, 1); const sc = r.r0 + (r.r1 - r.r0) * easeOutCubic(k); r.m.scale.set(sc, sc, sc); r.m.material.opacity = (1 - k) * 0.95; r.m.rotation.z += r.spin * dt; if (r.m.material.map) r.m.rotation.z = r.spin * r.life; if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); V78_RINGS.splice(i, 1); } }
  for (let i = V78_SPIRAL.length - 1; i >= 0; i--) { const p = V78_SPIRAL[i]; p.life += dt; const k = clamp(p.life / p.dur, 0, 1); p.a += p.om * dt; const rr = p.r * (1 + k * 0.9); p.sp.position.set(player.pos.x + Math.cos(p.a) * rr, p.y0 + p.vy * p.life + k * 1.2, player.pos.z + Math.sin(p.a) * rr); p.sp.material.opacity = (1 - k) * 0.95; p.sp.scale.setScalar(0.5 * (1 - k * 0.45)); p.sp.material.rotation = p.a; if (k >= 1) { scene.remove(p.sp); p.sp.material.dispose(); V78_SPIRAL.splice(i, 1); } }
  for (let i = V78_CONFETTI.length - 1; i >= 0; i--) { const c = V78_CONFETTI[i]; c.life += dt; c.vy -= 6.5 * dt; c.sp.position.x += c.vx * dt; c.sp.position.y += c.vy * dt; c.sp.position.z += c.vz * dt; c.sp.material.rotation += 4 * dt; c.sp.material.opacity = Math.max(0, 0.95 - c.life / c.dur); if (c.life >= c.dur) { scene.remove(c.sp); c.sp.material.dispose(); V78_CONFETTI.splice(i, 1); } }
  updateGoalPill();
  try { if (!v78Frame._mt || t - v78Frame._mt > 0.12) { v78Frame._mt = t; v79SyncModal(); v79UpdateRailBadges(); v79Frame(dt, t); } } catch (e) {}
  updateGuideFx(dt, t);
  updateGoldenChase(dt);
  updateV78Weather(dt, t);
  v78UpdateRescue(dt, t);
  updateFishingPrompt(dt, t);
  try { v80UpdateFishJump(dt); } catch (e) {}
  try { if (GAME.started && !inHouse) { if (!v78Frame._s || t - v78Frame._s > 0.5) { v78Frame._s = t; updateStyleScoreUI(false); updateDailyOrderUI(); updateComboProgress(); v78ApplySetBonuses(); } } } catch (e) {}
  try { if (player.state === 'move' && (player.speed > 4.2) && Math.random() < dt * 9) spawnPuff(player.pos.x - Math.sin(player.facing) * 0.4, 0.08, player.pos.z - Math.cos(player.facing) * 0.4, { count: 1, size: 0.3, color: 0xf6ead2, opacity: 0.32, dur: 0.38, vy: 0.3 }); } catch (e) {}
  try { if (nightAmount() > 0.5 && pet.group && pet.group.visible && Math.random() < dt * 0.12) popEmote(pet.group, 'zzz', { offY: 1.5, dur: 1.8 }); } catch (e) {}
}
function v79UpdateRailBadges(){
  try {
    const db = $('#dailyBadge'); if (db) db.classList.toggle('show', dailyOrderReady());
    const cb = $('#comboBadgeDot'); if (cb) { const nx = nextComboLock(); cb.classList.toggle('show', nx >= 0 && (GAME.level || 1) >= COMBO_UNLOCK_LEVEL[nx]); }
    const fb = $('#feastBadge'); const gauge = Math.round((GAME.feast && GAME.feast.gauge) || 0); if (fb) { fb.classList.toggle('show', gauge > 0); fb.textContent = gauge >= 100 ? '!' : gauge + '%'; }
    const ft = $('#feastTxt'), ff = $('#feastFill'); if (ft) ft.textContent = gauge >= 100 ? '만찬 준비 완료! 탭!' : gauge + '%';
    if (ff) ff.style.width = clamp(gauge, 0, 100) + '%';
    const wft = $('#wmFragTxt'); if (wft) wft.textContent = (GAME.mapFrags || []).filter(x => x).length + ' / 4' + (GAME.mapDug ? ' · 발굴 완료!' : '');
    try { v80UpdateBadges(); } catch (e) {}
  } catch (e) {}
}
function v78OnEnemyKilled(e){
  try { GAME.v78Kills = (GAME.v78Kills || 0) + 1; v78AddDailySkels(1); } catch (err) {}
}
function v78OnQuestKill(e){ v78OnEnemyKilled(e); }

/* ================================================================
   v7.9 — 그랜드 관문 · 주방 첫 요리 매트 · 모닥불 · 랭킹 단상 · 지도 조각 · 대연회
   ================================================================ */
const V79 = { gates: [], kitchenMat: null, kitchenGlow: null, campfire: null, fragSprites: [], digChest: null, digGlow: null, pedestals: [], feastBurst: null };

function v79ArchGate(x, z, ry, label, color){
  try {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry || 0;
    const stone = new THREE.MeshStandardMaterial({ color: 0x8d94a3, roughness: 0.86, metalness: 0.05 });
    const stone2 = new THREE.MeshStandardMaterial({ color: 0x6c7486, roughness: 0.9 });
    [-2.3, 2.3].forEach(px => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 1.0), stone2); base.position.set(px, 0.25, 0); base.castShadow = true; G.add(base);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.4, 0.72), stone); col.position.set(px, 2.7, 0); col.castShadow = true; G.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.95), stone2); cap.position.set(px, 5.0, 0); G.add(cap);
      CIRCLES.push({ x: x + Math.cos(ry || 0) * px, z: z - Math.sin(ry || 0) * px, r: 0.55 });
    });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.42, 8, 20, Math.PI), stone); arch.position.set(0, 5.1, 0); G.add(arch);
    const top = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 1.0), stone2); top.position.set(0, 7.05, 0); G.add(top);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: color || 0xffd45e, emissive: color || 0xffd45e, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4 })); crest.position.set(0, 7.9, 0); G.add(crest);
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.4), new THREE.MeshBasicMaterial({ color: color || 0x9fe6ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); portal.position.set(0, 2.6, 0); G.add(portal);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: color || 0xffe08a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 7.9, 0); halo.scale.setScalar(3.2); G.add(halo);
    [-3.0, 3.0].forEach(bx => {
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6), new THREE.MeshStandardMaterial({ color: 0xff5a4e, roughness: 0.8, side: THREE.DoubleSide })); flag.position.set(bx, 5.2, 0.1); G.add(flag);
      SWAY.push({ obj: flag, amp: 0.10, speed: 1.3, phase: bx });
    });
    world.add(G);
    // 관문 라벨은 간판이 아니라 별도 스프라이트(타이틀에서도 표시)
    const tex = v78TextTex(label, '#FFF6DC', '#1c2432');
    if (tex) { const lb = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })); lb.position.set(x, 9.0, z); lb.scale.set(4.4, 1.1, 1); lb.renderOrder = 29; world.add(lb); }
    V79.gates.push({ x, z, label, crest, portal, halo });
    return G;
  } catch (e) { return null; }
}

function buildV79World(){
  try {
    // ① 그랜드 관문 · 빠른이동 랜드마크 (각 지역 입구)
    v79ArchGate(-19.5, -17.4, -0.72, '속삭임 숲', 0x7fe08a);
    v79ArchGate(19.6, -18.0, 0.74, '해골 군주 언덕', 0xc8a8ff);
    v79ArchGate(-18.8, 15.8, -2.42, '달빛 연못', 0x7fe6ff);
    v79ArchGate(0.0, 25.6, 0.0, '햇살 들판', 0xffd45e);
    v79ArchGate(28.4, -21.8, 0.89, '고대 던전', 0xff9a6a);
    v79ArchGate(-17.2, 3.6, -0.5, '보물 쿡 주방', 0xffc46b);
  } catch (e) {}
  try {
    // 2) 보물 쿡 주방 문 앞 — 빛나는 황금 발판 링 (첫 요리 전까지 강조)
    const g = new THREE.Group(); g.position.set(-21.3, 0.085, 0.5);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.42, 44), new THREE.MeshBasicMaterial({ color: 0xFFD45E, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.05, 36), new THREE.MeshBasicMaterial({ color: 0xffe29a, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.004; g.add(disc);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(0, 0.7, 0); gl.scale.setScalar(3.4); g.add(gl);
    world.add(g); V79.kitchenMat = g; V79.kitchenGlow = gl;
  } catch (e) {}
  try {
    // 3) 광장 모닥불 (밤에 펫들이 곁에서 졸음)
    const fg = new THREE.Group(); fg.position.set(-7.8, 0, 7.6);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x7a808c, roughness: 0.9 })); st.position.set(Math.cos(a) * 0.48, 0.1, Math.sin(a) * 0.48); fg.add(st); }
    [-0.25, 0.25].forEach((dx, i) => { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 7), new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.9 })); log.rotation.z = Math.PI / 2; log.rotation.y = i * 0.9; log.position.y = 0.12; fg.add(log); });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 8), new THREE.MeshBasicMaterial({ color: 0xffa63a, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })); flame.position.y = 0.55; fg.add(flame);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffb060, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = 0.55; halo.scale.setScalar(2.4); fg.add(halo);
    const L = new THREE.PointLight(0xffa040, 1.4, 9, 2); L.position.set(0, 0.9, 0); fg.add(L);
    world.add(fg); CIRCLES.push({ x: -7.8, z: 7.6, r: 0.55 });
    V79.campfire = { group: fg, flame, halo, light: L };
  } catch (e) {}
  try {
    // 4) 마을 랭킹 단상 3개 (멋짐 1위 · 요리왕 1위 · 최대 콤보 1위) — 낮은 슬레이트 페데스탈
    const names = ['멋짐 1위', '요리왕 1위', '최대 콤보 1위'];
    const cols = [0xffd45e, 0xff9a5a, 0x7fe6ff];
    for (let i = 0; i < 3; i++) {
      const px = 5.6 + i * 2.2, pz = 9.6 - i * 1.15;
      const pg = new THREE.Group(); pg.position.set(px, 0, pz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.86, 0.34, 18), new THREE.MeshStandardMaterial({ color: 0x2b3444, roughness: 0.8, metalness: 0.15 })); base.position.y = 0.17; base.receiveShadow = true; pg.add(base);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 6, 28), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.36; pg.add(ring);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x3b4658, roughness: 0.7 })); cap.position.y = 0.4; pg.add(cap);
      world.add(pg); CIRCLES.push({ x: px, z: pz, r: 0.8 });
      const sp = v78TextTex('👑 ' + names[i] + ' · -', '#FFE08A', '#1c2432');
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: sp, transparent: true, depthWrite: false, depthTest: false })); label.position.set(px, 1.55, pz); label.scale.set(3.4, 0.85, 1); label.renderOrder = 28; world.add(label);
      V79.pedestals.push({ name: names[i], color: cols[i], label, x: px, z: pz, ring });
    }
    v79UpdatePedestals();
  } catch (e) {}
  try {
    v79BuildFragments();
    v79BuildDigChest();
  } catch (e) {}
  // v7.9: 모든 월드 오브젝트(나무·묘비·바위·기둥·울타리·건물·천막·수레)를 카메라 가림 페이드 대상으로 등록
  try { v79RegisterAllFadeables(); } catch (e) {}
}

const V79_FRAG_POS = [[-41.5, -34.5], [41.5, -30.5], [-27.8, 30.2], null]; // 4번째는 던전 안
function v79BuildFragments(){
  for (let i = 0; i < 3; i++) {
    if (GAME.mapFrags && GAME.mapFrags[i]) continue;
    const p = V79_FRAG_POS[i];
    const g = new THREE.Group(); g.position.set(p[0], 1.05, p[1]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffb040, emissiveIntensity: 0.7, roughness: 0.6, side: THREE.DoubleSide })); m.rotation.y = 0.4; g.add(m);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(1.7); g.add(gl);
    world.add(g); V79.fragSprites.push({ i, group: g, mesh: m, glow: gl });
  }
}
function v79BuildDigChest(){
  try {
    const g = new THREE.Group(); g.position.set(5.2, 0, 41.5);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a5a36, roughness: 0.95 })); mound.scale.set(1.2, 0.5, 1.2); g.add(mound);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: 0xd8a43a, roughness: 0.4, metalness: 0.5, emissive: 0x6a4a00, emissiveIntensity: 0.5 })); chest.position.y = 0.42; g.add(chest);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd45e, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.7; gl.scale.setScalar(3.0); g.add(gl);
    g.visible = false; world.add(g); V79.digChest = g; V79.digGlow = gl;
  } catch (e) {}
}

function v79RegisterAllFadeables(){
  try {
    const skipRe = /^(InstancedMesh)$/;
    const have = new Set(FADEABLES.map(f => f.obj));
    world.children.forEach(ch => {
      if (!ch || have.has(ch)) return;
      if (ch.userData && (ch.userData.v79sign || ch.userData.noFade)) return;
      if (ch.isSprite || ch.isLight) return;
      if (ch.isInstancedMesh) return;
      const isGroundLike = (o) => { const t = o.geometry && o.geometry.type; return t === 'CircleGeometry' || t === 'RingGeometry' || t === 'PlaneGeometry'; };
      if (ch.isMesh && isGroundLike(ch)) return;
      // 지면·데칼·작은 장식(꽃·풀) 제외: 그룹 내 메시가 전부 지면류면 스킵
      let meshCount = 0, groundCount = 0; ch.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { meshCount++; if (isGroundLike(o) && o.geometry.parameters && (o.geometry.parameters.width >= 6 || (o.geometry.parameters.radius || 0) >= 6)) groundCount++; } });
      if (!meshCount || groundCount === meshCount) return;
      // 크기 추정
      let r = 1.5;
      try { const bb = new THREE.Box3().setFromObject(ch); const sz = bb.getSize(new THREE.Vector3()); const mx = Math.max(sz.x, sz.z); if (mx < 0.9) return; r = clamp(mx * 0.42, 1.1, 2.8); } catch (e) {}
      registerFadeable(ch, r);
    });
  } catch (e) {}
}

function v79UpdatePedestals(){
  try {
    const me = GAME.name || heroDisplayName() || '용사';
    const ranks = [ { nm: me, v: GAME.bestStyle || styleScore() }, { nm: me, v: (GAME.dishes || 0) + '접시' }, { nm: me, v: (GAME.maxCombo || 0) + '연격' } ];
    // 온라인: 방 안의 최고 기록을 표시
    try { const rm = Net && Net.remotes ? Net.remotes : {}; Object.keys(rm).forEach(k => { const d = rm[k] && rm[k].data; if (!d) return; if ((d.styleScore || 0) > (rankV(ranks[0]))) ranks[0] = { nm: d.name || '손님', v: d.styleScore }; if ((d.dishes || 0) > (rankV(ranks[1]))) ranks[1] = { nm: d.name || '손님', v: d.dishes + '접시' }; if ((d.maxCombo || 0) > (rankV(ranks[2]))) ranks[2] = { nm: d.name || '손님', v: d.maxCombo + '연격' }; }); } catch (e) {}
    function rankV(o){ return parseInt(o.v, 10) || 0; }
    V79.pedestals.forEach((pd, i) => {
      const txt = '👑 ' + pd.name + ' · ' + ranks[i].nm + ' ' + ranks[i].v;
      if (pd._txt === txt) return; pd._txt = txt;
      try { if (pd.label.material.map) pd.label.material.map.dispose(); pd.label.material.map = v78TextTex(txt, '#FFE08A', '#1c2432'); pd.label.material.needsUpdate = true; } catch (e) {}
    });
  } catch (e) {}
}

/* ---------- v7.9 대연회 · 지도 조각 · 발굴 · 빠른 감정표현 · 요리 공개 · NPC 루틴 · 프레임 ---------- */
function v79Today(){ return new Date().toISOString().slice(0, 10); }
function v79EnsureFeast(){ if (!GAME.feast) GAME.feast = { gauge: 0, bursts: 0, day: '' }; const td = v79Today(); if (GAME.feast.day !== td) { GAME.feast.day = td; GAME.feast.gauge = 0; GAME.feast.bursts = 0; } return GAME.feast; }
function v79AddFeast(n){
  try {
    const f = v79EnsureFeast(); if (f.gauge >= 100) return f.gauge;
    f.gauge = clamp(f.gauge + n, 0, 100);
    toast('🎉 오늘의 대연회 진행 ' + Math.round(f.gauge) + '%', { pri: 1, cls: 'queue-a' });
    try { if (Net && Net.rawSend) Net.rawSend({ t: 'feast', g: f.gauge }); } catch (e) {}
    if (f.gauge >= 100) { banner('🎉 오늘의 대연회 준비 완료! 좌상단 🍽 대연회를 열어 만찬을 시작!', 'shiny'); try { Sfx.victory && Sfx.victory(); } catch (e) {} }
    v79UpdateRailBadges(); saveGame(); return f.gauge;
  } catch (e) { return 0; }
}
function v79FeastStart(){
  const f = v79EnsureFeast(); if (f.gauge < 100) { toast('🎉 대연회 게이지 ' + Math.round(f.gauge) + '% — 요리를 완성하면 차올라요!', { pri: 1 }); return false; }
  f.gauge = 0; f.bursts = (f.bursts || 0) + 1;
  const gx = 6.0, gz = 27.5;
  banner('✨ 대연회 황금 해골 군주 등장!! 처치하면 황금 보물상자!', 'shiny'); cutFlashLike();
  try { Sfx.roar && Sfx.roar(); Sfx.announce && Sfx.announce('annFlawless', { vol: 0.9 }); } catch (e) {}
  spawnRing(gx, gz, { color: 0xffe08a, r0: 0.5, r1: 9.5, dur: 0.9, opacity: 0.95 }); spawnRing(gx, gz, { color: 0xffffff, r0: 0.3, r1: 5.0, dur: 0.7, opacity: 0.9 }); confettiBurst(gx, gz);
  setTimeout(() => {
    try {
      const e = spawnEnemy('orc', gx, gz, { level: Math.max(2, Math.min(8, GAME.level || 1)) });
      if (e) { e.feastBoss = true; e.shiny = true; e.hp = Math.round(e.maxHp * 0.42); e.maxHp = Math.round(e.maxHp * 0.42); e.giant = false; e.updateBar(); e.say('대연회 황금 만찬이다!!', 2.4); }
      spawnLootDrop(gx + 1.4, gz + 0.8, 'legend', makeLootPayload('legend')); spawnLootDrop(gx - 1.4, gz + 0.8, 'mythic', makeLootPayload('mythic'));
      spawnRing(gx, gz, { color: 0xffd45e, r0: 0.4, r1: 4.2, dur: 0.7, opacity: 0.9 });
    } catch (e) {}
  }, 420);
  v79UpdateRailBadges(); saveGame(); return true;
}
function v79FeastClaim(){ if (v79EnsureFeast().gauge >= 100) v79FeastStart(); else toast('🎉 대연회 게이지 ' + Math.round(v79EnsureFeast().gauge) + '% — 요리·대결로 차올려요!', { pri: 1 }); }
function v79QuickEmote(em){
  try {
    showPlayerBubble(em, 1.9); popEmote(heroRoot, 'sparkle', { offY: 2.35, dur: 1.2 }); Sfx.click();
    spawnRing(player.pos.x, player.pos.z, { color: 0xffe08a, r0: 0.3, r1: 1.6, dur: 0.45, opacity: 0.85 });
    if (Net && Net.sendEmote) Net.sendEmote(em);
  } catch (e) {}
}
function v79CollectFrag(i){
  if (!GAME.mapFrags) GAME.mapFrags = [0, 0, 0, 0];
  if (GAME.mapFrags[i]) return false;
  GAME.mapFrags[i] = 1;
  const fr = V79.fragSprites.find(f => f.i === i); if (fr) fr.group.visible = false;
  if (i === 3 && V79.dungeonFrag) V79.dungeonFrag.visible = false;
  const n = GAME.mapFrags.filter(x => x).length;
  banner('🗺️ 보물 지도 조각 ' + n + '/4 획득!', 'shiny'); spawnBurst(player.pos.x, 1.2, player.pos.z, 0xffd45e, { count: 22, speed: 3.6, up: 2.4 });
  try { Sfx.gem(); Sfx.announce('annReady', { vol: 0.7 }); } catch (e) {}
  if (n >= 4) { if (V79.digChest) V79.digChest.visible = true; banner('✨ 지도 조각 완성! 햇살 들판 남쪽(남쪽 길 끝)에 황금 보물이 묻혀 있어요!', 'shiny'); }
  updateHUD(); saveGame(); return true;
}
function v79DigTreasure(){
  if (GAME.mapDug) return false;
  const n = (GAME.mapFrags || []).filter(x => x).length;
  if (n < 4) { toast('🗺️ 보물 지도 조각이 부족해요 (' + n + '/4)'); return false; }
  GAME.mapDug = true; if (V79.digChest) V79.digChest.visible = false;
  GAME.coins += 800; GAME.stones += 3; GAME.orbs += 2; addExp(60); addUlt(20);
  try { GAME.crops.goldenPumpkin = (GAME.crops.goldenPumpkin || 0) + 2; } catch (e) {}
  confettiBurst(player.pos.x, player.pos.z); spawnBeam(player.pos.x, player.pos.z, 0xffe08a, { dur: 1.6, r: 0.45 });
  banner('💰 보물 발굴 성공! +800🪙 +강화석 3 +구슬 2 +황금 호박 2 — 칭호 「보물 사냥꾼」!', 'shiny');
  try { Sfx.gem(); Sfx.capturePop(); Sfx.victory(); } catch (e) {}
  updateHUD(); saveGame(); return true;
}
function v79CookReveal(dish, C, fever){
  try {
    const h = $('#hud'); if (!h) return;
    const el = document.createElement('div'); el.className = 'cook-reveal';
    el.innerHTML = '<b>' + (fever ? '🔥 ' : '') + dish + (fever ? ' 완성!!' : ' 완성!') + '</b><span>PERFECT ' + (C.perfect || 0) + ' · GOOD ' + (C.good || 0) + (C.fever ? ' · 쿠킹 피버!' : '') + '</span>';
    h.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 2000);
  } catch (e) {}
}
function v79NpcRoutines(dt, t){
  try {
    const night = nightAmount() > 0.5;
    npcs.forEach(n => {
      if (!n.active || inHouse) return;
      if (n.id === 'smith') {
        n._ham = (n._ham == null ? 2.0 : n._ham) - dt;
        if (!night && n._ham <= 0) {
          n._ham = 2.4 + Math.random() * 1.4; n.waveT = Math.max(n.waveT, 0.7);
          const ax = n.x - 1.0, az = n.z + 0.4;
          spawnBurst(ax, 1.0, az, 0xffd45e, { count: 9, speed: 2.4, up: 1.9, dur: 0.4, size: 0.16 }); spawnBurst(ax, 1.0, az, 0xffffff, { count: 4, speed: 1.6, up: 1.4, dur: 0.3, size: 0.12 });
          spawnRing(ax, az, { color: 0xffd45e, r0: 0.15, r1: 0.8, dur: 0.35, opacity: 0.7, y: 0.9 });
        }
      } else if (n.id === 'merchant') {
        if (!night) { n._mw = (n._mw == null ? 3.5 : n._mw) - dt; if (n._mw <= 0) { n._mw = 4.5 + Math.random() * 3; if (n.waveT <= 0) n.waveT = 0.9; spawnRing(n.x, n.z, { color: 0xffe08a, r0: 0.2, r1: 1.0, dur: 0.6, opacity: 0.5 }); } }
      } else if (n.id === 'philosopher') {
        if (!night) {
          n.group.position.y = 0.22 + Math.sin(t * 1.7 + n.ph) * 0.12;
          n._pr = (n._pr == null ? 1.2 : n._pr) - dt;
          if (n._pr <= 0) { n._pr = 1.6 + Math.random() * 1.6; spawnPuff(n.x + Math.cos(t + n.ph) * 0.6, 1.3 + Math.sin(t * 2) * 0.2, n.z + Math.sin(t + n.ph) * 0.6, { count: 1, size: 0.3, color: 0xc8a8ff, opacity: 0.6, dur: 0.7, grow: 2.0, vy: 0.7 }); }
        }
      }
    });
    lanternGlows.forEach(g => { g.sp.material.color.setHex(night ? 0xffa64d : 0xffc46b); });
  } catch (e) {}
}
function v79Frame(dt, t){
  try {
    const km = V79.kitchenMat; const first = (GAME.dishes || 0) < 1;
    if (km) { km.visible = first && !inHouse && !!GAME.started; if (first) { const sc = 1 + Math.sin(t * 2.6) * 0.08; km.scale.set(sc, 1, sc); if (V79.kitchenGlow) V79.kitchenGlow.material.opacity = 0.45 + 0.25 * Math.sin(t * 3.1); } }
  } catch (e) {}
  try { const cf = V79.campfire; if (cf) { const k = nightAmount(); cf.light.intensity = 0.6 + k * 2.0 + Math.sin(t * 11) * 0.25; cf.flame.material.opacity = 0.7 + 0.2 * Math.sin(t * 13); cf.flame.scale.y = 0.9 + 0.18 * Math.sin(t * 9.3); cf.halo.material.opacity = 0.35 + (0.25 + k * 0.3) * (0.85 + 0.15 * Math.sin(t * 7)); } } catch (e) {}
  try { for (let i = 0; i < V79.gates.length; i++) { const g = V79.gates[i]; g.crest.rotation.y = t * 0.9 + i; g.crest.position.y = 7.9 + Math.sin(t * 1.6 + i) * 0.16; g.halo.material.opacity = 0.38 + 0.16 * Math.sin(t * 2.2 + i); g.portal.material.opacity = 0.12 + 0.06 * Math.sin(t * 1.7 + i); } } catch (e) {}
  try { for (let i = 0; i < V79.fragSprites.length; i++) { const f = V79.fragSprites[i]; if (!f.group.visible) continue; f.group.position.y = 1.05 + Math.sin(t * 2.2 + i) * 0.14; f.mesh.rotation.y = t * 1.4 + i; f.glow.material.opacity = 0.5 + 0.3 * Math.sin(t * 3.5 + i); } const dc = V79.digChest; if (dc && dc.visible) { V79.digGlow.material.opacity = 0.55 + 0.3 * Math.sin(t * 3.2); dc.rotation.y = Math.sin(t * 0.8) * 0.1; } if (V79.dungeonFrag && V79.dungeonFrag.visible) { V79.dungeonFrag.position.y = 1.15 + Math.sin(t * 2.2) * 0.14; V79.dungeonFrag.rotation.y = t * 0.9; } } catch (e) {}
  try { if (!v79Frame._pd || t - v79Frame._pd > 4) { v79Frame._pd = t; v79UpdatePedestals(); } } catch (e) {}
  try { pets.forEach(p => { if (p.aura && p.aura.sp) p.aura.sp.material.opacity = (0.3 + 0.12 * Math.sin(t * 3 + p.id)) + Math.min(0.4, (p.evo || 0) * 0.1); }); } catch (e) {}
  try { const hv = $('#hitVignette'); if (hv) hv.classList.toggle('lowhp', GAME.started && player.state !== 'down' && player.hp < player.maxHp * 0.3 && !inHouse); } catch (e) {}
  v79NpcRoutines(dt, t);
  try { if (nightAmount() > 0.5 && pets.length && !inHouse && Math.random() < dt * 0.14) { const p = pets[Math.floor(Math.random() * pets.length)]; if (p && !p.assist) popEmote(p.group, 'zzz', { offY: 1.6, dur: 2.0 }); } } catch (e) {}
}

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
      house: { inHouse, kind: interiorKind, hotspots: (ROOM_HOTSPOTS[interiorKind] || HOUSE_HOTSPOTS).map(h => ({ id: h.id, x: h.x, z: h.z, label: h.label })) },
      minigame: { active: MG.active, kind: MG.kind, t: +MG.t.toFixed(1), dur: MG.dur, score: MG.score, ringIdx: MG.ringIdx },
      defense: { active: defense.active, wave: defense.wave, lanternHp: defense.lanternHp, boss: !!defense.boss, alive: defense.list ? defense.list.filter(e => e.state !== 'dead' && e.state !== 'captured').length : 0 },
      thief: { active: thief.active, state: thief.state },
      npcs: npcs.map(n => ({ id: n.id, name: n.name, active: n.active, x: n.x, z: n.z })),
      mp: { status: Net.status, room: Net.room, isHost: Net.isHost, remotes: Object.keys(Net.remotes).length },
      ctx: ctxTarget ? { type: ctxTarget.type, label: ctxTarget.label } : null, paused: simPaused, shadowAuto: renderer.shadowMap.autoUpdate,
      mood: Sfx.getMood(),
      version: '8.0.0', name: GAME.name || '',
      v74: { saveKey: SAVE_KEY, cutsceneVer: (GAME.story && GAME.story.cutsceneVer) || 0, interiorKind, forgeBonus: GAME.forgeBonus || 0, chestOpen: dungeonChestOpen, roomGroups: Object.keys(roomGroups) },
      v76: { brand: 'TREASURE COOK!', dishes: GAME.dishes || 0, petsOwned: (GAME.captured || []).length, cubePets: (GAME.captured || []).map(c => ({ key: c.key, rarity: c.rarity, name: c.name })), cook: MG.active && MG.kind === 'cook' ? { stage: MG.cook.stage, key: MG.cook.key, idx: MG.cook.idx, total: MG.cook.total, perfect: MG.cook.perfect, good: MG.cook.good } : null, bg: scene.background ? '#' + scene.background.getHexString() : null, skyVisible: sky.visible },
      v7: { mode: GAME.mode || 'story', gfx: GAME.gfx || 'mid', style: GAME.gear.style || 'A', title: currentTitle(), haptics: GAME.haptics !== false, creatorDone: !!GAME.creatorDone, inPond: !!player.inPond, combatMode: lastCombatMode, histGuard, female: heroRig === 'f', heroFile: heroRig === 'f' ? ((HEROES[player.heroKey] || {}).fFile || '') : ((HEROES[player.heroKey] || {}).file || ''), cutsceneSeen: !!(GAME.story && GAME.story.cutsceneSeen), cutsceneActive: !!cutscene.active, skillIdx: (CLASS_SKILLS[player.heroKey] || CLASS_SKILLS.knight).map(s => s.id), skillCd: (GAME.skillCd || [0,0,0,0]).map(v => +(+v).toFixed(2)), eggCarry: { active: !!eggCarry.active, chaser: eggCarry.chaser ? eggCarry.chaser.key : null, boostT: +eggCarry.boostT.toFixed(2), banked: (GAME.eggRun || {}).banked || 0 }, skillsUnlocked: [1,3,6,10].map(lv => GAME.level >= lv), buffs: { shieldT: +(player.shieldT || 0).toFixed(2), roarT: +(player.roarT || 0).toFixed(2), berserkT: +(player.berserkT || 0).toFixed(2), stealthT: +(player.stealthT || 0).toFixed(2) }, nests: EGG_NESTS.map(n => ({ id: n.id, egg: !!n.egg })), chatOpen: ChatUI.isOpen(), audio: Sfx.status() },
      season: { id: seasonId, name: (V6S && V6S.get(seasonId) || {}).name || '' },
      story: { chapter: GAME.story.chapter, fragments: GAME.story.fragments, flags: GAME.story.flags, prog: GAME.story.prog },
      party: (GAME.party || []).slice(),
      pets: pets.map(p => ({ id: p.id, key: p.key, name: p.ent.name, giant: p.giant, bond: Math.round(p.bond), betrayed: p.betrayed, x: +p.pos.x.toFixed(2), z: +p.pos.y.toFixed(2) })),
      ult: { gauge: Math.round(GAME.ultGauge || 0), ready: (GAME.ultGauge || 0) >= 100 },
      farm: GAME.farm.map(f => ({ crop: f.crop, grow: +f.grow.toFixed(1), watered: f.watered, ready: !!(f.crop && f.grow >= (V6L.CROP_BY[f.crop] || { grow: 1 }).grow) })),
      houseTier: (GAME.house && GAME.house.tier) || 0,
      admin: { active: !!(GAME.admin && GAME.admin.active), invincible: !!(GAME.admin && GAME.admin.invincible), fly: !!(GAME.admin && GAME.admin.fly) },
      photo: !!GAME.photo, creatorOpen, riding: !!ridingPet,
      adminLook: { head: currentHeadId(), aura: !!heroAuraMesh },
      fish: { active: fishGame.active, phase: fishGame.phase, perfect: fishGame.perfect || 0, good: fishGame.good || 0, miss: fishGame.miss || 0 },
      eggs: (GAME.eggs || []).length, lootDrops: lootDrops.length,
      upgrade: GAME.upgrades.weapon || 0, scrolls: GAME.scrolls, equipped: GAME.equipped,
      look: { armor: GAME.gear.armor, weapon: GAME.gear.weapon, shield: GAME.gear.shield, head: GAME.gear.head, cape: GAME.gear.cape, extra: GAME.gear.extra, aura: GAME.gear.aura, style: GAME.gear.style, scale: GAME.gear.scale },
      boss: (() => { const b = getEnemyList().find(e => e.boss && e.state !== 'dead' && e.state !== 'captured' && !e.mirror && Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.z) < 42); return b ? { key: b.key, name: (b.mon && b.mon.name) || b.name, hp: b.hp, maxHp: b.maxHp, state: b.state, level: b.level, phase2: !!b.phase2 } : null; })()
    };
  },
  api: {
    start(){ startGame(); }, pause(){ simPaused = true; }, resume(){ simPaused = false; },
    teleport(x, z, facing){ player.pos.set(x, 0, z); if (facing != null) player.facing = facing; player.state = 'idle'; player.knock.set(0, 0, 0); cam.target.set(x, cam.ty, z); },
    enterRoom(k){ enterRoom(k); return true; }, exitRoom(){ if (inHouse) exitHouse(); return true; },
    roomInfo(){ return { kind: interiorKind, inRoom: inHouse, hotspots: (ROOM_HOTSPOTS[interiorKind] || []).map(h => ({ id: h.id, label: h.label, x: h.x, z: h.z, dist: +Math.hypot(h.x - player.pos.x, h.z - player.pos.z).toFixed(2) })), player: { x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2) } }; },
    ctxInfo(){ return ctxTarget ? { type: ctxTarget.type, id: ctxTarget.id || (ctxTarget.ref && ctxTarget.ref.kind) || '', label: ctxTarget.label } : null; },
    ctxDo(){ ctxAction(); return ctxTarget ? ctxTarget.type : null; },
    npcInfo(){ return npcs.map(n => ({ id: n.id, x: +n.x.toFixed(2), z: +n.z.toFixed(2) })); },
    doors(){ return ROOM_DOORS.map(d => ({ kind: d.kind, x: d.x, z: d.z, label: d.label })); },
    rhythmTap(){ return rhythmTap(); },
    setSwordRot(x, y, z){ SWORD_ROT.x = x; SWORD_ROT.y = y; SWORD_ROT.z = z; applyHeroLook(); return SWORD_ROT; },
    cookStart(){ if (!(inHouse && interiorKind === 'tavern')) enterRoom('tavern'); setTimeout(() => startMinigame('cook'), 380); return true; },
    cookTap(){ return rhythmTap(); },
    cookInfo(){ const C = MG.cook || {}; const out = { active: !!(MG.active && MG.kind === 'cook'), stage: C.stage == null ? -1 : C.stage, key: C.key || '', idx: C.idx || 0, total: C.total || 0, swing: +(C.swing || 0).toFixed(2), perfect: C.perfect || 0, good: C.good || 0, miss: C.miss || 0, flipT: C.flipT == null ? -1 : +C.flipT.toFixed(2), dish: C.dish || '', dishes: GAME.dishes || 0, tavern: !!tavernRefs, hotspots: (ROOM_HOTSPOTS.tavern || []).map(h => h.id) }; try { out.models = tavernRefs ? { carrotRaw: !!(tavernRefs.carrotRaw && tavernRefs.carrotRaw.visible), carrotChopped: !!(tavernRefs.carrotChopped && tavernRefs.carrotChopped.visible), pattyRaw: !!(tavernRefs.pattyRaw && tavernRefs.pattyRaw.visible), pattyCooked: !!(tavernRefs.pattyCooked && tavernRefs.pattyCooked.visible), dish: !!(tavernRefs.dish && tavernRefs.dish.visible) } : null; } catch (e) {} return out; },
    cubePetInfo(){ return { total: Object.keys(CUBE_PETS).length, rarity: Object.fromEntries(RARITY_ORDER.map(k => [k, PET_RARITY[k].scale])), party: pets.map(p => ({ key: p.key, name: p.ent.name, rarity: p.rarity, rscale: (PET_RARITY[p.rarity] || {}).scale || 1, scale: p.model ? +(p.model.scale.x.toFixed(3)) : 0, height: +(p.height || 0).toFixed(2), hasCrown: !!(p.group && p.group.children.some(c => c.name === 'cube_crown')), ring: !!(p.group && p.group.children.some(c => c.isMesh && c.geometry && c.geometry.type === 'RingGeometry')), orbit: (p.orbit || []).length, mythic: !!p.mythic })), owned: (GAME.captured || []).map(c => ({ key: c.key, rarity: c.rarity, name: c.name, giant: !!c.giant })), catalog: Object.keys(CUBE_PETS).map(k => ({ key: k, rarity: CUBE_PETS[k].rarity, elem: CUBE_PETS[k].elem, role: CUBE_PETS[k].role })) }; },
    grantCubePet(key){ const e = grantCubePet(key || undefined); return e ? { id: e.id, key: e.key, rarity: e.rarity, name: e.name } : null; },
    rollCubePet(opts){ return rollCubePet(opts || {}); },
    roomAudit(){ const res = {}; ['shop', 'forge', 'dungeon', 'tavern'].forEach(k => { const g = roomGroups[k]; if (!g) { res[k] = { ok: false }; return; } g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); res[k] = { minY: +b.min.y.toFixed(2), maxY: +b.max.y.toFixed(2), hotspots: (ROOM_HOTSPOTS[k] || []).length, children: g.children.length }; }); return res; },
    sceneBg(){ return { bg: scene.background ? '#' + scene.background.getHexString() : null, fog: scene.fog ? '#' + scene.fog.color.getHexString() : null, skyVisible: sky.visible, cloudsVisible: cloudSprites.filter(c => c.visible).length }; },
    enemyArchetypes(){ const out = {}; Object.keys(MON).forEach(k => { const m = MON[k]; out[k] = { name: m.name, skel: m.skel, gear: m.gear || null, h: +(m.h * (m.sizeMul || 1)).toFixed(2), sizeMul: m.sizeMul || 1, tint: m.tint || null, aura: m.aura || null, boss: !!m.boss }; }); const live = enemies.filter(e => !e.mirror && e.state !== 'dead').slice(0, 8).map(e => ({ key: e.key, skel: e.mon.skel, height: e.height, scale: +e.scale.toFixed(3), gearKids: (() => { let n = 0; try { ['handslotr', 'handslotl'].forEach(s => { const o = e.model.getObjectByName(s); if (o) n += o.children.length; }); } catch (er) {} return n; })(), aura: !!e.auraGlow })); return { count: Object.keys(out).length, archetypes: out, live }; },
    rhythmInfo(){ return MG.active && MG.kind === 'rhythm' ? { idx: MG.rhythm.idx, total: MG.rhythm.total, swing: +MG.rhythm.swing.toFixed(2), perfect: MG.rhythm.perfect, good: MG.rhythm.good, miss: MG.rhythm.miss, forgeBonus: GAME.forgeBonus || 0 } : { active: false, forgeBonus: GAME.forgeBonus || 0 }; },
    perfectDodge(){ return triggerPerfectDodge({ x: player.pos.x + Math.sin(player.facing), y: player.pos.z + Math.cos(player.facing) }); },
    combatV74(){ return { perfectT: +(player.perfectT || 0).toFixed(2), perfectCount: player.perfectCount || 0, critWindow: +(player.critWindow || 0).toFixed(2), slowMo: +slowMoT.toFixed(2), hitstop: +hitstop.toFixed(2), afterimages: FX.after.length, rollQueued: !!player.rollQueued, jumpQueued: !!player.jumpQueued, state: player.state, stateT: +player.stateT.toFixed(2), attackIdx: player.attackIdx, attackHit: !!player.attackHit, eggParries: (eggCarry.parries || 0) }; },
    groundAudit(){ const out = []; let worst = 0; const _b = new THREE.Box3(); const _tb = new THREE.Box3(); GROUND_AUDIT.forEach(e => { try { e.g.updateMatrixWorld(true); _b.makeEmpty(); e.g.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _b.union(_tb); } }); if (_b.isEmpty()) return; const y = +_b.min.y.toFixed(3); out.push({ name: e.name, minY: y, maxY: +_b.max.y.toFixed(2) }); if (Math.abs(y) > worst) worst = Math.abs(y); } catch (er) {} }); return { count: out.length, worst: +worst.toFixed(3), items: out }; },
    creatorStage(){ const W = window.innerWidth, H = window.innerHeight; const land = W > H; const v = new THREE.Vector3(); if (heroModel) { heroRoot.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(heroRoot); const c = b.getCenter(new THREE.Vector3()); v.copy(c).project(camera); const top = new THREE.Vector3(c.x, b.max.y, c.z).project(camera); const bot = new THREE.Vector3(c.x, b.min.y, c.z).project(camera); let bladeDir = null; try { if (swordHolder) { swordHolder.updateWorldMatrix(true, false); bladeDir = new THREE.Vector3(0, 1, 0).transformDirection(swordHolder.matrixWorld).toArray().map(x => +x.toFixed(2)); } } catch (e) {} return { open: creatorOpen, land, yaw: +creatorYaw.toFixed(2), cx: +((v.x * 0.5 + 0.5) * W).toFixed(1), cy: +((-v.y * 0.5 + 0.5) * H).toFixed(1), topY: +((-top.y * 0.5 + 0.5) * H).toFixed(1), botY: +((-bot.y * 0.5 + 0.5) * H).toFixed(1), stageCx: land ? 0.25 * W : 0.5 * W, stageCy: land ? 0.5 * H : 0.275 * H, fov: camera.fov, heroH: +(b.max.y - b.min.y).toFixed(2), hairVis: heroMats.filter(m => /^hair$/i.test(m.name || '')).map(m => !!m.visible), bladeDir, cheerT: +creatorCheerT.toFixed(2), heroKey: player.heroKey }; } return { open: creatorOpen }; },
    setCreatorYaw(y){ creatorYaw = +y || 0; creatorAutoYaw = false; return creatorYaw; },
    titleInfo(){ const p = (o) => { const v = new THREE.Vector3(); o.getWorldPosition(v); const w = v.clone().project(camera); return { x: +((w.x * 0.5 + 0.5) * window.innerWidth).toFixed(0), y: +((-w.y * 0.5 + 0.5) * window.innerHeight).toFixed(0), inFrame: Math.abs(w.x) < 1 && Math.abs(w.y) < 1 && w.z < 1 }; }; const out = { hero: p(heroRoot) }; out.pets = titlePets.filter(t => t && t.group).map(t => Object.assign({ key: t.def ? t.def.ko : '' }, p(t.group))); out.skeletons = titleSkeletons.filter(t => t && t.group).map(t => p(t.group)); out.wordmark = (document.querySelector('.title-wordmark') || {}).textContent || ''; out.wordmarkAria = (document.querySelector('.title-wordmark') || {}).getAttribute ? document.querySelector('.title-wordmark').getAttribute('aria-label') : ''; out.sub = ((document.querySelector('.tw-sub') || {}).textContent) || ((out.wordmarkAria || '').indexOf('보물 쿡!') >= 0 ? '보물 쿡!' : ''); out.startLabel = ($('#btnStart') ? $('#btnStart').textContent : ''); return out; },
    loadingInfo(){ return { cards: LOAD_CARDS.length, img: (document.getElementById('loadCardImg') || {}).src || '', tag: (document.getElementById('loadCardTag') || {}).textContent || '', tip: (document.getElementById('loadTip') || {}).textContent || '' }; },
    resetSave(){ resetSave(); },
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
    addCoins(n){ GAME.coins += n; updateHUD(); saveGame(); }, addOrbs(n){ GAME.orbs += n; updateHUD(); saveGame(); }, addStones(n){ GAME.stones += n; updateHUD(); saveGame(); }, addCaptured(key, shiny){ const e = addCapturedEntry(CUBE_PETS[key] ? key : rollCubePet({ minRarity: 'rare' })); if (!GAME.petId) GAME.petId = e.id; refreshPets(); refreshWorkers(); updateHUD(); saveGame(); return e.id; },
    assignWorker(id){ if (GAME.workers.length < 5 && GAME.workers.indexOf(id) < 0) { GAME.workers.push(id); refreshWorkers(); saveGame(); } },
    upgrade(){ doUpgrade(); },
    openMenuTab(tab){ openMenu(tab); },
    mpHost(){ openMenu('mp'); Net.host(); }, mpJoin(code){ openMenu('mp'); Net.join(code); }, mpLeave(){ Net.leave(); }, mpEmote(em){ Net.sendEmote(em || '👋'); },
    menuAudio(){ Sfx.click(); },
    stats(){ return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures }; },
    pinch(dir){ const k = dir === 'in' ? 0.86 : 1.16; cam.dist = clamp(cam.dist * k, ZOOM_MIN, zoomMax()); return cam.dist; },
    setSeason(id){ return adminSetSeason(id); }, setSeasonNext(){ seasonNext(); return seasonId; },
    setCritWindow(s){ player.critWindow = s == null ? 3 : s; },
    openCreator(){ openCreator(false); }, closeCreator(){ closeCreator(); }, setCreator(f, v){ setCreatorField(f, v); }, randomizeCreator(){ randomizeCreator(); }, resetCreatorLook(){ resetCreatorLook(); },
    enterAdmin(){ enterAdminMode(); }, exitAdmin(){ exitAdminMode(); }, adminEnter(){ enterAdminMode(); }, adminExit(){ exitAdminMode(); },
    adminGrant, adminGiveEgg, adminGivePet, adminGiveGiantDragon, adminSpawn, adminClearEnemies, adminSetTime, adminSetWeather, adminSetSeason, adminTriggerEvent, adminSetMult, adminBumpMult, adminToggleInvincible, adminToggleFly, adminNear, adminState,
    promptAdminPin(){ if (window.V6Admin) window.V6Admin.promptPin(); },
    // v7.1 API
    skipCutscene(){ skipCutscene(); return !cutscene.active; },
    startCutscene(){ startOpeningCutscene(true); return true; },
    setMode(m){ GAME.mode = m === 'free' ? 'free' : 'story'; updateStoryUI(); updateMissionUI(); saveGame(); return GAME.mode; },
    toggleMode, setGfx, applyGfx(){ return applyGfxQuality(); },
    setStyle(s){ setCreatorField('style', s === 'B' ? 'B' : 'A'); return GAME.gear.style; },
    castSkill(i){ return castSkill(i); },
    setLevel(n){ GAME.level = clamp(n | 0, 1, 99); updateHUD(); saveGame(); return GAME.level; },
    setSkillCd(i, v){ GAME.skillCd[i] = v || 0; updateSkillUI(); return GAME.skillCd[i]; },
    startEggCarry(id){ const n = EGG_NESTS.find(x => x.id === id) || EGG_NESTS[0]; return startEggCarry(n); },
    dropEgg(){ dropEggCarry('테스트 드롭'); return eggCarry.active; },
    bankEgg(){ return bankEgg(); },
    openChat(v){ ChatUI.setOpen(v !== false); return ChatUI.isOpen(); },
    chatLog(){ return ChatUI.log(); },
    pets(){ return pets.map(p => ({ id: p.id, key: p.key, name: p.ent.name })); },
    skillInfo(){ const list = heroSkills(); return list.map((s, i) => ({ id: s.id, name: s.name, lv: s.lv, cd: s.cd, cdLeft: +(GAME.skillCd[i] || 0).toFixed(2), unlocked: GAME.level >= s.lv })); },
    heroInfo(){ return { rig: heroRig, hero: player.heroKey, style: GAME.gear.style, file: heroRig === 'f' ? (HEROES[player.heroKey] || {}).fFile : (HEROES[player.heroKey] || {}).file, clips: Object.keys(CLIPS_CUR), mats: heroMats.map(m => m.name || ''), meshNames: (heroModel ? heroModel.children.map(c => c.name) : []) }; },
    camInfo(){ return { dist: +cam.dist.toFixed(2), min: ZOOM_MIN, max: zoomMax(), yaw: +cam.yaw.toFixed(2), pitch: +cam.pitch.toFixed(2) }; },
    pinchMath(dir){ const k = dir === 'in' ? 0.86 : 1.16; return { k, ratioIn: 0.86 < 1, note: 'spread(벌리기) ratio = dist/d > 1 → dist*k = zoom in' }; },
    setTouch(x, z){ player.pos.set(x, 0, z); cam.target.set(x, cam.ty, z); },
    forceBossPhase(key){ const e = getEnemyList().find(x => x.key === key && x.boss); if (!e) return null; e.hp = Math.floor(e.maxHp * 0.5); e.enterPhase2(); return { key: e.key, maxHp: e.maxHp, phase2: e.phase2 }; },
    audioImpactTest(){ try { Sfx.impact(true, 2, 'boss'); return true; } catch (e) { return false; } },
    speechTest(t){ try { Animalese.unlock(); Animalese.blipChar('가', 'mina', 0); return true; } catch (e) { return false; } },
    iconUrl(id){ return window.V7Icons ? V7Icons.url(id) : ''; },
    addEgg(rarity, count){ const n = count || 1; for (let i = 0; i < n; i++) grantEgg(rarity || 'rare', true); return (GAME.eggs || []).length; },
    hatchEgg(i){ return !!hatchEgg(i); },
    setParty(ids){ GAME.party = (ids || []).slice(0, 3); refreshPets(); saveGame(); return GAME.party.slice(); },
    addUlt(n){ addUlt(n); return GAME.ultGauge; }, useUlt, toggleMount, dismount,
    petBond(v){ const p = pets[0]; if (!p) return null; p.bond = clamp(v == null ? 10 : v, 0, 100); setBond(p.id, p.bond); renderPetBar(); return p.bond; },
    petForceBetray(){ const p = pets[0]; if (!p) return false; p.betrayed = true; p.sulkT = 8; p.bond = 15; setBond(p.id, 15); petSay(p, '흥! 저쪽 편 할 거야!', 2.8); setPetEmissive(p, 0xff3d4d, 0.6); renderPetBar(); return true; },
    petPlay, petBonk, feedPet(){ return feedMainPet(); },
    upgradeHouse(free){ return upgradeHouse(free !== false); }, setHouseTier,
    farmPlant(i, crop, free, frac){ return farmPlant(i, crop, free !== false, frac == null ? 0 : frac); }, farmWater, farmHarvest(i){ return !!farmHarvest(i, false); }, farmAction, buySeed, selectSeed(id){ FARM.selected = id; }, setFarmReady(i, crop){ GAME.farm[i] = { crop: crop || 'carrot', grow: 999, watered: true, notified: true }; updateFarmVisuals(true); return true; },
    placeDecor, craft(id){ return craftItem(id); }, cook(id){ return cookItem(id); }, claimPass: claimPassMission,
    castFish, fishTap, fishHook(pickId){ if (!fishGame.active) castFish(); fishGame.phase = 'hook'; fishGame.hookT = 0.95; fishGame.t = 0; fishGame.pick = pickId ? (V6L.FISH.find(f => f.id === pickId) || v80FishPick()) : v80FishPick(); const fa = $('#fishAlert'); if (fa) fa.classList.add('show'); return true; },
    photoMode(v){ return setPhotoMode(v !== false); },
    triggerWorldEvent, setWeather: adminSetWeather,
    setEquipped(slot, on){ GAME.equipped[slot] = !!on; applyHeroLook(); if ($('#menuDrawer').classList.contains('open')) renderMenu(); saveGame(); return GAME.equipped; },
    equip(slot, id){ equipSlot(slot, id); return GAME.gear[slot]; },
    scroll(kind){ GAME.scrolls[kind] = (GAME.scrolls[kind] || 0) + 1; return resolveScroll(kind); },
    addScroll(kind, n){ GAME.scrolls[kind] = (GAME.scrolls[kind] || 0) + (n || 1); saveGame(); return GAME.scrolls[kind]; },
    setWorldEventT(t){ worldEventT = t; }, save(){ saveGame(); return true; },
    abortDefense(){ if (defense.active) finishDefense(false); return defense.active; },
    setAutoDefense(v){ dayCycle.autoDefenseDone = v !== false; },
    net(){ return window.V6Net ? window.V6Net.kind : 'none'; },
    revive(){ respawnPlayer(); return player.state; },
    openMap(){ openWorldMap(); return document.getElementById('worldMap').classList.contains('open'); }, closeMap(){ closeWorldMap(); return true; },
    mapZones(){ return ZONES.map(z => ({ id: z.id, name: z.name })); },
    chatSendText(t){ const i = $('#chatInput'); if (i) i.value = String(t || ''); return ChatUI.send(); },
    chatOpen(v){ ChatUI.setOpen(v !== false); return ChatUI.isOpen(); },
    storyOpen(v){ toggleStoryPanel(v == null ? !storyPanelOpen : !!v); return storyPanelOpen; },
    questGuide(){ startQuestGuide(); return guideOverride; },
    titleActive(){ return titleMode && !GAME.started; },
    back(){ if (histGuard) { try { history.back(); } catch (e) {} return true; } closeTopModal(); return false; },
    clickStart(){ const b = $('#btnStart'); if (b) b.click(); return true; },
    creatorDone(){ onCreatorDone(); return true; },
    cutsceneInfo(){ const c = cutscene.curCue || {}; return { active: cutscene.active, paused: !!cutscene.paused, t: +cutscene.t.toFixed(2), dur: CUT_DUR, line: cutscene.line, sub: $('#cutSub') ? $('#cutSub').textContent : '', tag: c.tag || '', tagEl: ($('#cutTag') || {}).textContent || '', cueId: c.id || 0, fov: +camera.fov.toFixed(1), speed: +cutscene.speed.toFixed(2), emotes: EMOTES.length, pauseLabel: ($('#openPause') || {}).textContent || '', pauseBtn: !!$('#openPause'), skipBtn: !!$('#openSkip'), speedOn: !!(($('#cutSpeed') || {}).classList && $('#cutSpeed').classList.contains('on')) }; },
    toggleCutscenePause(){ return toggleCutscenePause(); },
    cutSeek(t){ if (!cutscene.active) return false; cutscene.t = clamp(+t || 0, 0, CUT_DUR - 0.05); cutscene.cueIdx = -1; return true; },
    emoteInfo(){ return EMOTES.map(e => ({ kind: e.kind, t: +e.t.toFixed(2), vis: e.el.style.opacity })); },
    enemyBarInfo(){ return getEnemyList().filter(e => !e.mirror).map(e => ({ key: e.key, state: e.state, hpPct: +(e.hp / e.maxHp * 100).toFixed(0), barOpacity: e.barEl ? (+e.barEl.style.opacity || 0) : 0, capRing: !!(e.capRing && e.capRing.visible) })); },
    modalOpen(){ return { menu: $('#menuDrawer').classList.contains('open'), shop: $('#shopPanel').classList.contains('open'), dialog: $('#dialog').classList.contains('open'), map: $('#worldMap').classList.contains('open'), creator: !!creatorOpen, story: !!storyPanelOpen }; },
    fadeCount(){ return FADEABLES.length; },
    hudInfo(){ return { quickPotion: (GAME.items && GAME.items.potion) || 0, quickOrb: GAME.orbs || 0, uiTarget: typeof isUiTarget }; },
    banner(t, cls){ banner(String(t || '테스트 알림'), cls || 'shiny'); return true; },
    heroGearInfo(){ const out = { hero: player.heroKey, weapon: GAME.gear.weapon, shield: GAME.gear.shield, equipped: Object.assign({}, GAME.equipped), builtinHidden: builtinHiddenNames.slice(), builtinVisible: [], weaponMeshes: 0, shieldMeshes: 0, lookParts: lookParts.length, bladeDir: null };
      try {
        if (heroModel) heroModel.updateMatrixWorld(true);
        heroModel && heroModel.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.visible && !(o.userData && o.userData.lookPart)) { let a = o.parent, inSlot = false; while (a && a !== heroModel) { if (/^handslot[rl]$/i.test(a.name || '')) { inSlot = true; break; } a = a.parent; } if (inSlot || BUILTIN_HERO_GEAR_RE.test(o.name || '')) out.builtinVisible.push(o.name || ''); } });
        if (swordHolder) { swordHolder.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.visible) out.weaponMeshes++; }); swordHolder.updateWorldMatrix(true, false); out.bladeDir = new THREE.Vector3(0, 1, 0).transformDirection(swordHolder.matrixWorld).toArray().map(x => +x.toFixed(2)); }
        lookParts.forEach(p => { if (p.obj && p.obj.userData && p.obj.userData.lookTag === 'shield') p.obj.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.visible) out.shieldMeshes++; }); });
      } catch (e) {}
      return out;
    },
    lookInfo(){ const sig = lookParts.map(p => { const s = []; p.obj.traverse(o => { if (o.geometry) s.push(o.geometry.type + ':' + (o.geometry.parameters ? Object.values(o.geometry.parameters).filter(v => typeof v === 'number').map(v => +(+v).toFixed(2)).join('/') : '')); else if (o.isSprite) s.push('spr'); }); return s.join(','); }).join('||'); return { parts: lookParts.length, sig, weaponParent: swordHolder && swordHolder.parent ? (swordHolder.parent.name || '') : '', weaponKids: swordHolder ? swordHolder.children.length : 0, aura: !!heroAuraMesh, modelKids: heroModel ? heroModel.children.length : 0 }; },
    _dbg(){ return { FX, camera, scene, renderer, cam, player, GAME, MG, defense, thief, pet, pets, workers, npcs, Net, dayCycle, FARM, lootDrops, fishGame, FADEABLES, titleDragon, titlePets, titleSkeletons, tavernRefs, roomGroups, furnTierParts, cutscene, heroRoot, heroModel, lookParts, swordHolder, heroAuraMesh, heroActions, heroMats }; },
    settingsInfo(){ return settingsSnapshot(); },
    setSetting(k, v){ return setSetting(k, v); },
    backupString(){ return backupString(); },
    importBackup(text){ return importBackupText(text); },
    creatorCheer(k){ creatorCheer(k == null ? 1 : +k); return true; },
    boneInfo(name){ const b = heroModel && heroModel.getObjectByName(name); if (!b) return null; b.updateWorldMatrix(true, false); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); b.matrixWorld.decompose(p, q, s); return { pos: p.toArray().map(v => +v.toFixed(2)) }; },
    weaponPose(rot, pos){ if (rot) SWORD_ROT = rot; if (pos) SWORD_POS = pos; if (swordHolder) { if (rot) swordHolder.rotation.set(rot.x, rot.y, rot.z); if (pos) swordHolder.position.set(pos.x, pos.y, pos.z); } },
    // v7.8 API
    gripInfo(){ const k = weaponGripKey(); const g = WEAPON_GRIP[k] || WEAPON_GRIP_DEFAULT; const out = { key: k, table: g, holderLocalQuat: swordHolder ? swordHolder.quaternion.toArray().map(v => +v.toFixed(3)) : null, holderLocalPos: swordHolder ? swordHolder.position.toArray().map(v => +v.toFixed(3)) : null, swordGrip: swordMesh && swordMesh.userData ? swordMesh.userData.v78grip || null : null, bladeWorld: null, hero: player.heroKey };
      try { if (swordHolder) { swordHolder.updateWorldMatrix(true, false); out.bladeWorld = new THREE.Vector3(0, 1, 0).transformDirection(swordHolder.matrixWorld).toArray().map(v => +v.toFixed(2)); const hq = heroRoot.quaternion.clone().invert(); const bw = new THREE.Vector3(0, 1, 0).applyQuaternion(swordHolder.getWorldQuaternion(new THREE.Quaternion()).premultiply(hq)); out.bladeHero = bw.toArray().map(v => +v.toFixed(2)); } } catch (e) {}
      return out; },
    groundsY(){ return V78_LAYER_Y; },
    setDayTime(v){ dayCycle.t = clamp(v == null ? 0.26 : +v, 0.05, 0.46); lastMood = ''; try { updateDayNight(0); } catch (e) {} return dayCycle.t; },
    dayInfo(){ return { t: +dayCycle.t.toFixed(3), night: +nightAmount().toFixed(2) }; },
    joyVectorTest(ix, iy){ const d = v78MoveVector(ix == null ? 0 : ix, iy == null ? 1 : iy); camera.getWorldDirection(_mvFwd); const fl = Math.hypot(_mvFwd.x, _mvFwd.z) || 1; const fx = _mvFwd.x / fl, fz = _mvFwd.z / fl; const dl = Math.hypot(d.x, d.z) || 1; return { dot: +((d.x * fx + d.z * fz) / dl).toFixed(3), dx: +d.x.toFixed(2), dz: +d.z.toFixed(2), fx: +fx.toFixed(2), fz: +fz.toFixed(2) }; },
    pondInfo(){ let p = null; try { scene.traverse(o => { if (!p && o.material === waterMat) p = o; }); } catch (e) {} return { waterY: POND_WATER_Y, basinY: 0.052, waterFound: !!p, waterMeshY: p ? +p.position.y.toFixed(3) : null, waterAboveBasin: POND_WATER_Y > 0.052, pond: POND, foam: !!window.__pondFoamMat, waterUniforms: waterMat && waterMat.uniforms ? Object.keys(waterMat.uniforms) : [] }; },
    goalInfo(){ const g = currentGoal(); const el = $('#goalText'); return { id: g.id, x: g.x, z: g.z, text: g.text, shown: el ? el.textContent : '', pillVisible: !!$('#goalPill'), guideT: GUIDE_T, guideTarget: GUIDE_TARGET }; },
    aimGoal(){ aimAndGuide(); return window.__v78goal; },
    safeZoneInfo(){ const list = getEnemyList().filter(e => e.state !== 'dead' && e.state !== 'captured' && !e.mirror && !e.isWave && !e.goldenChase); const inside = list.filter(e => Math.hypot(e.pos.x, e.pos.y) < V78_SAFE_R).map(e => e.key); return { r: V78_SAFE_R, insideCount: inside.length, inside, spawnedInside: list.filter(e => Math.hypot(e.home.x, e.home.y) < V78_SAFE_R).length }; },
    dailyOrder(){ const d = v78EnsureDaily(); return { day: d.day, burgers: d.burgers, skels: d.skels, claimed: d.claimed, ready: dailyOrderReady() }; },
    addDailyBurger(){ const d = v78EnsureDaily(); d.burgers++; updateDailyOrderUI(); return d.burgers; },
    claimDailyOrder(){ return claimDailyOrder(); },
    comboInfo(){ return { rank: comboRankInfo().rank, unlocked: [true, true, isComboUnlocked(2), isComboUnlocked(3), isComboUnlocked(4)], clips: COMBO.map(c => c.clip), progress: $('#comboNextBar') ? $('#comboNextBar').style.width : '', text: $('#comboNextText') ? $('#comboNextText').textContent : '' }; },
    buyCombo(){ return buyNextCombo(); },
    setComboUnlocked(i){ if (GAME.comboUnlocked) GAME.comboUnlocked[COMBO_UNLOCK_KEY[i]] = true; updateComboProgress(); return isComboUnlocked(i); },
    styleScore(){ return styleScore(); },
    gachaInfo(){ const g = GAME.gacha; return { pulls: g.pulls, pityRare: g.pityRare, pityLegend: g.pityLegend, cost1: GACHA_COST1, cost5: GACHA_COST5, rates: GACHA_RATES.map(r => r.rarity + ':' + r.pct), open: !!($('#gachaModal') && $('#gachaModal').classList.contains('open')) }; },
    openGacha(){ openGacha(); return true; }, closeGacha(){ closeGacha(); return true; }, gachaPull(n){ return gachaPull(n); },
    gachaRevealInfo(){ const r = $('#gachaReveal'); return { on: !!(r && r.classList.contains('on')), cls: r ? r.className : '', card: $('#grCard') ? $('#grCard').textContent : '', banner: $('#grBanner') ? $('#grBanner').textContent : '' }; },
    hideGachaReveal(){ hideGachaReveal(); return true; },
    worldMapInfo(){ return { open: !!($('#worldMap') && $('#worldMap').classList.contains('open')), svg: !!$('#wmSvg'), hotspots: document.querySelectorAll('#wmHot button').length, pin: (() => { const p = $('#wmPin'); return p ? { left: p.style.left, top: p.style.top } : null; })(), kitchenBtn: !!$('#wmKitchen') }; },
    comicMapPin(x, z){ return worldToComic(x || 0, z || 0); },
    fitHud(){ return { banner: (() => { const b = $('#banner'); if (!b) return null; const r = b.getBoundingClientRect(); const q = $('#questChip').getBoundingClientRect(); return { bannerTop: Math.round(r.top), bannerBottom: Math.round(r.bottom), questBottom: Math.round(q.bottom), overlap: !(r.top >= q.bottom || r.bottom <= q.top) }; })(), comboBg: (() => { const c = $('#comboBadge'); if (!c) return null; const cs = getComputedStyle(c); return { bg: cs.backgroundColor, bgi: cs.backgroundImage, border: cs.borderTopWidth, shadow: cs.boxShadow }; })(), comboRect: (() => { const c = $('#comboBadge'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })(), petRect: (() => { const c = $('#petPartyBar'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() }; },
    heroPoseInfo(){ let tpose = false; try { if (heroModel) { tpose = !currentAction || !currentAction.isRunning() || currentAction.getEffectiveWeight() < 0.02; } } catch (e) {} return { pose: currentAnimName, tpose, actionRunning: !!(currentAction && currentAction.isRunning()), weight: currentAction ? +currentAction.getEffectiveWeight().toFixed(2) : 0 }; },
    levelUpTest(freeze){ window.__v79FreezeImpact = !!freeze; try { levelUpVFX(player.pos.x, player.pos.z); } finally { window.__v79FreezeImpact = false; } return true; },
    setWeather(id){ setV78Weather(id || 'goldrain', 24); return V78_WEATHER.id; },
    weatherInfo(){ return { id: V78_WEATHER.id, t: +V78_WEATHER.t.toFixed(1), pill: (() => { const p = $('#weatherPill'); return p ? p.textContent : ''; })() }; },
    rescueInfo(){ return { camps: RESCUE_CAMPS.map(c => ({ id: c.id, x: c.x, z: c.z, rescued: (GAME.rescued || []).indexOf(c.id) >= 0 })) }; },
    rescueTest(id){ const c = RESCUE_CAMPS.find(x => x.id === id) || RESCUE_CAMPS[0]; return v78RescuePet(c); },
    goldenChaseInfo(){ return { active: !!goldenChase.e, t: +goldenChase.t.toFixed(1), spawnT: +goldenChase.spawnT.toFixed(1) }; },
    spellGolden(){ return spawnGoldenChase(); },
    codexSets(){ return v78CodexSets(); },
    fishingInfo(){ return { active: fishGame.active, phase: fishGame.phase, prompt: !!(_fishPromptEl && _fishPromptEl.classList.contains('show')), pick: fishGame.pick ? fishGame.pick.id : '', perfect: fishGame.perfect || 0, good: fishGame.good || 0, miss: fishGame.miss || 0, swing: +fishGame.swing.toFixed(2), sw: fishGame.sw, hot: (fishGame.phase === 'rhythm' && fishGame.swing / fishGame.sw >= FISH_HOT[0] && fishGame.swing / fishGame.sw <= FISH_HOT[1]), barShown: !!($('#fishRhythm') && $('#fishRhythm').classList.contains('show')), jump: !!V80.fishJump }; },
    fish1tap(){ if (fishGame.active) return fishTap(); return castFish(); },
    cutCamInfo(){ return { active: cutscene.active, t: +cutscene.t.toFixed(2), cue: cutscene.curCue ? cutscene.curCue.id : 0, cam: camera.position.toArray().map(v => +v.toFixed(2)), look: cam.target.toArray().map(v => +v.toFixed(2)) }; },
    dialogAvatarInfo(){ const a = document.querySelector('#dialog .dlg-avatar'); if (!a) return null; const r = a.getBoundingClientRect(); const d = document.querySelector('#dialog'); return { exists: !!a, text: a.textContent, x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), dialog: d ? (() => { const dr = d.getBoundingClientRect(); return { x: Math.round(dr.x), w: Math.round(dr.width) }; })() : null }; },
    fadeInfo(){ const f = FADEABLES[0]; if (!f) return null; return { count: FADEABLES.length, op: +f.op.toFixed(2), transparents: f.mats.map(m => m.transparent), depthWrites: f.mats.map(m => m.depthWrite), _hitNow: !!f._hitNow }; },
    /* ---- v7.9 검증 API ---- */
    titleCamInfo(){ return { cam: camera.position.toArray().map(v => +v.toFixed(2)), hero: [heroRoot.position.x, heroRoot.position.z], title: !!titleMode, signsHidden: SIGN_SPRITES.every(sp => sp.visible === false) }; },
    signInfo(){ return { count: SIGN_SPRITES.length, visible: SIGN_SPRITES.filter(sp => sp.visible).length }; },
    groundInfo(x, z){ const gy = groundY(x == null ? player.pos.x : x, z == null ? player.pos.z : z); return { hills: TERRAIN_HILLS.length, x: x == null ? +player.pos.x.toFixed(2) : +x, z: z == null ? +player.pos.z.toFixed(2) : +z, groundY: +gy.toFixed(3), playerY: +player.y.toFixed(3), above: player.y + 0.02 >= gy }; },
    hillAudit(){ let worst = 0, worstAt = null, pondHills = 0; TERRAIN_HILLS.forEach(h => { const dp = Math.hypot(h.x - POND.x, h.z - POND.z); if (dp < POND.r + 1) pondHills++; }); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; for (let r = 10; r <= 60; r += 5) { const x = Math.cos(a) * r, z = Math.sin(a) * r; const gy = groundY(x, z); if (gy > worst) { worst = gy; worstAt = [Math.round(x), Math.round(z)]; } } } return { hills: TERRAIN_HILLS.length, worst: +worst.toFixed(2), worstAt, pondHills }; },
    pondInfo2(){ return { waterY: POND_WATER_Y, pond: POND, hills: TERRAIN_HILLS.length, pondsafe: TERRAIN_HILLS.every(h => Math.hypot(h.x - POND.x, h.z - POND.z) >= POND.r + 1) }; },
    railInfo(){ const r = (sel) => { const e = $(sel); if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), shown: cs.display !== 'none' && b.width > 0, on: e.classList.contains('on') }; }; return { open: V79_RAIL.open, cardOpen: document.body.classList.contains('hud-card-open'), circles: ['#storyBtn', '#chatBtn', '#goalCircle', '#dailyCircle', '#comboCircle', '#feastCircle'].map(r), cards: { goal: r('#goalPill'), daily: r('#dailyOrderBtn'), combo: r('#comboNext'), feast: r('#feastCard') }, minimap: r('#mapBtn'), quest: r('#questChip') }; },
    railToggle(which){ return v79ToggleRail(which, true); },
    overlapAudit(){ const bb = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.2) return null; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return null; return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height }; }; const hit = (a, b) => a && b && !(a.r <= b.x || a.x >= b.r || a.b <= b.y || a.y >= b.b); const pairs = [['#btnGacha', '#seasonChip'], ['#btnGacha', '#bossBar'], ['#styleScore', '#skill3'], ['#styleScore', '#skill2'], ['#styleScore', '#skill1'], ['#styleScore', '#skill0'], ['#comboNext', '#mapBtn'], ['#dailyOrderBtn', '#questChip'], ['#dailyOrderBtn', '#mapBtn'], ['#goalPill', '#mapBtn'], ['#comboNext', '#mapBtn'], ['#toastLayer', '#bossBar'], ['#toastLayer', '#questChip'], ['#comboBadge', '#petPartyBar'], ['#petPartyBar', '#btnGacha']]; const out = []; pairs.forEach(([a, b]) => { const ra = bb(a), rb = bb(b); if (hit(ra, rb)) out.push(a + ' x ' + b); }); const toastEl = $('#toastLayer'); return { overlaps: out, gacha: bb('#btnGacha'), season: bb('#seasonChip'), boss: bb('#bossBar'), style: bb('#styleScore'), skill3: bb('#skill3'), minimap: bb('#mapBtn'), goalPill: bb('#goalPill'), daily: bb('#dailyOrderBtn'), comboNext: bb('#comboNext'), toast: bb('#toastLayer'), quest: bb('#questChip') }; },
    toastInfo(){ const l = $('#toastLayer'); return { count: l ? l.children.length : 0, text: l && l.firstChild ? l.firstChild.textContent : '', top: l ? Math.round(l.getBoundingClientRect().top) : null, queue: V79_TOAST.q.length }; },
    modalInfo(){ return { modalOpen: document.body.classList.contains('modal-open'), dialogOpen: !!$('#dialog').classList.contains('open'), petOpen: !!($('#petModal') && $('#petModal').classList.contains('open')) }; },
    petInfo(){ const p = pets[0]; return { pets: pets.length, name: p ? petDisplayName(p) : '', hunger: p ? petHungerOf(p) : 0, bond: p ? Math.round(p.bond) : 0, portrait: p ? !!petPortraitUrl(p.key) : false, btn: !!$('#petPartyBar .pp-slot.on'), ring: !!$('#petPartyBar .pp-ring'), customName: p ? (GAME.petNames[p.id] || '') : '' }; },
    openPetModal(){ openPetModal(); return petModalOpen; }, closePetModal(){ closePetModal(); return petModalOpen; },
    petModalInfo(){ const m = $('#petModal'); return { open: !!m && m.classList.contains('open'), name: $('#pmName') ? $('#pmName').textContent : '', face: $('#pmFace') ? $('#pmFace').style.backgroundImage : '', swap: document.querySelectorAll('#pmSwap [data-pms]').length, dishBtns: document.querySelectorAll('#pmDishRow [data-dish-feed]').length, evo: $('#pmEvo') ? $('#pmEvo').textContent : '' }; },
    petSetName(nm){ return setPetName(pets[0] && pets[0].id, nm); },
    petDish(kind){ return feedPetDish(kind || 'golden'); },
    grantDishes(g, s, m){ GAME.dishBag = GAME.dishBag || { golden: 0, spicy: 0, moon: 0 }; if (g) GAME.dishBag.golden += g; if (s) GAME.dishBag.spicy += s; if (m) GAME.dishBag.moon += m; renderPetModal(); return GAME.dishBag; },
    portraitInfo(){ const a = document.querySelector('#dialog .dlg-avatar'); return { count: Object.keys(PORTRAITS).filter(k => PORTRAITS[k]).length, keys: Object.keys(PORTRAITS).filter(k => PORTRAITS[k]).slice(0, 12), avatar: a ? { html: a.innerHTML.slice(0, 80), bg: a.style.backgroundImage.slice(0, 40), pid: a.getAttribute('data-portrait'), emoji: /[\u{1F000}-\u{1FAFF}]/u.test(a.textContent || '') } : null }; },
    renderPortrait(id){ try { const n = npcs.find(x => x.id === id); if (n && n.group && n.group.children[0]) return !!v79RenderPortrait(id, n.group.children[0]); if (id === 'hero' && heroModel) return !!v79RenderPortrait('hero', heroModel); return false; } catch (e) { return false; } },
    creatorConfirmInfo(){ const el = $('#creatorConfirm'); return { open: !!el && el.classList.contains('open'), text: el ? el.textContent : '', ok: !!$('#ccOk') }; },
    creatorConfirmOk(){ const b = $('#ccOk'); if (b) b.click(); return true; },
    creatorConfirmEdit(){ const b = $('#ccEdit'); if (b) b.click(); return true; },
    creatorOpenInfo(){ return { creatorOpen, confirmOpen: creatorConfirmOpen, started: GAME.started }; },
    levelUpInfo(){ const el = document.querySelector('.impact-text'); const box = document.querySelector('.lv-ribbon'); const cs = box ? getComputedStyle(box) : null; return { impact: !!el, text: el ? el.textContent : '', lvRibbon: !!box, lvRibbonBg: cs ? cs.backgroundColor : null, lvRibbonBorder: cs ? cs.borderTopWidth : null, lvRibbonShadow: cs ? cs.boxShadow : null }; },
    kitchenInfo(){ const d = ROOM_DOORS.find(x => x.kind === 'tavern'); const near = d ? (Math.hypot(player.pos.x - d.x, player.pos.z - d.z) < 2.9) : false; return { mat: !!V79.kitchenMat, matVisible: !!(V79.kitchenMat && V79.kitchenMat.visible), door: d ? [d.x, d.z] : null, near, ctx: ctxTarget ? ctxTarget.label : null, cta: !!($('#btnContext') && $('#btnContext').classList.contains('cook-cta')), btnShown: !!($('#btnContext') && $('#btnContext').classList.contains('show')) }; },
    dungeonInfo(){ const g = roomGroups.dungeon; if (!g) return { ok: false }; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); const sz = b.getSize(new THREE.Vector3()); return { ok: true, w: +sz.x.toFixed(1), d: +sz.z.toFixed(1), h: +sz.y.toFixed(1), hotspots: (ROOM_HOTSPOTS.dungeon || []).map(h => h.id), flames: dungeonFlames.length, arena: dungeonArena ? [dungeonArena.cx, dungeonArena.cz] : null }; },
    feastInfo(){ const f = v79EnsureFeast(); return { gauge: Math.round(f.gauge), bursts: f.bursts || 0, badge: $('#feastBadge') ? $('#feastBadge').textContent : '', card: $('#feastTxt') ? $('#feastTxt').textContent : '' }; },
    feastAdd(n){ return v79AddFeast(n == null ? 34 : +n); }, feastStart(){ return v79FeastStart(); },
    fragInfo(){ return { frags: (GAME.mapFrags || []).slice(), count: (GAME.mapFrags || []).filter(x => x).length, sprites: V79.fragSprites.filter(f => f.group.visible).length, dungeonFrag: !!(V79.dungeonFrag && V79.dungeonFrag.visible), digVisible: !!(V79.digChest && V79.digChest.visible), dug: !!GAME.mapDug, wmFrag: $('#wmFragTxt') ? $('#wmFragTxt').textContent : '' }; },
    collectFrag(i){ return v79CollectFrag(+i || 0); }, digTreasure(){ return v79DigTreasure(); },
    quickEmote(em){ v79QuickEmote(em || '🔥'); return true; },
    audioProbe(){ try { return Object.assign({ status: Sfx.status ? Sfx.status() : null }, Sfx.audioProbe ? Sfx.audioProbe() : {}); } catch (e) { return {}; } },
    audioTest(name){ try { if (name === 'clash') return Sfx.clash && Sfx.clash({ heavy: true }); if (name === 'voice') return Sfx.voice && Sfx.voice('attack', { chance: 1, gap: 0 }); if (name === 'grito') { Sfx.grito && Sfx.grito(1); return true; } if (name === 'jump') { Sfx.jump && Sfx.jump(); return true; } if (name === 'hurt') { Sfx.hurt && Sfx.hurt(); return true; } if (name === 'panFlip') return Sfx.panFlip && Sfx.panFlip(); if (name === 'sizzle') { Sfx.sizzle && Sfx.sizzle(true); return true; } if (name === 'sizzleOff') { Sfx.sizzle && Sfx.sizzle(false); return true; } if (name === 'roar') { Sfx.roar && Sfx.roar(); return true; } if (name === 'ann') return Sfx.annFight && Sfx.annFight(); return false; } catch (e) { return false; } },
    gatesInfo(){ return { gates: V79.gates.map(g => ({ label: g.label, x: g.x, z: g.z })), count: V79.gates.length, campfire: !!V79.campfire, pedestals: V79.pedestals.length }; },
    pedestalInfo(){ return V79.pedestals.map(p => ({ name: p.name, txt: p._txt || '' })); },
    fadeAllInfo(){ const near = FADEABLES.filter(f => Math.hypot(f.obj.position.x - player.pos.x, f.obj.position.z - player.pos.z) < 30); return { total: FADEABLES.length, near: near.length, hidden: FADEABLES.filter(f => f.op < 0.9).length }; },
    cookFx(){ const C = MG.cook || {}; return { active: !!(MG.active && MG.kind === 'cook'), stage: C.stage, key: C.key, idx: C.idx, total: C.total, perfect: C.perfect || 0, good: C.good || 0, miss: C.miss || 0, streak: C.streak || 0, fever: !!C.fever, fly: !!(C.fly && C.fly.visible), dish: GAME.lastDish || '' }; },
    npcRoutineInfo(){ const sm = npcs.find(n => n.id === 'smith'), ph = npcs.find(n => n.id === 'philosopher'), me = npcs.find(n => n.id === 'merchant'); return { smithHam: sm ? +(sm._ham || 0).toFixed(2) : null, philosopherY: ph ? +ph.group.position.y.toFixed(2) : null, merchantWave: me ? +(me.waveT || 0).toFixed(2) : null, night: nightAmount() > 0.5 }; },
    lowHpInfo(){ return { lowhp: !!($('#hitVignette') && $('#hitVignette').classList.contains('lowhp')), hp: player.hp, maxHp: player.maxHp }; },
    forceFadeTest(op){ const f = FADEABLES.find(x => x.r > 2) || FADEABLES[0]; if (!f) return null; f.op = op; f.mats.forEach(m => { const tr = op < 0.985; m.transparent = tr; m.opacity = op; m.depthWrite = !tr; }); return { op: f.op, transparent: f.mats[0].transparent, depthWrite: f.mats[0].depthWrite }; },
    /* ---- v8.0 검증 API ---- */
    chapterInfo(){ const ch = curChapter(); const st = ch ? (ch.steps.find((x, i) => stepProgress(ch, i) < x.goal) || ch.steps[ch.steps.length - 1]) : null; const si = ch ? ch.steps.indexOf(st) : -1; return { chapter: GAME.story.chapter, id: ch ? ch.id : 0, name: ch ? ch.name : '', zone: ch ? ch.zone : '', stepIdx: si, stepKind: st ? st.kind : '', stepText: st ? st.text : '', stepProgress: (ch && si >= 0) ? stepProgress(ch, si) : 0, stepGoal: st ? st.goal : 0, fragments: GAME.story.fragments || 0, flags: GAME.story.flags, beats: ch && V6ST.CHAPTER_BEATS ? (V6ST.CHAPTER_BEATS[ch.id] || []).length : 0 }; },
    chapterSet(n){ GAME.story.chapter = clamp(n | 0, 0, (V6ST ? V6ST.CHAPTERS.length - 1 : 0)); GAME.story.prog = {}; updateStoryUI(); updateGoalPill(); saveGame(); return GAME.story.chapter; },
    chapterStep(kind, n){ storyEvent(kind, n == null ? 1 : n); return { chapter: GAME.story.chapter, prog: GAME.story.prog, flags: GAME.story.flags }; },
    chapterComplete(){ const ch = curChapter(); if (!ch) return null; if (!ch.steps.every((x, i) => stepProgress(ch, i) >= x.goal)) { ch.steps.forEach((x, i) => { GAME.story.prog[ch.id + ':' + i] = x.goal; }); } completeChapter(ch); return { chapter: GAME.story.chapter, flags: GAME.story.flags, fragments: GAME.story.fragments, title: currentTitle() }; },
    chapterBeat(n){ const ch = V6ST.CHAPTERS[(n || 1) - 1]; if (!ch) return false; GAME.story.flags['beat' + ch.id] = false; v80ChapterIntro(ch); return true; },
    beatInfo(){ const d = $('#dialog'); const av = document.querySelector('#dialog .dlg-avatar'); return { open: !!(d && d.classList.contains('open')), name: $('#dlgName') ? $('#dlgName').textContent : '', text: $('#dlgText') ? $('#dlgText').textContent : '', opts: document.querySelectorAll('#dlgOpts .mbtn').length, avatar: av ? (av.style.backgroundImage || '').slice(0, 60) : '', avatarImg: !!(av && av.querySelector('img')), portrait: av ? av.getAttribute('data-portrait') : '' }; },
    beatNext(){ const b = document.querySelector('#dlgOpts .mbtn'); if (b) { b.click(); return true; } return false; },
    panInfo(){ return { active: !!V80.pan, t: V80.pan ? +V80.pan.t.toFixed(2) : 0, dur: V80.pan ? V80.pan.dur : 0, yaw: +cam.yaw.toFixed(2), bossCamT: +V80.bossCamT.toFixed(2) }; },
    goalGuideInfo(){ const g = currentGoal(); return { goal: g, dist: Math.round(Math.hypot(g.x - player.pos.x, g.z - player.pos.z)), distText: $('#goalDist') ? $('#goalDist').textContent : '', guideT: +GUIDE_T.toFixed(1), guideTarget: GUIDE_TARGET, guideGoalId: window.__v80GuideGoalId || '', spGuide: $('#spGuide') ? $('#spGuide').textContent : '', pillTag: document.querySelector('#goalPill .gp-tag') ? document.querySelector('#goalPill .gp-tag').textContent : '' }; },
    aimGuide(){ aimAndGuide(); return { guideT: +GUIDE_T.toFixed(1), target: GUIDE_TARGET, id: window.__v80GuideGoalId || '' }; },
    badgeInfo(){ const hid = (id) => { const e = $(id); return e ? !e.hidden && e.style.display !== 'none' : null; }; return { bag: hid('#bagDot'), map: hid('#mapDot'), cookReady: v80CanCook(), mapReady: v80MapReady(), lifeTab: (() => { const d = document.querySelector('.menu-tabs .mtab[data-tab="life"] .badge-dot'); return d ? !d.hidden : null; })() }; },
    cropInfo(){ return { crops: Object.assign({}, GAME.crops), seeds: Object.assign({}, GAME.seeds), crops5: Object.keys(GAME.crops).length, cook: V6L.COOKS.map(c => ({ id: c.id, name: c.name, need: c.need || '', locked: !!(c.need && !GAME.story.flags[c.need]), ready: (!c.need || !!GAME.story.flags[c.need]) && costAvailable(c.cost), extra: c.extra || null })), fish: V6L.FISH.map(f => ({ id: f.id, name: f.name, chance: f.chance, ingredient: f.ingredient || '' })) }; },
    cookDo(id){ return cookItem(id); },
    menuOpen(tab){ openMenu(tab || 'gear'); return menuTab; },
    menuHtml(sel){ const e = document.querySelector(sel); return e ? (e.textContent || '').slice(0, 400) : ''; },
    menuInfo(){ return { open: !!($('#menuDrawer') && $('#menuDrawer').classList.contains('open')), tab: menuTab, ingChips: document.querySelectorAll('#menuBody .ing-chip').length, ingOn: document.querySelectorAll('#menuBody .ing-chip.on').length, cookRows: document.querySelectorAll('#menuBody [data-cook]').length, cookLocked: document.querySelectorAll('#menuBody [data-cook][disabled]').length, cookReady: document.querySelectorAll('#menuBody .recipe-cell.ready').length, ingText: (() => { const c = Array.from(document.querySelectorAll('#menuBody .ing-chip')).find(x => /황금 호박/.test(x.textContent)); return c ? c.textContent : ''; })() }; },
    dmgProbe(){ const dep = window.FANTASY.api._dbg(); const lay = $('#fxLayer'); const mk = (cls) => { const el = document.createElement('div'); el.className = 'dmg ' + cls; el.textContent = '1'; lay.appendChild(el); const cs = getComputedStyle(el); const out = { color: cs.color, bg: cs.backgroundColor, bgi: cs.backgroundImage, border: cs.borderTopWidth }; el.remove(); return out; }; return { normal: mk(''), crit: mk('crit'), skill: mk('skill'), skillCrit: mk('skill crit') }; },
    rimProbe(){ const e = getEnemyList().find(x => x.state !== 'dead' && !x.mirror) || { group: null, pos: { x: player.pos.x + 2, y: player.pos.z }, height: 1.6 }; const before = V78_SPRITES.length; v80RimFlash(e, { x: 1, z: 0 }, true); return { added: V78_SPRITES.length - before, flashT: +(e.flashT || 0).toFixed(2) }; },
    hitstopInfo(){ return { hitstop: +hitstop.toFixed(3), camPunch: +camPunch.toFixed(2), slowMo: +slowMoT.toFixed(2) }; },
    meleeHit(stage){ try { const before = hitstop; doSlashHit({ range: 3.2, arc: 2.2, dmg: 24, knock: 3, color: 0xffe08a, sweep: 1, dir: 1, stage: stage == null ? 4 : +stage, heavy: false, shake: 0.1, sfx: 1 }); return { hitstop: +hitstop.toFixed(3), prev: +before.toFixed(3), sprites: V78_SPRITES.length }; } catch (e) { return { err: String(e).slice(0, 120) }; } },
    bossCamProbe(){ V80.bossCamT = 0.9; return { bossCamT: V80.bossCamT }; },
    cutTagInfo(){ const t = document.querySelector('#openCut .cut-tag'); if (!t) return null; const cs = getComputedStyle(t); const r = t.getBoundingClientRect(); return { text: t.textContent, bg: cs.backgroundColor, radius: cs.borderRadius, color: cs.color, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; },
    cutFraming(){ const v = new THREE.Vector3(); const out = {}; try { heroRoot.getWorldPosition(v); v.y += 1.15; let p = v.clone().project(camera); out.hero = [Math.round((p.x * 0.5 + 0.5) * innerWidth), Math.round((-p.y * 0.5 + 0.5) * innerHeight)]; const ph = cutscene.panHand && cutscene.panHand.visible && cutscene.panHand.parent ? cutscene.panHand : null; if (ph) { ph.getWorldPosition(v); p = v.clone().project(camera); out.pan = [Math.round((p.x * 0.5 + 0.5) * innerWidth), Math.round((-p.y * 0.5 + 0.5) * innerHeight)]; } if (cutscene.burger && cutscene.burger.visible) { cutscene.burger.getWorldPosition(v); p = v.clone().project(camera); out.burger = [Math.round((p.x * 0.5 + 0.5) * innerWidth), Math.round((-p.y * 0.5 + 0.5) * innerHeight)]; out.burgerY = +cutscene.burger.position.y.toFixed(2); } } catch (e) {} out.cam = camera.position.toArray().map(x => +x.toFixed(2)); return out; },
    emoteUi(){ const b = document.querySelector('.tl-emotes'); const cr = document.querySelector('#chatPanel .chat-emotes'); const r = cr ? cr.getBoundingClientRect() : null; return { oldSpan: !!b, chatEmotes: cr ? cr.querySelectorAll('[data-v79emote]').length : 0, inChat: !!(cr && cr.closest('#chatPanel')), chatOpen: document.body ? ($('#chatDock') ? $('#chatDock').dataset.open === '1' : false) : false, visible: !!(r && r.width > 0 && getComputedStyle(cr).display !== 'none'), rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null }; },
    overlapAudit80(){ const bb = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.2) return null; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return null; return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height }; }; const hit = (a, b) => a && b && !(a.r <= b.x || a.x >= b.r || a.b <= b.y || a.y >= b.b); const pairs = [['#btnGacha', '#questChip'], ['#btnGacha', '#feastCircle'], ['#btnGacha', '#seasonChip'], ['#btnGacha', '#bossBar'], ['#goalCircle', '#mapBtn'], ['#questChip', '#btnGacha'], ['#chatBtn', '#btnGacha'], ['#feastCircle', '#btnGacha']]; const out = []; pairs.forEach(([a, b]) => { if (hit(bb(a), bb(b))) out.push(a + ' x ' + b); }); const circles = ['#storyBtn', '#chatBtn', '#goalCircle', '#dailyCircle', '#comboCircle', '#feastCircle'].map(s => bb(s)); const rows = circles.filter(Boolean).map(c => Math.round(c.y)); return { overlaps: out, gacha: bb('#btnGacha'), circles, rowCount: new Set(rows).size, emoteSpan: !!document.querySelector('.tl-emotes') }; },
    saveInfo(){ return { key: SAVE_KEY, version: GAME.saveVersion, has16: !!localStorage.getItem('treasure-cook-v16-save'), has15: !!localStorage.getItem('treasure-cook-v15-save'), crops: Object.keys(GAME.crops) }; }
  }
};

window.addEventListener('DOMContentLoaded', boot);
if (document.readyState !== 'loading') boot();
})();
