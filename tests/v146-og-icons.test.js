#!/usr/bin/env node
'use strict';
/* ============================================================================
   🖼️ v146 병렬 2 — OG 링크 미리보기(v146) + 앱 아이콘/파비콘 세트 D · 클린 엠블럼 통일
   정적(파일) 테스트. 브라우저 불필요.
   - og:image = assets/brand/og-pangpang-v146.jpg (1200×630, JPG · 카톡 캐시 회피용 새 파일명)
   - icon-180/192/512 · favicon-32/48 · favicon.ico — 100% 불투명 RGB(알파 0) · ?v=168
   - 새 AI 이미지 0 — 승인 자산(title-emblem-v145.png · v145-loading-bg-clean.png)만 조합
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}

/** minimal PNG header reader (width, height, bitDepth, colorType) */
function pngInfo(p) {
  const b = fs.readFileSync(path.join(ROOT, p));
  const sig = b.slice(0, 8).toString('latin1') === '\x89PNG\r\n\x1a\n';
  return { sig, w: b.readUInt32BE(16), h: b.readUInt32BE(20), depth: b[24], colorType: b[25], bytes: b.length };
}
function jpgInfo(p) {
  const b = fs.readFileSync(path.join(ROOT, p));
  let i = 2, w = 0, h = 0;
  while (i < b.length) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return { w, h, bytes: b.length, soi: b[0] === 0xFF && b[1] === 0xD8 };
}

const HTML = read('index.html');
const MAN = JSON.parse(read('manifest.json'));

console.log('\n=== [A] OG 링크 미리보기 ===');
ok('og:title = 팡팡 펫 월드 · PANGPANG PET WORLD', /<meta property="og:title" content="팡팡 펫 월드 · PANGPANG PET WORLD">/.test(HTML));
ok('og:image → assets/brand/og-pangpang-v146.jpg?v=168 (절대 URL)', /<meta property="og:image" content="https:\/\/scbaek-bit\.github\.io\/fantasy-3d-world\/assets\/brand\/og-pangpang-v146\.jpg\?v=168">/.test(HTML));
ok('og:image:width=1200 · og:image:height=630 · og:image:type=image/jpeg', /<meta property="og:image:width" content="1200">/.test(HTML) && /<meta property="og:image:height" content="630">/.test(HTML) && /<meta property="og:image:type" content="image\/jpeg">/.test(HTML));
ok('og:image:alt 존재', /<meta property="og:image:alt" content="[^"]+">/.test(HTML));
ok('twitter:card = summary_large_image · twitter:image = 같은 v146 이미지', /<meta name="twitter:card" content="summary_large_image">/.test(HTML) && /<meta name="twitter:image" content="https:\/\/scbaek-bit\.github\.io\/fantasy-3d-world\/assets\/brand\/og-pangpang-v146\.jpg\?v=168">/.test(HTML));
ok('옛 og:image(og-pangpang.png?v=168) 참조 0', !/og-pangpang\.png/.test(HTML));
ok('옛 파일 assets/brand/og-pangpang.png 제거됨', !exists('assets/brand/og-pangpang.png'));
ok('assets/brand/og-pangpang-v146.jpg 존재', exists('assets/brand/og-pangpang-v146.jpg'));
const J = exists('assets/brand/og-pangpang-v146.jpg') ? jpgInfo('assets/brand/og-pangpang-v146.jpg') : { w: 0, h: 0, bytes: 0 };
ok('OG 실물: JPEG SOI · 1200×630 · 경량(≤400KB)', J.soi && J.w === 1200 && J.h === 630 && J.bytes > 50000 && J.bytes <= 400000, { w: J.w, h: J.h, kb: Math.round(J.bytes / 1024) });

console.log('\n=== [B] 파비콘 · 앱 아이콘 (?v=168 · 100% 불투명 RGB) ===');
ok('index.html: rel=icon PNG 32x32 → assets/brand/favicon-32.png?v=168', /<link rel="icon" type="image\/png" sizes="32x32" href="assets\/brand\/favicon-32\.png\?v=168">/.test(HTML));
ok('index.html: rel=icon PNG 48x48 → assets/brand/favicon-48.png?v=168', /<link rel="icon" type="image\/png" sizes="48x48" href="assets\/brand\/favicon-48\.png\?v=168">/.test(HTML));
ok('index.html: rel=icon x-icon → assets/brand/favicon.ico?v=168', /<link rel="icon" type="image\/x-icon" href="assets\/brand\/favicon\.ico\?v=168">/.test(HTML));
ok('index.html: apple-touch-icon 180x180 → assets/brand/icon-180.png?v=168', /<link rel="apple-touch-icon" sizes="180x180" href="assets\/brand\/icon-180\.png\?v=168">/.test(HTML));
ok('index.html: 옛 스타 파비콘(minimap_icon_star_yellow.png) 참조 0', !/minimap_icon_star_yellow\.png/.test(HTML));
ok('index.html: manifest.json?v=168', /<link rel="manifest" href="manifest\.json\?v=168">/.test(HTML));
ok('manifest icons[] 2종 ?v=168 (192 any · 512 any · maskable 0 — v162 #68640 삼성 인터넷 스플래시 흰 박스 패딩 제거)', MAN.icons.length === 2 && MAN.icons.every(i => /\?v=168$/.test(i.src)) && MAN.icons[0].sizes === '192x192' && MAN.icons[0].purpose === 'any' && MAN.icons[1].sizes === '512x512' && MAN.icons[1].purpose === 'any' && !MAN.icons.some(i => /maskable/.test(i.purpose)), MAN.icons.map(i => i.sizes + ':' + i.purpose));
for (const [p, sz] of [['assets/brand/icon-512.png', 512], ['assets/brand/icon-192.png', 192], ['assets/brand/icon-180.png', 180], ['assets/brand/favicon-48.png', 48], ['assets/brand/favicon-32.png', 32]]) {
  const info = exists(p) ? pngInfo(p) : null;
  /* colorType 2 = RGB(알파 없음 · 100% 불투명) */
  ok(`${p}: ${sz}×${sz} · RGB(alpha 0, colorType 2)`, !!info && info.sig && info.w === sz && info.h === sz && info.colorType === 2 && info.depth === 8, info ? { w: info.w, h: info.h, ct: info.colorType } : null);
}
const ico = fs.readFileSync(path.join(ROOT, 'assets/brand/favicon.ico'));
ok('favicon.ico 존재 · ICO 매직(00 00 01 00) · 3종(16/32/48) 임베드', ico[0] === 0 && ico[1] === 0 && ico[2] === 1 && ico[3] === 0 && ico.readUInt16LE(4) === 3, { count: ico.readUInt16LE(4), bytes: ico.length });
ok('루트 favicon.ico 도 동일 파일(브라우저 자동 요청 대비)', exists('favicon.ico') && fs.readFileSync(path.join(ROOT, 'favicon.ico')).equals(ico));

console.log('\n=== [C] 기존 테스트 무접촉 확인 ===');
ok('v145 헤드 마지막 CSS 3연속(v144-cafe → v145-loading → v145-emblem-title) 뒤 v146-opening · v148-title-returning 선택 → </head> 유지', /<link rel="stylesheet" href="style-v144-cafe\.css\?v=168">\s*<link rel="stylesheet" href="style-v145-loading\.css\?v=168">\s*<link rel="stylesheet" href="style-v145-emblem-title\.css\?v=168">\s*(?:<link rel="stylesheet" href="style-v146-opening\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v148-title-returning\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v151-dungeon\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v161-layer-lock\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v163-audit-polish\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v167-ui-f6f7\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v168-worldhub-44425\.css\?v=168">\s*)?<\/head>/.test(HTML));
ok('title-emblem-v145.webp 참조 2회 유지(타이틀·로딩)', (HTML.match(/assets\/ui\/title-emblem-v145\.webp/g) || []).length === 2);
ok('색인에 title-logo.webp 참조 0 유지', (HTML.match(/assets\/brand\/title-logo\.webp/g) || []).length === 0);

console.log('\n============================================================');
console.log(`v146 og+icons test — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
