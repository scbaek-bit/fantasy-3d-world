/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.6 — 그랜드 도감 (144 색 변종 · 캐릭터/스킨 · 장비 · 가구 멀티탭) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

UI.codexTab = UI.codexTab || 'pets';
UI.codexVar = UI.codexVar || null;

/* v72(#53136): 색 변종 마일스톤 보상 — 가로 1줄 프로그레스 바 6개 원형 노드 + 🌈 ×N 컴팩트 칩 */
const CXMS_STEPS = [24, 48, 72, 96, 120, 144];
const CXMS_REWARD = { 24: '진화 사탕 ×3', 48: '오락실 티켓 ×10', 72: '진화 사탕 ×8', 96: '오락실 티켓 ×20', 120: '보석 ×15', 144: '진화 사탕 ×30 + 보석 ×30' };
function cxmsClaimed(){ const g = D.game; return ((g && g.flags && g.flags.variantMsClaimed) || {}); }
function cxmsGrant(v){
  const g = D.game; let got = '';
  if (v === 24) { g.treats = (g.treats || 0) + 3; got = CXMS_REWARD[24]; }
  else if (v === 48) { g.arcade.tickets = (g.arcade.tickets || 0) + 10; got = CXMS_REWARD[48]; }
  else if (v === 72) { g.treats = (g.treats || 0) + 8; got = CXMS_REWARD[72]; }
  else if (v === 96) { g.arcade.tickets = (g.arcade.tickets || 0) + 20; got = CXMS_REWARD[96]; }
  else if (v === 120) { g.shop = g.shop || {}; g.shop.gems = (g.shop.gems || 0) + 15; got = CXMS_REWARD[120]; }
  else if (v === 144) { g.treats = (g.treats || 0) + 30; g.shop = g.shop || {}; g.shop.gems = (g.shop.gems || 0) + 30; got = CXMS_REWARD[144]; }
  return got;
}
function cxmsClick(e){
  const node = e.target && e.target.closest ? e.target.closest('[data-cx-ms]') : null;
  if (node) {
    const v = +node.getAttribute('data-cx-ms'); const vc = D.variantCount(); const rw = CXMS_REWARD[v] || '보상';
    if (!(vc >= v)) { try { V96.sfx('select'); } catch (er) {} UI.toast('변종 ' + v + '/144 달성 보상 · ' + rw + ' (현재 ' + vc + '/144)', 'good'); return; }
    const g = D.game; g.flags = g.flags || {}; g.flags.variantMsClaimed = g.flags.variantMsClaimed || {};
    if (g.flags.variantMsClaimed[v]) { UI.toast('변종 ' + v + ' 보상은 이미 받았어요 · ' + rw, 'good'); return; }
    const got = cxmsGrant(v); g.flags.variantMsClaimed[v] = true; D.save();
    try { V96.sfx('fever'); V96.confetti && V96.confetti(document.body, 20); } catch (er) {}
    try { UI.refreshHud && UI.refreshHud(); } catch (er) {}
    UI.toast('변종 ' + v + ' 보상 수령! ' + got, 'good'); UI.renderCodex(); return;
  }
  if (e.target && e.target.closest && e.target.closest('#cxmsRainbow')) {
    const rm = D.rainbowMasterCount();
    try { V96.sfx('select'); } catch (er) {}
    UI.toast('🌈 레인보우 마스터 ×' + rm + ' · 한 펫의 6색 변종을 모두 모으면 완성!', 'good'); return;
  }
}

/* 사용 클래스/스킨 기록 (캐릭터/스킨 도감 진행) */
const _setHeroClass = W.setHeroClass;
if (_setHeroClass) W.setHeroClass = function(cls){ const r = _setHeroClass.apply(this, arguments); try { const g = D.game; g.hero.used = g.hero.used || {}; g.hero.used[cls] = 1; g.hero.tintsUsed = g.hero.tintsUsed || {}; g.hero.tintsUsed[(g.hero.tint | 0) % D.HERO_TINTS.length] = 1; D.save(); } catch (e) {} return r; };

function ensureCodexUi(){
  const m = $('#codexModal'); if (!m) return;
  const sheet = m.querySelector('.v9-sheet'); if (!sheet) return;
  let tabs = $('#codexTabs');
  if (!tabs) {
    tabs = document.createElement('div'); tabs.id = 'codexTabs'; tabs.className = 'v96-cxtabs';
    const ms = $('#codexMilestones'); if (ms && ms.parentNode) ms.parentNode.insertBefore(tabs, ms); else sheet.appendChild(tabs);
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-cx-tab]'); if (!b) return; UI.codexTab = b.getAttribute('data-cx-tab'); try { V96.sfx('select'); } catch (er) {} UI.renderCodex(); });
  }
  const msEl = $('#codexMilestones');
  if (msEl && !msEl._cxmsBound) { msEl._cxmsBound = true; msEl.addEventListener('click', cxmsClick); }
  let vsel = $('#codexVarRow');
  return tabs;
}
function ownedVariantColors(key){ return D.petColorsOwned(key); }
function pipsHtml(key){
  const own = ownedVariantColors(key);
  return '<span class="cx-pips">' + D.PET_COLORS.map(c => {
    const on = own.has(c.id);
    return '<i class="cx-pip' + (on ? ' on' : '') + '" data-c="' + c.id + '" style="--pc:' + c.hex + '" title="' + c.ko + '"></i>';
  }).join('') + '</span>';
}
function petCard(k, i){
  const g = D.game; const def = D.PETS[k]; const own = g.captured.filter(c => c.key === k);
  const has = own.length > 0; const rar = D.RARITY[def.rarity]; const url = W.portrait(k);
  const rarOwn = own.length; const best = own.slice().sort((a, b) => D.petTierIdx(b) - D.petTierIdx(a))[0];
  const tier = best ? D.petTier(best) : null; const col = best ? D.PET_COLOR_BY_ID[D.normColor(best.color)] : null;
  const rainbow = rarOwn >= D.PET_COLORS.length;
  if (has) {
    return '<button type="button" class="cx-cell has r-' + def.rarity + (UI.codexSel === k ? ' sel' : '') + (rainbow ? ' rainbow' : '') + '" data-key="' + k + '">' +
      '<span class="cx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="cx-pic"><img src="' + url + '" alt="' + esc(def.ko) + '" style="' + (col && col.tint != null ? 'filter:hue-rotate(0) saturate(1.25)' : '') + '"><i class="cx-aura" style="background:' + (col ? col.hex : rar.color) + '"></i></span>' +
      '<span class="cx-rar" style="color:' + rar.color + '">' + rar.ko + '</span>' +
      '<span class="cx-name">' + esc(def.ko) + (rainbow ? ' 🌈' : '') + '</span>' +
      pipsHtml(k) +
      '<span class="cx-meta">Lv.' + best.lvl + ' · ' + tier.ko + ' · ' + rarOwn + '/6</span>' +
      '</button>';
  }
  return '<button type="button" class="cx-cell locked' + (UI.codexSel === k ? ' sel' : '') + '" data-key="' + k + '">' +
    '<span class="cx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
    '<span class="cx-pic"><img class="sil" src="' + url + '" alt="미발견 실루엣"></span>' +
    '<span class="cx-name">???</span>' + pipsHtml(k) +
    '<span class="cx-meta hint">' + esc(def.hint) + '</span>' +
    '<i class="cx-lock">' + UI.ICON.lock + '</i>' +
    '</button>';
}
function petDetail(k){
  const g = D.game; const def = D.PETS[k]; const rar = D.RARITY[def.rarity]; const el = D.ELEM[def.elem]; const url = W.portrait(k);
  const own = g.captured.filter(c => c.key === k);
  if (!own.length) {
    return '<div class="cd-hero locked"><img class="sil" src="' + url + '" alt="미발견 실루엣"><div class="cd-hero-info"><b>???</b><span class="cd-rar">아직 만나지 못한 친구</span><span class="cd-elem">' + def.role + ' · ' + el.ko + ' 속성</span></div></div>' +
      '<div class="cd-hint big">' + UI.ICON.lock + ' 획득 힌트<br><b>' + esc(def.hint) + '</b></div>' +
      '<div class="cd-sub">색 변종 알 · 보물 뽑기 · 오락실 클리어로 이 친구의 6가지 색을 모두 모아 보세요!</div>';
  }
  const ent = own.find(c => c.uid === UI.codexVar) || own.slice().sort((a, b) => D.petTierIdx(b) - D.petTierIdx(a))[0];
  const col = D.PET_COLOR_BY_ID[D.normColor(ent.color)]; const tier = D.petTier(ent); const au = D.AURA[ent.aura || 'none'];
  const need = D.xpNeed(ent.lvl); const isLeader = g.party[0] === ent.uid; const inParty = g.party.includes(ent.uid);
  const ownColors = ownedVariantColors(k);
  const varChips = D.PET_COLORS.map(c => { const has = ownColors.has(c.id); const e2 = own.find(x => D.normColor(x.color) === c.id); return '<button type="button" class="cd-var' + (has ? ' has' : '') + (has && e2 && e2.uid === ent.uid ? ' on' : '') + '" data-cd-var="' + (has && e2 ? e2.uid : '') + '" data-color="' + c.id + '" style="--vc:' + c.hex + '"' + (has ? '' : ' disabled') + '><i></i><span>' + c.ko + '</span></button>'; }).join('');
  return '<div class="cd-hero"><img src="' + url + '" alt="' + esc(def.ko) + '"><div class="cd-hero-info"><b>' + esc(def.ko) + ' <em style="font-style:normal;font-size:12px;color:' + col.hex + '">· ' + col.ko + '</em></b><span class="cd-rar" style="color:' + rar.color + '">' + rar.ko + ' · ' + esc(def.role) + '</span><span class="cd-elem" style="color:' + el.hex + '">' + el.ko + ' 속성 · ' + tier.ko + ' ' + tier.scale.toFixed(2) + '×</span></div></div>' +
    '<div class="cd-vars"><span class="cd-vtitle">색 변종 ' + ownColors.size + '/6' + (ownColors.size >= 6 ? ' · 🌈 레인보우 마스터!' : '') + '</span><div class="cd-vrow">' + varChips + '</div></div>' +
    '<div class="cd-row"><span>레벨</span><b>Lv.' + ent.lvl + '</b></div><div class="cd-xp"><i style="width:' + Math.min(100, Math.round(ent.xp / need * 100)) + '%"></i></div><div class="cd-sub">XP ' + ent.xp + ' / ' + need + '</div>' +
    '<div class="cd-row"><span>크기 티어</span><b style="color:' + tier.color + '">' + tier.ko + ' · ' + tier.scale + '×</b></div>' +
    '<div class="cd-row"><span>색 패시브</span><b>' + esc(col.bonus) + '</b></div>' +
    '<div class="cd-sub">' + esc(col.bias) + '</div>' +
    '<div class="cd-row"><span>오라 등급</span><b style="color:' + au.hex + '">' + au.ko + ' (Tier ' + au.tier + ')</b></div>' +
    '<div class="cd-row"><span>체력 / 공격 / 속도</span><b>' + D.petMaxHp(ent) + ' / ' + D.petAtk(ent) + ' / ' + D.petSpeed(ent) + '</b></div>' +
    '<div class="cd-hint">' + esc(tier.desc) + '</div>' +
    '<div class="cd-btns"><button type="button" class="cd-btn' + (isLeader ? ' on' : '') + '" id="cdLeader">' + UI.icon('star') + (isLeader ? '대표 펫' : '대표 펫 지정') + '</button>' +
    '<button type="button" class="cd-btn' + (inParty ? ' on' : '') + '" id="cdParty">' + UI.icon('paw') + (inParty ? '파티 편성됨' : '파티 편성') + '</button>' +
    '<button type="button" class="cd-btn" id="cdTreat"' + (g.treats <= 0 ? ' disabled' : '') + '>' + UI.icon('candy') + '진화 사탕 · ' + g.treats + '</button>' +
    ((g.evoGold || 0) > 0 ? '<button type="button" class="cd-btn gold" id="cdGoldTreat">' + UI.icon('crown') + '황금 진화 사탕 · ' + g.evoGold + '</button>' : '') + '</div>';
}
/* v52(?v=54): 도감 3탭 아이콘 — 단색 선 SVG 금지 → 실제 게임 3D 컬러 썸네일(영웅·장비·가구) 사용 */
const _V52_CLS_ART = { knight: 'assets/brand/starter-knight.webp', mage: 'assets/brand/starter-mage.webp', ranger: 'assets/brand/starter-ranger.webp', barbarian: 'assets/artpack/survival-aqua/typhoon_axes.webp', rogue: 'assets/artpack/survival-aqua/dagger.webp', paladin: 'assets/artpack/survival-aqua/celestial_sword.webp', ninja: 'assets/artpack/survival-aqua/thousand_daggers.webp', witch: 'assets/artpack/survival-aqua/hellfire_meteor.webp', blackknight: 'assets/artpack/survival-aqua/sword.webp', vampire: 'assets/artpack/survival-aqua/gauntlet.webp', druid: 'assets/artpack/survival-aqua/starlight_bow.webp', cleric: 'assets/artpack/survival-aqua/sanctuary_barrier.webp' };
/* 기본 5클래스만 3D 영웅 썸네일이 정확히 구워져 있음 — v96 추가 7클래스는 기사 썸네일로 폴백되므로 컬러 아트 사용 */
const _V52_3D_OK = { knight: 1, barbarian: 1, mage: 1, rogue: 1, ranger: 1 };
function _v52ClsImg(k){ if (_V52_3D_OK[k]) { try { const t = W.assetThumb ? W.assetThumb('gear:' + k) : ''; if (t) return t; } catch (e) {} } return _V52_CLS_ART[k] || ''; }
function _v52EqImg(e){ try { const t = W.assetThumb ? W.assetThumb('eq:' + e.id) : ''; if (t) return t; } catch (er) {} return ''; }
function _v52FurnImg(f){ try { const t = W.assetThumb ? W.assetThumb('furn:' + f.id) : ''; if (t) return t; } catch (er) {} return ''; }
function charsTab(){
  const g = D.game; const used = (g.hero && g.hero.used) || {}; const cur = (g.hero || {}).cls || 'knight';
  const usedTints = (g.hero && g.hero.tintsUsed) || {};
  const clsCount = D.HERO_ORDER.filter(k => used[k]).length;
  const skinCount = D.HERO_ORDER.reduce((n, k) => n + (used[k] ? D.HERO_TINTS.filter((_, i) => usedTints[i]).length : 0), 0) || Object.keys(usedTints).length;
  const _charBanner = '<div class="v96-cxprogress"><b>캐릭터 ' + clsCount + '/' + D.HERO_ORDER.length + ' · 스킨 ' + Math.min(D.HERO_ORDER.length * D.HERO_TINTS.length, skinCount) + '/' + (D.HERO_ORDER.length * D.HERO_TINTS.length) + '</b><span>캐릭터 선택에서 클래스와 의상 색(스킨)을 바꿔 보세요!</span></div>';
  return _charBanner + '<div class="v96-cxgrid chars">' + D.HERO_ORDER.map(k => {
    const c = D.HERO_CLASSES[k]; const isCur = k === cur; const has = !!used[k];
    const _ci = _v52ClsImg(k); const _skN = has ? D.HERO_TINTS.filter((_, i) => usedTints[i]).length : 0;
    return '<div class="v96-charcard' + (isCur ? ' on' : '') + (has ? ' has' : '') + '"><span class="vc-ico"><img src="' + _ci + '" alt="' + esc(c.ko) + '"></span><b>' + esc(c.ko) + '</b><small>' + esc(c.role.split(' · ')[0]) + '</small><span class="vc-pips" aria-label="스킨 ' + _skN + '/' + D.HERO_TINTS.length + '">' + D.HERO_TINTS.map((t, i) => '<i class="' + (has && usedTints[i] ? 'on' : '') + '" style="background:' + (t.hex != null ? '#' + t.hex.toString(16).padStart(6, '0') : '#fff') + '"></i>').join('') + '</span>' + (isCur ? '<em>사용 중</em>' : has ? '<em>경험함</em>' : '') + '</div>';
  }).join('') + '</div>';
}
function rarKo(r){ return ({ common: '커먼', rare: '레어', epic: '에픽', legend: '전설' })[r] || String(r || '').toUpperCase(); }
function gearTab(){
  const g = D.game; const cls = (g.hero || {}).cls || 'knight'; const eq = (g.hero && g.hero.equip) || {};
  const list = D.EQUIPS || []; const ownedN = list.filter(e => e.cost === 0 || (g.hero.owned && g.hero.owned[e.id])).length;
  return '<div class="v96-cxprogress"><b>장비 ' + ownedN + '/' + list.length + '</b><span>전설 장비는 경품 교환소에서도 교환할 수 있어요!</span></div><div class="v96-cxgrid gear">' + list.map(e => {
    const own = e.cost === 0 || (g.hero.owned && g.hero.owned[e.id]); const cur = cls === e.cls; const on = eq[e.slot] === e.id;
    const _gi = _v52EqImg(e);
    return '<div class="v96-gearcard r-' + e.rarity + (own ? ' has' : '') + (cur ? ' curclass' : '') + (on ? ' on' : '') + '"><span class="vg-ico">' + (_gi ? '<img src="' + _gi + '" alt="' + esc(e.ko) + '">' : '<span class="vg-eq">' + (e.slot === 'shield' ? '🛡️' : '⚔️') + '</span>') + '</span><b>' + esc(e.ko) + '</b><small>' + esc((D.HERO_CLASSES[e.cls] || {}).ko || e.cls) + ' · ' + esc(rarKo(e.rarity)) + '</small>' + (on ? '<em>장착 중</em>' : own ? '<em>보유</em>' : '<em>미보유</em>') + '</div>';
  }).join('') + '</div>';
}
function furnTab(){
  const g = D.game; const list = D.FURNITURE || []; const ownedN = list.filter(f => g.furniture && g.furniture[f.id] && g.furniture[f.id].n > 0).length;
  return '<div class="v96-cxprogress"><b>가구 ' + ownedN + '/' + list.length + '</b><span>카페에 놓으면 매력도가 올라가요!</span></div><div class="v96-cxgrid furn">' + list.map(f => {
    const own = g.furniture && g.furniture[f.id] && g.furniture[f.id].n > 0; const placed = Object.values(g.furnSlots || {}).includes(f.id);
    const _fi = _v52FurnImg(f);
    return '<div class="v96-furncard' + (own ? ' has' : '') + (placed ? ' on' : '') + '"><span class="vf-ico">' + (_fi ? '<img src="' + _fi + '" alt="' + esc(f.ko) + '">' : '<span class="vf-eq">🪑</span>') + '</span><b>' + esc(f.ko) + '</b><small>매력 +' + f.charm + (f.limited ? ' · 한정' : '') + '</small>' + (placed ? '<em>배치됨</em>' : own ? '<em>보유</em>' : '<em>미보유</em>') + '</div>';
  }).join('') + '</div>';
}

UI.renderCodex = function(){
  ensureCodexUi();
  const g = D.game; const tab = UI.codexTab || 'pets';
  const gradN = listLen('gear'), furnN = listLen('furn');
  const used = (g.hero && g.hero.used) || {}; const clsN = D.HERO_ORDER.filter(k => used[k]).length;
  const tabsEl = $('#codexTabs');
  if (tabsEl) tabsEl.innerHTML = [
    ['pets', '펫', D.variantCount() + '/' + D.PET_VARIANT_TOTAL],
    ['chars', '캐릭터/스킨', clsN + '/' + D.HERO_ORDER.length],
    ['gear', '장비', gradN],
    ['furn', '가구', furnN]
  ].map(([id, ko, prog]) => '<button type="button" class="v96-cxtab' + (tab === id ? ' on' : '') + '" data-cx-tab="' + id + '"><b>' + ko + '</b><span>' + prog + '</span></button>').join('');
  const sub = $('#codexSub');
  if (sub) sub.textContent = tab === 'pets' ? ('색 변종 ' + D.variantCount() + ' / ' + D.PET_VARIANT_TOTAL + ' · 기본 도감 ' + D.codexCount() + '/24') : tab === 'chars' ? ('클래스 ' + clsN + '/' + D.HERO_ORDER.length + ' · 스킨 ' + (D.HERO_ORDER.length * D.HERO_TINTS.length) + '종') : tab === 'gear' ? ('장비 ' + gradN) : ('가구 ' + furnN);
  const ms = $('#codexMilestones');
  if (ms) {
    /* v72(#53136): 세로 7줄 보상 알약 제거 → 가로 1줄 프로그레스 바(6개 원형 노드 24·48·72·96·120·144) + 우측 🌈 ×N 컴팩트 칩 */
    ms.className = 'codex-milestones' + (tab === 'pets' ? ' cxms-one' : '');
    if (tab === 'pets') {
      const vc = D.variantCount(); const RM = D.rainbowMasterCount(); const claimed = cxmsClaimed();
      const pct = Math.max(0, Math.min(100, vc / 144 * 100));
      const nextStep = CXMS_STEPS.find(s => vc < s);
      ms.innerHTML = '<div class="cxms-bar">' +
        '<div class="cxms-track" role="group" aria-label="색 변종 마일스톤"><div class="cxms-rail">' +
        '<i class="cxms-fill" style="width:' + pct.toFixed(1) + '%"></i>' +
        CXMS_STEPS.map(function(v){ var on = vc >= v; var next = v === nextStep; var got = !!claimed[v];
          return '<button type="button" class="ms-item cxms-node' + (on ? ' on' : '') + (next ? ' next' : '') + (got ? ' got' : '') + '" data-cx-ms="' + v + '" style="left:' + (v / 144 * 100).toFixed(2) + '%" aria-label="변종 ' + v + ' 보상 ' + (got ? '수령 완료' : on ? '수령 가능' : '잠금') + '">' + v + '</button>'; }).join('') +
        '</div></div>' +
        '<button type="button" class="cxms-rainbow' + (RM >= 1 ? ' on' : '') + '" id="cxmsRainbow" aria-label="레인보우 마스터 ' + RM + '">🌈 ×' + RM + '</button>' +
        '</div>';
    } else ms.innerHTML = '';
  }
  const grid = $('#codexGrid'); const det = $('#codexDetail');
  if (tab === 'pets') {
    grid.className = 'codex-grid';
    grid.innerHTML = D.PET_KEYS.map((k, i) => petCard(k, i)).join('');
    if (!UI.codexSel || !D.PETS[UI.codexSel]) UI.codexSel = D.PET_KEYS[0];
    if (det) { det.className = 'codex-detail'; det.innerHTML = petDetail(UI.codexSel); det.style.display = ''; }
    if (grid) grid.style.display = '';
  } else {
    grid.className = 'codex-grid v96-wide';
    grid.innerHTML = tab === 'chars' ? charsTab() : tab === 'gear' ? gearTab() : furnTab();
    grid.style.display = '';
    if (det) { det.style.display = 'none'; det.innerHTML = ''; }
  }
};
function listLen(tab){
  if (tab === 'gear') { const g = D.game; return (D.EQUIPS || []).filter(e => e.cost === 0 || (g.hero.owned && g.hero.owned[e.id])).length + '/' + (D.EQUIPS || []).length; }
  if (tab === 'furn') { const g = D.game; const l = D.FURNITURE || []; return l.filter(f => g.furniture && g.furniture[f.id] && g.furniture[f.id].n > 0).length + '/' + l.length; }
  return '';
}
/* 변종 선택 클릭 (캡처로 기존 핸들러보다 먼저) */
document.addEventListener('click', (e) => {
  const v = e.target.closest && e.target.closest('[data-cd-var]'); if (!v) return;
  const uid = +v.getAttribute('data-cd-var'); if (!uid) return;
  UI.codexVar = uid; try { V96.sfx('select'); } catch (er) {} UI.renderCodex();
}, true);
/* 도감 열 때 탭 기본값 */
const _openCodex = UI.openCodex;
UI.openCodex = function(sel){ if (sel) UI.codexTab = 'pets'; return _openCodex.apply(this, arguments); };

V96.api = V96.api || {};
Object.assign(V96.api, {
  codexState(){ return { open: !!($('#codexModal') && $('#codexModal').classList.contains('open')), tab: UI.codexTab, tabs: $$('#codexTabs .v96-cxtab').map(x => x.textContent), cells: $$('#codexGrid .cx-cell').length, pips: $$('#codexGrid .cx-pip').length, pipsOn: $$('#codexGrid .cx-pip.on').length, wide: !!$('#codexGrid.v96-wide'), sub: ($('#codexSub') || {}).textContent || '', detail: ($('#codexDetail') || {}).textContent ? ($('#codexDetail').textContent.slice(0, 400)) : '', varChips: $$('#codexDetail .cd-var').length, chars: $$('.v96-charcard').length, gears: $$('.v96-gearcard').length, furn: $$('.v96-furncard').length, cardImgs: $$('#codexGrid .v96-charcard img, #codexGrid .v96-gearcard img, #codexGrid .v96-furncard img').length, cardImgsOk: $$('#codexGrid .v96-charcard img, #codexGrid .v96-gearcard img, #codexGrid .v96-furncard img').filter(im => im.complete && im.naturalWidth > 0).length, svgLeft: $$('#codexGrid .v96-charcard svg, #codexGrid .v96-gearcard svg, #codexGrid .v96-furncard svg').length }; },
  codexTab(t){ UI.codexTab = t || 'pets'; UI.renderCodex(); return V96.api.codexState(); },
  codexDetail(key, uid){ if (key) UI.codexSel = key; if (uid) UI.codexVar = uid; UI.renderCodex(); return V96.api.codexState(); }
});
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
