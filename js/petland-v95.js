/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.5 — 존별 BGM 무드 · 절차적 VFX 텍스처 · 장비(가방) 탭 · 직업 변경 · 전체화면 · 던전 HUD 보조 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ================================================================ 1) 존별 BGM 무드 (#39826) */
W.zoneMoodFor = function(id){
  const t = D.game.time; const isNight = (t >= 0.62 && t < 0.88) || t >= 0.88 || t < 0.08;
  if (id === 'citadel') return 'citadel';
  if (id === 'forest' || id === 'deepforest') return isNight ? 'night' : 'forest';
  if (id === 'lake' || id === 'pond') return isNight ? 'night' : 'lake';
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
  const g = (r0, r1, stops) => { const gr = x.createRadialGradient(48, 48, r0, 48, 48, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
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
    x.translate(48, 48); x.fillStyle = g(0, 44, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; x.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); x.lineTo(Math.cos(a + Math.PI / 4) * 12, Math.sin(a + Math.PI / 4) * 12); } x.closePath(); x.fill();
  } else if (kind === 'slash') {
    x.translate(48, 48); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.lineCap = 'round';
    x.beginPath(); x.arc(0, 0, 34, -2.5, -0.7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 28, -2.4, -0.8); x.stroke();
  } else {
    // 8각 글로시 스타 (star_01/06/08)
    x.translate(48, 48); x.fillStyle = g(0, 46, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);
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
const EQ_RARY = { common: { ko: '커먼', cls: 'r-common' }, rare: { ko: '레어', cls: 'r-rare' }, epic: { ko: '에픽', cls: 'r-epic' }, legend: { ko: '전설', cls: 'r-legend' } };
function mkWeapons(cls){
  const C = D.HERO_CLASSES[cls];
  return [
    { id: cls + '_w0', slot: 'weapon', cls, ko: C.weapon, rarity: 'common', style: 'A', tier: 1, atk: 0, def: 0, hp: 0, spd: 0, cost: 0, desc: '처음부터 들고 있는 기본 무기' },
    { id: cls + '_w1', slot: 'weapon', cls, ko: '단단한 ' + C.weapon.replace(/^.*?(검|도끼|봉|단검|활)$/, '$1'), rarity: 'rare', style: 'B', tier: 3, atk: 6, def: 0, hp: 0, spd: 0, cost: 120, desc: '강화된 손잡이와 빛나는 날 — 공격 +6' },
    { id: cls + '_w2', slot: 'weapon', cls, ko: '전설의 ' + C.weapon.replace(/^.*?(검|도끼|봉|단검|활)$/, '$1'), rarity: 'legend', style: 'C', tier: 6, atk: 15, def: 2, hp: 10, spd: 2, cost: 320, desc: '황금빛 룬이 타오르는 전설 장비 — 공격 +15' }
  ];
}
function mkOffhand(cls){
  const names = { knight: ['나무 원형 방패', '강철 기사 방패'], barbarian: ['가죽 목제 방패', '룬 문양 방패'], mage: ['마력 수정', '별빛 수정'], rogue: ['독묻은 단검', '그림자 보조검'], ranger: ['화살통', '바람의 화살통'] };
  const arr = names[cls] || names.knight;
  return [
    { id: cls + '_s0', slot: 'shield', cls, ko: arr[0], rarity: 'common', style: 'A', tier: 1, atk: 0, def: 4, hp: 10, spd: 0, cost: 0, desc: '방어 +4 · 체력 +10' },
    { id: cls + '_s1', slot: 'shield', cls, ko: arr[1], rarity: 'epic', style: 'B', tier: 4, atk: 2, def: 12, hp: 26, spd: 1, cost: 220, desc: '방어 +12 · 체력 +26 · 공격 +2' }
  ];
}
D.EQUIPS = [];
D.HERO_ORDER.forEach(cls => { mkWeapons(cls).forEach(e => D.EQUIPS.push(e)); mkOffhand(cls).forEach(e => D.EQUIPS.push(e)); });
D.EQUIPS_BY_ID = {}; D.EQUIPS.forEach(e => D.EQUIPS_BY_ID[e.id] = e);
D.defaultEquip = function(cls){ return { weapon: cls + '_w0', shield: cls + '_s0' }; };
D.equipLv = function(id){ const g = D.game.hero || {}; return Math.max(0, ((g.equipLv || {})[id]) || 0); };
D.equipBonus = function(id){ const e = D.EQUIPS_BY_ID[id]; if (!e) return { atk: 0, def: 0, hp: 0, spd: 0 }; const lv = D.equipLv(id); return { atk: e.atk + lv * 2, def: e.def + lv * 1, hp: e.hp + lv * 4, spd: e.spd + (lv > 0 ? 0.3 * lv : 0) }; };
D.upgradeCost = function(id){ const lv = D.equipLv(id); return 40 + lv * 35; };
W.equipState = function(){
  const h = D.game.hero || {}; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  if (D.EQUIPS_BY_ID[eq.weapon] == null || D.EQUIPS_BY_ID[eq.weapon].cls !== cls) eq.weapon = cls + '_w0';
  if (D.EQUIPS_BY_ID[eq.shield] == null || D.EQUIPS_BY_ID[eq.shield].cls !== cls) eq.shield = cls + '_s0';
  h.equip = eq;
  const w = D.equipBonus(eq.weapon), s = D.equipBonus(eq.shield);
  const g = W.heroBaseGear ? W.heroBaseGear() : (W._heroGearBase ? W._heroGearBase() : null);
  const base = g || { atk: 12, gearLv: 1, cls };
  const bonus = { atk: w.atk + s.atk, def: w.def + s.def, hp: w.hp + s.hp, spd: w.spd + s.spd };
  const gearLv = Math.max(1, h.gearLv || 1);
  return {
    cls, ko: (D.HERO_CLASSES[cls] || {}).ko || cls, equip: eq,
    weapon: D.EQUIPS_BY_ID[eq.weapon], shield: D.EQUIPS_BY_ID[eq.shield],
    stats: { atk: base.atk + bonus.atk, def: 6 + bonus.def, hp: 100 + bonus.hp + (gearLv - 1) * 8, spd: +((D.HERO_CLASSES[cls] || {}).spd || 7.4 + bonus.spd).toFixed(1) },
    bonus, gearLv, glow: Math.min(1, (gearLv - 1) * 0.28 + (D.EQUIPS_BY_ID[eq.weapon].rarity === 'legend' ? 0.45 : 0)),
    owned(id){ const e = D.EQUIPS_BY_ID[id]; if (!e) return false; if (e.cost === 0) return true; return !!(D.game.hero && D.game.hero.owned && D.game.hero.owned[id]); }
  };
};
function refreshHeroNow(){
  try { if (W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {}
  try {
    const G = W.dungeon; if (G && G.scene && G.hero) { G.scene.remove(G.hero.group); G.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null; if (G.hero) { G.scene.add(G.hero.group); G.hero.group.position.set(G.player.x, 0, G.player.z); } }
  } catch (e) {}
}
W.equipItem = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  if (e.cls !== (h.cls || 'knight')) return { ok: false, reason: 'class' };
  const eq = Object.assign(D.defaultEquip(h.cls || 'knight'), h.equip || {});
  if (!(e.cost === 0 || (h.owned && h.owned[id]))) return { ok: false, reason: 'locked', cost: e.cost };
  eq[e.slot] = id; h.equip = eq; D.save(); refreshHeroNow();
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (er) {}
  return { ok: true, slot: e.slot, id, stats: W.equipState().stats };
};
W.unequipItem = function(slot){
  const h = D.game.hero || {}; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  const def = D.defaultEquip(cls); eq[slot === 'shield' ? 'shield' : 'weapon'] = slot === 'shield' ? def.shield : def.weapon; h.equip = eq; D.save(); refreshHeroNow();
  return { ok: true, slot };
};
W.buyEquip = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.owned = h.owned || {};
  if (h.owned[id] || e.cost === 0) return { ok: true, already: true };
  if ((D.game.coins || 0) < e.cost) return { ok: false, reason: 'coins', cost: e.cost };
  D.game.coins -= e.cost; h.owned[id] = true; D.save();
  return W.equipItem(id);
};
W.upgradeEquip = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.owned = h.owned || {};
  if (!(e.cost === 0 || h.owned[id])) return { ok: false, reason: 'locked' };
  const lv = D.equipLv(id); if (lv >= 5) return { ok: false, reason: 'max' };
  const cost = D.upgradeCost(id); if ((D.game.coins || 0) < cost) return { ok: false, reason: 'coins', cost };
  D.game.coins -= cost; h.equipLv = h.equipLv || {}; h.equipLv[id] = lv + 1; D.save(); refreshHeroNow();
  try { Sfx().anvil && Sfx().anvil(); } catch (er) {}
  return { ok: true, id, lv: lv + 1, cost };
};

/* 장비 3D 썸네일 베이킹 (실제 makeClassHero 소품/방패 그룹 렌더) */
let _eqRig = null;
function bakeEquips(){
  W._thumbs = W._thumbs || {};
  try {
    if (!_eqRig) {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(96, 96, false); r.outputEncoding = THREE.sRGBEncoding;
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
  } catch (e) {}
}

/* heroGear 래핑: 장비 보너스 합산 + 장비 룩(무기 스타일) 전달 */
const _heroGearBase = W.heroGear;
W._heroGearBase = _heroGearBase;
W.heroGear = function(){
  const g = _heroGearBase.apply(this, arguments);
  try {
    const st = W.equipState();
    g.atk = g.atk + st.bonus.atk; g.def = st.stats.def; g.hpMax = st.stats.hp; g.spd = +(g.spd + st.bonus.spd).toFixed(2);
    g.weapon = st.weapon.ko + (st.weapon.rarity !== 'common' ? ' (+' + D.equipLv(st.weapon.id) * 2 + ')' : '');
    g.equipStyle = st.weapon.style; g.shieldStyle = st.shield.style; g.equipWeapon = st.weapon.id; g.equipShield = st.shield.id;
    g.glow = Math.min(1, (g.gearLv - 1) * 0.28 + (st.weapon.rarity === 'legend' ? 0.4 : st.weapon.rarity === 'epic' ? 0.25 : st.weapon.rarity === 'rare' ? 0.15 : 0));
  } catch (e) {}
  return g;
};

/* ---------------- 가방 UI: 장비 탭 ---------------- */
UI._bagTab = 'items';
const _renderBag = UI.renderBag;
UI.renderBag = function(){
  const body = $('#bagBody'); if (!body) { return _renderBag.apply(this, arguments); }
  const tab = UI._bagTab || 'items';
  if (tab !== 'equip') {
    _renderBag.apply(this, arguments);
    const tabs = '<div class="bag-tabs"><button type="button" class="bag-tab on" data-bag-tab="items">' + (UI.icon ? UI.icon('bag') : '') + '소지품</button><button type="button" class="bag-tab" data-bag-tab="equip">' + (UI.icon ? UI.icon('sword') : '') + '장비</button></div>';
    body.innerHTML = tabs + body.innerHTML;
    return;
  }
  body.innerHTML = '<div class="bag-tabs"><button type="button" class="bag-tab" data-bag-tab="items">' + (UI.icon ? UI.icon('bag') : '') + '소지품</button><button type="button" class="bag-tab on" data-bag-tab="equip">' + (UI.icon ? UI.icon('sword') : '') + '장비</button></div>' + equipHtml();
};
function equipHtml(){
  const st = W.equipState(); const cls = st.cls; const g = D.game;
  const items = D.EQUIPS.filter(e => e.cls === cls);
  const card = (e) => {
    const eq = st.equip[e.slot] === e.id; const owned = st.owned(e.id); const lv = D.equipLv(e.id); const R = EQ_RARY[e.rarity] || EQ_RARY.common;
    const thumb = (W.assetThumb && W.assetThumb('eq:' + e.id)) || '';
    const b = D.equipBonus(e.id);
    const deltas = []; if (e.atk) deltas.push('공격 +' + e.atk); if (e.def) deltas.push('방어 +' + e.def); if (e.hp) deltas.push('체력 +' + e.hp); if (e.spd) deltas.push('속도 +' + e.spd);
    return '<div class="eq-card ' + R.cls + (eq ? ' equipped' : '') + (owned ? '' : ' locked') + '" data-eq-card="' + e.id + '">' +
      '<span class="eq-thumb">' + (thumb ? '<img src="' + thumb + '" alt="">' : (UI.icon ? UI.icon(e.slot === 'weapon' ? 'sword' : 'passive') : '')) + '</span>' +
      '<div class="eq-info"><b>' + esc(e.ko) + (lv > 0 ? ' +' + lv : '') + '</b><span class="eq-rar ' + R.cls + '">' + R.ko + '</span>' +
      '<small>' + (deltas.length ? '<span class="eq-delta">' + deltas.join(' · ') + '</span>' : esc(e.desc)) + '</small>' +
      (lv > 0 ? '<small>강화 보너스 +' + (lv * 2) + ' 공격 / +' + lv + ' 방어</small>' : '') + '</div>' +
      (owned ? '<button type="button" class="eq-act' + (eq ? ' off' : '') + '" data-eq-toggle="' + e.id + '">' + (eq ? '해제' : '장착') + '</button>'
             : '<button type="button" class="eq-act" data-eq-buy="' + e.id + '">' + (UI.icon ? UI.icon('coin') : '') + e.cost + '</button>') +
      (owned ? '<button type="button" class="eq-up' + ((lv < 5 && (g.coins || 0) >= D.upgradeCost(e.id)) ? ' can' : '') + '" data-eq-up="' + e.id + '"' + (lv >= 5 ? ' disabled' : '') + '>' + (lv >= 5 ? 'MAX' : '강화 ' + D.upgradeCost(e.id)) + '</button>' : '') +
      '</div>';
  };
  return '<div class="eq-head">' +
      '<div class="eq-hero"><img src="' + (W.assetThumb ? W.assetThumb('gear:' + cls) : '') + '" alt=""><div><b>' + st.ko + ' 모험가 <em>Lv.' + (Math.max(1, (g.hero || {}).lvl || 1)) + '</em></b><small>' + esc(D.HERO_CLASSES[cls].role) + ' · 장비 강화 Lv.' + st.gearLv + '</small></div></div>' +
      '<button type="button" class="v9-btn small solid" id="eqClassBtn" data-eq-class="1">' + (UI.icon ? UI.icon('swap') : '') + '직업 변경</button>' +
    '</div>' +
    '<div class="eq-stats">' +
      '<div class="eq-stat atk"><small>공격 ATK</small><b>' + st.stats.atk + '</b></div>' +
      '<div class="eq-stat def"><small>방어 DEF</small><b>' + st.stats.def + '</b></div>' +
      '<div class="eq-stat hp"><small>체력 HP</small><b>' + st.stats.hp + '</b></div>' +
      '<div class="eq-stat spd"><small>속도 SPD</small><b>' + st.stats.spd + '</b></div>' +
    '</div>' +
    '<div class="eq-section"><h5>' + (UI.icon ? UI.icon('sword') : '') + '무기 <em>장착하면 3D 손모델이 바로 바뀌어요</em></h5><div class="eq-grid">' + items.filter(e => e.slot === 'weapon').map(card).join('') + '</div></div>' +
    '<div class="eq-section"><h5>' + (UI.icon ? UI.icon('passive') : '') + '보조 장비 · 방패 <em>방어와 체력을 올려요</em></h5><div class="eq-grid">' + items.filter(e => e.slot === 'shield').map(card).join('') + '</div></div>' +
    '<div class="eq-foot"><span class="eq-stat" style="flex:1;display:flex;justify-content:center;gap:6px;align-items:center">' + (UI.icon ? UI.icon('coin') : '') + '보유 코인 <b>' + (g.coins || 0) + '</b></span></div>';
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  const tab = t.closest('[data-bag-tab]'); if (tab) { UI._bagTab = tab.getAttribute('data-bag-tab') === 'equip' ? 'equip' : 'items'; try { Sfx().uiSelect && Sfx().uiSelect(); } catch (er) {} UI.renderBag(); return; }
  if (t.closest('#eqClassBtn')) { try { UI.closeBag(); } catch (er) {} if (UI.openCreator) UI.openCreator({ mode: 'switch' }); return; }
  const tg = t.closest('[data-eq-toggle]'); if (tg) {
    const id = tg.getAttribute('data-eq-toggle'); const st = W.equipState(); const e = D.EQUIPS_BY_ID[id];
    const r = st.equip[e.slot] === id ? W.unequipItem(e.slot) : W.equipItem(id);
    if (r && r.ok) { UI.toast(e.ko + (st.equip[e.slot] === id ? ' 해제 · 기본 장비로 교체' : ' 장착! ATK ' + r.stats.atk), 'good'); } else if (r && r.reason === 'locked') UI.toast('먼저 구매해야 해요 (코인 ' + e.cost + ')', 'warn');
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
    b.innerHTML = (UI.icon ? UI.icon('swap') : '') + '<b>직업 변경</b><small>5클래스 캐릭터 선택</small>';
    grid.insertBefore(b, grid.firstChild);
  }
}
const _renderMenu = UI.renderMenu; UI.renderMenu = function(){ _renderMenu.apply(this, arguments); ensureMenuExtras(); };
const _openMenu = UI.openMenu; UI.openMenu = function(){ _openMenu.apply(this, arguments); ensureMenuExtras(); };
const _openHudMenu = UI.openHudMenu; if (_openHudMenu) UI.openHudMenu = function(){ _openHudMenu.apply(this, arguments); ensureMenuExtras(); };

function fsIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'; }
function fsSync(){ document.querySelectorAll('#optFullscreenTop').forEach(b => { const on = !!document.fullscreenElement; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? '전체화면 끄기' : '전체화면 켜기'); b.classList.toggle('on', on); }); const m = document.querySelector('#menuBody #optFullscreen'); if (m) { m.textContent = document.fullscreenElement ? '전체화면 끄기' : '전체화면 켜기'; m.setAttribute('aria-pressed', document.fullscreenElement ? 'true' : 'false'); } }
UI.toggleFullscreen = function(){
  try {
    if (!document.fullscreenElement) { const el = document.documentElement; const p = el.requestFullscreen ? el.requestFullscreen() : null; if (p && p.catch) p.catch(() => {}); }
    else if (document.exitFullscreen) document.exitFullscreen();
  } catch (e) {}
  setTimeout(fsSync, 120); return !!document.fullscreenElement;
};
function placeFullscreenButtons(){
  // 메인 HUD: 설정 옆(우측 상단 툴바)
  const tools = document.querySelector('#hudTR .v9-tr-tools');
  if (tools && !tools.querySelector('#optFullscreenTop')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'optFullscreenTop'; b.className = 'v9-iconbtn fs-btn'; b.setAttribute('aria-label', '전체화면'); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = fsIcon() + '<span>전체화면</span>';
    const menuBtn = tools.querySelector('#btnMenu'); if (menuBtn) tools.insertBefore(b, menuBtn); else tools.appendChild(b);
  }
  // 타이틀 화면: 우측 상단
  const ts = $('#titleScr') || $('#title'); if (ts && !ts.querySelector('#optFullscreenTop')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'optFullscreenTop'; b.className = 'fs-btn title-fs'; b.setAttribute('aria-label', '전체화면'); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = fsIcon(); ts.appendChild(b);
  }
  fsSync();
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#optFullscreenTop') || t.closest('#optFullscreen')) { try { Sfx().click && Sfx().click(); } catch (er) {} UI.toggleFullscreen(); return; }
  if (t.closest('#hmClassSwitch') || t.closest('#optClassSwitch')) { try { Sfx().click && Sfx().click(); } catch (er) {} try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (er) {} try { UI.closeMenu && UI.closeMenu(); } catch (er) {} if (UI.openCreator) UI.openCreator({ mode: 'switch' }); return; }
});
document.addEventListener('fullscreenchange', fsSync);

/* ================================================================ 5) 던전 HUD 보조 (방 이름 · 미니맵) */
let _dgPill = null;
UI.dungeonHudTick = function(rm){
  const ui = $('#dungeonUI'); if (!ui) return;
  if (!_dgPill || !document.body.contains(_dgPill)) { _dgPill = document.createElement('div'); _dgPill.className = 'dg-roommap'; ui.appendChild(_dgPill); }
  const st = W.dungeonState ? W.dungeonState() : null; if (!st) return;
  const r = rm || (st.rooms && st.rooms[st.roomNow]);
  if (r) { const txt = '🗺 '; }
  const txt = (r ? r.ko : '고대 입구') + ' · 방문 ' + st.rooms.filter(q => q.visited).length + '/' + st.roomCount + ' · 남은 해골 ' + st.mobs.alive;
  if (_dgPill.textContent !== txt) _dgPill.textContent = txt;
};

/* ================================================================ 5.5) 말풍선 (#40034 · #40048 — 아주 작고 은은하게, 최대 3개 · 쿨다운) */
const _PET_LINES = ['냠냠! 간식 어디 있어?', '같이 놀자~!', '오늘 기분 최고야!', '나 안 귀여워?', '쓰다듬어 줘!', '배고파아…', '저기 반짝이는 거 뭐지?'];
const _MOB_LINES_HIT = ['크악!', '아야!', '간다!', '덤벼!', '으르렁!'];
const _MOB_LINES_LOW = ['살려줘…!', '버틸 수가 없어…', '으악 도망쳐!'];
const _MOB_LINES_DIE = ['크윽…', '으악…!', '꺄악…'];
const _MOB_LINES_SPOT = ['누구냐!', '침입자다!', '여긴 못 들어와!'];
UI.say = function(key, text, x, y, z, cam, dur){
  try {
    if (D.game.settings && D.game.settings.showBubbles === false) return false;
    UI._sayLast = UI._sayLast || {}; const now = performance.now();
    if (UI._sayLast[key] && now - UI._sayLast[key] < 11000) return false;
    if ((UI._bubbles || []).length >= 3) return false;
    if (!cam || !UI.bubbleAt) return false;
    UI._sayLast[key] = now; UI.bubbleAt(String(text).slice(0, 22), x, y, z, cam, dur || 1.8); return true;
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
      if (w) UI.say('pet:' + w.key, _PET_LINES[(Math.random() * _PET_LINES.length) | 0], w.x, 1.9, w.z, cam, 1.9);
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
      api.equipState = () => { const s = W.equipState(); return { cls: s.cls, weapon: s.equip.weapon, shield: s.equip.shield, stats: s.stats, bonus: s.bonus, tab: UI._bagTab }; };
      api.equipItem = (id) => W.equipItem(id);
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
