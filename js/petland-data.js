/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.0 — 데이터 · 세이브 · 성장 규칙 */
window.CPL = window.CPL || {};
(function(D){
'use strict';

D.VERSION = '9.0.0';
D.SAVE_KEY = 'cube-pet-land-v19-save';
D.SAVE_VERSION = 19;
D.PET_TOTAL = 24;

/* ---------------- 희귀도 · 속성 · 오라 ---------------- */
D.RARITY = {
  common:    { rank: 1, ko: '커먼',     en: 'Common',    color: '#cbd5e1', scale: 1.00 },
  uncommon:  { rank: 2, ko: '언커먼',   en: 'Uncommon',  color: '#7fe08a', scale: 1.08 },
  rare:      { rank: 3, ko: '레어',     en: 'Rare',      color: '#6fb0ff', scale: 1.18 },
  legendary: { rank: 4, ko: '레전더리', en: 'Legendary', color: '#ffd45e', scale: 1.35 },
  mythic:    { rank: 5, ko: '미식',     en: 'Mythic',    color: '#ff8ad0', scale: 1.55 }
};
D.RARITY_ORDER = ['common', 'uncommon', 'rare', 'legendary', 'mythic'];
D.ELEM = {
  fire: { ko: '불꽃', color: 0xff7a2e, hex: '#ff9a55' },
  moon: { ko: '달빛', color: 0x8fd3ff, hex: '#9fdcff' },
  gold: { ko: '황금', color: 0xffd45e, hex: '#ffe08a' },
  leaf: { ko: '나뭇잎', color: 0x6fd67a, hex: '#8ce690' }
};
D.AURA = {
  none: { tier: 0, ko: '오라 없음', color: 0xffffff, hp: 0, atk: 0 },
  fire: { tier: 1, ko: '불꽃 오라', color: 0xff7a2e, hp: 10, atk: 2 },
  moon: { tier: 2, ko: '달빛 오라', color: 0x8fd3ff, hp: 14, atk: 3 },
  gold: { tier: 3, ko: '황금 오라', color: 0xffd45e, hp: 20, atk: 4 }
};

/* ---------------- 큐브 펫 24종 도감 ----------------
   acquire: wild(필드) / cup(결투장 우승) / charm(카페 매력도) */
D.PETS = {
  dog:         { ko: '강아지',   rarity: 'common',    elem: 'leaf', role: '탱커',   hint: '광장 잔디 · 첫 친구',        acquire: { type: 'wild', x: 3.6, z: 8.2 } },
  cat:         { ko: '고양이',   rarity: 'common',    elem: 'moon', role: '원거리', hint: '달빛 연못 물가 · 밤에만',   acquire: { type: 'wild', x: -11.4, z: 11.2, night: true } },
  bunny:       { ko: '토끼',     rarity: 'common',    elem: 'leaf', role: '서포터', hint: '속삭임 숲 입구',            acquire: { type: 'wild', x: -11.5, z: -13.0 } },
  chick:       { ko: '병아리',   rarity: 'common',    elem: 'gold', role: '서포터', hint: '햇살 들판 꽃밭',            acquire: { type: 'wild', x: 12.5, z: -11.5 } },
  pig:         { ko: '돼지',     rarity: 'common',    elem: 'leaf', role: '서포터', hint: '햇살 들판 풀밭',            acquire: { type: 'wild', x: 9.5, z: -14.5 } },
  cow:         { ko: '소',       rarity: 'common',    elem: 'leaf', role: '탱커',   hint: '광장 북쪽 울타리',          acquire: { type: 'wild', x: 0.0, z: -11.5 } },
  fish:        { ko: '물고기',   rarity: 'common',    elem: 'moon', role: '서포터', hint: '달빛 연못 나무다리 끝',     acquire: { type: 'wild', x: -15.0, z: 15.6 } },
  crab:        { ko: '게',       rarity: 'common',    elem: 'moon', role: '탱커',   hint: '달빛 연못 동쪽 물가',       acquire: { type: 'wild', x: -12.4, z: 15.0 } },
  fox:         { ko: '여우',     rarity: 'uncommon',  elem: 'fire', role: '원거리', hint: '결투장 브론즈 컵 우승 보상', acquire: { type: 'cup', cup: 'bronze' } },
  deer:        { ko: '사슴',     rarity: 'uncommon',  elem: 'leaf', role: '원거리', hint: '속삭임 숲 안쪽',            acquire: { type: 'wild', x: -16.0, z: -15.5 } },
  penguin:     { ko: '펭귄',     rarity: 'uncommon',  elem: 'moon', role: '서포터', hint: '달빛 연못 북쪽 · 밤에만',   acquire: { type: 'wild', x: -19.5, z: 8.5, night: true } },
  bee:         { ko: '벌',       rarity: 'uncommon',  elem: 'gold', role: '원거리', hint: '햇살 들판 꽃밭 한가운데',   acquire: { type: 'wild', x: 16.5, z: -11.5 } },
  beaver:      { ko: '비버',     rarity: 'uncommon',  elem: 'leaf', role: '탱커',   hint: '달빛 연못 나무다리 입구',   acquire: { type: 'wild', x: -13.4, z: 16.6 } },
  koala:       { ko: '코알라',   rarity: 'uncommon',  elem: 'leaf', role: '서포터', hint: '속삭임 숲 나무 그늘',       acquire: { type: 'wild', x: -13.5, z: -19.5 } },
  hog:         { ko: '멧돼지',   rarity: 'uncommon',  elem: 'fire', role: '탱커',   hint: '속삭임 숲 덤불',            acquire: { type: 'wild', x: -20.0, z: -14.0 } },
  parrot:      { ko: '앵무새',   rarity: 'uncommon',  elem: 'gold', role: '원거리', hint: '햇살 들판 풍차 근처',       acquire: { type: 'wild', x: 18.5, z: -17.5 } },
  caterpillar: { ko: '애벌레',   rarity: 'rare',      elem: 'leaf', role: '서포터', hint: '속삭임 숲 깊은 곳 · 밤에만', acquire: { type: 'wild', x: -17.5, z: -21.5, night: true } },
  monkey:      { ko: '원숭이',   rarity: 'rare',      elem: 'gold', role: '원거리', hint: '속삭임 숲 바위 언덕',       acquire: { type: 'wild', x: -21.5, z: -18.5 } },
  giraffe:     { ko: '기린',     rarity: 'rare',      elem: 'leaf', role: '서포터', hint: '카페 매력도 25 달성 시 방문', acquire: { type: 'charm', charm: 25 } },
  elephant:    { ko: '코끼리',   rarity: 'rare',      elem: 'moon', role: '탱커',   hint: '카페 매력도 50 달성 시 방문', acquire: { type: 'charm', charm: 50 } },
  lion:        { ko: '사자',     rarity: 'legendary', elem: 'fire', role: '탱커',   hint: '결투장 골드 컵 우승 보상',   acquire: { type: 'cup', cup: 'gold' } },
  panda:       { ko: '판다',     rarity: 'legendary', elem: 'leaf', role: '탱커',   hint: '결투장 실버 컵 우승 보상',   acquire: { type: 'cup', cup: 'silver' } },
  tiger:       { ko: '호랑이',   rarity: 'mythic',    elem: 'fire', role: '원거리', hint: '결투장 마스터 컵(3:3) 우승 보상', acquire: { type: 'cup', cup: 'master' } },
  polar:       { ko: '북극곰',   rarity: 'mythic',    elem: 'moon', role: '탱커',   hint: '카페 매력도 80 달성 시 방문', acquire: { type: 'charm', charm: 80 } }
};
D.PET_KEYS = Object.keys(D.PETS);           // 24종 (도감 표시 순서 = 정의 순서)
D.PET_KEYS.forEach((k, i) => { D.PETS[k].key = k; D.PETS[k].no = i + 1; D.PETS[k].file = 'assets/pets/' + k + '.glb'; });

/* 도감 마일스톤 */
D.MILESTONES = [
  { at: 6,  text: '황금 카페 테이블 해금', icon: 'table' },
  { at: 12, text: '결투장 3:3 마스터 컵 오픈', icon: 'sword' },
  { at: 18, text: '전설의 무지개 분수 장식', icon: 'spark' },
  { at: 24, text: '큐브 펫 랜드 마스터리 완성', icon: 'crown' }
];

/* ---------------- 카페 가구 (kaykit furniture / restaurant bits) ---------------- */
D.FURNITURE = [
  { id: 'rug',     ko: '포근한 러그',      file: 'assets/furn/rug_rectangle_stripes_a.glb', cost: 50,  charm: 6,  max: 2, kind: 'floor',  size: { w: 2.6 }, desc: '바닥을 아늑하게' },
  { id: 'chair',   ko: '우드 체어',        file: 'assets/furn/chair_a_wood.glb',            cost: 40,  charm: 4,  max: 3, kind: 'floor',  size: { h: 0.9 }, desc: '손님이 앉을 자리' },
  { id: 'table',   ko: '찻잔 테이블',      file: 'assets/cook/table_round_a_decorated.glb', cost: 60,  charm: 8,  max: 2, kind: 'floor',  size: { h: 1.0 }, desc: '따뜻한 티타임' },
  { id: 'plant',   ko: '화분',             file: 'assets/furn/cactus_medium_a.glb',         cost: 45,  charm: 5,  max: 3, kind: 'corner', size: { h: 1.1 }, desc: '초록 초록 생기' },
  { id: 'lamp',    ko: '스탠드 조명',      file: 'assets/furn/lamp_standing.glb',           cost: 70,  charm: 7,  max: 2, kind: 'corner', size: { h: 1.7 }, desc: '은은한 노란 불빛' },
  { id: 'burger',  ko: '황금버거 접시',    file: 'assets/cook/food_dinner.glb',             cost: 80,  charm: 10, max: 2, kind: 'floor',  size: { w: 0.9 }, desc: '보기만 해도 군침' },
  { id: 'shelf',   ko: '진열 선반',        file: 'assets/furn/cabinet_small_decorated.glb', cost: 100, charm: 12, max: 2, kind: 'corner', size: { h: 1.2 }, desc: '소품을 가지런히' },
  { id: 'counter', ko: '카페 카운터',      file: 'assets/cook/kitchencounter_straight_a.glb', cost: 120, charm: 14, max: 1, kind: 'corner', size: { h: 1.0 }, desc: '진짜 카페처럼' },
  { id: 'gtable',  ko: '황금 카페 테이블', file: 'assets/cook/table_round_a_decorated.glb', cost: 180, charm: 22, max: 1, kind: 'floor',  size: { h: 1.0 }, desc: '도감 6/24 해금', lockedCodex: 6, golden: true }
];
D.FURN_BY_ID = {}; D.FURNITURE.forEach(f => D.FURN_BY_ID[f.id] = f);

/* 카페 바닥 · 코너 슬롯 위치 (실내 기준) */
D.FLOOR_SLOTS = [
  { x: -2.9, z: 1.4 }, { x: 0.0, z: 2.2 }, { x: 2.9, z: 1.4 }, { x: -3.4, z: -1.2 }, { x: 3.4, z: -1.2 },
  { x: -1.5, z: -0.4 }, { x: 1.5, z: -0.4 }, { x: -2.9, z: 3.4 }, { x: 2.9, z: 3.4 }, { x: 0.0, z: 0.4 }
];
D.CORNER_SLOTS = [
  { x: -4.6, z: -3.0 }, { x: 4.6, z: -3.0 }, { x: -4.9, z: 0.4 }, { x: 4.9, z: 0.4 }, { x: -4.6, z: 3.4 }, { x: 4.6, z: 3.4 }
];

/* ---------------- 요리(진화 아이템) ---------------- */
D.DISHES = {
  golden: { id: 'golden', ko: '황금버거',   file: 'assets/cook/food_burger.glb', aura: 'gold', xp: 80, color: 0xffd45e, hex: '#ffd45e' },
  set:    null,
  spicy:  { id: 'spicy',  ko: '매운 구이',   file: 'assets/cook/food_stew.glb',   aura: 'fire', xp: 55, color: 0xff7a2e, hex: '#ff9a55' },
  moon:   { id: 'moon',   ko: '달빛 수프',   file: 'assets/cook/food_stew.glb',   aura: 'moon', xp: 65, color: 0x8fd3ff, hex: '#9fdcff' }
};
delete D.DISHES.set;
D.DISH_ORDER = ['golden', 'spicy', 'moon'];

/* ---------------- 결투장 컵 ---------------- */
D.CUPS = [
  { id: 'bronze', ko: '브론즈 컵', en: 'BRONZE', mode: 1, rival: [{ key: 'fox', lvl: 1 }], reward: { coins: 60, treats: 2, pet: 'fox' }, color: '#d9915a', needCodex: 0,
    trainer: { name: '신입 조련사 몽글이', line: '어이, 새싹! 내 여우가 한 수 가르쳐 줄게!' } },
  { id: 'silver', ko: '실버 컵',   en: 'SILVER', mode: 1, rival: [{ key: 'panda', lvl: 4 }], reward: { coins: 140, treats: 3, pet: 'panda' }, color: '#a9bccf', needCodex: 0,
    trainer: { name: '은빛 조련사 달이', line: '판다의 느긋함이 곧 강함이지. 버틸 수 있겠어?' } },
  { id: 'gold',   ko: '골드 컵',   en: 'GOLD',   mode: 1, rival: [{ key: 'lion', lvl: 6 }], reward: { coins: 240, treats: 4, pet: 'lion' }, color: '#e8c14a', needCodex: 0,
    trainer: { name: '황금 조련사 레오', line: '사자의 포효를 정면으로 받아 봐라!' } },
  { id: 'master', ko: '마스터 컵', en: 'MASTER', mode: 3, rival: [{ key: 'lion', lvl: 7 }, { key: 'polar', lvl: 7 }, { key: 'tiger', lvl: 8 }], reward: { coins: 420, treats: 6, pet: 'tiger' }, color: '#f08ad0', needCodex: 12,
    note: '3:3 팀 배틀 · 도감 12/24 해금', trainer: { name: '전설의 삼인방 · 마스터', line: '3:3, 우리 셋이서 상대해 주지! 각오는 됐나?' } }
];
D.CUP_BY_ID = {}; D.CUPS.forEach(c => D.CUP_BY_ID[c.id] = c);

/* ---------------- 스토리 (3단계 온보딩) ---------------- */
D.STORY = [
  { id: 'friend', title: '첫 친구', line: '광장 옆의 야생 강아지에게 다가가 간식 주고 첫 친구 만들기 (1/24)', short: '첫 친구: 광장 옆 강아지에게 간식 주기', say: '안녕! 나는 큐비. 광장 옆에 야생 강아지가 살아. 다가가서 간식을 주면 첫 친구가 될 거야!' },
  { id: 'battle', title: '첫 결투', line: '결투장에 들어가 브론즈 컵 1승 따기 → 트로피 + 새 펫 해금!', short: '첫 결투: 결투장에서 브론즈 컵 우승!', say: '첫 친구를 만들었어! 이제 결투장에서 브론즈 컵에 도전해 봐. 우승하면 트로피랑 새 친구를 얻을 수 있어!' },
  { id: 'cafe', title: '내 카페 꾸미기', line: '내 카페에 테이블·간식을 놓고 펫을 진화시키기 → 다음 실루엣 6/24 도전!', short: '내 카페 꾸미기: 가구 놓기 + 황금버거로 펫 진화 → 도감 6/24!', say: '카페가 텅 비었지? 가구를 놓으면 매력도가 올라가고 손님과 팁이 찾아와. 요리를 먹이면 펫이 오라와 함께 진화해!' }
];

/* ---------------- 세이브 상태 ---------------- */
D.defaultGame = function(){
  return {
    version: D.SAVE_VERSION,
    createdAt: Date.now(),
    coins: 120,
    snacks: 5,
    treats: 1,
    dishes: { golden: 2, spicy: 1, moon: 1 },
    captured: [],               // [{ uid, key, lvl, xp, aura }]
    party: [],                  // uid[최대 3], [0] = 대표 펫
    nextUid: 1,
    trophies: { bronze: false, silver: false, gold: false, master: false },
    cupsWon: { bronze: 0, silver: 0, gold: 0, master: 0 },
    bestRound: {},
    furniture: { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 } },   // 시작 가구: 러그 + 테이블
    furnSlots: {},              // slotIndex -> furnId
    story: { step: 0, done: false, seen: [] },
    grants: { charm: {} },      // 카페 매력도 보상 지급 기록
    time: 0.30,                 // 0..1 하루 시간 (0.3 = 낮)
    totalTips: 0, tipsCollected: 0,
    feeds: 0, battlesWon: 0, tamed: 0,
    streak: 0, bestStreak: 0,
    settings: { muted: false, sfx: 0.95, bgm: 0.6 },
    hudLayout: { portrait: {}, landscape: {} },
    flags: {}
  };
};

D.game = D.defaultGame();

D.save = function(){
  try {
    const g = D.game;
    g.version = D.SAVE_VERSION;
    localStorage.setItem(D.SAVE_KEY, JSON.stringify(g));
    return true;
  } catch (e) { return false; }
};

D.load = function(){
  let raw = null;
  try { raw = localStorage.getItem(D.SAVE_KEY); } catch (e) {}
  if (!raw) return false;
  try {
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return false;
    const base = D.defaultGame();
    Object.keys(base).forEach(k => { if (k in d) base[k] = d[k]; });
    // 중첩 기본값 보정
    base.settings = Object.assign(D.defaultGame().settings, d.settings || {});
    base.dishes = Object.assign({ golden: 0, spicy: 0, moon: 0 }, d.dishes || {});
    base.trophies = Object.assign({ bronze: false, silver: false, gold: false, master: false }, d.trophies || {});
    base.cupsWon = Object.assign({ bronze: 0, silver: 0, gold: 0, master: 0 }, d.cupsWon || {});
    base.story = Object.assign({ step: 0, done: false, seen: [] }, d.story || {});
    base.furniture = d.furniture && typeof d.furniture === 'object' ? d.furniture : { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 } };
    base.furnSlots = d.furnSlots && typeof d.furnSlots === 'object' ? d.furnSlots : {};
    base.hudLayout = Object.assign({ portrait: {}, landscape: {} }, d.hudLayout || {});
    base.grants = Object.assign({ charm: {} }, d.grants || {});
    base.captured = Array.isArray(d.captured) ? d.captured.filter(c => c && D.PETS[c.key]) : [];
    base.party = Array.isArray(d.party) ? d.party.filter(id => base.captured.some(c => c.uid === id)).slice(0, 3) : [];
    base.nextUid = Math.max(1, d.nextUid || (base.captured.reduce((m, c) => Math.max(m, c.uid || 0), 0) + 1));
    base.streak = Math.max(0, d.streak || 0); base.bestStreak = Math.max(base.streak, d.bestStreak || 0);
    base.captured.forEach(c => { c.uid = c.uid || base.nextUid++; c.lvl = D.clamp(c.lvl || 1, 1, 30); c.xp = Math.max(0, c.xp || 0); if (!c.aura || !D.AURA[c.aura]) c.aura = 'none'; });
    D.game = base;
    D.ensureStarter();
    return true;
  } catch (e) { return false; }
};

D.reset = function(){
  try { localStorage.removeItem(D.SAVE_KEY); } catch (e) {}
  try { localStorage.removeItem('cube-pet-land-v19-hud-portrait'); localStorage.removeItem('cube-pet-land-v19-hud-landscape'); } catch (e) {}
  D.game = D.defaultGame();
  D.ensureStarter();
  D.save();
};

/* 신규 시작: 깨끗한 빈 도감(0/24) + 시작 카페 가구(러그·테이블) 배치.
   첫 친구는 광장 옆 야생 강아지에게 간식을 주며 만든다 → 도감 1/24 */
D.ensureStarter = function(){
  const g = D.game;
  g.party = (g.party || []).filter(id => g.captured.some(c => c.uid === id)).slice(0, 3);
  // 시작 가구를 슬롯에 배치
  const placed = Object.values(g.furnSlots || {});
  if (!placed.length) {
    g.furnSlots = { f0: 'rug', f1: 'table' };
  }
  if (!g.furniture.rug) g.furniture.rug = { n: 0, lv: 1 };
  if (!g.furniture.table) g.furniture.table = { n: 0, lv: 1 };
  if (!g.furniture.rug.n) g.furniture.rug.n = 1;
  if (!g.furniture.table.n) g.furniture.table.n = 1;
};
D.clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };

/* ---------------- 펫 성장 · 능력치 ---------------- */
D.xpNeed = function(lv){ return 30 + (lv - 1) * 22; };
D.petMaxHp = function(ent){
  const r = D.RARITY[D.PETS[ent.key].rarity].rank;
  const a = D.AURA[ent.aura || 'none'];
  return Math.round(110 + r * 22 + ((ent.lvl || 1) - 1) * 14 + a.hp);
};
D.petAtk = function(ent){
  const r = D.RARITY[D.PETS[ent.key].rarity].rank;
  const a = D.AURA[ent.aura || 'none'];
  return Math.round(12 + r * 2 + ((ent.lvl || 1) - 1) * 1.1 + a.atk);
};
D.petSpeed = function(ent){
  const el = D.PETS[ent.key].elem;
  return el === 'gold' ? 1.16 : el === 'moon' ? 1.06 : el === 'fire' ? 1.1 : 1.0;
};
D.petByUid = function(uid){ return (D.game.captured || []).find(c => c.uid === uid) || null; };
D.leader = function(){ const g = D.game; return D.petByUid(g.party[0]) || g.captured[0] || null; };
D.codexCount = function(){ return new Set((D.game.captured || []).map(c => c.key)).size; };
D.hasPet = function(key){ return (D.game.captured || []).some(c => c.key === key); };

D.grantPet = function(key, opts){
  opts = opts || {};
  const g = D.game;
  if (!D.PETS[key]) return null;
  const dup = D.hasPet(key) && !opts.allowDup;
  if (D.hasPet(key) && !opts.allowDup) {
    // 이미 도감에 있는 친구 → 다음 레벨로 합류 (중복 대신 성장 재료)
    g.treats += 1; return { dup: true, key };
  }
  const uid = g.nextUid++;
  const ent = { uid, key, lvl: opts.lvl || 1, xp: 0, aura: 'none' };
  g.captured.push(ent);
  if (g.party.length < 3) g.party.push(uid);
  if (typeof D.onGrant === 'function') { try { D.onGrant(ent); } catch (e) {} }
  return ent;
};

D.grantXp = function(uid, amount){
  const ent = D.petByUid(uid); if (!ent || amount <= 0) return null;
  ent.xp += Math.round(amount);
  let ups = 0;
  while (ent.lvl < 30 && ent.xp >= D.xpNeed(ent.lvl)) { ent.xp -= D.xpNeed(ent.lvl); ent.lvl++; ups++; }
  D.save();
  return { lvl: ent.lvl, xp: ent.xp, need: D.xpNeed(ent.lvl), ups };
};

/* 요리 먹이기 → XP + 오라 진화 */
D.feedDish = function(uid, dishId){
  const g = D.game; const ent = D.petByUid(uid); const dish = D.DISHES[dishId];
  if (!ent || !dish) return { ok: false, reason: 'none' };
  if ((g.dishes[dishId] || 0) <= 0) return { ok: false, reason: 'empty', dish: dishId };
  g.dishes[dishId] -= 1;
  const curTier = D.AURA[ent.aura || 'none'].tier;
  const auraNew = D.AURA[dish.aura].tier;
  let evolved = false;
  if (auraNew > curTier) { ent.aura = dish.aura; evolved = true; }
  const prevTier = D.petTierOf(ent.lvl); const prevSig = D.signatureOf(ent).unlocked;
  const xp = D.grantXp(uid, dish.xp + (evolved ? 20 : 0));
  g.feeds += 1;
  const newTier = D.petTierOf(ent.lvl); const sig = D.signatureOf(ent);
  const evo = { auraUp: evolved, aura: evolved ? dish.aura : null, lvTierUp: newTier > prevTier, tier: newTier, moveUnlocked: !prevSig && sig.unlocked, moveName: sig.name };
  D.save();
  return { ok: true, uid, dish: dishId, evolved, aura: ent.aura, lvl: xp.lvl, ups: xp.ups, xp: xp.xp, need: xp.need, evo };
};

D.useTreat = function(uid){
  const g = D.game; const ent = D.petByUid(uid);
  if (!ent || g.treats <= 0) return { ok: false };
  if (ent.lvl >= 30) return { ok: false, reason: 'max' };
  const prevTier = D.petTierOf(ent.lvl); const prevSig = D.signatureOf(ent).unlocked;
  g.treats -= 1; ent.lvl += 1; ent.xp = 0; D.save();
  const sig = D.signatureOf(ent);
  return { ok: true, lvl: ent.lvl, evo: { auraUp: false, lvTierUp: D.petTierOf(ent.lvl) > prevTier, tier: D.petTierOf(ent.lvl), moveUnlocked: !prevSig && sig.unlocked, moveName: sig.name } };
};

D.setLeader = function(uid){
  const g = D.game;
  const ent = D.petByUid(uid); if (!ent) return false;
  g.party = [uid].concat(g.party.filter(x => x !== uid)).slice(0, 3);
  D.save();
  return true;
};
D.toggleParty = function(uid){
  const g = D.game;
  if (!D.petByUid(uid)) return false;
  if (g.party.includes(uid)) {
    if (g.party.length <= 1) return false;
    g.party = g.party.filter(x => x !== uid);
  } else {
    if (g.party.length >= 3) return false;
    g.party.push(uid);
  }
  D.save();
  return true;
};


/* ---------------- 필살기 (Lv.5 또는 오라 Tier 2+ 해금) ---------------- */
D.PET_MOVES = {
  fire: { ko: '불꽃 돌진', desc: '화염을 두르고 돌진해 큰 피해' },
  moon: { ko: '달빛 회오리', desc: '달빛 소용돌이로 크게 후려침' },
  gold: { ko: '황금 번개', desc: '번개처럼 번쩍여 큰 피해' },
  leaf: { ko: '숲의 축복', desc: '초록 기운으로 힘껏 들이받음' }
};
D.petTierOf = function(lv){ return lv >= 8 ? 3 : lv >= 5 ? 2 : lv >= 3 ? 1 : 0; };
D.signatureOf = function(ent){
  if (!ent) return { name: '', unlocked: false, mult: 1.7 };
  const el = D.PETS[ent.key].elem; const m = D.PET_MOVES[el] || D.PET_MOVES.leaf;
  const unlocked = (ent.lvl || 1) >= 5 || D.AURA[ent.aura || 'none'].tier >= 2;
  return { name: m.ko, desc: m.desc, unlocked, mult: unlocked ? 2.1 : 1.7 };
};

/* ---------------- 카페 매력도 · 가구 ---------------- */
D.furnCharm = function(id){
  const g = D.game; const f = D.FURN_BY_ID[id]; const o = g.furniture[id];
  if (!f || !o) return 0;
  return Math.round(o.n * f.charm + Math.max(0, (o.lv || 1) - 1) * Math.ceil(f.charm * 0.5));
};
D.charm = function(){
  let c = 0;
  D.FURNITURE.forEach(f => { c += D.furnCharm(f.id); });
  return c;
};
D.furnOwnedCount = function(id){ const o = D.game.furniture[id]; return o ? o.n : 0; };
D.furnLocked = function(id){ const f = D.FURN_BY_ID[id]; return !!(f && f.lockedCodex && D.codexCount() < f.lockedCodex); };
D.furnCostNow = function(id){
  const g = D.game; const f = D.FURN_BY_ID[id]; const o = g.furniture[id];
  if (!o) return f.cost;
  // 다음 동작: 추가 배치가 가능하면 배치 비용, 아니면 업그레이드 비용
  if (o.n < f.max && Object.values(g.furnSlots).filter(x => x === id).length < o.n + 1) return Math.round(f.cost * (1 + 0.25 * (o.n)));
  if (o.lv < 3) return Math.round(f.cost * 1.4 * o.lv);
  return null;
};
D.furnNextAction = function(id){
  const g = D.game; const f = D.FURN_BY_ID[id]; const o = g.furniture[id];
  const placedN = Object.values(g.furnSlots).filter(x => x === id).length;
  if (!o) return 'place';
  if (o.n < f.max && placedN < o.n + 1 && D.freeSlot(id)) return 'place';
  if (o.lv < 3) return 'upgrade';
  if (placedN < o.n && D.freeSlot(id)) return 'place';
  return null;
};
D.freeSlot = function(id){
  const f = D.FURN_BY_ID[id]; const g = D.game;
  const arr = f.kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS;
  const pre = f.kind === 'floor' ? 'f' : 'c';
  for (let i = 0; i < arr.length; i++) if (!(pre + i in g.furnSlots)) return pre + i;
  return null;
};
D.placeFurniture = function(id){
  const g = D.game; const f = D.FURN_BY_ID[id]; if (!f) return { ok: false };
  if (D.furnLocked(id)) return { ok: false, reason: 'locked' };
  const act = D.furnNextAction(id); if (!act) return { ok: false, reason: 'max' };
  const cost = act === 'place' ? (g.furniture[id] ? Math.round(f.cost * (1 + 0.25 * g.furniture[id].n)) : f.cost) : Math.round(f.cost * 1.4 * g.furniture[id].lv);
  if (g.coins < cost) return { ok: false, reason: 'coins', cost };
  const slot = act === 'place' ? D.freeSlot(id) : null;
  if (act === 'place' && !slot) return { ok: false, reason: 'full' };
  g.coins -= cost;
  if (!g.furniture[id]) g.furniture[id] = { n: 0, lv: 1 };
  if (act === 'place') { g.furniture[id].n += 1; g.furnSlots[slot] = id; }
  else { g.furniture[id].lv += 1; }
  D.save();
  return { ok: true, action: act, id, slot, cost, charm: D.charm() };
};

/* 카페 매력도 마일스톤 → 손님 펫 자동 합류 */
D.checkCharmGrants = function(){
  const g = D.game; const c = D.charm(); const out = [];
  ['giraffe', 'elephant', 'polar'].forEach(k => {
    const need = D.PETS[k].acquire.charm;
    if (c >= need && !g.grants.charm[k]) {
      g.grants.charm[k] = true;
      if (!D.hasPet(k)) { const e = D.grantPet(k); out.push(e); }
    }
  });
  if (out.length) D.save();
  return out;
};

D.cupUnlocked = function(cupId){
  const c = D.CUP_BY_ID[cupId]; if (!c) return false;
  return D.codexCount() >= (c.needCodex || 0);
};
D.milestoneUnlocked = function(at){ return D.codexCount() >= at; };
D.advanceStory = function(stepId){
  const g = D.game; const s = D.STORY[g.story.step];
  if (!s || s.id !== stepId) return false;
  g.story.seen.push(s.id);
  g.story.step = Math.min(D.STORY.length, g.story.step + 1);
  if (g.story.step >= D.STORY.length) g.story.done = true;
  D.save();
  return true;
};
D.currentStory = function(){ return D.game.story.done ? null : (D.STORY[D.game.story.step] || null); };

})(window.CPL);
