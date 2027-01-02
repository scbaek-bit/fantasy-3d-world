/* 🏛️ 큐브 펫 랜드 v152 병렬 3 — 고대 던전 입구 배지 · 포탈 시선 유도 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   제보 44104 (#66833): "던전 입장도 눈에 안들어와" — 하얀 돌계단 위 하얀 알약 + 강아지 발바닥,
   하필 ULT 버튼 바로 위에 붙어 안 보임. 상용 액션 RPG 정석으로 전면 교체한다.

   ■ 1) 던전 입구 컨텍스트 버튼(#btnContext[data-type="dungeon"]) 배지 리뉴얼
        · CPL.UI.updateContextLabel 를 감싸서(wrap) 던전 컨텍스트일 때만 마크업을 교체한다. (기존 파일 무수정)
        · 강아지 발바닥 ❌ → 선명한 포탈 문 인라인 SVG(골드 아치 + 딥퍼플 소용돌이 + 룬 스텝)
        · 한 줄 정보 서브태그: "고대 던전 입장"  /  "보상 💎 · 도전하기"
        · 딥퍼플 #2D1854→#4A2484 + 앤티크 골드 #F2C96B 1.5px 프레임 (style-v152-dungeon-entrance.css)
        · 위치: 우측 엄지 영역 위쪽 고정( fixed · right 10 · bottom clamp(306, 100vh-306, 354) ) — ULT 바로 위 ❌
          실행 중 실측(getBoundingClientRect)으로 ULT·스킬·조이스틱·퀵슬롯·상단 HUD 와 겹침이 보이면
          배지를 위로 밀어 올려 0px² 를 보증한다 (placeBadge).
        · 기존 #btnContext 요소는 교체하지 않고 innerHTML 만 바꾼다 → pointerdown 리스너 그대로 살아 있음.
        · 다른 컨텍스트(간식 주기·카페·결투장·오락실)와 던전 내부(mode-dungeon)는 기존 그대로.

   ■ 2) 3D 포탈 시선 유도 헬퍼 — enhancePortal(scene, portalPos, opts)
        · Torus 아치 앞 바닥(Torus 로컬 +Z 정면)에 보라 룬 스텝스톤 길 6개(7·6각 저폴리 석판 + 발광 룬 각인)
        · 살짝 떠 있는 골드 마름모 ▼ 표식 (Octahedron 마름모 + 아래를 향한 4각 Cone ▼ + 궤도 골드 파편 3개)
        · 아치 위 골드 룬 스터드 5개 · 전부 실제 3D 메쉬(MeshStandardMaterial · flatShading)
        · 평면 RingGeometry 0개 · PlaneGeometry 0개 · CircleGeometry 0개 · 스프라이트 0개
        · update(dt) 는 document.hidden 정지 · 1개 rAF 루프가 부착된 포탈만 갱신(0 GC)
        · autoAttach() — CPL.W.field.scene 이 준비되면 고대 던전 관문(DUNGEON x,z · gateG.rotation.y)에 자동 부착

   ■ 공개 API — window.CPL.DungeonEntrance (별칭 CPL.V152DungeonEntrance)
        installCss(doc?) · decorate() · placeBadge(btn?) · wrapUpdateContextLabel()
        badgeRect(vw, vh) · hudRects(vw, vh) · overlapArea(a, b) · badgeState() · portalState()
        enhancePortal(scene, portalPos, opts) → THREE.Group (group.userData.v152Portal = { update, dispose, ... })
        autoAttach() · boot() · stats · BADGE · version
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 152;
var STYLE_ID = 'v152-dungeon-entrance-css';
var CSS_HREF = 'style-v152-dungeon-entrance.css?v=171';

/* ================================================================ 0) 배지 기하 상수 — style-v152-dungeon-entrance.css 와 1:1 */
var BADGE = { w: 212, h: 62, right: 10, bottomMin: 306, bottomMax: 354, vhGap: 316, hudTopGap: 8, ultGapMin: 12 };

var stats = { decorated: 0, guardNudges: 0, portalAttaches: 0, booted: 0 };

/* ================================================================ 1) 인라인 SVG — 포탈 문 (골드 아치 + 딥퍼플 소용돌이 + 룬 스텝) */
var ICON_SVG =
  '<svg class="v152-de-svg" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
    '<defs>' +
      '<linearGradient id="v152DeGold" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#FFF0BE"/><stop offset="1" stop-color="#E8B34A"/>' +
      '</linearGradient>' +
      '<linearGradient id="v152DePortal" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#E2CCFF"/><stop offset=".45" stop-color="#8A4BFF"/><stop offset="1" stop-color="#3A1E6C"/>' +
      '</linearGradient>' +
    '</defs>' +
    /* 골드 아치 프레임 — 3D 관문 Torus 아치와 같은 반달 문 */
    '<path d="M5 28V15.5a11 11 0 0 1 22 0V28h-4.6V15.5a6.4 6.4 0 0 0-12.8 0V28z" fill="url(#v152DeGold)"/>' +
    '<path d="M5 28v-3.2h4.6V28zM22.4 28v-3.2H27V28z" fill="#B8862E"/>' +
    /* 딥퍼플 포탈 소용돌이 */
    '<path d="M9.6 28V15.5a6.4 6.4 0 0 1 12.8 0V28z" fill="url(#v152DePortal)"/>' +
    '<path d="M16 10.6a5 5 0 0 0-2.9 9.1 3.6 3.6 0 0 1 1.4-6.3 4.3 4.3 0 0 0 1.5-2.8z" fill="#F6EDFF"/>' +
    '<path d="M18.6 21.6a4.2 4.2 0 0 0 .6-6.2 3.1 3.1 0 0 1-1 5.2z" fill="#D9BCFF" opacity=".9"/>' +
    '<circle cx="16" cy="19" r="2.1" fill="#FFF6D8"/>' +
    /* 아치 꼭대기 룬 + 하단 룬 스텝 */
    '<path d="M16 3.4l1.8 2.4L16 8.2 14.2 5.8z" fill="#FFF0BE"/>' +
    '<rect x="8" y="28" width="16" height="2.4" rx="1.2" fill="url(#v152DeGold)"/>' +
  '</svg>';

var CHEV_SVG =
  '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">' +
    '<path d="M4 2.2L7.8 6 4 9.8" fill="none" stroke="#F2C96B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '</svg>';

var TITLE_TEXT = '고대 던전 입장';
var SUB_TEXT = '보상 💎 · 도전하기';

function badgeHTML() {
  return '<span class="v152-de-ico" aria-hidden="true">' + ICON_SVG + '</span>' +
    '<span class="v152-de-txt">' +
      '<span id="ctxLabel" class="v152-de-title">' + TITLE_TEXT + '</span>' +
      '<span class="v152-de-sub">' + SUB_TEXT + '</span>' +
    '</span>' +
    '<span class="v152-de-chev" aria-hidden="true">' + CHEV_SVG + '</span>';
}

/* ================================================================ 2) 배지 기하 — 해석적 좌표 (CSS 값 · 테스트 · 실행 가드 공용) */
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

function badgeRect(vw, vh) {
  vw = _num(vw, 390); vh = _num(vh, 844);
  var cssBottom = _clamp(vh - BADGE.vhGap, BADGE.bottomMin, BADGE.bottomMax);
  var x = vw - BADGE.right - BADGE.w;
  var y = vh - cssBottom - BADGE.h;
  return { x: x, y: y, w: BADGE.w, h: BADGE.h, r: x + BADGE.w, b: y + BADGE.h, cssBottom: cssBottom };
}

/* 현재 HUD 배치 기준(style-v143-multiskill.css · js/petland.js rest()) — CSS 값과 같은 상수 */
function hudRects(vw, vh) {
  vw = _num(vw, 390); vh = _num(vh, 844);
  function fromBottom(r, b, w, h) { return { x: vw - r - w, y: vh - b - h, w: w, h: h, r: vw - r, b: vh - b }; }
  var ql = Math.max(132, vw / 2 - 66);
  return {
    btnUlt: fromBottom(70, 245, 46, 46),
    btnSkill: fromBottom(132, 128, 44, 44),
    btnSkill2: fromBottom(108, 178, 40, 40),
    btnSkill3: fromBottom(58, 200, 40, 40),
    btnAttack: fromBottom(38, 100, 64, 64),
    btnDodge: fromBottom(46, 32, 42, 42),
    btnJump: fromBottom(6, 185, 42, 42),
    joyBase: { x: 18, y: vh - 176, w: 108, h: 108, r: 126, b: vh - 68 },
    quick: { x: ql, y: vh - 108, w: 132, h: 42, r: ql + 132, b: vh - 66 },
    heroHud: { x: 60, y: 70, w: 270, h: 56, r: 330, b: 126 },
    hudTR: { x: vw - 97, y: 22, w: 87, h: 186, r: vw - 10, b: 208 }
  };
}

function overlapArea(a, b) {
  if (!a || !b) return 0;
  var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return (w > 0 && h > 0) ? w * h : 0;
}

/* ================================================================ 3) CSS 자동 주입 · 감싸기(wrap) · 배지 장식 */
function installCss(doc) {
  doc = doc || root.document;
  if (!doc || !doc.head) return null;
  var ex = doc.getElementById(STYLE_ID) || doc.querySelector('link[data-v152-de]');
  if (ex) return ex;
  var link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.id = STYLE_ID;
  link.href = CSS_HREF;
  link.setAttribute('data-v152-de', '1');
  doc.head.appendChild(link);
  return link;
}

function wrapUpdateContextLabel() {
  var UI = D.UI;
  if (!UI || typeof UI.updateContextLabel !== 'function') return false;
  if (UI.updateContextLabel.__v152de) return true;
  var orig = UI.updateContextLabel;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { decorate(); } catch (e) {}
    return r;
  };
  wrapped.__v152de = true;
  wrapped.__v152deOrig = orig;
  UI.updateContextLabel = wrapped;
  return true;
}

function decorate() {
  var doc = root.document; if (!doc) return false;
  var btn = doc.getElementById('btnContext'); if (!btn) return false;
  var body = doc.body;
  var field = !!(body && body.classList && body.classList.contains('mode-field'));
  var type = btn.getAttribute('data-type');
  if (!field || type !== 'dungeon') {
    if (btn.classList.contains('v152-de-badge') || btn.getAttribute('data-v152-de') === '1') {
      btn.classList.remove('v152-de-badge');
      btn.removeAttribute('data-v152-de');
      if (btn.style && btn.style.removeProperty) btn.style.removeProperty('bottom');
      /* type 이 dungeon 이면 원본이 마크업을 다시 그리지 않은 것 → 원래 마크업 복원·키 초기화.
         다른 type 이면 원본이 이미 새 상황 마크업으로 교체한 상태 → 내 특성만 정리. */
      if (type === 'dungeon') {
        btn.innerHTML = '<span id="ctxLabel">던전 입장!</span>';
        btn._ctxKey = null;
      }
    }
    return false;
  }
  btn.classList.add('v152-de-badge');
  if (btn.getAttribute('data-v152-de') !== '1' || !btn.querySelector('.v152-de-txt')) {
    btn.innerHTML = badgeHTML();
    btn.setAttribute('data-v152-de', '1');
    btn.setAttribute('aria-label', '고대 던전 입장 — 보상 💎 · 도전하기');
    stats.decorated++;
  }
  if (btn.classList.contains('show')) {
    /* 60fps 호출 대비 스로톨 — 실측 가드는 보임 직후·재곱 시에만(600ms 간격) */
    var now = Date.now();
    if (now - placeAt > 600) {
      placeAt = now;
      if (typeof root.requestAnimationFrame === 'function') root.requestAnimationFrame(function () { placeBadge(btn); });
      else placeBadge(btn);
    }
  }
  return true;
}
var placeAt = 0;

/* 실행 가드 — 실측 rect 로 ULT·스킬·조이스틱·퀵슬롯·상단 HUD 와 겹치면 배지를 위로 밀어 0px² 보증 */
var CRIT_SELECTORS = ['#btnUlt', '#btnSkill', '#btnSkill2', '#btnSkill3', '#btnAttack', '#btnDodge', '#btnJump', '#joyBase', '#v105Quick', '#heroHud'];

function placeBadge(btn) {
  var doc = root.document; if (!doc) return 0;
  btn = btn || doc.getElementById('btnContext');
  if (!btn || !btn.classList.contains('v152-de-badge')) return 0;
  if (btn.style && btn.style.removeProperty) btn.style.removeProperty('bottom');
  var win = root;
  var vh = _num(win.innerHeight, 0); if (vh < 1) return 0;
  var nudges = 0;
  for (var it = 0; it < 3; it++) {
    var r = btn.getBoundingClientRect(); if (!r || r.width < 1 || r.height < 1) return nudges;
    var lifted = false;
    for (var i = 0; i < CRIT_SELECTORS.length; i++) {
      var el = doc.querySelector(CRIT_SELECTORS[i]); if (!el || el === btn) continue;
      var cs = null; try { cs = win.getComputedStyle ? win.getComputedStyle(el) : null; } catch (e) {}
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05)) continue;
      var b = el.getBoundingClientRect(); if (!b || b.width < 1 || b.height < 1) continue;
      if (overlapArea({ x: r.left, y: r.top, w: r.width, h: r.height }, { x: b.left, y: b.top, w: b.width, h: b.height }) > 0.5) {
        var newBottom = Math.round(vh - b.top + 8);
        btn.style.setProperty('bottom', newBottom + 'px', 'important');
        stats.guardNudges++; nudges++; lifted = true;
        break;
      }
    }
    if (!lifted) break;
  }
  return nudges;
}

function onResize() {
  try {
    var btn = root.document && root.document.getElementById('btnContext');
    if (btn && btn.classList.contains('v152-de-badge') && btn.classList.contains('show')) placeBadge(btn);
  } catch (e) {}
}

/* ================================================================ 4) 3D 포탈 시선 유도 헬퍼 — enhancePortal(scene, portalPos, opts)
   Torus 아치 로컬 +Z(광장 정면) 앞 바닥: 보라 룬 스텝스톤 길 6장 + 떠 있는 골드 마름모 ▼ 표식 + 아치 골드 룬 스터드 5개.
   평면 RingGeometry 0개 · Plane/Circle 0개 — 전부 입체 메쉬(flatShading)만. */
function _THREE() { return root.THREE || null; }

function defaultYaw() {
  try { var W = D.W; if (W && W.field && W.field.gateG && W.field.gateG.rotation) return W.field.gateG.rotation.y; } catch (e) {}
  return Math.atan2(-44, 22); /* js/petland-world.js: gateG.rotation.y 와 동일 */
}

var portalCtrls = [];
var loopId = 0, loopLast = 0;

function enhancePortal(scene, portalPos, opts) {
  var T = _THREE();
  if (!T || !scene) return null;
  opts = opts || {};
  var p = portalPos || {};
  var px = _num(p.x, 44), py = _num(p.y, 0), pz = _num(p.z, -22);
  var yaw = _num(opts.yaw, defaultYaw());

  /* 같은 씬에 이미 부착된 가이드가 있으면 그대로 재사용한다(중복 메쉬 0) */
  for (var ci = 0; ci < portalCtrls.length; ci++) {
    var old = portalCtrls[ci];
    if (old.scene === scene && old.group && old.group.parent === scene && old.auto === true && opts.auto === true) return old.group;
  }

  var G = new T.Group();
  G.name = 'v152DungeonPortalGuide';
  G.position.set(px, py, pz);
  G.rotation.y = yaw;

  var runeStoneMat = new T.MeshStandardMaterial({ color: 0x2E1B5E, emissive: 0x5A34B8, emissiveIntensity: 0.50, roughness: 0.68, metalness: 0.06, flatShading: true });
  runeStoneMat.name = 'v152RuneStone';
  var runeGlyphMat = new T.MeshStandardMaterial({ color: 0xE9D4FF, emissive: 0xB68CFF, emissiveIntensity: 1.20, roughness: 0.40, metalness: 0.0, flatShading: true });
  runeGlyphMat.name = 'v152RuneGlyph';
  var goldMat = new T.MeshStandardMaterial({ color: 0xF2C96B, emissive: 0xC98A1E, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.70, flatShading: true });
  goldMat.name = 'v152Gold';
  var goldDeepMat = new T.MeshStandardMaterial({ color: 0xB8862E, emissive: 0x7A4E0E, emissiveIntensity: 0.60, roughness: 0.35, metalness: 0.65, flatShading: true });
  goldDeepMat.name = 'v152GoldDeep';

  /* ---- ① 보라 룬 스텝스톤 길 (아치 앞 로컬 +Z 3.35 → 7.85 · 0.90 간격 · 지그재그 6장 — 한 장씩 또렷이 분리, 겹침 0) ---- */
  var STEP_N = 6, STEP_Z0 = 3.35, STEP_DZ = 0.90, STEP_X = 0.26;
  var stepGeoA = new T.CylinderGeometry(0.40, 0.48, 0.14, 7);
  var stepGeoB = new T.CylinderGeometry(0.33, 0.40, 0.14, 6);
  var glyphGeoA = new T.BoxGeometry(0.26, 0.03, 0.06);
  var glyphGeoB = new T.BoxGeometry(0.06, 0.03, 0.18);
  var steps = [], glyphs = [];
  for (var i = 0; i < STEP_N; i++) {
    var sz = STEP_Z0 + i * STEP_DZ;
    var sx = (i % 2 ? STEP_X : -STEP_X) * (0.7 + (i % 3) * 0.18);
    var sy = 0.09 + i * 0.03; /* 관문 쪽으로 살짝씩 오르는 디딤돌 */
    var stone = new T.Mesh(i % 2 ? stepGeoB : stepGeoA, runeStoneMat);
    stone.name = 'v152RuneStep' + i;
    stone.position.set(sx, sy, sz);
    stone.rotation.y = i * 0.55;
    stone.castShadow = false; stone.receiveShadow = false;
    G.add(stone); steps.push(stone);
    var rotY = i * 0.7;
    var ga = new T.Mesh(glyphGeoA, runeGlyphMat); ga.name = 'v152RuneGlyph' + i + 'a';
    ga.position.set(sx, sy + 0.085, sz); ga.rotation.y = rotY; G.add(ga); glyphs.push(ga);
    var gb = new T.Mesh(glyphGeoB, runeGlyphMat); gb.name = 'v152RuneGlyph' + i + 'b';
    gb.position.set(sx + Math.cos(rotY) * 0.02, sy + 0.086, sz - Math.sin(rotY) * 0.02); gb.rotation.y = rotY; G.add(gb); glyphs.push(gb);
  }

  /* ---- ② Torus 아치 위 골드 룬 스터드 5개 (아치 정면 z≈0.62) ---- */
  var studGeo = new T.OctahedronGeometry(0.11, 0);
  var studs = [];
  for (var a = 0; a < 5; a++) {
    var ang = Math.PI * (0.2 + a * 0.15);
    var stud = new T.Mesh(studGeo, goldMat);
    stud.name = 'v152ArchRune' + a;
    stud.position.set(Math.cos(ang) * 2.05, 4.85 + Math.sin(ang) * 2.05, 0.62);
    stud.rotation.z = ang;
    G.add(stud); studs.push(stud);
  }

  /* ---- ③ 살짝 떠 있는 골드 마름모 ▼ 표식 ---- */
  var markerBaseY = 3.15;
  var markerG = new T.Group();
  markerG.name = 'v152PortalMarker';
  markerG.position.set(0, markerBaseY, 4.75);
  var diamond = new T.Mesh(new T.OctahedronGeometry(0.40, 0), goldMat);
  diamond.name = 'v152MarkerDiamond';
  diamond.scale.set(0.80, 1.25, 0.80);
  markerG.add(diamond);
  var arrow = new T.Mesh(new T.ConeGeometry(0.20, 0.36, 4), goldDeepMat);
  arrow.name = 'v152MarkerArrow';
  arrow.rotation.x = Math.PI;
  arrow.rotation.y = Math.PI / 4;
  arrow.position.set(0, -0.68, 0);
  markerG.add(arrow);
  var shards = [];
  var shardGeo = new T.OctahedronGeometry(0.075, 0);
  for (var k = 0; k < 3; k++) {
    var sa = k * (Math.PI * 2 / 3);
    var sh = new T.Mesh(shardGeo, goldDeepMat);
    sh.name = 'v152MarkerShard' + k;
    sh.position.set(Math.cos(sa) * 0.62, (k - 1) * 0.12, Math.sin(sa) * 0.62);
    markerG.add(sh); shards.push(sh);
  }
  G.add(markerG);

  scene.add(G);

  var ctrl = {
    group: G, scene: scene, t: 0, auto: opts.auto === true,
    steps: steps, glyphs: glyphs, studs: studs, marker: markerG, markerBaseY: markerBaseY,
    arrow: arrow, diamond: diamond, shards: shards,
    materials: { runeStone: runeStoneMat, runeGlyph: runeGlyphMat, gold: goldMat, goldDeep: goldDeepMat }
  };
  ctrl.update = function (dt) {
    if (root.document && root.document.hidden) return false;
    dt = +dt; if (!(dt > 0)) dt = 0; if (dt > 0.05) dt = 0.05;
    ctrl.t += dt;
    var t = ctrl.t;
    markerG.position.y = markerBaseY + Math.sin(t * 2.2) * 0.16;
    markerG.rotation.y = t * 1.5;
    goldMat.emissiveIntensity = 0.82 + 0.18 * Math.sin(t * 3.1);
    runeGlyphMat.emissiveIntensity = 1.20 + 0.25 * Math.sin(t * 2.6);
    return true;
  };
  ctrl.dispose = function () {
    try { if (G.parent) G.parent.remove(G); } catch (e) {}
    var geos = [], mats = [];
    G.traverse(function (o) {
      if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry);
      if (o.material && mats.indexOf(o.material) < 0) mats.push(o.material);
    });
    for (var gi = 0; gi < geos.length; gi++) { try { geos[gi].dispose(); } catch (e) {} }
    for (var mi = 0; mi < mats.length; mi++) { try { mats[mi].dispose(); } catch (e) {} }
    var idx = portalCtrls.indexOf(ctrl); if (idx >= 0) portalCtrls.splice(idx, 1);
  };
  G.userData.v152Portal = ctrl;
  portalCtrls.push(ctrl);
  ensureLoop();
  return G;
}

function tick(now) {
  loopId = 0;
  if (root.document && root.document.hidden) { loopLast = 0; return; }
  /* v172 병렬 5 (#71271): 본게임 3D 정지 상태(2D 미니게임·아쿠아)에서는 포털 업데이트 0 */
  try { var _am = root.CPL && root.CPL.ActiveMode; if (_am && _am.isMainWorldPaused && _am.isMainWorldPaused()) { loopLast = 0; return; } } catch (e) {}
  if (!portalCtrls.length) { loopLast = 0; return; }
  var t = (typeof now === 'number') ? now : Date.now();
  var dt = loopLast ? (t - loopLast) / 1000 : 0.016; loopLast = t;
  for (var i = portalCtrls.length - 1; i >= 0; i--) {
    var c = portalCtrls[i];
    if (!c.group.parent) { portalCtrls.splice(i, 1); continue; }
    c.update(dt);
  }
  if (portalCtrls.length) loopId = root.requestAnimationFrame(tick); else loopLast = 0;
}

function ensureLoop() {
  if (loopId || !portalCtrls.length) return;
  if (typeof root.requestAnimationFrame !== 'function') return;
  loopLast = 0; loopId = root.requestAnimationFrame(tick);
}

/* v170 병렬 2 (#70532): ACTIVE_MODE 게이트 — 2D 미니게임(스위트 팡팡!·타일 트리오!) 활성 중에는 보이지 않는 3D 포털 rAF 를 멈춘다
   v172 병렬 5 (#71271): 필드(field) 전용으로 좁힌다 — 오락실 미니게임(rush·survival·match3·tileking·aqua)·타이틀·카페·결투장·던전에서 포털 rAF 0 */
function pausePortalLoop() { if (loopId && typeof root.cancelAnimationFrame === 'function') { try { root.cancelAnimationFrame(loopId); } catch (e) {} } loopId = 0; loopLast = 0; }
try {
  var AM0 = D.ActiveMode || (D.W && D.W.ActiveMode);
  if (AM0 && typeof AM0.register === 'function') AM0.register('v152-portal', { when: function (m) { return m === 'field'; }, pause: pausePortalLoop, resume: function () { ensureLoop(); } });
} catch (e) {}

/* 자동 부착 — CPL.W.field.scene 이 준비되면 고대 던전 관문에 enhancePortal 적용 */
var autoState = { timer: 0, attached: null };
function autoAttach() {
  var T = _THREE(); if (!T) return false;
  var W = D.W; var f = W && W.field;
  if (!f || !f.scene || !f.DUNGEON) return false;
  if (autoState.attached && autoState.attached.group && autoState.attached.group.parent === f.scene) return true;
  var gateYaw = (f.gateG && f.gateG.rotation && typeof f.gateG.rotation.y === 'number') ? f.gateG.rotation.y : Math.atan2(-44, 22);
  var g = enhancePortal(f.scene, { x: _num(f.DUNGEON.x, 44), y: 0, z: _num(f.DUNGEON.z, -22) }, { yaw: gateYaw, auto: true });
  if (!g) return false;
  autoState.attached = g.userData.v152Portal;
  stats.portalAttaches++;
  return true;
}
function scheduleAutoAttach() {
  if (autoAttach()) return;
  if (autoState.timer || typeof root.setTimeout !== 'function') return;
  if (!_THREE()) return;
  var tries = 0;
  var step = function () {
    autoState.timer = 0;
    if (autoAttach()) return;
    if (++tries < 40) autoState.timer = root.setTimeout(step, 750);
  };
  autoState.timer = root.setTimeout(step, 600);
}

/* buildFieldScene 직후 훅 — 타이틀에 오래 머물러도 필드 씬이 만들어지는 순간 자동 부착 */
function wrapBuildFieldScene() {
  var W = D.W; if (!W || typeof W.buildFieldScene !== 'function') return false;
  if (W.buildFieldScene.__v152de) return true;
  var orig = W.buildFieldScene;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { autoAttach(); } catch (e) {}
    return r;
  };
  wrapped.__v152de = true;
  wrapped.__v152deOrig = orig;
  W.buildFieldScene = wrapped;
  return true;
}

/* ================================================================ 5) 부팅 · 상태 스냅샷 */
var booted = false;
function boot() {
  var doc = root.document; if (!doc) return false;
  if (booted) { decorate(); return false; }
  booted = true; stats.booted++;
  installCss(doc);
  if (!wrapUpdateContextLabel() || !wrapBuildFieldScene()) {
    var tries = 0;
    var retry = function () {
      wrapUpdateContextLabel(); wrapBuildFieldScene();
      if (++tries > 20) { decorate(); return; }
      root.setTimeout(retry, 250);
    };
    if (typeof root.setTimeout === 'function') root.setTimeout(retry, 250);
  }
  decorate();
  try {
    root.addEventListener('resize', onResize);
    root.addEventListener('orientationchange', onResize);
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden && portalCtrls.length) ensureLoop(); });
  } catch (e) {}
  scheduleAutoAttach();
  return true;
}

function badgeState() {
  var doc = root.document;
  var btn = doc && doc.getElementById('btnContext');
  return {
    booted: booted,
    wrapped: !!(D.UI && D.UI.updateContextLabel && D.UI.updateContextLabel.__v152de),
    cssInstalled: !!(doc && (doc.getElementById(STYLE_ID) || doc.querySelector('link[data-v152-de]'))),
    isBadge: !!(btn && btn.classList.contains('v152-de-badge')),
    shown: !!(btn && btn.classList.contains('show')),
    type: btn ? btn.getAttribute('data-type') : null,
    title: (btn && btn.querySelector && btn.querySelector('#ctxLabel')) ? btn.querySelector('#ctxLabel').textContent : null,
    sub: (btn && btn.querySelector && btn.querySelector('.v152-de-sub')) ? btn.querySelector('.v152-de-sub').textContent : null,
    stats: stats
  };
}

function portalState() {
  var out = { active: portalCtrls.length, attached: !!(autoState.attached && autoState.attached.group && autoState.attached.group.parent), meshes: 0, rings: 0, gold: 0, steps: 0 };
  for (var i = 0; i < portalCtrls.length; i++) {
    var c = portalCtrls[i];
    c.group.traverse(function (o) {
      if (o.isMesh) out.meshes++;
      if (o.geometry && o.geometry.type === 'RingGeometry') out.rings++;
    });
    out.steps += c.steps.length;
    out.gold += (c.marker ? 1 : 0);
  }
  return out;
}

/* ================================================================ 6) 공개 API */
var API = {
  version: VERSION,
  STYLE_ID: STYLE_ID,
  CSS_HREF: CSS_HREF,
  BADGE: BADGE,
  TITLE_TEXT: TITLE_TEXT,
  SUB_TEXT: SUB_TEXT,
  stats: stats,
  installCss: installCss,
  wrapUpdateContextLabel: wrapUpdateContextLabel,
  wrapBuildFieldScene: wrapBuildFieldScene,
  decorate: decorate,
  placeBadge: placeBadge,
  badgeHTML: badgeHTML,
  badgeRect: badgeRect,
  hudRects: hudRects,
  overlapArea: overlapArea,
  enhancePortal: enhancePortal,
  autoAttach: autoAttach,
  badgeState: badgeState,
  portalState: portalState,
  boot: boot,
  _ctrlList: portalCtrls
};
D.DungeonEntrance = API;
D.V152DungeonEntrance = API;

/* ---- 자동 부팅 (DOM 준비 후) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
