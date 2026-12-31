/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.4 — 카페 꾸미기 가구 트레이 · v9.4 배선 · 검증 API */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Sfx = () => window.GameAudio || {};

/* ================================================================ 1) 카페 꾸미기 — 보유 가구 트레이 */
function ownedList(){
  const g = D.game; const out = [];
  D.FURNITURE.forEach(f => {
    const o = g.furniture ? g.furniture[f.id] : null; const n = o ? (o.n || 0) : 0; if (n <= 0) return;
    const placed = Object.values(g.furnSlots || {}).filter(id => id === f.id).length;
    out.push({ f, n, placed, free: Math.max(0, n - placed) });
  });
  return out;
}
function freeSlot(kind){
  const g = D.game; const arr = kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS; const pre = kind === 'floor' ? 'f' : 'c';
  for (let i = 0; i < arr.length; i++) { const key = pre + i; if (!g.furnSlots[key]) return { key, idx: i }; }
  return null;
}
UI.cafeTrayRender = function(){
  const list = $('#cafeTrayList'); if (!list) return;
  const items = ownedList();
  if (!items.length) {
    list.innerHTML = '<div class="ct-empty"><span>가구가 없어요!</span><button type="button" data-ct-shop="1">상점 가기</button></div>';
  } else {
    list.innerHTML = items.map(it => {
      const thumb = (W.assetThumb && W.assetThumb('furn:' + it.f.id)) || '';
      return '<button type="button" class="ct-card' + (it.free <= 0 ? ' full' : '') + '" data-ct-place="' + it.f.id + '" aria-label="' + esc(it.f.ko) + ' 놓기">' +
        (thumb ? '<img src="' + thumb + '" alt="">' : '<span class="ct-ph">' + (UI.icon ? UI.icon('home') : '') + '</span>') +
        (it.placed ? '<i class="ct-badge">배치 ' + it.placed + '</i>' : '') +
        '<b>' + esc(it.f.ko) + '</b><small>보유 ' + it.n + (it.free > 0 ? ' · 놓기 ' + it.free : ' · 모두 배치') + '</small></button>';
    }).join('');
  }
  UI.cafeTraySync();
};
UI.cafeTraySync = function(){
  const sel = UI._cafeSelSlot || null;
  const hasSel = !!(sel && D.game.furnSlots && D.game.furnSlots[sel]);
  const rot = $('#cafeTrayRot'); if (rot) rot.disabled = !hasSel;
  const st = $('#cafeTrayStore'); if (st) st.disabled = !hasSel;
  const hint = $('#cafeTrayHint');
  if (hint) hint.textContent = hasSel ? '선택: 『' + (D.FURN_BY_ID[D.game.furnSlots[sel]] ? D.FURN_BY_ID[D.game.furnSlots[sel]].ko : '가구') + '』 · 바닥 탭 이동' : '가구를 탭해 방에 놓으세요';
  if (UI.cafeTrayRender && document.body.classList.contains('cafe-editing')) {
    // 배치 수 뱃지만 가볍게 갱신
    const list = $('#cafeTrayList');
    if (list) list.querySelectorAll('[data-ct-place]').forEach(card => {
      const id = card.getAttribute('data-ct-place'); const f = D.FURN_BY_ID[id]; const o = D.game.furniture[id]; const n = o ? (o.n || 0) : 0;
      const placed = Object.values(D.game.furnSlots || {}).filter(x => x === id).length; const free = Math.max(0, n - placed);
      card.classList.toggle('full', free <= 0); const sm = card.querySelector('small'); if (sm) sm.textContent = '보유 ' + n + (free > 0 ? ' · 놓기 ' + free : ' · 모두 배치');
      const badge = card.querySelector('.ct-badge'); if (placed && badge) badge.textContent = '배치 ' + placed;
    });
  }
};
UI.cafeTrayOpen = function(){
  const tray = $('#cafeTray'); if (!tray) return;
  tray.classList.add('on'); tray.setAttribute('aria-hidden', 'false');
  UI._cafePrevSel = UI._cafeSelSlot || null; UI._cafeSelSlot = null;
  UI.cafeTrayRender();
};
UI.cafeTrayClose = function(){
  const tray = $('#cafeTray'); if (!tray) return;
  tray.classList.remove('on'); tray.setAttribute('aria-hidden', 'true'); UI._cafeSelSlot = null;
};
UI.cafeTrayPlaceOwned = function(id){
  const g = D.game; const f = D.FURN_BY_ID[id]; if (!f) return { ok: false };
  const n = g.furniture[id] ? (g.furniture[id].n || 0) : 0;
  const placed = Object.values(g.furnSlots || {}).filter(x => x === id).length;
  if (placed >= n) { UI.toast('모두 배치 중이에요! 「상점」에서 더 살 수 있어요.', 'warn'); return { ok: false, reason: 'placed' }; }
  const sl = freeSlot(f.kind);
  if (!sl) { UI.toast((f.kind === 'floor' ? '바닥' : '코너') + ' 자리가 가득 찼어요!', 'warn'); return { ok: false, reason: 'full' }; }
  g.furnSlots[sl.key] = id;
  try { W.rebuildCafeFurniture && W.rebuildCafeFurniture(id); } catch (e) {}
  try { W.cafeEditReselect && W.cafeEditReselect(sl.key); } catch (e) {}
  try { W.cafeAIRequery && W.cafeAIRequery(); } catch (e) {}
  D.save(); try { Sfx().craft && Sfx().craft(); } catch (e) {}
  UI.toast('「' + f.ko + '」을(를) 놓았어요!', 'good');
  UI.updateCafeHud && UI.updateCafeHud(); UI.refreshHud && UI.refreshHud(); UI.cafeTraySync();
  return { ok: true, slot: sl.key, id };
};

/* 기존 꾸미기 함수 래핑: 트레이 열기/닫기 · 선택 동기화 */
try {
  const _enter = W.cafeEditEnter;
  W.cafeEditEnter = function(){ const r = _enter.apply(this, arguments); try { UI.cafeTrayOpen(); } catch (e) {} return r; };
  const _exit = W.cafeEditExit;
  W.cafeEditExit = function(){ const r = _exit.apply(this, arguments); try { UI.cafeTrayClose(); } catch (e) {} return r; };
  const _rot = W.cafeEditRotate;
  W.cafeEditRotate = function(){ const r = _rot.apply(this, arguments); try { UI.cafeTraySync(); } catch (e) {} return r; };
  const _store = W.cafeEditStore;
  W.cafeEditStore = function(){ const r = _store.apply(this, arguments); if (r) UI._cafeSelSlot = null; try { UI.cafeTraySync(); UI.cafeTrayRender(); } catch (e) {} return r; };
  const _resel = W.cafeEditReselect;
  W.cafeEditReselect = function(slot){ UI._cafeSelSlot = slot || null; const r = _resel.apply(this, arguments); try { UI.cafeTraySync(); } catch (e) {} return r; };
} catch (e) {}

document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('[data-ct-shop]') || t.closest('#cafeTrayShop')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (W.cafeEditExit) W.cafeEditExit(); if (W.openShop) W.openShop('furn'); return; }
  const pl = t.closest('[data-ct-place]'); if (pl) { UI.cafeTrayPlaceOwned(pl.getAttribute('data-ct-place')); return; }
  if (t.closest('#cafeTrayRot')) { if (W.cafeEditRotate) W.cafeEditRotate(); return; }
  if (t.closest('#cafeTrayStore')) { if (W.cafeEditStore) W.cafeEditStore(); return; }
  if (t.closest('#cafeTrayDone')) { if (W.cafeEditExit) W.cafeEditExit(); return; }
});

/* ================================================================ 2) 초기화 · 검증 API */
UI.initV94 = function(){
  try { UI.cafeTrayRender && UI.cafeTrayRender(); } catch (e) {}
  try {
    const api = window.FANTASY && window.FANTASY.api; if (api) {
      api.cafeTrayState = () => { const tray = $('#cafeTray'); const cards = document.querySelectorAll('#cafeTrayList .ct-card').length; const empty = !!document.querySelector('#cafeTrayList .ct-empty'); return { open: !!(tray && tray.classList.contains('on')), cards, empty, sel: UI._cafeSelSlot || null, editing: document.body.classList.contains('cafe-editing') }; };
      api.cafePlaceOwned = (id) => UI.cafeTrayPlaceOwned(id);
      api.survivalWeaponPools = () => { const S = W.arcade.sv || {}; return { bolts: (S.boltPool || []).filter(b => b.g.visible).length, axes: (S.axePool || []).filter(g => g.visible).length, orbs: (S.spinOrbs || []).filter(o => o.visible).length }; };
      api.floatStyle = () => { const el = document.querySelector('#emoteLayer .float3d') || document.createElement('div'); const cs = getComputedStyle(el); return { size: cs.fontSize, stroke: cs.webkitTextStrokeWidth, weight: cs.fontWeight }; };
    }
  } catch (e) {}
};
})(window.CPL);
