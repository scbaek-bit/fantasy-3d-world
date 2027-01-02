/* ♻️ v175 병렬 4 — 미니게임 5종↔본게임 순환 보상 루프 + 「오션 먹방!」 퀘스트 DOM 패널 검증
   실행: node tests/v175-econ-loop.test.js   (Node + vm + jsdom · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · 신규 3파일 · index.html 로드 1줄씩 · 기존 파일 무접촉(캐시버스터 승격 0)
   [1] API · 상수 — LOOPS 5종 매핑 · QUESTS 4종 · ITEMS 아이콘 실재 · 별칭
   [2] rewardsFor — 승/패/별/스테이지별 결정적 보상 · 5종 gives 전부 등장 · 잘못된 입력 0예외
   [3] 정산 훅 + grantBundle — D.arcadeResult 래핑 · localStorage cpl_econ_v175 누적 · 본게임 안전 합산 ·
       중복 래핑 0 · 재계약/재로드 지속 · 손상 JSON 내성
   [4] 오션 퀘스트 — observeAqua 델타(먹이·cm·폭주·부화 · 새 판 리셋) · 일일 리셋(KST) · claimQuest 게이트/지급
   [5] DOM(jsdom) — 퀘스트 칩 가로채기 → #v175AqQuestPanel · 4행 게이지/수령 · 정지/복원 ·
       닫기 X 40px → 캔버스 포커스 복구 · Escape · 획득 배지 토스트 1개 교체 · 허브 가이드 #v175LoopGuide
   [6] CSS 정적 규칙 — 원신 다크 슬레이트+골드 림 · backdrop-filter none · z 사다리 · 토스트 안전 구역 · 가로 컴팩트
   [7] 무DOM 내성 — VM(문서 0)에서 전 API 0예외 · 중복 로드 가드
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

const MOD_PATH = 'js/petland-v175-econ-loop.js';
const CSS_PATH = 'style-v175-econ-loop.css';
const TEST_PATH = 'tests/v175-econ-loop.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const BASE = '24a1b36';
const TIP = '78338fb'; /* v176 통합: 이 브랜치 자체 커밋(78338fb)의 변경 범위만 검사 — 타 브랜치 머지·캐시버스터 승격(?v=180)은 제외 */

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
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 25000 && CSS.length > 14000);
  ok('index.html — petland-v175-econ-loop.js?v=180 정확히 1줄 · 최후미(v174-zones-ruins 뒤)',
    (HTML.match(/petland-v175-econ-loop\.js\?v=180/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v174-zones-ruins.js?v=180') < HTML.indexOf('js/petland-v175-econ-loop.js?v=180') &&
    HTML.indexOf('js/petland-v175-econ-loop.js?v=180') > 0);
  ok('index.html — style-v175-econ-loop.css?v=180 정확히 1줄 · id="v175-el-css" · 최후미 link',
    (HTML.match(/style-v175-econ-loop\.css\?v=180/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v175-el-css" href="style-v175-econ-loop\.css\?v=180">/.test(HTML) &&
    HTML.indexOf('style-v173-quest-tame.css?v=180') < HTML.indexOf('style-v175-econ-loop.css?v=180'));
  ok('기존 JS/CSS 무접촉 — ' + BASE + ' 대비 수정 파일은 index.html 뿐(+2줄/-0줄) · 추가 파일은 신규 3파일뿐(캐시버스터 승격 0)', (() => {
    let out = '';
    try { out = execFileSync('git', ['diff', '--name-status', BASE + '..' + TIP], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
    const rows = out.trim().split('\n').filter(Boolean).map(l => l.split('\t'));
    const mod = rows.filter(r => /^M/.test(r[0])).map(r => r[r.length - 1]);
    const added = rows.filter(r => /^A/.test(r[0])).map(r => r[r.length - 1]).sort();
    let d = '';
    try { d = execFileSync('git', ['diff', BASE + '..' + TIP, '--', 'index.html'], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
    const plus = d.split('\n').filter(l => /^\+[^+]/.test(l)).length;
    const minus = d.split('\n').filter(l => /^-[^-]/.test(l)).length;
    const wantAdded = ['js/petland-v175-econ-loop.js', 'style-v175-econ-loop.css', 'tests/v175-econ-loop.test.js'].sort();
    return mod.length === 1 && mod[0] === 'index.html' && plus === 2 && minus === 0 && added.join(',') === wantAdded.join(',');
  })());
  ok('모듈은 SAVE_KEY/SAVE_VERSION/cube-pet-land 무접촉 · 자체 저장 키 cpl_econ_v175 만 사용',
    !/D\.SAVE_KEY\s*=/.test(MOD) && !/D\.SAVE_VERSION\s*=/.test(MOD) && !/cube-pet-land/.test(MOD) && /STORE_KEY = 'cpl_econ_v175'/.test(MOD));
  ok('공개 별칭 — D.V175EconLoop · D.EconLoop · root.EconLoop · root.CPL 배정', /D\.V175EconLoop = API/.test(MOD) && /D\.EconLoop = API/.test(MOD) && /root\.EconLoop = API/.test(MOD));
  ok('2D 링/스프라이트 0 — RingGeometry·THREE.Sprite·getContext(2d) 없음', !/RingGeometry|new\s+THREE\.Sprite|getContext\(['"]2d['"]\)/.test(MOD));
}

/* ================================================================ 공용: vm 샌드박스 + 저장소 스텁 */
function makeStore(seed) {
  const m = Object.assign({}, seed || {});
  return {
    _m: m,
    getItem(k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
    removeItem(k) { delete m[k]; }
  };
}
function makeEnv(opts) {
  opts = opts || {};
  const st = { saved: 0, heroXp: [], toasts: [] };
  const g = opts.game || {
    coins: 50, treats: 2, snacks: 1,
    shop: { tickets: 5 },
    dishes: { golden: 1, spicy: 0, moon: 0 },
    hero: { cls: 'knight', lvl: 1, xp: 0, gearLv: 1 },
    questTame: { materials: { enhanceStone: 0, skillBook: 0 } }
  };
  const D = {
    game: opts.noGame ? null : g,
    save() { st.saved++; return true; },
    addHeroXp(n) { st.heroXp.push(n); if (g && g.hero) g.hero.xp += n; return { lvl: g && g.hero ? g.hero.lvl : 1, xp: g && g.hero ? g.hero.xp : 0, ups: 0 }; },
    trackDaily() {},
    v96DefaultShop() { return { tickets: 0, gems: 0 }; }
  };
  if (opts.withApis) {
    D.arcadeResult = function (gameId, res) { return (gameId && res) ? { ok: true, gameId: gameId, win: !!res.win, echo: res } : null; };
  }
  const W = {};
  D.W = W;
  const store = opts.store || makeStore();
  const sandbox = { console, Math, JSON, Date, Number, String, Object, Array, RegExp, isFinite, isNaN, parseInt, parseFloat };
  sandbox.window = sandbox;
  sandbox.CPL = D;
  sandbox.localStorage = store;
  if (opts.setTimeout) sandbox.setTimeout = opts.setTimeout;
  vm.createContext(sandbox);
  let loadErr = null;
  try { vm.runInContext(MOD, sandbox, { filename: 'petland-v175-econ-loop.js' }); } catch (e) { loadErr = e; }
  const API = D.V175EconLoop || sandbox.V175EconLoop;
  return { sandbox, D, W, game: g, st, store, API, loadErr };
}

/* ================================================================ [1] API · 상수 */
section('[1] API · 상수 — LOOPS 5종 매핑 · QUESTS 4종 · ITEMS 아이콘 실재');
{
  const env = makeEnv({ withApis: true });
  const A = env.API;
  ok('로드 성공 · window.V175EconLoop === CPL.V175EconLoop === window.EconLoop === CPL.EconLoop',
    !env.loadErr && !!A && env.sandbox.V175EconLoop === A && env.D.V175EconLoop === A && env.D.EconLoop === A && env.sandbox.EconLoop === A, env.loadErr && String(env.loadErr));
  ok('version 175 · name EconLoop · STORE_KEY cpl_econ_v175 · STYLE_ID v175-el-css · CSS_HREF',
    A.version === 175 && A.name === 'EconLoop' && A.STORE_KEY === 'cpl_econ_v175' && A.STYLE_ID === 'v175-el-css' && A.CSS_HREF === 'style-v175-econ-loop.css?v=180');
  const need = ['state', 'ensureState', 'load', 'save', 'defaultState', 'rewardsFor', 'rewardText', 'grantBundle', 'onArcadeResult',
    'observeAqua', 'pollAqua', 'questViews', 'claimQuest', 'guideChips', 'installCss', 'ensureDom', 'renderQuestPanel', 'updateQuestPanel',
    'openQuestPanel', 'closeQuestPanel', 'toggleQuestPanel', 'isQuestPanelOpen', 'restoreCanvasFocus', 'showGrantToast', 'hideGrantToast',
    'ensureGuide', 'hookDataApi', 'hookHub', 'bindEvents', 'install', 'boot', 'tick', 'stop', 'stats'];
  ok('필수 API ' + need.length + '종 전부 함수', need.every(k => typeof A[k] === 'function'), need.filter(k => typeof A[k] !== 'function'));
  ok('GAMES 5종 — match3 · tileking · aqua · rush · survival', A.GAMES.join(',') === 'match3,tileking,aqua,rush,survival');
  const L = A.LOOPS;
  ok('순환 매핑 1 — 스위트 팡팡!(match3) → 카페 재료 berry/sugar/cocoa', L.match3.ko === '스위트 팡팡!' && L.match3.gives.join(',') === 'berry,sugar,cocoa' && /카페 재료/.test(L.match3.target));
  ok('순환 매핑 2 — 타일 트리오!(tileking) → 가구 설계도 조각 furnPart + 오락실 티켓 arcadeTicket', L.tileking.ko === '타일 트리오!' && L.tileking.gives.join(',') === 'furnPart,arcadeTicket' && /가구 설계도 조각/.test(L.tileking.target) && /오락실 티켓/.test(L.tileking.target));
  ok('순환 매핑 3 — 오션 먹방!(aqua) → 진화 사탕 treats + 알 조각 eggShard', L.aqua.ko === '오션 먹방!' && L.aqua.gives.join(',') === 'treats,eggShard' && /진화 사탕/.test(L.aqua.target) && /알 조각/.test(L.aqua.target));
  ok('순환 매핑 4 — 팡팡 러시!(rush) → 무기 강화석 enhanceStone + 무기 도면 조각 weaponPlan', L.rush.ko === '팡팡 러시!' && L.rush.gives.join(',') === 'enhanceStone,weaponPlan' && /무기 강화석/.test(L.rush.target) && /무기 도면 조각/.test(L.rush.target));
  ok('순환 매핑 5 — 몬스터 웨이브!(survival) → 스킬북 skillBook + 본게임 EXP xp', L.survival.ko === '몬스터 웨이브!' && L.survival.gives.join(',') === 'skillBook,xp' && /스킬북/.test(L.survival.target) && /EXP/.test(L.survival.target));
  const Q = A.QUESTS;
  ok('퀘스트 4종 — q_eat · q_size · q_frenzy · q_hatch (일일·성장·일일·성장)',
    Q.length === 4 && Q.map(q => q.id).join(',') === 'q_eat,q_size,q_frenzy,q_hatch' && Q.map(q => q.kind).join(',') === 'daily,growth,daily,growth');
  ok('퀘스트 목표 — 먹이 30마리 · 크기 100cm · 먹이 폭주 1회 · 알 부화 1개',
    Q[0].target === 30 && /먹이 30마리/.test(Q[0].desc) && Q[1].target === 100 && /100cm/.test(Q[1].desc) && Q[2].target === 1 && /먹이 폭주/.test(Q[2].desc) && Q[3].target === 1 && /부화/.test(Q[3].desc));
  ok('퀘스트 보상 — q_eat 진화 사탕 1 · q_size 알 조각 2 · q_frenzy 오락실 티켓 1 · q_hatch 진화 사탕 2 + 알 조각 1',
    Q[0].reward.treats === 1 && Q[1].reward.eggShard === 2 && Q[2].reward.arcadeTicket === 1 && Q[3].reward.treats === 2 && Q[3].reward.eggShard === 1);
  ok('rewardText — 사람 읽기 라벨', A.rewardText({ treats: 1 }) === '진화 사탕 +1' && A.rewardText({ treats: 2, eggShard: 1 }) === '진화 사탕 +2 · 알 조각 +1' && A.rewardText({}) === '');
  ok('ITEMS 전부 치비 아이콘 실재 (' + Object.keys(A.ITEMS).length + '종)', Object.keys(A.ITEMS).every(k => fs.existsSync(P('assets/icons/chibi/128/' + A.ITEMS[k].icon + '.png'))));
  ok('guideChips 5줄 — 미니게임 이름 + 본게임 보상 한 줄', A.guideChips().map(c => c.gameId).join(',') === 'match3,tileking,aqua,rush,survival' && A.guideChips().every(c => c.ko && c.target));
}

/* ================================================================ [2] rewardsFor */
section('[2] rewardsFor — 승/패/별/스테이지별 결정적 보상');
{
  const A = makeEnv({}).API;
  const m3Lose = A.rewardsFor('match3', { win: false, stars: 0, stage: 1 });
  const m3Win1 = A.rewardsFor('match3', { win: true, stars: 1, stage: 1 });
  const m3Win3 = A.rewardsFor('match3', { win: true, stars: 3, stage: 5 });
  ok('match3 패배 → 베리 1 (기본 보상은 항상)', m3Lose.berry === 1 && !m3Lose.sugar && !m3Lose.cocoa, m3Lose);
  ok('match3 승 1별 → 베리 2 · 설탕 1', m3Win1.berry === 2 && m3Win1.sugar === 1 && !m3Win1.cocoa, m3Win1);
  ok('match3 승 3별 5스테이지 → 베리 3 · 설탕 2 · 코코아 2', m3Win3.berry === 3 && m3Win3.sugar === 2 && m3Win3.cocoa === 2, m3Win3);
  const tkLose = A.rewardsFor('tileking', { win: false, stars: 0, stage: 2 });
  const tkWin = A.rewardsFor('tileking', { win: true, stars: 3, stage: 2 });
  ok('tileking 패배 → 가구 설계도 조각 1 · 티켓 0 / 승 3별 → 조각 3 · 티켓 2', tkLose.furnPart === 1 && !tkLose.arcadeTicket && tkWin.furnPart === 3 && tkWin.arcadeTicket === 2, { tkLose, tkWin });
  const aqSettle = A.rewardsFor('aqua', { win: false, stars: 0, stage: 1, lv: 3, outcome: 'settle' });
  const aqWin = A.rewardsFor('aqua', { win: true, stars: 2, stage: 1, lv: 12, outcome: 'clear' });
  ok('aqua 정산(패) → 알 조각 1 · 진화 사탕 0 / 클리어 2별 Lv.12 → 진화 사탕 2 · 알 조각 3', aqSettle.eggShard === 1 && !aqSettle.treats && aqWin.treats === 2 && aqWin.eggShard === 3, { aqSettle, aqWin });
  const rsLose = A.rewardsFor('rush', { win: false, stars: 0, stage: 2 });
  const rsWin = A.rewardsFor('rush', { win: true, stars: 2, stage: 2 });
  ok('rush 패배 → 강화석 1 · 도면 0 / 승 2별 → 강화석 2 · 도면 2', rsLose.enhanceStone === 1 && !rsLose.weaponPlan && rsWin.enhanceStone === 2 && rsWin.weaponPlan === 2, { rsLose, rsWin });
  const svLose = A.rewardsFor('survival', { win: false, stars: 0, stage: 2 });
  const svWin = A.rewardsFor('survival', { win: true, stars: 3, stage: 3 });
  ok('survival 패배 stage 2 → EXP 20 · 스킬북 0 / 승 3별 stage 3 → EXP 44 · 스킬북 2', svLose.xp === 20 && !svLose.skillBook && svWin.xp === 44 && svWin.skillBook === 2, { svLose, svWin });
  ok('5종 모두 — 승리 시 gives 항목 전부 1 이상 등장', A.GAMES.every(gid => {
    const b = A.rewardsFor(gid, { win: true, stars: 3, stage: 5, lv: 12 });
    return A.LOOPS[gid].gives.every(k => b[k] >= 1);
  }));
  ok('모르는 게임 id → null · res 없음/이상값에도 0예외', A.rewardsFor('petdoku', { win: true }) === null && A.rewardsFor('nope') === null && A.rewardsFor('match3', null).berry === 1 && A.rewardsFor('match3', { win: true, stars: 'x', stage: NaN }).berry >= 1);
}

/* ================================================================ [3] 정산 훅 + grantBundle + 저장 */
section('[3] 정산 훅 + grantBundle — D.arcadeResult 래핑 · cpl_econ_v175 누적 · 본게임 안전 합산');
{
  const env = makeEnv({ withApis: true });
  const A = env.API, D = env.D, g = env.game, store = env.store;
  ok('로드 즉시 D.arcadeResult 1회 래핑(__v175el) — 훅은 load 후 자동 install', !!D.arcadeResult.__v175el && typeof D.arcadeResult.__v175elOrig === 'function');
  ok('초기 상태 — 인벤 0 · runs 0 · byGame 비어 있음', (() => { const s = A.state(); return Object.keys(s.inv).length === 0 && s.totals.runs === 0 && Object.keys(s.byGame).length === 0; })());

  const d0 = g.dishes.golden;
  const out = D.arcadeResult('match3', { win: true, stars: 2, stage: 2, coins: 30, xp: 20 });
  ok('D.arcadeResult 원본 결과 그대로 반환', out && out.ok === true && out.gameId === 'match3' && out.echo.win === true);
  ok('match3 승 2별 → 베리 3 · 설탕 1: 자체 인벤 + 본게임 g.dishes(golden +3 · moon +1) 안전 합산',
    A.state().inv.berry === 3 && A.state().inv.sugar === 1 && g.dishes.golden === d0 + 3 && g.dishes.moon === 1 && (g.dishes.spicy || 0) === 0, { inv: A.state().inv, dishes: g.dishes });
  ok('localStorage cpl_econ_v175 저장 — byGame.match3(runs 1) · totals.runs 1 · log 1건 · D.save 호출', (() => {
    const raw = store.getItem('cpl_econ_v175'); if (!raw) return false;
    const o = JSON.parse(raw);
    return o.byGame.match3.runs === 1 && o.byGame.match3.wins === 1 && o.totals.runs === 1 && o.totals.grants === 1 && o.log.length === 1 && o.log[0].gameId === 'match3' && env.st.saved >= 1;
  })(), store.getItem('cpl_econ_v175'));

  A.hookDataApi(); A.hookDataApi();
  D.arcadeResult('match3', { win: false, stars: 0, stage: 1 });
  ok('재훅(중복 래핑) 0 — 두 번째 정산도 정확히 1회만 반영(베리 +1 · runs 2)', A.state().inv.berry === 4 && A.state().byGame.match3.runs === 2 && A.state().byGame.match3.wins === 1 && A.state().totals.runs === 2);

  const before = JSON.stringify(A.state().inv);
  D.arcadeResult('petdoku', { win: true, stars: 3, stage: 1 });
  ok('순환 루프 밖 게임(petdoku) → 지급 0 · 상태 불변', JSON.stringify(A.state().inv) === before && !A.state().byGame.petdoku);
  const before2 = JSON.stringify(A.state().inv);
  const nullOut = D.arcadeResult('aqua', null);
  ok('잘못된 res(null) → 원본 null 반환 그대로 · 지급 0 · 0예외', nullOut === null && JSON.stringify(A.state().inv) === before2);

  /* 5종 전부 */
  const t0 = g.treats;
  D.arcadeResult('tileking', { win: true, stars: 3, stage: 2 });
  ok('tileking 승 3별 → 가구 설계도 조각 3(인벤) + 오락실 티켓 2(g.shop.tickets +2)', A.state().inv.furnPart === 3 && g.shop.tickets === 7, { inv: A.state().inv, shop: g.shop });
  D.arcadeResult('aqua', { win: true, stars: 2, stage: 1, lv: 12, outcome: 'clear' });
  ok('aqua 클리어 → 진화 사탕 2(g.treats +2) + 알 조각 3(인벤)', g.treats === t0 + 2 && A.state().inv.eggShard === 3, { treats: g.treats, inv: A.state().inv });
  D.arcadeResult('rush', { win: true, stars: 2, stage: 1 });
  ok('rush 승 2별 → 무기 강화석 2(인벤 + g.questTame.materials) + 무기 도면 조각 2(인벤)', A.state().inv.enhanceStone === 2 && A.state().inv.weaponPlan === 2 && g.questTame.materials.enhanceStone === 2, { inv: A.state().inv, mats: g.questTame.materials });
  const xpBefore = env.st.heroXp.length;
  D.arcadeResult('survival', { win: true, stars: 3, stage: 3 });
  ok('survival 승 3별 3스테이지 → 스킬북 2(인벤 + materials) + 본게임 EXP +44(D.addHeroXp)', A.state().inv.skillBook === 2 && g.questTame.materials.skillBook === 2 && env.st.heroXp.length === xpBefore + 1 && env.st.heroXp[env.st.heroXp.length - 1] === 44 && A.state().totals.xp === 44, { inv: A.state().inv, mats: g.questTame.materials, heroXp: env.st.heroXp });

  /* 안전 합산 — 없는 컨테이너 생성/방어 */
  const e2 = makeEnv({ withApis: true, game: { treats: 0, hero: { lvl: 1, xp: 0 } } });
  e2.D.arcadeResult('tileking', { win: true, stars: 1, stage: 1 });
  ok('g.shop 이 없으면 v96DefaultShop() 로 안전 생성 후 티켓 합산', e2.game.shop && e2.game.shop.tickets === 1);
  const e3 = makeEnv({ withApis: true, game: { treats: 0, hero: { lvl: 1, xp: 0 } } });
  e3.D.arcadeResult('match3', { win: true, stars: 3, stage: 5 });
  ok('g.dishes 가 없으면 기본 컨테이너 생성 후 합산(golden 3 · moon 2 · spicy 2)', e3.game.dishes && e3.game.dishes.golden === 3 && e3.game.dishes.moon === 2 && e3.game.dishes.spicy === 2, e3.game.dishes);
  const e4 = makeEnv({ withApis: true });
  ok('grantBundle(null/빈 객체) → [] 0예외 · grantBundle({treats:0}) → []', e4.API.grantBundle(null).length === 0 && e4.API.grantBundle({}).length === 0 && e4.API.grantBundle({ treats: 0 }).length === 0);
  ok('onArcadeResult 직접 호출 — 모르는 게임 null · 정상 id 는 {gameId, granted, bundle}', e4.API.onArcadeResult('petdoku', { win: true }) === null && e4.API.onArcadeResult('match3', { win: false, stars: 0 }).granted[0].key === 'berry');

  /* 재로드 지속 · 손상 내성 */
  const e5 = makeEnv({ withApis: true, store: store });
  ok('재로드 지속 — 새 샌드박스가 같은 cpl_econ_v175 를 읽어 이전 인벤/기록 유지', e5.API.state().inv.berry === 4 && e5.API.state().byGame.match3.runs === 2 && e5.API.state().inv.furnPart === 3, { inv: e5.API.state().inv, runs: e5.API.state().totals.runs });
  const bad = makeStore({ cpl_econ_v175: '{broken json' });
  const e6 = makeEnv({ withApis: true, store: bad });
  ok('손상 JSON → 기본 상태로 안전 복구 · 0예외', e6.API.state().totals.runs === 0 && Object.keys(e6.API.state().inv).length === 0 && e6.API.stats().errors === 0);
  const dirty = makeStore({ cpl_econ_v175: JSON.stringify({ inv: { berry: 'NaN', hack: 99, treats: -5, eggShard: 2.9 }, totals: { runs: 'x' }, byGame: { hack: { runs: 3 }, match3: { runs: 2, wins: 1 } }, quest: { daily: { q_eat: -3 } } }) });
  const e7 = makeEnv({ withApis: true, store: dirty });
  const s7 = e7.API.state();
  ok('손상 값 정리 — NaN/음수/미지 키 제거 · 소수 인벤 내림 · byGame 은 5종만', !s7.inv.hack && !s7.inv.berry && !s7.inv.treats && s7.inv.eggShard === 2 && s7.totals.runs === 0 && !s7.byGame.hack && s7.byGame.match3.runs === 2 && s7.quest.daily.q_eat === 0, s7.inv);
  ok('stats 카운터 — grants 5 이상 · errors 0', A.stats().grants >= 5 && A.stats().errors === 0, A.stats());
}

/* ================================================================ [4] 오션 퀘스트 진행 · 수령 */
section('[4] 오션 퀘스트 — observeAqua 델타 · 일일 리셋(KST) · claimQuest 게이트/지급');
{
  const env = makeEnv({ withApis: true });
  const A = env.API, g = env.game;
  A._setClock(() => Date.UTC(2027, 0, 2, 3, 0, 0));   /* KST 2027-01-02 12:00 */
  let v = A.questViews();
  ok('초기 4행 — progress 0 · claimable false · kindKo 일일/성장/일일/성장 · rewardText',
    v.length === 4 && v.every(x => x.progress === 0 && !x.claimable && !x.done && !x.claimed) && v.map(x => x.kindKo).join(',') === '일일,성장,일일,성장' &&
    v[0].rewardText === '진화 사탕 +1' && v[1].rewardText === '알 조각 +2' && v[2].rewardText === '오락실 티켓 +1' && v[3].rewardText === '진화 사탕 +2 · 알 조각 +1');
  ok('claimQuest — 진행 전 수령 불가(reason locked) · 모르는 id unknown', A.claimQuest('q_eat').reason === 'locked' && A.claimQuest('nope').reason === 'unknown');

  A.observeAqua({ active: true, eats: 5, cm: 32.5, hatchN: 0, frenzy: { count: 0 } });
  v = A.questViews();
  ok('observe 1회차 — 먹이 5 · 크기 32.5cm 반영', v[0].progress === 5 && v[1].raw === 32.5 && A.state().quest.totals.eats === 5, { q_eat: v[0].progress, q_size: v[1].raw });
  A.observeAqua({ active: true, eats: 5, cm: 32.5, hatchN: 0, frenzy: { count: 0 } });
  ok('같은 스냅샷 재관측 — 중복 누적 0', A.questViews()[0].progress === 5);
  A.observeAqua({ active: true, eats: 12, cm: 60, hatchN: 0, frenzy: { count: 0 } });
  ok('같은 판 증가분(+7)만 누적 → 12', A.questViews()[0].progress === 12);
  A.observeAqua({ active: true, eats: 3, cm: 32.5, hatchN: 0, frenzy: { count: 0 } });
  ok('새 판(eats 감소 3) → 3 그대로 누적 15 · cm 최고 기록 유지 60', A.questViews()[0].progress === 15 && A.questViews()[1].raw === 60, A.state().quest);

  A.observeAqua({ active: true, eats: 3, cm: 102.9, hatchN: 0, frenzy: { count: 1 } });
  v = A.questViews();
  ok('크기 102.9cm → 목표 100 달성(done · progress 100 클램프 · pct 100 · claimable)', v[1].done === true && v[1].progress === 100 && v[1].pct === 100 && v[1].claimable === true && v[1].raw === 102.9);
  ok('먹이 폭주 1회 → q_frenzy 달성', v[2].done === true && v[2].claimable === true && v[2].progress === 1);
  A.observeAqua({ active: true, eats: 3, cm: 102.9, hatchN: 1, frenzy: { count: 1 } });
  ok('알 부화 1 → q_hatch 달성', A.questViews()[3].done === true && A.questViews()[3].claimable === true);

  const r1 = A.claimQuest('q_size');
  ok('q_size 수령 → 알 조각 +2 (자체 인벤) · claimed · 재수령 불가', r1.ok && r1.granted[0].key === 'eggShard' && r1.granted[0].n === 2 && A.state().inv.eggShard === 2 && A.state().quest.growthClaimed.q_size === true && A.claimQuest('q_size').reason === 'claimed');
  const tk0 = g.shop.tickets;
  const r2 = A.claimQuest('q_frenzy');
  ok('q_frenzy 수령 → 오락실 티켓 +1 (g.shop.tickets +1)', r2.ok && g.shop.tickets === tk0 + 1 && A.state().inv.arcadeTicket === 1);
  const tr0 = g.treats;
  const r3 = A.claimQuest('q_hatch');
  ok('q_hatch 수령 → 진화 사탕 +2(g.treats) + 알 조각 +1(인벤 누적 3)', r3.ok && g.treats === tr0 + 2 && A.state().inv.eggShard === 3 && A.state().inv.treats === 2);
  ok('q_eat 15/30 — 아직 잠김', A.claimQuest('q_eat').reason === 'locked' && A.questViews()[0].progress === 15);

  A.observeAqua({ active: true, eats: 33, cm: 110, hatchN: 1, frenzy: { count: 1 } });
  ok('먹이 30 도달(33) → q_eat claimable', A.questViews()[0].done === true && A.questViews()[0].claimable === true && A.questViews()[0].progress === 30);
  const tr1 = g.treats;
  const r4 = A.claimQuest('q_eat');
  ok('q_eat 수령 → 진화 사탕 +1(g.treats +1)', r4.ok && g.treats === tr1 + 1 && A.state().quest.dailyClaimed.q_eat === true);

  /* 날짜 변경 → 일일만 리셋, 성장은 유지 */
  A._setClock(() => Date.UTC(2027, 0, 3, 3, 0, 0));   /* KST 2027-01-03 12:00 */
  v = A.questViews();
  ok('KST 다음 날 — 일일 2종 진행/수령 리셋 · 성장 2종(100cm·부화)은 수령 상태 유지', v[0].progress === 0 && !v[0].claimed && v[2].progress === 0 && !v[2].claimed && v[1].claimed === true && v[3].claimed === true && A.state().quest.day === '2027-01-03', { day: A.state().quest.day, v0: v[0], v1: v[1] });
  A.observeAqua({ active: true, eats: 0, cm: 40, hatchN: 0, frenzy: { count: 0 } });
  ok('새 날 새 판 — 먹이 0부터 다시 누적(성장 최고 기록 110 유지)', A.questViews()[0].progress === 0 && A.state().quest.growth.q_size === 110);
  ok('저장 확인 — cpl_econ_v175 에 퀘스트 진행/수령 반영', (() => { const o = JSON.parse(env.store.getItem('cpl_econ_v175')); return o.quest.day === '2027-01-03' && o.quest.growthClaimed.q_size === true && o.log.some(L => L.src === 'quest' && L.questId === 'q_eat'); })());
  A._resetClock();
  ok('stats — claims 4 · errors 0', A.stats().claims === 4 && A.stats().errors === 0, A.stats());
}

/* ================================================================ [5] DOM (jsdom) */
section('[5] DOM(jsdom) — 퀘스트 칩 → #v175AqQuestPanel · 정지/복원 · 토스트 · 허브 가이드');
{
  const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
    '<div id="hud"></div>' +
    '<div id="arcadePlay" class="show" data-game="aqua">' +
      '<div id="aquaHud" class="v96-hud on">' +
        '<div class="v96-stage"><canvas class="v108-aq3d" aria-hidden="true"></canvas></div>' +
        '<div id="aqV168Chips"><button type="button" class="aqv168-chip" data-aq168="quest"><b>퀘스트</b></button></div>' +
      '</div>' +
    '</div>' +
    '<div id="arcadeBody"><div class="arc-top"></div></div>' +
    '<div id="toastLayer"></div>' +
    '</body></html>', { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  const g = { coins: 0, treats: 1, shop: { tickets: 3 }, dishes: { golden: 0, spicy: 0, moon: 0 }, hero: { lvl: 1, xp: 0 }, questTame: { materials: { enhanceStone: 0, skillBook: 0 } } };
  const xpLog = [];
  const D = {
    game: g,
    save() { return true; },
    addHeroXp(n) { xpLog.push(n); g.hero.xp += n; return { lvl: 1, xp: g.hero.xp, ups: 0 }; },
    v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    arcadeResult(gameId, res) { return { ok: true, gameId: gameId, win: !!(res && res.win) }; },
    UI: { arcade: { renderHub() { doc.getElementById('arcadeBody').innerHTML = '<div class="arc-top"></div>'; }, openHub() {} }, toast() {} }
  };
  let aqStub = { active: true, eats: 0, cm: 0, hatchN: 0, frenzy: { count: 0 } };
  const W = { arcade: { active: 'aqua', paused: false }, aquaState() { return aqStub; } };
  D.W = W;
  win.CPL = D;
  let loadErr = null;
  try { win.eval(MOD); } catch (e) { loadErr = e; }
  const A = D.V175EconLoop;
  ok('jsdom 로드 · 자동 boot — CSS 링크 자동 주입 1회(id v175-el-css) · #v175AqQuestPanel 생성(닫힘)', (() => {
    if (loadErr || !A) return false;
    A.installCss(); A.installCss();
    const links = [...doc.head.querySelectorAll('link[rel="stylesheet"]')].filter(l => /style-v175-econ-loop\.css/.test(l.getAttribute('href') || ''));
    const p = doc.getElementById('v175AqQuestPanel');
    return links.length === 1 && links[0].id === 'v175-el-css' && !!p && !p.classList.contains('open') && p.getAttribute('aria-hidden') === 'true' && A.isQuestPanelOpen() === false;
  })(), loadErr && String(loadErr));

  /* 퀘스트 칩 클릭 — v168 원래 핸들러로 전파 차단 + 패널 오픈 + 일시정지 */
  const chip = doc.querySelector('[data-aq168="quest"]');
  let v168Hit = 0;
  chip.addEventListener('click', function () { v168Hit++; });
  chip.click();
  const panel = doc.getElementById('v175AqQuestPanel');
  ok('퀘스트 칩 클릭 → 패널 오픈(open · aria-hidden=false · body.v175-aq-qopen) · v168 원래 핸들러 0회(전파 차단)', panel.classList.contains('open') && panel.getAttribute('aria-hidden') === 'false' && doc.body.classList.contains('v175-aq-qopen') && v168Hit === 0 && A.isQuestPanelOpen() === true, { v168Hit });
  ok('여는 동안 게임 일시정지 — W.arcade.paused true (aqua 활성)', W.arcade.paused === true);
  const rowsHtml = doc.getElementById('v175AqQuestList').innerHTML;
  ok('4행 렌더 — 일일 2 + 성장 2 · 진행도 0/30 마리 · 0/100 cm · 0/1 회 · 0/1 개', (rowsHtml.match(/class="v175-aq-qrow/g) || []).length === 4 &&
    (rowsHtml.match(/v175-aq-qkind daily/g) || []).length === 2 && (rowsHtml.match(/v175-aq-qkind growth/g) || []).length === 2 &&
    /0\/30 마리/.test(rowsHtml) && /0\/100 cm/.test(rowsHtml) && /0\/1 회/.test(rowsHtml) && /0\/1 개/.test(rowsHtml) && /먹이 먹기/.test(rowsHtml) && /알 부화하기/.test(rowsHtml), rowsHtml.slice(0, 220));
  ok('초기 버튼 4개 모두 disabled "진행 중" · 게이지 role=progressbar aria-valuenow=0', (() => {
    const btns = [...doc.querySelectorAll('#v175AqQuestPanel [data-v175q-claim]')];
    const bars = [...doc.querySelectorAll('#v175AqQuestPanel .v175-aq-qbar')];
    return btns.length === 4 && btns.every(b => b.disabled && /진행 중/.test(b.textContent)) && bars.length === 4 && bars.every(b => b.getAttribute('role') === 'progressbar' && b.getAttribute('aria-valuenow') === '0');
  })());
  ok('닫기 X 버튼 — 40px 규격 클래스 · aria-label · data-v175q-close', (() => { const x = panel.querySelector('[data-v175q-close]'); return !!x && x.getAttribute('aria-label') === '퀘스트 닫기' && /v175-aq-qp-x/.test(x.className); })());

  /* 닫기 X → 복원 + 캔버스 포커스 */
  const cv = doc.querySelector('#aquaHud canvas.v108-aq3d');
  panel.querySelector('[data-v175q-close]').click();
  ok('X 클릭 → 패널 닫힘(body 클래스 제거 · aria-hidden=true) · W.arcade.paused 복원(false) · 캔버스 포커스 복구(activeElement=canvas · tabindex=-1)',
    !panel.classList.contains('open') && panel.getAttribute('aria-hidden') === 'true' && !doc.body.classList.contains('v175-aq-qopen') && W.arcade.paused === false &&
    doc.activeElement === cv && cv.getAttribute('tabindex') === '-1', { active: doc.activeElement && doc.activeElement.tagName, paused: W.arcade.paused });

  /* 다시 열고 Escape 로 닫기 */
  chip.click();
  ok('칩 재클릭 → 다시 열림 · paused true', panel.classList.contains('open') && W.arcade.paused === true);
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape → 패널 닫힘 · paused 복원 · 캔버스 포커스', !panel.classList.contains('open') && W.arcade.paused === false && doc.activeElement === cv);

  /* 정산 → 획득 배지 토스트(최대 1개 · 내용 교체) */
  const toastRes1 = D.arcadeResult('survival', { win: true, stars: 3, stage: 3 });
  const gt = doc.getElementById('v175GrantToast');
  ok('survival 정산 → #v175GrantToast 표시(on · aria-hidden=false) — "획득!" + 스킬북 +2 + 경험치 +44 · 본게임 EXP 반영',
    toastRes1.ok === true && !!gt && gt.classList.contains('on') && gt.getAttribute('aria-hidden') === 'false' && /획득!/.test(gt.innerHTML) && /스킬북 \+2/.test(gt.innerHTML) && /경험치 \+44/.test(gt.innerHTML) && xpLog[xpLog.length - 1] === 44,
    gt && gt.innerHTML);
  D.arcadeResult('match3', { win: true, stars: 1, stage: 1 });
  ok('다음 정산 — 토스트는 여전히 1개(교체) · 내용이 베리/설탕으로 교체', doc.querySelectorAll('#v175GrantToast').length === 1 && /베리 \+2/.test(gt.innerHTML) && /설탕 \+1/.test(gt.innerHTML) && !/스킬북/.test(gt.innerHTML), gt.innerHTML);
  A.hideGrantToast();
  ok('hideGrantToast → on 제거 · aria-hidden=true', !gt.classList.contains('on') && gt.getAttribute('aria-hidden') === 'true');
  ok('grant 토스트는 z 109 · 전역 토스트(#toastLayer)와 별개 레이어(body 직속)', gt.parentNode === doc.body && gt.id === 'v175GrantToast');

  /* 패널 안에서 진행/수령 — 토스트 요소가 없는 상태에서도 패널 안에 지연 생성 */
  try { gt.remove(); } catch (e0) {}
  chip.click();
  aqStub = { active: true, eats: 30, cm: 118.4, hatchN: 1, frenzy: { count: 1 } };
  A.observeAqua(aqStub);
  A.updateQuestPanel();
  const rows2 = doc.getElementById('v175AqQuestList').innerHTML;
  ok('진행 반영 — 4행 전부 done(클래스 done · 게이지 100%) · 수령 가능 버튼 can/수령 enabled', (rows2.match(/v175-aq-qrow done/g) || []).length === 4 && (rows2.match(/v175-aq-qbtn can/g) || []).length === 4 &&
    /30\/30 마리/.test(rows2) && /100\/100 cm/.test(rows2) && /1\/1 회/.test(rows2) && /1\/1 개/.test(rows2), rows2.slice(0, 240));
  const claimSize = doc.querySelector('#v175AqQuestPanel [data-v175q-claim="q_size"]');
  ok('q_size 버튼 활성(disabled=false · "수령")', claimSize && !claimSize.disabled && /수령/.test(claimSize.textContent));
  claimSize.click();
  ok('수령 클릭 → 알 조각 +2 지급 · 행 claimed · 버튼 "완료" disabled', (() => {
    const row = doc.querySelector('#v175AqQuestPanel [data-v175q-row="q_size"]');
    const b = doc.querySelector('#v175AqQuestPanel [data-v175q-claim="q_size"]');
    const s = A.state();
    return !!row && /claimed/.test(row.className) && b.disabled && /완료/.test(b.textContent) && s.inv.eggShard === 2 && s.quest.growthClaimed.q_size === true;
  })());
  ok('패널 안 수령 → 획득 토스트가 카드 헤더 바로 아래 인라인(on · "알 조각 +2") — 모달(z 700) 뒤에 묻힘 0', (() => {
    const t = doc.getElementById('v175GrantToast'); const card = panel.querySelector('.v175-aq-qp-card'); const head = panel.querySelector('.v175-aq-qp-head');
    return !!t && t.classList.contains('on') && t.parentNode === card && head.nextSibling === t && /알 조각 \+2/.test(t.innerHTML);
  })(), doc.getElementById('v175GrantToast').parentNode && doc.getElementById('v175GrantToast').parentNode.className);
  const tBtn = doc.querySelector('#v175AqQuestPanel [data-v175q-claim="q_eat"]');
  const trBefore = g.treats;
  tBtn.click();
  ok('q_eat 수령 → 진화 사탕 +1 (g.treats +1) · 아직 남은 3행(수령 후 2행)도 상태 갱신', g.treats === trBefore + 1 && /완료/.test(doc.querySelector('#v175AqQuestPanel [data-v175q-claim="q_eat"]').textContent));
  /* 백드롭 클릭 → 닫힘 */
  panel.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok('백드롭(패널 바깥) 클릭 → 닫힘 · paused 복원 · 캔버스 포커스 · 획득 토스트는 body 직속으로 복귀', !panel.classList.contains('open') && W.arcade.paused === false && doc.activeElement === cv && doc.getElementById('v175GrantToast').parentNode === doc.body);

  /* 오락실 허브 가이드 */
  D.UI.arcade.renderHub();
  const guide = doc.getElementById('v175LoopGuide');
  const gh = guide ? guide.innerHTML : '';
  ok('#arcadeBody 맨 위 #v175LoopGuide 주입 — 미니게임 5종 → 본게임 보상 1줄 칩', !!guide && doc.getElementById('arcadeBody').firstChild === guide && guide.className === 'v175-lg' &&
    (guide.querySelectorAll('.v175-lg-chip').length === 5) && /미니게임 → 본게임 순환 보상/.test(gh) &&
    /스위트 팡팡!/.test(gh) && /카페 재료/.test(gh) && /타일 트리오!/.test(gh) && /가구 설계도 조각 · 오락실 티켓/.test(gh) &&
    /오션 먹방!/.test(gh) && /진화 사탕 · 알 조각/.test(gh) && /팡팡 러시!/.test(gh) && /무기 강화석 · 무기 도면 조각/.test(gh) && /몬스터 웨이브!/.test(gh) && /스킬북 · 본게임 EXP/.test(gh), gh.slice(0, 220));
  D.UI.arcade.renderHub();
  ok('renderHub 재호출 → 가이드 중복 0 (정확히 1개 · 맨 위)', doc.querySelectorAll('#v175LoopGuide').length === 1 && doc.getElementById('arcadeBody').firstChild.id === 'v175LoopGuide');

  /* tick 무해 · 정리 */
  ok('tick() 0예외 · stats.errors 0', (() => { A.tick(); return A.stats().errors === 0 && A.stats().ticks >= 1; })());
  A.stop(); A.hideGrantToast();
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ [6] CSS 정적 규칙 */
section('[6] CSS 정적 규칙 — 원신 다크 슬레이트 + 골드 림 · z 사다리 · 토스트 안전 구역');
{
  const NC = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const heads = NC.split('\n').map(l => l.trim()).filter(l => /\{\s*$/.test(l) && !/^@media/.test(l));
  ok('모든 규칙 머리 ' + heads.length + '개가 html body 접두사 · 크림 표면 0 · backdrop-filter 전부 none', heads.every(h => /^html body/.test(h)) && !/#FFF9EF|#FFF8EC|#FAF8F4/i.test(NC) &&
    (NC.match(/backdrop-filter\s*:\s*[^;]+/g) || []).length >= 5 && (NC.match(/backdrop-filter\s*:\s*[^;]+/g) || []).every(v => /none\s*!important/.test(v)));
  ok('토큰 — 다크 슬레이트 rgba(16, 24, 38) · 골드 #FFE27A · 크림 #F5ECD6 · 골드 CTA 그라데이션', /rgba\(16, 24, 38/.test(NC) && /--v175-el-gold: #FFE27A/.test(NC) && /--v175-el-cream: #F5ECD6/.test(NC) && /--v175-el-gold-btn/.test(NC));
  ok('평면 원/링 0(border-radius:50% 없음) · 인라인 SVG 0 · 외부 url() 0', !/border-radius:\s*50%/.test(NC) && !/<svg/i.test(CSS) && !/url\(/.test(NC));
  ok('패널 셸(.v175-aq-qp) — .open flex · z-index: var(--z-modal, 700) · 카드 max-height 74dvh 스크롤',
    /\.v175-aq-qp\.v175-aq-qp\.open\s*\{\s*display: flex !important;/.test(NC) && /\.v175-aq-qp\.v175-aq-qp \{[\s\S]*?z-index: var\(--z-modal, 700\) !important;/.test(NC) && /max-height: min\(74dvh, 580px\) !important;/.test(NC));
  ok('닫기 X 40×40 여백 넉넉(min-width/height 40px · padding 8px) · 수령 버튼 min-height 38px · 골드 CTA .can',
    /\.v175-aq-qp-x \{[\s\S]*?width: 40px !important; height: 40px !important;/.test(NC) && /\.v175-aq-qp-x \{[\s\S]*?padding: 8px !important;/.test(NC) &&
    /\.v175-aq-qbtn \{[\s\S]*?min-height: 38px !important;/.test(NC) && /\.v175-aq-qbtn\.can \{[\s\S]*?background-image: var\(--v175-el-gold-btn\) !important;/.test(NC));
  ok('게이지 골드 필 · word-break keep-all · 가로모드(max-height 560px) 컴팩트 미디어 쿼리 1종',
    /\.v175-aq-qbar i \{[\s\S]*?linear-gradient\(90deg, #C9A75C/.test(NC) && /word-break: keep-all/.test(NC) &&
    (NC.match(/@media \(orientation: landscape\) and \(max-height: 560px\)/g) || []).length === 1);
  ok('획득 토스트 — 안전 구역 top safe+204px(가로 max-height 500px → 166px, #toastLayer 와 동일) · z 109 · 최대 1개 pointer-events none · .on inline-flex',
    /--v175-el-toast-top: calc\(env\(safe-area-inset-top, 0px\) \+ 204px\);/.test(NC) && /@media \(orientation: landscape\) and \(max-height: 500px\) \{\s*html body \{ --v175-el-toast-top: calc\(env\(safe-area-inset-top, 0px\) \+ 166px\); \}/.test(NC) &&
    /#v175GrantToast\.v175-gt \{[\s\S]*?z-index: 109 !important;/.test(NC) && /pointer-events: none !important;/.test(NC) && /#v175GrantToast\.v175-gt\.on \{ display: inline-flex !important; opacity: 1 !important; \}/.test(NC));
  ok('패널 안 토스트 변종 — .v175-aq-qp #v175GrantToast static 인라인 · .on flex (모달 위 겹침 0)',
    /\.v175-aq-qp #v175GrantToast\.v175-gt \{[\s\S]*?position: static !important;/.test(NC) && /\.v175-aq-qp #v175GrantToast\.v175-gt\.on \{ display: flex !important; opacity: 1 !important; \}/.test(NC));
  ok('허브 가이드 — #arcadeBody #v175LoopGuide 슬레이트 카드 · 칩 999px 알약 · 골드 이름', /#arcadeBody #v175LoopGuide\.v175-lg \{[\s\S]*?border-radius: 16px !important;/.test(NC) && /\.v175-lg-chip \{[\s\S]*?border-radius: 999px !important;/.test(NC) && /\.v175-lg-chip b \{[\s\S]*?color: var\(--v175-el-gold\) !important;/.test(NC));
}

/* ================================================================ [7] 무DOM 내성 · 중복 로드 가드 */
section('[7] 무DOM 내성 — VM(문서 0) 에서 전 API 0예외 · 중복 로드 가드');
{
  const env = makeEnv({ withApis: true });
  const A = env.API;
  ok('document 없는 VM — installCss/ensureDom/bindEvents/open/close/showGrantToast/ensureGuide/tick 모두 무해', (() => {
    A.installCss(); A.ensureDom(); A.bindEvents();
    const a = A.openQuestPanel(); const b = A.closeQuestPanel(); const c = A.showGrantToast([{ key: 'treats', n: 1 }]);
    const d = A.ensureGuide(); const e = A.toggleQuestPanel(); A.tick(); A.stop();
    return a === false && b === false && c === null && d === null && e === false && env.st.saved >= 0;
  })());
  const same = env.D.V175EconLoop;
  try { vm.runInContext(MOD, env.sandbox, { filename: 'dup' }); } catch (e) {}
  ok('중복 로드 가드 — 같은 version 이면 재등록 0(API 동일 참조 유지)', env.D.V175EconLoop === same && env.D.V175EconLoop.version === 175);
  ok('무DOM errors 0', A.stats().errors === 0, A.stats());
}

/* ================================================================ [8] 44641 실기기 후속 — 좌측 칩 3종 전용 뷰(로그·상점·퀘스트) + 빨간 배지 0 숨김 */
section('[8] 44641 — 좌측 칩 3종 각자 전용 패널(물고기 로그·상점·퀘스트) · 빨간 배지 0 숨김 · 칩 안쪽 정돈');
{
  const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
    '<div id="hud"></div>' +
    '<div id="arcadePlay" class="show" data-game="aqua">' +
      '<div id="aquaHud" class="v96-hud on">' +
        '<div class="v96-stage"><canvas class="v108-aq3d" aria-hidden="true"></canvas></div>' +
        '<div id="aqV168Chips">' +
          '<button type="button" class="aqv168-chip" data-aq168="log"><b class="aqv168-chip-lb">물고기 로그</b><em class="aqv168-chip-n" data-aq168n="log">0</em></button>' +
          '<button type="button" class="aqv168-chip" data-aq168="shop"><b class="aqv168-chip-lb">상점</b><em class="aqv168-chip-n" data-aq168n="shop">2</em></button>' +
          '<button type="button" class="aqv168-chip" data-aq168="quest"><b class="aqv168-chip-lb">퀘스트</b><em class="aqv168-chip-n" data-aq168n="quest">Lv+4</em></button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div id="v59InfoDrawer"></div>' +
    '<div id="arcadeBody"></div>' +
    '<div id="toastLayer"></div>' +
    '</body></html>', { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  const aq = { active: true, eats: 7, goldEats: 2, rivalEats: 1, bestCombo: 4, hatchN: 1, lv: 5, rank: 2, score: 120, cm: 78.4, cmTxt: '78.4cm',
    coins: 12, statLv: { growth: 1, speed: 0, xpMul: 0 }, stats: { growth: 1.1, speed: 1, xpMul: 1 },
    top5: [{ rank: 1, name: '상어왕', isPlayer: false, cm: 164, lv: 12 }, { rank: 2, name: '나', isPlayer: true, cm: 78.4, lv: 5 }, { rank: 3, name: '참치', isPlayer: false, cm: 60, lv: 6 }, { rank: 4, name: '광어', isPlayer: false, cm: 40, lv: 4 }, { rank: 5, name: '멸치', isPlayer: false, cm: 30, lv: 2 }],
    frenzy: { count: 0 } };
  const g = { coins: 0, treats: 1, shop: { tickets: 3 }, dishes: { golden: 0, spicy: 0, moon: 0 }, hero: { lvl: 1, xp: 0 }, questTame: { materials: {} } };
  let v59Opens = 0, saved = 0; const buyCalls = [];
  const D = {
    game: g, save() { saved++; return true; },
    addHeroXp(n) { g.hero.xp += n; return { lvl: 1, xp: g.hero.xp, ups: 0 }; },
    v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    arcadeResult(gameId, res) { return { ok: true, gameId: gameId }; },
    V59: { openInfo() { v59Opens++; } },
    V106: {
      aquaSlim: { statCost(lv) { return 8 + (lv || 0) * 6; }, buyStat(k) { const lv = aq.statLv[k] || 0; const cost = 8 + lv * 6; if (aq.coins < cost) return false; aq.coins -= cost; aq.statLv[k] = Math.min(20, lv + 1); buyCalls.push(k); return true; } },
      aquaDebug: { collection() { return { total: 204, ownedCount: 3, owned: ['clownfish_common', 'clownfish_rare', 'blue_tang_common'], equipped: 'clownfish_common' }; } },
      aquaVariants: { label(k) { return '물고기:' + k; } }
    },
    UI: { arcade: { renderHub() { doc.getElementById('arcadeBody').innerHTML = '<div class="arc-top"></div>'; } }, toast() {} }
  };
  const W = { arcade: { active: 'aqua', paused: false }, aquaState() { return aq; } };
  D.W = W; win.CPL = D;
  let loadErr = null; try { win.eval(MOD); } catch (e) { loadErr = e; }
  const A = D.V175EconLoop;
  ok('jsdom 로드 — 패널 3종 DOM 생성(모두 닫힘: #v175AqQuestPanel · #v175AqShopPanel · #v175AqLogPanel)', !loadErr && !!A && ['v175AqQuestPanel', 'v175AqShopPanel', 'v175AqLogPanel'].every(id => { const el = doc.getElementById(id); return !!el && !el.classList.contains('open') && el.getAttribute('aria-hidden') === 'true'; }), loadErr && String(loadErr));

  /* 빨간 배지 0 숨김 — tick 이 data-v175zero 를 동기화 */
  A.tick();
  const bn = (k) => doc.querySelector('#aqV168Chips [data-aq168n="' + k + '"]');
  ok('배지 0 → data-v175zero="1"(CSS display:none) · 2 · Lv+4 → "0" 표시', bn('log').getAttribute('data-v175zero') === '1' && bn('shop').getAttribute('data-v175zero') === '0' && bn('quest').getAttribute('data-v175zero') === '0', { log: bn('log').getAttribute('data-v175zero'), shop: bn('shop').getAttribute('data-v175zero'), quest: bn('quest').getAttribute('data-v175zero') });
  ok('syncChipBadges 직접 — 숫자 생기면 0 · 0 복귀 시 1 (변경 카운트 반환)', (() => { bn('log').textContent = '12'; const c1 = A.syncChipBadges(); const a1 = bn('log').getAttribute('data-v175zero'); bn('log').textContent = '0'; const c2 = A.syncChipBadges(); const a2 = bn('log').getAttribute('data-v175zero'); return c1 === 1 && a1 === '0' && c2 === 1 && a2 === '1'; })());

  /* v168 원래 칩 핸들러(버블) + v59InfoDrawer 차단 확인 */
  let v168Hit = 0;
  doc.getElementById('aqV168Chips').addEventListener('click', function () { v168Hit++; });
  const chip = (k) => doc.querySelector('#aqV168Chips [data-aq168="' + k + '"]');

  /* ① 상점 칩 → 성장 강화 상점 */
  chip('shop').click();
  const shop = doc.getElementById('v175AqShopPanel');
  ok('상점 칩 → #v175AqShopPanel 오픈 · v168 핸들러 0 · V59.openInfo(상세 드로어) 0 · 일시정지', shop.classList.contains('open') && shop.getAttribute('aria-hidden') === 'false' && v168Hit === 0 && v59Opens === 0 && W.arcade.paused === true && A.isShopPanelOpen() === true, { v168Hit, v59Opens });
  const shHtml = doc.getElementById('v175AqShopList').innerHTML;
  ok('상점 내용 — 성장/속도/XP 배율 3행 · 레벨 · 배율(×1.10/×1.00) · 고대비 가격 숫자(gold CTA "8")',
    (shHtml.match(/class="v175-sh-row/g) || []).length === 3 && /v175-sh-name">성장</.test(shHtml) && /v175-sh-name">속도</.test(shHtml) && /v175-sh-name">XP 배율</.test(shHtml) &&
    /Lv\.1/.test(shHtml) && /×1\.10/.test(shHtml) && /×1\.00/.test(shHtml) && /v175-sh-buy can"[^>]*><img[^>]*coin\.png[^>]*><b>8<\/b>/.test(shHtml), shHtml.slice(0, 260));
  ok('보유 코인 12 · 성장(Lv.1 가격 14)은 부족(disabled .off) · 속도/XP(Lv.0 가격 8)는 구매 가능(.can) · 상세 드로어가 아닌 전용 모달',
    /<span>보유 코인<\/span><b id="v175AqShopCoins">12<\/b>/.test(doc.getElementById('v175AqShopWallet').innerHTML) &&
    doc.querySelector('[data-v175sh-buy="growth"]').disabled === true && /v175-sh-buy off/.test(doc.querySelector('[data-v175sh-buy="growth"]').className) &&
    doc.querySelector('[data-v175sh-buy="speed"]').disabled === false && doc.querySelector('[data-v175sh-buy="xpMul"]').disabled === false);
  doc.querySelector('[data-v175sh-buy="speed"]').click();
  ok('속도 구매 클릭 → aquaSlim.buyStat("speed") 1회 · 코인 4 · Lv.1 · 가격 14 로 재렌더(이제 부족 .off disabled)',
    buyCalls.join(',') === 'speed' && aq.coins === 4 && aq.statLv.speed === 1 && /v175-sh-lv">Lv\.1</.test(doc.querySelector('[data-v175sh-row="speed"]').innerHTML) &&
    doc.querySelector('[data-v175sh-buy="speed"]').disabled === true && doc.getElementById('v175AqShopCoins').textContent === '4', { buyCalls, coins: aq.coins });

  /* ② 패널 상호 배타 전환 — 퀘스트 열면 상점 닫힘 · 로그 열면 퀘스트 닫힘 · 일시정지 유지 */
  ok('openQuestPanel → 상점 닫힘 · 퀘스트 열림 · paused 유지', A.openQuestPanel() === true && !shop.classList.contains('open') && doc.getElementById('v175AqQuestPanel').classList.contains('open') && W.arcade.paused === true && A.isShopPanelOpen() === false);

  /* ③ 물고기 로그 칩 → 물고기 로그 패널 */
  const logChip = chip('log'); logChip.click();
  const logP = doc.getElementById('v175AqLogPanel');
  ok('로그 칩 → #v175AqLogPanel 오픈(퀘스트 닫힘) · v168 핸들러 0 · paused 유지', logP.classList.contains('open') && logP.getAttribute('aria-hidden') === 'false' && !doc.getElementById('v175AqQuestPanel').classList.contains('open') && v168Hit === 0 && W.arcade.paused === true && A.isLogPanelOpen() === true);
  const lgHtml = doc.getElementById('v175AqLogBody').innerHTML;
  ok('로그 내용 — 이번 판 어획 6칸(7마리·2마리·1마리·×4·1개·78.4cm) · 실시간 순위 TOP 5 · 나 강조',
    /이번 판 어획/.test(lgHtml) && /7마리/.test(lgHtml) && /2마리/.test(lgHtml) && /1마리/.test(lgHtml) && /×4/.test(lgHtml) && /1개/.test(lgHtml) && /78\.4cm/.test(lgHtml) &&
    /실시간 순위 TOP 5/.test(lgHtml) && (lgHtml.match(/class="v175-log-row/g) || []).length === 5 && /v175-log-row me"/.test(lgHtml) && /상어왕/.test(lgHtml) && /나<\/b>/.test(lgHtml), lgHtml.slice(0, 240));
  ok('내 물고기 도감 — 보유 3 / 204 · 장착 · 물고기:clownfish_common · 보유 태그 3개', /보유 3 \/ 204/.test(lgHtml) && /장착 · 물고기:clownfish_common/.test(lgHtml) && (lgHtml.match(/class="v175-log-tag"/g) || []).length === 3, lgHtml.slice(-240));

  /* ④ 닫기 X(로그) → 복원 + 캔버스 포커스 */
  const cv = doc.querySelector('#aquaHud canvas.v108-aq3d');
  logP.querySelector('[data-v175lg-close]').click();
  ok('로그 X 닫기 → 닫힘 · paused 복원(false) · 캔버스 포커스 복구', !logP.classList.contains('open') && logP.getAttribute('aria-hidden') === 'true' && W.arcade.paused === false && doc.activeElement === cv && !doc.body.classList.contains('v175-aq-qopen'));

  /* ⑤ 상점 — Escape 닫기 · 로그 — 백드롭 닫기 */
  chip('shop').click();
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('상점 Escape → 닫힘 · paused 복원 · 캔버스 포커스', !shop.classList.contains('open') && W.arcade.paused === false && doc.activeElement === cv);
  chip('log').click();
  logP.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok('로그 백드롭 클릭 → 닫힘 · paused 복원', !logP.classList.contains('open') && W.arcade.paused === false && doc.activeElement === cv);
  ok('칩 3회 클릭 중 v168 원래 핸들러는 한 번도 호출되지 않음(전파 차단 100%)', v168Hit === 0 && v59Opens === 0, { v168Hit, v59Opens });
  ok('tick() 0예외 · stats.errors 0 · buys 1', (() => { A.tick(); return A.stats().errors === 0 && A.stats().buys === 1; })(), A.stats());
  A.stop(); A.hideGrantToast();
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ [9] 44641·44642·44644 CSS 정적 규칙 */
section('[9] 44641·44642·44644 CSS — 배지 0 숨김 · 드로어 가격 고대비/하단 여백 · 기록 정산 다크 슬레이트');
{
  const NC = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  ok('44641 배지 — 0 숨김([data-v175zero="1"] display:none) · 칩 안쪽(top 3px right 4px · max-width 48px · height 17px)',
    /#aqV168 #aqV168Chips \.aqv168-chip-n\[data-v175zero="1"\] \{ display: none !important; \}/.test(NC) &&
    /#aqV168 #aqV168Chips \.aqv168-chip-n \{[\s\S]*?top: 3px !important; right: 4px !important;[\s\S]*?max-width: 48px !important;[\s\S]*?height: 17px !important;/.test(NC));
  ok('44641 상점 — 부족 가격 #fde68a · 구매 가능 골드 CTA+잉크 · 가격 숫자 18px · 44px 버튼',
    /\.v175-sh-buy\.off \{[\s\S]*?color: #fde68a !important;/.test(NC) && /\.v175-sh-buy\.can \{[\s\S]*?background-image: var\(--v175-el-gold-btn\) !important;[\s\S]*?color: #2A1D04 !important;/.test(NC) &&
    /\.v175-sh-buy b \{[\s\S]*?font-size: 18px !important;/.test(NC) && /\.v175-sh-buy \{[\s\S]*?min-height: 44px !important;/.test(NC));
  ok('44641 물고기 로그 — 3칸 그리드 · 순위 행(나 강조) · 도감 태그 · 전부 다크 슬레이트+골드 림',
    /\.v175-log-grid \{[\s\S]*?grid-template-columns: repeat\(3, minmax\(0, 1fr\)\) !important;/.test(NC) && /\.v175-log-row\.me \{ background-color: rgba\(60, 46, 16, \.78\)/.test(NC) &&
    /\.v175-log-tag \{[\s\S]*?border-radius: 999px !important;/.test(NC) && /\.v175-log-cell \{[\s\S]*?rgba\(30, 44, 68, \.78\)/.test(NC));
  ok('44642 드로어 — .v59m-buy 가격 #fde68a · opacity 1 · :disabled 도 밝은 골드 · .can 골드 CTA',
    /#v59InfoDrawer#v59InfoDrawer \.v59m-buy \{[\s\S]*?color: #fde68a !important;[\s\S]*?opacity: 1 !important;/.test(NC) &&
    /#v59InfoDrawer#v59InfoDrawer \.v59m-buy:disabled \{[\s\S]*?opacity: 1 !important;[\s\S]*?color: #fde68a !important;/.test(NC) &&
    /#v59InfoDrawer#v59InfoDrawer \.v59m-buy\.can \{[\s\S]*?background-image: var\(--v175-el-gold-btn\) !important;[\s\S]*?color: #2A1D04 !important;/.test(NC));
  ok('44642 드로어 하단 — .v59-info-body padding-bottom 20px(≥16) · .v59-info-foot padding-top 12px · scroll-padding-bottom',
    /#v59InfoDrawer#v59InfoDrawer \.v59-info-body \{[\s\S]*?padding-bottom: 20px !important;/.test(NC) && /scroll-padding-bottom: 24px !important;/.test(NC) && /#v59InfoDrawer#v59InfoDrawer \.v59-info-foot \{[\s\S]*?padding-top: 12px !important;/.test(NC));
  ok('44644 기록 정산 — kicker/큰 박스/요약 알약 크림 제거 → 다크 슬레이트 + 아이보리(#f5ecd7)/골드(#fde68a)',
    /\.res-card\.aqua \.res-kicker \{[\s\S]*?background-color: rgba\(30, 44, 68, \.90\) !important;[\s\S]*?color: #f5ecd7 !important;/.test(NC) &&
    /\.res-card\.aqua \.res-kicker em \{ color: #fde68a !important; \}/.test(NC) &&
    /\.res-card\.aqua \.res-aqua-line,[\s\S]*?background-color: rgba\(30, 44, 68, \.86\) !important;/.test(NC) &&
    /\.res-card\.aqua \.res-aqua-line b[\s\S]*?color: #fde68a !important;/.test(NC) &&
    /\.res-card\.aqua \.v163-jp-sumitem \{[\s\S]*?rgba\(30, 44, 68, \.86\) !important;[\s\S]*?color: #f5ecd7 !important;/.test(NC) &&
    /\.res-card\.aqua \.v163-jp-sumitem b \{ color: #fde68a !important; \}/.test(NC));
  ok('44644 기록 정산 — 점수/신기록 검은 띠 배경 제거(transparent · box-shadow none) · 카드 외곽 금색 글로우 제거(단일 림+어두운 그림자)',
    /\.res-card\.aqua \.res-score,[\s\S]*?\.res-card\.aqua \.res-record \{[\s\S]*?background-color: transparent !important;[\s\S]*?box-shadow: none !important;/.test(NC) &&
    /\.res-card\.aqua \.res-score strong \{ color: #fde68a !important; \}/.test(NC) &&
    /\.res-card\.aqua \{[\s\S]*?box-shadow: inset 0 0 0 1px rgba\(232, 199, 122, \.58\), 0 18px 40px rgba\(4, 8, 16, \.62\) !important;/.test(NC) &&
    !/\.res-card\.aqua \{[\s\S]{0,400}?0 0 26px rgba\(255, 226, 122/.test(NC));
}

console.log('\n============================================================');
console.log('v175-econ-loop.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
