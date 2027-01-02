/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 데이터 · 세이브 · 성장 규칙 · 오락실 6대장 · 던전 · 하루정산 */
window.CPL = window.CPL || {};
(function(D){
'use strict';

D.VERSION = '9.5.0';
D.SAVE_KEY = 'cube-pet-land-v24-save';
D.SAVE_VERSION = 24;
D.LEGACY_SAVE_KEYS = ['cube-pet-land-v23-save', 'cube-pet-land-v22-save', 'cube-pet-land-v21-save', 'cube-pet-land-v20-save', 'cube-pet-land-v19-save'];
D.DEFAULT_PLAYER_NAME = '큐비';
D.PLAYER_NAME_MAX = 10;
D.PET_TOTAL = 24;
D.WORLD_BOUND = 100;

/* ---------------- 희귀도 · 속성 · 오라 ---------------- */
D.RARITY = {
  common:    { rank: 1, ko: '일반',     en: 'Common',    color: '#cbd5e1', scale: 1.00 },
  uncommon:  { rank: 2, ko: '고급',     en: 'Uncommon',  color: '#7fe08a', scale: 1.08 },
  rare:      { rank: 3, ko: '희귀',     en: 'Rare',      color: '#6fb0ff', scale: 1.18 },
  legendary: { rank: 4, ko: '전설',     en: 'Legendary', color: '#ffd45e', scale: 1.35 },
  mythic:    { rank: 5, ko: '신화',     en: 'Mythic',    color: '#ff8ad0', scale: 1.55 }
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

/* ---------------- 팡팡 펫 24종 도감 ----------------
   acquire: wild(필드) / cup(결투장 우승) / charm(카페 매력도) */
D.PETS = {
  dog:         { ko: '강아지',   rarity: 'common',    elem: 'leaf', role: '탱커',   hint: '광장 잔디 · 첫 친구',        acquire: { type: 'wild', x: 4.6, z: 10.6 } },
  cat:         { ko: '고양이',   rarity: 'common',    elem: 'moon', role: '원거리', hint: '달빛 연못 물가 · 밤에만',   acquire: { type: 'wild', x: -25.0, z: 24.0, night: true } },
  bunny:       { ko: '토끼',     rarity: 'common',    elem: 'leaf', role: '서포터', hint: '속삭임 숲 입구',            acquire: { type: 'wild', x: -24.0, z: -20.0 } },
  chick:       { ko: '병아리',   rarity: 'common',    elem: 'gold', role: '서포터', hint: '햇살 들판 꽃밭',            acquire: { type: 'wild', x: 26.0, z: -22.0 } },
  pig:         { ko: '돼지',     rarity: 'common',    elem: 'leaf', role: '서포터', hint: '햇살 들판 풀밭',            acquire: { type: 'wild', x: 21.0, z: -28.0 } },
  cow:         { ko: '소',       rarity: 'common',    elem: 'leaf', role: '탱커',   hint: '고대 유적 초원',            acquire: { type: 'wild', x: 34.0, z: 32.0 } },
  fish:        { ko: '물고기',   rarity: 'common',    elem: 'moon', role: '서포터', hint: '달빛 연못 나무다리 끝',     acquire: { type: 'wild', x: -32.0, z: 32.0 } },
  crab:        { ko: '게',       rarity: 'common',    elem: 'moon', role: '탱커',   hint: '달빛 연못 동쪽 물가',       acquire: { type: 'wild', x: -26.0, z: 33.0 } },
  fox:         { ko: '여우',     rarity: 'uncommon',  elem: 'fire', role: '원거리', hint: '결투장 브론즈 컵 우승 보상', acquire: { type: 'cup', cup: 'bronze' } },
  deer:        { ko: '사슴',     rarity: 'uncommon',  elem: 'leaf', role: '원거리', hint: '속삭임 숲 안쪽',            acquire: { type: 'wild', x: -34.0, z: -30.0 } },
  penguin:     { ko: '펭귄',     rarity: 'uncommon',  elem: 'moon', role: '서포터', hint: '달빛 연못 북쪽 · 밤에만',   acquire: { type: 'wild', x: -41.0, z: 18.0, night: true } },
  bee:         { ko: '벌',       rarity: 'uncommon',  elem: 'gold', role: '원거리', hint: '햇살 들판 꽃밭 한가운데',   acquire: { type: 'wild', x: 35.0, z: -24.0 } },
  beaver:      { ko: '비버',     rarity: 'uncommon',  elem: 'leaf', role: '탱커',   hint: '달빛 연못 나무다리 입구',   acquire: { type: 'wild', x: -29.0, z: 35.0 } },
  koala:       { ko: '코알라',   rarity: 'uncommon',  elem: 'leaf', role: '서포터', hint: '속삭임 숲 나무 그늘',       acquire: { type: 'wild', x: -28.0, z: -40.0 } },
  hog:         { ko: '멧돼지',   rarity: 'uncommon',  elem: 'fire', role: '탱커',   hint: '속삭임 숲 덤불',            acquire: { type: 'wild', x: -42.0, z: -28.0 } },
  parrot:      { ko: '앵무새',   rarity: 'uncommon',  elem: 'gold', role: '원거리', hint: '햇살 들판 풍차 언덕',       acquire: { type: 'wild', x: 41.0, z: -33.0 } },
  caterpillar: { ko: '애벌레',   rarity: 'rare',      elem: 'leaf', role: '서포터', hint: '속삭임 숲 깊은 곳 · 밤에만', acquire: { type: 'wild', x: -46.0, z: -38.0, night: true } },
  monkey:      { ko: '원숭이',   rarity: 'rare',      elem: 'gold', role: '원거리', hint: '속삭임 숲 바위 언덕',       acquire: { type: 'wild', x: -38.0, z: -46.0 } },
  giraffe:     { ko: '기린',     rarity: 'rare',      elem: 'leaf', role: '서포터', hint: '카페 매력도 25 달성 시 방문', acquire: { type: 'charm', charm: 25 } },
  elephant:    { ko: '코끼리',   rarity: 'rare',      elem: 'moon', role: '탱커',   hint: '카페 매력도 50 달성 시 방문', acquire: { type: 'charm', charm: 50 } },
  lion:        { ko: '사자',     rarity: 'legendary', elem: 'fire', role: '탱커',   hint: '결투장 골드 컵 우승 보상',   acquire: { type: 'cup', cup: 'gold' } },
  panda:       { ko: '판다',     rarity: 'legendary', elem: 'leaf', role: '탱커',   hint: '결투장 실버 컵 우승 보상',   acquire: { type: 'cup', cup: 'silver' } },
  tiger:       { ko: '호랑이',   rarity: 'mythic',    elem: 'fire', role: '원거리', hint: '결투장 마스터 컵(3:3) 우승 보상', acquire: { type: 'cup', cup: 'master' } },
  polar:       { ko: '북극곰',   rarity: 'mythic',    elem: 'moon', role: '탱커',   hint: '카페 매력도 80 달성 시 방문', acquire: { type: 'charm', charm: 80 } }
};
D.PET_KEYS = Object.keys(D.PETS);           // 24종 (도감 표시 순서 = 정의 순서)
/* v121: Quaternius Ultimate Monsters (CC0 1.0) — 펫 ID·도감·세이브는 그대로 두고 3D 모델 매핑만 교체 (blob 귀여운 펫 + flying 요정/드래곤/벌)
   에셋: assets/models/monsters/<id>_lite.glb · W.monAliasPets 가 W.ASSETS.mon → W.ASSETS.pets 로 연결 */
D.PET_MON = {
  dog: 'blob/dog', cat: 'blob/cat', bunny: 'blob/birb', chick: 'blob/chicken',
  pig: 'blob/pink_blob', cow: 'blob/yeti', fish: 'blob/fish', crab: 'blob/cactoro',
  fox: 'flying/alpaking', deer: 'flying/hywirl', penguin: 'blob/pigeon', bee: 'flying/armabee',
  beaver: 'blob/orc', koala: 'blob/mushnub', hog: 'blob/green_spiky_blob', parrot: 'flying/pigeon',
  caterpillar: 'blob/green_blob', monkey: 'blob/orc', giraffe: 'flying/goleling', elephant: 'blob/alien', /* v146(#65537): monkey blob/ninja → blob/orc (검정 둥근 캐릭터 영구 제외) */
  lion: 'flying/dragon', panda: 'blob/wizard', tiger: 'flying/dragon_evolved', polar: 'blob/mushnub_evolved'
};
D.PET_KEYS.forEach((k, i) => { const p = D.PETS[k]; p.key = k; p.no = i + 1; p.mon = D.PET_MON[k] || null; p.file = p.mon ? ('assets/models/monsters/' + p.mon + '_lite.glb') : ('assets/pets/' + k + '.glb'); });

/* 도감 마일스톤 */
D.MILESTONES = [
  { at: 6,  text: '황금 카페 테이블 해금', icon: 'table' },
  { at: 12, text: '결투장 3:3 마스터 컵 오픈', icon: 'sword' },
  { at: 18, text: '전설의 무지개 분수 장식', icon: 'spark' },
  { at: 24, text: '팡팡 펫 월드 마스터리 완성', icon: 'crown' }
];

/* ---------------- 카페 가구 (kaykit furniture / restaurant bits) ---------------- */
D.FURNITURE = [
  { id: 'rug',     ko: '포근한 러그',      file: 'assets/furn/rug_rectangle_stripes_a.glb', cost: 50,  charm: 6,  max: 2, kind: 'floor',  size: { w: 2.6 }, desc: '바닥을 아늑하게', adv: { fun: 0.8, energy: 0.5 }, needIcon: 'fun' },
  { id: 'chair',   ko: '우드 체어',        file: 'assets/furn/chair_a_wood.glb',            cost: 40,  charm: 4,  max: 3, kind: 'floor',  size: { h: 0.9 }, desc: '손님이 앉을 자리', adv: { social: 0.5, energy: 0.4 }, needIcon: 'social' },
  { id: 'table',   ko: '찻잔 테이블',      file: 'assets/cook/table_round_a_decorated.glb', cost: 60,  charm: 8,  max: 2, kind: 'floor',  size: { h: 1.0 }, desc: '따뜻한 티타임', adv: { hunger: 0.8, social: 0.5 }, needIcon: 'hunger' },
  { id: 'plant',   ko: '화분',             file: 'assets/furn/cactus_medium_a.glb',         cost: 45,  charm: 5,  max: 3, kind: 'corner', size: { h: 1.1 }, desc: '초록 초록 생기', adv: { fun: 0.6 }, needIcon: 'fun' },
  { id: 'lamp',    ko: '스탠드 조명',      file: 'assets/furn/lamp_standing.glb',           cost: 70,  charm: 7,  max: 2, kind: 'corner', size: { h: 1.7 }, desc: '은은한 노란 불빛', adv: { energy: 0.7, fun: 0.4 }, needIcon: 'energy' },
  { id: 'burger',  ko: '황금버거 접시',    file: 'assets/cook/food_dinner.glb',             cost: 80,  charm: 10, max: 2, kind: 'floor',  size: { w: 0.9 }, desc: '보기만 해도 군침', adv: { hunger: 1.0 }, needIcon: 'hunger' },
  { id: 'shelf',   ko: '진열 선반',        file: 'assets/furn/cabinet_small_decorated.glb', cost: 100, charm: 12, max: 2, kind: 'corner', size: { h: 1.2 }, desc: '소품을 가지런히', adv: { fun: 0.7, social: 0.3 }, needIcon: 'fun' },
  { id: 'counter', ko: '카페 카운터',      file: 'assets/cook/kitchencounter_straight_a.glb', cost: 120, charm: 14, max: 1, kind: 'corner', size: { h: 1.0 }, desc: '진짜 카페처럼', adv: { social: 0.9, hunger: 0.5 }, needIcon: 'social' },
  { id: 'sofa',    ko: '포근 소파',        file: 'assets/furn/couch_pillows.glb',           cost: 110, charm: 13, max: 2, kind: 'floor',  size: { h: 1.0 }, desc: '나른한 낮잠 자리', adv: { energy: 0.9, social: 0.5 }, needIcon: 'energy' },
  { id: 'bed',     ko: '몽글 침대',        file: 'assets/furn/bed_single_a.glb',            cost: 130, charm: 15, max: 1, kind: 'floor',  size: { h: 1.0 }, desc: '쿨쿨 에너지 충전', adv: { energy: 1.1 }, needIcon: 'energy' },
  { id: 'books',   ko: '책장',             file: 'assets/furn/shelf_a_big.glb',             cost: 95,  charm: 11, max: 2, kind: 'corner', size: { h: 1.8 }, desc: '이야기 보물창고', adv: { fun: 0.9 }, needIcon: 'fun' },
  { id: 'ptable',  ko: '동글 사이드 테이블', file: 'assets/furn/table_small.glb',           cost: 55,  charm: 6,  max: 2, kind: 'floor',  size: { h: 0.7 }, desc: '간식 두기 딱!', adv: { hunger: 0.7 }, needIcon: 'hunger' },
  { id: 'cushion', ko: '몽실 쿠션',        file: 'assets/furn/pillow_a.glb',                cost: 35,  charm: 4,  max: 3, kind: 'floor',  size: { h: 0.5 }, desc: '폭신폭신', adv: { energy: 0.7, fun: 0.4 }, needIcon: 'energy' },
  { id: 'stove',   ko: '아늑한 오븐',      file: 'assets/cook/oven.glb',                    cost: 140, charm: 16, max: 1, kind: 'corner', size: { h: 1.2 }, desc: '따뜻한 빵 굽는 냄새', adv: { hunger: 1.0, social: 0.4 }, needIcon: 'hunger' },
  { id: 'armchair',ko: '빈티지 암체어',    file: 'assets/furn/armchair_pillows.glb',        cost: 105, charm: 12, max: 2, kind: 'floor',  size: { h: 1.0 }, desc: '고급스러운 휴식', adv: { energy: 0.8, social: 0.6 }, needIcon: 'energy' },
  { id: 'gtable',  ko: '황금 카페 테이블', file: 'assets/cook/table_round_a_decorated.glb', cost: 180, charm: 22, max: 1, kind: 'floor',  size: { h: 1.0 }, desc: '도감 6/24 해금', lockedCodex: 6, golden: true, adv: { hunger: 0.8, social: 1.0, fun: 0.6 }, needIcon: 'social' },
  { id: 'sweet',   ko: '벨벳 티소파',      file: 'assets/furn/chair_a_wood.glb',            cost: 0,   charm: 18, max: 1, kind: 'floor',  size: { h: 0.95 }, desc: '펫도쿠 한정 카페 가구', limited: 'petdoku', golden: true, adv: { social: 1.0, energy: 0.6 }, needIcon: 'social' },
  { id: 'treatstand', ko: '펫 디저트 진열대', file: 'assets/furn/shelf_a_big.glb',           cost: 0,   charm: 20, max: 1, kind: 'corner', size: { h: 1.6 }, desc: '스위트 팡팡! 한정 카페 가구', limited: 'match3', golden: true, adv: { fun: 1.1, hunger: 0.6 }, needIcon: 'fun' },
  { id: 'melonpot', ko: '수박 화분',       file: 'assets/furn/cactus_small_a.glb',         cost: 0,   charm: 17, max: 1, kind: 'corner', size: { h: 0.7 }, desc: '펫 수박게임 한정 카페 가구', limited: 'suika', golden: true, adv: { fun: 1.0, energy: 0.5 }, needIcon: 'fun' },
  { id: 'molehill', ko: '두더지 굴 쿠션',   file: 'assets/furn/pillow_a.glb',               cost: 0,   charm: 16, max: 1, kind: 'floor',  size: { h: 0.5 }, desc: '펫 두더지 팡! 한정 카페 가구', limited: 'mole', golden: true, adv: { energy: 0.9, fun: 0.5 }, needIcon: 'energy' }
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
  spicy:  { id: 'spicy',  ko: '매운 구이',   file: 'assets/cook/food_stew.glb',   thumbFile: 'assets/cook/food_stew.glb',  thumbTint: 0xff4a22, aura: 'fire', xp: 55, color: 0xff7a2e, hex: '#ff9a55' },
  moon:   { id: 'moon',   ko: '달빛 수프',   file: 'assets/cook/stew_bowl.glb',   thumbFile: 'assets/cook/stew_bowl.glb',  thumbTint: 0x4aa8ff, aura: 'moon', xp: 65, color: 0x8fd3ff, hex: '#9fdcff' }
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

/* ---------------- 속성 상성 (결투장 교체 전략 · v9.1) ---------------- */
D.ELEM_BEATS = { fire: 'leaf', leaf: 'moon', moon: 'fire', gold: 'core' };
D.elemVs = function(attElem, defElem){
  if (attElem === 'gold') return 1.15;
  if (D.ELEM_BEATS[attElem] === defElem) return 1.25;
  if (D.ELEM_BEATS[defElem] === attElem) return 0.85;
  return 1.0;
};
D.elemHint = function(attElem, defElem){
  const v = D.elemVs(attElem, defElem);
  return v > 1.05 ? '유리!' : v < 0.95 ? '불리' : '보통';
};

/* ---------------- v9.1 오락실 (ARCADE) ---------------- */
D.ARCADE_STAGES = 30;
D.ARCADE_GAMES = {
  rush: {
    id: 'rush', ko: '팡팡 러시!', en: 'PANGPANG RUSH!', desc: '스와이프로 부대를 이끌고 +1 · ×2 게이트를 통과해 스켈레톤 무리를 돌파!',
    counterKey: 'wins', counterKo: '승', rewardName: '진화 사탕',
    pity: [10, 30, 50],
    pityRewards: [
      { id: 'p1', label: '진화 사탕 ×5', icon: 'candy' },
      { id: 'p2', label: '황금 트로피', icon: 'trophy' },
      { id: 'p3', label: '전설 펫 확정!', icon: 'crown' }
    ]
  },
  petdoku: {
    id: 'petdoku', ko: '펫도쿠', en: 'PETDOKU', desc: '행 · 열 · 색 영역마다 팡팡 펫 1마리씩! 서로 대각선으로도 닿지 않게 배치하세요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '뽑기권',
    pity: [10, 30, 50],
    pityRewards: [
      { id: 'p1', label: '한정 카페 가구', icon: 'shop' },
      { id: 'p2', label: '뽑기권 ×5', icon: 'ticket' },
      { id: 'p3', label: '왕관 · 신화 스킨 확정!', icon: 'crown' }
    ]
  },
  survival: {
    id: 'survival', ko: '몬스터 웨이브!', en: 'MONSTER WAVE!', desc: '몰려오는 적을 쓸어버리고 레벨업 3장 선택 · 무기 진화 · 보물 상자 룰렛!',
    counterKey: 'plays', counterKo: '판', rewardName: '무기 조각',
    pity: [10, 25, 50],
    pityRewards: [
      { id: 'p1', label: '희귀 간식 상자', icon: 'box' },
      { id: 'p2', label: '전설 오라 조각', icon: 'aura' },
      { id: 'p3', label: '신화 팡팡 펫/무기 확정!', icon: 'crown' }
    ]
  },
  match3: {
    id: 'match3', ko: '스위트 팡팡!', en: 'SWEET PANGPANG!', desc: '간식을 3개 이상 나란히 매치! 4개는 로켓 · L자 폭탄 · 5개 무지개 간식으로 연쇄 폭발을 터뜨리세요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50],
    pityRewards: [
      { id: 'p1', label: '한정 카페 가구 「펫 디저트 진열대」', icon: 'shop' },
      { id: 'p2', label: '진화 사탕 ×5', icon: 'candy' },
      { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }
    ]
  },
  suika: {
    id: 'suika', ko: '펫 수박게임', en: 'PET SUIKA', desc: '같은 팡팡 펫 구슬을 합쳐 더 큰 펫으로 진화! 유리 상자에서 연쇄 콤보로 목표 점수를 돌파하세요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50],
    pityRewards: [
      { id: 'p1', label: '한정 카페 가구 「수박 화분」', icon: 'shop' },
      { id: 'p2', label: '진화 사탕 ×5', icon: 'candy' },
      { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }
    ]
  },
  mole: {
    id: 'mole', ko: '펫 두더지 팡!', en: 'PET WHAC-A-MOLE', desc: '해골은 뿅! 황금 팡팡 펫은 보너스! 폭탄 해골은 절대 치지 말고 두더지 굴에서 연속 콤보를 터뜨리세요.',
    counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
    pity: [10, 30, 50],
    pityRewards: [
      { id: 'p1', label: '한정 카페 가구 「두더지 굴 쿠션」', icon: 'shop' },
      { id: 'p2', label: '진화 사탕 ×5', icon: 'candy' },
      { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }
    ]
  }
};
D.ARCADE_GAME_ORDER = ['rush', 'petdoku', 'survival', 'match3', 'suika', 'mole'];
D.ARCADE_MASTER_MAX = 20;

/* 30단계 결정적 난이도 파라미터 */
D.rushStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84: 30 상한 해제 (31+ 무한) */
  const _n30 = Math.min(n, 30); /* v84: 30 초월분은 길이 완만(+4m/층) */
  return {
    n, length: 150 + (_n30 - 1) * 12 + Math.max(0, n - 30) * 4, speed: 10.5 + _n30 * 0.55, gateEvery: Math.max(24, 42 - _n30 * 0.4),
    gateGood: Math.max(0.5, 0.78 - n * 0.006), trapFrom: 5, trapChance: n >= 5 ? Math.min(0.42, 0.12 + (n - 5) * 0.012) : 0,
    movingFrom: 9, enemyRate: 0.9 + n * 0.055, enemyHp: 1 + n * 0.07, boss: n % 5 === 0, bossHp: 18 + n * 3.2,
    startSquad: 3, seed: 1000 + n * 37
  };
};
D.petdokuStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84 */
  const size = n <= 4 ? 4 : n <= 9 ? 5 : n <= 16 ? 6 : n <= 23 ? 7 : 8;
  const par = Math.round(size * 7 + (n % 4) * 3);
  return { n, size, seed: 5000 + n * 131, par, star3: par, star2: Math.round(par * 1.35), star1: Math.round(par * 1.8), maxMistakes: 6 };
};
D.survivalStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84 */
  return {
    n, hpMul: 1 + n * 0.065, spdMul: 1 + n * 0.012, spawnMul: 1 + n * 0.032,
    gimmick: n >= 8 ? 'meteor' : n >= 4 ? 'elite' : 'none', seed: 9000 + n * 53
  };
};
/* v9.3 스위트 팡팡!: 30단계 결정적 난이도 (색 수 · 이동 수 · 목표 · 별 컷) */
D.M3_TYPES = [
  { id: 'cookie',  ko: '쿠키',    hex: '#c98a4b', dark: '#8a5a26', icon: 'choco' },
  { id: 'candy',   ko: '사탕',    hex: '#ff6f91', dark: '#b23a5a', icon: 'candy' },
  { id: 'donut',   ko: '도넛',    hex: '#ffb24a', dark: '#b06f12', icon: 'span' },
  { id: 'cupcake', ko: '컵케이크', hex: '#9b7bff', dark: '#5a3fbf', icon: 'star' },
  { id: 'lolli',   ko: '롤리팝',  hex: '#3fc8ff', dark: '#1a7dab', icon: 'spark' },
  { id: 'macaron', ko: '마카롱',  hex: '#5fd67a', dark: '#238b3e', icon: 'leaf' }
];
D.match3Stage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84 */
  const colors = n <= 3 ? 5 : 6;
  const moves = Math.max(16, 28 - Math.floor((n - 1) * 0.34));
  const targets = [];
  const t0 = (n * 2) % colors; const t1 = (n * 3 + 1) % colors;
  const n0 = 10 + Math.round(n * 1.15) + (n > 12 ? 6 : 0);
  targets.push({ t: t0, need: n0 });
  if (n >= 3) targets.push({ t: t1, need: 8 + Math.round(n * 0.8) });
  if (n >= 9) targets.push({ t: (n + 4) % colors, need: 9 + Math.round(n * 0.7) });
  // 동일 종류 목표는 합산해야 한 번의 매치 판정으로 모두 진행된다.
  const merged = new Map();
  targets.forEach(({t, need}) => merged.set(t, (merged.get(t) || 0) + need));
  targets.splice(0, targets.length, ...Array.from(merged, ([t, need]) => ({t, need})));
  const baseScore = 1600 + n * 320;
  return { n, colors, moves, targets, baseScore, star3: Math.round(baseScore * 1.55), star2: Math.round(baseScore * 1.15), star1: baseScore, seed: 12000 + n * 97 };
};
/* v9.5 펫 수박게임: 30단계 결정적 목표 점수 (별 컷 · 드롭 가능 최대 등급) */
D.suikaStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84 */
  const target = 60 + (n - 1) * 18;
  return { n, target, star2: Math.round(target * 1.25), star3: Math.round(target * 1.5), spawnMax: n <= 1 ? 2 : n <= 3 ? 3 : n <= 8 ? 4 : 5, seed: 15000 + n * 61 };
};
/* v9.5 펫 두더지 팡!: 30단계 결정적 두더지 리듬 (굴 수 · 목표 · 템포) */
D.moleStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84 */
  const holes = n >= 9 ? 12 : 9;
  const target = 100 + (n - 1) * 20;
  return {
    n, holes, cols: 3, rows: holes === 12 ? 4 : 3, duration: 32, target, star2: Math.round(target * 1.35), star3: Math.round(target * 1.7),
    spawnEvery: +(Math.max(0.36, 0.62 - (n - 1) * 0.008)).toFixed(3),
    upTime: +(Math.max(0.85, 1.72 - (n - 1) * 0.026)).toFixed(3),
    telegraph: +(Math.max(0.24, 0.36 - (n - 1) * 0.004)).toFixed(3),
    bombChance: +(Math.min(0.24, 0.08 + (n - 1) * 0.005)).toFixed(3),
    goldChance: 0.10,
    maxUp: 2 + (n >= 5 ? 1 : 0) + (n >= 13 ? 1 : 0) + (n >= 22 ? 1 : 0), /* v10.1(36478): 2~3마리 동시 등장 */
    seed: 18000 + n * 71
  };
};
/* 초기 보드: 매치 0 · 가능한 수 최소 1개 보장. grid[idx] = 타입 인덱스 (평탄 8×8) */
D.MATCH3_N = 6; /* v170(44543): 스위트 팡팡! 보드 8×8 → 6×6 (모바일 세로에서 조각 ~1.5배 큰사이즈) */
D.match3Board = function(stage){
  const st = D.match3Stage(stage); const rng = D._rng(st.seed); const N = D.MATCH3_N || 8; const C = st.colors;
  const g = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    let t, guard = 0;
    do { t = Math.floor(rng() * C); guard++; } while (guard < 60 && ((c >= 2 && g[r * N + c - 1] === t && g[r * N + c - 2] === t) || (r >= 2 && g[(r - 1) * N + c] === t && g[(r - 2) * N + c] === t)));
    g.push(t);
  }
  const canMove = () => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const d of [[0, 1], [1, 0]]) { const r2 = r + d[0], c2 = c + d[1]; if (r2 >= N || c2 >= N) continue; const i = r * N + c, j = r2 * N + c2; const a = g[i], b = g[j]; g[i] = b; g[j] = a; const ok = D.m3HasMatchAt(g, i, N) || D.m3HasMatchAt(g, j, N); g[i] = a; g[j] = b; if (ok) return true; } return false; };
  let tries = 0; while (!canMove() && tries++ < 300) { const i = (rng() * N * N) | 0, j = (rng() * N * N) | 0; const t = g[i]; g[i] = g[j]; g[j] = t; }
  if (!canMove()) { // 최후 안전장치: 3연속 형태를 직접 심어 가능한 수 보장
    g[0] = 0; g[1] = 0; g[N] = 1; g[2] = 1; g[N + 1] = 0;
  }
  return { stage: stage, n: N, colors: C, grid: g };
};
D.m3HasMatchAt = function(grid, idx, N){
  N = N || D.MATCH3_N || 8; const r = (idx / N) | 0, c = idx % N; const t = grid[idx]; if (t == null) return false;
  let h = 1; for (let x = c - 1; x >= 0 && grid[r * N + x] === t; x--) h++; for (let x = c + 1; x < N && grid[r * N + x] === t; x++) h++; if (h >= 3) return true;
  let v = 1; for (let y = r - 1; y >= 0 && grid[y * N + c] === t; y--) v++; for (let y = r + 1; y < N && grid[y * N + c] === t; y++) v++; return v >= 3;
};

/* 펫도쿠 결정적 퍼즐 생성 (Star-Battle / Queens: 행·열·영역 1마리, 대각선 인접 금지) */
D._rng = function(seed){ let s = (seed >>> 0) || 1; return function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
D.petdokuPuzzle = function(stage){
  const st = D.petdokuStage(stage); const n = st.size; const rng = D._rng(st.seed);
  const sol = new Array(n).fill(-1);
  const used = new Array(n).fill(false);
  const ok = (r, c) => { if (used[c]) return false; if (r > 0 && Math.abs(sol[r - 1] - c) <= 1) return false; return true; };
  const solve = (r) => {
    if (r >= n) return true;
    const order = []; for (let c = 0; c < n; c++) order.push(c);
    for (let i = n - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = order[i]; order[i] = order[j]; order[j] = t; }
    for (const c of order) { if (!ok(r, c)) continue; sol[r] = c; used[c] = true; if (solve(r + 1)) return true; used[c] = false; sol[r] = -1; }
    return false;
  };
  let guard = 0; while (!solve(0) && guard++ < 20) { used.fill(false); }
  // 영역: 각 해답 칸을 씨앗으로 연결된 영역 성장 (영역마다 해답 1개 보장)
  const reg = new Array(n * n).fill(-1); const frontier = [];
  for (let r = 0; r < n; r++) { const c = sol[r]; reg[r * n + c] = r; frontier.push([r, c]); }
  const nb = (r, c) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
  let remain = n * n - n; let growGuard = 0;
  while (remain > 0 && growGuard++ < 4000) {
    const idx = (rng() * frontier.length) | 0; const [r, c] = frontier[idx];
    const cand = nb(r, c).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && reg[a * n + b] < 0);
    if (!cand.length) { frontier.splice(idx, 1); continue; }
    const [a, b] = cand[(rng() * cand.length) | 0]; reg[a * n + b] = reg[r * n + c]; frontier.push([a, b]); remain--;
  }
  // 혹시 남았다면 나머지 칸을 인접 영역에서 강제 배정
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (reg[r * n + c] < 0) { for (const [a, b] of nb(r, c)) { if (a >= 0 && b >= 0 && a < n && b < n && reg[a * n + b] >= 0) { reg[r * n + c] = reg[a * n + b]; break; } } }
  const solution = []; for (let r = 0; r < n; r++) solution.push(sol[r]);
  return { n, seed: st.seed, solution, regions: reg, par: st.par };
};

/* ---------------- 던전 (멀티룸 Delaunay+MST) · 보스 보상 ---------------- */
D.DUNGEON = {
  roomCount: 8, bossHp: 240, bossAtk: 6,
  arch: { x: 44, z: -22 },
  biomes: {
    entry: { ko: '고대 입구', color: '#d8c9a6' }, hall: { ko: '기둥 회랑', color: '#b8c4d4' }, shrine: { ko: '빛의 제단', color: '#ffe6a8' },
    treasure: { ko: '보물 방', color: '#ffd45e' }, boss: { ko: '수호자의 방', color: '#ff9a9a' },
    fountain: { ko: '회복의 샘', color: '#5fd0ff' } /* v90: 회복의 샘 방 */
  }
};
D.DUNGEON_WILDS = [
  { key: 'monkey', x: 28, z: 30 }, { key: 'caterpillar', x: 40, z: 38 }, { key: 'lion', x: 44, z: 24 }, { key: 'tiger', x: 36, z: 42 }
];

/* ---------------- VIP 깜짝 손님 미션 ---------------- */
D.VIP_GUESTS = [
  { key: 'panda', name: '미식가 판다', dish: 'golden', need: 2, time: 70, line: '오늘은 황금버거 2접시가 땡기는데… 시간이 없어!' },
  { key: 'fox', name: '까칠 여우', dish: 'spicy', need: 2, time: 70, line: '매운 구이 2접시를 1분 안에 내놔야 해!' },
  { key: 'penguin', name: '달빛 펭귄', dish: 'moon', need: 2, time: 70, line: '달빛 수프 2그릇, 따뜻할 때 빨리!' }
];
D.VIP_PREVIEW = '내일 VIP 손님: 황금버거를 기다리는 미식가 판다가 깜짝 방문할지도 몰라요!';

/* ---------------- FSM 상태 · Kenney Emotes 매핑 ---------------- */
D.FSM_STATES = ['idle', 'walk', 'run', 'attack', 'hurt', 'cheer', 'flee', 'sleep'];
D.EMOTES = { alert: 'exclamation', question: 'question', anger: 'anger', drop: 'drop', sparkle: 'stars', music: 'music', heart: 'heart', sleep: 'sleep', idea: 'idea', happy: 'faceHappy', laugh: 'laugh', cash: 'cash', swirl: 'swirl', cloud: 'cloud', star: 'star' };

/* ---------------- 스토리 (3단계 온보딩) ---------------- */
D.STORY = [
  { id: 'friend', title: '첫 친구', line: '광장 옆의 야생 강아지에게 다가가 간식 주고 첫 친구 만들기 (1/24)', short: '첫 친구 · 야생 펫에게 간식 주기 →', say: '안녕! 나는 큐비. 광장 옆에 야생 강아지가 살아. 다가가서 간식을 주면 첫 친구가 될 거야!' },
  { id: 'battle', title: '첫 결투', line: '결투장에 들어가 브론즈 컵 1승 따기 → 트로피 + 새 펫 해금!', short: '첫 결투 · 결투장 브론즈 컵 우승 →', say: '첫 친구를 만들었어! 이제 결투장에서 브론즈 컵에 도전해 봐. 우승하면 트로피랑 새 친구를 얻을 수 있어!' },
  { id: 'cafe', title: '내 카페 꾸미기', line: '내 카페에 테이블·간식을 놓고 펫을 진화시키기 → 다음 실루엣 6/24 도전!', short: '카페 꾸미기 · 가구 1개 놓기 →', say: '카페가 텅 비었지? 가구를 놓으면 매력도가 올라가고 손님과 팁이 찾아와. 요리를 먹이면 펫이 오라와 함께 진화해!' }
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
    settings: { muted: false, sfx: 0.95, bgm: 0.6, voice: 0.95, graphics: 'mid', camSens: 1.0, autoFollow: true, joyOpacity: 0.34, vibration: true, showRemotePets: true, showBubbles: true },
    hudLayout: { portrait: {}, landscape: {} },
    flags: {},
    /* ---- v9.1 ---- */
    hero: { cls: 'knight', gearLv: 1, lvl: 1, xp: 0, tint: 0 },
    /* ---- v9.2 ---- */
    creatorDone: false,         // 5클래스 캐릭터 선택을 마쳤는지 (새 세이브는 false → 캐릭터 선택창)
    playerName: '',             // v9.3 모험가 닉네임 (빈 값이면 기본 '큐비')
    survivalCls: '',            // v9.3 생존에서 마지막으로 고른 출전 모험가
    petNames: {},               // uid -> 커스텀 이름 (펫 상태·이름 변경)
    hudPrefs: { chipsCollapsed: true, handSwap: false, v95: true },
    gacha: { pulls: 0, lastBest: '' },
    furnitureRot: {}, furniturePos: {},
    market: { resaleRack: [], listings: [], fluctDay: 0, npcBought: 0, listedCount: 0 },
    evoGold: 0,                 // 황금 진화 사탕 (던전 보스 보상)
    arcade: {
      master: { lv: 1, xp: 0 },
      games: {
        rush:     { best: 0, stars: {}, plays: 0, wins: 0, pity: 0, claimed: {} },
        petdoku:  { best: 0, stars: {}, plays: 0, clears: 0, pity: 0, claimed: {} },
        survival: { best: 0, stars: {}, plays: 0, wins: 0, pity: 0, claimed: {} },
        match3:   { best: 0, stars: {}, plays: 0, wins: 0, clears: 0, pity: 0, claimed: {} },
        suika:    { best: 0, stars: {}, plays: 0, wins: 0, clears: 0, pity: 0, claimed: {}, bestScore: 0 },
        mole:     { best: 0, stars: {}, plays: 0, wins: 0, clears: 0, pity: 0, claimed: {}, bestScore: 0 }
      },
      tickets: 0, shards: 0, trophies: 0, blueprints: 0, crowns: 0, rareBoxes: 0, mythicItems: 0, buffTickets: 0,
      totalPlayed: 0, totalWins: 0, hotUntil: 0, hotForce: null,
      survivalGold: 0,
      svUpgrades: { atk: 0, spd: 0, hp: 0, regen: 0, magnet: 0, cd: 0, proj: 0, xp: 0 }
    },
    dungeon: { cleared: 0, bossDefeated: false, rareUnlocked: false, bestTime: 0, floor: 1 }, /* v84: 던전 층(무한) */
    vip: { active: null, served: 0, lastResult: null, lastDay: -1 },
    daily: { day: 1, coinsEarned: 0, petsNew: 0, arcadeWins: 0, arcadePlays: 0, tipsEarned: 0, receiptPending: false, lastReceipt: null, pendingSummary: null }
  };
};

D.game = D.defaultGame();

D.save = function(){
  if (D.saveBlockedReason) return false;
  try {
    const g = D.game;
    g.version = D.SAVE_VERSION;
    localStorage.setItem(D.SAVE_KEY, JSON.stringify(g));
    return true;
  } catch (e) { return false; }
};

/* v181 병렬 3 (#72473): 저장 디바운스 — 게임 중 잦은 D.save()(코인·킬·퀘스트 진행)를 1200ms 하나로 합친다.
   · D.saveDebounced()      : 1200ms 안의 여러 호출을 한 번의 동기 JSON.stringify+setItem 으로
   · D.flushSave()          : 대기 중 저장을 즉시 기록(pagehide · visibilitychange hidden · 삭제 전)
   · D.save() 는 그대로 동기(즉시 저장이 필요한 곳은 기존대로)
   · 반환값: saveDebounced 는 접수 true(이미 예약 중이면 false) — 실패해도 게임 흐름을 막지 않는다 */
D.SAVE_DEBOUNCE_MS = 1200;
var _sdTimer = 0, _sdPending = false, _sdCount = 0, _sdFlushes = 0;
D.saveDebounced = function(){
  if (D.saveBlockedReason) return false;
  _sdPending = true; _sdCount++;
  if (_sdTimer) return true;
  try {
    _sdTimer = setTimeout(function(){ _sdTimer = 0; if (_sdPending) { _sdPending = false; try { D.save(); } catch (e) {} } }, D.SAVE_DEBOUNCE_MS);
  } catch (e) { _sdTimer = 0; return D.save(); }
  if (_sdTimer && typeof _sdTimer.unref === 'function') { try { _sdTimer.unref(); } catch (e) {} }
  return true;
};
D.flushSave = function(){
  if (_sdTimer) { try { clearTimeout(_sdTimer); } catch (e) {} _sdTimer = 0; }
  if (!_sdPending) return true;
  _sdPending = false; _sdFlushes++;
  try { return D.save(); } catch (e) { return false; }
};
try {
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pagehide', function(){ try { D.flushSave(); } catch (e) {} });
    window.addEventListener('beforeunload', function(){ try { D.flushSave(); } catch (e) {} });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function(){ try { if (document.hidden) D.flushSave(); } catch (e) {} });
  }
} catch (e) {}

/* v141: 저장 데이터 내성(호환·손상 복구) 헬퍼
   · JSON 파싱 시 위험 키(__proto__/constructor/prototype) 제거 → Object.assign 프로토타입 오염 차단
   · 손상 원문은 '<SAVE_KEY>-corrupt' 에 백업 후 기본 상태로 복구(최신 버전 저장본만 덮어쓰기 차단)
   · D.defaultGame() 스키마를 기준으로 숫자/불리언/문자열 타입을 정화 → NaN·문자열 경제값 0 */
function safeSaveReviver(k, v){ return (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v; }
function saveNum(v, def){
  if (typeof v === 'number') return Number.isFinite(v) ? v : def;
  if (typeof v === 'string' && v.trim() !== '') { const n = Number(v); if (Number.isFinite(n)) return n; }
  return def;
}
function sanitizeSaveShape(obj, ref){
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || !ref || typeof ref !== 'object') return obj;
  Object.keys(ref).forEach(k => {
    const rv = ref[k];
    if (typeof rv === 'number') obj[k] = saveNum(obj[k], rv);
    else if (typeof rv === 'boolean') { if (typeof obj[k] !== 'boolean') obj[k] = rv; }
    else if (typeof rv === 'string') { if (typeof obj[k] !== 'string') obj[k] = rv; }
    else if (rv && typeof rv === 'object' && !Array.isArray(rv) && obj[k] && typeof obj[k] === 'object' && !Array.isArray(obj[k])) sanitizeSaveShape(obj[k], rv);
  });
  return obj;
}
function sanitizeFurniture(f){
  const fallback = { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 } };
  if (!f || typeof f !== 'object' || Array.isArray(f)) return fallback;
  const out = {};
  Object.keys(f).forEach(id => {
    const e = f[id];
    if (!e || typeof e !== 'object' || Array.isArray(e)) return;
    out[id] = Object.assign({}, e, { n: Math.max(0, Math.floor(saveNum(e.n, 0))), lv: Math.max(1, Math.floor(saveNum(e.lv, 1))) });
  });
  return out;
}
function backupCorruptSave(raw, reason){
  try {
    if (raw == null) return;
    localStorage.setItem(D.SAVE_KEY + '-corrupt', JSON.stringify({ raw: String(raw).slice(0, 262144), at: Date.now(), reason: reason || 'corrupt', saveKey: D.SAVE_KEY }));
  } catch (e) {}
}
/* v37 직전 세이브 키(v36·v35)는 LEGACY_SAVE_KEYS 상수에 빠져 있었다 — 상수는 그대로 두고 로드 탐색에서만 보완 */
D._LEGACY_SAVE_KEYS_EXTRA = ['cube-pet-land-v36-save', 'cube-pet-land-v35-save'];

D.load = function(){
  D.saveBlockedReason = null;
  let raw = null, migrated = false, d;
  const decode = value => {
    const parsed = JSON.parse(value, safeSaveReviver);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
        !['hero', 'captured', 'coins', 'arcade', 'version'].some(k => Object.prototype.hasOwnProperty.call(parsed, k))) {
      const err = new Error('지원하지 않는 저장 형식'); err.saveError = 'shape'; throw err;
    }
    if (Number(parsed.version) > D.SAVE_VERSION) { const err = new Error('더 최신 버전의 저장 데이터'); err.saveError = 'future'; throw err; }
    return parsed;
  };
  const recoverFresh = (rawText, reason) => {
    backupCorruptSave(rawText, reason);
    D.game = D.defaultGame();
    D.ensureStarter();
    return true;
  };
  try {
    const legacyKeys = [].concat(D._LEGACY_SAVE_KEYS_EXTRA || [], D.LEGACY_SAVE_KEYS || []);
    raw = localStorage.getItem(D.SAVE_KEY);
    if (raw !== null) {
      try { d = decode(raw); }
      catch (e) {
        if (e && e.saveError === 'future') throw e;   /* 최신 버전 저장본은 덮어쓰지 않고 자동 저장 중단 */
        /* v141: 손상·빈 객체 → 원문을 백업하고, 살릴 수 있는 구버전 저장본이 있으면 복구한다 */
        backupCorruptSave(raw, (e && e.saveError) || 'json');
        let salvaged = null;
        for (const key of legacyKeys) {
          const legacy = localStorage.getItem(key);
          if (legacy === null) continue;
          try { salvaged = decode(legacy); migrated = true; break; } catch (e2) {}
        }
        if (!salvaged) return recoverFresh(null, 'corrupt');
        d = salvaged;
      }
    } else {
      let unreadable = false, badRaw = null;
      for (const key of legacyKeys) {
        const legacy = localStorage.getItem(key);
        if (legacy === null) continue;
        try { d = decode(legacy); migrated = true; break; }
        catch (e) { unreadable = true; if (badRaw == null && (!e || e.saveError !== 'future')) badRaw = legacy; }
      }
      if (!d) {
        if (unreadable) return recoverFresh(badRaw, 'legacy'); /* 이전 저장본이 깨졌어도 부팅은 계속(원본 키는 보존) */
        return false;
      }
    }
    const base = D.defaultGame();
    Object.keys(base).forEach(k => { if (Object.prototype.hasOwnProperty.call(d, k)) base[k] = d[k]; });
    // 중첩 기본값 보정
    base.settings = Object.assign(D.defaultGame().settings, d.settings || {});
    base.dishes = Object.assign({ golden: 0, spicy: 0, moon: 0 }, d.dishes || {});
    base.trophies = Object.assign({ bronze: false, silver: false, gold: false, master: false }, d.trophies || {});
    base.cupsWon = Object.assign({ bronze: 0, silver: 0, gold: 0, master: 0 }, d.cupsWon || {});
    base.story = Object.assign({ step: 0, done: false, seen: [] }, d.story || {});
    base.furniture = sanitizeFurniture(d.furniture);
    base.furnSlots = d.furnSlots && typeof d.furnSlots === 'object' && !Array.isArray(d.furnSlots) ? d.furnSlots : {};
    base.hudLayout = Object.assign({ portrait: {}, landscape: {} }, d.hudLayout && typeof d.hudLayout === 'object' && !Array.isArray(d.hudLayout) ? d.hudLayout : {});
    base.grants = Object.assign({ charm: {} }, d.grants && typeof d.grants === 'object' && !Array.isArray(d.grants) ? d.grants : {});
    if (!base.grants.charm || typeof base.grants.charm !== 'object' || Array.isArray(base.grants.charm)) base.grants.charm = {};
    base.captured = Array.isArray(d.captured) ? d.captured.filter(c => c && typeof c === 'object' && !Array.isArray(c) && D.PETS[c.key]).map(c => Object.assign({}, c)) : [];
    // uid 정규화: 0/NaN/중복 제거 후 nextUid 재계산 (v141)
    const usedUid = new Set(); let maxUid = 0;
    base.captured.forEach(c => { const u = Math.floor(saveNum(c.uid, 0)); if (u >= 1 && !usedUid.has(u)) { c.uid = u; usedUid.add(u); if (u > maxUid) maxUid = u; } else c.uid = 0; });
    base.nextUid = Math.max(1, Math.floor(saveNum(d.nextUid, 0)), maxUid + 1);
    base.captured.forEach(c => { if (!c.uid) { c.uid = base.nextUid++; usedUid.add(c.uid); } });
    base.captured.forEach(c => { c.lvl = Math.round(D.clamp(saveNum(c.lvl, 1), 1, 30)); c.xp = Math.max(0, saveNum(c.xp, 0)); if (typeof c.color !== 'string') c.color = 'basic'; if (typeof c.aura !== 'string' || !D.AURA[c.aura]) c.aura = 'none'; });
    base.party = Array.isArray(d.party) ? Array.from(new Set(d.party)).filter(id => base.captured.some(c => c.uid === id)).slice(0, 3) : [];
    base.streak = Math.max(0, saveNum(d.streak, 0)); base.bestStreak = Math.max(base.streak, saveNum(d.bestStreak, 0));
    // v9.1 새 하위 구조 안전 병합
    const da = D.defaultGame().arcade;
    base.arcade = Object.assign({}, da, d.arcade && typeof d.arcade === 'object' && !Array.isArray(d.arcade) ? d.arcade : {});
    base.arcade.master = Object.assign({ lv: 1, xp: 0 }, (d.arcade && d.arcade.master && typeof d.arcade.master === 'object') || {});
    base.arcade.games = {};
    D.ARCADE_GAME_ORDER.forEach(g => {
      const dgRaw = ((d.arcade && d.arcade.games) || {})[g];
      const dg = dgRaw && typeof dgRaw === 'object' && !Array.isArray(dgRaw) ? dgRaw : {};
      base.arcade.games[g] = Object.assign({}, da.games[g], dg);
      base.arcade.games[g].stars = Object.assign({}, dg.stars && typeof dg.stars === 'object' ? dg.stars : {});
      base.arcade.games[g].claimed = Object.assign({}, dg.claimed && typeof dg.claimed === 'object' ? dg.claimed : {});
    });
    base.hero = Object.assign({ cls: 'knight', gearLv: 1, lvl: 1, xp: 0, tint: 0 }, d.hero && typeof d.hero === 'object' && !Array.isArray(d.hero) ? d.hero : {});
    base.petNames = Object.assign({}, d.petNames && typeof d.petNames === 'object' && !Array.isArray(d.petNames) ? d.petNames : {});
    base.creatorDone = !!d.creatorDone;
    base.playerName = D.cleanPlayerName(typeof d.playerName === 'string' ? d.playerName : '', true);
    base.hudPrefs = Object.assign({ chipsCollapsed: false, handSwap: false }, d.hudPrefs && typeof d.hudPrefs === 'object' && !Array.isArray(d.hudPrefs) ? d.hudPrefs : {});
    // v9.5: 구 세이브도 정보 칩을 기본 접힘으로 (성채 관문·전경이 HUD에 가리지 않게). 한 번만 적용 후 사용자 선택은 유지
    if (!base.hudPrefs.v95) { base.hudPrefs.chipsCollapsed = true; base.hudPrefs.v95 = true; }
    base.gacha = Object.assign({ pulls: 0, lastBest: '' }, d.gacha && typeof d.gacha === 'object' && !Array.isArray(d.gacha) ? d.gacha : {});
    base.furnitureRot = Object.assign({}, d.furnitureRot && typeof d.furnitureRot === 'object' && !Array.isArray(d.furnitureRot) ? d.furnitureRot : {});
    base.furniturePos = Object.assign({}, d.furniturePos && typeof d.furniturePos === 'object' && !Array.isArray(d.furniturePos) ? d.furniturePos : {});
    base.market = Object.assign({ resaleRack: [], listings: [], fluctDay: 0, npcBought: 0, listedCount: 0 }, d.market && typeof d.market === 'object' && !Array.isArray(d.market) ? d.market : {});
    base.arcade.svUpgrades = Object.assign({ atk: 0, spd: 0, hp: 0, regen: 0, magnet: 0, cd: 0, proj: 0, xp: 0 }, (d.arcade && d.arcade.svUpgrades && typeof d.arcade.svUpgrades === 'object') || {});
    base.arcade.survivalGold = saveNum(d.arcade && d.arcade.survivalGold, 0);
    if (typeof base.hero.cls !== 'string' || !Object.prototype.hasOwnProperty.call(D.HERO_CLASSES || {knight:1,barbarian:1,mage:1,rogue:1,ranger:1}, base.hero.cls)) base.hero.cls = 'knight';
    base.dungeon = Object.assign(D.defaultGame().dungeon, d.dungeon && typeof d.dungeon === 'object' && !Array.isArray(d.dungeon) ? d.dungeon : {});
    base.vip = Object.assign(D.defaultGame().vip, d.vip && typeof d.vip === 'object' && !Array.isArray(d.vip) ? d.vip : {});
    base.daily = Object.assign(D.defaultGame().daily, d.daily && typeof d.daily === 'object' && !Array.isArray(d.daily) ? d.daily : {});
    base.evoGold = Math.max(0, saveNum(d.evoGold, 0));
    /* v141: defaultGame 스키마 기준 전수 타입 정화 — 손상된 문자열/객체가 NaN·문자열 연결로 번지지 않게 */
    sanitizeSaveShape(base, D.defaultGame());
    base.time = Math.max(0, Math.min(1, saveNum(base.time, 0.30)));
    base.furniture = sanitizeFurniture(base.furniture);
    base.version = D.SAVE_VERSION;
    D.game = base;
    D.ensureStarter();
    if (migrated) D.save(); // 이전 원본 키는 자동 삭제하지 않는다.
    return true;
  } catch (e) {
    D.saveBlockedReason = '저장 데이터를 읽을 수 없습니다. 기존 저장본을 보호하기 위해 자동 저장을 중단했습니다.';
    console.error('[CPL save recovery]', e);
    return false;
  }
};

D.reset = function(){
  D.saveBlockedReason = null;
  try {
    localStorage.removeItem(D.SAVE_KEY);
    localStorage.removeItem(D.SAVE_KEY + '-corrupt');
    (D._LEGACY_SAVE_KEYS_EXTRA || []).forEach(k => localStorage.removeItem(k));
    D.LEGACY_SAVE_KEYS.forEach(k => localStorage.removeItem(k));
    localStorage.removeItem('cube-pet-land-v24-hud-portrait'); localStorage.removeItem('cube-pet-land-v24-hud-landscape');
    localStorage.removeItem('cube-pet-land-v23-hud-portrait'); localStorage.removeItem('cube-pet-land-v23-hud-landscape');
    localStorage.removeItem('cube-pet-land-v22-hud-portrait'); localStorage.removeItem('cube-pet-land-v22-hud-landscape');
    localStorage.removeItem('cube-pet-land-v19-hud-portrait'); localStorage.removeItem('cube-pet-land-v19-hud-landscape');
    localStorage.removeItem('cube-pet-land-v20-hud-portrait'); localStorage.removeItem('cube-pet-land-v20-hud-landscape');
    localStorage.removeItem('cube-pet-land-v21-hud-portrait'); localStorage.removeItem('cube-pet-land-v21-hud-landscape');
  } catch (e) {}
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
  D.trackDaily('petsNew', 1);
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

D.useTreat = function(uid, golden){
  const g = D.game; const ent = D.petByUid(uid);
  if (!ent) return { ok: false };
  const useGold = !!golden && g.evoGold > 0;
  if (!useGold && g.treats <= 0) return { ok: false };
  if (ent.lvl >= 30) return { ok: false, reason: 'max' };
  const prevTier = D.petTierOf(ent.lvl); const prevSig = D.signatureOf(ent).unlocked; const prevAura = D.AURA[ent.aura || 'none'].tier;
  if (useGold) { g.evoGold -= 1; ent.aura = 'gold'; } else g.treats -= 1;
  ent.lvl += 1; ent.xp = 0; D.save();
  const sig = D.signatureOf(ent);
  return { ok: true, golden: useGold, lvl: ent.lvl, evo: { auraUp: useGold && prevAura < 3, aura: useGold ? 'gold' : null, lvTierUp: D.petTierOf(ent.lvl) > prevTier, tier: D.petTierOf(ent.lvl), moveUnlocked: !prevSig && sig.unlocked, moveName: sig.name } };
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
D.furnLocked = function(id){ const f = D.FURN_BY_ID[id]; if (!f) return false; if (f.limited === 'petdoku') return !(D.game.arcade && D.game.arcade.blueprints > 0 && D.game.furniture[id]); if (f.limited === 'match3') return !(D.game.furniture && D.game.furniture[id] && (D.game.furniture[id].n || 0) > 0); return !!(f && f.lockedCodex && D.codexCount() < f.lockedCodex); };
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
  D.trackDaily('coinsSpent', cost);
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

/* ---------------- v9.2: 펫 이름 · 모험가 레벨/XP · 뽑기 상태 ---------------- */
D.petName = function(ent){
  if (!ent) return '';
  const nm = D.game.petNames && D.game.petNames[ent.uid];
  return (nm && String(nm).trim()) ? String(nm).trim() : (D.PETS[ent.key] ? D.PETS[ent.key].ko : '');
};
D.renamePet = function(uid, name){
  const ent = D.petByUid(uid); if (!ent) return { ok: false };
  const nm = String(name || '').trim().slice(0, 12);
  D.game.petNames = D.game.petNames || {};
  if (!nm || nm === D.PETS[ent.key].ko) delete D.game.petNames[uid]; else D.game.petNames[uid] = nm;
  D.save();
  return { ok: true, name: D.petName(ent) };
};
D.heroXpNeed = function(lvl){ return 50 + ((lvl || 1) - 1) * 35; };
D.addHeroXp = function(n){
  const h = D.game.hero || (D.game.hero = { cls: 'knight', gearLv: 1, lvl: 1, xp: 0, tint: 0 });
  h.lvl = Math.max(1, h.lvl || 1); h.xp = Math.max(0, h.xp || 0) + Math.max(0, n || 0);
  let ups = 0;
  while (h.xp >= D.heroXpNeed(h.lvl)) { h.xp -= D.heroXpNeed(h.lvl); h.lvl++; ups++; }
  if (n) D.save();
  return { lvl: h.lvl, xp: h.xp, ups };
};

/* ================================================================ v9.1 오락실 · 일일정산 · VIP · 던전 규칙 */
D.trackDaily = function(k, v){
  const d = D.game.daily || (D.game.daily = D.defaultGame().daily);
  if (k === 'coinsSpent') { d.coinsSpent = (d.coinsSpent || 0) + (v || 0); return; }
  d[k] = (d[k] || 0) + (v || 0);
};
D.dailySummary = function(){
  const d = D.game.daily;
  return { day: d.day, coinsEarned: d.coinsEarned || 0, petsNew: d.petsNew || 0, arcadeWins: d.arcadeWins || 0, arcadePlays: d.arcadePlays || 0, tipsEarned: d.tipsEarned || 0, vipServed: D.game.vip.served || 0, nextVip: D.VIP_PREVIEW };
};
D.onNewDay = function(){
  const g = D.game; const summary = D.dailySummary();
  summary.receiptAt = Date.now();
  g.daily.pendingSummary = summary; g.daily.receiptPending = true;
  g.daily.lastReceipt = summary;
  g.daily.day = (g.daily.day || 1) + 1;
  g.daily.coinsEarned = 0; g.daily.petsNew = 0; g.daily.arcadeWins = 0; g.daily.arcadePlays = 0; g.daily.tipsEarned = 0; g.daily.coinsSpent = 0;
  D.save();
  return summary;
};

/* v9.3 닉네임: 정리 · 기본값 · 중복 시 자동 번호(큐비 → 큐비2 → 큐비3 …) */
D.cleanPlayerName = function(raw, allowEmpty){
  let s = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>"'`\\]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length > D.PLAYER_NAME_MAX) s = s.slice(0, D.PLAYER_NAME_MAX).trim();
  if (!s && !allowEmpty) s = D.DEFAULT_PLAYER_NAME;
  return s;
};
D.playerName = function(){ const g = D.game; return D.cleanPlayerName(g && g.playerName, false); };
D.setPlayerName = function(raw){
  const g = D.game; const nm = D.cleanPlayerName(raw, false); g.playerName = nm; D.save();
  return { ok: true, name: nm };
};
/* 같은 방(PeerJS)에 같은 닉네임이 있으면 큐비 → 큐비2 → 큐비3 … 으로 자동 구분 */
D.ensureUniqueName = function(name, peerNames){
  const base = D.cleanPlayerName(name, false);
  const used = new Set((peerNames || []).map(n => String(n == null ? '' : n).trim().toLowerCase()).filter(Boolean));
  if (!used.has(base.toLowerCase())) return base;
  const stem = base.replace(/\d+$/, '') || base;
  for (let i = 2; i < 1000; i++) { const cand = stem + i; if (!used.has(cand.toLowerCase())) return cand; }
  return stem + Date.now().toString().slice(-3);
};
D.arcadeGame = function(id){ return D.game.arcade.games[id]; };
D.arcadeCounter = function(id){
  const g = D.arcadeGame(id); const def = D.ARCADE_GAMES[id];
  return g[def.counterKey] || 0;
};
D.arcadeHotInfo = function(){
  const now = Date.now(); const g = D.game.arcade;
  if (g.hotForce === true || g.hotForce === false) return { active: g.hotForce, forced: true, mult: g.hotForce ? 2 : 1, nextIn: 0, endsIn: 600 };
  const period = 30 * 60 * 1000; const t = now % period; const hotLen = 8 * 60 * 1000;
  const active = t < hotLen;
  return { active, mult: active ? 2 : 1, endsIn: Math.ceil((active ? hotLen - t : 0) / 1000), nextIn: Math.ceil((active ? 0 : period - t) / 1000) };
};
D.arcadeMasterNeed = function(lv){ return 60 + (lv - 1) * 42; };
D.arcadeMasterBonus = function(){ const lv = D.game.arcade.master.lv || 1; return 1 + (lv - 1) * 0.04; };
D.addArcadeMasterXp = function(n){
  const m = D.game.arcade.master; m.xp += Math.max(0, Math.round(n)); let ups = 0;
  while (m.lv < D.ARCADE_MASTER_MAX && m.xp >= D.arcadeMasterNeed(m.lv)) { m.xp -= D.arcadeMasterNeed(m.lv); m.lv++; ups++; }
  return { lv: m.lv, xp: m.xp, need: D.arcadeMasterNeed(m.lv), ups };
};
/* 오락실 보상 지급 (확률/확정) */
D._grantNotOwned = function(rarities, fallback){
  const g = D.game; const pool = D.PET_KEYS.filter(k => rarities.includes(D.PETS[k].rarity) && !D.hasPet(k));
  if (pool.length) { const k = pool[(Math.random() * pool.length) | 0]; const e = D.grantPet(k); return { pet: k, ent: e }; }
  if (fallback === 'gold') { g.evoGold += 1; return { pet: null, extra: 'gold' }; }
  g.treats += 3; return { pet: null, extra: 'treats' };
};
D.grantPity = function(gameId, idx, reward){
  const g = D.game; const a = g.arcade; const out = { id: reward.id, label: reward.label, extra: [] };
  if (gameId === 'rush') {
    if (idx === 0) { g.treats += 5; out.extra.push('진화 사탕 +5'); }
    else if (idx === 1) { a.trophies += 1; out.extra.push('황금 트로피 +1'); }
    else { const r = D._grantNotOwned(['legendary'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '전설 펫 「' + D.PETS[r.pet].ko + '」 확정!' : (r.extra === 'gold' ? '황금 진화 사탕 +1' : '진화 사탕 +3')); }
  } else if (gameId === 'petdoku') {
    if (idx === 0) { a.blueprints += 1; if (!g.furniture.sweet) g.furniture.sweet = { n: 1, lv: 1 }; else g.furniture.sweet.n = 1; const sl = D.freeSlot('sweet'); if (sl && !Object.values(g.furnSlots).includes('sweet')) g.furnSlots[sl] = 'sweet'; out.extra.push('한정 카페 가구 「벨벳 티소파」 획득!'); }
    else if (idx === 1) { a.tickets += 5; out.extra.push('뽑기권 ×5'); }
    else { a.crowns += 1; const r = D._grantNotOwned(['mythic'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '왕관 · 신화 스킨 「' + D.PETS[r.pet].ko + '」 확정!' : '왕관 + 황금 진화 사탕 +1'); }
  } else if (gameId === 'match3') {
    if (idx === 0) { if (!g.furniture.treatstand) g.furniture.treatstand = { n: 1, lv: 1 }; else g.furniture.treatstand.n = 1; const sl = D.freeSlot('treatstand'); if (sl && !Object.values(g.furnSlots).includes('treatstand')) g.furnSlots[sl] = 'treatstand'; out.extra.push('한정 카페 가구 「펫 디저트 진열대」 획득!'); }
    else if (idx === 1) { g.treats += 5; out.extra.push('진화 사탕 ×5'); }
    else { a.mythicItems += 1; const r = D._grantNotOwned(['mythic'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '신화 팡팡 펫 「' + D.PETS[r.pet].ko + '」 확정!' : '황금 진화 사탕 +1'); }
  } else if (gameId === 'suika') {
    if (idx === 0) { if (!g.furniture.melonpot) g.furniture.melonpot = { n: 1, lv: 1 }; else g.furniture.melonpot.n = 1; const sl = D.freeSlot('melonpot'); if (sl && !Object.values(g.furnSlots).includes('melonpot')) g.furnSlots[sl] = 'melonpot'; out.extra.push('한정 카페 가구 「수박 화분」 획득!'); }
    else if (idx === 1) { g.treats += 5; out.extra.push('진화 사탕 ×5'); }
    else { a.mythicItems += 1; const r = D._grantNotOwned(['mythic'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '신화 팡팡 펫 「' + D.PETS[r.pet].ko + '」 확정!' : '황금 진화 사탕 +1'); }
  } else if (gameId === 'mole') {
    if (idx === 0) { if (!g.furniture.molehill) g.furniture.molehill = { n: 1, lv: 1 }; else g.furniture.molehill.n = 1; const sl = D.freeSlot('molehill'); if (sl && !Object.values(g.furnSlots).includes('molehill')) g.furnSlots[sl] = 'molehill'; out.extra.push('한정 카페 가구 「두더지 굴 쿠션」 획득!'); }
    else if (idx === 1) { g.treats += 5; out.extra.push('진화 사탕 ×5'); }
    else { a.mythicItems += 1; const r = D._grantNotOwned(['mythic'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '신화 팡팡 펫 「' + D.PETS[r.pet].ko + '」 확정!' : '황금 진화 사탕 +1'); }
  } else if (D.NEW_GAME_DEFS && D.NEW_GAME_DEFS[gameId]) {
    if (idx === 0) { g.treats += 5; out.extra.push('진화 사탕 +5'); }
    else if (idx === 1) { g.shop = g.shop || D.v96DefaultShop(); g.shop.tickets = (g.shop.tickets || 0) + 10; out.extra.push('오락실 티켓 +10'); }
    else { const r = D._grantNotOwned(['mythic'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '신화 팡팡 펫 「' + D.PETS[r.pet].ko + '」 확정!' : '황금 진화 사탕 +1'); }
  } else {
    if (idx === 0) { a.rareBoxes += 1; g.snacks += 3; g.treats += 1; out.extra.push('희귀 간식 상자 (간식 +3 · 진화 사탕 +1)'); }
    else if (idx === 1) { a.shards += 1; out.extra.push('전설 오라 조각 +1'); }
    else { a.mythicItems += 1; const r = D._grantNotOwned(['mythic', 'legendary'], 'gold'); out.pet = r.pet; out.extra.push(r.pet ? '신화 팡팡 펫/무기 「' + D.PETS[r.pet].ko + '」 확정!' : '황금 진화 사탕 +1'); }
  }
  return out;
};
/* 오락실 결과 정산: 보상 · 마스터 XP · 누적 천장 */
D.arcadeResult = function(gameId, res){
  res = res || {};
  const g = D.game; const a = g.arcade; const def = D.ARCADE_GAMES[gameId]; const ag = a.games[gameId]; if (!def || !ag) return null;
  const stage = Math.max(1, Math.round(res.stage || 1)); /* v84: 30 상한 해제 — 31+ 무한 연속 */ const rwStage = stage <= 30 ? stage : 30 + Math.floor((stage - 30) * 0.5); /* v84: 30 이후 보상은 완만 스케일 */ const stars = D.clamp(res.stars || (res.win ? 1 : 0), 0, 3);
  const hot = D.arcadeHotInfo(); const hotMult = hot.mult;
  const masterMult = D.arcadeMasterBonus();
  let coins = Math.round((res.coins != null ? res.coins : (20 + rwStage * 6)) * hotMult * masterMult);
  const xp = Math.round((res.xp != null ? res.xp : (16 + rwStage * 3)) * (res.win ? 1 : 0.5));
  let grants = []; let pity = null; let pet = null;
  ag.plays = (ag.plays || 0) + 1; a.totalPlayed = (a.totalPlayed || 0) + 1; D.trackDaily('arcadePlays', 1);
  /* v116(감사 2 #2): rush·survival·match3·tileking 등 전 게임 bestScore 공통 저장 — 통합 랭킹 반영 */
  if (res.score != null) ag.bestScore = Math.max(ag.bestScore || 0, Math.round(+res.score || 0));
  const counterInc = (gameId === 'survival') ? 1 : (res.win ? 1 : 0);
  if (res.win) {
    a.totalWins = (a.totalWins || 0) + 1; D.trackDaily('arcadeWins', 1);
    ag.wins = (ag.wins || 0) + 1;
    ag.best = Math.max(ag.best || 0, stage);
    if (stars > (ag.stars[stage] || 0)) ag.stars[stage] = stars;
    if (def.counterKey === 'clears') ag.clears = (ag.clears || 0) + 1;
    if (gameId === 'petdoku') { a.tickets += 1; }
    if (gameId === 'match3') {
      const tr = 1 + (stars >= 2 ? 1 : 0) + (stars >= 3 ? 2 : 0) + (stage % 10 === 0 ? 2 : 0);
      g.treats += tr; grants.push({ id: 'm3treat', label: '진화 사탕 +' + tr });
      // 5 · 15 · 25단계 첫 클리어: 한정 카페 가구 「펫 디저트 진열대」
      if ([5, 15, 25].includes(stage) && !(g.furniture.treatstand && g.furniture.treatstand.n > 0)) {
        g.furniture.treatstand = { n: 1, lv: 1 }; const sl = D.freeSlot('treatstand'); if (sl && !Object.values(g.furnSlots).includes('treatstand')) g.furnSlots[sl] = 'treatstand';
        grants.push({ id: 'pshop', label: '한정 카페 가구 「펫 디저트 진열대」 획득!' });
      }
    }
    if (gameId === 'suika') {
      const tr = 1 + (stars >= 2 ? 1 : 0) + (stars >= 3 ? 2 : 0) + (stage % 10 === 0 ? 2 : 0);
      g.treats += tr; grants.push({ id: 'sktreat', label: '진화 사탕 +' + tr });
      if (Math.round(res.score || 0) > (ag.bestScore || 0)) ag.bestScore = Math.round(res.score || 0);
      if ([5, 15, 25].includes(stage) && !(g.furniture.melonpot && g.furniture.melonpot.n > 0)) {
        g.furniture.melonpot = { n: 1, lv: 1 }; const sl = D.freeSlot('melonpot'); if (sl && !Object.values(g.furnSlots).includes('melonpot')) g.furnSlots[sl] = 'melonpot';
        grants.push({ id: 'pshop', label: '한정 카페 가구 「수박 화분」 획득!' });
      }
    }
    if (gameId === 'mole') {
      const tr = 1 + (stars >= 2 ? 1 : 0) + (stars >= 3 ? 2 : 0) + (stage % 10 === 0 ? 2 : 0);
      g.treats += tr; grants.push({ id: 'mltreat', label: '진화 사탕 +' + tr });
      if (Math.round(res.score || 0) > (ag.bestScore || 0)) ag.bestScore = Math.round(res.score || 0);
      if ([5, 15, 25].includes(stage) && !(g.furniture.molehill && g.furniture.molehill.n > 0)) {
        g.furniture.molehill = { n: 1, lv: 1 }; const sl = D.freeSlot('molehill'); if (sl && !Object.values(g.furnSlots).includes('molehill')) g.furnSlots[sl] = 'molehill';
        grants.push({ id: 'pshop', label: '한정 카페 가구 「두더지 굴 쿠션」 획득!' });
      }
    }
    if (gameId === 'rush' && stars >= 3) a.buffTickets += 1;
    // 게임별 인터록 보상
    if (gameId === 'survival') { coins += 20 + rwStage * 5; const rr = D._grantNotOwned(['rare'], 'treats'); if (rr.pet) pet = rr.pet; else if (rr.extra === 'treats') grants.push('진화 사탕 +3'); }
  }
  if (counterInc) {
    ag.pity = (ag.pity || 0) + 1;
    def.pity.forEach((th, i) => {
      const rw = def.pityRewards[i];
      if (ag.pity >= th && !ag.claimed[rw.id]) {
        ag.claimed[rw.id] = true;
        const gr = D.grantPity(gameId, i, rw); if (gr.pet) pet = gr.pet;
        grants.push(gr);
      }
    });

  }
  g.coins += coins; D.trackDaily('coinsEarned', coins);
  const mx = D.addArcadeMasterXp(xp);
  const nextTh = def.pity.find((th, i) => !ag.claimed[def.pityRewards[i].id]) || null;
  pity = { value: ag.pity || 0, thresholds: def.pity, claimed: Object.assign({}, ag.claimed), next: nextTh, rewards: def.pityRewards.map(r => r.label) };
  D.save();
  return {
    gameId, win: !!res.win, stage, stars, coins, hotMult, masterMult, xp, master: mx,
    maxCombo: res.maxCombo || 0, score: res.score || 0, pet, grants, pity, treats: g.treats,
    bonus: res.bonus || null, bonusStage: !!res.bonusStage, bonusCoins: res.bonusCoins || 0, /* v89: 타일킹 5의 배수 보너스 판 배지 */
    tickets: a.tickets, buffTickets: a.buffTickets, evoGold: g.evoGold
  };
};
D.useTicket = function(){
  const g = D.game; if ((g.arcade.tickets || 0) <= 0) return { ok: false };
  g.arcade.tickets -= 1; const ids = D.DISH_ORDER; const id = ids[(Math.random() * ids.length) | 0];
  g.dishes[id] = (g.dishes[id] || 0) + 1; D.save(); return { ok: true, dish: id };
};

/* VIP 손님 미션 */
D.vipPreviewGuest = function(){ const day = D.game.daily.day || 1; return D.VIP_GUESTS[(day + D.game.vip.served) % D.VIP_GUESTS.length]; };
D.vipStart = function(idx){
  const g = D.game; if (g.vip.active) return g.vip.active;
  const gu = D.VIP_GUESTS[idx != null ? idx : ((g.vip.served || 0) % D.VIP_GUESTS.length)];
  g.vip.active = { guest: gu.key, name: gu.name, dish: gu.dish, need: gu.need, served: 0, time: gu.time, line: gu.line };
  D.save(); return g.vip.active;
};
D.vipTick = function(dt){
  const g = D.game; const v = g.vip.active; if (!v) return null;
  v.time -= dt;
  if (v.time <= 0) { g.vip.active = null; g.vip.lastResult = { success: false, name: v.name, served: v.served, need: v.need }; D.save(); return { expired: true }; }
  return null;
};
D.vipServe = function(dishId){
  const g = D.game; const v = g.vip.active; if (!v) return { ok: false, reason: 'none' };
  if (v.dish !== dishId) return { ok: false, reason: 'dish', need: v.dish };
  if ((g.dishes[dishId] || 0) <= 0) return { ok: false, reason: 'empty' };
  g.dishes[dishId] -= 1; v.served += 1;
  let done = null;
  if (v.served >= v.need) {
    const coins = 160 + (g.daily.day || 1) * 12; const treats = 3; g.coins += coins; g.treats += treats; D.trackDaily('coinsEarned', coins);
    const r = D._grantNotOwned(['rare', 'legendary'], 'gold');
    g.vip.served = (g.vip.served || 0) + 1;
    done = { success: true, name: v.name, guest: v.guest, coins, treats, pet: r.pet || null, extra: r.extra || null };
    g.vip.lastResult = done; g.vip.active = null;
    D.save(); return { ok: true, done };
  }
  D.save(); return { ok: true, served: v.served, need: v.need, time: v.time };
};

/* 던전 보스 격파 보상 */
D.dungeonBossReward = function(floor){ /* v84: 층(floor) 스케일 보상 — 다음 층으로 무한 연속 */
  const g = D.game; const d = g.dungeon; const first = !d.bossDefeated;
  const fl = Math.max(1, Math.round(floor || d.floor || 1));
  d.cleared = (d.cleared || 0) + 1; d.bossDefeated = true; d.rareUnlocked = true; d.floor = Math.max(d.floor || 1, fl);
  const coins = (first ? 400 : 120) + (fl - 1) * 40; g.coins += coins; D.trackDaily('coinsEarned', coins);
  const gold = (first ? 2 : 1) + Math.floor((fl - 1) / 2); g.evoGold += gold; const treats = (first ? 3 : 1) + (fl - 1); g.treats += treats;
  let pet = null;
  if (first) { const r = D._grantNotOwned(['rare'], 'gold'); if (r.pet) pet = r.pet; }
  D.save();
  return { first, floor: fl, nextFloor: fl + 1, coins, evoGold: gold, treats, pet, rareUnlocked: true };
};
D.dungeonWilds = function(){ return D.game.dungeon.rareUnlocked ? D.DUNGEON_WILDS.slice() : []; };

})(window.CPL);
