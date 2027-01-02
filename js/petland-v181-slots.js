/* 👥 팡팡 펫 월드 v181 병렬 1 — 멀티 캐릭터 3슬롯 저장 + 타이틀 [이어하기 · 처음부터 · 건너뛰기] 통합
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 왜 번들을 직접 고치지 않는가
     js/bundle-*.js 11개는 tests/v175-js-bundle.test.js 가 sha256·바이트를 원본 그대로 고정한다(무접촉 계약).
     그래서 이 파일은 index.html 마지막 1줄로만 얹는 '독립 모듈'이다 — 기존 번들·저장 스키마 무수정.
   ■ 저장 구조 (100% 하위호환 · 기존 저장 유실 0)
     · 기존 단일 세이브 키(D.SAVE_KEY = 'cube-pet-land-v24-save')는 그대로 살아 있다. 게임의 D.load/D.save/D.reset 도 그대로 동작한다.
     · 새 저장소 localStorage['ppw_char_slots_v181'] = { v:1, active:0|1|2|null, migrated:true, slots:[meta|null, meta|null, meta|null] }
       meta = { id, name, cls, clsKo, tint, level, zone, day, avatar(v173 커마 JSON), createdAt, updatedAt, snapshot(전체 세이브 직렬화 JSON) }
     · 첫 부팅 시 기존 SAVE_KEY 에 캐릭터(creatorDone:true)가 있으면 자동으로 슬롯 1(인덱스 0)에 보존한다 — 원본 키는 지우지 않는다.
     · D.save() 를 래핑해 저장이 성공할 때마다 '현재 활성 슬롯'에 스냅샷·메타를 안전 미러링한다(creatorDone:true 인 캐릭터만).
     · 슬롯 전환(loadSlot)은 다른 슬롯일 때만 SAVE_KEY 에 그 스냅샷을 넣고 페이지를 다시 불러온다(모든 시스템이 새 캐릭터로 깨끗이 부팅).
       지금 활성 슬롯 그대로면 새로고침 없이 바로 이어서 시작한다.
   ■ 타이틀 연동 (js/petland-v178-intro.js 최소 연동)
     · 저장 캐릭터 0명: 하단 [시작하기] 골드 버튼 : 슬롯 0 새 캐릭터 생성(#creatorScr)
     · 저장 캐릭터 1명 이상: 하단 [이어하기] 골드 버튼 : 3슬롯 선택 모달 · [처음부터] 세컨더리 버튼(빈 슬롯이면 바로 생성 / 꽉 찼으면 덮어쓸 슬롯 선택 모달)
     · 우상단 [건너뛰기] = 지금 활성 캐릭터로 즉시 시작(저장 캐릭터 없으면 새 캐릭터 생성으로)
   ■ 3슬롯 모달 (#v181SlotModal · 원신 다크 슬레이트 + 얇은 골드 림 · 필터/외곽선 0)
     · 세로: 컴팩트 1열 3단 / 가로: 3열 나란히 — 390x844 · 360x640 · 844x390 모두 잘림 0
     · 저장 슬롯: 닉네임 · 직업 칩 · Lv.N · 현재 구역 · N일차 · 최근 플레이 · [이 캐릭터로 시작] + [삭제](2단계 확인)
     · 빈 슬롯: 점선 골드 림 + [+ 새 캐릭터 만들기]
   ■ 스타일은 style-v181-slots.css (blur 0 · 텍스트 외곽선 0 · CSS 필터 0). 검증: tests/v181-slots.test.js (순수 Node + jsdom) */
(function(){
'use strict';
var root = (typeof window !== 'undefined') ? window : null;
if (!root) return;
var doc = root.document || null;
var C = root.CPL = root.CPL || {};
if (C.V181Slots && C.V181Slots.__installed) return;

var VERSION = 181;
var NAME = 'charSlots';
var STORAGE_KEY = 'ppw_char_slots_v181';
var AUTO_KEY = 'ppw_v181_autostart';
var FALLBACK_SAVE_KEY = 'cube-pet-land-v24-save';
var MAX_SLOTS = 3;
var MODAL_ID = 'v181SlotModal';
var CARDS_ID = 'v181Cards';
var TITLE_ID = 'v181Title';
var SUB_ID = 'v181Sub';
var CLOSE_ID = 'v181Close';
var POLL_MS = 120;
var READY_POLL_MAX = 900;

var state = {
  booted: false,
  migrated: false,
  migrateReason: null,
  migrationSlot: null,
  migrationName: null,
  pickerOpen: false,
  mode: 'pick',
  confirm: null,
  hooks: false,
  mirrors: 0,
  locks: 0,
  pickerOpens: 0,
  starts: 0,
  loads: 0,
  deletes: 0,
  creates: 0,
  reloads: 0,
  autostarts: 0,
  errors: 0
};

/* ================================================================ 유틸 */
function q(id){ try { return doc ? doc.getElementById(id) : null; } catch (e) { return null; } }
function timerSet(fn, ms){ return (root.setTimeout || setTimeout)(fn, ms); }
function storageGet(k){ try { return root.localStorage ? root.localStorage.getItem(k) : null; } catch (e) { return null; } }
function storageSet(k, v){ try { if (root.localStorage) { root.localStorage.setItem(k, v); return true; } } catch (e) {} return false; }
function storageRemove(k){ try { if (root.localStorage) root.localStorage.removeItem(k); } catch (e) {} }
function sessionGet(k){ try { return root.sessionStorage ? root.sessionStorage.getItem(k) : null; } catch (e) { return null; } }
function sessionSet(k, v){ try { if (root.sessionStorage) { root.sessionStorage.setItem(k, v); return true; } } catch (e) {} return false; }
function sessionRemove(k){ try { if (root.sessionStorage) root.sessionStorage.removeItem(k); } catch (e) {} }
function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function isSlotIdx(i){ return i === 0 || i === 1 || i === 2; }

function saveKey(){
  var D = C;
  return (D && typeof D.SAVE_KEY === 'string' && D.SAVE_KEY) ? D.SAVE_KEY : FALLBACK_SAVE_KEY;
}
function parseSave(raw){
  if (typeof raw !== 'string' || !raw) return null;
  try {
    var o = JSON.parse(raw);
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    return o;
  } catch (e) { return null; }
}
function isPlayableSave(obj){ return !!(obj && typeof obj === 'object' && !Array.isArray(obj) && obj.creatorDone === true); }

/* ================================================================ 저장소 (읽기·쓰기·정화) */
function serializeStore(st){
  var slots = [null, null, null];
  for (var i = 0; i < MAX_SLOTS; i++) slots[i] = st.slots && st.slots[i] ? st.slots[i] : null;
  return JSON.stringify({ v: 1, active: isSlotIdx(st.active) ? st.active : null, migrated: st.migrated !== false, slots: slots });
}
function sanitizeSlot(s){
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  if (typeof s.snapshot !== 'string' || !s.snapshot) return null;
  var snap = parseSave(s.snapshot);
  if (!isPlayableSave(snap)) return null;
  var updated = Number(s.updatedAt);
  if (!isFinite(updated) || updated <= 0) updated = Date.now();
  var created = Number(s.createdAt);
  if (!isFinite(created) || created <= 0) created = updated;
  return {
    id: (typeof s.id === 'string' && s.id) ? s.id.slice(0, 48) : ('v181-' + Math.floor((updated % 1e9)).toString(36)),
    name: String(s.name == null ? '' : s.name).slice(0, 20) || '큐비',
    cls: String(s.cls == null ? 'knight' : s.cls).slice(0, 24) || 'knight',
    clsKo: String(s.clsKo == null ? '' : s.clsKo).slice(0, 24) || String(s.cls || 'knight'),
    tint: Math.max(0, Math.floor(Number(s.tint) || 0)),
    level: Math.max(1, Math.floor(Number(s.level) || 1)),
    zone: String(s.zone == null ? '' : s.zone).slice(0, 24) || '광장',
    day: Math.max(1, Math.floor(Number(s.day) || 1)),
    avatar: (s.avatar && typeof s.avatar === 'object' && !Array.isArray(s.avatar)) ? s.avatar : null,
    createdAt: Math.floor(created),
    updatedAt: Math.floor(updated),
    snapshot: s.snapshot
  };
}
function readStore(){
  var raw = storageGet(STORAGE_KEY);
  if (!raw) return null;
  var o = null;
  try { o = JSON.parse(raw); } catch (e) { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  var src = Array.isArray(o.slots) ? o.slots : [];
  var slots = [null, null, null];
  for (var i = 0; i < MAX_SLOTS; i++) slots[i] = sanitizeSlot(src[i]);
  return { v: 1, active: isSlotIdx(o.active) ? o.active : null, slots: slots, migrated: o.migrated === true };
}
function blankStore(){ return { v: 1, active: null, slots: [null, null, null], migrated: false }; }
function writeStore(st){
  try { return storageSet(STORAGE_KEY, serializeStore(st)); } catch (e) { return false; }
}
function hasAnySlot(st){ return !!(st && st.slots && (st.slots[0] || st.slots[1] || st.slots[2])); }
function firstEmptySlot(st){
  if (!st || !st.slots) return 0;
  for (var i = 0; i < MAX_SLOTS; i++) if (!st.slots[i]) return i;
  return null;
}
function firstSavedSlot(st){
  if (!st || !st.slots) return null;
  for (var i = 0; i < MAX_SLOTS; i++) if (st.slots[i]) return i;
  return null;
}
function publicMeta(m, i){
  if (!m) return { index: i, empty: true, id: null, name: '', cls: '', clsKo: '', tint: 0, level: 0, zone: '', day: 0, avatar: null, createdAt: 0, updatedAt: 0 };
  return {
    index: i, empty: false, id: m.id, name: m.name, cls: m.cls, clsKo: m.clsKo, tint: m.tint,
    level: m.level, zone: m.zone, day: m.day, avatar: m.avatar ? m.avatar : null,
    createdAt: m.createdAt, updatedAt: m.updatedAt
  };
}

/* ================================================================ 메타 만들기 */
function runtimeMode(){
  try { return (C.app && C.app.mode) || null; } catch (e) { return null; }
}
function zoneLabel(){
  try {
    var A = C.UI && C.UI.arcade;
    if (A && typeof A.zoneInfo === 'function') {
      var zi = A.zoneInfo();
      if (zi && zi.zone) return String(zi.zone).slice(0, 24);
    }
  } catch (e) {}
  try {
    var Z = C.Zones;
    if (Z && typeof Z.currentZone === 'function') {
      var id = Z.currentZone();
      if (id) {
        var z = Z.ZONE_BY_ID && Z.ZONE_BY_ID[id];
        if (z && z.ko) return String(z.ko).slice(0, 24);
        if (Z.ZONES && Z.ZONES.length) {
          for (var i = 0; i < Z.ZONES.length; i++) if (Z.ZONES[i] && Z.ZONES[i].id === id && Z.ZONES[i].ko) return String(Z.ZONES[i].ko).slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '광장';
}
function zoneForSave(prev){
  var m = runtimeMode();
  if (m === 'title' || m === 'arena' || m === 'arcade' || m === 'boot' || m === null) return (prev && prev.zone) || zoneLabel();
  if (m === 'field' || m === 'cafe' || m === 'dungeon') return zoneLabel();
  return (prev && prev.zone) || zoneLabel();
}
function cleanName(saveObj){
  var raw = (saveObj && typeof saveObj.playerName === 'string') ? saveObj.playerName : '';
  try { if (typeof C.cleanPlayerName === 'function') return C.cleanPlayerName(raw, false); } catch (e) {}
  var t = String(raw).replace(/[<>&"'`\\]/g, '').trim();
  if (t.length > 10) t = t.slice(0, 10).trim();
  return t || '큐비';
}
function buildMeta(saveObj, raw, prev, opts){
  saveObj = (saveObj && typeof saveObj === 'object') ? saveObj : {};
  var hero = (saveObj.hero && typeof saveObj.hero === 'object') ? saveObj.hero : {};
  var cls = (typeof hero.cls === 'string' && hero.cls) ? hero.cls : 'knight';
  var HC = null;
  try { HC = C.HERO_CLASSES && C.HERO_CLASSES[cls]; } catch (e) {}
  var daily = (saveObj.daily && typeof saveObj.daily === 'object') ? saveObj.daily : {};
  var now = Date.now();
  var avatar = (saveObj.avatar && typeof saveObj.avatar === 'object' && !Array.isArray(saveObj.avatar)) ? saveObj.avatar : null;
  var keepZone = !!(opts && opts.keepZone);
  var snap = (typeof raw === 'string' && raw) ? raw : '';
  if (!snap) { try { snap = JSON.stringify(saveObj); } catch (e) { snap = ''; } }
  return {
    id: (prev && prev.id) || ('v181-' + now.toString(36) + '-' + Math.floor(Math.random() * 1679616).toString(36)),
    name: cleanName(saveObj),
    cls: cls,
    clsKo: (HC && HC.ko) ? String(HC.ko) : cls,
    tint: Math.max(0, Math.floor(Number(hero.tint) || 0)),
    level: Math.max(1, Math.floor(Number(hero.lvl) || 1)),
    zone: keepZone ? ((prev && prev.zone) || zoneLabel()) : zoneForSave(prev),
    day: Math.max(1, Math.floor(Number(daily.day) || 1)),
    avatar: avatar,
    createdAt: (prev && prev.createdAt) ? prev.createdAt : now,
    updatedAt: now,
    snapshot: snap
  };
}

/* ================================================================ 마이그레이션 · 동기화 */
function migrate(){
  var st = readStore();
  if (st && st.migrated) return { migrated: false, reason: 'done' };
  if (st && hasAnySlot(st)) {
    st.migrated = true;
    if (!isSlotIdx(st.active)) st.active = firstSavedSlot(st);
    writeStore(st);
    return { migrated: false, reason: 'existing' };
  }
  var raw = storageGet(saveKey());
  var obj = parseSave(raw);
  if (isPlayableSave(obj)) {
    st = st || blankStore();
    st.slots[0] = buildMeta(obj, raw, null, { keepZone: true });
    st.active = 0;
    st.migrated = true;
    writeStore(st);
    state.migrationSlot = 0;
    state.migrationName = st.slots[0].name;
    return { migrated: true, reason: 'legacy', slot: 0, name: st.slots[0].name };
  }
  st = st || blankStore();
  st.migrated = true;
  writeStore(st);
  return { migrated: false, reason: obj ? 'noplayer' : 'nosave' };
}
/* 부팅 직후: 활성 슬롯과 지금 살아 있는 세이브가 어긋났으면 세이브 쪽으로 맞춘다(유실 0) */
function syncActiveFromSave(){
  var st = readStore();
  if (!st || !isSlotIdx(st.active)) return false;
  var meta = st.slots[st.active];
  var raw = storageGet(saveKey());
  var obj = parseSave(raw);
  if (!isPlayableSave(obj)) return false;
  if (meta && meta.snapshot === raw) return false;
  st.slots[st.active] = buildMeta(obj, raw, meta, { keepZone: true });
  writeStore(st);
  return true;
}

/* ================================================================ 공개 API — 목록 · 활성 · 저장 · 로드 · 생성 · 삭제 */
function listSlots(){
  var st = readStore();
  var out = [];
  for (var i = 0; i < MAX_SLOTS; i++) out.push(publicMeta(st && st.slots ? st.slots[i] : null, i));
  return out;
}
function count(){
  var st = readStore();
  if (!st) return 0;
  var n = 0;
  for (var i = 0; i < MAX_SLOTS; i++) if (st.slots[i]) n++;
  return n;
}
function getActiveSlot(){
  var st = readStore();
  return (st && isSlotIdx(st.active)) ? st.active : null;
}

/* D.save() 훅 — 저장 성공 시 현재 활성 슬롯에 미러링(캐릭터가 있는 슬롯만 · 저장 실패/차단 시 무시) */
function mirrorFromSave(){
  var D = C;
  if (!D || D.saveBlockedReason) return false;
  if (!D.game || D.game.creatorDone !== true) return false;
  var st = readStore();
  var raw0 = storageGet(saveKey());
  /* 게임이 기존 세이브를 뒤늦게 불러와 저장한 경우 — 슬롯이 아직 비었으면 슬롯 0으로 자동 보존(지연 마이그레이션) */
  if (!st || !isSlotIdx(st.active)) {
    if (!st || !hasAnySlot(st)) {
      st = st || blankStore();
      var rawLazy = raw0 || (function(){ try { return JSON.stringify(D.game); } catch (e) { return ''; } })();
      if (!rawLazy) return false;
      st.slots[0] = buildMeta(D.game, rawLazy, null, { keepZone: true });
      st.active = 0;
      st.migrated = true;
      writeStore(st);
      state.migrationSlot = 0;
      state.migrationName = st.slots[0].name;
      state.migrated = true;
      state.migrateReason = 'lazy';
      state.mirrors++;
      return true;
    }
    return false;
  }
  var raw = raw0;
  if (!raw) { try { raw = JSON.stringify(D.game); } catch (e) { return false; } }
  var prev = st.slots[st.active];
  var now = Date.now();
  if (prev && prev.snapshot === raw && (now - prev.updatedAt) < 3000) return false;
  st.slots[st.active] = buildMeta(D.game, raw, prev, { keepZone: false });
  st.migrated = true;
  writeStore(st);
  state.mirrors++;
  return true;
}
function hookSave(){
  if (!C || typeof C.save !== 'function') return false;
  if (C.save.__v181slots) { state.hooks = true; return true; }
  var orig = C.save;
  var wrapped = function(){
    var r = orig.apply(this, arguments);
    if (r) { try { mirrorFromSave(); } catch (e) { state.errors++; } }
    return r;
  };
  wrapped.__v181slots = true;
  wrapped.__v181orig = orig;
  C.save = wrapped;
  state.hooks = true;
  return true;
}

function saveActiveSlot(){
  var D = C;
  if (!D || D.saveBlockedReason) return { ok: false, reason: 'blocked' };
  var st = readStore();
  if (!st || !isSlotIdx(st.active)) return { ok: false, reason: 'noactive' };
  if (!D.game || D.game.creatorDone !== true) return { ok: false, reason: 'nochar' };
  var raw = storageGet(saveKey());
  if (!raw) { try { raw = JSON.stringify(D.game); } catch (e) { return { ok: false, reason: 'json' }; } }
  var prev = st.slots[st.active];
  st.slots[st.active] = buildMeta(D.game, raw, prev, { keepZone: false });
  st.migrated = true;
  writeStore(st);
  return { ok: true, index: st.active, meta: publicMeta(st.slots[st.active], st.active) };
}

function doReload(){
  if (typeof API.reloader === 'function') { try { API.reloader(); state.reloads++; return true; } catch (e) { return false; } }
  try { root.location.reload(); state.reloads++; return true; } catch (e) { return false; }
}
function clickStartBtn(){
  var btn = q('btnStart');
  if (!btn || btn.disabled === true) return false;
  try { btn.click(); return true; } catch (e) { return false; }
}
function readyNow(){
  try {
    var I = C.V178Intro;
    return !!(I && typeof I.isGameReady === 'function' && I.isGameReady());
  } catch (e) { return false; }
}
function whenReady(fn, tries){
  tries = tries || 0;
  if (readyNow()) { try { fn(); } catch (e) { state.errors++; } return true; }
  if (tries >= READY_POLL_MAX) return false;
  timerSet(function(){ whenReady(fn, tries + 1); }, POLL_MS);
  return true;
}
function refreshIntro(){
  try { var I = C.V178Intro; if (I && typeof I.syncTitleUi === 'function') I.syncTitleUi(); } catch (e) {}
}

/* 다른 슬롯 로드: 세이브 키를 그 스냅샷으로 바꾸고 새로고침 : 부팅 뒤 자동으로 본게임 진입 */
function loadSlot(idx, opts){
  opts = opts || {};
  var st = readStore();
  if (!st || !isSlotIdx(idx) || !st.slots[idx]) return { ok: false, reason: 'empty' };
  var meta = st.slots[idx];
  var parsed = parseSave(meta.snapshot);
  if (!isPlayableSave(parsed)) return { ok: false, reason: 'corrupt' };
  /* 지금 활성 슬롯 그대로면 새로고침 없이 바로 이어가기 */
  if (st.active === idx && C.game && C.game.creatorDone === true && opts.force !== true) {
    closePicker();
    state.loads++;
    var started = false;
    try { var I = C.V178Intro; if (I && typeof I.requestStart === 'function') started = !!I.requestStart('continue'); } catch (e) {}
    if (!started) started = clickStartBtn();
    return { ok: true, index: idx, direct: true, started: !!started, reloaded: false };
  }
  /* 현재 활성 캐릭터를 먼저 슬롯에 저장 — 덮어쓰기 사고 0 */
  if (isSlotIdx(st.active) && st.active !== idx && C.game && C.game.creatorDone === true) {
    try { saveActiveSlot(); } catch (e) {}
  }
  st = readStore() || blankStore();
  if (!st.slots[idx]) return { ok: false, reason: 'empty' };
  storageSet(saveKey(), st.slots[idx].snapshot);
  st.active = idx;
  st.migrated = true;
  writeStore(st);
  sessionSet(AUTO_KEY, '1');
  closePicker();
  state.loads++;
  var reloaded = false;
  if (opts.reload !== false) {
    /* 새로고침 직전까지 날아오는 자동 저장이 방금 고른 슬롯의 SAVE_KEY 를 덮어쓰지 않게 잠굴다 */
    try { if (!C.saveBlockedReason) C.saveBlockedReason = 'v181: switching character'; } catch (e) {}
    reloaded = doReload();
  }
  return { ok: true, index: idx, direct: false, reloaded: reloaded };
}

/* 빈 슬롯 또는 덮어쓸 슬롯에 새 캐릭터 시작 준비 — 기존 활성 캐릭터는 먼저 저장 */
function createNewInSlot(idx){
  if (!isSlotIdx(idx)) return { ok: false, reason: 'badidx' };
  var st = readStore() || blankStore();
  if (isSlotIdx(st.active) && st.active !== idx && C.game && C.game.creatorDone === true) {
    try { saveActiveSlot(); } catch (e) {}
    st = readStore() || blankStore();
  }
  st.slots[idx] = null;
  st.active = idx;
  st.migrated = true;
  writeStore(st);
  var needReset = !!(C.game && C.game.creatorDone === true);
  if (needReset && typeof C.reset === 'function') {
    try { C.reset(); } catch (e) { state.errors++; }
  } else {
    storageRemove(saveKey());
  }
  state.creates++;
  return { ok: true, index: idx, reset: needReset };
}

/* 삭제 — 활성 슬롯을 지웠으면 남은 슬롯(또는 새 저장)으로 맞추고 새로고침 */
function deleteSlot(idx, opts){
  opts = opts || {};
  var st = readStore();
  if (!st || !isSlotIdx(idx) || !st.slots[idx]) return { ok: false, reason: 'empty' };
  var wasActive = st.active === idx;
  var deletedName = st.slots[idx].name;
  st.slots[idx] = null;
  st.migrated = true;
  state.deletes++;
  if (!wasActive) {
    writeStore(st);
    if (!isSlotIdx(st.active) || !st.slots[st.active]) st.active = firstSavedSlot(st);
    writeStore(st);
    refreshIntro();
    return { ok: true, index: idx, wasActive: false, needsReload: false, reloaded: false, active: st.active, name: deletedName };
  }
  var next = firstSavedSlot(st);
  if (next == null) {
    st.active = null;
    writeStore(st);
    storageRemove(saveKey());
  } else {
    st.active = next;
    writeStore(st);
    storageSet(saveKey(), st.slots[next].snapshot);
  }
  closePicker();
  refreshIntro();
  var reloaded = false;
  if (opts.reload !== false) {
    try { if (!C.saveBlockedReason) C.saveBlockedReason = 'v181: deleting character'; } catch (e) {}
    reloaded = doReload();
  }
  return { ok: true, index: idx, wasActive: true, needsReload: true, reloaded: reloaded, active: st.active, name: deletedName };
}

/* ================================================================ 타이틀 버튼 동작 */
function launchToStart(source){
  var started = false;
  try { var I = C.V178Intro; if (I && typeof I.requestStart === 'function') started = !!I.requestStart(source || 'start'); } catch (e) {}
  if (!started) started = clickStartBtn();
  return started;
}
function startNew(idx){
  closePicker();
  var st = readStore() || blankStore();
  var target = isSlotIdx(idx) ? idx : firstEmptySlot(st);
  if (!isSlotIdx(target)) return false;
  var go = function(){
    var r = createNewInSlot(target);
    if (!r.ok) { refreshIntro(); return; }
    state.starts++;
    launchToStart('new');
  };
  if (readyNow()) go(); else whenReady(go);
  return true;
}
function onTitleMain(){
  var n = count();
  if (n > 0) { openPicker('pick'); return 'picker'; }
  startNew(0);
  return 'new';
}
function onTitleNew(){
  var st = readStore() || blankStore();
  var idx = firstEmptySlot(st);
  if (!isSlotIdx(idx)) { openPicker('overwrite'); return 'overwrite'; }
  startNew(idx);
  return 'new';
}

/* ================================================================ 3슬롯 선택 모달 */
function formatAgo(ts, now){
  var t = Number(ts) || 0;
  if (!t) return '';
  var n = (now == null ? Date.now() : now) - t;
  if (n < 0) n = 0;
  var sec = Math.floor(n / 1000);
  if (sec < 60) return '방금 전';
  var min = Math.floor(sec / 60);
  if (min < 60) return min + '분 전';
  var hr = Math.floor(min / 60);
  if (hr < 24) return hr + '시간 전';
  var day = Math.floor(hr / 24);
  if (day < 7) return day + '일 전';
  try { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; } catch (e) { return day + '일 전'; }
}

function cardFilledHTML(s, i){
  var confirm = (state.confirm && state.confirm.slot === i) ? state.confirm.kind : null;
  var over = state.mode === 'overwrite';
  var h = '<article class="v181-card is-filled' + (confirm ? ' is-confirm' : '') + '" data-slot="' + i + '">';
  h += '<div class="v181-card-top"><span class="v181-slotno">슬롯 ' + (i + 1) + '</span>';
  h += '<button type="button" class="v181-del" data-v181-act="del" data-slot="' + i + '" aria-label="슬롯 ' + (i + 1) + ' ' + esc(s.name) + ' 삭제">삭제</button></div>';
  h += '<div class="v181-main">';
  h += '<b class="v181-name">' + esc(s.name) + '</b>';
  h += '<div class="v181-badges"><span class="v181-cls">' + esc(s.clsKo) + '</span><span class="v181-lv">Lv.' + s.level + '</span></div>';
  h += '<div class="v181-where"><span class="v181-zone">' + esc(s.zone) + '</span><span class="v181-day">' + s.day + '일차</span></div>';
  h += '<div class="v181-ago">최근 플레이 · ' + esc(formatAgo(s.updatedAt)) + '</div>';
  h += '</div>';
  if (confirm === 'del') {
    h += '<div class="v181-confirm"><span class="v181-confirm-tx">정말 삭제할까요?</span><div class="v181-confirm-btns"><button type="button" class="v181-cb is-danger" data-v181-act="del-yes" data-slot="' + i + '">삭제</button><button type="button" class="v181-cb" data-v181-act="cancel" data-slot="' + i + '">취소</button></div></div>';
  } else if (confirm === 'overwrite') {
    h += '<div class="v181-confirm"><span class="v181-confirm-tx">이 캐릭터를 지우고 새로 만들까요?</span><div class="v181-confirm-btns"><button type="button" class="v181-cb is-gold" data-v181-act="ow-yes" data-slot="' + i + '">새로 만들기</button><button type="button" class="v181-cb" data-v181-act="cancel" data-slot="' + i + '">취소</button></div></div>';
  } else {
    h += '<button type="button" class="v181-go' + (over ? ' is-over' : '') + '" data-v181-act="' + (over ? 'overwrite' : 'load') + '" data-slot="' + i + '">' + (over ? '이 슬롯에 새로 만들기' : '이 캐릭터로 시작') + '</button>';
  }
  h += '</article>';
  return h;
}
function cardEmptyHTML(i){
  var h = '<article class="v181-card is-empty" data-slot="' + i + '">';
  h += '<div class="v181-card-top"><span class="v181-slotno">슬롯 ' + (i + 1) + '</span><span class="v181-vac">빈 슬롯</span></div>';
  h += '<div class="v181-empty">새 모험가를 기다리고 있어요</div>';
  h += '<button type="button" class="v181-go is-new" data-v181-act="new" data-slot="' + i + '">+ 새 캐릭터 만들기</button>';
  h += '</article>';
  return h;
}
function renderCards(){
  var host = q(CARDS_ID);
  if (!host) return false;
  var slots = listSlots();
  var html = '';
  for (var i = 0; i < MAX_SLOTS; i++) html += slots[i].empty ? cardEmptyHTML(i) : cardFilledHTML(slots[i], i);
  host.innerHTML = html;
  var over = state.mode === 'overwrite';
  var tt = q(TITLE_ID), sb = q(SUB_ID);
  if (tt) tt.textContent = over ? '새 캐릭터 만들기' : '캐릭터 선택';
  if (sb) sb.textContent = over ? '3명이 가득 찼어요. 덮어쓸 슬롯을 골라 주세요' : '이어서 할 모험가를 골라 주세요';
  return true;
}
function ensureModal(){
  if (!doc || !doc.body) return null;
  var m = q(MODAL_ID);
  if (m) return m;
  m = doc.createElement('div');
  m.id = MODAL_ID;
  m.className = 'v181-modal';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-label', '캐릭터 선택');
  m.setAttribute('aria-hidden', 'true');
  m.hidden = true;
  m.innerHTML =
    '<div class="v181-sheet">' +
      '<div class="v181-head">' +
        '<div class="v181-headtx"><b class="v181-title" id="' + TITLE_ID + '">캐릭터 선택</b><span class="v181-sub" id="' + SUB_ID + '">이어서 할 모험가를 골라 주세요</span></div>' +
        '<button type="button" class="v181-close" id="' + CLOSE_ID + '" data-v181-act="close" aria-label="닫기">닫기</button>' +
      '</div>' +
      '<div class="v181-cards" id="' + CARDS_ID + '"></div>' +
    '</div>';
  doc.body.appendChild(m);
  return m;
}
function openPicker(mode){
  var m = ensureModal();
  if (!m) return false;
  state.mode = (mode === 'overwrite') ? 'overwrite' : 'pick';
  state.confirm = null;
  renderCards();
  m.hidden = false;
  try { m.removeAttribute('hidden'); } catch (e) {}
  try { m.classList.add('is-open'); } catch (e) {}
  m.setAttribute('aria-hidden', 'false');
  try { if (doc.body && doc.body.classList) doc.body.classList.add('v181-open'); } catch (e) {}
  state.pickerOpen = true;
  state.pickerOpens++;
  return true;
}
function closePicker(){
  state.pickerOpen = false;
  state.confirm = null;
  var m = q(MODAL_ID);
  if (m) {
    try { m.classList.remove('is-open'); } catch (e) {}
    m.hidden = true;
    try { m.setAttribute('hidden', ''); } catch (e) {}
    m.setAttribute('aria-hidden', 'true');
  }
  try { if (doc.body && doc.body.classList) doc.body.classList.remove('v181-open'); } catch (e) {}
  return true;
}
function isPickerOpen(){
  var m = q(MODAL_ID);
  return !!(state.pickerOpen && m && !m.hidden);
}

function slotFromEl(el){
  if (!el || typeof el.getAttribute !== 'function') return null;
  var raw = el.getAttribute('data-slot');
  var n = Number(raw);
  return isSlotIdx(n) ? n : null;
}
function onModalClick(ev){
  var m = q(MODAL_ID);
  if (!m || m.hidden) return;
  var t = ev && ev.target;
  if (t && t === m) { closePicker(); return; }
  var el = (t && typeof t.closest === 'function') ? t.closest('[data-v181-act]') : null;
  if (!el || !m.contains(el)) return;
  try { if (ev.preventDefault) ev.preventDefault(); } catch (e) {}
  var act = el.getAttribute('data-v181-act');
  var slot = slotFromEl(el);
  if (act === 'close' || act === 'cancel') { state.confirm = null; if (act === 'close') closePicker(); else renderCards(); return; }
  if (act === 'load') { if (slot != null) loadSlot(slot); return; }
  if (act === 'new') { if (slot != null) startNew(slot); return; }
  if (act === 'del') { if (slot != null) { state.confirm = { kind: 'del', slot: slot }; renderCards(); } return; }
  if (act === 'del-yes') {
    if (slot == null) return;
    state.confirm = null;
    var r = deleteSlot(slot);
    if (!r.ok) { renderCards(); return; }
    if (!r.needsReload) { renderCards(); refreshIntro(); }
    return;
  }
  if (act === 'overwrite') { if (slot != null) { state.confirm = { kind: 'overwrite', slot: slot }; renderCards(); } return; }
  if (act === 'ow-yes') { if (slot != null) { state.confirm = null; startNew(slot); } return; }
}
function onKeyDown(ev){
  if (!ev) return;
  var k = ev.key || ev.keyCode;
  if (k === 'Escape' || k === 'Esc' || k === 27) { if (isPickerOpen()) { try { ev.preventDefault && ev.preventDefault(); } catch (e) {} closePicker(); } }
}

/* ================================================================ 로드 직후 자동 본게임 진입 (슬롯 전환 새로고침 뒤) */
function consumeAutostart(){
  if (sessionGet(AUTO_KEY) !== '1') return false;
  sessionRemove(AUTO_KEY);
  state.autostarts++;
  var tries = 0;
  var step = function(){
    tries++;
    if (tries > 1500) return;
    if (isPickerOpen()) { timerSet(step, POLL_MS); return; }
    var I = null;
    try { I = C.V178Intro; } catch (e) {}
    var ready = false;
    try { ready = !!(I && typeof I.isGameReady === 'function' && I.isGameReady()); } catch (e) {}
    if (ready) {
      var started = false;
      try { if (I && typeof I.requestStart === 'function') started = !!I.requestStart('continue'); } catch (e) {}
      if (!started) clickStartBtn();
      return;
    }
    timerSet(step, POLL_MS);
  };
  timerSet(step, POLL_MS);
  return true;
}

/* ================================================================ 부팅 · 바인딩 */
var _bound = false;
function bind(){
  if (_bound) return false;
  if (!doc || typeof doc.addEventListener !== 'function') return false;
  _bound = true;
  doc.addEventListener('click', function(ev){ try { onModalClick(ev); } catch (e) { state.errors++; } });
  doc.addEventListener('keydown', function(ev){ try { onKeyDown(ev); } catch (e) {} });
  return true;
}
function boot(){
  if (state.booted) return false;
  if (!doc || !doc.body) return false;
  state.booted = true;
  try { hookSave(); } catch (e) { state.errors++; }
  try {
    var r = migrate();
    state.migrated = !!r.migrated;
    state.migrateReason = r.reason || null;
  } catch (e) { state.errors++; state.migrateReason = 'error'; }
  try { syncActiveFromSave(); } catch (e) { state.errors++; }
  bind();
  refreshIntro();
  consumeAutostart();
  return true;
}

var API = {
  __installed: true,
  VERSION: VERSION,
  version: VERSION,
  name: NAME,
  STORAGE_KEY: STORAGE_KEY,
  AUTO_KEY: AUTO_KEY,
  MAX_SLOTS: MAX_SLOTS,
  MODAL_ID: MODAL_ID,
  CARDS_ID: CARDS_ID,
  TITLE_ID: TITLE_ID,
  SUB_ID: SUB_ID,
  CLOSE_ID: CLOSE_ID,
  POLL_MS: POLL_MS,
  reloader: null,
  boot: boot,
  migrate: migrate,
  syncActiveFromSave: syncActiveFromSave,
  hookSave: hookSave,
  listSlots: listSlots,
  count: count,
  getActiveSlot: getActiveSlot,
  saveActiveSlot: saveActiveSlot,
  loadSlot: loadSlot,
  createNewInSlot: createNewInSlot,
  deleteSlot: deleteSlot,
  startNew: startNew,
  onTitleMain: onTitleMain,
  onTitleNew: onTitleNew,
  openPicker: openPicker,
  closePicker: closePicker,
  isPickerOpen: isPickerOpen,
  renderCards: renderCards,
  cardFilledHTML: cardFilledHTML,
  cardEmptyHTML: cardEmptyHTML,
  formatAgo: formatAgo,
  zoneLabel: zoneLabel,
  isPlayableSave: isPlayableSave,
  parseSave: parseSave,
  stats: function(){
    return {
      version: VERSION, booted: state.booted, migrated: state.migrated, migrateReason: state.migrateReason,
      migrationSlot: state.migrationSlot, migrationName: state.migrationName,
      count: count(), active: getActiveSlot(), pickerOpen: state.pickerOpen ? isPickerOpen() : false,
      pickerMode: state.mode || 'pick', confirm: state.confirm ? state.confirm.kind : null,
      hooks: state.hooks, mirrors: state.mirrors, locks: state.locks, pickerOpens: state.pickerOpens,
      starts: state.starts, loads: state.loads, deletes: state.deletes, creates: state.creates,
      reloads: state.reloads, autostarts: state.autostarts, errors: state.errors
    };
  }
};
API.state = API.stats;

try { C.V181Slots = API; } catch (e) {}
try { root.V181Slots = API; } catch (e) {}

try { hookSave(); } catch (e) {}
try {
  if (doc && doc.readyState === 'loading' && typeof doc.addEventListener === 'function') {
    doc.addEventListener('DOMContentLoaded', function(){ try { boot(); } catch (e) {} });
  } else {
    boot();
  }
} catch (e) {}

})();
