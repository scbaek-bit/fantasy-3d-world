#!/usr/bin/env node
'use strict';
/* ============================================================================
   v148 병렬 1 — 실기기 44001 저장 있는 유저(이어하기) 타이틀 슬림 재설계
                 + 초기 스플래시 녹색 바탕 (#65720) + 앱 아이콘 금빛 원형 림 제거 (#65907)
                 + #66063 플랫 슬림 버튼 패밀리(이어하기/처음부터 시작/시작하기)
   정적(파일) 테스트. 브라우저 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}

const HTML = read('index.html');
const CSS = read('style-v148-title-returning.css');
const MAN = JSON.parse(read('manifest.json'));
const CORE = read('js/petland-v96-core.js');
const UI = read('js/petland-ui.js');

function pngInfo(p) {
  const b = fs.readFileSync(path.join(ROOT, p));
  return { sig: b.slice(0, 8).toString('latin1') === '\x89PNG\r\n\x1a\n', w: b.readUInt32BE(16), h: b.readUInt32BE(20), depth: b[24], colorType: b[25], bytes: b.length };
}
/* RGB(8bit · colorType 2) PNG 전수 디코드 — 필터 0~4 복원 */
function decodeRGB(p) {
  const b = fs.readFileSync(path.join(ROOT, p));
  let off = 8; const idat = [];
  while (off < b.length) { const len = b.readUInt32BE(off); const type = b.slice(off + 4, off + 8).toString('latin1'); if (type === 'IDAT') idat.push(b.slice(off + 8, off + 8 + len)); off += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), bpp = 3, stride = w * bpp;
  const out = Buffer.alloc(w * h * 3);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)];
    const line = Buffer.from(raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (ft === 1) v = (v + a) & 255;
      else if (ft === 2) v = (v + up) & 255;
      else if (ft === 3) v = (v + ((a + up) >> 1)) & 255;
      else if (ft === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c)) & 255; }
      line[i] = v;
    }
    line.copy(out, y * stride); prev = line;
  }
  return { w, h, px: (x, y) => { const i = (y * w + x) * 3; return [out[i], out[i + 1], out[i + 2]]; } };
}

console.log('\n=== [A] 불변 · 로드 순서 ===');
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
ok('style-v148-title-returning.css 존재 · index.html 마지막 CSS (v146-opening 뒤 · </head> 앞) · 링크 1회', exists('style-v148-title-returning.css') && HTML.indexOf('style-v148-title-returning.css?v=162') > HTML.indexOf('style-v146-opening.css?v=162') && HTML.indexOf('style-v148-title-returning.css?v=162') < HTML.indexOf('</head>') && (HTML.match(/style-v148-title-returning\.css/g) || []).length === 1);
ok('CSS 중괄호 균형', (CSS.match(/\{/g) || []).length === (CSS.match(/\}/g) || []).length, [(CSS.match(/\{/g) || []).length, (CSS.match(/\}/g) || []).length]);

console.log('\n=== [B] 스플래시 딥틸 바탕 (v148 #65720 → v162 #68640·44242 딥틸 일체화) ===');
ok('index.html <meta name="theme-color" content="#0D454C">', /<meta name="theme-color" content="#0D454C">/.test(HTML));
ok('index.html head 인라인 초기 배경 (#0D454C) — 첫 스타일시트보다 먼저', /<style id="v148SplashBg">html,html body\{background:#0D454C !important\}<\/style>/.test(HTML) && HTML.indexOf('v148SplashBg') < HTML.indexOf('style.css?v=162'));
ok('manifest.json background_color · theme_color = #0D454C (아이콘 가장자리 실측 딥틸)', MAN.background_color === '#0D454C' && MAN.theme_color === '#0D454C', [MAN.background_color, MAN.theme_color]);
ok('CSS: #loading.gds-loading 배경 #0D454C !important · color-scheme light only 유지', /html body #loading\.gds-loading \{\s*background: #0D454C !important;\s*color-scheme: light only !important;\s*\}/.test(CSS));
ok('CSS: .gds-loading-art 이미지 로드 전 바탕 #0D454C + webp cover', /html body #loading \.gds-loading-art \{\s*background: #0D454C url\("assets\/ui\/loading-bg-v145\.webp"\) center center \/ cover no-repeat !important;\s*\}/.test(CSS));
ok('CSS: 로딩 끝나면 기존 웜크림(#F5EFE4) 복원 (html:has(#loading.done))', CSS.includes('html:has(#loading.done),') && CSS.includes('html:has(#loading.done) body { background-color: #F5EFE4 !important; }'));
ok('index.html <meta name="color-scheme" content="light only"> 유지', HTML.includes('<meta name="color-scheme" content="light only">'));

console.log('\n=== [C] 타이틀 슬림 재설계 (44001) ===');
ok('엠블럼 컴팩트 — width min(60vw,264px) · margin-top 18px', CSS.includes('width: min(60vw, 264px) !important;') && CSS.includes('margin: 18px auto 0 !important;'));
ok('우상단 ↗↙/🔊 38×38 · radius 13 · 아이콘 15px', CSS.includes('width: 38px !important; height: 38px !important;') && CSS.includes('border-radius: 13px !important;') && CSS.includes('.gds-full-icon svg { width: 15px !important; height: 15px !important; }'));
ok('하단 메뉴 그리드 (좌 reset / 우 start / 아래 replay) · width calc(100vw - 20px) · align-self center', CSS.includes('display: grid !important;') && CSS.includes('grid-template-columns: auto minmax(0, 1fr) !important;') && CSS.includes('width: calc(100vw - 20px) !important; max-width: 372px !important;') && CSS.includes('align-self: center !important; margin: 0 0 2px !important;'));
ok('세이브 정보 칩 — 한 줄 반투명 딥틸 미니 알약 (12px · rgba(9,34,56,.80) · 골드 테두리)', CSS.includes('background: rgba(9, 34, 56, .80) !important;') && CSS.includes('border: 1px solid rgba(255, 207, 90, .70) !important;') && CSS.includes('flex-direction: row !important;') && CSS.includes('font-size: 12px !important; font-weight: 400 !important; line-height: 1.25 !important;') && CSS.includes('content: "·";'));
ok('`오프닝 다시 보기` 미니 칩 — 26px · 12px · 두 버튼 전체 그룹 정중앙 (grid-column 1/-1 · justify-content center)', CSS.includes('grid-row: 3 !important; grid-column: 1 / -1 !important; justify-content: center !important;') && CSS.includes('height: 26px !important; min-height: 0 !important;') && CSS.includes('font-size: 12px !important; font-weight: 400 !important; line-height: 1.3 !important;'));

console.log('\n=== [D] #66063 두 버튼 100% 동일 패밀리 (플랫 슬림 46px · radius 14) ===');
ok('주 버튼 `이어하기/시작하기`: height 46 · radius 14 · #0F555D · 1.5px #D9B45B · 0 2px 0 #09363B · #FFF3CF', CSS.includes('height: 46px !important; min-height: 0 !important; padding: 0 18px !important;') && CSS.includes('border-radius: 14px !important;') && CSS.includes('background: #0F555D !important; background-image: none !important;') && CSS.includes('border: 1.5px solid #D9B45B !important;') && CSS.includes('box-shadow: 0 2px 0 #09363B !important;') && CSS.includes('color: #FFF3CF !important;'));
ok('주 버튼 장식 전부 제거 — 광택 스윕(::before) · 내부 금선/코너 다이아(::after, url) content none', /#btnStart\.title-start\.gds-action::before,\s*html body \.gds-title #btnStart\.title-start\.gds-action::after \{ content: none !important; display: none !important; background: none !important; border: 0 !important; \}/.test(CSS) && !/url\(/.test(CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("assets\/ui\/loading-bg-v145\.webp"\)/g, '')));
ok('보조 버튼 `처음부터 시작`: height 46 · radius 14 · #FFF6E3 · 1.5px #0E4B52 · 0 2px 0 rgba(9,54,59,.22) · #0E4B52 글씨', CSS.includes('height: 46px !important; min-height: 46px !important; max-height: 46px !important;') && CSS.includes('border: 1.5px solid #0E4B52 !important; border-radius: 14px !important;') && CSS.includes('background: #FFF6E3 !important; background-image: none !important;') && CSS.includes('color: #0E4B52 !important;') && CSS.includes('box-shadow: 0 2px 0 rgba(9, 54, 59, 0.22) !important;'));
ok('신규 유저(`시작하기!`) — :has(#btnTitleReset[hidden]) → 1행 정중앙 + 같은 46px 플랫 버튼', CSS.includes('.gds-title-menu:has(#btnTitleReset[hidden]) #btnStart.title-start.gds-action {') && CSS.includes('grid-row: 1 !important; grid-column: 1 / -1 !important;'));
ok('petland-ui.js 소리/무음 SVG aria-hidden (버튼 aria-label 이 접근성 이름 유지)', (UI.match(/viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9\.5h3\.5L12 5\.5v13l-4\.5-4H4z"/g) || []).length === 2);

console.log('\n=== [E] 앱 아이콘 — 금빛 원형 림 제거 · 딥틸 라디얼(#14626A→#0D454C) + 바깥 평탄 · 엠블럼 (#65907 · v162 #68640) ===');
for (const [p, sz] of [['assets/brand/icon-512.png', 512], ['assets/brand/icon-192.png', 192], ['assets/brand/icon-180.png', 180], ['assets/brand/favicon-48.png', 48], ['assets/brand/favicon-32.png', 32]]) {
  const info = pngInfo(p);
  const im = decodeRGB(p);
  const c = sz / 2;
  const ring = sz >= 180 ? [im.px(Math.round(c - 0.46 * sz), Math.round(c)), im.px(Math.round(c), Math.round(c - 0.46 * sz)), im.px(Math.round(c + 0.46 * sz), Math.round(c))] : [];
  const ringOk = ring.every((q) => q[0] < 60 && q[0] - q[2] < 25);
  const corner = im.px(1, 1);
  const cornerOk = Math.abs(corner[0] - 13) <= 4 && Math.abs(corner[1] - 69) <= 5 && Math.abs(corner[2] - 76) <= 5;
  ok(`${p}: ${sz}×${sz} · RGB(colorType 2) · 원형 림 자리 비금색(teal) · 모서리 ≈ #0D454C(아이콘 가장자리 평탄 딥틸)`, info.w === sz && info.h === sz && info.colorType === 2 && info.depth === 8 && ringOk && cornerOk, { corner, ring });
}
{
  const im = decodeRGB('assets/brand/icon-512.png');
  const inner = im.px(256, 72), mid = im.px(256, 250), corner = im.px(1, 1);
  /* 라디얼: 안쪽 배경(r≈0.72 반지름)이 바깥 평탄 모서리(#0D454C)보다 밝은 딥틸 — 바깥 10% 는 평탄 딥틸로 블렌드 */
  ok('icon-512 딥틸 그라데이션 — 안쪽 배경(256,72) 이 모서리 평탄(#0D454C)보다 밝은 딥틸 · 모서리 4곳 전부 평탄 (경계 0)',
    inner[1] > corner[1] + 6 && inner[0] > corner[0] + 1 && corner.join() === '13,69,76' && im.px(511, 511).join() === '13,69,76', { inner, mid, corner });
  const ico = fs.readFileSync(path.join(ROOT, 'assets/brand/favicon.ico'));
  ok('favicon.ico — ICO 매직 · 3종(16/32/48) · 루트 favicon.ico 동일', ico[0] === 0 && ico[1] === 0 && ico[2] === 1 && ico[3] === 0 && ico.readUInt16LE(4) === 3 && fs.readFileSync(path.join(ROOT, 'favicon.ico')).equals(ico));
}

console.log('\n============================================================');
console.log('v148 title returning test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
