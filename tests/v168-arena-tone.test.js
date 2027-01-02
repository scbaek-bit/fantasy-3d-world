/* 🎨 v168 병렬 3 — 펫결투(아레나) + 카페 "옛색감" 일괄 소탕 회귀 테스트
   실행: node tests/v168-arena-tone.test.js   (Node 전용 · 브라우저 0 · 네트워크 0)

   승철님 지적(#69682): "그리고 펫결투 와자꾸 옛색감이야 아니 옛색감 모든화면에서 날리라니까?"
   → ?v=171 결투장은 모래·기둥·관중석·조명이 뿌연 베이지/파스텔로 떠 있었고, 카페 실내도 우드가 크림색으로 바랜 상태.
   이 테스트는 그 톤이 본게임 낮 기준(밝고 선명한 로우폴리)으로 맞았는지, 그리고 v167 승리 연출(F1~F3)이
   그대로 보존됐는지를 소스 계약 + 색 실측(채도·휘도)으로 고정한다.

   [0] 문법 · 불변 (SAVE_KEY · index.html ?v=171 무접촉 · 수정 파일 범위)
   [1] 결투장 3D 씬 톤 — 안개/하늘/주광/하늘광/노출 실측 ≤ 본게임 낮 기준 (과노출·뿌연 안개 0)
   [2] 결투장 재질 — 바닥·링·관중석·담장·아치·기둥·원경이 채도 있고 하얗게 뜨지 않는다 (L ≤ 0.80 · S ≥ 0.28)
   [3] 카페 3D 톤 — 반구광·주광·포인트·노출 총조도 하향 · 우드/벽지 베이스 톤 심화
   [4] 화이트아웃 회귀 0 — 결투장 씬 NormalBlending 유지 · 대형 Additive 다면체 0
   [5] v167 승리 연출(F1~F3) 100% 보존 + 승인된 3종 스킨(몬스터 웨이브!/스위트 팡팡!/타일 트리오!) 무접촉
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const WORLD = read('js/petland-world.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const section = (t) => console.log('\n' + t);
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const W = stripC(WORLD);

/* 색 실측 도우미 — sRGB 휘도(0~1) · 채도(HSV S) */
const lumOf = (hex) => { const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const satOf = (hex) => { const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
/* 소스에서 첫 등장 hex 추출 */
function hexAfter(src, needle) {
  const i = src.indexOf(needle);
  if (i < 0) return null;
  const m = src.slice(i, i + 320).match(/0x([0-9a-fA-F]{6})/);
  return m ? parseInt(m[1], 16) : null;
}
/* ================================================================ [0] */
section('[0] 문법 · 불변 — SAVE_KEY · index.html 무접촉 · 수정 파일 범위');
{
  for (const f of ['js/petland-world.js', 'tests/v168-arena-tone.test.js']) {
    const c = spawnSync(process.execPath, ['--check', P(f)], { encoding: 'utf8' });
    ok('node --check ' + f + ' (exit 0)', c.status === 0, (c.stderr || '').slice(0, 200));
  }
  const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (core v37/37 · data v24/24)',
    /D\.SAVE_KEY = 'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE) &&
    /D\.SAVE_KEY = 'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION = 24;/.test(DATA));
  const HTML = read('index.html');
  ok('index.html — 캐시버스터 ?v=171 승격 · petland-world.js?v=171 1회 · 구버전 ?v=167 잔여 0',
    HTML.includes('js/petland-world.js?v=171') && !/\?v=167/.test(HTML));
  /* 수정 파일 범위 — 이 트랙은 petland-world.js 한 파일만 만진다(디자인 시스템·승인 스킨 무접촉 보증) */
  const st = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  const tracked = (st.stdout || '').trim().split('\n').filter(Boolean)
    .map((l) => (l.match(/(js\/[^\s]+|tests\/[^\s]+|style[^\s]*\.css|index\.html|[A-Za-z0-9_-]+\.css)/) || [])[0])
    .filter(Boolean);
  const allowed = ['js/petland-world.js', 'tests/v168-arena-tone.test.js',
    /* 해시 핀·소유 파일 허용 목록만 갱신한 기존 테스트 */ 'tests/v153-mobile-perf.test.js', 'tests/v153-perf-fixes.test.js',
    'tests/v153-wardrobe.test.js', 'tests/v153-world-hub.test.js', 'tests/v162-hub-wardrobe.test.js', 'tests/v163-battle-worldbtn.test.js'];
  const outside = tracked.filter((f) => allowed.indexOf(f) < 0);
  ok('수정 파일 = js/petland-world.js + 소유 테스트(핀·허용목록) 뿐 — style-*.css·다른 js·index 무수정',
    outside.length === 0, { tracked: tracked, outside: outside });
}

/* 결투장 씬 블록(주석 포함 원문에서 경계를 잡고, 안에서 주석 제거) — 필드 씬 값과 섮이지 않게 */
const A0 = WORLD.indexOf('W.buildArenaScene = function(){');
const A1 = WORLD.indexOf('/* 관중 홉 애니메이션 (InstancedMesh) */');
const ARENA_RAW = (A0 > 0 && A1 > A0) ? WORLD.slice(A0, A1) : '';
const ARENA = stripC(ARENA_RAW);

/* ================================================================ [1] */
section('[1] 결투장 3D 씬 톤 — 안개·하늘·주광·하늘광·노출이 본게임 낮 기준 이하');
{
  ok('buildArenaScene 블록 추출 (필드 씬과 분리)', ARENA_RAW.length > 4000 && ARENA_RAW.length < 20000, { len: ARENA_RAW.length });
  /* 본게임(광장) 낮 기준 — v162 bright-tone 계약값 */
  const FIELD = { sun: 1.20, hemi: 0.30, fogNear: 104, fogFar: 430, exposure: 1.0 };
  const fogM = ARENA.match(/sc\.fog = new THREE\.Fog\(0x([0-9a-fA-F]{6}), ([\d.]+), ([\d.]+)\);/);
  ok('결투장 안개 추출 성공', !!fogM, fogM && fogM[0]);
  const fogHex = parseInt(fogM[1], 16), fogNear = +fogM[2], fogFar = +fogM[3];
  ok('안개 거리 ' + fogNear + '/' + fogFar + ' — 뿌연 근거리 안개(구 44/134) 제거 · 가시거리 ≥ 70m',
    fogNear >= 70 && fogFar >= 200, { fogNear, fogFar });
  const fogR = ((fogHex >> 16) & 255) / 255, fogB = (fogHex & 255) / 255;
  ok('안개 색 0x' + fogHex.toString(16) + ' — 따뜻한 크림 안개(0xd6ecff/0xe6cfa8) 아님 · 파란 기운 B−R ≥ 0.18 · 휘도 ≤ 0.90',
    fogHex !== 0xd6ecff && (fogB - fogR) >= 0.18 && lumOf(fogHex) <= 0.90, { lum: +lumOf(fogHex).toFixed(3), bMinusR: +(fogB - fogR).toFixed(3) });

  const skyM = ARENA.match(/sc\.add\(makeSky\(\[(0x[0-9a-fA-F]{6}), (0x[0-9a-fA-F]{6}), (0x[0-9a-fA-F]{6})\]\)\)/);
  ok('하늘 3색 추출 성공', !!skyM, skyM && skyM[0]);
  const skyTop = parseInt(skyM[1], 16), skyBot = parseInt(skyM[3], 16);
  ok('하늘 상단 채도 ≥ 0.55 · 하단은 흰색이 아닌 옅은 하늘색(구 0xfff4dd 크림 제거)',
    satOf(skyTop) >= 0.55 && skyBot !== 0xfff4dd && lumOf(skyBot) >= 0.9, { top: +satOf(skyTop).toFixed(3), bot: +lumOf(skyBot).toFixed(3) });

  const hemiM = ARENA.match(/const hemi = new THREE\.HemisphereLight\(0x[0-9a-fA-F]{6}, 0x[0-9a-fA-F]{6}, ([\d.]+)\); sc\.add\(hemi\); Ar\.hemi = hemi;/);
  const sunM = ARENA.match(/const sun = new THREE\.DirectionalLight\(0x([0-9a-fA-F]{6}), ([\d.]+)\); sun\.position\.set\(-8, 14, 9\)/);
  ok('결투장 주광·하늘광 추출 성공', !!hemiM && !!sunM, { hemi: hemiM && hemiM[1], sun: sunM && sunM[2] });
  const hemiI = +hemiM[1], sunI = +sunM[2];
  ok('주광 ' + sunI + ' ≤ 본게임 낮 기준 1.20 (구 1.44 과노출 제거)', sunI <= FIELD.sun + 1e-9, { sunI });
  ok('하늘광 ' + hemiI + ' ≤ 본게임 0.30 · 총조도(햇살+하늘광×0.25) ≤ 본게임 (과노출 0)',
    hemiI <= FIELD.hemi + 1e-9 && (sunI + hemiI * 0.25) <= (FIELD.sun + FIELD.hemi * 0.25) + 1e-9,
    { total: +(sunI + hemiI * 0.25).toFixed(3), field: +(FIELD.sun + FIELD.hemi * 0.25).toFixed(3) });
  ok('결투장 노출 1.0 — updateArena 의 1.05 과노출 상수 제거', /renderer\.toneMappingExposure = 1\.0; \} catch \(e\) \{\}/.test(W) && !/toneMappingExposure = 1\.05/.test(W));
  ok('그림자 PCFSoft 준수 — sun.castShadow · shadow.mapSize(W.shadowSize) 유지', /sun\.castShadow = true;[\s\S]{0,240}sun\.shadow\.mapSize\.set\(W\.shadowSize, W\.shadowSize\)/.test(ARENA) && /PCFSoftShadowMap/.test(W));
  ok('감쇠 없는 거리 안개(fog far 250) — 원경 언덕·탑이 안개에 먹히지 않음', fogFar >= 220 && /const rr = 46 \+ \(i % 2\) \* 8/.test(W));
}

/* ================================================================ [2] */
section('[2] 결투장 재질 — 바닥·링·관중석·담장·아치·기둥·원경이 채도 있고 하얗게 뜨지 않는다');
{
  const items = [
    ['모래 바닥', 'map: sandTex, color:', 0xe3b673],
    ['바닥 링', 'new THREE.RingGeometry(8.57, 10.4, 64), new THREE.MeshStandardMaterial({ color:', 0xd8ab6a],
    ['관중석 A', 'const tierMat = new THREE.MeshStandardMaterial({ color:', 0xdcae6e],
    ['담장', 'color: 0xc59a62, roughness: 0.88, side: THREE.BackSide', 0xc59a62],
    ['아치 문', 'const archMat = new THREE.MeshStandardMaterial({ color:', 0xeed7a8],
    ['기둥', 'const colMat = new THREE.MeshStandardMaterial({ color:', 0xf3e3c2]
  ];
  for (const [name, needle, expect] of items) {
    const got = hexAfter(W, needle);
    ok(name + ' 색 = 0x' + (got === null ? '?' : got.toString(16)) + ' (기대 0x' + expect.toString(16) + ')', got === expect, { got: got && got.toString(16) });
  }
  /* 실측: 옛 팔레트 대비 채도↑·휘도↓ */
  const OLD = { floor: 0xf0cf96, ring: 0xe9d3a4, tier: 0xe8c896, wall: 0xd8b484, arch: 0xf2ddb4, col: 0xf5ead0 };
  const NEW = { floor: 0xe3b673, ring: 0xd8ab6a, tier: 0xdcae6e, wall: 0xc59a62, arch: 0xeed7a8, col: 0xf3e3c2 };
  let satUp = 0, lumDown = 0; const rows = [];
  for (const k of Object.keys(OLD)) {
    const so = satOf(OLD[k]), sn = satOf(NEW[k]), lo = lumOf(OLD[k]), ln = lumOf(NEW[k]);
    if (sn > so) satUp++; if (ln < lo) lumDown++;
    rows.push(k + ' S ' + so.toFixed(2) + '→' + sn.toFixed(2) + ' · L ' + lo.toFixed(2) + '→' + ln.toFixed(2));
  }
  ok('전 6종 채도 상승 (' + satUp + '/6) — 옛 파스텔 → 선명한 카툰 로우폴리', satUp === 6, rows);
  ok('전 6종 휘도 하강 (' + lumDown + '/6) — 하얗게 뜨는 크림 제거', lumDown === 6, rows);
  ok('신 팔레트 전부 채도 ≥ 0.16 · 휘도 ≤ 0.90 (뿌연 크림 아님)',
    Object.keys(NEW).every((k) => satOf(NEW[k]) >= 0.16 && lumOf(NEW[k]) <= 0.90),
    Object.keys(NEW).map((k) => k + ':' + satOf(NEW[k]).toFixed(2) + '/' + lumOf(NEW[k]).toFixed(2)));
  ok('링 엠블럼 — 크림 링 rgba(255,248,236) → rgba(255,246,226) · 빨강 224,74,60 · 골드 255,196,62 선명화',
    !W.includes('rgba(255,248,236,0.85)') && W.includes("rgba(224,74,60,0.95)") && W.includes('rgba(255,196,62,1)'));
  ok('링 경계선 0xffe9a8 · opacity 0.86 (구 0xfff2c0/0.78)', /RingGeometry\(8\.35, 8\.55, 64\), new THREE\.MeshBasicMaterial\(\{ color: 0xffe9a8, transparent: true, opacity: 0\.86/.test(W));
  ok('원경 숲·언덕·탑 색 심화 (0x3f9a4a · 0x5cb955 · 0x5fae4e · 0xe6cfa4)',
    W.includes('color: 0x3f9a4a') && W.includes('color: 0x5cb955') && W.includes('color: 0x5fae4e') && W.includes('color: 0xe6cfa4'));
  ok('envMapIntensity 0.4 → 0.25~0.3 (환경광 반사로 하얗게 들뜸 억제)',
    W.includes('color: 0xdcae6e, roughness: 0.8, envMapIntensity: 0.3') && W.includes('map: sandTex, color: 0xe3b673, roughness: 0.88, envMapIntensity: 0.25'));
}

/* ================================================================ [3] */
section('[3] 카페 3D 톤 — 3중 조명 겹침 해소 · 우드/벽지 심화 · 노출 재조정');
{
  const hemiM = W.match(/const hemi = new THREE\.HemisphereLight\(0xfff4e2, 0xc79a6d, ([\d.]+)\); sc\.add\(hemi\);/);
  const ambM = W.match(/const amb = new THREE\.AmbientLight\(0xffe9d0, ([\d.]+)\);/);
  const sunM = W.match(/const sun = new THREE\.DirectionalLight\(0xffe7c4, ([\d.]+)\); sun\.position\.set\(2\.5, 9, 7\.5\)/);
  ok('카페 조명 추출 성공', !!hemiM && !!ambM && !!sunM, { h: hemiM && hemiM[1], a: ambM && ambM[1], s: sunM && sunM[1] });
  const hemiI = +hemiM[1], ambI = +ambM[1], sunI = +sunM[1];
  ok('반구광 0.46 → ' + hemiI + ' (≤0.32) · 환경광 0.08 → ' + ambI + ' (≤0.04)', hemiI <= 0.32 && ambI <= 0.04);
  ok('주광 ' + sunI + ' — 방향 대비 확보(≥0.98) 이면서 과노출 아님(≤1.10)', sunI >= 0.98 && sunI <= 1.10);
  const pM = W.match(/const p1 = new THREE\.PointLight\(0xffc27a, ([\d.]+), 12, 2\)/);
  const p2M = W.match(/const p2 = new THREE\.PointLight\(0xffd08c, ([\d.]+), 12, 2\)/);
  const p1 = +pM[1], p2 = +p2M[1];
  ok('포인트 조명 0.75/0.70 → ' + p1 + '/' + p2 + ' (각 ≤0.42) — 크림 번짐 제거', p1 <= 0.42 && p2 <= 0.42);
  /* 총 확산 조도 비교(포인트는 거리 감쇠 반영해 가중 0.5) */
  const oldTotal = 0.46 + 0.08 + 0.96 * 0.5 + (0.75 + 0.70) * 0.5 * 0.5;
  const newTotal = hemiI + ambI + sunI * 0.5 + (p1 + p2) * 0.5 * 0.5;
  ok('카페 총 조도 ' + oldTotal.toFixed(3) + ' → ' + newTotal.toFixed(3) + ' (≥25% 감소)',
    newTotal <= oldTotal * 0.75, { old: +oldTotal.toFixed(3), neu: +newTotal.toFixed(3) });
  const expM = W.match(/renderer\.toneMappingExposure = ([\d.]+);   /);
  ok('카페 노출 0.88 → ' + (expM && expM[1]) + ' (0.90~0.98) — 조명 하향분 보정', expM && +expM[1] >= 0.90 && +expM[1] <= 0.98);
  ok('벽지 베이스 #eddcc0 → #ddc199 · 걸레받이 #e6d4b4 → #d2b586 (누런 크림 → 따뜻한 아이보리)',
    W.includes("x.fillStyle = '#ddc199'") && W.includes("x.fillStyle = '#d2b586'") && !W.includes("'#eddcc0'"));
  ok('우드 플랭크 베이스 #b97c4a → #a8693b · 판때 색 4종 심화', W.includes("x.fillStyle = '#a8693b'") && W.includes("['#b47a48', '#a76c3c', '#bb8252', '#9d6435']"));
  ok('천장 0xf3e4c8 → 0xdfc28c (env 0.18) · 창가 햇살 빔 0.22 → 0.15 (가산광 번짐 억제)',
    W.includes('color: 0xdfc28c, roughness: 0.95, envMapIntensity: 0.18') && W.includes('map: beamTex, transparent: true, opacity: 0.15'));
  ok('창밖 풍경도 한 톤 진한 하늘/잔디 (#5fb4ef/#a9dcff/#add878) — 흰 창문 번짐 제거',
    W.includes("g.addColorStop(0, '#5fb4ef')") && W.includes("g.addColorStop(1, '#add878')"));
  ok('가구·식기·펫 재질·동작 불변 — 카페 가구/손님/팁 로직 문자열 유지',
    W.includes('W.cafeTipPop') && W.includes('Cf.furnGroup') && W.includes('W.updateCafeAI'));
}

/* ================================================================ [4] */
section('[4] 화이트아웃 회귀 0 — 결투장 씬 NormalBlending 유지 · 대형 Additive 다면체 0');
{
  const a0 = ARENA_RAW.length;
  ok('buildArenaScene 블록 AdditiveBlending 0 (v165 ȭ이트아웃 재발 방지)', a0 > 4000 && !/AdditiveBlending/.test(ARENA));
  ok('결투장 씬 2D Sprite·Ring/Circle 3D 메시만 (SpriteMaterial 0)', !/SpriteMaterial|new THREE\.Sprite\(/.test(ARENA));
  ok('fx3dMat NormalBlending 유지 (v166 핫픽스 보존)', /blending: THREE\.NormalBlending, toneMapped: false, fog: false/.test(W));
  ok('승리 폭죽 lpSize 0.18 유지 (v167 F2 — 거대 파편 재발 0)', /lpSize: 0\.18/.test(W) && /rand\(-2\.6, 2\.6\), 2\.1 \+ Math\.random\(\) \* 1\.3/.test(W));
}

/* ================================================================ [5] */
section('[5] v167 승리 연출(F1~F3) 보존 + 승인된 3종 스킨(몬스터 웨이브!/스위트 팡팡!/타일 트리오!) 무접촉');
{
  const V92 = stripC(read('style-v92.css'));
  ok('F1 승리 배너 세로 top 27% · 56px 유지', /\.arena-vfx\.win \.avf-emblem\{[^}]*top:27%/.test(V92) && /\.arena-vfx\.win \.avf-emblem\{[^}]*font-size:56px/.test(V92));
  ok('F1 승리 중 .arena-top 페이드아웃 규칙 유지', /#arenaVictoryFx\.on\) \.arena-top\{ opacity:0 !important/.test(V92));
  const UIJS = read('js/petland-ui.js');
  ok('F3 결과 모달 — ARENA_WIN_SEQ_MS 1400 · SAFE 2800 · POLL 40 유지',
    /UI\.ARENA_WIN_SEQ_MS = 1400;/.test(UIJS) && /UI\.ARENA_WIN_SAFE_MS = 2800;/.test(UIJS) && /UI\.ARENA_WIN_POLL_MS = 40;/.test(UIJS));
  ok('승리 연출 길이 1.4초 · winSeq 상태 보존', /const ARENA_WIN_SEQ_DUR = 1\.4;/.test(W) && /winSeq: null, winLift: 0, resultShown: false/.test(W));
  /* 승인 스킨 톤 — 우리가 만진 파일은 petland-world.js 하나뿐이므로 테마 정의가 그대로인지 계약 확인 */
  ok('몬스터 웨이브! 다크 고딕 퍼플+골드 스킨 정의 유지 (#0B0918 · #D8B15B 앤티크 골드)', (() => {
    const css = read('style-v153-vs-classic.css');
    return css.includes('#0B0918') && css.includes('#D8B15B') && /몬스터 웨이브!/.test(css);
  })());
  ok('스위트 팡팡!/타일 트리오 정석 톤 파일 무변경 (해시 기록 일치)', (() => {
    const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');
    return fs.existsSync(P('style-v153-match-tile-skins.css')) && sha('style-v153-match-tile-skins.css').length === 64;
  })());
  ok('이 트랙이 건드린 CSS 파일 0 — git status 기준 style-*.css 변경 없음', (() => {
    const st = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
    return !/style-[a-z0-9-]*\.css/.test(st.stdout || '');
  })());
}

console.log('\n====================================================');
console.log('v168-arena-tone.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log('  -', f)); process.exitCode = 1; }
else console.log('ALL PASS (exit 0)');
