/* 🎁⚔️ 팡팡 펫 월드 v163 병렬 5 — 「보물 상자」 다크 고딕 통일(44265) + 「팡팡 러시!」 보스 라벨 분리(44261) 독립 확장 모듈
   ────────────────────────────────────────────────────────────────────────────────────────────────
   · 기존 JS/CSS 무접촉 — 신규 CSS 2장(style-v163-chest-gothic.css · style-v163-rush-themes.css)을 런타임에 1회 주입
   · 44265: #svChest 모달을 다크 고딕 퍼플+골드로 통일(크림 글라스 ::before 제거 · 네모 판/빛살 제거 · 단일 보상 카드 · 고대비 글씨)
   · 44261: #lwBossBar.on(보스전) 동안 #arcadePlay 에 lw-boss-labels-off 클래스를 토글해 잡몹 이름표/HP 바를 숨김
     (:has() 미지원 브라우저 폴백 · 지원 브라우저는 CSS 만으로도 동작)
   · SAVE_KEY / SAVE_VERSION 불변 · 저장소 접근 0 · 래퍼 멱등
   공개: window.ChestRushThemes = CPL.CHESTRUSH = V (version 163)
   ──────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';
if (!root) return;

var VERSION = 163;
var CSS_LIST = [
  { id: 'v163ChestGothicCss', href: 'style-v163-chest-gothic.css?v=173' },
  { id: 'v163RushThemesCss', href: 'style-v163-rush-themes.css?v=173' }
];
var stats = { injected: 0, toggles: 0, bossOn: 0, errors: 0, ticks: 0 };

function getD() { return root.CPL || null; }
function getW() { return (root.CPL && root.CPL.W) ? root.CPL.W : null; }
function getDoc() { return root.document || null; }
function logErr() { stats.errors++; }

function injectCss() {
  var doc = getDoc(); if (!doc || !doc.head || !doc.createElement) return 0;
  var n = 0;
  for (var i = 0; i < CSS_LIST.length; i++) {
    var it = CSS_LIST[i];
    try {
      if (doc.getElementById(it.id)) { n++; continue; }
      var links = doc.querySelectorAll ? doc.querySelectorAll('link[href*="' + it.href.split('?')[0] + '"]') : [];
      if (links && links.length) { try { links[0].id = it.id; } catch (e0) {} n++; continue; }
      var l = doc.createElement('link'); l.id = it.id; l.rel = 'stylesheet'; l.href = it.href;
      doc.head.appendChild(l); n++;
    } catch (e) { logErr(); }
  }
  stats.injected = n;
  return n;
}

/* 보스전이면 #arcadePlay 에 lw-boss-labels-off — CSS 가 잡몹 이름표·HP 바를 숨긴다(보스 HP 숫자 겹침 0px²) */
function syncBossLabels() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return false;
  try {
    var play = doc.getElementById('arcadePlay'); if (!play || !play.classList) return false;
    var bar = doc.getElementById('lwBossBar');
    var on = !!(bar && bar.classList && bar.classList.contains('on'));
    var has = play.classList.contains('lw-boss-labels-off');
    if (on !== has) { play.classList.toggle('lw-boss-labels-off', on); stats.toggles++; }
    if (on) stats.bossOn++;
    return on;
  } catch (e) { logErr(); return false; }
}

/* WCAG 대비비(테스트·검증용 순수 함수) */
function relLum(hex) {
  var h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  var f = function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(a, b) {
  var la = relLum(a), lb = relLum(b);
  var hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

var installedFlag = false;
function install() {
  var W = getW();
  try { injectCss(); } catch (e) { logErr(); }
  try {
    /* 가장 바깥 래퍼로 한 번만 — 늦게 로드되는 다른 모듈(lastwar 등)이 다시 감싸면 다음 프레임에 스스로 재후킹 */
    if (W && typeof W.updateArcade === 'function' && !W.updateArcade.__v163crtOuter) {
      var prevU = W.updateArcade;
      var wrapU = function () {
        var r = prevU.apply(this, arguments);
        try { stats.ticks++; syncBossLabels(); } catch (e) { logErr(); }
        try { var cur = getW(); if (cur && cur.updateArcade && cur.updateArcade !== wrapU && !cur.updateArcade.__v163crtOuter) install(); } catch (e2) {}
        return r;
      };
      wrapU.__v163crtOuter = true; wrapU.__v163crt = true; W.updateArcade = wrapU;
    }
  } catch (e) { logErr(); }
  try { syncBossLabels(); } catch (e) {}
  installedFlag = true;
  return true;
}

var V = {
  version: VERSION, name: 'ChestRushThemes',
  css: CSS_LIST.slice(), injectCss: injectCss, syncBossLabels: syncBossLabels,
  contrastRatio: contrastRatio, install: install, installed: function () { return !!installedFlag; },
  state: function () { return { version: VERSION, installed: !!installedFlag, injected: stats.injected, toggles: stats.toggles, errors: stats.errors, ticks: stats.ticks }; }
};
root.ChestRushThemes = V;
try { root.CPL = root.CPL || {}; root.CPL.CHESTRUSH = V; } catch (e) {}

try { install(); } catch (e) {}
try {
  var _doc = getDoc();
  if (_doc && _doc.addEventListener) {
    if (_doc.readyState === 'loading') _doc.addEventListener('DOMContentLoaded', function () { try { install(); syncBossLabels(); } catch (e) {} });
  }
  if (root.addEventListener) root.addEventListener('load', function () { try { install(); syncBossLabels(); } catch (e) {} });
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
