/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — MEGA PACK Core
   세이브 v25 · 144 색 변종 도감 · 4단계 크기 티어 · 변종/티어 패시브 · 3D 틴트/오라/모션 ·
   신규 7게임 메타 등록 · 공용 피버/색종이/사운드 헬퍼 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const Sfx = () => window.GameAudio || {};

/* ================================================================ 0) 버전 · 세이브 키 */
D.VERSION = '10.8.0';
D.SAVE_KEY = 'cube-pet-land-v37-save';
D.SAVE_VERSION = 37;
D.LEGACY_SAVE_KEYS = ['cube-pet-land-v34-save', 'cube-pet-land-v33-save', 'cube-pet-land-v32-save', 'cube-pet-land-v31-save', 'cube-pet-land-v30-save', 'cube-pet-land-v29-save', 'cube-pet-land-v28-save', 'cube-pet-land-v27-save', 'cube-pet-land-v26-save', 'cube-pet-land-v25-save', 'cube-pet-land-v24-save', 'cube-pet-land-v23-save', 'cube-pet-land-v22-save', 'cube-pet-land-v21-save', 'cube-pet-land-v20-save', 'cube-pet-land-v19-save'];

/* ================================================================ 1) 144 색 변종 도감 (24 × 6) */
D.PET_COLORS = [
  { id: 'basic',      ko: '기본',      hex: '#f4f6fb', tint: null,     mix: 0,    hpMul: 1.00, atkMul: 1.00, spdMul: 1.00, bias: '표준형 — 모든 능력치 기본',             bonus: '기본' },
  { id: 'strawberry', ko: '딸기핑크',  hex: '#ff5c9e', tint: 0xff5c9e, mix: 0.56, hpMul: 1.12, atkMul: 1.00, spdMul: 1.00, bias: '체력 +12% · 회복력 최강',                bonus: 'HP +12%' },
  { id: 'mint',       ko: '민트',      hex: '#2fe6a8', tint: 0x2fe6a8, mix: 0.56, hpMul: 1.00, atkMul: 1.05, spdMul: 1.08, bias: '공격 +5% · 이동/공속 +8%',              bonus: 'ATK +5% · SPD +8%' },
  { id: 'gold',       ko: '골드',      hex: '#ffc83d', tint: 0xffc83d, mix: 0.52, hpMul: 1.05, atkMul: 1.05, spdMul: 1.00, bias: '전 능력치 +5% · 코인 획득 +12%',         bonus: 'ALL +5% · 코인 +12%' },
  { id: 'moon',       ko: '달빛퍼플',  hex: '#8a63ff', tint: 0x8a63ff, mix: 0.56, hpMul: 1.00, atkMul: 1.12, spdMul: 1.02, bias: '공격 +12% · 치명타 +8%',                  bonus: 'ATK +12% · 치명 +8%' },
  { id: 'emerald',    ko: '에메랄드',  hex: '#1fd66c', tint: 0x1fd66c, mix: 0.56, hpMul: 1.06, atkMul: 1.04, spdMul: 1.04, bias: '전 능력치 +4~6% · 경험치/드랍 +10%',      bonus: 'ALL +5% · EXP +10%' }
];
D.PET_COLOR_ORDER = D.PET_COLORS.map(c => c.id);
D.PET_COLOR_BY_ID = {}; D.PET_COLORS.forEach(c => D.PET_COLOR_BY_ID[c.id] = c);
D.PET_VARIANT_TOTAL = D.PET_KEYS.length * D.PET_COLORS.length; // 144
D.normColor = function(c){ return D.PET_COLOR_BY_ID[c] ? c : 'basic'; };
D.petColorsOwned = function(key){ const s = new Set(); (D.game.captured || []).forEach(c => { if (c.key === key) s.add(D.normColor(c.color)); }); return s; };
D.nextVariantColor = function(key){
  const own = D.petColorsOwned(key);
  if (!own.has('basic')) return 'basic';
  const miss = D.PET_COLOR_ORDER.filter(id => !own.has(id));
  if (miss.length) return miss[0];
  return D.PET_COLOR_ORDER[(Math.random() * D.PET_COLOR_ORDER.length) | 0];
};
D.variantCount = function(){ const s = new Set(); (D.game.captured || []).forEach(c => s.add(c.key + '|' + D.normColor(c.color))); return s.size; };
D.variantOwned = function(key, color){ return D.petColorsOwned(key).has(D.normColor(color)); };
D.rainbowMasterCount = function(){ return D.PET_KEYS.filter(k => D.petColorsOwned(k).size >= D.PET_COLORS.length).length; };

/* 4단계 크기 티어 (아기 0.85× · 기본 1.0× · 대왕 1.25× · 각성 1.40×) */
D.PET_TIERS = [
  { id: 'baby',     ko: '아기', scale: 0.85, minLv: 1,  hpMul: 1.00, atkMul: 1.00, spdMul: 1.00, color: '#7fe0ff', desc: '갓 태어난 앙증맞은 모습' },
  { id: 'basic',    ko: '기본', scale: 1.00, minLv: 5,  hpMul: 1.06, atkMul: 1.06, spdMul: 1.00, color: '#b9f27c', desc: '씩씩하게 자란 모습' },
  { id: 'king',     ko: '대왕', scale: 1.25, minLv: 12, hpMul: 1.14, atkMul: 1.14, spdMul: 1.03, color: '#ffc83d', desc: '위풍당당 대왕급 — 모든 능력치 +14%' },
  { id: 'awakened', ko: '각성', scale: 1.40, minLv: 20, hpMul: 1.25, atkMul: 1.25, spdMul: 1.06, color: '#ff5cd0', desc: '전설 각성! 전 능력치 +25% · 무지개 오라' }
];
D.PET_TIER_ORDER = ['baby', 'basic', 'king', 'awakened'];
D.PET_TIER_BY_ID = {}; D.PET_TIERS.forEach(t => D.PET_TIER_BY_ID[t.id] = t);
D.petTierIdx = function(ent){
  const lv = (ent && ent.lvl) || 1; let idx = lv < 5 ? 0 : lv < 12 ? 1 : lv < 20 ? 2 : 3;
  const au = ent && ent.aura && ent.aura !== 'none' ? (D.AURA[ent.aura] || {}).tier || 0 : 0;
  if (au >= 3) idx = Math.max(idx, 3); else if (au === 2) idx = Math.max(idx, 1);
  return idx;
};
D.petTier = function(ent){ return D.PET_TIERS[D.petTierIdx(ent)]; };

/* 변종 · 티어 패시브가 반영된 능력치 */
const _petMaxHp = D.petMaxHp, _petAtk = D.petAtk, _petSpeed = D.petSpeed;
D.petMaxHp = function(ent){
  let v = _petMaxHp(ent); const c = D.PET_COLOR_BY_ID[D.normColor(ent.color)]; const t = D.petTier(ent);
  v = Math.round(v * (c ? c.hpMul : 1) * t.hpMul); return v;
};
D.petAtk = function(ent){
  let v = _petAtk(ent); const c = D.PET_COLOR_BY_ID[D.normColor(ent.color)]; const t = D.petTier(ent);
  v = Math.round(v * (c ? c.atkMul : 1) * t.atkMul); return v;
};
D.petSpeed = function(ent){
  let v = _petSpeed(ent); const c = D.PET_COLOR_BY_ID[D.normColor(ent.color)]; const t = D.petTier(ent);
  return +(v * (c ? c.spdMul : 1) * t.spdMul).toFixed(3);
};

/* ================================================================ 2) v25 세이브 확장 */
D.v96DefaultShop = function(){
  return {
    tickets: 3, gems: 120, bought: {}, spin: 0,
    passXp: 0, passTier: 0, passPremium: false, passClaimed: [],
    loginDay: 0, loginDate: '', loginClaimed: [],
    starter: false,
    clsChange: 0, nameChange: 0,
    exchangeCount: 0, rareDrops: 0, legendDrops: 0
  };
};
const _defaultGame96 = D.defaultGame;
D.defaultGame = function(){
  const g = _defaultGame96();
  g.shop = D.v96DefaultShop();
  g.gacha = Object.assign({ pulls: 0, lastBest: '', worst: 0, pity: { rare: 0, epic: 0, legend: 0 } }, g.gacha || {});
  g.storyAI = { questId: null, questStep: 0, tone: 'friend', chatN: 0, buff: null, affinity: {} };
  Object.keys(D.NEW_GAME_DEFS || {}).forEach(id => {
    g.arcade.games[id] = { best: 0, stars: {}, plays: 0, wins: 0, clears: 0, pity: 0, claimed: {}, bestScore: 0 };
  });
  return g;
};
D.ensureV96 = function(){
  const g = D.game; if (!g) return;
  g.shop = Object.assign(D.v96DefaultShop(), g.shop || {});
  g.gacha = Object.assign({ pulls: 0, lastBest: '', worst: 0, pity: { rare: 0, epic: 0, legend: 0 } }, g.gacha || {});
  g.gacha.pity = Object.assign({ rare: 0, epic: 0, legend: 0 }, g.gacha.pity || {});
  g.storyAI = Object.assign({ questId: null, questStep: 0, tone: 'friend', chatN: 0, buff: null, affinity: {} }, g.storyAI || {});
  g.arcade = g.arcade || {};
  g.arcade.games = g.arcade.games || {};
  Object.keys(D.NEW_GAME_DEFS || {}).forEach(id => {
    g.arcade.games[id] = Object.assign({ best: 0, stars: {}, plays: 0, wins: 0, clears: 0, pity: 0, claimed: {}, bestScore: 0 }, g.arcade.games[id] || {});
    const ag = g.arcade.games[id]; ag.clears = Math.max(ag.clears || 0, ag.wins || 0);
  });
  (g.captured || []).forEach(c => { c.color = D.normColor(c.color); });
  if (!Array.isArray(g.shop.loginClaimed)) g.shop.loginClaimed = [];
  if (!Array.isArray(g.shop.passClaimed)) g.shop.passClaimed = [];
  if (!g.shop.bought || typeof g.shop.bought !== 'object') g.shop.bought = {};
  return g;
};
const _loadV96 = D.load;
D.load = function(){ let ok = false; try { ok = _loadV96.apply(this, arguments); } catch (e) { ok = false; } try { D.ensureV96(); if (ok) D.save(); } catch (e) {} return ok; };
const _resetV96 = D.reset;
D.reset = function(){
  try { _resetV96.apply(this, arguments); } catch (e) {}
  try {
    ['cube-pet-land-v26-hud-portrait', 'cube-pet-land-v26-hud-landscape', 'cube-pet-land-v25-hud-portrait', 'cube-pet-land-v25-hud-landscape', 'cube-pet-land-v24-hud-portrait', 'cube-pet-land-v24-hud-landscape'].forEach(k => { try { localStorage.removeItem(k); } catch (er) {} });
    D.ensureV96(); D.save();
  } catch (e) {}
};

/* 색 변종을 수집하는 grantPet (원본 대체) */
D.grantPet = function(key, opts){
  opts = opts || {};
  const g = D.game;
  if (!D.PETS[key]) return null;
  const col = opts.color != null ? D.normColor(opts.color) : D.nextVariantColor(key);
  const cur = g.captured.find(c => c.key === key && D.normColor(c.color) === col);
  if (cur && !opts.allowDup) { g.treats += 1; return { dup: true, key, color: col }; }
  const uid = g.nextUid++;
  const ent = { uid, key, lvl: opts.lvl || 1, xp: 0, aura: 'none', color: col };
  g.captured.push(ent);
  if (g.party.length < 3) g.party.push(uid);
  D.trackDaily('petsNew', 1);
  if (typeof D.onGrant === 'function') { try { D.onGrant(ent); } catch (e) {} }
  return ent;
};

/* ================================================================ 3) 3D 펫 틴트 · 크기 티어 · 각성 오라 */
W.applyPetLook = function(pet, ent){
  if (!pet || !ent) return pet;
  try {
    const col = D.PET_COLOR_BY_ID[D.normColor(ent.color)] || D.PET_COLORS[0];
    const tier = D.petTier(ent);
    if (col.tint != null) {
      const target = new THREE.Color(col.tint);
      (pet.mats || []).forEach(m => {
        try {
          if (m.color) {
            if (m.userData._v96base == null) m.userData._v96base = m.color.getHex();
            m.color.setHex(m.userData._v96base); m.color.lerp(target, col.mix || 0.55);
          }
          if (m.emissive) { m.emissive.setHex(col.tint); m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.10); }
        } catch (e) {}
      });
    } else {
      (pet.mats || []).forEach(m => { try { if (m.userData._v96base != null && m.color) { m.color.setHex(m.userData._v96base); } if (m.emissive) m.emissiveIntensity = 0; } catch (e) {} });
    }
    // 크기 티어: 내부 모델 스케일만 키운다(그룹 스케일은 애니메이션이 덮어씀)
    if (pet._v96baseS == null) { pet._v96baseS = pet.scale; pet._v96baseY = pet.model.position.y; }
    pet.model.scale.setScalar(pet._v96baseS * tier.scale);
    pet.model.position.y = pet._v96baseY * tier.scale;
    pet._v96tier = tier.id; pet._v96color = col.id;
    if (pet.decor) {
      if (pet.decor.ring) pet.decor.ring.scale.setScalar(tier.scale);
      if (pet.decor.auraRing) pet.decor.auraRing.scale.setScalar(tier.scale);
      if (tier.id === 'awakened' && !pet.decor.v96Awaken) {
        try {
          const mat = new THREE.MeshBasicMaterial({ color: 0xff8ad0, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.62, 36), mat);
          ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; pet.group.add(ring);
          const mat2 = ring.material.clone(); mat2.color.setHex(0x5fe6ff); mat2.opacity = 0.5;
          const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.38, 28), mat2);
          ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.10; pet.group.add(ring2);
          pet.decor.v96Awaken = { ring, ring2 };
        } catch (e) {}
      }
    }
  } catch (e) {}
  return pet;
};
/* 등장 시 표정/사운드용 티어 표기 */
D.petLabel = function(ent){ if (!ent) return ''; const c = D.PET_COLOR_BY_ID[D.normColor(ent.color)]; const t = D.petTier(ent); return D.PETS[ent.key].ko + (c && c.id !== 'basic' ? ' · ' + c.ko : '') + ' · ' + t.ko; };

/* 필드 파티 · 카페 펫에 외형 적용 */
const _spawnParty96 = W.spawnPartyPets;
W.spawnPartyPets = function(){
  const r = _spawnParty96.apply(this, arguments);
  try { (W.field.party || []).forEach(p => W.applyPetLook(p.pet, p.ent)); } catch (e) {}
  return r;
};
const _spawnCafe96 = W.spawnCafePets;
W.spawnCafePets = function(){
  const r = _spawnCafe96.apply(this, arguments);
  try { (W.cafe.pets || []).forEach(p => W.applyPetLook(p.pet, p.ent)); } catch (e) {}
  return r;
};

/* 절차적 추가 3D 장난/전투 모션 (기존 GLB 클립 + 그룹 변형) */
W.petMotion = function(pet, kind){
  if (!pet || !pet.group) return false;
  try {
    if (kind === 'hop') { pet.setState('cheer', { restart: true }); pet.group.position.y += 0.0; pet._v96mo = { kind: 'hop', t: 0, dur: 0.55 }; }
    else if (kind === 'spin') { pet.setState('attack', { restart: true }); pet._v96mo = { kind: 'spin', t: 0, dur: 0.5, ry: pet.group.rotation.y }; }
    else if (kind === 'slam') { pet.setState('attack', { restart: true }); pet._v96mo = { kind: 'slam', t: 0, dur: 0.6 }; }
    else if (kind === 'flip') { pet.setState('cheer', { restart: true }); pet._v96mo = { kind: 'flip', t: 0, dur: 0.6 }; }
    else if (kind === 'curl') { pet.setState('sleep', { restart: true }); pet._v96mo = { kind: 'curl', t: 0, dur: 1.0 }; }
    else if (kind === 'wiggle') { pet.setState('dance', { restart: true }); pet._v96mo = { kind: 'wiggle', t: 0, dur: 0.7 }; }
    else { pet.setState('cheer', { restart: true }); pet._v96mo = { kind: 'hop', t: 0, dur: 0.5 }; }
    return true;
  } catch (e) { return false; }
};
W.updatePetMotion = function(pet, dt){
  const m = pet && pet._v96mo; if (!m) return;
  m.t += dt; const u = Math.min(1, m.t / m.dur); const s = Math.sin(u * Math.PI);
  try {
    if (m.kind === 'hop') { pet.model.position.y = pet._v96baseY * (pet._v96tier ? D.PET_TIER_BY_ID[pet._v96tier].scale : 1) + s * 0.42; }
    else if (m.kind === 'spin') { pet.group.rotation.y = m.ry + u * Math.PI * 2; }
    else if (m.kind === 'slam') { pet.model.position.y = pet._v96baseY + (1 - Math.sin(u * Math.PI * 0.5)) * 0.0 + (u < 0.45 ? s * 0.5 : 0); pet.model.rotation.x = u < 0.5 ? -0.5 * s : 0.4 * s; }
    else if (m.kind === 'flip') { pet.model.rotation.x = u * Math.PI * 2; pet.model.position.y = pet._v96baseY + s * 0.35; }
    else if (m.kind === 'curl') { pet.model.rotation.x = -0.35 * s; pet.model.position.y = (pet._v96baseY || 0) * (1 - 0.25 * s); }
    else if (m.kind === 'wiggle') { pet.group.rotation.z = Math.sin(u * Math.PI * 4) * 0.16; }
  } catch (e) {}
  if (u >= 1) { try { pet.model.position.y = pet._v96baseY || 0; pet.model.rotation.x = 0; pet.model.rotation.z = 0; pet.group.rotation.z = 0; if (m.kind === 'spin') pet.group.rotation.y = m.ry; } catch (e) {} pet._v96mo = null; }
};

/* ================================================================ 4) 신규 7게임 메타 등록 */
D.NEW_GAME_DEFS = {
  bungeo: {
    id: 'bungeo', ko: '펫 붕어빵 타이쿤', en: 'PET BUNGEOBBANG TYCOON', icon: 'fishing_rod', color: '#FF8000', bg: 'sun',
    desc: '붕어빵 틀에 반죽 → 팥·커스터드·치즈 소 → 뒤집기 타이밍 → 황금빛 완성! VIP 주문과 피버 러시를 터뜨려요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  },
  blockblast: {
    id: 'blockblast', ko: '펫 블럭 블라스트', en: 'PET BLOCK BLAST', icon: 'block', color: '#1F4FA8', bg: 'royal',
    desc: '8×8 로열 블루 보드에 보석 블럭을 쏙! 가로·세로 한 줄을 가득 채우면 콤보로 폭발하고, 보드 올클리어 보너스!',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  },
  arrow: {
    id: 'arrow', ko: '펫 애로우 이스케이프', en: 'PET ARROW ESCAPE', icon: 'arrow', color: '#3DAD4A', bg: 'mint',
    desc: '화살표 펫 블럭을 탭하면 막힌 길이 뚫려 쌩— 날아가요! 연쇄 탈출 콤보로 보드를 비워내세요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  },
  potionsort: {
    id: 'potionsort', ko: '펫 포션 소트', en: 'PET POTION SORT', icon: 'flask', color: '#9C3DE8', bg: 'violet',
    desc: '유리관 속 반짝이는 포션을 같은 색끼리 부어 정렬! 한 관이 완성되면 코르크가 뽕— 터지며 버스트!',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  },
  helix: {
    id: 'helix', ko: '펫 헬릭스 점프', en: 'PET HELIX JUMP', icon: 'helix', color: '#FF3D9C', bg: 'grape',
    desc: '빙글빙글 회전하는 3D 헬릭스 타워! 좌우로 돌려 틈새로 쿵— 떨어뜨리고, 3층 파이어 슬램 피버를 터뜨려요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  },
  tidy: {
    id: 'tidy', ko: '펫 정리 하우스', en: 'PET TIDY HOUSE', icon: 'house', color: '#FFC83D', bg: 'cream',
    desc: '어질러진 방을 3개 수납함(0/5)에 차곡차곡! 7칸 트레이에 같은 종류 3개가 모이면 반짝 스파클 궤적으로 정리돼요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  },
  tileking: {
    id: 'tileking', ko: '타일 트리오!', en: 'TILE TRIO!', icon: 'tile', color: '#FF3D9C', bg: 'royal',
    desc: '겹겹이 쌓인 비스듬한 젤리 타일! 맨 위 타일을 탭해 7칸 트레이에 모으고 같은 타일 3개를 매치! 되돌리기·마법봉·섞기 3종 아이템!',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50], pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }]
  }
};
D.NEW_GAME_ORDER = ['bungeo', 'blockblast', 'arrow', 'potionsort', 'helix', 'tidy', 'tileking'];
Object.keys(D.NEW_GAME_DEFS).forEach(id => { D.ARCADE_GAMES[id] = D.NEW_GAME_DEFS[id]; });
D.NEW_GAME_ORDER.forEach(id => { if (D.ARCADE_GAME_ORDER.indexOf(id) < 0) D.ARCADE_GAME_ORDER.push(id); });
try { D.ensureV96(); } catch (e) {}
D.ARCADE_GAME_ORDER.length; // 13게임

/* ================================================================ 5) 공용 비주얼 헬퍼 (피버 · 색종이 · 사운드) */
const V96 = D.V96 = {};
V96.palette = { yellow: '#FFC83D', pink: '#FF3D9C', green: '#3DAD4A', cyan: '#3DE0FF', red: '#E8232E', orange: '#FF8000', violet: '#5C2E8C', blue: '#1F4FA8', grape: '#9C3DE8', ink: '#1A1C20', cream: '#FFF8E8' };
/* ================================================================ v9.7 미니게임 일러스트 스프라이트 프리로드 (assets/minigames/ 19종) */
V96.MG_BASE = 'assets/minigames/?v=37';
/* 쿼리(?v=37)를 파일명 뒤로 보내는 URL 헬퍼 — V96.MG_BASE(디렉터리+'?v=37')를 그대로 유지 */
V96.mgUrl = function(name, ext){ const b = V96.MG_BASE; const q = b.indexOf('?'); const dir = q >= 0 ? b.slice(0, q) : b; const qs = q >= 0 ? b.slice(q) : ''; return dir + name + (ext != null ? ext : (/\.(png|jpg|jpeg|webp)$/i.test(name) ? '' : '.png')) + qs; };
V96._bgImg = {};
V96.bgImg = function(name){ let im = V96._bgImg[name]; if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = V96.mgUrl(name, '.jpg'); V96._bgImg[name] = im; } return im; };
V96.bgReady = function(name){ const im = V96.bgImg(name); return !!(im && im.complete && im.naturalWidth > 0); };
/* cover 크롭으로 캔버스 가득 배경 그리기 (준비 전이면 false) */
V96.drawBg = function(x, name, W_, H_, dim){ const im = V96.bgImg(name); if (!im || !im.complete || !im.naturalWidth) return false; const iw = im.naturalWidth, ih = im.naturalHeight; const s = Math.max(W_ / iw, H_ / ih); const sw = W_ / s, sh = H_ / s; x.save(); x.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W_, H_); if (dim) { x.fillStyle = 'rgba(12,8,30,' + dim + ')'; x.fillRect(0, 0, W_, H_); } x.restore(); return true; };
V96.MG_NAMES = ['bungeo-mold-cut', 'bungeo-raw', 'bungeo-golden', 'bungeo-burnt', 'block-blue', 'block-green', 'block-orange', 'block-pink', 'block-red', 'block-yellow', 'tidy-toy', 'tidy-snack', 'tidy-sock', 'tile-cake', 'tile-cat', 'tile-bell', 'tile-fish', 'tile-star', 'tile-donut'];
V96._mgImg = {};
V96.mgImg = function(name){
  let im = V96._mgImg[name];
  if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = V96.mgUrl(name, '.png'); V96._mgImg[name] = im; }
  return im;
};
V96.mgReady = function(name){ const im = V96.mgImg(name); return !!(im && im.complete && im.naturalWidth > 0); };
/* 비율 유지(contain) drawImage — cx,cy 중심 · w×h 박스 안에 꽉 차게 */
V96.mgDraw = function(x, name, cx, cy, w, h, alpha){
  const im = V96.mgImg(name); if (!im || !im.complete || !im.naturalWidth) return false;
  const ar = im.naturalWidth / im.naturalHeight; let dw = w, dh = w / ar; if (dh > h) { dh = h; dw = h * ar; }
  x.save(); if (alpha != null) x.globalAlpha = alpha; x.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh); x.restore(); return true;
};
/* P1-14: shared jewel cells. Original square occupancy and semantic color remain visible. */
const P114_GEMS=Object.freeze({blue:['sapphire','#1f8bff',0],green:['emerald','#3ddf5a',0],yellow:['citrine','#ffc83d',0],orange:['citrine','#ff8000',-23],pink:['amethyst','#ff3d9c',38],purple:['amethyst','#9c3de8',0],red:['ruby','#e85555',0],cyan:['sapphire','#3de0ff',-36]});
V96.gemCell=function(x,color,cx,cy,w,h,alpha){
 const spec=P114_GEMS[color];if(!spec)return false;
 const im=V96.mgImg('p114/gems/'+spec[0]);if(!im.complete||!im.naturalWidth)return false;
 x.save();x.globalAlpha=alpha==null?1:alpha;
 const r=Math.min(w,h)*.12;V96.rr(x,cx-w/2,cy-h/2,w,h,r);x.fillStyle=spec[1];x.fill();x.lineWidth=Math.max(1,w*.035);x.strokeStyle='rgba(255,255,255,.48)';x.stroke();
 const s=Math.min(w,h)*1.10; x.save();x.beginPath();x.rect(cx-w/2,cy-h/2,w,h);x.clip();if(spec[2]&&'filter'in x)x.filter='hue-rotate('+spec[2]+'deg)';x.drawImage(im,cx-s/2,cy-s/2,s,s);x.restore();x.restore();return true;
};
/* 소스 영역 잘라 그리기 (contain) — 붕어빵 6틀 폴백용 */
V96.mgDrawCrop = function(x, name, sx, sy, sw, sh, cx, cy, w, h, alpha){
  const im = V96.mgImg(name); if (!im || !im.complete || !im.naturalWidth) return false;
  const ar = sw / sh; let dw = w, dh = w / ar; if (dh > h) { dh = h; dw = h * ar; }
  x.save(); if (alpha != null) x.globalAlpha = alpha; x.drawImage(im, sx, sy, sw, sh, cx - dw / 2, cy - dh / 2, dw, dh); x.restore(); return true;
};
try { V96.MG_NAMES.forEach(n => V96.mgImg(n)); } catch (e) {}
V96.sfx = function(name, a, b){
  try {
    const S = Sfx();
    if (name.startsWith('action:') && typeof S.arcadeAction === 'function') return S.arcadeAction(name.slice(7), a, b);
    if (name === 'pop') return (S.m3Pop || S.gem || S.click || (() => {}))(a != null ? a : 1, b != null ? b : 1);
    if (name === 'coin') return (S.coin || S.gem || (() => {}))();
    if (name === 'win') return (S.jingleWin || S.victory || S.casinoWin || (() => {}))(3);
    if (name === 'fever') return (S.moleFever || S.m3Combo || S.casinoWin || (() => {}))(6);
    if (name === 'select') return (S.uiSelect || S.click || (() => {}))();
    if (name === 'err') return (S.error || S.uiError || (() => {}))();
    if (name === 'cancel') return (S.uiClose || S.click || (() => {}))();
    if (name === 'flip') return (S.suikaDrop || S.uiDrop || S.click || (() => {}))();
    if (name === 'boom') return (S.suikaBoom || S.m3Special || S.clash || (() => {}))();
    if (name === 'chime') return (S.gemChime || S.gem || (() => {}))(3);
    if (name === 'jingle') return (S.jingleWin || S.casinoWin || (() => {}))(2);
    const f = S[name]; if (typeof f === 'function') return f(a, b);
    return (S.click || (() => {}))();
  } catch (e) {}
};
V96.haptic = function(ms){ try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {} };
V96.confetti = function(host, n, colors){
  host = host || document.body; if (!host) return;
  const cols = colors || ['#FFC83D', '#FF3D9C', '#3DE0FF', '#3DAD4A', '#FF8000', '#9C3DE8', '#E8232E'];
  const layer = document.createElement('div'); layer.className = 'v96-confetti'; layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < (n || 36); i++) {
    const p = document.createElement('i'); p.style.left = (Math.random() * 100) + '%'; p.style.background = cols[i % cols.length];
    p.style.setProperty('--dx', ((Math.random() - 0.5) * 160).toFixed(0) + 'px'); p.style.setProperty('--dy', (60 + Math.random() * 180).toFixed(0) + 'px');
    p.style.setProperty('--rot', ((Math.random() * 720 - 360) | 0) + 'deg'); p.style.animationDelay = (Math.random() * 0.16).toFixed(2) + 's';
    p.style.width = (6 + Math.random() * 7).toFixed(0) + 'px'; p.style.height = (8 + Math.random() * 8).toFixed(0) + 'px';
    layer.appendChild(p);
  }
  host.appendChild(layer); setTimeout(() => { try { layer.remove(); } catch (e) {} }, 1600);
};
V96.fever = function(el, on, label){
  if (!el) return;
  el.classList.toggle('v96-fever', !!on);
  if (on) {
    V96.confetti(el, 40); V96.haptic([16, 30, 18]); V96.sfx('fever');
    let b = el.querySelector('.v96-fever-banner');
    if (!b) { b = document.createElement('div'); b.className = 'v96-fever-banner'; el.appendChild(b); }
    b.innerHTML = '<b>FEVER!</b><span>' + (label || '점수 ×2 · 신나게 달려요!') + '</span>';
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(el._v96feverT); el._v96feverT = setTimeout(() => { b.classList.remove('show'); }, 1600);
  }
};
V96.banner = function(el, text, cls){ if (!el) return; /* v91(?v=92): 동시 배지 1개 — 이전 .v96-banner 즉시 교체 */ try { el.querySelectorAll('.v96-banner').forEach(function(o){ o.remove(); }); } catch (e) {} const b = document.createElement('div'); b.className = 'v96-banner ' + (cls || ''); b.textContent = text; el.appendChild(b); setTimeout(() => { try { b.remove(); } catch (e) {} }, 1100); };
V96.ensureLayer = function(id){
  let el = document.getElementById(id); if (el) return el;
  const host = document.getElementById('arcadePlay') || document.body;
  el = document.createElement('div'); el.id = id; el.className = 'v96-hud arc-hud';
  host.appendChild(el); return el;
};
V96.visibleHud = function(id){
  ['rushHud', 'petdokuHud', 'survivalHud', 'match3Hud', 'suikaHud', 'moleHud', 'bungeoHud', 'blockHud', 'arrowHud', 'potionHud', 'helixHud', 'tidyHud', 'tileHud'].forEach(h => { const e = document.getElementById(h); if (e) e.classList.toggle('on', h === id); });
};

/* API 확장 (petland.js 로딩 이후에 붙는다) */
V96.api = {
  petLook(uid){ const e = D.petByUid(+uid); if (!e) return null; const c = D.PET_COLOR_BY_ID[D.normColor(e.color)]; const t = D.petTier(e); return { uid: e.uid, key: e.key, color: c.id, colorKo: c.ko, tier: t.id, tierKo: t.ko, scale: t.scale, hp: D.petMaxHp(e), atk: D.petAtk(e), spd: D.petSpeed(e) }; },
  variantCount(){ return { count: D.variantCount(), total: D.PET_VARIANT_TOTAL, codex: D.codexCount(), rainbow: D.rainbowMasterCount() }; },
  grantColor(key, color){ const e = D.grantPet(key, { color, allowDup: true }); D.save(); W.spawnPartyPets(); W.spawnCafePets && W.spawnCafePets(); UI.refreshHud(); return e; },
  petMotion(kind){ try { const p = W.field && W.field.party && W.field.party[0]; if (p && p.pet) { W.petMotion(p.pet, kind || 'hop'); return true; } } catch (e) {} return false; },
  shop(){ return D.game.shop; }
};
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
