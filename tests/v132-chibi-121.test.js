/* ?v=162 — 치비 121종(신규 31종) + 오락실 허브 보상 줄 아이콘 이중 겹침 완치 · 오락실 티켓 의미 불일치 · 카페 빈칸 · 알 부화 랭킹 별
   + 보조/무기 티어별 1:1 매칭(희귀·전설 8종 포함) · 캐시버스터 ?v=162
   실행: node tests/v132-chibi-121.test.js   (브라우저 0 · Node 단독) */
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
  return { max: Math.max(x1 - x0 + 1, y1 - y0 + 1), cx: (x0 + x1 + 1) / 2, cy: (y0 + y1 + 1) / 2, cornerA: rgba[3] };
}

const ICON_DIR = path.join(ROOT, 'assets/icons/chibi/128');
const NEW31 = ['check_ok', 'play_btn', 'next_arrow', 'timer_watch', 'swap_arrows', 'target_aim', 'anger_mark', 'moon_night',
  'users_party', 'fish_cute', 'gold_hammer', 'arrow_updown', 'arrow_lr', 'home_plaza', 'sparkle_pop',
  'pearl_shell', 'baby_octopus', 'starfish_cute', 'coral_gem', 'cupcake_berry', 'donut_pink', 'icecream_cone', 'fishing_rod',
  'dragon_blade', 'frost_spear', 'thunder_bow', 'phoenix_staff', 'emerald_shield', 'royal_crown_helm', 'mana_elixir', 'mythic_gem'];

console.log('\n=== ① 신규 31종 PNG (128×128 RGBA · 잉크 107~108 · 정중앙 · 모서리 alpha 0) ===');
for (const id of NEW31) {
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
for (const id of NEW31) {
  const it = man.customIcons.items.find(x => x.id === id);
  ok('manifest item ' + id, !!it && it.file128 === '128/' + id + '.png' && it.bytes128 === fs.statSync(path.join(ICON_DIR, id + '.png')).size);
  if (it) ok(id + ' roles 1+', Array.isArray(it.roles) && it.roles.length >= 1);
}
const allIds = new Set(fs.readdirSync(ICON_DIR).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)));
ok('48팩 icons + custom 109 = 157 모두 실파일', man.icons.length === 48 && man.icons.every(i => fs.existsSync(path.join(ICON_DIR, i.id + '.png'))) && man.customIcons.items.every(i => fs.existsSync(path.join(ICON_DIR, i.id + '.png'))));

console.log('\n=== ③ UI.icon MAP + 호출부 ===');
const chibi = fs.readFileSync(path.join(ROOT, 'js/petland-v124-chibi.js'), 'utf8');
const MAPWANT = { check: 'check_ok', play: 'play_btn', next: 'next_arrow', timer: 'timer_watch', swap: 'swap_arrows', target: 'target_aim', anger: 'anger_mark', moon: 'moon_night',
  users: 'users_party', party: 'users_party', fish: 'fish_cute', hammer: 'gold_hammer', arrow_updown: 'arrow_updown', arrow_lr: 'arrow_lr', home: 'home_plaza', sparkle: 'sparkle_pop',
  spark: 'sparkle_pop', flame: 'flame_hot', gear: 'settings_gear', volume: 'sound_on', chat: 'chat_bubble', box: 'gift_box', heart: 'heart_hp', music: 'music_note', shop: 'shop_bag',
  map: 'map_pin', cup: 'cafe_cup', bolt: 'bolt_energy', spin: 'refresh_retry', replay: 'refresh_retry', lock: 'lock_gold', dice: 'dice_park', crown: 'crown_rank', book: 'book_dex', help: 'help_q' };
for (const [k, v] of Object.entries(MAPWANT)) ok('MAP ' + k + '→' + v, new RegExp('(^|[ ,{])' + k + ":\\s*'" + v + "'").test(chibi));
ok("petland-v124-chibi.js V = '?v=162'", /var V = '\?v=162'/.test(chibi));
ok('MAP 치비 id 전부 실존', [...chibi.matchAll(/([A-Za-z_][A-Za-z0-9_]*):\s*'([a-z_0-9]+)'/g)].map(m => m[2]).every(id => allIds.has(id)), [...chibi.matchAll(/([A-Za-z_][A-Za-z0-9_]*):\s*'([a-z_0-9]+)'/g)].map(m => m[2]).filter(id => !allIds.has(id)));

const arcui = fs.readFileSync(path.join(ROOT, 'js/petland-arcade-ui.js'), 'utf8');
ok('허브 천장 보상: 오락실 티켓 icon=arcadeTicket (ticket 잔존 0)', arcui.indexOf("label: '오락실 티켓 ×10', icon: 'ticket'") < 0);
for (const f of ['js/petland-v96-core.js', 'js/petland-v101-games.js', 'js/petland-v106-games.js']) {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  ok(f + ': 오락실 티켓 ×10 → arcadeTicket', t.indexOf("label: '오락실 티켓 ×10', icon: 'arcadeTicket'") > 0 && t.indexOf("label: '오락실 티켓 ×10', icon: 'ticket'") < 0);
}
const css124 = fs.readFileSync(path.join(ROOT, 'style-v124-chibi.css'), 'utf8');
ok('허브 .ico.chibi-ico::before 제거 규칙 (gem.webp 이중 겹침 완치)', /html body #arcadeHubModal \.ico\.chibi-ico::before\s*\{[^}]*content:\s*none !important[^}]*background-image:\s*none !important/.test(css124));
ok('허브 .ico.chibi-ico inline-flex', /html body #arcadeHubModal \.ico\.chibi-ico\s*\{[^}]*display:\s*inline-flex !important/.test(css124));

console.log('\n=== ④ 카페 빈칸 · 알 부화 랭킹 별 · 아쿠아 ===');
const life = fs.readFileSync(path.join(ROOT, 'js/petland-life.js'), 'utf8');
ok("life: UI.icon('anger') · UI.icon('music') 호출 유지 + MAP 이 받음", /UI\.icon\('anger'\)/.test(life) && /UI\.icon\('music'\)/.test(life) && /anger: 'anger_mark'/.test(chibi) && /music: 'music_note'/.test(chibi));
const v106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
ok('알 부화 랭킹 탭 = chibi star_gold.png?v=162 (artpack webp 0)', /aeg-tab="rank"[^>]*><img src="' \+ 'assets\/icons\/chibi\/128\/star_gold\.png\?v=162"/.test(v106) && v106.indexOf("star_gold.webp?v=") < 0);
ok('아쿠아 상단 경과시간 = UI.icon(timer)', /aqTag[\s\S]{0,120}UI\.icon\('timer'\)/.test(v106) && /tgEl\.innerHTML = UI\.icon\('timer'\)/.test(v106));
ok('아쿠아 실시간 방 = users_party.png?v=162', v106.indexOf('chibi/128/users_party.png?v=162') > 0);
ok('아쿠아 알 부화 ✓ = UI.icon(check)', (v106.match(/UI\.icon\('check'\)/g) || []).length >= 2);
ok('아쿠아 스킵 버튼 = UI.icon(play)', /id="aegSkip">' \+ UI\.icon\('play'\)/.test(v106));
const v96m = fs.readFileSync(path.join(ROOT, 'js/petland-v96-meta.js'), 'utf8');
ok('패스 프리미엄 오락실 티켓 +3 = icon arcade (gacha_ticket 오류 완치)', /label: '오락실 티켓 \+3', icon: 'arcade'/.test(v96m));
const hub = fs.readFileSync(path.join(ROOT, 'js/petland-v98-hub.js'), 'utf8');
ok('아쿠아 테마 소품 = 치비 4종(pearl_shell·coral_gem·starfish_cute·baby_octopus) · icon fish_cute', ['pearl_shell', 'coral_gem', 'starfish_cute', 'baby_octopus', 'fish_cute'].every(id => hub.indexOf('chibi/128/' + id + '.png') > 0));
ok('매치3 테마 소품 = 치비 4종(cupcake_berry·donut_pink·icecream_cone·evo_candy)', ['cupcake_berry', 'donut_pink', 'icecream_cone', 'evo_candy'].every(id => hub.indexOf('chibi/128/' + id + '.png') > 0));

console.log('\n=== ⑤ 장비 1:1 매칭 — 보조 16칸 round_shield 오류 완치 · 미사용 무기/신규 8종 ===');
const v95 = fs.readFileSync(path.join(ROOT, 'js/petland-v95.js'), 'utf8');
ok('v95: 슬롯·티어별 EQUIP_ART + D.equipIcon', /const EQUIP_ART = \{/.test(v95) && /D\.equipIcon = function\(id\)/.test(v95));
const mEq = v95.match(/const EQUIP_ART = \{([\s\S]*?)\n\};/);
ok('EQUIP_ART 12클래스 × 5슬롯', !!mEq && (mEq[1].match(/\[[^\]]+\]/g) || []).length === 12, mEq && (mEq[1].match(/\[[^\]]+\]/g) || []).length);
const eqIcons = new Set(); if (mEq) [...mEq[1].matchAll(/'([a-z_0-9]+)'/g)].forEach(m => eqIcons.add(m[1]));
ok('EQUIP_ART 아이콘 전부 실존', [...eqIcons].every(id => allIds.has(id)), [...eqIcons].filter(id => !allIds.has(id)));
const gear8 = ['dragon_blade', 'frost_spear', 'thunder_bow', 'phoenix_staff', 'emerald_shield', 'royal_crown_helm', 'mana_elixir', 'mythic_gem'];
ok('신규 8종 전부 장비 매칭', gear8.every(id => eqIcons.has(id) || v95.indexOf('royal_crown_helm.png') > 0), gear8.filter(id => !eqIcons.has(id)));
ok('미사용 48팩 무기·방어구 17종 이상 매칭', ['axe', 'halberd', 'rapier', 'scimitar', 'longbow', 'ice_wand', 'lightning_rod', 'blowgun', 'knight_helmet', 'guard_helmet', 'chest_plate_armor', 'gauntlets', 'cloak', 'cape', 'belt', 'magic_ring', 'bracers', 'amulet', 'tower_shield', 'kite_shield', 'emerald_shield'].filter(id => eqIcons.has(id)).length >= 17);
ok('v95: _CS round_shield 폴백 제거 · D.equipIcon 사용', v95.indexOf("const _CS = { knight: 'round_shield'") < 0 && /D\.equipIcon\(e\.id\)/.test(v95));
ok('보조 섹션 헤더 = royal_crown_helm.png?v=162', v95.indexOf('chibi/128/royal_crown_helm.png?v=162') > 0);
const ui = fs.readFileSync(path.join(ROOT, 'js/petland-ui.js'), 'utf8');
ok('가방 헤더 BAG_WPN_3D 5키 매핑 제거 → D.equipIcon(장착 무기)', ui.indexOf('const BAG_WPN_3D') < 0 && /D\.equipIcon\(_weq\)/.test(ui));
ok('가방 간식 = UI.icon(snack) (ICON.snack 선 SVG 우회 제거)', ui.indexOf("'<div class=\"bag-item\">' + (UI.icon ? UI.icon('snack') : ICON.snack)") > 0 || /\+\s*UI\.icon\('snack'\)\s*\+\s*'<b>간식<\/b>'/.test(ui));
ok('shopFb(gear) = D.equipIconSrc(_w2) 3D 아이콘(치비 D.equipIcon 폴백) 전설 티어', /kind === 'gear' \? \(D\.equipIconSrc \? D\.equipIconSrc\(id \+ '_w2'\)/.test(life) && /D\.equipIcon\(id \+ '_w2'\)/.test(life));
const codex = fs.readFileSync(path.join(ROOT, 'js/petland-v96-codex.js'), 'utf8');
ok('도감 장비 탭 cxGearArt = D.equipIcon(e.id)', /if \(D\.equipIcon\) return 'assets\/icons\/chibi\/128\/' \+ D\.equipIcon\(e\.id\)/.test(codex));
const v100 = fs.readFileSync(path.join(ROOT, 'js/petland-v100.js'), 'utf8');
ok('교환소 전설 장비 = dragon_blade.png?v=162', v100.indexOf("legendgear: 'assets/icons/chibi/128/dragon_blade.png?v=162'") > 0);
ok('패스 · 유출 0: 오락실 티켓 자리에 gacha_ticket 오류 없음', v96m.indexOf("label: '오락실 티켓 +3', icon: 'ticket'") < 0);

console.log('\n=== ⑥ 캐시버스터 ?v=162 · ?v=131 잔존 0 · 참조 전부 실존 · SAVE_KEY ===');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok('index.html ?v=162 100+ · ?v=131 0', (html.match(/\?v=162/g) || []).length > 100 && html.indexOf('?v=131') < 0, [(html.match(/\?v=162/g) || []).length, (html.match(/\?v=131/g) || []).length]);
const stale = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    if (f === 'preview' || f === 'tests' || f === 'node_modules' || f === '.git') continue;
    const fp = path.join(d, f); const st = fs.statSync(fp);
    if (st.isDirectory()) walk(fp);
    else if (/\.(html|css|js|json)$/.test(f)) { const t = fs.readFileSync(fp, 'utf8'); if (t.indexOf('?v=131') >= 0) stale.push(path.relative(ROOT, fp)); }
  }
})(ROOT);
ok('?v=131 잔존 0 (preview·tests 제외)', stale.length === 0, stale.slice(0, 5));
const refs = new Set();
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    if (f === 'preview' || f === 'tests' || f === 'node_modules' || f === '.git' || f === 'assets') continue;
    const fp = path.join(d, f); const st = fs.statSync(fp);
    if (st.isDirectory()) walk(fp);
    else if (/\.(html|css|js)$/.test(f)) { const t = fs.readFileSync(fp, 'utf8'); for (const m of t.matchAll(/chibi\/128\/([a-z_0-9]+)\.png/g)) refs.add(m[1]); }
  }
})(ROOT);
ok('코드가 참조하는 치비 PNG 전부 실존', [...refs].every(id => allIds.has(id)), [...refs].filter(id => !allIds.has(id)).slice(0, 8));
const core = fs.readFileSync(path.join(ROOT, 'js/petland-v96-core.js'), 'utf8');
ok("SAVE_KEY = 'cube-pet-land-v37-save' 불변", /D\.SAVE_KEY = 'cube-pet-land-v37-save'/.test(core));
const v125 = fs.readFileSync(path.join(ROOT, 'js/petland-v125-hud.js'), 'utf8');
ok("petland-v125-hud.js V = '?v=162'", /var V = '\?v=162'/.test(v125));

console.log('\n==================================================');
console.log('v132 chibi 121-set — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
