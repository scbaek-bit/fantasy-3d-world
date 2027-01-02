/* 🏠 펫 월드 v161 병렬 3 — 마이홈 3D 실내 구경 (독립 모듈 · 기존 파일 무접촉)
   ── v162 병렬 1 리터칭: 하얗게 들뜬 Lambert 과노출 제거 — 본게임 낮 햇살(따뜻한 흰색 방향광 + 맑은 하늘
      반사광 + 전구 포인트라이트 + 실시간 그림자) · 채도 높은 허니/월넛 마루·파스텔 벽지·우드·채도 대비 ·
      펫 인형 호흡/고개 까딱/통통 뛰기 · 안전영역(상태바·내비게이션 바) CSS 여백 보정.
   ────────────────────────────────────────────────────────────────────────────────────────────
   제보 #44184: "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
   · MyHomeVisit 카드(내 집 · 친구 집 · 마을 주민 · 빈 집)에 `🚪 집 안 구경하기` 버튼 →
     클릭하면 그 집만의 3D 로우폴리 실내(마루 · 벽지 · 창문 · 커튼 · 러그 · 소파 · 침대 · 테이블 · 책장 · 화분 ·
     스탠드 · 주인 펫 인형)를 독립 캔버스로 띄운다. 위쪽 `🚪 집 밖으로 나가기` · Escape 로 안전 종료.
   · 주민별 고유 테마 8종(집 터 roof/accent/wall 색과 연동 · 내 집 지붕/보석 색 변경도 즉시 반영)
   · 카메라 둘러보기 — 화면 드래그(좌우 회전 · 상하 시선) · 휠(확대/축소) · ⟲/⟳ 버튼 · 가만히 두면 천천히 자동 회전.
     · v172 (44616): 확대·축소 — 두 손가락 핀치(pointer 거리 변화) + 마우스 휠 + 우하단 +/− 버튼(.v161hi-cbtn 재사용 · camera dist 7.6~19.5 clamp)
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
        setOrbit(az, el, dist) · orbitDelta(dx, dy) · zoomBy(dy) · rotateBy(daz) · zoomFactor(f) · zoomIn() · zoomOut()
        installCss() · ensureDom() · boot() · _state
   ■ CSS — js 가 <link id="v161-house-interior-css"> 를 자동 주입(index.html <link> 미추가 · ?v=174)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 161;
var NAME = 'HouseInterior';
var STYLE_ID = 'v161-house-interior-css';
var CSS_HREF = 'style-v161-house-interior.css?v=174';
var OPEN_LABEL = '🚪 집 안 구경하기';
var EXIT_LABEL = '🚪 집 밖으로 나가기';
var Z_INDEX = 130;

/* ================================================================ 0) 집 테마 8종 (VillageExpand PLOT_DEFS 와 1:1) */
var THEMES = {
  'home-1': { ko: '해님 언덕',   wall: '#FFF1D6', roof: '#D9534F', accent: '#FFD45E', floor: '#E2A258', floor2: '#C9863F' },
  'home-2': { ko: '꽃바람 언덕', wall: '#FFE4D2', roof: '#2E9E8F', accent: '#FF9A5C', floor: '#DDA05E', floor2: '#C28244' },
  'home-3': { ko: '노을 언덕',   wall: '#E6F0FF', roof: '#3F6FB5', accent: '#8FD3FF', floor: '#D99A58', floor2: '#BE7E44' },
  'home-4': { ko: '달빛 언덕',   wall: '#F0E8FF', roof: '#6B4FA8', accent: '#C8A2FF', floor: '#C99468', floor2: '#AD7648' },
  'home-5': { ko: '솔바람 언덕', wall: '#E8F5E0', roof: '#3E8E5A', accent: '#9BE07A', floor: '#D6A35C', floor2: '#B98744' },
  'home-6': { ko: '별빛 언덕',   wall: '#FFF3D8', roof: '#E08A2E', accent: '#FFD45E', floor: '#E5AB60', floor2: '#CC8E46' },
  'home-7': { ko: '이끼 언덕',   wall: '#E9F7F2', roof: '#B5527A', accent: '#FF7FA8', floor: '#CF9E66', floor2: '#B27F48' },
  'home-8': { ko: '구름 언덕',   wall: '#E4F4FF', roof: '#4A9AC7', accent: '#63C7F5', floor: '#DDA968', floor2: '#C18C4C' }
};
var PLOT_FALLBACK = [
  ['home-1', '해님 언덕'], ['home-2', '꽃바람 언덕'], ['home-3', '노을 언덕'], ['home-4', '달빛 언덕'],
  ['home-5', '솔바람 언덕'], ['home-6', '별빛 언덕'], ['home-7', '이끼 언덕'], ['home-8', '구름 언덕']
];
var PET_STYLE = {
  dog:     { body: '#C7834C', belly: '#F5D9B4', ear: '#87532A', earType: 'flop' },
  cat:     { body: '#F29B4C', belly: '#FFE0BA', ear: '#C4712F', earType: 'point' },
  bunny:   { body: '#F3E3D2', belly: '#FFFFFF', ear: '#E6BDB4', earType: 'long' },
  chick:   { body: '#FFD84A', belly: '#FFF0A0', ear: '#FFA51E', earType: 'tuft' },
  pig:     { body: '#F28EA6', belly: '#FFCEDB', ear: '#DB6C88', earType: 'point' },
  fox:     { body: '#E87A2E', belly: '#FFE0BA', ear: '#85451A', earType: 'point' },
  penguin: { body: '#33455A', belly: '#FFFFFF', ear: '#243140', earType: 'flop' },
  rabbit:  { body: '#F3E3D2', belly: '#FFFFFF', ear: '#E6BDB4', earType: 'long' }
};
var KIND_KO = { me: '내 집', peer: '친구 집', villager: '마을 주민', empty: '빈 집' };
/* v172 (44616): 확대·축소 거리 한계 — setOrbit 클램프와 동일 */
var ZOOM_MIN = 7.6, ZOOM_MAX = 19.5, ZOOM_STEP = 1.18;

var state = {
  booted: false, css: false, dom: false, open: false, id: null, view: null, theme: null,
  overlay: null, stage: null, canvas: null, nameEl: null, subEl: null, fallbackEl: null,
  renderer: null, scene: null, cam: null, res: null, gl: false,
  raf: 0, lastT: 0, t: 0, frames: 0, renders: 0,
  az: 0.32, el: 0.92, dist: 10.6, dragging: false, dragId: null, lastX: 0, lastY: 0, manualAt: -1e9,
  ptrs: {}, pinch: null, pinches: 0, zooms: 0,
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
/* v162: HSL 변환 — 집 테마 wall(파스텔)을 선명한 소프트 파스텔 벽 페인트로 끌어올린다 */
function rgbOf(css) {
  var n = hexToNum(css, 0xFFFFFF);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hslOf(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    var d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hueToRgb(p, q, t) {
  if (t < 0) t += 1; if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}
function cssFromHsl(h, s, l) {
  h = ((h % 1) + 1) % 1; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  var r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    r = hueToRgb(p, q, h + 1 / 3); g = hueToRgb(p, q, h); b = hueToRgb(p, q, h - 1 / 3);
  }
  return '#' + ('000000' + ((Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)).toString(16)).slice(-6).toUpperCase();
}
function pastelTone(css, minS, maxS, maxL) {
  var c = rgbOf(css), p = hslOf(c[0], c[1], c[2]);
  var s = Math.max(minS, Math.min(maxS, p[1]));
  return cssFromHsl(p[0], s, Math.min(p[2], maxL));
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
  /* v162: 채도·대비 튜닝 — wall(집 도색 파스텔)은 그대로 두고 실내 벽 페인트(wallPaint)만 선명한 소프트 파스텔로 끌어올린다 */
  var floor2 = base.floor2;
  return {
    id: v.id || base.id || 'home-1', ko: base.ko || '',
    wall: wall, roof: roof, accent: accent,
    wallPaint: pastelTone(wall, 0.5, 0.82, 0.83),
    floor: base.floor, floor2: floor2,
    floorGap: mixCss(floor2, '#5A3418', 0.5),
    base: mixCss(floor2, '#4E2E16', 0.55),
    trim: mixCss(roof, '#3B2A1E', 0.55),
    wainscot: mixCss(roof, '#23302C', 0.26),
    stripe: mixCss(roof, '#FFFFFF', 0.1),
    paint: '#FFFDF4',
    sofa: mixCss(roof, '#FFFFFF', 0.22),
    curtain: mixCss(roof, '#FFFFFF', 0.06), blanket: roof,
    rug: accent, rug2: roof, rugCenter: mixCss(accent, '#FFFFFF', 0.58),
    woodLight: '#D89852', woodMid: '#C07E3E', woodDark: '#99602F', woodDeep: '#7A4A24'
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
    theme: theme, view: view, pet: (view && view.pet) || 'dog', doll: null, dollHead: null, walls: {}, lampBulb: null,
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
  /* v162: 그림자 — 벽·바닥·러그·문·창문은 그림자를 만들지 않고(컷어웨이 벽이 방을 가리지 않게) 받기만 한다.
     가구·소품·펫 인형은 castShadow → 창문으로 드는 낮 햇살에 바닥 그림자가 진다. */
  var NO_CAST = {
    floor: 1, plank: 1, floorGap: 1, rug: 1, rugRing: 1, rugCenter: 1,
    wall: 1, wainscot: 1, baseboard: 1, wallStripe: 1,
    windowFrame: 1, windowGlass: 1, windowBar: 1, windowSill: 1, curtain: 1, curtainRod: 1, sun: 1, cloud: 1,
    doorFrame: 1, door: 1, doorPanel: 1, doorknob: 1, doormat: 1, pictureFrame: 1, picture: 1,
    lampBulb: 1, pendantBulb: 1, pendantCord: 1, pendantShade: 1
  };
  function add(kind, geo, color, x, y, z, sx, sy, sz, ry, opt, parent) {
    var mesh = new T.Mesh(unit[geo], matOf(color, opt));
    mesh.name = 'v161hi_' + kind + '_' + res.meshes;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    if (ry) mesh.rotation.y = ry;
    mesh.castShadow = !NO_CAST[kind]; mesh.receiveShadow = true;
    mesh.userData.v161hi = kind;
    (parent || res.group).add(mesh);
    res.meshes++; res.kinds[kind] = (res.kinds[kind] || 0) + 1;
    return mesh;
  }

  /* ---- ① 마루 (월넛 받침 플랜지 + 허니/월넛 오크 판자 11장 + 판자 틈 10줄) ---- */
  add('floor', 'box', theme.base, 0, -0.13, 0, 10.1, 0.26, 8.1);
  for (var fp = 0; fp < 11; fp++) {
    add('plank', 'box', fp % 2 ? theme.floor2 : theme.floor, -4.5 + fp * 0.9, 0.015, 0, 0.86, 0.03, 7.38);
  }
  for (var fg = 0; fg < 10; fg++) {
    add('floorGap', 'box', theme.floorGap, -4.05 + fg * 0.9, 0.014, 0, 0.08, 0.028, 7.38);
  }

  /* ---- ② 벽 3면 (돌하우스 컷어웨이 그룹) — 선명한 파스텔 벽 페인트 + 진한 아랫도리 + 크림 걸레받이 + 벽지 줄무늬 ---- */
  var wBack = new T.Group(); wBack.name = 'v161hi_wall_back';
  add('wall', 'box', theme.wallPaint, 0, 1.6, -3.8, 9.6, 3.2, 0.24, 0, null, wBack);
  add('wainscot', 'box', theme.wainscot, 0, 0.42, -3.66, 9.6, 0.84, 0.12, 0, null, wBack);
  add('baseboard', 'box', theme.paint, 0, 0.07, -3.55, 9.5, 0.14, 0.1, 0, null, wBack);
  var stripeX = [-3.75, -3.05, -0.15, 0.6, 1.3, 2.0];
  for (var st = 0; st < stripeX.length; st++) add('wallStripe', 'box', theme.stripe, stripeX[st], 2.12, -3.66, 0.14, 1.86, 0.05, 0, null, wBack);
  res.group.add(wBack); res.walls.back = wBack;

  var wLeft = new T.Group(); wLeft.name = 'v161hi_wall_left';
  add('wall', 'box', theme.wallPaint, -4.8, 1.6, 0, 0.24, 3.2, 7.6, 0, null, wLeft);
  add('wainscot', 'box', theme.wainscot, -4.66, 0.42, 0, 0.12, 0.84, 7.6, 0, null, wLeft);
  add('baseboard', 'box', theme.paint, -4.55, 0.07, 0, 0.1, 0.14, 7.5, 0, null, wLeft);
  add('windowFrame', 'box', theme.trim, -4.65, 1.95, 1.6, 0.16, 1.5, 1.75, 0, null, wLeft);
  add('windowGlass', 'box', '#9BE2FF', -4.56, 1.95, 1.6, 0.06, 1.2, 1.44, 0, { emissive: '#4FC3FF', ei: 0.65 }, wLeft);
  add('windowBar', 'box', theme.trim, -4.52, 1.95, 1.6, 0.05, 0.08, 1.44, 0, null, wLeft);
  add('windowBar', 'box', theme.trim, -4.52, 1.95, 1.6, 0.05, 1.2, 0.08, 0, null, wLeft);
  add('windowSill', 'box', theme.paint, -4.5, 1.2, 1.6, 0.26, 0.1, 1.95, 0, null, wLeft);
  res.group.add(wLeft); res.walls.left = wLeft;

  var wRight = new T.Group(); wRight.name = 'v161hi_wall_right';
  add('wall', 'box', theme.wallPaint, 4.8, 1.6, 0, 0.24, 3.2, 7.6, 0, null, wRight);
  add('wainscot', 'box', theme.wainscot, 4.66, 0.42, 0, 0.12, 0.84, 7.6, 0, null, wRight);
  add('baseboard', 'box', theme.paint, 4.55, 0.07, 0, 0.1, 0.14, 7.5, 0, null, wRight);
  add('pictureFrame', 'box', theme.trim, 4.65, 2.05, -1.4, 0.14, 1.05, 1.25, 0, null, wRight);
  add('picture', 'box', '#8FD3FF', 4.56, 2.05, -1.4, 0.06, 0.86, 1.06, 0, null, wRight);
  add('picture', 'box', theme.accent, 4.54, 1.86, -1.4, 0.08, 0.42, 0.86, 0, null, wRight);
  add('pictureFrame', 'box', theme.trim, 4.65, 2.15, 0.9, 0.14, 1.15, 1.0, 0, null, wRight);
  add('picture', 'box', theme.roof, 4.56, 2.15, 0.9, 0.06, 0.96, 0.8, 0, null, wRight);
  res.group.add(wRight); res.walls.right = wRight;

  /* ---- ③ 창문 (뒷벽 · 커튼 · 햇살 · 구름) ---- */
  add('windowFrame', 'box', theme.trim, -1.5, 1.95, -3.66, 1.95, 1.65, 0.16);
  add('windowGlass', 'box', '#9BE2FF', -1.5, 1.95, -3.56, 1.62, 1.32, 0.06, 0, { emissive: '#4FC3FF', ei: 0.7 });
  add('windowBar', 'box', theme.trim, -1.5, 1.95, -3.52, 0.08, 1.32, 0.05);
  add('windowBar', 'box', theme.trim, -1.5, 1.95, -3.52, 1.62, 0.08, 0.05);
  add('windowSill', 'box', theme.paint, -1.5, 1.09, -3.5, 2.15, 0.12, 0.32);
  add('curtain', 'box', theme.curtain, -2.52, 1.96, -3.48, 0.34, 1.78, 0.1);
  add('curtain', 'box', theme.curtain, -0.48, 1.96, -3.48, 0.34, 1.78, 0.1);
  add('curtainRod', 'box', theme.trim, -1.5, 2.92, -3.5, 2.6, 0.07, 0.07);
  add('sun', 'ico', '#FFE066', -1.86, 2.32, -3.5, 0.34, 0.34, 0.1, 0, { emissive: '#FFD43B', ei: 0.85 });
  add('cloud', 'box', '#FFFFFF', -1.02, 1.72, -3.5, 0.52, 0.16, 0.05);
  add('cloud', 'box', '#FFFFFF', -0.76, 1.63, -3.5, 0.34, 0.14, 0.05);

  /* ---- ④ 문 (뒷벽 오른쪽) · 발매트 · 현관 소품 ---- */
  add('doorFrame', 'box', theme.trim, 3.1, 1.18, -3.66, 1.32, 2.38, 0.18);
  add('door', 'box', theme.woodMid, 3.1, 1.05, -3.56, 1.04, 2.08, 0.12);
  add('doorPanel', 'box', theme.roof, 3.1, 1.56, -3.49, 0.7, 0.72, 0.05);
  add('doorPanel', 'box', theme.roof, 3.1, 0.6, -3.49, 0.7, 0.72, 0.05);
  add('doorknob', 'ico', '#FFD45E', 3.46, 1.06, -3.44, 0.13, 0.13, 0.13);
  add('doormat', 'box', theme.accent, 3.1, 0.045, -2.85, 1.25, 0.04, 0.55);
  add('pictureFrame', 'box', theme.trim, -3.4, 2.15, -3.66, 0.95, 1.1, 0.12);
  add('picture', 'box', '#8FD3FF', -3.4, 2.15, -3.58, 0.75, 0.9, 0.05);
  add('picture', 'box', theme.accent, -3.4, 2.0, -3.55, 0.6, 0.35, 0.04);

  /* ---- ⑤ 러그 (바닥 원형 3겹 — accent · roof · 크림 센터) ---- */
  add('rug', 'cyl', theme.rug, 0, 0.05, 0.7, 4.2, 0.05, 4.2);
  add('rugRing', 'cyl', theme.rug2, 0, 0.07, 0.7, 3.1, 0.04, 3.1);
  add('rugCenter', 'cyl', theme.rugCenter, 0, 0.09, 0.7, 1.9, 0.035, 1.9);

  /* ---- ⑥ 소파 (왼쪽 뒤) — 등받이·팔걸이·쿠션·던지기 베개 ---- */
  add('sofa', 'box', theme.sofa, -2.35, 0.42, -1.35, 2.45, 0.55, 1.0);
  add('sofaBack', 'box', theme.sofa, -2.35, 0.96, -1.78, 2.45, 0.86, 0.28);
  add('sofaArm', 'box', theme.sofa, -3.5, 0.66, -1.35, 0.26, 0.7, 1.0);
  add('sofaArm', 'box', theme.sofa, -1.2, 0.66, -1.35, 0.26, 0.7, 1.0);
  add('sofaCushion', 'box', mixCss(theme.sofa, '#FFFFFF', 0.3), -2.9, 0.78, -1.28, 0.95, 0.2, 0.78);
  add('sofaCushion', 'box', mixCss(theme.sofa, '#FFFFFF', 0.3), -1.8, 0.78, -1.28, 0.95, 0.2, 0.78);
  add('sofaLeg', 'box', theme.woodDeep, -3.45, 0.1, -1.78, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', theme.woodDeep, -1.25, 0.1, -1.78, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', theme.woodDeep, -3.45, 0.1, -0.92, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', theme.woodDeep, -1.25, 0.1, -0.92, 0.12, 0.2, 0.12);
  add('pillow', 'box', theme.roof, -3.0, 1.04, -1.6, 0.46, 0.46, 0.15);
  add('pillow', 'box', theme.accent, -1.62, 1.04, -1.6, 0.46, 0.46, 0.15);

  /* ---- ⑦ 침대 (오른쪽 뒤) — 프레임·헤드보드·매트리스·이불·베개 ---- */
  add('bedFrame', 'box', theme.woodMid, 2.6, 0.28, -2.05, 1.95, 0.34, 2.6);
  add('headboard', 'box', theme.woodMid, 2.6, 0.85, -3.38, 2.05, 1.1, 0.16);
  add('bedLeg', 'box', theme.woodDeep, 1.72, 0.09, -3.2, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', theme.woodDeep, 3.48, 0.09, -3.2, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', theme.woodDeep, 1.72, 0.09, -0.92, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', theme.woodDeep, 3.48, 0.09, -0.92, 0.14, 0.18, 0.14);
  add('mattress', 'box', '#F6EAD2', 2.6, 0.52, -2.05, 1.7, 0.26, 2.4);
  add('blanket', 'box', theme.blanket, 2.6, 0.67, -1.72, 1.74, 0.14, 1.35);
  add('blanketFold', 'box', theme.accent, 2.6, 0.745, -1.08, 1.74, 0.06, 0.18);
  add('pillow', 'box', '#FFFFFF', 2.6, 0.72, -3.02, 0.8, 0.18, 0.44);
  add('pillow', 'box', theme.accent, 2.15, 0.7, -2.72, 0.5, 0.15, 0.3);

  /* ---- ⑧ 테이블 · 의자 · 찻주전자 · 컵 ---- */
  add('tableTop', 'cyl6', theme.woodLight, 1.35, 0.92, 1.05, 1.7, 0.12, 1.7);
  add('tableLeg', 'cyl', theme.woodDark, 1.35, 0.46, 1.05, 0.18, 0.9, 0.18);
  add('tableBase', 'cyl6', theme.woodDark, 1.35, 0.06, 1.05, 0.95, 0.1, 0.95);
  add('teapot', 'ico', theme.accent, 1.2, 1.12, 1.0, 0.36, 0.32, 0.36);
  add('teapotLid', 'ico', theme.paint, 1.2, 1.32, 1.0, 0.14, 0.12, 0.14);
  add('teapotSpout', 'cone4', theme.accent, 1.5, 1.16, 1.0, 0.12, 0.26, 0.12);
  add('cup', 'cyl', '#FFFFFF', 0.92, 1.03, 1.3, 0.2, 0.16, 0.2);
  add('cup', 'cyl', '#FFFFFF', 1.58, 1.03, 1.42, 0.2, 0.16, 0.2);
  add('plate', 'cyl', '#FFFFFF', 1.02, 1.0, 1.56, 0.5, 0.04, 0.5);
  add('chairSeat', 'box', theme.woodMid, 0.2, 0.55, 1.3, 0.55, 0.1, 0.55);
  add('chairBack', 'box', theme.woodMid, 0.2, 0.9, 1.58, 0.55, 0.62, 0.1);
  add('chairLeg', 'box', theme.woodDark, -0.02, 0.26, 1.08, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', theme.woodDark, 0.42, 0.26, 1.08, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', theme.woodDark, -0.02, 0.26, 1.52, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', theme.woodDark, 0.42, 0.26, 1.52, 0.08, 0.52, 0.08);

  /* ---- ⑨ 책장 (왼쪽 벽) — 책 16권 ---- */
  add('bookshelf', 'box', theme.woodMid, -4.4, 1.22, 0.5, 0.5, 2.44, 2.0);
  add('shelfBack', 'box', theme.woodDark, -4.62, 1.22, 0.5, 0.08, 2.2, 1.84);
  var bookCols = ['#E0564F', '#2FA898', '#4A7FCC', '#FFD257', '#7A5BC0', '#EE9A35', '#45A163', '#FF86B0'];
  for (var sh = 0; sh < 4; sh++) {
    var shelfY = 0.56 + sh * 0.55;
    add('shelf', 'box', theme.woodLight, -4.32, shelfY, 0.5, 0.42, 0.07, 1.88);
    for (var bk = 0; bk < 4; bk++) {
      var bh = 0.3 + ((sh + bk) % 3) * 0.06;
      add('book', 'box', bookCols[(sh * 4 + bk) % bookCols.length], -4.28, shelfY + 0.035 + bh / 2, 0.05 + bk * 0.3, 0.3, bh, 0.12);
    }
  }
  add('bookStack', 'box', bookCols[3], -4.26, 2.42, 0.98, 0.34, 0.12, 0.42);

  /* ---- ⑩ 스탠드 · 펜던트 등 · 화분 · 쿠션 · 밥그릇 ---- */
  add('lampPole', 'cyl', '#3E4752', -4.0, 0.95, -2.9, 0.08, 1.9, 0.08);
  add('lampBase', 'cyl', '#3E4752', -4.0, 0.05, -2.9, 0.5, 0.1, 0.5);
  add('lampShade', 'cone8', theme.accent, -4.0, 2.04, -2.9, 0.62, 0.5, 0.62, 0, { emissive: '#FFE7A0', ei: 0.45 });
  res.lampBulb = add('lampBulb', 'ico', '#FFE9A0', -4.0, 1.9, -2.9, 0.22, 0.22, 0.22, 0, { emissive: '#FFE08A', ei: 1.0 });
  add('pendantCord', 'cyl', '#3E4752', 0.2, 3.08, 0.4, 0.04, 0.5, 0.04);
  add('pendantShade', 'cone8', theme.roof, 0.2, 2.78, 0.4, 0.7, 0.36, 0.7);
  add('pendantBulb', 'ico', '#FFE9A0', 0.2, 2.64, 0.4, 0.22, 0.22, 0.22, 0, { emissive: '#FFE08A', ei: 1.0 });
  add('pot', 'cyl6', '#D9774B', -3.85, 0.21, 2.6, 0.62, 0.42, 0.62);
  add('soil', 'cyl6', '#6B4526', -3.85, 0.44, 2.6, 0.54, 0.06, 0.54);
  add('leaf', 'ico', '#46A23E', -3.85, 0.78, 2.6, 0.55, 0.5, 0.5);
  add('leaf', 'ico', '#6BC24E', -4.08, 0.9, 2.48, 0.4, 0.36, 0.36);
  add('leaf', 'ico', '#2F8A3E', -3.62, 0.88, 2.74, 0.38, 0.34, 0.34);
  add('leaf', 'ico', '#6BC24E', -3.85, 1.08, 2.6, 0.32, 0.32, 0.32);
  add('cushion', 'cyl', theme.roof, -0.9, 0.1, 1.9, 1.1, 0.16, 1.1);
  add('cushionTop', 'cyl', mixCss(theme.roof, '#FFFFFF', 0.26), -0.9, 0.16, 1.9, 0.9, 0.1, 0.9);
  add('petBowl', 'cyl6', theme.accent, 3.0, 0.06, -2.45, 0.6, 0.12, 0.6);
  add('petBowlInner', 'cyl6', '#FFF6E4', 3.0, 0.1, -2.45, 0.44, 0.06, 0.44);

  /* ---- ⑪ 주인 펫 인형 (대표 펫 종류별 귀 모양 · 테마 스카프) + v162 목(head) 피벗 그룹 ---- */
  var doll = new T.Group(); doll.name = 'v161hi_petDoll';
  doll.position.set(0.15, 0, 0.35);
  var ps = PET_STYLE[res.pet] || PET_STYLE.dog;
  add('petDollBody', 'ico', ps.body, 0, 0.4, 0, 0.62, 0.72, 0.56, 0, null, doll);
  add('petDollBelly', 'ico', ps.belly, 0, 0.36, 0.16, 0.4, 0.46, 0.32, 0, null, doll);
  /* 목 피벗(0, 0.72, 0.04) — 머리·얼굴·눈·코·귀를 이 그룹에 넣어 고개를 까딱이게 한다 */
  var head = new T.Group(); head.name = 'v161hi_petDollHead';
  head.position.set(0, 0.72, 0.04);
  doll.add(head);
  add('petDollHead', 'sph', ps.body, 0, 0.23, 0, 0.62, 0.58, 0.6, 0, null, head);
  add('petDollFace', 'ico', ps.belly, 0, 0.18, 0.22, 0.32, 0.26, 0.16, 0, null, head);
  add('petDollEye', 'ico', '#232B2E', -0.14, 0.28, 0.26, 0.09, 0.1, 0.06, 0, null, head);
  add('petDollEye', 'ico', '#232B2E', 0.14, 0.28, 0.26, 0.09, 0.1, 0.06, 0, null, head);
  add('petDollNose', 'ico', '#3A2A22', 0, 0.15, 0.32, 0.08, 0.07, 0.06, 0, null, head);
  if (ps.earType === 'long') {
    add('petDollEar', 'cone4', ps.ear, -0.18, 0.6, -0.02, 0.16, 0.42, 0.12, 0, null, head);
    add('petDollEar', 'cone4', ps.ear, 0.18, 0.6, -0.02, 0.16, 0.42, 0.12, 0, null, head);
  } else if (ps.earType === 'point') {
    add('petDollEar', 'cone4', ps.ear, -0.22, 0.54, -0.02, 0.2, 0.24, 0.14, 0, null, head);
    add('petDollEar', 'cone4', ps.ear, 0.22, 0.54, -0.02, 0.2, 0.24, 0.14, 0, null, head);
  } else if (ps.earType === 'tuft') {
    add('petDollEar', 'cone4', ps.ear, 0, 0.58, -0.02, 0.18, 0.2, 0.14, 0, null, head);
  } else {
    add('petDollEar', 'box', ps.ear, -0.31, 0.3, -0.02, 0.16, 0.34, 0.1, 0, null, head);
    add('petDollEar', 'box', ps.ear, 0.31, 0.3, -0.02, 0.16, 0.34, 0.1, 0, null, head);
  }
  add('petDollScarf', 'box', theme.roof, 0, 0.68, 0.02, 0.5, 0.12, 0.4, 0, null, doll);
  add('petDollScarfTail', 'box', theme.roof, 0.2, 0.52, 0.22, 0.14, 0.3, 0.08, 0, null, doll);
  add('petDollTail', 'ico', ps.ear, 0, 0.34, -0.3, 0.2, 0.22, 0.2, 0, null, doll);
  add('petDollFoot', 'ico', ps.belly, -0.2, 0.13, 0.2, 0.2, 0.16, 0.24, 0, null, doll);
  add('petDollFoot', 'ico', ps.belly, 0.2, 0.13, 0.2, 0.2, 0.16, 0.24, 0, null, doll);
  res.group.add(doll);
  res.doll = doll;
  res.dollHead = head;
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
    '<div class="v161hi-hint" aria-hidden="true">드래그 회전 · 두 손가락·휠로 확대/축소!</div>' +
    '<div class="v161hi-ctrl">' +
      '<button type="button" class="v161hi-cbtn" data-v161hi-act="rot-l" aria-label="왼쪽으로 돌기">⟲</button>' +
      '<button type="button" class="v161hi-cbtn" data-v161hi-act="rot-r" aria-label="오른쪽으로 돌기">⟳</button>' +
    '</div>' +
    '<div class="v161hi-zoom" role="group" aria-label="확대 · 축소">' +
      '<button type="button" class="v161hi-cbtn v161hi-zoom-in" data-v161hi-act="zoom-in" aria-label="확대">+</button>' +
      '<button type="button" class="v161hi-cbtn v161hi-zoom-out" data-v161hi-act="zoom-out" aria-label="축소">−</button>' +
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
  else if (act === 'zoom-in') zoomIn();
  else if (act === 'zoom-out') zoomOut();
}
function onKey(e) {
  if (!state.open) return;
  if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) {
    if (e.preventDefault) e.preventDefault();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    close();
    return;
  }
  /* v172 (44616): 키보드 + / − 도 확대·축소 */
  if (e && (e.key === '+' || e.key === '=')) { if (e.preventDefault) e.preventDefault(); zoomIn(); return; }
  if (e && (e.key === '-' || e.key === '_')) { if (e.preventDefault) e.preventDefault(); zoomOut(); return; }
}
function onResize() { if (state.open) { resize(); render(); } }
function ptrKey(e) { return (e && e.pointerId != null) ? ('p' + e.pointerId) : 'm'; }
function ptrKeys() { var out = [], k; for (k in state.ptrs) if (Object.prototype.hasOwnProperty.call(state.ptrs, k)) out.push(k); return out; }
function ptrDist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
function beginPinch(keys) {
  var a = state.ptrs[keys[0]], b = state.ptrs[keys[1]];
  if (!a || !b) return false;
  var d = ptrDist(a, b);
  if (!(d > 0)) return false;
  state.pinch = { d0: d, dist0: state.dist };
  state.pinches++;
  return true;
}
function updatePinch(keys) {
  var a = state.ptrs[keys[0]], b = state.ptrs[keys[1]];
  if (!a || !b || !state.pinch) return false;
  var d = ptrDist(a, b);
  if (!(d > 0) || !(state.pinch.d0 > 0)) return false;
  /* 손가락을 벌리면(d↑) 카메라가 가까이(dist↓) — dist = dist0 × d0 / d, 7.6~19.5 클램프 */
  return setOrbit(state.az, state.el, state.pinch.dist0 * (state.pinch.d0 / d));
}
function onPointerDown(e) {
  if (!state.open) return;
  var key = ptrKey(e);
  state.ptrs[key] = { x: (e && e.clientX) || 0, y: (e && e.clientY) || 0 };
  var keys = ptrKeys();
  if (keys.length >= 2) {
    /* 두 손가락 = 핀치 확대·축소 (회전 아님) */
    state.dragging = false; state.dragId = null;
    beginPinch(keys);
  } else {
    state.dragging = true;
    state.dragId = (e && e.pointerId != null) ? e.pointerId : null;
    state.lastX = (e && e.clientX) || 0; state.lastY = (e && e.clientY) || 0;
  }
  state.manualAt = nowMs();
  try { if (state.canvas && state.canvas.setPointerCapture && e && e.pointerId != null) state.canvas.setPointerCapture(e.pointerId); } catch (er) {}
}
function onPointerMove(e) {
  if (!state.open) return;
  var key = ptrKey(e), x = (e && e.clientX) || 0, y = (e && e.clientY) || 0;
  if (state.ptrs[key]) { state.ptrs[key].x = x; state.ptrs[key].y = y; }
  var keys = ptrKeys();
  if (keys.length >= 2) {
    if (!state.pinch) beginPinch(keys);
    updatePinch(keys);
    state.manualAt = nowMs();
    if (e && e.preventDefault) e.preventDefault();
    return;
  }
  if (!state.dragging) return;
  orbitDelta(x - state.lastX, y - state.lastY);
  state.lastX = x; state.lastY = y;
  if (e && e.preventDefault) e.preventDefault();
}
function onPointerUp(e) {
  var key = ptrKey(e);
  if (state.ptrs[key]) delete state.ptrs[key];
  state.pinch = null;
  var keys = ptrKeys();
  if (keys.length === 1) {
    /* 핀치 중 한 손가락만 남으면 그 손가락으로 이어서 회전 */
    var p = state.ptrs[keys[0]];
    state.dragging = true;
    state.dragId = (e && e.pointerId != null && ('p' + e.pointerId) === keys[0]) ? e.pointerId : null;
    state.lastX = p.x; state.lastY = p.y;
  } else if (!keys.length) {
    state.dragging = false; state.dragId = null;
  }
  state.manualAt = nowMs();
}
function onWheel(e) {
  if (!state.open) return;
  if (e.preventDefault) e.preventDefault();
  /* v172 (44616): 트랙패드 핀치(ctrlKey wheel)는 더 민감하게 */
  zoomBy((e.deltaY || 0) * (e.ctrlKey ? 2.6 : 0.6));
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
  if (typeof dist === 'number' && isFinite(dist)) state.dist = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, dist));
  state.manualAt = nowMs();
  applyOrbit(); render();
  syncZoomButtons();
  return { az: state.az, el: state.el, dist: state.dist };
}
function orbitDelta(dx, dy) {
  return setOrbit(state.az - (+dx || 0) * 0.0055, state.el + (+dy || 0) * 0.0035, state.dist);
}
function zoomBy(dy) { return setOrbit(state.az, state.el, state.dist + (+dy || 0) * 0.01); }
/* v172 (44616): 확대·축소 — +/− 버튼(1.18배 단계) · 핀치(거리 비율) · 휠 공통 진입점 */
function zoomFactor(f) {
  var k = +f; if (!isFinite(k) || k <= 0) k = 1;
  if (k !== 1) state.zooms++;
  return setOrbit(state.az, state.el, state.dist * k);
}
function zoomIn() { return zoomFactor(1 / ZOOM_STEP); }
function zoomOut() { return zoomFactor(ZOOM_STEP); }
function zoomAtLimit(dir) { return dir < 0 ? state.dist <= ZOOM_MIN + 1e-6 : state.dist >= ZOOM_MAX - 1e-6; }
function syncZoomButtons() {
  try {
    var ov = state.overlay; if (!ov || !ov.querySelector) return;
    var bi = ov.querySelector('[data-v161hi-act="zoom-in"]'), bo = ov.querySelector('[data-v161hi-act="zoom-out"]');
    if (bi) { if (zoomAtLimit(-1)) bi.classList.add('is-limit'); else bi.classList.remove('is-limit'); }
    if (bo) { if (zoomAtLimit(1)) bo.classList.add('is-limit'); else bo.classList.remove('is-limit'); }
  } catch (e) {}
}
function rotateBy(r) { return setOrbit(state.az + (+r || 0), state.el, state.dist); }

/* ================================================================ 6) 렌더러 · 루프 · 정리 */
function ensureRenderer() {
  if (state.renderer) return true;
  var T = root.THREE; if (!T || !state.canvas) return false;
  try {
    /* v162: alpha:true — 캔버스 뒤 CSS .v161hi-sky 의 맑은 낮 하늘 그라디언트가 비친다(돌하우스가 배경에서 떠 보인다) */
    /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) */
    var r = new T.WebGLRenderer({ canvas: state.canvas, antialias: !(D.W && D.W.isMobile), alpha: true, powerPreference: 'default' });
    r.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    try {
      /* v162: r149 레거시 색 관리에서는 재질 hex 가 sRGB 그대로 저장된다 — sRGBEncoding + ACES 를 겹치면
         이중 감마 + 톤앰 매핑으로 밝은 파스텔이 전부 白로 날아간다(원인). 선형 톤맵 + 선형 출력으로
         재질 색을 화면 색 그대로 살리고, 빛의 합을 1.0 부근으로 맞춘다. */
      r.outputEncoding = T.LinearEncoding;
      r.toneMapping = T.LinearToneMapping;
      r.toneMappingExposure = 1.06;
      r.setClearColor(0x000000, 0);
    } catch (e) {}
    try {
      /* v162: 정적 실내 섀도우 맵 — 첫 프레임 1회만 그리기(autoUpdate=false + needsUpdate=true) → 회전 중 비용 0 */
      if (r.shadowMap) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap || T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; }
    } catch (e) {}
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
  /* v162: 주인 펫 인형이 살아있는 듯 — 부드러운 호흡(세로 스케일) + 3.6초마다 통통 뛰기 + 고개 까딱(목 피벗) */
  if (state.res && state.res.doll) {
    var d = state.res.doll, hd = state.res.dollHead, tt = state.t;
    var breath = Math.sin(tt * 2.15);
    var cyc = (tt % 3.6) / 3.6;
    var hop = cyc < 0.16 ? Math.sin(cyc / 0.16 * Math.PI) : 0;
    d.position.y = hop * 0.12 + breath * 0.012 + 0.004;
    d.scale.y = 1 + breath * 0.028;
    d.rotation.y = Math.sin(tt * 0.62) * 0.16;
    if (hd) {
      hd.rotation.z = Math.sin(tt * 1.35) * 0.11;
      hd.rotation.x = Math.sin(tt * 1.9 + 0.6) * 0.075;
      hd.rotation.y = Math.sin(tt * 0.82) * 0.16;
    }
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
  state.scene = null; state.cam = null; state.gl = false; state.lights = null;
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
  state.ptrs = {}; state.pinch = null; state.dragging = false; state.dragId = null;
  if (T) {
    try {
      var res = buildInterior(T, view, state.theme);
      state.res = res;
      state.builds++;
      state.geosCreated += res.geos.length; state.matsCreated += res.mats.length;
      var scene = new T.Scene();
      /* v162: 배경은 투명(alpha) — CSS .v161hi-sky 맑은 낮 크림·하늘 그라디언트가 비친다 */
      try { scene.background = null; } catch (e) {}
      try {
        /* v162 조명 재설계 — 본게임 필드의 맑은 낮 햇살을 실내 버전으로.
           기존 과광(흰 hemi 0.95 + dir 0.85 + fill 0.30 = 2.1)을 1.0 부근으로 걷어내고
           창문 낮 햇살(방향광 + 그림자) · 맑은 하늘 반사(hemi·좌우 fill) · 전구 포인트라이트로 대비·입체를 만든다. */
        var hemi = new T.HemisphereLight(0xEAF4FF, 0x8A9460, 0.34); scene.add(hemi);
        var sun = new T.DirectionalLight(0xFFF4DC, 0.74);
        sun.position.set(2, 7.5, 9.5);
        sun.castShadow = true;
        try {
          if (sun.shadow) {
            if (sun.shadow.mapSize && sun.shadow.mapSize.set) sun.shadow.mapSize.set(1024, 1024);
            var shc = sun.shadow.camera;
            if (shc) { shc.left = -7; shc.right = 7; shc.top = 7; shc.bottom = -7; shc.near = 1; shc.far = 30; shc.updateProjectionMatrix(); }
            sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
          }
        } catch (e) {}
        scene.add(sun);
        /* 좌우 벽 반사광 — 낮게 누운 수평광이라 벽면(+x/−x)만 밝히고 바닥·그림자 대비는 거의 건드리지 않는다.
           (카메라가 어느 쪽으로 돌아도 보이는 옆벽이 어둡게 죽지 않게 왼쪽 0.42 · 오른쪽 0.62) */
        var fill = new T.DirectionalLight(0xD6ECFF, 0.42); fill.position.set(10, 0.8, 1.5); scene.add(fill);
        var fill2 = new T.DirectionalLight(0xD6ECFF, 0.62); fill2.position.set(-10, 0.8, 1.5); scene.add(fill2);
        /* 창문 하늘 반사광 — 뒷벽 상부와 가구의 그늘을 맑게 */
        var sky = new T.DirectionalLight(0xBFE0FF, 0.16); sky.position.set(8, 4, 6); scene.add(sky);
        var pendant = new T.PointLight(0xFFE6A6, 0.22, 7.5, 1.6); pendant.position.set(0.2, 2.35, 0.4); scene.add(pendant);
        var lamp = new T.PointLight(0xFFDFA0, 0.20, 5, 1.6); lamp.position.set(-3.85, 1.85, -2.72); scene.add(lamp);
        state.lights = { hemi: hemi, sun: sun, fill: fill, fill2: fill2, sky: sky, pendant: pendant, lamp: lamp };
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
  syncZoomButtons();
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
  state.ptrs = {}; state.pinch = null; state.dragId = null;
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
    pinches: state.pinches, zooms: state.zooms, zoomRange: [ZOOM_MIN, ZOOM_MAX],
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
  zoomFactor: zoomFactor, zoomIn: zoomIn, zoomOut: zoomOut, ZOOM: { min: ZOOM_MIN, max: ZOOM_MAX, step: ZOOM_STEP },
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
