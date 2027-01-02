#!/usr/bin/env node
/* v179 병렬 2 — 전 CSS 35장 "어두운 배경 + 어두운 글씨" / "밝은 배경 + 밝은 글씨" 저대비 실효 규칙 전수 스캔
 * usage: node tools-fantasy3d/dark-on-dark-audit-v179.mjs [--json out.json] [--verbose] [root]
 *
 * 실제 캐스케이드(특이도 · !important · 로드순 · 미디어쿼리)로 "지금 이기는" 색을 계산한다 (Playwright/Chromium 0):
 *   - css-cascade-probe-v175 의 buildSheet/computeFor 로 35장 전체 시트를 만들고 jsdom 요소별 승자 선언을 얻는다.
 *   - 대표 화면 DOM(필드 HUD · 오락실 허브 · 팡팡 러시! 결과창)을 실제 런타임 마크업 그대로 구성해
 *     "실제로 보이는" 요소의 글씨색/배경을 계산한다.
 *   - 그라디언트는 모든 색 스톱에 대해 최악 대비, 반투명 레이어는 바탕(#808080 가정) 위 합성,
 *     opacity < 1 은 글씨 합성에 곱한다 (예: .v120-stg.lock opacity .7).
 *   - FINDING 조건:
 *        A. 배경 휘도 < 0.25 AND 글씨 휘도 < 0.45 AND 대비 < 4.5   (dark-on-dark)
 *        B. 배경 휘도 > 0.65 AND 글씨 휘도 > 0.55 AND 대비 < 4.5   (light-on-light)
 */
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseColor, contrast } from './text-audit-v175.mjs';
import { buildSheet, computeFor, loadOrder } from './css-cascade-probe-v175.mjs';

process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
Module._initPaths();
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MID = { r: 128, g: 128, b: 128, a: 1 };
function lum(c) {
  const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function compOver(fg, bg) {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}
const rgbStr = (c) => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;
const TOKEN_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black|transparent|ivory|cream|gold|yellow|red)\b/gi;

function resolveVars(val, el, stack, depth = 0) {
  if (!val || !val.includes('var(') || depth > 6) return val;
  return val.replace(/var\(\s*(--[A-Za-z0-9_-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (m, name, fb) => {
    let cur = el;
    while (cur) {
      const w = stack.get(cur);
      if (w && w.has(name) && !(w.get(name).val || '').includes(name)) return resolveVars(w.get(name).val, cur, stack, depth + 1);
      cur = cur.parentElement;
    }
    return fb ? resolveVars(fb.trim(), el, stack, depth + 1) : '';
  });
}
function tokens(val) {
  const out = []; let m; TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(val))) { const p = parseColor(m[0]); if (p) out.push(p); }
  return out;
}

function declBeats(a, b) {
  if (!a) return false; if (!b) return true;
  if (a.imp !== b.imp) return !!a.imp;
  const sa = a.r.spec, sb = b.r.spec;
  const c = (sa[0] - sb[0]) || (sa[1] - sb[1]) || (sa[2] - sb[2]);
  if (c !== 0) return c > 0;
  return a.r.order > b.r.order;
}
/* 요소 하나의 배경 레이어 목록 (가장 안쪽 → 바깥쪽): 각 레이어 = 색 스톱 배열 */
function bgLayers(el, stack) {
  const layers = [];
  let cur = el;
  while (cur) {
    if (cur.tagName === 'HTML' || cur.tagName === 'BODY') break; /* 이 게임 UI 뒤는 3D 캔버스 — body 배경은 실제 바탕이 아니다(바탕은 MID 가정) */
    const w = stack.get(cur);
    if (w) {
      const bc = w.get('background-color'), bg = w.get('background'), bi = w.get('background-image');
      /* 단축(background) vs 개별(background-color/image) 캐스케이드 승자 확정 — 진 쪽은 버린다 */
      const colorSrc = declBeats(bc, bg) ? bc : (bg || bc);
      const colorFromBg = colorSrc && colorSrc === bg;
      const imgSrc = declBeats(bi, bg) ? bi : (bg || bi);
      const imgFromBg = imgSrc && imgSrc === bg;
      const imgVal = imgSrc ? (resolveVars(imgSrc.val, cur, stack) || '') : '';
      const imgHasLayer = !!imgSrc && /gradient\(|url\(/i.test(imgVal) && !/^\s*none\s*$/i.test(imgVal);
      let colorVal = colorSrc ? (resolveVars(colorSrc.val, cur, stack) || '') : '';
      if (colorFromBg && imgHasLayer) colorVal = ''; /* 단축이 그라디언트를 이겼으면 색 부분은 이미지 스톱에 포함 */
      const stops = [];
      if (imgHasLayer) { for (const t of tokens(imgVal)) if (t.a > 0) stops.push(t); }
      if (colorVal) { for (const t of tokens(colorVal)) { if (t.a > 0) { stops.push(t); break; } } }
      if (stops.length) layers.push(stops);
    }
    cur = cur.parentElement;
  }
  return layers;
}
function bgCandidates(el, stack) {
  const layers = bgLayers(el, stack); /* self → root */
  let cands = [MID];
  for (let i = layers.length - 1; i >= 0; i--) {
    const next = [];
    for (const base of cands) for (const s of layers[i]) next.push(compOver(s, base));
    cands = next;
    if (cands.length > 16) {
      cands.sort((a, b) => lum(a) - lum(b));
      cands = [...cands.slice(0, 8), ...cands.slice(-8)];
    }
  }
  return cands;
}

function styleOf(el, stack, prop) {
  let cur = el;
  while (cur) {
    const w = stack.get(cur);
    if (w && w.has(prop)) {
      const d = w.get(prop);
      const v = resolveVars(d.val, cur, stack);
      if (v && !/^(inherit|currentcolor|unset|initial)$/i.test(v.trim())) return { val: v.trim(), decl: d, at: cur };
    }
    cur = cur.parentElement;
  }
  return null;
}

export function scanScenario(sheet, window, label) {
  const doc = window.document;
  const top = doc.documentElement;
  const all = [top, ...top.querySelectorAll('*')];
  const stack = new Map();
  for (const el of all) { try { stack.set(el, computeFor(sheet, window, el)); } catch (e) { } }
  const findings = [];
  for (const el of all) {
    if (/^(SCRIPT|STYLE|LINK|META|TITLE|HEAD|BR)$/.test(el.tagName)) continue;
    let own = '';
    for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) { own += n.nodeValue.trim() + ' '; }
    if (!own.trim()) continue;
    /* 기호 글리프만 있는 요소(★☆✓ 등)는 아이콘 — WCAG 글씨 기준 대상 아님 */
    if (!/[0-9A-Za-z\uAC00-\uD7A3]/.test(own)) continue;
    /* 숨김(display:none / visibility:hidden) 조상·자신 제외 */
    let hidden = false;
    for (let cur = el; cur; cur = cur.parentElement) {
      const w = stack.get(cur); if (!w) continue;
      const d = w.get('display'), v = w.get('visibility');
      if (d && /^none$/i.test((d.val || '').trim())) { hidden = true; break; }
      if (v && /^(hidden|collapse)$/i.test((v.val || '').trim())) { hidden = true; break; }
    }
    if (hidden) continue;
    const fill = stack.get(el) && stack.get(el).has('-webkit-text-fill-color') ? styleOf(el, stack, '-webkit-text-fill-color') : null;
    const col = fill || styleOf(el, stack, 'color');
    if (!col) continue;
    const cc = parseColor(col.val.split(/\s+/)[0]) || parseColor(col.val);
    if (!cc || cc.a <= 0.02) continue;
    /* 유효 opacity 승수 (자신 + 조상) */
    let op = 1;
    for (let cur = el; cur; cur = cur.parentElement) {
      const w = stack.get(cur); if (!w || !w.has('opacity')) continue;
      const o = parseFloat((resolveVars(w.get('opacity').val, cur, stack) || '').trim());
      if (isFinite(o)) op *= Math.max(0, Math.min(1, o));
    }
    if (op <= 0.02) continue;
    const cands = bgCandidates(el, stack);
    let worst = null;
    for (const bgc of cands) {
      const aEff = Math.max(0, Math.min(1, cc.a * op));
      const eff = aEff >= 0.999 ? { r: cc.r, g: cc.g, b: cc.b, a: 1 } : compOver({ r: cc.r, g: cc.g, b: cc.b, a: aEff }, bgc);
      const c = contrast(eff, bgc);
      if (!worst || c < worst.contrast) worst = { contrast: c, bg: bgc, eff };
    }
    if (!worst) continue;
    const bl = lum(worst.bg), fl = lum(worst.eff);
    const darkOnDark = bl < 0.25 && fl < 0.45 && worst.contrast < 4.5;
    const lightOnLight = bl > 0.65 && fl > 0.55 && worst.contrast < 4.5;
    if (darkOnDark || lightOnLight) {
      findings.push({
        kind: darkOnDark ? 'dark-on-dark' : 'light-on-light', dom: label,
        el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''),
        text: own.trim().slice(0, 28),
        color: col.val, colorSrc: `${col.decl.r.file}:${col.decl.r.line}`,
        bg: rgbStr(worst.bg), bgLum: +bl.toFixed(3), fgLum: +fl.toFixed(3),
        contrast: +worst.contrast.toFixed(2), opacity: +op.toFixed(2),
      });
    }
  }
  return findings;
}
/* ---------- 대표 화면 DOM 시나리오 ---------- */
function baseDoc(root) {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<link[^>]*rel="stylesheet"[^>]*>/gi, '');
  return new JSDOM(html, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
}

function scenarioField(root) {
  const dom = baseDoc(root); const { window } = dom; const doc = window.document;
  doc.body.className = 'mode-field chips-collapsed';
  const hud = doc.getElementById('hud'); if (!hud) return dom;
  hud.className = ''; /* 필드 HUD 표시 상태 */
  const btn = doc.getElementById('btnContext');
  if (btn) { btn.className = 'v9-act ctx show'; btn.innerHTML = '<span class="ico"><img src="assets/items/p1/pet-paw-token.webp" alt=""></span><span id="ctxLabel">강아지 · 간식</span>'; }
  /* v152 미션 칩 */
  const fl = doc.createElement('button'); fl.id = 'flMini'; fl.className = 'v152-fl-chip'; fl.innerHTML = '<span>미션 0/3</span>'; hud.appendChild(fl);
  /* v173 퀘스트 트래커 칩 */
  const chip = doc.createElement('button'); chip.id = 'qtChip'; chip.className = 'v173-qt-chip';
  chip.innerHTML = '<img class="v173-qt-ico" src="assets/icons/chibi/128/cafe_cup.png" alt=""><span class="v173-qt-txt">모카 · 마을 상인 인사</span><span class="v173-qt-prog">0/1</span><span class="v173-qt-unlock">Lv.2 해금</span>';
  hud.appendChild(chip);
  /* v173 포획 가능 배지 */
  const badge = doc.createElement('div'); badge.id = 'qtTameBadge'; badge.className = 'v173-qt-tame-badge on';
  badge.innerHTML = '<img class="qt-tb-ico" src="assets/icons/chibi/128/paw.png" alt=""><span class="qt-tb-txt">포획 가능! (강아지)</span>';
  hud.appendChild(badge);
  return dom;
}

function scenarioHub(root) {
  const dom = baseDoc(root); const { window } = dom; const doc = window.document;
  doc.body.className = 'mode-field chips-collapsed';
  const hud0 = doc.getElementById('hud'); if (hud0) hud0.className = '';
  const modal = doc.getElementById('arcadeHubModal');
  if (!modal) return dom;
  modal.className = 'v9-modal open'; modal.setAttribute('aria-hidden', 'false');
  const body = doc.getElementById('arcadeBody');
  if (!body) return dom;
  body.className = 'v117-hub';
  const card = (gid, open, title, sub) =>
    '<section class="arc-card v98-row g-' + gid + (open ? ' open' : '') + '" data-game="' + gid + '" style="--v120-acc:#0F766E">' +
      '<div class="v98-main">' +
        '<div class="v98-thumb"><img src="x.png" alt=""><span class="v98-thumb-stars">★ 0</span></div>' +
        '<button type="button" class="v98-info v117-toggle" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          '<span class="v98-titlerow"><span class="v98-badge b-' + gid + '"><span>' + title + '</span></span></span>' +
          '<span class="v98-sub"><em class="v98-qtag">' + sub + '</em></span>' +
          '<span class="v98-chips"><span class="v98-chip ch-best">첫 도전!</span><span class="v98-chip ch-star">★ 0/90</span></span>' +
        '</button>' +
        '<i class="v117-caret v120-caret"><svg class="v162-gl" viewBox="0 0 24 24"><path d="M5.5 15L12 8.5 18.5 15"/></svg></i>' +
      '</div>' +
      '<div class="v98-detail"><div class="v120-roll">' +
        '<div class="v120-sel">' +
          '<div class="v120-selhead"><span class="v120-chlab"><i class="v120-chdot"></i>Ch.1 산호초 초입</span><span class="v120-seldot">·</span><span class="v120-selprog">1 / 5단계</span><span class="v120-selbest">최고 0단계</span></div>' +
          '<div class="v120-stages">' +
            '<button class="v120-stg cur" data-v120-n="1"><b>1</b></button>' +
            '<button class="v120-stg lock" disabled><b>2</b></button>' +
            '<button class="v120-stg lock" disabled><b>3</b></button>' +
            '<button class="v120-stg lock" disabled><b>4</b></button>' +
            '<button class="v120-stg lock" disabled><b>5</b></button>' +
          '</div>' +
          '<div class="v98-act">' +
            '<button type="button" class="v98-map-btn"><span>전체 지도</span></button>' +
            '<button type="button" class="arc-play-btn v98-play">바로 플레이</button>' +
          '</div>' +
        '</div>' +
        '<div class="v120-more">' +
          '<div class="v117-theme"><div class="v117-theme-tx"><b>산호초 바다</b><small>오션 먹방! · 0/30 클리어</small><p>배고픈 금붕어가 라이벌 9마리를 제치고 바다 먹방 왕좌에 오른다.</p></div><img class="v117-theme-ico" src="x.png" alt=""></div>' +
          '<p class="v98-desc">넓은 바다를 헤엄치며 작은 물고기를 냠냠! 먹을수록 몸집이 커지고 AI 라이벌 9마리와 TOP 5 경쟁!</p>' +
        '</div>' +
      '</div></div>' +
    '</section>';
  body.innerHTML =
    '<div class="v98-toprow v114-hub-links">' +
      '<button type="button" class="v114-hub-link v98-top-btn v98-park"><span>주사위 파크</span></button>' +
      '<button type="button" class="v114-hub-link v98-top-btn v98-rank"><span>랭킹</span></button>' +
    '</div>' +
    '<div class="v98-list">' +
      card('tileking', false, '타일 트리오!', '타일 매치') +
      card('aqua', true, '오션 먹방!', '바다 먹방') +
    '</div>' +
    '<div id="v96HubBar" class="v96-hubbar"><div class="v96-meta-chips"><span class="vm-ticket">오락실 티켓 <b>3</b></span><span class="vm-gem">보석 <b>20</b></span></div>' +
      '<div class="v96-hubbtns"><button class="v96-hbtn ex">경품 교환소</button><button class="v96-hbtn pass">팡팡 펫 패스</button><button class="v96-hbtn login">7일 출석</button><button class="v96-hbtn starter">스타터 번들</button></div></div>';
  /* 런타임 <style id="v117HubStyle">(V98.HUB_CSS) 가 브라우저에서 .v98-chips · .v98-sub · .v120-roll 을 flex 로 되살린다 → 같은 효과만 인라인 display 로 재현 */
  for (const n of body.querySelectorAll('.v98-chips')) n.style.display = 'flex';
  for (const n of body.querySelectorAll('.v98-sub')) n.style.display = 'flex';
  for (const n of body.querySelectorAll('.v120-roll')) n.style.display = 'flex';
  return dom;
}

function scenarioRushResult(root) {
  const dom = baseDoc(root); const { window } = dom; const doc = window.document;
  doc.body.className = 'mode-field chips-collapsed';
  const hud0 = doc.getElementById('hud'); if (hud0) hud0.className = '';
  const res = doc.getElementById('arcadeResult'); if (!res) return dom;
  res.className = 'arcade-result show'; res.setAttribute('aria-hidden', 'false');
  res.innerHTML = '<div role="dialog" class="res-card lose rush">' +
    '<div class="res-emblem" id="resEmblem"><i class="res-halo"></i><img class="res-emblem-img" src="x.webp" alt=""></div>' +
    '<span class="res-kicker">팡팡 러시! · STAGE 1</span>' +
    '<h3 class="res-title">아쉬워요!</h3>' +
    '<div class="res-cause">마지막 피격 · 워로드</div>' +
    '<div class="res-stars"><span class="stars"><i class="st">★</i><i class="st">★</i><i class="st on">★</i></span></div>' +
    '<div class="res-score">점수 <strong>77</strong></div>' +
    '<div class="res-chips"><span class="chip coin rush-hot">+120</span><span class="chip xp">마스터 +5 XP</span></div>' +
    '<div class="res-bonus-line">배럴·구출 보상 +20</div>' +
    '<div class="v96-unified">' +
      '<div class="vu-chip exp"><i></i><b>모험가 EXP +7</b><span>Lv.9 · 레벨 업!</span></div>' +
      '<div class="vu-chip"><i><img src="x.png" alt=""></i><b>진화 사탕</b><span>보유 27</span></div>' +
    '</div>' +
    '<div class="v163-jp-sum" role="group">' +
      '<span class="v163-jp-sumitem"><i class="v163-jp-sumi"></i><em>최고 분대</em><b>7</b></span>' +
      '<span class="v163-jp-sumitem"><i class="v163-jp-sumi"></i><em>처치</em><b>4</b></span>' +
      '<span class="v163-jp-sumitem"><i class="v163-jp-sumi"></i><em>점수</em><b>77</b></span>' +
    '</div>' +
    '<div class="lw-board-wrap result" data-lw-where="result">' +
      '<div class="lw-res-pct">도달 21% · 최고 100%</div>' +
      '<div class="lw-board" data-lw-board="1">' +
        '<div class="lw-board-head"><span class="lw-title"><b>LAST WAR 강화</b><i class="lw-badge">영구 강화</i></span>' +
        '<span class="lw-wallet"><i class="lw-w-coin">코인 10,899</i><i class="lw-w-candy">사탕 27</i></span></div>' +
        '<div class="lw-cards">' +
          '<div class="lw-card can" data-lw-card="rate"><div class="lw-card-hd"><span class="lw-ic">✦</span><b>연사</b></div><div class="lw-num"><b class="lw-lv">Lv.0</b><span class="lw-stat"><i>발사속도</i><b>×1.00</b></span></div><div class="lw-pips"><i></i><i></i></div><small class="lw-eff">초당 발사 +0% → +8%</small><button type="button" class="lw-buy can">코인 35</button></div>' +
          '<div class="lw-card" data-lw-card="atk"><div class="lw-card-hd"><span class="lw-ic">✦</span><b>공격력</b></div><div class="lw-num"><b class="lw-lv">Lv.2</b><span class="lw-stat"><i>공격력</i><b>×1.20</b></span></div><div class="lw-pips"><i class="on"></i><i></i></div><small class="lw-eff">공격력 +20% → +30%</small><button type="button" class="lw-buy" disabled>코인 84</button></div>' +
          '<div class="lw-card" data-lw-card="rev"><div class="lw-card-hd"><span class="lw-ic">✦</span><b>수익</b></div><div class="lw-num"><b class="lw-lv">Lv.0</b><span class="lw-stat"><i>수익 배율</i><b>×1.00</b></span></div><div class="lw-pips"><i></i></div><small class="lw-eff">코인 수익 +0% → +15%</small><button type="button" class="lw-buy" disabled>코인 30</button></div>' +
          '<div class="lw-card" data-lw-card="squad"><div class="lw-card-hd"><span class="lw-ic">✦</span><b>시작 분대원</b></div><div class="lw-num"><b class="lw-lv">Lv.1</b><span class="lw-stat"><i>분대원</i><b>2명</b></span></div><div class="lw-pips"><i class="on"></i><i></i></div><small class="lw-eff">시작 아군 2명 → 3명</small><button type="button" class="lw-buy" disabled>사탕 2</button></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="res-btns">' +
      '<button type="button" class="v9-btn solid" data-res-again="1">한 번 더</button>' +
      '<button type="button" class="v9-btn" data-res-next="1"><span>미니게임 단계</span></button>' +
      '<button type="button" class="v9-btn" data-res-hub="1">오락실로</button>' +
      '<button type="button" class="v9-btn" data-res-home="1">광장으로</button>' +
    '</div>' +
  '</div>';
  return dom;
}

export function audit(rootDir) {
  const root = rootDir || path.resolve(__dirname, '..');
  const sheet = buildSheet(root);
  /* 런타임 <style id="v117HubStyle">(V98.HUB_CSS, JS 가 마지막에 주입) 이 브라우저에서 .v98-chips · .v98-sub · .v120-roll 을 flex 로 되살린다.
     CSS 파일 35장만으로는 display:none 이 남으므로 같은 "보임" 효과만 시트에 재현한다 (색 캐스케이드는 불변). */
  for (const sel of ['.v98-chips', '.v98-sub', '.v120-roll']) {
    sheet.rules.push({ file: '<runtime:v117HubStyle>', line: 0, sel, spec: [9, 9, 9], order: 1e9, decls: [{ prop: 'display', val: 'flex', imp: true }], at: '' });
  }
  const files = loadOrder(root);
  const scenarios = [
    ['field', scenarioField], ['arcadeHub', scenarioHub], ['rushResult', scenarioRushResult],
  ];
  const all = [];
  for (const [label, mk] of scenarios) {
    const d = mk(root);
    try { all.push(...scanScenario(sheet, d.window, label)); } finally { try { d.window.close(); } catch (e) { } }
  }
  const seen = new Set(); const uniq = [];
  for (const f of all) { const k = f.dom + '|' + f.el + '|' + f.color + '|' + f.bg; if (seen.has(k)) continue; seen.add(k); uniq.push(f); }
  uniq.sort((a, b) => a.contrast - b.contrast || a.dom.localeCompare(b.dom));
  uniq.cssFiles = files.length;
  return uniq;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const jsonI = args.indexOf('--json');
  const rest = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1] === '--json'));
  const root = rest[0] || path.resolve(__dirname, '..');
  const findings = audit(root);
  if (jsonI >= 0) fs.writeFileSync(args[jsonI + 1], JSON.stringify({ cssFiles: findings.cssFiles, findings }, null, 1));
  console.log(`CSS ${findings.cssFiles}장 · dark-on-dark / light-on-light low-contrast effective rules: ${findings.length}`);
  const verbose = args.includes('--verbose');
  for (const f of (verbose ? findings : findings.slice(0, 80))) {
    console.log(`[${f.contrast}] ${f.kind} ${f.dom} ${f.el} "${f.text}" :: color ${f.color} on ${f.bg} (${f.colorSrc}) opacity ${f.opacity}`);
  }
}
