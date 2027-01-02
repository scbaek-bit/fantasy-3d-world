/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v96-mega.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 15개: petland-v96-core.js → petland-v96-fx.js → petland-v152-lowpoly-vfx.js → petland-minigame-motion.js → petland-v96-games-a.js → petland-v96-games-b.js → petland-match3-rescue.js → petland-v96-meta.js → petland-v96-codex.js → petland-v96-boss.js → petland-story-ai.js → petland-v96-characters.js → petland-cinematic.js → petland-v96-onboarding.js → petland-v96-title.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/15] petland-v96-core.js ─── */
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

;

/* ─── [2/15] petland-v96-fx.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — FX.boom() + Kenney Particle Pack (Calinou, CC0, 512×512 스무스 파티클)
   미니게임·전투·가챠·피버의 모든 '팡!' 순간을 위한 공용 고해상도 2D 오버레이 폭발 헬퍼 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const BASE = 'assets/kenney/particles/';
const SPRITES = ['star_01', 'star_03', 'star_05', 'star_06', 'star_08', 'circle_01', 'circle_03', 'flare_01', 'light_01', 'magic_01', 'magic_02', 'spark_01', 'spark_02', 'spark_04', 'smoke_03', 'flame_02', 'twirl_01', 'window_01', 'trace_01', 'slash_01'];
const IMG = {}; let loaded = 0;
SPRITES.forEach(n => { const im = new Image(); im.onload = () => { loaded++; }; im.src = BASE + n + '.png'; IMG[n] = im; });

/* 3D 씬에도 같은 Kenney 512 스프라이트를 실제 THREE.Texture로 주입 (v9.5 절차 텍스처 대체) */
function injectThree(){
  try {
    if (!window.THREE || !W.ASSETS) return;
    const loader = new THREE.TextureLoader();
    W.ASSETS.vfx = W.ASSETS.vfx || {};
    SPRITES.forEach(n => {
      if (W.ASSETS.vfx[n] && W.ASSETS.vfx[n].isTexture && W.ASSETS.vfx[n]._kp) return;
      loader.load(BASE + n + '.png', (tex) => { try { tex.encoding = THREE.sRGBEncoding; tex._kp = true; W.ASSETS.vfx[n] = tex; } catch (e) {} }, undefined, () => {});
    });
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { injectThree(); setTimeout(injectThree, 1800); });
else { injectThree(); setTimeout(injectThree, 1800); }

/* ---------------- 2D 오버레이 파티클 엔진 ---------------- */
const FX = D.FX = window.FX = { parts: [], texts: [], rings: [] };
let cv = null, ctx = null, raf = null, dpr = 1;
/* v144: 모바일 60fps — 풀스크린 2D 오버레이 캔버스 DPR 상한을 모바일 1.5 / 데스크톱 2 로 나눈다.
   2.0 → 1.5 면 픽셀 수 1.78배 감소(오버드로우 44% 절감). */
const DPR_CAP_MOBILE = 1.5, DPR_CAP_DESKTOP = 2;
/* v149: 저사양/저FPS 오버레이 FX 풀 상한 — quality low/ultra · particleScale ≤ 0.5 · 자동 FPS < 42 면
   파티클 풀 240→120 · 텍스트 풀 24→12 (50% 캡). boom 1회 생성량도 최대 50% — 플래시·최소 스파크는 유지해 타격감 보존. */
const FX_CAP_PARTS = 240, FX_CAP_TEXTS = 24;
const FX_CAP_PARTS_LOW = 120, FX_CAP_TEXTS_LOW = 12;
function lowFxMode(){
  try {
    if (W && (W.quality === 'low' || W.quality === 'ultra')) return true;
    if (W && W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W && W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W && W.lowFps === true) return true;
  } catch (e) {}
  return false;
}
function partCap(){ return lowFxMode() ? FX_CAP_PARTS_LOW : FX_CAP_PARTS; }
function textCap(){ return lowFxMode() ? FX_CAP_TEXTS_LOW : FX_CAP_TEXTS; }
function pushPart(p){ if (FX.parts.length >= partCap()) FX.parts.shift(); FX.parts.push(p); }
function pushText(t){ if (FX.texts.length >= textCap()) FX.texts.shift(); FX.texts.push(t); }
function overlayDprCap(){
  try {
    const mobile = !!(W && W.isMobile) || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (window.innerWidth || 0) < 900;
    return mobile ? DPR_CAP_MOBILE : DPR_CAP_DESKTOP;
  } catch (e) { return DPR_CAP_DESKTOP; }
}
function layer(){
  if (cv && document.body.contains(cv)) return;
  cv = document.createElement('canvas'); cv.id = 'fxBoomLayer'; cv.className = 'fx-boom-layer'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const fit = () => { dpr = Math.min(overlayDprCap(), window.devicePixelRatio || 1); cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr); cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px'; };
  fit(); window.addEventListener('resize', fit);
}
function ensureLoop(){
  if (raf) return; let last = performance.now();
  const step = (ts) => {
    raf = null;
    /* v149: 백그라운드 탭 — 오버레이 rAF 정지(불필요 연산 0). 복귀 시 visibilitychange 가 재개 */
    if (typeof document !== 'undefined' && document.hidden) return;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (!ctx) { const c = document.getElementById('fxBoomLayer'); if (c) ctx = c.getContext('2d'); }
    if (!ctx) { raf = null; return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const alive = [];
    /* v143: 2D 평면 충격파 링(ctx.arc stroke) 폐지 — 링은 그리지 않고 FX.rings 는 호환용 빈 배열로 유지 */
    // 스프라이트/색종이 파티클
    /* v181 병렬 3 (#72473): 모바일·저사양에서 매 파티클 shadowBlur(14) 는 Canvas2D 소프트웨어 블러 → 프레임 드랍 1순위.
       고사양(데스크톱·mid 이상)에서만 글로우를 켠다(파티클 모양·색은 그대로) */
    const _fxGlow = !lowFxMode() && !(W && W.isMobile);
    for (const p of FX.parts) {
      if (p.kind !== 'sprite' && p.kind !== 'confetti') continue;
      p.t += dt; if (p.t >= p.dur) continue; alive.push(p);
      const u = p.t / p.dur; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.vx *= (1 - p.drag * dt); p.rot += p.vr * dt;
      const sc = p.flash ? p.size * (0.55 + u * 1.15) : p.size * (p.pop ? (0.5 + Math.min(1, u * 5) * 0.8) : 1) * (1 - u * 0.55);
      ctx.save(); ctx.globalAlpha = clamp((1 - u) * 1.5, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'confetti') { ctx.fillStyle = p.color; ctx.fillRect(-sc / 2, -sc / 4, sc, sc / 2); }
      else { const im = IMG[p.sprite]; if (im && im.complete && im.naturalWidth) { if (_fxGlow) { ctx.shadowColor = p.color; ctx.shadowBlur = 14; } ctx.drawImage(im, -sc / 2, -sc / 2, sc, sc); if (p.color && p.tint) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.35 * (1 - u); ctx.fillStyle = p.color; ctx.fillRect(-sc / 2, -sc / 2, sc, sc); } } else { ctx.fillStyle = p.color; ctx.fillRect(-sc * 0.21, -sc * 0.21, sc * 0.42, sc * 0.42); } }
      ctx.restore();
    }
    // 팝업 텍스트 (Jalnan, 외곽선 + 바운스)
    for (const tx of FX.texts) {
      tx.t += dt; if (tx.t >= tx.dur) continue; alive.push(tx);
      const u = tx.t / tx.dur; const pop = u < 0.18 ? 0.6 + (u / 0.18) * 0.65 : 1.25 - Math.min(0.25, (u - 0.18) * 0.6);
      /* v50(#48547): 팝업 글씨가 화면 좌우 48px 밖으로 잘리지 않게 클램프 + 크기 상한 */
      const _fs = Math.max(12, Math.min(40, tx.size || 30));
      ctx.save(); ctx.globalAlpha = clamp((1 - u) * 1.8, 0, 1);
      ctx.font = '400 ' + _fs + 'px \'Jalnan\', \'yg-jalnan\', \'Jua\', sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const _tw = Math.min(window.innerWidth - 96, ctx.measureText(tx.text).width * pop);
      const _px = Math.max(48 + _tw / 2, Math.min(window.innerWidth - 48 - _tw / 2, tx.x));
      const _py = Math.max(44, tx.y - u * 46);
      ctx.translate(_px, _py); ctx.scale(pop, pop); ctx.rotate(tx.rot || 0);
      /* v123(#60153): Canvas 팝업 글씨 자간 +0.07em 수동 배치 + 외곽선 슬림화(.26em→.18em) — 글자끼리 겹침 0 */
      var _t = String(tx.text), _n = _t.length, _gap = _fs * 0.07, _cw = [], _xs = [], _ws = 0, _i;
      for (_i = 0; _i < _n; _i++) { var _w = ctx.measureText(_t.charAt(_i)).width; _cw.push(_w); _ws += _w + (_i < _n - 1 ? _gap : 0); }
      var _cx0 = -_ws / 2; ctx.textAlign = 'left';
      for (_i = 0; _i < _n; _i++) { _xs.push(_cx0); _cx0 += _cw[_i] + _gap; }
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3.5, _fs * 0.18); ctx.strokeStyle = '#241407';
      for (_i = 0; _i < _n; _i++) ctx.strokeText(_t.charAt(_i), _xs[_i], 0);
      /* v181 병렬 3 (#72473): 글자마다 shadowBlur(strokeText·fillText × 글자 수) — 모바일·저사양에서는 끈다(외곽선은 유지) */
      if (_fxGlow) { ctx.shadowColor = 'rgba(10,12,8,.42)'; ctx.shadowBlur = Math.max(3, _fs * 0.16); ctx.shadowOffsetY = Math.max(2, _fs * 0.09); }
      ctx.fillStyle = tx.color || '#FFC83D';
      for (_i = 0; _i < _n; _i++) ctx.fillText(_t.charAt(_i), _xs[_i], 0);
      if (_fxGlow) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
      ctx.restore();
    }
    FX.parts = alive.filter(q => q.t < q.dur && (q.kind === 'sprite' || q.kind === 'confetti')); FX.rings = alive.filter(q => q.kind === 'ring'); FX.texts = alive.filter(q => q.kind === 'text');
    if (FX.parts.length || FX.rings.length || FX.texts.length) raf = requestAnimationFrame(step);
    else { ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); raf = null; }
  };
  raf = requestAnimationFrame(step);
}
/* v149: 탭 복귀 시 미완 파티클이 있으면 오버레이 루프 재개 */
try {
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function(){ if (!document.hidden && (FX.parts.length || FX.texts.length)) ensureLoop(); });
  }
} catch (e) {}
const PALETTE = ['#FFC83D', '#FF3D9C', '#3DE0FF', '#3DAD4A', '#FF8000', '#9C3DE8', '#E8232E', '#FFF8E8'];
/* v144: 진단용 — 오버레이 캔버스 DPR 상한/실값(테스트·실측) */
FX._overlayDprCap = overlayDprCap;
FX._overlayDpr = function(){ return dpr; };
/* v149: 진단용 — 저사양 오버레이 풀 상한 */
FX._lowFxMode = lowFxMode;
FX._caps = function(){ return { low: lowFxMode(), parts: partCap(), texts: textCap(), maxParts: FX_CAP_PARTS, maxTexts: FX_CAP_TEXTS }; };
function microShake(ms){
  try {
    const targets = [document.querySelector('#arcadePlay .v96-stage'), document.querySelector('#arcadePlay .v9-arcade-stage'), document.body];
    const el = targets.find(t => t && t.offsetWidth); if (!el) return;
    el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake');
    clearTimeout(el._fxShakeT); el._fxShakeT = setTimeout(() => { try { el.classList.remove('fx-shake'); } catch (e) {} }, ms || 180);
  } catch (e) {}
}
FX.boom = function(o){
  o = o || {};
  try {
    layer();
    const x = o.x != null ? o.x : window.innerWidth / 2, y = o.y != null ? o.y : window.innerHeight * 0.45;
    const inten = clamp(o.intensity || 1, 0.5, 3);
    const col = o.color || PALETTE[(Math.random() * PALETTE.length) | 0];
    const _lowFx = lowFxMode();
    const _psRaw = (W && W.particleScale != null) ? W.particleScale : 1; /* v106: 그래픽 등급별 파티클 0.5× / 0.8× / 1.0× */
    const _ps = _lowFx ? Math.min(_psRaw, 0.5) : _psRaw; /* v149: 저사양/저FPS → 생성량 최대 50% 캡 */
    const n = Math.max(_lowFx ? 3 : 4, Math.floor((12 + 10 * inten) * _ps));
    // v143: 2D 충격파 링 2겹(캔버스 원호 stroke) 폐지 — 대신 별 스프라이트 임팩트 플래시 + 스파크 방사 버스트 (링 0)
    // (v82: o.tag — 아쿠아 레벨업 버스트처럼 결과 모달과 겹치면 안 되는 효과를 골라서 자동 정리)
    const _tag = o.tag || null;
    if (_ps > 0.01) {
      pushPart({ kind: 'sprite', flash: true, sprite: 'flare_01', x, y, vx: 0, vy: 0, grav: 0, drag: 0, size: (64 + 44 * inten) * Math.max(0.6, _ps), rot: Math.random() * TAU, vr: 0, dur: 0.2, t: 0, color: col, pop: false, tint: true, tag: _tag });
      const _sn = Math.max(_lowFx ? 3 : 4, Math.floor((6 + 5 * inten) * _ps));
      for (let k = 0; k < _sn; k++) {
        const ka = (k / _sn) * TAU + 0.25, kr = (22 + 26 * inten) * 0.45;
        pushPart({ kind: 'sprite', sprite: k % 2 ? 'spark_01' : 'spark_02', x: x + Math.cos(ka) * kr, y: y + Math.sin(ka) * kr, vx: Math.cos(ka) * (150 + 95 * inten), vy: Math.sin(ka) * (150 + 95 * inten) - 18, grav: 70, drag: 2.6, size: 16 + 10 * inten, rot: ka, vr: (Math.random() - 0.5) * 8, dur: 0.26 + Math.random() * 0.08, t: 0, color: k % 2 ? col : '#FFF8E8', pop: true, tint: k % 2 === 0, tag: _tag });
      }
    }
    const sprites = o.kind === 'star' ? ['star_01', 'star_03', 'star_05', 'star_06'] : o.kind === 'flare' ? ['flare_01', 'light_01', 'spark_01', 'spark_02'] : ['star_01', 'star_03', 'spark_01', 'spark_02', 'spark_04', 'magic_01'];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.5; const sp = (120 + Math.random() * 240) * inten * (o.spread || 1);
      pushPart({ kind: 'sprite', sprite: sprites[i % sprites.length], x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, grav: 260, drag: 1.6, size: (16 + Math.random() * 22) * (0.7 + inten * 0.35), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9, dur: 0.5 + Math.random() * 0.35, t: 0, color: i % 3 === 0 ? col : PALETTE[i % PALETTE.length], pop: true, tint: i % 3 === 0, tag: _tag });
    }
    for (let i = 0; i < Math.max(_lowFx ? 1 : 2, Math.floor(8 * inten * _ps)); i++) { const a = Math.random() * TAU; const sp = (60 + Math.random() * 160) * inten; pushPart({ kind: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, grav: 420, drag: 1.2, size: 8 + Math.random() * 8, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, dur: 0.75 + Math.random() * 0.3, t: 0, color: PALETTE[i % 6], tag: _tag }); }
    if (o.text) pushText({ kind: 'text', text: String(o.text), x, y: y - 26, size: o.size || Math.round(30 * Math.min(1.5, 0.9 + inten * 0.22)), color: o.textColor || col, rot: (Math.random() - 0.5) * 0.16, dur: 0.85, t: 0, tag: _tag });
    ensureLoop();
    if (o.sound !== false) { try { V96.sfx(o.sound || 'pop', Math.min(4, Math.round(inten))); } catch (e) {} }
    if (o.haptic !== false) { try { V96.haptic(Math.round(10 + inten * 8)); } catch (e) {} }
    if (o.shake !== false) microShake(o.shakeMs || 180);
    if (o.hitstop) { try { document.body.classList.add('fx-hitstop'); setTimeout(() => { document.body.classList.remove('fx-hitstop'); }, o.hitstop); } catch (e) {} }
  } catch (e) {}
};
/* 3D 월드 좌표 → 화면 좌표 변환 후 발동 */
FX.boomAt = function(vec3, cam, o){
  try {
    if (!vec3 || !cam || !window.THREE) return FX.boom(o);
    const v = new THREE.Vector3(vec3.x, vec3.y, vec3.z).project(cam);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth, y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    if (v.z > 1 || x < -40 || x > window.innerWidth + 40) return;
    FX.boom(Object.assign({}, o || {}, { x, y }));
  } catch (e) {}
};
V96.fxBoom = FX.boom;
/* v82: 태그가 붙은 FX만 즉시 정리 — 아쿠아 'Lv.N' 레벨업 버스트가 결과 모달·HUD 위에 남지 않게 */
FX.clearTag = function(tag){
  if (!tag) return 0; let n = 0;
  try {
    const k = (q) => !!(q && q.tag === tag);
    const n0 = FX.rings.length + FX.parts.length + FX.texts.length;
    FX.rings = FX.rings.filter(q => !k(q)); FX.parts = FX.parts.filter(q => !k(q)); FX.texts = FX.texts.filter(q => !k(q));
    n = n0 - (FX.rings.length + FX.parts.length + FX.texts.length);
    if (!FX.rings.length && !FX.parts.length && !FX.texts.length) { try { if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); } catch (e) {} }
  } catch (e) {}
  return n;
};

/* 승리 순간 자동 폭발 (모든 미니게임 결과) */
const _end = V96.end;
V96.end = function(id, G, r){
  const out = _end.apply(this, arguments);
  try { if (r && r.win) { FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.42, intensity: r.stars >= 3 ? 1.8 : 1.2, text: r.stars >= 3 ? 'PERFECT!' : 'BOOM!', color: r.stars >= 3 ? '#FFC83D' : '#3DE0FF', sound: 'fever', spread: 1.2 }); } } catch (e) {}
  return out;
};
/* 가챠 석회광선 브레이크 */
const _gp = V96.gachaPull;
if (_gp) V96.gachaPull = function(n, pay){ const r = _gp.apply(this, arguments); try { const m = document.querySelector('#gachaModal'); if (m && m.classList.contains('open')) FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.4, intensity: 1.4, color: '#FF3D9C', sound: 'chime' }); } catch (e) {} return r; };

/* 필드 전투 타격 시 붐 (실제 타격 순간만) */
(function(){
  const _atk = W.heroFieldAttack;
  if (_atk) W.heroFieldAttack = function(){ const r = _atk.apply(this, arguments); try { if (r && r.hit) { const Fd = W.field; if (Fd && Fd.player && Fd.cam) FX.boomAt({ x: Fd.player.x, y: 1.2, z: Fd.player.z - 0.8 }, Fd.cam, { intensity: r.crit ? 1.5 : 0.9, text: r.crit ? 'CRIT!' : null, sound: 'pop', shake: true, shakeMs: 120, spread: 0.7 }); } } catch (e) {} return r; };
})();

Object.assign(V96.api, { fxBoom(o){ FX.boom(Object.assign({ x: window.innerWidth / 2, y: window.innerHeight / 2 }, o || {})); return { parts: FX.parts.length, rings: FX.rings.length, texts: FX.texts.length, layer: !!document.getElementById('fxBoomLayer') }; }, fxState(){ return { loaded: loaded, total: SPRITES.length, layer: !!document.getElementById('fxBoomLayer'), parts: FX.parts.length, rings: FX.rings.length, texts: FX.texts.length }; } });
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);

;

/* ─── [3/15] petland-v152-lowpoly-vfx.js ─── */
/* 🧊 팡팡 펫 월드 v152 병렬 1 — 로우폴리 3D 메쉬 VFX 공용 엔진 (InstancedMesh · 0 평면 스프라이트 · 0 평면 링 · Node 고속)
   ────────────────────────────────────────────────────────────────────────────────
   브롤스타즈/로블록스식 "각진 3D 조각 파티클" 공용 엔진. 캐릭터와 같은 3D 빛 반응(flat-shaded MeshLambertMaterial)을 쓰는
   실제 메쉬 조각만 사용한다 — 평면 스프라이트·평면 링·캔버스 2D 는 단 1개도 쓰지 않는다.
   window.LowPolyVFX 로 노출 (CPL.LowPolyVFX 별칭). 신규 독립 모듈 — 기존 파일 무접촉.

   API
     attach(scene)                 → 씬에 풀 그룹 부착(재부착 시 이동) · 반환 V
     smoke(pos, opts)              → IcosahedronGeometry(r,0) 각진 구름/먼지 퍼프 군집 (부풀어 오르고 작아지며 소멸) · 생성 수 반환
     debris(pos, opts)             → BoxGeometry / TetrahedronGeometry 각진 돌·나무·얼음 파편 (중력 포물선 + 바닥 바운스 + 3축 회전)
     sparks(pos, opts)             → OctahedronGeometry 회전 다이아 불티/별 결정 (방사형 가속 + 스케일 테이퍼)
     spikes(pos, opts)             → ConeGeometry 3D 솟는 돌/얼음/에너지 가시 링 (지면에서 0→1→0 팝업 · 던전 보스 강타/스킬 임팩트)
     burst(pos, theme, opts)       → 테마 프리셋 8종(fire·ice·holy·shadow·poison·arcane·earth·candy) 통합 폭발 · {theme,smoke,debris,sparks,spikes,total}
     slashRibbon(pos, dir, opts)   → 실제 3D 곡면 초승달 리본 메쉬(다이아 단면 닫힌 솔리드 · 정면/측면/위 어느 각도에서도 입체) · THREE.Mesh
     pillar(pos, opts)             → 3D 다면체 빛기둥 (CylinderGeometry 다각 볼륨 + 프레넬풍 그라데이션 셰이더 · ULT/포탈/던전 입구) · THREE.Group
     update(dt)                    → 시뮬레이션 1스텝 (dt ≤ 0.05 클램프 · NaN/0/음수 무시 · document.hidden 정지)
     clear(scene?)                 → 활성 파티클·리본·기둥 전부 회수(씬 인자 시 그 씬 소속만)
     stats()                       → { version, low, pools, active, caps, dropped, spawned, ribbons, pillars, ... }

   성능 예산 (풀별 InstancedMesh 고정 상한 — 저사양·저FPS 시 자동 50% 캡)
     smoke 96 · debris 96 · sparks 128 · spikes 48 · slashRibbon 8 · pillar 4
     저사양 판정: CPL.W.lowspec / quality==='low'|'ultra' / particleScale ≤ 0.5 / autoFps < 42 / lowFps
     0 GC: 매 프레임 THREE.Vector3/Matrix4/Quaternion/Euler/Color new 할당 0건 — 모듈 전역 스크래치 재사용
   ──────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var VERSION = 152;
var MAX_DT = 0.05;                 /* document.hidden·탭 복귀 시 프레임 폭주 방어 상한 */
var TAU = Math.PI * 2;
var POOL_NAMES = ['smoke', 'debris', 'sparks', 'spikes'];

/* ================================================================ 0) 순수 수학 헬퍼 (할당 0) */
function _THREE() { return (root && root.THREE) ? root.THREE : null; }
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _rand(a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); }
function _smooth(t) { if (t <= 0) return 0; if (t >= 1) return 1; return t * t * (3 - 2 * t); }
function _easeOutCubic(t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); var k = 1 - t; return 1 - k * k * k; }
function _easeInCubic(t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); return t * t * t; }
function _easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1, k = t - 1; return 1 + c3 * k * k * k + c1 * k * k; }

/* 저사양 판정 — 저사양 최적화 모듈·v144 VFX 와 동일한 플래그를 읽는다 */
function _lowFx() {
  try {
    var W = (root.CPL && root.CPL.W) ? root.CPL.W : null;
    if (!W) return false;
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (W.fxPoolScale != null && W.fxPoolScale <= 0.5) return true;
  } catch (e) {}
  return false;
}
function _effCap(cap) {
  if (!_lowFx()) return cap;
  return Math.max(1, Math.ceil(cap * 0.5));
}

/* ================================================================ 1) 공개 객체 · 내부 상태 */
var V = {
  version: VERSION,
  MAX_DT: MAX_DT,
  name: 'LowPolyVFX',
  POOL_CAPS: { smoke: 96, debris: 96, sparks: 128, spikes: 48 },
  RIBBON_MAX: 8,
  PILLAR_MAX: 4,
  themeNames: ['fire', 'ice', 'holy', 'shadow', 'poison', 'arcane', 'earth', 'candy'],
  THEMES: null
};

/* ================================================================ v170 — 소프트 셰이더 먼지 (44476 "무슨 덩어리가 자꾸 나와")
   기존 smoke = 불투명 IcosahedronGeometry 회색 돌덩이 → 소프트 라디얼 그라디언트 알파 캔버스 텍스처 + InstancedMesh 빌보드 쿼드 1드로우콜
   · depthWrite: false · NormalBlending · 카메라 정면 빌보드(버텍스 셰이더) · aFade 인스턴스별 알파 페이드아웃 · 0 GC */
var _SOFT_VS = [
  'attribute float aFade;',
  'varying vec2 vUv; varying vec3 vCol; varying float vFade;',
  'void main(){',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING',
  '    vec4 cen = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
  '    float sx = length(instanceMatrix[0].xyz);',
  '    float sy = length(instanceMatrix[1].xyz);',
  '  #else',
  '    vec4 cen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
  '    float sx = 1.0; float sy = 1.0;',
  '  #endif',
  '  cen.xy += position.xy * vec2(sx, sy);',
  '  gl_Position = projectionMatrix * cen;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vCol = instanceColor;',
  '  #else',
  '    vCol = vec3(1.0);',
  '  #endif',
  '  vFade = aFade;',
  '}'
].join('\n');
var _SOFT_FS = [
  'uniform sampler2D uMap; uniform float uOpacity;',
  'varying vec2 vUv; varying vec3 vCol; varying float vFade;',
  'void main(){',
  '  float a = texture2D(uMap, vUv).a * uOpacity * vFade;',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(vCol, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');
var _softTexCache = null;
function _softDustTexture(T){
  if (_softTexCache) return _softTexCache;
  try {
    if (typeof document === 'undefined' || !document.createElement || !T.CanvasTexture) { _softTexCache = null; return null; }
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var x = cv.getContext('2d');
    if (!x) { _softTexCache = null; return null; }
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0.0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.20)'); g.addColorStop(1.0, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    var t = new T.CanvasTexture(cv); t.needsUpdate = true;
    _softTexCache = t; return t;
  } catch (e) { _softTexCache = null; return null; }
}
function _mkSoftPool(name, cap){
  var T = T3, items = [], i, j;
  var geo = new T.PlaneGeometry(1, 1);
  var fadeArr = new Float32Array(cap);
  for (i = 0; i < cap; i++) fadeArr[i] = 0;
  geo.setAttribute('aFade', new T.InstancedBufferAttribute(fadeArr, 1));
  var mat = new T.ShaderMaterial({
    uniforms: { uMap: { value: _softDustTexture(T) }, uOpacity: { value: 0.26 } },
    vertexShader: _SOFT_VS, fragmentShader: _SOFT_FS,
    transparent: true, depthWrite: false, depthTest: true, blending: T.NormalBlending, toneMapped: false, side: T.DoubleSide
  });
  mat.name = 'LP_' + name + '_soft';
  var im = new T.InstancedMesh(geo, mat, cap);
  im.name = 'LowPolyVFX_' + name;
  im.frustumCulled = false; im.count = 0; im.visible = false; im.renderOrder = 4;
  try { im.instanceMatrix.setUsage(T.DynamicDrawUsage); } catch (e) {}
  _v3.set(0, 0, 0); _s3.set(0.0001, 0.0001, 0.0001); _q.identity(); _m4.compose(_v3, _q, _s3);
  _c.setHex(0xffffff);
  for (j = 0; j < cap; j++) { im.setMatrixAt(j, _m4); im.setColorAt(j, _c); }
  try { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } catch (e) {}
  group.add(im);
  var parts = [{ mesh: im, geo: geo, mat: mat, w: 0 }];
  for (i = 0; i < cap; i++) items.push(_mkItem());
  return { name: name, cap: cap, parts: parts, items: items, active: 0, cursor: 0, dropped: 0, spawned: 0, soft: true };
}

var T3 = null;              /* THREE (지연 확보) */
var built = false;
var pools = null;           /* { smoke, debris, sparks, spikes } */
var group = null;           /* THREE.Group — 풀 InstancedMesh 묶음 */
var _scene = null;
var ribbons = [];
var pillars = [];
var _events = { smoke: [], debris: [], sparks: [], spikes: [], burst: [], ribbon: [], pillar: [] };

/* 모듈 전역 스크래치 — 프레임 중 new 0건의 핵심 */
var _m4 = null, _v3 = null, _s3 = null, _q = null, _e = null, _c = null;

/* 색 팔레트 스크래치 (최대 4색) */
var _pal = { n: 0, c: [0, 0, 0, 0] };
var SMOKE_COLS = [0xcfc8bc, 0xb8b0a2, 0xdad3c6];
var DEBRIS_COLS = [0xb9b2a6, 0x8f887c, 0xd6cfc2];
var SPARK_COLS = [0xffe08a, 0xffffff, 0xffb347];
var SPIKE_COLS = [0xb9a88f, 0x9c8b74, 0xd8c8ae];

/* burst 전용 옵션 스크래치 (이벤트마다 새 객체 0) */
var _oSmoke = {}, _oDebris = {}, _oSparks = {}, _oSpikes = {};

function _log(kind) { var a = _events[kind]; if (!a) return; a.push(Date.now()); if (a.length > 64) a.shift(); }

function _px(p) { if (!p) return 0; return Array.isArray(p) ? _num(p[0], 0) : _num(p.x, 0); }
function _py(p) { if (!p) return 0; return Array.isArray(p) ? _num(p[1], 0) : _num(p.y, 0); }
function _pz(p) { if (!p) return 0; return Array.isArray(p) ? _num(p[2], 0) : _num(p.z, 0); }

function _palette(opts, def) {
  var n = 0, i, src = opts && opts.colors;
  if (src && src.length) {
    for (i = 0; i < src.length && n < 4; i++) _pal.c[n++] = src[i];
  } else if (opts && opts.color != null) {
    _pal.c[n++] = opts.color;
  }
  if (!n) for (i = 0; i < def.length && n < 4; i++) _pal.c[n++] = def[i];
  _pal.n = n;
  return _pal;
}
function _applyColor(val, pr) {
  if (typeof val === 'number' && isFinite(val)) { _c.setHex(val); }
  else if (typeof val === 'string') { try { _c.setStyle(val); } catch (e) { _c.setHex(0xffffff); } }
  else if (val && typeof val === 'object' && val.r != null) { _c.setRGB(_num(val.r, 1), _num(val.g, 1), _num(val.b, 1)); }
  else { _c.setHex(0xffffff); }
  pr.r = _c.r; pr.g = _c.g; pr.b = _c.b;
}
function _pickColor(pal, pr) { _applyColor(pal.c[(Math.random() * pal.n) | 0], pr); }

/* ================================================================ 2) 지오메트리 · 풀 구축 */
function _flatGeo(g) {
  var out = g;
  var src = g.type;
  if (g.index) {
    out = g.toNonIndexed();
    try { g.dispose(); } catch (e) {}
  }
  try { out.computeVertexNormals(); } catch (e) {}   /* 비공유 정점 → 면별 플랫 노멀 (각진 로우폴리) */
  try { out.computeBoundingSphere(); } catch (e) {}
  try { out.userData.lpSrc = src; } catch (e) {}
  return out;
}

function _mkItem() {
  return {
    alive: false, vis: false, part: 0,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
    age: 0, life: 1, size: 0.3, h: 1, w: 1, spin: 0,
    groundY: 0, grav: 14, bounce: 0.42, bounceN: 0, drag: 1.4, accel: 0,
    r: 1, g: 1, b: 1,
    sx: 0.001, sy: 0.001, sz: 0.001
  };
}

function _mkPool(name, cap, geos) {
  var T = T3, parts = [], items = [], i, j;
  for (i = 0; i < geos.length; i++) {
    var mat = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    mat.name = 'LP_' + name + '_' + i;
    var im = new T.InstancedMesh(geos[i], mat, cap);
    im.name = 'LowPolyVFX_' + name + (geos.length > 1 ? ('_' + i) : '');
    im.frustumCulled = false;
    im.count = 0;
    im.visible = false;
    im.renderOrder = 4;
    try { im.instanceMatrix.setUsage(T.DynamicDrawUsage); } catch (e) {}
    /* 미사용 슬롯 초기화 + instanceColor 버퍼 1회 선할당 (프레임 중 할당 0) */
    _v3.set(0, 0, 0); _s3.set(0.0001, 0.0001, 0.0001); _q.identity();
    _m4.compose(_v3, _q, _s3);
    _c.setHex(0xffffff);
    for (j = 0; j < cap; j++) { im.setMatrixAt(j, _m4); im.setColorAt(j, _c); }
    try { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } catch (e) {}
    parts.push({ mesh: im, geo: geos[i], mat: mat, w: 0 });
    group.add(im);
  }
  for (i = 0; i < cap; i++) items.push(_mkItem());
  return { name: name, cap: cap, parts: parts, items: items, active: 0, cursor: 0, dropped: 0, spawned: 0 };
}

function _ensure() {
  if (built) return true;
  var T = _THREE();
  if (!T || !T.InstancedMesh || !T.InstancedBufferAttribute) return false;
  T3 = T;
  _m4 = new T.Matrix4(); _v3 = new T.Vector3(); _s3 = new T.Vector3();
  _q = new T.Quaternion(); _e = new T.Euler(); _c = new T.Color(0xffffff);
  group = new T.Group();
  group.name = 'LowPolyVFX';

  var gIco = _flatGeo(new T.IcosahedronGeometry(1, 0));
  var gBox = _flatGeo(new T.BoxGeometry(1, 1, 1));
  var gTet = _flatGeo(new T.TetrahedronGeometry(0.82, 0));
  var gOct = _flatGeo(new T.OctahedronGeometry(1, 0));
  var gCone = _flatGeo(new T.ConeGeometry(0.42, 1, 5, 1));
  gCone.translate(0, 0.5, 0);   /* 밑면 y=0 → scale.y 가 위로 솟는 높이 */

  pools = {
    smoke: _mkSoftPool('smoke', V.POOL_CAPS.smoke),   /* v170: 불투명 Icosahedron 돌덩이 → 소프트 빌보드 먼지 1드로우콜 */
    debris: _mkPool('debris', V.POOL_CAPS.debris, [gBox, gTet]),
    sparks: _mkPool('sparks', V.POOL_CAPS.sparks, [gOct]),
    spikes: _mkPool('spikes', V.POOL_CAPS.spikes, [gCone])
  };
  built = true;
  if (_scene) _attachInternal(_scene);
  return true;
}

function _alloc(pool) {
  if (pool.active >= _effCap(pool.cap)) { pool.dropped++; return null; }
  var items = pool.items, n = items.length, c = pool.cursor | 0, i, pr;
  for (i = 0; i < n; i++) {
    pr = items[(c + i) % n];
    if (!pr.alive) {
      pool.cursor = (c + i + 1) % n;
      pr.alive = true;
      pool.active++;
      pool.spawned++;
      return pr;
    }
  }
  pool.dropped++;
  return null;
}

/* ================================================================ 3) 풀 스폰 API */
V.smoke = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), y = _py(pos), z = _pz(pos);
  var lk = _clamp(_num(opts.levelK, 1), 0.3, 1.3);   /* v170: 레벨 비례 VFX 스케일(초반 작게 · 후반 풀) */
  var n = Math.round(_num(opts.count, 6)); n = n < 1 ? 1 : (n > 24 ? 24 : n);
  if (lk < 0.95) n = Math.max(1, Math.round(n * (0.55 + 0.45 * lk)));
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var size = _clamp(_num(opts.size, 0.55) * lk * 0.7, 0.05, 4); /* v171(44595): 흰 먼지 덩어리 축소 — 0.7× 더 작고(opacity ≤ 0.28) 연하게 */
  var power = _clamp(_num(opts.power, 1), 0.1, 4);
  var spread = _clamp(_num(opts.spread, size * 0.9), 0, 6);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var pal = _palette(opts, SMOKE_COLS);
  var pool = pools.smoke, made = 0, i, pr, a, sp;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    a = Math.random() * TAU; sp = _rand(0.25, 1.0) * power;
    pr.part = 0;
    pr.x = x + _rand(-1, 1) * spread * 0.55;
    pr.y = y + _rand(-0.12, 0.5) * size;
    pr.z = z + _rand(-1, 1) * spread * 0.55;
    pr.vx = Math.cos(a) * sp * spread; pr.vz = Math.sin(a) * sp * spread;
    pr.vy = _rand(0.45, 1.3) * power;
    pr.rx = 0; pr.ry = 0; pr.rz = 0;   /* 빌보드 — 회전 없음(셰이더가 카메라 정면) */
    pr.vrx = 0; pr.vry = 0; pr.vrz = 0;
    pr.age = 0; pr.life = _rand(0.62, 1.0) * lifeK;
    pr.size = size * _rand(0.75, 1.35);
    pr.drag = 1.6; pr.vis = true; pr.fade = 0;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 1;
    made++;
  }
  if (made) _log('smoke');
  return made;
};

V.debris = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), y = _py(pos), z = _pz(pos);
  var n = Math.round(_num(opts.count, 8)); n = n < 1 ? 1 : (n > 32 ? 32 : n);
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var size = _clamp(_num(opts.size, 0.22), 0.05, 3);
  var power = _clamp(_num(opts.power, 1), 0.1, 4);
  var groundY = _num(opts.groundY, 0);
  var grav = _clamp(_num(opts.gravity, 16), 0, 80);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var spread = _clamp(_num(opts.spread, 0.25), 0, 5);
  var kindOpt = opts.kind;
  var pal = _palette(opts, DEBRIS_COLS);
  var pool = pools.debris, made = 0, i, pr, a, sp;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    pr.part = (kindOpt === 'box') ? 0 : (kindOpt === 'tetra') ? 1 : (Math.random() < 0.5 ? 0 : 1);
    a = Math.random() * TAU; sp = _rand(1.5, 4.0) * power;
    pr.x = x + _rand(-1, 1) * spread;
    pr.y = y + _rand(0.05, 0.35) * size * 2;
    pr.z = z + _rand(-1, 1) * spread;
    pr.vx = Math.cos(a) * sp; pr.vz = Math.sin(a) * sp; pr.vy = _rand(2.6, 5.6) * power;
    pr.rx = _rand(0, TAU); pr.ry = _rand(0, TAU); pr.rz = _rand(0, TAU);
    pr.vrx = _rand(-9, 9); pr.vry = _rand(-9, 9); pr.vrz = _rand(-9, 9);
    pr.age = 0; pr.life = _rand(0.95, 1.45) * lifeK;
    pr.size = size * _rand(0.75, 1.3);
    pr.groundY = groundY; pr.grav = grav; pr.bounce = 0.42; pr.bounceN = 0; pr.vis = true;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 0.001;
    made++;
  }
  if (made) _log('debris');
  return made;
};

V.sparks = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), y = _py(pos), z = _pz(pos);
  var lk = _clamp(_num(opts.levelK, 1), 0.3, 1.3);   /* v170: 레벨 비례 VFX 스케일 */
  var n = Math.round(_num(opts.count, 12)); n = n < 1 ? 1 : (n > 40 ? 40 : n);
  if (lk < 0.95) n = Math.max(1, Math.round(n * (0.5 + 0.5 * lk)));
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var size = _clamp(_num(opts.size, 0.15) * lk, 0.03, 2);
  var power = _clamp(_num(opts.power, 1), 0.1, 4);
  var speed = _clamp(_num(opts.speed, 1) * power, 0.2, 3);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var spread = _clamp(_num(opts.spread, 0.1), 0, 4);
  var pal = _palette(opts, SPARK_COLS);
  var pool = pools.sparks, made = 0, i, pr, th, cy, rr, sp;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    pr.part = 0;
    /* 구면 균일 방향 + 위쪽 바이어스 */
    cy = _rand(-0.35, 1.0);
    rr = Math.sqrt(Math.max(0, 1 - cy * cy));
    th = Math.random() * TAU;
    sp = _rand(2.6, 6.2) * speed;
    pr.x = x + _rand(-1, 1) * spread;
    pr.y = y + _rand(-0.5, 1) * spread * 0.4;
    pr.z = z + _rand(-1, 1) * spread;
    pr.vx = rr * Math.cos(th) * sp; pr.vy = cy * sp + 0.5; pr.vz = rr * Math.sin(th) * sp;
    pr.accel = _rand(6, 14) * speed; pr.drag = 1.4;
    pr.rx = _rand(0, TAU); pr.ry = _rand(0, TAU); pr.rz = _rand(0, TAU);
    pr.vrx = _rand(-14, 14); pr.vry = _rand(-14, 14); pr.vrz = _rand(-14, 14);
    pr.age = 0; pr.life = _rand(0.32, 0.62) * lifeK;
    pr.size = size * _rand(0.7, 1.35);
    pr.vis = true;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 0.001;
    made++;
  }
  if (made) _log('sparks');
  return made;
};

V.spikes = function (pos, opts) {
  if (!_ensure()) return 0;
  opts = opts || {};
  var x = _px(pos), z = _pz(pos);
  var baseY = _py(pos);
  var n = Math.round(_num(opts.count, 8)); n = n < 1 ? 1 : (n > 24 ? 24 : n);
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));
  var radius = _clamp(_num(opts.radius, 1.0), 0.1, 8);
  var height = _clamp(_num(opts.height, 0.9), 0.1, 6);
  var width = _clamp(_num(opts.width, 1), 0.3, 4);
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var groundY = opts.groundY != null ? _num(opts.groundY, baseY) : baseY;
  var yaw = _num(opts.yaw, Math.random() * TAU);
  var stagger = _clamp(_num(opts.stagger, 0.12), 0, 1);
  var pal = _palette(opts, SPIKE_COLS);
  var pool = pools.spikes, made = 0, i, pr, ang, rr, tilt;
  for (i = 0; i < n; i++) {
    pr = _alloc(pool); if (!pr) break;
    _pickColor(pal, pr);
    pr.part = 0;
    ang = yaw + (i / n) * TAU + _rand(-0.12, 0.12);
    rr = radius * (0.82 + 0.18 * Math.random());
    pr.x = x + Math.cos(ang) * rr;
    pr.z = z + Math.sin(ang) * rr;
    pr.y = groundY;
    tilt = _rand(0.10, 0.30);
    pr.rx = tilt * Math.sin(ang);
    pr.ry = Math.random() * TAU;
    pr.rz = -tilt * Math.cos(ang);
    pr.spin = _rand(-1.5, 1.5);
    pr.w = _rand(0.8, 1.3) * (0.42 + radius * 0.24) * width;
    pr.h = height * _rand(0.7, 1.25);
    pr.age = -(stagger * (i / n + _rand(0, 0.3)));   /* 링 지연 팝업 (stagger 0 → 즉시) */
    pr.life = _rand(0.55, 0.78) * lifeK;
    pr.vis = false;
    pr.sx = 0.001; pr.sy = 0.001; pr.sz = 0.001;
    made++;
  }
  if (made) _log('spikes');
  return made;
};

/* ================================================================ 4) 테마 프리셋 8종 + burst */
var THEMES = {
  fire: {
    ko: '불', colors: [0xff7a1f, 0xffc23a, 0xff3d12], smoke: [0x6a5142, 0x4a382e],
    counts: { smoke: 6, debris: 0, sparks: 18, spikes: 3 },
    sizes: { smoke: 0.55, debris: 0.22, sparks: 0.16, spikes: 0.75 },
    speed: 1.15, radius: 0.95
  },
  ice: {
    ko: '얼음', colors: [0x9fe8ff, 0x4fc3ff, 0xffffff], smoke: [0xcfefff, 0x9fd4f0],
    counts: { smoke: 3, debris: 10, sparks: 10, spikes: 6 },
    sizes: { smoke: 0.45, debris: 0.24, sparks: 0.15, spikes: 0.9 },
    speed: 1.05, radius: 1.0
  },
  holy: {
    ko: '신성', colors: [0xffe680, 0xfff6c8, 0xffc93a], smoke: [0xfff1c0, 0xffe2a0],
    counts: { smoke: 4, debris: 2, sparks: 18, spikes: 5 },
    sizes: { smoke: 0.5, debris: 0.2, sparks: 0.17, spikes: 0.95 },
    speed: 1.1, radius: 0.95
  },
  shadow: {
    ko: '암흑', colors: [0x8a4dff, 0x4a1f8a, 0xc9a0ff], smoke: [0x33224a, 0x241736],
    counts: { smoke: 9, debris: 4, sparks: 12, spikes: 3 },
    sizes: { smoke: 0.62, debris: 0.22, sparks: 0.15, spikes: 0.85 },
    speed: 0.95, radius: 1.05
  },
  poison: {
    ko: '독', colors: [0x7dff4a, 0x2fc23a, 0xd4ff7a], smoke: [0x3f5f2d, 0x2c4a24],
    counts: { smoke: 9, debris: 4, sparks: 10, spikes: 3 },
    sizes: { smoke: 0.6, debris: 0.2, sparks: 0.14, spikes: 0.8 },
    speed: 0.95, radius: 1.05
  },
  arcane: {
    ko: '비전', colors: [0xc77dff, 0x5ad8ff, 0xff7ae0], smoke: [0x4a3a7a, 0x3a2a6a],
    counts: { smoke: 4, debris: 4, sparks: 18, spikes: 4 },
    sizes: { smoke: 0.5, debris: 0.2, sparks: 0.16, spikes: 0.9 },
    speed: 1.1, radius: 1.0
  },
  earth: {
    ko: '대지', colors: [0xb07a3a, 0x8a5a2a, 0xd9b06a], smoke: [0x7a6248, 0x5a4733],
    counts: { smoke: 8, debris: 14, sparks: 4, spikes: 7 },
    sizes: { smoke: 0.6, debris: 0.3, sparks: 0.13, spikes: 1.05 },
    speed: 1.0, radius: 1.1
  },
  candy: {
    ko: '캔디', colors: [0xff7ac8, 0x7ae8ff, 0xfff27a], smoke: [0xffd0ec, 0xffe6f5],
    counts: { smoke: 4, debris: 8, sparks: 16, spikes: 2 },
    sizes: { smoke: 0.45, debris: 0.24, sparks: 0.16, spikes: 0.7 },
    speed: 1.05, radius: 0.95
  }
};
V.THEMES = THEMES;

V.burst = function (pos, theme, opts) {
  var out = { theme: '', smoke: 0, debris: 0, sparks: 0, spikes: 0, total: 0 };
  if (!_ensure()) return out;
  opts = opts || {};
  var key = (typeof theme === 'string' && THEMES[theme]) ? theme : 'fire';
  var th = THEMES[key];
  var dens = _clamp(_num(opts.density, 1), 0.1, 3);
  var sizeK = _clamp(_num(opts.size, 1), 0.2, 3);
  var power = _clamp(_num(opts.power, 1), 0.2, 3) * th.speed;
  var lifeK = _clamp(_num(opts.life, 1), 0.2, 3);
  var groundY = _num(opts.groundY, _py(pos));
  var lvK = _clamp(_num(opts.levelK, 1), 0.3, 1.3);   /* v170: 레벨 비례 VFX 스케일 (smoke·sparks) */

  /* smoke */
  _oSmoke.count = Math.round(th.counts.smoke * dens);
  _oSmoke.size = th.sizes.smoke * sizeK;
  _oSmoke.colors = th.smoke; _oSmoke.color = null;
  _oSmoke.power = power; _oSmoke.spread = th.radius * sizeK; _oSmoke.life = lifeK; _oSmoke.levelK = lvK;
  /* debris */
  _oDebris.count = Math.round(th.counts.debris * dens);
  _oDebris.size = th.sizes.debris * sizeK;
  _oDebris.colors = th.colors; _oDebris.color = null;
  _oDebris.power = power; _oDebris.spread = th.radius * 0.25 * sizeK; _oDebris.life = lifeK;
  _oDebris.groundY = groundY; _oDebris.gravity = 16; _oDebris.kind = 'auto';
  /* sparks */
  _oSparks.count = Math.round(th.counts.sparks * dens);
  _oSparks.size = th.sizes.sparks * sizeK;
  _oSparks.colors = th.colors; _oSparks.color = null;
  _oSparks.power = power; _oSparks.speed = th.speed; _oSparks.spread = th.radius * 0.12 * sizeK; _oSparks.life = lifeK; _oSparks.levelK = lvK;
  /* spikes */
  _oSpikes.count = Math.round(th.counts.spikes * dens);
  _oSpikes.radius = th.radius * sizeK; _oSpikes.height = th.sizes.spikes * sizeK; _oSpikes.width = 1;
  _oSpikes.colors = th.colors; _oSpikes.color = null;
  _oSpikes.life = lifeK; _oSpikes.groundY = groundY; _oSpikes.stagger = 0.12;

  if (th.counts.smoke > 0) out.smoke = V.smoke(pos, _oSmoke);
  if (th.counts.debris > 0) out.debris = V.debris(pos, _oDebris);
  if (th.counts.sparks > 0) out.sparks = V.sparks(pos, _oSparks);
  if (th.counts.spikes > 0) out.spikes = V.spikes(pos, _oSpikes);
  out.theme = key;
  out.total = out.smoke + out.debris + out.sparks + out.spikes;
  _log('burst');
  return out;
};

/* ================================================================ 5) slashRibbon — 3D 곡면 초승달 솔리드 리본 */
var RIB_VS = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  vUv = uv;',
  '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
  '  vView = -mv.xyz;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');
var RIB_FS = [
  'uniform vec3 uColor;',
  'uniform vec3 uColor2;',
  'uniform float uOpacity;',
  'uniform float uHead;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.5);',
  '  float sweep = 1.0 - smoothstep(max(uHead - 0.16, 0.0), uHead + 0.001, vUv.x);',
  '  float tip = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));',
  '  float ridge = 0.55 + 0.45 * cos(vUv.y * 6.2831853);',
  '  float wob = 0.84 + 0.16 * sin(vUv.x * 22.0 - uTime * 30.0);',
  '  float a = (0.30 + 0.70 * rim) * ridge * sweep * tip * wob * uOpacity;',
  '  if (a < 0.008) discard;',
  '  vec3 col = mix(uColor, uColor2, clamp(rim * 0.85 + ridge * 0.25, 0.0, 1.0));',
  '  gl_FragColor = vec4(col * 1.15, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _releaseRibbon(rb) {
  if (!rb) return;
  try { if (rb.mesh && rb.mesh.parent) rb.mesh.parent.remove(rb.mesh); } catch (e) {}
  try { if (rb.geo) rb.geo.dispose(); } catch (e) {}
  try { if (rb.mat) rb.mat.dispose(); } catch (e) {}
  if (rb.mesh) rb.mesh.visible = false;
}

V.slashRibbon = function (pos, dir, opts) {
  if (!_ensure()) return null;
  opts = opts || {};
  var T = T3;
  var x = _px(pos), y = _py(pos) + _num(opts.y, 0), z = _pz(pos);
  var yaw = 0;
  if (typeof dir === 'number') yaw = _num(dir, 0);
  else if (Array.isArray(dir)) yaw = Math.atan2(_num(dir[0], 0), _num(dir[2], 1));
  else if (dir && typeof dir === 'object') {
    if (dir.yaw != null) yaw = _num(dir.yaw, 0);
    else if (dir.x != null || dir.z != null) yaw = Math.atan2(_num(dir.x, 0), _num(dir.z, 1));
  }
  yaw += _num(opts.yaw, 0);

  var R = _clamp(_num(opts.radius, 1.55), 0.2, 12);
  var Wd = _clamp(_num(opts.width, 0.62), 0.05, 5);
  var arc = _clamp(_num(opts.arc, 2.1), 0.4, 6.0);
  var seg = Math.round(_clamp(_num(opts.segments, 12), 6, 32));
  var life = _clamp(_num(opts.life, 0.30), 0.08, 2.0);
  var arch = _clamp(_num(opts.arch, Wd * 0.55), -2, 4);
  var col = opts.color != null ? opts.color : 0xbfeaff;
  var col2 = opts.color2 != null ? opts.color2 : 0xffffff;
  var op = _clamp(_num(opts.opacity, 0.95), 0, 1);
  var spin = _num(opts.spin, 0);
  var roll = _num(opts.roll, 0);

  /* 3D 곡면 초승달 — 단면이 다이아몬드(4각)인 닫힌 솔리드라 정면/측면/위 어느 각도에서도 입체 */
  var rows = seg + 1, vcount = rows * 4;
  var posArr = new Float32Array(vcount * 3);
  var uvArr = new Float32Array(vcount * 2);
  var idx = [];
  var i, k, s, th, taper, w, yb, sinT, cosT, rr, yy, vi, vv;
  for (i = 0; i < rows; i++) {
    s = i / seg;
    th = (s - 0.5) * arc;
    taper = Math.pow(Math.sin(Math.PI * s), 0.72);
    w = Wd * taper;
    yb = arch * Math.sin(Math.PI * s);
    sinT = Math.sin(th); cosT = Math.cos(th);
    for (k = 0; k < 4; k++) {
      if (k === 0) { rr = R - w * 0.5; yy = yb; }
      else if (k === 1) { rr = R; yy = yb + w * 0.42; }
      else if (k === 2) { rr = R + w * 0.5; yy = yb; }
      else { rr = R; yy = yb - w * 0.42; }
      vi = i * 4 + k;
      posArr[vi * 3] = sinT * rr; posArr[vi * 3 + 1] = yy; posArr[vi * 3 + 2] = cosT * rr;
      uvArr[vi * 2] = s; uvArr[vi * 2 + 1] = k / 4;
    }
  }
  for (i = 0; i < seg; i++) {
    for (k = 0; k < 4; k++) {
      var a0 = i * 4 + k, b0 = i * 4 + ((k + 1) % 4), c0 = (i + 1) * 4 + ((k + 1) % 4), d0 = (i + 1) * 4 + k;
      idx.push(a0, b0, c0, a0, c0, d0);
    }
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(posArr, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvArr, 2));
  geo.setIndex(idx);
  try { geo.computeVertexNormals(); } catch (e) {}
  try { geo.computeBoundingSphere(); } catch (e) {}

  var mat = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(col) },
      uColor2: { value: new T.Color(col2) },
      uOpacity: { value: op },
      uHead: { value: 0.02 },
      uTime: { value: 0 }
    },
    vertexShader: RIB_VS,
    fragmentShader: RIB_FS,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false
  });
  var mesh = new T.Mesh(geo, mat);
  mesh.name = 'LowPolyVFX_SlashRibbon';
  mesh.position.set(x, y, z);
  mesh.rotation.set(0, yaw, roll);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;

  var cap = _capList(V.RIBBON_MAX);
  while (ribbons.length >= cap) _releaseRibbon(ribbons.shift());
  var rec = {
    mesh: mesh, geo: geo, mat: mat, t: 0, life: life, yaw0: yaw, roll0: roll,
    spin: spin, scale0: _clamp(_num(opts.scale, 1), 0.1, 6), opacity: op
  };
  ribbons.push(rec);
  if (_scene && mesh.parent !== _scene) _scene.add(mesh);
  _log('ribbon');
  return mesh;
};

/* ================================================================ 6) pillar — 3D 다면체 빛기둥 (프레넬풍 그라데이션 셰이더) */
var PIL_VS = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  vUv = uv;',
  '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
  '  vView = -mv.xyz;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');
var PIL_FS = [
  'uniform vec3 uColor;',
  'uniform vec3 uColor2;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'uniform float uFresPow;',
  'uniform float uCore;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vView;',
  'void main(){',
  '  float nv = abs(dot(normalize(vNormal), normalize(vView)));',
  '  float fres = pow(1.0 - nv, uFresPow);',
  '  float grad = (0.10 + 0.90 * pow(1.0 - vUv.y, 1.45)) * (1.0 - smoothstep(0.70, 1.0, vUv.y));',
  '  float flick = 0.84 + 0.16 * sin(uTime * 16.0 + vUv.y * 9.0 + vUv.x * 12.566);',
  '  float a = ((1.0 - uCore) * (0.12 + 0.88 * fres) + uCore * (0.45 + 0.55 * fres)) * grad * flick * uOpacity;',
  '  if (a < 0.008) discard;',
  '  vec3 col = mix(uColor, uColor2, clamp(pow(fres, 1.5) * 0.9 + uCore * 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(col * 1.1, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _pillarGeo(T, rTop, rBot, seg, hseg) {
  var g = new T.CylinderGeometry(rTop, rBot, 1, seg, hseg, true);
  var out = _flatGeo(g);       /* 비인덱스 + 면별 노멀 = 다면체 각진 기둥 */
  out.translate(0, 0.5, 0);    /* 밑면 y=0 → scale.y = 높이 */
  return out;
}
function _pillarMat(T, col, col2, op, fresPow, core) {
  return new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(col) },
      uColor2: { value: new T.Color(col2) },
      uOpacity: { value: op },
      uTime: { value: 0 },
      uFresPow: { value: fresPow },
      uCore: { value: core }
    },
    vertexShader: PIL_VS,
    fragmentShader: PIL_FS,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false
  });
}
function _releasePillar(rec) {
  if (!rec) return;
  try { if (rec.group && rec.group.parent) rec.group.parent.remove(rec.group); } catch (e) {}
  if (rec.parts) {
    for (var i = 0; i < rec.parts.length; i++) {
      try { rec.parts[i].geo.dispose(); } catch (e) {}
      try { rec.parts[i].mat.dispose(); } catch (e) {}
    }
  }
}

V.pillar = function (pos, opts) {
  if (!_ensure()) return null;
  opts = opts || {};
  var T = T3;
  var x = _px(pos), y = _py(pos) + _num(opts.y, 0), z = _pz(pos);
  var R = _clamp(_num(opts.radius, 0.85), 0.1, 8);
  var H = _clamp(_num(opts.height, 4.2), 0.5, 24);
  var life = _clamp(_num(opts.life, 0.9), 0.12, 5);
  var seg = Math.round(_clamp(_num(opts.segments, 7), 5, 14));
  var col = opts.color != null ? opts.color : 0xffe08a;
  var col2 = opts.color2 != null ? opts.color2 : 0xffffff;
  var op = _clamp(_num(opts.opacity, 0.9), 0, 1);

  var outerGeo = _pillarGeo(T, R * 0.80, R, seg, 3);
  var coreGeo = _pillarGeo(T, R * 0.32, R * 0.46, 5, 1);
  var outerMat = _pillarMat(T, col, col2, op, 2.05, 0.0);
  var coreMat = _pillarMat(T, col, col2, op, 1.15, 1.0);
  var outer = new T.Mesh(outerGeo, outerMat);
  outer.name = 'outer'; outer.frustumCulled = false; outer.renderOrder = 6;
  var core = new T.Mesh(coreGeo, coreMat);
  core.name = 'core'; core.frustumCulled = false; core.renderOrder = 7;
  var g = new T.Group();
  g.name = 'LowPolyVFX_Pillar';
  g.add(outer); g.add(core);
  g.position.set(x, y, z);
  g.scale.set(0.8, 0.001, 0.8);

  var cap = _capList(V.PILLAR_MAX);
  while (pillars.length >= cap) _releasePillar(pillars.shift());
  var rec = {
    group: g,
    parts: [{ mesh: outer, geo: outerGeo, mat: outerMat }, { mesh: core, geo: coreGeo, mat: coreMat }],
    t: 0, life: life, height: H, opacity: op,
    spin: _num(opts.spin, 0.55), grip: _clamp(_num(opts.scale, 1), 0.25, 5)
  };
  pillars.push(rec);
  if (_scene && g.parent !== _scene) _scene.add(g);
  _log('pillar');
  return g;
};

function _capList(max) { return _lowFx() ? Math.max(1, Math.ceil(max * 0.5)) : max; }

/* ==== V152:UPDATE_BEGIN (0 GC 구간 — 이 구간에는 객체 할당이 0건이어야 한다) ==== */
var _UPD = {
  smoke: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    var u = pr.age / pr.life;
    var k = Math.exp(-pr.drag * dt);
    pr.vx *= k; pr.vz *= k; pr.vy = pr.vy * k + 0.9 * dt;   /* 부양 + 감쇠 */
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
    /* v170 소프트 먼지 — smoothstep 으로 부드럽게 커지며 떠오르고 → 끝에서 스르르 알파 페이드아웃 */
    var swell = _smooth(Math.min(1, u / 0.42));
    var fade = 1 - _smooth((u - 0.38) / 0.62);
    var s = pr.size * (0.34 + 0.66 * swell);
    if (s < 0.0005) s = 0.0005;
    pr.sx = s; pr.sy = s; pr.sz = 1;
    pr.fade = fade;
    pr.vis = fade > 0.01;
    return true;
  },
  debris: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    var u = pr.age / pr.life;
    if (pr.grav > 0) pr.vy -= pr.grav * dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
    var hs = pr.size * 0.45;
    if (pr.y - hs < pr.groundY) {                            /* 바닥 바운스 */
      pr.y = pr.groundY + hs;
      if (pr.vy < 0) {
        pr.vy = -pr.vy * pr.bounce;
        pr.vx *= 0.62; pr.vz *= 0.62;
        pr.vrx *= 0.7; pr.vry *= 0.7; pr.vrz *= 0.7;
        pr.bounceN++;
        if (pr.bounceN >= 3 || pr.vy < 1.0) {
          pr.vy = 0; pr.grav = 0;
          pr.vx *= 0.5; pr.vz *= 0.5;
          pr.vrx *= 0.35; pr.vry *= 0.35; pr.vrz *= 0.35;
        }
      }
    }
    pr.rx += pr.vrx * dt; pr.ry += pr.vry * dt; pr.rz += pr.vrz * dt;   /* 3축 회전 */
    var taper = 1 - _smooth((u - 0.74) / 0.26);
    var s = pr.size * taper;
    if (s < 0.0005) s = 0.0005;
    pr.sx = s * 0.92; pr.sy = s * 1.12; pr.sz = s * 0.92;
    return true;
  },
  sparks: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    var u = pr.age / pr.life;
    var sp = Math.sqrt(pr.vx * pr.vx + pr.vy * pr.vy + pr.vz * pr.vz);
    if (sp > 0.0001) {                                       /* 방사형 가속(속도 방향) */
      var add = pr.accel * dt;
      pr.vx += (pr.vx / sp) * add;
      pr.vy += (pr.vy / sp) * add;
      pr.vz += (pr.vz / sp) * add;
    }
    var k = Math.exp(-pr.drag * dt);
    pr.vx *= k; pr.vy *= k; pr.vz *= k;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
    pr.rx += pr.vrx * dt; pr.ry += pr.vry * dt; pr.rz += pr.vrz * dt;
    var taper = Math.pow(1 - u, 1.35);                       /* 스케일 테이퍼 */
    var pop = pr.age * 45; if (pop > 1) pop = 1;
    var s = pr.size * taper * pop;
    if (s < 0.0005) s = 0.0005;
    pr.sx = s; pr.sy = s * 1.25; pr.sz = s;
    return true;
  },
  spikes: function (pr, dt) {
    pr.age += dt;
    if (pr.age >= pr.life) return false;
    if (pr.age < 0) { pr.vis = false; return true; }          /* 링 지연 대기 */
    pr.vis = true;
    var u = pr.age / pr.life;
    var pop;
    if (u < 0.20) pop = _easeOutBack(u / 0.20);               /* 0 → 1 (살짝 오버슈트) */
    else if (u < 0.68) pop = 1;                               /* 유지 */
    else pop = 1 - _easeInCubic((u - 0.68) / 0.32);           /* 1 → 0 팝업 다운 */
    if (pop < 0.001) pop = 0.001;
    var hs = pr.w * (0.5 + 0.5 * (pop > 1 ? 1 : pop));
    pr.sx = hs; pr.sz = hs; pr.sy = pr.h * pop;
    pr.ry += pr.spin * dt;
    return true;
  }
};

function _tickPools(dt) {
  var q, name, pool, items, parts, i, j, pr, part, w, alive, fn, arr;
  for (q = 0; q < POOL_NAMES.length; q++) {
    name = POOL_NAMES[q];
    pool = pools[name];
    if (!pool) continue;
    items = pool.items; parts = pool.parts;
    for (j = 0; j < parts.length; j++) parts[j].w = 0;
    alive = 0; fn = _UPD[name];
    for (i = 0; i < items.length; i++) {
      pr = items[i];
      if (!pr.alive) continue;
      if (!fn(pr, dt)) { pr.alive = false; pr.vis = false; continue; }
      alive++;
      if (!pr.vis) continue;
      part = parts[pr.part] || parts[0];
      w = part.w;
      if (w >= pool.cap) continue;
      if (pool.soft) {
        _q.identity();
      } else {
        _e.set(pr.rx, pr.ry, pr.rz);
        _q.setFromEuler(_e);
      }
      _v3.set(pr.x, pr.y, pr.z);
      _s3.set(pr.sx, pr.sy, pool.soft ? 1 : pr.sz);
      _m4.compose(_v3, _q, _s3);
      part.mesh.setMatrixAt(w, _m4);
      arr = part.mesh.instanceColor.array;
      arr[w * 3] = pr.r; arr[w * 3 + 1] = pr.g; arr[w * 3 + 2] = pr.b;
      if (pool.soft) {
        var fArr = part.mesh.geometry.attributes.aFade.array; fArr[w] = pr.fade == null ? 1 : pr.fade;
      }
      part.w = w + 1;
    }
    pool.active = alive;
    for (j = 0; j < parts.length; j++) {
      part = parts[j];
      if (part.mesh.count !== part.w) part.mesh.count = part.w;
      part.mesh.visible = part.w > 0;
      if (part.w > 0) {
        part.mesh.instanceMatrix.needsUpdate = true;
        part.mesh.instanceColor.needsUpdate = true;
        if (pool.soft) part.mesh.geometry.attributes.aFade.needsUpdate = true;
      }
    }
  }
}

function _tickRibbons(dt) {
  var i, rb, u, head, env, sc, tail;
  for (i = ribbons.length - 1; i >= 0; i--) {
    rb = ribbons[i];
    rb.t += dt;
    u = rb.t / rb.life;
    if (u >= 1) { _releaseRibbon(rb); ribbons.splice(i, 1); continue; }
    head = u / 0.42; if (head > 1) head = 1; head = 1 - (1 - head) * (1 - head);
    env = (u < 0.12 ? u / 0.12 : 1) * (u > 0.35 ? Math.pow(1 - (u - 0.35) / 0.65, 1.3) : 1);
    tail = 1 - u;
    sc = rb.scale0 * (0.86 + 0.22 * (1 - tail * tail * tail));
    rb.mesh.scale.set(sc, sc, sc);
    rb.mesh.rotation.y = rb.yaw0 + rb.spin * rb.t;
    rb.mesh.rotation.z = rb.roll0 * (1 - 0.35 * u);
    rb.mat.uniforms.uHead.value = head;
    rb.mat.uniforms.uOpacity.value = rb.opacity * env;
    rb.mat.uniforms.uTime.value = rb.t;
  }
}

function _tickPillars(dt) {
  var i, j, rec, u, grow, gk, fade, sc;
  for (i = pillars.length - 1; i >= 0; i--) {
    rec = pillars[i];
    rec.t += dt;
    u = rec.t / rec.life;
    if (u >= 1) { _releasePillar(rec); pillars.splice(i, 1); continue; }
    grow = u / 0.22; if (grow > 1) grow = 1;
    gk = 1 - grow; grow = 1 - gk * gk * gk;
    fade = u < 0.60 ? 1 : 1 - _smooth((u - 0.60) / 0.40);
    sc = (0.78 + 0.22 * grow) * rec.grip;
    rec.group.scale.set(sc, Math.max(0.001, grow * rec.height), sc);
    rec.group.rotation.y += dt * rec.spin;
    for (j = 0; j < rec.parts.length; j++) {
      rec.parts[j].mat.uniforms.uTime.value = rec.t;
      rec.parts[j].mat.uniforms.uOpacity.value = rec.opacity * fade;
    }
  }
}

/* v170 — 레벨 비례 VFX 스케일 계수 (44508 "처음부터 너무 기술이 화려하다")
   Lv.1~2: 0.45~0.6× (절제된 타격) · Lv.3~5: 0.75~0.9× · Lv.6+: 1.0→1.25× (풀 이펙트) */
V.levelK = function (lv) {
  lv = +lv || 1;
  if (lv <= 2) return 0.52;
  if (lv <= 3) return 0.75;
  if (lv <= 4) return 0.80;
  if (lv <= 5) return 0.88;
  if (lv <= 6) return 1.0;
  return Math.min(1.25, 1.0 + (lv - 6) * 0.05);
};
V.SOFT_DUST = true;   /* v170: smoke = 소프트 알파 빌보드(1드로우콜) — 불투명 다면체 덩어리 0 */

V.update = function (dt) {
  dt = +dt;
  if (!(dt > 0) || !isFinite(dt)) return;      /* NaN · 0 · 음수 방어 */
  if (dt > MAX_DT) dt = MAX_DT;                /* 탭 복귀·hidden 프레임 폭주 방어 (≤ 0.05) */
  if (root && root.document && root.document.hidden) return;   /* hidden 정지 */
  if (!built) return;
  _tickPools(dt);
  _tickRibbons(dt);
  _tickPillars(dt);
};
/* ==== V152:UPDATE_END ==== */

/* ================================================================ 7) attach · clear · stats */
function _attachInternal(scene) {
  if (!scene || !group) return;
  var i;
  if (group.parent && group.parent !== scene) { try { group.parent.remove(group); } catch (e) {} }
  if (group.parent !== scene) scene.add(group);
  for (i = 0; i < ribbons.length; i++) {
    if (ribbons[i].mesh.parent !== scene) {
      try { if (ribbons[i].mesh.parent) ribbons[i].mesh.parent.remove(ribbons[i].mesh); } catch (e) {}
      scene.add(ribbons[i].mesh);
    }
  }
  for (i = 0; i < pillars.length; i++) {
    if (pillars[i].group.parent !== scene) {
      try { if (pillars[i].group.parent) pillars[i].group.parent.remove(pillars[i].group); } catch (e) {}
      scene.add(pillars[i].group);
    }
  }
}

V.attach = function (scene) {
  if (!scene) return V;
  _scene = scene;
  if (_ensure()) _attachInternal(scene);
  return V;
};

V.clear = function (scene) {
  var i, j, q, pool, part;
  if (scene && _scene && scene !== _scene) return V;
  if (built && pools) {
    for (q = 0; q < POOL_NAMES.length; q++) {
      pool = pools[POOL_NAMES[q]];
      if (!pool) continue;
      for (i = 0; i < pool.items.length; i++) { pool.items[i].alive = false; pool.items[i].vis = false; }
      pool.active = 0;
      for (j = 0; j < pool.parts.length; j++) {
        part = pool.parts[j];
        part.w = 0;
        part.mesh.count = 0;
        part.mesh.visible = false;
      }
    }
  }
  for (i = ribbons.length - 1; i >= 0; i--) { _releaseRibbon(ribbons[i]); ribbons.splice(i, 1); }
  for (i = pillars.length - 1; i >= 0; i--) { _releasePillar(pillars[i]); pillars.splice(i, 1); }
  return V;
};

V.stats = function () {
  var out = {
    version: VERSION, low: _lowFx(), maxDt: MAX_DT, built: built, attached: !!_scene,
    pools: {}, active: {}, caps: {}, dropped: {}, spawned: {},
    ribbons: ribbons.length, pillars: pillars.length,
    ribbonCap: _capList(V.RIBBON_MAX), pillarCap: _capList(V.PILLAR_MAX)
  };
  var q, name, pool, cap, total = 0;
  for (q = 0; q < POOL_NAMES.length; q++) {
    name = POOL_NAMES[q];
    cap = V.POOL_CAPS[name];
    pool = (built && pools) ? pools[name] : null;
    out.caps[name] = cap;
    out.pools[name] = { cap: cap, capEff: _effCap(cap), alive: pool ? pool.active : 0, parts: pool ? pool.parts.length : 0 };
    out.active[name] = pool ? pool.active : 0;
    out.dropped[name] = pool ? pool.dropped : 0;
    out.spawned[name] = pool ? pool.spawned : 0;
    total += out.active[name];
  }
  out.active.total = total;
  return out;
};

/* 테스트·검증용 훅 */
V._effCaps = function () {
  return {
    low: _lowFx(),
    smoke: _effCap(V.POOL_CAPS.smoke), debris: _effCap(V.POOL_CAPS.debris),
    sparks: _effCap(V.POOL_CAPS.sparks), spikes: _effCap(V.POOL_CAPS.spikes),
    ribbon: _capList(V.RIBBON_MAX), pillar: _capList(V.PILLAR_MAX)
  };
};

/* ================================================================ 8) 노출 (window.LowPolyVFX · CPL.LowPolyVFX) */
if (root) {
  root.LowPolyVFX = V;
  try {
    if (root.CPL) root.CPL.LowPolyVFX = V;
    else root.CPL = { LowPolyVFX: V };
  } catch (e) {}
}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = V; } catch (e) {} }

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [4/15] petland-minigame-motion.js ─── */
/* Shared deterministic visual motion. Gameplay clocks and hit detection stay in each game. */
(function(D){
'use strict';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
const ease=(v)=>{v=clamp(v);return v*v*(3-2*v);};
const phase=(v,a,b)=>clamp((v-a)/(b-a));
const lerp=(a,b,u)=>a+(b-a)*u;
function flip(u){
  u=clamp(u); const progress=ease(phase(u,.08,.92));
  return {angle:progress*Math.PI,frame:[0,45,90,135,180][Math.round(progress*4)],lift:Math.sin(progress*Math.PI),front:progress<.5,reveal:ease(phase(u,.83,1))};
}
function pour(u,cx,cy,cw,ch){
  u=clamp(u);const enter=ease(phase(u,0,.17)),exit=ease(phase(u,.78,1));
  const tilt=ease(phase(u,.06,.27))*(1-exit),k=size(cw,ch);
  const angle=-.15-.70*tilt,kx=cx+lerp(52,33,enter)*k+exit*16*k,ky=cy-lerp(64,52,enter)*k-exit*12*k;
  const spoutX=-21*k,spoutY=6*k;
  const sx=kx+spoutX*Math.cos(angle)-spoutY*Math.sin(angle),sy=ky+spoutX*Math.sin(angle)+spoutY*Math.cos(angle);
  return {angle,kx,ky,sx,sy,k,flow:ease(phase(u,.18,.32))*(1-ease(phase(u,.7,.89))),fill:ease(phase(u,.22,.9))};
}
function size(w,h){return clamp(Math.min(w,h)/92,.65,1.35);}
D.MinigameMotion=Object.freeze({clamp,ease,phase,lerp,flip,pour});
})(window.CPL=window.CPL||{});

;

/* ─── [5/15] petland-v96-games-a.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 신규 미니게임 A
   1) 펫 붕어빵 타이쿤  2) 펫 블럭 블라스트  3) 펫 애로우 이스케이프  4) 펫 포션 소트 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const P = V96.palette;

/* ================================================================ 공용 게임 런타임 */
const RT = V96.rt = { active: null, G: null, fitList: [] };
V96.mkHud = function(id, title, sub, extraHead){
  let root = document.getElementById(id); if (root) return root;
  root = document.createElement('div'); root.id = id; root.className = 'v96-hud arc-hud v96-theme-' + id;
  root.innerHTML =
    '<div class="v96-screen">' +
      '<div class="v96-head">' +
        '<button type="button" class="v96-exit" data-v96-exit="1">나가기</button>' +
        '<div class="v96-title"><b>' + title + '</b><span>' + sub + '</span></div>' +
        '<div class="v96-scorebox"><b class="v96-score">0</b><small class="v96-goal">/ 0</small><span class="v96-tag"></span></div>' +
      '</div>' +
      '<div class="v96-subhead">' + (extraHead || '') + '</div>' +
      '<div class="v96-stage"></div>' +
      '<div class="v96-foot"></div>' +
    '</div>';
  (document.getElementById('arcadePlay') || document.body).appendChild(root);
  root.querySelector('[data-v96-exit]').addEventListener('click', () => { try { UI.arcade.exitGameToHub(); } catch (e) {} });
  return root;
};
V96.mountCanvas = function(root, W_, H_, cls){
  const stage = root.querySelector('.v96-stage');
  let cv = stage.querySelector('canvas');
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'v96-cv ' + (cls || ''); stage.appendChild(cv); }
  cv.style.aspectRatio = W_ + ' / ' + H_;
  cv._lw = W_; cv._lh = H_;
  return cv;
};
V96.fitCanvas = function(cv, W_, H_){
  const st = cv.parentElement; if (!st) return;
  const rw = st.clientWidth - 6, rh = st.clientHeight - 6; if (rw < 10 || rh < 10) return;
  const s = Math.min(rw / W_, rh / H_);
  cv.style.width = Math.max(60, Math.floor(W_ * s)) + 'px'; cv.style.height = Math.max(60, Math.floor(H_ * s)) + 'px';
};
V96.bindTap = function(cv, W_, H_, onDown, onMove, onUp){
  if (cv._v96bound) return; cv._v96bound = true;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W_, y: (e.clientY - r.top) / r.height * H_ }; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {} const p = pt(e); if (RT.onDown) RT.onDown(p.x, p.y, e); });
  cv.addEventListener('pointermove', (e) => { if (RT.onMove) { const p = pt(e); RT.onMove(p.x, p.y, e); } });
  cv.addEventListener('pointerup', (e) => { if (RT.onUp) { const p = pt(e); RT.onUp(p.x, p.y, e); } });
  cv.addEventListener('pointercancel', (e) => { if (RT.onUp) { const p = pt(e); RT.onUp(p.x, p.y, e); } });
};
V96.ctxOf = function(cv, W_, H_, capDpr){
  /* v151: 선택 4번째 인자 capDpr — 게임별 DPR 상한(기본 2, 타일 트리오는 1.5) */
  const dpr = Math.min(capDpr || 2, window.devicePixelRatio || 1);
  const pw = Math.round(W_ * dpr), ph = Math.round(H_ * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x;
};
V96.startLoop = function(id, G, step){
  G._raf && cancelAnimationFrame(G._raf);
  RT.G = G; RT.active = id;
  let last = performance.now();
  const frame = (ts) => {
    if (!G.active || W.arcade.active !== id) { G._raf = null; return; }
    let dt = (ts - last) / 1000; last = ts; if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
    if (W.arcade.paused) { G._raf = requestAnimationFrame(frame); return; }
    /* v147: 포식 히트스탑 — 오션 먹방! 이 큰 한입 순간 세팅한 G.hitstopT(25~40ms) 동안 월드 스텝을 건너뛴다(화면은 그대로) */
    if (G.hitstopT > 0) { G.hitstopT = Math.max(0, G.hitstopT - dt); G._raf = requestAnimationFrame(frame); return; }
    G.t += dt;
    try { if (G._forceEnd && !G.over) { const a = G._forceEnd; G._forceEnd = null; V96.end(id, G, Object.assign({ win: true, stage: G.stage || 1, stars: 3, coins: 120, xp: 24, score: 999, maxCombo: 5 }, a)); } else step(dt); } catch (e) { console.error('[v96 ' + id + ']', e); }
    G._raf = requestAnimationFrame(frame);
  };
  G._raf = requestAnimationFrame(frame);
};
V96.end = function(id, G, r){
  if (G.over) return G.res || null;
  G.over = true;
  const res = D.arcadeResult(id, r) || {};
  G.res = res; G.won = !!r.win; W.arcade.lastResult = res;
  if (r.win) { V96.sfx('win'); V96.confetti(G.root || document.body, 44); } else V96.sfx('err');
  setTimeout(() => { try { if (typeof W.onArcadeEnd === 'function') W.onArcadeEnd(id, res); } catch (e) {} }, r.win ? 520 : 320);
  return res;
};
/* 공통 라운드 백드롭 (원색 버스트 + 물방울/별) */
V96.backdrop = function(x, W_, H_, pal, t){
  const g = x.createLinearGradient(0, 0, 0, H_); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(0, 0, W_, H_);
  // 선버스트 레이
  x.save(); x.translate(W_ / 2, H_ * 0.42); x.globalAlpha = 0.16; x.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) { x.rotate(TAU / 12 + (t || 0) * 0.04); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, Math.max(W_, H_) * 0.9, -0.13, 0.13); x.closePath(); x.fill(); }
  x.restore();
  x.save(); x.globalAlpha = 0.12; x.fillStyle = '#ffffff';
  for (let i = 0; i < 16; i++) { const px = ((i * 97) % W_); const py = ((i * 151 + (t || 0) * 12 * (i % 3 + 1)) % H_); const r = 3 + (i % 4) * 2; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  x.restore();
};
/* 공통 라운드 사각형 */
V96.rr = function(x, px, py, w, h, r){ if (!(w > 0) || !(h > 0)) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
/* 글로시 타일 (잉크 외곽 + 상단 하이라이트 + 하단 베벨) */
V96.glossy = function(x, px, py, w, h, r, base, light, dark){
  V96.rr(x, px, py + 3, w, h, r); x.fillStyle = dark || 'rgba(20,16,40,.45)'; x.fill();
  V96.rr(x, px, py, w, h, r); x.fillStyle = base; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  V96.rr(x, px + 4, py + 4, w - 8, Math.max(4, h * 0.34), Math.max(2, r - 2)); x.fillStyle = light || 'rgba(255,255,255,.42)'; x.fill();
};
/* 원형 버튼 탭 판정 */

function v96ActiveCanvas(){
  const map = { bungeo: 'bungeoHud', blockblast: 'blockHud', arrow: 'arrowHud', potionsort: 'potionHud', helix: 'helixHud', tidy: 'tidyHud', tileking: 'tileHud' };
  const id = W.arcade && W.arcade.active; const hid = map[id];
  let cv = hid ? document.querySelector('#' + hid + ' .v96-cv') : null;
  if (!cv) cv = document.querySelector('.v96-hud.on .v96-cv');
  return cv;
}

function inRect(px, py, x, y, w, h){ return px >= x && px <= x + w && py >= y && py <= y + h; }

/* ================================================================ 1) 펫 붕어빵 타이쿤 — 원조 『붕어빵 타이쿤2+』 풀 리메이크 (v9.8) */
const BF = { G: null };
const BF_FILL = [
  { id: 'bean',    ko: '팥',      color: '#b23a2a', light: '#e8735c' },
  { id: 'custard', ko: '커스터드', color: '#ffc83d', light: '#fff0a8' },
  { id: 'cheese',  ko: '치즈',     color: '#ff9a1f', light: '#ffd58a' }
];
const BF_FACE = ['#FFF1C9', '#FFD9C0', '#FFE0E8', '#D8F0FF', '#E6FFD8', '#F1E0FF'];
const BF_LAY = {
  W: 420, H: 560,
  /* v10.4: 손님 카드를 104px 로 키워 초상화 1.43배 — 타이머(1~9) → 말풍선 띠(11~29) → 카드(32~136) → 황금 배너 띠(136~156) → 철판(156~472) */
  timer: { x: 20, y: 1, w: 380, h: 8 },
  cust: { x0: 14, y: 32, w: 122, h: 100, gap: 6 },
  bubble: { cy: 20, h: 18 },
  banner: { cy: 144, h: 24 },
  pan: { x: 14, y: 156, w: 392, h: 316 },
  pump: { x: 10, y: 482, w: 112, h: 66 },
  kettle: { cx: 148, cy: 519, s: 46 },
  bag: { cx: 220, cy: 518, w: 60, h: 70 },
  bean: { cx: 276, cy: 522, s: 38 },
  bonus: { x: 298, y: 482, w: 112, h: 66 }
};
/* v10.4: 손님 대사 풀 — 매 손님마다 랜덤, 같은 대사 연속 방지 */
const BF_LINES = {
  order: ['따끈한 {f} {n}개요!', '{f} 주세요~ 추워요!', '배고파요, {f} {n}개!', '여긴 {f} 맛집이죠?', '김 모락모락 {f} {n}개!'],
  hurry: ['아직 안 익었어요?', '손 시려요~ 빨리요!', '냄새는 좋은데 언제 나와요~', '어이쿠 배고파!'],
  happy: ['와 황금빛이다!', '최고! 또 올게요!', '겉바속촉 완벽해요!', '뜨끈뜨끈 행복해요~'],
  bonus: ['헉 덤까지? 복 받으세요!', '사장님 인심 최고!'],
  angry: ['너무 오래 기다렸어요!', '다음엔 빨리 주세요!', '아 늦네 간다!', '딴 데 간다!', '내 붕어빵!!'],
  raw: ['이건 설익었잖아!'],
  burnt: ['탄 걸 주면 어떻게!!']
};
let _bfLastLine = '';
function bfPickLine(kind, vars){
  const arr = BF_LINES[kind] || BF_LINES.order; let s = arr[0];
  for (let tries = 0; tries < 6; tries++) { s = arr[(Math.random() * arr.length) | 0]; if (s !== _bfLastLine || arr.length === 1) break; }
  _bfLastLine = s;
  if (vars) s = s.replace('{f}', vars.f).replace('{n}', vars.n);
  return s;
}
/* P1-12: cube-pet residents, three expressions each; only fully loaded additional characters enter the pool. */
const BF_FACES = ['a','b','c','d','e','f','g','h','i','j','k','l'];
const BF_EXPRESSIONS = ['wait','happy','angry'];
/* v10.7: 붕어빵 리그 아트팩(assets/artpack/rig — 3D 클레이 통일) + 겨울 인간 손님 상체 멀티파츠(v106-bungeo-anim, G/H/I) */
const BF_RIG_IMG = {};
function bfRigImg(n){
  let im = BF_RIG_IMG[n];
  if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = 'assets/artpack/rig/' + n + '.webp' + '?v=37'; BF_RIG_IMG[n] = im; }
  return im;
}
const BF_RIG_PRE = ['kettle', 'bean_bowl', 'cream_bowl', 'flour_puff', 'pour_1', 'pour_2', 'pour_3'];
/* v10.8(#45680): 붕어빵 남은 옛 스프라이트 → MASTER ARTPACK 3D 클레이 통일 버전으로 교체 (동일 규격) */
try {
  if (V96._mgImg) {
    const _apAlias = { 'bungeo-mold-cut': 'assets/artpack/griddle/four_cavity.webp', 'bungeo-burnt': 'assets/artpack/mechanics/burnt_pastry.webp', 'bungeo-bag': 'assets/artpack/extras/pastry_bag.webp' };
    [0, 45, 90, 135, 180].forEach(a => { _apAlias['v112-motion/flip-' + a] = 'assets/artpack/rig/flip_' + a + '.webp'; });
    Object.keys(_apAlias).forEach(k => { if (V96._mgImg[k]) return; const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = _apAlias[k] + '?v=37'; V96._mgImg[k] = im; });
  }
} catch (e) {}
const BF_ANIM_BASE = 'assets/minigames/v106-bungeo-anim/';
const BF_ANIM_IMG = {};
function bfAnimImg(file){
  let im = BF_ANIM_IMG[file];
  if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = BF_ANIM_BASE + file + '.png' + '?v=37'; BF_ANIM_IMG[file] = im; }
  return im;
}
const BF_RIG_KEYS = ['g', 'h', 'i'];
/* 240×240 휴식 캔버스 기준 파츠 좌표(parts-meta.json) — [x, y, w, h, pivotX, pivotY], 몸통 아래 중앙 (120,236) 앵커 */
const BF_RIG_PARTS = {
  g: { name: '라이더',    body: [76, 84, 87, 131, 120, 236], armL: [52, 99, 29, 138, 81, 113], armR: [154, 98, 34, 139, 155, 113], head: [83, 3, 74, 92, 120, 91] },
  h: { name: '뽀글파마',  body: [68, 85, 97, 152, 120, 236], armL: [48, 103, 33, 128, 78, 114], armR: [151, 103, 40, 128, 153, 114], head: [68, 3, 103, 103, 117, 102] },
  i: { name: '곰아저씨',  body: [58, 70, 123, 167, 120, 236], armL: [38, 98, 43, 136, 77, 112], armR: [166, 98, 35, 136, 168, 112], head: [80, 3, 81, 94, 120, 96] }
};
function bfRigReady(k){
  const p = BF_RIG_PARTS[k]; if (!p) return false;
  return ['body', 'arm-l', 'arm-r', 'head'].every(r => { const im = bfAnimImg(k + '-' + r); return !!(im && im.complete && im.naturalWidth > 0); });
}
function bfAnimPreload(){ try { BF_RIG_KEYS.forEach(k => ['body', 'head', 'arm-l', 'arm-r'].forEach(r => bfAnimImg(k + '-' + r))); } catch (e) {} }
const bfAvailableFaces = () => {
  const out = BF_FACES.filter((id, i) => i < 6 || BF_EXPRESSIONS.every(e => V96.mgReady('v101-bungeo-cust/cust-' + id + '-' + e)));
  /* v10.7: 파츠가 모두 로드되면 G/H/I 겨울 인간 손님(리깅 모션)도 대표 손님으로 합류 */
  BF_RIG_KEYS.forEach(k => { if (bfRigReady(k)) out.push('rig-' + k); });
  return out;
};
function bfNewFace(G, slot){
  const used = new Set((G && G.cust ? G.cust : []).filter((c,i)=>c&&i!==slot).map(c=>c.face));
  const pool = bfAvailableFaces().filter(id => !used.has(id));
  const choices = pool.length ? pool : bfAvailableFaces();
  return choices[Math.floor(Math.random() * choices.length)] || 'a';
}
/* v10.8-dev/pickle-bungeo-tech: 그리지 않는 스프라이트(bungeo-gold · bungeo-bg.jpg JS Image) 프리로드 제거 —
   배경은 .v96-stage CSS url(bungeo-bg.jpg), 금빛 붕어빵은 MG_NAMES 의 bungeo-golden 만 그린다. */
const BF_PRELOAD = ['bungeo-bag','bungeo-kettle','bungeo-bean',
  ...BF_FACES.flatMap(id=>BF_EXPRESSIONS.map(e=>'v101-bungeo-cust/cust-'+id+'-'+e)),
  ...[0,45,90,135,180].map(a=>'v112-motion/flip-'+a)];
/* v10.8-dev/pickle-bungeo-tech: 캔버스 CSS 크기 재맞춤(회전·리사이즈) — 리스너는 1회만 등록해 재입장마다 쌓이지 않게 */
let _bfResizeBound = false;
function bfFitOnResize(){ const G = BF.G; if (!G || !G.active || !G.cv) return; try { V96.fitCanvas(G.cv, G.W, G.H); } catch (e) {} }
D.bungeoStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const molds = n === 1 ? 4 : n === 2 ? 6 : n === 3 ? 9 : 12;
  const cols = molds === 4 || molds === 6 ? 2 : 3;
  const rows = molds / cols;
  return {
    n, molds, cols, rows,
    time: 46 - Math.min(10, Math.floor(n * 0.25)) + (n <= 2 ? 4 : 0),
    goal: 480 + n * 190,
    centerMul: 1.25,
    /* v10.4: 굽기 템포 — 스테이지 1~2는 1.42~1.36배 여유, 3~4는 점진 가속 */
    tempo: n <= 1 ? 1.42 : n === 2 ? 1.36 : n === 3 ? 1.18 : n === 4 ? 1.02 : Math.max(0.82, 1.02 - (n - 4) * 0.03),
    seed: 7000 + n * 41
  };
};
/* 가운데 칸 = 가장자리가 아닌 안쪽 칸 (25% 빠른 가열) */
function bfCenterFlags(cols, rows){
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const rowC = rows >= 3 && r > 0 && r < rows - 1;
    const colC = cols >= 3 ? (c > 0 && c < cols - 1) : true;
    out.push(rowC && colC);
  }
  return out;
}
function bfCustPos(k){ const L = BF_LAY.cust; return { x: L.x0 + k * (L.w + L.gap) + L.w / 2, y: L.y + 42 }; }
function bfCvToScreen(G, cx, cy){
  try { const r = G.cv.getBoundingClientRect(); return { x: r.left + cx / G.W * r.width, y: r.top + cy / G.H * r.height }; } catch (e) { return { x: cx, y: cy }; }
}
function bfAddPop(G, x, y, text, c, life, size){ G.pops.push({ x, y, text: String(text), c: c || '#fff', t: 0, life: life || 0.8, size: size || 0 }); if (G.pops.length > 16) G.pops.shift(); }
function bfAddScore(G, pts){ const p = Math.round(pts * (G.feverT > 0 ? 2 : 1)); G.score += p; return p; }
function bfMaybeFever(G){
  if (G.feverT <= 0 && G.combo > 0 && G.combo % 5 === 0) {
    G.feverT = 6.5; G.feverN++;
    try { V96.fever(G.root, true, '붕어빵 러시 ×2 · 뒤집기 창 넓어짐!'); } catch (e) {}
  }
}
function bfBurst(G, cx, cy, cols, n){
  for (let k = 0; k < n; k++) G.parts.push({ x: cx, y: cy, vx: rnd(-120, 120), vy: rnd(-180, -30), life: 0.65, max: 0.65, c: cols[k % cols.length], r: rnd(2, 4.5) });
}
function bfFlyFish(G, x0, y0, to, fish, onArrive, dur, trail){
  G.fly.push({ x0, y0, x1: to.x, y1: to.y, t: 0, dur: dur || 0.42, fish, onArrive: onArrive || null, trail: !!trail, emit: 0 });
}
function bfNewCustomer(G, slot, instant){
  const n = G ? G.stage : 1;
  const maxNeed = n <= 1 ? 2 : 3;
  const need = 1 + ((Math.random() * maxNeed) | 0);
  const flavor = (Math.random() * 3) | 0;
  const patMax = (17 - Math.min(6, n * 0.4)) * (0.85 + Math.random() * 0.3);
  const p = bfCustPos(slot);
  return {
    slot, flavor, need, got: 0, patMax, patience: 1, state: 'wait', t: 0,
    face: bfNewFace(G, slot), fc: (Math.random() * BF_FACE.length) | 0,
    cx: p.x, cy: p.y, bounce: 0, shake: 0, enter: instant ? 0 : 1,
    bubble: { text: bfPickLine('order', { f: BF_FILL[flavor].ko, n: need }), t: instant ? -0.1 : -0.35 }, steam: 0, flash: 0, happyFlash: 0
  };
}
function bungeoStart(stage){
  if (BF.G) {
    BF.G.active = false;
    if (BF.G._raf) { try { cancelAnimationFrame(BF.G._raf); } catch (e) {} BF.G._raf = null; }
    if (BF.G._fitT) { try { clearTimeout(BF.G._fitT); } catch (e) {} BF.G._fitT = null; }
    BF.G._el = null;
  }
  const cfg = D.bungeoStage(stage);
  const root = V96.mkHud('bungeoHud', '펫 붕어빵 타이쿤', '반죽 → 뒤집기 → 반짝일 때 꺼내기', '');
  root.classList.remove('v96-fever');
  const W_ = BF_LAY.W, H_ = BF_LAY.H;
  const cv = V96.mountCanvas(root, W_, H_);
  try { BF_PRELOAD.forEach(n => V96.mgImg(n)); } catch (e) {}
  try { BF_RIG_PRE.forEach(n => bfRigImg(n)); bfAnimPreload(); } catch (e) {}
  const G = BF.G = {
    id: 'bungeo', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false,
    score: 0, time: cfg.time, combo: 0, bestCombo: 0, feverT: 0, feverN: 0,
    fillIdx: 0, orderDone: 0, molds: [], cust: [], bag: [], fly: [], parts: [], pops: [], hearts: [], pours: [], dollops: [],
    res: null, goldenN: 0, burntN: 0, rawN: 0, servedN: 0, completedN: 0, angryN: 0, bonusN: 0, pumpN: 0,
    heat: 0.78, speed: 1.263, pumpCd: 0, pumpAnim: 0, bonusCd: 0, kettleTilt: 0, bagPulse: 0, shake: 0, snow: [],
    banner: null, hitstopT: 0
  };
  const centers = bfCenterFlags(cfg.cols, cfg.rows);
  for (let i = 0; i < cfg.molds; i++) G.molds.push({ st: 'empty', t: 0, flipAt: 0, doneAt: 0, fill: null, quality: null, wob: 0, pop: 0, flipT: 0, flipAnim: 0, flipFlash: 0, snapT: 0, center: centers[i], heatMul: centers[i] ? cfg.centerMul : 1 });
  if (cfg.molds === 4) {
    const h = 316, w = h * 550 / 640;
    const pan = { x: (W_ - w) / 2, y: 156, w, h };
    const sc = w / 550; const cav = [[158, 165], [395, 165], [158, 340], [395, 340]];
    G.pan = pan; G.grid = { cols: 2, rows: 2, x: pan.x, y: pan.y, w, h, pan: true };
    const mw = 238 * sc, mh = 176 * sc;
    G.moldRect = (i) => { const c = cav[i % 4]; const cx = pan.x + c[0] * sc, cy = pan.y + c[1] * sc; return { x: cx - mw / 2, y: cy - mh / 2, w: mw, h: mh, cx, cy }; };
  } else {
    const cols = cfg.cols, rows = cfg.rows;
    const gx = 20, gy = 158, gw = W_ - gx * 2, gh = 306;
    const cw = gw / cols, ch = gh / rows;
    G.grid = { cols, rows, x: gx, y: gy, w: gw, h: gh, pan: false };
    G.moldRect = (i) => { const r = (i / cols) | 0, c = i % cols; const cx = gx + c * cw + cw / 2, cy = gy + r * ch + ch / 2; return { x: cx - cw / 2 + 4, y: cy - ch / 2 + 3, w: cw - 8, h: ch - 6, cx, cy }; };
  }
  for (let k = 0; k < 3; k++) G.cust.push(bfNewCustomer(G, k, true));
  for (let i = 0; i < 16; i++) G.snow.push({ x: Math.random() * W_, y: Math.random() * 130, r: 1 + Math.random() * 2, v: 8 + Math.random() * 14, ph: Math.random() * TAU });
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.goal;
  const sub = root.querySelector('.v96-subhead');
  sub.innerHTML = '<div class="v96-fills">' + BF_FILL.map((f, i) => '<button type="button" class="v96-fill' + (i === 0 ? ' on' : '') + '" data-fill="' + i + '" style="--fc:' + f.color + '"><i></i>' + f.ko + '</button>').join('') + '</div>' +
    '<div class="v96-vip" style="--fc:#FFC83D"><b>콤보</b><span><em id="bfCombo">×0</em></span></div>';
  sub.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => { G.fillIdx = +b.getAttribute('data-fill'); sub.querySelectorAll('[data-fill]').forEach(q => q.classList.toggle('on', q === b)); V96.sfx('select'); }));
  root.querySelector('.v96-foot').innerHTML = '<span>① 틀 탭 = 반죽 → ② 노란 링에서 탭 = 뒤집기 → ③ 반짝일 때 탭 = 황금 붕어빵! · 펌프질로 화력 유지 · 불꽃 칸은 25% 빠름 · 남는 빵은 덤 1개</span>';
  /* v10.8-dev/pickle-bungeo-tech: 프레임마다 하던 querySelector 3회 제거 — HUD 요소 참조를 시작 때 캐시 */
  G._el = { score: root.querySelector('.v96-score'), tag: root.querySelector('.v96-tag'), combo: root.querySelector('#bfCombo') };
  RT.active = 'bungeo'; RT.onDown = (x, y) => bungeoTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  if (!_bfResizeBound) { _bfResizeBound = true; try { window.addEventListener('resize', bfFitOnResize); window.addEventListener('orientationchange', bfFitOnResize); } catch (e) {} }
  V96.fitCanvas(cv, W_, H_);
  G._fitT = setTimeout(() => { G._fitT = null; if (G.active && BF.G === G) V96.fitCanvas(cv, W_, H_); }, 60);
  V96.startLoop('bungeo', G, (dt) => bungeoStep(dt));
}
function bungeoTap(x, y){
  const G = BF.G; if (!G || !G.active || G.over) return;
  const pm = BF_LAY.pump, bn = BF_LAY.bonus;
  if (inRect(x, y, pm.x, pm.y, pm.w, pm.h)) { bfPump(G); return; }
  if (inRect(x, y, bn.x, bn.y, bn.w, bn.h)) { bfBonus(G); return; }
  for (let i = 0; i < G.molds.length; i++) { const r = G.moldRect(i); if (inRect(x, y, r.x, r.y, r.w, r.h)) { bungeoMoldTap(i); return; } }
}
function bfPump(G){
  if (G.over || G.pumpCd > 0) return;
  G.pumpCd = 0.09; G.pumpAnim = 1; G.pumpN++;
  G.heat = Math.min(1, G.heat + 0.17);
  V96.sfx('pop', 2); V96.haptic(8);
  for (let k = 0; k < 12; k++) G.parts.push({ x: rnd(24, 108), y: rnd(478, 496), vx: rnd(-40, 40), vy: rnd(-190, -70), life: rnd(0.4, 0.8), max: 0.8, c: ['#ffdd55', '#ff9a1f', '#ff5a1f', '#fff3b0'][k % 4], r: rnd(2, 4), g: -20 });
}
function bfBonusReady(G){ return G.bag.some(f => f.quality === 'crisp' || f.quality === 'gold'); }
function bfBonus(G){
  if (G.over || G.bonusCd > 0) return false;
  const idx = G.bag.findIndex(f => f.quality === 'crisp' || f.quality === 'gold');
  if (idx < 0) { V96.sfx('err'); bfAddPop(G, BF_LAY.bonus.x + 56, BF_LAY.bonus.y - 8, '봉투가 비었어요!', '#fff', 0.7); return false; }
  const f = G.bag.splice(idx, 1)[0];
  G.bonusCd = 0.9; G.bonusN++; G.bagPulse = 1;
  let k = 0; for (let j = 0; j < G.cust.length; j++) { if (G.cust[j] && G.cust[j].state === 'wait') { k = j; break; } }
  const c = G.cust[k]; if (!c) return false;
  bfFlyFish(G, BF_LAY.bag.cx, BF_LAY.bag.cy - 10, { x: c.cx, y: c.cy }, f, () => {
    const cc = G.cust[k]; if (!cc || cc.state !== 'wait') return;
    cc.bounce = 1; cc.happyFlash = 1; cc.bubble = { text: bfPickLine('bonus'), t: 0 };
    for (let h = 0; h < 6; h++) G.hearts.push({ x: cc.cx + rnd(-26, 26), y: cc.cy - 8, vy: rnd(-85, -40), vx: rnd(-18, 18), life: 0.9, max: 0.9, s: rnd(7, 12) });
    G.time = Math.min(G.cfg.time + 14, G.time + 2.5);
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
    bfAddScore(G, 25);
    bfAddPop(G, cc.cx, cc.cy - 24, '덤 1개! +2.5초', '#ffe14a', 1.0);
    V96.sfx('chime'); V96.haptic(12);
    bfMaybeFever(G);
  }, 0.36);
  return true;
}
function bungeoMoldTap(i){
  const G = BF.G; if (!G || G.over) return; const m = G.molds[i]; if (!m) return;
  const r = G.moldRect(i);
  if (m.st === 'empty') {
    m.st = 'cooking'; m.t = 0; m.fill = G.fillIdx; m.quality = null; m.doneAt = 0; m.dollopDone = false;
    m.flipAt = (2.35 + Math.random() * 0.5) * G.cfg.tempo;
    m.wob = 1; m.pop = 0; m.flipT = 0; m.flipAnim = 0;
    G.kettleTilt = 0.5;
    /* v10.1(36471): 주전자 기울임 + 황금 반죽 줄기 0.3초 붓기 */
    G.pours.push({ i, t: 0, dur: 0.3 });
    V96.sfx('action:batter'); V96.haptic(8);
    bfAddPop(G, r.cx, r.cy - r.h * 0.3, '반죽!', '#fff', 0.65);
    for (let k = 0; k < 5; k++) G.parts.push({ x: r.cx + rnd(-10, 10), y: r.cy + rnd(-6, 6), vx: rnd(-30, 30), vy: rnd(-70, -20), life: 0.4, max: 0.4, c: '#fff3d6', r: rnd(2, 3.5) });
  } else if (m.st === 'cooking') {
    const t = m.t, fa = m.flipAt, tolF = 0.5 * G.cfg.tempo, tolB = 0.45 * G.cfg.tempo;
    if (t >= fa - tolF && t <= fa + tolB) {
      /* v10.4: 260ms 3D 느낌 플립(가로로 접혀 뒷면으로) + 120ms 스냅 반짝임 + pitch 오르는 찰칵 사운드 */
      m.st = 'flipped'; m.t = 0; m.doneAt = (1.85 + Math.random() * 0.45) * G.cfg.tempo; m.flipT = 0.26; m.flipAnim = 0.26; m.flipFlash = 0; m.snapT = 0.12; m.wob = 1;
      V96.sfx('action:griddle'); V96.haptic(14);
      G.kettleTilt = 0;
      bfAddPop(G, r.cx, r.cy - r.h * 0.3 - 8, '뒤집기!', '#ffe14a', 0.65);
    } else if (t < fa - tolF) {
      if (t / fa < 0.33) { bfPopRaw(G, i); }
      else { V96.sfx('err'); m.wob = 0.6; bfAddPop(G, r.cx, r.cy - r.h * 0.3, '아직 익지 않았어!', '#fff', 0.6); }
    } else { bungeoBurn(G, i); }
  } else if (m.st === 'flipped') {
    const p = m.t / m.doneAt;
    if (p >= 0.55 && p < 0.94) { bfPopGolden(G, i); }
    else if (p < 0.55) { V96.sfx('err'); m.wob = 0.5; bfAddPop(G, r.cx, r.cy - r.h * 0.3, '아직 덜 익었어!', '#fff', 0.6); }
    else { bfPopCrisp(G, i); }
  } else if (m.st === 'burnt') {
    bfPopBurnt(G, i);
  }
}
function bungeoBurn(G, i){
  const m = G.molds[i]; if (!m || m.st === 'burnt') return;
  const r = G.moldRect(i);
  m.st = 'burnt'; m.t = 0; m.wob = 1; m.quality = null; m.flipAnim = 0;
  G.combo = 0; G.burntN++;
  V96.sfx('err'); try { bfFizz(); } catch (e) {} V96.haptic(16);
  G.shake = Math.max(G.shake, 0.22);
  bfAddPop(G, r.cx + (i % 2 ? 4 : -4), r.cy - r.h * 0.34, '탔어요!', '#ffd0c0', 0.8);
}
function bfFizz(){ V96.sfx('action:burnt'); }
function bfMoldPopCleanup(m){ m.st = 'empty'; m.t = 0; m.pop = 1; m.wob = 0; m.flipT = 0; m.flipAnim = 0; m.quality = null; }
function bfPopCrisp(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'crisp' };
  bfMoldPopCleanup(m);
  G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const pts = bfAddScore(G, 18);
  V96.sfx('coin'); V96.haptic(8);
  bfBurst(G, r.cx, r.cy, ['#ffc83d', '#fff3b0', '#ff8000'], 9);
  bfFlyFish(G, r.cx, r.cy, { x: BF_LAY.bag.cx, y: BF_LAY.bag.cy - 10 }, fish, () => { G.bag.push(fish); G.bagPulse = 1; bfAutoServe(G); }, 0.42);
  bfAddPop(G, r.cx, r.cy - r.h * 0.34 - (i % 2 ? 6 : 0), '+' + pts, '#fff7c0', 0.7);
  bfMaybeFever(G);
}
function bfPopGolden(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'gold' };
  bfMoldPopCleanup(m);
  G.goldenN++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const pts = bfAddScore(G, 50);
  /* v10.4: 50ms 히트스톱 + 별 스파클 + 올라가는 콤보 화음 + 틀 위 대형 황금 배너(팝업과 절대 안 겹침) */
  G.hitstopT = Math.max(G.hitstopT || 0, 0.05);
  G.banner = { text: '황금 붕어빵!', t: 0, dur: 0.95 };
  V96.sfx('action:baked', G.combo, 1.1);
  V96.haptic([14, 24, 14]);
  bfBurst(G, r.cx, r.cy, ['#FFE14A', '#FFF8C0', '#FFB300', '#FFFFFF'], 24);
  try {
    const FXb = D.FX || window.FX;
    if (FXb && FXb.boom) { const p = bfCvToScreen(G, r.cx, r.cy); FXb.boom({ x: p.x, y: p.y, intensity: 1.05, color: '#FFC83D', kind: 'star', sound: false, spread: 0.75, shakeMs: 120 }); }
  } catch (e) {}
  bfFlyFish(G, r.cx, r.cy, { x: BF_LAY.bag.cx, y: BF_LAY.bag.cy - 10 }, fish, () => { G.bag.push(fish); G.bagPulse = 1; bfAutoServe(G); }, 0.46, true);
  bfAddPop(G, r.cx + (i % 2 ? 6 : -6), r.cy - r.h * 0.34 - (i % 2 ? 10 : 0), '+' + pts, '#ffe14a', 1.0, 22);
  bfMaybeFever(G);
}
function bfPopRaw(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'raw' };
  bfMoldPopCleanup(m);
  G.rawN++; G.combo = 0;
  V96.sfx('err'); V96.haptic(18);
  bfAddPop(G, r.cx, r.cy - 40, '설익었어요!', '#fff', 0.8);
  const c = G.cust[0];
  if (c && c.state === 'wait') bfFlyFish(G, r.cx, r.cy, { x: c.cx, y: c.cy }, fish, () => bfAngryServe(G, 0, 'raw'), 0.42);
}
function bfPopBurnt(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'burnt' };
  m.st = 'empty'; m.t = 0; m.pop = 0.8; m.wob = 0; m.quality = null;
  const c = G.cust[0];
  if (c && c.state === 'wait') bfFlyFish(G, r.cx, r.cy, { x: c.cx, y: c.cy }, fish, () => bfAngryServe(G, 0, 'burnt'), 0.42);
}
function bfAngryServe(G, k, reason){
  const c = G.cust[k]; if (!c || c.state !== 'wait') return;
  c.state = 'angry'; c.t = 0; c.shake = 1; c.steam = 1; c.flash = 1;
  c.patience = Math.max(0, c.patience - 0.34);
  G.combo = 0; G.angryN++;
  c.bubble = { text: reason === 'raw' ? bfPickLine('raw') : reason === 'burnt' ? bfPickLine('burnt') : bfPickLine('angry'), t: 0 };
  c.dirX = k === 0 ? -1 : 1;
  V96.sfx('err'); V96.haptic(24);
  G.shake = Math.max(G.shake, 0.3);
  bfAddPop(G, c.cx, c.cy - 22, '버럭!', '#ff8a7a', 0.9);
}
function bfApplyServe(G, c, f){
  const gain = f.quality === 'gold' ? 2 : 1;
  c.got = Math.min(c.need, c.got + gain);
  c.bounce = 1; c.happyFlash = Math.max(c.happyFlash || 0, 0.5);
  G.servedN += gain;
  const pts = bfAddScore(G, f.quality === 'gold' ? 46 : 18);
  bfAddPop(G, c.cx + rnd(-10, 10), c.cy - 4, '+' + pts, f.quality === 'gold' ? '#ffe14a' : '#fff7c0', 0.75);
  if (f.quality === 'gold') { c.bubble = { text: bfPickLine('happy'), t: 0 }; V96.sfx('chime'); } else V96.sfx('pop', 1);
  V96.haptic(f.quality === 'gold' ? 18 : 8);
  for (let h = 0; h < (f.quality === 'gold' ? 5 : 2); h++) G.hearts.push({ x: c.cx + rnd(-22, 22), y: c.cy - 8, vy: rnd(-70, -36), vx: rnd(-14, 14), life: 0.8, max: 0.8, s: rnd(6, 10) });
  if (c.got >= c.need) bfCompleteOrder(G, c);
}
function bfCompleteOrder(G, c){
  c.state = 'happy'; c.t = 0; c.bounce = 1; c.happyFlash = 1;
  G.completedN++; G.orderDone++;
  G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const pts = bfAddScore(G, 34 + c.need * 12);
  G.time = Math.min(G.cfg.time + 12, G.time + 1.6);
  c.bubble = { text: bfPickLine('happy'), t: 0 };
  for (let h = 0; h < 9; h++) G.hearts.push({ x: c.cx + rnd(-30, 30), y: c.cy - 6, vy: rnd(-95, -45), vx: rnd(-22, 22), life: 1.0, max: 1.0, s: rnd(8, 14) });
  bfAddPop(G, c.cx, c.cy - 20, '주문 완성! +' + pts, '#ffe14a', 1.1);
  V96.sfx('chime'); V96.haptic([12, 22, 12]); try { V96.confetti(G.root, 14); } catch (e) {}
  bfMaybeFever(G);
}
function bfAutoServe(G){
  for (let k = 0; k < G.cust.length; k++) {
    const c = G.cust[k]; if (!c || c.state !== 'wait') continue;
    let guard = 0;
    while (c.got < c.need && guard++ < 6) {
      const idx = G.bag.findIndex(f => f.flavor === c.flavor && (f.quality === 'crisp' || f.quality === 'gold'));
      if (idx < 0) break;
      const f = G.bag.splice(idx, 1)[0];
      bfFlyFish(G, BF_LAY.bag.cx, BF_LAY.bag.cy - 10, { x: c.cx, y: c.cy }, f, null, f.quality === 'gold' ? 0.42 : 0.34, f.quality === 'gold');
      bfApplyServe(G, c, f);
    }
  }
}
function bfFinish(G){
  if (G.over) return;
  const goal = G.cfg.goal;
  const stars = G.score >= goal * 1.5 ? 3 : G.score >= goal * 1.25 ? 2 : G.score >= goal ? 1 : 0;
  V96.end('bungeo', G, { win: G.score >= goal, stage: G.stage, stars, coins: 28 + G.stage * 7 + Math.round(G.score / 5), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
}
function bungeoStep(dt){
  const G = BF.G; if (!G || !G.active) return;
  if (!(dt > 0)) dt = 0; else if (dt > 0.05) dt = 0.05; /* startLoop 클램프(0.05s)와 별개로 직접 호출·NaN 도 방어 */
  if (!G.over) {
    G.time -= dt;
    if (G.time <= 0) { G.time = 0; bfFinish(G); }
  }
  if (G.over) { if (G.feverT > 0) { G.feverT = 0; try { V96.fever(G.root, false); } catch (e) {} } bungeoDraw(); bungeoSync(); return; }
  /* v10.4: 짧은 히트스톱(50ms) — 황금 붕어빵 성공 순간 박자감 */
  if (G.hitstopT > 0) { G.hitstopT = Math.max(0, G.hitstopT - dt); bungeoDraw(); bungeoSync(); return; }
  if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) { try { V96.fever(G.root, false); } catch (e) {} } }
  G.heat = Math.max(0.1, G.heat - dt * 0.022 * (G.feverT > 0 ? 0.5 : 1));
  G.speed = (0.6 + G.heat * 0.85) * (G.feverT > 0 ? 1.12 : 1);
  G.pumpCd = Math.max(0, G.pumpCd - dt); G.pumpAnim = Math.max(0, G.pumpAnim - dt * 3.2);
  G.bonusCd = Math.max(0, G.bonusCd - dt); G.bagPulse = Math.max(0, G.bagPulse - dt * 3.4);
  G.kettleTilt = Math.max(0, G.kettleTilt - dt); G.shake = Math.max(0, G.shake - dt);
  for (let k = 0; k < G.cust.length; k++) {
    const c = G.cust[k]; if (!c) continue;
    c.t += dt; c.bounce = Math.max(0, c.bounce - dt * 3.2); c.shake = Math.max(0, c.shake - dt * 2.4);
    c.happyFlash = Math.max(0, c.happyFlash - dt * 2.2); c.flash = Math.max(0, c.flash - dt * 2.2);
    if (c.enter > 0) c.enter = Math.max(0, c.enter - dt * 3.5);
    if (c.bubble) { c.bubble.t += dt; if (c.bubble.t > 2.4) c.bubble = null; }
    if (c.state === 'wait') {
      const rate = k === 0 ? 1 : 0.55;
      c.patience -= dt * rate / c.patMax;
      if (c.patience <= 0) { c.patience = 0; bfAngryServe(G, k, 'timeout'); }
      else if (c.patience < 0.4 && !c.bubble && Math.random() < dt * 1.5) c.bubble = { text: bfPickLine('hurry'), t: 0 };
    } else if (c.state === 'happy' || c.state === 'angry') {
      if (c.t > 0.78) { G.cust[k] = bfNewCustomer(G, k, false); bfAutoServe(G); }
    }
  }
  for (const q of G.pours) q.t += dt; G.pours = G.pours.filter(q => q.t < q.dur);
  for (const q of G.dollops) q.t += dt; G.dollops = G.dollops.filter(q => q.t < q.dur);
  for (let i = 0; i < G.molds.length; i++) {
    const m = G.molds[i];
    m.wob *= Math.max(0, 1 - dt * 6); m.pop = Math.max(0, m.pop - dt * 1.0 * 3.2 * 0.3125); if (m.flipT > 0) m.flipT = Math.max(0, m.flipT - dt);
    if (m.snapT > 0) m.snapT = Math.max(0, m.snapT - dt); if (m.flipFlash > 0) m.flipFlash = Math.max(0, m.flipFlash - dt);
    if (m.flipAnim > 0) {
      m.flipAnim = Math.max(0, m.flipAnim - dt);
      if (!m.flipFlash && m.flipAnim <= 0.13) { /* t≈0.5 중간 전환점: 은빛 플래시 + 김/기포 퍼프 4개 */
        m.flipFlash = 0.14; const r0 = G.moldRect(i);
        for (let k = 0; k < 4; k++) G.parts.push({ x: r0.cx + rnd(-r0.w * 0.32, r0.w * 0.32), y: r0.cy + rnd(-r0.h * 0.2, r0.h * 0.18), vx: rnd(-44, 44), vy: rnd(-110, -50), life: rnd(0.35, 0.6), max: 0.6, c: k % 2 ? '#FFF7E0' : '#FFE9A0', r: rnd(3, 5.5) });
        try { V96.sfx('pop', 3); } catch (e) {}
      }
    }
    /* v10.1(36471): 반죽이 퍼진 뒤 앙금을 톡 떨어뜨리는 달콤한 스쿼시 + 지글 링 */
    if (m.st === 'cooking' && !m.dollopDone && m.t >= Math.max(0.32, (m.flipAt || 2) * 0.2)) { m.dollopDone = true; G.dollops.push({ i, t: 0, dur: 0.5, fill: m.fill }); V96.sfx('action:filling'); V96.haptic(8); }
    if (m.st === 'cooking' || m.st === 'flipped') m.t += dt * G.speed * m.heatMul;
    if (m.st === 'cooking' && m.t > m.flipAt + 0.45 * G.cfg.tempo) bungeoBurn(G, i);
    else if (m.st === 'flipped' && m.t >= m.doneAt) bfPopCrisp(G, i);
    else if (m.st === 'burnt') { m.t += dt; if (m.t > 2.6) { m.st = 'empty'; m.t = 0; bfAddPop(G, G.moldRect(i).cx, G.moldRect(i).cy - 30, '치웠어요', '#ffe8d0', 0.6); } }
  }
  for (const f of G.fly) {
    f.t += dt;
    if (f.trail) { const u0 = clamp(f.t / f.dur, 0, 1); const ex = f.x0 + (f.x1 - f.x0) * u0, ey = f.y0 + (f.y1 - f.y0) * u0 - Math.sin(u0 * Math.PI) * 34; f.emit = (f.emit || 0) + dt; if (f.emit > 0.03) { f.emit = 0; G.parts.push({ x: ex + rnd(-7, 7), y: ey + rnd(-5, 5), vx: rnd(-18, 18), vy: rnd(-26, -4), life: 0.32, max: 0.32, c: (Math.random() < 0.5 ? '#FFE9A0' : '#FFFFFF'), r: rnd(1.6, 3.2) }); } }
    if (f.t >= f.dur) { f.done = true; if (f.onArrive) { try { f.onArrive(); } catch (e) { console.error('[bungeo fly]', e); } } }
  }
  G.fly = G.fly.filter(f => !f.done);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g == null ? 320 : p.g) * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const h of G.hearts) { h.life -= dt; h.x += (h.vx || 0) * dt; h.y += h.vy * dt; h.vy *= 0.97; }
  G.hearts = G.hearts.filter(h => h.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < (q.life || 0.8));
  if (G.banner) { G.banner.t += dt; if (G.banner.t >= G.banner.dur) G.banner = null; }
  for (const s of G.snow) { s.y += s.v * dt; s.ph += dt; if (s.y > 140) { s.y = -4; s.x = Math.random() * G.W; } }
  bungeoDraw(); bungeoSync();
}
function bungeoSync(){
  const G = BF.G; if (!G) return;
  const el = G._el || (G._el = { score: G.root.querySelector('.v96-score'), tag: G.root.querySelector('.v96-tag'), combo: G.root.querySelector('#bfCombo') });
  const sc = el.score; if (sc && sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = el.tag; if (tag) { const txt = Math.ceil(G.time) + '초' + (G.feverT > 0 ? ' · FEVER ×2 ' + G.feverT.toFixed(1) + '초' : '') + (G.combo >= 2 ? ' · 콤보 ×' + G.combo : ''); if (tag.textContent !== txt) tag.textContent = txt; }
  const cb = el.combo; if (cb) { const t2 = '×' + G.combo; if (cb.textContent !== t2) cb.textContent = t2; }
}
/* -------- 붕어빵 캔버스 드로잉 헬퍼 -------- */
function bfStar(x, cx, cy, r, c){
  x.save(); x.fillStyle = c; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2; const rad = i % 2 === 0 ? r : r * 0.34; const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath(); x.fill(); x.restore();
}
function bfHeart(x, cx, cy, r, c){
  x.save(); x.translate(cx, cy); x.fillStyle = c;
  x.beginPath(); x.moveTo(0, r * 0.9);
  x.bezierCurveTo(-r * 1.3, r * 0.05, -r * 0.7, -r * 1.05, 0, -r * 0.35);
  x.bezierCurveTo(r * 0.7, -r * 1.05, r * 1.3, r * 0.05, 0, r * 0.9);
  x.closePath(); x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(26,28,32,.85)'; x.stroke(); x.restore();
}
function bfFlame(x, cx, cy, r, t){
  const w = Math.sin(t * 8) * 0.08;
  x.save(); x.translate(cx, cy);
  x.beginPath(); x.moveTo(0, r * 1.05);
  x.bezierCurveTo(-r * 1.05, r * 0.75, -r * 0.8, -r * 0.1, r * w, -r * 1.15);
  x.bezierCurveTo(r * 0.35, -r * 0.35, r * 1.05, r * 0.05, r * 0.7, r * 0.65);
  x.bezierCurveTo(r * 0.55, r * 0.95, r * 0.2, r * 1.05, 0, r * 1.05);
  x.closePath(); x.fillStyle = '#ff8a1f'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#7a2a08'; x.stroke();
  x.beginPath(); x.moveTo(0, r * 0.85); x.bezierCurveTo(-r * 0.5, r * 0.6, -r * 0.25, r * 0.1, r * 0.05, -r * 0.35); x.bezierCurveTo(r * 0.55, r * 0.15, r * 0.5, r * 0.6, 0, r * 0.85); x.closePath(); x.fillStyle = '#ffe14a'; x.fill();
  x.restore();
}
function bfDrawFace(x, cx, cy, r, face, color, mood, t){
  x.save(); x.translate(cx, cy);
  x.lineWidth = 3; x.strokeStyle = P.ink; x.fillStyle = color; x.lineJoin = 'round';
  if (face === 0) {
    for (const s of [-1, 1]) { x.save(); x.translate(s * r * 0.45, -r * 0.6); x.rotate(s * 0.22); V96.rr(x, -r * 0.22, -r * 0.85, r * 0.44, r * 1.05, r * 0.22); x.fillStyle = color; x.fill(); x.stroke(); V96.rr(x, -r * 0.1, -r * 0.68, r * 0.2, r * 0.7, r * 0.1); x.fillStyle = '#ffb3c7'; x.fill(); x.restore(); }
  } else if (face === 1 || face === 4) {
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.92, -r * 0.32); x.lineTo(s * (face === 4 ? 0.7 : 0.62) * r, -r * (face === 4 ? 1.18 : 1.12)); x.lineTo(s * r * 0.14, -r * 0.7); x.closePath(); x.fillStyle = color; x.fill(); x.stroke(); }
  } else if (face === 2) {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 0.72, -r * 0.7, r * 0.34, 0, TAU); x.fillStyle = color; x.fill(); x.stroke(); }
  } else {
    x.beginPath(); x.moveTo(-r * 0.2, -r * 0.85); x.quadraticCurveTo(0, -r * 1.35, r * 0.24, -r * 0.82); x.closePath(); x.fillStyle = '#ffd23a'; x.fill(); x.stroke();
  }
  x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fillStyle = color; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  x.fillStyle = 'rgba(255,120,150,.35)';
  x.beginPath(); x.ellipse(-r * 0.56, r * 0.22, r * 0.2, r * 0.13, 0, 0, TAU); x.fill();
  x.beginPath(); x.ellipse(r * 0.56, r * 0.22, r * 0.2, r * 0.13, 0, 0, TAU); x.fill();
  x.strokeStyle = P.ink; x.fillStyle = P.ink; x.lineWidth = 2.6; x.lineCap = 'round';
  const ey = -r * 0.12, ex = r * 0.36;
  if (mood === 'happy') {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, ey + 2, r * 0.2, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.beginPath(); x.arc(0, r * 0.24, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  } else if (mood === 'angry') {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, ey + 1, r * 0.11, 0, TAU); x.fill(); }
    x.beginPath(); x.moveTo(-ex - r * 0.24, -r * 0.42); x.lineTo(-ex + r * 0.16, -r * 0.26); x.stroke();
    x.beginPath(); x.moveTo(ex + r * 0.24, -r * 0.42); x.lineTo(ex - r * 0.16, -r * 0.26); x.stroke();
    x.beginPath(); x.arc(0, r * 0.62, r * 0.26, Math.PI * 1.2, Math.PI * 1.8); x.stroke();
  } else {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, ey, r * 0.115, 0, TAU); x.fill(); x.beginPath(); x.arc(s * ex - r * 0.04, ey - r * 0.04, r * 0.045, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.fillStyle = P.ink; }
    if (mood === 'worried') { x.beginPath(); x.arc(0, r * 0.58, r * 0.18, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
    else { x.beginPath(); x.arc(0, r * 0.3, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI); x.stroke(); }
  }
  if (face === 3) { x.beginPath(); x.moveTo(-r * 0.14, r * 0.24); x.lineTo(r * 0.14, r * 0.24); x.lineTo(0, r * 0.46); x.closePath(); x.fillStyle = '#ff9a1f'; x.fill(); x.lineWidth = 2; x.stroke(); }
  x.restore();
}
function bungeoDrawCustomer(x, G, k){
  const c = G.cust[k]; if (!c) return;
  const L = BF_LAY.cust; const w = L.w, h = L.h;
  const x0 = L.x0 + k * (w + L.gap), y0 = L.y + (c.enter || 0) * 18;
  const cx = x0 + w / 2, cy = y0 + h / 2;
  const F = BF_FILL[c.flavor];
  const happy = c.state === 'happy', angry = c.state === 'angry';
  const mood = (!happy && !angry) ? (c.patience < 0.25 ? 2 : c.patience <= 0.4 ? 1 : 0) : 0; /* v10.4: 40% 이하 = 재촉 */
  const b = Math.sin(clamp(c.bounce, 0, 1) * Math.PI);
  const stormU = angry ? clamp(c.t / 0.78, 0, 1) : 0;
  /* v10.8(#45680): 화내고 퇴장 드리프트를 캔버스 안으로 클램프 — 우측 3번째 카드가 화면 밖으로 삐져나오지 않음 */
  /* v10.8-dev/pickle-bungeo-tech: L.W(BF_LAY.cust 엔 없음)=undefined → NaN 이라 우측 카드 드리프트가 통째로 무시되던 것 수정 — 캔버스 폭 G.W 사용 */
  const _dMax = (c.dirX || 1) > 0 ? Math.max(0, Math.min(26, G.W - 8 - (x0 + w))) : Math.max(0, Math.min(26, x0 - 8));
  const drift = angry ? (c.dirX || 1) * _dMax * stormU * stormU : 0; /* 화내고 휙 돌아서 가 버림(화면 안에서) */
  const _angFade = angry ? 1 - 0.30 * stormU : 1;
  const T = G.t;
  /* v10.4 상태별 액션: 대기 호흡·끄덕임 / 재촉 까딱+발동동 / 만족 점프 / 화남 흔들림 */
  let ax = 0, ay = 0, rot = 0, sx = 1, sy = 1;
  if (happy) {
    const ju = clamp(c.t / 0.46, 0, 1), jump = Math.sin(ju * Math.PI);
    ay = -jump * 18; sy = 1 + 0.08 * jump; sx = 1 - 0.05 * jump;
  } else if (!angry) {
    if (mood === 0) { ay = Math.sin(T * 2.4 + k * 1.7) * 1.3; rot = Math.sin(T * 1.5 + k * 0.9) * 0.012; sy = 1 + 0.014 * Math.sin(T * 2.4 + k * 1.7); }
    else if (mood === 1) { ax = Math.sin(T * 23 + k * 2) * 1.8; ay = Math.abs(Math.sin(T * 13 + k)) * 1.8 - 2; rot = Math.sin(T * 19 + k) * 0.028; }
    else { ax = Math.sin(T * 44 + k) * 2.4; ay = -Math.abs(Math.sin(T * 21 + k)) * 1.6; rot = Math.sin(T * 32 + k * 1.3) * 0.034; }
  }
  x.save();
  x.globalAlpha = angry ? Math.max(0, 1 - Math.max(0, (c.t - 0.26) / 0.32)) : 1 - (c.enter || 0) * 0.5;
  x.translate(cx + drift + ax, cy + ay - b * 8 + (angry ? Math.sin(T * 70) * 3 * c.shake : 0));
  if (angry) x.rotate((c.dirX || 1) * stormU * 0.16 + Math.sin(T * 60) * 0.03 * c.shake);
  else if (rot) x.rotate(rot);
  const sc = (1 + 0.06 * b) * _angFade; x.scale(sx * sc, sy * sc);
  x.translate(-cx, -cy);
  /* 카드 */
  V96.rr(x, x0, y0 + 3, w, h, 18); x.fillStyle = 'rgba(10,8,20,.45)'; x.fill();
  V96.rr(x, x0, y0, w, h, 18); x.fillStyle = angry ? '#FFD6CC' : happy ? '#FFF7D6' : mood === 2 ? '#FFE8DC' : mood === 1 ? '#FFF2DC' : '#FFF8E8'; x.fill();
  x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  if (c.happyFlash > 0.05) { V96.rr(x, x0, y0, w, h, 18); x.lineWidth = 4; x.strokeStyle = 'rgba(255,61,156,' + clamp(c.happyFlash, 0, 1).toFixed(2) + ')'; x.stroke(); }
  // 얼굴 아바타 — v10.4: 지름 62px(1.43배) 로 확대, 실제 손님 초상화 PNG
  const fx = x0 + 37, fy = y0 + 47, fr = 30;
  const _expr = happy ? 'happy' : (angry || mood === 2) ? 'angry' : 'wait';
  const _isRig = typeof c.face === 'string' && c.face.indexOf('rig-') === 0;
  const _rigKey = _isRig ? c.face.slice(4) : null;
  if (_isRig && BF_RIG_PARTS[_rigKey] && bfRigReady(_rigKey)) {
    /* v10.7: 대표 손님 G/H/I 상체 파츠 리깅 모션 — 호흡·고개 끄덕임·깜빡임·팔 들썩임(만세/화남 흔들기) */
    const P_ = BF_RIG_PARTS[_rigKey]; const s = 0.30; const bottomY = y0 + h - 19; const cxr = x0 + 36;
    const ph = k * 1.9 + (c.slot || 0) * 1.3;
    let bodyScaleY = 1 + 0.016 * Math.sin(T * 2.3 + ph), bounce = 0, headRot = 0, armL = 0, armR = 0;
    const blinkT = (T + ph) % 3.4, blink = blinkT > 3.22 && blinkT < 3.36;
    if (happy) {
      const ju = clamp(c.t / 0.5, 0, 1), jump = Math.sin(ju * Math.PI);
      /* 캔버스 회전 부호: 왼팔 +각 = 바깥·위로 들림, 오른팔 -각 = 바깥·위로 들림 */
      bounce = -jump * 4.5; armL = (1.30 + 0.22 * Math.sin(T * 16)); armR = -(1.30 + 0.22 * Math.sin(T * 16 + 1.2));
      headRot = 0.07 * Math.sin(T * 14); bodyScaleY = 1 + 0.05 * jump;
    } else if (angry) {
      const sh = Math.sin(T * 52) * 0.10 * (c.shake || 1);
      headRot = sh * 0.9; armL = 0.30 + sh; armR = -0.30 + sh; bounce = -Math.abs(Math.sin(T * 26)) * 2;
    } else if (mood >= 1) {
      const fast = mood === 2 ? 1.6 : 1;
      headRot = Math.sin(T * 9 * fast + ph) * 0.07;
      armL = 0.16 + 0.22 * Math.abs(Math.sin(T * 8 * fast + ph)); armR = -(0.16 + 0.22 * Math.abs(Math.sin(T * 8 * fast + ph + 1.1)));
      bounce = -Math.abs(Math.sin(T * 12 * fast + ph)) * 2.5; bodyScaleY = 1 + 0.02 * Math.sin(T * 10 * fast + ph);
    } else {
      headRot = Math.sin(T * 2.3 + ph) * 0.055 + (Math.sin(T * 1.1 + ph * 0.7) > 0.86 ? 0.07 : 0);
      armL = 0.05 + 0.06 * Math.sin(T * 2.3 + ph); armR = -(0.05 + 0.06 * Math.sin(T * 2.3 + ph + 0.7));
      bounce = Math.sin(T * 2.3 + ph) * 0.6; bodyScaleY = 1 + 0.018 * Math.sin(T * 2.3 + ph);
    }
    x.save(); x.globalAlpha = 0.16; x.fillStyle = '#4A3321'; x.beginPath(); x.ellipse(cxr, bottomY + 1, 20, 4, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.translate(cxr, bottomY + bounce); x.scale(s, s * bodyScaleY); x.translate(-120, -236);
    const part = (role, rot, file) => { const im = bfAnimImg(_rigKey + '-' + file); if (!im.complete || !im.naturalWidth) return; const q = P_[role]; x.save(); x.translate(q[4], q[5]); x.rotate(rot || 0); if (role === 'head' && blink) x.scale(1, 0.93); x.translate(-q[4], -q[5]); x.drawImage(im, q[0], q[1], q[2], q[3]); x.restore(); };
    part('body', 0, 'body'); part('armL', armL, 'arm-l'); part('armR', armR, 'arm-r'); part('head', headRot, 'head');
    x.restore();
  } else {
  const _fi = _isRig ? 0 : (typeof c.face === 'number' ? c.face : BF_FACES.indexOf(c.face)) % BF_FACES.length;
  const _cim = V96.mgImg('v101-bungeo-cust/cust-' + BF_FACES[_fi < 0 ? 0 : _fi] + '-' + _expr);
  if (_cim && _cim.complete && _cim.naturalWidth) {
    x.save(); x.beginPath(); x.arc(fx, fy, fr + 1.5, 0, TAU); x.fillStyle = happy ? '#FFF3C4' : angry ? '#FFD6CC' : '#FFF7E6'; x.fill(); x.clip();
    /* v10.7: 초상화에도 부드러운 호흡·고개 끄덕임(상하 미세 이동 + 세로 호흡) */
    const bobY = mood === 0 ? Math.sin(T * 2.3 + k * 1.7) * 1.3 : (mood >= 1 ? Math.abs(Math.sin(T * 9 + k)) * 1.2 : 0);
    const brY = 1 + 0.012 * Math.sin(T * 2.3 + k * 1.7);
    x.translate(fx, fy + bobY); x.scale(1, brY); x.translate(-fx, -fy);
    x.drawImage(_cim, fx - fr - 1.5, fy - fr - 1.5, (fr + 1.5) * 2, (fr + 1.5) * 2); x.restore();
    x.lineWidth = 3.5; x.strokeStyle = P.ink; x.beginPath(); x.arc(fx, fy, fr + 1.5, 0, TAU); x.stroke();
    x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,247,230,.9)'; x.beginPath(); x.arc(fx, fy, fr - 1.2, 0, TAU); x.stroke();
  } else {
    bfDrawFace(x, fx, fy, fr, _fi < 0 ? 0 : _fi, BF_FACE[c.fc], happy ? 'happy' : (angry || mood === 2) ? 'angry' : mood === 1 ? 'worried' : 'wait', T);
  }
  }
  // 만족 스파클 2~3개
  if (happy) {
    const sa = clamp(c.t / 0.16, 0, 1) * clamp(1 - (c.t - 0.5) / 0.3, 0, 1);
    if (sa > 0.02) { x.save(); x.globalAlpha = sa; bfStar(x, fx - 25, fy - 24 - c.t * 6, 5.5, '#FFE14A'); bfStar(x, fx + 27, fy - 16 - c.t * 8, 4.5, '#FFFFFF'); bfStar(x, fx + 20, fy + 24 - c.t * 4, 3.6, '#FFD75E'); x.restore(); }
  }
  // 재촉 땀방울
  if (!happy && !angry && mood >= 1) {
    const sh = 0.6 + 0.4 * Math.sin(T * 11 + k);
    x.save(); x.globalAlpha = 0.9 * sh; x.translate(fx + 24, fy - 26 + Math.sin(T * 8 + k) * 2);
    x.beginPath(); x.moveTo(0, -7); x.quadraticCurveTo(5.5, 0.5, 0, 5.5); x.quadraticCurveTo(-5.5, 0.5, 0, -7); x.closePath();
    x.fillStyle = mood === 2 ? '#7FC8FF' : '#9FE0FF'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#2C6BA8'; x.stroke(); x.restore();
  }
  // 주문: 맛 칩(자동 폭) + 남은 개수 · 진행 핍
  const ox = x0 + 72;
  x.font = '800 10px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const flW = clamp(x.measureText(F.ko).width + 12, 28, Math.min(54, w - 72 - 4));
  V96.rr(x, ox, y0 + 7, flW, 19, 9.5); x.fillStyle = F.color; x.fill(); x.lineWidth = 2; x.strokeStyle = P.ink; x.stroke();
  x.lineWidth = 3; x.strokeStyle = 'rgba(26,28,32,.9)'; x.strokeText(F.ko, ox + flW / 2, y0 + 17); x.fillStyle = '#fff'; x.fillText(F.ko, ox + flW / 2, y0 + 17);
  const _remain = Math.max(0, c.need - c.got); const _cntTxt = '×' + _remain;
  x.font = '800 21px Jalnan, sans-serif'; x.textAlign = 'left';
  x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#FFFDF6'; x.strokeText(_cntTxt, ox, y0 + 44); x.fillStyle = P.ink; x.fillText(_cntTxt, ox, y0 + 44); x.lineJoin = 'miter';
  for (let i = 0; i < c.need; i++) {
    const px = x0 + w - 13 - i * 11.5, py = y0 + 65;
    x.beginPath(); x.arc(px, py, 4.4, 0, TAU); x.fillStyle = i < c.got ? F.color : 'rgba(26,28,32,.14)'; x.fill(); x.lineWidth = 2; x.strokeStyle = P.ink; x.stroke();
    if (i < c.got) { x.beginPath(); x.arc(px - 1.2, py - 1.2, 1.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); }
  }
  // 인내심 바
  const bx = x0 + 10, by = y0 + h - 15, bw = w - 20, bh = 10;
  V96.rr(x, bx, by, bw, bh, 5); x.fillStyle = 'rgba(26,28,32,.78)'; x.fill();
  if (c.patience > 0.02) {
    const pf = clamp(c.patience, 0, 1);
    V96.rr(x, bx + 1.5, by + 1.5, Math.max(3, (bw - 3) * pf), bh - 3, 3.5);
    x.fillStyle = pf > 0.5 ? '#3ddc6a' : pf > 0.25 ? '#ffc83d' : '#ff4646'; x.fill();
  }
  x.restore();
  // 화난 빨간 김 뿜뿜 (폭발 직전 무드에서도 김솟음)
  if (angry || mood === 2) {
    const n2 = angry ? 4 : 2;
    for (let k2 = 0; k2 < n2; k2++) {
      const u = (((angry ? c.t : T) * 1.9 + k2 * 0.27) % 1);
      const sx = x0 + 16 + k2 * 28 + Math.sin(T * 9 + k2) * 3, sy = y0 - 2 - u * 22;
      x.save(); x.globalAlpha = (1 - u) * 0.85;
      x.beginPath(); x.arc(sx, sy, 6 + u * 8, 0, TAU); x.fillStyle = k2 % 2 ? '#FF6A5A' : '#FFB0A4'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(180,40,30,.55)'; x.stroke();
      x.restore();
    }
    x.save(); x.globalAlpha = 0.95; x.strokeStyle = '#E8232E'; x.lineWidth = 3; x.lineCap = 'round';
    { const hx = x0 + w - 14, hy = y0 + 14 + Math.sin(T * 12) * 1.5; for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 + 0.25; x.beginPath(); x.arc(hx + Math.cos(a0) * 4, hy + Math.sin(a0) * 4, 5, a0 + 2.2, a0 + 4.1); x.stroke(); } } x.restore();
  }
  // 말풍선 — v10.4: 불투명 크림 #FFF7E6 + 코코아 테두리 #4A3321(1.5px) + 굵은 코코아 글씨 + 아래쪽 작은 꼬리
  if (c.bubble && c.bubble.t >= 0) {
    const maxW = L.w, bt = c.bubble.text;
    let fs = 10.5; x.font = '700 ' + fs + "px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    while (x.measureText(bt).width + 16 > maxW && fs > 7.5) { fs -= 0.5; x.font = '700 ' + fs + "px 'Jalnan', sans-serif"; }
    const tw = Math.min(maxW, Math.max(46, x.measureText(bt).width + 16)), bh2 = BF_LAY.bubble.h;
    const bx2 = clamp(cx, tw / 2 + 3, G.W - tw / 2 - 3), by2 = BF_LAY.bubble.cy;
    const a = c.bubble.t <= 2.1 ? 1 : clamp((2.4 - c.bubble.t) / 0.3, 0, 1);
    x.save(); x.globalAlpha = a;
    x.beginPath(); x.moveTo(bx2 - 5, by2 + bh2 / 2 - 0.5); x.lineTo(bx2, by2 + bh2 / 2 + 5); x.lineTo(bx2 + 5, by2 + bh2 / 2 - 0.5); x.closePath();
    x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#4A3321'; x.stroke();
    V96.rr(x, bx2 - tw / 2, by2 - bh2 / 2, tw, bh2, bh2 / 2); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#4A3321'; x.stroke();
    x.fillStyle = '#4A3321'; x.fillText(bt, bx2, by2 + 0.6, tw - 10);
    x.restore();
  }
}
function bungeoDrawMold(x, G, i){
  const m = G.molds[i]; const r = G.moldRect(i); const cx = r.cx, cy = r.cy;
  const cw = r.w, ch = r.h;
  const R = Math.min(52, Math.min(cw, ch) * 0.46);
  const fu = m.flipT > 0 ? m.flipT / 0.26 : 0, fs = Math.sin(clamp(fu, 0, 1) * Math.PI);
  const popS = m.pop > 0 ? 1 + 0.26 * Math.sin(clamp(m.pop, 0, 1) * Math.PI) : 1;
  const pw = cw * 0.84, ph = ch * 0.78;
  // 가운데 칸 = 25% 빠른 가열 표시 (화력 글로우 + 불꽃 배지)
  if (m.center) {
    const gl = 0.16 + 0.09 * Math.sin(G.t * 4 + i) + Math.max(0, G.heat - 0.4) * 0.2;
    const grd = x.createRadialGradient(cx, cy, 2, cx, cy, Math.max(cw, ch) * 0.62);
    grd.addColorStop(0, 'rgba(255,140,30,' + clamp(gl, 0, 0.52).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,140,30,0)');
    x.fillStyle = grd; x.beginPath(); x.ellipse(cx, cy, cw * 0.56, ch * 0.56, 0, 0, TAU); x.fill();
    bfFlame(x, r.x + 13, r.y + 13, 7.5, G.t + i);
  }
  x.save();
  if (m.wob > 0.02) { x.translate(cx, cy); x.rotate(Math.sin(G.t * 47) * 0.05 * m.wob); x.translate(-cx, -cy); }
  /* v10.4: 꺼낼 때 뚜껑/틀 리프트 — 통통 튀어 오르는 짧은 y bump + 스케일 */
  if (m.pop > 0) { const lu = Math.sin(clamp(m.pop, 0, 1) * Math.PI); x.translate(cx, cy - lu * 7); x.scale(popS, popS); x.translate(-cx, -cy); }
  const p = m.st === 'cooking' ? m.t / (m.flipAt || 2) : m.st === 'flipped' ? m.t / (m.doneAt || 2) : 0;
  /* v10.1(36471): 낱개 붕어빵 스프라이트가 철판 틀 구멍에 꽉 차게 (정사각 2마리 시트 → 낱개 fish fit) */
  const fw = cw * 1.1, fh = ch * 1.08;
  const fish = (name, sx, sy, alpha) => {
    x.save();
    if (sx != null || sy != null) { const ay = cy + ch * 0.30; x.translate(cx, ay); x.scale(sx == null ? 1 : sx, sy == null ? 1 : sy); x.translate(-cx, -ay); }
    const ok = V96.mgDraw(x, name, cx, cy, fw, fh, alpha == null ? 1 : alpha);
    x.restore(); return ok;
  };
  if (m.flipAnim > 0) {
    /* v10.4: 260ms 3D-느낌 플립 — 가로로 접혔다 반대면으로 촥 펼쳐짐(앞면 raw → 뒷면 golden) + 미세 그림자 이동 */
    const fu = clamp(1-m.flipAnim/.26,0,1);
    const pose=D.MinigameMotion?.flip(fu) || {frame:0,lift:Math.sin(fu*Math.PI),angle:Math.PI*fu,front:fu<.5};
    const frame='v112-motion/flip-'+pose.frame;
    const fsx=Math.max(.08,Math.abs(Math.cos(pose.angle))), bump=pose.lift;
    x.save();x.globalAlpha=.28;x.fillStyle='#120b08';x.beginPath();x.ellipse(cx,r.y+r.h-5,cw*.34+6,5.5,0,0,TAU);x.fill();x.restore();
    const ready=D.MinigameMotion&&V96.mgReady(frame);
    if(ready){ V96.mgDraw(x,frame,cx,cy-bump*ch*.16,cw*1.12,ch*1.16,1-pose.reveal); if(pose.reveal>0)fish('bungeo-golden',1,1,pose.reveal); }
    else { x.save();x.translate(cx,cy-bump*10);x.scale(fsx,1);x.translate(-cx,-cy);
      V96.mgDraw(x,pose.front?'bungeo-raw':'bungeo-golden',cx,cy,fw,fh,1);x.restore(); }
  } else if (m.st === 'empty') {
    /* v10.1(43264): 빈 구멍에는 아무것도 그리지 않는다 — 큰 배경 철판 물고기 구멍이 깨끗이 보이게 */
  } else if (m.st === 'cooking') {
    const ws = 1 + 0.03 * Math.sin(G.t * 20);
    const F = BF_FILL[m.fill] || BF_FILL[0];
    const pourU = clamp(m.t / 0.3, 0, 1);
    if (m.t < 0.3) fish('bungeo-raw', 1, 0.25 + 0.75 * pourU, 0.5 + 0.5 * pourU); /* 반죽이 차오르는 중 */
    else if (p < 0.5) { fish('bungeo-raw', ws, ws, 1); x.save(); x.globalAlpha = clamp((p - 0.18) / 0.14, 0, 0.66); x.fillStyle = F.color; x.beginPath(); x.ellipse(cx - 2, cy + 2, cw * 0.2, ch * 0.15, 0, 0, TAU); x.fill(); x.restore(); }
    else fish('bungeo-raw', ws, ws, 1);
  } else if (m.st === 'flipped') {
    if (p < 0.55) fish('bungeo-golden', 1, 1, 1);
    else if (p < 0.94) { x.save(); x.shadowColor = '#ffd23a'; x.shadowBlur = 22 + Math.sin(G.t * 18) * 8; fish('bungeo-golden', 1.06, 1.06, 1); x.restore(); }
    else fish('bungeo-golden', 1, 1, 1);
  } else if (m.st === 'burnt') {
    fish('bungeo-burnt', 1.04, 1.04, 1); /* 탄 붕어빵도 구멍을 꽉 채우게 */
  }
  /* v10.4: 뒤집기 중간 은빛 철판 번쩍 + 스냅 반짝임 */
  if (m.flipFlash > 0) {
    const a = m.flipFlash / 0.14;
    x.save(); x.globalAlpha = a * 0.9; x.strokeStyle = '#FFFFFF'; x.shadowColor = '#FFFFFF'; x.shadowBlur = 18; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, R + 4 + (1 - a) * 20, 0, TAU); x.stroke(); x.restore();
    x.save(); x.globalAlpha = a * 0.34; V96.rr(x, r.x, r.y, r.w, r.h, 14); x.fillStyle = '#FFFFFF'; x.fill(); x.restore();
  }
  if (m.snapT > 0) { const a = m.snapT / 0.12; x.save(); x.globalAlpha = a * 0.85; x.strokeStyle = '#FFF7C0'; x.shadowColor = '#FFE14A'; x.shadowBlur = 14; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 6 + (1 - a) * 12, 0, TAU); x.stroke(); x.restore(); }
  /* ==== v10.1(36471) 붓기 · 앙금 · 반짝임 · 연기 FX ==== */
  const pr = (G.pours || []).find(q => q.i === i && q.t < q.dur);
  if (pr) {
    const u = clamp(pr.t / pr.dur, 0, 1);
    x.save();
    const flow = D.MinigameMotion?.pour(u,cx,cy,cw,ch);
    const k = flow?.k || 1;
    /* v10.7: 주전자 붓기 3프레임 미니 애니메이션 (assets/artpack/rig/pour_1~3.webp, 100ms 간격·오버레이라 히트박스/클릭 영향 0) */
    const pframe = 'pour_' + (pr.t < 0.105 ? 1 : pr.t < 0.205 ? 2 : 3);
    const rim = bfRigImg(pframe);
    const ps = Math.min(cw, ch) * 1.62;
    const px0 = cx + ps * 0.07, py0 = cy - ps * 0.27 - (1 - Math.min(1, pr.t / 0.07)) * 12 - Math.sin(u * Math.PI) * 3;
    const rimOk = !!(rim.complete && rim.naturalWidth > 0);
    if (rimOk) {
      x.save(); x.translate(px0, py0); x.rotate(0.045 * Math.sin(u * Math.PI));
      x.drawImage(rim, -ps / 2, -ps / 2, ps, ps); x.restore();
    } else if (flow) {
      x.save(); x.translate(flow.kx ?? cx + 46, flow.ky ?? cy - 58); x.rotate(flow.angle ?? -0.7); V96.mgDraw(x, 'bungeo-kettle', 0, 0, 64 * k, 64 * k, 1); x.restore();
    }
    if (!rimOk && flow && flow.flow > 0) {
      const sw = flow.flow * 7; const sg = x.createLinearGradient(flow.sx, flow.sy, cx, cy);
      sg.addColorStop(0, '#fff4cf'); sg.addColorStop(1, '#e2a34b');
      x.save(); x.lineCap = 'round'; x.lineWidth = sw + 1.5; x.strokeStyle = 'rgba(112,69,30,.45)';
      x.beginPath(); x.moveTo(flow.sx, flow.sy); x.quadraticCurveTo(flow.sx - 6, cy - 15, cx, cy + 2); x.stroke();
      x.lineWidth = sw; x.strokeStyle = sg; x.stroke();
      x.globalAlpha = flow.fill * .72; x.fillStyle = '#fff1bd'; x.beginPath(); x.ellipse(cx, cy + 2, cw * .27 * flow.fill, ch * .16 * flow.fill, 0, 0, TAU); x.fill(); x.restore();
    }
    x.restore();
    /* The input event emits droplets once; the render loop must not spawn random particles. */
  }
  const dl = (G.dollops || []).find(q => q.i === i && q.t < q.dur);
  if (dl) {
    const u = clamp(dl.t / dl.dur, 0, 1); const FF = BF_FILL[dl.fill] || BF_FILL[0];
    const drop = Math.max(0, 1 - u * 2.2); const sq = Math.sin(clamp((u - 0.45) / 0.55, 0, 1) * Math.PI);
    x.save(); x.globalAlpha = clamp(1.1 - u * 0.3, 0, 1);
    x.beginPath(); x.ellipse(cx + 2, cy - 2 - drop * 46, 17 + sq * 7, 12 - sq * 3 + drop * 4, 0, 0, TAU); x.fillStyle = FF.color; x.fill(); x.lineWidth = 2.5; x.strokeStyle = P.ink; x.stroke();
    x.beginPath(); x.ellipse(cx - 3, cy - 5 - drop * 46, 5, 3, -0.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
    if (u > 0.4) { const ru = clamp((u - 0.4) / 0.6, 0, 1); x.globalAlpha = (1 - ru) * 0.85; x.strokeStyle = '#FFE9A0'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy + 4, 26 + ru * 42, 10 + ru * 16, 0, 0, TAU); x.stroke(); }
    x.restore();
  }
  if (m.st === 'flipped' && p >= 0.55 && p < 0.94) {
    const pu = 0.5 + 0.5 * Math.sin(G.t * 12 + i);
    x.save(); x.globalAlpha = 0.55 + 0.35 * pu; x.strokeStyle = '#FFE9A0'; x.lineWidth = 3.5; x.beginPath(); x.ellipse(cx, cy, cw * 0.52 + pu * 6, ch * 0.5 + pu * 3, 0, 0, TAU); x.stroke();
    x.globalAlpha = 0.22 + 0.18 * pu; x.fillStyle = '#FFD75E'; x.beginPath(); x.ellipse(cx, cy, cw * 0.5, ch * 0.46, 0, 0, TAU); x.fill(); x.restore();
  }
  if (m.st === 'burnt') {
    for (let k = 0; k < 5; k++) {
      const u = ((G.t * 0.55 + k * 0.2) % 1); const wx = cx + Math.sin(u * 6.5 + k * 1.9 + i) * (10 + u * 22); const wy = cy - ch * 0.12 - u * 72; const rad = 9 + u * 20;
      const a = (1 - u) * 0.62 * Math.min(1, u * 5);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad); grd.addColorStop(0, 'rgba(46,40,44,' + a.toFixed(3) + ')'); grd.addColorStop(0.6, 'rgba(80,72,78,' + (a * 0.5).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(90,84,90,0)');
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  }
  x.restore();
  // 게이지 링 + 타이밍 안내
  if (m.st === 'cooking') {
    const t = m.t, fa = m.flipAt, tolF = 0.5 * G.cfg.tempo, tolB = 0.45 * G.cfg.tempo;
    const inWin = t >= fa - tolF && t <= fa + tolB;
    const remS = (fa - t) / Math.max(0.2, G.speed), pre = !inWin && remS > 0 && remS <= 0.6;
    x.lineWidth = 6; x.strokeStyle = 'rgba(22,14,10,.62)'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.5); x.stroke();
    x.strokeStyle = inWin ? '#ffe14a' : '#ff8000'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, t / fa) * TAU); x.stroke();
    /* v10.4 3박자 예고: 뒤집기 0.6초 전부터 두근두근 금빛 펄스 + 김이 피어오름 */
    if (pre) {
      const pu = 0.5 + 0.5 * Math.sin(G.t * 14);
      x.save(); x.strokeStyle = '#FFE14A'; x.shadowColor = '#FFD75E'; x.shadowBlur = 16; x.globalAlpha = 0.55 + 0.4 * pu; x.lineWidth = 4 + pu * 2;
      x.beginPath(); x.arc(cx, cy, R + 5 + pu * 4, 0, TAU); x.stroke(); x.restore();
      for (let k = 0; k < 3; k++) { const u = ((G.t * 0.9 + k * 0.33) % 1), px0 = cx + Math.sin(G.t * 4 + k * 2) * 10, wy = cy - ch * 0.12 - u * 34, rad = 8 + u * 12, a2 = (1 - u) * 0.5; const grd = x.createRadialGradient(px0, wy, 1, px0, wy, rad); grd.addColorStop(0, 'rgba(255,250,235,' + a2.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = grd; x.beginPath(); x.arc(px0, wy, rad, 0, TAU); x.fill(); }
    }
    if (inWin) {
      x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 6, -Math.PI / 2, Math.PI * 1.5); x.stroke();
      x.font = '800 16px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = P.ink;
      x.strokeText('뒤집기!', cx, cy + R * 0.96); x.fillStyle = '#ffe14a'; x.fillText('뒤집기!', cx, cy + R * 0.96);
    }
  } else if (m.st === 'flipped') {
    const shim = p >= 0.55 && p < 0.94;
    const pRemS = (0.55 - p) * (m.doneAt || 2) / Math.max(0.2, G.speed), pre2 = !shim && p < 0.55 && pRemS > 0 && pRemS <= 0.6;
    x.lineWidth = 6; x.strokeStyle = 'rgba(22,14,10,.62)'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.5); x.stroke();
    x.strokeStyle = shim ? '#ffe14a' : '#ffb300'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * TAU); x.stroke();
    /* v10.4 3박자 예고: 황금 창 0.6초 전 두근두근 금빛 펄스 + 김 */
    if (pre2) {
      const pu = 0.5 + 0.5 * Math.sin(G.t * 14);
      x.save(); x.strokeStyle = '#FFE14A'; x.shadowColor = '#FFD75E'; x.shadowBlur = 16; x.globalAlpha = 0.55 + 0.4 * pu; x.lineWidth = 4 + pu * 2;
      x.beginPath(); x.arc(cx, cy, R + 5 + pu * 4, 0, TAU); x.stroke(); x.restore();
      for (let k = 0; k < 3; k++) { const u = ((G.t * 0.9 + k * 0.33) % 1), px0 = cx + Math.sin(G.t * 4 + k * 2) * 10, wy = cy - ch * 0.12 - u * 34, rad = 8 + u * 12, a2 = (1 - u) * 0.5; const grd = x.createRadialGradient(px0, wy, 1, px0, wy, rad); grd.addColorStop(0, 'rgba(255,250,235,' + a2.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = grd; x.beginPath(); x.arc(px0, wy, rad, 0, TAU); x.fill(); }
    }
    if (shim) {
      const pul = 0.55 + 0.45 * Math.sin(G.t * 16);
      x.save(); x.globalAlpha = 0.5 + 0.4 * pul; x.strokeStyle = '#fff7b0'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 6 + pul * 2, -Math.PI / 2, Math.PI * 1.5); x.stroke(); x.restore();
      for (let k = 0; k < 5; k++) {
        const a = k * TAU / 5 + G.t * 1.7;
        const rr = R + 8 + Math.sin(G.t * 9 + k) * 5;
        const sx2 = cx + Math.cos(a) * rr * 1.12, sy2 = cy + Math.sin(a) * rr * 0.78;
        const ss = 4 + 3 * Math.abs(Math.sin(G.t * 12 + k * 1.7));
        bfStar(x, sx2, sy2, ss, k % 2 ? '#fff' : '#fff7b0');
      }
      x.font = '800 16px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = P.ink;
      x.strokeText('꺼내기!', cx, cy + R * 0.96); x.fillStyle = '#ffe14a'; x.fillText('꺼내기!', cx, cy + R * 0.96);
    }
  } else if (m.st === 'burnt') {
    for (let k = 0; k < 3; k++) {
      const u = ((G.t * 0.7 + k * 0.3) % 1);
      x.globalAlpha = (1 - u) * 0.55; x.fillStyle = '#35303a';
      x.beginPath(); x.arc(cx + (k - 1) * 14 + Math.sin(G.t * 3 + k) * 4, cy - ch * 0.2 - u * 32, 7 + u * 12, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
    x.font = '800 13px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = P.ink;
    x.strokeText('탭!', cx, cy + R * 0.9); x.fillStyle = '#ffd0c0'; x.fillText('탭!', cx, cy + R * 0.9);
  }
  /* v10.4: 타기 직전 경고 테두리 — 노랑 → 주황 → 붉은 + 빠른 틱 맥동 */
  if (m.st === 'cooking') {
    const fa = m.flipAt, tolB = 0.45 * G.cfg.tempo, left = (fa + tolB - m.t) / Math.max(0.2, G.speed);
    if (left > 0 && left <= 0.95) {
      const u = 1 - left / 0.95, col = u < 0.34 ? '#FFE14A' : u < 0.68 ? '#FF9A1F' : '#FF4646';
      const tick = 0.5 + 0.5 * Math.sin(G.t * (14 + u * 26));
      x.save(); x.globalAlpha = 0.5 + 0.5 * tick; x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 10 + u * 14; x.lineWidth = 3.5 + u * 2.5; V96.rr(x, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 15); x.stroke(); x.restore();
    }
  }
  // 뚜껑 힌지 플립 모션 (뒤집기 순간 위쪽 경첩을 축으로 철판 뚜껑이 열리며 반동!)
  if (m.flipT > 0 && fs > 0.01) {
    const u = 1 - m.flipT / 0.26;
    const open = Math.sin(clamp(u, 0, 1) * Math.PI);
    x.save();
    x.translate(cx, r.y + 5);
    x.scale(1 + open * 0.05, Math.max(0.12, 1 - open * 0.9));
    V96.rr(x, -cw * 0.46, 0, cw * 0.92, ch * 0.9, 10);
    const lg = x.createLinearGradient(0, 0, 0, ch * 0.9); lg.addColorStop(0, '#6a5548'); lg.addColorStop(0.5, '#4a3a30'); lg.addColorStop(1, '#33261f');
    x.fillStyle = lg; x.fill(); x.lineWidth = 3; x.strokeStyle = '#150e0b'; x.stroke();
    if (open < 0.5) { V96.rr(x, -cw * 0.36, 4, cw * 0.72, ch * 0.16, 6); x.fillStyle = 'rgba(255,220,170,.28)'; x.fill(); }
    for (const sx3 of [-cw * 0.34, cw * 0.34]) { x.beginPath(); x.arc(sx3, 0, 5, 0, TAU); x.fillStyle = '#2a1c15'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#120b08'; x.stroke(); }
    x.restore();
    x.save(); x.globalAlpha = open * 0.8; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 10 + (1 - open) * 16, 0, TAU); x.stroke();
    x.strokeStyle = '#ffe14a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R + 15 + (1 - open) * 18, 0, TAU); x.stroke(); x.restore();
  }
  // 지글지글 기포 + 모락모락 김 (골든 임박 시 풍성, 거의 탐 → 짙은 연기)
  if (m.st === 'cooking') {
    for (let k = 0; k < 6; k++) {
      const a2 = k * 1.05 + m.t * 1.1;
      const bx = cx + Math.cos(a2) * (pw * 0.32 + Math.sin(G.t * 5 + k) * 3);
      const by = cy + Math.sin(a2 * 1.3) * (ph * 0.3) + 2;
      const br = 1.8 + (Math.sin(G.t * 16 + k * 2.3) + 1) * 1.9;
      x.save(); x.globalAlpha = 0.78; x.fillStyle = '#fffbe8'; x.strokeStyle = 'rgba(150,90,30,.55)'; x.lineWidth = 1; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill(); x.stroke(); x.restore();
    }
    const nearBurn = p > 1.0; const nW = nearBurn ? 4 : 3;
    for (let k = 0; k < nW; k++) {
      const u = ((G.t * (0.42 + k * 0.05) + k * 0.21 + i * 0.17) % 1);
      const wx = cx + Math.sin(u * 5.2 + k * 2.1 + i * 1.3) * (6 + u * 12);
      const wy = cy - r.h * 0.16 - u * (30 + Math.min(1.3, p) * 18);
      const rad = 6 + u * 10;
      const a = (1 - u) * (nearBurn ? 0.5 : 0.3) * Math.min(1, u * 6);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad);
      if (nearBurn) { grd.addColorStop(0, 'rgba(50,36,30,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(50,36,30,0)'); }
      else { grd.addColorStop(0, 'rgba(255,250,240,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,240,0)'); }
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  } else if (m.st === 'flipped') {
    for (let k = 0; k < 3; k++) {
      const u = ((G.t * 0.5 + k * 0.33 + i * 0.2) % 1);
      const wx = cx + Math.sin(u * 4 + k * 2 + i) * (8 + u * 10), wy = cy - r.h * 0.16 - u * 30, rad = 5 + u * 9, a = (1 - u) * 0.24 * Math.min(1, u * 6);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad); grd.addColorStop(0, 'rgba(255,250,240,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,240,0)');
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  }
}
function bungeoDrawBottom(x, G){
  // --- 펌프질! 버튼
  const pm = BF_LAY.pump; const low = G.heat < 0.3; const pa = G.pumpAnim;
  x.save();
  if (pa > 0) { const k2 = 1 + 0.05 * Math.sin(pa * Math.PI); x.translate(pm.x + pm.w / 2, pm.y + pm.h / 2); x.scale(k2, k2); x.translate(-(pm.x + pm.w / 2), -(pm.y + pm.h / 2)); }
  V96.rr(x, pm.x, pm.y + 4, pm.w, pm.h, 18); x.fillStyle = 'rgba(10,8,20,.5)'; x.fill();
  const pg = x.createLinearGradient(0, pm.y, 0, pm.y + pm.h); pg.addColorStop(0, low ? '#a35a3a' : '#ffb02e'); pg.addColorStop(1, low ? '#6e2a1a' : '#e83a0a');
  V96.rr(x, pm.x, pm.y, pm.w, pm.h, 18); x.fillStyle = pg; x.fill(); x.lineWidth = 3.5; x.strokeStyle = P.ink; x.stroke();
  if (low) { const pul = 0.5 + 0.5 * Math.sin(G.t * 10); V96.rr(x, pm.x - 3, pm.y - 3, pm.w + 6, pm.h + 6, 21); x.lineWidth = 4; x.strokeStyle = 'rgba(255,70,50,' + (0.35 + 0.55 * pul).toFixed(2) + ')'; x.stroke(); }
  bfFlame(x, pm.x + 24, pm.y + 27, 12, G.t);
  x.font = '800 18px Jalnan, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
  x.strokeText('펌프질!', pm.x + 42, pm.y + 26); x.fillStyle = '#fff'; x.fillText('펌프질!', pm.x + 42, pm.y + 26);
  const hb = { x: pm.x + 12, y: pm.y + 46, w: pm.w - 24, h: 11 };
  V96.rr(x, hb.x, hb.y, hb.w, hb.h, 5.5); x.fillStyle = 'rgba(20,14,10,.72)'; x.fill();
  const hf = clamp(G.heat, 0, 1);
  if (hf > 0.01) { V96.rr(x, hb.x + 1.5, hb.y + 1.5, Math.max(4, (hb.w - 3) * hf), hb.h - 3, 4); x.fillStyle = hf > 0.55 ? '#ffe14a' : hf > 0.3 ? '#ffa62e' : '#ff5a3a'; x.fill(); }
  x.restore();
  // --- 반죽 주전자 (v10.7: 3D 클레이 리그 kettle.webp — 하단 아이콘 톤 통일)
  const kt = BF_LAY.kettle;
  x.save(); x.translate(kt.cx, kt.cy); if (G.kettleTilt > 0) x.rotate(-0.34 * Math.sin(clamp(G.kettleTilt / 0.5, 0, 1) * Math.PI));
  { const kim = bfRigImg('kettle'); const ks = kt.s + 4; if (kim.complete && kim.naturalWidth) x.drawImage(kim, -ks / 2, -ks / 2, ks, ks); else V96.mgDraw(x, 'bungeo-kettle', 0, 0, kt.s, kt.s); }
  x.restore();
  // --- 앙금 그릇 소품 (팥 = bean_bowl.webp · 커스터드/치즈 = cream_bowl.webp — 같은 3D 클레이 톤)
  const bn2 = BF_LAY.bean;
  { const bowl = bfRigImg(G.fillIdx === 0 ? 'bean_bowl' : 'cream_bowl'); const bs = bn2.s + 2;
    if (bowl.complete && bowl.naturalWidth) x.drawImage(bowl, bn2.cx - bs / 2, bn2.cy - bs / 2, bs, bs); else V96.mgDraw(x, 'bungeo-bean', bn2.cx, bn2.cy, bn2.s, bn2.s); }
  // --- 종이봉투
  const bg = BF_LAY.bag;
  const bp = G.bagPulse > 0 ? Math.sin(clamp(G.bagPulse, 0, 1) * Math.PI) : 0;
  x.save(); x.translate(bg.cx, bg.cy); x.scale(1 + 0.08 * bp, 1 + 0.08 * bp);
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4; V96.mgDraw(x, 'bungeo-bag', 0, 0, bg.w, bg.h); x.restore();
  const nb = G.bag.length;
  x.beginPath(); x.arc(bg.w * 0.34, -bg.h * 0.34, 13, 0, TAU); x.fillStyle = nb ? '#ffc83d' : '#9aa0aa'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = P.ink; x.stroke();
  x.font = '800 14px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = P.ink; x.fillText(String(nb), bg.w * 0.34, -bg.h * 0.34 + 1);
  if (nb > 0) { const shown = Math.min(nb, 4); for (let i2 = 0; i2 < shown; i2++) { x.beginPath(); x.arc(-bg.w * 0.3 + (i2 % 2) * 13, -bg.h * 0.24 + ((i2 / 2) | 0) * 13, 5, 0, TAU); x.fillStyle = BF_FILL[G.bag[i2].flavor].color; x.fill(); x.lineWidth = 1.5; x.strokeStyle = P.ink; x.stroke(); } }
  x.restore();
  // --- 덤 1개 버튼
  const bn = BF_LAY.bonus; const ready = bfBonusReady(G) && G.bonusCd <= 0;
  x.save();
  V96.rr(x, bn.x, bn.y + 4, bn.w, bn.h, 18); x.fillStyle = 'rgba(10,8,20,.5)'; x.fill();
  const bgd = x.createLinearGradient(0, bn.y, 0, bn.y + bn.h); bgd.addColorStop(0, ready ? '#ff8fc8' : '#8a8f9a'); bgd.addColorStop(1, ready ? '#ff3d9c' : '#5a5f6a');
  V96.rr(x, bn.x, bn.y, bn.w, bn.h, 18); x.fillStyle = bgd; x.fill(); x.lineWidth = 3.5; x.strokeStyle = P.ink; x.stroke();
  if (ready) { const pul = 0.5 + 0.5 * Math.sin(G.t * 6); V96.rr(x, bn.x - 2, bn.y - 2, bn.w + 4, bn.h + 4, 20); x.lineWidth = 3; x.strokeStyle = 'rgba(255,225,74,' + (0.25 + 0.5 * pul).toFixed(2) + ')'; x.stroke(); }
  bfHeart(x, bn.x + 23, bn.y + 24, 9, ready ? '#fff' : '#d5d8de');
  x.font = '800 17px Jalnan, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
  x.strokeText('덤 1개', bn.x + 38, bn.y + 24); x.fillStyle = '#fff'; x.fillText('덤 1개', bn.x + 38, bn.y + 24);
  x.font = '800 11px Jalnan, sans-serif'; x.textAlign = 'center';
  x.strokeText('+2.5초 · 콤보', bn.x + bn.w / 2, bn.y + 49); x.fillStyle = ready ? '#ffe14a' : '#c8ccd2'; x.fillText('+2.5초 · 콤보', bn.x + bn.w / 2, bn.y + 49);
  x.restore();
}
function bungeoDraw(){
  const G = BF.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */
  x.globalAlpha = 1; x.lineCap = 'butt'; x.lineJoin = 'miter'; /* v10.3: 프레임 시작 상태 초기화(누수 방지) */
  const Wd = G.W, Hd = G.H;
  // 1) v10.2: 겨울 밤 노점 배경은 .v96-screen 풀블리드 CSS 아트(bungeo-bg.jpg) — 캔버스는 투명하게 눈·타이머·손님·철판만 그림
  x.save(); x.globalAlpha = 0.6; x.fillStyle = '#ffffff';
  for (const s of G.snow) { x.beginPath(); x.arc(s.x + Math.sin(s.ph) * 6, s.y, s.r, 0, TAU); x.fill(); }
  x.restore();
  // 2) 타이머 바
  V96.rr(x, BF_LAY.timer.x, BF_LAY.timer.y, BF_LAY.timer.w, BF_LAY.timer.h, 6); x.fillStyle = 'rgba(16,18,28,.62)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.6)'; x.stroke();
  { const tf = clamp(G.time / G.cfg.time, 0, 1); if (tf > 0) { V96.rr(x, BF_LAY.timer.x + 2, BF_LAY.timer.y + 2, Math.max(6, (BF_LAY.timer.w - 4) * tf), BF_LAY.timer.h - 4, 4); x.fillStyle = G.time < 10 ? '#ff4646' : '#ffe14a'; x.fill(); } }
  // 3) 줄 서는 손님 3명
  for (let k = 0; k < 3; k++) bungeoDrawCustomer(x, G, k);
  // 4) 철판 팬 + 캐비티
  x.save();
  if (G.shake > 0) x.translate(Math.sin(G.t * 70) * 4 * G.shake, Math.cos(G.t * 60) * 2.5 * G.shake);
  const gr = G.grid;
  if (gr.pan) {
    const pan = G.pan;
    x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 18; x.shadowOffsetY = 9;
    const okPan = V96.mgDraw(x, 'bungeo-mold-cut', pan.x + pan.w / 2, pan.y + pan.h / 2, pan.w, pan.h);
    x.restore();
    if (!okPan) { V96.rr(x, pan.x, pan.y, pan.w, pan.h, 24); x.fillStyle = '#3a2a24'; x.fill(); x.lineWidth = 5; x.strokeStyle = P.ink; x.stroke(); }
  } else {
    const gx = gr.x - 8, gy = gr.y - 8, gw = gr.w + 16, gh = gr.h + 16;
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16; x.shadowOffsetY = 8;
    V96.rr(x, gx, gy, gw, gh, 24); x.fillStyle = '#3b2a21'; x.fill(); x.restore();
    V96.rr(x, gx, gy, gw, gh, 24); x.lineWidth = 6; x.strokeStyle = '#150e0b'; x.stroke();
    V96.rr(x, gx + 5, gy + 5, gw - 10, gh - 10, 19); x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,190,120,.35)'; x.stroke();
    for (const hx of [gx + 30, gx + gw - 30]) { V96.rr(x, hx - 12, gy - 10, 24, 16, 6); x.fillStyle = '#2a1c15'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#120b08'; x.stroke(); }
    const src = [[36, 76, 238, 176], [278, 76, 238, 176], [36, 252, 238, 176], [278, 252, 238, 176]];
    for (let i = 0; i < G.molds.length; i++) {
      const r = G.moldRect(i); const q0 = src[i % 4]; const dw = r.w + 8, dh = r.h + 8;
      /* v10.4: 칸 비율에 맞춰 원본 크롭 창을 다듬어 늘어짐 0 (6/9/12틀 검증) */
      const da = dw / dh, sa = q0[2] / q0[3]; let q = q0;
      if (da > sa) { const sh = q0[2] / da; q = [q0[0], q0[1] + (q0[3] - sh) / 2, q0[2], sh]; }
      else if (da < sa) { const sw = q0[3] * da; q = [q0[0] + (q0[2] - sw) / 2, q0[1], sw, q0[3]]; }
      const ok = V96.mgDrawCrop(x, 'bungeo-mold-cut', q[0], q[1], q[2], q[3], r.cx, r.cy, dw, dh);
      if (!ok) { V96.rr(x, r.x, r.y, r.w, r.h, 14); x.fillStyle = '#3a2a24'; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke(); }
    }
  }
  for (let i = 0; i < G.molds.length; i++) bungeoDrawMold(x, G, i);
  x.restore();
  // 5) 날아가는 붕어빵 (틀 → 봉투 / 봉투 → 손님)
  for (const f of G.fly) {
    const u = clamp(f.t / f.dur, 0, 1); const e = u * u * (3 - 2 * u);
    const fx = f.x0 + (f.x1 - f.x0) * e, fy = f.y0 + (f.y1 - f.y0) * e - Math.sin(u * Math.PI) * 34;
    const qn = f.fish.quality;
    const _gsp = qn === 'gold' ? 'bungeo-golden' : qn === 'raw' ? 'bungeo-raw' : qn === 'burnt' ? 'bungeo-burnt' : 'bungeo-golden';
    const name = _gsp;
    const sw = qn === 'gold' ? 66 : 48, sh = qn === 'gold' ? 54 : 38;
    x.save(); x.translate(fx, fy); x.rotate(Math.sin(u * Math.PI) * (f.x1 > f.x0 ? 0.22 : -0.22));
    if (qn === 'gold') { x.shadowColor = '#ffd23a'; x.shadowBlur = 14; }
    V96.mgDraw(x, name, 0, 0, sw, sh, 1);
    x.restore();
  }
  // 6) 파티클 · 하트 · 팝업 텍스트
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); }
  x.globalAlpha = 1;
  for (const h of G.hearts) { const a = clamp(h.life / h.max, 0, 1); x.globalAlpha = a; bfHeart(x, h.x, h.y, h.s * (0.55 + 0.45 * a), '#ff4d8d'); }
  x.globalAlpha = 1;
  for (const q of G.pops) {
    const a = clamp(1 - q.t / (q.life || 0.8), 0, 1); x.globalAlpha = a;
    const pfs = q.size || 18;
    x.font = '800 ' + pfs + 'px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
    const py = q.y - q.t * 26; x.strokeText(q.text, q.x, py); x.fillStyle = q.c; x.fillText(q.text, q.x, py);
  }
  x.globalAlpha = 1;
  /* v10.4: 대형 황금 배너 — 손님 카드 하단(136)~철판 상단(156) 띠에 표시해 팝업 텍스트와 절대 안 겹침 */
  if (G.banner) {
    const bn = G.banner, bu = clamp(bn.t / bn.dur, 0, 1);
    const bsc = bu < 0.16 ? 0.62 + (bu / 0.16) * 0.5 : 1.12 - Math.min(0.12, (bu - 0.16) * 0.5);
    const ba = bu > 0.78 ? clamp((1 - bu) / 0.22, 0, 1) : 1;
    x.save(); x.globalAlpha = ba; x.translate(210, BF_LAY.banner.cy); x.scale(bsc, bsc);
    x.font = "800 20px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    const bw = Math.max(190, x.measureText(bn.text).width + 64), bh = BF_LAY.banner.h;
    x.save(); x.shadowColor = '#FFC83D'; x.shadowBlur = 14;
    V96.rr(x, -bw / 2, -bh / 2, bw, bh, bh / 2); x.fillStyle = '#FFD75E'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#4A3321'; x.stroke(); x.restore();
    V96.rr(x, -bw / 2 + 3, -bh / 2 + 2.5, bw - 6, 5, 2.5); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill();
    bfStar(x, -bw / 2 + 19, 0, 7.5, '#FFF7E6'); bfStar(x, bw / 2 - 19, 0, 7.5, '#FFF7E6');
    x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = '#FFF7E6'; x.strokeText(bn.text, 0, 0.8); x.fillStyle = '#4A3321'; x.fillText(bn.text, 0, 0.8);
    x.restore();
  }
  // 7) 하단 바: 펌프질 · 주전자 · 봉투 · 덤 1개
  bungeoDrawBottom(x, G);
  // 8) 화력 경고
  if (G.heat < 0.3 && !G.over) {
    const pul = 0.6 + 0.4 * Math.sin(G.t * 9);
    x.save(); x.globalAlpha = pul; x.font = '800 14px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
    x.strokeText('불이 약해요! 펌프질!', 210, 460); x.fillStyle = '#ffd0c0'; x.fillText('불이 약해요! 펌프질!', 210, 460); x.restore();
  }
}
W.startV96_bungeo = bungeoStart;
W.bungeoState = function(){
  const G = BF.G; if (!G) return null;
  const pm = BF_LAY.pump, bn = BF_LAY.bonus;
  return {
    active: !!G.active, stage: G.stage, score: G.score, goal: G.cfg.goal, time: +G.time.toFixed(1), over: G.over, won: G.won,
    combo: G.combo, bestCombo: G.bestCombo, feverT: +G.feverT.toFixed(1),
    golden: G.goldenN, burnt: G.burntN, raw: G.rawN, served: G.servedN, completed: G.completedN, orderDone: G.orderDone, angry: G.angryN, bonusN: G.bonusN, pumpN: G.pumpN,
    moldCount: G.molds.length, cols: G.grid.cols, rows: G.grid.rows, centerMul: G.cfg.centerMul,
    heat: +G.heat.toFixed(2), speed: +G.speed.toFixed(2),
    bag: G.bag.map(f => ({ flavor: f.flavor, q: f.quality })),
    bonusReady: bfBonusReady(G),
    customers: G.cust.map(c => c ? ({ flavor: c.flavor, flavorKo: BF_FILL[c.flavor].ko, need: c.need, got: c.got, patience: +c.patience.toFixed(2), state: c.state, slot: c.slot, cx: Math.round(c.cx), cy: Math.round(c.cy), face: c.face, faceKey: (typeof c.face === 'string' ? c.face : BF_FACES[(c.face | 0) % BF_FACES.length]), rigFace: typeof c.face === 'string', bubble: c.bubble ? c.bubble.text : null }) : null),
    molds: G.molds.map(m => ({ st: m.st, fill: m.fill, golden: !!m.golden, quality: m.quality || null, t: +m.t.toFixed(2), flipAt: +((m.flipAt || 0)).toFixed(2), doneAt: +((m.doneAt || 0)).toFixed(2), flipAnim: +((m.flipAnim || 0)).toFixed(2), center: !!m.center, heatMul: m.heatMul })),
    tempo: G.cfg.tempo, banner: G.banner ? +G.banner.t.toFixed(2) : null, hitstopT: +((G.hitstopT || 0)).toFixed(3), bubbleNow: G.cust.map(c => c && c.bubble ? c.bubble.text : null),
    centers: G.molds.map((_, i) => G.moldRect(i)).map(r => ({ x: Math.round(r.cx), y: Math.round(r.cy) })),
    fillIdx: G.fillIdx,
    pump: { x: pm.x + pm.w / 2, y: pm.y + pm.h / 2, w: pm.w, h: pm.h },
    bonus: { x: bn.x + bn.w / 2, y: bn.y + bn.h / 2, w: bn.w, h: bn.h },
    vip: null
  };
};
W.stopV96_bungeo = function(){
  if (BF.G) {
    BF.G.active = false;
    if (BF.G._raf) { try { cancelAnimationFrame(BF.G._raf); } catch (e) {} BF.G._raf = null; }
    if (BF.G._fitT) { try { clearTimeout(BF.G._fitT); } catch (e) {} BF.G._fitT = null; }
    try { BF.G.root && BF.G.root.classList.remove('v96-fever'); } catch (e) {}
    BF.G._el = null;
  }
  /* v10.8-dev/pickle-bungeo-tech: 이탈 후 RT 에 남던 활성 게임·탭 핸들러 정리 (재입장 때 다시 설정됨) */
  if (RT.active === 'bungeo') { RT.active = null; RT.G = null; RT.onDown = null; RT.onMove = null; RT.onUp = null; }
};
/* v10.7 검수용: 리깅 손님(G/H/I) 얼굴·표정 상태·틀 탭·리그 이미지 로드 상태 */
V96.bungeoDebug = {
  setFaces(list){ const G = BF.G; if (!G) return null; (list || ['rig-g', 'rig-h', 'rig-i']).forEach((f, k) => { const c = G.cust[k]; if (c) { c.face = f; c.enter = 0; c.state = 'wait'; c.t = 0; c.patience = 0.9; } }); return G.cust.map(c => c.face); },
  setCust(k, state){ const G = BF.G; if (!G || !G.cust[k]) return null; const c = G.cust[k]; c.state = state; c.t = state === 'happy' || state === 'angry' ? 0.14 : 0; c.patience = state === 'angry' ? 0.2 : state === 'wait' ? 0.55 : c.patience; if (state === 'angry') { c.shake = 1; c.steam = 1; } return { state: c.state, face: c.face }; },
  tapMold(i){ bungeoMoldTap(i); const G = BF.G; return G ? { mold: G.molds[i].st, pours: (G.pours || []).length } : null; },
  debug(){ const G = BF.G; if (!G) return null; return { rigReady: BF_RIG_KEYS.map(k => ({ k: k, ok: bfRigReady(k) })), rigImgs: BF_RIG_PRE.map(n => ({ n: n, ok: !!(BF_RIG_IMG[n] && BF_RIG_IMG[n].complete && BF_RIG_IMG[n].naturalWidth > 0) })), faces: G.cust.map(c => c && c.face), pours: (G.pours || []).slice(), fillIdx: G.fillIdx }; }
};

/* ================================================================ 2) 펫 블럭 블라스트 (8×8) */
const BB = { G: null };
const BB_COLS = [
  { c: '#1f8bff', l: '#8fd0ff', d: '#0e4ea8' }, { c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e' }, { c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c' },
  { c: '#ffc83d', l: '#fff2a8', d: '#b07a00' }, { c: '#9c3de8', l: '#d6a8ff', d: '#5a1a94' }, { c: '#ff8000', l: '#ffc98a', d: '#a84a00' }, { c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }
];
/* v9.7: Kenney Puzzle Pack 2 보석 블럭 스프라이트 (색 인덱스 1..7 → 6종 PNG + 사이언 폴백) */
const BB_SPR = [null, 'block-blue', 'block-pink', 'block-green', 'block-yellow', 'block-red', 'block-orange', 'block-blue'];
function bbBlockImg(x, v, px, py, w, h, alpha){
  const name = BB_SPR[v];
  if (V96.gemCell(x,[null,'blue','pink','green','yellow','purple','orange','cyan'][v],px+w/2,py+h/2,w,h,alpha)) return true;
  if (name && V96.mgDraw(x, name, px + w / 2, py + h / 2, w, h, alpha == null ? 1 : alpha)) return true;
  const C = BB_COLS[v - 1]; V96.glossy(x, px, py, w, h, Math.min(9, w * 0.22), C.c, C.l, C.d); return false;
}
const BB_SHAPES = [
  { w: 1, h: 1, cells: [[0, 0]] }, { w: 2, h: 1, cells: [[0, 0], [0, 1]] }, { w: 3, h: 1, cells: [[0, 0], [0, 1], [0, 2]] },
  { w: 4, h: 1, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] }, { w: 1, h: 2, cells: [[0, 0], [1, 0]] }, { w: 1, h: 3, cells: [[0, 0], [1, 0], [2, 0]] },
  { w: 1, h: 4, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] }, { w: 2, h: 2, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { w: 3, h: 2, cells: [[0, 0], [0, 1], [0, 2], [1, 1]] }, { w: 2, h: 2, cells: [[0, 0], [0, 1], [1, 1]] },
  { w: 2, h: 2, cells: [[0, 1], [1, 0], [1, 1]] }, { w: 3, h: 2, cells: [[0, 0], [1, 0], [1, 1], [1, 2]] },
  { w: 2, h: 3, cells: [[0, 1], [1, 0], [1, 1], [2, 0]] }, { w: 3, h: 1, cells: [[0, 0], [0, 1], [0, 2]] }, { w: 2, h: 3, cells: [[0, 0], [0, 1], [1, 0], [2, 0]] }
];
D.blockStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  return { n, goal: 2200 + n * 520, seed: 8100 + n * 29 };
};
function bbNewShapes(G){
  const out = []; for (let i = 0; i < 3; i++) { const s = BB_SHAPES[(Math.random() * BB_SHAPES.length) | 0]; out.push({ shape: s, color: 1 + ((Math.random() * BB_COLS.length) | 0) }); } return out;
}
function blockStart(stage){
  if (BB.G) { BB.G.active = false; if (BB.G._raf) { try { cancelAnimationFrame(BB.G._raf); } catch (e) {} BB.G._raf = null; } }
  const cfg = D.blockStage(stage);
  try { V96.bgImg('blockblast-bg'); } catch (e) {}
  const root = V96.mkHud('blockHud', '펫 블럭 블라스트', '8×8 로열 블루 보드 · 한 줄 가득 = 콤보 폭발!', '');
  const W_ = 420, H_ = 600;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = BB.G = { id: 'blockblast', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, grid: new Array(64).fill(0), tray: bbNewShapes(), sel: -1, combo: 0, bestCombo: 0, lines: 0, clears: 0, flash: [], pops: [], parts: [], res: null, placed: 0, allClearN: 0, shake: 0 };
  G.cell = 42; G.gx = 42; G.gy = 30;
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.goal;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>① 아래 블럭 선택 → ② 보드에 탭!</b><span class="v96-combo-lbl"></span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>가로·세로 한 줄을 가득 채우면 네온 글로우와 함께 폭발 · 동시에 2줄 = 레인보우 블래스트!</span>';
  /* v9.9 (#42052): 블럭 블라스트 진짜 블록 블라스트식 드래그 배치 (손가락보다 40 위에 블럭이 떠서 엄지에 안 가림) + 탭-선택→탭-배치 모두 지원 */
  RT.active = 'blockblast'; RT.onDown = (x, y) => blockDown(x, y); RT.onMove = (x, y) => blockMove(x, y); RT.onUp = (x, y) => blockUp(x, y);
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('blockblast', G, (dt) => blockStep(dt));
}
function bbTrayRects(G){ const y = 388; const slot = 128; const x0 = (420 - slot * 3) / 2; return G.tray.map((_, i) => ({ x: x0 + i * slot + 6, y, w: slot - 12, h: 150, cx: x0 + i * slot + slot / 2, cy: y + 75 })); }
function bbCanPlace(G, shape, aR, aC){
  if (aR < 0 || aC < 0 || aR + shape.h > 8 || aC + shape.w > 8) return false;
  for (const [r, c] of shape.cells) if (G.grid[(aR + r) * 8 + (aC + c)]) return false;
  return true;
}
function bbAnyFit(G){
  return G.tray.some(t => { if (!t) return false; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (bbCanPlace(G, t.shape, r, c)) return true; return false; });
}
function bbPreviewLines(G, shape, aR, aC){
  const tmp = G.grid.slice(); for (const [r, c] of shape.cells) tmp[(aR + r) * 8 + (aC + c)] = 1;
  const rows = [], cols = [];
  for (let r = 0; r < 8; r++) { let full = true; for (let c = 0; c < 8; c++) if (!tmp[r * 8 + c]) { full = false; break; } if (full) rows.push(r); }
  for (let c = 0; c < 8; c++) { let full = true; for (let r = 0; r < 8; r++) if (!tmp[r * 8 + c]) { full = false; break; } if (full) cols.push(c); }
  return { rows, cols };
}
function bbAnchorAt(G, sh, x, y){
  const c = Math.floor((x - G.gx) / G.cell), r = Math.floor((y - G.gy) / G.cell);
  if (c < 0 || c >= 8 || r < 0 || r >= 8) return null;
  let best = null, bestD = 1e9;
  for (let dr = 0; dr < sh.h; dr++) for (let dc = 0; dc < sh.w; dc++) {
    if (!sh.cells.some(q => q[0] === dr && q[1] === dc)) continue;
    const aR = r - dr, aC = c - dc;
    if (!bbCanPlace(G, sh, aR, aC)) continue;
    const d = Math.abs((aR + (sh.h - 1) / 2) - r) + Math.abs((aC + (sh.w - 1) / 2) - c);
    if (d < bestD) { bestD = d; best = { aR, aC }; }
  }
  return best;
}
function blockDown(x, y){
  const G = BB.G; if (!G || !G.active || G.over) return;
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) if (G.tray[i] && inRect(x, y, tr[i].x, tr[i].y, tr[i].w, tr[i].h)) {
    G.sel = i; G.drag = { i, x, y, t0: performance.now() };
    V96.sfx('select'); V96.haptic(6); return;
  }
  G.drag = null; blockTap(x, y);
}
function blockMove(x, y){ const G = BB.G; if (!G || !G.drag) return; G.drag.x = x; G.drag.y = y; }
function blockUp(x, y){
  const G = BB.G; if (!G || !G.drag) return; const dr = G.drag; G.drag = null;
  const t = G.tray[dr.i]; if (!t) return;
  if (performance.now() - dr.t0 < 90 && Math.hypot(x - dr.x, y - dr.y) < 6) { return; } // 짧은 탭 = 선택만 유지 (탭→탭 배치 경로)
  const fy = y - 40; // v9.9: 손가락보다 40 위에 블럭이 떠서 엄지에 가리지 않음
  const anchor = bbAnchorAt(G, t.shape, x, fy);
  if (anchor) { bbPlace(G, dr.i, anchor.aR, anchor.aC); return; }
  const tr = bbTrayRects(G);
  if (inRect(x, y, tr[dr.i].x, tr[dr.i].y, tr[dr.i].w, tr[dr.i].h) || y > 392) { return; } // 트레이로 되돌림 = 선택 유지
  G.shake = 0.4; V96.sfx('err'); V96.haptic(16);
}
function blockTap(x, y){
  const G = BB.G; if (!G || !G.active || G.over) return;
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) if (G.tray[i] && inRect(x, y, tr[i].x, tr[i].y, tr[i].w, tr[i].h)) { G.sel = G.sel === i ? -1 : i; V96.sfx('select'); V96.haptic(6); return; }
  if (G.sel < 0 || !G.tray[G.sel]) return;
  const c = Math.floor((x - G.gx) / G.cell), r = Math.floor((y - G.gy) / G.cell);
  if (r < 0 || r >= 8 || c < 0 || c >= 8) return;
  const sh = G.tray[G.sel].shape;
  // (r,c)를 덮도록 놓을 수 있는 가장 중앙에 가까운 앵커 선택
  let best = null, bestD = 1e9;
  for (let dr = 0; dr < sh.h; dr++) for (let dc = 0; dc < sh.w; dc++) {
    if (!sh.cells.some(q => q[0] === dr && q[1] === dc)) continue;
    const aR = r - dr, aC = c - dc;
    if (!bbCanPlace(G, sh, aR, aC)) continue;
    const d = Math.abs((aR + (sh.h - 1) / 2) - r) + Math.abs((aC + (sh.w - 1) / 2) - c);
    if (d < bestD) { bestD = d; best = { aR, aC }; }
  }
  if (!best) { G.shake = 0.5; V96.sfx('err'); V96.haptic(20); return; }
  bbPlace(G, G.sel, best.aR, best.aC);
}
function bbPlace(G, ti, aR, aC){
  const t = G.tray[ti]; const col = t.color; const sh = t.shape;
  for (const [r, c] of sh.cells) { G.grid[(aR + r) * 8 + (aC + c)] = col; G.pops.push({ r: aR + r, c: aC + c, t: 0 }); }
  G.tray[ti] = null; G.sel = -1; G.placed++; V96.sfx('action:blockSnap'); V96.haptic(10);
  G.score += sh.cells.length * 12;
  const rows = [], cols = [];
  for (let r = 0; r < 8; r++) { let full = true; for (let c = 0; c < 8; c++) if (!G.grid[r * 8 + c]) { full = false; break; } if (full) rows.push(r); }
  for (let c = 0; c < 8; c++) { let full = true; for (let r = 0; r < 8; r++) if (!G.grid[r * 8 + c]) { full = false; break; } if (full) cols.push(c); }
  const nLines = rows.length + cols.length;
  if (nLines > 0) {
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.lines += nLines; G.clears++;
    const mult = G.combo + (nLines - 1) * 0.5; const gain = Math.round((nLines * 120 + nLines * nLines * 30) * mult);
    G.score += gain;
    for (const r of rows) for (let c = 0; c < 8; c++) { const i = r * 8 + c; if (G.grid[i]) { G.flash.push({ r, c, t: 0.32 }); bbBurst(G, r, c, BB_COLS[G.grid[i] - 1].c); } G.grid[i] = 0; }
    for (const c of cols) for (let r = 0; r < 8; r++) { const i = r * 8 + c; if (G.grid[i]) { G.flash.push({ r, c, t: 0.32 }); bbBurst(G, r, c, BB_COLS[G.grid[i] - 1].c); } G.grid[i] = 0; }
    G.shake = 0.45 + Math.min(0.4, nLines * 0.12);
    V96.haptic(24); V96.sfx('action:blockClear', G.combo, Math.min(1.2, .65+nLines*.18)); if (nLines >= 2) { V96.confetti(G.root, 30); V96.banner(G.root, nLines >= 3 ? 'RAINBOW COMBO ×' + G.combo + '!' : 'DOUBLE BLAST!', 'fever'); } else { V96.banner(G.root, 'BLAST! ×' + G.combo, ''); }
    G.comboPulse = 0.7;
  } else { G.combo = 0; }
  // 올클리어
  if (G.grid.every(v => !v)) { G.allClearN++; G.score += 500; V96.confetti(G.root, 60); V96.sfx('fever'); V96.banner(G.root, 'ALL CLEAR! +500', 'fever'); }
  // 트레이 리필
  if (G.tray.every(x => !x)) G.tray = bbNewShapes(G);
  if (G.score >= G.cfg.goal) { V96.end('blockblast', G, { win: true, stage: G.stage, stars: G.score >= G.cfg.goal * 1.35 ? 3 : G.score >= G.cfg.goal * 1.15 ? 2 : 1, coins: 30 + G.stage * 7 + Math.round(G.score / 60), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo }); return; }
  if (!bbAnyFit(G)) { V96.end('blockblast', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); return; }
  if (G.tray.every(x => !x)) G.tray = bbNewShapes(G);
}
function bbBurst(G, r, c, col){ const cx = G.gx + c * G.cell + G.cell / 2, cy = G.gy + r * G.cell + G.cell / 2; for (let k = 0; k < 6; k++) G.parts.push({ x: cx, y: cy, vx: rnd(-120, 120), vy: rnd(-160, 40), life: 0.6, max: 0.6, c: col, r: rnd(2, 5) }); }
function blockStep(dt){
  const G = BB.G; if (!G || !G.active) return;
  G.shake = Math.max(0, G.shake - dt); G.comboPulse = Math.max(0, (G.comboPulse || 0) - dt);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const f of G.flash) f.t -= dt; G.flash = G.flash.filter(f => f.t > 0);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 0.28);
  blockDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.combo >= 2 ? '콤보 ×' + G.combo : (G.combo === 1 ? '콤보 시작!' : '블럭을 놓아 보세요'); if (cl.textContent !== ct) cl.textContent = ct;
  const tag = G.root.querySelector('.v96-tag'); const tt = '배치 ' + G.placed + ' · 줄 ' + G.lines; if (tag.textContent !== tt) tag.textContent = tt;
}
function blockDraw(){
  const G = BB.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  if (!V96.drawBg(x, 'blockblast-bg', G.W, G.H, 0.18)) V96.backdrop(x, G.W, G.H, ['#1a3f9c', '#0d1e5c'], G.t);
  x.save(); if (G.shake > 0) x.translate(Math.sin(G.t * 70) * 5 * G.shake, Math.cos(G.t * 60) * 3 * G.shake);
  const cell = G.cell, gx = G.gx, gy = G.gy;
  // 보드 프레임 (로열 블루 네온)
  V96.rr(x, gx - 12, gy - 12, 8 * cell + 24, 8 * cell + 24, 24); x.fillStyle = '#08143c'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3de0ff'; x.shadowColor = '#3de0ff'; x.shadowBlur = 18; x.stroke(); x.shadowBlur = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const px = gx + c * cell, py = gy + r * cell;
    V96.rr(x, px + 2, py + 2, cell - 4, cell - 4, 8); x.fillStyle = ((r + c) % 2 ? '#12307a' : '#163a8e'); x.fill();
    const v = G.grid[r * 8 + c];
    if (v) { const sc = 1 + (G.pops.some(p => p.r === r && p.c === c) ? 0.12 : 0); x.save(); x.translate(px + cell / 2, py + cell / 2); x.scale(sc, sc); bbBlockImg(x, v, -cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 1); x.restore(); }
  }
  // 선택 블럭 미리보기 글로우 (같은 줄 완성 라인 하이라이트)
  if (G.sel >= 0 && G.tray[G.sel] && !G.drag) {
    const sh = G.tray[G.sel].shape; const C = BB_COLS[G.tray[G.sel].color - 1];
    // 가능한 배치의 완성 줄 미리보기: 가장 좋은 앵커 하나
    let best = null, bestN = -1;
    for (let r = 0; r <= 8 - sh.h; r++) for (let c = 0; c <= 8 - sh.w; c++) { if (!bbCanPlace(G, sh, r, c)) continue; const pv = bbPreviewLines(G, sh, r, c); const n = pv.rows.length + pv.cols.length; if (n > bestN) { bestN = n; best = { r, c, pv }; } }
    if (best) {
      for (const r of best.pv.rows) { V96.rr(x, gx + 2, gy + r * cell + 2, 8 * cell - 4, cell - 4, 8); x.fillStyle = 'rgba(61,224,255,.28)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3de0ff'; x.stroke(); }
      for (const c of best.pv.cols) { V96.rr(x, gx + c * cell + 2, gy + 2, cell - 4, 8 * cell - 4, 8); x.fillStyle = 'rgba(61,224,255,.28)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3de0ff'; x.stroke(); }
      for (const [rr, cc] of sh.cells) bbBlockImg(x, G.tray[G.sel].color, gx + (best.c + cc) * cell + 2, gy + (best.r + rr) * cell + 2, cell - 4, cell - 4, 0.42);
    }
  }
  // v9.9: 드래그 중 — 스냅 고스트 + 완성될 줄 하이라이트 + 손가락 위로 40 뜬 블럭
  if (G.drag && G.tray[G.drag.i]) {
    const tt = G.tray[G.drag.i]; const sh = tt.shape; const fy = G.drag.y - 40;
    const anchor = bbAnchorAt(G, sh, G.drag.x, fy);
    if (anchor) {
      const pv = bbPreviewLines(G, sh, anchor.aR, anchor.aC);
      for (const r of pv.rows) { V96.rr(x, gx + 2, gy + r * cell + 2, 8 * cell - 4, cell - 4, 8); x.fillStyle = 'rgba(255,224,51,.34)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ffe033'; x.stroke(); }
      for (const c of pv.cols) { V96.rr(x, gx + c * cell + 2, gy + 2, cell - 4, 8 * cell - 4, 8); x.fillStyle = 'rgba(255,224,51,.34)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ffe033'; x.stroke(); }
      for (const [rr, cc] of sh.cells) bbBlockImg(x, tt.color, gx + (anchor.aC + cc) * cell + 2, gy + (anchor.aR + rr) * cell + 2, cell - 4, cell - 4, 0.62);
    }
    const sz = 26; const sh2 = tt.shape; const ox = G.drag.x - sh2.w * sz / 2, oy = fy - sh2.h * sz / 2;
    x.save(); x.globalAlpha = 0.94; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4;
    for (const [rr, cc] of sh2.cells) bbBlockImg(x, tt.color, ox + cc * sz + 1, oy + rr * sz + 1, sz - 2, sz - 2, 1);
    x.restore();
  }
  // 우주 배경 별
  x.globalAlpha = 0.5; for (let i = 0; i < 18; i++) { const sx = (i * 53 + 20) % 420, sy = (i * 37 + 6) % 600; x.fillStyle = ['#3de0ff', '#ff3d9c', '#ffc83d', '#fff'][i % 4]; x.beginPath(); x.arc(sx, sy, 1.5 + (i % 2), 0, TAU); x.fill(); } x.globalAlpha = 1;
  // 트레이
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) {
    const t = G.tray[i]; const r = tr[i];
    V96.rr(x, r.x, r.y, r.w, r.h, 18); x.fillStyle = G.sel === i ? '#2a5fd0' : '#0d2466'; x.fill(); x.lineWidth = 4; x.strokeStyle = G.sel === i ? '#ffc83d' : '#3de0ff'; x.stroke();
    if (!t) continue;
    const sz = 26; const sh = t.shape;
    const ox = r.cx - sh.w * sz / 2, oy = r.cy - sh.h * sz / 2 - 6;
    for (const [rr, cc] of sh.cells) bbBlockImg(x, t.color, ox + cc * sz + 1, oy + rr * sz + 1, sz - 2, sz - 2, 1);
  }
  // 파티클/플래시
  for (const f of G.flash) { const px = gx + f.c * cell, py = gy + f.r * cell; V96.rr(x, px + 1, py + 1, cell - 2, cell - 2, 8); x.fillStyle = 'rgba(255,255,255,' + clamp(f.t / 0.32, 0, 1) * 0.85 + ')'; x.fill(); }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  x.restore();
}
W.startV96_blockblast = blockStart;
W.blockState = function(){ const G = BB.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, goal: G.cfg.goal, over: G.over, won: G.won, combo: G.combo, lines: G.lines, placed: G.placed, allClear: G.allClearN, sel: G.sel, grid: G.grid.slice(), tray: G.tray.map(t => t ? { w: t.shape.w, h: t.shape.h, cells: t.shape.cells, color: t.color } : null), board: { gx: G.gx, gy: G.gy, cell: G.cell }, trayRects: bbTrayRects(G).map(r => ({ x: Math.round(r.cx), y: Math.round(r.cy) })), drag: G.drag ? { i: G.drag.i, x: +G.drag.x.toFixed(1), y: +G.drag.y.toFixed(1), anchor: (function(){ const t = G.tray[G.drag.i]; if (!t) return null; const a = bbAnchorAt(G, t.shape, G.drag.x, G.drag.y - 40); return a ? [a.aR, a.aC] : null; })() } : null, cell: G.cell, gx: G.gx, gy: G.gy }; };
W.stopV96_blockblast = function(){ if (BB.G) { BB.G.active = false; BB.G._raf && cancelAnimationFrame(BB.G._raf); } };

/* ================================================================ 3) 펫 애로우 이스케이프 */
const AW = { G: null };
const AW_DIRS = [{ id: 'up', dr: -1, dc: 0, ko: '위', c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }, { id: 'right', dr: 0, dc: 1, ko: '오른쪽', c: '#ff8000', l: '#ffc98a', d: '#a84a00' }, { id: 'down', dr: 1, dc: 0, ko: '아래', c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e' }, { id: 'left', dr: 0, dc: -1, ko: '왼쪽', c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c' }];
D.arrowStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const size = n <= 4 ? 5 : n <= 10 ? 6 : n <= 18 ? 7 : 8;
  return { n, size, seed: 9100 + n * 53, par: size * size * 2 };
};
function awGen(size){
  // 역순 구성: 마지막에 놓인(먼저 탈출하는) 블록부터 — 자신의 진행 방향 경로가 비어 있을 때만 배치
  const grid = new Array(size * size).fill(null); const empties = [];
  for (let i = 0; i < size * size; i++) empties.push(i);
  for (let i = empties.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = empties[i]; empties[i] = empties[j]; empties[j] = t; }
  const cells = empties.slice(0, Math.round(size * size * (size <= 6 ? 0.62 : 0.54)));
  const order = [];
  // place in order: empties; for each candidate cell check direction path free among already placed
  const placedSet = new Set();
  for (const idx of cells) {
    const r = (idx / size) | 0, c = idx % size; const dirs = [];
    for (let d = 0; d < 4; d++) {
      const dir = AW_DIRS[d]; let ok = true, rr = r + dir.dr, cc = c + dir.dc;
      while (rr >= 0 && rr < size && cc >= 0 && cc < size) { if (grid[rr * size + cc]) { ok = false; break; } rr += dir.dr; cc += dir.dc; }
      if (ok) dirs.push(d);
    }
    if (!dirs.length) continue;
    const d = dirs[(Math.random() * dirs.length) | 0];
    grid[idx] = { dir: d, hue: (Math.random() * 6) | 0, fly: null }; placedSet.add(idx);
  }
  // 비어버린 칸은 다시 채움(실패 시 두 번 시도)
  if (placedSet.size < Math.round(size * size * 0.4)) return awGen(size);
  return { grid, size, total: placedSet.size };
}
function arrowStart(stage){
  const cfg = D.arrowStage(stage);
  const root = V96.mkHud('arrowHud', '펫 애로우 이스케이프', '화살표 방향이 막혀 있지 않으면 쌩— 탈출!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const gen = awGen(cfg.size);
  const G = AW.G = { id: 'arrow', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, grid: gen.grid, size: gen.size, total: gen.total, left: gen.total, chain: 0, bestChain: 0, taps: 0, misses: 0, flying: [], parts: [], pops: [], shake: null, res: null };
  G.board = { x: (420 - 364) / 2, y: 60, cell: Math.floor(364 / G.size), pad: 6 }; G.board.size = G.board.cell * G.size;
  root.querySelector('.v96-goal').textContent = '/ ' + G.total;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>탭 = 탈출!</b><span class="v96-combo-lbl">연쇄 탈출 콤보를 노려 보세요</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>진행 방향으로 다른 블럭이 없어야 날아가요 · 막혀 있으면 흔들! 길을 먼저 뚫어 주세요</span>';
  RT.active = 'arrow'; RT.onDown = (x, y) => arrowTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('arrow', G, (dt) => arrowStep(dt));
}
function arrowTap(x, y){
  const G = AW.G; if (!G || !G.active || G.over) return;
  const b = G.board; const c = Math.floor((x - b.x) / b.cell), r = Math.floor((y - b.y) / b.cell);
  if (r < 0 || r >= G.size || c < 0 || c >= G.size) return;
  const i = r * G.size + c; const cell = G.grid[i]; if (!cell || cell.fly) return;
  G.taps++;
  const dir = AW_DIRS[cell.dir]; let rr = r + dir.dr, cc = c + dir.dc; let blocked = false;
  while (rr >= 0 && rr < G.size && cc >= 0 && cc < G.size) { if (G.grid[rr * G.size + cc]) { blocked = true; break; } rr += dir.dr; cc += dir.dc; }
  if (blocked) { G.misses++; G.chain = 0; G.shake = { i, t: 0.35 }; V96.sfx('err'); V96.haptic(18); G.pops.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + 10, text: '막혔어!', c: '#ffd0c0', t: 0 }); return; }
  G.grid[i] = null; G.left--; G.chain++; G.bestChain = Math.max(G.bestChain, G.chain);
  const pts = 10 + (G.chain - 1) * 6; G.score += pts;
  G.flying.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + b.cell / 2, dir: cell.dir, hue: cell.hue, t: 0, pts });
  V96.sfx('pop', Math.min(4, G.chain)); V96.haptic(8 + Math.min(12, G.chain * 2));
  for (let k = 0; k < 6; k++) G.parts.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + b.cell / 2, vx: rnd(-90, 90) - dir.dc * 140, vy: rnd(-90, 90) - dir.dr * 140, life: 0.5, max: 0.5, c: dir.c, r: rnd(2, 4) });
  if (G.chain >= 3) { V96.banner(G.root, 'CHAIN ×' + G.chain + '!', G.chain >= 6 ? 'fever' : ''); if (G.chain >= 5) V96.confetti(G.root, 20); }
  if (G.left <= 0) {
    V96.end('arrow', G, { win: true, stage: G.stage, stars: G.misses === 0 ? 3 : G.misses <= 2 ? 2 : 1, coins: 30 + G.stage * 7 + G.bestChain * 4, xp: 18 + G.stage * 3, score: G.score + G.cfg.par, maxCombo: G.bestChain });
  }
}
function arrowStep(dt){
  const G = AW.G; if (!G || !G.active) return; G.t += dt;
  for (const f of G.flying) f.t += dt; G.flying = G.flying.filter(f => f.t < 0.5);
  if (G.shake) G.shake.t -= dt; if (G.shake && G.shake.t <= 0) G.shake = null;
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 0.8);
  arrowDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const tt = '남은 블럭 ' + G.left + (G.chain >= 2 ? ' · 콤보 ×' + G.chain : ''); if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.bestChain >= 2 ? '최고 연쇄 ×' + G.bestChain : '연쇄 탈출 콤보를 노려 보세요'; if (cl.textContent !== ct) cl.textContent = ct;
}
function awArrow(x, cx, cy, sz, dirIdx){
  const dir = AW_DIRS[dirIdx]; x.save(); x.translate(cx, cy); x.rotate(Math.atan2(dir.dr, dir.dc));
  x.fillStyle = '#fff'; x.strokeStyle = P.ink; x.lineWidth = 3; x.lineJoin = 'round';
  const s = sz * 0.3; x.beginPath(); x.moveTo(s, 0); x.lineTo(-s * 0.55, -s * 0.8); x.lineTo(-s * 0.2, 0); x.lineTo(-s * 0.55, s * 0.8); x.closePath(); x.fill(); x.stroke();
  x.restore();
}
function arrowDraw(){
  const G = AW.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  if (!V96.drawBg(x, 'v100/arrow-bg', G.W, G.H, 0.06)) V96.backdrop(x, G.W, G.H, ['#2fd07a', '#0b7a46'], G.t);
  const b = G.board; const cell = b.cell;
  x.save(); if (G.shake) x.translate(Math.sin(G.t * 80) * 6, 0);
  V96.rr(x, b.x - 10, b.y - 10, b.size + 20, b.size + 20, 24); x.fillStyle = '#064a2c'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1a1c20'; x.stroke();
  for (let r = 0; r < G.size; r++) for (let c = 0; c < G.size; c++) {
    const px = b.x + c * cell, py = b.y + r * cell;
    V96.rr(x, px + 2, py + 2, cell - 4, cell - 4, 10); x.fillStyle = ((r + c) % 2 ? '#0f8a52' : '#0c7d49'); x.fill();
    const ce = G.grid[r * G.size + c]; if (!ce) continue;
    const dir = AW_DIRS[ce.dir]; const wob = G.shake && G.shake.i === r * G.size + c ? Math.sin(G.shake.t * 90) * 5 : 0;
    x.save(); x.translate(wob, 0);
    /* v10.0: v100 광택 타일 PNG (arrow-up/right/down/left) */
    if (!V96.mgDraw(x, 'v100/arrow-' + dir.id, px + cell / 2, py + cell / 2, cell - 6, cell - 6, 1)) {
      V96.glossy(x, px + 5, py + 5, cell - 10, cell - 10, 12, dir.c, dir.l, dir.d);
      awArrow(x, px + cell / 2, py + cell / 2, cell * 0.86, ce.dir);
    }
    x.restore();
  }
  for (const f of G.flying) {
    const dir = AW_DIRS[f.dir]; const dist = f.t * 620; const px = f.x + dir.dc * dist, py = f.y + dir.dr * dist; const a = clamp(1 - f.t / 0.5, 0, 1);
    x.globalAlpha = a; x.fillStyle = dir.c; x.beginPath(); x.arc(px, py, cell * 0.32, 0, TAU); x.fill();
    for (let k = 1; k <= 3; k++) { x.globalAlpha = a * (0.4 - k * 0.1); x.beginPath(); x.arc(px - dir.dc * k * 18, py - dir.dr * k * 18, cell * (0.28 - k * 0.05), 0, TAU); x.fill(); }
    x.globalAlpha = a; x.font = '800 20px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('+' + f.pts, px, py - 20); x.fillStyle = '#fff'; x.fillText('+' + f.pts, px, py - 20);
    x.globalAlpha = 1;
  }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.8, 0, 1); x.font = '800 22px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - q.t * 30); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - q.t * 30); x.globalAlpha = 1; }
  x.restore();
}
W.startV96_arrow = arrowStart;
W.arrowState = function(){ const G = AW.G; if (!G) return null; return { active: !!G.active, stage: G.stage, size: G.size, score: G.score, left: G.left, total: G.total, chain: G.chain, bestChain: G.bestChain, taps: G.taps, misses: G.misses, over: G.over, won: G.won, grid: G.grid.map(c => c ? { dir: c.dir } : null), board: G.board }; };
W.stopV96_arrow = function(){ if (AW.G) { AW.G.active = false; AW.G._raf && cancelAnimationFrame(AW.G._raf); } };

/* ================================================================ 4) 펫 포션 소트 */
const PT = { G: null };
const PT_COLORS = [
  { c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e', ko: '딸기' }, { c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8', ko: '소다' }, { c: '#ffc83d', l: '#fff2a8', d: '#b07a00', ko: '레몬' },
  { c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c', ko: '민트' }, { c: '#9c3de8', l: '#d6a8ff', d: '#5a1a94', ko: '포도' }, { c: '#ff8000', l: '#ffc98a', d: '#a84a00', ko: '오렌지' }, { c: '#e8232e', l: '#ff9a9a', d: '#8a0a12', ko: '체리' }
];
D.potionStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const colors = n <= 3 ? 4 : n <= 10 ? 5 : n <= 20 ? 6 : 7;
  const tubes = colors + 2;
  return { n, colors, tubes, cap: 4, moves: 34 + Math.floor((30 - n) / 2), seed: 10100 + n * 61 };
};
function ptGen(colors, tubes, cap){
  for (let attempt = 0; attempt < 60; attempt++) {
    const balls = []; for (let c = 0; c < colors; c++) for (let k = 0; k < cap; k++) balls.push(c);
    for (let i = balls.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = balls[i]; balls[i] = balls[j]; balls[j] = t; }
    const arr = []; for (let t = 0; t < tubes; t++) arr.push(t < colors ? balls.slice(t * cap, (t + 1) * cap) : []);
    // 이미 완성된 관/4개 연속 같은색 방지
    const done = arr.filter(a => a.length === cap && a.every(v => v === a[0])).length;
    if (done > 0) continue;
    if (arr.some(a => a.length >= 3 && a[a.length - 1] === a[a.length - 2] && a[a.length - 2] === a[a.length - 3])) continue;
    return arr;
  }
  const balls = []; for (let c = 0; c < colors; c++) for (let k = 0; k < cap; k++) balls.push(c);
  const arr = []; for (let t = 0; t < tubes; t++) arr.push(t < colors ? balls.slice(t * cap, (t + 1) * cap) : []); return arr;
}
function potionStart(stage){
  const cfg = D.potionStage(stage);
  const root = V96.mkHud('potionHud', '펫 포션 소트', '같은 색 포션끼리 부어 정렬 · 가득 차면 뽕!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = PT.G = { id: 'potionsort', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, tubes: ptGen(cfg.colors, cfg.tubes, cfg.cap), sel: -1, moves: cfg.moves, doneTubes: 0, combo: 0, bestCombo: 0, pops: [], parts: [], cork: [], shakeT: 0, pour: null, splash: null, mascot: null, mascotCheer: 0, res: null };
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.colors;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>① 관 선택 → ② 부을 관 선택!</b><span class="v96-combo-lbl"></span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>같은 색이 위에 있거나 빈 관에만 부을 수 있어요 · 한 관을 같은 색 4개로 채우면 코르크가 뿅!</span>';
  RT.active = 'potionsort'; RT.onDown = (x, y) => potionTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('potionsort', G, (dt) => potionStep(dt));
}
function ptLayout(G){
  /* v10.1(43279): 두 줄 사이 넉넉한 숨(36px) · 알약상자 위에 깔끔히 중앙 정렬 */
  const n = G.cfg.tubes; const perRow = n <= 6 ? 3 : 4; const rows = Math.ceil(n / perRow);
  const cw = 388 / perRow, tw = Math.min(82, cw - 22), th = 146, gapY = 36; const out = [];
  const totalH = rows * th + (rows - 1) * gapY; const y0 = Math.round((560 - totalH) / 2 - 16);
  for (let i = 0; i < n; i++) { const r = (i / perRow) | 0, c = i % perRow; const inRow = Math.min(perRow, n - r * perRow); const rowW = inRow * cw; const x0 = (420 - rowW) / 2; out.push({ x: x0 + c * cw + (cw - tw) / 2, y: y0 + r * (th + gapY), w: tw, h: th, cx: x0 + c * cw + cw / 2 }); }
  return out;
}
function ptTopRun(tube){ if (!tube.length) return 0; const c = tube[tube.length - 1]; let n = 1; for (let i = tube.length - 2; i >= 0; i--) { if (tube[i] === c) n++; else break; } return n; }
function ptComplete(tube, cap){ return tube.length === cap && tube.every(v => v === tube[0]); }
function potionTap(x, y){
  const G = PT.G; if (!G || !G.active || G.over) return;
  if (G.pour) return; /* v10.1: 따르는 중에는 입력 잠금 */
  const L = ptLayout(G); let hit = -1;
  for (let i = 0; i < L.length; i++) if (inRect(x, y, L[i].x - 6, L[i].y - 10, L[i].w + 12, L[i].h + 20)) { hit = i; break; }
  if (hit < 0) return;
  const cap = G.cfg.cap;
  if (G.sel < 0) { const t = G.tubes[hit]; if (!t.length || ptComplete(t, cap)) { V96.sfx('err'); return; } G.sel = hit; V96.sfx('select'); V96.haptic(6); return; }
  if (G.sel === hit) { G.sel = -1; V96.sfx('cancel'); return; }
  const from = G.sel; const a = G.tubes[from], b = G.tubes[hit];
  if (ptComplete(b, cap)) { V96.sfx('err'); G.sel = hit; return; }
  const col = a[a.length - 1]; const run = ptTopRun(a);
  if (b.length && b[b.length - 1] !== col) { V96.sfx('err'); G.shakeT = 0.3; G.shakeIdx = hit; G.sel = hit; V96.haptic(16); return; }
  const space = cap - b.length; const mv = Math.min(run, space);
  if (mv <= 0) { G.sel = hit; return; }
  /* v10.1(42936): 들기 → 이동 → 55° 기울임 → 유리 같은 곡선 줄기 → 물결·기포 → 별 마개 뿅! */
  G.sel = -1;
  G.pour = { from, to: hit, col, mv, t: 0, dur: 0.82, applied: false, dir: L[hit].cx >= L[from].cx ? 1 : -1 };
  V96.sfx('select'); V96.haptic(8);
  try { V96.mgImg('tile-cat'); } catch (e) {}
}
function ptApplyPour(G){
  const P0 = G.pour; if (!P0 || P0.applied) return; P0.applied = true;
  const cap = G.cfg.cap; const a = G.tubes[P0.from], b = G.tubes[P0.to]; if (!a || !b || !a.length) return;
  const col = a[a.length - 1]; const mv = Math.min(P0.mv, ptTopRun(a), cap - b.length);
  for (let k = 0; k < mv; k++) b.push(a.pop());
  G.moves--; G.splash = { i: P0.to, t: 0, col };
  V96.sfx('action:potionPour', mv); V96.haptic(8);
  if (ptComplete(b, cap)) {
    G.doneTubes++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.score += 120 + G.combo * 30;
    const L = ptLayout(G); G.cork.push({ i: P0.to, t: 0, star: true }); V96.sfx('action:cork', G.combo); V96.haptic(20);
    for (let k = 0; k < 18; k++) G.parts.push({ x: L[P0.to].cx, y: L[P0.to].y - 6, vx: rnd(-140, 140), vy: rnd(-260, -60), life: 0.8, max: 0.8, c: PT_COLORS[col % PT_COLORS.length].c, r: rnd(2, 5) });
    try { D.FX.boom({ x: (G.cv.getBoundingClientRect().left + L[P0.to].cx / G.W * G.cv.getBoundingClientRect().width), y: (G.cv.getBoundingClientRect().top + L[P0.to].y / G.H * G.cv.getBoundingClientRect().height), intensity: 1.1, text: 'POP!', color: PT_COLORS[col % PT_COLORS.length].c, sound: false, spread: 0.7 }); } catch (e) {}
    V96.banner(G.root, 'POP! ' + PT_COLORS[col % PT_COLORS.length].ko + ' 완성!', 'fever');
    G.mascotCheer = 1;
  } else { G.combo = 0; }
  const allDone = G.tubes.every(t => !t.length || ptComplete(t, cap));
  if (allDone || G.doneTubes >= G.cfg.colors) {
    G.score += G.moves * 12;
    V96.end('potionsort', G, { win: true, stage: G.stage, stars: G.moves >= G.cfg.moves * 0.45 ? 3 : G.moves >= G.cfg.moves * 0.2 ? 2 : 1, coins: 30 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
    return;
  }
  if (G.moves <= 0) { V96.end('potionsort', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
}
function potionStep(dt){
  const G = PT.G; if (!G || !G.active) return; G.t += dt;
  G.shakeT = Math.max(0, G.shakeT - dt);
  if (G.pour) {
    G.pour.t += dt;
    if (!G.pour.applied && G.pour.t >= 0.44) ptApplyPour(G);
    if (G.pour.t >= G.pour.dur) G.pour = null;
  }
  if (G.splash) { G.splash.t += dt; if (G.splash.t > 0.6) G.splash = null; }
  if (G.mascotCheer > 0) G.mascotCheer = Math.max(0, G.mascotCheer - dt * 1.6);
  for (const c of G.cork) c.t += dt; G.cork = G.cork.filter(c => c.t < 0.9);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  potionDraw();
  const sc = G.root.querySelector('.v96-score'); const v = G.score + G.doneTubes * 100; if (sc.textContent !== String(v)) sc.textContent = v;
  const tag = G.root.querySelector('.v96-tag'); const tt = '이동 ' + G.moves + ' · 완성 ' + G.doneTubes + '/' + G.cfg.colors; if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.pour ? '콸— 따르는 중!' : G.bestCombo >= 2 ? '최고 연속 완성 ×' + G.bestCombo : '같은 색 포션을 모아 보세요'; if (cl.textContent !== ct) cl.textContent = ct;
}
function ptTubePath(x, px, py, w, h, radTop, radBot){
  const rt = Math.min(w / 2, radTop == null ? 10 : radTop), rb = Math.min(w / 2, radBot == null ? w * 0.44 : radBot);
  x.beginPath(); x.moveTo(px + rt, py); x.lineTo(px + w - rt, py); x.quadraticCurveTo(px + w, py, px + w, py + rt);
  x.lineTo(px + w, py + h - rb); x.quadraticCurveTo(px + w, py + h, px + w - rb, py + h);
  x.lineTo(px + rb, py + h); x.quadraticCurveTo(px, py + h, px, py + h - rb); x.lineTo(px, py + rt); x.quadraticCurveTo(px, py, px + rt, py); x.closePath();
}
function ptDrawTube(x, G, i, r, ox, oy, rot, alpha){
  const cap = G.cfg.cap; const tube = G.tubes[i]; const done = ptComplete(tube, cap);
  x.save(); x.globalAlpha = alpha == null ? 1 : alpha;
  x.translate(r.cx + (ox || 0), r.y + r.h + (oy || 0)); x.rotate(rot || 0); x.translate(-r.cx, -(r.y + r.h));
  if (G.sel === i) x.translate(0, -14);
  if (G.shakeT > 0 && G.shakeIdx === i) x.translate(Math.sin(G.t * 90) * 5, 0);
  const gx = r.x + 4, gy = r.y + 8, gw = r.w - 8, gh = r.h - 10;
  /* 바닥 그림자 */
  x.save(); x.globalAlpha *= 0.28; x.fillStyle = '#4A3321'; x.beginPath(); x.ellipse(r.cx + 2, r.y + r.h + 4, r.w * 0.46, 8, 0, 0, TAU); x.fill(); x.restore();
  /* 유리 몸통 (벡터 시험관) */
  ptTubePath(x, gx, gy, gw, gh, 12, gw * 0.46); x.fillStyle = 'rgba(255,255,255,.20)'; x.fill();
  /* 액체 — 유리 내부 클립으로만 */
  x.save(); ptTubePath(x, gx + 2.5, gy + 2.5, gw - 5, gh - 6, 10, (gw - 5) * 0.44); x.clip();
  const topY = gy + 16, baseY = gy + gh - 6, span = baseY - topY, unit = span / cap;
  /* 빈 유리 뒤판 살짝 어둡게 (액체 대비) */
  x.fillStyle = 'rgba(74,51,33,.10)'; x.fillRect(gx, gy, gw, gh);
  for (let k = 0; k < tube.length; k++) {
    const C = PT_COLORS[tube[k] % PT_COLORS.length]; const py = baseY - (k + 1) * unit;
    const lg = x.createLinearGradient(gx, 0, gx + gw, 0); lg.addColorStop(0, C.c); lg.addColorStop(0.42, C.l); lg.addColorStop(0.62, C.c); lg.addColorStop(1, C.c);
    x.fillStyle = lg; x.fillRect(gx, py, gw, unit + 0.8);
    x.fillStyle = 'rgba(255,255,255,.30)'; x.fillRect(gx, py, gw, 2.4);
    x.fillStyle = 'rgba(20,12,40,.22)'; x.fillRect(gx, py + unit - 2, gw, 2.4);
  }
  /* 윗면 물결 (액체가 있으면) */
  if (tube.length) { const C = PT_COLORS[tube[tube.length - 1] % PT_COLORS.length]; const wy = baseY - tube.length * unit; x.save(); x.globalAlpha *= 0.85; x.fillStyle = C.l; x.beginPath(); x.moveTo(gx, wy + 1.5); for (let k = 0; k <= 4; k++) x.quadraticCurveTo(gx + (k + 0.5) * gw / 4, wy + (k % 2 ? -2.6 : 3.4) + Math.sin(G.t * 4.2 + k + i) * 1.2, gx + (k + 1) * gw / 4, wy + 1.5); x.lineTo(gx + gw, wy + 4); x.lineTo(gx, wy + 4); x.closePath(); x.fill(); x.restore(); }
  /* 유리 하이라이트 (클립 안) */
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(gx + gw * 0.26, gy + gh * 0.42, gw * 0.09, gh * 0.30, 0.06, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(gx + gw * 0.78, gy + gh * 0.66, gw * 0.05, gh * 0.18, -0.05, 0, TAU); x.fill();
  x.restore();
  /* 유리 테두리 */
  ptTubePath(x, gx, gy, gw, gh, 12, gw * 0.46); x.lineWidth = 4; x.strokeStyle = done ? '#F3C25A' : 'rgba(74,51,33,.92)'; x.stroke();
  ptTubePath(x, gx + 2.6, gy + 2.6, gw - 5.2, gh - 5.2, 10, (gw - 5.2) * 0.44); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke();
  /* 입구 림 */
  x.fillStyle = done ? '#F3C25A' : '#FFF7E6'; V96.rr(x, r.x - 1, r.y + 2, r.w + 2, 12, 6); x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke();
  /* 코르크 (완성 시 황금 별 코르크) */
  if (done) {
    const cg = x.createLinearGradient(r.cx - 18, 0, r.cx + 18, 0); cg.addColorStop(0, '#F3C25A'); cg.addColorStop(0.5, '#FFE9A0'); cg.addColorStop(1, '#E09A2A');
    V96.rr(x, r.cx - 18, r.y - 14, 36, 20, 7); x.fillStyle = cg; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke();
    x.save(); x.translate(r.cx, r.y - 6); x.rotate(Math.sin(G.t * 3 + i) * 0.2); x.fillStyle = '#FFF7E6'; x.strokeStyle = '#4A3321'; x.lineWidth = 2.2; x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 3.2 : 7.5; const a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke(); x.restore();
  } else {
    V96.rr(x, r.cx - 13, r.y - 6, 26, 12, 4); x.fillStyle = '#C98A4B'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#4A3321'; x.stroke();
  }
  if (done) { const pu = 0.5 + 0.5 * Math.sin(G.t * 6 + i); x.save(); x.globalAlpha = 0.5 + 0.4 * pu; x.lineWidth = 3; x.strokeStyle = '#FFE14A'; ptTubePath(x, gx - 4, gy - 4, gw + 8, gh + 8, 14, gw * 0.48); x.stroke(); x.restore(); }
  if (G.sel === i) { x.font = "700 14px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#4A3321'; x.strokeText('선택!', r.cx, r.y + r.h + 22); x.fillStyle = '#FFE14A'; x.fillText('선택!', r.cx, r.y + r.h + 22); }
  x.restore();
}
function potionDraw(){
  const G = PT.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */
  /* v10.2: 배경은 .v96-screen 풀블리드 CSS 아트(potion-bg) — 캔버스는 투명하게 게임 요소만 그림 */
  const L = ptLayout(G); const cap = G.cfg.cap; const pour = G.pour;
  for (let i = 0; i < L.length; i++) {
    if (pour && i === pour.from) continue; /* 따르는 관은 따로 그림 */
    ptDrawTube(x, G, i, L[i], 0, 0, 0, 1);
  }
  /* ==== v10.1: 붓기 애니메이션 (들기 → 이동 → 55° 기울임 → 곡선 줄기 + 물결·기포) ==== */
  if (pour) {
    const r0 = L[pour.from], r1 = L[pour.to]; const t = pour.t;
    /* 스테이지별 목표 위치 */
    const hovX = r1.cx - pour.dir * 112, hovY = r1.y - 118;
    let px, py, rot;
    if (t < 0.2) { const u = clamp(t / 0.2, 0, 1), e = 1 - Math.pow(1 - u, 3); px = r0.cx + (hovX - r0.cx) * e; py = r0.y + (hovY - r0.y) * e - Math.sin(u * Math.PI) * 22; rot = pour.dir * 0.10 * e; }
    else if (t < 0.32) { const u = (t - 0.2) / 0.12; px = hovX; py = hovY - Math.sin(u * Math.PI) * 6; rot = 0; }
    else if (t < 0.66) { const u = clamp((t - 0.32) / 0.12, 0, 1), e = u * u * (3 - 2 * u); px = hovX; py = hovY; rot = pour.dir * 0.96 * e; }
    else { const u = clamp((t - 0.66) / 0.16, 0, 1), e = 1 - Math.pow(1 - u, 2); px = hovX + (r0.cx - hovX) * e; py = hovY + (r0.y - hovY) * e - Math.sin(u * Math.PI) * 18; rot = pour.dir * 0.96 * (1 - e); }
    /* 곡선 줄기 (0.40 ~ 0.70) */
    if (t >= 0.40 && t <= 0.70) {
      const C = PT_COLORS[pour.col % PT_COLORS.length]; const su = clamp((t - 0.40) / 0.06, 0, 1), eu = clamp((0.70 - t) / 0.06, 0, 1); const flow = Math.min(su, eu);
      const mouthX = r1.cx + pour.dir * 4, mouthY = r1.y - 54; /* 기울어진 관 입구에서 곧게 떨어지는 줄기 */
      const tx = r1.cx, ty = r1.y + 12;
      const cpx = r1.cx + pour.dir * 10, cpy = r1.y - 24;
      x.save(); x.globalAlpha = flow; x.lineCap = 'round';
      x.lineWidth = 16 + Math.sin(G.t * 40) * 1.5; x.strokeStyle = 'rgba(20,12,40,.55)';
      x.beginPath(); x.moveTo(mouthX, mouthY); x.quadraticCurveTo(cpx, cpy, tx, ty); x.stroke();
      x.lineWidth = 13 + Math.sin(G.t * 40) * 1.5; x.strokeStyle = C.c; x.beginPath(); x.moveTo(mouthX, mouthY); x.quadraticCurveTo(cpx, cpy, tx, ty); x.stroke();
      x.lineWidth = 4.5; x.strokeStyle = C.l; x.globalAlpha = flow * 0.85; x.beginPath(); x.moveTo(mouthX - 3, mouthY); x.quadraticCurveTo(cpx - 3, cpy, tx - 2, ty - 2); x.stroke();
      /* 떨어지는 방울 + 기포 */
      for (let k = 0; k < 4; k++) { const du = ((G.t * 2.2 + k * 0.25) % 1); const dx2 = mouthX + (tx - mouthX) * du, dy2 = mouthY + (ty - mouthY) * du - Math.sin(du * Math.PI) * 8; x.globalAlpha = flow * (1 - du * 0.4); x.fillStyle = k % 2 ? C.l : '#fff'; x.beginPath(); x.arc(dx2 + Math.sin(G.t * 20 + k) * 3, dy2, 2.4 + (k % 2), 0, TAU); x.fill(); }
      x.restore();
    }
    /* 물결 + 기포 (대상 관 안) */
    const su2 = G.splash ? clamp(G.splash.t / 0.55, 0, 1) : 0;
    if (t >= 0.44 && t <= 0.72 || (G.splash && G.splash.t < 0.55)) {
      const C = PT_COLORS[pour.col % PT_COLORS.length]; const wy = r1.y + r1.h * 0.5 + 10;
      x.save(); x.globalAlpha = 0.75;
      for (let k = 0; k < 3; k++) { const u = ((G.t * 2.6 + k * 0.33) % 1); x.globalAlpha = (1 - u) * 0.7; x.strokeStyle = C.l; x.lineWidth = 2.6; x.beginPath(); x.ellipse(r1.cx, wy + k * 8, 14 + u * 14, 5 + u * 4, 0, 0, TAU); x.stroke(); }
      for (let k = 0; k < 5; k++) { const bu = ((G.t * 1.8 + k * 0.21) % 1); x.globalAlpha = (1 - bu) * 0.85; x.fillStyle = k % 2 ? '#fff' : C.l; x.beginPath(); x.arc(r1.cx + Math.sin(G.t * 9 + k * 2) * 12, wy + 6 - bu * 44, 2 + bu * 3, 0, TAU); x.fill(); }
      x.restore();
    }
    ptDrawTube(x, G, pour.from, r0, px - r0.cx, py - r0.y, rot, 1);
  }
  /* ==== v10.1: 코르크 별 마개 뿅! ==== */
  for (const c of G.cork) { const r = L[c.i]; const a = clamp(1 - c.t / 0.9, 0, 1); for (let k = 0; k < 8; k++) { const ang = k / 8 * TAU; const d = 20 + c.t * 120; x.globalAlpha = a; V96.rr(x, r.cx + Math.cos(ang) * d - 5, r.y - 20 + Math.sin(ang) * d - 5 + c.t * c.t * 200, 10, 10, 3); x.fillStyle = ['#ffe14a', '#ff3d9c', '#3de0ff', '#fff'][k % 4]; x.fill(); } x.globalAlpha = 1;
    /* 황금 별 코르크 팝 */
    const sy = r.y - 10 - c.t * 70 + c.t * c.t * 90; x.save(); x.globalAlpha = clamp(1 - c.t / 0.9, 0, 1); x.translate(r.cx, sy); x.rotate(c.t * 5); x.fillStyle = '#FFE14A'; x.strokeStyle = P.ink; x.lineWidth = 3; x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 7 : 16; const ang = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.closePath(); x.fill(); x.stroke(); x.restore(); }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  /* ==== v10.4: 연금술사 고양이 마스코트 — 실제 스프라이트(tile-cat.png) + 드롭섀도 + 숨쉬기/통통 바운스 (도형 땜빵 제거) ==== */
  try {
    const bob = Math.sin(G.t * 2.6) * 3.5;
    const cheer = G.mascotCheer > 0 ? Math.abs(Math.sin(G.t * 14)) * 16 * G.mascotCheer : 0;
    const mx = 352, my = 512 + bob - cheer;
    x.save();
    x.globalAlpha = 0.30; x.fillStyle = '#1A0F2E'; x.beginPath(); x.ellipse(mx, 543, 28 - bob * 0.8, 6.5, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.shadowColor = 'rgba(20,10,40,.55)'; x.shadowBlur = 10; x.shadowOffsetY = 5;
    V96.mgDraw(x, 'tile-cat', mx, my, 80, 68, 1);
    x.restore();
    if (G.pour || G.mascotCheer > 0.05) {
      const txt = G.pour ? '콸~' : '짠!'; const bx = mx + 4, by = my - 44;
      x.save(); x.font = "700 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      const tw = x.measureText(txt).width + 16;
      V96.rr(x, bx - tw / 2, by - 10, tw, 20, 10); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#4A3321'; x.stroke();
      x.fillStyle = '#4A3321'; x.fillText(txt, bx, by + 0.5); x.restore();
    }
  } catch (e) {}
}
W.startV96_potionsort = potionStart;
W.potionState = function(){ const G = PT.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, moves: G.moves, colors: G.cfg.colors, cap: G.cfg.cap, sel: G.sel, done: G.doneTubes, over: G.over, won: G.won, tubes: G.tubes.map(t => t.slice()), centers: ptLayout(G).map(r => ({ x: Math.round(r.cx), y: Math.round(r.y + r.h / 2) })) }; };
W.stopV96_potionsort = function(){ if (PT.G) { PT.G.active = false; PT.G._raf && cancelAnimationFrame(PT.G._raf); } };


/* -------- API: 논리 좌표 탭/드래그 (테스트 · 접근성) -------- */
Object.assign(V96.api, {
  v96Tap(x, y){
    const cv = v96ActiveCanvas(); if (!cv) return false;
    const r = cv.getBoundingClientRect(); const cx = r.left + x / (cv._lw || 420) * r.width, cy = r.top + y / (cv._lh || 560) * r.height;
    try { cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true })); cv.dispatchEvent(new PointerEvent('pointerup', { clientX: cx, clientY: cy, bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true })); } catch (e) { return false; }
    return true;
  },
  v96Drag(x0, y0, x1, y1){
    const cv = v96ActiveCanvas(); if (!cv) return false;
    const r = cv.getBoundingClientRect(); const P = (x, y) => ({ clientX: r.left + x / (cv._lw || 420) * r.width, clientY: r.top + y / (cv._lh || 560) * r.height });
    try {
      cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign(P(x0, y0), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
      for (let i = 1; i <= 6; i++) cv.dispatchEvent(new PointerEvent('pointermove', Object.assign(P(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
      cv.dispatchEvent(new PointerEvent('pointerup', Object.assign(P(x1, y1), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
    } catch (e) { return false; }
    return true;
  }
});


Object.assign(V96.api, {
  v96Finish(res){ const G = RT.G; if (!G || !G.active) return false; G._forceEnd = res || { win: true, stars: 3 }; return true; },
  v96Active(){ return RT.active; }
});

/* -------- 스톱퍼 & 업데이트 훅 등록 (v96-core 가 W.arcadeStart 를 감싸므로 여기서는 개별 stop 만 노출) -------- */
W.v96StopA = function(){ ['bungeo', 'blockblast', 'arrow', 'potionsort'].forEach(id => { const f = W['stopV96_' + id]; if (f) try { f(); } catch (e) {} }); };
V96.stoppers = (V96.stoppers || []).concat(['bungeo', 'blockblast', 'arrow', 'potionsort']);

})(window.CPL);

;

/* ─── [6/15] petland-v96-games-b.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 신규 미니게임 B
   5) 펫 헬릭스 점프  6) 펫 정리 하우스  7) 타일 트리오! */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const P = V96.palette;
const RT = V96.rt;
function inRect(px, py, x, y, w, h){ return px >= x && px <= x + w && py >= y && py <= y + h; }

/* ================================================================ 5) 펫 헬릭스 점프 */
const HX = { G: null };
D.helixStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const layers = 12 + Math.min(10, Math.floor(n / 3));
  return { n, layers, target: layers, time: 42, speed: 0.28 + Math.min(0.45, n * 0.015), seed: 11100 + n * 71 };
};
function helixStart(stage){
  const cfg = D.helixStage(stage);
  const root = V96.mkHud('helixHud', '펫 헬릭스 점프', '좌우로 드래그해 타워를 돌리고 틈새로 쿵—!', '');
  const W_ = 420, H_ = 518;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = HX.G = { id: 'helix', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, rot: 0, rotV: 0, floorPx: 70, floors: [], depth: 0, passed: 0, chain: 0, bestChain: 0, slam: 0, feverT: 0, dragging: false, lastX: 0, ball: { off: 0, vy: 0, fall: 0 }, parts: [], pops: [], shards: [], res: null };
  for (let i = 0; i < cfg.layers; i++) G.floors.push({ gap: Math.random() * TAU, y: 120 + i * G.floorPx, passed: false, hue: i % 5, hit: 0 });
  if (G.floors[0]) G.floors[0].gap = 0; // 첫 층은 정면 틈새 → 시작 즉시 한 번은 통과 (튜토리얼 감각)
  G.camY = 0; // world scroll
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.layers + '층';
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>드래그로 타워 회전!</b><span class="v96-combo-lbl">틈새에 공을 맞추면 쿵— 통과!</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>3층 연속 통과 = FIRE SLAM 피버! 빨간 막힌 층에 3번 튕기면 추락!</span>';
  RT.active = 'helix'; RT.onDown = (x, y) => { G.dragging = true; G.lastX = x; G.tapSide = x < 210 ? -1 : 1; }; RT.onMove = (x, y) => { if (!G.dragging) return; G.rot += (x - G.lastX) * 0.02; G.lastX = x; }; RT.onUp = (x, y) => { G.dragging = false; };
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('helix', G, (dt) => helixStep(dt));
}
function helixFloorScreenY(G, f){ return f.y - G.ball.fall; }
function helixStep(dt){
  const G = HX.G; if (!G || !G.active) return;
  if (!G.over) {
    G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('helix', G, { win: G.passed >= Math.ceil(G.cfg.layers * 0.8), stage: G.stage, stars: G.passed >= G.cfg.layers ? 3 : G.passed >= Math.ceil(G.cfg.layers * 0.8) ? 2 : 1, coins: 28 + G.stage * 7 + G.passed * 3, xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestChain }); }
    if (!G.dragging) G.rot += G.cfg.speed * dt * 0.55;
    if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) V96.fever(G.root, false); }
    // 공 낙하
    G.ball.vy += 980 * dt; G.ball.fall += G.ball.vy * dt;
    const cx = 210, R = 132, gapHalf = 34;
    const ballScreen = 150;
    for (let i = 0; i < G.floors.length; i++) {
      const f = G.floors[i]; if (f.passed) continue;
      const fy = helixFloorScreenY(G, f);
      // 공이 층 높이를 지나가는 순간
      if (G.ball.fall + ballScreen >= fy && G.ball.fall + ballScreen - G.ball.vy * dt < fy + 30) {
        if (fy < ballScreen - 80) continue;
        const gx = cx + Math.sin(f.gap + G.rot) * R;
        if (Math.abs(gx - cx) <= gapHalf + 10) {
          f.passed = true; f.bounceN = 0; G.passed++; G.chain++; G.bestChain = Math.max(G.bestChain, G.chain);
          const mult = G.feverT > 0 ? 2 : 1; const pts = (20 + G.chain * 6) * mult; G.score += pts;
          G.pops.push({ x: cx, y: ballScreen, text: '+' + pts, c: '#fff7a0', t: 0 });
          V96.sfx(G.chain>=3?'action:helixSlam':'action:helixPass', G.chain); V96.haptic(8);
          if (G.chain >= 3) {
            G.slam = 1; G.feverT = Math.max(G.feverT, 4.5); G.score += 40 * mult;
            for (let k = 0; k < 16; k++) G.parts.push({ x: cx + rnd(-30, 30), y: ballScreen + rnd(-10, 20), vx: rnd(-140, 140), vy: rnd(-220, -40), life: 0.6, max: 0.6, c: ['#ff8000', '#ffc83d', '#ff3d9c'][k % 3], r: rnd(3, 6) });
            /* v10.1: FIRE SLAM — 부서져 날아가는 쐐기 조각들 */
            for (let k = 0; k < 16; k++) { const sa = k / 16 * TAU; G.shards.push({ x: cx + Math.cos(sa) * 98, y: ballScreen + Math.sin(sa) * 16, vx: Math.cos(sa) * rnd(130, 280), vy: rnd(-300, -70), rot: sa, vr: rnd(-9, 9), s: rnd(12, 24), c: HX_COL[G.floors[Math.max(0, k % G.floors.length)].hue], life: 0.9, max: 0.9 }); }
            V96.fever(G.root, true, 'FIRE SLAM! 3층 연속 통과 ×2'); G.chain = 0;
          }
          if (G.passed >= G.cfg.layers) { V96.end('helix', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: 32 + G.stage * 7 + G.bestChain * 4, xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestChain }); return; }
        } else {
          // 막힌 층 → 튕김 (콤보 리셋 · 같은 층에 계속 막히면 10번 후 추락)
          G.ball.vy = -560; G.chain = 0; f.hit = 0.45; f.bounceN = (f.bounceN || 0) + 1; G.bounces = (G.bounces || 0) + 1;
          V96.sfx('err'); V96.haptic(16);
          if (f.bounceN >= 10) { V96.end('helix', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestChain }); return; }
        }
      }
    }
  }
  G.slam = Math.max(0, G.slam - dt * 2);
  for (const f of G.floors) f.hit = Math.max(0, f.hit - dt);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < 0.7);
  for (const sh of G.shards) { sh.life -= dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 520 * dt; sh.rot += sh.vr * dt; } G.shards = G.shards.filter(sh => sh.life > 0);
  helixDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · ' + G.passed + '층' + (G.feverT > 0 ? ' · FEVER ×2' : ''); if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.chain >= 1 ? '연속 통과 ×' + G.chain + '!' : '틈새에 공을 맞춰 통과!'; if (cl.textContent !== ct) cl.textContent = ct;
}
const HX_COL = ['#3de0ff', '#ffc83d', '#ff3d9c', '#3ddf5a', '#ff8000'];
function helixDraw(){
  const G = HX.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 배경 제거 후 매 프레임 잔상 없이 지움 */
  /* v10.0: 3D 원근 타원 도넛 디스크 · 음영 기둥 · 빨간 위험 쐐기 · 광택 공 + 페인트 스플래터 + helix-bg.jpg */
  /* v10.2: 배경은 .v96-screen 풀블리드 CSS 아트(helix-bg) — 캔버스는 투명하게 게임 요소만 그림 */
  const cx = 210, R = 132, ballScreen = 150, ryK = 0.30, thick = 22;
  // 기둥 (원통 음영)
  const px0 = cx - 30, px1 = cx + 30;
  const pg = x.createLinearGradient(px0, 0, px1, 0);
  pg.addColorStop(0, '#1c1040'); pg.addColorStop(0.28, '#4a2a9a'); pg.addColorStop(0.5, '#8a6ae8'); pg.addColorStop(0.72, '#4a2a9a'); pg.addColorStop(1, '#1c1040');
  x.fillStyle = pg; x.fillRect(px0, 0, px1 - px0, G.H);
  // 기둥 하이라이트 띠 + 링 장식
  x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(px0 + 10, 0, 5, G.H);
  for (let sy = ((G.ball.fall * 0.55) % 90 + 90) % 90 - 90; sy < G.H; sy += 90) { x.fillStyle = 'rgba(20,10,50,.35)'; x.fillRect(px0, sy, px1 - px0, 5); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(px0, sy + 5, px1 - px0, 2); }
  const rows = G.floors.map((f, i) => ({ f, i, sy: helixFloorScreenY(G, f) })).filter(o => o.sy > -70 && o.sy < G.H + 70).sort((a, b) => a.sy - b.sy);
  /* v10.1(43308): 꽉 찬 두께감 있는 3D 파이 쐐기 디스크 — 위험 쐐기(코랄빛 발광) · 또렷한 낙하 틈새 */
  const RIN = 30; /* 기둥 반지름 */
  const drawDisc = (o, front) => {
    const f = o.f, sy = o.sy; const isRed = f.hue === 4;
    const col = f.passed ? '#7b749c' : HX_COL[f.hue];
    const gapA = f.gap + G.rot;
    const gapHalf = 0.34;
    x.save(); if (f.hit > 0) x.translate(Math.sin(G.t * 90) * 5 * f.hit, 0);
    const segs = (a0, a1) => {
      const out = []; let s0 = a0, s1 = a1;
      for (let k = -2; k <= 2; k++) {
        const g0 = gapA - gapHalf + k * TAU, g1 = gapA + gapHalf + k * TAU;
        if (g1 <= s0 || g0 >= s1) continue;
        if (g0 > s0) out.push([s0, Math.min(s1, g0)]);
        s0 = Math.max(s0, g1);
      }
      if (s0 < s1) out.push([s0, s1]);
      return out;
    };
    const wedge = (yo, fillOrCol, a0, a1) => {
      x.beginPath();
      x.ellipse(cx, sy + yo, R, R * ryK, 0, a0, a1);
      x.ellipse(cx, sy + yo, RIN, RIN * ryK, 0, a1, a0, true);
      x.closePath();
      if (fillOrCol instanceof CanvasGradient) x.fillStyle = fillOrCol; else x.fillStyle = fillOrCol;
      x.fill();
    };
    const halfs = front ? [[0, Math.PI]] : [[Math.PI, TAU]];
    const thickPx = front ? 15 : 8;
    const sideCol = f.passed ? '#2f2a4c' : isRed ? '#7a1612' : 'rgba(20,12,48,.82)';
    for (const [a0, a1] of halfs) {
      for (const [b0, b1] of segs(a0, a1)) {
        if (b1 - b0 < 0.02) continue;
        /* 1) 옆면 두께 (아래로 밀어 그린 단면) */
        wedge(thickPx, sideCol, b0, b1);
        wedge(thickPx * 0.55, f.passed ? '#464064' : isRed ? '#b62a20' : 'rgba(44,28,96,.92)', b0, b1);
        /* 2) 윗면 — 그라디언트 광택 */
        const tg = x.createLinearGradient(cx, sy - R * ryK, cx, sy + R * ryK);
        tg.addColorStop(0, col); tg.addColorStop(0.45, col); tg.addColorStop(1, 'rgba(20,10,50,.42)');
        wedge(0, col, b0, b1);
        wedge(0, tg, b0, b1);
        /* 3) 윗면 왼쪽 하이라이트 반사 */
        x.save(); x.globalAlpha = front ? 0.42 : 0.18;
        const hl = x.createLinearGradient(cx - R, 0, cx + R, 0); hl.addColorStop(0, 'rgba(255,255,255,.9)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(255,255,255,.25)');
        wedge(0, hl, b0, b1); x.restore();
        /* 4) 베벨 테두리 — 바깥 호 밝게 · 안쪽 어둡게 · 쐐기 양끝 라인 */
        x.beginPath(); x.ellipse(cx, sy, R, R * ryK, 0, b0, b1); x.lineWidth = 3.2; x.strokeStyle = isRed && !f.passed ? 'rgba(255,140,120,.95)' : 'rgba(255,255,255,.78)'; x.stroke();
        x.beginPath(); x.ellipse(cx, sy, RIN, RIN * ryK, 0, b0, b1); x.lineWidth = 2.6; x.strokeStyle = 'rgba(24,14,52,.6)'; x.stroke();
        const pt = (a, r) => [cx + Math.cos(a) * r, sy + Math.sin(a) * r * ryK];
        for (const bb of [b0, b1]) { const pA = pt(bb, RIN), pB = pt(bb, R); x.beginPath(); x.moveTo(pA[0], pA[1]); x.lineTo(pB[0], pB[1]); x.lineWidth = 3; x.strokeStyle = 'rgba(24,14,52,.55)'; x.stroke(); }
        /* 5) 위험 쐐기(코랄빛 발광) — 막힌 곳은 붉게 빛나며 "여긴 통과 불가" 표시 */
        if (!f.passed && (isRed || front)) {
          const pu = 0.55 + 0.35 * Math.sin(G.t * 7 + o.i);
          x.save(); x.globalAlpha = pu * (isRed ? 0.95 : 0.4); x.strokeStyle = '#FF5A4A'; x.lineWidth = 5; x.shadowColor = '#FF4A3A'; x.shadowBlur = 14;
          x.beginPath(); x.ellipse(cx, sy, R - 3, R * ryK - 2, 0, b0 + 0.03, b1 - 0.03); x.stroke(); x.restore();
        }
      }
    }
    /* 틈새 글로우 (앞쪽) */
    if (front && !f.passed) { const gx = cx + Math.cos(gapA) * R, gy = sy + Math.sin(gapA) * R * ryK; const gg = x.createRadialGradient(gx, gy, 2, gx, gy, 46); gg.addColorStop(0, 'rgba(255,255,255,.7)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.beginPath(); x.arc(gx, gy, 46, 0, TAU); x.fill(); }
    x.restore();
  };
  // 뒤쪽 반원 먼저(위→아래) → 앞쪽 반원(아래→위)
  for (const o of rows) drawDisc(o, false);
  for (const o of rows.slice().reverse()) drawDisc(o, true);
  // 통과 스플래터 데칼
  for (const o of rows) { const f = o.f; if (!f.passed) continue; const gx = cx + Math.cos(f.gap + G.rot) * R, gy = o.sy + Math.sin(f.gap + G.rot) * R * ryK; x.save(); x.globalAlpha = 0.8; for (let k = 0; k < 6; k++) { const a = k * 1.15 + o.i * 0.7; x.fillStyle = [HX_COL[f.hue], '#fff3b0', '#ff9ed0'][k % 3]; x.beginPath(); x.ellipse(gx + Math.cos(a) * (7 + k * 4.5), gy + Math.sin(a) * (3.5 + k * 2.2), 8 - k * 0.9, 4.5 - k * 0.4, a, 0, TAU); x.fill(); } x.restore(); }
  /* v10.1: FIRE SLAM 쐐기 파편 (부서진 조각이 튀어 오르며 회전) */
  for (const sh of G.shards) { const a = clamp(sh.life / sh.max, 0, 1); x.save(); x.globalAlpha = a; x.translate(sh.x, sh.y); x.rotate(sh.rot); x.fillStyle = sh.c; x.strokeStyle = 'rgba(24,14,52,.7)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-sh.s, sh.s * 0.4); x.lineTo(sh.s, sh.s * 0.25); x.lineTo(-sh.s * 0.2, -sh.s * 0.55); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  // 공 (광택 팡팡 펫 오브) — 3D 구체 음영
  const bs = ballScreen;
  x.save();
  if (G.feverT > 0) { for (let k = 1; k <= 4; k++) { x.globalAlpha = 0.32 - k * 0.06; x.fillStyle = '#ff8000'; x.beginPath(); x.arc(cx, bs - k * 20, 28 - k * 4, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  /* v10.1: 밋밋한 노란 웃음 공 → 광택 팡팡 펫(수박게임 꿀벌/병아리 오브) + 스쿼시-바운스 */
  const _orbIm = V96.mgImg(G.feverT > 0 ? 'suika-5' : 'suika-1');
  const sqz = clamp(1 - Math.abs(G.ball.vy || 0) / 2600, 0.80, 1.06);
  const wobble = Math.sin(G.t * 5) * 0.06; const tilt = clamp((G.rotV || 0) * 0.05, -0.3, 0.3);
  if (_orbIm && _orbIm.complete && _orbIm.naturalWidth) {
    x.save(); x.translate(cx, bs); x.rotate(wobble + tilt);
    x.beginPath(); x.ellipse(0, 30, 22, 6, 0, 0, TAU); x.fillStyle = 'rgba(20,10,40,.35)'; x.fill();
    x.scale(1 / sqz, sqz * 1.0 + 0.02); x.drawImage(_orbIm, -38, -38, 76, 76); x.restore();
    // 통통 튄 뒤 잔상 스파클
    if (Math.abs(G.ball.vy || 0) > 420 && Math.random() < 0.5) G.parts.push({ x: cx + rnd(-24, 24), y: bs + rnd(8, 26), vx: rnd(-30, 30), vy: rnd(-20, 20), life: 0.3, max: 0.3, c: '#fff3b0', r: 3 });
  } else {
    const bg2 = x.createRadialGradient(cx - 12, bs - 14, 4, cx, bs, 32);
    bg2.addColorStop(0, '#fffbe0'); bg2.addColorStop(0.35, G.feverT > 0 ? '#ffb03a' : '#ffe14a'); bg2.addColorStop(1, G.feverT > 0 ? '#a84a00' : '#b07a00');
    x.beginPath(); x.arc(cx, bs, 29, 0, TAU); x.fillStyle = bg2; x.fill(); x.lineWidth = 4; x.strokeStyle = P.ink; x.stroke();
    x.fillStyle = P.ink; x.beginPath(); x.arc(cx - 10, bs - 3, 5, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + 10, bs - 3, 5, 0, TAU); x.fill();
    x.strokeStyle = P.ink; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(cx, bs + 5, 9, 0.15, Math.PI - 0.15); x.stroke();
  }
  x.restore();
  // 파티클 · 팝
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.7, 0, 1); x.font = '800 24px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - 40 - q.t * 50); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - 40 - q.t * 50); x.globalAlpha = 1; }
  x.globalAlpha = 0.85; x.font = '800 20px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('◀ 드래그 ▶', cx, G.H - 18); x.fillStyle = '#fff'; x.fillText('◀ 드래그 ▶', cx, G.H - 18); x.globalAlpha = 1;
}
W.startV96_helix = helixStart;
W.helixState = function(){ const G = HX.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, time: +G.time.toFixed(1), passed: G.passed, layers: G.cfg.layers, rot: +G.rot.toFixed(2), chain: G.chain, bestChain: G.bestChain, feverT: +G.feverT.toFixed(1), over: G.over, won: G.won, ballFall: +G.ball.fall.toFixed(1), floors: G.floors.map(f => ({ passed: f.passed, y: f.y, gap: +f.gap.toFixed(2) })) }; };
W.stopV96_helix = function(){ if (HX.G) { HX.G.active = false; HX.G._raf && cancelAnimationFrame(HX.G._raf); } };

/* ================================================================ 6) 펫 정리 하우스 */
const TD = { G: null };
const TD_CATS = [
  { id: 'toy',   ko: '장난감', color: '#ff3d9c', light: '#ffa8d0', dark: '#a8135e', icon: 'toy' },
  { id: 'snack', ko: '간식',   color: '#ff8000', light: '#ffc98a', dark: '#a84a00', icon: 'cookie' },
  { id: 'cloth', ko: '양말',   color: '#3de0ff', light: '#c0f6ff', dark: '#0e88a8', icon: 'sock' }
];
D.tidyStage = function(n){
  /* v10.1(43322): 100% 풀 수 있는 3개 세트 생성 — Stage1 6세트=18개 · Stage2 8세트=24개 · Stage3+ 10세트=30개 */
  /* v10.8(#45163): 2~3층 겹침 쌓기 도입 — 스테이지1은 1~2층, 2부터 2~3층 */
  n = clamp(Math.round(n || 1), 1, 30);
  const sets = n <= 1 ? 6 : n <= 2 ? 8 : 10;
  return { n, sets, need: sets, cats: sets, total: sets * 3, time: 60 + Math.max(0, 20 - n), seed: 12100 + n * 83, trayMax: 7, stackDepth: n <= 1 ? 2 : 3, stacked: true };
};
function tidyStart(stage){
  const cfg = D.tidyStage(stage);
  try { V96.bgImg('tidy-bg'); } catch (e) {}
  const root = V96.mkHud('tidyHud', '펫 정리 하우스', '똑같은 물건 3개를 트레이에 모아 팡!', '');
  const W_ = 420, H_ = 518;
  const cv = V96.mountCanvas(root, W_, H_);
  /* v10.1(43322): 100% 풀림 보장 — K개 서로 다른 소품을 뽑아 각각 "정확히 3개"씩만 생성 */
  const allSpr = [].concat.apply([], TD_POOL);
  let _sd = (cfg.seed | 0) || 1; const rndS = () => { _sd = (_sd * 1103515245 + 12345) & 0x7fffffff; return _sd / 0x7fffffff; };
  const idxs = allSpr.map((_, i) => i); const chosen = [];
  while (chosen.length < cfg.sets && idxs.length) { chosen.push(idxs.splice((rndS() * idxs.length) | 0, 1)[0]); }
  const items = []; chosen.forEach((si) => { const spr = allSpr[si]; const cat = Math.max(0, TD_POOL.findIndex(pl => pl.indexOf(spr) >= 0)); for (let k = 0; k < 3; k++) items.push({ spr, cat: cat < 0 ? 0 : cat }); });
  for (let i = items.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = items[i]; items[i] = items[j]; items[j] = t; }
  /* 생성 검증: 모든 스프라이트 개수가 3의 배수(정확히 3) */
  const _cnt = {}; items.forEach(it => { _cnt[it.spr] = (_cnt[it.spr] | 0) + 1; });
  const _triCheck = Object.keys(_cnt).every(k2 => _cnt[k2] % 3 === 0 && _cnt[k2] === 3);
  const G = TD.G = { id: 'tidy', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, items: [], tray: [], boxes: [0, 0, 0], setsDone: 0, triCheck: _triCheck, sets: cfg.sets, flies: [], trails: [], pops: [], parts: [], trayMax: cfg.trayMax, helpLeft: 3, res: null, raiseSlots: [], raiseFree: 1, raiseCost: 24, raiseUsed: 0, layered: true, maxLayer: 0, raiseT: 0 };
  /* v10.8(#45163): 2~3층 겹침 쌓기 — 물건을 더미(스택)로 놓는다. 위에 놓인 것을 먼저 치워야 아래 물건이 열린다(어둡게 딤 + 잠금) */
  {
    const rest = items.slice(); const piles = [];
    while (rest.length) {
      let sz = 1; const r3 = Math.random();
      if (rest.length >= 3 && cfg.stackDepth >= 3 && r3 < 0.52) sz = 3;
      else if (rest.length >= 2 && r3 < 0.86) sz = 2;
      piles.push(rest.splice(0, sz));
    }
    const placed = [];
    for (const pile of piles) {
      let px, py, tries = 0;
      do { px = rnd(74, 322); py = rnd(322, 412); tries++; } while (tries < 60 && placed.some(q => Math.hypot(q.x - px, q.y - py) < 58));
      placed.push({ x: px, y: py });
      const k = pile.length;
      for (let j = 0; j < k; j++) {
        const layer = k - 1 - j; /* 0 = 맨 위(바로 집기 가능) · 위로 갈수록 숫자 작아짐 */
        G.items.push({ id: G.items.length, cat: pile[j].cat, spr: pile[j].spr, x: px + j * 5.5, y: py + j * 6.5, r: 19.5, rot: rnd(-0.4, 0.4), wob: Math.random() * 6, gone: false, layer: layer, free: layer === 0, shakeT: 0 });
        if (layer > G.maxLayer) G.maxLayer = layer;
      }
    }
    tidyRecomputeFree(G);
  }
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.sets + '세트';
  const sub = root.querySelector('.v96-subhead');
  sub.innerHTML = '<div class="v96-boxrow"><div class="v101-tidy-sets"><b>완성</b><em>0 / ' + cfg.sets + '</em></div><span class="v101-tidy-rule">겹친 물건은 위에 걸 먼저 치워야 열려요!</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<button type="button" class="v96-helper" data-tidy-raise="1">⬆ 올리기 <em>무료</em></button><button type="button" class="v96-helper" data-tidy-help="1">빼내기 <em>3</em></button><span>물건을 탭하면 트레이로! 똑같은 물건 3개가 모이면 수납함에 쏙 · 트레이 7칸이 꽉 차면 실패</span>';
  root.querySelector('.v96-foot').querySelector('[data-tidy-help]').addEventListener('click', () => tidyHelp());
  root.querySelector('.v96-foot').querySelector('[data-tidy-raise]').addEventListener('click', () => tidyRaiseToggle());
  RT.active = 'tidy'; RT.onDown = (x, y) => tidyTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('tidy', G, (dt) => tidyStep(dt));
}
function tidyTrayRects(G){ const n = G.trayMax; const w = 48, gap = 4; const x0 = (420 - (n * w + (n - 1) * gap)) / 2; const y = 452; return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h: 48 })); }
/* v10.8(#45163): 트레이 위 임시 보관 3칸 — 위로 올리기 */
function tidyRaiseRects(G){ const n = 3, w = 46, gap = 6; const x0 = (420 - (n * w + (n - 1) * gap)) / 2; return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y: 402, w, h: 46 })); }
function tidyRecomputeFree(G){
  const alive = G.items.filter(i => !i.gone);
  for (const it of alive) {
    let free = true, by = null;
    for (const o of alive) { if (o === it) continue; if ((o.layer || 0) < (it.layer || 0) && Math.hypot(o.x - it.x, o.y - it.y) < 30) { free = false; by = o; break; } }
    it.free = free; it.by = by;
  }
}
function tidyReject(it){
  const G = TD.G; it.shakeT = 0.34; V96.sfx('err'); V96.haptic(12);
  G.pops.push({ x: it.x, y: it.y - 18, text: '위에 거 먼저!', c: '#FFE9A0', t: 0 });
}
function tidyRaiseToggle(){
  const G = TD.G; if (!G || !G.active || G.over) return;
  if (G.raiseSlots.length) {
    if (G.tray.length + G.raiseSlots.length > G.trayMax) { V96.sfx('err'); G.pops.push({ x: 210, y: 388, text: '트레이 자리 부족!', c: '#FFB4A8', t: 0 }); return; }
    G.tray = G.raiseSlots.concat(G.tray); G.raiseSlots = []; G.raiseT = 0.26;
    V96.sfx('action:tidyPick'); V96.haptic(8); V96.banner(G.root, '다시 내렸어요!', ''); tidySync(G); return;
  }
  if (!G.tray.length) { V96.sfx('err'); return; }
  if (G.raiseFree <= 0) {
    if ((D.game.coins || 0) < G.raiseCost) { V96.sfx('err'); V96.banner(G.root, '코인 부족! (필요 ' + G.raiseCost + ')', 'warn'); return; }
    D.game.coins -= G.raiseCost; try { D.save(); } catch (e) {}
  } else G.raiseFree--;
  let take = 0; while (take < TK_RAISE_MAX && take < G.tray.length && !(G.trayPend && G.trayPend[take])) take++;
  if (!take) { V96.sfx('err'); return; }
  G.raiseSlots = G.tray.splice(0, take); if (G.trayPend) { G.trayPend.splice(0, take); G.trayTok.splice(0, take); G.trayPop.splice(0, take); }
  G.raiseT = 0.3; G.raiseUsed++;
  V96.sfx('select'); V96.haptic(8); V96.banner(G.root, '위로 올리기!', ''); G.pops.push({ x: 210, y: 388, text: '쏙!', c: '#FFE887', t: 0 });
  tidySync(G);
}
function tidyBoxRects(){ return [{ x: 25, y: 200, w: 96, h: 72 }]; } /* v10.1: 수납함 하나 (좌측 바닥) */
function tidyHelp(){
  const G = TD.G; if (!G || !G.active || G.over) return;
  if (G.helpLeft <= 0 || !G.tray.length) { V96.sfx('err'); return; }
  const it = G.tray.pop(); G.helpLeft--;
  const back = G.items.find(q => q.gone); // 가장 최근에 사라진 아이템 재활용
  const slot = { id: 'h' + (G._hid = (G._hid || 0) + 1), cat: it.cat, spr: it.spr, x: 210 + rnd(-70, 70), y: 345 + rnd(-20, 40), r: 19.5, rot: rnd(-0.4, 0.4), wob: 0, gone: false, layer: 0, free: true };
  G.items.push(slot); tidyRecomputeFree(G); G.trayIds = G.trayIds || [];
  G.trayEntries = G.trayEntries || []; G.trayEntries = G.trayEntries.filter(e => e.cat !== it.cat || G.trayEntries.length >= 0);
  // 트레이 엔트리 동기화: tray 배열을 카테고리 배열로 유지하고, entry는 나중에 제거
  rebuildTrayEntries(G);
  V96.sfx('cancel'); V96.haptic(8);
  const hb = G.root.querySelector('[data-tidy-help] em'); if (hb) hb.textContent = G.helpLeft;
  G.pops.push({ x: 210, y: 250, text: '빼냈어요!', c: '#fff', t: 0 });
}
function rebuildTrayEntries(G){
  // tray: [{cat,...}] 그대로 유지하되, 각 원소는 아이템 참조
}
function tidyTap(x, y){
  const G = TD.G; if (!G || !G.active || G.over) return;
  /* v10.8: 임시 보관 3칸 쪽을 탭하면 다시 내리기 */
  { const rr = tidyRaiseRects(G); for (let i = 0; i < rr.length; i++) { const r = rr[i]; if (inRect(x, y, r.x, r.y, r.w, r.h)) { if (G.raiseSlots.length) tidyRaiseToggle(); return; } } }
  // 가장 위 층(작은 layer) 물건 우선 탭 · 막힌 물건은 거절
  let best = null;
  for (const it of G.items) {
    if (it.gone) continue;
    if (Math.hypot(x - it.x, y - it.y) <= it.r + 4) { if (!best || (it.layer || 0) < (best.layer || 0) || ((it.layer || 0) === (best.layer || 0) && it.y > best.y)) best = it; }
  }
  if (!best) return;
  if (!best.free) { tidyReject(best); return; }
  tidyPick(best);
}
function tidyPick(it){
  const G = TD.G; if (G.tray.length >= G.trayMax) { V96.sfx('err'); return; }
  it.gone = true; G.tray.push(it); tidyRecomputeFree(G);
  // 핑크 스파클 곡선 궤적: 아이템 → 트레이 슬롯
  const tr = tidyTrayRects(G)[G.tray.length - 1];
  const tx = tr.x + tr.w / 2, ty = tr.y + tr.h / 2;
  const midX = (it.x + tx) / 2 + (tx > it.x ? 60 : -60), midY = Math.min(it.y, ty) - 70;
  G.trails.push({ x0: it.x, y0: it.y, cx: midX, cy: midY, x1: tx, y1: ty, t: 0, cat: it.cat, spr: it.spr, dur: 0.34 });
  V96.sfx('action:tidyPick'); V96.haptic(8);
  const same = G.tray.filter(e => e.spr === it.spr);
  if (same.length >= 3) {
    const c0 = it.cat; const last3 = same.slice(0, 3);
    // 매치 → 수납함으로
    setTimeout(() => {
      if (!G.active || G.over) return;
      for (const e of last3) { const k = G.tray.indexOf(e); if (k >= 0) G.tray.splice(k, 1); }
      G.setsDone++; G.boxes[c0]++;
      const br = tidyBoxRects()[0];
      /* v10.3: 수납함 '배지 중심'이 아니라 배지 오른쪽·약간 아래 옆지점으로 — 날아가는 스프라이트가 1/6 글자를 가리지 않는다 */
      const bx = br.x + br.w + 26, by = br.y + br.h - 8;
      for (let e2 = 0; e2 < last3.length; e2++) G.trails.push({ x0: 210 - (e2 - 1) * 16, y0: 476, cx: 198 - e2 * 14, cy: 398 - e2 * 10, x1: bx, y1: by, t: e2 * 0.05, cat: c0, spr: last3[e2].spr, dur: 0.32 });
      G.score += 60; G.popBox = { i: c0, t: 0.5 };
      V96.sfx('action:tidySet'); V96.haptic(16); V96.confetti(G.root, 14);
      for (let k = 0; k < 10; k++) G.parts.push({ x: bx, y: by, vx: rnd(-120, 120), vy: rnd(-180, -30), life: 0.7, max: 0.7, c: TD_CATS[c0].color, r: rnd(2, 5) });
      tidySync(G);
      if (G.setsDone >= G.cfg.sets) { G.score += Math.round(G.time) * 4; V96.end('tidy', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: 32 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: 0 }); }
    }, 190);
  } else if (G.tray.length >= G.trayMax) {
    // 트레이 꽉 참 → 실패
    V96.end('tidy', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: 0 });
  }
  tidySync(G);
}
function tidySync(G){
  const root = G.root;
  const sc = root.querySelector('.v96-score'); const v = G.setsDone; if (sc.textContent !== String(v)) sc.textContent = v;
  const tag = root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · 트레이 ' + G.tray.length + '/' + G.trayMax; if (tag.textContent !== tt) tag.textContent = tt;
  const syc = root.querySelector('.v101-tidy-sets em'); if (syc) syc.textContent = G.setsDone + ' / ' + G.cfg.sets;
  const syw = root.querySelector('.v101-tidy-sets'); if (syw) syw.classList.toggle('done', G.setsDone >= G.cfg.sets);
  const hb = root.querySelector('[data-tidy-help] em'); if (hb) hb.textContent = G.helpLeft;
  const hbtn = root.querySelector('[data-tidy-help]'); if (hbtn) hbtn.classList.toggle('off', G.helpLeft <= 0 || !G.tray.length);
  const rb = root.querySelector('[data-tidy-raise] em'); if (rb) rb.textContent = G.raiseSlots.length ? '내리기' : (G.raiseFree > 0 ? '무료' : String(G.raiseCost));
  const rbtn = root.querySelector('[data-tidy-raise]'); if (rbtn) rbtn.classList.toggle('off', !G.raiseSlots.length && !G.tray.length);
}
function tidyStep(dt){
  const G = TD.G; if (!G || !G.active) return;
  if (!G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('tidy', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: 0 }); } }
  for (const tr of G.trails) tr.t += dt; G.trails = G.trails.filter(t => t.t < t.dur + 0.35);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < 0.8);
  if (G.raiseT > 0) G.raiseT = Math.max(0, G.raiseT - dt);
  for (const it of G.items) { if (it.shakeT > 0) it.shakeT = Math.max(0, it.shakeT - dt); }
  if (G.popBox) { G.popBox.t -= dt; if (G.popBox.t <= 0) G.popBox = null; }
  tidyDraw();
  tidySync(G);
}
const TD_SPR = ['tidy-toy', 'tidy-snack', 'tidy-sock'];
/* v10.0: 27종 정리 소품 풀 (기존 15 + v100-extra 12) */
const TD_POOL = [
  ['tidy-toy', 'tidy-duck', 'tidy-robot', 'v100-extra/tidy-drum', 'v100-extra/tidy-kite', 'v100-extra/tidy-pillow', 'tidy-crayon', 'tidy-camera', 'v100-extra/tidy-clock'],
  ['tidy-snack', 'tidy-donut', 'tidy-apple', 'tidy-milk', 'tidy-mug', 'v100-extra/tidy-apple-juice'],
  ['tidy-sock', 'tidy-cap', 'tidy-slipper', 'tidy-yarn', 'v100-extra/tidy-umbrella', 'v100-extra/tidy-brush', 'v100-extra/tidy-glasses', 'v100-extra/tidy-socks-stripe', 'v100-extra/tidy-scissors', 'tidy-book', 'v100-extra/tidy-notebook', 'v100-extra/tidy-watering']
];
TD_POOL.forEach(p => p.forEach(n => { try { V96.mgImg(n); } catch (e) {} }));
function tdIcon(x, cx, cy, r, cat, alpha, spr){
  const C = TD_CATS[cat];
  // v10.0: 소품별 스프라이트 우선, 없으면 카테고리 대표 스프라이트
  const _nm = spr || TD_SPR[cat];
  if (_nm && V96.mgDraw(x, _nm, cx, cy, r * 2.3, r * 2.4, alpha == null ? 1 : alpha)) return;
  x.save(); x.globalAlpha = alpha == null ? 1 : alpha;
  if (cat === 0) { // 곰돌이 장난감
    x.fillStyle = C.color; x.strokeStyle = P.ink; x.lineWidth = 3;
    x.beginPath(); x.arc(cx - r * 0.55, cy - r * 0.55, r * 0.32, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(cx + r * 0.55, cy - r * 0.55, r * 0.32, 0, TAU); x.fill(); x.stroke();
    x.beginPath(); x.arc(cx, cy, r * 0.78, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, cy + r * 0.22, r * 0.36, r * 0.28, 0, 0, TAU); x.fill();
    x.fillStyle = P.ink; x.beginPath(); x.arc(cx - r * 0.26, cy - r * 0.1, r * 0.1, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.26, cy - r * 0.1, r * 0.1, 0, TAU); x.fill(); x.beginPath(); x.arc(cx, cy + r * 0.16, r * 0.1, 0, TAU); x.fill();
  } else if (cat === 1) { // 쿠키 간식
    V96.glossy(x, cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64, r * 0.5, C.color, C.light, C.dark);
    x.fillStyle = P.ink; for (const [dx, dy] of [[-0.34, -0.28], [0.26, -0.34], [0.1, 0.18], [-0.32, 0.3], [0.42, 0.22]]) { x.beginPath(); x.arc(cx + dx * r, cy + dy * r, r * 0.13, 0, TAU); x.fill(); }
  } else { // 양말
    x.fillStyle = C.color; x.strokeStyle = P.ink; x.lineWidth = 3; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(cx - r * 0.3, cy - r * 0.8); x.lineTo(cx + r * 0.28, cy - r * 0.8); x.lineTo(cx + r * 0.28, cy + r * 0.15); x.quadraticCurveTo(cx + r * 0.85, cy + r * 0.25, cx + r * 0.8, cy + r * 0.7); x.lineTo(cx - r * 0.2, cy + r * 0.7); x.lineTo(cx - r * 0.3, cy - r * 0.1); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - r * 0.3, cy - r * 0.8, r * 0.58, r * 0.28);
  }
  x.restore();
}
function tidyDraw(){
  const G = TD.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */
  /* v10.2: 배경은 .v96-screen 풀블리드 CSS 아트(tidy-bg) — 캔버스는 투명하게 수납함·트레이·아이템만 그림 */
  // 수납함 하나 (따뜻한 나무 상자) — 완성 세트가 여기로 쌓인다
  { const r = tidyBoxRects()[0]; const pop = G.popBox ? G.popBox.t : 0; const done = G.setsDone >= G.cfg.sets;
    x.save(); if (pop > 0) { x.translate(r.x + r.w / 2, r.y + r.h / 2); x.scale(1 + pop * 0.12, 1 + pop * 0.12); x.translate(-(r.x + r.w / 2), -(r.y + r.h / 2)); }
    x.fillStyle = 'rgba(74,51,33,.28)'; x.beginPath(); x.ellipse(r.x + r.w / 2 + 2, r.y + r.h + 4, r.w * 0.46, 8, 0, 0, TAU); x.fill();
    V96.glossy(x, r.x, r.y, r.w, r.h, 14, done ? '#FFE39A' : '#E7B978', '#FFF1D6', '#8A5A2A');
    x.lineWidth = 3; x.strokeStyle = '#4A3321'; V96.rr(x, r.x, r.y, r.w, r.h, 14); x.stroke();
    x.strokeStyle = 'rgba(74,51,33,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(r.x + 6, r.y + r.h * 0.46); x.lineTo(r.x + r.w - 6, r.y + r.h * 0.46); x.stroke();
    x.fillStyle = '#4A3321'; x.font = "700 13px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('수납함', r.x + r.w / 2, r.y + 26);
    x.font = "700 16px 'Jalnan', sans-serif"; x.fillStyle = done ? '#B5561A' : '#4A3321'; x.fillText(G.setsDone + ' / ' + G.cfg.sets, r.x + r.w / 2, r.y + r.h - 12);
    x.restore(); }
  // 아이템 더미 — 아래층(깊은 layer) 먼저 → 위층 순서로 그림 (v10.8: 겹침 쌓기, 막힌 물건은 어둡게 딤 + 잠금) */
  const _sorted = G.items.filter(it => !it.gone).sort((a, b) => (b.layer || 0) - (a.layer || 0) || a.y - b.y);
  for (const it of _sorted) {
    const by = Math.sin(G.t * 1.6 + it.wob) * 0.7;
    const locked = it.free === false;
    x.save(); x.globalAlpha = 0.30; x.fillStyle = '#4A3321'; x.beginPath(); x.ellipse(it.x + 3, it.y + it.r * 0.72, it.r * 0.92, it.r * 0.34, 0, 0, TAU); x.fill(); x.restore();
    x.save();
    if (it.shakeT > 0) x.translate(Math.sin(G.t * 70) * 5 * it.shakeT, 0);
    x.translate(it.x, it.y + by); x.rotate(it.rot || 0);
    if (locked) {
      x.globalAlpha = 0.52; tdIcon(x, 0, 0, it.r * 0.96, it.cat, 1, it.spr);
      x.globalAlpha = 1; x.fillStyle = 'rgba(26,18,10,.55)'; x.beginPath(); x.arc(0, 0, it.r * 0.92, 0, TAU); x.fill();
      /* 잠금 배지 */
      x.fillStyle = '#FFD75E'; x.strokeStyle = '#4A3321'; x.lineWidth = 2;
      V96.rr(x, -7, -2, 14, 12, 3); x.fill(); x.stroke();
      x.beginPath(); x.arc(0, -3, 5, Math.PI, 0); x.lineWidth = 2.6; x.strokeStyle = '#FFD75E'; x.stroke();
    } else {
      tdIcon(x, 0, 0, it.r * 0.96, it.cat, 1, it.spr);
    }
    x.restore();
  }
  /* v10.8: 트레이 위 임시 보관 3칸 */
  { const rs = tidyRaiseRects(G); for (let i = 0; i < 3; i++) { const r = rs[i]; V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = i < G.raiseSlots.length ? '#fff8e8' : 'rgba(255,248,232,.35)'; x.fill(); x.save(); x.setLineDash([5, 4]); x.lineWidth = 2.6; x.strokeStyle = i < G.raiseSlots.length ? TD_CATS[G.raiseSlots[i].cat].color : 'rgba(168,106,42,.75)'; x.stroke(); x.restore(); if (i < G.raiseSlots.length) tdIcon(x, r.x + 23, r.y + 23, 17.5, G.raiseSlots[i].cat, 1, G.raiseSlots[i].spr); else if (i === 1 && !G.raiseSlots.length) { x.save(); x.fillStyle = 'rgba(122,78,38,.8)'; x.font = "700 10px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('임시 3칸', r.x + r.w / 2, r.y + r.h / 2); x.restore(); } } }
  // 트레이
  const tr = tidyTrayRects(G);
  for (let i = 0; i < tr.length; i++) { const r = tr[i]; V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = '#fff8e8'; x.fill(); x.lineWidth = 3; x.strokeStyle = i < G.tray.length ? TD_CATS[G.tray[i].cat].color : '#a86a2a'; x.stroke(); }
  for (let i = 0; i < G.tray.length; i++) { const r = tr[i]; tdIcon(x, r.x + 24, r.y + 24, 18, G.tray[i].cat, 1, G.tray[i].spr); }
  // v10.3: 핑크 점선 아크 → 부드러운 글로우 스파클 궤적 (진짜 베지어 부분곡선 · 수납함 배지 위를 지나지 않음)
  const tdBez = (t, u) => { const v = 1 - u; return { x: v * v * t.x0 + 2 * v * u * t.cx + u * u * t.x1, y: v * v * t.y0 + 2 * v * u * t.cy + u * u * t.y1 }; };
  for (const t of G.trails) {
    const u = clamp(t.t / t.dur, 0, 1); const a = clamp(1 - (t.t - t.dur) / 0.35, 0, 1); if (a <= 0) continue;
    const end = tdBez(t, u); const c1 = { x: t.x0 + (t.cx - t.x0) * u, y: t.y0 + (t.cy - t.y0) * u };
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    // 1) 은은한 웜 글로우 궤적 (점선 없음 · 부드러운 2겹)
    if (u > 0.02) {
      x.globalAlpha = a * 0.38; x.strokeStyle = '#FFD9A0'; x.lineWidth = 9;
      x.beginPath(); x.moveTo(t.x0, t.y0); x.quadraticCurveTo(c1.x, c1.y, end.x, end.y); x.stroke();
      x.globalAlpha = a * 0.85; x.strokeStyle = '#FFF6DC'; x.lineWidth = 2.6; x.stroke();
    }
    // 2) 꼬리를 따라 흩어지는 반짝 스파클 (별가루)
    for (let k = 0; k < 6; k++) {
      const uu = u - k * 0.13; if (uu <= 0) break;
      const p = tdBez(t, uu); const tw2 = 0.65 + 0.35 * Math.sin(G.t * 20 + k * 1.9 + t.y0);
      const rr = (5.4 - k * 0.62) * tw2; if (rr <= 0.5) continue;
      x.globalAlpha = a * (1 - k * 0.14);
      x.fillStyle = k === 0 ? '#FFFFFF' : (k % 2 ? '#FFE28A' : '#FFC2DD');
      x.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 - Math.PI / 2; const rad = i % 2 === 0 ? rr : rr * 0.34; const px = p.x + Math.cos(an) * rad, py = p.y + Math.sin(an) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.closePath(); x.fill();
    }
    x.restore();
    // 3) 궤적을 따라 날아가는 아이템 (끝에 가까울수록 살짝 작게)
    if (u < 1) { const fp = tdBez(t, u); tdIcon(x, fp.x, fp.y, 19 - 3.4 * u, t.cat, a, t.spr); }
  }
  // 파티클 · 팝
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.8, 0, 1); x.font = '800 22px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - q.t * 34); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - q.t * 34); x.globalAlpha = 1; }
}
W.startV96_tidy = tidyStart;
W.tidyState = function(){ const G = TD.G; if (!G) return null; const its = G.items.filter(i => !i.gone); const cnt = {}; its.forEach(i => { cnt[i.spr] = (cnt[i.spr] | 0) + 1; }); return { active: !!G.active, stage: G.stage, score: G.score, time: +G.time.toFixed(1), over: G.over, won: G.won, boxes: G.boxes.slice(), setsDone: G.setsDone, sets: G.cfg.sets, triCheck: G.triCheck, tray: G.tray.map(e => ({ cat: e.cat, spr: e.spr })), trayMax: G.trayMax, helpLeft: G.helpLeft, need: G.cfg.need, itemCounts: cnt, items: its.map(i => ({ x: Math.round(i.x), y: Math.round(i.y), r: i.r, cat: i.cat, spr: i.spr, rot: +(i.rot || 0).toFixed(2), layer: i.layer || 0, free: i.free !== false })), layered: !!G.layered, maxLayer: G.maxLayer || 0, layers: its.reduce((o, i) => { const L = i.layer || 0; o[L] = (o[L] || 0) + 1; return o; }, {}), lockedCount: its.filter(i => i.free === false).length, freeCount: its.filter(i => i.free !== false).length, raise: { slots: G.raiseSlots.length, slotsSpr: G.raiseSlots.map(e => e.spr), freeLeft: G.raiseFree, cost: G.raiseCost, used: G.raiseUsed || 0, rects: tidyRaiseRects(G) }, allOnRug: its.every(i => i.y >= 300 && i.y <= 450 && i.x >= 55 && i.x <= 365) }; };
W.stopV96_tidy = function(){ if (TD.G) { TD.G.active = false; TD.G._raf && cancelAnimationFrame(TD.G._raf); } };

/* ================================================================ 7) 타일 트리오! (Triple Match) */
const TK = { G: null };
const TK_TYPES = [
  { ko: '딸기 케이크', c: '#ffb86b', l: '#ffe2c0', d: '#a8642a', face: 'dog' }, { ko: '고양이', c: '#b79cff', l: '#e4d8ff', d: '#5a3fb8', face: 'cat' },
  { ko: '노란 방울', c: '#ffd84a', l: '#fff3b0', d: '#b08a00', face: 'chick' }, { ko: '물고기', c: '#ffffff', l: '#ffffff', d: '#8a94a8', face: 'panda' },
  { ko: '별 사탕', c: '#5fe07a', l: '#c0ffcf', d: '#238b3e', face: 'frog' }, { ko: '딸기 도넛', c: '#ff8a5c', l: '#ffd0b8', d: '#a8481a', face: 'fox' },
  { ko: '토끼', c: '#ff9ed0', l: '#ffd8ec', d: '#a83a78', face: 'bunny' }, { ko: '곰', c: '#c98a4b', l: '#f0cfa0', d: '#7a4a1a', face: 'bear' }
];
D.tileKingStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const over = Math.max(0, n - 30); /* v84: 31+ 완만 스케일 */
  const types = n <= 4 ? 5 : n <= 10 ? 7 : n <= 20 ? 9 : 12; const groups = 8 + Math.min(8, Math.floor(Math.min(n, 32) / 4)) + 6 + Math.min(6, Math.floor(over / 5)); // v10.0: 24종 풀에서 스테이지별 종류 확대
  /* v10.9(?v=40): 1스테이지부터 연속 순서 매치 — 트레이 안에 [A][A][A] 나란히 붙어야만 터짐 (#46331) */
  const hard = n >= 5; /* v10.9: 5스테이지부터 4층 스택 + 가려진 ? 블라인드 타일 */
  return { n, types, tiles: groups * 3, time: Math.max(50, 70 + Math.max(0, 20 - n) - Math.floor(over / 4)), seed: 13100 + n * 97, seq: true, layers: hard ? 4 : 3, blind: hard };
};
function tkTileSize(){ return 46; }
/* v66(#52272·43375): 타일 트리오! 화면 꽉 채우기 — ① 상단 보드 확대 + 좌우 꽉 차게
   ② 임시 5칸 + 7칸 트레이(1.16×)는 하단 도구 바 바로 위에 고정 — 보드/트레이 사이 빈 구멍 0
   ③ (v151 폐지) 남는 세로 높이를 행 간격(rowStep 56~80)으로 늘이던 방식 → 오밀조밀 48 고정·바닥 정렬로 교체
   v67(#52419): 보드가 ←/▾ 버튼과 임시 5칸에 너무 붙던 문제 — 안전창(topSafe/botLoose)은 그대로 유지 */
/* v151(#44093·#66704): 타일 트리오! 리뉴얼 — ① 5×5 오밀조밀(같은 층 48 간격·홀수 층 반칸 23 지그재그 겹침)
   ② 하단 두 트레이(임시 5칸·7칸) 공용 슬롯 상자 1종(44×40·r11·간격 4) 100% 통일
   ③ 타일 더미를 트레이 위에 바닥 정렬 → 위쪽 달빛 광장(달·아치·폭포) 여백 확보
   ④ 정지 프레임 재드로우 0(더티/애니메이션 게이팅) · 타일 캔버스 DPR 상한 1.5 · 베이크 스프라이트 유지 */
const TK_TILE = 46;        /* 타일 한 변(논리 px) */
const TK_STEP = 48;        /* 같은 층 이웃 타일 간격 = 타일 46 + 숨 2 — 오밀조밀 */
const TK_HALF = 23;        /* 홀수 층 반칸(0.5 타일) 오프셋 — 층별 지그재그 겹침 */
const TK_BOARD_W = 4 * TK_STEP + TK_TILE + TK_HALF; /* 261 논리 px — 더미 한 변(5×5 + 반칸 오프셋) */
const TK_KMAX = 1.42;      /* 더미 최대 확대율 — 좌우 여백 ≥ 24 논리 px(420-24=396 / 261 ≈ 1.517 상한) */
const TK_DPR_CAP = 2;      /* v170(44543): 타일 화질 뿌옇음 — v151 상한 1.5 → 2 (Math.min(devicePixelRatio||1, 2) 와 동일 · 420 논리폭 × 2 = 840px 백업 스토어) */
const TK_SLOT_W = 44;      /* v151: 두 트레이 공용 슬롯 상자 — 가로 44 */
const TK_SLOT_H = 40;      /* v151: 두 트레이 공용 슬롯 상자 — 세로 40 (7칸·5칸 100% 동일) */
const TK_SLOT_GAP = 4;     /* v151: 두 트레이 공용 슬롯 간격 4 */
const TK_SLOT_R = 11;      /* v151: 두 트레이 공용 모서리 반지름 11 */
const TK_TRAY_Y = 454;     /* 7칸 트레이 상단(논리 y) */
const TK_TRAY_BLOCK_H = TK_TRAY_Y + TK_SLOT_H; /* 494 — 트레이 블록 바닥(ty 계산 기준) */
const TK_KT = 1.16;        /* 하단 트레이(임시 5칸 + 7칸) 균일 확대율 */
const TK_TRAY_BOT = 6;     /* v111(#57317): 하단 여백 압축 — 트레이 바닥 ↔ 캔버스 하단 6 논리px(≈4.8 CSS px, 구 8) */
const TK_RAISE_Y = 397;    /* v151: 임시 5칸 상단(논리 y) — 슬롯 40 높이 · 7칸 트레이(454)와 17 논리px 간격 */
const TK_FLY_DUR = 0.155;  /* v79(#54063·43453): 타일 비행·매치 대기 0.28s → 0.155s (1.8× 빠르게, 연타 즉각 반응) */
const TK_SAFE_TOP = 8;     /* v96(#43582): ←/▾ 버튼 아래 여백 8px — 보드 확대 여유 확보 */
const TK_SAFE_BOT = 10;    /* v96(#43582): 타일 아래 글로우 끝 ↔ 임시 5칸 위 최소 호흡 여백(CSS px) */
const TK_GLOW_PAD = 6;     /* v96(#43582): 타일 아래 글로우 여백 설계값(보드 확대 여유 확보) */
const TK_BTN_BOT = 88;     /* ←/▾ 버튼 하단 기본값(CSS px — 실측 불가 시 폴백) */
const TK_CV_TOP = 11.5;    /* 캔버스 상단 기본값(CSS px — 실측 불가 시 폴백) */
const TK_PULSE_W = 4.4;    /* v144: 트레이 6/7 위험 테두리 경고 펄스 각속도 — 0.7Hz(2π×0.7≈4.4 rad/s) 부드러운 호흡 */
const TK_COMBO_TIER_COL = ['#FFF8EC', '#F4B63F', '#FFB020', '#FF6B3D']; /* v144: +COMBO! 배지 테두리 단계색 (1~4+) */
/* v151(#66704): 4각 반짝 별(스파크·플레어) 경로 — 평면 원형 링 대신 쓰는 공용 조각. 호출부가 fill()/stroke() 결정 */
function tkSpark4(x, cx, cy, r, rot){
  const ir = r * 0.34; const a0 = rot || 0;
  x.beginPath();
  for (let i = 0; i < 8; i++) { const an = a0 + i * Math.PI / 4; const rad = (i & 1) ? ir : r; const px = cx + Math.cos(an) * rad, py = cy + Math.sin(an) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath();
}
function tkCanvasH(){
  const st = document.querySelector('#tileHud .v96-stage'); if (!st) return 788;
  const sw = st.clientWidth - 6, sh = st.clientHeight - 6; if (sw < 10 || sh < 10) return 788;
  return Math.max(560, Math.round(420 * sh / sw));
}
function tkMeasure(G, H){
  /* v67(#52419): 캔버스·←/▾ 버튼의 실제 CSS 위치 — 레이아웃이 바뀌면(첫 페인트·전환·리사이즈) tkXf 가 다시 계산하도록 서명으로 돌려준다
     v155: 가로모드(1열 그리드)처럼 캔버스가 ←/▾ 버튼과 가로로 겹치지 않으면 그 버튼 높이를 topSafe 에 반영하지 않는다
     — 보드가 버튼과 실제로 가로로 겹칠 때(세로 모드·좁은 캔버스)만 btnBot 을 올린다 */
  let sc = 0.866, cvTop = TK_CV_TOP, btnBot = 0, cr = null;
  try { cr = G.cv.getBoundingClientRect(); if (cr.height > 20) { sc = cr.height / H; cvTop = cr.top; } } catch (e) {}
  try {
    const qm = document.querySelector('#v59Hud .v59-more'), qb = document.querySelector('#v59Hud .v59-back');
    const rb = qb && qb.getBoundingClientRect(), rm = qm && qm.getBoundingClientRect();
    const hits = (r) => !!(r && r.height > 8 && (!cr || cr.width < 20 || (r.right > cr.left + 2 && r.left < cr.right - 2)));
    if (rb && hits(rb)) btnBot = Math.max(btnBot, rb.bottom);
    if (rm && hits(rm)) btnBot = Math.max(btnBot, rm.bottom);
    /* v160: 타일 트리오 상단 DOM 밴드(FEVER 바·경고 알약, 고정 52px) — 보드가 그 밑에서 시작하도록 실측에 포함 */
    const qt = document.querySelector('#v160TkTop'); const rt = qt && qt.getBoundingClientRect();
    if (rt && rt.height > 8 && hits(rt)) btnBot = Math.max(btnBot, rt.bottom);
  } catch (e) {}
  return { sc: sc, cvTop: cvTop, btnBot: btnBot };
}
function tkXf(){
  const G = TK.G; const H = (G && G.H) || 788; const L = (G && G.cfg && G.cfg.layers >= 4) ? 4 : 3;
  if (G && !G._meas && G.cv) G._meas = tkMeasure(G, H); /* v94(#55196): 매 프레임 getBoundingClientRect 측정 제거 — 레이아웃이 바뀔 때만 실측 */
  const m = (G && G._meas) || { sc: 0.866, cvTop: TK_CV_TOP, btnBot: TK_BTN_BOT };
  if (G && G._geom && G._geom.H === H && G._geom.L === L && Math.abs(G._geom.m.sc - m.sc) < 1e-4 && Math.abs(G._geom.m.cvTop - m.cvTop) < 0.6 && Math.abs(G._geom.m.btnBot - m.btnBot) < 0.6) return G._geom;
  const Kt = TK_KT;
  const ty = (H - TK_TRAY_BOT) - Kt * TK_TRAY_BLOCK_H, tx = (420 - 420 * Kt) / 2;
  const raiseTop = ty + Kt * TK_RAISE_Y;                            /* 임시 5칸 상단 */
  const sc = m.sc, cvTop = m.cvTop, btnBot = m.btnBot;
  const topSafe = Math.max(70, (btnBot + TK_SAFE_TOP - cvTop) / sc); /* 논리 y: 보드 최상단(타일 윗변) */
  const botLooseOf = (k) => Math.max(topSafe + 80, raiseTop - (TK_SAFE_BOT + 2) / sc - TK_GLOW_PAD * k);
  /* v151(#44093): 더미 크기는 5×5 오밀조밀 고정(TK_BOARD_W) — 세로로 늘려 채우지 않는다.
     가로·최대 확대율 상한(TK_KMAX) 안에서 정사각 K 하나(타일 1:1 유지) · 세로가 모자랄 때만 축소. */
  let K = Math.min(TK_KMAX, (420 - 24) / TK_BOARD_W);
  for (let i = 0; i < 3; i++) { const av = botLooseOf(K) - topSafe; if (av >= K * TK_BOARD_W) break; K = Math.max(0.8, av / TK_BOARD_W); }
  const botLoose = botLooseOf(K);
  const boardW = K * TK_BOARD_W, boardH = boardW;
  const boardTop = Math.max(topSafe, botLoose - boardH);            /* 트레이 위에 바닥 정렬 — 남는 위쪽은 달빛 광장 여백 */
  const ox = (420 - boardW) / 2, oy = boardTop;
  const o = { H: H, L: L, K: K, Kx: K, Ky: K, Kt: Kt, ox: ox, oy: oy, tx: tx, ty: ty, rowStep: TK_STEP, trayBottom: H - TK_TRAY_BOT, boardTop: boardTop, boardBottom: boardTop + boardH, m: { sc: sc, cvTop: cvTop, btnBot: btnBot } };
  if (G) G._geom = o;
  return o;
}
function tkTrayCy(){ const g = tkXf(); return g.ty + g.Kt * (TK_TRAY_Y + TK_SLOT_H / 2); }       /* 논리 y: 7칸 트레이 한가운데(474) */
function tkRaisePopY(){ const g = tkXf(); return g.ty + g.Kt * (TK_RAISE_Y - 4); }    /* 논리 y: 임시 5칸 위쪽 */
/* v170 병렬 2 (#70537): 트레이 탄성 재정렬 — 3매치로 3칸이 빠지면 뒤 타일들이 빈 자리로 스프링처럼 미끄러져 온다 */
function tkTrayShiftApply(G, preToks){
  if (!G || !preToks || !G.trayTok) return 0;
  const step = TK_SLOT_W + TK_SLOT_GAP; const sh = G.trayShift || (G.trayShift = []); const vl = G.trayVel || (G.trayVel = []);
  let moved = 0;
  for (let j = 0; j < G.trayTok.length; j++) {
    const oi = preToks.indexOf(G.trayTok[j]);
    const d = (oi >= 0 && oi !== j) ? (oi - j) * step : 0;   /* 오른쪽 타일은 + (왼쪽으로) · 왼쪽 타일은 - (오른쪽으로) */
    if (d) moved++;
    sh[j] = (sh[j] || 0) + d; vl[j] = 0;
  }
  sh.length = G.trayTok.length; vl.length = G.trayTok.length;
  if (moved) G.trayReorderFx = (G.trayReorderFx || 0) + 1;
  return moved;
}
function tkTrayShiftStep(G, dt){
  const sh = G.trayShift; if (!sh || !sh.length) return false;
  const vl = G.trayVel || (G.trayVel = []);
  let live = false;
  for (let i = 0; i < sh.length; i++) {
    let s = sh[i] || 0, v = vl[i] || 0;
    if (Math.abs(s) < 0.05 && Math.abs(v) < 0.6) { sh[i] = 0; vl[i] = 0; continue; }
    v += (-280 * s - 17 * v) * dt; s += v * dt;   /* k=280 · c=17 → 감쇠비 0.51, 살짝 넘쳤다가 제자리 */
    sh[i] = s; vl[i] = v; live = true;
  }
  return live;
}
function tkRelayout(G){
  if (!G || !G.cv) return;
  const nh = tkCanvasH();
  G._geom = null; G._dirty = true; /* v67(#52419): 캔버스·버튼 실측 위치가 바뀌면(리사이즈·첫 페인트) 안전창도 다시 계산 */
  if (nh !== G.H) { G.H = nh; try { G.cv.style.aspectRatio = G.W + ' / ' + G.H; } catch (e) {} try { tkRecompute(G); } catch (e) {} }
  V96.fitCanvas(G.cv, G.W, G.H);
  G._meas = tkMeasure(G, G.H); /* v94: 실측 캐시 갱신 */
}
function tkLayout(G, tile){
  /* v151(#44093): 같은 층은 48 간격(타일 46 + 숨 2) 오밀조밀 · 홀수 층은 반칸(23) 딱 겹침 —
     좌표는 보드 원점(0,0) 기준이고 ox/oy·K 변환이 화면 안에 아래 바닥 정렬로 놓는다 */
  const off = (tile.l & 1) ? TK_HALF : 0;
  return { x: tile.c * TK_STEP + off, y: tile.r * TK_STEP + off, w: TK_TILE, h: TK_TILE };
}
function tkOverlap(a, b){ return !(a.x + a.w <= b.x + 2 || b.x + b.w <= a.x + 2 || a.y + a.h <= b.y + 2 || b.y + b.h <= a.y + 2); }
function tkRecompute(G){
  let revealed = 0;
  for (let i = 0; i < G.tiles.length; i++) {
    const t = G.tiles[i]; if (t.gone) { t.free = false; continue; }
    const ra = tkLayout(G, t); let free = true;
    for (let j = 0; j < G.tiles.length; j++) { const o = G.tiles[j]; if (o.gone || o.l <= t.l) continue; const rb = tkLayout(G, o); if (tkOverlap(ra, rb)) { free = false; break; } }
    t.free = free;
    /* v10.9: 가려져 있던 ? 블라인드 타일은 위가 비워져 자유(free)가 되는 순간 뒤집혀 앞면 공개 + 톡! */
    if (free && t.blind) { t.blind = false; t.revealT = 0.34; t.pop = 0.5; revealed++; }
  }
  if (revealed) G._revealedN = (G._revealedN || 0) + revealed;
}
function tkBuild(G){
  const cfg = G.cfg; const rng = D._rng(cfg.seed);
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const n = cfg.tiles;
  const L = cfg.layers || 3; /* v10.9: 5스테이지+ 4층 스택 */
  const layers = [];
  if (L >= 4) {
    const l0 = Math.min(25, Math.ceil(n * 0.28)); layers.push(l0);
    const l1 = Math.min(25, Math.ceil((n - l0) * 0.30)); layers.push(l1);
    const l2 = Math.min(25, Math.ceil((n - l0 - l1) * 0.38)); layers.push(l2);
    layers.push(Math.max(0, n - l0 - l1 - l2));
  } else {
    layers.push(Math.min(25, Math.ceil(n * 0.40)), 0, 0);
    layers[1] = Math.min(25, Math.ceil((n - layers[0]) * 0.60));
    layers[2] = n - layers[0] - layers[1];
  }
  const cells = Array.from({length:25}, (_, i) => [Math.floor(i/5), i%5]);
  /* v151(#44093): 오밀조밀 — 가운데부터 채우는 중심 우선 순서(약간의 난수 지터)로 각 층의 칸을 고른다.
     위층일수록 가운데에 몰려 피라미드처럼 촘촘하고, 빈 칸은 가장자리로만 생긴다 */
  const centerOrder = () => cells.map(c => ({ r: c[0], c: c[1], d: (c[0] - 2) * (c[0] - 2) + (c[1] - 2) * (c[1] - 2) + rng() * 1.6 })).sort((a, b) => a.d - b.d).map(o => [o.r, o.c]);
  const groups = shuffle(Array.from({length: n / 3}, (_, i) => i % cfg.types));
  // Build a legal top-to-bottom removal order.
  const counts = [];
  if (cfg.seq) {
    /* v10.8: 연속 순서 매치 — 해법 순서가 [A][A][A][B][B][B]… 로 이어지게 3개씩 묶어 배치 */
    for (let i = 0; i < groups.length; i++) counts.push(groups[i], groups[i], groups[i]);
  } else {
    // Interleave pairs of triples: A,B,A,B,A,B needs at most five tray slots, so a seven-slot solution exists.
    for (let i = 0; i < groups.length; i += 2) {
      const a = groups[i], b = groups[i+1];
      if (b === undefined) counts.push(a,a,a); else counts.push(a,b,a,b,a,b);
    }
  }
  const tiles = [];
  for (let l = L - 1; l >= 0; l--) {
    for (const [r,c] of centerOrder().slice(0,layers[l])) {
      const id = tiles.length;
      tiles.push({id, type:counts[id], l, r, c, gone:false, free:false, pop:0, blind:false, revealT:0});
    }
  }
  G.tiles = tiles; G._order = tiles.slice().sort((a, b) => a.l - b.l || a.r - b.r || a.c - b.c); tkRecompute(G);
  /* v10.9: 5스테이지+ — 가려진 아래층 타일 일부를 뒤집힌 ? 블라인드 타일로 (자유가 되면 자동 공개) */
  if (cfg.blind) {
    for (const t of tiles) { if (t.l < L - 1 && !t.free && rng() < 0.6) { t.blind = true; t.revealT = 0; } }
  }
  /* v89: 황금 보물 타일 — 판마다 랜덤 1세트(같은 타입 3개)가 황금 테두리 + 반짝이로 출현 */
  G.goldIds = []; G.goldType = -1;
  try {
    const nTri = Math.floor(tiles.length / 3);
    let picked = null;
    if (nTri >= 1) {
      const gi = (rng() * nTri) | 0;
      const ids = [gi * 3, gi * 3 + 1, gi * 3 + 2].filter(i => tiles[i]);
      if (ids.length === 3 && tiles[ids[0]].type === tiles[ids[1]].type && tiles[ids[1]].type === tiles[ids[2]].type) picked = ids.map(i => tiles[i]);
    }
    if (!picked) {
      const byT = {}; tiles.forEach(t => (byT[t.type] = byT[t.type] || []).push(t));
      const ks = Object.keys(byT).filter(k => byT[k].length >= 3);
      if (ks.length) { const k = ks[(rng() * ks.length) | 0]; picked = byT[k].slice(0, 3); }
    }
    if (picked) { picked.forEach(t => { t.gold = true; t.blind = false; }); G.goldIds = picked.map(t => t.id); G.goldType = picked[0].type; }
  } catch (e) {}
}
/* v89: 트레이 슬롯별 황금 여부 배열을 트레이 길이에 맞춘다 */
function tkGoldArr(G){
  if (!G) return [];
  if (!Array.isArray(G.trayGold)) G.trayGold = [];
  if (!Array.isArray(G.raiseGold)) G.raiseGold = [];
  while (G.trayGold.length < G.tray.length) G.trayGold.push(false);
  if (G.trayGold.length > G.tray.length) G.trayGold.length = G.tray.length;
  return G.trayGold;
}
/* v79(?v=79): 타일 트리오! 하단 도구 4종 — 정적 3D WebP 실재 경로(assets/ui/tileking-tools/) + 누락/빈 칸 방어 폴백(data-fb) */
const TK_TOOL_ART = {
  undo: { src: 'assets/ui/tileking-tools/tk-undo.webp?v=54', fb: 'assets/artpack/boosters-a/puzzle_undo.webp?v=54' },
  wand: { src: 'assets/ui/tileking-tools/tk-wand.webp?v=54', fb: 'assets/items/p1-tiers/rare-wand.webp?v=54' },
  shuffle: { src: 'assets/ui/tileking-tools/tk-shuffle.webp?v=54', fb: 'assets/artpack/boosters-b/tile_shuffle.webp?v=54' },
  raise: { src: 'assets/ui/tileking-tools/tk-raise.webp?v=54', fb: 'assets/artpack/mechanics/arrow_up.webp?v=54' }
};
function tkToolIconHtml(kind){
  const a = TK_TOOL_ART[kind]; if (!a) return '';
  return '<img class="tk-img" src="' + a.src + '" data-fb="' + a.fb + '" data-fb-kind="' + kind + '" alt="" draggable="false">';
}
/* 1차: 원본 로드 실패 → data-fb 대체 3D WebP 로 교체 · 2차: 둘 다 실패해도 빈 칸이 되지 않게 색 배지(.tk-ico-fallback) */
function tkGuardToolIcons(root){
  if (!root) return;
  root.querySelectorAll('.v96-tkbtn img.tk-img').forEach(img => {
    if (img._tkGuarded) return; img._tkGuarded = true;
    const a = TK_TOOL_ART[img.getAttribute('data-fb-kind') || ''] || {};
    const ico = img.parentElement;
    const deadFallback = () => { img.setAttribute('data-fb-state', 'dead'); img.style.display = 'none'; if (ico) ico.classList.add('tk-ico-fallback'); };
    const toFallback = () => {
      if (img.getAttribute('data-fb-state') === 'fb' || img.getAttribute('data-fb-state') === 'dead') { deadFallback(); return; }
      if (a.fb) { img.setAttribute('data-fb-state', 'fb'); img.src = a.fb; return; }
      deadFallback();
    };
    img.addEventListener('error', toFallback);
    img.addEventListener('load', () => { if (img.naturalWidth > 0 && ico) ico.classList.remove('tk-ico-fallback'); });
    if (img.complete && img.naturalWidth === 0) toFallback();
  });
}
/* v79: 5판 단위 챕터(1~5 · 6~10 · 11~15 · 16~20 · 21~25 · 26~30) — 배경/조명 톤 로테이션 */
const TK_CHAPTER_NAMES = ['보랏빛 정원', '노을 산책로', '민트 숲길', '황금 성채', '별빛 계단', '홍련 신전'];
function tkChapterOf(stage){ return ((Math.floor((Math.max(1, Math.round(stage || 1)) - 1) / 5) % 6) + 6) % 6; } /* v84: 31+ 도 5판 단위 6바이옴 무한 순환 */
function tileStart(stage){
  try { tkEnsurePopText(); } catch (e) {}
  try { injectV104TileKingStyle(); } catch (e) {}
  const cfg = D.tileKingStage(stage);
  const tkCh = tkChapterOf(stage);
  try { const apEl = document.getElementById('arcadePlay'); if (apEl) apEl.setAttribute('data-tkch', String(tkCh)); } catch (e) {}
  try { V96.bgImg('tileking-bg'); } catch (e) {}
  const root = V96.mkHud('tileHud', '타일 트리오!', '겹겹이 쌓인 젤리 타일 — 3개 모아 매치!', '');
  try { root.setAttribute('data-tkch', String(tkCh)); } catch (e) {}
  const W_ = 420, H_ = tkCanvasH();
  const cv = V96.mountCanvas(root, W_, H_);
  const G = TK.G = { id: 'tileking', active: true, t: 0, stage, cfg, chapter: tkCh, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, tiles: [], tray: [], items: { undo: 3, wand: 1, shuffle: 1, raise: 1 }, history: [], combo: 0, bestCombo: 0, fly: [], pops: [], parts: [], res: null, seq: !!cfg.seq, raiseSlots: [], raiseToks: [], raiseFree: 1, raiseCost: 20, raiseUsed: 0, raiseT: 0, trayPend: [], trayTok: [], trayPop: [], _tokSeq: 0,
    /* v82: 연쇄 콤보 윈도우·피버 게이지·도구 발동 플래시·콤보 배지 */ comboT: 0, feverT: 0, feverPts: 0, feverN: 0, toolFx: null, toolUse: 0, lastTool: null, comboFx: null,
    /* v89: 황금 보물 타일(3개 세트) · 5의 배수 보너스 판 */ trayGold: [], raiseGold: [], goldIds: [], goldType: -1, goldDone: 0, goldMatched: 0, goldCoins: 0, lastGoldTool: null, goldFx: null, bonusStage: (stage % 5 === 0), bonusCoins: 0,
    /* v144: 3매치 합체 비행·도구 슬롯 피드백·섞기 스윕·되돌리기 고스트 비행 */ trayMatchFx: null, toolSlotFx: null, shuffleFx: null, undoFly: null };
  tkBuild(G);
  if (TK.observer) TK.observer.disconnect();
  TK.observer = new ResizeObserver(() => {
    if (G.active) tkRelayout(G);
  });
  TK.observer.observe(cv.parentElement);
  root.querySelector('.v96-goal').textContent = '점';
  root.querySelector('.v96-title span').textContent = stage + '단계 · ' + (G.seq ? '연속 매치' : '자유 매치') + ' · ' + TK_CHAPTER_NAMES[tkCh] + (G.bonusStage ? ' · 보너스 판 ×2!' : '');
  /* v50(#48580·41760): 도구 4종을 상단(헤더와 겹침·배지 잘림)에서 7칸 트레이 바로 아래(엄지 닿는 하단)로 이동 + 선명한 컬러 SVG 아이콘 */
  root.querySelector('.v96-subhead').innerHTML = '';
  /* v52(#11): 단색 선 SVG → 3D 글로시 컬러 게임 그래픽 아이콘 4종 (하늘 U턴 · 보라/황금 마법봉 · 주황/노랑 셔플 · 민트 위로 화살표) */
  const _tkIco = {
    undo: tkToolIconHtml('undo'),
    wand: tkToolIconHtml('wand'),
    shuffle: tkToolIconHtml('shuffle'),
    raise: tkToolIconHtml('raise')
  };
  root.querySelector('.v96-foot').innerHTML =
    '<div class="v96-tkitems">' +
      '<button type="button" class="v96-tkbtn undo" data-tk-item="undo" aria-label="되돌리기"><span class="tk-ico" aria-hidden="true">' + _tkIco.undo + '</span><i>3</i></button>' +
      '<button type="button" class="v96-tkbtn wand" data-tk-item="wand" aria-label="마법봉"><span class="tk-ico" aria-hidden="true">' + _tkIco.wand + '</span><i>1</i></button>' +
      '<button type="button" class="v96-tkbtn shuffle" data-tk-item="shuffle" aria-label="섞기"><span class="tk-ico" aria-hidden="true">' + _tkIco.shuffle + '</span><i>1</i></button>' +
      '<button type="button" class="v96-tkbtn raise" data-tk-item="raise" aria-label="올리기"><span class="tk-ico" aria-hidden="true">' + _tkIco.raise + '</span><i>1</i></button>' +
    '</div>';
  tkGuardToolIcons(root);
  /* v94(#55196): 한 줄 안내 — 블라인드 판은 ? 안내만, 일반 판은 황금 안내만(둘 다 붙이면 말줄임으로 잘림)
     v104(#56495): 실기기 「황금 3=보둘」 잘림 → 한 줄 말줄임 0 짧은 문구
     v113(#57602): 맨 아래 안내 바·빈칸 큰 바 완전 삭제 — 팁은 최초 1회 토스트로만 안내 */
  G.tip = G.cfg.blind ? '?는 위 비우면 열림 · 같은 3개' : (G.seq ? '같은 3개 모으기 · 황금=보너스' : '같은 3개 모으기 · 순서 자유');
  /* v127: 시작 직후 보드 중앙을 가리던 1회성 팁 토스트 제거 — 안내는 캔버스 빈칸·경고 배지와 도구 아이콘이 담당 */
  root.querySelectorAll('[data-tk-item]').forEach(b => b.addEventListener('click', () => tkItem(b.getAttribute('data-tk-item'))));
  RT.active = 'tileking'; RT.onDown = (x, y) => { const yy = y * G.H / (cv._tkTapH || G.H); tileTap(x, yy); }; RT.onMove = null; RT.onUp = null;
  cv._tkTapH = H_;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); G._meas = tkMeasure(G, G.H); setTimeout(() => { if (G.active) tkRelayout(G); }, 60);
  V96.startLoop('tileking', G, (dt) => tileStep(dt));
  tkSync(G);
  if (G.bonusStage) { try { V96.banner(G.root, '보너스 판! 클리어 코인 ×2', 'fever'); V96.confetti(G.root, 30, ['#FFE066', '#FFF3A8', '#FFB23A', '#FFFFFF']); } catch (e) {} }
}
function tkTrayRects(){ /* v66: 트레이 블록 설계 좌표(420폭 기준) — 그릴 때·히트 판정 모두 트레이 변환(균일 Kt)을 거친다
  v151(#44093): 임시 5칸과 같은 공용 슬롯 상자(44×40·r11·간격 4) — 두 줄 크기 100% 동일 */ const w = TK_SLOT_W, gap = TK_SLOT_GAP; const x0 = (420 - (7 * w + 6 * gap)) / 2; return Array.from({ length: 7 }, (_, i) => ({ x: x0 + i * (w + gap), y: TK_TRAY_Y, w: w, h: TK_SLOT_H })); }
/* v10.8(#45153): 트레이 위 임시 보관 — v10.9(?v=40): 3칸 → 5칸 확장 (420px 캔버스에 가지런히) */
const TK_RAISE_MAX = 5;
function tkRaiseRects(){ /* v151(#44093): 7칸 트레이와 공용 슬롯 상자(44×40·r11·간격 4) — 가로·세로·모서리 완전 통일 */ const w = TK_SLOT_W, gap = TK_SLOT_GAP; const x0 = (420 - (TK_RAISE_MAX * w + (TK_RAISE_MAX - 1) * gap)) / 2; return Array.from({ length: TK_RAISE_MAX }, (_, i) => ({ x: x0 + i * (w + gap), y: TK_RAISE_Y, w: w, h: TK_SLOT_H })); }
/* v82: 도구 4종(되돌리기·마법봉·섞기·올리기) 발동 쥬스 — 전용 토스트 + 컬러 섬광/확산 링(toolFx) + 색종이 + 파티클 + 효과음 */
const TK_TOOL_STYLE = {
  undo:    { label: '되돌리기!',   cols: ['#7FE0FF', '#B8F0FF', '#FFFFFF'],       sfx: 'cancel', conf: 14, n: 16 },
  wand:    { label: '마법봉 발동!', cols: ['#FFE14A', '#FF3D9C', '#3DE0FF', '#C58BFF'], sfx: 'boom',   conf: 32, n: 26 },
  shuffle: { label: '타일 섞기!',  cols: ['#FFD45E', '#FFF3A8', '#FF9A3C'],       sfx: 'flip',   conf: 22, n: 20 },
  raise:   { label: '위로 올리기!', cols: ['#8BE8BC', '#C9FFE3', '#37E07A'],       sfx: 'select', conf: 16, n: 16 }
};
function tkToolJuice(G, kind, opt){
  const st = TK_TOOL_STYLE[kind]; if (!st || !G) return;
  opt = opt || {};
  G.toolFx = { kind: kind, t: 0, dur: 0.62 }; G.toolUse = (G.toolUse || 0) + 1; G.lastTool = kind;
  try { V96.banner(G.root, opt.label || st.label, 'tk-tool tk-' + kind); } catch (e) {}
  try { V96.confetti(G.root, Math.min(14, st.conf), ['#FCFAF7', '#1E5B52', '#F4B63F']); } catch (e) {}
  try {
    const cx = opt.x != null ? opt.x : 210, cy = opt.y != null ? opt.y : tkTrayCy();
    for (let k = 0; k < Math.min(14, st.n); k++) { const a = (k / Math.min(14, st.n)) * TAU + Math.random() * 0.45; const sp = 70 + Math.random() * (kind === 'wand' ? 240 : 150); G.parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, grav: kind === 'raise' ? 110 : 340, life: 0.75, max: 0.75, c: ['#1E5B52', '#F4B63F', '#FCFAF7'][k % 3], r: rnd(2.2, 5.0) }); }
  } catch (e) {}
  try { V96.sfx(st.sfx); } catch (e) {}
}
function tkRaiseToggle(){
  const G = TK.G; if (!G || !G.active || G.over) return;
  if (G.raiseSlots.length) {
    /* 다시 내리기: 트레이 앞쪽으로 복원 */
    if (G.tray.length + G.raiseSlots.length > 7) { V96.sfx('err'); G.pops.push({ x: 210, y: tkRaisePopY(), text: '트레이 자리 부족!', c: '#E84545', t: 0, dur: 0.8 }); return; }
    { tkGoldArr(G); const _n = G.raiseSlots.length;
      /* v127: 내려온 타일에 새 토큰을 붙여 trayTok/trayPend/trayPop 길이를 트레이와 1:1 유지 + 되돌리기 기록 토큰 갱신 */
      const _rtoks = G.raiseToks || []; const _newToks = []; for (let i = 0; i < _n; i++) _newToks.push(++G._tokSeq);
      if (_rtoks.length) { for (const h of G.history) { const k2 = _rtoks.indexOf(h.tok); if (k2 >= 0) h.tok = _newToks[k2]; } }
      G.tray = G.raiseSlots.concat(G.tray); G.raiseSlots = []; G.trayGold = (G.raiseGold || []).slice(0, _n).concat(G.trayGold); while (G.trayGold.length < G.tray.length) G.trayGold.push(false); G.raiseGold = [];
      const _pend = G.trayPend || []; const _pop = G.trayPop || []; const _tok = G.trayTok || [];
      G.trayPend = new Array(_n).fill(false).concat(_pend); G.trayTok = _newToks.concat(_tok); G.trayPop = new Array(_n).fill(0.7).concat(_pop); G.raiseToks = [];
      /* v144: 다시 내리기 — 내려앉은 트레이 슬롯 위로 위쪽 꺾쇠 피드백 */
      try { G.toolSlotFx = { kind: 'raise', t: 0, dur: 0.42, slots: Array.from({ length: _n }, function(_, _i){ return _i; }), area: 'tray' }; } catch (e) {} }
    G.raiseT = 0.26;
    V96.sfx('action:tilePick'); V96.haptic(8); tkToolJuice(G, 'raise', { label: '다시 내렸어요!', x: 210, y: tkRaisePopY() }); tkSync(G); return;
  }
  if (!G.tray.length) { V96.sfx('err'); return; }
  if (G.items.raise <= 0) {
    if ((D.game.coins || 0) < G.raiseCost) { V96.sfx('err'); V96.banner(G.root, '코인 부족! (필요 ' + G.raiseCost + ')', 'warn'); return; }
    D.game.coins -= G.raiseCost; try { D.save(); } catch (e) {}
  } else G.items.raise--;
  const take = Math.min(TK_RAISE_MAX, G.tray.length);
  tkGoldArr(G); G.raiseSlots = G.tray.splice(0, take); G.raiseGold = G.trayGold.splice(0, take); G.raiseT = 0.3; G.raiseUsed++;
  /* v127: 올린 타일의 토큰·대기열도 함께 분리 (트레이 배열과 길이 1:1 유지) */
  G.raiseToks = (G.trayTok || []).splice(0, take); (G.trayPend || []).splice(0, take); (G.trayPop || []).splice(0, take);
  /* v144: 올리기 — 올라간 임시 보관 슬롯에 상승 꺾쇠 피드백 */
  try { G.toolSlotFx = { kind: 'raise', t: 0, dur: 0.42, slots: Array.from({ length: take }, function(_, _i){ return _i; }), area: 'raise' }; } catch (e) {}
  V96.haptic(8); tkToolJuice(G, 'raise', { x: 210, y: tkRaisePopY() }); G.pops.push({ x: 210, y: tkRaisePopY(), text: '쏙!', c: '#0F766E', t: 0, dur: 0.6 });
  tkSync(G);
}
function tkSync(G){
  G._dirty = true; /* v151: 상태 변화 = 다음 프레임 1회만 캔버스 재드로우 */
  const root = G.root; const cleared = G.tiles.filter(t => t.gone).length;
  const free = 7 - G.tray.length;
  const foot = root.querySelector('.v96-foot');
  const tipEl = foot.querySelector('.tk-tip'), slotEl = foot.querySelector('.tk-slots');
  const tip = free <= 2 ? '빈칸 부족! 같은 3개 모으기' : G.tip;
  /* v50(#48595): 텍스트 줄바꿈으로 하단 바 높이가 변해 보드가 위로 튀던 문제 — 한 줄 고정(textContent 변경만) */
  if (tipEl && tipEl.textContent !== tip) tipEl.textContent = tip;
  const slots = '빈칸 ' + free;
  if (slotEl && slotEl.textContent !== slots) slotEl.textContent = slots;
  foot.classList.toggle('tight', free <= 2);
  /* v127: 트레이 5~6칸 사용(빈칸 2·1) 경고 상태를 DOM에도 표기 */
  root.classList.toggle('tk-warn', free <= 2);
  root.classList.toggle('tk-danger', free <= 1);
  root.classList.toggle('urgent', G.time <= 10);
  const sc = root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · 남은 타일 ' + (G.tiles.length - cleared) + (G.feverT > 0 ? ' · FEVER ×2' : ''); if (tag.textContent !== tt) tag.textContent = tt;
  root.querySelectorAll('[data-tk-item]').forEach(b => {
    const k = b.getAttribute('data-tk-item'); const iEl = b.querySelector('i'); if (!iEl) return;
    if (k === 'raise') {
      const lbl = b.querySelector('.tk-raise-lbl'); if (lbl) lbl.textContent = G.raiseSlots.length ? '내리기' : G.items.raise ? '올리기' : G.raiseCost + '코인';
      iEl.textContent = G.raiseSlots.length ? String(G.raiseSlots.length) : String(G.items.raise);
      b.classList.toggle('on', G.raiseSlots.length > 0);
      iEl.hidden = !G.raiseSlots.length && !G.items.raise;
      b.disabled = !G.raiseSlots.length && (!G.tray.length || (!G.items.raise && (D.game.coins || 0) < G.raiseCost));
      b.classList.toggle('off', b.disabled);
      return;
    }
    iEl.textContent = G.items[k];
    b.disabled = !G.items[k] || (k === 'undo' && !G.history.length) || (k === 'wand' && !G.tray.length);
    b.classList.toggle('off', b.disabled);
  });
}
function tkItem(kind){
  const G = TK.G; if (!G || !G.active || G.over) return;
  if (kind === 'raise') { tkRaiseToggle(); return; }
  if (G.items[kind] <= 0) { V96.sfx('err'); return; }
  if (kind === 'undo') {
    /* v127: 되돌리기는 '지금 트레이(또는 임시 보관)에 실제로 남아 있는' 마지막 타일만 복원한다.
       마법봉·매치로 이미 사라진 기록을 되살리거나 같은 색의 다른 타일을 지우던 예외 방어 */
    let last = null, idx = -1, ri = -1;
    while (G.history.length) {
      const h = G.history[G.history.length - 1];
      let i = -1; if (h.tok != null && G.trayTok) i = G.trayTok.indexOf(h.tok);
      if (i >= 0) { last = G.history.pop(); idx = i; break; }
      const r = G.raiseSlots ? G.raiseSlots.lastIndexOf(h.trayEntry) : -1;
      if (r >= 0) { last = G.history.pop(); ri = r; break; }
      G.history.pop(); /* 이미 트레이·보관에서 사라진 기록은 버린다 */
    }
    if (!last) { V96.sfx('err'); tkSync(G); return; }
    tkGoldArr(G);
    /* v144: 되돌리기 시각 피드백 — 비워진 트레이 슬롯 딥틸 링 + 타일이 보드 제자리로 날아가는 고스트 비행 */
    try {
      const _tr0 = tkTrayRects(); const _xf0 = tkXf(); const _slotIdx = ri >= 0 ? ri : idx;
      const _rslot = ri >= 0 ? tkRaiseRects()[ri] : _tr0[idx];
      if (ri >= 0 ? G.raiseSlots[ri] != null : idx >= 0) G.toolSlotFx = { kind: 'undo', t: 0, dur: 0.42, slots: [_slotIdx], area: ri >= 0 ? 'raise' : 'tray' };
      if (_rslot && last.tile) {
        const _lr = tkLayout(G, last.tile);
        G.undoFly = { t: 0, dur: 0.34, type: last.trayEntry, x0: _xf0.tx + _xf0.Kt * (_rslot.x + _rslot.w / 2), y0: _xf0.ty + _xf0.Kt * (_rslot.y + _rslot.h / 2), x1: _xf0.ox + _xf0.Kx * (_lr.x + 23), y1: _xf0.oy + _xf0.Ky * (_lr.y + 23) };
      }
    } catch (e) {}
    if (idx >= 0) { if (G.trayPend && G.trayPend[idx]) { const _tk0 = G.trayTok[idx]; G.fly = G.fly.filter(f => f.tok !== _tk0); }
      G.tray.splice(idx, 1); G.trayGold.splice(idx, 1); if (G.trayPend) { G.trayPend.splice(idx, 1); G.trayTok.splice(idx, 1); G.trayPop.splice(idx, 1); } }
    else if (ri >= 0) { G.raiseSlots.splice(ri, 1); if (G.raiseToks) G.raiseToks.splice(ri, 1); if (G.raiseGold && ri < G.raiseGold.length) G.raiseGold.splice(ri, 1); }
    last.tile.gone = false; last.tile.pop = 0.4; G.items.undo--; tkRecompute(G); V96.haptic(8); tkToolJuice(G, 'undo', { x: 210, y: tkTrayCy() });
  } else if (kind === 'wand') {
    // 트레이에서 가장 많은 같은 타입 3개 제거(없으면 3개 모두 반짝 제거)
    const cnt = {}; G.tray.forEach(t => cnt[t] = (cnt[t] || 0) + 1);
    let best = -1, bn = 0; Object.keys(cnt).forEach(k => { if (cnt[k] > bn) { bn = cnt[k]; best = +k; } });
    let removed = 0; const _rmToks = []; const _rmSlots = [];
    tkGoldArr(G);
    /* v127: 지운 타일의 토큰을 전부 기록(착지 여부 무관) — 비행 취소·되돌리기 기록 정리 공용 */
    const _rmAt = (i) => { _rmSlots.push(i); if (G.trayTok) _rmToks.push(G.trayTok[i]); if (G.trayPend) { G.trayPend.splice(i, 1); G.trayTok.splice(i, 1); G.trayPop.splice(i, 1); } G.tray.splice(i, 1); G.trayGold.splice(i, 1); };
    if (bn >= 3) { for (let i = G.tray.length - 1; i >= 0 && removed < 3; i--) { if (G.tray[i] === best) { _rmAt(i); removed++; } } }
    else { removed = Math.min(3, G.tray.length); for (let k0 = 0; k0 < removed; k0++) _rmAt(0); }
    if (!removed) { V96.sfx('err'); return; }
    /* v144: 마법봉(유도 자석) 발동 — 비워진 슬롯 3칸에 허니 스파크가 튄다 */
    try { G.toolSlotFx = { kind: 'wand', t: 0, dur: 0.46, slots: _rmSlots.slice(), area: 'tray' }; } catch (e) {}
    if (_rmToks.length) G.fly = G.fly.filter(f => _rmToks.indexOf(f.tok) < 0);
    /* v127: 마법봉으로 지운 타일의 되돌리기 기록 제거 — 유령 타일 복원 방지 */
    if (_rmToks.length) G.history = G.history.filter(h => !(h.tok != null && _rmToks.indexOf(h.tok) >= 0));
    G.items.wand--; G.score += 80 * removed; tkToolJuice(G, 'wand', { x: 210, y: tkTrayCy() });
  } else if (kind === 'shuffle') {
    const alive = G.tiles.filter(t => !t.gone); const types = alive.map(t => t.type);
    for (let i = types.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = types[i]; types[i] = types[j]; types[j] = t; }
    alive.forEach((t, i) => { t.type = types[i]; t.pop = 0.4; });
    /* v89: 섞기 후에도 황금 보물 타일은 같은 타입 3개 세트 유지 — 새 세트 재지정 */
    alive.forEach(t => { t.gold = false; });
    G.goldIds = []; G.goldType = -1;
    { const byT = {}; alive.forEach(t => (byT[t.type] = byT[t.type] || []).push(t)); const ks = Object.keys(byT).filter(k => byT[k].length >= 3);
      if (ks.length) { const k = ks[(Math.random() * ks.length) | 0]; const pick = byT[k].slice(0, 3); pick.forEach(t => { t.gold = true; t.blind = false; }); G.goldIds = pick.map(t => t.id); G.goldType = +k; } }
    G.items.shuffle--; V96.haptic(10);
    /* v144: 섞기 — 보드를 가로지르는 빛 스윕 + 트레이 슬롯 사선 글린트 */
    try { G.toolSlotFx = { kind: 'shuffle', t: 0, dur: 0.42, slots: G.tray.map(function(_, _i){ return _i; }), area: 'tray' }; G.shuffleFx = { t: 0, dur: 0.36 }; } catch (e) {}
    tkToolJuice(G, 'shuffle', { x: 210, y: 230 });
  }
  tkSync(G);
  if (G.tray.length >= 7) tkLoseCheck(G);
}
function tkLoseCheck(G){
  if (G.tray.length >= 7) { V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); return true; }
  return false;
}
function tileTap(lx, ly){
  const G = TK.G; if (!G || !G.active || G.over) return;
  const xf = tkXf();
  /* v66: 임시 보관 5칸 탭 → 다시 내리기 (트레이 블록 변환으로 역산) */
  { const rx = (lx - xf.tx) / xf.Kt, ry = (ly - xf.ty) / xf.Kt; const rr = tkRaiseRects(); for (let i = 0; i < rr.length; i++) { const r = rr[i]; if (inRect(rx, ry, r.x, r.y, r.w, r.h)) { if (G.raiseSlots.length) tkRaiseToggle(); return; } } }
  /* v66: 보드 타일 — 보드 변환(Kx·Ky)으로 역산해 1:1 히트 판정 */
  const bx = (lx - xf.ox) / xf.Kx, by = (ly - xf.oy) / xf.Ky;
  // v10.1: 탭 지점에서 가장 위층(l 최대) 타일을 찾는다 — 가려진 타일이면 사라지지 않고 톡! 거절
  let top = null;
  for (const t of G.tiles) { if (t.gone) continue; const r = tkLayout(G, t); if (inRect(bx, by, r.x, r.y, r.w, r.h)) { if (!top || t.l > top.l || (t.l === top.l && t.r >= top.r)) top = t; } }
  if (!top) return;
  if (!top.free) {
    top.shakeT = 0.34; G.rejects = (G.rejects || 0) + 1;
    V96.sfx('err'); V96.haptic(14);
    { const tr0 = tkLayout(G, top); G.pops.push({ x: xf.ox + xf.Kx * (tr0.x + 23), y: xf.oy + xf.Ky * (tr0.y + 6), text: '톡!', c: '#1E5B52', t: 0, dur: 0.55 }); }
    try { bjTok(); } catch (e) {}
    return;
  }
  let hit = top;
  if (G.tray.length >= 7) return;
  hit.gone = true;
  /* v52(#12): 클릭 즉시 트레이에 그리지 않는다 — 슬롯은 'pending(예약)'만, 비행 도착 순간 pop-in 등장 */
  const _tok = ++G._tokSeq;
  tkGoldArr(G); G.tray.push(hit.type); G.trayGold.push(!!hit.gold); G.trayPend.push(true); G.trayTok.push(_tok); G.trayPop.push(0);
  G.history.push({ tile: hit, trayEntry: hit.type, tok: _tok });
  const r0 = tkLayout(G, hit); const _slotR = tkTrayRects()[G.tray.length - 1]; G.fly.push({ type: hit.type, gold: !!hit.gold, x0: xf.ox + xf.Kx * (r0.x + 23), y0: xf.oy + xf.Ky * (r0.y + 23), x1: xf.tx + xf.Kt * (_slotR.x + _slotR.w / 2), y1: xf.ty + xf.Kt * (_slotR.y + _slotR.h / 2), t: 0, dur: TK_FLY_DUR, tok: _tok, pc: 0 });
  G.tapPops = (G.tapPops || 0) + 1; /* v104(#56344): 타일 클릭 팝 탄성 카운트 */
  /* v170(#70537): 입체 들림 — 탭한 자리에서 작은 톡 파티클이 튀고, 비행 타일이 들려 올라가며 바닥 그림자가 따라온다 */
  G.lifts = (G.lifts || 0) + 1;
  try { for (let _k = 0; _k < 6; _k++) { const _a = (_k / 6) * TAU + Math.random() * 0.5; const _sp = 26 + Math.random() * 60; G.parts.push({ x: xf.ox + xf.Kx * (r0.x + 23), y: xf.oy + xf.Ky * (r0.y + 23), vx: Math.cos(_a) * _sp, vy: Math.sin(_a) * _sp - 36, grav: 200, life: 0.3, max: 0.3, c: ['#1E5B52', '#F4B63F', '#FCFAF7'][_k % 3], r: rnd(1.8, 3.4) }); } } catch (e) {}
  tkRecompute(G); G.score += 10; V96.sfx('action:tilePick'); V96.haptic(6);
  if (G._revealedN > 0) { G._revealedN = 0; try { V96.sfx('flip'); } catch (e) {} }
  /* 3매치 판정·승패 체크는 비행이 모두 도착한 뒤 tkResolveTray(G) 에서만 (연타 시 슬롯 꼬임 0) */
  tkSync(G);
}
/* v52(#12): 날아온 타일이 정확히 도착한 순간 트레이 타일을 pop-in 노출 + 3매치/승패 판정 */
function tkFlyLand(G, f){
  if (!G || !G.active || !f) return;
  if (f.tok != null && G.trayTok) { const idx = G.trayTok.indexOf(f.tok); if (idx >= 0) { G.trayPend[idx] = false; G.trayPop[idx] = 1; try { V96.haptic(4); } catch (e) {} } }
  tkResolveTray(G);
}
/* v104(#56344·#56363): 이중 스티커 POP 글씨 연결 — petland-pop-text.js 가 있으면 사용 */
function tkEnsurePopText(){
  if (window.CPL_POP || window.__cplPopReq) return;
  window.__cplPopReq = 1;
  try {
    const sc = document.querySelector('script[src*="petland-v96-games-b.js"]');
    const q = sc && sc.src.indexOf('?') >= 0 ? sc.src.slice(sc.src.indexOf('?')) : '';
    const el = document.createElement('script'); el.async = true; el.src = 'js/petland-pop-text.js' + q; (document.head || document.documentElement).appendChild(el);
  } catch (e) {}
}
function tkPop(text, sub, kind){
  try {
    const P = window.CPL_POP; const G = TK.G;
    if (!P || typeof P.show !== 'function' || !G || !G.cv) return false;
    const cr = G.cv.getBoundingClientRect();
    P.show(text, sub || '', kind || 'combo', cr.left + cr.width / 2, cr.top + cr.height * 0.36);
    return true;
  } catch (e) { return false; }
}
/* ---------------- v104(#56495 · 43639): 타일 트리오! 실기기 피드백 — 보드 매트 제거 · 도구 4종 불투명 #FAF8F4 통일 ---------------- */
const V104_TK_CSS = [
  'html.v104tk body #arcadePlay[data-game="tileking"] #tileHud .v96-stage,',
  'html.v104tk body #arcadePlay.v59[data-game="tileking"] #tileHud .v96-stage { background: transparent !important; background-image: none !important; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.undo,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.wand,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.shuffle,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.raise { flex: 0 0 46px !important; width: 46px !important; min-width: 46px !important; max-width: 46px !important; height: 46px !important; min-height: 46px !important; max-height: 46px !important; padding: 0 !important; border-radius: 50% !important; background: rgba(252, 250, 247, .66) !important; background-image: none !important; border: 0 !important; opacity: 1 !important; filter: none !important; box-shadow: 0 3px 10px rgba(8, 10, 24, .24), inset 0 1px 0 rgba(255, 255, 255, .60) !important; gap: 0 !important; }',
  /* v113(#57585·#57602·#57612): Tile Master 식 — 거대 흰 사각 박스 완전 삭제 → 44~46px 원형 아이콘 부스터 4개(차분한 반투명 1톤) + 우상단 작은 숫자 배지 + 한글 라벨 제거 */
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-foot { flex-direction: row !important; justify-content: center !important; align-items: center !important; gap: 0 !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-foot .v96-tkitems { display: flex !important; justify-content: center !important; align-items: center !important; gap: 14px !important; width: 100% !important; padding: 0 !important; box-sizing: border-box !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.off { opacity: .58 !important; filter: none !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.on { background: #1E5B52 !important; background-image: none !important; border: 0 !important; box-shadow: 0 3px 10px rgba(8, 10, 24, .28), inset 0 0 0 2px rgba(255, 255, 255, .55) !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.on .tk-ico img.tk-img { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .45)) brightness(1.12) !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-lbl,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-raise-lbl { display: none !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-ico { width: 28px !important; height: 28px !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-ico img.tk-img { width: 28px !important; height: 28px !important; object-fit: contain !important; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .50)) brightness(1.12) !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn i { top: -2px !important; right: -2px !important; background: #1E5B52 !important; border: 1.5px solid rgba(255, 255, 255, .92) !important; color: #FCFAF7 !important; font: 900 10px/1 \'Jalnan\', sans-serif !important; min-width: 17px !important; height: 17px !important; line-height: 14px !important; padding: 0 4px !important; box-sizing: border-box !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.on i { background: #FCFAF7 !important; color: #1E5B52 !important; border-color: #1E5B52 !important; }',
  'html.v104tk body #arcadePlay #tileHud .v96-foot .tk-footline, html.v104tk body #arcadePlay.v59 #tileHud .v96-foot .tk-footline { display: none !important; }',
  /* v111(#57317): 하단 과다 여백 압축 — 화면 하단 58px → 8px, 안내줄↔도구 8px, 도구↔보드 8px (하단부터 10/8px 촘촘 스택) */
  'html.v104tk body #arcadePlay.v59[data-game="tileking"] #tileHud .v96-screen,',
  'html.v104tk body #arcadePlay[data-game="tileking"] #tileHud .v96-screen { padding: calc(var(--v59-top) + 8px) 9px max(8px, env(safe-area-inset-bottom, 0px)) !important; gap: 8px !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-foot, html.v104tk body #arcadePlay #tileHud .v96-foot { gap: 8px !important; }',
  /* v111(#57317): 밝은 크림/흰 알약 안 글씨(점수·타일) 드롭섀도우 제거 — 선명한 딥틸 #1E5B52 · 다크 #1A2B29 (밤하늘 타이머 01:13 만 미세 그림자 유지) */
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-chip { text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-chip em { color: #1A2B29 !important; text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-chip b { color: #1E5B52 !important; text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-lv { text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-center span { color: #5A4326 !important; text-shadow: none !important; }', /* v155: 크림 배경에서 흰 글씨로 묻히던 세로 부제를 가로와 같은 #5A4326 로 */
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-center b,',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-center b.low { text-shadow: 0 1px 2px rgba(8, 12, 30, .55) !important; }',
  /* ================= v151(#44093): 타일 트리오! 리뉴얼 CSS =================
     ① 두 트레이(5칸·7칸) 공용 슬롯 상자 토큰 — JS TK_SLOT_W/H/R/GAP 과 1:1 (가로 44 · 세로 40 · r11 · 간격 4)
     ② 44093: 배경에 묻혀 보이던 하단 부스터 4종 → 밝은 웜크림 46px 원 + 딥틸 배지로 시인성 회복
        (v120 슬림 32px rgba(16,24,32,.30) 을 ID 3중 반복 셀렉터로 정확히 이긴다) */
  'html.v104tk body #arcadePlay.v59 #tileHud { --tk-slot-w: 44px; --tk-slot-h: 40px; --tk-slot-r: 11px; --tk-slot-gap: 4px; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkitems { gap: 14px !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn { flex: 0 0 46px !important; width: 46px !important; min-width: 46px !important; max-width: 46px !important; height: 46px !important; min-height: 46px !important; max-height: 46px !important; border-radius: 50% !important; border: 0 !important; background: #FFF8EC !important; background-image: linear-gradient(180deg, #FFFDF8 0%, #F7E9D2 100%) !important; box-shadow: 0 3px 10px rgba(8, 10, 36, .46), inset 0 1px 0 rgba(255, 255, 255, .95), inset 0 -2px 0 rgba(30, 91, 82, .16) !important; opacity: 1 !important; filter: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn .tk-ico { width: 28px !important; height: 28px !important; flex: 0 0 28px !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn .tk-ico img.tk-img { width: 28px !important; height: 28px !important; filter: drop-shadow(0 1px 1.5px rgba(12, 22, 34, .42)) !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn i { top: -4px !important; right: -5px !important; min-width: 18px !important; height: 18px !important; min-height: 18px !important; padding: 0 4px !important; border-radius: 999px !important; background: #1E5B52 !important; color: #FFF8EC !important; border: 1.5px solid #FFF8EC !important; box-shadow: 0 2px 5px rgba(8, 10, 36, .35) !important; font: 900 10.5px/15px \'Jalnan\', sans-serif !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.on { background: #1E5B52 !important; background-image: none !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.on i { background: #FFF8EC !important; color: #1E5B52 !important; border-color: #1E5B52 !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.off { opacity: .42 !important; filter: none !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn:active { background: #F3E2C8 !important; box-shadow: 0 1px 4px rgba(8, 10, 36, .40), inset 0 1px 0 rgba(255, 255, 255, .9) !important; }'
].join('\n');
function injectV104TileKingStyle(){
  try {
    document.documentElement.classList.add('v104tk');
    if (document.getElementById('v104TileKingStyle')) return;
    const st = document.createElement('style'); st.id = 'v104TileKingStyle'; st.textContent = V104_TK_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}
function tkResolveTray(G){
  if (!G || !G.active || G.over) return;
  if (G.trayPend && G.trayPend.some(Boolean)) return; /* 아직 날아오는 타일이 있으면 대기 (안전) */
  // 3매치 확인 — v10.8(#45153): 3스테이지부터 '연속 순서 매치' (트레이 안에 인접 [A][A][A] 나란히 붙어야 팡!)
  let matchedTy = -1, matchedAt = -1;
  if (G.seq) {
    for (let i = 0; i <= G.tray.length - 3; i++) { if (G.tray[i] === G.tray[i + 1] && G.tray[i + 1] === G.tray[i + 2]) { matchedTy = G.tray[i]; matchedAt = i; break; } }
  } else {
    const cnt = {}; G.tray.forEach(t => cnt[t] = (cnt[t] || 0) + 1); const mk = Object.keys(cnt).find(k => cnt[k] >= 3); if (mk != null) matchedTy = +mk;
  }
  if (matchedTy >= 0) {
    const ty = matchedTy; tkGoldArr(G); let _goldN = 0; const _mSlots = []; /* v144: 합체 비행이 시작될 트레이 슬롯 기록 */
    const _preToks = G.trayTok ? G.trayTok.slice() : null; /* v170: 빠지기 전 토큰 순서 → 남은 타일 탄성 재정렬 오프셋 계산용 */
    if (G.seq) { for (let _gi = matchedAt; _gi < matchedAt + 3; _gi++) { if (G.trayGold[_gi]) _goldN++; _mSlots.push(_gi); } G.tray.splice(matchedAt, 3); G.trayGold.splice(matchedAt, 3); if (G.trayPend) { G.trayPend.splice(matchedAt, 3); G.trayTok.splice(matchedAt, 3); G.trayPop.splice(matchedAt, 3); } }
    else { let rm = 0; for (let i = G.tray.length - 1; i >= 0 && rm < 3; i--) { if (G.tray[i] === ty) { if (G.trayGold[i]) _goldN++; _mSlots.push(i); G.tray.splice(i, 1); G.trayGold.splice(i, 1); if (G.trayPend) { G.trayPend.splice(i, 1); G.trayTok.splice(i, 1); G.trayPop.splice(i, 1); } rm++; } } _mSlots.sort(function(a, b){ return a - b; }); }
    /* v144: 3매치 순간 — 트레이 3장이 가운데 슬롯으로 날아가 합체 스파크 (합체 연출 시작) */
    G.trayMatchFx = { t: 0, dur: 0.44, slots: _mSlots.slice(), type: ty, goldN: _goldN, combo: (G.combo || 0) + 1 };
    /* v170(#70537): 3개 합체 — 트레이 중앙 반짝 스파크 파티클 + 남은 타일 탄성 재정렬 시작 */
    try {
      tkTrayShiftApply(G, _preToks);
      const _spx = 210, _spy = tkTrayCy();
      for (let _k = 0; _k < 10; _k++) { const _a = (_k / 10) * TAU + Math.random() * 0.3, _sp = 60 + Math.random() * 150; G.parts.push({ x: _spx, y: _spy, vx: Math.cos(_a) * _sp, vy: Math.sin(_a) * _sp - 60, grav: 260, life: 0.5, max: 0.5, c: ['#FFE066', '#FFF8EC', '#F4B63F'][_k % 3], r: rnd(2.2, 4.4) }); }
    } catch (e) {}
    /* v82: 연쇄 3매칭 콤보·피버 손맛 — 3초 콤보 윈도우 · 2/3/4콤보 배너 상승 · 콤보 게이지 100%에서 5초 점수 ×2 피버 */
    /* v104(#56344): 연속 제거 콤보 유지 3.5초 · 5연속마다 셔플 무료 +1 + 보너스 점수 */
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.comboT = 3.5;
    /* v162: 3연속 매치 체인 — 7슬롯 트레이 위를 왼쪽→오른쪽으로 훑는 부드러운 반짝임(0.72s) 동반 */
    if (G.combo >= 3) G.trayShimmerFx = { t: 0, dur: 0.72, n: G.combo, slots: [0, 1, 2, 3, 4, 5, 6] };
    const _fMul = G.feverT > 0 ? 2 : 1; const _gain = (60 + G.combo * 15) * _fMul; G.score += _gain;
    if (G.combo % 5 === 0) {
      const _mBonus = 150 + G.combo * 30; G.score += _mBonus;
      G.items.shuffle = (G.items.shuffle || 0) + 1; G.comboMile = (G.comboMile || 0) + 1;
      G.comboMilestone = { n: G.combo, bonus: _mBonus };
      const _mPop = tkPop('콤보 ×' + G.combo + '!', '셔플 +1 · +' + _mBonus, 'levelup');
      if (!_mPop) { try { V96.banner(G.root, G.combo + '연속 콤보! 셔플 +1 · 보너스 +' + _mBonus, 'fever'); } catch (e) {} }
      try { V96.sfx('jingle'); V96.haptic([16, 26, 16]); V96.confetti(G.root, 14, ['#FCFAF7', '#1E5B52', '#F4B63F']); } catch (e) {}
    }
    /* v89: 황금 보물 타일 보너스 — 세트(3개) 매칭 시 보너스 코인 + 도구 1회 랜덤 충전 + 피버 게이지 +35%! */
    if (_goldN >= 3) {
      G.goldDone = (G.goldDone || 0) + 1; G.goldMatched = (G.goldMatched || 0) + 3;
      const _gCoins = 30; G.goldCoins = (G.goldCoins || 0) + _gCoins; G.score += 150;
      try { if (D.game) { D.game.coins = (D.game.coins || 0) + _gCoins; if (D.save) D.save(); } } catch (e) {}
      const _tkKeys = ['undo', 'wand', 'shuffle', 'raise']; const _tkGot = _tkKeys[(Math.random() * _tkKeys.length) | 0];
      G.items[_tkGot] = (G.items[_tkGot] || 0) + 1; G.lastGoldTool = _tkGot;
      G.feverPts = Math.min(100, (G.feverPts || 0) + 35);
      G.goldFx = { t: 0, dur: 1.05, tool: _tkGot, coins: _gCoins };
      V96.banner(G.root, '황금 보물 완성! 코인 +30 · ' + ({ undo: '되돌리기', wand: '마법봉', shuffle: '섞기', raise: '올리기' }[_tkGot]) + ' +1', 'fever');
      try { V96.confetti(G.root, 14, ['#FCFAF7', '#1E5B52', '#F4B63F']); V96.haptic([16, 26, 16]); V96.sfx('jingle'); } catch (e) {}
      try { const cr2 = G.cv.getBoundingClientRect(); D.FX.boom({ x: cr2.left + cr2.width / 2, y: cr2.top + cr2.height * 0.62, intensity: 1.9, text: '보물 +30', color: '#FFE066', sound: 'fever', spread: 1.25 }); } catch (e) {}
    } else if (_goldN > 0) {
      const _gpc = _goldN * 8; G.goldCoins = (G.goldCoins || 0) + _gpc; G.score += _gpc * 2;
      try { if (D.game) { D.game.coins = (D.game.coins || 0) + _gpc; if (D.save) D.save(); } } catch (e) {}
      G.feverPts = Math.min(100, (G.feverPts || 0) + _goldN * 8);
      try { V96.banner(G.root, '황금 타일 ×' + _goldN + ' · 코인 +' + _gpc, ''); } catch (e) {}
    }
    G.comboFx = { t: 0, dur: 0.95, n: G.combo, gain: _gain, col: TK_TYPES[ty].c, fever: G.feverT > 0 };
    V96.sfx('action:tileMatch', G.combo+1); V96.haptic(G.combo >= 3 ? [14, 22, 16] : 16); V96.confetti(G.root, Math.min(14, 8 + G.combo * 2), ['#FCFAF7', '#1E5B52', '#F4B63F']); /* v94: DESIGN-RULES 1톤 · 콘페티 ≤14 */
    /* v144: 오디오 연동 — 기존 GameAudio.m3Combo 만 안전 호출 (3콤보 이상 계단식 화음 · audio.js 무접촉) */
    try { const _GA = window.GameAudio; if (_GA && G.combo >= 3 && typeof _GA.m3Combo === 'function') _GA.m3Combo(Math.min(8, G.combo)); } catch (e) {}
    try { const tr0 = tkTrayRects(); const xf = tkXf(); const lx = xf.tx + xf.Kt * (tr0[3].x + tr0[3].w / 2), ly = tkTrayCy(); const cr = G.cv.getBoundingClientRect(); D.FX.boom({ x: (cr.left + lx / G.W * cr.width), y: (cr.top + ly / G.H * cr.height), intensity: G.combo >= 4 ? 1.8 : G.combo >= 2 ? 1.4 : 1.0, text: '', color: G.feverT > 0 ? '#FFE066' : TK_TYPES[ty].c, sound: 'boom', spread: G.combo >= 2 ? 1.0 : 0.8, shake: false }); /* v144: 팝업 문구는 캔버스 +COMBO! 배지가 단독 표시 — 중복 '매치!' 스티커 제거(합체 스파크 가림 0) */ } catch (e) {}
    if (G.combo >= 4) V96.banner(G.root, 'FEVER COMBO ×' + G.combo + '!', 'fever');
    else if (G.combo === 3) V96.banner(G.root, 'TRIPLE COMBO ×3!', 'fever');
    else if (G.combo === 2) V96.banner(G.root, 'DOUBLE COMBO ×2!', '');
    G.feverPts = (G.feverPts || 0) + 28 + G.combo * 9;
    if (G.feverPts >= 100 && !(G.feverT > 0)) { G.feverPts = 0; G.feverT = 5.0; G.feverN = (G.feverN || 0) + 1; G.score += 50; try { V96.fever(G.root, true, '연쇄 콤보 피버! 점수 ×2 · 5초'); } catch (e) {} G.toolFx = { kind: 'fever', t: 0, dur: 0.7 }; G.comboFx = { t: 0, dur: 0.95, n: G.combo, gain: _gain, col: TK_TYPES[ty].c, fever: true }; }
    for (let k = 0; k < (G.combo >= 3 ? 16 : 10); k++) G.parts.push({ x: 210, y: tkTrayCy(), vx: rnd(-170, 170), vy: rnd(-240, -40), life: 0.75, max: 0.75, c: ['#1E5B52', '#F4B63F', '#FCFAF7'][k % 3], r: rnd(2, 5.0) }); /* v94: 1톤 파티클 */
    // history 무효화(매치로 사라진 타일)
    G.history = G.history.filter(h => !h.tile.gone || G.tray.includes(h.trayEntry) || G.raiseSlots.includes(h.trayEntry));
  } else if (G.combo > 0 && (G.comboT || 0) <= 0) { G.combo = 0; }
  tkSync(G);
  const left = G.tiles.filter(t => !t.gone).length;
  if (left === 0) {
    G.score += G.items.undo * 30 + Math.round(G.time) * 5;
    /* v89: 5의 배수(챕터 보스/보너스 판) 클리어 → 보상 코인 ×2 강조 + 팡파르! */
    let _winCoins = 34 + G.stage * 7 + Math.round(G.score / 8); const _bonus = (G.stage % 5 === 0);
    if (_bonus) {
      _winCoins *= 2; G.bonusCoins = _winCoins;
      try { V96.banner(G.root, '챕터 보너스! 코인 ×2', 'fever'); } catch (e) {}
      try { V96.confetti(G.root, 14, ['#FCFAF7', '#1E5B52', '#F4B63F']); V96.sfx('jingle'); V96.haptic([18, 30, 18]); } catch (e) {}
      try { D.FX.boom({ x: (window.innerWidth || 390) / 2, y: (window.innerHeight || 844) * 0.4, intensity: 2.0, text: 'COIN ×2!', color: '#FFE066', sound: 'fever', spread: 1.3 }); } catch (e) {}
    }
    V96.end('tileking', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: _winCoins, bonus: _bonus ? '챕터 보너스! 코인 ×2' : null, bonusCoins: _bonus ? 2 : 1, bonusStage: _bonus, xp: 18 + G.stage * 3 + (_bonus ? 12 : 0), score: G.score, maxCombo: G.bestCombo });
    return;
  }
  if (G.tray.length >= 7) tkLoseCheck(G);
  // 모든 무료 타일이 사라졌는데 남았으면? (없어야 함) — 안전장치
  if (left > 0 && !G.tiles.some(t => !t.gone && t.free)) { V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
}
/* v151(#44093): 타일 트리오! 속도 — 턴제 퍼즐이라 정지 중에는 캔버스를 다시 그리지 않는다.
   비행·파티클·팝·도구/콤보/피버·합체·위험 펄스 같은 애니메이션이 있을 때만 매 프레임 재드로우,
   60fps 풀캔버스(630×~1000+) 클리어·42장 drawImage 반복을 없질어 CPU/GPU 체감을 크게 낮춘다. */
function tkAnimating(G){
  if (!G) return false;
  if (G.fly.length || G.parts.length || G.pops.length) return true;
  if (G.toolFx || G.comboFx || G.goldFx || G.trayMatchFx || G.trayShimmerFx || G.toolSlotFx || G.shuffleFx || G.undoFly) return true;
  if (G.trayPop) { for (let i = 0; i < G.trayPop.length; i++) if (G.trayPop[i] > 0) return true; }
  if (G.raiseT > 0 || G.feverT > 0) return true;
  if (7 - G.tray.length <= 2) return true; /* 빈칸 2칸 이하 — 트레이 경고 호흡 펄스가 계속 돈다 */
  for (let i = 0; i < G.tiles.length; i++) { const t = G.tiles[i]; if (t.pop > 0 || t.shakeT > 0 || t.revealT > 0) return true; }
  if (G.trayShift) { for (let i = 0; i < G.trayShift.length; i++) if (Math.abs(G.trayShift[i] || 0) > 0.05) return true; } /* v170: 탄성 재정렬 중에는 재드로우 */
  return false;
}
function tileStep(dt){
  const G = TK.G; if (!G || !G.active) return;
  if (!(dt > 0)) dt = 0.016; else if (dt > 0.05) dt = 0.05; /* v94(#55196): dt 클램프 <= 0.05s — 프레임 튐에도 비행 보간 일정 */
  if (!G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); } }
  const _landed = []; for (const f of G.fly) { f.t += dt; if (f.pc != null) f.pc += dt; } G.fly = G.fly.filter(f => { if (f.t >= (f.dur || TK_FLY_DUR)) { _landed.push(f); return false; } return true; });
  for (const f of _landed) { try { tkFlyLand(G, f); } catch (e) {} if (G.over) break; }
  if (G.trayPop) for (let i = 0; i < G.trayPop.length; i++) { if (G.trayPop[i] > 0) G.trayPop[i] = Math.max(0, G.trayPop[i] - dt * 7); }
  try { tkTrayShiftStep(G, dt); } catch (e) {} /* v170: 트레이 탄성 재정렬 스프링 */
  /* v82: 콤보 윈도우(3초) · 피버 타이머(5초) · 도구/콤보 플래시 타이머 */
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) { G.comboT = 0; G.combo = 0; } }
  if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) { try { V96.fever(G.root, false); } catch (e) {} } }
  if (G.toolFx) { G.toolFx.t += dt; if (G.toolFx.t >= G.toolFx.dur) G.toolFx = null; }
  if (G.comboFx) { G.comboFx.t += dt; if (G.comboFx.t >= G.comboFx.dur) G.comboFx = null; }
  if (G.goldFx) { G.goldFx.t += dt; if (G.goldFx.t >= G.goldFx.dur) G.goldFx = null; }
  /* v144: 3매치 합체 비행 · 도구 슬롯 피드백 · 섞기 스윕 · 되돌리기 고스트 타이머 */
  for (const _fk of ['trayMatchFx', 'trayShimmerFx', 'toolSlotFx', 'shuffleFx', 'undoFly']) { const _fx = G[_fk]; if (_fx) { _fx.t += dt; if (_fx.t >= _fx.dur) G[_fk] = null; } }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav != null ? p.grav : 340) * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.tiles) { if (t.pop > 0) t.pop = Math.max(0, t.pop - dt * 2); if (t.shakeT > 0) t.shakeT = Math.max(0, t.shakeT - dt); if (t.revealT > 0) t.revealT = Math.max(0, t.revealT - dt); }
  if (G.raiseT > 0) G.raiseT = Math.max(0, G.raiseT - dt);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < q.dur);
  /* v151: 더티 · 애니메이션 · 직전 프레임 애니 중 하나면 1회 재드로우 — 정지 상태 재드로우 0 */
  const _anim = tkAnimating(G);
  if (_anim || G._wasAnim || G._dirty) { G._dirty = false; tileDraw(); }
  G._wasAnim = _anim;
  if (G.displaySecond !== Math.ceil(G.time)) { G.displaySecond = Math.ceil(G.time); tkSync(G); }
}
/* v10.0: 24종 타일 — 기존 12 + v100-extra 12 (cherry/shell/key/crown/mushroom/acorn/feather/compass/potion/gem/clover/snowflake) */
const TK_SPR = ['tile-cake', 'tile-cat', 'tile-bell', 'tile-fish', 'tile-star', 'tile-donut', 'tile-teacup', 'tile-macaron', 'tile-butterfly', 'tile-lantern', 'tile-moonflower', 'tile-ribbon',
  'v100-extra/tile-cherry', 'v100-extra/tile-shell', 'v100-extra/tile-key', 'v100-extra/tile-crown', 'v100-extra/tile-mushroom', 'v100-extra/tile-acorn', 'v100-extra/tile-feather', 'v100-extra/tile-compass', 'v100-extra/tile-potion', 'v100-extra/tile-gem', 'v100-extra/tile-clover', 'v100-extra/tile-snowflake'];
TK_SPR.forEach(n => { try { V96.mgImg(n); } catch (e) {} });
const TK_EXT = [
  { ko: '체리', c: '#ff5a6a', l: '#ffb8c0', d: '#a81a2a' }, { ko: '조개', c: '#ffb3d1', l: '#ffe0ee', d: '#b05a80' }, { ko: '열쇠', c: '#ffd45e', l: '#fff2b0', d: '#a87a10' }, { ko: '왕관', c: '#ffe14a', l: '#fff8c0', d: '#b09000' },
  { ko: '버섯', c: '#ff6a4a', l: '#ffb8a0', d: '#a82a10' }, { ko: '도토리', c: '#b47a3a', l: '#e6c08a', d: '#6a4010' }, { ko: '깃털', c: '#8fd0ff', l: '#d8f0ff', d: '#2a78b0' }, { ko: '나침반', c: '#c9a25a', l: '#f0d8a8', d: '#7a5a20' },
  { ko: '포션', c: '#c06cff', l: '#e8c8ff', d: '#6a2aa8' }, { ko: '보석', c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }, { ko: '클로버', c: '#5fe07a', l: '#c0ffcf', d: '#238b3e' }, { ko: '눈꽃', c: '#bfe8ff', l: '#f0faff', d: '#5a9ac0' }
];
TK_EXT.forEach((e, i) => { TK_TYPES.push(Object.assign({ face: 'x' + i }, e)); });
function tkFace(x, cx, cy, r, ty){
  const _nm = TK_SPR[ty % TK_SPR.length]; const _T24 = TK_TYPES[ty % TK_TYPES.length];
  // v9.7: 6종 글로시 일러스트 타일 페이스 스프라이트
  if (_nm && V96.mgDraw(x, _nm, cx, cy, r * 2.06, r * 2.06, 1)) return;
  const T = _T24;
  V96.rr(x, cx - r, cy - r, r * 2, r * 2, r * 0.42); x.fillStyle = T.c; x.fill(); x.lineWidth = 1.6; x.strokeStyle = 'rgba(60,52,110,.3)'; x.stroke();
  V96.rr(x, cx - r * 0.78, cy - r * 0.8, r * 1.56, r * 0.42, r * 0.24); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
  x.fillStyle = P.ink;
  x.beginPath(); x.arc(cx - r * 0.36, cy - r * 0.08, r * 0.13, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.36, cy - r * 0.08, r * 0.13, 0, TAU); x.fill();
  x.lineWidth = 2.6; x.strokeStyle = P.ink; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy + r * 0.12, r * 0.28, 0.15, Math.PI - 0.15); x.stroke();
  if (T.face === 'panda') { x.fillStyle = P.ink; x.beginPath(); x.ellipse(cx - r * 0.42, cy - r * 0.16, r * 0.24, r * 0.2, 0.4, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx + r * 0.42, cy - r * 0.16, r * 0.24, r * 0.2, -0.4, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - r * 0.36, cy - r * 0.08, r * 0.08, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.36, cy - r * 0.08, r * 0.08, 0, TAU); x.fill(); }
  if (T.face === 'bunny') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.ellipse(cx - r * 0.3, cy - r * 0.95, r * 0.18, r * 0.42, -0.15, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.ellipse(cx + r * 0.3, cy - r * 0.95, r * 0.18, r * 0.42, 0.15, 0, TAU); x.fill(); x.stroke(); }
  if (T.face === 'frog') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.arc(cx - r * 0.42, cy - r * 0.72, r * 0.24, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(cx + r * 0.42, cy - r * 0.72, r * 0.24, 0, TAU); x.fill(); x.stroke(); }
  if (T.face === 'cat' || T.face === 'fox') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx - r * 0.7, cy - r * 0.5); x.lineTo(cx - r * 0.5, cy - r * 1.02); x.lineTo(cx - r * 0.18, cy - r * 0.72); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(cx + r * 0.7, cy - r * 0.5); x.lineTo(cx + r * 0.5, cy - r * 1.02); x.lineTo(cx + r * 0.18, cy - r * 0.72); x.closePath(); x.fill(); x.stroke(); }
}
/* v94(?v=94, #55196): 타일·아이콘 오프스크린 1회 베이크 — 매 프레임 42장의 shadowBlur·베벨·이미지 draw 제거 → 60fps 매끈 */
const TK_BAKE_PAD = 10, TK_BAKE_B = 2, TK_BAKE_BOX = 46 + TK_BAKE_PAD * 2; /* 논리 66×66 (타일 46 + 그림자 여백 10) */
function tkBakeCv(w, h, draw){
  const c = document.createElement('canvas'); c.width = Math.round(w * TK_BAKE_B); c.height = Math.round(h * TK_BAKE_B);
  const x = c.getContext('2d'); x.setTransform(TK_BAKE_B, 0, 0, TK_BAKE_B, 0, 0); draw(x); return c;
}
/* v111(#57317): 가려진 타일 = 완전 불투명 + 진한 쿨그레이 딤 덮개 rgba(38,44,62,.42) + 그림자 축소(blur 6→2·alpha .26→.10)
   기존 globalAlpha 0.56 반투명은 뒤 밤하늘 성채가 비쳐 유령처럼 겹쳐 보였음(43661) → 타일 자체를 딤 처리해 '눌릴 수 없음'만 명확히 */
function tkBakeTileCv(ty, gold, dim){
  return tkBakeCv(TK_BAKE_BOX, TK_BAKE_BOX, function(x){
    const ox = TK_BAKE_PAD, oy = TK_BAKE_PAD;
    x.save(); x.shadowColor = dim ? 'rgba(30,58,52,.10)' : 'rgba(30,58,52,.26)'; x.shadowBlur = dim ? 2 : 6; x.shadowOffsetY = dim ? 1 : 2;
    V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = '#FFFDF9'; x.fill(); x.restore();
    V96.rr(x, ox, oy, 46, 46, 12); x.lineWidth = 1.4; x.strokeStyle = 'rgba(30,91,82,.22)'; x.stroke();
    V96.rr(x, ox + 4, oy + 4, 38, 14, 8); x.fillStyle = 'rgba(255,255,255,.80)'; x.fill();
    x.save(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(ox + 12, oy + 2.2); x.lineTo(ox + 34, oy + 2.2); x.stroke(); x.restore();
    /* v185: 탱글한 타일 질감 — 1회 베이크(런타임 비용 0) 대각선 광택 + 하단 베벨 음영 + 채도 대비 */
    try {
      const _gg = x.createLinearGradient(ox + 2, oy + 2, ox + 44, oy + 44); _gg.addColorStop(0, 'rgba(255,255,255,.42)'); _gg.addColorStop(0.40, 'rgba(255,255,255,0)'); _gg.addColorStop(1, 'rgba(40,60,72,.16)');
      V96.rr(x, ox + 1, oy + 1, 44, 44, 11); x.fillStyle = _gg; x.fill();
      x.save(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(ox + 9, oy + 44.2); x.lineTo(ox + 37, oy + 44.2); x.stroke(); x.restore();
      x.save(); V96.rr(x, ox + 3, oy + 3, 40, 40, 10); x.clip && x.clip(); /* 클리핑 가능한 ctx 만 — 광택이 테두리 밖으로 안 나가게 */
      const _gg2 = x.createLinearGradient(ox + 8, oy + 8, ox + 30, oy + 30); _gg2.addColorStop(0, 'rgba(255,255,255,.16)'); _gg2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = _gg2; x.fillRect(ox + 3, oy + 3, 40, 40); x.restore();
    } catch (e) {}
    tkFace(x, ox + 23, oy + 24.5, 18.5, ty);
    if (gold) {
      x.save(); x.lineWidth = 2.2; x.strokeStyle = '#F4B63F'; V96.rr(x, ox + 1.2, oy + 1.2, 43.6, 43.6, 11); x.stroke();
      x.fillStyle = '#F4B63F'; x.beginPath(); x.moveTo(ox + 37, oy + 8); x.lineTo(ox + 39.2, oy + 10.2); x.lineTo(ox + 37, oy + 12.4); x.lineTo(ox + 34.8, oy + 10.2); x.closePath(); x.fill();
      x.restore();
    }
    if (dim) {
      x.save(); V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = 'rgba(38,44,62,.42)'; x.fill();
      x.lineWidth = 1.4; x.strokeStyle = 'rgba(26,43,41,.30)'; V96.rr(x, ox + .7, oy + .7, 44.6, 44.6, 11.3); x.stroke(); x.restore();
    }
  });
}
function tkBakeBlindCv(dim){
  return tkBakeCv(TK_BAKE_BOX, TK_BAKE_BOX, function(x){
    const ox = TK_BAKE_PAD, oy = TK_BAKE_PAD;
    x.save(); x.shadowColor = dim ? 'rgba(30,58,52,.12)' : 'rgba(30,58,52,.28)'; x.shadowBlur = dim ? 2 : 6; x.shadowOffsetY = dim ? 1 : 2;
    V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = '#1E5B52'; x.fill(); x.restore();
    V96.rr(x, ox + 4, oy + 4, 38, 14, 8); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
    x.save(); x.fillStyle = '#FCFAF7'; x.font = "800 24px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('?', ox + 23, oy + 24.5); x.restore();
    if (dim) { x.save(); V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = 'rgba(38,44,62,.42)'; x.fill(); x.restore(); }
  });
}
function tkBakeFaceCv(r, ty){ return tkBakeCv(46, 46, function(x){ tkFace(x, 23, 23, r, ty); }); }
function tkBake(G){
  const NT = Math.max(1, Math.min(TK_TYPES.length, Math.max((G.cfg && G.cfg.types) || 5, 1)));
  const spr = { tile: [[], []], dim: [[], []], faceTray: [], faceRaise: [], faceFly: [], blind: null, blindDim: null };
  for (let ty = 0; ty < NT; ty++) { spr.tile[0].push(tkBakeTileCv(ty, false)); spr.tile[1].push(tkBakeTileCv(ty, true)); spr.dim[0].push(tkBakeTileCv(ty, false, true)); spr.dim[1].push(tkBakeTileCv(ty, true, true)); spr.faceTray.push(tkBakeFaceCv(17, ty)); spr.faceRaise.push(tkBakeFaceCv(17, ty)); spr.faceFly.push(tkBakeFaceCv(20, ty)); }
  spr.blind = tkBakeBlindCv(false); spr.blindDim = tkBakeBlindCv(true); G._spr = spr;
  /* 스프라이트 이미지가 아직 안 받아졌으면 로드되는 순간 한 번만 다시 베이크 */
  try {
    for (let ty = 0; ty < NT; ty++) { const nm = TK_SPR[ty % TK_SPR.length]; if (nm && !V96.mgReady(nm)) { const im = V96.mgImg(nm); if (im && !im._tkBakeHooked) { im._tkBakeHooked = true; im.addEventListener('load', function(){ if (TK.G) TK.G._spr = null; }); } } }
  } catch (e) {}
}
function tileDraw(){
  const G = TK.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H, TK_DPR_CAP); x.clearRect(0, 0, G.W, G.H);
  /* v170(44543): ctxOf 가 dpr=Math.min(devicePixelRatio,2) 로 백업 스토어(width/height)를 잠그고 setTransform(dpr,0,0,dpr,0,0) 을 적용한다 — 확대 블러 0 */
  try { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; } catch (e) {}
  if (!G._spr) tkBake(G); const spr = G._spr; const NT = spr.tile[0].length;
  /* v94(#55196): 피버 — 화면 전체 노란 덮개/발광 테두리 → 위·아래 가장자리 골드 틴트(≤0.16)만 */
  if (G.feverT > 0) {
    const _fp = 0.5 + 0.5 * Math.sin(G.t * 6); const _fa = (0.10 + 0.05 * _fp).toFixed(3);
    let fg = x.createLinearGradient(0, 0, 0, 84); fg.addColorStop(0, 'rgba(244,182,63,' + _fa + ')'); fg.addColorStop(1, 'rgba(244,182,63,0)'); x.fillStyle = fg; x.fillRect(0, 0, G.W, 84);
    fg = x.createLinearGradient(0, G.H - 110, 0, G.H); fg.addColorStop(0, 'rgba(244,182,63,0)'); fg.addColorStop(1, 'rgba(244,182,63,' + _fa + ')'); x.fillStyle = fg; x.fillRect(0, G.H - 110, G.W, 110);
  }
  /* v94: 보드·트레이 모두 베이크 스프라이트 drawImage 1회 — 히트 판정은 기존 tkXf 변환 그대로 */
  const xf = tkXf();
  x.save(); x.translate(xf.ox, xf.oy); x.scale(xf.Kx, xf.Ky);
  /* v151(#44093·#66704): 정지 화면 재드로우 0 — 정렬 순서는 1회 캐시(매 프레임 filter/sort 제거),
     평범한 타일은 save/restore 없이 drawImage 1회, 집을 수 있는 타일 글로우는 sin 진동 없는 고정 광 */
  if (!G._order) G._order = G.tiles.slice().sort((a, b) => a.l - b.l || a.r - b.r || a.c - b.c);
  const list = G._order;
  x.fillStyle = 'rgba(30,91,82,.16)';
  for (let _li = 0; _li < list.length; _li++) {
    const t = list[_li]; if (t.gone) continue;
    const r = tkLayout(G, t); const dim = !t.free; const tyi = t.type % NT;
    if (!dim) { x.globalAlpha = t.revealT > 0 ? Math.min(1, 0.36 + t.revealT * 1.4) : 0.36; x.beginPath(); x.ellipse(r.x + 23, r.y + 53, 23, 6, 0, 0, TAU); x.fill(); x.globalAlpha = 1; }
    /* v111: 눌린(가려진) 타일은 쿨그레이 딤 스프라이트 · 바로 집을 수 있는 최상단 타일은 100% 밝은 #FFFDF9 + 3D 그림자 유지 */
    const img = t.blind ? (dim ? spr.blindDim : spr.blind) : dim ? (t.gold ? spr.dim[1][tyi] : spr.dim[0][tyi]) : (t.gold ? spr.tile[1][tyi] : spr.tile[0][tyi]);
    if (!img) continue;
    if (t.shakeT > 0 || t.pop > 0 || t.revealT > 0) {
      x.save(); if (t.shakeT > 0) x.translate(Math.sin(G.t * 80) * 6 * t.shakeT, 0);
      if (t.pop > 0) { x.translate(r.x + 23, r.y + 23); x.scale(1 + t.pop * 0.22, 1 + t.pop * 0.22); x.translate(-(r.x + 23), -(r.y + 23)); }
      /* v10.9: 뒤집힘 공개 애니메이션 — 가로로 접혔다가 톡 튀며 앞면 공개 */
      if (t.revealT > 0) { const u = 1 - t.revealT / 0.34; let flipX = Math.abs(Math.cos(u * Math.PI)); if (flipX < 0.12) flipX = 0.12; x.translate(r.x + 23, r.y + 23); x.scale(flipX, 1 + Math.sin(u * Math.PI) * 0.12); x.translate(-(r.x + 23), -(r.y + 23)); }
      x.drawImage(img, r.x - TK_BAKE_PAD, r.y - TK_BAKE_PAD, TK_BAKE_BOX, TK_BAKE_BOX); x.restore();
    } else x.drawImage(img, r.x - TK_BAKE_PAD, r.y - TK_BAKE_PAD, TK_BAKE_BOX, TK_BAKE_BOX);
  }
  x.restore(); /* 보드 변환 끝 */
  x.save(); x.translate(xf.tx, xf.ty); x.scale(xf.Kt, xf.Kt); /* 하단 트레이 블록 */
  /* v94(#55196): 1톤(#FCFAF7·#1E5B52) 트레이 — 두꺼운 금테·보라 박스 제거, 얇은 딥틸 아웃라인 크림 슬롯
     v113(#57602): 슬림한 1줄 홈(groove) — 슬롯 높이 48→40, 빈 칸은 은은한 음각 홈 · 타일은 40px 로 살짝 줄여 중앙 보드에 70% 집중 */
  const tr = tkTrayRects();
  /* v127: 트레이 7칸 경고 — 5칸 사용(빈칸 2)=허니골드 테두리, 6칸 사용(빈칸 1)=레드 테두리 + 마지막 빈 슬롯 펄스 링 */
  /* v144: 위험 펄스 0.7Hz(TK_PULSE_W) — 정신 사납지 않게 진폭도 완만하게 */
  const _tfree = 7 - G.tray.length, _twarn = _tfree <= 2, _tdanger = _tfree <= 1, _tpulse = 0.5 + 0.5 * Math.sin(G.t * TK_PULSE_W);
  /* v162: 5/7 주의(빈칸 2) → 6/7 위험(빈칸 1) 단계 구분 — 주의 = 앰버 테두리·프레임(완만) / 위험 = 레드 테두리·프레임 + 2.4px 펄스 링 + 다이아 경고 */
  if (_tdanger) { x.save(); x.globalAlpha = 0.24 + 0.30 * _tpulse; V96.rr(x, tr[0].x - 4, tr[0].y - 4, (tr[6].x + tr[6].w) - tr[0].x + 8, tr[0].h + 8, 14); x.lineWidth = 2; x.strokeStyle = '#E84545'; x.stroke(); x.restore(); }
  else if (_twarn) { x.save(); x.globalAlpha = 0.50 + 0.22 * _tpulse; V96.rr(x, tr[0].x - 4, tr[0].y - 4, (tr[6].x + tr[6].w) - tr[0].x + 8, tr[0].h + 8, 14); x.lineWidth = 2; x.strokeStyle = '#F59E0B'; x.stroke(); x.restore(); }
  for (let i = 0; i < 7; i++) {
    const r = tr[i]; const _pend = i < G.tray.length && G.trayPend && G.trayPend[i]; const _row = i < G.tray.length && !_pend; const _empty = i >= G.tray.length;
    /* v151(#44093): 슬롯 상자 = r.x/r.y/44/40/모서리 11 — 임시 5칸과 가로·세로·모서리 100% 같은 상자 */
    V96.rr(x, r.x, r.y, r.w, r.h, TK_SLOT_R); x.fillStyle = _row ? '#FFF8EC' : (_empty ? (_tdanger ? 'rgba(232,69,69,.36)' : _twarn ? 'rgba(245,158,11,.26)' : 'rgba(255,248,236,.44)') : 'rgba(255,248,236,.44)'); x.fill();
    x.lineWidth = _row && _tdanger ? 2.6 : _row && _twarn ? 2.2 : _empty && _tdanger ? 2 : _empty && _twarn ? 1.8 : 1.3;
    x.strokeStyle = _row ? (_tdanger ? '#E84545' : _twarn ? '#F59E0B' : 'rgba(15,118,110,.42)') : (_empty ? (_tdanger ? '#E84545' : _twarn ? '#F59E0B' : 'rgba(255,248,236,.62)') : 'rgba(255,248,236,.62)');
    x.stroke();
    if (_tdanger && _empty) { x.save(); x.globalAlpha = 0.42 + 0.38 * _tpulse; V96.rr(x, r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3, 12); x.lineWidth = 2.4; x.strokeStyle = '#E84545'; x.stroke(); x.restore();
      /* v162: 마지막 빈 슬롯 중앙의 경고 다이아 — 6/7 위험을 한순간에 구분(평면 링 0) */
      x.save(); x.globalAlpha = 0.50 + 0.42 * _tpulse; x.fillStyle = '#E84545'; tkSpark4(x, r.x + r.w / 2, r.y + r.h / 2, 7.5 + 2.2 * _tpulse, 0); x.fill(); x.restore();
    }
    if (_pend) { x.save(); x.globalAlpha = 0.55; x.fillStyle = 'rgba(15,118,110,.22)'; tkSpark4(x, r.x + r.w / 2, r.y + r.h / 2, 5.5, 0); x.fill(); x.restore(); }
    if (_row) { const pv = G.trayPop ? (G.trayPop[i] || 0) : 0; const _tsh = G.trayShift ? (G.trayShift[i] || 0) : 0; x.save(); if (_tsh) x.translate(_tsh, 0); if (pv > 0) { const s2 = 1 + 0.20 * Math.sin(pv * Math.PI); x.translate(r.x + 22, r.y + 20); x.scale(s2, s2); x.translate(-(r.x + 22), -(r.y + 20)); } const fimg = spr.faceTray[G.tray[i] % NT]; if (fimg) x.drawImage(fimg, r.x + 2, r.y, 40, 40); x.restore(); if (G.trayGold && G.trayGold[i]) { x.save(); x.lineWidth = 2.2; x.strokeStyle = '#F4B63F'; V96.rr(x, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 10); x.stroke(); x.restore(); } }
  }
  /* v10.8: 트레이 위 임시 보관 5칸 (위로 올리기) — v151: 7칸 트레이와 같은 슬롯 상자(44×40·r11) */
  { const rs = tkRaiseRects(); for (let i = 0; i < rs.length; i++) { const r = rs[i]; const has = i < G.raiseSlots.length; x.save(); V96.rr(x, r.x, r.y, r.w, r.h, TK_SLOT_R); if (has) { x.fillStyle = '#FFFDF9'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(30,91,82,.42)'; x.stroke(); } else { x.fillStyle = 'rgba(252,250,247,.52)'; x.fill(); x.setLineDash([4, 4]); x.lineWidth = 1.4; x.strokeStyle = 'rgba(30,91,82,.26)'; x.stroke(); } x.restore(); if (has) { const fimg = spr.faceRaise[G.raiseSlots[i] % NT]; if (fimg) x.drawImage(fimg, r.x + 2, r.y, 40, 40); } } }
  /* v162: 3연속 매치 체인 — 7슬롯 위를 왼쪽→오른쪽으로 부드럽게 훑는 크림/허니 글린트 + 작은 별 반짝임 (평면 링 0) */
  if (G.trayShimmerFx) {
    const shf = G.trayShimmerFx; const su = clamp(shf.t / shf.dur, 0, 1);
    const env = Math.sin(Math.min(1, su * 1.12) * Math.PI);
    const hot = shf.n >= 4 ? '#FFB020' : '#FFE066';
    for (let k = 0; k < 7; k++) {
      const r = tr[k]; if (!r) continue;
      const wave = clamp(1 - Math.abs((su * 1.6 - 0.2) - k * 0.15) * 2.6, 0, 1);
      if (wave <= 0.02) continue;
      x.save();
      x.globalAlpha = wave * env * 0.38;
      V96.rr(x, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, TK_SLOT_R - 1); x.fillStyle = '#FFF8EC'; x.fill();
      x.globalAlpha = wave * env * 0.92;
      x.fillStyle = hot;
      tkSpark4(x, r.x + r.w - 8, r.y + 7, 4 + 3.2 * wave, su * 2.2 + k * 0.5); x.fill();
      tkSpark4(x, r.x + 8, r.y + r.h - 8, 2.4 + 2.2 * wave, k * 0.7 + su * 1.6); x.fill();
      x.restore();
    }
  }
  /* v144: 3매치 합체 비행 — 터진 트레이 3장이 가운데 슬롯으로 날아가 합체 스파크 */
  if (G.trayMatchFx) {
    const mf = G.trayMatchFx; const u = clamp(mf.t / mf.dur, 0, 1);
    const mcx = tr[3].x + tr[3].w / 2, mcy = tr[3].y + tr[3].h / 2;
    const fimg = spr.faceTray[mf.type % NT];
    for (let k = 0; k < mf.slots.length; k++) {
      const r = tr[mf.slots[k]] || tr[3]; const sx0 = r.x + r.w / 2, sy0 = r.y + r.h / 2;
      const p = clamp((u - k * 0.05) / 0.52, 0, 1); const e = p * p * (3 - 2 * p);
      const cx = sx0 + (mcx - sx0) * e, cy = sy0 + (mcy - sy0) * e - Math.sin(p * Math.PI) * 10;
      const sc = 1 - 0.45 * e;
      if (fimg) { x.save(); x.globalAlpha = 1 - 0.2 * e; x.translate(cx, cy); x.rotate((k - 1) * 0.38 * e); x.scale(sc, sc); x.drawImage(fimg, -23, -23, 46, 46); x.restore(); }
    }
    const su = clamp((u - 0.42) / 0.58, 0, 1);
    if (su > 0) {
      /* v151(#66704): 평면 원형 링 제거 → 8방향 빛살 + 4각 별 플레어 + 튀는 별 스파크 폭발 */
      x.save(); x.globalAlpha = 1 - su; x.strokeStyle = '#FFE066'; x.lineWidth = 3; x.lineCap = 'round';
      for (let k = 0; k < 8; k++) { const ang = (k / 8) * TAU + 0.2; const r0 = 8 + 34 * su, r1 = r0 + 13 * (1 - su * 0.4); x.beginPath(); x.moveTo(mcx + Math.cos(ang) * r0, mcy + Math.sin(ang) * r0); x.lineTo(mcx + Math.cos(ang) * r1, mcy + Math.sin(ang) * r1); x.stroke(); }
      x.restore();
      x.save(); x.globalAlpha = (1 - su) * 0.95;
      x.fillStyle = '#FFF8EC'; tkSpark4(x, mcx, mcy, 26 * (1 - su * 0.35) + 6, su * 0.9); x.fill();
      x.fillStyle = '#FFE066';
      for (let k = 0; k < 6; k++) { const ang = (k / 6) * TAU + 0.5; const rr3 = 14 + 30 * su; tkSpark4(x, mcx + Math.cos(ang) * rr3, mcy + Math.sin(ang) * rr3, 7.5 * (1 - su * 0.5), ang + su * 2.2); x.fill(); }
      x.restore();
    }
  }
  /* v144: 도구 사용 시 짧은 슬롯 피드백 — 되돌리기 별 플레어 · 마법봉 별 스파크 · 섞기 사선 글린트 · 올리기 꺾쇠 */
  if (G.toolSlotFx) {
    const sf = G.toolSlotFx; const u = clamp(sf.t / sf.dur, 0, 1); const a = 1 - u;
    const rects2 = sf.area === 'raise' ? tkRaiseRects() : tkTrayRects();
    for (let _s = 0; _s < sf.slots.length; _s++) {
      const r = rects2[sf.slots[_s]]; if (!r) continue; const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (sf.kind === 'undo') { /* v151(#66704): 확대 원형 링 제거 → 4각 별 플레어(딥틸 2.6px 외곽) */ x.save(); x.globalAlpha = a; x.strokeStyle = '#1E5B52'; x.lineWidth = 2.6; tkSpark4(x, cx, cy, 12 + 14 * u, u * 1.2); x.stroke(); x.restore(); }
      else if (sf.kind === 'wand') { x.save(); x.globalAlpha = a; x.fillStyle = '#F4B63F'; for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + u * 2.2; const rr2 = 5 + 18 * u; tkSpark4(x, cx + Math.cos(ang) * rr2, cy + Math.sin(ang) * rr2, Math.max(2.4, 5.6 * (1 - u * 0.5)), ang + u * 1.5); x.fill(); } x.restore(); }
      else if (sf.kind === 'shuffle') { x.save(); x.globalAlpha = a * 0.9; x.strokeStyle = '#F59E0B'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(cx - 15 + 30 * u, cy - 16); x.lineTo(cx - 27 + 30 * u, cy + 16); x.stroke(); x.restore(); }
      else if (sf.kind === 'raise') { x.save(); x.globalAlpha = a; x.strokeStyle = '#1E5B52'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 9, cy + 5); x.lineTo(cx, cy - 5); x.lineTo(cx + 9, cy + 5); x.stroke(); x.restore(); }
    }
  }
  x.restore(); /* 트레이 변환 끝 */
  /* v113: 빈 칸 배지 — 트레이 위 우측 작은 표시(v127: 웜크림/딥틸 1톤, 경고 시 허니골드·레드)
     v160: MatchTileSkins 가 `빈칸 N` DOM 필(.v160-tk-free)로 그릴 때는 캔버스 배지를 건너뛴다 */
  if (!window.__TK_V160_DOM_FREE) { const _free = 7 - G.tray.length; const _pw = 58, _ph = 20, _px = 358, _py = G.H - 92;
    x.save(); V96.rr(x, _px, _py, _pw, _ph, 10); x.fillStyle = _free <= 1 ? '#E84545' : _free <= 2 ? '#F59E0B' : '#FFF8EC'; x.fill();
    x.lineWidth = 1.2; x.strokeStyle = _free <= 2 ? '#FFF8EC' : '#0F766E'; x.stroke();
    x.font = "800 12px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = _free <= 2 ? '#FFFFFF' : '#0F766E'; x.fillText('빈칸 ' + _free, _px + _pw / 2, _py + _ph / 2 + 0.5); x.restore(); }
  /* v127: 보드 위 빈 띠(세이프 탑 70 논리px 위)에 트레이 임박 경고 배지 — 보드 타일은 절대 가리지 않는다 */
  if (!window.__TK_V160_DOM_TOP) { const _free = 7 - G.tray.length;
    if (_free <= 2) {
      const _danger = _free <= 1; const _pulse = 0.5 + 0.5 * Math.sin(G.t * TK_PULSE_W);
      const _txt = _danger ? '마지막 한 칸! 다음 타일이면 꽉 참' : '빈칸 2칸! 같은 3개를 모으세요';
      x.save(); x.font = "800 14px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      let _tw = 190; try { const _mw = x.measureText(_txt); if (_mw && _mw.width) _tw = Math.max(170, Math.min(400, Math.ceil(_mw.width) + 30)); } catch (e) {}
      const _bx = 210 - _tw / 2, _by = 14, _bh = 30;
      x.globalAlpha = _danger ? (0.84 + 0.16 * _pulse) : 1;
      V96.rr(x, _bx, _by, _tw, _bh, 15); x.fillStyle = _danger ? '#E84545' : '#F59E0B'; x.fill();
      x.lineWidth = _danger ? 2.6 : 1.8; x.strokeStyle = '#FFF8EC'; x.stroke();
      x.globalAlpha = 1; x.fillStyle = '#FFF8EC'; x.fillText(_txt, 210, _by + _bh / 2 + 0.5); x.restore();
    } }
  /* v144: 연속 매치 피버 바 — 매치가 이어질수록 차오르는 게이지 (보드 위 세이프 밴드 y 46..62, 타일 안 가림)
     v160: 세로 모드에서는 상단 DOM 밴드(#v160TkTop .v160-tk-fever)가 대신 그린다 (타이머·점수 칩과 겹침 0) */
  if (!window.__TK_V160_DOM_TOP) {
    const _fp = G.feverT > 0 ? clamp(G.feverT / 5, 0, 1) * 100 : clamp(G.feverPts || 0, 0, 100);
    if (_fp > 0.5 || G.feverT > 0) {
      const _bw = 196, _bh = 16, _bx = 210 - _bw / 2, _by = 46; /* y 46..62 — 경고 알약(14..44) 아래·보드 타일(>=70) 위 */
      x.save();
      V96.rr(x, _bx, _by, _bw, _bh, 8); x.fillStyle = '#FFF8EC'; x.fill();
      x.lineWidth = 1.6; x.strokeStyle = G.feverT > 0 ? '#F4B63F' : 'rgba(15,118,110,.55)'; x.stroke();
      const _fw = Math.max(6, (_bw - 4) * _fp / 100);
      V96.rr(x, _bx + 2, _by + 2, _fw, _bh - 4, 6); x.fillStyle = G.feverT > 0 ? '#F4B63F' : '#F59E0B'; x.fill();
      x.font = "800 10px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = G.feverT > 0 ? '#7A2E05' : '#0F766E';
      const _ftxt = G.feverT > 0 ? ('FEVER ×2  ' + G.feverT.toFixed(1) + '초') : ('FEVER ' + Math.round(_fp) + '%');
      x.fillText(_ftxt, 210, _by + _bh / 2 + 0.5);
      x.restore();
    }
  }
  /* v151(#66704): 도구 발동 — 평면 원형 링 폐지 → 사방으로 뻗는 빛살 + 4각 별 플레어 + 튀는 별 폭발 */
  if (G.toolFx) {
    const tf = G.toolFx; const u = clamp(tf.t / tf.dur, 0, 1); const col = tf.kind === 'wand' || tf.kind === 'shuffle' || tf.kind === 'fever' ? '#F4B63F' : '#1E5B52'; const cy0 = tf.kind === 'raise' ? tkRaisePopY() : tkTrayCy();
    const eo = 1 - Math.pow(1 - u, 2.4);
    x.save(); x.globalAlpha = 0.9 * (1 - u);
    x.strokeStyle = col; x.lineWidth = 3.2 * (1 - u * 0.6) + 0.8; x.lineCap = 'round';
    for (let k = 0; k < 8; k++) { const ang = (k / 8) * TAU + 0.25; const r0 = 26 + 150 * eo, r1 = r0 + 26 * (1 - u * 0.5) + 8; x.beginPath(); x.moveTo(210 + Math.cos(ang) * r0, cy0 + Math.sin(ang) * r0); x.lineTo(210 + Math.cos(ang) * r1, cy0 + Math.sin(ang) * r1); x.stroke(); }
    x.fillStyle = col; tkSpark4(x, 210, cy0, 46 * (1 - u * 0.45) + 8, u * 0.8); x.fill();
    x.fillStyle = '#FFF8EC'; tkSpark4(x, 210, cy0, 22 * (1 - u * 0.5) + 4, u * 0.8 + Math.PI / 4); x.fill();
    x.fillStyle = col;
    for (let k = 0; k < 10; k++) { const ang = (k / 10) * TAU + 0.1; const rr3 = 34 + 170 * eo; tkSpark4(x, 210 + Math.cos(ang) * rr3, cy0 + Math.sin(ang) * rr3, 9 * (1 - u * 0.55) + 2, ang + u * 3); x.fill(); }
    x.restore();
  }
  if (G.comboFx) {
    /* v144: 3매치 팝업 배지 — 딥틸 알약(+COMBO!) · 콤보가 오를수록 테두리가 허니골드→앰버→코랄로 뜨거워진다 */
    const cf = G.comboFx; const u = clamp(cf.t / cf.dur, 0, 1); const pop = u < 0.16 ? 0.62 + (u / 0.16) * 0.46 : 1.0 - Math.min(0.1, (u - 0.16) * 0.2); const y0 = tkTrayCy() - 108 - u * 30;
    const tier = cf.n >= 4 ? 4 : cf.n >= 3 ? 3 : cf.n >= 2 ? 2 : 1;
    const _main = '+COMBO!'; const _mul = cf.n >= 2 ? ('×' + cf.n) : '';
    x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.translate(210, y0); x.scale(pop, pop); x.textBaseline = 'middle';
    x.font = "800 17px 'Jalnan', sans-serif"; x.textAlign = 'left';
    const _wm = (x.measureText ? x.measureText(_main).width : 78), _wx = _mul ? ((x.measureText ? x.measureText(_mul).width : 22) + 6) : 0;
    const _bw = Math.ceil(_wm + _wx + 28), _bh = 30;
    V96.rr(x, -_bw / 2, -_bh / 2, _bw, _bh, 15); x.fillStyle = tier >= 2 ? '#0F766E' : '#1E5B52'; x.fill();
    x.lineWidth = tier >= 3 ? 2.6 : 2; x.strokeStyle = TK_COMBO_TIER_COL[tier - 1]; x.stroke();
    x.fillStyle = '#FFF8EC'; x.fillText(_main, -_bw / 2 + 14, 0.5);
    if (_mul) { x.fillStyle = '#FFE066'; x.fillText(_mul, -_bw / 2 + 14 + _wm + 6, 0.5); }
    x.restore();
    if (cf.gain) { x.save(); x.globalAlpha = clamp(1 - u, 0, 1); x.textAlign = 'center'; x.font = "800 14px 'Jalnan', sans-serif"; x.fillStyle = '#1A2B29'; x.fillText('+' + cf.gain, 210, y0 + 26 - u * 14); x.restore(); }
  }
  if (G.goldFx) {
    const gf = G.goldFx; const gu = clamp(gf.t / gf.dur, 0, 1); const gPop = gu < 0.18 ? 0.7 + (gu / 0.18) * 0.3 : 1.0 - Math.min(0.1, (gu - 0.18) * 0.3); const gy = 232 - gu * 22;
    x.save(); x.globalAlpha = clamp(1 - gu * gu, 0, 1); x.translate(210, gy); x.scale(gPop, gPop); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = "800 18px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1E5B52'; x.fillText('황금 보물 +' + gf.coins, 0, 0); x.restore();
    if (gu < 0.7) { /* v151(#66704): 원형 링 폐지 → 황금 별 폭발(8방향 별 + 중심 플레어) */ const gu2 = gu / 0.7; x.save(); x.globalAlpha = (1 - gu2) * 0.85; x.fillStyle = '#F4B63F'; for (let k = 0; k < 8; k++) { const ang = (k / 8) * TAU + 0.3; const rr3 = 30 + 150 * gu2; tkSpark4(x, 210 + Math.cos(ang) * rr3, 300 + Math.sin(ang) * rr3, 10 * (1 - gu2 * 0.5) + 2, ang + gu2 * 2.5); x.fill(); } tkSpark4(x, 210, 300, 40 * (1 - gu2 * 0.4) + 8, gu2); x.fill(); x.restore(); }
  }
  /* v144: 섞기 — 보드를 가로지르는 웜크림 빛 스윕 */
  if (G.shuffleFx) {
    const sh = G.shuffleFx; const u = clamp(sh.t / sh.dur, 0, 1);
    const bx0 = xf.ox, bx1 = xf.ox + xf.K * 420, bTop = xf.boardTop, bBot = xf.boardBottom;
    const cx0 = bx0 + (bx1 - bx0) * (u * 1.35 - 0.2);
    x.save(); x.globalAlpha = Math.max(0, 0.34 * (1 - Math.abs(u - 0.5) * 1.5)); x.fillStyle = '#FFF8EC';
    x.beginPath(); x.moveTo(cx0 - 24, bTop); x.lineTo(cx0 + 22, bTop); x.lineTo(cx0 + 54, bBot); x.lineTo(cx0 + 8, bBot); x.closePath(); x.fill(); x.restore();
  }
  /* v144: 되돌리기 — 타일이 보드 제자리로 포물선 복귀하는 고스트 비행 */
  if (G.undoFly) {
    const uf = G.undoFly; const u = clamp(uf.t / uf.dur, 0, 1); const eu = 1 - Math.pow(1 - u, 3);
    const px = uf.x0 + (uf.x1 - uf.x0) * eu, py = uf.y0 + (uf.y1 - uf.y0) * eu - Math.sin(u * Math.PI) * 40 * xf.Kt;
    const fs2 = xf.Kt * (1.0 + 0.22 * Math.sin(u * Math.PI)); const uimg = uf.type != null ? spr.faceFly[uf.type % NT] : null;
    if (uimg) { x.save(); x.globalAlpha = 1 - u * 0.25; x.translate(px, py); x.rotate(-u * 0.9); x.scale(fs2, fs2); x.drawImage(uimg, -20, -20, 40, 40); x.restore(); }
  }
  /* v94(#55196): 날아가는 타일 — 베이크 스프라이트 + easeOutCubic 보간(60fps 매끈)
     v170(#70537): 입체 들림(첫 34% 구간 +16% 팽창 + 바닥 그림자) → 진짜 포물선 비행(정점=거리 비례) → 도착 시 납작하게 내려앉음 */
  for (const f of G.fly) {
    const _du = f.dur || TK_FLY_DUR; const u = clamp(f.t / _du, 0, 1); const _fi = (f.tok != null && G.trayTok) ? G.trayTok.indexOf(f.tok) : -1; let _tx = f.x1;
    if (_fi >= 0) { const _rr2 = tr[_fi]; if (_rr2) _tx = xf.tx + xf.Kt * (_rr2.x + _rr2.w / 2); }
    const eu = 1 - Math.pow(1 - u, 3);
    const _dx = _tx - f.x0, _dy = f.y1 - f.y0, _dist = Math.sqrt(_dx * _dx + _dy * _dy);
    const _apex = (18 + Math.min(78, _dist * 0.26)) * xf.Kt;         /* 포물선 정점 — 가까운 타일은 낮게, 먼 타일은 높게 */
    const _arc = 4 * u * (1 - u);                                    /* 0 → 1 → 0 정규 포물선(꼭짓점 u=0.5) */
    const px = f.x0 + _dx * eu, py = f.y0 + _dy * eu - _apex * _arc;
    const _lift = Math.max(0, 1 - u / 0.34);                          /* 입체 들림 구간 */
    x.save(); x.globalAlpha = 0.20 * (1 - u) * (0.45 + 0.55 * _lift); x.fillStyle = '#0B1F1A';   /* 들린 높이만큼 떨어져 흐려지는 바닥 그림자 */
    x.beginPath(); x.ellipse(px, f.y0 + _dy * eu + (10 + 10 * _lift) * xf.Kt, (15 - 4 * _lift) * xf.Kt, (4.6 - 1.2 * _lift) * xf.Kt, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.globalAlpha = 1 - u * 0.06; /* v104(#56344): 타일 클릭 순간 쫀득한 팝 탄성 1.0 → 1.14 → 1.0 (0.12초) */ const _tPop = f.pc != null ? Math.sin(clamp(f.pc / 0.12, 0, 1) * Math.PI) : 0; const fs = (1 + 0.08 * Math.sin(u * Math.PI) + 0.14 * _tPop + 0.16 * _lift) * xf.Kt;
    const _tilt = clamp(Math.atan2(_dy - _apex * 4 * (1 - 2 * u), _dx || 1), -0.5, 0.5) * 0.22 * Math.sin(u * Math.PI);   /* 궤적 접선 방향으로 살짝 기울기 */
    x.translate(px, py); x.rotate(_tilt); x.scale(fs, fs);
    const fimg = f.gold ? spr.tile[1][f.type % NT] : spr.tile[0][f.type % NT];
    if (fimg) x.drawImage(fimg, -TK_BAKE_PAD - 23, -TK_BAKE_PAD - 23, TK_BAKE_BOX, TK_BAKE_BOX);
    x.restore();
  }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; tkSpark4(x, p.x, p.y, p.r * xf.Kt * 1.7, p.life * 9 + (p.r || 1)); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { const u = q.t / q.dur; x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.font = "800 20px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillStyle = q.c || '#1E5B52'; x.fillText(q.text, q.x, q.y - u * 24); x.restore(); }
}
/* v10.1: 막힌 타일 '톡!' 둔탁 거절음 */
let _tkAC = null;
function bjTok(){ try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!_tkAC) _tkAC = new AC(); const t0 = _tkAC.currentTime; const o = _tkAC.createOscillator(), g = _tkAC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t0); o.frequency.exponentialRampToValueAtTime(90, t0 + 0.09); g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12); o.connect(g); g.connect(_tkAC.destination); o.start(t0); o.stop(t0 + 0.14); } catch (e) {} }
try { injectV104TileKingStyle(); } catch (e) {}
W.startV96_tileking = tileStart;
W.tileState = function(){ const G = TK.G; if (!G) return null; return { active: !!G.active, stage: G.stage, chapter: G.chapter || 0, chapterName: TK_CHAPTER_NAMES[G.chapter || 0], score: G.score, time: +G.time.toFixed(1), over: G.over, won: G.won, combo: G.combo || 0, bestCombo: G.bestCombo || 0, comboT: +(G.comboT || 0).toFixed(2), feverT: +(G.feverT || 0).toFixed(2), feverPts: Math.round(G.feverPts || 0), feverN: G.feverN || 0, toolUse: G.toolUse || 0, lastTool: G.lastTool || null, toolFx: G.toolFx ? { kind: G.toolFx.kind, t: +G.toolFx.t.toFixed(2), dur: G.toolFx.dur } : null, comboFx: G.comboFx ? { n: G.comboFx.n, t: +G.comboFx.t.toFixed(2) } : null, trayShimmerFx: G.trayShimmerFx ? { t: +G.trayShimmerFx.t.toFixed(2), dur: G.trayShimmerFx.dur, n: G.trayShimmerFx.n } : null, comboMile: G.comboMile || 0, comboMilestone: G.comboMilestone || null, tapPops: G.tapPops || 0, parts: (G.parts || []).length, tray: G.tray.slice(), trayFree: 7 - G.tray.length, trayWarn: (7 - G.tray.length) <= 2, trayDanger: (7 - G.tray.length) <= 1, trayPending: (G.trayPend || []).map(function(b){ return !!b; }), trayPop: (G.trayPop || []).map(function(v){ return +(v || 0).toFixed(2); }), fly: (G.fly || []).map(function(f){ return { type: f.type, tok: f.tok, t: +(f.t || 0).toFixed(2), dur: f.dur || TK_FLY_DUR }; }), items: Object.assign({}, G.items), seq: !!G.seq, layers: G.cfg.layers || 3, blindMode: !!G.cfg.blind, goldIds: (G.goldIds || []).slice(), goldDone: G.goldDone || 0, goldMatched: G.goldMatched || 0, goldCoins: G.goldCoins || 0, lastGoldTool: G.lastGoldTool || null, goldFx: G.goldFx ? { t: +G.goldFx.t.toFixed(2), dur: G.goldFx.dur, tool: G.goldFx.tool, coins: G.goldFx.coins } : null, bonusStage: G.stage % 5 === 0, bonusCoins: G.bonusCoins || 0, trayGold: (G.trayGold || []).slice(), raiseGold: (G.raiseGold || []).slice(), raiseMax: TK_RAISE_MAX, raiseSlots: G.raiseSlots.slice(), raiseFree: G.raiseFree, raiseCost: G.raiseCost, raiseUsed: G.raiseUsed || 0, raiseRects: tkRaiseRects(), trayRects: tkTrayRects(), geom: (function(){ const g = tkXf(); return { Kx: +g.Kx.toFixed(3), Ky: +g.Ky.toFixed(3), Kt: +g.Kt.toFixed(3), ox: +g.ox.toFixed(2), oy: +g.oy.toFixed(2), tx: +g.tx.toFixed(2), ty: +g.ty.toFixed(2), rowStep: +g.rowStep.toFixed(2), H: g.H }; })(), flyDur: TK_FLY_DUR, trayShift: (G.trayShift || []).map(function(v){ return +(v || 0).toFixed(2); }), lifts: G.lifts || 0, trayReorderFx: G.trayReorderFx || 0, blindTotal: G.tiles.filter(t => t.blind || (t.blindSeen)).length, blindHidden: G.tiles.filter(t => t.blind).length, tiles: G.tiles.map(t => ({ id: t.id, l: t.l, r: t.r, c: t.c, gone: t.gone, free: t.free, type: t.type, blind: !!t.blind, gold: !!t.gold })), tileRects: G.tiles.filter(t => !t.gone && t.free).map(t => { const r = tkLayout(G, t); return { id: t.id, x: Math.round(r.x + 23), y: Math.round(r.y + 23), type: t.type, l: t.l, gold: !!t.gold }; }) }; };
W.stopV96_tileking = function(){ TK.observer?.disconnect(); if (TK.G) { TK.G.active = false; TK.G._raf && cancelAnimationFrame(TK.G._raf); } };

W.v96StopB = function(){ ['helix', 'tidy', 'tileking'].forEach(id => { const f = W['stopV96_' + id]; if (f) try { f(); } catch (e) {} }); };
V96.stoppers = (V96.stoppers || []).concat(['helix', 'tidy', 'tileking']);

})(window.CPL);

;

/* ─── [7/15] petland-match3-rescue.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 스위트 팡팡! 「구출 스테이지」 (매 5스테이지)
   용암이 차오르기 전에! 로켓·폭탄·무지개 간식 버스트로 철창에 갇힌 펫 친구를 구출하라! */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const _m3Stage = D.match3Stage;
D.match3Stage = function(n){
  const s = _m3Stage(n);
  s.rescue = (n % 5 === 0);
  if (s.rescue) { s.rescueCages = 2 + (n >= 15 ? 1 : 0) + (n >= 25 ? 1 : 0); s.lavaStep = 15 + Math.min(8, Math.floor(n / 5) * 1.5); }
  return s;
};

let _timer = null;
function ensureUi(M3){
  const hud = $('#match3Hud'); if (!hud) return null;
  let panel = $('#m3Rescue');
  if (!panel) {
    panel = document.createElement('div'); panel.id = 'm3Rescue'; panel.className = 'm3-rescue';
    panel.innerHTML = '<div class="mr-lava"><span>🌋</span><div class="mr-lbar"><i></i></div><em>0%</em></div><div class="mr-cage"><span>🐾</span><b>구출 0/0</b></div><div class="mr-tip">특수 간식(로켓·폭탄·무지개) 버스트 or 철창 옆 매치로 구출!</div>';
    const fever = $('#m3FeverBar'); if (fever && fever.parentNode) fever.parentNode.insertBefore(panel, fever); else hud.appendChild(panel);
  }
  let lava = $('#m3LavaOverlay'); const wrap = $('.m3-wrap');
  if (!lava && wrap) { lava = document.createElement('div'); lava.id = 'm3LavaOverlay'; lava.className = 'm3-lava'; lava.innerHTML = '<i></i>'; wrap.appendChild(lava); }
  return panel;
}
function ensureCages(M3){
  const board = $('#m3Board'); if (!board || !M3.rescue) return;
  M3.rescue.cages.forEach((cg, i) => {
    const cell = board.children[cg.idx]; if (!cell) return;
    let el = cell.querySelector('.m3-cage'); if (!el) { el = document.createElement('div'); el.className = 'm3-cage'; el.innerHTML = '<span class="mc-icon">🐾</span><div class="mc-hp"><i></i><i></i><i></i></div>'; cell.appendChild(el); }
    el.classList.toggle('freed', !!cg.freed); el.setAttribute('data-cg', i);
    el.querySelectorAll('.mc-hp i').forEach((p, k) => p.classList.toggle('on', k < cg.hp));
  });
}
function syncUi(M3){
  const panel = $('#m3Rescue'); if (!panel || !M3.rescue) return;
  const R = M3.rescue; const pct = Math.round(clamp(R.lava / R.max, 0, 1) * 100);
  const bar = panel.querySelector('.mr-lbar i'); if (bar) bar.style.width = pct + '%';
  const em = panel.querySelector('.mr-lbar em'); if (em) em.textContent = pct + '%';
  const cb = panel.querySelector('.mr-cage b'); if (cb) cb.textContent = '구출 ' + R.freed + '/' + R.need;
  panel.classList.toggle('hot', pct >= 70); panel.classList.toggle('done', R.freed >= R.need);
  const lv = $('#m3LavaOverlay'); if (lv) { lv.style.setProperty('--lava', pct + '%'); lv.classList.toggle('hot', pct >= 70); lv.classList.toggle('done', R.freed >= R.need); }
  if (R.freed >= R.need) { const tip = panel.querySelector('.mr-tip'); if (tip) tip.textContent = '🎉 펫 구출 완료! 남은 목표 간식만 채우면 클리어!'; }
  ensureCages(M3);
}
function banner(text, cls){
  try {
    const fx = document.querySelector('.m3-wrap .m3-fx') || (function(){ const w = document.querySelector('.m3-wrap'); if (!w) return null; const f = document.createElement('div'); f.className = 'm3-fx'; w.appendChild(f); return f; })();
    if (!fx) return; const old = fx.querySelector('.m3-banner'); if (old) try { old.remove(); } catch (e) {}
    const el = document.createElement('div'); el.className = 'm3-banner ' + (cls || ''); el.textContent = text; fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 1000);
  } catch (e) {}
}

W.m3RescueInit = function(M3, st){
  W.m3RescueClear();
  if (!st || !st.rescue) { M3.rescue = null; return; }
  const N = (M3.grid && Math.sqrt(M3.grid.length)) || 6;
  const need = st.rescueCages || 2;
  const picks = [[Math.floor(N / 2) - 1, Math.floor(N / 2) - 1], [Math.floor(N / 2), Math.floor(N / 2)], [Math.floor(N / 2) - 1, Math.floor(N / 2) + 1 >= N ? N - 2 : Math.floor(N / 2) + 1], [Math.floor(N / 2) + 1 >= N ? N - 2 : Math.floor(N / 2) + 1, Math.floor(N / 2) - 1]];
  const cages = []; for (let i = 0; i < need; i++) { const [r, c] = picks[i % picks.length]; cages.push({ idx: clamp(r, 0, N - 1) * N + clamp(c, 0, N - 1), hp: 3, max: 3, freed: false }); }
  M3.rescue = { need, freed: 0, lava: 0, max: 100, step: st.lavaStep || 15, cages, done: false, hits: 0 };
  try { ensureUi(M3); syncUi(M3); } catch (e) {}
  clearInterval(_timer); _timer = setInterval(() => { try { if (!M3.active || !M3.rescue) { clearInterval(_timer); _timer = null; return; } syncUi(M3); } catch (e) {} }, 260);
  try { V96.sfx('flip'); setTimeout(() => { try { V96.sfx('chime'); } catch (e) {} }, 220); banner('구출 스테이지! 용암이 차오른다!', 'rescue'); } catch (e) {}
};
W.m3RescueClear = function(){
  clearInterval(_timer); _timer = null;
  const p = $('#m3Rescue'); if (p) try { p.remove(); } catch (e) {}
  const lv = $('#m3LavaOverlay'); if (lv) try { lv.remove(); } catch (e) {}
  document.querySelectorAll('#m3Board .m3-cage').forEach(e => { try { e.remove(); } catch (er) {} });
};
W.m3RescueHit = function(M3, clearArr, creates){
  const R = M3 && M3.rescue; if (!R) return;
  const N = Math.sqrt(M3.grid.length) | 0;
  const special = (creates && creates.length > 0) || (clearArr && clearArr.length >= 5);
  let targets = [];
  if (special) targets = R.cages.filter(c => !c.freed);
  else if (clearArr && clearArr.length) {
    for (const cg of R.cages) {
      if (cg.freed) continue; const cr = (cg.idx / N) | 0, cc = cg.idx % N;
      if (clearArr.some(i => Math.abs(((i / N) | 0) - cr) <= 1 && Math.abs((i % N) - cc) <= 1)) { targets.push(cg); break; }
    }
  }
  if (!targets.length) return;
  for (const cg of targets) {
    if (cg.freed) continue;
    cg.hp -= special ? 2 : 1; R.hits++;
    if (cg.hp <= 0) {
      cg.freed = true; cg.hp = 0; R.freed++;
      try { V96.sfx('boom'); V96.sfx('chime'); V96.haptic([14, 24, 16]); V96.confetti(document.body, 30); } catch (e) {}
      banner(R.freed >= R.need ? '구출 성공! 🎉' : '철창 파괴! ' + R.freed + '/' + R.need, 'rescue');
      const cell = $('#m3Board') && document.getElementById('m3Board').children[cg.idx];
      if (cell) { cell.classList.remove('m3-cage-burst'); void cell.offsetWidth; cell.classList.add('m3-cage-burst'); }
    } else { try { V96.sfx('pop', 2); V96.haptic(10); } catch (e) {} banner('쾅! 철창 내구도 ' + cg.hp + '/' + cg.max, 'good'); }
  }
  try { syncUi(M3); } catch (e) {}
};
W.m3RescueMove = function(M3){
  const R = M3 && M3.rescue; if (!R || R.done) return null;
  R.lava = Math.min(R.max, R.lava + R.step);
  try { syncUi(M3); } catch (e) {}
  if (R.lava >= R.max) return { lose: true };
  if (R.lava >= R.max * 0.7) banner('용암이 끓어오른다!', 'rescue');
  return { lava: R.lava };
};
W.m3RescueWin = function(M3){
  const R = M3 && M3.rescue; if (!R) return;
  R.done = true; try { V96.confetti(document.body, 50); V96.sfx('win'); syncUi(M3); } catch (e) {}
  banner('구출 대성공! 보너스 +' + (500 + R.need * 250), 'fever');
};

/* 상태에 구출 정보 포함 */
const _m3State = W.match3State;
W.match3State = function(){
  const s = _m3State();
  try { const M3 = W.arcade.m3; s.rescue = M3 && M3.rescue ? { need: M3.rescue.need, freed: M3.rescue.freed, lava: Math.round(M3.rescue.lava), max: M3.rescue.max, done: !!M3.rescue.done, cages: M3.rescue.cages.map(c => ({ idx: c.idx, hp: c.hp, freed: c.freed })) } : null; } catch (e) { s.rescue = null; }
  return s;
};
const _m3Hud = W.match3Hud;
W.match3Hud = function(){ const h = _m3Hud(); try { const M3 = W.arcade.m3; if (h && M3 && M3.rescue) h.rescue = { need: M3.rescue.need, freed: M3.rescue.freed, lava: Math.round(M3.rescue.lava) }; } catch (e) {} return h; };

})(window.CPL);

;

/* ─── [8/15] petland-v96-meta.js ─── */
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
  gem: 'assets/icons/chibi/128/gem.png', crown: 'assets/icons/chibi/128/gold_candy.png?v=174',
  egg: 'assets/icons/chibi/128/egg.png', sword: 'assets/icons/chibi/128/sword.png',
  scroll: 'assets/icons/chibi/128/upgrade_stone.png?v=174', furniture: 'assets/icons/chibi/128/furniture_gift.png?v=174', shop: 'assets/artpack/milestones/harvest_basket.webp',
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
const GACHA_ICO_T = 'assets/icons/chibi/128/gacha_ticket.png?v=174';
const GACHA_ICO_G = 'assets/icons/chibi/128/gem.png?v=174';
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
        : (itemIco ? '<img class="vg-item-ico" src="assets/icons/chibi/128/' + itemIco + '.png?v=174" alt="" draggable="false">' : '<span class="vg-ico">✦</span>');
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
      { tier: 'legend', ico: 'assets/icons/chibi/128/gold_candy.png?v=174', tierKo: '전설', name: '황금 사탕', pt: false },
      { tier: 'legend', ico: port('lion') || 'assets/icons/chibi/128/crown_rank.png?v=174', tierKo: '전설', name: '황금 변종', pt: true },
      { tier: 'mythic', ico: port('tiger') || 'assets/icons/chibi/128/mythic_gem.png?v=174', tierKo: '신화', name: '무지개 변종', pt: true }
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
const _LG_IMG = { 1: 'assets/icons/chibi/128/coin.png', 2: 'assets/icons/chibi/128/evo_candy.png', 3: 'assets/icons/chibi/128/gacha_ticket.png', 4: 'assets/icons/chibi/128/arcade_ticket.png', 5: 'assets/icons/chibi/128/gem.png', 6: 'assets/icons/chibi/128/gold_candy.png?v=174', 7: 'assets/icons/chibi/128/egg.png' };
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
/* v181 병렬 3 (#72473): 120ms 전역 인터벌이 비-rush 모드(본게임·다른 미니게임)에서도 #arcadePlay 조회 + 배지 생성 + class 토글을 하던 것 차단 —
   러시 활성일 때만 DOM 을 만지고, 아니면 켜져 있던 배지만 한 번 끈다(그 외 0.12초마다 DOM 쓰기 0) */
let _rcbShown = false;
setInterval(() => {
  try {
    const AR = W.arcade;
    if (!AR || AR.active !== 'rush') {
      if (_rcbShown) { _rcbShown = false; const ob = document.getElementById('rushComboBadge'); if (ob) ob.classList.remove('on'); }
      return;
    }
    const ap = document.getElementById('arcadePlay'); if (!ap) return;
    let b = document.getElementById('rushComboBadge'); if (!b) { b = document.createElement('div'); b.id = 'rushComboBadge'; b.className = 'v96-rushcombo'; b.innerHTML = '<b>0</b><span>COMBO</span>'; ap.appendChild(b); }
    const on = !!(AR.rush && AR.rush.combo >= 5 && !AR.rush.over);
    if (on !== _rcbShown) { _rcbShown = on; b.classList.toggle('on', on); }
    if (on) { const n = b.querySelector('b'); if (n && n.textContent !== String(AR.rush.combo)) n.textContent = AR.rush.combo; }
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

;

/* ─── [9/15] petland-v96-codex.js ─── */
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
  pig: CX_ART + 'customers/pig_happy.webp', cow: CX_ART + 'suika/milk.webp', fish: CX_ART + 'suika/fish.webp', crab: 'assets/icons/chibi/128/crab_red.png?v=174',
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
  if (D.equipIcon) return 'assets/icons/chibi/128/' + D.equipIcon(e.id) + '.png?v=174';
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

;

/* ─── [10/15] petland-v96-boss.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 보스 밸런스 · 적/보스 HP 바 오버레이 · 50% 분노 2페이즈 · 난이도 커브 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* v100(#55693): 팡팡 러시! 보스 체구 — 균일 4.2×(x=y=z 1:1:1) · 비균일 가로 확장 제거해 해골 찌그러짐 완치 · 머리 위 HP 바 높이 */
const RUSH_BOSS_SIZE_V99 = 4.2, RUSH_BOSS_WIDE_V99 = 1.0, RUSH_BOSS_BAR_Y = 10.0; /* v104: T-Rex 8.4m 머리 위 */
/* v148(#65879): 몬스터 웨이브! 적 HP 바 상한 — 몹 수(시원한 맛)는 그대로 두고 '검은 HP 바'만 보스 + 정예 + 최근 피격 상위 N마리로 제한(44012 화면 지저분함·DOM 갱신 병목 동시 해결) */
const SV_BAR_CAP = 12, SV_BAR_CAP_LOW = 8, SV_BAR_ELITE_CAP = 4, SV_BAR_CROWD_X = 26, SV_BAR_CROWD_Y = 10, SV_BAR_TOP_SAFE = 190;

/* 1) 던전 보스 HP 상향 + 2페이즈 */
D.DUNGEON.bossHp = 150; D.DUNGEON.bossAtk = 9;

/* 2) 난이도 커브: 첫 1~2스테이지·첫 1분은 부드럽게, 이후 뚜렷하게 상승 */
const _survivalStage = D.survivalStage;
D.survivalStage = function(n){
  const s = _survivalStage(n); n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const nn = n <= 30 ? n : 30 + (n - 30) * 0.55; /* v84: 30 이후 완만 스케일 */
  if (nn <= 2) { s.hpMul = 0.80 + nn * 0.12; s.spawnMul = 0.78 + nn * 0.10; s.spdMul = 0.97 + nn * 0.01; }
  else { s.hpMul = 1.04 + (nn - 2) * 0.10; s.spawnMul = 0.98 + (nn - 2) * 0.045; s.spdMul = 0.99 + (nn - 2) * 0.014; }
  return s;
};
const _rushStage = D.rushStage;
D.rushStage = function(n){
  const s = _rushStage(n); n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const nn = n <= 30 ? n : 30 + (n - 30) * 0.55; /* v84: 30 이후 완만 스케일 */
  if (nn <= 2) { s.enemyHp = 0.75 + nn * 0.12; s.enemyRate = 0.7 + nn * 0.08; s.speed = 9.4 + nn * 0.4; }
  else { s.enemyHp = 1.0 + (nn - 2) * 0.085; s.enemyRate = 0.86 + (nn - 2) * 0.07; s.speed = 10.2 + (nn - 2) * 0.6; }
  s.speed *= 1 + Math.max(0, nn - 8) * 0.006;
  return s;
};

// 실제 게임 시간으로 이동과 예고를 동기화한다. 충돌과 렌더링은 같은 좌표를 쓴다.
function rushPattern(R){
  if (!R || R.over) return;
  for (const e of R.enemies) {
    if (!e.alive || !e.ep) continue;
    const heavy = e.role === 'brute';
    const scale = (e.elite ? 1.2 : 1) * (heavy ? 1.16 : 1.05);
    const recoil = Math.max(0, e.hitT) * 1.4;
    e.ep.group.scale.set(scale * (1 + recoil), scale * (1 - recoil), scale);
  }
  const B = R.boss;
  if (!B || !B.alive) return;
  if (B.spawnTime == null) { B.spawnTime = R.t; B.baseSpeed = B.spd; }
  const rage = B.phase >= 2;
  const age = R.t - B.spawnTime;
  const pattern = (R.stage - 1) % 3;
  /* v56(기준표 §14-5): 돌진 예고 1.1초(윈드업) → 0.7초 돌진 — 지면 레인 스트립 + 예고 링으로 회피 창을 명확히 */
  const cycleLen = 6.25 - pattern * 0.45 - R.stage * 0.025;
  const cycle = age % cycleLen;
  const warnAt = 2.0, warnDur = 1.1, dashDur = 0.7;
  const warn = cycle >= warnAt && cycle < warnAt + warnDur;
  const dash = cycle >= warnAt + warnDur && cycle < warnAt + warnDur + dashDur;
  if (!warn && !dash) {
    const sweep = Math.sin(age * (1 + pattern * 0.35));
    B.x = (pattern === 2 ? sweep * sweep * sweep : sweep) * (rage ? 2.1 : 1.35);
    R.bossGroup.position.x = B.x;
  }
  B.spd = B.baseSpeed * (rage ? 1.55 : 1) * (warn ? 0.15 : dash ? 3.6 : 1);
  if (rage) B.waveT = Math.min(B.waveT, 4.5 - R.stage * 0.05);
  if (warn && !B.warning) {
    if (R.fx) { R.fx.ring(B.x, B.z, { color: 0xff532b, r0: 4.2, r1: 0.6, life: 0.95, opacity: 1 }); R.fx.ring(B.x, B.z + 4, { color: 0xff2d3a, r0: 1.0, r1: 4.4, life: 0.55, opacity: 0.85 }); }
    /* v121: 레드 데몬 돌진 예고 — 거대 '!' POP + 붉은 레인 스트립 */
    try { if (window.CPL_POP && window.CPL_POP.show) window.CPL_POP.show('!', '레드 데몬 돌진 예고', 'boom', undefined, window.innerHeight * 0.34); } catch (e) {}
    try { if (navigator.vibrate && D.game && D.game.settings && D.game.settings.vibration !== false) navigator.vibrate(25); } catch (e) {}
  }
  /* 지면 돌진 레인 스트립 — 보스 위치에서 분대 앞까지 붉은 띠로 돌진 범위를 미리 보여 준다 */
  try {
    if (!R.bossTele && R.scene && window.THREE) {
      const g = new window.THREE.PlaneGeometry(2.9, 10); g.rotateX(-Math.PI / 2);
      const m = new window.THREE.MeshBasicMaterial({ color: 0xE01E32, transparent: true, opacity: 0.3, depthWrite: false, side: window.THREE.DoubleSide });
      const mesh = new window.THREE.Mesh(g, m); mesh.visible = false; mesh.renderOrder = 1; R.scene.add(mesh); R.bossTele = mesh;
    }
    if (R.bossTele) {
      R.bossTele.visible = warn || dash;
      if (warn || dash) {
        const z0 = B.z, z1 = 0.8; const len = Math.max(1.2, z1 - z0);
        R.bossTele.position.set(B.x, 0.085, (z0 + z1) / 2); R.bossTele.scale.set(1, 1, len / 10);
        R.bossTele.material.opacity = warn ? (0.24 + 0.14 * Math.abs(Math.sin(age * 9))) : 0.46;
      }
    }
  } catch (e) {}
  /* v84: 공격·돌진 예고 링 — 보스 발밑에서 조여드는 붉은 링 → 돌진 순간 황금 링 */
  try {
    if (!R.bossTeleRing && R.scene && window.THREE) {
      const rg = new window.THREE.RingGeometry(0.78, 1, 56); rg.rotateX(-Math.PI / 2);
      const rm = new window.THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, depthWrite: false, side: window.THREE.DoubleSide, blending: window.THREE.AdditiveBlending, toneMapped: false });
      const rmesh = new window.THREE.Mesh(rg, rm); rmesh.visible = false; rmesh.renderOrder = 2; R.scene.add(rmesh); R.bossTeleRing = rmesh;
    }
    if (R.bossTeleRing) {
      R.bossTeleRing.visible = warn || dash;
      if (warn || dash) {
        const u = clamp((cycle - warnAt) / warnDur, 0, 1);
        const rad = dash ? 2.6 : (2.6 * (1 - u * 0.6) + 0.25);
        R.bossTeleRing.position.set(B.x, 0.1, B.z); R.bossTeleRing.scale.setScalar(rad);
        R.bossTeleRing.material.color.setHex(dash ? 0xffe066 : 0xff2d1e);
        R.bossTeleRing.material.opacity = dash ? 0.95 : 0.55 + 0.4 * Math.abs(Math.sin(age * 14));
      }
    }
  } catch (e) {}
  B.warning = warn;
  const size = (rage ? 1.08 : 1) * RUSH_BOSS_SIZE_V99; /* v100(#55693): 균일 스케일 4.2× — 격노 1.08 · 경고/피격 순간에도 x=y=z 1:1:1 유지(해골 찌그러짐 0) */
  R.bossGroup.scale.setScalar(size * (warn ? 0.93 : 1) * (1 + Math.min(0.06, (B.flashT || 0) * 0.6)));
  if (R.bossAura) {
    const mat = R.bossAura.material;
    mat.color.setHex(B.flashT > 0 ? 0xfff5ad : warn || rage ? 0xff3020 : 0xff7a24);
    mat.opacity = warn ? 0.45 + 0.22 * Math.sin(age * 25) : 0.26 + B.flashT * 3; /* v100(#55693): 과한 발광 0.52 → 0.26 */
  }
}

/* 3) 화면 공간 적/보스 HP 바 오버레이 */
let layer = null; const pool = []; let tickT = 0; let syncT = 0;
function ensureLayer(){
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement('div'); layer.id = 'v96HpBars'; layer.className = 'v96-hpbars'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer); return layer;
}
function barFor(i){
  if (pool[i]) return pool[i];
  const el = document.createElement('div'); el.className = 'v96-hpbar'; el.innerHTML = '<span class="hb-name"></span><div class="hb-track"><i></i><em></em></div>';
  ensureLayer().appendChild(el); pool[i] = el; return el;
}
const _v3 = window.THREE ? new THREE.Vector3() : null;
function project(x, y, z, cam){ if (!_v3 || !cam) return null; _v3.set(x, y, z).project(cam); if (_v3.z > 1) return null; return { x: (_v3.x * 0.5 + 0.5) * window.innerWidth, y: (-_v3.y * 0.5 + 0.5) * window.innerHeight }; }
function rageBanner(text){
  /* v91(?v=92): 던전은 dgBossBanner 1개만(겹침 0) · 콘페티/번쩍임 절제 */
  try {
    const ap = document.getElementById('arcadePlay') || document.body;
    const isDg = !!(D.app && D.app.mode === 'dungeon');
    if (V96.banner && !isDg) V96.banner(ap, text || '분노 폭주! 2페이즈', 'fever');
    V96.confetti(ap, 10, ['#E84545', '#F4B63F', '#FCFAF7']); V96.sfx('fever'); V96.haptic([20, 30, 20]);
    if (!isDg && D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.4, intensity: 0.7, text: 'RAGE!', size: 16, color: '#E84545', sound: 'boom', spread: 0.5 });
  } catch (e) {}
}
function pushBar(out, pos, hp, max, kind, name){
  if (!pos || out.length >= 26) return;
  out.push({ x: pos.x, y: pos.y, pct: clamp(hp / Math.max(1, max), 0, 1), kind, name: name || '' });
}
function tickBars(){
  const out = [];
  try {
    const AR = W.arcade, gid = AR && AR.active;
    if (gid === 'survival' && AR.sv && AR.sv.enemies) {
      const S = AR.sv; const cam = S.cam;
      /* v148: 보스(항상) + 정예(최대 4) + 피격 최근 상위 몹만 — 최대 12개(저사양·저FPS 8개). 몹 자체는 줄이지 않는다. */
      const lowQ = !!(W.quality === 'low' || W.quality === 'ultra' || (W.particleScale != null && W.particleScale <= 0.5) || (S._qMul != null && S._qMul < 0.8) || (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42));
      const cap = lowQ ? SV_BAR_CAP_LOW : SV_BAR_CAP;
      const mobs = []; let eliteN = 0;
      for (const e of S.enemies) {
        if (!e.alive) continue;
        const elite = e.elite || e.boss; const damaged = e.hp < e.maxHp;
        if (!elite && !damaged) continue;
        const ed = Math.hypot(e.x - S.player.x, e.z - S.player.z);
        if (ed > 22) continue;
        if (e.boss) {
          if (out.length < cap) { const pos = project(e.x, 3.35, e.z, cam); if (pos) pushBar(out, pos, e.hp, e.maxHp, 'boss', '거대 오크 왕'); }
        } else if (e.elite) {
          if (eliteN < SV_BAR_ELITE_CAP && out.length < cap) { const pos = project(e.x, 2.05, e.z, cam); if (pos && pos.y >= SV_BAR_TOP_SAFE) { pushBar(out, pos, e.hp, e.maxHp, 'elite', '정예 몬스터'); eliteN++; } }
        } else mobs.push(e);
        if (e.boss && !e._v96rage && e.hp / Math.max(1, e.maxHp) <= 0.5) { e._v96rage = true; try { e.spd *= 1.4; e._v96rageAt = S.t; } catch (er) {} rageBanner('보스 분노 폭주! 2페이즈'); }
        if (e.elite && !e._v96rage && e.hp / Math.max(1, e.maxHp) <= 0.45) { e._v96rage = true; try { e.spd *= 1.25; } catch (er) {} }
      }
      /* 몹 HP 바 — 최근 피격(_hitSeq) 우선 · 같으면 가까운 순 · 화면 상단 HUD(y<190)와 겹치는 위치·이미 뜬 바와 붙는 자리는 생략 */
      mobs.sort((a, b) => ((b._hitSeq || 0) - (a._hitSeq || 0)) || (Math.hypot(a.x - S.player.x, a.z - S.player.z) - Math.hypot(b.x - S.player.x, b.z - S.player.z)));
      for (let mi = 0; mi < mobs.length && out.length < cap; mi++) {
        const e = mobs[mi];
        const pos = project(e.x, 1.7, e.z, cam);
        if (!pos || pos.y < SV_BAR_TOP_SAFE) continue;
        let crowd = false;
        for (let oi = 0; oi < out.length; oi++) { const o = out[oi]; if (o.kind === 'boss') continue; if (Math.abs(o.x - pos.x) < SV_BAR_CROWD_X && Math.abs(o.y - pos.y) < SV_BAR_CROWD_Y) { crowd = true; break; } }
        if (crowd) continue;
        pushBar(out, pos, e.hp, e.maxHp, 'mob', '');
      }
      const b = S.boss; if (b && b.alive && b.hp / Math.max(1, b.maxHp) <= 0.5 && !S._v96rage) { S._v96rage = true; rageBanner('보스 분노 폭주! 2페이즈'); }
      if (b && b.alive && b.hp / Math.max(1, b.maxHp) > 0.6) S._v96rage = false;
    } else if (gid === 'rush' && AR.rush && AR.rush.enemies) {
      const R = AR.rush; const cam = R.cam; const B = R.boss;
      /* v164(44298): Last War: Survival 정석 — 잡몹·중형 몬스터 머리 위에 HP 바·이름표를 수십 개 띄우지 않는다.
         화면 중앙을 검게 덮던 '트라이벌/빅 디노' 라벨·빨간 HP 바를 제거 → 보스 HP 바 1개 + 배럴/게이트 3D 숫자판만 선명하다. */
      if (B && B.alive) {
        const pos = project(B.x, RUSH_BOSS_BAR_Y, B.z, cam); /* v100(#55693): 균일 4.2× 거대 보스 머리 위 — 잘리지 않게 */
        pushBar(out, pos, B.hp, B.maxHp, 'boss', B.warning ? '⚠ 돌진 준비' : '레드 데몬');
        if (!B._v96rage && B.hp / Math.max(1, B.maxHp) <= 0.5) { B._v96rage = true; rageBanner('레드 데몬 분노! 2페이즈'); }
      }
    } else if (gid === 'dungeon' || (D.app && D.app.mode === 'dungeon')) {
      const st = W.dungeonState ? W.dungeonState() : null; const B = st && st.boss;
      if (B && B.alive && B.state && B.state !== 'sleep') {
        if (!tickBars._dgRage && B.hp / Math.max(1, B.maxHp) <= 0.5) { tickBars._dgRage = true; rageBanner('수호자 분노 폭주! 2페이즈'); }
        if (B.hp / Math.max(1, B.maxHp) > 0.6) tickBars._dgRage = false;
      }
    }
  } catch (e) {}
  // DOM 반영 — v10.11(?v=42): out 길이만큼 HP 바 풀을 실제로 생성(그동안 barFor 미호출로 아무 바도 안 떴음)
  try { while (out.length > pool.length) barFor(pool.length); } catch (e) {}
  /* v56(기준표 §14-4): 슬림 HP 바 스타일은 팡팡 러시!에서만 — 다른 모드 HP 바는 그대로 */
  /* v148: 서바이벌은 survival-hp 클래스 — body 직속 레이어(z 95)를 #arcadePlay(88) 아래 87 로 내려 뱃지·HUD를 가리지 않는다 */
  try {
    if (W.arcade && W.arcade.active === 'rush') { const l = ensureLayer(); l.classList.add('rush-hp'); l.classList.remove('survival-hp'); }
    else if (W.arcade && W.arcade.active === 'survival') { const l = ensureLayer(); l.classList.add('survival-hp'); l.classList.remove('rush-hp'); }
    else if (layer) { layer.classList.remove('rush-hp'); layer.classList.remove('survival-hp'); }
  } catch (e) {}
  if (layer) {
    for (let i = 0; i < pool.length; i++) {
      const el = pool[i]; const b = out[i];
      if (!b) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      el.style.display = 'flex'; el.className = 'v96-hpbar ' + b.kind + (b.pct <= 0.3 ? ' low' : '');
      el.style.transform = 'translate(-50%,-100%) translate(' + b.x.toFixed(0) + 'px,' + b.y.toFixed(0) + 'px)';
      const fill = el.querySelector('.hb-track i'); if (fill) fill.style.width = Math.round(b.pct * 100) + '%';
      const nm = el.querySelector('.hb-name'); if (nm) { const t = b.kind === 'mob' ? '' : b.name; if (nm.textContent !== t) nm.textContent = t; nm.style.display = t ? '' : 'none'; }
      const tick = el.querySelector('.hb-track em'); if (tick) tick.style.display = b.kind === 'boss' ? '' : 'none';
    }
    if (!out.length && layer.style.display !== 'none') layer.style.display = 'none'; else if (out.length) layer.style.display = 'block';
  }
}
// One reusable ground marker per scene, independent of animated characters.
function markLeader(state, rush) {
  const group = rush ? state?.leader?.group : state?.hero?.group;
  if (!group || !state.scene || state.over) {
    if (state?.marker) state.marker.visible = false;
    return;
  }
  let ring = state.marker;
  if (!ring || ring.parent !== state.scene) {
    ring = state.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.92, 40),
      new THREE.MeshBasicMaterial({transparent:true, opacity:0.88, depthWrite:false})
    );
    ring.rotation.x = -Math.PI / 2;
    state.scene.add(ring);
  }
  ring.visible = group.visible;
  ring.position.set(group.position.x, 0.09, group.position.z);
  const critical = !rush && state.player.hp <= state.player.maxHp * 0.25;
  ring.material.color.setHex(critical ? 0xff6745 : 0x61ffdf);
  ring.scale.setScalar((rush ? 0.79 : 1) + 0.05 * Math.sin(state.t * (critical ? 10 : 4)));
}
const _updateArcade = W.updateArcade;
W.updateArcade = function(dt){
  const r = _updateArcade ? _updateArcade.apply(this, arguments) : undefined;
  if (W.arcade?.active === 'rush') {
    rushPattern(W.arcade.rush);
    markLeader(W.arcade.rush, true);
  } else if (W.arcade?.active === 'survival') markLeader(W.arcade.sv, false);
  try { tickT += dt; if (tickT >= 0.05) { tickT = 0; tickBars(); } } catch (e) {}
  return r;
};
const _updateDungeon = W.updateDungeon;
if (_updateDungeon) W.updateDungeon = function(dt){ const r = _updateDungeon.apply(this, arguments); try { syncT += dt; if (syncT >= 0.1) { syncT = 0; tickBars(); } } catch (e) {} return r; };
// 오락실/던전 아닐 때 HP 바 정리
setInterval(() => { try { const md = D.app && D.app.mode; const AR = W.arcade; if (layer && md !== 'arcade' && md !== 'dungeon') { for (const el of pool) el.style.display = 'none'; layer.style.display = 'none'; } if (md === 'arcade' && AR && AR.active === 'survival' && AR.sv && AR.sv.boss && AR.sv.boss.alive && AR.sv.boss.hp / AR.sv.boss.maxHp <= 0.5 && !AR.sv._v96rage) { AR.sv._v96rage = true; rageBanner('보스 분노 폭주! 2페이즈'); } } catch (e) {} }, 400);

/* 4) 생존 무기 레벨업 시각 스케일링 (발사체 크기·글로우 → 등급이 오를수록 확실히 커짐) */
function weaponScale(S){ try { let mx = 1; for (const w of (S.weapons || [])) mx = Math.max(mx, 1 + (w.lvl - 1) * 0.22 + (w.evolved ? 0.35 : 0)); return mx; } catch (e) { return 1; } }
const _svSpawn = null;

Object.assign(V96.api, {
  svHpBars(){ return { cap: SV_BAR_CAP, capLow: SV_BAR_CAP_LOW, eliteCap: SV_BAR_ELITE_CAP, crowdX: SV_BAR_CROWD_X, crowdY: SV_BAR_CROWD_Y, topSafe: SV_BAR_TOP_SAFE, visible: pool.filter(e => e.style.display !== 'none').length, pool: pool.length }; },
  tickBarsNow(){ try { tickBars(); } catch (e) {} return pool.filter(e => e.style.display !== 'none').length; },
  bossInfo(){ const AR = W.arcade; const out = {}; try { if (AR && AR.sv && AR.sv.boss) out.survival = { hp: Math.round(AR.sv.boss.hp), maxHp: AR.sv.boss.maxHp, rage: !!AR.sv.boss._v96rage || !!AR.sv._v96rage }; if (AR && AR.rush && AR.rush.boss) out.rush = { hp: AR.rush.boss.hp, maxHp: AR.rush.boss.maxHp, rage: !!AR.rush.boss._v96rage }; const ds = W.dungeonState ? W.dungeonState() : null; if (ds && ds.boss) out.dungeon = { hp: ds.boss.hp, maxHp: ds.boss.maxHp, state: ds.boss.state, rage: !!tickBars._dgRage }; } catch (e) {} out.hpBars = pool.filter(e => e.style.display !== 'none').length; out.barsDom = !!layer; return out; }
});
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);

;

/* ─── [11/15] petland-story-ai.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — petland-story-ai.js
   ZERO API KEY 클라이언트 사이드 스토리 AI: 티어별 막말 · 티키타카 · 받아치기 칩 · 채팅 키워드 · 상황 인식 NPC · 다이내믹 스토리 디렉터 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
/* v116: 전역 Sfx 미정의(ReferenceError가 try/catch에 삼켜져 무음) → window.GameAudio 폴백(스토리 팡파레 복구) */
const Sfx = () => window.GameAudio || {};
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SAI = D.storyAI = {};

/* ================================================================ 1) 티어별 막말/애교 대사 (아기 → 각성) */
D.PET_QUIPS = {
  baby: ['응애… 간식 줘!', '나 좀 졸려…', '으악 무서워!', '안아 줘 응애!', '뽀옹… 배고파…', '주인아 손 잡아!'],
  basic: ['나 꽤 잘하지?', '주인 화이팅!', '같이 놀자!', '오늘 간식 뭐야?', '냠냠 맛있어!', '나 씩씩해!'],
  king: ['비켜라 꼬맹이들!', '간식 2배로 내놔!', '내가 이 구역 대장이야!', '덤벼, 한 주먹이면 돼!', '으라차차! 비켜!', '주인, 내 뒤에 서!'],
  awakened: ['주인아, 또 헛스윙?', '내 오라 봤냐?', '1초 컷 예약!', '이 구역 짱은 나다!', '눈깔 어디 뒀어? 다 쓸어버려!', '각성한 나를 건드리면 끝이야!', '간식? 내가 먹어치웠다!']
};
D.PET_PERSONALITY = { dog: '충성', cat: '도도', bunny: '새침', chick: '애교', fox: '교활', panda: '느긋', tiger: '호탕', lion: '왕년', polar: '쿨', penguin: '뽀짝' };
SAI.tierOf = function(ent){ return D.petTier(ent || D.leader() || { lvl: 1 }).id; };
SAI.quip = function(ent, kind){
  const t = SAI.tierOf(ent); let arr = D.PET_QUIPS[t] || D.PET_QUIPS.basic;
  if (kind === 'praise') arr = t === 'baby' ? ['헤헤… 칭찬 받았다!', '응애! 또 해줘!'] : t === 'awakened' ? ['흥, 당연하지!', '칭찬은 됐고 간식이나!'] : ['헤헤, 더 칭찬해 줘!', '당연히 잘하지!'];
  else if (kind === 'tease') arr = t === 'baby' ? ['응애… 바보야!', '흥! 삐졌어!'] : t === 'awakened' ? ['어쭈? 덤벼 보시지!', '내 오라에 눈이 멀었나?'] : ['무, 뭐라고?!', '흥, 삐졌다!'];
  else if (kind === 'snack') arr = t === 'baby' ? ['냠냠! 응애 최고!', '더 줘 더 줘!'] : t === 'awakened' ? ['흠… 아직 맛은 인정!', '이 정도면 굽신굽신?'] : ['냠냠! 최고야!', '맛있다! 하나 더!'];
  else if (kind === 'awaken') arr = ['각성 완료! 전부 부숴!', '내 무지개 오라를 봐라!'];
  return pick(arr);
};

/* ================================================================ 2) 티키타카 연쇄 마이크로 말풍선 (Pet ↔ Monster ↔ Pet) */
let _chainT = 0;
const CHAINS = {
  fight: [['pet', '비켜라 꼬맹이들!'], ['mob', '누구냐 넌!'], ['pet', '내가 상대다!']],
  hunt: [['pet', '저 녀석 냄새가 나!'], ['mob', '으르렁…'], ['pet', '덤벼!!!']],
  win: [['pet', '하하! 내 승리다!'], ['mob', '크윽… 기억해 두겠어…'], ['pet', '다음엔 더 세게 와라!']],
  arcade: [['pet', '오락실 가자!'], ['mob', '나도 한 판 끼워!'], ['pet', '니 실력으로 버티냐?']],
  cafe: [['pet', '냄새 좋다…'], ['mob', '간식 좀 줘라~'], ['pet', '안 돼! 내 거야!']]
};
function sayAt(text, x, y, z, dur){
  try {
    if (D.game.settings && D.game.settings.showBubbles === false) return false;
    const Fd = W.field; if (!Fd || !Fd.cam) return false;
    /* v172 병렬 5 (#44612·#44622): 필드 월드 말풍선은 전역 1개 — 티키타카 연속 대사도 새 말풍선이 이전 것을 교체 */
    if (D.app && D.app.mode === 'field' && typeof UI.clearWorldBubble === 'function') UI.clearWorldBubble();
    else if ((UI._bubbles || []).length >= 3) return false;
    UI.bubbleAt(String(text).slice(0, 22), x, y, z, Fd.cam, dur || 1.9); return true;
  } catch (e) { return false; }
}
SAI.tikitaka = function(kind){
  if (D.app.mode !== 'field') return false;
  const now = performance.now(); if (now - _chainT < 9000) return false; _chainT = now;
  const Fd = W.field; const leader = (Fd.party && Fd.party[0] && Fd.party[0].pet) ? Fd.party[0] : null;
  if (!leader) return false;
  const seq = CHAINS[kind] || CHAINS.fight; const px = Fd.player.x, pz = Fd.player.z;
  // 가까운 몬스터 또는 야생 펫 위치
  let mob = null; try { const pool = (W.wildV93 && W.wildV93.pool) || []; mob = pool.find(M => M.active && !M.dying && M.m && Math.hypot(M.x - px, M.z - pz) < 12) || null; } catch (e) {}
  const lx = leader.pet.group.position.x, lz = leader.pet.group.position.z;
  seq.forEach((s, i) => {
    setTimeout(() => {
      if (D.app.mode !== 'field') return;
      try {
        if (s[0] === 'pet') { const ent = D.leader(); const txt = s[1]; sayAt(txt, lx, 1.5, lz, 1.8); try { W.petMotion(leader.pet, i === 0 ? 'wiggle' : 'hop'); } catch (e) {} if (i === 0) { const q = SAI.quip(ent); if (q) setTimeout(() => { if (D.app.mode === 'field') sayAt(q, lx, 1.5, lz, 1.6); }, 420); } }
        else { const mx = mob ? mob.x : px + 2.4, mz = mob ? mob.z : pz - 1.6; const my = mob ? 2.0 : 1.4; sayAt(s[1], mx, my, mz, 1.7); }
      } catch (e) {}
    }, i * 1150);
  });
  return true;
};

/* ================================================================ 3) 1탭 [받아치기] 칩 (칭찬 / 놀리기 / 간식) */
SAI.buff = function(){ const b = D.game.storyAI && D.game.storyAI.buff; return (b && b.until > Date.now()) ? b : null; };
SAI.retort = function(kind){
  const g = D.game; const ent = D.leader(); if (!ent) return { ok: false, reason: 'nopet' };
  const Fd = W.field; const leader = Fd && Fd.party && Fd.party[0] ? Fd.party[0] : null;
  const lx = leader ? leader.pet.group.position.x : (Fd ? Fd.player.x : 0), lz = leader ? leader.pet.group.position.z : (Fd ? Fd.player.z : 0);
  let reply = ''; const S = g.storyAI;
  S.affinity = S.affinity || {};
  const key = ent.key; S.affinity[key] = (S.affinity[key] || 0);
  if (kind === 'praise') {
    reply = SAI.quip(ent, 'praise'); S.affinity[key] += 1; S.buff = { kind: 'praise', until: Date.now() + 45000, mul: 1.08, label: '칭찬 기분! 경험치·호감 +' };
    if (leader) W.petMotion(leader.pet, 'flip'); try { V96.sfx('chime'); } catch (e) {} try { UI.emoteAt && UI.emoteAt('heart', lx, 1.7, lz, Fd && Fd.cam, 1.5); } catch (e) {}
    g.coins += 5; D.save();
  } else if (kind === 'tease') {
    reply = SAI.quip(ent, 'tease'); S.buff = { kind: 'tease', until: Date.now() + 30000, mul: 1.15, label: '열받은 펫! 공격력 +15%' };
    if (leader) W.petMotion(leader.pet, 'slam'); try { V96.sfx('pop', 2); } catch (e) {} try { UI.emoteAt && UI.emoteAt('anger', lx, 1.7, lz, Fd && Fd.cam, 1.5); } catch (e) {}
  } else if (kind === 'snack') {
    if ((g.snacks || 0) <= 0) { UI.toast('간식이 없어요! 오락실·출석 보상으로 모아 보세요.', 'warn'); return { ok: false, reason: 'snack' }; }
    g.snacks -= 1; reply = SAI.quip(ent, 'snack'); S.affinity[key] += 2;
    try { D.grantXp(ent.uid, 18); } catch (e) {}
    S.buff = { kind: 'snack', until: Date.now() + 30000, mul: 1.05, label: '냠냠 만족! 성장 가속' };
    if (leader) W.petMotion(leader.pet, 'hop'); try { V96.sfx('coin'); } catch (e) {} try { UI.emoteAt && UI.emoteAt('star', lx, 1.7, lz, Fd && Fd.cam, 1.5); } catch (e) {}
  } else return { ok: false };
  S.tone = kind === 'tease' ? 'tease' : kind === 'praise' ? 'kind' : (S.tone || 'kind');
  S.lastRetort = kind; S.lastRetortAt = Date.now();
  sayAt(reply, lx, 1.55, lz, 2.0);
  try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
  D.save();
  return { ok: true, kind, reply, buff: S.buff.label, affinity: S.affinity[key], snacks: g.snacks };
};
function buildRetort(){
  if ($('#v96Retort')) return;
  const bar = document.createElement('div'); bar.id = 'v96Retort'; bar.className = 'v96-retort'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="vr-lbl">받아치기</span><button type="button" data-retort="praise">💗 칭찬</button><button type="button" data-retort="tease">😈 놀리기</button><button type="button" data-retort="snack">🍖 간식</button><span class="vr-buff"></span>';
  (document.getElementById('hud') || document.body).appendChild(bar);
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-retort]'); if (!b) return; const r = SAI.retort(b.getAttribute('data-retort')); if (r && r.ok) { try { V96.haptic(12); } catch (er) {} } });
}
/* v9.9 (#42175): 받아치기 바 — 필드 전투 중 상시 노출 금지. 카페에 들어온 직후에만 3.5초 작은 코너 칩으로 살짝 떴다 사라진다 */
let _retMode = null, _retUntil = 0, _retShown = false, _retBuffTxt = null;
function _retBufferReset(){ _retShown = false; _retBuffTxt = null; try { const b = $('#v96Retort'); if (b) { b.classList.remove('on'); const el = b.querySelector('.vr-buff'); if (el) el.textContent = ''; } } catch (e) {} }
setInterval(() => {
  /* v181 병렬 3 (#72473): 받아치기 바는 카페 전용 — 필드·미니게임에서 300ms 마다 document.querySelector(전체 문서) +
     .vr-buff textContent 쓰기를 하던 것을 카페일 때만으로 좁힌다(다른 모드 = DOM 쓰기 0) */
  const mode = D.app && D.app.mode;
  if (mode !== 'cafe') { if (_retMode !== null || _retShown) { _retMode = null; _retBufferReset(); } return; }
  const bar = $('#v96Retort'); if (!bar) return;
  const now = performance.now();
  const modalOpen0 = !!document.querySelector('.v9-modal.open, #arcadeHubModal.open, #arcadePlay.show, #arenaUI.show, #creatorScr.open, #hudMenu.open');
  const inCafe = !!D.leader() && !modalOpen0;
  if (inCafe && _retMode !== 'cafe') { _retMode = 'cafe'; _retUntil = now + 3600; }
  if (!inCafe) _retMode = null;
  const show = inCafe && now < _retUntil;
  if (show !== _retShown) { _retShown = !!show; bar.classList.toggle('on', !!show); }
  const bf = SAI.buff(); const el = bar.querySelector('.vr-buff'); if (el) { const tx = bf ? bf.label : ''; if (tx !== _retBuffTxt) { _retBuffTxt = tx; el.textContent = tx; } }
}, 300);

/* ================================================================ 4) 채팅 키워드 응답 (티어별 스케일) */
const CHAT_KEYS = [
  { re: /(귀여|귀욤|이쁘|예쁘|사랑|최고)/, kind: 'praise' },
  { re: /(바보|멍청|못생|쪼끄|약하|호접)/, kind: 'tease' },
  { re: /(밥|간식|배고|먹|냠냠)/, kind: 'snack' },
  { re: /(싸우|전투|덤벼|공격|결투)/, kind: 'fight' },
  { re: /(놀자|산책|같이|게임|오락실)/, kind: 'play' }
];
SAI.chatReply = function(text){
  const t = String(text || ''); const k = CHAT_KEYS.find(c => c.re.test(t)); if (!k) return null;
  const ent = D.leader(); const g = D.game;
  if (k.kind === 'fight' && D.app.mode === 'field') { SAI.tikitaka('fight'); }
  let line;
  const reply = SAI.quip(ent, k.kind === 'fight' ? null : k.kind);
  const tier = SAI.tierOf(ent);
  if (k.kind === 'talk') line = reply;
  line = reply;
  if (tier === 'awakened' && k.kind === 'praise') line = '흥! 각성한 나한테 칭찬이라니, 아직 안 죽었군!';
  if (tier === 'awakened' && k.kind === 'tease') line = '어쭈? 주인이 나한테 덤비겠다고? ㅋㅋ';
  if (tier === 'baby' && k.kind === 'fight') line = '응애… 싸우기 무서워!';
  const Fd = W.field; const leader = Fd && Fd.party && Fd.party[0];
  if (leader && Fd && Fd.cam) { sayAt(line, leader.pet.group.position.x, 1.55, leader.pet.group.position.z, 2.2); try { W.petMotion(leader.pet, k.kind === 'tease' ? 'slam' : 'hop'); } catch (e) {} try { UI.emoteAt && UI.emoteAt(k.kind === 'tease' ? 'anger' : k.kind === 'praise' ? 'heart' : k.kind === 'snack' ? 'star' : 'exclamation', leader.pet.group.position.x, 1.7, leader.pet.group.position.z, Fd.cam, 1.5); } catch (e) {} }
  try { UI.toast('🐾 ' + (ent ? D.PETS[ent.key].ko : '펫') + ': ' + line, 'good'); } catch (e) {}
  g.storyAI.chatN = (g.storyAI.chatN || 0) + 1;
  return line;
};
if (UI.arcade && UI.arcade.sendChat) {
  const _send = UI.arcade.sendChat;
  UI.arcade.sendChat = function(text){ const r = _send.apply(this, arguments); try { if (r) setTimeout(() => { try { SAI.chatReply(text); } catch (e) {} }, 320); } catch (e) {} return r; };
}

/* ================================================================ 5) 상황 인식 NPC 대사 */
let _npcT = 0;
SAI.npcLine = function(){
  const g = D.game; const Fd = W.field;
  const hour = (g.time * 24) % 24; const night = Fd && Fd.night;
  const lead = D.leader(); const tier = lead ? SAI.tierOf(lead) : 'baby';
  const cands = [];
  if (Fd && Fd.player && Fd.player.hp != null && Fd.player.maxHp && Fd.player.hp / Fd.player.maxHp < 0.35) cands.push('상인 몽이: "피가 얼마 없어! 간식 챙겨 먹어!"');
  if (g.coins >= 2000) cands.push('상인 몽이: "코인 ' + g.coins + '개 부자네! 카페 가구 좀 사 가!"');
  if (tier === 'awakened') cands.push('대장장이 그렌: "저 무지개 오라… 각성 펫이라니! 대단해!"');
  if (tier === 'king') cands.push('결투장 사부: "대왕급 펫이라니, 한 판 붙어 볼 만하겠군!"');
  if (g.dungeon && g.dungeon.bossDefeated) cands.push('마을지기: "던전 보스 수호자를 쓰러뜨렸다며? 영웅이구나!"');
  if (night) cands.push('부엉이 상인: "밤이 깊었어… 달빛 연못엔 밤에만 나오는 친구가 있지"');
  else if (hour < 12) cands.push('카페 손님: "아침 햇살 좋다~ 오늘 오락실 한 판 어때?"');
  else if (hour < 18) cands.push('카페 손님: "따뜻한 오후야. 카페에 손님이 북적북적!"');
  if ((g.arcade && g.arcade.totalWins || 0) >= 5) cands.push('오락실 주인: "오락실 고수시네요! 경품 교환소 구경해 보세요!"');
  if ((g.streak || 0) >= 3) cands.push('결투장 사부: "연승 ' + g.streak + '! 이 기세, 최고 컵까지 가겠는걸?"');
  const aff = Object.values((g.storyAI && g.storyAI.affinity) || {}).sort((a, b) => b - a)[0] || 0;
  if (aff >= 5) cands.push('마을 아이: "그 펫이랑 엄청 친한가 봐! 호감도 ' + aff + '!"');
  if (g.shop && g.shop.loginDay >= 3) cands.push('출석 도우미: "연속 ' + g.shop.loginDay + '일째 출석! 대단해요!"');
  if (!cands.length) cands.push('마을지기: "팡팡 펫 월드에 온 걸 환영해! 오락실 신작 5종이 열렸어!"');
  return pick(cands);
};
function npcTick(){
  /* v9.9 (#42175): 카페 손님 대사는 필드 중앙을 가리지 않도록 카페에 있을 때만, 하단 슬림 토스트로 */
  const el0 = $('#v96Npc');
  if (!D.app || D.app.mode !== 'cafe' || document.querySelector('.v9-modal.open, #arcadeHubModal.open, #arcadePlay.show, #arenaUI.show, #creatorScr.open, #hudMenu.open')) { if (el0) el0.classList.remove('on'); return; }
  const now = performance.now(); if (now - _npcT < 12000) return; _npcT = now;
  try {
    let el = el0; if (!el) { el = document.createElement('div'); el.id = 'v96Npc'; el.className = 'v96-npc'; (document.getElementById('hud') || document.body).appendChild(el); }
    el.textContent = SAI.npcLine(); el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3400);
  } catch (e) {}
}
setInterval(npcTick, 2500);

/* ================================================================ 6) 다이내믹 스토리 디렉터 (직업 · 펫 성격/티어 · 활동 · 말투 분기) */
const QUESTS = [
  /* v88: 퀘스트 보상 체감 상향 — 코인·사탕·티켓 + 모험가 XP, 클리어 팝업/3D 팡파르/다음 미션 즉시 연결 */
  { id: 'q_arcade', ko: '오락실 신작에 도전!', chip: '오락실 신작 도전', desc: '신작 미니게임(붕어빵·블럭·애로우·포션·헬릭스·정리·타일) 중 1판 플레이', goal: 1, key: 'newgame', reward: { tickets: 4, coins: 150, xp: 12 } },
  { id: 'q_match3', ko: '스위트 팡팡! 한 판!', chip: '스위트 팡팡!', desc: '스위트 팡팡! 미니게임 1판 클리어', goal: 1, key: 'match3win', reward: { treats: 3, coins: 120, xp: 12 } },
  { id: 'q_boom', ko: '콤보 폭발을 보여 줘!', chip: '콤보 폭발 ×2', desc: '미니게임에서 별 2개 이상 클리어 ×2', goal: 2, key: 'star2', reward: { tickets: 3, coins: 180, xp: 16 } },
  { id: 'q_feed', ko: '펫 간식 타임', chip: '간식 먹이기', desc: '받아치기 [간식] 또는 요리 먹이기 2회', goal: 2, key: 'feed', reward: { treats: 3, coins: 60, xp: 8 } },
  { id: 'q_tame', ko: '새로운 색 변종 친구!', chip: '색 변종 친구', desc: '야생 펫 포획 또는 색 변종 1마리 획득', goal: 1, key: 'tame', reward: { tickets: 4, coins: 100, xp: 12 } },
  { id: 'q_battle', ko: '결투장 한 승!', chip: '결투장 1승', desc: '결투장에서 1승 (아레나 전투)', goal: 1, key: 'arenawin', reward: { coins: 220, treats: 2, xp: 16 } }
];
/* v88: 퀘스트 보상 팝업 카드 + 3D 팡파르 */
SAI.questRewardPopup = function(q, r, nextQ){
  try {
    let el = document.getElementById('questRewardPop');
    if (!el) { el = document.createElement('div'); el.id = 'questRewardPop'; el.className = 'quest-reward-pop'; el.setAttribute('aria-live', 'polite'); (document.getElementById('hud') || document.body).appendChild(el); }
    const QV = '?v=174'; const chips = [];
    if (r.tickets) chips.push('<span class="qrp-chip t"><img src="assets/icons/chibi/128/arcade_ticket.png' + QV + '" alt="" draggable="false">티켓 +' + r.tickets + '</span>');
    if (r.coins) chips.push('<span class="qrp-chip c"><img src="assets/icons/chibi/128/coin.png' + QV + '" alt="" draggable="false">코인 +' + r.coins + '</span>');
    if (r.treats) chips.push('<span class="qrp-chip s"><img src="assets/icons/chibi/128/evo_candy.png' + QV + '" alt="" draggable="false">진화 사탕 +' + r.treats + '</span>');
    if (r.xp) chips.push('<span class="qrp-chip x"><img src="assets/artpack/suika/star.webp' + QV + '" alt="" draggable="false">모험가 XP +' + r.xp + '</span>');
    el.innerHTML = '<div class="qrp-in"><div class="qrp-ico"><img src="assets/icons/chibi/128/trophy.png' + QV + '" alt="" draggable="false"></div><div class="qrp-body"><span class="qrp-kicker">STORY QUEST CLEAR!</span><b class="qrp-title">' + esc(q.ko) + '</b><div class="qrp-chips">' + chips.join('') + '</div>' + (nextQ ? '<span class="qrp-next">다음 미션 자동 연결 ▶ ' + esc(nextQ.ko) + '</span>' : '') + '</div></div>';
    /* v91(?v=92): 우선순위 큐 — 다른 배지(레이드/보스)와 동시 노출 금지, 1개씩 교대 */
    const _show = function(){ try { el.classList.add('on'); } catch (e) {} };
    const _hide = function(){ try { el.classList.remove('on'); } catch (e) {} };
    if (UI && UI.alert) UI.alert.show('quest', 90, _show, _hide, 3400);
    else { el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(_hide, 3400); }
  } catch (e) {}
};
SAI.questFanfare = function(){
  try {
    const Fd = W.field; const P = Fd && Fd.player;
    if (D.FX && D.FX.boomAt && Fd && P && Fd.cam) D.FX.boomAt({ x: P.x, y: 1.35, z: P.z }, Fd.cam, { intensity: 0.75, color: '#F4B63F', kind: 'star', sound: 'fever', spread: 0.5 }); /* v91: 과한 폭발 축소 */
    else if (D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.6, intensity: 0.75, color: '#F4B63F', kind: 'star', sound: 'fever', spread: 0.55 });
  } catch (e) {}
  try {
    const Fd = W.field; const P = Fd && Fd.player;
    if (Fd && Fd.scene && P && Fd.fx) {
      /* v91: 흰 링 제거 · 골드 링 1겹(2.6m) · 별가루 12개로 절제 */
      Fd.fx.ring(P.x, P.z, { color: 0xf4b63f, r0: 0.4, r1: 2.6, life: 0.5, opacity: 0.8 });
      Fd.fx.burst(P.x, 1.3, P.z, { color: 0xffe066, count: 12, speed: 3.0, up: 3.6, size: 0.26, life: 0.7, tex: 'star_01', grav: 6 });
      if (D.Sakuga && W.svSak) W.svSak(Fd.scene, 'ko_finisher', { x: P.x, y: 1.7, z: P.z, pal: 'impact_amber', size: 3.2, add: true });
    }
  } catch (e) {}
  try { const S = Sfx(); if (S.bossFanfare) S.bossFanfare(); else if (S.victory) S.victory(); if (S.jingleWin) setTimeout(() => { try { Sfx().jingleWin(); } catch (e) {} }, 220); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings && D.game.settings.vibration !== false) navigator.vibrate([20, 30, 40]); } catch (e) {}
};
const TONE_LINE = { kind: '큐비: "함께라면 어디든 갈 수 있어!"', tease: '큐비: "이 정도는 식은 죽 먹기지!"', drama: '큐비: "……내 간식을 가로챈 대가, 치러야지."' };
SAI.quest = function(){ const S = D.game.storyAI; return { cur: S.questId ? (QUESTS.find(q => q.id === S.questId) || null) : null, step: S.questStep || 0, tone: S.tone || 'kind', done: !!S.questDone }; };
SAI.pickQuest = function(silent){
  const S = D.game.storyAI; const g = D.game;
  const cls = (g.hero || {}).cls || 'knight';
  const lead = D.leader(); const tier = lead ? SAI.tierOf(lead) : 'baby';
  const personal = lead ? (D.PET_PERSONALITY[lead.key] || '장난') : '장난';
  const pool = QUESTS.filter(q => q.id !== S.questId);
  // 최근 활동 기반 가중: 오락실을 안 했으면 오락실 추천
  const recentArcade = (g.arcade && g.arcade.totalPlayed || 0);
  let q;
  if (recentArcade < 2 && pool.some(x => x.id === 'q_arcade')) q = pool.find(x => x.id === 'q_arcade');
  else if (recentArcade < 2 && pool.length) q = pick(pool);
  else if (tier === 'baby') q = pool.find(x => x.id === 'q_tame') || pick(pool);
  else if (tier === 'awakened') q = pool.find(x => x.id === 'q_boom') || pick(pool);
  else if (cls === 'knight' || cls === 'barbarian') q = pool.find(x => x.id === 'q_battle') || pick(pool);
  else q = pick(pool);
  if (!q) q = pick(pool) || QUESTS[0];
  S.questId = q.id; S.questStep = 0; S.questDone = false; S.questMeta = { cls, tier, personal, tone: S.tone || 'kind' };
  D.save(); SAI.renderQuest(true);
  if (!silent) { try { UI.toast('새 스토리 미션: ' + q.ko + ' — ' + q.desc, 'good'); } catch (e) {} }
  return q;
};
SAI.progress = function(key, n){
  const S = D.game.storyAI; if (!S.questId || S.questDone) return;
  const q = QUESTS.find(x => x.id === S.questId); if (!q || q.key !== key) return;
  S.questStep = (S.questStep || 0) + (n || 1);
  if (S.questStep >= q.goal) {
    S.questDone = true; const r = q.reward || {}; const g = D.game;
    if (r.tickets) g.shop.tickets += r.tickets; if (r.coins) g.coins += r.coins; if (r.treats) g.treats += r.treats;
    if (r.xp && D.addHeroXp) { try { const xp2 = D.addHeroXp(r.xp); if (xp2 && xp2.ups > 0) UI.toast('모험가 레벨 업! Lv.' + xp2.lvl, 'good'); } catch (e) {} }
    D.save();
    /* v88: 보상 팝업 + 3D 팡파르 + 다음 미션 즉시 자동 연결 */
    let nextQ = null; try { nextQ = SAI.pickQuest(true); } catch (e) {}
    S._lastReward = { id: q.id, ko: q.ko, reward: Object.assign({}, r), next: nextQ ? nextQ.id : null, at: Date.now() };
    try { V96.sfx('win'); V96.confetti(document.body, 12); } catch (e) {} /* v91: 콘페티 남발 축소 38→12 */
    try { SAI.questFanfare(); } catch (e) {}
    try { SAI.questRewardPopup(q, r, nextQ); } catch (e) {}
    try { SAI.renderQuest(true); } catch (e) {}
    try { if (UI.refreshHud) UI.refreshHud(); } catch (e) {}
  } else { /* v181 병렬 3: 킬마다 오는 퀘스트 진행 저장은 1200ms 디바운스로 합침(pagehide·백그라운드 즉시 flush) */ (typeof D.saveDebounced === 'function' ? D.saveDebounced() : D.save()); SAI.renderQuest(true); }
  SAI.renderQuest();
};
SAI.renderQuest = function(flash){
  try {
    const chip = $('#v96StoryChip'); if (!chip) return;
    const S = D.game.storyAI; const q = S.questId ? QUESTS.find(x => x.id === S.questId) : null;
    if (!q) return;
    /* v118(#59170): 펼침 카드 1줄 — 짧은 미션명(chip) + 진행도 */
    const short = q.chip || q.ko;
    const txt = S.questDone ? (short + ' 완료!') : (short + ' ' + Math.min(S.questStep || 0, q.goal) + '/' + q.goal);
    /* v131: 🎬 이모지 대신 치비 오락실 게임기 PNG */
    if (chip._v131txt !== txt) { chip._v131txt = txt; chip.innerHTML = '<img class="v96-storyico" src="assets/icons/chibi/128/arcade_machine.png?v=174" alt="" draggable="false"><span>' + txt + '</span>'; }
    chip.classList.toggle('done', !!S.questDone);
    if (flash) { chip.classList.remove('flash'); void chip.offsetWidth; chip.classList.add('flash'); }
  } catch (e) {}
};
SAI.openDirector = function(){
  let m = document.getElementById('v96StoryModal');
  const S = D.game.storyAI; const q = S.questId ? QUESTS.find(x => x.id === S.questId) : null;
  const meta = S.questMeta || {}; const Q = D.PET_QUIPS;
  const html = '<div class="v96-director">' +
    '<div class="vd-head"><b>🎬 스토리 디렉터</b><span>직업 · 펫 성격 · 최근 활동 · 말투에 맞춘 분기 미션</span></div>' +
    '<div class="vd-meta"><span>직업 <b>' + esc((D.HERO_CLASSES[meta.cls] || {}).ko || '기사') + '</b></span><span>펫 성격 <b>' + esc(meta.personal || '장난') + '</b></span><span>티어 <b>' + esc(meta.tier || 'baby') + '</b></span></div>' +
    '<div class="vd-tone"><span>모험가 말투</span>' + ['kind', 'tease', 'drama'].map(t => '<button type="button" class="vd-tbtn' + ((S.tone || 'kind') === t) ? ' on' : '' + '" data-vd-tone="' + t + '">' + ({ kind: '친절', tease: '장난', drama: '도발' }[t]) + '</button>').join('') + '</div>' +
    '<p class="vd-line">' + esc(TONE_LINE[S.tone || 'kind']) + '</p>' +
    (q ? '<div class="vd-quest"><b>' + esc(q.ko) + ' <em>' + Math.min(S.questStep || 0, q.goal) + '/' + q.goal + '</em></b><span>' + esc(q.desc) + '</span><small>보상: ' + [q.reward.tickets ? '오락실 티켓 +' + q.reward.tickets : '', q.reward.coins ? '코인 +' + q.reward.coins : '', q.reward.treats ? '진화 사탕 +' + q.reward.treats : ''].filter(Boolean).join(' · ') + '</small></div>' : '') +
    '<div class="vd-quips"><b>펫 한마디</b><span>' + esc(SAI.quip(D.leader())) + '</span></div>' +
    '<div class="vd-btns"><button type="button" class="v9-btn solid" data-vd-reroll="1">다른 미션 받기</button><button type="button" class="v9-btn" data-v96-close="1">닫기</button></div></div>';
  if (!m) { m = document.createElement('div'); m.id = 'v96StoryModal'; m.className = 'v9-modal v96-modal'; m.setAttribute('aria-hidden', 'true'); document.body.appendChild(m); }
  m.innerHTML = '<div class="v9-sheet glass v96-sheet" role="dialog" aria-label="스토리 디렉터">' + html + '</div>';
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  m.querySelectorAll('[data-vd-tone]').forEach(b => b.addEventListener('click', () => { S.tone = b.getAttribute('data-vd-tone'); D.save(); SAI.openDirector(); }));
  const rr = m.querySelector('[data-vd-reroll]'); if (rr) rr.addEventListener('click', () => { SAI.pickQuest(); SAI.openDirector(); });
};
function buildStoryUi(){
  if ($('#v96StoryChip')) return;
  const hud = document.getElementById('hud') || document.body;
  const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'v96StoryChip'; chip.className = 'v96-storychip glass'; chip.innerHTML = '<img class="v96-storyico" src="assets/icons/chibi/128/arcade_machine.png?v=174" alt="" draggable="false"><span>스토리 미션</span>';
  const ql = $('#questLine'); if (ql && ql.parentNode) ql.parentNode.insertBefore(chip, ql.nextSibling); else hud.appendChild(chip);
  chip.addEventListener('click', () => SAI.openDirector());
  try { if (!D.game.storyAI.questId) SAI.pickQuest(); else SAI.renderQuest(); } catch (e) {}
}
setInterval(() => { try { if (D.app && D.app.mode === 'field') { SAI.renderQuest(); } } catch (e) {} }, 1500);

/* -------- 진행 훅 -------- */
const _onArcadeEnd = W.onArcadeEnd;
W.onArcadeEnd = function(game, res){
  try {
    if (res && res.win) {
      if (D.NEW_GAME_DEFS[game]) SAI.progress('newgame', 1);
      if (game === 'match3') SAI.progress('match3win', 1);
      if ((res.stars || 0) >= 2) SAI.progress('star2', 1);
      if (game === 'blockblast' || game === 'bungeo' || game === 'potionsort') { try { SAI.tikitaka('win'); } catch (e) {} }
    }
    if (D.app && D.app.mode === 'arcade' && Math.random() < 0.3) { /* 오락실엔 필드 말풍선 없음 */ }
  } catch (e) {}
  return _onArcadeEnd ? _onArcadeEnd.apply(this, arguments) : undefined;
};
const _onGrant = D.onGrant;
D.onGrant = function(ent){ try { SAI.progress('tame', 1); } catch (e) {} if (typeof _onGrant === 'function') { try { return _onGrant.apply(this, arguments); } catch (e) {} } };
const _feed = D.feedDish;
D.feedDish = function(){ const r = _feed.apply(this, arguments); try { if (r && r.ok) SAI.progress('feed', 1); } catch (e) {} return r; };
const _arenaWin = W.onArenaEnd;
if (_arenaWin) { /* onArenaEnd registers callbacks; hook via W.arenaWin events not trivial — progress via streak check */ }
setInterval(() => {
  try {
    const S = D.game.storyAI; if (!S || S.questId !== 'q_battle' || S.questDone) return;
    if ((D.game.trophies && (D.game.trophies.bronze || D.game.trophies.silver || D.game.cupsWon && Object.values(D.game.cupsWon).some(v => v > 0)))) SAI.progress('arenawin', 1);
  } catch (e) {}
}, 2000);

/* -------- 초기화 -------- */
SAI.init = function(){
  buildRetort(); buildStoryUi();
  setInterval(() => { try { if (D.app && D.app.mode === 'field' && W.field.party) W.field.party.forEach(p => W.updatePetMotion && W.updatePetMotion(p.pet, 0.06)); } catch (e) {} }, 60);
  setInterval(() => { try { if (D.app && D.app.mode === 'field' && Math.random() < 0.35) SAI.tikitaka(pick(['hunt', 'cafe', 'arcade', 'fight'])); } catch (e) {} }, 14000);
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { SAI.init(); } catch (e) {} }, 800));
else setTimeout(() => { try { SAI.init(); } catch (e) {} }, 800);
Object.assign(V96.api, {
  storyAI: { lastReward(){ return D.game.storyAI._lastReward || null; }, questRewardPopup(q, r, nq){ SAI.questRewardPopup(q || QUESTS[0], r || QUESTS[0].reward, nq || null); return true; }, quip(kind){ return SAI.quip(D.leader(), kind); }, tier(){ return SAI.tierOf(D.leader()); }, retort(kind){ return SAI.retort(kind); }, buff(){ return SAI.buff(); }, tikitaka(kind){ _chainT = 0; return SAI.tikitaka(kind || 'fight'); }, npcLine(){ return SAI.npcLine(); }, chatReply(text){ return SAI.chatReply(text); }, quest(){ const q = SAI.quest(); return Object.assign({ questId: D.game.storyAI.questId, chip: ($('#v96StoryChip') || {}).textContent || '', tone: D.game.storyAI.tone, affinity: Object.assign({}, D.game.storyAI.affinity) }, { cur: q.cur ? { id: q.cur.id, ko: q.cur.ko, goal: q.cur.goal } : null, step: q.step, done: q.done }); }, pickQuest(){ const q = SAI.pickQuest(); return q ? q.id : null; }, progress(key, n){ SAI.progress(key, n); return SAI.quest(); }, openDirector(){ SAI.openDirector(); return true; }, closeDirector(){ const m = $('#v96StoryModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } return true; }, retortBar(){ const b = $('#v96Retort'); return b ? { on: b.classList.contains('on'), buttons: Array.from(b.querySelectorAll('[data-retort]')).map(x => x.textContent) } : null; }, chatN(){ return (D.game.storyAI || {}).chatN || 0; } }
});

})(window.CPL);

;

/* ─── [12/15] petland-v96-characters.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — KayKit 신규 7클래스 (총 12클래스 · 5스킨 = 60종)
   출처: GeorgeQLe/assets-kaykit-3d-characters (CC0-1.0) — Mystery Monthly Series 4/5/6 + Adventurers 2.0 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const THREE = window.THREE;

const NEW_CLASSES = {
  paladin: { cls: 'paladin', ko: '성기사', role: '방패 수호 · 성광 강타', file: 'assets/heroes/paladin.glb', weapon: '성스러운 망치', atk: 14, spd: 7.1, range: 2.8, cd: 0.62, hits: 2, color: '#ffe08a', skill: '성광 쇄도', skillDesc: '전방으로 성스러운 빛의 망치를 내리쳐 광역 폭발!', desc: '든든한 성기사! 묵직한 망치 강타로 주변 적을 정화해요.', atkClip: '2H_Melee_Attack_Chop', atkClip2: '2H_Melee_Attack_Slice', atkClip3: '2H_Melee_Attack_Chop', atkClip4: '2H_Melee_Attack_Slice', skillClip: '2H_Melee_Attack_Chop', icon: 'sword' },
  ninja: { cls: 'ninja', ko: '닌자', role: '초고속 연격 · 잔상 회피', file: 'assets/heroes/ninja.glb', weapon: '그림자 약탈 단검', atk: 6, spd: 8.6, range: 2.0, cd: 0.21, hits: 1, color: '#3de0ff', skill: '연옥 수리검', skillDesc: '전방으로 수리검 5연타를 날려 적을 베어 넘김!', desc: '그림자처럼 빠른 닌자! 압도적인 공격 속도로 적을 몰아쳐요.', atkClip: '1H_Melee_Attack_Stab', atkClip2: '1H_Melee_Attack_Slice_Diagonal', atkClip3: '1H_Melee_Attack_Slice_Horizontal', atkClip4: '1H_Melee_Attack_Chop', skillClip: '1H_Melee_Attack_Chop', icon: 'dagger' },
  witch: { cls: 'witch', ko: '마녀', role: '광역 저주 · 연쇄 폭발', file: 'assets/heroes/witch.glb', weapon: '별빛 빗자루', atk: 10, spd: 7.0, range: 9.8, cd: 0.78, hits: 1, color: '#c06cff', skill: '별빛 소나기', skillDesc: '하늘에서 별빛 폭탄이 쏟아져 넓은 범위를 폭발!', desc: '수상한 마녀의 별빛 마법! 먼 거리에서 연쇄 폭발을 일으켜요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', atkClip4: 'Spellcast_Shoot', skillClip: 'Spellcast_Raise', icon: 'staff' },
  blackknight: { cls: 'blackknight', ko: '흑기사', role: '중갑 돌격 · 공포의 일격', file: 'assets/heroes/blackknight.glb', weapon: '심연의 대검', atk: 20, spd: 6.7, range: 3.1, cd: 0.9, hits: 1, color: '#8a7dff', skill: '심연 강타', skillDesc: '검을 땅에 꽂아 암흑 충격파를 퍼뜨립니다!', desc: '칠흑 갑옷의 흑기사! 느리지만 한 방이 무시무시해요.', atkClip: '2H_Melee_Attack_Chop', atkClip2: '2H_Melee_Attack_Slice', atkClip3: '2H_Melee_Attack_Chop', atkClip4: '2H_Melee_Attack_Slice', skillClip: '2H_Melee_Attack_Chop', icon: 'axe' },
  vampire: { cls: 'vampire', ko: '뱀파이어', role: '흡혈 · 생명력 회복', file: 'assets/heroes/vampire.glb', weapon: '붉은 발톱', atk: 9, spd: 7.8, range: 2.2, cd: 0.34, hits: 2, color: '#ff5c7a', skill: '붉은 만찬', skillDesc: '적의 생명력을 흡수해 체력을 회복합니다!', desc: '우아한 뱀파이어! 빠른 연격으로 적을 쓰러뜨리며 회복해요.', atkClip: '1H_Melee_Attack_Slice_Horizontal', atkClip2: '1H_Melee_Attack_Stab', atkClip3: '1H_Melee_Attack_Slice_Diagonal', atkClip4: '1H_Melee_Attack_Chop', skillClip: '1H_Melee_Attack_Chop', icon: 'dagger' },
  druid: { cls: 'druid', ko: '드루이드', role: '자연 마법 · 치유의 가시', file: 'assets/heroes/druid.glb', weapon: '고대 자연 지팡이', atk: 11, spd: 7.2, range: 9.2, cd: 0.72, hits: 1, color: '#7fe08a', skill: '대지의 가시', skillDesc: '전방에 자연의 가시 폭풍을 일으켜 적을 꿰뚫습니다!', desc: '숲의 수호자! 자연 마법으로 적을 꿰뚫고 아군을 치유해요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', atkClip4: 'Spellcast_Shoot', skillClip: 'Spellcast_Raise', icon: 'leaf' },
  cleric: { cls: 'cleric', ko: '사제', role: '축복 · 빛의 방패', file: 'assets/heroes/cleric.glb', weapon: '축복의 홀', atk: 13, spd: 7.2, range: 3.0, cd: 0.58, hits: 2, color: '#ffe1a8', skill: '천상의 축복', skillDesc: '성스러운 빛기둥이 주변을 감싸 적을 정화하고 체력을 회복!', desc: '따뜻한 빛의 사제! 홀 강타와 축복으로 팀을 지켜요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', atkClip4: 'Spellcast_Shoot', skillClip: 'Spellcast_Raise', icon: 'spark' }
};
Object.keys(NEW_CLASSES).forEach(k => { D.HERO_CLASSES[k] = NEW_CLASSES[k]; if (D.HERO_ORDER.indexOf(k) < 0) D.HERO_ORDER.push(k); });
D.HERO_ORDER.forEach(cls => D.registerClassEquipment(cls));
D.HERO_TOTAL = D.HERO_ORDER.length; // 12
D.HERO_SUBCLASS = { knight: '전사', barbarian: '버서커', mage: '마법사', rogue: '로그', ranger: '궁수', paladin: '성기사', ninja: '닌자', witch: '마녀', blackknight: '흑기사', vampire: '뱀파이어', druid: '드루이드', cleric: '사제' };
// 생존 모드 스타터 확장 (기존 5클래스의 무기를 역할에 맞게 재활용)
if (W.SV_STARTERS) {
  const add = { paladin: { weapon: 'holy', wname: '성스러운 대망치', wdesc: '전방 넓은 부채꼴 성스러운 강타', bonus: '최대 HP +28 · 성광 수호', mod: { dmg: 1.0, hp: 28, speed: 1.0 } },
    ninja: { weapon: 'daggerfan', wname: '그림자 수리검', wdesc: '부채꼴로 쏟아지는 초고속 수리검', bonus: '이동 +18% · 잔상 질주', mod: { dmg: 0.95, hp: 0, speed: 1.18 } },
    witch: { weapon: 'bolt', wname: '별빛 폭발', wdesc: '적에게 날아가 폭발하는 별빛', bonus: '오라 범위 +25% · 저주 공명', mod: { dmg: 1.08, hp: 0, speed: 1.0, aura: 1.25 } },
    blackknight: { weapon: 'boom', wname: '심연 회전검', wdesc: '적을 향해 던졌다 돌아오는 대검', bonus: '피해 +22% · 흑공포', mod: { dmg: 1.22, hp: 10, speed: 0.94 } },
    vampire: { weapon: 'daggerfan', wname: '붉은 발톱', wdesc: '연속으로 찢어내는 흡혈 발톱', bonus: '이동 +12% · 흡혈', mod: { dmg: 1.0, hp: 12, speed: 1.12 } },
    druid: { weapon: 'arrow', wname: '자연의 가시', wdesc: '여러 적을 꿰뚫는 긴 사거리 가시', bonus: '경험치 +18% · 숲의 축복', mod: { dmg: 1.0, hp: 0, speed: 1.06, xp: 1.18 } },
    cleric: { weapon: 'holy', wname: '축복의 홀', wdesc: '전방 넓은 부채꼴 축복의 빛', bonus: '최대 HP +30 · 재생', mod: { dmg: 1.0, hp: 30, speed: 1.0 } } };
  Object.keys(add).forEach(k => { if (!W.SV_STARTERS[k]) W.SV_STARTERS[k] = Object.assign({ cls: k, ko: (D.HERO_CLASSES[k] || {}).ko || k }, add[k]); });
}

/* GLB 로딩 (부팅 후 백그라운드) */
const _pending = {};
function loadNewHeroes(){
  if (!window.THREE || !THREE.GLTFLoader) return;
  const loader = new THREE.GLTFLoader();
  Object.keys(NEW_CLASSES).forEach(cls => {
    if (W.ASSETS.heroes && W.ASSETS.heroes[cls]) return;
    if (_pending[cls]) return; _pending[cls] = true;
    loader.load(NEW_CLASSES[cls].file, (g) => {
      W.ASSETS.heroes = W.ASSETS.heroes || {};
      W.ASSETS.heroes[cls] = g; _pending[cls] = false;
      D.V96_LOADED = D.V96_LOADED || {}; D.V96_LOADED[cls] = true;
      // 캐릭터 선택 화면이 열려 있으면 미리보기 갱신
      try { if (UI.creatorState && UI.creatorState().open && UI.refreshCreatorRender) UI.refreshCreatorRender(); } catch (e) {}
      try { if (D.app?.started && D.game?.hero?.cls === cls && W.field?.hero && W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {}
    }, undefined, (err) => { _pending[cls] = false; try { console.warn('[v96 hero load]', cls, err); } catch (e) {} });
  });
}
function whenReady(){ try { if (W.ASSETS && W.ASSETS.heroes) loadNewHeroes(); } catch (e) {} }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { whenReady(); setTimeout(whenReady, 2500); });
else { whenReady(); setTimeout(whenReady, 2500); }

/* 로딩 상태/캐릭터 목록 API */
Object.assign(V96.api, {
  heroes(){ return D.HERO_ORDER.map(k => { const c = D.HERO_CLASSES[k]; return { cls: k, ko: c.ko, role: c.role, color: c.color, loaded: !!(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[k]), new: !!NEW_CLASSES[k] }; }); },
  heroCount(){ return { classes: D.HERO_ORDER.length, tints: D.HERO_TINTS.length, skins: D.HERO_ORDER.length * D.HERO_TINTS.length }; },
  /* v54(#49984): 캐릭터 선택창이 열리면 미로딩 클래스 GLB 전부 즉시 로드 트리거 (완료 콜백이 미리보기 갱신) */
  preloadHeroes(){ loadNewHeroes(); return Object.keys(NEW_CLASSES).filter(k => !(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[k])); },
  heroLoading(){ return Object.keys(NEW_CLASSES).filter(k => !(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[k])); },
  setHeroClass(cls){ const ok = W.setHeroClass ? W.setHeroClass(cls) : false; if (ok) { try { if (W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {} UI.refreshHud && UI.refreshHud(); } return ok; }
});
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);

;

/* ─── [13/15] petland-cinematic.js ─── */
/* Shared cinematic clock: rendering is owned by the existing game loop. */
(function(D){
'use strict';
const opening = {
 id:'opening', duration:15,
 shots:[{at:0,end:5},{at:5,end:10},{at:10,end:15}],
 captions:[
  /* v105: 현재 본게임 스토리(광장 → 간식으로 첫 친구 → 오락실·던전·설원·공룡 모험)와 이어지는 기승전결 3막 자막 */
  {at:0.45,end:4.6,speaker:'평화로운 펫 광장',text:'광장에 오늘도 펫 친구들이 신나게 모여 있어요.'},
  {at:5.2,end:9.5,speaker:'첫 친구',text:'떨어진 간식을 냠냠! 배가 부른 친구가 꼬리를 흔들며 다가와요.'},
  {at:10.2,end:14.7,speaker:'모험가',text:'이제 오락실 · 던전 · 설원 · 공룡 모험까지 함께 떠나 볼까요?'}
 ]
};
const activeAt=(items,t)=>items.findIndex(x=>t>=x.at&&t<x.end);
function create(def,hooks={}){
 if(!Number.isFinite(def.duration)||def.duration<=0)throw Error('Invalid cinematic duration');
 for(const list of [def.shots,def.captions]){
  if(!Array.isArray(list)||list.some((x,i)=>!Number.isFinite(x.at)||!Number.isFinite(x.end)||x.at<0||x.end<=x.at||x.end>def.duration||(i&&x.at<list[i-1].end)))throw Error('Invalid cinematic timeline');
 }
 let t=0,shot=-1,caption=-1,paused=false,done=false;
 function sample(){
  const s=activeAt(def.shots,t), c=activeAt(def.captions,t);
  if(s!==shot){shot=s;hooks.shot?.(s,def.shots[s]);}
  if(c!==caption){caption=c;hooks.caption?.(def.captions[c]||null);}
  const q=def.shots[s];return {t,shot:s,u:q?(t-q.at)/(q.end-q.at):0,paused,done};
 }
 function finish(reason){if(done)return false;done=true;hooks.finish?.(reason);return true;}
 return {start:sample,step(dt){if(done)return {t,shot,u:1,paused,done};if(!paused){t=Math.min(def.duration,t+Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0)));if(t>=def.duration){finish('complete');return {t,shot,u:1,paused,done};}}return sample();},pause(v){paused=!!v;return paused;},skip(){return finish('skip');},state(){return {t,shot,caption,paused,done};}};
}
D.Cinematic={create,opening};
})(window.CPL=window.CPL||{});

;

/* ─── [14/15] petland-v96-onboarding.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 연속 FTUE 온보딩(건너뛰기·이어하기) + 15초 3D 오프닝 시네마틱 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================================================================ 1) 연속 FTUE 사다리: 첫 간식 → 첫 전투/포획 → 첫 오락실 1판 → 첫 카페 꾸미기 */
D.STORY = [
  { id:'friend', title:'남겨 둔 간식', line:'광장 옆 야생 펫에게 간식을 건네세요.', short:'야생 펫에게 간식 주기 →', say:'아까 그 발소리예요. 광장 옆 펫에게 다가가 간식을 건네 볼까요?' },
  { id:'battle', title:'둘이서 첫 나들이', line:'친구를 한 마리 더 만나거나 브론즈 컵에서 한 번 이기세요.', short:'새 친구 만나기 또는 브론즈 컵 1승 →', say:'어느새 발걸음이 나란해졌어요. 친구를 더 만날까요? 둘이서 결투장에 가도 좋아요.' },
  { id:'arcade', title:'오락실에서 들려온 소리', line:'오락실에서 마음에 드는 게임을 한 판 해 보세요.', short:'오락실에서 한 판 놀기 →', say:'펫이 오락실 앞에서 걸음을 멈췄어요. 불빛이 반짝일 때마다 귀가 쫑긋해요.' },
  { id:'cafe', title:'우리 둘의 단골 자리', line:'카페에 가구를 놓거나 펫에게 요리를 먹이세요.', short:'카페 꾸미기 또는 요리 먹이기 →', say:'처음엔 간식 하나에도 망설이더니 이젠 옆에 딱 붙어 있네요. 카페에 우리 자리를 만들어요.' }
];
D.advanceStory = function(stepId){
  const g = D.game; const s = D.STORY[g.story.step];
  if (!s || s.id !== stepId) return false;
  g.story.seen.push(s.id); g.story.step = Math.min(D.STORY.length, g.story.step + 1);
  if (g.story.step >= D.STORY.length) g.story.done = true;
  g.story.skipped = false; D.save();
  try { UI.refreshInfoChips && UI.refreshInfoChips(); UI.refreshHud && UI.refreshHud(); V96.refreshFtue && V96.refreshFtue(); } catch (e) {}
  const nxt = D.currentStory();
  setTimeout(() => {
    if (!g.story.skipped && D.currentStory() === nxt) {
      UI.toast(nxt ? nxt.line : '광장에서 만난 작은 친구가 오늘은 먼저 옆자리를 내어 줬어요.', 'good');
    }
  }, 700);
  return true;
};
D.currentStory = function(){ const g = D.game; if (g.story.skipped) return null; return g.story.done ? null : (D.STORY[g.story.step] || null); };
D.skipStory = function(){ const g = D.game; if (g.story.done) return false; g.story.skipped = true; g.story.stepBeforeSkip = g.story.step; D.save(); try { UI.refreshInfoChips && UI.refreshInfoChips(); UI.refreshHud && UI.refreshHud(); V96.refreshFtue(); } catch (e) {} try { UI.toast('목표 칩에서 언제든 이어서 해요', 'good skip-note'); } catch (e) {} return true; };
D.resumeStory = function(){ const g = D.game; if (!g.story.skipped) return false; g.story.skipped = false; D.save(); try { UI.refreshInfoChips && UI.refreshInfoChips(); V96.refreshFtue(); const s = D.currentStory(); if (s && !document.querySelector('.v9-modal.open')) UI.toast('목표 이어하기: ' + s.title + ' — ' + s.line, 'good'); } catch (e) {} return true; };

V96.refreshFtue = function(){
  const g = D.game; const bar = $('#v96FtueBar'); const ql = $('#questLine');
  const skipped = !!(g.story && g.story.skipped);
  if (ql) {
    ql.classList.toggle('ftue-skipped', skipped);
    if (!skipped && !g.story.done) {
      const s = D.currentStory(); const idx = D.STORY.findIndex(x => x.id === (s && s.id)) + 1;
      /* v141(43895): 펼침 카드 1줄에 건너뛰기 칩까지 함께 들어가는 간결 표기(UI.objectiveText — ①~④)로 통일.
         s.short(예: '카페 꾸미기 또는 요리 먹이기 →')를 덮어쓰면 목표 줄이 건너뛰기 칩에 가려지거나 잘렸다. */
      const st = $('#questText'); if (st && s) st.textContent = (UI.objectiveText && UI.objectiveText()) || s.short || s.line;
      const badge = ql.querySelector('.ftue-step'); if (badge) badge.textContent = idx + '/' + D.STORY.length;
    }
  }
  let skip = $('#v96FtueSkip');
  if (!skip && ql && ql.parentNode) { skip = document.createElement('button'); skip.type = 'button'; skip.id = 'v96FtueSkip'; skip.className = 'v96-ftueskip v96-ftuechip'; skip.textContent = '건너뛰기'; ql.parentNode.insertBefore(skip, ql.nextSibling); skip.addEventListener('click', (e) => { e.stopPropagation(); D.skipStory(); }); }
  if (skip) skip.style.display = (!skipped && !g.story.done) ? '' : 'none';
  // 이어하기 칩 (건너뛴 경우에만)
  let rs = $('#v96FtueResume');
  if (!rs && ql && ql.parentNode) { rs = document.createElement('button'); rs.type = 'button'; rs.id = 'v96FtueResume'; rs.className = 'v96-ftueresume v96-ftuechip glass'; rs.textContent = '이어하기'; rs.setAttribute('aria-label', '목표 이어하기'); ql.parentNode.insertBefore(rs, ql.nextSibling); rs.addEventListener('click', () => D.resumeStory()); }
  if (rs) rs.style.display = skipped ? '' : 'none';
  V96.api.ftue = function(){ const s = D.currentStory(); return { step: g.story.step, total: D.STORY.length, done: !!g.story.done, skipped: !!g.story.skipped, cur: s ? s.id : null, short: s ? s.short : '', skipVisible: !!(skip && skip.style.display !== 'none'), resumeVisible: !!(rs && rs.style.display !== 'none'), questText: ($('#questText') || {}).textContent || '' }; };
  try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, { ftue: V96.api.ftue }); } catch (e) {}
};
V96.api = V96.api || {};
V96.api.ftue = function(){ try { V96.refreshFtue(); } catch (e) {} const g = D.game; const s = D.currentStory(); return { step: g.story.step, total: D.STORY.length, done: !!g.story.done, skipped: !!g.story.skipped, cur: s ? s.id : null, short: s ? s.short : '', questText: ($('#questText') || {}).textContent || '' }; };
V96.api.ftueSkip = function(){ D.skipStory(); return V96.api.ftue(); };
V96.api.ftueResume = function(){ D.resumeStory(); return V96.api.ftue(); };
V96.api.ftueAdvance = function(id){ D.advanceStory(id); return V96.api.ftue(); };

/* 진행 자동 감지: 오락실 1판 · 카페 · 포획 둘째 */
const _onArcadeEnd = W.onArcadeEnd;
W.onArcadeEnd = function(game, res){ try { D.advanceStory('arcade'); } catch (e) {} return _onArcadeEnd ? _onArcadeEnd.apply(this, arguments) : undefined; };
const _feed = D.feedDish;
D.feedDish = function(){ const r = _feed.apply(this, arguments); try { if (r && r.ok) D.advanceStory('cafe'); } catch (e) {} return r; };
const _grant = D.grantPet;
D.grantPet = function(key, opts){
  const r = _grant.apply(this, arguments);
  try { const g = D.game; if (r && !r.dup && g.captured.length >= 2 && g.story && g.story.step === 1) D.advanceStory('battle'); } catch (e) {}
  return r;
};
setTimeout(() => { try { V96.refreshFtue(); } catch (e) {} }, 1500);
setInterval(() => { try { if (D.app && D.app.mode === 'field') V96.refreshFtue(); } catch (e) {} }, 2500);

/* ================================================================ 2) 15초 3D 오프닝 시네마틱 (3비트 · 스킵 가능 · 첫 만남) */
const CS = V96.cut = { active: false, t: 0, beat: -1, hero: null, pet: null, basket: null, done: null, el: null, wrapped: false, total: 15, lastTs: 0 };
/* v9.9: 유니코드 이모지 대신 앱 공용 벡터 SVG 마시멜로 이모트 사용 */
function cutVemo(kind, cls){ try { const svg = (D.UI && D.UI._EMOTE_SVG && D.UI._EMOTE_SVG[kind]) || ''; return '<i class="cb-vemo emo-' + kind + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + svg + '</i>'; } catch (e) { return ''; } }
function shouldPlayCutscene(){ const f = D.game.flags || (D.game.flags = {}); return !f.cutsceneSeen && !f.cutsceneOff; }
/* v146 (#65237): 오프닝 컷신 전용 무대 — 컷신 동안만 적용하고 cleanupProps 에서 100% 원복한다.
   · 베이지 보도블록(코블) → 화사한 햇살 잔디 + 축제 러그 + 꽃밭
   · 잿빛 분수(그룹·물줄기) 숨김 → 먼 성·풍차·오락실·초원이 한눈에
   · 오락실 건물·ARCADE 마퀴 간판만 왼쪽으로 살짝 이동 → 프레임에 'ARCADE' 전체가 들어온다 */
function applyCutStage(T){
  const sc = T && T.scene; if (!sc) return;
  const srgb = (hex) => { const c = new THREE.Color(hex); try { if (c.convertSRGBToLinear) c.convertSRGBToLinear(); } catch (e) {} return c; };
  const stage = CS.stage = { hides: [], moved: [], group: null };
  const hide = (o) => { if (!o) return; stage.hides.push({ o, v: o.visible }); o.visible = false; };
  /* 1) 중앙 보도블록(코블) 숨김 */
  try {
    let cob = null;
    sc.traverse(o => { if (!cob && o.isMesh && o.material && o.material.map === W.tex.cobble && Math.abs(o.position.z - 3.2) < 0.01) cob = o; });
    if (cob) hide(cob);
  } catch (e) {}
  /* 2) 잿빛 분수(그룹 + 물줄기 방울 40개) 숨김 */
  try {
    sc.children.forEach(o => {
      if (o.isGroup && Math.abs(o.position.x) < 0.01 && Math.abs(o.position.z + 1.6) < 0.01) hide(o);
      else if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && o.geometry.parameters && Math.abs((o.geometry.parameters.radius || 0) - 0.045) < 0.003) hide(o);
    });
  } catch (e) {}
  /* 3) 오락실 건물 + ARCADE 간판을 컷신 프레이밍용으로 왼쪽 1.6m (종료 시 원복) */
  try {
    if (T.arcadeSign) { stage.moved.push({ o: T.arcadeSign, x: T.arcadeSign.position.x }); T.arcadeSign.position.x -= 1.6; }
    sc.children.forEach(o => {
      if (o !== T.arcadeSign && Math.abs(o.position.x - 4.5) < 0.01 && Math.abs(o.position.z + 17.5) < 0.01) { stage.moved.push({ o, x: o.position.x }); o.position.x -= 1.6; }
    });
  } catch (e) {}
  /* 4) 컷신 전용 초원 세트: 햇살 잔디 디스크 + 축제 러그 + 꽃밭 + 풀숲 */
  try {
    const g = new THREE.Group(); g.name = 'v146CutStage'; stage.group = g;
    /* 잔디 — 타이틀 잔디와 같은 타일 스케일(11.5m/타일)로 이어 붙여 경계 이음매 최소화 */
    const gTex = W.tex.grass.clone(); gTex.needsUpdate = true; gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(1.5, 1.5);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(8.6, 56), new THREE.MeshStandardMaterial({ map: gTex, color: srgb(0xc3e994), roughness: 0.94, envMapIntensity: 0.14 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.022, 3.2); lawn.receiveShadow = true; g.add(lawn);
    /* 축제 러그 — 딥틸·크림·허니골드 동심원 + 태양 문양 (CanvasTexture) */
    const rc = document.createElement('canvas'); rc.width = 512; rc.height = 512;
    const rx = rc.getContext('2d'); const RC = 256;
    const ring = (r, col) => { rx.beginPath(); rx.arc(RC, RC, r, 0, Math.PI * 2); rx.fillStyle = col; rx.fill(); };
    ring(256, '#F3B93A'); ring(246, '#FFF6DC'); ring(238, '#2B7C6D'); ring(226, '#FFF3D4');
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; rx.beginPath(); rx.arc(RC + Math.cos(a) * 206, RC + Math.sin(a) * 206, 7, 0, Math.PI * 2); rx.fillStyle = i % 2 ? '#F3B93A' : '#FF8E6E'; rx.fill(); }
    ring(150, '#FFE7A8'); ring(142, '#F3B93A'); ring(132, '#FFF6DC');
    for (let i = 0; i < 12; i++) { rx.save(); rx.translate(RC, RC); rx.rotate(i / 12 * Math.PI * 2); rx.beginPath(); rx.moveTo(0, -48); rx.lineTo(14, -68); rx.lineTo(0, -122); rx.lineTo(-14, -68); rx.closePath(); rx.fillStyle = i % 2 ? '#FFC83D' : '#FFB02E'; rx.fill(); rx.restore(); }
    ring(56, '#FFF6DC'); ring(46, '#F3B93A'); ring(22, '#FFF6DC');
    const rTex = new THREE.CanvasTexture(rc); rTex.encoding = THREE.sRGBEncoding; rTex.anisotropy = 4;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.75, 56), new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.9, envMapIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0.25, 0.04, 1.85); rug.receiveShadow = true; g.add(rug);
    /* 꽃밭 — 꽃송이 500 + 노란 꽃술 500 (InstancedMesh 2콜) · 러그 바깥 테두리 120 + 먼 들판 320 + 포그라운드 60 */
    const fN = 500, fGeo = new THREE.SphereGeometry(1, 7, 5);
    const fMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, envMapIntensity: 0.18 });
    const flowers = new THREE.InstancedMesh(fGeo, fMat, fN); flowers.frustumCulled = false;
    const fCols = [0xff7fa8, 0xff9a6b, 0xfffbf0, 0xc79bf5, 0x7cd0ff, 0xff6b8a];
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3();
    const rng = D._rng ? D._rng(14602) : (() => { let s = 14602; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    const inPath = (fx, fz) => { const dx = (fx - 0.4) / 2.2, dz = (fz + 8.2) / 0.8; return dx * dx + dz * dz < 1.1; };
    let fi = 0, guard = 0; const placed = [];
    while (fi < fN && guard++ < 9000) {
      let fx, fz, sc1, py;
      if (fi < 120) { /* 러그 바깥 잔디 테두리 */
        const a = rng() * Math.PI * 2, rr = 3.1 + rng() * 5.2; fx = 0.25 + Math.cos(a) * rr; fz = 1.85 + Math.sin(a) * rr * 0.92; sc1 = 0.048 + rng() * 0.042; py = 0.025 + sc1 * 0.45;
        if (Math.hypot(fx - 0.25, fz - 1.85) < 3.0) continue;
      } else if (fi < 440) { /* 먼 들판 꽃밭 — 성·풍차·오락실 앞 초원 */
        fx = (rng() * 2 - 1) * 11.5; fz = -6.2 - rng() * 11.8; sc1 = 0.06 + rng() * 0.06; py = 0.05 + sc1 * 0.4;
        if (inPath(fx, fz)) continue;
        if (Math.hypot(fx, fz - 3.2) < 8.7) continue;
      } else { /* 카메라 앞쪽 포그라운드 꽃 */
        fx = (rng() * 2 - 1) * 3.6; fz = 4.6 + rng() * 2.6; sc1 = 0.038 + rng() * 0.036; py = 0.025 + sc1 * 0.45;
        if (Math.hypot(fx - 0.25, fz - 1.85) < 2.95) continue;
      }
      p4.set(fx, py, fz); s4.set(sc1, sc1 * 0.62, sc1); q4.identity(); m4.compose(p4, q4, s4); flowers.setMatrixAt(fi, m4);
      try { flowers.setColorAt(fi, srgb(fCols[(fi * 7 + 3) % fCols.length])); } catch (e) {}
      placed.push([fx, py, fz, sc1]); fi++;
    }
    flowers.count = fi; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true; g.add(flowers);
    const centers = new THREE.InstancedMesh(fGeo, new THREE.MeshStandardMaterial({ color: srgb(0xffd84a), roughness: 0.7, envMapIntensity: 0.15 }), fi); centers.frustumCulled = false;
    for (let ci = 0; ci < fi; ci++) { const q = placed[ci], cs = q[3] * 0.44; p4.set(q[0], q[1] + q[3] * 0.40, q[2]); s4.set(cs, cs * 0.7, cs); q4.identity(); m4.compose(p4, q4, s4); centers.setMatrixAt(ci, m4); }
    centers.instanceMatrix.needsUpdate = true; g.add(centers);
    sc.add(g);
  } catch (e) { console.warn('[v146 cut stage]', e); }
}
function setupProps(){
  try {
    const T = W.title; if (!T || !T.scene) return; applyCutStage(T);
    // Keep ambient title actors and their speech bubbles out of this scene.
    CS.extras = T.pets;
    CS.visibility = T.pets.map(({pet}) => pet.group.visible);
    T.pets.forEach(({pet}) => { pet.group.visible = false; });
    T.pets = [];
    CS.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { CS._hemi = T.scene.children.find(o => o.isHemisphereLight) || null; CS._prevExp = W.renderer ? W.renderer.toneMappingExposure : 1.0; } catch (e) { CS._hemi = null; CS._prevExp = 1.0; }
    const cls = (D.game.hero || {}).cls || 'knight';
    if (W.makeClassHero) { const h = W.makeClassHero(cls, { height: 1.45 }); if (h) { h.group.position.set(-1.1, 0, 2.9); h.group.rotation.y = 0.25; h.group.visible = false; T.scene.add(h.group); CS.hero = h; } }
    if (W.makePet) { const lead = D.leader?.(); const pt = W.makePet(lead?.key || 'dog', { height: 0.86 }); if (pt) { pt.group.position.set(0.35, 0, 2.95); pt.group.rotation.y = -0.2; pt.group.visible = false; T.scene.add(pt.group); CS.pet = pt; } }
    /* v10.0 (#42641): 황금 간식 바구니 — 비트1 중앙, 비트2 흔들림, 비트3 뚜껑 팝 + 반짝 간식 파티클 */
    {
      const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.65, roughness: 0.28, emissive: 0xffa000, emissiveIntensity: 0.55 });
      const goldL = new THREE.MeshStandardMaterial({ color: 0xffe98a, metalness: 0.55, roughness: 0.22, emissive: 0xffd45e, emissiveIntensity: 0.75 });
      const bg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.36, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.65, roughness: 0.28, emissive: 0xffa000, emissiveIntensity: 0.55, side: THREE.DoubleSide })); body.position.y = 0.26; bg.add(body);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.07, 20), gold); base.position.y = 0.04; bg.add(base);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.06, 10, 28), goldL); rim.rotation.x = Math.PI / 2; rim.position.y = 0.51; bg.add(rim);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 28, Math.PI), goldL); handle.position.y = 0.52; bg.add(handle);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 8, 24), goldL); band.rotation.x = Math.PI / 2; band.position.y = 0.3; bg.add(band);
      const lid = new THREE.Group(); lid.position.set(0, 0.52, -0.54);
      /* v146 (#65237): 뚜껑 덮개가 열리면 허연 원판으로 보이던 문제 — 작고 따뜻한 황금 돔 뚜껑으로 교체 */
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.38, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0xffc23d, metalness: 0.5, roughness: 0.32, emissive: 0xff9a14, emissiveIntensity: 0.18 })); cloth.position.set(0, 0.08, 0.54); lid.add(cloth);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), goldL); knot.position.set(0, 0.18, 0.54); lid.add(knot); bg.add(lid);
      const snacks = [];
      for (let i = 0; i < 9; i++) {
        const mat = i % 2 ? goldL : new THREE.MeshStandardMaterial({ color: 0xff8a3d, roughness: 0.45, emissive: 0xff6a1a, emissiveIntensity: 0.45 });
        const sd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), mat); sd.position.set(Math.cos(i * 1.9) * 0.27, 0.44 + (i % 3) * 0.05, Math.sin(i * 1.9) * 0.27); sd.userData.bx = sd.position.x; sd.userData.bz = sd.position.z; sd.userData.by = sd.position.y; sd.userData.ph = i * 0.9; bg.add(sd); snacks.push(sd);
      }
      /* v146 (#65237): 허연 가산광 플레어 스프라이트 제거 → 작고 따뜻한 황금 스파크 10개 */
      const sparks = [];
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
      for (let i = 0; i < 10; i++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), sparkMat); sp.position.set(0, 0.8, 0); bg.add(sp); sparks.push(sp); }
      const pl = new THREE.PointLight(0xffc83d, 1.6, 7, 2); pl.position.set(0, 1.0, 0.3); bg.add(pl);
      bg.position.set(0, 0.02, 1.35); bg.visible = false; T.scene.add(bg);
      CS.basket = { g: bg, lid, snacks, sparks, pl };
    }
  } catch (e) { console.warn('[v96 cutscene props]', e); }
}
function cleanupProps(){
  if (CS.extras) {
    W.title.pets = CS.extras;
    CS.extras.forEach(({pet},i) => { pet.group.visible = CS.visibility[i]; });
    CS.extras = null;
  }
  try { const T = W.title; if (T && T.scene) { if (CS.hero) { if(CS.hero.dispose)CS.hero.dispose(); else {CS.hero.mixer?.stopAllAction();CS.hero.mixer?.uncacheRoot(CS.hero.model); CS.hero.model?.traverse(o=>{if(o.isMesh)o.material?.dispose();});} T.scene.remove(CS.hero.group); } if (CS.pet) { CS.pet.dispose?.(); CS.pet.mats?.forEach(m=>m.dispose()); T.scene.remove(CS.pet.group); } if (CS.basket) { T.scene.remove(CS.basket.g); const mats=new Set(); CS.basket.g.traverse(o=>{o.geometry?.dispose(); if(o.material)mats.add(o.material);}); mats.forEach(m=>m.dispose()); } } } catch (e) {}
  CS.hero = null; CS.pet = null; CS.basket = null;
  /* v146: 컷신 전용 무대(잔디·러그·꽃밭·분수 숨김·오락실 이동) 원복 */
  try {
    const st = CS.stage;
    if (st) {
      if (st.hides) st.hides.forEach(h => { try { h.o.visible = h.v; } catch (e) {} });
      if (st.moved) st.moved.forEach(m => { try { m.o.position.x = m.x; } catch (e) {} });
      if (st.group && W.title && W.title.scene) {
        const sc = W.title.scene; sc.remove(st.group);
        const mats = new Set(); st.group.traverse(o => { try { if (o.geometry) o.geometry.dispose(); if (o.material) mats.add(o.material); } catch (e) {} });
        mats.forEach(m => { try { if (m.map && m.map !== W.tex.grass && m.map.dispose) m.map.dispose(); if (m.dispose) m.dispose(); } catch (e) {} });
      }
    }
  } catch (e) {}
  CS.stage = null;
  /* v105: 시네마용 PBR 조명/노출 원복 */
  try { if (W.title && W.title.sun) W.title.sun.intensity = 1.05; if (CS._hemi) CS._hemi.intensity = 0.46; if (W.renderer) W.renderer.toneMappingExposure = (CS._prevExp != null ? CS._prevExp : 1.0); } catch (e) {}
}
function setCutBeat(beat){
  CS.beat = beat;
  CS.el.dataset.beat = beat;
  if (beat === 0) V96.sfx('chime');
}
function cutStep(dt){
  if (!CS.active) return;
  const frame = CS.timeline.step(document.hidden ? 0 : dt);
  CS.t = frame.t;
  if (frame.done) return;
  const t = frame.t, delta = frame.paused || document.hidden ? 0 : Math.min(.1, dt);
  const ease = (a,b) => THREE.MathUtils.smoothstep(t,a,b);
  const approach = ease(2.3,5.0), trot = ease(9.4,11.9);
  /* v105: 간식 앞에서 멈춰 고개 숙여 냠냠(6.25~6.95) → 기쁘게 폴짝(7.0~8.3) → 영웅 옆으로 합류 */
  const eatAmt = THREE.MathUtils.smoothstep(t, 6.25, 6.85), eatDone = t >= 6.95;
  const hopT = Math.max(0, t - 7.0); const hop = (hopT > 0 && hopT < 1.35) ? Math.abs(Math.sin(hopT / 0.42 * Math.PI)) * Math.max(0, 1 - hopT / 1.5) : 0;
  const close = CS.reduced ? 0 : ease(0,6) - ease(10,14.8);
  const cam = W.title.cam;
  /* v105: 본게임 PBR 색톤 — v146: 햇살 왕국 초원이 화사하게 보이도록 하늘광·노출 소폭 상향 */
  try { if (W.title.sun) W.title.sun.intensity = 1.42; if (CS._hemi) CS._hemi.intensity = 0.34; if (W.renderer) W.renderer.toneMappingExposure = 1.08; } catch (e) {}
  /* v146 (#65237): 살짝 뒤로/넓게 — ARCADE 간판·풍차·먼 성·오락실·꽃밭이 한 프레임에 넉넉히 (fov 40→46 · 거리 4.42→4.9/aspect · 시선 살짝右) */
  cam.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  cam.fov = 46;
  const distance = Math.max(4.5, 4.9 / cam.aspect) - close * 0.30;
  cam.position.set(0.45 - close * 0.15, 2.50 - close * 0.50, 2.15 + distance);
  cam.lookAt(0.30, 0.78 - close * 0.12, 2.15);
  cam.updateProjectionMatrix();
  if (CS.hero) {
    const h = CS.hero;
    h.group.visible = true;
    if (h.prop) h.prop.visible = false;
    if (h.shieldProp) h.shieldProp.visible = false;
    h.group.position.set(-0.88,0.035,2.0);
    h.group.rotation.y = 0.35 + 0.72 * ease(3.6,5.1);
    h.update(delta);
  }
  if (CS.pet) {
    const p = CS.pet;
    p.group.visible = true;
    /* 간식 앞에서 멈추고(도착 0.95, 2.0) → 고개 숙여 냠냠 → 제자리 폴짝 → 영웅 옆(0.44, 2.41)으로 합류 — 어느 순간에도 간식을 밟지 않는다 */
    let px = 1.95 - approach * 1.0 - trot * 0.51;
    let pz = 1.1 + approach * 0.90 + trot * 0.41;
    if (eatAmt > 0 && !eatDone) { px -= eatAmt * 0.16; pz += eatAmt * 0.12; }
    p.group.position.set(px, 0.035 + hop * 0.17, pz);
    p.group.rotation.y = -0.7 - 0.48 * approach + 0.26 * ease(6,8) - 0.28 * trot - (eatAmt > 0 && !eatDone ? 0.3 * eatAmt : 0);
    p.group.rotation.x = (eatAmt > 0 && !eatDone ? 0.52 * eatAmt : 0) + hop * 0.10;
    const _sq = 1 + hop * 0.12; p.group.scale.set(1 / Math.sqrt(_sq), _sq, 1 / Math.sqrt(_sq));
    p.setState?.((t > 2.3 && t < 5.0) || (t > 9.4 && t < 11.9) ? 'walk' : (hopT > 0 && hopT < 1.35 ? 'cheer' : 'idle'));
    p.update?.(delta);
  }
  /* 냠냠 하트/POP · 포식 폴짝 · 합류 POP — 시네마 중(body.cutting)에는 #emoteLayer 가 숨겨지므로 CPL_POP(이중 스티커)로 띄운다 */
  const cutPop = (txt, sub, kind, wx, wy, wz) => { try { const cam = W.title.cam; const v = new THREE.Vector3(wx, wy, wz).project(cam); const sx = (v.x * 0.5 + 0.5) * window.innerWidth, sy = (-v.y * 0.5 + 0.5) * window.innerHeight; if (window.CPL_POP) window.CPL_POP.show(txt, sub, kind, sx, sy); } catch (e) {} };
  /* v146 (#65237): 배지가 펫 얼굴을 덮지 않게 살짝 위·오른쪽으로 비켜 배치 */
  if (!CS._ate && t >= 6.35) { CS._ate = true; cutPop('냠!', '냠냠', 'levelup', 0.55, 1.55, 2.30); }
  if (!CS._joy && t >= 7.05) { CS._joy = true; cutPop('냠냠!', '배불러~', 'combo', 1.55, 1.68, 2.10); }
  if (!CS._join && t >= 11.9) { CS._join = true; cutPop('함께!', '출발', 'dodge', 0.0, 2.05, 2.40); }
  if (CS.basket) {
    const B = CS.basket;
    B.g.visible = true;
    B.g.scale.setScalar(0.62);
    B.g.position.set(-0.08,0.035,1.70);
    /* v146 (#65237): 뚜껑은 4.7s까지 바구니 위에 닫혀 있다가 → 통통 튀어 오르며 사라진다 (허연 원/황금 공 잔상 0) */
    const lidT = Math.min(1, Math.max(0, (t - 4.7) / 0.85)); const lidE = lidT * lidT * (3 - 2 * lidT);
    B.lid.visible = lidT < 1;
    B.lid.rotation.x = -1.35 * lidE;
    B.lid.position.set(0, 0.52 + 0.55 * lidE, -0.54 - 1.35 * lidE);
    B.lid.scale.setScalar(Math.max(0.001, 1 - lidE * 0.98));
    B.pl.intensity = 0.28;
    /* 황금 스파크 — 바구니 주위를 가볍게 떠다니며 반짝 (허연 원 대체) */
    if (B.sparks) for (let i = 0; i < B.sparks.length; i++) {
      const sp = B.sparks[i], a = t * 1.5 + i * 0.68, rr = 0.58 + 0.14 * Math.sin(t * 2.1 + i * 1.1);
      sp.position.set(Math.cos(a) * rr, 0.66 + 0.20 * Math.sin(t * 2.6 + i * 1.3) + (i % 3) * 0.13, Math.sin(a) * rr * 0.6);
      sp.scale.setScalar(0.30 + 0.70 * Math.max(0, Math.sin(t * 6.2 + i * 1.9)));
      sp.rotation.y = a * 1.4; sp.rotation.z = a * 0.6;
    }
    /* 비스킷이 바구니 가장자리를 넘어 통통 튀어 간식 자리(월드 0.48, 2.28)에 안착 → 고개 숙인 펫이 냠냠(축소·소멸) */
    const crumb = B.snacks[0], roll = ease(5.3,6.4);
    const fall = Math.min(1, Math.max(0,(t-5.3)/0.62));
    const bounce = Math.min(1, Math.max(0,(t-5.95)/0.30));
    crumb.position.set(0.23 + 0.673 * roll,
      0.55 + 2.0 * fall - 2.44 * fall * fall + 0.5 * bounce * (1-bounce),
      0.07 + 1.43 * roll);
    crumb.rotation.x = roll * 6;
    const _sc = eatDone ? 0 : Math.max(0.03, 1 - eatAmt * 0.97);
    crumb.scale.setScalar(_sc);
    crumb.visible = !eatDone;
    crumb.rotation.z = eatAmt > 0 && !eatDone ? Math.sin(t * 38) * 0.35 : 0;
  }
  $('#v96CutBar').style.width = (100*t/CS.total) + '%';
  CS.el.style.setProperty('--fade', String(ease(14.62,15)));
}
V96.updateCutscene=cutStep;
function finishCutscene(skipped){
  if (!CS.active) return; CS.active = false;
  document.body.classList.remove('cutting');
  cleanupProps();
  try { const el = CS.el; if (el) { el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 420); } } catch (e) {}
  CS.el = null;
  try { const f = D.game.flags || (D.game.flags = {}); f.cutsceneSeen = true; D.save(); } catch (e) {}
  const cb = CS.done; CS.done = null;
  if (typeof cb === 'function') setTimeout(() => { try { cb(skipped); } catch (e) { console.error('[v96 cutscene cb]', e); } }, skipped ? 60 : 420);
}
V96.openCutscene = function(onDone){
  if (CS.active) return false;
  document.getElementById('v96Cutscene')?.remove();
  const m = document.createElement('div'); m.id = 'v96Cutscene'; m.className = 'v96-cut'; m.setAttribute('aria-hidden', 'false');
  m.innerHTML =
    '<div class="cut-vignette"></div><div class="cut-flash"></div>' +
    '<div class="cut-topbar"><button type="button" class="cut-pause" id="v96CutPause" aria-pressed="false">일시정지</button><button type="button" class="cut-skip" id="v96CutSkip">건너뛰기 ▶</button></div>' +
    '<div class="cut-caption"><span id="v96CutSpeaker"></span><p id="v96CutCap" aria-live="polite"></p></div>' +
    '<div class="cut-progress"><i id="v96CutBar"></i></div>';
  document.body.appendChild(m); document.body.classList.add('cutting');
  CS.active = true; CS.t = 0; CS.beat = -1; CS.el = m; CS.done = onDone || null; CS.total=D.Cinematic.opening.duration;
  CS._ate = false; CS._joy = false; CS._join = false;
  setupProps();
  CS.timeline=D.Cinematic.create(D.Cinematic.opening,{
    shot:(b)=>{if(b>=0)setCutBeat(b);},
    caption:(c)=>{ CS.el.querySelector('.cut-caption').hidden = !c; $('#v96CutSpeaker').textContent=c?.speaker||''; $('#v96CutCap').textContent=c?.text||''; },
    finish:(reason)=>finishCutscene(reason==='skip')
  });
  $('#v96CutSkip').addEventListener('click',()=>CS.timeline.skip());
  $('#v96CutPause').addEventListener('click',()=>{const pause=CS.timeline.pause(!CS.timeline.state().paused); const btn=$('#v96CutPause');btn.textContent=pause?'계속 보기':'일시정지';btn.setAttribute('aria-pressed',String(pause));});
  CS.timeline.start();
  cutStep(0);
  return true;
};

/* 새 게임 흐름: 캐릭터 선택 '이 캐릭터로 시작!' → 15초 시네마틱 → 필드 */
const _openCreator = UI.openCreator;
if (_openCreator) {
  UI.openCreator = function(opts){
    opts = Object.assign({}, opts || {});
    if (opts.mode === 'new' || (!opts.mode && !D.game.creatorDone)) {
      const orig = opts.onDone;
      opts.onDone = function(){
        const args = arguments;
        if (shouldPlayCutscene() && !D.game.flags.cutsceneOff) {
          try { V96.openCutscene(() => { if (typeof orig === 'function') orig.apply(this, args); }); return; } catch (e) { console.warn('[v96 cutscene]', e); }
        }
        if (typeof orig === 'function') return orig.apply(this, args);
      };
    }
    const r = _openCreator.call(this, opts);
    try { UI._creatorOpenedAt = performance.now() + 700; } catch (e) {} // v9.6: 터치 합성 클릭(고스트 탭)이 '이 캐릭터로 시작!'을 누르지 않게 가드 연장
    return r;
  };
}
V96.api.cutscenePlay = function(){ try { V96.openCutscene(() => {}); return { active: CS.active, beat: CS.beat }; } catch (e) { return { active: false, err: String(e) }; } };
V96.api.cutsceneSkip = function(){ const b = document.getElementById('v96CutSkip'); if (b) { b.click(); return true; } return false; };
V96.api.cutsceneState = function(){ const el = document.getElementById('v96Cutscene'); return { active: CS.active, beat: CS.beat, t: +CS.t.toFixed(2), hasSkip: !!document.getElementById('v96CutSkip'), caption: (document.getElementById('v96CutCap') || {}).textContent || '', beatAttr: el ? el.getAttribute('data-beat') : null, flash: !!(el && el.classList.contains('flash')) }; };
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);

;

/* ─── [15/15] petland-v96-title.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.7 — 라이브 클로즈업 타이틀 (v145: 세로는 낮은 히어로 앵글 위 전경 3열 펫 무대 · 가로는 넓은 3열 · 로고를 가리지 않는 말풍선) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BANTER = ['내 간식!!', '덤벼!', '오늘도 대박!', '나 먼저 출발!', '주인 언제 눌러?', '꺄아 신난다!', '한 판 붙자!', '이리 와 봐!', '내가 최고야!'];
let bT = 0.35, fxT = 1.2, bi = 0, formed = false, formKey = '';
const _v = () => (window.THREE ? (W._v97 || (W._v97 = new window.THREE.Vector3())) : null);
function screenOf(T, x, y, z){
  const v = _v(); if (!v || !T || !T.cam) return null;
  v.set(x, y, z).project(T.cam);
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, z: v.z };
}
function liveBubbles(){ return (UI._bubbles || []).filter(b => b && b.el && document.body.contains(b.el) && b.t < b.dur - 0.1); }
function canBubbleAt(T, x, y, z){
  const p = screenOf(T, x, y, z); if (!p || p.z >= 1) return false;
  const Wd = window.innerWidth, Hd = window.innerHeight;
  if (p.x < 46 || p.x > Wd - 46) return false;
  for(const node of document.querySelectorAll('.gds-title .gds-brand,.gds-title-menu,.gds-title-toolbar')) { const r=node.getBoundingClientRect(); if(p.x>r.left-65 && p.x<r.right+65 && p.y>r.top-40 && p.y<r.bottom+40) return false; }
  const live = liveBubbles(); if (live.length >= 1) return false;
  for (const b of live) { const q = screenOf(T, b.x, b.y, b.z); if (q && Math.hypot(q.x - p.x, q.y - p.y) < 86) return false; }
  for (const e of (UI._emotes || [])) { if (!e || e.t > e.dur - 0.1) continue; const q = screenOf(T, e.x, e.y, e.z); if (q && Math.abs(q.x - p.x) < 54 && Math.abs(q.y - p.y) < 70) return false; }
  return true;
}
/* v145: 전경 히어로 무대 — 세로: 앞줄 3 · 가운데 5 · 뒤 6 (시작하기! 버튼 바로 위) / 가로: 기존 3열 */
function applyFormation(T){
  const asp = window.innerWidth / window.innerHeight;
  const key = Math.round(asp * 100) + 'x' + T.pets.length; if (formKey === key) return; formKey = key;
  const n = T.pets.length; if (!n) return;
  const land = asp > 1.15;
  if (!land) {
    const kx = clamp(asp / 0.462, 1, 1.9);
    const rows = [
      { idx: [0, 1, 2], z: 6.3, spread: 0.72 * kx },
      { idx: [3, 4, 5, 6, 7], z: 3.9, spread: 0.70 * kx },
      { idx: [8, 9, 10, 11, 12, 13], z: 1.5, spread: 0.66 * kx }
    ];
    rows.forEach((r, ri) => {
      const arr = r.idx.map(i => T.pets[i]).filter(Boolean);
      arr.forEach((p, j) => {
        const c = j - (arr.length - 1) / 2;
        p.x = c * r.spread; p.z = r.z + (j % 2 ? 0.06 : -0.04);
        p.rx = 0.07 + (j % 2) * 0.03; p.rz = 0.07;
        p.hop = 0.13 + (j % 3) * 0.035;
        p.ry = (j % 2 ? 0.22 : -0.22) + (ri === 1 ? 0.05 : 0);
        p.spar = false;
      });
    });
  } else {
    const big = [], small = [];
    T.pets.forEach((p, i) => ((p.pet && p.pet.height >= 0.70) || i < 5 ? big : small).push(p));
    const kx = clamp(asp / 0.62, 1.15, 2.4);
    const rows = [
      { arr: big, z: 0.95, spread: land ? 0.80 : 0.77 },
      { arr: small.slice(4), z: 1.64, spread: land ? 0.82 : 0.81 },
      { arr: small.slice(0, 4), z: 2.36, spread: land ? 0.88 : 0.87 }
    ];
    const total = big.length + small.length;
    if (total <= 11) { rows[1].arr = small.slice(2, 6); rows[2].arr = small.slice(0, 2); rows[0].arr = big.concat(small.slice(6)); }
    rows.forEach((r, ri) => {
      r.n = r.arr.length;
      r.arr.forEach((p, j) => {
        const c = j - (r.n - 1) / 2;
        p.x = c * r.spread * kx; p.z = r.z;
        p.rx = 0.05 + (j % 2) * 0.04; p.rz = 0.05;
        p.hop = 0.12 + (j % 3) * 0.03;
        p.ry = (j % 2 ? 0.34 : -0.34) + (ri === 1 ? 0.04 : 0);
        p.spar = false;
      });
    });
  }
  try { (UI._bubbles || []).forEach(b => { try { b.el.remove(); } catch (e) {} }); if (UI._bubbles) UI._bubbles.length = 0; } catch (e) {}
  formed = true;
}
/* 말풍선/이모트 스마트 가드 (로고 가림·겹침 방지) */
const _tb = W.titleBubble;
W.titleBubble = function(text, x, y, z){
  try { const T = W.title; if (!T || !T.cam) return; if (!canBubbleAt(T, x, y, z)) return; } catch (e) {}
  if (typeof _tb === 'function') { try { return _tb.apply(W, arguments); } catch (e) {} }
};
const _te = W.titleEmote;
W.titleEmote = function(kind, x, y, z){
  try {
    const T = W.title; if (!T || !T.cam) return; const p = screenOf(T, x, y, z); if (!p || p.z >= 1 || p.y < window.innerHeight * 0.30) return;
    for (const b of liveBubbles()) { const q = screenOf(T, b.x, b.y, b.z); if (q && Math.abs(q.x - p.x) < 56 && q.y - p.y > 0 && q.y - p.y < 82) return; }
  } catch (e) {}
  if (typeof _te === 'function') { try { return _te.apply(W, arguments); } catch (e) {} }
};
/* 잠깐 졸던 펫도 무대에서는 항상 신나게 */
const _updateTitle = W.updateTitle;
W.updateTitle = function(dt){
  _updateTitle.apply(this, arguments);
  try {
    const T = W.title; if (!T || !T.cam || !T.scene) return;
    if (D.app.mode !== 'title' || (V96.cut && V96.cut.active)) { if(T.cam.filmOffset){T.cam.filmOffset=0;T.cam.updateProjectionMatrix();} return; }
    if (!formed || formKey !== (Math.round(window.innerWidth / window.innerHeight * 100) + 'x' + T.pets.length)) applyFormation(T);
    const t = T.t; const asp = window.innerWidth / window.innerHeight; const land = asp > 1.15;
    /* v145: 카메라(낮은 히어로 앵글 · 가로는 기존 구도)는 W.titleCamera 한 곳에서 계산 */
    if (typeof W.titleCamera === 'function') W.titleCamera(T, t);
    else { T.cam.fov = land ? 40 : 46; T.cam.aspect = asp; T.cam.updateProjectionMatrix(); T.cam.position.set(Math.sin(t * 0.45) * 0.16, 3.2, 9.4); T.cam.lookAt(0, 1.2, 0.9); }
    // 배틀 밴트 말풍선 (읽기 좋게 · 로고/서로 겹침 0)
    bT -= dt;
    if (bT <= 0 && T.pets && T.pets.length) {
      bT = 1.35 + Math.random() * 0.65;
      if (liveBubbles().length < 3) {
        for (let k = 0; k < 6; k++) {
          const p = T.pets[(Math.random() * T.pets.length) | 0]; const gp = p.pet.group.position;
          const bx = gp.x + (Math.random() < 0.5 ? -0.10 : 0.10), by = (p.pet.height || 0.7) + 0.34, bz = gp.z;
          if (canBubbleAt(T, bx, by, bz)) {
            try { W.titleBubble(BANTER[bi++ % BANTER.length], bx, by, bz); } catch (e) {}
            try { W.titleEmote(['star', 'music', 'heart', 'anger', 'exclamation'][bi % 5], gp.x + (bx < gp.x ? 0.34 : -0.34), (p.pet.height || 0.7) + 0.08, gp.z); } catch (e) {}
            break;
          }
        }
      }
    }

  } catch (e) {}
};
/* emoteLayer 가 #hud(.hidden) 안에 있어 타이틀에서 말풍선이 안 보이던 문제 → body 로 이동 */
function hoistEmoteLayer(){ try { const el = document.getElementById('emoteLayer'); if (el && el.parentNode && el.parentNode.id === 'hud') document.body.appendChild(el); } catch (e) {} }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hoistEmoteLayer); else hoistEmoteLayer();
setTimeout(hoistEmoteLayer, 1200);
V96.api = V96.api || {};
V96.api.titleInfo = function(){ const T = W.title; return { mode: D.app.mode, cam: T && T.cam ? T.cam.position.toArray().map(v => +v.toFixed(2)) : null, fov: T && T.cam ? +T.cam.fov.toFixed(1) : null, pets: T && T.pets ? T.pets.length : 0, bubbles: (UI._bubbles || []).length, banter: (UI._bubbles || []).map(b => (b.el && b.el.textContent) || '').filter(Boolean).slice(0, 6), formation: formed ? T.pets.slice().map(p => ({ k: p.key, x: +p.x.toFixed(2), z: +p.z.toFixed(2) })) : null }; };
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);

;
