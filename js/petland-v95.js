/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 존별 BGM 무드 · 절차적 VFX 텍스처 · 장비(가방) 탭 · 직업 변경 · 전체화면 · 던전 HUD 보조 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* v162(#68762·#68772): 기능성 폰트 기호(▴·▾) 금지 — 균일 2.4px 선 인라인 SVG (단품 테스트 샌드박스용 리터널 폴백 동일) */
const V162_CHEV_UP = (UI && UI.GLYPH && UI.GLYPH.chevUp) || '<svg class="v162-gl v162-gl-up" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 15L12 8.5 18.5 15"/></svg>';
const V162_CHEV_DOWN = (UI && UI.GLYPH && UI.GLYPH.chevDown) || '<svg class="v162-gl v162-gl-down" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9L12 15.5 18.5 9"/></svg>';

/* ================================================================ 1) 존별 BGM 무드 (#39826) */
W.zoneMoodFor = function(id){
  const t = D.game.time; const isNight = (t >= 0.62 && t < 0.88) || t >= 0.88 || t < 0.08;
  if (id === 'citadel') return 'citadel';
  if (id === 'forest' || id === 'deepforest') return isNight ? 'night' : 'forest';
  if (id === 'lake' || id === 'pond') return isNight ? 'night' : 'lake';
  if (id === 'snowfield') return 'snow'; /* v111: 서리 설원 전용 BGM 무드(글로켄슈필·윈드벨) */
  if (isNight) return 'night';
  return 'plaza';
};
W.fieldMood = function(){
  let id = 'plaza';
  try { id = UI.arcade && UI.arcade.zoneInfo ? UI.arcade.zoneInfo().id : 'plaza'; } catch (e) {}
  return W.zoneMoodFor(id);
};
W.applyMood = function(mood){ try { Sfx().setMood && Sfx().setMood(mood || 'plaza'); } catch (e) {} return mood; };

/* ================================================================ 2) 절차적 VFX 텍스처 (흰 사각형 금지) */
const _vfxCache = {};
W.vfxTex = function(name){
  const key = String(name || 'star').toLowerCase();
  let kind = 'star';
  if (key.indexOf('glow') >= 0 || key.indexOf('light') >= 0 || key.indexOf('circle') >= 0 || key === 'magic_01') kind = 'glow';
  else if (key.indexOf('smoke') >= 0) kind = 'smoke';
  else if (key.indexOf('flame') >= 0) kind = 'flame';
  else if (key.indexOf('spark') >= 0) kind = 'spark';
  else if (key.indexOf('twirl') >= 0 || key.indexOf('slash') >= 0) kind = 'slash';
  if (_vfxCache[kind]) return _vfxCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  /* v160(#44196): 방사형 그라데이션은 지금의 변환(translate) 좌표계 기준으로 만들어야 한다 —
     translate(48,48) 뒤에도 (48,48) 로 만들면 중심이 캔버스 (96,96) 구석으로 밀려 별·스파크가
     '작은 흰 네모 블롭'(alpha≤45)으로만 그려진다. cx/cy 를 받아 현재 좌표계에 맞춘다. */
  const g = (r0, r1, stops) => { const gr = x.createRadialGradient(48, 48, r0, 48, 48, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
  const g0 = (r0, r1, stops) => { const gr = x.createRadialGradient(0, 0, r0, 0, 0, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
  if (kind === 'glow') {
    x.fillStyle = g(0, 48, [[0, 'rgba(255,255,255,1)'], [0.28, 'rgba(255,255,255,.85)'], [0.62, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, 96, 96);
  } else if (kind === 'smoke') {
    x.fillStyle = g(0, 48, [[0, 'rgba(255,255,255,.55)'], [0.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]); x.beginPath(); x.arc(48, 48, 46, 0, 6.29); x.fill();
  } else if (kind === 'flame') {
    // 위로 뾰족한 불꽃 (radial + 세로 그라데이션)
    const fg = x.createLinearGradient(0, 92, 0, 6); fg.addColorStop(0, 'rgba(255,255,255,.95)'); fg.addColorStop(0.45, 'rgba(255,255,255,.55)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
    x.save(); x.translate(48, 56); x.rotate(Math.PI); x.beginPath(); x.moveTo(0, -40); x.bezierCurveTo(34, -6, 26, 30, 0, 34); x.bezierCurveTo(-26, 30, -34, -6, 0, -40); x.closePath(); x.restore(); x.fillStyle = fg; x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(48, 58, 22, 0, 6.29); x.fill();
  } else if (kind === 'spark') {
    // 4각 별 스파크
    x.translate(48, 48); x.fillStyle = g0(0, 44, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; x.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); x.lineTo(Math.cos(a + Math.PI / 4) * 12, Math.sin(a + Math.PI / 4) * 12); } x.closePath(); x.fill();
  } else if (kind === 'slash') {
    x.translate(48, 48); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.lineCap = 'round';
    x.beginPath(); x.arc(0, 0, 34, -2.5, -0.7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 28, -2.4, -0.8); x.stroke();
  } else {
    // 8각 글로시 스타 (star_01/06/08)
    x.translate(48, 48); x.fillStyle = g0(0, 46, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; const rr = k % 2 === 0 ? (k % 4 === 0 ? 46 : 30) : 13; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; _vfxCache[kind] = tex; return tex;
};
function patchVfxAssets(){
  if (!W.ASSETS) return;
  W.ASSETS.vfx = W.ASSETS.vfx || {};
  const need = ['star_01', 'star_06', 'star_08', 'circle_03', 'smoke_03', 'flame_02', 'light_01', 'magic_01', 'spark_01', 'spark_04', 'twirl_01'];
  need.forEach(k => { if (!W.ASSETS.vfx[k]) W.ASSETS.vfx[k] = W.vfxTex(k); });
}

/* ================================================================ 3) 장비 시스템 (#39837) */
const EQ_RARY = { common: { ko: '일반', cls: 'r-common' }, rare: { ko: '희귀', cls: 'r-rare' }, epic: { ko: '영웅', cls: 'r-epic' }, legend: { ko: '전설', cls: 'r-legend' } };
/* v132: 상위 티어 아이콘 — v124 이후 미사용이던 48팩 무기·방어구 + 신규 희귀/전설 8종을
   가방 장비 카드 · 상점 장비 강화 · 도감 장비 탭에 1:1 매칭 (기본 w0·s0 은 클래스 기본 장비 그대로) */
const WEAPON_TIER_KO = {
  knight: ['단단한 롱소드', '드래곤 블레이드'], barbarian: ['전투 도끼', '전설의 할버드'], mage: ['얼음 수정 마법봉', '불사조 지팡이'],
  rogue: ['곡도 단검', '바람 쌍단검'], ranger: ['긴 장궁', '천둥 활'], paladin: ['성스러운 철퇴', '성스러운 망치'],
  ninja: ['그림자 수리검', '연옥 바람총'], witch: ['번개 마법봉', '별 마법봉'], blackknight: ['심연의 낫', '심연의 서리창'],
  vampire: ['핏빛 팔보호대', '혈월 단검'], druid: ['대지의 창', '세계수 수정구'], cleric: ['축복의 마법봉', '천상의 성서']
};
const OFFHAND_NAMES = {
  knight: ['나무 원형 방패', '영웅의 황금 갑옷'], barbarian: ['가죽 목제 방패', '불사조 방패'], mage: ['마력 수정', '별빛 수정'],
  rogue: ['독묻은 단검', '그림자 보조검'], ranger: ['화살통', '하늘 날개 부츠'], paladin: ['성광 방패', '태양의 방패'],
  ninja: ['보조 수리검', '월영 두건'], witch: ['마법 부적', '별빛 마도서'], blackknight: ['흑철 방패', '심연의 흉갑'],
  vampire: ['천사 반지', '붉은 달 엘릭서'], druid: ['나뭇잎 관', '고대 숲의 띠'], cleric: ['기도서', '축복의 성서']
};
/* v133: 전설·신화 장비 8종(legend8)을 EQUIP_ART 상위 티어에 1:1 연결 — 이름(WEAPON_TIER_KO·OFFHAND_NAMES)도 아이콘과 일치시켰다 */
const EQUIP_ART = {
  knight: ['sword', 'longsword', 'dragon_blade', 'round_shield', 'golden_armor'],
  barbarian: ['battle_axe', 'axe', 'halberd', 'round_shield', 'phoenix_shield'],
  mage: ['magic_staff', 'ice_wand', 'phoenix_staff', 'crystal_orb', 'mythic_gem'],
  rogue: ['dual_daggers', 'scimitar', 'wind_dagger', 'throwing_knife', 'dagger'],
  ranger: ['crossbow', 'longbow', 'thunder_bow', 'quiver_of_arrows', 'wing_boots'],
  paladin: ['warhammer', 'mace', 'holy_hammer', 'kite_shield', 'emerald_shield'],
  ninja: ['katana', 'throwing_knife', 'blowgun', 'throwing_knife', 'cloak'],
  witch: ['magic_wand', 'lightning_rod', 'star_wand', 'amulet', 'spell_tome'],
  blackknight: ['longsword', 'shadow_scythe', 'frost_spear', 'tower_shield', 'chest_plate_armor'],
  vampire: ['gauntlets', 'bracers', 'dagger', 'angel_ring', 'mana_elixir'],
  druid: ['magic_staff', 'spear', 'crystal_orb', 'guard_helmet', 'belt'],
  cleric: ['spell_tome', 'magic_wand', 'spell_tome', 'spell_tome', 'spell_tome']
};
const EQUIP_ART_BY_ID = {};
(() => { const keys = ['_w0', '_w1', '_w2', '_s0', '_s1']; Object.keys(EQUIP_ART).forEach(cls => { keys.forEach((k, i) => { EQUIP_ART_BY_ID[cls + k] = EQUIP_ART[cls][i]; }); }); })();
D.EQUIP_ART = EQUIP_ART;
D.equipIcon = function(id){ return EQUIP_ART_BY_ID[id] || 'sword'; };
function mkWeapons(cls){
  const C = D.HERO_CLASSES[cls]; const tk = WEAPON_TIER_KO[cls] || ['단단한 무기', '전설의 무기'];
  return [
    { id: cls + '_w0', slot: 'weapon', cls, ko: C.weapon, rarity: 'common', style: 'A', tier: 1, atk: 0, def: 0, hp: 0, spd: 0, cost: 0, desc: '처음부터 들고 있는 기본 무기' },
    { id: cls + '_w1', slot: 'weapon', cls, ko: tk[0], rarity: 'rare', style: 'B', tier: 3, atk: 6, def: 0, hp: 0, spd: 0, cost: 120, desc: '강화된 손잡이와 빛나는 날 — 공격 +6' },
    { id: cls + '_w2', slot: 'weapon', cls, ko: tk[1], rarity: 'legend', style: 'C', tier: 6, atk: 15, def: 2, hp: 10, spd: 2, cost: 320, desc: '황금빛 룬이 타오르는 전설 장비 — 공격 +15' }
  ];
}
function mkOffhand(cls){
  const names = OFFHAND_NAMES;
  const arr = names[cls] || names.knight;
  return [
    { id: cls + '_s0', slot: 'shield', cls, ko: arr[0], rarity: 'common', style: 'A', tier: 1, atk: 0, def: 4, hp: 10, spd: 0, cost: 0, desc: '방어 +4 · 체력 +10' },
    { id: cls + '_s1', slot: 'shield', cls, ko: arr[1], rarity: 'epic', style: 'B', tier: 4, atk: 2, def: 12, hp: 26, spd: 1, cost: 220, desc: '방어 +12 · 체력 +26 · 공격 +2' }
  ];
}
D.EQUIPS = [];
D.EQUIPS_BY_ID = {};
D.registerClassEquipment = function(cls){
  if (!D.HERO_CLASSES[cls]) return;
  [...mkWeapons(cls), ...mkOffhand(cls)].forEach(e => {
    if (D.EQUIPS_BY_ID[e.id]) return;
    D.EQUIPS.push(e); D.EQUIPS_BY_ID[e.id] = e;
  });
};
D.HERO_ORDER.forEach(D.registerClassEquipment);
D.defaultEquip = function(cls){ return { weapon: cls + '_w0', shield: cls + '_s0' }; };
/* v77(#53937): 기본 장비(cost 0) 보유는 '현재 클래스 것'만 — 새 게임/초기화 시 선택한 클래스의 무기 1 + 방패 1(2/60)만 보유/장착.
   다른 클래스 기본 장비는 해당 클래스를 선택/해금할 때(hero.owned) 또는 구매·드롭으로 획득한다. 기존 세이브 호환(SAVE_KEY·SAVE_VERSION 무변경). */
D.equipOwned = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return false;
  const h = (D.game && D.game.hero) || {}; const cls = h.cls || 'knight';
  if (e.cost === 0) return e.cls === cls || !!(h.owned && h.owned[id]);
  return !!(h.owned && h.owned[id]);
};
D.equipLv = function(id){ const g = D.game.hero || {}; return Math.max(0, ((g.equipLv || {})[id]) || 0); };
D.equipBonus = function(id){ const e = D.EQUIPS_BY_ID[id]; if (!e) return { atk: 0, def: 0, hp: 0, spd: 0 }; const lv = D.equipLv(id); return { atk: e.atk + lv * 2, def: e.def + lv * 1, hp: e.hp + lv * 4, spd: e.spd + (lv > 0 ? 0.3 * lv : 0) }; };
D.upgradeCost = function(id){ const lv = D.equipLv(id); return 40 + lv * 35; };
/* v10.5 (#44707): 무기·갑옷 '벗기' 실제 상태 — 무기 해제 = 맨손(eq.weapon=null, ATK 40%), 갑옷 해제 = 가벼운 기본 옷(h.armorOn=false).
   D.EQUIPS(60종) 레지스트리는 그대로 두고(회귀 테스트 보존) 갑옷은 hero.armorOn 플래그로 소유·토글한다. */
W.BARE_HAND_ATK_MUL = 0.4;
D.BARE_HAND_ATK_MUL = 0.4;
// Preserve the field level curve and dungeon base. Gear HP applies once in either mode.
function heroMaxHp(mode, hero, equipmentHp){
  const level = Math.max(1, hero.lvl || 1);
  const base = mode === 'dungeon' ? 180 : 104 + (level - 1) * 12;
  return base + equipmentHp + (Math.max(1, hero.gearLv || 1) - 1) * 8;
}
// DEF 16 is the starter loadout. Keep that damage baseline and round once.
W.heroDamageTaken = function(player, raw, boss = false){
  if (!(raw > 0)) return 0;
  const cls = D.game.hero?.cls;
  const factor = player.block ? 0.75 : cls === 'barbarian' ? 1.15 : boss && cls === 'rogue' ? 1.05 : 1;
  return Math.max(1, Math.round(raw * factor * 56 / (40 + (player.defense ?? 16))));
};
W.syncHeroHealth = function(){
  const hero = D.game.hero || {};
  const gear = W.equipState();
  const bonus = gear.bonus.hp;
  function sync(player, mode){
    if (!player) return;
    // Refresh even on swaps that leave maximum HP unchanged.
    player.moveSpeed = gear.stats.spd;
    player.defense = gear.stats.def;
    player.block = gear.cls === 'knight' && gear.shieldOn;
    const next = heroMaxHp(mode, hero, bonus);
    if (player.maxHp === next && player.hp != null) return;
    // Keep fractional HP: rounding here would allow healing by swapping gear.
    const ratio = player.hp == null || !(player.maxHp > 0) ? 1 : player.hp / player.maxHp;
    player.maxHp = next;
    player.hp = Math.min(1, Math.max(0, ratio)) * next;
  }
  sync(W.field?.player, 'field');
  if (W.dungeon?.state === 'play') sync(W.dungeon.player, 'dungeon');
};
W.equipState = function(){
  const h = D.game.hero || {}; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  const bareHand = !!(h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'weapon') && h.equip.weapon === null);
  if (bareHand) eq.weapon = null;
  else if (D.EQUIPS_BY_ID[eq.weapon] == null || D.EQUIPS_BY_ID[eq.weapon].cls !== cls || D.EQUIPS_BY_ID[eq.weapon].slot !== 'weapon') eq.weapon = cls + '_w0';
  /* v10.8(#45189): 방패 해제 = eq.shield = null (왼손 진짜 비움) — 기본 방패로 되돌리는 버그 수정 */
  const bareShield = !!(h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'shield') && h.equip.shield === null);
  if (bareShield) eq.shield = null;
  else if (D.EQUIPS_BY_ID[eq.shield] == null || D.EQUIPS_BY_ID[eq.shield].cls !== cls || D.EQUIPS_BY_ID[eq.shield].slot !== 'shield') eq.shield = cls + '_s0';
  h.equip = eq;
  const armorOn = h.armorOn !== false;
  const w = eq.weapon ? D.equipBonus(eq.weapon) : { atk: 0, def: 0, hp: 0, spd: 0 };
  const s = eq.shield ? D.equipBonus(eq.shield) : { atk: 0, def: 0, hp: 0, spd: 0 };
  /* v10.8(#45199): 여행자 튜닉 설명과 코드 100% 일치 — 갑옷 벗어도 공격력 안 떨어짐 (갑옷 atk: 0) */
  const ar = armorOn ? { atk: 0, def: 6, hp: 20, spd: 0 } : { atk: 0, def: 0, hp: 0, spd: 0 };
  const g = W.heroBaseGear ? W.heroBaseGear() : (W._heroGearBase ? W._heroGearBase() : null);
  const base = g || { atk: 12, gearLv: 1, cls };
  const bonus = { atk: w.atk + s.atk + ar.atk, def: w.def + s.def + ar.def, hp: w.hp + s.hp + ar.hp, spd: w.spd + s.spd + ar.spd };
  const gearLv = Math.max(1, h.gearLv || 1);
  const baseAtk = bareHand ? Math.round(base.atk * D.BARE_HAND_ATK_MUL) : base.atk;
  const wDef = D.EQUIPS_BY_ID[eq.weapon];
  const sDef = eq.shield ? D.EQUIPS_BY_ID[eq.shield] : null;
  return {
    cls, ko: (D.HERO_CLASSES[cls] || {}).ko || cls, equip: eq,
    weapon: wDef || null, shield: sDef || null,
    weaponOn: !!eq.weapon, shieldOn: !!eq.shield, bareShield, armorOn, bareHand,
    stats: { atk: baseAtk + w.atk + s.atk + ar.atk, def: 6 + bonus.def, hp: heroMaxHp(D.app?.mode, h, bonus.hp), spd: +((base.spd ?? D.HERO_CLASSES[cls]?.spd ?? 7.4) + bonus.spd).toFixed(2) },
    bonus, gearLv, glow: Math.min(1, (gearLv - 1) * 0.28 + (wDef && wDef.rarity === 'legend' ? 0.45 : 0)),
    owned(id){ const e = D.EQUIPS_BY_ID[id]; if (!e) return false; return D.equipOwned(id); }
  };
};
function refreshHeroNow(){
  try { if (W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {}
  try {
    const G = W.dungeon; if (G && G.scene && G.hero) { G.hero.dispose?.(); G.scene.remove(G.hero.group); G.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null; if (G.hero) { G.scene.add(G.hero.group); G.hero.group.position.set(G.player.x, 0, G.player.z); } }
  } catch (e) {}
}
W.equipItem = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  if (e.cls !== (h.cls || 'knight')) return { ok: false, reason: 'class' };
  const eq = Object.assign(D.defaultEquip(h.cls || 'knight'), h.equip || {});
  if (!D.equipOwned(id)) return { ok: false, reason: 'locked', cost: e.cost };
  eq[e.slot] = id; h.equip = eq; D.save(); refreshHeroNow();
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (er) {}
  return { ok: true, slot: e.slot, id, stats: W.equipState().stats };
};
W.unequipItem = function(slot){
  if (!['weapon','shield','armor'].includes(slot)) return {ok:false, reason:'slot'};
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  if (slot === 'weapon') { eq.weapon = null; }
  else if (slot === 'armor') { h.armorOn = false; }
  else { eq.shield = null; /* v10.8(#45189): 방패 해제 = 진짜 비움 */ }
  h.equip = eq; D.save(); refreshHeroNow();
  return { ok: true, slot, stats: W.equipState().stats, weaponOn: eq.weapon !== null, shieldOn: eq.shield !== null, armorOn: h.armorOn !== false };
};
W.setShieldOn = function(on){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {}); if (!on) eq.shield = null; else if (!eq.shield) eq.shield = cls + '_s0'; h.equip = eq; D.save(); refreshHeroNow(); return { ok: true, shieldOn: eq.shield !== null, stats: W.equipState().stats }; };
/* v10.8(#45233): 장비 전체 해제 1탭 — 무기·방패·갑옷 한 번에 싹! */
W.unequipAll = function(){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {}); eq.weapon = null; eq.shield = null; h.armorOn = false; h.equip = eq; D.save(); refreshHeroNow(); return { ok: true, stats: W.equipState().stats, weaponOn: false, shieldOn: false, armorOn: false }; };
W.setArmorOn = function(on){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.armorOn = !!on; D.save(); refreshHeroNow(); return { ok: true, armorOn: h.armorOn, stats: W.equipState().stats }; };
W.setWeaponOn = function(on){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {}); if (!on) eq.weapon = null; else if (!eq.weapon) eq.weapon = cls + '_w0'; h.equip = eq; D.save(); refreshHeroNow(); return { ok: true, weaponOn: eq.weapon !== null, stats: W.equipState().stats }; };
W.buyEquip = function(id){
  const e = D.EQUIPS_BY_ID[id];
  if (!e || e.id !== id) return { ok: false };
  if (e.cls !== (D.game.hero?.cls || 'knight')) return {ok:false, reason:'class'};
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.owned = h.owned || {};
  if (h.owned[id] || D.equipOwned(id)) return { ok: true, already: true };
  if ((D.game.coins || 0) < e.cost) return { ok: false, reason: 'coins', cost: e.cost };
  D.game.coins -= e.cost; h.owned[id] = true; D.save();
  return W.equipItem(id);
};
W.upgradeEquip = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.owned = h.owned || {};
  if (!D.equipOwned(id)) return { ok: false, reason: 'locked' };
  const lv = D.equipLv(id); if (lv >= 5) return { ok: false, reason: 'max' };
  const cost = D.upgradeCost(id); if ((D.game.coins || 0) < cost) return { ok: false, reason: 'coins', cost };
  D.game.coins -= cost; h.equipLv = h.equipLv || {}; h.equipLv[id] = lv + 1; D.save(); refreshHeroNow();
  try { Sfx().anvil && Sfx().anvil(); } catch (er) {}
  return { ok: true, id, lv: lv + 1, cost };
};
/* v70(#52749): 원터치 최적 장착 — 보유 장비(무기·보조·갑옷)를 총 스탯 점수(ATK·DEF·HP·SPD + 등급)로 비교해 슬롯별 최강을 자동 장착 */
W.autoEquipBest = function(){
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  const cls = h.cls || 'knight';
  const before = W.equipState(); const b0 = Object.assign({}, before.stats);
  const st = before;
  const RARW = { common: 0, rare: 1, epic: 2, legend: 3 };
  const score = (id) => { const e = D.EQUIPS_BY_ID[id]; if (!e) return -1; const b = D.equipBonus(id); return b.atk * 3 + b.def * 2 + b.hp * 0.5 + b.spd * 2 + (RARW[e.rarity] || 0) * 0.01; };
  /* 같은 클래스·같은 슬롯의 보유 아이템 중 최고 점수 (기본 장비 cost 0은 항상 보유) */
  const bestOf = (slot) => { let best = null, bs = -1; D.EQUIPS.forEach(e => { if (e.cls !== cls || e.slot !== slot || !st.owned(e.id)) return; const s = score(e.id); if (s > bs) { bs = s; best = e; } }); return best; };
  const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  const changed = [];
  const bw = bestOf('weapon'); if (bw && eq.weapon !== bw.id) { eq.weapon = bw.id; changed.push(bw.ko); }
  const bs = bestOf('shield'); if (bs && eq.shield !== bs.id) { eq.shield = bs.id; changed.push(bs.ko); }
  if (h.armorOn === false) { h.armorOn = true; changed.push(armorInfo(cls).name); }
  h.equip = eq;
  if (changed.length) { D.save(); refreshHeroNow(); }
  const after = W.equipState(); const a0 = Object.assign({}, after.stats);
  return { ok: true, changed: changed.length > 0, changedItems: changed, before: b0, after: a0, dAtk: a0.atk - b0.atk, dDef: a0.def - b0.def, dHp: a0.hp - b0.hp };
};

/* 장비 3D 썸네일 베이킹 (실제 makeClassHero 소품/방패 그룹 렌더) */
let _eqRig = null;
/* v172 병렬 5 (#71271): 베이킹이 끝나면 장비 썸네일 전용 WebGL 컨텍스트를 즉시 해제(dispose+forceContextLoss) */
W.releaseEquipThumbRig = function(){
  try { if (_eqRig) { _eqRig.r.dispose(); try { _eqRig.r.forceContextLoss(); } catch (e) {} } } catch (e) {}
  _eqRig = null;
  return true;
};
function bakeEquips(){
  W._thumbs = W._thumbs || {};
  try {
    /* 이미 모든 장비 썸네일이 있으면 컨텍스트를 새로 만들지 않는다(재호출 0) */
    if (D.HERO_ORDER && D.EQUIPS && !D.HERO_ORDER.some(cls => D.EQUIPS.some(e => e.cls === cls && !W._thumbs['eq:' + e.id]))) { try { W.releaseEquipThumbRig(); } catch (e) {} return; }
    if (!_eqRig) {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      /* v144: preserveDrawingBuffer:false — c.toDataURL 은 r.render 직후 같은 태스크에서 동기 수행 */
      /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) — 데스크톱만 antialias */
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: !(W && W.isMobile), alpha: true, preserveDrawingBuffer: false }); r.setPixelRatio(1); r.setSize(96, 96, false); r.outputEncoding = THREE.sRGBEncoding;
      const sc = new THREE.Scene(); if (W.envTex) sc.environment = W.envTex; sc.add(new THREE.HemisphereLight(0xffffff, 0x9fb8a8, 1.0)); const dl = new THREE.DirectionalLight(0xfff2d8, 1.3); dl.position.set(2.5, 4, 3.5); sc.add(dl);
      _eqRig = { r, sc, cam: new THREE.PerspectiveCamera(30, 1, 0.05, 30), c };
    }
    D.HERO_ORDER.forEach(cls => {
      const hg = D.game.hero || {}; const keep = { cls: hg.cls, equip: hg.equip };
      D.game.hero = Object.assign({}, hg, { cls, gearLv: 1, equip: { weapon: cls + '_w0', shield: cls + '_s0' } });
      let h = null; try { h = W.makeClassHero(cls, { height: 1.42 }); } catch (e) {}
      D.game.hero.cls = keep.cls; if (keep.equip) D.game.hero.equip = keep.equip;
      if (!h) return;
      const renderGroup = (key, obj) => {
        if (W._thumbs[key]) return;
        try {
          const wrap = new THREE.Group(); const grp = obj;
          const box = new THREE.Box3().setFromObject(grp); const ctr = new THREE.Vector3(); box.getCenter(ctr); const sz = new THREE.Vector3(); box.getSize(sz);
          grp.position.sub(ctr); wrap.add(grp); wrap.rotation.set(0.25, 0.6, -0.35); _eqRig.sc.add(wrap);
          const d = Math.max(sz.x, sz.y, sz.z) * 1.8 + 0.5; _eqRig.cam.position.set(d * 0.35, d * 0.4, d); _eqRig.cam.lookAt(0, 0, 0);
          _eqRig.r.render(_eqRig.sc, _eqRig.cam); W._thumbs[key] = _eqRig.c.toDataURL('image/png');
          _eqRig.sc.remove(wrap);
        } catch (e) {}
      };
      // weapon/offhand: 3 styles → clone prop? buildWeaponProp not exported; use prop with different scale/rotation per style + shield prop
      D.EQUIPS.filter(e => e.cls === cls).forEach(e => {
        const key = 'eq:' + e.id;
        if (W._thumbs[key]) return;
        try {
          const src = e.slot === 'weapon' ? h.prop : (h.shieldProp || h.prop);
          if (!src) return;
          const clone = src.clone(true);
          const sc = e.style === 'C' ? 1.35 : e.style === 'B' ? 1.15 : 1.0;
          clone.scale.setScalar(sc);
          if (e.rarity !== 'common') { clone.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { try { o.material = o.material.clone(); o.material.emissive = new THREE.Color(e.rarity === 'legend' ? 0xffb020 : e.rarity === 'epic' ? 0x9a5bff : 0x3fa0ff); o.material.emissiveIntensity = e.rarity === 'legend' ? 0.9 : 0.55; } catch (er) {} } }); }
          renderGroup(key, clone);
        } catch (err) {}
      });
      try { h.group && h.group.parent && h.group.parent.remove(h.group); } catch (e) {}
    });
  } catch (e) {} finally { try { W.releaseEquipThumbRig(); } catch (e) {} }
}

/* heroGear 래핑: 장비 보너스 합산 + 장비 룩(무기 스타일) 전달 */
const _heroGearBase = W.heroGear;
W._heroGearBase = _heroGearBase;
W.heroGear = function(){
  const g = _heroGearBase.apply(this, arguments);
  try {
    const st = W.equipState();
    g.atk = st.stats.atk; g.def = st.stats.def; g.hpMax = st.stats.hp; g.spd = st.stats.spd;
    g.weapon = st.weapon ? (st.weapon.ko + (st.weapon.rarity !== 'common' && D.equipLv(st.weapon.id) > 0 ? ' (+' + D.equipLv(st.weapon.id) * 2 + ')' : '')) : '맨손';
    g.equipStyle = st.weapon ? st.weapon.style : 'A'; g.shieldStyle = st.shield ? st.shield.style : 'A'; g.equipWeapon = st.weapon ? st.weapon.id : null; g.equipShield = st.shield ? st.shield.id : null;
    g.weaponOn = st.weaponOn; g.armorOn = st.armorOn; g.shieldOn = st.shieldOn;
    g.glow = Math.min(1, (g.gearLv - 1) * 0.28 + (st.weapon ? (st.weapon.rarity === 'legend' ? 0.4 : st.weapon.rarity === 'epic' ? 0.25 : st.weapon.rarity === 'rare' ? 0.15 : 0) : 0));
  } catch (e) {}
  return g;
};

/* ---------------- 가방 UI: 장비 탭 ---------------- */
/* v65(#52187): 가방 탭에 3D 아이콘 — 소지품=가방 토큰 · 장비=검 (장비 창은 가방 아이콘 안으로 통합) */
const _bagTabIco = (kind) => kind === 'equip'
  ? '<img class="bag-tab-ico" src="assets/icons/chibi/128/sword.png?v=171" alt="" draggable="false">'
  : '<img class="bag-tab-ico" src="assets/ui/hud-icons/hud-bag-128.webp" alt="" draggable="false">';
const _bagTabsHtml = (active) => '<div class="bag-tabs"><button type="button" class="bag-tab' + (active !== 'equip' ? ' on' : '') + '" data-bag-tab="items">' + _bagTabIco('items') + '소지품</button><button type="button" class="bag-tab' + (active === 'equip' ? ' on' : '') + '" data-bag-tab="equip">' + _bagTabIco('equip') + '장비</button></div>';
UI._bagTab = 'items';
const _renderBag = UI.renderBag;
UI.renderBag = function(){
  const body = $('#bagBody'); if (!body) { return _renderBag.apply(this, arguments); }
  const tab = UI._bagTab || 'items';
  if (tab !== 'equip') {
    _renderBag.apply(this, arguments);
    body.innerHTML = _bagTabsHtml('items') + body.innerHTML;
    return;
  }
  body.innerHTML = _bagTabsHtml('equip') + equipHtml();
};
/* ---------------- v151(#66802): 직업별 갑옷 1:1 매칭 ----------------
   전 직업 공통 하드코딩('여행자 튜닉' + 갈색 천 아이콘)을 현재 캐릭터 직업(D.game.hero.cls)의
   실제 3D 갑옷 이름·설명·테마 칩·치비 아이콘으로 교체 — 12클래스 전부. */
const CLASS_ARMOR = {
  knight:      { name: '강철 판금 갑옷',   theme: '강철',   ink: '#5f7fa6', soft: '#e7eef7', icon: 'chest_plate_armor', desc: '강철 판금과 붉은 망토 — 정면에서 버텨 내는 묵직한 방어' },
  barbarian:   { name: '야수 가죽 갑옷',   theme: '야수',   ink: '#a2632c', soft: '#f7ead9', icon: 'leather_armor',     desc: '짐승 가죽을 두른 야성 — 부딪힐수록 단단해지는 방어' },
  mage:        { name: '별빛 로브',        theme: '별빛',   ink: '#7a5cd6', soft: '#efeafc', icon: 'cloak',             desc: '별가루가 흐르는 로브 — 마법사를 감싸는 가벼운 수호' },
  rogue:       { name: '그림자 가죽옷',    theme: '그림자', ink: '#4f6170', soft: '#e6ecf0', icon: 'leather_armor',     desc: '그림자에 녹아드는 가죽옷 — 소리 없이 몸을 지켜요' },
  ranger:      { name: '숲 가죽 튜닉',     theme: '숲',     ink: '#3f8a55', soft: '#e4f3e8', icon: 'cloak',             desc: '숲의 이끼빛 가죽 튜닉 — 바람과 나뭇잎을 닮은 방어' },
  paladin:     { name: '황금 성기사 판금', theme: '성광',   ink: '#b5851a', soft: '#fbf1d6', icon: 'golden_armor',      desc: '태양 문양 황금 판금 — 성광으로 감싸는 성스러운 방어' },
  ninja:       { name: '그림자 닌자 복',   theme: '그림자', ink: '#414a63', soft: '#e5e8f1', icon: 'cloak',             desc: '어둠에 스며드는 닌자 복 — 잔상처럼 빠르게 지켜요' },
  witch:       { name: '별빛 마녀 로브',   theme: '별빛',   ink: '#9a4fd0', soft: '#f4e8fb', icon: 'cloak',             desc: '별가루 자락이 흐르는 로브 — 저주를 비껴 내는 수호' },
  blackknight: { name: '심연 흑철 판금',   theme: '심연',   ink: '#5b4b96', soft: '#ebe7f8', icon: 'chest_plate_armor', desc: '칠흑 흑철 판금 — 심연의 어둠이 감싸는 중갑' },
  vampire:     { name: '핏빛 귀족 망토',   theme: '핏빛',   ink: '#a83244', soft: '#fae6e9', icon: 'cape',              desc: '핏빛 안감의 귀족 망토 — 어둠 속에서 우아하게 지켜요' },
  druid:       { name: '대자연 잎새 로브', theme: '자연',   ink: '#4a8f52', soft: '#e7f3e6', icon: 'cloak',             desc: '이끼와 이파리가 얽힌 로브 — 숲이 감싸 주는 방어' },
  cleric:      { name: '축복의 사제 예복', theme: '축복',   ink: '#b08a2e', soft: '#f9f0d8', icon: 'golden_armor',      desc: '성광 자수가 놓인 예복 — 축복으로 감싸는 방어' }
};
D.CLASS_ARMOR = CLASS_ARMOR;
function armorInfo(cls){
  const c = cls || (D.game && D.game.hero && D.game.hero.cls) || 'knight';
  return CLASS_ARMOR[c] || CLASS_ARMOR.knight;
}
function armorCard(){
  const st = W.equipState(); const on = st.armorOn; const ar = armorInfo(st.cls);
  return '<div class="eq-card r-common armor' + (on ? ' equipped' : '') + '" data-eq-card="armor" data-armor-cls="' + esc(st.cls) + '">' +
    '<span class="eq-thumb"><img class="chibi-eq-ic" src="assets/icons/chibi/128/' + ar.icon + '.png?v=171" alt="" draggable="false"></span>' +
    '<div class="eq-info"><b>' + esc(ar.name) + '</b><span class="eq-rar r-common eq-armor-chip" data-armor-theme="' + esc(ar.theme) + '" style="color:' + ar.ink + ' !important; background:' + ar.soft + ' !important; border-color:' + ar.ink + ' !important;">' + esc(ar.theme) + '</span>' +
    '<small><span class="eq-delta">' + (on ? '방어 +6 · 체력 +20' : '해제됨 · 가벼운 기본 옷 차림') + '</span></small>' +
    '<small>' + (on ? esc(ar.desc) : '갑옷을 벗고 가볍게 — 3D 모델도 기본 옷으로 바뀌어요') + '</small></div>' +
    '<button type="button" class="eq-act' + (on ? ' off' : '') + '" data-armor-toggle="1">' + (on ? '해제' : '착용') + '</button></div>';
}
function equipHtml(){
  const st = W.equipState(); const cls = st.cls; const g = D.game;
  const items = D.EQUIPS.filter(e => e.cls === cls);
  const card = (e) => {
    const eq = st.equip[e.slot] === e.id; const owned = st.owned(e.id); const lv = D.equipLv(e.id); const R = EQ_RARY[e.rarity] || EQ_RARY.common;
    /* v132: 슬롯·티어별 1:1 치비 아이콘 (D.equipIcon) — 보조 9클래스가 전부 round_shield 로 뜨던 오류 완치 */
    /* v134: 장비 아이콘 = 실제 손에 든 3D GLB 무기·보조 1:1 렌더 PNG (D.equipIconSrc) · v141: 60/60 전 슬롯 3D 아이콘(폴백 0) */
    const thumb = (e.slot === 'weapon' || e.slot === 'shield') ? (D.equipIconSrc ? D.equipIconSrc(e.id) : ('assets/icons/chibi/128/' + D.equipIcon(e.id) + '.png?v=171')) : ('assets/icons/chibi/128/' + armorInfo(cls).icon + '.png?v=171');
    const b = D.equipBonus(e.id);
    const deltas = [];
    if (b.atk) deltas.push('공격 +' + b.atk);
    if (b.def) deltas.push('방어 +' + b.def);
    if (b.hp) deltas.push('체력 +' + b.hp);
    if (b.spd) deltas.push('속도 +' + Number(b.spd.toFixed(2)));
    return '<div class="eq-card ' + R.cls + (eq ? ' equipped' : '') + (owned ? '' : ' locked') + '" data-eq-card="' + e.id + '">' +
      '<span class="eq-thumb"><img class="chibi-eq-ic" src="' + thumb + '" alt="" draggable="false"></span>' +
      '<div class="eq-info"><b>' + esc(e.ko) + (lv > 0 ? ' +' + lv : '') + '</b><span class="eq-rar ' + R.cls + '">' + R.ko + '</span>' +
      '<small>' + (deltas.length ? '<span class="eq-delta">' + deltas.join(' · ') + '</span>' : esc(e.desc)) + '</small>' +
      '</div>' +
      (owned ? '<button type="button" class="eq-act' + (eq ? ' off' : '') + '" data-eq-toggle="' + e.id + '">' + (eq ? '해제' : '장착') + '</button>'
             : '<button type="button" class="eq-act" data-eq-buy="' + e.id + '">' + (UI.icon ? UI.icon('coin') : '') + e.cost + '</button>') +
      (owned ? '<button type="button" class="eq-up' + ((lv < 5 && (g.coins || 0) >= D.upgradeCost(e.id)) ? ' can' : '') + '" data-eq-up="' + e.id + '"' + (lv >= 5 ? ' disabled' : '') + '>' + (lv >= 5 ? 'MAX' : '강화 ' + D.upgradeCost(e.id)) + '</button>' : '') +
      '</div>';
  };
  return '<div class="eq-head">' +
      '<div class="eq-hero"><img src="' + (W.assetThumb ? W.assetThumb('gear:' + cls) : '') + '" alt=""><div><b>' + st.ko + ' 모험가 <em>Lv.' + (Math.max(1, (g.hero || {}).lvl || 1)) + '</em></b><small>' + esc(D.HERO_CLASSES[cls].role) + ' · 장비 강화 Lv.' + st.gearLv + ' · ' + (st.weaponOn ? '무기 착용' : '맨손') + ' / ' + (st.shieldOn ? '보조 장비 착용' : '보조 장비 없음') + ' / ' + (st.armorOn ? '갑옷 착용' : '기본 옷') + '</small></div></div>' +
      '<button type="button" class="v9-btn small" id="eqAllOffBtn" data-eq-alloff="1">전체 해제</button>' +
      '<button type="button" class="v9-btn small solid" id="eqAutoBtn" data-eq-auto="1">'+ (UI.icon ? UI.icon('spark') : '') + '최적 장착</button>' +
      '<button type="button" class="v9-btn small" id="eqClassBtn" data-eq-class="1">'+ (UI.icon ? UI.icon('swap') : '') + '직업 변경</button>' +
    '</div>' +
    '<div class="eq-stats">' +
      '<div class="eq-stat atk"><small>공격 ATK</small><b>' + st.stats.atk + '</b></div>' +
      '<div class="eq-stat def"><small>방어 DEF</small><b>' + st.stats.def + '</b></div>' +
      '<div class="eq-stat hp"><small>최대 체력</small><b>' + st.stats.hp + '</b></div>' +
      '<div class="eq-stat spd"><small>속도 SPD</small><b>' + st.stats.spd + '</b></div>' +
    '</div>' +
    '<div class="eq-section"><h5>' + (UI.icon ? UI.icon('armor') : '') + '갑옷 <em>벗으면 가벼운 기본 옷 차림으로 바뀌어요</em></h5><div class="eq-grid">' + armorCard() + '</div></div>' +
    '<div class="eq-section"><h5>' + (UI.icon ? UI.icon('sword') : '') + '무기 <em>해제하면 기본 공격력의 40%로 싸워요</em></h5><div class="eq-grid">' + items.filter(e => e.slot === 'weapon').map(card).join('') + '</div></div>' +
    '<div class="eq-section"><h5><img class="chibi-eq-ic eq-h-ic" src="assets/icons/chibi/128/royal_crown_helm.png?v=171" alt="" draggable="false">보조 장비 <em>방패·투구·부적으로 방어와 체력을 올려요</em></h5><div class="eq-grid">' + items.filter(e => e.slot === 'shield').map(card).join('') + '</div></div>' +
    '<div class="eq-foot"><span class="eq-stat" style="flex:1;display:flex;justify-content:center;gap:6px;align-items:center">' + (UI.icon ? UI.icon('coin') : '') + '보유 코인 <b>' + (g.coins || 0) + '</b></span></div>';
}
/* v70(#52749): 가방 모달 안에서 바로 보이는 결과 토스트 — 전역 토스트(#toastLayer)는 모달 열림 시 숨김·#hud 스택 아래라 모달 안에 직접 띄운다 */
function bagToast(text){
  try {
    const m = document.getElementById('bagModal'); if (!m) return;
    let el = m.querySelector('.bag-toast');
    if (!el) { el = document.createElement('div'); el.className = 'bag-toast'; el.setAttribute('role', 'status'); m.appendChild(el); }
    el.textContent = text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(() => { el.classList.remove('on'); }, 4000);
  } catch (e) {}
}
/* v127: 장비 교체 즉시 스탯 변화(+N / -N) — ATK · DEF · HP · SPD */
function eqDeltaText(b0, a0){
  b0 = b0 || {}; a0 = a0 || {}; const p = [];
  const s = function(lab, k, digits){ const raw = (a0[k] || 0) - (b0[k] || 0); const d = digits ? Math.round(raw * 100) / 100 : Math.round(raw); if (!d) return; const v = digits ? Math.abs(d).toFixed(digits) : String(Math.abs(d)); p.push(lab + ' ' + (d > 0 ? '+' : '-') + v); };
  s('ATK', 'atk'); s('DEF', 'def'); s('HP', 'hp'); s('SPD', 'spd', 2);
  return p.join(' · ');
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  const tab = t.closest('[data-bag-tab]'); if (tab) { UI._bagTab = tab.getAttribute('data-bag-tab') === 'equip' ? 'equip' : 'items'; try { Sfx().uiSelect && Sfx().uiSelect(); } catch (er) {} UI.renderBag(); return; }
  if (t.closest('#eqClassBtn')) { try { UI.closeBag(); } catch (er) {} if (UI.openCreator) UI.openCreator({ mode: 'switch' }); return; }
  /* v70(#52749): 원터치 최적 장착 — 가방 소지품 탭(#bagAutoEquipBtn) · 장비 탭(#eqAutoBtn) 공용 */
  if (t.closest('#eqAutoBtn, #bagAutoEquipBtn, [data-eq-auto]')) {
    const r = W.autoEquipBest ? W.autoEquipBest() : null;
    if (r && r.ok) {
      if (r.changed) { bagToast('최적 장착 완료! (공격력 +' + r.dAtk + ' / 방어력 +' + r.dDef + ')'); try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (er) {} }
      else bagToast('이미 최고 장비 장착 중');
    }
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  if (t.closest('[data-eq-alloff]')) { const r = W.unequipAll(); if (r && r.ok) UI.toast('장비 전체 해제! 무기·보조 장비·갑옷을 벗었어요 (ATK ' + r.stats.atk + ' · DEF ' + r.stats.def + ')', 'good'); UI.renderBag(); UI.refreshHud && UI.refreshHud(); return; }
  const tg = t.closest('[data-eq-toggle]'); if (tg) {
    const id = tg.getAttribute('data-eq-toggle'); const st = W.equipState(); const e = D.EQUIPS_BY_ID[id];
    const b0 = Object.assign({}, st.stats);
    if (e.slot === 'armor') { const on = !st.armorOn; const r = W.setArmorOn(on); if (r && r.ok) { const dd = eqDeltaText(b0, r.stats); UI.toast((on ? armorInfo(st.cls).name + ' 착용! 방어 ' + r.stats.def : '갑옷 해제 · 가벼운 기본 옷 차림 (방어 ' + r.stats.def + ')') + (dd ? ' · ' + dd : ''), 'good'); } UI.renderBag(); UI.refreshHud && UI.refreshHud(); return; }
    const wasOn = st.equip[e.slot] === id;
    const r = wasOn ? W.unequipItem(e.slot) : W.equipItem(id);
    if (r && r.ok) { const dd = eqDeltaText(b0, r.stats); UI.toast((wasOn ? (e.slot === 'weapon' ? e.ko + ' 해제 · 맨손 (ATK ' + r.stats.atk + ')' : e.ko + ' 해제 · 왼손 비움 (방어 ' + r.stats.def + ')') : e.ko + ' 장착! ATK ' + r.stats.atk) + (dd ? ' · ' + dd : ''), 'good'); } else if (r && r.reason === 'locked') UI.toast('먼저 구매해야 해요 (코인 ' + e.cost + ')', 'warn');
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  const arTg = t.closest('[data-armor-toggle]'); if (arTg) {
    const st = W.equipState(); const on = !st.armorOn; const b0 = Object.assign({}, st.stats); const r = W.setArmorOn(on);
    if (r && r.ok) { const dd = eqDeltaText(b0, r.stats); UI.toast((on ? armorInfo(st.cls).name + ' 착용! 방어 ' + r.stats.def : '갑옷 해제 · 가벼운 기본 옷 차림 (방어 ' + r.stats.def + ')') + (dd ? ' · ' + dd : ''), 'good'); }
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  const by = t.closest('[data-eq-buy]'); if (by) {
    const id = by.getAttribute('data-eq-buy'); const r = W.buyEquip(id); const e = D.EQUIPS_BY_ID[id];
    if (r && r.ok) UI.toast('구매 완료! 「' + e.ko + '」 장착!', 'good'); else if (r) UI.toast(r.reason === 'coins' ? '코인이 부족해요! (필요 ' + e.cost + ')' : '구매할 수 없어요.', 'warn');
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  const up = t.closest('[data-eq-up]'); if (up) {
    const id = up.getAttribute('data-eq-up'); const r = W.upgradeEquip(id); const e = D.EQUIPS_BY_ID[id];
    if (r && r.ok) { UI.toast('「' + e.ko + '」 +' + r.lv + ' 강화! (코인 -' + r.cost + ')', 'good'); try { Sfx().forgeSuccess && Sfx().forgeSuccess(); } catch (er) {} }
    else if (r) UI.toast(r.reason === 'max' ? '이미 최대 강화(+5)예요!' : '코인이 부족해요! (필요 ' + (r.cost || D.upgradeCost(id)) + ')', 'warn');
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
});

/* ================================================================ 4) 직업 변경 · 전체화면 버튼 (#39837/#39938) */
function ensureMenuExtras(){
  const mb = $('#menuBody');
  if (mb && !mb.querySelector('#optClassSwitch')) {
    const row = document.createElement('div'); row.className = 'opt-row';
    row.innerHTML = '<span>캐릭터</span><button type="button" id="optClassSwitch" class="mbtn hero-switch">' + (UI.icon ? UI.icon('swap') : '') + '직업 변경 · 5클래스 캐릭터</button>';
    const anchor = mb.querySelector('#optHudReset') ? mb.querySelector('#optHudReset').closest('.opt-row') : null;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(row, anchor); else mb.appendChild(row);
  }
  if (mb && !mb.querySelector('#optFullscreen')) {
    const row = document.createElement('div'); row.className = 'opt-row';
    row.innerHTML = '<span>화면</span><button type="button" id="optFullscreen" class="mbtn fs-btn" aria-pressed="' + (document.fullscreenElement ? 'true' : 'false') + '">' + (document.fullscreenElement ? '전체화면 끄기' : '전체화면 켜기') + '</button>';
    mb.appendChild(row);
  }
  const grid = document.querySelector('#hudMenu .hm-grid');
  if (grid && !grid.querySelector('#hmClassSwitch')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hm-item'; b.id = 'hmClassSwitch';
    b.innerHTML = (UI.icon ? UI.icon('swap') : '') + '<b>직업 변경</b><small>클래스 변경권 필요</small>';
    grid.insertBefore(b, grid.firstChild);
  }
}
const _renderMenu = UI.renderMenu; UI.renderMenu = function(){ _renderMenu.apply(this, arguments); ensureMenuExtras(); };
const _openMenu = UI.openMenu; UI.openMenu = function(){ _openMenu.apply(this, arguments); ensureMenuExtras(); };
const _openHudMenu = UI.openHudMenu; if (_openHudMenu) UI.openHudMenu = function(){ _openHudMenu.apply(this, arguments); ensureMenuExtras(); };

function fsIcon(){ return ''; } /* v85: 선 SVG 제거 — #hudTR #optFullscreenTop::before 3D 아이콘(assets/ui/menu-fullscreen.png)이 표시됨 */
function fsSync(){D.Fullscreen?.sync();}
UI.toggleFullscreen=function(){return D.Fullscreen?.toggle();};
function placeFullscreenButtons(){
  // 메인 HUD: 설정 옆(우측 상단 툴바)
  const tools = document.querySelector('#hudTR .v9-tr-tools');
  if (tools && !tools.querySelector('#optFullscreenTop')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'optFullscreenTop'; b.className = 'v9-iconbtn fs-btn'; b.setAttribute('aria-label', '전체화면'); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = fsIcon() + '<span>전체화면</span>';
    const menuBtn = tools.querySelector('#btnMenu'); if (menuBtn) tools.insertBefore(b, menuBtn); else tools.appendChild(b);
  }
  fsSync();
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#hmClassSwitch') || t.closest('#optClassSwitch')) { try { Sfx().click && Sfx().click(); } catch (er) {} try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (er) {} try { UI.closeMenu && UI.closeMenu(); } catch (er) {} if (UI.openCreator) UI.openCreator({ mode: 'switch' }); return; }
});

/* ================================================================ 5) 던전 HUD 보조 (방 이름 · 미니맵) */
/* v10.5 (#44240): 하단 공격 버튼을 가리던 보라 알약(.dg-roommap) 제거 → 상단 슬림 바 방 이름 + 지도 접기 토글 */
let _dgMapBound = false;
UI.dungeonHudTick = function(rm){
  const ui = $('#dungeonUI'); if (!ui) return;
  const old = ui.querySelector('.dg-roommap'); if (old) old.remove();
  if (!_dgMapBound) {
    _dgMapBound = true;
    const tg = document.getElementById('dungeonMapToggle');
    if (tg && !tg._bound) { tg._bound = true; tg.addEventListener('click', () => { const col = ui.classList.toggle('map-collapsed'); tg.setAttribute('aria-pressed', col ? 'true' : 'false'); tg.innerHTML = col ? ('지도' + V162_CHEV_UP) : ('지도' + V162_CHEV_DOWN); }); }
    /* v51(41780): 투명 글라스 미니맵 탭 → 확대 보기 토글 */
    const mc = document.getElementById('dungeonMinimap');
    if (mc && !mc._dgBound) { mc._dgBound = true; mc.setAttribute('role', 'button'); mc.setAttribute('aria-label', '던전 미니맵 확대 보기'); mc.setAttribute('tabindex', '0'); const tog = (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} if (W.dungeonToggleMap) W.dungeonToggleMap(); try { Sfx().click && Sfx().click(); } catch (e) {} }; mc.addEventListener('click', tog); mc.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') tog(ev); }); }
  }
};

/* ================================================================ 5.5) 말풍선 (#40034 · #40048 — 아주 작고 은은하게, 최대 3개 · 쿨다운) */
const _PET_LINES = ['냠냠! 간식 어디 있어?', '같이 놀자~!', '오늘 기분 최고야!', '나 안 귀여워?', '쓰다듬어 줘!', '배고파아…', '저기 반짝이는 거 뭐지?'];
const _MOB_LINES_HIT = ['크악!', '아야!', '간다!', '덤벼!', '으르렁!'];
const _MOB_LINES_LOW = ['살려줘…!', '버틸 수가 없어…', '으악 도망쳐!'];
const _MOB_LINES_DIE = ['크윽…', '으악…!', '꺄악…'];
const _MOB_LINES_SPOT = ['누구냐!', '침입자다!', '여긴 못 들어와!'];
UI.say = function(key, text, x, y, z, cam, dur, alive){
  try {
    if (D.game.settings && D.game.settings.showBubbles === false) return false;
    if (UI.worldBubblesBlocked && UI.worldBubblesBlocked()) return false; /* v150(#44069): 모달 열림 중 말풍선 금지 */
    UI._sayLast = UI._sayLast || {}; const now = performance.now(); const _dgMode = !!(D.app && D.app.mode === 'dungeon');
    if (UI._sayLast[key] && now - UI._sayLast[key] < (_dgMode ? 4200 : 11000)) return false;
    /* v172 병렬 5 (#44612·#44622): 월드 말풍선은 전역 동시 최대 1개 — 새 말풍선이 이전 것(요정·마을주민·다른 펫·적)을 최신 우선으로 교체 */
    if (typeof UI.clearWorldBubble === 'function') UI.clearWorldBubble();
    else { (UI._bubbles || []).forEach(b => { try { b.el.remove(); } catch (e) {} }); UI._bubbles.length = 0; }
    if (!cam || !UI.bubbleAt) return false;
    UI._sayLast[key] = now; UI.bubbleAt(String(text).slice(0, 22), x, y, z, cam, dur || 1.8, alive); return true;
  } catch (e) { return false; }
};
W.say = UI.say;
let _fieldSayT = 0;
setInterval(() => {
  try {
    if (!D.app || D.app.mode !== 'field') return;
    const Fd = W.field; if (!Fd || !Fd.cam) return;
    const now = performance.now(); if (now - _fieldSayT < 2600) return; _fieldSayT = now;
    const P = Fd.player; if (!P) return;
    let cam = Fd.cam;
    // 1) 가까운 야생 몬스터 (스팟/저체력/피격)
    const pool = (W.wildV93 && W.wildV93.pool) || [];
    const near = pool.filter(M => M.active && !M.dying && M.m && Math.hypot(M.x - P.x, M.z - P.z) < 15);
    if (near.length) {
      const M = near[(Math.random() * near.length) | 0]; const k = 'mob' + (M.ph != null ? M.ph : Math.floor(M.x * 3 + M.z * 5));
      let txt = null, key = k, y = 2.2;
      if (M.hp != null && M.maxHp && M.hp / M.maxHp < 0.25) { txt = _MOB_LINES_LOW[(Math.random() * _MOB_LINES_LOW.length) | 0]; key = k + ':low'; }
      else if (M.aggro || M.state === 'chase' || M.state === 'atk') { txt = _MOB_LINES_SPOT[(Math.random() * _MOB_LINES_SPOT.length) | 0]; key = k + ':spot'; }
      if (txt) UI.say(key, txt, M.x, y, M.z, cam, 1.7);
    }
    // 2) 가까운 야생 펫 (놀이/간식)
    if (Fd.wild && Fd.wild.length && Math.random() < 0.6) {
      const w = Fd.wild.filter(q => q.pet && q.pet.group && q.pet.group.visible && Math.hypot(q.x - P.x, q.z - P.z) < 12)[0];
      if (w) UI.say('pet:' + w.key, _PET_LINES[(Math.random() * _PET_LINES.length) | 0], w.x, 1.9, w.z, cam, 1.9, function(){ return !!(w.pet && w.pet.group && w.pet.group.visible && w.pet.group.parent); });
    }
  } catch (e) {}
}, 2200);

/* ================================================================ 6) 초기화 */
UI.initV95 = function(){
  patchVfxAssets();
  try { placeFullscreenButtons(); } catch (e) {}
  try { ensureMenuExtras(); } catch (e) {}
  try { bakeEquips(); } catch (e) {}
  try {
    const api = window.FANTASY && window.FANTASY.api; if (api) {
      api.equipState = () => { const s = W.equipState(); return { cls: s.cls, weapon: s.equip.weapon, shield: s.equip.shield, stats: s.stats, bonus: s.bonus, tab: UI._bagTab, weaponOn: s.weaponOn, shieldOn: s.shieldOn, armorOn: s.armorOn, bareHand: s.bareHand, bareShield: s.bareShield }; };
      api.equipItem = (id) => W.equipItem(id);
      api.unequipItem = (slot) => W.unequipItem(slot);
      api.unequipAll = () => W.unequipAll();
      api.setWeaponOn = (on) => W.setWeaponOn(on); api.setArmorOn = (on) => W.setArmorOn(on);
      api.equipProbe = () => { const s = W.equipState(); const Fd = W.field; const h = Fd && Fd.hero; let ins = null; try { ins = h && h.inspect ? h.inspect() : null; } catch (e) {} const g = W.heroGear(); return { weaponOn: s.weaponOn, armorOn: s.armorOn, atk: s.stats.atk, def: s.stats.def, weapon: s.weapon ? s.weapon.ko : '맨손', gearAtk: g.atk, gearWeapon: g.weapon, inspect: ins, heroVisible: !!(h && h.group && h.group.visible), heroInScene: !!(h && h.group && h.group.parent) }; };
      api.upgradeEquip = (id) => W.upgradeEquip(id);
      api.bagTab = (t) => { UI._bagTab = t; UI.renderBag(); return UI._bagTab; };
      api.mood = () => ({ mood: window.GameAudio.getMood ? window.GameAudio.getMood() : null, field: W.fieldMood(), bgm: window.GameAudio.status ? window.GameAudio.status().bgm : null });
      api.toggleFullscreen = () => UI.toggleFullscreen();
    }
  } catch (e) {}
};
/* 로딩 완료 후 한 번 더 (vfx 대체 텍스처 · 장비 썸네일) */
setTimeout(() => { try { patchVfxAssets(); } catch (e) {} try { placeFullscreenButtons(); } catch (e) {} }, 1500);
setTimeout(() => { try { bakeEquips(); } catch (e) {} }, 3500);

})(window.CPL);
