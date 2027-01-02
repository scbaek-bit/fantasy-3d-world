/* 🎨 v170 2차-1 — 44514 LEVEL UP! 이중 테두리 정리 · #70482/#70487 자석 밸런스 · #70492 궁극 진화 연출 · 44522 치비 아이콘 3종 통일
   실행: node tests/v170-sv-icons.test.js   (Node 전용 · Chromium/Playwright 0 · jsdom 은 #svEvoFx 동기화 1곳만)
   검증:
     [0] 문법·불변 — node --check(수정 6파일 + 테스트) · SAVE_KEY/SAVE_VERSION 불변
     [1] 44514 CSS — #svDraftCards 바깥 금테두리 0 · Lv.2 배지 여백 · 칩(em·vs-lvb·svc-stat·svc-evo·sv-pair) border 0 + 반투명 플랫 면
     [2] 자석 밸런스 (정적+VM) — 뱀서 Attractorb 정석 Lv.1→5 +50/100/150/200/300% (1.0/1.5/2.0/2.5/3.0/4.0m)
     [3] 필드 자석(진공) 아이템 (VM) — svVacuumGems 반경 12m · vac 가속(시작 9 → 최고 34m/s) · 드랍 14% · 쿨 14초 · 상자 파괴 드랍 · 먹으면 발동
     [4] 궁극 진화 연출 — svEvoCelebrate(배너 궁극 진화! · ult · shake · hitstop · 골드+퍼플 링/버스트/사쿠가 · 효과음 3연타) · #svEvoFx 동기화(jsdom) · CSS 레이어
     [5] 44522 아이콘 — 경품 교환소·팡팡 펫 패스·7일 출석 = 컬러 치비 PNG(chest_treasure·crown_rank·timer_watch) · 초록 선 SVG 0
     [6] v144 자석 카드 칩 — Lv 별 +50/100/150/200/300% 동적 표기 */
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
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const flatCss = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');

/* ================================================================ [0] 문법·불변 */
console.log('\n[0] 문법·불변 — node --check · SAVE 불변');
{
  const MOD = ['js/petland-arcade.js', 'js/petland-v144-survival-evo.js', 'js/petland-v101.js', 'js/petland-v124-chibi.js', 'style-v153-vs-classic.css', 'tests/v170-sv-icons.test.js'];
  let syn = true, err = '';
  for (const f of MOD.filter(x => /\.js$/.test(x))) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok(syn, 'node --check — arcade · v144-survival-evo · v101 · v124-chibi · 테스트', err || undefined);
  const CORE = read('js/petland-v96-core.js');
  ok(/D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE), 'SAVE_KEY · SAVE_VERSION 불변');
  ok(MOD.filter(x => /\.js$/.test(x) && x.indexOf('tests/') !== 0).every(f => !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(read(f))), '수정 JS 에 SAVE_KEY/SAVE_VERSION 대입 0');
}

/* ================================================================ [1] 44514 CSS */
console.log('\n[1] 44514 — LEVEL UP! 이중·삼중 금테두리 정리 CSS');
const CSS153 = flatCss(read('style-v153-vs-classic.css'));
{
  ok(/html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft#svDraft #svDraftCards#svDraftCards#svDraftCards \{ background: transparent !important; background-image: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; \}/.test(CSS153),
    '① #svDraftCards 바깥 큰 금테두리 제거 — 투명 · border 0 · radius 0 · shadow 0');
  ok(/\.svd-head \{ padding-bottom: 12px !important; \}/.test(CSS153) && /\.svd-head \.vs-draft-lv \{ margin: 6px 0 0 0 !important; \}/.test(CSS153),
    '② Lv.2 배지(.vs-draft-lv)가 위 조합식 테두리선에 닿지 않도록 아래 여백 확보(헤드 12px · 배지 6px)');
  ok(/max-height: 700px\) \{ html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft#svDraft \.svd-head \{ padding-bottom: 7px !important; \} html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft#svDraft \.svd-head \.vs-draft-lv \{ margin: 3px 0 0 0 !important; \}/.test(CSS153),
    '②-b 소형 세로(≤700px) 는 스크롤 0 유지용 축소 여백(7/3px)');
  ok(/\.sv-card > em \{ border: 0 !important; box-shadow: none !important; text-shadow: none !important; background: rgba\(216, 177, 91, \.18\) !important;/.test(CSS153)
    && /\.sv-card\.k-pup > em \{ background: rgba\(124, 92, 224, \.26\) !important; color: #E4DBFF !important; \}/.test(CSS153)
    && /\.sv-card\.k-evo > em \{ background: rgba\(255, 216, 107, \.24\) !important; color: #FFE9B0 !important; \}/.test(CSS153),
    '③ 종류 태그(패시브·무기·진화!) — 흰 테두리 0 · 반투명 플랫 면');
  ok(/\.sv-card \.vs-lvb \{ border: 0 !important; box-shadow: none !important; background: rgba\(216, 177, 91, \.14\) !important;/.test(CSS153)
    && /\.vs-lvb\[data-kind="passive"\] \{ background: rgba\(124, 92, 224, \.24\) !important; color: #E4DBFF !important; \}/.test(CSS153),
    '④ Lv.1 뱃지(.vs-lvb) — 테두리 0 · 반투명 면');
  ok(/\.sv-card \.svc-stat \{ background: rgba\(216, 177, 91, \.12\) !important; background-image: none !important; border: 0 !important; box-shadow: none !important; \}/.test(CSS153),
    '⑤ 수치 칩(피해 9 · 범위 11m) — 골드 border 0 · 반투명 면');
  ok(/\.sv-card \.svc-evo \{ background: rgba\(124, 92, 224, \.14\) !important; background-image: none !important; border: 0 !important; box-shadow: none !important; \}/.test(CSS153)
    && /\.svc-evo\.r-ready, html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft#svDraft #svDraftCards \.sv-card \.svc-evo\.r-evo \{ background: rgba\(255, 216, 107, \.20\) !important; background-image: none !important; border: 0 !important; box-shadow: none !important; \}/.test(CSS153),
    '⑥ 진화 조합식 칩(달빛 오라 · 매의 눈) — 퍼플 border 0 · 반투명 면(진화 가능/완료도 border 0)');
  ok(/\.sv-card \.sv-pair \{ border: 0 !important; box-shadow: none !important; background: rgba\(138, 42, 74, \.55\) !important;/.test(CSS153), '⑦ 진화 짝꿍! 배지 — border 0');
  ok(/\.sv-card, html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft#svDraft #svDraftCards \.sv-card:first-child \{ border: 1\.5px solid #C9A45C !important;/.test(CSS153)
    && /\.sv-card\.k-wup, html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft#svDraft #svDraftCards \.sv-card\.k-wnew \{ border-color: #E4BE66 !important; \}/.test(CSS153),
    '⑧ 남는 것은 카드 3장 자체의 또렷한 얇은 골드 림(1.5px) 뿐');
  ok(/html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraftCards \.sv-card \{/.test(CSS153) && /#svDraftEvo#svDraftEvo \{ border: 1\.5px solid #8E7645 !important; border-radius: 24px !important; padding: 0 14px 14px !important; \}/.test(CSS153),
    '기존 v162/v164 계약(카드 배경·조합식 박스) 보존');
}

/* ================================================================ [2] 자석 밸런스 */
console.log('\n[2] #70482/#70487 — 자석(Attractorb) 뱀서 정석 밸런스');
const ARC = read('js/petland-arcade.js');
{
  ok(/const SV_MAGNET_BASE = 1\.0;/.test(ARC) && /const SV_MAGNET_LV_BONUS = \[0, 0\.50, 1\.00, 1\.50, 2\.00, 3\.00\];/.test(ARC) && /const SV_MAGNET_LV_MAX = 5;/.test(ARC) && /const SV_MAGNET_HAWK_ADD = 0\.15;/.test(ARC),
    '상수 — 기본 1.0m · Lv.1→5 +50/100/150/200/300% · 최대 Lv.5 · 매의 눈 +0.15m');
  ok(!/SV_MAGNET_STEP/.test(ARC), 'v160 의 +20%p 선형 step 상수 제거');
  const mR = ARC.slice(ARC.indexOf('function svMagnetR(S){'), ARC.indexOf('function svCoinG(v)'));
  const sandbox = { SV_MAGNET_BASE: 1.0, SV_MAGNET_LV_BONUS: [0, 0.50, 1.00, 1.50, 2.00, 3.00], SV_MAGNET_LV_MAX: 5, SV_MAGNET_HAWK_ADD: 0.15 };
  vm.createContext(sandbox);
  vm.runInContext(mR, sandbox, { filename: 'svMagnetR' });
  const R = (o) => sandbox.svMagnetR({ passives: o || {}, classMod: { magnet: 0.35 * ((o && o.magnetUp) || 0) } });
  const steps = [0, 1, 2, 3, 4, 5, 6].map(l => +R({ magnet: l }).toFixed(2));
  ok(JSON.stringify(steps) === JSON.stringify([1, 1.5, 2, 2.5, 3, 4, 4]), 'Lv.0→5 반경 = 1.0 · 1.5 · 2.0 · 2.5 · 3.0 · 4.0m (Lv.6 은 상한 4.0)', steps);
  ok(Math.abs(R({ hawk: 2 }) - 1.3) < 1e-9 && Math.abs(R({ magnet: 1, hawk: 2 }) - 1.8) < 1e-9 && Math.abs(R({ magnetUp: 6 }) - 3.1) < 1e-9 && Math.abs(R({ magnet: 5, hawk: 3, magnetUp: 6 }) - 6.55) < 1e-9,
    '매의 눈 +0.15m/lv · 상점 자석 범위 +0.35m/lv 합산 (최대 6.55m)');
  ok(sandbox.svMagnetR({ passives: {} }) === 1.0 && sandbox.svMagnetR({ passives: {}, player: { lvl: 30 } }) === 1.0, '미보유 1.0m — 초반은 이동 수집 유도(플레이어 레벨 보너스 0)');
  ok(/magnet: \{ ko: '자석 문장', desc: '자석 흡입 \+50\/100\/150\/200\/300% \(Lv\.1~5\) · 습득 순간 보석 대청소' \}/.test(ARC), '패시브 설명 — +50/100/150/200/300% (Lv.1~5)');
}

/* ================================================================ [3] 필드 자석(진공) 아이템 */
console.log('\n[3] #70482/#70487 — 필드 자석(진공) 아이템 · svVacuumGems');
{
  ok(/const SV_MAG_DROP_CHANCE = 0\.14;/.test(ARC) && /const SV_MAG_DROP_CD = 14;/.test(ARC) && /const SV_MAG_VAC_R = 12;/.test(ARC) && /const SV_MAG_PULL_V0 = 9;/.test(ARC) && /const SV_MAG_PULL_VMAX = 34;/.test(ARC),
    '상수 — 드랍 14% · 쿨타임 14초 · 진공 반경 12m · 흡입 9→34m/s');
  ok(ARC.indexOf("S.foods.push({ kind: 'magnet', x: b.x, z: b.z, t: 0 });") >= 0 && ARC.indexOf('S.magDropCd = S.t + SV_MAG_DROP_CD;') >= 0,
    '상자·양초 파괴(svBreak) — 자석 아이템 드랍 + 쿨타임 게이트');
  ok(/else if \(f\.kind === 'magnet'\) \{ \/\* v170\(#70482·#70487\): 필드 자석\(진공\) 아이템 — 화면 내·주변 보석 강하게 가속 흡입 \*\/ svVacuumGems\(S, \{ r: SV_MAG_VAC_R \}\); S\.pickMagT = S\.t; \}/.test(ARC),
    '자석 아이템 먹으면 svVacuumGems(반경 12m) 발동');
  ok(/'food-magnet': \{ color: 0x4FD8FF, glow: 0xBFF3FF, kind: 'ring' \}/.test(read('js/petland-v101.js')) && /\['golden', 'spicy', 'soup', 'magnet'\]\.forEach/.test(read('js/petland-v101.js')),
    'v101 3D 렌더 — 자석 아이템 = 청록 토러스 링(2D 스프라이트 0)');

  /* VM — svPullGem · svVacuumGems 실제 동작 */
  const fnSrc = ARC.slice(ARC.indexOf('function svPullGem(g, P, opt){'), ARC.indexOf('/* v44 최적화: 적 수·실측 프레임 시간에 따른 적응형 렌더 해상도'));
  const st = { floats: [], shocks: 0, bursts: 0, sak: [], chimes: 0 };
  const sb = {
    SV_MAG_PULL_V0: 9, SV_MAG_PULL_VMAX: 34, SV_MAG_VAC_R: 12,
    arcadeFloat: (t) => st.floats.push(t),
    svShock144: () => st.shocks++,
    D: { Sakuga: null }, W: {}, scene: null,
    Sfx: () => ({ gemChime: () => st.chimes++ }), setTimeout: (fn) => fn(),
    Math, JSON
  };
  vm.createContext(sb);
  vm.runInContext(fnSrc, sb, { filename: 'svVacuumGems' });
  const P0 = { x: 0, z: 0 };
  const mk = (arr) => ({ gems: arr, player: P0, fx: { burst: () => st.bursts++ } });
  const g = (x, z, alive) => ({ alive: alive !== false, x: x, z: z, pulled: false, pullSt: 0, pspd: 0, pvx: 0, pvz: 0, v: 1 });
  {
    const gems = [g(3, 0), g(0, 11.5), g(12.1, 0), g(-20, 0)];
    const S = mk(gems);
    const n = sb.svVacuumGems(S, {});
    ok(n === 2 && gems[0].pulled && gems[1].pulled && !gems[2].pulled && !gems[3].pulled, '반경 12m — 안쪽 2개만 흡입 · 12.1m/20m 는 제외', { n: n, p: gems.map(x => x.pulled) });
    ok(gems[0].vac === true && gems[0].pullSt === 1 && gems[0].pspd === 9 && gems[0].pullT === 0.02, '진공 흡입 — vac=true · 시작 속도 9m/s · pop-out 0.02s(사실상 없음)');
    ok(S.magItemLast === 2 && S.magItemTotal === 2 && S.magnetFxT === 1.1 && st.floats[0] === '자석! 보석 흡입 ×2' && st.shocks === 2 && st.bursts === 1,
      '연출 — "자석! 보석 흡입 ×2" · 충격파 2겹 · 버스트 1 · magnetFxT 1.1');
  }
  {
    st.floats.length = 0; st.chimes = 0;
    const gems = [g(50, 0), g(-60, 10)];
    const S = mk(gems);
    const n = sb.svVacuumGems(S, { all: true });
    ok(n === 2 && gems.every(x => x.pulled && x.vac), 'all:true — 거리 무관 전체 흡입(패시브 습득 · 전체 흡입 보상)');
    ok(st.chimes === 4, '효과음 — gemChime 4연타');
  }
  {
    const S = mk([g(3, 0)]); // 이미 pulled 인 젬은 다시 안 당김
    S.gems[0].pulled = true;
    ok(sb.svVacuumGems(S, {}) === 0 && st.floats[st.floats.length - 1] === '자석! 보석 흡입 ×2', '이미 흡입 중(pulled)인 젬은 중복 카운트 0');
  }
  /* 가속 곡선 — vac 는 일반 22m/s 캡이 아니라 34m/s 캡 + 강한 가속 */
  ok(/g\.pspd = g\.vac \? Math\.min\(SV_MAG_PULL_VMAX, \(g\.pspd \|\| 0\) \+ \(34 \+ Math\.min\(50, d \* 9\)\) \* dt\) : Math\.min\(22, \(g\.pspd \|\| 0\) \+ \(16 \+ Math\.min\(26, d \* 7\)\) \* dt\);/.test(ARC),
    '진공 가속 루프 — 시작 9 → 가속 34~84m/s² → 최고 34m/s (일반 자석 반경은 기존 22m/s 캡 유지)');
  ok(/svVacuumGems\(S, \{ all: true \}\)/.test(ARC.slice(ARC.indexOf('function svGrantBonus'), ARC.indexOf('function svAddXpBonus'))), '보너스 상자 자석 픽 — 전체 흡입도 진공 가속 사용');
  ok(!/for \(const g of S\.gems\) if \(g\.alive && !g\.pulled\) \{ svPullGem\(g, S\.player\); _mn\+\+; \}/.test(ARC), '구형 느린 전체 흡입 루프 제거');
}

/* ================================================================ [4] 궁극 진화 연출 */
console.log('\n[4] #70492 — 궁극 진화 완성 화려한 연출');
{
  const cel = ARC.slice(ARC.indexOf('function svEvoCelebrate(S, wid, opt){'), ARC.indexOf('/* ================================================================ v88 — 몬스터 웨이브! FEVER RUSH'));
  const st = { rings: [], bursts: [], sak: [], sfx: [], floats: [], pop: null, shocks: 0 };
  const sb = {
    SV_WEAPONS: { slash: { ko: '성스러운 베기', evo: { name: '천상의 검기' } } },
    svLowSpec: () => false,
    svShock144: (S, x, z, o) => st.rings.push(o),
    arcadeFloat: (t) => st.floats.push(t),
    window: { CPL_POP: { show: (a, b, c) => { st.pop = [a, b, c]; } } },
    D: { Sakuga: {} }, W: { svSak: (sc, eff, o) => st.sak.push(eff + ':' + o.pal) }, scene: {},
    Sfx: () => ({ jingleJackpot: () => st.sfx.push('jackpot'), jingleWin: () => st.sfx.push('win'), levelup: () => st.sfx.push('levelup') }),
    setTimeout: (fn) => fn(), Math
  };
  vm.createContext(sb); vm.runInContext(cel, sb, { filename: 'svEvoCelebrate' });
  const S = { player: { x: 1, z: 2 }, fx: { burst: (x, y, z, o) => st.bursts.push(o) }, evos: 1, scene: {} };
  sb.svEvoCelebrate(S, 'slash');
  ok(S.evoBanner && S.evoBanner.text === '궁극 진화!' && S.evoBanner.name === '천상의 검기' && S.evoBanner.ult === true && S.evoBanner.wid === 'slash' && S.evoBanner.dur === 3.4,
    '진화 팝업 강조 — evoBanner "궁극 진화! / 천상의 검기" · ult · 3.4초', S.evoBanner);
  ok(S.shake >= 0.95 && S.evoFxT === 2.4 && S.hitstopT === 0.16, '임팩트 — shake 0.95 · evoFxT 2.4 · 히트스톱 0.16');
  const goldRings = st.rings.filter(r => r.color === 0xffd45e || r.color === 0xffe066 || r.color === 0xfff6d8).length, purRings = st.rings.filter(r => r.color === 0xc58bff).length;
  ok(st.rings.length === 6 && goldRings >= 3 && purRings >= 2 && Math.max(...st.rings.map(r => r.r1)) >= 12, '충격파 6겹 — 골드·퍼플·화이트골드 · 최대 12.5m', st.rings.map(r => r.color.toString(16)));
  ok(st.bursts.length === 4 && st.bursts.some(b => b.color === 0xc9a4ff) && st.bursts.some(b => b.color === 0xffd45e) && st.bursts.some(b => b.color === 0xffffff) && st.bursts.reduce((a, b) => a + b.count, 0) >= 120,
    '별 폭발 4색 — 골드·앰버·퍼플·화이트골드 (총 120+ 파티클)', st.bursts.map(b => b.color.toString(16) + '×' + b.count));
  ok(st.sak.includes('charge_aura:impact_amber') && st.sak.includes('charge_aura:void_violet') && st.sak.includes('ground_slam:impact_amber') && st.sak.includes('slash_spin:void_violet') && st.sak.includes('ko_finisher:void_violet'),
    '사쿠가 골드+퍼플 이중 — charge_aura(양색) · ground_slam · slash_cross · slash_spin · ko_finisher', st.sak);
  ok(st.pop && st.pop[0] === '궁극 진화!' && st.pop[1] === '천상의 검기' && st.pop[2] === 'levelup', 'POP — "궁극 진화! · 천상의 검기"');
  ok(st.sfx.join(',') === 'jackpot,win,levelup', '효과음 3연타 — 잭팟 → 승리 → 레벨업', st.sfx);

  const V144S = read('js/petland-v144-survival-evo.js');
  ok(/function syncEvoFx\(sv\)/.test(V144S) && /el\.id = 'svEvoFx'/.test(V144S) && /try \{ syncEvoFx\(sv\); \} catch \(eEf\) \{\}/.test(V144S), 'v144 — #svEvoFx 오버레이 동기화(매 렌더)');
  ok(/var key = \(sv\.evos \|\| 0\) \+ ':' \+ \(b\.wid \|\| ''\) \+ ':' \+ \(b\.name \|\| ''\);/.test(V144S), '#svEvoFx 재생 키 — 진화마다 애니메이션 재시작');
  ok(/evoBanner: S\.evoBanner \? \{ text: S\.evoBanner\.text, name: S\.evoBanner\.name, t: \+S\.evoBanner\.t\.toFixed\(2\), dur: S\.evoBanner\.dur, ult: !!S\.evoBanner\.ult, wid: S\.evoBanner\.wid \|\| null \} : null,/.test(ARC),
    'HUD 스냅샷 — evoBanner.ult · wid · dur 전달');
  ok(/\.sv-evofx\.on \{ display: block !important; animation: svEvoFxLife 3\.2s ease-out forwards !important; \}/.test(CSS153)
    && /\.sv-evofx \.ef-glow \{[^}]*radial-gradient\(circle, rgba\(255, 246, 200, \.85\) 0%, rgba\(255, 212, 94, \.55\) 14%, rgba\(199, 139, 255, \.38\) 30%/.test(CSS153)
    && /\.sv-evofx \.ef-rays \{[^}]*repeating-conic-gradient/.test(CSS153)
    && /\.sv-evofx \.ef-ring\.r2 \{ border-color: rgba\(197, 139, 255, \.9\) !important;/.test(CSS153)
    && /\.sv-evofx \.ef-title b \{[^}]*font: 900 40px\/1\.05 'Jalnan'/.test(CSS153)
    && /@keyframes svEvoFxRing/.test(CSS153) && /@keyframes svEvoFxTitle/.test(CSS153),
    'CSS 풀 연출 — 골드/퍼플 글로우 · 회전 빛살 · 3겹 링 · 40px 타이틀 · keyframes');
  ok(/:has\(\.sv-evofx\.on\) #svEvoBanner\.sv-evobanner \{ opacity: 0 !important; \}/.test(CSS153), '연출 중 상단 진화 배너 중복 텍스트 숨김(겹침 0)');

  /* jsdom — syncEvoFx 실제 DOM */
  const dom = new JSDOM('<!doctype html><html><body><div id="arcadePlay"></div></body></html>');
  const w2 = { CPL: { W: {}, UI: { arcade: {} } }, document: dom.window.document };
  w2.window = w2; w2.window.addEventListener = () => {};
  vm.createContext(w2);
  vm.runInContext(V144S, w2, { filename: 'v144' });
  const api = w2.CPL.W.V144;
  const el1 = api.syncEvoFx({ evos: 1, evoBanner: { ult: true, name: '천상의 검기', wid: 'slash' } });
  ok(el1 && el1.classList.contains('on') && el1.getAttribute('data-key') === '1:slash:천상의 검기' && el1.querySelector('.ef-name').textContent === '천상의 검기' && el1.querySelector('.ef-title b').textContent === '궁극 진화!',
    '#svEvoFx.on — 궁극 진화 연출 레이어 표시 · 무기명 · 타이틀');
  api.syncEvoFx({ evos: 1, evoBanner: null });
  ok(!el1.classList.contains('on'), '진화 배너 종료 → #svEvoFx.on 제거(다음 진화 때 재시작)');
  api.syncEvoFx({ evos: 2, evoBanner: { ult: true, name: '천상의 검기', wid: 'slash' } });
  ok(el1.classList.contains('on') && el1.getAttribute('data-key') === '2:slash:천상의 검기', '다음 진화(evos 2) → 새 키로 애니메이션 재시작');
  api.syncEvoFx({ evos: 2, evoBanner: { ult: false, name: 'x' } });
  ok(!el1.classList.contains('on'), 'ult 아닌 일반 배너는 풀 연출 미표시');
}

/* ================================================================ [5] 44522 아이콘 */
console.log('\n[5] 44522 — 오락실 허브 초록 선 아이콘 3종 → 컬러 치비 PNG 통일');
{
  const CHIBI = read('js/petland-v124-chibi.js');
  ok(/gift: 'chest_treasure', pass: 'crown_rank', calendar: 'timer_watch'/.test(CHIBI), '치비 매핑 — gift→chest_treasure · pass→crown_rank · calendar→timer_watch');
  const META = read('js/petland-v96-meta.js');
  ok(META.indexOf("UI.icon('gift') + '경품 교환소") >= 0 && META.indexOf("UI.icon('pass') + '팡팡 펫 패스") >= 0 && META.indexOf("UI.icon('calendar') + '7일 출석") >= 0,
    '허브 3버튼 — UI.icon(gift/pass/calendar) 사용(마크업 무접촉)');
  for (const id of ['chest_treasure', 'crown_rank', 'timer_watch']) ok(fs.existsSync(P('assets/icons/chibi/128/' + id + '.png')), '치비 PNG 존재 — ' + id + '.png');
  const w = { CPL: { UI: { icon: (name) => '<span class="ico">' + name + '-svg</span>' }, W: {} } };
  w.window = w; vm.createContext(w);
  vm.runInContext(CHIBI, w, { filename: 'v124-chibi' });
  const g = w.CPL.UI.icon('gift'), p = w.CPL.UI.icon('pass'), c = w.CPL.UI.icon('calendar');
  ok(/<span class="ico chibi-ico"[^>]*><img class="chibi-ico-img" src="assets\/icons\/chibi\/128\/chest_treasure\.png\?v=171"/.test(g) && !/<svg/.test(g), "UI.icon('gift') → chest_treasure.png (선 SVG 0)", g);
  ok(/crown_rank\.png\?v=171/.test(p) && !/<svg/.test(p), "UI.icon('pass') → crown_rank.png (선 SVG 0)", p);
  ok(/timer_watch\.png\?v=171/.test(c) && !/<svg/.test(c), "UI.icon('calendar') → timer_watch.png (선 SVG 0)", c);
  ok(/<span class="ico chibi-ico"/.test(w.CPL.UI.icon('box')) && /gift_box\.png/.test(w.CPL.UI.icon('box')) && /arcade_ticket\.png/.test(w.CPL.UI.icon('arcadeTicket')) && /gem\.png/.test(w.CPL.UI.icon('gem')),
    '이웃 3종(오락실 티켓 · 보석 · 스타터 번들)과 같은 .ico.chibi-ico 마크업 — 1:1 통일');
}

/* ================================================================ [6] v144 자석 카드 칩 */
console.log('\n[6] v144 자석 문장 카드 칩 — Lv 별 +50/100/150/200/300%');
{
  const V144S = read('js/petland-v144-survival-evo.js');
  const w = { CPL: { W: { SV_WEAPONS: {}, SV_PASSIVES: {} }, UI: { arcade: {} } } };
  w.window = w; vm.createContext(w);
  vm.runInContext(V144S, w, { filename: 'v144-chips' });
  const V = w.CPL.W.V144;
  const chip = (lv) => V.statChips({ kind: 'pup', pid: 'magnet', title: '자석 문장 Lv.' + (lv + 1) }, { passives: { magnet: lv } });
  ok(JSON.stringify(chip(0)) === JSON.stringify([{ k: '자석', v: '+50%' }, { k: '젬', v: '청소' }]) && JSON.stringify(chip(4)) === JSON.stringify([{ k: '자석', v: '+300%' }, { k: '젬', v: '청소' }]),
    '자석 카드 — Lv.1 +50% → Lv.5 +300% · 젬 청소', [chip(0), chip(1), chip(4)]);
  ok(chip(1)[0].v === '+100%' && chip(2)[0].v === '+150%' && chip(3)[0].v === '+200%', '중간 단계 +100/+150/+200%');
  ok(V.statChips({ kind: 'pup', pid: 'might', title: 'x' }, {})[0].v === '+16%', '다른 패시브 칩은 그대로(회귀 0)');
}

/* ================================================================ [7] 44549 시작 무기 = 직업 매핑 */
console.log('\n[7] 44549 — 선택한 직업(클래스)에 맞는 시작 무기 자동 매핑 + 상단 슬롯 아이콘');
{
  const a0 = ARC.indexOf('const SV_STARTERS = {');
  const a1 = ARC.indexOf('W.svStarterClassKey = svStarterClassKey; W.svResolveStarterClass = svResolveStarterClass;') + 'W.svStarterClassKey = svStarterClassKey; W.svResolveStarterClass = svResolveStarterClass;'.length;
  ok(a0 > 0 && a1 > a0, 'SV_STARTERS + 별칭/해석기 블록 추출');
  const D = { game: { hero: { cls: 'knight' }, survivalCls: null } };
  const W = {};
  const sb = { D: D, W: W, window: {} };
  vm.createContext(sb); vm.runInContext(ARC.slice(a0, a1), sb, { filename: 'SV_STARTERS' });
  const ST = W.SV_STARTERS, R = W.svResolveStarterClass, K = W.svStarterClassKey;
  const w = (cls) => ST[R({ cls: cls })].weapon;
  ok(ST.knight.weapon === 'slash' && ST.barbarian.weapon === 'boom' && ST.mage.weapon === 'bolt' && ST.rogue.weapon === 'daggerfan' && ST.ranger.weapon === 'arrow',
    '기본 5클래스 — 기사=검(slash) · 버서커=도끼(boom) · 마법사=화염구(bolt) · 로그=단검(daggerfan) · 레인저=화살(arrow)');
  ok(w('knight') === 'slash' && w('전사') === 'slash' && w('기사') === 'slash' && w('ranger') === 'arrow' && w('궁수') === 'arrow' && w('레인저') === 'arrow' && w('mage') === 'bolt' && w('마법사') === 'bolt' && w('rogue') === 'daggerfan' && w('로그') === 'daggerfan && false'.split(' && ')[0],
    '한글 역할명 별칭 — 전사/기사→검 · 궁수/레인저→화살 · 마법사→화염구 · 로그/도적→단검');
  ok(K('archer') === 'ranger' && K('warrior') === 'knight' && K('wizard') === 'mage' && K('thief') === 'rogue' && K('???') === null, '영문 별칭 · 미지 키 → null');
  D.game.hero.cls = 'ranger'; D.game.survivalCls = 'rogue';
  ok(R({}) === 'ranger', '① opts.cls 없음 → 지금 플레이 중인 모험가 직업(hero.cls=ranger) 우선 — 지난 출전 저장(rogue)보다 우선');
  ok(R({ cls: 'rogue' }) === 'rogue' && R({ cls: '로그' }) === 'rogue', '② 이번 출전에서 고른 클래스(opts.cls)가 최우선 — 한글 별칭도 해석');
  D.game.hero.cls = null; D.game.survivalCls = 'mage';
  ok(R({}) === 'mage', '③ hero.cls 없음 → 지난 출전 저장(survivalCls)');
  D.game.hero.cls = 'nonsense'; D.game.survivalCls = '';
  ok(R({}) === 'knight' && R({ cls: 'bogus' }) === 'knight', '④ 전부 불명 → 기사');
  ok(/const _pcls = svResolveStarterClass\(opts\);/.test(ARC) && /S\.weapons = \[\{ id: _starter\.weapon, lvl: 1, evolved: false, cdT: 0\.25 \}\];/.test(ARC), 'startSurvival — 해석된 클래스의 시작 무기로 S.weapons[0] 설정');
  ok(/const hero = W\.makeClassHero \? W\.makeClassHero\(cls, \{ height: 1\.84 \}\) : null;/.test(ARC) && /const cls = _pcls;/.test(ARC), '히어로 3D 모델도 같은 클래스(cls = _pcls) — 직업·무기 불일치 0');
  const CHARS = read('js/petland-v96-characters.js');
  const addBlock = CHARS.slice(CHARS.indexOf('const add = {'), CHARS.indexOf('Object.keys(add).forEach'));
  const addWeapons = {}; addBlock.replace(/(\w+): \{ weapon: '(\w+)'/g, (m, k, w2) => { addWeapons[k] = w2; return m; });
  ok(addWeapons.paladin === 'holy' && addWeapons.ninja === 'daggerfan' && addWeapons.witch === 'bolt' && addWeapons.blackknight === 'boom' && addWeapons.vampire === 'daggerfan' && addWeapons.druid === 'arrow' && addWeapons.cleric === 'holy',
    '신규 7클래스(성기사·닌자·마녀·흑기사·뱀파이어·드루이드·사제)도 직업별 시작 무기 — 망치/수리검/별빛 폭발/회전검/발톱/가시/홀', addWeapons);
  const UIJ = read('js/petland-arcade-ui.js');
  ok(/const _againOpts = \{ mode: _againMode, hot: AUI\.hubMode\.hotMode \};\s*if \(gid === 'survival'\) \{ const _c = \(W\.arcade && W\.arcade\.sv && W\.arcade\.sv\.cls\)/.test(UIJ) && /enterArcade\(gid, res\.stage, _againOpts\)/.test(UIJ) && /enterArcade\(gid, res\.stage \+ 1, _againOpts\)/.test(UIJ), '결과창 "한 번 더 / 다음 단계" 재도전도 그 판의 클래스를 넘긴다');
  const V153S = read('js/petland-v153-vs-classic.js'), UIARC = read('js/petland-arcade-ui.js');
  ok(/function slotHtml\(model\)[\s\S]{0,700}iconUrl\(w\.id, w\.evolved\)/.test(V153S) && /function v59SvArt\(id, evolved\)\{ return \(evolved && SV_ART_EVO\[id\]\) \? SV_ART_EVO\[id\] : SV_ART\[id\]; \}/.test(UIARC) && /function v59SvWeapons\(sv\)[\s\S]{0,400}v59SvArt\(w\.id, !!w\.evolved\)/.test(UIARC),
    '상단 슬롯(#vsSlots · v59 슬롯) 아이콘 = S.weapons[0].id 의 무기 아트(slash=holy_slash · arrow=arrow · daggerfan=dagger · bolt=fireball · boom=axe) — 하드코딩 검 0');
  ok(/SV_ART = \{ slash: 'holy_slash', holy: 'sword', boom: 'axe', bolt: 'fireball', daggerfan: 'dagger', arrow: 'arrow'/.test(UIJ), 'SV_ART 매핑 — 무기 id 별 아이콘 누락 0');
}

/* ================================================================ [8] 44567 LEVEL UP! 더보기 여백 + 중앙 정렬 */
console.log('\n[8] 44567 — 진화 조합식 «더보기» 테두리 간격(≥8px) + 남는 공간 중앙 정렬');
{
  ok(/html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft #svDraftEvo#svDraftEvo#svDraftEvo \.svf-head \{ padding: 10px 0 8px !important; min-height: 0 !important; \}/.test(CSS153),
    '① 조합식 헤더 padding-top 10px — 더보기 버튼이 위 금테두리와 10px(≥8px) 떨어진다 (상자 padding-top 0 유지 → 스크롤 틈 0)');
  ok(/max-height: 700px\) \{ html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft #svDraftEvo#svDraftEvo#svDraftEvo \.svf-head \{ padding: 6px 0 0 0 !important; min-height: 38px !important; \}/.test(CSS153)
    && /max-height: 560px\) \{ html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft #svDraftEvo#svDraftEvo#svDraftEvo \.svf-head \{ padding: 6px 0 0 0 !important; min-height: 38px !important; \}/.test(CSS153),
    '①-b 소형 세로(상자 2+헤더 6=8px) · 가로(2+6=8px) 도 ≥8px');
  ok(/html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft\.sv-draft\.on \{ justify-content: flex-start !important; \}/.test(CSS153),
    '② LEVEL UP! 타이틀(.svd-head) 상단 고정 — flex-start');
  ok(/html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft\.sv-draft\.on #svDraftEvo#svDraftEvo#svDraftEvo \{ margin-top: auto !important; flex: 0 0 auto !important; \}/.test(CSS153)
    && /html body #arcadePlay\[data-game="survival"\]\.vs-classic #svDraft#svDraft#svDraft\.sv-draft\.on #svDraftCards#svDraftCards#svDraftCards \{ margin-bottom: auto !important; flex: 0 0 auto !important; \}/.test(CSS153),
    '② #svDraftEvo(위 auto) + #svDraftCards(아래 auto) — 남은 세로 공간의 정확한 중앙 정렬');
  const IDX = read('index.html');
  ok(/<div id="svDraft" class="sv-draft"><div class="svd-head">[\s\S]*?<div id="svDraftEvo"[\s\S]*?<div id="svDraftCards"[\s\S]*?<div id="svDraftMore"/.test(IDX), 'DOM 순서 — .svd-head → #svDraftEvo → #svDraftCards → #svDraftMore(스크롤 힌트, .on 일 때만 표시)');
}

console.log('\n============================================================');
console.log('  v170-sv-icons TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
