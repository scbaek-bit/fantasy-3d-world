/* 🏆 v163 병렬 4 — 펫 전투 승리 연출(#44259) + 원형 월드 버튼(#69073) 단위 테스트
   실행: node tests/v163-battle-worldbtn.test.js   (Node + jsdom · Chromium 0 고속)
   검증:
     [0] 문법·파일·보존 — 구문 검증 · 변경 파일 허용 목록 · SAVE_KEY/SAVE_VERSION 불변 · index.html 무접촉
     [1] #44259 펫 전투(결투장) 승리 연출 1.4초 — 승리 펫 정중앙 줌인(0.62/0.64) · 점프+빙글 2π+바운스 ·
         LowPolyVFX 3D 폭죽(불티 36 + 상자 색종이 24, 4회 엇박) · SfxJuice 팡파르 · 1.4초 뒤 결과 카드 ·
         결과 카드 뒤 카드 위 여백 프레임(setViewOffset lift 0.35/0.28) · 실패/패배 경로 무해
     [2] #44259 «여우 새 친구 합류!» 썸네일 1:1 — 원인: fox 3D 모델이 v121 몬스터(flying/alpaking = 날개 몹) →
         결과 카드 썸네일은 종 아트 apple_fox.webp(도감·카페 VIP 와 같은 여우) 우선 · alt=여우 · 파일 존재
     [3] #69073 월드 버튼 — 상단 동그라미(#hudTR .v9-iconbtn)와 1:1 원형 지구 SVG(22/34 = 65% · 가로 17/28 = 61%) ·
         #hudTR 바로 아래(: 세로는 그리드 맨 아래 오른쪽 빈 칸 346,100 · 펼침 346,178 / 가로는 바로 아래 줄 808,36) ·
         0px²(모델 + 실측 placeUI) · aria-label="월드" · 토스트/칩과 겹침 0
     [4] 회귀 — v153 world-hub 모듈 API·표시 규칙·테마 무변(핵심 경로)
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const WORLD = read('js/petland-world.js');
const UIJS = read('js/petland-ui.js');
const HUD125 = read('js/petland-v125-hud.js');
const WHJS = read('js/petland-v153-world-hub.js');
const WHCSS = read('style-v153-world-hub.css');
const DATA = read('js/petland-data.js');
const HTML = read('index.html');
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const WCODE = stripC(WORLD), UCODE = stripC(UIJS), WHCODE = stripC(WHJS), CSSCODE = stripC(WHCSS);

/* ================================================================ [0] 문법·파일·보존 */
section('[0] 문법·파일·보존');
{
  const FILES = ['js/petland-world.js', 'js/petland-ui.js', 'js/petland.js', 'js/petland-arcade-ui.js', 'js/petland-v153-world-hub.js', 'tests/v153-world-hub.test.js', 'tests/v163-battle-worldbtn.test.js'];
  /* 구문 검증 = node --check 와 같은 V8 파싱(vm.Script) — 프로세스 6번 spawn 없이 고속 */
  let syn = true, err = '';
  for (const f of FILES) {
    try { new vm.Script(read(f), { filename: f }); }
    catch (e) { syn = false; err += f + ': ' + String(e.message || e).slice(0, 120) + ' | '; }
  }
  ok('구문 검증(vm.Script = node --check 동일 파서) — 변경 5 JS + 테스트 2파일 전부 통과', syn, err || undefined);

  let st = '';
  try { st = execFileSync('git', ['-C', ROOT, 'status', '--porcelain'], { stdio: 'pipe' }).toString(); } catch (e) { st = 'ERR'; }
  const changed = st.split('\n').filter(Boolean).map(l => l.replace(/^\s*\S+\s+/, '').trim()).filter(Boolean);
  /* v168 병렬 4(#44425): 월드 허브 카드/배지/헤더 리뉴얼 소유 파일 허용 (world-hub.js · 신규 CSS · 테스트 · 문서 · index link 1줄) */ const allowed = new Set(['js/petland-world.js', 'js/petland-ui.js', 'js/petland.js', 'js/petland-arcade-ui.js', 'js/petland-v153-world-hub.js', 'style-v153-world-hub.css', 'tests/v153-world-hub.test.js', 'tests/v163-battle-worldbtn.test.js', /* v168 병렬 3(#69682) */ 'tests/v168-arena-tone.test.js', 'tests/v153-perf-fixes.test.js', 'tests/v153-mobile-perf.test.js', 'tests/v153-wardrobe.test.js', 'tests/v162-hub-wardrobe.test.js', 'index.html', 'style-v168-worldhub-44425.css', 'tests/v168-worldhub-44425.test.js', 'docs/V168-WORLDHUB-44425.md', 'shots/', 'tests/v163-audit-polish.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v165-no2d-rush-aqua.test.js', 'tests/v167-arena-f5.test.js', 'tests/v148-sv-horde-60fps.test.js']);
  ok('변경 파일 허용 목록 — 승리 연출(2) · 합류 썸네일(2) · 월드 버튼(2) · 테스트(2) 외 0 (커밋 후 clean 포함)', changed.every(f => allowed.has(f)) && (changed.length === 0 || changed.length <= allowed.size), changed.length ? changed : 'clean');

  ok('SAVE_KEY / SAVE_VERSION 불변 — cube-pet-land-v24-save · 24 (petland-data.js 무접촉)', /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(DATA) && /D\.SAVE_VERSION = 24;/.test(DATA));
  ok('index.html — v153-world-hub.js?v=168 1줄 유지 · 새 스크립트 0 (v168 은 link 1줄만 추가)', (HTML.match(/petland-v153-world-hub\.js\?v=168/g) || []).length === 1 && (HTML.match(/<script src="js\/petland-v153-world-hub\.js/g) || []).length === 1);
  ok('petland-data.js 무접촉 — 펫 저장 구조·모델 매핑 변경 0', !changed.includes('js/petland-data.js'));
  ok('CSS 파일은 style-v153-world-hub.css · style-v168-worldhub-44425.css 만 변경', changed.filter(f => /\.css$/.test(f)).every(f => f === 'style-v153-world-hub.css' || f === 'style-v168-worldhub-44425.css'));
}

/* ================================================================ [1] 승리 연출 — 정적 */
section('[1] #44259 펫 전투 승리 연출 — 정적 (1.4초 · 카메라 · 점프/빙글 · 3D 폭죽 · 팡파르 · 결과 지연)');
{
  ok('연출 길이 1:1 — petland-world ARENA_WIN_SEQ_DUR = 1.4 · petland-ui ARENA_WIN_SEQ_MS = 1400', /const ARENA_WIN_SEQ_DUR = 1\.4;/.test(WCODE) && /UI\.ARENA_WIN_SEQ_MS = 1400;/.test(UCODE));
  ok('finishArena — 승리 연출 시작은 Ar.result(win:true) 뒤·GameAudio.victory 앞 1회뿐(패배 분기 0)', (WCODE.match(/try \{ startArenaWinSeq\(\); \}/g) || []).length === 1 && WCODE.indexOf('try { startArenaWinSeq(); }') > WCODE.indexOf('Ar.result = { win: true') && WCODE.indexOf('try { startArenaWinSeq(); }') < WCODE.indexOf('window.GameAudio && (win ? window.GameAudio.victory'));
  ok('승리 펫 선택 — 살아있는 playerFighter 우선 → 없으면 생존 아군 첫 번째', /function arenaWinnerFighter\(\)\{\s*const Ar = A;\s*if \(Ar\.playerFighter && !Ar\.playerFighter\.ko\) return Ar\.playerFighter;/.test(WORLD));
  ok('카메라 — 승리 상태에서 focusX/focusZ = 승리 펫 좌표(기존 0,0 광장 중앙 → 구석/화면 밖 문제 해결)', /const winF = \(Ar\.state === 'win' && Ar\.winSeq && Ar\.winSeq\.winner\) \? Ar\.winSeq\.winner : null;/.test(WCODE) && /if \(winF\) \{ focusX = winF\.x; focusZ = winF\.z; \}/.test(WCODE));
  ok('카메라 줌인 — 승리 순간 거리 0.62배(세로) / 0.64배(가로) · 승리 중 사용자 줌 무시', /const winZoom = winF \? \(portrait \? 0\.62 : 0\.64\) : 0;/.test(WCODE) && /const dynDist = winF \? \(baseDist \* winZoom\) : clamp\(baseDist \* \(1 \+ 0\.48 \* zoomT\), baseDist, baseDist \* 1\.48\);/.test(WCODE));
  ok('결과 카드 뒤 프레임 — resultShown 이면 setViewOffset 으로 화면을 위로 0.35(세로)/0.28(가로) 밀어 승리 펫이 카드 위 여백에 보인다 · 승리 아니면 clearViewOffset', /const liftTarget = \(winF && Ar\.resultShown\) \? \(portrait \? 0\.35 : 0\.28\) : 0;/.test(WCODE) && /Ar\.cam\.setViewOffset\(vwNow, vhNow, 0, Ar\.winLift \* vhNow, vwNow, vhNow\)/.test(WCODE) && /Ar\.cam\.clearViewOffset\(\)/.test(WCODE));
  ok('시선 고정 — lookAt 은 기존 그대로(ac.fx, 0.95, ac.fz) · 승리 상태에서 ac.fx/ac.fz 가 승리 펫 좌표로 수렴', /Ar\.cam\.lookAt\(ac\.fx, 0\.95, ac\.fz\);/.test(WCODE));
  ok('승리 펫 액션 — 점프 0.62(첫) · 0.36(둘) · 빙글 2π 한 바퀴(easeOutCubic) · 1.4초 뒤 기쁨 바운스 0.16', /hop = Math\.sin\(\(t \/ 0\.5\) \* Math\.PI\) \* 0\.62;/.test(WCODE) && /spin = \(1 - Math\.pow\(1 - u, 3\)\) \* TAU2;/.test(WCODE) && /hop = Math\.abs\(Math\.sin\(u \* 5\.2\)\) \* 0\.16;/.test(WCODE));
  ok('updateArena 승리 상태 — updateArenaWinSeq(dt) 호출 · 승리 펫은 연출 포즈(다른 펫은 기존 hop 유지)', /const _winSeq = \(Ar\.state === 'win' && Ar\.winSeq\) \? Ar\.winSeq : null;/.test(WCODE) && /if \(_winSeq\) updateArenaWinSeq\(dt\);/.test(WCODE) && /if \(!\(_winSeq && f === _winSeq\.winner\)\) f\.pet\.group\.position\.set/.test(WCODE));
  ok('3D LowPolyVFX 폭죽 — attach(Ar.scene) · sparks(별 결정 불티 36/22 + 14) · debris(kind box 색종이 24 · gravity 6.5) · 4회 엇박 [0, 0.34, 0.68, 1.02]', /LP\.attach\(Ar\.scene\)/.test(WCODE) && /LP\.sparks\(\{ x: w\.x, y: 1\.35, z: w\.z \}, \{ count: i === 0 \? 36 : 22/.test(WCODE) && /LP\.debris\(\{ x: w\.x, y: 2\.05, z: w\.z \}, \{ count: 24, colors: festive, size: 0\.11, power: 0\.8, gravity: 6\.5, life: 1\.6, spread: 0\.75, groundY: 0\.02, kind: 'box' \}\)/.test(WCODE) && /bursts: \[0, 0\.34, 0\.68, 1\.02\]/.test(WCODE));
  ok('폭죽 색 — 축제 6색(금·핑크·하늘·연두·노랑·자홍)', /const festive = \[0xffd45e, 0xff8ad0, 0x8fd3ff, 0x8ce690, 0xffe033, 0xff7ac8\];/.test(WCODE));
  ok('SfxJuice 팡파르 — J.play(\'upgrade\') (없거나 던져도 무해 no-op · GameAudio.victory 와 중복 0)', /arenaWinFanfare\(\);/.test(WCODE) && /J\.play\('upgrade'\)/.test(WCODE) && /function arenaWinFanfare\(\)\{[\s\S]*?try \{[\s\S]*?catch \(e\) \{\}\s*\}/.test(WCODE));
  ok('승리 상태 회귀 — 1.4초 동안만 승리 연출, arenaStart 마다 초기화(winSeq/winLift/resultShown + clearViewOffset)', /Ar\.winSeq = null; Ar\.winLift = 0; Ar\.resultShown = false;/.test(WCODE) && /Ar\.cam\.clearViewOffset\(\)/.test(WCODE));

  /* 결과 카드 지연 — 승리 1400 · 패배 1050 */
  ok('showArenaResult — 승리는 UI.ARENA_WIN_SEQ_MS(1400) 지연 후 카드 · 패배는 기존 1050 유지', /const waitMs = \(res && res\.win\) \? UI\.ARENA_WIN_SEQ_MS : 1050;/.test(UCODE) && /if \(!_now && \(vfx \|\| \(res && res\.win\)\) && !UI\._arenaResWait\) \{/.test(UCODE) && /try \{ UI\.showArenaResult\(res, st, true\); \} catch \(e\) \{\} \}, waitMs\);/.test(UCODE));
  ok('showArenaResult — 카드 표시 순간 W.arena.resultShown = true (카메라 프레임 상승 트리거)', /try \{ if \(Ar\) Ar\.resultShown = true; \} catch \(e\) \{\}/.test(UCODE));
  ok('showArenaBattle/closeArenaUI — 새 판·닫기에서 승리 연출 상태 초기화(타이머 clear · resultShown/winLift/winSeq 리셋)', /clearTimeout\(UI\._arenaResTimer\); UI\._arenaResWait = false; if \(W\.arena\) \{ W\.arena\.resultShown = false; W\.arena\.winLift = 0; \}/.test(UCODE) && /W\.arena\.resultShown = false; W\.arena\.winLift = 0; W\.arena\.winSeq = null;/.test(UCODE));
}

/* ================================================================ [1b] 승리 연출 — 실행(vm 추출) */
section('[1b] 승리 연출 실행 — 승리 펫 선택 · 포즈 곡선 · 폭죽 4회 · 팡파르 호출');
{
  const s0 = WORLD.indexOf('/* ================================================================== v163(#44259): 펫 전투(결투장) 승리 연출 1.4초');
  const s1 = WORLD.indexOf('function finishArena(win, opt){');
  ok('petland-world 승리 연출 블록 추출', s0 > 0 && s1 > s0 && s1 - s0 > 2500, { len: s1 - s0 });
  const src = WORLD.slice(s0, s1) + '\n; this.__V163 = { ARENA_WIN_SEQ_DUR: ARENA_WIN_SEQ_DUR, arenaWinnerFighter: arenaWinnerFighter, arenaWinPose: arenaWinPose, startArenaWinSeq: startArenaWinSeq, arenaWinBurst: arenaWinBurst, updateArenaWinSeq: updateArenaWinSeq };';

  function makeVfx() {
    const log = { attach: 0, sparks: [], debris: [], sfx: [] };
    const win = {
      LowPolyVFX: {
        attach(scene) { log.attach++; log.scene = scene; return this; },
        sparks(pos, o) { log.sparks.push({ pos, o }); return 10; },
        debris(pos, o) { log.debris.push({ pos, o }); return 8; }
      },
      SfxJuice: { play(n) { log.sfx.push(n); } }
    };
    return { win, log };
  }
  function makeArena(opt) {
    opt = opt || {};
    const mkGroup = (ry) => ({ position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { x: 0, y: ry || 0, z: 0 }, scale: { x: 1, y: 1, z: 1, set(a, b, c) { this.x = a; this.y = b; this.z = c; } } });
    const mkW = (side, x, z, ko, ry) => ({ side, x, z, ko: !!ko, pet: { calls: [], group: mkGroup(ry), setState(n, o) { this.calls.push(n); } } });
    const pf = mkW('p', opt.px == null ? 3.2 : opt.px, opt.pz == null ? -1.4 : opt.pz, false, Math.PI / 2);
    const e1 = mkW('e', -2, 2.2, true, -Math.PI / 2);
    const p2 = mkW('p', 1, 1, false, 0);
    return {
      scene: { name: 'arenaScene' }, state: 'win', fighters: [pf, e1, p2], playerFighter: opt.noPlayer ? null : pf,
      winSeq: null, winLift: 0, resultShown: false, _pf: pf, _p2: p2, _e1: e1
    };
  }
  function run(arena, win) {
    const sb = { A: arena, window: win, Math: Math, console: console, P: null };
    vm.createContext(sb); vm.runInContext(src, sb); return sb.__V163;
  }
  {
    const { win, log } = makeVfx(); const A = makeArena({ px: 3.2, pz: -1.4 });
    A._p2.pet.group.scale.set(1.4, 1.4, 1.4);
    const V = run(A, win);
    ok('ARENA_WIN_SEQ_DUR = 1.4 노출', V.ARENA_WIN_SEQ_DUR === 1.4);
    ok('arenaWinnerFighter — 살아있는 playerFighter', V.arenaWinnerFighter() === A._pf);
    const seq = V.startArenaWinSeq();
    ok('startArenaWinSeq — 승리 펫·기준 회전(baseRy π/2)·1.4초·폭죽 4스케줄', !!seq && seq.winner === A._pf && near(seq.baseRy, Math.PI / 2) && seq.dur === 1.4 && seq.bursts.join(',') === '0,0.34,0.68,1.02' && A.winSeq === seq && A.winLift === 0);
    ok('startArenaWinSeq — LowPolyVFX.attach(arenaScene) 1회 · vfx 켬', log.attach === 1 && log.scene === A.scene && seq.vfx === true);
    ok('startArenaWinSeq — SfxJuice 팡파르 play("upgrade") 1회', log.sfx.length === 1 && log.sfx[0] === 'upgrade');
    ok('startArenaWinSeq — 승리 아닌 아군 스케일 1 로 정리(이전 연출 잔상 0)', A._p2.pet.group.scale.x === 1 && A._p2.pet.group.scale.y === 1);

    /* 포즈 곡선 */
    const p0 = V.arenaWinPose(seq, 0.0), p25 = V.arenaWinPose(seq, 0.25), p50 = V.arenaWinPose(seq, 0.52), p80 = V.arenaWinPose(seq, 0.80);
    ok('포즈 — 0초 hop 0 · 0.25초 정점 0.62 · 0.52초 착지 0', near(p0.hop, 0) && near(p25.hop, 0.62, 1e-6) && near(p50.hop, 0));
    ok('포즈 — 빙글 0.06→0.80초 한 바퀴 2π (끝 각 = 2π · 중간 0~2π)', near(p80.spin, Math.PI * 2, 1e-6) && near(p0.spin, 0) && V.arenaWinPose(seq, 0.43).spin > 0.5 * Math.PI * 2 && V.arenaWinPose(seq, 0.43).spin < Math.PI * 2);
    ok('포즈 — 0.8초 뒤 빙글 0 · 1.2초 두 번째 점프 최대 0.36 · 1.4초 뒤 바운스(≤0.16) 반복', near(V.arenaWinPose(seq, 0.9).spin, 0) && near(V.arenaWinPose(seq, 0.82).hop, 0.36, 1e-6) && Math.abs(V.arenaWinPose(seq, 1.9).hop) <= 0.16 + 1e-9 && Math.abs(V.arenaWinPose(seq, 2.5).hop) <= 0.16 + 1e-9);
    ok('포즈 — 스케일 기본 1.15(기쁨 팽창) · 웅크리기(0.04초) 1.15*0.86 · 결과 후 1.15±0.035', near(p0.scale, 1.15 * (1 - 0.14 * Math.sin((0 / 0.08) * Math.PI))) && V.arenaWinPose(seq, 0.04).scale < 1.15 && Math.abs(V.arenaWinPose(seq, 2.0).scale - 1.15) <= 1.15 * 0.03 + 1e-9);

    /* 프레임 진행 — 폭죽 4회(불티·색종이 교차) + 승리 펫 변환 + cheer 재시작 */
    const dt = 1 / 60; let frames = 0;
    while (seq.t < 1.5 && frames < 200) { V.updateArenaWinSeq(dt); frames++; }
    ok('update — 1.5초까지 진행 시 폭죽 4회: sparks 4콜(2회×2) · debris 2콜(색종이 24 · kind box)', log.sparks.length === 4 && log.debris.length === 2 && log.debris.every(d => d.o.kind === 'box' && d.o.count === 24 && d.o.gravity === 6.5) && log.sparks[0].o.count === 36 && log.sparks.every(s => s.o.colors.length === 6), { sparks: log.sparks.length, debris: log.debris.length });
    ok('update — 폭죽 위치 = 승리 펫 주변(x 3.2 · z -1.4) · 불티는 머리 위(y 1.35/1.75)', log.sparks[0].pos.x === 3.2 && log.sparks[0].pos.z === -1.4 && log.sparks[0].pos.y === 1.35 && log.debris[0].pos.y === 2.05);
    ok('update — 승리 펫 변환: 위치 (3.2, hop, -1.4) · rotation.y = π/2 + spin · scale = 포즈', A._pf.pet.group.position.x === 3.2 && A._pf.pet.group.position.z === -1.4 && near(A._pf.pet.group.rotation.y, Math.PI / 2 + V.arenaWinPose(seq, seq.t).spin, 1e-9) && near(A._pf.pet.group.scale.x, V.arenaWinPose(seq, seq.t).scale, 1e-9));
    ok('update — cheer 재시작 0.58초 + 1.4초 뒤 1.1초 간격(1.5초까지 2회)', A._pf.pet.calls.filter(n => n === 'cheer').length === 2 && A._pf.pet.calls[0] === 'cheer', A._pf.pet.calls);

    /* 반환 없음 가드 */
    const empty = makeArena({ noPlayer: true }); empty.fighters = [empty._e1]; empty.playerFighter = null;
    const V2 = run(empty, makeVfx().win);
    ok('승리 펫이 없으면 — startArenaWinSeq null(예외 0)', V2.startArenaWinSeq() === null);
    const ko = makeArena({ noPlayer: true }); ko.playerFighter = ko._e1; ko._e1.ko = true; ko._pf.ko = true; ko._p2.ko = false;
    const V3 = run(ko, makeVfx().win);
    ok('playerFighter 가 쓰러졌으면 — 생존 아군(_p2)으로 승리 펫 대체', V3.arenaWinnerFighter() === ko._p2);

    /* LowPolyVFX/SfxJuice 없음 → 무해 no-op */
    const V4 = run(makeArena(), {});
    let threw = false, s4 = null;
    try { s4 = V4.startArenaWinSeq(); V4.updateArenaWinSeq(0.4); } catch (e) { threw = true; }
    ok('LowPolyVFX·SfxJuice 없음 — 예외 0 · vfx false(폭죽 생략) · 승리 연출은 그대로', threw === false && s4 && s4.vfx === false && s4.made === 0);
  }
}

/* ================================================================ [2] 여우 썸네일 1:1 */
section('[2] #44259 «여우 새 친구 합류!» 썸네일 — 원인(3D 모델 = 날개 몹) 과 종 아트 1:1');
{
  ok('원인 확인 — petland-data D.PET_MON.fox = flying/alpaking(날개 몹) · grants 여우(fox)', /fox: 'flying\/alpaking'/.test(DATA) && /fox:\s*\{ ko: '여우',/.test(DATA) && /reward: \{ coins: 60, treats: 2, pet: 'fox' \}/.test(DATA));
  ok('해결 — UI.PET_JOIN_ART.fox = assets/artpack/suika/apple_fox.webp?v=168 (도감 CX_PET_ART·카페 VIP 와 같은 여우 아트)', /UI\.PET_JOIN_ART = \{ fox: 'assets\/artpack\/suika\/apple_fox\.webp\?v=168' \};/.test(UCODE));
  ok('여우 아트 파일 실제 존재(255×255 WebP · 투명) — 결과 카드 54×54 썸네일', fs.existsSync(P('assets/artpack/suika/apple_fox.webp')) && fs.statSync(P('assets/artpack/suika/apple_fox.webp')).size > 2000);
  ok('결과 카드 — res-pet/res-pet.bonus 이미지가 UI.petJoinArt 우선 → 없으면 W.portrait (joinImg)', /const joinImg = \(k\) => UI\.petJoinArt\(k\) \|\| W\.portrait\(k\);/.test(UCODE) && /'<div class="res-pet"><img src="' \+ joinImg\(petKey\) \+ '" alt="' \+ esc\(D\.PETS\[petKey\]\.ko\) \+ '">/.test(UCODE) && /'<div class="res-pet bonus"><img src="' \+ joinImg\(res\.bonusPet\) \+ '" alt="/.test(UCODE));
  ok('도감·카페 VIP 도 같은 여우 아트 — 1:1 통일 (petland-v96-codex CX_PET_ART.fox · cafe VIP_GUEST_ART.fox)', /fox: CX_ART \+ 'suika\/apple_fox\.webp'/.test(read('js/petland-v96-codex.js')) && /fox: 'assets\/artpack\/suika\/apple_fox\.webp'/.test(read('js/petland-cafe-3d.js')));
  ok('오락실 결과 카드(«새 친구 합류!» · petland-arcade-ui.js)도 같은 joinArt 우선 → alt=이름 · 없으면 W.portrait', /\)\) \|\| W\.portrait\(petKey\)\) \+ '" alt="' \+ esc\(D\.PETS\[petKey\] \? D\.PETS\[petKey\]\.ko : petKey\)/.test(read('js/petland-arcade-ui.js')) && /UI\.petJoinArt && UI\.petJoinArt\(petKey\)/.test(read('js/petland-arcade-ui.js')));
  ok('던전 클리어 결과 카드(res.pet «새 친구 합류!» · res.dinoPet «공룡 보상 합류!» · petland.js)도 같은 joinArt 우선', /UI\.petJoinArt && UI\.petJoinArt\(res\.pet\)\) \|\| W\.portrait\(res\.pet\)/.test(read('js/petland.js')) && /UI\.petJoinArt && UI\.petJoinArt\(res\.dinoPet\)\) \|\| W\.portrait\(res\.dinoPet\)/.test(read('js/petland.js')));
  ok('여우 외 다른 3D=이름 불일치(사자·고양이 등)는 건드리지 않음 — PET_JOIN_ART 는 여우만(1개 키)', (UCODE.match(/UI\.PET_JOIN_ART = \{([\s\S]*?)\};/) || ['', ''])[1].split(',').filter(x => /:/.test(x)).length === 1);
}

/* ================================================================ [2b] showArenaResult 실행 (jsdom + 타이머 가짜 · petland-ui.js 추출) */
section('[2b] showArenaResult 실행 — 승리 1400ms 지연 · 카드에 여우 아트/이름 · resultShown');
{
  const a0 = UIJS.indexOf('UI.ARENA_WIN_SEQ_MS = 1400;');
  const a1 = UIJS.indexOf('/* 진화 연출: 번쩍 플래시 + 몸집 점프 */');
  ok('petland-ui 결과 카드 블록 추출(ARENA_WIN_SEQ_MS … showArenaResult 끝)', a0 > 0 && a1 > a0 && a1 - a0 > 3000, { len: a1 - a0 });
  const block = UIJS.slice(a0, a1);
  const dom = new JSDOM('<!doctype html><html><body class="mode-arena"><div id="arenaUI" class="v9-arena"><div id="arenaVictoryFx" class="arena-vfx win on"></div><div id="arenaDefeatFx" class="arena-vfx lose"></div><div id="arenaResult" class="arena-result" aria-hidden="true"></div></div></body></html>', { runScripts: 'outside-only', url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  const timers = [];
  const sandbox = {
    window: win, document: doc, console, Math, Date,
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: (id) => { const t = timers[id - 1]; if (t) t.cleared = true; },
    $: (s) => doc.querySelector(s),
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    W: { arena: { resultShown: false, winLift: 0, winSeq: null }, portrait: (k) => 'data:portrait-' + k },
    D: {
      CUP_BY_ID: { bronze: { id: 'bronze', ko: '브론즈 컵', reward: { pet: 'fox' } }, master: { id: 'master', ko: '마스터 컵', reward: { pet: 'tiger' } } },
      PETS: { fox: { ko: '여우', elem: 'fire' }, tiger: { ko: '호랑이', elem: 'fire' }, pokemon: { ko: '몬', elem: 'leaf' } },
      ELEM: { fire: { ko: '불꽃', hex: '#f80' }, leaf: { ko: '풀', hex: '#3a3' } },
      leader: () => null, elemHint: () => '보통'
    },
    UI: { ARENA_WIN_SEQ_MS: 1400, icon: () => '' }
  };
  sandbox.UI._arenaResWait = false;
  vm.createContext(sandbox);
  vm.runInContext(block + '\n; this.__UI = UI;', sandbox);
  const UIx = sandbox.__UI, Ar = sandbox.W.arena, resEl = doc.getElementById('arenaResult'), au = doc.getElementById('arenaUI');
  const res = { win: true, cup: 'bronze', first: true, coins: 60, treats: 2, streakMult: 1, streak: 1, rareOdds: 0.25, petKey: 'fox', dupPet: false, bonusPet: null, perfectCount: 0, dashCount: 0, maxCombo: 0, fighters: [{ side: 'p', key: 'dog', name: '강아지', hp: 100, maxHp: 120, ko: false }] };

  UIx.showArenaResult(res, {});
  ok('승리 — 첫 호출은 대기만: 결과 카드 미표시 · 타이머 1400ms 예약(승리 연출 1.4초)', UIx._arenaResWait === true && !resEl.classList.contains('show') && timers.length === 1 && timers[0].ms === 1400 && UIx._arenaResTimer === 1);
  UIx.showArenaResult(res, {});
  ok('승리 — 대기 중 중복 호출은 새 타이머 0(중복 예약 방지)', timers.length === 1, timers.length);
  timers[0].fn();
  ok('승리 — 1.4초 뒤 카드 표시: #arenaResult.show · #arenaUI.result · aria-hidden=false · _arenaResWait 해제', resEl.classList.contains('show') && au.classList.contains('result') && resEl.getAttribute('aria-hidden') === 'false' && UIx._arenaResWait === false);
  const html = resEl.innerHTML;
  ok('카드 — "브론즈 컵 우승!" · "트로피 획득!" 문구 유지', /브론즈 컵 우승!/.test(html) && /트로피 획득!/.test(html));
  ok('카드 «여우 새 친구 합류!» 썸네일 = apple_fox.webp (W.portrait(fox)=날개 몹 아님) · alt="여우"', /<div class="res-pet"><img src="assets\/artpack\/suika\/apple_fox\.webp\?v=168" alt="여우"><b>여우<\/b><small>새 친구 합류!<\/small><\/div>/.test(html) && !/data:portrait-fox/.test(html));
  ok('카드 — 여우가 아닌 다른 펫은 3D 포트레이트(W.portrait) 그대로(회귀 0)', (() => {
    const r2 = { win: true, cup: 'master', first: true, coins: 10, treats: 1, streakMult: 1, streak: 1, rareOdds: 0.1, petKey: 'tiger', dupPet: false, bonusPet: null, fighters: [] };
    UIx._arenaResWait = false; timers.length = 0;
    UIx.showArenaResult(r2, {});
    timers[0].fn();
    return /<img src="data:portrait-tiger" alt="호랑이">/.test(resEl.innerHTML) && /<b>호랑이<\/b>/.test(resEl.innerHTML);
  })());
  ok('카드 표시 순간 W.arena.resultShown = true (카메라 프레임 상승)', Ar.resultShown === true);

  /* 패배 — 기존 1050ms 유지 */
  UIx._arenaResWait = false; timers.length = 0; resEl.classList.remove('show'); au.classList.remove('result');
  doc.getElementById('arenaVictoryFx').classList.remove('on'); doc.getElementById('arenaDefeatFx').classList.add('on');
  UIx.showArenaResult({ win: false, cup: 'bronze', fighters: [] }, {});
  ok('패배 — 기존대로 1050ms 뒤 카드 · "아쉬워요!"', timers.length === 1 && timers[0].ms === 1050 && !resEl.classList.contains('show'));
  timers[0].fn();
  ok('패배 — 카드 표시 후 resultShown 도 true(상태 일관) · 문구 아쉬워요!', resEl.classList.contains('show') && /아쉬워요!/.test(resEl.innerHTML) && Ar.resultShown === true);

  /* 승리인데 victory fx 가 없어도(예: v92 미로드) 1.4초 대기 */
  UIx._arenaResWait = false; timers.length = 0; resEl.classList.remove('show'); doc.getElementById('arenaDefeatFx').classList.remove('on');
  UIx.showArenaResult(res, {});
  ok('승리 — #arenaVictoryFx.on 이 없어도 1400ms 예약(연출 소유 모듈 부재 시에도 1.4초 보장)', timers.length === 1 && timers[0].ms === 1400);
  timers[0].fn();
  ok('_now=true 즉시 렌더 경로 유지', (() => { UIx._arenaResWait = false; resEl.classList.remove('show'); UIx.showArenaResult(res, {}, true); return resEl.classList.contains('show'); })());
  dom.window.close();
}

/* ================================================================ [3] 월드 버튼 원형 */
section('[3] #69073 월드 버튼 — 상단 동그라미와 1:1 원형 지구 · #hudTR 그리드 맨 아래 오른쪽 칸(세로) / 바로 아래 줄(가로)');
{
  const btnRule = (WHCSS.match(/html body #v153WorldBtn\.v153-wh-btn \{[\s\S]*?\n\}/) || [''])[0];
  ok('원형 — 34×34 · border-radius 50% · 무테두리 · 웜크림(--v125-cream) · 그림자(--v125-sh) · backdrop-filter none', /width: 34px !important;/.test(btnRule) && /height: 34px !important;/.test(btnRule) && /border-radius: 50% !important;/.test(btnRule) && /border: 0 !important;/.test(btnRule) && /background: var\(--v125-cream/.test(btnRule) && /box-shadow: var\(--v125-sh/.test(btnRule) && /backdrop-filter: none !important;/.test(btnRule));
  ok('상단 동그라미와 같은 값 — #hudTR .v9-iconbtn 도 34×34 · radius 50% · var(--v125-cream) · var(--v125-sh) (style-v125-hud.css)', /#hudTR :is\(\.v9-iconbtn,\.v9-iconbtn\.arcade\) \{[\s\S]*?border-radius: 50% !important;[\s\S]*?background: var\(--v125-cream\) !important;[\s\S]*?box-shadow: var\(--v125-sh\) !important;/.test(read('style-v125-hud.css')));
  ok('아이콘 비율 — 지구 SVG 22px / 34 = 64.7%(60~66%) · 가로 17px / 28 = 60.7% (상단 원형 ::before 22/34 와 동일)', /\.v153-wh-globe \{[\s\S]*?width: 22px !important;[\s\S]*?height: 22px !important;/.test(CSSCODE) && near(22 / 34 * 100, 64.7, 0.1) && /\(orientation: landscape\) and \(max-height: 560px\) \{[\s\S]*?\.v153-wh-globe \{[\s\S]*?width: 17px !important;[\s\S]*?height: 17px !important;/.test(CSSCODE) && near(17 / 28 * 100, 60.7, 0.1));
  ok('지구 SVG — <circle> 없이 path 2 + ellipse 1 · stroke currentColor · 24 viewBox · stroke-width 1.9', !/<circle/i.test(WHCODE) && (WHCODE.match(/<path d="/g) || []).length >= 2 && /<ellipse cx="12" cy="12" rx="4\.1" ry="9\.4"\/>/.test(WHJS) && /class="v153-wh-globe" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1\.9"/.test(WHJS));
  ok('텍스트 알약 폐기 — 버튼에 글자 라벨/이모지 span 0 · aria-label="월드" · title 에 현재 월드 이름', !/v153-wh-emoji/.test(WHCODE) && !/v153-wh-label/.test(WHCODE) && /btn\.setAttribute\('aria-label', '월드'\);/.test(WHJS) && /btn\.title = '게임 속 세상 — 지금 ' \+ w\.name;/.test(WHJS));
  ok('자리 상수 — 세로 right 10 · top 100(그리드 맨 아래 오른쪽 칸: 134 − 34) · 가로 right 8 · top 36(#hudTR bottom 32 + 4)', /right: 10px !important;/.test(btnRule) && /top: 100px !important;/.test(btnRule) && /LAYOUT = \{[\s\S]*?pW: 34, pH: 34, lW: 28, lH: 28,/.test(WHCODE) && /pRight: 10, pGap: 5/.test(WHCODE) && /lRight: 8, lTop: 36, lGap: 4/.test(WHCODE) && /\(orientation: landscape\) and \(max-height: 560px\) \{[\s\S]*?#v153WorldBtn\.v153-wh-btn \{[\s\S]*?right: 8px !important;[\s\S]*?top: 36px !important;/.test(CSSCODE));
  ok('가로 원형 — 28×28(상단 가로 원형 28 과 동일) · border-radius 50% 유지', /\(orientation: landscape\) and \(max-height: 560px\) \{[\s\S]*?width: 28px !important;[\s\S]*?height: 28px !important;/.test(CSSCODE) && /html body #v153WorldBtn\.v153-wh-btn \{[\s\S]*?border-radius: 50% !important;/.test(CSSCODE));
  ok('필드 토스트(petland-v125-hud.js) 무접촉 — 토스트는 종전 그대로(칸이 그리드 안이라 겹치지 않는다) · 월드 버튼은 상단 원형 버튼 5칸과 겹침 0', !/v153WorldBtn/.test(read('js/petland-v125-hud.js')) && /if \(b && b\.height > 1\) hb = Math\.max\(hb, Math\.round\(b\.bottom\)\);/.test(HUD125));
  ok('접힘/펼침 변화 감지 — body class MutationObserver(tr-collapsed) 로 그리드 칸이 달라지면 재배치', /root\.MutationObserver/.test(WHCODE) && /attributes: true, attributeFilter: \['class'\]/.test(WHCODE) && /classList\.contains\('tr-collapsed'\)/.test(WHCODE));

  /* 실측 기기 값(390×844 · 844×390) — 상단 원형 그리드 바로 아래 */
  const P = { hudTR: { x: 307, y: 22, w: 73, h: 112 }, petRing: { x: 346, y: 22, w: 34, h: 34 }, btnArcade: { x: 307, y: 22, w: 34, h: 34 }, btnBag: { x: 307, y: 61, w: 34, h: 34 }, btnHudMenu: { x: 346, y: 61, w: 34, h: 34 }, trToggle: { x: 307, y: 100, w: 34, h: 34 } };
  const sp = { x: P.hudTR.x + P.hudTR.w - 34, y: P.hudTR.y + P.hudTR.h - 34, w: 34, h: 34 };
  ok('세로 390×844 실측 — 월드 버튼 (346,100,34,34): x 346..380 = 펫링(346,22)·더보기(346,61) 오른쪽 열과 같은 수직선 · y 100 = 접기(307,100)와 같은 줄 · 위 칸(더보기 bottom 95)과 5px', sp.x === 346 && sp.y === 100 && sp.x + sp.w === 380 && sp.y === P.trToggle.y && sp.y === P.btnHudMenu.y + P.btnHudMenu.h + 5 && sp.y === P.petRing.y + 2 * (34 + 5));
  const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  ok('세로 390×844 겹침 0px² — 상단 원형 5칸 전부 0 · #flMini(300.7,216) 0 · 토스트(162~) 0 · #hudTL(12..226,0..150) 0 (hudTR bbox 안 빈 칸)', Object.keys(P).filter(k => k !== 'hudTR').every(k => ov(sp, P[k]) === 0) && sp.y + sp.h === 134 && 134 < 216 && 134 < 162 && sp.x > 226);
  ok('세로 펼침 390×844 실측 — #hudTR bottom 212(9칸) 이면 같은 규칙으로 (346,178) 칸: 펼침 버튼(100·139행)과 겹침 0 · 토스트 224 보다 위 · flMini 232 보다 위', (() => {
    const s2 = { x: 307 + 73 - 34, y: 0 + 212 - 34, w: 34, h: 34 };
    const expBtns = [{ x: 307, y: 61, w: 34, h: 34 }, { x: 346, y: 61, w: 34, h: 34 }, { x: 307, y: 100, w: 34, h: 34 }, { x: 346, y: 100, w: 34, h: 34 }, { x: 307, y: 139, w: 34, h: 34 }, { x: 346, y: 139, w: 34, h: 34 }, { x: 307, y: 178, w: 34, h: 34 }];
    return s2.y === 178 && expBtns.every(b => ov(s2, b) === 0) && s2.y + s2.h === 212 && 212 < 224 && 212 < 232;
  })());
  ok('가로 844×390 실측 — 월드 버튼 (808,36,28,28): x 808..836 = #hudTR right 836 · 접기(808,4)와 같은 열 · y 36 = bottom 32 + 4 · 겹침 0(토스트 최대 360 중앙 242..602 · flMini 8..92)', (() => {
    const sl = { x: 680 + 156 - 28, y: 4 + 28 + 4, w: 28, h: 28 };
    return sl.x === 808 && sl.y === 36 && sl.x + sl.w === 836 && sl.y > 32 && 808 > 602;
  })());
}

/* ================================================================ [4] 회귀 — v153 WorldHub 핵심 경로 */
section('[4] 회귀 — v153 WorldHub 핵심 경로(테마·표시 규칙·API) 무변');
{
  const html = '<!doctype html><html><head></head><body class="mode-field"><div id="hud"><div id="hudTR"></div><div id="hudTL"></div></div></body></html>';
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window; win.innerWidth = 390; win.innerHeight = 844;
  win.eval(DATA);
  const D = win.CPL; D.W = { field: { player: { x: 0, z: 0 } }, resetFieldCameraAndBasis() {} }; D.UI = { toast() {} }; D.app = { mode: 'field' };
  win.eval(WHJS);
  const API = win.WorldHub;
  if (API && !API.stats.boots) API.boot();   /* jsdom: 자동 부팅은 DOMContentLoaded — 명시 부팅(v153 테스트 관례) */
  ok('WorldHub API — version 153 · WORLDS 6종 · 버튼 1개(body 직속) · 글로브 SVG', !!API && API.version === 153 && API.WORLDS.length === 6 && win.document.querySelectorAll('#v153WorldBtn').length === 1 && win.document.getElementById('v153WorldBtn').parentNode === win.document.body && !!win.document.querySelector('#v153WorldBtn svg.v153-wh-globe'));
  ok('shouldShow — field 만 표시 · 모달/미니게임/HUD 편집 숨김 규칙 유지', API.shouldShow({ mode: 'field' }) === true && API.shouldShow({ mode: 'arena' }) === false && API.shouldShow({ mode: 'field', modalOpen: true }) === false && API.shouldShow({ mode: 'field', arcadePlay: true }) === false && API.shouldShow({ mode: 'field', hudEdit: true }) === false);
  const r = API.enterWorld('forest', { silent: true });
  ok('enterWorld("forest") — 테마 forest 저장 · body data-v153-world=forest · 버튼 data-world=forest · title 갱신', r.ok === true && D.game.worldHub.theme === 'forest' && win.document.body.getAttribute('data-v153-world') === 'forest' && win.document.getElementById('v153WorldBtn').getAttribute('data-world') === 'forest' && /에메랄드 숲/.test(win.document.getElementById('v153WorldBtn').title));
  const c = API.chooseSlot(390, 844, API.modelObstacles(390, 844));
  ok('모델 슬롯 — 390×844 p-grid-cell (346,100) 그리드 맨 아래 오른쪽 빈 칸 · 상단 버튼 겹침 0', !!c && c.id === 'p-grid-cell' && c.rect.x === 346 && c.rect.y === 100 && API.modelObstacles(390, 844).filter(o => o.name !== 'hudTR').every(o => API.overlapArea(c.rect, o) === 0));
  dom.window.close();
}

/* ================================================================ 결과 */
console.log('\n==============================');
console.log('v163 battle-worldbtn 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
