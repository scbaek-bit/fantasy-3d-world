/* ?v=152 — 치비 90종 풀세트(신규 22종) + 점프 42px + HUD 토글/닫기/뒤로가기/도움말/카페/오락실/지도 + WSS 중복 닉네임 가드
   실행: node tests/v131-chibi-90.test.js   (브라우저 0 · Node 단독) */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.resolve(__dirname, '..');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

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
  if (bitDepth !== 8 || colorType !== 6 || interlace !== 0) throw new Error('unsupported png');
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
  const { w, h, rgba } = img; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (rgba[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { bw: x1 - x0 + 1, bh: y1 - y0 + 1, max: Math.max(x1 - x0 + 1, y1 - y0 + 1), cx: (x0 + x1 + 1) / 2, cy: (y0 + y1 + 1) / 2, cornerA: rgba[3] };
}

const ICON_DIR = path.join(ROOT, 'assets/icons/chibi/128');
const NEW22 = ['close_x', 'back_arrow', 'sound_on', 'music_note', 'map_pin', 'dice_park', 'crown_rank', 'lock_gold',
  'chevron_up', 'help_q', 'refresh_retry', 'shop_bag', 'book_dex', 'gift_box',
  'burger_gold', 'soup_bowl', 'chest_treasure', 'heart_hp', 'star_gold', 'bolt_energy', 'key_gold', 'flame_hot'];

console.log('\n=== ① 신규 22종 PNG (128×128 RGBA · 잉크 107~108 · 정중앙 · 모서리 alpha 0) ===');
for (const id of NEW22) {
  const fp = path.join(ICON_DIR, id + '.png');
  if (!ok(id + ' 존재', fs.existsSync(fp)), !fs.existsSync(fp)) continue;
  const img = decodePNG(fs.readFileSync(fp)); const b = inkBox(img);
  ok(id + ' 128×128', img.w === 128 && img.h === 128, [img.w, img.h]);
  ok(id + ' 잉크 107~108', b.max >= 107 && b.max <= 108, b.max);
  ok(id + ' 정중앙(64±1.5)', Math.abs(b.cx - 64) <= 1.5 && Math.abs(b.cy - 64) <= 1.5, [b.cx, b.cy]);
  ok(id + ' 모서리 alpha 0', b.cornerA === 0, b.cornerA);
}
ok('128 폴더 PNG = 157장(v134 jump_spring +1)', fs.readdirSync(ICON_DIR).filter(f => f.endsWith('.png')).length === 157, fs.readdirSync(ICON_DIR).filter(f => f.endsWith('.png')).length);

console.log('\n=== ② manifest — customIcons 109 · totalAll 157 (v134 +jump_spring) ===');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/icons/chibi/manifest.json'), 'utf8'));
ok('counts.custom 108', man.counts.custom === 109, man.counts.custom);
ok('counts.totalAll 156', man.counts.totalAll === 157, man.counts.totalAll);
ok('customIcons.count 108 · items 108', man.customIcons.count === 109 && man.customIcons.items.length === 109, man.customIcons.items.length);
for (const id of NEW22) {
  const it = man.customIcons.items.find(x => x.id === id);
  ok('manifest item ' + id, !!it && it.file128 === '128/' + id + '.png' && it.bytes128 === fs.statSync(path.join(ICON_DIR, id + '.png')).size);
  if (it) ok(id + ' roles 1+', Array.isArray(it.roles) && it.roles.length >= 1);
}

console.log('\n=== ③ CSS — 점프 42px · 닫기 close_x · 토글 chevron 180° · 도움말/뒤로가기/지도핀 ===');
const css = fs.readFileSync(path.join(ROOT, 'style-v125-hud.css'), 'utf8');
ok('#btnJump::before 42px · jump_up.png?v=152 · background-size 42px', /#btnJump::before\s*\{[^}]*width:\s*42px !important;[^}]*height:\s*42px !important;[^}]*jump_up\.png\?v=152[^}]*background-size:\s*42px 42px !important/.test(css));
ok('점프 30px 규칙 잔존 0', !/#btnJump::before\s*\{[^}]*width:\s*30px/.test(css));
ok('모달 닫기 ::before = 둥근 벡터 인라인 SVG × · 22px (v151 #66663 — 빨간 비트맵 close_x 폐기)', /background-image:\s*url\("data:image\/svg\+xml,[^"]*M6\.5 6\.5l11 11M17\.5 6\.5l-11 11[^"]*stroke-linecap='round'[^"]*"\) !important;\s*background-size:\s*22px 22px !important/.test(css));
ok('닫기 배경치수 22px · --v125-svg-x 제거', css.indexOf('--v125-svg-x') < 0);
ok('v151: 닫기 둥근 벡터 SVG 2곳(시트 헤더 · 오락실/단계 지도) 만 · close_x.png 0', (css.match(/data:image\/svg\+xml/g) || []).length === 2 && !/url\([^)]*close_x\.png/.test(css));
ok('#chipsToggle::before = chevron_up.png · 펼침 180°', /#chipsToggle::before\s*\{[^}]*chevron_up\.png\?v=152/.test(css) && /:not\(\.chips-collapsed\)[^{]*#chipsToggle::before\s*\{[^}]*rotate\(180deg\)/.test(css));
ok('#chipsToggle 인라인 svg 숨김', /#chipsToggle svg\.v118-chev\s*\{\s*display:\s*none !important;/.test(css));
ok('#trToggle::before = chevron_up.png · 펼침(:not(.tr-collapsed)) 180°', /#trToggle::before\s*\{[^}]*chevron_up\.png\?v=152/.test(css) && /:not\(\.tr-collapsed\)[^{]*#trToggle::before\s*\{[^}]*rotate\(180deg\)/.test(css));
ok('#trToggle svg 저장 숨김', /#trToggle svg\.v119-chev\s*\{\s*display:\s*none !important;/.test(css));
ok('매치-3 도움말 = help_q.png 28px', /#m3HelpBtn\s*\{[^}]*help_q\.png\?v=152[^}]*28px 28px/.test(css));
ok('미니게임 뒤로가기 pill ::before = back_arrow.png', /#arenaExit,#cafeExit,#dungeonExit,#arcadeQuitBtn,#pdExit,#svExit,#m3Exit,#suikaExit,#moleExit,\.v96-exit\)::before\s*\{[^}]*back_arrow\.png\?v=152/.test(css));
ok('오락실 인게임 원형 ← = back_arrow.png', /#v59Hud#v59Hud \.v59-back\s*\{[^}]*back_arrow\.png\?v=152/.test(css));
ok('지역 칩 ::before = map_pin.png 18px', /#zoneChip::before\s*\{[^}]*map_pin\.png\?v=152[^}]*18px 18px/.test(css));
ok('오락실 주사위 파크 ::before = dice_park.png 24px', /#v114ParkBtn::before\s*\{[^}]*dice_park\.png\?v=152/.test(css));
ok('스토리 미션 아이콘 스타일 .v96-storyico', /\.v96-storyico\s*\{[^}]*width:\s*17px !important/.test(css));
const usedFiles = [...css.matchAll(/assets\/icons\/chibi\/128\/([a-z_0-9]+)\.png\?v=152/g)].map(m => m[1]);
ok('CSS 치비 참조 파일 전부 실존', usedFiles.every(f => fs.existsSync(path.join(ICON_DIR, f + '.png'))), usedFiles.filter(f => !fs.existsSync(path.join(ICON_DIR, f + '.png'))));

console.log('\n=== ④ index.html — 카페컵/핫타임/뒤로가기 글리프/보물상자 ===');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok('#vipChip img = cafe_cup.png?v=152', /id="vipChip"[^>]*><img[^>]*src="assets\/icons\/chibi\/128\/cafe_cup\.png\?v=152"/.test(html));
ok('#eventChip img = flame_hot.png?v=152', /id="eventChip"[^>]*><img[^>]*src="assets\/icons\/chibi\/128\/flame_hot\.png\?v=152"/.test(html));
for (const id of ['arenaExit', 'cafeExit', 'dungeonExit', 'arcadeQuitBtn', 'pdExit', 'svExit', 'm3Exit', 'suikaExit', 'moleExit']) {
  const m = html.match(new RegExp('id="' + id + '"[^>]*>([^<]*)<'));
  ok('#' + id + ' ← 글리프 제거', !!m && m[1].indexOf('←') < 0, m && m[1]);
}
ok('gacha 보물상자 = chest_treasure.png?v=152', html.indexOf('chest_treasure.png?v=152') > 0);
ok('cafe 상점 버튼 = shop_bag.png?v=152', html.indexOf('shop_bag.png?v=152') > 0);
ok('index.html ?v=152 100+ · ?v=131 0', (html.match(/\?v=152/g) || []).length > 100 && html.indexOf('?v=131') < 0, (html.match(/\?v=152/g) || []).length);

console.log('\n=== ⑤ JS — 카페/오락실/지도/스토리 + 중복 닉네임 자동 구분 ===');
const life = fs.readFileSync(path.join(ROOT, 'js/petland-life.js'), 'utf8');
ok('카페 인기3 = burger_gold · soup_bowl · evo_candy (v131)', /atk: 'assets\/icons\/chibi\/128\/burger_gold\.png\?v=152'/.test(life) && /spd: 'assets\/icons\/chibi\/128\/soup_bowl\.png\?v=152'/.test(life) && /candy: 'assets\/icons\/chibi\/128\/evo_candy\.png\?v=152'/.test(life));
ok('ct3IconHtml 치비 PNG 반환 (이모지 🍔 제거)', /function ct3IconHtml\(kind\)\{[\s\S]{0,300}return '<img class="ct3-ic" src="' \+ src/.test(life) && life.indexOf("ct3-emoji\">🍔") < 0);
const hub = fs.readFileSync(path.join(ROOT, 'js/petland-v98-hub.js'), 'utf8');
ok('허브 랭킹 = crown_rank.png?v=152', hub.indexOf('crown_rank.png?v=152') > 0 && hub.indexOf('trophy.png?v=152" alt="" draggable="false"><span>랭킹') < 0);
const wire = fs.readFileSync(path.join(ROOT, 'js/petland-v114-wire.js'), 'utf8');
ok('허브 링크 폴백 랭킹 = crown_rank.png?v=152', wire.indexOf('crown_rank.png?v=152') > 0);
const v101 = fs.readFileSync(path.join(ROOT, 'js/petland-v101.js'), 'utf8');
ok('단계 지도 잠금 노드 = lock_gold.png?v=152 <image>', /class="v117-node-lock" href="assets\/icons\/chibi\/128\/lock_gold\.png\?v=152"/.test(v101));
ok('단계 지도 선형 자물쇠 SVG 제거', v101.indexOf('<rect x="-5.4" y="-1.4" width="10.8" height="8" rx="2.2"/>') < 0);
const sai = fs.readFileSync(path.join(ROOT, 'js/petland-story-ai.js'), 'utf8');
ok('스토리 미션 칩 = arcade_machine.png?v=152 (🎬 제거)', sai.indexOf('arcade_machine.png?v=152') > 0 && !/'🎬 ' \+ short/.test(sai));
const chibi = fs.readFileSync(path.join(ROOT, 'js/petland-v124-chibi.js'), 'utf8');
ok('UI.icon MAP lock→lock_gold · close→close_x', /lock: 'lock_gold', close: 'close_x'/.test(chibi));
const v92 = fs.readFileSync(path.join(ROOT, 'js/petland-v92.js'), 'utf8');
ok('중복 닉네임 = 차단하지 않고 자동 구분(ok:true · auto:true · ensureUniqueName)', /scope:'duplicate'/.test(v92) && /return \{ok:true,name:uniq,requested:name,auto:true,scope:'duplicate'/.test(v92) && /D\.ensureUniqueName\(name, names\)/.test(v92));
ok('중복 닉네임 차단 메시지 제거', v92.indexOf("message:'현재 연결된 친구와 같은 이름이에요.'") < 0);
ok('creatorApplyAutoName 존재 · crStart 가 자동 이름 저장', /function creatorApplyAutoName\(result\)/.test(v92) && /creatorNameResult\.auto && creatorNameResult\.name\) \? creatorNameResult\.name : draft\.nextName/.test(v92));
ok('creatorShowNameCheck invalid = scope invalid 만', /const invalid = result\?\.scope === 'invalid';/.test(v92));

console.log('\n=== ⑥ 캐시버스터 · SAVE_KEY ===');
const stale = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    if (f === 'preview' || f === 'tests' || f === 'node_modules' || f === '.git') continue;
    const fp = path.join(d, f); const st = fs.statSync(fp);
    if (st.isDirectory()) walk(fp);
    else if (/\.(html|css|js|json)$/.test(f)) { const t = fs.readFileSync(fp, 'utf8'); if (t.indexOf('?v=130') >= 0) stale.push(path.relative(ROOT, fp)); }
  }
})(ROOT);
ok('?v=130 잔존 0 (preview·tests 제외)', stale.length === 0, stale.slice(0, 5));
const core = fs.readFileSync(path.join(ROOT, 'js/petland-v96-core.js'), 'utf8');
ok("SAVE_KEY = 'cube-pet-land-v37-save' 불변", /D\.SAVE_KEY = 'cube-pet-land-v37-save'/.test(core));
const v125 = fs.readFileSync(path.join(ROOT, 'js/petland-v125-hud.js'), 'utf8');
ok("petland-v125-hud.js V = '?v=152'", /var V = '\?v=152'/.test(v125));

console.log('\n==================================================');
console.log('v131 chibi 90-set — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
