/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.0 — 부트 · 입력 · 모드 전환 · 메인 루프 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const Sfx = window.GameAudio;
const app = D.app = { mode: 'boot', frames: 0, started: false, t: 0, last: 0, ready: false, joy: { x: 0, z: 0 }, keys: {}, hudShown: false };

function setMode(m){
  app.mode = m;
  document.body.classList.toggle('mode-title', m === 'title');
  document.body.classList.toggle('mode-field', m === 'field');
  document.body.classList.toggle('mode-cafe', m === 'cafe');
  document.body.classList.toggle('mode-arena', m === 'arena');
}
function sfxClick(){ try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.click && Sfx.click(); } catch (e) {} }
function applySettings(){
  const s = D.game.settings;
  try { Sfx && Sfx.setMuted && Sfx.setMuted(!!s.muted); Sfx && Sfx.setVolumes && Sfx.setVolumes({ bgm: s.bgm, sfx: s.sfx, voice: s.sfx }); } catch (e) {}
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
function startGame(){
  if (app.started) return;
  app.started = true;
  D.ensureStarter();
  const ts = $('#titleScr'); if (ts) ts.classList.add('done');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  setMode('field');
  W.field.player.x = 0; W.field.player.z = 5.6; W.field.player.y = 0; W.field.player.vy = 0; W.field.player.facing = Math.PI;
  W.field.cam.position.set(0, 4.0, 11.4);
  W.spawnWildPets(); W.spawnPartyPets();
  UI.refreshHud(); UI.applyHudLayout();
  try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.startTitle && Sfx.startTitle(); } catch (e) {}
  const st = D.currentStory(); const lead = D.leader();
  if (st) setTimeout(() => { if (app.mode === 'field') UI.poke({ key: lead ? lead.key : 'dog', title: st.title, text: st.say }); }, 480);
  D.save();
}

/* ------------------------------------------------------------------ 필드 상호작용 */
function tameWild(key){
  const g = D.game; const w = W.field.wild.find(x => x.key === key); if (!w) return { ok: false };
  if (W.field.capture) return { ok: false, reason: 'busy' };
  if (g.snacks <= 0) { UI.toast('간식이 부족해요! 카페 팁이나 결투장 보상으로 모아 보세요.', 'warn'); return { ok: false, reason: 'snack' }; }
  g.snacks -= 1; D.save(); UI.refreshHud();
  const ok = W.startCapture(key);
  if (!ok) { g.snacks += 1; D.save(); UI.refreshHud(); return { ok: false, reason: 'start' }; }
  UI.toast('간식을 던졌다! 흔들… 흔들…', 'good');
  return { ok: true, started: true, key };
}
/* 흔들… 흔들… 팡! 포획 완료 */
W.onCaptureDone = function(key, x, z){
  const g = D.game;
  const ent = D.grantPet(key); g.tamed = (g.tamed || 0) + 1; D.save();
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
  return null;
}

/* ------------------------------------------------------------------ 카페 */
function enterCafe(){
  if (app.mode === 'cafe') return;
  D.checkCharmGrants();
  W.rebuildCafeFurniture(); W.spawnCafePets();
  setMode('cafe'); UI.enterCafeUI();
  try { Sfx && Sfx.door && Sfx.door(); } catch (e) {}
}
function exitCafe(){
  if (app.mode !== 'cafe') return;
  setMode('field'); UI.exitCafeUI(); W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  try { Sfx && Sfx.door && Sfx.door(); } catch (e) {}
  setTimeout(showPendingPoke, 350);
}

/* ------------------------------------------------------------------ 결투장 */
function enterArena(cupId){
  if (app.mode === 'field') setMode('arena');
  if (app.mode !== 'arena') return;
  if (cupId) {
    const r = W.arenaStart(cupId);
    if (!r.ok) { UI.toast(r.reason === 'locked' ? '도감 12/24를 모으면 마스터 컵이 열려요!' : r.reason === 'nopet' ? '먼저 광장에서 첫 친구를 만들어요!' : '지금은 도전할 수 없어요.', 'warn'); if (!W.arena.cup) UI.openLadder(); return r; }
    app._arenaShown = 'battle'; app._arenaResShown = null;
    UI.showArenaBattle();
    return r;
  }
  W.arenaClear();
  UI.openLadder();
  return { ok: true };
}
function exitArena(){
  W.arenaClear(); UI.closeArenaUI(); setMode('field'); W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  app._arenaShown = null; app._arenaResShown = null;
  setTimeout(showPendingPoke, 350);
}
function showPendingPoke(){
  if (!D.pendingPoke) return;
  const p = D.pendingPoke; D.pendingPoke = null;
  UI.poke(p);
}
W.onArenaEnd(function(res){
  UI.refreshHud();
  if (res && res.win && res.storyAdvanced) {
    const next = D.currentStory(); const lead = D.leader();
    if (next) D.pendingPoke = { key: lead ? lead.key : 'dog', title: next.title, text: next.say };
  }
});
W.onTip = function(){ UI.refreshHud(); };

/* ------------------------------------------------------------------ 조이스틱 · 키보드 */
function initJoy(){
  const zone = $('#joyZone'), base = $('#joyBase'), knob = $('#joyKnob');
  if (!zone || !base || !knob) return;
  let pid = null, cx = 0, cy = 0; const R = 52;
  const rest = () => {
    const w = window.innerWidth, h = window.innerHeight;
    base.classList.remove('on');
    base.style.left = Math.round(64 + R) + 'px'; base.style.top = Math.round(h - (h < 500 ? 86 : 128)) + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
  };
  rest(); window.addEventListener('resize', () => { if (pid == null) rest(); });
  zone.addEventListener('pointerdown', (e) => {
    if (app.mode !== 'field' || pid != null) return;
    pid = e.pointerId; cx = e.clientX; cy = e.clientY;
    base.classList.add('on'); base.style.left = cx + 'px'; base.style.top = cy + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
    try { zone.setPointerCapture(pid); } catch (er) {}
    e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const len = Math.hypot(dx, dy);
    const k = Math.min(1, len / R);
    if (len > 0.001) { app.joy.x = dx / len * k; app.joy.z = dy / len * k; } else { app.joy.x = 0; app.joy.z = 0; }
    knob.style.transform = 'translate(-50%,-50%) translate(' + (dx / Math.max(1, len) * Math.min(len, R)).toFixed(1) + 'px,' + (dy / Math.max(1, len) * Math.min(len, R)).toFixed(1) + 'px)';
    e.preventDefault();
  });
  const up = (e) => { if (pid == null || (e && e.pointerId != null && e.pointerId !== pid)) return; pid = null; app.joy.x = 0; app.joy.z = 0; rest(); };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up); zone.addEventListener('lostpointercapture', up);
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    app.keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); jumpPlayer(); }
    if (e.code === 'KeyE') doContext();
    if (e.code === 'Escape') { if (UI.hudEdit.active) UI.exitHudEdit(); UI.confirmResetClose(); UI.closeCodex(); UI.closeBag(); UI.closeMenu(); UI.closePoke(); }
  });
  window.addEventListener('keyup', (e) => { app.keys[e.code] = false; });
}
function jumpPlayer(){
  const p = W.field.player;
  if (app.mode !== 'field' || p.jumping) return;
  p.jumping = true; p.vy = 6.6;
  try { Sfx && Sfx.jump && Sfx.jump(); } catch (e) {}
}

/* ------------------------------------------------------------------ 이벤트 바인딩 */
function bindUI(){
  $('#btnStart').addEventListener('click', (e) => { e.preventDefault(); sfxClick(); startGame(); });
  $('#btnStart').addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { e.preventDefault(); startGame(); } });
  $('#titleMusic').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleMute(); });

  $('#codexChip').addEventListener('click', () => { sfxClick(); UI.openCodex(); });
  $('#mapBtn').addEventListener('click', () => { sfxClick(); if (D.app.mode === 'field') UI.toast('미니맵 · 노란 점 = 야생 친구 · 주황 = 내 카페 · 원형 = 결투장'); });
  $('#petRing').addEventListener('click', () => { sfxClick(); const l = D.leader(); UI.openCodex(l ? l.key : null); });
  $('#btnArena').addEventListener('click', () => { sfxClick(); if (app.mode === 'field') enterArena(null); });
  $('#btnCafe').addEventListener('click', () => { sfxClick(); if (app.mode === 'field') enterCafe(); });
  $('#btnBag').addEventListener('click', () => { sfxClick(); UI.openBag(); });
  $('#btnMenu').addEventListener('click', () => { sfxClick(); UI.openMenu(); });
  $('#btnJump').addEventListener('pointerdown', (e) => { e.preventDefault(); jumpPlayer(); });
  $('#btnContext').addEventListener('pointerdown', (e) => { e.preventDefault(); sfxClick(); doContext(); });

  // 말풍선
  $('#pokeNext').addEventListener('click', () => { sfxClick(); UI.closePoke(); });

  // 모달 공통 닫기
  $('#codexClose').addEventListener('click', () => { sfxClick(); UI.closeCodex(); });
  $('#bagClose').addEventListener('click', () => { sfxClick(); UI.closeBag(); });
  $('#menuClose').addEventListener('click', () => { sfxClick(); UI.closeMenu(); });
  $$('.v9-modal').forEach(m => m.addEventListener('pointerdown', (e) => { if (e.target === m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } }));

  // 도감
  $('#codexGrid').addEventListener('click', (e) => { const c = e.target.closest('.cx-cell'); if (c) UI.codexClick(c.getAttribute('data-key')); });
  $('#codexDetail').addEventListener('click', (e) => {
    const g = D.game; const ent = g.captured.find(c => c.key === UI.codexSel); if (!ent) return;
    if (e.target.closest('#cdLeader')) { D.setLeader(ent.uid); sfxClick(); UI.toast('「' + D.PETS[ent.key].ko + '」가 대표 펫이 되었어요!', 'good'); }
    else if (e.target.closest('#cdParty')) { const ok = D.toggleParty(ent.uid); if (!ok && !g.party.includes(ent.uid)) UI.toast('파티는 최대 3마리까지예요.', 'warn'); sfxClick(); }
    else if (e.target.closest('#cdTreat')) { const r = D.useTreat(ent.uid); if (r.ok) { sfxClick(); const ev = r.evo || {}; if (ev.lvTierUp || ev.moveUnlocked) { UI.evoFlash(); UI.toast('진화! 「' + D.PETS[ent.key].ko + '」 Lv.' + r.lvl + (ev.moveUnlocked ? ' · 필살기 「' + ev.moveName + '」 해금!' : ' · 성장!'), 'good'); D.advanceStory('cafe'); try { Sfx && Sfx.forgeSuccess && Sfx.forgeSuccess(); } catch (er) {} } else UI.toast('진화 사탕 냠냠! 「' + D.PETS[ent.key].ko + '」 Lv.' + r.lvl + '!', 'good'); } else UI.toast('진화 사탕이 부족해요.', 'warn'); }
    UI.refreshHud(); UI.renderCodex(); if (app.mode === 'field') W.spawnPartyPets();
  });

  // 가방
  $('#bagBody').addEventListener('click', (e) => { const b = e.target.closest('[data-bag-party]'); if (!b) return; const uid = +b.getAttribute('data-bag-party'); const ok = D.toggleParty(uid); if (!ok) UI.toast('파티는 최대 3마리까지예요.', 'warn'); sfxClick(); UI.renderBag(); UI.refreshHud(); if (app.mode === 'field') W.spawnPartyPets(); });

  // 설정
  $('#menuBody').addEventListener('click', (e) => {
    if (e.target.closest('#optMute')) { toggleMute(); UI.renderMenu(); }
    else if (e.target.closest('#optHudReset')) { UI.resetHudLayout(); sfxClick(); }
    else if (e.target.closest('#optReset')) { sfxClick(); UI.confirmResetOpen(); }
  });
  $('#resetNo').addEventListener('click', () => { sfxClick(); UI.confirmResetClose(); });
  $('#resetYes').addEventListener('click', () => { try { Sfx && Sfx.click && Sfx.click(); } catch (e) {} D.reset(); location.reload(); });

  // HUD 편집
  $('#hudEditDone').addEventListener('click', () => { sfxClick(); UI.exitHudEdit(); });
  $('#hudEditReset').addEventListener('click', () => { sfxClick(); UI.resetHudLayout(); });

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
  $('#arenaExit').addEventListener('click', () => { sfxClick(); exitArena(); });
  $('#arenaRush').addEventListener('click', () => { if (W.arenaRush()) sfxClick(); });
  $('#arenaHeal').addEventListener('click', () => { if (W.arenaHeal()) sfxClick(); });
  $('#arenaSwap').addEventListener('click', () => { if (W.arenaSwap()) { UI.renderArenaBattle(true); sfxClick(); } });
  $('#arenaResult').addEventListener('click', (e) => {
    const again = e.target.closest('#arenaAgain'); const back = e.target.closest('#arenaBack');
    if (again) { sfxClick(); const cup = W.arena.result ? W.arena.result.cup : null; $('#arenaResult').classList.remove('show'); W.arenaClear(); if (cup) enterArena(cup); else UI.openLadder(); }
    else if (back) { sfxClick(); exitArena(); }
  });
  // 결투장 VS 스킵 (탭하면 바로 전투)
  $('#arenaBattle').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (W.arena.state === 'vs' && W.arena.vsT > 0.15) W.arena.vsT = 0.15; });

  UI.initHudDrag();
}

/* ------------------------------------------------------------------ 프레임 루프 */
function frame(ts){
  requestAnimationFrame(frame);
  const now = (typeof ts === 'number' && ts > 0) ? ts : performance.now();
  let dt = (now - app.last) / 1000; app.last = now;
  if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
  app.frames++; app.t += dt;
  if (app.mode === 'title') {
    W.updateTitle(dt);
    W.renderer.render(W.title.scene, W.title.cam);
    return;
  }
  if (app.mode === 'field') {
    let ix = app.joy.x, iz = app.joy.z;
    const K = app.keys;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    W.updateField(dt, { x: ix, z: iz });
    W.renderer.render(W.field.scene, W.field.cam);
    UI.updateLabels(); UI.updateContextLabel();
    app._mmT = (app._mmT || 0) - dt;
    if (app._mmT <= 0) { app._mmT = 0.12; const c = document.getElementById('minimap'); if (c) W.drawMinimap(c.getContext('2d'), 192); }
    return;
  }
  if (app.mode === 'cafe') {
    W.updateCafe(dt);
    W.renderer.render(W.cafe.scene, W.cafe.cam);
    app._cafeT = (app._cafeT || 0) - dt;
    if (app._cafeT <= 0) { app._cafeT = 0.25; UI.updateCafeHud(); UI.refreshHud(); }
    return;
  }
  if (app.mode === 'arena') {
    W.updateArena(dt);
    W.renderer.render(W.arena.scene, W.arena.cam);
    const st = W.arena.state;
    if (st === 'fight' || st === 'vs') {
      if (app._arenaShown !== 'battle') { app._arenaShown = 'battle'; UI.showArenaBattle(); }
      UI.renderArenaBattle(false);
    }
    if ((st === 'win' || st === 'lose') && W.arena.result && app._arenaResShown !== W.arena.result) {
      app._arenaResShown = W.arena.result;
      UI.showArenaResult(W.arena.result, W.arenaState());
    }
    return;
  }
}

/* ------------------------------------------------------------------ 로딩 & 부트 */
function setLoad(p){
  const fill = $('#loadFill'); if (fill) fill.style.width = Math.round(p * 100) + '%';
  const sub = $('#loadSub'); if (sub) sub.textContent = '불러오는 중… ' + Math.round(p * 100) + '%';
}
function hideLoading(){
  const l = $('#loading'); if (l) l.classList.add('done');
}

function boot(){
  try {
    const had = D.load(); if (!had) { D.ensureStarter(); D.save(); }
    D.ensureStarter();
    applySettings();
    bindUI(); initJoy();
    setLoad(0.02);
    W.loadAll((p) => setLoad(0.02 + p * 0.86)).then(() => {
      setLoad(0.9);
      W.buildTitleScene();
      W.buildFieldScene();
      W.buildCafeScene();
      W.buildArenaScene();
      setLoad(0.94);
      // 실제 3D 스냅샷 초상화 24종
      W.renderAllPortraits();
      W.spawnWildPets(); W.spawnPartyPets(); W.rebuildCafeFurniture();
      UI.initLabels(); UI.refreshHud(); UI.applyHudLayout();
      setLoad(1);
      setMode('title'); app.started = false;
      document.body.classList.remove('boot'); document.body.classList.add('title-on');
      setTimeout(() => { hideLoading(); }, 180);
      app.ready = true; app.last = performance.now();
      requestAnimationFrame(frame);
      console.log('[CUBE PET LAND] v' + D.VERSION + ' ready · pets 24 · portraits ' + Object.keys(W.PORTRAITS).length);
    });
  } catch (e) {
    console.error('[CPL boot]', e);
    const sub = $('#loadSub'); if (sub) sub.textContent = '시작 중 문제가 생겼어요: ' + (e && e.message ? e.message : e);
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
      saveKey: D.SAVE_KEY, saveVersion: g.version, coins: g.coins, snacks: g.snacks, treats: g.treats,
      codex: D.codexCount(), total: D.PET_TOTAL, captured: g.captured.map(c => ({ uid: c.uid, key: c.key, lvl: c.lvl, xp: c.xp, aura: c.aura })),
      party: g.party.slice(), charm: D.charm(), tips: g.tipsCollected, totalTips: g.totalTips,
      story: { step: g.story.step, done: g.story.done, cur: D.currentStory() ? D.currentStory().id : null },
      player: { x: +f.player.x.toFixed(2), z: +f.player.z.toFixed(2), y: +f.player.y.toFixed(2) },
      night: !!f.night, nightAmt: +f.nightAmt.toFixed(2), time: +g.time.toFixed(3), ctx: f.ctx,
      wild: f.wild.map(w => ({ key: w.key, x: w.x, z: w.z, night: w.night, visible: w.pet.group.visible })),
      partyInstances: f.party.length, three: THREE.REVISION, envMap: !!W.envTex, portraits: Object.keys(W.PORTRAITS).length,
      trophies: Object.assign({}, g.trophies), cupsWon: Object.assign({}, g.cupsWon),
      audio: (Sfx && Sfx.status) ? Sfx.status() : null, gfx: { calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles },
      hud: { tl: rect('#hudTL'), tr: rect('#hudTR'), goal: rect('#codexChip'), petRing: rect('#petRing'), ctxBtn: rect('#btnContext'), bottom: rect('#hudBottom') }
    };
  },
  api: {
    start(){ const b = $('.title-start'); if (b) b.click(); return app.started; },
    startDirect(){ startGame(); return app.started; },
    enterCafe, exitCafe, enterArena, exitArena,
    startCup(cupId){ return enterArena(cupId); },
    doContext, tame(key){ return tameWild(key); },
    setPos(x, z){ W.field.player.x = x; W.field.player.z = z; W.field.cam.position.set(x, 4.0, z + 5.8); return true; },
    nearWild(key){ const w = W.field.wild.find(q => q.key === key); if (!w) return null; W.field.player.x = w.x + 1.6; W.field.player.z = w.z + 0.4; return { x: W.field.player.x, z: W.field.player.z }; },
    setTime(t){ D.game.time = t; return D.game.time; },
    jump: jumpPlayer,
    openCodex(key){ UI.openCodex(key); return true; }, closeCodex(){ UI.closeCodex(); return true; },
    openBag(){ UI.openBag(); return true; }, closeBag(){ UI.closeBag(); return true; },
    openMenu(){ UI.openMenu(); return true; }, closeMenu(){ UI.closeMenu(); return true; },
    codexInfo(){
      const cells = $$('#codexGrid .cx-cell');
      const cols = getComputedStyle($('#codexGrid')).gridTemplateColumns.split(' ').filter(Boolean).length;
      return { open: $('#codexModal').classList.contains('open'), cells: cells.length, cols, rows: Math.ceil(cells.length / Math.max(1, cols)),
        has: cells.filter(c => c.classList.contains('has')).length, locked: cells.filter(c => c.classList.contains('locked')).length,
        sil: cells.filter(c => c.querySelector('img.sil')).length,
        hints: cells.filter(c => c.classList.contains('locked')).map(c => c.querySelector('.cx-meta').textContent),
        portraits: cells.filter(c => c.classList.contains('has') && (c.querySelector('img') || {}).src && c.querySelector('img').src.indexOf('data:image') === 0).length,
        milestones: $$('#codexMilestones .ms-item').map(m => ({ text: m.textContent, on: m.classList.contains('on') })),
        detail: ($('#codexDetail') || {}).textContent || '' };
    },
    arenaState(){ return Object.assign(W.arenaState(), { dom: null }); },
    captureInfo(){ return W.captureInfo(); },
    streak(){ return { streak: D.game.streak || 0, best: D.game.bestStreak || 0 }; },
    arenaRush(){ return W.arenaRush(); }, arenaHeal(){ return W.arenaHeal(); }, arenaSwap(){ return W.arenaSwap(); },
    arenaDom(){
      const r = (s) => rect(s);
      return { uiShown: $('#arenaUI').classList.contains('show'), round: ($('#arenaRound') || {}).textContent || '', battle: $('#arenaBattle').classList.contains('show'), ladder: $('#arenaLadder').classList.contains('show'),
        resultShown: $('#arenaResult').classList.contains('show'), resultText: ($('#arenaResult') || {}).textContent || '',
        rush: r('#arenaRush'), heal: r('#arenaHeal'), swap: r('#arenaSwap'), hpFills: $$('.af-hp-fill').map(e => ({ side: e.getAttribute('data-side'), w: e.style.width, idx: e.getAttribute('data-fidx') })) };
    },
    cafeInfo(){
      const Cf = W.cafe; const c2 = $('#cafeCharm');
      return { mode: app.mode, charm: D.charm(), charmText: c2 ? c2.textContent : '', tips: D.game.tipsCollected, visitors: Cf.visitors.length, pets: Cf.pets.length, furnPlaced: Object.keys(D.game.furnSlots).length, furnMeshes: Cf.furnMeshes.length,
        cam: W.cafe.cam ? W.cafe.cam.position.toArray().map(v => +v.toFixed(2)) : null, bg: W.cafe.scene ? '#' + W.cafe.scene.background.getHexString() : null,
        room: Cf.scene ? Cf.scene.children.length : 0, feedTarget: UI.cafeTarget, furnButtons: $$('#furnBar .furn-item').length,
        tipInterval: +(5.4 / (1 + D.charm() / 50)).toFixed(2), tipVal: 2 + Math.floor(D.charm() / 20) };
    },
    placeFurn(id){ return UI.cafeClickFurn(id); },
    feed(dishId){ return UI.feedClick(dishId); },
    setCafeTarget(uid){ UI.cafeTarget = +uid; UI.updateCafeHud(); return UI.cafeTarget; },
    grantPet(key, lvl){ const e = D.grantPet(key, { lvl: lvl || 1 }); D.save(); W.spawnWildPets(); W.spawnPartyPets(); UI.refreshHud(); return e; },
    addCoins(n){ D.game.coins += n; D.save(); UI.refreshHud(); return D.game.coins; },
    setPetLevel(uid, lvl){ const e = D.petByUid(+uid) || D.leader(); if (!e) return null; e.lvl = Math.max(1, Math.min(30, +lvl)); e.xp = 0; D.save(); UI.refreshHud(); return e.lvl; },
    giveDish(id, n){ D.game.dishes[id] = (D.game.dishes[id] || 0) + (n || 1); D.save(); UI.updateCafeHud(); return D.game.dishes[id]; },
    addSnacks(n){ D.game.snacks += (n || 1); D.save(); UI.refreshHud(); return D.game.snacks; },
    save(){ D.save(); return true; },
    resetSave(){ D.reset(); return true; },
    saveInfo(){ return { key: D.SAVE_KEY, version: D.game.version, has: !!localStorage.getItem(D.SAVE_KEY), hudPortrait: localStorage.getItem('cube-pet-land-v19-hud-portrait'), hudLandscape: localStorage.getItem('cube-pet-land-v19-hud-landscape'), rawLen: (localStorage.getItem(D.SAVE_KEY) || '').length }; },
    portrait(key){ return W.portrait(key); },
    fieldInfo(){ const f = W.field; return { x: f.player.x, z: f.player.z, cam: f.cam.position.toArray().map(v => +v.toFixed(2)), wild: f.wild.map(w => ({ key: w.key, x: w.x, z: w.z, night: w.night, vis: w.pet.group.visible })), party: f.party.map(p => p.key), labels: $$('.wild-label').filter(e => e.style.opacity !== '0').length, pois: $$('.poi-label').length, ctx: f.ctx }; },
    hudLayoutInfo(){ return { ori: UI.ori(), layout: JSON.parse(JSON.stringify(D.game.hudLayout || {})), transforms: $$('.hud-drag').map(e => ({ hud: e.getAttribute('data-hud'), t: e.style.transform })), edit: UI.hudEdit.active }; },
    toastInfo(){ return $$('#toastLayer .v9-toast').map(e => e.textContent); },
    pokeInfo(){ const p = $('#poke'); return { on: !!(p && p.classList.contains('on')), title: ($('#pokeTitle') || {}).textContent || '', text: ($('#pokeText') || {}).textContent || '', img: (($('#pokeImg') || {}).src || '').slice(0, 22), name: ($('#pokeName') || {}).textContent || '' }; },
    audioProbe(){ try { return Sfx ? Object.assign({ status: Sfx.status ? Sfx.status() : null }, Sfx.audioProbe ? Sfx.audioProbe() : {}) : {}; } catch (e) { return {}; } },
    audioTest(name){ try { if (name === 'clash') return Sfx.clash({ heavy: true }); if (name === 'coin') return Sfx.coin(); if (name === 'win') return Sfx.victory(); if (name === 'fight') return Sfx.annFight(); if (name === 'cheer') return Sfx.grito && Sfx.grito(1); if (name === 'voice') return Sfx.voice && Sfx.voice('attack', { chance: 1, gap: 0 }); return false; } catch (e) { return false; } },
    uiOverlapAudit(){
      const sels = ['#hudTL', '#hudTR', '#hudBottom', '#btnArena', '#btnCafe', '#btnBag', '#btnMenu', '#petRing', '#codexChip', '#mapBtn', '#btnContext', '#btnJump', '#toastLayer'];
      const rs = sels.map(s => ({ s, r: rect(s) })).filter(x => x.r);
      const hits = [];
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i], b = rs[j]; if (a.s === '#hudTL' || b.s === '#hudTL') { /* 그룹 컨테이너는 자식 포함 */ }
        if (a.s.indexOf('hud') >= 0 || b.s.indexOf('hud') >= 0 || a.s === '#toastLayer' || b.s === '#toastLayer') continue;
        if (!(a.r.r <= b.r.x || a.r.x >= b.r.r || a.r.b <= b.r.y || a.r.y >= b.r.b)) hits.push(a.s + ' x ' + b.s);
      }
      return { hits, rects: rs };
    }
  }
};
function rect(s){ const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return null; return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }
function bootReady(){ window.FANTASY.ready = app.ready; setTimeout(() => { window.FANTASY.ready = app.ready; }, 50); }

/* ready 플래그 동기화 */
const _origBoot = boot;
window.addEventListener('DOMContentLoaded', () => { _origBoot(); setTimeout(bootReady, 300); });
if (document.readyState === 'interactive' || document.readyState === 'complete') setTimeout(() => { if (app.mode === 'boot') _origBoot(); }, 0);
setInterval(() => { try { window.FANTASY.ready = app.ready; } catch (e) {} }, 200);

})(window.CPL);
