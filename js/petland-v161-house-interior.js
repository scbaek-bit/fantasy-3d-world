/* 🏠 펫 월드 v161 병렬 3 — 마이홈 3D 실내 구경 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   제보 #44184: "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
   · MyHomeVisit 카드(내 집 · 친구 집 · 마을 주민 · 빈 집)에 `🚪 집 안 구경하기` 버튼 →
     클릭하면 그 집만의 3D 로우폴리 실내(마루 · 벽지 · 창문 · 커튼 · 러그 · 소파 · 침대 · 테이블 · 책장 · 화분 ·
     스탠드 · 주인 펫 인형)를 독립 캔버스로 띄운다. 위쪽 `🚪 집 밖으로 나가기` · Escape 로 안전 종료.
   · 주민별 고유 테마 8종(집 터 roof/accent/wall 색과 연동 · 내 집 지붕/보석 색 변경도 즉시 반영)
   · 카메라 둘러보기 — 화면 드래그(좌우 회전 · 상하 시선) · 휠(확대/축소) · ⟲/⟳ 버튼 · 가만히 두면 천천히 자동 회전.
     벽 3면은 카메라가 바깥으로 돌아가면 자동으로 숨겨지는 돌하우스 컷어웨이(집 안이 가리지 않는다).
   · Three.js 프로시저럴 저폴리 3D — Box · Cylinder · Cone · Icosahedron · Sphere 5종 공유 지오메트리 + 공유 Lambert 재질.
     평면 링/스프라이트/캔버스 텍스처 0 · 무작위 난수 0(결정적).
   · GPU 누수 0 — 닫을 때 모든 지오메트리 · 재질 dispose() + renderer.dispose() + forceContextLoss() + rAF 취소.
   · 3D 를 켤 수 없는 환경(WebGL 없음 · jsdom)에서는 안내 문구와 함께 `집 밖으로 나가기` 만 동작(무해).
   · 기존 방명록/하트/간식 기능은 MyHomeVisit 에 그대로 보존 — 카드는 닫지 않고 실내 오버레이만 위에 겹친다.
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 공개 API — window.HouseInterior (별칭 CPL.HouseInterior · CPL.V161HouseInterior)
        open(target) · close() · isOpen() · stats() · resolveView(target) · themeFor(view)
        buildInterior(THREE, view, theme?) → { group, geos, mats, meshes, kinds, doll, walls, theme, pet }
        setOrbit(az, el, dist) · orbitDelta(dx, dy) · zoomBy(dy) · rotateBy(daz)
        installCss() · ensureDom() · boot() · _state
   ■ CSS — js 가 <link id="v161-house-interior-css"> 를 자동 주입(index.html <link> 미추가 · ?v=161)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 161;
var NAME = 'HouseInterior';
var STYLE_ID = 'v161-house-interior-css';
var CSS_HREF = 'style-v161-house-interior.css?v=161';
var OPEN_LABEL = '🚪 집 안 구경하기';
var EXIT_LABEL = '🚪 집 밖으로 나가기';
var Z_INDEX = 130;

/* ================================================================ 0) 집 테마 8종 (VillageExpand PLOT_DEFS 와 1:1) */
var THEMES = {
  'home-1': { ko: '해님 언덕',   wall: '#FFF1D6', roof: '#D9534F', accent: '#FFD45E', floor: '#C99A62', floor2: '#B88752' },
  'home-2': { ko: '꽃바람 언덕', wall: '#FFE4D2', roof: '#2E9E8F', accent: '#FF9A5C', floor: '#C79A6B', floor2: '#B48755' },
  'home-3': { ko: '노을 언덕',   wall: '#E6F0FF', roof: '#3F6FB5', accent: '#8FD3FF', floor: '#C2946A', floor2: '#AE8255' },
  'home-4': { ko: '달빛 언덕',   wall: '#F0E8FF', roof: '#6B4FA8', accent: '#C8A2FF', floor: '#BC9569', floor2: '#A88155' },
  'home-5': { ko: '솔바람 언덕', wall: '#E8F5E0', roof: '#3E8E5A', accent: '#9BE07A', floor: '#C79A62', floor2: '#B38652' },
  'home-6': { ko: '별빛 언덕',   wall: '#FFF3D8', roof: '#E08A2E', accent: '#FFD45E', floor: '#C99A66', floor2: '#B48551' },
  'home-7': { ko: '이끼 언덕',   wall: '#E9F7F2', roof: '#B5527A', accent: '#FF7FA8', floor: '#BF9468', floor2: '#AA8055' },
  'home-8': { ko: '구름 언덕',   wall: '#E4F4FF', roof: '#4A9AC7', accent: '#63C7F5', floor: '#C39770', floor2: '#AE845B' }
};
var PLOT_FALLBACK = [
  ['home-1', '해님 언덕'], ['home-2', '꽃바람 언덕'], ['home-3', '노을 언덕'], ['home-4', '달빛 언덕'],
  ['home-5', '솔바람 언덕'], ['home-6', '별빛 언덕'], ['home-7', '이끼 언덕'], ['home-8', '구름 언덕']
];
var PET_STYLE = {
  dog:     { body: '#C98D5A', belly: '#F3D9B8', ear: '#8B5A2B', earType: 'flop' },
  cat:     { body: '#F0A35E', belly: '#FFE4C4', ear: '#C77A3A', earType: 'point' },
  bunny:   { body: '#F5EAE0', belly: '#FFFFFF', ear: '#E9C9C0', earType: 'long' },
  chick:   { body: '#FFE066', belly: '#FFF3B0', ear: '#FFB020', earType: 'tuft' },
  pig:     { body: '#F4A6B8', belly: '#FFD4DE', ear: '#E07A93', earType: 'point' },
  fox:     { body: '#E8843C', belly: '#FFE4C4', ear: '#8A4A1C', earType: 'point' },
  penguin: { body: '#3B4A5A', belly: '#FFFFFF', ear: '#2A3542', earType: 'flop' },
  rabbit:  { body: '#F5EAE0', belly: '#FFFFFF', ear: '#E9C9C0', earType: 'long' }
};
var KIND_KO = { me: '내 집', peer: '친구 집', villager: '마을 주민', empty: '빈 집' };

var state = {
  booted: false, css: false, dom: false, open: false, id: null, view: null, theme: null,
  overlay: null, stage: null, canvas: null, nameEl: null, subEl: null, fallbackEl: null,
  renderer: null, scene: null, cam: null, res: null, gl: false,
  raf: 0, lastT: 0, t: 0, frames: 0, renders: 0,
  az: 0.32, el: 0.92, dist: 10.6, dragging: false, dragId: null, lastX: 0, lastY: 0, manualAt: -1e9,
  size: { w: 0, h: 0 },
  builds: 0, opens: 0, closes: 0, disposes: 0,
  geosCreated: 0, geosDisposed: 0, matsCreated: 0, matsDisposed: 0,
  errors: []
};

/* ================================================================ 1) 색 · 문자열 헬퍼 */
function numToCss(n) {
  if (typeof n !== 'number' || !isFinite(n)) return null;
  return '#' + ('000000' + ((n >>> 0) & 0xFFFFFF).toString(16)).slice(-6).toUpperCase();
}
function validHex(c) { return typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c); }
function cssHex(c) { return validHex(c) ? c.toUpperCase() : null; }
function hexToNum(c, def) {
  if (typeof c === 'number' && isFinite(c)) return c >>> 0;
  if (typeof c === 'string') {
    var s = c.replace('#', '').trim();
    if (/^[0-9a-fA-F]{6}$/.test(s)) return parseInt(s, 16);
  }
  return def == null ? 0xFFFFFF : def;
}
function mixCss(a, b, t) {
  var A = hexToNum(a, 0xFFFFFF), B = hexToNum(b, 0xFFFFFF), k = Math.max(0, Math.min(1, +t || 0));
  var r = Math.round(((A >> 16) & 255) * (1 - k) + ((B >> 16) & 255) * k);
  var g = Math.round(((A >> 8) & 255) * (1 - k) + ((B >> 8) & 255) * k);
  var bl = Math.round((A & 255) * (1 - k) + (B & 255) * k);
  return '#' + ('000000' + ((r << 16) | (g << 8) | bl).toString(16)).slice(-6).toUpperCase();
}
function nowMs() {
  try { return (root.performance && typeof root.performance.now === 'function') ? root.performance.now() : Date.now(); }
  catch (e) { return Date.now(); }
}
function sfx(name) {
  try {
    var S = root.SfxJuice || (D && D.SfxJuice) || null;
    if (S && typeof S[name] === 'function') { S[name](); return true; }
  } catch (e) {}
  return false;
}
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ================================================================ 2) 테마 · 집 해석 */
function themeFor(view) {
  var v = view || {};
  var base = THEMES[v.id] || THEMES['home-' + ((((+v.index || 0) % 8) + 8) % 8 + 1)] || THEMES['home-1'];
  var wall = cssHex(v.wall) || base.wall;
  var roof = cssHex(v.roof) || base.roof;
  var accent = cssHex(v.accent) || base.accent;
  return {
    id: v.id || base.id || 'home-1', ko: base.ko || '',
    wall: wall, roof: roof, accent: accent,
    floor: base.floor, floor2: base.floor2,
    trim: mixCss(roof, '#3B2A1E', 0.55),
    sofa: mixCss(roof, '#FFFFFF', 0.42),
    curtain: roof, blanket: roof, rug: accent, rug2: roof
  };
}
function fromMyHomeView(v) {
  return {
    id: String(v.id), index: v.index != null ? v.index : 0, ko: v.ko || '',
    kind: v.kind || 'empty', owner: v.owner || '', name: v.name || v.ko || '우리 집',
    title: v.title || (v.kind === 'me' ? ((v.name || v.ko || '우리 집') + ' · 내 집') : (v.owner ? (v.owner + '님의 집') : (v.ko || '우리 집'))),
    roof: cssHex(v.roof), accent: cssHex(v.gem) || cssHex(v.accent), wall: cssHex(v.wall),
    pet: v.pet || null, petKo: v.petKo || ''
  };
}
function resolveView(target) {
  try {
    var MH = root.MyHomeVisit || D.MyHomeVisit || D.V152MyHomeVisit;
    if (MH && typeof MH.getView === 'function') {
      var v = MH.getView(target);
      if (v && v.id) return fromMyHomeView(v);
    }
  } catch (e) {}
  try {
    var VE = root.VillageExpand || D.VillageExpand || D.V152VillageExpand;
    if (VE && Array.isArray(VE.plots) && VE.plots.length) {
      var t = target, p = null, i;
      if (typeof t === 'string') { for (i = 0; i < VE.plots.length; i++) if (String(VE.plots[i].id) === t) { p = VE.plots[i]; break; } }
      else if (typeof t === 'number' && isFinite(t)) p = VE.plots[Math.floor(t)] || null;
      else if (t && typeof t === 'object') {
        if (t.id != null) return resolveView(String(t.id));
        if (t.index != null) return resolveView(t.index);
      }
      if (p) {
        var r = p.resident || {}, idx = p.index != null ? p.index : 0;
        var base = THEMES[p.id] || {};
        return {
          id: String(p.id), index: idx, ko: p.ko || base.ko || '', kind: r.kind || 'empty',
          owner: r.name || '', name: p.ko || base.ko || '우리 집',
          title: r.kind === 'me' ? ((p.ko || '우리 집') + ' · 내 집') : (r.name ? (r.name + '님의 집') : (p.ko || '우리 집')),
          roof: numToCss(p.roof), accent: numToCss(p.accent), wall: numToCss(p.wall),
          pet: r.pet || null, petKo: r.petKo || ''
        };
      }
      return null;
    }
  } catch (e) {}
  /* 내장 8채 폴백 (단독 실행 · 문서 없는 vm) */
  var id = null, idx = -1;
  if (typeof target === 'string') { for (var k = 0; k < PLOT_FALLBACK.length; k++) if (PLOT_FALLBACK[k][0] === target) { idx = k; id = target; break; } }
  else if (typeof target === 'number' && isFinite(target)) { idx = Math.floor(target); if (idx >= 0 && idx < PLOT_FALLBACK.length) id = PLOT_FALLBACK[idx][0]; }
  else if (target && typeof target === 'object') { if (target.id != null) return resolveView(String(target.id)); if (target.index != null) return resolveView(target.index); }
  if (id == null) return null;
  var fb = PLOT_FALLBACK[idx], th = THEMES[fb[0]];
  return { id: fb[0], index: idx, ko: fb[1], kind: idx === 0 ? 'me' : 'empty', owner: '', name: fb[1], title: idx === 0 ? (fb[1] + ' · 내 집') : fb[1], roof: th.roof, accent: th.accent, wall: th.wall, pet: idx === 0 ? 'dog' : null, petKo: '' };
}

/* ================================================================ 3) 로우폴리 3D 실내 빌더 (순수 · THREE 만 사용) */
function buildInterior(T, view, theme) {
  theme = theme || themeFor(view);
  var res = {
    group: new T.Group(), geos: [], mats: [], matCache: {}, meshes: 0, kinds: {},
    theme: theme, view: view, pet: (view && view.pet) || 'dog', doll: null, walls: {}, lampBulb: null,
    room: { w: 9.6, d: 7.6, h: 3.2 }
  };
  res.group.name = 'HouseInterior_' + ((view && view.id) || 'home');
  var unit = {
    box: new T.BoxGeometry(1, 1, 1),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    cyl6: new T.CylinderGeometry(0.5, 0.5, 1, 6),
    cone4: new T.ConeGeometry(0.5, 1, 4),
    cone8: new T.ConeGeometry(0.5, 1, 8),
    ico: new T.IcosahedronGeometry(0.5, 0),
    sph: new T.SphereGeometry(0.5, 8, 6)
  };
  for (var uk in unit) res.geos.push(unit[uk]);

  function matOf(colorCss, opt) {
    var key = String(colorCss) + (opt ? ('|' + (opt.emissive || '') + '|' + (opt.ei == null ? '' : opt.ei)) : '');
    if (res.matCache[key]) return res.matCache[key];
    var mo = { color: hexToNum(colorCss, 0xFFFFFF), flatShading: true };
    if (opt && opt.emissive != null) { mo.emissive = hexToNum(opt.emissive, 0x000000); mo.emissiveIntensity = opt.ei == null ? 0.7 : opt.ei; }
    var m = new T.MeshLambertMaterial(mo);
    res.matCache[key] = m; res.mats.push(m);
    return m;
  }
  function add(kind, geo, color, x, y, z, sx, sy, sz, ry, opt, parent) {
    var mesh = new T.Mesh(unit[geo], matOf(color, opt));
    mesh.name = 'v161hi_' + kind + '_' + res.meshes;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    if (ry) mesh.rotation.y = ry;
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData.v161hi = kind;
    (parent || res.group).add(mesh);
    res.meshes++; res.kinds[kind] = (res.kinds[kind] || 0) + 1;
    return mesh;
  }

  /* ---- ① 마루 (바닥 + 마루 판자 11장) ---- */
  add('floor', 'box', theme.floor, 0, -0.12, 0, 9.6, 0.24, 7.6);
  for (var fp = 0; fp < 11; fp++) {
    add('plank', 'box', fp % 2 ? theme.floor2 : theme.floor, -4.5 + fp * 0.9, 0.015, 0, 0.86, 0.03, 7.38);
  }

  /* ---- ② 벽 3면 (돌하우스 컷어웨이 그룹) — 벽지 + 아랫도리 + 벽지 줄무늬 ---- */
  var wBack = new T.Group(); wBack.name = 'v161hi_wall_back';
  add('wall', 'box', theme.wall, 0, 1.6, -3.8, 9.6, 3.2, 0.24, 0, null, wBack);
  add('wainscot', 'box', theme.trim, 0, 0.42, -3.66, 9.6, 0.84, 0.12, 0, null, wBack);
  add('baseboard', 'box', theme.trim, 0, 0.07, -3.55, 9.5, 0.14, 0.1, 0, null, wBack);
  var stripeX = [-3.75, -3.05, -0.15, 0.6, 1.3, 2.0];
  for (var st = 0; st < stripeX.length; st++) add('wallStripe', 'box', theme.accent, stripeX[st], 2.12, -3.66, 0.16, 1.86, 0.05, 0, null, wBack);
  res.group.add(wBack); res.walls.back = wBack;

  var wLeft = new T.Group(); wLeft.name = 'v161hi_wall_left';
  add('wall', 'box', theme.wall, -4.8, 1.6, 0, 0.24, 3.2, 7.6, 0, null, wLeft);
  add('wainscot', 'box', theme.trim, -4.66, 0.42, 0, 0.12, 0.84, 7.6, 0, null, wLeft);
  add('baseboard', 'box', theme.trim, -4.55, 0.07, 0, 0.1, 0.14, 7.5, 0, null, wLeft);
  add('windowFrame', 'box', theme.trim, -4.65, 1.95, 1.6, 0.16, 1.5, 1.75, 0, null, wLeft);
  add('windowGlass', 'box', '#BFE9FF', -4.56, 1.95, 1.6, 0.06, 1.2, 1.44, 0, { emissive: '#7FD4FF', ei: 0.55 }, wLeft);
  add('windowBar', 'box', theme.trim, -4.52, 1.95, 1.6, 0.05, 0.08, 1.44, 0, null, wLeft);
  add('windowBar', 'box', theme.trim, -4.52, 1.95, 1.6, 0.05, 1.2, 0.08, 0, null, wLeft);
  add('windowSill', 'box', '#FFFFFF', -4.5, 1.2, 1.6, 0.26, 0.1, 1.95, 0, null, wLeft);
  res.group.add(wLeft); res.walls.left = wLeft;

  var wRight = new T.Group(); wRight.name = 'v161hi_wall_right';
  add('wall', 'box', theme.wall, 4.8, 1.6, 0, 0.24, 3.2, 7.6, 0, null, wRight);
  add('wainscot', 'box', theme.trim, 4.66, 0.42, 0, 0.12, 0.84, 7.6, 0, null, wRight);
  add('baseboard', 'box', theme.trim, 4.55, 0.07, 0, 0.1, 0.14, 7.5, 0, null, wRight);
  add('pictureFrame', 'box', theme.trim, 4.65, 2.05, -1.4, 0.14, 1.05, 1.25, 0, null, wRight);
  add('picture', 'box', '#8FD3FF', 4.56, 2.05, -1.4, 0.06, 0.86, 1.06, 0, null, wRight);
  add('picture', 'box', theme.accent, 4.54, 1.86, -1.4, 0.08, 0.42, 0.86, 0, null, wRight);
  add('pictureFrame', 'box', theme.trim, 4.65, 2.15, 0.9, 0.14, 1.15, 1.0, 0, null, wRight);
  add('picture', 'box', theme.roof, 4.56, 2.15, 0.9, 0.06, 0.96, 0.8, 0, null, wRight);
  res.group.add(wRight); res.walls.right = wRight;

  /* ---- ③ 창문 (뒷벽 · 커튼 · 햇살 · 구름) ---- */
  add('windowFrame', 'box', theme.trim, -1.5, 1.95, -3.66, 1.95, 1.65, 0.16);
  add('windowGlass', 'box', '#BFE9FF', -1.5, 1.95, -3.56, 1.62, 1.32, 0.06, 0, { emissive: '#7FD4FF', ei: 0.6 });
  add('windowBar', 'box', theme.trim, -1.5, 1.95, -3.52, 0.08, 1.32, 0.05);
  add('windowBar', 'box', theme.trim, -1.5, 1.95, -3.52, 1.62, 0.08, 0.05);
  add('windowSill', 'box', '#FFFFFF', -1.5, 1.09, -3.5, 2.15, 0.12, 0.32);
  add('curtain', 'box', theme.curtain, -2.52, 1.96, -3.48, 0.34, 1.78, 0.1);
  add('curtain', 'box', theme.curtain, -0.48, 1.96, -3.48, 0.34, 1.78, 0.1);
  add('curtainRod', 'box', theme.trim, -1.5, 2.92, -3.5, 2.6, 0.07, 0.07);
  add('sun', 'ico', '#FFE066', -1.86, 2.32, -3.5, 0.34, 0.34, 0.1, 0, { emissive: '#FFD43B', ei: 0.85 });
  add('cloud', 'box', '#FFFFFF', -1.02, 1.72, -3.5, 0.52, 0.16, 0.05);
  add('cloud', 'box', '#FFFFFF', -0.76, 1.63, -3.5, 0.34, 0.14, 0.05);

  /* ---- ④ 문 (뒷벽 오른쪽) · 발매트 · 현관 소품 ---- */
  add('doorFrame', 'box', theme.trim, 3.1, 1.18, -3.66, 1.32, 2.38, 0.18);
  add('door', 'box', '#8A5A32', 3.1, 1.05, -3.56, 1.04, 2.08, 0.12);
  add('doorPanel', 'box', theme.roof, 3.1, 1.56, -3.49, 0.7, 0.72, 0.05);
  add('doorPanel', 'box', theme.roof, 3.1, 0.6, -3.49, 0.7, 0.72, 0.05);
  add('doorknob', 'ico', '#FFD45E', 3.46, 1.06, -3.44, 0.13, 0.13, 0.13);
  add('doormat', 'box', theme.accent, 3.1, 0.045, -2.85, 1.25, 0.04, 0.55);
  add('pictureFrame', 'box', theme.trim, -3.4, 2.15, -3.66, 0.95, 1.1, 0.12);
  add('picture', 'box', '#8FD3FF', -3.4, 2.15, -3.58, 0.75, 0.9, 0.05);
  add('picture', 'box', theme.accent, -3.4, 2.0, -3.55, 0.6, 0.35, 0.04);

  /* ---- ⑤ 러그 (바닥 원형 3겹) ---- */
  add('rug', 'cyl', theme.rug, 0, 0.05, 0.7, 4.2, 0.05, 4.2);
  add('rugRing', 'cyl', theme.rug2, 0, 0.07, 0.7, 3.1, 0.04, 3.1);
  add('rugCenter', 'cyl', theme.accent, 0, 0.09, 0.7, 1.9, 0.035, 1.9);

  /* ---- ⑥ 소파 (왼쪽 뒤) — 등받이·팔걸이·쿠션·던지기 베개 ---- */
  add('sofa', 'box', theme.sofa, -2.35, 0.42, -1.35, 2.45, 0.55, 1.0);
  add('sofaBack', 'box', theme.sofa, -2.35, 0.96, -1.78, 2.45, 0.86, 0.28);
  add('sofaArm', 'box', theme.sofa, -3.5, 0.66, -1.35, 0.26, 0.7, 1.0);
  add('sofaArm', 'box', theme.sofa, -1.2, 0.66, -1.35, 0.26, 0.7, 1.0);
  add('sofaCushion', 'box', mixCss(theme.sofa, '#FFFFFF', 0.35), -2.9, 0.78, -1.28, 0.95, 0.2, 0.78);
  add('sofaCushion', 'box', mixCss(theme.sofa, '#FFFFFF', 0.35), -1.8, 0.78, -1.28, 0.95, 0.2, 0.78);
  add('sofaLeg', 'box', '#7A5230', -3.45, 0.1, -1.78, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', '#7A5230', -1.25, 0.1, -1.78, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', '#7A5230', -3.45, 0.1, -0.92, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', '#7A5230', -1.25, 0.1, -0.92, 0.12, 0.2, 0.12);
  add('pillow', 'box', theme.roof, -3.0, 1.04, -1.6, 0.46, 0.46, 0.15);
  add('pillow', 'box', theme.accent, -1.62, 1.04, -1.6, 0.46, 0.46, 0.15);

  /* ---- ⑦ 침대 (오른쪽 뒤) — 프레임·헤드보드·매트리스·이불·베개 ---- */
  add('bedFrame', 'box', '#8A5A32', 2.6, 0.28, -2.05, 1.95, 0.34, 2.6);
  add('headboard', 'box', '#8A5A32', 2.6, 0.85, -3.38, 2.05, 1.1, 0.16);
  add('bedLeg', 'box', '#6E4B2E', 1.72, 0.09, -3.2, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', '#6E4B2E', 3.48, 0.09, -3.2, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', '#6E4B2E', 1.72, 0.09, -0.92, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', '#6E4B2E', 3.48, 0.09, -0.92, 0.14, 0.18, 0.14);
  add('mattress', 'box', '#FFF8EC', 2.6, 0.52, -2.05, 1.7, 0.26, 2.4);
  add('blanket', 'box', theme.blanket, 2.6, 0.67, -1.72, 1.74, 0.14, 1.35);
  add('blanketFold', 'box', theme.accent, 2.6, 0.745, -1.08, 1.74, 0.06, 0.18);
  add('pillow', 'box', '#FFFFFF', 2.6, 0.72, -3.02, 0.8, 0.18, 0.44);
  add('pillow', 'box', theme.accent, 2.15, 0.7, -2.72, 0.5, 0.15, 0.3);

  /* ---- ⑧ 테이블 · 의자 · 찻주전자 · 컵 ---- */
  add('tableTop', 'cyl6', '#A9743F', 1.35, 0.92, 1.05, 1.7, 0.12, 1.7);
  add('tableLeg', 'cyl', '#8A5A32', 1.35, 0.46, 1.05, 0.18, 0.9, 0.18);
  add('tableBase', 'cyl6', '#8A5A32', 1.35, 0.06, 1.05, 0.95, 0.1, 0.95);
  add('teapot', 'ico', theme.accent, 1.2, 1.12, 1.0, 0.36, 0.32, 0.36);
  add('teapotLid', 'ico', '#FFF3B0', 1.2, 1.32, 1.0, 0.14, 0.12, 0.14);
  add('teapotSpout', 'cone4', theme.accent, 1.5, 1.16, 1.0, 0.12, 0.26, 0.12);
  add('cup', 'cyl', '#FFFFFF', 0.92, 1.03, 1.3, 0.2, 0.16, 0.2);
  add('cup', 'cyl', '#FFFFFF', 1.58, 1.03, 1.42, 0.2, 0.16, 0.2);
  add('plate', 'cyl', '#FFFFFF', 1.02, 1.0, 1.56, 0.5, 0.04, 0.5);
  add('chairSeat', 'box', '#B07A45', 0.2, 0.55, 1.3, 0.55, 0.1, 0.55);
  add('chairBack', 'box', '#B07A45', 0.2, 0.9, 1.58, 0.55, 0.62, 0.1);
  add('chairLeg', 'box', '#8A5A32', -0.02, 0.26, 1.08, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', '#8A5A32', 0.42, 0.26, 1.08, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', '#8A5A32', -0.02, 0.26, 1.52, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', '#8A5A32', 0.42, 0.26, 1.52, 0.08, 0.52, 0.08);

  /* ---- ⑨ 책장 (왼쪽 벽) — 책 16권 ---- */
  add('bookshelf', 'box', '#7A5230', -4.4, 1.22, 0.5, 0.5, 2.44, 2.0);
  add('shelfBack', 'box', '#6E4B2E', -4.62, 1.22, 0.5, 0.08, 2.2, 1.84);
  var bookCols = ['#D9534F', '#2E9E8F', '#3F6FB5', '#FFD45E', '#6B4FA8', '#E08A2E', '#3E8E5A', '#FF7FA8'];
  for (var sh = 0; sh < 4; sh++) {
    var shelfY = 0.56 + sh * 0.55;
    add('shelf', 'box', '#9C6B3C', -4.32, shelfY, 0.5, 0.42, 0.07, 1.88);
    for (var bk = 0; bk < 4; bk++) {
      var bh = 0.3 + ((sh + bk) % 3) * 0.06;
      add('book', 'box', bookCols[(sh * 4 + bk) % bookCols.length], -4.28, shelfY + 0.035 + bh / 2, 0.05 + bk * 0.3, 0.3, bh, 0.12);
    }
  }
  add('bookStack', 'box', bookCols[3], -4.26, 2.42, 0.98, 0.34, 0.12, 0.42);

  /* ---- ⑩ 스탠드 · 펜던트 등 · 화분 · 쿠션 · 밥그릇 ---- */
  add('lampPole', 'cyl', '#4A5260', -4.0, 0.95, -2.9, 0.08, 1.9, 0.08);
  add('lampBase', 'cyl', '#4A5260', -4.0, 0.05, -2.9, 0.5, 0.1, 0.5);
  add('lampShade', 'cone8', theme.accent, -4.0, 2.04, -2.9, 0.62, 0.5, 0.62, 0, { emissive: '#FFE9A8', ei: 0.35 });
  res.lampBulb = add('lampBulb', 'ico', '#FFF3B0', -4.0, 1.9, -2.9, 0.22, 0.22, 0.22, 0, { emissive: '#FFE9A8', ei: 0.95 });
  add('pendantCord', 'cyl', '#4A5260', 0.2, 3.08, 0.4, 0.04, 0.5, 0.04);
  add('pendantShade', 'cone8', theme.roof, 0.2, 2.78, 0.4, 0.7, 0.36, 0.7);
  add('pendantBulb', 'ico', '#FFF3B0', 0.2, 2.64, 0.4, 0.22, 0.22, 0.22, 0, { emissive: '#FFE9A8', ei: 0.95 });
  add('pot', 'cyl6', '#C96F4A', -3.85, 0.21, 2.6, 0.62, 0.42, 0.62);
  add('soil', 'cyl6', '#6E4B2E', -3.85, 0.44, 2.6, 0.54, 0.06, 0.54);
  add('leaf', 'ico', '#4C9440', -3.85, 0.78, 2.6, 0.55, 0.5, 0.5);
  add('leaf', 'ico', '#5FA84A', -4.08, 0.9, 2.48, 0.4, 0.36, 0.36);
  add('leaf', 'ico', '#3B8A4A', -3.62, 0.88, 2.74, 0.38, 0.34, 0.34);
  add('leaf', 'ico', '#5FA84A', -3.85, 1.08, 2.6, 0.32, 0.32, 0.32);
  add('cushion', 'cyl', theme.roof, -0.9, 0.1, 1.9, 1.1, 0.16, 1.1);
  add('cushionTop', 'cyl', mixCss(theme.roof, '#FFFFFF', 0.35), -0.9, 0.16, 1.9, 0.9, 0.1, 0.9);
  add('petBowl', 'cyl6', theme.accent, 3.0, 0.06, -2.45, 0.6, 0.12, 0.6);
  add('petBowlInner', 'cyl6', '#FFF8EC', 3.0, 0.1, -2.45, 0.44, 0.06, 0.44);

  /* ---- ⑪ 주인 펫 인형 (대표 펫 종류별 귀 모양 · 테마 스카프) ---- */
  var doll = new T.Group(); doll.name = 'v161hi_petDoll';
  doll.position.set(0.15, 0, 0.35);
  var ps = PET_STYLE[res.pet] || PET_STYLE.dog;
  add('petDollBody', 'ico', ps.body, 0, 0.4, 0, 0.62, 0.72, 0.56, 0, null, doll);
  add('petDollBelly', 'ico', ps.belly, 0, 0.36, 0.16, 0.4, 0.46, 0.32, 0, null, doll);
  add('petDollHead', 'sph', ps.body, 0, 0.95, 0.04, 0.62, 0.58, 0.6, 0, null, doll);
  add('petDollFace', 'ico', ps.belly, 0, 0.9, 0.26, 0.32, 0.26, 0.16, 0, null, doll);
  add('petDollEye', 'ico', '#232B2E', -0.14, 1.0, 0.3, 0.09, 0.1, 0.06, 0, null, doll);
  add('petDollEye', 'ico', '#232B2E', 0.14, 1.0, 0.3, 0.09, 0.1, 0.06, 0, null, doll);
  add('petDollNose', 'ico', '#3A2A22', 0, 0.87, 0.36, 0.08, 0.07, 0.06, 0, null, doll);
  if (ps.earType === 'long') {
    add('petDollEar', 'cone4', ps.ear, -0.18, 1.32, 0.02, 0.16, 0.42, 0.12, 0, null, doll);
    add('petDollEar', 'cone4', ps.ear, 0.18, 1.32, 0.02, 0.16, 0.42, 0.12, 0, null, doll);
  } else if (ps.earType === 'point') {
    add('petDollEar', 'cone4', ps.ear, -0.22, 1.26, 0.02, 0.2, 0.24, 0.14, 0, null, doll);
    add('petDollEar', 'cone4', ps.ear, 0.22, 1.26, 0.02, 0.2, 0.24, 0.14, 0, null, doll);
  } else if (ps.earType === 'tuft') {
    add('petDollEar', 'cone4', ps.ear, 0, 1.3, 0.02, 0.18, 0.2, 0.14, 0, null, doll);
  } else {
    add('petDollEar', 'box', ps.ear, -0.31, 1.02, 0.02, 0.16, 0.34, 0.1, 0, null, doll);
    add('petDollEar', 'box', ps.ear, 0.31, 1.02, 0.02, 0.16, 0.34, 0.1, 0, null, doll);
  }
  add('petDollScarf', 'box', theme.roof, 0, 0.68, 0.02, 0.5, 0.12, 0.4, 0, null, doll);
  add('petDollScarfTail', 'box', theme.roof, 0.2, 0.52, 0.22, 0.14, 0.3, 0.08, 0, null, doll);
  add('petDollTail', 'ico', ps.ear, 0, 0.34, -0.3, 0.2, 0.22, 0.2, 0, null, doll);
  add('petDollFoot', 'ico', ps.belly, -0.2, 0.13, 0.2, 0.2, 0.16, 0.24, 0, null, doll);
  add('petDollFoot', 'ico', ps.belly, 0.2, 0.13, 0.2, 0.2, 0.16, 0.24, 0, null, doll);
  res.group.add(doll);
  res.doll = doll;
  res.dollBaseY = 0;

  return res;
}

/* ================================================================ 4) CSS · DOM */
function installCss() {
  var doc = root.document; if (!doc) return false;
  if (doc.getElementById && doc.getElementById(STYLE_ID)) { state.css = true; return true; }
  try {
    var link = doc.createElement('link');
    link.id = STYLE_ID; link.rel = 'stylesheet'; link.href = CSS_HREF;
    link.setAttribute('data-v161hi', '1');
    var host = doc.head || doc.documentElement || doc.body;
    if (!host) return false;
    host.appendChild(link);
    state.css = true;
    return true;
  } catch (e) { return false; }
}
function overlayMarkup() {
  return '<div class="v161hi-stage">' +
    '<canvas id="v161hiCanvas" class="v161hi-canvas" aria-label="집 안 3D 실내 — 드래그해서 둘러보기"></canvas>' +
    '<div class="v161hi-sky" aria-hidden="true"></div>' +
    '<header class="v161hi-top">' +
      '<span class="v161hi-badge"><span class="v161hi-badge-ico" aria-hidden="true">🏠</span><b id="v161hiName">우리 집</b><em id="v161hiSub"></em></span>' +
      '<button type="button" class="v161hi-exit" id="v161hiExit" data-v161hi-act="exit" aria-label="집 밖으로 나가기">' + EXIT_LABEL + '</button>' +
    '</header>' +
    '<div class="v161hi-hint" aria-hidden="true">드래그해서 집 안을 빙글빙글 둘러보세요!</div>' +
    '<div class="v161hi-ctrl">' +
      '<button type="button" class="v161hi-cbtn" data-v161hi-act="rot-l" aria-label="왼쪽으로 돌기">⟲</button>' +
      '<button type="button" class="v161hi-cbtn" data-v161hi-act="rot-r" aria-label="오른쪽으로 돌기">⟳</button>' +
    '</div>' +
    '<div class="v161hi-fallback" id="v161hiFallback">이 기기에서는 3D 실내를 표시할 수 없어요. 🚪 집 밖으로 나가기로 돌아가세요.</div>' +
  '</div>';
}
function ensureDom() {
  var doc = root.document; if (!doc || !doc.body) return false;
  if (state.dom && state.overlay && state.overlay.parentNode === doc.body) return true;
  var ov = (doc.getElementById && doc.getElementById('v161HouseInterior')) || null;
  if (!ov) {
    ov = doc.createElement('div');
    ov.id = 'v161HouseInterior';
    ov.className = 'v9-modal v161hi';
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = overlayMarkup();
    doc.body.appendChild(ov);
    ov.addEventListener('click', onOverlayClick);
  }
  state.overlay = ov;
  state.stage = ov.querySelector ? ov.querySelector('.v161hi-stage') : null;
  state.canvas = ov.querySelector ? ov.querySelector('#v161hiCanvas') : null;
  state.nameEl = ov.querySelector ? ov.querySelector('#v161hiName') : null;
  state.subEl = ov.querySelector ? ov.querySelector('#v161hiSub') : null;
  state.fallbackEl = ov.querySelector ? ov.querySelector('#v161hiFallback') : null;
  if (state.canvas) {
    state.canvas.addEventListener('pointerdown', onPointerDown);
    state.canvas.addEventListener('pointermove', onPointerMove);
    state.canvas.addEventListener('pointerup', onPointerUp);
    state.canvas.addEventListener('pointercancel', onPointerUp);
    try { state.canvas.addEventListener('wheel', onWheel, { passive: false }); } catch (e) { state.canvas.addEventListener('wheel', onWheel); }
  }
  try {
    if (!ensureDom.__key && doc.addEventListener) { doc.addEventListener('keydown', onKey); ensureDom.__key = true; }
    if (!ensureDom.__rs && root.addEventListener) { root.addEventListener('resize', onResize); ensureDom.__rs = true; }
  } catch (e) {}
  state.dom = true;
  return true;
}

/* ================================================================ 5) 입력 · 카메라 */
function onOverlayClick(e) {
  var t = (e && e.target && e.target.closest) ? e.target.closest('[data-v161hi-act]') : null;
  if (!t) return;
  var act = t.getAttribute('data-v161hi-act');
  if (e && e.preventDefault) e.preventDefault();
  sfx('uiClick');
  if (act === 'exit') { close(); return; }
  if (act === 'rot-l') rotateBy(0.72);
  else if (act === 'rot-r') rotateBy(-0.72);
}
function onKey(e) {
  if (!state.open) return;
  if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) {
    if (e.preventDefault) e.preventDefault();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    close();
  }
}
function onResize() { if (state.open) { resize(); render(); } }
function onPointerDown(e) {
  if (!state.open) return;
  state.dragging = true;
  try { state.dragId = e.pointerId; } catch (er) {}
  state.lastX = e.clientX || 0; state.lastY = e.clientY || 0;
  state.manualAt = nowMs();
  try { if (state.canvas && state.canvas.setPointerCapture && e.pointerId != null) state.canvas.setPointerCapture(e.pointerId); } catch (er) {}
}
function onPointerMove(e) {
  if (!state.dragging || !state.open) return;
  var x = e.clientX || 0, y = e.clientY || 0;
  orbitDelta(x - state.lastX, y - state.lastY);
  state.lastX = x; state.lastY = y;
  if (e.preventDefault) e.preventDefault();
}
function onPointerUp() { state.dragging = false; state.manualAt = nowMs(); }
function onWheel(e) {
  if (!state.open) return;
  if (e.preventDefault) e.preventDefault();
  zoomBy((e.deltaY || 0) * 0.6);
  state.manualAt = nowMs();
}
function applyOrbit() {
  var cam = state.cam; if (!cam) return false;
  var ce = Math.cos(state.el);
  cam.position.set(Math.sin(state.az) * ce * state.dist, 1.1 + Math.sin(state.el) * state.dist, Math.cos(state.az) * ce * state.dist);
  cam.lookAt(0, 1.05, -0.25);
  var w = state.res && state.res.walls;
  if (w) {
    if (w.back) w.back.visible = cam.position.z > -3.45;
    if (w.left) w.left.visible = cam.position.x > -4.45;
    if (w.right) w.right.visible = cam.position.x < 4.45;
  }
  return true;
}
function setOrbit(az, el, dist) {
  if (typeof az === 'number' && isFinite(az)) state.az = az;
  if (typeof el === 'number' && isFinite(el)) state.el = Math.max(0.42, Math.min(1.34, el));
  if (typeof dist === 'number' && isFinite(dist)) state.dist = Math.max(7.6, Math.min(19.5, dist));
  state.manualAt = nowMs();
  applyOrbit(); render();
  return { az: state.az, el: state.el, dist: state.dist };
}
function orbitDelta(dx, dy) {
  return setOrbit(state.az - (+dx || 0) * 0.0055, state.el + (+dy || 0) * 0.0035, state.dist);
}
function zoomBy(dy) { return setOrbit(state.az, state.el, state.dist + (+dy || 0) * 0.01); }
function rotateBy(r) { return setOrbit(state.az + (+r || 0), state.el, state.dist); }

/* ================================================================ 6) 렌더러 · 루프 · 정리 */
function ensureRenderer() {
  if (state.renderer) return true;
  var T = root.THREE; if (!T || !state.canvas) return false;
  try {
    var r = new T.WebGLRenderer({ canvas: state.canvas, antialias: true, alpha: false, powerPreference: 'default' });
    r.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    try { r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.06; } catch (e) {}
    state.renderer = r;
    return true;
  } catch (e) {
    state.renderer = null;
    state.errors.push('renderer:' + String(e && e.message || e));
    return false;
  }
}
function resize() {
  var w = 0, h = 0;
  try {
    var el = state.stage || state.overlay;
    w = (el && el.clientWidth) || root.innerWidth || 390;
    h = (el && el.clientHeight) || root.innerHeight || 844;
  } catch (e) { w = 390; h = 844; }
  if (!(w > 0)) w = 390; if (!(h > 0)) h = 844;
  state.size = { w: w, h: h };
  if (state.renderer) {
    try { state.renderer.setSize(w, h, false); } catch (e) {}
  }
  if (state.cam) {
    var aspect = w / h;
    state.cam.aspect = aspect;
    /* 세로 화면(폰)은 화각을 넓혀 집 전체가 화면 폭에 들어오게 — 가로는 52도 유지 */
    state.cam.fov = aspect < 0.8 ? 62 : 52;
    state.cam.updateProjectionMatrix();
  }
  return state.size;
}
/* v161: 화면 비율에 맞춘 기본 구도 — 세로(폰)는 3/4 측면 구도(az≈77°) + 넓은 화각으로 집 전체를 담는다 */
function fitDistance() {
  var aspect = (state.size.w / state.size.h) || 0.46;
  var fov = state.cam ? state.cam.fov : 52;
  var halfW = 4.8 * Math.abs(Math.cos(state.az)) + 3.8 * Math.abs(Math.sin(state.az)) + 0.55;
  var need = halfW / (Math.tan(fov * Math.PI / 360) * Math.max(0.3, aspect));
  return Math.max(8.8, Math.min(19.0, need));
}
function frameDefault() {
  var aspect = (state.size.w / state.size.h) || 0.46;
  if (aspect < 0.8) { state.az = 1.35; state.el = 0.98; }
  else { state.az = 0.32; state.el = 0.92; }
  state.dist = fitDistance();
}
function render() {
  if (!state.renderer || !state.scene || !state.cam) return false;
  try { state.renderer.render(state.scene, state.cam); state.renders++; return true; }
  catch (e) { state.errors.push('render:' + String(e && e.message || e)); return false; }
}
function loop() {
  if (!state.open) return;
  state.raf = root.requestAnimationFrame(loop);
  var t = nowMs();
  var dt = Math.min(0.05, Math.max(0, (t - (state.lastT || t)) / 1000)); state.lastT = t;
  state.t += dt;
  if (!state.dragging && (t - state.manualAt) > 1500) state.az += dt * 0.16;
  if (state.res && state.res.doll) {
    state.res.doll.position.y = Math.sin(state.t * 2.2) * 0.02;
    state.res.doll.rotation.y = Math.sin(state.t * 0.7) * 0.1;
  }
  applyOrbit();
  render();
  state.frames++;
}
function startLoop() {
  stopLoop();
  if (state.gl && state.res && typeof root.requestAnimationFrame === 'function') {
    state.lastT = nowMs();
    state.raf = root.requestAnimationFrame(loop);
  }
}
function stopLoop() {
  if (state.raf) { try { root.cancelAnimationFrame(state.raf); } catch (e) {} state.raf = 0; }
}
function disposeRes() {
  var res = state.res; if (!res) return { geos: 0, mats: 0 };
  var gd = 0, md = 0, i;
  for (i = 0; i < res.geos.length; i++) { try { if (res.geos[i] && typeof res.geos[i].dispose === 'function') { res.geos[i].dispose(); gd++; } } catch (e) {} }
  for (i = 0; i < res.mats.length; i++) { try { if (res.mats[i] && typeof res.mats[i].dispose === 'function') { res.mats[i].dispose(); md++; } } catch (e) {} }
  try { if (res.group && typeof res.group.clear === 'function') res.group.clear(); } catch (e) {}
  state.geosDisposed += gd; state.matsDisposed += md;
  state.res = null;
  return { geos: gd, mats: md };
}
function disposeGL() {
  stopLoop();
  if (state.renderer) {
    try { state.renderer.dispose(); } catch (e) {}
    try { if (typeof state.renderer.forceContextLoss === 'function') state.renderer.forceContextLoss(); } catch (e) {}
    state.renderer = null;
  }
  state.scene = null; state.cam = null; state.gl = false;
}
function showOverlay() {
  var ov = state.overlay; if (!ov) return;
  ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
  ov.classList.toggle('no-gl', !state.gl);
}
function hideOverlay() {
  var ov = state.overlay; if (!ov) return;
  ov.classList.remove('open'); ov.classList.remove('no-gl'); ov.setAttribute('aria-hidden', 'true');
}
function renderHeader(view) {
  if (state.nameEl) state.nameEl.textContent = view.title || view.name || '우리 집';
  if (state.subEl) {
    var k = KIND_KO[view.kind] || '집';
    var who = view.owner || (view.kind === 'me' ? '나' : '');
    var pet = view.petKo || '';
    state.subEl.textContent = k + (who ? ' · ' + who : '') + (pet ? ' · ' + pet : '');
  }
}

/* ================================================================ 7) 열기 · 닫기 */
function open(target) {
  try { installCss(); } catch (e) {}
  try { ensureDom(); } catch (e) {}
  var view = resolveView(target);
  if (!view) return { ok: false, reason: 'unknown' };
  if (state.open && state.id === view.id) {
    showOverlay();
    return { ok: true, id: view.id, index: view.index, reused: true, gl: state.gl, theme: state.theme };
  }
  if (state.open) close(true);
  var T = root.THREE;
  state.view = view; state.id = view.id; state.theme = themeFor(view);
  state.res = null; state.gl = false; state.errors = [];
  state.az = 0.32; state.el = 0.92; state.dist = 10.6; state.t = 0; state.frames = 0;
  if (T) {
    try {
      var res = buildInterior(T, view, state.theme);
      state.res = res;
      state.builds++;
      state.geosCreated += res.geos.length; state.matsCreated += res.mats.length;
      var scene = new T.Scene();
      try { scene.background = new T.Color(0xEFE7D6); } catch (e) {}
      try {
        scene.add(new T.HemisphereLight(0xFFFFFF, 0xB9D6C8, 0.95));
        var dir = new T.DirectionalLight(0xFFF2D8, 0.85); dir.position.set(4, 8, 5); scene.add(dir);
        var fill = new T.DirectionalLight(0xBFE9FF, 0.3); fill.position.set(-5, 4, -3); scene.add(fill);
      } catch (e) {}
      scene.add(res.group);
      state.scene = scene;
      state.cam = new T.PerspectiveCamera(52, 1, 0.1, 60);
      state.gl = ensureRenderer();
    } catch (e) {
      state.errors.push('build:' + String(e && e.message || e));
      state.res = null;
    }
  } else {
    state.errors.push('no-three');
  }
  renderHeader(view);
  state.open = true;
  showOverlay();
  resize();
  if (state.cam) frameDefault();
  applyOrbit();
  render();
  startLoop();
  state.opens++;
  try { sfx('cafeBell'); } catch (e) {}
  return {
    ok: true, id: view.id, index: view.index, kind: view.kind, gl: state.gl,
    theme: state.theme, meshes: state.res ? state.res.meshes : 0,
    geos: state.res ? state.res.geos.length : 0, mats: state.res ? state.res.mats.length : 0
  };
}
function close(silent) {
  var was = state.id;
  var disposed = disposeRes();
  disposeGL();
  state.open = false; state.id = null; state.view = null; state.dragging = false;
  hideOverlay();
  if (was != null) { state.closes++; state.disposes++; if (!silent) { try { sfx('uiClick'); } catch (e) {} } }
  return { ok: true, was: was, disposed: disposed };
}
function isOpen() { return !!state.open; }

/* ================================================================ 8) 통계 · 부팅 · 공개 API */
function stats() {
  return {
    version: VERSION, name: NAME, open: !!state.open, id: state.id, gl: !!state.gl,
    booted: !!state.booted, css: !!state.css, dom: !!state.dom,
    opens: state.opens, closes: state.closes, disposes: state.disposes, builds: state.builds,
    frames: state.frames, renders: state.renders,
    meshes: state.res ? state.res.meshes : 0, kinds: state.res ? state.res.kinds : {},
    geosCreated: state.geosCreated, geosDisposed: state.geosDisposed,
    matsCreated: state.matsCreated, matsDisposed: state.matsDisposed,
    leakedGeos: state.geosCreated - state.geosDisposed, leakedMats: state.matsCreated - state.matsDisposed,
    az: +state.az.toFixed(3), el: +state.el.toFixed(3), dist: +state.dist.toFixed(2),
    size: { w: state.size.w, h: state.size.h }, errors: state.errors.slice(0, 4),
    theme: state.theme, label: { open: OPEN_LABEL, exit: EXIT_LABEL }, zIndex: Z_INDEX
  };
}
function boot() {
  if (state.booted) {
    try { installCss(); ensureDom(); } catch (e) {}
    return true;
  }
  state.booted = true;
  try { installCss(); ensureDom(); } catch (e) {}
  return true;
}

var API = {
  version: VERSION, name: NAME, OPEN_LABEL: OPEN_LABEL, EXIT_LABEL: EXIT_LABEL, Z_INDEX: Z_INDEX,
  ROOM: { w: 9.6, d: 7.6, h: 3.2 },
  THEMES: THEMES, PET_STYLE: PET_STYLE, KIND_KO: KIND_KO,
  mixCss: mixCss, hexToNum: hexToNum, numToCss: numToCss,
  themeFor: themeFor, resolveView: resolveView, buildInterior: buildInterior,
  open: open, close: close, isOpen: isOpen,
  setOrbit: setOrbit, orbitDelta: orbitDelta, zoomBy: zoomBy, rotateBy: rotateBy,
  installCss: installCss, ensureDom: ensureDom, boot: boot, stats: stats,
  _state: state
};
root.HouseInterior = API;
D.HouseInterior = API;
D.V161HouseInterior = API;

/* ---- 자동 부팅 (브라우저에서만 · Node/jsdom 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else { boot(); }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
