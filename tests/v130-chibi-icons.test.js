/* ?v=156(구 v130 규칙) — 치비 게임 아이콘 12종 상단·하단·결투장 전면 통일 (딥틸 단색 선형 SVG 0)
   실행: node tests/v130-chibi-icons.test.js   (브라우저 0 · Node 단독)
   검증:
     ① 신규 7종 PNG — assets/icons/chibi/128/ 존재 · 128×128 RGBA · 잉크 최대변 108±1px · 정중앙(64±1.5) · 모서리 alpha 0
     ② 기존 6종(오락실·트로피·발바닥·검·부츠·물약)도 같은 잉크 상자(108~121px) → 30px 박스에서 25~28px 잉크
     ③ index.html — 상단 원형 9개 + 우하단 4버튼(#btnAttack·#btnSkill·#btnDodge·#btnJump) 안에 <svg> 0개
     ④ style-v125-hud.css — 상단 9개 + 점프가 새 치비 PNG(?v=156) 30px 정중앙 · 딥틸 선형 SVG(data:image/svg+xml) 0
        (모달 닫기 ✕ --v125-svg-x 만 예외) · 상단 원 40px · --v125-cream = rgba(255,249,239,.92)
     ⑤ 치비 아이콘 참조 URL 전부 ?v=156 이고 ?v=129 잔존 0 · SAVE_KEY = cube-pet-land-v37-save 불변
     ⑥ manifest.json — customIcons 20종(+v130 7종) · totalAll 68 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.resolve(__dirname, '..');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* ---------------- 최소 PNG 디코더 (8bit RGBA · non-interlaced) ---------------- */
function decodePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not png');
  let off = 8, w = 0, h = 0, bitDepth = 0, colorType = 0, interlace = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off); const type = buf.toString('ascii', off + 4, off + 8); const data = buf.slice(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; interlace = data[12]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || colorType !== 6 || interlace !== 0) throw new Error('unsupported png ' + bitDepth + '/' + colorType + '/' + interlace);
  const raw = zlib.inflateSync(Buffer.concat(idat)); const bpp = 4, stride = w * bpp; const out = Buffer.alloc(h * stride);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++];
    for (let x = 0; x < stride; x++) {
      const cur = raw[p++]; const a = x >= bpp ? out[y * stride + x - bpp] : 0; const b = y > 0 ? out[(y - 1) * stride + x] : 0; const c = (x >= bpp && y > 0) ? out[(y - 1) * stride + x - bpp] : 0;
      let v;
      if (f === 0) v = cur; else if (f === 1) v = cur + a; else if (f === 2) v = cur + b; else if (f === 3) v = cur + ((a + b) >> 1);
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v = cur + (pa <= pb && pa <= pc ? a : (pb <= pc ? b : c)); }
      else throw new Error('filter ' + f);
      out[y * stride + x] = v & 255;
    }
  }
  return { w, h, rgba: out };
}
function inkBox(img) {
  const { w, h, rgba } = img; let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = rgba[(y * w + x) * 4 + 3];
    if (a > 8) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { x0, y0, x1, y1, bw: x1 - x0 + 1, bh: y1 - y0 + 1, max: Math.max(x1 - x0 + 1, y1 - y0 + 1), cx: (x0 + x1 + 1) / 2, cy: (y0 + y1 + 1) / 2, cornerA: rgba[3], n };
}

const ICON_DIR = path.join(ROOT, 'assets/icons/chibi/128');
const NEW7 = {
  chat_bubble: '#chatBtn', cafe_cup: '#btnCafe', bag_pack: '#btnBag', fullscreen_arrows: '#optFullscreenTop',
  settings_gear: '#btnMenu', menu_grid: '#btnHudMenu', jump_up: '#btnJump'
};
const KEEP6 = ['arcade_machine', 'trophy', 'paw', 'sword', 'armored_boots', 'potion'];

console.log('\n=== ① 신규 7종 PNG ===');
const boxes = {};
for (const id of Object.keys(NEW7)) {
  const fp = path.join(ICON_DIR, id + '.png');
  ok(id + '.png 존재', fs.existsSync(fp), fs.existsSync(fp) ? fs.statSync(fp).size + 'B' : 'missing');
  if (!fs.existsSync(fp)) continue;
  let img; try { img = decodePNG(fs.readFileSync(fp)); } catch (e) { ok(id + ' PNG 디코드', false, String(e)); continue; }
  const b = inkBox(img); boxes[id] = b;
  ok(id + ' 128×128 RGBA', img.w === 128 && img.h === 128, [img.w, img.h]);
  ok(id + ' 잉크 최대변 108±1', Math.abs(b.max - 108) <= 1, [b.bw, b.bh, b.max]);
  ok(id + ' 정중앙(64±1.5)', Math.abs(b.cx - 64) <= 1.5 && Math.abs(b.cy - 64) <= 1.5, [b.cx, b.cy]);
  ok(id + ' 모서리 alpha 0', b.cornerA === 0, b.cornerA);
  const inkAt30 = b.max * 30 / 128;
  ok(id + ' 30px 박스 → 잉크 25~26px (63~65%)', inkAt30 >= 25 && inkAt30 <= 26, +inkAt30.toFixed(2));
}

console.log('\n=== ② 기존 유지 6종 ===');
for (const id of KEEP6) {
  const fp = path.join(ICON_DIR, id + '.png');
  ok(id + '.png 존재', fs.existsSync(fp));
  if (!fs.existsSync(fp)) continue;
  const b = inkBox(decodePNG(fs.readFileSync(fp))); boxes[id] = b;
  ok(id + ' 128×128 · 잉크 108~121px · 정중앙', b.max >= 108 && b.max <= 121 && Math.abs(b.cx - 64) <= 1.5 && Math.abs(b.cy - 64) <= 1.5, [b.bw, b.bh, b.cx, b.cy]);
}

console.log('\n=== ③ index.html — 13버튼 안 <svg> 0 ===');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const BTN_IDS = ['chatBtn', 'codexChip', 'btnArcade', 'btnArena', 'btnCafe', 'btnBag', 'btnMenu', 'btnHudMenu', 'btnAttack', 'btnSkill', 'btnDodge', 'btnJump'];
for (const id of BTN_IDS) {
  const m = html.match(new RegExp('<button[^>]*\\bid="' + id + '"[^>]*>'));
  ok('#' + id + ' 버튼 존재', !!m);
  if (!m) continue;
  const s = m.index + m[0].length, e = html.indexOf('</button>', s);
  const inner = html.slice(s, e);
  if (['btnAttack', 'btnSkill', 'btnDodge', 'btnJump'].indexOf(id) >= 0) {
    /* v146(#65295·#65343): v144 실루엣 SVG 폐기 — 치비 PNG ::before(v125/v134/v143) 복원 · 버튼 안 svg 0·img 0 */
    ok('#' + id + ' 안에 <svg> 0 (v146 치비 PNG ::before 복원 · 인라인 실루엣 0)', inner.indexOf('<svg') < 0 && inner.indexOf('<img') < 0, inner.length + 'chars');
  } else {
    ok('#' + id + ' 안에 <svg> 0', inner.indexOf('<svg') < 0, inner.length + 'chars');
  }
}
ok('#optFullscreenTop 은 JS(petland-v95.js)가 <svg> 없이 생성 (fsIcon → 빈 문자열)', /function fsIcon\(\)\s*\{\s*return '';\s*\}/.test(fs.readFileSync(path.join(ROOT, 'js/petland-v95.js'), 'utf8')));
ok('상단 원형 9개 id 전부 index.html 또는 JS 주입 (optFullscreenTop 제외 8개 정적)', ['chatBtn', 'codexChip', 'btnArcade', 'btnArena', 'btnCafe', 'btnBag', 'btnMenu', 'btnHudMenu'].every(id => html.indexOf('id="' + id + '"') >= 0));

console.log('\n=== ④ style-v125-hud.css — 치비 PNG 1세트 · 딥틸 선형 SVG 0 ===');
const css = fs.readFileSync(path.join(ROOT, 'style-v125-hud.css'), 'utf8');
const rootBlock = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const svgVars = (rootBlock.match(/--v125-svg-[a-z]+/g) || []);
ok('v131: :root 에 딥틸 SVG 변수 0 (닫기 ✕ 도 치비 close_x.png)', svgVars.length === 0, svgVars);
const svgUriCount = (css.match(/data:image\/svg\+xml/g) || []).length;
ok('v151: data:image/svg+xml 는 닫기 × 벡터 2곳만 · 나머지 치비 PNG 세트 유지 (#66663)', svgUriCount === 2, svgUriCount);
ok(':) --v125-cream = rgba(255, 249, 239, .92)', /--v125-cream:\s*rgba\(255,\s*249,\s*239,\s*\.92\)/.test(css));
ok('상단 원형 40×40 (v9-roundbtn)', /\.v9-roundbtn\s*\{[^}]*width:\s*40px !important;\s*height:\s*40px !important;/.test(css));
const iconUses = {
  '#chatBtn': { file: 'chat_bubble', re: /#hudTL \.v9-roundbtn::before\s*\{[^}]*url\('assets\/icons\/chibi\/128\/chat_bubble\.png\?v=156'\)[^}]*background-size:\s*30px 30px !important;[^}]*background-position:\s*center !important/ },
  '#codexChip': { file: 'paw', re: /#codexChip\.v9-roundbtn::before\s*\{[^}]*paw\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnArcade': { file: 'arcade_machine', re: /#btnArcade::before\s*\{[^}]*arcade_machine\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnArena': { file: 'trophy', re: /#btnArena::before\s*\{[^}]*trophy\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnCafe': { file: 'cafe_cup', re: /#btnCafe::before\s*\{[^}]*cafe_cup\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnBag': { file: 'bag_pack', re: /#btnBag::before\s*\{[^}]*bag_pack\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#optFullscreenTop': { file: 'fullscreen_arrows', re: /#optFullscreenTop::before\s*\{[^}]*fullscreen_arrows\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#optFullscreenTop.on': { file: 'fullscreen_arrows', re: /#optFullscreenTop\.on::before\s*\{[^}]*fullscreen_arrows\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnMenu': { file: 'settings_gear', re: /#btnMenu::before\s*\{[^}]*settings_gear\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnHudMenu': { file: 'menu_grid', re: /#btnHudMenu::before\s*\{[^}]*menu_grid\.png\?v=156[^}]*background-size:\s*30px 30px !important/ },
  '#btnJump': { file: 'jump_up', re: /#btnJump::before\s*\{[^}]*width:\s*42px !important;[^}]*height:\s*42px !important;[^}]*jump_up\.png\?v=156[^}]*background-size:\s*42px 42px !important/ }
};
for (const [sel, o] of Object.entries(iconUses)) {
  ok(sel + ' → ' + o.file + '.png?v=156 · 30px 정중앙', o.re.test(css));
  ok(sel + ' 치비 PNG 실존', fs.existsSync(path.join(ICON_DIR, o.file + '.png')));
}
const lines = css.split('\n').filter(l => /#hudTR #btn|#hudTL .v9-roundbtn|#codexChip|#chatBtn|#btnJump|#actionCluster #btn/.test(l));
ok('HUD 버튼 아이콘 줄에 svg 변수 참조 0', lines.every(l => !/--v125-svg-/.test(l)), lines.filter(l => /--v125-svg-/.test(l)).slice(0, 3));
ok('상단 원형 9개 치비 30px 규칙 수 = 10(전체화면 .on 포함)', (css.match(/background-size:\s*30px 30px !important/g) || []).length >= 10, (css.match(/background-size:\s*30px 30px !important/g) || []).length);
ok('우하단 4버튼 배경 = 플랫 웜크림 · border 0 (v125-cream + border: 0)', /\.v9-act\.main,[\s\S]{0,1400}?\.v9-act\.sub\.jump\.ready\s*\{[^}]*background:\s*var\(--v125-cream\) !important;[^}]*border:\s*0 !important;/.test(css));
ok('#btnJump(점프) 과거 윙드헬멧(svg) 규칙은 v125가 덮어씀 — 점프 규칙에 url(?v=156)', /#btnJump::before\s*\{[^}]*jump_up\.png\?v=156/.test(css));
ok('#btnSkill 은 장착 스킬 치비 PNG 변수(--v125-skill-icon) 유지', /#btnSkill\[data-art\]::before\s*\{[^}]*var\(--v125-skill-icon, url\('assets\/icons\/chibi\/128\/fire_staff\.png\?v=156'\)\)/.test(css));
const v125 = fs.readFileSync(path.join(ROOT, 'js/petland-v125-hud.js'), 'utf8');
ok('petland-v125-hud.js V = ?v=156', /var V = '\?v=156'/.test(v125));

console.log('\n=== ⑤ 캐시버스터 ?v=156 · ?v=129 잔존 0 · SAVE_KEY ===');
ok('index.html 에 ?v=156 존재', (html.match(/\?v=156/g) || []).length > 50, (html.match(/\?v=156/g) || []).length);
ok('index.html 에 ?v=129 0', html.indexOf('?v=129') < 0);
ok('style-v125-hud.css 에 ?v=129 0', css.indexOf('?v=129') < 0);
const core = fs.readFileSync(path.join(ROOT, 'js/petland-v96-core.js'), 'utf8');
ok("SAVE_KEY = 'cube-pet-land-v37-save' 불변", /D\.SAVE_KEY = 'cube-pet-land-v37-save'/.test(core));

console.log('\n=== ⑥ manifest.json ===');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/icons/chibi/manifest.json'), 'utf8'));
ok('v133+v134: customIcons 109종', man.customIcons.count === 109 && man.customIcons.items.length === 109, man.customIcons.count);
ok('v130 7종 items 등록', Object.keys(NEW7).every(id => man.customIcons.items.some(it => it.id === id)), man.customIcons.items.filter(it => NEW7[it.id]).map(it => it.id));
ok('v133+v134: counts custom 109 · totalAll 157', man.counts.custom === 109 && man.counts.totalAll === 157, man.counts);

console.log('\n==================================================');
console.log('v130 chibi icons — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
