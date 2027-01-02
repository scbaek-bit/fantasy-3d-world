/* 🎬 팡팡 펫 월드 v178 병렬 1 — 15초 인트로 애니메이션 (경량 MP4 · 자동재생 · 스킵 · 소리 · 다시보기)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 왜 번들을 직접 고치지 않는가
     js/bundle-*.js 11개는 tests/v175-js-bundle.test.js 가 sha256·바이트를 원본 그대로 고정한다(무접촉 계약).
     그래서 이 파일은 index.html 마지막 1줄로만 얹는 '독립 모듈'이다 — 기존 번들·타이틀 코드 무수정.
   ■ 흐름
     첫 진입(DOMContentLoaded) → 로딩·타이틀(z-index 140/200) 위 z-index 300 오버레이로 15초 MP4 자동재생(muted)
       → ended / '건너뛰기 ▸' 탭 → 300ms 페이드아웃 → display:none · pause() · src 제거(load) 로 메모리 해제
       → underneath 의 로딩/타이틀 화면이 그대로 즉시 노출.
     'error' 이벤트 또는 3초 안에 첫 프레임(loadeddata) 미도착 → 조용히 자동 건너뛰기(검은 화면 갇힘 0).
   ■ 모바일 자동재생 정책
     <video playsinline webkit-playsinline muted preload="auto" poster="assets/media/intro-poster.jpg">
     첫 진입은 항상 muted 재생, 우상단 '소리 켜기' 칩 1탭 → 즉시 언뮤트(video.muted=false). 언뮤트 재생이 거부되면
     자동으로 음소거로 복귀·재시도.
   ■ 재방문 & 다시보기
     localStorage 키 'ppw_intro_seen_v178' — 처음 1회만 자동재생. 타이틀 화면 '인트로' 칩(#v178IntroReplay)으로 언제든 재생.
     URL 에 ?intro=1 이 있으면 저장값과 무관하게 무조건 재생(테스트·공유용).
   ■ 스타일은 style-v178-intro.css (필터 0 · 텍스트 외곽선 0). 검증: tests/v178-intro.test.js (순수 Node + jsdom) */
(function(){
'use strict';
var root = (typeof window !== 'undefined') ? window : null;
if (!root) return;
var doc = root.document || null;
var C = root.CPL = root.CPL || {};
if (C.V178Intro && C.V178Intro.__installed) return;

var VERSION = 178;
var NAME = 'intro15';
var STORAGE_KEY = 'ppw_intro_seen_v178';
var SRC = 'assets/media/intro-15s.mp4';
var SRC_URL = SRC + '?v=178';
var POSTER = 'assets/media/intro-poster.jpg';
var FADE_MS = 300;            /* 종료/건너뛰기 페이드아웃 */
var LOAD_TIMEOUT_MS = 3000;   /* 3초 이상 첫 프레임 미도착 → 자동 건너뛰기 */

var OVERLAY_ID = 'v178Intro';
var VIDEO_ID = 'v178IntroVideo';
var SOUND_ID = 'v178IntroSound';
var SKIP_ID = 'v178IntroSkip';
var BAR_ID = 'v178IntroBar';
var FILL_ID = 'v178IntroFill';
var REPLAY_ID = 'v178IntroReplay';

var state = {
  booted: false,
  active: false,
  ending: false,
  ended: false,
  ready: false,
  reason: null,
  muted: true,
  progress: 0,
  autoplay: false,
  seenBefore: false,
  plays: 0,
  skips: 0,
  errors: 0,
  timeouts: 0,
  replays: 0,
  played: 0,
  timer: null,
  fadeTimer: null,
  rafId: null
};

/* ================================================================ 유틸 */
function q(id){ try { return doc ? doc.getElementById(id) : null; } catch (e) { return null; } }
function timerSet(fn, ms){ return (root.setTimeout || setTimeout)(fn, ms); }
function timerClear(id){ try { (root.clearTimeout || clearTimeout)(id); } catch (e) {} }
function storageGet(k){ try { return root.localStorage ? root.localStorage.getItem(k) : null; } catch (e) { return null; } }
function storageSet(k, v){ try { if (root.localStorage) { root.localStorage.setItem(k, v); return true; } } catch (e) {} return false; }
function storageRemove(k){ try { if (root.localStorage) root.localStorage.removeItem(k); } catch (e) {} }

/* ================================================================ 저장 · URL 판정 (순수 함수) */
function hasSeen(){ return !!storageGet(STORAGE_KEY); }
function markSeen(){ return storageSet(STORAGE_KEY, '1'); }
function clearSeen(){ storageRemove(STORAGE_KEY); }

/* ?intro=1 이면 저장값과 무관하게 무조건 재생 */
function hasIntroParam(search){
  var s = String(search != null ? search : ((root.location && root.location.search) || ''));
  if (!s) return false;
  if (s.charAt(0) === '?') s = s.slice(1);
  var parts = s.split('&');
  for (var i = 0; i < parts.length; i++) {
    var kv = parts[i].split('=');
    if (kv[0] === 'intro' && kv[1] === '1') return true;
  }
  return false;
}

/* 첫 진입(미시청) 또는 ?intro=1 → 자동재생. 재방문은 타이틀 '인트로' 칩으로만 */
function shouldAutoPlay(search){
  if (hasIntroParam(search)) return true;
  return !hasSeen();
}

/* ================================================================ DOM 구성 (오버레이 + 타이틀 다시보기 칩) */
function buildOverlay(){
  var ov = doc.createElement('div');
  ov.id = OVERLAY_ID;
  ov.className = 'v178-intro';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', '팡팡 펫 월드 인트로 애니메이션');
  ov.setAttribute('aria-hidden', 'true');
  ov.setAttribute('data-muted', 'true');
  ov.hidden = true;
  ov.style.display = 'none';
  ov.innerHTML =
    '<video id="' + VIDEO_ID + '" class="v178-intro-video" playsinline webkit-playsinline muted preload="auto" poster="' + POSTER + '" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>' +
    '<div class="v178-intro-vignette" aria-hidden="true"></div>' +
    '<div class="v178-intro-ctrls">' +
      '<button type="button" id="' + SOUND_ID + '" class="v178-intro-chip v178-intro-sound" aria-pressed="false" aria-label="소리 켜기">소리 켜기</button>' +
      '<button type="button" id="' + SKIP_ID + '" class="v178-intro-chip v178-intro-skip" aria-label="인트로 건너뛰기">건너뛰기 ▸</button>' +
    '</div>' +
    '<div id="' + BAR_ID + '" class="v178-intro-bar" aria-hidden="true"><i id="' + FILL_ID + '" class="v178-intro-fill"></i></div>';
  doc.body.appendChild(ov);
  return ov;
}

function buildReplayButton(){
  var rep = doc.createElement('button');
  rep.type = 'button';
  rep.id = REPLAY_ID;
  rep.className = 'v178-intro-replay';
  rep.textContent = '인트로';
  rep.setAttribute('aria-label', '인트로 애니메이션 다시 보기');
  var host = doc.querySelector('#titleScr .gds-title-secondary');
  if (host) {
    host.appendChild(rep);
    host.classList.add('v178-has-replay');
    return rep;
  }
  var menu = doc.querySelector('#titleScr .gds-title-menu') || q('titleScr');
  if (menu) menu.appendChild(rep);
  return rep;
}

function ensureDom(){
  if (!doc || !doc.body) return null;
  var ov = q(OVERLAY_ID);
  if (!ov) ov = buildOverlay();
  if (!q(REPLAY_ID)) buildReplayButton();
  return ov;
}

/* ================================================================ UI 반영 */
function setSoundUi(on){
  var b = q(SOUND_ID);
  if (b) {
    var label = on ? '소리 끄기' : '소리 켜기';
    if (b.textContent !== label) b.textContent = label;
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  var ov = q(OVERLAY_ID);
  if (ov) ov.setAttribute('data-muted', on ? 'false' : 'true');
}

function setProgress(ratio){
  var r = Math.max(0, Math.min(1, Number(ratio) || 0));
  state.progress = r;
  var fill = q(FILL_ID);
  if (fill) fill.style.transform = 'scaleX(' + (Math.round(r * 1000) / 1000) + ')';
  var bar = q(BAR_ID);
  if (bar) bar.setAttribute('aria-valuenow', String(Math.round(r * 100)));
}

function setMuted(muted){
  var v = q(VIDEO_ID);
  var m = !!muted;
  if (v) { try { v.muted = m; v.defaultMuted = m; } catch (e) {} }
  state.muted = m;
  setSoundUi(!m);
  return m;
}

/* 소리 켜기/끄기 토글 (1탭) — 켤 때 정지 상태면 같은 제스처 안에서 재생 재개 */
function toggleSound(){
  var v = q(VIDEO_ID);
  if (!v) return state.muted;
  var nextMuted = !state.muted;
  setMuted(nextMuted);
  if (!nextMuted && state.active && !state.ending) {
    var paused = true;
    try { paused = !!v.paused; } catch (e) {}
    if (paused) safePlay(v);
  }
  return state.muted;
}

/* ================================================================ 재생 · 진행 · 종료 */
function clearLoadTimer(){
  if (state.timer) { timerClear(state.timer); state.timer = null; }
}

function armTimeout(){
  clearLoadTimer();
  state.timer = timerSet(function(){
    state.timer = null;
    if (!state.active || state.ending) return;
    if (state.ready) return;
    state.timeouts++;
    finish('timeout');
  }, LOAD_TIMEOUT_MS);
}

function startRaf(){
  if (state.rafId != null) return;
  if (typeof root.requestAnimationFrame !== 'function') return;
  var step = function(){
    state.rafId = null;
    if (!state.active) return;
    onTimeUpdate();
    if (state.active && typeof root.requestAnimationFrame === 'function') state.rafId = root.requestAnimationFrame(step);
  };
  try { state.rafId = root.requestAnimationFrame(step); } catch (e) { state.rafId = null; }
}

function stopRaf(){
  if (state.rafId != null && typeof root.cancelAnimationFrame === 'function') {
    try { root.cancelAnimationFrame(state.rafId); } catch (e) {}
  }
  state.rafId = null;
}

function onTimeUpdate(){
  if (!state.active) return;
  var v = q(VIDEO_ID);
  if (!v) return;
  var d = Number(v.duration);
  if (isFinite(d) && d > 0) setProgress((Number(v.currentTime) || 0) / d);
}

function onReady(){
  if (!state.active) return;
  state.ready = true;
  clearLoadTimer();
}

function onVideoError(){
  if (!state.active || state.ending) return;
  state.errors++;
  finish('error');
}

function onPlayRejected(){
  if (!state.active || state.ending) return;
  var v = q(VIDEO_ID);
  if (v && !state.muted) {
    /* 언뮤트 재생 거부 → 음소거로 자동 복귀 후 재시도 */
    setMuted(true);
    safePlay(v);
    return;
  }
  state.errors++;
  finish('error');
}

function safePlay(v){
  try {
    var p = v.play();
    if (p && typeof p.then === 'function') {
      p.then(function(){ state.played++; }, function(){ onPlayRejected(); });
    }
  } catch (e) { /* play() 미지원 환경 — 이벤트/타임아웃 폴백이 처리 */ }
}

function bindVideo(){
  var v = q(VIDEO_ID);
  if (!v || v.__v178Bound) return;
  v.__v178Bound = true;
  if (typeof v.addEventListener === 'function') {
    v.addEventListener('loadeddata', onReady);
    v.addEventListener('canplay', onReady);
    v.addEventListener('playing', onReady);
    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('ended', function(){ if (state.active && !state.ending) finish('ended'); });
    v.addEventListener('error', onVideoError);
  }
}

function play(opts){
  opts = opts || {};
  if (!doc || !doc.body) return false;
  var ov = ensureDom();
  if (!ov) return false;
  var v = q(VIDEO_ID);
  if (!v) return false;

  if (state.fadeTimer) { timerClear(state.fadeTimer); state.fadeTimer = null; }
  clearLoadTimer();
  stopRaf();

  state.active = true;
  state.ending = false;
  state.ended = false;
  state.ready = false;
  state.reason = null;
  state.progress = 0;
  state.plays++;
  if (opts.replay) state.replays++;
  if (opts.auto) state.autoplay = true;

  ov.hidden = false;
  try { ov.removeAttribute('hidden'); } catch (e) {}
  try { ov.style.display = ''; } catch (e) {}
  try { ov.classList.remove('is-out'); } catch (e) {}
  ov.setAttribute('aria-hidden', 'false');
  setProgress(0);

  /* 첫 진입은 항상 음소거(모바일 자동재생 정책) — '소리 켜기' 1탭으로 즉시 언뮤트 */
  state.muted = true;
  setMuted(true);

  try { v.setAttribute('poster', POSTER); } catch (e) {}
  try { v.setAttribute('preload', 'auto'); } catch (e) {}
  try { v.setAttribute('src', SRC_URL); } catch (e) {}
  try { v.load(); } catch (e) {}
  try { v.currentTime = 0; } catch (e) {}

  bindVideo();
  startRaf();
  armTimeout();
  safePlay(v);
  return true;
}

/* ended · 건너뛰기 · error · timeout 공통 종료 → 300ms 페이드아웃 뒤 정리 */
function finish(reason){
  if (!state.active || state.ending) return false;
  state.ending = true;
  state.reason = reason || 'ended';
  if (state.reason === 'skip') state.skips++;
  clearLoadTimer();
  stopRaf();
  var v = q(VIDEO_ID);
  if (v) { try { v.pause(); } catch (e) {} }
  var ov = q(OVERLAY_ID);
  if (!ov) { cleanup(); return true; }
  try { ov.classList.add('is-out'); } catch (e) {}
  if (state.fadeTimer) timerClear(state.fadeTimer);
  state.fadeTimer = timerSet(function(){
    state.fadeTimer = null;
    cleanup();
  }, FADE_MS);
  return true;
}

/* 오버레이 제거(display:none) · 비디오 pause() · src 제거 + load() 로 디코더 메모리 해제 */
function cleanup(){
  stopRaf();
  clearLoadTimer();
  state.active = false;
  state.ending = false;
  state.ended = true;
  state.ready = false;

  var v = q(VIDEO_ID);
  if (v) {
    try { v.pause(); } catch (e) {}
    try { v.removeAttribute('src'); } catch (e) {}
    try { v.load(); } catch (e) {}
  }
  var ov = q(OVERLAY_ID);
  if (ov) {
    try { ov.classList.remove('is-out'); } catch (e) {}
    ov.hidden = true;
    try { ov.setAttribute('hidden', ''); } catch (e) {}
    try { ov.style.display = 'none'; } catch (e) {}
    ov.setAttribute('aria-hidden', 'true');
  }
  try {
    if (doc && typeof root.CustomEvent === 'function' && typeof doc.dispatchEvent === 'function') {
      doc.dispatchEvent(new root.CustomEvent('cpl-intro-closed', { detail: { reason: state.reason } }));
    }
  } catch (e) {}
}

/* ================================================================ 버튼 바인딩 (1회) */
function bindButton(el, fn){
  if (!el || el.__v178Bound) return;
  el.__v178Bound = true;
  el.addEventListener('click', function(ev){
    try { if (ev && ev.preventDefault) ev.preventDefault(); } catch (e) {}
    try { fn(ev); } catch (e) {}
  });
}

function bindUi(){
  bindButton(q(SOUND_ID), function(){ toggleSound(); });
  bindButton(q(SKIP_ID), function(){ finish('skip'); });
  bindButton(q(REPLAY_ID), function(){ play({ replay: true }); });
  bindVideo();
}

/* ================================================================ 부팅 */
function boot(){
  if (state.booted) return false;
  if (!doc || !doc.body) return false;
  state.booted = true;
  ensureDom();
  bindUi();
  state.seenBefore = hasSeen();
  if (shouldAutoPlay()) {
    if (play({ auto: true })) markSeen();
  }
  return true;
}

var API = {
  __installed: true,
  VERSION: VERSION,
  version: VERSION,
  name: NAME,
  STORAGE_KEY: STORAGE_KEY,
  SRC: SRC,
  SRC_URL: SRC_URL,
  POSTER: POSTER,
  FADE_MS: FADE_MS,
  LOAD_TIMEOUT_MS: LOAD_TIMEOUT_MS,
  boot: boot,
  play: play,
  replay: function(){ return play({ replay: true }); },
  skip: function(){ return finish('skip'); },
  finish: finish,
  close: finish,
  toggleSound: toggleSound,
  setMuted: setMuted,
  isMuted: function(){ return state.muted; },
  hasSeen: hasSeen,
  markSeen: markSeen,
  clearSeen: clearSeen,
  hasIntroParam: hasIntroParam,
  shouldAutoPlay: shouldAutoPlay,
  overlay: function(){ return q(OVERLAY_ID); },
  video: function(){ return q(VIDEO_ID); },
  _tick: onTimeUpdate,
  _finish: finish,
  stats: function(){
    return {
      version: VERSION, booted: state.booted, active: state.active, ending: state.ending, ended: state.ended,
      ready: state.ready, reason: state.reason, muted: state.muted, progress: state.progress,
      autoplay: state.autoplay, seenBefore: state.seenBefore, seen: hasSeen(),
      plays: state.plays, skips: state.skips, errors: state.errors, timeouts: state.timeouts, replays: state.replays, played: state.played
    };
  }
};
API.state = API.stats;

try { C.V178Intro = API; } catch (e) {}
try { root.V178Intro = API; } catch (e) {}

try {
  if (doc && doc.readyState === 'loading' && typeof doc.addEventListener === 'function') {
    doc.addEventListener('DOMContentLoaded', function(){ try { boot(); } catch (e) {} });
  } else {
    boot();
  }
} catch (e) {}

})();
