/* 🏡 보물 쿡! v6 — 라이프 데이터 · 통일 SVG 아이콘 · 제작/요리/농사/집/꾸미기/낚시/장비 */
window.V6Life = (function(){
  'use strict';
  /* ---------- 통일 커스텀 SVG 아이콘 (24x24, stroke 기반) ---------- */
  const P = {
    sword: '<path d="M19 4l1 1-9 11-3 2 2-3z" fill="currentColor" fill-opacity=".22"/><path d="M7 16l-2 3 3-1"/><path d="M13 10l2 2"/>',
    sword2: '<path d="M20 3l1 1-10 13-3.5 2 2-3.5z" fill="currentColor" fill-opacity=".22"/><path d="M5 17l-2 3"/><path d="M11 11l3 3"/><path d="M15 6l3 3"/>',
    axe: '<path d="M5 20l11-13" stroke-width="2.2"/><path d="M12 5c4-2 7 0 7 4-3 0-5 2-7 4-2-2-3-5 0-8z" fill="currentColor" fill-opacity=".25"/>',
    axe2: '<path d="M4 21L17 5" stroke-width="2.4"/><path d="M11 4c5-2 9 1 9 6-4 0-6 2-9 5-3-3-3-8 0-11z" fill="currentColor" fill-opacity=".25"/><path d="M9 9c-2 0-4 1-5 3 2 0 4 0 5-1"/>',
    staff: '<path d="M5 20L15 8" stroke-width="2.2"/><circle cx="17.5" cy="5.5" r="3.2" fill="currentColor" fill-opacity=".3"/><path d="M17.5 1.2v1.2M21.8 5.5h-1.2"/>',
    dagger: '<path d="M7 17L18 6l1.5-.5-.5 1.5L8 18z" fill="currentColor" fill-opacity=".25"/><path d="M6 15l4 4" stroke-width="2.2"/>',
    legend: '<path d="M12 2l2.2 5 5.3.5-4 3.6 1.2 5.2L12 13.7 7.3 16.3l1.2-5.2-4-3.6L9.8 7z" fill="currentColor" fill-opacity=".3"/><path d="M12 21v-4M9 21h6"/>',
    shield: '<path d="M12 3l7 2.5v5.5c0 4.5-3 7.6-7 9.5-4-1.9-7-5-7-9.5V5.5z" fill="currentColor" fill-opacity=".22"/><path d="M12 7v8M8.5 10.5h7"/>',
    hat: '<path d="M4 17c2-2 5-2.5 8-2.5s6 .5 8 2.5c-3 1-5 1.2-8 1.2S7 18 4 17z" fill="currentColor" fill-opacity=".25"/><path d="M7 15.5c0-4 1.5-8 5-8s5 4 5 8"/>',
    crown: '<path d="M4 18h16l1.5-10-5 3.5L12 5 7.5 11.5 2.5 8z" fill="currentColor" fill-opacity=".35"/><path d="M4 20.5h16"/><circle cx="12" cy="13" r="1.2" fill="currentColor"/>',
    cape: '<path d="M8 4c2.5-1 5.5-1 8 0l3 15c-2.5-1.5-4.5-2-7-2s-4.5.5-7 2z" fill="currentColor" fill-opacity=".25"/><path d="M9 4c1-1.5 5-1.5 6 0"/>',
    potion: '<path d="M10 3h4M11 3v5l-4.5 7a3.5 3.5 0 003 5.3h5a3.5 3.5 0 003-5.3L13 8V3"/><path d="M8.5 14h7" stroke-width="1.6"/>',
    orb: '<circle cx="12" cy="12" r="8" fill="currentColor" fill-opacity=".2"/><path d="M5.5 10c4 1.5 9 1.5 13 0"/><circle cx="12" cy="12" r="2.2"/>',
    orbGreat: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".25"/><path d="M5 11c4 1.5 10 1.5 14 0"/><path d="M12 3.5v17"/><path d="M8 16l4 3 4-3" stroke-width="1.4"/>',
    stone: '<path d="M12 3l7 4v9l-7 5-7-5V7z" fill="currentColor" fill-opacity=".25"/><path d="M5 7l7 4 7-4M12 11v10"/>',
    charm: '<path d="M12 3c3 3 5 4.5 5 8a5 5 0 01-10 0c0-3.5 2-5 5-8z" fill="currentColor" fill-opacity=".25"/><path d="M12 21v-4"/>',
    snack: '<path d="M7 9c0-3 2-5 5-5s5 2 5 5c1.5 1.5 1.5 4 0 6-1 3-3 4-5 4s-4-1-5-4c-1.5-2-1.5-4.5 0-6z" fill="currentColor" fill-opacity=".22"/><path d="M10 2.5l1 1.5M14 2.5l-1 1.5"/>',
    seed: '<path d="M12 21c-4-3-6-6-6-10a6 6 0 0112 0c0 4-2 7-6 10z" fill="currentColor" fill-opacity=".2"/><path d="M12 12v5"/>',
    carrot: '<path d="M5 19l8-8 2 2-8 8z" fill="currentColor" fill-opacity=".35"/><path d="M13 11c1-3 3-5 6-6-1 3-2 5-4 8"/><path d="M15 5l1-2M18 7l2-1"/>',
    strawberry: '<path d="M12 21c-4-2-7-5-7-9a7 7 0 0114 0c0 4-3 7-7 9z" fill="currentColor" fill-opacity=".3"/><path d="M8 7c2-2 6-2 8 0"/><circle cx="10" cy="11" r=".8" fill="currentColor"/><circle cx="14" cy="11" r=".8" fill="currentColor"/><circle cx="12" cy="15" r=".8" fill="currentColor"/>',
    goldenPumpkin: '<path d="M5 13c0-4 3-7 7-7s7 3 7 7-3 7-7 7-7-3-7-7z" fill="currentColor" fill-opacity=".35"/><path d="M12 6c0-2 1-3 3-3"/><path d="M9 8c-2 2-2 8 0 10M15 8c2 2 2 8 0 10"/>',
    moonflower: '<path d="M12 21V9"/><path d="M12 13c-4 0-6-3-6-6 4 0 6 2 6 6zM12 11c4 0 6-3 6-6-4 0-6 2-6 6z" fill="currentColor" fill-opacity=".25"/><circle cx="12" cy="5" r="2.5" fill="currentColor" fill-opacity=".35"/>',
    fountain: '<path d="M5 19h14l-1.5-5h-11z" fill="currentColor" fill-opacity=".25"/><path d="M12 14V6M8 9c1-2 3-2.5 4-1M16 9c-1-2-3-2.5-4-1"/>',
    streetlamp: '<path d="M12 21V7"/><path d="M9 21h6"/><path d="M9 7h6l-1-3h-4z" fill="currentColor" fill-opacity=".3"/><path d="M12 2v2"/>',
    fence: '<path d="M4 20V9l2-2 2 2v11M16 20V9l2-2 2 2v11"/><path d="M4 12h16M4 16h16"/>',
    flowerbed: '<path d="M4 19h16"/><path d="M8 15V9M16 15V9"/><circle cx="8" cy="7" r="2.2" fill="currentColor" fill-opacity=".3"/><circle cx="16" cy="7" r="2.2" fill="currentColor" fill-opacity=".3"/><path d="M12 15V11"/><circle cx="12" cy="9.5" r="1.8" fill="currentColor" fill-opacity=".3"/>',
    bench: '<path d="M4 11h16M5 11v7M19 11v7M4 15h16"/>',
    statue: '<path d="M8 21h8l-1-4h-6z"/><path d="M12 17V7"/><circle cx="12" cy="5" r="2.2" fill="currentColor" fill-opacity=".3"/><path d="M9 9l-3 3M15 9l3 3"/>',
    rug: '<rect x="4" y="6" width="16" height="12" rx="2" fill="currentColor" fill-opacity=".22"/><path d="M7 9h10M7 12h10M7 15h10"/>',
    bookshelf: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M5 9h14M5 15h14M8 5v3M11 5v3M14 11v3M10 17v3"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z" fill="currentColor" fill-opacity=".3"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8l-1-3H9z"/>',
    fish: '<path d="M3 12c3-4 7-6 11-6 3 0 5 2 6 5-1 4-3 6-6 6-4 0-8-2-11-5z" fill="currentColor" fill-opacity=".22"/><circle cx="16" cy="10" r="1" fill="currentColor"/><path d="M3 12l-1-3M3 12l-1 3"/>',
    egg: '<path d="M12 3c4 0 7 6 7 11a7 7 0 01-14 0c0-5 3-11 7-11z" fill="currentColor" fill-opacity=".22"/><path d="M8 12c2 1 6 1 8 0M10 7l1.5 2M15 14l-1.5 2"/>',
    glasses: '<circle cx="7" cy="13" r="3"/><circle cx="17" cy="13" r="3"/><path d="M10 13h4M4 12l1-3M20 12l-1-3"/>',
    halo: '<ellipse cx="12" cy="6" rx="7" ry="2.5" stroke-width="2"/><path d="M8 16a5 5 0 018 0"/>',
    ear: '<path d="M6 9l4-5 4 5M10 9v9M14 9l4-5 4 5" fill="currentColor" fill-opacity=".22"/>',
    wing: '<path d="M3 14c4-6 9-9 18-9-2 5-4 9-9 12-2 1-4 1-6 0z" fill="currentColor" fill-opacity=".22"/><path d="M8 12c3-1 6-2 9-4"/>',
    scarf: '<path d="M5 7c4 2 10 2 14 0v4c-4 2-10 2-14 0z" fill="currentColor" fill-opacity=".28"/><path d="M15 11l2 9h-3l-1-8"/>',
    bandana: '<path d="M5 9c4-3 10-3 14 0l-1 4c-4-2-8-2-12 0z" fill="currentColor" fill-opacity=".28"/><path d="M17 12l4 2-3 2"/>',
    coin: '<circle cx="12" cy="12" r="8" fill="currentColor" fill-opacity=".25"/><path d="M12 8v8M9.5 10c0-1 1-1.5 2.5-1.5s2.5.5 2.5 1.5-1 1.5-2.5 1.5-2.5.5-2.5 1.5 1 1.5 2.5 1.5 2.5-.5 2.5-1.5"/>',
    item: '<rect x="5" y="7" width="14" height="13" rx="2" fill="currentColor" fill-opacity=".18"/><path d="M9 7V5a3 3 0 016 0v2"/>',
    moonHerb: '<path d="M12 21V8"/><path d="M12 12c-4 0-6-2.5-6-5.5 4 0 6 2 6 5.5zM12 10c4 0 6-2.5 6-5.5-4 0-6 2-6 5.5z" fill="currentColor" fill-opacity=".28"/><path d="M12 17c-2.5 0-4-1.5-4-3.5 2.5 0 4 1.2 4 3.5zM12 16c2.5 0 4-1.5 4-3.5-2.5 0-4 1.2-4 3.5z"/>',
    moonEel: '<path d="M3 15c3-5 6-5 9-2s6 3 9-2" fill="none" stroke-width="2.6"/><path d="M3 15c2-4 5-5 8-3" stroke-width="1.4"/><circle cx="17.5" cy="11.5" r="1" fill="currentColor"/><path d="M21 11l-1.5 1.5L21 14"/>'
  };
  const ICON_ALIAS = {
    sword_1handed: 'sword', sword_2handed: 'sword2', axe_1handed: 'axe', axe_2handed: 'axe2', staff: 'staff', dagger: 'dagger', legend_sword: 'legend',
    wood_shield: 'shield', steel_shield: 'shield', adventurer_hat: 'hat', wizard_hat: 'hat', golden_crown: 'crown', santa_hat: 'hat',
    basic_cape: 'cape', star_cape: 'cape', royal_cape: 'cape', greatOrb: 'orbGreat', orb: 'orb', stone: 'stone', charm: 'charm', potion: 'potion', snack: 'snack', petSnack: 'snack',
    carrot: 'carrot', strawberry: 'strawberry', goldenPumpkin: 'goldenPumpkin', moonflower: 'moonflower',
    cat_ears: 'ear', halo: 'halo', glasses: 'glasses', bandana: 'bandana', wings: 'wing', scarf: 'scarf', none: 'item',
    minnow: 'fish', carp: 'fish', moonTrout: 'fish', goldenKoi: 'fish', moonEel: 'moonEel', legendFish: 'fish', fish: 'fish', coin: 'coin', moonHerb: 'moonHerb', herb: 'moonHerb'
  };
  function icon(id, size){
    const key = ICON_ALIAS[id] || (P[id] ? id : 'item');
    const s = size || 20;
    return '<svg class="v6-ic" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[key] + '</svg>';
  }

  /* ---------- 농사 ---------- */
  const CROPS = [
    { id: 'carrot', name: '당근', seedPrice: 15, grow: 16, sell: 35, color: 0xff8a2a, icon: 'carrot', desc: '빠르게 자라는 기본 작물' },
    { id: 'strawberry', name: '딸기', seedPrice: 30, grow: 22, sell: 70, color: 0xff4a6a, icon: 'strawberry', desc: '달콤한 간식·요리 재료' },
    { id: 'goldenPumpkin', name: '황금호박', seedPrice: 80, grow: 32, sell: 220, color: 0xffc23a, icon: 'goldenPumpkin', desc: '고가 작물 · 황금 파이' },
    { id: 'moonflower', name: '달빛꽃', seedPrice: 120, grow: 40, sell: 320, color: 0x9fe8ff, icon: 'moonflower', desc: '희귀 · 달빛꽃 차 버프' },
    { id: 'moonHerb', name: '달빛 허브', seedPrice: 90, grow: 30, sell: 260, color: 0x9fe8b0, icon: 'moonHerb', desc: '달빛 품은 허브 · 치명타 요리 재료' }
  ];
  const CROP_BY = {}; CROPS.forEach(c => CROP_BY[c.id] = c);

  /* ---------- 집 업그레이드 ---------- */
  const HOUSE_TIERS = [
    { id: 'hut', name: '허름한 오두막', cost: 0, trophies: 4, desc: '작고 아늑한 시작의 집' },
    { id: 'thatch', name: '아늑한 초가집', cost: 350, trophies: 8, desc: '지붕에 짚을 올리고 창문이 넓어져요' },
    { id: 'brick2', name: '벽돌 이층집', cost: 900, trophies: 14, desc: '2층과 발코니가 생겨요' },
    { id: 'golden', name: '황금 영주 저택', cost: 2200, trophies: 24, desc: '황금 지붕과 기둥 · 최대 트로피 진열' }
  ];

  /* ---------- 마당·실내 꾸미기 ---------- */
  const DECOR = [
    { id: 'fountain', name: '분수대', where: 'yard', cost: 400, desc: '마당 한가운데 시원한 분수' },
    { id: 'streetlamp', name: '가로등', where: 'yard', cost: 120, desc: '밤에도 마당이 환해요' },
    { id: 'fence', name: '울타리', where: 'yard', cost: 80, desc: '아늑한 마당 경계' },
    { id: 'flowerbed', name: '꽃밭', where: 'yard', cost: 100, desc: '알록달록 계절 꽃' },
    { id: 'bench', name: '벤치', where: 'yard', cost: 90, desc: '쉬어 가기 좋은 벤치' },
    { id: 'statue', name: '동상', where: 'yard', cost: 600, desc: '용사단의 영광을 새긴 동상' },
    { id: 'rug', name: '러그', where: 'interior', cost: 150, desc: '실내 바닥 장식' },
    { id: 'bookshelf', name: '책장', where: 'interior', cost: 200, desc: '실내 서재' },
    { id: 'trophy', name: '황금 트로피', where: 'interior', cost: 500, desc: '빛나는 금빛 트로피' }
  ];
  const DECOR_BY = {}; DECOR.forEach(d => DECOR_BY[d.id] = d);

  /* ---------- 제작(작업대) · 요리(모닥불) ---------- */
  const RECIPES = [
    { id: 'potion', name: '회복 물약', out: 'potion', n: 1, cost: { jelly: 2, berry: 1 }, where: 'bench', desc: 'HP 50 회복' },
    { id: 'orb', name: '포획 구슬', out: 'orb', n: 1, cost: { jelly: 3 }, where: 'bench', desc: '기본 포획 구슬 +1' },
    { id: 'snack', name: '달콤 간식', out: 'snack', n: 1, cost: { berry: 1, strawberry: 1 }, where: 'bench', desc: '30초 공격력 +20%' },
    { id: 'petSnack', name: '펫 별미 간식', out: 'petSnack', n: 1, cost: { carrot: 1, berry: 1 }, where: 'bench', desc: '펫 친밀도 회복 · 삐침 즉시 달래기' },
    { id: 'greatOrb', name: '고급 포획 구슬', out: 'greatOrb', n: 1, cost: { shard: 1, jelly: 2 }, where: 'bench', desc: '포획 성공률 대폭 UP' },
    { id: 'charm', name: '황금 부적', out: 'charm', n: 1, cost: { shard: 1, berry: 2 }, where: 'bench', need: 'onionRecipe', desc: '60초 Shiny 확률 ×3 (양파 마법사 레시피)' }
  ];
  const COOKS = [
    { id: 'carrotStew', name: '당근 스튜', cost: { carrot: 2 }, buff: 'dmg', dur: 60, text: '60초 공격력 +15%' },
    { id: 'strawberryJam', name: '딸기 잼', cost: { strawberry: 2 }, buff: 'spd', dur: 60, text: '60초 이동속도 +15%' },
    { id: 'pumpkinPie', name: '황금호박 파이', cost: { goldenPumpkin: 1 }, buff: 'gold', dur: 90, text: '90초 골드 획득 +30% · 황금 호박 사용' },
    { id: 'moonTea', name: '달빛꽃 차', cost: { moonflower: 1 }, buff: 'crit', dur: 90, text: '90초 치명타 확률 +20%' },
    /* v8.0 — 텃밭 황금 호박 · 달빛 허브 · 연못 희귀 어종 재료 요리 (챕터 보상으로 해금) */
    { id: 'pumpkinFeast', name: '황금호박 만찬', cost: { goldenPumpkin: 1, carrot: 1 }, buff: 'dmg', dur: 90, need: 'ch2', extra: { atkUpT: 90, petBond: 15 }, text: '90초 공격력 +40% · 펫 친밀도 +15 (친밀도 버스트!)' },
    { id: 'goldenKoiGrill', name: '황금 잉어 구이', cost: { goldenKoi: 1, moonHerb: 1 }, buff: 'dmg', dur: 120, need: 'ch2', extra: { atkUpT: 120, critUpT: 120 }, text: '120초 공격력 +40% · 치명타 +25%' },
    { id: 'moonHerbGrill', name: '달빛 허브 구이', cost: { moonHerb: 2, moonflower: 1 }, buff: 'crit', dur: 90, need: 'ch3', extra: { critUpT: 90, dmgT: 90 }, text: '90초 치명타 +25% · 공격력 +20%' },
    { id: 'moonEelStew', name: '달빛 장어 스튜', cost: { moonEel: 1, moonflower: 1 }, buff: 'crit', dur: 120, need: 'ch3', extra: { critUpT: 120, critT: 120, petBond: 15 }, text: '120초 치명타 +45% · 펫 친밀도 +15' }
  ];

  /* ---------- 낚시 도감 ---------- */
  const FISH = [
    { id: 'minnow', name: '피라미', chance: 0.50, price: 25, stars: 1 },
    { id: 'carp', name: '잉어', chance: 0.27, price: 60, stars: 2 },
    { id: 'moonTrout', name: '달빛 송어', chance: 0.13, price: 140, stars: 3 },
    { id: 'goldenKoi', name: '황금 잉어', chance: 0.045, price: 400, stars: 4, ingredient: 'goldenKoi' },
    { id: 'moonEel', name: '달빛 장어', chance: 0.045, price: 280, stars: 4, ingredient: 'moonEel' },
    { id: 'legendFish', name: '전설의 용어', chance: 0.01, price: 1200, stars: 5, ingredient: 'goldenKoi' }
  ];

  /* ---------- 장비 슬롯 · 세트 ---------- */
  const GEAR = {
    shields: [{ id: 'none', name: '없음' }, { id: 'wood_shield', name: '나무 방패', price: 120, desc: '피해 8% 감소' }, { id: 'steel_shield', name: '강철 방패', price: 320, desc: '피해 16% 감소' }],
    hats: [{ id: 'none', name: '없음' }, { id: 'adventurer_hat', name: '모험가 모자', price: 100 }, { id: 'wizard_hat', name: '마법사 삿갓', price: 180 }, { id: 'santa_hat', name: '산타 모자', price: 250 }, { id: 'golden_crown', name: '황금 왕관', price: 600 }],
    capes: [{ id: 'none', name: '없음' }, { id: 'basic_cape', name: '초보 망토', price: 90 }, { id: 'star_cape', name: '별빛 망토', price: 350 }, { id: 'royal_cape', name: '왕실 망토', price: 800 }],
    accessories: [ { id: 'none', name: '없음' }, { id: 'cat_ears', name: '고양이 귀' }, { id: 'halo', name: '천사 링' }, { id: 'glasses', name: '동글이 안경' }, { id: 'bandana', name: '해적 두건' }, { id: 'wings', name: '천사 날개' }, { id: 'scarf', name: '빨간 목도리' } ]
  };
  const SETS = [
    { id: 'fire', name: '화염 세트', need: { weapon: ['axe_2handed', 'staff'], hat: ['wizard_hat'] }, bonus: '공격력 +15% · 화염 이펙트 강화' },
    { id: 'wind', name: '질풍 세트', need: { weapon: ['dagger'], cape: ['basic_cape', 'star_cape'] }, bonus: '이동속도 +12% · 연격 유지 +0.4초' },
    { id: 'guard', name: '수호 세트', need: { shield: ['steel_shield'], hat: ['adventurer_hat', 'golden_crown'] }, bonus: '받는 피해 -15% · 최대 HP +20' }
  ];

  /* ---------- 캐릭터 크리에이터 팔레트/액세서리 ---------- */
  const CREATOR = {
    armor: [
      { id: 'steel', name: '강철', color: '#dfe6f0', dot: '#dfe6f0' },
      { id: 'sun', name: '햇살', color: '#e8b24a', dot: '#e8b24a' },
      { id: 'rose', name: '장미', color: '#d85a6a', dot: '#d85a6a' },
      { id: 'sky', name: '하늘', color: '#4a98e0', dot: '#4a98e0' },
      { id: 'leaf', name: '숲', color: '#4a9a48', dot: '#4a9a48' },
      { id: 'violet', name: '보라', color: '#8258d8', dot: '#8258d8' },
      { id: 'midnight', name: '자정', color: '#303e5c', dot: '#303e5c' },
      { id: 'crimson', name: '진홍', color: '#c23a44', dot: '#c23a44' },
      { id: 'mint', name: '민트', color: '#38b898', dot: '#38b898' },
      { id: 'gold', name: '황금', color: '#dca82a', dot: '#dca82a' }
    ],
    cape: [
      { id: 'none', name: '없음', color: '#000000', dot: 'transparent' },
      { id: 'crimson', name: '진홍', color: '#c0282e', dot: '#c0282e' },
      { id: 'royal', name: '로열 블루', color: '#2a4fa8', dot: '#2a4fa8' },
      { id: 'forest', name: '숲', color: '#2f7a3e', dot: '#2f7a3e' },
      { id: 'violet', name: '보라', color: '#6a3ea8', dot: '#6a3ea8' },
      { id: 'gold', name: '황금', color: '#d9a520', dot: '#d9a520' },
      { id: 'rose', name: '로즈', color: '#e0567a', dot: '#e0567a' },
      { id: 'night', name: '자정', color: '#1c2848', dot: '#1c2848' },
      { id: 'mint', name: '민트', color: '#39c9a0', dot: '#39c9a0' }
    ],
    skin: [
      { id: 'fair', name: '밝은', color: '#ffe0c4', dot: '#ffe0c4' },
      { id: 'peach', name: '복숭아', color: '#f7c9a4', dot: '#f7c9a4' },
      { id: 'tan', name: '태닝', color: '#d9a070', dot: '#d9a070' },
      { id: 'bronze', name: '구릿빛', color: '#a86a3c', dot: '#a86a3c' },
      { id: 'deep', name: '짙은', color: '#6a4024', dot: '#6a4024' },
      { id: 'pale', name: '창백', color: '#f2e0d0', dot: '#f2e0d0' }
    ],
    hair: [
      { id: 'black', name: '흑발', color: '#2a2420', dot: '#2a2420' },
      { id: 'brown', name: '갈색', color: '#6b4424', dot: '#6b4424' },
      { id: 'blonde', name: '금발', color: '#e8c86a', dot: '#e8c86a' },
      { id: 'red', name: '빨강', color: '#b83a2a', dot: '#b83a2a' },
      { id: 'silver', name: '은발', color: '#c8ccd8', dot: '#c8ccd8' },
      { id: 'blue', name: '파랑', color: '#3a6ab8', dot: '#3a6ab8' },
      { id: 'pink', name: '핑크', color: '#e88ab0', dot: '#e88ab0' },
      { id: 'green', name: '초록', color: '#3e8a4a', dot: '#3e8a4a' }
    ],
    head: [
      { id: 'auto', name: '직업 기본' }, { id: 'none', name: '없음' }, { id: 'knight_helm', name: '기사 투구' }, { id: 'adventurer_hat', name: '모험가 모자' }, { id: 'wizard_hat', name: '마법사 삿갓' },
      { id: 'golden_crown', name: '황금 왕관' }, { id: 'cat_ears', name: '고양이 귀' }, { id: 'halo', name: '천사 링' }, { id: 'glasses', name: '동글이 안경' },
      { id: 'bandana', name: '해적 두건' }, { id: 'santa_hat', name: '산타 모자' }
    ],
    extra: [ { id: 'none', name: '없음' }, { id: 'wings', name: '천사 날개' }, { id: 'scarf', name: '빨간 목도리' } ],
    scales: [{ id: 's', name: '작게', v: 0.86 }, { id: 'm', name: '기본', v: 1.0 }, { id: 'l', name: '크게', v: 1.14 }],
    auras: [{ id: 'none', name: '없음' }, { id: 'gold', name: '황금 오라' }, { id: 'cyan', name: '푸른 오라' }, { id: 'rose', name: '장미 오라' }],
    styles: [ { id: 'A', name: '남성형', scale: 1.0 }, { id: 'B', name: '여성형', scale: 0.94 } ]
  };

  const ITEM_NAME = {
    potion: '회복 물약', orb: '포획 구슬', greatOrb: '고급 포획 구슬', stone: '강화석', snack: '달콤 간식', petSnack: '펫 별미 간식', charm: '황금 부적',
    jelly: '몬스터 젤리', fang: '송곳니', shard: '고대 조각', scale: '드래곤 비늘', berry: '숲 열매',
    carrot: '당근', strawberry: '딸기', goldenPumpkin: '황금호박', moonflower: '달빛꽃', moonHerb: '달빛 허브', goldenKoi: '황금 잉어', moonEel: '달빛 장어'
  };

  return { icon, CROPS, CROP_BY, HOUSE_TIERS, DECOR, DECOR_BY, RECIPES, COOKS, FISH, GEAR, SETS, CREATOR, ITEM_NAME };
})();
