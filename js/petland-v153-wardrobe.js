/* 🧥 큐브 펫 랜드 v153 병렬 9 — KayKit Adventurers 모험가 꾸미기 옷장 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67390: "혹시 캐릭터 더 꾸기 좋은 3d 캐릭터 풍경 있나? 로블록스 처럼?"
   사용자 지시 #67422: "다 활용할 방법도 생각하도"
   데이터: KayKit Character Pack: Adventurers (CC0 1.0) — 무기 12 · 방패 9 · 액세서리 6 = 27종
     · window.KayKitCatalog 가 있으면 adventurers 팩(listModels('adventurers', {category}))을 실제로 읽어
       id·file·path·tags 를 보강하고, 없거나 미로드/예외여도 아래 정적 목록(27종)으로 100% 폴백한다.
     · 이 모듈은 에셋을 복제하지 않는다 — 표시용 메타(이름·이모지)만 두고 file/path 는 카탈로그에서 읽는다.

   ■ 1) 3슬롯 장착 — window.Wardrobe   [v162 직업 전용 + 실제 보유 필터]
        무기(weapon 12) · 방패(shield 9) · 액세서리(accessory 6) + 「장착 해제」 버튼
        · 현재 직업(D.game.hero.cls)이 쓸 수 있고 보유한 아이템만 '사용 가능' 구역에 먼저 ·
          타 직업/미보유 아이템은 '잠금' 구역에 자물쇠 SVG + 짧은 안내(다른 직업 전용 / 아직 미보유)로 표시
        · 잠긴 아이템은 equip() 이 { ok:false, reason:'locked', lock:'class'|'owned' } 로 거부(저장/이벤트 0)
        · CLASS_ITEMS(직업별 사용 가능 무기/방패) · ownedIds()/setOwned() 로 보유 목록 오버라이드(기본 = 직업 전용 세트)
        · 아이콘 27종+탭 3종 — 48×48 정사각 viewBox + preserveAspectRatio="xMidYMid meet" + 1.4 선 폭(찌그러짐 0)
        · 선택 즉시 D.game.wardrobe = { weapon, shield, accessory } 에 저장 (SAVE_KEY/SAVE_VERSION 불변)
        · window 로 'cpl:wardrobe' CustomEvent 발송 (detail: action·slot·id·item·prev·equipped·at·source)
        · SfxJuice.uiTab(탭 전환) / SfxJuice.upgrade(장착) / SfxJuice.uiClick(해제) 안전 호출 — 없거나 던져도 예외 0
        · 모든 선택·해제·탭 전환·열기/닫기에서 stats 로 추적

   ■ 2) 옷장 미니 모달 — open() / close() / toggle()
        · #v153WardrobeModal.v9-modal (기존 .v9-modal.open → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵)
        · 100% 불투명 웜크림(#FFF9EF) / 딥틸(#0F766E) 카드 · 상단 고정(sticky) 헤더 + ✕ 인라인 SVG 닫기
        · 탭 3개(무기·방패·액세서리) + 현재 장착 요약 바 + 「장착 해제」 버튼
        · 그리드 안 섹션 헤더 「사용 가능 (전사 N)」 → 「잠금 (M)」 순서 · 잠긴 카드는 흐린 톤 + 자물쇠 칩 + 짧은 안내
        · 하단 개발자 문구 삭제 → 짧은 한 줄 안내("고르면 바로 내 캐릭터에 적용돼요")
        · 장착 그리드 3열(세로) · 4열(가로 orientation:landscape + max-height:560px) · 현재 장착 카드 골드 림(.equipped)
        · 가로(max-height 560px) 안전 스크롤: 시트 max-height calc(100dvh - 16px) · 그리드 flex:1 min-height:0 overflow-y:auto
        · 평면 링/라인원 0개 — border-radius:50% · 999px · <circle> · RingGeometry 0
        · 배경(백드롭) 클릭 · ✕ 버튼 · Escape 로 닫기

   ■ 3) WorldHub / MyHomeVisit 연동 준비
        · getEquipped() → { weapon, shield, accessory } (복사본 — 변조해도 상태 불변)
        · equippedItem(slot) → 장착 아이템 전체 메타 { slot,id,name,en,emoji,file,path,tags }
        · document.body 데이터 속성 data-v153-weapon / data-v153-shield / data-v153-accessory 동기화
          (미장착 슬롯은 'none' · 로드/리셋/장착/해제 즉시 반영)
        · subscribe(fn) → 장착 변경 구독(해제 함수 반환) · detail 은 cpl:wardrobe 와 같은 형태
        · 카탈로그 path/file 로 KayKitCatalog.loadModel(item) → 3D 모험가에 부착하는 후속 모듈 지원

     공개 API — window.Wardrobe (별칭 CPL.Wardrobe · CPL.V153Wardrobe)
       version · name · STYLE_ID · CSS_HREF · MODAL_ID · SUBKEY · SLOTS · SLOT_KO · TABS
       stats · tabIds() · counts() · source() · catalogInfo() · primeKaykit()
       itemsFor(slot) (별칭 items) · getItem(slot, id) · hasItem(slot, id)
       defaultState() (별칭 defaultWardrobeState) · ensureState()
       getEquipped() · equippedItem(slot) · equip(slot, id) · unequip(slot) · unequipAll() · toggleEquip(slot, id)
       getTab() (별칭 activeTab) · setTab(tab)
       open(opts?) · close() · toggle() · isOpen() · render() · renderTabs() · renderSummary() · renderGrid()
       syncBodyAttrs(doc?) · installCss(doc?) · ensureDom(doc?) · bindEvents() · hookDataApi() · wrapSaveModel() · boot()
       subscribe(fn) (별칭 onChange)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'Wardrobe';
var STYLE_ID = 'v153-wardrobe-css';
var CSS_HREF = 'style-v153-wardrobe.css?v=161';
var MODAL_ID = 'v153WardrobeModal';
var SUBKEY = 'wardrobe';
var PACK_ID = 'adventurers';
var CATALOG_ROOT = 'assets/models/kaykit/';

var SLOTS = ['weapon', 'shield', 'accessory'];
var SLOT_KO = { weapon: '무기', shield: '방패', accessory: '액세서리' };

var TABS = [
  { id: 'weapon', label: '무기', emoji: '⚔️' },
  { id: 'shield', label: '방패', emoji: '🛡️' },
  /* v155: 탭 버튼 라벨은 「장식」(360·390 폭 모두 … 없이 한 줄) — 슬롯 이름(SLOT_KO)은 「액세서리」 그대로 */
  { id: 'accessory', label: '장식', full: '액세서리', emoji: '🎒' }
];
var TAB_BY_ID = {};
for (var ti = 0; ti < TABS.length; ti++) TAB_BY_ID[TABS[ti].id] = TABS[ti];

/* ================================================================ 0) 정적 폴백 목록 (KayKit Adventurers 27종)
   카탈로그(assets/models/kaykit/catalog.json · schema kaykit-catalog/1)와 1:1 —
   무기 12 · 방패 9 · 액세서리 6. 카탈로그가 없거나 미로드여도 이 목록으로 완전 동작한다. */
var STATIC_BY_SLOT = {
  weapon: [
    { id: 'sword_1handed',       name: '한손 검',        en: 'Sword 1handed',       emoji: '⚔️', file: 'adventurers/sword_1handed.gltf' },
    { id: 'sword_2handed',       name: '양손 검',        en: 'Sword 2handed',       emoji: '⚔️', file: 'adventurers/sword_2handed.gltf' },
    { id: 'sword_2handed_color', name: '양손 검 · 컬러', en: 'Sword 2handed Color', emoji: '⚔️', file: 'adventurers/sword_2handed_color.gltf' },
    { id: 'axe_1handed',         name: '한손 도끼',      en: 'Axe 1handed',         emoji: '⚔️', file: 'adventurers/axe_1handed.gltf' },
    { id: 'axe_2handed',         name: '양손 도끼',      en: 'Axe 2handed',         emoji: '⚔️', file: 'adventurers/axe_2handed.gltf' },
    { id: 'dagger',              name: '단검',           en: 'Dagger',              emoji: '⚔️', file: 'adventurers/dagger.gltf' },
    { id: 'crossbow_1handed',    name: '한손 석궁',      en: 'Crossbow 1handed',    emoji: '⚔️', file: 'adventurers/crossbow_1handed.gltf' },
    { id: 'crossbow_2handed',    name: '양손 석궁',      en: 'Crossbow 2handed',    emoji: '⚔️', file: 'adventurers/crossbow_2handed.gltf' },
    { id: 'staff',               name: '마법 지팡이',    en: 'Staff',               emoji: '⚔️', file: 'adventurers/staff.gltf' },
    { id: 'wand',                name: '완드',           en: 'Wand',                emoji: '⚔️', file: 'adventurers/wand.gltf' },
    { id: 'arrow',               name: '화살',           en: 'Arrow',               emoji: '⚔️', file: 'adventurers/arrow.gltf' },
    { id: 'arrow_bundle',        name: '화살 묶음',      en: 'Arrow Bundle',        emoji: '⚔️', file: 'adventurers/arrow_bundle.gltf' }
  ],
  shield: [
    { id: 'shield_badge',           name: '배지 방패',        en: 'Shield Badge',           emoji: '🛡️', file: 'adventurers/shield_badge.gltf' },
    { id: 'shield_badge_color',     name: '배지 방패 · 컬러', en: 'Shield Badge Color',     emoji: '🛡️', file: 'adventurers/shield_badge_color.gltf' },
    { id: 'shield_round',           name: '원형 방패',        en: 'Shield Round',           emoji: '🛡️', file: 'adventurers/shield_round.gltf' },
    { id: 'shield_round_barbarian', name: '야만 원형 방패',   en: 'Shield Round Barbarian', emoji: '🛡️', file: 'adventurers/shield_round_barbarian.gltf' },
    { id: 'shield_round_color',     name: '원형 방패 · 컬러', en: 'Shield Round Color',     emoji: '🛡️', file: 'adventurers/shield_round_color.gltf' },
    { id: 'shield_spikes',          name: '가시 방패',        en: 'Shield Spikes',          emoji: '🛡️', file: 'adventurers/shield_spikes.gltf' },
    { id: 'shield_spikes_color',    name: '가시 방패 · 컬러', en: 'Shield Spikes Color',    emoji: '🛡️', file: 'adventurers/shield_spikes_color.gltf' },
    { id: 'shield_square',          name: '사각 방패',        en: 'Shield Square',          emoji: '🛡️', file: 'adventurers/shield_square.gltf' },
    { id: 'shield_square_color',    name: '사각 방패 · 컬러', en: 'Shield Square Color',    emoji: '🛡️', file: 'adventurers/shield_square_color.gltf' }
  ],
  accessory: [
    { id: 'quiver',           name: '화살통',        en: 'Quiver',           emoji: '🎒', file: 'adventurers/quiver.gltf' },
    { id: 'spellbook_closed', name: '마법서 · 닫힘', en: 'Spellbook Closed', emoji: '🎒', file: 'adventurers/spellbook_closed.gltf' },
    { id: 'spellbook_open',   name: '마법서 · 펼침', en: 'Spellbook Open',   emoji: '🎒', file: 'adventurers/spellbook_open.gltf' },
    { id: 'smokebomb',        name: '연막탄',        en: 'Smokebomb',        emoji: '🎒', file: 'adventurers/smokebomb.gltf' },
    { id: 'mug_empty',        name: '빈 머그컵',     en: 'Mug Empty',        emoji: '🎒', file: 'adventurers/mug_empty.gltf' },
    { id: 'mug_full',         name: '가득 찬 머그컵', en: 'Mug Full',        emoji: '🎒', file: 'adventurers/mug_full.gltf' }
  ]
};

/* 빠른 유효성 검사 — 정적 id 집합 (slot 별) */
var STATIC_ID = { weapon: {}, shield: {}, accessory: {} };
var STATIC_BY_ID = {};
for (var si = 0; si < SLOTS.length; si++) {
  var sK = SLOTS[si], arr = STATIC_BY_SLOT[sK];
  for (var ai = 0; ai < arr.length; ai++) {
    STATIC_ID[sK][arr[ai].id] = 1;
    STATIC_BY_ID[arr[ai].id] = { slot: sK, base: arr[ai] };
  }
}

/* ================================================================ 0-a) v162 직업 전용 + 보유 필터
   12클래스(petland-hero.js 5 + petland-v96-characters.js 7) · 직업별 사용 가능 무기/방패.
   방패는 방패 직업 4종(전사·버서커·성기사·흑기사)만, 액세서리(장식)는 전 직업 공용.
   카탈로그 전용 추가 모델처럼 표에 없는 id 는 전 직업 사용 가능으로 둔다. */
var ALL_CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
var CLASS_KO_FALLBACK = {
  knight: '전사', barbarian: '버서커', mage: '마법사', rogue: '로그', ranger: '궁수',
  paladin: '성기사', ninja: '닌자', witch: '마녀', blackknight: '흑기사',
  vampire: '뱀파이어', druid: '드루이드', cleric: '사제'
};
var SHIELD_CLASSES = ['knight', 'barbarian', 'paladin', 'blackknight'];
var CASTER_CLASSES = ['mage', 'witch', 'druid', 'cleric'];
var HEAVY_CLASSES = ['barbarian', 'paladin', 'blackknight'];
var CLASS_ITEMS = {
  weapon: {
    sword_1handed: ['knight', 'paladin', 'blackknight', 'vampire'],
    sword_2handed: ['knight', 'barbarian', 'paladin', 'blackknight'],
    sword_2handed_color: ['barbarian', 'blackknight'],
    axe_1handed: ['knight', 'barbarian', 'paladin'],
    axe_2handed: ['knight', 'barbarian', 'paladin', 'blackknight'],
    dagger: ['rogue', 'ninja', 'vampire'],
    crossbow_1handed: ['ranger', 'rogue', 'ninja'],
    crossbow_2handed: ['ranger'],
    staff: CASTER_CLASSES,
    wand: CASTER_CLASSES,
    arrow: ['ranger'],
    arrow_bundle: ['ranger']
  },
  shield: {
    shield_badge: SHIELD_CLASSES,
    shield_badge_color: SHIELD_CLASSES,
    shield_round: SHIELD_CLASSES,
    shield_round_barbarian: SHIELD_CLASSES,
    shield_round_color: SHIELD_CLASSES,
    shield_spikes: SHIELD_CLASSES,
    shield_spikes_color: SHIELD_CLASSES,
    shield_square: SHIELD_CLASSES,
    shield_square_color: SHIELD_CLASSES
  },
  accessory: {
    quiver: ALL_CLASSES, spellbook_closed: ALL_CLASSES, spellbook_open: ALL_CLASSES,
    smokebomb: ALL_CLASSES, mug_empty: ALL_CLASSES, mug_full: ALL_CLASSES
  }
};
var LOCK_LABEL = { 'class': '다른 직업 전용', owned: '아직 미보유' };
var LOCK_SVG = '<svg class="v153-wd-locksvg" viewBox="0 0 24 24" width="14" height="14" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
  '<rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="#7A4A00"/>' +
  '<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#7A4A00" stroke-width="2.2" stroke-linecap="round"/>' +
  '<path d="M12 14.2v2.8" fill="none" stroke="#FFF3D6" stroke-width="1.8" stroke-linecap="round"/></svg>';

/* ================================================================ 0-b) v156 고유 벡터 아이콘 세트 (27종 + 탭 3종 · v162 정사각 1:1 정비)
   이전 이모지 대용(🌈·📦·✨·🪶·🎯·🛞·🎨·🌵·🪖·🟦·🔷 등)을 전면 교체.
   단일 팔레트 — 딥틸(#0F766E/#0B5F59/#3BB3A5) · 골드(#F4B63F/#FFD874/#B97C10) ·
   우드(#A9713E/#7A4E28/#C98F58) · 실버(#F2F7F8/#CFDBDE/#A9BCC0/#6E8489).
   <circle> 0 (평면 링 금지 규칙) · 48×48 viewBox · preserveAspectRatio xMidYMid meet · 아이템별 고유 실루엣 27종.
   v162: 양손 검·컬러 / 한손·양손 석궁 / 화살 / 화살 묶음 / 양손 도끼를 정사각 비율로 다시 그렸다(찌그러짐 0). */
var WD_ICONS = {
  /* ── 무기 12 ── */
  sword_1handed: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,2 28.5,11 19.5,11" fill="#F2F7F8"/>' +
    '<rect x="19.5" y="10" width="9" height="18" fill="#CFDBDE"/>' +
    '<rect x="21.2" y="10" width="2.6" height="17" fill="#F2F7F8" stroke="none"/>' +
    '<rect x="13" y="27" width="22" height="5" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="32" width="7" height="9" fill="#A9713E"/>' +
    '<rect x="20.5" y="35.5" width="7" height="1.6" fill="#7A4E28" stroke="none"/>' +
    '<rect x="18.5" y="40" width="11" height="5" rx="2" fill="#FFD874"/>' +
    '</g>',
  sword_2handed: '<polygon points="24,1 31,6 31,29 24,33 17,29 17,6" fill="#CFDBDE"/>' +
    '<polygon points="24,1 31,6 31,29 24,33" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="23" y="8" width="2" height="20" fill="#6E8489" stroke="none"/>' +
    '<rect x="9" y="27" width="30" height="5" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="32" width="7" height="10" fill="#7A4E28"/>' +
    '<line x1="20.5" y1="35.5" x2="27.5" y2="35.5" stroke="#C98F58" stroke-width="1.4"/>' +
    '<line x1="20.5" y1="39" x2="27.5" y2="39" stroke="#C98F58" stroke-width="1.4"/>' +
    '<polygon points="24,41 29,44 24,47 19,44" fill="#FFD874"/>',
  sword_2handed_color: '<polygon points="24,2 31,7 31,29 24,34 17,29 17,7" fill="#0F766E"/>' +
    '<polygon points="24,2 31,7 31,29 24,34" fill="#0B5F59" stroke="none"/>' +
    '<polygon points="24,5 28,9 28,26 24,31 20,26 20,9" fill="#3BB3A5" stroke="none"/>' +
    '<rect x="9" y="26" width="30" height="6" rx="2.5" fill="#F4B63F"/>' +
    '<polygon points="24,26 28.5,29 24,32 19.5,29" fill="#FFF3D6"/>' +
    '<rect x="20.5" y="32" width="7" height="8" rx="1.5" fill="#7A4E28"/>' +
    '<line x1="20.5" y1="35.4" x2="27.5" y2="35.4" stroke="#C98F58" stroke-width="1.4"/>' +
    '<polygon points="24,41 29,44 24,47 19,44" fill="#FFD874"/>',
  axe_1handed: '<g transform="rotate(20 24 24)">' +
    '<rect x="21.5" y="9" width="5" height="36" rx="2" fill="#A9713E"/>' +
    '<rect x="21.5" y="9" width="2" height="36" fill="#C98F58" stroke="none"/>' +
    '<path d="M26 5 L35 4 Q44 12 42 24 Q39 30 33 30 L26 23 Z" fill="#CFDBDE"/>' +
    '<path d="M19 9 L26 7 L26 22 L19 20 Z" fill="#A9BCC0"/>' +
    '<path d="M37 7 Q42 15 39 27" fill="none" stroke="#F2F7F8" stroke-width="2.4"/>' +
    '<rect x="20" y="38" width="8" height="4" rx="1.5" fill="#F4B63F"/>' +
    '</g>',
  axe_2handed: '<rect x="21.75" y="8" width="4.5" height="38" rx="2" fill="#7A4E28"/>' +
    '<rect x="21.75" y="8" width="1.8" height="38" fill="#A9713E" stroke="none"/>' +
    '<polygon points="21,8 11,4 6,10 6,22 11,28 21,24" fill="#CFDBDE"/>' +
    '<polygon points="27,8 37,4 42,10 42,22 37,28 27,24" fill="#CFDBDE"/>' +
    '<path d="M11 5 L7.5 10.5 L7.5 21.5 L11 27" fill="none" stroke="#F2F7F8" stroke-width="2.2"/>' +
    '<path d="M37 5 L40.5 10.5 L40.5 21.5 L37 27" fill="none" stroke="#F2F7F8" stroke-width="2.2"/>' +
    '<rect x="19.5" y="11" width="9" height="7" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="41" width="7" height="4.5" rx="1.5" fill="#F4B63F"/>',
  dagger: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,6 29,17 27.5,27 20.5,27 19,17" fill="#CFDBDE"/>' +
    '<polygon points="24,6 29,17 27.5,27 24,27" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="15" y="26" width="18" height="4.5" rx="2" fill="#F4B63F"/>' +
    '<rect x="21" y="30.5" width="6" height="9" rx="1.5" fill="#0F766E"/>' +
    '<line x1="21" y1="34" x2="27" y2="34" stroke="#FFD874" stroke-width="1.6"/>' +
    '<polygon points="24,39.5 28,42.5 24,46 20,42.5" fill="#FFD874"/>' +
    '</g>',
  crossbow_1handed: '<rect x="21.5" y="13" width="5" height="31" rx="2" fill="#A9713E"/>' +
    '<rect x="21.5" y="13" width="1.8" height="31" fill="#C98F58" stroke="none"/>' +
    '<path d="M5 10 Q14 22 24 19 Q34 22 43 10 L43 16 Q34 28 24 25 Q14 28 5 16 Z" fill="#CFDBDE"/>' +
    '<rect x="3" y="8" width="4.5" height="10" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="40.5" y="8" width="4.5" height="10" rx="1.5" fill="#F4B63F"/>' +
    '<line x1="6" y1="13" x2="24" y2="30" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<line x1="42" y1="13" x2="24" y2="30" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<polygon points="24,3 29,12 19,12" fill="#F2F7F8"/>' +
    '<rect x="22.6" y="10" width="2.8" height="22" fill="#FFD874"/>' +
    '<rect x="19" y="31" width="10" height="4.5" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="19.5" y="39" width="9" height="5" rx="1.5" fill="#7A4E28"/>',
  crossbow_2handed: '<path d="M19.5 15 L28.5 15 L28 35 L33 44 L15 44 L20 35 Z" fill="#7A4E28"/>' +
    '<path d="M3 8 Q13 24 24 20 Q35 24 45 8 L45 15 Q35 31 24 27 Q13 31 3 15 Z" fill="#CFDBDE"/>' +
    '<rect x="1.5" y="6" width="4.5" height="11" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="42" y="6" width="4.5" height="11" rx="1.5" fill="#F4B63F"/>' +
    '<line x1="4" y1="12" x2="24" y2="32" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<line x1="44" y1="12" x2="24" y2="32" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<polygon points="24,2 29,11 19,11" fill="#F2F7F8"/>' +
    '<rect x="22.5" y="9" width="3" height="24" fill="#FFD874"/>' +
    '<rect x="19" y="31" width="10" height="4.5" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="18" y="38" width="12" height="5" rx="1.5" fill="#A9713E"/>' +
    '<rect x="13.5" y="26" width="4" height="6" rx="1.5" fill="#0F766E"/>' +
    '<rect x="30.5" y="26" width="4" height="6" rx="1.5" fill="#0F766E"/>',
  staff: '<rect x="22" y="20" width="4" height="24" rx="2" fill="#A9713E"/>' +
    '<rect x="22" y="20" width="1.6" height="24" fill="#C98F58" stroke="none"/>' +
    '<polygon points="24,2 31,10 24,19 17,10" fill="#3BB3A5"/>' +
    '<polygon points="24,2 31,10 24,19" fill="#0F766E" stroke="none"/>' +
    '<polygon points="24,5 28,10 24,15 20,10" fill="#BFF3EA" stroke="none"/>' +
    '<rect x="19" y="18" width="10" height="4" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="41" width="7" height="4.5" rx="1.5" fill="#FFD874"/>',
  wand: '<g transform="rotate(32 24 24)">' +
    '<polygon points="24,1.5 26.2,6.9 32.1,7.4 27.6,11.2 29,16.9 24,13.8 19,16.9 20.4,11.2 15.9,7.4 21.8,6.9" fill="#FFD874"/>' +
    '<rect x="22.3" y="16" width="3.4" height="24" rx="1.5" fill="#C98F58"/>' +
    '<rect x="20.5" y="16" width="7" height="3" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="22.3" y="25" width="3.4" height="3" fill="#0F766E" stroke="none"/>' +
    '<rect x="22.3" y="33" width="3.4" height="3" fill="#0F766E" stroke="none"/>' +
    '</g>' +
    '<polygon points="38,10 39,12.6 41.6,13.6 39,14.6 38,17.2 37,14.6 34.4,13.6 37,12.6" fill="#F4B63F"/>' +
    '<polygon points="11,22 11.8,23.8 13.6,24.6 11.8,25.4 11,27.2 10.2,25.4 8.4,24.6 10.2,23.8" fill="#0F766E"/>',
  arrow: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,4 30,14 18,14" fill="#CFDBDE"/>' +
    '<polygon points="24,4 30,14 24,14" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="22.8" y="13" width="2.4" height="27" fill="#C98F58"/>' +
    '<polygon points="22.8,30 16,35 16,41 22.8,38" fill="#0F766E"/>' +
    '<polygon points="25.2,30 32,35 32,41 25.2,38" fill="#0F766E"/>' +
    '<rect x="21.5" y="29" width="5" height="2.5" rx="1" fill="#F4B63F"/>' +
    '</g>',
  arrow_bundle: '<rect x="16" y="12" width="2.6" height="30" fill="#C98F58"/>' +
    '<rect x="22.7" y="10" width="2.6" height="32" fill="#A9713E"/>' +
    '<rect x="29.4" y="12" width="2.6" height="30" fill="#C98F58"/>' +
    '<polygon points="17.3,3 21,13 13.6,13" fill="#CFDBDE"/>' +
    '<polygon points="24,1 28,12 20,12" fill="#F2F7F8"/>' +
    '<polygon points="30.7,3 34.4,13 27,13" fill="#CFDBDE"/>' +
    '<polygon points="16.5,37 11,41 11,45 16.5,42.5" fill="#0F766E"/>' +
    '<polygon points="31.5,37 37,41 37,45 31.5,42.5" fill="#0F766E"/>' +
    '<rect x="12.5" y="23" width="23" height="5" rx="2" fill="#F4B63F"/>' +
    '<rect x="12.5" y="29.5" width="23" height="3" rx="1.5" fill="#0B5F59"/>',

  /* ── 방패 9 ── */
  shield_badge: '<path d="M24 4 L41 9 V23 C41 33 33 40 24 45 C15 40 7 33 7 23 V9 Z" fill="#F4B63F"/>' +
    '<path d="M24 8 L37 12 V23 C37 31 31 37 24 41 C17 37 11 31 11 23 V12 Z" fill="#CFDBDE"/>' +
    '<polygon points="24,15 32,24 24,33 16,24" fill="#0F766E"/>' +
    '<polygon points="24,19 28.5,24 24,29 19.5,24" fill="#F4B63F"/>' +
    '<polygon points="24,22 26,24 24,26 22,24" fill="#FFF3D6" stroke="none"/>',
  shield_badge_color: '<path d="M24 2 L14 6 L5 4 L9 12 L16 11 Z" fill="#FFD874"/>' +
    '<path d="M24 2 L34 6 L43 4 L39 12 L32 11 Z" fill="#FFD874"/>' +
    '<path d="M24 7 L41 11 V25 C41 34 33 40 24 44 C15 40 7 34 7 25 V11 Z" fill="#F4B63F"/>' +
    '<path d="M24 11 L37 14 V25 C37 32 31 37 24 40 C17 37 11 32 11 25 V14 Z" fill="#0F766E"/>' +
    '<polygon points="24,17 30,24 24,31 18,24" fill="#FFD874"/>' +
    '<polygon points="24,21 27,24 24,27 21,24" fill="#FFF3D6" stroke="none"/>',
  shield_round: '<polygon points="44,24 41.3,34 34,41.3 24,44 14,41.3 6.7,34 4,24 6.7,14 14,6.7 24,4 34,6.7 41.3,14" fill="#0F766E"/>' +
    '<polygon points="39.5,24 37.4,31.8 31.8,37.4 24,39.5 16.3,37.4 10.6,31.8 8.5,24 10.6,16.2 16.2,10.6 24,8.5 31.8,10.6 37.4,16.2" fill="#A9713E"/>' +
    '<line x1="15.5" y1="14" x2="15.5" y2="34" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="32.5" y1="14" x2="32.5" y2="34" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="24" y1="9.5" x2="24" y2="38.5" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<polygon points="24,15 33,24 24,33 15,24" fill="#F4B63F"/>' +
    '<polygon points="24,19 29,24 24,29 19,24" fill="#CFDBDE"/>',
  shield_round_barbarian: '<polygon points="40.7,20.8 47,24 40.7,27.2" fill="#CFDBDE"/>' +
    '<polygon points="38.1,33.5 40.3,40.3 33.5,38.1" fill="#CFDBDE"/>' +
    '<polygon points="27.2,40.7 24,47 20.8,40.7" fill="#CFDBDE"/>' +
    '<polygon points="14.5,38.1 7.7,40.3 9.9,33.5" fill="#CFDBDE"/>' +
    '<polygon points="7.3,27.2 1,24 7.3,20.8" fill="#CFDBDE"/>' +
    '<polygon points="9.9,14.5 7.7,7.7 14.5,9.9" fill="#CFDBDE"/>' +
    '<polygon points="20.8,7.3 24,1 27.2,7.3" fill="#CFDBDE"/>' +
    '<polygon points="33.5,9.9 40.3,7.7 38.1,14.5" fill="#CFDBDE"/>' +
    '<polygon points="41,24 38.7,32.5 32.5,38.7 24,41 15.5,38.7 9.3,32.5 7,24 9.3,15.5 15.5,9.3 24,7 32.5,9.3 38.7,15.5" fill="#6E8489"/>' +
    '<polygon points="37,24 35.3,30.5 30.5,35.3 24,37 17.5,35.3 12.7,30.5 11,24 12.7,17.5 17.5,12.7 24,11 30.5,12.7 35.3,17.5" fill="#7A4E28"/>' +
    '<rect x="23.2" y="12" width="1.6" height="24" fill="#5B3A1E" stroke="none"/>' +
    '<polygon points="24,15 32,24 24,33 16,24" fill="#F4B63F"/>' +
    '<polygon points="24,19 28,24 24,29 20,24" fill="#FFF3D6"/>',
  shield_round_color: '<polygon points="24,0.5 28,5.5 24,9.5 20,5.5" fill="#FFD874"/>' +
    '<polygon points="44,24 41.3,34 34,41.3 24,44 14,41.3 6.7,34 4,24 6.7,14 14,6.7 24,4 34,6.7 41.3,14" fill="#F4B63F"/>' +
    '<polygon points="39.5,24 37.4,31.8 31.8,37.4 24,39.5 16.3,37.4 10.6,31.8 8.5,24 10.6,16.2 16.2,10.6 24,8.5 31.8,10.6 37.4,16.2" fill="#0F766E"/>' +
    '<rect x="22.5" y="9.5" width="3" height="29" fill="#FFD874"/>' +
    '<rect x="9.5" y="22.5" width="29" height="3" fill="#FFD874"/>' +
    '<polygon points="24,16 32,24 24,32 16,24" fill="#FFD874"/>' +
    '<polygon points="24,20 28,24 24,28 20,24" fill="#FFF3D6"/>' +
    '<polygon points="17,43 20,45 23,44 20,47" fill="#0F766E"/>' +
    '<polygon points="31,43 28,45 25,44 28,47" fill="#0F766E"/>',
  shield_spikes: '<polygon points="10,11 13,2 17,10" fill="#F2F7F8"/>' +
    '<polygon points="19,9 24,0 29,9" fill="#F2F7F8"/>' +
    '<polygon points="31,10 35,2 38,11" fill="#F2F7F8"/>' +
    '<path d="M10 10 L24 13 L38 10 L40 26 C38 35 31 40 24 44 C17 40 10 35 8 26 Z" fill="#CFDBDE"/>' +
    '<path d="M14 15 L24 17 L34 15 L35 26 C34 32 30 36 24 40 C18 36 14 32 13 26 Z" fill="#A9BCC0" stroke="none"/>' +
    '<polygon points="24,19 30,26 24,33 18,26" fill="#0F766E"/>' +
    '<polygon points="24,23 27,26 24,29 21,26" fill="#FFD874"/>',
  shield_spikes_color: '<polygon points="9,15 2,19 9,23" fill="#FFD874"/>' +
    '<polygon points="39,15 46,19 39,23" fill="#FFD874"/>' +
    '<polygon points="9,27 3,31 9,35" fill="#FFD874"/>' +
    '<polygon points="39,27 45,31 39,35" fill="#FFD874"/>' +
    '<path d="M24 5 L39 10 L39 25 C39 33 32 39 24 43 C16 39 9 33 9 25 L9 10 Z" fill="#F4B63F"/>' +
    '<path d="M24 9 L35 13 V25 C35 31 30 36 24 39 C18 36 13 31 13 25 V13 Z" fill="#0F766E"/>' +
    '<polygon points="24,16 31,24 24,32 17,24" fill="#FFD874"/>' +
    '<polygon points="24,20 27.5,24 24,28 20.5,24" fill="#FFF3D6" stroke="none"/>',
  shield_square: '<rect x="13" y="5" width="22" height="38" rx="4" fill="#CFDBDE"/>' +
    '<rect x="13" y="5" width="22" height="7" rx="3" fill="#F4B63F"/>' +
    '<rect x="13" y="36" width="22" height="7" rx="3" fill="#F4B63F"/>' +
    '<rect x="22.3" y="11" width="3.4" height="26" fill="#F4B63F"/>' +
    '<polygon points="24,17 31,24 24,31 17,24" fill="#0F766E"/>' +
    '<polygon points="24,21 27,24 24,27 21,24" fill="#FFF3D6" stroke="none"/>' +
    '<polygon points="17,9 19,7 21,9 19,11" fill="#FFF3D6" stroke="none"/>' +
    '<polygon points="27,39 29,37 31,39 29,41" fill="#FFF3D6" stroke="none"/>',
  shield_square_color: '<polygon points="14,5 34,5 39,24 24,45 9,24" fill="#F4B63F"/>' +
    '<polygon points="17,9 31,9 34.5,23 24,38.5 13.5,23" fill="#0F766E"/>' +
    '<polygon points="24,9 24,38.5 13.5,23 17,9" fill="#0B5F59" stroke="none"/>' +
    '<polygon points="24,15 31,24 24,33 17,24" fill="#FFD874"/>' +
    '<polygon points="24,20 27.5,24 24,28 20.5,24" fill="#FFF3D6" stroke="none"/>',

  /* ── 장식(액세서리) 6 ── */
  quiver: '<g transform="rotate(16 24 24)">' +
    '<line x1="19.5" y1="16" x2="19" y2="5" stroke="#C98F58" stroke-width="2.4"/>' +
    '<line x1="24" y1="16" x2="24" y2="4" stroke="#A9713E" stroke-width="2.4"/>' +
    '<line x1="28.5" y1="16" x2="29" y2="5" stroke="#C98F58" stroke-width="2.4"/>' +
    '<polygon points="19,4 13.5,2 13.5,8 19,10" fill="#0F766E"/>' +
    '<polygon points="24,3 18.5,1 18.5,7 24,9" fill="#3BB3A5"/>' +
    '<polygon points="29,4 34.5,2 34.5,8 29,10" fill="#0F766E"/>' +
    '<path d="M14 16 L34 16 L29 45 L19 45 Z" fill="#A9713E"/>' +
    '<path d="M14 16 L26 16 L25 20 L15 20 Z" fill="#7A4E28"/>' +
    '<rect x="13" y="14" width="22" height="4" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="15" y="29" width="18" height="4" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="17" y="37" width="15" height="3" rx="1.5" fill="#0B5F59"/>' +
    '</g>',
  spellbook_closed: '<rect x="35" y="8" width="5" height="32" rx="1.5" fill="#FFF3D6"/>' +
    '<rect x="10" y="5" width="28" height="38" rx="4" fill="#0F766E"/>' +
    '<rect x="10" y="5" width="7" height="38" rx="3" fill="#0B5F59"/>' +
    '<polygon points="30,5 38,5 38,13" fill="#F4B63F"/>' +
    '<polygon points="30,43 38,43 38,35" fill="#F4B63F"/>' +
    '<polygon points="24,16 31,24 24,32 17,24" fill="#FFD874"/>' +
    '<polygon points="24,20 27.5,24 24,28 20.5,24" fill="#FFF3D6" stroke="none"/>' +
    '<rect x="33" y="21" width="10" height="6" rx="2" fill="#F4B63F"/>' +
    '<polygon points="38,22.5 40.5,24 38,25.5 35.5,24" fill="#0F766E" stroke="none"/>',
  spellbook_open: '<polygon points="24,14 5,10 5,38 24,43" fill="#0B5F59"/>' +
    '<polygon points="24,14 43,10 43,38 24,43" fill="#0B5F59"/>' +
    '<polygon points="24,12 8,9 8,36 24,40" fill="#FFF3D6"/>' +
    '<polygon points="24,12 40,9 40,36 24,40" fill="#F2E9D2"/>' +
    '<line x1="24" y1="12" x2="24" y2="40" stroke="#F4B63F" stroke-width="2.4"/>' +
    '<line x1="11" y1="16" x2="20" y2="18" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="11" y1="22" x2="20" y2="24" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="11" y1="28" x2="20" y2="30" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="28" y1="18" x2="37" y2="16" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="28" y1="24" x2="37" y2="22" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="28" y1="30" x2="37" y2="28" stroke="#0F766E" stroke-width="1.6"/>' +
    '<polygon points="24,1 27,5 24,9 21,5" fill="#3BB3A5"/>' +
    '<polygon points="38,3 39.2,5 41.2,5.6 39.2,6.4 38,8.4 36.8,6.4 34.8,5.6 36.8,5" fill="#F4B63F"/>' +
    '<polygon points="10,3 11,4.8 12.8,5.4 11,6.2 10,8 9,6.2 7.2,5.4 9,4.8" fill="#F4B63F"/>',
  smokebomb: '<path d="M24 13 C34 13 41 20 41 29 C41 38 34 44 24 44 C14 44 7 38 7 29 C7 20 14 13 24 13 Z" fill="#263238"/>' +
    '<path d="M14 25 C15 20 18 17 23 16 C19 19 17 22 16 27 Z" fill="#3BB3A5" stroke="none"/>' +
    '<rect x="19" y="8" width="10" height="6" rx="1.5" fill="#6E8489"/>' +
    '<path d="M24 8 C26 5 30 6 31 2" fill="none" stroke="#F4B63F" stroke-width="2.4"/>' +
    '<polygon points="33,0.5 34.2,3.3 37,4.5 34.2,5.7 33,8.5 31.8,5.7 29,4.5 31.8,3.3" fill="#FFD874"/>',
  mug_empty: '<path d="M33 18 H37 Q42 18 42 23 V31 Q42 36 37 36 H33" fill="none" stroke="#1F2933" stroke-width="6"/>' +
    '<path d="M33 18 H37 Q42 18 42 23 V31 Q42 36 37 36 H33" fill="none" stroke="#A9713E" stroke-width="3.2"/>' +
    '<rect x="12" y="13" width="22" height="29" rx="3" fill="#A9713E"/>' +
    '<line x1="19" y1="15" x2="19" y2="40" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="27" y1="15" x2="27" y2="40" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<rect x="12" y="14" width="22" height="4.5" fill="#F4B63F"/>' +
    '<rect x="12" y="35" width="22" height="4.5" fill="#F4B63F"/>' +
    '<rect x="15" y="14" width="16" height="3.5" rx="1.5" fill="#5B3A1E"/>' +
    '<polygon points="23,22 28,27 23,32 18,27" fill="#0F766E"/>',
  mug_full: '<path d="M34 19 H38 Q43 19 43 24 V31 Q43 36 38 36 H34" fill="none" stroke="#1F2933" stroke-width="6"/>' +
    '<path d="M34 19 H38 Q43 19 43 24 V31 Q43 36 38 36 H34" fill="none" stroke="#A9713E" stroke-width="3.2"/>' +
    '<rect x="11" y="14" width="24" height="29" rx="3" fill="#A9713E"/>' +
    '<line x1="18" y1="16" x2="18" y2="41" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="27" y1="16" x2="27" y2="41" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<rect x="11" y="34" width="24" height="4.5" fill="#F4B63F"/>' +
    '<rect x="11" y="15" width="24" height="4" fill="#F4B63F"/>' +
    '<rect x="13" y="15" width="20" height="3" fill="#E0A020" stroke="none"/>' +
    '<path d="M9 14 Q7 8 13 8 Q15 3 21 6 Q26 1 31 6 Q37 5 37 11 Q38 14 35 15 Z" fill="#FFF3D6"/>' +
    '<path d="M14 10 Q16 8 18 9" fill="none" stroke="#E0C98A" stroke-width="1.4"/>' +
    '<polygon points="23,22 29,28 23,34 17,28" fill="#0F766E"/>' +
    '<polygon points="23,25.5 26,28 23,30.5 20,28" fill="#FFD874"/>',

  /* ── 탭 3 (무기 · 방패 · 장식) ── */
  tab_weapon: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,2 29,12 19,12" fill="#F2F7F8"/>' +
    '<rect x="19" y="11" width="10" height="17" fill="#F2F7F8"/>' +
    '<rect x="22" y="11" width="2" height="16" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="12" y="26" width="24" height="6" rx="2.5" fill="#F4B63F"/>' +
    '<rect x="20" y="32" width="8" height="9" fill="#7A4E28"/>' +
    '<rect x="18" y="40" width="12" height="6" rx="2.5" fill="#FFD874"/>' +
    '</g>',
  tab_shield: '<path d="M24 4 L41 9 V23 C41 33 33 40 24 45 C15 40 7 33 7 23 V9 Z" fill="#F4B63F"/>' +
    '<path d="M24 8 L37 12 V23 C37 31 31 37 24 41 C17 37 11 31 11 23 V12 Z" fill="#CFDBDE"/>' +
    '<polygon points="24,16 31,24 24,32 17,24" fill="#0F766E"/>',
  tab_accessory: '<path d="M17 15 Q17 5 24 5 Q31 5 31 15" fill="none" stroke="#1F2933" stroke-width="5"/>' +
    '<path d="M17 15 Q17 5 24 5 Q31 5 31 15" fill="none" stroke="#F4B63F" stroke-width="2.4"/>' +
    '<rect x="10" y="14" width="28" height="29" rx="6" fill="#A9713E"/>' +
    '<path d="M10 20 Q10 14 16 14 H32 Q38 14 38 20 V24 H10 Z" fill="#7A4E28"/>' +
    '<rect x="20" y="22" width="8" height="7" rx="2" fill="#F4B63F"/>' +
    '<polygon points="24,34 30,39 24,44 18,39" fill="#0F766E"/>'
};

function hasIcon(id) { return own(WD_ICONS, String(id)); }
function iconSvg(id, slot) {
  var key = String(id == null ? '' : id);
  if (!own(WD_ICONS, key)) key = own(WD_ICONS, 'tab_' + slot) ? 'tab_' + slot : '';
  if (!key) return '';
  /* v162: 48×48 정사각 viewBox + preserveAspectRatio xMidYMid meet + 1.4 선 폭 — 찌그러짐 0, 모든 방향에서 1:1 */
  return '<svg class="v153-wd-svg" viewBox="0 0 48 48" width="32" height="32" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
    '<g stroke="#1F2933" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">' + WD_ICONS[key] + '</g></svg>';
}


var stats = {
  opens: 0, closes: 0, equips: 0, unequips: 0, tabChanges: 0, broadcasts: 0,
  saves: 0, saveFails: 0, juice: 0, juiceErrors: 0, kaykitErrors: 0, catalogHits: 0,
  listenerErrors: 0, errors: 0, boots: 0, renders: 0, syncs: 0, feedbacks: 0,
  lockedClicks: 0, lockedEquips: 0
};
var activeTab = 'weapon';
var _bound = false;
var _booted = false;
var _listeners = [];

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}
function normSlot(slot) {
  var s = slot == null ? '' : String(slot);
  return own(SLOT_KO, s) ? s : null;
}
function tabIds() { var a = []; for (var i = 0; i < TABS.length; i++) a.push(TABS[i].id); return a; }

/* ================================================================ 1) KayKitCatalog 연동 (유/무 폴백) */
function _kcReady(KC) {
  if (!KC) return false;
  try {
    if (typeof KC.isReady === 'function') return !!KC.isReady();
    return typeof KC.listModels === 'function' || typeof KC.getPack === 'function';
  } catch (e) { stats.kaykitErrors++; return false; }
}
function _catalogModels(slot) {
  var KC = root.KayKitCatalog;
  if (!KC || !_kcReady(KC)) return null;
  try {
    var list = null;
    if (typeof KC.listModels === 'function') list = KC.listModels(PACK_ID, { category: slot });
    if (!list || !list.length) {
      /* listModels 가 필터를 무시하는 구현이면 getPack 에서 직접 거른다 */
      var pk = (typeof KC.getPack === 'function') ? KC.getPack(PACK_ID) : null;
      if (pk && pk.models && pk.models.length) {
        list = [];
        for (var i = 0; i < pk.models.length; i++) {
          if (pk.models[i] && pk.models[i].category === slot) list.push(pk.models[i]);
        }
      }
    }
    return (list && list.length) ? list : null;
  } catch (e) { stats.kaykitErrors++; return null; }
}
function copyItem(base, model, slot) {
  var s = slot || base.slot;
  var file = (model && model.file) || base.file || (PACK_ID + '/' + base.id + '.gltf');
  var path = (model && model.path) ? model.path : (CATALOG_ROOT + file);
  var tags = (model && model.tags && model.tags.length) ? model.tags.slice() : [];
  return {
    slot: s, id: base.id,
    name: base.name || (model && model.name) || base.id,
    en: base.en || (model && model.name) || base.id,
    emoji: base.emoji || TAB_BY_ID[s].emoji,
    file: file, path: path, tags: tags,
    nameEn: (model && model.name) || base.en || base.id
  };
}
function itemsFor(slot) {
  var s = normSlot(slot);
  if (!s) return [];
  var base = STATIC_BY_SLOT[s];
  var models = _catalogModels(s);
  var out = [], seen = {}, i;
  if (models) {
    var byId = {};
    for (i = 0; i < models.length; i++) {
      var m = models[i];
      if (m && m.id != null) byId[String(m.id)] = m;
    }
    for (i = 0; i < base.length; i++) {
      var sb = base[i];
      out.push(copyItem(sb, byId[sb.id] || null, s));
      seen[sb.id] = 1;
    }
    for (i = 0; i < models.length; i++) {
      var mo = models[i];
      var mid = mo && mo.id != null ? String(mo.id) : '';
      if (!mid || seen[mid]) continue;
      seen[mid] = 1;
      out.push(copyItem({ id: mid, name: mo.name || mid, en: mo.name || mid, emoji: TAB_BY_ID[s].emoji, file: null }, mo, s));
    }
    stats.catalogHits++;
    return out;
  }
  for (i = 0; i < base.length; i++) out.push(copyItem(base[i], null, s));
  return out;
}
function getItem(slot, id) {
  var s = normSlot(slot);
  if (!s || id == null) return null;
  var key = String(id);
  var list = itemsFor(s);
  for (var i = 0; i < list.length; i++) if (list[i].id === key) return list[i];
  return null;
}
function hasItem(slot, id) { return !!getItem(slot, id); }

/* ================================================================ 1-b) v162 직업 전용 + 실제 보유 판정 (순수·무해)
   currentClass() = D.game.hero.cls (없거나 이상하면 knight) · classKo() = 표시 이름
   ownedOverride = null 이면 '내 직업이 쓸 수 있는 아이템 = 보유' · setOwned([...ids]) 로 보유 목록 지정 가능 */
var ownedOverride = null;
function currentHero() {
  var g = _game();
  var h = g && g.hero;
  return (h && typeof h === 'object' && !Array.isArray(h)) ? h : null;
}
function currentClass() {
  var h = currentHero();
  var c = h && typeof h.cls === 'string' ? h.cls : 'knight';
  return own(CLASS_KO_FALLBACK, c) ? c : 'knight';
}
function classKo(cls) {
  var c = cls == null ? currentClass() : String(cls);
  var hc = (D.HERO_CLASSES && D.HERO_CLASSES[c]) || null;
  return (hc && hc.ko) || CLASS_KO_FALLBACK[c] || c;
}
function classAllows(slot, id, cls) {
  var s = normSlot(slot);
  if (!s || id == null) return false;
  var tbl = CLASS_ITEMS[s];
  if (!tbl) return true;
  var key = String(id);
  if (!own(tbl, key)) return true;          /* 카탈로그 전용 추가 모델 등 표에 없는 id 는 전 직업 허용 */
  var c = cls == null ? currentClass() : String(cls);
  return tbl[key].indexOf(c) >= 0;
}
function setOwned(list) {
  ownedOverride = Array.isArray(list) ? list.map(String) : null;
  return ownedIds();
}
function isOwned(slot, id, cls) {
  return itemAccess(slot, id, cls).owned;
}
function ownedIds(slot, cls) {
  var c = cls == null ? currentClass() : String(cls);
  var s = slot ? normSlot(slot) : null;
  var slots = s ? [s] : SLOTS;
  var out = [];
  for (var i = 0; i < slots.length; i++) {
    var list = itemsFor(slots[i]);
    for (var j = 0; j < list.length; j++) {
      var id = list[j].id;
      var ok = ownedOverride ? ownedOverride.indexOf(String(id)) >= 0 : classAllows(slots[i], id, c);
      if (ok && out.indexOf(id) < 0) out.push(id);
    }
  }
  return out;
}
function itemAccess(slot, id, cls) {
  var s = normSlot(slot);
  var c = cls == null ? currentClass() : String(cls);
  var out = { slot: s, id: id == null ? null : String(id), cls: c, classOk: false, owned: false, usable: false, locked: false, reason: '', label: '' };
  if (!s || id == null) return out;
  out.classOk = classAllows(s, id, c);
  out.owned = ownedOverride ? ownedOverride.indexOf(String(id)) >= 0 : out.classOk;
  out.usable = out.classOk && out.owned;
  out.locked = !out.usable;
  if (!out.classOk) { out.reason = 'class'; out.label = LOCK_LABEL['class']; }
  else if (!out.owned) { out.reason = 'owned'; out.label = LOCK_LABEL.owned; }
  return out;
}

function source() {
  var KC = root.KayKitCatalog;
  if (!KC || !_kcReady(KC)) return 'static';
  try {
    for (var i = 0; i < SLOTS.length; i++) {
      var m = _catalogModels(SLOTS[i]);
      if (m && m.length) return 'catalog';
    }
  } catch (e) { stats.kaykitErrors++; }
  return 'static';
}
function counts() {
  var c = { weapon: 0, shield: 0, accessory: 0, total: 0 };
  for (var i = 0; i < SLOTS.length; i++) {
    c[SLOTS[i]] = itemsFor(SLOTS[i]).length;
    c.total += c[SLOTS[i]];
  }
  return c;
}
function catalogInfo() {
  var KC = root.KayKitCatalog;
  var src = source();
  return {
    source: src,
    ready: src === 'catalog',
    pack: PACK_ID,
    counts: counts(),
    hasCatalog: !!KC,
    total: counts().total
  };
}
function primeKaykit() {
  var KC = root.KayKitCatalog;
  if (!KC) return false;
  try {
    if (_kcReady(KC)) return true;
    if (typeof KC.loadCatalog === 'function') {
      var p = KC.loadCatalog();
      if (p && typeof p.then === 'function') {
        try {
          p.then(function () { try { if (isOpen()) render(); } catch (e) {} }, function () {});
        } catch (e) {}
      }
    }
  } catch (e) { stats.kaykitErrors++; }
  return false;
}

/* ================================================================ 2) 세이브 — D.game.wardrobe 하위 키만 (SAVE_KEY/SAVE_VERSION 불변) */
function defaultState() {
  return { weapon: null, shield: null, accessory: null };
}
var defaultWardrobeState = defaultState;

function _game() {
  var g = null;
  try { g = D.game; } catch (e) {}
  return (g && typeof g === 'object' && !Array.isArray(g)) ? g : null;
}

function ensureState() {
  var g = _game();
  if (!g) return defaultState();
  var w = g[SUBKEY];
  if (!w || typeof w !== 'object' || Array.isArray(w)) w = g[SUBKEY] = defaultState();
  for (var i = 0; i < SLOTS.length; i++) {
    var s = SLOTS[i];
    var v = w[s];
    if (typeof v !== 'string' || !v || !isValidForSlot(s, v)) w[s] = null;
  }
  /* 알 수 없는 키는 남겨두지 않는다 — { weapon, shield, accessory } 3키로 정규화 */
  for (var k in w) {
    if (own(w, k) && k !== 'weapon' && k !== 'shield' && k !== 'accessory') { try { delete w[k]; } catch (e) {} }
  }
  return w;
}
function isValidForSlot(slot, id) {
  if (own(STATIC_ID[slot], id)) return true;
  /* 카탈로그에만 있는 추가 모델도 허용 */
  try {
    var m = _catalogModels(slot);
    if (m) for (var i = 0; i < m.length; i++) if (m[i] && String(m[i].id) === id) return true;
  } catch (e) {}
  return false;
}

function persist() {
  try {
    if (typeof D.save === 'function') {
      var ok = D.save();
      if (ok === false) { stats.saveFails++; return false; }
      stats.saves++;
      return true;
    }
  } catch (e) { stats.errors++; stats.saveFails++; }
  return false;
}

function getEquipped() {
  var st = ensureState();
  return {
    weapon: typeof st.weapon === 'string' ? st.weapon : null,
    shield: typeof st.shield === 'string' ? st.shield : null,
    accessory: typeof st.accessory === 'string' ? st.accessory : null
  };
}
function equippedItem(slot) {
  var s = normSlot(slot);
  if (!s) return null;
  var id = getEquipped()[s];
  return id ? getItem(s, id) : null;
}

/* ================================================================ 3) SfxJuice 안전 호출 · 이벤트 · 구독 */
function juice(name) {
  try {
    var sj = root.SfxJuice;
    if (!sj) return false;
    var fn = sj[name];
    if (typeof fn === 'function') {
      try { fn(); stats.juice++; return true; } catch (e1) { stats.juiceErrors++; return false; }
    }
    if (typeof sj.play === 'function') {
      try { sj.play(name); stats.juice++; return true; } catch (e2) { stats.juiceErrors++; return false; }
    }
    return false;
  } catch (e) { stats.juiceErrors++; return false; }
}

function broadcast(action, slot, id, item, prev) {
  var detail = {
    type: 'wardrobe', action: action, slot: slot, tab: slot,
    id: id == null ? null : String(id),
    item: item ? { slot: item.slot, id: item.id, name: item.name, en: item.en, emoji: item.emoji, file: item.file, path: item.path } : null,
    prev: prev == null ? null : String(prev),
    equipped: getEquipped(),
    at: Date.now(), source: 'wardrobe'
  };
  try {
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      try { ev = new root.CustomEvent('cpl:wardrobe', { detail: detail }); } catch (e) { ev = null; }
    }
    if (!ev && root.document && typeof root.document.createEvent === 'function') {
      ev = root.document.createEvent('CustomEvent');
      ev.initCustomEvent('cpl:wardrobe', false, false, detail);
    }
    if (!ev) ev = { type: 'cpl:wardrobe', detail: detail };
    if (typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
    stats.broadcasts++;
  } catch (e) { stats.errors++; }
  return detail;
}

function notifyListeners(detail) {
  for (var i = 0; i < _listeners.length; i++) {
    try { _listeners[i](detail); } catch (e) { stats.listenerErrors++; }
  }
}
function subscribe(fn) {
  if (typeof fn !== 'function') return function () {};
  _listeners.push(fn);
  return function () {
    var i = _listeners.indexOf(fn);
    if (i >= 0) _listeners.splice(i, 1);
  };
}

/* ================================================================ 4) 장착 / 해제 / 탭 */
/* v157: 가벼운 인라인 피드백 — 푸터 자리 위에 1.8초 표시(레이아웃 변화 0 · aria-live polite) */
var _fbTimer = null;
function feedback(msg, kind) {
  var doc = root.document;
  var fb = doc && doc.getElementById ? doc.getElementById('v153WdFeedback') : null;
  if (!fb) return false;
  try {
    if (_fbTimer) { try { clearTimeout(_fbTimer); } catch (e) {} _fbTimer = null; }
    fb.textContent = msg == null ? '' : String(msg);
    fb.setAttribute('data-kind', kind || 'equip');
    if (!msg) { fb.classList.remove('show'); return false; }
    fb.classList.add('show');
    stats.feedbacks++;
    _fbTimer = setTimeout(function () {
      _fbTimer = null;
      try { fb.classList.remove('show'); } catch (e) {}
    }, 1800);
    return true;
  } catch (e) { stats.errors++; return false; }
}
function clearFeedback() {
  if (_fbTimer) { try { clearTimeout(_fbTimer); } catch (e) {} _fbTimer = null; }
  try { feedback('', 'equip'); } catch (e) {}
}

function syncBodyAttrs(doc) {
  doc = doc || root.document;
  var body = doc && doc.body;
  if (!body || typeof body.setAttribute !== 'function') return false;
  var eq = getEquipped();
  try {
    for (var i = 0; i < SLOTS.length; i++) {
      var s = SLOTS[i];
      body.setAttribute('data-v153-' + s, eq[s] || 'none');
    }
    body.setAttribute('data-v153-wardrobe', (eq.weapon || eq.shield || eq.accessory) ? 'on' : 'off');
    stats.syncs++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function refreshUi() {
  if (isOpen()) render();
  else { try { renderSummary(); } catch (e) {} }
}

function equip(slot, id) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  if (id === null || id === undefined || id === '') return unequip(s);
  var key = String(id);
  var item = getItem(s, key);
  if (!item) return { ok: false, reason: 'unknown-item', slot: s, id: key };
  /* v162: 직업 전용/보유 필터 — 잠긴 아이템은 장착 거부(저장/이벤트/소리 0) */
  var acc = itemAccess(s, key);
  if (!acc.usable) {
    stats.lockedEquips++;
    return {
      ok: false, reason: 'locked', lock: acc.reason, label: acc.label,
      slot: s, id: key, cls: acc.cls, classKo: classKo(acc.cls), item: item
    };
  }
  var st = ensureState();
  var prev = typeof st[s] === 'string' ? st[s] : null;
  var changed = prev !== key;
  st[s] = key;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('equip', s, key, item, prev);
  notifyListeners(detail);
  if (changed) { stats.equips++; juice('upgrade'); feedback('✓ ' + item.name + ' 장착 완료', 'equip'); }
  else feedback('이미 장착 중 — ' + item.name, 'info');
  return {
    ok: true, action: 'equip', slot: s, id: key, item: item,
    changed: changed, saved: saved, equipped: getEquipped(), detail: detail
  };
}

function unequip(slot) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  var st = ensureState();
  var prev = typeof st[s] === 'string' ? st[s] : null;
  if (!prev) {
    return { ok: true, action: 'unequip', slot: s, id: null, changed: false, saved: false, equipped: getEquipped() };
  }
  st[s] = null;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('unequip', s, null, null, prev);
  notifyListeners(detail);
  stats.unequips++;
  juice('uiClick');
  var prevItem = getItem(s, prev);
  feedback('✓ ' + (prevItem ? prevItem.name : '장착') + ' 해제 완료', 'unequip');
  return { ok: true, action: 'unequip', slot: s, id: null, prev: prev, changed: true, saved: saved, equipped: getEquipped(), detail: detail };
}

function unequipAll() {
  var st = ensureState();
  var had = false;
  for (var i = 0; i < SLOTS.length; i++) if (st[SLOTS[i]]) had = true;
  if (!had) return { ok: true, changed: false, equipped: getEquipped() };
  var prev = getEquipped();
  for (var j = 0; j < SLOTS.length; j++) st[SLOTS[j]] = null;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('unequip', 'all', null, null, null);
  detail.prevEquipped = prev;
  notifyListeners(detail);
  stats.unequips++;
  juice('uiClick');
  feedback('✓ 전체 장착 해제 완료', 'unequip');
  return { ok: true, action: 'unequip-all', changed: true, saved: saved, equipped: getEquipped(), detail: detail };
}

function toggleEquip(slot, id) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  var key = id == null ? '' : String(id);
  if (key && getEquipped()[s] === key) return unequip(s);
  return equip(s, key);
}

function getTab() { return activeTab; }
function setTab(tab, opts) {
  var t = tab == null ? '' : String(tab);
  if (!own(TAB_BY_ID, t)) return false;
  var changed = t !== activeTab;
  activeTab = t;
  if (changed) stats.tabChanges++;
  if (!opts || opts.juice !== false) juice('uiTab');
  try { render(); } catch (e) { stats.errors++; }
  return true;
}

/* ================================================================ 5) DOM — CSS 자동 주입 · 모달 골격 */
function installCss(doc) {
  doc = doc || root.document;
  if (!doc || !doc.head) return null;
  var ex = doc.getElementById(STYLE_ID);
  if (ex) return ex;
  var link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.id = STYLE_ID;
  link.href = CSS_HREF;
  link.setAttribute('data-v153-wd', '1');
  doc.head.appendChild(link);
  return link;
}

var SVG_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
  '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

function modalHTML() {
  return '' +
    '<div class="v153-wd-sheet" id="v153WdSheet" role="dialog" aria-modal="true" aria-labelledby="v153WdTitle">' +
      '<header class="v153-wd-head">' +
        '<div class="v153-wd-titlewrap">' +
          '<span class="v153-wd-kicker">ADVENTURER WARDROBE</span>' +
          '<h2 class="v153-wd-title" id="v153WdTitle">모험가 옷장</h2>' +
        '</div>' +
        '<button type="button" id="v153WdClose" class="v153-wd-close" aria-label="닫기">' + SVG_X + '</button>' +
      '</header>' +
      '<div class="v153-wd-tabs" id="v153WdTabs" role="tablist" aria-label="옷장 분류"></div>' +
      '<div class="v153-wd-eqbar" id="v153WdEqBar">' +
        '<span class="v153-wd-eqlabel">현재 장착</span>' +
        '<span class="v153-wd-eqtext" id="v153WdEqText">무기 · 비어 있음</span>' +
        '<button type="button" id="v153WdUnequip" class="v153-wd-unequip" data-slot="weapon" aria-disabled="true" disabled>장착 해제</button>' +
      '</div>' +
      '<div class="v153-wd-grid" id="v153WdGrid" role="list" aria-label="장착 목록"></div>' +
      '<p class="v153-wd-foot" id="v153WdFoot">' +
        '<span class="v153-wd-footbase" id="v153WdFootBase">고르면 바로 내 캐릭터에 적용돼요</span>' +
        '<span class="v153-wd-feedback" id="v153WdFeedback" role="status" aria-live="polite"></span>' +
      '</p>' +
    '</div>';
}

function ensureDom(doc) {
  doc = doc || root.document;
  if (!doc || !doc.body) return null;
  installCss(doc);
  var modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'v9-modal v153-wd-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = modalHTML();
    doc.body.appendChild(modal);
  }
  return { modal: modal };
}

/* ================================================================ 6) 렌더 — 탭 · 현재 장착 · 그리드 */
function renderTabs() {
  var doc = root.document;
  var wrap = doc && doc.getElementById ? doc.getElementById('v153WdTabs') : null;
  if (!wrap) return false;
  var c = counts();
  var html = '';
  for (var i = 0; i < TABS.length; i++) {
    var t = TABS[i];
    var on = t.id === activeTab;
    html += '<button type="button" class="v153-wd-tab' + (on ? ' active' : '') + '" data-tab="' + t.id + '"' +
      ' role="tab" id="v153WdTab-' + t.id + '" aria-selected="' + (on ? 'true' : 'false') + '"' +
      ' aria-controls="v153WdGrid" tabindex="' + (on ? '0' : '-1') + '">' +
      '<span class="v153-wd-tabemoji" aria-hidden="true">' + iconSvg('tab_' + t.id, t.id) + '</span>' +
      '<span class="v153-wd-tablabel">' + esc(t.label) + '</span>' +
      '<span class="v153-wd-count">' + (c[t.id] || 0) + '</span>' +
      '</button>';
  }
  wrap.innerHTML = html;
  return true;
}

function renderSummary() {
  var doc = root.document;
  var txt = doc && doc.getElementById ? doc.getElementById('v153WdEqText') : null;
  var btn = doc && doc.getElementById ? doc.getElementById('v153WdUnequip') : null;
  if (!txt && !btn) return false;
  var eq = getEquipped();
  var cur = eq[activeTab];
  var item = cur ? getItem(activeTab, cur) : null;
  if (txt) txt.textContent = SLOT_KO[activeTab] + ' · ' + (item ? item.name : '비어 있음');
  if (btn) {
    btn.setAttribute('data-slot', activeTab);
    btn.setAttribute('aria-disabled', cur ? 'false' : 'true');
    try { btn.disabled = !cur; } catch (e) {}
    if (cur) btn.removeAttribute('disabled'); else btn.setAttribute('disabled', '');
  }
  return true;
}

function cardHtml(it, on, acc) {
  var locked = !!(acc && acc.locked);
  var cls = 'v153-wd-card' + (on ? ' equipped' : '') + (locked ? ' locked' : ' usable');
  if (!locked) {
    return '<button type="button" class="' + cls + '"' +
      ' role="listitem" data-slot="' + esc(it.slot) + '" data-id="' + esc(it.id) + '" data-access="usable"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
      ' aria-label="' + esc(it.name + (on ? ' — 장착 중, 다시 누르면 해제' : ' — 장착')) + '">' +
      '<span class="v153-wd-ico" aria-hidden="true">' + iconSvg(it.id, it.slot) + '</span>' +
      '<span class="v153-wd-name">' + esc(it.name) + '</span>' +
      '<span class="v153-wd-sub">' + esc(it.en) + '</span>' +
      (on ? '<span class="v153-wd-check" aria-hidden="true">장착 중</span>' : '') +
      '</button>';
  }
  return '<button type="button" class="' + cls + '"' +
    ' role="listitem" data-slot="' + esc(it.slot) + '" data-id="' + esc(it.id) + '" data-access="locked" data-locked="' + esc(acc.reason) + '"' +
    ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-disabled="true"' +
    ' aria-label="' + esc(it.name + ' — ' + acc.label + ', 사용할 수 없음') + '">' +
    '<span class="v153-wd-ico" aria-hidden="true">' + iconSvg(it.id, it.slot) + '</span>' +
    '<span class="v153-wd-name">' + esc(it.name) + '</span>' +
    '<span class="v153-wd-sub">' + esc(it.en) + '</span>' +
    '<span class="v153-wd-lock" aria-hidden="true">' + LOCK_SVG + '</span>' +
    '<span class="v153-wd-lockmsg">' + esc(acc.label) + '</span>' +
    '</button>';
}

function renderGrid() {
  var doc = root.document;
  var grid = doc && doc.getElementById ? doc.getElementById('v153WdGrid') : null;
  if (!grid) return false;
  var list = itemsFor(activeTab);
  var eq = getEquipped()[activeTab] || null;
  var cls = currentClass();
  var ko = classKo(cls);
  var usable = [], locked = [];
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    var acc = itemAccess(it.slot, it.id, cls);
    if (acc.usable) usable.push({ it: it, acc: acc }); else locked.push({ it: it, acc: acc });
  }
  var html = '';
  /* 사용 가능 구역 — 현재 직업 + 보유 아이템이 항상 맨 위 */
  html += '<div class="v153-wd-sec usable" role="presentation">' +
    '<span class="v153-wd-secbar" aria-hidden="true"></span>' +
    '<span class="v153-wd-sectitle">사용 가능</span>' +
    '<span class="v153-wd-secmeta">' + esc(ko) + ' · ' + usable.length + '</span></div>';
  for (var u = 0; u < usable.length; u++) html += cardHtml(usable[u].it, usable[u].it.id === eq, usable[u].acc);
  if (usable.length === 0) {
    html += '<p class="v153-wd-empty">' + esc(ko) + '가 쓸 수 있는 아이템이 아직 없어요</p>';
  }
  if (locked.length) {
    html += '<div class="v153-wd-sec locked" role="presentation">' +
      '<span class="v153-wd-secbar" aria-hidden="true"></span>' +
      '<span class="v153-wd-sectitle">잠금</span>' +
      '<span class="v153-wd-secmeta">' + locked.length + '</span></div>';
    for (var l = 0; l < locked.length; l++) html += cardHtml(locked[l].it, locked[l].it.id === eq, locked[l].acc);
  }
  grid.innerHTML = html;
  grid.setAttribute('data-tab', activeTab);
  grid.setAttribute('data-source', source());
  grid.setAttribute('data-cls', cls);
  grid.setAttribute('data-usable', String(usable.length));
  grid.setAttribute('data-locked', String(locked.length));
  return true;
}

function lockedClick(slot, id) {
  var s = normSlot(slot);
  if (!s || id == null) return { ok: false, reason: 'unknown-slot' };
  var item = getItem(s, id);
  var acc = itemAccess(s, id);
  if (!item) return { ok: false, reason: 'unknown-item' };
  if (acc.usable) return toggleEquip(s, id);
  stats.lockedClicks++;
  juice('uiClick');
  var msg = acc.reason === 'owned' ? (item.name + ' — 아직 미보유') : (item.name + ' — 다른 직업 전용');
  feedback(msg, 'lock');
  return { ok: false, reason: 'locked', lock: acc.reason, label: acc.label, slot: s, id: String(id), cls: acc.cls, item: item };
}

function render() {
  ensureDom();
  renderTabs();
  renderSummary();
  renderGrid();
  stats.renders++;
  return true;
}

/* ================================================================ 7) 모달 open / close / toggle */
function isOpen() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  return !!(m && m.classList && m.classList.contains('open'));
}

function open(opts) {
  opts = opts || {};
  ensureDom();
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  if (opts.tab != null && own(TAB_BY_ID, String(opts.tab))) activeTab = String(opts.tab);
  render();
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  stats.opens++;
  syncBodyAttrs();
  primeKaykit();
  if (opts.focus !== false) {
    try {
      var target = m.querySelector ? (m.querySelector('.v153-wd-card.equipped') || m.querySelector('.v153-wd-tab.active') || m.querySelector('.v153-wd-card')) : null;
      if (target && typeof target.focus === 'function') target.focus();
    } catch (e) {}
  }
  return true;
}

function close() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  var was = m.classList.contains('open');
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  if (was) stats.closes++;
  try { clearFeedback(); } catch (e) {}
  return was;
}

function toggle(opts) { return isOpen() ? (close(), false) : open(opts); }

/* ================================================================ 8) 이벤트 바인딩 */
function bindEvents() {
  if (_bound) return true;
  var doc = root.document;
  if (!doc) return false;
  ensureDom(doc);
  var modal = doc.getElementById(MODAL_ID);
  if (modal) {
    modal.onclick = function (e) {
      var t = e && e.target;
      if (!t) return;
      if (t === modal) { close(); return; }
      if (t.closest) {
        if (t.closest('#v153WdClose')) { close(); return; }
        var tab = t.closest('.v153-wd-tab[data-tab]');
        if (tab) { setTab(tab.getAttribute('data-tab')); return; }
        if (t.closest('#v153WdUnequip')) { unequip(activeTab); return; }
        var card = t.closest('.v153-wd-card[data-id]');
        if (card) {
          var slot = card.getAttribute('data-slot') || activeTab;
          var id = card.getAttribute('data-id');
          if (card.getAttribute('data-access') === 'locked' || card.classList.contains('locked')) lockedClick(slot, id);
          else toggleEquip(slot, id);
          return;
        }
      }
    };
  }
  try {
    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      var k = e && (e.key || e.keyCode);
      if (k === 'Escape' || k === 'Esc' || k === 27) {
        close();
        if (e.preventDefault) e.preventDefault();
      }
    });
  } catch (e) {}
  _bound = true;
  return true;
}

/* ================================================================ 9) 데이터 훅 — defaultGame · load · reset (중복 래핑 0) */
function hookDataApi() {
  var changed = false;
  try {
    if (typeof D.defaultGame === 'function' && !D.defaultGame.__v153wd) {
      var odg = D.defaultGame;
      var wdg = function () {
        var g = odg.apply(this, arguments);
        try {
          if (g && typeof g === 'object' && (!g[SUBKEY] || typeof g[SUBKEY] !== 'object' || Array.isArray(g[SUBKEY]))) {
            g[SUBKEY] = defaultState();
          }
        } catch (e) { stats.errors++; }
        return g;
      };
      wdg.__v153wd = true; wdg.__v153wdOrig = odg;
      D.defaultGame = wdg; changed = true;
    }
    if (typeof D.load === 'function' && !D.load.__v153wd) {
      var oldLoad = D.load;
      var wload = function () {
        var ok = false;
        try { ok = oldLoad.apply(this, arguments); } catch (e) {}
        try { ensureState(); syncBodyAttrs(); if (isOpen()) render(); } catch (e2) { stats.errors++; }
        return ok;
      };
      wload.__v153wd = true; wload.__v153wdOrig = oldLoad;
      D.load = wload; changed = true;
    }
    if (typeof D.reset === 'function' && !D.reset.__v153wd) {
      var oldReset = D.reset;
      var wreset = function () {
        var r = oldReset.apply(this, arguments);
        try { ensureState(); syncBodyAttrs(); if (isOpen()) render(); } catch (e) { stats.errors++; }
        return r;
      };
      wreset.__v153wd = true; wreset.__v153wdOrig = oldReset;
      D.reset = wreset; changed = true;
    }
  } catch (e) { stats.errors++; }
  return changed;
}
var wrapSaveModel = hookDataApi;

/* ================================================================ 10) 부팅 */
function boot() {
  hookDataApi();
  installCss();
  ensureDom();
  bindEvents();
  try { ensureState(); } catch (e) { stats.errors++; }
  try { syncBodyAttrs(); } catch (e) {}
  try { if (isOpen()) render(); } catch (e) {}
  primeKaykit();
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 11) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  STYLE_ID: STYLE_ID,
  CSS_HREF: CSS_HREF,
  MODAL_ID: MODAL_ID,
  SUBKEY: SUBKEY,
  PACK_ID: PACK_ID,
  SLOTS: SLOTS.slice(),
  SLOT_KO: SLOT_KO,
  TABS: TABS,
  stats: stats,
  tabIds: tabIds,
  iconSvg: iconSvg,
  itemsFor: itemsFor,
  items: itemsFor,
  getItem: getItem,
  hasItem: hasItem,
  /* v162: 직업 전용 + 보유 필터 공개 API */
  ALL_CLASSES: ALL_CLASSES.slice(),
  CLASS_ITEMS: CLASS_ITEMS,
  LOCK_LABEL: LOCK_LABEL,
  currentClass: currentClass,
  classKo: classKo,
  classAllows: classAllows,
  itemAccess: itemAccess,
  isOwned: isOwned,
  ownedIds: ownedIds,
  setOwned: setOwned,
  lockedClick: lockedClick,
  lockSvg: function () { return LOCK_SVG; },
  counts: counts,
  source: source,
  catalogInfo: catalogInfo,
  primeKaykit: primeKaykit,
  defaultState: defaultState,
  defaultWardrobeState: defaultState,
  ensureState: ensureState,
  getEquipped: getEquipped,
  equippedItem: equippedItem,
  equip: equip,
  unequip: unequip,
  unequipAll: unequipAll,
  toggleEquip: toggleEquip,
  getTab: getTab,
  activeTab: getTab,
  setTab: setTab,
  syncBodyAttrs: syncBodyAttrs,
  installCss: installCss,
  ensureDom: ensureDom,
  render: render,
  renderTabs: renderTabs,
  renderSummary: renderSummary,
  renderGrid: renderGrid,
  feedback: feedback,
  clearFeedback: clearFeedback,
  open: open,
  close: close,
  toggle: toggle,
  isOpen: isOpen,
  bindEvents: bindEvents,
  hookDataApi: hookDataApi,
  wrapSaveModel: wrapSaveModel,
  subscribe: subscribe,
  onChange: subscribe,
  boot: boot
};
root.Wardrobe = API;
D.Wardrobe = API;
D.V153Wardrobe = API;

/* ---- 세이브 래핑은 스크립트 실행 즉시 (petland.js 의 DOMContentLoaded 부팅 → D.load 보다 먼저!) ---- */
try { hookDataApi(); } catch (e) {}
try { if (_game()) ensureState(); } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
