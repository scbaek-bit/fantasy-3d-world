/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v170 병렬 2 — 단일 활성 루프 게이트 ACTIVE_MODE (#70532)
   ────────────────────────────────────────────────────────────────────────────────────────────
   "한 화면에서 실제로 돌아야 하는 루프는 딱 하나" — field · dungeon · match3 · tileking · rush · survival · aqua
   사이를 오갈 때마다 현재 활성 모드 1개만 남기고 나머지 루프·캔버스·배경 rAF 를 등록(pause/resume)으로 멈춘다.
   · 2D 미니게임(스위트 팡팡! match3 · 타일 트리오! tileking)이 활성일 때 is3DPaused() === true
     → 3D 월드 업데이트/렌더(petland-world.js · petland.js frame)가 통째로 건너뛰어 100% 자원을 2D 게임에 넘긴다.
   · 의존성 0 · DOM 없이도 동작(단위 테스트) · 어떤 콜백이 던져도 예외 0 (카운터만 증가)

   공개 API — window.CPL.ActiveMode (별칭 CPL.W.ActiveMode · CPL.D.ActiveMode)
     set(mode)          현재 활성 모드 지정 (멱등 · 모르는 문자열도 안전 통과) → 최종 모드 반환
     current()          현재 모드 (미설정 null)
     is(mode)           현재 모드 === mode (인자 없으면 모드가 설정돼 있는지)
     is2D() / is3DPaused()  2D 미니게임 활성 → 3D 렌더/업데이트 스킵해야 하면 true
     isMainWorldPaused()  v172 병렬 5 (#71271): 본게임 3D 월드(필드·타이틀) 정지 — 2D 미니게임(match3·tileking) + 자체 WebGLRenderer 아쿠아(aqua)
     is3D()            3D 를 쓰는 모드(field · dungeon · rush · survival · aqua)인지
     register(id, opt) 루프 등록 — opt: { when(mode)→bool | [modes] | 생략 시 id===mode, pause(), resume() }
     unregister(id)    등록 해제
     wants(id)         지금 이 루프가 돌아야 하나 (boolean)
     modes() / state() 검증용 스냅샷 (DOM/네트워크/저장 호출 0)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (C) {
'use strict';

var VERSION = 170;
var MODES = ['field', 'dungeon', 'match3', 'tileking', 'rush', 'survival', 'aqua'];
var TWO_D = ['match3', 'tileking'];
var THREE_D = ['field', 'dungeon', 'rush', 'survival', 'aqua'];
var HISTORY_MAX = 12;

var S = { mode: null, prev: null, sets: 0, changes: 0, pauses: 0, resumes: 0, errors: 0, events: 0 };
var hist = [];
var loops = [];   /* { id, when, pause, resume, runs } */

function norm(mode) {
  if (mode == null) return null;
  var s = String(mode).trim().toLowerCase();
  return s || null;
}
function inList(list, v) { return list.indexOf(v) >= 0; }
function safe(fn, arg) { try { return fn ? fn(arg) : undefined; } catch (e) { S.errors++; return undefined; } }

function modeOfLoop(rec, mode) {
  try {
    if (typeof rec.when === 'function') return !!rec.when(mode);
    if (Object.prototype.toString.call(rec.when) === '[object Array]') return inList(rec.when, mode);
  } catch (e) { S.errors++; return false; }
  return rec.id === mode;   /* 기본값 — 루프 id 와 모드 이름이 같으면 그 모드에서만 돈다 */
}

function findLoop(id) { for (var i = 0; i < loops.length; i++) if (loops[i].id === id) return loops[i]; return null; }

function applyLoops() {
  for (var i = 0; i < loops.length; i++) {
    var rec = loops[i];
    var want = modeOfLoop(rec, S.mode);
    rec.want = want;
    if (want && !rec.runs) { rec.runs = true; S.resumes++; safe(rec.resume, S.mode); }
    else if (!want && rec.runs) { rec.runs = false; S.pauses++; safe(rec.pause, S.mode); }
  }
}

function emit(mode, prev) {
  try {
    S.events++;
    if (typeof document !== 'undefined' && document && typeof CustomEvent === 'function' && document.dispatchEvent) {
      document.dispatchEvent(new CustomEvent('cpl-active-mode', { detail: { mode: mode, prev: prev, is3DPaused: is3DPaused() } }));
    }
  } catch (e) { S.errors++; }
}

function set(mode) {
  var m = norm(mode);
  if (!m) return S.mode;
  S.sets++;
  if (m === S.mode) { applyLoops(); return S.mode; }
  S.prev = S.mode; S.mode = m; S.changes++;
  hist.push(m); if (hist.length > HISTORY_MAX) hist.shift();
  applyLoops();
  emit(m, S.prev);
  return S.mode;
}

function is(mode) {
  if (arguments.length === 0 || mode == null) return !!S.mode;
  return S.mode === norm(mode);
}

function is3DPaused() { return inList(TWO_D, S.mode); }   /* 2D 미니게임 활성 → 3D 스킵 */
/* v172 병렬 5 (#71271): 본게임 3D 월드(필드·타이틀) 정지 — 2D 미니게임 + 자체 WebGLRenderer 를 쓰는 아쿠아까지.
   아쿠아(aqua)는 자기 렌더러로 따로 그리므로 본게임 W.renderer.render()·W.updateField()·마을/들판 보조 rAF 가 전부 멈춰야 한다 */
function isMainWorldPaused() { return is3DPaused() || S.mode === 'aqua'; }
function is3D() { return inList(THREE_D, S.mode); }
function isGame() { return inList(MODES, S.mode); }

function register(id, opt) {
  var key = norm(id); if (!key) return false;
  opt = opt || {};
  var rec = findLoop(key);
  if (rec) unregister(key);
  rec = { id: key, when: opt.when != null ? opt.when : null, pause: typeof opt.pause === 'function' ? opt.pause : null, resume: typeof opt.resume === 'function' ? opt.resume : null, runs: true, want: true };
  loops.push(rec);
  rec.want = modeOfLoop(rec, S.mode);
  if (!rec.want) { rec.runs = false; S.pauses++; safe(rec.pause, S.mode); }   /* 이미 꺼져 있어야 하는 루프는 즉시 일시정지 */
  return key;
}

function unregister(id) {
  var key = norm(id); if (!key) return false;
  for (var i = 0; i < loops.length; i++) if (loops[i].id === key) { loops.splice(i, 1); return true; }
  return false;
}

function wants(id) { var rec = findLoop(norm(id)); return !!(rec && rec.want); }
function loopRuns(id) { var rec = findLoop(norm(id)); return !!(rec && rec.runs); }

function state() {
  var ls = [];
  for (var i = 0; i < loops.length; i++) ls.push({ id: loops[i].id, runs: !!loops[i].runs, want: !!loops[i].want });
  return {
    version: VERSION, mode: S.mode, prev: S.prev, sets: S.sets, changes: S.changes,
    pauses: S.pauses, resumes: S.resumes, errors: S.errors, events: S.events,
    is2D: is3DPaused(), is3DPaused: is3DPaused(), isMainWorldPaused: isMainWorldPaused(), is3D: is3D(), isGame: isGame(),
    history: hist.slice(), loops: ls
  };
}

function reset() {
  S = { mode: null, prev: null, sets: 0, changes: 0, pauses: 0, resumes: 0, errors: 0, events: 0 };
  hist = []; loops = [];
  return true;
}

var AM = {
  VERSION: VERSION, version: VERSION, name: 'ActiveMode',
  MODES: MODES.slice(), TWO_D: TWO_D.slice(), THREE_D: THREE_D.slice(),
  set: set, current: function () { return S.mode; }, is: is, is2D: is3DPaused, is3DPaused: is3DPaused, isMainWorldPaused: isMainWorldPaused, is3D: is3D, isGame: isGame,
  register: register, unregister: unregister, wants: wants, runs: loopRuns, modes: function () { return MODES.slice(); },
  state: state, reset: reset
};

try {
  C.ActiveMode = AM;
  if (C.W && typeof C.W === 'object') C.W.ActiveMode = AM;
  if (C.D && typeof C.D === 'object') C.D.ActiveMode = AM;
} catch (e) {}

})(window.CPL);
