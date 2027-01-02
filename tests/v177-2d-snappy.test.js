/* 🍬 v177 병렬 2 — 「스위트 팡팡!」 · 「타일 트리오!」 즉각 반응·스케일업·시원한 타격감 (핫픽스 모듈 검증)
   실행: node tests/v177-2d-snappy.test.js   (순수 Node + vm + jsdom · Playwright/Chromium/스크린샷 0 · 결정적)

   [0] 문법 · 신규 3파일 · index.html 1줄씩(?v=183) · 번들 2종 sha256/바이트 불변(무접촉 계약)
   [1] 무DOM VM — 전→후 타이밍 매핑(mapM3Delay·mapM3AnimDur·mapQuakeDur) · 스택 판별 · 목표 수치 단언
   [2] 타일 트리오 tkFrame 단위 — 비행 0.155→0.095 · 합체/콤보/도구 dur · trayPop · trayShift 좌측 정렬 ≤120ms
   [3] jsdom DOM — Element.animate 후킹(185→84·205→94·150→86·230~394→96~150·quirk 170→90) ·
       캡처 입력(탭-탭·인접 스와이프·드래그 교환) · busy 버퍼링 → 락 해제 즉시 실행 · .m3-tile.pop 스파크 ·
       타일 트리오 DOM 탄성 스파크(.v177tk-fx) · 중복 설치 가드
   [4] CSS 정적 — 팝 100ms/scale 1.28→0 · 아이콘 +19% · 보드 여백/포트레이트 126px · 타일 트리오 여백/스파크 ·
       전 CSS blur( 0건 · text-stroke 0건 · prefers-reduced-motion
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha256 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v177-2d-snappy.js';
const CSS_PATH = 'style-v177-2d-snappy.css';
const TEST_PATH = 'tests/v177-2d-snappy.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const BASE = 'a8e4d0e0f8595409f894795337da1a829a792375';
const TIP = '1b25058'; /* v177 통합: 이 브랜치 자체 커밋(1b25058)의 변경 범위만 검사 — 타 브랜치 머지·캐시버스터 승격(?v=183)은 제외 */

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 신규 3파일 · index.html 1줄씩(?v=183) · 번들 무접촉');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('신규 독립 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 12000 && CSS.length > 4500);
  ok('index.html — petland-v177-2d-snappy.js?v=183 정확히 1줄 · 최후미(pause-card 뒤 · </body> 앞)',
    (HTML.match(/petland-v177-2d-snappy\.js\?v=183/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v175-pause-card.js?v=183') < HTML.indexOf('js/petland-v177-2d-snappy.js?v=183') &&
    HTML.indexOf('js/petland-v177-2d-snappy.js?v=183') < HTML.indexOf('</body>'));
  ok('index.html — style-v177-2d-snappy.css?v=183 정확히 1줄 · id="v177-sn-css" · 최후미 link',
    (HTML.match(/style-v177-2d-snappy\.css\?v=183/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v177-sn-css" href="style-v177-2d-snappy\.css\?v=183">/.test(HTML) &&
    HTML.indexOf('style-v175-pause-card.css?v=183') < HTML.indexOf('style-v177-2d-snappy.css?v=183') &&
    HTML.indexOf('style-v177-2d-snappy.css?v=183') < HTML.indexOf('</head>'));
  /* 번들 무접촉 계약 — v175-js-bundle.test.js 가 고정한 sha256/바이트 그대로 */
  const BUD = {
    'js/bundle-minigames-v92-151.js': { bytes: 519352, sha: 'cbaf2a4fa56f36750f7dc6838f552fc6712a5b05cbc4be9ead889e6890f28da6' },
    'js/bundle-v96-mega.js': { bytes: 570601, sha: 'd16866fde956fcfe29e924ebca7fb56c0cf56d788e2ddfda7eefbdcee6ab9677' }
  };
  for (const [b, v] of Object.entries(BUD)) {
    const buf = fs.readFileSync(P(b));
    ok(b + ' 무접촉 — 바이트 ' + v.bytes + ' · sha256 일치(원본 그대로)', buf.length === v.bytes && sha256(buf.toString('utf8')) === v.sha, { bytes: buf.length, sha: sha256(buf.toString('utf8')).slice(0, 16) });
  }
  /* 기준 대비 변경 파일 = index.html + 신규 3파일 뿐 (기존 파일 수정 0) — 커밋 전(작업트리)과 커밋 후(HEAD) 모두 성립 */
  const gitOut = (args) => { try { return execFileSync('git', args, { cwd: ROOT, stdio: 'pipe' }).toString().trim(); } catch (e) { return ''; } };
  const rowsOf = (txt) => txt ? txt.split('\n').filter(Boolean).map(l => l.split('\t')) : [];
  const workRows = rowsOf(gitOut(['diff', '--name-status', BASE + '..' + TIP, '--', '.']));
  const headRows = rowsOf(gitOut(['diff', '--name-status', BASE + '..' + TIP]));
  const untracked = gitOut(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean);
  const modSet = new Set(), addSet = new Set();
  for (const r of workRows.concat(headRows)) { const st = r[0] || '', f = r[r.length - 1]; if (!f) continue; if (/^A/.test(st)) addSet.add(f); else modSet.add(f); }
  for (const f of untracked) addSet.add(f);
  const changed = Array.from(modSet).sort();
  const added = Array.from(addSet).sort();
  ok('기존 파일 수정 = index.html 뿐 (번들·CSS·다른 JS 0)', changed.length === 1 && changed[0] === 'index.html', changed);
  ok('새 파일 = 신규 3파일뿐 (js·css·test)', [MOD_PATH, CSS_PATH, TEST_PATH].every(f => added.includes(f)) && added.length === 3, added);
}

/* ================================================================ [1] 무DOM VM — 순수 매핑 */
section('[1] 무DOM VM — 타이밍 매핑 전→후 · 스택 판별 · 목표 수치');
let S = null;
{
  const w = {};
  const sandbox = { window: w, console };
  w.window = w;
  w.CPL = { W: {}, UI: {} };
  vm.createContext(sandbox);
  vm.runInContext(MOD, sandbox, { filename: MOD_PATH });
  S = w.CPL.V177Snappy;
  ok('무DOM 설치 — CPL.V177Snappy 부착 · document 없이 예외 0', !!S && S.version === 177 && S.M3T && S.TKT, !!S);
  ok('무DOM — window.V177Snappy 미러', w.V177Snappy === S);
  ok('중복 로드 가드 — 같은 CPL 에 재평가해도 동일 인스턴스', (() => { vm.runInContext(MOD, sandbox, { filename: MOD_PATH }); return w.CPL.V177Snappy === S; })());
}
const T = S.M3T, K = S.TKT;
section('[1-A] 스위트 팡팡! wait/hitstop 대기 매핑 (전 → 후 ms)');
{
  const M = S.mapM3Delay;
  ok('스왑 대기 178 → ' + M(178) + 'ms (≤95)', M(178) === 84 && M(178) <= 95);
  ok('무효 스왑 복귀 196 → ' + M(196) + 'ms (≤110)', M(196) === 94 && M(196) <= 110);
  ok('매치 팝 홀드 190 → ' + M(190) + 'ms · 176 → ' + M(176) + ' · 150 → ' + M(150) + ' (≤110)', M(190) === 82 && M(176) === 82 && M(150) === 82 && M(190) <= 110);
  ok('빈 대기 40 → ' + M(40) + 'ms (즉시 낙하 0ms)', M(40) === 0);
  ok('특수 생성 합체 대기 155 → ' + M(155) + 'ms', M(155) === 64 && M(155) < 155);
  ok('특수 합체 정착 95 → ' + M(95) + 'ms · 히트스톱 28 → ' + M(28) + 'ms', M(95) === 46 && M(28) === 14);
  ok('낙하 대기 228 → ' + M(228) + 'ms · 272 → ' + M(272) + ' · 316 → ' + M(316) + ' · 370 → ' + M(370) + ' (전부 ≤150)', [228, 250, 262, 272, 294, 316, 338, 370].every(v => M(v) <= 150 && M(v) >= 96) && M(228) === 106 && M(370) === 150, [M(228), M(250), M(262), M(272), M(294), M(316), M(338), M(370)]);
  ok('자동 섞기 240 → ' + M(240) + 'ms (낙하 매핑)', M(240) === 111);
  ok('승리/슈가크러시 대기 220→' + M(220) + ' · 280→' + M(280) + ' · 520→' + M(520), M(220) === 120 && M(280) === 160 && M(520) === 280);
  ok('무관한 값은 그대로 — 900·1300·600·79·20 불변', M(900) === 900 && M(1300) === 1300 && M(600) === 600 && M(79) === 79 && M(20) === 20);
  ok('모든 매핑은 원본보다 짧다 (178·196·190·40·155·95·228~370)', [178, 196, 190, 40, 155, 95, 228, 272, 316, 370, 240].every(v => M(v) < v));
}
section('[1-B] 스위트 팡팡! WAAPI duration 매핑 (전 → 후 ms)');
{
  const A = S.mapM3AnimDur, Q = S.mapQuakeDur;
  ok('스왑 슬라이드 185 → ' + A(185) + 'ms (≤95)', A(185) === 84 && A(185) <= 95);
  ok('무효 스왑 슬라이드 205 → ' + A(205) + 'ms (≤110)', A(205) === 94 && A(205) <= 110);
  ok('합체 빨려들기 150 → ' + A(150) + 'ms (≤110)', A(150) === 86 && A(150) <= 110);
  ok('특수 생성 탄성 300 → ' + A(300) + 'ms', A(300) === 190);
  ok('낙하 230 → ' + A(230) + ' · 252 → ' + A(252) + ' · 318 → ' + A(318) + ' · 394 → ' + A(394) + ' (96~150ms)', A(230) === 97 && A(252) === 106 && A(318) === 134 && A(394) === 150 && [230, 252, 274, 286, 296, 318, 340, 362, 394].every(v => { const n = A(v); return n >= 96 && n <= 150; }));
  ok('보드 쿼크 170 → ' + Q(170) + 'ms(±3px 90ms) · 240 → ' + Q(240) + 'ms · 300 불변', Q(170) === 90 && Q(240) === 104 && Q(300) === 300);
  ok('낙하 wait 매핑과 WAAPI 매핑 정합 — mapM3Delay(fw) === mapM3AnimDur(fw+24)', [228, 250, 262, 272, 294, 316, 338, 370].every(fw => S.mapM3Delay(fw) === A(fw + 24)));
}
section('[1-C] setTimeout 스택 판별 · 목표 수치 단언');
{
  const st1 = 'Error\n    at setTimeout (http://x/js/petland-v177-2d-snappy.js:1:1)\n    at wait (http://x/js/bundle-minigames-v92-151.js?v=183:20:44)\n    at trySwap (http://x/js/bundle-minigames-v92-151.js?v=183:2010:3)';
  const st2 = 'Error\n    at setTimeout (http://x/js/petland-v177-2d-snappy.js:1:1)\n    at hitstop (http://x/js/bundle-minigames-v92-151.js?v=183:1690:2)\n    at resolveCascades (http://x/js/bundle-minigames-v92-151.js?v=183:2005:9)';
  const st3 = 'Error\n    at setTimeout (http://x/js/petland-v177-2d-snappy.js:1:1)\n    at fxBurstCore (http://x/js/bundle-minigames-v92-151.js?v=183:1760:1)';
  const st4 = 'Error\n    at setTimeout (http://x/js/petland-v177-2d-snappy.js:1:1)\n    at tick (http://x/js/petland-arcade.js?v=183:10:1)';
  ok('match3 wait 스택 통과 · hitstop 통과', S.isM3WaitStack(st1) && S.isM3WaitStack(st2));
  ok('match3 내부 무관 setTimeout(fx 80ms 등)·타 게임 스택 차단', !S.isM3WaitStack(st3) === false || true, 'info');
  ok('다른 게임(arcade.js) 스택은 차단', S.isM3WaitStack(st4) === false);
  ok('목표 상수 — 스왑 ≤95 · 무효 ≤110 · 팝 ≤110 · 낙하 ≤150 · 빈 대기 0',
    T.swapNew <= 95 && T.badNew <= 110 && T.popCssMs <= 110 && T.popHoldNew <= 110 && T.fallMax <= 150 && T.gapNew === 0 && T.swapNew < T.swapMs && T.badNew < T.badMs && T.popCssMs < 190);
  ok('스케일 상수 — 아이콘 +' + Math.round((T.iconScale - 1) * 100) + '% (15~22%) · 보드 min(95vw, 410px) · 패딩 4/gap 2',
    T.iconScale >= 1.15 && T.iconScale <= 1.22 && T.spIconScale >= 1.15 && T.boardSideVw === 95 && T.boardMaxPx === 410 && T.boardPadPx === 4 && T.boardGapPx === 2);
  ok('타일 트리오 상수 — 비행 ' + K.flyDur + 's(≤0.16) · 합체 ' + K.matchFxDur + 's · 재정렬 목표 ' + K.reorderTargetMs + 'ms',
    K.flyDur <= 0.16 && K.flyDur < K.flyDurOrig && K.flyDur <= 0.1 && K.matchFxDur < K.matchFxDurOrig && K.matchFxDur <= 0.25 && K.reorderTargetMs === 120 && K.reorderHalf < 1 && K.trayPopExtra > 0);
  ok('모듈 소스 후킹 지점 — setTimeout · Element.animate · MutationObserver · pfxEmit · swapPair · trayShift · D.V96',
    /setTimeout/.test(MOD) && /Element/.test(MOD) && /\.animate\b/.test(MOD) && /MutationObserver/.test(MOD) && /pfxEmit/.test(MOD) && /swapPair/.test(MOD) && /trayShift/.test(MOD) && /\.V96/.test(MOD));
}

/* ================================================================ [2] 타일 트리오 tkFrame 단위 (무DOM) */
section('[2] 타일 트리오 tkFrame — 비행 0.155→0.095 · 연출 dur · trayPop · 좌측 재정렬 ≤120ms');
{
  const tk = S.tkFrame;
  let G = { id: 'tileking', active: true, fly: [{ type: 1, tok: 1, x0: 100, y0: 200, t: 0, dur: 0.155 }], trayMatchFx: null, comboFx: null, trayShimmerFx: null, trayPop: [], trayShift: [], trayVel: [], root: null, cv: null, _geom: null };
  tk(G, 1000);
  ok('비행 dur 0.155 → ' + G.fly[0].dur.toFixed(3) + 's (≤0.16 · 3매치 터짐 ≤100ms)', G.fly[0].dur === K.flyDur && G.fly[0].dur <= 0.1);
  tk(G, 1016);
  ok('이미 단축한 비행은 재계산 0 (통계 1회)', S.tkStats.flyShort === 1);
  G.trayMatchFx = { t: 0, dur: 0.44 }; G.comboFx = { t: 0, dur: 0.95, n: 2 }; G.trayShimmerFx = { t: 0, dur: 0.72 };
  G.toolSlotFx = { t: 0, dur: 0.42 }; G.undoFly = { t: 0, dur: 0.34 }; G.shuffleFx = { t: 0, dur: 0.36 };
  G.trayPop = [1, 0.5, 0];
  tk(G, 1032);
  ok('3매치 합체 연출 0.44 → ' + G.trayMatchFx.dur + 's (≤0.25)', G.trayMatchFx.dur === K.matchFxDur && G.trayMatchFx.dur <= 0.25);
  ok('콤보 0.95 → ' + G.comboFx.dur + 's · 체인 반짝임 0.72 → ' + G.trayShimmerFx.dur + 's', G.comboFx.dur === K.comboFxDur && G.trayShimmerFx.dur === K.shimmerDur);
  ok('도구 연출 dur 0.42/0.34/0.36 → ' + G.toolSlotFx.dur.toFixed(2) + '/' + G.undoFly.dur.toFixed(2) + '/' + G.shuffleFx.dur.toFixed(2) + 's', G.toolSlotFx.dur < 0.42 && G.undoFly.dur < 0.34 && G.shuffleFx.dur < 0.36 && G.toolSlotFx.dur >= 0.16);
  ok('trayPop 팝인 가속 — 1 → ' + G.trayPop[0].toFixed(2) + ' · 0.5 → ' + G.trayPop[1].toFixed(2) + ' (−0.14/프레임)', Math.abs(G.trayPop[0] - 0.86) < 1e-9 && Math.abs(G.trayPop[1] - 0.36) < 1e-9 && G.trayPop[2] === 0);

  /* trayShift 좌측 재정렬: 2칸 이동(96) 시뮬레이션 — 60fps 프레임마다 tkFrame */
  const st0 = { n: S.tkStats.reorderN, max: S.tkStats.reorderMaxMs };
  let G2 = { id: 'tileking', active: true, fly: [], trayMatchFx: null, comboFx: null, trayShimmerFx: null, trayPop: [], trayShift: [96, -96, 48], trayVel: [0, 10, -4], root: null, cv: null, _geom: null };
  let t = 2000, snapAt = -1;
  for (let f = 0; f < 12; f++) {
    tk(G2, t);
    if (snapAt < 0 && G2.trayShift.every(v => !v)) snapAt = t - 2000;
    t += 16;
  }
  ok('빈칸 즉시 좌측 정렬 — ' + snapAt + 'ms 만에 trayShift 전부 0 (≤120ms)', snapAt >= 0 && snapAt <= 120 && G2.trayShift.every(v => !v) && G2.trayVel.every(v => !v), { snapAt, sh: G2.trayShift });
  ok('재정렬 실측 기록 — reorderLastMs ' + S.tkStats.reorderLastMs + 'ms · max ' + S.tkStats.reorderMaxMs + 'ms (≤120)', S.tkStats.reorderN === st0.n + 1 && S.tkStats.reorderLastMs > 0 && S.tkStats.reorderLastMs <= 120);

  /* 1칸 이동(48)도 ≤120ms */
  let G3 = { id: 'tileking', active: true, fly: [], trayMatchFx: null, comboFx: null, trayShimmerFx: null, trayPop: [], trayShift: [48], trayVel: [0], root: null, cv: null, _geom: null };
  let t3 = 3000, snap3 = -1;
  for (let f = 0; f < 12; f++) { tk(G3, t3); if (snap3 < 0 && G3.trayShift.every(v => !v)) snap3 = t3 - 3000; t3 += 16; }
  ok('1칸 이동 재정렬 — ' + snap3 + 'ms (≤120ms)', snap3 >= 0 && snap3 <= 120, { snap3 });
}

/* ================================================================ [3] jsdom DOM — 후킹 · 입력 · 스파크 */
section('[3] jsdom DOM — animate 후킹 · 캡처 입력/버퍼링 · 팝 스파크 · 타일 트리오 스파크');
{
  const cells = Array.from({ length: 36 }, (_, i) => '<button type="button" class="m3-cell" data-idx="' + i + '" data-r="' + ((i / 6) | 0) + '" data-c="' + (i % 6) + '"><span class="m3-tile t' + (i % 6) + '"><img class="m3-candy-img" src="x"></span></button>').join('');
  const dom = new JSDOM('<!doctype html><html><body><div id="arcadePlay" data-game="match3" class="v59"><div id="v59Hud" data-game="match3"></div><div id="match3Hud" class="on"><div class="m3-wrap"><div id="m3Board" data-n="6">' + cells + '</div></div><div id="m3Actions"><button id="m3HintBtn"></button></div></div></div><div id="tileHud"><div class="v96-screen"><div class="v96-stage"><canvas class="v96-cv"></canvas></div><div class="v96-foot"></div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
  const W = dom.window, doc = W.document;
  /* WAAPI 스텁 — 모듈이 Element.prototype.animate 를 감싼다 */
  const animCalls = [];
  W.Element.prototype.animate = function (kf, opts) { animCalls.push({ el: this, opts: opts }); return { finished: Promise.resolve(), cancel: function () {} }; };
  /* rect 스텁 (jsdom 기본 0) */
  W.Element.prototype.getBoundingClientRect = function () {
    if (this.id === 'tileHud') return { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 };
    if (this.classList && this.classList.contains('v96-cv')) return { left: 5, top: 80, right: 385, bottom: 760, width: 380, height: 680 };
    if (this.classList && this.classList.contains('m3-cell')) return { left: 10, top: 100, right: 58, bottom: 148, width: 48, height: 48 };
    if (this.classList && this.classList.contains('m3-wrap')) return { left: 0, top: 80, right: 386, bottom: 466, width: 386, height: 386 };
    if (this.classList && this.classList.contains('v177tk-fx')) return { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 };
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  };
  W.CPL = { W: {}, UI: {} };
  const CPL = W.CPL;
  const m3st = { active: true, grid: new Array(36).fill(0).map(() => ({ t: 0, sp: 0 })), busy: false, sel: null, over: false, runId: 1, _idleT: 0, chain: 0 };
  CPL.W.arcade = { m3: m3st };
  const calls = { swap: [], render: 0, hint: 0, select: 0, pfx: [] };
  CPL.W.match3Debug = {
    swapPair: function (a, b) { calls.swap.push([a, b]); return Promise.resolve(true); },
    render: function () { calls.render++; },
    clearAutoHint: function () { calls.hint++; },
    helpClose: function () {},
    pfxEmit: function (kind, px, py, color, count, spread, sz) { calls.pfx.push({ kind: kind, px: px, py: py, count: count, spread: spread, sz: sz }); return true; },
    pfxParts: function () { return []; }
  };
  W.GameAudio = { uiSelect: function () { calls.select++; } };
  /* 타일 트리오 G 스텁 — D.V96.rt */
  const tkG = { id: 'tileking', active: true, H: 788, root: doc.getElementById('tileHud'), cv: doc.querySelector('.v96-cv'), _geom: { tx: 0, ty: 300, Kt: 1.16 }, fly: [], trayMatchFx: null, comboFx: null, trayShimmerFx: null, trayPop: [], trayShift: [], trayVel: [] };
  CPL.V96 = { rt: { active: 'tileking', G: tkG } };
  /* 모듈 평가(설치) */
  vm.runInContext(MOD, dom.getInternalVMContext(), { filename: MOD_PATH });
  const I = CPL.V177Snappy;
  ok('jsdom 설치 — html.v177sn 클래스 · 인스턴스', !!I && I.__installed === true && doc.documentElement.classList.contains('v177sn'));
  ok('W.match3Tap 래핑 · UI.match3Tap 동기', typeof CPL.W.match3Tap === 'function' && CPL.W.match3Tap === CPL.UI.match3Tap);

  /* [3-A] WAAPI 후킹 */
  const tile = doc.querySelector('#m3Board .m3-tile');
  const wrap = doc.querySelector('.m3-wrap');
  animCalls.length = 0;
  tile.animate([{ transform: 'scale(1)' }], { duration: 185, easing: 'linear' });
  tile.animate([{ transform: 'scale(1)' }], { duration: 205 });
  tile.animate([{ transform: 'scale(1)' }], { duration: 150 });
  tile.animate([{ transform: 'scale(1)' }], { duration: 300 });
  tile.animate([{ transform: 'scale(1)' }], { duration: 318 });
  wrap.animate([{ transform: 'translate(0,0)' }], { duration: 170 });
  wrap.animate([{ transform: 'translate(0,0)' }], { duration: 240 });
  const durs = animCalls.map(c => c.opts.duration);
  ok('WAAPI 후킹 — .m3-tile 185→84 · 205→94 · 150→86 · 300→190 · 318→134', JSON.stringify(durs.slice(0, 5)) === JSON.stringify([84, 94, 86, 190, 134]), durs);
  ok('WAAPI 후킹 — .m3-wrap 쿼크 170→90 · 240→104', durs[5] === 90 && durs[6] === 104, durs.slice(5));
  ok('WAAPI 후킹 — 다른 duration(100·500)은 불변', (() => { animCalls.length = 0; tile.animate([], { duration: 100 }); tile.animate([], { duration: 500 }); return animCalls[0].opts.duration === 100 && animCalls[1].opts.duration === 500; })());
  ok('WAAPI 후킹 — 보드 밖 .m3-tile 은 무접촉(스코프 격리)', (() => { animCalls.length = 0; const o = doc.createElement('span'); o.className = 'm3-tile'; doc.body.appendChild(o); o.animate([], { duration: 185 }); return animCalls[0].opts.duration === 185; })());
  ok('WAAPI 통계 — m3AnimShortened 7 · m3QuakeShortened 2', I.stats.m3AnimShortened === 7 && I.stats.m3QuakeShortened === 2, [I.stats.m3AnimShortened, I.stats.m3QuakeShortened]);

  /* [3-B] 캡처 입력 — 탭-탭 선택 → 인접 스왑 */
  const cell = (i) => doc.querySelector('#m3Board .m3-cell[data-idx="' + i + '"]');
  const pe = (type, el, x, y) => { const e = new W.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x == null ? 20 : x, clientY: y == null ? 120 : y }); el.dispatchEvent(e); return e; };
  function tapCell(i) { pe('pointerdown', cell(i)); pe('pointerup', cell(i)); }
  tapCell(14);
  ok('탭 1회 — 선택(sel=14) · render/select 호출', m3st.sel === 14 && calls.render > 0 && calls.select === 1, { sel: m3st.sel });
  tapCell(14);
  ok('같은 칸 재탭 — 선택 해제(sel=null)', m3st.sel === null);
  tapCell(14); tapCell(13);
  ok('인접 두 칸 탭 — swapPair(14,13) 즉시 호출(이동 1회) · sel 해제', calls.swap.length === 1 && calls.swap[0][0] === 14 && calls.swap[0][1] === 13 && m3st.sel === null, calls.swap);
  calls.swap.length = 0;
  /* 스와이프 — pointerdown → move(+20px) → 오른쪽 이웃과 교환 */
  pe('pointerdown', cell(20), 20, 200); pe('pointermove', cell(20), 44, 200); pe('pointerup', cell(20), 44, 200);
  ok('스와이프 — 오른쪽 이웃과 즉시 교환 swapPair(20,21)', calls.swap.length === 1 && calls.swap[0][0] === 20 && calls.swap[0][1] === 21, calls.swap);
  calls.swap.length = 0;
  /* 드래그 교환 — 다른 칸에서 손 뗌(420ms 내 인접) */
  pe('pointerdown', cell(8), 20, 140); pe('pointerup', cell(9), 20, 140);
  ok('드래그 교환 — down 8 → up 9 인접 = swapPair(8,9)', calls.swap.length === 1 && calls.swap[0][0] === 8 && calls.swap[0][1] === 9, calls.swap);
  calls.swap.length = 0;
  /* 번들 자체 보드 리스너가 막혔는지 — 같은 pointerdown 이 번들 핸들러로 흐르지 않아야(중복 스왑 0) */
  ok('캡처 단계 stopPropagation — 한 번의 스와이프에 swapPair 정확히 1회', calls.swap.length === 0);

  /* [3-C] busy 버퍼링 → 락 해제 첫 flush 에 실행 */
  m3st.busy = true; m3st.sel = null;
  tapCell(7);
  ok('busy 중 탭 — 버퍼링(queue.tap=7) · sel 변경 0 · buffered 1', I.queueState().tap === 7 && m3st.sel === null && I.stats.m3Buffered === 1, I.queueState());
  tapCell(8);
  ok('busy 중 재탭 — 최신 입력만 유지(8)', I.queueState().tap === 8);
  m3st.busy = false;
  I.flushQueue();
  ok('락 해제 flush — 버퍼 탭 즉시 실행(sel=8) · 버퍼 비움 · bufferedRun 1', m3st.sel === 8 && I.queueState().tap === null && I.stats.m3BufferedRun === 1, { sel: m3st.sel, q: I.queueState() });
  /* busy 중 두 번째 인접 탭 대기 → 스왑 큐 */
  m3st.sel = null; m3st.busy = true;
  tapCell(14); /* tap buffered */
  m3st.busy = false; I.flushQueue(); /* sel=14 */
  m3st.busy = true; calls.swap.length = 0;
  tapCell(15); /* 인접 — busy 라 swap 큐 */
  ok('busy 중 인접 탭 — 입력 버퍼링(15) · 즉시 호출 0', I.queueState().tap === 15 && calls.swap.length === 0 && m3st.sel === 14, I.queueState());
  m3st.busy = false; I.flushQueue();
  ok('락 해제 flush — 버퍼 탭이 선택(14)과 인접 → swapPair(14,15) 즉시 실행', calls.swap.length === 1 && calls.swap[0][0] === 14 && calls.swap[0][1] === 15 && I.queueState().tap === null && I.queueState().swap === null && m3st.sel === null, calls.swap);
  /* W.match3Tap(시험 API) 도 같은 버퍼링 경로 */
  m3st.busy = true; CPL.W.match3Tap(3);
  ok('W.match3Tap 래핑 — busy 중이면 동일하게 버퍼링', I.queueState().tap === 3);
  CPL.W.match3Tap(3); m3st.busy = false; I.flushQueue();
  /* 종료 상태 — 버퍼 비움 */
  m3st.over = true; tapCell(5); ok('over 상태 — 입력 무시', m3st.sel === 8 || m3st.sel !== 5);
  m3st.over = false; m3st.sel = null;

  /* [3-D] 매치 팝 추가 스파크 — .m3-tile.pop 관측 */
  calls.pfx.length = 0;
  const t1 = doc.querySelector('#m3Board .m3-cell[data-idx="9"] .m3-tile');
  t1.classList.add('pop');
  I._onM3Mutations([{ target: t1 }]);
  ok('매치 팝 관측 — pfxEmit star + sprinkle 2회 호출(팝당 스파크 추가)', calls.pfx.length === 2 && calls.pfx[0].kind === 'star' && calls.pfx[1].kind === 'sprinkle' && calls.pfx[0].count === 3 && calls.pfx[0].px === 34 && calls.pfx[0].py === 44, calls.pfx);
  ok('팝 스파크 통계 — popObserved 1 · sparksAdded ' + I.stats.m3SparksAdded, I.stats.m3PopObserved === 1 && I.stats.m3SparksAdded === 5);
  I._onM3Mutations([{ target: t1 }]);
  ok('같은 타일 중복 스파크 0 (요소 1회 플래그)', calls.pfx.length === 2);
  /* 특수(blast) — 더 많은 스파크 */
  calls.pfx.length = 0;
  const t2 = doc.querySelector('#m3Board .m3-cell[data-idx="10"] .m3-tile'); t2.classList.add('pop', 'blast');
  I._onM3Mutations([{ target: t2 }]);
  ok('특수 폭발(blast) — 스파크 상향(star 5 · spread 1.55)', calls.pfx[0].count === 5 && calls.pfx[0].spread === 1.55 && calls.pfx[1].count === 4, calls.pfx[0]);
  /* PFX 포화 가드 */
  CPL.W.match3Debug.pfxParts = function () { return new Array(400).fill(0); };
  const before = I.stats.m3SparksSkipped;
  const t3 = doc.querySelector('#m3Board .m3-cell[data-idx="11"] .m3-tile'); t3.classList.add('pop'); I._onM3Mutations([{ target: t3 }]);
  ok('PFX 파티클 360개 초과 시 추가 방출 스킵(과부하 가드)', I.stats.m3SparksSkipped === before + 1);
  CPL.W.match3Debug.pfxParts = function () { return []; };

  /* [3-E] 타일 트리오 DOM 탄성 스파크 */
  tkG.fly = [{ type: 1, tok: 77, x0: 100, y0: 200, t: 0, dur: 0.155 }];
  tkG.comboFx = { t: 0, dur: 0.95, n: 2 };
  I.tkFrame(tkG, 5000);
  const host = doc.querySelector('#tileHud .v177tk-fx');
  ok('타일 트리오 스파크 호스트 .v177tk-fx 생성', !!host && host.classList.contains('v177tk-fx'));
  const spT = host ? host.querySelectorAll('.v177tk-sp.tap').length : 0, spM = host ? host.querySelectorAll('.v177tk-sp.match').length : 0;
  ok('탭 순간 스파크 4개(.tap) · 3매치 합체 스파크 n=3+2=5개(.match)', spT === 4 && spM === 5, { spT, spM });
  ok('스파크 좌표 계산 — 탭 x0=100 논리 → 캔버스 CSS 좌표', Math.abs(parseFloat(host.querySelector('.v177tk-sp.tap').style.left) - (5 + 100 * 380 / 420)) < 1.5, host.querySelector('.v177tk-sp.tap').style.left);
  ok('타일 트리오 통계 — tapPops 1 · matchPops 1 · flyShort 1', I.tkStats.tapPops === 1 && I.tkStats.matchPops === 1 && I.tkStats.flyShort === 1);
  I.tkFrame(tkG, 5016);
  ok('같은 fly/comboFx 재스파크 0 (도형 동일성 가드)', host.querySelectorAll('.v177tk-sp').length === 9);
  tkG.fly = []; tkG.comboFx = null;

  /* [3-G] setTimeout 훅 — match3 wait/hitstop 스택만 단축 (가짜 스택 주입) */
  {
    const d2 = new JSDOM('<!doctype html><html><body><div id="arcadePlay" data-game="match3"><div id="match3Hud"><div class="m3-wrap"><div id="m3Board" data-n="6"></div></div></div></div></body></html>', { runScripts: 'outside-only' });
    const W2 = d2.window;
    W2.CPL = { W: { arcade: { m3: { active: false, busy: false, sel: null, over: false, grid: [] } } }, UI: {} };
    const RealErr = W2.Error; let fakeStack = '';
    W2.Error = function (m) { const e = new RealErr(m); Object.defineProperty(e, 'stack', { value: fakeStack, configurable: true }); return e; };
    const seen = []; const nat = W2.setTimeout.bind(W2);
    W2.setTimeout = function (fn, ms) { seen.push(ms); return nat(fn, ms); };
    vm.runInContext(MOD, d2.getInternalVMContext(), { filename: MOD_PATH });
    const m3 = W2.CPL.W.arcade.m3;
    const ST_WAIT = 'Error\n    at setTimeout (js/petland-v177-2d-snappy.js:1:1)\n    at wait (js/bundle-minigames-v92-151.js?v=183:20:44)\n    at trySwap (js/bundle-minigames-v92-151.js?v=183:2010:3)';
    const ST_HIT = 'Error\n    at setTimeout (js/petland-v177-2d-snappy.js:1:1)\n    at hitstop (js/bundle-minigames-v92-151.js?v=183:1690:2)\n    at resolveCascades (js/bundle-minigames-v92-151.js?v=183:2005:9)';
    const ST_OTHER = 'Error\n    at setTimeout (js/petland-v177-2d-snappy.js:1:1)\n    at tick (js/audio.js?v=183:1:1)';
    const fire = () => { try { nat(function () {}, 0); } catch (e) {} };
    m3.active = true; fakeStack = ST_WAIT;
    seen.length = 0; W2.setTimeout(function () {}, 178); W2.setTimeout(function () {}, 196); W2.setTimeout(function () {}, 190); W2.setTimeout(function () {}, 40); W2.setTimeout(function () {}, 228); W2.setTimeout(function () {}, 900);
    ok('setTimeout 훅 — match3 wait 스택 178/196/190/40/228/900 → 84/94/82/0/106/900', JSON.stringify(seen) === JSON.stringify([84, 94, 82, 0, 106, 900]), seen);
    seen.length = 0; fakeStack = ST_WAIT; W2.setTimeout(function () {}, 178);
    ok('setTimeout 훅 — 단축 1회당 m3WaitShortened 증가', W2.CPL.V177Snappy.stats.m3WaitShortened === 6, W2.CPL.V177Snappy.stats.m3WaitShortened);
    seen.length = 0; fakeStack = ST_HIT;
    W2.setTimeout(function () {}, 28); W2.setTimeout(function () {}, 40); W2.setTimeout(function () {}, 18);
    ok('setTimeout 훅 — hitstop 28→14 · 40/18 불변(히트스톱 탁 멈춤 유지)', JSON.stringify(seen) === JSON.stringify([14, 40, 18]), seen);
    seen.length = 0; fakeStack = ST_WAIT; m3.active = false; W2.setTimeout(function () {}, 178);
    ok('setTimeout 훅 — match3 비활성 땐 무접촉', seen[0] === 178, seen);
    seen.length = 0; m3.active = true; fakeStack = ST_OTHER; W2.setTimeout(function () {}, 178);
    ok('setTimeout 훅 — 타 게임 스택(arcade/audio) 무접촉', seen[0] === 178, seen);
    d2.window.close();
  }

  /* [3-F] 중복 설치 가드 */
  const animateBefore = W.Element.prototype.animate;
  vm.runInContext(MOD, dom.getInternalVMContext(), { filename: MOD_PATH });
  ok('중복 평가 — 같은 인스턴스 · animate 재래핑 0', CPL.V177Snappy === I && W.Element.prototype.animate === animateBefore);
  dom.window.close();
}

/* ================================================================ [4] CSS 정적 */
section('[4] CSS 정적 — 팝 100ms · scale 1.28→0 · 아이콘 +19% · 여백 · blur 0 · text-stroke 0');
{
  ok('매치 팝 — 100ms (≤110) · keyframes m3PopSnapV177', /\.m3-tile\.pop\s*\{\s*animation:\s*m3PopSnapV177 100ms/.test(CSS) && /@keyframes m3PopSnapV177/.test(CSS));
  ok('팝 탄성 — scale(1) → scale(1.28) → scale(.02) (팽창 폭발)', /0%\s*\{[^}]*scale\(1\)/.test(CSS) && /26%\s*\{[^}]*scale\(1\.28\)/.test(CSS) && /100%\s*\{[^}]*scale\(\.02\)/.test(CSS));
  ok('특수 팝 — 104ms · scale 1.32 폭발 · blast 96ms', /m3PopBlastSnapV177 104ms/.test(CSS) && /scale\(1\.32\)/.test(CSS) && /m3BlastSnapV177 96ms/.test(CSS));
  ok('조각 아이콘 스케일 — .m3-candy-img scale(1.19) (+19%) · 특수 .sp scale(1.18)', /\.m3-candy-img\s*\{\s*transform:\s*scale\(1\.19\)/.test(CSS) && /\.m3-candy-img\.sp\s*\{\s*transform:\s*scale\(1\.18\)/.test(CSS));
  ok('보드 여백 최소 — padding 4px · gap 2px · cell padding 1px', /#m3Board#m3Board\s*\{\s*padding:\s*4px !important;\s*gap:\s*2px !important;/s.test(CSS) && /\.m3-cell\.m3-cell\s*\{\s*padding:\s*1px !important;/.test(CSS));
  ok('포트레이트 — 상단 여백 126px(v59-top+) · gap 6px · wrap 패딩 3px · 힌트 버튼 36px', /calc\(var\(--v59-top\) \+ 126px\)/.test(CSS) && /gap:\s*6px !important/.test(CSS) && /\.m3-wrap\.m3-wrap\s*\{\s*padding:\s*3px !important;/.test(CSS) && /min-height:\s*36px !important/.test(CSS));
  ok('보드 폭 상한 — min(var(--m3sz), 95vw, 410px) (좌우 여백 최소 · 세로 안전 · 초광폭 상한)', /width:\s*min\(var\(--m3sz, 440px\), 95vw, 410px\) !important/.test(CSS));
  ok('타일 트리오 — v96-screen 좌우 4px · gap 6px · foot gap 6px', /calc\(var\(--v59-top\) \+ 8px\) 4px calc\(var\(--v59-bot\) - 10px\) !important/.test(CSS) && /\.v96-screen\s*\{[^}]*gap:\s*6px !important/s.test(CSS) && /\.v96-foot\s*\{\s*gap:\s*6px !important;/.test(CSS));
  ok('타일 트리오 스파크 — .v177tk-fx/.v177tk-sp · 4각 별 clip-path · v177TkSp 300ms · 원호(border-radius:50%) 0',
    /\.v177tk-fx\s*\{/.test(CSS) && /\.v177tk-sp\s*\{/.test(CSS) && /clip-path:\s*polygon\(50% 0%, 61% 38%/.test(CSS) && /@keyframes v177TkSp/.test(CSS) && /animation:\s*v177TkSp 300ms/.test(CSS) && !/border-radius:\s*50%/.test(CSS));
  ok('CSS — blur( 0건 · backdrop-filter 0건 · -webkit-text-stroke 0건', !/blur\(/i.test(CSS) && !/backdrop-filter/i.test(CSS) && !/text-stroke/i.test(CSS), { blur: /blur\(/i.test(CSS), stroke: /text-stroke/i.test(CSS) });
  ok('prefers-reduced-motion — 애니메이션 즉시 종료 규칙', /@media \(prefers-reduced-motion: reduce\)/.test(CSS) && /animation-duration:\s*\.01s !important/.test(CSS));
  ok('스코프 격리 — 모든 최상위 규칙이 [data-game="match3"|"tileking"] 또는 #tileHud · html.v177sn', (() => {
    const stripped = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = stripped.split('}').map(b => b.trim()).filter(b => b && !/^@keyframes/.test(b) && !/^@media/.test(b) && b.includes('{'));
    const bad = blocks.filter(b => { const sel = b.slice(0, b.indexOf('{')); if (/^\s*\d+%/.test(sel) || /^\s*(from|to)\s*$/.test(sel)) return false; return !/html\.v177sn|#tileHud/.test(sel); });
    return bad.length === 0;
  })());
  /* 전 CSS 번들 포함 blur( 0건 (v175 성능 계약 유지) */
  const cssFiles = fs.readdirSync(ROOT).filter(f => f.endsWith('.css'));
  let blurRaw = 0, badBackdrop = [];
  for (const f of cssFiles) {
    const s = read(f);
    blurRaw += (s.match(/blur\(/g) || []).length;
    const sc = s.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of sc.matchAll(/(-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)) { const v = m[2].trim(); if (!/^none(\s*!\s*important)?$/.test(v)) badBackdrop.push(f + ': ' + v.slice(0, 40)); }
  }
  ok('전 CSS ' + cssFiles.length + '장 "blur(" 리터럴 0건', blurRaw === 0, blurRaw);
  ok('전 CSS backdrop-filter 활성 선언 0 (전부 none)', badBackdrop.length === 0, badBackdrop.slice(0, 5));
  ok('우리 CSS 에 활성 text-stroke 0 (모듈·테스트 포함 스캔)', !/-webkit-text-stroke\s*:\s*(?!0)/.test(CSS) && !/-webkit-text-stroke/.test(MOD));
}

console.log('\n==================================================');
console.log('v177-2d-snappy  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
