/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v152-163-field.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 10개: petland-v152-dungeon-entrance.js → petland-v152-sfx-juice.js → petland-v152-village-expand.js → petland-v152-myhome-visit.js → petland-v152-lastwar.js → petland-v152-fun-loop.js → petland-v152-landscape.js → petland-v161-char-anims.js → petland-v161-skill-icons.js → petland-v163-village-life.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/10] petland-v152-dungeon-entrance.js ─── */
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
var CSS_HREF = 'style-v152-dungeon-entrance.css?v=174';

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

;

/* ─── [2/10] petland-v152-sfx-juice.js ─── */
/* 🔊 v152 병렬 8 — 전 게임 효과음(SFX) 재미·손맛 고도화 엔진 (window.SfxJuice)
   · 기존 js/audio.js · index.html 무접촉! 독립 확장 모듈.
   · GameAudio 의 WebAudio AudioContext 를 그대로 재사용(자체 AudioContext 생성 0 → 없으면 무해 no-op, 예외 0).
   · 뮤트/효과음 볼륨 슬라이더 100% 존중 · 스로틀(중복 폭주 방지) · 제스처 잠금(suspended) 안전.
   · 펜타토닉 콤보 피치 상승(C5→D5→E5→G5→A5→C6→D6→E6 · 1.8초 쉬면 0 리셋 · 상한 클램프)
   · 전투(hit/crit/bossHorn/bossKill/ultBoom) · 생활/미니게임(eggCrack/eggHatch/mergeOk/cafeServe/cafeFail/cafeBell/fishChomp/fishSplash/uiClick/uiTab/upgrade)
   · v172(#71383) 원신 판타지 톤 리뉴얼 — 히트/베기 = 따뜻한 금속 공명(밴드패스)+짧은 저음 타격 · 콤보/획득 = 크리스탈/하프/글로켄슈필 펜타토닉 상행 · square 0 · sawtooth는 저역 컷오프만
   · attach(): GameAudio.playSfx/sfx·CPL.V96.sfx/W.sfx 안전 래핑(기존 함수 유지 · 재귀 0 · try/catch) + 전역 이벤트(v152:sfx · cpl:combo · cpl:boss) 브릿지
*/
(function(){
'use strict';
var win = (typeof window !== 'undefined') ? window : ((typeof globalThis !== 'undefined') ? globalThis : {});
var VERSION = 152;

/* C 메이저 펜타토닉 1옥타브+ (C5→D5→E5→G5→A5→C6→D6→E6) — 연속 타격/매치/동전 피치 상승 */
var PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
var COMBO_RESET_SEC = 1.8;

/* 중복 폭주 방지 최소 간격(초) */
var GAP = {
  combo: 0.022, match: 0.025, coinStreak: 0.03,
  hit: 0.035, crit: 0.055, bossHorn: 0.7, bossKill: 0.5, ultBoom: 0.3,
  eggCrack: 0.03, eggHatch: 0.25, mergeOk: 0.045,
  cafeServe: 0.1, cafeFail: 0.1, cafeBell: 0.35,
  fishChomp: 0.035, fishSplash: 0.1,
  uiClick: 0.03, uiTab: 0.04, upgrade: 0.2
};
var SFX_NAMES = ['combo', 'match', 'coinStreak', 'hit', 'crit', 'bossHorn', 'bossKill', 'ultBoom',
  'eggCrack', 'eggHatch', 'mergeOk', 'cafeServe', 'cafeFail', 'cafeBell', 'fishChomp', 'fishSplash',
  'uiClick', 'uiTab', 'upgrade'];
var ALIAS = {
  coin: 'coinStreak', streak: 'coinStreak', pop: 'match', match3: 'match',
  boss: 'bossHorn', horn: 'bossHorn', bosshorn: 'bossHorn',
  kill: 'bossKill', bosskill: 'bossKill',
  ult: 'ultBoom', ultboom: 'ultBoom',
  egg: 'eggCrack', eggcrack: 'eggCrack', hatch: 'eggHatch', egghatch: 'eggHatch',
  merge: 'mergeOk', mergeok: 'mergeOk',
  serve: 'cafeServe', cafeserve: 'cafeServe', fail: 'cafeFail', cafefail: 'cafeFail',
  bell: 'cafeBell', cafebell: 'cafeBell',
  chomp: 'fishChomp', fishchomp: 'fishChomp', splash: 'fishSplash', fishsplash: 'fishSplash',
  click: 'uiClick', uiclick: 'uiClick', tab: 'uiTab', uitab: 'uiTab'
};

var stats = {
  plays: 0, errors: 0, osc: 0, noise: 0, events: 0,
  blocked: { noCtx: 0, mute: 0, volume: 0, suspended: 0, throttle: 0, hidden: 0 },
  byName: {}, last: null, lastFreqs: [], lastHitPitch: null
};
var _last = {};                       /* key -> ctx.currentTime 최근 발음 */
var _combo = { step: 0, at: -1e9 };
var _match = { step: 0, at: -1e9 };
var _coin  = { step: 0, at: -1e9 };
var _curFreqs = null;
var _api = null;

/* ---------------------------------------------------------------- AudioContext 재사용 (자체 생성 0) */
var _ctx = null;
var _ctxs = [];                       /* 모듈 로드 후 GameAudio 가 생성한 AudioContext 인스턴스 추적(생성자 훅) */
var _hookedCtors = [];
var _noiseBuf = null, _noiseCtx = null;

function recordCtx(inst){
  try {
    if (inst && typeof inst.createOscillator === 'function' && _ctxs.indexOf(inst) < 0) {
      _ctxs.push(inst);
      if (_ctxs.length > 6) _ctxs.shift();
    }
  } catch(e){}
}
function wrapCtor(Orig){
  if (!Orig || _hookedCtors.indexOf(Orig) >= 0) return Orig;
  try {
    _hookedCtors.push(Orig);
    if (typeof Proxy === 'function' && typeof Reflect === 'object' && typeof Reflect.construct === 'function') {
      return new Proxy(Orig, {
        construct: function(target, args){
          var inst = Reflect.construct(target, args);
          recordCtx(inst);
          return inst;
        }
      });
    }
  } catch(e){}
  return Orig;
}
function installCtxHook(){
  try {
    if (!win) return;
    var AC = win.AudioContext;
    if (AC && _hookedCtors.indexOf(AC) < 0) { var w1 = wrapCtor(AC); if (w1 !== AC) win.AudioContext = w1; }
    var WAC = win.webkitAudioContext;
    if (WAC && _hookedCtors.indexOf(WAC) < 0) { var w2 = wrapCtor(WAC); if (w2 !== WAC) win.webkitAudioContext = w2; }
  } catch(e){}
}
function getCtx(){
  try {
    if (_ctx && _ctx.state !== 'closed' && typeof _ctx.createOscillator === 'function') return _ctx;
    var c = null;
    /* 1) GameAudio 마스터 체인의 컴프레서/리미터 노드 → .context (AudioNode.context) */
    try { var comp = win.__v79Comp; if (comp && comp.context && typeof comp.context.createOscillator === 'function') c = comp.context; } catch(e){}
    try { if (!c) { var lim = win.__v135Limiter; if (lim && lim.context && typeof lim.context.createOscillator === 'function') c = lim.context; } } catch(e){}
    /* 2) GameAudio 가 직접 노출한 컨텍스트(있으면) */
    if (!c) {
      try {
        var GA = win.GameAudio;
        if (GA) {
          var cc = null;
          if (typeof GA.getContext === 'function') { try { cc = GA.getContext(); } catch(e){} }
          if (!cc && GA.ctx && typeof GA.ctx.createOscillator === 'function') cc = GA.ctx;
          if (!cc && GA._ctx && typeof GA._ctx.createOscillator === 'function') cc = GA._ctx;
          if (!cc && GA.audioCtx && typeof GA.audioCtx.createOscillator === 'function') cc = GA.audioCtx;
          if (cc && typeof cc.createOscillator === 'function') c = cc;
        }
      } catch(e){}
    }
    /* 3) 로드 이후 GameAudio 가 생성한 AudioContext 인스턴스(생성자 훅 추적) */
    if (!c) {
      for (var i = 0; i < _ctxs.length; i++) {
        var x = _ctxs[i];
        if (x && x.state !== 'closed' && typeof x.createOscillator === 'function') { c = x; break; }
      }
    }
    if (c) _ctx = c;
    return c || null;
  } catch(e){ return null; }
}
function outNode(ctx){
  /* GameAudio 마스터 체인(컴프레서→리미터→destination)이 같은 컨텍스트면 그쪽으로 합류 — 찌그러짐 0 */
  try {
    var comp = win.__v79Comp;
    if (comp && typeof comp.connect === 'function' && comp.context === ctx) return comp;
  } catch(e){}
  return ctx.destination;
}

/* ---------------------------------------------------------------- 뮤트/볼륨/가림 판정 (GameAudio 100% 존중) */
function isMuted(){
  try {
    var GA = win.GameAudio;
    if (GA) {
      if (typeof GA.isMuted === 'function') return !!GA.isMuted();
      if (typeof GA.status === 'function') { var s = GA.status(); if (s && typeof s.muted === 'boolean') return s.muted; }
    }
  } catch(e){}
  return false;
}
function sfxVol(){
  var v = 0.95;
  try {
    var GA = win.GameAudio;
    if (GA) {
      if (typeof GA.getVolumes === 'function') {
        var o = GA.getVolumes();
        if (o && typeof o.sfx === 'number' && isFinite(o.sfx)) v = o.sfx;
      } else if (typeof GA.status === 'function') {
        var s = GA.status();
        if (s && s.volumes && typeof s.volumes.sfx === 'number' && isFinite(s.volumes.sfx)) v = s.volumes.sfx;
      }
    }
  } catch(e){}
  if (!(v >= 0)) v = 0;
  if (v > 1) v = 1;
  return v;
}
function isHidden(){
  try { if (win.document && win.document.hidden) return true; } catch(e){}
  return false;
}

/* ---------------------------------------------------------------- 저수준 합성 헬퍼 (try/catch 0예외) */
function getNoiseBuf(ctx){
  try {
    if (_noiseBuf && _noiseCtx === ctx) return _noiseBuf;
    var sr = ctx.sampleRate || 44100;
    var len = Math.max(1, Math.floor(sr * 0.4));
    var buf = ctx.createBuffer(1, len, sr);
    try {
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch(e){}
    _noiseBuf = buf; _noiseCtx = ctx;
    return buf;
  } catch(e){ return null; }
}
function rampFreq(p, v, t){
  try { p.exponentialRampToValueAtTime(v, t); return; } catch(e){}
  try { p.linearRampToValueAtTime(v, t); return; } catch(e){}
  try { p.value = v; } catch(e){}
}
function tone(o){
  var ctx = getCtx(); if (!ctx) return false;
  var t = (ctx.currentTime || 0) + (o.delay || 0);
  var dur = Math.max(0.02, o.dur || 0.2);
  var att = Math.max(0.001, Math.min(o.attack || 0.004, dur * 0.6));
  var f = Math.max(20, Number(o.freq) || 440);
  var osc = ctx.createOscillator();
  var g = ctx.createGain();
  osc.type = o.type || 'sine';
  try { osc.frequency.setValueAtTime(f, t); } catch(e){}
  if (o.to && o.to !== f) rampFreq(osc.frequency, Math.max(20, o.to), t + dur);
  var last = osc;
  if (o.cutoff) {
    var flt = ctx.createBiquadFilter();
    flt.type = o.filterType || 'lowpass';
    try { flt.frequency.setValueAtTime(Math.max(20, o.cutoff), t); } catch(e){}
    if (o.q != null && flt.Q) { try { flt.Q.setValueAtTime(o.q, t); } catch(e){} }
    osc.connect(flt); last = flt;
  }
  var v = Math.max(0.0001, (o.vol == null ? 0.1 : o.vol) * sfxVol());
  try {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  } catch(e){ try { g.gain.value = v; } catch(e2){} }
  last.connect(g); g.connect(outNode(ctx));
  osc.start(t); osc.stop(t + dur + 0.03);
  stats.osc++;
  if (_curFreqs) _curFreqs.push(f);
  return true;
}
function noise(o){
  var ctx = getCtx(); if (!ctx) return false;
  var t = (ctx.currentTime || 0) + (o.delay || 0);
  var dur = Math.max(0.012, o.dur || 0.1);
  var att = Math.max(0.001, Math.min(o.attack || 0.003, dur * 0.6));
  var f0 = Math.max(20, o.f0 || 1800);
  var src = ctx.createBufferSource();
  try { var buf = getNoiseBuf(ctx); if (buf) { src.buffer = buf; src.loop = true; } } catch(e){}
  try { if (src.playbackRate && src.playbackRate.setValueAtTime) src.playbackRate.setValueAtTime(o.rate || 1, t); } catch(e){}
  var flt = ctx.createBiquadFilter();
  flt.type = o.type || 'bandpass';
  try { flt.frequency.setValueAtTime(f0, t); } catch(e){}
  if (o.f1 && o.f1 !== f0) rampFreq(flt.frequency, Math.max(20, o.f1), t + dur);
  if (o.q != null && flt.Q) { try { flt.Q.setValueAtTime(o.q, t); } catch(e){} }
  var g = ctx.createGain();
  var v = Math.max(0.0001, (o.vol == null ? 0.1 : o.vol) * sfxVol());
  try {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  } catch(e){ try { g.gain.value = v; } catch(e2){} }
  src.connect(flt); flt.connect(g); g.connect(outNode(ctx));
  src.start(t); src.stop(t + dur + 0.02);
  stats.noise++;
  return true;
}
/* 저음 펀치(사인 서브) + 중역 어택(밴드패스 노이즈) — 얇은 비프 대신 3층 바디 (v172: 컷오프·Q 따뜻하게) */
function punch(freq, to, vol, dur, mid){
  tone({ freq: freq, to: to, type: 'sine', cutoff: 560, dur: dur, vol: vol, attack: 0.002 });
  if (mid) noise({ type: 'bandpass', f0: mid, f1: 320, q: 0.9, dur: Math.min(0.07, dur + 0.005), vol: vol * 0.42, attack: 0.002, delay: 0.002 });
}
/* ================================================================ v172(#71383) 원신 판타지 톤 — 크리스탈/하프/글로켄슈필 + 따뜻한 금속 공명
   · 히트/베기 = 묵직하고 깔끔한 금속 공명(밴드패스) + 짧은 타격 저음(따뜻한 lowpass 컷오프)
   · 콤보/획득 = 영롱한 크리스탈/하프/글로켄슈필 펜타토닉 상행(배음·디케이 부드럽게)
   · 고주파 띡띡(square 0 · sawtooth 는 저역 컷오프만) 절제 · 스로틀 GAP 유지 */
var V172_TONE = { ver: 172, tone: 'genshin-fantasy', crystalMaxCut: 6400, metalBand: [1480, 720], metalCut: 2500, squareCount: 0 };
function crystal(freq, o){
  o = o || {};
  var f = Math.max(60, +freq || 523.25);
  var dur = o.dur || 0.38, vol = o.vol == null ? 0.075 : o.vol, dl = o.delay || 0;
  var cut = Math.min(V172_TONE.crystalMaxCut, 1500 + f * 2.0);   /* 따뜻한 상한 — 찌르는 고역 억제 */
  /* 하프/글로켄슈필 기본음 — 부드러운 어택 + 완만한 지수 디케이 */
  tone({ freq: f, to: f, type: 'triangle', cutoff: cut, dur: dur, vol: vol, attack: 0.006, delay: dl });
  /* 크리스탈 배음 — 옥타브(부드러운 사인) + 12도(아주 약하게) */
  if (o.oct !== false) tone({ freq: f * 2, to: f * 2, type: 'sine', cutoff: Math.min(7000, cut * 1.15), dur: dur * 0.64, vol: vol * 0.34, attack: 0.004, delay: dl + 0.008 });
  if (!o.light) tone({ freq: f * 3, to: f * 3, type: 'sine', cutoff: Math.min(7400, cut * 1.2), dur: dur * 0.36, vol: vol * 0.12, attack: 0.004, delay: dl + 0.014 });
  /* 글로켄슈필 반짝임 — 고역 하이패스 대신 낮은 밴드패스 노이즈 한 점 */
  if (o.sparkle !== false) noise({ type: 'bandpass', f0: Math.min(3600, f * 2.4), f1: Math.min(4400, f * 2.8), q: 1.6, dur: Math.min(0.16, 0.05 + dur * 0.28), vol: vol * 0.17, attack: 0.01, delay: dl + 0.006 });
}
function metalReso(p, vol, opt){
  p = p || 1; vol = vol == null ? 1 : vol; opt = opt || {};
  var dl = opt.delay || 0;
  /* 묵직하고 깔끔한 금속 공명 — 따뜻한 밴드패스 "팅" + 낮은 사인 부분음 2개 */
  noise({ type: 'bandpass', f0: 1480 * p, f1: 720 * p, q: 2.2, dur: opt.dur || 0.075, vol: 0.085 * vol, attack: 0.0025, delay: dl });
  tone({ freq: 587.33 * p, to: 587.33 * p, type: 'sine', cutoff: V172_TONE.metalCut, dur: 0.13, vol: 0.036 * vol, attack: 0.003, delay: dl + 0.004 });
  tone({ freq: 880 * p, to: 880 * p, type: 'sine', cutoff: V172_TONE.metalCut + 400, dur: 0.095, vol: 0.023 * vol, attack: 0.003, delay: dl + 0.006 });
}
/* 크리티컬 금속-크리스탈 공명 (v172: 비조화 배음 중 고역은 아주 약한 사인으로 절제) */
function critLayers(p){
  p = p || 1;
  var parts = [1174.66, 1760, 2637, 4698.6];
  for (var i = 0; i < parts.length; i++) {
    tone({ freq: parts[i] * p, to: parts[i] * p * 0.985, type: i < 2 ? 'triangle' : 'sine', cutoff: 5200,
      dur: 0.27 - i * 0.05, vol: 0.055 - i * 0.011, attack: 0.002, delay: 0.004 + i * 0.006 });
  }
  /* 절제된 공기 반짝임 — 하이패스 5200 유지하되 음량·길이 대폭 축소(쨍 히스 제거) */
  noise({ type: 'highpass', f0: 5200 * p, f1: 7800 * p, q: 0.7, dur: 0.085, vol: 0.032, attack: 0.004, delay: 0.004 });
  tone({ freq: 880 * p, to: 1318.51 * p, type: 'sine', cutoff: 4000, dur: 0.13, vol: 0.04, attack: 0.003, delay: 0.002 });
}

/* ---------------------------------------------------------------- 게이트 (스로틀 · 뮤트 · 볼륨 · 잠금) */
function gate(key, gap){
  if (isHidden()) { stats.blocked.hidden++; return false; }
  var ctx = getCtx();
  if (!ctx) { stats.blocked.noCtx++; return false; }
  if (isMuted()) { stats.blocked.mute++; return false; }
  var v = sfxVol();
  if (!(v > 0.0001)) { stats.blocked.volume++; return false; }
  if (ctx.state !== 'running') { stats.blocked.suspended++; return false; }
  var now = ctx.currentTime || 0;
  if (gap > 0 && _last[key] != null && (now - _last[key]) < gap) { stats.blocked.throttle++; return false; }
  _last[key] = now;
  return true;
}
function play(key, gap, fn){
  try { if (!gate(key, gap)) return false; } catch(e){ stats.errors++; return false; }
  try {
    _curFreqs = [];
    var meta = fn();
    if (meta === false) { _curFreqs = null; return false; }
    stats.plays++;
    stats.byName[key] = (stats.byName[key] || 0) + 1;
    stats.lastFreqs = _curFreqs.slice();
    _curFreqs = null;
    var info = { name: key };
    if (meta && typeof meta === 'object') {
      for (var k in meta) if (Object.prototype.hasOwnProperty.call(meta, k)) info[k] = meta[k];
    }
    stats.last = info;
    emit('v152:sfx', info);
    return true;
  } catch(e){ stats.errors++; _curFreqs = null; return false; }
}

/* ---------------------------------------------------------------- 전역 이벤트 브릿지 (재귀 0 마커) */
function emit(type, detail){
  try {
    if (!win || typeof win.dispatchEvent !== 'function') return;
    var d = {};
    if (detail) for (var k in detail) if (Object.prototype.hasOwnProperty.call(detail, k)) d[k] = detail[k];
    d._src = 'sfxjuice';
    var ev;
    if (typeof win.CustomEvent === 'function') ev = new win.CustomEvent(type, { detail: d });
    else { ev = { type: type, detail: d }; try { if (typeof Event === 'function') ev = new Event(type); ev.detail = d; } catch(e){} }
    win.dispatchEvent(ev);
    stats.events++;
  } catch(e){}
}

/* ================================================================ 1) 콤보 피치 상승 엔진 */
function combo(n){
  return play('combo', GAP.combo, function(){
    var ctx = getCtx(); var now = ctx.currentTime || 0;
    var fresh = (now - _combo.at) > COMBO_RESET_SEC;
    if (fresh) _combo.step = 0;
    var idx;
    if (n == null || !isFinite(Number(n))) {
      idx = fresh ? 0 : Math.min(7, _combo.step + 1);
      _combo.step = idx;
    } else {
      var k = Math.max(1, Math.floor(Number(n)));
      idx = Math.min(7, k - 1);
      _combo.step = idx;
    }
    _combo.at = now;
    var f = PENTA[idx];
    /* v172: 영롱한 크리스탈/하프/글로켄슈필 펜타토닉 상행 — 따뜻한 저음 펀치 + 부드러운 배음·디케이 */
    punch(170 + idx * 9, 70 + idx * 2, 0.24, 0.075, 880 + idx * 40);
    crystal(f, { dur: 0.38 + Math.min(0.18, idx * 0.02), vol: 0.085, light: idx < 3, sparkle: true });
    if (idx >= 3) crystal(f * 2, { dur: 0.24, vol: 0.02, delay: 0.05, light: true, sparkle: false });
    if (idx >= 5) crystal(f * 1.5, { dur: 0.28, vol: 0.022, delay: 0.07, light: true, sparkle: false });
    emit('cpl:combo', { source: 'combo', n: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, tone: 'genshin-fantasy' };
  });
}
function match(chain){
  return play('match', GAP.match, function(){
    var ctx = getCtx(); var now = ctx.currentTime || 0;
    var fresh = (now - _match.at) > COMBO_RESET_SEC;
    if (fresh) _match.step = 0;
    var idx;
    if (chain == null || !isFinite(Number(chain))) {
      idx = fresh ? 0 : Math.min(7, _match.step + 1);
      _match.step = idx;
    } else {
      var k = Math.max(1, Math.floor(Number(chain)));
      idx = Math.min(7, k - 1);
      _match.step = idx;
    }
    _match.at = now;
    var f = PENTA[idx];
    var f2 = PENTA[Math.min(7, idx + 1)];
    /* v172: 크리스탈 아르페지오 상행 — 하프/글로켄슈필 배음 */
    punch(180 + idx * 10, 82, 0.24, 0.07, 1050);
    crystal(f, { dur: 0.40, vol: 0.08, light: idx < 4 });
    crystal(f2, { dur: 0.30, vol: 0.042, delay: 0.042, light: true, sparkle: false });
    if (idx >= 2) crystal(PENTA[Math.min(7, idx + 2)], { dur: 0.30, vol: 0.034, delay: 0.084, light: true, sparkle: false });
    emit('cpl:combo', { source: 'match', n: idx + 1, chain: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, chain: idx + 1, tone: 'genshin-fantasy' };
  });
}
function coinStreak(n){
  return play('coinStreak', GAP.coinStreak, function(){
    var ctx = getCtx(); var now = ctx.currentTime || 0;
    var fresh = (now - _coin.at) > COMBO_RESET_SEC;
    if (fresh) _coin.step = 0;
    var idx;
    if (n == null || !isFinite(Number(n))) {
      idx = fresh ? 0 : Math.min(7, _coin.step + 1);
      _coin.step = idx;
    } else {
      var k = Math.max(1, Math.floor(Number(n)));
      idx = Math.min(7, k - 1);
      _coin.step = idx;
    }
    _coin.at = now;
    var f = PENTA[idx], f2 = PENTA[Math.min(7, idx + 1)];
    /* v172: 금빛 크리스탈 차임 2음 + 글로켄슈필 윤슬 — 고역 하이패스 히스 폐지 */
    crystal(f, { dur: 0.30, vol: 0.072, light: true, sparkle: false });
    crystal(f2, { dur: 0.44, vol: 0.07, delay: 0.055, light: true });
    crystal(f2 * 2, { dur: 0.30, vol: 0.018, delay: 0.062, light: true, sparkle: false });
    emit('cpl:combo', { source: 'coinStreak', n: idx + 1, streak: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, streak: idx + 1, tone: 'genshin-fantasy' };
  });
}

/* ================================================================ 2) 전투·타격감 레이어 */
function hit(opt){
  return play('hit', GAP.hit, function(){
    var p = 1 + (Math.random() * 2 - 1) * 0.06;   /* ±6% 미세 랜덤 피치 — 기계음 0 */
    stats.lastHitPitch = p;
    /* v172(#71383): 묵직하고 깔끔한 금속 공명 + 짧은 타격 저음(따뜻한 lowpass/bandpass 컷오프) — 고역 하이패스 히스 폐지 */
    tone({ freq: 150 * p, to: 52 * p, type: 'sine', cutoff: 480, dur: 0.085, vol: 0.35, attack: 0.002 });
    noise({ type: 'bandpass', f0: 900 * p, f1: 300 * p, q: 0.8, dur: 0.062, vol: 0.17, attack: 0.0015 });
    metalReso(p, 1.0);
    tone({ freq: 300 * p, to: 150 * p, type: 'triangle', cutoff: 1500, dur: 0.06, vol: 0.075, attack: 0.002, delay: 0.004 });
    var isCrit = !!(opt && (opt.crit || opt.critical));
    if (isCrit) critLayers(p);
    return { pitch: Math.round(p * 10000) / 10000, crit: isCrit, tone: 'genshin-fantasy' };
  });
}
function crit(){
  return play('crit', GAP.crit, function(){
    var p = 1 + (Math.random() * 2 - 1) * 0.04;
    stats.lastHitPitch = p;
    /* v172: 크리티컬 = 더 묵직한 저음 타격 + 금속 공명 + 영롱한 크리스탈 공명(배음 절제) */
    tone({ freq: 210 * p, to: 60 * p, type: 'sine', cutoff: 460, dur: 0.12, vol: 0.36, attack: 0.002 });
    tone({ freq: 420 * p, to: 180 * p, type: 'triangle', cutoff: 1500, dur: 0.07, vol: 0.085, attack: 0.002 });
    noise({ type: 'bandpass', f0: 950 * p, f1: 320, q: 1.1, dur: 0.075, vol: 0.17, attack: 0.0015 });
    metalReso(p * 1.18, 1.25, { dur: 0.095 });
    critLayers(p);
    return { pitch: Math.round(p * 10000) / 10000, tone: 'genshin-fantasy' };
  });
}
function bossHorn(){
  return play('bossHorn', GAP.bossHorn, function(){
    /* v172: 다크 판타지 뿔나팔 — 낮은 톱니는 컷오프 420의 따뜻한 브라스로만(사각파 폐지) */
    tone({ freq: 110, to: 55, type: 'sawtooth', cutoff: 420, dur: 0.9, vol: 0.2, attack: 0.045 });
    tone({ freq: 82.4, to: 41.2, type: 'triangle', cutoff: 300, dur: 0.86, vol: 0.16, attack: 0.035, delay: 0.02 });
    tone({ freq: 55, to: 32, type: 'sine', cutoff: 240, dur: 1.02, vol: 0.32, attack: 0.02 });
    tone({ freq: 164.81, to: 110, type: 'triangle', cutoff: 520, dur: 0.72, vol: 0.09, attack: 0.06, delay: 0.28 });
    noise({ type: 'lowpass', f0: 380, f1: 80, q: 0.8, dur: 0.72, vol: 0.15, attack: 0.05 });
    emit('cpl:boss', { phase: 'appear' });
    return { phase: 'appear', tone: 'genshin-fantasy' };
  });
}
function bossKill(){
  return play('bossKill', GAP.bossKill, function(){
    var stages = [
      { d: 0.00, notes: [523.25, 659.25, 783.99] },
      { d: 0.16, notes: [698.46, 880.00, 1046.50] },
      { d: 0.34, notes: [1046.50, 1318.51, 1567.98, 2093.00] }
    ];
    /* v172: 영롱한 하프/글로켄슈필 3단 상승 화음 + 묵직한 서브 붐(고역 하이패스 폐지) */
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s];
      for (var i = 0; i < st.notes.length; i++) {
        crystal(st.notes[i], { dur: s === 2 ? 0.62 : 0.34, vol: s === 2 ? 0.055 : 0.05, delay: st.d + i * 0.014, light: true, sparkle: s === 2 });
      }
      tone({ freq: st.notes[0] / 2, to: st.notes[0] / 2, type: 'sine', cutoff: 1000, dur: 0.26, vol: 0.05, attack: 0.006, delay: st.d });
    }
    tone({ freq: 120, to: 36, type: 'sine', cutoff: 520, dur: 0.44, vol: 0.34, attack: 0.003, delay: 0.34 });
    noise({ type: 'lowpass', f0: 900, f1: 80, dur: 0.42, vol: 0.2, attack: 0.003, delay: 0.34 });
    noise({ type: 'bandpass', f0: 2200, f1: 3200, q: 1.2, dur: 0.34, vol: 0.045, attack: 0.03, delay: 0.36 });
    emit('cpl:boss', { phase: 'kill' });
    return { phase: 'kill', stages: 3, tone: 'genshin-fantasy' };
  });
}
function ultBoom(){
  return play('ultBoom', GAP.ultBoom, function(){
    /* v172: 충전은 따뜻한 상승 스웰(톱니는 컷오프 520 저역만) → 착탄 서브 붐 + 크리스탈 윤슬 */
    tone({ freq: 140, to: 680, type: 'sawtooth', cutoff: 520, dur: 0.28, vol: 0.08, attack: 0.035 });
    tone({ freq: 140, to: 680, type: 'triangle', cutoff: 2400, dur: 0.28, vol: 0.10, attack: 0.03 });
    noise({ type: 'bandpass', f0: 380, f1: 2600, q: 0.9, dur: 0.28, vol: 0.055, attack: 0.035 });
    /* 착탄 서브 붐 + 배열 */
    var d = 0.28;
    tone({ freq: 130, to: 32, type: 'sine', cutoff: 460, dur: 0.42, vol: 0.42, attack: 0.002, delay: d });
    tone({ freq: 260, to: 70, type: 'triangle', cutoff: 1400, dur: 0.16, vol: 0.09, attack: 0.002, delay: d + 0.004 });
    noise({ type: 'lowpass', f0: 1000, f1: 80, q: 0.8, dur: 0.46, vol: 0.28, attack: 0.003, delay: d });
    noise({ type: 'bandpass', f0: 1500, f1: 480, q: 0.9, dur: 0.16, vol: 0.15, attack: 0.002, delay: d + 0.01 });
    noise({ type: 'bandpass', f0: 2800, f1: 3600, q: 1.3, dur: 0.24, vol: 0.05, attack: 0.02, delay: d + 0.06 });
    var sh = [1568, 2093, 2637];
    for (var i = 0; i < sh.length; i++) crystal(sh[i], { dur: 0.34, vol: 0.034, delay: d + 0.06 + i * 0.035, light: true, sparkle: false });
    return { charge: 0.28, stages: 2, tone: 'genshin-fantasy' };
  });
}

/* ================================================================ 3) 생활·미니게임 전용 효과음 */
function eggCrack(){
  return play('eggCrack', GAP.eggCrack, function(){
    /* v172: 고역 하이패스 대신 따뜻한 밴드패스 크랙 — 껍질 "짜각"이 둥글게 */
    noise({ type: 'bandpass', f0: 2100, f1: 1500, q: 1.6, dur: 0.03, vol: 0.11, attack: 0.0015 });
    noise({ type: 'bandpass', f0: 1500, f1: 760, q: 1.3, dur: 0.05, vol: 0.14, attack: 0.0015, delay: 0.032 });
    tone({ freq: 660, to: 420, type: 'triangle', cutoff: 1800, dur: 0.05, vol: 0.055, attack: 0.002, delay: 0.032 });
    tone({ freq: 120, to: 70, type: 'sine', cutoff: 420, dur: 0.055, vol: 0.075, attack: 0.002, delay: 0.032 });
    return { cracks: 2, tone: 'genshin-fantasy' };
  });
}
function eggHatch(){
  return play('eggHatch', GAP.eggHatch, function(){
    /* v172: 펑! + 크리스탈/하프 펜타토닉 상승 아르페지오 + 글로켄슈필 윤슬 */
    tone({ freq: 220, to: 70, type: 'sine', cutoff: 520, dur: 0.14, vol: 0.3, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1400, f1: 420, q: 0.9, dur: 0.15, vol: 0.15, attack: 0.0015 });
    var arp = [523.25, 659.25, 783.99, 1046.50];
    for (var i = 0; i < arp.length; i++) crystal(arp[i], { dur: 0.4, vol: 0.062, delay: 0.07 + i * 0.055, oct: false, light: true, sparkle: i === arp.length - 1 });
    crystal(1318.51, { dur: 0.52, vol: 0.04, delay: 0.30, light: true, sparkle: false });
    return { notes: arp.length, tone: 'genshin-fantasy' };
  });
}
function mergeOk(tier){
  return play('mergeOk', GAP.mergeOk, function(){
    var t = Number(tier); if (!isFinite(t)) t = 1;
    var k = Math.max(0, Math.min(7, Math.floor(t) - 1));
    var f = PENTA[k];
    /* v172: 크리스탈 화음 상승 — 등급이 높을수록 배음·화음이 풍성해진다 */
    punch(170 + k * 6, 80, 0.22, 0.06, 900);
    crystal(f, { dur: 0.46, vol: 0.08, light: k < 2 });
    crystal(PENTA[Math.min(7, k + 1)], { dur: 0.4, vol: 0.046, delay: 0.05, light: true, sparkle: false });
    if (k >= 2) crystal(PENTA[Math.min(7, k + 2)], { dur: 0.42, vol: 0.036, delay: 0.1, light: true, sparkle: false });
    if (k >= 3) crystal(f * 2, { dur: 0.34, vol: 0.024, delay: 0.07, light: true, sparkle: false });
    return { tier: k + 1, pitch: f, idx: k, tone: 'genshin-fantasy' };
  });
}
function cafeServe(){
  return play('cafeServe', GAP.cafeServe, function(){
    /* v172: 성공 = 따뜻한 팝 + 크리스탈/글로켄슈필 3음 벨(배음 부드럽게) */
    tone({ freq: 420, to: 180, type: 'sine', cutoff: 1100, dur: 0.07, vol: 0.1, attack: 0.002 });
    crystal(1318.51, { dur: 0.52, vol: 0.062, delay: 0.02, light: true, sparkle: false });
    crystal(1760, { dur: 0.46, vol: 0.045, delay: 0.02, light: true, sparkle: true });
    crystal(2637.02, { dur: 0.34, vol: 0.024, delay: 0.026, light: true, sparkle: false });
    return { bell: true, tone: 'genshin-fantasy' };
  });
}
function cafeFail(){
  return play('cafeFail', GAP.cafeFail, function(){
    /* v172: 사각 버즈 폐지 — 따뜻한 저음 하강 2단(트라이앵글·낮은 컷오프)으로 은근하게 */
    tone({ freq: 220, to: 180, type: 'triangle', cutoff: 760, dur: 0.12, vol: 0.085, attack: 0.006 });
    tone({ freq: 180, to: 120, type: 'triangle', cutoff: 640, dur: 0.17, vol: 0.085, attack: 0.006, delay: 0.105 });
    noise({ type: 'lowpass', f0: 600, f1: 260, dur: 0.13, vol: 0.045, attack: 0.004, delay: 0.105 });
    return { fail: true, tone: 'genshin-fantasy' };
  });
}
function cafeBell(){
  return play('cafeBell', GAP.cafeBell, function(){
    /* v172: VIP 딩동 벨 — 크리스탈/하프 긴 여운, 고역 하이패스 폐지 */
    crystal(1318.51, { dur: 0.56, vol: 0.062, delay: 0, light: true, sparkle: false });
    crystal(1046.50, { dur: 0.82, vol: 0.07, delay: 0.28, light: true, sparkle: true });
    return { notes: 2, ding: 1318.51, dong: 1046.5, tone: 'genshin-fantasy' };
  });
}
function fishChomp(){
  return play('fishChomp', GAP.fishChomp, function(){
    tone({ freq: 180, to: 60, type: 'sine', cutoff: 520, dur: 0.1, vol: 0.3, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1800, f1: 350, q: 1.1, dur: 0.09, vol: 0.17, attack: 0.0015 });
    noise({ type: 'bandpass', f0: 3000, f1: 2100, q: 1.4, dur: 0.035, vol: 0.05, attack: 0.002, delay: 0.012 }); /* v172: 고역 스냅 → 따뜻한 밴드패스 */
    noise({ type: 'lowpass', f0: 820, f1: 200, dur: 0.075, vol: 0.12, attack: 0.002, delay: 0.052 });
    return { chomp: true, tone: 'genshin-fantasy' };
  });
}
function fishSplash(){
  return play('fishSplash', GAP.fishSplash, function(){
    noise({ type: 'bandpass', f0: 1400, f1: 380, q: 0.8, dur: 0.32, vol: 0.16, attack: 0.01 });
    noise({ type: 'bandpass', f0: 2400, f1: 3600, q: 1.1, dur: 0.16, vol: 0.042, attack: 0.008, delay: 0.02 }); /* v172: 하이패스 → 밴드패스 */
    tone({ freq: 380, to: 720, type: 'sine', cutoff: 2600, dur: 0.08, vol: 0.06, attack: 0.004, delay: 0.08 });
    tone({ freq: 520, to: 980, type: 'sine', cutoff: 3000, dur: 0.07, vol: 0.05, attack: 0.004, delay: 0.16 });
    tone({ freq: 640, to: 1100, type: 'sine', cutoff: 3400, dur: 0.06, vol: 0.04, attack: 0.004, delay: 0.23 });
    return { splash: true, bubbles: 3, tone: 'genshin-fantasy' };
  });
}
function uiClick(){
  return play('uiClick', GAP.uiClick, function(){
    /* v172: 원신 다크 슬레이트+골드 UI — 따뜻한 목금 팝 + 은은한 크리스탈 글린트 */
    tone({ freq: 520, to: 380, type: 'triangle', cutoff: 1400, dur: 0.05, vol: 0.095, attack: 0.003 });
    tone({ freq: 240, to: 160, type: 'sine', cutoff: 700, dur: 0.055, vol: 0.065, attack: 0.003 });
    noise({ type: 'lowpass', f0: 900, f1: 420, dur: 0.022, vol: 0.032, attack: 0.0015 });
    crystal(783.99, { dur: 0.14, vol: 0.016, delay: 0.006, light: true, sparkle: false });
    return { click: true, tone: 'genshin-fantasy' };
  });
}
function uiTab(){
  return play('uiTab', GAP.uiTab, function(){
    /* v172: 탭 전환 — 글라스/골드 두 단 톡 + 부드러운 윤슬(하이패스 틱 폐지) */
    tone({ freq: 620, to: 660, type: 'triangle', cutoff: 1600, dur: 0.05, vol: 0.06, attack: 0.003 });
    tone({ freq: 780, to: 880, type: 'triangle', cutoff: 2000, dur: 0.065, vol: 0.06, attack: 0.003, delay: 0.04 });
    noise({ type: 'bandpass', f0: 1900, f1: 2600, q: 1.4, dur: 0.04, vol: 0.026, attack: 0.004, delay: 0.004 });
    return { tab: true, tone: 'genshin-fantasy' };
  });
}
function upgrade(){
  return play('upgrade', GAP.upgrade, function(){
    /* v172: 철컥(사각파 폐지 → 따뜻한 트라이앵글·낮은 컷오프) → 크리스탈/하프 상승 차임 */
    tone({ freq: 150, to: 70, type: 'triangle', cutoff: 620, dur: 0.085, vol: 0.12, attack: 0.003 });
    tone({ freq: 120, to: 50, type: 'sine', cutoff: 480, dur: 0.095, vol: 0.21, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1100, f1: 480, q: 1.1, dur: 0.055, vol: 0.09, attack: 0.0015 });
    var notes = [1318.51, 1567.98, 2093.00];
    for (var i = 0; i < notes.length; i++) crystal(notes[i], { dur: 0.46, vol: 0.056 - i * 0.006, delay: 0.1 + i * 0.045, light: i === 2, sparkle: i === 2 });
    crystal(2637.02, { dur: 0.42, vol: 0.026, delay: 0.19, light: true, sparkle: false });
    return { clunk: true, ring: 3, tone: 'genshin-fantasy' };
  });
}

/* ================================================================ 4) 안전 래핑 · 이벤트 브릿지 */
var _listeners = [];
var _listenerAttached = false;
var _gWrapDepth = 0;
var _vWrapDepth = 0;
var _attached = false;
var _wraps = [];

function markWrapped(fn){
  try { Object.defineProperty(fn, '__v152SfxJuice', { value: true, configurable: true }); }
  catch(e){ try { fn.__v152SfxJuice = true; } catch(e2){} }
  return fn;
}
function dispatch(name, a, b){
  try {
    var raw = String(name == null ? '' : name).trim();
    var key = ALIAS[raw] || ALIAS[raw.toLowerCase()] || raw;
    if (SFX_NAMES.indexOf(key) >= 0) return _api[key](a, b);
    /* 알 수 없는 이름은 기존 GameAudio 메서드로 안전 폴백(Proxy 미정의 별칭은 무해 no-op) */
    var GA = win.GameAudio;
    if (GA) {
      var f = GA[key];
      if (typeof f === 'function' && !f.__v152SfxJuice) return f(a, b);
    }
    return false;
  } catch(e){ stats.errors++; return false; }
}
function wrapOwnGameAudio(host, prop, orig){
  try {
    var w = function(name, a, b){
      if (_gWrapDepth > 0) return false;   /* 래퍼 재진입 = 재귀 0 */
      var res;
      _gWrapDepth++;
      try { res = orig.apply(this, arguments); } catch(e){ stats.errors++; res = false; }
      _gWrapDepth--;
      try { var r2 = dispatch(name, a, b); if (res === undefined) res = r2; }
      catch(e){ stats.errors++; }
      return res;
    };
    markWrapped(w);
    host[prop] = w;
    _wraps.push({ host: host, prop: prop });
    return w;
  } catch(e){ return orig; }
}
function installOwnGameAudio(host, prop){
  try {
    var fn = markWrapped(function(name, a, b){ return dispatch(name, a, b); });
    host[prop] = fn;
    return fn;
  } catch(e){ return null; }
}
function ensureGameAudioHooks(){
  try {
    var GA = win && win.GameAudio;
    if (!GA) return;
    var props = ['playSfx', 'sfx'];
    for (var i = 0; i < props.length; i++) {
      var p = props[i];
      var own = false, cur = null;
      try { own = Object.prototype.hasOwnProperty.call(GA, p); cur = own ? GA[p] : null; } catch(e){}
      if (cur && cur.__v152SfxJuice) continue;             /* 이미 래핑됨 — 중복 래핑 0 */
      if (typeof cur === 'function') wrapOwnGameAudio(GA, p, cur);
      else installOwnGameAudio(GA, p);
    }
  } catch(e){}
}
/* V96.sfx · W.sfx 같은 기존 게임 디스패처: 원본 100% 유지 + 큐레이션된 손맛 레이어만 얹음 */
function enhanceDispatcherSfx(name, a, b){
  var raw = String(name == null ? '' : name);
  if (raw === 'pop') return combo(a != null ? a : 1);
  if (raw === 'coin') return coinStreak(a != null ? a : undefined);
  if (raw === 'flip') return uiClick();
  if (raw === 'select') return uiTab();
  if (raw === 'boom') return crit();
  return false;
}
function wrapSfxDispatcher(host, prop, enhance){
  try {
    if (!host) return;
    var orig = host[prop];
    if (typeof orig !== 'function' || orig.__v152SfxJuice) return;
    var w = function(name, a, b){
      if (_vWrapDepth > 0) return undefined;             /* 자기 재진입 = 재귀 0 */
      var res;
      _vWrapDepth++;
      try { res = orig.apply(this, arguments); } catch(e){ stats.errors++; }
      _vWrapDepth--;
      try { if (enhance) enhance(name, a, b); } catch(e){ stats.errors++; }
      return res;
    };
    markWrapped(w);
    host[prop] = w;
    _wraps.push({ host: host, prop: prop });
  } catch(e){}
}
function onEvt(type, fn){
  try {
    if (win && typeof win.addEventListener === 'function') {
      win.addEventListener(type, fn);
      _listeners.push({ type: type, fn: fn });
    }
  } catch(e){}
}
function attachListeners(){
  if (_listenerAttached) return;
  _listenerAttached = true;
  onEvt('v152:sfx', function(ev){
    try {
      var d = ev && ev.detail;
      if (d && d._src === 'sfxjuice') return;
      if (typeof d === 'string') { dispatch(d); return; }
      if (d && typeof d === 'object') {
        var nm = d.name || d.type || d.sfx;
        var arg = d.n != null ? d.n : (d.value != null ? d.value : (d.chain != null ? d.chain : (d.count != null ? d.count : d.arg)));
        dispatch(nm, arg, d.b);
      }
    } catch(e){ stats.errors++; }
  });
  onEvt('cpl:combo', function(ev){
    try {
      var d = ev && ev.detail;
      if (d && d._src === 'sfxjuice') return;
      var n = (typeof d === 'number') ? d : (d && (d.n != null ? d.n : (d.count != null ? d.count : (d.combo != null ? d.combo : d.value))));
      combo(n != null ? n : undefined);
    } catch(e){ stats.errors++; }
  });
  onEvt('cpl:boss', function(ev){
    try {
      var d = ev && ev.detail;
      if (d && d._src === 'sfxjuice') return;
      var ph = (typeof d === 'string') ? d : (d && (d.phase || d.type || d.name || d.event)) || '';
      if (/kill|die|dead|defeat|down|victory/i.test(String(ph))) bossKill(); else bossHorn();
    } catch(e){ stats.errors++; }
  });
  /* 지연 로드(늦게 정의되는 V96 등) 대비 — 첫 제스처 1회 재부착(멱등) */
  onEvt('pointerdown', function(){ try { attach(); } catch(e){} });
}
function attach(){
  installCtxHook();
  ensureGameAudioHooks();
  try {
    var C = win && win.CPL;
    if (C) {
      if (C.V96 && C.V96.sfx) wrapSfxDispatcher(C.V96, 'sfx', enhanceDispatcherSfx);
      if (C.W && C.W.sfx) wrapSfxDispatcher(C.W, 'sfx', enhanceDispatcherSfx);
    }
  } catch(e){}
  attachListeners();
  _attached = true;
  return _api;
}

/* ================================================================ 상태 · 리셋 · 공개 API */
function state(){
  var ctx = getCtx();
  var now = ctx ? (ctx.currentTime || 0) : 0;
  return {
    version: VERSION,
    hasCtx: !!ctx,
    ctxState: ctx ? ctx.state : null,
    muted: isMuted(),
    sfxVol: Math.round(sfxVol() * 1000) / 1000,
    combo: { step: _combo.step, idle: ctx ? Math.round((now - _combo.at) * 100) / 100 : null },
    match: { step: _match.step, at: _match.at },
    coin: { step: _coin.step, at: _coin.at },
    attached: _attached,
    listeners: _listeners.length
  };
}
function reset(){
  _last = {};
  _combo = { step: 0, at: -1e9 };
  _match = { step: 0, at: -1e9 };
  _coin  = { step: 0, at: -1e9 };
  stats.lastHitPitch = null;
  return true;
}
function statsSnap(){
  var ctx = getCtx();
  var byName = {};
  for (var k in stats.byName) if (Object.prototype.hasOwnProperty.call(stats.byName, k)) byName[k] = stats.byName[k];
  var lastCopy = null;
  if (stats.last) { lastCopy = {}; for (var k2 in stats.last) if (Object.prototype.hasOwnProperty.call(stats.last, k2)) lastCopy[k2] = stats.last[k2]; }
  return {
    version: VERSION,
    plays: stats.plays,
    errors: stats.errors,
    osc: stats.osc,
    noise: stats.noise,
    blocked: { noCtx: stats.blocked.noCtx, mute: stats.blocked.mute, volume: stats.blocked.volume,
      suspended: stats.blocked.suspended, throttle: stats.blocked.throttle, hidden: stats.blocked.hidden },
    byName: byName,
    events: stats.events,
    last: lastCopy,
    lastFreqs: (stats.lastFreqs || []).slice(),
    lastHitPitch: stats.lastHitPitch,
    hasCtx: !!ctx,
    ctxState: ctx ? ctx.state : null,
    muted: isMuted(),
    sfxVol: sfxVol(),
    attached: _attached,
    wraps: _wraps.length,
    listeners: _listeners.length
  };
}

_api = {
  version: VERSION,
  name: 'SfxJuice',
  combo: combo,
  match: match,
  coinStreak: coinStreak,
  hit: hit,
  crit: crit,
  bossHorn: bossHorn,
  bossKill: bossKill,
  ultBoom: ultBoom,
  eggCrack: eggCrack,
  eggHatch: eggHatch,
  mergeOk: mergeOk,
  cafeServe: cafeServe,
  cafeFail: cafeFail,
  cafeBell: cafeBell,
  fishChomp: fishChomp,
  fishSplash: fishSplash,
  uiClick: uiClick,
  uiTab: uiTab,
  upgrade: upgrade,
  play: dispatch,
  dispatch: dispatch,
  playSfx: dispatch,
  attach: attach,
  stats: statsSnap,
  state: state,
  reset: reset,
  getContext: getCtx,
  refreshContext: function(){ _ctx = null; return !!getCtx(); },
  names: SFX_NAMES.slice(),
  penta: PENTA.slice(),
  v152: {
    penta: PENTA.slice(),
    resetSec: COMBO_RESET_SEC,
    gaps: (function(){ var o = {}; for (var k in GAP) if (Object.prototype.hasOwnProperty.call(GAP, k)) o[k] = GAP[k]; return o; })(),
    names: SFX_NAMES.slice()
  },
  /* v172(#71383): 원신 판타지 톤 리뉴얼 — 크리스탈/하프/글로켄슈필 + 따뜻한 금속 공명 */
  v172: {
    tone: V172_TONE.tone, crystalMaxCut: V172_TONE.crystalMaxCut, metalBand: V172_TONE.metalBand.slice(), metalCut: V172_TONE.metalCut,
    crystal: crystal, metalReso: metalReso
  }
};

try {
  if (win) {
    win.SfxJuice = _api;
    try { if (!win.CPL) win.CPL = {}; win.CPL.SfxJuice = _api; } catch(e){}
    attach();   /* 런타임 자동 부착 — 멱등 · 예외 0 */
  }
} catch(e){ stats.errors++; }
})();

;

/* ─── [3/10] petland-v152-village-expand.js ─── */
/* 🏡 큐브 펫 랜드 v152 병렬 5 — 살아있는 마을 4구역 & 마이홈 8채 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   제보 #66823: "지도에 조금만 나가도 그냥 평야야 아무것도 없어 마을도 너무 작고 그러면 다른 사람들 집은?? 놀러가는거는???"
   v161(#44184): "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
     → 밴드 18~46m → 18~49m 대확장 · 외곽 나무 울타리 47.2m 원형(대문 6곳 + 큰 앵커 자연 개구부·경계 기둥) ·
       광장 테두리(22m) → 마이홈 8채 출입구·대문 6곳 연결 보도블록 · 외곽 꽃밭 14곳 · 아치 가로등 8곳 —
       모든 마이홈 8채(중심 26~42.4m · 마당 끝 45.4m)가 확장 안전 마을(r 49m) 안에 들어온다. houses[].inSafeZone === true.
   v162(#68716·#68724 "마을인지 숲인지 경계 모호"): 대문 6곳을 마을↔사냥터 경계 관문으로 확실히 표식 —
     · 상단 석재 아치(석재 2색 교대 7세그먼트 + 목재 코벨 + 금빛 쐐기돌) 위에 로고처럼 솟는 관문 · 아치 좌우 따뜻한 매다는 등불 2 · 문턱 양옆 화로 등불 2
     · 양면 표지판 1메쉬(캔버스 아틀라스): 바깥(사냥터)에서 보면 "마을" · 마을 안에서 보면 "사냥터" (vGateSign 딥틸 현판 앞뒤 12쿼드)
     · 문턱 안쪽 = 밝은 웜스톤 돌길 2줄(46.1~46.7m) ↔ 바깥쪽 = 진한 숲 흙 판 2줄 + 짙은 숲 풀포기(47.7~48.6m) — 전부 기존 InstancedMesh 10콜 재사용

   ■ 빈 평야 ZERO — 반경 18~46m 마을 외곽을 4개 테마 구역으로 채운다 (전부 신규 3D 로우폴리 메쉬 · InstancedMesh)
     ① 달빛 호수 피크닉 & 낚시 부두 (pond 주변): 나무 부두 확장 · 등불 기둥 · 피크닉 매트 · 벤치 · 캠프파이어 · 바위 · 갈대
     ② 카페 & 상점가 꽃길 (cafe~hub): 돌길 징검다리 · 화분/꽃밭 · 아치형 가로등 · 목재 울타리 · 간판
     ③ 모험가의 언덕 (마이홈 단지 · 집 터 8곳): 아기자기한 로우폴리 집 8채(색상·지붕 베리에이션) + 울타리 정원 +
        문패(닉네임 · 대표 펫 표시 데이터 슬롯 + 3D 간판 텍스처) — 자리마다 다름
     ④ 외곽 숲 & 경계 실루엣: 언덕 둔덕 · 바위 · 소나무/활엽수 군집 · 관목 · 들꽃 — 어디를 봐도 휑한 평야 0

   ■ 60fps 최적화
     · 모든 대량 소품은 10개의 공유 단위 지오메트리(상자·원기둥·4각뿔·소나무·20면체·8면체·12면체·화분·아치)의
       InstancedMesh 1개씩으로 합쳐 그린다 → 마을 확장 전체가 InstancedMesh 10콜 + 문패 8 + 불꽃 3.
     · 재질은 전부 MeshLambertMaterial({ flatShading: true }) + 인스턴스 색(instanceColor) — 월드 로우폴리와 같은 결.
       v162: 인스턴스 색·재질 색·발광·문패 캔버스 텍스처를 전부 sRGB→linear 로 변환(본게임 색 파이프라인 1:1) —
       0xFFF1D6 벽 같은 연한 색이 하얗게 들뜨지 않고 본게임 펄드의 또렷한 색감·대비로 보인다.
     · 평면 링 0 · 평면 스프라이트 0 · 평면 판 지오메트리 0 — 전부 입체 로우폴리 지오메트리만 사용.
     · 저사양(CPL.W.lowspec · quality low/ultra · particleScale<=0.5 · autoFps<42 · lowFps · fxPoolScale<=0.5):
       흩뿌림 소품 50% 캡 · 그림자 패스 0 · 울타리/정원 소품 절반 (집 8채는 그대로 — 핵심 기능).
   ■ 배치 규칙
     · 모든 프롭 중심은 반경 18~46m 밴드 안. 기존 15곳 앵커(오락실·카페·결투장·연못·던전 입구·몬스터 캠프 6·유적·풍차·제재소·우물)
       + 몬스터 캠프 15곳 전체(CAMP_DEFS) + 야생 펫 17곳 + 흙길 8개 + petland-world.js 실시간 장애물(나무·바위·소품·부스·솔리드)과
       충돌 0건 (freeSpot 이 사전 검사, collisionReport() 로 사후 검증).
     · petland-world.js 의 실제 좌표(POND·CAFE·DUNGEON·DOCK·ARENA·RUINS…)와 현장 오브젝트만 읽는다 — 기존 파일 무수정.

   ■ 공개 API — window.VillageExpand (별칭 CPL.VillageExpand · CPL.V152VillageExpand)
     plots                             8개 집 터 [ { index, id, ko, x, z, yaw, door, gate, wall, roof, doorColor, accent, yard, resident, nameplate } ]
     assignResidents(peers?, opt?)     WSS 접속 유저/친구 목록 → 집 터 문패 매핑 (인자 없으면 CPL_WSS_MP.status().peers 자동)
                                       · plot 0 = 내 집(닉네임·대표 펫) · 다음 턴 친구 집 · 남는 집은 마을 주민 3채 + 빈 집
     nearestPlot(x, z, r?)             집 문 앞 근접 판정 → { index, id, ko, dist, doorX, doorZ, gateX, gateZ, plot, resident, name, kind } | null
     build(scene)                      씬에 마을 확장 부착(재호출 멱등 · 다른 씬이면 재구축) → THREE.Group
     autoAttach()                      CPL.W.field.scene 이 준비되면 자동 부착(true/false)
     dispose()                         생성한 지오메트리·재질·텍스처 전부 해제 후 그룹 제거
     update(dt)                        캠프파이어 불꽃 흔들림 (0 할당 · dt<=0.05 클램프 · document.hidden 정지)
     stats()                           { version, built, low, plots, instances, instancedMeshes, zones, radius, residents, ... }
     collisionReport()                 앵커 15 + 캠프 15 + 프롯풋 충돌 검사 결과 { hits: [] }
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 152;
var NAME = 'VillageExpand';
var SEED = 152052;
var TAU = Math.PI * 2;
var D2R = Math.PI / 180;
var BAND_MIN = 18;
var BAND_MAX = 49;            /* v161: 46 → 49 — 초대형 마을 외곽 울타리 47.2m · 꽃밭 45.1m · 보도블록 45.8m 까지 수용 */
var PLOT_CENTER_MAX = 42.4;   /* 집 터 중심 상한 — 마당 반경 3.1m 를 더해도 46m 안 */
var PLOT_CLEAR = 3.15;        /* 집 터 회피 반경 — 마당(3.1m)·울타리(3.0m)까지 장애물과 겹침 0 */
var ROAD_CLEAR = 1.45;        /* 흙길 반폭(1.05~1.3) + 여유 */
var CORRIDOR_HALF = 11.5;     /* petland-world.js 해골 성채 시야 회랑 (북쪽 |x|<11.5, z -92..-13) */
/* v161(#44184): 초대형 안전 마을 — VillageSafeZone(반경 49m + 연못 원)과 같은 값의 사본(독립 모듈 단독 실행용) */
var SAFE_VILLAGE_R = 49;
var SAFE_POND = { x: -30, z: 24, r: 11 };
var OUTER_FENCE_R = 47.2;     /* v161: 외곽 나무 울타리 반지름 — 마이홈 8채 마당(최대 45.4m) 바깥, 안전 구역(49m) 안 */
var OUTER_GATE_DEG = [270, 14, 82, 187, 208, 300];   /* 대문 6곳 (북·동·남·서·북서·북동) — 반경 47.2m 가장자리에서 앵커·야생 스폿과 겹침 0인 각도 */
var OUTER_GATE_HALF = 2.9;    /* 대문 틈 반각(도) — 약 4.8m 폭 */
/* v162(#68716·#68724 마을↔숲/사냥터 경계 모호) — 대문 6곳 경계 표식 팔레트·치수
   · 상단 석재 아치(석재 2색 교대 + 목재 코벨 + 금빛 쐐기돌) · 아치 좌우 따뜻한 매다는 등불 2 · 문턱 양옆 화로 등불 2
   · 양면 표지판(바깥면 "마을" / 안쪽면 "사냥터" — vGateSign 딥틸 현판 위에 캔버스 텍스트 1메쉬)
   · 문턱 밝은 돌길(안쪽 46.1~46.7m 밝은 웜스톤) ↔ 진한 숲 흙·풀 경계 띠(바깥쪽 47.7~48.6m 어두운 흙 + 짙은 풀포기) */
var GATE_BOUNDARY = {
  archA: 0x9AA6AD, archB: 0x87939A, timber: 0x8C5F34, gold: 0xFFD45E,
  lantern: 0xFFE2A0, rod: 0x4A5260, brazier: 0x6E6252, signFrame: 0x0E4B52,
  paver: [0xF7F0DF, 0xEDE4CF, 0xE2D8C0],
  soil: [0x4A3B2B, 0x3A2E22, 0x33281E],
  tuft: [0x2F5C34, 0x3D6E3E, 0x27502D]
};
var GATE_ARCH_Y = 3.06, GATE_ARCH_RISE = 0.95;   /* 아치 스프링 y · 정점까지 솟는 높이 (기둥 2.5m + 등불 2.92m 위) */
/* v170(#44506): 내 카페 입구 앞 시야·동선 확보 — 입구 반경 5.2m 안에는 소품을 놓지 않는다 */
var ENTRANCE_CLEAR = [{ x: -13.1, z: -5.3, r: 5.2 }];
/* v170(#44508): 울타리 충돌 원호 — 원호 반 두께(half) + 캐릭터 반지름이 장애 밴드. 6곳 대문·자연 개구부·집 출입구는 스팬 밖(열림) */
var FENCE_HALF = 0.10;

/* ================================================================ 0) 기존 월드 앵커 15곳 (petland-world.js 실측) */
var ANCHORS = [
  { id: 'arcade',   ko: '오락실',        x: 0,     z: -10.9,  r: 6.6 },   /* 부스 6칸 x -6.2..6.2 · z -9.9..-11.6 */
  { id: 'cafe',     ko: '카페',          x: -16,   z: -6.5,   r: 5.4 },   /* building_tavern_green */
  { id: 'arena',    ko: '결투장',        x: 22.5,  z: 7.8,    r: 8.8 },   /* 기둥 링 6.4 + 관람 여유 · 아치 (15.6,5) */
  { id: 'pond',     ko: '달빛 호수',     x: -30,   z: 24,     r: 7.8 },   /* 연못 r 6.2 + 테두리 돌 · 부두 */
  { id: 'dungeon',  ko: '고대 던전 입구', x: 44,   z: -22,    r: 6.8 },   /* 관문 + 화로 */
  { id: 'camp-n',   ko: '몬스터 캠프 북', x: 0,    z: -30,    r: 5.0 },
  { id: 'camp-e',   ko: '몬스터 캠프 동', x: 34,   z: 6,      r: 5.0 },
  { id: 'camp-w',   ko: '몬스터 캠프 서', x: -34,  z: -4,     r: 5.0 },
  { id: 'camp-s',   ko: '몬스터 캠프 남', x: 4,    z: 34,     r: 5.0 },
  { id: 'camp-nw',  ko: '몬스터 캠프 북서', x: -24, z: -27,   r: 5.0 },
  { id: 'camp-ne',  ko: '몬스터 캠프 북동', x: 27,  z: -24,   r: 6.0 },
  { id: 'ruins',    ko: '고대 유적 초원', x: 34,   z: 32,     r: 7.8 },
  { id: 'windmill', ko: '풍차 언덕',     x: 26.5,  z: -24,    r: 5.8 },
  { id: 'lumber',   ko: '제재소',        x: 38.2,  z: -30.2,  r: 5.0 },
  { id: 'well',     ko: '우물',          x: -15.8, z: 10.6,   r: 2.4 }
];
/* 그 밖에 지켜야 할 월드 시설 (15곳 앵커 외 — 충돌 0 유지) */
var EXTRA_ANCHORS = [
  { id: 'fountain', x: 0,    z: -2.5,  r: 4.5 },
  { id: 'tent',     x: 33.4, z: -20.2, r: 2.8 },
  { id: 'snow',     x: 46,   z: -74,   r: 19.2 }
];
/* petland-wild-v93.js CAMP_DEFS 15곳 (1차 링 6 + 2차 링 8 + 서리 설원 1) */
var CAMP_DEFS = [
  { x: 0, z: -30, boss: false }, { x: 34, z: 6, boss: false }, { x: -34, z: -4, boss: false }, { x: 4, z: 34, boss: false },
  { x: -24, z: -27, boss: false }, { x: 27, z: -24, boss: true },
  { x: -88, z: -70, boss: false }, { x: -93, z: -38, boss: false }, { x: -56, z: -90, boss: false },
  { x: 72, z: -52, boss: false }, { x: 88, z: -30, boss: false },
  { x: 0, z: -68, boss: false }, { x: -18, z: -86, boss: true }, { x: 18, z: -86, boss: true },
  { x: 46, z: -79.5, boss: true, snow: true }
];
/* petland-data.js D.PETS acquire.type==='wild' 17곳 (r 2.8) */
var WILD_SPOTS = [
  [4.6, 10.6], [-25, 24], [-24, -20], [26, -22], [21, -28], [34, 32], [-32, 32], [-26, 33], [-34, -30],
  [-41, 18], [35, -24], [-29, 35], [-28, -40], [-42, -28], [41, -33], [-46, -38], [-38, -46]
];
/* petland-world.js curvePath 흙길 8개 (중심선 폴리라인) — 소품이 길을 막지 않게 */
var ROADS = [
  [[0, 3], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-13.1, -5.3]],
  [[2.2, 3], [6, 2.8], [10, 3.9], [14.2, 4.6]],
  [[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-28.8, 23.0]],
  [[-2.5, 0.5], [-5.5, -6], [-10.5, -12.5], [-18, -19.5], [-24, -23.5], [-27.5, -26.5]],
  [[3.5, 0.5], [8.5, -4.5], [15, -11.5], [21.5, -19], [26, -23.5], [29, -25]],
  [[6.5, 3.5], [14, 8.5], [21, 15], [26, 23.5], [29.5, 29], [32.4, 31.6]],
  [[7.8, -4.6], [17, -8.8], [27, -13.6], [36, -18], [41.2, -20.5]],
  [[8.6, 2.0], [10.4, -1.2], [8.4, -4.4]]
];

/* ================================================================ 1) 마이홈 집 터 8곳 (실제 장애물 지도에서 고른 자리) */
var PLOT_DEFS = [
  { id: 'home-1', ko: '해님 언덕',   x: 41,    z: 10.5,  wall: 0xFFF1D6, roof: 0xD9534F, doorColor: 0x7A4A2A, accent: 0xFFD45E, yard: 0xE9DDB8 },
  { id: 'home-2', ko: '꽃바람 언덕', x: 15,    z: 26,    wall: 0xFFE4D2, roof: 0x2E9E8F, doorColor: 0x8A5A32, accent: 0xFF9A5C, yard: 0xE6DFC0 },
  { id: 'home-3', ko: '노을 언덕',   x: 12.2,  z: 39.4,  wall: 0xE6F0FF, roof: 0x3F6FB5, doorColor: 0x5E4630, accent: 0x8FD3FF, yard: 0xE0DCBC },
  { id: 'home-4', ko: '달빛 언덕',   x: -5.6,  z: 41,    wall: 0xF0E8FF, roof: 0x6B4FA8, doorColor: 0x6B4A2E, accent: 0xC8A2FF, yard: 0xE4DDB8 },
  { id: 'home-5', ko: '솔바람 언덕', x: -23,   z: 13,    wall: 0xE8F5E0, roof: 0x3E8E5A, doorColor: 0x7A4A2A, accent: 0x9BE07A, yard: 0xE7DFC0 },
  { id: 'home-6', ko: '별빛 언덕',   x: -38.7, z: 11.7,  wall: 0xFFF3D8, roof: 0xE08A2E, doorColor: 0x8A5A32, accent: 0xFFD45E, yard: 0xEADCB6 },
  { id: 'home-7', ko: '이끼 언덕',   x: -18,   z: -33,   wall: 0xE9F7F2, roof: 0xB5527A, doorColor: 0x6B4A2E, accent: 0xFF7FA8, yard: 0xE2DDB8 },
  { id: 'home-8', ko: '구름 언덕',   x: 26,    z: -5,    wall: 0xE4F4FF, roof: 0x4A9AC7, doorColor: 0x5E4630, accent: 0x63C7F5, yard: 0xE5DFC2 }
];
var ZONES = [
  { id: 'pond',   ko: '달빛 호수 피크닉 & 낚시 부두', theme: 'lake',   band: [18, 46] },
  { id: 'flower', ko: '카페 & 상점가 꽃길',           theme: 'flower', band: [18, 46] },
  { id: 'hill',   ko: '모험가의 언덕 · 마이홈 8채',    theme: 'home',   band: [18, 46] },
  { id: 'border', ko: '외곽 숲 & 경계 실루엣',         theme: 'forest', band: [18, 46] }
];
var VILLAGERS = [
  { name: '몽글이', pet: 'dog',   ko: '강아지' },
  { name: '달이',   pet: 'cat',   ko: '고양이' },
  { name: '보리',   pet: 'bunny', ko: '토끼' },
  { name: '콩이',   pet: 'chick', ko: '병아리' }
];
var VILLAGER_FILL = 3;     /* 친구 집 다음에 채울 마을 주민 집 수 (남는 집은 '빈 집') */
var ELEM_COLOR = { leaf: 0x58c05a, fire: 0xff7043, moon: 0x7aa7ff, gold: 0xffd24a };
var BLOSSOM_COLS = [0xFF7FA8, 0xFFE066, 0x8FD3FF, 0xFFA25C, 0xFFFFFF, 0xC8A2FF];

/* ================================================================ 2-1) v162 본게임 색 파이프라인 정합 — sRGB→linear
   본게임은 THREE r149 legacy 색관리(outputEncoding=sRGBEncoding · 색 변환 없음)라 원본 hex 를 그대로 색에 넣으면
   훨씬 밝고 흐리게(하얗게 들뜬 색으로) 그려진다. 마을 확장 색(인스턴스 색·재질 색·발광)을 sRGB→linear 로 변환해
   본게임 펄드의 또렷하고 깊이 있는 로우폴리 톤에 정확히 맞춘다. */
function srgbLinear(c) {
  try { if (c && typeof c.convertSRGBToLinear === 'function') c.convertSRGBToLinear(); } catch (e) {}
  return c;
}
function linHex(T, hex) {
  return srgbLinear(new T.Color(hex));
}

/* ================================================================ 2) 순수 수학 · 공용 헬퍼 */
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function makeRng(seed) {
  var s = (seed >>> 0) || 1;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function distSeg(px, pz, x1, z1, x2, z2) {
  var dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
  var t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0;
  t = t < 0 ? 0 : (t > 1 ? 1 : t);
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}
function distToRoads(x, z) {
  var m = 1e9;
  for (var r = 0; r < ROADS.length; r++) {
    var pl = ROADS[r];
    for (var i = 0; i < pl.length - 1; i++) {
      var d = distSeg(x, z, pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1]);
      if (d < m) m = d;
    }
  }
  return m;
}
function inCorridor(x, z) { return Math.abs(x) < CORRIDOR_HALF && z < -13 && z > -92; }
function rotXZ(lx, lz, ry) {
  var c = Math.cos(ry), s = Math.sin(ry);
  return [lx * c + lz * s, -lx * s + lz * c];
}
function cleanName(s) {
  if (s == null) return '';
  s = String(s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length > 12) s = s.slice(0, 11) + '…';
  return s;
}
function petKoOf(pet) {
  try { if (D.PETS && D.PETS[pet] && D.PETS[pet].ko) return D.PETS[pet].ko; } catch (e) {}
  return '강아지';
}
function petElemOf(pet) {
  try { if (D.PETS && D.PETS[pet] && D.PETS[pet].elem) return D.PETS[pet].elem; } catch (e) {}
  return null;
}
function petColorOf(pet) {
  try {
    if (D.PETS && D.PETS[pet] && D.PETS[pet].elem && ELEM_COLOR[D.PETS[pet].elem]) return ELEM_COLOR[D.PETS[pet].elem];
  } catch (e) {}
  return 0xffd45e;
}
function isLowSpec() {
  try {
    var W = D.W || null;
    if (!W) return false;
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (W.fxPoolScale != null && W.fxPoolScale <= 0.5) return true;
  } catch (e) {}
  return false;
}

/* ================================================================ 3) 상태 · 집 터(plots) · 주민 매핑 */
var state = {
  built: false, group: null, scene: null, low: false,
  batchSummary: [], zoneCounts: {}, flameMeshes: [], boards: [],
  footprints: [], obstacleCount: 0, batchItems: null,
  emblemMesh: null, emblemByIdx: null, campfire: null, gateSign: null,
  lastPeers: undefined, lastSummary: null, animT: 0,
  fenceArcs: []                 /* v170(#44508): 마을 울타리 충돌 원호 목록 (외곽 47.2m · 집 정원 3.0m · 꽃길 22.8m) */
};
var plots = [];

function computePlotFrame(p) {
  p.yaw = Math.atan2(-p.x, -p.z);
  var d = rotXZ(0, 1.45, p.yaw);
  p.door = { x: +(p.x + d[0]).toFixed(3), z: +(p.z + d[1]).toFixed(3) };
  var g = rotXZ(0, 3.05, p.yaw);
  p.gate = { x: +(p.x + g[0]).toFixed(3), z: +(p.z + g[1]).toFixed(3) };
  p.yawDeg = +(p.yaw * 180 / Math.PI).toFixed(1);
  /* v161: 초대형 안전 마을 판정 — 집 중심·문·출입구 모두 안전 구역 안 */
  p.inSafeZone = isInSafeZoneCoord(p.x, p.z) && isInSafeZoneCoord(p.door.x, p.door.z) && isInSafeZoneCoord(p.gate.x, p.gate.z);
}
function isInSafeZoneCoord(x, z) {
  x = _num(x, 0); z = _num(z, 0);
  if (Math.hypot(x, z) <= SAFE_VILLAGE_R) return true;
  return Math.hypot(x - SAFE_POND.x, z - SAFE_POND.z) <= SAFE_POND.r;
}
function resetPlots() {
  plots.length = 0;
  for (var i = 0; i < PLOT_DEFS.length; i++) {
    var def = PLOT_DEFS[i];
    var p = {
      index: i, id: def.id, ko: def.ko,
      x: def.x, z: def.z, yaw: 0, yawDeg: 0,
      door: { x: 0, z: 0 }, gate: { x: 0, z: 0 },
      wall: def.wall, roof: def.roof, doorColor: def.doorColor, accent: def.accent, yard: def.yard,
      resident: null, nameplate: { text: '', sub: '', occupied: false, pet: null, elem: null, kind: 'empty' },
      emblemColor: 0xB9AE97, nudged: false, clearance: 0, inSafeZone: false,
      _px: def.x, _pz: def.z, _board: null, _boardPos: null, _emblemIdx: null,
      _canvas: null, _ctx: null, _tex: null, _faceMat: null
    };
    computePlotFrame(p);
    plots.push(p);
  }
}
function myProfile() {
  var g = D.game || {};
  var name = cleanName(g.playerName);
  var pet = 'dog', petKo = '강아지', id = 'me';
  try {
    var party = g.party || [], cap = g.captured || [];
    var uid = party[0], ent = null;
    for (var i = 0; i < cap.length; i++) if (cap[i] && cap[i].uid === uid) { ent = cap[i]; break; }
    if (!ent && cap.length) ent = cap[0];
    if (ent && ent.key && D.PETS && D.PETS[ent.key]) { pet = ent.key; petKo = D.PETS[ent.key].ko || petKo; }
  } catch (e) {}
  try {
    var mp = root.CPL_WSS_MP;
    if (mp && typeof mp.status === 'function') {
      var st = mp.status();
      if (st && st.myId) id = String(st.myId);
      if (!name && st && st.myName) name = cleanName(st.myName);
    }
  } catch (e) {}
  if (!name) name = '큐비';
  var cls = '';
  try { cls = (g.hero && g.hero.cls) || ''; } catch (e) {}
  return { id: id, name: name, pet: pet, petKo: petKo, cls: cls };
}
function normalizePeers(src, me) {
  var arr = [];
  if (src && typeof src === 'object') {
    if (Object.prototype.toString.call(src) === '[object Array]') arr = src;
    else if (Object.prototype.toString.call(src.peers) === '[object Array]') arr = src.peers;
  } else if (src == null) {
    try {
      var mp = root.CPL_WSS_MP;
      if (mp && typeof mp.status === 'function') {
        var st = mp.status();
        if (st && Object.prototype.toString.call(st.peers) === '[object Array]') arr = st.peers;
      }
    } catch (e) {}
  }
  var out = [], seenId = {}, seenName = {};
  for (var i = 0; i < arr.length && out.length < plots.length - 1; i++) {
    var p = arr[i]; if (!p || typeof p !== 'object') continue;
    var id = p.id != null ? String(p.id) : (p.peer != null ? String(p.peer) : '');
    var name = cleanName(p.disp || p.name || p.nickname || p.nick || '');
    if (!name) continue;
    if (name === me.name) continue;
    if (id && seenId[id]) continue;
    if (seenName[name]) continue;
    var pet = p.lead || p.pet || p.petKey || 'dog';
    if (!D.PETS || !D.PETS[pet]) pet = 'dog';
    var petKo = (D.PETS && D.PETS[pet] && D.PETS[pet].ko) || p.petKo || petKoOf(pet);
    seenId[id] = true; seenName[name] = true;
    out.push({ id: id || ('guest-' + (out.length + 1)), name: name, pet: pet, petKo: petKo, cls: p.cls || '' });
  }
  return out;
}
function nameplateText(res) {
  if (!res || res.kind === 'empty') return { text: '빈 집', sub: '이사 오세요!', occupied: false };
  var sub = (res.petKo || petKoOf(res.pet)) + ' · ' + (res.label || '마을 주민');
  return { text: res.name, sub: sub, occupied: true };
}
function assignResidents(peers, opt) {
  opt = opt || {};
  if (arguments.length > 0) state.lastPeers = peers;
  var src = arguments.length > 0 ? peers : state.lastPeers;
  var me = myProfile();
  var list = normalizePeers(src, me);
  var idx = 0, i;
  var mk = function (kind, r, label, source) {
    return {
      kind: kind, id: r.id || null, name: r.name, pet: r.pet || null, petKo: r.petKo || '',
      cls: r.cls || '', label: label, source: source || null, petLabel: r.petKo ? r.petKo : ''
    };
  };
  /* 0번 집 = 내 집 */
  var res0 = mk('me', me, '내 집', 'local'); plots[0].resident = res0; idx = 1;
  /* 친구 집 — 접속한 WSS 유저 순서대로 */
  for (i = 0; i < list.length && idx < plots.length; i++) {
    var pr = list[i];
    plots[idx].resident = mk('peer', pr, '친구 집', 'wss');
    idx++;
  }
  /* 마을 주민 — 남는 집 앞쪽 3채 */
  for (i = 0; i < VILLAGERS.length && i < VILLAGER_FILL && idx < plots.length; i++) {
    var v = VILLAGERS[i];
    plots[idx].resident = mk('villager', { id: 'villager-' + i, name: v.name, pet: v.pet, petKo: v.ko }, '마을 주민', 'village');
    idx++;
  }
  /* 빈 집 */
  for (; idx < plots.length; idx++) {
    plots[idx].resident = { kind: 'empty', id: null, name: '빈 집', pet: null, petKo: '', cls: '', label: '이사 오세요!', source: null, petLabel: '' };
  }
  /* 문패 데이터 슬롯 + 간판 + 문패 위 보석 색 갱신 */
  for (i = 0; i < plots.length; i++) {
    var pl = plots[i], r = pl.resident;
    var np = nameplateText(r);
    pl.nameplate = { text: np.text, sub: np.sub, occupied: np.occupied, pet: r.pet || null, elem: petElemOf(r.pet), kind: r.kind, color: 0 };
    pl.emblemColor = r.kind === 'empty' ? 0xB9AE97 : petColorOf(r.pet);
    pl.nameplate.color = pl.emblemColor;
    refreshPlotNameplate(pl);
  }
  var counts = { me: 1, peer: list.length, villager: Math.min(VILLAGER_FILL, Math.max(0, VILLAGERS.length), Math.max(0, plots.length - 1 - list.length)), empty: 0 };
  counts.empty = plots.length - counts.me - counts.peer - counts.villager;
  state.lastSummary = {
    assigned: counts.peer, total: plots.length, counts: counts,
    residents: plots.map(function (p) {
      return { index: p.index, id: p.id, ko: p.ko, kind: p.resident.kind, name: p.resident.name, pet: p.resident.pet, petKo: p.resident.petKo || '', label: p.resident.label, source: p.resident.source, occupancy: p.nameplate.text + ' · ' + p.nameplate.sub };
    })
  };
  return state.lastSummary;
}
function residentList() {
  return plots.map(function (p) {
    return { index: p.index, id: p.id, ko: p.ko, kind: p.resident ? p.resident.kind : 'empty', name: p.resident ? p.resident.name : '', pet: p.resident ? p.resident.pet : null, petKo: p.resident ? (p.resident.petKo || '') : '', label: p.resident ? p.resident.label : '', text: p.nameplate.text, sub: p.nameplate.sub };
  });
}
function nearestPlot(x, z, r) {
  x = _num(x, 0); z = _num(z, 0);
  var lim = (r == null) ? 3.4 : +r;
  if (!isFinite(lim)) lim = 3.4;
  if (lim < 0) lim = Infinity;
  var best = null, bd = Infinity;
  for (var i = 0; i < plots.length; i++) {
    var p = plots[i];
    var d = Math.hypot(x - p.door.x, z - p.door.z);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best || bd > lim) return null;
  return {
    index: best.index, id: best.id, ko: best.ko, dist: +bd.toFixed(3),
    x: best.x, z: best.z, doorX: best.door.x, doorZ: best.door.z, gateX: best.gate.x, gateZ: best.gate.z,
    plot: best, resident: best.resident, name: best.resident ? best.resident.name : '', kind: best.resident ? best.resident.kind : 'empty'
  };
}

/* ---- 문패 그리기 (3D 간판 상자 앞면 텍스처 — 캔버스는 문패 텍스트 전용) ---- */
function roundRectPath(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2; if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function drawNameplate(plot) {
  var cv = plot._canvas, ctx = plot._ctx;
  if (!cv || !ctx) return false;
  var np = plot.nameplate, w = cv.width, h = cv.height;
  var empty = np.kind === 'empty';
  try {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = empty ? '#B8AE98' : '#A9743F'; roundRectPath(ctx, 0, 0, w, h, 18); ctx.fill();
    ctx.fillStyle = empty ? '#EDE6D6' : '#FFF4DA'; roundRectPath(ctx, 7, 7, w - 14, h - 14, 12); ctx.fill();
    ctx.fillStyle = empty ? '#D6CDB9' : '#FFE0A0';
    ctx.fillRect(18, 16, w - 36, 4);
    ctx.fillStyle = empty ? '#D6CDB9' : '#FFE0A0';
    ctx.fillRect(18, h - 20, w - 36, 4);
    var l1 = String(np.text || ''), fs1 = l1.length > 7 ? 30 : (l1.length > 5 ? 34 : 38);
    ctx.fillStyle = empty ? '#8A8272' : '#4A3320';
    ctx.font = '800 ' + fs1 + "px 'Jalnan','Jua',sans-serif";
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(l1, w / 2, 42);
    var l2 = String(np.sub || ''), fs2 = l2.length > 12 ? 17 : 20;
    ctx.fillStyle = empty ? '#A39B8B' : '#8A5A32';
    ctx.font = '700 ' + fs2 + "px 'Jalnan','Jua',sans-serif";
    ctx.fillText(l2, w / 2, 76);
    if (plot._tex) plot._tex.needsUpdate = true;
    return true;
  } catch (e) { return false; }
}
function refreshPlotNameplate(plot) {
  var np = plot.nameplate;
  var b = plot._board;
  if (b) {
    b.userData.line1 = np.text; b.userData.line2 = np.sub; b.userData.kind = np.kind;
    b.userData.occupied = !!np.occupied;
  }
  if (plot._canvas && plot._ctx) drawNameplate(plot);
  if (plot._emblemIdx != null && state.emblemMesh && state.emblemMesh.setColorAt) {
    try {
      var T = root.THREE, col = (state.emblemColor || (state.emblemColor = new T.Color()));
      col.setHex(plot.emblemColor); srgbLinear(col);
      state.emblemMesh.setColorAt(plot._emblemIdx, col);
      if (state.emblemMesh.instanceColor) state.emblemMesh.instanceColor.needsUpdate = true;
    } catch (e) {}
  }
}

/* ================================================================ 4) 장애물 수집 · 배치 판정 */
var obstacles = [];       /* 기존 월드 + 정적 앵커 (배치 제외 대상) */
var placed = [];          /* 이번 빌드에서 우리가 놓은 프롯풋 {x,z,r,zone,kind} */
var batchItems = null;    /* batchName -> item[] */
var zoneCounts = null;
var campfirePos = null;

function collectObstacles() {
  var out = [], i;
  function push(x, z, r, kind) { if (isFinite(x) && isFinite(z) && r > 0) out.push({ x: x, z: z, r: r, kind: kind || 'obs' }); }
  for (i = 0; i < ANCHORS.length; i++) push(ANCHORS[i].x, ANCHORS[i].z, ANCHORS[i].r, 'anchor:' + ANCHORS[i].id);
  for (i = 0; i < EXTRA_ANCHORS.length; i++) push(EXTRA_ANCHORS[i].x, EXTRA_ANCHORS[i].z, EXTRA_ANCHORS[i].r, 'anchor:' + EXTRA_ANCHORS[i].id);
  /* 몬스터 캠프 — wildV93 이 이미 있으면 실제 좌표, 아니면 CAMP_DEFS */
  var camps = null;
  try { if (D.W && D.W.wildV93 && D.W.wildV93.camps && D.W.wildV93.camps.length) camps = D.W.wildV93.camps; } catch (e) {}
  if (camps) { for (i = 0; i < camps.length; i++) push(camps[i].x, camps[i].z, camps[i].boss ? 6.0 : 5.0, 'camp'); }
  else { for (i = 0; i < CAMP_DEFS.length; i++) push(CAMP_DEFS[i].x, CAMP_DEFS[i].z, CAMP_DEFS[i].boss ? 6.0 : 5.0, 'camp'); }
  for (i = 0; i < WILD_SPOTS.length; i++) push(WILD_SPOTS[i][0], WILD_SPOTS[i][1], 2.8, 'wild');
  /* petland-world.js 실시간 장애물 읽기 (기존 씬 무수정 · 읽기 전용) */
  try {
    var f = D.W && D.W.field;
    if (f) {
      var k, q;
      if (f.solids) for (k = 0; k < f.solids.length; k++) { q = f.solids[k]; if (q) push(q.x, q.z, (q.r || 0.4) + 0.25, 'solid'); }
      if (f.booths) for (k = 0; k < f.booths.length; k++) { q = f.booths[k]; if (q) push(q.x, q.z, q.colR || 1.6, 'booth'); }
      if (f.rocks) for (k = 0; k < f.rocks.length; k++) { q = f.rocks[k]; if (q && q.alive !== false) push(q.x, q.z, (q.r || 0.5) + 0.2, 'rock'); }
      if (f.treeCols) for (k = 0; k < f.treeCols.length; k++) { q = f.treeCols[k]; if (q) push(q.x, q.z, q.r || 0.5, 'tree'); }
      if (f.occluders) for (k = 0; k < f.occluders.length; k++) { q = f.occluders[k]; if (q && typeof q.x === 'number' && typeof q.z === 'number') push(q.x, q.z, q.r || 0.8, 'occ'); }
      if (f.v58Props) for (k = 0; k < f.v58Props.length; k++) { q = f.v58Props[k]; if (q) push(q[0], q[1], q[2] || 1.5, 'v58'); }
    }
  } catch (e) {}
  return out;
}
function freeSpot(x, z, rad, tall) {
  var r2 = x * x + z * z;
  var rMax = BAND_MAX - rad - 0.35;   /* 프롯풋 바깥 모서리까지 46m 안 */
  if (r2 < BAND_MIN * BAND_MIN || r2 > rMax * rMax) return false;
  if (tall && inCorridor(x, z)) return false;
  for (var ec = 0; ec < ENTRANCE_CLEAR.length; ec++) {
    var ecx = x - ENTRANCE_CLEAR[ec].x, ecz = z - ENTRANCE_CLEAR[ec].z;
    if (ecx * ecx + ecz * ecz < ENTRANCE_CLEAR[ec].r * ENTRANCE_CLEAR[ec].r) return false;
  }
  if (distToRoads(x, z) < ROAD_CLEAR + rad) return false;
  var i, dx, dz, rr;
  for (i = 0; i < obstacles.length; i++) {
    var o = obstacles[i]; dx = x - o.x; dz = z - o.z; rr = o.r + rad;
    if (dx * dx + dz * dz < rr * rr) return false;
  }
  for (i = 0; i < placed.length; i++) {
    var p = placed[i]; dx = x - p.x; dz = z - p.z; rr = p.r + rad;
    if (dx * dx + dz * dz < rr * rr) return false;
  }
  return true;
}
function reserve(x, z, r, zone, kind) {
  placed.push({ x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2), zone: zone, kind: kind });
}
function add(batch, zone, kind, x, y, z, opt) {
  opt = opt || {};
  batchItems[batch].push({
    x: x, y: y, z: z,
    rx: opt.rx || 0, ry: opt.ry || 0, rz: opt.rz || 0,
    sx: opt.sx == null ? 1 : opt.sx, sy: opt.sy == null ? 1 : opt.sy, sz: opt.sz == null ? 1 : opt.sz,
    color: opt.color == null ? 0xffffff : opt.color, zone: zone, kind: kind
  });
  zoneCounts[zone] = (zoneCounts[zone] || 0) + 1;
}
function scatter(zone, kind, n, rad, sampler, tall, place, resMul) {
  var made = 0, tries = 0, maxTries = Math.max(90, n * 70);
  while (made < n && tries < maxTries) {
    tries++;
    var pt = sampler(R);
    if (!pt || !freeSpot(pt.x, pt.z, rad, tall)) continue;
    if (place) place(pt.x, pt.z, made);
    reserve(pt.x, pt.z, rad * (resMul == null ? 1 : resMul), zone, kind);
    made++;
  }
  return made;
}
function findSpot(sampler, rad, tall, tries) {
  for (var t = 0; t < (tries || 100); t++) {
    var pt = sampler(R);
    if (pt && freeSpot(pt.x, pt.z, rad, tall)) return pt;
  }
  return null;
}
function sampleGlobalRing(rMin, rMax) {
  return function (rng) {
    var a = rng() * TAU;
    var rr = Math.sqrt(rMin * rMin + rng() * (rMax * rMax - rMin * rMin));
    return { x: Math.cos(a) * rr, z: Math.sin(a) * rr };
  };
}
function sampleAround(cx, cz, rhoMin, rhoMax) {
  return function (rng) {
    var a = rng() * TAU;
    var rho = Math.sqrt(rhoMin * rhoMin + rng() * (rhoMax * rhoMax - rhoMin * rhoMin));
    return { x: cx + Math.cos(a) * rho, z: cz + Math.sin(a) * rho };
  };
}
/* v170(#44506): 울타리 가장자리 전용 고리 샘플러 — 대문 6곳 시야 회랑(±gatePad°)은 비워 통행·조망을 막지 않는다 */
function sampleRimRing(rMin, rMax, gatePad) {
  return function (rng) {
    for (var t = 0; t < 8; t++) {
      var a = rng() * TAU;
      var rr = Math.sqrt(rMin * rMin + rng() * (rMax * rMax - rMin * rMin));
      var deg = ((a * 180 / Math.PI) % 360 + 360) % 360;
      if (gatePad > 0) {
        var hitGate = false;
        for (var gi = 0; gi < OUTER_GATE_DEG.length; gi++) if (angDistDeg(deg, OUTER_GATE_DEG[gi]) < OUTER_GATE_HALF + gatePad) { hitGate = true; break; }
        if (hitGate) continue;
      }
      return { x: Math.cos(a) * rr, z: Math.sin(a) * rr };
    }
    return null;
  };
}
/* v170(#44508): 원형으로 늘어선 유효 기둥(flags) → 연속 원호 스팬 [a0, a1](도). degs 는 0~360 오름차순.
   시작을 '빈 칸' 뒤로 잡아 360° 를 넘는 스팬은 a1 > 360 으로 표현한다(충돌 판정에서 wrap 처리). */
function circleSpansFromFlags(flags, degs) {
  var n = flags.length, spans = [], i;
  if (!n) return spans;
  var firstGap = -1;
  for (i = 0; i < n; i++) if (!flags[i]) { firstGap = i; break; }
  if (firstGap < 0) return [[degs[0], degs[n - 1]]];
  var cur = null;
  for (var k = 1; k <= n; k++) {
    var idx = (firstGap + k) % n;
    var d = degs[idx] + ((firstGap + k) >= n ? 360 : 0);
    if (flags[idx]) { if (!cur) cur = [d, d]; else cur[1] = d; }
    else if (cur) { if (cur[1] > cur[0] + 0.01) spans.push([+cur[0].toFixed(2), +cur[1].toFixed(2)]); cur = null; }
  }
  if (cur && cur[1] > cur[0] + 0.01) spans.push([+cur[0].toFixed(2), +cur[1].toFixed(2)]);
  return spans;
}
/* v170(#44508): 원호 스팬에서 통로(문·길) 각도 구간을 잘라낸다 — 잘린 자리는 캐릭터가 지나갈 수 있다 */
function subtractSpanCuts(spans, cuts) {
  var i, j, k, sh;
  for (var ci = 0; ci < cuts.length; ci++) {
    var o = cuts[ci].o, h = cuts[ci].h, next = [];
    for (i = 0; i < spans.length; i++) {
      var segs = [[spans[i][0], spans[i][1]]];
      for (sh = -360; sh <= 360; sh += 360) {
        var lo = o + sh - h, hi = o + sh + h, tmp = [];
        for (j = 0; j < segs.length; j++) {
          var a = segs[j][0], b = segs[j][1];
          if (hi <= a || lo >= b) { tmp.push([a, b]); continue; }
          if (lo > a) tmp.push([a, Math.min(lo, b)]);
          if (hi < b) tmp.push([Math.max(hi, a), b]);
        }
        segs = tmp;
      }
      for (k = 0; k < segs.length; k++) if (segs[k][1] - segs[k][0] > 0.25) next.push([+segs[k][0].toFixed(2), +segs[k][1].toFixed(2)]);
    }
    spans = next;
  }
  return spans;
}
/* v170(#44541): 울타리 높이(h) — 점프(jumpY > 0.35) 중 height ≤ 1.1m 인 낮은 울타리는 뛰어넘을 수 있다(외곽 1.32m 는 불가) */
var FENCE_H = { plotFence: 0.92, flowerFence: 0.92, outerFence: 1.32 };
function pushFenceArc(kind, cx, cz, r, spans, h) {
  if (!spans || !spans.length) return;
  var hh = (h != null) ? h : (FENCE_H[kind] != null ? FENCE_H[kind] : 0.92);
  state.fenceArcs.push({ tag: 'v170', kind: kind, x: +cx.toFixed(2), z: +cz.toFixed(2), r: r, half: FENCE_HALF, h: hh, spans: spans });
}

/* ================================================================ 5) 집 터 해석 (실제 장애물 피해 살짝 비켜서기) */
function _plotClearAt(cx, cz, pclr, already) {
  var r2 = cx * cx + cz * cz;
  if (r2 < 20 * 20 || r2 > PLOT_CENTER_MAX * PLOT_CENTER_MAX) return null;
  if (inCorridor(cx, cz)) return null;
  if (distToRoads(cx, cz) < ROAD_CLEAR + pclr) return null;
  var minClear = 1e9;
  for (var o = 0; o < obstacles.length; o++) {
    var ob = obstacles[o]; var d = Math.hypot(cx - ob.x, cz - ob.z) - ob.r - pclr;
    if (d < minClear) minClear = d;
  }
  if (minClear < 0) return null;
  for (var q = 0; q < already.length; q++) if (Math.hypot(cx - already[q].x, cz - already[q].z) < 12) return null;
  return minClear;
}
function resolvePlot(p, already) {
  var cands = [[0, 0]], ring, k, a;
  for (ring = 1; ring <= 4; ring++) {
    for (k = 0; k < 8; k++) { a = k / 8 * TAU + ring * 0.39; cands.push([Math.cos(a) * ring * 1.8, Math.sin(a) * ring * 1.8]); }
  }
  var passes = [PLOT_CLEAR, PLOT_CLEAR * 0.75, 2.2];
  for (var pi = 0; pi < passes.length; pi++) {
    var pclr = passes[pi], best = null;
    for (var i = 0; i < cands.length; i++) {
      var cx = p._px + cands[i][0], cz = p._pz + cands[i][1];
      var mc = _plotClearAt(cx, cz, pclr, already);
      if (mc == null) continue;
      if (i === 0) { best = { x: cx, z: cz, clear: mc, nudged: false }; break; }   /* 기본 자리 우선 */
      if (!best || mc > best.clear) best = { x: cx, z: cz, clear: mc, nudged: true };
    }
    if (best) {
      p.x = +best.x.toFixed(2); p.z = +best.z.toFixed(2); p.nudged = !!best.nudged; p.clearance = +best.clear.toFixed(2);
      computePlotFrame(p);
      return;
    }
  }
  /* 최후 안전망 — 기본 자리 그대로 (실제 장애물이 완전히 막은 경우) */
  p.x = p._px; p.z = p._pz; p.nudged = false; p.clearance = -1;
  computePlotFrame(p);
}

/* ================================================================ 6) 구역별 생성기 */
var R = makeRng(SEED);      /* 현재 빌드의 결정적 난수기 */

function addBench(x, z, faceX, faceZ, zone) {
  var ry = Math.atan2(faceX - x, faceZ - z);
  add('box', zone, 'benchSeat', x, 0.46, z, { ry: ry, sx: 1.5, sy: 0.1, sz: 0.46, color: 0xB07A45 });
  var b = rotXZ(0, -0.21, ry);
  add('box', zone, 'benchBack', x + b[0], 0.82, z + b[1], { ry: ry, sx: 1.5, sy: 0.44, sz: 0.09, color: 0x9C6B3C });
  for (var s = -1; s <= 1; s += 2) {
    var l = rotXZ(0.62 * s, 0, ry);
    add('box', zone, 'benchLeg', x + l[0], 0.22, z + l[1], { ry: ry, sx: 0.1, sy: 0.44, sz: 0.4, color: 0x7A5230 });
  }
  add('box', zone, 'benchArm', x, 0.66, z, { ry: ry, sx: 1.56, sy: 0.06, sz: 0.52, color: 0x8C5F34 });
}
function addCampfire(x, z, zone) {
  var cols = [0x9AA0A8, 0xB5AD99, 0x8C9299, 0xC7C0AE], i;
  for (i = 0; i < 8; i++) {
    var a = i / 8 * TAU + 0.2;
    add('dodeca', zone, 'fireStone', x + Math.cos(a) * 0.66, 0.1, z + Math.sin(a) * 0.66, { ry: a * 1.7, sx: 0.19, sy: 0.15, sz: 0.17, color: cols[i % 4] });
  }
  for (i = 0; i < 3; i++) {
    var a2 = i / 3 * TAU + 0.5;
    add('cyl', zone, 'fireLog', x + Math.cos(a2) * 0.2, 0.16, z + Math.sin(a2) * 0.2, { rx: Math.PI / 2 - 0.32, ry: Math.PI / 2 - a2, sx: 0.17, sy: 0.94, sz: 0.17, color: i % 2 ? 0x7A4A2A : 0x8C5F34 });
  }
  campfirePos = { x: x, z: z };
  zoneCounts[zone] = (zoneCounts[zone] || 0) + 3;   /* 불꽃 3개(개별 메쉬) 포함 */
}

function buildPlot(p, low) {
  var zone = 'hill';
  var yaw = p.yaw;
  function W(lx, lz) { var o = rotXZ(lx, lz, yaw); return [p.x + o[0], p.z + o[1]]; }
  var w0 = W(0, 0);
  /* 마당 흙 패드 (낮은 원기둥 3D) */
  add('cyl', zone, 'yard', w0[0], 0.04, w0[1], { sx: 6.2, sy: 0.08, sz: 6.2, ry: yaw, color: p.yard });
  /* 주춧돌 · 벽체 */
  add('box', zone, 'plinth', w0[0], 0.12, w0[1], { ry: yaw, sx: 3.0, sy: 0.24, sz: 2.7, color: 0xB9AE97 });
  add('box', zone, 'wall', w0[0], 1.19, w0[1], { ry: yaw, sx: 2.7, sy: 1.9, sz: 2.3, color: p.wall });
  /* 지붕 — 4각뿔 (지붕색 베리에이션) */
  add('cone4', zone, 'roof', w0[0], 2.81, w0[1], { ry: yaw + Math.PI / 4, sx: 2.06, sy: 1.4, sz: 2.06, color: p.roof });
  /* 굴뚝 */
  var ch = W(0.78, -0.55);
  add('box', zone, 'chimney', ch[0], 2.95, ch[1], { ry: yaw, sx: 0.34, sy: 0.9, sz: 0.34, color: 0x9C8F7A });
  var chTop = W(0.78, -0.55);
  add('box', zone, 'chimneyCap', chTop[0], 3.43, chTop[1], { ry: yaw, sx: 0.44, sy: 0.08, sz: 0.44, color: 0x8A7E6A });
  /* 문 · 손잡이 · 창문 2개 · 문 앞 디딤돌 */
  var dp = W(0, 1.17);
  add('box', zone, 'door', dp[0], 0.78, dp[1], { ry: yaw, sx: 0.64, sy: 1.08, sz: 0.09, color: p.doorColor });
  var kn = W(0.2, 1.23);
  add('ico', zone, 'doorknob', kn[0], 0.78, kn[1], { sx: 0.055, sy: 0.055, sz: 0.055, color: 0xFFD45E });
  var wl = W(-0.86, 1.16), wr = W(0.86, 1.16);
  add('box', zone, 'window', wl[0], 1.45, wl[1], { ry: yaw, sx: 0.44, sy: 0.44, sz: 0.07, color: 0xFFE08A });
  add('box', zone, 'window', wr[0], 1.45, wr[1], { ry: yaw, sx: 0.44, sy: 0.44, sz: 0.07, color: 0xFFE08A });
  var sp = W(0, 1.42);
  add('box', zone, 'step', sp[0], 0.06, sp[1], { ry: yaw, sx: 0.95, sy: 0.12, sz: 0.5, color: 0xC8BCA0 });
  add('box', zone, 'doorCanopy', dp[0], 1.9, dp[1], { ry: yaw, sx: 1.0, sy: 0.09, sz: 0.34, color: p.roof });
  /* 문패 기둥 + 보석(대표 펫 색) + 간판(개별 메쉬, build 에서 생성) */
  var npp = W(1.12, 1.42);
  add('cyl', zone, 'platePost', npp[0], 0.62, npp[1], { sx: 0.12, sy: 1.24, sz: 0.12, color: 0x8C5F34 });
  p._emblemIdx = batchItems.octa.length;
  add('octa', zone, 'emblem', npp[0], 1.78, npp[1], { ry: yaw, sx: 0.11, sy: 0.16, sz: 0.11, color: p.emblemColor });
  p._boardPos = { x: npp[0], y: 1.45, z: npp[1], ry: yaw };
  /* 문 옆 등불 */
  var lp = W(-1.22, 1.42);
  add('cyl', zone, 'lampPost', lp[0], 0.5, lp[1], { sx: 0.09, sy: 1.0, sz: 0.09, color: 0x4A5260 });
  add('lamp', zone, 'lampBulb', lp[0], 1.08, lp[1], { sx: 0.15, sy: 0.19, sz: 0.15, color: 0xFFF0C4 });
  /* 울타리 정원 — 앞문(90°) 쪽을 비워 출입구, 기둥 사이(짧은 간격)만 가로대로 연결 */
  var fenceAngles = low ? [0, 180, 225, 270, 315] : [0, 30, 60, 120, 150, 180, 210, 240, 270, 300, 330];
  var prev = null, railSegs = [];   /* v170(#44541): 실제로 놓인 가로대 구간(로컬 각도)만 충돌 원호로 만든다 */
  for (var fi = 0; fi < fenceAngles.length; fi++) {
    var fa = fenceAngles[fi] * D2R;
    var fp = W(Math.cos(fa) * 3.0, Math.sin(fa) * 3.0);
    if (!freeSpot(fp[0], fp[1], 0.22, false)) { prev = null; continue; }
    add('box', zone, 'fencePost', fp[0], 0.46, fp[1], { ry: yaw - fa, sx: 0.14, sy: 0.92, sz: 0.14, color: fi % 2 ? 0xA9743F : 0x9C6B3C });
    reserve(fp[0], fp[1], 0.18, zone, 'plotFence');
    if (prev) {
      var dx = fp[0] - prev.x, dz = fp[1] - prev.z, len = Math.hypot(dx, dz);
      if (len > 0.3 && len < 2.45) {
        var mx = (fp[0] + prev.x) / 2, mz = (fp[1] + prev.z) / 2, ry2 = Math.atan2(-dz, dx);
        if (freeSpot(mx, mz, 0.16, false)) {
          add('box', zone, 'fenceRail', mx, 0.72, mz, { ry: ry2, sx: len, sy: 0.07, sz: 0.06, color: 0xA9743F });
          if (!low) add('box', zone, 'fenceRail', mx, 0.42, mz, { ry: ry2, sx: len, sy: 0.06, sz: 0.055, color: 0x9C6B3C });
          railSegs.push([prev.deg, fenceAngles[fi]]);
        }
      }
    }
    prev = { x: fp[0], z: fp[1], deg: fenceAngles[fi] };
  }
  /* v170(#44508): 정원 울타리(반지름 3.0m) 슬라이딩 충돌. v170(#44541): 이제 "기둥+가로대가 실제로 선 구간" 만 막는다 —
     freeSpot 실패로 기둥/가로대가 빠진 자리는 충돌 원호도 없다(보이지 않는 벽 0). 문 방향 큰 틈(60°→120° · len 3.0 > 2.45)은 자동으로 열린다 */
  { var fSpans = [], yawDeg = (yaw * 180 / Math.PI);
    for (var rs2 = 0; rs2 < railSegs.length; rs2++) {
      var a0d = railSegs[rs2][0], a1d = railSegs[rs2][1];
      var w0 = (((a0d - yawDeg) % 360) + 360) % 360;
      fSpans.push([+w0.toFixed(2), +(w0 + (a1d - a0d)).toFixed(2)]);
    }
    pushFenceArc('plotFence', p.x, p.z, 3.0, fSpans, FENCE_H.plotFence);
  }
  /* 울타리 기둥 사이 여유 각도(중간점) — 출입구 쪽은 제외 */
  var sortedF = fenceAngles.slice().sort(function (a, b) { return a - b; });
  var gaps = [];
  for (var gi = 0; gi < sortedF.length; gi++) {
    var a0 = sortedF[gi], a1 = (gi + 1 < sortedF.length) ? sortedF[gi + 1] : sortedF[0] + 360;
    if (a1 - a0 > 45) continue;                 /* 앞문 출입구 큰 틈 */
    var midA = ((a0 + a1) / 2) % 360;
    if (midA > 55 && midA < 125) continue;
    gaps.push(midA);
  }
  function nearestGap(target, used) {
    var bi = -1, bd = 1e9;
    for (var k = 0; k < gaps.length; k++) {
      if (used && used[k]) continue;
      var df = Math.abs(gaps[k] - target); if (df > 180) df = 360 - df;
      if (df < bd) { bd = df; bi = k; }
    }
    if (bi < 0) return null;
    if (used) used[bi] = true;
    return gaps[bi];
  }
  /* 정원 꽃 — 기둥 사이 4곳 (저사양 2곳) */
  var gTargets = low ? [45, 135] : [45, 135, 225, 315], gUsed = {};
  for (var gf = 0; gf < gTargets.length; gf++) {
    var ga = nearestGap(gTargets[gf], gUsed); if (ga == null) continue;
    var gaR = ga * D2R;
    var gp = W(Math.cos(gaR) * 2.6, Math.sin(gaR) * 2.6);
    if (!freeSpot(gp[0], gp[1], 0.3, false)) continue;
    add('ico', zone, 'gardenFlower', gp[0], 0.3, gp[1], { sx: 0.15, sy: 0.14, sz: 0.15, color: p.accent });
    var fo = rotXZ(0.2, 0.12, yaw);
    add('ico', zone, 'gardenFlower', gp[0] + fo[0], 0.24, gp[1] + fo[1], { sx: 0.11, sy: 0.1, sz: 0.11, color: BLOSSOM_COLS[(p.index + gf) % BLOSSOM_COLS.length] });
    add('cyl', zone, 'flowerStem', gp[0], 0.14, gp[1], { sx: 0.05, sy: 0.28, sz: 0.05, color: 0x4C9440 });
  }
  /* 정원 관목 — 좌우 기둥 사이 (저사양 1곳) */
  var bTargets = low ? [0] : [0, 180], bUsed = {};
  for (var gb = 0; gb < bTargets.length; gb++) {
    var ba = nearestGap(bTargets[gb], bUsed); if (ba == null) continue;
    var baR = ba * D2R;
    var bp = W(Math.cos(baR) * 2.4, Math.sin(baR) * 2.4);
    if (!freeSpot(bp[0], bp[1], 0.45, false)) continue;
    add('ico', zone, 'gardenBush', bp[0], 0.3, bp[1], { ry: p.index + gb, sx: 0.62, sy: 0.4, sz: 0.56, color: [0x3B8A4A, 0x459650][(p.index + gb) % 2] });
  }
  /* 문 앞 정원 디딤돌 (저사양 1곳) */
  var stCount = low ? 1 : 2;
  for (var gs = 0; gs < stCount; gs++) {
    var ss = [[0.12, 2.05], [-0.12, 2.8]];
    var stp = W(ss[gs][0], ss[gs][1]);
    if (!freeSpot(stp[0], stp[1], 0.35, false)) continue;
    /* v171(44579): 마당(상면 0.080)과 같은 높이(y 0.035 → 상면 0.070)로 겹쳐 깜빡이던 정원 디딤돌 — 상면을 마당 위 0.02+ 로 올리고 두 개 높이를 0.012 엇갈어 겹침 0 */
    add('cyl', zone, 'gardenStone', stp[0], 0.068 + gs * 0.012, stp[1], { ry: yaw + gs, sx: 0.85, sy: 0.07, sz: 0.76, color: 0xCFC6B2 });
  }
  reserve(p.x, p.z, 3.15, zone, 'house');
}

function genPond(low) {
  var zone = 'pond';
  var P = { x: ANCHORS[3].x, z: ANCHORS[3].z };
  try { var f = D.W && D.W.field; if (f && f.POND) { P.x = _num(f.POND.x, P.x); P.z = _num(f.POND.z, P.z); } } catch (e) {}
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* 나무 부두 확장 — 부두가 닿는 연못 기슭에서 육지 바깥으로 이어지는 판자 산책로 + 난간 + 끝 등불 */
  var dock = { x1: -23.4, z1: 25.8, x2: -29.3, z2: 25.0 };
  try { var f2 = D.W && D.W.field; if (f2 && f2.DOCK) dock = f2.DOCK; } catch (e) {}
  var maxPlanks = low ? 4 : 6, rho0 = 8.45, lastRho = 0, dockExt = 0;
  /* 부두 쪽(동쪽 0°)부터 시작해 장애물이 없는 방향을 골라 연못 기슭 → 육지로 판자 산책로를 놓는다 */
  var tryAngles = [0, -10, 10, -20, 20, -30, -40, -50, -60, -70, -80, -90, -100, -110, -120, -130, 30, 40, 50, 60, 70, 80, 90, 110, 130, 150, 180, 210];
  var bestDir = null, bestN = 0;
  for (var ta = 0; ta < tryAngles.length; ta++) {
    var dRad = tryAngles[ta] * D2R, tx = Math.cos(dRad), tz = Math.sin(dRad), cnt = 0;
    for (var i2 = 0; i2 < maxPlanks; i2++) {
      var rhoT = rho0 + i2 * 0.86;
      if (!freeSpot(P.x + tx * rhoT, P.z + tz * rhoT, 0.55, false)) break;
      cnt++;
    }
    if (cnt > bestN) { bestN = cnt; bestDir = { x: tx, z: tz }; }
    if (cnt === maxPlanks) break;
  }
  if (bestDir && bestN > 0) {
    var ux = bestDir.x, uz = bestDir.z, nx = -uz, nz = ux;
    var angY = Math.atan2(-uz, ux);
    for (var i = 0; i < bestN; i++) {
      var rho = rho0 + i * 0.86;
      var px = P.x + ux * rho, pz = P.z + uz * rho;
      add('box', zone, 'plank', px, 0.16, pz, { ry: angY, sx: 0.72, sy: 0.12, sz: 1.2, color: i % 2 ? 0x8C5F34 : 0xB07A45 });
      reserve(px, pz, 0.55, zone, 'plank');
      lastRho = rho; dockExt++;
    }
  }
  if (dockExt > 0) {
    var midRho = (rho0 + lastRho) / 2, rlen = (lastRho - rho0) + 0.72;
    var mx = P.x + ux * midRho, mz = P.z + uz * midRho;
    for (var s = -1; s <= 1; s += 2) {
      add('box', zone, 'dockRail', mx + nx * 0.52 * s, 0.84, mz + nz * 0.52 * s, { ry: angY, sx: rlen, sy: 0.07, sz: 0.09, color: 0x8A5A32 });
      var bx = P.x + ux * (lastRho + 0.5) + nx * 0.52 * s, bz = P.z + uz * (lastRho + 0.5) + nz * 0.52 * s;
      add('cyl', zone, 'dockPost', bx, 0.42, bz, { sx: 0.16, sy: 0.8, sz: 0.16, color: 0x8A5A32 });
      add('ico', zone, 'dockPostCap', bx, 0.86, bz, { sx: 0.1, sy: 0.1, sz: 0.1, color: 0xD9B072 });
    }
    /* 산책로 끝 등불 기둥 (1개) */
    var lx = P.x + ux * (lastRho + 0.5) - nx * 0.52, lz = P.z + uz * (lastRho + 0.5) - nz * 0.52;
    add('cyl', zone, 'lanternPole', lx, 0.95, lz, { sx: 0.12, sy: 1.9, sz: 0.12, color: 0x4A5260 });
    add('lamp', zone, 'lanternBulb', lx, 2.0, lz, { sx: 0.17, sy: 0.22, sz: 0.17, color: 0xFFF0C4 });
    add('cone4', zone, 'lanternCap', lx, 2.24, lz, { ry: 0.78, sx: 0.24, sy: 0.16, sz: 0.24, color: 0x3B4350 });
  }
  /* 등불 기둥 4 */
  scatter(zone, 'lantern', cap(4), 0.55, sampleAround(P.x, P.z, 8.6, 13.0), true, function (x, z) {
    add('cyl', zone, 'lanternPole', x, 0.95, z, { sx: 0.12, sy: 1.9, sz: 0.12, color: 0x4A5260 });
    add('lamp', zone, 'lanternBulb', x, 2.0, z, { sx: 0.17, sy: 0.22, sz: 0.17, color: 0xFFF0C4 });
    add('cone4', zone, 'lanternCap', x, 2.24, z, { ry: 0.78, sx: 0.24, sy: 0.16, sz: 0.24, color: 0x3B4350 });
  }, 0.55);
  /* 피크닉 매트 + 바구니 + 접시 3 */
  scatter(zone, 'picnic', cap(3), 1.45, sampleAround(P.x, P.z, 8.8, 12.6), false, function (x, z, k) {
    var ry = R() * TAU;
    var matCols = [0xE76F6F, 0x5FB89A, 0xE5B84B, 0x7C9FE0];
    add('box', zone, 'mat', x, 0.055, z, { ry: ry, sx: 1.95, sy: 0.06, sz: 1.5, color: matCols[k % matCols.length] });
    add('box', zone, 'matStripe', x, 0.105, z, { ry: ry, sx: 1.95, sy: 0.02, sz: 0.34, color: 0xFFF6E4 });   /* v171(44579): 0.09 → 0.105 — 피크닉 매트(상면 0.085) 위 Δ0.03 */
    var b1 = rotXZ(0.55, -0.3, ry);
    add('box', zone, 'basket', x + b1[0], 0.24, z + b1[1], { ry: ry + 0.3, sx: 0.5, sy: 0.34, sz: 0.36, color: 0xB07A45 });
    add('box', zone, 'basketLid', x + b1[0], 0.44, z + b1[1], { ry: ry + 0.3, sx: 0.54, sy: 0.05, sz: 0.4, color: 0x8C5F34 });
    var p1 = rotXZ(-0.5, 0.28, ry), p2 = rotXZ(-0.05, 0.36, ry);
    add('cyl', zone, 'plate', x + p1[0], 0.11, z + p1[1], { sx: 0.42, sy: 0.035, sz: 0.42, color: 0xFFFBF2 });
    add('cyl', zone, 'plate', x + p2[0], 0.11, z + p2[1], { sx: 0.42, sy: 0.035, sz: 0.42, color: 0xFFFBF2 });
    add('ico', zone, 'food', x + p1[0], 0.17, z + p1[1], { sx: 0.11, sy: 0.09, sz: 0.11, color: 0xFF9A5C });
    add('ico', zone, 'food', x + p2[0], 0.17, z + p2[1], { sx: 0.1, sy: 0.08, sz: 0.1, color: 0xFFD45E });
  }, 1);
  /* 벤치 — 연못을 바라보게 */
  scatter(zone, 'bench', cap(3), 0.95, sampleAround(P.x, P.z, 8.8, 12.6), true, function (x, z) { addBench(x, z, P.x, P.z, zone); }, 1);
  /* 캠프파이어 */
  var cf = findSpot(sampleAround(P.x, P.z, 8.4, 11.5), 1.05, false, 140);
  if (cf) { addCampfire(cf.x, cf.z, zone); reserve(cf.x, cf.z, 1.05, zone, 'campfire'); }
  /* 바위 군집 */
  scatter(zone, 'boulder', cap(10), 0.85, sampleAround(P.x, P.z, 8.0, 13.8), false, function (x, z, k) {
    var s = 0.42 + R() * 0.5, cols = [0x9AA3AD, 0x8E97A1, 0xA7B0B8, 0xB8B2A2];
    add('dodeca', zone, 'boulder', x, s * 0.45, z, { rx: (R() - 0.5) * 0.4, ry: R() * TAU, rz: (R() - 0.5) * 0.4, sx: s, sy: s * 0.78, sz: s, color: cols[k % 4] });
  }, 1);
  /* 물가 갈대 (부두 각도 6~64° 비움 · 충돌 없음) */
  var reedN = cap(22);
  for (var k = 0; k < reedN; k++) {
    var ra = (k / reedN) * TAU + 0.31;
    var deg = ((ra * 180 / Math.PI) % 360 + 360) % 360;
    if (deg > 6 && deg < 64) continue;
    var rho = 6.9 + (k % 3) * 0.13;
    var rx = P.x + Math.cos(ra) * rho, rz = P.z + Math.sin(ra) * rho;
    if (rx * rx + rz * rz > (BAND_MAX - 0.3) * (BAND_MAX - 0.3)) continue;
    var rs = 0.55 + ((k * 5) % 7) * 0.09;
    add('cone4', zone, 'reed', rx, rs * 0.5, rz, { ry: k * 1.7, sx: 0.075, sy: rs, sz: 0.075, color: [0x5AA84A, 0x6FBE56, 0x4C9440][k % 3] });
  }
}

function flowerSampler(rng) {
  var a = (96 + rng() * 192) * D2R;            /* 남(90°) → 서(180°) → 북(270°) → 북서 288° */
  var rr = Math.sqrt(18.6 * 18.6 + rng() * (23.5 * 23.5 - 18.6 * 18.6));
  return { x: Math.cos(a) * rr, z: Math.sin(a) * rr };
}
function genFlowerLane(low) {
  var zone = 'flower';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* 돌길 징검다리 — 3개 클러스터 (카페 앞 · 상점가 뒤 · 남쪽) */
  var clusters = [
    { a0: 204, a1: 232, r0: 19.6, r1: 21.6, n: low ? 4 : 8 },
    { a0: 256, a1: 280, r0: 19.4, r1: 21.0, n: low ? 3 : 6 },
    { a0: 118, a1: 140, r0: 19.8, r1: 21.6, n: low ? 3 : 6 }
  ];
  for (var c = 0; c < clusters.length; c++) {
    var cl = clusters[c];
    for (var i = 0; i < cl.n; i++) {
      var u = cl.n > 1 ? i / (cl.n - 1) : 0.5;
      var adeg = cl.a0 + (cl.a1 - cl.a0) * u + Math.sin(i * 2.1 + c) * 1.2;
      var rad = cl.r0 + (cl.r1 - cl.r0) * u + Math.cos(i * 1.7 + c) * 0.6;
      var a = adeg * D2R;
      var px = Math.cos(a) * rad, pz = Math.sin(a) * rad;
      var ok = freeSpot(px, pz, 0.5, false);
      var ST_OFF = [[1.6, 0], [-1.6, 0], [0, 0.9], [0, -0.9], [1.6, 0.9], [-1.6, -0.9], [0, 1.8], [0, -1.8], [3.0, 0], [-3.0, 0], [1.6, -1.8], [-1.6, 1.8]];
      for (var t = 0; t < ST_OFF.length && !ok; t++) {
        var aa = (adeg + ST_OFF[t][0]) * D2R, rr = rad + ST_OFF[t][1];
        if (rr < BAND_MIN + 0.6 || rr > 23.6) continue;
        var qx = Math.cos(aa) * rr, qz = Math.sin(aa) * rr;
        if (freeSpot(qx, qz, 0.5, false)) { px = qx; pz = qz; ok = true; }
      }
      if (!ok) continue;
      var ss = 0.9 + ((i + c) % 3) * 0.14;
      add('cyl', zone, 'stepping', px, 0.035, pz, { ry: i * 1.3, sx: ss, sy: 0.07, sz: ss * 0.92, color: [0xCFC6B2, 0xBDB49E, 0xDCD4C0][(i + c) % 3] });
      reserve(px, pz, 0.5, zone, 'stepping');
    }
  }
  /* 화분 10 */
  scatter(zone, 'pot', cap(10), 0.5, flowerSampler, false, function (x, z, k) {
    var s = 0.9 + R() * 0.3;
    add('pot', zone, 'pot', x, 0.21 * s, z, { ry: R() * TAU, sx: s, sy: s, sz: s, color: [0xC96F4A, 0xB85C3C, 0xD98A5E, 0xA65B44][k % 4] });
    add('ico', zone, 'potLeaf', x, 0.5 * s, z, { sx: 0.27 * s, sy: 0.24 * s, sz: 0.27 * s, color: [0x4C9440, 0x5FA84A][k % 2] });
    for (var b = 0; b < 3; b++) {
      var ba = b / 3 * TAU + k;
      add('ico', zone, 'blossom', x + Math.cos(ba) * 0.16 * s, (0.66 + (b % 2) * 0.05) * s, z + Math.sin(ba) * 0.16 * s, { sx: 0.09, sy: 0.09, sz: 0.09, color: BLOSSOM_COLS[(k * 3 + b) % BLOSSOM_COLS.length] });
    }
  }, 1);
  /* 꽃밭 6 */
  scatter(zone, 'bed', cap(6), 1.15, flowerSampler, false, function (x, z, k) {
    var ang = Math.atan2(z, x), ry = ang + Math.PI / 2;
    add('box', zone, 'bed', x, 0.08, z, { ry: ry, sx: 1.6, sy: 0.16, sz: 0.72, color: 0x6E4B2E });
    for (var f = 0; f < 2; f++) {
      var lo = rotXZ(f ? 0.38 : -0.38, 0, ry);
      add('ico', zone, 'bedLeaf', x + lo[0], 0.26, z + lo[1], { sx: 0.3, sy: 0.22, sz: 0.28, color: [0x4C9440, 0x5FA84A][f] });
    }
    for (var b = 0; b < 6; b++) {
      var lx = (b % 3 - 1) * 0.48 + (k % 2 ? 0.06 : -0.06), lz = (b < 3 ? -0.17 : 0.17);
      var o = rotXZ(lx, lz, ry);
      add('ico', zone, 'blossom', x + o[0], 0.37, z + o[1], { sx: 0.095, sy: 0.09, sz: 0.095, color: BLOSSOM_COLS[(k + b) % BLOSSOM_COLS.length] });
    }
  }, 1);
  /* 아치형 가로등 5 */
  scatter(zone, 'archLamp', cap(5), 0.55, flowerSampler, true, function (x, z, k) {
    var ang = Math.atan2(z, x), ry = ang + Math.PI / 2;
    add('cyl', zone, 'lampPole', x, 1.25, z, { sx: 0.1, sy: 2.5, sz: 0.1, color: 0x4A5260 });
    add('torus', zone, 'lampArch', x, 2.5, z, { ry: ry, color: 0x4A5260 });
    var lp = rotXZ(-0.42, 0, ry);
    add('lamp', zone, 'lampLantern', x + lp[0], 2.34, z + lp[1], { sx: 0.15, sy: 0.19, sz: 0.15, color: 0xFFF0C4 });
  }, 1);
  /* 목재 울타리 — 꽃길 바깥 둘레(22.8m) 두 구간 */
  var stretches = [[236, 284, low ? 5.0 : 2.5], [100, 142, low ? 5.0 : 2.5]];
  var flDegs = [], flFlags = [], flRail = [];   /* v170(#44541): 실제로 가로대가 놓인 구간만 충돌 원호로 만든다(저사양 5° 스텝처럼 가로대 없이 기둥만 선 자리의 보이지 않는 벽 0) */
  for (var si = 0; si < stretches.length; si++) {
    var st = stretches[si], prev = null;
    var sDegs = [], sFlags = [], sRail = [];
    for (var ad = st[0]; ad <= st[1] + 0.01; ad += st[2]) {
      var a3 = ad * D2R, fr = 22.8;
      var fx = Math.cos(a3) * fr, fz = Math.sin(a3) * fr;
      var faOk = freeSpot(fx, fz, 0.2, false);
      sDegs.push(ad); sFlags.push(faOk);
      if (!faOk) { prev = null; continue; }
      add('box', zone, 'fencePost', fx, 0.46, fz, { ry: a3, sx: 0.14, sy: 0.92, sz: 0.14, color: (si + Math.round(ad)) % 2 ? 0xA9743F : 0x9C6B3C });
      reserve(fx, fz, 0.18, zone, 'fencePost');
      if (prev) {
        var dx = fx - prev.x, dz = fz - prev.z, len = Math.hypot(dx, dz);
        if (len > 0.3 && len < 2.35) {
          var mx = (fx + prev.x) / 2, mz = (fz + prev.z) / 2, ry2 = Math.atan2(-dz, dx);
          add('box', zone, 'fenceRail', mx, 0.72, mz, { ry: ry2, sx: len, sy: 0.07, sz: 0.06, color: 0xA9743F });
          if (!low) add('box', zone, 'fenceRail', mx, 0.4, mz, { ry: ry2, sx: len, sy: 0.06, sz: 0.055, color: 0x9C6B3C });
          sRail.push([prev.deg, ad]);
        }
      }
      prev = { x: fx, z: fz, deg: ad };
    }
    flDegs.push(sDegs); flFlags.push(sFlags); flRail.push(sRail);
  }
  /* v170(#44508): 꽃길 목재 울타리(22.8m) 충돌 — 실제로 선 기둥 사이만 막고, 길·대문·집 출입구가 지나는 각도는 연다 */
  var flCuts = [{ o: 270, h: 4.5 }];                 /* 북쪽 대문(270°) 보도블록 길 */
  for (var fpi = 0; fpi < plots.length; fpi++) {
    var pg = plots[fpi].gate, pdeg = ((Math.atan2(pg.z, pg.x) * 180 / Math.PI) % 360 + 360) % 360;
    flCuts.push({ o: pdeg, h: 4.2 });
  }
  for (var rdi = 0; rdi < ROADS.length; rdi++) {
    var rpl = ROADS[rdi];
    for (var rsi = 0; rsi < rpl.length - 1; rsi++) {
      var x1 = rpl[rsi][0], z1 = rpl[rsi][1], x2 = rpl[rsi + 1][0], z2 = rpl[rsi + 1][1];
      var rdx = x2 - x1, rdz = z2 - z1, ra = rdx * rdx + rdz * rdz, rb = 2 * (x1 * rdx + z1 * rdz), rc = x1 * x1 + z1 * z1 - 22.8 * 22.8;
      var rdisc = rb * rb - 4 * ra * rc;
      if (ra < 1e-9 || rdisc < 0) continue;
      var rts = [(-rb - Math.sqrt(rdisc)) / (2 * ra), (-rb + Math.sqrt(rdisc)) / (2 * ra)];
      for (var rti = 0; rti < 2; rti++) {
        if (rts[rti] < 0 || rts[rti] > 1) continue;
        var cxp = x1 + rdx * rts[rti], czp = z1 + rdz * rts[rti];
        flCuts.push({ o: ((Math.atan2(czp, cxp) * 180 / Math.PI) % 360 + 360) % 360, h: 4.6 });
      }
    }
  }
  for (var fsi = 0; fsi < flRail.length; fsi++) {
    var fsp = [];
    for (var rsi2 = 0; rsi2 < flRail[fsi].length; rsi2++) fsp.push([flRail[fsi][rsi2][0], flRail[fsi][rsi2][1]]);
    fsp = subtractSpanCuts(fsp, flCuts);
    pushFenceArc('flowerFence', 0, 0, 22.8, fsp, FENCE_H.flowerFence);
  }
  /* 간판 3 */
  scatter(zone, 'sign', cap(3), 0.55, flowerSampler, true, function (x, z, k) {
    var ry = Math.atan2(x, z);
    add('cyl', zone, 'signPost', x, 0.78, z, { sx: 0.09, sy: 1.56, sz: 0.09, color: 0x8C5F34 });
    add('box', zone, 'signBoard', x, 1.5, z, { ry: ry, sx: 1.05, sy: 0.56, sz: 0.09, color: [0xE8A34C, 0x63C7F5, 0xFF8A7A][k % 3] });
    add('box', zone, 'signCap', x, 1.84, z, { ry: ry, sx: 1.18, sy: 0.07, sz: 0.16, color: 0x7A4A2A });
  }, 0.9);
  /* 꽃길 벤치 2 — 광장 쪽을 바라보게 */
  scatter(zone, 'bench', cap(2), 0.95, flowerSampler, true, function (x, z) { addBench(x, z, 0, 0, zone); }, 1);
}

function genBorder(low) {
  var zone = 'border';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* 경계 실루엣 — 낮은 언덕 둔덕 */
  scatter(zone, 'hill', cap(5), 3.9, sampleGlobalRing(39, 45), true, function (x, z, k) {
    var s = 3.2 + ((k * 7) % 4) * 0.35;
    add('ico', zone, 'hill', x, 0.25, z, { ry: R() * TAU, sx: s, sy: 1.05 + (k % 3) * 0.2, sz: s * 0.92, color: [0x6FAE55, 0x7CBB5E, 0x63A04C][k % 3] });
  }, 1);
  /* 나무 군집 — 소나무 60% / 둥근 활엽수 40%
     v170(#44506): 마을 안 거대 나무 정리 — 울타리 가장자리 고리(43.8~46.2m)로만 배치하고 대문 6곳 시야 회랑은 비운다 */
  scatter(zone, 'tree', cap(34), 1.55, sampleRimRing(41.5, 46.4, 5.0), true, function (x, z, k) {
    var s = 0.85 + R() * 0.5, pine = (k % 5) < 3;
    add('cyl', zone, 'trunk', x, 0.85 * s, z, { sx: 0.42 * s, sy: 1.7 * s, sz: 0.42 * s, color: k % 2 ? 0x8B5E3C : 0x7E5434 });
    if (pine) add('pine', zone, 'pine', x, 0.55 * s, z, { ry: R() * TAU, sx: s * 1.08, sy: s * 1.05, sz: s * 1.08, color: [0x2E7A46, 0x35884E, 0x2A6E44, 0x3C9456][k % 4] });
    else add('ico', zone, 'roundTree', x, 2.15 * s, z, { ry: R() * TAU, sx: 1.22 * s, sy: 1.08 * s, sz: 1.22 * s, color: [0x4E9B45, 0x5AA84A, 0x469040, 0x66B356][k % 4] });
  }, 0.82);
  /* 바위 */
  scatter(zone, 'boulder', cap(18), 0.85, sampleGlobalRing(20, 45.3), false, function (x, z, k) {
    var s = 0.35 + R() * 0.62;
    add('dodeca', zone, 'boulder', x, s * 0.42, z, { rx: (R() - 0.5) * 0.5, ry: R() * TAU, rz: (R() - 0.5) * 0.5, sx: s, sy: s * 0.74, sz: s, color: [0x9AA3AD, 0x8E97A1, 0xA7B0B8, 0xB0AA9A][k % 4] });
  }, 1);
  /* 관목 — 빈 평야 메우기 */
  scatter(zone, 'bush', cap(44), 0.8, sampleGlobalRing(19, 45.4), false, function (x, z, k) {
    var s = 0.42 + R() * 0.4;
    add('ico', zone, 'bush', x, 0.28 * s, z, { ry: R() * TAU, sx: 1.25 * s, sy: 0.76 * s, sz: 1.15 * s, color: [0x2F7A3F, 0x3B8A4A, 0x357F44, 0x459650][k % 4] });
  }, 1);
  /* 들꽃 포기 — 색 포인트 */
  scatter(zone, 'wildflower', cap(30), 0.32, sampleGlobalRing(18.6, 45.3), false, function (x, z, k) {
    add('ico', zone, 'wildflower', x, 0.24, z, { sx: 0.11, sy: 0.1, sz: 0.11, color: BLOSSOM_COLS[k % BLOSSOM_COLS.length] });
    var a2 = k * 1.3;
    add('ico', zone, 'wildflower', x + Math.cos(a2) * 0.22, 0.2, z + Math.sin(a2) * 0.22, { sx: 0.085, sy: 0.08, sz: 0.085, color: BLOSSOM_COLS[(k + 2) % BLOSSOM_COLS.length] });
  }, 1);
}

/* ================================================================ 6b) v161 초대형 마을 외곽 — 울타리 47.2m · 대문 6 · 보도블록 · 꽃밭 · 가로등 */
function angDistDeg(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
function nearOuterGate(deg) { for (var i = 0; i < OUTER_GATE_DEG.length; i++) if (angDistDeg(deg, OUTER_GATE_DEG[i]) < OUTER_GATE_HALF) return i; return -1; }
function outerBlocked(x, z, rad) {
  var i, a;
  for (i = 0; i < ANCHORS.length; i++) { a = ANCHORS[i]; if (String(a.id).indexOf('camp-') === 0) continue; if (Math.hypot(x - a.x, z - a.z) < a.r + rad + 0.4) return true; }
  for (i = 0; i < EXTRA_ANCHORS.length; i++) { a = EXTRA_ANCHORS[i]; if (Math.hypot(x - a.x, z - a.z) < a.r + rad + 0.4) return true; }
  for (i = 0; i < plots.length; i++) { a = plots[i]; if (Math.hypot(x - a.x, z - a.z) < 3.25 + rad + 0.2) return true; }
  for (i = 0; i < WILD_SPOTS.length; i++) { if (Math.hypot(x - WILD_SPOTS[i][0], z - WILD_SPOTS[i][1]) < 2.8 + rad + 0.05) return true; }
  /* v161: 달빛 연못 + 부두 산책로(반지름 11m)는 남서쪽 호숫가 개구부 — 울타리·꽃밭이 물가를 가로지르지 않는다 */
  if (Math.hypot(x - SAFE_POND.x, z - SAFE_POND.z) < SAFE_POND.r + rad + 0.6) return true;
  return false;
}
function addOuterGatePillar(deg, zone, tall, colorCap) {
  var a = deg * D2R, px = Math.cos(a) * OUTER_FENCE_R, pz = Math.sin(a) * OUTER_FENCE_R;
  if (outerBlocked(px, pz, 0.4)) return false;
  var h = tall || 2.5, col = colorCap == null ? 0xFFD45E : colorCap;
  add('cyl', zone, 'vGatePillar', px, h * 0.5, pz, { sx: 0.34, sy: h, sz: 0.34, color: 0x8C5F34 });
  add('ico', zone, 'vGateTop', px, h + 0.16, pz, { sx: 0.24, sy: 0.26, sz: 0.24, color: col });
  add('lamp', zone, 'vGateLamp', px, h + 0.42, pz, { sx: 0.17, sy: 0.22, sz: 0.17, color: 0xFFF0C4 });
  reserve(px, pz, 0.4, zone, 'vGatePillar');
  return true;
}
function genVillageOuter(low) {
  var zone = 'border';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  var i, a, px, pz, ad;
  /* ① 외곽 나무 울타리 — 반경 47.2m 원형. 대문 6곳과 큰 앵커(유적·던전·제재소) 자리는 자연 개구부로 비운다 */
  var stepDeg = low ? 5.4 : 2.7;
  var N = Math.round(360 / stepDeg);
  var step = 360 / N;
  var valid = [], degs = [];
  for (i = 0; i < N; i++) {
    ad = i * step; a = ad * D2R;
    px = Math.cos(a) * OUTER_FENCE_R; pz = Math.sin(a) * OUTER_FENCE_R;
    valid.push(nearOuterGate(ad) < 0 && !outerBlocked(px, pz, 0.22)); degs.push(ad);
  }
  /* v170(#44508): 외곽 나무 울타리(47.2m) 슬라이딩 충돌 원호 — 기둥·가로대가 실제로 선 구간만 막는다(대문 6곳·자연 개구부는 열림) */
  pushFenceArc('outerFence', 0, 0, OUTER_FENCE_R, circleSpansFromFlags(valid, degs), FENCE_H.outerFence);
  for (i = 0; i < N; i++) {
    if (!valid[i]) continue;
    ad = degs[i]; a = ad * D2R;
    px = Math.cos(a) * OUTER_FENCE_R; pz = Math.sin(a) * OUTER_FENCE_R;
    add('box', zone, 'vFencePost', px, 0.66, pz, { ry: -a, sx: 0.16, sy: 1.32, sz: 0.16, color: (i % 2) ? 0xA9743F : 0x9C6B3C });
    if (!low && i % 2 === 0) add('cone4', zone, 'vFenceCap', px, 1.4, pz, { ry: a + 0.78, sx: 0.13, sy: 0.17, sz: 0.13, color: 0x8C5F34 });
    reserve(px, pz, 0.22, zone, 'vFencePost');
    var j = (i + 1) % N;
    if (valid[j]) {
      var a2 = degs[j] * D2R, qx = Math.cos(a2) * OUTER_FENCE_R, qz = Math.sin(a2) * OUTER_FENCE_R;
      var dx = qx - px, dz = qz - pz, len = Math.hypot(dx, dz);
      if (len > 0.3 && len < 3.2) {
        var mx = (px + qx) / 2, mz = (pz + qz) / 2, ry2 = Math.atan2(-dz, dx);
        add('box', zone, 'vFenceRail', mx, 0.94, mz, { ry: ry2, sx: len, sy: 0.09, sz: 0.08, color: 0xA9743F });
        if (!low) add('box', zone, 'vFenceRail', mx, 0.48, mz, { ry: ry2, sx: len, sy: 0.08, sz: 0.07, color: 0x9C6B3C });
      }
    }
  }
  /* 자연 개구부 가장자리 경계 기둥 — 끊긴 자리 양쪽 끝에 큰 등불 기둥 */
  for (i = 0; i < N; i++) {
    var j2 = (i + 1) % N;
    if (valid[i] !== valid[j2]) {
      var edgeDeg = valid[i] ? degs[i] : degs[j2];
      var tryOff = [0, 1.0, -1.0, 2.0, -2.0];
      for (var e = 0; e < tryOff.length; e++) {
        var ed = edgeDeg + tryOff[e]; var ea = ed * D2R;
        var ex = Math.cos(ea) * OUTER_FENCE_R, ez = Math.sin(ea) * OUTER_FENCE_R;
        if (nearOuterGate(ed) >= 0) continue;
        if (outerBlocked(ex, ez, 0.3)) continue;
        add('cyl', zone, 'vEdgePillar', ex, 0.95, ez, { sx: 0.28, sy: 1.9, sz: 0.28, color: 0x7A5230 });
        add('ico', zone, 'vEdgeCap', ex, 2.02, ez, { sx: 0.2, sy: 0.22, sz: 0.2, color: 0xFFD45E });
        add('lamp', zone, 'vEdgeLamp', ex, 2.26, ez, { sx: 0.15, sy: 0.2, sz: 0.15, color: 0xFFF0C4 });
        reserve(ex, ez, 0.3, zone, 'vEdgePillar');
        break;
      }
    }
  }
  /* ② 대문 6곳 (v162 #68716·#68724 경계 보강) — 경계 기둥 + 상인방 + 딥틸 양면 현판
        + 상단 석재 아치(목재 코벨·금빛 쐐기돌) + 아치 좌우 따뜻한 등불 2 + 문턱 양옆 화로 등불 2
        + 문턱 밝은 돌길(안쪽) ↔ 진한 숲 흙·풀 경계 띠(바깥쪽) — 전부 기존 InstancedMesh 10콜 재사용 */
  var GB = GATE_BOUNDARY;
  for (var gi = 0; gi < OUTER_GATE_DEG.length; gi++) {
    var g = OUTER_GATE_DEG[gi];
    var off = OUTER_GATE_HALF + 0.55;
    addOuterGatePillar(g - off, zone, 2.5, 0xFFD45E);
    addOuterGatePillar(g + off, zone, 2.5, 0xFFD45E);
    var ga = g * D2R, gx = Math.cos(ga) * OUTER_FENCE_R, gz = Math.sin(ga) * OUTER_FENCE_R;
    var span = 2 * Math.sin(off * D2R) * OUTER_FENCE_R + 0.55;
    var gry = -(ga + Math.PI / 2);
    var tx = -Math.sin(ga), tz = Math.cos(ga);      /* 접선(+) 방향 — 대문 폭 방향 */
    var rx = Math.cos(ga), rz = Math.sin(ga);      /* 바깥(+radial) 방향 */
    var halfSpan = Math.sin(off * D2R) * OUTER_FENCE_R;   /* 기둥 중심까지 절반 폭 ≈ 2.84m */
    var gateOpen = !outerBlocked(gx, gz, 0.5);
    if (gateOpen) {
      add('box', zone, 'vGateBeam', gx, 2.62, gz, { ry: gry, sx: span, sy: 0.2, sz: 0.24, color: GB.timber });
      add('box', zone, 'vGateSign', gx, 2.3, gz, { ry: gry, sx: 1.7, sy: 0.5, sz: 0.14, color: GB.signFrame });
      /* ⒜ 상단 석재 아치 — 반타원 7(저사양 5) 세그먼트 + 양끝 목재 코벨 + 정점 금빛 쐐기돌 */
      var segN = low ? 5 : 7;
      for (var si = 0; si < segN; si++) {
        var th0 = -Math.PI / 2 + (Math.PI * si) / segN;
        var th1 = -Math.PI / 2 + (Math.PI * (si + 1)) / segN;
        var s0 = halfSpan * Math.sin(th0), y0 = GATE_ARCH_Y + GATE_ARCH_RISE * Math.cos(th0);
        var s1 = halfSpan * Math.sin(th1), y1 = GATE_ARCH_Y + GATE_ARCH_RISE * Math.cos(th1);
        var ds = s1 - s0, dy = y1 - y0, slen = Math.hypot(ds, dy) + 0.08;
        var sm = (s0 + s1) / 2, ym = (y0 + y1) / 2;
        add('box', zone, 'vGateArch', gx + tx * sm, ym, gz + tz * sm, {
          ry: gry, rz: Math.atan2(dy, ds), sx: slen, sy: 0.27, sz: 0.28,
          color: (si % 2) ? GB.archB : GB.archA
        });
      }
      for (var ci = 0; ci < 2; ci++) {
        var cs = (ci ? 1 : -1) * (halfSpan - 0.12);
        add('box', zone, 'vGateArchCorbel', gx + tx * cs, GATE_ARCH_Y - 0.08, gz + tz * cs, {
          ry: gry, rz: (ci ? -1 : 1) * 0.40, sx: 0.60, sy: 0.2, sz: 0.34, color: GB.timber
        });
      }
      add('ico', zone, 'vGateKeystone', gx, GATE_ARCH_Y + GATE_ARCH_RISE + 0.08, gz, { ry: gry, sx: 0.26, sy: 0.30, sz: 0.24, color: GB.gold });
      /* ⒝ 아치 좌우 따뜻한 매다는 등불 2 — 아치 안쪽(t=±1.40m)에서 수직 봉으로 내건다 */
      var ls = 1.40, lth = Math.asin(ls / halfSpan), ly = GATE_ARCH_Y + GATE_ARCH_RISE * Math.cos(lth);
      for (var li2 = 0; li2 < 2; li2++) {
        var lsd = li2 ? ls : -ls;
        add('box', zone, 'vGateLanternRod', gx + tx * lsd, ly - 0.18, gz + tz * lsd, { ry: gry, sx: 0.055, sy: 0.36, sz: 0.055, color: GB.rod });
        add('lamp', zone, 'vGateArchLantern', gx + tx * lsd, ly - 0.56, gz + tz * lsd, { ry: gry, sx: 0.24, sy: 0.30, sz: 0.24, color: GB.lantern });
      }
    }
    /* ⒞ 문턱 양옆 따뜻한 화로 등불 2 (개구부 안쪽 가장자리, 안전 마을 쪽) */
    for (var bi2 = 0; bi2 < 2; bi2++) {
      var bang = (g + (bi2 ? 1 : -1) * 2.45) * D2R, brr = OUTER_FENCE_R - 0.38;
      var bxp = Math.cos(bang) * brr, bzp = Math.sin(bang) * brr;
      if (outerBlocked(bxp, bzp, 0.24)) continue;
      add('cyl', zone, 'vGateBrazierPost', bxp, 0.47, bzp, { sx: 0.15, sy: 0.94, sz: 0.15, color: GB.brazier });
      add('lamp', zone, 'vGateBrazierFlame', bxp, 1.02, bzp, { sx: 0.22, sy: 0.28, sz: 0.22, color: GB.lantern });
      reserve(bxp, bzp, 0.24, zone, 'vGateBrazier');
    }
    /* ⒟ 문턱 밝은 돌길(안쪽 46.1~46.7m) — 대문 폭을 가로지르는 밝은 웜스톤 2줄 */
    var thrRows = low ? [[46.10, [-1.5, 1.5]], [46.72, [-1.5, 1.5]]] : [[46.10, [-2.2, -1.1, 0, 1.1, 2.2]], [46.72, [-2.2, -1.1, 0, 1.1, 2.2]]];
    for (var tri = 0; tri < thrRows.length; tri++) {
      for (var tci = 0; tci < thrRows[tri][1].length; tci++) {
        var ta2 = (g + thrRows[tri][1][tci]) * D2R, trr = thrRows[tri][0];
        var qxp = Math.cos(ta2) * trr, qzp = Math.sin(ta2) * trr;
        if (outerBlocked(qxp, qzp, 0.34)) continue;
        /* v171(44579): 문턱 돌 2줄(46.10·46.72)이 같은 상면 y=0.09 에서 안쪽 0.4m 가량 겹쳐 z-fighting → 대문을 지날 때마다 밝은 돌이 번쩍였다.
           로컬 X 를 정확히 방사 방향으로 맞추고(ry -ta2) 방사 반지름을 0.28m 로 줄여 두 줄 사이 0.06m 틈을 만든다(겹침 0 · 상면 0.09) */
        add('cyl', zone, 'vGateThreshold', qxp, 0.045, qzp, { ry: -ta2, sx: 0.56, sy: 0.09, sz: 0.74, color: GB.paver[(gi + tri + tci) % GB.paver.length] });
        reserve(qxp, qzp, 0.3, zone, 'vGateThreshold');
      }
    }
    /* ⒠ 진한 숲 흙·풀 경계 띠(바깥쪽 47.7~48.6m) — 어두운 흙 판 2줄 + 짙은 숲 풀포기 */
    var outCols = low ? [-1.4, 1.4] : [-2.2, -0.75, 0.75, 2.2];
    var outRows = [47.70, 48.26];
    for (var ori = 0; ori < outRows.length; ori++) {
      for (var oci = 0; oci < outCols.length; oci++) {
        var oa = (g + outCols[oci]) * D2R, orr = outRows[ori];
        var oxp = Math.cos(oa) * orr, ozp = Math.sin(oa) * orr;
        if (oxp * oxp + ozp * ozp > 48.95 * 48.95 || outerBlocked(oxp, ozp, 0.3)) continue;
        /* v171(44579): 숲 경계 띠 2줄(47.70·48.26)도 같은 상면 0.0445 에서 0.3m 겹침 + 잔디와 Δ0.0445 로 겹쳐 깜빡 — 방사 방향 정렬(ry -oa) · sx 0.48 로 겹침 0 · 상면 0.06(≥0.05) */
        add('cyl', zone, 'vGateForestBand', oxp, 0.03, ozp, { ry: -oa, sx: 0.48, sy: 0.06, sz: 0.72, color: GB.soil[(gi + ori + oci) % GB.soil.length] });
        reserve(oxp, ozp, 0.26, zone, 'vGateForestBand');
      }
    }
    var tuftCols = low ? [-1.5, 1.5] : [-1.9, -0.65, 0.65, 1.9];
    var tuftRows = low ? [48.42] : [48.14, 48.52];
    for (var ti = 0; ti < tuftRows.length; ti++) {
      for (var ui = 0; ui < tuftCols.length; ui++) {
        var ua = (g + tuftCols[ui]) * D2R, urr = tuftRows[ti];
        var uxp = Math.cos(ua) * urr, uzp = Math.sin(ua) * urr;
        if (uxp * uxp + uzp * uzp > 48.95 * 48.95 || outerBlocked(uxp, uzp, 0.26)) continue;
        add('cone4', zone, 'vGateForestTuft', uxp, 0.20, uzp, { ry: ua + ti * 0.6, sx: 0.30, sy: 0.50 + ((gi + ui) % 3) * 0.08, sz: 0.30, color: GB.tuft[(gi + ti + ui) % GB.tuft.length] });
      }
    }
  }
  /* ③ 광장 연결 보도블록 — 광장 테두리(22m) → 마이홈 8채 출입구 · 대문 6곳 */
  var spokeStep = low ? 2.6 : 1.5;
  function paverLine(angDeg, rEnd, rad, kind) {
    var aa = angDeg * D2R, ux = Math.cos(aa), uz = Math.sin(aa), made = 0;
    for (var rr = 22; rr <= rEnd; rr += spokeStep) {
      var x1 = ux * rr, z1 = uz * rr;
      var ox = 0, oz = 0, okp = false;
      var offs = [[0, 0], [1.15, 0.7], [-1.15, 0.7], [0.9, -0.75], [-0.9, -0.75]];
      for (var oi = 0; oi < offs.length; oi++) {
        var tx = -uz * offs[oi][0] + ux * offs[oi][1], tz = ux * offs[oi][0] + uz * offs[oi][1];
        var qx = x1 + tx, qz = z1 + tz;
        if (freeSpot(qx, qz, rad, false)) { ox = qx; oz = qz; okp = true; break; }
      }
      if (!okp) continue;
      var ss = 0.88 + (made % 3) * 0.1;
      add('cyl', zone, kind, ox, 0.035, oz, { ry: aa + made * 0.6, sx: ss, sy: 0.07, sz: ss * 0.84, color: [0xCFC6B2, 0xBDB49E, 0xDCD4C0][made % 3] });
      reserve(ox, oz, rad * 0.8, zone, kind);
      made++;
    }
    return made;
  }
  for (i = 0; i < plots.length; i++) {
    var pl = plots[i];
    var gr = Math.hypot(pl.gate.x, pl.gate.z) - 0.8;
    if (gr > 23) paverLine(Math.atan2(pl.gate.z, pl.gate.x) * 180 / Math.PI, gr, 0.5, 'vPaver');
  }
  for (i = 0; i < OUTER_GATE_DEG.length; i++) paverLine(OUTER_GATE_DEG[i], OUTER_FENCE_R - 1.4, 0.55, 'vGatePaver');
}

/* v170(#44506): 외곽 꽃밭(14)·아치 가로등(8)을 가장자리 나무보다 먼저 배치 — 나무가 꽃밭 자리를 빼앗지 않게 분리 */
function genOuterBedsAndLamps(low) {
  var zone = 'border';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* ④ 외곽 꽃밭 — 울타리 안쪽 고리(43.4~45.1m) */
  var bedTarget = low ? 7 : 14, beds = 0;
  for (var bi = 0; bi < 48 && beds < bedTarget; bi++) {
    var bdeg = (bi * 7.5 + 5.2) % 360;
    if (nearOuterGate(bdeg) >= 0) continue;
    var brad = 43.4 + (bi % 3) * 0.85;
    var ba = bdeg * D2R;
    var bxp = Math.cos(ba) * brad, bzp = Math.sin(ba) * brad;
    if (outerBlocked(bxp, bzp, 1.2)) continue;
    if (!freeSpot(bxp, bzp, 1.2, false)) {
      var found = false;
      for (var t2 = 0; t2 < 4 && !found; t2++) {
        var ta = ba + (t2 % 2 ? 1 : -1) * (t2 + 1) * 0.03;
        var tr = brad + (t2 >= 2 ? (t2 === 2 ? 0.7 : -0.7) : 0);
        var tx2 = Math.cos(ta) * tr, tz2 = Math.sin(ta) * tr;
        if (!outerBlocked(tx2, tz2, 1.2) && freeSpot(tx2, tz2, 1.2, false)) { bxp = tx2; bzp = tz2; ba = ta; found = true; }
      }
      if (!found) continue;
    }
    var bry = -(ba + Math.PI / 2);
    add('box', zone, 'vFlowerBed', bxp, 0.09, bzp, { ry: bry, sx: 1.9, sy: 0.18, sz: 0.8, color: 0x6E4B2E });
    for (var lf = 0; lf < 2; lf++) {
      var lo = rotXZ(lf ? 0.5 : -0.5, 0, bry);
      add('ico', zone, 'vBedLeaf', bxp + lo[0], 0.3, bzp + lo[1], { sx: 0.33, sy: 0.24, sz: 0.3, color: [0x4C9440, 0x5FA84A][lf] });
    }
    for (var bf = 0; bf < 6; bf++) {
      var lbx = (bf % 3 - 1) * 0.55 + (beds % 2 ? 0.05 : -0.05), lbz = (bf < 3 ? -0.18 : 0.18);
      var lo2 = rotXZ(lbx, lbz, bry);
      add('ico', zone, 'vBlossom', bxp + lo2[0], 0.42, bzp + lo2[1], { sx: 0.1, sy: 0.095, sz: 0.1, color: BLOSSOM_COLS[(beds * 2 + bf) % BLOSSOM_COLS.length] });
    }
    reserve(bxp, bzp, 1.2, zone, 'vFlowerBed');
    beds++;
  }
  /* ⑤ 외곽 아치 가로등 — 반경 40.6m 고리 */
  var lampTarget = cap(8), lamps = 0;
  for (var li = 0; li < 36 && lamps < lampTarget; li++) {
    var ldeg = (li * 10 + 3.5) % 360;
    if (nearOuterGate(ldeg) >= 0) continue;
    var la = ldeg * D2R, lr = 40.6;
    var lxp = Math.cos(la) * lr, lzp = Math.sin(la) * lr;
    if (!freeSpot(lxp, lzp, 0.55, false)) continue;
    add('cyl', zone, 'vLampPole', lxp, 1.3, lzp, { sx: 0.1, sy: 2.6, sz: 0.1, color: 0x4A5260 });
    add('torus', zone, 'vLampArch', lxp, 2.6, lzp, { ry: -(la + Math.PI / 2), color: 0x4A5260 });
    var lpo = rotXZ(-0.42, 0, -(la + Math.PI / 2));
    add('lamp', zone, 'vLampLantern', lxp + lpo[0], 2.44, lzp + lpo[1], { sx: 0.15, sy: 0.19, sz: 0.15, color: 0xFFF0C4 });
    reserve(lxp, lzp, 0.55, zone, 'vOuterLamp');
    lamps++;
  }
}

/* ================================================================ 7) InstancedMesh 배치 정의 (공유 단위 지오메트리 10종) */
var BATCH_ORDER = ['box', 'cyl', 'cone4', 'pine', 'ico', 'octa', 'lamp', 'dodeca', 'pot', 'torus'];
var BATCH_DEFS = {
  box:    { shadow: true,  receive: true,  color: 0xffffff },
  cyl:    { shadow: true,  receive: true,  color: 0xffffff },
  cone4:  { shadow: true,  receive: true,  color: 0xffffff },
  pine:   { shadow: true,  receive: true,  color: 0xffffff },
  ico:    { shadow: true,  receive: true,  color: 0xffffff },
  octa:   { shadow: false, receive: false, color: 0xffffff },
  lamp:   { shadow: false, receive: false, color: 0xfff0c4, emissive: 0xffcf7a, emissiveIntensity: 0.55 },
  dodeca: { shadow: true,  receive: true,  color: 0xffffff },
  pot:    { shadow: true,  receive: true,  color: 0xffffff },
  torus:  { shadow: true,  receive: true,  color: 0xffffff }
};
function makeGeometry(T, name) {
  switch (name) {
    case 'box': return new T.BoxGeometry(1, 1, 1);
    case 'cyl': return new T.CylinderGeometry(0.5, 0.5, 1, 8);
    case 'cone4': return new T.ConeGeometry(1, 1, 4);
    case 'pine': { var g = new T.ConeGeometry(1, 2.6, 6); g.translate(0, 1.3, 0); return g; }
    case 'ico': return new T.IcosahedronGeometry(1, 0);
    case 'octa': return new T.OctahedronGeometry(1, 0);
    case 'lamp': return new T.OctahedronGeometry(1, 0);
    case 'dodeca': return new T.DodecahedronGeometry(1, 0);
    case 'pot': return new T.CylinderGeometry(0.34, 0.26, 0.42, 8);
    case 'torus': return new T.TorusGeometry(0.42, 0.05, 6, 10, Math.PI);
  }
  return null;
}

/* ================================================================ 8) build / dispose / update / autoAttach */
function generate(low) {
  obstacles = collectObstacles();
  placed = [];
  state.fenceArcs = [];
  batchItems = { box: [], cyl: [], cone4: [], pine: [], ico: [], octa: [], lamp: [], dodeca: [], pot: [], torus: [] };
  zoneCounts = { pond: 0, flower: 0, hill: 0, border: 0 };
  campfirePos = null;
  R = makeRng(SEED);
  var i, resolved = [];
  for (i = 0; i < plots.length; i++) {
    resolvePlot(plots[i], resolved);
    resolved.push(plots[i]);
  }
  for (i = 0; i < plots.length; i++) buildPlot(plots[i], low);
  genPond(low);
  genFlowerLane(low);
  genOuterBedsAndLamps(low);  /* v170(#44506): 꽃밭·가로등 먼저 → 가장자리 나무가 꽃밭 자리를 비켜 배치된다 */
  genBorder(low);
  genVillageOuter(low);        /* v161: 초대형 마을 외곽 울타리·대문·보도블록·꽃밭·가로등 (기존 배치 뒤에 붙여 결정성 유지) */
  state.obstacleCount = obstacles.length;
  state.zoneCounts = zoneCounts;
  state.batchItems = batchItems;
  state.footprints = placed;
}

/* ================================================================ 6c) v162 마을↔숲 경계 양면 표지판 — "마을" | "사냥터" (캔버스 아틀라스 1텍스처 · 1메쉬 · 12쿼드)
   바깥(사냥터)에서 대문으로 들어올 때 보는 면 = "마을"(왼쪽 칸 u 0~0.5) · 마을 안에서 대문을 나설 때 보는 면 = "사냥터"(오른쪽 칸 u 0.5~1). */
function gateSignQuad(pos, nor, uv, idx, cx, cy, cz, rtx, rtz, nx, nz, hw, hh, u0, u1) {
  var b = pos.length / 3;
  pos.push(cx - rtx * hw, cy - hh, cz - rtz * hw, cx + rtx * hw, cy - hh, cz + rtz * hw, cx + rtx * hw, cy + hh, cz + rtz * hw, cx - rtx * hw, cy + hh, cz - rtz * hw);
  for (var i = 0; i < 4; i++) nor.push(nx, 0, nz);
  uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
  idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
}
function buildGateSignMesh(T, texList) {
  var doc = root.document, tex = null;
  if (doc && typeof doc.createElement === 'function' && T.CanvasTexture) {
    try {
      var cv = doc.createElement('canvas'); cv.width = 512; cv.height = 256;
      var ctx = cv.getContext && cv.getContext('2d');
      if (ctx) {
        /* 왼쪽 칸 = 마을 (웜크림 바탕 · 딥틸 글씨 · 금빛 지붕 표식) */
        ctx.fillStyle = '#FFF6E3'; ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#0E4B52'; ctx.fillRect(0, 0, 256, 18); ctx.fillRect(0, 238, 256, 18); ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
        ctx.fillStyle = '#FFD45E'; ctx.beginPath(); ctx.moveTo(128, 30); ctx.lineTo(162, 66); ctx.lineTo(94, 66); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0E4B52'; ctx.font = "900 104px 'Jalnan','Jua','Noto Sans KR',sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('마을', 128, 148);
        /* 오른쪽 칸 = 사냥터 (짙은 숲 바탕 · 금빛 글씨 · 잎 표식) */
        ctx.fillStyle = '#23482E'; ctx.fillRect(256, 0, 256, 256);
        ctx.fillStyle = '#FFD45E'; ctx.fillRect(256, 0, 256, 18); ctx.fillRect(256, 238, 256, 18); ctx.fillRect(256, 0, 14, 256); ctx.fillRect(498, 0, 14, 256);
        ctx.fillStyle = '#8CE690'; ctx.beginPath(); ctx.moveTo(384, 28); ctx.lineTo(408, 62); ctx.lineTo(384, 52); ctx.lineTo(360, 62); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFE7A3'; ctx.font = "900 92px 'Jalnan','Jua','Noto Sans KR',sans-serif";
        ctx.fillText('사냥터', 384, 148);
        tex = new T.CanvasTexture(cv);
        texList.push(tex);
      }
    } catch (e) { tex = null; }
  }
  var mat = new T.MeshLambertMaterial(tex ? { map: tex, side: T.DoubleSide } : { color: 0xFFF6E3, side: T.DoubleSide });
  var pos = [], nor = [], uv = [], idx = [];
  var yc = 2.30, hw = 0.79, hh = 0.19;
  for (var gi = 0; gi < OUTER_GATE_DEG.length; gi++) {
    var ga = OUTER_GATE_DEG[gi] * D2R;
    var rx = Math.cos(ga), rz = Math.sin(ga), tx = -Math.sin(ga), tz = Math.cos(ga);
    /* 바깥면(법선 +radial · 현판 바깥쪽 0.078m) — 사냥터에서 보면 "마을" (u 0~0.5) */
    gateSignQuad(pos, nor, uv, idx, rx * (OUTER_FENCE_R + 0.078), yc, rz * (OUTER_FENCE_R + 0.078), -tx, -tz, rx, rz, hw, hh, 0, 0.5);
    /* 안쪽면(법선 -radial · 현판 안쪽 0.078m) — 마을에서 보면 "사냥터" (u 0.5~1) */
    gateSignQuad(pos, nor, uv, idx, rx * (OUTER_FENCE_R - 0.078), yc, rz * (OUTER_FENCE_R - 0.078), tx, tz, -rx, -rz, hw, hh, 0.5, 1);
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  var mesh = new T.Mesh(geo, mat);
  mesh.name = NAME + '_gateSigns';
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.v162 = { kind: 'villageBoundarySign', gates: OUTER_GATE_DEG.length, faces: OUTER_GATE_DEG.length * 2, front: '마을', back: '사냥터' };
  return mesh;
}

/* v170(#44508): 충돌 원호를 필드(petland-world.js · Fd.fenceArcs)에 등록/해제 — world.canWalk · pushOutSolid 가 읽는다 */
function clearFenceCollision() {
  try {
    var f = D.W && D.W.field; if (!f || !Array.isArray(f.fenceArcs)) return 0;
    for (var i = f.fenceArcs.length - 1; i >= 0; i--) { var a = f.fenceArcs[i]; if (a && String(a.tag || '').indexOf('v170') === 0) f.fenceArcs.splice(i, 1); }
  } catch (e) {}
  return 0;
}
function registerFenceCollision() {
  clearFenceCollision();
  try {
    var f = D.W && D.W.field; if (!f) return 0;
    if (!Array.isArray(f.fenceArcs)) f.fenceArcs = [];
    var arcs = state.fenceArcs || [];
    for (var i = 0; i < arcs.length; i++) f.fenceArcs.push(arcs[i]);
    return arcs.length;
  } catch (e) { return 0; }
}
function fenceCollisionList() {
  var out = [];
  for (var i = 0; i < state.fenceArcs.length; i++) {
    var a = state.fenceArcs[i];
    out.push({ kind: a.kind, x: a.x, z: a.z, r: a.r, half: a.half, spans: a.spans.map(function (s) { return [s[0], s[1]]; }) });
  }
  return out;
}

function build(scene) {
  var T = root.THREE;
  if (!T || !scene || typeof scene.add !== 'function') return null;
  if (state.built && state.group && state.group.parent === scene) return state.group;
  if (state.group) dispose();
  var low = isLowSpec();
  state.low = low;
  generate(low);
  var group = new T.Group();
  group.name = NAME;
  var texList = [];
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
  var summary = [], total = 0, bi, name, items, i;
  for (bi = 0; bi < BATCH_ORDER.length; bi++) {
    name = BATCH_ORDER[bi];
    items = batchItems[name];
    if (!items || !items.length) continue;
    var def = BATCH_DEFS[name];
    var geo = makeGeometry(T, name);
    var matOpt = { color: linHex(T, def.color == null ? 0xffffff : def.color), flatShading: true };
    if (def.emissive != null) { matOpt.emissive = linHex(T, def.emissive); matOpt.emissiveIntensity = def.emissiveIntensity || 0.5; }
    var mat = new T.MeshLambertMaterial(matOpt);
    var im = new T.InstancedMesh(geo, mat, items.length);
    im.name = NAME + '_' + name;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      _e.set(it.rx, it.ry, it.rz, 'YXZ');
      _q.setFromEuler(_e);
      _p.set(it.x, it.y, it.z);
      _s.set(it.sx, it.sy, it.sz);
      _m.compose(_p, _q, _s);
      im.setMatrixAt(i, _m);
      _c.setHex(it.color); srgbLinear(_c);
      im.setColorAt(i, _c);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    if (def.shadow && !low) im.castShadow = true;
    im.receiveShadow = !!def.receive;
    im.userData.v152 = { batch: name, count: items.length, zone: items[0].zone };
    group.add(im);
    summary.push({ name: name, count: items.length, castShadow: !!im.castShadow });
    total += items.length;
    if (name === 'octa') state.emblemMesh = im;
  }
  /* 문패 간판 8개 (개별 메쉬 — 집마다 텍스트 텍스처) */
  var boardGeo = new T.BoxGeometry(1.18, 0.44, 0.09);
  var sideMat = new T.MeshLambertMaterial({ color: linHex(T, 0x8C5F34), flatShading: true });
  state.boards = [];
  for (i = 0; i < plots.length; i++) {
    var pl = plots[i]; if (!pl._boardPos) continue;
    var board = makeNameplateBoard(T, pl, boardGeo, sideMat, texList);
    if (!board) continue;
    board.name = NAME + '_nameplate_' + pl.id;
    board.position.set(pl._boardPos.x, pl._boardPos.y, pl._boardPos.z);
    board.rotation.y = pl._boardPos.ry;
    board.castShadow = false; board.receiveShadow = false;
    group.add(board);
    pl._board = board; state.boards.push(board);
  }
  /* v162 마을|사냥터 양면 표지판 1메쉬 (대문 6곳 현판 앞뒤 12쿼드 · 드로우콜 +1) */
  state.gateSign = buildGateSignMesh(T, texList);
  if (state.gateSign) group.add(state.gateSign);
  /* 캠프파이어 불꽃 3개 (애니메이션 개별 메쉬 · 불꽃 스프라이트 0) */
  state.flameMeshes = [];
  if (campfirePos) {
    var flameSpecs = [[0, 0.34, 0, 0.2, 0.52, 0xff7a2e], [0.12, 0.3, 0.08, 0.15, 0.4, 0xffb43c], [-0.1, 0.3, -0.07, 0.14, 0.38, 0xffe07a]];
    for (i = 0; i < flameSpecs.length; i++) {
      var fs = flameSpecs[i];
      var fgeo = new T.ConeGeometry(fs[3], fs[4], 5);
      var fmat = new T.MeshLambertMaterial({ color: linHex(T, fs[5]), emissive: linHex(T, fs[5]), emissiveIntensity: 0.9, flatShading: true });
      var fm = new T.Mesh(fgeo, fmat);
      fm.name = NAME + '_flame_' + i;
      fm.position.set(campfirePos.x + fs[0], fs[1] + 0.12, campfirePos.z + fs[2]);
      fm.userData.v152 = { bx: 1, by: 1, bz: 1 };
      group.add(fm);
      state.flameMeshes.push(fm);
    }
  }
  scene.add(group);
  state.group = group; state.scene = scene;
  state.built = true; state.batchSummary = summary; state.totalInstances = total;
  registerFenceCollision();               /* v170(#44508): 울타리 충돌 원호 → 필드 등록 */
  /* 문패 데이터 슬롯 → 간판/보석 반영 (최신 게임 프로필·접속자 반영) */
  try { assignResidents(state.lastPeers); } catch (e) {}
  return group;
}
function makeNameplateBoard(T, plot, boardGeo, sideMat, texList) {
  var mats = sideMat;
  var doc = root.document;
  if (doc && typeof doc.createElement === 'function' && T.CanvasTexture) {
    try {
      var cv = doc.createElement('canvas');
      cv.width = 256; cv.height = 96;
      var ctx = cv.getContext && cv.getContext('2d');
      if (ctx) {
        var tex = new T.CanvasTexture(cv);
        try { if (T.sRGBEncoding != null) tex.encoding = T.sRGBEncoding; } catch (e0) {}
        var face = new T.MeshLambertMaterial({ map: tex });
        mats = [sideMat, sideMat, sideMat, sideMat, face, face];
        plot._canvas = cv; plot._ctx = ctx; plot._tex = tex; plot._faceMat = face;
        texList.push(tex);
        drawNameplate(plot);
      }
    } catch (e) { mats = sideMat; }
  }
  var mesh = new T.Mesh(boardGeo, mats);
  mesh.userData.line1 = plot.nameplate.text; mesh.userData.line2 = plot.nameplate.sub;
  mesh.userData.kind = plot.nameplate.kind; mesh.userData.occupied = !!plot.nameplate.occupied;
  mesh.userData.plotIndex = plot.index;
  return mesh;
}
function dispose() {
  var g = state.group;
  if (g) {
    if (g.parent && typeof g.parent.remove === 'function') g.parent.remove(g);
    var geos = [], mats = [];
    g.traverse(function (o) {
      if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry);
      var m = o.material;
      if (m) {
        var arr = Object.prototype.toString.call(m) === '[object Array]' ? m : [m];
        for (var k = 0; k < arr.length; k++) if (arr[k] && mats.indexOf(arr[k]) < 0) mats.push(arr[k]);
      }
    });
    for (var i = 0; i < geos.length; i++) { try { if (geos[i].dispose) geos[i].dispose(); } catch (e) {} }
    for (var j = 0; j < mats.length; j++) {
      var mm = mats[j];
      try { if (mm.map && mm.map.dispose) mm.map.dispose(); } catch (e) {}
      try { if (mm.dispose) mm.dispose(); } catch (e) {}
    }
  }
  for (var p = 0; p < plots.length; p++) {
    var pl = plots[p];
    pl._board = null; pl._boardPos = null; pl._emblemIdx = null;
    pl._canvas = null; pl._ctx = null; pl._tex = null; pl._faceMat = null;
  }
  clearFenceCollision();                  /* v170(#44508): 재구축 시 이전 충돌 원호 제거(중복 0) */
  state.group = null; state.scene = null; state.built = false;
  state.flameMeshes = []; state.boards = []; state.emblemMesh = null; state.gateSign = null;
  state.batchSummary = []; state.totalInstances = 0;
  return true;
}
function update(dt) {
  var fl = state.flameMeshes;
  if (!fl || !fl.length) return;
  var d = +dt; if (!isFinite(d) || d <= 0) return;
  if (d > 0.05) d = 0.05;
  var doc = root.document; if (doc && doc.hidden) return;
  state.animT += d;
  var t = state.animT;
  for (var i = 0; i < fl.length; i++) {
    var f = fl[i];
    var k = 1 + Math.sin(t * (7.4 + i * 1.9) + i * 2.1) * 0.17;
    var w = 1 + Math.sin(t * 5.3 + i * 1.3) * 0.08;
    f.scale.set(w, k, w);
    f.rotation.y = t * (1.1 + i * 0.35);
  }
}
function autoAttach() {
  try {
    var T = root.THREE; if (!T) return false;
    var W = D.W, f = W && W.field;
    if (!f || !f.scene) return false;
    if (state.built && state.group && state.group.parent === f.scene) return true;
    build(f.scene);
    return !!(state.group && state.group.parent === f.scene);
  } catch (e) { return false; }
}
var _veHooked = { build: false, update: false };   /* v171(44593): 재시도 루프에서 이중 래핑 0 (다른 모듈이 위에 래퍼를 얹어도 1회만) */
function wrapBuildFieldScene() {
  if (_veHooked.build) return true;
  _veHooked.build = true;
  var W = D.W; if (!W || typeof W.buildFieldScene !== 'function') return false;
  if (W.buildFieldScene.__v152ve) return true;
  var orig = W.buildFieldScene;
  var wrapped = function () { var r = orig.apply(this, arguments); try { autoAttach(); } catch (e) {} return r; };
  wrapped.__v152ve = true; wrapped.__v152veOrig = orig;
  W.buildFieldScene = wrapped;
  return true;
}
function wrapUpdateField() {
  if (_veHooked.update) return true;
  _veHooked.update = true;
  var W = D.W; if (!W || typeof W.updateField !== 'function') return false;
  if (W.updateField.__v152ve) return true;
  var orig = W.updateField;
  var wrapped = function (dt, input) { var r = orig.apply(this, arguments); try { update(dt); } catch (e) {} return r; };
  wrapped.__v152ve = true; wrapped.__v152veOrig = orig;
  W.updateField = wrapped;
  return true;
}

/* ================================================================ 9) stats · collisionReport */
function stats() {
  var out = {
    version: VERSION, name: NAME, built: !!state.built, low: !!state.low,
    plots: plots.length, houses: state.built ? plots.length : 0,
    instancedMeshes: state.batchSummary.length, batches: state.batchSummary.slice(),
    instances: 0, individualMeshes: 0, meshes: 0,
    sprites: 0, rings: 0, planes: 0,
    zones: {}, zoneList: ZONES.map(function (z) { return { id: z.id, ko: z.ko, theme: z.theme }; }),
    obstacles: state.obstacleCount || 0, anchors: ANCHORS.length, camps: CAMP_DEFS.length,
    footprints: placed.length, residents: {}, seed: SEED, band: { min: BAND_MIN, max: BAND_MAX },
    radius: null, lowCaps: { scatter: state.low ? 0.5 : 1, houses: 1 },
    tone: { srgbLinear: true, base: 'petland-world' }   /* v162: 색·발광·문패 텍스처 전부 sRGB→linear 정합 */
  };
  var zc = state.zoneCounts || {};
  for (var k in zc) out.zones[k] = zc[k];
  if (state.group) {
    var inst = 0, indiv = 0, all = 0, sp = 0, rg = 0, pl = 0;
    state.group.traverse(function (o) {
      if (o.isInstancedMesh) { inst += o.count; all++; }
      else if (o.isMesh) { indiv += 1; all++; }
      if (o.isSprite) sp++;
      if (o.isPoints) sp++;
      if (o.geometry && o.geometry.type) {
        var t = o.geometry.type;
        if (t === 'RingGeometry') rg++;
        if (t === 'PlaneGeometry' || t === 'CircleGeometry' || t === 'ShapeGeometry') pl++;
      }
    });
    out.instances = inst; out.individualMeshes = indiv; out.meshes = all;
    out.sprites = sp; out.rings = rg; out.planes = pl;
  }
  if (placed.length) {
    var mn = 1e9, mx = -1e9;
    for (var i = 0; i < placed.length; i++) {
      var r = Math.hypot(placed[i].x, placed[i].z);
      if (r < mn) mn = r; if (r > mx) mx = r;
    }
    out.radius = { min: +mn.toFixed(2), max: +mx.toFixed(2) };
  }
  var cnt = { me: 0, peer: 0, villager: 0, empty: 0 };
  for (var p = 0; p < plots.length; p++) { var kd = plots[p].resident ? plots[p].resident.kind : 'empty'; if (cnt[kd] == null) cnt[kd] = 0; cnt[kd]++; }
  out.residents = cnt;
  out.nudgedPlots = plots.filter(function (q) { return q.nudged; }).length;
  return out;
}
function collisionReport() {
  var hits = [], list = placed, i, j;
  var camps = CAMP_DEFS;
  try { if (D.W && D.W.wildV93 && D.W.wildV93.camps && D.W.wildV93.camps.length) camps = D.W.wildV93.camps; } catch (e) {}
  for (i = 0; i < list.length; i++) {
    var f = list[i];
    for (j = 0; j < ANCHORS.length; j++) {
      var a = ANCHORS[j]; var over = (a.r + f.r) - Math.hypot(f.x - a.x, f.z - a.z);
      if (over > 1e-6) hits.push({ zone: f.zone, kind: f.kind, x: f.x, z: f.z, r: f.r, target: 'anchor:' + a.id, overlap: +over.toFixed(2) });
    }
    for (j = 0; j < camps.length; j++) {
      var c = camps[j]; var cr = c.boss ? 6.0 : 5.0; var over2 = (cr + f.r) - Math.hypot(f.x - c.x, f.z - c.z);
      if (over2 > 1e-6) hits.push({ zone: f.zone, kind: f.kind, x: f.x, z: f.z, r: f.r, target: 'camp:' + j, overlap: +over2.toFixed(2) });
    }
  }
  return { anchors: ANCHORS.length, camps: camps.length, checked: list.length, hits: hits };
}

/* ================================================================ 10) 부팅 · 공개 API */
var booted = false;
function boot() {
  if (booted) return false;
  booted = true;
  try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
  if (typeof root.setTimeout === 'function') {
    var tries = 0;
    var step = function () {
      try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
      if (autoAttach()) return;
      if (++tries < 40) root.setTimeout(step, 700);
    };
    root.setTimeout(step, 500);
  }
  return true;
}

resetPlots();
try { assignResidents(); } catch (e) {}

var API = {
  version: VERSION, name: NAME, SEED: SEED,
  BAND: { min: BAND_MIN, max: BAND_MAX },
  zones: ZONES,
  anchorList: ANCHORS,
  campList: CAMP_DEFS,
  wildSpots: WILD_SPOTS,
  roads: ROADS,
  plotDefs: PLOT_DEFS,
  villagers: VILLAGERS,
  plots: plots,
  isInSafeZone: isInSafeZoneCoord,
  safeZone: { radius: SAFE_VILLAGE_R, pond: SAFE_POND },
  outerFence: { radius: OUTER_FENCE_R, gates: OUTER_GATE_DEG, gateHalf: OUTER_GATE_HALF },
  fenceCollision: fenceCollisionList,
  fenceHalf: FENCE_HALF,
  entranceClear: ENTRANCE_CLEAR,
  gateBoundary: { archY: GATE_ARCH_Y, archRise: GATE_ARCH_RISE, lanterns: 'vGateArchLantern', brazier: 'vGateBrazierFlame', signFront: '마을', signBack: '사냥터', threshold: [46.10, 46.72], forestBand: [47.70, 48.52] },
  build: build,
  autoAttach: autoAttach,
  dispose: dispose,
  update: update,
  stats: stats,
  assignResidents: assignResidents,
  nearestPlot: nearestPlot,
  collisionReport: collisionReport,
  nameplateText: nameplateText,
  residentList: residentList,
  isLowSpec: isLowSpec,
  boot: boot,
  _state: state
};
root.VillageExpand = API;
D.VillageExpand = API;
D.V152VillageExpand = API;

/* ---- 자동 부팅 (브라우저에서만 · Node/VM 단위 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else { boot(); }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [4/10] petland-v152-myhome-visit.js ─── */
/* 🏠 큐브 펫 랜드 v152 병렬 9 — 마이홈 놀러 가기 · 하트 · 간식 선물 · 방명록 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 무엇을 — 「마이홈 8채」 집 문 앞에 다가가면 웜크림/딥틸 컨텍스트 버튼이 뜨고, 누르면 방문 미니 모달이 열린다.
        · 내 집   : 집 이름 · 한 줄 인사말 편집 / 문패 보석 · 지붕 색 선택 / 오늘 방문 기록
        · 친구·주민 집 : 하트(좋아요 +1 · 하루 1회/집) / 간식 선물(서로 코인 · 우정 보너스) / 한 줄 방명록
        · 빈 집   : 안내만 표시 (하트 · 선물 · 방명록 잠금)
   ■ 연동
        · window.VillageExpand.nearestPlot(x, z, r=3.4) — 있으면 그대로 사용(집 좌표·주민은 VillageExpand 이 정답).
          없거나 예외가 나면 모듈 내장 8채 좌표(PLOT_DEFS · VillageExpand 과 동일 값)로 안전 폴백한다.
        · window.SfxJuice — uiClick · cafeBell · upgrade (없으면 무해 no-op · try/catch).
        · 세이브: SAVE_KEY/SAVE_VERSION 불변 — D.game.myhome 하위 키에 저장(구 세이브 자동 호환).
          D.defaultGame · D.load · D.reset 를 안전 래핑해 myhome 기본값을 보장한다(기존 동작 그대로).
   ■ 60fps — 필드 updateField 를 감싸 0.08초 스로틀 근접 판정 1회(1e-4 ms 수준) · DOM 갱신은 근접 집이 바뀔 때만.
            모달은 게임 공용 .v9-modal(.open) → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵.
   ■ 0px² — 컨텍스트 버튼 우하단 고정(right 8 · bottom clamp(302, 100vh-356, 356)) · #btnContext.show 동시 표시 시
            48px 위로(:has + 실행 가드 placeButton) · #poke --guide-clearance 424/478px.
   ■ 공개 API — window.MyHomeVisit (별칭 CPL.MyHomeVisit · CPL.V152MyHomeVisit)
        open(target) · close() · isOpen() · probe(x, z) · update(dt) · nearestAt(x, z, r)
        getView(target) · plotList() · like(target) · gift(target) · addNote(target, text)
        saveHome(target, { name, greeting }) · setColors(target, { roof, gem }) · recordVisit(target)
        ctxLabelFor(hit) · placeButton() · overlapArea(a, b) · boot() · ensureDom() · installCss()
        stats() · defaultMyHome() · ensureMyHome() · setToday(day) · _state
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 152;
var NAME = 'MyHomeVisit';
var STYLE_ID = 'v152-myhome-visit-css';
var CSS_HREF = 'style-v152-myhome-visit.css?v=174';

var VISIT_RADIUS = 3.4;
var MAX_NAME = 14;
var MAX_GREETING = 40;
var MAX_NOTE = 40;
var MAX_NOTES = 10;
var MAX_LOG = 12;
var LOG_CAP = 24;
var GIFT_COIN = 10;
var GIFT_FRIENDSHIP = 2;
var GIFT_HOUSE_COIN = 10;
var LIKE_DAILY = 1;          /* 하루 1회/집 */
var GIFT_DAILY = 1;          /* 하루 1회/집 */

/* ================================================================ 0) 에셋 (기존 치비 게임 아이콘 · 고객 펫 초상) */
var ICON_HOME  = 'assets/icons/chibi/128/home_plaza.png';
var ICON_HEART = 'assets/icons/chibi/128/heart_hp.png';
var ICON_GIFT  = 'assets/icons/chibi/128/gift_box.png';
var ICON_SNACK = 'assets/icons/chibi/128/snack.png';
var ICON_BOOK  = 'assets/icons/chibi/128/book_dex.png';
var PET_ART = {
  dog: 'dog_happy.webp', cat: 'cat_happy.webp', bunny: 'rabbit_happy.webp', rabbit: 'rabbit_happy.webp',
  chick: 'chick_happy.webp', pig: 'pig_happy.webp', fox: 'fox_happy.webp', penguin: 'penguin_happy.webp'
};

/* ================================================================ 1) 집 터 8채 — VillageExpand.PLOT_DEFS 와 1:1 (폴백용 사본) */
var PLOT_DEFS = [
  { id: 'home-1', ko: '해님 언덕',   x: 41,    z: 10.5,  wall: 0xFFF1D6, roof: 0xD9534F, accent: 0xFFD45E },
  { id: 'home-2', ko: '꽃바람 언덕', x: 15,    z: 26,    wall: 0xFFE4D2, roof: 0x2E9E8F, accent: 0xFF9A5C },
  { id: 'home-3', ko: '노을 언덕',   x: 12.2,  z: 39.4,  wall: 0xE6F0FF, roof: 0x3F6FB5, accent: 0x8FD3FF },
  { id: 'home-4', ko: '달빛 언덕',   x: -5.6,  z: 41,    wall: 0xF0E8FF, roof: 0x6B4FA8, accent: 0xC8A2FF },
  { id: 'home-5', ko: '솔바람 언덕', x: -23,   z: 13,    wall: 0xE8F5E0, roof: 0x3E8E5A, accent: 0x9BE07A },
  { id: 'home-6', ko: '별빛 언덕',   x: -38.7, z: 11.7,  wall: 0xFFF3D8, roof: 0xE08A2E, accent: 0xFFD45E },
  { id: 'home-7', ko: '이끼 언덕',   x: -18,   z: -33,   wall: 0xE9F7F2, roof: 0xB5527A, accent: 0xFF7FA8 },
  { id: 'home-8', ko: '구름 언덕',   x: 26,    z: -5,    wall: 0xE4F4FF, roof: 0x4A9AC7, accent: 0x63C7F5 }
];
var VILLAGERS = [
  { name: '몽글이', pet: 'dog',   ko: '강아지' },
  { name: '달이',   pet: 'cat',   ko: '고양이' },
  { name: '보리',   pet: 'bunny', ko: '토끼' }
];

/* 지붕 · 문패 보석 팔레트 (앞의 8색은 8채 기본 테마색) */
var ROOF_COLORS = ['#D9534F', '#2E9E8F', '#3F6FB5', '#6B4FA8', '#3E8E5A', '#E08A2E', '#B5527A', '#4A9AC7'];
var GEM_COLORS  = ['#FFD45E', '#FF9A5C', '#8FD3FF', '#C8A2FF', '#9BE07A', '#FF7FA8', '#63C7F5', '#FFF1D6'];

var KIND_KO = { me: '내 집', peer: '친구 집', villager: '마을 주민', empty: '빈 집' };

/* 인라인 SVG — 컨텍스트 버튼 쉐브론 / 모달 닫기 ✕ (아이콘 본체는 치비 PNG) */
var CTX_ICON = '<span class="v152mh-ctx-ico" aria-hidden="true"><img src="' + ICON_HOME + '" alt="" draggable="false"></span>';
var CTX_CHEV = '<span class="v152mh-ctx-chev" aria-hidden="true"><svg viewBox="0 0 12 12" focusable="false">' +
  '<path d="M4 2.2L7.8 6 4 9.8" fill="none" stroke="#0D7A70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
var X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
  '<path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8" fill="none" stroke="#0D7A70" stroke-width="3" stroke-linecap="round"/></svg>';

var MODAL_HTML =
  '<div class="v152mh-card" role="dialog" aria-modal="true" aria-labelledby="v152mhTitle">' +
    '<div class="v152mh-head">' +
      '<span class="v152mh-head-ico" aria-hidden="true"><img src="' + ICON_HOME + '" alt="" draggable="false"></span>' +
      '<b class="v152mh-title" id="v152mhTitle">우리 집</b>' +
      '<button type="button" class="v152mh-x" id="v152mhClose" data-v152mh-act="close" aria-label="닫기">' + X_SVG + '</button>' +
    '</div>' +
    '<div class="v152mh-body" id="v152mhBody"></div>' +
  '</div>';

/* ================================================================ 2) 상태 · 순수 헬퍼 */
var state = {
  booted: false, css: false, dom: false,
  ctxBtn: null, modal: null, bodyEl: null, titleEl: null,
  near: null, openId: null, draft: {}, flash: null,
  acc: 0, probes: 0, opens: 0, closes: 0, likes: 0, gifts: 0, notes: 0, saves: 0, colorPicks: 0, visits: 0, nudges: 0,
  dayOverride: null
};

function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function toHex(n) { return '#' + ('000000' + ((n >>> 0) & 0xFFFFFF).toString(16)).slice(-6).toUpperCase(); }
function colorHex(v, def) {
  if (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v)) return v.toUpperCase();
  if (typeof v === 'number' && isFinite(v)) return toHex(v);
  return def;
}
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function cleanText(raw, max) {
  var s = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (max && s.length > max) s = Array.from ? Array.from(s).slice(0, max).join('') : s.slice(0, max);
  return s;
}
function hashStr(s) {
  var h = 5381; s = String(s);
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h >>> 0;
}
function today() {
  if (state.dayOverride) return String(state.dayOverride);
  var d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function nowHM() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
function isLightHex(hex) {
  var s = String(hex || '').replace('#', '');
  if (s.length !== 6) return false;
  var r = parseInt(s.slice(0, 2), 16) / 255, g = parseInt(s.slice(2, 4), 16) / 255, b = parseInt(s.slice(4, 6), 16) / 255;
  function lin(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  var L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.45;
}
function swCheck(hex) {
  return '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.2 8.4l3 3 6.6-7" fill="none" stroke="' +
    (isLightHex(hex) ? '#0D7A70' : '#FFFFFF') + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function cpl() { return root.CPL || D; }
function G() {
  try { var c = root.CPL; var g = c && c.game; return (g && typeof g === 'object') ? g : null; }
  catch (e) { return null; }
}
function petArtUrl(pet) {
  var f = pet ? PET_ART[pet] : null;
  return f ? ('assets/artpack/customers/' + f) : ICON_HOME;
}
function sfx(name) {
  try {
    var S = root.SfxJuice || (root.CPL && root.CPL.SfxJuice) || null;
    if (S && typeof S[name] === 'function') { S[name](); return true; }
  } catch (e) {}
  return false;
}
function save() {
  try { var c = root.CPL; if (c && typeof c.save === 'function') return c.save() !== false; } catch (e) {}
  return false;
}

/* ================================================================ 3) 세이브 — D.game.myhome (SAVE_KEY/SAVE_VERSION 불변) */
function defaultMyHome() { return { v: 1, day: '', plots: {} }; }

function ensureMyHome() {
  var g = G(); if (!g) return null;
  if (!g.myhome || typeof g.myhome !== 'object' || Array.isArray(g.myhome)) g.myhome = defaultMyHome();
  var m = g.myhome;
  if (typeof m.v !== 'number') m.v = 1;
  if (!m.plots || typeof m.plots !== 'object' || Array.isArray(m.plots)) m.plots = {};
  if (typeof m.day !== 'string') m.day = '';
  return m;
}
function store(create) {
  var g = G(); if (!g) return null;
  if (!g.myhome || typeof g.myhome !== 'object' || Array.isArray(g.myhome)) {
    if (!create) return null;
    g.myhome = defaultMyHome();
  }
  var m = g.myhome;
  if (!m.plots || typeof m.plots !== 'object' || Array.isArray(m.plots)) {
    if (!create) return null;
    m.plots = {};
  }
  return m;
}
function rec(plotId, create) {
  if (!plotId) return null;
  var s = String(plotId);
  if (s === '__proto__' || s === 'constructor' || s === 'prototype') return null;
  var m = store(!!create); if (!m) return null;
  if (!Object.prototype.hasOwnProperty.call(m.plots, s)) {
    if (!create) return null;
    m.plots[s] = {};
  }
  var r = m.plots[s];
  if (!r || typeof r !== 'object' || Array.isArray(r)) {
    if (!create) return null;
    r = {}; m.plots[s] = r;
  }
  return r;
}

/* D.defaultGame · D.load · D.reset 래핑 — 새 키(myhome)만 얹고 기존 동작·키는 그대로 */
function wrapSaveModel() {
  var c = root.CPL; if (!c) return false;
  var changed = false;
  if (typeof c.defaultGame === 'function' && !c.defaultGame.__v152mh) {
    var odg = c.defaultGame;
    var wdg = function () {
      var g = odg.apply(this, arguments);
      try { if (g && typeof g === 'object' && !g.myhome) g.myhome = defaultMyHome(); } catch (e) {}
      return g;
    };
    wdg.__v152mh = true; wdg.__v152mhOrig = odg;
    c.defaultGame = wdg; changed = true;
  }
  if (typeof c.load === 'function' && !c.load.__v152mh) {
    var old = c.load;
    var wld = function () {
      var ok = false;
      try { ok = old.apply(this, arguments); } catch (e) {}
      try { ensureMyHome(); } catch (e2) {}
      return ok;
    };
    wld.__v152mh = true; wld.__v152mhOrig = old;
    c.load = wld; changed = true;
  }
  if (typeof c.reset === 'function' && !c.reset.__v152mh) {
    var oreset = c.reset;
    var wreset = function () {
      var r = oreset.apply(this, arguments);
      try { ensureMyHome(); } catch (e) {}
      return r;
    };
    wreset.__v152mh = true; wreset.__v152mhOrig = oreset;
    c.reset = wreset; changed = true;
  }
  try { ensureMyHome(); } catch (e) {}
  return changed;
}

/* ================================================================ 4) 플레이어 · 집 목록 · 근접 판정 */
function myProfile() {
  var g = G();
  var name = (g && typeof g.playerName === 'string') ? cleanText(g.playerName, 10) : '';
  if (!name) name = '큐비';
  var pet = 'dog', petKo = '강아지';
  try {
    var pets = (root.CPL && root.CPL.PETS) || null;
    var party = (g && Array.isArray(g.party)) ? g.party : [];
    var cap = (g && Array.isArray(g.captured)) ? g.captured : [];
    var uid = party[0], ent = null;
    for (var i = 0; i < cap.length; i++) if (cap[i] && cap[i].uid === uid) { ent = cap[i]; break; }
    if (!ent && cap.length) ent = cap[0];
    if (ent && ent.key) {
      pet = ent.key;
      if (pets && pets[pet] && pets[pet].ko) petKo = pets[pet].ko;
    }
  } catch (e) {}
  return { name: name, pet: pet, petKo: petKo };
}

function doorOf(x, z) {
  /* VillageExpand.computePlotFrame 과 같은 식: yaw = atan2(-x, -z) · 문 = 중심 + rotXZ(0, 1.45, yaw) */
  x = _num(x, 0); z = _num(z, 0);
  var r = Math.hypot(x, z) || 1;
  return { x: +(x - 1.45 * x / r).toFixed(3), z: +(z - 1.45 * z / r).toFixed(3) };
}

function getVE() {
  try {
    var ve = root.VillageExpand || (root.CPL && root.CPL.VillageExpand) || null;
    if (!ve || typeof ve !== 'object') return null;
    if (Array.isArray(ve.plots) && ve.plots.length) return ve;
    if (typeof ve.nearestPlot === 'function') return ve;
  } catch (e) {}
  return null;
}

function toPlot(p, i) {
  if (!p || typeof p !== 'object') return null;
  var res = (p.resident && typeof p.resident === 'object') ? p.resident : null;
  var kind = (res && res.kind) ? res.kind : (p.kind || 'empty');
  var idx = (p.index != null && isFinite(p.index)) ? (p.index | 0) : i;
  var id = p.id ? String(p.id) : ('home-' + (idx + 1));
  var nm = res ? (res.name || '') : (p.name || '');
  return {
    index: idx, id: id, ko: p.ko || '',
    x: _num(p.x, 0), z: _num(p.z, 0),
    wall: p.wall, roof: p.roof, accent: p.accent,
    resident: res, kind: kind, name: nm
  };
}

function fallbackPlots() {
  var me = myProfile();
  var out = [];
  for (var i = 0; i < PLOT_DEFS.length; i++) {
    var d = PLOT_DEFS[i];
    var door = doorOf(d.x, d.z);
    var res, kind;
    if (i === 0) {
      kind = 'me';
      res = { kind: 'me', id: 'me', name: me.name, pet: me.pet, petKo: me.petKo, label: '내 집' };
    } else if (i <= VILLAGERS.length) {
      var v = VILLAGERS[i - 1];
      kind = 'villager';
      res = { kind: 'villager', id: 'villager-' + (i - 1), name: v.name, pet: v.pet, petKo: v.ko, label: '마을 주민' };
    } else {
      kind = 'empty';
      res = { kind: 'empty', id: null, name: '빈 집', pet: null, petKo: '', label: '이사 오세요!' };
    }
    out.push({
      index: i, id: d.id, ko: d.ko, x: d.x, z: d.z,
      door: door, gate: { x: d.x, z: d.z },
      wall: d.wall, roof: d.roof, accent: d.accent,
      resident: res, kind: kind, name: res.name
    });
  }
  return out;
}

function currentPlots() {
  var VE = getVE();
  if (VE && Array.isArray(VE.plots) && VE.plots.length) {
    var out = [];
    for (var i = 0; i < VE.plots.length; i++) { var q = toPlot(VE.plots[i], i); if (q) out.push(q); }
    if (out.length) return out;
  }
  return fallbackPlots();
}

function plotAt(target) {
  if (target == null) return null;
  var list = currentPlots();
  if (typeof target === 'number' && isFinite(target)) {
    var i = Math.floor(target);
    return (i >= 0 && i < list.length) ? list[i] : null;
  }
  if (typeof target === 'object') {
    if (target.id != null) return plotAt(String(target.id));
    if (target.index != null) return plotAt(target.index);
    return null;
  }
  var s = String(target);
  for (var k = 0; k < list.length; k++) if (list[k].id === s) return list[k];
  return null;
}

function nearestFallback(x, z, lim) {
  var list = fallbackPlots();
  var best = null, bd = Infinity;
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var d = Math.hypot(x - p.door.x, z - p.door.z);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best || bd > lim) return null;
  return {
    index: best.index, id: best.id, ko: best.ko, dist: +bd.toFixed(3),
    kind: best.kind, name: best.name,
    doorX: best.door.x, doorZ: best.door.z, source: 'fallback'
  };
}

function nearestAt(x, z, r) {
  x = _num(x, 0); z = _num(z, 0);
  var lim = (r == null) ? VISIT_RADIUS : +r;
  if (!isFinite(lim)) lim = VISIT_RADIUS;
  if (lim < 0) lim = Infinity;
  var VE = getVE();
  if (VE && typeof VE.nearestPlot === 'function') {
    try {
      var h = VE.nearestPlot(x, z, lim);
      if (h && h.id != null && h.index != null) {
        return {
          index: h.index, id: String(h.id), ko: h.ko || '',
          dist: +_num(h.dist, 0).toFixed(3),
          kind: h.kind || 'empty', name: h.name || '',
          doorX: h.doorX, doorZ: h.doorZ, source: 'village'
        };
      }
      if (h === null || h === undefined) return null;   /* VillageExpand 이 "근처 없음" 이라고 답함 */
    } catch (e) { /* 예외 → 내장 좌표 폴백 */ }
  }
  return nearestFallback(x, z, lim);
}

/* ================================================================ 5) 방문 뷰 모델 */
function baseLikes(p, kind) {
  if (kind === 'peer') return 1;
  if (kind === 'villager') return 3 + ((p.index | 0) % 3);
  return 0;
}
function defaultGreeting(kind, p) {
  if (kind === 'me') return '우리 집에 놀러 와 주셔서 고마워요!';
  if (kind === 'peer') return '함께 노는 시간이 제일 좋아요!';
  if (kind === 'villager') return '따뜻한 차 한 잔 대접할게요!';
  return '아직 주인이 없는 집이에요';
}
function simVisitors(id, day, kind) {
  if (!kind || kind === 'empty' || kind === 'me') return 0;
  return 1 + (hashStr(String(id) + '|' + day + '|v') % 5);
}
function simTime(id, day, i) {
  var h = hashStr(String(id) + '|' + day + '|t|' + i);
  var m = 9 * 60 + (h % (12 * 60));
  return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
}
function ensureOwnDay(p, r, day) {
  if (!r.receivedVisits || typeof r.receivedVisits !== 'object' || Array.isArray(r.receivedVisits)) r.receivedVisits = {};
  if (!Array.isArray(r.log)) r.log = [];
  if (r.receivedVisits[day] == null) {
    var n = 1 + (hashStr(String(p.id) + '|' + day + '|own') % 4);
    var made = [];
    for (var i = 0; i < n; i++) {
      var vg = VILLAGERS[i % VILLAGERS.length];
      made.push({ day: day, t: simTime(p.id, day, i), who: vg.name, text: vg.name + '님이 다녀갔어요' });
    }
    r.log = made.concat(r.log);
    if (r.log.length > LOG_CAP) r.log.length = LOG_CAP;
    r.receivedVisits[day] = n;
  }
  return Math.max(0, r.receivedVisits[day] | 0);
}
function normLog(arr, day) {
  var out = [];
  if (!Array.isArray(arr)) return out;
  for (var i = 0; i < arr.length && out.length < MAX_LOG; i++) {
    var e = arr[i]; if (!e || typeof e !== 'object') continue;
    if (day && e.day !== day) continue;
    var tx = cleanText(e.text, 60);
    if (!tx) continue;
    out.push({ day: cleanText(e.day, 10), t: cleanText(e.t, 5), who: cleanText(e.who, 12), text: tx });
  }
  return out;
}
function normNotes(arr) {
  var out = [];
  if (!Array.isArray(arr)) return out;
  for (var i = 0; i < arr.length && out.length < MAX_NOTES; i++) {
    var e = arr[i]; if (!e || typeof e !== 'object') continue;
    var tx = cleanText(e.text, MAX_NOTE);
    if (!tx) continue;
    out.push({ from: cleanText(e.from, 12) || '친구', text: tx, day: cleanText(e.day, 10), t: cleanText(e.t, 5) });
  }
  return out;
}

function getView(target) {
  var p = plotAt(target); if (!p) return null;
  var day = today();
  var kind = p.kind || 'empty';
  var r = rec(p.id, false);
  var owner = (p.resident && p.resident.name) ? String(p.resident.name) : (p.name || '');
  if (kind === 'empty') owner = '';
  var defName = p.ko || '우리 집';
  var nm = (r && typeof r.name === 'string') ? cleanText(r.name, MAX_NAME) : '';
  if (!nm) nm = defName;
  if (kind === 'empty') nm = defName;
  var greet = (r && typeof r.greeting === 'string') ? cleanText(r.greeting, MAX_GREETING) : '';
  if (!greet) greet = defaultGreeting(kind, p);
  var roof = (r && ROOF_COLORS.indexOf(r.roof) >= 0) ? r.roof : colorHex(p.roof, ROOF_COLORS[0]);
  if (ROOF_COLORS.indexOf(roof) < 0) roof = ROOF_COLORS[0];
  var gem = (r && GEM_COLORS.indexOf(r.gem) >= 0) ? r.gem : colorHex(p.accent, GEM_COLORS[0]);
  if (GEM_COLORS.indexOf(gem) < 0) gem = GEM_COLORS[0];
  var likes = (r && isFinite(r.likes)) ? Math.max(0, Math.floor(r.likes)) : baseLikes(p, kind);
  var likedToday = !!(r && r.likedDay === day);
  var giftedToday = !!(r && r.giftedDay === day);
  var friendship = (r && isFinite(r.friendship)) ? Math.max(0, Math.floor(r.friendship)) : 0;
  var houseCoins = (r && isFinite(r.houseCoins)) ? Math.max(0, Math.floor(r.houseCoins)) : 0;
  var selfVisits = (r && r.selfVisits && isFinite(r.selfVisits[day])) ? Math.max(0, r.selfVisits[day] | 0) : 0;
  var todayVisitors;
  if (kind === 'me') todayVisitors = (r && r.receivedVisits && isFinite(r.receivedVisits[day])) ? Math.max(0, r.receivedVisits[day] | 0) : 0;
  else if (kind === 'empty') todayVisitors = 0;
  else todayVisitors = simVisitors(p.id, day, kind) + selfVisits;
  var log = (kind === 'me' && r) ? normLog(r.log, day) : [];
  var notes = (kind === 'peer' || kind === 'villager') ? normNotes(r && r.notes) : [];
  var pet = (p.resident && p.resident.pet) ? p.resident.pet : null;
  var petKo = (p.resident && p.resident.petKo) ? p.resident.petKo : '';
  var title;
  if (kind === 'me') title = nm + ' · 내 집';
  else if (kind === 'empty') title = (p.ko || '빈 집') + ' · 빈 집';
  else title = (owner || '이웃') + '님의 집';
  return {
    id: p.id, index: p.index, ko: p.ko || '', kind: kind, owner: owner,
    name: nm, greeting: greet, roof: roof, gem: gem, wall: colorHex(p.wall, '#FFF1D6'),
    pet: pet, petKo: petKo, title: title,
    likes: likes, todayVisitors: todayVisitors,
    likedToday: likedToday, giftedToday: giftedToday,
    friendship: friendship, houseCoins: houseCoins, day: day,
    log: log, notes: notes,
    editable: kind === 'me',
    canLike: (kind === 'peer' || kind === 'villager') && !likedToday,
    canGift: (kind === 'peer' || kind === 'villager') && !giftedToday,
    canNote: (kind === 'peer' || kind === 'villager'),
    likeDaily: LIKE_DAILY, giftDaily: GIFT_DAILY,
    giftCoin: GIFT_COIN, giftFriendship: GIFT_FRIENDSHIP
  };
}

/* ================================================================ 6) 행동 — 하트 · 선물 · 방명록 · 내 집 편집 (중복 방어 포함) */
/* FunLoop 연결(선택 · 안전 가드) — 집 방문·하트 성공 시 재미 루프에 알린다(없으면 무해 no-op) */
function notifyFun(type, n) {
  try {
    var FL = root.FunLoop || (D && D.FunLoop);
    if (FL && typeof FL.notify === 'function') FL.notify(type, (n != null && n > 0) ? n : 1, null, { silent: true });
  } catch (e) {}
}
function like(target) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  var kind = p.kind || 'empty';
  if (kind === 'empty') return { ok: false, reason: 'empty' };
  if (kind === 'me') return { ok: false, reason: 'self' };
  var day = today();
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  var cur = isFinite(r.likes) ? Math.max(0, Math.floor(r.likes)) : baseLikes(p, kind);
  if (r.likedDay === day) return { ok: false, reason: 'already', likes: cur, day: day, id: p.id };
  r.likes = cur + 1;
  r.likedDay = day;
  save();
  state.likes++;
  sfx('cafeBell');
  notifyFun('visit');
  return { ok: true, likes: r.likes, day: day, id: p.id, reason: null };
}

function gift(target) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  var kind = p.kind || 'empty';
  if (kind === 'empty') return { ok: false, reason: 'empty' };
  if (kind === 'me') return { ok: false, reason: 'self' };
  var day = today();
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  var fs0 = isFinite(r.friendship) ? Math.max(0, Math.floor(r.friendship)) : 0;
  if (r.giftedDay === day) return { ok: false, reason: 'already', friendship: fs0, day: day, id: p.id };
  r.giftedDay = day;
  r.friendship = fs0 + GIFT_FRIENDSHIP;
  r.houseCoins = (isFinite(r.houseCoins) ? Math.max(0, Math.floor(r.houseCoins)) : 0) + GIFT_HOUSE_COIN;
  var g = G(); var coins = null;
  if (g && isFinite(g.coins)) { g.coins = Math.max(0, Math.round(g.coins)) + GIFT_COIN; coins = g.coins; }
  save();
  state.gifts++;
  sfx('upgrade');
  return {
    ok: true, gained: GIFT_COIN, coins: coins, friendship: r.friendship, houseCoins: r.houseCoins,
    day: day, id: p.id, reason: null
  };
}

function addNote(target, text) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  var kind = p.kind || 'empty';
  if (kind === 'empty') return { ok: false, reason: 'empty' };
  if (kind === 'me') return { ok: false, reason: 'self' };
  var t = cleanText(text, MAX_NOTE);
  if (!t) return { ok: false, reason: 'empty-text' };
  var day = today();
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  if (!Array.isArray(r.notes)) r.notes = [];
  var entry = { from: myProfile().name, text: t, day: day, t: nowHM() };
  r.notes.unshift(entry);
  if (r.notes.length > MAX_NOTES) r.notes.length = MAX_NOTES;
  save();
  state.notes++;
  return { ok: true, entry: entry, notes: r.notes.length, day: day, id: p.id, reason: null };
}

function saveHome(target, patch) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  if ((p.kind || 'empty') !== 'me') return { ok: false, reason: 'not-mine' };
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  if (!patch || typeof patch !== 'object') return { ok: false, reason: 'bad-patch' };
  if (typeof patch.name === 'string') {
    r.name = cleanText(patch.name, MAX_NAME) || (p.ko || '우리 집');
  }
  if (typeof patch.greeting === 'string') {
    r.greeting = cleanText(patch.greeting, MAX_GREETING) || defaultGreeting('me', p);
  }
  save();
  state.saves++;
  sfx('upgrade');
  var v = getView(p);
  return { ok: true, id: p.id, name: v.name, greeting: v.greeting, reason: null };
}

function setColors(target, colors) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  if ((p.kind || 'empty') !== 'me') return { ok: false, reason: 'not-mine' };
  if (!colors || typeof colors !== 'object') return { ok: false, reason: 'bad-color' };
  var any = false;
  var roofUp = null, gemUp = null;
  if (colors.roof !== undefined) {
    roofUp = String(colors.roof == null ? '' : colors.roof).toUpperCase();
    if (ROOF_COLORS.indexOf(roofUp) < 0) return { ok: false, reason: 'bad-color', field: 'roof' };
  }
  if (colors.gem !== undefined) {
    gemUp = String(colors.gem == null ? '' : colors.gem).toUpperCase();
    if (GEM_COLORS.indexOf(gemUp) < 0) return { ok: false, reason: 'bad-color', field: 'gem' };
  }
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  if (roofUp != null) { r.roof = roofUp; any = true; }
  if (gemUp != null) { r.gem = gemUp; any = true; }
  if (!any) return { ok: false, reason: 'bad-color' };
  save();
  state.saves++;
  state.colorPicks++;
  sfx('upgrade');
  var v = getView(p);
  return { ok: true, id: p.id, roof: v.roof, gem: v.gem, reason: null };
}

function recordVisit(target) {
  var p = plotAt(target); if (!p) return null;
  var kind = p.kind || 'empty';
  if (kind === 'empty') return null;
  var day = today();
  var r = rec(p.id, true); if (!r) return null;
  if (kind === 'me') {
    ensureOwnDay(p, r, day);
    r.receivedVisits[day] = Math.max(0, r.receivedVisits[day] | 0) + 1;
    if (!Array.isArray(r.log)) r.log = [];
    var me = myProfile();
    r.log.unshift({ day: day, t: nowHM(), who: me.name, text: me.name + '님이 집에 들어왔어요' });
    if (r.log.length > LOG_CAP) r.log.length = LOG_CAP;
  } else {
    if (!r.selfVisits || typeof r.selfVisits !== 'object' || Array.isArray(r.selfVisits)) r.selfVisits = {};
    r.selfVisits[day] = Math.max(0, r.selfVisits[day] | 0) + 1;
  }
  save();
  state.visits++;
  try { notifyFun('visit'); } catch (e) {}
  return getView(p).todayVisitors;
}

/* ================================================================ 7) 컨텍스트 버튼 — 표시 · 라벨 · 겹침 가드 */
function ctxLabelFor(hit) {
  var kind = (hit && hit.kind) || 'empty';
  if (kind === 'me') return '내 집 들어가기';
  if (kind === 'empty') return '빈 집 둘러보기';
  var nm = String((hit && hit.name) || '').trim();
  return (nm ? (nm + '님 집 놀러 가기!') : '놀러 가기!');
}
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  var h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  return (w > 0 && h > 0) ? w * h : 0;
}

function ctxMarkup(hit) {
  var label = ctxLabelFor(hit);
  var sub = (hit && hit.ko) ? String(hit.ko) : '';
  return CTX_ICON +
    '<span class="v152mh-ctx-txt">' +
      '<span class="v152mh-ctx-title">' + esc(label) + '</span>' +
      '<span class="v152mh-ctx-sub">' + esc(sub) + '</span>' +
    '</span>' + CTX_CHEV;
}

function showCtx(hit) {
  var b = state.ctxBtn; if (!b) return;
  var kind = hit.kind || 'empty';
  var key = String(hit.id) + '|' + kind + '|' + (hit.name || '') + '|' + (hit.ko || '');
  if (!state.near || state.near.key !== key) {
    var label = ctxLabelFor(hit);
    var sub = hit.ko ? String(hit.ko) : '';
    b.setAttribute('data-plot', String(hit.id));
    b.setAttribute('data-kind', kind);
    b.setAttribute('aria-label', label + (sub ? ' — ' + sub : ''));
    b.title = label;
    b.innerHTML = ctxMarkup(hit);
    state.near = { key: key, index: hit.index, id: hit.id, kind: kind, name: hit.name || '', ko: hit.ko || '', label: label };
  }
  b.classList.add('show');
  b.setAttribute('aria-hidden', 'false');
  placeButton();
}

function hideCtx() {
  var b = state.ctxBtn;
  state.near = null;
  if (!b) return;
  b.classList.remove('show');
  b.setAttribute('aria-hidden', 'true');
  try { b.style.removeProperty('bottom'); } catch (e) {}
}

function placeButton() {
  var b = state.ctxBtn; var doc = root.document;
  if (!b || !doc) return 0;
  try { b.style.removeProperty('bottom'); } catch (e) {}
  if (!b.classList || !b.classList.contains('show')) return 0;
  try {
    var vh = _num(root.innerHeight, 0);
    if (vh <= 0) return 0;
    var other = doc.getElementById('btnContext');
    if (!other || !other.classList || !other.classList.contains('show')) return 0;
    var a = b.getBoundingClientRect ? b.getBoundingClientRect() : null;
    var o = other.getBoundingClientRect ? other.getBoundingClientRect() : null;
    if (!a || !o || !(a.width > 0) || !(o.width > 0)) return 0;
    if (overlapArea(a, o) <= 0) return 0;
    if (!(o.top > 0)) return 0;
    var nb = Math.max(0, Math.round(vh - o.top + 8));
    b.style.setProperty('bottom', nb + 'px', 'important');
    state.nudges++;
    return state.nudges;
  } catch (e) { return 0; }
}

function probe(x, z) {
  ensureDom();
  if (state.openId) { if (state.near) hideCtx(); return null; }
  var hit = nearestAt(x, z, VISIT_RADIUS);
  state.probes++;
  if (!hit) { if (state.near) hideCtx(); return null; }
  showCtx(hit);
  return hit;
}

function update(dt) {
  var d = +dt; if (!isFinite(d) || d < 0) d = 0;
  state.acc += d;
  if (state.acc < 0.08) return null;
  state.acc = 0;
  var doc = root.document;
  if (doc && doc.hidden) return null;
  var c = root.CPL || {};
  if (!c.app || c.app.mode !== 'field') { if (state.near || (state.ctxBtn && state.ctxBtn.classList.contains('show'))) hideCtx(); return null; }
  var f = c.W && c.W.field; var p = f && f.player;
  if (!p || !isFinite(p.x) || !isFinite(p.z)) {
    if (state.near || (state.ctxBtn && state.ctxBtn.classList.contains('show'))) hideCtx();
    return null;
  }
  return probe(p.x, p.z);
}

var _mhUpdateHooked = false;   /* v171(44593): 다른 모듈이 W.updateField 위에 래퍼를 얹은 뒤 재시도해도 이중 래핑 0 */
function wrapUpdateField() {
  if (_mhUpdateHooked) return true;
  _mhUpdateHooked = true;
  var c = root.CPL; var W = c && c.W;
  if (!W || typeof W.updateField !== 'function') return false;
  if (W.updateField.__v152mh) return true;
  var orig = W.updateField;
  var wrapped = function (dt, input) {
    var r = orig.apply(this, arguments);
    try { update(dt); } catch (e) {}
    return r;
  };
  wrapped.__v152mh = true; wrapped.__v152mhOrig = orig;
  W.updateField = wrapped;
  return true;
}

/* ================================================================ 8) DOM — CSS 주입 · 버튼 · 모달 */
function installCss() {
  var doc = root.document; if (!doc) return false;
  if (doc.getElementById(STYLE_ID)) { state.css = true; return true; }
  try {
    var link = doc.createElement('link');
    link.id = STYLE_ID;
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    link.setAttribute('data-v152mh', '1');
    var host = doc.head || doc.documentElement || doc.body;
    if (!host) return false;
    host.appendChild(link);
    state.css = true;
    return true;
  } catch (e) { return false; }
}

function onCtxClick(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var n = state.near; if (!n) return;
  sfx('uiClick');
  open(n.id != null ? n.id : n.index);
}

function onKey(e) {
  if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) {
    if (state.openId) {
      /* v161: 집 안 3D 구경(HouseInterior)이 위에 열려 있으면 Escape 는 실내만 닫는다 */
      try { var HI = root.HouseInterior || (D && D.HouseInterior); if (HI && typeof HI.isOpen === 'function' && HI.isOpen()) return; } catch (er) {}
      if (e.preventDefault) e.preventDefault(); close();
    }
  }
}

function ensureDom() {
  var doc = root.document; if (!doc || !doc.body) return false;
  if (state.dom && state.ctxBtn && state.modal && state.modal.parentNode === doc.body) return true;
  var btn = state.ctxBtn && state.ctxBtn.parentNode ? state.ctxBtn : doc.getElementById('v152mhCtx');
  if (!btn) {
    btn = doc.createElement('button');
    btn.id = 'v152mhCtx';
    btn.type = 'button';
    btn.className = 'v152mh-ctx';
    btn.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-label', '마이홈 놀러 가기');
    doc.body.appendChild(btn);
    btn.addEventListener('click', onCtxClick);
  }
  var modal = state.modal && state.modal.parentNode ? state.modal : doc.getElementById('v152mhModal');
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = 'v152mhModal';
    modal.className = 'v9-modal v152mh-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = MODAL_HTML;
    doc.body.appendChild(modal);
    modal.addEventListener('click', onModalClick);
    modal.addEventListener('input', onModalInput);
  }
  state.ctxBtn = btn;
  state.modal = modal;
  state.bodyEl = doc.getElementById('v152mhBody');
  state.titleEl = doc.getElementById('v152mhTitle');
  try { if (doc.addEventListener && !ensureDom.__key) { doc.addEventListener('keydown', onKey); ensureDom.__key = true; } } catch (e) {}
  state.dom = true;
  return true;
}

function onModalInput(e) {
  var t = e && e.target; if (!t || !t.id) return;
  if (!state.draft) state.draft = {};
  if (t.id === 'v152mhName') state.draft.name = String(t.value == null ? '' : t.value);
  else if (t.id === 'v152mhGreet') state.draft.greeting = String(t.value == null ? '' : t.value);
  else if (t.id === 'v152mhNote') state.draft.note = String(t.value == null ? '' : t.value);
}

function onModalClick(e) {
  var modal = state.modal, doc = root.document;
  if (e && e.target === modal) { close(); return; }
  var t = (e && e.target && e.target.closest) ? e.target.closest('[data-v152mh-act]') : null;
  if (!t) return;
  var act = t.getAttribute('data-v152mh-act');
  var id = state.openId;
  if (act === 'close') { close(); return; }
  if (!id) return;
  if (e && e.preventDefault) e.preventDefault();
  sfx('uiClick');
  if (act === 'interior') {
    var opened = false;
    try {
      var HI = root.HouseInterior || (D && D.HouseInterior) || (root.CPL && root.CPL.HouseInterior);
      if (HI && typeof HI.open === 'function') { var ro = HI.open(id); opened = !!(ro && ro.ok); }
    } catch (e) {}
    if (!opened) { state.flash = { text: '집 안 3D 구경을 열 수 없어요.', tone: 'warn' }; renderModal(); }
    return;
  } else if (act === 'like') {
    var r1 = like(id);
    if (r1.ok) state.flash = { text: '하트를 눌렀어요! ♥ ' + r1.likes, tone: 'ok' };
    else if (r1.reason === 'already') state.flash = { text: '오늘은 이미 하트를 눌렀어요. 내일 또 눌러 주세요!', tone: 'warn' };
    else state.flash = { text: '지금은 하트를 누를 수 없어요.', tone: 'warn' };
  } else if (act === 'gift') {
    var r2 = gift(id);
    if (r2.ok) state.flash = { text: '간식을 선물했어요! 코인 +' + r2.gained + ' · 우정 +' + GIFT_FRIENDSHIP, tone: 'ok' };
    else if (r2.reason === 'already') state.flash = { text: '오늘은 이미 간식을 선물했어요. 내일 또 선물해 주세요!', tone: 'warn' };
    else state.flash = { text: '지금은 선물을 줄 수 없어요.', tone: 'warn' };
  } else if (act === 'save-home') {
    var nameEl = doc.getElementById('v152mhName'), greetEl = doc.getElementById('v152mhGreet');
    var r3 = saveHome(id, { name: nameEl ? nameEl.value : '', greeting: greetEl ? greetEl.value : '' });
    if (r3.ok) { state.draft = {}; state.flash = { text: '집 이름과 인사말을 저장했어요!', tone: 'ok' }; }
    else state.flash = { text: '저장하지 못했어요.', tone: 'warn' };
  } else if (act === 'pick-roof' || act === 'pick-gem') {
    var col = t.getAttribute('data-v152mh-color') || '';
    var r4 = setColors(id, act === 'pick-roof' ? { roof: col } : { gem: col });
    if (r4.ok) state.flash = { text: act === 'pick-roof' ? '지붕 색을 바꿨어요!' : '문패 보석 색을 바꿨어요!', tone: 'ok' };
    else state.flash = { text: '이 색은 고를 수 없어요.', tone: 'warn' };
  } else if (act === 'note-submit') {
    var noteEl = doc.getElementById('v152mhNote');
    var r5 = addNote(id, noteEl ? noteEl.value : '');
    if (r5.ok) { if (!state.draft) state.draft = {}; state.draft.note = ''; state.flash = { text: '방명록을 남겼어요!', tone: 'ok' }; }
    else if (r5.reason === 'empty-text') state.flash = { text: '한 줄 내용을 적어 주세요.', tone: 'warn' };
    else state.flash = { text: '방명록을 남기지 못했어요.', tone: 'warn' };
  }
  renderModal();
}

function renderModal() {
  var bodyEl = state.bodyEl;
  if (!bodyEl) return false;
  var v = state.openId ? getView(state.openId) : null;
  if (!v) return false;
  if (state.titleEl) state.titleEl.textContent = v.title;
  var kind = v.kind;
  var h = '';
  var flash = state.flash; state.flash = null;
  var art = petArtUrl(v.pet);
  var tint = v.roof + '33';
  var kindKo = KIND_KO[kind] || '집';

  /* 배너 — 대표 펫 · 집 색상 테마 */
  h += '<div class="v152mh-banner" style="--v152mh-roof:' + v.roof + ';--v152mh-tint:' + tint + ';--v152mh-wall:' + v.wall + ';">' +
         '<span class="v152mh-avatar"><img src="' + esc(art) + '" alt="" draggable="false"></span>' +
         '<span class="v152mh-btxt">' +
           '<em class="v152mh-kind k-' + esc(kind) + '">' + esc(kindKo) + '</em>' +
           '<b class="v152mh-hname" title="' + esc(v.name) + '">' + esc(v.name) + '</b>' +
           '<span class="v152mh-greet">' + esc(v.greeting) + '</span>' +
         '</span>' +
       '</div>';

  /* v161(#44184): 집 안 구경하기 — 카드를 닫지 않고 그 위로 3D 실내 구경 모듈(petland-v161-house-interior.js)을 연다 */
  h += '<button type="button" class="v152mh-btn interior" data-v152mh-act="interior" aria-label="집 안 구경하기 — 3D 실내 둘러보기">' +
         '<span class="v152mh-btn-top"><span class="v152mh-room-ico" aria-hidden="true">🚪</span><span>집 안 구경하기</span></span>' +
         '<em>3D 실내</em>' +
       '</button>';

  /* 통계 — 오늘 방문자 · 하트 · (친구/주민) 우정 */
  var withFri = (kind === 'peer' || kind === 'villager');
  h += '<div class="v152mh-stats' + (withFri ? ' three' : '') + '">' +
         '<div class="v152mh-stat"><span>오늘 방문자</span><b>' + (v.todayVisitors | 0) + '명</b></div>' +
         '<div class="v152mh-stat"><span>' + (kind === 'me' ? '받은 하트' : '하트') + '</span><b><img class="v152mh-inline-ico" src="' + ICON_HEART + '" alt="" draggable="false"> ' + (v.likes | 0) + '</b></div>' +
         (withFri ? '<div class="v152mh-stat"><span>우정</span><b>' + (v.friendship | 0) + '</b></div>' : '') +
       '</div>';

  /* 상태 메시지 (aria-live) */
  var msgTone = (flash && flash.tone === 'warn') ? ' warn' : '';
  h += '<div class="v152mh-msg' + msgTone + '" id="v152mhMsg" role="status" aria-live="polite">' + (flash ? esc(flash.text) : '') + '</div>';

  if (kind === 'me') {
    /* ① 내 집 — 이름/인사말 편집 */
    var dName = (state.draft && typeof state.draft.name === 'string') ? state.draft.name : v.name;
    var dGreet = (state.draft && typeof state.draft.greeting === 'string') ? state.draft.greeting : v.greeting;
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t"><img src="' + ICON_HOME + '" alt="" draggable="false">집 이름 · 한 줄 인사말</div>' +
           '<label class="v152mh-lbl" for="v152mhName">집 이름</label>' +
           '<input id="v152mhName" class="v152mh-input" type="text" maxlength="' + MAX_NAME + '" value="' + esc(dName) + '" placeholder="집 이름 (최대 ' + MAX_NAME + '자)" autocomplete="off">' +
           '<label class="v152mh-lbl" for="v152mhGreet">한 줄 인사말</label>' +
           '<input id="v152mhGreet" class="v152mh-input" type="text" maxlength="' + MAX_GREETING + '" value="' + esc(dGreet) + '" placeholder="놀러 오는 친구에게 한 마디 (최대 ' + MAX_GREETING + '자)" autocomplete="off">' +
           '<button type="button" class="v152mh-btn primary" data-v152mh-act="save-home">집 이름 · 인사말 저장</button>' +
         '</div>';

    /* ② 내 집 — 문패 보석 · 지붕 색 */
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t">문패 보석 · 지붕 색</div>' +
           '<div class="v152mh-lbl">지붕 색</div><div class="v152mh-swatches">';
    for (var ri = 0; ri < ROOF_COLORS.length; ri++) {
      var rc = ROOF_COLORS[ri]; var onR = (rc === v.roof);
      h += '<button type="button" class="v152mh-sw' + (onR ? ' on' : '') + '" data-v152mh-act="pick-roof" data-v152mh-color="' + rc + '" style="background-color:' + rc + ';" aria-label="지붕 색 ' + (ri + 1) + '" aria-pressed="' + (onR ? 'true' : 'false') + '">' + (onR ? swCheck(rc) : '') + '</button>';
    }
    h += '</div><div class="v152mh-lbl">문패 보석</div><div class="v152mh-swatches">';
    for (var gi = 0; gi < GEM_COLORS.length; gi++) {
      var gc = GEM_COLORS[gi]; var onG = (gc === v.gem);
      h += '<button type="button" class="v152mh-sw' + (onG ? ' on' : '') + '" data-v152mh-act="pick-gem" data-v152mh-color="' + gc + '" style="background-color:' + gc + ';" aria-label="문패 보석 색 ' + (gi + 1) + '" aria-pressed="' + (onG ? 'true' : 'false') + '">' + (onG ? swCheck(gc) : '') + '</button>';
    }
    h += '</div></div>';

    /* ③ 내 집 — 오늘 방문 기록 */
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t"><img src="' + ICON_BOOK + '" alt="" draggable="false">오늘 방문 기록<em>' + (v.todayVisitors | 0) + '명 방문</em></div>' +
           '<ul class="v152mh-log">';
    if (v.log.length) {
      for (var li = 0; li < v.log.length; li++) {
        var le = v.log[li];
        h += '<li><span>' + esc(le.text) + '</span><time>' + esc(le.t) + '</time></li>';
      }
    } else {
      h += '<li class="v152mh-none">아직 오늘 방문 기록이 없어요</li>';
    }
    h += '</ul></div>';
  } else if (kind === 'peer' || kind === 'villager') {
    /* ① 하트 · ② 간식 선물 */
    h += '<div class="v152mh-acts">' +
           '<button type="button" class="v152mh-btn like" data-v152mh-act="like"' + (v.likedToday ? ' disabled' : '') + '>' +
             '<span class="v152mh-btn-top"><img src="' + ICON_HEART + '" alt="" draggable="false"><span>' + (v.likedToday ? '오늘 하트 완료' : '하트 누르기') + '</span></span>' +
             (v.likedToday ? '' : '<em>+1</em>') +
           '</button>' +
           '<button type="button" class="v152mh-btn gift" data-v152mh-act="gift"' + (v.giftedToday ? ' disabled' : '') + '>' +
             '<span class="v152mh-btn-top"><img src="' + ICON_SNACK + '" alt="" draggable="false"><span>' + (v.giftedToday ? '오늘 선물 완료' : '간식 선물 주기') + '</span></span>' +
             (v.giftedToday ? '' : '<em>+' + GIFT_COIN + ' 코인</em>') +
           '</button>' +
         '</div>' +
         '<small class="v152mh-hint">하트는 집마다 하루 1번! 간식을 선물하면 나도 +' + GIFT_COIN + ' 코인 · 우리 우정 +' + GIFT_FRIENDSHIP + '!</small>';

    /* ③ 한 줄 방명록 */
    var dNote = (state.draft && typeof state.draft.note === 'string') ? state.draft.note : '';
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t"><img src="' + ICON_BOOK + '" alt="" draggable="false">한 줄 방명록<em>' + v.notes.length + '개</em></div>' +
           '<div class="v152mh-noterow">' +
             '<input id="v152mhNote" class="v152mh-input" type="text" maxlength="' + MAX_NOTE + '" value="' + esc(dNote) + '" placeholder="한 줄 인사 남기기 (최대 ' + MAX_NOTE + '자)" autocomplete="off">' +
             '<button type="button" class="v152mh-btn primary v152mh-notebtn" data-v152mh-act="note-submit">남기기</button>' +
           '</div>';
    if (v.notes.length) {
      h += '<ul class="v152mh-notes">';
      for (var ni = 0; ni < v.notes.length; ni++) {
        var ne = v.notes[ni];
        var when = (ne.day || '') + (ne.t ? ' ' + ne.t : '');
        h += '<li class="v152mh-note">' +
               '<div class="v152mh-note-h"><b>' + esc(ne.from) + '</b><em>' + esc(when) + '</em></div>' +
               '<p>' + esc(ne.text) + '</p>' +
             '</li>';
      }
      h += '</ul>';
    } else {
      h += '<div class="v152mh-nonotes">아직 방명록이 비어 있어요. 첫 한 줄을 남겨 보세요!</div>';
    }
    h += '</div>';
  } else {
    /* 빈 집 — 안내만 */
    h += '<div class="v152mh-empty">' +
           '<img src="' + ICON_HOME + '" alt="" draggable="false">' +
           '<b>아직 주인이 없는 빈 집이에요</b>' +
           '<p>친구가 마을에 놀러 오면 이 집에 살게 돼요. 주인이 생기면 하트 · 간식 선물 · 방명록을 남길 수 있어요!</p>' +
         '</div>';
  }

  bodyEl.innerHTML = h;
  return true;
}

function open(target) {
  installCss();
  ensureDom();
  var p = plotAt(target);
  if (!p) return { ok: false, reason: 'unknown' };
  state.openId = p.id;
  state.draft = {};
  state.flash = null;
  recordVisit(p.id);
  state.opens++;
  renderModal();
  var modal = state.modal;
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
  hideCtx();
  sfx('cafeBell');
  return { ok: true, id: p.id, kind: p.kind || 'empty', index: p.index };
}

function close() {
  var modal = state.modal;
  var was = state.openId;
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
  state.openId = null;
  state.draft = {};
  state.flash = null;
  if (was) { state.closes++; sfx('uiClick'); }
  return { ok: true, was: was };
}

function isOpen() { return !!state.openId; }

/* ================================================================ 9) 부팅 · 공개 API */
function boot() {
  if (state.booted) {
    try { wrapSaveModel(); } catch (e) {}
    try { installCss(); } catch (e) {}
    try { ensureDom(); } catch (e) {}
    try { wrapUpdateField(); } catch (e) {}
    return true;
  }
  state.booted = true;
  try { wrapSaveModel(); } catch (e) {}
  try { installCss(); ensureDom(); } catch (e) {}
  try { wrapUpdateField(); } catch (e) {}
  /* 월드가 아직 없으면 잠시 후 재시도 (최대 20회 · 500ms 간격) */
  try {
    if (root.document && typeof root.setTimeout === 'function') {
      var tries = 0;
      var step = function () {
        try { wrapSaveModel(); wrapUpdateField(); } catch (e) {}
        var c = root.CPL; var W = c && c.W;
        if ((W && typeof W.updateField === 'function' && W.updateField.__v152mh) || ++tries > 20) return;
        root.setTimeout(step, 500);
      };
      root.setTimeout(step, 400);
    }
  } catch (e) {}
  return true;
}

function setToday(day) {
  state.dayOverride = (day == null || day === '') ? null : String(day);
  return state.dayOverride;
}

function plotList() {
  return currentPlots().map(function (p) {
    return { index: p.index, id: p.id, ko: p.ko, kind: p.kind, name: p.name, owner: p.resident ? p.resident.name : '' };
  });
}

function stats() {
  var VE = getVE();
  return {
    version: VERSION, name: NAME, booted: !!state.booted, css: !!state.css, dom: !!state.dom,
    shown: !!(state.ctxBtn && state.ctxBtn.classList && state.ctxBtn.classList.contains('show')),
    near: state.near ? state.near.id : null, openId: state.openId,
    probes: state.probes, opens: state.opens, closes: state.closes,
    likes: state.likes, gifts: state.gifts, notes: state.notes, saves: state.saves,
    colorPicks: state.colorPicks, visits: state.visits, nudges: state.nudges,
    source: VE && typeof VE.nearestPlot === 'function' ? 'village' : 'fallback',
    plots: currentPlots().length, day: today(),
    limits: { visitRadius: VISIT_RADIUS, name: MAX_NAME, greeting: MAX_GREETING, note: MAX_NOTE, notes: MAX_NOTES, log: MAX_LOG, likeDaily: LIKE_DAILY, giftDaily: GIFT_DAILY },
    gift: { coin: GIFT_COIN, friendship: GIFT_FRIENDSHIP, houseCoin: GIFT_HOUSE_COIN },
    sfx: !!(root.SfxJuice || (root.CPL && root.CPL.SfxJuice))
  };
}

var API = {
  version: VERSION, name: NAME,
  VISIT_RADIUS: VISIT_RADIUS,
  MAX_NAME: MAX_NAME, MAX_GREETING: MAX_GREETING, MAX_NOTE: MAX_NOTE, MAX_NOTES: MAX_NOTES, MAX_LOG: MAX_LOG,
  GIFT_COIN: GIFT_COIN, GIFT_FRIENDSHIP: GIFT_FRIENDSHIP, GIFT_HOUSE_COIN: GIFT_HOUSE_COIN,
  ROOF_COLORS: ROOF_COLORS.slice(), GEM_COLORS: GEM_COLORS.slice(),
  PLOT_DEFS: PLOT_DEFS, VILLAGERS: VILLAGERS,
  defaultMyHome: defaultMyHome, ensureMyHome: ensureMyHome,
  plotList: plotList, getView: getView, nearestAt: nearestAt, nearestFallback: nearestFallback, doorOf: doorOf,
  probe: probe, update: update, ctxLabelFor: ctxLabelFor, placeButton: placeButton, overlapArea: overlapArea,
  open: open, close: close, isOpen: isOpen,
  like: like, gift: gift, addNote: addNote, saveHome: saveHome, setColors: setColors, recordVisit: recordVisit,
  installCss: installCss, ensureDom: ensureDom, boot: boot, wrapSaveModel: wrapSaveModel, wrapUpdateField: wrapUpdateField,
  stats: stats, setToday: setToday,
  _state: state
};
root.MyHomeVisit = API;
D.MyHomeVisit = API;
D.V152MyHomeVisit = API;

/* ---- 세이브 래핑은 스크립트 실행 즉시 (petland.js 의 DOMContentLoaded 부팅 → D.load 보다 먼저!) ----
   petland.js 가 먼저 DOMContentLoaded 리스너를 등록해 loadGame() 을 부르므로,
   부팅을 기다리면 첫 D.load 에서 myhome 저장본이 기본값으로 덮여 사라진다. */
try { wrapSaveModel(); } catch (e) {}

/* ---- 자동 부팅 (브라우저에서만 · Node/VM 단위 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else {
      boot();
    }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [5/10] petland-v152-lastwar.js ─── */
/* ⚔️ 팡팡 펫 월드 v152 병렬 7 — 「팡팡 러시!」 라스트워(Last Warzone / Last War: Survival) 정석 업그레이드 (독립 확장 모듈 · Node 고속)
   ────────────────────────────────────────────────────────────────────────────────────────────────
   기존 js/petland-arcade.js · index.html · style-*.css 는 단 1바이트도 건드리지 않는 신규 독립 모듈.
   런타임 훅: W.arcadeStart · W.updateArcade · W.arcadeQuit · W.onArcadeEnd · W.arcadeState 안전 래핑(+lazy 재후킹)
   + 신규 3D 오브젝트/ HUD DOM / 로비·결과 강화 보드를 이 모듈이 직접 만든다. SAVE_KEY/SAVE_VERSION 불변
   (D.game.arcade.lastwar 하위 키에만 영구 저장 → 구 세이브 자동 호환).

   5대 Last War 루프
     ① 숫자 배럴/타이어 장벽 — 좌/우 레인에 HP 숫자 3D 판(25 → 10K 스케일) · 쏴서 HP 0 → 뒤 게이트 해방
        (+1 아군 / ATK +150% / 연사 ×2 / +코인). 안 부수고 지나가면 충돌 피해, 반대 레인으로 피하면 무피해.
     ② 우측 세로 진행도 바(0→100% · 상단 보스 마크 · 하단 출발 · 내 펫 아이콘 이동) + NEW BEST! + 코인 100% 보존.
     ③ 로비 4종 영구 업그레이드 머신 — v160 리뉴얼: 소프트 팔레트(연사 #4A78D0 · 공격력 #D06A57 · 수익 #C98A2E · 시작 분대원 #7C65C9)
        · 카드별 정확 지표(발사속도/공격력/수익 배율/분대원) · 한글 전용 · 구매 가능 시 딥틸 #167C6E(분대원 웜골드 #D99326) 버튼 + 구매 직후 "공격력 UP! +X DPS" 팝업.
        · 펼침 카드 안 [전체 지도][▶ 바로 플레이] 바로 아래에 배치 — 카드 헤더·시작 버튼·보드가 한 화면에 함께 보인다.
     ④ 감금 영웅(HELP!) 구출 — 코스 46% 측면 우리를 쏴서 부수면 빅 웨폰 영웅 합류(+5 분대 · ATK ×2 · 3D 영웅 추격).
     ⑤ 막판 거대 보스 「LAST WAR 워로드」 — 75%부터 HP 바 노출 · 압박 돌진(3회 돌파 시 분대 붕괴)
        → 도달 전 녹이면 VICTORY! + 별 1~3 + 대량 보상, 실패해도 NEW BEST! + 코인 보존 + 바로 강화 유도.
     + lwSfx: WebAudio 기반 라스트워 전용 찰진 효과음 8종(barrelHit·barrelBreak·gateGood·gateBad·rescue·upgrade·newBest·victory)
       — GameAudio 뮤트/볼륨 설정 존중, audio.js 무수정.

   금지: 평면 RingGeometry · Sprite · 캔버스 원호(ctx.arc) 0개 — 모든 비주얼은 3D 메쉬 + 웜크림/딥틸 고대비 UI.
   공개: window.LastWar = window.CPL.LASTWAR = V (version 152)
   ──────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';
if (!root) return;

var VERSION = 180;
var TAU = Math.PI * 2;

/* ================================================================ 0) 공용 헬퍼 · 토큰 */
function getD() { return root.CPL || null; }
function getW() { return (root.CPL && root.CPL.W) ? root.CPL.W : null; }
function getDoc() { return root.document || null; }
function num(v, d) { v = +v; return isFinite(v) ? v : d; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function nowMs() { try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); } catch (e) { return Date.now(); } }

/* v160 리뉴얼: 원색 100% 채도 → 채도 35~50% 소프트 팔레트 (accent / tint / ink).
   --lwc(강조) · --lwTint(카드 상단 소프트 틴트) · --lwInk(틴트 위 글자) */
var COL = {
  cream: '#FFF9EE', paper: '#F3EFE8', teal: '#1E5B52', tealDark: '#123B38', ink: '#1F2933', sub: '#6E787C',
  gold: '#D99326', green: '#167C6E', hp: '#E84545',
  blue: '#4A78D0', blueTint: '#EAF1FB', blueInk: '#2B58A8',
  red: '#D06A57', redTint: '#FCECE8', redInk: '#B04632',
  orange: '#C98A2E', orangeTint: '#FBF1DF', orangeInk: '#94600F',
  purple: '#7C65C9', purpleTint: '#F0ECFA', purpleInk: '#593F9E'
};

/* ================================================================ 1) 4종 영구 업그레이드 정의 */
var UPGRADES = [
  /* v180: Last Warzone 정석 가격 곡선 — 1단계 50코인 · 이후 ×1.5배 (구 저장 레벨은 그대로 유지) */
  { id: 'rate',  ko: '연사',      en: 'FIRE RATE', color: COL.blue,   tint: COL.blueTint,   ink: COL.blueInk,   statKo: '발사속도', ic: 'rate',  cur: 'coins',  curKo: '코인', max: 15, base: 50, growth: 1.5, per: 0.08,
    desc: '초당 발사수 +8% / Lv' },
  { id: 'atk',   ko: '공격력',    en: 'DAMAGE',    color: COL.red,    tint: COL.redTint,    ink: COL.redInk,    statKo: '공격력',   ic: 'atk',   cur: 'coins',  curKo: '코인', max: 20, base: 50, growth: 1.5, per: 0.10,
    desc: '탄 데미지 +10% / Lv · Lv.7 어설트 라이플 · Lv.12 SMG' },
  { id: 'rev',   ko: '수익',      en: 'REVENUE',   color: COL.orange, tint: COL.orangeTint, ink: COL.orangeInk, statKo: '수익 배율', ic: 'rev',   cur: 'coins',  curKo: '코인', max: 15, base: 50, growth: 1.5, per: 0.15,
    desc: '처치·장벽 코인 +15% / Lv' },
  /* v180: 시작 분대원 +1 은 보석(gems)으로 구매 — 15분 무료 상자 보석 1개로 즉시 구매 가능 */
  { id: 'squad', ko: '시작 분대원', en: 'SOLDIER',   color: COL.purple, tint: COL.purpleTint, ink: COL.purpleInk, statKo: '분대원',   ic: 'squad', cur: 'gems', curKo: '보석', max: 5, base: 1, growth: 1.5, per: 1,
    desc: '시작 아군 +1명 / Lv' }
];
var UP_BY_ID = {};
for (var _u = 0; _u < UPGRADES.length; _u++) UP_BY_ID[UPGRADES[_u].id] = UPGRADES[_u];

/* 인런 장벽 해방 보상 사이클 — v180: 깨면 바로 뒤 +1 / ×2 게이트 오픈이 먼저 온다 */
var REWARD_CYCLE = ['squad', 'mul', 'atk', 'squad', 'rate'];
var REWARD_META = {
  squad: { ko: '+1 아군', short: '+1 아군', color: '#16A34A' },
  mul:   { ko: '분대 ×2', short: '×2 분대', color: '#0EA5E9' },
  atk:   { ko: 'ATK +150%', short: 'ATK +150%', color: '#DC2626' },
  rate:  { ko: '연사 ×2', short: '연사 ×2', color: '#2563EB' },
  coin:  { ko: '+코인', short: '+코인', color: '#EA580C' }
};

/* ================================================================ 1-b) v180 Last Warzone 공식 정석 — 햅틱 · 무기 3단 진화 · 보석 마일스톤 · 무료 상자 */
var FREE_CHEST_MS = 15 * 60 * 1000;   /* 15분 쿨타임 무료 상자 */
var FREE_CHEST_COINS = 100, FREE_CHEST_GEMS = 1;
var GEM_MILESTONES = [
  { idx: 0, pct: 33, gems: 1 },
  { idx: 1, pct: 66, gems: 1 },
  { idx: 2, pct: 99, gems: 2 }
];
/* v180 무기 3단 자동 진화 — DAMAGE(atk) 레벨 연동. 탄환은 기존 4계열 InstancedMesh 풀을 그대로 재사용한다. */
var GUN_TIERS = [
  { tier: 1, from: 1,  ko: '기본총',        en: 'BASIC GUN',      dmgK: 1.0,  rateK: 1.0,  col: 0xf2f7ff, col2: 0xc9d5e6, css: '#E8F1FF', shot: 'cone',  fam: 'arrow' },
  { tier: 2, from: 7,  ko: '어설트 라이플', en: 'ASSAULT RIFLE',  dmgK: 1.5,  rateK: 1.2,  col: 0xff7a1a, col2: 0xffb347, css: '#FF8A1E', shot: 'cone',  fam: 'arrow' },
  { tier: 3, from: 12, ko: '서브머신건',    en: 'SMG',            dmgK: 2.25, rateK: 1.6,  col: 0xff2f3a, col2: 0x2ef2ff, css: '#FF3344', shot: 'arrow', fam: 'arrow' }
];
/* v180 햅틱 패턴 — 음소거(muted)와 별도, D.settings.haptic !== false / game.settings.vibration !== false 존중 */
var HAPTIC = {
  tire: [18],
  gate: [12],
  squad: [14, 18],
  bossHit: [10],
  weapon: [15, 22, 32],
  bossKill: [30, 20, 45],
  hurt: [40, 20, 40]
};
var BOSS_HIT_HAPTIC_MS = 140;
var hapticState = { calls: 0, last: null, blocked: 0, skips: 0, lastAt: -999, lastBossAt: -999 };
function hapticEnabled(Dd) {
  Dd = Dd || getD();
  try {
    if (Dd) {
      if (Dd.settings && Dd.settings.haptic === false) return false;
      var st = Dd.game && Dd.game.settings;
      if (st) {
        if (st.haptic === false) return false;
        if (st.vibration === false) return false;   /* 기존 v96 진동 스위치도 함께 존중 */
      }
    }
    var H = root.CPL_HAPTICS;
    if (H && typeof H.isEnabled === 'function') { try { if (H.isEnabled() === false) return false; } catch (e0) {} }
  } catch (e) {}
  return true;
}
function rushHaptic(pattern) {
  try {
    if (pattern == null) return false;
    if (!hapticEnabled(getD())) { hapticState.skips++; return false; }
    var nav = root.navigator;
    if (!nav || typeof nav.vibrate !== 'function') { hapticState.skips++; return false; }
    var p = (pattern && typeof pattern.length === 'number' && typeof pattern !== 'string') ? Array.prototype.slice.call(pattern) : pattern;
    var r = nav.vibrate(p);
    if (r === false) { hapticState.blocked++; return false; }
    hapticState.calls++; hapticState.last = p; hapticState.lastAt = nowMs();
    return true;
  } catch (e) { hapticState.blocked++; return false; }
}
function gunTierFor(atkLv) {
  var lv = Math.max(0, Math.floor(num(atkLv, 0)));
  return lv >= 12 ? 3 : lv >= 7 ? 2 : 1;
}
function gunInfo(tier) {
  tier = Math.max(1, Math.min(3, Math.floor(num(tier, 1)) || 1));
  return GUN_TIERS[tier - 1];
}
function gunDmgK(tier) { return gunInfo(tier).dmgK; }
function gunRateK(tier) { return gunInfo(tier).rateK; }
function gunCol(tier, i) { var g = gunInfo(tier); return (i & 1) ? g.col2 : g.col; }
function gunTierName(tier) { return gunInfo(tier).ko; }
var BARRIER_FRACS = [0.08, 0.20, 0.32, 0.58, 0.68];   /* 장벽이 분대 앞에 닿는 진행률 */
var RESCUE_FRAC = 0.46;                                /* HELP! 감금 영웅 */
var BOSS_FRAC = 0.75;                                  /* 막판 거대 보스 워로드 */
var BARRIER_HALF_W = 1.35, BARRIER_LANE_X = 2.5;
var RESCUE_X = 3.75, RESCUE_HALF_W = 0.95;
var BOSS_HOLD_Z = -13.0, BOSS_DASH_Z = -4.6, BOSS_HALF_W = 1.72;
var SQUAD_CAP = 140;
var ATK_MULT_CAP = 8, RATE_MUL_CAP = 4;
var FIRECD_FLOOR = 0.022;
/* v162: 배럴 파괴 손맛 — 연속 격파 콤보 창 · 미세 셰이크 세기/쿨다운(상한 RUSH_SHAKE_MAX 0.03 이하) */
var LW_BREAK_COMBO_WINDOW = 2.6;   /* 초 안에 다음 장벽을 부수면 연속 격파 */
var LW_BREAK_SHAKE = 0.02;         /* 미세 흔들림(≤0.03) — 일반 피격 0.03 보다 약하게 */
var LW_BREAK_SHAKE_CD = 0.16;      /* 연속 격파가 겹쳐도 셰이크는 0.16초에 1회만(과도한 진동 0) */
/* v185 병렬 2(#73335) — 타이어·배럴 장벽 피격 피해 배율: 초반 낱개 분대(0.5 피해)로도 다가오는 동안 시원하게 부서진다 */
var BARRIER_DMG_K = 4;

/* ================================================================ 2) 순수 로직 (업그레이드 · 장벽 · 진행도 · 별) */
function cost(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return 0;
  lv = Math.max(0, Math.floor(num(lv, 0)));
  if (u.linear) return Math.max(1, Math.round(u.base + (u.step || 1) * lv));
  return Math.max(1, Math.round(u.base * Math.pow(u.growth, lv)));
}
function maxLv(id) { var u = UP_BY_ID[id]; return u ? u.max : 0; }
function upgradeEffect(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return 0;
  lv = Math.max(0, Math.min(u.max, Math.floor(num(lv, 0))));
  return u.per * lv;
}
/* 업그레이드 4종의 출발 DPS 견적 — 분대원 1명 = 5 DPS(탄 데미지 1 × 초당 5발) 기준 */
function estimateDps(lvls) {
  lvls = lvls || {};
  var sq = 1 + Math.max(0, num(lvls.squad, 0));
  var atk = 1 + 0.10 * Math.max(0, num(lvls.atk, 0));
  var rate = 1 + 0.08 * Math.max(0, num(lvls.rate, 0));
  return Math.round(sq * 5 * atk * rate * 10) / 10;
}
function popupText(id, delta) {
  var u = UP_BY_ID[id]; if (!u) return '';
  if (id === 'rev') return '수익 UP! +15% 코인';
  return u.ko + ' UP! +' + (Math.round(num(delta, 0) * 10) / 10) + ' DPS';
}
function effText(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return '';
  lv = Math.max(0, Math.min(u.max, Math.floor(num(lv, 0))));
  if (id === 'rate') return '초당 발사 +' + Math.round(u.per * lv * 100) + '% → +' + Math.round(u.per * (lv + 1) * 100) + '%';
  if (id === 'atk') return '공격력 +' + Math.round(u.per * lv * 100) + '% → +' + Math.round(u.per * (lv + 1) * 100) + '%';
  if (id === 'rev') return '코인 수익 +' + Math.round(u.per * lv * 100) + '% → +' + Math.round(u.per * (lv + 1) * 100) + '%';
  if (id === 'squad') return '시작 아군 ' + (1 + lv) + '명 → ' + (2 + lv) + '명';
  return '';
}
/* v160: 카드별 현재 지표 — 전 카드 "DPS 5" 중복 표기 제거, 카드에 맞는 값만 정확히 표시 */
function statValue(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return { ko: '', val: '' };
  lv = Math.max(0, Math.min(u.max, Math.floor(num(lv, 0))));
  if (id === 'squad') return { ko: u.statKo, val: (1 + lv) + '명' };
  return { ko: u.statKo, val: '×' + (1 + u.per * lv).toFixed(2) };
}

/* 장벽 HP — 스테이지 1의 25 에서 스테이지 30의 ~10K 까지 (idx 는 판 안 순번) */
function barrierHP(stage, idx) {
  stage = Math.max(1, Math.floor(num(stage, 1)));
  idx = Math.max(0, Math.floor(num(idx, 0)));
  return Math.max(5, Math.round(25 * Math.pow(1.20, stage - 1) * Math.pow(1.18, idx)));
}
function fmtHP(hp) {
  hp = Math.max(0, Math.round(num(hp, 0)));
  if (hp < 1000) return String(hp);
  var k = Math.round(hp / 100) / 10;
  return (k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)) + 'K';
}
function fmtNum(n) { n = Math.max(0, Math.round(num(n, 0))); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function rewardOf(idx) { return REWARD_CYCLE[((Math.max(0, idx | 0) % REWARD_CYCLE.length) + REWARD_CYCLE.length) % REWARD_CYCLE.length]; }
function barrierXOf(idx) { return (idx % 2 === 0) ? -BARRIER_LANE_X : BARRIER_LANE_X; }
function rescueHP(stage) { return Math.max(30, Math.round(barrierHP(stage, 2) * 0.8)); }
function bossHP(dps, stage) {
  dps = Math.max(0, num(dps, 0)); stage = Math.max(1, Math.floor(num(stage, 1)));
  /* v163(44263): 스테이지별 보스 HP 스케일링 상향 — S.1 9초 · S.2 10초는 기존 그대로, S.3+ 는 10 + (stage-2)×2 초 */
  var secs = stage <= 2 ? (8 + (stage % 3)) : (10 + (stage - 2) * 2);
  return Math.max(80, Math.round(dps * secs));
}
function starsFor(trample) { trample = Math.max(0, trample | 0); return trample <= 0 ? 3 : (trample === 1 ? 2 : 1); }
function pctOf(traveled, length) {
  length = Math.max(1e-6, num(length, 1));
  return Math.floor(clamp(num(traveled, 0) / length, 0, 1) * 100 + 1e-6);
}
function starGlyphs(n) { var s = '', k = Math.max(0, Math.min(3, n | 0)); for (var i = 0; i < 3; i++) s += (i < k ? '★' : '☆'); return s; }
/* v180: 숫자 타이어 스택 정석 사다리 — 25 → 200 → 805 → 2K (fmtHP 가 그대로 표기) */
var TIRE_LADDER = [25, 200, 805, 2000];
function tireLadderText() { return TIRE_LADDER.map(fmtHP).join(' / '); }
function fmtCd(ms) {
  ms = Math.max(0, Math.ceil(num(ms, 0) / 1000) * 1000);
  var s = Math.floor(ms / 1000), m = Math.floor(s / 60); s = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

/* ================================================================ 3) 영구 저장 (D.game.arcade.lastwar) */
function ensure(Dd) {
  Dd = Dd || getD(); if (!Dd) return null;
  var a = Dd.game && Dd.game.arcade; if (!a) return null;
  var st = a.lastwar;
  if (!st || typeof st !== 'object') st = a.lastwar = {};
  if (!st.lv || typeof st.lv !== 'object') st.lv = {};
  for (var i = 0; i < UPGRADES.length; i++) {
    var u = UPGRADES[i];
    st.lv[u.id] = clamp(Math.floor(num(st.lv[u.id], 0)), 0, u.max);
  }
  st.bestPct = clamp(Math.floor(num(st.bestPct, 0)), 0, 100);
  st.bestStage = Math.max(0, Math.floor(num(st.bestStage, 0)));
  st.runs = Math.max(0, Math.floor(num(st.runs, 0)));
  st.wins = Math.max(0, Math.floor(num(st.wins, 0)));
  st.coinsEarned = Math.max(0, Math.floor(num(st.coinsEarned, 0)));
  st.gems = Math.max(0, Math.floor(num(st.gems, 0)));           /* v180: 보석 지갑(병사 +1 · 마일스톤 · 무료 상자) */
  st.chestAt = Math.max(0, Math.floor(num(st.chestAt, 0)));     /* v180: 마지막 무료 상자 수령 시각(ms) */
  st.chests = Math.max(0, Math.floor(num(st.chests, 0)));
  st.weaponSeen = clamp(Math.floor(num(st.weaponSeen, 0)), 0, 3); /* v180: 마지막 NEW WEAPON! 해금 단계 */
  return st;
}
function walletOf(Dd, cur, st) {
  if (cur === 'gems') return Math.max(0, Math.floor(num(st && st.gems, 0)));
  return +(Dd && Dd.game && Dd.game[cur]) || 0;
}
function canBuy(Dd, id) {
  Dd = Dd || getD(); var u = UP_BY_ID[id]; if (!Dd || !u) return { ok: false, reason: 'unknown' };
  var st = ensure(Dd); if (!st) return { ok: false, reason: 'nostate' };
  var lv = st.lv[id] | 0; if (lv >= u.max) return { ok: false, reason: 'max', lv: lv, cost: 0, cur: u.cur, have: 0 };
  var c = cost(id, lv); var have = walletOf(Dd, u.cur, st);
  return { ok: have >= c, reason: have >= c ? null : 'poor', lv: lv, cost: c, cur: u.cur, have: have };
}
function buy(Dd, id) {
  Dd = Dd || getD(); if (!Dd) return { ok: false, reason: 'noctx' };
  var u = UP_BY_ID[id]; if (!u) return { ok: false, reason: 'unknown' };
  var st = ensure(Dd); if (!st) return { ok: false, reason: 'nostate' };
  var lv = st.lv[id] | 0; if (lv >= u.max) return { ok: false, reason: 'max', id: id, lv: lv };
  var c = cost(id, lv); var have = walletOf(Dd, u.cur, st);
  if (have < c) return { ok: false, reason: 'poor', id: id, lv: lv, cost: c, cur: u.cur, have: have };
  var before = estimateDps(st.lv);
  if (u.cur === 'gems') st.gems = Math.max(0, (st.gems | 0) - c);
  else Dd.game[u.cur] = have - c;
  st.lv[id] = lv + 1;
  var after = estimateDps(st.lv);
  var newWeapon = null;
  if (id === 'atk') {
    var gt = gunTierFor(st.lv.atk | 0);
    if (gt >= 2 && gt > (st.weaponSeen | 0)) { st.weaponSeen = gt; newWeapon = gunInfo(gt); }
  }
  try { if (typeof Dd.save === 'function') Dd.save(); } catch (e) {}
  var delta = Math.round((after - before) * 10) / 10;
  var pop = popupText(id, delta);
  if (newWeapon) pop += ' · NEW WEAPON! ' + newWeapon.ko;
  return { ok: true, id: id, lv: lv + 1, cost: c, cur: u.cur, dps: after, delta: delta, pop: pop, newWeapon: newWeapon };
}
/* ---- v180: 15분 쿨타임 무료 상자 (코인 + 보석 1개, 즉시 병사 +1 구매 가능) ---- */
function chestState(Dd, now) {
  Dd = Dd || getD(); var st = ensure(Dd);
  now = now == null ? Date.now() : +now;
  if (!st) return { ready: false, reason: 'nostate', remainMs: FREE_CHEST_MS, readyAt: now + FREE_CHEST_MS, coins: FREE_CHEST_COINS, gems: FREE_CHEST_GEMS };
  var last = Math.max(0, num(st.chestAt, 0));
  var remain = last > 0 ? Math.max(0, FREE_CHEST_MS - (now - last)) : 0;
  return { ready: remain <= 0, remainMs: remain, lastAt: last, readyAt: last > 0 ? last + FREE_CHEST_MS : now, coins: FREE_CHEST_COINS, gems: FREE_CHEST_GEMS };
}
function claimChest(Dd, now) {
  Dd = Dd || getD(); var st = ensure(Dd); if (!st || !Dd.game) return { ok: false, reason: 'nostate' };
  now = now == null ? Date.now() : +now;
  var cs = chestState(Dd, now);
  if (!cs.ready) return { ok: false, reason: 'cooldown', remainMs: cs.remainMs, readyAt: cs.readyAt };
  Dd.game.coins = (+Dd.game.coins || 0) + FREE_CHEST_COINS;
  st.gems = Math.max(0, (st.gems | 0) + FREE_CHEST_GEMS);
  st.chestAt = now; st.chests = (st.chests | 0) + 1;
  try { if (typeof Dd.save === 'function') Dd.save(); } catch (e) {}
  return { ok: true, coins: FREE_CHEST_COINS, gems: FREE_CHEST_GEMS, chestAt: now, nextAt: now + FREE_CHEST_MS, remainMs: FREE_CHEST_MS };
}

/* ================================================================ 4) lwSfx — 라스트워 전용 WebAudio 효과음 8종
   기존 audio.js 는 무수정. GameAudio.isMuted()/getVolumes() 와 D.game.settings 를 존중해 뮤트면 0(무음·false).
   모든 호출은 예외 0 · 스로틀 · 오디오 미지원(jsdom 등) 안전 강등. */
var lwSfx = (function () {
  var ctx = null, last = {}, stats = { plays: 0, blocked: 0, errors: 0, byName: {} };
  var MIN = { barrelHit: 0.06, barrelBreak: 0.05, gateGood: 0.08, gateBad: 0.12, rescue: 0.25, upgrade: 0.08, newBest: 0.4, victory: 0.5 };
  var NAMES = ['barrelHit', 'barrelBreak', 'gateGood', 'gateBad', 'rescue', 'upgrade', 'newBest', 'victory'];
  function volK() {
    try {
      var GA = root.GameAudio || null, k = 1, used = false;
      if (GA) {
        if (typeof GA.isMuted === 'function' && GA.isMuted()) return 0;
        if (typeof GA.getVolumes === 'function') {
          var vv = GA.getVolumes();
          if (vv && vv.sfx != null) { var s = +vv.sfx; if (!(s > 0)) return 0; k = clamp(s, 0, 1); used = true; }
        }
      }
      var Dd = getD(); var st = Dd && Dd.game && Dd.game.settings;
      if (st) {
        if (st.muted) return 0;
        if (!used && st.sfx != null) { var s2 = +st.sfx; if (!(s2 > 0)) return 0; k = clamp(s2, 0, 1); }
      }
      return k;
    } catch (e) { return 0; }
  }
  function getCtx() {
    try {
      if (ctx) { if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} } return ctx; }
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
      ctx = new AC();
      if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} }
      return ctx;
    } catch (e) { stats.errors++; ctx = null; return null; }
  }
  function tone(c, t0, o) {
    var dur = Math.max(0.02, o.dur || 0.15), vol = Math.max(0.0002, o.vol || 0.15);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'triangle';
    if (osc.frequency) {
      if (osc.frequency.setValueAtTime) osc.frequency.setValueAtTime(o.f, t0);
      else osc.frequency.value = o.f;
      if (o.to != null && osc.frequency.exponentialRampToValueAtTime) { try { osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + dur); } catch (e) { try { osc.frequency.value = o.to; } catch (e2) {} } }
    }
    var out = osc;
    if (o.lp && c.createBiquadFilter) { var fl = c.createBiquadFilter(); fl.type = 'lowpass'; try { fl.frequency.value = o.lp; } catch (e) {} try { osc.connect(fl); } catch (e) {} out = fl; }
    try { out.connect(g); g.connect(c.destination); } catch (e) {}
    try {
      var a = Math.min(dur * 0.5, o.attack || 0.006);
      if (g.gain.setValueAtTime) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); }
      else g.gain.value = vol;
    } catch (e) { try { g.gain.value = vol; } catch (e2) {} }
    try { osc.start(t0); osc.stop(t0 + dur + 0.03); } catch (e) {}
  }
  function noise(c, t0, o) {
    var dur = Math.max(0.02, o.dur || 0.08), vol = Math.max(0.0002, o.vol || 0.08), sr = 22050;
    if (!c.createBuffer || !c.createBufferSource) return;
    var buf = null;
    try { buf = c.createBuffer(1, Math.max(8, Math.floor(sr * dur)), sr); } catch (e) {}
    if (!buf) return;
    try { var d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); } catch (e) {}
    var src = c.createBufferSource(); try { src.buffer = buf; } catch (e) {}
    var out = src, fl = null;
    if (c.createBiquadFilter) {
      fl = c.createBiquadFilter(); try { fl.type = o.ftype || 'bandpass'; fl.frequency.value = o.f || 1200; if (o.q != null) fl.Q.value = o.q; } catch (e) {}
      try { src.connect(fl); } catch (e) {} out = fl;
    }
    var g = c.createGain(); try { out.connect(g); g.connect(c.destination); } catch (e) {}
    try { if (g.gain.setValueAtTime) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); } else g.gain.value = vol; } catch (e) {}
    try { src.start(t0); src.stop(t0 + dur + 0.02); } catch (e) {}
  }
  function play(name, build) {
    stats.byName[name] = stats.byName[name] || 0;
    try {
      var k = volK(); if (!(k > 0)) { stats.blocked++; return false; }
      var t = nowMs(); if (last[name] != null && (t - last[name]) < (MIN[name] || 0) * 1000) { stats.blocked++; return false; }
      var c = getCtx(); if (!c || c.state !== 'running') { stats.blocked++; return false; }
      last[name] = t;
      build(c, num(c.currentTime, 0), k);
      stats.plays++; stats.byName[name]++;
      return true;
    } catch (e) { stats.errors++; return false; }
  }
  var api = {
    /* 장벽 타격 — 짧은 고음 "탁!" (연속 피격 스로틀 60ms) */
    barrelHit: function () { return play('barrelHit', function (c, t, k) {
      tone(c, t, { f: 1480, to: 880, type: 'square', dur: 0.045, vol: 0.085 * k, lp: 4200, attack: 0.002 });
      tone(c, t, { f: 2100, to: 1680, type: 'triangle', dur: 0.03, vol: 0.05 * k, attack: 0.002 });
      noise(c, t, { f: 2600, q: 1.0, dur: 0.03, vol: 0.06 * k });
    }); },
    /* 장벽 파괴 — 묵직한 팝 + 동전 반짝임 */
    barrelBreak: function () { return play('barrelBreak', function (c, t, k) {
      tone(c, t, { f: 180, to: 48, type: 'sine', dur: 0.22, vol: 0.34 * k, attack: 0.004 });
      noise(c, t, { f: 900, q: 0.8, dur: 0.13, vol: 0.14 * k });
      tone(c, t + 0.05, { f: 1318.5, type: 'triangle', dur: 0.12, vol: 0.10 * k });
      tone(c, t + 0.11, { f: 1760, type: 'sine', dur: 0.14, vol: 0.09 * k });
      tone(c, t + 0.17, { f: 2637, type: 'sine', dur: 0.10, vol: 0.05 * k });
    }); },
    /* +N / ×2 게이트 통과 — 상승 아르페지오 "띠링!" */
    gateGood: function () { return play('gateGood', function (c, t, k) {
      var ns = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < ns.length; i++) tone(c, t + i * 0.055, { f: ns[i], type: 'triangle', dur: 0.16, vol: 0.13 * k });
      tone(c, t + 0.22, { f: 1568, type: 'sine', dur: 0.14, vol: 0.06 * k });
      noise(c, t + 0.04, { ftype: 'highpass', f: 5200, dur: 0.16, vol: 0.035 * k });
    }); },
    /* -N 게이트 — 짧은 하강 버저 */
    gateBad: function () { return play('gateBad', function (c, t, k) {
      tone(c, t, { f: 330, to: 185, type: 'square', dur: 0.26, vol: 0.10 * k, lp: 1400 });
      tone(c, t + 0.02, { f: 165, to: 110, type: 'sawtooth', dur: 0.24, vol: 0.07 * k, lp: 700 });
    }); },
    /* HELP! 영웅 구출 합류 — 영웅 팡파르 */
    rescue: function () { return play('rescue', function (c, t, k) {
      var ns = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < ns.length; i++) {
        tone(c, t + i * 0.085, { f: ns[i], type: 'triangle', dur: 0.18, vol: 0.14 * k });
        tone(c, t + i * 0.085, { f: ns[i] * 1.5, type: 'sine', dur: 0.16, vol: 0.06 * k });
      }
      var ch = [1046.5, 1318.5, 1568];
      for (var j = 0; j < ch.length; j++) tone(c, t + 0.36, { f: ch[j], type: 'triangle', dur: 0.4, vol: 0.09 * k });
      noise(c, t + 0.3, { ftype: 'highpass', f: 6200, dur: 0.32, vol: 0.04 * k });
    }); },
    /* 강화 구매 — 경쾌한 "철컥 + 띠링!" */
    upgrade: function () { return play('upgrade', function (c, t, k) {
      noise(c, t, { f: 3400, q: 1.2, dur: 0.045, vol: 0.10 * k });
      tone(c, t + 0.01, { f: 190, to: 78, type: 'sine', dur: 0.09, vol: 0.22 * k });
      tone(c, t + 0.07, { f: 783.99, type: 'triangle', dur: 0.14, vol: 0.12 * k });
      tone(c, t + 0.13, { f: 1046.5, type: 'triangle', dur: 0.18, vol: 0.11 * k });
      tone(c, t + 0.19, { f: 1568, type: 'sine', dur: 0.16, vol: 0.06 * k });
    }); },
    /* NEW BEST! 갱신 징글 */
    newBest: function () { return play('newBest', function (c, t, k) {
      var ns = [659.25, 783.99, 1046.5, 1318.5, 1567.98];
      for (var i = 0; i < ns.length; i++) tone(c, t + i * 0.07, { f: ns[i], type: 'triangle', dur: 0.2, vol: 0.12 * k });
      tone(c, t + 0.36, { f: 2093, type: 'sine', dur: 0.22, vol: 0.06 * k });
      noise(c, t + 0.1, { ftype: 'highpass', f: 7000, dur: 0.3, vol: 0.035 * k });
    }); },
    /* 보스 격파 VICTORY! 축하 화음 */
    victory: function () { return play('victory', function (c, t, k) {
      var chord = [261.63, 329.63, 392, 523.25];
      for (var i = 0; i < chord.length; i++) tone(c, t, { f: chord[i], type: 'sawtooth', dur: 0.5, vol: 0.07 * k, lp: 2400 });
      tone(c, t, { f: 65.4, type: 'sine', dur: 0.6, vol: 0.3 * k });
      var arp = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var j = 0; j < arp.length; j++) tone(c, t + 0.05 + j * 0.08, { f: arp[j], type: 'triangle', dur: 0.18, vol: 0.11 * k });
      tone(c, t + 0.5, { f: 1568, type: 'triangle', dur: 0.5, vol: 0.09 * k });
      tone(c, t + 0.5, { f: 2093, type: 'sine', dur: 0.5, vol: 0.05 * k });
      noise(c, t + 0.2, { ftype: 'highpass', f: 5600, dur: 0.5, vol: 0.045 * k });
    }); },
    names: NAMES.slice(),
    unlock: function () { try { return !!getCtx(); } catch (e) { return false; } },
    _resetThrottle: function () { last = {}; return true; },
    _stats: function () { return { plays: stats.plays, blocked: stats.blocked, errors: stats.errors, byName: Object.assign({}, stats.byName), hasCtx: !!ctx, state: ctx ? ctx.state : null }; },
    _reset: function () { last = {}; stats.plays = 0; stats.blocked = 0; stats.errors = 0; stats.byName = {}; ctx = null; return true; },
    _setCtx: function (c) { ctx = c || null; return true; }
  };
  return api;
})();

/* 라스트워 SFX — 첫 사용자 제스처(포인터/터치/키/클릭)에서 AudioContext 잠금 해제 */
function armSfxUnlock() {
  try {
    if (root.__lwSfxArmed) return; var doc = getDoc(); if (!doc || !doc.addEventListener) return;
    root.__lwSfxArmed = true;
    var on = function () { try { lwSfx.unlock(); } catch (e) {} };
    ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach(function (ev) { try { doc.addEventListener(ev, on, { passive: true }); } catch (e) { try { doc.addEventListener(ev, on, false); } catch (e2) {} } });
  } catch (e) {}
}

/* ================================================================ 5) 3D 오브젝트 — 전부 3D 메쉬(평면 링·스프라이트·ctx.arc 0) */
function T3() { return root.THREE || null; }
function disposeObj(obj) {
  if (!obj) return;
  try { if (obj.parent) obj.parent.remove(obj); } catch (e) {}
  try {
    obj.traverse(function (o) {
      if (o.geometry && o.geometry.dispose) { try { o.geometry.dispose(); } catch (e) {} }
      if (o.material) {
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        for (var i = 0; i < ms.length; i++) {
          var m = ms[i]; if (!m) continue;
          try { if (m.map && m.map.dispose) m.map.dispose(); } catch (e) {}
          try { if (m.dispose) m.dispose(); } catch (e) {}
        }
      }
    });
  } catch (e) {}
}
/* 웜크림/딥틸 숫자·문구 판 — 캔버스 텍스처를 3D Box 정면에 입힌다(원호 0 · 사각 프레임) */
function makePlate(w, h) {
  var doc = getDoc(), T = T3(); if (!doc || !doc.createElement || !T) return null;
  try {
    var c = doc.createElement('canvas'); c.width = w; c.height = h;
    var tex = new T.CanvasTexture(c);
    try { if (T.sRGBEncoding != null) tex.encoding = T.sRGBEncoding; } catch (e) {}
    try { if (T.LinearFilter) { tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearFilter; } } catch (e) {}
    tex.needsUpdate = true;
    return { canvas: c, tex: tex };
  } catch (e) { return null; }
}
function drawPlate(pair, o) {
  if (!pair || !pair.canvas) return false;
  try {
    var c = pair.canvas, x = c.getContext && c.getContext('2d'); if (!x) return false;
    var W = c.width, H = c.height;
    x.fillStyle = o.bg || COL.cream; x.fillRect(0, 0, W, H);
    var bw = Math.max(10, Math.round(H * 0.11));
    x.fillStyle = o.border || COL.teal;
    x.fillRect(0, 0, W, bw); x.fillRect(0, H - bw, W, bw); x.fillRect(0, 0, bw, H); x.fillRect(W - bw, 0, bw, H);
    x.fillStyle = o.fg || COL.tealDark;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 ' + Math.round(H * (o.sub ? 0.46 : 0.74)) + 'px Jalnan, "여기어때 잘난체", sans-serif';
    x.fillText(String(o.text == null ? '' : o.text), W / 2, o.sub ? H * 0.40 : H * 0.54);
    if (o.sub) {
      x.font = '800 ' + Math.round(H * 0.24) + 'px Jalnan, "여기어때 잘난체", sans-serif';
      x.fillText(String(o.sub), W / 2, H * 0.77);
    }
    if (pair.tex) pair.tex.needsUpdate = true;
    return true;
  } catch (e) { return false; }
}

/* ① 장벽: 배럴 피라미드 / 타이어 스택 + HP 숫자 판 + 뒤 해방 게이트 */
function buildBarrier3D(R, bar) {
  var T = T3(); if (!T || !R || !R.scene) return null;
  try {
    var g = new T.Group(); g.name = 'LW_BARRIER_' + bar.idx;
    var stack = new T.Group();
    var bodyMat = new T.MeshLambertMaterial({ color: bar.variant === 0 ? 0xC0392B : 0x2E3A40 });
    var bandMat = new T.MeshLambertMaterial({ color: 0x23272C });
    if (bar.variant === 0) {
      var bpos = [[-0.86, 0.42], [0, 0.42], [0.86, 0.42], [-0.43, 1.24], [0.43, 1.24], [0, 2.06]];
      var bc = new T.CylinderGeometry(0.40, 0.40, 0.80, 10), br = new T.TorusGeometry(0.41, 0.06, 6, 12);
      for (var i = 0; i < bpos.length; i++) {
        var cyl = new T.Mesh(bc, bodyMat); cyl.position.set(bpos[i][0], bpos[i][1], 0); stack.add(cyl);
        var rg = new T.Mesh(br, bandMat); rg.rotation.x = Math.PI / 2; rg.position.set(bpos[i][0], bpos[i][1] + 0.17, 0); stack.add(rg);
      }
    } else {
      var tc = new T.TorusGeometry(0.40, 0.19, 6, 14);
      for (var k = 0; k < 4; k++) for (var s = 0; s < 2; s++) {
        var tr = new T.Mesh(tc, bandMat); tr.rotation.x = Math.PI / 2; tr.position.set(s === 0 ? -0.52 : 0.52, 0.2 + k * 0.38, 0); stack.add(tr);
      }
      var cap = new T.Mesh(new T.BoxGeometry(1.9, 0.14, 0.9), bodyMat); cap.position.set(0, 1.72, 0); stack.add(cap);
    }
    g.add(stack);

    var plate = makePlate(384, 128);
    drawPlate(plate, { text: bar.shown, bg: COL.cream, fg: COL.tealDark, border: COL.teal });
    var pm = new T.MeshBasicMaterial({ map: plate.tex, toneMapped: false, transparent: true });
    var sideM = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var hpMesh = new T.Mesh(new T.BoxGeometry(2.5, 0.86, 0.1), [sideM, sideM, sideM, sideM, pm, sideM]);
    hpMesh.position.set(0, 2.86, 0.12); g.add(hpMesh);
    bar.plate = plate; bar.tex = plate.tex; bar.hpMat = pm; bar.hpMesh = hpMesh;

    var rw = REWARD_META[bar.reward] || REWARD_META.coin;
    var gate = new T.Group(); gate.position.set(0, 0, -2.3);
    var pillarMat = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var pgeo = new T.BoxGeometry(0.18, 2.1, 0.18);
    var pillarL = new T.Mesh(pgeo, pillarMat); pillarL.position.set(-1.02, 1.05, 0);
    var pillarR = new T.Mesh(pgeo, pillarMat); pillarR.position.set(1.02, 1.05, 0);
    var beam = new T.Mesh(new T.BoxGeometry(2.3, 0.24, 0.24), pillarMat); beam.position.set(0, 2.22, 0);
    var gp = makePlate(384, 104); drawPlate(gp, { text: rw.short, bg: COL.cream, fg: rw.color, border: rw.color });
    var gpm = new T.MeshBasicMaterial({ map: gp.tex, toneMapped: false, transparent: true, opacity: 0.62 });
    var gs = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var gplate = new T.Mesh(new T.BoxGeometry(2.1, 0.58, 0.08), [gs, gs, gs, gs, gpm, gs]); gplate.position.set(0, 1.6, 0.02);
    gate.add(pillarL, pillarR, beam, gplate);
    g.add(gate);
    bar.gate = gate; bar.gatePlateObj = gp; bar.gateMat = gpm; bar.gateSide = gs; bar.pillarMat = pillarMat; bar.gateMesh = gplate;

    g.position.set(bar.x, 0, bar.z);
    R.scene.add(g);
    bar.group = g;
    return g;
  } catch (e) { bar.group = null; return null; }
}
function openGate(bar) {
  try {
    var rw = REWARD_META[bar.reward] || REWARD_META.coin;
    if (bar.gateMat) { bar.gateMat.opacity = 1; try { bar.gateMat.color && bar.gateMat.color.setHex(0xffffff); } catch (e) {} }
    if (bar.pillarMat) { try { bar.pillarMat.color.setHex(0xE8B04A); } catch (e) {} }
    drawPlate(bar.gatePlateObj, { text: 'OPEN!', sub: rw.short, bg: '#FFF6D8', fg: rw.color, border: '#E8A21A' });
    var T = T3();
    if (T && bar.gate && !bar.star) {
      var star = new T.Mesh(new T.OctahedronGeometry(0.42, 0), new T.MeshBasicMaterial({ color: 0xF4B63F, toneMapped: false }));
      star.position.set(0, 2.72, 0); star.name = 'LW_STAR'; bar.gate.add(star); bar.star = star;
    }
  } catch (e) {}
}

/* ④ HELP! 감금 영웅 우리 + 구출 후 빅 웨폰 영웅 */
function buildRescue3D(R, rc) {
  var T = T3(); if (!T || !R || !R.scene) return null;
  try {
    var g = new T.Group(); g.name = 'LW_RESCUE';
    var dark = new T.MeshLambertMaterial({ color: 0x39424B }), gold = new T.MeshLambertMaterial({ color: 0xE8B04A });
    /* 측면 플랫폼 */
    var plat = new T.Mesh(new T.BoxGeometry(2.3, 0.22, 1.5), new T.MeshLambertMaterial({ color: 0x6E7F86 })); plat.position.set(0, 0.02, 0); g.add(plat);
    /* 우리 기둥 4 + 위아래 토러스 링(3D) */
    var barGeo = new T.CylinderGeometry(0.05, 0.05, 2.0, 6);
    var bx = [-0.6, 0.6, -0.6, 0.6], bz = [-0.4, -0.4, 0.4, 0.4];
    for (var i = 0; i < 4; i++) { var b = new T.Mesh(barGeo, dark); b.position.set(bx[i], 1.08, bz[i]); g.add(b); }
    var ringGeo = new T.TorusGeometry(0.64, 0.085, 6, 16);
    var r1 = new T.Mesh(ringGeo, gold); r1.rotation.x = Math.PI / 2; r1.position.set(0, 0.2, 0); g.add(r1);
    var r2 = new T.Mesh(ringGeo, gold); r2.rotation.x = Math.PI / 2; r2.position.set(0, 2.06, 0); g.add(r2);
    /* 갇힌 영웅 — v164(44298): 원시 원통+원뿔 도형 → 실제 3D 클래스 영웅(1.5m · 무기 없이 우리 안에 갇힘) */
    var hero = new T.Group();
    rc.heroApi = null;
    try {
      var Wd0 = getW(); var Dbg0 = Wd0 && Wd0.arcadeDebug;
      if (Dbg0 && Dbg0.v164 && typeof Dbg0.v164.makeAlly === 'function') {
        var ca = Dbg0.v164.makeAlly(R, { name: 'LW_CAGED', scale: 1.0, height: 1.5, weapon: false });
        if (ca && ca.group) { ca.group.scale.setScalar(1.0); hero.add(ca.group); rc.heroApi = ca; }
      }
    } catch (eH) {}
    hero.position.set(0, 0.12, 0); g.add(hero); rc.gHero = hero;
    /* HELP! 간판 + HP 숫자 판 */
    var helpP = makePlate(320, 120); drawPlate(helpP, { text: 'HELP!', bg: '#DC2626', fg: '#FCFAF7', border: '#FCFAF7' });
    var helpM = new T.MeshBasicMaterial({ map: helpP.tex, toneMapped: false, transparent: true });
    var hs = new T.MeshLambertMaterial({ color: 0x7F1D1D });
    var helpMesh = new T.Mesh(new T.BoxGeometry(1.5, 0.56, 0.08), [hs, hs, hs, hs, helpM, hs]); helpMesh.position.set(0, 2.86, 0.05); g.add(helpMesh);
    var hpP = makePlate(320, 100); drawPlate(hpP, { text: fmtHP(rc.hp), bg: COL.cream, fg: COL.tealDark, border: '#E8A21A' });
    var hpM = new T.MeshBasicMaterial({ map: hpP.tex, toneMapped: false, transparent: true });
    var hps = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var hpMesh = new T.Mesh(new T.BoxGeometry(1.35, 0.42, 0.08), [hps, hps, hps, hps, hpM, hps]); hpMesh.position.set(0, 2.26, 0.05); g.add(hpMesh);
    rc.plateObj = hpP; rc.plateMat = hpM; rc.helpPlate = helpP; rc.helpMat = helpM;
    g.position.set(rc.x, 0, rc.z); R.scene.add(g); rc.group = g;
    return g;
  } catch (e) { rc.group = null; return null; }
}
/* v164(44298): HELP! 구출 영웅 — 원시 원통+원뿔+박스 대검 폐기.
   실제 3D 클래스 영웅(1.55m) + 3D GLB 대검(V134W · Sword_Big.glb)을 arcade 의 v164.makeAlly 로 빌려 온다.
   리더(1.55m × 1.11)와 같은 계열 스케일(×1.16)이라 갑자기 커지거나 작아 보이지 않는다. group.name='LW_HERO' 계약 유지. */
function disposeHero3D(h) {
  if (!h) return;
  try { if (h.api && h.api.dispose) h.api.dispose(); } catch (e) {}
  try { if (h.group && h.group.parent) h.group.parent.remove(h.group); } catch (e) {}
}
function disposeRescue3D(rc) {
  if (!rc) return;
  try { if (rc.heroApi && rc.heroApi.dispose) rc.heroApi.dispose(); } catch (e) {}
  rc.heroApi = null;
  try { if (rc.group) disposeObj(rc.group); } catch (e) {}
  rc.group = null;
}
function buildHero3D(R) {
  var Wd = getW();
  var api = null;
  try {
    var Dbg = Wd && Wd.arcadeDebug;
    if (Dbg && Dbg.v164 && typeof Dbg.v164.makeAlly === 'function') api = Dbg.v164.makeAlly(R, { name: 'LW_HERO', scale: 1.16, weapon: 'flame', height: 1.55 });
  } catch (e) { api = null; }
  if (!api || !api.group) {
    /* 폴백 — arcade v164 훅이 없어도 실제 클래스 영웅으로만 만든다(원시 도형 영웅 0) */
    try {
      var T = T3();
      if (T && Wd && Wd.makeClassHero) {
        var hero = Wd.makeClassHero('barbarian', { height: 1.55 });
        if (hero && hero.group) {
          var g = new T.Group(); g.name = 'LW_HERO'; g.add(hero.group); g.scale.setScalar(1.16);
          R.scene.add(g);
          api = { group: g, api: hero, play: function (n, ts) { try { if (hero.play) hero.play(n, ts || 1); } catch (e) {} }, update: function (dt) { try { if (hero.update) hero.update(dt); } catch (e) {} },
            dispose: function () { try { if (hero.dispose) hero.dispose(); } catch (e) {} try { if (g.parent) g.parent.remove(g); } catch (e) {} } };
        }
      }
    } catch (e2) { api = null; }
  }
  if (!api || !api.group) return null;
  try { R.scene.add(api.group); } catch (e3) {}
  return { group: api.group, weapon: null, api: api, name: 'LW_HERO' };
}

/* ⑤ 막판 거대 보스 「LAST WAR 워로드」 — v163(44261): 회색 박스 임시 보스 → Quaternius big/demon(레드 데몬) 풀 리깅 GLB 보스
   + 앤티크 골드 왕관 · 붉은 코어 · 거대 전쟁 도끼(3D 메쉬). GLB 미로드 시에만 기존 박스 골렘으로 폴백. */
function buildBoss3D(R, B) {
  var T = T3(); if (!T || !R || !R.scene) return null;
  try {
    var g = new T.Group(); g.name = 'LW_WARLORD';
    var Wd = getW();
    var trim = new T.MeshLambertMaterial({ color: 0xD9B877 }), iron = new T.MeshLambertMaterial({ color: 0x2E4B4A }), red = new T.MeshBasicMaterial({ color: 0xFF3B2F, toneMapped: false });
    var core = null, axe = null, eye = null, baseScale = 1.15, glb = null;
    try {
      if (Wd && typeof Wd.monClone === 'function') {
        glb = Wd.monClone('big/demon', { h: 4.7, shadow: true, tint: 0x5a1610, tintK: 0.12, emissive: 0x3a0c08, emissiveI: 0.32 });
      }
    } catch (eM) { glb = null; }
    if (glb && glb.group) {
      /* ⑥ 진짜 리깅 3D GLB 보스 — 레드 데몬(Idle/Walk/Run/Punch 클립) */
      g.add(glb.group);
      B.mon = glb.mon || glb; B.mixer = glb.mixer || null; B.acts = glb.acts || null; B.glb = true; baseScale = 1.0;
      var runAct = (glb.acts && (glb.acts.run || glb.acts.walk || glb.acts.idle)) || null;
      if (runAct && runAct.play) { try { runAct.play(); } catch (eA) {} }
      B.run = runAct; B.atk = (glb.acts && glb.acts.atk) || null;
      /* 머리 위 앤티크 골드 왕관(3D 메쉬) — 워로드 표식 */
      var crown = new T.Group(); crown.name = 'LW_CROWN';
      var cband = new T.Mesh(new T.CylinderGeometry(0.50, 0.58, 0.26, 8), trim); crown.add(cband);
      for (var ci = 0; ci < 5; ci++) { var sp = new T.Mesh(new T.ConeGeometry(0.12, 0.36, 5), trim); var ca = ci / 5 * TAU; sp.position.set(Math.sin(ca) * 0.44, 0.26, Math.cos(ca) * 0.44); crown.add(sp); }
      crown.position.set(0, 4.56, 0.05); g.add(crown);
      /* 가슴 붉은 코어(옥타헤드론) — 돌진 경고 중 반짝임 */
      core = new T.Mesh(new T.OctahedronGeometry(0.34, 0), red); core.position.set(0, 2.35, 1.05); core.name = 'LW_CORE'; g.add(core);
      /* 거대 전쟁 도끼 — 압박 돌진의 위압감(3D 메쉬) */
      axe = new T.Group();
      var handle = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 3.3, 6), trim); handle.position.y = 1.65; axe.add(handle);
      var blade = new T.Mesh(new T.BoxGeometry(1.5, 1.1, 0.18), iron); blade.position.set(0.55, 2.9, 0); axe.add(blade);
      var edge = new T.Mesh(new T.BoxGeometry(0.26, 1.2, 0.24), red); edge.position.set(1.32, 2.9, 0); axe.add(edge);
      axe.position.set(2.15, 0.4, 0.15); axe.rotation.z = -0.16; g.add(axe);
    } else {
      /* 폴백 — GLB 미로드 환경(오프라인 등)에서도 보스가 사라지지 않는 박스 골렘 */
      var body = new T.Mesh(new T.BoxGeometry(2.5, 2.1, 1.6), iron); body.position.y = 2.2; g.add(body);
      var chest = new T.Mesh(new T.BoxGeometry(1.5, 0.7, 1.7), trim); chest.position.y = 2.9; g.add(chest);
      var head = new T.Mesh(new T.BoxGeometry(1.05, 0.85, 0.95), iron); head.position.y = 3.72; g.add(head);
      var hornGeo = new T.ConeGeometry(0.2, 0.8, 6);
      var h1 = new T.Mesh(hornGeo, trim); h1.position.set(-0.42, 4.42, 0); g.add(h1);
      var h2 = new T.Mesh(hornGeo, trim); h2.position.set(0.42, 4.42, 0); g.add(h2);
      eye = new T.Mesh(new T.BoxGeometry(0.5, 0.14, 0.1), red); eye.position.set(0, 3.8, 0.5); g.add(eye);
      core = new T.Mesh(new T.OctahedronGeometry(0.46, 0), red); core.position.set(0, 2.2, 0.95); core.name = 'LW_CORE'; g.add(core);
      var shGeo = new T.CylinderGeometry(0.62, 0.62, 1.15, 8);
      var s1 = new T.Mesh(shGeo, trim); s1.rotation.z = Math.PI / 2; s1.position.set(-1.72, 3.0, 0); g.add(s1);
      var s2 = new T.Mesh(shGeo, trim); s2.rotation.z = Math.PI / 2; s2.position.set(1.72, 3.0, 0); g.add(s2);
      var legGeo = new T.BoxGeometry(0.78, 1.25, 0.95);
      var l1 = new T.Mesh(legGeo, iron); l1.position.set(-0.66, 0.62, 0); g.add(l1);
      var l2 = new T.Mesh(legGeo, iron); l2.position.set(0.66, 0.62, 0); g.add(l2);
      axe = new T.Group();
      var axHandle = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 3.4, 6), trim); axHandle.position.y = 1.7; axe.add(axHandle);
      var axBlade = new T.Mesh(new T.BoxGeometry(1.75, 1.25, 0.2), iron); axBlade.position.set(0.62, 3.0, 0); axe.add(axBlade);
      var axEdge = new T.Mesh(new T.BoxGeometry(0.3, 1.35, 0.26), red); axEdge.position.set(1.5, 3.0, 0); axe.add(axEdge);
      axe.position.set(2.05, 0.5, 0.2); axe.rotation.z = -0.16; g.add(axe);
    }
    g.scale.setScalar(baseScale);
    g.position.set(B.x, 0, B.z);
    R.scene.add(g);
    B.group = g; B.core = core; B.axe = axe; B.eye = eye; B.baseScale = baseScale;
    return g;
  } catch (e) { return null; }
}
function disposeBoss3D(B) {
  if (!B || !B.group) return;
  try { if (B.glb) {
    try { if (B.mixer && B.mixer.stopAllAction) B.mixer.stopAllAction(); } catch (eM) {}
    try { if (B.group.parent) B.group.parent.remove(B.group); } catch (eR) {}
    B.group = null; return;
  } } catch (e) {}
  disposeObj(B.group); B.group = null;
}

/* ================================================================ 6) 런타임 — 시작 · 틱 · 장벽/구출/보스 갱신 */
var run = null;

function dpsOfRun(R) {
  try {
    var Wd = getW();
    var bag = [Wd && Wd.arcadeDebug && Wd.arcadeDebug.v127, Wd && Wd.arcade && Wd.arcade.v127];
    for (var i = 0; i < bag.length; i++) {
      if (bag[i] && typeof bag[i].dps === 'function') { var d = +bag[i].dps(R); if (isFinite(d) && d > 0) return d; }
    }
  } catch (e) {}
  return Math.max(1, (R && R.squadN ? R.squadN : 1) * 5);
}

function cleanupWorld() {
  try {
    if (!run) return;
    var i, b;
    for (i = 0; i < (run.barriers || []).length; i++) { b = run.barriers[i]; if (b.group) disposeObj(b.group); b.group = null; }
    if (run.rescue) { disposeRescue3D(run.rescue); run.rescue = null; }
    if (run.boss) disposeBoss3D(run.boss);
    if (run.hero) { disposeHero3D(run.hero); run.hero = null; }
  } catch (e) {}
}

function beginRun(stage) {
  var Wd = getW(), Dd = getD(); if (!Wd) return null;
  var AR = Wd.arcade; if (!AR) return null;
  var R = AR.rush; if (!R || !R.cfg) return null;
  cleanupWorld();
  var st = ensure(Dd) || { lv: {}, bestPct: 0 };
  var lv = st.lv || {};
  var stg = Math.max(1, Math.floor(num(stage, R.stage || 1)));
  var gunTier = gunTierFor(lv.atk | 0);
  run = {
    on: true, settled: false, stage: stg, R: R, t: 0,
    pct: 0, progress: 0, bestPct: st.bestPct | 0, newBest: false,
    coins: 0, broken: 0, rescued: 0, trample: 0, victory: false, stars: 0, victoryBonus: 0,
    atkK: 1 + 0.10 * (lv.atk | 0), rateK: 1 + 0.08 * (lv.rate | 0), revK: 1 + 0.15 * (lv.rev | 0), startSquad: 1 + (lv.squad | 0),
    atkMult: 1, rateMul: 1,
    /* v180: DAMAGE 레벨 연동 무기 3단 진화 + 탄환 색 점프 + 킬당 코인 + 보석 마일스톤 */
    gunTier: gunTier, gunK: gunDmgK(gunTier), gunRateK: gunRateK(gunTier), newWeapon: null,
    prevKills: Math.max(0, R.kills | 0), killCoins: 0, killN: 0, gems: 0, milestones: {}, lastKillCoinPop: -9,
    barriers: [], spawned: {}, rescue: null, rescueSpawned: false,
    boss: null, bossSpawned: false, bossDead: false,
    prevFireCd: num(R.fireCd, 0), prevAlive: new Set(), hero: null, lastHitSfx: -9, lastBossHitHaptic: -999, lastBossCloud: -999, pops: [],
    /* v162: 배럴 파괴 손맛 — 연속 격파 콤보 · 숫자 팝 스케일 펀치 · 셰이크 쿨다운 */
    breakCombo: 0, bestBreakCombo: 0, lastBreakT: -99, lastBreakShakeT: -99, punchN: 0, lastPunch: null
  };
  try { V._lastRes = null; } catch (e) {}
  if (run.startSquad > 1) {
    R.squadN = Math.min(SQUAD_CAP, Math.max(R.squadN || 1, run.startSquad));
    if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
  }
  /* v180: 렌더러가 읽는 무기 단계 — arcade.js 투사체 료프가 기존 4계열 풀 그대로 색·모양만 바꾼다 */
  try { R.lwzGunTier = gunTier; } catch (eG) {}
  ensureDom(); resetHudDom(); showHud(true);
  /* v180: 구저장 포함 — 이전에 본 적 없는 새 무기 단계면 NEW WEAPON! 해금 */
  if (gunTier >= 2 && gunTier > (st.weaponSeen | 0)) {
    st.weaponSeen = gunTier; run.newWeapon = gunTier;
    try { if (typeof Dd.save === 'function') Dd.save(); } catch (eS) {}
    announceWeapon(gunTier, true);
  } else if ((st.weaponSeen | 0) < 1) { st.weaponSeen = 1; }
  return run;
}
function announceWeapon(tier, inRun) {
  var g = gunInfo(tier); if (!g || g.tier < 2) return false;
  if (inRun) {
    try { popFx('NEW WEAPON!', 'DAMAGE Lv.' + g.from + ' ' + g.ko, g.css, 'reward', { punch: true }); } catch (e) {}
  }
  try { lwSfx.upgrade(); } catch (e) {}
  rushHaptic(HAPTIC.weapon);
  return true;
}
function stampLwzBullets(R) {
  if (!run || !R) return;
  var bs = R.bullets || [], T = run.gunTier | 0;
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i]; if (!b || !b.alive) continue;
    b.lwzT = T; b.lwzCol = gunCol(T, i); b.lwzHi = gunCol(T, i ^ 1);
  }
}

function applyFireRate(R) {
  var fc = num(R.fireCd, 0);
  if (fc > run.prevFireCd + 0.0005) {
    var k = Math.min(8, run.rateK * run.rateMul * (run.gunRateK || 1));
    if (k > 1.0001) { fc = Math.max(FIRECD_FLOOR, fc / k); R.fireCd = fc; }
  }
}
function applyBulletAtk(R) {
  var mult = run.atkK * run.atkMult * (run.gunK || 1);
  var bs = R.bullets || [];
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i]; if (!b || !b.alive) continue;
    var prevZ = b._lwZ;
    /* 탄은 앞(−z)으로만 나가므로 z 가 커졌다(또는 처음 봤다) = 이번에 막 새로 발사된 탄 */
    if ((prevZ === undefined || b.z > prevZ + 0.001) && mult > 1.0001) b.dmg = Math.round(num(b.dmg, 1) * mult * 10) / 10;
    b._lwZ = b.z;
    b.lwzT = run.gunTier | 0; b.lwzCol = gunCol(run.gunTier, i); b.lwzHi = gunCol(run.gunTier, i ^ 1);
  }
}

function addBarrier(R, idx, z) {
  if (!run || !R) return null;
  var hp = barrierHP(run.stage, idx);
  var bar = { idx: idx, x: barrierXOf(idx), z: z != null ? z : -26, halfW: BARRIER_HALF_W, hp: hp, maxHp: hp,
    /* v180: 왼쪽 레인(even)=숫자 타이어 스택(1) · 오른쪽 레인(odd)=배럴 피라미드(0) */
    reward: rewardOf(idx), broken: false, expired: false, hitT: 0, fxT: 0, shown: fmtHP(hp), variant: (idx % 2 === 0) ? 1 : 0, tire: (idx % 2 === 0),
    group: null, plate: null, gate: null, gatePlateObj: null, star: null };
  buildBarrier3D(R, bar);
  run.barriers.push(bar);
  return bar;
}
function removeBarrierAt(i) {
  var bar = run.barriers[i]; if (!bar) return;
  if (bar.group) { disposeObj(bar.group); bar.group = null; }
  run.barriers.splice(i, 1);
}
function spawnDue(R, len, prog) {
  var traveled = num(R.traveled, 0);
  for (var i = 0; i < BARRIER_FRACS.length; i++) {
    if (run.spawned['b' + i]) continue;
    var at = Math.max(0, BARRIER_FRACS[i] * len - 26);
    if (traveled >= at) { run.spawned['b' + i] = 1; addBarrier(R, i, -26); }
  }
  if (!run.rescueSpawned && traveled >= Math.max(0, RESCUE_FRAC * len - 24)) { run.rescueSpawned = true; spawnRescue(R); }
  if (!run.bossSpawned && prog >= BOSS_FRAC) { run.bossSpawned = true; spawnBoss(R); }
}

function moveBarriers(R, dt) {
  var scroll = num(R.scrollSpeed, 0);
  for (var i = run.barriers.length - 1; i >= 0; i--) {
    var bar = run.barriers[i];
    if (bar.broken) {
      bar.fxT += dt;
      if (bar.group) {
        var k = Math.max(0.02, 1 + 0.14 * Math.min(1, bar.fxT / 0.18) - (bar.fxT > 0.3 ? (bar.fxT - 0.3) / 0.45 : 0));
        bar.group.scale.set(k, k, k);
      }
      if (bar.fxT >= 0.75) removeBarrierAt(i);
      continue;
    }
    bar.z += scroll * dt;
    if (bar.hitT > 0) bar.hitT = Math.max(0, bar.hitT - dt);
    if (bar.group) {
      bar.group.position.z = bar.z;
      var s = 1 + 0.07 * (bar.hitT / 0.12);
      bar.group.scale.set(s, s, 1);
      /* v162: 타격 순간 HP 숫자 판이 톡 튀는 스케일 펀치(피격 중에만, 끝나면 1 로 복귀) */
      if (bar.hpMesh) { var ps2 = 1 + 0.10 * (bar.hitT > 0 ? bar.hitT / 0.12 : 0); bar.hpMesh.scale.set(ps2, ps2, 1); }
      if (bar.star) bar.star.rotation.y = run.t * 4.2;
    }
    if (bar.expired && bar.z > 6) removeBarrierAt(i);
  }
}

function bulletsVsWorld(R) {
  var bs = R.bullets || [];
  for (var bi = 0; bi < bs.length; bi++) {
    var b = bs[bi]; if (!b || !b.alive) continue;
    var bz = num(b.z, 0), pz = (b.pz != null) ? num(b.pz, bz) : bz;
    var k, bar;
    for (k = 0; k < run.barriers.length; k++) {
      bar = run.barriers[k]; if (bar.broken || bar.expired) continue;
      if (bz > bar.z + 0.5 || pz < bar.z - 0.5) continue;
      if (Math.abs(num(b.x, 0) - bar.x) > bar.halfW + 0.3) continue;
      var dmg = num(b.dmg, 1) * BARRIER_DMG_K; /* v185: 장벽 피해 ×4 — 초반에도 다가오는 동안 부서진다 */
      if (b.pierce > 0) b.pierce--; else b.alive = false;
      hitBarrier(R, bar, dmg, b);
      if (!b.alive) break;
    }
    if (!b.alive) continue;
    var rc = run.rescue;
    if (rc && !rc.done && !rc.missed && bz <= rc.z + 0.5 && pz >= rc.z - 0.5 && Math.abs(num(b.x, 0) - rc.x) <= rc.halfW + 0.3) {
      var rd = num(b.dmg, 1);
      if (b.pierce > 0) b.pierce--; else b.alive = false;
      hitRescue(R, rc, rd);
      if (!b.alive) continue;
    }
    var B = run.boss;
    if (B && !B.dead && bz <= B.z + 1.5 && pz >= B.z - 1.5 && Math.abs(num(b.x, 0) - B.x) <= BOSS_HALF_W + 0.25) {
      var bd = num(b.dmg, 1);
      if (b.pierce > 0) b.pierce--; else b.alive = false;
      hitBoss(R, B, bd);
      if (!b.alive) continue;
    }
  }
}

function hitBarrier(R, bar, dmg) {
  if (bar.broken) return;
  bar.hp -= dmg; bar.hitT = 0.12;
  var t = nowMs();
  if (t - (run.lastHitSfx || 0) >= 60) { run.lastHitSfx = t; lwSfx.barrelHit(); }
  var txt = fmtHP(Math.max(0, bar.hp));
  if (txt !== bar.shown) { bar.shown = txt; drawHpPlate(bar); }
  if (bar.hp <= 0) breakBarrier(R, bar);
}
function drawHpPlate(bar) {
  var low = bar.hp > 0 && bar.hp <= bar.maxHp * 0.3;
  if (low) drawPlate(bar.plate, { text: bar.shown, bg: '#FFE9E5', fg: '#B91C1C', border: '#DC2626' });
  else drawPlate(bar.plate, { text: bar.shown, bg: COL.cream, fg: COL.tealDark, border: COL.teal });
}
function breakBarrier(R, bar) {
  if (bar.broken) return;
  bar.broken = true; bar.hp = 0; bar.fxT = 0;
  run.broken++;
  drawPlate(bar.plate, { text: 'OPEN!', bg: '#FFF6D8', fg: '#B45309', border: '#E8A21A' });
  openGate(bar);
  var info = applyReward(run, bar.reward, R, run.stage, run.revK);
  bar.rewardInfo = info;
  lwSfx.barrelBreak();
  rushHaptic(HAPTIC.tire);     /* v180: 타이어/배럴 파괴 [18] */
  rushHaptic(HAPTIC.gate);     /* v180: 깨자마자 뒤 게이트 오픈 [12] */
  /* v162: 연속 격파 콤보 — 2.6초 안에 다음 장벽을 부수면 콤보 누적 · 최고 기록 유지 */
  if (run.lastBreakT != null && (run.t - run.lastBreakT) <= LW_BREAK_COMBO_WINDOW) run.breakCombo = (run.breakCombo | 0) + 1;
  else run.breakCombo = 1;
  run.lastBreakT = run.t;
  if (run.breakCombo > (run.bestBreakCombo | 0)) run.bestBreakCombo = run.breakCombo;
  /* v162: 짧은 숫자 팝 스케일 펀치(popFx punch) + 연속 격파 문구 */
  run.punchN = (run.punchN | 0) + 1;
  run.lastPunch = { t: Math.round(run.t * 100) / 100, combo: run.breakCombo };
  var bSub = info.sub + (run.breakCombo >= 2 ? ' · ' + run.breakCombo + '연속 격파!' : '');
  popFx(info.text, bSub, info.color, 'reward', { punch: true, combo: run.breakCombo });
  /* v162: 미세 화면 셰이크 — 쿨다운 0.16초에 1회만 · 세기 0.02(≤0.03) — 연타로도 과도한 흔들림 0 */
  if (run.t - (run.lastBreakShakeT == null ? -9 : run.lastBreakShakeT) >= LW_BREAK_SHAKE_CD) {
    run.lastBreakShakeT = run.t;
    R.shake = Math.max(R.shake || 0, LW_BREAK_SHAKE);
  }
  try { R.hitstop = Math.max(R.hitstop || 0, 0.035 + Math.min(0.02, Math.max(0, (run.breakCombo | 0) - 1) * 0.006)); } catch (e) {}
}
function applyReward(runObj, key, R, stage, revK) {
  runObj = runObj || run; revK = revK == null ? 1 : revK;
  var info = { key: key, text: '', sub: '', color: COL.teal };
  if (!runObj || !R) return info;
  if (key === 'squad') {
    var before = Math.max(1, R.squadN | 0);
    R.squadN = Math.min(SQUAD_CAP, before + 1);
    if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
    info.text = '+1 아군!'; info.sub = '분대 ' + before + ' → ' + R.squadN; info.color = REWARD_META.squad.color;
    rushHaptic(HAPTIC.squad);
  } else if (key === 'mul') {
    var bm2 = Math.max(1, R.squadN | 0);
    R.squadN = Math.min(SQUAD_CAP, Math.max(1, bm2 * 2));
    if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
    info.text = '분대 ×2!'; info.sub = '분대 ' + bm2 + ' → ' + R.squadN; info.color = REWARD_META.mul.color;
    rushHaptic(HAPTIC.squad);
  } else if (key === 'atk') {
    runObj.atkMult = Math.min(ATK_MULT_CAP, num(runObj.atkMult, 1) + 1.5);
    info.text = 'ATK +150%!'; info.sub = '공격력 ×' + runObj.atkMult.toFixed(1); info.color = REWARD_META.atk.color;
  } else if (key === 'rate') {
    runObj.rateMul = Math.min(RATE_MUL_CAP, num(runObj.rateMul, 1) * 2);
    if (R.fireCd > 0.02) R.fireCd = 0.02;
    info.text = '연사 ×2!'; info.sub = '발사 속도 ×' + runObj.rateMul; info.color = REWARD_META.rate.color;
    rushHaptic(HAPTIC.squad);
  } else if (key === 'coin') {
    var amt = Math.round((12 + Math.max(1, stage | 0) * 2) * revK);
    runObj.coins = (runObj.coins | 0) + amt;
    info.text = '+' + amt + ' 코인!'; info.sub = '수익 ×' + (Math.round(revK * 100) / 100); info.color = REWARD_META.coin.color;
  }
  return info;
}
function updateBarriersState(R) {
  for (var i = run.barriers.length - 1; i >= 0; i--) {
    var bar = run.barriers[i]; if (bar.broken || bar.expired) continue;
    if (bar.z <= -0.5) continue;
    if (Math.abs(num(R.squadX, 0) - bar.x) < bar.halfW + 0.3) crashBarrier(R, bar);
    else bar.expired = true;   /* 반대 레인으로 피했다 — 보상 없음 · 무피해 */
  }
}
function crashBarrier(R, bar) {
  if (bar.broken) return;
  bar.broken = true; bar.fxT = 0.3; bar.expired = true;
  var sq = Math.max(0, R.squadN | 0), loss = 0;
  if (sq > 1) loss = Math.max(1, Math.min(sq - 1, Math.round(sq * 0.13 * (1.4 + run.stage * 0.03))));
  if (loss > 0) {
    R.squadN = sq - loss;
    R.redFlash = Math.max(R.redFlash || 0, 0.185);
    R.shake = Math.max(R.shake || 0, 0.03);
    R.hitstop = Math.max(R.hitstop || 0, 0.05);
    R.invulnT = Math.max(R.invulnT || 0, 0.5);
    R.overCause = '배럴 장벽!';
  }
  drawPlate(bar.plate, { text: 'MISS', bg: '#FFE9E5', fg: '#B91C1C', border: '#DC2626' });
  lwSfx.gateBad();
  rushHaptic(HAPTIC.hurt);     /* v180: 미파괴 충돌 피격 [40,20,40] */
  popFx(loss > 0 ? ('배럴 충돌! −' + loss) : '배럴 충돌!', '장벽을 부수지 못했다!', '#DC2626', 'warn');
}

/* ---- ④ HELP! 감금 영웅 ---- */
function spawnRescue(R) {
  var hp = rescueHP(run.stage);
  var rc = { x: RESCUE_X, z: -24, halfW: RESCUE_HALF_W, hp: hp, maxHp: hp, done: false, missed: false, fxT: 0, hitT: 0, shown: fmtHP(hp), group: null };
  run.rescue = rc;
  buildRescue3D(R, rc);
  popFx('HELP! 감금 영웅!', '오른쪽 우리를 쏴서 부숴 구출하라!', '#7C3AED', 'warn');
}
function hitRescue(R, rc, dmg) {
  if (!rc || rc.done) return;
  rc.hp -= dmg; rc.hitT = 0.12;
  var t = nowMs(); if (t - (run.lastHitSfx || 0) >= 60) { run.lastHitSfx = t; lwSfx.barrelHit(); }
  var txt = fmtHP(Math.max(0, rc.hp));
  if (txt !== rc.shown) { rc.shown = txt; drawPlate(rc.plateObj, { text: txt, bg: COL.cream, fg: COL.tealDark, border: '#E8A21A' }); }
  if (rc.hp <= 0) rescueHero(R, rc);
}
function rescueHero(R, rc) {
  if (rc.done) return;
  rc.done = true; rc.hp = 0; rc.fxT = 0; run.rescued = 1;
  drawPlate(rc.plateObj, { text: 'RESCUED!', bg: '#EDE9FE', fg: '#5B21B6', border: '#7C3AED' });
  drawPlate(rc.helpPlate, { text: '구출!', bg: '#16A34A', fg: '#FCFAF7', border: '#FCFAF7' });
  var before = Math.max(1, R.squadN | 0);
  R.squadN = Math.min(SQUAD_CAP, before + 5);
  if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
  run.atkMult = Math.min(ATK_MULT_CAP, num(run.atkMult, 1) + 1.0);
  if (!run.hero) { var h = buildHero3D(R); run.hero = h || { group: null, weapon: null }; }
  lwSfx.rescue();
  popFx('HELP! 영웅 구출!!', '+5 분대 · ATK ×' + run.atkMult.toFixed(1) + ' · 빅 웨폰 합류', '#7C3AED', 'reward');
}
function updateRescue(R, dt) {
  var rc = run.rescue; if (!rc) return;
  var scroll = num(R.scrollSpeed, 0);
  rc.z += scroll * dt;
  if (rc.done) {
    rc.fxT += dt;
    if (rc.group) { var k = Math.max(0.02, 1 - rc.fxT / 0.45); rc.group.scale.set(k, k, k); }
    if (rc.fxT >= 0.5) { disposeRescue3D(rc); run.rescue = null; }
    return;
  }
  if (rc.hitT > 0) rc.hitT = Math.max(0, rc.hitT - dt);
  if (rc.group) {
    rc.group.position.z = rc.z;
    var s = 1 + 0.07 * (rc.hitT / 0.12); rc.group.scale.set(s, s, 1);
    if (rc.gHero) rc.gHero.position.y = Math.sin(run.t * 5) * 0.04;
    if (rc.heroApi && rc.heroApi.update) { try { rc.heroApi.update(dt); } catch (eH) {} }
  }
  if (rc.z > -0.5) {
    rc.missed = true;
    disposeRescue3D(rc); run.rescue = null;
  }
}
function updateHero(R, dt) {
  var h = run.hero; if (!h || !h.group) return;
  var sx = num(R.squadX, 0);
  h.group.position.set(clamp(sx + 1.55, -4.2, 4.2), 0.02 + Math.abs(Math.sin(run.t * 6)) * 0.05, 0.55);
  h.group.rotation.y = Math.PI + Math.sin(run.t * 2.4) * 0.16 - 0.05;
  if (h.api) {
    try { if (h.api.play) h.api.play('Running_A', 1.05); } catch (eP) {}
    try { if (h.api.update) h.api.update(dt || 0.016); } catch (eU) {}
  } else if (h.weapon) h.weapon.rotation.z = -0.22 + Math.sin(run.t * 8.5) * 0.28;
}

/* ---- ⑤ 막판 거대 보스 「LAST WAR 워로드」 ---- */
function spawnBoss(R) {
  var dps = dpsOfRun(R);
  var hp = bossHP(dps, run.stage);
  var B = { x: 0, z: BOSS_HOLD_Z, holdZ: BOSS_HOLD_Z, dashZ: BOSS_DASH_Z, halfW: BOSS_HALF_W, hp: hp, maxHp: hp,
    state: 'hold', chargeT: 4.2, warnT: 0, dashT: 0, dashX: null, retreatT: 0, z0: BOSS_HOLD_Z, dead: false, fxT: 0, hitT: 0,
    group: null, core: null, axe: null, eye: null };
  run.boss = B; run.bossSpawned = true;
  try { R.bossSpawned = true; } catch (e) {}   /* 기존 T-Rex 대신 라스트워 보스가 막판을 지킨다 */
  buildBoss3D(R, B);
  popFx('WARLORD 등장!', '거대 보스 — 도달 전에 녹여라!', '#DC2626', 'warn');
  return B;
}
function updateBoss(R, dt) {
  var B = run.boss; if (!B) return;
  if (B.dead) {
    B.fxT += dt;
    var bs = B.baseScale || 1.15;
    if (B.group) { var kk = Math.max(0.02, 1 - B.fxT / 0.5) * bs; B.group.scale.set(kk, kk, kk); B.group.rotation.y += dt * 9; }
    if (B.fxT >= 0.55) { disposeBoss3D(B); }
    return;
  }
  try { R.bossSpawned = true; } catch (e) {}
  if (B.mixer) { try { B.mixer.update(dt); } catch (eMx) {} } /* v163: 리깅 GLB 보스 애니메이션 */
  if (B.hitT > 0) B.hitT = Math.max(0, B.hitT - dt);
  /* v185: 보스 붉은 피격 플래시 복원 — hitT 가 끝나면 원래 발광으로 */
  if (B._v185lit && B.hitT <= 0) { _bossFlashOff(B); }
  if (B.knockT > 0) B.knockT = Math.max(0, B.knockT - dt);   /* v180: 짧은 넉백 플래시 */
  var sx = num(R.squadX, 0);
  if (B.state === 'hold') {
    B.x = Math.sin(run.t * 0.7) * 1.7 + Math.sin(run.t * 1.9) * 0.25;
    B.z = B.holdZ;
    B.chargeT -= dt;
    if (B.chargeT <= 0) { B.state = 'warn'; B.warnT = 0.9; }
  } else if (B.state === 'warn') {
    B.warnT -= dt;
    B.x += (clamp(sx, -2.6, 2.6) - B.x) * Math.min(1, dt * 4.5);
    if (B.warnT <= 0) { B.state = 'dash'; B.dashT = 0; B.dashX = clamp(sx, -3.0, 3.0); } /* v171(44597): 돌진 시작 순간의 예고 레인 고정 */
  } else if (B.state === 'dash') {
    B.dashT += dt;
    var u = Math.min(1, B.dashT / 0.42), e = u * u;
    B.z = B.holdZ + (B.dashZ - B.holdZ) * e;
    /* v171(44597): 대시 중 추적 0 — 시작 시 고정된 레인(dashX)으로만 돌진해 옆으로 피할 수 있다 */
    var _dx = (B.dashX != null ? B.dashX : clamp(sx, -3.0, 3.0));
    B.x += (_dx - B.x) * Math.min(1, dt * 12.0);
    if (u >= 1) { trampleCheck(R, B); B.state = 'retreat'; B.retreatT = 0; B.z0 = B.z; }
  } else if (B.state === 'retreat') {
    B.retreatT += dt;
    var v = Math.min(1, B.retreatT / 0.85);
    B.z = B.z0 + (B.holdZ - B.z0) * v;
    if (v >= 1) { B.state = 'hold'; B.chargeT = 4.6; }
  }
  if (B.group) {
    var jitter = (B.state === 'warn') ? Math.sin(run.t * 46) * 0.08 : 0;
    var _knock = (B.knockT > 0 ? 0.26 * (B.knockT / 0.14) : 0);
    B.group.position.set(B.x + jitter, Math.sin(run.t * 3.2) * 0.07, B.z + _knock);
    B.group.rotation.y = Math.sin(run.t * 1.3) * 0.12;
    if (B.core) { B.core.rotation.y = run.t * 3.4; B.core.rotation.x = run.t * 1.9; }
    if (B.axe) B.axe.rotation.z = -0.16 + Math.sin(run.t * 2.6) * 0.16 + (B.state === 'dash' ? -0.7 : 0);
    if (B.run) { try { B.run.timeScale = B.state === 'dash' ? 2.1 : B.state === 'warn' ? 1.5 : B.state === 'retreat' ? 0.85 : 0.55; } catch (eTs) {} }
    var hs = 1 + 0.05 * (B.hitT / 0.12);
    var gs = (B.baseScale || 1.15) * hs; if (Math.abs(B.group.scale.x - gs) > 0.002) B.group.scale.set(gs, gs, gs);
  }
}
function trampleCheck(R, B) {
  var sx = num(R.squadX, 0);
  if (Math.abs(sx - B.x) > B.halfW + 0.35) { popFx('돌진 회피!', '잘 피했다!', '#16A34A', 'small'); return false; }
  /* v171(44597): 피격 무적 프레임 — 직전 피격 직후라면 돌진 피해가 겹치지 않는다 */
  if ((R.invulnT || 0) > 0 || (R.gateGuardT || 0) > 0) { popFx('돌진 회피!', '무적 프레임!', '#16A34A', 'small'); return false; }
  run.trample++;
  var sq = Math.max(0, R.squadN | 0);
  /* v171(44597): 1회 최대 −3명 상한 — 분대가 커도 한 번에 무너지지 않는다(기존 −30% · 3회째 즉시 전멸 코드 삭제) */
  var loss = Math.min(3, Math.max(1, Math.round(sq * 0.12)));
  R.squadN = Math.max(0, sq - loss);
  R.redFlash = Math.max(R.redFlash || 0, 0.185);
  R.shake = Math.max(R.shake || 0, 0.03);
  R.hitstop = Math.max(R.hitstop || 0, 0.06);
  R.invulnT = Math.max(R.invulnT || 0, 0.5);
  R.overCause = '워로드 돌진!';
  lwSfx.gateBad();
  rushHaptic(HAPTIC.hurt);     /* v180: 보스 돌진 피격 [40,20,40] */
  if (R.squadN <= 0) {
    R.squadN = 0; R.overCause = '워로드 돌파!'; R.invulnT = 0; R.gateGuardT = 0;
    popFx('워로드 돌파!', '분대가 무너졌다…', '#DC2626', 'warn');
  } else {
    popFx('워로드 돌진! −' + loss, '돌진 ' + run.trample + '회 · 1회 최대 −3명', '#DC2626', 'warn');
  }
  return true;
}
/* v185 병렬 2: 보스 피격 붉은 플래시 — 보스 메시의 emissive 재질을 모아 두고 맞는 순간 붉게(0xff3a1a) */
function _bossFlashOn(B) {
  try {
    if (!B._v185mats) {
      var ms = []; var g = B.group;
      if (g && g.traverse) g.traverse(function (o) { var m = o.material; if (!m) return; if (Array.isArray(m)) m = m[0]; if (m && m.emissive && ms.indexOf(m) < 0) { if (m.userData._v185e0 == null) { m.userData._v185e0 = m.emissive.getHex(); m.userData._v185e0i = m.emissiveIntensity; } ms.push(m); } });
      B._v185mats = ms;
    }
    for (var i = 0; i < B._v185mats.length; i++) { var mm = B._v185mats[i]; mm.emissive.setHex(0xff3a1a); mm.emissiveIntensity = Math.max(0.9, (mm.userData._v185e0i || 0) * 2.2); }
    B._v185lit = true;
  } catch (e) {}
}
function _bossFlashOff(B) {
  try {
    var ms = B._v185mats || [];
    for (var i = 0; i < ms.length; i++) { var mm = ms[i]; mm.emissive.setHex(mm.userData._v185e0 != null ? mm.userData._v185e0 : 0); mm.emissiveIntensity = mm.userData._v185e0i != null ? mm.userData._v185e0i : 0; }
    B._v185lit = false;
  } catch (e) {}
}
function hitBoss(R, B, dmg) {
  if (!B || B.dead) return;
  B.hp = Math.max(0, B.hp - dmg); B.hitT = 0.12; B.knockT = 0.14;
  /* v185 병렬 2(#73335): 때리는 맛 — 맞을 때마다 보스 몸 전체 붉은 피격 플래시(0.12초) */
  _bossFlashOn(B);
  var t = nowMs(); if (t - (run.lastHitSfx || 0) >= 60) { run.lastHitSfx = t; lwSfx.barrelHit(); }
  /* v180: 보스 타격 햅틱 — 140ms 이상 간격으로만 [10] */
  if (t - (run.lastBossHitHaptic == null ? -999 : run.lastBossHitHaptic) >= BOSS_HIT_HAPTIC_MS) { run.lastBossHitHaptic = t; rushHaptic(HAPTIC.bossHit); }
  /* v180: 거대 보스 앞 붉은/오렌지 피격 구름 — 기존 소프트 먼지 풀(R.fx.burst) 재사용 → 드로우콜 추가 0 */
  if (t - (run.lastBossCloud == null ? -999 : run.lastBossCloud) >= 90) {
    run.lastBossCloud = t; run.lastBossCloudN = (run.lastBossCloudN | 0) + 1;
    try { if (R.fx && R.fx.burst) R.fx.burst(B.x + rnd(-0.7, 0.7), 2.1 + rnd(0, 1.3), B.z + 1.2, { color: (run.lastBossCloudN & 1) ? 0xff5a2a : 0xffb347, count: 3, speed: 2.2, up: 1.4, size: 0.34, life: 0.36, tex: 'smoke_03' }); } catch (eC) {}
  }
  /* v162: HP 바에 0으로 표시되는 잔여분(반올림 0 · 예 0.1·3e-14)으로 'HP 0 인데 살아있는' 유령 보스 방지 — 0.5 미만은 사망 처리 */
  if (B.hp < 0.5) { B.hp = 0; killBoss(R, B); }
}
function killBoss(R, B) {
  if (!B || B.dead) return;
  B.dead = true; B.fxT = 0;
  run.victory = true; run.stars = starsFor(run.trample);
  var bonus = Math.round((40 + run.stage * 6) * run.revK);
  run.victoryBonus = bonus; run.coins = (run.coins | 0) + bonus;
  try { R.bossDead = true; R.bossSpawned = true; } catch (e) {}
  lwSfx.victory();
  rushHaptic(HAPTIC.bossKill);   /* v180: 보스 격파 [30,20,45] */
  popFx('VICTORY!', starGlyphs(run.stars) + ' · +' + bonus + ' 코인', '#F4B63F', 'victory');
}

/* ---- v180: 처치 코인(REVENUE 비례) + 보석 마일스톤 ---- */
function updateKillCoins(R) {
  var k = Math.max(0, (R.kills | 0) - (run.prevKills | 0));
  run.prevKills = Math.max(0, R.kills | 0);
  if (k <= 0) return 0;
  var per = Math.max(1, Math.round(13 * run.revK));   /* REVENUE Lv.0 13 · Lv.1 15 · Lv.8+ 29 */
  var gain = per * k;
  run.coins = (run.coins | 0) + gain; run.killCoins = (run.killCoins | 0) + gain; run.killN = (run.killN | 0) + k;
  if (run.t - (run.lastKillCoinPop == null ? -9 : run.lastKillCoinPop) >= 0.18) {
    run.lastKillCoinPop = run.t;
    popFx('+' + gain + ' 코인', k > 1 ? (k + '처치 보상') : '좀비 처치 보상', REWARD_META.coin.color, 'small');
  }
  return gain;
}
function updateMilestones(R) {
  var pct = run.pct | 0, reached = 0;
  for (var i = 0; i < GEM_MILESTONES.length; i++) {
    var m = GEM_MILESTONES[i];
    if (pct >= m.pct && !run.milestones[m.pct]) {
      run.milestones[m.pct] = 1; reached++;
      run.gems = (run.gems | 0) + m.gems;
      var Dd = getD(); var st = Dd ? ensure(Dd) : null;
      if (st) { st.gems = Math.max(0, (st.gems | 0) + m.gems); try { if (typeof Dd.save === 'function') Dd.save(); } catch (eS) {} }
      try { lwSfx.newBest(); } catch (eS2) {}
      rushHaptic(HAPTIC.weapon);
      popFx('보석 +' + m.gems + '!', m.pct + '% 마일스톤 달성', '#7C65C9', 'reward', { punch: true });
    }
  }
  return reached;
}

/* ---- 메인 틱 (W.updateArcade 래퍼에서 매 프레임 호출) ---- */
function tick(dt) {
  var Wd = getW(); if (!Wd || !run || !run.on) return;
  var AR = Wd.arcade; if (!AR) return;
  var R = AR.rush; if (!R || !R.cfg || run.R !== R) return;
  if (AR.active !== 'rush') return;
  if (AR.paused) return;
  if (R.over) { run.on = false; hideHud(); return; }
  dt = Math.min(0.05, Math.max(0, num(dt, 0))); if (!(dt > 0)) return;
  run.t += dt;
  var len = Math.max(1, num(R.cfg.length, 1));
  var prog = clamp(num(R.traveled, 0) / len, 0, 1);
  run.progress = prog;
  run.pct = Math.floor(prog * 100 + 1e-6);
  applyFireRate(R);
  applyBulletAtk(R);
  updateKillCoins(R);
  updateMilestones(R);
  spawnDue(R, len, prog);
  moveBarriers(R, dt);
  bulletsVsWorld(R);
  updateBarriersState(R);
  updateRescue(R, dt);
  updateBoss(R, dt);
  updateHero(R, dt);
  updateHudDom(R);
  run.prevFireCd = num(R.fireCd, 0);
}

/* ================================================================ 7) HUD DOM — 우측 세로 진행도 바 · NEW BEST! · 보스 HP 바 · 팝업 */
var SVG = {
  skull: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5c-4.4 0-8 3.3-8 7.4 0 2.5 1.3 4.4 3 5.6V18h3v-1.8h4V18h3v-2.5c1.7-1.2 3-3.1 3-5.6 0-4.1-3.6-7.4-8-7.4z"/><circle cx="9" cy="10.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="10.5" r="1.6" fill="currentColor" stroke="none"/><path d="M10.5 21v-3M13.5 21v-3"/></svg>',
  crown: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" stroke="none" aria-hidden="true"><path d="M3 8l4.2 3.4L12 4l4.8 7.4L21 8l-1.6 9.5H4.6z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V3"/><path d="M6 4h11l-2.5 4L17 12H6"/></svg>'
};
var ICONS = {
  rate: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11M3 12h15M3 17h9"/><path d="M18 5l3 2-3 2M19 10l3 2-3 2"/></svg>',
  atk: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 3.5l6 6-9.5 9.5H7v-4z"/><path d="M4 20l3-3M13 7l4 4"/></svg>',
  rev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.6l1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4z"/></svg>',
  squad: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/></svg>'
};
var ui = { prog: null, fill: null, pet: null, pct: null, badge: null, boss: null, bossFill: null, bossHp: null, bossWarn: null, fx: null, bestMark: null, msWrap: null,
  lastPct: -1, lastBoss: '', lastWarn: '', bossOn: false, lastBestMark: -1 };
/* v164 병렬 2: .lw-pop 단일 순차 FIFO 큐 — HELP!·WARLORD 등이 같은 순간에 트리거돼도 한 번에 1개만 활성(.on) 표시 */
var LW_POP_MS = 1500, LW_POP_VICTORY_MS = 2300, LW_POP_QUEUE_MAX = 6;
var popQ = [], popCur = null, popTimer = null;

function ensureDom() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return null;
  var ap = doc.getElementById('arcadePlay'); if (!ap) return null;
  try {
    if (!ui.prog || !ui.prog.parentNode) {
      var p = doc.getElementById('lwProg');
      if (!p) {
        p = doc.createElement('div'); p.id = 'lwProg'; p.className = 'lw-prog'; p.setAttribute('aria-hidden', 'true');
        p.innerHTML = '<div class="lw-prog-boss">' + SVG.skull + '<span class="lw-prog-crown">' + SVG.crown + '</span></div>' +
          '<div class="lw-prog-track"><i class="lw-prog-fill"></i><span class="lw-prog-tick t25"></span><span class="lw-prog-tick t50"></span><span class="lw-prog-tick t75"></span>' +
          '<div class="lw-prog-pet"><img src="assets/icons/chibi/128/paw.png" alt="" draggable="false"></div>' +
          '<div class="lw-prog-best"><i></i><b>BEST</b></div>' +
          '<div class="lw-prog-ms"><i data-ms="33"><img src="assets/icons/chibi/128/gem.png" alt="" draggable="false"></i><i data-ms="66"><img src="assets/icons/chibi/128/gem.png" alt="" draggable="false"></i><i data-ms="99"><img src="assets/icons/chibi/128/gem.png" alt="" draggable="false"></i></div></div>' +
          '<div class="lw-prog-start">' + SVG.flag + '</div>' +
          '<div class="lw-prog-pct">0%</div>' +
          '<div class="lw-newbest">NEW BEST!</div>';
        ap.appendChild(p);
      }
      ui.prog = p;
      ui.fill = p.querySelector('.lw-prog-fill');
      ui.pet = p.querySelector('.lw-prog-pet');
      ui.pct = p.querySelector('.lw-prog-pct');
      ui.badge = p.querySelector('.lw-newbest');
      ui.bestMark = p.querySelector('.lw-prog-best');
      ui.msWrap = p.querySelector('.lw-prog-ms');
    }
    if (!ui.boss || !ui.boss.parentNode) {
      var bb = doc.getElementById('lwBossBar');
      if (!bb) {
        bb = doc.createElement('div'); bb.id = 'lwBossBar'; bb.className = 'lw-boss'; bb.setAttribute('aria-hidden', 'true');
        /* v170(44523): 보스전 중앙 시야 확보 — 작은 단일 상단 HP 바(제목 최소) + 짧은 1줄 경고(평소엔 빈칸) */
        bb.innerHTML = '<div class="lw-boss-head"><b>워로드</b><em class="lw-boss-warn"></em></div>' +
          '<div class="lw-boss-bar"><i class="lw-boss-fill"></i></div>' +
          '<div class="lw-boss-hp">0 / 0 HP</div>';
        ap.appendChild(bb);
      }
      ui.boss = bb;
      ui.bossFill = bb.querySelector('.lw-boss-fill');
      ui.bossHp = bb.querySelector('.lw-boss-hp');
      ui.bossWarn = bb.querySelector('.lw-boss-warn');
    }
    if (!ui.fx || !ui.fx.parentNode) {
      var fx = doc.getElementById('lwFx');
      if (!fx) { fx = doc.createElement('div'); fx.id = 'lwFx'; fx.className = 'lw-fx'; fx.setAttribute('aria-hidden', 'true'); ap.appendChild(fx); }
      ui.fx = fx;
    }
  } catch (e) { return null; }
  return ui;
}
function resetHudDom() {
  ui.lastPct = -1; ui.lastBoss = ''; ui.lastWarn = ''; ui.bossOn = false; ui.lastBestMark = -1;
  try {
    if (ui.badge) { ui.badge.classList.remove('on'); ui.badge.textContent = 'NEW BEST!'; }
    if (ui.boss) { ui.boss.classList.remove('on', 'warn'); }
    clearPopQueue(); bossLineEl = null; if (bossLineT) { try { clearTimeout(bossLineT); } catch (e0) {} bossLineT = null; }
    if (ui.fx) ui.fx.innerHTML = '';
    if (ui.fill) ui.fill.style.height = '0%';
    if (ui.pet) ui.pet.style.bottom = '0%';
    if (ui.pct) ui.pct.textContent = '0%';
    /* v180: 최고 기록 마커 라인 · 3단 보석 마일스톤 초기화 */
    var bp = run ? clamp(run.bestPct | 0, 0, 100) : 0;
    if (ui.bestMark) { ui.bestMark.style.bottom = bp + '%'; var lb = ui.bestMark.querySelector('b'); if (lb) lb.textContent = 'BEST ' + bp + '%'; ui.bestMark.classList.toggle('show', bp > 0); }
    if (ui.msWrap) { var msi = ui.msWrap.querySelectorAll('i'); for (var mi = 0; mi < msi.length; mi++) msi[mi].classList.remove('on'); }
    ui.lastBestMark = bp;
  } catch (e) {}
}
function showHud(on) {
  try {
    if (ui.prog) ui.prog.classList.toggle('on', !!on);
    if (ui.fx) ui.fx.classList.toggle('on', !!on);
    if (!on && ui.boss) ui.boss.classList.remove('on');
  } catch (e) {}
}
function hideHud() {
  try { if (ui.prog) ui.prog.classList.remove('on'); if (ui.boss) ui.boss.classList.remove('on'); if (ui.fx) ui.fx.classList.remove('on'); } catch (e) {}
}
/* v164 병렬 2: 알림 큐 초기화 · FIFO 1개씩 표시(짧은 표시 후 다음 1개) */
function clearPopQueue() {
  popQ = []; popCur = null;
  if (popTimer) { try { clearTimeout(popTimer); } catch (e) {} popTimer = null; }
}
function showNextPop() {
  if (popTimer) { try { clearTimeout(popTimer); } catch (e) {} popTimer = null; }
  popCur = null;
  if (!ui.fx) return;
  var next = null;
  while (popQ.length) {
    var cand = popQ.shift();
    if (cand && cand.parentNode === ui.fx) { next = cand; break; }
  }
  if (!next) return;
  popCur = next;
  try { next.classList.add('on'); } catch (e) {}
  var dur = next.classList.contains('victory') ? LW_POP_VICTORY_MS : LW_POP_MS;
  popTimer = setTimeout(function () {
    try { if (next.parentNode) next.parentNode.removeChild(next); } catch (e) {}
    if (popCur === next) showNextPop();
  }, dur);
}
var bossLineEl = null, bossLineT = null;
function bossAliveNow() { return !!(run && run.boss && !run.boss.dead); }
function showBossLine(text) {
  try {
    if (!ui.fx) ensureDom();
    var doc = getDoc(); if (!doc || !ui.fx) return;
    if (!bossLineEl || !bossLineEl.parentNode) { bossLineEl = doc.createElement('div'); bossLineEl.className = 'lw-pop lw-bossline on'; ui.fx.appendChild(bossLineEl); }
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (t.length > 16) t = t.slice(0, 15) + '…';
    bossLineEl.textContent = t; bossLineEl.classList.add('on');
    if (bossLineT) { try { clearTimeout(bossLineT); } catch (e) {} }
    bossLineT = setTimeout(function () { try { if (bossLineEl) bossLineEl.classList.remove('on'); } catch (e) {} }, 1200);
  } catch (e) {}
}
function popFx(text, sub, color, kind, opts) {
  opts = opts || {};
  if (run) { run.pops = run.pops || []; run.pops.push(String(text == null ? '' : text)); if (run.pops.length > 24) run.pops.shift(); }
  /* v170(44523): 보스전엔 중앙 팝업 전부 금지 — 작은 상단 1줄 경고만(보스·도로 시야 100% 확보). VICTORY 만 예외 */
  if (bossAliveNow() && kind !== 'victory') {
    try { clearPopQueue(); if (ui.fx && ui.fx.querySelectorAll) { var olds = ui.fx.querySelectorAll('.lw-pop:not(.lw-bossline)'); for (var oi = 0; oi < olds.length; oi++) if (olds[oi].parentNode) olds[oi].parentNode.removeChild(olds[oi]); } } catch (e0) {}
    showBossLine(text);
    return;
  }
  try {
    if (!ui.fx) ensureDom();
    var doc = getDoc(); if (!doc || !ui.fx) return;
    var k = kind || 'reward';
    var d = doc.createElement('div');
    /* v162: punch = 짧은 숫자 팝 스케일 펀치 · combo(2+) = 연속 격파 강조 */
    d.className = 'lw-pop ' + k + (opts.punch ? ' punch' : '') + (opts.combo >= 2 ? ' combo' : '');
    if (opts.combo >= 2) { try { d.setAttribute('data-combo', String(opts.combo)); } catch (e) {} }
    if (color) { try { d.style.setProperty('--pc', color); } catch (e) { try { d.style.color = color; } catch (e2) {} } }
    d.innerHTML = '<b></b>' + (sub ? '<span></span>' : '');
    var b = d.querySelector ? d.querySelector('b') : null; if (b) b.textContent = String(text == null ? '' : text);
    var sp = d.querySelector ? d.querySelector('span') : null; if (sp && sub) sp.textContent = String(sub);
    ui.fx.appendChild(d);
    /* v164 병렬 2: DOM 에는 대기 노드가 남지만 CSS 로 display:none — 활성(.on) 은 항상 1개뿐 */
    popQ.push(d);
    while (popQ.length > LW_POP_QUEUE_MAX) {
      var drop = popQ[0];
      if (drop === popCur) break;
      popQ.shift();
      try { if (drop && drop.parentNode) drop.parentNode.removeChild(drop); } catch (e) {}
    }
    if (!popCur) showNextPop();
  } catch (e) {}
}
function updateHudDom(R) {
  if (!run) return;
  try {
    var pct = run.pct | 0;
    if (pct !== ui.lastPct) {
      ui.lastPct = pct;
      if (ui.fill) ui.fill.style.height = pct + '%';
      if (ui.pet) ui.pet.style.bottom = pct + '%';
      if (ui.pct) ui.pct.textContent = pct + '%';
    }
    /* v180: 보석 마일스톤 아이콘 활성화 (보석 지급·팡파르·햅틱은 updateMilestones) */
    if (ui.msWrap) {
      var msi = ui.msWrap.querySelectorAll('i');
      for (var mi = 0; mi < msi.length; mi++) { var mth = +msi[mi].getAttribute('data-ms'); var onM = pct >= mth; if (msi[mi].classList.contains('on') !== onM) msi[mi].classList.toggle('on', onM); }
    }
    /* v180: 최고(NEW BEST!) 마커 라인 — 이전 최고 % 위치에 표시 */
    if (ui.bestMark && ui.lastBestMark !== (run.bestPct | 0)) {
      var _bp = clamp(run.bestPct | 0, 0, 100); ui.lastBestMark = _bp;
      ui.bestMark.style.bottom = _bp + '%'; var _lb = ui.bestMark.querySelector('b'); if (_lb) _lb.textContent = 'BEST ' + _bp + '%'; ui.bestMark.classList.toggle('show', _bp > 0);
    }
    if (!run.newBest && pct > run.bestPct) {
      run.newBest = true;
      if (ui.badge) { ui.badge.classList.add('on'); ui.badge.textContent = 'NEW BEST! ' + pct + '%'; }
      lwSfx.newBest();
    } else if (run.newBest && ui.badge) {
      var bt = 'NEW BEST! ' + pct + '%'; if (ui.badge.textContent !== bt) ui.badge.textContent = bt;
    }
    var B = run.boss;
    var showB = !!(B && !B.dead);
    if (ui.boss) {
      if (showB !== ui.bossOn) { ui.bossOn = showB; ui.boss.classList.toggle('on', showB); }
      if (showB) {
        var f = Math.max(0, Math.min(100, Math.round(B.hp / Math.max(1, B.maxHp) * 100)));
        var key = f + '|' + Math.round(B.hp) + '|' + B.maxHp;
        if (key !== ui.lastBoss) {
          ui.lastBoss = key;
          if (ui.bossFill) ui.bossFill.style.width = f + '%';
          if (ui.bossHp) ui.bossHp.textContent = fmtNum(B.hp) + ' / ' + fmtNum(B.maxHp) + ' HP';
        }
        var w = (B.state === 'warn' || B.state === 'dash') ? 'warn' : 'calm';
        if (w !== ui.lastWarn) {
          ui.lastWarn = w; ui.boss.classList.toggle('warn', w === 'warn');
          if (ui.bossWarn) ui.bossWarn.textContent = w === 'warn' ? (B.state === 'dash' ? '돌진!' : '돌진 경고!') : ''; /* v170(44523): 경고 중에만 짧은 1줄 */
        }
      }
    }
  } catch (e) {}
}

/* ================================================================ 8) 로비/결과 강화 보드 — 4색 카드 (파랑·빨강·주황·보라) */
function boardHtml() {
  var Dd = getD(); if (!Dd) return '';
  var st = ensure(Dd); if (!st) return '';
  var coins = +(Dd.game && Dd.game.coins) || 0, gems = Math.max(0, st.gems | 0);
  var gtLv = st.lv.atk | 0, gi = gunInfo(gunTierFor(gtLv)), nextGi = gi.tier === 1 ? gunInfo(2) : (gi.tier === 2 ? gunInfo(3) : null);
  var wpnLine = 'DAMAGE Lv.' + gtLv + ' · ' + gi.ko + (nextGi ? (' · 다음 Lv.' + nextGi.from + ' ' + nextGi.ko) : ' · 최종 단계');
  var cs = chestState(Dd, Date.now());
  var chestHtml = '<div class="lw-chest' + (cs.ready ? ' ready' : '') + '" data-lw-chest-wrap="1">' +
    '<button type="button" class="lw-chest-btn' + (cs.ready ? ' can' : '') + '" data-lw-chest="1"' + (cs.ready ? '' : ' disabled') + '>' +
      '<img src="assets/icons/chibi/128/gem.png" alt="" draggable="false"><b>' + (cs.ready ? 'Free Chest Ready!' : 'Free Chest') + '</b>' +
      '<span>코인 +' + FREE_CHEST_COINS + ' · 보석 +' + FREE_CHEST_GEMS + '</span></button>' +
    '<span class="lw-chest-cd" data-lw-chest-cd="1">' + (cs.ready ? '' : ('다음 상자 ' + fmtCd(cs.remainMs))) + '</span></div>';
  var cards = '';
  for (var i = 0; i < UPGRADES.length; i++) {
    var u = UPGRADES[i]; var lv = st.lv[u.id] | 0; var max = lv >= u.max;
    var c = max ? 0 : cost(u.id, lv);
    var have = u.cur === 'coins' ? coins : gems;
    var can = !max && have >= c;
    var pips = '';
    for (var p = 0; p < u.max; p++) pips += '<i' + (p < lv ? ' class="on"' : '') + '></i>';
    var btn = max ? '완료' : (u.cur === 'coins' ? ('코인 ' + c) : ('보석 ' + c));
    var sv = statValue(u.id, lv);
    cards += '<div class="lw-card' + (max ? ' max' : (can ? ' can' : '')) + '" data-lw-card="' + u.id + '" style="--lwc:' + u.color + ';--lwTint:' + u.tint + ';--lwInk:' + u.ink + '">' +
      '<div class="lw-card-hd"><span class="lw-ic">' + ICONS[u.ic] + '</span><b>' + u.ko + '</b></div>' +
      '<div class="lw-num"><b class="lw-lv">Lv.' + lv + '</b><span class="lw-stat"><i>' + sv.ko + '</i><b>' + sv.val + '</b></span></div>' +
      '<div class="lw-pips">' + pips + '</div>' +
      '<small class="lw-eff">' + effText(u.id, lv) + '</small>' +
      '<button type="button" class="lw-buy' + (can ? ' can' : '') + '" data-lw-buy="' + u.id + '"' + (can ? '' : ' disabled') + '>' + btn + '</button>' +
      '</div>';
  }
  return '<div class="lw-board" data-lw-board="1">' +
    '<div class="lw-board-head"><span class="lw-title"><b>LAST WAR 강화</b><i class="lw-badge">영구 강화</i></span><span class="lw-wallet">' +
      '<i class="lw-w-coin"><img src="assets/icons/chibi/128/coin.png" alt="" draggable="false">코인 ' + fmtNum(coins) + '</i>' +
      '<i class="lw-w-gem"><img src="assets/icons/chibi/128/gem.png" alt="" draggable="false">보석 ' + fmtNum(gems) + '</i>' +
    '</span></div>' +
    '<div class="lw-wpn-bar" data-lw-wpn="' + gi.tier + '"><img src="assets/icons/weapons3d/128/rogue_w0.png" alt="" draggable="false"><span>' + wpnLine + '</span></div>' +
    chestHtml +
    '<div class="lw-cards">' + cards + '</div></div>';
}
function injectHub() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return false;
  try {
    var body = doc.getElementById('arcadeBody'); if (!body) return false;
    var card = body.querySelector('.arc-card.arc-rush') || body.querySelector('.arc-card.g-rush') || body.querySelector('.arc-card[data-game="rush"]');
    if (!card || !card.parentNode) return false;
    if (body.querySelector('.lw-board-wrap[data-lw-where="hub"]')) return true;
    var w = doc.createElement('div'); w.className = 'lw-board-wrap hub'; w.setAttribute('data-lw-where', 'hub');
    w.innerHTML = boardHtml();
    /* v160: 펼침 카드 안 [전체 지도][▶ 바로 플레이] 바로 아래에 배치 —
       카드 헤더 · 시작 버튼 · 영구 강화 보드가 한 화면에 함께 들어온다 */
    var roll = card.querySelector('.v98-detail .v120-roll') || card.querySelector('.v120-roll');
    if (roll) {
      w.className = 'lw-board-wrap hub in-card';
      var sel = roll.querySelector('.v120-sel');
      if (sel && sel.parentNode === roll) roll.insertBefore(w, sel.nextSibling);
      else roll.insertBefore(w, roll.firstChild);
      return true;
    }
    card.parentNode.insertBefore(w, card.nextSibling);
    return true;
  } catch (e) { return false; }
}
function injectResult() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return false;
  try {
    var res = doc.getElementById('arcadeResult'); if (!res) return false;
    if (!res.classList || !res.classList.contains('show')) return false;
    var card = res.querySelector('.res-card.rush'); if (!card) return false;
    if (card.querySelector('.lw-board-wrap[data-lw-where="result"]')) return true;
    var lw = (V._lastRes && V._lastRes.lw) || null;
    var head = '';
    if (lw) {
      if (lw.victory) head += '<div class="lw-res-victory">VICTORY! ' + starGlyphs(lw.stars) + '</div>';
      if (lw.newBest) head += '<div class="lw-res-newbest">NEW BEST! 도달 ' + lw.pct + '% · 최고 ' + lw.bestPct + '%</div>';
      if (!lw.victory && !lw.newBest) head += '<div class="lw-res-pct">도달 ' + lw.pct + '% · 최고 ' + lw.bestPct + '%</div>';
      if (lw.gems > 0) head += '<div class="lw-res-gems"><img src="assets/icons/chibi/128/gem.png" alt="" draggable="false">보석 +' + lw.gems + '</div>';
      if (lw.weapon) head += '<div class="lw-res-wpn">DAMAGE Lv.' + lw.atkLv + ' · ' + lw.weapon + '</div>';
    }
    var w = doc.createElement('div'); w.className = 'lw-board-wrap result'; w.setAttribute('data-lw-where', 'result');
    w.innerHTML = head + boardHtml();
    var btns = card.querySelector('.res-btns');
    if (btns && btns.parentNode === card) card.insertBefore(w, btns); else card.appendChild(w);
    return true;
  } catch (e) { return false; }
}
function refreshBoards(id, popText) {
  var doc = getDoc(); if (!doc || !doc.querySelectorAll) return;
  try {
    var wraps = doc.querySelectorAll('.lw-board-wrap[data-lw-where]');
    for (var i = 0; i < wraps.length; i++) {
      var w = wraps[i];
      w.innerHTML = boardHtml();
      if (popText) {
        var p = doc.createElement('div'); p.className = 'lw-buy-pop'; p.setAttribute('role', 'status'); p.textContent = popText;
        w.appendChild(p);
        (function (node) { try { setTimeout(function () { try { if (node.parentNode) node.parentNode.removeChild(node); } catch (e) {} }, 1700); } catch (e) {} })(p);
      }
    }
  } catch (e) {}
}
function onDocClick(ev) {
  try {
    var t = ev && ev.target;
    var cbtn = (t && t.closest) ? t.closest('[data-lw-chest]') : null;
    if (cbtn) {
      var cr = claimChest(getD());
      if (cr && cr.ok) { lwSfx.newBest(); rushHaptic(HAPTIC.squad); refreshBoards(null, 'Free Chest! 코인 +' + cr.coins + ' · 보석 +' + cr.gems); }
      else { lwSfx.gateBad(); }
      return;
    }
    var btn = (t && t.closest) ? t.closest('[data-lw-buy]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-lw-buy');
    var r = buy(getD(), id);
    if (r && r.ok) { lwSfx.upgrade(); rushHaptic(HAPTIC.weapon); refreshBoards(id, r.pop); }
    else { lwSfx.gateBad(); }
  } catch (e) {}
}
/* v180: 무료 상자 카운트다운 — 보드 전체를 다시 그리지 않고 라벨만 갱신 */
function chestTick() {
  try {
    var doc = getDoc(); if (!doc || !doc.querySelectorAll) return;
    var cs = chestState(getD());
    var txt = cs.ready ? '' : ('다음 상자 ' + fmtCd(cs.remainMs));
    var els = doc.querySelectorAll('[data-lw-chest-cd]');
    for (var i = 0; i < els.length; i++) if (els[i].textContent !== txt) els[i].textContent = txt;
    if (cs.ready) {
      var ds = doc.querySelectorAll('[data-lw-chest][disabled]');
      if (ds && ds.length) refreshBoards();
    }
  } catch (e) {}
}
function armChestTimer() {
  try {
    if (root.__lw180ChestTimer || !root.setInterval) return;
    root.__lw180ChestTimer = root.setInterval(chestTick, 1000);
  } catch (e) {}
}
var obs = [];
function startObservers() {
  var doc = getDoc(); if (!doc || !root.MutationObserver) return;
  try {
    var mount = function (el, fn) {
      if (!el || !el.querySelector) return;
      var o = new root.MutationObserver(function () { try { fn(); } catch (e) {} });
      o.observe(el, { childList: true });
      obs.push(o);
    };
    if (!obs.length) { mount(doc.getElementById('arcadeBody'), injectHub); mount(doc.getElementById('arcadeResult'), injectResult); }
  } catch (e) {}
}
function injectCss() {
  var doc = getDoc(); if (!doc || !doc.head || !doc.createElement) return false;
  try {
    if (!doc.getElementById('lwStyle') && !(doc.querySelector && doc.querySelector('link[href*="style-v152-lastwar.css"]'))) {
      var l = doc.createElement('link'); l.id = 'lwStyle'; l.rel = 'stylesheet'; l.href = 'style-v152-lastwar.css?v=174';
      doc.head.appendChild(l);
    }
    /* v164(44298): 러시 HUD 토스트 간격 · 행동 규칙 CSS 1장 추가 주입(index.html 링크 수 불변) */
    if (!doc.getElementById('lw164Style') && !(doc.querySelector && doc.querySelector('link[href*="style-v164-rush-44298.css"]'))) {
      var l2 = doc.createElement('link'); l2.id = 'lw164Style'; l2.rel = 'stylesheet'; l2.href = 'style-v164-rush-44298.css?v=174';
      doc.head.appendChild(l2);
    }
    /* v180: 별도 CSS — 원신 다크 슬레이트 톤 · blur 0 · text-stroke 0 (기존 CSS 무접촉) */
    if (!doc.getElementById('lw180Style') && !(doc.querySelector && doc.querySelector('link[href*="style-v180-rush-lwz.css"]'))) {
      var l3 = doc.createElement('link'); l3.id = 'lw180Style'; l3.rel = 'stylesheet'; l3.href = 'style-v180-rush-lwz.css?v=182';
      doc.head.appendChild(l3);
    }
    /* v170(44523): 보스전 컴팩트 HUD 오버라이드 — 작은 단일 상단 HP 바 + 짧은 1줄 경고만 (중앙 시야 개방) */
    if (!doc.getElementById('lwV170Css')) {
      var st = doc.createElement('style'); st.id = 'lwV170Css';
      st.textContent = [
        'html body #arcadePlay #lwBossBar{top:calc(var(--safe,8px) + 8px)!important;width:min(58vw,214px)!important;gap:2px!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-head{justify-content:center!important;gap:4px!important;min-height:0!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-head b{display:none!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-warn{font-size:11px!important;line-height:1.15!important;padding:1px 8px!important;box-shadow:0 0 0 1.5px #F8FAFC!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-warn:empty{display:none!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-bar{height:10px!important;box-shadow:0 0 0 1.5px #F8FAFC,0 0 0 3px #0F172A!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-hp{font-size:10px!important;line-height:1.3!important;padding:0 7px!important;box-shadow:0 0 0 1.5px #F8FAFC!important;}',
        'html body #arcadePlay #lwFx .lw-pop.lw-bossline{display:none!important;position:absolute!important;left:50%!important;top:calc(var(--safe,8px) + 46px)!important;right:auto!important;bottom:auto!important;transform:translateX(-50%)!important;z-index:98!important;flex-direction:row!important;align-items:center!important;gap:0!important;animation:none!important;opacity:1!important;font-size:12px!important;font-weight:900!important;line-height:1.2!important;color:#fff!important;background:rgba(15,23,42,.82)!important;border-radius:999px!important;padding:3px 12px!important;white-space:nowrap!important;max-width:84vw!important;overflow:hidden!important;text-overflow:ellipsis!important;box-shadow:none!important;text-shadow:none!important;}',
        'html body #arcadePlay #lwFx .lw-pop.lw-bossline.on{display:flex!important;}'
      ].join('');
      doc.head.appendChild(st);
    }
    return true;
  } catch (e) { return false; }
}

/* ================================================================ 9) 정산 — 실패해도 코인 100% 보존 · NEW BEST! · VICTORY! */
function settleRun(res) {
  if (!run || run.settled) return null;
  var Dd = getD(); var st = ensure(Dd);
  run.settled = true; run.on = false;
  if (!st) return null;
  var pctLive = run.pct | 0;
  try { var RR = run.R; if (RR && RR.cfg) { var pv = pctOf(RR.traveled, RR.cfg.length); if (pv > pctLive) pctLive = pv; } } catch (e) {}
  var pct = clamp(pctLive, 0, 100);
  run.pct = pct;
  var newBest = pct > (st.bestPct | 0);
  if (newBest) st.bestPct = pct;
  st.runs = (st.runs | 0) + 1;
  var won = !!(res && res.win) || !!run.victory;
  if (won) st.wins = (st.wins | 0) + 1;
  st.bestStage = Math.max(st.bestStage | 0, run.stage | 0);
  var extra = run.coins | 0;
  st.coinsEarned = (st.coinsEarned | 0) + extra;
  run.newBest = newBest; run.bestPct = st.bestPct | 0; run.won = won;
  if (res) {
    res.coins = (+res.coins || 0) + extra;
    res.lw = { pct: pct, newBest: newBest, bestPct: st.bestPct | 0, coins: extra, killCoins: run.killCoins | 0, killN: run.killN | 0, gems: run.gems | 0,
      gunTier: run.gunTier | 0, atkLv: (st.lv.atk | 0), weapon: gunTierName(run.gunTier), gunK: gunDmgK(run.gunTier), gunRateK: gunRateK(run.gunTier),
      victory: !!run.victory, stars: run.victory ? (run.stars | 0) : 0,
      broken: run.broken | 0, rescued: run.rescued | 0, trample: run.trample | 0, victoryBonus: run.victoryBonus | 0 };
    if (extra > 0) {
      var line = '배럴·구출 보상 +' + extra;
      res.bonusDetail = res.bonusDetail ? (res.bonusDetail + ' · ' + line) : line;
      if (!res.bonus) res.bonus = line;
    }
    if (run.victory) res.stars = Math.max(res.stars | 0, run.stars | 0);
    V._lastRes = res;
  }
  try { if (Dd && Dd.game) Dd.game.coins = (+Dd.game.coins || 0) + extra; } catch (e) {}
  try { if (Dd && typeof Dd.save === 'function') Dd.save(); } catch (e) {}
  /* v180: 실패(분대 붕괴)도 피격/실패 햅틱 — 획득 코인은 100% 보존 */
  if (!won) rushHaptic(HAPTIC.hurt);
  try { if (run.R) run.R.lwzGunTier = 0; } catch (eG) {}
  hideHud();
  cleanupWorld();
  return res;
}
function leaveRun() {
  if (run) { run.on = false; run.settled = true; try { if (run.R) run.R.lwzGunTier = 0; } catch (eG) {} }
  cleanupWorld(); hideHud();
  V._lastRes = null;
  try { clearPopQueue(); bossLineEl = null; if (ui.fx) ui.fx.innerHTML = ''; } catch (e) {}
}
function snapshot() {
  if (!run) return null;
  return {
    on: !!run.on, settled: !!run.settled, won: !!run.won, stage: run.stage, t: Math.round(run.t * 100) / 100,
    pct: run.pct | 0, bestPct: run.bestPct | 0, newBest: !!run.newBest,
    coins: run.coins | 0, broken: run.broken | 0, rescued: run.rescued | 0, trample: run.trample | 0,
    victory: !!run.victory, stars: run.stars | 0, victoryBonus: run.victoryBonus | 0,
    atkMult: Math.round(run.atkMult * 100) / 100, rateMul: run.rateMul, atkK: Math.round(run.atkK * 100) / 100,
    rateK: Math.round(run.rateK * 100) / 100, revK: Math.round(run.revK * 100) / 100, startSquad: run.startSquad,
    /* v180: 무기 3단 진화 · 킬 코인 · 보석 마일스톤 */
    gunTier: run.gunTier | 0, gunK: gunDmgK(run.gunTier), gunRateK: gunRateK(run.gunTier), gunName: gunTierName(run.gunTier), newWeapon: run.newWeapon | 0,
    killCoins: run.killCoins | 0, killN: run.killN | 0, gems: run.gems | 0, milestones: Object.keys(run.milestones || {}).map(Number),
    barriers: (run.barriers || []).map(function (b) { return { idx: b.idx, x: b.x, z: Math.round(b.z * 100) / 100, hp: Math.max(0, Math.round(b.hp)), maxHp: b.maxHp, reward: b.reward, tire: !!b.tire, variant: b.variant, broken: !!b.broken, expired: !!b.expired }; }),
    rescue: run.rescue ? { hp: Math.max(0, Math.round(run.rescue.hp)), maxHp: run.rescue.maxHp, done: !!run.rescue.done, z: Math.round(run.rescue.z * 10) / 10 } : null,
    hero: !!(run.hero && run.hero.group),
    boss: run.boss ? { hp: Math.max(0, Math.round(run.boss.hp)), maxHp: run.boss.maxHp, x: Math.round(run.boss.x * 100) / 100, z: Math.round(run.boss.z * 100) / 100, state: run.boss.state, dead: !!run.boss.dead, halfW: run.boss.halfW, glb: !!run.boss.glb, mon: run.boss.mon ? (run.boss.mon.id || null) : null, knockT: Math.round((run.boss.knockT || 0) * 100) / 100 } : null,
    bossSpawned: !!run.bossSpawned, bossDead: !!run.bossDead, pops: (run.pops || []).slice(),
    /* v162: 배럴 파괴 손맛 상태 — 연속 격파 콤보 · 숫자 팝 펀치 횟수 · 마지막 펀치 */
    breakCombo: run.breakCombo | 0, bestBreakCombo: run.bestBreakCombo | 0, punchN: run.punchN | 0, lastPunch: run.lastPunch || null
  };
}

/* ================================================================ 10) 훅 설치 (lazy · 멱등) */
var installedFlag = false;
function install() {
  var Wd = getW(), doc = getDoc(); if (!Wd || !Wd.arcade) return false;
  var ok = true;
  try {
    if (typeof Wd.updateArcade === 'function' && !Wd.updateArcade.__lw) {
      var prevU = Wd.updateArcade;
      var wrapU = function (dt, input) { var r = prevU.apply(this, arguments); try { tick(dt); } catch (e) {} return r; };
      wrapU.__lw = true; Wd.updateArcade = wrapU;
    }
    if (!Wd.updateArcade || !Wd.updateArcade.__lw) ok = false;
  } catch (e) { ok = false; }
  try {
    if (typeof Wd.arcadeStart === 'function' && !Wd.arcadeStart.__lw) {
      var prevS = Wd.arcadeStart;
      var wrapS = function (gameId, stage, opts) {
        var r = prevS.apply(this, arguments);
        try { if (gameId === 'rush' && r && r.ok !== false) beginRun(stage || (r && r.stage) || 1); } catch (e) {}
        return r;
      };
      wrapS.__lw = true; Wd.arcadeStart = wrapS;
    }
    if (!Wd.arcadeStart || !Wd.arcadeStart.__lw) ok = false;
  } catch (e) { ok = false; }
  try {
    if (typeof Wd.arcadeQuit === 'function' && !Wd.arcadeQuit.__lw) {
      var prevQ = Wd.arcadeQuit;
      var wrapQ = function () { try { leaveRun(); } catch (e) {} return prevQ.apply(this, arguments); };
      wrapQ.__lw = true; Wd.arcadeQuit = wrapQ;
    }
  } catch (e) {}
  try {
    if (typeof Wd.onArcadeEnd === 'function' && !Wd.onArcadeEnd.__lw) {
      var prevE = Wd.onArcadeEnd;
      var wrapE = function (game, res) {
        try { if (game === 'rush') settleRun(res); } catch (e) {}
        var r = prevE.apply(this, arguments);
        try { if (game === 'rush') injectResult(); } catch (e) {}
        return r;
      };
      wrapE.__lw = true; Wd.onArcadeEnd = wrapE;
    } else if (typeof Wd.onArcadeEnd !== 'function') ok = false;
  } catch (e) {}
  try {
    if (typeof Wd.arcadeState === 'function' && !Wd.arcadeState.__lw) {
      var prevSt = Wd.arcadeState;
      var wrapSt = function () { var s = prevSt.apply(this, arguments) || {}; try { s.lastwar = snapshot(); } catch (e) {} return s; };
      wrapSt.__lw = true; Wd.arcadeState = wrapSt;
    }
  } catch (e) {}
  try { ensure(getD()); } catch (e) {}
  try { armSfxUnlock(); } catch (e) {}
  try { armChestTimer(); } catch (e) {}
  try {
    if (root.addEventListener && !root.__lwGateEv) {
      root.__lwGateEv = true;
      root.addEventListener('cpl:rushGate', function () { rushHaptic(HAPTIC.gate); });   /* v180: 게이트 돌파 [12] */
    }
  } catch (e) {}
  try {
    if (doc && doc.addEventListener && !doc.__lwClick) { doc.__lwClick = true; doc.addEventListener('click', onDocClick, false); }
  } catch (e) {}
  try { startObservers(); } catch (e) {}
  try { injectCss(); } catch (e) {}
  try { injectHub(); injectResult(); } catch (e) {}
  if (ok) installedFlag = true;
  return ok;
}

/* ================================================================ 11) 공개 API (window.LastWar · CPL.LASTWAR) */
var V = {
  version: VERSION, name: 'LastWar',
  COL: COL, UPGRADES: UPGRADES, REWARD_CYCLE: REWARD_CYCLE.slice(), REWARD_META: REWARD_META,
  BARRIER_FRACS: BARRIER_FRACS.slice(), RESCUE_FRAC: RESCUE_FRAC, BOSS_FRAC: BOSS_FRAC,
  BARRIER_HALF_W: BARRIER_HALF_W, BARRIER_LANE_X: BARRIER_LANE_X, RESCUE_X: RESCUE_X, BOSS_HALF_W: BOSS_HALF_W,
  BREAK_COMBO_WINDOW: LW_BREAK_COMBO_WINDOW, BREAK_SHAKE: LW_BREAK_SHAKE, BREAK_SHAKE_CD: LW_BREAK_SHAKE_CD,
  POP_MS: LW_POP_MS, POP_VICTORY_MS: LW_POP_VICTORY_MS, POP_QUEUE_MAX: LW_POP_QUEUE_MAX,
  cost: cost, maxLv: maxLv, upgradeEffect: upgradeEffect, estimateDps: estimateDps, popupText: popupText, effText: effText, statValue: statValue,
  barrierHP: barrierHP, fmtHP: fmtHP, fmtNum: fmtNum, rewardOf: rewardOf, barrierXOf: barrierXOf,
  rescueHP: rescueHP, bossHP: bossHP, starsFor: starsFor, pctOf: pctOf, starGlyphs: starGlyphs, fmtCd: fmtCd,
  FREE_CHEST_MS: FREE_CHEST_MS, FREE_CHEST_COINS: FREE_CHEST_COINS, FREE_CHEST_GEMS: FREE_CHEST_GEMS,
  GEM_MILESTONES: GEM_MILESTONES, GUN_TIERS: GUN_TIERS, HAPTIC: HAPTIC, BOSS_HIT_HAPTIC_MS: BOSS_HIT_HAPTIC_MS,
  TIRE_LADDER: TIRE_LADDER.slice(), tireLadderText: tireLadderText,
  chestState: chestState, claimChest: claimChest, rushHaptic: rushHaptic, hapticStats: function () { return Object.assign({}, hapticState); },
  gunTierFor: gunTierFor, gunInfo: gunInfo, gunDmgK: gunDmgK, gunRateK: gunRateK, gunCol: gunCol, gunTierName: gunTierName, walletOf: walletOf,
  state: ensure, canBuy: canBuy, buy: buy, applyReward: applyReward,
  lwSfx: lwSfx,
  install: install, installed: function () { return !!installedFlag; },
  runState: snapshot, snapshot: snapshot,
  render: { boardHtml: boardHtml, hub: injectHub, result: injectResult, refresh: refreshBoards },
  debug: {
    addBarrier: function (idx, z) { return run && run.R ? addBarrier(run.R, idx, z) : null; },
    hitBarrier: function (i, dmg) { if (!run) return null; var bar = run.barriers[i]; if (!bar) return null; hitBarrier(run.R, bar, dmg == null ? 999999 : dmg); return { hp: Math.max(0, Math.round(bar.hp)), broken: !!bar.broken, reward: bar.reward, rewardInfo: bar.rewardInfo || null }; },
    setBarrierZ: function (i, z) { var bar = run && run.barriers[i]; if (!bar) return null; bar.z = z; if (bar.group) bar.group.position.z = z; return bar.z; },
    spawnRescue: function (z) { if (!run) return null; if (!run.rescue) spawnRescue(run.R); if (run.rescue && z != null) { run.rescue.z = z; if (run.rescue.group) run.rescue.group.position.z = z; } return run.rescue ? { hp: run.rescue.hp, x: run.rescue.x, maxHp: run.rescue.maxHp } : null; },
    hitRescue: function (dmg) { if (!run || !run.rescue) return null; hitRescue(run.R, run.rescue, dmg == null ? 999999 : dmg); return { hp: run.rescue ? Math.max(0, Math.round(run.rescue.hp)) : 0, rescued: run.rescued, done: !!(run.rescue && run.rescue.done) }; },
    spawnBoss: function () { if (!run) return null; if (!run.boss) spawnBoss(run.R); return snapshot().boss; },
    hitBoss: function (dmg) { if (!run || !run.boss) return null; hitBoss(run.R, run.boss, dmg == null ? 999999 : dmg); return { hp: Math.max(0, Math.round(run.boss.hp)), dead: !!run.boss.dead, victory: !!run.victory, stars: run.stars }; },
    forceDash: function () { var B = run && run.boss; if (!B) return null; B.state = 'dash'; B.dashT = 0.40; B.z = B.dashZ; B.x = num(run.R.squadX, 0); return true; },
    popState: function () { var act = null; try { act = popCur && popCur.querySelector ? popCur.querySelector('b').textContent : null; } catch (e) {} return { active: !!popCur, activeText: act, pending: popQ.length, queued: popQ.map(function (n) { try { return n.querySelector('b').textContent; } catch (e) { return ''; } }) }; },
    setPopMs: function (ms) { var n = Math.max(200, Math.floor(num(ms, LW_POP_MS))); LW_POP_MS = n; return n; },
    tick: tick
  }
};
V._lastRes = null;
root.LastWar = V;
root.rushHaptic = rushHaptic;
try { root.CPL = root.CPL || {}; root.CPL.LASTWAR = V; if (root.CPL.W) root.CPL.W.rushHaptic = rushHaptic; } catch (e) {}

/* ================================================================ 12) 자동 설치 (즉시 + DOMContentLoaded + load + 짧은 재시도) */
try { install(); } catch (e) {}
try {
  var _doc = getDoc();
  if (_doc && _doc.addEventListener) {
    if (_doc.readyState === 'loading') _doc.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
  }
  if (root.addEventListener) root.addEventListener('load', function () { try { install(); } catch (e) {} });
} catch (e) {}
try {
  var _tries = 0;
  var _retry = function () {
    try {
      if (installedFlag || _tries++ >= 12) return;
      install();
      if (!installedFlag) setTimeout(_retry, 150);
    } catch (e) {}
  };
  if (!installedFlag) setTimeout(_retry, 0);
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);

;

/* ─── [6/10] petland-v152-fun-loop.js ─── */
/* 🎉 v152 병렬 10 + v158 병렬 2 — 전 게임 재미 요소: 연속 콤보 피버 팝 · 오늘의 미니 3미션 · 깜짝 보물상자 · 7일 연속 출석 체크 보드 (window.FunLoop)
   ────────────────────────────────────────────────────────────────────────────────────────────
   독립 모듈 — 기존 JS/CSS/index.html 무접촉! (신규 js/petland-v152-fun-loop.js + style-v152-fun-loop.css + tests/v152-fun-loop.test.js)
   저장은 D.game.funLoop 하위 키만 사용한다. SAVE_KEY · SAVE_VERSION 불변(기존 세이브 스키마 무수정).
   CSS 는 installCss() 가 <link id="v152-fun-loop-css"> 로 스스로 주입한다.

   ■ 1) 연속 콤보 피버 팝 & 보너스
        · window 의 'cpl:combo' 이벤트(detail = 숫자 | {combo|count|n|chain|streak}) 또는 FunLoop.recordCombo(n) 을 감지.
        · 5 / 10 / 20 / 30 달성 시 황금 리워드 칩 팝: "5콤보! +10코인" · "10콤보 FEVER! +25코인" · "20콤보 FEVER! +50코인" · "30콤보 FEVER! +80코인"
        · 같은 콤보 체인 안에서 같은 마일스톤은 1회만 · 같은 마일스톤 재지급 방어(1.5초 디듀프) · 체인 리셋(n<=1 또는 n 감소 또는 2.6초 무입력) 시 새 체인.
        · 팝은 상단 안전 위치(세로: top 216px = 상단 HUD ≤208 아래 · 가로: hud 아래 76px) 중앙, 최대폭 calc(100vw - 208px) → 우측 미니 칩과 8px 이상 이격 · 중앙 3D 시야 무가림.
   ■ 2) 오늘의 미니 3미션 (라이트 재미 루프)
        · 하루 3개(전투/플레이 · 카페 · 소셜/보스)가 날짜별로 자동 회전 · D.game.funLoop.date 기준 매일 자동 리셋.
        · 진행은 실제 게임 훅을 감싸서 자동 기록:
            D.arcadeResult(승리) → 미니게임 클리어   /  W.wildState().kills 증가 → 야생 몹 처치 (pollWild)
            D.placeFurniture(place) → 가구 배치       /  W.cafeServeVisitor(ok) → 카페 대접
            W.cafeInteract(ok) → 펫 쓰다듬기·놀아주기 · 간식   /  D.dungeonBossReward → 보스 처치
            D.vipServe(done) → VIP 대접 완료   /  recordCombo(n>=10) → 10콤보 달성
          그 밖에 FunLoop.notify(type, n) / window 'cpl:visit' · 'cpl:heart' 이벤트로도 기록 가능(친구 집 방문 등 확장).
        · 완료 즉시 받기! 황금 칩 노출 → 탭 시 코인/간식 보상 + SfxJuice.upgrade() (0예외 가드 — 없거나 던져도 성공).
        · 평소에는 초경량 미니 칩 1개("미션 0/3")만 · 탭 시 100% 불투명 웜크림 카드 열림(3줄 + 받기! 버튼).
        · 우측 상단 도구(#hudTR)·좌측 카드(#hudTL)·모달과 0px²: 위치는 placeUI() 가 실측(hudTL/hudTR/toast/banner/actionCluster)으로 계산,
          자리가 없으면 겹치지 않고 숨긴다. 가로모드(vw>vh)에서는 좌상단 HUD 아래 왼쪽 모서리(left 8 · top 76)로 자동 전환.
   ■ 3) 깜짝 보물상자 이벤트 API rollSurpriseBox(source)
        · 미니게임 클리어(minigame 25%) · 보스 처치(boss 35%) · 집 방문 완료(visit 30%) · 야생(wild 20%) 확률 → 언제나 20~35%.
        · 당첨 시 +코인(30~80) 50% / +간식(1~3) 35% / +티켓(1) 15% 랜덤 보상 → D.game 반영 + D.save() + 팝.
        · 2번째 인자 { rng } 로 난수 주입 가능(테스트 결정론).
   ■ 4) v158 병렬 2 — 7일 연속 출석 체크 보드 (D.game.funLoop.attendance)
        · 1일 1회 수령 · 1~7일차 코인/간식/진화 사탕(treats) 보상 · 7일차 특별 보상(코인+간식+진화 사탕+황금 진화 사탕 1, 전용 연출).
        · 같은 날 중복 수령 완벽 차단(reason 'already') · 시계 역행 차단('clock') · 하루 건너뛰면 연속 리셋(1일차부터) · 7일 완주 후 다음 날 새 사이클(1일차).
        · 값은 D.game.funLoop.attendance = { v, streak, lastClaimDate, totalClaims, cycles, bestStreak } 에만 기록 · _preLoad 보호(_save 가드) 동일.
        · 미션 카드(#flCard) 안에 '오늘의 미션 | 출석 7일' 2탭 토글 — 기본 탭 '오늘의 미션' 100% 보존, 출석 탭에 4+3 보드.
        · 보상 수령 시 window.SfxJuice?.uiClick · upgrade 안전 호출(없거나 던져도 성공).
   ■ 표현 규칙 — 평면 라인원/스프라이트 0개(인라인 SVG 원 0 · 캔버스 2D 0), 치비 PNG 아이콘 + 100% 불투명 웜크림(#FFF9EF) · 딥틸(#0F766E/#0B5F59) · 골드(#F2C96B/#F4B63F) 1톤.

     공개 API — window.FunLoop (별칭 CPL.FunLoop · CPL.V152FunLoop)
       version · name · STYLE_ID · CSS_HREF · LAYOUT · COMBO_MILESTONES · SURPRISE_CHANCE · REWARD · POP_MS
       defaultFunLoop() · dateStr(ts?) · dayNumber(dateStr) · missionsFor(dateStr) · ensureState(now?) · missionViews(now?) · getMissions(now?) · state()
       recordCombo(n, opts?) · notify(type, n?, meta?, opts?) · report(별칭)
       claimMission(idOrIndex) · claimNext() · openCard(tab?) · closeCard() · toggleCard() · setTab(tab)
       ATTENDANCE_CYCLE(7) · ATTENDANCE_DAYS · defaultAttendance() · ensureAttendance(now?) · attendanceState(now?) · attendanceViews(now?) · claimAttendance(now?)
       rollSurpriseBox(source, opts?) · pollWild()
       chipRect(vw, vh, opt?) · popRect(vw, vh, opt?) · cardRect(vw, vh, opt?) · overlapArea(a, b) · resolveTop(o)
       installCss(doc?) · ensureDom() · updateUI() · placeUI() · bindEvents() · showPop(text, kind?, duration?) · hidePop() · tick(now?) · stop() · boot() · hookDataApi()
       stats (live) · _setClock(fn) · _resetClock()

     ■ 부팅 순서 안전장치 — 모듈 평가 시점에 즉시 hookDataApi() : D.load · D.defaultGame 래핑.
        게임이 D.load() 를 부르기 전(_preLoad)에는 절대 D.save() 하지 않는다 — 부트 순서상 D.game 이 아직 기본값이라
        먼저 저장하면 플레이어 세이브를 기본값으로 덮어쓰게 된다. D.load 래퍼가 _loaded=true 로 표시한 뒤에만 기록.
        D.defaultGame 래핑으로 base 에 funLoop 키가 생겨, petland-data D.load 의 `Object.keys(base)` 복사 루프가 funLoop 를 보존한다.
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var VERSION = 152;
var NAME = 'FunLoop';
var STYLE_ID = 'v152-fun-loop-css';
var CSS_HREF = 'style-v152-fun-loop.css?v=174';
var TICK_MS = 400;
var POP_MS = 1700;

var D = root.CPL = root.CPL || {};

/* ================================================================ 0) 상수 — style-v152-fun-loop.css 와 1:1 */
/* 미니 칩 기하(순수 계산용). right 12 · w 84 · h 28 · top 216(세로) / left 8 · top 76(가로) */
var LAYOUT = { chipW: 84, chipH: 28, right: 12, left: 8, top: 216, landTop: 76, gap: 8, popH: 32, cardW: 300, cardH: 214, popGapX: 104, shortH: 700 };

var COMBO_MILESTONES = [
  { at: 5,  coins: 10, label: '5콤보! +10코인',        fever: false },
  { at: 10, coins: 25, label: '10콤보 FEVER! +25코인',  fever: true },
  { at: 20, coins: 50, label: '20콤보 FEVER! +50코인',  fever: true },
  { at: 30, coins: 80, label: '30콤보 FEVER! +80코인',  fever: true }
];
var COMBO_RESET_MS = 2600;    /* 이 시간 동안 콤보 입력이 없으면 새 체인 */
var COMBO_DEDUPE_MS = 1500;   /* 같은 마일스톤 재지급 방어(이벤트·직접 호출 이중 공급 차단) */

/* 깜짝 보물상자 — 모든 확률 20~35% */
var SURPRISE_CHANCE = { minigame: 0.25, boss: 0.35, visit: 0.30, wild: 0.20, 'default': 0.20 };
var SURPRISE_ALIAS = {
  arcade: 'minigame', clear: 'minigame', minigameclear: 'minigame', game: 'minigame',
  dungeon: 'boss', bosskill: 'boss', kill: 'boss',
  house: 'visit', friend: 'visit', visithouse: 'visit', myhome: 'visit', home: 'visit',
  mob: 'wild', wildkill: 'wild', field: 'wild'
};
var REWARD = { coinMin: 30, coinMax: 80, snackMin: 1, snackMax: 3, ticketMin: 1, ticketMax: 1, coinCut: 0.50, snackCut: 0.85 };

/* v158 병렬 2 — 7일 연속 출석 체크 보드. 1일 1회 수령 · 1~7일차 코인/간식/진화 사탕 · 7일차 특별 보상 */
var ATTENDANCE_CYCLE = 7;
var ATTENDANCE_DAYS = [
  { day: 1, coins: 30,  snacks: 1, treats: 0, evoGold: 0, icon: 'coin',       main: '코인 30',  sub: '간식 1',      grand: false, pop: '출석 1일차! 코인 +30' },
  { day: 2, coins: 45,  snacks: 1, treats: 0, evoGold: 0, icon: 'coin',       main: '코인 45',  sub: '간식 1',      grand: false, pop: '출석 2일차! 코인 +45' },
  { day: 3, coins: 50,  snacks: 0, treats: 1, evoGold: 0, icon: 'evo_candy',  main: '코인 50',  sub: '사탕 1',      grand: false, pop: '출석 3일차! 코인 +50' },
  { day: 4, coins: 70,  snacks: 2, treats: 0, evoGold: 0, icon: 'coin',       main: '코인 70',  sub: '간식 2',      grand: false, pop: '출석 4일차! 코인 +70' },
  { day: 5, coins: 60,  snacks: 0, treats: 2, evoGold: 0, icon: 'evo_candy',  main: '사탕 2',   sub: '코인 60',     grand: false, pop: '출석 5일차! 사탕 +2' },
  { day: 6, coins: 100, snacks: 0, treats: 2, evoGold: 0, icon: 'evo_candy',  main: '코인 100', sub: '사탕 2',      grand: false, pop: '출석 6일차! 코인 +100' },
  { day: 7, coins: 150, snacks: 3, treats: 3, evoGold: 1, icon: 'gold_candy', main: '특별 보상', sub: '황금사탕 1', grand: true,  pop: '7일차 특별 보상!' }
];

/* 오늘의 미니 3미션 — 슬롯(play · cafe · social)별 풀, 날짜로 자동 회전 */
var MISSION_POOL = {
  play: [
    { id: 'clear3',  title: '미니게임 3판 클리어', short: '미니게임 3판', icon: 'arcade_machine', events: ['minigameClear'], goal: 3, reward: { coins: 70, snacks: 1 } },
    { id: 'wild3',   title: '야생 몹 3마리 처치',   short: '야생 몹 3마리', icon: 'sword',          events: ['wildKill'],      goal: 3, reward: { coins: 60, snacks: 1 } },
    { id: 'combo10', title: '한 번에 10콤보 달성',   short: '10콤보 달성',   icon: 'flame_hot',      events: ['combo10'],       goal: 1, reward: { coins: 60, snacks: 1 } }
  ],
  cafe: [
    { id: 'furnish1', title: '가구 1개 배치하기',    short: '가구 배치 1회', icon: 'furniture_gift', events: ['furnish'],    goal: 1, reward: { coins: 50, snacks: 1 } },
    { id: 'serve2',   title: '카페 손님 2명 대접하기', short: '카페 대접 2회', icon: 'cafe_cup',       events: ['cafeServe'],  goal: 2, reward: { coins: 65, snacks: 2 } }
  ],
  social: [
    { id: 'heart1', title: '펫 쓰다듬기(하트) 1회',   short: '펫 하트 1회',   icon: 'heart_hp',       events: ['heart'],      goal: 1, reward: { coins: 45, snacks: 1 } },
    { id: 'pet2',   title: '펫 놀아주기·간식 2회',   short: '펫 케어 2회',   icon: 'paw',            events: ['petCare'],    goal: 2, reward: { coins: 55, snacks: 1 } },
    { id: 'boss1',  title: '던전 보스 처치 1회',     short: '보스 처치 1회', icon: 'crown_rank',     events: ['bossKill'],   goal: 1, reward: { coins: 80, snacks: 2 } }
  ]
};
var NOTIFY_ALIAS = {
  minigame: 'minigameClear', arcade: 'minigameClear', clear: 'minigameClear', minigameclear: 'minigameClear',
  wild: 'wildKill', wildkill: 'wildKill', mob: 'wildKill',
  combo: 'combo10', combo10: 'combo10',
  furn: 'furnish', furniture: 'furnish', place: 'furnish',
  serve: 'cafeServe', cafeserve: 'cafeServe', cafe: 'cafeServe',
  pet: 'heart', heart: 'heart', petcare: 'petCare', care: 'petCare',
  boss: 'bossKill', bosskill: 'bossKill', dungeon: 'bossKill',
  vip: 'vipServe', vipsServe: 'vipServe', vips: 'vipServe', vipserve: 'vipServe',
  visit: 'visit', house: 'visit'
};

/* ================================================================ 1) 유틸 */
var _nowFn = function () { return Date.now(); };
function _now() { try { var t = _nowFn(); return isFinite(t) ? t : Date.now(); } catch (e) { return Date.now(); } }
function _num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _pad2(n) { return (n < 10 ? '0' : '') + n; }
function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
var _doc = function () { try { return root.document || null; } catch (e) { return null; } };
function _game() { try { return (D && D.game && typeof D.game === 'object') ? D.game : null; } catch (e) { return null; } }
/* 게임 부트 전(아직 D.load() 를 부르지 않은 상태)에는 절대 저장하지 않는다 — 부팅 순서상 D.game 은 아직 기본값이라
   여기서 save 하면 플레이어의 기존 세이브를 기본값으로 덮어쓴다. D.load 가 한 번이라도 호출된 뒤에만 기록한다. */
var _loaded = false;
function _preLoad() { return !_loaded && typeof D.load === 'function'; }
function _save() { try { if (_preLoad()) return false; if (D && typeof D.save === 'function') { D.save(); return true; } } catch (e) {} return false; }
function _refreshHud() { try { if (D && D.UI && typeof D.UI.refreshHud === 'function') D.UI.refreshHud(); } catch (e) {} }
function _chibi(id) { return 'assets/icons/chibi/128/' + id + '.png?v=174'; }

/* 로컬 날짜 문자열 YYYY-MM-DD (게임의 todayKey 규칙과 동일) */
function dateStr(ts) {
  var d;
  if (ts == null) d = new Date(_now());
  else if (typeof ts === 'object' && ts && typeof ts.getFullYear === 'function') d = ts;
  else d = new Date(ts);
  if (!d || !isFinite(d.getTime())) d = new Date(_now());
  return d.getFullYear() + '-' + _pad2(d.getMonth() + 1) + '-' + _pad2(d.getDate());
}
function dayNumber(dateStrIn) {
  var p = String(dateStrIn || '').split('-');
  var y = +p[0], m = +p[1], d = +p[2];
  if (!(y > 1970 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/* ================================================================ 2) 상태 · 미션 정의 */
function defaultFunLoop() {
  return { v: 1, date: '', missions: [], bestCombo: 0, claimedTotal: 0, coinsTotal: 0, boxes: 0, attendance: defaultAttendance() };
}

function rewardLabel(r) {
  r = r || {};
  var parts = [];
  if (r.coins) parts.push('코인 +' + r.coins);
  if (r.snacks) parts.push('간식 +' + r.snacks);
  if (r.treats) parts.push('진화 사탕 +' + r.treats);
  if (r.evoGold) parts.push('황금 진화 사탕 +' + r.evoGold);
  return parts.join(' · ');
}
(function () { for (var i = 0; i < ATTENDANCE_DAYS.length; i++) ATTENDANCE_DAYS[i].label = rewardLabel(ATTENDANCE_DAYS[i]); })();

/* 7일 출석 상태 기본값 · 정규화 (D.game.funLoop.attendance 하위 키만) */
function defaultAttendance() {
  return { v: 1, streak: 0, lastClaimDate: '', totalClaims: 0, cycles: 0, bestStreak: 0 };
}
function _isDateStr(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && dayNumber(v) > 0; }
function _intIn(v, lo, hi, d) {
  var n = Math.floor(_num(v, d));
  if (!isFinite(n)) n = d;
  if (n < lo) n = lo;
  if (hi != null && n > hi) n = hi;
  return n;
}
/* 날짜 전환 동기화 — 하루 건너뛰면 연속 리셋 · 7일 완주 후 다음 날 새 사이클 · 시계 역행은 무변화(수령 차단) */
function syncAttendance(s, today) {
  var a = s.attendance, changed = false;
  if (!a || typeof a !== 'object' || Array.isArray(a)) { a = s.attendance = defaultAttendance(); changed = true; }
  if (typeof a.v !== 'number') { a.v = 1; changed = true; }
  if (!_isDateStr(a.lastClaimDate)) {
    if (a.lastClaimDate !== '') { a.lastClaimDate = ''; changed = true; }
    if (a.streak !== 0) { a.streak = 0; changed = true; }
  }
  var st = _intIn(a.streak, 0, ATTENDANCE_CYCLE, 0);
  if (st !== a.streak) { a.streak = st; changed = true; }
  var tc = _intIn(a.totalClaims, 0, null, 0);
  if (tc !== a.totalClaims) { a.totalClaims = tc; changed = true; }
  var cy = _intIn(a.cycles, 0, null, 0);
  if (cy !== a.cycles) { a.cycles = cy; changed = true; }
  var bs = _intIn(a.bestStreak, 0, ATTENDANCE_CYCLE, 0);
  if (bs !== a.bestStreak) { a.bestStreak = bs; changed = true; }
  if (a.lastClaimDate) {
    var diff = dayNumber(today) - dayNumber(a.lastClaimDate);
    if (diff >= 2 && a.streak !== 0) { a.streak = 0; changed = true; }
    else if (diff === 1 && a.streak >= ATTENDANCE_CYCLE) { a.streak = 0; changed = true; }
  }
  if (a.streak > a.bestStreak) { a.bestStreak = a.streak; changed = true; }
  return changed;
}

/* 날짜 → 오늘의 3미션 정의 (결정론적 자동 회전 · 풀 3×2×3 = 18조합, 36일 주기) */
function missionsFor(dateStrIn) {
  var n = dayNumber(dateStrIn);
  if (n < 0) n = 0;
  var play = MISSION_POOL.play[n % MISSION_POOL.play.length];
  var cafe = MISSION_POOL.cafe[Math.floor(n / 2) % MISSION_POOL.cafe.length];
  var social = MISSION_POOL.social[Math.floor(n / 3) % MISSION_POOL.social.length];
  var slots = [['play', play], ['cafe', cafe], ['social', social]];
  var out = [];
  for (var i = 0; i < slots.length; i++) {
    var kind = slots[i][0], def = slots[i][1];
    out.push({
      slot: i, kind: kind, id: def.id, title: def.title, short: def.short, icon: def.icon,
      events: def.events.slice(), goal: def.goal,
      reward: { coins: def.reward.coins, snacks: def.reward.snacks },
      rewardLabel: rewardLabel(def.reward)
    });
  }
  return out;
}

/* D.game.funLoop 보장 · date 가 오늘과 다르면 자동 리셋 */
function ensureState(now) {
  var g = _game(); if (!g) return null;
  var today = dateStr(now == null ? _now() : now);
  var s = g.funLoop;
  if (!s || typeof s !== 'object' || Array.isArray(s)) { s = g.funLoop = defaultFunLoop(); }
  if (typeof s.v !== 'number') s.v = 1;
  if (typeof s.date !== 'string') s.date = '';
  if (!isFinite(Number(s.bestCombo))) s.bestCombo = 0;
  if (!isFinite(Number(s.claimedTotal))) s.claimedTotal = 0;
  if (!isFinite(Number(s.coinsTotal))) s.coinsTotal = 0;
  if (!isFinite(Number(s.boxes))) s.boxes = 0;
  s.bestCombo = Math.max(0, Math.floor(Number(s.bestCombo) || 0));
  s.claimedTotal = Math.max(0, Math.floor(Number(s.claimedTotal) || 0));
  s.coinsTotal = Math.max(0, Math.floor(Number(s.coinsTotal) || 0));
  s.boxes = Math.max(0, Math.floor(Number(s.boxes) || 0));
  var attChanged = syncAttendance(s, today);
  var defs = missionsFor(today);
  if (s.date !== today) {
    s.date = today;
    s.missions = defs.map(function (d) { return { id: d.id, progress: 0, claimed: false }; });
    try { stats.resets++; } catch (e) {}
    _save();
    uiChanged = true;
    return { reset: true, s: s, today: today, attChanged: attChanged };
  }
  var old = Array.isArray(s.missions) ? s.missions : [];
  var byId = {};
  for (var i = 0; i < old.length; i++) { if (old[i] && typeof old[i] === 'object' && old[i].id) byId[old[i].id] = old[i]; }
  var changed = (old.length !== defs.length);
  var next = [];
  for (var j = 0; j < defs.length; j++) {
    var d = defs[j], m = byId[d.id];
    var p = m ? _clamp(Math.floor(_num(m.progress, 0)), 0, d.goal) : 0;
    var c = m ? !!m.claimed : false;
    if (!m || m.id !== d.id) changed = true;
    next.push({ id: d.id, progress: p, claimed: c });
  }
  if (changed) { s.missions = next; uiChanged = true; }
  if (attChanged) { uiChanged = true; _save(); }
  return { reset: false, s: s, today: today, attChanged: attChanged };
}

function missionViews(now) {
  var es = ensureState(now); if (!es || !es.s) return [];
  var s = es.s, defs = missionsFor(s.date), out = [];
  for (var i = 0; i < defs.length; i++) {
    var def = defs[i], m = s.missions[i] || { id: def.id, progress: 0, claimed: false };
    var progress = _clamp(Math.floor(_num(m.progress, 0)), 0, def.goal);
    var claimed = !!m.claimed;
    out.push({
      id: def.id, slot: i, kind: def.kind, title: def.title, short: def.short, icon: def.icon,
      goal: def.goal, progress: progress, claimed: claimed, done: progress >= def.goal,
      reward: { coins: def.reward.coins, snacks: def.reward.snacks }, rewardLabel: def.rewardLabel
    });
  }
  return out;
}

function counts() {
  var v = missionViews();
  var claimed = 0, done = 0, claimable = 0;
  for (var i = 0; i < v.length; i++) { if (v[i].claimed) claimed++; if (v[i].done) done++; if (v[i].done && !v[i].claimed) claimable++; }
  return { total: v.length, claimed: claimed, done: done, claimable: claimable };
}

/* ================================================================ 3) 통계 · 소리 · 팝 상태 */
var stats = {
  booted: 0, comboGrants: 0, comboCoins: 0, missionClaims: 0, missionCoins: 0,
  missionSnacks: 0, boxesRolled: 0, boxesHit: 0, boxCoins: 0, boxSnacks: 0, boxTickets: 0,
  attendanceClaims: 0, attendanceCoins: 0, attendanceSnacks: 0, attendanceTreats: 0, attendanceEvoGold: 0,
  resets: 0, notifies: 0, popShows: 0, errors: 0
};
var comboRun = { count: 0, granted: {}, lastAt: -1e9, lastGrantAt: {} };
var pop = { on: false, text: '', kind: 'reward', until: 0, queue: [], shows: 0 };
var uiChanged = true;
var place = { top: LAYOUT.top, visible: true };

function playSfx(kind) {
  try {
    var SJ = root.SfxJuice || (D && D.SfxJuice);
    if (SJ && typeof SJ[kind] === 'function') { SJ[kind](); return true; }
  } catch (e) { stats.errors++; }
  try {
    var GA = root.GameAudio;
    if (GA) {
      if (kind === 'upgrade') { if (typeof GA.levelup === 'function') { GA.levelup(); return true; } }
      if (typeof GA.coin === 'function') { GA.coin(); return true; }
    }
  } catch (e) { stats.errors++; }
  return false;
}

/* ================================================================ 4) 콤보 마일스톤 */
function grantCoins(amount, src) {
  var g = _game(); if (!g) return 0;
  var cur = Number(g.coins); if (!isFinite(cur)) cur = 0;
  g.coins = cur + amount;
  g.funLoop = g.funLoop && typeof g.funLoop === 'object' ? g.funLoop : defaultFunLoop();
  g.funLoop.coinsTotal = (Number(g.funLoop.coinsTotal) || 0) + amount;
  _save();
  return amount;
}

function recordCombo(n, opts) {
  opts = opts || {};
  var now = opts.now != null ? _num(opts.now, _now()) : _now();
  var v = (typeof n === 'string' && n.trim() !== '') ? Number(n) : n;
  if (typeof v !== 'number' || !isFinite(v)) return { ok: false, reason: 'invalid', n: n, granted: [], coins: 0, milestone: null };
  v = Math.floor(v);
  if (v <= 0) {
    comboRun.count = 0; comboRun.granted = {}; comboRun.lastAt = now;
    return { ok: true, n: 0, reset: true, newRun: true, granted: [], coins: 0, milestone: null, label: null };
  }
  var newRun = false;
  if (v <= 1) newRun = true;
  else if (v < comboRun.count) newRun = true;
  else if (now - comboRun.lastAt > COMBO_RESET_MS) newRun = true;
  if (newRun) comboRun.granted = {};
  comboRun.count = v; comboRun.lastAt = now;

  var g = _game();
  if (g) {
    var es = ensureState(now);
    if (es && es.s && v > es.s.bestCombo) { es.s.bestCombo = v; }
  }

  var got = [], coins = 0, last = null, skippedDedupe = 0;
  for (var i = 0; i < COMBO_MILESTONES.length; i++) {
    var ms = COMBO_MILESTONES[i];
    if (v < ms.at) continue;
    if (comboRun.granted[ms.at]) continue;
    var prev = comboRun.lastGrantAt[ms.at];
    comboRun.granted[ms.at] = true;
    if (prev != null && (now - prev) < COMBO_DEDUPE_MS) { skippedDedupe++; continue; }
    comboRun.lastGrantAt[ms.at] = now;
    got.push(ms.at); coins += ms.coins; last = ms;
    stats.comboGrants++;
  }
  if (last) {
    var coinsApplied = grantCoins(coins, 'combo');
    stats.comboCoins += coinsApplied;
    playSfx('upgrade');
    showPop(last.label, 'combo', POP_MS);
    coins = coinsApplied;
  }
  if (v >= 10) { try { notify('combo10', 1, { combo: v }, { silent: true }); } catch (e) {} }
  if (last) { try { updateUI(); placeUI(); } catch (e) {} }
  return { ok: true, n: v, reset: false, newRun: newRun, granted: got, coins: coins, milestone: last, label: last ? last.label : null, skippedDedupe: skippedDedupe };
}

function extractCount(d) {
  if (typeof d === 'number') return d;
  if (typeof d === 'string' && d.trim() !== '') { var s = Number(d); return isFinite(s) ? s : null; }
  if (d && typeof d === 'object') {
    var keys = ['combo', 'count', 'n', 'chain', 'streak', 'value'];
    for (var i = 0; i < keys.length; i++) {
      if (d[keys[i]] != null && isFinite(Number(d[keys[i]]))) return Number(d[keys[i]]);
    }
  }
  return null;
}
function onComboEvent(ev) {
  try {
    var d = ev && ev.detail;
    var n = extractCount(d);
    if (n != null) recordCombo(n, { source: 'event' });
  } catch (e) { stats.errors++; }
}
function onEventNotify(type) {
  return function (ev) {
    try {
      var d = ev && ev.detail;
      var n = extractCount(d);
      notify(type, (n != null && n > 0) ? n : 1, null, { silent: true });
    } catch (e) { stats.errors++; }
  };
}

/* ================================================================ 5) 미션 진행 · 수령 */
function normalizeType(type) {
  var t = String(type == null ? '' : type).trim();
  var lk = t.toLowerCase();
  if (NOTIFY_ALIAS[lk]) return NOTIFY_ALIAS[lk];
  if (NOTIFY_ALIAS[t]) return NOTIFY_ALIAS[t];
  var pool = ['minigameClear', 'wildKill', 'combo10', 'furnish', 'cafeServe', 'heart', 'petCare', 'bossKill', 'vipServe', 'visit'];
  for (var i = 0; i < pool.length; i++) if (pool[i].toLowerCase() === lk) return pool[i];
  return t;
}
function notify(type, amount, meta, opts) {
  opts = opts || {};
  try {
    stats.notifies++;
    var key = normalizeType(type);
    var amt = (amount == null) ? 1 : Math.floor(_num(amount, 1));
    if (amt <= 0) amt = 1;
    var es = ensureState();
    if (!es || !es.s) return { ok: false, reason: 'nostate', type: key, changed: [] };
    var s = es.s, defs = missionsFor(s.date), changed = [], newlyDone = false;
    for (var i = 0; i < defs.length; i++) {
      var def = defs[i], m = s.missions[i];
      if (!m || m.id !== def.id) continue;
      if (m.claimed) continue;
      if (def.events.indexOf(key) < 0) continue;
      if (m.progress >= def.goal) continue;
      var before = m.progress;
      m.progress = Math.min(def.goal, m.progress + amt);
      if (m.progress !== before) {
        var isDone = m.progress >= def.goal;
        changed.push({ id: def.id, from: before, to: m.progress, goal: def.goal, done: isDone });
        if (isDone) newlyDone = true;
      }
    }
    if (changed.length) {
      _save();
      uiChanged = true;
      if (newlyDone && !opts.silent) showPop('미션 완료! 받기!', 'mission', POP_MS);
      if (!opts.silent) { try { updateUI(); placeUI(); } catch (e) {} }
    }
    return { ok: true, type: key, changed: changed, newlyDone: newlyDone };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error', type: normalizeType(type), changed: [] }; }
}

function claimMission(idOrIndex) {
  try {
    var es = ensureState(); if (!es || !es.s) return { ok: false, reason: 'nostate' };
    var g = _game(), s = es.s, defs = missionsFor(s.date);
    var idx = -1;
    if (typeof idOrIndex === 'number') { idx = Math.floor(idOrIndex); }
    else { for (var i = 0; i < defs.length; i++) if (defs[i].id === idOrIndex) { idx = i; break; } }
    if (!(idx >= 0 && idx < defs.length)) return { ok: false, reason: 'no' };
    var def = defs[idx], m = s.missions[idx];
    if (!m || m.id !== def.id) return { ok: false, reason: 'mismatch' };
    if (m.claimed) return { ok: false, reason: 'claimed' };
    if (m.progress < def.goal) return { ok: false, reason: 'notDone', progress: m.progress, goal: def.goal };
    m.claimed = true;
    var reward = { coins: def.reward.coins || 0, snacks: def.reward.snacks || 0 };
    if (reward.coins) { var c = Number(g.coins); g.coins = (isFinite(c) ? c : 0) + reward.coins; }
    if (reward.snacks) { var sn = Number(g.snacks); g.snacks = (isFinite(sn) ? sn : 0) + reward.snacks; }
    s.claimedTotal = (Number(s.claimedTotal) || 0) + 1;
    s.coinsTotal = (Number(s.coinsTotal) || 0) + reward.coins;
    stats.missionClaims++;
    stats.missionCoins += reward.coins;
    stats.missionSnacks += reward.snacks;
    _save();
    _refreshHud();
    playSfx('upgrade');
    var label = '받기! 코인 +' + reward.coins + (reward.snacks ? ' · 간식 +' + reward.snacks : '');
    showPop(label, 'claim', POP_MS);
    uiChanged = true;
    try { updateUI(); placeUI(); } catch (e) {}
    return { ok: true, id: def.id, index: idx, reward: reward, label: label, claimed: counts().claimed, total: defs.length };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

function claimNext() {
  try {
    var v = missionViews();
    for (var i = 0; i < v.length; i++) if (v[i].done && !v[i].claimed) return claimMission(i);
    return { ok: false, reason: 'none' };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

/* ================================================================ 5b) v158 병렬 2 — 7일 연속 출석 체크 보드 */
function ensureAttendance(now) {
  try {
    var es = ensureState(now);
    if (!es || !es.s) return null;
    return es.s.attendance || null;
  } catch (e) { stats.errors++; return null; }
}

/* 출석 보드 뷰 — 1~7일차 각 셀 상태(done/today/locked) + 오늘 수령 가능 여부 */
function attendanceState(now) {
  try {
    var es = ensureState(now); if (!es || !es.s) return null;
    var a = es.s.attendance, today = es.today;
    var tn = dayNumber(today), ln = a.lastClaimDate ? dayNumber(a.lastClaimDate) : 0;
    var clockBlocked = !!(a.lastClaimDate && tn < ln);
    var claimedToday = (a.lastClaimDate === today);
    var canClaim = !clockBlocked && !claimedToday && a.streak < ATTENDANCE_CYCLE;
    var todayDay = canClaim ? a.streak + 1 : 0;
    var days = [];
    for (var i = 0; i < ATTENDANCE_DAYS.length; i++) {
      var d = ATTENDANCE_DAYS[i];
      var st = d.day <= a.streak ? 'done' : ((canClaim && d.day === todayDay) ? 'today' : 'locked');
      days.push({
        day: d.day, coins: d.coins, snacks: d.snacks, treats: d.treats, evoGold: d.evoGold,
        icon: d.icon, main: d.main, sub: d.sub, grand: !!d.grand, label: d.label, state: st
      });
    }
    return {
      date: today, streak: a.streak, bestStreak: a.bestStreak, totalClaims: a.totalClaims, cycles: a.cycles,
      lastClaimDate: a.lastClaimDate, claimedToday: claimedToday, clockBlocked: clockBlocked,
      canClaim: canClaim, claimable: canClaim, todayDay: todayDay, days: days
    };
  } catch (e) { stats.errors++; return null; }
}

function claimAttendance(now) {
  try {
    var es = ensureState(now == null ? _now() : now);
    if (!es || !es.s) return { ok: false, reason: 'nostate' };
    var g = _game(); if (!g) return { ok: false, reason: 'nostate' };
    var s = es.s, a = s.attendance, today = es.today;
    /* 중복 수령 완벽 차단 — 오늘 이미 받았으면 거절 */
    if (a.lastClaimDate === today) {
      return { ok: false, reason: 'already', day: a.streak, streak: a.streak, claimedToday: true, reward: null, coins: 0, label: null };
    }
    /* 시계 역행 방어 — 마지막 수령일보다 과거 날짜면 거절 */
    if (a.lastClaimDate && dayNumber(today) < dayNumber(a.lastClaimDate)) {
      return { ok: false, reason: 'clock', day: 0, streak: a.streak, claimedToday: false, reward: null, coins: 0, label: null };
    }
    if (a.streak >= ATTENDANCE_CYCLE) {
      return { ok: false, reason: 'cycleDone', day: a.streak, streak: a.streak, claimedToday: false, reward: null, coins: 0, label: null };
    }
    var day = a.streak + 1;
    var def = ATTENDANCE_DAYS[day - 1];
    var reward = { coins: def.coins || 0, snacks: def.snacks || 0, treats: def.treats || 0, evoGold: def.evoGold || 0 };
    if (reward.coins) { var c = Number(g.coins); g.coins = (isFinite(c) ? c : 0) + reward.coins; }
    if (reward.snacks) { var sn = Number(g.snacks); g.snacks = (isFinite(sn) ? sn : 0) + reward.snacks; }
    if (reward.treats) { var tr = Number(g.treats); g.treats = (isFinite(tr) ? tr : 0) + reward.treats; }
    if (reward.evoGold) { var eg = Number(g.evoGold); g.evoGold = (isFinite(eg) ? eg : 0) + reward.evoGold; }
    a.streak = day;
    a.lastClaimDate = today;
    a.totalClaims = (Number(a.totalClaims) || 0) + 1;
    if (a.streak > a.bestStreak) a.bestStreak = a.streak;
    if (day >= ATTENDANCE_CYCLE) a.cycles = (Number(a.cycles) || 0) + 1;
    stats.attendanceClaims++;
    stats.attendanceCoins += reward.coins;
    stats.attendanceSnacks += reward.snacks;
    stats.attendanceTreats += reward.treats;
    stats.attendanceEvoGold += reward.evoGold;
    _save();
    _refreshHud();
    playSfx('uiClick');
    playSfx('upgrade');
    var label = def.pop || ('출석 ' + day + '일차!');
    showPop(label, def.grand ? 'box' : 'claim', def.grand ? POP_MS + 500 : POP_MS);
    uiChanged = true;
    try { updateUI(); placeUI(); } catch (e) {}
    return {
      ok: true, day: day, grand: !!def.grand, reward: reward, rewardLabel: def.label, label: label,
      streak: a.streak, totalClaims: a.totalClaims, cycles: a.cycles, claimedToday: true,
      nextDay: day >= ATTENDANCE_CYCLE ? 1 : day + 1
    };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

/* ================================================================ 6) 깜짝 보물상자 */
function normalizeSource(src) {
  var lk = String(src == null ? '' : src).trim().toLowerCase();
  if (SURPRISE_CHANCE[lk] != null) return lk;
  if (SURPRISE_ALIAS[lk]) return SURPRISE_ALIAS[lk];
  return 'default';
}
function rollSurpriseBox(source, opts) {
  opts = opts || {};
  try {
    var key = normalizeSource(source);
    var chance = SURPRISE_CHANCE[key];
    var rng = (typeof opts.rng === 'function') ? opts.rng : Math.random;
    var roll = _num(rng(), 1); roll = _clamp(roll, 0, 1);
    stats.boxesRolled++;
    if (!(roll < chance)) return { hit: false, source: key, chance: chance, roll: roll, reward: null, label: null, applied: false };
    var kindRoll = _num(rng(), 0.999); kindRoll = _clamp(kindRoll, 0, 0.999999);
    var kind, amount, label;
    if (kindRoll < REWARD.coinCut) {
      kind = 'coin';
      var r3 = _clamp(_num(rng(), 0), 0, 0.999999);
      amount = REWARD.coinMin + Math.floor(r3 * (REWARD.coinMax - REWARD.coinMin + 1));
      label = '코인 +' + amount;
    } else if (kindRoll < REWARD.snackCut) {
      kind = 'snack';
      var r4 = _clamp(_num(rng(), 0), 0, 0.999999);
      amount = REWARD.snackMin + Math.floor(r4 * (REWARD.snackMax - REWARD.snackMin + 1));
      label = '간식 +' + amount;
    } else {
      kind = 'ticket'; amount = REWARD.ticketMin; label = '티켓 +' + amount;
    }
    var g = _game(), applied = false;
    if (g) {
      if (kind === 'coin') { var c = Number(g.coins); g.coins = (isFinite(c) ? c : 0) + amount; stats.boxCoins += amount; }
      else if (kind === 'snack') { var sn = Number(g.snacks); g.snacks = (isFinite(sn) ? sn : 0) + amount; stats.boxSnacks += amount; }
      else { if (!g.arcade || typeof g.arcade !== 'object') g.arcade = {}; var tk = Number(g.arcade.tickets); g.arcade.tickets = (isFinite(tk) ? tk : 0) + amount; stats.boxTickets += amount; }
      var es = ensureState();
      if (es && es.s) es.s.boxes = (Number(es.s.boxes) || 0) + 1;
      _save();
      _refreshHud();
      applied = true;
    }
    stats.boxesHit++;
    playSfx('upgrade');
    var full = '깜짝 보물상자! ' + label;
    showPop(full, 'box', POP_MS + 500);
    uiChanged = true;
    try { updateUI(); placeUI(); } catch (e) {}
    return { hit: true, source: key, chance: chance, roll: roll, reward: { kind: kind, amount: amount, label: label }, label: full, applied: applied };
  } catch (e) { stats.errors++; return { hit: false, source: 'default', chance: 0, roll: 1, reward: null, label: null, applied: false, error: true }; }
}

/* ================================================================ 7) 야생 몹 처치 폴링 (W.wildState().kills 증가분) */
var _lastWildKills = null;
function pollWild() {
  try {
    var W = D && D.W;
    if (!W || typeof W.wildState !== 'function') return { polled: false, delta: 0 };
    var st = W.wildState();
    if (!st || typeof st !== 'object') return { polled: false, delta: 0 };
    var kills = Math.max(0, Math.floor(_num(st.kills, 0)));
    if (_lastWildKills == null) { _lastWildKills = kills; return { polled: true, kills: kills, delta: 0, baseline: true }; }
    var delta = kills - _lastWildKills; _lastWildKills = kills;
    if (delta > 0) notify('wildKill', delta, { kills: kills });
    return { polled: true, kills: kills, delta: delta > 0 ? delta : 0 };
  } catch (e) { stats.errors++; return { polled: false, delta: 0, error: true }; }
}

/* ================================================================ 8) 순수 기하 — 0px² 검산용 (CSS 상수와 1:1) */
function isLandscapeWh(vw, vh) { return _num(vw, 390) > _num(vh, 844); }
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return (w > 0 && h > 0) ? +(w * h).toFixed(2) : 0;
}
/* 미니 칩 사각형 — 세로: 우측 12 / top 216, 가로: 좌측 8 / top 76 */
function chipRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var land = opt.land != null ? !!opt.land : isLandscapeWh(vw, vh);
  var top = opt.top != null ? _num(opt.top, 0) : (land ? LAYOUT.landTop : LAYOUT.top);
  if (land) return { x: LAYOUT.left, y: top, w: LAYOUT.chipW, h: LAYOUT.chipH, r: LAYOUT.left + LAYOUT.chipW, b: top + LAYOUT.chipH, anchor: 'left' };
  return { x: vw - LAYOUT.right - LAYOUT.chipW, y: top, w: LAYOUT.chipW, h: LAYOUT.chipH, r: vw - LAYOUT.right, b: top + LAYOUT.chipH, anchor: 'right' };
}
/* 리워드 팝 사각형 — 상단 중앙, 최대폭 calc(100vw - 2*(12+84+8)) = 100vw - 208 */
function popRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var land = opt.land != null ? !!opt.land : isLandscapeWh(vw, vh);
  var top = opt.top != null ? _num(opt.top, 0) : (land ? LAYOUT.landTop : LAYOUT.top);
  var maxW = Math.max(0, vw - 2 * (LAYOUT.right + LAYOUT.chipW + LAYOUT.gap));
  var w = Math.min(opt.w != null ? _num(opt.w, maxW) : 170, maxW);
  var x = Math.round((vw - w) / 2);
  return { x: x, y: top, w: w, h: LAYOUT.popH, r: x + w, b: top + LAYOUT.popH };
}
/* 미션 카드 — 상단 중앙, width min(300, 100vw-24) */
function cardRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var w = Math.min(LAYOUT.cardW, vw - 24);
  var x = Math.round((vw - w) / 2);
  var top = opt.top != null ? _num(opt.top, LAYOUT.top) : (isLandscapeWh(vw, vh) ? LAYOUT.landTop : LAYOUT.top);
  var maxTop = vh - 12 - LAYOUT.cardH;
  if (maxTop > 0 && top > maxTop) top = maxTop;
  return { x: x, y: top, w: w, h: LAYOUT.cardH, r: x + w, b: top + LAYOUT.cardH };
}
/* 실제 배치 top 계산 — 상단 HUD/토스트/배너 아래 +8, maxTop(액션 버튼/던전 배지)을 넘으면 visible=false */
function resolveTop(o) {
  o = o || {};
  var minTop = (o.minTop != null && isFinite(o.minTop)) ? _num(o.minTop, LAYOUT.top) : LAYOUT.top;
  var top = Math.max(minTop, _num(o.base, 0));
  if (o.hudBottom != null && isFinite(o.hudBottom) && o.hudBottom > 0) top = Math.max(top, Math.round(o.hudBottom) + LAYOUT.gap);
  if (o.toastBottom != null && isFinite(o.toastBottom) && o.toastBottom > 0) top = Math.max(top, Math.round(o.toastBottom) + LAYOUT.gap);
  if (o.bannerBottom != null && isFinite(o.bannerBottom) && o.bannerBottom > 0) top = Math.max(top, Math.round(o.bannerBottom) + LAYOUT.gap);
  if (o.extraBottom != null && isFinite(o.extraBottom) && o.extraBottom > 0) top = Math.max(top, Math.round(o.extraBottom) + LAYOUT.gap);
  var h = _num(o.h, LAYOUT.chipH);
  var maxTop = (o.maxTop != null && isFinite(o.maxTop)) ? _num(o.maxTop, 1e9) : 1e9;
  return { top: top, h: h, bottom: top + h, maxTop: maxTop, visible: (top + h) <= maxTop };
}

/* ================================================================ 9) 런타임 훅 (기존 파일 무접촉 — 함수 감싸기) */
function hasMarker(fn) {
  var n = 0;
  while (typeof fn === 'function' && n++ < 30) {
    if (fn.__v152fl) return true;
    fn = fn.__v152flOrig;
  }
  return false;
}
function hookOnce(obj, key, factory) {
  try {
    if (!obj || typeof obj[key] !== 'function') return false;
    var cur = obj[key];
    if (hasMarker(cur)) return true;
    var wrapped = factory(cur);
    wrapped.__v152fl = true;
    wrapped.__v152flOrig = cur;
    obj[key] = wrapped;
    return true;
  } catch (e) { stats.errors++; return false; }
}
function hookDataApi() {
  try {
    var W = D.W || (D.W = {});
    hookOnce(D, 'load', function (orig) {
      return function () {
        var ok = orig.apply(this, arguments);
        try {
          _loaded = true;
          if (D.game && typeof D.game === 'object' && (!D.game.funLoop || typeof D.game.funLoop !== 'object')) D.game.funLoop = defaultFunLoop();
        } catch (e) {}
        return ok;
      };
    });
    hookOnce(D, 'defaultGame', function (orig) {
      return function () {
        var g = orig.apply(this, arguments);
        try { if (g && typeof g === 'object' && (!g.funLoop || typeof g.funLoop !== 'object')) g.funLoop = defaultFunLoop(); } catch (e) {}
        return g;
      };
    });
    hookOnce(D, 'arcadeResult', function (orig) {
      return function (gameId, res) {
        var out = orig.apply(this, arguments);
        try {
          if (res && res.win) {
            notify('minigameClear', 1, { gameId: gameId });
            rollSurpriseBox('minigame');
          }
        } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'dungeonBossReward', function (orig) {
      return function (floor) {
        var out = orig.apply(this, arguments);
        try { notify('bossKill', 1, { floor: floor }); rollSurpriseBox('boss'); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'placeFurniture', function (orig) {
      return function (id) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok && out.action === 'place') notify('furnish', 1, { id: id }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'vipServe', function (orig) {
      return function (dishId) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok && out.done) notify('vipServe', 1, { dishId: dishId }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'cafeServeVisitor', function (orig) {
      return function (idx, opt) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok) notify('cafeServe', 1, { idx: idx }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'cafeInteract', function (orig) {
      return function (uid, act) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok) notify(act === 'pet' ? 'heart' : 'petCare', 1, { act: act }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 10) CSS 주입 · DOM UI */
function installCss(doc) {
  try {
    doc = doc || _doc();
    if (!doc || !doc.head) return null;
    var ex = doc.getElementById(STYLE_ID) || (doc.querySelector ? doc.querySelector('link[data-v152-fl]') : null);
    if (ex) return ex;
    var link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.id = STYLE_ID;
    link.href = CSS_HREF;
    link.setAttribute('data-v152-fl', '1');
    doc.head.appendChild(link);
    return link;
  } catch (e) { stats.errors++; return null; }
}

var chipEl = null, popEl = null, popTxEl = null, popIcoEl = null, cardEl = null, cardBodyEl = null;
var cardOpen = false, domBound = false;
var cardTab = 'missions';   /* v158 병렬 2 — 'missions' | 'attendance' 2탭 */
var _lastCardKey = '';
var FL_OPEN_BODY_CLASS = 'v152-fl-open';   /* v159 병렬 1 — 카드 열림 중 body 클래스: 월드/미션 칩·말풍선 레이어 숨김(CSS) */

function setCardOpenClass(on) {
  try {
    var doc = _doc(); if (!doc || !doc.body || !doc.body.classList) return false;
    doc.body.classList.toggle(FL_OPEN_BODY_CLASS, !!on);
    return true;
  } catch (e) { stats.errors++; return false; }
}

var POP_ICON = { combo: 'flame_hot', claim: 'check_ok', box: 'chest_treasure', mission: 'sparkle_pop', reward: 'star_gold' };

function iconImg(id) {
  return '<img class="v152-fl-ico-img" src="' + _chibi(id) + '" alt="" draggable="false">';
}

function ensureDom() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    var host = doc.getElementById('hud') || doc.body;
    if (!chipEl || !chipEl.parentNode) {
      chipEl = doc.getElementById('flMini');
      if (!chipEl) {
        chipEl = doc.createElement('button');
        chipEl.type = 'button';
        chipEl.id = 'flMini';
        chipEl.className = 'v152-fl-chip v152-fl-mini';
        chipEl.setAttribute('aria-label', '오늘의 미션');
      }
      if (chipEl.parentNode !== host) host.appendChild(chipEl);
    }
    if (!popEl || !popEl.parentNode) {
      popEl = doc.getElementById('flPop');
      if (!popEl) {
        popEl = doc.createElement('div');
        popEl.id = 'flPop';
        popEl.className = 'v152-fl-pop';
        popEl.setAttribute('role', 'status');
        popEl.setAttribute('aria-live', 'polite');
        popEl.setAttribute('aria-hidden', 'true');
        popEl.innerHTML = '<img class="v152-fl-ico-img v152-fl-popico" src="' + _chibi('star_gold') + '" alt="" draggable="false"><b class="v152-fl-poptx"></b>';
      }
      if (popEl.parentNode !== host) host.appendChild(popEl);
    }
    if (!cardEl || !cardEl.parentNode) {
      cardEl = doc.getElementById('flCard');
      if (!cardEl) {
        cardEl = doc.createElement('div');
        cardEl.id = 'flCard';
        cardEl.className = 'v152-fl-card';
        cardEl.setAttribute('role', 'dialog');
        cardEl.setAttribute('aria-label', '오늘의 미션');
        cardEl.setAttribute('aria-hidden', 'true');
      }
      if (cardEl.parentNode !== host) host.appendChild(cardEl);
    }
    popTxEl = popEl ? popEl.querySelector('.v152-fl-poptx') : null;
    popIcoEl = popEl ? popEl.querySelector('.v152-fl-popico') : null;
    cardBodyEl = cardEl;
    bindDomEvents();
    return true;
  } catch (e) { stats.errors++; return false; }
}

function bindDomEvents() {
  try {
    var doc = _doc(); if (!doc || domBound) return;
    if (chipEl) {
      chipEl.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        if (counts().claimable > 0) claimNext(); else toggleCard();
      });
    }
    if (cardEl) {
      cardEl.addEventListener('click', function (ev) {
        try {
          var t = ev.target;
          if (!t || !t.closest) return;
          var tb = t.closest('[data-fl-tab]');
          if (tb) { ev.preventDefault(); ev.stopPropagation(); setTab(tb.getAttribute('data-fl-tab')); return; }
          if (t.closest('[data-fl-att]')) { ev.preventDefault(); ev.stopPropagation(); claimAttendance(); return; }
          var cb = t.closest('[data-fl-claim]');
          if (cb) { ev.preventDefault(); ev.stopPropagation(); claimMission(cb.getAttribute('data-fl-claim')); return; }
          if (t.closest('#flClose')) { ev.preventDefault(); ev.stopPropagation(); closeCard(); }
        } catch (e) { stats.errors++; }
      });
    }
    doc.addEventListener('pointerdown', function (ev) {
      try {
        if (!cardOpen) return;
        var t = ev.target;
        if (t && t.closest && (t.closest('#flCard') || t.closest('#flMini'))) return;
        closeCard();
      } catch (e) {}
    }, true);
    doc.addEventListener('keydown', function (ev) {
      try { if (cardOpen && ev && (ev.key === 'Escape' || ev.key === 'Esc')) closeCard(); } catch (e) {}
    });
    domBound = true;
  } catch (e) { stats.errors++; }
}

function canShowUI() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    var cl = doc.body.classList;
    if (!cl || !cl.contains('mode-field')) return false;
    if (cl.contains('hud-edit')) return false;
    if (doc.querySelector && doc.querySelector('.v9-modal.open, .v9-modal[aria-hidden="false"], #arcadePlay.show, #arcadeResult.show, #hudMenu.open')) return false;
    var hud = doc.getElementById('hud');
    if (hud && hud.classList && hud.classList.contains('hidden')) return false;
    return true;
  } catch (e) { return false; }
}

function renderPop() {
  try {
    if (!popEl) return;
    if (popTxEl) popTxEl.textContent = pop.text;
    if (popIcoEl) popIcoEl.src = _chibi(POP_ICON[pop.kind] || POP_ICON.reward);
    if (pop.on) { popEl.classList.add('on'); popEl.setAttribute('aria-hidden', 'false'); }
    else { popEl.classList.remove('on'); popEl.setAttribute('aria-hidden', 'true'); }
  } catch (e) {}
}

function showPop(text, kind, duration) {
  try {
    var dur = (duration != null && duration > 0) ? duration : POP_MS;
    pop.text = String(text == null ? '' : text);
    pop.kind = kind || 'reward';
    pop.until = _now() + dur;
    pop.shows++; stats.popShows++;
    pop.on = true;
    if (popEl && canShowUI()) { try { placeUI(); } catch (e) {} renderPop(); }
    else if (popEl) {
      /* 모달/결과창 등으로 지금 못 보여주면 큐에 넣고 필드 복귀 시 표시 */
      pop.queue.push({ text: pop.text, kind: pop.kind, duration: dur });
      if (pop.queue.length > 4) pop.queue.shift();
      pop.on = false;
    } else if (!popEl) { /* DOM 없는 순수 샌드박스 — 상태만 기록 */ }
    return { text: pop.text, kind: pop.kind, until: pop.until };
  } catch (e) { stats.errors++; return { text: '', kind: '', until: 0 }; }
}
function hidePop() {
  pop.on = false;
  try { if (popEl) { popEl.classList.remove('on'); popEl.setAttribute('aria-hidden', 'true'); } } catch (e) {}
}

function chipTextNow() {
  var c = counts();
  if (c.claimable > 0) return '받기!';
  return '미션 ' + c.claimed + '/' + c.total;
}

function tabsHTML(av) {
  var dot = (av && av.canClaim) ? '<i class="v152-fl-tabdot" aria-hidden="true"></i>' : '';
  var onM = cardTab === 'missions', onA = cardTab === 'attendance';
  return '<div class="v152-fl-head">' +
      '<div class="v152-fl-tabs" role="tablist" aria-label="펀 루프">' +
        '<button type="button" class="v152-fl-tab' + (onM ? ' on' : '') + '" data-fl-tab="missions" role="tab" aria-selected="' + (onM ? 'true' : 'false') + '">오늘의 미션</button>' +
        '<button type="button" class="v152-fl-tab' + (onA ? ' on' : '') + '" data-fl-tab="attendance" role="tab" aria-selected="' + (onA ? 'true' : 'false') + '">출석 7일' + dot + '</button>' +
      '</div>' +
      /* v162(#68762·#68772): 닫기 ✕ 폰트 기호 금지 — 이 모듈의 규칙(인라인 SVG 0 · 치비 PNG만)에 맞춰 치비 close_x PNG */
      '<button type="button" class="v152-fl-x" id="flClose" aria-label="미션 카드 닫기">' + iconImg('close_x') + '</button>' +
    '</div>';
}

function cardHTML(views, av) {
  var rows = '';
  for (var i = 0; i < views.length; i++) {
    var v = views[i];
    var pct = Math.round(_clamp(v.progress / v.goal, 0, 1) * 100);
    var cls = v.claimed ? ' done' : (v.done ? ' ready' : '');
    var state;
    if (v.claimed) state = '<span class="v152-fl-state done">완료</span>';
    else if (v.done) state = '<button type="button" class="v152-fl-claimbtn" data-fl-claim="' + _esc(v.id) + '">받기!</button>';
    else state = '<span class="v152-fl-state">' + v.progress + '/' + v.goal + '</span>';
    rows +=
      '<div class="v152-fl-row' + cls + '" data-fl-id="' + _esc(v.id) + '">' +
        '<span class="v152-fl-ico" aria-hidden="true">' + iconImg(v.icon) + '</span>' +
        '<div class="v152-fl-mid">' +
          '<b class="v152-fl-title">' + _esc(v.title) + '</b>' +
          '<span class="v152-fl-sub">' + (v.claimed ? '보상 지급 완료' : _esc(v.rewardLabel)) + '</span>' +
          '<i class="v152-fl-bar" aria-hidden="true"><em style="width:' + pct + '%"></em></i>' +
        '</div>' +
        state +
      '</div>';
  }
  return tabsHTML(av) +
      '<div class="v152-fl-rows">' + rows + '</div>' +
      '<div class="v152-fl-foot">완료하면 <b>받기!</b> 로 코인 · 간식 보상</div>';
}

/* v158 병렬 2 — 7일 연속 출석 보드 (4+3 그리드 · 오늘 셀/버튼 수령 · 7일차 특별 보상) */
function attendanceHTML(av) {
  if (!av) av = attendanceState();
  if (!av) return '';
  var cells = '';
  for (var i = 0; i < av.days.length; i++) {
    var d = av.days[i];
    var cls = 'v152-fl-att-cell ' + (d.state === 'done' ? 'done' : (d.state === 'today' ? 'ready' : 'locked')) + (d.grand ? ' grand' : '');
    var inner =
      '<span class="v152-fl-att-day">' + d.day + '일차</span>' +
      '<span class="v152-fl-att-ico" aria-hidden="true">' + iconImg(d.icon) + '</span>' +
      '<b class="v152-fl-att-main">' + _esc(d.main) + '</b>' +
      '<span class="v152-fl-att-sub">' + _esc(d.sub) + '</span>';
    if (d.state === 'done') inner += '<span class="v152-fl-att-stamp" aria-hidden="true">' + iconImg('check_ok') + '</span>';
    var aria = _esc('출석 ' + d.day + '일차 — ' + d.label + (d.state === 'done' ? ' (수령 완료)' : (d.state === 'today' ? ' (오늘 받기)' : '')));
    if (d.state === 'today') cells += '<button type="button" class="' + cls + '" data-att-day="' + d.day + '" data-fl-att="claim" aria-label="' + aria + '">' + inner + '</button>';
    else cells += '<div class="' + cls + '" data-att-day="' + d.day + '" aria-label="' + aria + '">' + inner + '</div>';
  }
  var statusText;
  if (av.clockBlocked) statusText = '날짜 확인 필요';
  else if (av.claimedToday) statusText = av.streak >= ATTENDANCE_CYCLE ? '7일 완주!' : '오늘 출석 완료';
  else if (av.canClaim) statusText = '오늘 ' + av.todayDay + '일차';
  else statusText = '출석 준비';
  var foot;
  if (av.canClaim) {
    var dd = ATTENDANCE_DAYS[av.todayDay - 1];
    foot = '<button type="button" class="v152-fl-att-btn" data-fl-att="claim">' +
      iconImg(dd.icon) + '<span>' + (dd.grand ? '7일차 특별 보상 받기!' : '오늘 ' + av.todayDay + '일차 보상 받기!') + '</span></button>';
  } else if (av.claimedToday) {
    foot = '<div class="v152-fl-att-done">' + iconImg('check_ok') + '<span>' + (av.streak >= ATTENDANCE_CYCLE ? '7일 완주! 내일 1일차 새 사이클' : '내일 ' + (av.streak + 1) + '일차 보상 준비!') + '</span></div>';
  } else if (av.clockBlocked) {
    foot = '<div class="v152-fl-att-done">' + iconImg('timer_watch') + '<span>날짜가 바뀌면 다시 받을 수 있어요</span></div>';
  } else {
    foot = '<div class="v152-fl-att-done">' + iconImg('timer_watch') + '<span>오늘 보상 준비 중</span></div>';
  }
  return tabsHTML(av) +
    '<div class="v152-fl-att">' +
      '<div class="v152-fl-att-top">' +
        '<b class="v152-fl-att-streak">' + iconImg('timer_watch') + '<span>연속 <em>' + av.streak + '일</em> 출석</span></b>' +
        '<span class="v152-fl-att-status">' + _esc(statusText) + '</span>' +
      '</div>' +
      '<div class="v152-fl-att-grid">' + cells + '</div>' +
      '<div class="v152-fl-att-foot">' + foot + '</div>' +
    '</div>';
}

function updateUI() {
  try {
    if (!ensureDom()) return false;
    var v = missionViews();
    if (!v.length) return false;
    var c = counts();
    var claim = c.claimable > 0;
    var allDone = c.claimed >= c.total && c.total > 0;
    var txt = claim ? '받기!' : ('미션 ' + c.claimed + '/' + c.total);
    if (chipEl) {
      chipEl.classList.toggle('claim', claim);
      chipEl.classList.toggle('alldone', !claim && allDone);
      chipEl.setAttribute('aria-label', claim ? '오늘의 미션 보상 받기 — 받기!' : '오늘의 미션 — ' + txt);
      var icoId = claim ? 'chest_treasure' : (allDone ? 'check_ok' : 'target_aim');
      var key = txt + '|' + icoId + '|' + (claim ? 1 : 0);
      if (chipEl._v152flKey !== key) {
        chipEl._v152flKey = key;
        chipEl.innerHTML = iconImg(icoId) + '<b class="v152-fl-txt">' + _esc(txt) + '</b>';
      }
    }
    if (cardEl && cardOpen) {
      var av = attendanceState();
      var html = (cardTab === 'attendance') ? attendanceHTML(av) : cardHTML(v, av);
      if (_lastCardKey !== html) { _lastCardKey = html; cardEl.innerHTML = html; }
    }
    uiChanged = false;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function openCard(tab) {
  try {
    ensureState(); ensureDom();
    if (!cardEl) return false;
    if (tab === 'attendance' || tab === 'missions') cardTab = tab;
    cardOpen = true;
    _lastCardKey = '';
    setCardOpenClass(true);
    try { var W = root.W || D.W; if (W && typeof W.fairyHide === 'function') W.fairyHide(); } catch (e) {}
    updateUI();
    cardEl.classList.add('open');
    cardEl.setAttribute('aria-hidden', 'false');
    placeUI();
    playSfx('uiClick');
    return true;
  } catch (e) { stats.errors++; return false; }
}
function closeCard() {
  cardOpen = false;
  setCardOpenClass(false);
  try { if (cardEl) { cardEl.classList.remove('open'); cardEl.setAttribute('aria-hidden', 'true'); } } catch (e) {}
}
function toggleCard() { if (cardOpen) { closeCard(); return false; } return openCard(); }
/* 오늘의 미션 | 출석 7일 2탭 전환 */
function setTab(tab) {
  try {
    var nt = (tab === 'attendance') ? 'attendance' : 'missions';
    if (cardTab === nt) return cardTab;
    cardTab = nt; _lastCardKey = '';
    playSfx('uiClick');
    try { updateUI(); placeUI(); } catch (e) {}
    return cardTab;
  } catch (e) { stats.errors++; return cardTab; }
}

/* ---- 실측 배치: 상단 HUD·토스트·배너 아래 +8 · 액션 버튼/던전 배지 위로는 숨김 ---- */
function _rectOf(el) {
  try { if (!el || typeof el.getBoundingClientRect !== 'function') return null; var r = el.getBoundingClientRect(); if (!r || !(r.width > 1 || r.height > 1)) return null; return r; } catch (e) { return null; }
}
function placeUI() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return { top: LAYOUT.top, visible: true };
    var vw = _num(root.innerWidth, 390), vh = _num(root.innerHeight, 844);
    var land = vw > vh;
    var tl = _rectOf(doc.getElementById('hudTL'));
    var tr = _rectOf(doc.getElementById('hudTR'));
    var toastR = _rectOf(doc.getElementById('toastLayer'));
    var bn = doc.getElementById('fieldRaidBanner');
    var bnR = (bn && bn.classList && bn.classList.contains('on')) ? _rectOf(bn) : null;
    var fb = doc.getElementById('cplFtueBadge');
    var fbR = (fb && fb.classList && fb.classList.contains('on')) ? _rectOf(fb) : null;
    var ultR = _rectOf(doc.getElementById('btnUlt'));
    var acR = _rectOf(doc.getElementById('actionCluster'));
    var heroR = _rectOf(doc.getElementById('heroHud'));
    var dgbR = null;
    try { dgbR = doc.querySelector ? _rectOf(doc.querySelector('.v152-de-badge.show')) : null; } catch (e) {}
    var joyR = _rectOf(doc.getElementById('joyBase'));

    /* 1) 칩 */
    if (chipEl) chipEl.classList.toggle('v152-fl-left', land);
    var chipX1 = land ? LAYOUT.left : (vw - LAYOUT.right - LAYOUT.chipW);
    var chipX2 = chipX1 + LAYOUT.chipW;
    var hbChip = 0;
    if (tl) hbChip = Math.max(hbChip, tl.bottom);
    if (land) { if (heroR) hbChip = Math.max(hbChip, heroR.bottom); }   /* 가로: heroHud 는 #hudTL 밖 fixed 자식(46..68) — 따로 잰다 */
    if (!land && tr) hbChip = Math.max(hbChip, tr.bottom);
    var minTop = land ? LAYOUT.left : LAYOUT.top;
    var oChip = { base: minTop, minTop: minTop, h: LAYOUT.chipH };
    if (hbChip > 0) oChip.hudBottom = hbChip;
    if (toastR && toastR.right > chipX1 - LAYOUT.gap && toastR.left < chipX2 + LAYOUT.gap) oChip.toastBottom = toastR.bottom;
    if (bnR) oChip.bannerBottom = bnR.bottom;
    if (fbR) oChip.extraBottom = fbR.bottom;
    var maxTopChip = vh - 8;
    if (!land) {
      if (ultR) maxTopChip = Math.min(maxTopChip, ultR.top);
      if (acR) maxTopChip = Math.min(maxTopChip, acR.top);
      if (dgbR) maxTopChip = Math.min(maxTopChip, dgbR.top);
    } else {
      if (joyR && joyR.right > chipX1 - LAYOUT.gap && joyR.left < chipX2 + LAYOUT.gap) maxTopChip = Math.min(maxTopChip, joyR.top);
    }
    oChip.maxTop = maxTopChip - LAYOUT.gap;
    var resChip = resolveTop(oChip);
    if (land && resChip.top < LAYOUT.left) resChip.top = LAYOUT.left;

    /* 2) 팝 (상단 중앙) — 세로 제약은 화면 안까지만 */
    var hbPop = 0;
    if (tl) hbPop = Math.max(hbPop, tl.bottom);
    if (tr) hbPop = Math.max(hbPop, tr.bottom);
    if (land && heroR) hbPop = Math.max(hbPop, heroR.bottom);
    var oPop = { base: minTop, minTop: minTop, h: LAYOUT.popH, maxTop: vh - 4 };
    if (hbPop > 0) oPop.hudBottom = hbPop;
    if (toastR) oPop.toastBottom = toastR.bottom;
    if (bnR) oPop.bannerBottom = bnR.bottom;
    if (fbR) oPop.extraBottom = fbR.bottom;
    var resPop = resolveTop(oPop);

    try {
      /* v161 병렬 1 — CSS 기본값이 html body 에 선언돼 있어 documentElement(html) 에 넣은 값은 body 선언에 진다.
         실제 상속 기준인 doc.body 에 설정해야 세로/가로 실측 top(가로 76px 등)이 --v152-fl-top · --v152-fl-pop-top 에 반영된다. */
      var de = doc.body || doc.documentElement;
      if (de && de.style && typeof de.style.setProperty === 'function') {
        de.style.setProperty('--v152-fl-top', Math.round(resChip.visible ? resChip.top : Math.max(minTop, resChip.top)) + 'px');
        de.style.setProperty('--v152-fl-pop-top', Math.round(resPop.top) + 'px');
      }
    } catch (e) {}

    /* 3) 카드 — 화면 안에 들어오도록 top 보정 */
    var cardTopOut = null;
    if (cardEl) {
      var cTop = Math.max(minTop, resChip.top);
      var cardH = _num(cardEl.offsetHeight, 0);   /* 실제 렌더 높이(열림 중) — 없으면 기본값 */
      /* v160 병렬 1 — 짧은 세로(360×640 · 360×600 · 375×667 등 ≤ shortH):
         CSS 컴팩트 카드를 상단 HUD 실측 바로 아래로 당기고, 남은 하단 조작(공격·스킬1·회피·조이스틱) 위로 bottom 을 보정해 0px².
         (하단 보조 버튼 #btnUlt/#btnSkill2/#btnSkill3/#btnJump 는 카드 열림 중 CSS 가 숨김 → _rectOf 가 null) */
      if (!land && vh <= LAYOUT.shortH) {
        var hudB = 0;
        if (tl) hudB = Math.max(hudB, tl.bottom);
        if (tr) hudB = Math.max(hudB, tr.bottom);
        var cBase = Math.max(8, Math.min(minTop, hudB > 0 ? hudB + LAYOUT.gap : minTop));
        cTop = cBase;
        var bTop = vh;
        var ctrl = ['btnAttack', 'btnSkill', 'btnDodge', 'btnContext', 'joyBase'];
        for (var ci = 0; ci < ctrl.length; ci++) {
          var cR = _rectOf(doc.getElementById(ctrl[ci]));
          if (cR && cR.top < bTop) bTop = cR.top;
        }
        if (cardH > 0 && bTop < vh) {
          var maxB = bTop - LAYOUT.gap;
          if (cTop + cardH > maxB) cTop = Math.max(cBase, maxB - cardH);
        }
      }
      var lim = vh - 12 - (cardH > 0 ? cardH : LAYOUT.cardH);
      if (lim > minTop && cTop > lim) cTop = lim;
      try { cardEl.style.setProperty('--v152-fl-card-top', Math.round(cTop) + 'px'); } catch (e) {}
      cardTopOut = Math.round(cTop);
    }

    try { if (chipEl) chipEl.classList.toggle('v152-fl-off', !resChip.visible); } catch (e) {}
    try { if (popEl) popEl.classList.toggle('v152-fl-off', !resPop.visible); } catch (e) {}
    place.top = resChip.top; place.visible = resChip.visible; place.popTop = resPop.top; place.land = land;
    if (cardTopOut != null) place.cardTop = cardTopOut;
    return { top: resChip.top, visible: resChip.visible, popTop: resPop.top, land: land, cardTop: cardTopOut };
  } catch (e) { stats.errors++; return { top: LAYOUT.top, visible: true }; }
}

/* ================================================================ 11) 이벤트 · 틱 · 부팅 */
var evtBound = false, timerId = null, timerStarted = false;
function bindEvents() {
  try {
    if (evtBound || !root.addEventListener) return;
    root.addEventListener('cpl:combo', onComboEvent);
    root.addEventListener('cpl:visit', onEventNotify('visit'));
    root.addEventListener('cpl:heart', onEventNotify('heart'));
    evtBound = true;
  } catch (e) { stats.errors++; }
}

function tick(now) {
  try {
    now = now == null ? _now() : now;
    ensureState(now);
    pollWild();
    if (pop.on && now >= pop.until) { hidePop(); }
    if (!pop.on && pop.queue.length && canShowUI()) {
      var q = pop.queue.shift();
      pop.text = q.text; pop.kind = q.kind; pop.until = now + (q.duration > 0 ? q.duration : POP_MS); pop.on = true;
      renderPop();
    }
    if (cardOpen && !canShowUI()) closeCard();
    if (uiChanged || cardOpen || pop.on) updateUI();
    if (!pop.on && popEl) renderPop();
    placeUI();
    hookDataApi();
  } catch (e) { stats.errors++; }
  return true;
}

function stop() {
  try { if (timerId != null && root.clearInterval) root.clearInterval(timerId); } catch (e) {}
  timerId = null; timerStarted = false;
  return true;
}

function boot() {
  try {
    hookDataApi();
    installCss();
    ensureDom();
    bindEvents();
    ensureState();
    updateUI();
    placeUI();
    if (!timerStarted && root.setInterval) {
      timerStarted = true;
      try { timerId = root.setInterval(function () { tick(); }, TICK_MS); } catch (e) { timerStarted = false; }
    }
    stats.booted++;
  } catch (e) { stats.errors++; }
  return API;
}

/* ================================================================ 12) 공개 API */
function snapshot() {
  var es = ensureState();
  var views = missionViews();
  var c = counts();
  var s = es && es.s ? es.s : null;
  return {
    date: s ? s.date : '', missions: views,
    claimedCount: c.claimed, doneCount: c.done, claimableCount: c.claimable, total: c.total,
    bestCombo: s ? s.bestCombo : 0, claimedTotal: s ? s.claimedTotal : 0, coinsTotal: s ? s.coinsTotal : 0, boxes: s ? s.boxes : 0,
    combo: { count: comboRun.count, granted: Object.keys(comboRun.granted) },
    pop: { on: pop.on, text: pop.text, kind: pop.kind, until: pop.until, queued: pop.queue.length },
    place: { top: place.top, visible: place.visible, popTop: place.popTop, land: !!place.land },
    tab: cardTab,
    attendance: (function () {
      var a = attendanceState();
      if (!a) return null;
      return { date: a.date, streak: a.streak, bestStreak: a.bestStreak, totalClaims: a.totalClaims, cycles: a.cycles, lastClaimDate: a.lastClaimDate, claimedToday: a.claimedToday, claimable: a.canClaim, todayDay: a.todayDay, days: a.days.length };
    })(),
    stats: stats
  };
}

var API = {
  version: VERSION, name: NAME, STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF,
  LAYOUT: LAYOUT, COMBO_MILESTONES: COMBO_MILESTONES, SURPRISE_CHANCE: SURPRISE_CHANCE, SURPRISE_ALIAS: SURPRISE_ALIAS,
  REWARD: REWARD, POP_MS: POP_MS, TICK_MS: TICK_MS, MISSION_POOL: MISSION_POOL,
  ATTENDANCE_CYCLE: ATTENDANCE_CYCLE, ATTENDANCE_DAYS: ATTENDANCE_DAYS,
  defaultFunLoop: defaultFunLoop, defaultAttendance: defaultAttendance, dateStr: dateStr, dayNumber: dayNumber, missionsFor: missionsFor,
  ensureState: ensureState, missionViews: missionViews, getMissions: missionViews, state: snapshot, counts: counts,
  ensureAttendance: ensureAttendance, attendanceState: attendanceState, attendanceViews: attendanceState, claimAttendance: claimAttendance,
  recordCombo: recordCombo, notify: notify, report: notify,
  claimMission: claimMission, claimNext: claimNext,
  openCard: openCard, closeCard: closeCard, toggleCard: toggleCard, setTab: setTab,
  rollSurpriseBox: rollSurpriseBox, pollWild: pollWild,
  isLandscapeWh: isLandscapeWh, chipRect: chipRect, popRect: popRect, cardRect: cardRect, overlapArea: overlapArea, resolveTop: resolveTop,
  FL_OPEN_BODY_CLASS: FL_OPEN_BODY_CLASS,
  installCss: installCss, ensureDom: ensureDom, updateUI: updateUI, placeUI: placeUI, bindEvents: bindEvents,
  showPop: showPop, hidePop: hidePop, tick: tick, stop: stop, boot: boot, hookDataApi: hookDataApi,
  stats: stats,
  _setClock: function (fn) { if (typeof fn === 'function') _nowFn = fn; return true; },
  _resetClock: function () { _nowFn = function () { return Date.now(); }; return true; },
  _comboRun: comboRun
};
D.FunLoop = API;
D.V152FunLoop = API;
try { root.FunLoop = API; } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
/* 스크립트 평가 시점에 즉시 훅(메인 petland.js 의 DOMContentLoaded 부트가 D.load() 를 먼저 부르더라도 훅이 걸려 있도록) */
try { hookDataApi(); } catch (e) {}
try {
  var doc0 = _doc();
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [7/10] petland-v152-landscape.js ─── */
/* ============================================================================
   📱 팡팡 펫 월드 — js/petland-v152-landscape.js · v152 병렬 6 "전 화면 가로모드 완벽 대응"
   ────────────────────────────────────────────────────────────────────────────
   신규 독립 모듈 — 기존 JS/CSS/index.html 무접촉. index.html 에 이 스크립트 1줄만 붙이면 끝난다.

   하는 일 (3가지)
     ① 스타일 자동 주입   — <link id="v152LandscapeCss" rel="stylesheet" href="style-v152-landscape.css?v=174"> 를
                            <head> 끝에 1회만 추가한다(중복 주입 0 — id · data 속성 · 모듈 전역 플래그 3중 가드).
     ② html.is-landscape — (orientation: landscape) and (max-height: 560px) 일 때만 <html> 에 is-landscape 클래스 토글.
                            CSS 의 모든 규칙이 `@media (...) { html.is-landscape ... }` 이중 가드라 세로·데스크톱 영향 0.
     ③ 리사이즈 대응      — resize · orientationchange · visualViewport.resize · screen.orientation.change ·
                            matchMedia('change') · pageshow · visibilitychange · DOMContentLoaded · load 에서
                            다시 계산한다(같은 상태면 클래스 변경 없음 — 불필요한 리플로 0).
     + 레이아웃 산술용 CSS 변수 --v152-vw / --v152-vh (px) 를 <html> 에 기록하고 data-landscape="on|off" 도 동기화.

   판정
     · window.matchMedia 가 있으면 미디어 쿼리 그대로 사용(브라우저·주소창 높이 변화까지 정확).
     · 없거나 matches 가 boolean 이 아니면 innerWidth > innerHeight && innerHeight <= 560 산술 폴백.
   노출
     window.PetlandLandscape (CPL.PetlandLandscape 별칭) · CommonJS module.exports (테스트용)
       .init() / .update() / .isOn() / .state() / .ensureCss() / .query / .maxHeight / .htmlClass / .cssId / .cssHref
   ============================================================================ */
(function (root) {
  'use strict';

  var VERSION = 152;
  var CSS_ID = 'v152LandscapeCss';
  var CSS_HREF = 'style-v152-landscape.css?v=174';
  var QUERY = '(orientation: landscape) and (max-height: 560px)';
  var MAX_H = 560;
  var HTML_CLASS = 'is-landscape';
  var DATA_ATTR = 'data-v152-landscape';

  /* 이미 로드된 경우(중복 <script> · 재실행) — 아무것도 다시 만들지 않는다 */
  try {
    if (root && root.PetlandLandscape && root.PetlandLandscape.version === VERSION) return;
  } catch (e) {}

  var bound = false;
  var mql = null;
  var cssInjected = false;
  var state = { on: false, w: 0, h: 0, source: 'none', updates: 0 };

  function getDoc() {
    try { return (root && root.document) ? root.document : null; } catch (e) { return null; }
  }
  function getHtml() {
    var d = getDoc();
    try { return d ? (d.documentElement || null) : null; } catch (e) { return null; }
  }

  /* ① CSS 자동 주입 — 중복 방지: id 조회 → data 속성 조회 → 플래그 */
  function ensureCss() {
    var d = getDoc();
    if (!d) return false;
    try {
      if (typeof d.getElementById === 'function' && d.getElementById(CSS_ID)) { cssInjected = true; return true; }
      if (typeof d.querySelector === 'function' && d.querySelector('link[' + DATA_ATTR + ']')) { cssInjected = true; return true; }
      if (cssInjected) return true;
      var host = d.head || d.documentElement || d.body;
      if (!host || typeof host.appendChild !== 'function' || typeof d.createElement !== 'function') return false;
      var lk = d.createElement('link');
      lk.id = CSS_ID;
      lk.rel = 'stylesheet';
      lk.href = CSS_HREF;
      if (typeof lk.setAttribute === 'function') lk.setAttribute(DATA_ATTR, '1');
      host.appendChild(lk);
      cssInjected = true;
      return true;
    } catch (e) { return false; }
  }

  function measure() {
    var w = 0, h = 0;
    try { w = +root.innerWidth || 0; h = +root.innerHeight || 0; } catch (e) {}
    if (!w || !h) {
      try {
        var de = getHtml();
        if (de) { w = w || (+de.clientWidth || 0); h = h || (+de.clientHeight || 0); }
      } catch (e) {}
    }
    return { w: w, h: h };
  }

  function compute() {
    try {
      if (root && typeof root.matchMedia === 'function') {
        if (!mql) mql = root.matchMedia(QUERY);
        if (mql && typeof mql.matches === 'boolean') return { on: !!mql.matches, source: 'matchMedia' };
      }
    } catch (e) {}
    var m = measure();
    return { on: m.w > m.h && m.h > 0 && m.h <= MAX_H, source: 'size' };
  }

  /* ② + ③ 클래스 토글 · 치수 변수 기록 */
  function apply() {
    var de = getHtml();
    if (!de) return false;
    ensureCss();
    var c = compute();
    var m = measure();
    var on = !!c.on;
    try {
      if (de.classList && typeof de.classList.toggle === 'function') de.classList.toggle(HTML_CLASS, on);
      else if (de.classList && typeof de.classList.add === 'function') { if (on) de.classList.add(HTML_CLASS); else de.classList.remove(HTML_CLASS); }
      else if (typeof de.className === 'string') {
        var has = (' ' + de.className + ' ').indexOf(' ' + HTML_CLASS + ' ') >= 0;
        if (on && !has) de.className = (de.className + ' ' + HTML_CLASS).replace(/^\s+/, '');
        if (!on && has) de.className = de.className.replace(new RegExp('(^|\\s)' + HTML_CLASS + '(?=\\s|$)', 'g'), ' ').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
      }
      if (de.style && typeof de.style.setProperty === 'function') {
        de.style.setProperty('--v152-vw', m.w + 'px');
        de.style.setProperty('--v152-vh', m.h + 'px');
      }
      if (typeof de.setAttribute === 'function') de.setAttribute('data-landscape', on ? 'on' : 'off');
    } catch (e) {}
    state.on = on; state.w = m.w; state.h = m.h; state.source = c.source; state.updates++;
    return on;
  }

  function onResize() { try { apply(); } catch (e) {} }

  function bind() {
    if (bound || !root) return;
    bound = true;
    try {
      if (typeof root.addEventListener === 'function') {
        root.addEventListener('resize', onResize, { passive: true });
        root.addEventListener('orientationchange', onResize, { passive: true });
        root.addEventListener('pageshow', onResize, { passive: true });
        root.addEventListener('load', onResize, { passive: true });
      }
    } catch (e) {}
    try {
      if (root.visualViewport && typeof root.visualViewport.addEventListener === 'function') {
        root.visualViewport.addEventListener('resize', onResize, { passive: true });
      }
    } catch (e) {}
    try {
      if (root.screen && root.screen.orientation && typeof root.screen.orientation.addEventListener === 'function') {
        root.screen.orientation.addEventListener('change', onResize);
      }
    } catch (e) {}
    try {
      if (typeof root.matchMedia === 'function') {
        if (!mql) mql = root.matchMedia(QUERY);
        if (mql) {
          if (typeof mql.addEventListener === 'function') mql.addEventListener('change', onResize);
          else if (typeof mql.addListener === 'function') mql.addListener(onResize);
        }
      }
    } catch (e) {}
    try {
      var d = getDoc();
      if (d && typeof d.addEventListener === 'function') {
        d.addEventListener('visibilitychange', onResize, { passive: true });
        if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', onResize, { passive: true });
      }
    } catch (e) {}
  }

  var API = {
    version: VERSION,
    query: QUERY,
    maxHeight: MAX_H,
    htmlClass: HTML_CLASS,
    cssId: CSS_ID,
    cssHref: CSS_HREF,
    cssDataAttr: DATA_ATTR,
    init: function () { bind(); return apply(); },
    update: function () { return apply(); },
    ensureCss: ensureCss,
    isOn: function () { return !!state.on; },
    state: function () {
      return {
        version: VERSION, on: !!state.on, w: state.w, h: state.h,
        source: state.source, updates: state.updates, css: !!cssInjected, bound: bound
      };
    }
  };

  try { root.PetlandLandscape = API; } catch (e) {}
  try {
    if (root.CPL) root.CPL.PetlandLandscape = API;
    else root.CPL = { PetlandLandscape: API };
  } catch (e) {}
  if (typeof module !== 'undefined' && module.exports) { try { module.exports = API; } catch (e) {} }

  /* 즉시 1회 실행 — 스크립트가 </body> 앞에서 로드되므로 <head> 는 이미 존재한다 */
  try { API.init(); } catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [8/10] petland-v161-char-anims.js ─── */
/* ⚔️ 팡팡 펫 월드 v161 병렬 4 — 전 캐릭터 프로시저럴 동작 확장 + 직업별 3D 기본 무기·공격 모션 특성
   ──────────────────────────────────────────────────────────────────────────────────────────────────
    ① 12직업 히어로(필드·던전·생존·아레나·미리보기) 와 필드 펫(동반·야생·카페 손님·타이틀·분대) 전부에
       프로시저럴 그룹/본 모션 레이어를 얹는다 — GLB 클립·기존 물리·기존 판정 무접촉(런타임 래핑만).
         · idle    대기 호흡   — 가슴·어깨 스쿼시&스트레치 + 미세 상하 부유 + 좌우 시선 스웨이
         · run     활기찬 달리기 기울기 — 전방 리드 기울기(pitch +) + 보폭 리듬 상하 바운스 + 교차 롤
         · jump    점프 스트레치 — 상승 스트레치(세로 ↑ 가로 ↓)
         · land    점프 착지 스쿼시 — 착지 순간 납작(세로 ↓ 가로 ↑) → 반동 오버슈트 → 안정
         · hurt    피격 넉백 흔들림 — 뒤로 젖힘 + 고주파 데미지 롤 감쇠
         · victory 승리 점프 만세 — 2단 연속 홉 + 양팔 만세 본 회전 + 좌우 환호 스웨이
         · greet   인사·손 흔들기 — 공손한 앞 절 + 오른팔 흔들기(전완 워브) + 고개 끄덕
         · attack  직업/무기군별 공격 모션 각도·타이밍 오버레이 (아래 ③)
    ② 안전한 레이어링 — 매 프레임 [이전 델타 되돌림 → 원본 update(mixer·_heroMotionTick) → 새 델타 적용].
       외부(월드 루프·3연타 포즈·펫 모션)가 값을 덮어쓰면 '내가 쓴 값과 같은지' 검사해 복원하지 않고 새 기준으로 삼는다
       → 누적 오차 0 · 기존 모션과 충돌 0 · 해제(detach) 시 원상 복구.
    ③ 직업별 기본 3D 무기 매핑 + 고유 공격 모션
         · 12클래스 → V134W 기본 슬롯(w0/s0) GLB · 스타일: 휘두르기(swing) · 내려찍기(chop) · 찌르기(stab) · 시전 들기(cast) · 활 당기기(draw)
         · Wardrobe 미장착 상태에서도 기본 3D 무기가 손(handslotr/l)에 확실히 쥐이도록 ensureDefaultWeapon 안전망
           (V134W 가 이미 부착했으면 no-op · Wardrobe 아이템 장착 중이면 양보 · 맨손(weaponOn=false)이면 개입 0)
         · 공격 오버레이 각도/타이밍 (v162 #68665 칼·무기 바닥 꽂힘 완치): swing=어깨 높이 넓은 가로 회전 · chop=살짝 젖혀 치켜들었다 몸은 세운 채 내려치기 · stab=가슴 높이 수평 찌르기(Z 스트레치)
           · cast=뒤로 젖히며 지팡이 들어올림 → 앞으로 방출 · draw=몸을 뒤로 당겨 시위 당김 → 스냅 방출
           · 모든 스타일 공격 pitch 는 0 근처(최대 +0.11 rad)·y 는 0 이상 — 양수 pitch(+0.22~+0.66)와 음수 y(-0.09~-0.16m)로
             GLTF 공격 클립 + hero.js comboPose 위에 이중 가라앉히던 바닥 꽂힘을 제거(실루엣·타이밍 차이는 유지).
    ④ 공개 API — window.CharAnims (별칭 CPL.V161CharAnims · CPL.W.V161CharAnims)
         version · CLASSES · CLASS_STYLE · STYLES · DEFAULT_WEAPON · MOTION_KEYS
         idle(t,o) · run(t,speed,style) · jump(u) · land(u) · hurt(u) · victory(u) · greet(u) · attack(style,u)
         pose(state,t,o) · styleFor(cls) · profileFor(cls) · weaponFor(cls)
         attach(hero) · attachPet(pet) · play(hero,name) · wave(hero) · cheer(hero) · hit(hero)
         tick(hero,dt) · tickPet(pet,dt) · detach(hero) · ensureDefaultWeapon(hero) · state(hero) · scan()
         v172(#71383) — 보행 자연화 게이트: WALK 상수 · newGait() · step(g,speed,dt) · modeOf · rateOf · run(t,speed,style,gait)
           속도 비례 재생속도(speed/refSpeed, 클램프 0.7~1.45) · 걷기↔달리기 히스테리시스 · 정지→블렌드/감쇠 · 보폭 위상 동기 바운스·다리 스윙
   ※ 2D 원형 연출 없음. THREE 미로드(순수 함수 테스트)에서도 안전하게 동작한다.
   ────────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
  'use strict';

  var D = root.CPL = root.CPL || {};
  var W = D.W = D.W || {};
  var VERSION = 161;
  var TAU = Math.PI * 2;

  var CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];

  /* ================================================================ 0) 무기 스타일 · 공격 타이밍/각도 프로파일 */
  /* windup = 치켜들기 완료 시점(0..1), hitAt = 타격/방출 시점(0..1) — 각도·발동 타이밍이 스타일마다 다르다 */
  var STYLES = {
    swing: { key: 'swing', ko: '휘두르기', kind: 'melee', windup: 0.24, hitAt: 0.52, lean: 1.00, twist: 1.00, lunge: 0.55, tip: '검을 크게 감았다가 가로로 베어 넘김' },
    chop:  { key: 'chop',  ko: '내려찍기', kind: 'melee', windup: 0.30, hitAt: 0.58, lean: 1.15, twist: 0.35, lunge: 0.35, tip: '도끼·망치·대검을 위로 치켜들었다가 무겁게 내려꽂음' },
    stab:  { key: 'stab',  ko: '찌르기',   kind: 'melee', windup: 0.14, hitAt: 0.42, lean: 1.00, twist: 0.18, lunge: 0.90, tip: '낮게 파고들어 양단검을 전방으로 빠르게 찌름' },
    cast:  { key: 'cast',  ko: '시전 들기', kind: 'magic', windup: 0.34, hitAt: 0.60, lean: 0.45, twist: 0.12, lunge: 0.05, tip: '뒤로 젖히며 지팡이를 하늘로 들어올린 뒤 앞으로 방출' },
    draw:  { key: 'draw',  ko: '활 당기기', kind: 'bolt',  windup: 0.42, hitAt: 0.64, lean: 0.35, twist: 0.15, lunge: -0.12, tip: '몸을 뒤로 당겨 시위를 당긴 뒤 스냅처럼 놓음' },
    fist:  { key: 'fist',  ko: '주먹',     kind: 'melee', windup: 0.14, hitAt: 0.40, lean: 0.80, twist: 0.25, lunge: 0.65, tip: '맨손 주먹 찌르기' }
  };
  /* 12클래스 → 기본 무기 동작 스타일 (무기 카테고리 근거: 검·도끼·지팡이·단검·활·망치·대검·발톱) */
  var CLASS_STYLE = {
    knight: 'swing', barbarian: 'chop', mage: 'cast', rogue: 'stab', ranger: 'draw', paladin: 'chop',
    ninja: 'stab', witch: 'cast', blackknight: 'chop', vampire: 'stab', druid: 'cast', cleric: 'cast'
  };
  var MOTION_KEYS = ['idle', 'run', 'jump', 'land', 'hurt', 'victory', 'greet', 'attack'];

  /* 12클래스 기본 3D 무기(보조 포함) — assets/models/weapons/ 아래 V134W SLOTS 의 w0/s0 GLB 와 1:1 */
  var DEFAULT_WEAPON = {
    knight:      { weapon: 'knight_w0',      shield: 'knight_s0',      style: 'swing', wname: '낡은 철검',          sname: '나무 원형 방패',    wglb: 'medieval_weapons_pack/Sword.glb' },
    barbarian:   { weapon: 'barbarian_w0',   shield: 'barbarian_s0',   style: 'chop',  wname: '견습생 도끼',        sname: '가죽 목제 방패',    wglb: 'kaykit_weapon_bits/axe_a.glb' },
    mage:        { weapon: 'mage_w0',        shield: 'mage_s0',        style: 'cast',  wname: '낡은 마법봉',        sname: '마력 수정',         wglb: 'kaykit_weapon_bits/staff_a.glb' },
    rogue:       { weapon: 'rogue_w0',       shield: 'rogue_s0',       style: 'stab',  wname: '낡은 쌍단검',        sname: '독묻은 단검',       wglb: 'kaykit_weapon_bits/dagger_a.glb' },
    ranger:      { weapon: 'ranger_w0',      shield: 'ranger_s0',      style: 'draw',  wname: '낡은 목제 석궁',     sname: '화살통',            wglb: 'medieval_weapons_pack/Bow_Wooden.glb' },
    paladin:     { weapon: 'paladin_w0',     shield: 'paladin_s0',     style: 'chop',  wname: '성스러운 망치',      sname: '성광 방패',         wglb: 'medieval_weapons_pack/Hammer_Double.glb' },
    ninja:       { weapon: 'ninja_w0',       shield: 'ninja_s0',       style: 'stab',  wname: '그림자 약탈 단검',   sname: '보조 수리검',       wglb: 'kaykit_weapon_bits/sword_c.glb' },
    witch:       { weapon: 'witch_w0',       shield: 'witch_s0',       style: 'cast',  wname: '별빛 빗자루',        sname: '마법 부적',         wglb: 'kaykit_weapon_bits/staff_a.glb' },
    blackknight: { weapon: 'blackknight_w0', shield: 'blackknight_s0', style: 'chop',  wname: '심연의 대검',        sname: '흑철 방패',         wglb: 'medieval_weapons_pack/Sword_Big.glb' },
    vampire:     { weapon: 'vampire_w0',     shield: 'vampire_s0',     style: 'stab',  wname: '붉은 발톱',          sname: '천사 반지',         wglb: 'kaykit_weapon_bits/fistweapon_b_stacked.glb' },
    druid:       { weapon: 'druid_w0',       shield: 'druid_s0',       style: 'cast',  wname: '고대 자연 지팡이',   sname: '나뭇잎 관',         wglb: 'kaykit_weapon_bits/staff_b.glb' },
    cleric:      { weapon: 'cleric_w0',      shield: 'cleric_s0',      style: 'cast',  wname: '축복의 홀',          sname: '기도서',            wglb: 'kaykit_weapon_bits/staff_b.glb' }
  };
  var STATE_DURATION = { land: 0.30, hurt: 0.34, victory: 1.00, greet: 0.90 };

  /* ================================================================ 1) 순수 포즈 함수 (THREE 비의존 · 결정적) */
  function clamp01(v) { v = +v; return v < 0 ? 0 : v > 1 ? 1 : (isFinite(v) ? v : 0); }
  function seg01(u, a, b) { return clamp01((u - a) / Math.max(1e-6, b - a)); }
  function easeOut3(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOut2(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function round4(v) { return Math.round(v * 10000) / 10000; }
  function zeroPose() { return { y: 0, pitch: 0, roll: 0, yaw: 0, sx: 1, sy: 1, sz: 1 }; }
  function normPose(p) {
    if (!p) return zeroPose();
    return { y: +p.y || 0, pitch: +p.pitch || 0, roll: +p.roll || 0, yaw: +p.yaw || 0, sx: p.sx == null ? 1 : +p.sx, sy: p.sy == null ? 1 : +p.sy, sz: p.sz == null ? 1 : +p.sz };
  }

  /* 대기 호흡 — 1.75Hz 가슴 부풀림 + 미세 부유 + 느린 좌우 시선 */
  function idle(t, o) {
    o = o || {};
    var ph = +o.phase || 0, w = TAU * 1.75, br = Math.sin(t * w + ph), sw = Math.sin(t * w * 0.42 + ph * 1.7);
    return normPose({
      y: 0.012 * br + 0.004 * Math.sin(t * w * 2 + ph),
      pitch: 0.014 * Math.sin(t * w * 0.5 + ph * 0.6) + 0.006 * br,
      roll: 0.020 * sw,
      yaw: 0.024 * Math.sin(t * w * 0.33 + ph * 0.4),
      sx: 1 - 0.010 * br, sy: 1 + 0.020 * br, sz: 1 - 0.010 * br
    });
  }

  /* 달리기 — 속도 비례로 전방 기울기 · 보폭 바운스 · 교차 롤
     v172(#71383): gait(보폭 위상)를 넘기면 상하 바운스·롤·요·스쿼시가 전역 시계 t 가 아니라
     실제 보폭 위상(stride)에 동기된다 → 발이 미끄러지지 않고 몸이 스텝에 맞춰 튄다. */
  function run(t, speed, styleKey, gait) {
    var S = STYLES[styleKey] || STYLES.swing;
    var k = clamp01((+speed || 6) / 7.5);
    var f = TAU * (1.85 + 1.35 * k), s, c;
    var hasG = !!(gait && isFinite(+gait.stride));
    if (hasG) { s = Math.sin(+gait.stride); c = Math.cos(+gait.stride); }
    else { s = Math.sin(t * f); c = Math.cos(t * f); }
    var gk = (gait && gait.k != null) ? clamp01(gait.k) : 1;
    var walkK = (gait && gait.clip === 'walk' && gait.mode === 'walk') ? 0.62 : 1; /* 걷기는 달리기보다 덜 기울어진다 */
    return normPose({
      y: (gait && gait.bob != null) ? +gait.bob : 0.020 * (0.6 + 0.6 * k) * Math.abs(s),
      pitch: (0.085 + 0.085 * k) * S.lean * walkK,
      roll: 0.055 * s * (0.8 + 0.3 * S.twist) * gk,
      yaw: 0.060 * c * gk,
      sx: 1 - 0.022 * Math.abs(c) * gk, sy: 1 + 0.032 * Math.abs(s) * gk, sz: 1 - 0.022 * Math.abs(c) * gk
    });
  }

  /* ================================================================ 1.5) v172(#71383) 보행 자연화 게이트 (순수 함수 · THREE 비의존)
     속도 비례 재생속도(speed / refSpeed, 클램프 0.7~1.45) · 걷기↔달리기 히스테리시스 ·
     정지 → 부드러운 블렌드 · 정지 전환 시 감쇠 · 보폭 위상 동기 상하 바운스(bob) */
  var V172_WALK = {
    walkMax: 3.0, walkMaxExit: 2.55,   /* 걷기↔달리기 경계(달리기→걷기로 내려올 때는 −0.45 히스테리시스) */
    refWalk: 2.6, refRun: 7.4,         /* 클립 기준 속도(m/s) — 재생속도 = speed / ref */
    tsMin: 0.7, tsMax: 1.45,           /* 저속·과속 클램프 */
    movingMin: 0.25,                   /* 이 이하 = 정지 */
    blendIn: 0.10, stopDecay: 0.20,    /* 정지→이동 블렌드(초) · 정지 전환 감쇠(초) */
    cadenceRun: 1.62, cadenceWalk: 1.05, /* 보폭 주기(Hz, 1주기 = 좌우 2보) */
    bobRun: 0.052, bobWalk: 0.030      /* 보폭 동기 상하 바운스 진폭(m) */
  };
  function gaitNew() { return { mode: 'idle', clip: 'walk', k: 0, rate: 1, stride: 0.85, cadence: 0, bob: 0, speed: 0 }; }
  function walkModeOf(speed, prev) {
    speed = +speed || 0;
    if (!(speed > V172_WALK.movingMin)) return 'idle';
    if (prev === 'run') return speed < V172_WALK.walkMaxExit ? 'walk' : 'run';
    return speed >= V172_WALK.walkMax ? 'run' : 'walk';
  }
  function walkRateOf(speed, mode) {
    speed = +speed || 0;
    var ref = mode === 'walk' ? V172_WALK.refWalk : V172_WALK.refRun;
    var r = speed / ref;
    return r < V172_WALK.tsMin ? V172_WALK.tsMin : (r > V172_WALK.tsMax ? V172_WALK.tsMax : r);
  }
  function gaitStep(g, speed, dt) {
    if (!g) g = gaitNew();
    dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.06) dt = 0.06;
    speed = Math.max(0, +speed || 0);
    var mode = walkModeOf(speed, g.mode);
    if (mode === 'idle') {
      g.k = Math.max(0, g.k - dt / V172_WALK.stopDecay);              /* 정지 전환: 감쇠 */
      g.rate = V172_WALK.tsMin + (g.rate - V172_WALK.tsMin) * g.k;    /* 재생속도도 함께 가라앉는다 */
    } else {
      g.k = Math.min(1, g.k + dt / V172_WALK.blendIn);                /* 정지 → 부드러운 블렌드 */
      var target = walkRateOf(speed, mode);
      g.rate = g.rate + (target - g.rate) * Math.min(1, dt * 14);     /* 속도 변화에 부드럽게 추종 */
      g.clip = mode;                                                  /* 감쇠 중 이어 달릴 마지막 클립 */
    }
    var cad = (g.clip === 'run' ? V172_WALK.cadenceRun : V172_WALK.cadenceWalk) * g.rate;
    g.cadence = cad;
    g.stride += dt * TAU * cad;
    if (g.stride >= TAU * 4) g.stride -= TAU * 4;
    var amp = (g.clip === 'run' ? V172_WALK.bobRun : V172_WALK.bobWalk);
    g.bob = amp * Math.abs(Math.sin(g.stride)) * g.k;
    g.mode = mode; g.speed = speed;
    return g;
  }
  var V172_API = { WALK: V172_WALK, newGait: gaitNew, step: gaitStep, modeOf: walkModeOf, rateOf: walkRateOf, run: run }; 

  /* 점프 상승 — 세로 스트레치, 살짝 앞으로 */
  function jump(u) {
    u = clamp01(u);
    var s = Math.sin(u * Math.PI);
    return normPose({
      y: 0.04 * s,
      pitch: 0.06 * s,
      roll: 0,
      yaw: 0,
      sx: 1 - 0.050 * s, sy: 1 + 0.085 * s, sz: 1 - 0.050 * s
    });
  }

  /* 착지 스쿼시 — u=0 납작(세로 0.78) → 반동 오버슈트 → 1 로 수렴 */
  function land(u) {
    u = clamp01(u);
    var damp = Math.exp(-u * 4.2), osc = Math.cos(u * Math.PI * 2.0);
    var sq = -0.22 * osc * damp;
    var w = osc > 0 ? 1 : 0.55;
    return normPose({
      y: -0.05 * Math.max(0, osc) * damp,
      pitch: 0.10 * Math.max(0, osc) * damp,
      roll: 0,
      yaw: 0,
      sx: 1 - sq * 0.62 * w, sy: 1 + sq, sz: 1 - sq * 0.62 * w
    });
  }

  /* 피격 넉백 흔들림 — 뒤로 젖힘 + 3.5회 감쇠 롤 */
  function hurt(u) {
    u = clamp01(u);
    var env = Math.pow(1 - u, 1.45);
    var wob = Math.sin(u * Math.PI * 7);
    var wob2 = Math.sin(u * Math.PI * 3.5);
    return normPose({
      y: -0.055 * env,
      pitch: -0.17 * env,
      roll: 0.25 * wob * env,
      yaw: 0.11 * wob2 * env,
      sx: 1 + 0.085 * env, sy: 1 - 0.11 * env, sz: 1 + 0.045 * env
    });
  }

  /* 승리 점프 만세 — 1.0초 동안 2회 홉 + 좌우 환호 스웨이 */
  function victory(u) {
    u = clamp01(u);
    var hop = Math.abs(Math.sin(u * Math.PI * 2));
    var env = Math.sin(Math.min(1, u * 1.08) * Math.PI);
    return normPose({
      y: 0.34 * hop * (0.75 + 0.25 * env),
      pitch: -0.10 * hop,
      roll: 0.09 * Math.sin(u * Math.PI * 4),
      yaw: 0.24 * Math.sin(u * Math.PI * 2),
      sx: 1 - 0.040 * hop, sy: 1 + 0.070 * hop, sz: 1 - 0.040 * hop
    });
  }

  /* 인사·손 흔들기 — 앞 절 + 고개 끄덕 + 몸 좌우 워브 */
  function greet(u) {
    u = clamp01(u);
    var env = Math.sin(Math.min(1, u * 1.05) * Math.PI);
    var bow = Math.sin(clamp01(u * 1.6) * Math.PI) * (u < 0.62 ? 1 : 0.25);
    var wave = Math.sin(u * Math.PI * 6);
    return normPose({
      y: -0.035 * bow + 0.012 * Math.abs(wave) * env,
      pitch: 0.20 * bow,
      roll: 0.075 * wave * env,
      yaw: 0.10 * wave * env,
      sx: 1 + 0.020 * bow, sy: 1 - 0.035 * bow, sz: 1 + 0.020 * bow
    });
  }

  /* 공격 오버레이 — 스타일별 각도·타이밍. u 0..1, 0/1 경계는 항등
     v162(#68665) 전 직업 칼·무기 바닥 꽂힘 완치 —
       GLTF 공격 클립 + hero.js comboPose 위에 덧씌우던 이 오버레이의 양수 pitch(몸을 앞으로 숙임)와
       음수 y(모델을 땅 밑으로 가라앉힘)가 이중으로 더해져 무기 끝이 바닥으로 파고들었다.
       → 모든 스타일 공격 pitch 는 0 근처(과도한 양수 제거 · 최대 +0.11 rad = 6°), y 는 0 이상(가라앉기 0 · 살짝 뜨는 상향 리듬).
         가로 베기(요 ±)·내려찍기(치켜들기 -0.30 → +0.06)·찌르기(Z 스트레치)·시전(상승 스트레치)·활 당기기(요 반전)의
         고유 실루엣과 타이밍 차이는 그대로 유지한다. */
  function attack(styleKey, u) {
    var p = zeroPose();
    u = clamp01(u);
    if (u <= 0 || u >= 1) return p;
    var key = STYLES[styleKey] ? styleKey : 'swing';
    var S = STYLES[key], a = S.windup, b = S.hitAt;
    var wind = easeOut3(seg01(u, 0, a));
    var strike = easeOut3(seg01(u, a, b));
    var rec = easeInOut2(seg01(u, b, 1));
    var k = 1 - rec;
    var st, sq, pulse;
    if (key === 'chop') {
      /* 내려찍기 — 위로 치켜들며 살짝 젖힘(-0.30) → 몸은 세운 채 앞으로 0.06 만 실어 무게를 싣는다(내려오는 궤적은 GLTF 클립) */
      p.pitch = (-0.30 * wind + 0.36 * strike) * k;
      p.y = 0.03 * wind * k;
      p.roll = (0.06 * wind - 0.12 * strike) * k;
      p.yaw = (0.20 * wind - 0.24 * strike) * k;
      sq = (-0.18 * strike + 0.06 * Math.sin(Math.PI * strike)) * k;
      p.sy = 1 + sq; p.sx = 1 - sq * 0.60; p.sz = p.sx;
      return normPose(p);
    }
    if (key === 'stab') {
      /* 찌르기 — 낮게 파고들지 않고 가슴 높이 수평 찌르기(pitch 최대 +0.10 · y 상향) */
      p.pitch = (-0.04 * wind + 0.14 * strike) * k;
      p.yaw = (0.30 * wind - 0.34 * strike) * k;
      p.roll = (0.08 * wind - 0.08 * strike) * k;
      p.y = 0.02 * strike * k;
      p.sz = 1 + (0.14 * strike - 0.04 * wind) * k;
      p.sx = 1 - (0.05 * strike) * k;
      p.sy = 1 + (0.03 * wind - 0.04 * strike) * k;
      return normPose(p);
    }
    if (key === 'cast') {
      /* 시전 들기 — 뒤로 젖히며 지팡이를 어깨 위로 들고(y ≥ 0 상향) → 몸은 세운 채 앞으로 방출(pitch 최대 +0.04) */
      p.y = (0.05 * wind + 0.03 * strike) * k;
      p.pitch = (-0.16 * wind + 0.20 * strike) * k;
      p.roll = (0.05 * wind + 0.06 * strike) * k;
      p.yaw = (0.06 * wind - 0.10 * strike) * k;
      p.sy = 1 + (0.05 * wind + 0.04 * strike) * k;
      p.sx = 1 - 0.03 * wind * k; p.sz = p.sx;
      return normPose(p);
    }
    if (key === 'draw') {
      /* 활 당기기 — 몸을 뒤로 젖혀 시위를 당기고(-0.10) → 가슴 높이에서 스냅 방출(+0.06) · 바닥 가라앉기 0 */
      p.yaw = (0.26 * wind - 0.42 * strike) * k;
      p.pitch = (-0.10 * wind + 0.16 * strike) * k;
      p.roll = (0.10 * wind - 0.12 * strike) * k;
      p.y = 0.015 * strike * k;
      p.sy = 1 + (0.04 * wind - 0.04 * strike) * k;
      p.sx = 1 - 0.03 * wind * k; p.sz = p.sx;
      return normPose(p);
    }
    if (key === 'fist') {
      /* 주먹 — 어깨 높이 수평 잽(pitch 최대 +0.07 · 가라앉기 0) */
      p.pitch = (-0.05 * wind + 0.12 * strike) * k;
      p.yaw = (0.22 * wind - 0.28 * strike) * k;
      p.roll = (0.06 * wind - 0.07 * strike) * k;
      p.y = 0.02 * strike * k;
      p.sz = 1 + 0.09 * strike * k;
      p.sx = 1 - 0.03 * strike * k;
      return normPose(p);
    }
    /* swing (기본) — 가로 베기: 살짝 감았다가(yaw +0.54) 어깨 높이 수평으로 크게 베어 넘김(yaw -0.90) · pitch 최대 +0.09 */
    p.yaw = (0.54 * wind - 0.90 * strike) * k;
    p.roll = (0.12 * wind - 0.26 * strike) * k;
    p.pitch = (-0.02 * wind + 0.11 * strike) * k;
    p.y = 0.02 * strike * k;
    st = Math.sin(Math.PI * strike) * 0.10 * k;
    p.sy = 1 + st; p.sx = 1 - st * 0.55; p.sz = p.sx;
    return normPose(p);
  }

  function poseFor(state, t, o) {
    o = o || {};
    switch (state) {
      case 'run': return run(t, o.speed, o.style);
      case 'jump': return jump(o.u);
      case 'land': return land(o.u);
      case 'hurt': return hurt(o.u);
      case 'victory': return victory(o.u);
      case 'greet': return greet(o.u);
      case 'attack': return attack(o.style, o.u);
      default: return idle(t, o);
    }
  }

  function styleFor(cls) { return CLASS_STYLE[cls] || 'swing'; }
  function profileFor(cls) { return STYLES[styleFor(cls)] || STYLES.swing; }
  function weaponFor(cls) { return DEFAULT_WEAPON[cls] || DEFAULT_WEAPON.knight; }

  /* ================================================================ 2) 델타 적용/복원 (충돌 0 레이어링) */
  function near(a, b) { return Math.abs(a - b) <= 1e-4; }
  function objQuatOf(rec) { return rec && rec.bone && rec.bone.quaternion; }

  function undoTransform(st, obj) {
    var a = st.applied;
    if (!a || !a.on) return;
    if (a.obj === obj && obj) {
      var pos = obj.position, rot = obj.rotation, sc = obj.scale;
      /* 외부가 값을 덮어썼으면(내가 쓴 값과 다름) 복원하지 않고 그 값을 새 기준으로 인정한다 */
      if (pos && near(pos.y, a.setY)) pos.y = a.baseY;
      if (rot) { if (near(rot.x, a.setRx)) rot.x = a.baseRx; if (near(rot.y, a.setRy)) rot.y = a.baseRy; if (near(rot.z, a.setRz)) rot.z = a.baseRz; }
      if (sc) { if (near(sc.x, a.setSx)) sc.x = a.baseSx; if (near(sc.y, a.setSy)) sc.y = a.baseSy; if (near(sc.z, a.setSz)) sc.z = a.baseSz; }
    }
    a.on = false;
  }

  function applyTransform(st, obj, pose) {
    if (!obj || !obj.position || !obj.rotation || !obj.scale) return;
    var pos = obj.position, rot = obj.rotation, sc = obj.scale;
    var base = { y: pos.y, rx: rot.x, ry: rot.y, rz: rot.z, sx: sc.x, sy: sc.y, sz: sc.z };
    pos.y = base.y + pose.y;
    rot.x = base.rx + pose.pitch; rot.y = base.ry + pose.yaw; rot.z = base.rz + pose.roll;
    sc.x = base.sx * pose.sx; sc.y = base.sy * pose.sy; sc.z = base.sz * pose.sz;
    st.applied = {
      on: true, obj: obj,
      baseY: base.y, baseRx: base.rx, baseRy: base.ry, baseRz: base.rz, baseSx: base.sx, baseSy: base.sy, baseSz: base.sz,
      setY: pos.y, setRx: rot.x, setRy: rot.y, setRz: rot.z, setSx: sc.x, setSy: sc.y, setSz: sc.z
    };
  }

  /* ---- 본(뼈) 애디티브 쿼터니언 — THREE 없이 x/y/z/w 직접 연산 ---- */
  function axisAngleInto(q, ax, ay, az, ang) {
    var h = ang * 0.5, s = Math.sin(h), w = Math.cos(h);
    var qx = ax * s, qy = ay * s, qz = az * s, qw = w;
    var x = q.x, y = q.y, z = q.z, ow = q.w;
    q.x = ow * qx + x * qw + y * qz - z * qy;
    q.y = ow * qy - x * qz + y * qw + z * qx;
    q.z = ow * qz + x * qy - y * qx + z * qw;
    q.w = ow * qw - x * qx - y * qy - z * qz;
  }
  function undoBone(rec) {
    if (!rec || !rec.applied) return;
    var q = objQuatOf(rec);
    if (q && rec.set && rec.base && near(q.x, rec.set.x) && near(q.y, rec.set.y) && near(q.z, rec.set.z) && near(q.w, rec.set.w)) {
      q.x = rec.base.x; q.y = rec.base.y; q.z = rec.base.z; q.w = rec.base.w;
    }
    rec.applied = false;
  }
  function applyBone(rec, ax, ay, az, ang) {
    var q = objQuatOf(rec);
    if (!q || !isFinite(ang) || Math.abs(ang) < 1e-5) return;
    rec.base = { x: q.x, y: q.y, z: q.z, w: q.w };
    axisAngleInto(q, ax, ay, az, ang);
    rec.set = { x: q.x, y: q.y, z: q.z, w: q.w };
    rec.applied = true;
  }

  var BONE_NAMES = {
    upperR: ['upperarmr', 'upperarm.r', 'UpperArm_R', 'UpperArm_R_', 'upper_arm.r', 'upper_arm.R'],
    upperL: ['upperarml', 'upperarm.l', 'UpperArm_L', 'UpperArm_L_', 'upper_arm.l', 'upper_arm.L'],
    lowerR: ['lowerarmr', 'lowerarm.r', 'LowerArm_R', 'LowerArm_R_', 'forearmr', 'lower_arm.r'],
    lowerL: ['lowerarml', 'lowerarm.l', 'LowerArm_L', 'LowerArm_L_', 'forearml', 'lower_arm.l'],
    head: ['head', 'Head', 'Head_'],
    /* v170(44476): 보행 모션 절차 스윙용 다리 뼈 (knight·rogue·barbarian·공유리그 7종) */
    upperLegR: ['upperlegr', 'upperleg.r', 'UpperLeg_R', 'UpperLeg_R_', 'upper_leg.r', 'thigh.r', 'thighr'],
    upperLegL: ['upperlegl', 'upperleg.l', 'UpperLeg_L', 'UpperLeg_L_', 'upper_leg.l', 'thigh.l', 'thighl'],
    lowerLegR: ['lowerlegr', 'lowerleg.r', 'LowerLeg_R', 'LowerLeg_R_', 'lower_leg.r', 'shin.r', 'shinr'],
    lowerLegL: ['lowerlegl', 'lowerleg.l', 'LowerLeg_L', 'LowerLeg_L_', 'lower_leg.l', 'shin.l', 'shinl']
  };

  function findBones(hero) {
    var out = {};
    var model = hero && hero.model;
    if (!model || typeof model.getObjectByName !== 'function') return out;
    for (var k in BONE_NAMES) {
      if (!Object.prototype.hasOwnProperty.call(BONE_NAMES, k)) continue;
      var list = BONE_NAMES[k];
      for (var i = 0; i < list.length; i++) {
        var o = null; try { o = model.getObjectByName(list[i]); } catch (e) { o = null; }
        if (o && o.quaternion) { out[k] = o; break; }
      }
    }
    return out;
  }

  function undoBones(st) {
    if (!st.boneRecs) return;
    for (var k in st.boneRecs) if (Object.prototype.hasOwnProperty.call(st.boneRecs, k)) undoBone(st.boneRecs[k]);
  }
  function applyBones(st, state, u, env) {
    if (!st.boneRecs) return;
    var R = st.boneRecs;
    function put(key, ax, ay, az, ang) { if (R[key]) applyBone(R[key], ax, ay, az, ang); }
    if (state === 'victory') {
      var hop = Math.abs(Math.sin(u * Math.PI * 2));
      var swing = Math.sin(u * Math.PI * 4);
      /* 양팔 만세 — 어깨를 위로 올리고 전완을 흔든다 */
      put('upperR', 0, 0, 1, -(0.34 + 0.18 * hop));
      put('upperL', 0, 0, 1, (0.34 + 0.18 * hop));
      put('lowerR', 1, 0, 0, 0.24 * swing * env);
      put('lowerL', 1, 0, 0, -0.24 * swing * env);
      put('head', 1, 0, 0, -0.10 * hop);
    } else if (state === 'greet') {
      var wave = Math.sin(u * Math.PI * 6) * env;
      /* 오른손 흔들기 — 어깨 살짝 들고 전완을 좌우로 워브, 고개 끄덕 */
      put('upperR', 0, 0, 1, -(0.26 + 0.30 * env));
      put('lowerR', 0, 0, 1, 0.55 * wave);
      put('lowerR', 1, 0, 0, -0.20 * env);
      put('head', 1, 0, 0, 0.14 * Math.sin(clamp01(u * 2.2) * Math.PI));
    } else if (state === 'run') {
      /* v172(71383): 팔·다리 스윙을 전역 시계가 아닌 보폭 위상(gait.stride)에 동기 — 속도 변화·정지 감쇠에도 발과 몸이 따로 놀지 않는다 */
      var step = Math.sin(st.gait ? st.gait.stride : st.t * TAU * 2.4) * (st.gait ? (0.55 + 0.45 * st.gait.k) * (0.72 + 0.28 * clamp01((st.gait.speed || 0) / 7.4)) : 1);
      /* v170(44476): 보행 모션 100% 보장 — GLTF Running_A 클립 위에 또렷한 팔·다리 스윙을 절차적으로 얹는다(클립 누락·정지 시에도 다리가 움직인다) */
      put('upperR', 1, 0, 0, 0.22 * step);
      put('upperL', 1, 0, 0, -0.22 * step);
      put('upperLegR', 1, 0, 0, -0.34 * step);
      put('upperLegL', 1, 0, 0, 0.34 * step);
      put('lowerLegR', 1, 0, 0, Math.max(0, 0.30 * step));
      put('lowerLegL', 1, 0, 0, Math.max(0, -0.30 * step));
    }
  }

  /* ================================================================ 3) 히어로 부착 · 프레임 틱 */
  function heroNode(api) {
    if (!api) return null;
    if (api._mr && api._mr.node) return api._mr.node;
    return api.motionRoot || api.fit || null;
  }

  function holderOf(api) {
    try {
      var mode = (D.app && D.app.mode) || '';
      if (mode === 'field' && W.field && W.field.hero === api) return { mode: 'field', holder: W.field, player: W.field.player };
      if (mode === 'dungeon' && W.dungeon && W.dungeon.hero === api) return { mode: 'dungeon', holder: W.dungeon, player: W.dungeon.player };
    } catch (e) {}
    return null;
  }

  function makeState(api) {
    var cls = (api && api.cls) || 'knight';
    var seed = 0; for (var i = 0; i < cls.length; i++) seed = (seed * 31 + cls.charCodeAt(i)) % 997;
    return {
      version: VERSION, api: api, cls: cls, t: 0, phase: (seed % 628) / 100,
      state: 'idle', land: 0, hurt: 0, victory: 0, greet: 0,
      prevJump: false, prevHp: null, prevSwingHurt: false, bootGreeted: false,
      applied: { on: false }, boneRecs: null, bonesReady: false,
      gait: gaitNew(),   /* v172(71383): 보행 게이트 상태(속도 비례 재생속도 · 블렌드/감쇠 · 보폭 위상) */
      counts: { idle: 0, run: 0, jump: 0, land: 0, hurt: 0, victory: 0, greet: 0, attack: 0 },
      lastPose: zeroPose(), lastU: 0
    };
  }

  function attachHero(api) {
    if (!api || typeof api !== 'object') return null;
    if (api._v161ca) return api._v161ca;
    var st = makeState(api);
    api._v161ca = st;
    api.charAnims = st;
    if (typeof api.update === 'function' && !api.update._v161ca) {
      var origUpdate = api.update;
      var wrapped = function (dt) {
        try { undoTransform(st, heroNode(api)); undoBones(st); } catch (e) {}
        var r = origUpdate.apply(this, arguments);
        try { tickHero(api, dt); } catch (e) {}
        return r;
      };
      wrapped._v161ca = 1; wrapped.__v161orig = origUpdate;
      api.update = wrapped;
    }
    if (typeof api.cheer === 'function' && !api.cheer._v161ca) {
      var origCheer = api.cheer;
      var wc = function () {
        var r = origCheer.apply(this, arguments);
        try { st.victory = Math.max(st.victory, STATE_DURATION.victory); } catch (e) {}
        return r;
      };
      wc._v161ca = 1; wc.__v161orig = origCheer;
      api.cheer = wc;
    }
    api.greet = function () { return play(api, 'greet'); };
    api.charHurt = function () { return play(api, 'hurt'); };
    api.charAnimsState = function () { return stateOf(api); };
    /* 기본 3D 무기 안전망 — hero.js 가 생성 직후 이미 V134W.equip 을 요청하므로 즉시 재요청하지 않는다(중복 부착 0).
       로딩 실패·누락 시에만 지연 재시도(1.2s → 3.2s → 5.2s)로 기본 무기를 확실히 손에 쥐게 한다. */
    if (!api._previewMode) {
      try {
        if (typeof root.setTimeout === 'function') {
          root.setTimeout(function () { try { ensureDefaultWeapon(api); } catch (e) {} }, 1200);
          root.setTimeout(function () { try { ensureDefaultWeapon(api); } catch (e) {} }, 3200);
          root.setTimeout(function () { try { ensureDefaultWeapon(api); } catch (e) {} }, 5200);
        }
      } catch (e) {}
    }
    return st;
  }

  function tickHero(api, dt) {
    var st = api && api._v161ca; if (!st) return;
    dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.06) dt = 0.06;
    st.t += dt;
    var cls = api.cls || st.cls; st.cls = cls;
    var styleKey = styleFor(cls);
    var node = heroNode(api);
    if (!node) return;

    var ctx = holderOf(api), p = ctx && ctx.player || null, Fd = ctx && ctx.holder || null;
    /* 점프/착지 감지 — 필드는 p.jumping, 던전은 p.jumpY */
    var jumping = false, jumpU = 0;
    if (p) {
      var jy = +p.jumpY || 0, py = +p.y || 0;
      jumping = !!(p.jumping || jy > 0.05);
      jumpU = clamp01(Math.max(py, jy) / 0.95);
    } else {
      var cur0 = api.cur || '';
      jumping = cur0 === 'Jump' || cur0 === 'Jump_Full_Short' || cur0 === 'Jump_Idle';
      jumpU = jumping ? 0.5 : 0;
    }
    if (!jumping && st.prevJump) st.land = STATE_DURATION.land;
    st.prevJump = jumping;

    /* 피격 감지 — HP 감소 또는 hero._swing.type==='hurt' 진입 */
    if (p && p.hp != null && isFinite(+p.hp)) {
      var hp = +p.hp;
      if (st.prevHp != null && hp < st.prevHp - 0.5) st.hurt = Math.max(st.hurt, STATE_DURATION.hurt);
      st.prevHp = hp;
    } else st.prevHp = null;
    var sw = api._swing || null;
    var isHurtSwing = !!(sw && sw.type === 'hurt');
    if (isHurtSwing && !st.prevSwingHurt) st.hurt = Math.max(st.hurt, STATE_DURATION.hurt);
    st.prevSwingHurt = isHurtSwing;

    if (st.land > 0) st.land = Math.max(0, st.land - dt);
    if (st.hurt > 0) st.hurt = Math.max(0, st.hurt - dt);
    if (st.victory > 0) st.victory = Math.max(0, st.victory - dt);
    if (st.greet > 0) st.greet = Math.max(0, st.greet - dt);

    /* 필드 등장 첫 인사 — 한 번만, 다른 동작(착지·피격·승리·공격·점프)이 전부 끝난 뒤 서 있을 때 */
    if (ctx && ctx.mode === 'field' && !api._previewMode && !st.bootGreeted && st.t > 0.9 && !sw && !jumping && st.land <= 0 && st.hurt <= 0 && st.victory <= 0 && st.greet <= 0 && ((+p.speed || 0) < 0.25)) {
      st.bootGreeted = true; st.greet = Math.max(st.greet, STATE_DURATION.greet);
    }

    var cur = api.cur || '';
    var moving = false, speed = 0;
    if (p) { speed = +p.speed || 0; moving = speed > 0.25; }
    else { moving = /^(Running|Walking)/.test(cur); speed = moving ? 6 : 0; }
    /* v172(71383): 보행 게이트 스텝 — 속도 비례 재생속도 · 블렌드/감쇠 · 보폭 위상(달리기 포즈·다리 스윙·바운스가 공유) */
    if (!st.gait) st.gait = gaitNew();
    gaitStep(st.gait, moving ? speed : 0, dt);

    var state = 'idle';
    if (st.hurt > 0) state = 'hurt';
    else if (st.victory > 0) state = 'victory';
    else if (st.greet > 0) state = 'greet';
    else if (jumping) state = 'jump';
    else if (st.land > 0) state = 'land';
    else if (moving) state = 'run';
    st.state = state;

    var pose, u = 0;
    if (sw && (sw.type === 'atk' || sw.type === 'skill') && sw.dur > 0) {
      u = clamp01((+sw.t || 0) / sw.dur);
      pose = attack(styleKey, u);
      st.counts.attack++;
      st.state = 'attack';
    } else if (state === 'hurt') {
      u = clamp01(1 - st.hurt / STATE_DURATION.hurt);
      pose = hurt(u); st.counts.hurt++;
    } else if (state === 'victory') {
      u = clamp01(1 - st.victory / STATE_DURATION.victory);
      pose = victory(u); st.counts.victory++;
    } else if (state === 'greet') {
      u = clamp01(1 - st.greet / STATE_DURATION.greet);
      pose = greet(u); st.counts.greet++;
    } else if (state === 'jump') {
      u = jumpU;
      pose = jump(u); st.counts.jump++;
    } else if (state === 'land') {
      u = clamp01(1 - st.land / STATE_DURATION.land);
      pose = land(u); st.counts.land++;
    } else if (state === 'run') {
      u = 0;
      pose = run(st.t, speed || 6, styleKey, st.gait); st.counts.run++;
    } else {
      u = 0;
      pose = idle(st.t, { phase: st.phase }); st.counts.idle++;
    }
    st.lastPose = pose; st.lastU = u;
    applyTransform(st, node, pose);

    if (!st.bonesReady) { st.bonesReady = true; try { st.boneRecs = null; var B = findBones(api); st.boneRecs = {}; for (var k in B) st.boneRecs[k] = { bone: B[k], applied: false }; } catch (e) { st.boneRecs = null; } }
    try { var envA = state === 'greet' || state === 'victory' ? Math.sin(Math.min(1, u * 1.05) * Math.PI) : 0; applyBones(st, st.state, u, envA); } catch (e) {}
  }

  function play(hero, name) {
    if (!hero) return false;
    var st = hero._v161ca || attachHero(hero);
    if (!st) return false;
    var n = String(name || '').toLowerCase();
    if (n === 'victory' || n === 'cheer') { st.victory = Math.max(st.victory, STATE_DURATION.victory); st.state = 'victory'; return true; }
    if (n === 'greet' || n === 'wave' || n === 'hello') { st.greet = Math.max(st.greet, STATE_DURATION.greet); st.state = 'greet'; return true; }
    if (n === 'hurt' || n === 'hit') { st.hurt = Math.max(st.hurt, STATE_DURATION.hurt); st.state = 'hurt'; return true; }
    if (n === 'land') { st.land = Math.max(st.land, STATE_DURATION.land); st.state = 'land'; return true; }
    return false;
  }

  function stateOf(hero) {
    var st = hero && hero._v161ca; if (!st) return null;
    return {
      version: VERSION, cls: st.cls, state: st.state, t: round4(st.t),
      land: round4(st.land), hurt: round4(st.hurt), victory: round4(st.victory), greet: round4(st.greet),
      weaponStyle: styleFor(st.cls), counts: Object.assign({}, st.counts),
      lastPose: st.lastPose, lastU: round4(st.lastU), bones: st.boneRecs ? Object.keys(st.boneRecs).length : 0,
      gait: st.gait ? { mode: st.gait.mode, clip: st.gait.clip, k: round4(st.gait.k), rate: round4(st.gait.rate), stride: round4(st.gait.stride), bob: round4(st.gait.bob) } : null
    };
  }

  function detach(api) {
    var st = api && api._v161ca; if (!st) return false;
    try { undoTransform(st, heroNode(api)); } catch (e) {}
    try { undoBones(st); } catch (e) {}
    if (api.update && api.update._v161ca) { api.update = api.update.__v161orig || api.update; }
    if (api.cheer && api.cheer._v161ca) { api.cheer = api.cheer.__v161orig || api.cheer; }
    try { delete api._v161ca; delete api.charAnims; } catch (e) { api._v161ca = null; }
    return true;
  }

  /* ================================================================ 4) 필드 펫 레이어 (동반·야생·카페·타이틀·분대) */
  function attachPet(pet) {
    if (!pet || typeof pet !== 'object' || pet._v161caPet) return null;
    var st = { version: VERSION, pet: pet, t: 0, phase: ((String(pet.key || 'p').length * 0.7) % 6.28), applied: { on: false }, state: 'idle', counts: { idle: 0, run: 0, cheer: 0, hurt: 0 }, lastPose: zeroPose() };
    pet._v161caPet = st;
    if (typeof pet.update === 'function' && !pet.update._v161caPet) {
      var orig = pet.update;
      var wrapped = function (dt) {
        try { undoTransform(st, pet.model); } catch (e) {}
        var r = orig.apply(this, arguments);
        try { tickPet(pet, dt); } catch (e) {}
        return r;
      };
      wrapped._v161caPet = 1; wrapped.__v161orig = orig;
      pet.update = wrapped;
    }
    return st;
  }

  function tickPet(pet, dt) {
    var st = pet && pet._v161caPet; if (!st) return;
    dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.06) dt = 0.06;
    st.t += dt;
    var model = pet.model; if (!model) return;
    var state = pet.state || pet.cur || 'idle';
    var kh = Math.max(0.45, Math.min(1.15, (+pet.height || 0.8) / 0.8)); /* 몸집 비례 진폭 */
    var pose;
    if (state === 'cheer' || state === 'dance') {
      var u = clamp01((+pet.stateT || 0) / 0.62);
      pose = victory(u); pose.y = 0; pose.yaw = 0; /* 펫은 그룹 위치가 월드 루프 소유 → y 는 스케일 홉으로 표현 */
      pose.sy = 1 + (pose.sy - 1) * 1.5 * kh; pose.sx = 1 - (pose.sy - 1) * 0.55; pose.sz = pose.sx;
      st.counts.cheer++;
    } else if (state === 'hurt') {
      var uh = clamp01((+pet.stateT || 0) / 0.62);
      pose = hurt(uh); pose.y = 0; pose.roll *= 0.7 * kh; pose.sx = 1 + (pose.sx - 1) * kh; pose.sy = 1 + (pose.sy - 1) * kh; pose.sz = 1 + (pose.sz - 1) * kh;
      st.counts.hurt++;
    } else if (state === 'run' || state === 'walk') {
      var sp = state === 'run' ? 6.2 : 3.2;
      pose = run(st.t, sp, 'swing'); pose.y = 0; pose.pitch *= 0.35 * kh; pose.roll *= 0.7 * kh; pose.yaw = 0;
      pose.sy = 1 + (pose.sy - 1) * kh; pose.sx = 1 + (pose.sx - 1) * kh; pose.sz = 1 + (pose.sz - 1) * kh;
      st.counts.run++;
    } else {
      pose = idle(st.t, { phase: st.phase }); pose.y = 0; pose.pitch *= 0.5; pose.yaw = 0;
      pose.sy = 1 + (pose.sy - 1) * kh; pose.sx = 1 + (pose.sx - 1) * kh; pose.sz = 1 + (pose.sz - 1) * kh;
      st.counts.idle++;
    }
    st.state = state; st.lastPose = pose;
    applyTransform(st, model, pose);
  }

  /* ================================================================ 5) 직업별 기본 3D 무기 안전망 */
  function holderNamed(hero, hand, re) {
    var bone = hand === 'R' ? hero.boneR : hero.boneL;
    if (!bone || !bone.children) return null;
    for (var i = 0; i < bone.children.length; i++) { var ch = bone.children[i]; if (ch && re.test(String(ch.name || ''))) return ch; }
    return null;
  }

  function ensureDefaultWeapon(hero) {
    if (!hero || !hero.cls) return { ok: false, reason: 'hero' };
    var cls = hero.cls, map = DEFAULT_WEAPON[cls];
    if (!map) return { ok: false, reason: 'class' };
    var gear = null; try { gear = W.heroGear ? W.heroGear() : null; } catch (e) { gear = null; }
    if (gear && gear.cls && gear.cls !== cls) gear = null; /* 다른 클래스 히어로(미리보기 등)에 게임 장비를 섞지 않는다 */
    if (gear && gear.weaponOn === false) return { ok: false, reason: 'bare' };
    var ward = W.WardrobeAttach || D.WardrobeAttach || root.WardrobeAttach;
    if (ward && typeof ward.getAttachment === 'function') {
      try { if (ward.getAttachment('weapon')) return { ok: false, reason: 'wardrobe' }; } catch (e) {}
    }
    if (holderNamed(hero, 'R', /^held_prop_v134/) || (hero.v134Weapons && hero.v134Weapons.length)) return { ok: true, reason: 'already' };
    var V = W.V134W || D.V134W;
    if (!V || typeof V.equip !== 'function') return { ok: false, reason: 'no-v134w' };
    var shieldOn = !(gear && gear.shieldOn === false);
    var rxId = /^[a-z]+_w[0-2]$/, shxId = /^[a-z]+_s[0-2]$/;
    var wId = (gear && rxId.test(String(gear.equipWeapon || '')) && String(gear.equipWeapon).indexOf(cls + '_') === 0) ? gear.equipWeapon : map.weapon;
    var sId = !shieldOn ? null : ((gear && shxId.test(String(gear.equipShield || '')) && String(gear.equipShield).indexOf(cls + '_') === 0) ? gear.equipShield : map.shield);
    /* 방금(4.5초 내) 같은 슬롯 부착 요청이 이미 진행 중이면 중복 요청하지 않는다 */
    var req = hero._v161V134Req, now = Date.now ? Date.now() : 0;
    if (req && req.weapon && req.weapon.id === wId && (now - req.weapon.at) < 4500) return { ok: true, reason: 'pending', weapon: wId, shield: sId, style: map.style };
    var g = {
      gearLv: (gear && gear.gearLv) || hero.gearLv || 1,
      equipStyle: (gear && gear.equipStyle) || 'A', shieldStyle: (gear && gear.shieldStyle) || 'A',
      tint: gear && gear.tint != null ? gear.tint : null, glow: (gear && gear.glow) || 0,
      armorOn: gear ? gear.armorOn !== false : true, weaponOn: true, shieldOn: shieldOn,
      equipWeapon: wId, equipShield: sId
    };
    try {
      V.equip({ cls: cls, gear: g, mode: hero.nativeRig ? 'native' : 'generic', bones: { R: hero.boneR, L: hero.boneL }, prop: hero.prop, propL: hero.propL, shieldProp: hero.shieldProp, model: hero.model, group: hero.group, api: hero });
      hero._v161DefaultWeapon = { cls: cls, weapon: wId, shield: sId, style: map.style };
      return { ok: true, reason: 'requested', weapon: wId, shield: sId, style: map.style };
    } catch (e) { return { ok: false, reason: 'error' }; }
  }

  /* ================================================================ 6) 전역 훅 (런타임 래핑만 · 기존 모듈 무접촉) */
  function hookClassHero() {
    if (typeof W.makeClassHero === 'function' && !W.makeClassHero._v161ca) {
      var orig = W.makeClassHero;
      var wrapped = function () {
        var h = orig.apply(this, arguments);
        try { if (h) attachHero(h); } catch (e) {}
        return h;
      };
      wrapped._v161ca = 1; wrapped.__v161orig = orig;
      W.makeClassHero = wrapped;
    }
    try { if (W.field && W.field.hero) attachHero(W.field.hero); } catch (e) {}
    try { if (W.dungeon && W.dungeon.hero) attachHero(W.dungeon.hero); } catch (e) {}
  }
  function hookPets() {
    var names = ['makePet', 'makePetMonster'];
    for (var i = 0; i < names.length; i++) {
      (function (name) {
        var orig = W[name];
        if (typeof orig !== 'function' || orig._v161caPetHook) return;
        var wrapped = function () {
          var pet = orig.apply(this, arguments);
          try { if (pet) attachPet(pet); } catch (e) {}
          return pet;
        };
        wrapped._v161caPetHook = 1; wrapped.__v161orig = orig;
        W[name] = wrapped;
      })(names[i]);
    }
  }
  function hookHeroReact() {
    var orig = W.heroReact;
    if (typeof orig !== 'function' || orig._v161ca) return;
    var wrapped = function (kind) {
      var r = orig.apply(this, arguments);
      try {
        var h = W.field && W.field.hero;
        if (h) {
          if (kind === 'victory' || kind === 'levelup') play(h, 'victory');
          else if (kind === 'greet' || kind === 'wave') play(h, 'greet');
        }
      } catch (e) {}
      return r;
    };
    wrapped._v161ca = 1; wrapped.__v161orig = orig;
    W.heroReact = wrapped;
  }
  function hookV134W() {
    var V = W.V134W || D.V134W;
    if (!V || typeof V.equip !== 'function' || V.equip._v161ca) return;
    var orig = V.equip;
    var wrapped = function (o) {
      try {
        if (o && o.api && o.gear) {
          var rec = o.api._v161V134Req || (o.api._v161V134Req = {});
          var now = Date.now ? Date.now() : 0, cls = o.cls || o.api.cls;
          var wId = o.gear.weaponOn === false ? null : (/^[a-z]+_w[0-2]$/.test(String(o.gear.equipWeapon || '')) ? o.gear.equipWeapon : (cls + '_w0'));
          var sId = o.gear.shieldOn === false ? null : (/^[a-z]+_s[0-2]$/.test(String(o.gear.equipShield || '')) ? o.gear.equipShield : (cls + '_s0'));
          if (wId) rec.weapon = { id: wId, at: now };
          if (sId) rec.shield = { id: sId, at: now };
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    wrapped._v161ca = 1; wrapped.__v161orig = orig;
    V.equip = wrapped;
    if (W.V134W) W.V134W.equip = wrapped;
    if (D.V134W) D.V134W.equip = wrapped;
  }
  function hookAll() { try { hookV134W(); } catch (e) {} try { hookClassHero(); } catch (e) {} try { hookPets(); } catch (e) {} try { hookHeroReact(); } catch (e) {} return true; }

  /* ================================================================ 7) 스캔 · 공개 API */
  function scan() {
    var out = { version: VERSION, classes: CLASSES.length, motions: MOTION_KEYS.slice(), styles: {}, weapons: {}, missing: [] };
    for (var i = 0; i < CLASSES.length; i++) {
      var c = CLASSES[i], st = styleFor(c), w = DEFAULT_WEAPON[c];
      out.styles[c] = st;
      if (!w) { out.missing.push(c + ':weapon'); continue; }
      out.weapons[c] = { weapon: w.weapon, shield: w.shield, style: st, wglb: w.wglb, wname: w.wname, sname: w.sname };
      if (!STYLES[st]) out.missing.push(c + ':style');
    }
    return out;
  }

  var API = {
    version: VERSION, name: 'CharAnims', CLASSES: CLASSES.slice(), CLASS_STYLE: CLASS_STYLE, STYLES: STYLES, DEFAULT_WEAPON: DEFAULT_WEAPON,
    MOTION_KEYS: MOTION_KEYS.slice(), STATE_DURATION: STATE_DURATION,
    v172: V172_API,   /* v172(71383): 보행 자연화 게이트 · 보폭 동기 바운스 */
    idle: idle, run: run, jump: jump, land: land, hurt: hurt, victory: victory, greet: greet, attack: attack,
    pose: poseFor, styleFor: styleFor, profileFor: profileFor, weaponFor: weaponFor,
    attach: attachHero, attachPet: attachPet, play: play, wave: function (h) { return play(h, 'greet'); }, cheer: function (h) { return play(h, 'victory'); }, hit: function (h) { return play(h, 'hurt'); },
    tick: tickHero, tickPet: tickPet, detach: detach, state: stateOf, ensureDefaultWeapon: ensureDefaultWeapon,
    hook: hookAll, scan: scan
  };

  root.CharAnims = API;
  D.V161CharAnims = API;
  W.V161CharAnims = API;

  hookAll();
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [9/10] petland-v161-skill-icons.js ─── */
/* 🎨 팡팡 펫 월드 v161 병렬 4 — 스킬 아이콘 48종 고유 인라인 SVG (12클래스 × 4슬롯: 시그니처 · 보조 2 · 궁극기)
   ────────────────────────────────────────────────────────────────────────────────
   v161 전수 스캔 결과: v143 스킬 48슬롯이 기존 치비 PNG 24종을 재사용 → sparkle_pop 6회 · wind_dagger 4회 · bolt_energy 4회 · heart_hp 4회 등
   중복 24슬롯. 이 모듈은 48슬롯 전부에 1:1 고유한 48×48 인라인 벡터 SVG 를 제공한다(중복 0 · 누락 0).
   팔레트 통일 — 웜크림(#FFF6E3·#FFE8BF) · 딥틸(#0E5A52·#0A3F3A·#1C8A7D) · 골드(#F3B33D·#FFD45E·#C9891F) 3계열 8색만 사용.
   연결 — petland-v143-skills.js 의 syncHud / renderSheet 가 D.V161SkillIcons 를 찾으면 이 SVG data URI 를 우선 사용하고,
          D.V105.poolFor (구 스킬 교체 시트) 는 런타임 래핑으로 같은 SVG 를 사용한다. 기존 치비 PNG·CLASS_ICON·테스트 계약 불변.
   공개 API — window.SkillIcons (별칭 CPL.V161SkillIcons · CPL.D.V161SkillIcons)
     version · PALETTE · KEYS · CLASSES · KINDS · count() · has(cls,kind) · svg(cls,kind) · src(cls,kind) · cssUrl(cls,kind) · scan() · audit()
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var VERSION = 161;
  var PALETTE = Object.freeze({ cream: '#FFF6E3', cream2: '#FFE8BF', teal: '#0E5A52', deep: '#0A3F3A', teal2: '#1C8A7D', gold: '#F3B33D', gold2: '#FFD45E', gold3: '#C9891F' });
  var CLASSES = ["knight", "barbarian", "mage", "rogue", "ranger", "paladin", "ninja", "witch", "blackknight", "vampire", "druid", "cleric"];
  var KINDS = {"knight": ["sig", "dash", "nova", "ult"], "barbarian": ["sig", "nova", "dash", "ult"], "mage": ["sig", "volley", "nova", "ult"], "rogue": ["sig", "dash", "nova", "ult"], "ranger": ["sig", "volley", "heal", "ult"], "paladin": ["sig", "dash", "nova", "ult"], "ninja": ["sig", "dash", "nova", "ult"], "witch": ["sig", "volley", "nova", "ult"], "blackknight": ["sig", "dash", "nova", "ult"], "vampire": ["sig", "dash", "nova", "ult"], "druid": ["sig", "volley", "heal", "ult"], "cleric": ["sig", "volley", "heal", "ult"]};
  /* 48종 — 키 = '클래스:종류'. 모든 SVG 는 viewBox 0 0 48 48 · width/height 48 · 공통 배지 프레임 + 고유 엠블럼 */
  var ICONS = {
    "barbarian:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M12 28c0-7 4.5-11 12-11s12 4 12 11v6H12z\" fill=\"#0E5A52\"/><path d=\"M12 19c-4-2-5-5-2-8 2 3 5 4 8 4zM36 19c4-2 5-5 2-8-2 3-5 4-8 4z\" fill=\"#F3B33D\"/><path d=\"M18 26h5M25 26h5\" stroke=\"#FFE8BF\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M8 38h10M20 38h8M30 38h10\" stroke=\"#FFD45E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "barbarian:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 9v16\" stroke=\"#C9891F\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M24 12l9 3-3 7-6-2z\" fill=\"#0E5A52\"/><path d=\"M24 12l-9 3 3 7 6-2z\" fill=\"#F3B33D\"/><path d=\"M10 35l7-5M38 35l-7-5M24 30v11M14 41l6-7M34 41l-6-7\" stroke=\"#0E5A52\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M18 34h12\" stroke=\"#F3B33D\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg>",
    "barbarian:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M23 10c-7 1-11 5-13 10l5 2c1.4-3.4 3.8-5.7 8-6.8z\" fill=\"#0E5A52\"/><path d=\"M25 38c7-1 11-5 13-10l-5-2c-1.4 3.4-3.8 5.7-8 6.8z\" fill=\"#0E5A52\"/><path d=\"M12 37L36 11\" stroke=\"#C9891F\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M36 37L12 11\" stroke=\"#0E5A52\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M25 8c3.2.4 5.8 1.8 7.6 4l-4.2 2c-.8-1.3-2-2.4-3.4-3z\" fill=\"#F3B33D\"/><path d=\"M23 40c-3.2-.4-5.8-1.8-7.6-4l4.2-2c.8 1.3 2 2.4 3.4 3z\" fill=\"#F3B33D\"/></svg>",
    "barbarian:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M11 12h26c0 5-6 6-9 9 2 3 7 4 7 8 0 4-5 6-9 8-5-2-9-5-9-9 0-3 3-5 5-7-3-2-11-3-11-9z\" fill=\"#0E5A52\"/><path d=\"M14 18c7 3 13 3 20 0M16 27c5 2 11 2 16 0\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M24 16v18M18 22l12-4\" stroke=\"#F3B33D\" stroke-width=\"2.6\" stroke-linecap=\"round\"/></svg>",
    "blackknight:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 12l7 10-7 14-7-14z\" fill=\"#0E5A52\"/><path d=\"M17 16C11 14 8 18 7 23c4-1 7 0 10 3M31 16c6-2 9 2 10 7-4-1-7 0-10 3\" fill=\"#1C8A7D\"/><path d=\"M24 20v10\" stroke=\"#FFD45E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M8 34h8M32 34h8\" stroke=\"#F3B33D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "blackknight:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"4\" fill=\"#0E5A52\"/><path d=\"M15 15c-4 5-4 13 0 18M33 15c4 5 4 13 0 18\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M10 10c-6 8-6 20 0 28M38 10c6 8 6 20 0 28\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 18l2 4 4 .4-3 2.6.8 4-3.8-2.2-3.8 2.2.8-4-3-2.6 4-.4z\" fill=\"#0E5A52\"/></svg>",
    "blackknight:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 8l5 6v17h-10V14z\" fill=\"#0E5A52\"/><path d=\"M18 31h12v3H18z\" fill=\"#C9891F\"/><path d=\"M24 34v5\" stroke=\"#C9891F\" stroke-width=\"3.2\" stroke-linecap=\"round\"/><path d=\"M11 14c-3 4-3 9 0 13M37 14c3 4 3 9 0 13\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M24 16v14\" stroke=\"#FFD45E\" stroke-width=\"1.4\" opacity=\".8\"/></svg>",
    "blackknight:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 6l6 8v18H18V14z\" fill=\"#0E5A52\"/><path d=\"M16 32h16v3H16z\" fill=\"#F3B33D\"/><path d=\"M24 35v6\" stroke=\"#F3B33D\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M10 38l5-4M38 38l-5-4M14 14l4 3M34 14l-4 3\" stroke=\"#1C8A7D\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M24 12v16\" stroke=\"#FFD45E\" stroke-width=\"1.4\" opacity=\".85\"/></svg>",
    "cleric:heal": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 37c-9-5-13-10-13-16 0-4 3-7 7-7 2.6 0 4.8 1.4 6 3.6 1.2-2.2 3.4-3.6 6-3.6 4 0 7 3 7 7 0 6-4 11-13 16z\" fill=\"#0E5A52\"/><path d=\"M24 16v14M19 23h10\" stroke=\"#FFD45E\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><ellipse cx=\"24\" cy=\"9\" rx=\"7\" ry=\"2.2\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2\"/></svg>",
    "cleric:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"22\" r=\"7\" fill=\"#F3B33D\"/><path d=\"M24 10v24M14 22h20\" stroke=\"#0E5A52\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M24 6v3M10 22h3M35 22h3M13 11l2 2M35 11l-2 2M13 33l2-2M35 33l-2-2\" stroke=\"#1C8A7D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "cleric:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 10v28M13 20h22\" stroke=\"#F3B33D\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M13 20c-5 0-8 3-9 8 4-2 7-2 9 0zM35 20c5 0 8 3 9 8-4-2-7-2-9 0z\" fill=\"#0E5A52\"/><circle cx=\"24\" cy=\"20\" r=\"9\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2.2\"/><path d=\"M17 37h14\" stroke=\"#0E5A52\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>",
    "cleric:volley": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M14 8l5 14-5 5-5-5zM34 8l5 14-5 5-5-5zM24 18l5 14-5 5-5-5z\" fill=\"#F3B33D\"/><path d=\"M14 14v14M34 14v14M24 24v14\" stroke=\"#FFE8BF\" stroke-width=\"1.6\" opacity=\".9\"/><path d=\"M8 40h32\" stroke=\"#0E5A52\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>",
    "druid:heal": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 10c9 2 14 8 14 16-2 8-8 11-14 12-6-1-12-4-14-12 0-8 5-14 14-16z\" fill=\"#0E5A52\"/><path d=\"M24 16v18M17 25h14\" stroke=\"#FFD45E\" stroke-width=\"3.2\" stroke-linecap=\"round\"/><path d=\"M24 34c0-8 0-14 0-18\" stroke=\"#1C8A7D\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>",
    "druid:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 8l8 28H16z\" fill=\"#0E5A52\"/><path d=\"M24 12l4 22h-8z\" fill=\"#1C8A7D\"/><path d=\"M10 37c4-3 9-4 14-4s10 1 14 4c-4 2-9 3-14 3s-10-1-14-3z\" fill=\"#F3B33D\"/><path d=\"M17 26l-5-3M31 26l5-3\" stroke=\"#0E5A52\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "druid:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"14\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2\" stroke-dasharray=\"2.5 3\"/><path d=\"M24 37V20\" stroke=\"#C9891F\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M24 22c-6-1-9-4-10-9 5 1 9 3 10 9zM24 22c6-1 9-4 10-9-5 1-9 3-10 9zM24 19c0-5 2-8 5-10 1 5-1 8-5 10z\" fill=\"#0E5A52\"/><path d=\"M18 37c2-2 4-2 6-2s4 0 6 2\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>",
    "druid:volley": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M14 40V18l4-8 4 8v22zM26 40V22l4-7 4 7v18z\" fill=\"#0E5A52\"/><path d=\"M9 40c2-8 2-14 1-20M39 40c-2-8-2-14-1-20\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M14 28l-4 3M30 30l4 3\" stroke=\"#F3B33D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "knight:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M10 15h14M8 20h12M12 33h13M16 38h11\" stroke=\"#FFD45E\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M20 13l12 11-12 11\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M27 17l8 7-8 7\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "knight:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 14l8 3v8c0 5.5-3.2 8.6-8 10.4-4.8-1.8-8-4.9-8-10.4v-8z\" fill=\"#0E5A52\"/><path d=\"M24 18v10M20 22h8\" stroke=\"#FFD45E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M11 16c-3 2.6-4 5-4 8s1 5.4 4 8M37 16c3 2.6 4 5 4 8s-1 5.4-4 8\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><path d=\"M7 20c-1.6 1.4-2 2.6-2 4s.4 2.6 2 4M41 20c1.6 1.4 2 2.6 2 4s-.4 2.6-2 4\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "knight:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 10l11 4v11c0 8-5 12-11 14-6-2-11-6-11-14V14z\" fill=\"#0E5A52\"/><path d=\"M24 13l8 3v9c0 5.5-3.6 8.6-8 10.2-4.4-1.6-8-4.7-8-10.2v-9z\" fill=\"#FFE8BF\"/><path d=\"M24 16v17M18 22h12\" stroke=\"#F3B33D\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M35 11l1.6 3.4 3.4 1.6-3.4 1.6L35 21l-1.6-3.4L30 16l3.4-1.6z\" fill=\"#FFD45E\"/></svg>",
    "knight:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 9v30M12 21h24\" stroke=\"#F3B33D\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M24 12v24M15 21h18\" stroke=\"#FFF6E3\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><circle cx=\"24\" cy=\"21\" r=\"5\" fill=\"#FFE8BF\" stroke=\"#0E5A52\" stroke-width=\"2\"/><path d=\"M10 11l4 4M38 11l-4 4M10 31l4-4M38 31l-4-4\" stroke=\"#0E5A52\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>",
    "mage:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"7\" fill=\"#0E5A52\"/><circle cx=\"24\" cy=\"24\" r=\"3.2\" fill=\"#FFD45E\"/><path d=\"M24 8v6M24 34v6M8 24h6M34 24h6M12.7 12.7l4.2 4.2M31.1 31.1l4.2 4.2M35.3 12.7l-4.2 4.2M16.9 31.1l-4.2 4.2\" stroke=\"#F3B33D\" stroke-width=\"2.6\" stroke-linecap=\"round\"/></svg>",
    "mage:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"31\" cy=\"17\" r=\"7\" fill=\"#F3B33D\"/><circle cx=\"33\" cy=\"15\" r=\"2.4\" fill=\"#FFF6E3\"/><path d=\"M27 22L11 38M22 20l-8 4M26 27l-4 9\" stroke=\"#0E5A52\" stroke-width=\"3.2\" stroke-linecap=\"round\"/><path d=\"M14 34l-4 1 1-4M20 28l-5 0 0-4\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "mage:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 8l4.6 9.6 10.4 1.4-7.6 7.2 1.9 10.4L24 31.6 14.7 36.6l1.9-10.4L9 19l10.4-1.4z\" fill=\"#F3B33D\" stroke=\"#0E5A52\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/><circle cx=\"24\" cy=\"24\" r=\"14\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"1.8\" stroke-dasharray=\"3 3\"/><circle cx=\"38\" cy=\"12\" r=\"2.2\" fill=\"#0E5A52\"/><circle cx=\"10\" cy=\"34\" r=\"1.8\" fill=\"#1C8A7D\"/></svg>",
    "mage:volley": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M15 11c3 3 4 5 4 8a4 4 0 01-8 0c0-3 1-5 4-8z\" fill=\"#F3B33D\"/><path d=\"M25 18c3 3 4 5 4 8a4 4 0 01-8 0c0-3 1-5 4-8z\" fill=\"#FFD45E\"/><path d=\"M35 25c3 3 4 5 4 8a4 4 0 01-8 0c0-3 1-5 4-8z\" fill=\"#0E5A52\"/><path d=\"M15 13v6M25 20v6M35 27v6\" stroke=\"#FFF6E3\" stroke-width=\"1.4\" stroke-linecap=\"round\" opacity=\".8\"/></svg>",
    "ninja:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M11 34C14 18 26 10 38 12c-6 4-10 10-11 18-1 5-6 8-11 8z\" fill=\"#0E5A52\"/><path d=\"M16 34c4-10 12-16 19-18\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M8 16h10M8 22h7M30 38h10M34 32h6\" stroke=\"#1C8A7D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "ninja:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 8l4 5-4 5-4-5zM40 24l-5 4-5-4 5-4zM24 40l-4-5 4-5 4 5zM8 24l5-4 5 4-5 4z\" fill=\"#0E5A52\"/><circle cx=\"24\" cy=\"24\" r=\"4.5\" fill=\"#F3B33D\"/><path d=\"M24 24l10-10M24 24l10 10M24 24L14 34M24 24L14 14\" stroke=\"#FFD45E\" stroke-width=\"1.8\"/></svg>",
    "ninja:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 7l5 12 12 5-12 5-5 12-5-12-12-5 12-5z\" fill=\"#0E5A52\"/><path d=\"M24 14l3.4 6.6L34 24l-6.6 3.4L24 34l-3.4-6.6L14 24l6.6-3.4z\" fill=\"#FFD45E\"/><circle cx=\"24\" cy=\"24\" r=\"3\" fill=\"#FFF6E3\" stroke=\"#0E5A52\" stroke-width=\"1.6\"/></svg>",
    "ninja:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 8c6 4 10 9 10 15 0 7-4.4 12-10 15-5.6-3-10-8-10-15 0-6 4-11 10-15z\" fill=\"#0E5A52\"/><path d=\"M24 14c3 3 5 6 5 10 0 4-2 7-5 9-3-2-5-5-5-9 0-4 2-7 5-10z\" fill=\"#F3B33D\"/><path d=\"M24 20l2.2 3.8L30 25l-3.8 1.2L24 30l-2.2-3.8L18 25l3.8-1.2z\" fill=\"#FFF6E3\"/></svg>",
    "paladin:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 11l9 4v9c0 6-4 9.4-9 11-5-1.6-9-5-9-11v-9z\" fill=\"#0E5A52\"/><path d=\"M24 16v13M19 21h10\" stroke=\"#FFD45E\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M9 18l5 6-5 6M39 18l-5 6 5 6\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "paladin:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"5.5\" fill=\"#FFF6E3\" stroke=\"#0E5A52\" stroke-width=\"2\"/><path d=\"M24 7l3 9M41 24l-9-3M24 41l-3-9M7 24l9 3M36 12l-7 5M12 36l5-7M36 36l-5-7M12 12l7 5\" stroke=\"#F3B33D\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><path d=\"M15 32l9-8 9 8z\" fill=\"#0E5A52\"/></svg>",
    "paladin:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><rect x=\"21\" y=\"20\" width=\"6\" height=\"18\" rx=\"2\" fill=\"#C9891F\"/><rect x=\"12\" y=\"11\" width=\"24\" height=\"11\" rx=\"3\" fill=\"#0E5A52\"/><rect x=\"15\" y=\"14\" width=\"18\" height=\"3\" rx=\"1.5\" fill=\"#FFD45E\"/><path d=\"M24 6v4M10 16l5 2M38 16l-5 2M12 28l4-2M36 28l-4-2\" stroke=\"#F3B33D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "paladin:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M18 9h12l-2 30h-8z\" fill=\"#FFE8BF\"/><path d=\"M24 6v36\" stroke=\"#F3B33D\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M17 16h14\" stroke=\"#0E5A52\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M11 39l-3 4M37 39l3 4M24 42v3\" stroke=\"#0E5A52\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>",
    "ranger:heal": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M10 20c6-6 14-6 18-2M8 27c8-5 18-5 26 0M12 34c6-4 14-4 18-1\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M27 10c6 3 9 9 7 15-4-1-8-4-10-8 1-2 2-4 3-7z\" fill=\"#F3B33D\"/><path d=\"M27 10c-1 5-2 9-3 13\" stroke=\"#0E5A52\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>",
    "ranger:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M13 10c8 3 12 8 12 14s-4 11-12 14\" fill=\"none\" stroke=\"#C9891F\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M13 10v28\" stroke=\"#0E5A52\" stroke-width=\"1.8\"/><path d=\"M16 19h22M16 24h22M16 29h22\" stroke=\"#0E5A52\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M36 19l4 0-3-3M36 24l5 0-3-3M36 29l4 0-3-3\" stroke=\"#F3B33D\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "ranger:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M12 19c0-4 3.4-7 7.6-6.4C21 9.4 24.4 8 28 8c4.4 0 8 3 8.4 7 2.8.2 4.6 2.2 4.6 4.6 0 2.6-2 4.4-4.8 4.4H14.8C11.6 24 9 22 9 19.6c0-2.2 1.4-4 3-4.6z\" fill=\"#0E5A52\"/><path d=\"M15 29v8M24 29v9M33 29v8\" stroke=\"#F3B33D\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M15 37l-2-3M15 37l2-3M24 38l-2-3M24 38l2-3M33 37l-2-3M33 37l2-3\" stroke=\"#F3B33D\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"/></svg>",
    "ranger:volley": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M10 38L36 12M12 38L38 20M8 34L32 10M14 40L40 28\" stroke=\"#0E5A52\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M36 12l4-4-1 5M38 20l4-4-1 5M32 10l5-3-2 5M40 28l4-4-1 5\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "rogue:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M13 12l22 22M35 12L13 34\" stroke=\"#0E5A52\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M11 36l8-2-6-6zM37 36l-8-2 6-6z\" fill=\"#F3B33D\"/><path d=\"M8 20h8M32 20h8M8 28h8M32 28h8\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "rogue:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"4\" fill=\"#F3B33D\"/><path d=\"M24 8l4 6h-8zM40 24l-6 4v-8zM24 40l-4-6h8zM8 24l6-4v8zM35.3 12.7l-2 6.8-4.8-4.8zM12.7 35.3l2-6.8 4.8 4.8zM35.3 35.3l-6.8-2 4.8-4.8zM12.7 12.7l6.8 2-4.8 4.8z\" fill=\"#0E5A52\"/></svg>",
    "rogue:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M30 10l5 5-15 15-5-5z\" fill=\"#0E5A52\"/><path d=\"M30 10l5 5-2 2-5-5z\" fill=\"#FFD45E\"/><path d=\"M14 25l9 9-3 3-3-3-3 3-3-3 3-3z\" fill=\"#C9891F\"/><path d=\"M8 32c2 5 6 8 12 8M10 27c1 5 4 8 9 9\" fill=\"none\" stroke=\"#1C8A7D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "rogue:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 41L9 14l4-2 13 22zM24 41L19 11h5l3 27zM24 41L29 11h5l-3 27zM24 38l13-24 4 2-13 24z\" fill=\"#0E5A52\"/><path d=\"M24 41l-9-18 9-4 9 4z\" fill=\"#F3B33D\"/><circle cx=\"24\" cy=\"10\" r=\"2\" fill=\"#FFD45E\"/></svg>",
    "vampire:dash": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 16c2 0 3 1 4 3 4-4 8-5 12-3-2 2-2 5-1 8-4-2-7-1-10 2-1 2-3 4-5 5-2-1-4-3-5-5-3-3-6-4-10-2 1-3 1-6-1-8 4-2 8-1 12 3 1-2 2-3 4-3z\" fill=\"#0E5A52\"/><circle cx=\"22\" cy=\"20\" r=\"1.2\" fill=\"#FFD45E\"/><circle cx=\"26\" cy=\"20\" r=\"1.2\" fill=\"#FFD45E\"/><path d=\"M8 36h8M32 36h8\" stroke=\"#F3B33D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "vampire:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"5\" fill=\"#0E5A52\"/><path d=\"M24 8c2.4 3 3.6 5 3.6 7a3.6 3.6 0 01-7.2 0c0-2 1.2-4 3.6-7zM40 24c-3 2.4-5 3.6-7 3.6a3.6 3.6 0 010-7.2c2 0 4 1.2 7 3.6zM24 40c-2.4-3-3.6-5-3.6-7a3.6 3.6 0 017.2 0c0 2-1.2 4-3.6 7zM8 24c3-2.4 5-3.6 7-3.6a3.6 3.6 0 010 7.2c-2 0-4-1.2-7-3.6z\" fill=\"#F3B33D\"/><path d=\"M15 15l3 3M33 15l-3 3M33 33l-3-3M15 33l3-3\" stroke=\"#1C8A7D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "vampire:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M24 9c5 6 8 10 8 15a8 8 0 01-16 0c0-5 3-9 8-15z\" fill=\"#0E5A52\"/><path d=\"M20 22l2 6 2-4 2 4 2-6\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M12 34c4 4 20 4 24 0\" fill=\"none\" stroke=\"#F3B33D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "vampire:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M32 10c-9 2-15 8-15 15s6 12 15 14c-5-4-8-8-8-14s3-11 8-15z\" fill=\"#F3B33D\"/><path d=\"M30 26c3 3.4 4.4 5.6 4.4 8a4.4 4.4 0 01-8.8 0c0-2.4 1.4-4.6 4.4-8z\" fill=\"#0E5A52\"/><circle cx=\"37\" cy=\"13\" r=\"2\" fill=\"#0E5A52\"/></svg>",
    "witch:nova": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><circle cx=\"24\" cy=\"24\" r=\"10\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"3\"/><path d=\"M24 14l2.6 6.4 6.4 2.6-6.4 2.6L24 32l-2.6-6.4L15 23l6.4-2.6z\" fill=\"#F3B33D\"/><path d=\"M24 7v4M24 37v4M7 24h4M37 24h4M12 12l3 3M33 33l3 3M36 12l-3 3M15 33l-3 3\" stroke=\"#1C8A7D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>",
    "witch:sig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M12 38L30 18\" stroke=\"#C9891F\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M31 11l3 6 6.6.6-5 4.2 1.5 6.4L31 24.6 25.4 28l1.5-6.4-5-4.2 6.6-.6z\" fill=\"#F3B33D\"/><path d=\"M12 13l1.4 3 3 1.4-3 1.4L12 22l-1.4-3.2-3-1.4 3-1.4zM36 32l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z\" fill=\"#0E5A52\"/></svg>",
    "witch:ult": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M30 10c-8 2-13 8-13 15s5 12 13 14c-5-4-8-8-8-14s3-11 8-15z\" fill=\"#F3B33D\"/><path d=\"M35 12l2 4 4.4.4-3.4 2.8 1 4.4-4-2.4-3.8 2.4 1-4.4-3.4-2.8 4.4-.4z\" fill=\"#0E5A52\"/><path d=\"M20 36v7M20 36l6-1.6v6\" stroke=\"#0E5A52\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"18\" cy=\"43\" r=\"2\" fill=\"#0E5A52\"/><circle cx=\"24\" cy=\"40.4\" r=\"2\" fill=\"#0E5A52\"/></svg>",
    "witch:volley": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"48\" height=\"48\" role=\"img\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#FFF6E3\"/><rect x=\"2.75\" y=\"2.75\" width=\"42.5\" height=\"42.5\" rx=\"11.25\" fill=\"none\" stroke=\"#0E5A52\" stroke-width=\"2.5\"/><path d=\"M7 14c2-5 6-8 12-8\" fill=\"none\" stroke=\"#FFD45E\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M13 12l2 4 4.4.4-3.4 2.8 1 4.4L13 21.2 9.2 23.6l1-4.4L6.8 16.4 11.2 16z\" fill=\"#F3B33D\"/><path d=\"M25 19l2 4 4.4.4-3.4 2.8 1 4.4-4-2.4-3.8 2.4 1-4.4-3.4-2.8 4.4-.4z\" fill=\"#FFD45E\"/><path d=\"M36 28l1.6 3.2 3.6.4-2.8 2.2.8 3.6-3.2-2-3.2 2 .8-3.6-2.8-2.2 3.6-.4z\" fill=\"#0E5A52\"/><path d=\"M13 25v6M25 32v5M36 39v3\" stroke=\"#1C8A7D\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
  };
  var KEYS = Object.keys(ICONS);
  var DATA_PREFIX = 'data:image/svg+xml;charset=utf-8,';
  var _uriCache = {};

  function normClass(cls) { return CLASSES.indexOf(cls) >= 0 ? cls : null; }
  function normKind(kind) { return kind === 'ult' ? 'ult' : (kind === 'sig' ? 'sig' : String(kind || '')); }
  function svg(cls, kind) { var c = normClass(cls); if (!c) return null; var k = c + ':' + normKind(kind); return Object.prototype.hasOwnProperty.call(ICONS, k) ? ICONS[k] : null; }
  function has(cls, kind) { return !!svg(cls, kind); }
  function src(cls, kind) {
    var c = normClass(cls); if (!c) return null;
    var k = c + ':' + normKind(kind);
    if (!Object.prototype.hasOwnProperty.call(ICONS, k)) return null;
    if (!_uriCache[k]) _uriCache[k] = DATA_PREFIX + encodeURIComponent(ICONS[k]);
    return _uriCache[k];
  }
  function cssUrl(cls, kind) { var u = src(cls, kind); return u ? 'url("' + u + '")' : null; }
  function count() { return KEYS.length; }
  function scan() {
    var out = { total: KEYS.length, uniqueSvg: 0, byClass: {}, missing: [], duplicates: [] }, seen = {};
    for (var i = 0; i < KEYS.length; i++) { var s = ICONS[KEYS[i]]; if (!seen[s]) { seen[s] = []; out.uniqueSvg++; } seen[s].push(KEYS[i]); }
    for (var k in seen) if (seen[k].length > 1) out.duplicates.push(seen[k]);
    for (var c = 0; c < CLASSES.length; c++) { var cls = CLASSES[c]; out.byClass[cls] = 0; for (var j = 0; j < KINDS[cls].length; j++) { var kk = KINDS[cls][j]; if (has(cls, kk)) out.byClass[cls]++; else out.missing.push(cls + ':' + kk); } }
    return out;
  }
  /* 전수 감사 — v161 SVG 가 48슬롯을 0누락·0중복으로 덮고, 팔레트·뷰박스 계약을 지키는지 */
  function audit() {
    var allowed = {}; for (var p in PALETTE) allowed[PALETTE[p].toUpperCase()] = 1;
    var bad = [], svgs = {};
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i], s = ICONS[k];
      if (!/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48" width="48" height="48"/.test(s)) bad.push(k + ':viewBox');
      if (!/<rect [^>]*fill="#FFF6E3"/.test(s)) bad.push(k + ':frame');
      if (/<image|xlink:href|href=|url\(/.test(s)) bad.push(k + ':external');
      var hex = s.match(/#[0-9A-Fa-f]{6}/g) || []; for (var h = 0; h < hex.length; h++) if (!allowed[hex[h].toUpperCase()]) { bad.push(k + ':color ' + hex[h]); break; }
      if (svgs[s]) bad.push(k + ':dup ' + svgs[s]); svgs[s] = k;
    }
    var sc = scan();
    return { ok: bad.length === 0 && sc.missing.length === 0 && sc.duplicates.length === 0 && sc.uniqueSvg === sc.total && sc.total === 48, total: sc.total, uniqueSvg: sc.uniqueSvg, missing: sc.missing, duplicates: sc.duplicates, bad: bad };
  }

  var API = {
    version: VERSION, name: 'SkillIcons', PALETTE: PALETTE, CLASSES: CLASSES, KINDS: KINDS, KEYS: KEYS, ICONS: ICONS,
    count: count, has: has, svg: svg, src: src, cssUrl: cssUrl, scan: scan, audit: audit
  };
  D.V161SkillIcons = API;
  window.SkillIcons = API;
  window.CPL = D;

  /* ---- 기존 모듈 런타임 래핑 (무접촉): v105 스킬 교체 시트 아이콘도 SVG 로 ---- */
  try {
    var V5 = D.V105;
    if (V5 && typeof V5.poolFor === 'function' && !V5.poolFor._v161) {
      var _pool = V5.poolFor;
      V5.poolFor = function (cls) {
        var list = _pool.apply(this, arguments);
        try { for (var i = 0; i < list.length; i++) { var it = list[i]; var kind = it.kind || (it.id === 'sig' ? 'sig' : it.id); var u = src(cls, kind); if (u) it.icon = u; } } catch (e) {}
        return list;
      };
      V5.poolFor._v161 = 1; V5.poolFor.__v161orig = _pool;
    }
  } catch (e) {}
  /* ---- v143 HUD 즉시 반영 (로드 시점엔 이미 syncHud 가 PNG 로 칠해져 있음) ---- */
  try { if (D.V143S && typeof D.V143S.syncHud === 'function') D.V143S.syncHud(); } catch (e) {}
  try { if (typeof setTimeout === 'function') setTimeout(function () { try { if (D.V143S && D.V143S.syncHud) D.V143S.syncHud(); } catch (e) {} }, 60); } catch (e) {}
})(window.CPL);

;

/* ─── [10/10] petland-v163-village-life.js ─── */
/* 🏡 v163 병렬 3 — 살아있는 마을 생활감 (등불 · 산책 · 꽃잎/반딧불) — 독립 모듈
   ────────────────────────────────────────────────────────────────────────────────────────────
   "동물의 숲" 감성의 살아있는 마을! 기존 파일(petland-world.js · petland-v152-village-expand.js 등) 무수정 ·
   신규 독립 모듈 1개로만 구현한다(런타임 래핑: W.buildFieldScene · W.updateField · cpl:world).

   ■ v170(#44506) — "이상한 삿갓모자 쓴 npc 는 뭐야 … 다 날려버려. 그리고 npc 가 너무 없는데??? 상인이나 주민"
     · 임시 도형(원기둥 몸통 + 원뿔 삿갓모자) 주민 NPC 생성 코드를 **전량 삭제**했다.
     · 대신 레포의 KayKit CC0 3D 캐릭터 GLB(assets/heroes — knight · barbarian · mage · rogue_hooded · rogue)를
       SkeletonUtils.clone 으로 복제해 **마을 상인·주민 10명**을 배치한다:
         상인 5명(고정 자리) — 카페 바리스타 모카 · 장비 상인 무쇠 · 잡화 상인 루미 · 빵집 상인 밀리 · 펫 돌보미 하늘
         순찰·산책 5명 — 순찰 기사 아엘(광장 한 바퀴) · 주민 몽글이(카페 길) · 달이(호수 길) · 보리(마이홈 길) · 콩이(결투장 길)
       각자 Idle / Walking_A / Cheer / Interact 클립을 블렌드하고, 가끔 짧은 인사 말풍선을 띄운다.
     · GLB 는 world.js W.loadAll 이 이미 로드한 W.ASSETS.heroes 를 재사용(추가 다운로드 0), 없으면 자체 GLTFLoader 폴백.
       재질만 NPC 별로 복제(틴트)하고 지오메트리·텍스처는 공유 → GPU 자원 추가 최소. dispose 때 복제 재질·믹서만 해제.
     · 저사양(lowspec/quality/autoFps)에서는 그림자 캐스터 0 · 플레이어 30m 밖 NPC 는 렌더 제외(그룹 visible=false · 믹서 정지).

   ① 시간대 연동 마을 온기 조명 (window.VillageLife)
      · 하루 시간(D.game.time 0..1) → warmth 0(낮) ~ 1(한밤) 커브.
        해 질 녘(0.56)부터 등불이 서서히 켜지고, 0.86 이후~새벽 0.22 전에는 완전히 켜진다.
      · VillageExpand 가 만든 가로등·대문 등불 InstancedMesh(`VillageExpand_lamp`)의 **공유 재질 1개**의
        emissive 색을 따뜻한 호박색 #FFD080 으로, emissiveIntensity 를 시간대에 맞춰 한 번만 갱신한다
        (등불 50개라도 재질 값 갱신은 1회 · 드로우콜 추가 0).
      · 광장 가로등(Fd.lampMats · Fd.lampGlows)도 같은 호박색·같은 세기로 맞춘다(월드 업데이트 뒤에 적용).
      · PointLight 는 남발하지 않는다 — **2개 풀링**(LIGHT_POOL_SIZE=2)만 두고 플레이어와 가장 가까운
        등불 2곳으로 옮겨 다니며 밤에만 켠다. 낮엔 intensity 0 · visible=false → GPU 부하 최소.

   ② 마을 상인·주민/동네 펫 순찰 & 인사 루프
      · 안전 구역(r ≤ 46m) 안에서 상인·주민 10명(KayKit GLB) + 동네 펫 3마리(강아지·고양이·토끼)가
        상인은 제자리, 주민은 길·광장·마이홈 앞을 천천히 왕복/한 바퀴 산책한다 — 경로는 petland-world.js 의
        실제 흙길 좌표 + 마이홈 보도블록(광장 22m → 대문)을 그대로 쓴다. 모든 경유지·보행 좌표는 r ≤ 46m 로 클램프.
      · 경유지에 닿으면 인사 모션, 플레이어가 3.4m 안에 오면 소소한 환영 한 줄 말풍선
        (인라인 SVG 하트 + 한글 한 줄 · 기능성 폰트 기호/이모지 0).
      · 말풍선은 DOM 1개 풀(#v163vlLayer > #v163vlBubble)을 재사용 · 카메라 투영으로 머리 위에 표시.
      · **LayerLock 존중**: 모달·시트·미니게임·FunLoop 카드가 열려 있으면(v161 전역 잠금과 동일한 열림 상태
        목록) JS 판정 + 주입 CSS(:has 규칙) 이중으로 100% 숨김 · 문구도 비운다 → 유령 말풍선 0.
        모달이 열린 동안에는 인사 트리거 자체를 막는다(닫자마자 뒤늦게 튀어나오는 말풍선 0).

   ③ 마을 꽃잎/반딧불 로우폴리 앰비언스
      · 낮(dayAmt): 연분홍/크림 저폴리 꽃잎 18개가 천천히 흩날림 · 밤(warmth): 따뜻한 금빛 반딧불 16개 부유.
      · **InstancedMesh 1개(34 인스턴스) = 드로우콜 1콜** · 저폴리 8면 OctahedronGeometry 공용 1개 ·
        Sprite 0 · Plane/Ring 0 · 평면 Points 0 · 매 프레임 할당 0(GC 0 · Float/Object 재사용).
      · 꽃잎·반딧불은 플레이어 주변 반경 11m/10m 를 따라다니며, 마을 밖(r > 48m)으로 나가면 서서히 페이드아웃
        (히스테리시스 46/48m · 마을 안에서는 항상 켜짐).

   ④ 저사양/테마 호환
      · dispose() 가 생성한 지오메트리·재질·NPC 복제 재질·믹서를 전부 해제하고 그룹·DOM·주입 스타일을 제거한다 → 누수 0.
      · cpl:world(월드 테마 전환) · buildFieldScene(씬 재구축) 때 dispose → 재부착 · 통계 leak 0.
      · dt 0.05 클램프 · document.hidden 정지 · dt<=0 무시 · THREE/씬/문서 없음 조용히 스킵.

   ■ 공개 API — window.VillageLife (별칭 CPL.VillageLife)
     lightStateAt(time) / warmthAt(time)   순수 시간대 조명 커브
     isLayerLocked(doc)                    v161 LayerLock 열림 상태 판정(동일 목록)
     isInsideVillage(x, z)                 r ≤ 46m 안전 구역 판정
     attach(scene) · autoAttach() · dispose() · tick(dt) · boot() · install()
     walkersInfo() · bubbleInfo() · stats()
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
if (root.VillageLife && root.VillageLife.__v163) return;

var VERSION = 'v170-village-life-2';
var TAU = Math.PI * 2;
var LAMP_COLOR = 0xFFD080;          /* 따뜻한 호박색 온기 등불 */
var LAMP_COLOR_CSS = '#FFD080';
var LAMP_COLOR_DAY = 0xFFCF7A;      /* 낮의 은은한 기본 등불색(VillageExpand 기본값) */
var SAFE_RADIUS = 46;               /* 주민·펫 순찰 안전 구역 반경 (r ≤ 46m) */
var SAFE_EXIT = 48;                 /* 앰비언스 페이드아웃 히스테리시스 */
var PETAL_COUNT = 18;
var FIREFLY_COUNT = 16;
var AMBIENCE_COUNT = PETAL_COUNT + FIREFLY_COUNT;
var LIGHT_POOL_SIZE = 2;            /* 풀링 PointLight 최대 2개 (남발 금지) */
var GREET_RADIUS = 3.4;
var GREET_COOLDOWN = 14;
var BUBBLE_TIME = 2.9;
var BUBBLE_GAP = 2.0;
var PETAL_RADIUS = 11;
var FIREFLY_RADIUS = 10;
var SEED = 163163;
var NPC_CULL_DIST = 30;             /* v170: 플레이어 30m 밖 NPC 는 렌더·믹서 제외 (저사양 60fps) */

/* v161 전역 레이어 잠금(style-v161-layer-lock.css)과 동일한 열림 상태 목록 */
var LOCK_SELECTORS = [
  '.v9-modal.open', '.v9-modal[aria-hidden="false"]', '.v96-modal.open', '.sheet.open', '.modal.open',
  '.mh-modal.on', '[data-modal-open="1"]', '#arcadeHubModal.open', '#arcadePlay.show', '#arcadeResult.show',
  '#arenaUI.show', '#svDraft.on', '#svChest.show', '#hudMenu.open', '#chatDrawer.open', '#creatorScr.open',
  '#menuDrawer.open', '#drawer.open', '#shopPanel.open', '#dialog.open', '#v105SkillSheet.open',
  '#v143SkillSheet.open', '#aquaEggModal.open', '#aquaRoomModal.open', '#dgMapPanel.open',
  '#cplArcadePark', '#cplRetOverlay'
];
var LOCK_BODY_CLASSES = ['v152-fl-open'];
/* v167: 마을(field) 밖 모드 — 던전·오락실·카페·결투장·타이틀. 이 상태에서는 산책 말풍선을 100% 숨김·일시정지한다.
   (petland.js setMode 가 body 에 mode-* 클래스를 토글한다 — 실제 클래스명 실측 확인) */
var NON_FIELD_BODY_CLASSES = ['mode-dungeon', 'mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot'];

/* 외곽 대문 6곳 (petland-v152-village-expand.js OUTER_GATE_DEG · 반지름 47.2m) — 대문 등불 위치 폴백 */
var OUTER_GATE_DEG = [270, 14, 82, 187, 208, 300];
var OUTER_FENCE_R = 47.2;

/* 흙길 좌표 (petland-world.js curvePath 실측) + 마이홈 보도블록(광장 22m → 대문) */
var ROAD_CAFE = [[-0.5, 3.4], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-12.3, -4.9]];
var ROAD_POND = [[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-27.4, 22.2]];
var ROAD_TRAIL = [[-5.5, 9], [-8.5, 11.7], [-11.5, 14.5], [-14.8, 16.3]];
var ROAD_ARENA = [[2.6, 3.1], [6, 2.8], [10, 3.9], [13.8, 4.6]];
var PLAZA_CENTER = [0, -1.0];
var PLAZA_RING_R = 9.6;

/* v170(#44506): KayKit CC0 3D 캐릭터 GLB — world.js W.loadAll 의 W.ASSETS.heroes 키와 1:1 (추가 다운로드 0) */
var HERO_FILES = {
  knight: 'assets/heroes/knight.glb',
  barbarian: 'assets/heroes/barbarian.glb',
  mage: 'assets/heroes/mage.glb',
  rogue: 'assets/heroes/rogue_hooded.glb',
  ranger: 'assets/heroes/rogue.glb'
};
var NPC_MODELS = ['knight', 'barbarian', 'mage', 'rogue', 'ranger'];
var NPC_CLIPS = ['Idle', 'Walking_A', 'Walking_B', 'Cheer', 'Interact'];

/* v170(#44506): 마을 상인·주민 10명 (KayKit GLB) + 동네 펫 3마리.
   · 상인 5명 = fixed(고정 자리·yaw) · 순찰 기사 + 산책 주민 4명 = route 산책
   · 모델 5종을 각 2명씩 나눠 쓰고 틴트로 구분한다 (knight×2 · barbarian×2 · mage×2 · rogue×2 · ranger×2) */
var WALKER_DEFS = [
  { id: 'villager-1', kind: 'villager', role: '카페 바리스타', name: '모카', model: 'rogue',     tint: 0xC98B5E, height: 1.34, fixed: { x: -12.6, z: -3.2, yaw: 1.15 }, pause: 2.2 },
  { id: 'villager-2', kind: 'villager', role: '장비 상인',     name: '무쇠', model: 'barbarian', tint: 0xD9663F, height: 1.42, fixed: { x: 10.9,  z: 5.6,  yaw: -2.4 }, pause: 2.4 },
  { id: 'villager-3', kind: 'villager', role: '잡화 상인',     name: '루미', model: 'mage',      tint: 0x8FD3FF, height: 1.36, fixed: { x: -5.2,  z: 9.4,  yaw: 2.44 }, pause: 2.5 },
  { id: 'villager-4', kind: 'villager', role: '빵집 상인',     name: '밀리', model: 'ranger',    tint: 0xFFC46B, height: 1.33, fixed: { x: 5.2,   z: 9.4,  yaw: -2.44 }, pause: 2.3 },
  { id: 'villager-5', kind: 'villager', role: '펫 돌보미',     name: '하늘', model: 'rogue',     tint: 0x7FE08A, height: 1.35, fixed: { x: 4.9,   z: 0.3,  yaw: -1.9 }, pause: 2.1 },
  { id: 'villager-6', kind: 'villager', role: '순찰 기사',     name: '아엘', model: 'knight',    tint: null,     height: 1.45, route: 'plaza', speed: 1.30, pause: 2.6, loop: true },
  { id: 'villager-7', kind: 'villager', role: '마을 주민', slot: 0, model: 'mage',      tint: 0xC8A2FF, height: 1.36, route: 'cafe',  speed: 1.15, pause: 2.8, loop: false },
  { id: 'villager-8', kind: 'villager', role: '마을 주민', slot: 1, model: 'ranger',    tint: 0xF29A6B, height: 1.33, route: 'pond',  speed: 1.10, pause: 3.0, loop: false },
  { id: 'villager-9', kind: 'villager', role: '마을 주민', slot: 2, model: 'barbarian', tint: 0x8FCF8A, height: 1.42, route: 'home',  speed: 1.20, pause: 3.2, loop: false },
  { id: 'villager-10', kind: 'villager', role: '마을 주민', slot: 3, model: 'knight',   tint: 0xFFD45E, height: 1.45, route: 'arena', speed: 1.25, pause: 2.6, loop: false },
  /* v171(44593): 동물의 숲처럼 차분한 산책 — 1.1~1.8 m/s · 도착하면 2~5초 쉬어 간다 */
  { id: 'pet-1', kind: 'pet', pet: 'dog',   name: '초코', route: 'plaza', speed: 1.50, pause: 2.0, loop: true },
  { id: 'pet-2', kind: 'pet', pet: 'cat',   name: '루나', route: 'trail', speed: 1.35, pause: 2.2, loop: false },
  { id: 'pet-3', kind: 'pet', pet: 'bunny', name: '솜이', route: 'arena', speed: 1.65, pause: 2.0, loop: false }
];
var DEFAULT_VILLAGERS = ['몽글이', '달이', '보리', '콩이'];
var GREET_LINES = {
  villager: ['어서 오세요! 마을에 온 걸 환영해요', '안녕하세요! 좋은 하루 보내세요', '산책하기 딱 좋은 날이에요', '우리 집에도 놀러 오세요!'],
  dog: ['멍멍! 반가워요!', '같이 산책해요, 멍멍!'],
  cat: ['냐옹~ 안녕하세요', '햇살이 좋네요, 냐옹'],
  bunny: ['깡총! 반가워요', '함께 걸어요, 깡총!']
};

/* ================================================================ 0) 순수 헬퍼 */
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function wrap01(t) { t = +t; if (!isFinite(t)) t = 0; t = t % 1; return t < 0 ? t + 1 : t; }
function makeRng(seed) {
  var s = (seed >>> 0) || 1;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function smooth01(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
function isLowSpec() {
  try {
    var W = D.W || null;
    if (!W) return false;
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (W.fxPoolScale != null && W.fxPoolScale <= 0.5) return true;
  } catch (e) {}
  return false;
}

/* 하루 시간 → 등불 온기(0 낮 ~ 1 한밤). 해 질 녘(0.56)부터 켜지고 새벽 0.22 에 꺼진다. */
function warmthAt(time) {
  var t = wrap01(time);
  if (t >= 0.86 || t < 0.08) return 1;
  if (t >= 0.56 && t < 0.86) return smooth01((t - 0.56) / 0.30);
  if (t >= 0.08 && t < 0.22) return 1 - smooth01((t - 0.08) / 0.14);
  return 0;
}
/* petland-world.js 와 동일한 밤 커브 (참고·통계용) */
function nightAmtAt(time) {
  var t = wrap01(time);
  if (t >= 0.86 || t < 0.08) return 1;
  if (t >= 0.58 && t < 0.86) return smooth01((t - 0.58) / 0.28);
  if (t >= 0.08 && t < 0.20) return 1 - smooth01((t - 0.08) / 0.12);
  return 0;
}
/* 순수 시간대 조명 상태 — 테스트·조회용 */
function lightStateAt(time) {
  var t = wrap01(time);
  var warmth = warmthAt(t);
  var phase = warmth < 0.12 ? 'day' : (warmth > 0.72 ? 'night' : 'dusk');
  return {
    time: t, phase: phase, warmth: +warmth.toFixed(4),
    nightAmt: +nightAmtAt(t).toFixed(4), dayAmt: +(1 - warmth).toFixed(4),
    lampColor: LAMP_COLOR, lampColorCss: LAMP_COLOR_CSS,
    lampIntensity: +(lerp(0.50, 2.05, warmth)).toFixed(3),
    glowOpacity: +(lerp(0.05, 0.62, warmth)).toFixed(3),
    poolIntensity: +(warmth * 1.25).toFixed(3),
    petalAlpha: +(1 - warmth).toFixed(3),
    fireflyAlpha: +warmth.toFixed(3)
  };
}
function isLayerLocked(doc) {
  doc = doc || root.document;
  if (!doc || typeof doc.querySelector !== 'function') return false;
  try {
    var body = doc.body;
    if (body && body.classList) for (var b = 0; b < LOCK_BODY_CLASSES.length; b++) if (body.classList.contains(LOCK_BODY_CLASSES[b])) return true;
    for (var i = 0; i < LOCK_SELECTORS.length; i++) if (doc.querySelector(LOCK_SELECTORS[i])) return true;
  } catch (e) {}
  return false;
}
/* v167: 필드(field)가 아닌 모드인가 — D.app.mode 우선 + body.mode-* 클래스 이중 판정.
   둘 다 아무것도 없으면(단위 테스트·초기 부트) 필드로 간주해 기존 동작을 보존한다. */
function isNonFieldMode(doc) {
  try {
    var app = D.app;
    if (app && typeof app.mode === 'string' && app.mode && app.mode !== 'field') return true;
    doc = doc || root.document;
    var body = doc && doc.body;
    if (body && body.classList) for (var i = 0; i < NON_FIELD_BODY_CLASSES.length; i++) if (body.classList.contains(NON_FIELD_BODY_CLASSES[i])) return true;
  } catch (e) {}
  return false;
}
function isInsideVillage(x, z) {
  var dx = +x, dz = +z; if (!isFinite(dx) || !isFinite(dz)) return false;
  return Math.hypot(dx, dz) <= SAFE_RADIUS;
}

/* ================================================================ 1) 상태 */
function newOwned() { return { geos: [], mats: [], npcMats: [] }; }
var state = {
  booted: false, built: false, scene: null, group: null,
  walkers: [], routes: null, assets: null, amb: null,
  bubble: null, layer: null, styleEl: null,
  lamps: [], lampMesh: null, lampMat: null, pool: [], poolSlots: null, modeObs: null,
  owned: newOwned(),
  t: 0, ambFade: 0, insideVillage: true, lastBubbleT: -1e9,
  light: null, locked: false, active: true,
  projV: null, tmpMat: null,
  lastPetalScale: 0, lastFireflyScale: 0, lampIntensityNow: 0, poolActive: 0,
  buildSeq: 0, npcsLoaded: 0,
  stats: { createdGeos: 0, disposedGeos: 0, createdMats: 0, disposedMats: 0, disposeCalls: 0, rebuilds: 0, ticks: 0, greets: 0, bubblesShown: 0, lockHides: 0 }
};
var W = null;
function world() { try { W = D.W || (D.W = {}); return W; } catch (e) { W = {}; return W; } }
world();

function currentTime() {
  try { if (D.game && typeof D.game.time === 'number' && isFinite(D.game.time)) return D.game.time; } catch (e) {}
  try { var Fd = D.W && D.W.field; if (Fd && typeof Fd.lastTime === 'number') return Fd.lastTime; } catch (e) {}
  return 0.35;
}
function trackGeo(g) { if (g) { state.owned.geos.push(g); state.stats.createdGeos++; } return g; }
function trackMat(m) { if (m) { state.owned.mats.push(m); state.stats.createdMats++; } return m; }
function trackNpcMat(m) { if (m) state.owned.npcMats.push(m); return m; }

/* ================================================================ 2) 경로 (전부 r ≤ 46m) */
function clampRoute(route) {
  var out = [];
  for (var i = 0; i < route.length; i++) {
    var x = +route[i][0], z = +route[i][1];
    var r = Math.hypot(x, z);
    if (r > SAFE_RADIUS) { x = x / r * SAFE_RADIUS; z = z / r * SAFE_RADIUS; }
    out.push([+x.toFixed(3), +z.toFixed(3)]);
  }
  return out;
}
function homeRoute() {
  /* 마이홈 앞 산책 — 보도블록이 깔린 광장 22m 고리 → 주민 집 대문 앞(방사형) */
  var gate = null;
  try {
    var VE = root.VillageExpand || D.VillageExpand;
    if (VE && VE.plots && VE.plots.length) {
      var best = null, fallback = null;
      for (var i = 0; i < VE.plots.length; i++) {
        var pl = VE.plots[i]; if (!pl || !pl.gate) continue;
        var gr0 = Math.hypot(pl.gate.x, pl.gate.z);
        if (gr0 < 24.5) continue;                     /* 보도블록은 대문 반지름 > 23 일 때만 깔린다 */
        if (!fallback) fallback = pl;
        if (pl.resident && pl.resident.kind === 'villager') { best = pl; break; }
      }
      var chosen = best || fallback;
      if (chosen) gate = { x: +chosen.gate.x, z: +chosen.gate.z };
    }
  } catch (e) {}
  if (!gate) {                                        /* 폴백 = 해님 언덕 옆 꽃바람 언덕(15, 26) 대문 (13.48, 23.36) */
    var gr1 = Math.hypot(15, 26); gate = { x: 15 - 15 / gr1 * 3.05, z: 26 - 26 / gr1 * 3.05 };
  }
  var gr = Math.hypot(gate.x, gate.z) || 1; var ux = gate.x / gr, uz = gate.z / gr;
  var endR = Math.max(23.2, gr - 1.5);               /* 대문 앞 1.5m (울타리 밖) */
  var startR = 20.4, midR = startR + (endR - startR) * 0.5;
  return clampRoute([[ux * startR, uz * startR], [ux * midR, uz * midR], [ux * endR, uz * endR]]);
}
function plazaRing() {
  var pts = [];
  for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + 0.35; pts.push([PLAZA_CENTER[0] + Math.cos(a) * PLAZA_RING_R, PLAZA_CENTER[1] + Math.sin(a) * PLAZA_RING_R]); }
  return clampRoute(pts);
}
function buildRoutes() {
  var out = {
    cafe: clampRoute(ROAD_CAFE), pond: clampRoute(ROAD_POND), trail: clampRoute(ROAD_TRAIL),
    arena: clampRoute(ROAD_ARENA), plaza: plazaRing(), home: homeRoute()
  };
  state.routes = out;
  return out;
}

/* ================================================================ 3) 로우폴리 동네 펫 메시 (공유 지오메트리/재질) — 주민은 KayKit GLB */
function createAssets(T) {
  var A = { geo: {}, mat: {} };
  /* v170(#44506): 원기둥 몸통·구 머리·원뿔 삿갓(hat)·팔 막대 임시 도형 주민 = 전량 삭제. 펫만 로우폴리 유지 */
  A.geo.petBody = trackGeo(new T.SphereGeometry(0.26, 7, 5));
  A.geo.petHead = trackGeo(new T.SphereGeometry(0.20, 7, 5));
  A.geo.ear = trackGeo(new T.ConeGeometry(0.09, 0.20, 4));
  A.geo.tail = trackGeo(new T.ConeGeometry(0.085, 0.28, 5));
  var dark = 0x3A2E28;
  var petCol = { dog: 0xC9975B, cat: 0xF2E6D8, bunny: 0xF3ECE2 }, petEar = { dog: 0x8F6238, cat: 0xE2B9C6, bunny: 0xF7D7E2 };
  function lam(c) { return trackMat(new T.MeshLambertMaterial({ color: c, flatShading: true })); }
  A.mat.dark = lam(dark);
  A.mat.pet = {}; A.mat.petEar = {};
  for (var k in petCol) { A.mat.pet[k] = lam(petCol[k]); A.mat.petEar[k] = lam(petEar[k]); }
  return A;
}
function addMesh(T, parent, geo, mat, x, y, z) {
  var m = new T.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true; m.receiveShadow = false;
  parent.add(m); return m;
}
function makePet(T, A, kind, name) {
  var g = new T.Group(); g.name = 'VillageLife_pet_' + kind;
  var body = addMesh(T, g, A.geo.petBody, A.mat.pet[kind], 0, 0.32, 0); body.scale.set(1.05, 0.92, 1.22);
  var head = addMesh(T, g, A.geo.petHead, A.mat.pet[kind], 0, 0.54, 0.20);
  var earL = addMesh(T, g, A.geo.ear, A.mat.petEar[kind], -0.11, 0.70, 0.17); earL.rotation.z = 0.28;
  var earR = addMesh(T, g, A.geo.ear, A.mat.petEar[kind], 0.11, 0.70, 0.17); earR.rotation.z = -0.28;
  var tail = addMesh(T, g, A.geo.tail, A.mat.pet[kind], 0, 0.40, -0.30); tail.rotation.x = -0.9;
  var nose = addMesh(T, g, A.geo.ear, A.mat.dark, 0, 0.52, 0.39); nose.scale.set(0.45, 0.3, 0.45); nose.rotation.x = Math.PI;
  g.userData = { walkerId: 'pet-' + kind, kind: 'pet', pet: kind, name: name };
  return { group: g, kinds: { pet: kind }, parts: { body: body, head: head, earL: earL, earR: earR, tail: tail }, tail: tail, headY: 0.92 };
}

/* ================================================================ 3b) KayKit GLB 상인/주민 (v170 #44506) */
var heroGltfCache = null, heroGltfPending = null, heroLoader = null;

function findHeroGltf(key) {
  try {
    var A = D.W && D.W.ASSETS;
    if (A && A.heroes && A.heroes[key]) return A.heroes[key];
  } catch (e) {}
  if (heroGltfCache && heroGltfCache[key]) return heroGltfCache[key];
  return null;
}
function finishHeroGltf(key, gltf) {
  if (!heroGltfCache) heroGltfCache = {};
  heroGltfCache[key] = gltf;
  var q = heroGltfPending && heroGltfPending[key];
  if (!q) return;
  heroGltfPending[key] = null;
  for (var i = 0; i < q.cbs.length; i++) { try { q.cbs[i](gltf); } catch (e) {} }
}
/* world.js W.loadAll 이 이미 로드한 W.ASSETS.heroes 를 우선 재사용(다운로드 0).
   아직 로드 중이면 잠시 기다렸다가, 끝내 없으면 자체 GLTFLoader 로 1회 폴백 로드. */
function requestHeroGltf(key, cb) {
  var g = findHeroGltf(key);
  if (g) { cb(g); return true; }
  if (!heroGltfPending) heroGltfPending = {};
  var q = heroGltfPending[key];
  if (!q) q = heroGltfPending[key] = { cbs: [], started: false, tries: 0 };
  q.cbs.push(cb);
  if (q.started) return false;
  var tryStart = function () {
    if (findHeroGltf(key)) { finishHeroGltf(key, findHeroGltf(key)); return; }
    var T = root.THREE;
    var A = D.W && D.W.ASSETS;
    var worldOwns = !!(A && A.heroes);
    if (worldOwns && q.tries < 12 && typeof root.setTimeout === 'function') {
      q.tries++;
      root.setTimeout(tryStart, 350);
      return;
    }
    if (!T || typeof T.GLTFLoader !== 'function' || !HERO_FILES[key]) return;
    q.started = true;
    try {
      if (!heroLoader) heroLoader = new T.GLTFLoader();
      heroLoader.load(HERO_FILES[key], function (gltf) { finishHeroGltf(key, gltf); }, undefined, function () { q.started = false; });
    } catch (e) { q.started = false; }
  };
  tryStart();
  return false;
}
function playNpcClip(npc, name, ts) {
  if (!npc || !npc.mixer || !npc.acts) return false;
  var next = npc.acts[name] || npc.acts.Idle;
  if (!next) return false;
  var key = npc.acts[name] ? name : 'Idle';
  if (npc.cur === key) {
    if (ts) { try { next.timeScale = ts; } catch (e) {} }
    return true;
  }
  var prev = npc.cur ? npc.acts[npc.cur] : null;
  try {
    next.reset();
    next.timeScale = ts || 1;
    if (prev && typeof prev.isRunning === 'function' && prev.isRunning()) {
      next.play();
      if (typeof next.crossFadeFrom === 'function') next.crossFadeFrom(prev, 0.18, false); else prev.stop();
    } else {
      next.play();
      if (typeof next.fadeIn === 'function') next.fadeIn(0.15);
    }
  } catch (e) {}
  npc.cur = key;
  return true;
}
/* KayKit GLB 복제 → 키 정규화 · 재질 복제(틴트·환경광) · 셰도우 · AnimationMixer 클립 준비 */
function buildNpcVisual(T, gltf, def) {
  if (!gltf || !gltf.scene) return null;
  var skel = T.SkeletonUtils;
  var model = null;
  try {
    model = (skel && typeof skel.clone === 'function') ? skel.clone(gltf.scene) : (typeof gltf.scene.clone === 'function' ? gltf.scene.clone(true) : null);
  } catch (e) { model = null; }
  if (!model) return null;
  var targetH = def.height || 1.36;
  try {
    model.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(model);
    var rawH = Math.max(0.01, box.max.y - box.min.y);
    var sc = targetH / rawH;
    model.scale.setScalar(sc);
    model.position.y = -box.min.y * sc;
  } catch (e) { try { model.scale.setScalar(0.6); } catch (e2) {} }
  var low = isLowSpec();
  var tintCol = null;
  if (def.tint != null && typeof T.Color === 'function') { try { tintCol = new T.Color(def.tint); } catch (e) { tintCol = null; } }
  var ownedMats = [];
  var setupMat = function (src) {
    if (!src) return src;
    var mm = (typeof src.clone === 'function') ? src.clone() : src;
    if (!mm) return mm;
    mm.userData = mm.userData || {};
    if (mm.envMapIntensity != null) mm.envMapIntensity = 0.55;
    if (tintCol && mm.color && typeof mm.color.lerp === 'function') mm.color.lerp(tintCol, mm.map ? 0.55 : 0.42);
    trackNpcMat(mm); ownedMats.push(mm);
    return mm;
  };
  try {
    model.traverse(function (o) {
      if (!(o.isMesh || o.isSkinnedMesh)) return;
      o.castShadow = !low; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) {
        if (Object.prototype.toString.call(o.material) === '[object Array]') {
          var arr = [];
          for (var mi = 0; mi < o.material.length; mi++) arr.push(setupMat(o.material[mi]));
          o.material = arr;
        } else o.material = setupMat(o.material);
      }
    });
  } catch (e) {}
  var npc = { model: model, mixer: null, acts: {}, cur: '', mats: ownedMats, def: def };
  try {
    if (typeof T.AnimationMixer === 'function' && gltf.animations && gltf.animations.length) {
      var mixer = new T.AnimationMixer(model);
      var byName = {};
      for (var i = 0; i < gltf.animations.length; i++) { var c = gltf.animations[i]; if (c && c.name) byName[c.name] = c; }
      for (var k = 0; k < NPC_CLIPS.length; k++) if (byName[NPC_CLIPS[k]]) npc.acts[NPC_CLIPS[k]] = mixer.clipAction(byName[NPC_CLIPS[k]]);
      npc.mixer = mixer;
    }
  } catch (e) { npc.mixer = null; }
  return npc;
}
function makeNpcHolder(T, def, name) {
  var g = new T.Group(); g.name = 'VillageLife_npc_' + def.id;
  g.userData = { walkerId: def.id, kind: 'villager', role: def.role || '마을 주민', name: name, model: def.model || 'knight' };
  return { group: g, kinds: { villager: true }, parts: {}, tail: null, headY: 1.78, npc: null };
}
function attachNpcModel(T, w, def, seq) {
  var apply = function (gltf) {
    if (!state.built || state.buildSeq !== seq || !w.group) return;
    try {
      var npc = buildNpcVisual(T, gltf, def);
      if (!npc) return;
      w.npc = npc;
      w.group.add(npc.model);
      playNpcClip(npc, 'Idle', 1);
      state.npcsLoaded++;
    } catch (e) {}
  };
  try { requestHeroGltf(def.model || 'knight', apply); } catch (e) {}
}
function villagerName(slot) {
  try {
    var VE = root.VillageExpand || D.VillageExpand;
    if (VE && VE.villagers && VE.villagers[slot] && VE.villagers[slot].name) return String(VE.villagers[slot].name);
  } catch (e) {}
  return DEFAULT_VILLAGERS[slot % DEFAULT_VILLAGERS.length];
}
function createWalkers(T, A, routes) {
  var list = [], vIdx = 0;
  for (var i = 0; i < WALKER_DEFS.length; i++) {
    var def = WALKER_DEFS[i];
    var name, built, route = null;
    if (def.kind === 'villager') {
      name = def.name || villagerName(def.slot != null ? def.slot : vIdx);
      built = makeNpcHolder(T, def, name);
      if (!def.fixed) {
        route = routes[def.route] || routes.plaza;
        if (!route || route.length < 2) route = routes.plaza;
      }
      vIdx++;
    } else {
      name = def.name; built = makePet(T, A, def.pet, name);
      route = routes[def.route] || routes.plaza; if (!route || route.length < 2) continue;
    }
    var fx = def.fixed ? def.fixed.x : (route ? route[0][0] : 0);
    var fz = def.fixed ? def.fixed.z : (route ? route[0][1] : 0);
    var fyaw = def.fixed ? def.fixed.yaw : (route && route.length > 1 ? Math.atan2(route[1][0] - route[0][0], route[1][1] - route[0][1]) : 0);
    var w = {
      id: def.id, def: def, kind: def.kind, role: def.role || (def.kind === 'pet' ? '동네 펫' : '마을 주민'),
      pet: def.pet || null, name: name, model: def.model || null, fixed: def.fixed ? { x: def.fixed.x, z: def.fixed.z, yaw: def.fixed.yaw } : null,
      route: route, loop: !!def.loop, speed: def.speed || 0, pause: def.pause || 2.5,
      x: fx, z: fz, yaw: fyaw, wp: route ? (1 % route.length) : 0, dir: 1,
      waitT: 0, greetT: 0, greetCd: (i * 1.3) % 3, greetCount: 0, lineIdx: i % 2,
      emoteT: 0, emoteCd: 3.2 + (i % 5) * 1.7,
      walkPhase: i * 1.7, group: built.group, parts: built.parts, tail: built.tail, headY: built.headY, npc: null
    };
    built.group.position.set(w.x, 0, w.z);
    built.group.rotation.y = w.yaw;
    list.push(w);
  }
  return list;
}

/* ================================================================ 4) 꽃잎/반딧불 — InstancedMesh 1콜 */
function createAmbience(T) {
  var geo = trackGeo(new T.OctahedronGeometry(1, 0));          /* 저폴리 8면 — 꽃잎·반딧불 공용 1지오메트리 */
  var mat = trackMat(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
  var mesh = new T.InstancedMesh(geo, mat, AMBIENCE_COUNT);
  mesh.name = 'VillageLife_ambience';
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.visible = false;
  var dummy = new T.Object3D();
  var col = new T.Color();
  var petalCols = [0xFFC6D9, 0xFFF1D6, 0xFFD9E6, 0xFFE7C9], fireCols = [0xFFD86B, 0xFFE9A8, 0xFFD080];
  var i;
  for (i = 0; i < PETAL_COUNT; i++) { col.setHex(petalCols[i % petalCols.length]); mesh.setColorAt(i, col); }
  for (i = 0; i < FIREFLY_COUNT; i++) { col.setHex(fireCols[i % fireCols.length]); mesh.setColorAt(PETAL_COUNT + i, col); }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  var rng = makeRng(SEED);
  var petals = [], fireflies = [];
  for (i = 0; i < PETAL_COUNT; i++) {
    petals.push({
      rx: (rng() * 2 - 1) * PETAL_RADIUS * 0.85, rz: (rng() * 2 - 1) * PETAL_RADIUS * 0.85,
      y: 0.4 + rng() * 3.8, vy: 0.26 + rng() * 0.22, ph: rng() * TAU, spin: rng() * TAU,
      spinV: 0.8 + rng() * 1.4, size: 0.07 + rng() * 0.045, sway: 0.6 + rng() * 0.7
    });
  }
  for (i = 0; i < FIREFLY_COUNT; i++) {
    fireflies.push({
      rx: (rng() * 2 - 1) * FIREFLY_RADIUS * 0.85, rz: (rng() * 2 - 1) * FIREFLY_RADIUS * 0.85,
      y: 0.5 + rng() * 1.3, ph: rng() * TAU, A: 0.9 + rng() * 1.1,
      sx: 0.45 + rng() * 0.5, sz: 0.4 + rng() * 0.5, sy: 0.9 + rng() * 0.8, size: 0.045 + rng() * 0.03
    });
  }
  return { mesh: mesh, geo: geo, mat: mat, dummy: dummy, col: col, petals: petals, fireflies: fireflies, rng: rng, writes: 0 };
}
function updateAmbience(dt, t, st, player, inside) {
  var amb = state.amb; if (!amb) return;
  /* 마을 안 = 1 · 마을 밖(r>48) = 0 — 부드러운 페이드 */
  var target = inside ? 1 : 0;
  state.ambFade += (target - state.ambFade) * Math.min(1, dt * 3.2);
  if (state.ambFade < 0.005) state.ambFade = 0;
  var fade = state.ambFade;
  amb.mat.opacity = 0.95 * fade;
  amb.mesh.visible = fade > 0.01;
  if (fade <= 0.01) { state.lastPetalScale = 0; state.lastFireflyScale = 0; return; }
  var dayAmt = (st ? st.dayAmt : 1) * fade, nightAmt = (st ? st.warmth : 0) * fade;
  var d = amb.dummy, px = player.x || 0, pz = player.z || 0, i;
  for (i = 0; i < PETAL_COUNT; i++) {
    var p = amb.petals[i];
    p.y -= p.vy * dt; p.spin += p.spinV * dt;
    if (p.y < 0.1) { p.y = 2.6 + amb.rng() * 1.9; p.rx = (amb.rng() * 2 - 1) * PETAL_RADIUS * 0.85; p.rz = (amb.rng() * 2 - 1) * PETAL_RADIUS * 0.85; }
    var wx = px + p.rx + Math.sin(t * 0.55 + p.ph) * p.sway * 1.4;
    var wz = pz + p.rz + Math.cos(t * 0.47 + p.ph * 1.3) * p.sway * 1.4;
    var wy = p.y + Math.sin(t * 1.2 + p.ph) * 0.10;
    var s = p.size * dayAmt;
    d.position.set(wx, wy, wz); d.rotation.set(p.spin * 0.8, p.spin, p.spin * 0.5); d.scale.set(s * 1.25, s * 0.32, s);
    d.updateMatrix(); amb.mesh.setMatrixAt(i, d.matrix);
  }
  for (i = 0; i < FIREFLY_COUNT; i++) {
    var f = amb.fireflies[i];
    var fx = px + f.rx + Math.sin(t * f.sx + f.ph) * f.A;
    var fz = pz + f.rz + Math.cos(t * f.sz + f.ph * 1.7) * f.A;
    var fy = f.y + Math.sin(t * f.sy + f.ph) * 0.32;
    var fs = f.size * nightAmt * (0.68 + 0.32 * Math.sin(t * 3.1 + f.ph));
    d.position.set(fx, fy, fz); d.rotation.set(0.4 + t * 0.6 + f.ph, t * 0.9 + f.ph, 0); d.scale.set(fs, fs, fs);
    d.updateMatrix(); amb.mesh.setMatrixAt(PETAL_COUNT + i, d.matrix);
  }
  amb.mesh.instanceMatrix.needsUpdate = true;
  amb.writes++;
  state.lastPetalScale = dayAmt; state.lastFireflyScale = nightAmt;
}

/* ================================================================ 5) 온기 조명 — 공유 emissiveIntensity + 등불 2개 풀링 */
function fallbackLamps() {
  var raw = [[-6.5, 2.66, 4.5], [6.5, 2.66, 4.5], [-6.5, 2.72, -4.2], [6.5, 2.72, -4.2]]; /* 광장 가로등 4 */
  for (var i = 0; i < OUTER_GATE_DEG.length; i++) {
    var a = OUTER_GATE_DEG[i] * Math.PI / 180;
    raw.push([Math.cos(a) * OUTER_FENCE_R, 2.92, Math.sin(a) * OUTER_FENCE_R]);            /* 대문 등불 6 */
  }
  var list = [];
  for (var k = 0; k < raw.length; k++) list.push({ x: raw[k][0], y: raw[k][1], z: raw[k][2] });
  return list;
}
function findVillageLamps(scene, T) {
  state.lamps = []; state.lampMesh = null; state.lampMat = null;
  var found = null;
  try { scene.traverse(function (o) { if (!found && o && o.isInstancedMesh && o.name === 'VillageExpand_lamp') found = o; }); } catch (e) {}
  if (found && found.count > 0 && typeof found.getMatrixAt === 'function' && typeof T.Matrix4 === 'function') {
    try {
      var m = new T.Matrix4(), arr = [];
      for (var i = 0; i < found.count; i++) {
        found.getMatrixAt(i, m); var e = m.elements;
        var x = e[12], y = e[13], z = e[14];
        if (isFinite(x) && isFinite(y) && isFinite(z)) arr.push({ x: x, y: y, z: z });
      }
      if (arr.length) { state.lamps = arr; state.lampMesh = found; state.lampMat = found.material; return arr.length; }
    } catch (err) {}
  }
  state.lamps = fallbackLamps();
  return -1;
}
/* v171(44579): 풀링 등불 안정화 상수 — 기존에는 매 프레임 최근접 2곳을 다시 골라 등불 사이를 달릴 때
   빛이 순간이동 · 껐다 켜지며(swapping/popping) 화면이 번쩍였다.
   · 교체는 새 등불이 지금 등불보다 4m 넘게 가까울 때만, 꺼진(level <= 0.02) 뒤에만 한다
   · intensity 는 level(0..1) 로 부드럽게 수렴(약 0.4초)
   · 현재 등불이 18m 넘게 멀어졌다면(카메라 뒤로 한참 빠지거나 순간이동·맵 워프) 조명이 이미 화면 밖 → 페이드 없이 즉시 교체(팝 0) */
var POOL_SWAP_MARGIN = 4.0, POOL_OUT_RANGE = 18.0, POOL_FADE_RATE = 10;
function applyLighting(st, t, player, dt) {
  var Fd = (D.W && D.W.field) || null;
  /* 공유 emissiveIntensity — 마을의 모든 등불(가로등·대문·광장)이 같은 값 1개를 공유한다 */
  var sharedI = st.lampIntensity + 0.10 * Math.sin(t * 2.9) * st.warmth;
  var warm = st.warmth > 0.02;
  /* ① VillageExpand 가로등·대문 등불 — 공유 재질 1개의 emissiveIntensity (드로우콜 추가 0) */
  var lm = state.lampMat;
  if (lm) {
    if (lm.emissive && typeof lm.emissive.setHex === 'function') { try { lm.emissive.setHex(warm ? LAMP_COLOR : LAMP_COLOR_DAY); } catch (e) {} }
    lm.emissiveIntensity = sharedI;
  }
  state.lampIntensityNow = sharedI;
  /* ② 광장 가로등 (petland-world.js) — 같은 호박색·같은 세기로 정합 */
  if (Fd) {
    var mats = Fd.lampMats;
    if (mats && mats.length) for (var i = 0; i < mats.length; i++) {
      var mm = mats[i]; if (!mm) continue;
      if (mm.emissive && typeof mm.emissive.setHex === 'function') { try { mm.emissive.setHex(warm ? LAMP_COLOR : 0xFFD88A); } catch (e) {} }
      mm.emissiveIntensity = sharedI;
    }
    var glows = Fd.lampGlows;
    if (glows && glows.length) for (var gi = 0; gi < glows.length; gi++) {
      var g = glows[gi]; if (!g || !g.material) continue;
      g.material.opacity = st.glowOpacity;
      if (g.material.color && typeof g.material.color.setHex === 'function') { try { g.material.color.setHex(LAMP_COLOR); } catch (e) {} }
    }
  }
  /* ③ PointLight 2개 풀링 — v171(44579): 히스테리시스(±4m) + intensity 페이드(lerp) + 교체 시 페이드아웃→재배치→페이드인 */
  var pool = state.pool, lamps = state.lamps, p = player || { x: 0, z: 0 };
  if (pool && pool.length) {
    var warmOn = st.warmth > 0.03;
    var step = (dt != null && +dt > 0 && isFinite(+dt)) ? Math.min(0.05, +dt) : 0.016;
    if (!state.poolSlots || state.poolSlots.length !== pool.length) {
      state.poolSlots = [];
      for (var si = 0; si < pool.length; si++) state.poolSlots.push({ lamp: -1, swapTo: -1, level: 0, fadeIn: false });
    }
    var slots = state.poolSlots, nP = pool.length, nL = lamps.length, k;
    function poolDist2(idx) { var Q = lamps[idx]; var qx = Q.x - p.x, qz = Q.z - p.z; return qx * qx + qz * qz; }
    var reserved = {};
    for (k = 0; k < nP; k++) { var sk = slots[k]; if (sk.lamp >= nL) sk.lamp = -1; if (sk.swapTo >= nL) sk.swapTo = -1; if (sk.lamp >= 0) reserved[sk.lamp] = true; if (sk.swapTo >= 0) reserved[sk.swapTo] = true; }
    for (k = 0; k < nP; k++) {
      var slot = slots[k];
      if (!warmOn || slot.swapTo >= 0) continue;   /* 낮: 배치 판단 없이 조용히 꺼진다 · 교체 페이드아웃 중: 유지 */
      var cur = slot.lamp, best = -1, bestD = 1e18;
      for (var li = 0; li < nL; li++) {
        if (li === cur || reserved[li]) continue;
        var d2 = poolDist2(li); if (d2 < bestD) { bestD = d2; best = li; }
      }
      if (cur < 0) {
        if (best >= 0) { slot.lamp = best; reserved[best] = true; slot.level = 0; slot.fadeIn = false; }
      } else {
        var curD = Math.sqrt(poolDist2(cur)), bestR = Math.sqrt(bestD);
        if (curD > POOL_OUT_RANGE) { if (best >= 0 && bestR < curD - 0.01) { slot.lamp = best; reserved[best] = true; } }   /* 18m 밖(카메라 뒤·맵 워프) = 이미 안 보임 → 더 가까운 등불로 즉시 교체(팝 0) */
        else if (best >= 0 && bestR < curD - POOL_SWAP_MARGIN) { slot.swapTo = best; reserved[best] = true; }  /* ±4m 히스테리시스 */
      }
    }
    for (k = 0; k < nP; k++) {
      var s2 = slots[k], pl = pool[k]; if (!pl) continue;
      /* 교체 신호 → 먼저 페이드아웃, 완전히 꺼진(<=0.02) 순간 새 등불로 갈아탄 뒤 페이드인 */
      if (s2.swapTo >= 0 && s2.level <= 0.02) { s2.lamp = s2.swapTo; s2.swapTo = -1; s2.level = 0; s2.fadeIn = true; }
      var lampNow = (s2.lamp >= 0 && s2.lamp < nL) ? lamps[s2.lamp] : null;
      var on = !!(warmOn && lampNow && s2.swapTo < 0);
      if (on) {
        if (s2.level <= 0.02 && !s2.fadeIn) s2.level = 1;   /* 꺼진 상태에서의 첫 점등(밤 시작)은 즉시 */
        else { s2.level += (1 - s2.level) * Math.min(1, step * POOL_FADE_RATE); if (s2.level > 0.995) { s2.level = 1; s2.fadeIn = false; } }
      } else {
        s2.level += (0 - s2.level) * Math.min(1, step * POOL_FADE_RATE);
        if (s2.level < 0.02) s2.level = 0;
      }
      if (s2.level > 0.004 && lampNow) {
        pl.position.set(lampNow.x, lampNow.y + 0.12, lampNow.z);
        pl.distance = 8.5;
        pl.intensity = st.poolIntensity * s2.level * (0.92 + 0.08 * Math.sin(t * 2.7 + k * 1.9));
        pl.visible = true;
      } else { pl.intensity = 0; pl.visible = false; }
    }
    state.poolActive = warmOn ? Math.min(pool.length, lamps.length) : 0;
  }
}

/* ================================================================ 6) 말풍선 (DOM 1개 풀 · LayerLock 이중 잠금) */
function buildLockCss() {
  var modeSel = [];
  for (var mi = 0; mi < NON_FIELD_BODY_CLASSES.length; mi++) modeSel.push('html body.' + NON_FIELD_BODY_CLASSES[mi] + ' #v163vlLayer#v163vlLayer');
  var line = 'html body:is(#v184none.v184-h-modal-open-27, .v184-h-modal-open-27) #v163vlLayer#v163vlLayer,\nhtml body.v152-fl-open #v163vlLayer#v163vlLayer,\n' + modeSel.join(',\n');
  return '' +
    '/* v163 병렬 3 — 마을 주민 말풍선 레이어 (전역 레이어 잠금과 동일한 열림 상태에서 100% 숨김) */\n' +
    '#v163vlLayer{position:fixed;left:0;top:0;right:0;bottom:0;z-index:28;pointer-events:none;overflow:hidden;}\n' +
    '#v163vlLayer .v163vl-bubble{position:absolute;left:0;top:0;display:none;align-items:center;gap:5px;max-width:68vw;padding:6px 11px;border-radius:14px;' +
    'background:rgba(255,250,240,.96);border:2px solid ' + LAMP_COLOR_CSS + ';color:#0E4B52;font-weight:800;font-size:13px;line-height:1.36;letter-spacing:-.01em;' +
    'white-space:nowrap;word-break:keep-all;box-shadow:0 4px 14px rgba(14,75,82,.18);transform:translate(-50%,-100%);}\n' +
    '#v163vlLayer .v163vl-ico{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;flex:0 0 15px;}\n' +
    '#v163vlLayer .v163vl-txt{display:inline-block;}\n' +
    line + '{display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important;}\n';
}
function ensureStyle(doc) {
  if (!doc || typeof doc.createElement !== 'function') return null;
  if (state.styleEl && state.styleEl.parentNode) return state.styleEl;
  try {
    var el = doc.getElementById ? doc.getElementById('v163vlStyle') : null;
    if (!el) {
      el = doc.createElement('style'); el.id = 'v163vlStyle';
      el.textContent = buildLockCss();
      var host = doc.head || doc.documentElement; if (host) host.appendChild(el);
    }
    state.styleEl = el; return el;
  } catch (e) { return null; }
}
function ensureLayer(doc) {
  if (!doc || typeof doc.createElement !== 'function') return null;
  if (state.layer && state.layer.parentNode && state.bubble) return state.layer;
  try {
    var layer = doc.getElementById ? doc.getElementById('v163vlLayer') : null;
    if (!layer) {
      layer = doc.createElement('div'); layer.id = 'v163vlLayer'; layer.setAttribute('aria-hidden', 'true');
      var host = doc.body || doc.documentElement; if (host) host.appendChild(layer);
    }
    var b = layer.querySelector ? layer.querySelector('#v163vlBubble') : null;
    if (!b) {
      b = doc.createElement('div'); b.id = 'v163vlBubble'; b.className = 'v163vl-bubble';
      b.setAttribute('role', 'status');
      b.innerHTML = '<span class="v163vl-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" focusable="false"><path d="M12 20.6c-.4 0-.8-.1-1.1-.4C8.6 18.2 3 14.1 3 8.9 3 5.7 5.4 3.4 8.4 3.4c1.4 0 2.7.6 3.6 1.7.9-1.1 2.2-1.7 3.6-1.7 3 0 5.4 2.3 5.4 5.5 0 5.2-5.6 9.3-7.9 11.3-.3.3-.7.4-1.1.4z" fill="#FF8FA8"/></svg></span><span class="v163vl-txt"></span>';
      layer.appendChild(b);
    }
    b.style.display = 'none';
    state.layer = layer;
    state.bubble = { el: b, textEl: b.querySelector ? b.querySelector('.v163vl-txt') : null, walker: null, t: 0, dur: 0, visible: false };
    return layer;
  } catch (e) { return null; }
}
function hideBubble() {
  var bb = state.bubble; if (!bb) return;
  bb.visible = false; bb.walker = null; bb.t = 0;
  if (bb.textEl) bb.textEl.textContent = '';              /* 유령 문구 0 */
  if (bb.el) bb.el.style.display = 'none';
}
function updateBubblePos() {
  var bb = state.bubble; if (!bb || !bb.visible || !bb.walker) return false;
  var Fd = D.W && D.W.field, cam = Fd && Fd.cam;
  if (!cam || !state.projV || typeof state.projV.project !== 'function') return true; /* 카메라 없으면 문구만 */
  state.projV.set(bb.walker.x, bb.walker.headY || 1.9, bb.walker.z);
  state.projV.project(cam);
  var p = state.projV;
  if (!(p.z < 1) || p.x < -1.05 || p.x > 1.05 || p.y < -1.05 || p.y > 1.05) { hideBubble(); return false; } /* 화면 밖 = 숨김 */
  var w = root.innerWidth || 390, h = root.innerHeight || 800;
  var _sx = (p.x * 0.5 + 0.5) * w, _sy = (-p.y * 0.5 + 0.5) * h;
  /* v172 병렬 5 (#44622): 말풍선을 상단 중앙 안전 구역(top 18%~52%)으로 클램프 — 하단 ULT·스킬 버튼 / 조이스틱 침범 0 */
  try { var _U = D.UI; if (_U && typeof _U.worldBubbleSafe === 'function') { var _sf = _U.worldBubbleSafe(_sx, _sy, w, h, (bb.el.offsetWidth || 150), (bb.el.offsetHeight || 34)); _sx = _sf.x; _sy = _sf.y; } } catch (e) {}
  bb.el.style.left = Math.round(_sx) + 'px';
  bb.el.style.top = Math.round(_sy) + 'px';
  return true;
}
function showBubble(walker, text) {
  if (isLayerLocked(root.document) || isNonFieldMode(root.document)) { hideBubble(); return false; }    /* LayerLock 존중 + 마을 밖 모드(던전·오락실·카페·결투장·타이틀) 표시 0 */
  /* v172 병렬 5 (#44612·#44622): 월드 말풍선은 전역 동시 최대 1개 — 새 주민 말풍선이 요정·펫 말풍선을 교체 */
  try { if (D.UI && typeof D.UI.clearWorldBubble === 'function') D.UI.clearWorldBubble(); } catch (e) {}
  if (!state.layer || !state.bubble) ensureLayer(root.document);
  var bb = state.bubble; if (!bb || !bb.el) return false;
  bb.walker = walker; bb.t = 0; bb.dur = BUBBLE_TIME; bb.visible = true;
  if (bb.textEl) bb.textEl.textContent = text;
  bb.el.style.display = 'flex';
  if (state.layer) state.layer.style.display = '';
  state.stats.bubblesShown++;
  updateBubblePos();
  return true;
}
function updateBubble(dt) {
  var bb = state.bubble; if (!bb || !bb.visible) return;
  if (isLayerLocked(root.document) || isNonFieldMode(root.document)) { hideBubble(); state.stats.lockHides++; return; }
  bb.t += dt;
  if (bb.t >= bb.dur) { hideBubble(); return; }
  updateBubblePos();
}
function greetingLine(w) {
  var lines = GREET_LINES[w.kind === 'pet' ? w.pet : 'villager'] || GREET_LINES.villager;
  var idx = (w.lineIdx + w.greetCount) % lines.length;
  return lines[idx];
}
function walkerOnScreen(w) {
  var Fd = D.W && D.W.field, cam = Fd && Fd.cam;
  if (!cam || !state.projV || typeof state.projV.project !== 'function') return true;
  state.projV.set(w.x, w.headY || 1.9, w.z); state.projV.project(cam);
  var p = state.projV;
  return p.z < 1 && p.x >= -1.05 && p.x <= 1.05 && p.y >= -1.05 && p.y <= 1.05;
}

/* ================================================================ 7) 상인·주민·펫 산책 & 인사 */
function nextWaypoint(w) {
  var n = w.route.length;
  if (w.loop) { w.wp = (w.wp + 1) % n; return; }
  var nw = w.wp + w.dir;
  if (nw >= n) { w.dir = -1; nw = n - 2; }
  else if (nw < 0) { w.dir = 1; nw = 1; }
  w.wp = nw < 0 ? 0 : (nw >= n ? n - 1 : nw);
}
function updateWalkers(dt, t, player, greetBlocked) {
  dt = +dt; if (!(dt > 0) || !isFinite(dt)) dt = 0.016; if (dt > 0.05) dt = 0.05;   /* v171: dt 상한 0.05s 가드 — 긴 프레임에도 순간이동·폭주 0 */
  var list = state.walkers;
  for (var i = 0; i < list.length; i++) {
    var w = list[i], route = w.route;
    w.greetCd = Math.max(0, w.greetCd - dt);
    var moving = false;
    if (w.greetT > 0) { w.greetT = Math.max(0, w.greetT - dt); if (w.greetT === 0) w.greetCd = Math.max(w.greetCd, 2.5); }
    else if (w.fixed) {
      /* v170: 고정 상인 — 제자리 대기, 가끔 손짓/만지작(Interact) 클립 */
      if (w.emoteT > 0) w.emoteT = Math.max(0, w.emoteT - dt);
      else {
        w.emoteCd = Math.max(0, (w.emoteCd == null ? 3.2 : w.emoteCd) - dt);
        if (w.emoteCd <= 0 && !greetBlocked) { w.emoteT = 1.5; w.emoteCd = 7.5 + (i % 5) * 1.9; }
      }
    }
    else if (w.waitT > 0) { w.waitT = Math.max(0, w.waitT - dt); }
    else if (route) {
      var tp = route[w.wp] || route[0];
      var dx = tp[0] - w.x, dz = tp[1] - w.z, d = Math.hypot(dx, dz);
      if (d < 0.26) {
        nextWaypoint(w); w.waitT = w.pause;
        w.greetT = 0.9;                                 /* 도착 인사 모션 */
      } else {
        var step = Math.min(d, w.speed * dt);
        var nx = w.x + dx / d * step, nz = w.z + dz / d * step;
        var rr = Math.hypot(nx, nz);
        if (rr > SAFE_RADIUS) { nx = nx / rr * SAFE_RADIUS; nz = nz / rr * SAFE_RADIUS; nextWaypoint(w); } /* r ≤ 46m 클램프 */
        w.x = nx; w.z = nz; moving = true;
        var ty = Math.atan2(dx, dz), dy = ty - w.yaw;
        while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
        w.yaw += dy * Math.min(1, dt * 6.5);
      }
    }
    /* 플레이어 접근 → 환영 한 줄 말풍선 (모달 열림 중에는 트리거 자체를 막는다) */
    if (!greetBlocked && w.greetCd <= 0) {
      var pd = Math.hypot((player.x || 0) - w.x, (player.z || 0) - w.z);
      if (pd <= GREET_RADIUS && state.t - state.lastBubbleT >= BUBBLE_GAP && !(state.bubble && state.bubble.visible) && walkerOnScreen(w)) {
        if (showBubble(w, greetingLine(w))) {
          w.greetT = 1.5; w.greetCd = GREET_COOLDOWN; w.greetCount++; state.lastBubbleT = state.t; state.stats.greets++;
        }
      }
    }
    w.walkPhase += dt * (moving ? w.speed * 6.2 : 2.2);
    if (w.kind === 'villager') {
      /* v170: KayKit GLB 상인·주민 — 클립 블렌드 + 거리 컬링 + 믹서 진행 (절차적 부위 변형 없음) */
      var pdx = (player.x || 0) - w.x, pdz = (player.z || 0) - w.z;
      w.group.visible = (pdx * pdx + pdz * pdz) < NPC_CULL_DIST * NPC_CULL_DIST;
      if (w.npc) {
        if (w.group.visible && w.npc.mixer) { try { w.npc.mixer.update(dt); } catch (e) {} }
        var clip = 'Idle', ts = 1;
        if (w.greetT > 0) { clip = 'Cheer'; ts = 1.1; }
        else if (w.fixed && w.emoteT > 0) { clip = 'Interact'; ts = 1; }
        else if (moving) { clip = 'Walking_A'; ts = 0.82 + Math.min(1.4, w.speed) * 0.28; }
        playNpcClip(w.npc, clip, ts);
      }
      w.group.position.set(w.x, 0, w.z);
      w.group.rotation.y = w.yaw;
      continue;
    }
    /* 동네 펫 — 기존 로우폴리 절차 모션 */
    var gy = 0, p = w.parts;
    if (w.greetT > 0) {
      var gk = Math.sin(w.greetT * 12.0);
      gy = Math.abs(Math.sin(w.greetT * 10.0)) * 0.24;
      if (p.tail) p.tail.rotation.y = gk * 0.85;
      if (p.head) p.head.rotation.z = gk * 0.12;
    } else {
      gy = moving ? Math.abs(Math.sin(w.walkPhase)) * 0.10 : Math.abs(Math.sin(w.walkPhase * 0.5)) * 0.02;
      if (p.tail) p.tail.rotation.y = Math.sin(t * 4 + i) * 0.5;
      if (p.head) p.head.rotation.z = 0;
    }
    w.group.position.set(w.x, gy, w.z);
    w.group.rotation.y = w.yaw;
  }
}

/* ================================================================ 8) attach / tick / dispose */
function attach(scene) {
  var T = root.THREE;
  if (!T || !scene || typeof scene.add !== 'function') return null;
  if (state.built && state.group && state.group.parent === scene) return state.group;
  if (state.group) dispose();
  state.buildSeq++;
  var seq = state.buildSeq;
  var group = new T.Group(); group.name = 'VillageLife';
  var assets = createAssets(T);
  var routes = buildRoutes();
  var walkers = createWalkers(T, assets, routes);
  for (var i = 0; i < walkers.length; i++) group.add(walkers[i].group);
  var amb = createAmbience(T); group.add(amb.mesh);
  var pool = [];
  for (var pi = 0; pi < LIGHT_POOL_SIZE; pi++) {
    var pl = new T.PointLight(LAMP_COLOR, 0, 8.5, 2);
    pl.name = 'VillageLife_pool' + pi; pl.visible = false; pl.castShadow = false;
    group.add(pl); pool.push(pl);
  }
  scene.add(group);
  state.group = group; state.scene = scene; state.built = true;
  state.assets = assets; state.routes = routes; state.walkers = walkers; state.amb = amb; state.pool = pool; state.poolSlots = null;
  state.npcsLoaded = 0;
  state.t = 0; state.ambFade = 0; state.insideVillage = true; state.lastBubbleT = -1e9;
  state.projV = (typeof T.Vector3 === 'function') ? new T.Vector3(0, 0, 0) : null;
  state.tmpMat = (typeof T.Matrix4 === 'function') ? new T.Matrix4() : null;
  findVillageLamps(scene, T);
  ensureStyle(root.document); ensureLayer(root.document);
  try { watchModeClass(); } catch (e) {}
  state.light = lightStateAt(currentTime());
  applyLighting(state.light, 0, (D.W && D.W.field && D.W.field.player) || { x: 0, z: 0 });
  /* v170: 상인·주민 KayKit GLB 비주얼 부착 (W.ASSETS.heroes 재사용 — 준비돼 있으면 즉시) */
  for (var wi = 0; wi < walkers.length; wi++) {
    if (walkers[wi].kind === 'villager') attachNpcModel(T, walkers[wi], walkers[wi].def, seq);
  }
  return group;
}
function dispose() {
  hideBubble();
  var g = state.group;
  if (g && g.parent && typeof g.parent.remove === 'function') g.parent.remove(g);
  /* v170: NPC GLB 비주얼 — 복제 재질·믹서만 해제(공유 지오메트리·텍스처는 건드리지 않는다) */
  for (var wi = 0; wi < state.walkers.length; wi++) {
    var np = state.walkers[wi].npc;
    if (!np) continue;
    try { if (np.mixer) { np.mixer.stopAllAction(); if (typeof np.mixer.uncacheRoot === 'function') np.mixer.uncacheRoot(np.model); } } catch (e) {}
    state.walkers[wi].npc = null;
  }
  var gs = state.owned.geos, ms = state.owned.mats, i;
  for (i = 0; i < gs.length; i++) { try { if (gs[i] && typeof gs[i].dispose === 'function') { gs[i].dispose(); state.stats.disposedGeos++; } } catch (e) {} }
  for (i = 0; i < ms.length; i++) { try { if (ms[i] && typeof ms[i].dispose === 'function') { ms[i].dispose(); state.stats.disposedMats++; } } catch (e) {} }
  var nms = state.owned.npcMats || [];
  for (i = 0; i < nms.length; i++) { try { if (nms[i] && typeof nms[i].dispose === 'function') nms[i].dispose(); } catch (e) {} }
  state.owned = newOwned();
  try { if (state.layer && state.layer.parentNode) state.layer.parentNode.removeChild(state.layer); } catch (e) {}
  try { if (state.styleEl && state.styleEl.parentNode) state.styleEl.parentNode.removeChild(state.styleEl); } catch (e) {}
  state.layer = null; state.styleEl = null; state.bubble = null;
  state.group = null; state.scene = null; state.built = false;
  state.walkers = []; state.assets = null; state.amb = null; state.pool = []; state.poolSlots = null;
  state.npcsLoaded = 0;
  try { if (state.modeObs) { state.modeObs.disconnect(); state.modeObs = null; } } catch (e) {}
  state.lamps = []; state.lampMesh = null; state.lampMat = null; state.light = null;
  state.t = 0; state.ambFade = 0; state.insideVillage = true; state.lastBubbleT = -1e9;
  state.lastPetalScale = 0; state.lastFireflyScale = 0; state.lampIntensityNow = 0; state.poolActive = 0;
  state.stats.disposeCalls++;
  return true;
}
function tick(dt) {
  if (!state.built) { if (!autoAttach()) return null; }
  /* v172 병렬 5 (#71271): 본게임 3D 정지(2D 미니게임·아쿠아) 중에는 마을 주민·앰비언스·등불 업데이트 0 */
  try { var _amp = root.CPL && root.CPL.ActiveMode; if (_amp && _amp.isMainWorldPaused && _amp.isMainWorldPaused()) { if (state.bubble && state.bubble.visible) hideBubble(); if (state.layer) state.layer.style.display = 'none'; return state.light; } } catch (e) {}
  var d = +dt; if (!(d > 0) || !isFinite(d)) return state.light;      /* dt<=0 · NaN 무시 */
  if (d > 0.05) d = 0.05;                                             /* 프레임 클램프 */
  var doc = root.document;
  if (doc && doc.hidden) { hideBubble(); return state.light; }
  state.stats.ticks++;
  var Fd = (D.W && D.W.field) || null;
  var p = (Fd && Fd.player && isFinite(Fd.player.x) && isFinite(Fd.player.z)) ? Fd.player : { x: 0, z: 0 };
  state.t += d; var t = state.t;
  var locked = isLayerLocked(doc);
  var active = !isNonFieldMode(doc);          /* v167: 던전·오락실·카페·결투장·타이틀 = 일시정지(산책·인사·말풍선 0) */
  state.locked = locked; state.active = active;
  if (locked || !active) {
    if (state.bubble && state.bubble.visible) { hideBubble(); state.stats.lockHides++; }
    if (state.layer) state.layer.style.display = 'none';
  } else if (state.layer && state.layer.style.display === 'none') state.layer.style.display = '';
  var st = lightStateAt(currentTime());
  state.light = st;
  applyLighting(st, t, p, d);   /* v171(44579): dt 전달 — 등불 풀링 페이드(lerp) */
  var r = Math.hypot(p.x || 0, p.z || 0);
  if (r <= SAFE_RADIUS) state.insideVillage = true; else if (r > SAFE_EXIT) state.insideVillage = false;
  if (active) updateAmbience(d, t, st, p, state.insideVillage);   /* v167: 마을 밖 모드 = 산책·앰비언스·인사 전부 일시정지 */
  if (active) updateWalkers(d, t, p, locked);
  else if (state.bubble && state.bubble.visible) hideBubble();
  updateBubble(d);
  return st;
}
function autoAttach() {
  try {
    var T = root.THREE; if (!T) return false;
    var f = D.W && D.W.field; if (!f || !f.scene) return false;
    if (state.built && state.group && state.group.parent === f.scene) return true;
    if (state.built) dispose();
    attach(f.scene);
    return !!(state.group && state.group.parent === f.scene);
  } catch (e) { return false; }
}

/* ================================================================ 9) 런타임 훅 (기존 파일 무수정) */
/* v171(44593): 중복 래핑 차단 — 다른 모듈이 W.updateField 위에 나중에 래퍼를 얹으면
   `W.updateField.__v163vl` 플래그가 가려져 재래핑되면서 tick 이 프레임당 2~4회 돌아 NPC 가 폭주했다.
   모듈 스코프 1회 플래그(_flHooks)로 이 모듈은 딱 한 번만 감싼다(래퍼 플래그는 호환용으로 유지). */
var _flHooks = { build: false, update: false };
function wrapBuildFieldScene() {
  if (_flHooks.build) return true;
  var Wr = D.W; if (!Wr || typeof Wr.buildFieldScene !== 'function' || Wr.buildFieldScene.__v163vl) { _flHooks.build = true; return false; }
  var orig = Wr.buildFieldScene;
  var wrapped = function () { var r = orig.apply(this, arguments); try { autoAttach(); } catch (e) {} return r; };
  wrapped.__v163vl = true; wrapped.__v163vlOrig = orig;
  Wr.buildFieldScene = wrapped;
  _flHooks.build = true;
  return true;
}
function wrapUpdateField() {
  if (_flHooks.update) return true;
  var Wr = D.W; if (!Wr || typeof Wr.updateField !== 'function' || Wr.updateField.__v163vl) { _flHooks.update = true; return false; }
  var orig = Wr.updateField;
  /* v172 병렬 5 (#71271): 원본 updateField 가 일시정지로 건너뛰면 tick 도 돌리지 않는다(2D·아쿠아 미니게임 중 마을 NPC 업데이트 0) */
  var wrapped = function (dt) { var r = orig.apply(this, arguments); try { var _am = root.CPL && root.CPL.ActiveMode; if (!(_am && _am.isMainWorldPaused && _am.isMainWorldPaused())) tick(dt); } catch (e) {} return r; };
  wrapped.__v163vl = true; wrapped.__v163vlOrig = orig;
  Wr.updateField = wrapped;
  _flHooks.update = true;
  return true;
}
function onWorldTheme() {
  /* cpl:world 테마 전환 — 기존 앰비언스·등불 풀을 완전히 해제 후 재부착 (GPU 누수 0) */
  try {
    if (!state.built) return false;
    dispose(); state.stats.rebuilds++;
    autoAttach();
    return state.built;
  } catch (e) { return false; }
}
/* v167: 모드 전환(body class 변경) 즉시 말풍선을 거둔다 — 던전에서는 updateField(tick)가 아예 돌지 않으므로
   class 변경을 감시해 그 순간 hideBubble + 레이어 display none. (실제 표시 차단은 주입 CSS 가 이중으로 보장) */
function watchModeClass() {
  try {
    if (state.modeObs || typeof root.MutationObserver !== 'function') return false;
    var doc = root.document; if (!doc || !doc.body) return false;
    var obs = new root.MutationObserver(function () {
      try {
        if (isNonFieldMode(doc)) {
          if (state.bubble && state.bubble.visible) { hideBubble(); state.stats.lockHides++; }
          if (state.layer) state.layer.style.display = 'none';
        }
      } catch (e) {}
    });
    obs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    state.modeObs = obs;
    return true;
  } catch (e) { return false; }
}
function boot() {
  if (state.booted) return false;
  state.booted = true;
  try { watchModeClass(); } catch (e) {}
  try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
  try { if (root.addEventListener) root.addEventListener('cpl:world', onWorldTheme); } catch (e) {}
  if (typeof root.setTimeout === 'function') {
    var tries = 0;
    var step = function () {
      try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
      if (autoAttach()) return;
      if (++tries < 40) root.setTimeout(step, 700);
    };
    root.setTimeout(step, 500);
  }
  return true;
}

/* ================================================================ 10) 조회 · 공개 API */
function walkersInfo() {
  var out = [];
  for (var i = 0; i < state.walkers.length; i++) {
    var w = state.walkers[i];
    out.push({
      id: w.id, kind: w.kind, role: w.role, model: w.model || null, pet: w.pet, name: w.name, x: +w.x.toFixed(3), z: +w.z.toFixed(3),
      r: +Math.hypot(w.x, w.z).toFixed(3), wp: w.wp, dir: w.dir, yaw: +w.yaw.toFixed(3),
      fixed: !!w.fixed, hasModel: !!w.npc, clip: w.npc ? w.npc.cur : null,
      waitT: +w.waitT.toFixed(2), greetT: +w.greetT.toFixed(2), greetCd: +w.greetCd.toFixed(2),
      greetCount: w.greetCount, route: w.route ? w.route.map(function (q) { return [q[0], q[1]]; }) : null
    });
  }
  return out;
}
function bubbleInfo() {
  var bb = state.bubble;
  return {
    exists: !!bb, visible: !!(bb && bb.visible),
    text: bb && bb.textEl ? bb.textEl.textContent : '',
    display: bb && bb.el ? (bb.el.style.display || '') : '',
    walkerId: bb && bb.walker ? bb.walker.id : null,
    t: bb ? +(bb.t || 0).toFixed(2) : 0,
    locked: isLayerLocked(root.document),
    layerDisplay: state.layer ? (state.layer.style.display || '') : ''
  };
}
function stats() {
  var lively = 0, pets = 0;
  for (var i = 0; i < state.walkers.length; i++) { if (state.walkers[i].kind === 'villager') lively++; else pets++; }
  return {
    version: VERSION, booted: !!state.booted, built: !!state.built,
    sceneAttached: !!(state.group && state.group.parent === state.scene),
    t: +state.t.toFixed(3),
    walkers: state.walkers.length, villagers: lively, pets: pets,
    npcs: lively, npcsLoaded: state.npcsLoaded, npcModels: NPC_MODELS.length,
    petals: PETAL_COUNT, fireflies: FIREFLY_COUNT, ambienceCount: AMBIENCE_COUNT,
    instancedMeshes: state.amb && state.amb.mesh ? 1 : 0, ambienceDrawCalls: state.amb && state.amb.mesh && state.amb.mesh.visible ? 1 : 0,
    sprites: 0, planes: 0, rings: 0, points: 0,
    pointLights: state.pool.length, lightPoolSize: LIGHT_POOL_SIZE, poolActive: state.poolActive,
    lamps: state.lamps.length, lampSource: state.lampMesh ? 'VillageExpand_lamp' : 'fallback',
    lampIntensity: +(+state.lampIntensityNow || 0).toFixed(3),
    light: state.light || null,
    ambFade: +state.ambFade.toFixed(3), insideVillage: !!state.insideVillage,
    petalScale: +state.lastPetalScale.toFixed(3), fireflyScale: +state.lastFireflyScale.toFixed(3),
    bubble: bubbleInfo(), lockHides: state.stats.lockHides, greets: state.stats.greets, bubblesShown: state.stats.bubblesShown,
    created: { geos: state.stats.createdGeos, mats: state.stats.createdMats },
    disposed: { geos: state.stats.disposedGeos, mats: state.stats.disposedMats },
    /* 누수 = 생성 - 해제 - 현재 부착 중 살아있는 수 (항상 0 이어야 한다) */
    leak: {
      geos: state.stats.createdGeos - state.stats.disposedGeos - state.owned.geos.length,
      mats: state.stats.createdMats - state.stats.disposedMats - state.owned.mats.length
    },
    liveGeos: state.owned.geos.length, liveMats: state.owned.mats.length,
    npcMats: state.owned.npcMats.length,
    disposeCalls: state.stats.disposeCalls, rebuilds: state.stats.rebuilds, ticks: state.stats.ticks
  };
}

var API = {
  version: VERSION, __v163: true, __v170: true,
  LAMP_COLOR: LAMP_COLOR, LAMP_COLOR_CSS: LAMP_COLOR_CSS,
  SAFE_RADIUS: SAFE_RADIUS, SAFE_EXIT: SAFE_EXIT,
  PETAL_COUNT: PETAL_COUNT, FIREFLY_COUNT: FIREFLY_COUNT, AMBIENCE_COUNT: AMBIENCE_COUNT,
  LIGHT_POOL_SIZE: LIGHT_POOL_SIZE, GREET_RADIUS: GREET_RADIUS, BUBBLE_TIME: BUBBLE_TIME,
  NPC_CULL_DIST: NPC_CULL_DIST, HERO_FILES: HERO_FILES, NPC_MODELS: NPC_MODELS, NPC_CLIPS: NPC_CLIPS,
  LOCK_SELECTORS: LOCK_SELECTORS, LOCK_BODY_CLASSES: LOCK_BODY_CLASSES,
  NON_FIELD_BODY_CLASSES: NON_FIELD_BODY_CLASSES, isNonFieldMode: isNonFieldMode,
  WALKER_DEFS: WALKER_DEFS, GREET_LINES: GREET_LINES,
  warmthAt: warmthAt, nightAmtAt: nightAmtAt, lightStateAt: lightStateAt,
  isLayerLocked: isLayerLocked, isInsideVillage: isInsideVillage, isLowSpec: isLowSpec,
  attach: attach, autoAttach: autoAttach, dispose: dispose, tick: tick,
  hideBubble: hideBubble, update: tick, boot: boot, install: boot,
  walkersInfo: walkersInfo, bubbleInfo: bubbleInfo, stats: stats,
  lockCss: buildLockCss, onWorldTheme: onWorldTheme,
  _state: state
};
root.VillageLife = API;
D.VillageLife = API;

/* ---- 자동 부팅 (브라우저에서만 · Node/VM 단위 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else { boot(); }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;
