/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.2 — 부트 · 입력(멀티터치 오빗/핀치) · 모드 전환 · 히스토리 내비 · 메인 루프 */
window.CPL = window.CPL || {};
(function(D){
window.CPL.D = D;
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
/* v162(#68762·#68772): 기능성 폰트 기호(▼) 금지 — 균일 2.4px 선 인라인 SVG */
const V162_CHEV_DOWN = (UI && UI.GLYPH && UI.GLYPH.chevDown) || '<svg class="v162-gl v162-gl-down" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9L12 15.5 18.5 9"/></svg>';
const Sfx = window.GameAudio;
const app = D.app = { mode: 'boot', frames: 0, started: false, t: 0, last: 0, ready: false, joy: { x: 0, z: 0, active: false, pid: null }, keys: {}, hudShown: false, arcadeActive: false, dungeonActive: false };
// v9.2: 오락실 허브(arcade-ui)가 D.app.enterArcade/exitArcade 를 호출 → 실제 모드 전환·게임 시작 (v9.1 미니게임 먹통의 원인)
app.enterArcade = function(gameId, stage, opts){ return enterArcade(gameId, stage, opts); };
app.exitArcade = function(toHub){ return exitArcade(!!toHub); };
app.enterCafe = enterCafe; app.exitCafe = exitCafe; app.enterArena = enterArena; app.exitArena = exitArena;
app.enterDungeon = enterDungeon; app.exitDungeon = exitDungeon;

function setMode(m){
  const prev = app.mode; app.mode = m;
  /* v170 병렬 2 (#70532): 단일 활성 루프 게이트 — 모드가 바뀌면 현재 활성 1개만 남기고 나머지 루프 rAF 를 pause/resume */
  try { const AM = window.CPL && window.CPL.ActiveMode; if (AM) AM.set(m); } catch (er) {}
  if (prev !== m) { try { if ((prev === 'field' || prev === 'dungeon') && W.clearDashGhosts) W.clearDashGhosts(); } catch (er) {} }
  if (prev !== m) { try { (UI._emotes || []).forEach(e => { try { e.img.remove(); } catch (er) {} }); UI._emotes.length = 0; (UI._bubbles || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._bubbles = []; (UI._floats || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._floats = []; } catch (er) {} }
  document.body.classList.toggle('mode-title', m === 'title');
  document.body.classList.toggle('mode-field', m === 'field');
  document.body.classList.toggle('mode-cafe', m === 'cafe');
  document.body.classList.toggle('mode-arena', m === 'arena');
  document.body.classList.toggle('mode-arcade', m === 'arcade');
  document.body.classList.toggle('mode-dungeon', m === 'dungeon');
}
function sfxClick(){ try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.click && Sfx.click(); } catch (e) {} }
function applySettings(){
  const s = D.game.settings;
  try { Sfx && Sfx.setMuted && Sfx.setMuted(!!s.muted); Sfx && Sfx.setVolumes && Sfx.setVolumes({ bgm: s.bgm, sfx: s.sfx, voice: s.voice != null ? s.voice : s.sfx }); } catch (e) {}
  try { const _gm = s.gfxMode || 'auto'; if (W.setQuality) W.setQuality(_gm === 'auto' ? 'auto' : _gm); } catch (e) {}
  try { document.body.style.setProperty('--joy-op', s.joyOpacity != null ? s.joyOpacity : 0.34); } catch (e) {}
  try { W.applyVisibilityPrefs && W.applyVisibilityPrefs(); } catch (e) {}
  updateMuteBtn();
}
function updateMuteBtn(){
  const b = $('#titleMusic'); if (!b) return;
  const muted = !!(D.game.settings && D.game.settings.muted);
  b.innerHTML = muted ? UI.ICON.mute : UI.ICON.sound;
  b.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  b.setAttribute('aria-pressed', muted ? 'false' : 'true');
  b.classList.toggle('muted', muted);
}
function toggleMute(){
  D.game.settings.muted = !D.game.settings.muted; applySettings(); D.save(); sfxClick();
}

/* ------------------------------------------------------------------ 시작 */
function beginField(){
  try { if (W.initWildV93) W.initWildV93(); } catch (e) {}
  if (app.started) return;
  app.started = true;
  D.ensureStarter();
  if (D.Front) D.Front.start(); else { const ts = $('#titleScr'); if (ts) ts.classList.add('done'); }
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  setMode('field');
  W.field.player.x = 0; W.field.player.z = 5.6; W.field.player.y = 0; W.field.player.vy = 0; W.field.player.facing = Math.PI; W.field.player.vx = 0; W.field.player.vz = 0;
  try { if (W.clearTargetLock) { W.clearTargetLock('field'); W.clearTargetLock('dungeon'); } W.field.lockedTarget = null; W.field.facingLockT = 0; } catch (e) {} /* v44(#47938): 새 진입 시 타깃 락 초기화 */
  // v9.5 (#39771/#39793): 첫 진입부터 지도 순간이동과 똑같은 카메라·이동 기준으로 초기화
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); else if (W.resetCam) W.resetCam();
  try { const _F = W.field; if (_F) { _F.combo = 0; _F.comboT = 0; _F.atkCount = 0; _F.lastAtkAt = 0; _F.heroReactT = 0; } if (W.dungeon) { W.dungeon.strike = { combo: 0 }; } } catch (e) {} // v9.5 (#40234): 모드 진입 때 콤보 초기화
  W.spawnWildPets(); W.spawnPartyPets();
  try { (UI._bubbles || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._bubbles = []; (UI._floats || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._floats = []; } catch (er) {}
  UI.refreshHud(); UI.applyHudLayout(); UI.applyHandSwap && UI.applyHandSwap();
  try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.startTitle && Sfx.startTitle(); } catch (e) {}
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || (D.game.time >= 0.62 && D.game.time < 0.88 ? 'night' : 'plaza')); } catch (e) {}
  const st = D.currentStory(); const lead = D.leader();
  if (st) setTimeout(() => { if (app.mode === 'field') UI.poke({ key: lead ? lead.key : 'dog', title: st.title, text: st.say }); }, 520);
  UI.refreshInfoChips && UI.refreshInfoChips();
  D.save();
}
function startGame(){
  if (app.started || !app.ready || (D.Front && D.Front.state !== 'title') || (D.V96 && D.V96.cut && D.V96.cut.active)) return;
  const _now = performance.now(); if (app._startLast && _now - app._startLast < 600) return; if (document.querySelector('#creatorScr.open')) return; app._startLast = _now;
  // v9.2: 새 세이브(또는 캐릭터 선택 전)는 '터치하여 시작' → 5클래스 캐릭터 선택 → '이 캐릭터로 시작!' → 광장
  if (!D.game.creatorDone && UI.openCreator) { try { Sfx && Sfx.unlock && Sfx.unlock(); } catch (e) {} UI.openCreator({ mode: 'new', onDone: () => beginField() }); return; }
  beginField();
}

/* ------------------------------------------------------------------ 필드 상호작용 */
function tameWild(key){
  const g = D.game; const w = W.field.wild.find(x => x.key === key); if (!w) return { ok: false };
  if (W.field.capture) return { ok: false, reason: 'busy' };
  if (g.snacks <= 0) { UI.toast('간식이 부족해요! 카페 상점이나 오락실 보상으로 모아 보세요.', 'warn'); return { ok: false, reason: 'snack' }; }
  g.snacks -= 1; D.save(); UI.refreshHud();
  const ok = W.startCapture(key);
  if (!ok) { g.snacks += 1; D.save(); UI.refreshHud(); return { ok: false, reason: 'start' }; }
  UI.toast('간식을 던졌다! 흔들… 흔들…', 'good');
  return { ok: true, started: true, key };
}
W.onCaptureDone = function(key, x, z){
  const g = D.game;
  const ent = D.grantPet(key); g.tamed = (g.tamed || 0) + 1; D.save();
  try { if (W.fairySay) W.fairySay('잘했어! 💛', true); } catch (e) {}
  UI.toast('팡! 「' + D.PETS[key].ko + '」 친구가 되었어요! (' + D.codexCount() + '/' + D.PET_TOTAL + ')', 'good');
  W.spawnWildPets(); W.spawnPartyPets();
  UI.refreshHud();
  if (D.advanceStory('friend')) {
    const next = D.currentStory(); const lead = D.leader();
    if (next) setTimeout(() => UI.poke({ key: lead ? lead.key : 'dog', title: next.title, text: next.say }), 650);
  } else {
    setTimeout(() => UI.poke({ key, title: '새 친구!', text: D.PETS[key].ko + '가 도감 ' + D.codexCount() + '/' + D.PET_TOTAL + '에 등록되었어요! 카페와 결투장에서 함께 활약해요.' }), 520);
  }
  return ent;
};
function doContext(){
  const ctx = W.findContext(); if (!ctx) return null;
  if (ctx.type === 'wild') return tameWild(ctx.key);
  if (ctx.type === 'cafe') { enterCafe(); return 'cafe'; }
  if (ctx.type === 'arena') { enterArena(null); return 'arena'; }
  if (ctx.type === 'arcade') { if (UI.arcade) UI.arcade.openHub(); return 'arcade'; }
  if (ctx.type === 'dungeon') { enterDungeon(); return 'dungeon'; }
  return null;
}

/* ------------------------------------------------------------------ 카페 */
function enterCafe(){
  if (app.mode === 'cafe') return;
  D.checkCharmGrants();
  W.rebuildCafeFurniture(); W.spawnCafePets();
  setMode('cafe'); UI.enterCafeUI();
  try { W.cafeAIInit && W.cafeAIInit(); } catch (e) {}
  try { UI.maybeStartVip && UI.maybeStartVip(false); } catch (e) {}
  try { Sfx && Sfx.setMood && Sfx.setMood('cafe'); Sfx && Sfx.door && Sfx.door(); } catch (e) {}
  if (UI.nav) UI.nav.push('cafe', () => exitCafe(true));
}
function exitCafe(fromNav){
  if (app.mode !== 'cafe') return;
  try { W.cafeEditExit && W.cafeEditExit(); W.cafeClearSkeleton && W.cafeClearSkeleton(); W.cafeDeselect && W.cafeDeselect(); } catch (e) {}
  setMode('field'); UI.exitCafeUI(); W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5: 카페 나가기 → 필드 기준 재정렬
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); Sfx && Sfx.door && Sfx.door(); } catch (e) {}
  if (UI.nav && !fromNav && UI.nav.has('cafe')) { UI.nav.drop('cafe'); UI.nav.programmaticBack(); }
  setTimeout(showPendingPoke, 350);
}

/* ------------------------------------------------------------------ 결투장 */
function enterArena(cupId){
  if (app.mode === 'field') setMode('arena');
  if (app.mode !== 'arena') return;
  if (cupId) {
    const r = W.arenaStart(cupId);
    if (!r.ok) { UI.toast(r.reason === 'locked' ? ('도감 ' + (((D.CUPS || []).find(c => c.id === cupId) || {}).needCodex || 12) + '/' + D.PET_KEYS.length + '를 모으면 마스터 컵이 열려요!') : r.reason === 'nopet' ? '먼저 광장에서 첫 친구를 만들어요!' : '지금은 도전할 수 없어요.', 'warn'); if (!W.arena.cup) { if (UI.arcade && UI.arcade.closeArenaUI) UI.closeArenaUI(); setMode('field'); } return r; }
    app._arenaShown = 'battle'; app._arenaResShown = null;
    UI.showArenaBattle();
    if (UI.nav) { if (UI.nav.isTop('arenaLadder')) UI.nav.replaceTop('arenaBattle', () => exitArena(true)); else if (!UI.nav.has('arenaBattle')) UI.nav.push('arenaBattle', () => exitArena(true)); }
    return r;
  }
  W.arenaClear();
  UI.openLadder();
  if (UI.nav) UI.nav.push('arenaLadder', () => exitArena(true));
  return { ok: true };
}
function exitArena(fromNav){
  const wasArena = app.mode === 'arena' || (UI.arcade && UI.arcade.closeArenaUI);
  W.arenaClear(); UI.closeArenaUI(); setMode('field'); W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5: 결투장 나가기 → 필드 기준 재정렬
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
  app._arenaShown = null; app._arenaResShown = null;
  try { if (UI.arcade && UI.arcade.updateArenaFx) UI.arcade.updateArenaFx(); } catch (e) {}
  if (UI.nav && !fromNav) { const had = UI.nav.has('arenaBattle') || UI.nav.has('arenaLadder') || UI.nav.has('arenaForfeit'); UI.nav.drop('arenaBattle'); UI.nav.drop('arenaLadder'); UI.nav.drop('arenaForfeit'); if (had) UI.nav.programmaticBack(); }
  setTimeout(showPendingPoke, 350);
}
function showPendingPoke(){ if (!D.pendingPoke) return; const p = D.pendingPoke; D.pendingPoke = null; UI.poke(p); }
function onArenaWin(res){
  UI.refreshHud();
  if (UI.arenaWinFx) UI.arenaWinFx(res);
  if (res && res.win && res.storyAdvanced) { const next = D.currentStory(); const lead = D.leader(); if (next) D.pendingPoke = { key: lead ? lead.key : 'dog', title: next.title, text: next.say }; }
}
function onArenaLose(res){
  UI.refreshHud();
  if (UI.arenaDefeatFx) UI.arenaDefeatFx(res);
}
W.onArenaEnd(onArenaWin, onArenaLose);
W.onTip = function(){ UI.refreshHud(); };

/* ------------------------------------------------------------------ 오락실 */
function enterArcade(gameId, stage, opts){
  opts = opts || {};
  if (!D.ARCADE_GAMES[gameId]) return { ok: false };
  const fromHub = !!(UI.nav && UI.nav.isTop('arcadeHub'));
  if (UI.arcade && UI.arcade.closeHub) UI.arcade.closeHub(true);
  app.arcadeActive = true;
  setMode('arcade');
  /* v170 병렬 2 (#70532): 미니게임 식별 모드(match3·tileking·rush·survival·aqua)로 게이트 확정 — 2D 게임이면 is3DPaused()=true → 3D 렌더 0 */
  try { const AM = window.CPL && window.CPL.ActiveMode; if (AM) AM.set(AM.MODES.indexOf(gameId) >= 0 ? gameId : 'arcade'); } catch (er) {}
  /* v172 병렬 5 (#71271): 미니게임 진입 시 보조 WebGL 컨텍스트 정리 — 본게임 렌더러(+게임 렌더러)만 남겨 모바일 GPU 메모리·컨텍스트 경합 제거 */
  try { ['releasePortraitRig', 'releaseThumbRig', 'releaseEquipThumbRig'].forEach(function(k){ if (typeof W[k] === 'function') W[k](); }); } catch (er) {}
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  if (W.arcade) W.arcade.hotMode = !!opts.hot;
  const r = W.arcadeStart(gameId, stage || 1, opts);
  if (UI.arcade && UI.arcade.showGameUI) UI.arcade.showGameUI(gameId);
  try { if (Sfx && Sfx.unlock) Sfx.unlock(); if (Sfx && Sfx.minigameMood) Sfx.minigameMood(gameId); else if (Sfx && Sfx.setMood) Sfx.setMood('mg_' + gameId); } catch (e) {}
  if (UI.nav) { if (fromHub) UI.nav.replaceTop('arcadePlay', () => exitArcade(true, true)); else UI.nav.push('arcadePlay', () => exitArcade(true, true)); }
  return r;
}
function exitArcade(toHub, fromNav){
  app.arcadeActive = false;
  try { W.arcadeQuit && W.arcadeQuit(); } catch (e) {}
  const p = $('#arcadePlay'); if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
  const res = $('#arcadeResult'); if (res) { res.classList.remove('show'); res.setAttribute('aria-hidden', 'true'); }
  setMode('field');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5: 오락실 나가기 → 필드 기준 재정렬
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
  if (UI.nav && !fromNav && UI.nav.has('arcadePlay')) { UI.nav.drop('arcadePlay'); UI.nav.programmaticBack(); }
  if (toHub && UI.arcade && UI.arcade.openHub) setTimeout(() => UI.arcade.openHub(), 60);
  return true;
}
W.onArcadeEnd = function(game, res){ if (UI.arcade && UI.arcade.showResult) UI.arcade.showResult(res, game); };

/* ------------------------------------------------------------------ 던전 */
function enterDungeon(){
  if (app.mode !== 'field') return { ok: false };
  const r = W.enterDungeon(); app.dungeonActive = true;
  setMode('dungeon');
  try { if (UI.alert) UI.alert.clear('raid'); } catch (e) {} /* v91: 던전 진입 시 필드 레이드 배지 내림(동시 배지 겹침 0) */
  /* v50(#48856): 던전 내부에 필드 전용 말풍선·컨텍스트 버튼('던전 입장!')이 남지 않게 숨김 */
  try { UI.closePoke && UI.closePoke(); const bc = document.querySelector('#btnContext'); if (bc) bc.classList.remove('show'); const pk = document.querySelector('#poke'); if (pk) { pk.classList.remove('on'); pk.setAttribute('aria-hidden', 'true'); } } catch (e) {}
  W.syncHeroHealth?.();
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  const du = $('#dungeonUI'); if (du) du.classList.add('show');
  const cl = $('#dungeonClear'); if (cl) { cl.classList.remove('on'); cl.innerHTML = ''; }
  app._dgRoom = -1; UI.refreshHud();
  if (UI.nav) UI.nav.push('dungeon', () => exitDungeon(true));
  UI.updateHeroStatus && UI.updateHeroStatus();
  return r;
}
/* v84: 다음 층(N+1)으로 즉시 하강 — 테마 전환 + 층 스케일 HP/보상으로 재입장 */
function descendFloor(n){
  const cl = $('#dungeonClear'); if (cl) { cl.classList.remove('on'); cl.innerHTML = ''; }
  const r = W.enterDungeon(n, { nextFloor: true }); app.dungeonActive = true;
  try { Sfx && Sfx.floorUp && Sfx.floorUp(); } catch (e) {} /* v86: 다음 층(N+1층) 깔끔한 하강 큐 */
  if (UI.nav && !UI.nav.has('dungeon')) UI.nav.push('dungeon', () => exitDungeon(true));
  W.syncHeroHealth?.();
  const du = $('#dungeonUI'); if (du) du.classList.add('show');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  app._dgRoom = -1; UI.refreshHud(); UI.updateHeroStatus && UI.updateHeroStatus();
  /* v127: 층 전환 토스트는 petland-dungeon.js enterDungeon 의 1줄 `N층 · 테마` 하나만 — 중복 토스트 제거 */
  return r;
}
function exitDungeon(fromNav){
  if (app.mode !== 'dungeon') return;
  W.exitDungeon(); app.dungeonActive = false;
  setMode('field');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  const du = $('#dungeonUI'); if (du) du.classList.remove('show');
  const cl = $('#dungeonClear'); if (cl) { cl.classList.remove('on'); cl.innerHTML = ''; }
  const Fd = W.field; Fd.player.x = 42.2; Fd.player.z = -19.6; Fd.player.vx = 0; Fd.player.vz = 0;
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5 (#39793): 던전에서 나오면 이동 기준이 뒤집히지 않게 카메라·기반 재정렬
  W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
  if (UI.nav && !fromNav && UI.nav.has('dungeon')) { UI.nav.drop('dungeon'); UI.nav.programmaticBack(); }
  return true;
}
W.onDungeonClear = function(res){
  const cl = $('#dungeonClear'); if (!cl) return;
  const ic = UI.icon || (() => '');
  res = res || {};
  const dg = W.dungeon || {};
  const fl = Math.max(1, Number(res.floor || dg.floor || 1) || 1); const nf = fl + 1;
  const thKo = (dg.theme && dg.theme.ko) || (W.dungeonThemeFor ? ((W.dungeonThemeFor(fl) || {}).ko || '') : '');
  const nthKo = (W.dungeonThemeFor && (W.dungeonThemeFor(nf) || {}).ko) || '';
  /* v127: 과한 보상 배지·긴 문장 제거 → 핵심 수치 1줄 요약 + 다음 층/귀환만 */
  const sumTxt = W.dungeonRewardSummary ? W.dungeonRewardSummary('clear', res) : '';
  const nextLine = nthKo ? '다음 ' + nf + '층 · ' + nthKo : '';
  const unlockLine = res.first ? '희귀·신화 야생 해금!' : '';
  const safe = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* v151 (#66951·#66963): `던전 클리어!` 웜크림/딥틸 보상 카드 — 클리어 시간·콤보·골드·경험치·상자 보상 + [마을로] ↔ [다음 층 도전] */
  const st = dg.clearStats || {};
  const tsec = Number(st.time || 0);
  const timeTxt = (st.time != null) ? (Math.floor(tsec / 60) + ':' + String(Math.round(tsec % 60)).padStart(2, '0')) : '';
  const comboN = st.combo || st.bestCombo || dg.bestCombo || 0;
  const xpN = Number(st.xp || 0);
  const dgcChip = (ico, label, val) => '<span class="dgc-chip"><i class="dgc-ico" aria-hidden="true">' + ico + '</i><b>' + safe(label) + '</b><em>' + safe(val) + '</em></span>';
  const chips = [];
  if (res.coins) chips.push(dgcChip('🪙', '골드', '+' + res.coins));
  if (xpN) chips.push(dgcChip('⭐', '경험치', '+' + xpN));
  if (res.treats) chips.push(dgcChip('🍬', '진화 사탕', '+' + res.treats));
  if (res.evoGold) chips.push(dgcChip('🌟', '황금 사탕', '+' + res.evoGold));
  if (st.chests) chips.push(dgcChip('🎁', '보물 상자', st.chests + '개'));
  if (!chips.length && sumTxt) chips.push(dgcChip('🎁', '보상', sumTxt));
  cl.innerHTML = '<div class="res-card win dg-clear-card">' +
    '<span class="res-kicker">' + safe((thKo ? thKo + ' · ' : '') + fl + '층 수호자의 대성당') + '</span>' +
    '<h3 class="res-title">던전 클리어!</h3>' +
    '<div class="dgc-meta">' + (timeTxt ? '<span class="dgc-met"><small>클리어 시간</small><b>' + timeTxt + '</b></span>' : '') +
      (comboN ? '<span class="dgc-met"><small>최고 콤보</small><b>×' + comboN + '</b></span>' : '') +
      '<span class="dgc-met"><small>층</small><b>' + fl + '층</b></span></div>' +
    (chips.length ? '<div class="dgc-chips">' + chips.join('') + '</div>' : '') +
    /* v163(#69063): 합류 친구 썸네일 — 종 이름과 1:1 인 종 아트 우선(UI.petJoinArt · 여우 = apple_fox) → 없으면 3D 포트레이트 */
    (res.pet && D.PETS[res.pet] ? '<div class="res-pet"><img src="' + ((UI.petJoinArt && UI.petJoinArt(res.pet)) || W.portrait(res.pet)) + '" alt="' + safe(D.PETS[res.pet].ko) + '"><b>' + safe(D.PETS[res.pet].ko) + '</b><small>새 친구 합류!</small></div>' : '') +
    (res.dinoPet && D.PETS[res.dinoPet] ? '<div class="res-pet"><img src="' + ((UI.petJoinArt && UI.petJoinArt(res.dinoPet)) || W.portrait(res.dinoPet)) + '" alt="' + safe(D.PETS[res.dinoPet].ko) + '"><b>' + safe(D.PETS[res.dinoPet].ko) + '</b><small>공룡 보상 합류!</small></div>' : '') +
    ((nextLine || unlockLine) ? '<p class="res-sub">' + safe([nextLine, unlockLine].filter(Boolean).join(' · ')) + '</p>' : '') +
    '<div class="res-btns"><button type="button" class="v9-btn" id="dgClearExit">' + ic('home') + '마을로</button><button type="button" class="v9-btn solid alt" id="dgClearNext">다음 층 도전' + V162_CHEV_DOWN + '</button><button type="button" class="v9-btn ghost" id="dgClearStay">계속 탐험 — 방 안에 머물기</button></div>' +
    '<p class="dgc-portal-hint">빛나는 <b>마을 귀환 포탈</b>로 들어가도 마을로 돌아가요</p></div>';
  cl.classList.add('on');
  const nx = $('#dgClearNext'); if (nx) nx.addEventListener('click', () => { cl.classList.remove('on'); descendFloor(nf); });
  /* v84(#54497·#54510): '계속 탐험' 소프트락 완치 — 오버레이만 닫던 버그, state='play' 즉시 복구 */
  const stb = $('#dgClearStay'); if (stb) stb.addEventListener('click', () => { const g = W.dungeon; if (g && g.state === 'clear') g.state = 'play'; cl.classList.remove('on'); try { UI.toast && UI.toast('빛나는 마을 귀환 포탈로 들어가면 마을로 돌아가요!', 'good'); } catch (e) {} });
  const ex = $('#dgClearExit'); if (ex) ex.addEventListener('click', () => { cl.classList.remove('on'); exitDungeon(); });
};
/* v151 (#66951): 플레이어가 쓰러졌을 때 — 조용히 입구로 튕기지 않고 `쓰러졌어요` + [다시 도전] / [마을로] */
W.onDungeonDown = function(info){
  const cl = $('#dungeonClear'); if (!cl) return;
  info = info || {};
  const dg = W.dungeon || {};
  const fl = Math.max(1, Number(info.floor || dg.floor || 1) || 1);
  const thKo = (dg.theme && dg.theme.ko) || (W.dungeonThemeFor ? ((W.dungeonThemeFor(fl) || {}).ko || '') : '');
  const safe = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  cl.innerHTML = '<div class="res-card lose dg-down-card">' +
    '<span class="res-kicker">' + safe((thKo ? thKo + ' · ' : '') + fl + '층') + '</span>' +
    '<h3 class="res-title">쓰러졌어요</h3>' +
    '<p class="res-sub">던전 입구에서 다시 일어나 도전할 수 있어요.<br>다시 도전하면 보스가 조금 회복돼요.</p>' +
    '<div class="res-btns"><button type="button" class="v9-btn" id="dgDownExit">마을로</button><button type="button" class="v9-btn solid alt" id="dgDownRetry">다시 도전</button></div></div>';
  cl.classList.add('on');
  const rt = $('#dgDownRetry'); if (rt) rt.addEventListener('click', () => { const r = W.dungeonRevive && W.dungeonRevive(); if (r && r.ok) cl.classList.remove('on'); });
  const ex = $('#dgDownExit'); if (ex) ex.addEventListener('click', () => { cl.classList.remove('on'); exitDungeon(); });
};

/* ------------------------------------------------------------------ 조이스틱 · 키보드 */
function initJoy(){
  const zone = $('#joyZone'), base = $('#joyBase'), knob = $('#joyKnob');
  if (!zone || !base || !knob) return;
  let pid = null, cx = 0, cy = 0, capturedEl = null; const R = 42;
  // v9.2: 왼쪽 엄지 존 — 안전 여백 + 좌/우 손 반전 지원 (base 지름 108 → 중심 72px)
  const rest = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const swap = !!(D.game.hudPrefs && D.game.hudPrefs.handSwap);
    /* v135(#62936): 본게임 조이스틱 bottom +22px 올림 — 엄지 조작감 개선 (22 → 44) · v143(#43931): 하단 네비 바(+12)만큼 더 올림 */
    const bottomM = (app.mode === 'arena') ? 56 : 68; /* v144(#64398): 하단 3버튼 네비 바 안전 여백 +12 (56→68) · 결투장은 기존 56 유지 */
    base.classList.remove('on');
    base.style.left = Math.round((swap ? w - 72 : 72)) + 'px'; base.style.top = Math.round(h - bottomM - 54) + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
  };
  // Reset both the visual pad and the movement vector when its anchor changes.
  const resetJoy = () => {
    const el = capturedEl, id = pid;
    capturedEl = null;
    pid = app.joy.pid = null;
    app.joy.x = app.joy.z = 0;
    if (el?.hasPointerCapture?.(id)) el.releasePointerCapture(id);
    rest();
  };
  UI._joyRest = resetJoy;
  rest();
  const start = (e, el) => {
    if ((app.mode !== 'field' && app.mode !== 'arena' && app.mode !== 'dungeon') || pid != null) return;
    if (e.target && e.target.closest && e.target.closest('button')) return;   // 버튼이 항상 우선!
    pid = e.pointerId; app.joy.pid = pid; capturedEl = el; cx = e.clientX; cy = e.clientY;
    base.classList.add('on'); base.style.left = cx + 'px'; base.style.top = cy + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
    try { el.setPointerCapture(pid); } catch (er) {}
    e.preventDefault();
  };
  zone.addEventListener('pointerdown', (e) => { if (app.mode === 'field') start(e, zone); });
  // v9.2 아레나 / v9.5(#39771) 던전: 조이스틱 판정은 원형 base 자체에만 (화면 하단 전체를 가로막지 않는다)
  base.addEventListener('pointerdown', (e) => { if (app.mode === 'arena' || app.mode === 'dungeon') start(e, base); });
  const move = (e) => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const len = Math.hypot(dx, dy);
    const dead = R * 0.14; const k = len < dead ? 0 : Math.min(1, (len - dead) / (R - dead));
    if (len > 0.001) { app.joy.x = dx / len * k; app.joy.z = dy / len * k; } else { app.joy.x = 0; app.joy.z = 0; }
    knob.style.transform = 'translate(-50%,-50%) translate(' + (dx / Math.max(1, len) * Math.min(len, R)).toFixed(1) + 'px,' + (dy / Math.max(1, len) * Math.min(len, R)).toFixed(1) + 'px)';
    e.preventDefault();
  };
  zone.addEventListener('pointermove', move); base.addEventListener('pointermove', move);
  const up = e => { if (pid === e.pointerId) resetJoy(); };
  for (const el of [zone, base]) {
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(event, up);
    }
  }
  const clearInput = () => {
    for (const key of Object.keys(app.keys)) app.keys[key] = false;
    resetJoy();
  };
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); app.last = performance.now(); });
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    app.keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); if (app.mode === 'arena') { const r = W.arenaRush && W.arenaRush(); if (r && r.perfect) UI.toast('PERFECT COUNTER! 2× 피해!', 'good'); } else jumpPlayer(); }
    if (e.code === 'KeyE') doContext();
    if (e.code === 'KeyF') { if (app.mode === 'field') W.heroFieldAttack && W.heroFieldAttack(); else if (app.mode === 'dungeon') W.dungeonForceAttack && W.dungeonForceAttack(); else if (app.mode === 'arena') W.arenaAttack && W.arenaAttack(); }
    if (e.code === 'KeyR') { if (app.mode === 'field') W.heroFieldSkill && W.heroFieldSkill(); else if (app.mode === 'dungeon') W.dungeonForceSkill && W.dungeonForceSkill(); else if (app.mode === 'arena') W.arenaSkill && W.arenaSkill(); }
    if ((e.code === 'ShiftLeft' || e.code === 'KeyQ')) { if (app.mode === 'field') W.heroFieldDodge && W.heroFieldDodge(); else if (app.mode === 'dungeon') W.dungeonDodge && W.dungeonDodge(); else if (app.mode === 'arena') W.arenaDash && W.arenaDash(); }
    if (e.code === 'Escape') { if (UI.hudEdit.active) UI.exitHudEdit(); UI.confirmResetClose(); const trm = document.getElementById('titleResetConfirm'); if (trm) { trm.classList.remove('open'); trm.setAttribute('aria-hidden', 'true'); } UI.closeCodex(); UI.closeBag(); UI.closeMenu(); UI.closePoke(); if (UI.closeHudMenu) UI.closeHudMenu(); if (UI.closePetStatus) UI.closePetStatus(); if (UI.closeGacha) UI.closeGacha(); }
  });
  window.addEventListener('keyup', (e) => { app.keys[e.code] = false; });
}
/* v51(#48868): 실시간 콤보 카운터 HUD (필드·던전 공용) */
let _comboEl = null, _comboLast = '';
function updateComboHud(n, active, isDungeon){
  try {
    if (!_comboEl) { _comboEl = document.createElement('div'); _comboEl.id = 'comboHud'; _comboEl.className = 'combo-hud'; _comboEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(_comboEl); }
    const show = active && n >= 2;
    const key = show ? (isDungeon ? 'D' : 'F') + n : '';
    if (key !== _comboLast) {
      _comboLast = key;
      if (show) {
        _comboEl.innerHTML = '<b>콤보 <em>×' + n + '</em></b><i class="cb-bar"></i>';
        _comboEl.classList.toggle('hot', n >= 5);
        _comboEl.classList.remove('go'); void _comboEl.offsetWidth; _comboEl.classList.add('go', 'on');
      } else _comboEl.classList.remove('on', 'go', 'hot');
    }
    if (show) { const bar = _comboEl.querySelector('.cb-bar'); if (bar) bar.style.animationDuration = '1.3s'; }
  } catch (e) {}
}
function jumpPlayer(){
  const p = W.field.player;
  if (app.mode === 'dungeon') {
    /* v51(#48868): 던전 점프 — 버튼/스페이스로 도약 + 착지 먼지 Sakuga */
    const g = W.dungeon; const dp = g && g.player; if (!dp) return;
    if ((dp.jumpY || 0) > 0.05) return;
    dp.jumpVy = 9.6; dp.jumpY = 0.06;
    /* v168: 2D Sakuga 대신 3D LowPolyVFX 먼지 퍼프(각진 구름 · NormalBlending) */
    try { const LP = window.LowPolyVFX; if (LP && g.scene) { LP.attach(g.scene); LP.smoke({ x: dp.x, y: 0.18, z: dp.z }, { count: 3, size: 0.3, power: 0.8, life: 0.42, spread: 0.22, colors: [0xd8c2a0, 0xf2e7cf] }); } } catch (e) {}
    if (g.hero && g.hero.acts && g.hero.acts.Jump) { try { g.hero.play('Jump', 1.25, true); } catch (e) {} }
    try { Sfx && Sfx.jump && Sfx.jump(); } catch (e) {}
    try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (typeof W.heroFieldDodge === 'function' && false) {}
    app.dgJumpT = 0.05;
    return;
  }
  if (app.mode !== 'field' || p.jumping) return;
  p.jumping = true; p.vy = 6.6;
  W.field.heroSquash = 0.5; W.field.heroSquashDir = -1; W.field.heroRollT = 0;
  /* v170(44476): 필드 점프에도 Jump 클립 재생(기존엔 던전만) — 점프 중 idle 포즈로 미끄러지지 않는다 */
  try { const _h = W.field.hero; const _ja = _h && _h.acts && _h.acts.Jump; if (_ja) { _h.play('Jump', 1.35, true); _h._atkT = Math.max(_h._atkT || 0, 0.30); } } catch (e) {}
  if (W.field.fx) W.field.fx.burst(p.x, 0.18, p.z, { color: 0xf2e7cf, count: 8, speed: 1.4, up: 0.7, size: 0.28, life: 0.4, tex: 'smoke_03' });
  /* v168: 착지 먼지 2D Sakuga → 3D LowPolyVFX 먼지 퍼프 + 불티 */
  try { const LP = window.LowPolyVFX; if (LP && W.field && W.field.scene) { LP.attach(W.field.scene); LP.smoke({ x: p.x, y: 0.16, z: p.z }, { count: 3, size: 0.28, power: 0.7, life: 0.4, spread: 0.2, colors: [0xd8c2a0, 0xf2e7cf] }); LP.sparks({ x: p.x, y: 0.2, z: p.z }, { count: 3, size: 0.1, power: 0.8, life: 0.3, spread: 0.16, colors: [0xd8c2a0, 0xffffff] }); } } catch (e) {}
  try { Sfx && Sfx.jump && Sfx.jump(); } catch (e) {}
  try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {}
}

/* ------------------------------------------------------------------ 캔버스 멀티터치 (필드 카메라 오빗/핀치 · 오락실 터치) */
function initCanvasTouch(){
  const cv = W.canvas; if (!cv) return;
  const ptrs = new Map();
  const arPtrs = new Map();
  const pinchDist = () => { const a = Array.from(ptrs.values()); return a.length >= 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  const dgPtrs = new Map(); const dgPinch = () => { const a = Array.from(dgPtrs.values()); return a.length >= 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  cv.addEventListener('pointerdown', (e) => {
    if (app.mode === 'field') { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) W.field._pinchStart = W.field.camDist || 10.5; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    else if (app.mode === 'dungeon') { /* v10.5 (#44254): 던전 360° 드래그 오빗 + 핀치 줌 (조이스틱·전투 버튼과 pointerId로 분리) */
      if (e.target && e.target.closest && e.target.closest('button')) return;
      dgPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dgPtrs.size === 2) W.dungeon._pinchStart = W.dungeon.camDist || 15.5; try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    }
    else if (app.mode === 'arcade') { arPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
  });
  cv.addEventListener('pointermove', (e) => {
    if (app.mode === 'field') {
      const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; const sens = D.game.settings.camSens || 1;
      if (ptrs.size >= 2) { const d = pinchDist(); if (d > 10) { const f = W.field; if (!f._pinch0) f._pinch0 = d; const ratio = Math.max(0.05, d / f._pinch0); f.camDist = D.clamp((f._pinchStart || 10.5) / ratio, 3.5, 42); f.camTouched = 2.2; } }
      else if (ptrs.size === 1 && (Math.abs(dx) + Math.abs(dy)) > 0.5) W.orbitCam(dx, dy, sens);
    } else if (app.mode === 'dungeon') {
      const p = dgPtrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; const sens = D.game.settings.camSens || 1;
      if (dgPtrs.size >= 2) { const d = dgPinch(); if (d > 10) { const g = W.dungeon; if (!g._pinch0) g._pinch0 = d; const ratio = Math.max(0.05, d / g._pinch0); g.camDist = D.clamp((g._pinchStart || 15.5) * ratio, 8, 24); g._pinch0 = d; g.camTouched = 2.2; } }
      else if (dgPtrs.size === 1 && (Math.abs(dx) + Math.abs(dy)) > 0.5) W.dungeonOrbit(dx, dy, sens);
    } else if (app.mode === 'arcade') {
      const p = arPtrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      const game = W.arcade && W.arcade.active;
      if (game === 'rush') W.arcadePointerDrag(dx, dy);
      else if (game === 'survival') { const ox = p.x - p.sx, oy = p.y - p.sy; const l = Math.hypot(ox, oy); const k = Math.min(1, l / 46); W.arcadeInput(l > 4 ? ox / l * k : 0, l > 4 ? oy / l * k : 0); W.arcade._touch = true; }
    }
  });
  const up = (e) => {
    if (ptrs.has(e.pointerId)) { ptrs.delete(e.pointerId); if (ptrs.size < 2) { W.field._pinch0 = 0; W.field._pinchStart = 0; } }
    if (dgPtrs.has(e.pointerId)) { dgPtrs.delete(e.pointerId); if (dgPtrs.size < 2) { W.dungeon._pinch0 = 0; W.dungeon._pinchStart = 0; } }
    if (arPtrs.has(e.pointerId)) { arPtrs.delete(e.pointerId); if (W.arcade && W.arcade._touch && !arPtrs.size) { W.arcadeInput(0, 0); W.arcade._touch = false; } }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => {
    if (app.mode === 'field') { e.preventDefault(); const f = W.field; f.camDist = D.clamp((f.camDist || 10.5) * (1 + Math.sign(e.deltaY) * 0.08), 3.5, 42); f.camTouched = 2.2; }
    else if (app.mode === 'dungeon') { e.preventDefault(); const g = W.dungeon; g.camDist = D.clamp((g.camDist || 15.5) * (1 + Math.sign(e.deltaY) * 0.08), 8, 24); g.camTouched = 2.2; }
  }, { passive: false });
}

/* ------------------------------------------------------------------ 이벤트 바인딩 */
function bindUI(){
  $('#btnStart').addEventListener('click', (e) => { e.preventDefault(); sfxClick(); startGame(); });
  /* v72(#53125): 타이틀 '처음부터 시작' — 1회 인게임 확인 모달 → 저장 초기화 → 캐릭터 선택 진입 */
  (function bindTitleReset(){
    const openM = () => { const m = document.getElementById('titleResetConfirm'); if (!m) return; m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); };
    const closeM = () => { const m = document.getElementById('titleResetConfirm'); if (!m) return; m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); };
    const trBtn = document.getElementById('btnTitleReset');
    if (trBtn) trBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); sfxClick(); openM(); });
    const trNo = document.getElementById('titleResetNo'); if (trNo) trNo.addEventListener('click', (e) => { e.preventDefault(); sfxClick(); closeM(); });
    const trYes = document.getElementById('titleResetYes');
    if (trYes) trYes.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation(); sfxClick(); closeM();
      try { D.reset(); } catch (er) {}
      try { document.getElementById('titleStartLabel').textContent = '시작하기!'; } catch (er) {}
      const tp = document.getElementById('titleProfile'); if (tp) tp.hidden = true;
      const rp = document.getElementById('titleReplay'); if (rp) rp.hidden = true;
      if (trBtn) trBtn.hidden = true;
      app._startLast = 0;
      if (UI.openCreator) {
        try { Sfx && Sfx.unlock && Sfx.unlock(); } catch (er) {}
        UI.openCreator({ mode: 'new', onDone: () => beginField() });
      } else { location.reload(); }
    });
    const m = document.getElementById('titleResetConfirm');
    if (m) m.addEventListener('pointerdown', (e) => { if (e.target === m) closeM(); });
  })();
  $('#titleMusic').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleMute(); });

  $('#codexChip').addEventListener('click', () => { sfxClick(); UI.openCodex(); });
  $('#questLine').addEventListener('click', () => {
    sfxClick(); const st = D.currentStory();
    if (st && st.id === 'cafe' && app.mode === 'field') { enterCafe(); return; }
    if (W.cycleGuide) { const t = W.cycleGuide(); }
  });
  $('#petRing').addEventListener('click', () => { sfxClick(); if (UI.openPetStatus) UI.openPetStatus(); else { const l = D.leader(); UI.openCodex(l ? l.key : null); } });
  /* ?v=117: 우상단 금색 버튼(#btnArena 자리) = 통합 랭킹 1개 버튼 — 결투장은 전체 메뉴(#hmArena) 타일로 이동 */
  $('#btnArena').addEventListener('click', () => { sfxClick(); if (window.CPL_V114WIRE && window.CPL_V114WIRE.openRank && window.CPL_V114WIRE.openRank('codex')) return; if (app.mode === 'field') enterArena(null); });
  { const _hmArena = $('#hmArena'); if (_hmArena) _hmArena.addEventListener('click', () => { sfxClick(); try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (e) {} try { UI.nav && UI.nav.drop('hudMenu'); } catch (e) {} if (app.mode === 'field') enterArena(null); }); }
  { const _hmRank = $('#hmRank'); if (_hmRank) _hmRank.addEventListener('click', () => { sfxClick(); try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (e) {} try { UI.nav && UI.nav.drop('hudMenu'); } catch (e) {} if (window.CPL_V114WIRE && window.CPL_V114WIRE.openRank) window.CPL_V114WIRE.openRank('codex'); }); }
  $('#btnCafe').addEventListener('click', () => { sfxClick(); if (app.mode === 'field') enterCafe(); });
  $('#btnBag').addEventListener('click', () => { sfxClick(); UI.openBag(); });
  $('#btnMenu').addEventListener('click', () => { sfxClick(); UI.openMenu(); });
  $('#btnJump').addEventListener('pointerdown', (e) => { e.preventDefault(); try { Sfx && Sfx.unlock && Sfx.unlock(); } catch (er) {} jumpPlayer(); });
  $('#btnAttack').addEventListener('pointerdown', (e) => { e.preventDefault(); sfxClick(); if (app.mode === 'field') { const r = W.heroFieldAttack && W.heroFieldAttack(); if (r && r.ok) { try { if (r.finisher) navigator.vibrate && D.game.settings.vibration !== false && navigator.vibrate(22); } catch (er) {} } } else if (app.mode === 'dungeon') { W.dungeonForceAttack && W.dungeonForceAttack(); } });
  $('#btnSkill').addEventListener('pointerdown', (e) => {
    e.preventDefault(); sfxClick();
    if (app.mode === 'field') { const r = W.heroFieldSkill && W.heroFieldSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); }
    else if (app.mode === 'dungeon') { const r = W.dungeonForceSkill && W.dungeonForceSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); }
  });
  $('#btnDodge').addEventListener('pointerdown', (e) => {
    e.preventDefault(); sfxClick();
    if (app.mode === 'field') W.heroFieldDodge && W.heroFieldDodge(); else if (app.mode === 'dungeon') W.dungeonDodge && W.dungeonDodge();
  });
  $('#btnContext').addEventListener('pointerdown', (e) => { e.preventDefault(); sfxClick(); doContext(); });

  $('#pokeNext').addEventListener('click', () => { sfxClick(); UI.closePoke(); });
  $('#codexClose').addEventListener('click', () => { sfxClick(); UI.closeCodex(); });
  $('#bagClose').addEventListener('click', () => { sfxClick(); UI.closeBag(); });
  $('#menuClose').addEventListener('click', () => { sfxClick(); UI.closeMenu(); });
  $$('.v9-modal').forEach(m => m.addEventListener('pointerdown', (e) => { if (e.target === m && m.id !== 'worldMapModal') { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } }));

  // 도감
  $('#codexGrid').addEventListener('click', (e) => { const c = e.target.closest('.cx-cell'); if (c) UI.codexClick(c.getAttribute('data-key')); });
  $('#codexDetail').addEventListener('click', (e) => {
    const g = D.game; const own = g.captured.filter(c => c.key === UI.codexSel); const ent = own.find(c => c.uid === UI.codexVar) || own[0]; if (!ent) return;
    /* v127: 대표/동행 교체 즉시 스탯 델타(+N / -N) 반영 */
    const core = (x) => (UI.petCoreStats ? UI.petCoreStats(x) : { atk: D.petAtk(x), hp: D.petMaxHp(x), spd: D.petSpeed(x) });
    const before = core(D.leader() || ent);
    if (e.target.closest('#cdLeader')) { D.setLeader(ent.uid); sfxClick(); const dd = UI.statDeltaText ? UI.statDeltaText(UI.statDelta(before, core(D.leader() || ent))) : ''; UI.toast('「' + D.PETS[ent.key].ko + '」 대표 펫 교체!' + (dd ? ' · ' + dd : ''), 'good'); }
    else if (e.target.closest('#cdParty')) { const was = g.party.includes(ent.uid); const ok = D.toggleParty(ent.uid); if (!ok && !g.party.includes(ent.uid)) UI.toast('동행은 최대 ' + (UI.PARTY_MAX || 3) + '마리까지예요.', 'warn'); sfxClick(); const dd = UI.statDeltaText ? UI.statDeltaText(UI.statDelta(before, core(D.leader() || ent))) : ''; if (ok) UI.toast('「' + D.PETS[ent.key].ko + '」 ' + (was ? '동행 해제' : '동행 편성') + (dd ? ' · ' + dd : ''), 'good'); }
    else if (e.target.closest('#cdTreat') || e.target.closest('#cdGoldTreat')) {
      const golden = !!e.target.closest('#cdGoldTreat');
      const r = D.useTreat(ent.uid, golden);
      if (r.ok) { sfxClick(); const ev = r.evo || {}; if (ev.lvTierUp || ev.moveUnlocked || ev.auraUp) { UI.evoFlash(); UI.toast((r.golden ? '황금 진화! ' : '진화! ') + '「' + D.PETS[ent.key].ko + '」 Lv.' + r.lvl + (ev.moveUnlocked ? ' · 필살기 「' + ev.moveName + '」 해금!' : ' · 성장!'), 'good'); D.advanceStory('cafe'); try { Sfx && Sfx.forgeSuccess && Sfx.forgeSuccess(); } catch (er) {} } else UI.toast('진화 사탕 냠냠! 「' + D.PETS[ent.key].ko + '」 Lv.' + r.lvl + '!', 'good'); }
      else UI.toast(r.reason === 'max' ? '이미 최고 레벨이에요!' : (golden ? '황금 진화 사탕이 부족해요.' : '진화 사탕이 부족해요.'), 'warn');
    }
    UI.refreshHud(); UI.renderCodex(); if (app.mode === 'field') W.spawnPartyPets();
  });

  // 가방
  $('#bagBody').addEventListener('click', (e) => { const b = e.target.closest('[data-bag-party]'); if (!b) return; const uid = +b.getAttribute('data-bag-party'); const ok = D.toggleParty(uid); if (!ok) UI.toast('파티는 최대 3마리까지예요.', 'warn'); sfxClick(); UI.renderBag(); UI.refreshHud(); if (app.mode === 'field') W.spawnPartyPets(); });

  // 설정 (기본 버튼 — 나머지 세부 설정은 life/arcade-ui 위임 핸들러)
  $('#menuBody').addEventListener('click', (e) => {
    if (e.target.closest('#optMute')) { toggleMute(); UI.renderMenu(); }
    else if (e.target.closest('#optHudReset')) { UI.resetHudLayout(); sfxClick(); }
    else if (e.target.closest('#optReset')) { sfxClick(); UI.confirmResetOpen(); }
  });
  $('#resetNo').addEventListener('click', () => { sfxClick(); UI.confirmResetClose(); });
  $('#resetYes').addEventListener('click', () => { try { Sfx && Sfx.click && Sfx.click(); } catch (e) {} D.reset(); location.reload(); });

  /* v116(감사 1 #7): #hudEditDone/#hudEditReset 바인딩은 petland-v92.js 한 곳만 유지(중복 클릭 핸들러 제거) */

  // 카페
  $('#cafeExit').addEventListener('click', () => { sfxClick(); exitCafe(); });
  $('#furnBar').addEventListener('click', (e) => { const b = e.target.closest('.furn-item'); if (!b) return; sfxClick(); UI.cafeClickFurn(b.getAttribute('data-furn')); });
  $('#cafeFeed').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dish-btn]'); if (b) { sfxClick(); UI.feedClick(b.getAttribute('data-dish-btn')); return; }
    if (e.target.closest('#feedTarget')) { sfxClick(); UI.cafeCycleTarget(); }
  });

  // 결투장
  $('#cupList').addEventListener('click', (e) => { const b = e.target.closest('[data-cup-go]'); if (!b || b.disabled) return; sfxClick(); enterArena(b.getAttribute('data-cup-go')); });
  $('#arenaClose').addEventListener('click', () => { sfxClick(); exitArena(); });
  $('#arenaExit').addEventListener('click', () => { sfxClick(); if (UI.requestArenaExit) UI.requestArenaExit(); else exitArena(); });
  $('#arenaRush').addEventListener('click', () => { const r = W.arenaRush(); if (r && r.ok) { sfxClick(); if (r.perfect) UI.toast('PERFECT COUNTER! 2× 피해!', 'good'); } });
  $('#arenaDash').addEventListener('click', () => { if (W.arenaDash()) sfxClick(); });
  $('#arenaHeal').addEventListener('click', () => { if (W.arenaHeal()) sfxClick(); });
  $('#arenaSwap').addEventListener('click', () => { if (W.arenaSwap()) { UI.renderArenaBattle(true); sfxClick(); } });
  $('#arenaResult').addEventListener('click', (e) => {
    const again = e.target.closest('#arenaAgain'); const back = e.target.closest('#arenaBack');
    if (again) { sfxClick(); const cup = W.arena.result ? W.arena.result.cup : null; $('#arenaResult').classList.remove('show'); W.arenaClear(); if (cup) enterArena(cup); else UI.openLadder(); }
    else if (back) { sfxClick(); exitArena(); }
  });
  $('#arenaBattle').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (W.arena.state === 'vs' && W.arena.vsT > 0.15) W.arena.vsT = 0.15; });

  // 던전
  $('#dungeonExit').addEventListener('click', () => { sfxClick(); exitDungeon(); });

  UI.initHudDrag();
  if (UI.arcade && UI.arcade.bind) UI.arcade.bind();
  if (W.bindLife) W.bindLife();
}

/* ------------------------------------------------------------------ 프레임 루프 (dt 0.05 클램프 · 120Hz 대응) */
/* v90(?v=90): 성능 수술 — ① hidden 탭 완전 정지 ② 시트/모달이 3D 화면을 가린 동안 업데이트·렌더 0 (0.2초 스로틀 검사) */
let _wbT = -1, _wbOn = false;
function worldBlocked(){
  if (app.t - _wbT < 0.2) return _wbOn;
  _wbT = app.t;
  try { _wbOn = !!document.querySelector('.v9-modal.open, .v96-modal.open, #dayReceipt.open'); } catch (e) { _wbOn = false; }
  return _wbOn;
}
function frame(ts){
  requestAnimationFrame(frame);
  const now = (typeof ts === 'number' && ts > 0) ? ts : performance.now();
  let rawDt = (now - app.last) / 1000; app.last = now;
  if (!(rawDt > 0)) rawDt = 0.016; const dt = Math.min(rawDt, 0.05);
  if (document.hidden) return;                       /* ① 백그라운드 탭: 업데이트·렌더 0 */
  /* v170 병렬 2 (#70532): 2D 미니게임(스위트 팡팡!·타일 트리오!)이 활성인 동안에는 3D 월드/타이틀 업데이트·렌더를 통째로 건너뛴다 → 100% 자원을 2D 게임에 */
  /* v170 병렬 2 (#70532): 2D 미니게임(스위트 팡팡!·타일 트리오!)이 활성인 동안에는 3D 월드/타이틀 업데이트·렌더를 통째로 건너뛴다 → 100% 자원을 2D 게임에 */
  if (app.mode !== 'arcade' && window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.is3DPaused()) return;
  /* v172 병렬 5 (#71271): isMainWorldPaused() — 2D 미니게임 + 자체 렌더러 아쿠아(aqua)까지 본게임 3D 월드 업데이트·렌더 0 */
  if (app.mode !== 'arcade' && window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.isMainWorldPaused && window.CPL.ActiveMode.isMainWorldPaused()) return;
  app.frames++; app.t += dt;
  if (W.qualityMode === 'auto' && W.startAutoFpsProbe) { try { W.startAutoFpsProbe(); } catch (e) {} } /* v106: 첫 2초 실측 FPS 자동 등급 */
  if (app.mode === 'title') { if(D.Front && !D.Front.live && !(D.V96 && D.V96.cut && D.V96.cut.active)) return; if(!(D.V96?.cut?.active&&D.V96.cut.timeline?.state().paused))W.updateTitle(dt); if(D.V96?.cut?.active)D.V96.updateCutscene?.(dt); W.renderer.render(W.title.scene, W.title.cam); if (UI.updateEmotes) UI.updateEmotes(dt); return; }
  if (app.mode === 'field') {
    if (worldBlocked()) return;                      /* ② 모달/시트 열림: 뒤쪽 3D rAF 스킵 */
    let ix = app.joy.x, iz = app.joy.z;
    const K = app.keys;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    W.updateField(dt, { x: ix, z: iz });
    W.renderer.render(W.field.scene, W.field.cam);
    UI.updateLabels(); UI.updateContextLabel();
    if (UI.updateEmotes) UI.updateEmotes(dt);
    if (W.multiplayer) { try { W.multiplayer.update(dt); } catch (e) {} }
    app._mmT = (app._mmT || 0) - dt;
    if (app._mmT <= 0) { app._mmT = 0.14; const c = document.getElementById('minimap'); if (c) W.drawMinimap(c.getContext('2d'), 192); updateComboHud(W.field.combo || 0, (W.field.comboT || 0) > 0, false); }
    app._slowT = (app._slowT || 0) - dt;
    if (app._slowT <= 0) { app._slowT = 0.5; if (UI.arcade && UI.arcade.tickDayReceipt) UI.arcade.tickDayReceipt(); if (UI.arcade && UI.arcade.updateZoneChip) UI.arcade.updateZoneChip(); try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {} }
    return;
  }
  if (app.mode === 'cafe') {
    if (worldBlocked()) return;
    W.updateCafe(dt);
    W.renderer.render(W.cafe.scene, W.cafe.cam);
    if (UI.updateEmotes) UI.updateEmotes(dt);
    app._cafeT = (app._cafeT || 0) - dt;
    if (app._cafeT <= 0) { app._cafeT = 0.25; UI.updateCafeHud(); UI.refreshHud(); if (UI.updateVipPanel) UI.updateVipPanel(); }
    return;
  }
  if (app.mode === 'arena') {
    if (worldBlocked()) return;
    const K = app.keys; let ix = app.joy.x, iz = app.joy.z;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    W.arena.input.x = ix; W.arena.input.z = iz;
    W.updateArena(dt);
    W.renderer.render(W.arena.scene, W.arena.cam);
    if (UI.updateEmotes) UI.updateEmotes(dt);
    if (UI.arcade && UI.arcade.updateArenaFx) UI.arcade.updateArenaFx();
    const st = W.arena.state;
    if (st === 'fight' || st === 'vs') {
      if (app._arenaShown !== 'battle') { app._arenaShown = 'battle'; UI.showArenaBattle(); }
      app._arT = (app._arT || 0) - dt;
      if (app._arT <= 0) { app._arT = 0.1; UI.renderArenaBattle(false); }
    }
    if ((st === 'win' || st === 'lose') && W.arena.result && app._arenaResShown !== W.arena.result) { app._arenaResShown = W.arena.result; UI.showArenaResult(W.arena.result, W.arenaState()); }
    return;
  }
  if (app.mode === 'dungeon') {
    if (worldBlocked()) return;
    const K = app.keys; let ix = app.joy.x, iz = app.joy.z;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    /* v51(#48905): 연속 탐험 프리징 완치 — updateDungeon 예외가 렌더 루프를 멈추지 않게 가드 */
    try { W.updateDungeon(dt, { x: ix, z: iz }); app._dgErr = null; } catch (e) { app._dgErr = String((e && e.message) || e); if (!app._dgErrWarned) { app._dgErrWarned = 1; try { console.warn('[dungeon update guard]', e); } catch (er) {} } }
    W.renderer.render(W.dungeon.scene, W.dungeon.cam);
    if (UI.updateEmotes) UI.updateEmotes(dt);
    app._dgT = (app._dgT || 0) - dt;
    if (app._dgT <= 0) {
      app._dgT = 0.12; const ds = W.dungeonState();
      const rm = document.getElementById('dungeonRoom'); if (rm && ds.roomType) { const _rr = (ds.rooms || []).find(r => r.id === ds.roomNow) || {}; const _bi = D.DUNGEON.biomes[ds.roomType] || {}; const _dth = W.dungeonThemeFor ? W.dungeonThemeFor(ds.floor || 1) : null; const _rtxt = (ds.floor ? ds.floor + '층 ' : '') + (_rr.ko || _bi.ko || '던전') + ' ' + (ds.roomNow + 1) + '/' + ds.roomCount; /* v84: 층·바이옴 배지 */
        /* v52: 방 이름이 길면 잘림 대신 가로 스와이프 + 부드러운 마퀴로 전체를 읽을 수 있게 */
        if (rm.dataset.txt !== _rtxt) { rm.dataset.txt = _rtxt; rm.innerHTML = '<span></span>'; const _sp = rm.firstElementChild; if (_sp) _sp.textContent = _rtxt; rm.scrollLeft = 0; rm.classList.remove('mq'); requestAnimationFrame(() => { try { const sp2 = rm.firstElementChild; const ov = sp2 ? (sp2.scrollWidth - rm.clientWidth) : 0; if (ov > 2) { rm.style.setProperty('--dg-shift', (ov + 4) + 'px'); rm.classList.add('mq'); } } catch (e) {} }); }
      } // v9.5: miniboss/boss 방 이름 안전 표시
      const hf = document.getElementById('dungeonHpFill'); if (hf) hf.style.width = Math.max(0, Math.round(ds.player.hp / ds.player.maxHp * 100)) + '%';
      /* v51(41780): 194.74576271186442 / 252 14자리 소수점 → Math.round 정수 표시 */
      const ht = document.getElementById('dungeonHp'); if (ht) ht.textContent = Math.max(0, Math.round(ds.player.hp)) + ' / ' + Math.round(ds.player.maxHp);
      /* v151 (#66845): 던전 MP 바 필수 표시 — V105 실데이터 */
      const _dgMp = (D.V105 && D.V105.mp) ? D.V105.mp() : 0; const _dgMpMax = (D.V105 && D.V105.maxMp) ? D.V105.maxMp() : 60;
      const dgMf = document.getElementById('dungeonMpFill'); if (dgMf) dgMf.style.width = Math.max(0, Math.min(100, Math.round(_dgMp / Math.max(1, _dgMpMax) * 100))) + '%';
      const dgMt = document.getElementById('dungeonMp'); if (dgMt) dgMt.textContent = Math.round(_dgMp) + ' / ' + Math.round(_dgMpMax);
      if (UI.updateHeroStatus) UI.updateHeroStatus();
      updateComboHud(ds.combo || 0, (ds.comboT || 0) > 0, true);
      const bb = document.getElementById('dungeonBoss'); if (bb) { const on = ds.boss && ds.boss.alive && ds.boss.state !== 'sleep'; bb.classList.toggle('on', !!on); if (ds.boss) { const bf = document.getElementById('dungeonBossFill'); if (bf) bf.style.width = Math.round(ds.boss.hp / ds.boss.maxHp * 100) + '%'; const bt = document.getElementById('dungeonBossTxt'); if (bt) bt.textContent = Math.max(0, Math.round(ds.boss.hp)) + ' / ' + Math.round(ds.boss.maxHp); } }
    }
    return;
  }
  if (app.mode === 'arcade') {
    { let _pd = app._arcPauseEl; if (!_pd) { _pd = app._arcPauseEl = document.getElementById('arcadePause'); } if (_pd && _pd.open) return; } /* v90: 일시정지 메뉴 열림 = 뒤쪽 미니게임 rAF 스킵 */
    const K = app.keys; let ix = 0, iz = 0;
    if (W.arcade && W.arcade.active === 'survival') {
      // v9.2: 터치 드래그 중에는 터치 입력을 유지! (v9.1 은 매 프레임 0으로 덮어써서 서바이벌 이동이 먹통이었음)
      if (W.arcade._touch) { const tin = W.arcade.input || { x: 0, z: 0 }; ix = tin.x || 0; iz = tin.z || 0; }
      else { const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0); const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; } W.arcadeInput(ix, iz); }
    }
    try { W.updateArcade(dt, { x: ix, z: iz }); } catch (e) { if (!app._arcErrWarned) { app._arcErrWarned = 1; try { console.warn('[arcade update guard]', e); } catch (er) {} } }
    try { if (UI.arcade && UI.arcade.updateArcadeUI) UI.arcade.updateArcadeUI(dt); } catch (e) { if (!app._arcUiErrWarned) { app._arcUiErrWarned = 1; try { console.warn('[arcade ui guard]', e); } catch (er) {} } }
    if (UI.updateEmotes) UI.updateEmotes(dt);
    return;
  }
}

/* ------------------------------------------------------------------ 로딩 & 부트 */
function setLoad(p, phase){ if(D.Front)D.Front.progress(p,phase); }
function hideLoading(){ if(D.Front)D.Front.hideLoading(); }
function bootError(e){
  console.error('[CPL boot]',e);
  if(D.Front)D.Front.fail(D.bootBlockedReason || D.saveBlockedReason || '게임을 시작하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.');
}

function boot(){
  if (app.booting || app.ready || (D.Front && D.Front.state==='error')) return; app.booting = true;
  try {
    if (D.bootBlockedReason) throw new Error(D.bootBlockedReason);
    const had = D.load(); if (D.saveBlockedReason) throw new Error(D.saveBlockedReason); if (!had) { D.ensureStarter(); D.save(); }
    D.ensureStarter();
    applySettings();
    bindUI(); initJoy(); initCanvasTouch();
    if (UI.initV92) UI.initV92();
    if (UI.initV93) UI.initV93();
    if (UI.initV94) UI.initV94();
    if (UI.initV95) UI.initV95();
    try { if (W.multiplayer && W.multiplayer.init) W.multiplayer.init(); } catch (e) {}
    setLoad(0.02, '모험 준비 중');
    W.loadAll((p) => setLoad(0.02 + p * 0.82, '월드와 캐릭터 불러오는 중')).then(() => {
      setLoad(0.86, '생활 에셋 준비 중');
      // 생활 에셋(음식 GLB) → 3D 썸네일
      const lifeReady = W.loadLifeAssets ? W.loadLifeAssets() : Promise.resolve(true);
      return lifeReady.then(() => {
        setLoad(0.9, '마을과 탐험 지역 준비 중');
        W.buildTitleScene();
        W.buildFieldScene();
        W.buildCafeScene();
        W.buildArenaScene();
        setLoad(0.94, '펫과 장비 미리보기 준비 중');
        W.renderAllPortraits();
        if (W.initLife) { try { W.initLife(); } catch (e) {} }
        W.spawnWildPets(); W.spawnPartyPets(); W.rebuildCafeFurniture();
        UI.initLabels(); UI.refreshHud(); UI.applyHudLayout();
        setMode('title'); app.started = false;
        document.body.classList.remove('boot'); document.body.classList.add('title-on');
        if(D.Front && !D.Front.ready()) return;
        app.ready = true; app.last = performance.now();
        setTimeout(() => { hideLoading(); }, 180);
        requestAnimationFrame(frame);
        console.log('[PANGPANG PET WORLD] v' + D.VERSION + ' ready · pets 24 · portraits ' + Object.keys(W.PORTRAITS).length + ' · thumbs ' + Object.keys(W._thumbs || {}).length);
      });
    }).catch(bootError);
  } catch (e) {
    bootError(e);
  }
}

/* ------------------------------------------------------------------ 검증 · 디버그 API */
window.FANTASY = {
  ready: false,
  get version(){ return D.VERSION; },
  state(){
    const g = D.game; const f = W.field;
    return {
      ready: app.ready, started: app.started, mode: app.mode, frames: app.frames, version: D.VERSION,
      saveKey: D.SAVE_KEY, saveVersion: g.version, coins: g.coins, snacks: g.snacks, treats: g.treats, evoGold: g.evoGold,
      codex: D.codexCount(), total: D.PET_TOTAL, captured: g.captured.map(c => ({ uid: c.uid, key: c.key, lvl: c.lvl, xp: c.xp, aura: c.aura })),
      party: g.party.slice(), charm: D.charm(), tips: g.tipsCollected, totalTips: g.totalTips,
      story: { step: g.story.step, done: g.story.done, cur: D.currentStory() ? D.currentStory().id : null },
      player: { x: +f.player.x.toFixed(2), z: +f.player.z.toFixed(2), y: +f.player.y.toFixed(2), speed: +(f.player.speed || 0).toFixed(2) },
      night: !!f.night, nightAmt: +f.nightAmt.toFixed(2), time: +g.time.toFixed(3), ctx: f.ctx,
      world: { bound: D.WORLD_BOUND, cam: W.camInfo ? W.camInfo() : null, guide: W.guideInfo ? W.guideInfo() : null, instTrees: f.instTrees && f.instTrees[0] ? f.instTrees[0].count : 0, instGrass: f.instGrass ? f.instGrass.count : 0 },
      wild: f.wild.map(w => ({ key: w.key, x: +w.x.toFixed(1), z: +w.z.toFixed(1), night: w.night, visible: w.pet.group.visible, bonus: !!w.bonus })),
      partyInstances: f.party.length, three: THREE.REVISION, envMap: !!W.envTex, portraits: Object.keys(W.PORTRAITS).length,
      trophies: Object.assign({}, g.trophies), cupsWon: Object.assign({}, g.cupsWon),
      arcade: { master: g.arcade.master.lv, games: { rush: g.arcade.games.rush.pity, petdoku: g.arcade.games.petdoku.pity, survival: g.arcade.games.survival.pity }, tickets: g.arcade.tickets, shards: g.arcade.shards, buffTickets: g.arcade.buffTickets, hot: D.arcadeHotInfo() },
      dungeon: { cleared: g.dungeon.cleared, bossDefeated: g.dungeon.bossDefeated, rareUnlocked: g.dungeon.rareUnlocked },
      daily: { day: g.daily.day, coinsEarned: g.daily.coinsEarned, petsNew: g.daily.petsNew, arcadeWins: g.daily.arcadeWins, receiptPending: g.daily.receiptPending },
      vip: { active: g.vip.active, served: g.vip.served },
      hero: W.heroGear ? W.heroGear() : null,
      audio: (Sfx && Sfx.status) ? Sfx.status() : null,
      gfx: { calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles, pixelRatio: W.renderer.getPixelRatio(), geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures, shadowAuto: W.field.sun && W.field.sun.shadow ? W.field.sun.shadow.autoUpdate : null },
      hud: { tl: rect('#hudTL'), tr: rect('#hudTR'), goal: rect('#codexChip'), petRing: rect('#petRing'), ctxBtn: rect('#btnContext'), bottom: rect('#hudBottom') }
    };
  },
  api: {
    start(){ const b = $('.title-start'); if (b) b.click(); return app.started; },
    startDirect(){ startGame(); return app.started; },
    enterCafe, exitCafe, enterArena, exitArena, enterArcade, exitArcade, enterDungeon, exitDungeon, descendFloor,
    startCup(cupId){ return enterArena(cupId); },
    doContext, tame(key){ return tameWild(key); },
    setPos(x, z){ W.field.player.x = x; W.field.player.z = z; W.field.cam.position.set(x, 5.8, z + 9.5); return true; },
    nearWild(key){ const w = W.field.wild.find(q => q.key === key); if (!w) return null; W.field.player.x = w.x + 1.6; W.field.player.z = w.z + 0.4; return { x: W.field.player.x, z: W.field.player.z }; },
    setTime(t){ D.game.time = t; return D.game.time; },
    jump: jumpPlayer,
    attack(){ return W.heroFieldAttack && W.heroFieldAttack(); },
    openCodex(key){ UI.openCodex(key); return true; }, closeCodex(){ UI.closeCodex(); return true; },
    openBag(){ UI.openBag(); return true; }, closeBag(){ UI.closeBag(); return true; },
    openMenu(){ UI.openMenu(); return true; }, closeMenu(){ UI.closeMenu(); return true; },
    codexInfo(){
      const cells = $$('#codexGrid .cx-cell');
      const cols = getComputedStyle($('#codexGrid')).gridTemplateColumns.split(' ').filter(Boolean).length;
      return { open: $('#codexModal').classList.contains('open'), cells: cells.length, cols, rows: Math.ceil(cells.length / Math.max(1, cols)),
        has: cells.filter(c => c.classList.contains('has')).length, locked: cells.filter(c => c.classList.contains('locked')).length,
        sil: cells.filter(c => c.querySelector('img.sil')).length,
        lockedText: cells.filter(c => c.classList.contains('locked')).slice(0, 3).map(c => c.textContent.replace(/\s+/g, ' ').trim()),
        hints: cells.filter(c => c.classList.contains('locked')).map(c => c.querySelector('.cx-meta').textContent),
        portraits: cells.filter(c => c.classList.contains('has') && (c.querySelector('img') || {}).src && c.querySelector('img').src.indexOf('data:image') === 0).length,
        milestones: $$('#codexMilestones .ms-item').map(m => ({ text: m.textContent, on: m.classList.contains('on') })),
        detail: ($('#codexDetail') || {}).textContent || '' };
    },
    arenaState(){ return Object.assign(W.arenaState(), { dom: null }); },
    captureInfo(){ return W.captureInfo(); },
    streak(){ return { streak: D.game.streak || 0, best: D.game.bestStreak || 0 }; },
    arenaRush(){ return W.arenaRush(); }, arenaHeal(){ return W.arenaHeal(); }, arenaSwap(){ return W.arenaSwap(); }, arenaDash(){ return W.arenaDash(); },
    arenaInput(x, z){ W.arena.input.x = x; W.arena.input.z = z; return true; },
    arenaDom(){
      const r = (s) => rect(s);
      return { uiShown: $('#arenaUI').classList.contains('show'), round: ($('#arenaRound') || {}).textContent || '', battle: $('#arenaBattle').classList.contains('show'), ladder: $('#arenaLadder').classList.contains('show'),
        resultShown: $('#arenaResult').classList.contains('show'), resultText: ($('#arenaResult') || {}).textContent || '',
        rush: r('#arenaRush'), dash: r('#arenaDash'), heal: r('#arenaHeal'), swap: r('#arenaSwap'), hpFills: $$('.af-hp-fill').map(e => ({ side: e.getAttribute('data-side'), w: e.style.width, idx: e.getAttribute('data-fidx') })),
        floats: $$('#arenaFxLayer .afx-float').map(e => e.textContent), tele: $$('#arenaFxLayer .afx-tele').length, combo: ($('#arenaCombo') || {}).textContent || '' };
    },
    cafeInfo(){
      const Cf = W.cafe; const c2 = $('#cafeCharm');
      return { mode: app.mode, charm: D.charm(), charmText: c2 ? c2.textContent : '', tips: D.game.tipsCollected, visitors: Cf.visitors.length, pets: Cf.pets.length, furnPlaced: Object.keys(D.game.furnSlots).length, furnMeshes: Cf.furnMeshes.length,
        cam: W.cafe.cam ? W.cafe.cam.position.toArray().map(v => +v.toFixed(2)) : null, bg: W.cafe.scene ? '#' + W.cafe.scene.background.getHexString() : null,
        room: Cf.scene ? Cf.scene.children.length : 0, feedTarget: UI.cafeTarget, furnButtons: $$('#furnBar .furn-item').length,
        tipInterval: +(5.4 / (1 + D.charm() / 50)).toFixed(2), tipVal: 2 + Math.floor(D.charm() / 20),
        camera: W.cafeCameraState ? W.cafeCameraState() : null, ai: W.cafeAIState ? W.cafeAIState() : null, petCardOn: $('#cafePetCard') && $('#cafePetCard').classList.contains('on') };
    },
    cafeSelect(uid){ return W.cafeSelect(uid); }, cafeDeselect(){ return W.cafeDeselect(); }, cafeInteract(uid, act){ return W.cafeInteract(uid, act); },
    cafeAIState(){ return W.cafeAIState ? W.cafeAIState() : null; }, cafeSpawnSkeleton(){ return !!W.cafeSpawnSkeleton(); }, cafeClearSkeleton(){ W.cafeClearSkeleton(); return true; },
    cafeEditEnter(){ W.cafeEditEnter(); return true; }, cafeEditExit(){ W.cafeEditExit(); return true; }, cafeRotate(){ return W.cafeEditRotate(); }, cafeStore(){ return W.cafeEditStore(); }, cafeMove(i){ return W.cafeMoveSelected(i); },
    cafeCam(o){ if (o) { Object.assign(W.cafeAI.cam, o); } return W.cafeCameraState(); },
    placeFurn(id){ return UI.cafeClickFurn(id); },
    feed(dishId){ return UI.feedClick(dishId); },
    setCafeTarget(uid){ UI.cafeTarget = +uid; UI.updateCafeHud(); return UI.cafeTarget; },
    grantPet(key, lvl){ const e = D.grantPet(key, { lvl: lvl || 1 }); D.save(); W.spawnWildPets(); W.spawnPartyPets(); UI.refreshHud(); return e; },
    addCoins(n){ D.game.coins += n; D.save(); UI.refreshHud(); return D.game.coins; },
    setPetLevel(uid, lvl){ const e = D.petByUid(+uid) || D.leader(); if (!e) return null; e.lvl = Math.max(1, Math.min(30, +lvl)); e.xp = 0; D.save(); UI.refreshHud(); return e.lvl; },
    giveDish(id, n){ D.game.dishes[id] = (D.game.dishes[id] || 0) + (n || 1); D.save(); UI.updateCafeHud(); return D.game.dishes[id]; },
    addSnacks(n){ D.game.snacks += (n || 1); D.save(); UI.refreshHud(); return D.game.snacks; },
    addTreats(n){ D.game.treats += (n || 1); D.save(); UI.refreshHud(); return D.game.treats; },
    addEvoGold(n){ D.game.evoGold += (n || 1); D.save(); UI.refreshHud(); return D.game.evoGold; },
    save(){ D.save(); return true; },
    resetSave(){ D.reset(); return true; },
    saveInfo(){ return { key: D.SAVE_KEY, version: D.game.version, has: !!localStorage.getItem(D.SAVE_KEY), legacy: !!localStorage.getItem('cube-pet-land-v19-save'), rawLen: (localStorage.getItem(D.SAVE_KEY) || '').length }; },
    portrait(key){ return W.portrait(key); },
    fieldInfo(){ const f = W.field; return { x: f.player.x, z: f.player.z, cam: f.cam.position.toArray().map(v => +v.toFixed(2)), camInfo: W.camInfo(), wild: f.wild.map(w => ({ key: w.key, x: +w.x.toFixed(1), z: +w.z.toFixed(1), night: w.night, vis: w.pet.group.visible, bonus: !!w.bonus })), party: f.party.map(p => p.key), labels: $$('.wild-label').filter(e => +e.style.opacity > 0.1).map(e => e.textContent), nearLabels: $$('.wild-label.near').filter(e => +e.style.opacity > 0.1).map(e => e.textContent), poiDoors: $$('.poi-label.door').map(e => e.textContent), pois: $$('.poi-label').length, ctx: f.ctx, guide: W.guideInfo ? W.guideInfo() : null, beacons: f.beacons.length, heroCls: f.hero ? f.hero.cls : null, heroAtk: W.heroGear ? W.heroGear().atk : null }; },
    cycleGuide(){ return W.cycleGuide(); }, guideInfo(){ return W.guideInfo(); }, fastTravel(id){ return W.fastTravel ? W.fastTravel(id) : null; },
    camInfo(){ return W.camInfo(); }, setCam(o){ return W.setCam(o); },
    hudLayoutInfo(){ return { ori: UI.ori(), layout: JSON.parse(JSON.stringify(D.game.hudLayout || {})), transforms: $$('.hud-drag').map(e => ({ hud: e.getAttribute('data-hud'), t: e.style.transform })), edit: UI.hudEdit.active }; },
    toastInfo(){ return $$('#toastLayer .v9-toast').map(e => e.textContent); },
    pokeInfo(){ const p = $('#poke'); return { on: !!(p && p.classList.contains('on')), title: ($('#pokeTitle') || {}).textContent || '', text: ($('#pokeText') || {}).textContent || '', img: (($('#pokeImg') || {}).src || '').slice(0, 22), name: ($('#pokeName') || {}).textContent || '' }; },
    audioProbe(){ try { return Sfx ? Object.assign({ status: Sfx.status ? Sfx.status() : null }, Sfx.audioProbe ? Sfx.audioProbe() : {}) : {}; } catch (e) { return {}; } },
    audioTest(name){ try { if (name === 'clash') return Sfx.clash({ heavy: true }); if (name === 'coin') return Sfx.coin(); if (name === 'win') return Sfx.victory(); if (name === 'fight') return Sfx.annFight(); if (name === 'cheer') return Sfx.grito && Sfx.grito(1); if (name === 'gem') return Sfx.gemChime && Sfx.gemChime(3); if (name === 'jingle') return Sfx.jingleWin && Sfx.jingleWin(); if (name === 'casino') return Sfx.casinoWin && Sfx.casinoWin(3); return false; } catch (e) { return false; } },
    uiOverlapAudit(){
      const sels = ['#hudTL', '#hudTR', '#hudBottom', '#btnArcade', '#btnArena', '#btnCafe', '#btnBag', '#btnMenu', '#petRing', '#codexChip', '#mapBtn', '#chatBtn', '#zoneChip', '#btnContext', '#btnJump', '#toastLayer'];
      const rs = sels.map(s => ({ s, r: rect(s) })).filter(x => x.r); const hits = [];
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i], b = rs[j];
        if (a.s.indexOf('hud') >= 0 || b.s.indexOf('hud') >= 0 || a.s === '#toastLayer' || b.s === '#toastLayer') continue;
        if (!(a.r.r <= b.r.x || a.r.x >= b.r.r || a.r.b <= b.r.y || a.r.y >= b.r.b)) hits.push(a.s + ' x ' + b.s);
      }
      return { hits, rects: rs };
    },
    /* ---- v9.1 오락실 · 던전 · 시장 · AI · 모험가 ---- */
    arcadeStart(game, stage, opts){ return enterArcade(game, stage || 1, opts || {}); },
    arcadeQuit(toHub){ return exitArcade(!!toHub); },
    arcadeState(){ return W.arcadeState ? W.arcadeState() : null; },
    sakugaState(){ const S = window.CPL && window.CPL.Sakuga; return S ? { active: S.effect.length, plays: S.plays, loadedSheets: S.loadedSheets, total: S.total, ids: S.effect.map(function(e){ return e.id; }) } : null; },
    arcadeHud(){ return W.arcadeHud ? W.arcadeHud() : null; },
    arcadeDraftPick(i){ return W.arcadeDraftPick(i); },
    arcadeChestSpin(){ return W.arcadeChestSpin(); }, arcadeChestClose(){ if (UI.arcade && UI.arcade.svChestClose) UI.arcade.svChestClose(); return true; },
    arcadeSurvivalContinue(choice){ return W.arcadeSurvivalContinue(choice); },
    arcadePointerDrag(dx, dy){ return W.arcadePointerDrag(dx, dy); },
    arcadeInput(x, z){ return W.arcadeInput(x, z); },
    pdTap(r, c, action){ return W.arcadePetdokuTap(r, c, action || 'x'); }, pdHint(){ return W.arcadePetdokuHint(); }, pdReset(){ return W.arcadePetdokuReset(); },
    pdSolution(stage){ return D.petdokuPuzzle(stage); },
    arcadeHotForce(v){ D.game.arcade.hotForce = v; D.save(); return D.arcadeHotInfo(); },
    arcadeBuyUpgrade(id){ const r = W.arcadeBuyUpgrade && W.arcadeBuyUpgrade(id); if (UI.arcade && UI.arcade.renderHub) UI.arcade.renderHub(); UI.refreshHud(); return r; },
    arcadeRefundUpgrades(){ const r = W.arcadeRefundUpgrades && W.arcadeRefundUpgrades(); if (UI.arcade && UI.arcade.renderHub) UI.arcade.renderHub(); UI.refreshHud(); return r; },
    addSurvivalGold(n){ D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + (n || 0); D.save(); UI.refreshHud(); return D.game.arcade.survivalGold; },
    svUpgrades(){ return Object.assign({}, D.game.arcade.svUpgrades || {}); },
    arcadeHot(){ return D.arcadeHotInfo(); },
    dungeonState(){ return W.dungeonState ? W.dungeonState() : null; },
    dungeonTeleport(i){ return W.dungeonTeleport ? W.dungeonTeleport(i) : null; },
    dungeonHitBoss(n){ return W.dungeonHitBoss ? W.dungeonHitBoss(n) : null; },
    heroGear(){ return W.heroGear ? W.heroGear() : null; },
    setHeroClass(cls){ const ok = W.setHeroClass && W.setHeroClass(cls); UI.refreshHud(); return ok; },
    heroGearUp(n){ return W.heroGearUp ? W.heroGearUp(n) : null; },
    heroThumbs(){ return Object.keys(W._thumbs || {}); },
    openShop(tab, sort){ if (W.openShop) W.openShop(tab, sort); return true; }, closeShop(){ if (W.closeShop) W.closeShop(); return true; },
    shopState(){ const t = W._thumbs || {}; return { open: $('#shopModal').classList.contains('open'), furnThumbs: Object.keys(t).filter(k => k.indexOf('furn:') === 0).length, dishThumbs: Object.keys(t).filter(k => k.indexOf('dish:') === 0).length, gearThumbs: Object.keys(t).filter(k => k.indexOf('gear:') === 0).length, cards: $$('#shopBody .shop-card').length, tabs: $$('#shopBody .shop-tab').map(e => e.textContent) }; },
    marketPrice(kind, id){ return W.market.info(kind, id); },
    sellNPC(kind, id){ const r = W.market.sellNPC(kind, id); if (W.renderShop) W.renderShop(); UI.refreshHud(); return r; },
    listFlea(kind, id, price){ const r = W.market.list(kind, id, price); if (W.renderShop) W.renderShop(); return r; },
    cancelFlea(lid){ return W.market.cancel(lid); }, npcBuyTick(){ return W.market.npcTick(); },
    marketState(){ const g = D.game.market; return { resaleRack: g.resaleRack.length, listings: g.listings.length, fluctDay: g.fluctDay, npcBought: g.npcBought }; },
    forceVip(){ const v = UI.maybeStartVip && UI.maybeStartVip(true); if (UI.updateVipPanel) UI.updateVipPanel(); return v; },
    vipServe(){ return UI.vipServeClick ? UI.vipServeClick() : null; },
    dayReceiptShow(){ const s = D.game.daily.pendingSummary || D.dailySummary(); if (UI.arcade && UI.arcade.showDayReceipt) UI.arcade.showDayReceipt(s); return s; },
    newDay(){ return D.onNewDay(); },
    questGuideState(){ return { guide: W.guideInfo && W.guideInfo(), zone: UI.arcade && UI.arcade.zoneInfo ? UI.arcade.zoneInfo() : null, zoneChip: ($('#zoneChip') || {}).textContent || '', questText: ($('#questText') || {}).textContent || '', questLines: (() => { const el = $('#questText'); if (!el) return 0; const cs = getComputedStyle(el); return Math.round(el.getBoundingClientRect().height / (parseFloat(cs.lineHeight) || 18)); })() }; },
    worldMapOpen(){ UI.arcade && UI.arcade.openWorldMap && UI.arcade.openWorldMap(); return true; }, worldMapClose(){ UI.arcade && UI.arcade.closeWorldMap && UI.arcade.closeWorldMap(); return true; },
    chatOpen(){ UI.arcade && UI.arcade.openChat && UI.arcade.openChat(); return true; }, chatClose(){ UI.arcade && UI.arcade.closeChat && UI.arcade.closeChat(); return true; }, chatSend(text){ return UI.arcade && UI.arcade.sendChat(text); },
    chatState(){ const log = $('#chatLog'); return { open: $('#chatDrawer').classList.contains('open'), messages: log ? log.children.length : 0, focused: document.activeElement === $('#chatInput') }; },
    mpState(){ const m = W.multiplayer || {}; return { available: !!m.available, status: m.status, code: m.code, conns: m.conns ? m.conns.length : 0, peers: m.peers ? Object.keys(m.peers).length : 0, err: m.err || null }; },
    mpHost(){ return W.multiplayer && W.multiplayer.host ? W.multiplayer.host() : null; }, mpJoin(code){ return W.multiplayer && W.multiplayer.join ? W.multiplayer.join(code) : null; }, mpLeave(){ if (W.multiplayer) W.multiplayer.reset(); return true; },
    openHeroPicker(){ UI.arcade && UI.arcade.openHeroPicker && UI.arcade.openHeroPicker(); return true; }, closeHeroPicker(){ UI.arcade && UI.arcade.closeHeroPicker && UI.arcade.closeHeroPicker(); return true; },
    heroPickerState(){ return { open: $('#heroModal').classList.contains('open'), cards: $$('#heroModalBody .hero-card').map(e => ({ cls: e.getAttribute('data-hero-pick'), on: e.classList.contains('on'), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) })) }; },
    setGraphics(q){ D.game.settings.gfxMode = q; if (W.setQuality) W.setQuality(q); D.game.settings.graphics = W.quality || 'mid'; D.save(); return { mode: W.qualityMode, tier: W.quality, pr: W.renderer.getPixelRatio(), shadow: W.renderer.shadowMap.enabled }; },
    menuState(){ const mb = $('#menuBody'); return { open: $('#menuModal').classList.contains('open'), text: mb ? mb.textContent.replace(/\s+/g, ' ').trim().slice(0, 600) : '', sliders: mb ? $$('input[type=range]').length : 0, toggles: mb ? $$('.mbtn.toggle').map(e => ({ id: e.id, on: e.classList.contains('on'), text: e.textContent })) : [] }; },
    emoteTest(kind){ if (W.field && W.field.cam && UI.emoteAt) { const p = W.field.player; UI.emoteAt(kind || 'exclamation', p.x, 2.0, p.z, W.field.cam, 1.5); } return (UI._emotes || []).length; },
    emoteCount(){ return (UI._emotes || []).length; },
    memoryInfo(){ return { geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures, calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles }; },
    sceneSwitchCycle(){ // 10× 씬 전환 메모리 누수 테스트용: 필드→카페→결투장→필드 반복
      const out = []; for (let i = 0; i < 3; i++) { enterCafe(); exitCafe(); enterArena('bronze'); W.arenaClear(); UI.closeArenaUI(); setMode('field'); W.spawnPartyPets(); W.spawnWildPets(); out.push(W.renderer.info.memory.geometries); } return { geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures }; },
    memSample(){ return { geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures }; }
  }
};
if (window.__CPL_V92_API) Object.assign(window.FANTASY.api, window.__CPL_V92_API);
window.FANTASY.api.startCup = enterArena;
window.FANTASY.api.creator = window.FANTASY.api.creator || {};
window.FANTASY.api.startNewFlow = function(){ startGame(); return app.started; };
function rect(s){ const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return null; return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }
function bootReady(){ window.FANTASY.ready = app.ready; setTimeout(bootReady, 50); }

window.addEventListener('DOMContentLoaded', () => { boot(); setTimeout(bootReady, 300); });
if (document.readyState === 'interactive' || document.readyState === 'complete') setTimeout(() => { if (app.mode === 'boot') boot(); }, 0);
setInterval(() => { try { window.FANTASY.ready = app.ready; } catch (e) {} }, 200);

})(window.CPL);
