#!/usr/bin/env node
/*
 * 영구 UI 품질 자동 차단 게이트 — 큐브 펫 랜드 (CUBE PET LAND)
 * ---------------------------------------------------------------------------
 * 승철님 영구 가이드: #59663(전쌍 겹침 0px²) · #62302(안여백·정렬) · #62322(다크모드 강제반전 차단)
 *                    · #62484(게이트 가이드) · #62496(박스별 안여백 수치) · #62501(폰트 절대 안 잘림)
 *
 * 실행 예:
 *   node tests/ui-box-gate.js
 *   GATE_URL="https://scbaek-bit.github.io/fantasy-3d-world/?v=133" node tests/ui-box-gate.js
 *   GATE_URL="http://127.0.0.1:8765/index.html?v=180" GATE_VIEWPORTS=390x844 GATE_SCHEMES=light node tests/ui-box-gate.js
 *   GATE_STATES=title,main-collapsed GATE_JSON=/tmp/ui-gate.json node tests/ui-box-gate.js
 *
 * 환경 변수:
 *   GATE_URL        대상 URL (기본: 라이브 https://scbaek-bit.github.io/fantasy-3d-world/)
 *   GATE_VIEWPORTS  "390x844,360x640,844x390" (기본 — v163: 가로 844×390 포함)
 *   GATE_SCHEMES    "light,dark" (기본 — colorScheme 에뮬레이션 둘 다)
 *   GATE_STATES     상태 목록 필터 (기본: title,first-run,main-collapsed,toast,main-expanded,hud-menu,settings,arcade-hub,gacha,roadmap / 선택: cafe,cafe-npc,rush,arena,match3,tileking,survival,aqua,hud-expanded-ftue,rush-boss,survival-boss,svPrep,worldhub,wardrobe,attendance,house-card,village-house,dungeon)
 *   GATE_JSON       결과 JSON 저장 경로 (선택)
 *   GATE_SHOTS      스크린샷 저장 디렉터리 (선택; 있으면 상태별 PNG 저장)
 *   CPL_TEST_NODE_MODULES  공유 node_modules (기본 /workspace/.tools/test/node_modules)
 *   CHROMIUM_PATH   Chromium 실행 파일 직접 지정 (선택)
 *
 * 종료 코드: 위반 1건이라도 있으면 1, 전부 0이면 0.
 * 측정 정의·기준·허용오차는 docs/UI-QA-GATE.md 를 참고.
 */
'use strict';

const fs = require('fs');
const path = require('path');

/* ---- 모듈 경로 (저장소 기존 테스트 관례: CPL_TEST_NODE_MODULES) ---- */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync('/workspace/.pw-browsers')) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = '/workspace/.pw-browsers';
}
if (!process.env.LD_LIBRARY_PATH && fs.existsSync('/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu')) {
  process.env.LD_LIBRARY_PATH = '/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu';
}
if (!process.env.GATE_KEEP_TMP && fs.existsSync('/workspace/tmp')) process.env.TMPDIR = '/workspace/tmp';
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { ({ chromium } = require('playwright-core')); }

/* =========================================================================
 * 기준값 (승철님 확정 #62496 · #62499 — 변경 금지)
 *   큰 카드·모달 패널 : 상하 14px · 좌우 16px
 *   일반 카드         : 상하 10px · 좌우 12px
 *   버튼             : 상하  9px · 좌우 14px · 높이 ≥ 38px
 *   배지·칩          : 상하  5px · 좌우 10px · line-height ≥ 1.25
 *   원형 아이콘 버튼  : 아이콘 지름 대비 60~66% 정중앙 (허용 오차 ±1.0%p, 중심 오차 ≤ max(1.5px, 지름×2%))
 * ========================================================================= */
const SPEC = {
  panel:   { v: 14, h: 16 },
  card:    { v: 10, h: 12 },
  button:  { v: 9,  h: 14, minH: 38 },
  chip:    { v: 5,  h: 10, lineHeight: 1.25 },
  icon:    { minRatio: 0.60, maxRatio: 0.66, ratioTol: 0.010, centerPx: 1.5, centerPct: 0.02 },
  padTolPx: 1.0,      // 안여백 실측 서브픽셀·폰트 잉크 허용 오차
  overlapMinArea: 0.5, // px² 미만은 반올림 잡음
  clipTolPx: 1,        // scrollHeight/Width > client + 1
  darkMinLuminance: 0.55, // 웜크림 표면 상대휘도 하한 (0..1)
};

const DEFAULT_STATES = ['title', 'first-run', 'main-collapsed', 'toast', 'main-expanded', 'hud-menu', 'settings', 'arcade-hub', 'gacha', 'roadmap'];

/* =========================================================================
 * 페이지 안에서 실행되는 수집기 (Playwright evaluate 로 직렬화되어 실행됨)
 * ========================================================================= */
function collectState(opts) {
  const SPEC = opts.spec;
  const VW = window.innerWidth, VH = window.innerHeight;
  const cs = (el, p) => getComputedStyle(el, p);
  const rectOf = el => el.getBoundingClientRect();
  const round = n => Math.round(n * 10) / 10;

  function label(el) {
    if (!el || !el.tagName) return '?';
    const cls = (typeof el.className === 'string' ? el.className : (el.getAttribute && el.getAttribute('class')) || '')
      .trim().split(/\s+/).slice(0, 3).join('.');
    return (el.id ? '#' + el.id : el.tagName.toLowerCase()) + (cls ? '.' + cls : '');
  }
  function hiddenSelf(el) {
    const s = cs(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse') return true;
    return !(parseFloat(s.opacity) > 0.05);
  }
  function clipRectOf(el) {
    const r = rectOf(el);
    let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
    let p = el.parentElement, g = 0;
    while (p && p !== document.documentElement && g++ < 60) {
      const s = cs(p);
      if (/(hidden|clip|scroll|auto)/.test(s.overflow + ' ' + s.overflowX + ' ' + s.overflowY)) {
        const pr = rectOf(p);
        x1 = Math.max(x1, pr.left); y1 = Math.max(y1, pr.top);
        x2 = Math.min(x2, pr.right); y2 = Math.min(y2, pr.bottom);
      }
      p = p.parentElement;
    }
    x1 = Math.max(x1, 0); y1 = Math.max(y1, 0); x2 = Math.min(x2, VW); y2 = Math.min(y2, VH);
    const w = Math.max(0, x2 - x1), h = Math.max(0, y2 - y1);
    const full = r.width * r.height;
    return { left: x1, top: y1, right: x2, bottom: y2, width: w, height: h, ratio: full > 0 ? (w * h) / full : 0 };
  }
  function isVisible(el) {
    if (!el || !el.isConnected || !el.tagName) return false;
    if (hiddenSelf(el)) return false;
    const r = rectOf(el);
    if (r.width < 1 || r.height < 1) return false;
    const c = clipRectOf(el);
    return c.width > 0.5 && c.height > 0.5;
  }
  function fullVisible(el, minRatio) {
    return clipRectOf(el).ratio >= (minRatio === undefined ? 0.8 : minRatio);
  }

  /* ---- 스코프 루트 수집 ---- */
  const roots = [];
  const seenRoot = new Set();
  for (const sel of (opts.scopes || [])) {
    let list = [];
    try { list = [...document.querySelectorAll(sel)]; } catch (e) { list = []; }
    for (const r of list) { if (!seenRoot.has(r) && isVisible(r)) { seenRoot.add(r); roots.push(r); } }
  }
  const all = [];
  const seenAll = new Set();
  for (const root of roots) {
    if (!seenAll.has(root)) { seenAll.add(root); all.push(root); }
    root.querySelectorAll('*').forEach(e => { if (!seenAll.has(e)) { seenAll.add(e); all.push(e); } });
  }

  /* =====================================================================
   * 1) overlap_pairs — 보이는 독립 HUD/버튼/카드/배너/토스트/퀵슬롯 전쌍 교차 0px²
   * ===================================================================== */
  const INTERACTIVE = 'button, a[href], input, select, textarea, [role="button"], [onclick], [tabindex]:not([tabindex="-1"])';
  const SKIP_TAG = /^(script|style|link|br|canvas|svg|path|img|use|defs|lineargradient|radialgradient|stop|rect|circle|polyline|polygon|line|ellipse|g|text|tspan|clippath|mask)$/;
  function painted(e) {
    const s = cs(e);
    const bg = s.backgroundColor;
    const hasBg = bg && bg !== 'transparent' && !/^rgba\(0, 0, 0, 0\)$/.test(bg);
    const bi = s.backgroundImage && s.backgroundImage !== 'none';
    const bw = (parseFloat(s.borderTopWidth) || 0) + (parseFloat(s.borderRightWidth) || 0) + (parseFloat(s.borderBottomWidth) || 0) + (parseFloat(s.borderLeftWidth) || 0);
    const sh = s.boxShadow && s.boxShadow !== 'none';
    const ol = s.outlineStyle && s.outlineStyle !== 'none' && (parseFloat(s.outlineWidth) || 0) > 0;
    return hasBg || bi || bw > 0 || sh || ol;
  }
  const ovCand = [];
  for (const e of all) {
    const tag = e.tagName.toLowerCase();
    if (SKIP_TAG.test(tag)) continue;
    if (e.closest && e.closest('svg')) continue;
    if (hiddenSelf(e)) continue;
    const inter = !!(e.matches && e.matches(INTERACTIVE));
    if (!inter && !painted(e)) continue;
    const rr = rectOf(e);
    if (rr.width <= 4 || rr.height <= 4) continue;
    const c = clipRectOf(e);
    if (c.width <= 4 || c.height <= 4) continue;
    const txt = (e.textContent || '').trim();
    if (!inter && /^(i|em|b|small)$/.test(tag) && txt.length <= 2) continue; // 장식 글리프(▾·× 등)
    if (!inter && e.getAttribute('aria-hidden') === 'true') continue; // 장식 레이어
    /* v141: 화면 전체를 덮는 비인터랙티브 배경 팬(미니게임 .v96-screen 등)은 독립 UI 박스가 아닌 배경 레이어 —
       기하상 모든 HUD 와 겹치므로 쌍 판정에서 제외(그 자식들은 각자 후보로 inspected 된다) */
    if (!inter && c.width * c.height >= VW * VH * 0.9) continue;
    ovCand.push({ el: e, r: c, inter, name: label(e) });
  }
  function interArea(a, b) {
    const ow = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return (ow > 0.2 && oh > 0.2) ? +(ow * oh).toFixed(1) : 0;
  }
  const overlapPairs = [];
  for (let i = 0; i < ovCand.length; i++) {
    const A = ovCand[i];
    for (let j = i + 1; j < ovCand.length; j++) {
      const B = ovCand[j];
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const ia = A.el.closest(INTERACTIVE), ib = B.el.closest(INTERACTIVE);
      if (ia && ia === ib) continue;
      if (!(A.r.left < B.r.right && B.r.left < A.r.right && A.r.top < B.r.bottom && B.r.top < A.r.bottom)) continue;
      const ar = interArea(A.r, B.r);
      if (ar > SPEC.overlapMinArea) {
        overlapPairs.push({ a: A.name, b: B.name, area: ar,
          ra: [round(A.r.left), round(A.r.top), round(A.r.width), round(A.r.height)],
          rb: [round(B.r.left), round(B.r.top), round(B.r.width), round(B.r.height)] });
      }
    }
  }
  overlapPairs.sort((x, y) => y.area - x.area);

  /* =====================================================================
   * 2) clip_violations — 실제로 잘리는 박스(overflow hidden/clip)에서
   *    scrollHeight > clientHeight + 1 || scrollWidth > clientWidth + 1
   *    (스크롤 컨테이너 auto/scroll 와 overflow visible 장식 넘침은 제외)
   * ===================================================================== */
  const clipViol = [];
  for (const e of all) {
    const tag = e.tagName.toLowerCase();
    if (SKIP_TAG.test(tag) || (e.closest && e.closest('svg'))) continue;
    if (e.closest('[aria-hidden="true"]')) continue;
    if (!isVisible(e)) continue;
    const txt = (e.innerText || e.textContent || '').trim();
    if (!txt) continue;
    const s = cs(e);
    /* v139: 축별 계산값(overflowX/overflowY)만 본다 — overflow:'hidden auto'(스크롤 컨테이너)를
       shorthand 문자열의 'hidden' 으로 잡아 가짜 clip 으로 세던 것 수정(위 주석의 '스크롤 컨테이너 제외' 의도 그대로). */
    const clipsY = /(hidden|clip)/.test(s.overflowY);
    const clipsX = /(hidden|clip)/.test(s.overflowX);
    const dy = e.scrollHeight - e.clientHeight;
    const dx = e.scrollWidth - e.clientWidth;
    const yBad = clipsY && e.clientHeight > 0 && dy > SPEC.clipTolPx;
    const xBad = clipsX && e.clientWidth > 0 && dx > SPEC.clipTolPx;
    if (!yBad && !xBad) continue;
    const r = rectOf(e);
    clipViol.push({ name: label(e), text: txt.replace(/\s+/g, ' ').slice(0, 28),
      rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      scroll: [e.scrollWidth, e.clientWidth, e.scrollHeight, e.clientHeight],
      axis: (yBad ? 'y+' + dy : '') + (yBad && xBad ? '/' : '') + (xBad ? 'x+' + dx : ''),
      overflow: s.overflowX + ' ' + s.overflowY });
  }

  /* =====================================================================
   * 3) padding_violations — 박스 종류별 최소 안여백 (실제 내용 잉크까지의 거리)
   *    + 버튼 min-height 38 / 배지·칩 line-height 1.25
   * ===================================================================== */
  function resolveLen(v, base) {
    if (!v || v === 'auto' || v === 'none') return null;
    if (/%$/.test(v)) return parseFloat(v) / 100 * base;
    const n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function pseudoBox(el, which) {
    const s = cs(el, which);
    if (!s || s.display === 'none' || s.content === 'none' || s.content === 'normal') return null;
    if (+s.opacity <= 0.05) return null;
    const w = parseFloat(s.width) || 0, h = parseFloat(s.height) || 0;
    if (!(w > 0 && h > 0)) return null;
    if (s.position !== 'absolute' && s.position !== 'fixed') return null;
    const r = rectOf(el);
    let tx = 0, ty = 0;
    const t = s.transform;
    if (t && t.startsWith('matrix(')) { const p = t.slice(7, -1).split(',').map(Number); tx = p[4] || 0; ty = p[5] || 0; }
    const L = resolveLen(s.left, r.width), T = resolveLen(s.top, r.height);
    if (L === null || T === null) return null;
    const x = r.left + L + tx, y = r.top + T + ty;
    return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h,
      url: (s.backgroundImage || '').includes('url('), bgSize: s.backgroundSize || '' };
  }
  function inkOf(box, includeControls, clipVertToBox) {
    const br = rectOf(box);
    const rects = [];
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.trim()) continue;
      const p = n.parentElement;
      if (!p || hiddenSelf(p)) continue;
      if (p.closest('svg')) continue;
      if (p.closest('[aria-hidden="true"]')) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) if (r.width > 0.5 && r.height > 0.5) rects.push(r);
    }
    const mediaSel = 'img,svg,canvas,video,input,select,textarea' + (includeControls ? ',button,a[href]' : '');
    for (const el of box.querySelectorAll(mediaSel)) {
      if (!isVisible(el)) continue;
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      rects.push(r);
    }
    for (const el of [box, ...box.querySelectorAll('*')]) {
      for (const which of ['::before', '::after']) {
        const pb = pseudoBox(el, which);
        if (pb && pb.url) rects.push({ left: pb.left, top: pb.top, right: pb.right, bottom: pb.bottom, width: pb.width, height: pb.height });
      }
    }
    let list = rects;
    if (clipVertToBox) list = rects.filter(r => r.bottom > br.top + 0.5 && r.top < br.bottom - 0.5);
    if (!list.length) return null;
    let l = 1e9, t = 1e9, r2 = -1e9, b = -1e9;
    for (const x of list) { l = Math.min(l, x.left); t = Math.min(t, x.top); r2 = Math.max(r2, x.right); b = Math.max(b, x.bottom); }
    if (clipVertToBox) { t = Math.max(t, br.top); b = Math.min(b, br.bottom); }
    return { left: round(l - br.left), top: round(t - br.top), right: round(br.right - r2), bottom: round(br.bottom - b) };
  }
  function padNum(v) { const n = parseFloat(v); return isNaN(n) ? 0 : n; }

  const padViol = [];
  const padChecked = { panel: 0, card: 0, button: 0, chip: 0 };
  const CIRC = '.v9-roundbtn,.v9-iconbtn,.v9-chipbtn,.v9-petring,.v9-minimap,.v9-act,.abtn,.v59-back,.v59-more,.v96-tkbtn,.m3-help-btn,.v153-m3-booster,.v161hi-cbtn'; /* v153: 스위트 팡팡! 부스터 독 — v96-tkbtn 과 같은 46px 원형 3D 아이콘 버튼(아이콘 비율 검사 전용) · v163: 집 실내 ⟲·⟳ 회전 원형 버튼(.v161hi-cbtn) 등재 */
  /* v139: v101-rm-badge = 로드맵 상단 제목 블록('타일 킹' + '달빛 정원문 · N단계 도전 중', 배경·테두리 없는 텍스트) — 칩이 아니다 */
  const CHIP_EXCLUDE = /(^|\s)(v98-badge|v98-qtag|v98-chips|v96-meta-chips|v120-stages|cplftue-badge|v9-chiprow|v101-rm-badge)(\s|$)/;
  /* v141: 칩 클래스 토큰 판정 — 기존 [class*="tag"] 이 'v96-stage'·'m3-stage'·'gacha-stage' 같은 스테이지
     컨테이너까지 칩으로 오탐(안여백 5/10·line-height 1.25 검사)하던 셀렉터 버그를 정확한 토큰 매칭으로 분리.
     칩 = 클래스 토큰이 chip/badge/pill/tag 로 끝나는 요소 (ac-chip · v96-tag · sk-stage-tag · ct3-badge …) */
  const clsOf = (el) => (el && el.getAttribute ? (el.getAttribute('class') || '') : '');
  const CHIP_TOKEN_RE = /(^|\s)[^\s]*(chip|badge|pill|tag)(?=\s|$)/;
  const isChipEl = (el) => CHIP_TOKEN_RE.test(clsOf(el));
  const hasChipChild = (el) => { for (const d of el.querySelectorAll('[class]')) if (isChipEl(d)) return true; return false; };
  const tol = SPEC.padTolPx;

  function pushPad(kind, el, side, actual, min, extra) {
    padViol.push(Object.assign({ kind, name: label(el), side, actual: round(actual), min, text: ((el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20)) }, extra || {}));
  }
  function checkInk(kind, el, mins, opts2) {
    const ink = inkOf(el, true, kind === 'panel');
    if (!ink) return false;
    const sides = [['top', ink.top, mins.v], ['bottom', ink.bottom, mins.v], ['left', ink.left, mins.h], ['right', ink.right, mins.h]];
    for (const [side, actual, min] of sides) {
      if (opts2 && opts2.skipBottom && side === 'bottom') continue;
      if (actual < min - tol) pushPad(kind, el, side, actual, min);
    }
    if (opts2 && opts2.skipBottom && typeof opts2.bottom === 'number' && opts2.bottom < mins.v - tol) {
      pushPad(kind, el, 'bottom', opts2.bottom, mins.v);
    }
    return true;
  }
  function checkPanel(el) {
    if (!fullVisible(el, 0.95)) return false;
    padChecked.panel++;
    const ink = inkOf(el, true, true);
    if (!ink) return true;
    let bottom;
    let scrollerPad = null;
    for (const d of el.querySelectorAll('*')) {
      const s = cs(d);
      if (!/(auto|scroll)/.test(s.overflowY)) continue;
      if (d.clientHeight < 20) continue;
      if (d.scrollHeight > d.clientHeight + 4) scrollerPad = Math.max(scrollerPad === null ? 0 : scrollerPad, padNum(s.paddingBottom));
    }
    if (scrollerPad !== null) bottom = scrollerPad;
    else bottom = Math.max(ink.bottom, padNum(cs(el).paddingBottom));
    const checks = [['top', ink.top, SPEC.panel.v], ['left', ink.left, SPEC.panel.h], ['right', ink.right, SPEC.panel.h], ['bottom', bottom, SPEC.panel.v]];
    for (const [side, actual, min] of checks) {
      if (actual < min - tol) pushPad('panel', el, side, actual, min);
    }
    return true;
  }
  function checkCard(el) {
    if (!fullVisible(el, 0.8)) return false;
    padChecked.card++;
    checkInk('card', el, SPEC.card);
    return true;
  }
  function checkButton(el) {
    if (!fullVisible(el, 0.8)) return false;
    padChecked.button++;
    const r = rectOf(el);
    if (r.height < SPEC.button.minH - 0.5) {
      padViol.push({ kind: 'button', name: label(el), side: 'height', actual: round(r.height), min: SPEC.button.minH,
        text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 20) });
    }
    checkInk('button', el, SPEC.button);
    return true;
  }
  function checkChip(el) {
    if (!fullVisible(el, 0.8)) return false;
    padChecked.chip++;
    checkInk('chip', el, SPEC.chip);
    const s = cs(el);
    const fs = parseFloat(s.fontSize) || 12;
    const lh = s.lineHeight === 'normal' ? 1.2 : (parseFloat(s.lineHeight) || 12) / fs;
    if (lh < SPEC.chip.lineHeight - 0.02) {
      padViol.push({ kind: 'chip', name: label(el), side: 'line-height', actual: round(lh), min: SPEC.chip.lineHeight,
        text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 20) });
    }
    return true;
  }

  /* v141: 미니게임 보드 조각(매치-3 젤리 셀·타일) — 게임 플레이 조각이지 UI 버튼 박스가 아님 (9/14 안여백 판정 제외) */
  const BOARD_PIECE = '.m3-cell, .m3-tile';
  for (const el of all) {
    const tag = el.tagName.toLowerCase();
    if (SKIP_TAG.test(tag)) continue;
    if (el.closest && el.closest('svg')) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    if (!isVisible(el)) continue;
    if (el.matches(BOARD_PIECE) || (el.closest && el.closest(BOARD_PIECE))) continue;

    /* 큰 카드·모달 패널 */
    if (el.matches('.v9-modal.open .v9-sheet, .v9-hudmenu.open, .v9-hudmenu.open .v9-hudmenu')) {
      checkPanel(el);
      continue;
    }
    /* 일반 카드 */
    if (el.matches('.arc-card, .shop-card, .theme-card, .ct3-card, .bag-item, .ps-card')) {
      checkCard(el);
      continue;
    }
    /* 원형 아이콘 버튼은 아이콘 비율 검사 전용 (버튼 안여백 규칙 제외) */
    if (el.matches(CIRC) || (el.closest && el.closest(CIRC))) continue;
    /* 배지·칩 */
    if (isChipEl(el) || el.matches('.v120-stg')) {
      const cls = clsOf(el);
      if (CHIP_EXCLUDE.test(cls)) continue;
      if (hasChipChild(el) || el.querySelector('.v120-stg')) continue;
      if (!(el.innerText || '').trim() && !el.querySelector('img,svg')) continue;
      checkChip(el);
      continue;
    }
    /* 버튼 (테두리/배경 있는 박스형) */
    if (tag === 'button') {
      const cls = (el.className || '').toString();
      if (isChipEl(el) || /(^|\s)v120-stg(\s|$)/.test(cls)) continue; // 위 칩 규칙에서 처리
      const s = cs(el);
      const bg = s.backgroundColor;
      const hasBg = bg && bg !== 'transparent' && !/^rgba\(0, 0, 0, 0\)$/.test(bg);
      const hasBd = padNum(s.borderTopWidth) + padNum(s.borderLeftWidth) > 0;
      if (!hasBg && !hasBd) continue;
      checkButton(el);
    }
  }

  /* =====================================================================
   * 4) icon_ratio_violations — 보이는 원형 버튼(상단·액션) 내부 이미지/SVG/::before 아이콘
   *    지름 대비 60~66% · 정중앙
   * ===================================================================== */
  const iconViol = [];
  const iconSkipped = [];
  let iconChecked = 0;
  for (const el of all) {
    if (el.tagName !== 'BUTTON') continue;
    if (!isVisible(el)) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    const r = rectOf(el);
    if (r.width < 24 || r.height < 24) continue;
    if (Math.abs(r.width - r.height) > 6) continue;
    const s = cs(el);
    let circular = false;
    const br = (s.borderRadius || '').trim();
    if (br.endsWith('%')) circular = parseFloat(br) >= 45;
    else {
      const m = br.match(/^([\d.]+)px/);
      circular = !!m && parseFloat(m[1]) >= 0.45 * Math.min(r.width, r.height);
    }
    if (!circular) continue;
    const d = Math.min(r.width, r.height);
    let icon = null;
    for (const k of el.querySelectorAll('img,svg')) {
      const kt = k.tagName.toLowerCase();
      if (kt !== 'img' && k.closest('svg') && k.closest('svg') !== k) continue;
      if (!isVisible(k)) continue;
      const kr = k.getBoundingClientRect();
      if (kr.width < 2 || kr.height < 2) continue;
      const area = kr.width * kr.height;
      if (!icon || area > icon.area) {
        icon = { type: kt, area, w: kr.width, h: kr.height,
          cx: kr.left + kr.width / 2 - (r.left + r.width / 2),
          cy: kr.top + kr.height / 2 - (r.top + r.height / 2) };
      }
    }
    if (!icon) {
      for (const which of ['::before', '::after']) {
        const ps = cs(el, which);
        if (!ps || !(ps.backgroundImage || '').includes('url(')) continue;
        const pb = pseudoBox(el, which);
        if (!pb) continue;
        let vw = pb.width, vh = pb.height;
        const m = (ps.backgroundSize || '').trim().match(/^([\d.]+)px\s+([\d.]+)px$/);
        if (m) { vw = parseFloat(m[1]); vh = parseFloat(m[2]); }
        icon = { type: which, w: vw, h: vh,
          cx: pb.left + pb.width / 2 - (r.left + r.width / 2),
          cy: pb.top + pb.height / 2 - (r.top + r.height / 2) };
        break;
      }
    }
    if (!icon) { iconSkipped.push(label(el)); continue; }
    iconChecked++;
    const ratio = Math.max(icon.w, icon.h) / d;
    const lo = SPEC.icon.minRatio - SPEC.icon.ratioTol, hi = SPEC.icon.maxRatio + SPEC.icon.ratioTol;
    const cTol = Math.max(SPEC.icon.centerPx, d * SPEC.icon.centerPct);
    const ratioBad = ratio < lo || ratio > hi;
    const centerBad = Math.abs(icon.cx) > cTol || Math.abs(icon.cy) > cTol;
    if (ratioBad || centerBad) {
      iconViol.push({ name: label(el), diameter: round(d), icon: icon.type, iconSize: [round(icon.w), round(icon.h)],
        ratioPct: round(ratio * 100), ratioOk: !ratioBad,
        centerOffset: [round(icon.cx), round(icon.cy)], centerOk: !centerBad, centerTol: round(cTol) });
    }
  }

  /* =====================================================================
   * 5) darkmode_safe — 웜크림 HUD/버튼/알약 표면 휘도 + <meta name="color-scheme">
   * ===================================================================== */
  const metaEl = document.querySelector('meta[name="color-scheme"]');
  const metaContent = metaEl ? (metaEl.getAttribute('content') || '') : null;
  const metaOk = /(^|\s)light(\s|$)/i.test(metaContent || '') && !/dark/i.test(metaContent || '');
  function parseColor(str) {
    const m = (str || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(x => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function luminance(c) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function effectiveBg(el) {
    let p = el, g = 0;
    while (p && p !== document.documentElement && g++ < 40) {
      const c = parseColor(cs(p).backgroundColor);
      if (c && c.a >= 0.5) return { color: c, source: label(p) };
      p = p.parentElement;
    }
    const bc = parseColor(cs(document.body).backgroundColor);
    return { color: bc || { r: 255, g: 255, b: 255, a: 1 }, source: 'body' };
  }
  /* 밝은 웜크림 표면이어야 하는 HUD/버튼/알약 (teal 주 버튼·스킬 버튼은 설계상 진한 색이라 제외) */
  const CREAM_SEL = '.v9-minimap, .v9-roundbtn, .v9-chiprow, .v9-zone, .v9-iconbtn, .v9-petring, .v105-qtoggle, .v9-infochip, .hm-item, .v9-sheet, .v9-hudmenu, .v9-back, .mbtn.toggle:not(.on), .seg:not(.on), .arc-card, .v9-toast, .cplftue-badge, .v98-map-btn, .v96-hbtn, .v9-act:not(.sub.skill):not(.ctx)';
  const darkChecked = [];
  const darkInv = [];
  if (opts.dark) {
    for (const el of all) {
      if (!el.matches) continue;
      let hit = false;
      try { hit = el.matches(CREAM_SEL); } catch (e) { hit = false; }
      if (!hit) continue;
      if (!isVisible(el)) continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      const bg = effectiveBg(el);
      const lum = luminance(bg.color);
      darkChecked.push({ name: label(el), lum: round(lum), bg: `rgb(${Math.round(bg.color.r)}, ${Math.round(bg.color.g)}, ${Math.round(bg.color.b)})`, src: bg.source });
      if (lum < SPEC.darkMinLuminance) darkInv.push({ name: label(el), lum: round(lum), bg: `rgb(${Math.round(bg.color.r)}, ${Math.round(bg.color.g)}, ${Math.round(bg.color.b)})`, from: bg.source });
    }
  }
  const minLum = darkChecked.length ? Math.min(...darkChecked.map(x => x.lum)) : null;
  const darkSafe = opts.dark ? (metaOk && darkInv.length === 0) : null;

  return {
    state: opts.state,
    viewport: [VW, VH],
    candidates: { roots: roots.length, overlap: ovCand.length, padChecked, iconChecked },
    overlap: { count: overlapPairs.length, pairs: overlapPairs.slice(0, 60) },
    clip: { count: clipViol.length, items: clipViol.slice(0, 60) },
    padding: { count: padViol.length, items: padViol.slice(0, 120), checked: padChecked },
    icon: { count: iconViol.length, items: iconViol.slice(0, 40), checked: iconChecked, skipped: iconSkipped.slice(0, 20) },
    dark: { metaContent, metaOk, minLum, inverted: darkInv.slice(0, 30), invertedCount: darkInv.length, checked: darkChecked.length, safe: darkSafe },
  };
}

/* =========================================================================
 * Node 러너
 * ========================================================================= */
const STATE_SCOPES = {
  'title':          ['#titleScr'],
  'first-run':      ['#hud', '#v105Quick'],
  'main-collapsed': ['#hud', '#v105Quick'],
  'main-expanded':  ['#hud', '#v105Quick'],
  'toast':          ['#hud', '#v105Quick'],
  'hud-menu':       ['#hudMenu'],
  'settings':       ['#menuModal'],
  'arcade-hub':     ['#arcadeHubModal'],
  'gacha':          ['#gachaModal'],
  'roadmap':        ['#v101Roadmap'],
  'cafe':           ['#cafeUI', '#toastLayer', '#v96Retort', '#v96Npc'],
  'cafe-npc':       ['#cafeUI', '#toastLayer', '#v96Retort', '#v96Npc'],
  'rush':           ['#arcadePlay', '#cplFtueTip'],
  /* v141: 미니게임 4종 실플레이 화면 — #arcadePlay 안의 보이는 HUD 전부(숨은 다른 게임 HUD 는 display:none 이라 자동 제외) */
  'match3':         ['#arcadePlay', '#cplFtueTip'],
  'tileking':       ['#arcadePlay', '#cplFtueTip'],
  'survival':       ['#arcadePlay', '#cplFtueTip'],
  /* v148(#44008·#65804): 아쿠아 하단 4요소(부스트 · 행운/XP 슬림 바 · 알까기 · 아쿠아 방) + 접힌 1위 칩까지 전쌍 검사 —
     #aqSlimBar·#aqTraitsFx·#aqRankChip 은 #arcadePlay 바깥(body 직속)이라 명시적으로 포함해야 쌍 검사에 들어온다 */
  'aqua':           ['#arcadePlay', '#cplFtueTip', '#aqTraitsFx', '#aqSlimBar', '#aquaRoomBtn', '#aqEggBtn', '#aqRankChip', '#aqV168Chips', '#aqChestTimer', '#aqGoldEggBar', '#aqHatchBtn'],
  /* v142: 보스 HP 바 실전 상태 — 펫 러시 보스 바(#rushBoss) ↔ 상단 부제, 펫 서바이벌 보스 바(#svBoss) ↔ FEVER·HP 바 비겹침 영구 검증 */
  'rush-boss':      ['#arcadePlay', '#cplFtueTip'],
  'survival-boss':  ['#arcadePlay', '#cplFtueTip'],
  'arena':          ['#hud', '#arenaUI'],
  /* v141: 펼친 HUD 카드 + FTUE 진행 행(건너뛰기 칩) — 실기기 43895 (위 모서리·칩 겹침·코인 간격) */
  'hud-expanded-ftue': ['#hud', '#v105Quick'],
  /* v163: v162 병렬 2 라이브 감사에서 측정 밖이던 7화면 편입 — clip · 안여백 · 원형 아이콘 비율 영구 차단 */
  'svPrep':         ['#svPrepModal'],
  'worldhub':       ['#v153WorldModal'],
  'wardrobe':       ['#v153WardrobeModal'],
  'attendance':     ['#flCard'],
  'house-card':     ['#v152mhModal'],
  'village-house':  ['#v161HouseInterior'],
  'dungeon':        ['#hud', '#dungeonUI'],
};

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { url: process.env.GATE_URL || '' };
  for (const a of args) {
    if (a.startsWith('--url=')) out.url = a.slice(6);
    else if (!a.startsWith('--') && !out.url) out.url = a;
  }
  if (!out.url) out.url = 'https://scbaek-bit.github.io/fantasy-3d-world/';
  return out;
}

const J = (page, fn, arg) => Promise.race([
  page.evaluate(fn, arg).catch(() => null),
  new Promise(res => setTimeout(() => res(null), 12000)),
]);
function evalT(page, fn, arg, ms) {
  return Promise.race([
    page.evaluate(fn, arg),
    new Promise((_, rej) => setTimeout(() => rej(new Error('evaluate timeout ' + (ms || 8000) + 'ms')), ms || 8000)),
  ]);
}
async function waitFor(page, fn, timeout, arg) {
  const ms = timeout || 15000;
  try {
    return await Promise.race([
      page.waitForFunction(fn, arg === undefined ? null : arg, { timeout: ms }).then(() => true).catch(() => false),
      new Promise(res => setTimeout(() => res(false), ms + 800)),
    ]);
  } catch (e) { return false; }
}
/* Node 타이머 기반 대기 (Playwright 드라이버가 바빠도 항상 해제) */
const sleep = (page, ms) => new Promise(res => setTimeout(res, ms));

async function boot(page, url) {
  await Promise.race([
    page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch(e => { throw e; }),
    new Promise((_, rej) => setTimeout(() => rej(new Error('goto timeout 130s')), 130000)),
  ]);
  const t0 = Date.now();
  let done = false, last = {};
  while (Date.now() - t0 < 150000) {
    try {
      last = await evalT(page, () => {
        const l = document.getElementById('loading');
        return {
          done: !!((l && l.classList.contains('done')) || (window.FANTASY && window.FANTASY.ready === true)),
          pct: (document.getElementById('loadPercent') || {}).textContent || '',
          sub: (document.getElementById('loadSub') || {}).textContent || '',
        };
      }, null, 4000);
    } catch (e) { last = { err: String(e.message || e).slice(0, 80) }; }
    if (last && last.done) { done = true; break; }
    await sleep(page, 900);
  }
  if (!done) throw new Error('loading timeout ' + JSON.stringify(last));
  /* 주 UI 폰트(여기어때 잘난체 = YGJalnan) 로딩 완료까지 대기 — 폰트 메트릭 기준 측정 */
  for (let i = 0; i < 16; i++) {
    let okFont = false;
    try { okFont = await evalT(page, () => !!(document.fonts && document.fonts.check('12px YGJalnan')), null, 3000); } catch (e) {}
    if (okFont) break;
    await sleep(page, 500);
  }
  await sleep(page, 850);
}

async function skipFtueAndPoke(page) {
  await J(page, () => {
    try { window.FANTASY && FANTASY.api && FANTASY.api.ftueSkip && FANTASY.api.ftueSkip(); } catch (e) {}
    try { window.CPL_FTUE && CPL_FTUE.skip && CPL_FTUE.skip(); } catch (e) {}
    for (let i = 0; i < 8; i++) {
      const b = document.getElementById('pokeNext');
      const p = document.getElementById('poke');
      if (b && p && p.classList.contains('on')) b.click(); else break;
    }
  });
  await sleep(page, 500);
  /* FTUE 안내 토스트가 사라진 뒤 측정하도록 대기 (결정론) */
  for (let i = 0; i < 10; i++) {
    const visibleToast = await J(page, () => [...document.querySelectorAll('#toastLayer .v9-toast')].some(t => {
      const cs = getComputedStyle(t); const r = t.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && r.width > 1 && r.height > 1;
    }));
    if (!visibleToast) break;
    await sleep(page, 300);
  }
}

async function closeOpenModals(page) {
  await J(page, () => {
    try { window.FANTASY && FANTASY.api && FANTASY.api.closeMenu && FANTASY.api.closeMenu(); } catch (e) {}
    try { window.FANTASY && FANTASY.api && FANTASY.api.closeHudMenu && FANTASY.api.closeHudMenu(); } catch (e) {}
    document.querySelectorAll('.v9-modal.open').forEach(m => { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); });
  });
  await sleep(page, 350);
}

async function runConfig(browser, cfg, states, url, shotsDir) {
  const ctx = await browser.newContext({
    viewport: { width: cfg.w, height: cfg.h },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    colorScheme: cfg.scheme,
  });
  /* 측정 결정론: 외부 Google Fonts CSS 는 차단(주 폰트 YGJalnan 은 jsdelivr @font-face) —
     네트워크 지연으로 DOMContentLoaded 가 멈추는 것을 막는다. */
  try { await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); } catch (e) {}
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e.message || e).slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error' && !/THREE\.WebGLProgram|VALIDATE_STATUS/.test(m.text())) pageErrors.push('console:' + m.text().slice(0, 160)); });

  const results = [];
  const setupIssues = [];
  const want = new Set(states);
  const runStart = Date.now();

  async function snap(name) {
    if (!want.has(name)) return;
    const scopes = STATE_SCOPES[name];
    if (!scopes) return;
    let data;
    try {
      data = await evalT(page, collectState, { state: name, scopes, dark: cfg.scheme === 'dark', spec: SPEC }, 40000);
    } catch (e) {
      setupIssues.push(`${name}: collect 실패 ${String(e.message || e).slice(0, 140)}`);
      return;
    }
    data.config = cfg.id;
    if (!data.candidates.roots) setupIssues.push(`${name}: 스코프 루트 미노출(roots=0)`);
    results.push(data);
    if (shotsDir) {
      try { fs.mkdirSync(shotsDir, { recursive: true }); await page.screenshot({ path: path.join(shotsDir, `${cfg.id}-${name}.png`) }); } catch (e) {}
    }
    const line = `[${cfg.id}] +${Math.round((Date.now()-runStart)/1000)}s ${name.padEnd(15)} roots=${data.candidates.roots} overlap=${data.overlap.count} clip=${data.clip.count} padding=${data.padding.count} icon=${data.icon.count} darkSafe=${data.dark.safe} (iconChk=${data.icon.checked}, panel=${data.padding.checked.panel}/card=${data.padding.checked.card}/btn=${data.padding.checked.button}/chip=${data.padding.checked.chip})`;
    console.log(line);
  }

  const FIELD_STATES = ['first-run', 'main-collapsed', 'main-expanded', 'hud-menu', 'settings', 'arcade-hub', 'gacha', 'roadmap', 'cafe', 'rush', 'arena', 'match3', 'tileking', 'survival', 'aqua', 'hud-expanded-ftue', 'rush-boss', 'survival-boss', 'svPrep', 'worldhub', 'wardrobe', 'attendance', 'house-card', 'village-house', 'dungeon'];
  const needField = FIELD_STATES.some(s => want.has(s));
  const needAfterFirst = ['main-collapsed', 'main-expanded', 'hud-menu', 'settings', 'arcade-hub', 'gacha', 'roadmap', 'cafe', 'rush', 'arena', 'match3', 'tileking', 'survival', 'aqua', 'hud-expanded-ftue', 'rush-boss', 'survival-boss', 'svPrep', 'worldhub', 'wardrobe', 'attendance', 'house-card', 'village-house', 'dungeon'].some(s => want.has(s));
  const needLater = ['arcade-hub', 'gacha', 'roadmap', 'cafe', 'rush', 'arena', 'match3', 'tileking', 'survival', 'aqua', 'rush-boss', 'survival-boss', 'svPrep', 'worldhub', 'wardrobe', 'attendance', 'house-card', 'village-house', 'dungeon'].some(s => want.has(s));

  try {
    await boot(page, url);

    /* 1. 타이틀 */
    await snap('title');
    if (!needField) return await finish();

    /* 게임 진입 (저장 초기화 상태 기준 — creatorDone 스킵 후 startDirect, 타이틀 준비 타이밍 재시도) */
    let inField = false;
    for (let i = 0; i < 12; i++) {
      try {
        await evalT(page, () => {
          try { if (window.CPL && CPL.game) CPL.game.creatorDone = true; } catch (e) {}
          try { if (window.FANTASY && FANTASY.api) FANTASY.api.startDirect(); } catch (e) {}
        }, null, 10000);
      } catch (e) { /* 렌더링 바쁨 → 재시도 */ }
      if (await waitFor(page, () => document.body.classList.contains('mode-field') || (window.CPL && CPL.app && CPL.app.mode === 'field'), 2000)) { inField = true; break; }
      await sleep(page, 600);
    }
    if (!inField) setupIssues.push('field 진입 실패');
    await sleep(page, 1700);

    /* 2. 첫 진입 (FTUE 배지 + 튜토리얼 대화 카드 포함) */
    await snap('first-run');
    if (!needAfterFirst) return await finish();

    /* 2-1. v141: 펼친 HUD 카드 + FTUE 진행 행(건너뛰기 칩) — 실기기 43895 */
    if (want.has('hud-expanded-ftue')) {
      await J(page, () => { if (document.body.classList.contains('tr-collapsed')) { const b = document.getElementById('trToggle'); if (b) b.click(); } });
      await sleep(page, 420);
      await J(page, () => { if (document.body.classList.contains('chips-collapsed')) { const b = document.getElementById('chipsToggle'); if (b) b.click(); } });
      await sleep(page, 700);
      await snap('hud-expanded-ftue');
      await J(page, () => { try { CPL.UI.setChipsCollapsed(true); } catch (e) {} const b = document.getElementById('trToggle'); if (!document.body.classList.contains('tr-collapsed') && b) b.click(); });
      await sleep(page, 450);
    }

    await skipFtueAndPoke(page);

    /* 3. 본게임 접힘 */
    await snap('main-collapsed');

    /* 3-1. 토스트 표시 상태 (토스트 × HUD 겹침 검사) */
    if (want.has('toast')) {
      await J(page, () => { try { CPL.UI.toast('UI 품질 게이트 토스트', 'good'); } catch (e) {} });
      await sleep(page, 380);
      await snap('toast');
      for (let i = 0; i < 12; i++) {
        const still = await J(page, () => [...document.querySelectorAll('#toastLayer .v9-toast')].some(t => +getComputedStyle(t).opacity > 0.05));
        if (!still) break;
        await sleep(page, 250);
      }
    }

    /* 4. 본게임 펼침 (우상단 + 좌상단 칩 + 퀵슬롯) — v142: 펼친 카드 위로 필드 토스트가 겹치지 않는지도 상시 검사(결정론)
       (v142 통합 보정: 토스트 layer 는 펼친 카드 bottom + 8px — `--v142-toast-top`, petland-v125-hud.js tick) */
    if (want.has('main-expanded')) {
      await J(page, () => { const b = document.getElementById('trToggle'); if (b) b.click(); });
      await sleep(page, 420);
      await J(page, () => { const b = document.getElementById('chipsToggle'); if (b) b.click(); });
      await sleep(page, 600);
      await J(page, () => { try { CPL.UI.toast('UI 품질 게이트 토스트', 'good'); } catch (e) {} });
      await sleep(page, 380);
      await snap('main-expanded');
      for (let i = 0; i < 14; i++) {
        const still = await J(page, () => [...document.querySelectorAll('#toastLayer .v9-toast')].some(t => +getComputedStyle(t).opacity > 0.05));
        if (!still) break;
        await sleep(page, 250);
      }
    }

    /* 5. 전체 메뉴 (HUD 드로어) */
    if (want.has('hud-menu')) {
      await J(page, () => { try { FANTASY.api.openHudMenu(); } catch (e) {} });
      let hmOpen = await waitFor(page, () => { const m = document.getElementById('hudMenu'); return m && m.classList.contains('open'); }, 2000);
      if (!hmOpen) {
        await J(page, () => { const b = document.getElementById('btnHudMenu'); if (b) b.click(); });
        hmOpen = await waitFor(page, () => { const m = document.getElementById('hudMenu'); return m && m.classList.contains('open'); }, 2000);
      }
      if (!hmOpen) setupIssues.push('전체 메뉴 열기 실패');
      await waitFor(page, () => { const m = document.getElementById('hudMenu'); if (!m) return false; const s = getComputedStyle(m); return s.visibility === 'visible' && +s.opacity > 0.9; }, 3500);
      await sleep(page, 350);
      await snap('hud-menu');
      await J(page, () => { try { FANTASY.api.closeHudMenu(); } catch (e) {} });
      await sleep(page, 350);
    }

    /* 6. 설정 모달 */
    if (want.has('settings')) {
      await closeOpenModals(page);
      let menuOpen = false;
      for (let attempt = 0; attempt < 3 && !menuOpen; attempt++) {
        await J(page, () => { try { FANTASY.api.openMenu(); } catch (e) {} });
        menuOpen = await waitFor(page, () => { const m = document.getElementById('menuModal'); return m && m.classList.contains('open'); }, 1500);
        if (!menuOpen) {
          await closeOpenModals(page);
          await J(page, () => { const b = document.getElementById('btnMenu'); if (b) b.click(); });
          menuOpen = await waitFor(page, () => { const m = document.getElementById('menuModal'); return m && m.classList.contains('open'); }, 1500);
        }
        if (!menuOpen) await sleep(page, 300);
      }
      if (!menuOpen) setupIssues.push('설정 모달 열기 실패');
      await waitFor(page, () => { const m = document.getElementById('menuModal'); if (!m) return false; const s = getComputedStyle(m); return +s.opacity > 0.9; }, 3500);
      await sleep(page, 450);
      await snap('settings');
      await closeOpenModals(page);
    }
    /* 6-1. 보물 뽑기 모달 (#gachaModal) — v140: 360×640 세로 스크롤 포함 */
    if (want.has('gacha')) {
      await closeOpenModals(page);
      await J(page, () => {
        try {
          /* v135 리뉴얼 뽑기 화면 = V96.openGacha (hmGacha 클릭 시 v96-meta 리스너가 부르는 실제 경로) */
          const V = window.CPL && CPL.V96;
          if (V && typeof V.openGacha === 'function') V.openGacha();
          else if (window.CPL && CPL.UI && typeof CPL.UI.openGacha === 'function') CPL.UI.openGacha();
          else if (window.FANTASY && FANTASY.api && FANTASY.api.gachaOpen) FANTASY.api.gachaOpen();
          else if (window.FANTASY && FANTASY.api && FANTASY.api.openGacha) FANTASY.api.openGacha();
        } catch (e) {}
      });
      const gachaOpen = await waitFor(page, () => {
        const m = document.getElementById('gachaModal'); if (!m || !m.classList.contains('open')) return false;
        const s = getComputedStyle(m);
        return +s.opacity > 0.9 && !!document.getElementById('gachaGo') && !!document.getElementById('v96GachaRates') && !!document.querySelector('#gachaPreview .gc-pv');
      }, 5000);
      if (!gachaOpen) setupIssues.push('보물 뽑기 열기 실패');
      await sleep(page, 450);
      await snap('gacha');
      await J(page, () => { try { const m = document.getElementById('gachaModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } } catch (e) {} });
      await sleep(page, 300);
    }
    /* 6-2. 미니게임 단계 지도 모달 (#v101Roadmap) — v140 영구 게이트 편입 */
    if (want.has('roadmap')) {
      await closeOpenModals(page);
      await J(page, () => { try { const R = window.CPL && CPL.V101; if (R && typeof R.openRoadmap === 'function') R.openRoadmap('tileking'); } catch (e) {} });
      const rmOpen = await waitFor(page, () => {
        const m = document.getElementById('v101Roadmap'); if (!m || !m.classList.contains('open')) return false;
        const s = getComputedStyle(m);
        return +s.opacity > 0.9 && !!m.querySelector('#v101RmBody .v101-rm-map svg');
      }, 5000);
      if (!rmOpen) setupIssues.push('미니게임 단계 열기 실패');
      await sleep(page, 900); /* 마커 hop(320ms 타이머) + 지도 자동 스크롤 안정 */
      await snap('roadmap');
      await J(page, () => { try { const m = document.getElementById('v101Roadmap'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } } catch (e) {} });
      await sleep(page, 300);
    }
    if (!needLater) return await finish();

    /* 우상단 도구 펼침 (뒤 화면 버튼 클릭 가능하도록) */
    await J(page, () => { if (document.body.classList.contains('tr-collapsed')) { const b = document.getElementById('trToggle'); if (b) b.click(); } });
    await sleep(page, 400);

    /* 7. 오락실 허브 (첫 게임 카드 펼침) */
    if (want.has('arcade-hub')) {
      await J(page, () => { const b = document.getElementById('btnArcade'); if (b) b.click(); });
      await waitFor(page, () => !!document.querySelector('#arcadeHubModal.open') && document.querySelectorAll('#arcadeBody .v98-row').length >= 5, 12000);
      await waitFor(page, () => { const m = document.getElementById('arcadeHubModal'); return m && +getComputedStyle(m).opacity > 0.9; }, 3500);
      await sleep(page, 550);
      await J(page, () => { const r = document.querySelector('#arcadeBody .v98-row.g-tileking .v98-info, #arcadeBody .v98-row .v98-info'); if (r) r.click(); });
      await sleep(page, 750);
      await snap('arcade-hub');
      await closeOpenModals(page);
    }

    /* 7-1. v163: 펫 서바이벌 출전 준비 (#svPrepModal) — v162 병렬 2 감사에서 측정 밖이던 화면 편입 */
    if (want.has('svPrep')) {
      await closeOpenModals(page);
      await J(page, () => { try { FANTASY.api.openSurvivalPrep(1, {}); } catch (e) {} });
      const svpOpen = await waitFor(page, () => !!document.querySelector('#svPrepModal.open'), 8000);
      if (!svpOpen) setupIssues.push('svPrep 열기 실패');
      await waitFor(page, () => { const m = document.getElementById('svPrepModal'); if (!m) return false; const s = getComputedStyle(m); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.9; }, 6000);
      await sleep(page, 700);
      await snap('svPrep');
      await J(page, () => { const b = document.getElementById('svPrepClose'); if (b) b.click(); });
      await sleep(page, 600);
    }

    /* 8. 카페 */
    if (want.has('cafe')) {
      await J(page, () => { try { FANTASY.api.enterCafe(); } catch (e) { const b = document.getElementById('btnCafe'); if (b) b.click(); } });
      const inCafe = await waitFor(page, () => document.body.classList.contains('mode-cafe') || (window.CPL && CPL.app && CPL.app.mode === 'cafe'), 12000);
      if (!inCafe) setupIssues.push('카페 진입 실패');
      await sleep(page, 1700);
      await skipFtueAndPoke(page);
      await sleep(page, 450);
      await snap('cafe');
      /* 8-1. 카페 손님 자막 바(#v96Npc) × 받아치기 바(#v96Retort) × 도구 3버튼 3자 비겹침 (v138) */
      if (want.has('cafe-npc')) {
        await J(page, () => {
          try {
            const bar = document.getElementById('v96Retort');
            if (bar) { bar.classList.add('on'); bar.style.setProperty('display', 'flex', 'important'); }
            let el = document.getElementById('v96Npc');
            if (!el) { el = document.createElement('div'); el.id = 'v96Npc'; el.className = 'v96-npc'; (document.getElementById('hud') || document.body).appendChild(el); }
            clearTimeout(el._t); /* npcTick 3.4초 자동 숨김 타이머가 방금 켠 바를 끄지 않게 고정 */
            el.textContent = '카페 손님: "따뜻한 오후야. 카페에 손님이 북적북적!"';
            el.classList.add('on');
            el._t = setTimeout(() => el.classList.remove('on'), 8000);
          } catch (e) {}
        });
        await sleep(page, 450);
        await snap('cafe-npc');
        await J(page, () => { try { const bar = document.getElementById('v96Retort'); if (bar) bar.style.removeProperty('display'); const el = document.getElementById('v96Npc'); if (el) el.classList.remove('on'); } catch (e) {} });
      }
      await J(page, () => { try { if (window.FANTASY && FANTASY.api && FANTASY.api.exitCafe) FANTASY.api.exitCafe(); else { const b = document.getElementById('cafeExit'); if (b) b.click(); } } catch (e) {} });
      await waitFor(page, () => !document.body.classList.contains('mode-cafe'), 8000);
      await sleep(page, 800);
      await skipFtueAndPoke(page);
    }

    /* 9. 펫 러시 (오락실 미니게임) — v142(#63727): 콤보 배지 + 좌상단 플로팅 토스트(+30 ×3) 동시 표시 상태 검증 */
    if (want.has('rush')) {
      await J(page, () => { try { FANTASY.api.arcadeStart('rush', 1); } catch (e) {} });
      const inRush = await waitFor(page, () => { const a = document.getElementById('arcadePlay'); return a && a.classList.contains('show') && (window.CPL && CPL.app && CPL.app.mode === 'arcade'); }, 15000);
      if (!inRush) setupIssues.push('펫 러시 진입 실패');
      await sleep(page, 4200);
      await J(page, () => { try { if (document.querySelector('#cplFtueTip.on')) document.getElementById('cplFtueTip').classList.remove('on'); } catch (e) {} });
      /* v142: 콤보 5+ 배지(.rush-combo-on → 플로트좌측 정렬) + 데미지 플로트(+30 ×3)를 결정적으로 표시 */
      await J(page, () => { try { const A = window.CPL && CPL.W && CPL.W.arcade; const R = A && A.rush; if (R) { R.combo = 12; R.comboT = 8; } if (A) { A.floats.length = 0; A.floats.push({ id: 990001, text: '+30 ×3', color: '#ffe066', big: true, t: 0 }); } } catch (e) {} });
      await sleep(page, 500);
      await snap('rush');
      await J(page, () => { try { FANTASY.api.arcadeQuit(false); } catch (e) {} });
      await sleep(page, 900);
      await skipFtueAndPoke(page);
    }

    /* 9-B. 미니게임 4종 실플레이 (v141 영구 편입) — 매치-3 · 타일 킹 · 서바이벌 · 아쿠아 */
    const MINIGAMES = [['match3', 'match3Hud'], ['tileking', 'tileHud'], ['survival', 'survivalHud'], ['aqua', 'aquaHud']];
    for (const [gid, hudId] of MINIGAMES) {
      if (!want.has(gid)) continue;
      await closeOpenModals(page);
      await J(page, (g) => { try { FANTASY.api.arcadeStart(g, 1); } catch (e) {} }, gid);
      if (gid === 'aqua') {
        /* v106: 아쿠아는 출전 물고기 선택 모달(#aquaFishPick) 먼저 → [출발!] #aqpkGo 클릭 후 실제 입장 */
        await waitFor(page, () => { const p = document.getElementById('aquaFishPick'); return !!(p && p.classList.contains('open') && document.getElementById('aqpkGo')); }, 8000);
        await sleep(page, 350);
        await J(page, () => { const b = document.getElementById('aqpkGo'); if (b) b.click(); else if (window.CPL && CPL.V106 && CPL.V106.aquaFishPick) CPL.V106.aquaFishPick.start(); });
      }
      const entered = await waitFor(page, (a) => {
        const p = document.getElementById('arcadePlay'); const h = document.getElementById(a.h);
        return !!(p && p.classList.contains('show') && p.getAttribute('data-game') === a.g && h && h.classList.contains('on'));
      }, 15000, { g: gid, h: hudId });
      if (!entered) setupIssues.push(gid + ' 미니게임 진입 실패');
      /* 1줄 팁(#cplFtueTip, TIP_MS 3.5s) 자동 닫힘 + 챕터 배너 종료 + 첫 보드/물고기 등장 안정화 대기 */
      await sleep(page, 4200);
      await waitFor(page, () => !document.querySelector('#cplFtueTip.on'), 2500);
      if (gid === 'survival') await waitFor(page, () => !document.querySelector('#svBanner.on'), 9000);
      await sleep(page, gid === 'aqua' ? 1800 : 1200);
      await snap(gid);
      await J(page, () => { try { FANTASY.api.arcadeQuit(false); } catch (e) {} });
      await sleep(page, 900);
      await skipFtueAndPoke(page);
    }

    /* 9-B2. v163: 던전 (#dungeonUI + #hud) — 던전 상단 HP/MP·도구 격납 검증 (가로 844×390 포함) */
    if (want.has('dungeon')) {
      await closeOpenModals(page);
      await J(page, () => { try { FANTASY.api.enterDungeon(); } catch (e) {} });
      const inDg = await waitFor(page, () => document.body.classList.contains('mode-dungeon') || (window.CPL && CPL.app && CPL.app.mode === 'dungeon'), 12000);
      if (!inDg) setupIssues.push('dungeon 진입 실패');
      await waitFor(page, () => { const d = document.getElementById('dungeonUI'); return !!(d && d.classList.contains('show')); }, 5000);
      await waitFor(page, () => { const d = document.getElementById('dungeonUI'); if (!d) return false; const s = getComputedStyle(d); const r = d.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.9 && r.width > 1 && r.height > 1; }, 5000);
      await sleep(page, 2200);
      await snap('dungeon');
      await J(page, () => { try { FANTASY.api.exitDungeon(); } catch (e) {} });
      await waitFor(page, () => document.body.classList.contains('mode-field'), 8000);
      await sleep(page, 900);
      await skipFtueAndPoke(page);
      await sleep(page, 400);
    }

    /* 9-C. v142: 보스 HP 바 실전 상태 — 펫 러시 · 펫 서바이벌 (보스 바 ↔ 부제·FEVER·HP 비겹침 영구 검증) */
    if (want.has('rush-boss')) {
      await closeOpenModals(page);
      await J(page, () => { try { FANTASY.api.arcadeStart('rush', 1); } catch (e) {} });
      const inRushB = await waitFor(page, () => { const a = document.getElementById('arcadePlay'); return !!(a && a.classList.contains('show') && window.CPL && CPL.app && CPL.app.mode === 'arcade' && a.getAttribute('data-game') === 'rush'); }, 15000);
      if (!inRushB) setupIssues.push('펫 러시(보스) 진입 실패');
      await sleep(page, 4200);
      await waitFor(page, () => !document.querySelector('#cplFtueTip.on'), 2500);
      await J(page, () => { try { const R = CPL.W && CPL.W.arcade && CPL.W.arcade.rush; if (R && R.cfg) R.traveled = R.cfg.length * 0.94; } catch (e) {} });
      /* v164: 보스 HP 바 단일화 — 보스전 표시는 LAST WAR 워로드 바(#lwBossBar.on) 1개 · 구 #rushBoss.on 은 중복으로 꺼짐 */
      const rushBossOn = await waitFor(page, () => { const b = document.getElementById('lwBossBar') || document.getElementById('rushBoss'); return !!(b && b.classList.contains('on')); }, 18000);
      if (!rushBossOn) setupIssues.push('펫 러시 보스 등장 실패');
      await sleep(page, 900);
      await snap('rush-boss');
      await J(page, () => { try { FANTASY.api.arcadeQuit(false); } catch (e) {} });
      await sleep(page, 900);
      await skipFtueAndPoke(page);
    }
    if (want.has('survival-boss')) {
      await closeOpenModals(page);
      await J(page, () => { try { FANTASY.api.arcadeStart('survival', 1); } catch (e) {} });
      const inSvB = await waitFor(page, () => { const p = document.getElementById('arcadePlay'); const h = document.getElementById('survivalHud'); return !!(p && p.classList.contains('show') && p.getAttribute('data-game') === 'survival' && h && h.classList.contains('on')); }, 15000);
      if (!inSvB) setupIssues.push('펫 서바이벌(보스) 진입 실패');
      await sleep(page, 4200);
      await waitFor(page, () => !document.querySelector('#cplFtueTip.on'), 2500);
      await waitFor(page, () => !document.querySelector('#svBanner.on'), 6000);
      await J(page, () => { try { const S = CPL.W && CPL.W.arcade && CPL.W.arcade.sv; if (S) { S.t = Math.max(S.t, 20); S.preBossWarned = true; S.bossT = 0.05; } } catch (e) {} });
      const svBossOn = await waitFor(page, () => { const b = document.getElementById('svBoss'); return !!(b && b.classList.contains('on')); }, 12000);
      if (!svBossOn) setupIssues.push('펫 서바이벌 보스 등장 실패');
      await sleep(page, 900);
      await snap('survival-boss');
      await J(page, () => { try { FANTASY.api.arcadeQuit(false); } catch (e) {} });
      await sleep(page, 900);
      await skipFtueAndPoke(page);
    }

    /* 9-D. v163: 월드허브 → 모험가 옷장 → 출석 7일 → 마이홈 카드 → 3D 집 실내 (v162 병렬 2 감사 편입) */
    if (want.has('worldhub') || want.has('wardrobe') || want.has('attendance') || want.has('house-card') || want.has('village-house')) {
      await closeOpenModals(page);
      await skipFtueAndPoke(page);
      await J(page, () => { if (document.body.classList.contains('tr-collapsed')) { const b = document.getElementById('trToggle'); if (b) b.click(); } });
      await sleep(page, 350);
      if (want.has('worldhub') || want.has('wardrobe')) {
        await J(page, () => { const b = document.getElementById('v153WorldBtn'); if (b) b.click(); });
        const whOpen = await waitFor(page, () => !!document.querySelector('#v153WorldModal.open'), 8000);
        if (!whOpen) setupIssues.push('worldhub 열기 실패');
        await waitFor(page, () => { const m = document.getElementById('v153WorldModal'); if (!m) return false; const s = getComputedStyle(m); return +s.opacity > 0.9; }, 8000);
        await sleep(page, 700);
        await snap('worldhub');
        if (want.has('wardrobe')) {
          await J(page, () => { const b = document.getElementById('v153WhWardrobe'); if (b) b.click(); });
          const wdOpen = await waitFor(page, () => !!document.querySelector('#v153WardrobeModal.open'), 8000);
          if (!wdOpen) setupIssues.push('wardrobe 열기 실패');
          await waitFor(page, () => { const m = document.getElementById('v153WardrobeModal'); if (!m) return false; const s = getComputedStyle(m); return +s.opacity > 0.9; }, 8000);
          await sleep(page, 700);
          await snap('wardrobe');
          await J(page, () => { const b = document.getElementById('v153WdClose'); if (b) b.click(); });
          await sleep(page, 450);
        }
        await J(page, () => { const b = document.getElementById('v153WhClose'); if (b) b.click(); });
        await sleep(page, 500);
      }
      if (want.has('attendance')) {
        await J(page, () => { const c = document.getElementById('flMini'); if (c) c.click(); });
        const flOpen = await waitFor(page, () => { const c = document.getElementById('flCard'); return !!(c && c.classList.contains('open')); }, 6000);
        if (!flOpen) setupIssues.push('attendance 열기 실패');
        await waitFor(page, () => { const c = document.getElementById('flCard'); if (!c) return false; const s = getComputedStyle(c); return s.display !== 'none' && +s.opacity > 0.9; }, 6000);
        await sleep(page, 500);
        await J(page, () => { const card = document.getElementById('flCard'); if (!card) return; const t = [...card.querySelectorAll('button,[role="tab"]')].find((e) => /출석\s*7일/.test(e.textContent)); if (t) t.click(); });
        await sleep(page, 600);
        await snap('attendance');
        await J(page, () => { try { window.FunLoop && FunLoop.closeCard && FunLoop.closeCard(); } catch (e) {} });
        await J(page, () => { try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); } catch (e) {} });
        await sleep(page, 600);
      }
      if (want.has('house-card') || want.has('village-house')) {
        await closeOpenModals(page);
        const tp = await J(page, () => {
          try {
            const VE = window.VillageExpand; const C = window.CPL; const plots = (VE && VE.plots) || [];
            const p = plots.find((x) => x.resident) || plots[0];
            if (!p) return { ok: false };
            C.W.field.player.x = p.door.x; C.W.field.player.z = p.door.z;
            if (C.UI && C.UI.arcade && C.UI.arcade.updateZoneChip) C.UI.arcade.updateZoneChip();
            return { ok: true, id: p.id };
          } catch (e) { return { ok: false, err: String(e).slice(0, 120) }; }
        });
        await sleep(page, 1500);
        await J(page, (id) => { try { window.MyHomeVisit.open(id); } catch (e) {} }, tp && tp.id);
        const hcOpen = await waitFor(page, () => !!document.querySelector('#v152mhModal.open'), 8000);
        if (!hcOpen) setupIssues.push('house-card 열기 실패');
        await waitFor(page, () => { const m = document.getElementById('v152mhModal'); if (!m) return false; const s = getComputedStyle(m); return +s.opacity > 0.9; }, 8000);
        await sleep(page, 700);
        await snap('house-card');
        if (want.has('village-house')) {
          await J(page, () => { const b = document.querySelector('#v152mhModal.open [data-v152mh-act="interior"]'); if (b) b.click(); });
          const hiOpen = await waitFor(page, () => {
            try { if (window.HouseInterior && window.HouseInterior.isOpen && window.HouseInterior.isOpen()) return true; } catch (e) {}
            const ov = document.getElementById('v161HouseInterior');
            if (!ov) return false;
            const s = getComputedStyle(ov); const r = ov.getBoundingClientRect();
            return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.9 && r.width > 1 && r.height > 1;
          }, 15000);
          if (!hiOpen) setupIssues.push('HouseInterior 열기 실패');
          await waitFor(page, () => { const ov = document.getElementById('v161HouseInterior'); if (!ov) return false; const s = getComputedStyle(ov); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.9; }, 8000);
          await sleep(page, 3200);
          await snap('village-house');
          await J(page, () => { const ov = document.getElementById('v161HouseInterior'); const b = ov ? ov.querySelector('button') : null; if (b) b.click(); });
          await sleep(page, 900);
        } else {
          await J(page, () => { const b = document.getElementById('v152mhClose'); if (b) b.click(); });
          await sleep(page, 500);
        }
      }
    }

    /* 10. 결투장 (브런즈 컵 전투) — 출전 파티용 펫/재화 지급 */
    if (want.has('arena')) {
      await closeOpenModals(page);
      await J(page, () => {
        try {
          const a = window.FANTASY.api;
          ['chick', 'fox', 'lion', 'trex', 'dog'].forEach(k => { const e = a.grantPet && a.grantPet(k, 10); if (k === 'chick' && e && window.CPL && CPL.D && CPL.D.setLeader) CPL.D.setLeader(e.uid); });
          a.addCoins && a.addCoins(800);
          if (window.CPL && CPL.D && CPL.D.game) { CPL.D.game.snacks = 3; CPL.D.game.treats = 7; if (CPL.D.game.arcade) CPL.D.game.arcade.tickets = 12; }
          if (window.CPL && CPL.V105 && CPL.V105.refreshQuickBar) CPL.V105.refreshQuickBar();
        } catch (e) {}
      });
      await sleep(page, 350);
      await J(page, () => { const b = document.getElementById('btnHudMenu'); if (b) b.click(); });
      await waitFor(page, () => { const m = document.getElementById('hudMenu'); return m && m.classList.contains('open'); }, 2500);
      await sleep(page, 450);
      await J(page, () => { const b = document.getElementById('hmArena'); if (b) b.click(); });
      const inArena = await waitFor(page, () => document.body.classList.contains('mode-arena') || (window.CPL && CPL.app && CPL.app.mode === 'arena'), 10000);
      if (inArena) {
        await sleep(page, 800);
        await J(page, () => { const b = document.querySelector('#cupList [data-cup-go="bronze"]') || document.querySelector('#cupList button'); if (b) b.click(); });
        const fighting = await waitFor(page, () => window.FANTASY && FANTASY.api && FANTASY.api.arenaState && FANTASY.api.arenaState().state === 'fight', 20000);
        if (process.env.GATE_DEBUG) console.log('   arenaState:', await J(page, () => { try { const a = FANTASY.api.arenaState(); return a.state + '/' + a.roundText + '/cup=' + a.cup + '/fighters=' + (a.fighters ? a.fighters.length : -1); } catch (e) { return 'ERR ' + e.message; } }));
        if (!fighting) setupIssues.push('결투장 전투 진입 실패');
        await sleep(page, 1500);
        await snap('arena');
      } else {
        setupIssues.push('결투장 진입 실패');
      }
      await J(page, () => { try { FANTASY.api.arenaForfeit && FANTASY.api.arenaForfeit(); } catch (e) {} try { FANTASY.api.exitArena && FANTASY.api.exitArena(); } catch (e) {} });
    }
  } catch (e) {
    setupIssues.push('치명적 오류: ' + String(e.message || e).slice(0, 200));
    try { await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 4000))]); } catch (e2) {}
    return { results, setupIssues, pageErrors };
  }
  return await finish();

  async function finish() {
    try { await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    return { results, setupIssues, pageErrors };
  }
}
function pct(n) { return n.toFixed(1) + '%'; }

async function main() {
  const { url } = parseArgs();
  const viewports = (process.env.GATE_VIEWPORTS || '390x844,360x640,844x390').split(',').map(s => {
    const [w, h] = s.trim().split('x').map(Number); return { w, h };
  });
  const schemes = (process.env.GATE_SCHEMES || 'light,dark').split(',').map(s => s.trim()).filter(Boolean);
  const states = (process.env.GATE_STATES || DEFAULT_STATES.join(',')).split(',').map(s => s.trim()).filter(s => STATE_SCOPES[s]);
  const shotsDir = process.env.GATE_SHOTS || '';

  const launchOpts = { args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--disable-dev-shm-usage', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] };
  if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;

  console.log('=== UI BOX GATE (ui-box-gate.js) ===');
  console.log('target:', url);
  console.log('configs:', viewports.map(v => `${v.w}x${v.h}`).join(' / '), '× scheme', schemes.join(' / '));
  console.log('states:', states.join(', '));

  const browser = await chromium.launch(launchOpts);
  const all = [];
  const setupIssues = [];
  const pageErrors = [];
  try {
    for (const vp of viewports) {
      for (const scheme of schemes) {
        const cfg = { id: `${vp.w}x${vp.h}:${scheme}`, w: vp.w, h: vp.h, scheme };
        const out = await runConfig(browser, cfg, states, url, shotsDir);
        all.push(...out.results);
        if (out.setupIssues.length) setupIssues.push(...out.setupIssues.map(s => `${cfg.id} ${s}`));
        if (out.pageErrors.length) pageErrors.push(...out.pageErrors.map(s => `${cfg.id} ${s}`));
      }
    }
  } finally {
    try { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 8000))]); } catch (e) {}
  }

  /* ---- 집계 ---- */
  const totals = { overlap: 0, clip: 0, padding: 0, icon: 0 };
  let darkAllSafe = true, darkChecked = 0, darkInv = 0, metaOkAll = true;
  let minLum = null;
  let darkMeasured = 0;
  for (const r of all) {
    totals.overlap += r.overlap.count;
    totals.clip += r.clip.count;
    totals.padding += r.padding.count;
    totals.icon += r.icon.count;
    if (!r.dark.metaOk) metaOkAll = false;
    if (r.dark.safe !== null && r.dark.safe !== undefined) {
      darkMeasured++;
      darkAllSafe = darkAllSafe && r.dark.safe;
      darkChecked += r.dark.checked;
      darkInv += r.dark.invertedCount;
      if (r.dark.minLum !== null && (minLum === null || r.dark.minLum < minLum)) minLum = r.dark.minLum;
    }
  }
  if (darkMeasured === 0) darkAllSafe = metaOkAll;

  console.log('\n=== SUMMARY ===');
  console.log(`screens measured: ${all.length} (states × configs)`);
  console.log(`overlap_pairs: ${totals.overlap}`);
  console.log(`clip_violations: ${totals.clip}`);
  console.log(`padding_violations: ${totals.padding}`);
  console.log(`icon_ratio_violations: ${totals.icon}`);
  console.log(`darkmode_safe: ${darkAllSafe} (meta color-scheme light only: ${metaOkAll}, dark-inverted: ${darkInv}, cream elements checked: ${darkChecked}, min luminance: ${minLum})`);
  if (setupIssues.length) console.log('setup_issues:', setupIssues.length, '\n  ' + setupIssues.join('\n  '));
  if (pageErrors.length) console.log('page_errors:', pageErrors.length, '\n  ' + pageErrors.slice(0, 10).join('\n  '));

  /* ---- 위반 상세 (설정별·상태별) ---- */
  const detailLimit = Number(process.env.GATE_DETAIL_LIMIT || 12);
  for (const r of all) {
    const has = r.overlap.count || r.clip.count || r.padding.count || r.icon.count || r.dark.safe === false;
    if (!has) continue;
    console.log(`\n--- [${r.config}] ${r.state} ---`);
    if (r.overlap.count) {
      console.log(` overlap_pairs: ${r.overlap.count}`);
      r.overlap.pairs.slice(0, detailLimit).forEach(p => console.log(`   ${p.area}px² ${p.a} × ${p.b}  a=${JSON.stringify(p.ra)} b=${JSON.stringify(p.rb)}`));
    }
    if (r.clip.count) {
      console.log(` clip_violations: ${r.clip.count}`);
      r.clip.items.slice(0, detailLimit).forEach(c => console.log(`   ${c.name} "${c.text}" ${c.axis} scroll=${JSON.stringify(c.scroll)} rect=${JSON.stringify(c.rect)} overflow=${c.overflow}`));
    }
    if (r.padding.count) {
      console.log(` padding_violations: ${r.padding.count}`);
      r.padding.items.slice(0, detailLimit).forEach(p => console.log(`   [${p.kind}] ${p.name} ${p.side}=${p.actual} < ${p.min} "${p.text}"`));
    }
    if (r.icon.count) {
      console.log(` icon_ratio_violations: ${r.icon.count}`);
      r.icon.items.slice(0, detailLimit).forEach(i => console.log(`   ${i.name} d=${i.diameter} icon=${i.icon} ${JSON.stringify(i.iconSize)} ratio=${pct(i.ratioPct)} center=${JSON.stringify(i.centerOffset)} tol=${i.centerTol}`));
    }
    if (r.dark.safe === false) {
      console.log(` darkmode_safe: false meta=${JSON.stringify(r.dark.metaContent)} inverted=${r.dark.invertedCount} minLum=${r.dark.minLum}`);
      r.dark.inverted.slice(0, 6).forEach(d => console.log(`   inverted ${d.name} lum=${d.lum} bg=${d.bg} from=${d.from}`));
    }
  }

  const report = {
    target: url,
    generatedAt: new Date().toISOString(),
    configs: viewports.flatMap(vp => schemes.map(s => `${vp.w}x${vp.h}:${s}`)),
    states,
    totals: { overlap_pairs: totals.overlap, clip_violations: totals.clip, padding_violations: totals.padding, icon_ratio_violations: totals.icon, darkmode_safe: darkAllSafe, dark_meta_ok: metaOkAll, dark_inverted: darkInv, dark_min_luminance: minLum },
    setupIssues, pageErrors: pageErrors.slice(0, 30),
    results: all,
  };
  if (process.env.GATE_JSON) {
    fs.mkdirSync(path.dirname(path.resolve(process.env.GATE_JSON)), { recursive: true });
    fs.writeFileSync(process.env.GATE_JSON, JSON.stringify(report, null, 1));
    console.log('\nJSON saved:', process.env.GATE_JSON);
  }

  const pass = totals.overlap === 0 && totals.clip === 0 && totals.padding === 0 && totals.icon === 0 && darkAllSafe && metaOkAll && setupIssues.length === 0 && all.length > 0;
  console.log('\nGATE RESULT:', pass ? 'PASS (exit 0)' : 'FAIL (exit 1)');
  process.exit(pass ? 0 : 1);
}

if (require.main === module) {
  main().catch(e => { console.error('GATE FATAL', e); process.exit(2); });
}
module.exports = { collectState, SPEC, STATE_SCOPES, DEFAULT_STATES };
