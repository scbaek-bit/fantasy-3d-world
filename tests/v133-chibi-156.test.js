/* ?v=153 — 치비 156종 풀세트(신규 35종: core8 · cafe11 · fish8 · legend8) + 카페 12종 전면 치비화 · ITEM_PNG 8종 · 아쿠아 물고기 8종 · 전설 장비 8종 · 오락실 허브 타이포 여유
   실행: node tests/v133-chibi-156.test.js   (브라우저 0 · Node 단독) */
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
const CORE8 = ['gold_candy', 'spicy_grill', 'buff_ticket', 'aura_shard', 'upgrade_stone', 'furniture_gift', 'ticket_class', 'ticket_name'];
const CAFE11 = ['cafe_latte', 'cafe_cake', 'cafe_waffle', 'cafe_parfait', 'cafe_tea', 'cafe_croissant', 'cafe_macchiato', 'cafe_muffin', 'cafe_bubbletea', 'cafe_pudding', 'cafe_sandwich'];
const FISH8 = ['fish_clown', 'fish_puffer', 'sea_turtle', 'whale_cute', 'seahorse_gold', 'jellyfish_pink', 'crab_red', 'shark_mini'];
const LEGEND8 = ['shadow_scythe', 'holy_hammer', 'wind_dagger', 'star_wand', 'golden_armor', 'wing_boots', 'angel_ring', 'phoenix_shield'];
const NEW35 = [...CORE8, ...CAFE11, ...FISH8, ...LEGEND8];

console.log('\n=== ① 신규 35종 PNG (128×128 RGBA · 잉크 104~108 · 정중앙 · 모서리 alpha 0) ===');
for (const id of NEW35) {
  const fp = path.join(ICON_DIR, id + '.png');
  if (!ok(id + ' 존재', fs.existsSync(fp)), !fs.existsSync(fp)) continue;
  const img = decodePNG(fs.readFileSync(fp)); const b = inkBox(img);
  ok(id + ' 128×128', img.w === 128 && img.h === 128, [img.w, img.h]);
  ok(id + ' 잉크 104~108', b.max >= 104 && b.max <= 108, b.max);
  ok(id + ' 정중앙(64±1.5)', Math.abs(b.cx - 64) <= 1.5 && Math.abs(b.cy - 64) <= 1.5, [b.cx, b.cy]);
  ok(id + ' 모서리 alpha 0', b.cornerA === 0, b.cornerA);
}
ok('128 폴더 PNG = 157장(v134 jump_spring +1)', fs.readdirSync(ICON_DIR).filter(f => f.endsWith('.png')).length === 157, fs.readdirSync(ICON_DIR).filter(f => f.endsWith('.png')).length);

console.log('\n=== ② manifest — customIcons 109 · totalAll 157 (v134 +jump_spring) ===');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/icons/chibi/manifest.json'), 'utf8'));
ok('counts.custom 108', man.counts.custom === 109, man.counts.custom);
ok('counts.totalAll 156', man.counts.totalAll === 157, man.counts.totalAll);
ok('customIcons.count 108 · items 108', man.customIcons.count === 109 && man.customIcons.items.length === 109, man.customIcons.items.length);
for (const id of NEW35) {
  const it = man.customIcons.items.find(x => x.id === id);
  ok('manifest item ' + id, !!it && it.file128 === '128/' + id + '.png' && it.bytes128 === fs.statSync(path.join(ICON_DIR, id + '.png')).size);
  if (it) ok(id + ' roles 1+', Array.isArray(it.roles) && it.roles.length >= 1);
}
const allIds = new Set(fs.readdirSync(ICON_DIR).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)));

console.log('\n=== ③ UI.icon MAP (?v=153) ===');
const chibi = fs.readFileSync(path.join(ROOT, 'js/petland-v124-chibi.js'), 'utf8');
ok("petland-v124-chibi.js V = '?v=153'", /var V = '\?v=153'/.test(chibi));
ok('wave → buff_ticket', /(^|[ ,{])wave:\s*'buff_ticket'/.test(chibi) && !/wave:\s*'gacha_ticket'/.test(chibi));
ok('aura → aura_shard', /(^|[ ,{])aura:\s*'aura_shard'/.test(chibi) && !/aura:\s*'crystal_orb'/.test(chibi));
for (const k of ['gold_candy', 'goldcandy', 'spicy_grill', 'buff_ticket', 'aura_shard', 'upgrade_stone', 'scroll', 'furniture_gift', 'ticket_class', 'ticket_name', 'icecream_cone', 'cafe_latte', 'cafe_bubbletea', 'cafe_sandwich', 'fish_clown', 'crab_red', 'shadow_scythe', 'phoenix_shield', 'golden_armor']) {
  ok('MAP key ' + k, new RegExp('(^|[ ,{])' + k + ":\\s*'[a-z_0-9]+'").test(chibi));
}
ok('MAP 치비 id 전부 실존', [...chibi.matchAll(/([A-Za-z_][A-Za-z0-9_]*):\s*'([a-z_0-9]+)'/g)].map(m => m[2]).every(id => allIds.has(id)), [...chibi.matchAll(/([A-Za-z_][A-Za-z0-9_]*):\s*'([a-z_0-9]+)'/g)].map(m => m[2]).filter(id => !allIds.has(id)));

console.log('\n=== ④ 카페 메뉴 12종 CAFE_MENU + CAFE_ORDERS 전면 치비 ===');
const v100 = fs.readFileSync(path.join(ROOT, 'js/petland-v100.js'), 'utf8');
const world = fs.readFileSync(path.join(ROOT, 'js/petland-world.js'), 'utf8');
const cafeIds = ['cafe_latte', 'cafe_cake', 'cafe_waffle', 'cafe_parfait', 'cafe_tea', 'cafe_croissant', 'cafe_macchiato', 'icecream_cone', 'cafe_muffin', 'cafe_bubbletea', 'cafe_pudding', 'cafe_sandwich'];
const cafeKo = ['라떼', '케이크', '와플', '파르페', '티', '크루아상', '마키아또', '아이스크림', '머핀', '버블티', '푸딩', '샌드위치'];
cafeIds.forEach((id, i) => {
  ok('CAFE_MENU ' + id + ' ?v=153', v100.indexOf('assets/icons/chibi/128/' + id + '.png?v=153') > 0, id);
  ok('CAFE_ORDERS img ' + id + ' ?v=153', world.indexOf("img: 'assets/icons/chibi/128/" + id + ".png?v=153'") > 0, id);
});
ok('CAFE_MENU 12칸 ko 유지', cafeKo.every(k => v100.indexOf("', '" + k + "']") > 0));
ok("world 주문 배지 '?v=87' 결합 제거", world.indexOf("v.order.img + '?v=87'") < 0 && world.indexOf('const src = v.order.img;') > 0);
const oldCafe = /cafe-latte|cafe-cake|cafe-waffle|cafe-parfait|cafe-tea\.|cafe-croissant|cafe-macchiato|cafe-icecream|cafe-muffin|cafe-boba|cafe-pudding|cafe-sandwich/;
for (const f of ['js/petland-v100.js', 'js/petland-world.js', 'js/petland-life.js', 'index.html']) {
  ok('구 카페 2D 경로 잔존 0 ' + f, !oldCafe.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
}

console.log('\n=== ⑤ ITEM_PNG 8종 + 소비처 정합 ===');
ok("ITEM_PNG.scroll → upgrade_stone.png?v=153", v100.indexOf("scroll: 'assets/icons/chibi/128/upgrade_stone.png?v=153'") > 0);
ok("ITEM_PNG.decor → furniture_gift.png?v=153", v100.indexOf("decor: 'assets/icons/chibi/128/furniture_gift.png?v=153'") > 0);
ok("ITEM_PNG.goldcandy → gold_candy.png?v=153", v100.indexOf("goldcandy: 'assets/icons/chibi/128/gold_candy.png?v=153'") > 0);
ok("ITEM_PNG.clsChange → ticket_class.png?v=153", v100.indexOf("clsChange: 'assets/icons/chibi/128/ticket_class.png?v=153'") > 0);
ok("ITEM_PNG.nameChange → ticket_name.png?v=153", v100.indexOf("nameChange: 'assets/icons/chibi/128/ticket_name.png?v=153'") > 0);
for (const k of ['spicy_grill', 'buff_ticket', 'aura_shard']) ok('ITEM_PNG.' + k + ' 추가', v100.indexOf(k + ": 'assets/icons/chibi/128/" + k + ".png?v=153'") > 0);
const oldItem = /item-upgrade-stone|item-gem-pack|item-gold-evo-candy|item-ticket-class|item-ticket-name/;
for (const f of ['js/petland-v100.js', 'js/petland-life.js', 'js/petland-v96-meta.js', 'js/petland-v105.js', 'js/petland-arcade-park.js', 'js/petland-retention.js', 'index.html']) {
  ok('구 아이템 경로 잔존 0 ' + f, !oldItem.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
}
const life = fs.readFileSync(path.join(ROOT, 'js/petland-life.js'), 'utf8');
ok('SHOP_TICKET_ART chibi 2종', life.indexOf("clsChange: 'assets/icons/chibi/128/ticket_class.png?v=153'") > 0 && life.indexOf("nameChange: 'assets/icons/chibi/128/ticket_name.png?v=153'") > 0);
ok('SHOP_FB.ticket chibi', /ticket: 'assets\/icons\/chibi\/128\/ticket_class\.png\?v=153'/.test(life));
ok('SHOP_DISH_FB 3종 chibi', ['burger_gold', 'spicy_grill', 'soup_bowl'].every(id => life.indexOf("'" + 'assets/icons/chibi/128/' + id + ".png?v=153'") > 0 || life.indexOf("'assets/icons/chibi/128/" + id + ".png?v=153'") > 0));
ok("thumbHtml dish = 치비 고정", /kind === 'gear' \|\| kind === 'ticket' \|\| kind === 'dish'/.test(life));
ok('SHOP_GEAR_ART legend8 반영(rogue wind_dagger · paladin holy_hammer · witch star_wand)', life.indexOf('wind_dagger.png') > 0 && life.indexOf('holy_hammer.png') > 0 && life.indexOf('star_wand.png') > 0);
const ui = fs.readFileSync(path.join(ROOT, 'js/petland-ui.js'), 'utf8');
ok("ui.js 황금 사탕 = UI.icon('gold_candy') 2곳", (ui.match(/UI\.icon\('gold_candy'\)/g) || []).length >= 2 && ui.indexOf("UI.icon('crown')") < 0);
ok("ui.js 가방 요리 spicy→spicy_grill", /spicy: 'spicy_grill'/.test(ui));
const codex = fs.readFileSync(path.join(ROOT, 'js/petland-v96-codex.js'), 'utf8');
ok("codex 황금 사탕 = UI.icon('gold_candy')", codex.indexOf("UI.icon('gold_candy')") > 0 && codex.indexOf("UI.icon('crown')") < 0);
ok('codex crab 폴백 = crab_red.png?v=153', codex.indexOf("crab: 'assets/icons/chibi/128/crab_red.png?v=153'") > 0);
const v96m = fs.readFileSync(path.join(ROOT, 'js/petland-v96-meta.js'), 'utf8');
ok('I3.crown = gold_candy.png?v=153', /crown: 'assets\/icons\/chibi\/128\/gold_candy\.png\?v=153'/.test(v96m));
ok('I3.scroll = upgrade_stone.png?v=153', /scroll: 'assets\/icons\/chibi\/128\/upgrade_stone\.png\?v=153'/.test(v96m));
ok('I3.furniture = furniture_gift.png?v=153 + decor icon furniture', /furniture: 'assets\/icons\/chibi\/128\/furniture_gift\.png\?v=153'/.test(v96m) && v96m.indexOf("ko: '진귀 카페 가구',  icon: 'furniture'") > 0);
ok('_LG_IMG[6] = gold_candy.png?v=153', v96m.indexOf("6: 'assets/icons/chibi/128/gold_candy.png?v=153'") > 0);
const v105 = fs.readFileSync(path.join(ROOT, 'js/petland-v105.js'), 'utf8');
ok('LOOT_DEF scroll/goldcandy chibi', v105.indexOf("scroll:    { icon: 'assets/icons/chibi/128/upgrade_stone.png?v=153'") > 0 && v105.indexOf("goldcandy: { icon: 'assets/icons/chibi/128/gold_candy.png?v=153'") > 0);
ok('arcade-park evoGold chibi', fs.readFileSync(path.join(ROOT, 'js/petland-arcade-park.js'), 'utf8').indexOf("evoGold:     'assets/icons/chibi/128/gold_candy.png?v=153'") > 0);
ok('retention evoGold chibi', fs.readFileSync(path.join(ROOT, 'js/petland-retention.js'), 'utf8').indexOf("icon: 'assets/icons/chibi/128/gold_candy.png?v=153'") > 0);
const css109 = fs.readFileSync(path.join(ROOT, 'style-v109-clean.css'), 'utf8');
ok('가방 ::before 황금 사탕 = gold_candy.png?v=153', css109.indexOf("bag-item:nth-child(3)::before{ background-image:url('assets/icons/chibi/128/gold_candy.png?v=153'); }") > 0);
ok('가방 ::before 버프 티켓 = buff_ticket.png?v=153', css109.indexOf("bag-item:nth-child(8)::before{ background-image:url('assets/icons/chibi/128/buff_ticket.png?v=153'); }") > 0);
ok('가방 ::before 전설 오라 = aura_shard.png?v=153', css109.indexOf("bag-item:nth-child(9)::before{ background-image:url('assets/icons/chibi/128/aura_shard.png?v=153'); }") > 0);
ok('가방 ::before 구 crown/festival_ticket/gem 잔존 0', css109.indexOf("bag-item:nth-child(3)::before{ background-image:url('assets/artpack/extras/crown.webp')") < 0 && css109.indexOf('festival_ticket.webp') < 0 && css109.indexOf("nth-child(9)::before{ background-image:url('assets/icons/chibi/128/gem.png") < 0);

console.log('\n=== ⑥ legend8 — EQUIP_ART 전설·신화 장비 8종 1:1 ===');
const v95 = fs.readFileSync(path.join(ROOT, 'js/petland-v95.js'), 'utf8');
const mEq = v95.match(/const EQUIP_ART = \{([\s\S]*?)\n\};/);
ok('EQUIP_ART 12클래스 × 5슬롯', !!mEq && (mEq[1].match(/\[[^\]]+\]/g) || []).length === 12, mEq && (mEq[1].match(/\[[^\]]+\]/g) || []).length);
const eqIcons = new Set(); if (mEq) [...mEq[1].matchAll(/'([a-z_0-9]+)'/g)].forEach(m => eqIcons.add(m[1]));
ok('legend8 8종 전부 EQUIP_ART 매칭', LEGEND8.every(id => eqIcons.has(id)), LEGEND8.filter(id => !eqIcons.has(id)));
const gear8 = ['dragon_blade', 'frost_spear', 'thunder_bow', 'phoenix_staff', 'emerald_shield', 'mana_elixir', 'mythic_gem'];
ok('v132 gear8 유지', gear8.every(id => eqIcons.has(id)), gear8.filter(id => !eqIcons.has(id)));
ok('EQUIP_ART 아이콘 전부 실존', [...eqIcons].every(id => allIds.has(id)), [...eqIcons].filter(id => !allIds.has(id)));
ok('legend8 이름-아이콘 일치(바람 쌍단검·성스러운 망치·별 마법봉·영웅의 황금 갑옷·불사조 방패·하늘 날개 부츠·천사 반지)', ['바람 쌍단검', '성스러운 망치', '별 마법봉', '영웅의 황금 갑옷', '불사조 방패', '하늘 날개 부츠', '천사 반지'].every(k => v95.indexOf(k) > 0));

console.log('\n=== ⑦ fish8 — 3D 아쿠아 도감·순위·허브 소품 ===');
const v106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
ok('AQ_CHIBI 7종 매핑', /const AQ_CHIBI = \{ clownfish: 'fish_clown', puffer: 'fish_puffer', turtle: 'sea_turtle', whale_shark: 'whale_cute', seahorse: 'seahorse_gold', jelly: 'jellyfish_pink', shark: 'shark_mini' \}/.test(v106));
ok('aqSpThumbHtml cb 치비 분기', /if \(d\.cb\) \{/.test(v106) && v106.indexOf("assets/icons/chibi/128/' + d.cb + '.png'") > 0);
ok('내 물고기 탭 = fish_clown.png?v=153', v106.indexOf('assets/icons/chibi/128/fish_clown.png?v=153') > 0);
const hub = fs.readFileSync(path.join(ROOT, 'js/petland-v98-hub.js'), 'utf8');
ok('허브 아쿠아 props 에 fish8 포함(4종+)', ['fish_clown', 'fish_puffer', 'sea_turtle', 'crab_red'].every(id => hub.indexOf('chibi/128/' + id + '.png') > 0));
ok('허브 아쿠아 pool 에 fish8 8종 전부', FISH8.every(id => hub.indexOf('chibi/128/' + id + '.png') > 0));
ok('FISH8 전부 MAP 치비 id 로 등재', FISH8.every(id => new RegExp('(^|[ ,{])' + id + ":\\s*'" + id + "'").test(chibi)));

console.log('\n=== ⑧ 오락실 허브 타이포 여유 (실기기 43821·#62175) ===');
ok('헤더 제목 line-height 1.25 · gap 4px', /#arcadeHubModal#arcadeHubModal \.sheet-head \.sheet-title\{ gap:4px!important; line-height:1\.25!important;/.test(hub));
ok('헤더 부제목 line-height 1.35', /#arcadeHubModal#arcadeHubModal \.sheet-head \.sheet-title span\{ line-height:1\.35!important; \}/.test(hub));
ok('카드 제목 line-height 1.25', /v98-badge\[class\*="b-"\]\{ line-height:1\.25!important;/.test(hub));
ok('카드 부제목 line-height 1.35', /\.v98-qtag\{ line-height:1\.35!important; \}/.test(hub));
ok('별 줄 line-height 1.35', /\.v98-chips \.v98-chip\{ line-height:1\.35!important; \}/.test(hub));
ok('카드 헤더 세로 gap 4px', /\.v98-info\{ gap:4px!important; \}/.test(hub));
ok('테마 블록 제목·부제목 gap 4px · line-height 1.35', /\.v117-theme-tx\{ gap:4px!important; \}/.test(hub) && /\.v117-theme-tx b\{ line-height:1\.35!important; \}/.test(hub) && /\.v117-theme-tx small\{ line-height:1\.35!important; \}/.test(hub));

console.log('\n=== ⑨ 캐시버스터 ?v=153 · ?v=132 잔존 0 · SAVE_KEY 불변 ===');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok('index.html ?v=153 100+ · ?v=132 0', (html.match(/\?v=153/g) || []).length > 100 && html.indexOf('?v=132') < 0, [(html.match(/\?v=153/g) || []).length, html.indexOf('?v=132')]);
const stale = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    if (f === 'preview' || f === 'tests' || f === 'node_modules' || f === '.git' || f === 'weapons') continue; /* v134: weapons/manifest.json 은 기준 버전(?v=132) 명시 문구만 있음 */
    const fp = path.join(d, f); const st = fs.statSync(fp);
    if (st.isDirectory()) walk(fp);
    else if (/\.(html|css|js|json)$/.test(f)) { const t = fs.readFileSync(fp, 'utf8'); if (t.indexOf('?v=132') >= 0) stale.push(path.relative(ROOT, fp)); }
  }
})(ROOT);
ok('?v=132 잔존 0 (preview·tests 제외)', stale.length === 0, stale.slice(0, 5));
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
ok("petland-v125-hud.js V = '?v=153'", /var V = '\?v=153'/.test(v125));

console.log('\n==================================================');
console.log('v133 chibi 156-set — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
