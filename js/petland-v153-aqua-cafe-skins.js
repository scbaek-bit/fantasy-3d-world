/* 🌊☕ 큐브 펫 랜드 v153 병렬 5 — 『오션 먹방!』(Roblox Fish Eat Fish) 딥오션 아쿠아 글래스 + 『카페』(Animal Crossing / 캐주얼 타이쿤) 우드 & 버터크림 스킨
   독립 확장 모듈 — 기존 파일 무접촉 · SAVE_KEY/SAVE_VERSION 불변 · 저장/네트워크 호출 0
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 1) 오션 먹방!  `#arcadePlay.show[data-game="aqua"]`
        · style-v153-aqua-cafe-skins.css 주입(1회) — 딥오션 #072C40 + 아쿠아 #28C5D6 (100% 불투명 · blur 0).
        · body.v153-aqua-on · #aqTraitsFx[data-v153-skin="aqua"] · #v59Hud[data-v153-skin="aqua"] 표식.
        · 하단 「행운 / XP 배율」 두 줄 컬러 게이지 바: #aqSlimBar(.aqsl) 의 첫 번째 .aqsl-row 바로 뒤에
          행운 트랙 `#v153AqLuckTrack > b#v153AqLuckFill` 를 <i> 로 끼워 넣는다.
            - 기존 #aqXpFill · #aqLuckVal · #aqXpMulVal 노드/참조는 절대 건드리지 않는다 (innerHTML 재작성 0 → aqua-traits 캐시 유효).
            - 폭은 #aqLuckVal 텍스트(예 "100%")를 읽어 0~100% 로 동기화 (값이 없거나 이상하면 100%).
            - .aqsl 의 right 12 · bottom 92 · width 152 좌표는 CSS·JS 모두 건드리지 않는다 (v148 0px² 잠금).
        · 나머지(먹이 폭주 카운트다운 칩 · 접힌 1위 크라운 칩 · 미니 리더보드 · v59Hud 스킨)는 CSS 전용 —
          이 모듈은 스코프 표식과 행운 게이지 트랙만 관리한다.
   ■ 2) 카페  `body.mode-cafe` / `#cafeUI.show`
        · body.v153-cafe-on · #cafeUI[data-v153-skin="cafe"] · #cafeVip[data-v153-awning="0|1"] ·
          #vipServeBtn[data-v153-honey="1"] · #cafeTray[data-v153-wood="1"] 표식만 (모양은 CSS).
        · 카페 좌표·안여백·'인기 3 ⌄' 칩은 불변.
   ■ 3) 게임/화면 전환 — 다른 게임·화면으로 넘어가면 표식과 행운 트랙을 전부 되돌린다 (잔여물 0).
   ■ 공개 API — window.AquaCafeSkins (별칭 CPL.AquaCafeSkins · CPL.V153AquaCafeSkins)
        installCss · boot · shutdown · tick · decorateAqua · decorateCafe · leaveAqua · leaveCafe · leaveGame
        isAquaActive · isCafeActive · ensureAquaLuckTrack · syncLuckBar · parseLuckPct · _state · stats
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var doc = root.document;
var VERSION = 153;
var CSS_ID = 'v153-aqua-cafe-skins-css';
var CSS_HREF = 'style-v153-aqua-cafe-skins.css?v=172';
var LUCK_TRACK_ID = 'v153AqLuckTrack';
var LUCK_FILL_ID = 'v153AqLuckFill';
var CROWN_SRC = 'assets/icons/chibi/128/crown_rank.png?v=151';
var AQUA_TOKENS = { ocean: '#072C40', aqua: '#28C5D6', gold: '#FFE27A', mint: '#7FF3D6' };
var CAFE_TOKENS = { wood: '#5B3B22', cream: '#FFF8EC', honey: '#FFC93F', honeyDeep: '#A86A12' };

var S = {
  booted: false, timer: null, obs: null, mode: null, luckPct: -1,
  stats: { aquaOn: 0, aquaOff: 0, cafeOn: 0, cafeOff: 0, luckTrackAdded: 0, luckSync: 0, awningOn: 0, errors: 0 }
};

function byId(id) { try { return doc ? doc.getElementById(id) : null; } catch (e) { return null; } }
function bodyEl() { try { return doc ? doc.body : null; } catch (e) { return null; } }

/* ================================================================ 0) CSS 주입 (index.html 무접촉) */
function installCss(d) {
  d = d || doc; if (!d) return null;
  var head = d.head || d.documentElement; if (!head) return null;
  var cur = d.getElementById(CSS_ID); if (cur) return cur;
  var links = d.querySelectorAll ? d.querySelectorAll('link[href*="style-v153-aqua-cafe-skins.css"]') : [];
  if (links && links.length) { try { links[0].id = CSS_ID; } catch (e) {} return links[0]; }
  if (!d.createElement) return null;
  var l = d.createElement('link');
  l.id = CSS_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
  head.appendChild(l);
  return l;
}

/* ================================================================ 1) 스코프 판정 */
function isAquaActive() {
  if (!doc) return false;
  var ap = byId('arcadePlay'); if (!ap || !ap.classList) return false;
  return ap.classList.contains('show') && ap.getAttribute('data-game') === 'aqua';
}
function isCafeActive() {
  if (!doc) return false;
  var b = bodyEl();
  if (b && b.classList && b.classList.contains('mode-cafe')) return true;
  var cf = byId('cafeUI');
  return !!(cf && cf.classList && cf.classList.contains('show'));
}

/* ================================================================ 2) 오션 먹방! — 행운 / XP 배율 두 줄 컬러 게이지 바 */
function parseLuckPct(text) {
  if (text == null) return 100;
  var m = String(text).match(/(-?\d+(?:\.\d+)?)\s*%?/);
  if (!m) return 100;
  var n = parseFloat(m[1]);
  if (!isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function ensureAquaLuckTrack() {
  if (!doc || !doc.createElement) return null;
  var bar = byId('aqSlimBar'); if (!bar) return null;
  var t = byId(LUCK_TRACK_ID);
  if (t && t.parentNode === bar) return t;
  if (t && t.parentNode) t.parentNode.removeChild(t);
  var startPct = S.luckPct >= 0 ? S.luckPct : 100;
  t = doc.createElement('i');
  t.id = LUCK_TRACK_ID; t.className = 'aqsl-track v153-aq-luck-track';
  t.setAttribute('aria-hidden', 'true');
  t.setAttribute('data-v153-luck', String(startPct));
  var f = doc.createElement('b');
  f.id = LUCK_FILL_ID;
  f.style.width = startPct + '%';
  t.appendChild(f);
  /* 첫 번째 .aqsl-row(행운) 바로 뒤 = 두 줄 컬러 게이지(행운 시안→민트 · XP 골드) */
  var row = bar.querySelector ? bar.querySelector('.aqsl-row') : null;
  if (row && row.parentNode === bar) {
    if (row.nextSibling) bar.insertBefore(t, row.nextSibling); else bar.appendChild(t);
  } else bar.appendChild(t);
  S.stats.luckTrackAdded++;
  return t;
}

function syncLuckBar() {
  var fill = byId(LUCK_FILL_ID);
  if (!fill) return -1;
  var valEl = byId('aqLuckVal');
  var pct = parseLuckPct(valEl ? valEl.textContent : null);
  var w = pct + '%';
  if (fill.style.width !== w) fill.style.width = w;
  var tr = byId(LUCK_TRACK_ID);
  if (tr && tr.getAttribute('data-v153-luck') !== String(pct)) tr.setAttribute('data-v153-luck', String(pct));
  if (S.luckPct !== pct) { S.luckPct = pct; S.stats.luckSync++; }
  return pct;
}

/* ================================================================ 3) 스킨 표식 (오션 / 카페) */
function decorateAqua() {
  if (!doc || !isAquaActive()) return false;
  var b = bodyEl();
  if (b && b.classList && !b.classList.contains('v153-aqua-on')) { b.classList.add('v153-aqua-on'); S.stats.aquaOn++; }
  var fx = byId('aqTraitsFx');
  if (fx && fx.setAttribute && fx.getAttribute('data-v153-skin') !== 'aqua') fx.setAttribute('data-v153-skin', 'aqua');
  var hud = byId('v59Hud');
  if (hud && hud.getAttribute && hud.getAttribute('data-game') === 'aqua' && hud.getAttribute('data-v153-skin') !== 'aqua') hud.setAttribute('data-v153-skin', 'aqua');
  ensureAquaLuckTrack();
  syncLuckBar();
  return true;
}

function leaveAqua() {
  if (!doc) return false;
  var b = bodyEl();
  if (b && b.classList && b.classList.contains('v153-aqua-on')) { b.classList.remove('v153-aqua-on'); S.stats.aquaOff++; }
  var fx = byId('aqTraitsFx'); if (fx && fx.removeAttribute) fx.removeAttribute('data-v153-skin');
  var hud = byId('v59Hud'); if (hud && hud.getAttribute && hud.getAttribute('data-v153-skin') === 'aqua') hud.removeAttribute('data-v153-skin');
  var t = byId(LUCK_TRACK_ID); if (t && t.parentNode) t.parentNode.removeChild(t);
  S.luckPct = -1;
  return true;
}

function setCafeAttr(el, name, val) {
  if (!el || !el.setAttribute) return;
  if (el.getAttribute(name) !== val) el.setAttribute(name, val);
}
function clearCafeAttr(el, name) {
  if (el && el.getAttribute && el.getAttribute(name) != null) el.removeAttribute(name);
}

function decorateCafe() {
  if (!doc || !isCafeActive()) return false;
  var b = bodyEl();
  if (b && b.classList && !b.classList.contains('v153-cafe-on')) { b.classList.add('v153-cafe-on'); S.stats.cafeOn++; }
  var cafe = byId('cafeUI');
  if (cafe) {
    setCafeAttr(cafe, 'data-v153-skin', 'cafe');
    var vip = byId('cafeVip');
    if (vip) {
      var on = !!(vip.classList && vip.classList.contains('on'));
      var v = on ? '1' : '0';
      if (on && vip.getAttribute('data-v153-awning') !== '1') S.stats.awningOn++;
      setCafeAttr(vip, 'data-v153-awning', v);
    }
    setCafeAttr(byId('vipServeBtn'), 'data-v153-honey', '1');
    setCafeAttr(byId('cafeTray'), 'data-v153-wood', '1');
  }
  return true;
}

function leaveCafe() {
  if (!doc) return false;
  var b = bodyEl();
  if (b && b.classList && b.classList.contains('v153-cafe-on')) { b.classList.remove('v153-cafe-on'); S.stats.cafeOff++; }
  var cafe = byId('cafeUI'); clearCafeAttr(cafe, 'data-v153-skin');
  clearCafeAttr(byId('cafeVip'), 'data-v153-awning');
  clearCafeAttr(byId('vipServeBtn'), 'data-v153-honey');
  clearCafeAttr(byId('cafeTray'), 'data-v153-wood');
  return true;
}

function leaveGame() {
  leaveAqua();
  leaveCafe();
  S.mode = null;
}

/* ================================================================ 4) tick · boot */
function tick() {
  if (!doc) return;
  try {
    var aq = isAquaActive();
    var cf = !aq && isCafeActive();
    if (aq) {
      if (S.mode && S.mode !== 'aqua') leaveGame();
      S.mode = 'aqua';
      decorateAqua();
    } else if (cf) {
      if (S.mode && S.mode !== 'cafe') leaveGame();
      S.mode = 'cafe';
      decorateCafe();
    } else {
      if (S.mode) leaveGame();
      S.mode = null;
    }
  } catch (e) { S.stats.errors++; }
}

function attachObserver() {
  if (S.obs || typeof root.MutationObserver !== 'function' || !doc) return;
  try {
    S.obs = new root.MutationObserver(function () { tick(); });
    if (doc.body) S.obs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    var ap = byId('arcadePlay'); if (ap) S.obs.observe(ap, { attributes: true, attributeFilter: ['class', 'data-game'] });
    var cf = byId('cafeUI'); if (cf) S.obs.observe(cf, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
}

function boot() {
  if (S.booted || !doc) return api;
  installCss(doc);
  S.booted = true;
  tick();
  attachObserver();
  try { if (!S.timer && typeof root.setInterval === 'function') S.timer = root.setInterval(tick, 150); } catch (e) {}
  try { if (typeof root.addEventListener === 'function') root.addEventListener('resize', function () { tick(); }); } catch (e) {}
  return api;
}

function shutdown() {
  if (S.timer) { try { root.clearInterval(S.timer); } catch (e) {} S.timer = null; }
  if (S.obs) { try { S.obs.disconnect(); } catch (e) {} S.obs = null; }
  if (doc) leaveGame();
  S.booted = false;
  S.mode = null;
}

var api = {
  version: VERSION,
  cssId: CSS_ID,
  cssHref: CSS_HREF,
  CROWN_SRC: CROWN_SRC,
  LUCK_TRACK_ID: LUCK_TRACK_ID,
  LUCK_FILL_ID: LUCK_FILL_ID,
  AQUA_TOKENS: AQUA_TOKENS,
  CAFE_TOKENS: CAFE_TOKENS,
  boot: boot, shutdown: shutdown, tick: tick, installCss: installCss,
  decorateAqua: decorateAqua, decorateCafe: decorateCafe,
  leaveAqua: leaveAqua, leaveCafe: leaveCafe, leaveGame: leaveGame,
  isAquaActive: isAquaActive, isCafeActive: isCafeActive,
  ensureAquaLuckTrack: ensureAquaLuckTrack, syncLuckBar: syncLuckBar, parseLuckPct: parseLuckPct,
  _state: function () {
    return { booted: S.booted, mode: S.mode, luckPct: S.luckPct, stats: { aquaOn: S.stats.aquaOn, aquaOff: S.stats.aquaOff, cafeOn: S.stats.cafeOn, cafeOff: S.stats.cafeOff, luckTrackAdded: S.stats.luckTrackAdded, luckSync: S.stats.luckSync, awningOn: S.stats.awningOn, errors: S.stats.errors } };
  },
  stats: S.stats
};

root.AquaCafeSkins = api;
var D = root.CPL = root.CPL || {};
D.AquaCafeSkins = api; D.V153AquaCafeSkins = api;

/* 자동 부팅 — 일반 브라우저. 테스트는 root.__CPL_V153_AQCAFE_NO_AUTOBOOT = true 로 끈다. */
try {
  if (doc && !root.__CPL_V153_AQCAFE_NO_AUTOBOOT && !root.__CPL_V153_NO_AUTOBOOT) {
    if (doc.readyState === 'loading' && typeof root.addEventListener === 'function') {
      root.addEventListener('DOMContentLoaded', function () { boot(); });
    } else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
