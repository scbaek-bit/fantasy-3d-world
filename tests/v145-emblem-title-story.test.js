#!/usr/bin/env node
'use strict';
/* ============================================================================
   v145 병렬 1 — D · 클린 엠블럼 타이틀 · 아름다운 3D 풍경 히어로 앵글 · 펫 무리 하단 당기기 · 스토리 동기화
   정적(파일) + 자산(PNG 알파) + 기하(화면 투영) 테스트. 브라우저 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const CHILD = require('child_process');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const OK = []; let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; OK.push('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}
const HTML = read('index.html');
const CSS145 = read('style-v145-emblem-title.css');
const CSS144 = read('style-v144-title-hud.css');
const CSS143O = read('style-v143-opening.css');
const WORLD = read('js/petland-world.js');
const V96T = read('js/petland-v96-title.js');
const EMB = read('js/petland-v145-title-emblem.js');
const FRONT = read('js/petland-frontend.js');
const PET = read('js/petland.js');
const STORY = read('js/petland-v143-story.js');
const OPEN = read('js/petland-v143-opening.js');
const CORE = read('js/petland-v96-core.js');

console.log('\n=== [A] 문법 · 로드 순서 · 안전 규칙 ===');
for (const f of ['js/petland-v145-title-emblem.js', 'js/petland-world.js', 'js/petland-v96-title.js', 'js/petland-frontend.js', 'js/petland.js', 'js/petland-v143-story.js', 'js/petland-v143-opening.js']) {
  let okc = true, err = '';
  try { CHILD.execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { okc = false; err = String(e.stderr || e).slice(0, 140); }
  ok('node --check ' + f, okc, okc ? undefined : err);
}
ok('index.html: style-v145-emblem-title.css?v=168 가 마지막 CSS (head 안 · v144 뒤)', HTML.indexOf('style-v145-emblem-title.css?v=168') > HTML.indexOf('style-v144-title-hud.css?v=168') && HTML.indexOf('style-v145-emblem-title.css?v=168') < HTML.indexOf('</head>'));
ok('index.html: js/petland-v145-title-emblem.js?v=168 로드 · v144 3D 압출 로고 모듈 제거', /<script src="js\/petland-v145-title-emblem\.js\?v=168"><\/script>/.test(HTML) && !/petland-v144-title3d/.test(HTML) && !fs.existsSync(path.join(ROOT, 'js/petland-v144-title3d.js')));
{ const _src = [...HTML.matchAll(/<script src="([^"??]+)/g)].map(m => m[1]);
  ok('스크립트 src 중복 0 · v145-title-emblem 정확히 1회', _src.filter(s => s === 'js/petland-v145-title-emblem.js').length === 1 && new Set(_src).size === _src.length, { n: _src.length }); }
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
ok('AI 신규 이미지 0 — 사용자 확정 엠블럼 자산만 사용 (#titleEmblem src)', /<img id="titleEmblem" class="title-emblem" src="assets\/ui\/title-emblem-v145\.webp"/.test(HTML) && (HTML.match(/assets\/ui\/title-emblem-v145\.(webp|png)/g) || []).length >= 1);

console.log('\n=== [B] D · 클린 엠블럼 자산 — 슬레이트 배경 투명 분리 ===');
const PNG = fs.readFileSync(path.join(ROOT, 'assets/ui/title-emblem-v145.png'));
const WEBP = fs.readFileSync(path.join(ROOT, 'assets/ui/title-emblem-v145.webp'));
ok('title-emblem-v145.png: 808×549 · 8bit RGBA (colorType 6)', PNG.slice(1, 4).toString('latin1') === 'PNG' && PNG.readUInt32BE(16) === 808 && PNG.readUInt32BE(20) === 549 && PNG[24] === 8 && PNG[25] === 6, [PNG.readUInt32BE(16), PNG.readUInt32BE(20), PNG[25]]);
ok('title-emblem-v145.webp: RIFF/WEBP · 경량 (20~300KB)', WEBP.slice(0, 4).toString('latin1') === 'RIFF' && WEBP.slice(8, 12).toString('latin1') === 'WEBP' && WEBP.length > 20000 && WEBP.length < 300000, { bytes: WEBP.length });
ok('title-emblem-v145.png: 경량 PNG (50KB~900KB)', PNG.length > 50000 && PNG.length < 900000, { bytes: PNG.length });
/* PNG 첫 줄(scanline 0)을 풀어 좌상단 픽셀 알파 = 0 (배경 투명) 확인 — 첫 픽셀은 필터 종류와 무관하게 raw 값 */
(function () {
  try {
    let off = 8, idat = [];
    while (off < PNG.length) { const len = PNG.readUInt32BE(off); const type = PNG.slice(off + 4, off + 8).toString('latin1'); if (type === 'IDAT') idat.push(PNG.slice(off + 8, off + 8 + len)); off += 12 + len; }
    const raw = zlib.inflateSync(Buffer.concat(idat));
    const bpp = 4, stride = 808 * bpp + 1;
    const cornerA = raw[1 + 3];                       /* (0,0) alpha */
    /* 우상단 (807,0): 필터 복원 — Sub(1)/None(0)/Average(3)/Paeth(4) 모두 좌→우 누적 */
    const ft = raw[0]; let prev = [raw[1], raw[2], raw[3], raw[4]];
    for (let x = 1; x <= 807; x++) {
      const cur = [raw[1 + x * 4], raw[2 + x * 4], raw[3 + x * 4], raw[4 + x * 4]];
      for (let c = 0; c < 4; c++) {
        let v = cur[c];
        if (ft === 1) v = (v + prev[c]) & 255;
        else if (ft === 3) v = (v + ((prev[c] + 0) >> 1)) & 255;
        else if (ft === 4) v = (v + prev[c]) & 255;
        cur[c] = v;
      }
      prev = cur;
    }
    ok('투명 분리 확인 — 좌상단(0,0) · 우상단(807,0) 알파 0 (슬레이트 배경 제거)', cornerA === 0 && prev[3] === 0, { cornerA, topRightA: prev[3], stride, raw0: raw[0] });
  } catch (e) { ok('투명 분리 확인 — PNG 알파 디코드', false, String(e.message || e)); }
})();
ok('index.html: 엠블럼 808×549 · alt · fetchpriority high', /<img id="titleEmblem"[^>]*alt="PANGPANG PET WORLD — 팡팡 펫 월드"[^>]*width="808" height="549"[^>]*fetchpriority="high"/.test(HTML));
ok('index.html: 엠블럼 아래 세계관 리본 .title-motto', /<span class="title-motto" aria-hidden="true">햇살 왕국 · 펫들의 놀이터<\/span>/.test(HTML));
ok('기존 오프닝 평면 CSS 로고 숨김 유지 (v144)', /#openingScr \.pp-logo,\s*html body #titleScr #openingScr \.pp-logo \* \{ display: none !important; \}/.test(CSS144));

console.log('\n=== [C] 타이틀 엠블럼 · 골드 시작 버튼 · 상단 바 안전 여백 ===');
ok('CSS145: 엠블럼 표시 (v144 hidden 덮어씀 · width min(68vw,300px) · 다크 드롭 섀도 2겹 · 발광/블룸 0)', CSS145.includes('html body #titleScr .gds-brand.title-logo-wrap {') && CSS145.includes('visibility: visible !important; opacity: 1 !important;') && CSS145.includes('width: min(68vw, 300px) !important;') && CSS145.includes('filter: drop-shadow(0 3px 2px rgba(5, 16, 30, .58)) drop-shadow(0 10px 16px rgba(5, 16, 30, .44));') && !/html body #titleScr \.title-emblem \{[^}]*(blur|brightness|saturate|text-shadow)/.test(CSS145));
ok('CSS145: 숨쉬기 + 기울기 패럴랙스 (v145EmblemIdle · --v145-rx/--v145-ry) · 오프닝 2.2초 팝 · 저사양 정적', CSS145.includes('@keyframes v145EmblemIdle') && CSS145.includes('rotateX(calc(var(--v145-rx, 0deg)') && CSS145.includes('rotateY(calc(var(--v145-ry, 0deg)') && CSS145.includes('animation: v145EmblemPop .66s cubic-bezier(.2, 1.45, .36, 1) 2.2s both;') && CSS145.includes('html body #titleScr.pp-on.pp-low .title-emblem { opacity: 1 !important; animation: none !important; transform: none; }'));
ok('CSS145: 오프닝 중 엠블럼 wrap 보임 (v143 opening hidden 덮어씀) · 모션 최소화 정적', CSS145.includes('html body #titleScr.pp-on .gds-brand.title-logo-wrap { visibility: visible !important; opacity: 1 !important; }') && CSS145.includes('html body #titleScr .title-emblem { animation: none !important; transform: none !important; }'));
ok('EMB: 기울기 패럴랙스 ±3°/±4.5° · 0.08 lerp · 타이틀 벗어나면 리셋 · 무접촉(래핑 없음)', EMB.includes('const MAXY = 3.0, MAXX = 4.5;') && EMB.includes('st.cx += (st.tx - st.cx) * 0.08;') && EMB.includes('--v145-ry') && EMB.includes('--v145-rx') && EMB.includes('function reset()') && EMB.includes("app.mode === 'title'") && !/W\.updateTitle\s*=|_origUpdateTitle/.test(EMB));
ok('EMB: pointermove/touchmove 패시브 바인딩 · V145.emblem API(info/setTilt/reset)', EMB.includes("window.addEventListener('pointermove', onPointer") && EMB.includes("window.addEventListener('touchmove', onPointer") && EMB.includes('V145.emblem = {') && EMB.includes('setTilt: function'));
ok('CSS145: 우상단 전체화면·소리 — 상태 바 아래 top: max(48px, env(safe-area-inset-top) + 18px) · right 14+safe', CSS145.includes('top: max(48px, calc(env(safe-area-inset-top, 0px) + 18px)) !important;') && CSS145.includes('right: calc(14px + env(safe-area-inset-right, 0px)) !important;'));
ok('CSS145: 시작하기! — 딥틸+골드 D · 클린 엠블럼 세트 (#65437 · #1C727A→#0F4B53→#0A3439 · 앤티크 골드 이중 테두리 #B97C1C/#F5D17A · 골드 입체 밑단 0 5px 0 #A66E16 · 0 8px 0 #6B4408 · 탭 스쿼시)', CSS145.includes('background: linear-gradient(180deg, #1C727A 0%, #0F4B53 52%, #0A3439 100%) !important;') && CSS145.includes('border: 2px solid #B97C1C !important;') && CSS145.includes('border: 1.5px solid rgba(245, 209, 122, .80);') && CSS145.includes('0 5px 0 #A66E16, 0 8px 0 #6B4408, 0 13px 18px rgba(4, 14, 18, .50) !important;') && CSS145.includes('transform: translateY(4px) scale(.985) !important;') && CSS145.includes('height: 62px !important;') && CSS145.includes("font-family: 'Jalnan'") && !CSS145.includes('#FFB017'));
ok('CSS145: 우상단 전체화면·소리 버튼 — 딥틸 유리 rgba(10,56,62,0.88) + 얇은 골드 림 #E5BE66 + 크림/골드 아이콘 #FFE7A3 (#65447)', CSS145.includes('background: rgba(10, 56, 62, 0.88) !important;') && CSS145.includes('border: 1.5px solid #E5BE66 !important;') && CSS145.includes('color: #FFE7A3 !important;') && CSS145.includes('html body #titleScr .gds-title-toolbar .gds-icon-button svg') && CSS145.includes("stroke='%23FFE7A3'") && !/html body #titleScr \.gds-title-toolbar[^}]*var\(--cln-glass\)/.test(CSS145));
ok('시작하기! 문구 — index 초기값 · frontend(신규/이어하기) · petland 리셋 라벨', /<span id="titleStartLabel">시작하기!<\/span>/.test(HTML) && FRONT.includes("returning?'이어하기':'시작하기!'") && PET.includes("textContent = '시작하기!'"));
ok('CSS145: 하단 어두운 그라데이션 최소화 (투명 23%~66% · 최하단 .26)', CSS145.includes('rgba(6, 20, 44, .30) 0%') && CSS145.includes('rgba(6, 20, 44, 0) 23%, rgba(6, 20, 44, 0) 66%') && CSS145.includes('rgba(6, 20, 44, .26) 100%'));
ok('CSS145: 짧은 화면(360×640) 엠블럼 min(64vw,260px) · 버튼 58px', CSS145.includes('@media (max-height: 680px) and (max-aspect-ratio: 4/5)') && CSS145.includes('width: min(64vw, 260px) !important; margin-top: 26px !important;') && CSS145.includes('height: 58px !important; font-size: 23px !important;'));

console.log('\n=== [D] 아름다운 3D 풍경 히어로 앵글 — 하늘·구름·언덕·성·오락실 ===');
ok('WORLD: W.TITLE_V145 — camZ 13.0 · camY 1.8 · fov 50 · lookZ -4.0 · pitchRad(1.26° + 2.7°×k)', WORLD.includes('camZ: 13.0, camY: 1.8, fov: 50, lookZ: -4.0,') && WORLD.includes('pitchRad: function (asp) { const k = Math.max(0, Math.min(1, (asp - 0.46) / 0.10)); return (1.26 + 2.7 * k) * Math.PI / 180; }'));
ok('WORLD: W.titleCamera — 낮은 히어로 앵글(portrait) · 가로는 기존 구도 · lookAt = camY - tan(pitch)×(camZ-lookZ)', WORLD.includes('W.titleCamera = function (T, t) {') && WORLD.includes('T.cam.lookAt(Math.sin(t * 0.3) * 0.12, V.camY - Math.tan(pitch) * (V.camZ - V.lookZ), V.lookZ);') && WORLD.includes('T.cam.fov = V.fov; T.cam.aspect = asp; T.cam.updateProjectionMatrix();'));
ok('WORLD: 하늘·안개·조명 — makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]) · Fog(0xc4e6ff,82,240) · 주광 0.90 · 반구 0.34', WORLD.includes('sc.fog = new THREE.Fog(0xc4e6ff, 82, 240);') && WORLD.includes('sc.add(makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]));') && WORLD.includes('new THREE.DirectionalLight(0xfff0cc, 0.90)') && WORLD.includes('new THREE.HemisphereLight(0xdcefff, 0x5f9e46, 0.34)'));
ok('WORLD: 뭉게구름 puffCloud 9덩이 — MeshBasic white · toneMapped=false (ACES 압축 없이 순백)', WORLD.includes('const puffCloud = (x, y, z, s, seed) =>') && WORLD.includes('new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })') && WORLD.includes('cloudMat.toneMapped = false;') && (WORLD.match(/puffCloud\(c\[0\], c\[1\], c\[2\], c\[3\], c\[4\]\)/g) || []).length === 1 && WORLD.includes('[-7.0, 6.3, -42, 1.7, 0.4], [7.2, 6.0, -43, 1.6, 1.3]'));
ok('WORLD: 초록 언덕 8개 (hill() · sRGB→linear 변환 srgb())', WORLD.includes('const srgb = (hex) =>') && WORLD.includes('const hill = (x, y, z, sx, sy, sz, ci) =>') && (WORLD.match(/hill\(\s*-?[\d.]+,\s*-?[\d.]+,\s*-?[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*\d\);/g) || []).length >= 8);
ok('WORLD: kk-pack 사전 로드에 성·오락실 건물 추가 (building_castle_green · building_market_green)', WORLD.includes("'building_castle_green', 'building_market_green'") && WORLD.includes('putAt(\'building_castle_green\'') && WORLD.includes('putAt(\'building_market_green\'') && WORLD.includes('putAt(\'building_windmill_green\''));
ok('WORLD: ARCADE 마퀴 간판 (CanvasTexture · Luckiest Guy) + 꽃밭 InstancedMesh 96', WORLD.includes("x.strokeText('ARCADE', 256, 68)") && WORLD.includes('T.arcadeSign = sign;') && WORLD.includes('new THREE.InstancedMesh(fGeo, fMat, fN)') && WORLD.includes('const fN = 96;'));
ok('WORLD: 분수대 과노출 해소 — srgb(0xb5aa92)/srgb(0x91866f) · 물 srgb(0x2aa6e0)', WORLD.includes('color: srgb(0xb5aa92)') && WORLD.includes('color: srgb(0x91866f)') && WORLD.includes('color: srgb(0x2aa6e0)'));
ok('WORLD: 타이틀 노출 1.0 고정 · 컷신 중 유지', WORLD.includes('if (!(D.V96 && D.V96.cut && D.V96.cut.active)) renderer.toneMappingExposure = 1.0;'));

console.log('\n=== [E] 펫 무리 하단 당기기 — 전경 3열(3·5·6) + 신나는 놀이 애니메이션 ===');
const petBlock = WORLD.slice(WORLD.indexOf('const layout = [', WORLD.indexOf('W.buildTitleScene')), WORLD.indexOf('const SB ='));
const petKeys = [...petBlock.matchAll(/\['([a-z]+)',\s*-?[\d.]+,\s*[\d.]+,\s*-?[\d.]+,\s*[\d.]+\]/g)].map(m => m[1]);
ok('WORLD: 펫 14종 레이아웃 유지 (cat·bunny·fox…koala) · 앞줄 3마리 높이 0.60/0.58', petKeys.length === 14 && petKeys.join(',') === 'cat,bunny,fox,dog,chick,penguin,pig,cow,deer,panda,bee,crab,tiger,koala' && petBlock.includes("['cat', -0.72, 6.3, 0.20, 0.60]") && petBlock.includes("['bunny', 0, 6.3, -0.10, 0.58]"), petKeys.length);
ok('WORLD: 앞줄 z 6.3 · 가운데 z 3.9 · 뒤 z 1.5 (카메라 13.0 쪽 전경)', petBlock.includes("['dog', -1.45, 3.9,") && petBlock.includes("['deer', -1.65, 1.5,"));
ok('WORLD: 놀이 사이클 roam → roll/spin → trick → dance (졸기 sleep 없음)', WORLD.includes("const act = cyc < 1.8 ? 'roam' : cyc < 2.7 ? (i % 2 === 0 ? 'roll' : 'spin') : cyc < 3.4 ? 'trick' : cyc < 4.3 ? 'dance' : 'roam';") && !WORLD.includes("'sleep' : 'roam'") && WORLD.includes("if (act === 'roll')") && WORLD.includes("else if (act === 'spin')") && WORLD.includes("else if (act === 'dance')"));
ok('WORLD: 하트·음표·별 이모트 (roll/spin/trick/dance 시작 + roam 말풍선)', WORLD.includes("W.titleEmote(i % 2 ? 'music' : 'star', x, y + 0.90, z)") && WORLD.includes("W.titleEmote(i % 3 === 0 ? 'heart' : 'music', x, y + 0.90, z)") && WORLD.includes("W.titleEmote(i % 2 ? 'heart' : 'star', x, y + 0.95, z)") && WORLD.includes("W.titleEmote(['heart', 'star', 'faceHappy', 'music', 'exclamation'][i % 5], x, y + 0.95, z)"));
ok('WORLD: 색종이 밝은 축제 색 (골드·코랄·틸·핑크·하늘) 26장', WORLD.includes('const cN = 26;') && WORLD.includes('0xffd24a, 0xff7a6b, 0x2ec4b6, 0xffffff, 0xff9ad5, 0x7cc8ff') && WORLD.includes('srgb(cCols[i % cCols.length])'));
ok('V96T: 세로 formation 3열 [0,1,2]/[3..7]/[8..13] · z 6.3/3.9/1.5 · 가로는 기존 3열', V96T.includes('{ idx: [0, 1, 2], z: 6.3, spread: 0.72 * kx },') && V96T.includes('{ idx: [3, 4, 5, 6, 7], z: 3.9, spread: 0.70 * kx },') && V96T.includes('{ idx: [8, 9, 10, 11, 12, 13], z: 1.5, spread: 0.66 * kx }') && V96T.includes('const land = asp > 1.15;') && V96T.includes('const kx = clamp(asp / 0.462, 1, 1.9);'));
ok('V96T: 카메라 → W.titleCamera 위임 (기존 6.35 높이 내려다보기 제거)', V96T.includes("if (typeof W.titleCamera === 'function') W.titleCamera(T, t);") && !V96T.includes('6.35 + Math.sin(t * 0.9) * 0.05'));

console.log('\n=== [F] 기하 검산 — 390×844 · 360×640 (지평선·엠블럼·툴바·펫 발끝 vs 시작 버튼) ===');
const FOV = 50, TANV = Math.tan(FOV * Math.PI / 360), CAMZ = 13.0, CAMY = 1.8;
const pitchOf = (asp) => { const k = Math.max(0, Math.min(1, (asp - 0.46) / 0.10)); return (1.26 + 2.7 * k) * Math.PI / 180; };
function frame(w, h) {
  const asp = w / h, pitch = pitchOf(asp);
  const ndcOfGround = (z) => { const d = CAMZ - z; const ang = Math.atan(CAMY / d) - pitch; return -Math.tan(ang) / TANV; };
  const yPx = (ndc) => (1 - ndc) / 2 * h;
  const horizonNdc = Math.tan(pitch) / TANV, horizonPx = yPx(horizonNdc);
  const halfW = (z) => (CAMZ - z) * TANV * asp;
  const short = h <= 680;
  const embW = Math.min((short ? 0.64 : 0.68) * w, short ? 260 : 300), embH = embW * 549 / 808;
  const embTop = 76 + (short ? 26 : 30), embBottom = embTop + embH;
  const toolbarBottom = 48 + 46;
  const btnTop = short ? 472 : 674;   /* 실측(probe): 390×844 674 · 360×640 472 (pp-pulse 포함) */
  return { asp, pitch, horizonPx, embTop, embBottom, toolbarBottom, btnTop, yPx, halfW,
    feet: { front: yPx(ndcOfGround(6.3)), mid: yPx(ndcOfGround(3.9)), back: yPx(ndcOfGround(1.5)) } };
}
for (const [w, h] of [[390, 844], [360, 640]]) {
  const f = frame(w, h);
  ok(w + '×' + h + ': 툴바(48..94) 아래로 엠블럼 시작 (top ' + f.embTop.toFixed(0) + ' > ' + f.toolbarBottom + ')', f.embTop > f.toolbarBottom + 4);
  ok(w + '×' + h + ': 지평선 ' + f.horizonPx.toFixed(0) + 'px > 엠블럼 하단 ' + f.embBottom.toFixed(0) + 'px (하늘·풍경 띠 확보)', f.horizonPx - f.embBottom >= 8, { gap: +(f.horizonPx - f.embBottom).toFixed(1) });
  ok(w + '×' + h + ': 펫 발끝 앞 ' + f.feet.front.toFixed(0) + ' < 가운데 ' + f.feet.mid.toFixed(0) + ' < 뒤 ' + f.feet.back.toFixed(0) + ' < 시작 버튼 상단 ' + f.btnTop, f.feet.front < f.btnTop - 8 && f.feet.mid < f.feet.front - 20 && f.feet.back < f.feet.mid - 20, f.feet);
  ok(w + '×' + h + ': 앞줄이 가운데 줄 발끝(' + f.feet.mid.toFixed(0) + ')을 다 가리지 않음 (앞줄 머리 높이 ≈ ' + (f.feet.front - 0.60 / 6.7 / (2 * TANV) * h * 1.06).toFixed(0) + 'px < ' + f.feet.mid.toFixed(0) + ')', f.feet.front - 0.60 / 6.7 / (2 * TANV) * h * 1.06 < f.feet.mid - 6);
  const kx = Math.max(1, Math.min(1.9, f.asp / 0.462));
  const fits = (spreadMul, n, z, petHalf) => ((n - 1) / 2) * spreadMul * kx + petHalf <= f.halfW(z);
  ok(w + '×' + h + ': 3열 모두 화면 폭 안 (앞 0.72·3 · 가운데 0.70·5 · 뒤 0.66·6)', fits(0.72, 3, 6.3, 0.34) && fits(0.70, 5, 3.9, 0.30) && fits(0.66, 6, 1.5, 0.28), { halfFront: +f.halfW(6.3).toFixed(2), halfMid: +f.halfW(3.9).toFixed(2), halfBack: +f.halfW(1.5).toFixed(2) });
}

console.log('\n=== [G] 스토리 1~5장 · 오프닝 세계관 동기화 (왕관 엠블럼 · 햇살 왕국 · 펫들의 놀이터 · 오락실 아케이드) ===');
ok('STORY: 1~5장 제목 동기화', STORY.includes("title: '햇살 왕국의 왕관 엠블럼'") && STORY.includes("title: '바람 부는 초록 언덕'") && STORY.includes("title: '디저트 카페 & 오락실 아케이드'") && STORY.includes("title: '고대 대성당 던전'") && STORY.includes("title: '별빛 결전'"));
ok('STORY: 부제·장소에 햇살 왕국 · 펫들의 놀이터 · 오락실 아케이드', STORY.includes("subtitle: '햇살 왕국 · 펫들의 놀이터가 시작되는 광장'") && STORY.includes("place: '햇살 왕국 · 팡팡 광장'") && STORY.includes("subtitle: '카페 & 오락실 아케이드 · 달콤함과 소동이 가득'") && STORY.includes("subtitle: '별구름 성채 · 햇살 왕국의 밤하늘 너머 마지막 싸움'"));
ok('STORY: 오프닝·클리어 대사 — 왕관 엠블럼 · 햇살 왕국 · 오락실 아케이드 · 펫들의 놀이터', STORY.includes("'왕관 엠블럼이 반짝! 여기는 펫들과 모험가가 함께 노는 햇살 왕국이야.'") && STORY.includes("'오락실 아케이드 불빛도 반짝반짝! 오늘은 어느 게임부터 해 볼까?'") && STORY.includes("'별을 삼킨 그림자 왕이 기다린다. 3페이즈 격전 — 왕관 엠블럼의 힘으로 별빛을 되찾자!'") && STORY.includes("'별을 삼킨 그림자 왕은 물러갔고, 햇살 왕국과 펫들의 놀이터에 평화가 돌아왔어. 축제를 즐겨!'"));
ok('STORY: 옛 제목 잔재 0 (팡팡 광장의 첫 친구 · 오락실 대소동 · 바람 부는 들판)', !STORY.includes('팡팡 광장의 첫 친구') && !STORY.includes('오락실 대소동') && !STORY.includes('바람 부는 들판'));
ok('STORY: 5장 모두 open 2줄 · clear 2줄 · 보상·목표 로직 유지 (열림/닫힘 구조 불변)', (STORY.match(/open: \[/g) || []).length === 5 && (STORY.match(/clear: \[/g) || []).length === 5 && (STORY.match(/goals: \[/g) || []).length === 5 && (STORY.match(/kind: 'title'/g) || []).length === 5);
ok('OPEN: v145 세계관 주석 동기화 (왕관 엠블럼 · 햇살 왕국 · 펫들의 놀이터) · 타임라인 상수 TL 유지', OPEN.includes('v145 세계관 동기화') && OPEN.includes('왕관 엠블럼') && OPEN.includes('햇살 왕국 · 펫들의 놀이터') && OPEN.includes('IMPACT0: 2200') && OPEN.includes('END: 5400'));
ok('CSS145: 리본 .title-motto (꼭짓점/칩 규격 — padding 4/13 · line-height 1.35) · 오프닝 3.8초 등장(v145MottoIn)', CSS145.includes('html body #titleScr .title-motto {') && CSS145.includes('padding: 4px 13px !important;') && CSS145.includes('font-size: 12px !important;') && CSS145.includes('line-height: 1.35 !important;') && CSS145.includes('animation: v145MottoIn .42s cubic-bezier(.2, 1.35, .4, 1) 3.8s both;'));

console.log('\n============================================================');
console.log('v145 emblem title story test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
