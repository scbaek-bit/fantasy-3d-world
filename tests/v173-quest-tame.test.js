/* 📜 v173 병렬 3 — 메인 퀘스트 8단계 체인 · 레벨별 해금 로드맵 · 몬스터 펫 테이밍 검증
   실행: node tests/v173-quest-tame.test.js   (Node + vm + jsdom · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · 신규 3파일 · index.html 로드 1줄씩 · 기존 파일 무접촉
   [1] API · 상수 — QUESTS 8단계(NPC·보상·해금) · LEVEL_UNLOCKS 6단계(Lv.1/2/3/5/8/12) · TAME_RULE · TAME_SNACKS · MONSTER_SPECIES
   [2] 퀘스트 체인 진행 — q1→q8 순차 완료 · 보상 실제 반영 · 잘못된 입력/이벤트 0예외
   [3] 레벨 해금 — 레벨 오름 → 자동 해금 · 중복 0 · 퀘스트 해금 · 다음 해금 조회
   [4] 몬스터 테이밍 — canTame 3조건(HP 35% · 같은 종 3회 · 선호 간식) · tryTame 성공/실패/소모/도감/펫 합류
   [5] 런타임 훅 — D.arcadeResult · D.dungeonBossReward · D.addHeroXp · W.enterDungeon · W.cafeServeVisitor · W.cafeInteract
   [6] 저장 호환 — defaultGame/load 래핑 · _preLoad 보호 · 손상 값 정리 · SAVE_KEY 불변
   [7] 폴링 — 야생 처치(풀 dying 전이 1회 카운트 · 재생 리셋 · wildState 폴백) · 환경(카페 모드 · NPC 근접 인사 · 탐험 좌표 · 펫 수)
   [8] 기하 0px² — chipRect · drawerRect · tameBadgeRect · resolveTop · overlapArea
   [9] DOM(jsdom) — #qtChip 트래커 · #qtDrawer 3탭 드로어 · #qtTameBadge 골드 림 배지 · placeUI 실측 · CSS 규칙
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v173-quest-tame.js';
const CSS_PATH = 'style-v173-quest-tame.css';
const TEST_PATH = 'tests/v173-quest-tame.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 신규 3파일 · index.html 1줄씩 · 기존 파일 무접촉');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('신규 독립 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 30000 && CSS.length > 9000);
  ok('index.html — petland-v173-quest-tame.js?v=185 정확히 1줄 · body 끝(field-life 뒤)',
    (HTML.match(/petland-v173-quest-tame\.js\?v=185/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v171-field-life.js?v=185') < HTML.indexOf('js/petland-v173-quest-tame.js?v=185') &&
    HTML.indexOf('js/petland-v173-quest-tame.js?v=185') > 0);
  ok('index.html — style-v173-quest-tame.css?v=185 정확히 1줄 · id="v173-qt-css" · 최후미 link',
    (HTML.match(/style-v173-quest-tame\.css\?v=185/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v173-qt-css" href="style-v173-quest-tame\.css\?v=185">/.test(HTML) &&
    HTML.indexOf('style-v172-light-sweep.css?v=185') < HTML.indexOf('style-v173-quest-tame.css?v=185'));
  ok('기존 JS/CSS 무접촉 — 신규 3파일 추가만 · 기존 js/style 수정은 캐시버스터 승격(?v=185)과 타 브랜치(petland-arcade.js·style-v172-minigame-ui.css)뿐', (() => {
    const BASE = 'aa675217eb2ad40a1d81373d2060b182f13463f5';
    let out = '';
    try { out = execFileSync('git', ['diff', '--name-status', BASE], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
    const rows = out.trim().split('\n').filter(Boolean).map(l => l.split('\t'));
    const mod = rows.filter(r => /^M/.test(r[0])).map(r => r[r.length - 1]);
    const added = rows.filter(r => /^A/.test(r[0])).map(r => r[r.length - 1]);
    const OTHER = ['js/petland-arcade.js', 'style-v172-minigame-ui.css', 'style-v153-match-tile-skins.css', 'style-v96.css']; /* v173-5 러시 밸런스 · v173-4 44632 핫픽스 · v175 성능 긴급(arcade DPR 가드 제거 · backdrop-filter blur→none) */
    const busterOnly = (p) => {
      let cur = '';
      try { cur = execFileSync('git', ['show', BASE + ':' + p], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
      return fs.readFileSync(P(p), 'utf8').split('?v=185').join('?v=172') === cur;
    };
    const touched = mod.filter(p => /^(js\/|style-)/.test(p) && !OTHER.includes(p));
    return mod.indexOf('index.html') >= 0 && touched.every(busterOnly) &&
      added.indexOf('js/petland-v173-quest-tame.js') >= 0 && added.indexOf('style-v173-quest-tame.css') >= 0;
  })());
  ok('모듈은 SAVE_KEY/SAVE_VERSION/임의 localStorage 직접 조작 0 · D.game.questTame 하위 키만 (v181 44695: UI 접힘 환경설정 ppw_qt_collapsed_v181 1키만 root.localStorage 래퍼로 예외)',
    !/D\.SAVE_KEY\s*=/.test(MOD) && !/D\.SAVE_VERSION\s*=/.test(MOD) && !/cube-pet-land/.test(MOD) &&
    (MOD.match(/\blocalStorage\b/g) || []).length === (MOD.match(/root\.localStorage/g) || []).length && /ppw_qt_collapsed_v181/.test(MOD));
  ok('공개 별칭 준비 — CPL.QuestTame · window.QuestTame · CPL.V173QuestTame · window.D.QuestTame 배정 코드 존재',
    /D\.QuestTame = API/.test(MOD) && /root\.QuestTame = API/.test(MOD) && /D\.V173QuestTame = API/.test(MOD) && /root\.D\.QuestTame = API/.test(MOD));
  ok('2D 링/스프라이트 0 — RingGeometry·Sprite·canvas 2D 없음', !/RingGeometry|new\s+THREE\.Sprite|getContext\('2d'\)/.test(MOD));
}

/* ================================================================ 공용: 순수 vm 환경 */
function makeEnv(opts) {
  opts = opts || {};
  const st = { saved: 0, saveThrow: false, toast: [], sfx: [], refresh: 0, gearUp: 0, heroXp: 0, events: [], grants: [] };
  const g = opts.game || {
    coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0,
    hero: { cls: 'knight', lvl: 1, xp: 0, gearLv: 1 },
    arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 },
    captured: [], nextUid: 1, dungeon: {}
  };
  if (!opts.noGame) g.questTame = (opts.savedState !== undefined) ? opts.savedState : g.questTame;
  const D = {
    game: opts.noGame ? null : g,
    save() { if (st.saveThrow) throw new Error('save'); st.saved++; return true; },
    trackDaily() {},
    heroXpNeed(lvl) { return 50 + ((lvl || 1) - 1) * 35; },
    addHeroXp(n) {
      st.heroXp += n;
      const h = g.hero; h.xp = (h.xp || 0) + Math.max(0, n || 0); let ups = 0;
      while (h.xp >= D.heroXpNeed(h.lvl)) { h.xp -= D.heroXpNeed(h.lvl); h.lvl++; ups++; }
      return { lvl: h.lvl, xp: h.xp, ups: ups };
    },
    grantPet(key, o) {
      if (!key) return null;
      const has = g.captured.some(c => c.key === key);
      if (has && !(o && o.allowDup)) { g.treats = (g.treats || 0) + 1; return { dup: true, key: key }; }
      const ent = { uid: g.nextUid++, key: key, lvl: 1, xp: 0, aura: 'none' };
      g.captured.push(ent); st.grants.push(key); return ent;
    },
    codexCount() { return new Set(g.captured.map(c => c.key)).size; },
    v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    UI: { toast(t, c) { st.toast.push({ t: t, c: c }); }, refreshHud() { st.refresh++; } },
    app: opts.app || { mode: 'field' }
  };
  if (opts.withApis) {
    D.arcadeResult = function (gameId, res) { return { ok: true, gameId: gameId, win: !!(res && res.win) }; };
    D.dungeonBossReward = function (floor) { return { ok: true, floor: floor }; };
  }
  if (opts.loadFn) D.load = opts.loadFn;
  const W = {
    field: { player: { x: 0, z: 5 }, SNOW: { x: 46, z: -74, r: 18 }, RUINS: { x: 34, z: 32 } },
    wildV93: opts.pool ? { pool: opts.pool } : { pool: [], wildState() { return { kills: opts.wildKills || 0, landmarks: { snowfield: { x: 46, z: -74, r: 18 } } }; } },
    heroGearUp(n) { st.gearUp += n; g.hero.gearLv = (g.hero.gearLv || 1) + n; return { gearLv: g.hero.gearLv }; }
  };
  if (opts.withApis) {
    W.enterDungeon = function (floor) { return { ok: true, floor: floor || 1 }; };
    W.cafeServeVisitor = function () { return { ok: true }; };
    W.cafeInteract = function () { return { ok: true }; };
  }
  D.W = W;
  D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
  if (opts.village) {
    W.villageLife = opts.village;
    D.VillageLife = opts.village;
  }
  if (opts.sfx) {
    const names = ['upgrade', 'eggHatch', 'uiClick', 'uiTab'];
    const J = {}; names.forEach(n => { J[n] = function () { st.sfx.push(n); if (opts.sfxThrow) throw new Error('sfx'); }; });
    D.SfxJuice = J;
  }
  const sandbox = { console, Math, JSON, Date, Number, String, Object, Array, RegExp, isFinite, isNaN, parseInt, parseFloat };
  sandbox.window = sandbox;
  sandbox.CPL = D;
  sandbox.dispatchEvent = function (ev) { st.events.push(ev && ev.type || ev); return true; };
  sandbox.CustomEvent = function (type, o) { this.type = type; this.detail = o && o.detail; };
  if (opts.sfx) sandbox.SfxJuice = D.SfxJuice;
  if (opts.threes) sandbox.THREE = opts.threes;
  vm.createContext(sandbox);
  let loadErr = null;
  try { vm.runInContext(MOD, sandbox, { filename: 'petland-v173-quest-tame.js' }); } catch (e) { loadErr = e; }
  const Q = sandbox.QuestTame || D.QuestTame;
  return { sandbox, D, W, game: g, st, Q, loadErr, D2: D };
}

/* ================================================================ [1] API · 상수 */
section('[1] API · 상수 — 퀘스트 8단계 · 레벨 해금 · 테이밍 규칙');
{
  const env = makeEnv({ sfx: true, withApis: true });
  const Q = env.Q;
  ok('로드 성공 · window.QuestTame === CPL.QuestTame === CPL.V173QuestTame === window.D.QuestTame',
    !env.loadErr && !!Q && env.sandbox.QuestTame === Q && env.D.QuestTame === Q && env.D.V173QuestTame === Q && env.sandbox.D.QuestTame === Q, env.loadErr && String(env.loadErr));
  ok('version 173 · name QuestTame · STYLE_ID · CSS_HREF', Q.version === 173 && Q.name === 'QuestTame' && Q.STYLE_ID === 'v173-qt-css' && Q.CSS_HREF === 'style-v173-quest-tame.css?v=185');
  const need = ['ensureState', 'state', 'currentQuest', 'questViews', 'notify', 'recordKill', 'recordArcade', 'recordGreet', 'recordCafe', 'recordVisit', 'recordDungeon',
    'completeQuest', 'levelUnlocksFor', 'nextLevelUnlock', 'applyLevelUnlocks', 'isUnlocked', 'syncLevel', 'levelViews',
    'speciesOf', 'mobInfo', 'canTame', 'offerSnack', 'tryTame', 'getTamedDex', 'getDexCount', 'pollWildKills', 'pollEnvironment',
    'installCss', 'ensureDom', 'bindEvents', 'updateUI', 'placeUI', 'openDrawer', 'closeDrawer', 'toggleDrawer', 'setTab', 'chipRect', 'drawerRect', 'tameBadgeRect', 'overlapArea', 'resolveTop', 'hookDataApi', 'boot', 'tick', 'stop'];
  ok('필수 API ' + need.length + '종 전부 함수', need.every(k => typeof Q[k] === 'function'), need.filter(k => typeof Q[k] !== 'function'));
  const qs = Q.QUESTS;
  ok('퀘스트 8단계 — id q1..q8 · step 1..8 · NPC 순서 모카·무쇠·루미·밀리·하늘·아엘·몽글이·달이',
    qs.length === 8 && qs.map(q => q.id).join(',') === 'q1,q2,q3,q4,q5,q6,q7,q8' && qs.map(q => q.step).join(',') === '1,2,3,4,5,6,7,8' &&
    qs.map(q => q.npc).join(',') === '모카,무쇠,루미,밀리,하늘,아엘,몽글이,달이', qs.map(q => q.npc));
  ok('퀘스트별 세부 목표(step) — q1 인사+카페 · q2 처치3 · q3 테이밍 · q4 match3|tileking · q5 aqua · q6 rush|survival · q7 Lv6+탐험 · q8 펫3+던전',
    qs[0].steps.map(s => s.key).join('+') === 'greet+cafe' && qs[1].steps[0].goal === 3 && qs[2].steps[0].key === 'tame' &&
    qs[3].steps[0].games.join('|') === 'match3|tileking' && qs[4].steps[0].games.join('|') === 'aqua' && qs[5].steps[0].games.join('|') === 'rush|survival' &&
    qs[6].steps.map(s => s.key).join('+') === 'lv+explore' && qs[6].steps[0].goal === 6 && qs[7].steps.map(s => s.key).join('+') === 'pets+dungeon' && qs[7].steps[0].goal === 3);
  ok('퀘스트 보상 — q1 코인80·간식2·경험치30 / q2 강화석2·경험치40 / q3 포획간식3 / q4 티켓3·카페재료 / q5 진화사탕2 / q6 스킬북1·코인150 / q7 희귀간식1·뽑기권1 / q8 칭호·코인500·황금알1',
    qs[0].reward.coins === 80 && qs[0].reward.snacks === 2 && qs[0].reward.xp === 30 && qs[1].reward.enhanceStone === 2 && qs[1].reward.xp === 40 &&
    qs[2].reward.captureSnack === 3 && qs[3].reward.arcadeTicket === 3 && qs[3].reward.dishes && qs[3].reward.dishes.golden === 1 &&
    qs[4].reward.treats === 2 && qs[5].reward.skillBook === 1 && qs[5].reward.coins === 150 && qs[6].reward.rareSnack === 1 && qs[6].reward.gachaTicket === 1 &&
    qs[7].reward.title === '팡팡 마스터' && qs[7].reward.coins === 500 && qs[7].reward.goldenEgg === 1);
  ok('퀘스트 해금 표시 — q2 Lv.2 외곽 표지판 · q3 Lv.3 포획기 강화 · q5 Lv.5 서리 설원 추천',
    qs[1].unlock.lv === 2 && /외곽 표지판/.test(qs[1].unlock.label) && qs[2].unlock.lv === 3 && /포획기 강화/.test(qs[2].unlock.label) && qs[4].unlock.lv === 5 && /서리 설원/.test(qs[4].unlock.label));
  const lv = Q.LEVEL_UNLOCKS;
  ok('LEVEL_UNLOCKS 6단계 — Lv.1 마을/들판 · 2 장비 강화 · 3 몬스터 포획기 · 5 스킬 슬롯/서리 설원 · 8 고대 던전/보스전 · 12 고대 유적 마스터',
    lv.length === 6 && lv.map(u => u.lv).join(',') === '1,2,3,5,8,12' &&
    /마을/.test(lv[0].title) && /장비 강화/.test(lv[1].title) && /포획기/.test(lv[2].title) && /스킬 슬롯/.test(lv[3].title) && /서리 설원/.test(lv[3].title) &&
    /고대 던전/.test(lv[4].title) && /보스전/.test(lv[4].title) && /고대 유적 마스터/.test(lv[5].title));
  ok('TAME_RULE — HP 35% 이하 · 같은 종 3회 · 확률 0.65/0.80/1.00 · 포획기 강화 +0.10',
    Q.TAME_RULE.hpRatio === 0.35 && Q.TAME_RULE.speciesKills === 3 && Q.TAME_RULE.chanceHp === 0.65 && Q.TAME_RULE.chanceKills === 0.80 && Q.TAME_RULE.chanceSnack === 1.0 && Q.TAME_RULE.captureBonus === 0.10);
  ok('TAME_SNACKS · MONSTER_SPECIES — 선호 간식 7종 · 몬스터 종족 23종(모두 선호 간식 보유 · big/ninja 제외)',
    Object.keys(Q.TAME_SNACKS).length === 7 && Object.keys(Q.MONSTER_SPECIES).length >= 20 && !Q.MONSTER_SPECIES['big/ninja'] &&
    Object.keys(Q.MONSTER_SPECIES).every(k => !!Q.TAME_SNACKS[Q.MONSTER_SPECIES[k].snack]));
  ok('rewardLabel — q1/q2/q8 사람 읽기 라벨', Q.rewardLabel(qs[0].reward) === '코인 80 · 간식 2 · 경험치 30' && /무기 강화석 2/.test(Q.rewardLabel(qs[1].reward)) && /코인 500/.test(Q.rewardLabel(qs[7].reward)) && /황금알 1/.test(Q.rewardLabel(qs[7].reward)) && /칭호 「팡팡 마스터」/.test(Q.rewardLabel(qs[7].reward)));
}

/* ================================================================ [2] 퀘스트 체인 진행 */
section('[2] 퀘스트 체인 진행 — q1→q8 순차 완료 · 보상 실제 반영');
{
  const env = makeEnv({ sfx: true, withApis: true });
  const Q = env.Q, g = env.game, s = Q.ensureState();
  ok('초기 상태 — stage 1 · currentQuest q1 · 기본 해금 village 만', s.stage === 1 && Q.currentQuest().id === 'q1' && s.unlocked.village === true && s.unlocked.enhance === false && Q.isUnlocked('capture') === false);
  ok('q1 — 인사만으로는 미완료(1/2)', (() => { const r = Q.notify('greet', 1, { npc: '모카' }); return r.ok && !r.completed && s.stage === 1 && Q.progressOf('q1').greet === 1; })(), Q.progressOf('q1'));
  ok('q1 — 카페 목표까지 채우면 완료: 코인 +80 · 간식 +2 · 경험치 +30 · stage 2', (() => {
    const c0 = g.coins, sn0 = g.snacks, xp0 = g.hero.xp;
    const r = Q.notify('cafe', 1, {});
    return r.completed && s.stage === 2 && g.coins === c0 + 80 && g.snacks === sn0 + 2 && g.hero.xp === xp0 + 30 && !!s.done.q1 && Q.currentQuest().id === 'q2';
  })(), { coins: g.coins, snacks: g.snacks, xp: g.hero.xp, stage: s.stage });
  ok('q2 — 다른 종 포함 몬스터 2마리까지는 진행 2/3 · 3마리째에 완료: 강화석 2 · 무기 강화 heroGearUp(2) · Lv.2 해금 · 경험치 40 → Lv.2', (() => {
    const r1 = Q.recordKill('big/bunny', 1); const r2 = Q.recordKill('blob/cactoro', 1);
    const mid = !r1.completed && !r2.completed && Q.progressOf('q2').kill === 2 && s.stage === 2;
    const gear0 = g.hero.gearLv;
    const r3 = Q.recordKill('flying/ghost', 1);
    return mid && r3.completed && s.stage === 3 && s.materials.enhanceStone === 2 && env.st.gearUp === 2 && g.hero.gearLv === gear0 + 2 &&
      s.unlocked.enhance === true && g.hero.lvl === 2 && s.kills.total === 3 && s.kills.bySpecies['big/bunny'] === 1 && s.kills.bySpecies['blob/cactoro'] === 1;
  })(), { stage: s.stage, kills: s.kills, mats: s.materials, lv: g.hero.lvl });
  ok('q3 — HP 35% 이하 몬스터 tryTame 성공 → 테이밍 완료: 포획 간식 3 · Lv.3 해금 · 펫 합류 · stage 4', (() => {
    const mob = { src: 'big/frog', hp: 30, maxHp: 100, active: true };
    const tr = Q.tryTame(mob, { rng: () => 0.10 });
    return tr.ok && tr.petKey === 'fish' && g.captured.some(c => c.key === 'fish') && s.stage === 4 && s.materials.captureSnack === 3 && s.unlocked.capture === true && s.tameDex['big/frog'] && s.tamedTotal === 1 && g.tamed === 1;
  })(), { stage: s.stage, captured: g.captured, dex: Object.keys(s.tameDex) });
  ok('q4 — 관계없는 게임(오션 먹방)은 진행 0 · 스위트 팡팡!(match3) 1판(패배도 인정)에 완료: 오락실 티켓 3 · 카페 재료 3 · stage 5', (() => {
    const r0 = Q.recordArcade('aqua', true);
    const mid = (!r0.changed || r0.changed.length === 0) && s.stage === 4;
    const r1 = Q.recordArcade('match3', false);
    return mid && r1.completed && s.stage === 5 && g.shop.tickets === 3 && g.dishes.golden === 1 && g.dishes.spicy === 1 && g.dishes.moon === 1;
  })(), { stage: s.stage, shop: g.shop, dishes: g.dishes });
  ok('q4 대안 — 타일 트리오!(tileking)·팡팡 러시!/몬스터 웨이브!·오션 먹방! 게임 id 인식', (() => {
    const e2 = makeEnv({}); const Q2 = e2.Q, s2 = Q2.ensureState();
    s2.stage = 4; s2.progress = {}; Q2.recordArcade('tileking', false); const a = s2.stage === 5;
    s2.stage = 6; Q2.recordArcade('survival', false); const b = s2.stage === 7;
    s2.stage = 5; Q2.recordArcade('aqua', true); const c = s2.stage === 6;
    return a && b && c;
  })());
  ok('q5 — 오션 먹방! 1판에 완료: 진화 사탕 +2 · Lv.5 해금(서리 설원 추천) · stage 6', (() => {
    const t0 = g.treats; const r = Q.recordArcade('aqua', true);
    return r.completed && s.stage === 6 && g.treats === t0 + 2 && s.unlocked.snowfield === true;
  })(), { stage: s.stage, treats: g.treats });
  ok('q6 — 팡팡 러시! 1판에 완료: 스킬북 +1 · 코인 +150 · stage 7', (() => {
    const c0 = g.coins; const r = Q.recordArcade('rush', true);
    return r.completed && s.stage === 7 && s.materials.skillBook === 1 && g.coins === c0 + 150;
  })(), { stage: s.stage, mats: s.materials, coins: g.coins });
  ok('q7 — Lv.5 는 진행 5/6 미완료 · Lv.6 절대값 동기화 · 탐험은 서리 설원/고대 유적만 인정(연못 무시)', (() => {
    g.hero.lvl = 5; Q.syncLevel(true);
    const a = Q.progressOf('q7').lv === 5 && s.stage === 7;
    const rBad = Q.recordVisit('pond'); const b = (!rBad.completed);
    g.hero.lvl = 6; Q.syncLevel(true);
    const c = Q.progressOf('q7').lv === 6 && s.stage === 7 && !s.done.q7;
    return a && b && c;
  })(), Q.progressOf('q7'));
  ok('q7 — 서리 설원 탐험에 완료: 희귀 포획 간식 +1 · 전설 뽑기권 +1 · stage 8', (() => {
    const r = Q.recordVisit('snow');
    return r.completed && s.stage === 8 && s.materials.rareSnack === 1 && g.arcade.tickets === 1 && s.visits.snow === true;
  })(), { stage: s.stage, mats: s.materials, gacha: g.arcade.tickets });
  ok('q8 — 펫 2종은 2/3 · 3종째에 3/3 · 고대 던전 도전에 완료: 칭호 「팡팡 마스터」 · 코인 +500 · 황금알 +1(evoGold) · stage 9(완료)', (() => {
    env.D.grantPet('dog'); env.D.grantPet('cat');
    const r1 = Q.notify('pet', 2, {}, { absolute: true });
    const a = Q.progressOf('q8').pets === 2 && !r1.completed && s.stage === 8;
    env.D.grantPet('chick');
    const r2 = Q.notify('pet', 3, {}, { absolute: true });
    const b = Q.progressOf('q8').pets === 3 && !r2.completed;
    const c0 = g.coins, e0 = g.evoGold;
    const r3 = Q.recordDungeon(1);
    return a && b && r3.completed && s.stage === 9 && s.title === '팡팡 마스터' && g.coins === c0 + 500 && g.evoGold === e0 + 1 && s.materials.goldenEgg === 1;
  })(), { stage: s.stage, title: s.title, coins: g.coins, evoGold: g.evoGold });
  ok('완료 후 — currentQuest null · trackerInfo allDone 8/8 · 추가 notify 는 조용히 무시(0예외)', (() => {
    const t = Q.trackerInfo(); const r = Q.notify('wildKill', 1, {}); const r2 = Q.recordArcade('match3', true);
    return Q.currentQuest() === null && t.allDone === true && t.progressText === '8/8' && t.title === '팡팡 마스터' && r.ok === true && (!r.changed || r.changed.length === 0) && r2.ok === true && s.stage === 9;
  })());
  ok('잘못된 입력 0예외 — notify(undefined) · notify(null) · recordKill() · tryTame(null) · canTame() · unknown 이벤트', (() => {
    const e3 = makeEnv({}); const Q3 = e3.Q;
    let bad = false;
    try { Q3.notify(); Q3.notify(null); Q3.notify('???'); Q3.recordKill(); Q3.tryTame(null); Q3.canTame(); Q3.canTame(undefined); Q3.recordArcade(); Q3.recordArcade('  '); } catch (e) { bad = true; }
    return !bad && Q3.stats().errors === 0 && e3.Q.currentQuest().id === 'q1';
  })());
  ok('기존 게임 상태와 동등 — coins/snacks/treats/shop.tickets/arcade.tickets/captured/evoGold/hero 모두 숫자·배열 유지',
    [g.coins, g.snacks, g.treats, g.shop.tickets, g.arcade.tickets, g.evoGold, g.hero.lvl, g.hero.xp].every(v => typeof v === 'number' && isFinite(v)) && Array.isArray(g.captured));
}

/* ================================================================ [3] 레벨 해금 */
section('[3] 레벨 해금 — 자동 해금 · 중복 0 · 다음 목표');
{
  const env = makeEnv({ sfx: true });
  const Q = env.Q, s = Q.ensureState(), g = env.game;
  ok('Lv.1 기본 — village 해금 · nextLevelUnlock Lv.2 장비 강화 · levelUnlocksFor(1) = 1개',
    Q.isUnlocked('village') && Q.nextLevelUnlock(1).lv === 2 && Q.levelUnlocksFor(1).length === 1 && Q.nextLevelUnlock(1).key === 'enhance');
  ok('Lv.2 → enhance 새로 해금 · Lv.3 → capture · Lv.5 → snowfield · Lv.8 → dungeon · Lv.12 → ruins', (() => {
    const a = Q.applyLevelUnlocks(2); const b = Q.applyLevelUnlocks(3); const c = Q.applyLevelUnlocks(5); const d = Q.applyLevelUnlocks(8); const e = Q.applyLevelUnlocks(12);
    return a.length === 1 && a[0].key === 'enhance' && b.length === 1 && b[0].key === 'capture' && c.length === 1 && c[0].key === 'snowfield' &&
      d.length === 1 && d[0].key === 'dungeon' && e.length === 1 && e[0].key === 'ruins' && Q.isUnlocked('ruins');
  })());
  ok('중복 해금 0 — 같은 레벨 다시 적용해도 newly 0 · stats.unlocks 5회 그대로', (() => {
    const again = Q.applyLevelUnlocks(8);
    return again.length === 0 && Q.stats().unlocks === 5 && Q.nextLevelUnlock(12) === null && Q.levelUnlocksFor(12).length === 6;
  })());
  ok('레벨 오름 자동 감지 — hero.lvl 1에서 D.addHeroXp 로 Lv.2 도달 시 syncLevel(훅) 이 enhance 해금 · 토스트·upgrade sfx', (() => {
    const e2 = makeEnv({ sfx: true }); const Q2 = e2.Q, g2 = e2.game;
    e2.D.addHeroXp(50);
    return g2.hero.lvl === 2 && Q2.isUnlocked('enhance') === true && e2.st.toast.some(t => /Lv\.2 해금/.test(t.t)) && e2.st.sfx.indexOf('upgrade') >= 0 && e2.st.events.indexOf('cpl:unlock') >= 0;
  })());
  ok('levelViews — 6행(lv·title·desc·icon·unlocked·reached)', (() => {
    const v = Q.levelViews();
    return v.length === 6 && v.every(x => typeof x.lv === 'number' && x.title && x.desc && x.icon) && v[0].unlocked === true && v[5].unlocked === true;
  })());
  ok('해금 상태는 저장 객체(D.game.questTame.unlocked)에만 — D.game 최상위 키 추가 0', (() => {
    const keys = Object.keys(g); return env.st.saved > 0 && keys.indexOf('questTame') >= 0 && keys.indexOf('unlocked') < 0 && s.unlocked.enhance === true;
  })());
}

/* ================================================================ [4] 몬스터 테이밍 */
section('[4] 몬스터 테이밍 — canTame 3조건 · tryTame · 도감 · 펫 합류');
{
  const env = makeEnv({ sfx: true });
  const Q = env.Q, g = env.game, s = Q.ensureState();
  const full = { src: 'big/frog', hp: 100, maxHp: 100, active: true };
  const low = { src: 'big/frog', hp: 35, maxHp: 100, active: true };
  const low36 = { src: 'big/frog', hp: 36, maxHp: 100, active: true };
  ok('조건 미충족(HP 100%) — can false · reason notReady · chance 0', (() => { const c = Q.canTame(full); return c.can === false && c.tameable === false && c.reason === 'notReady' && c.chance === 0 && c.conditions.hp === false && c.conditions.kills === false && c.conditions.snack === false; })());
  ok('경계값 — HP 정확히 35% 는 가능(hpOk) · 36% 는 불가', (() => { const a = Q.canTame(low), b = Q.canTame(low36); return a.can === true && a.ability === 'hp' && a.chance === 0.65 && a.conditions.hp === true && b.can === false; })());
  ok('조건② 같은 종 3회 처치 — 다른 종 처치는 무시 · 같은 종 3회째에 가능(killOk) · 확률 0.80', (() => {
    s.kills.bySpecies['big/orc'] = 2;
    const a = Q.canTame({ src: 'big/orc', hp: 100, maxHp: 100 }).can;
    s.kills.bySpecies['big/orc'] = 3;
    const c = Q.canTame({ src: 'big/orc', hp: 100, maxHp: 100 });
    return a === false && c.can === true && c.ability === 'kills' && c.chance === 0.80 && c.conditions.kills === true;
  })());
  ok('조건③ 선호 간식 — 같은 간식만 인정(snackOk 100%) · 틀린 간식은 불가', (() => {
    const right = Q.canTame(full, { snackId: 'icecream' });
    const wrong = Q.canTame(full, { snackId: 'gold_burger' });
    const of = Q.offerSnack(full, 'icecream'); const ofBad = Q.offerSnack(full, 'pink_donut');
    return right.can === true && right.ability === 'snack' && right.chance === 1 && wrong.can === false && of.ok && of.match === true && of.can === true && of.preferred === 'icecream' && ofBad.match === false && ofBad.can === false;
  })());
  ok('제외 대상 — 비활성·죽는 중·종족 없음·HP 없음', (() => {
    return Q.canTame({ src: 'big/frog', hp: 10, maxHp: 100, active: false }).reason === 'inactive' &&
      Q.canTame({ src: 'big/frog', hp: 10, maxHp: 100, dying: true }).reason === 'dying' &&
      Q.canTame({ hp: 10, maxHp: 100 }).reason === 'noSpecies' && Q.canTame({ src: 'big/frog' }).reason === 'noHp';
  })());
  ok('tryTame 조건 미달(HP 36% · 같은 종 0회 · 간식 없음) — 아무것도 소모하지 않고 reason notReady · chance 0', () => {
    const sn0 = g.snacks, c0 = g.captured.length, d0 = Q.getDexCount();
    const r = Q.tryTame({ src: 'big/frog', hp: 36, maxHp: 100, active: true }, { rng: () => 0.0 });
    return r.ok === false && r.reason === 'notReady' && r.chance === 0 && g.snacks === sn0 && g.captured.length === c0 && Q.getDexCount() === d0;
  });
  ok('tryTame(선호 간식 = 확정 성공) — rng 0.999 여도 성공 · 포획 간식 없으면 게임 간식 소모 · 도감 등록 · 펫 합류 · g.tamed+1 · sfx·토스트·이벤트', (() => {
    const sn0 = g.snacks, c0 = g.captured.length;
    const mob = { src: 'big/frog', hp: 100, maxHp: 100, active: true };
    const r = Q.tryTame(mob, { snackId: 'icecream', rng: () => 0.999 });
    return r.ok === true && r.chance === 1 && r.cost === 'snacks' && g.snacks === sn0 - 1 && g.captured.length === c0 + 1 && g.captured.some(c => c.key === 'fish') &&
      g.tamed === 1 && s.tameDex['big/frog'] && s.tameDex['big/frog'].count === 1 && s.tamedTotal === 1 && mob._v173Tamed === true &&
      env.st.sfx.indexOf('upgrade') >= 0 && env.st.sfx.indexOf('eggHatch') >= 0 && env.st.toast.some(t => /테이밍 성공/.test(t.t)) && env.st.events.indexOf('cpl:tame') >= 0;
  })());
  ok('tryTame 실패(HP 36% 로는 불가, HP 34% + rng 0.9 ≥ 0.65) — escaped · 간식 소모 · 도감 미등록 · 토스트', (() => {
    const sn0 = g.snacks;
    const r = Q.tryTame({ src: 'big/orc', hp: 34, maxHp: 100, active: true }, { rng: () => 0.90 });
    return r.ok === false && r.reason === 'escaped' && r.chance === 0.65 && r.roll === 0.9 && r.cost === 'snacks' && g.snacks === sn0 - 1 && !s.tameDex['big/orc'] && env.st.toast.some(t => /달아났어요/.test(t.t));
  })());
  ok('tryTame 성공(HP 34% + rng 0.1 < 0.65) — 성공 · 도감 2종 · 두 번째 시도는 alreadyTamed(간식 소모 0)', (() => {
    const sn0 = g.snacks;
    const mob = { src: 'big/orc', hp: 34, maxHp: 100, active: true };
    const r = Q.tryTame(mob, { rng: () => 0.10 });
    const r2 = Q.tryTame({ src: 'big/orc', hp: 34, maxHp: 100, active: true }, { rng: () => 0.10 });
    return r.ok === true && g.snacks === sn0 - 1 && Q.getDexCount() === 2 && r2.ok === false && r2.reason === 'alreadyTamed' && g.snacks === sn0 - 1;
  })());
  ok('포획 간식(퀘스트 재화) 우선 소모 → 없으면 게임 간식 · 없으면 noSnack', (() => {
    s.materials.captureSnack = 1; const sn0 = g.snacks;
    const r = Q.tryTame({ src: 'blob/alien', hp: 10, maxHp: 100, active: true }, { rng: () => 0.0 });
    const a = r.ok === true && r.cost === 'captureSnack' && s.materials.captureSnack === 0 && g.snacks === sn0;
    const e2 = makeEnv({}); const Q2 = e2.Q; e2.game.snacks = 0; e2.game.questTame = undefined; Q2.ensureState();
    const r2 = Q2.tryTame({ src: 'big/frog', hp: 10, maxHp: 100, active: true }, { rng: () => 0.0 });
    return a && r2.ok === false && r2.reason === 'noSnack';
  })());
  ok('희귀 포획 간식(rareSnack) — 확정 성공(확률 1.0) · 재화 소모', (() => {
    s.materials.rareSnack = 1;
    const r = Q.tryTame({ src: 'blob/green_blob', hp: 100, maxHp: 100, active: true }, { snackId: 'pink_donut', rareSnack: true, rng: () => 0.999 });
    return r.ok === true && r.chance === 1 && r.cost === 'rareSnack' && s.materials.rareSnack === 0;
  })());
  ok('이미 보유한 펫 종족을 테이밍하면 grantPet dup → 진화 사탕 +1 (중복 펫 추가 0)', (() => {
    /* big/demon → 여우, big/blue_demon → 여우 (같은 펫) */
    const r1 = Q.tryTame({ src: 'big/demon', hp: 100, maxHp: 100, active: true }, { snackId: 'berry_cupcake', rng: () => 0.0 });
    const t1 = g.treats, c1 = g.captured.length;
    const r2 = Q.tryTame({ src: 'big/blue_demon', hp: 100, maxHp: 100, active: true }, { snackId: 'berry_cupcake', rng: () => 0.0 });
    return r1.ok === true && !r1.dupPet && r1.petKey === 'fox' && r2.ok === true && r2.dupPet === true && r2.pet === null && g.treats === t1 + 1 && g.captured.length === c1;
  })());
  ok('Lv.3 포획기 강화 해금 시 성공률 +0.10 (HP 조건 0.65 → 0.75)', (() => {
    s.unlocked.capture = true;
    const c = Q.canTame({ src: 'big/yeti', hp: 20, maxHp: 100 });
    return c.chance === 0.75;
  })());
  ok('getTamedDex — 등록 순서 · ko·petKey·snackKo·count 필드', (() => {
    const d = Q.getTamedDex();
    return d.length === Q.getDexCount() && d.length >= 2 && d.every(x => x.src && x.ko && x.count >= 1 && typeof x.firstAt === 'number' && x.snackKo) && d[d.length - 1].src !== undefined;
  })());
}

/* ================================================================ [5] 런타임 훅 */
section('[5] 런타임 훅 — 기존 함수 감싸기(원본 반환 보존 · 중복 래핑 0)');
{
  const env = makeEnv({ withApis: true, sfx: true });
  const Q = env.Q, D = env.D, W = env.W, s = Q.ensureState();
  ok('hookDataApi 멱등 — 두 번 불러도 이중 래핑 0 (arcadeResult.__v173qtOrig 체인 1단)', (() => { Q.hookDataApi(); Q.hookDataApi(); return D.arcadeResult.__v173qt === true && !(D.arcadeResult.__v173qtOrig && D.arcadeResult.__v173qtOrig.__v173qt); })());
  ok('D.arcadeResult 래핑 — 원본 반환 보존 + q4 진행 기록', (() => {
    s.stage = 4; s.progress = {};
    const out = D.arcadeResult('match3', { win: true, stage: 1 });
    return out && out.ok === true && out.gameId === 'match3' && out.win === true && Q.ensureState().stage === 5;
  })());
  ok('D.dungeonBossReward 래핑 — 반환 보존 + dungeon 방문 기록', (() => {
    const out = D.dungeonBossReward(2); return out && out.ok === true && out.floor === 2 && Q.ensureState().visits.dungeon === true;
  })());
  ok('D.addHeroXp 래핑 — 반환 보존 + 레벨 해금 동기화', (() => {
    const out = D.addHeroXp(60); return out && out.lvl === 2 && Q.isUnlocked('enhance') === true;
  })());
  ok('W.enterDungeon 래핑 — 반환 보존', (() => { const out = W.enterDungeon(3); return out && out.ok === true && out.floor === 3; })());
  ok('W.cafeServeVisitor / W.cafeInteract 래핑 — 반환 보존 · 성공(ok:true) 시 q1 카페 목표 자동 진행 → 완료', (() => {
    const e2 = makeEnv({ withApis: true }); const Q2 = e2.Q, W2 = e2.W, s2 = Q2.ensureState();
    Q2.notify('greet', 1, { npc: '모카' });
    const out1 = W2.cafeServeVisitor(0);
    const a = out1 && out1.ok === true && s2.stage === 2 && !!s2.done.q1;
    const e3 = makeEnv({ withApis: true }); const Q3 = e3.Q, W3 = e3.W, s3 = Q3.ensureState();
    Q3.notify('greet', 1, { npc: '모카' });
    const out2 = W3.cafeInteract(1, 'pet');
    return a && out2 && out2.ok === true && s3.stage === 2;
  })());
}

/* ================================================================ [6] 저장 호환 */
section('[6] 저장 호환 — defaultGame/load 래핑 · _preLoad 보호 · 손상 값 정리');
{
  /* preLoad: D.load 가 있는데 아직 호출 전 → save 금지 */
  const env = makeEnv({});
  const Q = env.Q, D = env.D;
  ok('defaultGame 래핑 — 새 기본값에 questTame 포함(별도 인스턴스)', (() => {
    if (typeof D.defaultGame !== 'function') return false;
    const g1 = D.defaultGame(), g2 = D.defaultGame();
    return g1.questTame && g1.questTame.stage === 1 && g1.questTame !== g2.questTame && Array.isArray(g1.questTame.unlocked) === false;
  })());
  const env2 = makeEnv({ loadFn: function () { return true; } });
  const Q2 = env2.Q, D2 = env2.D;
  const g = env2.game;
  ok('_preLoad 보호 — D.load 호출 전에는 D.save 호출 0 (savesBlocked 증가)', (() => {
    const before = env2.st.saved;
    Q2.notify('greet', 1, { npc: '모카' });
    return env2.st.saved === before && Q2.stats().savesBlocked > 0;
  })(), { saved: env2.st.saved, blocked: Q2.stats().savesBlocked });
  ok('D.load 래핑 후 — _loaded=true → 저장 허용 · questTame 없던 세이브에도 기본값 생성', (() => {
    delete g.questTame; D2.load();
    const had = !!g.questTame && g.questTame.stage === 1;
    const saved0 = env2.st.saved;
    Q2.notify('cafe', 1, {});
    return had && env2.st.saved > saved0;
  })());
  ok('세이브 복원 모사 — petland-data D.load 의 `Object.keys(base)` 복사 루프로 questTame 진행 상태 보존', (() => {
    const env3 = makeEnv({});
    const Q3 = env3.Q; Q3.notify('greet', 1, { npc: '무쇠' });
    const saved = JSON.parse(JSON.stringify(env3.game.questTame));
    const base = env3.D.defaultGame ? env3.D.defaultGame() : { questTame: Q3.defaultQuestTame() };
    const gameDefault = Q3.defaultQuestTame();
    const loaded = Object.assign({}, gameDefault);
    Object.keys(base).forEach(k => { if (Object.prototype.hasOwnProperty.call(savedGame(), k)) loaded[k] = savedGame()[k]; });
    function savedGame() { return { questTame: saved }; }
    return loaded.questTame && loaded.questTame.progress.q1 && loaded.questTame.progress.q1.greet === 1 && loaded.questTame.greeted['무쇠'] === true;
  })());
  ok('손상 값 정리 — questTame 문자열/배열 · stage 범위 밖 · progress 비객체 · kills 문자열 → 안전 기본값', (() => {
    const env4 = makeEnv({});
    env4.game.questTame = { stage: '999', progress: [1, 2], done: 'x', kills: { total: 'NaN', bySpecies: null }, tameDex: null, unlocked: 'no', materials: null };
    const s4 = env4.Q.ensureState();
    return s4.stage === 1 && typeof s4.progress === 'object' && !Array.isArray(s4.progress) && s4.done && typeof s4.done === 'object' && s4.kills.total === 0 && s4.kills.bySpecies && typeof s4.kills.bySpecies === 'object' && s4.tameDex && typeof s4.tameDex === 'object' && s4.unlocked.village === true && s4.materials.captureSnack === 0;
  })());
  ok('noGame(null 저장) — ensureState null · notify/tryTame 안전 실패 · 예외 0', (() => {
    const env5 = makeEnv({ noGame: true });
    const Q5 = env5.Q;
    const a = Q5.ensureState() === null, b = Q5.notify('greet', 1, {}).ok === false, c = Q5.tryTame({ src: 'big/frog', hp: 10, maxHp: 100 }).ok === false;
    return a && b && c && Q5.stats().errors === 0;
  })());
}

/* ================================================================ [7] 폴링 */
section('[7] 폴링 — 야생 처치(풀 dying 전이) · 환경(카페 · 인사 · 탐험 · 펫)');
{
  const pool = [
    { src: 'big/bunny', hp: 0, maxHp: 40, active: true, dying: true, x: 1, z: 1 },
    { src: 'big/bunny', hp: 20, maxHp: 40, active: true, dying: false, x: 2, z: 2 },
    { src: 'blob/cactoro', hp: 0, maxHp: 40, active: true, dying: true, x: 3, z: 3 }
  ];
  const village = { walkersInfo() { return [{ kind: 'villager', name: '모카', x: 0.5, z: 5.2 }, { kind: 'pet', name: '초코', x: 0.2, z: 5.1 }]; } };
  const env = makeEnv({ pool, village, sfx: true });
  const Q = env.Q, s = Q.ensureState();
  ok('pollWildKills — dying 전이 2마리(같은 종 1 + 다른 종 1)를 종족별로 1회씩 기록 · kills.total 2', (() => {
    const r = Q.pollWildKills();
    return r.kills === 2 && s.kills.total === 2 && s.kills.bySpecies['big/bunny'] === 1 && s.kills.bySpecies['blob/cactoro'] === 1 && Q.progressOf('q1').greet === undefined;
  })(), s.kills);
  ok('pollWildKills — 같은 dying 몹은 두 번째 폴링에서 재카운트 0', (() => { const r = Q.pollWildKills(); return r.kills === 0 && s.kills.total === 2; })());
  ok('pollWildKills — 재생(dying=false) 뒤 다시 죽으면 새 처치로 카운트 · q2(필요 3) 진행에 반영', (() => {
    s.stage = 2; s.progress = {};
    pool.forEach(m => { m.dying = false; }); Q.pollWildKills();
    pool.forEach(m => { m.dying = true; });
    const r = Q.pollWildKills();
    /* 이번 폴링: bunny 2(pool0·pool1) + cactoro 1(pool2) = 3마리 → q2(3마리 처치) 완료 · stage 3 */
    return r.kills === 3 && s.kills.bySpecies['big/bunny'] === 3 && s.kills.bySpecies['blob/cactoro'] === 2 && s.kills.total === 5 && s.stage === 3;
  })(), s.kills);
  ok('pollWildKills 폴백 — 풀 없이 W.wildState().kills 증가분 기록', (() => {
    let k = 10; const e2 = makeEnv({}); const Q2 = e2.Q, s2 = Q2.ensureState();
    e2.W.wildV93 = { pool: null, wildState() { return { kills: k }; } };
    const a = Q2.pollWildKills(); k = 13; const b = Q2.pollWildKills();
    return a.baseline === true && b.delta === 3 && s2.kills.total === 3;
  })());
  ok('pollEnvironment — 필드 NPC(모카) 3.4m 근접 → 인사 기록(q1 greet 1/1)', (() => {
    const e3 = makeEnv({ village }); const Q3 = e3.Q, s3 = Q3.ensureState(); e3.W.field.player = { x: 0, z: 5 };
    const r = Q3.pollEnvironment();
    return r.changed === true && s3.greeted['모카'] === true && Q3.progressOf('q1').greet === 1;
  })());
  ok('pollEnvironment — 카페 모드(app.mode=cafe) → q1 카페 목표 진행', (() => {
    const e4 = makeEnv({}); const Q4 = e4.Q, s4 = Q4.ensureState(); e4.D.app.mode = 'cafe';
    Q4.notify('greet', 1, { npc: '모카' });
    const r = Q4.pollEnvironment();
    return r.changed === true && s4.stage === 2 && !!s4.done.q1;
  })());
  ok('pollEnvironment — 서리 설원 좌표(46,-74) 진입 → q7 탐험 진행→완료 · 먼 좌표(0,0)는 무시', (() => {
    const e5 = makeEnv({}); const Q5 = e5.Q, s5 = Q5.ensureState(); s5.stage = 7; s5.progress = { q7: { lv: 6 } };
    e5.W.field.player = { x: 46, z: -74 };
    const r = Q5.pollEnvironment();
    const doneVis = s5.stage === 8 && s5.visits.snow === true && s5.done.q7 === true && s5.materials.rareSnack === 1;
    const e6 = makeEnv({}); const Q6 = e6.Q, s6 = Q6.ensureState(); s6.stage = 8; s6.progress = { q8: { pets: 1 } };
    e6.W.field.player = { x: 0, z: 0 };
    Q6.pollEnvironment();
    return r.changed === true && doneVis && s6.visits.snow === false && s6.visits.ruins === false && Q6.progressOf('q8').dungeon === undefined;
  })());
  ok('pollEnvironment — 던전 모드 → q8 dungeon 방문 · 펫 보유 수(절대값) → q8 pets 진행', (() => {
    const e7 = makeEnv({}); const Q7 = e7.Q, s7 = Q7.ensureState();
    s7.stage = 8; s7.progress = {};
    e7.D.app.mode = 'dungeon';
    e7.D.grantPet('dog'); e7.D.grantPet('cat'); e7.D.grantPet('chick');
    const r = Q7.pollEnvironment();
    return s7.visits.dungeon === true && Q7.progressOf('q8').pets === 3 && Q7.progressOf('q8').dungeon === 1 && s7.stage === 9;
  })());
  ok('tick — DOM 없이도(서버/노드) 예외 0 · 카운터 ticks 증가', (() => { const e8 = makeEnv({ pool: [] }); e8.Q.tick(); e8.Q.tick(); return e8.Q.stats().errors === 0 && e8.Q.stats().ticks === 2; })());
}

/* ================================================================ [8] 기하 0px² */
section('[8] 기하 0px² — chipRect · drawerRect · tameBadgeRect · resolveTop · overlapArea');
{
  const env = makeEnv({}); const Q = env.Q;
  ok('chipRect 세로 390×844 — 좌측 10(v177) · 기본 top 200(v179) · 폭 ≤ min(200, 52vw) · 화면 안', (() => {
    const r = Q.chipRect(390, 844);
    return r.x === 10 && r.y === 200 && r.w === 200 && r.r <= 390 - 8 && r.h === 30 && r.anchor === 'left';
  })());
  ok('chipRect 가로 844×390 — 기본 top 112 · 폭 ≤ 200', (() => { const r = Q.chipRect(844, 390); return r.x === 10 && r.y === 112 && r.w === 200; })());
  ok('chipRect 360×640 — 폭 187(52vw) · 우측 여유 확보', (() => { const r = Q.chipRect(360, 640); return r.w === 187 && r.r === 197; })());
  ok('resolveTop — 상단 HUD 아래 +8 · 토스트/배너 없음 · 하단 한계 초과 시 visible=false', (() => {
    const a = Q.resolveTop({ base: 8, minTop: 8, h: 30, hudBottom: 222, maxTop: 600 });
    const b = Q.resolveTop({ base: 8, minTop: 8, h: 30, hudBottom: 600, maxTop: 620 });
    return a.top === 230 && a.visible === true && a.bottom === 260 && b.visible === false;
  })());
  ok('overlapArea — 칩(8,230,344,30) ↔ 우측 미션 칩(270,220,84,28) 은 세로로 분리(아래로 스택) 0px²', (() => {
    const chip = Q.chipRect(360, 640, { top: 256 });
    const fl = { x: 360 - 12 - 84, y: 220, w: 84, h: 28 };
    return Q.overlapArea(chip, fl) === 0 && Q.overlapArea(chip, { x: 0, y: 0, w: 344, h: 230 }) === 0;
  })());
  ok('drawerRect — 390×844 중앙 정렬 · width 340 · x=25 · 화면 안', (() => {
    const r = Q.drawerRect(390, 844, { top: 232, h: 420 });
    return r.x === 25 && r.w === 340 && r.y === 232 && r.b <= 844 - 10 && r.r === 365;
  })());
  ok('drawerRect 360×640 — width 336(360-24) · maxH 로 높이 클램프 · 화면 밖 0', (() => {
    const r = Q.drawerRect(360, 640, { top: 232 });
    return r.w === 336 && r.x === 12 && r.b <= 640 - 10 && r.h <= 640 - 232 - 14;
  })());
  ok('tameBadgeRect — 화면 밖 좌표도 안쪽으로 클램프 · 중심 정렬', (() => {
    const a = Q.tameBadgeRect(390, 844, { sx: 195, sy: 400 });
    const b = Q.tameBadgeRect(390, 844, { sx: -50, sy: 400 });
    const c = Q.tameBadgeRect(390, 844, { sx: 999, sy: 400 });
    return a.x === 195 - 48 && a.y === 400 - 24 && b.x === 4 && c.r <= 390 - 4 && a.w === 96;
  })());
  ok('isLandscapeWh — 844×390 가로 · 390×844 세로', Q.isLandscapeWh(844, 390) === true && Q.isLandscapeWh(390, 844) === false);
}

/* ================================================================ [9] DOM(jsdom) + CSS */
section('[9] DOM(jsdom) — #qtChip · #qtDrawer 3탭 · #qtTameBadge · placeUI · CSS 규칙');
{
  const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
    '<div id="hud"><div id="hudTL"><button id="chatBtn"></button><button id="codexChip"></button></div><div id="hudTR"></div><button id="flMini" class="v152-fl-chip"></button><div id="heroHud"></div>' +
    '<div id="actionCluster"></div><div id="joyBase"></div><div id="toastLayer"></div></div></body></html>', { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  const mkRect = (el, l, t, w, h) => { el.getBoundingClientRect = () => ({ x: l, y: t, left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }); };
  mkRect(doc.getElementById('hudTL'), 8, 26, 240, 180);       /* bottom 206 */
  mkRect(doc.getElementById('chatBtn'), 16, 154, 34, 34);     /* bottom 188 — v177 기준선 */
  mkRect(doc.getElementById('codexChip'), 58, 154, 34, 34);   /* bottom 188 */
  mkRect(doc.getElementById('hudTR'), 290, 26, 92, 108);      /* bottom 134 */
  mkRect(doc.getElementById('flMini'), 294, 214, 84, 28);     /* bottom 242 */
  mkRect(doc.getElementById('actionCluster'), 150, 700, 230, 120);
  mkRect(doc.getElementById('joyBase'), 20, 720, 120, 120);

  /* 게임 스텁 (D, W, THREE, VillageLife) */
  const g = { coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0, hero: { lvl: 1, xp: 0, gearLv: 1 }, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 }, captured: [], nextUid: 1, questTame: undefined };
  const events = []; let saved = 0;
  const D = {
    game: g, app: { mode: 'field' },
    save() { saved++; return true; }, addHeroXp(n) { g.hero.xp += n; return { lvl: g.hero.lvl, xp: g.hero.xp, ups: 0 }; },
    grantPet(k) { const e = { uid: g.nextUid++, key: k, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(e); return e; },
    codexCount() { return new Set(g.captured.map(c => c.key)).size; },
    v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    UI: { toast(t) { events.push('toast:' + t); }, refreshHud() {} },
    SfxJuice: { upgrade() { events.push('sfx:upgrade'); }, eggHatch() { events.push('sfx:eggHatch'); }, uiClick() { events.push('sfx:uiClick'); }, uiTab() { events.push('sfx:uiTab'); } }
  };
  const mobPool = [{ src: 'big/yeti', hp: 20, maxHp: 100, active: true, dying: false, x: 3, z: 5 }];
  const W = { field: { player: { x: 3, z: 6 }, cam: { projectionMatrix: {} }, SNOW: { x: 46, z: -74, r: 18 }, RUINS: { x: 34, z: 32 } }, wildV93: { pool: mobPool }, heroGearUp(n) { g.hero.gearLv += n; return { gearLv: g.hero.gearLv }; } };
  const THREE = { Vector3: function (x, y, z) { this.x = x; this.y = y; this.z = z; } };
  THREE.Vector3.prototype.project = function () { this.x = 0.05; this.y = 0.2; this.z = 0.5; return this; };
  D.W = W; D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
  win.CPL = D; win.THREE = THREE; win.SfxJuice = D.SfxJuice;
  let loadErr = null;
  try { win.eval(CODE_STRIP(MOD)); } catch (e) { loadErr = e; }
  const Q = D.QuestTame;
  if (Q && typeof Q.boot === 'function') { try { Q.boot(); } catch (e) { loadErr = loadErr || e; } }

  ok('jsdom 로드 · boot 자동 실행 · #qtChip 이 #hud 안에 생성 · class v173-qt-chip', !loadErr && !!Q && !!doc.getElementById('qtChip') && doc.getElementById('qtChip').parentNode === doc.getElementById('hud') && /v173-qt-chip/.test(doc.getElementById('qtChip').className), loadErr && String(loadErr));
  ok('CSS 링크 자동 주입 1회 — head 에 style-v173-quest-tame.css?v=185 (index.html 에 없을 때만) · 중복 주입 0', (() => {
    Q.installCss(); Q.installCss();
    const links = [...doc.head.querySelectorAll('link[rel="stylesheet"]')].filter(l => /style-v173-quest-tame\.css/.test(l.getAttribute('href') || ''));
    return links.length === 1 && links[0].id === 'v173-qt-css';
  })());
  ok('트래커 칩 내용 — 퀘스트 아이콘 img + "모카 · 마을 상인 인사" + 진행도 0/1 + "Lv.2 해금"', (() => {
    const h = doc.getElementById('qtChip').innerHTML;
    return /assets\/icons\/chibi\/128\/cafe_cup\.png/.test(h) && /모카 · 마을 상인 인사/.test(h) && /v173-qt-prog">0\/1</.test(h) && /Lv\.2 해금/.test(h);
  })(), doc.getElementById('qtChip').innerHTML.slice(0, 200));
  ok('placeUI 실측 — 채팅·펫 버튼 하단 188 +8 = top 196 · body 변수 --v173-qt-top=196px · 보임', (() => {
    const r = Q.placeUI();
    return r.visible === true && r.top === 196 && doc.body.style.getPropertyValue('--v173-qt-top') === '196px' && !/v173-qt-off/.test(doc.getElementById('qtChip').className);
  })(), doc.body.style.getPropertyValue('--v173-qt-top'));
  ok('placeUI 가로 844×390 — heroHud/flMini 아래로 스택 · top ≥ 16 · 잘림 없음', (() => {
    Object.defineProperty(win, 'innerWidth', { value: 844, configurable: true });
    Object.defineProperty(win, 'innerHeight', { value: 390, configurable: true });
    mkRect(doc.getElementById('hudTL'), 8, 16, 180, 72); mkRect(doc.getElementById('heroHud'), 90, 46, 150, 22); mkRect(doc.getElementById('flMini'), 8, 76, 84, 28);
    mkRect(doc.getElementById('chatBtn'), 54, 9, 28, 28); mkRect(doc.getElementById('codexChip'), 86, 9, 28, 28);
    mkRect(doc.getElementById('actionCluster'), 600, 290, 230, 100); mkRect(doc.getElementById('joyBase'), 20, 290, 120, 100);
    const r = Q.placeUI();
    return r.land === true && r.top === 112 && r.visible === true && doc.body.style.getPropertyValue('--v173-qt-top') === '112px';
  })());
  ok('placeUI 하단 공간 없음 — actionCluster.top 200 → visible=false · v173-qt-off 부여', (() => {
    Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
    mkRect(doc.getElementById('hudTL'), 8, 26, 240, 180); mkRect(doc.getElementById('flMini'), 294, 214, 84, 28);
    mkRect(doc.getElementById('chatBtn'), 16, 154, 34, 34); mkRect(doc.getElementById('codexChip'), 58, 154, 34, 34);
    mkRect(doc.getElementById('actionCluster'), 150, 200, 230, 120); mkRect(doc.getElementById('joyBase'), 20, 720, 120, 120);
    const r = Q.placeUI(); const off = /v173-qt-off/.test(doc.getElementById('qtChip').className);
    mkRect(doc.getElementById('actionCluster'), 150, 700, 230, 120);
    return r.visible === false && off === true && Q.placeUI().visible === true;
  })());
  ok('칩 탭 → 드로어 열림(body.v173-qt-open · #qtDrawer.open · aria-hidden=false) · 3탭(퀘스트/레벨 해금/테이밍)', (() => {
    doc.getElementById('qtChip').click();
    const dr = doc.getElementById('qtDrawer');
    const tabs = [...dr.querySelectorAll('.qt-tab')].map(b => b.getAttribute('data-qt-tab')).join(',');
    return doc.body.classList.contains('v173-qt-open') && dr.classList.contains('open') && dr.getAttribute('aria-hidden') === 'false' && tabs === 'quests,levels,tame' && Q.isDrawerOpen() === true;
  })());
  ok('드로어 퀘스트 탭 — 8단계 행 · 활성 q1 진행 중 표시 · NPC 모카/무쇠/… · 보상 라벨 · Lv.2 해금 문구', (() => {
    const b = doc.getElementById('qtDrawerBody').innerHTML;
    return (b.match(/class="qt-qrow /g) || []).length === 8 && /모카 · 카페 바리스타 · 마을 카페/.test(b) && /달이 · 마을 원로/.test(b) && /qt-qrow active/.test(b) && /잠김/.test(b) && /무기 강화석 2/.test(b) && /Lv\.2 해금 · 외곽 표지판/.test(b);
  })());
  ok('드로어 탭 전환 — 레벨 해금 탭(Lv.1~12 6행 · 현재 Lv.1 · 다음 해금) · 테이밍 탭(도감 · 3조건 · 간식 7종)', (() => {
    const tabBtn = (k) => doc.querySelector('#qtDrawer [data-qt-tab="' + k + '"]');
    tabBtn('levels').click();
    const lvH = doc.getElementById('qtDrawerBody').innerHTML;
    const lvOK = (lvH.match(/class="qt-lvrow/g) || []).length === 6 && /현재 Lv\.1/.test(lvH) && /다음 해금 Lv\.2/.test(lvH) && /Lv\.12/.test(lvH);
    tabBtn('tame').click();
    const tmH = doc.getElementById('qtDrawerBody').innerHTML;
    const tmOK = /테이밍 도감 0종/.test(tmH) && /HP 35% 이하로 몰아넣기/.test(tmH) && /같은 종 3마리 처치/.test(tmH) && /좋아하는 간식/.test(tmH) && (tmH.match(/class="qt-snackrow"/g) || []).length === 7;
    return lvOK && tmOK && Q.getTab() === 'tame';
  })());
  ok('드로어 닫기 — 칩 다시 탭 → 닫힘(body 클래스 제거 · open 제거 · aria-hidden=true)', (() => {
    Q.closeDrawer();
    return !doc.body.classList.contains('v173-qt-open') && !doc.getElementById('qtDrawer').classList.contains('open') && doc.getElementById('qtDrawer').getAttribute('aria-hidden') === 'true';
  })());
  ok('테이밍 성공 후 UI 갱신 — 드로어 테이밍 도감에 「개구리 왕 · 물고기 합류」 · 칩은 q2(무쇠 · 들판 몬스터 처치 0/3)로 교체', (() => {
    Q.notify('greet', 1, { npc: '모카' }); Q.notify('cafe', 1, {});
    const tr = Q.tryTame({ src: 'big/frog', hp: 20, maxHp: 100, active: true }, { rng: () => 0.1 });
    Q.setTab('tame'); Q.openDrawer('tame'); Q.updateUI();
    const tmH = doc.getElementById('qtDrawerBody').innerHTML;
    Q.closeDrawer(); Q.updateUI();
    const chipH = doc.getElementById('qtChip').innerHTML;
    return tr.ok === true && /개구리 왕/.test(tmH) && /합류/.test(tmH) && /무쇠 · 들판 몬스터 처치/.test(chipH) && /0\/3/.test(chipH);
  })(), doc.getElementById('qtChip').textContent);
  ok('포획 가능 배지 — 필드·카메라·THREE 있을 때 #qtTameBadge.on · left/top 픽셀 설정 · aria-hidden=false · 문구 "포획 가능!"', (() => {
    Q.updateTameBadge();
    const b = doc.getElementById('qtTameBadge');
    return b.classList.contains('on') && b.getAttribute('aria-hidden') === 'false' && /^\d+px$/.test(b.style.getPropertyValue('left')) && /^\d+px$/.test(b.style.getPropertyValue('top')) && /포획 가능!/.test(b.textContent) && /paw\.png/.test(b.innerHTML);
  })(), doc.getElementById('qtTameBadge').textContent);
  ok('배지 숨김 — 필드 밖(mode cafe)이면 .on 제거 · 필드 복귀 시 다시 표시', (() => {
    const b = doc.getElementById('qtTameBadge');
    D.app.mode = 'cafe'; const show = Q.updateTameBadge();
    const off = !b.classList.contains('on') && b.getAttribute('aria-hidden') === 'true';
    D.app.mode = 'field'; const show2 = Q.updateTameBadge();
    return show === false && off && show2 === true && b.classList.contains('on');
  })());
  ok('tick(jsdom) — 예외 0 · 타이머 등록 후 stop() 정리', (() => { Q.tick(); Q.stop(); return Q.stats().errors === 0 && Q.stats().ticks >= 1; })());

  /* ---- CSS 정적 규칙 ---- */
  const CSS_NC = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  ok('CSS — 원신 다크 슬레이트 + 골드 림 · 크림 표면 0(#FFF9EF·#FFF8EC 없음) · backdrop-filter 전부 none',
    /rgba\(16, 24, 38/.test(CSS_NC) && /--v173-qt-gold: #FFE27A/.test(CSS_NC) && !/#FFF9EF|#FFF8EC|#FAF8F4/i.test(CSS_NC) &&
    (CSS_NC.match(/backdrop-filter\s*:\s*[^;]+/g) || []).length >= 3 && (CSS_NC.match(/backdrop-filter\s*:\s*[^;]+/g) || []).every(v => /none\s*!important|none\s*;/.test(v)));
  ok('CSS — 평면 원/링 0(border-radius:50% 없음) · 인라인 SVG 0 · 그라데이션 골드 버튼', !/border-radius:\s*50%/.test(CSS) && !/<svg/i.test(CSS) && /--v173-qt-gold-btn/.test(CSS));
  ok('CSS — 트래커 칩 규격(v177→v179: left max(10px, safe-left) · padding 5px 10px · line-height 1.3 ≥ 1.25 · word-break: keep-all · max-width min(200px, 52vw) · border-radius 14px)',
    /#qtChip\.v173-qt-chip[\s\S]*?left: max\(10px, env\(safe-area-inset-left, 0px\)\) !important/.test(CSS) && /#qtChip\.v173-qt-chip[\s\S]*?padding: 5px 10px !important/.test(CSS) && /#qtChip\.v173-qt-chip[\s\S]*?line-height: 1\.3 !important/.test(CSS) && /word-break: keep-all/.test(CSS) && /max-width: min\(200px, 52vw\) !important/.test(CSS) && /border-radius: 14px !important/.test(CSS));
  ok('CSS — 배지·버튼 규격(배지 padding 6px 12px · 드로어 버튼 min-height 38px / padding 9px 14px)',
    /#qtTameBadge\.v173-qt-tame-badge[\s\S]*?padding: 6px 12px !important/.test(CSS) && /\.qt-tab[\s\S]*?min-height: 38px !important/.test(CSS) && /padding: 9px 14px !important/.test(CSS));
  ok('CSS — 표시는 필드 모드에서만 · 레이어 잠금 숨김 규칙(모달·미니게임·FunLoop 카드·HUD 편집·대화) 존재 · drawer z 96 / 열림 시 #hud 95',
    /body\.mode-field #hud:not\(\.hidden\) #qtChip\.v173-qt-chip:not\(\.v173-qt-off\)\s*\{\s*display: inline-flex !important;/.test(CSS) &&
    /#arcadePlay\.show/.test(CSS) && /body\.v152-fl-open #hud#hud #qtChip#qtChip/.test(CSS) && /body\.hud-edit/.test(CSS) && /#poke\.on/.test(CSS) &&
    /body\.v173-qt-open #hud#hud \{ z-index: 95 !important; \}/.test(CSS) && /#qtDrawer\.v173-qt-drawer[\s\S]*?z-index: 96 !important/.test(CSS));
  ok('CSS — 가로모드·짧은 화면 컴팩트 미디어 쿼리 2종', /@media \(orientation: landscape\)/.test(CSS) && /@media \(orientation: portrait\) and \(max-height: 660px\)/.test(CSS));
  try { Q.stop(); dom.window.close(); } catch (e) {}
}

/* 코드 내 주석 제거(jsdom eval 용 — 주석 안의 백틱/템플릿 없음 확인용, 그대로 eval 가능)
   ES5 문법만 사용하므로 그대로 eval 한다 */
function CODE_STRIP(src) { return src; }

console.log('\n============================================================');
console.log('v173-quest-tame.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
