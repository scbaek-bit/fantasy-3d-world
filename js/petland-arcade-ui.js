/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.1 — 오락실 UI · 하루정산 · 채팅 · 월드맵 · 모험가 · 멀티플레이 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const AUI = UI.arcade = {};
/* v90(?v=92): 프레임 루프 GC 절감 — querySelector 캐시(연결이 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const Sfx = () => window.GameAudio || {};
const AV = '?v=181'; /* v53: 아이콘 에셋 캐시버스터 — 현재 버전 쿼리로 통일 */


/* v150(#66375): 출전 모달 초상화 로드 실패 시 같은 클래스 무기 아이콘으로 폴백(캐릭터 사라짐 0) */
if (typeof window !== 'undefined' && !window.__svpArtFallback) {
  window.__svpArtFallback = function(img){
    try { if (!img || img.__svpFb) return; img.__svpFb = 1; img.onerror = null; var fb = img.getAttribute('data-fb'); if (fb) { img.style.display = ''; img.src = fb; } } catch (e) {}
  };
}
/* ---------------- 추가 아이콘 (일관된 라인 SVG, OS 이모지 금지) ---------------- */
const IC = UI.ICON;
Object.assign(IC, {
  gamepad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 8h11a4 4 0 0 1 4 4l-.6 4.2a2.4 2.4 0 0 1-4.2 1.3L15 15H9l-1.7 2.5a2.4 2.4 0 0 1-4.2-1.3L2.5 12a4 4 0 0 1 4-4z"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="15.5" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="17.6" cy="13" r=".9" fill="currentColor" stroke="none"/></svg>',
  door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4h5v16h-5"/><path d="M4 12h10M10.5 8.5L14 12l-3.5 3.5"/><circle cx="15.6" cy="12" r=".8" fill="currentColor" stroke="none"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2.5L5 13.5h5.2L9.5 21.5 19 10h-5.4z"/></svg>',
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l7 6-7 6M12 6l7 6-7 6"/></svg>',
  heal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/></svg>',
  candy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a4 4 0 1 1 8 0 4 4 0 0 1-8 0z"/><path d="M8 12L4 8.5v7zM16 12l4 3.5v-7z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2 2 0 0 0 2.5 4M17 6h2.5a2 2 0 0 1-2.5 4"/><path d="M12 14v4M8 21h8M9.5 18h5"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5V14a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>',
  aura: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5c2 2 2 4 0 6M12 20.5c-2-2-2-4 0-6M3.5 12c2-2 4-2 6 0M20.5 12c-2 2-4 2-6 0"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9l1.5-4h13L20 9"/><path d="M4 9h16v11H4z"/><path d="M9 20v-5h6v5"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5V9h4.5"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V16A2 2 0 0 1 4 14.5z"/><path d="M8 9h8M8 12h5"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5L20 4l-4.5 16-4-6.5z"/><path d="M11.5 13.5L20 4"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14.5a4.6 4.6 0 0 1 5 4.5"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6l5.5-2 6 2 5.5-2v14l-5.5 2-6-2-5.5 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5L2.6 9.6l6.5-.9z"/></svg>',
  starO: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.2l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 3 1-6.2L3 9.8l6.2-.9z"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3 3.6 5.5 6 5.5 9.6A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.4C6.5 10 8 8.4 9.3 6.6c.4 1.4.9 2.3 1.6 3 .3-2 .6-4.4 1.1-6.6z"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19C5 11 10 5 19 5c0 9-6 14-14 14z"/><path d="M5 19l8-8"/></svg>',
  luck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M4.5 8l15 8M19.5 8l-15 8"/></svg>',
  spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5V9h-4.5"/><circle cx="12" cy="12" r="2.2"/></svg>',
  boom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12c3-5 6-5 8 0s5 5 8 0"/><path d="M4 16c3-3 6-3 8 0s5 3 8 0"/></svg>',
  whip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18c5 1 10-1 12-5s2-7 4-8"/><path d="M17 4l3 1-1 3"/></svg>',
  passive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/></svg>',
  choco: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M5 12h14M12 5v14"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5L12 4l8 7.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  hint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.9.8 1.5 1.6 1.5 2.5h5c0-.9.6-1.7 1.5-2.5A6 6 0 0 0 12 3z"/></svg>',
  volume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>',
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9.5a13 13 0 0 1 18 0M6.5 13a8 8 0 0 1 11 0M10 16.5a3.2 3.2 0 0 1 4 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none"/></svg>',
  melon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 10.5a9 9 0 0 1 18 0z"/><path d="M6.5 10.5a5.5 5.5 0 0 1 11 0"/><circle cx="9" cy="8.2" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="7" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="8.2" r=".9" fill="currentColor" stroke="none"/><path d="M12 13v3M8 16.5l8-6"/></svg>',
  mallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="13" height="8.5" rx="2.4"/><path d="M16.5 7.5H20M10 12l1.6 8.5M7 15.5l6.5 1.2M13.5 15.5l-6.5 1.2"/></svg>'
});
UI.icon = function(name, cls){ const s = IC[name] || ''; return '<span class="ico ' + (cls || '') + '" aria-hidden="true">' + s + '</span>'; };

/* ================================================================ 오락실 HUB */
AUI.hubMode = { hotMode: false };
AUI.openHub = function(){
  AUI.renderHub();
  try { const S = Sfx(); if (S.stopAllBgm) S.stopAllBgm(120); if (S.setMood) S.setMood('arcade'); } catch (e) {}
  const m = $('#arcadeHubModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  try { Sfx().open && Sfx().open(); } catch (e) {}
  AUI._hubTimer && clearInterval(AUI._hubTimer);
  AUI._hubTimer = setInterval(() => { const m2 = $('#arcadeHubModal'); if (m2 && m2.classList.contains('open')) AUI.updateHubLive(); else { clearInterval(AUI._hubTimer); AUI._hubTimer = null; } }, 1000);
};
AUI.closeHub = function(silent){ const m = $('#arcadeHubModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } try { Sfx().close && Sfx().close(); } catch (e) {} };
AUI.updateHubLive = function(){
  const h = D.arcadeHotInfo(); const hotEl = $('#arcHotChip'); if (hotEl) { hotEl.innerHTML = h.active ? UI.icon('flame') + '<b>핫타임 ×2 진행 중!</b><span>' + fmtTime(h.endsIn) + ' 남음</span>' : UI.icon('moon') + '<b>상시 모드</b><span>다음 핫타임 ' + fmtTime(h.nextIn) + '</span>'; hotEl.classList.toggle('on', h.active); }
  const mm = $('#arcMasterFill'); const m = D.game.arcade.master; if (mm) mm.style.width = Math.min(100, Math.round(m.xp / D.arcadeMasterNeed(m.lv) * 100)) + '%';
};
function fmtTime(sec){ sec = Math.max(0, Math.round(sec)); const mm = Math.floor(sec / 60), ss = sec % 60; return mm + ':' + String(ss).padStart(2, '0'); }
function starStr(n, max){ let s = ''; for (let i = 0; i < (max || 3); i++) s += '<i class="st ' + (i < n ? 'on' : '') + '">' + IC.star + '</i>'; return '<span class="stars">' + s + '</span>'; }
/* v81(#50606): 결과창 별 — 단색 라인 SVG 대신 3D 황금 별(켜짐) · 3D 홈 소켓(꺼짐) */
function starStr3D(n, max){ let s = ''; for (let i = 0; i < (max || 3); i++) { const on = i < n; s += '<i class="st st3d' + (on ? ' on' : '') + '"><img src="assets/artpack/survival-aqua/' + (on ? 'star_gold' : 'star_socket') + '.webp' + AV + '" alt="" draggable="false"></i>'; } return '<span class="stars">' + s + '</span>'; }
function pityBlock(gameId){
  const def = D.ARCADE_GAMES[gameId]; const ag = D.arcadeGame(gameId); const cnt = D.arcadeCounter(gameId); const pity = ag.pity || 0;
  const rows = def.pity.map((th, i) => { const rw = def.pityRewards[i]; const done = !!ag.claimed[rw.id]; const ready = !done && pity >= th; return '<div class="pity-step ' + (done ? 'done' : ready ? 'ready' : '') + '"><span class="ps-th">' + th + def.counterKo + '</span>' + UI.icon(rw.icon) + '<span class="ps-label">' + esc(rw.label) + '</span>' + (done ? '<i class="ps-ok">' + IC.check + '</i>' : '') + '</div>'; }).join('');
  const nextTh = def.pity.find((th, i) => !ag.claimed[def.pityRewards[i].id]) || def.pity[def.pity.length - 1];
  const prevTh = def.pity.filter(th => pity >= th).pop() || 0; const nextIdx = def.pity.findIndex((th, i) => !ag.claimed[def.pityRewards[i].id]);
  const lo = nextIdx > 0 ? def.pity[nextIdx - 1] : 0; const hi = nextIdx >= 0 ? def.pity[nextIdx] : def.pity[def.pity.length - 1];
  const pct = nextIdx < 0 ? 100 : clamp((pity - lo) / Math.max(1, hi - lo), 0, 1) * 100;
  return '<div class="pity-gauge"><div class="pg-top"><span>누적 천장 <b>' + pity + '</b>' + (nextIdx >= 0 ? ' / 다음 보상 ' + def.pity[nextIdx] + def.counterKo : ' · 모두 획득!') + '</span><span>' + (nextIdx >= 0 ? esc(def.pityRewards[nextIdx].label) : '완료') + '</span></div><div class="pg-bar"><i style="width:' + pct.toFixed(0) + '%"></i></div><div class="pity-steps">' + rows + '</div></div>';
}
AUI.renderHub = function(){
  const body = $('#arcadeBody'); if (!body) return;
  const g = D.game; const a = g.arcade; const m = a.master; const h = D.arcadeHotInfo();
  const totalStars = D.ARCADE_GAME_ORDER.reduce((n, gid) => n + Object.values(a.games[gid].stars || {}).reduce((x, y) => x + y, 0), 0);
  const hotOn = h.active;
  body.innerHTML =
    '<div class="arc-top">' +
      '<div class="arc-master">' + UI.icon('trophy') + '<div><b>오락실 마스터 Lv.' + m.lv + '</b><span>모든 미니게임 코인 +' + Math.round((D.arcadeMasterBonus() - 1) * 100) + '% · 총 ★ ' + totalStars + '/' + (D.ARCADE_GAME_ORDER.length * 90) + '</span><div class="arc-xp"><i id="arcMasterFill" style="width:' + Math.min(100, Math.round(m.xp / D.arcadeMasterNeed(m.lv) * 100)) + '%"></i></div></div></div>' +
      '<div id="arcHotChip" class="arc-hot ' + (hotOn ? 'on' : '') + '">' + (hotOn ? UI.icon('flame') + '<b>핫타임 ×2 진행 중!</b><span>' + fmtTime(h.endsIn) + ' 남음</span>' : UI.icon('moon') + '<b>상시 모드</b><span>다음 핫타임 ' + fmtTime(h.nextIn) + '</span>') + '</div>' +
    '</div>' +
    '<div class="arc-mode-row"><span>플레이 모드</span><button type="button" class="arc-mode ' + (!AUI.hubMode.hotMode ? 'on' : '') + '" data-arc-mode="normal">' + UI.icon('gamepad') + '상시 플레이</button><button type="button" class="arc-mode ' + (AUI.hubMode.hotMode ? 'on' : '') + '" data-arc-mode="hot">' + UI.icon('flame') + '핫타임 ×2' + (hotOn ? ' <em>ON</em>' : ' <em>꺼짐</em>') + '</button></div>' +
    D.ARCADE_GAME_ORDER.map(gid => {
      const def = D.ARCADE_GAMES[gid]; const ag = a.games[gid];
      const stars = Object.values(ag.stars || {}).reduce((x, y) => x + y, 0); const cleared = Object.keys(ag.stars || {}).length;
      const best = ag.best || 0; const unlockedMax = Math.min(30, 1 + Object.keys(ag.stars || {}).filter(k => (ag.stars[k] || 0) > 0).reduce((mx, k) => Math.max(mx, +k), 0));
      const stagesHtml = Array.from({ length: 30 }, (_, i) => { const n = i + 1; const st = ag.stars[n] || 0; const unlocked = n <= unlockedMax; return '<button type="button" class="arc-stage ' + (st ? 'done' : '') + '" data-arc-start="' + gid + '" data-stage="' + n + '"' + (unlocked ? '' : ' disabled') + '><b>' + n + '</b>' + (unlocked ? starStr(st) : '<i class="st-lock">' + IC.lock + '</i>') + '</button>'; }).join('');
      /* v53: 맵 3종 → 5판 단위 6챕터 바이옴 스트립 (준비 화면에서 챕터 확인·이번 판 선택) */
      const mapChips = (W.SV_THEMES && W.SV_CHAPTERS ? W.SV_CHAPTERS : []).map((ch, ci) => { const th = (W.SV_THEMES && W.SV_THEMES[ch.theme]) || { col: '#7FF3BF' }; return '<span class="arc-sv-map' + (ci === 0 ? ' on' : '') + '" style="--mc:' + th.col + '" title="' + esc(ch.ko + ' · ' + (th.sub || '') + ' · 스테이지 ' + ch.tag) + '">' + esc(th.short || ch.ko) + '</span>'; }).join('');
      const modeBtns = gid === 'survival' ? '<div class="arc-sv-modes"><span>모드</span><button type="button" data-sv-mode="quick" class="on">3분</button><button type="button" data-sv-mode="regular">10분</button><button type="button" data-sv-mode="infinite">무한</button></div>' + '<div class="arc-sv-modes arc-sv-maps"><span>6챕터</span>' + mapChips + '</div>' + svShopEntry() : '';
      return '<section class="arc-card arc-' + gid + '" data-game="' + gid + '">' +
        '<div class="ac-head"><div class="ac-ico">' + UI.icon(gid === 'rush' ? 'bolt' : gid === 'petdoku' ? 'choco' : gid === 'match3' ? 'candy' : gid === 'mole' ? 'mallet' : 'flame') + '</div><div class="ac-title"><b>' + def.ko + '</b><span>' + def.en + ' · ' + def.desc + '</span></div><div class="ac-stars"><b>★ ' + stars + '</b><span>' + cleared + '/30 스테이지</span></div></div>' +
        '<div class="ac-meta"><span class="ac-chip">' + UI.icon('trophy') + '최고 스테이지 ' + best + '</span><span class="ac-chip">' + UI.icon('coin') + def.counterKo + ' ' + D.arcadeCounter(gid) + '</span>' + (gid === 'petdoku' ? '<span class="ac-chip">' + UI.icon('ticket') + '뽑기권 ' + a.tickets + '</span>' : '') + (gid === 'rush' ? '<span class="ac-chip">' + UI.icon('wave') + '버프 티켓 ' + a.buffTickets + '</span>' : '') + (gid === 'survival' ? '<span class="ac-chip">' + UI.icon('aura') + '오라 조각 ' + a.shards + '</span>' : '') + ((gid === 'match3' || gid === 'mole') ? '<span class="ac-chip">' + UI.icon('candy') + '진화 사탕 ' + g.treats + '</span>' : '') + (gid === 'mole' ? '<span class="ac-chip">' + UI.icon('spark') + '최고 점수 ' + (ag.bestScore || 0) + '</span>' : '') + '</div>' +
        pityBlock(gid) + modeBtns +
        '<div class="ac-play"><button type="button" class="arc-play-btn" data-arc-start="' + gid + '" data-stage="' + (best >= 30 ? best + 1 : Math.max(1, Math.min(30, best || 1))) + '">' + UI.icon('gamepad') + (best >= 30 ? (best + 1) + '단계 계속!' : '스테이지 ' + Math.max(1, Math.min(30, best || 1)) + ' 도전!') + '</button><button type="button" class="arc-toggle-stages">' + UI.icon('next') + '스테이지 선택</button></div>' +
        '<div class="arc-stages">' + stagesHtml + '</div>' +
      '</section>';
    }).join('');
};
/* v162 (#68762·#68772): 기능성 화살표(▾/▴) 폰트 문자 금지 — 깔끔한 인라인 벡터 SVG 셰브론으로 통일 */
const SVF_CHEV_SVG = '<svg class="svf-chev" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5 10 13l5.5-5.5"/></svg>';
function SVF_MORE_HTML(open){ return (open ? '접기' : '더보기') + SVF_CHEV_SVG; }
function evoStrip(){
  const list = W.SV_EVO_LIST || []; if (!list.length) return '';
  /* v10.5 (#36595): 긴 6줄 진화표 → 뱀서식 2열 초슬림 아이콘 조합식 [무기]+[패시브]=[진화] + 더보기 상세 스크롤 */
  const chips = list.map(e => '<button type="button" class="svf-chip" data-evo-wid="' + e.wid + '" aria-label="' + esc(e.name) + ' 조합식 더보기">' + svImg(e.wid, 'svf-ic') + '<i>+</i>' + svImg(e.pid, 'svf-ic') + '<i>=</i>' + svImg(e.wid, 'svf-ic ev', true) + '</button>').join('');
  /* v10.9(?v=40, #46469): 조합식 행 구조 통일 — [아이콘 3개 묶음] + [이름/설명 텍스트 블록] (flex, 넘침은 말줄임) */
  const rows = list.map(e => '<div class="svf-row" data-evo-row="' + e.wid + '"><span class="svf-icons">' + svImg(e.wid, 'svf-ic') + '<i>+</i>' + svImg(e.pid, 'svf-ic') + '<i>=</i>' + svImg(e.wid, 'svf-ic ev', true) + '</span><span class="svf-txt"><b>' + esc(e.ko) + ' + ' + esc(e.pko) + ' = <em>' + esc(e.name) + '</em></b><small>' + esc(e.desc) + '</small></span></div>').join('');
  return '<div class="svf-head"><span>진화 조합식</span><em>무기 Lv.3 + 짝꿍 Lv.2</em><button type="button" class="svf-more" aria-expanded="false">' + SVF_MORE_HTML(false) + '</button></div><div class="svf-grid">' + chips + '</div><div class="svf-detail" hidden>' + rows + '</div>';
}
/* v160(#44188·#44190·#44192): LEVEL UP! 조합식 더보기 — 박스(#svDraftEvo) 안에서만 터치 스크롤되고
   모달 전체(#svDraft)는 넘치지 않게 맞춘다. 펼침 중에는 하단 '▼ 아래로 스크롤' 칩을 내리고, 펼칠 때 스크롤을 맨 위로. */
AUI.svSyncDraftEvoLayout = function(resetScroll){
  try {
    const draft = document.getElementById('svDraft'), evo = document.getElementById('svDraftEvo'); if (!draft || !evo) return null;
    const detail = evo.querySelector('.svf-detail'); const open = !!(detail && !detail.hasAttribute('hidden'));
    const hint = document.getElementById('svDraftMore');
    if (!open) {
      draft.classList.remove('svf-open'); evo.style.removeProperty('max-height'); evo.style.removeProperty('height');
      draft.classList.remove('has-more'); if (hint) hint.classList.remove('on');
      return { open: false };
    }
    draft.classList.add('svf-open');
    if (hint) hint.classList.remove('on');
    draft.classList.remove('has-more');
    evo.style.removeProperty('max-height');
    /* 펴진 상태에서 모달 안에 남는 높이 = 모달 - (머리말 + 카드 3장 + 여백) — 그 안에서 evo 가 스크롤된다 */
    const cs = getComputedStyle(draft);
    const padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
    const head = draft.querySelector('.svd-head'), cards = document.getElementById('svDraftCards');
    const used = (head ? head.offsetHeight : 0) + (cards ? cards.offsetHeight : 0) + padT + padB + 18;
    const avail = Math.max(120, Math.floor(draft.clientHeight - used));
    const half = Math.ceil(draft.clientHeight * 0.5);
    evo.style.setProperty('max-height', Math.min(avail, half) + 'px', 'important');
    if (resetScroll) { try { evo.scrollTop = 0; } catch (e) {} }
    return { open: true, maxH: evo.style.maxHeight, sh: evo.scrollHeight, ch: evo.clientHeight };
  } catch (e) { return null; }
};
AUI.bindEvoStrip = function(){
  const de = $('#svDraftEvo'); if (!de) return;
  const more = de.querySelector('.svf-more'), detail = de.querySelector('.svf-detail');
  if (more && detail && !more._bound) { more._bound = true; more.addEventListener('click', () => { const willOpen = detail.hasAttribute('hidden'); if (willOpen) detail.removeAttribute('hidden'); else detail.setAttribute('hidden', ''); more.setAttribute('aria-expanded', willOpen ? 'true' : 'false'); more.innerHTML = SVF_MORE_HTML(willOpen); AUI.svSyncDraftEvoLayout(true); }); }
  if (!AUI._svEvoResizeBound) { AUI._svEvoResizeBound = true; window.addEventListener('resize', () => { try { AUI.svSyncDraftEvoLayout(false); } catch (e) {} }, { passive: true }); }
  de.querySelectorAll('.svf-chip').forEach(ch => { if (ch._bound) return; ch._bound = true; ch.addEventListener('click', () => { if (!detail) return; detail.removeAttribute('hidden'); if (more) { more.setAttribute('aria-expanded', 'true'); more.innerHTML = SVF_MORE_HTML(true); } AUI.svSyncDraftEvoLayout(true); const row = detail.querySelector('[data-evo-row="' + ch.getAttribute('data-evo-wid') + '"]'); if (row && row.scrollIntoView) { try { row.scrollIntoView({ block: 'nearest' }); } catch (e) {} } row && (row.classList.add('hot'), setTimeout(() => row.classList.remove('hot'), 900)); }); });
};
/* v53: 영구 강화 메타 패널 — 준비 화면·결과창 공용 (생존 골드 · 보유 강화 · 다음 추천 · 강화 상점 버튼) */
const SV_UP_ART = { atk: 'survival-aqua/power', hp: 'survival-aqua/heart', regen: 'boosters-a/healing_potion', spd: 'survival-aqua/boots', magnet: 'survival-aqua/magnet', cd: 'survival-aqua/gauntlet', proj: 'survival-aqua/orb', xp: 'survival-aqua/eye' };
const SV_UP_SHORT = { atk: '공격', hp: '체력', regen: '회복', spd: '이속', magnet: '자석', cd: '쿨감', proj: '투사체', xp: '경험치' };
function svNextUpInfo(){
  const a = D.game.arcade || {}; const up = a.svUpgrades || {}; const sg = a.survivalGold || 0; const list = W.SV_UPGRADES || [];
  let next = null, aff = null;
  list.forEach(u => { const lv = up[u.id] || 0; if (lv >= u.max) return; const cost = u.cost(lv); const item = { id: u.id, ko: u.ko, lv: lv, cost: cost, can: sg >= cost };
    if (!next || cost < next.cost) next = item; if (sg >= cost && (!aff || cost > aff.cost)) aff = item; });
  return { next: next, aff: aff, gold: sg };
}
function svUpPanelHtml(mode){
  const a = D.game.arcade || {}; const up = a.svUpgrades || {}; const sg = a.survivalGold || 0; const list = W.SV_UPGRADES || []; const info = svNextUpInfo();
  /* v117(#58446·43722): 출전 선택창은 8개 강화 칩 난립 → [강화 상점 (보유 N골드 · 업글 가능)] 1행 요약만 (기존 data-svprep-shop 오픈 로직 유지) */
  if (mode === 'svprep') {
    const canUp = !!info.aff;
    const stat = !info.next ? '모든 강화 완료' : (canUp ? '보유 ' + sg + '골드 · 업글 가능' : '보유 ' + sg + '골드 · ' + Math.max(0, (info.next.cost - sg)) + '골드 부족');
    return '<button type="button" class="svu-shop-btn svp-shop-one" data-svprep-shop="1" aria-label="강화 상점 열기 · ' + esc(stat) + '">' +
      '<img src="assets/icons/chibi/128/gold_hammer.png?v=181" alt="" draggable="false"><b>강화 상점</b><span>(' + esc(stat) + ')</span></button>';
  }
  const chips = list.map(u => { const lv = up[u.id] || 0; const src = 'assets/artpack/' + (SV_UP_ART[u.id] || 'survival-aqua/orb') + '.webp' + AV;
    return '<span class="svu-chip' + (lv > 0 ? ' on' : '') + '" data-up="' + u.id + '" title="' + esc(u.ko + ' Lv.' + lv + ' / ' + u.max + ' · ' + u.desc) + '"><img class="svu-ic" src="' + src + '" alt="" draggable="false"><b>' + esc(SV_UP_SHORT[u.id] || u.ko) + '</b><em>Lv.' + lv + '</em></span>'; }).join('');
  const nx = info.aff || info.next;
  const nextTxt = nx ? (info.aff ? '지금 살 수 있어요 · ' + nx.ko + ' Lv.' + (nx.lv + 1) + ' (' + nx.cost + '골드)' : '다음 강화 · ' + nx.ko + ' Lv.' + (nx.lv + 1) + ' (' + nx.cost + '골드 · ' + (nx.cost - sg) + ' 부족)') : '모든 영구 강화 완료!';
  return '<div class="svu-row"><span class="svu-gold"><img src="assets/artpack/boosters-a/bonus_coins.webp' + AV + '" alt="" draggable="false">생존 골드 <b>' + sg + '</b></span><button type="button" class="svu-shop-btn" data-' + (mode || 'sv') + '-shop="1"><img src="assets/icons/chibi/128/gold_hammer.png?v=181" alt="" draggable="false">강화 상점</button></div>' +
    '<div class="svu-chips">' + chips + '</div>' +
    '<div class="svu-next' + (info.aff ? ' can' : '') + '">' + esc(nextTxt) + '</div>';
}
AUI.svNextUpInfo = svNextUpInfo;
AUI.refreshSvUpPanels = function(){
  try { const p = document.getElementById('svpUpPanel'); if (p && document.querySelector('#svPrepModal.open')) p.innerHTML = svUpPanelHtml('svprep');
    const r = document.getElementById('resSvPanel'); if (r) r.innerHTML = svUpPanelHtml('res'); } catch (e) {}
};
function svShopEntry(){
  const a = D.game.arcade; const sg = a.survivalGold || 0;
  return '<div class="sv-shop-entry"><button type="button" class="arc-shop-btn" id="svShopOpen">' + UI.icon('shop') + '<b>강화 상점</b><span class="sv-shop-gold">' + UI.icon('coin') + '생존 골드 <b>' + sg + '</b></span></button><span class="sv-shop-note">영구 강화 · 환불 없음</span></div>';
}
AUI.renderSvShop = function(){
  const a = D.game.arcade; const up = a.svUpgrades || {}; const list = W.SV_UPGRADES || []; const sg = a.survivalGold || 0;
  const body = $('#svShopBody'); if (!body) return;
  body.innerHTML = '<div class="svs-top"><span class="svs-gold">' + UI.icon('coin') + '생존 골드 <b>' + sg + '</b></span><span class="svs-hint">영구 강화 · 환불 없음</span></div>' +
    '<div class="svs-grid">' + list.map(u => {
      const lv = up[u.id] || 0; const max = lv >= u.max; const cost = max ? 0 : u.cost(lv); const can = !max && sg >= cost;
      const pips = Array.from({ length: u.max }, (_, i) => '<i class="svs-pip' + (i < lv ? ' on' : '') + '"></i>').join('');
      return '<div class="svs-tile' + (max ? ' max' : can ? ' can' : '') + '" data-sv-tile="' + u.id + '">' +
        '<i class="svs-ico" style="--sc:' + u.color + '">' + UI.icon(u.ic === 'heart' ? 'heart' : u.ic) + '</i>' +
        '<b class="svs-name">' + u.ko + '</b>' +
        '<span class="svs-pips">' + pips + '</span>' +
        '<small class="svs-desc">' + u.desc + '</small>' +
        '<span class="svs-next">' + (max ? 'MAX' : 'Lv.' + lv + ' → Lv.' + (lv + 1)) + '</span>' +
        '<button type="button" class="svs-buy" data-sv-buy="' + u.id + '"' + (max || !can ? ' disabled' : '') + '>' + (max ? '완료' : UI.icon('coin') + ' ' + cost) + '</button>' +
        '</div>';
    }).join('') + '</div>' + evoStrip();
};
AUI.openSvShop = function(){
  AUI.renderSvShop();
  const m = $('#svShopModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); const b = $('#svShopBody'); if (b) b.scrollTop = 0; }
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
AUI.closeSvShop = function(){ const m = $('#svShopModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } if (AUI.refreshSvUpPanels) AUI.refreshSvUpPanels(); };

/* ---------------- v9.3: 생존 시작 전 5클래스 선택 (고유 시작 무기 + 고유 패시브) ---------------- */
AUI.svPrep = { stage: 1, opts: {} };
/* v117(#58446·43722): 출전 선택창 다이어트 — 카드 핵심 수치 1줄 요약 + 1행 강화 상점 스타일(기존 svu-* 토큰 재사용) */
const SVP_STAT_V117 = {
  knight: 'HP +40 · 피해감소 18%', barbarian: '피해 +26% · 이동 -7%', mage: '오라+26%·쿨-12%·HP-12',
  rogue: '이동 +16% · 치명타 +12%', ranger: '경험치 +22% · 이동 +5%', paladin: 'HP +28 · 성광 수호',
  ninja: '이동 +18% · 잔상 질주', witch: '오라 +25% · 저주 공명', blackknight: '피해 +22% · 흑공포',
  vampire: '이동 +12% · 흡혈', druid: '경험치 +18% · 숲의 축복', cleric: 'HP +30 · 재생'
};
let _svpV117Style = false;
function ensureSvPrepV117Style(){
  if (_svpV117Style) return; _svpV117Style = true;
  try {
    if (document.getElementById('svPrepV117Style')) return;
    const st = document.createElement('style'); st.id = 'svPrepV117Style';
    st.textContent = [
      'html body #svPrepModal .svp-card{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:2px 7px!important;padding:8px 8px 6px!important;min-height:0!important;}',
      'html body #svPrepModal .svp-card .svp-art{width:44px!important;height:44px!important;flex:0 0 44px!important;border-radius:12px!important;}',
      'html body #svPrepModal .svp-card .svp-art .svp-img{width:44px!important;height:44px!important;}',
      'html body #svPrepModal .svp-card .svp-tx{flex:1 1 0!important;min-width:0!important;gap:2px!important;}',
      'html body #svPrepModal .svp-card .svp-tx > b{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:100%!important;line-height:1.15!important;}',
      'html body #svPrepModal .svp-card .svp-tx .svp-weapon{display:block!important;max-width:100%!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;padding:1px 7px!important;font-size:11px!important;line-height:1.35!important;}',
      'html body #svPrepModal .svp-card .svp-stat{flex:1 0 100%!important;display:block!important;width:100%!important;margin:1px 0 0!important;font-style:normal!important;font-weight:800!important;font-size:11px!important;line-height:1.25!important;color:#0D7A70!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;letter-spacing:-.25px!important;}',
      'html body #svPrepModal .svp-card.on .svp-stat{color:#0B5F57!important;}',
      'html body #svPrepModal .svp-up{padding:0!important;}',
      'html body #svPrepModal .svp-shop-one{display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;width:100%!important;height:40px!important;padding:0 12px!important;margin:0!important;border:0!important;border-radius:14px!important;background:#0D7A70!important;color:#fff!important;font-family:var(--cln-font)!important;font-size:13px!important;font-weight:800!important;line-height:1!important;white-space:nowrap!important;overflow:hidden!important;box-shadow:0 2px 6px rgba(13,90,80,.32),inset 0 1px 0 rgba(255,255,255,.28)!important;-webkit-tap-highlight-color:transparent!important;}',
      'html body #svPrepModal .svp-shop-one:active{transform:scale(.98)!important;}',
      'html body #svPrepModal .svp-shop-one img{width:20px!important;height:20px!important;object-fit:contain!important;flex:0 0 20px!important;}',
      'html body #svPrepModal .svp-shop-one b{font-weight:900!important;color:#fff!important;flex:0 0 auto!important;}',
      'html body #svPrepModal .svp-shop-one span{font-weight:700!important;font-size:12px!important;color:rgba(255,255,255,.92)!important;overflow:hidden!important;text-overflow:ellipsis!important;min-width:0!important;}',
      'html body #svPrepModal .svp-card .svp-art{position:relative!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;flex:0 0 44px!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;}',
      'html body #svPrepModal .svp-card .svp-art .svp-img{position:static!important;inset:auto!important;transform:none!important;flex:0 0 auto!important;width:44px!important;height:44px!important;min-width:44px!important;max-width:none!important;object-fit:contain!important;object-position:center!important;display:block!important;}',
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}
AUI.openSurvivalPrep = function(stage, opts){
  opts = opts || {};
  AUI.svPrep = { stage: stage || 1, opts: opts };
  const body = $('#svPrepBody'); if (!body) return;
  try { ensureSvPrepV117Style(); ensureSvPrepV127Style(); } catch (e) {}
  /* v149(#66231): 카드를 누르면 확인 버튼 없이 바로 출전하는 화면 — 이전 선택(D.game.survivalCls)에 .on 활성 테두리를 미리 켜 두면
     "이미 골라져 있다"는 오해를 준다. 전원 똑같이 깨끗한 동등 선택 카드로 통일(.on 강조 제거). 이전 선택 저장(D.game.survivalCls)과
     출전 클래스 결정 로직은 그대로 둔다. */
  const S = W.SV_STARTERS || {};
  /* v10.9(?v=40, #46438): 동그란 선 아이콘 → 실제 일러스트 PNG
     v114(#57872): 무기/스킬 아이콘 8종을 몰아내고 12클래스 전원 실제 3D GLB 캐릭터 초상화(assets/heroes/portrait/<cls>.webp)로 통일 */
  const SVP_ART = { knight: 'assets/heroes/portrait/knight.webp', mage: 'assets/heroes/portrait/mage.webp', ranger: 'assets/heroes/portrait/ranger.webp', barbarian: 'assets/heroes/portrait/barbarian.webp', rogue: 'assets/heroes/portrait/rogue.webp', paladin: 'assets/heroes/portrait/paladin.webp', ninja: 'assets/heroes/portrait/ninja.webp', witch: 'assets/heroes/portrait/witch.webp', blackknight: 'assets/heroes/portrait/blackknight.webp', vampire: 'assets/heroes/portrait/vampire.webp', druid: 'assets/heroes/portrait/druid.webp', cleric: 'assets/heroes/portrait/cleric.webp' };
  const SVP_SHORT = { knight: '전방 부채꼴 성검 베기', barbarian: '되돌아오는 쌍도끼', mage: '폭발하는 화염구', rogue: '초고속 연속 단검', ranger: '관통 일제 화살', paladin: '성스러운 망치 강타', ninja: '그림자 수리검 난사', witch: '별빛 연쇄 폭발', blackknight: '심연 회전 대검', vampire: '흡혈 연속 발톱', druid: '자연의 가시 관통', cleric: '축복의 빛 부채꼴' };
  /* v53: 5판 단위 6챕터 바이옴 — 기본은 스테이지 챕터, 칩을 누르면 이번 판만 다른 바이옴으로 출전 */
  const _chap = (W.svChapterFor ? W.svChapterFor(stage || 1) : { theme: 'forest', ko: '', tag: '' });
  const _curMap = (opts.map && W.SV_THEMES && W.SV_THEMES[opts.map]) ? opts.map : _chap.theme;
  const _mapChips = (W.SV_THEME_ORDER || ['forest', 'desert', 'ruins']).map(k => { const th = (W.SV_THEMES && W.SV_THEMES[k]) || { ko: k, col: '#7FF3BF' }; return '<button type="button" class="arc-sv-map' + (k === _curMap ? ' on' : '') + '" data-sv-map="' + k + '" style="--mc:' + th.col + '" title="' + esc(th.ko) + '">' + esc(th.short || th.ko) + '</button>'; }).join('');
  const _mapSubTxt = (_chap.ko ? _chap.ko + ' · ' : '') + (((W.SV_THEMES && W.SV_THEMES[_curMap]) || {}).sub || '') + (opts.map ? ' · 이번 판 선택' : '');
  /* v51(기준표 §8): 준비 화면에서 3분 · 10분 · 무한 모드를 바로 노출 */
  const _curMode = (opts.mode === 'regular' || opts.mode === 'infinite') ? opts.mode : 'quick';
  /* v127: 모드 칩 aria-pressed 로 선택 상태 명시 + 딥틸/웜크림/허니골드 대비 강화(ensureSvPrepV127Style) */
  const _modeChips = [['quick', '3분'], ['regular', '10분'], ['infinite', '무한']].map(q => '<button type="button" class="arc-sv-map svp-mode' + (q[0] === _curMode ? ' on' : '') + '" data-svp-mode="' + q[0] + '" aria-pressed="' + (q[0] === _curMode ? 'true' : 'false') + '">' + q[1] + '</button>').join('');
  const _modeSub = _curMode === 'quick' ? '2:30에 이어서 계속하기 팝업!' : _curMode === 'regular' ? '10분 정규 도전' : '무한 생존';
  body.innerHTML = '<div class="svp-head"><b>STAGE ' + (stage || 1) + ' · 출전 모험가 선택</b><span>클래스를 누르면 바로 출전!</span></div>' +
    '<div class="arc-sv-modes svp-modes"><span>모드</span>' + _modeChips + '<em class="svp-map-sub" id="svpModeSub">' + esc(_modeSub) + '</em></div>' +
    '<div class="arc-sv-modes arc-sv-maps svp-maps"><span>바이옴</span>' + _mapChips + '<em class="svp-map-sub" id="svpMapSub">' + esc(_mapSubTxt) + '</em></div>' +
    '<div class="svp-up" id="svpUpPanel">' + svUpPanelHtml('svprep') + '</div>' +
    '<div class="svp-grid">' +
    Object.keys(S).map(k => { const st = S[k]; const c = D.HERO_CLASSES[k] || {};
      /* v150(#66375 · 44071): 초상화 로드 실패·중단 시 캐릭터가 사라지던 문제 — display:none 대신 같은 클래스 무기 아이콘으로 폴백,
         크기(width/height) 고정 + eager 디코딩 + 열 때 12장 전체 프리로드 */
      const _fbArt = (window.SV_ART_URL = window.SV_ART_URL || {}); const _fbSrc = (function(){ try { const tmp = svImg(st.weapon, 'svp-thumbfb').match(/src="([^"]+)"/); return tmp ? tmp[1] : 'assets/icons/chibi/128/fish_clown.png' + AV; } catch (eF) { return 'assets/icons/chibi/128/fish_clown.png' + AV; } })();
      const art = SVP_ART[k] ? '<img class="svp-img" src="' + SVP_ART[k] + AV + '" width="44" height="44" loading="eager" decoding="async" data-fb="' + _fbSrc + '" alt="" draggable="false" onerror="if(window.__svpArtFallback)window.__svpArtFallback(this);">' : svImg(st.weapon, 'svp-img');
      /* v117(#58446·43722): 3줄씩 깨지던 카드 → 이름 + 스킬 1줄 + 핵심 수치 1줄(말줄임) */
      /* v149(#66231): 카드 .on 활성 테두리 제거 — 모든 클래스 카드는 동등한 기본 테두리만 */
      return '<button type="button" class="svp-card" data-sv-pick="' + k + '" style="--hc:' + (c.color || '#ffd45e') + '">' +
        '<span class="svp-art" style="--hc:' + (c.color || '#ffd45e') + '">' + art + '</span>' +
        '<span class="svp-tx"><b>' + esc(st.ko) + '</b>' +
        '<span class="svp-weapon">' + esc(st.wname) + '</span></span>' +
        '<em class="svp-stat" title="' + esc((SVP_SHORT[k] ? SVP_SHORT[k] + ' · ' : '') + st.bonus) + '">' + esc(SVP_STAT_V117[k] || st.bonus) + '</em>' +
        '</button>'; }).join('') + '</div>';
  try { body.scrollTop = 0; } catch (e) {}
  /* v150: 초상화 12장 프리로드(열 때 즉시) — 첫 프레임 빈칸/깜빡임·중단 로드 0 */
  try { Object.keys(SVP_ART).forEach(k => { try { const im = new Image(); im.src = SVP_ART[k] + AV; } catch (eI) {} }); } catch (eP2) {}
  const m = $('#svPrepModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
AUI.closeSurvivalPrep = function(){ const m = $('#svPrepModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
/* v127: 출전 선택창 모드(3분/10분/무한) 칩 대비 — 선택=딥틸 채움 + 웜크림 글씨 + 허니골드 링 / 미선택=웜크림 + 딥틸 글씨 (1톤 유지) */
let _svpV127Style = false;
function ensureSvPrepV127Style(){
  if (_svpV127Style) return; _svpV127Style = true;
  try {
    if (document.getElementById('svPrepV127Style')) return;
    const st = document.createElement('style'); st.id = 'svPrepV127Style';
    st.textContent = [
      'html body #svPrepModal .svp-modes .svp-mode{background:#F1EDE6!important;color:#2F3D3B!important;box-shadow:inset 0 0 0 1px rgba(47,61,59,.18)!important;font-weight:900!important;}',
      'html body #svPrepModal .svp-modes .svp-mode.on{background:#0D7A70!important;color:#FFFBEF!important;box-shadow:inset 0 0 0 2px #E0A21A,0 2px 6px rgba(13,90,80,.3)!important;text-shadow:none!important;}',
      'html body #svPrepModal .svp-modes .svp-map-sub{color:#4B5A58!important;font-weight:700!important;}',
      'html body #arcadeResult .res-bonus-line{display:block;max-width:100%;padding:4px 12px;border-radius:999px;background:#F3EFE8;color:#2F3D3B;font-size:12px;font-weight:800;line-height:1.35;text-align:center;word-break:keep-all;}',
      'html body #arcadeResult .res-record{display:block;font-size:12px;font-weight:900;color:#8A5A00;line-height:1.3;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

AUI.startFromHub = function(gameId, stage, opts){
  if (AUI.hubMode.hotMode && !D.arcadeHotInfo().active) { UI.toast('지금은 핫타임이 아니에요! 상시 모드로 플레이할 수 있어요.', 'warn'); }
  AUI.closeHub(true);
  if (D.app && D.app.enterArcade) D.app.enterArcade(gameId, stage, opts || {});
  else { W.arcadeStart(gameId, stage, opts || {}); }
};

/* ---------------- 오락실 인게임 UI ---------------- */
AUI.currentGame = null;
AUI.showGameUI = function(gameId){
  AUI.currentGame = gameId;
  const hint = $('#rushHud .rush-hint');
  if (gameId === 'rush' && hint) {
    hint.classList.remove('warning');
    hint.textContent = '좌우로 움직여 파란 게이트를 통과하세요';
    hint.hidden = false;
  }
  const p = $('#arcadePlay'); if (p) { p.classList.add('show'); p.setAttribute('data-game', gameId); p.setAttribute('aria-hidden', 'false'); }
  ['rushHud', 'petdokuHud', 'survivalHud', 'match3Hud', 'moleHud'].forEach(id => { const el = $('#' + id); if (el) el.classList.toggle('on', id === gameId + 'Hud'); });
  if (gameId === 'petdoku') AUI.renderPetdoku();
  if (gameId === 'match3') { try { if (W.match3State) { const st = W.match3State(); if (!st.active && W.startMatch3) W.startMatch3(W.arcade.stage || 1); } } catch (e) {} }
  if (gameId === 'mole') { try { if (W.moleUiSync) W.moleUiSync(); } catch (e) {} }
  if (gameId === 'survival') { AUI.svChestShown = null; AUI.svDraftKey = null; AUI.svOfferShown = false; AUI.svChestKey = null; AUI.svChestState = null; if (AUI._reelTimer) { clearInterval(AUI._reelTimer); AUI._reelTimer = null; } if (AUI._chestAutoTimer) { clearTimeout(AUI._chestAutoTimer); AUI._chestAutoTimer = null; } }
  if (gameId === 'rush') AUI.rushInit();
  AUI._lastHudT = 0;
};
AUI.exitGameToField = function(){
  /* v9.9 (#41970): 결과 모달 '광장으로' → 오락실 허브가 아니라 3D 광장 필드로 바로 복귀 (exitArcade(false)) */
  const p = $('#arcadePlay'); if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
  try { if (AUI.closeHub) AUI.closeHub(true); } catch (e) {}
  if (D.app && D.app.exitArcade) D.app.exitArcade(false); else { W.arcadeQuit(); }
  AUI.currentGame = null;
};
AUI.exitGameToHub = function(){
  const p = $('#arcadePlay'); if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
  if (D.app && D.app.exitArcade) D.app.exitArcade(true); else { W.arcadeQuit(); }
  AUI.currentGame = null;
  AUI.openHub();
};
/* --- 러시 HUD --- */
AUI.rushInit = function(){ AUI._rushStage = 0; const df = $('#rushDamageFlash'); if (df) df.style.opacity = '0'; };
AUI.renderRushHud = function(hud){
  const r = hud.rush; if (!r) return;
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
  const hint = $('#rushHud .rush-hint');
  if (hint) {
    const rush = W.arcade.rush;
    const warning = rush.boss?.alive && rush.boss.warning;
    hint.hidden = !warning && rush.t > 5;
    hint.classList.toggle('warning', !!warning);
    const message = warning ? '돌진 직전! 보스를 집중 공격하세요' : '좌우로 움직여 파란 게이트를 통과하세요';
    if (hint.textContent !== message) hint.textContent = message;
  }
  set('#rushStage', 'STAGE ' + r.stage); set('#rushSquad', '×' + r.squad); set('#rushKills', r.kills + '킬');
  { const lvEl = $('#rushLv'); const rr = W.arcade.rush || {}; if (lvEl) { const lt = 'Lv.' + (rr.lv || 1) + ' · ' + (rr.weaponName || '기본 블래스터') + ((rr.wLv || 0) > 1 ? ' ×' + rr.wLv : ''); if (lvEl.textContent !== lt) lvEl.textContent = lt; } } /* v84: 성장 배지 */
  const pf = $('#rushProgressFill'); if (pf) pf.style.width = Math.round(r.progress * 100) + '%';
  /* v99(#55598): 보스 HP 바가 겹치는 좌상단 무기 칩은 숨김 — HP 바가 거대 보스 머리 위 상단에 깔끔하게 */
  { const ap = document.querySelector('#arcadePlay'); if (ap) ap.classList.toggle('rush-boss-on', !!r.boss); }
  /* v164: 보스 HP 바 단일화 — LAST WAR HUD(#lwProg · 보스전 #lwBossBar.on)가 있으면 구 「보스 1페이즈 99/99」 바(#rushBoss)는 중복이므로 켜지 않는다 */
  const boss = $('#rushBoss'); if (boss) { const lwHudOn = !!document.querySelector('#lwProg, #lwBossBar.on'); boss.classList.toggle('on', !!r.boss && !lwHudOn); if (r.boss) { const bf = $('#rushBossFill'); if (bf) bf.style.width = Math.max(0, Math.round(r.boss.hp / r.boss.maxHp * 100)) + '%'; set('#rushBossTxt', Math.round(r.boss.hp) + ' / ' + Math.round(r.boss.maxHp)); const ph = r.boss.phase || 1; boss.classList.toggle('p2', ph >= 2); set('#rushBossPhase', ph >= 2 ? '2페이즈 · 격노' : '1페이즈'); } }
};
/* --- 펫도쿠 DOM 보드 --- */
const PD_COLORS = ['#7FF0C4', '#7FCBFF', '#FFE45C', '#FFB27A', '#C8A8FF', '#FF9DBE', '#7FF2E6', '#FFCE7A'];
const PD_PAL = [
  { bg: '#A8F5D2', bd: '#17A26C' }, { bg: '#A8DCFF', bd: '#1E7BE8' }, { bg: '#FFEE8C', bd: '#E0A400' }, { bg: '#FFC79E', bd: '#F26A1B' },
  { bg: '#D6C0FF', bd: '#7A46E8' }, { bg: '#FFB8CE', bd: '#E8386E' }, { bg: '#9FF2EA', bd: '#0F9E94' }, { bg: '#FFDC9C', bd: '#E07A10' }
];
AUI.pdMode = 'x'; AUI.pdAutoX = true; AUI.pdHintMax = 3;
function pdPetKey(r, c){ const keys = ['cat', 'bunny', 'panda', 'fox', 'dog', 'penguin', 'tiger', 'koala'].filter(k => D.PETS[k]); return keys[(r + c * 2) % keys.length] || (D.leader() || { key: 'dog' }).key; }
AUI.renderPetdoku = function(){
  const p = W.arcade.pd; const board = $('#pdBoard'); if (!p || !board) return;
  const n = p.n; board.style.setProperty('--n', n);
  const prev = AUI._pdPrev || [];
  board.innerHTML = '';
  const frag = document.createDocumentFragment();
  const regAt = (r, c) => (r < 0 || c < 0 || r >= n || c >= n) ? -1 : p.regions[r * n + c];
  const rem = Math.max(0, AUI.pdHintMax - (p.hints || 0));
  // v9.4: 영역별 완료 체크 (각 색 영역에 펫이 정확히 1마리 배치되면 완료)
  const regCount = {}; const regPet = {};
  for (let i = 0; i < n * n; i++) if (p.grid[i] === 2) { const rg = p.regions[i]; regCount[rg] = (regCount[rg] || 0) + 1; regPet[rg] = i; }
  let doneRegions = 0, placedPets = 0;
  Object.keys(regCount).forEach(rg => { placedPets += regCount[rg]; if (regCount[rg] === 1) doneRegions++; });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const idx = r * n + c; const reg = p.regions[idx]; const v = p.grid[idx]; const pal = PD_PAL[reg % PD_PAL.length];
    const isJust = prev[idx] !== v && (v === 1 || v === 2);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pd-cell' + (v === 1 ? ' x' : '') + (v === 2 ? ' pet' : '') + (isJust ? ' just' : '') + (v === 2 && regCount[reg] === 1 ? ' rdone' : '') + (v === 1 ? ' muted' : '');
    // v9.5: 깨끗한 시작 보드 + 1단계 첫 펫 자리 펄스 힌트
    if (p.stage === 1 && placedPets === 0 && p.mistakes === 0 && !p.done && !p.hints && v === 0 && r === 0 && c === p.solution[0]) b.classList.add('pd-first');
    // v9.5 (#39891): 자동 × 스윕 캐스케이드 — 방금 표시된 × 칸들이 물결치며 팝
    if (v === 1 && p._sweepIdxs && p._sweepIdxs.indexOf(idx) >= 0 && (performance.now() - (p._sweepAt || 0)) < 1100) { b.classList.add('just-x'); b.style.setProperty('--si', p._sweepIdxs.indexOf(idx)); }
    let sh = '0 4px 0 rgba(58,42,26,.26), inset 0 2px 0 rgba(255,255,255,.55), inset 0 -3px 0 rgba(58,42,26,.12), inset 0 0 0 3px ' + pal.bd;
    if (regAt(r - 1, c) !== reg) sh += ', inset 0 6px 0 0 ' + pal.bd;
    if (regAt(r + 1, c) !== reg) sh += ', inset 0 -6px 0 0 ' + pal.bd;
    if (regAt(r, c - 1) !== reg) sh += ', inset 6px 0 0 0 ' + pal.bd;
    if (regAt(r, c + 1) !== reg) sh += ', inset -6px 0 0 0 ' + pal.bd;
    // v9.5 (Meowdoku 스펙): × 제외 칸은 영역 '진한 색 + 흰 ×', 열린 칸은 파스텔 그대로 선명하게, 완료 영역의 다른 칸은 살짝 가라앉힘
    const regDone = regCount[reg] === 1;
    if (v === 1) { b.style.background = pal.bd; sh = 'inset 0 0 0 2px rgba(255,255,255,.55), 0 3px 0 rgba(58,42,26,.16)'; }
    else { b.style.background = pal.bg; }
    if (regDone && v !== 2) b.classList.add('dimreg');
    b.style.boxShadow = sh;
    b.setAttribute('data-r', r); b.setAttribute('data-c', c); b.setAttribute('aria-label', r + 1 + '행 ' + (c + 1) + '열');
    b.innerHTML = v === 2 ? '<span class="pd-petwrap"><img src="' + W.portrait(pdPetKey(r, c)) + '" alt="팡팡 펫">' + (regCount[reg] === 1 ? '<i class="pd-rcheck">✓</i>' : '') + '</span>' : v === 1 ? '<i class="pd-x">×</i>' : '<span class="pd-dot"></span>';
    if (p.cell && p.cell.r === r && p.cell.c === c && p.lastReason === 'conflict' && p.shakes) b.classList.add('shake');
    frag.appendChild(b);
  }
  board.appendChild(frag);
  AUI._pdPrev = p.grid.slice();
  /* v9.8-C: 3초 비주얼 인트로 힌트 (규칙 1·2·3을 한 번에 보여 주고 사라짐) */
  try {
    if (!p._introDone) {
      p._introDone = true;
      const hud = $('#petdokuHud');
      if (hud) {
        const oldI = hud.querySelector('.pd-intro3'); if (oldI) oldI.remove();
        const it = document.createElement('div'); it.className = 'pd-intro3';
        it.innerHTML = '① 탭 1번 = × 표시 &nbsp;② 탭 2번 = 펫 배치<br>③ 한 줄·한 칸에 펫은 딱 1마리! 서로 닿지 않게!';
        hud.appendChild(it);
        setTimeout(() => { try { it.remove(); } catch (e) {} }, 3100);
      }
    }
  } catch (e) { try { window.__v98err = 'pdi:' + (e && e.stack || e); } catch (er) {} }
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#pdStage', 'STAGE ' + p.stage + ' · ' + n + '×' + n); set('#pdMistakes', '실수 ' + p.mistakes + ' / 6'); set('#pdTime', fmtTime(p.time));
  const hb = $('#pdHintBtn'); if (hb) { hb.textContent = '힌트 (' + rem + ')'; hb.disabled = rem <= 0; }
  const hp = $('#pdHints'); if (hp) hp.textContent = '';
  const rule = $('#pdRule');
  if (rule) {
    const regTotal = new Set(p.regions).size;
    // v9.5 (Meowdoku 스펙): 작은 규칙 카드 3장 + 진행 알약 — 위반/완료에 따라 은은하게 강조
    const viol = p.lastReason === 'conflict' && (p.shakes || 0) > 0 && (performance.now() - (p.cell ? 0 : 1)) < 1;
    const hl = p.lastReason === 'conflict' ? ' hot' : '';
    rule.innerHTML = '<span class="pd-rcard' + hl + '">색상당 펫 1마리</span><span class="pd-rcard">열과 행당 펫 1마리</span><span class="pd-rcard' + hl + '">펫은 서로 닿을 수 없어요</span><span class="pd-prog">펫 ' + placedPets + '/' + regTotal + '</span>';
  }
  document.querySelectorAll('[data-pd-mode]').forEach(el => el.classList.toggle('on', el.getAttribute('data-pd-mode') === AUI.pdMode));
  const ax = $('#pdAutoX'); if (ax) { ax.classList.toggle('on', !!AUI.pdAutoX); ax.setAttribute('aria-pressed', AUI.pdAutoX ? 'true' : 'false'); }
};
UI.pdTapCell = function(r, c){
  const p = W.arcade.pd; if (!p || p.done) return null;
  const now = performance.now(); const last = AUI._pdLastTap;
  let res;
  const dblTap = !!(last && last.r === r && last.c === c && now - last.t < 380);
  if (dblTap) { AUI._pdLastTap = null; res = W.arcadePetdokuTap(r, c, 'place'); }
  else if (AUI.pdMode === 'pet') { AUI._pdLastTap = null; res = W.arcadePetdokuTap(r, c, 'place'); }
  else { AUI._pdLastTap = { r, c, t: now }; res = W.arcadePetdokuTap(r, c, 'x'); }
  // 자동 × 도우미: 펫을 놓으면 같은 행·열·영역의 빈 칸에 ×를 자동 표시
  if (res && !res.shake && p.grid[r * p.n + c] === 2 && AUI.pdAutoX) {
    const n = p.n; let changed = false; const reg = p.regions[r * n + c]; const marked = [];
    // 영역 안에서 가장 가까운 칸부터 물결처럼 × 자동 표시 (스윕 캐스케이드)
    const cand = [];
    for (let i = 0; i < n * n; i++) { const rr = (i / n) | 0, cc = i % n; if (p.grid[i] !== 0) continue; if (rr === r || cc === c || p.regions[i] === reg) cand.push({ i, d: Math.abs(rr - r) + Math.abs(cc - c) }); }
    cand.sort((a, b2) => a.d - b2.d);
    for (const q of cand) { p.grid[q.i] = 1; marked.push(q.i); changed = true; }
    p._sweepIdxs = marked; p._sweepAt = performance.now();
    if (changed && !res.won) {
      try { Sfx().pdMark && Sfx().pdMark(); Sfx().gemChime && Sfx().gemChime(Math.min(10, marked.length)); } catch (e) {}
      if (marked.length >= 4) { try { Sfx().m3Combo && Sfx().m3Combo(4); } catch (e) {} AUI.pdSparkle(r, c, 12); }
      if (p.won || true) { /* 영역 완료 시 스파클 */ }
    }
  }
  if (res && res.shake) { p.lastReason = 'conflict'; AUI.renderPetdoku(); }
  else { if (p.lastReason === 'conflict') p.lastReason = null; AUI.renderPetdoku(); }
  if (res && res.won) { AUI.pdConfetti(); try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {} }
  return res;
};
AUI.pdSparkle = function(r, c, n){
  const wrap = document.querySelector('#petdokuHud .pd-wrap'); if (!wrap) return;
  const board = document.querySelector('#pdBoard'); if (!board) return;
  const p = W.arcade.pd; const N = p ? p.n : 4;
  const br = board.getBoundingClientRect(), wr = wrap.getBoundingClientRect(); const sz = br.width / N;
  for (let i = 0; i < (n || 8); i++) {
    const el = document.createElement('i'); el.className = 'pd-spark';
    const a = Math.random() * Math.PI * 2, d = sz * (0.4 + Math.random() * 0.8);
    el.style.left = (br.left - wr.left + (c + 0.5) * sz) + 'px'; el.style.top = (br.top - wr.top + (r + 0.5) * sz) + 'px';
    el.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px'); el.style.setProperty('--dy', (Math.sin(a) * d).toFixed(0) + 'px');
    wrap.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 620);
  }
};
AUI.pdConfetti = function(){
  const layer = $('#pdConfetti'); if (!layer || AUI._pdConfettiT) return;
  layer.innerHTML = '';
  for (let i = 0; i < 44; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = PD_COLORS[i % PD_COLORS.length]; s.style.animationDelay = (Math.random() * 0.5) + 's'; s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); layer.appendChild(s); }
  layer.classList.add('on');
  AUI._pdConfettiT = setTimeout(() => { layer.classList.remove('on'); layer.innerHTML = ''; AUI._pdConfettiT = null; }, 3200);
};
/* --- 서바이벌 HUD --- */
const SV_ICONS = { slash: 'sword', aura: 'aura', holy: 'sword', bolt: 'bolt', boom: 'boom', daggerfan: 'dash', arrow: 'target' };
const SV_PICONS = { might: 'bolt', wind: 'dash', blast: 'target', swift: 'spin', hawk: 'target', life: 'heart' };
/* v10.5: MASTER-ARTPACK-08(survival-aqua) 3D 클레이 WebP 아이콘 24종 (기본 12 + 진화 6 + 신규 4무기·2패시브)
   구 v105-sv-icons/·sv-w-*.png 자산은 삭제하지 않고 보존(fallback). */
const SV_ART = { slash: 'holy_slash', holy: 'sword', boom: 'axe', bolt: 'fireball', daggerfan: 'dagger', arrow: 'arrow', aura: 'aura', whip: 'whip', lightning: 'lightning', ice: 'ice_lance', boomerang: 'boomerang', might: 'power', wind: 'boots', blast: 'orb', swift: 'gauntlet', hawk: 'eye', life: 'heart', magnet: 'magnet', clover: 'clover' };
const SV_ART_EVO = { slash: 'celestial_slash', holy: 'celestial_sword', boom: 'typhoon_axes', bolt: 'hellfire_meteor', daggerfan: 'thousand_daggers', arrow: 'starlight_bow', aura: 'sanctuary_barrier' };
const SV_PNG = { slash: 'sv-w-sword', holy: 'sv-w-sword', boom: 'sv-w-axe', bolt: 'sv-w-fireball', daggerfan: 'sv-w-dagger', arrow: 'sv-w-arrow', aura: 'sv-w-aura', might: 'sv-p-power', wind: 'sv-p-boots', blast: 'sv-p-orb', swift: 'sv-p-gauntlet', hawk: 'sv-p-eye', life: 'sv-p-heart' };
const SV_ART_BASE = 'assets/artpack/survival-aqua/';
function svImg(id, cls, evolved){
  const art = evolved && SV_ART_EVO[id] ? SV_ART_EVO[id] : SV_ART[id];
  /* v81: 매핑 누락 시에도 단색 선 SVG 금지 — 보유 3D survival-aqua 아이콘으로 폴백 */
  if (!art) { const fb3 = id === 'slash' ? 'holy_slash' : (SV_ART.holy || 'sword'); return '<img class="sv-ic ' + (cls || '') + (evolved ? ' evo-ic' : '') + '" src="' + SV_ART_BASE + fb3 + '.webp' + AV + '" alt="" draggable="false">'; }
  return '<img class="sv-ic ' + (cls || '') + (evolved ? ' evo-ic' : '') + '" src="' + SV_ART_BASE + art + '.webp' + AV + '" alt="" draggable="false" onerror="this.onerror=null;this.src=\'assets/minigames/' + (SV_PNG[id] || 'sv-w-sword') + '.png' + AV + '\'">';
}
W.SV_PNG = SV_PNG; W.SV_ART = SV_ART; W.SV_ART_EVO = SV_ART_EVO;
/* v10.10(?v=41): 보물 상자 릴 — 글자만 찍던 릴에 실제 아이템/무기 아이콘 이미지(boosters-a WebP · 진화 survival-aqua WebP)를 함께 표시 */
const SV_REEL_KINDS = ['coins', 'heal', 'buff', 'magnet', 'upgrade', 'evo'];
const SV_REEL_META = { coins: ['boosters-a', 'bonus_coins', '코인'], heal: ['boosters-a', 'healing_potion', '체력 +45'], buff: ['boosters-a', 'double_point', '공격 +25%'], magnet: ['boosters-a', 'coin_magnet', '젬 흡입'], upgrade: ['boosters-a', 'gold_hammer', '무기 강화'] };
function svReelPic(rw){
  if (rw && rw.kind === 'evo') { const art = (rw.wid && SV_ART_EVO[rw.wid]) || 'celestial_sword'; return SV_ART_BASE + art + '.webp' + AV; }
  const m = SV_REEL_META[rw && rw.kind] || SV_REEL_META.coins; return 'assets/artpack/' + m[0] + '/' + m[1] + '.webp' + AV;
}
function svReelLabel(rw){ if (!rw) return '★'; if (rw.kind === 'evo') return '진화!'; const m = SV_REEL_META[rw.kind]; return m ? m[2] : (rw.label || ''); }
function svReelHtml(rw){ return '<img class="reel-ic" src="' + svReelPic(rw) + '" alt="" draggable="false"><b class="reel-lb">' + esc(svReelLabel(rw)) + '</b>'; }
AUI.renderSurvivalHud = function(sv){
  if (!sv) return;
  const set = (id, v, prop) => { const e = $(id); if (!e) return; if (prop) { if (e.style[prop] !== v) e.style[prop] = v; } else if (e.textContent !== String(v)) e.textContent = v; };
  const low = sv.hp > 0 && sv.hp <= sv.maxHp * 0.25;
  const stats = $('#survivalHud .sv-stats');
  if (stats) stats.classList.toggle('low', low);
  if (!$('#svZone')) {
    const zone = document.createElement('span');
    zone.id = 'svZone';
    $('#survivalHud .sv-top').insertBefore(zone, $('#svExit'));
  }
  /* v82: 챕터 배지 — 5판 단위 6바이옴 전환을 HUD 알약에도 표시 (예: 2챕터 · 황금 사막) */
  const _zoneTxt = low ? '체력 주의' : ((sv.chapterIdx != null ? (sv.chapterIdx + 1) + '챕터 · ' : '') + (sv.mapName || ''));
  set('#svZone', _zoneTxt);
  if (sv.chapterIdx != null && $('#svZone').getAttribute('data-ch') !== String(sv.chapterIdx)) $('#svZone').setAttribute('data-ch', String(sv.chapterIdx));
  $('#svZone').classList.toggle('low', low);
  set('#svTimer', fmtTime(sv.t) + ' / ' + (sv.mode === 'infinite' ? '∞' : fmtTime(sv.limit)));
  const tf = $('#svTimerFill'); if (tf) { const _tfw = (sv.mode === 'infinite' ? 100 : Math.min(100, sv.t / sv.limit * 100)) + '%'; if (tf.style.width !== _tfw) tf.style.width = _tfw; }
  set('#svHp', Math.max(0, sv.hp) + '/' + sv.maxHp); const hf = $('#svHpFill'); if (hf) { const _hfw = Math.max(0, Math.min(100, sv.hp / sv.maxHp * 100)) + '%'; if (hf.style.width !== _hfw) hf.style.width = _hfw; }
  set('#svLv', 'Lv.' + sv.lvl); const xf = $('#svXpFill'); if (xf) { const _xfw = Math.min(100, Math.round(sv.xp / sv.xpNeed * 100)) + '%'; if (xf.style.width !== _xfw) xf.style.width = _xfw; }
  set('#svKills', sv.kills + ' 처치'); set('#svGems', sv.gems + ' 젬'); const sgEl = $('#svGold'); if (sgEl) { const gtxt = '생존 골드 ' + (sv.gold || 0); if (sgEl.textContent !== gtxt) sgEl.textContent = gtxt; }
  const wh = $('#svWeapons');
  if (wh) {
    /* v50(#48698): 27px 칸에 겹치지 않는 레벨 배지(1/2/3) — 진화는 골드 ★ */
    const pip = (lv, evo, kind) => evo ? '<b class="sv-lv ' + kind + '-lv evo-lv">★</b>' : '<b class="sv-lv ' + kind + '-lv">' + Math.max(1, Math.min(kind === 'p' ? 5 : 3, lv | 0)) + '</b>'; /* v160(#68153): 자석 문장 패시브 5단계 표시 */
    let html = '';
    for (let i = 0; i < 6; i++) { const w = sv.weapons[i]; if (w) { const def = W.SV_WEAPONS[w.id] || {}; const pv = def.evo ? (sv.passives[def.evo.passive] || 0) : 0; const ready = !!(def.evo && w.lvl >= 3 && !w.evolved && pv >= 2); html += '<span class="sv-sq w' + (w.evolved ? ' evo' : '') + (ready ? ' ready' : '') + '" data-wid="' + w.id + '" title="' + esc(w.ko) + '">' + svImg(w.id, 'sv-ic-w', !!w.evolved) + pip(w.lvl, !!w.evolved, 'w') + (ready ? '<em class="sv-star">★</em>' : '') + (w.evolved ? '<em class="sv-evo-tag">EVO</em>' : '') + '</span>'; } else html += '<span class="sv-sq empty"></span>'; }
    const pids = Object.keys(sv.passives || {});
    for (let i = 0; i < 6; i++) { const id = pids[i]; if (id) { html += '<span class="sv-sq p" data-pid="' + id + '" title="' + esc((W.SV_PASSIVES[id] || {}).ko || id) + '">' + svImg(id, 'sv-ic-p') + pip(sv.passives[id], false, 'p') + '</span>'; } else html += '<span class="sv-sq empty p"></span>'; }
    html = '<div class="sv-slotgrid">' + html + '</div>';
    if (wh.innerHTML !== html) wh.innerHTML = html;
  }
  const boss = $('#svBoss'); if (boss) { boss.classList.toggle('on', !!sv.boss); boss.classList.toggle('final', !!(sv.boss && sv.boss.final)); if (sv.boss) { const bf = $('#svBossFill'); if (bf) { const _bfw = Math.max(0, Math.round(sv.boss.hp / sv.boss.maxHp * 100)) + '%'; if (bf.style.width !== _bfw) bf.style.width = _bfw; } set('#svBossTxt', sv.boss.hp + ' / ' + sv.boss.maxHp); const bn = boss.querySelector('b'); if (bn) bn.textContent = sv.boss.final ? '최종 보스' : '보스'; } }
  const df = $('#svDamageFlash'); if (df) { /* v181 병렬 3: 10Hz 무조건 opacity 쓰기 → 값 바뀔 때만 */ const _dfo = String(Math.min(0.5, sv.damageFlash || 0)); if (df.style.opacity !== _dfo) df.style.opacity = _dfo; }
  // 레벨업 3장 카드
  const draft = $('#svDraft');
  if (sv.paused === 'draft' && sv.draft) {
    const key = sv.levelups + ':' + sv.draft.map(c => c.kind + (c.wid || c.pid || '')).join(',');
    if (AUI.svDraftKey !== key) {
      AUI.svDraftKey = key; draft.classList.add('on');
      const de = $('#svDraftEvo'); if (de) { de.innerHTML = evoStrip(); AUI.bindEvoStrip(); }
      try { draft.classList.remove('svf-open'); if (de) de.style.removeProperty('max-height'); } catch (eL) {}
      $('#svDraftCards').innerHTML = sv.draft.map((c, i) => '<button type="button" class="sv-card k-' + c.kind + (c.pair ? ' pair' : '') + '" data-sv-card="' + i + '"><span class="svc-ico">' + (c.kind === 'evo' ? svImg(c.wid, '', true) : c.wid ? svImg(c.wid) : c.pid ? svImg(c.pid) : UI.icon('spark')) + '</span>' + (c.pair ? '<i class="sv-pair">진화 짝꿍!</i>' : '') + '<b>' + esc(c.title) + '</b><span>' + esc(c.desc) + '</span><em>' + (c.kind === 'evo' ? '진화!' : c.kind === 'pup' ? '패시브' : '무기') + '</em></button>').join('');
      try { Sfx().cardShow && Sfx().cardShow(); } catch (e) {}
    }
  } else if (draft) { draft.classList.remove('on'); AUI.svDraftKey = null; }
  // 보물 상자 룰렛
  const chest = $('#svChest');
  if (sv.paused === 'chest') {
    /* v10.10(?v=41): 스핀 후 sv.chest=null 이 되어도 결과 오버레이를 유지 — '닫기' 또는 자동닫기에서 svChestClose() 가 S.paused=null 보장(영구 정지 소프트락 완치) */
    if (sv.chest) {
      if (AUI.svChestKey !== sv.t) {
        AUI.svChestKey = sv.t; chest.classList.add('on'); AUI.svChestState = 'rolling'; AUI.svChestPick = null;
        chest.querySelector('#svChestResult').innerHTML = ''; chest.querySelector('#svChestSpin').textContent = '돌리기!';
        const reels0 = chest.querySelectorAll('.reel'); reels0.forEach((r2, i) => { r2.classList.remove('won'); r2.innerHTML = svReelHtml({ kind: SV_REEL_KINDS[i % SV_REEL_KINDS.length] }); });
        chest.querySelector('#svChestReels').classList.add('rolling');
        AUI._reelTimer && clearInterval(AUI._reelTimer); AUI._reelTimer = null;
        if (AUI._chestAutoTimer) { clearTimeout(AUI._chestAutoTimer); AUI._chestAutoTimer = null; }
        let k = 0;
        AUI._reelTimer = setInterval(() => { k++; const reels = chest.querySelectorAll('.reel'); reels.forEach((r2, i) => { r2.innerHTML = svReelHtml({ kind: SV_REEL_KINDS[(k + i * 2) % SV_REEL_KINDS.length] }); }); }, 85);
      }
    } else if (AUI.svChestState === 'done') { chest.classList.add('on'); }
    else { chest.classList.remove('on'); }
  } else if (chest) {
    chest.classList.remove('on'); AUI.svChestKey = null; AUI.svChestState = null; AUI.svChestShown = null;
    AUI._reelTimer && clearInterval(AUI._reelTimer); AUI._reelTimer = null;
    if (AUI._chestAutoTimer) { clearTimeout(AUI._chestAutoTimer); AUI._chestAutoTimer = null; }
  }
  // v53: 스크립트 미니 웨이브 경고 배너 · 진화 완성 축하 배너
  const _bnHide = sv.paused === 'draft' || sv.paused === 'chest' || sv.paused === 'offer';
  const bn = $('#svBanner'); if (bn) { const b = (_bnHide || sv.evoBanner) ? null : sv.banner; /* v91: 진화 배너와 동시 노출 금지(1개만) */ if (b) { /* v181 병렬 3: 배너 노출 중 10Hz 마다 className 무조건 재대입(→ class 속성 mutation → body:has/관찰자 폭주) → 바뀔 때만 */ const _bcl = 'sv-banner on ' + (b.kind || ''); if (bn.className !== _bcl) bn.className = _bcl; const b1 = bn.querySelector('b'), b2 = bn.querySelector('span'); if (b1 && b1.textContent !== b.text) b1.textContent = b.text; if (b2 && b2.textContent !== b.sub) b2.textContent = b.sub; if (b.kind === 'chapter') { try { bn.setAttribute('data-ch', String(b.idx != null ? b.idx : (sv.chapterIdx != null ? sv.chapterIdx : ''))); } catch (e) {} } } else if (bn.className !== 'sv-banner') bn.className = 'sv-banner'; }
  const eb = $('#svEvoBanner'); if (eb) { const b = _bnHide ? null : sv.evoBanner; if (b) { if (eb.className !== 'sv-evobanner on') eb.className = 'sv-evobanner on'; const b1 = eb.querySelector('b'), b2 = eb.querySelector('span'); if (b1 && b1.textContent !== b.text) b1.textContent = b.text; if (b2 && b2.textContent !== b.name) b2.textContent = b.name; } else if (eb.className !== 'sv-evobanner') eb.className = 'sv-evobanner'; }
  // v53: LEVEL UP 더보기 펼침 시 하단 페이드 + 스크롤 힌트
  { const dEl = $('#svDraft'); const hint = $('#svDraftMore'); if (dEl) { const more = dEl.classList.contains('on') && !dEl.classList.contains('svf-open') && dEl.scrollHeight > dEl.clientHeight + 6 && (dEl.scrollTop + dEl.clientHeight < dEl.scrollHeight - 8); dEl.classList.toggle('has-more', !!more); if (hint) hint.classList.toggle('on', !!more); if (!dEl._sbBound) { dEl._sbBound = true; dEl.addEventListener('scroll', () => { const m2 = dEl.scrollHeight > dEl.clientHeight + 6 && (dEl.scrollTop + dEl.clientHeight < dEl.scrollHeight - 8); dEl.classList.toggle('has-more', m2); if (hint) hint.classList.toggle('on', m2); }, { passive: true }); } } }
  // 3분 클리어 이어가기 제안
  const offer = $('#svOffer');
  if (sv.paused === 'offer' && sv.offer) { offer.classList.add('on'); } else offer.classList.remove('on');
};
AUI.svChestSpin = function(){
  const res = W.arcadeChestSpin(); const chest = $('#svChest'); if (!res || !chest) return;
  AUI._reelTimer && clearInterval(AUI._reelTimer); AUI._reelTimer = null;
  const reels = chest.querySelectorAll('.reel');
  reels.forEach((r2, i) => { const rw = res.rewards[i % res.rewards.length]; r2.innerHTML = svReelHtml(rw || null); r2.classList.toggle('won', !!rw); });
  chest.querySelector('#svChestReels').classList.remove('rolling');
  /* v10.5: 보물 상자 보상 아이콘 → ARTPACK-09 boosters-a WebP (코인·회복·공격·자석·강화·진화) */
  /* v10.8(#45248): boosters-a/b 60종 아이콘 풀 확대 매칭 */
  const boostIc = { coins: 'bonus_coins', heal: 'healing_potion', buff: 'double_point', magnet: 'coin_magnet', upgrade: 'gold_hammer', evo: 'star_ticket', shield: 'shield_bubble', freeze: 'freeze_clock', revive: 'revival_feather', lightning: 'lightning_orb', rocket: 'row_rocket', points: 'double_point', ticket: 'star_ticket', bomb: 'cross_bomb' };
  const boostIcB = { ticket: 'festival_ticket', extra_move: 'extra_move', block: 'block_hammer', tidy: 'tidy_box', tile: 'tile_shuffle', potion: 'potion_flask', helix: 'helix_shield', reserve: 'block_reserve', drop: 'falling_drop' };
  const bIco = rw => {
    const k = rw && rw.kind;
    if (k === 'evo' && rw.wid && SV_ART_EVO[rw.wid]) return '<img class="sv-boost-ic" src="' + SV_ART_BASE + SV_ART_EVO[rw.wid] + '.webp' + AV + '" alt="" draggable="false">';
    if (boostIcB[k]) return '<img class="sv-boost-ic" src="assets/artpack/boosters-b/' + boostIcB[k] + '.webp' + AV + '" alt="" draggable="false">';
    const f = boostIc[k] || 'wild_cube'; return '<img class="sv-boost-ic" src="assets/artpack/boosters-a/' + f + '.webp' + AV + '" alt="" draggable="false">';
  };
  /* v51(기준표 §3 #48885·#48895): 텍스트만 띄우던 리빌 → 황금 빛줄기 + 컬러 아이템 아이콘 바운스 팝 + 수량 + 상승 효과음 */
  const _rwCol = k => k === 'evo' ? '#FFD45E' : k === 'coins' ? '#FFC83D' : k === 'heal' ? '#FF6B7A' : k === 'buff' ? '#FF8A4C' : k === 'magnet' ? '#63D8FF' : '#8CE690';
  const _rwHtml = res.rewards.map((rw, i) => {
    const main = String(rw.label || '').split(' · ')[0] || ''; const sub = String(rw.label || '').split(' · ').slice(1).join(' · ');
    const qm = main.match(/(?:[+＋]\s*\d+|\d+\s*(?:개|초|XP))/); const qty = qm ? qm[0].replace(/\s+/g, ' ') : '';
    const nm = main.replace(/(?:[+＋]\s*\d+|\d+\s*(?:개|초|XP))/, '').trim() || main || '보상';
    return '<span class="sv-rw pop" style="--i:' + i + ';--rc:' + _rwCol(rw.kind) + '"><i class="sv-rw-halo"></i>' + bIco(rw) + '<b>' + esc(nm) + '</b>' + (qty ? '<em>' + esc(qty) + '</em>' : '') + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
  }).join('');
  chest.querySelector('#svChestResult').innerHTML = '<div class="sv-reveal" aria-hidden="true"><i class="sv-goldburst"></i><i class="sv-beam"></i><i class="sv-beam b2"></i><i class="sv-beam b3"></i><i class="sv-beam b4"></i><i class="sv-beam b5"></i><i class="sv-spark s1"></i><i class="sv-spark s2"></i><i class="sv-spark s3"></i></div>' +
    (res.evolved ? '<span class="sv-evolved">EVOLVED!</span>' : '') + '<span class="sv-jackpot ' + (res.jackpot || res.evolved ? 'hot' : '') + '">' + (res.evolved ? '진화 성공! 무기가 초월했어요!' : res.jackpot ? 'JACKPOT! ×' + res.spins + ' 연속 보상!' : '보상 획득!') + '</span>' + '<div class="sv-rw-row">' + _rwHtml + '</div>';
  chest.classList.remove('reveal'); void chest.offsetWidth; chest.classList.add('reveal');
  /* 상승 아르페지오 — 상자 리빌 효과음 */
  try { Sfx().jingleLevel && Sfx().jingleLevel(); Sfx().gemChime && Sfx().gemChime(5); setTimeout(() => { try { Sfx().gemChime && Sfx().gemChime(9); } catch (e) {} }, 140); setTimeout(() => { try { Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {} }, 290); } catch (e) {}
  if (res.evolved) { const cf = $('#svChest'); if (cf) { cf.classList.remove('evolved-flash'); void cf.offsetWidth; cf.classList.add('evolved-flash'); } }
  chest.querySelector('#svChestSpin').textContent = '닫기';
  AUI.svChestState = 'done';
  /* v10.10(?v=41): 자동 닫기 — 버튼을 누르지 않아도 4.5초 뒤 닫히며 S.paused 해제(영구 일시정지 소프트락 방지) */
  if (AUI._chestAutoTimer) clearTimeout(AUI._chestAutoTimer);
  AUI._chestAutoTimer = setTimeout(() => { AUI._chestAutoTimer = null; if (AUI.svChestState === 'done') AUI.svChestClose(); }, 4500);
};
AUI.svChestClose = function(){
  if (AUI._chestAutoTimer) { clearTimeout(AUI._chestAutoTimer); AUI._chestAutoTimer = null; }
  if (AUI._reelTimer) { clearInterval(AUI._reelTimer); AUI._reelTimer = null; }
  const S = W.arcade.sv; let resumed = false;
  if (S) { if (W.arcadeChestClose) resumed = !!W.arcadeChestClose(); if (S.paused === 'chest') { S.paused = null; resumed = true; } }
  const chest = $('#svChest'); if (chest) { chest.classList.remove('on'); chest.classList.remove('reveal'); }
  AUI.svChestKey = null; AUI.svChestState = null; AUI.svChestShown = null;
  return resumed;
};

/* ---------------- 결과 카드 (아이콘 퍼스트) ---------------- */
AUI.showResult = function(res, gameId){
  const el = $('#arcadeResult'); if (!el || !res) return;
  const gid = res.gameId || gameId; const def = D.ARCADE_GAMES[gid] || { ko: '오락실' };
  const win = !!res.win; const stars = res.stars || 0;
  const petKey = res.pet || null;
  const _svr = gid === 'survival';
  const _rsh = gid === 'rush';
  const _m3 = gid === 'match3'; /* v57(기준표 §15-7): 매치-3 결과 모달도 3D 아이콘 카드로 */
  const _aq = gid === 'aqua'; /* v81: 3D 아쿠아 결과 카드 3D 그래픽 통일 */
  const _aqOc = _aq ? (res.outcome || (res.win ? 'clear' : 'eaten')) : '';
  const _aqEmblem = _aq ? (_aqOc === 'clear' ? 'milestones/grand_trophy' : _aqOc === 'settle' ? 'milestones/quest_board' : 'boosters-a/revival_feather') : '';
  const grantChips = (res.grants || []).map(gr => {
    const label = typeof gr === 'string' ? gr : gr.label;
    const reward = def.pityRewards?.find(r => r.id === gr.id);
    if (_svr) return '<span class="grant-chip">' + (/EXP|경험/i.test(label) ? '<img class="grant-3d" src="assets/artpack/suika/star.webp' + AV + '" alt="" draggable="false">' : '') + esc(label) + '</span>';
    /* v56(기준표 §11): 팡팡 러시! · 매치-3 결과 칩 — 단색 선 아이콘 대신 3D 글로시 이미지 */
    if (_rsh || _m3) return '<span class="grant-chip">' + (/EXP|경험/i.test(label) ? '<img class="v101-chip-ico" src="assets/artpack/suika/star.webp' + AV + '" alt="" draggable="false">' : '') + esc(label) + '</span>';
    /* v85: 전 게임 보상 칩 — 선 SVG → 3D 컬러 아이콘 */
    const _gl = String(label || ''); const _g3 = /진화 사탕|사탕/.test(_gl) ? 'assets/icons/chibi/128/evo_candy.png' : /티켓/.test(_gl) ? 'assets/icons/chibi/128/arcade_ticket.png' : /코인/.test(_gl) ? 'assets/icons/chibi/128/coin.png' : /보석/.test(_gl) ? 'assets/icons/chibi/128/gem.png' : 'assets/artpack/suika/star.webp';
    return '<span class="grant-chip"><img class="v101-chip-ico" src="' + _g3 + AV + '" alt="" draggable="false">' + esc(label) + '</span>';
  }).join('');
  const advance = !!win; /* v84: 30 상한 해제 — 승리하면 31+ 단계로 무한 연속 */
  const points = Number.isFinite(res.score) && res.score > 0 ? Math.round(res.score).toLocaleString('ko-KR') : '';
  try { ensureSvPrepV127Style(); } catch (e) {}
  const _svModeKo = (_svr && res.mode) ? ({ quick: '3분 도전', regular: '10분 정규', infinite: '무한 생존' }[res.mode] || null) : null;
  const _recLine = (res.newRecord && res.bestScore != null) ? ('신기록! ' + (_svr ? '최고 처치 ' : '최고 점수 ') + Math.round(res.bestScore).toLocaleString('ko-KR')) : '';
  const _rushDetail = _rsh ? (res.bonusDetail || res.bonus || '') : ''; /* v127: 팡팡 러시! 종료 보상 = 칩 1줄 + 보너스 상세 1줄 */
  el.innerHTML = '<div role="dialog" aria-labelledby="arcadeOutcome" class="res-card ' + (win ? 'win' : 'lose') + (_svr ? ' survival' : '') + (_rsh ? ' rush' : '') + (_m3 ? ' m3' : '') + '">' +
    /* v85: 결과 엠블럼 — 타일킹 등 전 게임 3D 트로피/깃털 WebP (UI.icon('trophy') 선 SVG 제거) */
    '<div class="res-emblem" id="resEmblem"><i class="res-halo"></i><img class="res-emblem-img" src="assets/artpack/' + (_aq ? _aqEmblem : (win ? 'milestones/grand_trophy' : 'boosters-a/revival_feather')) + '.webp' + AV + '" alt="" draggable="false"></div>' +
    '<span class="res-kicker">' + def.ko + ' · STAGE ' + res.stage + (_svModeKo ? ' · ' + _svModeKo : '') + (res.hotMult > 1 ? ' · <em>핫타임 ×2</em>' : '') + '</span>' +
    '<h3 id="arcadeOutcome" class="res-title">' + (win ? (stars >= 3 ? '완벽 클리어!' : '클리어!') : '아쉬워요!') + '</h3>' +
    (_rsh && !win && res.cause ? '<div class="res-cause">마지막 피격 · ' + esc(res.cause) + '</div>' : '') +
    '<div class="res-stars">' + ((_svr || _aq) ? starStr3D(stars, 3) : starStr(stars, 3)) + '</div>' +
    (points ? '<div class="res-score">점수 <strong>' + points + '</strong></div>' : '') +
    (_recLine ? '<div class="res-record">' + esc(_recLine) + '</div>' : '') +
    '<div class="res-chips">' +
      '<span class="chip coin' + (_rsh ? ' rush-hot' : '') + '"><img class="chip-ic-img v101-chip-ico" src="assets/icons/chibi/128/coin.png' + AV + '" alt="" draggable="false">+' + res.coins + '</span>' +
      (!_rsh && res.bonus ? '<span class="chip"><img class="chip-ic-img v101-chip-ico" src="assets/artpack/boosters-a/bonus_coins.webp' + AV + '" alt="" draggable="false">' + esc(res.bonus) + '</span>' : '') +
      (_rsh && res.buffTicketEarned ? '<span class="chip"><img class="chip-ic-img v101-chip-ico" src="assets/icons/chibi/128/gacha_ticket.png' + AV + '" alt="" draggable="false">버프 티켓 +' + res.buffTicketEarned + '</span>' : '') +
      (_rsh ? '' : (res.buffTickets ? '<span class="chip"><img class="chip-ic-img v101-chip-ico" src="assets/icons/chibi/128/gacha_ticket.png' + AV + '" alt="" draggable="false">버프 티켓 보유 ' + res.buffTickets + '</span>' : '')) +
      '<span class="chip xp"><img class="chip-ic-img v101-chip-ico" src="assets/artpack/suika/star.webp' + AV + '" alt="" draggable="false">마스터 +' + res.xp + ' XP</span>' +
    '</div>' +
    (_rushDetail ? '<div class="res-bonus-line">' + esc(_rushDetail) + '</div>' : '') +
    /* v163(#69063): 합류 친구 썸네일 — 종 이름과 1:1 인 종 아트 우선(UI.petJoinArt · 여우 = apple_fox) → 없으면 3D 포트레이트 */
    (petKey ? '<div class="res-pet"><img src="' + ((UI.petJoinArt && UI.petJoinArt(petKey)) || W.portrait(petKey)) + '" alt="' + esc(D.PETS[petKey] ? D.PETS[petKey].ko : petKey) + '"><b>' + esc(D.PETS[petKey] ? D.PETS[petKey].ko : petKey) + '</b><small>새 친구 합류!</small></div>' : '') +
    (grantChips ? '<div class="res-grants">' + grantChips + '</div>' : '') +
    (res.master && res.master.ups ? '<div class="res-master-up"><img class="chip-ic-img v101-chip-ico res-master-ic" src="assets/icons/chibi/128/trophy.png' + AV + '" alt="" draggable="false">오락실 마스터 Lv.' + res.master.lv + ' 달성! (코인 +' + Math.round((D.arcadeMasterBonus() - 1) * 100) + '%)</div>' : '') +
    (gid === 'survival' ? '<div id="resSvPanel" class="svu-panel res">' + svUpPanelHtml('res') + '</div>' : '') +
    '<div class="res-btns' + ((_svr || _aq) ? ' plain' : '') + '">' +
      /* v85: 결과 버튼 선 SVG 아이콘 제거 — CSS ::before 3D 아이콘으로 전 게임 통일 */
      '<button type="button" class="v9-btn' + (advance ? '' : ' solid') + '" data-res-again="1">한 번 더</button>' +
      (advance ? '<button type="button" class="v9-btn solid alt" data-res-next="1"><span>다음 단계</span></button>' : '') +
      '<button type="button" class="v9-btn" data-res-hub="1">오락실로</button>' +
      '<button type="button" class="v9-btn" data-res-home="1">광장으로</button>' +
    '</div></div>';
  el.classList.add('show'); el.setAttribute('aria-hidden', 'false');
  if (_svr || _aq || _rsh || _m3) { el.querySelectorAll('.res-emblem .ico').forEach(n => { try { n.remove(); } catch (e) {} }); }
  AUI._lastResult = { res, gid };
  el.scrollTop = 0;
  try { if (win) Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
};
/* v9.9 (#41958): Candy Crush / Anipang 풍 컴팩트 스테이지 사가 로드맵 (SVG) + 클리어한 스테이지 → 다음 스테이지로 펫 마커가 폴짝 이동 */
AUI.sagaRoadmapHtml = function(gid, res){
  try {
    const ag = ((D.game.arcade || {}).games || {})[gid] || {}; const stars = ag.stars || {};
    const clears = D.arcadeCounter ? D.arcadeCounter(gid) : 0;
    const cur = Math.max(1, Math.min(30, (res && res.stage) || 1));
    const won = !!(res && res.win);
    const nodes = [];
    for (let k = 1; k <= 5; k++) nodes.push({ type: 'stage', n: k });
    if (cur > 5) for (const n of [cur - 1, cur, cur + 1]) if (n > 5) nodes.push({ type: 'stage', n: Math.min(30, n) });
    nodes.push({ type: 'ms', n: 10, shape: 'gift' }); nodes.push({ type: 'ms', n: 30, shape: 'candy' }); nodes.push({ type: 'ms', n: 50, shape: 'crown' });
    const N = nodes.length; const VW = 320, VH = 78; const pts = nodes.map((nd, i) => ({ x: +(20 + i * ((VW - 40) / (N - 1))).toFixed(1), y: +(46 + (i % 2 ? -12 : 4)).toFixed(1) }));
    const dpath = pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
    let body = '';
    body += '<path d="' + dpath + '" fill="none" stroke="#1A1C20" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
    body += '<path d="' + dpath + '" fill="none" stroke="#FFC83D" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" stroke-linejoin="round"/>';
    const starPath = 'M0 -6.4 L1.9 -1.9 L6.8 -1.9 L2.9 1.1 L4.3 5.6 L0 2.9 L-4.3 5.6 L-2.9 1.1 L-6.8 -1.9 L-1.9 -1.9 Z';
    nodes.forEach((nd, i) => {
      const p = pts[i];
      if (nd.type === 'stage') {
        const s = Math.min(3, stars[nd.n] || 0); const done = s > 0 || (won && nd.n < cur); const isCur = nd.n === (won ? cur + 1 : cur);
        const fill = done ? '#FFC83D' : isCur ? '#3DE0FF' : '#2B3A55';
        const tc = done ? '#1A1C20' : '#fff';
        body += '<g class="saga-node' + (done ? ' done' : '') + (isCur ? ' cur' : '') + '" data-stage="' + nd.n + '">' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="13.5" fill="' + fill + '" stroke="#1A1C20" stroke-width="3.4"/>' +
          (isCur ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="17.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="3 4" opacity=".85"/>' : '') +
          '<text x="' + p.x + '" y="' + (p.y + 4.4) + '" text-anchor="middle" font-family="Lilita One, Jalnan, sans-serif" font-size="12.5" fill="' + tc + '">' + nd.n + '</text>' +
          (done ? '<g transform="translate(' + p.x + ',' + (p.y + 20) + ') scale(.62)">' + [0, 1, 2].map(k => '<path d="' + starPath + '" transform="translate(' + ((k - 1) * 13) + ',0)" fill="' + (k < Math.max(1, s) ? '#FFE033' : '#5A6272') + '" stroke="#1A1C20" stroke-width="2.2"/>').join('') + '</g>' : '') +
          '</g>';
      } else {
        const done = clears >= nd.n; const fill = done ? '#FFC83D' : '#3A2A55';
        let icon = '';
        if (nd.shape === 'gift') icon = '<rect x="-7" y="-3" width="14" height="10" rx="2" fill="' + (done ? '#FF3D9C' : '#8a7ab0') + '" stroke="#1A1C20" stroke-width="2"/><rect x="-8.5" y="-6.5" width="17" height="4.5" rx="1.5" fill="#FFE033" stroke="#1A1C20" stroke-width="2"/><path d="M0 -6.5v13.5" stroke="#1A1C20" stroke-width="2"/>';
        else if (nd.shape === 'candy') icon = '<circle r="5.6" fill="' + (done ? '#FF5FA8' : '#a07ab0') + '" stroke="#1A1C20" stroke-width="2"/><path d="M-5.6 0 L-10 -4 L-10 4 Z M5.6 0 L10 -4 L10 4 Z" fill="#FFE033" stroke="#1A1C20" stroke-width="1.8" stroke-linejoin="round"/>';
        else icon = '<path d="M-8 4 L-9 -4 L-3.5 0 L0 -6 L3.5 0 L9 -4 L8 4 Z" fill="' + (done ? '#FFE033' : '#9a8ac0') + '" stroke="#1A1C20" stroke-width="2" stroke-linejoin="round"/>';
        body += '<g class="saga-node ms' + (done ? ' done' : '') + '" data-ms="' + nd.n + '">' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="13.5" fill="' + fill + '" stroke="#1A1C20" stroke-width="3.4"/>' + '<g transform="translate(' + p.x + ',' + p.y + ')">' + icon + '</g>' +
          '<text x="' + p.x + '" y="' + (p.y + 27) + '" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="8.5" fill="' + (done ? '#FFE033' : '#C9D2E6') + '">' + nd.n + '클리어</text></g>';
      }
    });
    const startIdx = Math.max(0, nodes.findIndex(nd => nd.type === 'stage' && nd.n === cur));
    const nextIdx = Math.min(N - 1, startIdx + 1);
    const sp = pts[startIdx], np = won ? pts[nextIdx] : pts[startIdx];
    let purl = ''; try { const lk = D.leader ? D.leader() : null; purl = (lk && W.portrait) ? W.portrait(lk.key) : ''; } catch (e) {}
    const petMark = '<g class="saga-pet" id="sagaPet" style="transform:translate(' + sp.x + 'px,' + (sp.y - 19) + 'px)">' +
      '<g class="saga-pet-in"><circle r="11" fill="#fff" stroke="#1A1C20" stroke-width="3"/>' +
      (purl ? '<image href="' + purl + '" x="-8.6" y="-8.6" width="17.2" height="17.2" clip-path="url(#sagaPetClip)" preserveAspectRatio="xMidYMid slice"/>' : '<text y="4" text-anchor="middle" font-size="11">★</text>') +
      '<path d="M-4 -9 L-5.5 -14 L-1.5 -11.5 L0 -15 L1.5 -11.5 L5.5 -14 L4 -9 Z" fill="#FFE033" stroke="#1A1C20" stroke-width="2.2" stroke-linejoin="round"/></g></g>';
    const html = '<div class="saga-map" data-gid="' + esc(gid) + '"><div class="saga-head"><b>' + UI.icon('map') + '스테이지 로드맵</b><span>' + (won ? 'STAGE ' + cur + ' 클리어! 다음은 ' + Math.min(30, cur + 1) + '단계' : 'STAGE ' + cur + ' 도전 중') + '</span></div>' +
      '<svg viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="스테이지 로드맵">' +
      '<defs><clipPath id="sagaPetClip"><circle r="8.6"/></clipPath></defs>' + body + petMark + '</svg></div>';
    AUI._sagaNextPos = won && np ? { x: np.x, y: np.y - 19 } : null;
    setTimeout(() => { try { const g = document.getElementById('sagaPet'); if (g && AUI._sagaNextPos && document.body.contains(g)) { g.style.transform = 'translate(' + AUI._sagaNextPos.x + 'px,' + AUI._sagaNextPos.y + 'px)'; g.classList.add('hop'); } } catch (e) {} }, 260);
    return html;
  } catch (e) { return ''; }
};
AUI.hideResult = function(){ const el = $('#arcadeResult'); if (el) { el.classList.remove('show'); el.setAttribute('aria-hidden', 'true'); } };
AUI.bindResult = function(){
  const el = $('#arcadeResult'); if (!el) return;
  el.addEventListener('click', (e) => {
    const lr = AUI._lastResult; if (!lr) return; const { res, gid } = lr;
    /* v127: 재도전·다음 단계는 결과에 기록된 모드(res.mode — 3분/10분/무한·이어가기 반영)를 우선 사용 */
    const _againMode = (res && res.mode) || W.arcade.mode;
    /* v170(44549): 몬스터 웨이브! 재도전·다음 단계는 그 판의 클래스를 그대로 넘긴다 — 시작 무기(직업 무기) 유지 */
    const _againOpts = { mode: _againMode, hot: AUI.hubMode.hotMode };
    if (gid === 'survival') { const _c = (W.arcade && W.arcade.sv && W.arcade.sv.cls) || (D.game && D.game.survivalCls) || null; if (_c) _againOpts.cls = _c; }
    if (e.target.closest('[data-res-again]')) { AUI.hideResult(); if (D.app && D.app.enterArcade) D.app.enterArcade(gid, res.stage, _againOpts); }
    else if (e.target.closest('[data-res-next]')) { AUI.hideResult(); if (D.app && D.app.enterArcade) D.app.enterArcade(gid, res.stage + 1, _againOpts); }
    else if (e.target.closest('[data-res-hub]')) { AUI.hideResult(); AUI.exitGameToHub(); }
    else if (e.target.closest('[data-res-home]')) { AUI.hideResult(); AUI.exitGameToField(); }
  });
};

/* ---------------- 하루 정산 카드 ---------------- */
AUI.showDayReceipt = function(summary){
  const el = $('#dayReceipt'); if (!el || !summary) return;
  const s = summary;
  el.innerHTML = '<div class="res-card receipt">' +
    '<div class="res-emblem sun"><i class="res-halo"></i>' + UI.icon('moon') + '</div>' +
    '<span class="res-kicker">' + s.day + '일차 아침</span><h3 class="res-title">하루 정산</h3>' +
    '<div class="res-chips">' +
      '<span class="chip coin">' + UI.icon('coin') + '+' + (s.coinsEarned || 0) + '</span>' +
      '<span class="chip">' + UI.icon('paw') + '새 펫 ' + (s.petsNew || 0) + '</span>' +
      '<span class="chip">' + UI.icon('gamepad') + '오락실 ' + (s.arcadeWins || 0) + '승 · ' + (s.arcadePlays || 0) + '판</span>' +
      '<span class="chip">' + UI.icon('coin') + '팁 ' + (s.tipsEarned || 0) + '</span>' +
      (s.vipServed ? '<span class="chip">' + UI.icon('cup') + 'VIP ' + s.vipServed + '명</span>' : '') +
    '</div>' +
    '<div class="receipt-next">' + UI.icon('spark') + '<span>' + esc(s.nextVip || D.VIP_PREVIEW) + '</span></div>' +
    '<div class="res-btns"><button type="button" class="v9-btn solid" id="dayReceiptOk">' + UI.icon('check') + '좋은 아침!</button></div></div>';
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  const ok = $('#dayReceiptOk'); if (ok) ok.addEventListener('click', () => { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); D.game.daily.receiptPending = false; D.save(); try { Sfx().confirm && Sfx().confirm(); } catch (e) {} });
  try { Sfx().bell && Sfx().bell(); } catch (e) {}
};
AUI.tickDayReceipt = function(){
  const g = D.game; if (!g.daily || !g.daily.receiptPending) return; if (D.app.mode !== 'field' || D.app.arcadeActive) return;
  if (AUI._receiptShown) return;
  if (document.querySelector('.v9-modal.open') || $('#dayReceipt').classList.contains('open')) return;
  const sum = g.daily.pendingSummary || D.dailySummary();
  AUI._receiptShown = true; AUI.showDayReceipt(sum);
  setTimeout(() => { AUI._receiptShown = false; }, 1000);
};

/* ---------------- VIP 손님 UI (카페) ---------------- */
UI.updateVipPanel = function(){
  const el = $('#cafeVip'); if (!el) return;
  const v = D.game.vip.active;
  if (!v) { el.classList.remove('on'); el.innerHTML = ''; return; }
  el.classList.add('on');
  const dish = D.DISHES[v.dish]; const pct = Math.max(0, Math.min(100, v.time / 70 * 100));
  el.innerHTML = '<img src="' + W.portrait(v.guest) + '" alt=""><div class="vip-info"><b>' + esc(v.name) + ' <em>VIP</em></b><span>' + esc(dish.ko) + ' ' + v.served + ' / ' + v.need + ' · <i>' + Math.ceil(v.time) + '초</i></span><div class="vip-bar"><i style="width:' + pct + '%"></i></div></div><button type="button" class="vip-serve" id="vipServeBtn">' + UI.icon('snack') + '대접!</button>';
};
UI.vipServeClick = function(){
  const v = D.game.vip.active; if (!v) return null;
  const r = D.vipServe(v.dish);
  if (!r.ok) { UI.toast(r.reason === 'empty' ? '요리가 다 떨어졌어요! 뽑기권이나 아케이드 보상으로 모아요.' : '지금은 대접할 수 없어요.', 'warn'); return r; }
  const pos = W.cafeVipPos ? W.cafeVipPos() : { x: 0, z: 0 };
  if (W.cafe.fx) { W.cafe.fx.burst(pos.x, 1.0, pos.z, { color: D.DISHES[v.dish].color, count: r.done ? 26 : 14, speed: 2.6, up: 2.8, size: 0.3, life: 0.8 }); W.cafe.fx.ring(pos.x, pos.z, { color: D.DISHES[v.dish].color, r0: 0.3, r1: 2.6, life: 0.6 }); }
  if (r.done) {
    UI.evoFlash && UI.evoFlash();
    try { Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
    UI.updateVipPanel(); UI.updateCafeHud(); UI.refreshHud();
    UI.poke({ key: v.guest, title: 'VIP 손님 만족!', text: v.name + '가 대접에 감동했어요! ' + '코인 +' + r.done.coins + ' · 진화 사탕 +' + r.done.treats + (r.done.pet ? ' · 새 친구 「' + D.PETS[r.done.pet].ko + '」 합류!' : '') });
    if (W.cafeVipClear) W.cafeVipClear();
  } else { try { Sfx().harvest && Sfx().harvest(); } catch (e) {} UI.updateVipPanel(); UI.updateCafeHud(); }
  return r;
};
UI.maybeStartVip = function(force){
  const g = D.game; if (g.vip.active) { if (W.cafeVipSpawn && !W.cafe.vipPet) W.cafeVipSpawn(); return g.vip.active; }
  if (!force && Math.random() > 0.7) return null;
  const v = D.vipStart(); if (W.cafeVipSpawn) W.cafeVipSpawn();
  if (W.cafe.fx) { const pos = W.cafeVipPos(); if (pos) W.cafe.fx.ring(pos.x, pos.z, { color: 0xffd45e, r0: 0.3, r1: 3.0, life: 0.8 }); }
  /* v119: 카페 토스트는 하단 슬림 배너(1줄) — 1~2줄로 간결하게 */
  UI.toast('VIP ' + v.name + ' · ' + D.DISHES[v.dish].ko + ' ' + v.served + '/' + v.need + ' (' + Math.round(v.time) + '초)', 'good');
  return v;
};

/* ---------------- 월드맵 ---------------- */
const MAP_POIS = [
  { id: 'plaza', ko: '광장', x: 0, z: 6, icon: 'home', key: 1, art: 'assets/artpack/extras/crown.webp', tint: '#F5A91E', sub: '중앙 · 분수' },
  { id: 'cafe', ko: '내 카페', x: -16, z: -6.5, icon: 'cup', key: 1, art: 'assets/artpack/extras/latte.webp', tint: '#E07B4F', sub: '서쪽 마을' },
  { id: 'arena', ko: '결투장', x: 15.6, z: 5.0, icon: 'sword', key: 1, art: 'assets/icons/chibi/128/trophy.png', tint: '#E4584B', sub: '남동 투기장' },
  { id: 'arcade', ko: '오락실', x: 7.4, z: -5.8, icon: 'gamepad', key: 1, art: 'assets/artpack/milestones/puzzle_crown.webp', tint: '#7B5BF0', sub: '동쪽 상점가' },
  { id: 'pond', ko: '달빛 연못', x: -30, z: 24, icon: 'moon', key: 1, art: 'assets/artpack/suika/moonflower.webp', tint: '#3D9BE9', sub: '남서 호수' },
  { id: 'forest', ko: '속삭임 숲', x: -36, z: -34, icon: 'leaf', key: 1, art: 'assets/artpack/map-props/forest_tree.webp', tint: '#2E9E5B', sub: '북서 숲' },
  { id: 'meadow', ko: '햇살 들판', x: 30, z: -26, icon: 'flame', key: 1, art: 'assets/artpack/extras/clover.webp', tint: '#8CC63F', sub: '북동 들판' },
  { id: 'ruins', ko: '고대 유적', x: 34, z: 32, icon: 'target', key: 1, art: 'assets/artpack/map-props/swamp_ruins.webp', tint: '#A08A5E', sub: '남동 유적' },
  { id: 'snowfield', ko: '서리 설원', x: 46, z: -74, icon: 'leaf', key: 1, art: 'assets/artpack/milestones/snow_badge.webp', tint: '#58B8E8', sub: '북동 설원' },
  { id: 'dungeon', ko: '고대 던전', x: 44, z: -22, icon: 'bolt', key: 1, art: 'assets/artpack/challenges/portal.webp', tint: '#6C4BD8', sub: '북동 던전' },
  { id: 'citadel', ko: '해골 성채 관문', x: 0, z: -84, icon: 'sword' }, { id: 'lake', ko: '달빛 호수', x: -66, z: 56, icon: 'moon' },
  { id: 'deepforest', ko: '깊은 숲', x: -72, z: -62, icon: 'leaf' }, { id: 'hill', ko: '바람 언덕', x: 74, z: -56, icon: 'flame' }
];
UI.MAP_POIS = MAP_POIS;
AUI.openWorldMap = function(){
  const m = $('#worldMapModal'); if (!m) return;
  const c = $('#worldMapCanvas'); if (c) { const ctx = c.getContext('2d'); W.drawMinimap(ctx, c.width); }
  /* v63(?v=63): 월드 맵 — 세계 일러스트(world-map-bg.jpg) + 3D 입체 핀 9곳 + 구역 카드 그리드 */
  const _WMV99 = { forest: [16, 24], dungeon: [82, 17], meadow: [60, 27], plaza: [41, 46], arcade: [63, 46], arena: [51, 67], cafe: [26, 62], pond: [17, 82], ruins: [83, 78], snowfield: [37, 12] };
  const keys = MAP_POIS.filter(p => p.key);
  /* v171(44577): 현재 위치(지역) 구역 카드·핀 = 골드 림 강조(.is-here) — zoneInfo 실패 시 강조 0 */
  let hereId = '';
  try { const zi = AUI.zoneInfo && AUI.zoneInfo(); if (zi && zi.id && zi.id !== 'field') hereId = zi.id; } catch (e) { hereId = ''; }
  const pins = $('#worldMapPins');
  if (pins) {
    pins.className = 'wm-pins v63-wm-pins';
    pins.innerHTML = keys.map(p => {
      const v = _WMV99[p.id]; const left = v ? v[0] : (50 + p.x / 126 * 100), top = v ? v[1] : (50 + p.z / 126 * 100);
      const here = p.id === hereId;
      return '<button type="button" class="v63-pin' + (p.id === 'plaza' ? ' is-main' : '') + (here ? ' is-here' : '') + '" data-wm-go="' + p.id + '" style="left:' + left.toFixed(1) + '%;top:' + top.toFixed(1) + '%;--pin:' + (p.tint || '#FFFFFF') + '" aria-label="' + esc(p.ko) + (here ? ' · 현재 위치' : '') + ' 빠른 이동">' +
        '<img class="v63-pin-art" src="' + p.art + AV + '" alt="" draggable="false"><span class="v63-pin-lbl">' + esc(p.ko) + '</span></button>';
    }).join('');
  }
  const list = $('#worldMapList');
  if (list) list.innerHTML = keys.map(p => '<button type="button" class="v63-wm-card' + (p.id === hereId ? ' is-here' : '') + '" data-wm-go="' + p.id + '" style="--pin:' + (p.tint || '#CBD5DD') + '" aria-label="' + esc(p.ko) + (p.id === hereId ? ' · 현재 위치' : '') + ' 빠른 이동"><img src="' + p.art + AV + '" alt="" draggable="false"><span><b>' + esc(p.ko) + '</b><small>' + esc(p.sub || '') + '</small></span></button>').join('');
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
AUI.closeWorldMap = function(){ const m = $('#worldMapModal'); if (m) m.classList.remove('open'); if (m) m.setAttribute('aria-hidden', 'true'); };
W.fastTravel = function(id){
  const p = MAP_POIS.find(q => q.id === id); if (!p) return false;
  const pts = { plaza: [0, 6.5], cafe: [-13.1, -5.3], arena: [14.2, 4.6], arcade: [6.4, -4.6], pond: [-22.6, 25.6], forest: [-25.5, -23.5], meadow: [24, -20.5], ruins: [30.2, 30.2], dungeon: [42.4, -20.2], citadel: [0, -72], lake: [-66, 42.5], deepforest: [-58, -52], hill: [64, -48], snowfield: [41, -70] };
  const pt = pts[id] || [p.x, p.z]; const Fd = W.field;
  Fd.player.x = pt[0]; Fd.player.z = pt[1]; Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.y = 0;
  Fd.cam.position.set(pt[0], Fd.cam.position.y, pt[1] + 10);
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); else if (W.setCam) W.setCam({ yaw: 0, pitch: 0.56 }); // v9.5 (#39793): 빠른 이동도 필드 기준 재정렬
  Fd.cam.position.set(pt[0], Fd.cam.position.y, pt[1] + 10);
  Fd.guideT = 0.1; Fd.guideIdx = 0;
  if (Fd.fx) { Fd.fx.ring(pt[0], pt[1], { color: 0xffe08a, r0: 0.3, r1: 3.0, life: 0.7 }); Fd.fx.burst(pt[0], 1.0, pt[1], { color: 0xffe08a, count: 14, speed: 2.0, up: 2.6, size: 0.28, life: 0.7 }); }
  UI.fastTravelToast = true;
  if (UI.arcade && UI.arcade.updateZoneChip) UI.arcade.updateZoneChip();
  UI.toast('빠른 이동 · ' + p.ko + ' 도착!', 'good');
  try { Sfx().gem && Sfx().gem(); } catch (e) {}
  return { id, x: pt[0], z: pt[1] };
};
AUI.bindWorldMap = function(){
  const m = $('#worldMapModal'); if (!m) return;
  m.addEventListener('click', (e) => {
    if (e.target.closest('[data-wm-close]') || e.target === m) { AUI.closeWorldMap(); return; }
    const pin = e.target.closest('[data-wm-go]'); if (pin) { const id = pin.getAttribute('data-wm-go'); AUI.closeWorldMap(); if (D.app.mode === 'field') W.fastTravel(id); return; }
  });
  const c = $('#worldMapCanvas'); if (c) c.addEventListener('click', (e) => { const b = c.getBoundingClientRect(); const nx = (e.clientX - b.left) / b.width * 100 - 50, nz = (e.clientY - b.top) / b.height * 100 - 50; const x = nx / 100 * 126, z = nz / 100 * 126; let best = null, bd = 1e9; MAP_POIS.forEach(p => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }); if (best && bd < 18) { AUI.closeWorldMap(); if (D.app.mode === 'field') W.fastTravel(best.id); } });
};

/* ---------------- 채팅 · 멀티플레이 (PeerJS) ---------------- */
UI._chat = [{ who: (D.playerName ? D.playerName() : '큐비'), text: '안녕! 광장에서 만나서 반가워. 오늘도 즐겁게 모험하자!', sys: false }];
const AMBIENT = ['야생 강아지가 꼬리를 흔들며 뛰어왔어요.', '멀리서 풍차가 삐걱삐걱 돌아가요.', '달빛 연못 물가에 반짝이는 게 보여요.', '오락실에서 신나는 음악이 들려요!', '속삭임 숲에서 바람이 속삭여요…', '고대 던전 문 너머에서 수호자의 기운이 느껴져요.', '카페에서 갓 구운 버거 냄새가 솔솔~'];
function chatAdd(who, text, sys){
  UI._chat.push({ who, text, sys: !!sys }); if (UI._chat.length > 60) UI._chat.shift();
  const log = $('#chatLog'); if (!log) return;
  const el = document.createElement('div'); el.className = 'chat-msg' + (sys ? ' sys' : '') + ((who === '나' || (D.playerName && who === D.playerName())) ? ' me' : '');
  el.innerHTML = (sys ? '' : '<b>' + esc(who) + '</b>') + '<span>' + esc(text) + '</span>';
  log.appendChild(el); log.scrollTop = log.scrollHeight;
}
function chatRender(){
  const log = $('#chatLog'); if (!log) return; log.innerHTML = '';
  UI._chat.forEach(m => { const el = document.createElement('div'); el.className = 'chat-msg' + (m.sys ? ' sys' : '') + ((m.who === '나' || (D.playerName && m.who === D.playerName())) ? ' me' : ''); el.innerHTML = (m.sys ? '' : '<b>' + esc(m.who) + '</b>') + '<span>' + esc(m.text) + '</span>'; log.appendChild(el); });
  log.scrollTop = log.scrollHeight;
}
AUI.openChat = function(){ const d = $('#chatDrawer'); if (!d) return; d.classList.add('open'); chatRender(); if (navigator.vibrate && false) {} };
AUI.closeChat = function(){ const d = $('#chatDrawer'); if (d) d.classList.remove('open'); };
AUI.sendChat = function(text){
  text = String(text || '').trim(); if (!text) return false;
  chatAdd(D.playerName ? D.playerName() : '나', text); if (W.multiplayer) W.multiplayer.send(text);
  const inp = $('#chatInput'); if (inp) inp.value = '';
  return true;
};

const MP = W.multiplayer = {
  available: false, peer: null, conns: [], code: null, hosting: false, peers: {}, status: 'solo', err: null,
  init(){ MP.available = !!window.Peer; return MP.available; },
  reset(){ try { MP.conns.forEach(c => { try { c.close(); } catch (e) {} }); if (MP.peer) { try { MP.peer.destroy(); } catch (e) {} } } catch (e) {} MP.peer = null; MP.conns = []; MP.peers = {}; MP.code = null; MP.hosting = false; MP.status = 'solo'; MP.err = null; },
  _mkCode(){ const s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 5; i++) c += s[(Math.random() * s.length) | 0]; return c; },
  _attach(conn, isHost){
    MP.conns.push(conn);
    conn.on('data', (d) => MP._onData(conn.peer, d));
    conn.on('close', () => { MP.conns = MP.conns.filter(c => c !== conn); delete MP.peers[conn.peer]; MP.refreshUI(); try { if (MP._autoOnConnClose) MP._autoOnConnClose(conn); } catch (e) {} });
    conn.on('error', (e) => { MP.err = String(e); MP.refreshUI(); });
  },
  _onData(id, d){
    if (!d || typeof d !== 'object') return;
    if (d.t === 'pubq') { /* v103(#55971): 자동 공용 방 — 빈 자리 확인 질의 */ const cc = (MP.conns || []).filter(c => c && c.peer === id)[0]; const nOpen = (MP.conns || []).filter(c => c && c.open).length + 1; try { MP._sendTo(cc, { t: 'puba', n: nOpen, full: nOpen > (MP.MAX || 6) }); } catch (e) {} return; }
    if (d.t === 's') { const p = MP.peers[id] || (MP.peers[id] = { name: d.name || '친구', cls: d.cls || 'knight', lead: d.lead || 'dog' }); p.x = d.x; p.z = d.z; p.f = d.f; p.name = d.name || p.name; p.cls = d.cls || p.cls; p.lead = d.lead || p.lead; p.last = performance.now();
      // v9.3: 같은 방에 같은 닉네임이 있으면 큐비 → 큐비2 → 큐비3 … 자동 번호
      const others = Object.keys(MP.peers).filter(k => k !== id).map(k => MP.peers[k] && (MP.peers[k].disp || MP.peers[k].name)).filter(Boolean);
      p.disp = D.ensureUniqueName ? D.ensureUniqueName(p.name, [D.playerName()].concat(others)) : p.name; }
    else if (d.t === 'c') { const dn = (MP.peers[id] && (MP.peers[id].disp || MP.peers[id].name)) || '친구'; chatAdd(dn, String(d.text || '').slice(0, 120)); UI.toast(dn + ': ' + String(d.text || '').slice(0, 40), 'good'); }
    else if (d.t === 'e') { MP.remoteEmote(id, d.kind); }
    else if (d.t === 'hi') { if (MP.hosting && MP.peer) MP.conns.forEach(c => { if (c.peer === id && c.open) MP._sendTo(c, { t: 's', x: W.field.player.x, z: W.field.player.z, f: W.field.player.facing, lead: (D.leader() || {}).key || 'dog', cls: (D.game.hero || {}).cls || 'knight', name: D.playerName ? D.playerName() : '방장' }); }); chatAdd('알림', '새 친구가 방에 들어왔어요!', true); }
  },
  _sendTo(conn, data){ try { if (conn && conn.open) conn.send(data); } catch (e) {} },
  host(){
    MP.init(); if (!MP.available) { MP.status = 'unavailable'; MP.err = 'PeerJS를 불러오지 못했어요'; MP.refreshUI(); return { ok: false, reason: 'unavailable' }; }
    MP._autoHold = true; if (MP._autoClear) MP._autoClear(); if (MP.auto) { MP.auto.gen++; MP.auto.busy = false; }
    MP.reset(); MP.code = MP._mkCode(); MP.hosting = true; MP.status = 'hosting';
    try {
      MP.peer = new window.Peer('cpl91-' + MP.code, { debug: 0, config: MP._ice ? MP._ice() : undefined });
      MP.peer.on('open', () => { MP.status = 'hosting'; MP.refreshUI(); });
      MP.peer.on('connection', (conn) => { MP._attach(conn, true); conn.on('open', () => { MP.refreshUI(); chatAdd('알림', '친구가 연결됐어요!', true); }); });
      MP.peer.on('error', (e) => { MP.err = (e && e.type) || 'error'; if (String(e && e.type).indexOf('unavailable') >= 0 || String(e && e.type) === 'network') { MP.status = 'offline'; MP.err = '서버 연결 불가 · 혼자 플레이 가능'; } MP.refreshUI(); });
    } catch (e) { MP.status = 'offline'; MP.err = String(e).slice(0, 40); }
    MP.refreshUI(); return { ok: true, code: MP.code };
  },
  join(code){
    MP.init(); if (!MP.available) { MP.status = 'unavailable'; return { ok: false, reason: 'unavailable' }; }
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{4,6}$/.test(code)) return { ok: false, reason: 'code' };
    MP._autoHold = true; if (MP._autoClear) MP._autoClear(); if (MP.auto) { MP.auto.gen++; MP.auto.busy = false; }
    MP.reset(); MP.code = code; MP.hosting = false; MP.status = 'joining';
    try {
      MP.peer = new window.Peer(undefined, { debug: 0, config: MP._ice ? MP._ice() : undefined });
      MP.peer.on('open', () => { const conn = MP.peer.connect('cpl91-' + code, { reliable: true }); MP._attach(conn, false); conn.on('open', () => { MP.status = 'joined'; MP._sendTo(conn, { t: 'hi', name: D.playerName ? D.playerName() : '친구' }); chatAdd('알림', code + ' 방에 입장했어요!', true); MP.refreshUI(); }); });
      MP.peer.on('error', (e) => { MP.status = 'offline'; MP.err = (e && e.type) || 'error'; MP.refreshUI(); });
    } catch (e) { MP.status = 'offline'; MP.err = String(e).slice(0, 40); }
    MP.refreshUI(); return { ok: true, code };
  },
  send(text){ if (!MP.conns.length) return false; MP.conns.forEach(c => MP._sendTo(c, { t: 'c', text })); return true; },
  emote(kind){ if (MP.conns.length) MP.conns.forEach(c => MP._sendTo(c, { t: 'e', kind })); if (D.app && D.app.mode === 'field') { const p = W.field.player; UI.emoteAt(kind, p.x, 2.0, p.z, W.field.cam, 1.5); } return true; },
  remoteEmote(id, kind){ const p = MP.peers[id]; if (p) { UI.emoteAt(kind, p.x, 2.0, p.z, W.field.cam, 1.5); } },
  update(dt){
    if (!MP.conns.length) return;
    // 원격 아바타 모델 · 위치 보간
    for (const id in MP.peers) {
      const p = MP.peers[id];
      if (!p.model && W.makeClassHero && D.app.mode === 'field') { p.model = W.makeClassHero(p.cls, {}); if (p.model) { W.field.scene.add(p.model.group); } }
      if (p.model && p.x != null) { p.model.group.position.x = lerp2(p.model.group.position.x, p.x, Math.min(1, dt * 8)); p.model.group.position.z = lerp2(p.model.group.position.z, p.z, Math.min(1, dt * 8)); p.model.group.position.y = 0; let d = (p.f || 0) - p.model.group.rotation.y; while (d > Math.PI) d -= TAU2; while (d < -Math.PI) d += TAU2; p.model.group.rotation.y += d * Math.min(1, dt * 10); p.model.play('Running_A', 1); p.model.update(dt); }
      if (performance.now() - (p.last || 0) > 4000 && p.model) { try { W.field.scene.remove(p.model.group); } catch (e) {} p.model = null; }
    }
    MP._stT = (MP._stT || 0) + dt;
    if (MP._stT > 0.1 && D.app.mode === 'field') { MP._stT = 0; const pl = W.field.player; const msg = { t: 's', x: +pl.x.toFixed(2), z: +pl.z.toFixed(2), f: +pl.facing.toFixed(2), lead: (D.leader() || {}).key || 'dog', cls: (D.game.hero || {}).cls || 'knight', name: D.playerName ? D.playerName() : '친구' }; MP.conns.forEach(c => MP._sendTo(c, msg)); }
  },
  refreshUI(){
    /* v103(#56209): 숨기던 '오프라인 모드 — 혼자 플레이해요' 제거 — 실제 원인(peer-unavailable / network / webrtc / 코드 오류) 표시 + 자동 공용 방 상태 */
    const st = $('#mpStatus');
    if (st) {
      const pub = MP.code && String(MP.code).indexOf('PUB') === 0; const pidx = pub ? (+String(MP.code).slice(3) || 1) : 0;
      let txt;
      if (MP.status === 'hosting') txt = (pub ? (pidx + '번 공용 방 · 방장 · ') : ('방 코드 ' + MP.code + ' · ')) + '함께 ' + (MP.conns.length + 1) + '명 (최대 6명)';
      else if (MP.status === 'joined') txt = (pub ? (pidx + '번 공용 방 참가 중 · ') : ('방 ' + MP.code + ' 참가 중 · ')) + '함께 ' + (MP.conns.length + 1) + '명';
      else if (MP.status === 'joining') txt = pub ? ((MP.auto ? MP.auto.idx : pidx) + '번 공용 방 자동 접속 중…') : '방 찾는 중…';
      else if (MP.status === 'offline' || MP.status === 'unavailable') txt = '연결 실패: ' + ((MP.auto && MP.auto.errType) || MP.err || '알 수 없음') + ' — 혼자 플레이 가능';
      else txt = '혼자 플레이 중';
      st.textContent = txt;
    }
    const rc = $('#mpRoomCode'); if (rc) rc.textContent = (MP.status === 'hosting' || MP.status === 'joined') && MP.code ? MP.code : '—';
    const cnt = $('#mpPeerCount'); if (cnt) cnt.textContent = MP.conns.length + ' / 6';
  }
};

/* ================================================================ v103(#55971 · #56209) 자동 공용 방 — 게임 로드 직후 버튼 없이 백그라운드 접속
   · cpl91-PUB1 확인 → 빈 자리(<6명) 있으면 합류 / 방이 없으면 본인이 방장 생성 / 6명 꽉 차면 PUB2 · PUB3 자동 증설
   · 방장이 나가면 남은 친구가 자동 재체크 → 빈 방 없으면 새 방장 호스팅 (둘 중 한 명만 켜 있어도 방 유지)
   · 기존 수동 코드 방(방 만들기 · 코드 참가)은 그대로 유지 — 수동 방에 들어가면 자동은 잠시 멈추고, 나가면 다시 자동 재개 */
MP.MAX = 6;
MP._autoHold = false;
MP.auto = { on: false, idx: 1, busy: false, timer: null, gen: 0, errType: '' };
MP._ice = function(){ return { iceServers: [ { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' }, { urls: 'stun:stun3.l.google.com:19302' }, { urls: 'stun:stun.twilio.com:3478' } ] }; };
MP._pubCode = function(idx){ return 'PUB' + idx; };
MP._pubPeerId = function(idx){ return 'cpl91-PUB' + idx; };
MP._errText = function(e){
  const t = String((e && e.type) || e || 'error');
  if (t === 'peer-unavailable') return 'peer-unavailable · 방 없음';
  if (t === 'unavailable-id') return 'unavailable-id · 방 id 사용 중';
  if (t === 'browser-incompatible') return 'browser-incompatible · 브라우저 미지원';
  if (t === 'webrtc') return 'webrtc · WebRTC 연결 실패';
  if (t === 'network') return 'network · 시그널 서버 연결 불가';
  if (t === 'server-error') return 'server-error · 서버 오류';
  if (t === 'socket-error' || t === 'socket-closed') return t + ' · 소켓 끊김';
  if (t === 'ssl-unavailable') return 'ssl-unavailable · HTTPS 오류';
  if (t === 'invalid-id') return 'invalid-id · 잘못된 방 id';
  return t;
};
MP._setErr = function(e){ const t = String((e && e.type) || e || 'error'); MP.auto.errType = MP._errText(e); MP.err = t; };
MP._autoClear = function(){ if (MP.auto.timer) { clearTimeout(MP.auto.timer); MP.auto.timer = null; } };
MP._autoRetry = function(delay, idx){
  if (!MP.auto.on || MP._autoHold) return; MP._autoClear(); const g = MP.auto.gen;
  MP.auto.timer = setTimeout(() => { if (MP.auto.on && !MP._autoHold && g === MP.auto.gen) MP._autoProbe(idx == null ? 1 : idx); }, Math.max(80, delay || 900));
};
MP.autoStart = function(){
  MP.init(); MP.auto.on = true; MP._autoHold = false;
  if (!MP.available) { MP.status = 'unavailable'; MP.err = 'peerjs-load'; MP.auto.errType = 'PeerJS 로드 실패'; MP.refreshUI(); return; }
  if (MP.status === 'hosting' || MP.status === 'joined' || MP.auto.busy) return;
  MP._autoProbe(1);
};
MP.autoStop = function(){ MP.auto.on = false; MP._autoClear(); MP.auto.gen++; MP.auto.busy = false; };
MP._autoReset = function(){
  MP._autoClear(); MP.auto.gen++; MP.auto.busy = false;
  try { (MP.conns || []).forEach(c => { try { c.close(); } catch (e) {} }); } catch (e) {}
  try { if (MP.peer) MP.peer.destroy(); } catch (e) {}
  MP.peer = null; MP.conns = []; MP.peers = {}; MP.code = null; MP.hosting = false;
};
MP._autoOnConnClose = function(conn){
  if (!MP.auto.on || MP._autoHold) return;
  if (MP.status === 'joined' || MP.status === 'joining') { /* 방장이 나갔거나 연결이 끊김 → 자동 재체크(빈 자리 합류 / 새 방장 호스팅) */
    const wasJoined = MP.status === 'joined';
    MP._autoReset(); MP.status = 'joining'; MP.refreshUI();
    if (wasJoined) { try { chatAdd('알림', '공용 방 연결이 끊겨 자동으로 다시 찾아요…', true); } catch (e) {} }
    MP._autoRetry(650, 1);
  }
};
/* 손님으로 방 확인 — PUB 순번을 올려가며 빈 자리 찾기 */
MP._autoProbe = function(idx){
  const A = MP.auto; if (!A.on || MP._autoHold || !MP.available) return;
  if (MP.status === 'hosting' || MP.status === 'joined' || A.busy) return;
  if (idx > 12) { MP.status = 'offline'; A.errType = '12개 공용 방 모두 만원'; A.busy = false; MP.refreshUI(); MP._autoRetry(4000, 1); return; }
  A.busy = true; const g = ++A.gen; A.idx = idx;
  MP.status = 'joining'; MP.code = MP._pubCode(idx); MP.hosting = false; MP.err = null; A.errType = ''; MP.refreshUI();
  let peer = null, conn = null, settled = false;
  const cleanup = () => { try { if (conn) conn.close(); } catch (e) {} try { if (peer) peer.destroy(); } catch (e) {} };
  let qT = null;
  const timer = setTimeout(() => { if (g !== A.gen || settled) return; settled = true; if (qT) clearInterval(qT); cleanup(); A.busy = false; MP._autoHost(idx); }, 5000);
  const toHost = (why) => { if (g !== A.gen) { cleanup(); return; } clearTimeout(timer); if (qT) { clearInterval(qT); qT = null; } cleanup(); A.busy = false; if (why && why !== 'peer-unavailable' && why !== 'timeout') MP._setErr({ type: why }); MP._autoHost(idx); };
  try { peer = new window.Peer(undefined, { debug: 0, config: MP._ice() }); }
  catch (e) { clearTimeout(timer); A.busy = false; A.errType = '코드 오류 · ' + String((e && e.message) || e).slice(0, 40); MP.status = 'offline'; MP.refreshUI(); MP._autoRetry(5000, idx); return; }
  peer.on('open', () => {
    if (g !== A.gen) { cleanup(); return; }
    try { conn = peer.connect(MP._pubPeerId(idx), { reliable: true }); } catch (e) { toHost('webrtc'); return; }
    conn.on('open', () => { try { conn.send({ t: 'pubq' }); } catch (e) {} if (!qT) qT = setInterval(() => { if (settled || g !== A.gen) { clearInterval(qT); return; } try { conn && conn.open && conn.send({ t: 'pubq' }); } catch (e) {} }, 450); });
    conn.on('data', (d) => {
      if (!d || typeof d !== 'object' || settled) return;
      if (d.t === 'full') { /* ?v=104: 방장이 보낸 만원 신호 → 다음 번호 방으로 (5초 대기 없이 즉시) */ if (qT) { clearInterval(qT); qT = null; } settled = true; clearTimeout(timer); A.busy = false; cleanup(); if (g === A.gen && A.on) MP._autoProbe(idx + 1); return; }
      if (d.t !== 'puba') return;
      if (qT) { clearInterval(qT); qT = null; }
      if (g !== A.gen) { settled = true; clearTimeout(timer); cleanup(); return; }
      settled = true; clearTimeout(timer);
      if (d.full || (d.n || 0) > MP.MAX) { /* 만원 → 다음 번호 방으로 */ A.busy = false; cleanup(); if (g === A.gen && A.on) MP._autoProbe(idx + 1); return; }
      /* 빈 자리 합류 성공 — 이 peer·conn 을 그대로 방 연결로 채택 */
      MP.peer = peer; MP.code = MP._pubCode(idx); MP.hosting = false; MP.status = 'joined'; MP.conns = []; MP.peers = {}; MP.err = null; A.errType = ''; A.busy = false;
      MP._attach(conn, false);
      MP.refreshUI(); try { chatAdd('알림', idx + '번 공용 방에 자동 입장했어요!', true); } catch (e) {}
      try { MP._sendTo(conn, { t: 'hi', name: D.playerName ? D.playerName() : '친구' }); } catch (e) {}
    });
    conn.on('error', () => {});
  });
  peer.on('error', (e) => {
    if (g !== A.gen) { cleanup(); return; }
    const ty = String((e && e.type) || 'error');
    if (!settled) { settled = true; clearTimeout(timer); if (ty === 'peer-unavailable' || ty === 'timeout' || ty !== 'browser-incompatible') toHost(ty); else { A.busy = false; cleanup(); MP._setErr(e); MP.status = 'offline'; MP.refreshUI(); MP._autoRetry(4000, idx); } }
    else { MP._setErr(e); MP.refreshUI(); }
  });
  peer.on('disconnected', () => { try { if (peer && !peer.destroyed) peer.reconnect(); } catch (e) {} });
};
/* 방장 생성 — PUB{idx} */
MP._autoHost = function(idx){
  const A = MP.auto; if (!A.on || MP._autoHold || A.busy) return;
  if (MP.status === 'hosting' || MP.status === 'joined') return;
  A.busy = true; const g = ++A.gen; A.idx = idx;
  MP.status = 'joining'; MP.code = MP._pubCode(idx); MP.hosting = false; MP.refreshUI();
  let peer = null, opened = false;
  try { peer = new window.Peer(MP._pubPeerId(idx), { debug: 0, config: MP._ice() }); }
  catch (e) { A.busy = false; A.errType = '코드 오류 · ' + String((e && e.message) || e).slice(0, 40); MP.status = 'offline'; MP.refreshUI(); MP._autoRetry(5000, idx); return; }
  const timer = setTimeout(() => { if (!opened && g === A.gen) { try { peer.destroy(); } catch (e) {} A.busy = false; MP.status = 'offline'; A.errType = A.errType || '연결 시간 초과'; MP.refreshUI(); MP._autoRetry(1500, idx); } }, 6000);
  peer.on('open', () => {
    if (g !== A.gen) { try { peer.destroy(); } catch (e) {} return; }
    clearTimeout(timer); opened = true; A.busy = false; A.idx = idx; A.errType = '';
    MP.peer = peer; MP.code = MP._pubCode(idx); MP.hosting = true; MP.status = 'hosting'; MP.conns = []; MP.peers = {}; MP.err = null;
    peer.on('connection', (conn) => MP._autoGuest(idx, conn));
    peer.on('disconnected', () => { if (MP.auto.on && !MP._autoHold && MP.peer === peer) { try { peer.reconnect(); } catch (e) {} } });
    MP.refreshUI(); try { chatAdd('알림', idx + '번 공용 방을 열었어요! (최대 6명)', true); } catch (e) {}
  });
  peer.on('error', (e) => {
    if (g !== A.gen) { try { peer.destroy(); } catch (e2) {} return; }
    const ty = String((e && e.type) || 'error');
    if (!opened) { clearTimeout(timer); A.busy = false; try { peer.destroy(); } catch (e2) {}
      if (ty === 'unavailable-id') { MP._autoRetry(260, idx); return; } /* 그 사이 다른 사람이 방장 → 다시 게스트로 */
      MP._setErr(e); MP.status = 'offline'; MP.refreshUI(); MP._autoRetry(2500, idx); return; }
    MP._setErr(e); MP.refreshUI();
    if (ty === 'network' || ty === 'server-error' || ty === 'socket-error') { MP.status = 'offline'; MP._autoRetry(2000, idx); }
  });
};
/* 방장 — 새 손님 받기 (6명 초과 시 full 응답 후 종료) */
MP._autoGuest = function(idx, conn){
  /* v103: PeerJS open 순서 레이스 방어 — open 전에 도착한 pubq 에도 즉시 puba 응답 */
  let _attached = false;
  conn.on('data', (d) => { if (_attached || !d || d.t !== 'pubq') return; const openN0 = (MP.conns || []).filter(c => c && c.open).length; const n0 = openN0 + 2; try { conn.send({ t: 'puba', n: n0, full: n0 > MP.MAX }); } catch (e) {} });
  conn.on('open', () => {
    if (!MP.hosting || MP.peer == null || MP.code !== MP._pubCode(idx)) { try { conn.close(); } catch (e) {} return; }
    const openN = (MP.conns || []).filter(c => c && c.open).length; /* 방장 제외 현재 손님 수 */
    if (openN >= MP.MAX - 1) { try { conn.send({ t: 'full' }); } catch (e) {} setTimeout(() => { try { conn.close(); } catch (e) {} }, 140); return; }
    MP._attach(conn, true); _attached = true; MP.refreshUI();
    try { MP._sendTo(conn, { t: 'puba', n: (MP.conns || []).filter(c => c && c.open).length + 1, full: false }); } catch (e) {}
    try { chatAdd('알림', '친구가 공용 방에 들어왔어요!', true); } catch (e) {}
    try { if (W.field && W.field.player) { const pl = W.field.player; MP._sendTo(conn, { t: 's', x: pl.x, z: pl.z, f: pl.facing, lead: (D.leader() || {}).key || 'dog', cls: (D.game.hero || {}).cls || 'knight', name: D.playerName ? D.playerName() : '방장' }); } } catch (e) {}
  });
  conn.on('error', () => {});
};
function lerp2(a, b, t){ return a + (b - a) * t; } const TAU2 = Math.PI * 2;
AUI.openMP = function(){ const m = $('#mpModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); } MP.init(); MP.refreshUI(); };
AUI.closeMP = function(){ const m = $('#mpModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
AUI.bindMP = function(){
  const m = $('#mpModal'); if (!m) return;
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-mp-close]')) { AUI.closeMP(); return; }
    if (e.target.closest('#mpHost')) { const r = MP.host(); if (!r.ok) UI.toast('멀티 서버에 연결할 수 없어요. 혼자 플레이해요!', 'warn'); return; }
    if (e.target.closest('#mpJoin')) { const inp = $('#mpCodeInput'); const r = MP.join(inp ? inp.value : ''); if (!r.ok) UI.toast(r.reason === 'code' ? '방 코드를 4~6자로 입력해 주세요.' : '멀티 서버에 연결할 수 없어요. 혼자 플레이해요!', 'warn'); return; }
    if (e.target.closest('#mpLeave')) { MP.reset(); MP._autoHold = false; MP.refreshUI(); UI.toast('멀티 방에서 나왔어요.', 'good'); try { if (MP.auto && MP.auto.on) MP._autoRetry(700, 1); } catch (er) {} return; }
    const em = e.target.closest('[data-mp-emote]'); if (em) { MP.emote(em.getAttribute('data-mp-emote')); return; }
  });
};

/* ---------------- 모험가 클래스 선택 ---------------- */
AUI.openHeroPicker = function(){
  const m = $('#heroModal'); if (!m) return; AUI.renderHeroPicker(); m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
AUI.closeHeroPicker = function(){ const m = $('#heroModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
AUI.renderHeroPicker = function(){
  const body = $('#heroModalBody'); if (!body) return; const cur = W.heroGear ? W.heroGear() : null; const h = D.game.hero || { cls: 'knight', gearLv: 1 };
  body.innerHTML = D.HERO_ORDER.map(cls => {
    const c = D.HERO_CLASSES[cls]; const on = h.cls === cls; const g = on ? cur : { gearLv: h.gearLv || 1, atk: Math.round(c.atk + ((h.gearLv || 1) - 1) * Math.max(1.5, c.atk * 0.24)), weapon: c.weapon };
    return '<button type="button" class="hero-card ' + (on ? 'on' : '') + '" data-hero-pick="' + cls + '" style="--hc:' + c.color + '">' +
      '<span class="hc-ico" style="background:' + c.color + '22;color:' + c.color + '">' + UI.icon(c.icon) + '</span>' +
      '<span class="hc-main"><b>' + c.ko + ' <small>' + c.role + '</small></b><em>' + esc(c.desc) + '</em>' +
      '<span class="hc-stats"><i>' + UI.icon('bolt') + 'ATK <b>' + g.atk + '</b></i><i>' + UI.icon('dash') + '속도 <b>' + c.spd + '</b></i><i>' + UI.icon('target') + '사거리 <b>' + c.range + 'm</b></i><i>' + UI.icon('spin') + '쿨 <b>' + c.cd + 's</b></i></span>' +
      '<span class="hc-gear">' + UI.icon('gear') + '시작 장비 · ' + esc(g.weapon) + ' (Lv.' + (h.gearLv || 1) + ')</span></span>' + (on ? '<i class="hc-on">' + IC.check + '</i>' : '') + '</button>';
  }).join('') + '<div class="hero-tip">' + UI.icon('spark') + '장비 강화(던전 보물 상자 · 결투장 우승)로 ATK와 공격 속도가 오르고 무기가 빛나요!</div>';
};
AUI.bindHero = function(){
  const m = $('#heroModal'); if (!m) return;
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-hero-close]')) { AUI.closeHeroPicker(); return; }
    const b = e.target.closest('[data-hero-pick]'); if (!b) return;
    const cls = b.getAttribute('data-hero-pick'); W.setHeroClass && W.setHeroClass(cls);
    AUI.renderHeroPicker(); const g = W.heroGear(); UI.toast('모험가 변경 · ' + g.ko + ' (ATK ' + g.atk + ' · ' + g.weapon + ')', 'good');
    try { Sfx().confirm && Sfx().confirm(); } catch (er) {}
    if (D.UI.renderMenu) D.UI.renderMenu();
  });
};

/* ---------------- 이모트 · 아레나 FX · 존 칩 ---------------- */
UI._emotes = [];
/* v9.8-C: 저해상도 픽셀 PNG 이모트 → 선명한 벡터 SVG 마시멜로 알약 (heart, music, star, anger, drop, sleep, exclamation, question, spark) */
const SV_EMOTE_FILES = new Set(['alert', 'exclamation', 'question', 'anger', 'drop', 'sparkle', 'stars', 'star', 'music', 'heart', 'sleep', 'idea', 'faceHappy', 'laugh', 'cash', 'swirl', 'cloud']);
const _EMO_MAP = { alert: 'exclamation', exclamation: 'exclamation', question: 'question', anger: 'anger', drop: 'drop', sparkle: 'spark', stars: 'star', star: 'star', music: 'music', heart: 'heart', sleep: 'sleep', idea: 'spark', faceHappy: 'heart', laugh: 'heart', cash: 'spark', swirl: 'drop', cloud: 'sleep' };
const _INK = '#1A1C20';
UI._EMOTE_SVG = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15.3 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 6.1-8.5 11.3-8.5 11.3z" fill="#FF4D7A" stroke="' + _INK + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M7.6 9.4c.4-1.2 1.4-1.9 2.6-2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".85"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M9.5 17.5V5.6l9-2v11.2" fill="none" stroke="' + _INK + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="7" cy="17.8" rx="3.2" ry="2.5" fill="#3DE0FF" stroke="' + _INK + '" stroke-width="2.1"/><ellipse cx="16" cy="15" rx="3.2" ry="2.5" fill="#FF3D9C" stroke="' + _INK + '" stroke-width="2.1"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" fill="#FFD22B" stroke="' + _INK + '" stroke-width="2.1" stroke-linejoin="round"/></svg>',
  anger: '<svg viewBox="0 0 24 24"><g fill="none" stroke="#FF3B3B" stroke-width="2.9" stroke-linecap="round"><path d="M4 4c2.6.5 4 1.9 4.5 4.5"/><path d="M20 4c-2.6.5-4 1.9-4.5 4.5"/><path d="M4 20c2.6-.5 4-1.9 4.5-4.5"/><path d="M20 20c-2.6-.5-4-1.9-4.5-4.5"/></g><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" stroke="' + _INK + '" stroke-width="2.4" stroke-linecap="round"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3c3.6 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.4-6 6-11z" fill="#4FC3FF" stroke="' + _INK + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M9.2 14.4c.2 1.6 1.2 2.7 2.6 3" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".85"/></svg>',
  sleep: '<svg viewBox="0 0 24 24"><g fill="none" stroke="' + _INK + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h6l-6 7h6"/><path d="M14 3.5h6.5L14 11h6.5"/></g></svg>',
  exclamation: '<svg viewBox="0 0 24 24"><path d="M12 3.6l1.9 10.2h-3.8z" fill="#FF3D9C" stroke="' + _INK + '" stroke-width="2.1" stroke-linejoin="round"/><circle cx="12" cy="19" r="2.3" fill="#FF3D9C" stroke="' + _INK + '" stroke-width="2.1"/></svg>',
  question: '<svg viewBox="0 0 24 24"><path d="M8 8.6a4.2 4.2 0 1 1 6.4 3.6c-1.4.9-2.4 1.8-2.4 3.4" fill="none" stroke="' + _INK + '" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="19.4" r="2.1" fill="' + _INK + '"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3z" fill="#3DE0FF" stroke="' + _INK + '" stroke-width="2.1" stroke-linejoin="round"/></svg>'
};
UI.emoteAt = function(kind, x, y, z, cam, dur){
  const layer = $('#emoteLayer'); if (!layer || !cam) return;
  try { if (D.game && D.game.settings && D.game.settings.showBubbles === false) return; } catch (e) {}
  try { if (UI.worldBubblesBlocked && UI.worldBubblesBlocked()) return; else if (document.querySelector('.v9-modal.open')) return; } catch (e) {}
  try { if (D.app && typeof D.app.mode === 'string' && D.app.mode !== 'title' && D.app.mode !== 'field' && D.app.mode !== 'cafe' && D.app.mode !== 'dungeon' && D.app.mode !== 'arena') return; } catch (e) {}
  const file = D.EMOTES[kind] || kind || 'exclamation';
  if (!SV_EMOTE_FILES.has(file)) return;   // 알 수 없는 감정은 그리지 않음
  const key = _EMO_MAP[file] || 'exclamation';
  const list = UI._emotes;
  // 화면이 지저분해지지 않게 — 최대 4개 · 같은 자리 겹침 억제
  try { const v = (UI._v3 || (UI._v3 = new window.THREE.Vector3())); v.set(x, y, z).project(cam); const sx = (v.x * 0.5 + 0.5) * window.innerWidth, sy = (-v.y * 0.5 + 0.5) * window.innerHeight; for (const e of list) if (e._sx != null && e.t < 1.0 && Math.hypot(e._sx - sx, e._sy - sy) < 54) return; } catch (e) {}
  while (list.length >= 4) { const old = list.shift(); try { old.img.remove(); } catch (er) {} }
  const el = document.createElement('div'); el.className = 'pet-emote v98-emo emo-' + key; el.setAttribute('aria-hidden', 'true'); el.innerHTML = UI._EMOTE_SVG[key] || UI._EMOTE_SVG.exclamation;
  layer.appendChild(el);
  const entry = { img: el, x, y, z, cam, t: 0, dur: dur || 1.4, key: key };
  list.push(entry);
};
UI.updateEmotes = function(dt){
  const list = UI._emotes; if (!list || !list.length) return;
  const v = UI._v3 || (UI._v3 = new window.THREE.Vector3());
  let _blk = false; try { _blk = !!(UI.worldBubblesBlocked && UI.worldBubblesBlocked()); } catch (e) {}
  const _Wd = window.innerWidth || 390, _Hd = window.innerHeight || 844;
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i]; e.t += dt; if (e.t >= e.dur) { try { e.img.remove(); } catch (er) {} list.splice(i, 1); continue; }
    v.set(e.x, e.y, e.z).project(e.cam);
    const sx = (v.x * 0.5 + 0.5) * _Wd, sy = (-v.y * 0.5 + 0.5) * _Hd; e._sx = sx; e._sy = sy;
    /* v150(#44069): 모달 열림 · 카메라 뒤 · 화면 밖이면 이모트 아이콘도 끈다 */
    if (_blk || !(v.z < 1 && v.z > -1) || !isFinite(sx) || !isFinite(sy) || sx < 0 || sx > _Wd || sy < 0 || sy > _Hd) { e.img.style.opacity = '0'; e.img.style.visibility = 'hidden'; continue; }
    const pop = 1 + 0.25 * Math.sin(Math.min(1, e.t / 0.25) * Math.PI); const out = e.t > e.dur - 0.3 ? (e.dur - e.t) / 0.3 : 1;
    e.img.style.visibility = 'visible';
    e.img.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + (sy - 8 - Math.min(8, e.t * 8)).toFixed(0) + 'px) scale(' + (pop * out).toFixed(2) + ')';
    e.img.style.opacity = (out > 0 ? Math.min(1, e.t / 0.12) * out : 0).toFixed(2);
  }
};
AUI.updateArenaFx = function(){
  const Ar = W.arena; const layer = $('#arenaFxLayer'); if (!layer || !Ar.cam) return;
  if (!AUI._afxPool) AUI._afxPool = [];
  const pool = AUI._afxPool; let used = 0;
  const v = AUI._v3 || (AUI._v3 = new window.THREE.Vector3());
  const place = (cls, html, x, y, z) => {
    let el = pool[used]; if (!el) { el = document.createElement('div'); layer.appendChild(el); pool.push(el); }
    used++; el.className = cls; el.innerHTML = html; el.style.display = 'block';
    v.set(x, y, z).project(Ar.cam); const sx = (v.x * 0.5 + 0.5) * window.innerWidth, sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    el.style.transform = 'translate(-50%,-50%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px)';
    return el;
  };
  // 텔레그래프 ! 마커
  (Ar.fighters || []).forEach(f => { if (f.side === 'e' && !f.ko && f.state === 'telegraph') { const bob = Math.sin(Ar.t * 22) * 4; const el = place('afx-tele', '!', f.x, 2.5, f.z); el.style.marginTop = bob.toFixed(0) + 'px'; } });
  // 플로팅 숫자
  (Ar.floats || []).forEach(f => {
    const u = f.t / f.max; const el = place('afx-float' + (f.big ? ' big' : ''), esc(f.text), f.x, f.y + u * 1.1, f.z);
    el.style.color = f.color; el.style.opacity = Math.max(0, 1 - u * u).toFixed(2); el.style.fontSize = (f.big ? 18 : 15) * (1 + 0.18 * Math.max(0, 1 - f.t * 8)) + 'px'; /* v91: 아레나 플로팅 텍스트 절제 */
  });
  for (let i = used; i < pool.length; i++) { if (pool[i].style.display !== 'none') pool[i].style.display = 'none'; }
  // 콤보 · 완벽 플래시 · 스피드라인
  const cb = $('#arenaCombo'); if (cb) { const c = Ar.combo >= 2 ? Ar.combo : 0; cb.classList.toggle('on', c > 0); if (c > 0) cb.innerHTML = UI.icon('bolt') + c + ' COMBO'; }
  const fl = $('#arenaFlash'); if (fl) fl.style.opacity = Math.min(0.85, (Ar.flashI || 0)).toFixed(2);
  const sl = $('#arenaSpeedlines'); if (sl) sl.style.opacity = Math.min(0.8, Math.max(Ar.camZoom, Ar.hitstop > 0 ? Ar.hitstop * 6 : 0)).toFixed(2);
  const cl = $('#arenaCounterHint'); if (cl) { const tele = (Ar.fighters || []).some(f => f.side === 'e' && !f.ko && f.state === 'telegraph'); cl.classList.toggle('on', tele && Ar.state === 'fight'); }
};
AUI.zoneInfo = function(){
  const g = D.game; const Fd = W.field; const p = Fd.player;
  const zones = [{ id: 'citadel', ko: '해골 성채 관문', x: 0, z: -84, r: 15 }, { id: 'lake', ko: '달빛 호수', x: -66, z: 56, r: 15 }, { id: 'deepforest', ko: '깊은 숲', x: -72, z: -62, r: 26 }, { id: 'hill', ko: '바람 언덕 · 모래해안', short: '바람 언덕', x: 74, z: -56, r: 19 }, { id: 'snowfield', ko: '서리 설원', short: '서리 설원', x: 46, z: -74, r: 18 }, { id: 'plaza', ko: '광장', x: 0, z: 0, r: 13.5 }, { id: 'cafe', ko: '내 카페', x: Fd.CAFE.x, z: Fd.CAFE.z, r: 8 }, { id: 'arena', ko: '결투장', x: 22.5, z: 7.8, r: 9.5 }, { id: 'arcade', ko: '오락실', x: Fd.ARCADE.x, z: Fd.ARCADE.z, r: 5 }, { id: 'pond', ko: '달빛 연못', x: Fd.POND.x, z: Fd.POND.z, r: 11 }, { id: 'forest', ko: '속삭임 숲', x: Fd.FOREST.x, z: Fd.FOREST.z, r: 20 }, { id: 'meadow', ko: '햇살 들판', x: Fd.MEADOW.x, z: Fd.MEADOW.z, r: 14 }, { id: 'ruins', ko: '고대 유적', x: Fd.RUINS.x, z: Fd.RUINS.z, r: 10 }, { id: 'dungeon', ko: '고대 던전', x: Fd.DUNGEON.x, z: Fd.DUNGEON.z, r: 8 }];
  let cur = null, bd = 1e9; zones.forEach(zz => { const d2 = Math.hypot(p.x - zz.x, p.z - zz.z) / zz.r; if (d2 < 1 && d2 < bd) { bd = d2; cur = zz; } });
  const t = g.time; const phase = (t >= 0.62 && t < 0.88) ? '저녁' : (t >= 0.88 || t < 0.08) ? '밤' : (t < 0.2) ? '새벽' : '낮';
  /* v118(#59170): 지역 칩은 '지역 · N일차'만 — 낮/저녁/밤/새벽은 data-phase(점 색)로, 잘림 0 */
  return { zone: cur ? cur.ko : '들판', id: cur ? cur.id : 'field', day: g.daily.day || 1, phase, text: (cur ? (cur.short || cur.ko) : '들판') + ' · ' + (g.daily.day || 1) + '일차' };
};
AUI.updateZoneChip = function(){ const el = $('#zoneChip'); if (!el) return; const zi = AUI.zoneInfo(); const tx = el.querySelector('#zoneChipTx') || el; if (tx.textContent !== zi.text) tx.textContent = zi.text; try { if (el.getAttribute('data-phase') !== zi.phase) el.setAttribute('data-phase', zi.phase); const al = zi.zone + ' · ' + zi.day + '일차 · ' + zi.phase + ' · 월드 맵 열기'; if (el.getAttribute('aria-label') !== al) el.setAttribute('aria-label', al); el.classList.toggle('zc-long', zi.text.length >= 14); } catch (e) {} };

/* ---------------- 초기화 · 바인딩 ---------------- */
/* v182 병렬 1 (#44711·#44713): 중앙 팝(.lw-pop) ↔ 상단 토스트(#arcadeFloatLayer) 분리 상태 적용/원복 */
AUI._v182PopApply = function(on){
  on = !!on; if (AUI._v182PopOn === on) return;
  AUI._v182PopOn = on;
  try {
    const ap = document.getElementById('arcadePlay'); if (ap && ap.classList) ap.classList.toggle('lw-pop-on', on);
    const fl = document.getElementById('arcadeFloatLayer'); if (fl && fl.style) { if (on) fl.style.setProperty('top', 'calc(30% + 52px)', 'important'); else fl.style.removeProperty('top'); }
  } catch (e0) {}
};
AUI.updateArcadeUI = function(dt){
  if (!W.arcade || !W.arcade.active) { AUI._v182PopApply(false); return; }
  const hud = W.arcadeHud(); const gid = W.arcade.active;
  // 플로팅 텍스트 (매 프레임 가벼운 DOM)
  const fl = $('#arcadeFloatLayer');
  if (fl) { /* v103(#43637): 거대 플로팅 나열 → 동시 1개 · 작은 1줄 알약(top safe+118px · 13px) — 도로·게이트 시야 100% 확보. id 가 바뀔 때만 innerHTML 갱신(매 프레임 churn 0) */ const _fls = hud.floats || []; const _last = _fls.length ? _fls[_fls.length - 1] : null; const _fh = _last ? '<span class="af-' + (_last.big ? 'big' : 'sm') + '" data-fid="' + (_last.id || 0) + '" style="color:' + _last.color + '">' + esc(_last.text) + '</span>' : ''; if (AUI._flHtml !== _fh) { AUI._flHtml = _fh; fl.innerHTML = _fh; } }
  /* v56(기준표 §14-3): 팡팡 러시! 피격 레드 비네트 플래시 — 감쇠가 빠르므로 10Hz 스로틀 밖에서 매 프레임 반영 */
  if (gid !== 'rush') AUI._v182PopApply(false);
  if (gid === 'rush') {
    /* v182 병렬 1 (#44711·#44713): 중앙 팝(.lw-pop.on)이 떠 있는 동안 상단 토스트(#arcadeFloatLayer · '빗나감!' 등)가
       같은 줄에서 글씨를 덮던 문제 — 팝이 보일 때만 토스트를 팝 아래(30% + 52px)로 내리고, 보스전에서는 기존 계층을 유지한다.
       무변화 시 즉시 반환(매 프레임 querySelector 0 — 활성 팝 엘리먼트를 캐시해 재사용) */
    try {
      const _R = W.arcade.rush; const _fx = document.getElementById('lwFx');
      let _pe = AUI._v182PopEl;
      if (_pe && (!_pe.parentNode || !_pe.classList || !_pe.classList.contains('on'))) _pe = null;
      if (!_pe && _fx && _fx.querySelector) _pe = _fx.querySelector('.lw-pop.on:not(.lw-bossline)');
      AUI._v182PopEl = _pe;
      const _want = !!_pe && !(_R && _R.boss && _R.boss.alive);
      AUI._v182PopApply(_want);
    } catch (e0) {}
    const df = $('#rushDamageFlash'); const R = W.arcade.rush;
    if (df) {
      /* v80: 게이트 통과 컬러 플래시(골드/시안) — 피격 레드 비네트보다 우선, 끝나면 CSS 레드 비네트로 원복 */
      const rf = (R && R.redFlash) || 0, gf = (R && R.gateFlash) || 0;
      const useGate = gf > rf && !!(R && R.gateFlashCol);
      df.style.opacity = Math.min(0.95, useGate ? gf * 0.9 : rf * 1.5).toFixed(2);
      const key = useGate ? R.gateFlashCol : '';
      if (df.dataset.flash !== key) {
        df.dataset.flash = key;
        df.style.background = useGate ? ('radial-gradient(ellipse at 50% 46%, rgba(255,255,255,0) 50%, ' + key + '66 76%, ' + key + 'b0 100%)') : '';
      }
    }
  }
  // 쿨다운성 HUD는 ~10Hz 스로틀
  AUI._lastHudT = (AUI._lastHudT || 0) + dt;
  if (AUI._lastHudT < 0.1) return;
  AUI._lastHudT = 0;
  if (gid === 'rush') AUI.renderRushHud(hud);
  else if (gid === 'survival') AUI.renderSurvivalHud(hud.survival);
};

AUI.bind = function(){
  // 오락실 허브 / 버튼
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#btnArcade')) { try { Sfx().click && Sfx().click(); } catch (er) {} AUI.openHub(); return; }
    if (t.closest('#arcadeClose')) { AUI.closeHub(); return; }
    if (t.closest('[data-arc-mode]')) { AUI.hubMode.hotMode = t.closest('[data-arc-mode]').getAttribute('data-arc-mode') === 'hot'; AUI.renderHub(); return; }
    if (t.closest('.arc-toggle-stages')) { const card = t.closest('.arc-card'); if (card) { const open=card.classList.toggle('open'); t.closest('.arc-toggle-stages').setAttribute('aria-expanded',String(open)); if(open){ const sc=card.querySelector('.route-scroll'), current=card.querySelector('.route-next')||Array.from(card.querySelectorAll('.route-node.done')).pop(); if(sc&&current) requestAnimationFrame(()=>{const sr=sc.getBoundingClientRect(), cr=current.getBoundingClientRect();sc.scrollTop=Math.max(0,sc.scrollTop+cr.top-sr.top-sc.clientHeight/2+cr.height/2);}); } } return; }
    const st = t.closest('[data-arc-start]'); if (st) { const gid = st.getAttribute('data-arc-start'); const stage = +st.getAttribute('data-stage') || 1; const card = t.closest('.arc-card'); let mode = 'quick'; if (gid === 'survival' && card) { const mb = card.querySelector('[data-sv-mode].on'); mode = mb ? mb.getAttribute('data-sv-mode') : 'quick'; } if (gid === 'survival') { AUI.openSurvivalPrep(stage, { mode, hot: AUI.hubMode.hotMode }); return; } AUI.startFromHub(gid, stage, { mode, hot: AUI.hubMode.hotMode }); return; }
    if (t.closest('#svShopOpen') || t.closest('[data-svprep-shop]') || t.closest('[data-res-shop]')) { AUI.openSvShop(); return; }
    if (t.closest('#svShopClose') || t.closest('[data-sv-shop-close]')) { AUI.closeSvShop(); return; }
    const buy = t.closest('[data-sv-buy]'); if (buy) { const r = W.arcadeBuyUpgrade && W.arcadeBuyUpgrade(buy.getAttribute('data-sv-buy')); if (r && r.ok) { UI.toast('영구 강화 완료! Lv.' + r.lv + ' (생존 골드 -' + r.cost + ')', 'good'); AUI.renderSvShop(); if (AUI.refreshSvUpPanels) AUI.refreshSvUpPanels(); AUI.renderHub(); UI.refreshHud(); } else if (r) UI.toast(r.reason === 'coins' ? '생존 골드가 부족해요! 서바이벌에서 모아 보세요.' : '이미 최대 레벨이에요!', 'warn'); return; }
    if (t.closest('#svPrepClose')) { AUI.closeSurvivalPrep(); return; }
    const spm = t.closest('[data-svp-mode]'); if (spm) { const k = spm.getAttribute('data-svp-mode'); if (AUI.svPrep && AUI.svPrep.opts) AUI.svPrep.opts.mode = k; spm.parentNode.querySelectorAll('[data-svp-mode]').forEach(x => { const on = x === spm; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); const sub = document.getElementById('svpModeSub'); if (sub) sub.textContent = k === 'quick' ? '2:30에 이어서 계속하기 팝업!' : k === 'regular' ? '10분 정규 도전' : '무한 생존'; try { Sfx().select && Sfx().select(); } catch (er) {} return; }
    const mpb = t.closest('[data-sv-map]'); if (mpb) { const k = mpb.getAttribute('data-sv-map'); if (W.SV_THEMES && W.SV_THEMES[k]) { const box = mpb.parentNode; if (box) box.querySelectorAll('[data-sv-map]').forEach(x => x.classList.toggle('on', x === mpb)); const po = AUI.svPrep || {}; const ch = (W.svChapterFor ? W.svChapterFor(po.stage || 1) : { theme: 'forest', ko: '' }); if (po.opts) { if (k === ch.theme) delete po.opts.map; else po.opts.map = k; } const sub = document.getElementById('svpMapSub'); if (sub) sub.textContent = (ch.ko ? ch.ko + ' · ' : '') + (W.SV_THEMES[k].sub || '') + (k === ch.theme ? '' : ' · 이번 판 선택'); try { UI.toast(W.SV_THEMES[k].ko + ' 바이옴' + (k === ch.theme ? ' (챕터 기본)' : '으로 이번 판 출전!'), 'good'); } catch (e) {} } return; }
    const svp = t.closest('[data-sv-pick]'); if (svp) { const k = svp.getAttribute('data-sv-pick'); D.game.survivalCls = k; D.save(); AUI.closeSurvivalPrep(); const po = AUI.svPrep; const _o = Object.assign({}, po.opts, { cls: k }); if (!_o.map) delete _o.map; AUI.startFromHub('survival', po.stage, _o); return; }
    if (t.closest('[data-sv-mode]')) { const card = t.closest('.arc-card'); const cur = t.closest('[data-sv-mode]'); if (card) { card.querySelectorAll('[data-sv-mode]').forEach(b => { const on = b === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); } return; }
    const upb = t.closest('[data-sv-up]'); if (upb) { const r = W.arcadeBuyUpgrade && W.arcadeBuyUpgrade(upb.getAttribute('data-sv-up')); if (r && r.ok) { UI.toast('영구 강화 완료! Lv.' + r.lv + ' (생존 골드 -' + r.cost + ')', 'good'); AUI.renderHub(); UI.refreshHud(); } else if (r) { UI.toast(r.reason === 'coins' ? '코인이 부족해요!' : '이미 최대 레벨이에요!', 'warn'); } return; }
    // 인게임 컨트롤
    if (t.closest('#arcadeQuitBtn')) { AUI.exitGameToField(); return; }
    if (t.closest('#rushExit')) { AUI.exitGameToField(); return; }
    if (t.closest('#pdExit')) { AUI.exitGameToField(); return; }
    if (t.closest('#pdHintBtn')) { const pd0 = W.arcade.pd; if (pd0 && Math.max(0, AUI.pdHintMax - (pd0.hints || 0)) > 0) { W.arcadePetdokuHint(); AUI.renderPetdoku(); } return; }
    if (t.closest('[data-pd-mode]')) { AUI.pdMode = t.closest('[data-pd-mode]').getAttribute('data-pd-mode') === 'pet' ? 'pet' : 'x'; try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} AUI.renderPetdoku(); return; }
    if (t.closest('#pdAutoX')) { AUI.pdAutoX = !AUI.pdAutoX; try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} AUI.renderPetdoku(); return; }
    if (t.closest('#pdResetBtn')) { W.arcadePetdokuReset(); AUI.renderPetdoku(); return; }
    if (t.closest('#svExit')) { AUI.exitGameToField(); return; }
    if (t.closest('#svChestSpin')) { if (AUI.svChestState === 'done') AUI.svChestClose(); else AUI.svChestSpin(); return; }
    const cardB = t.closest('[data-sv-card]'); if (cardB) { W.arcadeDraftPick(+cardB.getAttribute('data-sv-card')); return; }
    if (t.closest('[data-sv-offer]')) { const ch = t.closest('[data-sv-offer]').getAttribute('data-sv-offer'); W.arcadeSurvivalContinue(ch); return; }
    const pdC = t.closest('.pd-cell'); if (pdC) { UI.pdTapCell(+pdC.getAttribute('data-r'), +pdC.getAttribute('data-c')); return; }
    // 채팅 · 맵 · 멀티 · 모험가
    if (t.closest('#chatBtn')) { AUI.openChat(); return; }
    if (t.closest('#chatClose')) { AUI.closeChat(); return; }
    if (t.closest('#chatSend')) { AUI.sendChat($('#chatInput') ? $('#chatInput').value : ''); return; }
    if (t.closest('#chatMpBtn')) { AUI.closeChat(); AUI.openMP(); return; }
    if (t.closest('#zoneChip') || t.closest('#mapBtn')) { AUI.openWorldMap(); return; }
    if (t.closest('#worldMapClose')) { AUI.closeWorldMap(); return; }
    if (t.closest('#cafeVip') && t.closest('#vipServeBtn')) { UI.vipServeClick(); return; }
    if (t.closest('#optHero')) { UI.closeMenu(); AUI.openHeroPicker(); return; }
    if (t.closest('#optChatBtn')) { UI.closeMenu(); AUI.openChat(); return; }
    if (t.closest('#optMpBtn')) { UI.closeMenu(); AUI.openMP(); return; }
  });
  const chatInp = $('#chatInput'); if (chatInp) chatInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); AUI.sendChat(chatInp.value); } });
  AUI.bindResult(); AUI.bindWorldMap(); AUI.bindMP(); AUI.bindHero();
  // 설정 슬라이더/토글 (menuBody 위임)
  const mb = $('#menuBody');
  if (mb) {
    mb.addEventListener('input', (e) => {
      const el = e.target; const id = el.id; const g = D.game.settings;
      if (id === 'optBgm') { g.bgm = +el.value; applyAudio(); }
      else if (id === 'optSfx') { g.sfx = +el.value; applyAudio(); }
      else if (id === 'optVoice') { g.voice = +el.value; applyAudio(); }
      else if (id === 'optCamSens') { g.camSens = +el.value; }
      else if (id === 'optJoyOp') { g.joyOpacity = +el.value; document.body.style.setProperty('--joy-op', g.joyOpacity); }
      const lb = el.parentElement && el.parentElement.querySelector('output'); if (lb) lb.textContent = el.value;
    });
    mb.addEventListener('change', (e) => {
      const el = e.target; const id = el.id; const g = D.game.settings;
      if (id === 'optBgm' || id === 'optSfx' || id === 'optVoice' || id === 'optCamSens' || id === 'optJoyOp') { D.save(); }
    });
    mb.addEventListener('click', (e) => {
      const t2 = e.target;
      if (t2.closest('[data-gfx]')) { const q = t2.closest('[data-gfx]').getAttribute('data-gfx'); D.game.settings.gfxMode = q; if (W.setQuality) W.setQuality(q); D.game.settings.graphics = W.quality || 'mid'; D.save(); UI.renderMenu(); return; }
      if (t2.closest('#optAutoFollow')) { D.game.settings.autoFollow = !D.game.settings.autoFollow; D.save(); UI.renderMenu(); return; }
      if (t2.closest('#optVibration')) { D.game.settings.vibration = !D.game.settings.vibration; D.save(); UI.renderMenu(); return; }
      if (t2.closest('#optExport')) { try { const raw = JSON.stringify(D.game); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(raw).catch(() => {}); UI.toast('세이브 데이터를 복사했어요! (' + raw.length + '자)', 'good'); D.game.flags = D.game.flags || {}; D.game.flags.lastExport = raw.length; } catch (er) {} return; }
      if (t2.closest('[data-mp-emote]')) { return; }
    });
  }
  // 멀티 이모트 선택 (모달 내 별도 위임)
  const mm = $('#mpModal'); if (mm) mm.addEventListener('click', (e) => { const em = e.target.closest('[data-mp-emote]'); if (em) MP.emote(em.getAttribute('data-mp-emote')); });
  // 채팅 앰비언트
  setInterval(() => { const d = $('#chatDrawer'); if (d && d.classList.contains('open') && Math.random() < 0.6) chatAdd('', AMBIENT[(Math.random() * AMBIENT.length) | 0], true); }, 6500);
};
/* ================================================================ v59 (?v=59) — ② 탕탕특공대 초슬림 HUD + 펼침 상세 메뉴 (5종 공통)
   · 상단 6px 그린→골드 진행/EXP 바 · 좌측 골드 Lv/S pill · 중앙 대형 Jalnan 타이머/점수/이동
   · 우측 반투명 다크 칩 2개 · 좌측 원형 ← (일시정지 · 펼침 메뉴) · 컴팩트 슬롯 줄 + ▾
   · 하단 HP 바(#E84545, 안드로이드 3버튼 바 위) · 펼침 상세 메뉴(무기/패시브/강화/목표/요약 + 소리·계속·재도전·나가기) */
D.V59 = D.V59 || {}; D.V59.slim = true;
const V59 = AUI.v59 = AUI.v59 || {};
const V59_CLK = (t) => { t = Math.max(0, Math.floor(t || 0)); const m = Math.floor(t / 60), s = t % 60; return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); };
const V59_TIPS = {
  match3: '두 간식의 위치를 바꿔 목표를 채우세요. 특수 간식끼리 바꾸면 함께 터져요.',
  tileking: '트레이에 같은 타일 3개를 나란히 모으세요. 올리기로 최대 5개를 잠시 보관할 수 있어요.',
  rush: '좌우로 움직여 파란 게이트를 통과하세요. 보스의 돌진 예고가 보이면 보스 앞에 화력을 모으세요.',
  survival: '드래그로 이동하고 공격은 자동으로 맡기세요. 바닥의 젬을 모으면 새 능력을 고를 수 있어요.',
  aqua: '작은 물고기를 먹고 성장하세요. 초록 이름=먹이 · 빨강 이름=천적! 「정산하고 나가기」를 누르면 지금까지의 기록을 정산해 결과를 보여드려요.'
};
const V59_ICONS = {
  resume: 'assets/artpack/mechanics/arrow_right.webp',
  retry: 'assets/artpack/boosters-b/reverse.webp',
  exit: 'assets/ui/unified/u-arcade-cabinet.webp',
  mute: 'assets/artpack/suika/bell.webp',
  coin: 'assets/artpack/boosters-a/bonus_coins.webp'
};
const V59_RUSH_ART = { basic: 'assets/artpack/survival-aqua/orb.webp', shotgun: 'assets/artpack/survival-aqua/arrow.webp', fire: 'assets/artpack/survival-aqua/fireball.webp', holy: 'assets/artpack/survival-aqua/sword.webp', axe: 'assets/artpack/survival-aqua/axe.webp', laser: 'assets/artpack/boosters-a/lightning_orb.webp' };
/* v61(#51953·43360): 원형 ←·▾ 버튼 광학 비율 — 굵고 둥근 SVG 스트로크(2.9)가 원 지름의 53~55%를 채우고 정중앙 */
const V59_SVG_BACK = '<svg class="v59-ico v59-ico-back" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 12H5M11.4 5.6 5 12l6.4 6.4" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const V59_SVG_MORE = '<svg class="v59-ico v59-ico-more" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 8.3 12 15.7l7-7.4" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'; /* v64(#52132·43367): ←와 같은 14유닛 스팬의 굵은 쉐브론 */
const V59_TK_ICONS = { undo: 'assets/ui/tileking-tools/tk-undo.webp', wand: 'assets/ui/tileking-tools/tk-wand.webp', shuffle: 'assets/ui/tileking-tools/tk-shuffle.webp', raise: 'assets/ui/tileking-tools/tk-raise.webp' };
const V59_TK_NAMES = { undo: '되돌리기', wand: '마법봉', shuffle: '섞기', raise: '올리기' };
const V59_TK_TQ = '?v=54';
/* v61(#51995): 상세 정보 드로어(▾)와 일시정지를 분리 — 게임별 스테이지 목표 문구 */
const V59_GOAL = {
  survival: '적 웨이브를 버티고 보스를 격파해 스테이지를 클리어하세요.',
  rush: '파란 게이트를 통과해 진행도를 100% 채우고 보스를 격파하세요.',
  match3: '남은 이동 횟수 안에 스테이지 목표 간식을 모두 모으세요.',
  tileking: '제한 시간 안에 모든 타일을 같은 그림 3개씩 맞춰 없애세요.',
  aqua: '작은 물고기를 먹고 목표 레벨까지 성장하세요. 나가면 기록이 정산돼요.'
};

function v59MoreHtml(){ return '<button type="button" class="v59-more" aria-label="상세 정보 열기">' + V59_SVG_MORE + '</button>'; }
function v59ChipsHtml(chips){ return (chips || []).map(c => '<span class="v59-chip' + (c[2] ? ' ' + c[2] : '') + '"' + (c[2] === 'rank' ? ' role="button" tabindex="0" data-v59rank="1" aria-label="실시간 랭킹 순위표 열기"' : '') + '><em>' + esc(c[0]) + '</em><b>' + esc(c[1]) + '</b></span>').join(''); }
function v59SvArt(id, evolved){ return (evolved && SV_ART_EVO[id]) ? SV_ART_EVO[id] : SV_ART[id]; }
function v59SvWeapons(sv){
  return (sv.weapons || []).slice(0, 6).map(w => {
    const art = v59SvArt(w.id, !!w.evolved); const def = (W.SV_WEAPONS || {})[w.id] || {};
    const evoPv = def.evo ? ((sv.passives || {})[def.evo.passive] || 0) : 0;
    const ready = !!(def.evo && w.lvl >= 3 && !w.evolved && evoPv >= 2);
    const lv = w.evolved ? '★' : String(Math.max(1, Math.min(3, w.lvl | 0)));
    const img = art ? '<img src="' + SV_ART_BASE + art + '.webp' + AV + '" alt="" draggable="false">' : '';
    return '<span class="v59-slot w' + (w.evolved ? ' evo' : '') + (ready ? ' ready' : '') + '" title="' + esc(w.ko || def.ko || w.id) + '">' + img + '<b class="v59-slot-lv">' + lv + '</b></span>';
  }).join('');
}
function v59SurvivalMenu(sv){
  const wrow = (sv.weapons || []).map(w => {
    const art = v59SvArt(w.id, !!w.evolved); const def = (W.SV_WEAPONS || {})[w.id] || {};
    return '<div class="v59m-item' + (w.evolved ? ' evo' : '') + '">' + (art ? '<img src="' + SV_ART_BASE + art + '.webp' + AV + '" alt="" draggable="false">' : '') + '<b>' + esc(w.ko || def.ko || w.id) + '</b><i>' + (w.evolved ? '★ 진화' : 'Lv.' + w.lvl) + '</i></div>';
  }).join('');
  const prow = Object.keys(sv.passives || {}).map(id => {
    const def = (W.SV_PASSIVES || {})[id] || {}; const art = SV_ART[id];
    return '<div class="v59m-item p">' + (art ? '<img src="' + SV_ART_BASE + art + '.webp' + AV + '" alt="" draggable="false">' : '') + '<b>' + esc(def.ko || id) + '</b><i>Lv.' + sv.passives[id] + '</i></div>';
  }).join('');
  const nW = (sv.weapons || []).length, nP = Object.keys(sv.passives || {}).length;
  const erow = (sv.weapons || []).filter(w => { const d = (W.SV_WEAPONS || {})[w.id] || {}; return !!d.evo; }).map(w => {
    const d = (W.SV_WEAPONS || {})[w.id] || {}; const ev = d.evo; const art = v59SvArt(w.id, !!w.evolved); const pv = (sv.passives || {})[ev.passive] || 0; const pd = (W.SV_PASSIVES || {})[ev.passive] || {};
    const done = !!w.evolved; const ready = !done && w.lvl >= 3 && pv >= 2;
    const pct = done ? 100 : Math.round((Math.min(3, w.lvl) / 3 * 0.5 + Math.min(2, pv) / 2 * 0.5) * 100);
    const st = done ? '진화 완료' : ready ? '지금 진화 가능!' : ('무기 Lv.' + Math.min(3, w.lvl) + '/3 · ' + (pd.ko || ev.passive) + ' ' + pv + '/2');
    return '<div class="v59m-row evo' + (done ? ' done' : ready ? ' ready' : '') + '"><span class="v59m-goal-ic">' + (art ? '<img src="' + SV_ART_BASE + art + '.webp' + AV + '" alt="" draggable="false">' : '') + '</span><span class="v59m-row-lb"><b>' + esc(d.ko || w.id) + ' → ' + esc(ev.name) + '</b><em>' + esc(st) + '</em></span><span class="v59m-mini"><i style="width:' + pct + '%"></i></span></div>';
  }).join('');
  const nE = (sv.weapons || []).filter(w => { const d = (W.SV_WEAPONS || {})[w.id] || {}; return !!d.evo; }).length;
  return {
    title: (sv.mapName || '속삭임 숲') + ' · STAGE ' + sv.stage,
    stats: [['생명', Math.max(0, Math.round(sv.hp)) + '/' + Math.round(sv.maxHp)], ['레벨', 'Lv.' + sv.lvl], ['처치', sv.kills], ['생존 골드', sv.gold || 0], ['젬', sv.gems || 0], ['경과', V59_CLK(sv.t) + ' / ' + (sv.mode === 'infinite' ? '∞' : V59_CLK(sv.limit))]],
    sec: '<div class="v59m-sec-t"><span>보유 무기</span><em>' + nW + ' / 6</em></div>' + (wrow ? '<div class="v59m-grid">' + wrow + '</div>' : '<div class="v59m-empty">아직 무기가 없어요</div>') +
         '<div class="v59m-sec-t"><span>진화 조합</span><em>' + (nE ? nE + '종' : '') + '</em></div>' + (erow || '<div class="v59m-empty">진화 가능한 무기를 먼저 얻으세요</div>') +
         '<div class="v59m-sec-t"><span>패시브</span><em>' + nP + ' / 6</em></div>' + (prow ? '<div class="v59m-grid">' + prow + '</div>' : '<div class="v59m-empty">아직 패시브가 없어요</div>')
  };
}
/* v168(69640): 무한 성장 크기 표기 — 100cm 미만 '13.7cm', 그 이상 '1.2m'·'3.79k'·'10.72M'… */
function aqSizeText(cm){ try { const r = D.V106 && D.V106.aquaRel; if (r && typeof r.formatAqSize === 'function') return r.formatAqSize(cm); } catch (e) {} const v = +cm; return (isFinite(v) ? Math.max(0, v) : 0).toFixed(1) + 'cm'; }
function v59AquaMenu(a, slim){
  const coins = a.coins || 0;
  const defs = [['growth', '성장', '성장 +10%'], ['speed', '속도', '이동 +7%'], ['xpMul', 'XP 배율', 'XP +15%']];
  const rows = defs.map(d => {
    const lv = (a.statLv || {})[d[0]] || 0; const cost = (slim && slim.statCost) ? slim.statCost(lv) : (8 + lv * 6); const can = coins >= cost;
    return '<div class="v59m-row"><span class="v59m-row-lb"><b>' + d[1] + '</b><em>Lv.' + lv + ' · ' + d[2] + ' / Lv</em></span><button type="button" class="v59m-buy' + (can ? ' can' : '') + '" data-v59m="buy" data-k="' + d[0] + '"' + (can ? '' : ' disabled') + '><img src="' + V59_ICONS.coin + AV + '" alt="" draggable="false">' + cost + '</button></div>';
  }).join('');
  const eb = a.eggBuf || {}; const ebn = { speed: '질풍', growth: '성장', xp: 'XP×2' };
  const buffs = ['speed', 'growth', 'xp'].filter(k => eb[k] > 0).map(k => '<span class="v59m-tag">' + ebn[k] + ' ' + eb[k].toFixed(1) + 's</span>').join('');
  const total = (a.allRanks && a.allRanks.length) || 0;
  const fr = a.frenzy || {};
  return {
    title: (a.biome.idx + 1) + '장 ' + a.biome.name + ' · Lv.' + a.lv,
    stats: [['크기', aqSizeText(a.cm)], ['랭킹', a.rank + '위' + (total ? ' / ' + total + '명' : '')], ['점수', a.score], ['콤보', '×' + (a.combo || 0)], ['먹은 수', a.eats || 0], ['생존', V59_CLK(a.t)]],
    sec: '<div class="v59m-sec-t"><span>성장 강화</span><em>코인 ' + coins + '</em></div>' + rows + (buffs ? '<div class="v59m-tags">' + buffs + '</div>' : '') +
         '<div class="v59m-sec-t"><span>바다 정보</span><em>목표 Lv.' + (a.goalLv || 30) + '</em></div><div class="v59m-note">' +
         (fr.active ? 'FRENZY 광란 중! 성장·XP ×2 (' + (fr.remain || 0).toFixed(1) + '초 남음)' : 'FRENZY 게이지 ' + (fr.gauge || 0) + '% — 연속 포식 콤보로 충전!') +
         ' · 부스트 ' + (a.boostT > 0 ? '대시 중' : (a.boostCd <= 0 ? '준비됨' : a.boostCd.toFixed(1) + '초')) + '</div>'
  };
}
function v59Match3Menu(m, goals, gp){
  const imgs = Array.from(document.querySelectorAll('#m3Goals .m3-goal-ico img')).map(im => im.outerHTML);
  const rows = (goals || []).map((g, i) => { const done = (g.got || 0) >= g.need; const pct = clamp((g.got || 0) / Math.max(1, g.need), 0, 1) * 100; return '<div class="v59m-row goal' + (done ? ' done' : '') + '"><span class="v59m-goal-ic">' + (imgs[i] || '') + '</span><span class="v59m-row-lb"><b>목표 간식 ' + (i + 1) + '</b><em>' + Math.min(g.got || 0, g.need) + ' / ' + g.need + '</em></span><span class="v59m-mini"><i style="width:' + pct.toFixed(0) + '%"></i></span></div>'; }).join('');
  const feverOn = (m.feverT || 0) > 0;
  const doneN = (goals || []).filter(g => (g.got || 0) >= g.need).length;
  return {
    title: 'STAGE ' + m.stage + ' · 베이커리',
    stats: [['점수', m.score], ['남은 이동', m.moves + '수'], ['콤보', '×' + (m.combo || 0)], ['FEVER', feverOn ? '×2 진행' : Math.round(m.fever || 0) + '%'], ['목표 진행', Math.round(gp) + '%'], ['스테이지', m.stage]],
    sec: '<div class="v59m-sec-t"><span>스테이지 목표</span><em>' + ((goals || []).length ? doneN + ' / ' + goals.length + ' 완료' : '') + '</em></div>' + (rows || '<div class="v59m-empty">목표 없음</div>') +
         '<div class="v59m-sec-t"><span>특수 간식 규칙</span><em></em></div><div class="v59m-note">4개 일렬 = 로켓 · L/T 모양 = 폭탄 · 5개 일렬 = 무지개 간식 · 2×2 = 프로펠러. 콤보를 쌓으면 FEVER 타임 ×2!</div>'
  };
}
function v59TileMenu(tk, remain){
  const it = tk.items || {};
  const items = ['undo', 'wand', 'shuffle', 'raise'].map(k => '<div class="v59m-item t"><img src="' + V59_TK_ICONS[k] + AV + '" alt="" draggable="false"><b>' + V59_TK_NAMES[k] + '</b><i>' + (it[k] != null ? it[k] : 0) + '개</i></div>').join('');
  const free = 7 - (tk.tray || []).length;
  return {
    title: tk.stage + '단계 · ' + (tk.seq ? '연속 매치' : '자유 매치'),
    stats: [['점수', tk.score], ['남은 시간', V59_CLK(tk.time)], ['남은 타일', remain], ['트레이 빈칸', free + ' / 7'], ['스테이지', tk.stage], ['모드', tk.seq ? '연속 매치' : '자유 매치']],
    sec: '<div class="v59m-sec-t"><span>보유 도구</span><em></em></div><div class="v59m-grid">' + items + '</div>' +
         '<div class="v59m-sec-t"><span>스테이지 규칙</span><em></em></div><div class="v59m-note">같은 타일 3개를 나란히 모으면 팝! 트레이는 7칸이고, 빈칸이 부족하면 실패예요. 되돌리기·마법봉·섞기·올리기로 위기를 넘기세요.' + (tk.blindMode ? ' 위를 비우면 ? 타일이 열려요.' : '') + '</div>'
  };
}

V59.model = function(gid){
  const hud = (W.arcadeHud && W.arcadeHud()) || {};
  if (gid === 'survival' && hud.survival) {
    const sv = hud.survival;
    const hpP = clamp(sv.hp / Math.max(1, sv.maxHp), 0, 1) * 100;
    return {
      game: 'survival', alert: false,
      bar: clamp(sv.xp / Math.max(1, sv.xpNeed), 0, 1) * 100,
      lv: 'Lv.' + sv.lvl, big: V59_CLK(sv.t), sub: ((sv.chapterIdx != null ? (sv.chapterIdx + 1) + '챕터 · ' : '') + (sv.mapName || '속삭임 숲')),
      chips: [['처치', sv.kills], ['골드', sv.gold || 0]],
      fever: (sv.fever ? { label: sv.fever.on ? 'FEVER RUSH!' : 'FEVER', p: sv.fever.on ? Math.min(100, (sv.fever.t / 6) * 100) : sv.fever.p, txt: sv.fever.on ? sv.fever.t.toFixed(1) + 's' : sv.fever.p + '%', on: !!sv.fever.on } : null),
      slots: v59SvWeapons(sv) + v59MoreHtml(),
      hp: { p: hpP, txt: Math.max(0, Math.round(sv.hp)) + '/' + Math.round(sv.maxHp), low: sv.hp <= sv.maxHp * 0.25 },
      boost: null, menu: v59SurvivalMenu(sv)
    };
  }
  if (gid === 'aqua') {
    const a = W.aquaState ? W.aquaState() : null; if (!a) return null;
    const slim = D.V106 && D.V106.aquaSlim;
    const bi = (slim && slim.boostInfo) ? slim.boostInfo() : null;
    const cd = bi ? bi.cd : (a.boostCd || 0), bt = bi ? bi.t : (a.boostT || 0);
    const ready = cd <= 0;
    const bp = bt > 0 ? (bt / ((bi && bi.tMax) || 1)) * 100 : (ready ? 100 : (1 - cd / ((bi && bi.cdMax) || 4.5)) * 100);
    const goalPct = a.lv >= (a.goalLv || 999) ? 100 : clamp(a.xp / Math.max(1, a.xpNeed), 0, 1) * 100;
    const buffs = [['growth', '성장'], ['speed', '속도'], ['xpMul', 'XP×']].map(k => { const lv = (a.statLv || {})[k[0]] || 0; return '<span class="v59-slot buff"><b>' + k[1] + '</b><i>Lv.' + lv + '</i></span>'; }).join('');
    return {
      game: 'aqua', alert: false,
      bar: goalPct, lv: 'Lv.' + a.lv, big: V59_CLK(a.t),
      sub: (a.biome.idx + 1) + '장 ' + (a.biome.short || a.biome.name),
      chips: [['랭킹', a.rank + '위', 'rank'], ['크기', aqSizeText(a.cm)]], /* v93(#55059): 랭킹 칩 탭 → TOP 10 순위표 카드 · v160(#44178): 크기 소수점 1자리 · v168(69640): 무한 성장 포맷(cm→m→k→M) */
      fever: (a.frenzy ? { label: a.frenzy.active ? 'FRENZY!' : 'FRENZY', p: a.frenzy.active ? Math.min(100, ((a.frenzy.t || 0) / (a.frenzy.dur || 6)) * 100) : (a.frenzy.gauge || 0), txt: a.frenzy.active ? (a.frenzy.t || 0).toFixed(1) + 's' : (a.frenzy.gauge || 0) + '%', on: !!a.frenzy.active } : null),
      slots: buffs + v59MoreHtml(),
      hp: null,
      boost: { txt: bt > 0 ? bt.toFixed(1) + 's' : (ready ? 'READY' : cd.toFixed(1) + 's'), p: clamp(bp, 0, 100), on: bt > 0, ready: ready, mode: bt > 0 ? 'on' : (ready ? 'ready' : 'cd') }, /* v93(#55120): READY/발동(남은 시간)/쿨다운(N.Ns) */
      menu: v59AquaMenu(a, slim)
    };
  }
  if (gid === 'rush' && hud.rush) {
    const r = hud.rush; const wp = r.weapon || null; const wname = r.weaponName || '기본 연사';
    /* v117(#58334·43710): HP 바 = 분대 / max(20, 최고분대) — ×1 시작을 5%로 정직하게, 피격마다 눈에 보이게 감소 */
    const _hm = Math.max(1, r.hpMax || Math.max(20, r.bestSquad || 1)); const _hpP = clamp((r.squad || 0) / _hm, 0, 1);
    const wart = wp ? (V59_RUSH_ART[wp] || V59_RUSH_ART.basic) : V59_RUSH_ART.basic;
    const wpill = '<span class="v59-slot wpill">' + (wart ? '<img src="' + wart + AV + '" alt="" draggable="false">' : '') + '<b>' + esc(wname) + '</b></span>';
    const bossHp = r.boss ? Math.max(0, Math.round(r.boss.hp)) + ' / ' + Math.round(r.boss.maxHp) : (r.bossSpawned ? '격파!' : '대기 중');
    return {
      game: 'rush', alert: false,
      bar: clamp(r.progress || 0, 0, 1) * 100,
      lv: 'S.' + r.stage, big: Math.round((r.progress || 0) * 100) + '%', sub: (r.biomeKo || '속삭임 숲'),
      chips: [['처치', r.kills], ['분대', '×' + r.squad]],
      fever: (r.od ? { label: r.od.on ? 'OVERDRIVE!' : 'OVERDRIVE', p: r.od.on ? Math.min(100, (r.od.t / 6) * 100) : r.od.p, txt: r.od.on ? r.od.t.toFixed(1) + 's' : r.od.p + '%', on: !!r.od.on } : null),
      slots: wpill + v59MoreHtml(),
      hp: { p: _hpP * 100, txt: '×' + (r.squad || 0), low: _hpP <= 0.25 },
      boost: null,
      menu: {
        title: (r.biomeKo || '속삭임 숲') + ' · STAGE ' + r.stage,
        stats: [['진행', Math.round((r.progress || 0) * 100) + '%'], ['처치', r.kills], ['점수', r.score], ['분대', '×' + r.squad + ' (최고 ×' + (r.bestSquad || r.squad) + ')'], ['보스', bossHp], ['스테이지', r.stage]],
        sec: '<div class="v59m-sec-t"><span>보유 무기</span><em>게이트로 교체</em></div><div class="v59m-grid"><div class="v59m-item"><img src="' + (wart || V59_RUSH_ART.shotgun) + AV + '" alt="" draggable="false"><b>' + esc(wname) + '</b><i>' + (wp ? '전용 무기' : '기본') + '</i></div></div>' +
             '<div class="v59m-sec-t"><span>스테이지 규칙</span><em></em></div><div class="v59m-note">좌우 드래그로 분대를 움직여 파란 게이트(+·×)를 통과하세요. 무기 게이트로 산탄·화염·성검·쌍도끼·레이저를 얻고, 보스 돌진 예고가 뜨면 화력을 집중하세요.</div>'
      }
    };
  }
  if (gid === 'match3') {
    const m = (W.match3Hud && W.match3Hud()) || hud.match3; if (!m) return null;
    const goals = m.goals || [];
    const gp = goals.length ? goals.reduce((s, g) => s + clamp((g.got || 0) / Math.max(1, g.need), 0, 1), 0) / goals.length * 100 : 0;
    const gEl = document.getElementById('m3Goals');
    const gHtml = gEl ? gEl.innerHTML : '';
    const mv = Math.max(0, m.moves | 0); const feverOn = (m.feverT || 0) > 0;
    return {
      game: 'match3', alert: mv <= 5 && !m.over,
      bar: gp, lv: 'S.' + m.stage, big: '이동 ' + mv,
      sub: 'STAGE ' + m.stage + ((m.combo || 0) >= 2 ? ' · 콤보 ×' + m.combo : ''),
      chips: [['점수', m.score], ['피버', feverOn ? '×2' : Math.round(m.fever || 0) + '%']],
      slots: gHtml + v59MoreHtml(),
      hp: null, boost: null, menu: v59Match3Menu(m, goals, gp)
    };
  }
  if (gid === 'tileking') {
    const tk = W.tileState ? W.tileState() : null; if (!tk) return null;
    const total = (tk.tiles || []).length; const gone = (tk.tiles || []).filter(t => t.gone).length; const remain = total - gone;
    return {
      game: 'tileking', alert: tk.time <= 10,
      bar: total ? gone / total * 100 : 0, lv: 'S.' + tk.stage, big: V59_CLK(tk.time),
      sub: tk.stage + '단계 · ' + (tk.seq ? '연속 매치' : '자유 매치'),
      chips: [['점수', tk.score], ['타일', remain]],
      slots: v59MoreHtml(), hp: null, boost: null, menu: v59TileMenu(tk, remain)
    };
  }
  return null;
};

V59.ensure = function(){
  if (V59.hud) return;
  const play = $('#arcadePlay'); if (!play) return;
  const hud = document.createElement('div');
  hud.id = 'v59Hud'; hud.className = 'v59-hud'; hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML =
    '<i class="v59-bar"><b id="v59BarFill"></b></i>' +
    '<span class="v59-lv" id="v59Lv">Lv.1</span>' +
    '<div class="v59-chips" id="v59Chips"></div>' +
    '<div class="v59-center"><b id="v59Big"></b><span id="v59Sub"></span></div>' +
    '<button type="button" class="v59-back" id="v59Back" aria-label="일시정지 · 상세 메뉴">' + V59_SVG_BACK + '</button>' +
    '<div class="v59-slots" id="v59Slots"></div>' +
    '<div class="v59-fever" id="v59Fever" hidden><em id="v59FeverLabel">FEVER</em><span class="v59-fever-track"><i id="v59FeverFill"></i></span><b id="v59FeverTxt">0%</b></div>' +
    '<div class="v59-hp" id="v59Hp" hidden><span class="v59-hp-track"><i id="v59HpFill"></i></span><b id="v59HpTxt"></b></div>' +
    '<button type="button" class="v59-boost" id="v59Boost" hidden><span>부스트</span><b id="v59BoostTxt">READY</b></button>';
  play.appendChild(hud);
  V59.hud = hud;
  V59.el = {
    bar: $('#v59BarFill'), lv: $('#v59Lv'), chips: $('#v59Chips'), big: $('#v59Big'), sub: $('#v59Sub'),
    back: $('#v59Back'), slots: $('#v59Slots'), hp: $('#v59Hp'), hpFill: $('#v59HpFill'), hpTxt: $('#v59HpTxt'),
    boost: $('#v59Boost'), boostTxt: $('#v59BoostTxt'),
    fever: $('#v59Fever'), feverLabel: $('#v59FeverLabel'), feverFill: $('#v59FeverFill'), feverTxt: $('#v59FeverTxt')
  };
  hud.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#v59Back')) { e.preventDefault(); V59.openMenu(); return; }
    if (t.closest('.v59-more')) { e.preventDefault(); V59.openInfo(); return; }
    if (t.closest('#v59Boost')) { e.preventDefault(); V59.aquaBoost(); return; }
    if (t.closest('[data-v59rank]')) { e.preventDefault(); try { /* v135(#62763): 아쿠아는 상단 '랭킹 N위' 알약이 오른쪽 '실시간 순위' 박스 열기/닫기 토글 — 중복 박스 제거 */ if ((hud.getAttribute('data-game') || '') === 'aqua' && D.V106 && D.V106.aquaRankToggle) { D.V106.aquaRankToggle(); return; } if (window.CPL_RANKING && window.CPL_RANKING.open) { window.CPL_RANKING.open('aqua'); } else if (D.V106 && D.V106.aquaEggOpen) { D.V106.aquaEggOpen('rank'); } } catch (er) {} return; } /* v93(#55059): 랭킹 칩 → TOP 10 순위표 · v114(#57709): 통합 랭킹 시트(아쿠아 탭) 우선 */
  });
  V59.prepareMenu(document.getElementById('arcadePause'));
};

V59.apply = function(m){
  const hud = V59.hud, e = V59.el; if (!hud || !e) return;
  if (!m) { V59.hide(); return; }
  if (hud.getAttribute('data-game') !== m.game) { hud.setAttribute('data-game', m.game); V59._ch = null; V59._sl = null; }
  const bw = (Math.max(0, Math.min(100, m.bar || 0))).toFixed(1) + '%';
  if (e.bar.style.width !== bw) e.bar.style.width = bw;
  if (e.lv.textContent !== m.lv) e.lv.textContent = m.lv;
  if (e.big.textContent !== m.big) e.big.textContent = m.big;
  e.big.classList.toggle('low', !!m.alert);
  const subT = m.sub || ''; if (e.sub.textContent !== subT) e.sub.textContent = subT;
  const ch = v59ChipsHtml(m.chips); if (V59._ch !== ch) { V59._ch = ch; e.chips.innerHTML = ch; }
  /* v127: 분대 게이트 팝 유지 — 칩 innerHTML 이 새로 그려져도 680ms 창 안이면 새 '분대' 칩 b 에 팝 클래스를 다시 붙인다(기존엔 즉시 소실) */
  if (m.game === 'rush' && V59._squadPopAt && ((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - V59._squadPopAt) < 680) {
    const _chs = e.chips.querySelectorAll ? e.chips.querySelectorAll('.v59-chip') : [];
    for (let i = 0; i < _chs.length; i++) { const em = _chs[i].querySelector('em'); if (em && em.textContent === '분대') { const b = _chs[i].querySelector('b'); if (b && !b.classList.contains('rush-squad-pop')) b.classList.add('rush-squad-pop'); break; } }
  }
  const sl = m.slots || ''; if (V59._sl !== sl) { V59._sl = sl; e.slots.innerHTML = sl; }
  if (m.hp) {
    if (e.hp.hidden) e.hp.hidden = false;
    const w = m.hp.p.toFixed(1) + '%'; if (e.hpFill.style.width !== w) e.hpFill.style.width = w;
    if (e.hpTxt.textContent !== m.hp.txt) e.hpTxt.textContent = m.hp.txt;
    e.hp.classList.toggle('low', !!m.hp.low);
  } else if (!e.hp.hidden) e.hp.hidden = true;
  if (m.fever) {
    if (e.fever.hidden) e.fever.hidden = false;
    if (e.feverLabel.textContent !== m.fever.label) e.feverLabel.textContent = m.fever.label;
    const fw = (Math.max(0, Math.min(100, m.fever.p || 0))).toFixed(1) + '%'; if (e.feverFill.style.width !== fw) e.feverFill.style.width = fw;
    if (e.feverTxt.textContent !== m.fever.txt) e.feverTxt.textContent = m.fever.txt;
    e.fever.classList.toggle('on', !!m.fever.on);
  } else if (!e.fever.hidden) e.fever.hidden = true;
  if (m.boost) {
    if (e.boost.hidden) e.boost.hidden = false;
    if (e.boostTxt.textContent !== m.boost.txt) e.boostTxt.textContent = m.boost.txt;
    e.boost.style.setProperty('--v59bp', String(Math.round(m.boost.p)));
    e.boost.classList.toggle('on', !!m.boost.on);
    e.boost.classList.toggle('ready', !!m.boost.ready);
    const _bm = m.boost.mode || (m.boost.on ? 'on' : (m.boost.ready ? 'ready' : 'cd')); if (e.boost.getAttribute('data-mode') !== _bm) e.boost.setAttribute('data-mode', _bm);
  } else if (!e.boost.hidden) e.boost.hidden = true;
  V59._model = m;
};

V59.show = function(gid){
  V59.ensure(); if (!V59.hud) return;
  const play = $('#arcadePlay'); if (play) play.classList.add('v59');
  if (V59.hud.getAttribute('data-game') !== gid) { V59.hud.setAttribute('data-game', gid); V59._ch = null; V59._sl = null; V59._lastG = gid; }
  V59.hud.classList.add('on');
  V59.hud.setAttribute('aria-hidden', 'false'); /* v141: 보이는 미니게임 상단 HUD 가 aria-hidden=true 로 남아 스크린리더·UI 게이트에서 숨김 처리되던 것 수정 */
  V59.acc = 1;
  V59.tick(0, true);
};
V59.hide = function(){
  if (V59.hud) { V59.hud.classList.remove('on'); V59.hud.setAttribute('aria-hidden', 'true'); }
  if (V59.info) { V59.info.classList.remove('on'); V59.info.setAttribute('aria-hidden', 'true'); }
  const p = $('#arcadePlay'); if (p) p.classList.remove('v59');
  V59.game = null; V59._ch = null; V59._sl = null;
};
V59.tick = function(dt, force){
  const play = $('#arcadePlay'); const ar = W.arcade;
  if (!play || !ar || !ar.active || !play.classList.contains('show')) { if (V59.hud && V59.hud.classList.contains('on')) V59.hide(); return; }
  if (!V59.hud) V59.ensure(); if (!V59.hud) return;
  if (!V59.hud.classList.contains('on') || V59._lastG !== ar.active) { V59._lastG = ar.active; if (!V59.hud.classList.contains('on')) { V59.hud.classList.add('on'); V59.hud.setAttribute('aria-hidden', 'false'); } play.classList.add('v59'); V59._ch = null; V59._sl = null; force = true; }
  V59.acc = (V59.acc || 0) + (dt || 0);
  if (!force && V59.acc < 0.08) return; V59.acc = 0;
  if (ar.lastResult || ($('#arcadeResult') && $('#arcadeResult').classList.contains('show'))) return;
  let m = null; try { m = V59.model(ar.active); } catch (e) { m = null; }
  V59.apply(m);
};

V59.aquaBoost = function(){
  try { const slim = D.V106 && D.V106.aquaSlim; if (slim && slim.boost) { slim.boost(); V59.acc = 1; } } catch (e) {}
};

/* ---------------- 펼침 상세 메뉴 (기존 #arcadePause 를 다크 프로스트 상세 메뉴로 확장) ---------------- */
V59.prepareMenu = function(dlg){
  if (!dlg || dlg._v59m) return;
  dlg._v59m = true; dlg.classList.add('v59m');
  const body = document.createElement('div'); body.id = 'v59mBody'; body.className = 'v59m-body';
  const btns = Array.from(dlg.querySelectorAll(':scope > button'));
  const firstBtn = btns[0] || null;
  const leaveBtn = dlg.querySelector(':scope > button.leave');
  if (leaveBtn) dlg.insertBefore(body, leaveBtn); else if (firstBtn) dlg.insertBefore(body, firstBtn); else dlg.appendChild(body);
  if (firstBtn) firstBtn.classList.add('v59m-go');
  const leave = dlg.querySelector('.leave'); if (leave) leave.classList.add('v59m-leave');
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-v59m]') : null; if (!b) return;
    const act = b.getAttribute('data-v59m');
    if (act === 'mute') { e.preventDefault(); e.stopPropagation(); V59.toggleMute(); }
    else if (act === 'retry') { e.preventDefault(); e.stopPropagation(); V59.retry(); }
    else if (act === 'buy') { e.preventDefault(); e.stopPropagation(); V59.buyStat(b.getAttribute('data-k')); }
  });
  dlg.addEventListener('toggle', () => { if (dlg.open) { try { V59.fillMenu(); } catch (e) {} } });
};

V59.fillMenu = function(){
  const dlg = document.getElementById('arcadePause'); if (!dlg) return;
  const body = document.getElementById('v59mBody'); if (!body) return;
  const id = W.arcade && W.arcade.active; if (!id) { body.innerHTML = ''; return; }
  const h2 = dlg.querySelector('#pauseTitle'); if (h2) h2.textContent = '일시정지';
  const muted = !!(D.game.settings && D.game.settings.muted);
  /* v61(#51995): ← 는 컴팩트 일시정지 메뉴만 — 계속하기 · 다시 도전 · 소리 끄기 · 나가기 (무기·스탯 정보는 ▾ 상세 드로어로 분리) */
  const extras = '<div class="v59m-acts">' +
      '<button type="button" class="v59m-act retry" data-v59m="retry"><img src="' + V59_ICONS.retry + AV + '" alt="" draggable="false"><span>다시 도전</span></button>' +
      '<button type="button" class="v59m-act mute' + (muted ? ' on' : '') + '" data-v59m="mute"><img src="' + V59_ICONS.mute + AV + '" alt="" draggable="false"><span>' + (muted ? '소리 켜기' : '소리 끄기') + '</span></button>' +
    '</div>';
  body.innerHTML = extras;
};

/* ---------------- ▾ 전용 상세 정보 드로어 (#v59InfoDrawer · #51995) ---------------- */
V59.ensureInfo = function(){
  if (V59.info) return;
  const play = $('#arcadePlay'); if (!play) return;
  const d = document.createElement('div');
  d.id = 'v59InfoDrawer'; d.className = 'v59-info'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = '<div class="v59-info-sheet" role="dialog" aria-modal="true" aria-labelledby="v59InfoTitle">' +
    '<div class="v59-info-head"><div class="v59-info-ttl"><small id="v59InfoKicker"></small><h3 id="v59InfoTitle"></h3></div>' +
    '<button type="button" class="v59-info-close" id="v59InfoClose" aria-label="상세 정보 닫기">' + V59_SVG_MORE + '</button></div>' +
    '<div class="v59-info-body" id="v59InfoBody"></div>' +
    '<div class="v59-info-foot"><button type="button" class="v59-info-resume" id="v59InfoResume">계속하기</button></div>' +
    '</div>';
  play.appendChild(d);
  V59.info = d;
  d.addEventListener('click', (e) => {
    const t = e.target;
    const inSheet = !!(t.closest && t.closest('.v59-info-sheet'));
    if (!inSheet || (t.closest && (t.closest('#v59InfoClose') || t.closest('#v59InfoResume')))) { e.preventDefault(); V59.closeInfo(); return; }
    const b = (t.closest && t.closest('[data-v59m]')) || null;
    if (b) { const act = b.getAttribute('data-v59m'); if (act === 'buy') { e.preventDefault(); e.stopPropagation(); V59.buyStat(b.getAttribute('data-k')); } }
  });
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || !V59.info || !V59.info.classList.contains('on')) return;
    e.preventDefault(); e.stopImmediatePropagation(); V59.closeInfo();
  }, true);
};
V59.fillInfo = function(){
  const d = V59.info; if (!d) return;
  const id = W.arcade && W.arcade.active; if (!id) { const b0 = d.querySelector('#v59InfoBody'); if (b0) b0.innerHTML = ''; return; }
  let m = null; try { m = V59.model(id); } catch (e) {}
  const menu = m && m.menu; if (!menu) return;
  const def = D.ARCADE_GAMES[id] || { ko: '' };
  const kick = d.querySelector('#v59InfoKicker'), h3 = d.querySelector('#v59InfoTitle'), body = d.querySelector('#v59InfoBody');
  if (kick) kick.textContent = (def.ko || '아케이드') + ' · 상세 정보';
  if (h3) h3.textContent = menu.title || def.ko || '';
  if (!body) return;
  let goal = V59_GOAL[id] || '';
  if (id === 'survival') { try { const h = (W.arcadeHud && W.arcadeHud()) || {}; const sv = h.survival; if (sv) goal = sv.mode === 'infinite' ? '끝없이 버티며 최고 기록에 도전하세요.' : ('제한 시간 ' + V59_CLK(sv.limit) + ' 동안 생존하고 보스를 격파해 스테이지를 클리어하세요.'); } catch (e) {} }
  const stats = (menu.stats || []).map(s => '<div class="v59m-stat"><em>' + esc(s[0]) + '</em><b>' + esc(s[1]) + '</b></div>').join('');
  const tip = V59_TIPS[id] || '';
  body.innerHTML = '<div class="v59m-stats">' + stats + '</div>' +
    (goal ? '<div class="v59m-sec-t"><span>스테이지 목표</span><em></em></div><div class="v59m-note goal">' + esc(goal) + '</div>' : '') +
    '<div class="v59m-sec">' + (menu.sec || '') + '</div>' +
    (tip ? '<div class="v59m-sec-t"><span>플레이 팁</span><em></em></div><div class="v59m-note">' + esc(tip) + '</div>' : '');
  body.scrollTop = 0;
};
V59.openInfo = function(){
  const play = $('#arcadePlay'); const ar = W.arcade; const id = ar && ar.active;
  if (!id || !play || !play.classList.contains('show') || ar.lastResult || ($('#arcadeResult') && $('#arcadeResult').classList.contains('show'))) return;
  if (V59.info && V59.info.classList.contains('on')) return;
  if (id === 'survival' && ar.sv && ar.sv.paused) return;          /* 레벨업 · 상자 · 이어가기 중에는 열지 않음 */
  if (id === 'aqua' && $('#aquaRoomModal') && $('#aquaRoomModal').classList.contains('open')) return; /* v103: 자동 공용 방(.on)은 상세·일시정지를 막지 않는다 */
  if (id === 'match3' && ar.m3 && ar.m3.busy && !ar.m3.over) return;
  V59.ensureInfo(); if (!V59.info) return;
  ar.paused = true;
  V59.fillInfo();
  V59.info.classList.add('on'); V59.info.setAttribute('aria-hidden', 'false');
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
V59.closeInfo = function(){
  const d = V59.info; if (!d || !d.classList.contains('on')) return;
  d.classList.remove('on'); d.setAttribute('aria-hidden', 'true');
  try {
    const ar = W.arcade; const dlg = document.getElementById('arcadePause');
    if (ar && ar.paused && !(dlg && dlg.open) && !(ar.sv && ar.sv.paused) && !(ar.m3 && ar.m3.busy && !ar.m3.over)) ar.paused = false;
  } catch (e) {}
  V59.acc = 1;
};

V59.openMenu = function(){
  const play = $('#arcadePlay'); const ar = W.arcade; const id = ar && ar.active;
  if (!id || !play || !play.classList.contains('show') || ar.lastResult || ($('#arcadeResult') && $('#arcadeResult').classList.contains('show'))) return;
  const dlg = document.getElementById('arcadePause'); if (!dlg) return;
  if (dlg.open) return;
  if (V59.info && V59.info.classList.contains('on')) V59.closeInfo();
  if (id === 'survival' && ar.sv && ar.sv.paused) return;          /* 레벨업 · 상자 · 이어가기 중에는 열지 않음 */
  if (id === 'aqua' && $('#aquaRoomModal') && $('#aquaRoomModal').classList.contains('open')) return; /* v103: 자동 공용 방(.on)은 상세·일시정지를 막지 않는다 */
  if (id === 'match3' && ar.m3 && ar.m3.busy && !ar.m3.over) return;
  V59.prepareMenu(dlg);
  ar.paused = true;
  const def = D.ARCADE_GAMES[id] || { ko: '' };
  const sm = dlg.querySelector('small'); if (sm) sm.textContent = def.ko;
  const pt = dlg.querySelector('p'); if (pt) pt.textContent = V59_TIPS[id] || '';
  const lv = dlg.querySelector('.leave'); if (lv) { lv.textContent = id === 'aqua' ? '정산하고 나가기' : '나가기 · 오락실'; lv.setAttribute('data-aqua', id === 'aqua' ? '1' : '0'); lv.setAttribute('aria-label', id === 'aqua' ? '정산하고 나가기 — 지금까지의 기록을 정산하고 결과를 보여줍니다' : lv.textContent); }
  V59.fillMenu();
  try { Sfx().open && Sfx().open(); } catch (e) {}
  try { dlg.showModal(); } catch (e) { try { dlg.setAttribute('open', ''); } catch (er) {} }
};

V59.toggleMute = function(){
  try {
    const s = D.game.settings; s.muted = !s.muted; D.save(); applyAudio();
    const S = Sfx(); if (!s.muted && S.click) S.click();
  } catch (e) {}
  V59.fillMenu();
  try { V59.fillInfo(); } catch (e) {}
};
V59.buyStat = function(k){
  try {
    const slim = D.V106 && D.V106.aquaSlim;
    if (slim && slim.buyStat) { const r = slim.buyStat(k); if (r) { try { Sfx().coin && Sfx().coin(); } catch (e) {} } }
  } catch (e) {}
  V59.fillMenu();
  try { V59.fillInfo(); } catch (e) {}
};
V59.retry = function(){
  const ar = W.arcade; const id = ar && ar.active; if (!id) return;
  let stage = 1; try { stage = (W.arcadeState().stage) || ar.stage || 1; } catch (e) { stage = ar.stage || 1; }
  const opts = {};
  if (id === 'survival') { opts.mode = (ar.sv && ar.sv.mode) || 'quick'; opts.cls = ar.sv && ar.sv.cls; }
  if (ar.hotMode) opts.hot = true;
  try { if (AUI.resumeArcade) AUI.resumeArcade(); } catch (e) {}
  if (V59.info) { V59.info.classList.remove('on'); V59.info.setAttribute('aria-hidden', 'true'); }
  ar.paused = false;
  try { AUI.exitGameToField(); } catch (e) {}
  setTimeout(() => { try { if (D.app && D.app.enterArcade) D.app.enterArcade(id, stage, opts); else W.arcadeStart(id, stage, opts); } catch (e) {} }, 90);
};

/* 기존 훅에 연결 */
const _v59ShowGameUI = AUI.showGameUI;
AUI.showGameUI = function(gameId){ const r = _v59ShowGameUI.apply(this, arguments); try { V59.show(gameId); } catch (e) {} return r; };
const _v59UpdateArcadeUI = AUI.updateArcadeUI;
AUI.updateArcadeUI = function(dt){ _v59UpdateArcadeUI.apply(this, arguments); try { V59.tick(dt); } catch (e) {} };
const _v59ExitField = AUI.exitGameToField;
AUI.exitGameToField = function(){ try { V59.hide(); } catch (e) {} return _v59ExitField.apply(this, arguments); };
const _v59ExitHub = AUI.exitGameToHub;
AUI.exitGameToHub = function(){ try { V59.hide(); } catch (e) {} return _v59ExitHub.apply(this, arguments); };
AUI.v59 = V59;
/* v170(#44563): D.V59 가 slim 플래그만 담은 별도 객체라 V59.openInfo/openMenu 가 없어 칩(상점·퀘스트)이 무반응 + 토스트만 뛰었던 것 — 같은 API 객체를 공유 */
D.V59 = V59; D.V59.slim = true; AUI.v59 = V59;

function applyAudio(){ try { const s = D.game.settings; Sfx().setVolumes && Sfx().setVolumes({ bgm: s.bgm, sfx: s.sfx, voice: s.voice }); Sfx().setMuted && Sfx().setMuted(!!s.muted); } catch (e) {} }

/* v103(#56209): 게임 로드 직후 버튼 없이 백그라운드 자동 공용 방 접속 */
(function(){ const kick = () => { try { if (W.multiplayer && W.multiplayer.autoStart) W.multiplayer.autoStart(); } catch (e) {} };
  if (document.readyState === 'complete') setTimeout(kick, 1400); else window.addEventListener('load', () => setTimeout(kick, 1400)); })();

})(window.CPL);
