/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 통합 경제 · 경품 교환소 · 10연 뽑기 · 패스/출석/스타터
   모든 미니게임 onArcadeEnd → 모험가 EXP · 펫 진화 · 카페 데코 · 공용 오락실 티켓 4기둥 통합 보상 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AUI = UI.arcade;

/* ================================================================ 0) 추가 아이콘 */
Object.assign(UI.ICON, {
  fish: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c3-4.5 8-6 12-4l5-3-1.5 7L20 17l-5-3c-4 2-9 .5-12-2z"/><circle cx="8" cy="11" r="1" fill="currentColor" stroke="none"/><path d="M10 15c1 1.2 2 2 3 2.4"/></svg>',
  block: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" fill="currentColor"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5.5 9.2A1.8 1.8 0 0 0 6 21h12a1.8 1.8 0 0 0 1.5-2.8L14 9V3"/><path d="M7.5 16h9"/></svg>',
  helix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14M5 9h14M5 14h14M5 19h14"/><circle cx="12" cy="6.5" r="2.2" fill="currentColor" stroke="none"/></svg>',
  house: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5L12 4l8 7.5"/><path d="M6 10v9.5h12V10"/><path d="M9.5 14h5v5.5h-5z"/></svg>',
  tile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="10" height="10" rx="2"/><rect x="10" y="10" width="10" height="10" rx="2" fill="currentColor"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12"/><path d="M12 8c-1.5-4-6-3-4.5-.5S12 8 12 8zM12 8c1.5-4 6-3 4.5-.5S12 8 12 8z"/></svg>',
  gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 5 3-5"/></svg>',
  pass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16v4a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M10 8v8" stroke-dasharray="2 2"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  egg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3c4 0 7 5.5 7 10a7 7 0 0 1-14 0c0-4.5 3-10 7-10z"/><path d="M9 12l2 2 4-4"/></svg>',
  scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v16H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>'
});

/* ================================================================ 1) 오락실 훅 (신규 게임 디스패치 · 스톱 · 상태) */
const _arcadeStart = W.arcadeStart;
W.arcadeStart = function(gameId, stage, opts){
  const r = _arcadeStart ? _arcadeStart.apply(this, arguments) : { ok: false };
  if (r && r.ok && D.NEW_GAME_DEFS[gameId] && typeof W['startV96_' + gameId] === 'function') {
    /* v135(#62656·#62727): 아쿠아 입장·사망 후 '다시 도전' 둘 다 → 출전 물고기 선택 모달 먼저 (opts.fishPick) */
    const _o = (gameId === 'aqua') ? Object.assign({}, opts || {}, { fishPick: true }) : (opts || {});
    try { W['startV96_' + gameId](Math.max(1, Math.round(stage || 1)), _o); /* v84: 무한 단계 */ } catch (e) { console.error('[v96 start ' + gameId + ']', e); }
  }
  return r;
};
const _arcadeQuit = W.arcadeQuit;
W.arcadeQuit = function(){
  try { if (W.v96StopA) W.v96StopA(); } catch (e) {}
  try { if (W.v96StopB) W.v96StopB(); } catch (e) {}
  return _arcadeQuit ? _arcadeQuit.apply(this, arguments) : true;
};
const _arcadeState = W.arcadeState;
W.arcadeState = function(){
  const s = _arcadeState ? _arcadeState() : {};
  try {
    s.bungeo = W.bungeoState ? W.bungeoState() : null; s.blockblast = W.blockState ? W.blockState() : null;
    s.arrow = W.arrowState ? W.arrowState() : null; s.potionsort = W.potionState ? W.potionState() : null;
    s.helix = W.helixState ? W.helixState() : null; s.tidy = W.tidyState ? W.tidyState() : null; s.tileking = W.tileState ? W.tileState() : null;
  } catch (e) {}
  return s;
};
const _arcadeHud = W.arcadeHud;
W.arcadeHud = function(){
  const h = _arcadeHud ? _arcadeHud() : {};
  try { ['bungeo', 'blockblast', 'arrow', 'potionsort', 'helix', 'tidy', 'tileking'].forEach(id => { if (W.arcade.active === id) h[id] = W.arcadeState ? (W.arcadeState()[id] || null) : null; }); } catch (e) {}
  return h;
};

/* ================================================================ 2) 통합 보상 (4기둥) + 희귀 드랍 + 패스 XP */
const _arcadeResult = D.arcadeResult;
D.arcadeResult = function(gameId, res){
  const out = _arcadeResult ? _arcadeResult(gameId, res) : null;
  if (!out) return out;
  try {
    const g = D.game; g.shop = g.shop || D.v96DefaultShop(); const S = g.shop;
    const def = D.ARCADE_GAMES[gameId] || {};
    const isNew = !!D.NEW_GAME_DEFS[gameId];
    // 신규 게임 보상(진화 사탕 · 최고 점수)
    if (isNew && out.win) {
      const ag = g.arcade.games[gameId];
      const tr = 1 + (out.stars >= 2 ? 1 : 0) + (out.stars >= 3 ? 2 : 0) + ((out.stage % 10 === 0) ? 2 : 0);
      g.treats += tr; out.grants = out.grants || []; out.grants.push({ id: 'n96treat', label: '진화 사탕 +' + tr });
      if (Math.round(out.score || 0) > (ag.bestScore || 0)) ag.bestScore = Math.round(out.score || 0);
      if ([5, 15, 25].includes(out.stage) && !(ag.milestone && ag.milestone[out.stage])) { ag.milestone = ag.milestone || {}; ag.milestone[out.stage] = true; S.tickets += 15; out.grants.push({ id: 'n96stage', label: '오락실 티켓 +15 · 스테이지 기념 선물!' }); }
    }
    // 4기둥 통합 보상
    const ticketsGain = out.win ? (1 + out.stars) : 0;
    if (ticketsGain) S.tickets += ticketsGain;
    const heroXp = Math.max(1, Math.round((out.xp || 0) * 0.6)) + (out.win ? out.stars * 2 : 0);
    const hx = D.addHeroXp(heroXp);
    const shardGain = out.win ? (1 + (out.stars >= 3 ? 1 : 0)) : 0;
    if (shardGain) g.arcade.shards = (g.arcade.shards || 0) + shardGain;
    // 카페 데코 마일스톤: 오락실 누적 10승마다 선물
    const wins = g.arcade.totalWins || 0; let decor = null;
    if (out.win && wins > 0 && wins % 10 === 0) { decor = '한정 카페 데코 조각'; g.coins += 150; }
    // 패스 XP
    S.passXp = (S.passXp || 0) + Math.round((out.xp || 0) * 2 + out.stars * 15 + (out.win ? 20 : 0));
    S.passTier = clamp(Math.floor(S.passXp / 100), 0, 30);
    // v9.9 (#41874): 희귀 드랍 밸런스 — 스테이지 1~5 는 일반~희귀만 · 신화는 6스테이지부터 0.5% · 50클리어 천장 확정 (첫 판 신화 드랍 불가)
    let drop = null;
    if (out.win) {
      S.mythicPity = (S.mythicPity || 0) + 1;
      const _st = Math.max(1, out.stage || 1);
      const _pityForce = S.mythicPity >= 50;
      const roll = Math.random();
      const _mythicHit = _pityForce || (_st >= 6 && roll < 0.005);
      if (_mythicHit) {
        S.mythicPity = 0;
        let pool = D.PET_KEYS.filter(k => (D.PETS[k].rarity === 'mythic') && D.petColorsOwned(k).size < D.PET_COLORS.length);
        if (!pool.length) pool = D.PET_KEYS.filter(k => D.petColorsOwned(k).size < D.PET_COLORS.length);
        if (pool.length) { const k = pool[(Math.random() * pool.length) | 0]; const col = D.nextVariantColor(k); const e = D.grantPet(k, { color: col, allowDup: false }); if (e && !e.dup) { drop = { tier: 'mythic', kind: 'pet', key: k, color: col, label: '🌈 신화 드랍! 「' + D.PETS[k].ko + ' · ' + D.PET_COLOR_BY_ID[col].ko + '」' }; } }
        if (!drop) { g.evoGold = (g.evoGold || 0) + 2; drop = { tier: 'mythic', kind: 'evoGold', label: '🌈 신화 드랍! 황금 진화 사탕 +2' }; }
        S.legendDrops = (S.legendDrops || 0) + 1;
      } else if (roll < 0.07) {
        const r2 = Math.random();
        if (r2 < 0.4) { g.treats += 3; drop = { tier: 'rare', kind: 'treat', label: '✨ 희귀 드랍! 진화 사탕 +3' }; }
        else if (r2 < 0.7) { S.tickets += 5; drop = { tier: 'rare', kind: 'ticket', label: '✨ 희귀 드랍! 오락실 티켓 +5' }; }
        else { g.evoGold = (g.evoGold || 0) + 1; drop = { tier: 'rare', kind: 'evoGold', label: '✨ 희귀 드랍! 황금 진화 사탕 +1' }; }
        S.rareDrops = (S.rareDrops || 0) + 1;
      }
    }
    Object.assign(out, {
      unified: { heroXp, heroLv: hx.lvl, heroUp: hx.ups || 0, tickets: ticketsGain, shards: shardGain, treats: out.win && isNew ? null : null, decor },
      rareDrop: drop, shopTickets: S.tickets, passTier: S.passTier, passXp: S.passXp,
      fever: (out.stars >= 3) || !!drop
    });
    out.treats = g.treats;
    if (drop && drop.kind === 'pet' && W.spawnPartyPets) { try { if (D.app.mode === 'field') W.spawnPartyPets(); } catch (e) {} }
    D.save();
  } catch (e) { console.error('[v96 result]', e); }
  return out;
};

/* ================================================================ 3) 결과 화면 · 허브 · HUD 패치 */
if (AUI) {
  const _showResult = AUI.showResult;
  AUI.showResult = function(res, gameId){
    _showResult.call(this, res, gameId);
    try {
      const card = document.querySelector('#arcadeResult .res-card'); if (!card || !res) return;
      if (res.fever) card.classList.add('v96-fever-card');
      const u = res.unified;
      let html = '';
      if (res.rareDrop) html += '<div class="v96-drop ' + res.rareDrop.tier + '"><b>신난다!</b><span>' + esc(res.rareDrop.label) + '</span></div>';
      /* v103(#56184 · 43635): +0 빈 보상 칸 숨김 — 실제로 받은 보상만 표시 */
      if (u) html += '<div class="v96-unified">' +
        '<div class="vu-chip exp"><i>' + UI.icon('star') + '</i><b>모험가 EXP +' + u.heroXp + '</b><span>Lv.' + u.heroLv + (u.heroUp ? ' · 레벨 업!' : '') + '</span></div>' +
        (res.treats != null ? '<div class="vu-chip"><i><img alt="" width="22" height="22" src="assets/icons/chibi/128/evo_candy.png"></i><b>진화 사탕</b><span>보유 ' + res.treats + '</span></div>' : '') +
        (u.tickets > 0 ? '<div class="vu-chip"><i><img alt="" width="22" height="22" src="assets/icons/chibi/128/arcade_ticket.png"></i><b>오락실 티켓 +' + u.tickets + '</b><span>보유 ' + res.shopTickets + '</span></div>' : '') +
        (u.shards > 0 ? '<div class="vu-chip"><i><img alt="" width="22" height="22" src="assets/icons/chibi/128/gem.png"></i><b>카페 · 오라 조각 +' + u.shards + '</b>' + (u.decor ? '<span>' + esc(u.decor) + '</span>' : '<span>도전 보상</span>') + '</div>' : '') +
      '</div>';
      if (html) { const btnWrap = card.querySelector('.res-btns'); if (btnWrap) btnWrap.insertAdjacentHTML('beforebegin', html); else card.insertAdjacentHTML('beforeend', html); }
    } catch (e) {}
  };
  const _renderHub = AUI.renderHub;
  AUI.renderHub = function(){
    _renderHub.apply(this, arguments);
    try {
      const body = $('#arcadeBody'); if (!body) return;
      const S = D.game.shop || D.v96DefaultShop();
      // 게임 카드 아이콘 교체 (신규 7게임)
      $$('#arcadeBody .arc-card').forEach(card => {
        const gid = card.getAttribute('data-game'); const def = D.ARCADE_GAMES[gid] || {};
        const ico = card.querySelector('.ac-ico'); if (ico && def.icon) ico.innerHTML = UI.icon(def.icon);
        card.classList.add('v96-card'); card.style.setProperty('--gc', def.color || '#1F4FA8');
      });
      // 상단 액션 바 (경품 교환소 · 패스 · 출석 · 스타터 · 티켓/젬)
      if (!$('#v96HubBar')) {
        const bar = document.createElement('div'); bar.id = 'v96HubBar'; bar.className = 'v96-hubbar';
        bar.innerHTML =
          '<div class="v96-meta-chips"><span class="vm-ticket">' + UI.icon('arcadeTicket') + '오락실 티켓 <b>' + S.tickets + '</b></span><span class="vm-gem">' + UI.icon('gem') + '보석 <b>' + S.gems + '</b></span></div>' +
          '<div class="v96-hubbtns">' +
            '<button type="button" class="v96-hbtn ex" data-v96-open="exchange">' + UI.icon('gift') + '경품 교환소</button>' +
            '<button type="button" class="v96-hbtn pass" data-v96-open="pass">' + UI.icon('pass') + '팡팡 펫 패스</button>' +
            '<button type="button" class="v96-hbtn login" data-v96-open="login">' + UI.icon('calendar') + '7일 출석</button>' +
            '<button type="button" class="v96-hbtn starter" data-v96-open="starter">' + UI.icon('box') + '스타터 번들</button>' +
          '</div>';
        const top = body.querySelector('.arc-top'); if (top && top.parentNode) top.parentNode.insertBefore(bar, top.nextSibling); else body.insertBefore(bar, body.firstChild);
        bar.addEventListener('click', (e) => { const b = e.target.closest('[data-v96-open]'); if (!b) return; V96.open(b.getAttribute('data-v96-open')); });
      } else {
        const t = $('#v96HubBar .vm-ticket b'); if (t) t.textContent = S.tickets;
        const g2 = $('#v96HubBar .vm-gem b'); if (g2) g2.textContent = S.gems;
      }
    } catch (e) {}
  };
  const _showGameUI = AUI.showGameUI;
  AUI.showGameUI = function(gameId){
    _showGameUI.apply(this, arguments);
    try { const hm = { blockblast: 'blockHud', potionsort: 'potionHud', tileking: 'tileHud' }; V96.visibleHud(hm[gameId] || (gameId + 'Hud')); } catch (e) {}
  };
}

/* ================================================================ 4) 공용 모달 셸 */
function modal(id, title, sub, inner){
  let m = document.getElementById(id);
  if (!m) { m = document.createElement('div'); m.id = id; m.className = 'v9-modal v96-modal'; m.setAttribute('aria-hidden', 'true'); document.body.appendChild(m); }
  /* v90(?v=90): 우상단 플랫 × 닫기 (36×36 · radius 12 · 여백 12px) */
  m.innerHTML = '<div class="v9-sheet glass v96-sheet" role="dialog" aria-label="' + esc(title) + '">' +
    '<div class="sheet-head"><button type="button" class="v9-back v96-x" data-v96-close="1" aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button><div class="sheet-title"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div><span class="sheet-band"></span></div>' +
    '<div class="v96-body">' + inner + '</div></div>';
  return m;
}
function openModal(m, key){ m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); if (key) { try { UI.openModalKey = key; } catch (e) {} } try { V96.sfx('select'); } catch (e) {} }
function closeModal(m){ m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
document.addEventListener('click', (e) => {
  const c = e.target.closest && e.target.closest('[data-v96-close]'); if (c) { const m = c.closest('.v96-modal'); if (m) closeModal(m); }
  if (e.target && e.target.classList && e.target.classList.contains('v96-modal')) closeModal(e.target);
});

/* ================================================================ v90: 모달 전용 3D 컬러 아이콘 (단색 선 SVG 0) */
const I3 = {
  coin: 'assets/icons/chibi/128/coin.png', candy: 'assets/icons/chibi/128/evo_candy.png',
  ticket: 'assets/icons/chibi/128/gacha_ticket.png', arcade: 'assets/icons/chibi/128/arcade_ticket.png',
  gem: 'assets/icons/chibi/128/gem.png', crown: 'assets/icons/chibi/128/gold_candy.png?v=169',
  egg: 'assets/icons/chibi/128/egg.png', sword: 'assets/icons/chibi/128/sword.png',
  scroll: 'assets/icons/chibi/128/upgrade_stone.png?v=169', furniture: 'assets/icons/chibi/128/furniture_gift.png?v=169', shop: 'assets/artpack/milestones/harvest_basket.webp',
  pass: 'assets/artpack/milestones/champion_medal.webp', gift: 'assets/artpack/milestones/puzzle_crown.webp'
};
function i3(k){ return '<img class="v96-i3d" src="' + (I3[k] || I3.coin) + '" alt="" draggable="false" loading="lazy">'; }

/* ================================================================ 5) 경품 교환소 */
D.EXCHANGE_ITEMS = [
  { id: 'coin',    ko: '코인 꾸러미',     icon: 'coin',  cost: 1,  limit: 0,  desc: '오락실 티켓 1장 → 코인 100',            act(){ D.game.coins += 100; return '코인 +100'; } },
  { id: 'candy',   ko: '진화 사탕',       icon: 'candy', cost: 2,  limit: 0,  desc: '펫 성장에 꼭 필요해요',                 act(){ D.game.treats += 1; return '진화 사탕 +1'; } },
  { id: 'gacha',   ko: '뽑기권',          icon: 'ticket', cost: 4, limit: 10, desc: '오락실 티켓 4장 → 뽑기권 1장 (한정 10회)', act(){ D.game.arcade.tickets = (D.game.arcade.tickets || 0) + 1; return '뽑기권 +1'; } },
  { id: 'egg',     ko: '신비한 펫 알',    icon: 'egg',   cost: 5,  limit: 0,  desc: '미보유 색 변종 또는 새 펫 부화!',        act(){ const pool = []; D.PET_KEYS.forEach(k => { D.PET_COLOR_ORDER.forEach(cl => { if (!D.variantOwned(k, cl)) pool.push([k, cl]); }); }); if (!pool.length) { D.game.evoGold = (D.game.evoGold || 0) + 1; return '황금 진화 사탕 +1 (도감 완성!)'; } const [k, cl] = pool[(Math.random() * pool.length) | 0]; const e = D.grantPet(k, { color: cl, allowDup: true }); return '알 부화! 「' + D.PETS[k].ko + ' · ' + D.PET_COLOR_BY_ID[cl].ko + '」'; } },
  { id: 'scroll',  ko: '강화 주문서',     icon: 'scroll', cost: 6, limit: 0,  desc: '모험가 장비 강화 레벨 +1',              act(){ D.game.hero.gearLv = Math.min(9, (D.game.hero.gearLv || 1) + 1); return '장비 강화 Lv.' + D.game.hero.gearLv; } },
  { id: 'decor',   ko: '진귀 카페 가구',  icon: 'furniture',  cost: 8,  limit: 4,  desc: '한정 가구(벨벳 티소파·수박 화분·두더지 굴 쿠션·펫 디저트 진열대)', act(){ const list = ['sweet', 'melonpot', 'molehill', 'treatstand']; const g = D.game; const nxt = list.find(id => !(g.furniture[id] && g.furniture[id].n > 0)); const id = nxt || list[(Math.random() * list.length) | 0]; g.furniture[id] = g.furniture[id] || { n: 0, lv: 1 }; g.furniture[id].n = 1; const sl = D.freeSlot(id); if (sl && !Object.values(g.furnSlots).includes(id)) g.furnSlots[sl] = id; return '카페 가구 「' + (D.FURN_BY_ID[id] || {}).ko + '」 획득!'; } },
  { id: 'goldcandy', ko: '황금 진화 사탕', icon: 'crown', cost: 15, limit: 0, desc: '전설 진화를 부르는 황금 사탕',           act(){ D.game.evoGold = (D.game.evoGold || 0) + 1; return '황금 진화 사탕 +1'; } },
  { id: 'legendgear', ko: '전설 장비',     icon: 'sword', cost: 12, limit: 5, desc: '현재 직업 전설 무기(style C) 즉시 해금', act(){ const cls = (D.game.hero || {}).cls || 'knight'; const id = cls + '_w2'; D.game.hero.owned = D.game.hero.owned || {}; D.game.hero.owned[id] = true; D.game.hero.equip = Object.assign(D.defaultEquip(cls), D.game.hero.equip || {}); D.game.hero.equip.weapon = id; if (W.equipItem) W.equipItem(id); return '전설 장비 「' + (D.EQUIPS_BY_ID[id] || {}).ko + '」 장착!'; } }
];
V96.openExchange = function(){
  const S = D.game.shop;
  /* v170(44525): 오락실 티켓(결제 전용) ↔ 뽑기권(뽑기 전용) — 아이콘·라벨 명확 분리 */
  const gachaTk = (D.game.arcade && D.game.arcade.tickets) || 0;
  const body = '<div class="v96-shop-top">' +
    '<span class="vs-ticket"><em class="vs-tag">결제</em>' + i3('arcade') + '오락실 티켓 <b>' + S.tickets + '</b></span>' +
    '<span class="vs-gacha"><em class="vs-tag">뽑기</em>' + i3('ticket') + '뽑기권 <b>' + gachaTk + '</b></span>' +
    '<span class="vs-note">교환 결제는 오락실 티켓만 · 뽑기권은 보물 뽑기 · 캡슐 뽑기 전용!</span></div>' +
    '<div class="v96-exgrid">' + D.EXCHANGE_ITEMS.map(it => {
      const bought = S.bought[it.id] || 0; const soldout = it.limit > 0 && bought >= it.limit; const can = !soldout && S.tickets >= it.cost;
      const isGacha = it.id === 'gacha';
      return '<div class="v96-exitem' + (isGacha ? ' is-gacha' : '') + (soldout ? ' sold' : can ? ' can' : '') + '"><i class="vex-ico">' + i3(it.icon) + '</i><div class="vex-info"><b>' + esc(it.ko) + '</b><small>' + esc(it.desc) + '</small>' +
        (isGacha ? '<em class="vex-gain">' + i3('ticket') + '뽑기권 +1 지급</em>' : '') +
        (it.limit > 0 ? '<em class="vex-limit">교환 ' + bought + '/' + it.limit + '</em>' : '') +
        '</div><button type="button" class="v96-buy" data-ex-buy="' + it.id + '" aria-label="오락실 티켓 ' + it.cost + '장으로 ' + esc(it.ko) + ' 교환"' + (!can ? ' disabled' : '') + '>' + i3('arcade') + '<b>' + it.cost + '</b><span class="vbt-cur">티켓</span></button></div>';
    }).join('') + '</div>';
  const m = modal('v96ExchangeModal', '경품 교환소', '오락실 티켓으로 골드 · 장비 · 펫 알 · 가구 교환', body); openModal(m, 'exchange');
};
V96.buyExchange = function(id){
  const S = D.game.shop; const it = D.EXCHANGE_ITEMS.find(x => x.id === id); if (!it) return { ok: false };
  const bought = S.bought[id] || 0; if (it.limit > 0 && bought >= it.limit) { UI.toast('교환 한도를 모두 채웠어요!', 'warn'); return { ok: false, reason: 'limit' }; }
  if (S.tickets < it.cost) { UI.toast('오락실 티켓이 부족해요! 미니게임 클리어로 모아 보세요.', 'warn'); V96.sfx('err'); return { ok: false, reason: 'tickets' }; }
  S.tickets -= it.cost; S.bought[id] = bought + 1; S.exchangeCount = (S.exchangeCount || 0) + 1;
  let msg = ''; try { msg = it.act() || ''; } catch (e) { msg = '교환 완료!'; }
  D.save(); UI.refreshHud && UI.refreshHud();
  if (W.spawnPartyPets && D.app.mode === 'field') { try { W.spawnPartyPets(); } catch (e) {} }
  V96.sfx('coin'); V96.haptic(14); V96.confetti(document.body, 18);
  UI.toast('짜잔! ' + it.ko + ' 교환 완료! ' + msg, 'good');
  V96.openExchange(); return { ok: true, msg, tickets: S.tickets };
};

/* ================================================================ 6) 10연 뽑기 (박스 흔들림 → 석회광선 → 카드 플립 → 천장 10/30/80) */
D.GACHA_RATES = [
  /* v135(#62986): 등급 실제 색 — 투명 확률표 점·등급 뱃지·카드 빛기둥 공통 */
  { tier: 'common',   ko: '일반',  pct: 52.0, color: '#8E9599', reward: '코인 · 간식' },
  { tier: 'uncommon', ko: '고급',  pct: 30.0, color: '#10B981', reward: '진화 사탕 · 요리' },
  { tier: 'rare',     ko: '희귀',  pct: 12.0, color: '#3B82F6', reward: '황금 사탕 · 희귀 색 변종' },
  { tier: 'epic',     ko: '영웅',  pct: 5.0,  color: '#8B5CF6', reward: '영웅 색 변종 · 최고급 보상' },
  { tier: 'legend',   ko: '전설',  pct: 0.9,  color: '#F59E0B', reward: '전설/신화 펫 · 전설 색 변종' },
  { tier: 'mythic',   ko: '신화',  pct: 0.1,  color: '#EC4899', reward: '무지개 신화 펫! 확정' }
];
const G96 = V96._gacha = { results: [], revealed: 0, busy: false, skipped: false, timer: null, beam: null, sel: '10', _shaking: false, _burstT: null };
function gachaVariantByTier(tier){
  // 등급에 맞는 색 변종 순서
  if (tier === 'mythic') return 'emerald';
  if (tier === 'legend') return 'gold';
  if (tier === 'epic') return 'moon';
  if (tier === 'rare') return 'strawberry';
  if (tier === 'uncommon') return 'mint';
  return 'basic';
}
function gachaRoll96(forcedTier){
  const g = D.game; const r = Math.random();
  let tier = forcedTier || (r < 0.52 ? 'common' : r < 0.82 ? 'uncommon' : r < 0.94 ? 'rare' : r < 0.99 ? 'epic' : 'legend');
  const luck = Math.random();
  if (tier === 'common') {
    if (luck < 0.6) { const n = 40 + Math.floor(Math.random() * 60); g.coins += n; return { kind: 'coin', tier, label: '코인 +' + n, amount: n }; }
    const n = 1 + Math.floor(Math.random() * 3); g.snacks += n; return { kind: 'snack', tier, label: '간식 +' + n, amount: n };
  }
  if (tier === 'uncommon') {
    if (luck < 0.55) { g.treats += 1 + (Math.random() < 0.3 ? 1 : 0); return { kind: 'treat', tier, label: '진화 사탕 +' + (g.treats > 0 ? 1 : 1) }; }
    const id = D.DISH_ORDER[(Math.random() * D.DISH_ORDER.length) | 0]; g.dishes[id] = (g.dishes[id] || 0) + 1; return { kind: 'dish', tier, label: D.DISHES[id].ko + ' +1', dish: id };
  }
  if (tier === 'rare') {
    if (luck < 0.5) { g.evoGold = (g.evoGold || 0) + 1; return { kind: 'evoGold', tier, label: '황금 진화 사탕 +1' }; }
    return gachaVariantDrop('rare');
  }
  if (tier === 'epic') {
    if (luck < 0.45) return gachaVariantDrop('epic');
    g.evoGold = (g.evoGold || 0) + 2; return { kind: 'evoGold', tier, label: '황금 진화 사탕 +2' };
  }
  // legend / mythic
  return gachaVariantDrop(tier);
}
function gachaVariantDrop(tier){
  const g = D.game; const wantColor = gachaVariantByTier(tier);
  const col = Math.random() < 0.7 ? wantColor : D.PET_COLOR_ORDER[(Math.random() * D.PET_COLOR_ORDER.length) | 0];
  const pool = D.PET_KEYS.filter(k => !D.variantOwned(k, col));
  if (pool.length) {
    const rarW = pool.map(k => { const rk = D.RARITY[D.PETS[k].rarity].rank; return { k, w: tier === 'mythic' ? (rk >= 4 ? 4 : 1) : tier === 'legend' ? (rk >= 3 ? 4 : 1.5) : rk <= 2 ? 4 : rk === 3 ? 2 : 0.8 }; });
    let tot = rarW.reduce((n, x) => n + x.w, 0), pick = Math.random() * tot, k = rarW[0].k; for (const x of rarW) { pick -= x.w; if (pick <= 0) { k = x.k; break; } }
    const e = D.grantPet(k, { color: col, allowDup: true });
    const c = D.PET_COLOR_BY_ID[col];
    return { kind: 'pet', tier: tier === 'legend' ? 'legend' : tier === 'epic' ? 'epic' : tier === 'mythic' ? 'mythic' : 'rare', label: '「' + D.PETS[k].ko + ' · ' + c.ko + '」 획득!', key: k, color: col };
  }
  g.evoGold = (g.evoGold || 0) + 3; return { kind: 'evoGold', tier: tier === 'mythic' ? 'mythic' : 'legend', label: '황금 진화 사탕 +3' };
}
const GACHA_ICO_T = 'assets/icons/chibi/128/gacha_ticket.png?v=169';
const GACHA_ICO_G = 'assets/icons/chibi/128/gem.png?v=169';
/* v135 2단계(#62998·#63008·#63017): 옵션 4버튼은 선택만, 실제 뽑기는 아래 큰 [뽑기!] 실행 버튼에서 — 알까기와 동일 UX */
const GACHA_OPT_KEYS = ['1', '5', '10', 'gem'];
function gachaGoInfo(){
  const g = D.game; const tk = g.arcade.tickets || 0; const S = g.shop;
  const sel = GACHA_OPT_KEYS.indexOf(G96.sel) >= 0 ? G96.sel : '10';
  if (sel === 'gem') return { sel, n: 1, pay: 'gem', label: '보석으로 뽑기! (30)', can: S.gems >= 30, ico: GACHA_ICO_G };
  const n = +sel;
  return { sel, n, pay: 'ticket', label: n + '× 뽑기! (뽑기권 ' + n + ')', can: tk >= n, ico: GACHA_ICO_T };
}
/* v135(#62976): 개봉 폭죽 — 황금 충격파 링 + 별·보석 파티클 분수 (DOM/CSS, 새 이미지 0) */
function gachaBurstFx(tier){
  const st = $('#gachaStage'); if (!st) return;
  const old = document.getElementById('gachaBurst'); if (old) old.remove();
  const strong = tier === 'mythic' ? 1.45 : tier === 'legend' ? 1.35 : tier === 'epic' ? 1.18 : tier === 'rare' ? 1.08 : 1;
  const N = tier === 'mythic' ? 30 : tier === 'legend' ? 26 : tier === 'epic' ? 20 : tier === 'rare' ? 16 : 14;
  const b = document.createElement('div');
  b.id = 'gachaBurst'; b.className = 'gc-burst t-' + (tier || 'common'); b.setAttribute('aria-hidden', 'true');
  const sr = st.getBoundingClientRect(); const cr = ($('#gachaChest') || { getBoundingClientRect(){ return null; } }).getBoundingClientRect();
  let ox = sr.width / 2, oy = sr.height * 0.34;
  if (cr && cr.width) { ox = cr.left - sr.left + cr.width / 2; oy = cr.top - sr.top + cr.height * 0.46; }
  b.style.setProperty('--ox', Math.round(ox) + 'px'); b.style.setProperty('--oy', Math.round(oy) + 'px');
  let h = '<i class="gc-shock s1"></i><i class="gc-shock s2"></i>';
  for (let i = 0; i < N; i++) {
    const f = N > 1 ? i / (N - 1) : 0.5;
    const a = Math.PI * (0.14 + 0.72 * f) + ((i % 3) - 1) * 0.05;   /* 위로 부채꼴(약 25°~155°) */
    const sp = (40 + ((i * 29) % 30)) * strong;   /* 스테이지(약 232px 높이) 안에 머무는 분수 궤적 */
    const dx = Math.round(Math.cos(a) * sp); const uy = Math.round(Math.sin(a) * sp * 0.62);
    const gem = i % 4 === 3;
    const kind = gem ? ('gm g' + (i % 3)) : (i % 3 === 0 ? 'st k1' : i % 3 === 1 ? 'st k2' : 'st k3');
    const ch = gem ? '◆' : (i % 3 === 0 ? '★' : i % 3 === 1 ? '✦' : '✧');
    const rot = (i % 2 ? 1 : -1) * (110 + (i * 17) % 130);
    h += '<span class="gc-fp ' + kind + '" style="--mx:' + Math.round(dx * 0.68) + 'px;--ex:' + dx + 'px;--py:' + (-uy) + 'px;--ey:' + (-uy + 54) + 'px;--rot:' + rot + 'deg;--d:' + ((i % 5) * 0.035).toFixed(3) + 's;--sz:' + (9 + (i % 4) * 2.5) + 'px">' + ch + '</span>';
  }
  b.innerHTML = h; st.appendChild(b);
  clearTimeout(G96._burstT);
  G96._burstT = setTimeout(() => { const x = document.getElementById('gachaBurst'); if (x) x.remove(); }, 1500);
}
function gachaRender96(){
  const g = D.game; const tk = g.arcade.tickets || 0; const S = g.shop; const P = g.gacha.pity;
  const sub = $('#gachaTickets'); if (sub) sub.textContent = '뽑기권 ' + tk + ' · 보석 ' + S.gems;
  const b1 = $('#gacha1'), b5 = $('#gacha5'), b10 = $('#gacha10'), sk = $('#gachaSkip'), gemB = $('#gachaGem1');
  /* v135(43829): 버튼마다 치비 아이콘 — 뽑기권 버튼 3종 gacha_ticket · 보석 버튼 gem
     v135 2단계: 옵션 버튼은 누를 때 즉시 차감하지 않고 선택 테두리(.sel)만 강조 */
  const selKey = GACHA_OPT_KEYS.indexOf(G96.sel) >= 0 ? G96.sel : '10';
  const opt = (b, key, label, ico) => {
    if (!b) return;
    if (b._v96lbl !== label) { b._v96lbl = label; b.innerHTML = '<img class="gb-ico" src="' + ico + '" alt="" draggable="false"><span>' + label + '</span>'; }
    b.disabled = !!G96.busy;
    b.classList.toggle('sel', selKey === key);
    b.setAttribute('aria-pressed', selKey === key ? 'true' : 'false');
  };
  opt(b1, '1', '1× 뽑기', GACHA_ICO_T); opt(b5, '5', '5× 뽑기', GACHA_ICO_T); opt(b10, '10', '10× 뽑기', GACHA_ICO_T); opt(gemB, 'gem', '보석 1× (30)', GACHA_ICO_G);
  /* v135 2단계: 맨 아래 큰 실행 버튼 — `1× 뽑기! (뽑기권 1)` / `보석으로 뽑기! (30)` */
  const go = $('#gachaGo');
  if (go) {
    const gi = gachaGoInfo();
    if (go._v96lbl !== gi.label) { go._v96lbl = gi.label; go.innerHTML = '<img class="gb-ico" src="' + gi.ico + '" alt="" draggable="false"><span>' + gi.label + '</span>'; }
    go.disabled = !!G96.busy || !gi.can;
    go.classList.toggle('busy', !!G96.busy);
  }
  /* v135: 스킵 버튼은 뽑기 애니메이션(busy) 중에만 표시 */
  if (sk) { sk.disabled = !G96.busy || G96.skipped; sk.classList.toggle('ready', G96.busy && !G96.skipped); sk.classList.toggle('g-show', !!G96.busy); }
  /* v135(#62575): `천장 · 희귀 4/10 · 영웅 4/30 · 전설 4/80` — inline-flex 자식 사이 공백 소실 방지(라벨·점 분리) */
  const pv = $('#v96GachaPity'); if (pv) pv.innerHTML = '<span><em class="pp-k">천장</em><em class="pp-dot"> · </em><b class="r">희귀 ' + P.rare + '/10</b><em class="pp-dot"> · </em><b class="e">영웅 ' + P.epic + '/30</b><em class="pp-dot"> · </em><b class="l">전설 ' + P.legend + '/80</b></span>';
  const beam = $('#v96GachaBeam'); if (beam) beam.className = 'v96-beam' + (G96.beam ? ' on b-' + G96.beam : '');
  const rv = $('#gachaReveal');
  if (rv) {
    if (!G96.results.length) rv.innerHTML = '';
    else rv.innerHTML = '<div class="v96-gcards n' + G96.results.length + '">' + G96.results.map((r, i) => {
      const on = i < G96.revealed;
      const rateDef = D.GACHA_RATES.find(x => x.tier === r.tier) || {};
      const tcol = rateDef.color || '#8fd0ff';
      /* v135: 결과 카드 등급 뱃지 영문(UNCOMMON 잘림) → 한글(일반·고급·희귀·영웅·전설·신화) · 일반 보상도 치비 아이콘 */
      const itemIco = r.kind === 'dish' ? ({ golden: 'burger_gold', spicy: 'spicy_grill', moon: 'soup_bowl' }[r.dish] || 'soup_bowl') : ({ coin: 'coin', snack: 'snack', treat: 'evo_candy', evoGold: 'gold_candy' }[r.kind] || null);
      const face = r.key ? '<img src="' + W.portrait(r.key) + '" alt="" style="filter:hue-rotate(0deg)">'
        : (itemIco ? '<img class="vg-item-ico" src="assets/icons/chibi/128/' + itemIco + '.png?v=169" alt="" draggable="false">' : '<span class="vg-ico">✦</span>');
      return '<div class="v96-gcard t-' + r.tier + (on ? ' on' : '') + '" data-gi="' + i + '" style="--tc:' + tcol + '">' +
        '<i class="vg-beam"></i><i class="vg-rar">' + esc(rateDef.ko || r.tier) + '</i>' + face +
        '<b>' + esc(r.label) + '</b></div>';
    }).join('') + '</div>';
  }
  const chest = $('#gachaChest'); if (chest) { chest.classList.toggle('opening', G96.busy); chest.classList.toggle('shake', !!G96._shaking); }
  /* v135: 흔들림(busy·revealed 0) 중에는 상자가 먼저 보이고, 첫 카드가 열리는 순간부터 결과 그리드 */
  const gm = $('#gachaModal'); if (gm) gm.classList.toggle('v97-grid-on', G96.results.length > 0 && (G96.revealed > 0 || !G96.busy));
}
V96.openGacha = function(){
  const m = $('#gachaModal'); if (!m) return;
  /* v135: 열 때마다 새 보물상자 무대에서 시작 — 이전 뽑기 결과/연출 초기화 */
  clearInterval(G96.timer); G96.results = []; G96.revealed = 0; G96.busy = false; G96.skipped = false; G96.beam = null; G96._shaking = false;
  /* v135 2단계: 열 때 기본 선택 = 지금 바로 뽑을 수 있는 가장 큰 옵션 (10× → 5× → 1× → 보석 1× → 10×) */
  const _tk0 = D.game.arcade.tickets || 0, _gm0 = D.game.shop.gems || 0;
  G96.sel = _tk0 >= 10 ? '10' : _tk0 >= 5 ? '5' : _tk0 >= 1 ? '1' : _gm0 >= 30 ? 'gem' : '10';
  const _ob = document.getElementById('gachaBurst'); if (_ob) _ob.remove();
  // 10× 버튼 · 보석 버튼 · 천장 · 확률표 · 빔 주입
  const btns = m.querySelector('.gacha-btns');
  if (btns && !$('#gacha10')) {
    const b10 = document.createElement('button'); b10.type = 'button'; b10.className = 'cp-btn big ten'; b10.id = 'gacha10'; b10.textContent = '10× 뽑기'; btns.appendChild(b10);
    b10.addEventListener('click', () => { try { V96.sfx('select'); } catch (e) {} if (G96.busy) return; V96.gachaSelect('10'); });
    const gb = document.createElement('button'); gb.type = 'button'; gb.className = 'cp-btn big gem'; gb.id = 'gachaGem1'; gb.textContent = '보석 1× (30)'; btns.appendChild(gb);
    gb.addEventListener('click', () => { try { V96.sfx('select'); } catch (e) {} if (G96.busy) return; V96.gachaSelect('gem'); });
  }
  const body = m.querySelector('.gacha-body');
  if (body && !$('#v96GachaPity')) {
    const pv = document.createElement('div'); pv.id = 'v96GachaPity'; pv.className = 'v96-gpity'; body.insertBefore(pv, body.firstChild);
    const beam = document.createElement('div'); beam.id = 'v96GachaBeam'; beam.className = 'v96-beam'; body.insertBefore(beam, body.firstChild);
    const rates = document.createElement('div'); rates.id = 'v96GachaRates'; rates.className = 'v96-grates';
    rates.innerHTML = '<b>투명 확률표</b><div class="vgr-grid">' + D.GACHA_RATES.map(r => '<span class="vgr t-' + r.tier + '" style="--tc:' + r.color + '"><i></i><b>' + r.ko + '</b><em>' + r.pct + '%</em><small>' + r.reward + '</small></span>').join('') + '</div>';
    body.appendChild(rates);
  }
  const tip = m.querySelector('.gacha-tip'); if (tip) tip.innerHTML = '뽑기권은 오락실 클리어 · 경품 교환소에서, 보석은 7일 출석 · 패스 · 번들로 모아요! <b>10연마다 희귀+ 확정!</b>';
  /* v135: 상자 아래 대표 전설·신화 보상 미리보기 3칸 — 전부 실제 풀 보상(황금 진화 사탕 · 황금/무지개 색 변종) */
  const prow = $('#gachaPreview');
  if (prow && !prow.querySelector('.gc-pv')) {
    const port = (k) => { try { return W.portrait(k) || ''; } catch (e) { return ''; } };
    const items = [
      { tier: 'legend', ico: 'assets/icons/chibi/128/gold_candy.png?v=169', tierKo: '전설', name: '황금 사탕', pt: false },
      { tier: 'legend', ico: port('lion') || 'assets/icons/chibi/128/crown_rank.png?v=169', tierKo: '전설', name: '황금 변종', pt: true },
      { tier: 'mythic', ico: port('tiger') || 'assets/icons/chibi/128/mythic_gem.png?v=169', tierKo: '신화', name: '무지개 변종', pt: true }
    ];
    prow.innerHTML = '<span class="gc-preview-lbl">주요 보상</span>' + items.map(it => '<div class="gc-pv t-' + it.tier + '"><i class="gp-ic' + (it.pt ? ' is-pt' : '') + '"><img src="' + it.ico + '" alt="" draggable="false"></i><span class="gp-tx"><b>' + it.tierKo + '</b><em>' + it.name + '</em></span></div>').join('');
  }
  gachaRender96(); m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  try { V96.sfx('select'); } catch (e) {}
};
/* v135 2단계: 옵션 선택(차감 없음) · 실행 버튼 */
V96.gachaSelect = function(key){
  if (G96.busy) return false;
  const k = String(key); if (GACHA_OPT_KEYS.indexOf(k) < 0) return false;
  G96.sel = k; gachaRender96();
  return true;
};
V96.gachaGo = function(){
  if (G96.busy) return { ok: false, reason: 'busy' };
  const gi = gachaGoInfo();
  return gi.pay === 'gem' ? V96.gachaPull(1, 'gem') : V96.gachaPull(gi.n);
};
V96.gachaPull = function(n, pay){
  const g = D.game; const S = g.shop; n = n === 10 ? 10 : n === 5 ? 5 : 1;
  if (G96.busy) return { ok: false, reason: 'busy' };
  if (pay === 'gem') { if (S.gems < 30) { UI.toast('보석이 부족해요!', 'warn'); return { ok: false, reason: 'gems' }; } S.gems -= 30; }
  else { if ((g.arcade.tickets || 0) < n) { UI.toast('뽑기권이 부족해요! 7일 출석·교환소·패스로 모아 보세요.', 'warn'); V96.sfx('err'); return { ok: false, reason: 'tickets' }; } g.arcade.tickets -= n; }
  g.gacha = g.gacha || { pulls: 0, lastBest: '', pity: { rare: 0, epic: 0, legend: 0 } }; g.gacha.pity = g.gacha.pity || { rare: 0, epic: 0, legend: 0 };
  const P = g.gacha.pity; const res = [];
  for (let i = 0; i < n; i++) {
    P.rare = (P.rare || 0) + 1; P.epic = (P.epic || 0) + 1; P.legend = (P.legend || 0) + 1;
    let forced = null;
    if (P.legend >= 80) forced = 'legend'; else if (P.epic >= 30) forced = 'epic'; else if (P.rare >= 10) forced = 'rare';
    const r = gachaRoll96(forced);
    const rank = r.tier;
    if (rank === 'rare' || rank === 'epic' || rank === 'legend' || rank === 'mythic') P.rare = 0;
    if (rank === 'epic' || rank === 'legend' || rank === 'mythic') P.epic = 0;
    if (rank === 'legend' || rank === 'mythic') P.legend = 0;
    res.push(r);
  }
  g.gacha.pulls = (g.gacha.pulls || 0) + n; g.shop.spin = (g.shop.spin || 0) + 1;
  const bestTier = ['mythic', 'legend', 'epic', 'rare', 'uncommon', 'common'].find(t => res.some(r => r.tier === t)) || 'common';
  G96.results = res; G96.revealed = 0; G96.busy = true; G96.skipped = false; G96.beam = null; G96._shaking = true;
  D.save(); UI.refreshHud && UI.refreshHud(); gachaRender96();
  try { V96.sfx('flip'); } catch (e) {}
  clearInterval(G96.timer);
  // 1) 박스 흔들림 (0.8s) → 2) 석회광선 (0.9s) → 3) 카드 한 장씩 플립
  setTimeout(() => {
    if (!G96.busy) return; G96._shaking = false; G96.beam = bestTier; gachaRender96();
    try { gachaBurstFx(bestTier); } catch (e) {}   /* v135(#62976): 뚜껑 열림 — 충격파 링 + 별·보석 분수 */
    try { V96.sfx(bestTier === 'legend' || bestTier === 'mythic' ? 'fever' : bestTier === 'epic' ? 'chime' : 'pop', 3); V96.haptic(bestTier === 'legend' || bestTier === 'mythic' ? [20, 40, 20] : 14); if (bestTier === 'legend' || bestTier === 'mythic' || bestTier === 'epic') V96.confetti(document.querySelector('#gachaModal') || document.body, bestTier === 'epic' ? 26 : 54); } catch (e) {}
    G96.timer = setInterval(() => {
      if (!G96.busy) { clearInterval(G96.timer); return; }
      G96.revealed++;
      if (G96.revealed >= G96.results.length) {
        clearInterval(G96.timer); G96.busy = false; G96.beam = null; gachaRender96();
        try { V96.sfx(bestTier === 'mythic' || bestTier === 'legend' ? 'win' : 'chime'); } catch (e) {}
        UI.refreshHud && UI.refreshHud();
      } else { gachaRender96(); try { V96.sfx('pop', 1); } catch (e) {} }
    }, G96.results.length > 1 ? 170 : 420);
  }, 780);
  return { ok: true, n, results: res.map(r => ({ kind: r.kind, tier: r.tier, label: r.label, key: r.key || null, color: r.color || null })), tickets: g.arcade.tickets, gems: S.gems, pity: Object.assign({}, P) };
};
V96.skipGacha = function(){ if (!G96.busy) return false; const wasShake = !!G96._shaking; clearInterval(G96.timer); G96.skipped = true; G96.revealed = G96.results.length; G96.busy = false; G96.beam = null; G96._shaking = false; gachaRender96(); if (wasShake) { try { const bt = ['mythic', 'legend', 'epic', 'rare', 'uncommon', 'common'].find(t => G96.results.some(r => r.tier === t)) || 'common'; gachaBurstFx(bt); } catch (e) {} } return true; };
V96.gachaState = function(){ const _go = $('#gachaGo'); const _gi = gachaGoInfo(); return { open: !!($('#gachaModal') && $('#gachaModal').classList.contains('open')), busy: G96.busy, revealed: G96.revealed, total: G96.results.length, cards: $$('#gachaReveal .v96-gcard').length, shown: $$('#gachaReveal .v96-gcard.on').length, beam: G96.beam, pity: Object.assign({}, D.game.gacha.pity), tickets: D.game.arcade.tickets || 0, gems: D.game.shop.gems, results: G96.results.map(r => ({ tier: r.tier, label: r.label })), has10: !!$('#gacha10'), hasRates: !!$('#v96GachaRates'), sel: G96.sel, goLabel: _gi.label, goDisabled: !!(_go && _go.disabled), selKeys: $$('#gachaModal .gacha-btns .cp-btn.sel').map(b => b.id), burst: !!$('#gachaBurst') }; };

/* ================================================================ 7) 팡팡 펫 패스 (시즌 패스 30단계) */
D.PASS_REWARDS = (function(){
  const out = [];
  for (let i = 1; i <= 30; i++) {
    const free = i % 5 === 0 ? { label: '뽑기권 +1', icon: 'ticket', act(){ D.game.arcade.tickets += 1; } } : i % 3 === 0 ? { label: '진화 사탕 +2', icon: 'candy', act(){ D.game.treats += 2; } } : { label: '코인 +80', icon: 'coin', act(){ D.game.coins += 80; } };
    const prem = i % 10 === 0 ? { label: '신화 알 (색 변종 확정!)', icon: 'egg', act(){ const pool = []; D.PET_KEYS.forEach(k => D.PET_COLOR_ORDER.forEach(c => { if (!D.variantOwned(k, c)) pool.push([k, c]); })); if (pool.length) { const [k, c] = pool[(Math.random() * pool.length) | 0]; D.grantPet(k, { color: c, allowDup: true }); } else D.game.evoGold = (D.game.evoGold || 0) + 2; } }
      : i % 5 === 0 ? { label: '황금 사탕 +1', icon: 'crown', act(){ D.game.evoGold = (D.game.evoGold || 0) + 1; } }
      : i % 2 === 0 ? { label: '오락실 티켓 +3', icon: 'arcade', act(){ D.game.shop.tickets += 3; } }
      : { label: '진화 사탕 +3', icon: 'candy', act(){ D.game.treats += 3; } };
    out.push({ tier: i, free, prem });
  }
  return out;
})();
V96.openPass = function(){
  const S = D.game.shop; const tier = S.passTier;
  const body = '<div class="v96-pass-top"><span>시즌 1 · 팡팡 펫 패스</span><b>Lv.' + tier + ' / 30</b><div class="v96-passbar"><i style="width:' + Math.min(100, (S.passXp % 100)) + '%"></i></div><small>오락실 플레이로 패스 XP 획득 · 다음 등급까지 ' + (100 - (S.passXp % 100)) + ' XP</small>' +
    (S.passPremium ? '<em class="prem-on">프리미엄 패스 활성화!</em>' : '<button type="button" class="v96-buy prem" data-v96-premium="1">' + i3('gem') + ' 299 보석으로 프리미엄 해금</button>') + '</div>' +
    '<div class="v96-passlist">' + D.PASS_REWARDS.map(r => {
      const unlocked = tier >= r.tier; const fk = 'f' + r.tier, pk = 'p' + r.tier;
      const fClaimed = S.passClaimed.includes(fk), pClaimed = S.passClaimed.includes(pk);
      return '<div class="v96-passrow' + (unlocked ? ' on' : '') + '"><span class="vpr-lv">' + r.tier + '</span>' +
        '<div class="vpr-rew free' + (fClaimed ? ' claimed' : '') + '"><i>' + i3(r.free.icon) + '</i><small>' + r.free.label + '</small><button type="button" data-pass-claim="' + fk + '"' + (!unlocked || fClaimed ? ' disabled' : '') + '>' + (fClaimed ? '받음' : '받기') + '</button></div>' +
        '<div class="vpr-rew prem' + (pClaimed ? ' claimed' : '') + '"><i>' + i3(r.prem.icon) + '</i><small>' + r.prem.label + '</small><button type="button" data-pass-claim="' + pk + '"' + (!unlocked || pClaimed || !S.passPremium ? ' disabled' : '') + '>' + (pClaimed ? '받음' : '받기') + '</button></div></div>';
    }).join('') + '</div>';
  const m = modal('v96PassModal', '팡팡 펫 패스', '시즌 1 · 30단계 보상 트랙 (가상 재화 전용)', body); openModal(m, 'pass');
};
V96.claimPass = function(key){
  const S = D.game.shop; const t = +String(key).slice(1); const r = D.PASS_REWARDS[t - 1]; if (!r) return { ok: false };
  if (S.passTier < t) return { ok: false, reason: 'locked' };
  if (S.passClaimed.includes(key)) return { ok: false, reason: 'done' };
  if (key[0] === 'p' && !S.passPremium) return { ok: false, reason: 'premium' };
  (key[0] === 'f' ? r.free : r.prem).act(); S.passClaimed.push(key); D.save(); UI.refreshHud && UI.refreshHud();
  V96.sfx('coin'); V96.confetti(document.body, 14); V96.openPass(); return { ok: true };
};
V96.buyPremiumPass = function(){
  const S = D.game.shop; if (S.passPremium) return { ok: false };
  if (S.gems < 299) { UI.toast('보석이 부족해요! (필요 299)', 'warn'); V96.sfx('err'); return { ok: false, reason: 'gems' }; }
  S.gems -= 299; S.passPremium = true; D.save(); UI.refreshHud && UI.refreshHud(); V96.sfx('fever'); V96.confetti(document.body, 40); V96.openPass(); return { ok: true };
};

/* ================================================================ 8) 7일 출석 보상 */
D.LOGIN_REWARDS = [
  { day: 1, ko: '코인 200', icon: 'coin', act(){ D.game.coins += 200; } },
  { day: 2, ko: '진화 사탕 +3', icon: 'candy', act(){ D.game.treats += 3; } },
  { day: 3, ko: '뽑기권 +2', icon: 'ticket', act(){ D.game.arcade.tickets += 2; } },
  { day: 4, ko: '오락실 티켓 +10', icon: 'ticket', act(){ D.game.shop.tickets += 10; } },
  { day: 5, ko: '보석 +80', icon: 'gem', act(){ D.game.shop.gems += 80; } },
  { day: 6, ko: '황금 진화 사탕 +1', icon: 'crown', act(){ D.game.evoGold = (D.game.evoGold || 0) + 1; } },
  { day: 7, ko: '신화 알 (확정 색 변종!)', icon: 'egg', act(){ const pool = []; D.PET_KEYS.forEach(k => D.PET_COLOR_ORDER.forEach(c => { if (!D.variantOwned(k, c)) pool.push([k, c]); })); if (pool.length) { const [k, c] = pool[(Math.random() * pool.length) | 0]; D.grantPet(k, { color: c, allowDup: true }); } else D.game.evoGold = (D.game.evoGold || 0) + 3; } }
];
function todayKey(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
V96.loginInfo = function(){
  const S = D.game.shop; const today = todayKey();
  const claimedToday = S.loginDate === today;
  return { day: S.loginDay || 0, claimedToday, claimable: !claimedToday && (S.loginDay || 0) < 7, today };
};
/* v50(#48770·#48782): 7일 출석 — 검정 테두리 박스 → 반투명 화이트 유리 카드 + 보유 3D 컬러 아이콘(DAY1~6 3×2, DAY7 와이드) */
const _LG_IMG = { 1: 'assets/icons/chibi/128/coin.png', 2: 'assets/icons/chibi/128/evo_candy.png', 3: 'assets/icons/chibi/128/gacha_ticket.png', 4: 'assets/icons/chibi/128/arcade_ticket.png', 5: 'assets/icons/chibi/128/gem.png', 6: 'assets/icons/chibi/128/gold_candy.png?v=169', 7: 'assets/icons/chibi/128/egg.png' };
V96.openLogin = function(){
  const S = D.game.shop; const li = V96.loginInfo();
  const body = '<div class="v96-login-top"><b>7일 연속 출석 보상</b><span>매일 1회 · 하루 1칸씩 열려요</span>' + (li.claimedToday ? '<em>오늘 보상 완료! 내일 또 오세요</em>' : '') + '</div>' +
    '<div class="v96-logingrid">' + D.LOGIN_REWARDS.map(r => {
      const done = r.day <= li.day; const isNext = r.day === li.day + 1 && li.claimable; const img = _LG_IMG[r.day] || '';
      const ico = '<i class="vld-ico">' + (img ? '<img src="' + img + '" alt="" loading="lazy">' : UI.icon(r.icon)) + '</i>';
      if (r.day === 7) {
        return '<div class="v96-loginday day7' + (done ? ' done' : isNext ? ' next' : '') + '">' + ico +
          '<div class="vld-txt"><b>DAY 7 · 신화 알!</b><span>' + r.ko + '</span>' + (done ? '<em>✓ 받음</em>' : isNext ? '<em>오늘 받을 수 있어요!</em>' : '<em>잠김</em>') + '</div>' +
          (isNext ? '<button type="button" data-v96-claim-login="1">받기!</button>' : (done ? '<em>✓</em>' : '')) + '</div>';
      }
      return '<div class="v96-loginday' + (done ? ' done' : isNext ? ' next' : '') + '">' + ico + '<b>DAY ' + r.day + '</b><span>' + r.ko + '</span>' + (done ? '<em>✓ 받음</em>' : isNext ? '<button type="button" data-v96-claim-login="1">받기!</button>' : '<em>잠김</em>') + '</div>';
    }).join('') + '</div>';
  const m = modal('v96LoginModal', '7일 출석', '매일 접속하고 보상을 받아요!', body); openModal(m, 'login');
};
V96.claimLogin = function(){
  const S = D.game.shop; const li = V96.loginInfo(); if (!li.claimable) return { ok: false, reason: li.claimedToday ? 'today' : 'done' };
  const r = D.LOGIN_REWARDS[li.day] || D.LOGIN_REWARDS[0]; r.act(); S.loginDay = li.day + 1; S.loginDate = li.today;
  if (S.loginDay >= 7) { S.loginDate = li.today; }
  D.save(); UI.refreshHud && UI.refreshHud(); V96.sfx('win'); V96.confetti(document.body, 30); V96.openLogin(); return { ok: true, day: S.loginDay, reward: r.ko };
};

/* ================================================================ 9) 스타터 번들 (가상 보석 전용 · 1회) */
V96.openStarter = function(){
  const S = D.game.shop;
  /* v50(#48794): 문서형 UI → 밝은 유리 히어로 배너 + 3D 보물상자 + 2×2+1 유리 칩(3D 컬러 아이콘) */
  const items = [
    ['assets/icons/chibi/128/coin.png', '코인 800', ''],
    ['assets/icons/chibi/128/evo_candy.png', '진화 사탕 5', ''],
    ['assets/icons/chibi/128/gacha_ticket.png', '뽑기권 3', ''],
    ['assets/icons/chibi/128/arcade_ticket.png', '오락실 티켓 15', ''],
    ['assets/icons/chibi/128/egg.png', '골드 색 변종 알 1', 'wide']
  ];
  const body = '<div class="v96-starter"><div class="vs-art"><i><img src="assets/artpack/milestones/forest_chest.webp" alt=""></i><b>스타터 번들</b><span>초보 모험가 한정 1회!</span></div>' +
    '<div class="vs-list">' + items.map(it => '<span class="' + it[2] + '"><img class="vs-ico" src="' + it[0] + '" alt="" loading="lazy">' + it[1] + '</span>').join('') + '</div>' +
    (S.starter ? '<em class="vs-done">구매 완료! 보상이 지급되었어요</em>' : '<button type="button" class="v96-buy starter" data-v96-buy-starter="1">' + UI.icon('gem') + ' 99 보석으로 구매 (가상)</button>') +
    '<small class="vs-note">가상 보석만 사용 · 실제 결제 없음</small></div>';
  const m = modal('v96StarterModal', '스타터 번들', '가상 재화 전용 상점 UI', body); openModal(m, 'starter');
};
V96.buyStarter = function(){
  const S = D.game.shop; if (S.starter) return { ok: false, reason: 'done' };
  if (S.gems < 99) { UI.toast('보석이 부족해요! (필요 99)', 'warn'); V96.sfx('err'); return { ok: false, reason: 'gems' }; }
  S.gems -= 99; S.starter = true;
  const g = D.game; g.coins += 800; g.treats += 5; g.arcade.tickets = (g.arcade.tickets || 0) + 3; S.tickets += 15;
  const pool = D.PET_KEYS.filter(k => !D.variantOwned(k, 'gold'));
  const k = pool.length ? pool[(Math.random() * pool.length) | 0] : D.PET_KEYS[0];
  let egg = ''; try { const e = D.grantPet(k, { color: 'gold', allowDup: true }); egg = '「' + D.PETS[k].ko + ' · 골드」'; } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud(); V96.sfx('fever'); V96.confetti(document.body, 40); V96.openStarter();
  UI.toast('스타터 번들 구매 완료! 골드 색 변종 ' + egg + ' 합류!', 'good');
  if (W.spawnPartyPets && D.app.mode === 'field') { try { W.spawnPartyPets(); } catch (e) {} }
  return { ok: true, egg };
};

/* ================================================================ 10) 모달 클릭 위임 */
document.addEventListener('click', (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const ex = t.closest('[data-ex-buy]'); if (ex) { V96.buyExchange(ex.getAttribute('data-ex-buy')); return; }
  const pc = t.closest('[data-pass-claim]'); if (pc) { const r = V96.claimPass(pc.getAttribute('data-pass-claim')); if (!r.ok) V96.sfx('err'); return; }
  const pm = t.closest('[data-v96-premium]'); if (pm) { V96.buyPremiumPass(); return; }
  const lg = t.closest('[data-v96-claim-login]'); if (lg) { V96.claimLogin(); return; }
  const bs = t.closest('[data-v96-buy-starter]'); if (bs) { V96.buyStarter(); return; }
  // v135 2단계: 옵션 4버튼은 선택만(차감 0) · 아래 큰 #gachaGo 실행 버튼만 실제 뽑기
  const g5 = t.closest('#gacha5'); if (g5) { e.stopImmediatePropagation(); if (G96.busy) { V96.skipGacha(); } else V96.gachaSelect('5'); return; }
  const g1 = t.closest('#gacha1'); if (g1) { e.stopImmediatePropagation(); if (G96.busy) { V96.skipGacha(); } else V96.gachaSelect('1'); return; }
  const g10 = t.closest('#gacha10'); if (g10) { e.stopImmediatePropagation(); if (G96.busy) { V96.skipGacha(); } else V96.gachaSelect('10'); return; }
  const gmb = t.closest('#gachaGem1'); if (gmb) { e.stopImmediatePropagation(); if (!G96.busy) V96.gachaSelect('gem'); return; }
  const ggo = t.closest('#gachaGo'); if (ggo) {
    e.stopImmediatePropagation(); if (G96.busy) return;
    const gi = gachaGoInfo();
    if (!gi.can) { UI.toast(gi.pay === 'gem' ? '보석이 부족해요!' : '뽑기권이 부족해요! 7일 출석·교환소·패스로 모아 보세요.', 'warn'); try { V96.sfx('err'); } catch (er) {} return; }
    try { V96.sfx('select'); } catch (er) {} V96.gachaGo(); return;
  }
  const sk = t.closest('#gachaSkip'); if (sk) { e.stopImmediatePropagation(); V96.skipGacha(); return; }
  if (t.closest('#gachaClose')) { clearInterval(G96.timer); G96.busy = false; G96.beam = null; const m = $('#gachaModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } return; }
}, true);
document.addEventListener('click', (e) => {
  const hm = e.target && e.target.closest && e.target.closest('#hmGacha'); if (hm) { setTimeout(() => { try { V96.openGacha(); } catch (er) {} }, 30); }
}, true);


/* 팡팡 러시! 전용 콤보 배지 (팝 텍스트 쌓임 방지) */
setInterval(() => {
  try {
    const ap = document.getElementById('arcadePlay'); const AR = W.arcade; if (!ap) return;
    let b = document.getElementById('rushComboBadge'); if (!b) { b = document.createElement('div'); b.id = 'rushComboBadge'; b.className = 'v96-rushcombo'; b.innerHTML = '<b>0</b><span>COMBO</span>'; ap.appendChild(b); }
    const on = AR && AR.active === 'rush' && AR.rush && AR.rush.combo >= 5 && !AR.rush.over;
    b.classList.toggle('on', !!on);
    if (on) { const n = b.querySelector('b'); if (n.textContent !== String(AR.rush.combo)) n.textContent = AR.rush.combo; }
  } catch (e) {}
}, 120);

/* ================================================================ 11) 상태/getter API */
V96.open = function(kind){
  if (kind === 'exchange') return V96.openExchange();
  if (kind === 'pass') return V96.openPass();
  if (kind === 'login') return V96.openLogin();
  if (kind === 'starter') return V96.openStarter();
  return false;
};
Object.assign(V96.api, {
  shopState(){ const S = D.game.shop; return { tickets: S.tickets, gems: S.gems, passXp: S.passXp, passTier: S.passTier, passPremium: S.passPremium, passClaimed: S.passClaimed.slice(), loginDay: S.loginDay, loginDate: S.loginDate, starter: S.starter, bought: Object.assign({}, S.bought), exchangeCount: S.exchangeCount, gachaTickets: D.game.arcade.tickets || 0, gachaPulls: (D.game.gacha && D.game.gacha.pulls) || 0, pity: Object.assign({}, (D.game.gacha && D.game.gacha.pity) || {}) }; },
  setShop(patch){ Object.assign(D.game.shop, patch || {}); if (patch && patch.gachaTickets != null) D.game.arcade.tickets = patch.gachaTickets; D.save(); return V96.api.shopState(); },
  exchangeItems(){ return D.EXCHANGE_ITEMS.map(i => ({ id: i.id, ko: i.ko, cost: i.cost, limit: i.limit })); },
  exchangeOpen(){ V96.openExchange(); return true; }, exchangeClose(){ const m = $('#v96ExchangeModal'); if (m) closeModal(m); return true; },
  exchangeBuy(id){ return V96.buyExchange(id); },
  passOpen(){ V96.openPass(); return true; }, passClose(){ const m = $('#v96PassModal'); if (m) closeModal(m); return true; },
  passClaim(k){ return V96.claimPass(k); }, passPremium(){ return V96.buyPremiumPass(); }, passState(){ const S = D.game.shop; return { open: !!($('#v96PassModal') && $('#v96PassModal').classList.contains('open')), tier: S.passTier, xp: S.passXp, premium: S.passPremium, claimed: S.passClaimed.slice(), rows: $$('#v96PassModal .v96-passrow').length, buttons: $$('#v96PassModal [data-pass-claim]:not([disabled])').length }; },
  loginOpen(){ V96.openLogin(); return true; }, loginClose(){ const m = $('#v96LoginModal'); if (m) closeModal(m); return true; },
  loginClaim(){ return V96.claimLogin(); }, loginState(){ return Object.assign(V96.loginInfo(), { open: !!($('#v96LoginModal') && $('#v96LoginModal').classList.contains('open')), days: $$('#v96LoginModal .v96-loginday').length }); },
  starterOpen(){ V96.openStarter(); return true; }, starterClose(){ const m = $('#v96StarterModal'); if (m) closeModal(m); return true; },
  starterBuy(){ return V96.buyStarter(); }, starterState(){ return { open: !!($('#v96StarterModal') && $('#v96StarterModal').classList.contains('open')), bought: D.game.shop.starter, gems: D.game.shop.gems }; },
  gachaOpen(){ V96.openGacha(); return true; }, gachaClose(){ V96.skipGacha(); const m = $('#gachaModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } return true; },
  gachaPull(n, pay){ return V96.gachaPull(n, pay); }, gachaSkip(){ return V96.skipGacha(); }, gachaState(){ return V96.gachaState(); },
  gachaSelect(k){ return V96.gachaSelect(k); }, gachaGo(){ return V96.gachaGo(); }
});

})(window.CPL);
