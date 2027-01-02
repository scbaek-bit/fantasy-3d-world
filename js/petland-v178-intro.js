/* 🎬 팡팡 펫 월드 v179 병렬 1 — 인트로 영상 = 메인 타이틀 화면
   (상단 엠블럼 상시 · 3D 오프닝 생략 · 영상 화면에서 바로 시작하기/이어하기)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 왜 번들을 직접 고치지 않는가
     js/bundle-*.js 11개는 tests/v175-js-bundle.test.js 가 sha256·바이트를 원본 그대로 고정한다(무접촉 계약).
     그래서 이 파일은 index.html 마지막 1줄로만 얹는 '독립 모듈'이다 — 기존 번들·타이틀 코드 무수정.
   ■ 기본 모드 = 통합 영상 타이틀 (매 진입 · 첫 방문/재방문 모두)
     DOMContentLoaded -> z-index 300 오버레이로 15초 MP4 를 loop + muted + playsinline + poster 로 자동재생.
     · 상단 중앙: 공식 엠블럼(assets/ui/title-emblem-v145.webp · 실패 시 .png) 상시 + 둥실 애니메이션
     · 우상단: '소리 켜기/끄기' + '건너뛰기' (텍스트만 · 화살표/삼각형 기호 0)
     · 하단 중앙: 대형 '시작하기' / '이어하기'(저장 기록 있을 때) — #btnStart 원래 클릭 로직을 그대로 호출
     · 3D 오프닝(#openingScr) 생략: sessionStorage 'pp-opening-seen-v143' = '1' 선기록 + 열리면 즉시 abort
     · 시작 탭 -> 300ms 페이드아웃 -> 비디오 pause() + src 제거(load) 로 메모리 반납 -> #btnStart.click() -> 본게임
     · '건너뛰기' 탭 = 시작하기/이어하기 와 동일 액션(로딩 중이면 준비되는 즉시 시작)
     · error / 3초 로드 타임아웃 -> 포스터 일러스트(assets/media/intro-poster.jpg) 배경 유지 + 버튼 정상 동작
   ■ 폴백 모드 (?nointro=1) — v178 기존 동작 그대로
     1회 자동재생(첫 방문은 1회만 · ?intro=1 은 항상) -> ended / '건너뛰기' 탭 -> 300ms 페이드아웃 ->
     display:none · pause() · src 제거 -> underneath 의 로딩/타이틀·3D 오프닝으로 복귀. '인트로' 다시보기 칩 유지.
   ■ 모바일 자동재생 정책
     <video playsinline webkit-playsinline muted preload="auto" poster="...">
     첫 진입은 항상 muted 재생, 우상단 '소리 켜기' 칩 1탭 -> 즉시 언뮤트(video.muted=false). 언뮤트 재생이 거부되면
     자동으로 음소거로 복귀·재시도.
   ■ 스타일은 style-v178-intro.css (필터 0 · 텍스트 외곽선 0). 검증: tests/v178-intro.test.js (순수 Node + jsdom) */
(function(){
'use strict';
var root = (typeof window !== 'undefined') ? window : null;
if (!root) return;
var doc = root.document || null;
var C = root.CPL = root.CPL || {};
if (C.V178Intro && C.V178Intro.__installed) return;

var VERSION = 179;
var NAME = 'introTitle';
var STORAGE_KEY = 'ppw_intro_seen_v178';
var OPENING_KEY = 'pp-opening-seen-v143';
var SRC = 'assets/media/intro-15s.mp4';
var SRC_URL = SRC + '?v=184';
var POSTER = 'assets/media/intro-poster.jpg';
var EMBLEM = 'assets/ui/title-emblem-v145.webp';
var EMBLEM_FALLBACK = 'assets/ui/title-emblem-v145.png';
var FADE_MS = 300;            /* 시작/종료 페이드아웃 */
var LOAD_TIMEOUT_MS = 3000;   /* 3초 이상 첫 프레임 미도착 -> 폴백 */
var POLL_MS = 120;            /* 타이틀 준비(#btnStart 활성) 폴링 간격 */

var OVERLAY_ID = 'v178Intro';
var VIDEO_ID = 'v178IntroVideo';
var SOUND_ID = 'v178IntroSound';
var SKIP_ID = 'v178IntroSkip';
var BAR_ID = 'v178IntroBar';
var FILL_ID = 'v178IntroFill';
var REPLAY_ID = 'v178IntroReplay';
var START_ID = 'v178StartBtn';
var START_LABEL_ID = 'v178StartLabel';
var NEW_ID = 'v178NewBtn';
var NEW_LABEL_ID = 'v178NewLabel';
var EMBLEM_ID = 'v178IntroEmblem';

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
  integrated: false,
  legacy: false,
  started: false,
  pendingStart: null,
  startReady: false,
  label: '시작하기',
  posterFallback: false,
  emblemFallback: false,
  plays: 0,
  skips: 0,
  errors: 0,
  timeouts: 0,
  replays: 0,
  loops: 0,
  starts: 0,
  clicks: 0,
  played: 0,
  timer: null,
  fadeTimer: null,
  pollTimer: null,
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

function queryValue(search, name){
  var s = String(search != null ? search : ((root.location && root.location.search) || ''));
  if (!s) return null;
  if (s.charAt(0) === '?') s = s.slice(1);
  var parts = s.split('&');
  for (var i = 0; i < parts.length; i++) {
    var kv = parts[i].split('=');
    if (kv[0] === name) return kv[1] !== undefined ? kv[1] : '';
  }
  return null;
}

/* ?intro=1 이면 저장값과 무관하게 무조건 재생 */
function hasIntroParam(search){ return queryValue(search, 'intro') === '1'; }

/* ?nointro=1 이면 v178 기존 동작(1회 인트로 -> 3D 타이틀/오프닝) 폴백 */
function hasNoIntroParam(search){ return queryValue(search, 'nointro') === '1'; }

/* 기본(통합 영상 타이틀): 매 진입 항상 재생. ?nointro=1 폴백: v178 규칙(첫 진입 또는 ?intro=1) */
function shouldAutoPlay(search){
  if (hasNoIntroParam(search)) {
    if (hasIntroParam(search)) return true;
    return !hasSeen();
  }
  return true;
}

/* ================================================================ DOM 구성 (오버레이 + 타이틀 다시보기 칩) */
function buildOverlay(){
  var ov = doc.createElement('div');
  ov.id = OVERLAY_ID;
  ov.className = 'v178-intro' + (state.legacy ? ' is-legacy' : '');
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', '팡팡 펫 월드 — PANGPANG PET WORLD');
  ov.setAttribute('aria-hidden', 'true');
  ov.setAttribute('data-muted', 'true');
  ov.setAttribute('data-mode', state.legacy ? 'legacy' : 'title');
  ov.hidden = true;
  ov.style.display = 'none';
  ov.innerHTML =
    '<video id="' + VIDEO_ID + '" class="v178-intro-video" playsinline webkit-playsinline muted preload="auto" poster="' + POSTER + '" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>' +
    '<div class="v178-intro-poster" aria-hidden="true"></div>' +
    '<div class="v178-intro-vignette" aria-hidden="true"></div>' +
    '<img id="' + EMBLEM_ID + '" class="v178-intro-emblem" src="' + EMBLEM + '" data-fallback="' + EMBLEM_FALLBACK + '" alt="PANGPANG PET WORLD — 팡팡 펫 월드" draggable="false" decoding="async">' +
    '<div class="v178-intro-ctrls">' +
      '<button type="button" id="' + SOUND_ID + '" class="v178-intro-chip v178-intro-sound" aria-pressed="false" aria-label="소리 켜기">소리 켜기</button>' +
      '<button type="button" id="' + SKIP_ID + '" class="v178-intro-chip v178-intro-skip" aria-label="건너뛰기">건너뛰기</button>' +
    '</div>' +
    '<div class="v178-intro-actions">' +
      '<button type="button" id="' + START_ID + '" class="v178-intro-start" data-ready="false" aria-label="게임 시작하기"><span id="' + START_LABEL_ID + '" class="v178-intro-start-label">시작하기</span></button>' +
      '<button type="button" id="' + NEW_ID + '" class="v178-intro-new" aria-label="처음부터 새로 시작" hidden><span id="' + NEW_LABEL_ID + '" class="v178-intro-new-label">처음부터</span></button>' +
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

/* 엠블럼 webp 로드 실패 -> png 폴백 1회 */
function bindEmblem(){
  var img = q(EMBLEM_ID);
  if (!img || img.__v178EmblemBound) return;
  img.__v178EmblemBound = true;
  if (typeof img.addEventListener === 'function') {
    img.addEventListener('error', function(){
      if (state.emblemFallback) return;
      state.emblemFallback = true;
      var fb = img.getAttribute('data-fallback') || EMBLEM_FALLBACK;
      try { img.setAttribute('src', fb); } catch (e) {}
    });
  }
}

/* ================================================================ 3D 오프닝(#openingScr) 생략 */
function suppressOpening(){
  try { if (root.sessionStorage) root.sessionStorage.setItem(OPENING_KEY, '1'); } catch (e) {}
  var ov = q('openingScr');
  if (ov && !ov.hidden) {
    try {
      var op = C.V143 && C.V143.opening;
      if (op && typeof op.abort === 'function') op.abort();
      else { ov.hidden = true; try { ov.classList.remove('pp-out'); } catch (e2) {} }
    } catch (e3) { try { ov.hidden = true; } catch (e4) {} }
  }
  return true;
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

/* ================================================================ 타이틀 시작 버튼 · 준비 폴링 */
function isGameReady(){
  if (state.legacy) return false;
  var btn = q('btnStart');
  if (!btn) return false;
  if (btn.disabled === true) return false;
  try { if (btn.hasAttribute && btn.hasAttribute('disabled')) return false; } catch (e) {}
  var F = C.Front || null;
  if (F && F.state && F.state !== 'title') return false;
  return true;
}

/* v181: 3슬롯 저장소가 있으면 저장 캐릭터 수로 라벨 결정(0명 = 시작하기 / 1명 이상 = 이어하기) */
function savedCharCount(){
  try {
    var S = C.V181Slots;
    if (S && typeof S.count === 'function') {
      var n = Number(S.count());
      if (isFinite(n) && n >= 0) return n;
    }
  } catch (e) {}
  return -1;
}

function computeStartLabel(){
  var saved = savedCharCount();
  if (saved >= 0) return saved > 0 ? '이어하기' : '시작하기';
  var src = q('titleStartLabel');
  var t = src ? String(src.textContent || '') : '';
  if (t.indexOf('이어하기') >= 0) return '이어하기';
  if (t.indexOf('시작하기') >= 0) return '시작하기';
  try { if (C.game && C.game.creatorDone) return '이어하기'; } catch (e) {}
  return '시작하기';
}

function syncTitleUi(){
  var label = computeStartLabel();
  state.label = label;
  var lab = q(START_LABEL_ID);
  if (lab) { if (lab.textContent !== label) lab.textContent = label; }
  var btn = q(START_ID);
  var ready = isGameReady();
  state.startReady = ready;
  if (btn) {
    btn.setAttribute('data-ready', ready ? 'true' : 'false');
    var al = label === '이어하기' ? '게임 이어하기' : '게임 시작하기';
    if (btn.getAttribute('aria-label') !== al) btn.setAttribute('aria-label', al);
  }
  /* v181: 저장 캐릭터가 1명 이상일 때만 '처음부터' 세컨더리 버튼 표시 */
  var nb = q(NEW_ID);
  if (nb) {
    var showNew = savedCharCount() > 0;
    if (nb.hidden !== !showNew) nb.hidden = !showNew;
    try { if (showNew) nb.removeAttribute('hidden'); else nb.setAttribute('hidden', ''); } catch (e) {}
    var na = showNew ? 'false' : 'true';
    if (nb.getAttribute('aria-hidden') !== na) nb.setAttribute('aria-hidden', na);
  }
  suppressOpening();
  return label;
}

function stopPoll(){
  if (state.pollTimer) { timerClear(state.pollTimer); state.pollTimer = null; }
}

function startPoll(){
  if (!state.integrated || state.pollTimer) return;
  var step = function(){
    state.pollTimer = null;
    if (!state.active || state.started || state.ending) return;
    syncTitleUi();
    if (state.pendingStart && isGameReady()) { beginStart(); return; }
    state.pollTimer = timerSet(step, POLL_MS);
  };
  state.pollTimer = timerSet(step, POLL_MS);
}

/* 시작하기/이어하기 · 건너뛰기 공통 — 준비 전이면 대기 후 준비되는 즉시 시작 */
function requestStart(source){
  if (!state.integrated || state.legacy) return false;
  if (!state.active || state.started || state.ending) return false;
  state.pendingStart = String(source || 'start');
  syncTitleUi();
  if (isGameReady()) return beginStart();
  startPoll();
  return true;
}

/* 원래 타이틀 '시작하기/이어하기' 클릭 로직(#btnStart)을 그대로 호출 */
function launchOriginalStart(){
  var btn = q('btnStart');
  if (!btn) return false;
  if (btn.disabled === true) return false;
  state.clicks++;
  try {
    if (typeof btn.click === 'function') { btn.click(); return true; }
    if (typeof root.MouseEvent === 'function' && typeof btn.dispatchEvent === 'function') {
      btn.dispatchEvent(new root.MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    }
  } catch (e) {}
  return false;
}

/* 300ms 페이드아웃 -> 비디오 pause() + src 제거(load) -> #btnStart.click() -> 본게임 */
function beginStart(){
  if (!state.integrated || state.started || state.ending) return false;
  if (!state.active) return false;
  if (!isGameReady()) return false;
  state.started = true;
  state.ending = true;
  state.starts++;
  state.reason = state.pendingStart === 'skip' ? 'skip' : 'start';
  if (state.reason === 'skip') state.skips++;
  state.pendingStart = null;
  clearLoadTimer();
  stopRaf();
  stopPoll();
  var ov = q(OVERLAY_ID);
  if (ov) { try { ov.classList.add('is-out'); } catch (e) {} }
  if (state.fadeTimer) timerClear(state.fadeTimer);
  state.fadeTimer = timerSet(function(){
    state.fadeTimer = null;
    cleanup();
    launchOriginalStart();
  }, FADE_MS);
  return true;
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
    if (state.integrated) { enterPosterFallback('timeout'); return; }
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

/* 통합 모드: error/타임아웃이어도 오버레이를 닫지 않고 포스터 일러스트 배경 + 버튼 유지(빈/검은 화면 0) */
function enterPosterFallback(reason){
  if (!state.active || state.ending) return false;
  state.posterFallback = true;
  state.reason = reason || 'error';
  clearLoadTimer();
  stopRaf();
  var v = q(VIDEO_ID);
  if (v) { try { v.pause(); } catch (e) {} }
  var ov = q(OVERLAY_ID);
  if (ov) { try { ov.classList.add('is-poster'); } catch (e) {} }
  return true;
}

function onVideoError(){
  if (!state.active || state.ending) return;
  state.errors++;
  if (state.integrated) { enterPosterFallback('error'); return; }
  finish('error');
}

function onPlayRejected(){
  if (!state.active || state.ending) return;
  var v = q(VIDEO_ID);
  if (v && !state.muted) {
    /* 언뮤트 재생 거부 -> 음소거로 자동 복귀 후 재시도 */
    setMuted(true);
    safePlay(v);
    return;
  }
  state.errors++;
  if (state.integrated) { enterPosterFallback('error'); return; }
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

function onEnded(){
  if (!state.active || state.ending) return;
  if (state.integrated) {
    /* loop 로 계속 유지 — ended 가 와도 닫지 않고 처음부터 다시 재생 */
    state.loops++;
    var v = q(VIDEO_ID);
    if (v) {
      try { v.currentTime = 0; } catch (e) {}
      safePlay(v);
    }
    return;
  }
  finish('ended');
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
    v.addEventListener('ended', onEnded);
    v.addEventListener('error', onVideoError);
  }
}

function play(opts){
  opts = opts || {};
  if (!doc || !doc.body) return false;
  if (!state.booted) {
    state.legacy = hasNoIntroParam();
    state.integrated = !state.legacy;
  }
  var ov = ensureDom();
  if (!ov) return false;
  var v = q(VIDEO_ID);
  if (!v) return false;

  if (state.fadeTimer) { timerClear(state.fadeTimer); state.fadeTimer = null; }
  clearLoadTimer();
  stopRaf();
  stopPoll();

  state.active = true;
  state.ending = false;
  state.ended = false;
  state.ready = false;
  state.started = false;
  state.pendingStart = null;
  state.posterFallback = false;
  state.reason = null;
  state.progress = 0;
  state.plays++;
  if (opts.replay) state.replays++;
  if (opts.auto) state.autoplay = true;

  try { ov.classList.toggle('is-legacy', !!state.legacy); } catch (e) {}
  try { ov.classList.remove('is-poster'); } catch (e) {}
  ov.setAttribute('data-mode', state.legacy ? 'legacy' : 'title');
  ov.hidden = false;
  try { ov.removeAttribute('hidden'); } catch (e) {}
  try { ov.style.display = ''; } catch (e) {}
  try { ov.classList.remove('is-out'); } catch (e) {}
  ov.setAttribute('aria-hidden', 'false');
  setProgress(0);

  /* 첫 진입은 항상 음소거(모바일 자동재생 정책) — '소리 켜기' 1탭으로 즉시 언뮤트 */
  state.muted = true;
  setMuted(true);

  /* 통합 모드: loop 로 계속 유지 / 폴백 모드: 1회 재생 */
  try {
    if (state.integrated) { v.setAttribute('loop', ''); v.loop = true; }
    else { v.removeAttribute('loop'); v.loop = false; }
  } catch (e) {}

  try { v.setAttribute('poster', POSTER); } catch (e) {}
  try { v.setAttribute('preload', 'auto'); } catch (e) {}
  try { v.setAttribute('src', SRC_URL); } catch (e) {}
  try { v.load(); } catch (e) {}
  try { v.currentTime = 0; } catch (e) {}

  bindVideo();
  bindUi();
  startRaf();
  armTimeout();
  safePlay(v);
  if (state.integrated) {
    syncTitleUi();
    startPoll();
  }
  return true;
}

/* 폴백(?nointro=1) 전용: ended · 건너뛰기 · error · timeout -> 300ms 페이드아웃 뒤 정리 */
function finish(reason){
  if (!state.active || state.ending) return false;
  if (state.integrated) {
    if (reason === 'skip') return requestStart('skip');
    return false;
  }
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
  stopPoll();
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
  bindButton(q(SKIP_ID), function(){
    if (state.integrated) { requestStart('skip'); return; }
    finish('skip');
  });
  bindButton(q(START_ID), function(){
    /* v181: 3슬롯 저장소가 있으면 캐릭터 선택 모달 / 새 캐릭터 생성으로 위임 */
    var S = C.V181Slots;
    if (S && S.__installed && typeof S.onTitleMain === 'function') {
      var saved = savedCharCount();
      if (saved > 0 || state.integrated) { S.onTitleMain(); return; }
    }
    requestStart('start');
  });
  bindButton(q(NEW_ID), function(){
    var S = C.V181Slots;
    if (S && S.__installed && typeof S.onTitleNew === 'function') { S.onTitleNew(); return; }
    requestStart('new');
  });
  bindButton(q(REPLAY_ID), function(){ play({ replay: true }); });
  bindEmblem();
  bindVideo();
}

/* ================================================================ 부팅 */
function boot(){
  if (state.booted) return false;
  if (!doc || !doc.body) return false;
  state.legacy = hasNoIntroParam();
  state.integrated = !state.legacy;
  state.booted = true;
  ensureDom();
  bindUi();
  state.seenBefore = hasSeen();
  if (state.integrated) {
    /* 기본 = 통합 영상 타이틀: 매 진입 재생 + 3D 오프닝 생략 */
    suppressOpening();
    if (play({ auto: true })) { markSeen(); syncTitleUi(); startPoll(); }
  } else {
    /* ?nointro=1 폴백: v178 기존 동작 */
    if (shouldAutoPlay()) {
      if (play({ auto: true })) markSeen();
    }
  }
  return true;
}

var API = {
  __installed: true,
  VERSION: VERSION,
  version: VERSION,
  name: NAME,
  STORAGE_KEY: STORAGE_KEY,
  OPENING_KEY: OPENING_KEY,
  SRC: SRC,
  SRC_URL: SRC_URL,
  POSTER: POSTER,
  EMBLEM: EMBLEM,
  EMBLEM_FALLBACK: EMBLEM_FALLBACK,
  FADE_MS: FADE_MS,
  LOAD_TIMEOUT_MS: LOAD_TIMEOUT_MS,
  POLL_MS: POLL_MS,
  START_ID: START_ID,
  NEW_ID: NEW_ID,
  EMBLEM_ID: EMBLEM_ID,
  boot: boot,
  play: play,
  replay: function(){ return play({ replay: true }); },
  skip: function(){ return state.integrated ? requestStart('skip') : finish('skip'); },
  start: requestStart,
  requestStart: requestStart,
  startNow: beginStart,
  syncTitleUi: syncTitleUi,
  isGameReady: isGameReady,
  startLabel: function(){ return state.label || computeStartLabel(); },
  suppressOpening: suppressOpening,
  finish: finish,
  close: finish,
  toggleSound: toggleSound,
  setMuted: setMuted,
  isMuted: function(){ return state.muted; },
  hasSeen: hasSeen,
  markSeen: markSeen,
  clearSeen: clearSeen,
  hasIntroParam: hasIntroParam,
  hasNoIntroParam: hasNoIntroParam,
  shouldAutoPlay: shouldAutoPlay,
  mode: function(){ return state.legacy ? 'legacy' : 'title'; },
  overlay: function(){ return q(OVERLAY_ID); },
  video: function(){ return q(VIDEO_ID); },
  _tick: onTimeUpdate,
  _finish: finish,
  stats: function(){
    return {
      version: VERSION, booted: state.booted, active: state.active, ending: state.ending, ended: state.ended,
      ready: state.ready, reason: state.reason, muted: state.muted, progress: state.progress,
      autoplay: state.autoplay, seenBefore: state.seenBefore, seen: hasSeen(),
      integrated: state.integrated, legacy: state.legacy, started: state.started, pendingStart: state.pendingStart,
      startReady: state.startReady, label: state.label, posterFallback: state.posterFallback,
      emblemFallback: state.emblemFallback,
      plays: state.plays, skips: state.skips, errors: state.errors, timeouts: state.timeouts,
      replays: state.replays, loops: state.loops, starts: state.starts, clicks: state.clicks, played: state.played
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
