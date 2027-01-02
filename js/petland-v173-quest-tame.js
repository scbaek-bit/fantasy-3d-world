/* ============================================================================
   📜 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=184 — v173 병렬 3
   메인 퀘스트 8단계 체인 · 레벨별 해금 로드맵 · 몬스터 펫 테이밍 (window.QuestTame / CPL.QuestTame)
   ────────────────────────────────────────────────────────────────────────────
   배경 (사용자 #70601 · #70588)
     "본게임은 내가 레벨업을 해야 하는 이유가 스토리 퀘스트 이런게 아에 없어 그리고 펫 수집도
      몬스터도 특정 조건 충족하면 몬스터도 펫으로 만들게 등 아니 재미 요소 ㅠㅠ"
     "게임들이 연관성 유기적인 관계들이 없고"

   ■ 1) 마을 NPC 기반 메인 퀘스트 체인 — 8단계 (마을 · 들판 · 오락실 · 항구 · 전초기지 · 길드 · 던전 연쇄)
       q1  모카(카페 바리스타)   — 마을 상인에게 인사 + 카페 메뉴 보기      → 코인 80 · 간식 2 · 경험치 30
       q2  무쇠(장비 상인)       — 햇살 들판 몬스터 3마리 처치               → 무기 강화석 2 · 경험치 40 · Lv.2 해금(외곽 표지판)
       q3  루미(펫 관리소)       — 첫 몬스터 테이밍 성공                     → 포획 간식 3 · 경험치 40 · Lv.3 해금(포획기 강화)
       q4  밀리(오락실)          — 스위트 팡팡! 또는 타일 트리오! 1판        → 오락실 티켓 3 · 카페 재료 3 · 경험치 30
       q5  하늘(항구)            — 오션 먹방! 1판                           → 진화 사탕 2 · 경험치 50 · Lv.5 해금(서리 설원 추천)
       q6  아엘(전초기지)        — 팡팡 러시! 또는 몬스터 웨이브! 1판        → 스킬북 1 · 코인 150 · 경험치 50
       q7  몽글이(길드장)        — 모험가 Lv.6 달성 + 서리 설원/고대 유적 탐험 → 희귀 포획 간식 1 · 전설 뽑기권 1 · 경험치 80
       q8  달이(마을 원로)       — 펫 3종 보유 + 고대 던전 도전               → 칭호 「팡팡 마스터」 · 코인 500 · 황금알 1 · 경험치 100
     · 퀘스트는 순서대로만 진행(선형 체인) · 각 단계의 모든 세부 목표(step)를 채우면 자동 완료 → 보상 즉시 지급 → 다음 단계 열림.
     · 진행은 실제 게임 훅을 감싸서 자동 기록(D.arcadeResult · W.enterDungeon · W.cafeServeVisitor · W.cafeInteract · D.addHeroXp ·
       W.wildV93.pool 처치 폴링 · VillageLife.walkersInfo 근접 인사 · 플레이어 좌표 탐험 판정) + notify(type, n, meta) 공개 API.

   ■ 2) 레벨별 해금 로드맵 (LEVEL_UNLOCKS) — "다음 레벨 목표가 한눈에"
       Lv.1 마을 · 햇살 들판 / Lv.2 장비 강화 · 외곽 표지판 / Lv.3 몬스터 포획기 강화 /
       Lv.5 스킬 슬롯 확장 · 서리 설원 추천 / Lv.8 고대 던전 · 보스전 / Lv.12 고대 유적 마스터
     · 모험가 레벨(D.game.hero.lvl)이 오르면 자동 해금(syncLevel) · 퀘스트 보상으로도 해금(q2·q3·q5) · 중복 해금 0.
     · 해금 시 토스트 + SfxJuice.upgrade() + window 'cpl:unlock' 이벤트 · QuestTame.isUnlocked(key) 로 다른 모듈이 읽는다.

   ■ 3) 몬스터 펫 테이밍 (canTame · tryTame · getTamedDex)
       야생 몬스터(M.src · M.hp/M.maxHp)가 아래 중 하나를 충족하면 포획 가능(골드 림 배지 "포획 가능!"):
         ① HP 35% 이하  (hpOk)
         ② 같은 종 3회 처치  (killOk — 겁을 먹어 길들여짐)
         ③ 선호 간식 사용  (snackOk — offerSnack(mob, snackId) / tryTame(mob, { snackId }))
       · tryTame(mob, { snackId?, rng?, force?, free? }) → 포획 간식(퀘스트 재화) 1개 → 없으면 게임 간식(g.snacks) 1개 소비.
         성공 확률 — 선호 간식 100% · 같은 종 3회 80% · HP 35% 이하 65% (+ Lv.3 포획기 강화 해금 시 +10%p).
       · 성공 시 → 테이밍 도감(D.game.questTame.tameDex[src]) 영구 등록 + D.grantPet(종족 펫) 로 내 펫 목록(captured)에 합류
         (이미 보유 중이면 진화 사탕 +1) + g.tamed +1 + SfxJuice 팡파르(upgrade·eggHatch) + 토스트 + 'cpl:tame' 이벤트.
       · 실패 시 간식만 소모 — "아쉽다! 「…」가 달아났어요…". 이미 등록한 종은 reason 'alreadyTamed'.

   ■ 4) 초슬림 원신 톤 UI (style-v173-quest-tame.css — index.html 최후미 link 1줄 + 이 스크립트 1줄)
       · 좌상단 미니맵 → 채팅·펫 2버튼 바로 아래(v177·44652) 1줄 퀘스트 트래커 #qtChip (퀘스트 아이콘 + 목표 + 진행도 2/3 + Lv.2 해금 뱃지, 기본 컴팩트 · max-width min(215px, 56vw)).
       · 탭하면 원신 다크 슬레이트 + 골드 림 드로어 #qtDrawer — 퀘스트 | 레벨 해금 | 테이밍 도감 3탭(backdrop-filter: none · 크림 0).
       · 포획 가능 몬스터 머리 위 골드 림 배지 #qtTameBadge (카메라 투영, 2D 링/스프라이트 0 · DOM 1개 재사용).
       · 배치 placeUI() 실측(v177·44652): 좌상단 미니맵 → 채팅·펫 버튼(#chatBtn · #codexChip) 하단 +8px 고정(left max(10px, safe-left)) · 같은 가로 폭의 지역 알약·가로 #heroHud·가로 #flMini·토스트가 있으면 그 아래로 · 하단 조작 위로는 숨김 → 0px².
       · 모달·시트·드로어(모험 안내서 포함)·미니게임·FunLoop 카드·HUD 편집 중에는 CSS(:has · body.v173-qt-open) 로 트래커·배지·집 방문 카드 등 부유 카드를 숨김. 기존 JS/CSS 무접촉(런타임 래핑만) · SAVE_KEY/SAVE_VERSION 불변.
       · v181(44695) 접기/펼치기 — 펼침 카드 우측 끝 [접기] 토글(.v173-qt-fold · CSS 보더 꺾쇠) · 접힘 #qtChip.is-collapsed = 아이콘 + 0/1 골드 숫자만 남는 매끈한 알약(pill · v183 44721 · height 34 · border-radius 999px) 칩 · 1탭으로 펼침 · 접힘 상태는 root.localStorage['ppw_qt_collapsed_v181'] 유지 · 공개 API isCollapsed() · setCollapsed(on) · toggleCollapsed().

   ■ 공개 API — window.QuestTame (별칭 CPL.QuestTame · CPL.V173QuestTame · window.D.QuestTame)
       version · name · STYLE_ID · CSS_HREF · QUESTS · LEVEL_UNLOCKS · TAME_RULE · TAME_SNACKS · MONSTER_SPECIES · LAYOUT
       defaultQuestTame() · ensureState() · state()
       currentQuest() · questById(id) · questViews() · progressOf(id) · rewardLabel(reward)
       notify(type, n?, meta?, opts?) · recordKill(src?, n?) · recordArcade(gameId, win?) · recordGreet(npc?) · recordCafe() ·
       recordVisit(zone) · recordTame(src, opt?) · recordDungeon(floor?) · pollWildKills() · pollEnvironment() · syncLevel()
       completeQuest(id) · LEVEL_UNLOCKS 조회 — levelUnlocksFor(lvl?) · nextLevelUnlock(lvl?) · applyLevelUnlocks(lvl?) · isUnlocked(key) · levelViews()
       테이밍 — speciesOf(src) · mobInfo(mob) · canTame(mob, opts?) · offerSnack(mob, snackId) · tryTame(mob, opts?) · getTamedDex() · getDexCount()
       UI — installCss(doc?) · ensureDom() · bindEvents() · updateUI() · renderDrawer() · placeUI() · openDrawer(tab?) · closeDrawer() · toggleDrawer() · setTab(tab) · isCollapsed() · setCollapsed(on) · toggleCollapsed()
       기하 — chipRect(vw,vh,opt?) · drawerRect(vw,vh,opt?) · tameBadgeRect(vw,vh,opt?) · overlapArea(a,b) · resolveTop(o)
       런타임 — hookDataApi() · install() · boot() · tick(now?) · stop() · stats() · _setClock(fn) · _resetClock() · _resetState()
   ============================================================================ */
(function (root) {
'use strict';

var VERSION = 173;
var NAME = 'QuestTame';
var STYLE_ID = 'v173-qt-css';
var CSS_HREF = 'style-v173-quest-tame.css?v=184';
var TICK_MS = 350;
var VQ = '?v=184';

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
if (D.QuestTame && D.QuestTame.version === VERSION) return;

/* ================================================================ 0) 유틸 */
var _nowFn = function () { return Date.now(); };
function _now() { try { var t = _nowFn(); return isFinite(t) ? t : Date.now(); } catch (e) { return Date.now(); } }
function _num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function _own(o, k) { return !!(o && Object.prototype.hasOwnProperty.call(o, k)); }
var _doc = function () { try { return root.document || null; } catch (e) { return null; } };
function _game() { try { return (D && D.game && typeof D.game === 'object') ? D.game : null; } catch (e) { return null; } }
function _toast(text, cls) { try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(text, cls || 'good'); } catch (e) {} }
function _refreshHud() { try { if (D.UI && typeof D.UI.refreshHud === 'function') D.UI.refreshHud(); } catch (e) {} }
function _sfx(names) {
  try {
    var J = root.SfxJuice || (D && D.SfxJuice) || null; if (!J) return false;
    var list = Array.isArray(names) ? names : [names], played = false;
    for (var i = 0; i < list.length; i++) {
      var k = list[i]; if (typeof J[k] === 'function') { try { J[k](); played = true; } catch (e) { stats.errors++; } }
    }
    return played;
  } catch (e) { return false; }
}
function _emit(type, detail) {
  try {
    if (typeof root.dispatchEvent !== 'function' || typeof root.CustomEvent !== 'function') return false;
    root.dispatchEvent(new root.CustomEvent(type, { detail: detail }));
    return true;
  } catch (e) { return false; }
}
function _chibi(id) { return 'assets/icons/chibi/128/' + id + '.png' + VQ; }
function _petKo(key) { try { return (D.PETS && D.PETS[key] && D.PETS[key].ko) || key; } catch (e) { return key || ''; } }

var stats = { errors: 0, ticks: 0, questsDone: 0, tames: 0, tamesFail: 0, unlocks: 0, kills: 0, saves: 0, savesBlocked: 0, events: 0 };
function _stat(k, n) { stats[k] = (stats[k] || 0) + (n == null ? 1 : n); }

/* 게임 부트 전(_preLoad)에는 절대 저장하지 않는다 — 기존 세이브를 기본값으로 덮지 않는다 */
var _loaded = false;
function _preLoad() { return !_loaded && typeof D.load === 'function'; }
function _save() {
  try {
    if (_preLoad()) { _stat('savesBlocked'); return false; }
    if (D && typeof D.save === 'function') { /* v181 병렬 3: 킬·포획으로 잦은 저장은 1200ms 디바운스로 합침(pagehide·백그라운드 즉시 flush) */ var _sf = (typeof D.saveDebounced === 'function') ? D.saveDebounced : D.save; var ok = _sf(); if (ok !== false) _stat('saves'); return ok !== false; }
  } catch (e) { stats.errors++; }
  return false;
}

/* ================================================================ 1) 상수 — 퀘스트 8단계 · 레벨 해금 · 테이밍 */
var QUESTS = [
  { id: 'q1', step: 1, npc: '모카', role: '카페 바리스타', place: '마을 카페', title: '카페의 첫 손님', icon: 'cafe_cup',
    line: '마을 상인에게 인사하고 카페 메뉴 보기',
    steps: [
      { key: 'greet', text: '마을 상인에게 인사하기', short: '마을 상인 인사', goal: 1, events: ['greet'] },
      { key: 'cafe', text: '마을 카페 메뉴 보기', short: '카페 메뉴 보기', goal: 1, events: ['cafe'] }
    ],
    reward: { coins: 80, snacks: 2, xp: 30 }, unlock: null },
  { id: 'q2', step: 2, npc: '무쇠', role: '장비 상인', place: '대장간', title: '들판의 위협을 베어라', icon: 'sword',
    line: '햇살 들판 몬스터 3마리 처치',
    steps: [ { key: 'kill', text: '햇살 들판 몬스터 3마리 처치', short: '들판 몬스터 처치', goal: 3, events: ['wildKill'] } ],
    reward: { enhanceStone: 2, xp: 40 }, unlock: { key: 'enhance', lv: 2, label: 'Lv.2 해금 · 외곽 표지판' } },
  { id: 'q3', step: 3, npc: '루미', role: '펫 관리소', place: '펫 관리소', title: '첫 몬스터 친구', icon: 'paw',
    line: '야생 몬스터 테이밍 성공',
    steps: [ { key: 'tame', text: '야생 몬스터 테이밍 성공', short: '몬스터 테이밍', goal: 1, events: ['tame'] } ],
    reward: { captureSnack: 3, xp: 40 }, unlock: { key: 'capture', lv: 3, label: 'Lv.3 해금 · 포획기 강화' } },
  { id: 'q4', step: 4, npc: '밀리', role: '오락실 안내', place: '오락실', title: '오락실 첫 걸음', icon: 'arcade_machine',
    line: '스위트 팡팡! 또는 타일 트리오! 1판 플레이',
    steps: [ { key: 'play', text: '스위트 팡팡! 또는 타일 트리오! 1판 플레이', short: '스위트 팡팡! / 타일 트리오!', goal: 1, events: ['arcade'], games: ['match3', 'tileking'] } ],
    reward: { arcadeTicket: 3, dishes: { golden: 1, spicy: 1, moon: 1 }, xp: 30 }, unlock: null },
  { id: 'q5', step: 5, npc: '하늘', role: '항구 안내', place: '항구', title: '바다 너머의 친구', icon: 'fish_cute',
    line: '오션 먹방! 1판 플레이',
    steps: [ { key: 'play', text: '오션 먹방! 1판 플레이', short: '오션 먹방! 1판', goal: 1, events: ['arcade'], games: ['aqua'] } ],
    reward: { treats: 2, xp: 50 }, unlock: { key: 'snowfield', lv: 5, label: 'Lv.5 해금 · 서리 설원 추천' } },
  { id: 'q6', step: 6, npc: '아엘', role: '전초기지 순찰 기사', place: '전초기지', title: '전초기지의 방패', icon: 'kite_shield',
    line: '팡팡 러시! 또는 몬스터 웨이브! 1판 플레이',
    steps: [ { key: 'play', text: '팡팡 러시! 또는 몬스터 웨이브! 1판 플레이', short: '팡팡 러시! / 몬스터 웨이브!', goal: 1, events: ['arcade'], games: ['rush', 'survival'] } ],
    reward: { skillBook: 1, coins: 150, xp: 50 }, unlock: null },
  { id: 'q7', step: 7, npc: '몽글이', role: '길드장', place: '길드', title: '길드의 인정', icon: 'users_party',
    line: '모험가 Lv.6 달성 & 서리 설원 또는 고대 유적 탐험',
    steps: [
      { key: 'lv', text: '모험가 Lv.6 달성', short: '모험가 Lv.6 달성', goal: 6, events: ['level'] },
      { key: 'explore', text: '서리 설원 또는 고대 유적 탐험', short: '서리 설원 · 유적 탐험', goal: 1, events: ['visit'] }
    ],
    reward: { rareSnack: 1, gachaTicket: 1, xp: 80 }, unlock: null },
  { id: 'q8', step: 8, npc: '달이', role: '마을 원로', place: '원로의 집', title: '팡팡 마스터의 증표', icon: 'crown_rank',
    line: '펫 3종 보유 & 고대 던전 도전',
    steps: [
      { key: 'pets', text: '펫 3종 보유', short: '펫 3종 보유', goal: 3, events: ['pet'] },
      { key: 'dungeon', text: '고대 던전 도전', short: '고대 던전 도전', goal: 1, events: ['dungeon'] }
    ],
    reward: { title: '팡팡 마스터', coins: 500, goldenEgg: 1, xp: 100 }, unlock: null }
];

/* 레벨별 해금 로드맵 — 다음 레벨 목표가 한눈에 보이게 */
var LEVEL_UNLOCKS = [
  { lv: 1,  key: 'village',   title: '마을 · 햇살 들판',                 short: '마을 · 들판',      desc: '마을 상인과 대화하고 햇살 들판을 모험해요', icon: 'home_plaza' },
  { lv: 2,  key: 'enhance',   title: '장비 강화 · 외곽 표지판',         short: '장비 강화',        desc: '무기 강화 해금 — 대장간에서 무기를 단련하고 외곽 표지판이 열려요', icon: 'upgrade_stone' },
  { lv: 3,  key: 'capture',   title: '몬스터 포획기 강화',               short: '포획기 강화',      desc: '포획기 강화 해금 — 약해진 몬스터를 더 쉽게 테이밍해요 (성공률 +10%p)', icon: 'paw' },
  { lv: 5,  key: 'snowfield', title: '스킬 슬롯 확장 · 서리 설원 추천', short: '서리 설원 추천',  desc: '스킬 슬롯이 확장되고 서리 설원 원정이 추천돼요', icon: 'ice_wand' },
  { lv: 8,  key: 'dungeon',   title: '고대 던전 · 보스전',               short: '고대 던전',        desc: '고대 던전 보스전 해금 — 강력한 보스에 도전해요', icon: 'chest_treasure' },
  { lv: 12, key: 'ruins',     title: '고대 유적 마스터',                 short: '고대 유적 마스터', desc: '고대 유적의 모든 비밀을 여는 마스터 등급', icon: 'crown_rank' }
];

/* 몬스터 테이밍 규칙 — 조건 3종 (HP 35% 이하 OR 같은 종 3회 처치 OR 선호 간식) */
var TAME_RULE = { hpRatio: 0.35, speciesKills: 3, chanceHp: 0.65, chanceKills: 0.80, chanceSnack: 1.0, captureBonus: 0.10, maxChance: 1.0 };

/* 선호 간식 — 종족별 하나 · 먹이면 HP 와 무관하게 포획 가능(성공률 100%) */
var TAME_SNACKS = {
  carrot_jelly:   { id: 'carrot_jelly',   ko: '당근 젤리',       icon: 'snack' },
  berry_cupcake:  { id: 'berry_cupcake',  ko: '딸기 컵케이크',   icon: 'cupcake_berry' },
  moon_latte:     { id: 'moon_latte',     ko: '달빛 라떼',       icon: 'cafe_latte' },
  gold_burger:    { id: 'gold_burger',    ko: '황금 버거',       icon: 'burger_gold' },
  icecream:       { id: 'icecream',       ko: '아이스크림',      icon: 'icecream_cone' },
  pink_donut:     { id: 'pink_donut',     ko: '핑크 도넛',       icon: 'donut_pink' },
  parfait:        { id: 'parfait',        ko: '달콤한 파르페',   icon: 'cafe_parfait' }
};

/* 야생 몬스터 src(Quaternius Ultimate Monsters) → 테이밍 도감 이름 · 지급 펫(D.PETS 키) · 선호 간식 */
var MONSTER_SPECIES = {
  'big/bunny':          { ko: '들토끼',       pet: 'bunny',  snack: 'carrot_jelly' },
  'blob/cactoro':       { ko: '선인장 몬스터', pet: 'crab',   snack: 'icecream' },
  'blob/green_spiky_blob': { ko: '가시 슬라임', pet: 'hog',   snack: 'pink_donut' },
  'flying/armabee_evolved': { ko: '여왕 벌',   pet: 'bee',    snack: 'parfait' },
  'big/cactoro':        { ko: '큰 선인장',     pet: 'crab',   snack: 'icecream' },
  'flying/ghost_skull': { ko: '해골 유령',     pet: 'koala',  snack: 'moon_latte' },
  'big/frog':           { ko: '개구리 왕',     pet: 'fish',   snack: 'icecream' },
  'blob/alien':         { ko: '외계 슬라임',   pet: 'elephant', snack: 'gold_burger' },
  'flying/ghost':       { ko: '아기 유령',     pet: 'cat',    snack: 'moon_latte' },
  'big/orc':            { ko: '오크 전사',     pet: 'beaver', snack: 'gold_burger' },
  'big/orc_skull':      { ko: '해골 오크',     pet: 'monkey', snack: 'gold_burger' },
  'big/mushroom_king':  { ko: '버섯 왕',       pet: 'koala',  snack: 'parfait' },
  'big/demon':          { ko: '숲의 악마',     pet: 'fox',    snack: 'berry_cupcake' },
  'big/blue_demon':     { ko: '푸른 악마',     pet: 'fox',    snack: 'berry_cupcake' },
  'blob/yeti':          { ko: '설원 예티',     pet: 'cow',    snack: 'gold_burger' },
  'big/yeti':           { ko: '큰 설원 예티',  pet: 'polar',  snack: 'gold_burger' },
  'big/fish':           { ko: '강물 괴물',     pet: 'fish',   snack: 'parfait' },
  'flying/squidle':     { ko: '오징어 괴물',   pet: 'parrot', snack: 'icecream' },
  'big/alien':          { ko: '큰 외계인',     pet: 'elephant', snack: 'gold_burger' },
  'blob/green_blob':    { ko: '초록 슬라임',   pet: 'caterpillar', snack: 'pink_donut' },
  'flying/glub':        { ko: '글럽 박쥐',     pet: 'parrot', snack: 'berry_cupcake' },
  'flying/goleling':    { ko: '꼬마 골렘',     pet: 'giraffe', snack: 'icecream' },
  'blob/pink_blob':     { ko: '분홍 슬라임',   pet: 'pig',    snack: 'pink_donut' }
};

var EVENT_ALIAS = {
  wildkill: 'wildKill', kill: 'wildKill', mobkill: 'wildKill', fieldkill: 'wildKill', monsterkill: 'wildKill', monster: 'wildKill', hunt: 'wildKill',
  arcade: 'arcade', play: 'arcade', minigame: 'arcade', game: 'arcade', arcadeplay: 'arcade',
  tame: 'tame', tamed: 'tame', capture: 'tame', taming: 'tame',
  greet: 'greet', talk: 'greet', npc: 'greet', hello: 'greet', meet: 'greet',
  cafe: 'cafe', cafemenu: 'cafe', cafemenuview: 'cafe',
  visit: 'visit', explore: 'visit', travel: 'visit',
  level: 'level', lvl: 'level', levelup: 'level', herolv: 'level',
  pet: 'pet', pets: 'pet', petcount: 'pet',
  dungeon: 'dungeon', enterdungeon: 'dungeon', dungeonenter: 'dungeon'
};
var ABSOLUTE_EVENTS = { level: true, pet: true };

/* UI 기하 (CSS 기본값과 1:1) · 폭 계산은 chipRect 참조 */
/* v177(44652): 원신식 좌상단 고정 — 미니맵 → 채팅·펫 2버튼 바로 아래(left max(10px, safe-left), +8px) · max-width min(215px, 56vw) */
/* v179(44665): 세로 기본 top 200 · 최소 180 · 최대 vh*0.30(390×844=253) 하드 클램프 — #qtChip 이 43% 중앙으로 절대 내려가지 않는다 */
var LAYOUT = { left: 10, right: 8, gap: 8, topPortrait: 200, topPortraitMin: 180, topPortraitMaxVh: 0.30, topLandscape: 112, topLandscapeMaxVh: 0.36, chipH: 30, chipMaxW: 200, chipVwCap: 0.52, badgeH: 24, drawerW: 340, drawerGap: 10 };

/* v181(44695): #qtChip 접기/펼치기 — "모카 이건 접을수도 있어야지 너무 가린다"
   접힘(is-collapsed) = 퀘스트 아이콘 + 0/1 골드 숫자만 남는 매끈한 알약(pill · v183 44721 · height 34 · border-radius 999px) 칩. 1탭 → 펼침, 펼침 본문 탭 → 드로어.
   접힘 상태는 root.localStorage['ppw_qt_collapsed_v181'] 에 유지한다. */
var COLLAPSE_KEY = 'ppw_qt_collapsed_v181';
/* v183(44721): 접힘 알약 = 가로 auto(최대 84px) · 높이 34px · border-radius 999px */
var COLLAPSE_W = 84, COLLAPSE_H = 34;
function _lsGet(k) { try { return root.localStorage ? root.localStorage.getItem(k) : null; } catch (e) { return null; } }
function _lsSet(k, v) { try { if (root.localStorage) root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
var _lsCollapsed = _lsGet(COLLAPSE_KEY);
var collapsed = (_lsCollapsed === '1' || _lsCollapsed === 'true');

/* ================================================================ 2) 상태 (D.game.questTame) */
function defaultQuestTame() {
  return {
    v: 1, stage: 1, title: '',
    progress: {}, done: {}, claimed: {},
    kills: { total: 0, bySpecies: {} },
    tamedTotal: 0, tameDex: {},
    visits: { snow: false, ruins: false, dungeon: false },
    unlocked: { village: true, enhance: false, capture: false, snowfield: false, dungeon: false, ruins: false },
    levelSeen: 1,
    materials: { enhanceStone: 0, captureSnack: 0, rareSnack: 0, skillBook: 0, goldenEgg: 0 },
    greeted: {}, startedAt: 0
  };
}

function ensureState() {
  try {
    var g = _game(); if (!g) return null;
    var s = g.questTame;
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = g.questTame = defaultQuestTame();
    var d = defaultQuestTame(), k;
    for (k in d) if (_own(d, k)) {
      if (s[k] == null) { s[k] = d[k]; continue; }
      var dObj = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]);
      if (dObj && (typeof s[k] !== 'object' || Array.isArray(s[k]))) s[k] = d[k];
      else if (!dObj && typeof d[k] !== typeof s[k]) s[k] = d[k];
    }
    if (!s.kills || typeof s.kills !== 'object') s.kills = { total: 0, bySpecies: {} };
    if (!s.kills.bySpecies || typeof s.kills.bySpecies !== 'object') s.kills.bySpecies = {};
    s.kills.total = Math.max(0, Math.floor(_num(s.kills.total, 0)));
    if (!s.tameDex || typeof s.tameDex !== 'object' || Array.isArray(s.tameDex)) s.tameDex = {};
    if (!s.progress || typeof s.progress !== 'object' || Array.isArray(s.progress)) s.progress = {};
    if (!s.done || typeof s.done !== 'object' || Array.isArray(s.done)) s.done = {};
    if (!s.claimed || typeof s.claimed !== 'object' || Array.isArray(s.claimed)) s.claimed = {};
    if (!s.visits || typeof s.visits !== 'object') s.visits = { snow: false, ruins: false, dungeon: false };
    if (!s.unlocked || typeof s.unlocked !== 'object') s.unlocked = defaultQuestTame().unlocked;
    if (!s.materials || typeof s.materials !== 'object') s.materials = defaultQuestTame().materials;
    if (!s.greeted || typeof s.greeted !== 'object') s.greeted = {};
    s.stage = Math.floor(_num(s.stage, 1)); if (!(s.stage >= 1) || s.stage > QUESTS.length + 1) s.stage = 1;
    s.tamedTotal = Math.max(0, Math.floor(_num(s.tamedTotal, 0)));
    s.levelSeen = Math.max(1, Math.floor(_num(s.levelSeen, 1)));
    s.title = typeof s.title === 'string' ? s.title : '';
    if (!s.startedAt) s.startedAt = _now();
    return s;
  } catch (e) { stats.errors++; return null; }
}

/* ================================================================ 3) 퀘스트 조회 · 뷰 */
function questById(id) { for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i]; return null; }
function stageIndex(s) { s = s || ensureState(); return s ? _clamp(Math.floor(s.stage || 1), 1, QUESTS.length + 1) : 1; }
function currentQuest() { var s = ensureState(); if (!s) return null; var i = stageIndex(s); return i > QUESTS.length ? null : QUESTS[i - 1]; }
function progressOf(id) { var s = ensureState(); if (!s) return {}; var p = s.progress[id]; return (p && typeof p === 'object') ? p : {}; }
function activeStepOf(q, s) {
  if (!q) return null; s = s || ensureState(); var p = (s && s.progress[q.id]) || {};
  for (var i = 0; i < q.steps.length; i++) { if (_num(p[q.steps[i].key], 0) < q.steps[i].goal) return q.steps[i]; }
  return q.steps[q.steps.length - 1] || null;
}
function rewardLabel(r) {
  r = r || {}; var a = [];
  if (r.coins) a.push('코인 ' + r.coins);
  if (r.snacks) a.push('간식 ' + r.snacks);
  if (r.treats) a.push('진화 사탕 ' + r.treats);
  if (r.xp) a.push('경험치 ' + r.xp);
  if (r.arcadeTicket) a.push('오락실 티켓 ' + r.arcadeTicket);
  if (r.dishes) { var dn = 0, k; for (k in r.dishes) if (_own(r.dishes, k)) dn += _num(r.dishes[k], 0); if (dn) a.push('카페 재료 ' + dn); }
  if (r.enhanceStone) a.push('무기 강화석 ' + r.enhanceStone);
  if (r.captureSnack) a.push('포획 간식 ' + r.captureSnack);
  if (r.rareSnack) a.push('희귀 포획 간식 ' + r.rareSnack);
  if (r.skillBook) a.push('스킬북 ' + r.skillBook);
  if (r.gachaTicket) a.push('전설 뽑기권 ' + r.gachaTicket);
  if (r.goldenEgg) a.push('황금알 ' + r.goldenEgg);
  if (r.title) a.push('칭호 「' + r.title + '」');
  return a.join(' · ');
}
function questViews() {
  var s = ensureState(); var out = [];
  for (var i = 0; i < QUESTS.length; i++) {
    var q = QUESTS[i], p = (s && s.progress[q.id]) || {};
    var steps = [], all = true;
    for (var j = 0; j < q.steps.length; j++) {
      var st = q.steps[j], cur = Math.min(st.goal, Math.max(0, _num(p[st.key], 0)));
      if (cur < st.goal) all = false;
      steps.push({ key: st.key, text: st.text, short: st.short || st.text, goal: st.goal, cur: cur, done: cur >= st.goal });
    }
    var state = (s && s.done[q.id]) ? 'done' : (s && stageIndex(s) === q.step ? 'active' : (s && stageIndex(s) > q.step ? 'done' : 'locked'));
    out.push({
      id: q.id, step: q.step, npc: q.npc, role: q.role, place: q.place, title: q.title, line: q.line, icon: q.icon,
      state: state, steps: steps, reward: q.reward, rewardLabel: rewardLabel(q.reward), unlock: q.unlock || null
    });
  }
  return out;
}

/* 칩 1줄 요약 — { questId, npc, stepText, cur, goal, unlockLabel, allDone, icon, title } */
function trackerInfo() {
  var s = ensureState(); var q = currentQuest();
  if (!s) return { allDone: false, questId: null, icon: 'book_dex', text: '모험 준비 중', cur: 0, goal: 1, unlockLabel: '', progressText: '' };
  if (!q) {
    return { allDone: true, questId: null, icon: 'crown_rank', title: s.title || '팡팡 마스터', text: '메인 퀘스트 완료', cur: 8, goal: 8, unlockLabel: s.title ? ('칭호 ' + s.title) : '완료', progressText: '8/8' };
  }
  var p = s.progress[q.id] || {};
  var st = activeStepOf(q, s) || q.steps[0];
  var cur = Math.min(st.goal, Math.max(0, _num(p[st.key], 0)));
  var unlockLabel = '';
  if (q.unlock) unlockLabel = 'Lv.' + q.unlock.lv + ' 해금';
  else { var nx = nextLevelUnlock(); if (nx) unlockLabel = 'Lv.' + nx.lv + ' 해금'; }
  var doneSteps = 0; for (var i = 0; i < q.steps.length; i++) if (_num(p[q.steps[i].key], 0) >= q.steps[i].goal) doneSteps++;
  return {
    allDone: false, questId: q.id, step: q.step, npc: q.npc, icon: q.icon, title: q.title,
    text: q.npc + ' · ' + (st.short || st.text), fullText: st.text,
    cur: cur, goal: st.goal, progressText: cur + '/' + st.goal,
    stepText: st.short || st.text, unlockLabel: unlockLabel, unlockLv: q.unlock ? q.unlock.lv : (nextLevelUnlock() ? nextLevelUnlock().lv : 0),
    stepsDone: doneSteps, stepsTotal: q.steps.length
  };
}

/* ================================================================ 4) 레벨 해금 */
function heroLevel() { var g = _game(); return Math.max(1, Math.floor(_num(g && g.hero && g.hero.lvl, 1))); }
function levelUnlockByKey(key) { for (var i = 0; i < LEVEL_UNLOCKS.length; i++) if (LEVEL_UNLOCKS[i].key === key) return LEVEL_UNLOCKS[i]; return null; }
function levelUnlocksFor(lvl) {
  lvl = lvl == null ? heroLevel() : Math.max(1, Math.floor(_num(lvl, 1)));
  var out = []; for (var i = 0; i < LEVEL_UNLOCKS.length; i++) if (LEVEL_UNLOCKS[i].lv <= lvl) out.push(LEVEL_UNLOCKS[i]);
  return out;
}
function nextLevelUnlock(lvl) {
  lvl = lvl == null ? heroLevel() : Math.max(1, Math.floor(_num(lvl, 1)));
  for (var i = 0; i < LEVEL_UNLOCKS.length; i++) if (LEVEL_UNLOCKS[i].lv > lvl) return LEVEL_UNLOCKS[i];
  return null;
}
function isUnlocked(key) { var s = ensureState(); if (!s) return false; return !!(s.unlocked && s.unlocked[key]); }
function applyUnlock(key, lv, label, quiet) {
  var s = ensureState(); if (!s || !key) return { ok: false, newly: false };
  if (s.unlocked[key]) return { ok: true, newly: false, key: key, lv: lv || 0, label: label || (levelUnlockByKey(key) || {}).title || key };
  var def = levelUnlockByKey(key) || {};
  s.unlocked[key] = true;
  var useLv = lv != null ? lv : (def.lv || 1);
  if (useLv > _num(s.levelSeen, 1)) s.levelSeen = useLv;
  _stat('unlocks');
  var text = 'Lv.' + useLv + ' 해금! 「' + (def.title || key) + '」';
  if (!quiet) {
    _toast(text, 'good');
    _sfx(['upgrade']);
    _emit('cpl:unlock', { key: key, lv: useLv, title: def.title || key, desc: def.desc || '', label: label || text });
  }
  uiChanged = true;
  return { ok: true, newly: true, key: key, lv: useLv, title: def.title || key, label: label || text };
}
function applyLevelUnlocks(lvl, quiet) {
  var s = ensureState(); if (!s) return [];
  lvl = lvl == null ? heroLevel() : Math.max(1, Math.floor(_num(lvl, 1)));
  var newly = [];
  for (var i = 0; i < LEVEL_UNLOCKS.length; i++) {
    var u = LEVEL_UNLOCKS[i];
    if (lvl >= u.lv && !s.unlocked[u.key]) {
      var r = applyUnlock(u.key, u.lv, null, !!quiet); if (r && r.newly) newly.push(r);
    }
  }
  if (lvl > _num(s.levelSeen, 1)) s.levelSeen = lvl;
  if (newly.length) _save();
  return newly;
}
/* 레벨 변경 감지 — 레벨 해금 + q7 'Lv.6 달성' 진행 (quiet=true 면 토스트/사운드 없이 상태만) */
function syncLevel(quiet) {
  var s = ensureState(); if (!s) return { level: 1, newly: [] };
  var lvl = heroLevel();
  var newly = applyLevelUnlocks(lvl, !!quiet);
  try { var lr = notify('level', lvl, null, { absolute: true, silent: true }); if (lr && lr.changed && lr.changed.length) uiChanged = true; } catch (e) { stats.errors++; }
  if (newly && newly.length) uiChanged = true;
  return { level: lvl, newly: newly };
}
function levelViews() {
  var s = ensureState(); var lvl = heroLevel(); var out = [];
  for (var i = 0; i < LEVEL_UNLOCKS.length; i++) {
    var u = LEVEL_UNLOCKS[i];
    out.push({ lv: u.lv, key: u.key, title: u.title, short: u.short, desc: u.desc, icon: u.icon, unlocked: !!(s && s.unlocked[u.key]), reached: lvl >= u.lv, current: false });
  }
  return out;
}

/* ================================================================ 5) 보상 지급 */
function grantReward(r, s) {
  var g = _game(); var out = []; r = r || {};
  if (r.coins) {
    if (g) { g.coins = _num(g.coins, 0) + r.coins; try { if (typeof D.trackDaily === 'function') D.trackDaily('coinsEarned', r.coins); } catch (e) {} }
    out.push({ kind: 'coins', amount: r.coins, label: '코인 +' + r.coins });
  }
  if (r.snacks) { if (g) g.snacks = _num(g.snacks, 0) + r.snacks; out.push({ kind: 'snacks', amount: r.snacks, label: '간식 +' + r.snacks }); }
  if (r.treats) { if (g) g.treats = _num(g.treats, 0) + r.treats; out.push({ kind: 'treats', amount: r.treats, label: '진화 사탕 +' + r.treats }); }
  if (r.xp) {
    var xr = null;
    try { if (typeof D.addHeroXp === 'function') xr = D.addHeroXp(r.xp); } catch (e) { stats.errors++; }
    out.push({ kind: 'xp', amount: r.xp, label: '경험치 +' + r.xp, ups: xr ? xr.ups : 0, level: xr ? xr.lvl : heroLevel() });
  }
  if (r.arcadeTicket) {
    if (g) {
      if (!g.shop || typeof g.shop !== 'object') { try { g.shop = (typeof D.v96DefaultShop === 'function') ? D.v96DefaultShop() : { tickets: 0, gems: 0 }; } catch (e) { g.shop = { tickets: 0, gems: 0 }; } }
      g.shop.tickets = _num(g.shop.tickets, 0) + r.arcadeTicket;
    }
    out.push({ kind: 'arcadeTicket', amount: r.arcadeTicket, label: '오락실 티켓 +' + r.arcadeTicket });
  }
  if (r.gachaTicket) {
    if (g) { if (!g.arcade || typeof g.arcade !== 'object') g.arcade = {}; g.arcade.tickets = _num(g.arcade.tickets, 0) + r.gachaTicket; }
    out.push({ kind: 'gachaTicket', amount: r.gachaTicket, label: '전설 뽑기권 +' + r.gachaTicket });
  }
  if (r.dishes) {
    var dn = 0, k;
    if (g) { if (!g.dishes || typeof g.dishes !== 'object') g.dishes = { golden: 0, spicy: 0, moon: 0 }; for (k in r.dishes) if (_own(r.dishes, k)) { g.dishes[k] = _num(g.dishes[k], 0) + _num(r.dishes[k], 0); dn += _num(r.dishes[k], 0); } }
    if (dn) out.push({ kind: 'dishes', amount: dn, label: '카페 재료 +' + dn });
  }
  if (r.enhanceStone) {
    if (s) s.materials.enhanceStone = _num(s.materials.enhanceStone, 0) + r.enhanceStone;
    var enhanced = false;
    try { if (W && typeof W.heroGearUp === 'function') { W.heroGearUp(Math.min(2, r.enhanceStone)); enhanced = true; } } catch (e) { stats.errors++; }
    out.push({ kind: 'enhanceStone', amount: r.enhanceStone, label: '무기 강화석 +' + r.enhanceStone, enhanced: enhanced });
  }
  if (r.captureSnack) { if (s) s.materials.captureSnack = _num(s.materials.captureSnack, 0) + r.captureSnack; out.push({ kind: 'captureSnack', amount: r.captureSnack, label: '포획 간식 +' + r.captureSnack }); }
  if (r.rareSnack) { if (s) s.materials.rareSnack = _num(s.materials.rareSnack, 0) + r.rareSnack; out.push({ kind: 'rareSnack', amount: r.rareSnack, label: '희귀 포획 간식 +' + r.rareSnack }); }
  if (r.skillBook) { if (s) s.materials.skillBook = _num(s.materials.skillBook, 0) + r.skillBook; out.push({ kind: 'skillBook', amount: r.skillBook, label: '스킬북 +' + r.skillBook }); }
  if (r.goldenEgg) {
    if (s) s.materials.goldenEgg = _num(s.materials.goldenEgg, 0) + r.goldenEgg;
    if (g) g.evoGold = _num(g.evoGold, 0) + r.goldenEgg;
    out.push({ kind: 'goldenEgg', amount: r.goldenEgg, label: '황금알 +' + r.goldenEgg });
  }
  if (r.title) { if (s) s.title = String(r.title); out.push({ kind: 'title', amount: 1, label: '칭호 「' + r.title + '」' }); }
  return out;
}

/* ================================================================ 6) 진행 · 완료 */
var uiChanged = false;

function normalizeEvent(type, meta) {
  var t = String(type == null ? '' : type).trim().toLowerCase();
  if (EVENT_ALIAS[t]) return EVENT_ALIAS[t];
  return t;
}
function stepMatches(step, norm, meta) {
  var evs = step.events || [];
  if (evs.indexOf(norm) < 0) return false;
  if (step.games && step.games.length) {
    var gid = String((meta && meta.gameId) || '').trim().toLowerCase();
    if (!gid || step.games.indexOf(gid) < 0) return false;
  }
  if (norm === 'visit' && meta && meta.zone) {
    var z = String(meta.zone).toLowerCase();
    if (['snow', 'ruins'].indexOf(z) < 0) return false;
  }
  return true;
}

function recordGlobal(norm, amount, meta, s) {
  meta = meta || {};
  if (norm === 'wildKill') {
    s.kills.total = _num(s.kills.total, 0) + amount;
    var src = String(meta.src || '').trim();
    if (src) s.kills.bySpecies[src] = _num(s.kills.bySpecies[src], 0) + amount;
    _stat('kills', amount);
  } else if (norm === 'greet') {
    var npc = String(meta.npc || meta.name || '상인').trim();
    s.greeted[npc] = true;
  } else if (norm === 'visit') {
    var z = String(meta.zone || '').toLowerCase();
    if (z === 'snow' || z === 'ruins' || z === 'snowfield') s.visits[z === 'snowfield' ? 'snow' : z] = true;
  } else if (norm === 'dungeon') {
    s.visits.dungeon = true;
  }
}

function applyToQuest(s, norm, amount, meta, absolute, opts) {
  var q = currentQuest(); if (!q) return null;
  var p = s.progress[q.id] || (s.progress[q.id] = {});
  var changed = [], i;
  for (i = 0; i < q.steps.length; i++) {
    var step = q.steps[i];
    if (!stepMatches(step, norm, meta)) continue;
    var cur = Math.min(step.goal, Math.max(0, _num(p[step.key], 0)));
    if (cur >= step.goal) continue;
    var next = absolute ? Math.min(step.goal, Math.max(cur, Math.floor(amount))) : Math.min(step.goal, cur + amount);
    if (next !== cur) { p[step.key] = next; changed.push({ questId: q.id, step: step.key, from: cur, to: next, goal: step.goal, text: step.text }); }
  }
  if (!changed.length) return { questId: q.id, changed: [] };
  var allDone = true;
  for (i = 0; i < q.steps.length; i++) if (_num(p[q.steps[i].key], 0) < q.steps[i].goal) { allDone = false; break; }
  if (allDone) {
    var comp = completeQuest(q.id, opts || {});
    return { questId: q.id, changed: changed, completed: !!(comp && comp.completed), result: comp };
  }
  _save();
  uiChanged = true;
  return { questId: q.id, changed: changed };
}

/* 공개 진행 기록 — 실제 게임 훅과 테스트가 함께 쓰는 단일 입구 */
function notify(type, n, meta, opts) {
  try {
    var s = ensureState(); if (!s) return { ok: false, reason: 'noGame', changed: [] };
    meta = meta || {}; opts = opts || {};
    _stat('events');
    var norm = normalizeEvent(type, meta);
    var amount = _num(n, 1); if (!(amount > 0)) amount = 1;
    var absolute = opts.absolute != null ? !!opts.absolute : !!ABSOLUTE_EVENTS[norm];
    recordGlobal(norm, amount, meta, s);
    var res = applyToQuest(s, norm, amount, meta, absolute, opts) || { changed: [] };
    if (res.changed && res.changed.length) uiChanged = true;
    return { ok: true, event: norm, changed: res.changed || [], completed: !!res.completed, result: res.result || null, questId: res.questId || null };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error', changed: [] }; }
}

function completeQuest(id, opts) {
  try {
    var s = ensureState(); var q = questById(id); if (!s || !q) return { ok: false, reason: 'noQuest' };
    if (s.done[q.id]) return { ok: false, reason: 'already', id: q.id };
    s.done[q.id] = true; s.claimed[q.id] = true;
    var unlocked = [];
    // 보상 지급 전 해금(퀘스트 지정 해금) 은 조용히 표시 → 완료 토스트 한 줄에 합쳐 안내
    var unlockRes = null;
    if (q.unlock) { unlockRes = applyUnlock(q.unlock.key, q.unlock.lv, q.unlock.label, true); if (unlockRes && unlockRes.newly) unlocked.push(unlockRes); }
    var granted = grantReward(q.reward, s);
    if (s.stage <= q.step) s.stage = q.step + 1;
    _stat('questsDone');
    try { syncLevel(false); } catch (e) {}
    _save(); _refreshHud();
    _sfx(['upgrade', 'eggHatch']);
    var extra = unlockRes && unlockRes.newly ? ' · ' + unlockRes.label : '';
    var label = '퀘스트 완료! 「' + q.title + '」 ' + rewardLabel(q.reward) + extra;
    _toast(label, 'good');
    _emit('cpl:quest', { id: q.id, step: q.step, title: q.title, npc: q.npc, reward: q.reward, granted: granted, unlock: unlockRes, stage: s.stage, label: label });
    if (unlockRes && unlockRes.newly) _emit('cpl:unlock', { key: unlockRes.key, lv: unlockRes.lv, title: unlockRes.title, source: 'quest', questId: q.id });
    uiChanged = true;
    var nq = currentQuest();
    return { ok: true, completed: true, id: q.id, title: q.title, reward: q.reward, rewardLabel: rewardLabel(q.reward), granted: granted, unlock: unlockRes, stage: s.stage, next: nq ? nq.id : null };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

function recordKill(src, n) {
  n = _num(n, 1); if (!(n > 0)) n = 1;
  return notify('wildKill', n, { src: src || '' });
}
function recordArcade(gameId, win) { return notify('arcade', 1, { gameId: String(gameId || '').toLowerCase(), win: !!win }); }
function recordGreet(npc) { return notify('greet', 1, { npc: npc || '상인' }); }
function recordCafe() { return notify('cafe', 1, {}); }
function recordVisit(zone) { return notify('visit', 1, { zone: zone || '' }); }
function recordDungeon(floor) { return notify('dungeon', 1, { floor: floor || 1 }); }
function recordTame(src, opt) {
  opt = opt || {};
  notify('tame', 1, { src: src || '', petKey: opt.petKey || null, ko: opt.ko || '' });
  return true;
}

/* ================================================================ 7) 몬스터 펫 테이밍 */
function speciesOf(src) {
  var k = String(src == null ? '' : src).trim();
  if (_own(MONSTER_SPECIES, k)) { var s = MONSTER_SPECIES[k]; return { src: k, ko: s.ko, pet: s.pet, snack: s.snack, known: true }; }
  var base = k.split('/').pop() || k || '몬스터';
  return { src: k, ko: base.replace(/_/g, ' ') || '야생 몬스터', pet: null, snack: 'parfait', known: false };
}
function snackInfo(id) { return _own(TAME_SNACKS, id) ? TAME_SNACKS[id] : null; }
function mobInfo(mob) {
  if (!mob || typeof mob !== 'object') return { ok: false, reason: 'noMob' };
  if (mob.active === false) return { ok: false, reason: 'inactive' };
  if (mob.dying) return { ok: false, reason: 'dying' };
  if (mob._v173Tamed) return { ok: false, reason: 'tamed' };
  var src = String(mob.src || mob.species || mob.key || '').trim();
  if (!src) return { ok: false, reason: 'noSpecies' };
  var maxHp = _num(mob.maxHp, 0), hp = _num(mob.hp, maxHp);
  if (!(maxHp > 0)) return { ok: false, reason: 'noHp' };
  var ratio = _clamp(hp / maxHp, 0, 1);
  return { ok: true, src: src, hp: hp, maxHp: maxHp, ratio: ratio, active: true, dying: false };
}
/* 포획 가능 여부 — 조건: HP 35% 이하 OR 같은 종 3회 처치 OR 선호 간식 */
function canTame(mob, opts) {
  opts = opts || {};
  var info = mobInfo(mob);
  if (!info.ok) return { ok: false, can: false, tameable: false, reason: info.reason, chance: 0, conditions: null, species: null, speciesKey: null, ability: null };
  var s = ensureState();
  var sp = speciesOf(info.src);
  var kills = 0;
  if (opts.speciesKills != null) kills = Math.max(0, Math.floor(_num(opts.speciesKills, 0)));
  else if (s && s.kills && s.kills.bySpecies) kills = Math.max(0, Math.floor(_num(s.kills.bySpecies[info.src], 0)));
  var killed = (s && s.kills) ? Math.max(0, Math.floor(_num(s.kills.total, 0))) : 0;
  var hpOk = info.ratio <= TAME_RULE.hpRatio + 1e-9;
  var killOk = kills >= TAME_RULE.speciesKills;
  var snackId = opts.snackId || opts.snack || null;
  var snackOk = !!(snackId && snackId === sp.snack);
  var tamed = !!(s && s.tameDex && _own(s.tameDex, info.src));
  var tameable = hpOk || killOk || snackOk;
  var ability = snackOk ? 'snack' : (hpOk ? 'hp' : (killOk ? 'kills' : null));
  var chance = ability === 'snack' ? TAME_RULE.chanceSnack : ability === 'kills' ? TAME_RULE.chanceKills : ability === 'hp' ? TAME_RULE.chanceHp : 0;
  if (ability && s && s.unlocked && s.unlocked.capture) chance = Math.min(TAME_RULE.maxChance, chance + TAME_RULE.captureBonus);
  var can = tameable && !tamed;
  var reason = tamed ? 'alreadyTamed' : (can ? ability : 'notReady');
  return {
    ok: can, can: can, tameable: tameable, tamed: tamed, reason: reason, ability: ability, chance: can ? chance : 0,
    species: sp, speciesKey: info.src, hpRatio: +info.ratio.toFixed(3), kills: kills,
    conditions: { hp: hpOk, kills: killOk, snack: snackOk, hpRatio: +info.ratio.toFixed(3), hpNeededRatio: TAME_RULE.hpRatio, killsCount: kills, killsNeeded: TAME_RULE.speciesKills, snackId: snackId, preferredSnack: sp.snack }
  };
}
/* 선호 간식 확인 — 야생 몬스터에게 간식을 보여준다 */
function offerSnack(mob, snackId) {
  var info = mobInfo(mob);
  if (!info.ok) return { ok: false, match: false, reason: info.reason, can: false };
  var sp = speciesOf(info.src);
  var sn = snackInfo(sp.snack);
  var match = !!snackId && snackId === sp.snack;
  var chk = canTame(mob, { snackId: match ? snackId : null });
  return {
    ok: true, match: match, snackId: snackId || null, preferred: sp.snack, preferredKo: sn ? sn.ko : sp.snack,
    species: sp, speciesKey: info.src, can: chk.can, reason: chk.reason, chance: match ? TAME_RULE.chanceSnack : chk.chance
  };
}
function getTamedDex() {
  var s = ensureState(); var out = [];
  if (!s || !s.tameDex) return out;
  for (var src in s.tameDex) {
    if (!_own(s.tameDex, src)) continue;
    var e = s.tameDex[src] || {}; var sp = speciesOf(src); var sn = snackInfo(sp.snack);
    out.push({
      src: src, ko: e.ko || sp.ko, petKey: e.petKey || sp.pet || null, petKo: e.petKey || sp.pet ? _petKo(e.petKey || sp.pet) : '',
      snack: sp.snack, snackKo: sn ? sn.ko : sp.snack, count: Math.max(1, Math.floor(_num(e.count, 1))),
      firstAt: _num(e.firstAt, 0), lastAt: _num(e.lastAt, 0)
    });
  }
  out.sort(function (a, b) { return (a.firstAt || 0) - (b.firstAt || 0); });
  return out;
}
function getDexCount() { var s = ensureState(); if (!s || !s.tameDex) return 0; var n = 0; for (var k in s.tameDex) if (_own(s.tameDex, k)) n++; return n; }

function tryTame(mob, opts) {
  opts = opts || {};
  try {
    var s = ensureState(); if (!s) return { ok: false, reason: 'noGame' };
    var g = _game();
    var info = mobInfo(mob);
    if (!info.ok) return { ok: false, reason: info.reason, chance: 0 };
    var chk = canTame(mob, opts);
    if (!chk.can) return { ok: false, reason: chk.reason, chance: 0, species: chk.species, speciesKey: chk.speciesKey, conditions: chk.conditions, ability: chk.ability };
    // 간식 소비 — 포획 간식(퀘스트 재화) 우선, 없으면 게임 간식(g.snacks). opts.free 는 테스트/연출용.
    var cost = null;
    if (!opts.free) {
      if (opts.rareSnack && _num(s.materials.rareSnack, 0) > 0) { s.materials.rareSnack -= 1; cost = 'rareSnack'; }
      else if (_num(s.materials.captureSnack, 0) > 0) { s.materials.captureSnack -= 1; cost = 'captureSnack'; }
      else if (g && _num(g.snacks, 0) > 0) { g.snacks -= 1; cost = 'snacks'; }
      else return { ok: false, reason: 'noSnack', chance: 0, species: chk.species, speciesKey: chk.speciesKey, conditions: chk.conditions };
    }
    var chance = chk.chance;
    if (opts.rareSnack) chance = TAME_RULE.maxChance;
    var rng = (typeof opts.rng === 'function') ? opts.rng : Math.random;
    var roll = _clamp(_num(rng(), 1), 0, 0.999999);
    var success = opts.force === true || roll < chance;
    var sp = chk.species, src = chk.speciesKey;
    if (!success) {
      _stat('tamesFail');
      _save(); _refreshHud();
      var fl = '아쉽다! 「' + sp.ko + '」가 달아났어요…';
      _toast(fl, 'warn');
      uiChanged = true;
      return { ok: false, reason: 'escaped', chance: chance, roll: roll, ability: chk.ability, cost: cost, species: sp, speciesKey: src, conditions: chk.conditions };
    }
    var now = _now();
    var dex = s.tameDex[src];
    var first = !dex;
    if (!dex) dex = s.tameDex[src] = { src: src, ko: sp.ko, petKey: sp.pet || null, snack: sp.snack || null, count: 0, firstAt: now, lastAt: now };
    dex.count = Math.max(0, Math.floor(_num(dex.count, 0))) + 1; dex.lastAt = now; dex.ko = sp.ko;
    if (sp.pet) dex.petKey = sp.pet;
    if (sp.snack) dex.snack = sp.snack;
    s.tamedTotal = _num(s.tamedTotal, 0) + 1;
    var pet = null, dupPet = false;
    if (sp.pet) {
      if (typeof D.grantPet === 'function') {
        try {
          var ent = D.grantPet(sp.pet);
          if (ent && ent.dup) dupPet = true; else if (ent) pet = ent;
        } catch (e) { stats.errors++; }
      }
      if (!pet && !dupPet && g) {
        g.captured = Array.isArray(g.captured) ? g.captured : [];
        var uid = Math.max(1, Math.floor(_num(g.nextUid, 1))); g.nextUid = uid + 1;
        pet = { uid: uid, key: sp.pet, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(pet);
      }
    }
    if (g) {
      g.tamed = _num(g.tamed, 0) + 1;
      /* 중복 종족은 D.grantPet 이 이미 진화 사탕 +1 을 지급한다 — 여기서 또 더하지 않는다 */
    }
    try { mob._v173Tamed = true; } catch (e) {}
    _stat('tames');
    recordTame(src, { petKey: sp.pet, ko: sp.ko });
    _save(); _refreshHud();
    _sfx(['upgrade', 'eggHatch']);
    var petTxt = pet ? (' → ' + _petKo(sp.pet) + ' 합류!') : (dupPet ? ' → 진화 사탕 +1' : '');
    var label = '몬스터 테이밍 성공! 「' + sp.ko + '」' + petTxt;
    _toast(label, 'good');
    uiChanged = true;
    _emit('cpl:tame', { src: src, ko: sp.ko, petKey: sp.pet, pet: pet, dup: dupPet, cost: cost, first: first, dexCount: getDexCount() });
    return {
      ok: true, success: true, first: first, species: sp, speciesKey: src, petKey: sp.pet, pet: pet, dupPet: dupPet,
      chance: chance, roll: roll, ability: chk.ability, cost: cost, dexCount: getDexCount(), label: label
    };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

/* ================================================================ 8) 폴링 — 야생 처치 · 환경(인사 · 카페 · 탐험 · 펫 · 던전) */
function _pool() {
  var WILD = W && W.wildV93;
  return (WILD && Array.isArray(WILD.pool)) ? WILD.pool : null;
}
var _lastWildKills = null;
function pollWildKills() {
  try {
    var s = ensureState(); if (!s) return { kills: 0, delta: 0 };
    var pool = _pool(), n = 0, bySrc = {}, i;
    if (pool) {
      for (i = 0; i < pool.length; i++) {
        var M = pool[i]; if (!M || typeof M !== 'object') continue;
        if (M.dying) {
          if (!M._v173Counted) {
            M._v173Counted = true; n++;
            var src = String(M.src || '').trim(); if (src) bySrc[src] = (bySrc[src] || 0) + 1;
          }
        } else if (M._v173Counted) M._v173Counted = false;
      }
      if (n > 0) {
        var any = false;
        for (var k in bySrc) if (_own(bySrc, k)) { any = true; notify('wildKill', bySrc[k], { src: k }); }
        if (!any) notify('wildKill', n, {});
        return { kills: n, delta: n, bySrc: bySrc };
      }
      return { kills: 0, delta: 0 };
    }
    /* 폴백 — 풀을 못 읽으면 W.wildState().kills 증가분만이라도 기록 */
    var WILD = W && W.wildV93;
    var wsFn = (WILD && typeof WILD.wildState === 'function') ? WILD.wildState : (typeof W.wildState === 'function' ? W.wildState : null);
    if (wsFn) {
      var st = wsFn.call(WILD || W); var kills = Math.max(0, Math.floor(_num(st && st.kills, 0)));
      if (_lastWildKills == null) { _lastWildKills = kills; return { kills: 0, delta: 0, baseline: true }; }
      var d = kills - _lastWildKills; _lastWildKills = kills;
      if (d > 0) { notify('wildKill', d, {}); return { kills: d, delta: d }; }
    }
    return { kills: 0, delta: 0 };
  } catch (e) { stats.errors++; return { kills: 0, delta: 0, error: true }; }
}

function pollEnvironment() {
  try {
    var s = ensureState(); if (!s) return { changed: false };
    var app = D.app || null, mode = app && app.mode ? String(app.mode) : '';
    var changed = false;
    /* 1) 레벨 해금 + q7 Lv.6 */
    var lvRes = syncLevel(false); if (lvRes && lvRes.newly && lvRes.newly.length) changed = true;
    /* 2) 펫 보유 수 (q8) */
    var q = currentQuest();
    if (q) {
      var needsPet = false, needsCafe = false, needsGreet = false, needsVisit = false, needsDungeon = false, i, j;
      for (i = 0; i < q.steps.length; i++) {
        var evs = q.steps[i].events || [];
        if (evs.indexOf('pet') >= 0) needsPet = true;
        if (evs.indexOf('cafe') >= 0) needsCafe = true;
        if (evs.indexOf('greet') >= 0) needsGreet = true;
        if (evs.indexOf('visit') >= 0) needsVisit = true;
        if (evs.indexOf('dungeon') >= 0) needsDungeon = true;
      }
      if (needsPet) {
        var petCount = 0;
        try { petCount = (typeof D.codexCount === 'function') ? D.codexCount() : new Set(((_game() || {}).captured || []).map(function (c) { return c && c.key; })).size; } catch (e) { petCount = 0; }
        var pr = notify('pet', petCount, null, { absolute: true, silent: true }); if (pr && pr.changed && pr.changed.length) changed = true;
      }
      if (needsCafe && mode === 'cafe') { var cr = notify('cafe', 1, {}, { silent: true }); if (cr && cr.changed && cr.changed.length) changed = true; }
      if (needsDungeon && mode === 'dungeon') { var dr = notify('dungeon', 1, {}, { silent: true }); if (dr && dr.changed && dr.changed.length) changed = true; }
      var Fd = W && W.field, P = Fd && Fd.player;
      if ((needsGreet || needsVisit) && mode === 'field' && P && isFinite(P.x) && isFinite(P.z)) {
        if (needsGreet) {
          var ws = null; try { var VL = root.VillageLife || D.VillageLife; if (VL && typeof VL.walkersInfo === 'function') ws = VL.walkersInfo(); } catch (e) {}
          if (Array.isArray(ws)) {
            for (j = 0; j < ws.length; j++) {
              var w = ws[j]; if (!w || w.kind !== 'villager') continue;
              var dx = _num(w.x, 999) - P.x, dz = _num(w.z, 999) - P.z;
              if (dx * dx + dz * dz <= 3.4 * 3.4) { var gr = notify('greet', 1, { npc: w.name || '상인' }, { silent: true }); if (gr && gr.changed && gr.changed.length) { changed = true; break; } }
            }
          }
        }
        if (needsVisit) {
          var zones = _visitZones();
          for (j = 0; j < zones.length; j++) {
            var z = zones[j]; var ddx = P.x - z.x, ddz = P.z - z.z;
            if (ddx * ddx + ddz * ddz <= z.r * z.r) { var vr = notify('visit', 1, { zone: z.zone }, { silent: true }); if (vr && vr.changed && vr.changed.length) { changed = true; break; } }
          }
        }
      }
    }
    return { changed: changed };
  } catch (e) { stats.errors++; return { changed: false, error: true }; }
}
function _visitZones() {
  var out = [], Fd = W && W.field;
  try {
    if (Fd && Fd.SNOW) out.push({ zone: 'snow', x: _num(Fd.SNOW.x, 46), z: _num(Fd.SNOW.z, -74), r: Math.max(4, _num(Fd.SNOW.r, 18)) });
    if (Fd && Fd.RUINS) out.push({ zone: 'ruins', x: _num(Fd.RUINS.x, 34), z: _num(Fd.RUINS.z, 32), r: 12 });
    if (!out.length) {
      var st = null; try { if (W && W.wildV93 && typeof W.wildV93.wildState === 'function') st = W.wildV93.wildState(); } catch (e) {}
      var lm = st && st.landmarks;
      if (lm && lm.snowfield) out.push({ zone: 'snow', x: _num(lm.snowfield.x, 46), z: _num(lm.snowfield.z, -74), r: Math.max(4, _num(lm.snowfield.r, 18)) });
    }
    if (!out.length) out.push({ zone: 'snow', x: 46, z: -74, r: 18 }, { zone: 'ruins', x: 34, z: 32, r: 12 });
  } catch (e) {}
  return out;
}

/* ================================================================ 9) 런타임 훅 (기존 파일 무접촉 — 함수 감싸기) */
function hasMarker(fn) { var n = 0; while (typeof fn === 'function' && n++ < 30) { if (fn.__v173qt) return true; fn = fn.__v173qtOrig; } return false; }
function hookOnce(obj, key, factory) {
  try {
    if (!obj || typeof obj[key] !== 'function') return false;
    var cur = obj[key]; if (hasMarker(cur)) return true;
    var wrapped = factory(cur); wrapped.__v173qt = true; wrapped.__v173qtOrig = cur;
    obj[key] = wrapped; return true;
  } catch (e) { stats.errors++; return false; }
}
function hookDataApi() {
  try {
    hookOnce(D, 'load', function (orig) {
      return function () {
        var res = orig.apply(this, arguments);
        try {
          _loaded = true;
          var g = _game();
          if (g) { if (!g.questTame || typeof g.questTame !== 'object' || Array.isArray(g.questTame)) g.questTame = defaultQuestTame(); ensureState(); }
        } catch (e) { stats.errors++; }
        return res;
      };
    });
    hookOnce(D, 'defaultGame', function (orig) {
      return function () {
        var g = orig.apply(this, arguments);
        try { if (g && typeof g === 'object' && (!g.questTame || typeof g.questTame !== 'object' || Array.isArray(g.questTame))) g.questTame = defaultQuestTame(); } catch (e) { stats.errors++; }
        return g;
      };
    });
    hookOnce(D, 'arcadeResult', function (orig) {
      return function (gameId, res) {
        var out = orig.apply(this, arguments);
        try { recordArcade(gameId, res && res.win); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'dungeonBossReward', function (orig) {
      return function (floor) {
        var out = orig.apply(this, arguments);
        try { recordDungeon(floor); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'addHeroXp', function (orig) {
      return function (n) {
        var out = orig.apply(this, arguments);
        try { syncLevel(false); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'enterDungeon', function (orig) {
      return function (floor) {
        var out = orig.apply(this, arguments);
        try { recordDungeon(floor); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'cafeServeVisitor', function (orig) {
      return function () {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok) recordCafe(); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'cafeInteract', function (orig) {
      return function () {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok) recordCafe(); } catch (e) { stats.errors++; }
        return out;
      };
    });
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 10) CSS 주입 · DOM UI */
function installCss(doc) {
  try {
    doc = doc || _doc(); if (!doc || !doc.head) return null;
    var ex = doc.getElementById(STYLE_ID);
    if (!ex && doc.querySelector) ex = doc.querySelector('link[data-v173-qt]');
    if (ex) return ex;
    var hrefs = doc.querySelectorAll ? doc.querySelectorAll('link[rel="stylesheet"]') : [];
    for (var i = 0; i < hrefs.length; i++) { var h = hrefs[i].getAttribute ? (hrefs[i].getAttribute('href') || '') : ''; if (h.indexOf('style-v173-quest-tame.css') >= 0) return hrefs[i]; }
    var link = doc.createElement('link');
    link.rel = 'stylesheet'; link.id = STYLE_ID; link.href = CSS_HREF; link.setAttribute('data-v173-qt', '1');
    doc.head.appendChild(link);
    return link;
  } catch (e) { stats.errors++; return null; }
}

var chipEl = null, drawerEl = null, drawerBodyEl = null, badgeEl = null, badgeTxtEl = null, badgeIcoEl = null;
var drawerOpen = false, drawerTab = 'quests', domBound = false, uiLastKey = '';
var place = { top: 0, visible: true, drawerTop: 0, drawerMaxH: 0, land: false, left: LAYOUT.left };
var BODY_OPEN_CLASS = 'v173-qt-open';

function setOpenClass(on) {
  try { var doc = _doc(); if (doc && doc.body && doc.body.classList) doc.body.classList.toggle(BODY_OPEN_CLASS, !!on); } catch (e) {}
}
function ensureDom() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    var host = doc.getElementById('hud') || doc.body;
    if (!chipEl) chipEl = doc.getElementById('qtChip');
    if (!chipEl) { chipEl = doc.createElement('button'); chipEl.id = 'qtChip'; chipEl.setAttribute('type', 'button'); host.appendChild(chipEl); }
    chipEl.className = 'v173-qt-chip';
    chipEl.setAttribute('aria-label', '메인 퀘스트 · 레벨 해금 · 테이밍 도감 열기');
    applyCollapsed();
    if (chipEl.parentNode !== host) host.appendChild(chipEl);

    if (!drawerEl) drawerEl = doc.getElementById('qtDrawer');
    if (!drawerEl) {
      drawerEl = doc.createElement('section'); drawerEl.id = 'qtDrawer';
      drawerEl.innerHTML =
        '<div class="qt-dr-head">' +
          '<b class="qt-dr-title">모험 안내서</b>' +
          '<div class="qt-tabs" role="tablist">' +
            '<button type="button" class="qt-tab" data-qt-tab="quests" role="tab">퀘스트</button>' +
            '<button type="button" class="qt-tab" data-qt-tab="levels" role="tab">레벨 해금</button>' +
            '<button type="button" class="qt-tab" data-qt-tab="tame" role="tab">테이밍</button>' +
          '</div>' +
          '<button type="button" class="qt-x" data-qt-close="1" aria-label="모험 안내서 닫기">닫기</button>' +
        '</div>' +
        '<div class="qt-dr-body" id="qtDrawerBody"></div>';
      host.appendChild(drawerEl);
    } else if (drawerEl.parentNode !== host) host.appendChild(drawerEl);
    drawerEl.className = 'v173-qt-drawer';
    drawerEl.setAttribute('aria-hidden', drawerOpen ? 'false' : 'true');
    drawerBodyEl = drawerEl.querySelector ? drawerEl.querySelector('#qtDrawerBody') : null;

    if (!badgeEl) badgeEl = doc.getElementById('qtTameBadge');
    if (!badgeEl) {
      badgeEl = doc.createElement('div'); badgeEl.id = 'qtTameBadge'; badgeEl.setAttribute('aria-hidden', 'true');
      badgeEl.innerHTML = '<img class="qt-tb-ico" src="' + _chibi('paw') + '" alt="" draggable="false"><span class="qt-tb-txt">포획 가능!</span>';
      host.appendChild(badgeEl);
    } else if (badgeEl.parentNode !== host) host.appendChild(badgeEl);
    badgeEl.className = 'v173-qt-tame-badge';
    badgeIcoEl = badgeEl.querySelector ? badgeEl.querySelector('.qt-tb-ico') : null;
    badgeTxtEl = badgeEl.querySelector ? badgeEl.querySelector('.qt-tb-txt') : null;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function chipHTML(info) {
  if (!info) return '';
  var ic = info.icon || 'book_dex';
  var unlock = info.unlockLabel ? '<span class="v173-qt-unlock">' + _esc(info.unlockLabel) + '</span>' : '';
  var fold = foldToggleHTML();
  if (info.allDone) {
    return '<img class="v173-qt-ico" src="' + _chibi(ic) + '" alt="" draggable="false"><span class="v173-qt-txt">' + _esc(info.text) + '</span><span class="v173-qt-prog">' + _esc(info.progressText) + '</span>' + unlock + fold;
  }
  return '<img class="v173-qt-ico" src="' + _chibi(ic) + '" alt="" draggable="false">' +
    '<span class="v173-qt-txt">' + _esc(info.text) + '</span>' +
    '<span class="v173-qt-prog">' + _esc(info.progressText) + '</span>' + unlock + fold;
}

/* v181(44695): 접기 토글 — 유니코드 삼각형/화살표 0 · CSS 보더 꺾쇠(i.v173-qt-fold-ico)만 사용 */
function foldToggleHTML() {
  return '<span class="v173-qt-fold" data-qt-fold="1" role="button" tabindex="0" aria-label="퀘스트 트래커 접기"><i class="v173-qt-fold-ico" aria-hidden="true"></i></span>';
}

/* v181(44695): 접힘 상태 반영 — .is-collapsed + data-qt-collapsed + aria-expanded */
function applyCollapsed() {
  try {
    if (!chipEl) return !!collapsed;
    if (chipEl.classList) chipEl.classList.toggle('is-collapsed', !!collapsed);
    if (chipEl.setAttribute) {
      chipEl.setAttribute('data-qt-collapsed', collapsed ? '1' : '0');
      chipEl.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      chipEl.setAttribute('aria-label', collapsed ? '퀘스트 트래커 펼치기' : '메인 퀘스트 · 레벨 해금 · 테이밍 도감 열기');
    }
    if (chipEl.style && chipEl.style.setProperty) {
      chipEl.style.setProperty('--v173-qt-fold-w', COLLAPSE_W + 'px');
      chipEl.style.setProperty('--v173-qt-fold-h', COLLAPSE_H + 'px');
    }
  } catch (e) { stats.errors++; }
  return !!collapsed;
}
function isCollapsed() { return !!collapsed; }
function setCollapsed(on, opts) {
  collapsed = !!on;
  if (!opts || opts.persist !== false) _lsSet(COLLAPSE_KEY, collapsed ? '1' : '0');
  applyCollapsed();
  if (collapsed && drawerOpen) { try { closeDrawer(); } catch (e) {} }
  _sfx(['uiClick']);
  return collapsed;
}
function toggleCollapsed(force) { return setCollapsed(force != null ? !!force : !collapsed); }

function drawerQuestHTML() {
  var views = questViews(); var s = ensureState(); var h = '';
  h += '<div class="qt-dr-lead"><img class="qt-lead-ico" src="' + _chibi('book_dex') + '" alt="" draggable="false"><span>메인 퀘스트 ' + (s ? Math.min(8, s.stage - 1) : 0) + '/8 완료 · 마을 NPC 가 이어 주는 모험 이야기</span></div>';
  for (var i = 0; i < views.length; i++) {
    var q = views[i];
    var stTxt = q.state === 'done' ? '완료' : (q.state === 'active' ? '진행 중' : '잠김');
    var steps = '';
    for (var j = 0; j < q.steps.length; j++) {
      var st = q.steps[j];
      steps += '<div class="qt-step' + (st.done ? ' done' : '') + '">' +
        '<img class="qt-step-ico" src="' + _chibi(st.done ? 'check_ok' : (q.state === 'locked' ? 'lock_gold' : 'target_aim')) + '" alt="" draggable="false">' +
        '<span class="qt-step-tx">' + _esc(st.text) + '</span>' +
        '<span class="qt-step-pg">' + st.cur + '/' + st.goal + '</span></div>';
    }
    h += '<div class="qt-qrow ' + q.state + '">' +
      '<div class="qt-q-head"><img class="qt-q-ico" src="' + _chibi(q.icon || 'book_dex') + '" alt="" draggable="false">' +
      '<div class="qt-q-meta"><b class="qt-q-title">' + q.step + '. ' + _esc(q.title) + '</b>' +
      '<span class="qt-q-npc">' + _esc(q.npc) + ' · ' + _esc(q.role) + ' · ' + _esc(q.place) + '</span></div>' +
      '<span class="qt-q-state ' + q.state + '">' + stTxt + '</span></div>' +
      (q.state === 'locked' ? '' : steps) +
      '<div class="qt-q-rw"><img class="qt-rw-ico" src="' + _chibi('gift_box') + '" alt="" draggable="false"><span>' + _esc(q.rewardLabel) + '</span></div>' +
      (q.unlock ? '<div class="qt-q-unlock"><img class="qt-rw-ico" src="' + _chibi('key_gold') + '" alt="" draggable="false"><span>' + _esc(q.unlock.label) + '</span></div>' : '') +
      '</div>';
  }
  return h;
}
function drawerLevelHTML() {
  var lvl = heroLevel(); var nx = nextLevelUnlock(lvl); var h = '';
  h += '<div class="qt-dr-lead"><img class="qt-lead-ico" src="' + _chibi('star_gold') + '" alt="" draggable="false"><span>현재 Lv.' + lvl + ' · ' + (nx ? ('다음 해금 Lv.' + nx.lv + ' 「' + _esc(nx.title) + '」') : '모든 해금 완료!') + '</span></div>';
  for (var i = 0; i < LEVEL_UNLOCKS.length; i++) {
    var u = LEVEL_UNLOCKS[i]; var s = ensureState(); var on = !!(s && s.unlocked[u.key]);
    h += '<div class="qt-lvrow' + (on ? ' on' : '') + (lvl >= u.lv ? ' reached' : '') + '">' +
      '<span class="qt-lv-num">Lv.' + u.lv + '</span>' +
      '<img class="qt-lv-ico" src="' + _chibi(on ? u.icon : 'lock_gold') + '" alt="" draggable="false">' +
      '<div class="qt-lv-meta"><b class="qt-lv-title">' + _esc(u.title) + '</b><span class="qt-lv-desc">' + _esc(u.desc) + '</span></div>' +
      '<span class="qt-lv-state">' + (on ? '해금됨' : ('Lv.' + u.lv + ' 필요')) + '</span></div>';
  }
  return h;
}
function drawerTameHTML() {
  var s = ensureState(); var dex = getTamedDex(); var h = '';
  var cs = _num(s && s.materials.captureSnack, 0), rs = _num(s && s.materials.rareSnack, 0);
  h += '<div class="qt-dr-lead"><img class="qt-lead-ico" src="' + _chibi('paw') + '" alt="" draggable="false"><span>테이밍 도감 ' + dex.length + '종 · 포획 간식 ' + cs + ' · 희귀 간식 ' + rs + '</span></div>';
  h += '<div class="qt-tame-rule">' +
    '<div class="qt-rule-line"><img class="qt-rw-ico" src="' + _chibi('heart_hp') + '" alt="" draggable="false"><span>HP 35% 이하로 몰아넣기</span></div>' +
    '<div class="qt-rule-line"><img class="qt-rw-ico" src="' + _chibi('sword') + '" alt="" draggable="false"><span>같은 종 3마리 처치하고 길들이기</span></div>' +
    '<div class="qt-rule-line"><img class="qt-rw-ico" src="' + _chibi('snack') + '" alt="" draggable="false"><span>좋아하는 간식 주면 확정 포획!</span></div>' +
    '</div>';
  if (!dex.length) {
    h += '<div class="qt-tame-empty"><img class="qt-empty-ico" src="' + _chibi('egg') + '" alt="" draggable="false"><span>아직 테이밍한 몬스터가 없어요. 약해진 몬스터에게 골드 림 배지가 뜨면 포획해 보세요!</span></div>';
  } else {
    for (var i = 0; i < dex.length; i++) {
      var d = dex[i];
      h += '<div class="qt-dexrow"><img class="qt-dex-ico" src="' + _chibi('paw') + '" alt="" draggable="false">' +
        '<div class="qt-dex-meta"><b class="qt-dex-ko">' + _esc(d.ko) + '</b><span class="qt-dex-sub">' + _esc(d.petKo ? (d.petKo + ' 합류') : '포획 기록') + ' · 간식 ' + _esc(d.snackKo) + '</span></div>' +
        '<span class="qt-dex-cnt">×' + d.count + '</span></div>';
    }
  }
  h += '<div class="qt-snack-title">종족별 선호 간식</div><div class="qt-snack-grid">';
  for (var k in TAME_SNACKS) if (_own(TAME_SNACKS, k)) {
    var sn = TAME_SNACKS[k];
    h += '<div class="qt-snackrow"><img class="qt-snack-ico" src="' + _chibi(sn.icon) + '" alt="" draggable="false"><span>' + _esc(sn.ko) + '</span></div>';
  }
  h += '</div>';
  return h;
}

function updateUI() {
  try {
    if (!ensureDom()) return false;
    var info = trackerInfo();
    var key = [info.questId, info.text, info.progressText, info.unlockLabel, drawerTab].join('|');
    if (chipEl) {
      var html = chipHTML(info);
      if (chipEl._qtH !== html) { chipEl.innerHTML = html; chipEl._qtH = html; }
      if (chipEl.setAttribute) chipEl.setAttribute('data-qt-quest', info.questId || 'done');
      applyCollapsed();
    }
    if (drawerTab !== 'quests' && drawerTab !== 'levels' && drawerTab !== 'tame') drawerTab = 'quests';
    if (drawerEl && drawerBodyEl) {
      if (uiLastKey !== key || drawerOpen) {
        drawerBodyEl.innerHTML = drawerTab === 'levels' ? drawerLevelHTML() : (drawerTab === 'tame' ? drawerTameHTML() : drawerQuestHTML());
        if (drawerEl.querySelectorAll) {
          var tabs = drawerEl.querySelectorAll('.qt-tab');
          for (var i = 0; i < tabs.length; i++) {
            var on = tabs[i].getAttribute('data-qt-tab') === drawerTab;
            if (tabs[i].classList) tabs[i].classList.toggle('on', on);
            if (tabs[i].setAttribute) tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
          }
        }
      }
      if (drawerEl.classList) drawerEl.classList.toggle('open', !!drawerOpen);
      if (drawerEl.setAttribute) drawerEl.setAttribute('aria-hidden', drawerOpen ? 'false' : 'true');
    }
    uiLastKey = key; uiChanged = false;
    placeUI();
    return true;
  } catch (e) { stats.errors++; return false; }
}

function openDrawer(tab) {
  try {
    if (tab === 'quests' || tab === 'levels' || tab === 'tame') drawerTab = tab;
    drawerOpen = true; setOpenClass(true);
    try { if (W && typeof W.fairyHide === 'function') W.fairyHide(); } catch (e) {}
    updateUI(); _sfx(['uiClick']);
    return true;
  } catch (e) { stats.errors++; return false; }
}
function closeDrawer() {
  drawerOpen = false; setOpenClass(false);
  try { if (drawerEl) { if (drawerEl.classList) drawerEl.classList.remove('open'); if (drawerEl.setAttribute) drawerEl.setAttribute('aria-hidden', 'true'); } } catch (e) {}
  _sfx(['uiClick']);
  return true;
}
function toggleDrawer() { return drawerOpen ? closeDrawer() : openDrawer(); }
function setTab(tab) { if (tab !== 'quests' && tab !== 'levels' && tab !== 'tame') return drawerTab; drawerTab = tab; uiLastKey = ''; updateUI(); _sfx(['uiTab']); return drawerTab; }

function bindEvents() {
  try {
    var doc = _doc(); if (!doc || domBound) return false;
    doc.addEventListener('click', function (ev) {
      try {
        var t = ev && ev.target; if (!t || !t.closest) return;
        /* v181(44695): 접기 토글 — stopPropagation 으로 드로어 오작동 방지 */
        var fold = t.closest('[data-qt-fold]');
        if (fold) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); toggleCollapsed(); return; }
        var chip = t.closest('#qtChip');
        if (chip) {
          /* 접힘 상태: 1탭 → 펼침 (드로어는 열지 않는다) */
          if (collapsed) { if (ev.stopPropagation) ev.stopPropagation(); toggleCollapsed(false); return; }
          toggleDrawer(); return;
        }
        var tab = t.closest('[data-qt-tab]'); if (tab) { setTab(tab.getAttribute('data-qt-tab')); return; }
        if (t.closest('[data-qt-close]') || t.closest('#qtDrawer .qt-x')) { closeDrawer(); return; }
      } catch (e) { stats.errors++; }
    });
    doc.addEventListener('keydown', function (ev) {
      try {
        if (!ev) return;
        var tg = ev.target;
        if ((ev.key === 'Enter' || ev.key === ' ' || ev.keyCode === 13 || ev.keyCode === 32) && tg && tg.closest && tg.closest('[data-qt-fold]')) {
          if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); toggleCollapsed(); return;
        }
        if ((ev.key === 'Escape' || ev.keyCode === 27) && drawerOpen) closeDrawer();
      } catch (e) {}
    });
    try { if (typeof root.addEventListener === 'function') root.addEventListener('resize', function () { try { placeUI(); } catch (e) {} }); } catch (e) {}
    domBound = true; return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 11) 기하 (순수) — 0px² 검산 */
function isLandscapeWh(vw, vh) { return _num(vw, 390) > _num(vh, 844); }
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return (w > 0 && h > 0) ? +(w * h).toFixed(2) : 0;
}
function chipRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var land = opt.land != null ? !!opt.land : isLandscapeWh(vw, vh);
  var top = opt.top != null ? _num(opt.top, 0) : (land ? LAYOUT.topLandscape : LAYOUT.topPortrait);
  var maxW = Math.max(120, Math.min(LAYOUT.chipMaxW, Math.round(vw * LAYOUT.chipVwCap), vw - LAYOUT.left - LAYOUT.right));
  var w = Math.min(opt.w != null ? _num(opt.w, maxW) : maxW, maxW);
  return { x: LAYOUT.left, y: top, w: w, h: _num(opt.h, LAYOUT.chipH), r: LAYOUT.left + w, b: top + _num(opt.h, LAYOUT.chipH), anchor: 'left' };
}
function drawerRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var w = Math.max(240, Math.min(LAYOUT.drawerW, vw - 24));
  var x = Math.round((vw - w) / 2);
  var top = opt.top != null ? _num(opt.top, 0) : (isLandscapeWh(vw, vh) ? 112 : 280);
  var maxH = opt.maxH != null ? _num(opt.maxH, 0) : Math.max(160, vh - top - 14);
  var h = Math.min(opt.h != null ? _num(opt.h, 420) : 420, maxH);
  return { x: x, y: top, w: w, h: h, r: x + w, b: top + h };
}
function tameBadgeRect(vw, vh, opt) {
  opt = opt || {}; var w = _num(opt.w, 96), h = _num(opt.h, LAYOUT.badgeH);
  var sx = _num(opt.sx, _num(vw, 390) / 2), sy = _num(opt.sy, _num(vh, 844) / 2);
  var x = Math.round(_clamp(sx - w / 2, 4, Math.max(4, _num(vw, 390) - w - 4)));
  var y = Math.round(_clamp(sy - h, 4, Math.max(4, _num(vh, 844) - h - 4)));
  return { x: x, y: y, w: w, h: h, r: x + w, b: y + h };
}
function resolveTop(o) {
  o = o || {};
  var top = _num(o.base, 0);
  if (o.minTop != null && isFinite(o.minTop)) top = Math.max(top, _num(o.minTop, top));
  if (o.hudBottom != null && isFinite(o.hudBottom) && o.hudBottom > 0) top = Math.max(top, Math.round(o.hudBottom) + LAYOUT.gap);
  if (o.extraBottom != null && isFinite(o.extraBottom) && o.extraBottom > 0) top = Math.max(top, Math.round(o.extraBottom) + LAYOUT.gap);
  var h = _num(o.h, LAYOUT.chipH);
  var maxTop = (o.maxTop != null && isFinite(o.maxTop)) ? _num(o.maxTop, 1e9) : 1e9;
  return { top: top, h: h, bottom: top + h, maxTop: maxTop, visible: (top + h) <= maxTop };
}

/* ---- 실측 배치 — 상단 HUD 아래 · 하단 조작 위 · 겹치면 숨김 ---- */
function _rectOf(el) {
  try { if (!el || typeof el.getBoundingClientRect !== 'function') return null; var r = el.getBoundingClientRect(); if (!r || !(r.width > 1 || r.height > 1)) return null; return r; } catch (e) { return null; }
}
function _hOverlaps(r, x1, x2) { return !!r && r.right > x1 && r.left < x2; }
function placeUI() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return { top: LAYOUT.topPortrait, visible: true };
    var vw = _num(root.innerWidth, 390), vh = _num(root.innerHeight, 844); var land = vw > vh;
    var chipMaxW = Math.max(120, Math.min(LAYOUT.chipMaxW, Math.round(vw * LAYOUT.chipVwCap), vw - LAYOUT.left - LAYOUT.right));
    var left = LAYOUT.left, rightX = left + chipMaxW;
    var chatR = _rectOf(doc.getElementById('chatBtn')), codexR = _rectOf(doc.getElementById('codexChip'));
    var mcR = _rectOf(doc.querySelector ? doc.querySelector('#hudTL .v9-mini-col') : null);
    var tl = _rectOf(doc.getElementById('hudTL')), tr = _rectOf(doc.getElementById('hudTR')), heroR = _rectOf(doc.getElementById('heroHud'));
    var tlColR = _rectOf(doc.querySelector ? doc.querySelector('#hudTL .v9-tl-col') : null);
    var fl = doc.getElementById('flMini'); var flR = (fl && !(fl.classList && (fl.classList.contains('v152-fl-off') || fl.classList.contains('v152-fl-mini')))) ? _rectOf(fl) : null;
    var acR = _rectOf(doc.getElementById('actionCluster')), joyR = _rectOf(doc.getElementById('joyBase'));
    var base = land ? LAYOUT.topLandscape : LAYOUT.topPortrait;
    var maxTop = vh - 8;
    if (acR) maxTop = Math.min(maxTop, acR.top);
    if (joyR) maxTop = Math.min(maxTop, joyR.top);
    var o, minTop, res;
    if (land) {
      /* v177(44652) 가로 — heroHud/flMini/토스트 아래 스택 유지 + vh*0.36 상한 클램프 */
      var hbL = 0;
      if (chatR) hbL = Math.max(hbL, chatR.bottom);
      if (codexR) hbL = Math.max(hbL, codexR.bottom);
      if (mcR) hbL = Math.max(hbL, mcR.bottom);
      if (hbL <= 0 && tl) hbL = tl.bottom;
      if (_hOverlaps(tlColR, left, rightX)) hbL = Math.max(hbL, tlColR.bottom);
      if (_hOverlaps(heroR, left, rightX)) hbL = Math.max(hbL, heroR.bottom);
      if (_hOverlaps(flR, left, rightX)) hbL = Math.max(hbL, flR.bottom);
      var toastR = _rectOf(doc.getElementById('toastLayer'));
      if (toastR && toastR.bottom > 0 && toastR.bottom < vh * 0.45 && _hOverlaps(toastR, left, rightX)) hbL = Math.max(hbL, toastR.bottom);
      minTop = LAYOUT.left;
      o = { base: hbL > 0 ? minTop : base, minTop: minTop, h: LAYOUT.chipH, maxTop: maxTop - LAYOUT.gap };
      if (hbL > 0) o.hudBottom = hbL;
      res = resolveTop(o);
      if (res.top < minTop) res.top = minTop;
      var landCap = Math.max(minTop, Math.round(vh * LAYOUT.topLandscapeMaxVh));
      if (res.top > landCap) res.top = landCap;
    } else {
      /* v179(44665): 세로는 오직 #chatBtn·#codexChip 하단 +8px 만 기준.
         #toastLayer(빈 레이어도 폭 340 → bottom=top 292) · #flMini · #tl/#tlCol/heroHud 박스가 칩을 중앙(43%)으로 밀지 못한다.
         top 은 [180px, vh*0.30] 하드 클램프 — 390×844 기준 ≤253px. */
      var hb = 0;
      if (chatR && chatR.bottom > 0) hb = Math.max(hb, chatR.bottom);
      if (codexR && codexR.bottom > 0) hb = Math.max(hb, codexR.bottom);
      minTop = LAYOUT.topPortraitMin;
      var cap = Math.max(minTop, Math.round(vh * LAYOUT.topPortraitMaxVh));
      var want = hb > 0 ? Math.round(hb) + LAYOUT.gap : base;
      var topP = _clamp(want, minTop, cap);
      o = { base: topP, minTop: topP, h: LAYOUT.chipH, maxTop: maxTop - LAYOUT.gap };
      res = resolveTop(o);
      res.top = topP;
    }
    /* 드로어 — 상단 HUD 아래 중앙 · 화면 안에 들어오게 */
    var dh = 0;
    if (tl) dh = Math.max(dh, tl.bottom); if (tr) dh = Math.max(dh, tr.bottom); if (land && heroR) dh = Math.max(dh, heroR.bottom); if (flR) dh = Math.max(dh, flR.bottom);
    var dTop = Math.max(land ? 16 : 24, dh > 0 ? Math.round(dh) + LAYOUT.drawerGap : base);
    if (dTop > vh - 180) dTop = Math.max(12, vh - 180);
    var dMaxH = Math.max(140, vh - dTop - 14);
    try {
      var de = doc.body;
      if (de && de.style && typeof de.style.setProperty === 'function') {
        de.style.setProperty('--v173-qt-top', Math.round(res.visible ? res.top : Math.max(minTop, res.top)) + 'px');
        de.style.setProperty('--v173-qt-drawer-top', Math.round(dTop) + 'px');
        de.style.setProperty('--v173-qt-drawer-maxh', Math.round(dMaxH) + 'px');
      }
    } catch (e) {}
    try { if (chipEl && chipEl.classList) chipEl.classList.toggle('v173-qt-off', !res.visible); } catch (e) {}
    place.top = res.top; place.visible = res.visible; place.drawerTop = dTop; place.drawerMaxH = dMaxH; place.land = land; place.left = left;
    return { top: res.top, visible: res.visible, drawerTop: dTop, drawerMaxH: dMaxH, land: land };
  } catch (e) { stats.errors++; return { top: LAYOUT.topPortrait, visible: true }; }
}

/* ---- 포획 가능 배지 (카메라 투영 · DOM 1개 재사용) ---- */
function _tameableMobsInField() {
  var out = [], pool = _pool(); if (!pool) return out;
  var Fd = W && W.field, P = Fd && Fd.player; if (!P) return out;
  for (var i = 0; i < pool.length; i++) {
    var M = pool[i]; if (!M || M.dying || M.active === false) continue;
    var c = canTame(M); if (!c.can) continue;
    var dx = _num(M.x, 0) - P.x, dz = _num(M.z, 0) - P.z, d2 = dx * dx + dz * dz;
    if (d2 > 30 * 30) continue;
    out.push({ mob: M, dist2: d2, check: c });
  }
  out.sort(function (a, b) { return a.dist2 - b.dist2; });
  return out;
}
function updateTameBadge() {
  try {
    if (!badgeEl) return false;
    var doc = _doc(); var show = false;
    var app = D.app || null; var mode = app && app.mode ? String(app.mode) : '';
    var Fd = W && W.field, cam = Fd && Fd.cam; var THREE_ = root.THREE || null;
    if (!drawerOpen && mode === 'field' && cam && THREE_ && typeof THREE_.Vector3 === 'function') {
      var cands = _tameableMobsInField();
      if (cands.length) {
        var vw = _num(root.innerWidth, 390), vh = _num(root.innerHeight, 844);
        for (var i = 0; i < cands.length; i++) {
          var M = cands[i].mob;
          var v = new THREE_.Vector3(_num(M.x, 0), 1.9, _num(M.z, 0)).project(cam);
          if (!(v.z <= 1) || !isFinite(v.x) || !isFinite(v.y)) continue;
          var sx = (v.x * 0.5 + 0.5) * vw, sy = (-v.y * 0.5 + 0.5) * vh;
          if (sx < 12 || sx > vw - 12 || sy < 40 || sy > vh - 40) continue;
          var rc = tameBadgeRect(vw, vh, { sx: sx, sy: sy - 12 });
          if (badgeEl.style && badgeEl.style.setProperty) { badgeEl.style.setProperty('left', rc.x + 'px'); badgeEl.style.setProperty('top', rc.y + 'px'); }
          show = true;
          if (badgeTxtEl) { var tx = '포획 가능! (' + (cands[i].mob.ko || speciesOf(M.src).ko) + ')'; if (badgeTxtEl.textContent !== tx) badgeTxtEl.textContent = tx; }
          break;
        }
      }
    }
    if (badgeEl.classList) badgeEl.classList.toggle('on', show);
    if (badgeEl.setAttribute) badgeEl.setAttribute('aria-hidden', show ? 'false' : 'true');
    return show;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 12) 틱 · 부팅 */
var timerId = null, timerStarted = false, ticksSinceUI = 0;
function tick(now) {
  try {
    /* v181 병렬 3 (#72484): 미니게임 배타 모드 동안 본게임(들판 킬·환경·포획 배지) 350ms 폴링 0 */
    var _MX = root.CPL && root.CPL.MinigameExclusive;
    if (_MX && typeof _MX.isOn === 'function' && _MX.isOn()) { _stat('skipped'); return; }
    _stat('ticks'); ticksSinceUI++;
    pollWildKills();
    pollEnvironment();
    updateTameBadge();
    if (uiChanged) { ticksSinceUI = 0; updateUI(); }
    else if (ticksSinceUI >= 6) { ticksSinceUI = 0; placeUI(); }
  } catch (e) { stats.errors++; }
}
function startTimer() {
  try {
    if (timerStarted || typeof root.setInterval !== 'function') return false;
    timerStarted = true; timerId = root.setInterval(function () { tick(); }, TICK_MS);
    try { if (timerId && typeof timerId.unref === 'function') timerId.unref(); } catch (e) {}
    return true;
  } catch (e) { timerStarted = false; return false; }
}
function stop() { try { if (timerId != null && typeof root.clearInterval === 'function') root.clearInterval(timerId); } catch (e) {} timerId = null; timerStarted = false; return true; }

function boot() {
  try {
    hookDataApi();
    installCss();
    ensureDom();
    bindEvents();
    try { syncLevel(true); } catch (e) {}
    updateUI();
    startTimer();
    return true;
  } catch (e) { stats.errors++; return false; }
}

function state() {
  var s = ensureState(); var info = trackerInfo();
  return {
    version: VERSION, stage: s ? s.stage : 1, questId: (currentQuest() || {}).id || null, tracker: info,
    progress: s ? s.progress : {}, done: s ? s.done : {}, unlocked: s ? s.unlocked : {}, title: s ? s.title : '',
    kills: s ? s.kills : { total: 0, bySpecies: {} }, tamedTotal: s ? s.tamedTotal : 0, dexCount: getDexCount(),
    materials: s ? s.materials : {}, level: heroLevel(), nextUnlock: nextLevelUnlock(),
    drawerOpen: drawerOpen, tab: drawerTab, collapsed: !!collapsed, place: { top: place.top, visible: place.visible, drawerTop: place.drawerTop, land: place.land }
  };
}
function resetState() { var g = _game(); if (!g) return false; g.questTame = defaultQuestTame(); uiChanged = true; try { updateUI(); } catch (e) {} return true; }

/* ================================================================ 13) 공개 API */
var API = {
  version: VERSION, name: NAME, STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF,
  QUESTS: QUESTS, LEVEL_UNLOCKS: LEVEL_UNLOCKS, TAME_RULE: TAME_RULE, TAME_SNACKS: TAME_SNACKS, MONSTER_SPECIES: MONSTER_SPECIES, LAYOUT: LAYOUT,
  defaultQuestTame: defaultQuestTame, ensureState: ensureState, state: state, resetState: resetState,
  currentQuest: currentQuest, questById: questById, questViews: questViews, progressOf: progressOf, trackerInfo: trackerInfo, rewardLabel: rewardLabel,
  notify: notify, recordKill: recordKill, recordArcade: recordArcade, recordGreet: recordGreet, recordCafe: recordCafe, recordVisit: recordVisit, recordTame: recordTame, recordDungeon: recordDungeon,
  completeQuest: completeQuest, claimQuest: completeQuest,
  levelUnlocksFor: levelUnlocksFor, nextLevelUnlock: nextLevelUnlock, applyLevelUnlocks: applyLevelUnlocks, applyUnlock: applyUnlock, isUnlocked: isUnlocked, syncLevel: syncLevel, levelViews: levelViews,
  speciesOf: speciesOf, snackInfo: snackInfo, mobInfo: mobInfo, canTame: canTame, offerSnack: offerSnack, tryTame: tryTame, getTamedDex: getTamedDex, getDexCount: getDexCount,
  pollWildKills: pollWildKills, pollEnvironment: pollEnvironment,
  installCss: installCss, ensureDom: ensureDom, bindEvents: bindEvents, updateUI: updateUI, placeUI: placeUI, updateTameBadge: updateTameBadge,
  openDrawer: openDrawer, closeDrawer: closeDrawer, toggleDrawer: toggleDrawer, setTab: setTab, isDrawerOpen: function () { return drawerOpen; }, getTab: function () { return drawerTab; },
  COLLAPSE_KEY: COLLAPSE_KEY, COLLAPSE_W: COLLAPSE_W, COLLAPSE_H: COLLAPSE_H, isCollapsed: isCollapsed, setCollapsed: setCollapsed, toggleCollapsed: toggleCollapsed, applyCollapsed: applyCollapsed,
  chipRect: chipRect, drawerRect: drawerRect, tameBadgeRect: tameBadgeRect, overlapArea: overlapArea, resolveTop: resolveTop, isLandscapeWh: isLandscapeWh,
  hookDataApi: hookDataApi, install: boot, boot: boot, tick: tick, stop: stop, stats: function () { return Object.assign({}, stats); },
  _setClock: function (fn) { _nowFn = (typeof fn === 'function') ? fn : function () { return Date.now(); }; return true; },
  _resetClock: function () { _nowFn = function () { return Date.now(); }; return true; }
};

try { D.QuestTame = API; } catch (e) {}
try { D.V173QuestTame = API; } catch (e) {}
try { root.QuestTame = API; } catch (e) {}
try { if (!root.D) root.D = D; if (root.D) root.D.QuestTame = API; } catch (e) {}   /* brief 표기: window.D.QuestTame */
try { if (typeof module !== 'undefined' && module.exports) module.exports = API; } catch (e) {}

/* 평가 시점 즉시 훅 (부팅 순서 안전) + DOM 준비되면 boot */
try { hookDataApi(); } catch (e) {}
try {
  var _d0 = _doc();
  if (_d0) {
    if (_d0.readyState === 'loading') _d0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
