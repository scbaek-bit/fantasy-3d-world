/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v113 — 상용 FTUE 첫 30초 온보딩 + 미니게임 5종 1줄 팁 (window.CPL_FTUE)
   ------------------------------------------------------------------------------------------------
   · 3단계 초슬림 비차단 가이드 (거대 모달 없음 · 화면 가운데 안 가림 · pointer-events: none)
        1) 이동        — 조이스틱/화면 드래그를 '실제로' 움직이면 자동 완료
        2) 전투/교감   — 공격 버튼 또는 펫(#petRing) 터치 시 자동 완료
        3) 오락실/탐험 — 오락실(#btnArcade) 또는 월드맵(#mapBtn/#zoneChip) 터치 시 자동 완료
     매 단계 상단 1줄 콤팩트 배지(#FAF8F4 바탕 · #1E5B52 글자 · border 0 · text-shadow none)
     + 대상 컨트롤 위 비차단 펄스 링 + 완료 시 짧은 축하 토스트/팝(CPL_POP)/햅틱(CPL_HAPTICS)
     + 1탭 '건너뛰기' → 완료·건너뛰기 모두 localStorage 'cpl-ftue-v1'에 영구 저장(복귀 유저 방해 0)
   · 미니게임 5종 최초 방문 1줄 팁 — showTip(gameId) 또는 #arcadePlay[data-game] 자동 감지
        aqua · rush · survival · match3 · tileking — 각 게임 평생 1회만, 3.5초 자동 사라짐 + 1탭 닫기
   · 완전 안전/독립 — DOM · localStorage · CPL_HAPTICS · CPL_POP 부재/차단 시에도 예외 0
   공개 API (window.CPL_FTUE)
     start()            → status    안내 시작/재개 (완료·건너뛰기 유저에겐 아무것도 안 함)
     skip()             → status    1탭 건너뛰기 (완료와 동일하게 영구 저장)
     reset(opts)        → status    초기화 ({ keepTips:true } 면 게임 팁 기록은 유지)
     showTip(gameId, o) → boolean   최초 1회 1줄 팁 표시 (o.duration·o.force 선택)
     hideTip()          → void      현재 팁 닫기
     status()           → object    { done, skipped, active, step, stepIndex, stepId, total, tips, tip, ... }
     isDone()           → boolean
   · 자동 부팅: 필드 진입(+오프닝 시네마틱 종료) 후 1.2초 뒤 자동 start(). window.CPL_FTUE_NO_AUTO=true 면 끔.
   · 저장 형식: { v:1, done, skipped, step, completedAt, tips:{ aqua:ts, ... } } (단일 키 cpl-ftue-v1)
*/
(function (root) {
'use strict';
if (!root || root.CPL_FTUE) return;

var VERSION = '113';
var KEY = 'cpl-ftue-v1';
var TIP_MS = 3500;
var TICK_MS = 600;
var doc = root.document || null;
var hasDOM = !!(doc && typeof doc.createElement === 'function');

var STEPS = [
  { id: 'move',    msg: '조이스틱을 움직여 이동해요',        toast: '이동 완료!',     pop: '좋아요!',         sub: '이동 완료',       kind: 'combo',   haptic: 'tap' },
  { id: 'battle',  msg: '공격 버튼으로 펫과 교감해요',        toast: '교감 완료!',     pop: '좋아요!',         sub: '교감 완료',       kind: 'combo',   haptic: 'tap' },
  { id: 'explore', msg: '오락실 버튼으로 모험을 떠나요',      toast: '모험 준비 완료!', pop: '모험 준비 완료!', sub: '즐겁게 플레이해요', kind: 'levelup', haptic: 'levelUp' }
];

var TIPS = {
  aqua:     '초록=먹이 · 빨강=위험 · 부스트 홀드',
  rush:     '좌우 스와이프 · 통/게이트 쏘기',
  survival: '자동 공격 · 보석 모아 진화',
  match3:   '3개 연결 · 특수 블록 합체',
  tileking: '같은 3개 모으기 · 황금=보너스'
};

var TIP_ALIAS = {
  aqua3d: 'aqua', aqua3: 'aqua', aquarena: 'aqua', aqua3dgame: 'aqua',
  petrush: 'rush', rushgate: 'rush', petrushgate: 'rush',
  sv: 'survival', survivor: 'survival', petsurvival: 'survival',
  matchthree: 'match3', match3game: 'match3',
  tile: 'tileking', tilekingdom: 'tileking', tileking3: 'tileking'
};

var MOVE_CODES = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
var STEP1_TARGETS = ['joyZone', 'joyBase', 'joyKnob'];
var STEP2_TARGETS = ['btnAttack', 'btnContext', 'petRing', 'petRingImg', 'petHpArc', 'poke'];
var STEP3_TARGETS = ['btnArcade', 'mapBtn', 'zoneChip', 'hmMap'];

/* ------------------------------------------------------------------ 상태 */
function freshState() {
  return { v: 1, done: false, skipped: false, step: 0, completedAt: 0, tips: {} };
}

function sanitize(o) {
  var s = freshState();
  if (!o || typeof o !== 'object') return s;
  s.done = !!(o.done === true || o.completed === true);
  s.skipped = !!o.skipped;
  var st = Number(o.step);
  if (!isFinite(st)) st = 0;
  st = Math.floor(st);
  if (st < 0) st = 0;
  if (st > 3) st = 3;
  if (st >= 3) s.done = true;
  s.step = s.done ? 3 : st;
  s.completedAt = (+o.completedAt) || 0;
  if (o.tips && typeof o.tips === 'object') {
    for (var k in TIPS) {
      if (Object.prototype.hasOwnProperty.call(TIPS, k) && o.tips[k]) s.tips[k] = (+o.tips[k]) || 1;
    }
  }
  return s;
}

function storeGet() {
  try { var s = root.localStorage; return s ? s.getItem(KEY) : null; } catch (e) { return null; }
}
function storeSet(v) {
  try { var s = root.localStorage; if (s) s.setItem(KEY, v); } catch (e) {}
}
function storeRemove() {
  try { var s = root.localStorage; if (s) s.removeItem(KEY); } catch (e) {}
}
function storageWorks() {
  try {
    var s = root.localStorage; if (!s) return false;
    var probe = 'cpl-ftue-probe';
    s.setItem(probe, '1'); s.removeItem(probe);
    return true;
  } catch (e) { return false; }
}

function loadState() {
  var raw = storeGet();
  if (!raw) return freshState();
  try { return sanitize(JSON.parse(raw)); } catch (e) { return freshState(); }
}
function persist() {
  try { storeSet(JSON.stringify(state)); } catch (e) {}
}

var STORAGE_OK = storageWorks();
var AUTO = (root.CPL_FTUE_NO_AUTO ? false : STORAGE_OK);
var state = loadState();

/* 이미 온보딩을 마친 유저(게임 세이브 creatorDone/onboardingDone) 판별 —
   페이지 로드·app.ready 시점의 게임 상태를 한 번만 스냅샷한다(신규 유저가 캐릭터를 고른 직후와 구분). */
var veteranChecked = false;
var veteranAtBoot = false;
function gameRef() { try { return (root.CPL && root.CPL.game) || null; } catch (e) { return null; } }
function gameDoneFlag(g) {
  if (!g || typeof g !== 'object') return false;
  return g.onboardingDone === true || g.onboarding_done === true || g.ftueDone === true || g.creatorDone === true;
}
function hasDoneFlagOnly(g) {
  if (!g || typeof g !== 'object') return false;
  return g.onboardingDone === true || g.onboarding_done === true || g.ftueDone === true;
}
function captureVeteran() {
  if (veteranChecked) return veteranAtBoot;
  var app = null;
  try { app = (root.CPL && root.CPL.app) || null; } catch (e) { app = null; }
  if (app && app.ready === true) {
    veteranChecked = true;
    veteranAtBoot = gameDoneFlag(gameRef());
  }
  return veteranAtBoot;
}
function isVeteranDone() {
  var g = gameRef();
  if (hasDoneFlagOnly(g)) return true; /* 진행 중 onboardingDone 플래그는 항상 우선 */
  captureVeteran();
  return veteranAtBoot;
}
function markVeteranDone() {
  state.done = true; state.skipped = false; state.step = 3;
  if (!state.completedAt) state.completedAt = Date.now();
  persist();
  rt.active = false; rt.pid = null; rt.fieldDwell = 0;
  hideBadge(); hideToast(); hideTip();
  return true;
}

var rt = {
  active: false,
  startedAt: 0,
  pid: null,
  sx: 0, sy: 0,
  els: null,
  ringTarget: null,
  badgeAbs: 0,
  toastTimer: 0,
  badgeTimer: 0,
  tipTimer: 0,
  tip: null,
  tickCount: 0,
  fieldDwell: 0,
  bound: false,
  timer: 0,
  styleTried: false
};

/* ------------------------------------------------------------------ 유틸 */
function byId(id) {
  if (!doc || !id) return null;
  try { return doc.getElementById ? doc.getElementById(id) : null; } catch (e) { return null; }
}
function hasClass(el, cls) {
  try { return !!(el && el.classList && el.classList.contains(cls)); } catch (e) { return false; }
}
function addClass(el, cls) { try { if (el && el.classList) el.classList.add(cls); } catch (e) {} }
function rmClass(el, cls) { try { if (el && el.classList) el.classList.remove(cls); } catch (e) {} }
function setAttr(el, k, v) { try { if (el && el.setAttribute) el.setAttribute(k, v); } catch (e) {} }
function getAttr(el, k) { try { return el && el.getAttribute ? el.getAttribute(k) : null; } catch (e) { return null; } }

function rectOf(el) {
  try {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    var r = el.getBoundingClientRect();
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    return r;
  } catch (e) { return null; }
}

function later(fn, ms) {
  try { return setTimeout(fn, ms); } catch (e) { return 0; }
}
function cancelTimer(t) {
  try { if (t) clearTimeout(t); } catch (e) {}
}
function every(fn, ms) {
  try { return setInterval(fn, ms); } catch (e) { return 0; }
}

function prefersReduced() {
  try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}

function closestIds(t, ids) {
  if (!t) return false;
  try {
    if (typeof t.closest === 'function') {
      for (var i = 0; i < ids.length; i++) { if (t.closest('#' + ids[i])) return true; }
      return false;
    }
  } catch (e) {}
  try {
    var cur = t;
    while (cur) {
      if (cur.id && ids.indexOf(cur.id) >= 0) return true;
      cur = cur.parentNode || null;
    }
  } catch (e) {}
  return false;
}

function normalizeTipId(v) {
  if (v == null) return '';
  var s = String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!s) return '';
  if (Object.prototype.hasOwnProperty.call(TIPS, s)) return s;
  if (Object.prototype.hasOwnProperty.call(TIP_ALIAS, s)) return TIP_ALIAS[s];
  return '';
}

/* ------------------------------------------------------------------ 스타일 (Clean UI · 플랫 원색 · border 0 · text-shadow none) */
var CSS = [
  '#cplFtueBadge{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147481100;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 16px);height:44px;padding:0 6px 0 7px;margin:0;border:0;border-radius:999px;background:#FAF8F4;background-image:none;color:#1E5B52;box-shadow:0 4px 14px rgba(18,44,42,.18);font-family:\'Noto Sans KR\',\'Pretendard\',\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;font-size:13px;line-height:1;text-shadow:none;transform:translate(-50%,-8px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s ease,transform .18s ease,visibility 0s linear .18s;box-sizing:border-box;-webkit-tap-highlight-color:transparent;}',
  '#cplFtueBadge *{box-sizing:border-box;border:0;text-shadow:none;background-image:none;font-family:inherit;}',
  '#cplFtueBadge.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .18s ease,transform .18s ease,visibility 0s;}',
  '#cplFtueBadge .cplftue-no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#1E5B52;color:#FAF8F4;font-size:12px;font-weight:900;letter-spacing:0;line-height:1;}',
  '#cplFtueBadge .cplftue-msg{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:800;letter-spacing:-.2px;line-height:1.1;color:#1E5B52;text-shadow:none;}',
  '#cplFtueBadge .cplftue-skip{flex:none;display:inline-flex;align-items:center;justify-content:center;height:32px;min-height:32px;padding:0 11px;margin:0;border:0;border-radius:999px;background:#1E5B52;color:#FAF8F4;font:inherit;font-size:12px;font-weight:800;letter-spacing:-.1px;line-height:1;cursor:pointer;pointer-events:auto;text-shadow:none;appearance:none;-webkit-appearance:none;background-image:none;}',
  '#cplFtueBadge .cplftue-skip:active{transform:scale(.96);opacity:.9;}',
  '#cplFtueToast{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147481100;max-width:calc(100vw - 24px);padding:9px 16px;margin:0;border:0;border-radius:999px;background:#1E5B52;color:#FAF8F4;box-shadow:0 4px 14px rgba(18,44,42,.2);font-family:\'Noto Sans KR\',\'Pretendard\',\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;font-size:13px;font-weight:900;line-height:1.1;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:none;pointer-events:none;opacity:0;transform:translate(-50%,-6px);transition:opacity .16s ease,transform .16s ease;box-sizing:border-box;}',
  '#cplFtueToast.on{opacity:1;transform:translate(-50%,0);}',
  '#cplFtueRing{position:fixed;left:0;top:0;z-index:2147481000;border:0;border-radius:999px;pointer-events:none;box-shadow:inset 0 0 0 3px #1E5B52,0 0 0 4px rgba(30,91,82,.22);opacity:0;transform:translate(-50%,-50%) scale(.92);transition:opacity .15s ease;will-change:transform,opacity;box-sizing:border-box;}',
  '#cplFtueRing.on{opacity:1;animation:cplftuePulse 1.25s ease-in-out infinite;}',
  '@keyframes cplftuePulse{0%,100%{transform:translate(-50%,-50%) scale(.92)}50%{transform:translate(-50%,-50%) scale(1.08)}}',
  '#cplFtueTip{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 56px);z-index:2147481200;display:inline-flex;align-items:center;gap:7px;max-width:calc(100vw - 12px);padding:5px 12px 5px 6px;margin:0;border:0;border-radius:999px;background:#FAF8F4;background-image:none;color:#1E5B52;box-shadow:0 4px 14px rgba(18,44,42,.18);font-family:\'Noto Sans KR\',\'Pretendard\',\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;font-size:12px;line-height:1;text-shadow:none;pointer-events:none;cursor:pointer;opacity:0;visibility:hidden;transform:translate(-50%,-6px);transition:opacity .16s ease,transform .16s ease,visibility 0s linear .16s;-webkit-tap-highlight-color:transparent;user-select:none;box-sizing:border-box;}',
  '#cplFtueTip *{box-sizing:border-box;border:0;text-shadow:none;background-image:none;font-family:inherit;}',
  '#cplFtueTip.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .16s ease,transform .16s ease,visibility 0s;}',
  '#cplFtueTip .cplftue-tip-tag{flex:none;display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:999px;background:#1E5B52;color:#FAF8F4;font-size:12px;font-weight:900;letter-spacing:.2px;line-height:1;}',
  '#cplFtueTip .cplftue-tip-txt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:800;letter-spacing:-.2px;line-height:1.1;color:#1E5B52;}',
  '@media (prefers-reduced-motion: reduce){#cplFtueBadge,#cplFtueToast,#cplFtueTip{transition:none!important;}#cplFtueRing{animation:none!important;}}',
  /* 닫힘·비활성 잔류 0 — 꺼진 층은 어떤 경우에도 포인터를 가로채지 않는다 */
  '#cplFtueBadge:not(.on),#cplFtueToast:not(.on),#cplFtueTip:not(.on),#cplFtueRing:not(.on){pointer-events:none!important;}',
  '#cplFtueBadge:not(.on) .cplftue-skip{pointer-events:none!important;visibility:hidden;}'
].join('\n');

function ensureStyle() {
  if (!hasDOM || byId('cplFtueStyle')) return;
  try {
    var st = doc.createElement('style');
    st.id = 'cplFtueStyle';
    st.textContent = CSS;
    var host = doc.head || doc.body || doc.documentElement;
    if (host && host.appendChild) host.appendChild(st);
  } catch (e) {}
}

function elAlive(el) { try { return !!el && el.isConnected !== false; } catch (e) { return !!el; } }
function setHidden(el, hidden) {
  try { if (el && el.setAttribute) el.setAttribute('aria-hidden', hidden ? 'true' : 'false'); } catch (e) {}
}
function setTabIndex(el, on) {
  try { if (el && el.setAttribute) el.setAttribute('tabindex', on ? '0' : '-1'); } catch (e) {}
}

/* ------------------------------------------------------------------ DOM 생성 (지연 · 1회) */
function ensureDom() {
  if (!hasDOM) return false;
  try {
    ensureStyle();
    var host = doc.body || doc.documentElement;
    if (!host || !host.appendChild) return false;

    /* 외부에서 DOM이 치워졌으면 캐시를 버리고 다시 만든다(스테일 참조 방지) */
    if (rt.els && ((rt.els.badge && !elAlive(rt.els.badge)) || (rt.els.ring && !elAlive(rt.els.ring)) ||
        (rt.els.toast && !elAlive(rt.els.toast)) || (rt.els.tip && !elAlive(rt.els.tip)))) {
      rt.els = null;
    }
    if (!rt.els) rt.els = {};

    if (!rt.els.badge && !byId('cplFtueBadge')) {
      var b = doc.createElement('div');
      b.id = 'cplFtueBadge'; b.className = 'cplftue-badge';
      setAttr(b, 'role', 'status'); setAttr(b, 'aria-live', 'polite'); setAttr(b, 'data-cpl', 'ftue-badge');
      setHidden(b, true);

      var no = doc.createElement('span');
      no.id = 'cplFtueNo'; no.className = 'cplftue-no'; no.textContent = '1';
      setAttr(no, 'aria-hidden', 'true');

      var msg = doc.createElement('span');
      msg.id = 'cplFtueMsg'; msg.className = 'cplftue-msg'; msg.textContent = STEPS[0].msg;

      var sk = doc.createElement('button');
      sk.id = 'cplFtueSkip'; sk.className = 'cplftue-skip'; sk.type = 'button'; sk.textContent = '건너뛰기';
      setAttr(sk, 'aria-label', '첫 안내 건너뛰기');
      setTabIndex(sk, false);
      if (sk.addEventListener) sk.addEventListener('click', onSkipClick, false);

      b.appendChild(no); b.appendChild(msg); b.appendChild(sk);
      host.appendChild(b);
      rt.els.badge = b; rt.els.no = no; rt.els.msg = msg; rt.els.skip = sk;
    } else if (!rt.els.badge) {
      rt.els.badge = byId('cplFtueBadge'); rt.els.no = byId('cplFtueNo'); rt.els.msg = byId('cplFtueMsg'); rt.els.skip = byId('cplFtueSkip');
    }

    if (!rt.els.ring && !byId('cplFtueRing')) {
      var rg = doc.createElement('div');
      rg.id = 'cplFtueRing'; rg.className = 'cplftue-ring';
      setAttr(rg, 'aria-hidden', 'true');
      host.appendChild(rg);
      rt.els.ring = rg;
    } else if (!rt.els.ring) rt.els.ring = byId('cplFtueRing');

    if (!rt.els.toast && !byId('cplFtueToast')) {
      var ts = doc.createElement('div');
      ts.id = 'cplFtueToast'; ts.className = 'cplftue-toast';
      setAttr(ts, 'role', 'status'); setAttr(ts, 'aria-live', 'polite');
      setHidden(ts, true);
      host.appendChild(ts);
      rt.els.toast = ts;
    } else if (!rt.els.toast) rt.els.toast = byId('cplFtueToast');

    if (!rt.els.tip && !byId('cplFtueTip')) {
      var tp = doc.createElement('div');
      tp.id = 'cplFtueTip'; tp.className = 'cplftue-tip';
      setAttr(tp, 'role', 'button'); setAttr(tp, 'aria-live', 'polite');
      setTabIndex(tp, false);
      setHidden(tp, true);
      tp.addEventListener('click', onTipClick, false);
      tp.addEventListener('keydown', onTipKey, false);

      var tag = doc.createElement('span');
      tag.className = 'cplftue-tip-tag'; tag.textContent = 'TIP';
      var txt = doc.createElement('span');
      txt.className = 'cplftue-tip-txt'; txt.textContent = '';
      tp.appendChild(tag); tp.appendChild(txt);
      host.appendChild(tp);
      rt.els.tip = tp; rt.els.tipTag = tag; rt.els.tipTxt = txt;
    } else if (!rt.els.tip) {
      rt.els.tip = byId('cplFtueTip');
      rt.els.tipTag = rt.els.tip && rt.els.tip.children ? rt.els.tip.children[0] : null;
      rt.els.tipTxt = rt.els.tip && rt.els.tip.children ? rt.els.tip.children[1] : null;
    }
    return true;
  } catch (e) { return false; }
}

/* ------------------------------------------------------------------ 위치 (HUD 겹침 0) */
var PROTECT_IDS = ['btnAttack', 'btnContext', 'btnSkill', 'btnDodge', 'btnJump', 'btnArcade', 'mapBtn', 'zoneChip', 'petRing', 'btnArena', 'btnCafe', 'btnBag', 'btnMenu', 'btnHudMenu', 'chatBtn', 'codexChip', 'joyBase'];
function rectsHit(a, b) {
  return !!(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
}
/* 본게임 핵심 버튼·HUD 박스와 겹치면 그 아래로 밀어 낸다(가림 0)
   v150(#44069): 돌발 레이드 배너·필드 토스트도 장애물에 포함 — 신규 세이브 첫 판에서
   '① 조이스틱을 움직여 이동해요' 알약(top 194..238)이 배너(top 196..230)와 6px 겹치던 문제 완치. */
function overlayBlocks(top, w, h, left) {
  var out = [], box = { left: left, right: left + w, top: top, bottom: top + h };
  try {
    var bn = byId('fieldRaidBanner');
    if (bn && hasClass(bn, 'on')) { var br = rectOf(bn); if (br && rectsHit(box, br)) out.push(Math.ceil(br.bottom) + 10); } /* frbPop scale 1.06 여유 */
    var ts = doc.querySelectorAll ? doc.querySelectorAll('#toastLayer .v9-toast.on, #fieldToast') : null;
    if (ts) for (var i = 0; i < ts.length; i++) { var tr = rectOf(ts[i]); if (tr && rectsHit(box, tr)) out.push(Math.ceil(tr.bottom) + 8); }
  } catch (e) {}
  var m = 0; for (var k = 0; k < out.length; k++) if (out[k] > m) m = out[k];
  return m;
}
function avoidCore(top, estW, estH) {
  try {
    var vw = root.innerWidth || 360, vh = root.innerHeight || 640;
    var w = Math.min(estW || 320, vw - 16), h = estH || 44;
    var left = Math.round((vw - w) / 2);
    var y = Math.max(0, Math.round(top));
    for (var pass = 0; pass < 6; pass++) {
      var box = { left: left, right: left + w, top: y, bottom: y + h };
      var push = overlayBlocks(y, w, h, left);
      for (var i = 0; i < PROTECT_IDS.length; i++) {
        var el = byId(PROTECT_IDS[i]);
        if (!el) continue;
        var r = rectOf(el);
        if (!r) continue;
        if (rectsHit(box, r) && r.bottom + 8 > push) push = r.bottom + 8;
      }
      if (!push) break;
      y = Math.round(push);
    }
    if (y + h > vh - 8) y = Math.max(0, vh - 8 - h);
    return y;
  } catch (e) { return top; }
}
function notifyToast() {
  try { if (root.CPL && root.CPL.V125 && root.CPL.V125.placeFieldToast) root.CPL.V125.placeFieldToast(); } catch (e) {}
}
function placeBadge() {
  if (!rt.els || !rt.els.badge) return;
  try {
    var abs = 0;
    var tl = byId('hudTL'), tr = byId('hudTR');
    var r1 = rectOf(tl), r2 = rectOf(tr);
    var maxBottom = 0;
    if (r1) maxBottom = Math.max(maxBottom, r1.bottom);
    if (r2) maxBottom = Math.max(maxBottom, r2.bottom);
    if (hasClass(doc.body, 'mode-field')) {
      abs = maxBottom > 0 ? Math.round(maxBottom + 8) : 12;
      abs = avoidCore(abs, 320, 44);
    }
    if (abs > 0) { rt.els.badge.style.top = abs + 'px'; rt.badgeAbs = abs; }
    else { rt.els.badge.style.top = ''; rt.badgeAbs = 0; }
    placeToast();
    notifyToast(); /* v150: 배지가 내려가면 필드 토스트도 같은 프레임에 그 아래로 */
  } catch (e) {}
}

function placeToast() {
  if (!rt.els || !rt.els.toast) return;
  try {
    if (rt.badgeAbs > 0) {
      var y = avoidCore(rt.badgeAbs + 52, 240, 32);
      rt.els.toast.style.top = y + 'px';
    } else rt.els.toast.style.top = '';
  } catch (e) {}
}

function pickRingTarget(idx) {
  try {
    if (idx === 0) {
      var jb = byId('joyBase');
      if (rectOf(jb)) return jb;
      var jz = byId('joyZone'); if (rectOf(jz)) return jz;
      return jb || jz;
    }
    if (idx === 1) {
      var a = byId('btnAttack'); if (rectOf(a)) return a;
      var p = byId('petRing'); return p || a;
    }
    var ar = byId('btnArcade'); if (rectOf(ar)) return ar;
    var mp = byId('mapBtn'); if (rectOf(mp)) return mp;
    return ar || mp || byId('zoneChip');
  } catch (e) { return null; }
}

function placeRing() {
  if (!rt.els || !rt.els.ring) return;
  var ring = rt.els.ring;
  try {
    var r = rectOf(rt.ringTarget);
    if (!r) { rmClass(ring, 'on'); return; }
    var pad = 8;
    var w = Math.min(Math.round(r.width + pad * 2), 148);
    var h = Math.min(Math.round(r.height + pad * 2), 148);
    ring.style.width = w + 'px';
    ring.style.height = h + 'px';
    ring.style.left = Math.round(r.left + r.width / 2) + 'px';
    ring.style.top = Math.round(r.top + r.height / 2) + 'px';
    ring.style.borderRadius = (Math.abs(w - h) < 12) ? '50%' : '20px';
    addClass(ring, 'on');
  } catch (e) {}
}

function hideRing() {
  rt.ringTarget = null;
  try { if (rt.els && rt.els.ring) { rmClass(rt.els.ring, 'on'); setHidden(rt.els.ring, true); } } catch (e) {}
}

/* ------------------------------------------------------------------ 표시/숨김 */
function hideBadge() {
  cancelTimer(rt.badgeTimer); rt.badgeTimer = 0;
  try {
    if (rt.els && rt.els.badge) {
      rmClass(rt.els.badge, 'on');
      setHidden(rt.els.badge, true);
      if (rt.els.skip) setTabIndex(rt.els.skip, false);
    }
  } catch (e) {}
  hideRing();
  notifyToast(); /* v150: 배지가 사라지면 토스트가 제자리로 */
}
/* v150: 레이드 배너·토스트·카드 접기/펼치기로 HUD 가 바뀌는 같은 프레임에 배지를 다시 계산 */
function reposition() {
  try { if (rt.active) { placeBadge(); placeRing(); } } catch (e) {}
}

function showToast(text, ms) {
  if (!hasDOM) return;
  if (!ensureDom()) return;
  try {
    var el = rt.els.toast; if (!el) return;
    el.textContent = String(text == null ? '' : text);
    addClass(el, 'on');
    setHidden(el, false);
    placeToast();
    cancelTimer(rt.toastTimer);
    rt.toastTimer = later(hideToast, ms || 1200);
  } catch (e) {}
}

function hideToast() {
  cancelTimer(rt.toastTimer); rt.toastTimer = 0;
  try {
    if (rt.els && rt.els.toast) {
      rmClass(rt.els.toast, 'on');
      setHidden(rt.els.toast, true);
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ 사운드/쥬스 (옵셔널) */
function playHaptic(kind) {
  var played = false;
  try {
    var H = root.CPL_HAPTICS;
    if (H && typeof H.play === 'function') { H.play(kind || 'tap'); played = true; }
  } catch (e) {}
  if (played) return;
  try {
    if (prefersReduced()) return;
    if (doc && doc.hidden) return;
    var st = root.CPL && root.CPL.game && root.CPL.game.settings;
    if (st && st.vibration === false) return;
    var nav = root.navigator;
    if (nav && typeof nav.vibrate === 'function') {
      if (kind === 'levelUp' || kind === 'victory') nav.vibrate([18, 22, 18, 22, 36]);
      else nav.vibrate(10);
    }
  } catch (e) {}
}

function showPop(def) {
  try {
    var P = root.CPL_POP;
    if (P && typeof P.show === 'function') P.show(def.pop, def.sub, def.kind);
  } catch (e) {}
}

function celebrate(idx, final) {
  var def = STEPS[idx] || STEPS[2];
  showToast(final ? '모험 준비 완료!' : def.toast, final ? 1700 : 1200);
  showPop(def);
  playHaptic(def.haptic);
}

/* ------------------------------------------------------------------ 단계 렌더/완료 */
function renderStep() {
  if (!rt.active) return;
  if (!ensureDom()) return;
  var idx = Math.max(0, Math.min(2, state.step));
  var def = STEPS[idx];
  try {
    if (rt.els.no) rt.els.no.textContent = String(idx + 1);
    if (rt.els.msg) rt.els.msg.textContent = def.msg;
    if (rt.els.badge) {
      setAttr(rt.els.badge, 'data-step', def.id);
      addClass(rt.els.badge, 'on');
      setHidden(rt.els.badge, false);
      if (rt.els.skip) setTabIndex(rt.els.skip, true);
    }
    rt.ringTarget = pickRingTarget(idx);
    placeBadge(); placeRing();
    later(function () { if (rt.active && state.step === idx) { placeBadge(); placeRing(); } }, 60);
    later(function () { if (rt.active && state.step === idx) { placeBadge(); placeRing(); } }, 260);
  } catch (e) {}
}

function completeStep(reason) {
  if (!rt.active) return false;
  var idx = state.step;
  if (idx < 0 || idx > 2) return false;
  rt.pid = null;
  if (idx >= 2) { finishAll(reason); return true; }
  state.step = idx + 1;
  persist();
  celebrate(idx, false);
  renderStep();
  return true;
}

function finishAll(reason) {
  state.done = true; state.skipped = false; state.step = 3; state.completedAt = Date.now();
  persist();
  rt.active = false; rt.pid = null;
  hideRing();
  try {
    if (rt.els && rt.els.badge) {
      if (rt.els.no) rt.els.no.textContent = '3';
      if (rt.els.msg) rt.els.msg.textContent = '모험 준비 완료!';
      setAttr(rt.els.badge, 'data-step', 'done');
      addClass(rt.els.badge, 'on');
      setHidden(rt.els.badge, false);
      if (rt.els.skip) setTabIndex(rt.els.skip, false);
    }
  } catch (e) {}
  celebrate(2, true);
  cancelTimer(rt.badgeTimer);
  rt.badgeTimer = later(function () { if (!rt.active) hideBadge(); }, 1400);
  return true;
}

/* ------------------------------------------------------------------ 공개 API */
function status() {
  var si = state.done ? 3 : Math.max(0, Math.min(2, state.step));
  var def = state.done ? null : STEPS[si];
  var tips = {};
  try {
    for (var k in state.tips) if (Object.prototype.hasOwnProperty.call(state.tips, k)) tips[k] = state.tips[k];
  } catch (e) {}
  return {
    version: VERSION,
    key: KEY,
    done: !!state.done,
    skipped: !!state.skipped,
    active: !!rt.active,
    step: state.done ? 3 : si + 1,
    stepIndex: si,
    stepId: state.done ? 'done' : def.id,
    total: STEPS.length,
    completedAt: state.completedAt || 0,
    tips: tips,
    tip: rt.tip ? rt.tip.id : null,
    auto: !!AUTO,
    veteran: !!veteranAtBoot
  };
}

function isDone() { return !!state.done; }

function start(opts) {
  if (state.done) return status();
  try { if (root.CPL && root.CPL.app && root.CPL.app.ready !== true) return status(); } catch (e) {}
  captureVeteran();
  if (!veteranChecked && !(root.CPL && root.CPL.app)) { veteranChecked = true; veteranAtBoot = gameDoneFlag(gameRef()); }
  if (isVeteranDone()) { markVeteranDone(); return status(); }
  if (rt.active) { renderStep(); return status(); }
  if (!hasDOM) return status();
  if (!doc.body && !doc.documentElement) return status();
  if (!ensureDom()) return status();
  rt.active = true;
  rt.pid = null;
  rt.startedAt = Date.now();
  rt.fieldDwell = 0;
  renderStep();
  return status();
}

function onSkipClick(e) {
  try { if (e && e.stopPropagation) e.stopPropagation(); } catch (er) {}
  skip();
}

function skip() {
  if (state.done) { rt.active = false; rt.pid = null; hideBadge(); hideTip(); return status(); }
  state.done = true; state.skipped = true; state.step = 3;
  if (!state.completedAt) state.completedAt = Date.now();
  persist();
  rt.active = false; rt.pid = null; rt.fieldDwell = 0;
  hideBadge();
  hideTip();
  try { showToast('첫 안내를 건너뛰었어요', 1200); } catch (e) {}
  playHaptic('tap');
  return status();
}

function reset(opts) {
  var keepTips = !!(opts && opts.keepTips);
  var oldTips = state.tips;
  state = freshState();
  if (keepTips && oldTips) state.tips = oldTips;
  if (opts && opts.force) { veteranChecked = true; veteranAtBoot = false; } /* QA·강제 재노출 */
  else if (opts && opts.recheckVeteran) { veteranChecked = false; veteranAtBoot = false; }
  try {
    if (keepTips) persist(); else storeRemove();
  } catch (e) {}
  rt.active = false; rt.pid = null; rt.fieldDwell = 0; rt.tickCount = 0; rt.startedAt = 0; rt.badgeAbs = 0;
  hideBadge();
  hideToast();
  hideTip();
  return status();
}

/* ------------------------------------------------------------------ 미니게임 1줄 팁 */
function onTipClick(e) {
  try { if (e && e.stopPropagation) e.stopPropagation(); } catch (er) {}
  hideTip();
}
function onTipKey(e) {
  try {
    var k = (e && (e.key || e.code)) || '';
    if (k === 'Enter' || k === ' ' || k === 'Space' || k === 'Spacebar') {
      if (e.preventDefault) e.preventDefault();
      hideTip();
    }
  } catch (er) {}
}

function showTip(gameId, opts) {
  opts = opts || {};
  var id = normalizeTipId(gameId);
  if (!id) return false;
  if (!hasDOM) return false;
  var force = !!opts.force;
  if (!force && state.tips[id]) return false;
  if (!ensureDom()) return false;
  if (!force) { state.tips[id] = Date.now(); persist(); }
  try {
    var el = rt.els.tip;
    if (!el) return false;
    if (rt.els.tipTag) rt.els.tipTag.textContent = 'TIP';
    if (rt.els.tipTxt) rt.els.tipTxt.textContent = TIPS[id];
    setAttr(el, 'data-game', id);
    setAttr(el, 'aria-label', TIPS[id] + ' — 탭하여 닫기');
    addClass(el, 'on');
    setHidden(el, false);
    setTabIndex(el, true);
    rt.tip = { id: id, startedAt: Date.now() };
    cancelTimer(rt.tipTimer);
    var dur = (opts.duration > 0) ? opts.duration : TIP_MS;
    rt.tipTimer = later(function () { hideTip(); }, dur);
    return true;
  } catch (e) { return false; }
}

function hideTip() {
  cancelTimer(rt.tipTimer); rt.tipTimer = 0;
  rt.tip = null;
  try {
    if (rt.els && rt.els.tip) {
      rmClass(rt.els.tip, 'on');
      setHidden(rt.els.tip, true);
      setTabIndex(rt.els.tip, false);
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ 입력 감지 (비차단 · capture) */
function onPointerDown(e) {
  try {
    if (rt.tip) hideTip(); /* 1줄 팁은 어디를 탭해도 닫힌다(팁 자체는 pointer-events:none → 게임 조작 통과) */
    if (!rt.active) return;
    var t = e && e.target;
    if (closestIds(t, ['cplFtueSkip', 'cplFtueTip'])) return;
    var idx = state.step;
    if (idx === 0) {
      if (closestIds(t, STEP1_TARGETS)) {
        rt.pid = (e.pointerId !== undefined) ? e.pointerId : 1;
        rt.sx = (+e.clientX) || 0;
        rt.sy = (+e.clientY) || 0;
      }
    } else if (idx === 1) {
      if (closestIds(t, STEP2_TARGETS)) completeStep('pointer');
    } else if (idx === 2) {
      if (closestIds(t, STEP3_TARGETS)) completeStep('pointer');
    }
  } catch (err) {}
}

function onPointerMove(e) {
  try {
    if (!rt.active || state.step !== 0 || rt.pid === null) return;
    var pid = (e.pointerId !== undefined) ? e.pointerId : 1;
    if (pid !== rt.pid) return;
    var dx = ((+e.clientX) || 0) - rt.sx;
    var dy = ((+e.clientY) || 0) - rt.sy;
    if (dx * dx + dy * dy >= 400) completeStep('drag'); /* 20px 이상 실제로 밀었을 때 */
  } catch (err) {}
}

function onPointerUp(e) {
  try {
    if (rt.pid === null) return;
    var pid = (e && e.pointerId !== undefined) ? e.pointerId : 1;
    if (pid === rt.pid) rt.pid = null;
  } catch (err) {}
}

function onKeyDown(e) {
  try {
    if (!rt.active || !e) return;
    var tag = (e.target && e.target.tagName) ? String(e.target.tagName).toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var code = e.code || e.key || '';
    if (state.step === 0 && MOVE_CODES[code]) completeStep('key');
    else if (state.step === 1 && (code === 'KeyF' || code === 'KeyE')) completeStep('key');
  } catch (err) {}
}

function onClickCapture(e) {
  try {
    if (!rt.active) return;
    var t = e && e.target;
    if (state.step === 1 && closestIds(t, STEP2_TARGETS)) completeStep('click');
    else if (state.step === 2 && closestIds(t, STEP3_TARGETS)) completeStep('click');
  } catch (err) {}
}

function onResize() {
  try {
    if (rt.active) { placeBadge(); placeRing(); }
  } catch (e) {}
}

function onVisibility() {
  try { if (doc && doc.hidden) { rt.pid = null; } } catch (e) {}
}

function onStorage(e) {
  try {
    if (e && e.key && e.key !== KEY) return;
    var s = loadState();
    if (s.done) {
      state.done = true; state.skipped = s.skipped; state.step = 3; state.completedAt = s.completedAt;
      rt.active = false; rt.pid = null;
      hideBadge();
    }
  } catch (err) {}
}

function bind() {
  if (!hasDOM || rt.bound) return;
  rt.bound = true;
  try {
    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.addEventListener('pointermove', onPointerMove, true);
    doc.addEventListener('pointerup', onPointerUp, true);
    doc.addEventListener('pointercancel', onPointerUp, true);
    doc.addEventListener('keydown', onKeyDown, true);
    doc.addEventListener('click', onClickCapture, true);
    doc.addEventListener('visibilitychange', onVisibility, false);
    if (root.addEventListener) {
      root.addEventListener('resize', onResize, true);
      root.addEventListener('orientationchange', onResize, true);
      root.addEventListener('storage', onStorage, false);
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ 자동 부팅 · 감지 */
function fieldReady() {
  try {
    if (!doc || doc.hidden) return false;
    var app = root.CPL && root.CPL.app;
    var field = false;
    if (app && app.mode) field = (app.mode === 'field');
    else if (doc.body && doc.body.classList) field = hasClass(doc.body, 'mode-field');
    if (!field) return false;
    var cut = root.CPL && root.CPL.D && root.CPL.D.V96 && root.CPL.D.V96.cut;
    if (cut && cut.active) return false; /* 15초 오프닝 시네마틱 중엔 띄우지 않는다 */
    return true;
  } catch (e) { return false; }
}

function detectArcadeGame() {
  try {
    var p = byId('arcadePlay');
    if (p) {
      var shown = hasClass(p, 'show') || getAttr(p, 'aria-hidden') === 'false';
      if (shown) {
        var g = getAttr(p, 'data-game');
        if (g) return g;
      }
    }
    var app = root.CPL && root.CPL.app;
    if (app && app.mode === 'arcade') {
      var W = root.CPL && root.CPL.W;
      var AR = (W && W.arcade) || (root.CPL && root.CPL.arcade);
      if (AR && AR.active) return AR.active;
    }
  } catch (e) {}
  return null;
}

function tick() {
  try {
    if (!hasDOM || !doc) return;
    if (doc.hidden) return;

    /* 0) 이미 온보딩을 마친 유저에겐 다시 띄우지 않는다 */
    captureVeteran();
    if (!state.done && isVeteranDone()) markVeteranDone();

    /* 1) 자동 부팅: 필드 진입 + 시네마틱 종료 후 2틱(≈1.2초) 대기 */
    if (!state.done && AUTO && !rt.active) {
      if (fieldReady()) {
        rt.fieldDwell++;
        if (rt.fieldDwell >= 2) start();
      } else {
        rt.fieldDwell = 0;
      }
    } else if (rt.active) {
      var app = root.CPL && root.CPL.app;
      if (state.step === 0 && app) {
        var jx = 0, jz = 0;
        try { jx = (+(app.joy && app.joy.x)) || 0; jz = (+(app.joy && app.joy.z)) || 0; } catch (e) {}
        if (jx * jx + jz * jz >= 0.16) completeStep('joy');
        var keys = app.keys;
        if (rt.active && state.step === 0 && keys) {
          for (var k in MOVE_CODES) { if (keys[k]) { completeStep('key'); break; } }
        }
      }
      if (rt.active && state.step === 2) {
        if (app && app.mode === 'arcade') completeStep('mode');
        if (rt.active) {
          var hub = byId('arcadeHubModal'); if (hub && hasClass(hub, 'open')) completeStep('hub');
        }
        if (rt.active) {
          var wm = byId('worldMapModal'); if (wm && hasClass(wm, 'open')) completeStep('map');
        }
      }
      if (rt.active) {
        rt.tickCount++;
        placeRing();
        if ((rt.tickCount % 4) === 0) placeBadge();
      }
    }

    /* 2) 미니게임 최초 방문 1줄 팁 자동 감지 */
    if (AUTO) {
      var gid = detectArcadeGame();
      if (gid) showTip(gid);
    }
  } catch (e) {}
}

function boot() {
  if (!hasDOM) return;
  try { bind(); } catch (e) {}
  if (AUTO) {
    try { rt.timer = every(tick, TICK_MS); } catch (e) {}
  }
}

try { boot(); } catch (e) {}

root.CPL_FTUE = {
  version: VERSION,
  storageKey: KEY,
  steps: STEPS.map(function (s) { return { id: s.id, msg: s.msg }; }),
  tips: (function () { var o = {}; for (var k in TIPS) if (Object.prototype.hasOwnProperty.call(TIPS, k)) o[k] = TIPS[k]; return o; })(),
  start: start,
  skip: skip,
  reset: reset,
  showTip: showTip,
  hideTip: hideTip,
  reposition: reposition,
  status: status,
  isDone: isDone
};
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
