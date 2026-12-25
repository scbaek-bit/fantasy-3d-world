/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.1 — 오락실 UI · 하루정산 · 채팅 · 월드맵 · 모험가 · 멀티플레이 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const AUI = UI.arcade = {};
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const Sfx = () => window.GameAudio || {};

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
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9.5a13 13 0 0 1 18 0M6.5 13a8 8 0 0 1 11 0M10 16.5a3.2 3.2 0 0 1 4 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none"/></svg>'
});
UI.icon = function(name, cls){ const s = IC[name] || ''; return '<span class="ico ' + (cls || '') + '" aria-hidden="true">' + s + '</span>'; };

/* ================================================================ 오락실 HUB */
AUI.hubMode = { hotMode: false };
AUI.openHub = function(){
  AUI.renderHub();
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
      '<div class="arc-master">' + UI.icon('trophy') + '<div><b>오락실 마스터 Lv.' + m.lv + '</b><span>모든 미니게임 코인 +' + Math.round((D.arcadeMasterBonus() - 1) * 100) + '% · 총 ★ ' + totalStars + '/270</span><div class="arc-xp"><i id="arcMasterFill" style="width:' + Math.min(100, Math.round(m.xp / D.arcadeMasterNeed(m.lv) * 100)) + '%"></i></div></div></div>' +
      '<div id="arcHotChip" class="arc-hot ' + (hotOn ? 'on' : '') + '">' + (hotOn ? UI.icon('flame') + '<b>핫타임 ×2 진행 중!</b><span>' + fmtTime(h.endsIn) + ' 남음</span>' : UI.icon('moon') + '<b>상시 모드</b><span>다음 핫타임 ' + fmtTime(h.nextIn) + '</span>') + '</div>' +
    '</div>' +
    '<div class="arc-mode-row"><span>플레이 모드</span><button type="button" class="arc-mode ' + (!AUI.hubMode.hotMode ? 'on' : '') + '" data-arc-mode="normal">' + UI.icon('gamepad') + '상시 플레이</button><button type="button" class="arc-mode ' + (AUI.hubMode.hotMode ? 'on' : '') + '" data-arc-mode="hot">' + UI.icon('flame') + '핫타임 ×2' + (hotOn ? ' <em>ON</em>' : ' <em>꺼짐</em>') + '</button></div>' +
    D.ARCADE_GAME_ORDER.map(gid => {
      const def = D.ARCADE_GAMES[gid]; const ag = a.games[gid];
      const stars = Object.values(ag.stars || {}).reduce((x, y) => x + y, 0); const cleared = Object.keys(ag.stars || {}).length;
      const best = ag.best || 0; const unlockedMax = Math.min(30, 1 + Object.keys(ag.stars || {}).filter(k => (ag.stars[k] || 0) > 0).reduce((mx, k) => Math.max(mx, +k), 0));
      const stagesHtml = Array.from({ length: 30 }, (_, i) => { const n = i + 1; const st = ag.stars[n] || 0; const unlocked = n <= unlockedMax; return '<button type="button" class="arc-stage ' + (st ? 'done' : '') + '" data-arc-start="' + gid + '" data-stage="' + n + '"' + (unlocked ? '' : ' disabled') + '><b>' + n + '</b>' + (unlocked ? starStr(st) : '<i class="st-lock">' + IC.lock + '</i>') + '</button>'; }).join('');
      const modeBtns = gid === 'survival' ? '<div class="arc-sv-modes"><span>모드</span><button type="button" data-sv-mode="quick" class="on">3분 빠른 판</button><button type="button" data-sv-mode="regular">15분 정규 끝판</button><button type="button" data-sv-mode="infinite">무한 모드</button></div>' + svUpgradeBlock() : '';
      return '<section class="arc-card arc-' + gid + '" data-game="' + gid + '">' +
        '<div class="ac-head"><div class="ac-ico">' + UI.icon(gid === 'rush' ? 'bolt' : gid === 'petdoku' ? 'choco' : 'flame') + '</div><div class="ac-title"><b>' + def.ko + '</b><span>' + def.en + ' · ' + def.desc + '</span></div><div class="ac-stars"><b>★ ' + stars + '</b><span>' + cleared + '/30 스테이지</span></div></div>' +
        '<div class="ac-meta"><span class="ac-chip">' + UI.icon('trophy') + '최고 스테이지 ' + best + '</span><span class="ac-chip">' + UI.icon('coin') + def.counterKo + ' ' + D.arcadeCounter(gid) + '</span>' + (gid === 'petdoku' ? '<span class="ac-chip">' + UI.icon('ticket') + '뽑기권 ' + a.tickets + '</span>' : '') + (gid === 'rush' ? '<span class="ac-chip">' + UI.icon('wave') + '버프 티켓 ' + a.buffTickets + '</span>' : '') + (gid === 'survival' ? '<span class="ac-chip">' + UI.icon('aura') + '오라 조각 ' + a.shards + '</span>' : '') + '</div>' +
        pityBlock(gid) + modeBtns +
        '<div class="ac-play"><button type="button" class="arc-play-btn" data-arc-start="' + gid + '" data-stage="' + Math.max(1, Math.min(30, best || 1)) + '">' + UI.icon('gamepad') + '스테이지 ' + Math.max(1, Math.min(30, best || 1)) + ' 도전!</button><button type="button" class="arc-toggle-stages">' + UI.icon('next') + '스테이지 선택</button></div>' +
        '<div class="arc-stages">' + stagesHtml + '</div>' +
      '</section>';
    }).join('');
};
function evoStrip(){
  const list = W.SV_EVO_LIST || []; if (!list.length) return '';
  const wIc = { aura: 'aura', spin: 'spin', bolt: 'bolt', flame: 'flame', boom: 'boom', whip: 'whip' };
  const pIc = { cooldown: 'spin', damage: 'bolt', speed: 'dash', magnet: 'target', armor: 'passive', growth: 'star' };
  return '<div class="evo-strip"><b>' + UI.icon('spark') + '진화 레시피</b>' + list.map(e => '<span class="evo-step">' + UI.icon(wIc[e.ic] || 'spark') + ' + ' + UI.icon(pIc[e.pid] || 'passive') + ' = <em>' + esc(e.name) + '</em></span>').join('') + '</div>';
}
function svUpgradeBlock(){
  const a = D.game.arcade; const up = a.svUpgrades || {}; const list = W.SV_UPGRADES || [];
  const sg = a.survivalGold || 0;
  return '<div class="sv-up-shop"><div class="sus-head">' + UI.icon('spark') + '<b>영구 강화 상점</b><span class="sus-gold">' + UI.icon('coin') + '생존 골드 <b>' + sg + '</b></span></div>' +
    '<div class="sus-grid">' + list.map(u => { const lv = up[u.id] || 0; const max = lv >= u.max; const cost = max ? 0 : u.cost(lv); const can = !max && sg >= cost; return '<button type="button" class="sus-item ' + (max ? 'max' : can ? 'can' : '') + '" data-sv-up="' + u.id + '"' + (max || !can ? ' disabled' : '') + '>' + UI.icon(u.ic === 'heart' ? 'heal' : u.ic) + '<span class="sus-name">' + u.ko + ' <em>Lv.' + lv + '/' + u.max + '</em></span><small>' + u.desc + '</small><i class="sus-cost">' + (max ? 'MAX' : UI.icon('coin') + ' ' + cost) + '</i></button>'; }).join('') + '</div>' + evoStrip() + '</div>';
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
  const p = $('#arcadePlay'); if (p) { p.classList.add('show'); p.setAttribute('data-game', gameId); p.setAttribute('aria-hidden', 'false'); }
  ['rushHud', 'petdokuHud', 'survivalHud'].forEach(id => { const el = $('#' + id); if (el) el.classList.toggle('on', id === gameId + 'Hud'); });
  if (gameId === 'petdoku') AUI.renderPetdoku();
  if (gameId === 'survival') { AUI.svChestShown = null; AUI.svDraftKey = null; AUI.svOfferShown = false; }
  if (gameId === 'rush') AUI.rushInit();
  AUI._lastHudT = 0;
};
AUI.exitGameToField = function(){
  // v9.2: 미니게임 나가기 → 이전 화면(오락실 허브)으로 복귀
  const p = $('#arcadePlay'); if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
  if (D.app && D.app.exitArcade) D.app.exitArcade(true); else { W.arcadeQuit(); }
  AUI.currentGame = null;
};
AUI.exitGameToHub = function(){
  const p = $('#arcadePlay'); if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
  if (D.app && D.app.exitArcade) D.app.exitArcade(true); else { W.arcadeQuit(); }
  AUI.currentGame = null;
  AUI.openHub();
};
/* --- 러시 HUD --- */
AUI.rushInit = function(){ AUI._rushStage = 0; };
AUI.renderRushHud = function(hud){
  const r = hud.rush; if (!r) return;
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
  set('#rushStage', 'STAGE ' + r.stage); set('#rushSquad', '×' + r.squad); set('#rushKills', r.kills + '킬');
  const pf = $('#rushProgressFill'); if (pf) pf.style.width = Math.round(r.progress * 100) + '%';
  const boss = $('#rushBoss'); if (boss) { boss.classList.toggle('on', !!r.boss); if (r.boss) { const bf = $('#rushBossFill'); if (bf) bf.style.width = Math.max(0, Math.round(r.boss.hp / r.boss.maxHp * 100)) + '%'; set('#rushBossTxt', r.boss.hp + ' / ' + r.boss.maxHp); } }
};
/* --- 펫도쿠 DOM 보드 --- */
const PD_COLORS = ['#ff8a7a', '#63c7f5', '#8ce690', '#ffd45e', '#b08cff', '#ff8ad0', '#5fd6c8', '#ffa25c'];
AUI.renderPetdoku = function(){
  const p = W.arcade.pd; const board = $('#pdBoard'); if (!p || !board) return;
  const n = p.n; board.style.setProperty('--n', n);
  board.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const idx = r * n + c; const reg = p.regions[idx]; const v = p.grid[idx];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pd-cell' + (v === 1 ? ' x' : '') + (v === 2 ? ' pet' : '');
    b.style.background = PD_COLORS[reg % PD_COLORS.length] + '33'; b.style.boxShadow = 'inset 0 0 0 2px ' + PD_COLORS[reg % PD_COLORS.length];
    b.setAttribute('data-r', r); b.setAttribute('data-c', c); b.setAttribute('aria-label', r + 1 + '행 ' + (c + 1) + '열');
    b.innerHTML = v === 2 ? '<img src="' + W.portrait((D.leader() || { key: 'dog' }).key) + '" alt="큐브 펫">' : v === 1 ? '<i class="pd-x">×</i>' : '<span class="pd-dot"></span>';
    if (p.cell && p.cell.r === r && p.cell.c === c && p.lastReason === 'conflict' && p.shakes) b.classList.add('shake');
    frag.appendChild(b);
  }
  board.appendChild(frag);
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#pdStage', 'STAGE ' + p.stage + ' · ' + n + '×' + n); set('#pdMistakes', '실수 ' + p.mistakes + ' / 6'); set('#pdHints', '힌트 ' + p.hints); set('#pdTime', fmtTime(p.time));
  const rule = $('#pdRule'); if (rule) rule.innerHTML = UI.icon('target') + '행·열·색 영역마다 1마리 · 대각선 인접 금지! <span>탭 = ×표시 · 두 번 탭 = 펫 배치</span>';
};
UI.pdTapCell = function(r, c){
  const p = W.arcade.pd; if (!p || p.done) return null;
  const now = performance.now(); const last = AUI._pdLastTap;
  let res;
  if (last && last.r === r && last.c === c && now - last.t < 380) { AUI._pdLastTap = null; res = W.arcadePetdokuTap(r, c, 'place'); }
  else { AUI._pdLastTap = { r, c, t: now }; res = W.arcadePetdokuTap(r, c, 'x'); }
  if (res && res.shake) { AUI.renderPetdoku(); p.lastReason = 'conflict'; }
  else { if (p.lastReason === 'conflict') p.lastReason = null; AUI.renderPetdoku(); }
  if (res && res.won) AUI.pdConfetti();
  return res;
};
AUI.pdConfetti = function(){
  const layer = $('#pdConfetti'); if (!layer || AUI._pdConfettiT) return;
  layer.innerHTML = '';
  for (let i = 0; i < 44; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = PD_COLORS[i % PD_COLORS.length]; s.style.animationDelay = (Math.random() * 0.5) + 's'; s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); layer.appendChild(s); }
  layer.classList.add('on');
  AUI._pdConfettiT = setTimeout(() => { layer.classList.remove('on'); layer.innerHTML = ''; AUI._pdConfettiT = null; }, 3200);
};
/* --- 서바이벌 HUD --- */
const SV_ICONS = { aura: 'aura', spin: 'spin', bolt: 'bolt', flame: 'flame', boom: 'boom', whip: 'whip' };
const SV_PICONS = { cooldown: 'spin', damage: 'bolt', speed: 'dash', magnet: 'target', armor: 'passive', growth: 'star' };
AUI.renderSurvivalHud = function(sv){
  if (!sv) return;
  const set = (id, v, prop) => { const e = $(id); if (!e) return; if (prop) { if (e.style[prop] !== v) e.style[prop] = v; } else if (e.textContent !== String(v)) e.textContent = v; };
  set('#svTimer', fmtTime(sv.t) + ' / ' + (sv.mode === 'infinite' ? '∞' : fmtTime(sv.limit)));
  const tf = $('#svTimerFill'); if (tf) tf.style.width = (sv.mode === 'infinite' ? 100 : Math.min(100, sv.t / sv.limit * 100)) + '%';
  set('#svHp', Math.max(0, sv.hp) + '/' + sv.maxHp); const hf = $('#svHpFill'); if (hf) hf.style.width = Math.max(0, Math.min(100, sv.hp / sv.maxHp * 100)) + '%';
  set('#svLv', 'Lv.' + sv.lvl); const xf = $('#svXpFill'); if (xf) xf.style.width = Math.min(100, Math.round(sv.xp / sv.xpNeed * 100)) + '%';
  set('#svKills', sv.kills + ' 처치'); set('#svGems', sv.gems + ' 젬'); const sgEl = $('#svGold'); if (sgEl) { const gtxt = '생존 골드 ' + (sv.gold || 0); if (sgEl.textContent !== gtxt) sgEl.textContent = gtxt; }
  const wh = $('#svWeapons'); if (wh) { const html = sv.weapons.map(w => '<span class="sv-slot' + (w.evolved ? ' evo' : '') + '">' + UI.icon(SV_ICONS[w.id] || 'spark') + '<b>' + esc(w.ko) + '</b><i>Lv.' + w.lvl + '</i></span>').join('') + Object.keys(sv.passives).map(id => '<span class="sv-slot passive">' + UI.icon(SV_PICONS[id] || 'passive') + '<b>' + esc((W.SV_PASSIVES[id] || {}).ko || id) + '</b><i>Lv.' + sv.passives[id] + '</i></span>').join(''); if (wh.innerHTML !== html) wh.innerHTML = html; }
  const boss = $('#svBoss'); if (boss) { boss.classList.toggle('on', !!sv.boss); if (sv.boss) { const bf = $('#svBossFill'); if (bf) bf.style.width = Math.max(0, Math.round(sv.boss.hp / sv.boss.maxHp * 100)) + '%'; set('#svBossTxt', sv.boss.hp + ' / ' + sv.boss.maxHp); } }
  const df = $('#svDamageFlash'); if (df) df.style.opacity = Math.min(0.5, sv.damageFlash || 0);
  // 레벨업 3장 카드
  const draft = $('#svDraft');
  if (sv.paused === 'draft' && sv.draft) {
    const key = sv.levelups + ':' + sv.draft.map(c => c.kind + (c.wid || c.pid || '')).join(',');
    if (AUI.svDraftKey !== key) {
      AUI.svDraftKey = key; draft.classList.add('on');
      const de = $('#svDraftEvo'); if (de) de.innerHTML = evoStrip();
      $('#svDraftCards').innerHTML = sv.draft.map((c, i) => '<button type="button" class="sv-card k-' + c.kind + '" data-sv-card="' + i + '"><span class="svc-ico">' + UI.icon(c.icon === 'star' ? 'spark' : (SV_ICONS[c.icon] || SV_PICONS[c.icon] || 'star')) + '</span><b>' + esc(c.title) + '</b><span>' + esc(c.desc) + '</span><em>' + (c.kind === 'evo' ? '진화!' : c.kind === 'pup' ? '패시브' : '무기') + '</em></button>').join('');
      try { Sfx().cardShow && Sfx().cardShow(); } catch (e) {}
    }
  } else if (draft) { draft.classList.remove('on'); AUI.svDraftKey = null; }
  // 보물 상자 룰렛
  const chest = $('#svChest');
  if (sv.paused === 'chest' && sv.chest) {
    if (AUI.svChestKey !== sv.t) { AUI.svChestKey = sv.t; chest.classList.add('on'); AUI.svChestState = 'rolling'; AUI.svChestPick = null; chest.querySelector('#svChestResult').innerHTML = ''; chest.querySelector('#svChestSpin').textContent = '돌리기!'; chest.querySelector('#svChestReels').classList.add('rolling'); AUI._reelTimer && clearInterval(AUI._reelTimer); const labels = ['코인', '체력', '공격 +25%', '젬 흡입', '무기 강화', '잭팟!', '진화 사탕']; let k = 0; AUI._reelTimer = setInterval(() => { k++; const reels = chest.querySelectorAll('.reel'); reels.forEach((r2, i) => { r2.textContent = labels[(k + i * 2) % labels.length]; }); }, 70); }
  } else if (chest) { chest.classList.remove('on'); AUI.svChestKey = null; AUI._reelTimer && clearInterval(AUI._reelTimer); AUI._reelTimer = null; }
  // 3분 클리어 이어가기 제안
  const offer = $('#svOffer');
  if (sv.paused === 'offer' && sv.offer) { offer.classList.add('on'); } else offer.classList.remove('on');
};
AUI.svChestSpin = function(){
  const res = W.arcadeChestSpin(); const chest = $('#svChest'); if (!res || !chest) return;
  AUI._reelTimer && clearInterval(AUI._reelTimer); AUI._reelTimer = null;
  const reels = chest.querySelectorAll('.reel'); reels.forEach((r2, i) => { const rw = res.rewards[i % res.rewards.length]; r2.textContent = rw ? rw.label : '★'; r2.classList.add('won'); });
  chest.querySelector('#svChestReels').classList.remove('rolling');
  chest.querySelector('#svChestResult').innerHTML = '<span class="sv-jackpot ' + (res.jackpot ? 'hot' : '') + '">' + (res.jackpot ? 'JACKPOT! ×' + res.spins + ' 연속 보상!' : '보상 획득!') + '</span>' + res.rewards.map(rw => '<span class="sv-rw">' + UI.icon(rw.kind === 'coins' ? 'coin' : rw.kind === 'heal' ? 'heal' : rw.kind === 'buff' ? 'bolt' : rw.kind === 'magnet' ? 'target' : 'star') + esc(rw.label) + '</span>').join('');
  chest.querySelector('#svChestSpin').textContent = '닫기';
  AUI.svChestState = 'done';
};
AUI.svChestClose = function(){
  const S = W.arcade.sv; if (S && S.paused === 'chest') S.paused = null; const chest = $('#svChest'); if (chest) chest.classList.remove('on');
};

/* ---------------- 결과 카드 (아이콘 퍼스트) ---------------- */
AUI.showResult = function(res, gameId){
  const el = $('#arcadeResult'); if (!el || !res) return;
  const gid = res.gameId || gameId; const def = D.ARCADE_GAMES[gid] || { ko: '오락실' };
  const win = !!res.win; const stars = res.stars || 0;
  const petKey = res.pet || null;
  const grantChips = (res.grants || []).map(gr => '<span class="grant-chip">' + UI.icon((def.pityRewards.find(r => r.id === gr.id) || {}).icon || 'crown') + esc(gr.label) + '</span>').join('');
  const pity = res.pity || null;
  const pityHtml = pity ? '<div class="pity-gauge small"><div class="pg-top"><span>누적 천장 <b>' + pity.value + '</b>' + (pity.next ? ' / 다음 ' + pity.next + def.counterKo : ' · 완료!') + '</span><span>' + (pity.next ? esc(pity.rewards[pity.rewards.findIndex((_, i) => def.pityRewards[i] && !pity.claimed[def.pityRewards[i].id])] || '') : '모든 보상 획득') + '</span></div><div class="pg-bar"><i style="width:' + (pity.next ? Math.min(100, Math.round(pity.value / pity.next * 100)) : 100) + '%"></i></div><div class="pity-steps">' + def.pity.map((th, i) => { const rw = def.pityRewards[i]; const done = !!pity.claimed[rw.id]; return '<div class="pity-step ' + (done ? 'done' : '') + '"><span class="ps-th">' + th + def.counterKo + '</span>' + UI.icon(rw.icon) + '<span class="ps-label">' + esc(rw.label) + '</span>' + (done ? '<i class="ps-ok">' + IC.check + '</i>' : '') + '</div>'; }).join('') + '</div></div>' : '';
  el.innerHTML = '<div class="res-card ' + (win ? 'win' : 'lose') + '">' +
    '<div class="res-emblem"><i class="res-halo"></i>' + UI.icon(win ? 'trophy' : 'spark') + '</div>' +
    '<span class="res-kicker">' + def.ko + ' · STAGE ' + res.stage + (res.hotMult > 1 ? ' · <em>핫타임 ×2</em>' : '') + '</span>' +
    '<h3 class="res-title">' + (win ? (stars >= 3 ? '완벽 클리어!' : '클리어!') : '아쉬워요!') + '</h3>' +
    '<div class="res-stars">' + starStr(stars, 3) + '</div>' +
    '<div class="res-chips">' +
      '<span class="chip coin">' + UI.icon('coin') + '+' + res.coins + '</span>' +
      (res.treats ? '<span class="chip candy">' + UI.icon('candy') + '진화 사탕 +' + res.treats + '</span>' : '') +
      (res.bonus ? '<span class="chip">' + UI.icon('spark') + esc(res.bonus) + '</span>' : '') +
      (res.buffTickets ? '<span class="chip">' + UI.icon('wave') + '버프 티켓 ' + res.buffTickets + '</span>' : '') +
      '<span class="chip xp">' + UI.icon('star') + '마스터 +' + res.xp + ' XP</span>' +
    '</div>' +
    (petKey ? '<div class="res-pet"><img src="' + W.portrait(petKey) + '" alt=""><b>' + esc(D.PETS[petKey] ? D.PETS[petKey].ko : petKey) + '</b><small>새 친구 합류!</small></div>' : '') +
    (grantChips ? '<div class="res-grants">' + grantChips + '</div>' : '') +
    (res.master && res.master.ups ? '<div class="res-master-up">' + UI.icon('trophy') + '오락실 마스터 Lv.' + res.master.lv + ' 달성! (코인 +' + Math.round((D.arcadeMasterBonus() - 1) * 100) + '%)</div>' : '') +
    pityHtml +
    '<div class="res-btns">' +
      '<button type="button" class="v9-btn solid" data-res-again="1">' + UI.icon('replay') + '한 번 더</button>' +
      (win && res.stage < 30 ? '<button type="button" class="v9-btn solid alt" data-res-next="1">' + UI.icon('next') + '다음 스테이지</button>' : '') +
      '<button type="button" class="v9-btn" data-res-hub="1">' + UI.icon('gamepad') + '오락실로</button>' +
      '<button type="button" class="v9-btn" data-res-home="1">' + UI.icon('home') + '광장으로</button>' +
    '</div></div>';
  el.classList.add('show'); el.setAttribute('aria-hidden', 'false');
  AUI._lastResult = { res, gid };
  try { if (win) Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
};
AUI.hideResult = function(){ const el = $('#arcadeResult'); if (el) { el.classList.remove('show'); el.setAttribute('aria-hidden', 'true'); } };
AUI.bindResult = function(){
  const el = $('#arcadeResult'); if (!el) return;
  el.addEventListener('click', (e) => {
    const lr = AUI._lastResult; if (!lr) return; const { res, gid } = lr;
    if (e.target.closest('[data-res-again]')) { AUI.hideResult(); if (D.app && D.app.enterArcade) D.app.enterArcade(gid, res.stage, { mode: W.arcade.mode, hot: AUI.hubMode.hotMode }); }
    else if (e.target.closest('[data-res-next]')) { AUI.hideResult(); if (D.app && D.app.enterArcade) D.app.enterArcade(gid, Math.min(30, res.stage + 1), { mode: W.arcade.mode, hot: AUI.hubMode.hotMode }); }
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
  UI.toast('깜짝 VIP 손님! ' + v.name + ' — ' + D.DISHES[v.dish].ko + ' ' + v.need + '접시를 ' + v.time + '초 안에 대접하세요!', 'good');
  return v;
};

/* ---------------- 월드맵 ---------------- */
const MAP_POIS = [
  { id: 'plaza', ko: '광장', x: 0, z: 6, icon: 'home' }, { id: 'cafe', ko: '내 카페', x: -16, z: -6.5, icon: 'cup' }, { id: 'arena', ko: '결투장', x: 15.6, z: 5.0, icon: 'sword' },
  { id: 'arcade', ko: '오락실', x: 7.4, z: -5.8, icon: 'gamepad' }, { id: 'pond', ko: '달빛 연못', x: -30, z: 24, icon: 'moon' }, { id: 'forest', ko: '속삭임 숲', x: -36, z: -34, icon: 'leaf' },
  { id: 'meadow', ko: '햇살 들판', x: 30, z: -26, icon: 'flame' }, { id: 'ruins', ko: '고대 유적', x: 34, z: 32, icon: 'target' }, { id: 'dungeon', ko: '고대 던전', x: 44, z: -22, icon: 'bolt' }
];
UI.MAP_POIS = MAP_POIS;
AUI.openWorldMap = function(){
  const m = $('#worldMapModal'); if (!m) return;
  const c = $('#worldMapCanvas'); if (c) { const ctx = c.getContext('2d'); W.drawMinimap(ctx, c.width); }
  const pins = $('#worldMapPins'); if (pins) pins.innerHTML = MAP_POIS.map(p => { const left = 50 + p.x / 126 * 100, top = 50 + p.z / 126 * 100; return '<button type="button" class="wm-pin wm-' + p.id + '" data-wm-go="' + p.id + '" style="left:' + left.toFixed(1) + '%;top:' + top.toFixed(1) + '%">' + UI.icon(p.icon) + '<span>' + p.ko + '</span></button>'; }).join('');
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
AUI.closeWorldMap = function(){ const m = $('#worldMapModal'); if (m) m.classList.remove('open'); if (m) m.setAttribute('aria-hidden', 'true'); };
W.fastTravel = function(id){
  const p = MAP_POIS.find(q => q.id === id); if (!p) return false;
  const pts = { plaza: [0, 6.5], cafe: [-13.1, -5.3], arena: [14.2, 4.6], arcade: [6.4, -4.6], pond: [-22.6, 25.6], forest: [-25.5, -23.5], meadow: [24, -20.5], ruins: [30.2, 30.2], dungeon: [42.4, -20.2] };
  const pt = pts[id] || [p.x, p.z]; const Fd = W.field;
  Fd.player.x = pt[0]; Fd.player.z = pt[1]; Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.y = 0;
  Fd.cam.position.set(pt[0], Fd.cam.position.y, pt[1] + 10);
  if (W.setCam) W.setCam({ yaw: 0, pitch: 0.56 });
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
UI._chat = [{ who: '큐비', text: '안녕! 광장에서 만나서 반가워. 오늘도 즐겁게 모험하자!', sys: false }];
const AMBIENT = ['야생 강아지가 꼬리를 흔들며 뛰어왔어요.', '멀리서 풍차가 삐걱삐걱 돌아가요.', '달빛 연못 물가에 반짝이는 게 보여요.', '오락실에서 신나는 음악이 들려요!', '속삭임 숲에서 바람이 속삭여요…', '고대 던전 문 너머에서 수호자의 기운이 느껴져요.', '카페에서 갓 구운 버거 냄새가 솔솔~'];
function chatAdd(who, text, sys){
  UI._chat.push({ who, text, sys: !!sys }); if (UI._chat.length > 60) UI._chat.shift();
  const log = $('#chatLog'); if (!log) return;
  const el = document.createElement('div'); el.className = 'chat-msg' + (sys ? ' sys' : '') + (who === '나' ? ' me' : '');
  el.innerHTML = (sys ? '' : '<b>' + esc(who) + '</b>') + '<span>' + esc(text) + '</span>';
  log.appendChild(el); log.scrollTop = log.scrollHeight;
}
function chatRender(){
  const log = $('#chatLog'); if (!log) return; log.innerHTML = '';
  UI._chat.forEach(m => { const el = document.createElement('div'); el.className = 'chat-msg' + (m.sys ? ' sys' : '') + (m.who === '나' ? ' me' : ''); el.innerHTML = (m.sys ? '' : '<b>' + esc(m.who) + '</b>') + '<span>' + esc(m.text) + '</span>'; log.appendChild(el); });
  log.scrollTop = log.scrollHeight;
}
AUI.openChat = function(){ const d = $('#chatDrawer'); if (!d) return; d.classList.add('open'); chatRender(); if (navigator.vibrate && false) {} };
AUI.closeChat = function(){ const d = $('#chatDrawer'); if (d) d.classList.remove('open'); };
AUI.sendChat = function(text){
  text = String(text || '').trim(); if (!text) return false;
  chatAdd('나', text); if (W.multiplayer) W.multiplayer.send(text);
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
    conn.on('close', () => { MP.conns = MP.conns.filter(c => c !== conn); delete MP.peers[conn.peer]; MP.refreshUI(); });
    conn.on('error', (e) => { MP.err = String(e); MP.refreshUI(); });
  },
  _onData(id, d){
    if (!d || typeof d !== 'object') return;
    if (d.t === 's') { const p = MP.peers[id] || (MP.peers[id] = { name: d.name || '친구', cls: d.cls || 'knight', lead: d.lead || 'dog' }); p.x = d.x; p.z = d.z; p.f = d.f; p.name = d.name || p.name; p.cls = d.cls || p.cls; p.lead = d.lead || p.lead; p.last = performance.now(); }
    else if (d.t === 'c') { chatAdd((MP.peers[id] && MP.peers[id].name) || '친구', String(d.text || '').slice(0, 120)); UI.toast((MP.peers[id] && MP.peers[id].name) || '친구' + ': ' + String(d.text || '').slice(0, 40), 'good'); }
    else if (d.t === 'e') { MP.remoteEmote(id, d.kind); }
    else if (d.t === 'hi') { if (MP.hosting && MP.peer) MP.conns.forEach(c => { if (c.peer === id && c.open) MP._sendTo(c, { t: 's', x: W.field.player.x, z: W.field.player.z, f: W.field.player.facing, lead: (D.leader() || {}).key || 'dog', cls: (D.game.hero || {}).cls || 'knight', name: '방장' }); }); chatAdd('알림', '새 친구가 방에 들어왔어요!', true); }
  },
  _sendTo(conn, data){ try { if (conn && conn.open) conn.send(data); } catch (e) {} },
  host(){
    MP.init(); if (!MP.available) { MP.status = 'unavailable'; MP.err = 'PeerJS를 불러오지 못했어요'; MP.refreshUI(); return { ok: false, reason: 'unavailable' }; }
    MP.reset(); MP.code = MP._mkCode(); MP.hosting = true; MP.status = 'hosting';
    try {
      MP.peer = new window.Peer('cpl91-' + MP.code, { debug: 0 });
      MP.peer.on('open', () => { MP.status = 'hosting'; MP.refreshUI(); });
      MP.peer.on('connection', (conn) => { MP._attach(conn, true); conn.on('open', () => { MP.refreshUI(); chatAdd('알림', '친구가 연결됐어요!', true); }); });
      MP.peer.on('error', (e) => { MP.err = (e && e.type) || 'error'; if (String(e && e.type).indexOf('unavailable') >= 0 || String(e && e.type) === 'network') { MP.status = 'offline'; MP.err = '서버 연결 불가 · 혼자 플레이 가능'; } MP.refreshUI(); });
    } catch (e) { MP.status = 'offline'; MP.err = String(e).slice(0, 40); }
    MP.refreshUI(); return { ok: true, code: MP.code };
  },
  join(code){
    MP.init(); if (!MP.available) { MP.status = 'unavailable'; return { ok: false, reason: 'unavailable' }; }
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{4,6}$/.test(code)) return { ok: false, reason: 'code' };
    MP.reset(); MP.code = code; MP.hosting = false; MP.status = 'joining';
    try {
      MP.peer = new window.Peer(undefined, { debug: 0 });
      MP.peer.on('open', () => { const conn = MP.peer.connect('cpl91-' + code, { reliable: true }); MP._attach(conn, false); conn.on('open', () => { MP.status = 'joined'; MP._sendTo(conn, { t: 'hi', name: '친구' }); chatAdd('알림', code + ' 방에 입장했어요!', true); MP.refreshUI(); }); });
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
    if (MP._stT > 0.1 && D.app.mode === 'field') { MP._stT = 0; const pl = W.field.player; const msg = { t: 's', x: +pl.x.toFixed(2), z: +pl.z.toFixed(2), f: +pl.facing.toFixed(2), lead: (D.leader() || {}).key || 'dog', cls: (D.game.hero || {}).cls || 'knight', name: '친구' }; MP.conns.forEach(c => MP._sendTo(c, msg)); }
  },
  refreshUI(){
    const st = $('#mpStatus'); if (st) { const n = Object.keys(MP.peers).length; st.textContent = MP.status === 'hosting' ? '방 코드 ' + MP.code + ' · 연결된 친구 ' + MP.conns.length + '명 (최대 6명)' : MP.status === 'joined' ? '방 ' + MP.code + ' 참가 중 · 친구 ' + MP.conns.length + '명' : MP.status === 'joining' ? '방 찾는 중…' : MP.status === 'offline' || MP.status === 'unavailable' ? '오프라인 모드 — 혼자 플레이해요' : '혼자 플레이 중'; }
    const rc = $('#mpRoomCode'); if (rc) rc.textContent = (MP.status === 'hosting' && MP.code) ? MP.code : '—';
    const cnt = $('#mpPeerCount'); if (cnt) cnt.textContent = MP.conns.length + ' / 6';
  }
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
    if (e.target.closest('#mpLeave')) { MP.reset(); MP.refreshUI(); UI.toast('멀티 방에서 나왔어요.', 'good'); return; }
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
UI.emoteAt = function(kind, x, y, z, cam, dur){
  const layer = $('#emoteLayer'); if (!layer || !cam) return;
  const file = D.EMOTES[kind] || kind || 'exclamation';
  const img = document.createElement('img'); img.className = 'pet-emote'; img.alt = ''; img.src = 'assets/kenney/emotes/' + file + '.png';
  layer.appendChild(img);
  UI._emotes.push({ img, x, y, z, cam, t: 0, dur: dur || 1.4 });
};
UI.updateEmotes = function(dt){
  const list = UI._emotes; if (!list || !list.length) return;
  const v = UI._v3 || (UI._v3 = new window.THREE.Vector3());
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i]; e.t += dt; if (e.t >= e.dur) { try { e.img.remove(); } catch (er) {} list.splice(i, 1); continue; }
    v.set(e.x, e.y, e.z).project(e.cam);
    const sx = (v.x * 0.5 + 0.5) * window.innerWidth, sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const pop = 1 + 0.25 * Math.sin(Math.min(1, e.t / 0.25) * Math.PI); const out = e.t > e.dur - 0.3 ? (e.dur - e.t) / 0.3 : 1;
    e.img.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + (sy - 8 - Math.min(8, e.t * 8)).toFixed(0) + 'px) scale(' + (pop * out).toFixed(2) + ')';
    e.img.style.opacity = (v.z < 1 && out > 0 ? Math.min(1, e.t / 0.12) * out : 0).toFixed(2);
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
    el.style.color = f.color; el.style.opacity = Math.max(0, 1 - u * u).toFixed(2); el.style.fontSize = (f.big ? 30 : 20) * (1 + 0.25 * Math.max(0, 1 - f.t * 8)) + 'px';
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
  const zones = [{ id: 'plaza', ko: '광장', x: 0, z: 0, r: 13.5 }, { id: 'cafe', ko: '내 카페', x: Fd.CAFE.x, z: Fd.CAFE.z, r: 8 }, { id: 'arena', ko: '결투장', x: 22.5, z: 7.8, r: 9.5 }, { id: 'arcade', ko: '오락실', x: Fd.ARCADE.x, z: Fd.ARCADE.z, r: 5 }, { id: 'pond', ko: '달빛 연못', x: Fd.POND.x, z: Fd.POND.z, r: 11 }, { id: 'forest', ko: '속삭임 숲', x: Fd.FOREST.x, z: Fd.FOREST.z, r: 20 }, { id: 'meadow', ko: '햇살 들판', x: Fd.MEADOW.x, z: Fd.MEADOW.z, r: 14 }, { id: 'ruins', ko: '고대 유적', x: Fd.RUINS.x, z: Fd.RUINS.z, r: 10 }, { id: 'dungeon', ko: '고대 던전', x: Fd.DUNGEON.x, z: Fd.DUNGEON.z, r: 8 }];
  let cur = null, bd = 1e9; zones.forEach(zz => { const d2 = Math.hypot(p.x - zz.x, p.z - zz.z) / zz.r; if (d2 < 1 && d2 < bd) { bd = d2; cur = zz; } });
  const t = g.time; const phase = (t >= 0.62 && t < 0.88) ? '저녁' : (t >= 0.88 || t < 0.08) ? '밤' : (t < 0.2) ? '새벽' : '낮';
  return { zone: cur ? cur.ko : '들판', id: cur ? cur.id : 'field', day: g.daily.day || 1, phase, text: (cur ? cur.ko : '들판') + ' · ' + (g.daily.day || 1) + '일차 · ' + phase };
};
AUI.updateZoneChip = function(){ const el = $('#zoneChip'); if (!el) return; const zi = AUI.zoneInfo(); if (el.textContent !== zi.text) el.textContent = zi.text; };

/* ---------------- 초기화 · 바인딩 ---------------- */
AUI.updateArcadeUI = function(dt){
  if (!W.arcade || !W.arcade.active) return;
  const hud = W.arcadeHud(); const gid = W.arcade.active;
  // 플로팅 텍스트 (매 프레임 가벼운 DOM)
  const fl = $('#arcadeFloatLayer');
  if (fl) { fl.innerHTML = hud.floats.map(f => '<span class="af-' + (f.big ? 'big' : 'sm') + '" style="color:' + f.color + ';opacity:' + Math.max(0, 1 - f.t / 1.8).toFixed(2) + ';transform:translateY(' + (-f.t * 26).toFixed(0) + 'px)">' + esc(f.text) + '</span>').join(''); }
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
    if (t.closest('.arc-toggle-stages')) { const card = t.closest('.arc-card'); if (card) card.classList.toggle('open'); return; }
    const st = t.closest('[data-arc-start]'); if (st) { const gid = st.getAttribute('data-arc-start'); const stage = +st.getAttribute('data-stage') || 1; const card = t.closest('.arc-card'); let mode = 'quick'; if (gid === 'survival' && card) { const mb = card.querySelector('[data-sv-mode].on'); mode = mb ? mb.getAttribute('data-sv-mode') : 'quick'; } AUI.startFromHub(gid, stage, { mode, hot: AUI.hubMode.hotMode }); return; }
    if (t.closest('[data-sv-mode]')) { const card = t.closest('.arc-card'); if (card) { card.querySelectorAll('[data-sv-mode]').forEach(b => b.classList.toggle('on', b === t.closest('[data-sv-mode]'))); } return; }
    const upb = t.closest('[data-sv-up]'); if (upb) { const r = W.arcadeBuyUpgrade && W.arcadeBuyUpgrade(upb.getAttribute('data-sv-up')); if (r && r.ok) { UI.toast('영구 강화 완료! Lv.' + r.lv + ' (생존 골드 -' + r.cost + ')', 'good'); AUI.renderHub(); UI.refreshHud(); } else if (r) { UI.toast(r.reason === 'coins' ? '코인이 부족해요!' : '이미 최대 레벨이에요!', 'warn'); } return; }
    // 인게임 컨트롤
    if (t.closest('#arcadeQuitBtn')) { AUI.exitGameToField(); return; }
    if (t.closest('#rushExit')) { AUI.exitGameToField(); return; }
    if (t.closest('#pdExit')) { AUI.exitGameToField(); return; }
    if (t.closest('#pdHintBtn')) { W.arcadePetdokuHint(); AUI.renderPetdoku(); return; }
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
      if (t2.closest('[data-gfx]')) { const q = t2.closest('[data-gfx]').getAttribute('data-gfx'); D.game.settings.graphics = q; if (W.setQuality) W.setQuality(q); D.save(); UI.renderMenu(); return; }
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
function applyAudio(){ try { const s = D.game.settings; Sfx().setVolumes && Sfx().setVolumes({ bgm: s.bgm, sfx: s.sfx, voice: s.voice }); Sfx().setMuted && Sfx().setMuted(!!s.muted); } catch (e) {} }

})(window.CPL);
