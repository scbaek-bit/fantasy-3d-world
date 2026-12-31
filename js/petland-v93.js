/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.3 — 닉네임 시스템(기본값·중복 번호·언제든 변경) · 프로필 메뉴 · v9.3 배선 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Sfx = () => window.GameAudio || {};

/* ---------------- HUD · 프로필 이름 표시 ---------------- */
UI.applyPlayerName = function(){
  const nm = D.playerName();
  const hn = $('#heroName'); if (hn && hn.textContent !== nm) hn.textContent = nm;
  const hh = $('#heroHud'); if (hh) hh.setAttribute('data-name', nm);
  const pr = $('#petRing'); // 대표 펫 설명에는 영향 없음
  const poke = $('#pokeName'); // 말풍선 이름은 펫 이름 유지
  document.title = '팡팡 펫 월드 — ' + nm;
};
const _origRefreshHud93 = UI.refreshHud;
UI.refreshHud = function(){ const r = _origRefreshHud93.apply(this, arguments); try { UI.applyPlayerName(); } catch (e) {} return r; };
if (UI.updateHeroStatus) { const _origUHS93 = UI.updateHeroStatus; UI.updateHeroStatus = function(){ const r = _origUHS93.apply(this, arguments); try { UI.applyPlayerName(); } catch (e) {} return r; }; }

/* ---------------- 설정 → 프로필 / 캐릭터 ---------------- */
const _origRenderMenu93 = UI.renderMenu;
UI.renderMenu = function(){
  _origRenderMenu93.apply(this, arguments);
  const body = $('#menuBody'); if (!body) return;
  const nm = D.playerName(); const c = D.HERO_CLASSES[(D.game.hero || {}).cls || 'knight'] || D.HERO_CLASSES.knight;
  const html = '<div class="opt-profile" id="optProfile">' +
      '<div class="op-ava" data-cls="' + ((D.game.hero || {}).cls || 'knight') + '">' + (UI.icon ? UI.icon(c.icon || 'sword') : '') + '</div>' +
      '<div class="op-main"><span class="op-kicker">프로필 · ' + esc(c.ko) + ' Lv.' + ((D.game.hero || {}).lvl || 1) + '</span>' +
        '<label for="optNameInput">모험가 이름</label>' +
        '<div class="op-row"><input id="optNameInput" type="text" maxlength="' + D.PLAYER_NAME_MAX + '" value="' + esc(nm) + '" placeholder="' + esc(D.DEFAULT_PLAYER_NAME) + '" autocomplete="off" enterkeyhint="done"><button type="button" id="optNameSave" class="mbtn">저장</button></div>' +
      '</div></div>';
  const fallback = body.querySelector('#optHero') ? '' :
    '<div class="opt-row"><span>캐릭터</span><button type="button" id="optHero" class="mbtn">캐릭터 변경 · ' + esc(c.ko) + '</button></div>';
  body.insertAdjacentHTML('afterbegin', html + fallback);
};
function saveNameFrom(input, silent){
  const r = D.setPlayerName(input ? input.value : '');
  if (input) input.value = r.name;
  UI.applyPlayerName();
  UI.toast(silent ? '이름을 「' + r.name + '」로 저장했어요!' : '이름이 「' + r.name + '」로 바뀌었어요!', 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
  return r.name;
}
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest && t.closest('#optNameSave')) { const inp = $('#optNameInput'); saveNameFrom(inp); return; }
});

/* ---------------- 캐릭터 선택창 닉네임 입력 ---------------- */
function bindCreatorName(){
  const inp = $('#crNameInput'); if (!inp || inp._v93Bound) return; inp._v93Bound = true;
  /* v9.8-C Rule #17: 입력 중/포커스 아웃만으로 닉네임이 확정·저장되지 않음 — 닉네임 변경권은 #crStart 확인 시에만 소모 */
  inp.addEventListener('input', () => { inp._touched = true; });
  inp.addEventListener('blur', () => { const nm = D.cleanPlayerName(inp.value, false); inp.value = nm; });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  const _origOpen = UI.openCreator;
  UI.openCreator = function(opts){
    const ni = $('#crNameInput'); if (ni) { ni._touched = false; ni.value = D.playerName(); }
    return _origOpen.apply(this, arguments);
  };
}

/* ---------------- 초기화 ---------------- */
UI.initV93 = function(){
  try { bindCreatorName(); } catch (e) {}
  try { if (D.match3Bind) D.match3Bind(); } catch (e) {}
  try { if (W.initWildV93) W.initWildV93(); } catch (e) {}
  try { if (W.canWalk && !W.canWalk._wildV93) { const _cw = W.canWalk; W.canWalk = function(x, z){ const ok = _cw.apply(this, arguments); if (!ok) return false; if (Math.hypot(x + 66, z - 56) < 12.9) return Math.abs(x + 66) < 1.35; return ok; }; W.canWalk._wildV93 = true; } } catch (e) {}
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'optNameInput') { e.preventDefault(); saveNameFrom(e.target); } });
  UI.applyPlayerName();
  // FANTASY 검증 API 확장 (boot 후에 window.FANTASY 가 만들어지므로 여기서 연결)
  try {
    const api = window.FANTASY && window.FANTASY.api; if (api) {
      api.playerName = () => D.playerName();
      api.setPlayerName = (v) => D.setPlayerName(v);
      api.ensureUniqueName = (name, peers) => D.ensureUniqueName(name, peers);
      api.creatorOpenedAt = () => UI._creatorOpenedAt || 0;
      api.openSvShop = () => { UI.arcade && UI.arcade.openSvShop && UI.arcade.openSvShop(); return true; };
      api.closeSvShop = () => { UI.arcade && UI.arcade.closeSvShop && UI.arcade.closeSvShop(); return true; };
      api.openSurvivalPrep = (stage, opts) => { UI.arcade && UI.arcade.openSurvivalPrep && UI.arcade.openSurvivalPrep(stage || 1, opts || {}); return true; };
      api.match3State = () => W.match3State ? W.match3State() : null;
      api.match3FindMove = () => W.match3FindMove ? W.match3FindMove() : null;
      api.match3Tap = (idx) => W.match3Tap ? W.match3Tap(idx) : null;
      api.wildState = () => W.wildState ? W.wildState() : null;
      api.wildForceRespawn = () => W.wildForceRespawn ? W.wildForceRespawn() : 0;
      api.heroFieldAttack = () => W.heroFieldAttack ? W.heroFieldAttack() : null;
      api.heroFieldSkill = () => W.heroFieldSkill ? W.heroFieldSkill() : null;
    }
  } catch (e) {}
};

window.__CPL_V93_API = {
  playerName(){ return D.playerName(); },
  ensureUniqueName(name, peers){ return D.ensureUniqueName(name, peers); },
  applyPlayerName(){ UI.applyPlayerName(); return D.playerName(); }
};
})(window.CPL);
