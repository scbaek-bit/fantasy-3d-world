/* 👑 큐브 펫 랜드 v153 병렬 2 — 스위트 팡팡!(Royal Match) · 타일 트리오!(Tile Master)
   장르 정석 UI 스킨 & 특수 재미 강화 (독립 확장 모듈 · 기존 파일 무접촉 · SAVE_KEY/SAVE_VERSION 불변)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 1) 스위트 팡팡!  `#arcadePlay[data-game="match3"]`  (style-v153-match-tile-skins.css 와 1:1)
        · 로열 딥블루(#142B6B) + 앤티크 골드(#C9A34E) 리본 헤더(#v153M3Ribbon) ·
          남은 이동수 골드 배지 · 별 1/2/3 진행 게이지(#v153M3Stars · W.match3State 점수/별 컷)
        · 우드/골드 보드 프레임(100% 불투명 · 평면 링/라인원 0) — CSS 전용
        · 하단 둥근 3D 스타일 부스터 독(#v153M3Dock): 망치 · 가로 로켓 · 세로 로켓 · 미러볼
            - 스테이지마다 충전(3/2/2/1) · 버튼 탭 → 보드 칸 탭 → W.match3Debug.resolve(Set) 로
              실제 제거(망치=1칸 · 가로 로켓=한 행 · 세로 로켓=한 열 · 미러볼=같은 간식 전부)
            - resolve 는 Promise(연쇄) — 진행 중 busy 잠금 · runId 가드 · 예외 0
        · window.MatchTileSkins.showM3Combo(chain) — 콤보/특수 매치 팝 배지 + SfxJuice.match(chain)
            - SfxJuice 가 없거나/함수가 아니거나/던져도 예외 0 (try/catch)
   ■ 2) 타일 트리오!  `#arcadePlay[data-game="tileking"]`
        · 따뜻한 내추럴 우드 & 아이보리 젠 톤 — CSS 전용
        · 7슬롯 우드 트레이 홈(groove) 입체 오버레이(#v153TkOverlay) — W.tileState() 의
          geom/trayRects 로 캔버스 트레이 위에 % 로 정렬 (pointer-events:none → 캔버스 탭 방해 0)
        · 슬롯 6/7(trayFree === 1) 위험 시 빨간 테두리 펄스 + "위험! 1칸 남음" 미니 배지
          (trayFree 가 2 이상이 되는 순간 같은 tick 에서 즉시 해제)
        · 하단 부스터 우드 버튼 통일 + 힌트(#v153TkHint) — 같은 간식 3개 완성 후보를 황금 사각
          마크(.v153-tk-hint-mark)로 강조 (2초 자동 해제 · 다시 누르면 해제)
   ■ 3) 가로모드/세로모드 안전 — landscape(max-height 660)에서 리본·독·게이지 숨김 (CSS max-height 가드)
   ■ 4) v160 병렬 7 — 스위트 팡팡! 모던 캔디 리뉴얼 + 타일 트리오! 완치
        · 스위트 팡팡! 은 CSS 전면 교체(밝은 웜크림/화이트 카드 + 파스텔 포인트 1톤 #FF7B9C)
        · 타일 트리오! 상단 FEVER 바·경고 알약을 캔버스 → DOM 밴드(#v160TkTop, 고정 52px)로 이동
          (세로 모드: row1 S.1·칩 / row2 ← ▾ · 01:16 / row3 FEVER·경고 → 타이머↔FEVER↔점수 겹침 0px²)
        · `빈칸 N` 배지를 캔버스 → DOM 필(.v160-tk-free · 임시 5칸 왼쪽 행 중앙)로 이동
        · 캔버스는 root.__TK_V160_DOM_TOP / root.__TK_V160_DOM_FREE 가 켜지면 해당 그림을 건너뛴다
   ■ 공개 API — window.MatchTileSkins (별칭 CPL.MatchTileSkins · CPL.V153MatchTileSkins)
        installCss · boot · shutdown · tick · decorateMatch3 · decorateTileking · leaveGame
        showM3Combo(chain, opts) · clearM3Combo · computeM3Stars
        armM3Booster · fireM3Booster · boosterCells · getM3Charges · resetM3Charges
        traySlotsPct · dangerAnchorPct · tkDanger · tkHintSet · toggleTilekingHint · clearTilekingHint
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var doc = root.document;
var VERSION = 153;
var CSS_ID = 'v153-match-tile-skins-css';
var CSS_HREF = 'style-v153-match-tile-skins.css?v=163';
var DANGER_TEXT = '위험! 1칸 남음';

var M3_BOOSTERS = [
  { kind: 'hammer', ko: '망치', img: 'assets/artpack/boosters-a/puzzle_hammer.webp?v=54', charges: 3 },
  { kind: 'row', ko: '가로 로켓', img: 'assets/artpack/boosters-a/row_rocket.webp?v=54', charges: 2 },
  { kind: 'col', ko: '세로 로켓', img: 'assets/artpack/boosters-a/column_rocket.webp?v=54', charges: 2 },
  { kind: 'mirror', ko: '미러볼', img: 'assets/artpack/boosters-a/rainbow_gem.webp?v=54', charges: 1 }
];
var TILEKING_HINT_IMG = 'assets/artpack/boosters-b/tidy_hint.webp?v=54';
var TILEKING_SLOT_COUNT = 7;
var TILEKING_HINT_MS = 2000;
var M3_COMBO_GAP_MS = 140;

var S = {
  booted: false, timer: null, observer: null, game: null, canvasRect: null,
  m3: { stage: 0, charges: {}, armed: null, comboKey: '', comboT: 0, comboTimer: null },
  tk: { hintOn: false, hintUntil: 0, hintIds: null, layoutKey: '', marksKey: '', danger: false, warn: false, chain: false, filled: -1, freeLast: -1, freePos: '', feverKey: '', warnKey: '', topOn: null },
  stats: { m3Decorated: 0, tkDecorated: 0, combos: 0, sfxCalls: 0, sfxErrors: 0, boosterFires: 0, dangerOn: 0, dangerOff: 0, warnOn: 0, hints: 0, errors: 0 }
};

function nowMs() { try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function round2(v) { return Math.round(v * 100) / 100; }
function copy(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
function byId(id) { return doc ? doc.getElementById(id) : null; }
function getW() { var C = root.CPL = root.CPL || {}; return C.W || (C.W = {}); }
function getM3() { try { var W = getW(); return (W.arcade && W.arcade.m3) || null; } catch (e) { return null; } }
function getTileState() { try { var W = getW(); return (typeof W.tileState === 'function') ? W.tileState() : null; } catch (e) { return null; } }
function getMatch3State() { try { var W = getW(); return (typeof W.match3State === 'function') ? W.match3State() : null; } catch (e) { return null; } }
function isLandscape() { try { if (root.matchMedia && root.matchMedia('(orientation: landscape)').matches) return true; } catch (e) {} try { return !!(doc && doc.documentElement && doc.documentElement.classList.contains('is-landscape')); } catch (e) { return false; } }
function markTkDirty() { try { var C = root.CPL || {}; var V = C.D && C.D.V96; var R = V && V.rt; if (R && R.G && R.G.id === 'tileking') R.G._dirty = true; } catch (e) {} }

/* ================================================================ 0) CSS 주입 (index.html 무접촉) */
function installCss(d) {
  d = d || doc; if (!d) return null;
  var head = d.head || d.documentElement; if (!head) return null;
  var cur = d.getElementById(CSS_ID); if (cur) return cur;
  var links = d.querySelectorAll ? d.querySelectorAll('link[href*="style-v153-match-tile-skins.css"]') : [];
  if (links && links.length) { try { links[0].id = CSS_ID; } catch (e) {} return links[0]; }
  if (!d.createElement) return null;
  var l = d.createElement('link');
  l.id = CSS_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
  head.appendChild(l);
  return l;
}

/* ================================================================ 1) 스위트 팡팡! — 별 게이지 · 부스터 · 콤보 팝 */
function computeM3Stars(score, star1, star2, star3) {
  score = +score || 0; star1 = +star1 || 0; star2 = +star2 || 0; star3 = +star3 || 0;
  var earned = 0;
  if (star3 > 0 && score >= star3) earned = 3;
  else if (star2 > 0 && score >= star2) earned = 2;
  else if (star1 > 0 && score >= star1) earned = 1;
  var pct = star3 > 0 ? Math.max(0, Math.min(100, Math.round(score / star3 * 100))) : 0;
  return { earned: earned, pct: pct, star1: star1, star2: star2, star3: star3 };
}

function resetM3Charges() {
  S.m3.charges = {};
  for (var i = 0; i < M3_BOOSTERS.length; i++) S.m3.charges[M3_BOOSTERS[i].kind] = M3_BOOSTERS[i].charges;
  return copy(S.m3.charges);
}
resetM3Charges();

function boosterCells(kind, idx, m3) {
  m3 = m3 || getM3();
  if (!m3 || !m3.grid || idx == null) return [];
  idx = idx | 0;
  var g = m3.grid, total = g.length, N = Math.round(Math.sqrt(total));
  if (!(N > 0) || N * N !== total) return [];
  if (idx < 0 || idx >= total || !g[idx]) return [];
  var i, out = [];
  if (kind === 'hammer') { out.push(idx); }
  else if (kind === 'row') { var r = Math.floor(idx / N); for (i = 0; i < N; i++) if (g[r * N + i]) out.push(r * N + i); }
  else if (kind === 'col') { var c = idx % N; for (i = 0; i < N; i++) if (g[i * N + c]) out.push(i * N + c); }
  else if (kind === 'mirror') { var t = g[idx].t; for (i = 0; i < total; i++) if (g[i] && g[i].t === t) out.push(i); }
  return out;
}

function decorateMatch3() {
  if (!doc) return false;
  var ap = byId('arcadePlay'); if (!ap) return false;
  if (!ap.classList.contains('v153-m3')) ap.classList.add('v153-m3');
  if (ap.classList.contains('v153-tk')) ap.classList.remove('v153-tk');
  /* 로열 리본 배경 */
  if (!byId('v153M3Ribbon')) {
    var rib = doc.createElement('div'); rib.id = 'v153M3Ribbon'; rib.className = 'v153-m3-ribbon'; rib.setAttribute('aria-hidden', 'true');
    ap.appendChild(rib); S.stats.m3Decorated++;
  }
  /* 별 1/2/3 진행 게이지 — v59Hud 안 (HUD 가 아직 없으면 다음 tick 에 다시 시도) */
  var hud = byId('v59Hud');
  if (hud && hud.getAttribute('data-game') === 'match3' && !byId('v153M3Stars')) {
    var st = doc.createElement('div'); st.id = 'v153M3Stars'; st.className = 'v153-m3-stars'; st.setAttribute('role', 'img');
    st.setAttribute('aria-label', '별 0/3 · 진행 0%');
    st.innerHTML = '<i class="v153-m3-star">★</i><i class="v153-m3-star">★</i><i class="v153-m3-star">★</i>' +
      '<span class="v153-m3-star-track"><i></i></span>';
    hud.appendChild(st);
  }
  /* 하단 부스터 독 */
  var mh = byId('match3Hud');
  if (mh) {
    if (!byId('v153M3Dock')) {
      var dock = doc.createElement('div'); dock.id = 'v153M3Dock'; dock.className = 'v153-m3-dock';
      dock.setAttribute('role', 'group'); dock.setAttribute('aria-label', '로열 부스터');
      var html = '';
      for (var i = 0; i < M3_BOOSTERS.length; i++) {
        var b = M3_BOOSTERS[i];
        html += '<button type="button" class="v153-m3-booster v153-m3-bs-' + b.kind + '" data-m3-booster="' + b.kind + '"' +
          ' aria-label="' + b.ko + ' 부스터" aria-pressed="false">' +
          '<span class="v153-m3-bs-ico" aria-hidden="true"><img src="' + b.img + '" alt="" draggable="false"></span>' +
          '<b class="v153-m3-bs-count">' + b.charges + '</b></button>';
      }
      dock.innerHTML = html;
      dock.addEventListener('click', onDockClick);
      mh.appendChild(dock);
    }
    var board = byId('m3Board');
    if (board && !board._v153Bound) {
      board._v153Bound = true;
      board.addEventListener('pointerdown', onBoardPointerDown, true);
      board.addEventListener('click', onBoardClick, true);
    }
  }
  return true;
}

function onDockClick(e) {
  var btn = e && e.target && e.target.closest ? e.target.closest('[data-m3-booster]') : null; if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  var kind = btn.getAttribute('data-m3-booster');
  armM3Booster(kind === S.m3.armed ? null : kind);
}

function armM3Booster(kind) {
  var m3 = getM3();
  if (!m3 || !m3.active || m3.over || m3.busy) kind = null;
  if (kind && !(S.m3.charges[kind] > 0)) kind = null;
  S.m3.armed = kind || null;
  var dock = byId('v153M3Dock');
  if (dock) {
    dock.classList.toggle('armed', !!S.m3.armed);
    var bs = dock.querySelectorAll('[data-m3-booster]');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-m3-booster') === S.m3.armed;
      bs[i].classList.toggle('armed', on);
      bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  return S.m3.armed;
}

function onBoardPointerDown(e) {
  if (!S.m3.armed) return;
  var cell = e && e.target && e.target.closest ? e.target.closest('.m3-cell') : null; if (!cell) return;
  e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  var kind = S.m3.armed; armM3Booster(null);
  fireM3Booster(kind, +cell.getAttribute('data-idx'));
}
function onBoardClick(e) {
  if (!S.m3.armed || e.detail !== 0) return;
  var cell = e && e.target && e.target.closest ? e.target.closest('.m3-cell') : null; if (!cell) return;
  e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  var kind = S.m3.armed; armM3Booster(null);
  fireM3Booster(kind, +cell.getAttribute('data-idx'));
}

function fireM3Booster(kind, idx) {
  var W = getW(); var m3 = (W.arcade && W.arcade.m3) || null; var dbg = W.match3Debug;
  if (!m3 || !m3.active || m3.over || m3.busy || !dbg || typeof dbg.resolve !== 'function') return false;
  if (!(S.m3.charges[kind] > 0)) return false;
  var cells = boosterCells(kind, idx, m3);
  if (!cells.length) return false;
  var runId = m3.runId;
  S.m3.charges[kind] = S.m3.charges[kind] - 1; S.stats.boosterFires++;
  updateM3Dock();
  m3.busy = true;
  var done = function () {
    if (m3.runId === runId) {
      m3.busy = false;
      try { if (typeof dbg.render === 'function') dbg.render(); } catch (e) { S.stats.errors++; }
      /* 부스터로 목표를 전부 채웠으면 게임 자신의 승리 판정 경로(유효한 수 교환 → goalsDone → match3Win)로 넘긴다 */
      try {
        var W2 = getW();
        var st = (typeof W2.match3State === 'function') ? W2.match3State() : null;
        var rescueDone = !m3.rescue || ((m3.rescue.freed || 0) >= (m3.rescue.need || 0));
        if (st && st.active && !st.over && !st.busy && st.goalsDone && rescueDone &&
            typeof W2.match3FindMove === 'function' && typeof dbg.swapPair === 'function') {
          var pair = W2.match3FindMove();
          if (pair && pair.length === 2) S.stats.winHandoffs = (S.stats.winHandoffs || 0) + 1;
          if (pair && pair.length === 2) { try { dbg.swapPair(pair[0], pair[1]); } catch (e2) { S.stats.errors++; } }
        }
      } catch (e3) {}
    }
    updateM3Dock();
  };
  try {
    try { m3.lastSwap = null; } catch (e0) {}
    var p = dbg.resolve(new Set(cells));
    if (p && typeof p.then === 'function') p.then(done, function () { S.stats.errors++; done(); });
    else done();
  } catch (e) { S.stats.errors++; done(); }
  return true;
}

function updateM3Dock() {
  var dock = byId('v153M3Dock'); if (!dock) return;
  var st = getMatch3State();
  var stage = st && (st.stage | 0);
  if (stage > 0 && stage !== S.m3.stage) { S.m3.stage = stage; resetM3Charges(); }
  var bs = dock.querySelectorAll('[data-m3-booster]');
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i]; var kind = b.getAttribute('data-m3-booster'); var n = S.m3.charges[kind] | 0;
    var c = b.querySelector('.v153-m3-bs-count'); if (c && c.textContent !== String(n)) c.textContent = String(n);
    b.classList.toggle('empty', !(n > 0));
    try { b.disabled = !(n > 0); } catch (e) {}
    if (S.m3.armed !== kind && b.classList.contains('armed')) b.classList.remove('armed');
  }
}

function updateM3Stars() {
  var stEl = byId('v153M3Stars'); if (!stEl) return null;
  var state = getMatch3State(); if (!state) return null;
  var score = +state.score || 0;
  var star2 = +state.star2 || 0, star3 = +state.star3 || 0, star1 = 0;
  try {
    var W = getW(); var dbg = W.match3Debug;
    var cfg = (dbg && typeof dbg.stageCfg === 'function') ? dbg.stageCfg(state.stage) : null;
    if (cfg && cfg.star1) star1 = +cfg.star1;
  } catch (e) { star1 = 0; }
  if (!star1) star1 = star2 ? Math.round(star2 / 1.15) : (star3 ? Math.round(star3 / 1.55) : 0);
  var res = computeM3Stars(score, star1, star2, star3);
  stEl.setAttribute('data-stars', String(res.earned));
  stEl.setAttribute('data-pct', String(res.pct));
  stEl.setAttribute('aria-label', '별 ' + res.earned + '/3 · 진행 ' + res.pct + '%');
  var stars = stEl.querySelectorAll ? stEl.querySelectorAll('.v153-m3-star') : [];
  for (var i = 0; i < stars.length; i++) stars[i].classList.toggle('on', i < res.earned);
  var fill = stEl.querySelector ? stEl.querySelector('.v153-m3-star-track i') : null;
  if (fill && fill.style.width !== res.pct + '%') fill.style.width = res.pct + '%';
  return res;
}

function m3ComboPos(hud, opts) {
  if (opts && opts.x != null && opts.y != null) return { x: +opts.x, y: +opts.y };
  var board = byId('m3Board');
  try {
    if (board && hud && board.getBoundingClientRect && hud.getBoundingClientRect) {
      var br = board.getBoundingClientRect(), hr = hud.getBoundingClientRect();
      if (br.width > 10 && hr.width > 10) {
        return { x: Math.round(br.left - hr.left + br.width / 2), y: Math.max(18, Math.round(br.top - hr.top - 17)) };
      }
    }
  } catch (e) {}
  var w = (hud && hud.clientWidth) || 390, h = (hud && hud.clientHeight) || 700;
  return { x: Math.round(w / 2), y: h >= 300 ? 140 : Math.round(h * 0.3) };
}

/* 콤보/특수 매치 팝 배지 + SfxJuice.match 안전 연동 */
function showM3Combo(chain, opts) {
  opts = opts || {};
  chain = Math.max(1, chain | 0);
  /* ① SfxJuice — 전역/함수/예외 전부 안전 */
  try {
    var sj = root.SfxJuice;
    if (sj && typeof sj.match === 'function') {
      S.stats.sfxCalls++;
      try { sj.match(chain); } catch (e2) { S.stats.sfxErrors = (S.stats.sfxErrors || 0) + 1; }
    }
  } catch (e) { S.stats.sfxErrors = (S.stats.sfxErrors || 0) + 1; }
  /* ② 배지 — 스위트 팡팡! 활성 중일 때만 */
  var ap = byId('arcadePlay');
  if (!ap || ap.getAttribute('data-game') !== 'match3') return null;
  var hud = byId('match3Hud'); if (!hud) return null;
  var now = nowMs(); var key = 'c' + chain;
  if (S.m3.comboKey === key && now - S.m3.comboT < M3_COMBO_GAP_MS) return null;
  S.m3.comboKey = key; S.m3.comboT = now;
  var layer = hud.querySelector('.v153-m3-combo-layer');
  if (!layer) { layer = doc.createElement('div'); layer.className = 'v153-m3-combo-layer'; layer.setAttribute('aria-hidden', 'true'); hud.appendChild(layer); }
  try { var olds = layer.querySelectorAll('.v153-m3-combo'); for (var i = 0; i < olds.length; i++) olds[i].remove(); } catch (e) {}
  var el = doc.createElement('div');
  el.className = 'v153-m3-combo v153-m3-combo-c' + Math.min(6, chain);
  el.setAttribute('role', 'status'); el.setAttribute('data-chain', String(Math.min(9, chain)));
  var label = chain <= 1 ? '매치!' : ('콤보 ×' + chain);
  var sub = chain >= 5 ? '로열 버스트!' : chain >= 3 ? '연쇄 폭발!' : '';
  el.innerHTML = '<b>' + label + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
  var pos = m3ComboPos(hud, opts);
  el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  layer.appendChild(el);
  S.stats.combos++;
  if (S.m3.comboTimer) { try { root.clearTimeout(S.m3.comboTimer); } catch (e) {} S.m3.comboTimer = null; }
  var dur = opts.duration != null ? Math.max(0, +opts.duration) : 760;
  S.m3.comboTimer = root.setTimeout(function () {
    S.m3.comboTimer = null;
    try { el.remove(); } catch (e) {}
    if (layer && layer.parentNode && (!layer.children || !layer.children.length)) { try { layer.remove(); } catch (e) {} }
    if (S.m3._comboEl === el) S.m3._comboEl = null;
  }, dur);
  S.m3._comboEl = el;
  return el;
}

function clearM3Combo() {
  if (S.m3.comboTimer) { try { root.clearTimeout(S.m3.comboTimer); } catch (e) {} S.m3.comboTimer = null; }
  try { var layers = doc.querySelectorAll('.v153-m3-combo-layer'); for (var i = 0; i < layers.length; i++) layers[i].remove(); } catch (e) {}
  S.m3._comboEl = null; S.m3.comboKey = ''; S.m3.comboT = 0;
}

/* ================================================================ 2) 타일 트리오! — 우드 트레이 홈 · 6/7 위험 · 힌트 */
function decorateTileking() {
  if (!doc) return false;
  var ap = byId('arcadePlay'); if (!ap) return false;
  if (!ap.classList.contains('v153-tk')) ap.classList.add('v153-tk');
  if (ap.classList.contains('v153-m3')) ap.classList.remove('v153-m3');
  var rootEl = byId('tileHud');
  if (rootEl && !byId('v153TkHint')) {
    var items = rootEl.querySelector('.v96-tkitems');
    if (items) {
      var btn = doc.createElement('button');
      btn.type = 'button'; btn.id = 'v153TkHint'; btn.className = 'v96-tkbtn hint v153-tk-hint';
      btn.setAttribute('aria-label', '힌트'); btn.setAttribute('data-v153-hint', '1');
      btn.innerHTML = '<span class="tk-ico" aria-hidden="true"><img class="tk-img" src="' + TILEKING_HINT_IMG + '" alt="" draggable="false"></span>';
      btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleTilekingHint(); });
      items.appendChild(btn);
    }
  }
  if (!byId('v153TkOverlay')) {
    var ov = doc.createElement('div'); ov.id = 'v153TkOverlay'; ov.className = 'v153-tk-overlay'; ov.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < TILEKING_SLOT_COUNT; i++) html += '<i class="v153-tk-slot" data-slot="' + i + '"></i>';
    html += '<div class="v153-tk-hintlayer"></div><div class="v153-tk-danger" id="v153TkDanger" role="status">' + DANGER_TEXT + '</div>';
    html += '<div class="v160-tk-free" id="v160TkFree" role="status">빈칸 ' + TILEKING_SLOT_COUNT + '</div>';
    ov.innerHTML = html;
    ap.appendChild(ov);
    S.stats.tkDecorated++;
  } else if (!byId('v160TkFree')) {
    var ov0 = byId('v153TkOverlay'); if (ov0) { var fe = doc.createElement('div'); fe.className = 'v160-tk-free'; fe.id = 'v160TkFree'; fe.setAttribute('role', 'status'); fe.textContent = '빈칸 ' + TILEKING_SLOT_COUNT; ov0.appendChild(fe); }
  }
  /* v160: 상단 DOM 밴드 (FEVER 바 + 경고 알약) — #v59Hud 안. 캔버스 상단 그리기는 세로 모드에서 끈다 */
  var vh = byId('v59Hud');
  if (vh && !byId('v160TkTop')) {
    var top = doc.createElement('div'); top.id = 'v160TkTop'; top.className = 'v160-tk-top'; top.setAttribute('aria-hidden', 'true');
    top.innerHTML = '<div class="v160-tk-fever" id="v160TkFever" hidden><em>FEVER</em><span class="v160-tk-fever-track"><i id="v160TkFeverFill"></i></span><b id="v160TkFeverTxt">0%</b></div>' +
      '<div class="v160-tk-warn" id="v160TkWarn">빈칸 2칸! 같은 3개를 모으세요</div>';
    vh.appendChild(top);
  }
  /* 캔버스 그리기 스위치 — 세로 모드에서만 상단 밴드를 DOM 이 담당 (가로 모드는 기존 캔버스 레이아웃 유지) */
  var wantTop = !isLandscape();
  root.__TK_V160_DOM_FREE = true;
  if (root.__TK_V160_DOM_TOP !== wantTop) { root.__TK_V160_DOM_TOP = wantTop; markTkDirty(); }
  S.tk.layoutKey = ''; S.tk.marksKey = ''; S.tk.filled = -1; S.tk.freePos = ''; S.tk.feverKey = ''; S.tk.warnKey = '';
  return true;
}

function traySlotsPct(state, H) {
  var g = state && state.geom ? state.geom : null; var rects = state && state.trayRects ? state.trayRects : null;
  if (!g || !rects || !rects.length) return [];
  H = +H || +g.H || 788;
  var Kt = +g.Kt || 1.16, tx = +g.tx || 0, ty = +g.ty || 0;
  var out = [];
  for (var i = 0; i < rects.length; i++) {
    var r = rects[i];
    out.push({
      left: round2((tx + Kt * r.x) / 420 * 100),
      top: round2((ty + Kt * r.y) / H * 100),
      width: round2(Kt * r.w / 420 * 100),
      height: round2(Kt * r.h / H * 100)
    });
  }
  return out;
}
function dangerAnchorPct(state, H) {
  var g = state && state.geom ? state.geom : null; var rects = state && state.trayRects ? state.trayRects : null;
  if (!g || !rects || !rects.length) return { left: 50, top: 0 };
  H = +H || +g.H || 788;
  var Kt = +g.Kt || 1.16, tx = +g.tx || 0, ty = +g.ty || 0;
  var r0 = rects[0], rN = rects[rects.length - 1];
  var x0 = Math.min(r0.x, rN.x), x1 = Math.max(r0.x + r0.w, rN.x + rN.w);
  var cx = tx + Kt * (x0 + x1) / 2, topY = ty + Kt * r0.y;
  return { left: round2(cx / 420 * 100), top: round2(topY / H * 100) };
}
function tkDanger(state) {
  return !!(state && state.active && !state.over && state.trayFree === 1);
}
/* v162: 5/7 주의(빈칸 2) ↔ 6/7 위험(빈칸 1) 단계 구분 — 주의는 앰버(is-warn) · 위험은 레드(is-danger) */
function tkTrayFree(state) {
  if (!state) return TILEKING_SLOT_COUNT;
  return state.trayFree != null ? (state.trayFree | 0) : (TILEKING_SLOT_COUNT - ((state.tray && state.tray.length) || 0));
}
function tkWarn(state) {
  return !!(state && state.active !== false && !state.over && tkTrayFree(state) === 2);
}

function tkHintSet(state) {
  if (!state || !state.tileRects || !state.tileRects.length) return null;
  var tray = state.tray || []; var cnt = {};
  for (var i = 0; i < tray.length; i++) cnt[tray[i]] = (cnt[tray[i]] || 0) + 1;
  var freeByType = {}; var order = [];
  for (var k = 0; k < state.tileRects.length; k++) {
    var tr = state.tileRects[k]; var key = tr.type;
    if (!freeByType[key]) { freeByType[key] = []; order.push(key); }
    freeByType[key].push(tr);
  }
  var a, ty;
  /* 1) 트레이에 2개 — 같은 종류 1개만 집으면 3매치 완성 */
  for (a = 0; a < order.length; a++) { ty = order[a]; if ((cnt[ty] || 0) >= 2) return { type: +ty, ids: [freeByType[ty][0].id], reason: 'complete' }; }
  /* 2) 트레이에 1개 + 무료 타일 2개 — 그 두 개를 모으면 완성 */
  for (a = 0; a < order.length; a++) { ty = order[a]; if ((cnt[ty] || 0) === 1 && freeByType[ty].length >= 2) return { type: +ty, ids: [freeByType[ty][0].id, freeByType[ty][1].id], reason: 'pair' }; }
  /* 3) 트레이에 없지만 무료 타일 3개 같은 종류 */
  for (a = 0; a < order.length; a++) { ty = order[a]; if (freeByType[ty].length >= 3) return { type: +ty, ids: [freeByType[ty][0].id, freeByType[ty][1].id, freeByType[ty][2].id], reason: 'triple' }; }
  /* 4) 아무 무료 타일 */
  return { type: state.tileRects[0].type, ids: [state.tileRects[0].id], reason: 'any' };
}

function toggleTilekingHint(durationMs) {
  if (S.tk.hintOn) { clearTilekingHint(); return false; }
  var state = getTileState();
  if (!state || !state.active || state.over) return false;
  var set = tkHintSet(state); if (!set) return false;
  S.tk.hintOn = true;
  S.tk.hintUntil = nowMs() + (durationMs != null ? Math.max(0, +durationMs) : TILEKING_HINT_MS);
  S.tk.hintIds = set.ids.slice(); S.tk.marksKey = ''; S.stats.hints++;
  var btn = byId('v153TkHint'); if (btn) btn.classList.add('on');
  renderTilekingHint(state, byId('v153TkOverlay'), (state.geom && state.geom.H) || 788);
  return true;
}
function clearTilekingHint() {
  S.tk.hintOn = false; S.tk.hintIds = null; S.tk.marksKey = '';
  var layer = null; try { layer = doc.querySelector('#v153TkOverlay .v153-tk-hintlayer'); } catch (e) {}
  if (layer) layer.innerHTML = '';
  var btn = byId('v153TkHint'); if (btn) btn.classList.remove('on');
}
function renderTilekingHint(state, ov, H) {
  ov = ov || byId('v153TkOverlay'); if (!ov) return 0;
  var layer = ov.querySelector('.v153-tk-hintlayer'); if (!layer) return 0;
  var set = tkHintSet(state);
  S.tk.hintIds = set ? set.ids.slice() : [];
  H = +H || (state && state.geom && state.geom.H) || 788;
  var g = (state && state.geom) || {};
  var key = (set ? set.ids.join(',') : '') + '|' + (+g.Kx || 1) + '|' + (+g.Ky || 1) + '|' + (+g.ox || 0) + '|' + (+g.oy || 0) + '|' + H;
  if (key === S.tk.marksKey) return layer.children ? layer.children.length : 0;
  S.tk.marksKey = key;
  layer.innerHTML = '';
  if (!set) return 0;
  var Kx = +g.Kx || 1, Ky = +g.Ky || 1, ox = +g.ox || 0, oy = +g.oy || 0;
  var made = 0;
  for (var i = 0; i < set.ids.length; i++) {
    var id = set.ids[i]; var tr = null;
    for (var j = 0; j < state.tileRects.length; j++) if (state.tileRects[j].id === id) { tr = state.tileRects[j]; break; }
    if (!tr) continue;
    var lx = ox + Kx * tr.x, ly = oy + Ky * tr.y; var size = 46 * Kx;
    var m = doc.createElement('i'); m.className = 'v153-tk-hint-mark';
    m.style.left = round2((lx - size / 2) / 420 * 100) + '%';
    m.style.top = round2((ly - size / 2) / H * 100) + '%';
    m.style.width = round2(size / 420 * 100) + '%';
    m.style.height = round2(size / H * 100) + '%';
    layer.appendChild(m); made++;
  }
  return made;
}

function updateTileking() {
  var ov = byId('v153TkOverlay'); if (!ov) return null;
  var state = getTileState();
  if (!state) { hideTkOverlay(ov); return null; }
  if (!state.active || state.over) { hideTkOverlay(ov); return state; }
  var cv = doc.querySelector ? (doc.querySelector('#tileHud canvas') || doc.querySelector('#tileHud .v96-stage canvas')) : null;
  var rect = S.canvasRect || (cv && cv.getBoundingClientRect ? cv.getBoundingClientRect() : null);
  var H = (state.geom && state.geom.H) || 788;
  if (rect && rect.width > 2 && rect.height > 2) {
    ov.style.display = 'block';
    var L = Math.round(rect.left) + 'px', T = Math.round(rect.top) + 'px', Wd = Math.round(rect.width) + 'px', Ht = Math.round(rect.height) + 'px';
    if (ov.style.left !== L) ov.style.left = L; if (ov.style.top !== T) ov.style.top = T;
    if (ov.style.width !== Wd) ov.style.width = Wd; if (ov.style.height !== Ht) ov.style.height = Ht;
  }
  /* 7슬롯 우드 홈 위치 (%) */
  var slots = traySlotsPct(state, H);
  var lk = JSON.stringify(slots);
  if (lk !== S.tk.layoutKey) {
    S.tk.layoutKey = lk;
    var els = ov.querySelectorAll('.v153-tk-slot');
    for (var i = 0; i < els.length; i++) {
      var p = slots[i]; if (!p) continue;
      els[i].style.left = p.left + '%'; els[i].style.top = p.top + '%';
      els[i].style.width = p.width + '%'; els[i].style.height = p.height + '%';
    }
    var badge = byId('v153TkDanger');
    if (badge) { var a = dangerAnchorPct(state, H); badge.style.left = a.left + '%'; badge.style.top = a.top + '%'; }
  }
  /* 채워진 슬롯 표기 */
  var filled = TILEKING_SLOT_COUNT - (state.trayFree != null ? state.trayFree : (state.tray ? state.tray.length : 0));
  if (filled !== S.tk.filled) {
    S.tk.filled = filled;
    var sl = ov.querySelectorAll('.v153-tk-slot');
    for (var k = 0; k < sl.length; k++) sl[k].classList.toggle('is-filled', k < filled);
  }
  /* 6/7 위험 — trayFree === 1 일 때만, 2 이상이면 같은 tick 에서 즉시 해제 */
  var danger = tkDanger(state);
  var warn2 = tkWarn(state);
  if (warn2 !== S.tk.warn || danger !== S.tk.danger || danger !== ov.classList.contains('is-danger')) {
    S.tk.warn = warn2; S.tk.danger = danger;
    ov.classList.toggle('is-danger', danger);
    /* v162: 5/7 주의 = 앰버 is-warn (6/7 is-danger 와 동시에 켜지지 않는다) */
    ov.classList.toggle('is-warn', !danger && warn2);
    ov.setAttribute('data-tray-level', danger ? 'danger' : (warn2 ? 'warn' : 'safe'));
    ov.setAttribute('data-tray-free', String(state.trayFree));
    var bd = byId('v153TkDanger'); if (bd) bd.classList.toggle('on', danger);
    if (danger) S.stats.dangerOn++; else S.stats.dangerOff++;
    if (!danger && warn2) S.stats.warnOn = (S.stats.warnOn || 0) + 1;
  }
  var lvl = danger ? 'danger' : (warn2 ? 'warn' : 'safe');
  if (ov.getAttribute('data-tray-level') !== lvl) ov.setAttribute('data-tray-level', lvl);
  /* v162: 3연속 매치 체인 — 트레이 슬롯 부드러운 반짝임(is-chain), 콤보 창이 끝나면 즉시 해제 */
  var chain = !!(state.combo && state.combo >= 3);
  if (chain !== S.tk.chain) { S.tk.chain = chain; ov.classList.toggle('is-chain', chain); }
  /* 힌트 마크 */
  if (S.tk.hintOn) {
    if (nowMs() > S.tk.hintUntil) clearTilekingHint();
    else renderTilekingHint(state, ov, H);
  }
  /* v160: 상단 FEVER 바·경고 알약(DOM) · 빈칸 N 필 정렬 */
  try { updateTkTop(state); updateTkFree(state, ov); } catch (e) { S.stats.errors++; }
  return state;
}

/* v160: 타일 트리오 상단 DOM 밴드(FEVER 바 · 경고 알약) — 캔버스 대신 DOM 이라 세이프에어리어를 그대로 따른다 */
function updateTkTop(state) {
  var top = byId('v160TkTop'); if (!top) return;
  if (!state || !state.active || state.over) { resetTkTop(); return; }
  var ft = +state.feverT || 0, fp = +state.feverPts || 0;
  var pct = ft > 0 ? Math.min(100, ft / 5 * 100) : Math.max(0, Math.min(100, fp));
  var showFever = ft > 0 || fp > 0.5;
  var fEl = byId('v160TkFever'), fill = byId('v160TkFeverFill'), txt = byId('v160TkFeverTxt');
  if (fEl) {
    if (fEl.hidden === showFever) fEl.hidden = !showFever;
    if (showFever) {
      var w = (Math.round(pct * 10) / 10) + '%';
      if (fill && fill.style.width !== w) fill.style.width = w;
      var t = ft > 0 ? ('×2 · ' + ft.toFixed(1) + '초') : (Math.round(pct) + '%');
      if (txt && txt.textContent !== t) txt.textContent = t;
      fEl.classList.toggle('on', ft > 0);
    }
  }
  var free = (state.trayFree != null) ? (state.trayFree | 0) : (TILEKING_SLOT_COUNT - ((state.tray && state.tray.length) || 0));
  var wEl = byId('v160TkWarn');
  if (wEl) {
    var warnOn = free <= 2;
    var wTxt = free <= 1 ? '마지막 한 칸! 다음 타일이면 꽉 참' : '빈칸 2칸! 같은 3개를 모으세요';
    var key = warnOn ? (free + '|' + wTxt) : 'off';
    if (key !== S.tk.warnKey) {
      S.tk.warnKey = key;
      wEl.classList.toggle('on', warnOn);
      wEl.classList.toggle('warn2', warnOn && free === 2);
      wEl.classList.toggle('danger', warnOn && free <= 1);
      if (wEl.textContent !== wTxt) wEl.textContent = wTxt;
    }
  }
}
function resetTkTop() {
  var fEl = byId('v160TkFever'); if (fEl && !fEl.hidden) fEl.hidden = true;
  var wEl = byId('v160TkWarn'); if (wEl && wEl.classList.contains('on')) wEl.classList.remove('on');
  S.tk.warnKey = '';
}

/* v160: `빈칸 N` — 캔버스 배지 대신 DOM 필(임시 5칸 왼쪽 · 행 중앙 · translate(-100%,-50%)) */
function updateTkFree(state, ov) {
  var el = byId('v160TkFree'); if (!el || !ov) return;
  var free = (state.trayFree != null) ? (state.trayFree | 0) : (TILEKING_SLOT_COUNT - ((state.tray && state.tray.length) || 0));
  if (free !== S.tk.freeLast) {
    S.tk.freeLast = free;
    el.textContent = '빈칸 ' + free;
    el.classList.toggle('warn2', free <= 2 && free > 1);
    el.classList.toggle('danger', free <= 1);
  }
  var g = state.geom || null, rr = (state.raiseRects && state.raiseRects.length) ? state.raiseRects[0] : null;
  if (g && rr && g.H) {
    var Kt = +g.Kt || 1.16, tx = +g.tx || 0, ty = +g.ty || 0;
    var lx = round2(((tx + Kt * rr.x) / 420 * 100) - 1.6);
    var ly = round2((ty + Kt * (rr.y + rr.h / 2)) / g.H * 100);
    var pk = lx + '|' + ly;
    if (pk !== S.tk.freePos) { S.tk.freePos = pk; el.style.left = lx + '%'; el.style.top = ly + '%'; }
  }
}

function hideTkOverlay(ov) {
  if (ov) {
    ov.classList.remove('is-danger');
    ov.classList.remove('is-warn');
    ov.classList.remove('is-chain');
    ov.removeAttribute('data-tray-level');
    var bd = byId('v153TkDanger'); if (bd) bd.classList.remove('on');
    var hl = ov.querySelector('.v153-tk-hintlayer'); if (hl) hl.innerHTML = '';
    ov.style.display = 'none';
  }
  S.tk.danger = false; S.tk.warn = false; S.tk.chain = false; S.tk.filled = -1; S.tk.layoutKey = ''; S.tk.marksKey = '';
  S.tk.freeLast = -1; S.tk.freePos = ''; try { resetTkTop(); } catch (e) {}
  if (S.tk.hintOn) { S.tk.hintOn = false; S.tk.hintIds = null; var btn = byId('v153TkHint'); if (btn) btn.classList.remove('on'); }
}

/* ================================================================ 3) 게임 전환 · tick · boot */
function leaveGame() {
  var ap = byId('arcadePlay');
  if (ap) { if (ap.classList.contains('v153-m3')) ap.classList.remove('v153-m3'); if (ap.classList.contains('v153-tk')) ap.classList.remove('v153-tk'); }
  var ids = ['v153M3Ribbon', 'v153M3Stars', 'v153M3Dock'];
  for (var i = 0; i < ids.length; i++) { var el = byId(ids[i]); if (el && el.parentNode) el.parentNode.removeChild(el); }
  clearM3Combo();
  S.m3.armed = null; S.m3.stage = 0; resetM3Charges();
  clearTilekingHint();
  var ov = byId('v153TkOverlay'); if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  var hb = byId('v153TkHint'); if (hb && hb.parentNode) hb.parentNode.removeChild(hb);
  var tp = byId('v160TkTop'); if (tp && tp.parentNode) tp.parentNode.removeChild(tp);
  if (root.__TK_V160_DOM_TOP || root.__TK_V160_DOM_FREE) { root.__TK_V160_DOM_TOP = false; root.__TK_V160_DOM_FREE = false; markTkDirty(); }
  S.tk.danger = false; S.tk.warn = false; S.tk.chain = false; S.tk.filled = -1; S.tk.layoutKey = ''; S.tk.marksKey = ''; S.tk.hintUntil = 0;
  S.tk.freeLast = -1; S.tk.freePos = ''; S.tk.feverKey = ''; S.tk.warnKey = '';
  S.game = null;
}

function tick() {
  if (!doc) return;
  var ap = byId('arcadePlay');
  if (!ap || !ap.classList.contains('show')) { if (S.game) leaveGame(); return; }
  var g = ap.getAttribute('data-game');
  if (g !== 'match3' && g !== 'tileking') { if (S.game) leaveGame(); return; }
  if (g !== S.game) { if (S.game) leaveGame(); S.game = g; }
  try {
    if (g === 'match3') { decorateMatch3(); updateM3Dock(); updateM3Stars(); }
    else { decorateTileking(); updateTileking(); }
  } catch (e) { S.stats.errors++; }
}

function boot() {
  if (S.booted || !doc) return api;
  installCss(doc);
  S.booted = true; resetM3Charges();
  tick();
  try { if (!S.timer && typeof root.setInterval === 'function') S.timer = root.setInterval(tick, 120); } catch (e) {}
  try {
    var ap = byId('arcadePlay');
    if (ap && typeof root.MutationObserver === 'function') {
      S.observer = new root.MutationObserver(function () { tick(); });
      S.observer.observe(ap, { attributes: true, attributeFilter: ['data-game'] });
    }
    if (typeof root.addEventListener === 'function') root.addEventListener('resize', function () { tick(); });
  } catch (e) {}
  return api;
}

function shutdown() {
  if (S.timer) { try { root.clearInterval(S.timer); } catch (e) {} S.timer = null; }
  if (S.observer) { try { S.observer.disconnect(); } catch (e) {} S.observer = null; }
  if (doc) leaveGame();
  S.booted = false;
}

var api = {
  version: VERSION,
  cssHref: CSS_HREF,
  DANGER_TEXT: DANGER_TEXT,
  M3_BOOSTERS: M3_BOOSTERS.slice(),
  boot: boot, shutdown: shutdown, tick: tick,
  installCss: installCss,
  decorateMatch3: decorateMatch3, decorateTileking: decorateTileking, leaveGame: leaveGame,
  showM3Combo: showM3Combo, clearM3Combo: clearM3Combo, m3ComboPos: m3ComboPos,
  computeM3Stars: computeM3Stars,
  armM3Booster: armM3Booster, fireM3Booster: fireM3Booster, boosterCells: boosterCells,
  getM3Charges: function () { return copy(S.m3.charges); }, resetM3Charges: resetM3Charges,
  traySlotsPct: traySlotsPct, dangerAnchorPct: dangerAnchorPct, tkDanger: tkDanger, tkWarn: tkWarn, tkHintSet: tkHintSet,
  updateTkTop: updateTkTop, updateTkFree: updateTkFree,
  toggleTilekingHint: toggleTilekingHint, clearTilekingHint: clearTilekingHint, renderTilekingHint: renderTilekingHint,
  _setCanvasRect: function (r) { S.canvasRect = r || null; },
  _state: function () {
    return {
      game: S.game, armed: S.m3.armed, charges: copy(S.m3.charges), stage: S.m3.stage,
      hintOn: S.tk.hintOn, hintIds: S.tk.hintIds ? S.tk.hintIds.slice() : null,
      danger: S.tk.danger, warn: !!S.tk.warn, chain: !!S.tk.chain, filled: S.tk.filled, stats: copy(S.stats)
    };
  },
  stats: S.stats
};

root.MatchTileSkins = api;
var D = root.CPL = root.CPL || {};
D.MatchTileSkins = api; D.V153MatchTileSkins = api;

/* 자동 부팅 — 일반 브라우저. 테스트는 root.__CPL_V153_NO_AUTOBOOT = true 로 끈다. */
try {
  if (doc && !root.__CPL_V153_NO_AUTOBOOT) {
    if (doc.readyState === 'loading' && typeof root.addEventListener === 'function') {
      root.addEventListener('DOMContentLoaded', function () { boot(); });
    } else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
