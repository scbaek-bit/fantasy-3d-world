/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 그랜드 도감 (180 색 변종 · 캐릭터/스킨 · 장비 · 가구 멀티탭) */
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
/* v109: 공룡 펫 6종(기본 도감 30종 × 6색 = 180) 반영 — 눈금 30·60·90·120·150·180 통일 */
const CXMS_STEPS = [30, 60, 90, 120, 150, 180];
const CXMS_REWARD = { 30: '진화 사탕 ×3', 60: '오락실 티켓 ×10', 90: '진화 사탕 ×8', 120: '오락실 티켓 ×20', 150: '보석 ×15', 180: '진화 사탕 ×30 + 보석 ×30' };
function cxmsClaimed(){ const g = D.game; return ((g && g.flags && g.flags.variantMsClaimed) || {}); }
function cxmsGrant(v){
  const g = D.game; let got = '';
  if (v === 30) { g.treats = (g.treats || 0) + 3; got = CXMS_REWARD[30]; }
  else if (v === 60) { g.arcade.tickets = (g.arcade.tickets || 0) + 10; got = CXMS_REWARD[60]; }
  else if (v === 90) { g.treats = (g.treats || 0) + 8; got = CXMS_REWARD[90]; }
  else if (v === 120) { g.arcade.tickets = (g.arcade.tickets || 0) + 20; got = CXMS_REWARD[120]; }
  else if (v === 150) { g.shop = g.shop || {}; g.shop.gems = (g.shop.gems || 0) + 15; got = CXMS_REWARD[150]; }
  else if (v === 180) { g.treats = (g.treats || 0) + 30; g.shop = g.shop || {}; g.shop.gems = (g.shop.gems || 0) + 30; got = CXMS_REWARD[180]; }
  return got;
}
function cxmsClick(e){
  const node = e.target && e.target.closest ? e.target.closest('[data-cx-ms]') : null;
  if (node) {
    const v = +node.getAttribute('data-cx-ms'); const vc = D.variantCount(); const rw = CXMS_REWARD[v] || '보상'; const vt = D.PET_VARIANT_TOTAL || 180;
    if (!(vc >= v)) { try { V96.sfx('select'); } catch (er) {} UI.toast('변종 ' + v + '/' + vt + ' 달성 보상 · ' + rw + ' (현재 ' + vc + '/' + vt + ')', 'good'); return; }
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
  const has = own.length > 0; const rar = D.RARITY[def.rarity]; const url = _cxPetSrc(k), pfb = _cxPetFb(k);
  const rarOwn = own.length; const best = own.slice().sort((a, b) => D.petTierIdx(b) - D.petTierIdx(a))[0];
  const bestInParty = !!best && (g.party || []).includes(best.uid); const bestIsLeader = !!best && g.party[0] === best.uid;
  const tier = best ? D.petTier(best) : null; const col = best ? D.PET_COLOR_BY_ID[D.normColor(best.color)] : null;
  const rainbow = rarOwn >= D.PET_COLORS.length;
  if (has) {
    return '<button type="button" class="cx-cell has r-' + def.rarity + (UI.codexSel === k ? ' sel' : '') + (bestInParty ? ' inparty' : '') + (rainbow ? ' rainbow' : '') + '" data-key="' + k + '">' +
      '<span class="cx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="cx-pic">' + _cxImg(url, pfb, def.ko, '', (col && col.tint != null ? 'filter:hue-rotate(0) saturate(1.25)' : '')) + '<i class="cx-aura" style="background:' + (col ? col.hex : rar.color) + '"></i></span>' +
      '<span class="cx-rar" style="color:' + rar.color + '">' + rar.ko + '</span>' +
      '<span class="cx-name">' + esc(def.ko) + (rainbow ? ' 🌈' : '') + '</span>' +
      pipsHtml(k) +
      '<span class="cx-meta">Lv.' + best.lvl + ' · ' + tier.ko + ' · ' + rarOwn + '/6' + (bestIsLeader ? ' · 대표' : bestInParty ? ' · 동행' : '') + '</span>' +
      '</button>';
  }
  return '<button type="button" class="cx-cell locked' + (UI.codexSel === k ? ' sel' : '') + '" data-key="' + k + '">' +
    '<span class="cx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
    '<span class="cx-pic">' + _cxImg(url, pfb, '미발견 실루엣', 'sil') + '</span>' +
    '<span class="cx-name">???</span>' + pipsHtml(k) +
    '<span class="cx-meta hint">' + esc(def.hint) + '</span>' +
    '<i class="cx-lock">' + UI.ICON.lock + '</i>' +
    '</button>';
}
function petDetail(k){
  const g = D.game; const def = D.PETS[k]; const rar = D.RARITY[def.rarity]; const el = D.ELEM[def.elem]; const url = _cxPetSrc(k), pfb = _cxPetFb(k);
  const own = g.captured.filter(c => c.key === k);
  if (!own.length) {
    return '<div class="cd-hero locked">' + _cxImg(url, pfb, '미발견 실루엣', 'sil') + '<div class="cd-hero-info"><b>???</b><span class="cd-rar">아직 만나지 못한 친구</span><span class="cd-elem">' + def.role + ' · ' + el.ko + ' 속성</span></div></div>' +
      '<div class="cd-hint big">' + UI.ICON.lock + ' 획득 힌트<br><b>' + esc(def.hint) + '</b></div>' +
      '<div class="cd-sub">색 변종 알 · 보물 뽑기 · 오락실 클리어로 이 친구의 6가지 색을 모두 모아 보세요!</div>';
  }
  const ent = own.find(c => c.uid === UI.codexVar) || own.slice().sort((a, b) => D.petTierIdx(b) - D.petTierIdx(a))[0];
  const col = D.PET_COLOR_BY_ID[D.normColor(ent.color)]; const tier = D.petTier(ent); const au = D.AURA[ent.aura || 'none'];
  const need = D.xpNeed(ent.lvl); const isLeader = g.party[0] === ent.uid; const inParty = g.party.includes(ent.uid);
  const ownColors = ownedVariantColors(k);
  const varChips = D.PET_COLORS.map(c => { const has = ownColors.has(c.id); const e2 = own.find(x => D.normColor(x.color) === c.id); return '<button type="button" class="cd-var' + (has ? ' has' : '') + (has && e2 && e2.uid === ent.uid ? ' on' : '') + '" data-cd-var="' + (has && e2 ? e2.uid : '') + '" data-color="' + c.id + '" style="--vc:' + c.hex + '"' + (has ? '' : ' disabled') + '><i></i><span>' + c.ko + '</span></button>'; }).join('');
  return '<div class="cd-hero">' + _cxImg(url, pfb, def.ko) + '<div class="cd-hero-info"><b>' + esc(def.ko) + ' <em style="font-style:normal;font-size:12px;color:' + col.hex + '">· ' + col.ko + '</em></b><span class="cd-rar" style="color:' + rar.color + '">' + rar.ko + ' · ' + esc(def.role) + '</span><span class="cd-elem" style="color:' + el.hex + '">' + el.ko + ' 속성 · ' + tier.ko + ' ' + tier.scale.toFixed(2) + '×</span></div></div>' +
    '<div class="cd-vars"><span class="cd-vtitle">색 변종 ' + ownColors.size + '/6' + (ownColors.size >= 6 ? ' · 🌈 레인보우 마스터!' : '') + '</span><div class="cd-vrow">' + varChips + '</div></div>' +
    '<div class="cd-row"><span>레벨</span><b>Lv.' + ent.lvl + '</b></div><div class="cd-xp"><i style="width:' + Math.min(100, Math.round(ent.xp / need * 100)) + '%"></i></div><div class="cd-sub">XP ' + ent.xp + ' / ' + need + '</div>' +
    '<div class="cd-row"><span>크기 티어</span><b style="color:' + tier.color + '">' + tier.ko + ' · ' + tier.scale + '×</b></div>' +
    '<div class="cd-row"><span>색 패시브</span><b>' + esc(col.bonus) + '</b></div>' +
    '<div class="cd-sub">' + esc(col.bias) + '</div>' +
    '<div class="cd-row"><span>오라 등급</span><b style="color:' + au.hex + '">' + au.ko + ' (Tier ' + au.tier + ')</b></div>' +
    '<div class="cd-stats" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' +
      '<div class="cd-stat atk" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">ATK</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + D.petAtk(ent) + '</b></div>' +
      '<div class="cd-stat hp" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">HP</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + D.petMaxHp(ent) + '</b></div>' +
      '<div class="cd-stat spd" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">SPD</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + (UI.fmtSpd ? UI.fmtSpd(D.petSpeed(ent)) : D.petSpeed(ent)) + '</b></div>' +
    '</div>' +
    '<div class="cd-row"><span>진화 · 동행</span><b>Lv.' + ent.lvl + ' · 진화 ' + (UI.evoStage ? UI.evoStage(ent) : 0) + '단계 · 동행 ' + (UI.partySummary ? UI.partySummary(g).count : (g.party || []).length) + '/' + (UI.PARTY_MAX || 3) + '마리</b></div>' +
    '<div class="cd-hint">' + esc(tier.desc) + '</div>' +
    '<div class="cd-btns"><button type="button" class="cd-btn' + (isLeader ? ' on' : '') + '" id="cdLeader">' + UI.icon('star') + (isLeader ? '대표 펫' : '대표 지정') + '</button>' +
    '<button type="button" class="cd-btn' + (inParty ? ' on' : '') + '" id="cdParty">' + UI.icon('paw') + (inParty ? '동행 해제' : '동행 편성') + '</button>' +
    '<button type="button" class="cd-btn" id="cdTreat"' + (g.treats <= 0 ? ' disabled' : '') + '>' + UI.icon('candy') + '진화 사탕 · ' + g.treats + '</button>' +
    ((g.evoGold || 0) > 0 ? '<button type="button" class="cd-btn gold" id="cdGoldTreat">' + UI.icon('gold_candy') + '황금 진화 사탕 · ' + g.evoGold + '</button>' : '') + '</div>';
}
/* v52(?v=54): 도감 3탭 아이콘 — 단색 선 SVG 금지 → 실제 게임 3D 컬러 썸네일(영웅·장비·가구) 사용 */
const _V52_CLS_ART = { knight: 'assets/brand/starter-knight.webp', mage: 'assets/brand/starter-mage.webp', ranger: 'assets/brand/starter-ranger.webp', barbarian: 'assets/artpack/survival-aqua/typhoon_axes.webp', rogue: 'assets/artpack/survival-aqua/dagger.webp', paladin: 'assets/artpack/survival-aqua/celestial_sword.webp', ninja: 'assets/artpack/survival-aqua/thousand_daggers.webp', witch: 'assets/artpack/survival-aqua/hellfire_meteor.webp', blackknight: 'assets/artpack/survival-aqua/sword.webp', vampire: 'assets/artpack/survival-aqua/gauntlet.webp', druid: 'assets/artpack/survival-aqua/starlight_bow.webp', cleric: 'assets/artpack/survival-aqua/sanctuary_barrier.webp' };
/* v76(#50174): 정적 3D WebP 아이콘 우선 매핑 — 실기기에서 WebGL bakeThumb 지연/실패해도 빈 흰 칸이 남지 않게 보장 */
const CX_ART = 'assets/artpack/';
const CX_PET_ART = {
  dog: CX_ART + 'customers/dog_happy.webp', cat: CX_ART + 'suika/strawberry_cat.webp', bunny: CX_ART + 'customers/rabbit_happy.webp', chick: CX_ART + 'customers/chick_happy.webp',
  pig: CX_ART + 'customers/pig_happy.webp', cow: CX_ART + 'suika/milk.webp', fish: CX_ART + 'suika/fish.webp', crab: 'assets/icons/chibi/128/crab_red.png?v=144',
  fox: CX_ART + 'suika/apple_fox.webp', deer: CX_ART + 'customers/sheep_happy.webp', penguin: CX_ART + 'suika/blueberry_penguin.webp', bee: CX_ART + 'suika/orange_bee.webp',
  beaver: CX_ART + 'customers/raccoon_happy.webp', koala: CX_ART + 'customers/bear_happy.webp', hog: CX_ART + 'customers/pig_angry.webp', parrot: CX_ART + 'suika/butterfly.webp',
  caterpillar: CX_ART + 'suika/kiwi_frog.webp', monkey: CX_ART + 'customers/bear_wait.webp', giraffe: CX_ART + 'suika/lemon_chick.webp', elephant: CX_ART + 'customers/penguin_happy.webp',
  lion: CX_ART + 'customers/fox_happy.webp', panda: CX_ART + 'suika/pineapple_panda.webp', tiger: CX_ART + 'suika/melon_tiger.webp', polar: CX_ART + 'customers/bear_happy.webp'
  /* v121: 공룡 펫 6종 2D 폴백 삭제 — W.portrait() 가 Quaternius Ultimate Monsters GLB 를 실제 3D 렌더한 스냅샷을 제공 */
};
const CX_GEAR_W = {
  knight: ['sword', 'holy_slash', 'celestial_sword'], barbarian: ['axe', 'axe', 'typhoon_axes'], mage: ['orb', 'ice_lance', 'hellfire_meteor'], rogue: ['dagger', 'thousand_daggers', 'celestial_slash'],
  ranger: ['arrow', 'boomerang', 'starlight_bow'], paladin: ['sword', 'holy_slash', 'celestial_sword'], ninja: ['dagger', 'thousand_daggers', 'celestial_slash'], witch: ['orb', 'fireball', 'hellfire_meteor'],
  blackknight: ['sword', 'axe', 'holy_slash'], vampire: ['whip', 'gauntlet', 'hellfire_meteor'], druid: ['arrow', 'boomerang', 'starlight_bow'], cleric: ['orb', 'aura', 'sanctuary_barrier']
};
const CX_SHIELD_ART = [CX_ART + 'boosters-a/shield_bubble.webp', CX_ART + 'milestones/sky_badge.webp'];
const CX_FURN_ART = {
  rug: CX_ART + 'extras/pillow.webp', chair: CX_ART + 'map-props/forest_stall.webp', table: CX_ART + 'extras/tea.webp', plant: CX_ART + 'map-props/desert_cactus.webp',
  lamp: CX_ART + 'map-props/swamp_lantern.webp', burger: CX_ART + 'extras/sandwich.webp', shelf: CX_ART + 'map-props/forest_stall.webp', counter: CX_ART + 'map-props/volcano_smith.webp',
  sofa: CX_ART + 'suika/slipper.webp', bed: CX_ART + 'map-props/snow_cabin.webp', books: CX_ART + 'suika/book.webp', ptable: CX_ART + 'extras/latte.webp',
  cushion: CX_ART + 'extras/pillow.webp', stove: CX_ART + 'extras/croissant.webp', armchair: CX_ART + 'map-props/forest_cottage.webp', gtable: CX_ART + 'suika/cake.webp',
  sweet: CX_ART + 'suika/teacup.webp', treatstand: CX_ART + 'mechanics/cupcake.webp', melonpot: CX_ART + 'suika/watermelon_king.webp', molehill: CX_ART + 'map-props/swamp_hut.webp'
};
const CX_FB = { pet: CX_ART + 'customers/dog_happy.webp', cls: _V52_CLS_ART.knight, gear: CX_ART + 'survival-aqua/sword.webp', furn: CX_ART + 'extras/pillow.webp' };
function cxGearArt(e){
  if (!e) return CX_FB.gear;
  /* v132: 도감 장비 탭도 가방과 같은 1:1 치비 PNG (티어별 무기 · 클래스별 보조 장비) */
  if (D.equipIconSrc) return D.equipIconSrc(e.id);
  if (D.equipIcon) return 'assets/icons/chibi/128/' + D.equipIcon(e.id) + '.png?v=144';
  if (e.slot === 'shield') return CX_SHIELD_ART[(e.style === 'B' || /_s1$/.test(e.id || '')) ? 1 : 0];
  const arr = CX_GEAR_W[e.cls] || CX_GEAR_W.knight;
  const i = (e.style === 'C' || /_w2$/.test(e.id || '')) ? 2 : (e.style === 'B' || /_w1$/.test(e.id || '')) ? 1 : 0;
  return CX_ART + 'survival-aqua/' + (arr[i] || arr[0]) + '.webp';
}
function _cxImg(src, fb, alt, cls, style){
  const s = src || fb || CX_FB.gear; const f = fb || CX_FB.gear; const isBake = String(s).indexOf('data:') === 0;
  return '<img src="' + s + '" alt="' + esc(alt || '') + '"' + (cls ? ' class="' + cls + '"' : '') + (style ? ' style="' + style + '"' : '') + ' data-cx-fb="' + f + '"' + (isBake ? ' data-cx-bake="1"' : '') + ' draggable="false">';
}
function _cxPetSrc(k){ try { const t = W.portrait ? W.portrait(k) : ''; if (t) return t; } catch (e) {} return CX_PET_ART[k] || CX_FB.pet; }
function _cxPetFb(k){ return CX_PET_ART[k] || CX_FB.pet; }
function _v52ClsImg(k){ return _V52_CLS_ART[k] || (W.assetThumb ? W.assetThumb('gear:' + k) : '') || CX_FB.cls; }
function _v52EqImg(e){ const st = cxGearArt(e); if (st) return st; try { const t = W.assetThumb ? W.assetThumb('eq:' + e.id) : ''; if (t) return t; } catch (er) {} return CX_FB.gear; }
function _v52FurnImg(f){ try { const t = W.assetThumb ? W.assetThumb('furn:' + f.id) : ''; if (t) return t; } catch (er) {} return CX_FURN_ART[f.id] || CX_FB.furn; }
function _v52FurnFb(f){ return CX_FURN_ART[f.id] || CX_FB.furn; }
function charsTab(){
  const g = D.game; const used = (g.hero && g.hero.used) || {}; const cur = (g.hero || {}).cls || 'knight';
  const usedTints = (g.hero && g.hero.tintsUsed) || {};
  const clsCount = D.HERO_ORDER.filter(k => used[k]).length;
  const skinCount = D.HERO_ORDER.reduce((n, k) => n + (used[k] ? D.HERO_TINTS.filter((_, i) => usedTints[i]).length : 0), 0) || Object.keys(usedTints).length;
  const _charBanner = '<div class="v96-cxprogress"><b>캐릭터 ' + clsCount + '/' + D.HERO_ORDER.length + ' · 스킨 ' + Math.min(D.HERO_ORDER.length * D.HERO_TINTS.length, skinCount) + '/' + (D.HERO_ORDER.length * D.HERO_TINTS.length) + '</b><span>캐릭터 선택에서 클래스와 의상 색(스킨)을 바꿔 보세요!</span></div>';
  return _charBanner + '<div class="v96-cxgrid chars">' + D.HERO_ORDER.map(k => {
    const c = D.HERO_CLASSES[k]; const isCur = k === cur; const has = !!used[k];
    const _ci = _v52ClsImg(k); const _skN = has ? D.HERO_TINTS.filter((_, i) => usedTints[i]).length : 0;
    return '<div class="v96-charcard' + (isCur ? ' on' : '') + (has ? ' has' : '') + '"><span class="vc-ico">' + _cxImg(_ci, _V52_CLS_ART[k] || CX_FB.cls, c.ko) + '</span><b>' + esc(c.ko) + '</b><small>' + esc(c.role.split(' · ')[0]) + '</small><span class="vc-pips" aria-label="스킨 ' + _skN + '/' + D.HERO_TINTS.length + '">' + D.HERO_TINTS.map((t, i) => '<i class="' + (has && usedTints[i] ? 'on' : '') + '" style="background:' + (t.hex != null ? '#' + t.hex.toString(16).padStart(6, '0') : '#fff') + '"></i>').join('') + '</span>' + (isCur ? '<em>사용 중</em>' : has ? '<em>경험함</em>' : '') + '</div>';
  }).join('') + '</div>';
}
/* v76(#50199): 등급 한글 통일 — COMMON/RARE/EPIC/LEGEND 영문 라벨 노출 0 */
function rarKo(r){ const k = String(r == null ? '' : r).toLowerCase(); return ({ common: '일반', uncommon: '고급', rare: '희귀', epic: '영웅', legend: '전설', legendary: '전설', mythic: '신화' })[k] || '일반'; }
function gearTab(){
  const g = D.game; const cls = (g.hero || {}).cls || 'knight'; const eq = (g.hero && g.hero.equip) || {};
  const list = D.EQUIPS || []; const equipOwned = (e) => (D.equipOwned ? D.equipOwned(e.id) : (e.cost === 0 || !!(g.hero.owned && g.hero.owned[e.id]))); const ownedN = list.filter(equipOwned).length;
  return '<div class="v96-cxprogress"><b>장비 ' + ownedN + '/' + list.length + '</b><span>전설 장비는 경품 교환소에서도 교환할 수 있어요!</span></div><div class="v96-cxgrid gear">' + list.map(e => {
    const own = D.equipOwned ? D.equipOwned(e.id) : (e.cost === 0 || (g.hero.owned && g.hero.owned[e.id])); const cur = cls === e.cls; const on = eq[e.slot] === e.id;
    const _gi = _v52EqImg(e);
    return '<div class="v96-gearcard r-' + e.rarity + (own ? ' has' : '') + (cur ? ' curclass' : '') + (on ? ' on' : '') + '"><span class="vg-ico">' + _cxImg(_gi, cxGearArt(e) || CX_FB.gear, e.ko) + '</span><b>' + esc(e.ko) + '</b><small>' + esc((D.HERO_CLASSES[e.cls] || {}).ko || e.cls) + ' · ' + esc(rarKo(e.rarity)) + '</small>' + (on ? '<em>장착 중</em>' : own ? '<em>보유</em>' : '<em>미보유</em>') + '</div>';
  }).join('') + '</div>';
}
function furnTab(){
  const g = D.game; const list = D.FURNITURE || []; const ownedN = list.filter(f => g.furniture && g.furniture[f.id] && g.furniture[f.id].n > 0).length;
  return '<div class="v96-cxprogress"><b>가구 ' + ownedN + '/' + list.length + '</b><span>카페에 놓으면 매력도가 올라가요!</span></div><div class="v96-cxgrid furn">' + list.map(f => {
    const own = g.furniture && g.furniture[f.id] && g.furniture[f.id].n > 0; const placed = Object.values(g.furnSlots || {}).includes(f.id);
    const _fi = _v52FurnImg(f);
    return '<div class="v96-furncard' + (own ? ' has' : '') + (placed ? ' on' : '') + '"><span class="vf-ico">' + _cxImg(_fi, _v52FurnFb(f), f.ko) + '</span><b>' + esc(f.ko) + '</b><small>매력 +' + f.charm + (f.limited ? ' · 한정' : '') + '</small>' + (placed ? '<em>배치됨</em>' : own ? '<em>보유</em>' : '<em>미보유</em>') + '</div>';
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
  const psum = UI.partySummary ? UI.partySummary(g) : { count: (g.party || []).length, max: UI.PARTY_MAX || 3 };
  if (sub) sub.textContent = tab === 'pets' ? ('동행 ' + psum.count + '/' + psum.max + '마리 · 색 변종 ' + D.variantCount() + ' / ' + D.PET_VARIANT_TOTAL + ' · 기본 도감 ' + D.codexCount() + '/' + (D.PET_KEYS ? D.PET_KEYS.length : 24)) : tab === 'chars' ? ('클래스 ' + clsN + '/' + D.HERO_ORDER.length + ' · 스킨 ' + (D.HERO_ORDER.length * D.HERO_TINTS.length) + '종') : tab === 'gear' ? ('장비 ' + gradN) : ('가구 ' + furnN);
  const ms = $('#codexMilestones');
  if (ms) {
    /* v72(#53136): 세로 7줄 보상 알약 제거 → 가로 1줄 프로그레스 바(6개 원형 노드. v109: 30·60·90·120·150·180) + 우측 🌈 ×N 컴팩트 칩 */
    ms.className = 'codex-milestones' + (tab === 'pets' ? ' cxms-one' : '');
    if (tab === 'pets') {
      const vc = D.variantCount(); const RM = D.rainbowMasterCount(); const claimed = cxmsClaimed(); const vtot = D.PET_VARIANT_TOTAL || 180;
      const pct = Math.max(0, Math.min(100, vc / vtot * 100));
      const nextStep = CXMS_STEPS.find(s => vc < s);
      ms.innerHTML = '<div class="cxms-bar">' +
        '<div class="cxms-track" role="group" aria-label="색 변종 마일스톤"><div class="cxms-rail">' +
        '<i class="cxms-fill" style="width:' + pct.toFixed(1) + '%"></i>' +
        CXMS_STEPS.map(function(v){ var on = vc >= v; var next = v === nextStep; var got = !!claimed[v];
          return '<button type="button" class="ms-item cxms-node' + (on ? ' on' : '') + (next ? ' next' : '') + (got ? ' got' : '') + '" data-cx-ms="' + v + '" style="left:' + (v / vtot * 100).toFixed(2) + '%" aria-label="변종 ' + v + ' 보상 ' + (got ? '수령 완료' : on ? '수령 가능' : '잠금') + '">' + v + '</button>'; }).join('') +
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
  try { cxSchedule(tab); } catch (e) {}
};
function listLen(tab){
  if (tab === 'gear') { const g = D.game; return (D.EQUIPS || []).filter(e => (D.equipOwned ? D.equipOwned(e.id) : (e.cost === 0 || (g.hero.owned && g.hero.owned[e.id])))).length + '/' + (D.EQUIPS || []).length; }
  if (tab === 'furn') { const g = D.game; const l = D.FURNITURE || []; return l.filter(f => g.furniture && g.furniture[f.id] && g.furniture[f.id].n > 0).length + '/' + l.length; }
  return '';
}
/* v76(#50174): 탭 오픈 즉시 재렌더 + rAF 지연 리프레시 — WebGL 썸네일 bake 지연/실패로 빈 흰 칸이 남지 않게 보장 */
let _cxRafId = 0, _cxLateId = 0, _cxLate2Id = 0, _cxSigAtRender = '', _cxRerenderBusy = false, _cxProbeCv = null;
function cxSig(){ try { return Object.keys(W._thumbs || {}).length + '/' + Object.keys(W.PORTRAITS || {}).length; } catch (e) { return ''; } }
function cxSwapFb(im){
  try { const fb = im && im.getAttribute ? im.getAttribute('data-cx-fb') : ''; if (fb && im.getAttribute('src') !== fb) { im.setAttribute('src', fb); im.classList.add('cx-fb'); return true; } } catch (e) {}
  return false;
}
function cxBadBake(im){
  try {
    if (!im || !im.complete || !(im.naturalWidth > 0)) return false;
    if ((im.getAttribute('src') || '').indexOf('data:') !== 0) return false;
    if (!_cxProbeCv) { _cxProbeCv = document.createElement('canvas'); _cxProbeCv.width = _cxProbeCv.height = 20; }
    const x = _cxProbeCv.getContext('2d', { willReadFrequently: true }); if (!x) return false;
    x.clearRect(0, 0, 20, 20); x.drawImage(im, 0, 0, 20, 20);
    const d = x.getImageData(0, 0, 20, 20).data; let solid = 0, colored = 0;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 24) { solid++; if (a > 40 && (d[i] < 236 || d[i + 1] < 236 || d[i + 2] < 236)) colored++; } }
    return solid < 6 || colored < 6;
  } catch (e) { return false; }
}
function cxSweep(){
  try {
    const ims = $$('#codexModal img[data-cx-fb]');
    for (let i = 0; i < ims.length; i++) {
      const im = ims[i];
      if (!im._cxWatch) {
        im._cxWatch = true;
        im.addEventListener('error', function () { cxSwapFb(this); });
        im.addEventListener('load', function () { try { if ((this.getAttribute('src') || '').indexOf('data:') === 0 && cxBadBake(this)) cxSwapFb(this); } catch (e) {} });
      }
      if (im.complete && im.naturalWidth > 0 && (im.getAttribute('src') || '').indexOf('data:') === 0 && cxBadBake(im)) cxSwapFb(im);
    }
  } catch (e) {}
}
function cxCheckRefresh(tab){
  cxSweep();
  if (tab === 'furn') { try { if (W.bakeThumbs) W.bakeThumbs(); } catch (e) {} }
  if (!_cxRerenderBusy && cxSig() !== _cxSigAtRender) { _cxRerenderBusy = true; try { UI.renderCodex(); } catch (e) {} _cxRerenderBusy = false; return true; }
  return false;
}
function cxSchedule(tab){
  _cxSigAtRender = cxSig();
  try { cancelAnimationFrame(_cxRafId); } catch (e) {}
  try { clearTimeout(_cxLateId); clearTimeout(_cxLate2Id); } catch (e) {}
  _cxRafId = requestAnimationFrame(function () {
    if (cxCheckRefresh(tab)) return;
    _cxLateId = setTimeout(function () {
      if (cxCheckRefresh(tab)) return;
      _cxLate2Id = setTimeout(function () { cxCheckRefresh(tab); }, 1100);
    }, 360);
  });
}
document.addEventListener('error', function (e) {
  const t = e && e.target; if (!t || t.tagName !== 'IMG') return;
  if (!t.closest || !t.closest('#codexModal')) return;
  cxSwapFb(t);
}, true);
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
  codexState(){ return { open: !!($('#codexModal') && $('#codexModal').classList.contains('open')), tab: UI.codexTab, tabs: $$('#codexTabs .v96-cxtab').map(x => x.textContent), cells: $$('#codexGrid .cx-cell').length, pips: $$('#codexGrid .cx-pip').length, pipsOn: $$('#codexGrid .cx-pip.on').length, wide: !!$('#codexGrid.v96-wide'), sub: ($('#codexSub') || {}).textContent || '', detail: ($('#codexDetail') || {}).textContent ? ($('#codexDetail').textContent.slice(0, 400)) : '', varChips: $$('#codexDetail .cd-var').length, chars: $$('.v96-charcard').length, gears: $$('.v96-gearcard').length, furn: $$('.v96-furncard').length, cardImgs: $$('#codexGrid .v96-charcard img, #codexGrid .v96-gearcard img, #codexGrid .v96-furncard img').length, cardImgsOk: $$('#codexGrid .v96-charcard img, #codexGrid .v96-gearcard img, #codexGrid .v96-furncard img').filter(im => im.complete && im.naturalWidth > 0).length, svgLeft: $$('#codexGrid .v96-charcard svg, #codexGrid .v96-gearcard svg, #codexGrid .v96-furncard svg').length,
    allImgs: $$('#codexModal img').length, allImgsOk: $$('#codexModal img').filter(im => im.complete && im.naturalWidth > 0).length, brokenImgs: $$('#codexModal img').filter(im => im.complete && !(im.naturalWidth > 0)).length, bakeImgs: $$('#codexModal img[data-cx-bake]').length, fbSwapped: $$('#codexModal img.cx-fb').length, emojiLeft: $$('#codexModal .vg-eq, #codexModal .vf-eq').length, staticArt: $$('#codexModal img[src*="assets/artpack/"], #codexModal img[src*="assets/brand/"]').length, engGrades: ((($('#codexGrid') || {}).innerText || '').match(/\b(COMMON|UNCOMMON|RARE|EPIC|LEGEND|LEGENDARY|MYTHIC)\b/g) || []).length, sampleSrc: ($$('#codexGrid img')[0] || {}).getAttribute ? String(($$('#codexGrid img')[0] || {}).getAttribute('src') || '').slice(0, 80) : '' }; },
  codexTab(t){ UI.codexTab = t || 'pets'; UI.renderCodex(); return V96.api.codexState(); },
  codexDetail(key, uid){ if (key) UI.codexSel = key; if (uid) UI.codexVar = uid; UI.renderCodex(); return V96.api.codexState(); }
});
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
