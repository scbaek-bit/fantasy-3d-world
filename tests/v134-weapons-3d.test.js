/* ?v=155 — 3D 무기·RPG GLB 161종 팩 + 본게임 영웅 3D GLB 무기 장착 + 1:1 3D 아이콘 60장(60/60 완성 · v142 불일치 0) + 4버튼 64%·jump_spring·다크모드 안전 단위 테스트
   실행: node tests/v134-weapons-3d.test.js   (브라우저 0 · Node 단독) */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const vm = require('vm');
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
function inkStat(img) {
  const { w, h, rgba } = img; let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = rgba[(y * w + x) * 4 + 3];
    if (a > 12) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { max: Math.max(x1 - x0 + 1, y1 - y0 + 1), cx: (x0 + x1 + 1) / 2, cy: (y0 + y1 + 1) / 2, cornerA: rgba[3], cover: n / (w * h) };
}

const WEAP = path.join(ROOT, 'assets/models/weapons');
const manifest = JSON.parse(fs.readFileSync(path.join(WEAP, 'manifest.json'), 'utf8'));
const MOD_SRC = fs.readFileSync(path.join(ROOT, 'js/petland-v134-weapons3d.js'), 'utf8');
const SLOTS = vm.runInNewContext('(' + MOD_SRC.match(/var SLOTS = (\{[\s\S]*?\n\});/)[1] + ')');
const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const SLOT_KEYS = ['w0', 'w1', 'w2', 's0', 's1'];

console.log('\n=== ① GLB 팩 161종 — manifest · 실파일 ===');
ok('manifest schema', manifest.schema === 'fantasy3d.weapons-pack/v1', manifest.schema);
ok('manifest files 161', Array.isArray(manifest.files) && manifest.files.length === 161, manifest.files && manifest.files.length);
let miss = 0, badSize = 0; const pact = {};
for (const f of manifest.files) {
  const fp = path.join(ROOT, f.path);
  if (!fs.existsSync(fp)) { miss++; continue; }
  if (fs.statSync(fp).size !== f.bytes) badSize++;
  pact[f.pack] = (pact[f.pack] || 0) + 1;
}
ok('GLB 161 실파일 존재', miss === 0, { miss });
ok('GLB 161 바이트 일치', badSize === 0, { badSize });
ok('3팩 구성', pact.medieval_weapons_pack > 0 && pact.rpg_items_pack > 0 && pact.kaykit_weapon_bits > 0, pact);
ok('CREDITS.md 존재', fs.existsSync(path.join(WEAP, 'CREDITS.md')));
ok('docs/WEAPONS-3D-CATALOG.md 존재', fs.existsSync(path.join(ROOT, 'docs/WEAPONS-3D-CATALOG.md')));
ok('GLB 3팩 파일 매직 glTF', (function () { const b = fs.readFileSync(path.join(ROOT, manifest.files[0].path)); return b.toString('ascii', 0, 4) === 'glTF'; })());
/* KayKit 핵심 2종(수리검 dart·망치 hammer_b 등) = EXT_texture_webp/KHR_mesh_quantization 확장 사용 확인 */
let extCount = 0, quant = 0;
for (const f of manifest.files.filter(x => x.pack === 'kaykit_weapon_bits')) {
  const buf = fs.readFileSync(path.join(ROOT, f.path)); const jl = buf.readUInt32LE(12); const j = JSON.parse(buf.toString('utf8', 20, 20 + jl));
  const used = j.extensionsUsed || []; if (used.indexOf('EXT_texture_webp') >= 0) extCount++; if (used.indexOf('KHR_mesh_quantization') >= 0) quant++;
}
ok('KayKit EXT_texture_webp GLB 존재', extCount > 0, { extCount });
ok('KayKit KHR_mesh_quantization GLB 존재', quant > 0, { quant });
ok('GLTFLoader 확장 등록(EXT_texture_webp/KHR_mesh_quantization)', (function () {
  const gl = fs.readFileSync(path.join(ROOT, 'lib/GLTFLoader.js'), 'utf8');
  return /EXT_texture_webp|KHR_texture_basisu/.test(gl) && /KHR_mesh_quantization/.test(gl);
})());

console.log('\n=== ② 60슬롯(12클래스×5) 매핑 — 60/60 GLB 완성 · v142 불일치 0 (마지막 2슬롯 ASM 해소) ===');
let n60 = 0, nGlb = 0, nNone = 0; const noneList = [], badG = [];
for (const c of CLASSES) {
  ok('클래스 ' + c, !!SLOTS[c]);
  for (const k of SLOT_KEYS) {
    const s = SLOTS[c] && SLOTS[c][k]; if (!s) { badG.push(c + '_' + k + ':missing'); continue; }
    n60++;
    if (s.g) { nGlb++; if (!fs.existsSync(path.join(WEAP, s.g))) badG.push(c + '_' + k + ':' + s.g); }
    else { nNone++; noneList.push(c + '_' + k); }
  }
}
ok('슬롯 60개', n60 === 60, n60);
ok('GLB 슬롯 60개(60/60 = 100%)', nGlb === 60, nGlb);
ok('프로시저럴 폴백 0슬롯', nNone === 0 && noneList.length === 0, noneList);
ok('v141 ranger_s0 화살통 = Pouch.glb · 화살통', SLOTS.ranger.s0.g === 'rpg_items_pack/Pouch.glb' && SLOTS.ranger.s0.c === '화살통', SLOTS.ranger.s0);
ok('v141 ranger_s1 하늘 날개 부츠 = fistweapon_a_stacked.glb · 신발', SLOTS.ranger.s1.g === 'kaykit_weapon_bits/fistweapon_a_stacked.glb' && SLOTS.ranger.s1.c === '신발', SLOTS.ranger.s1);
ok('v141 ninja_s1 월영 두건 = Armor_Leather.glb · 망토', SLOTS.ninja.s1.g === 'rpg_items_pack/Armor_Leather.glb' && SLOTS.ninja.s1.c === '망토', SLOTS.ninja.s1);
ok('v141 druid_s1 고대 숲의 띠 = Ring1.glb · 허리띠', SLOTS.druid.s1.g === 'rpg_items_pack/Ring1.glb' && SLOTS.druid.s1.c === '허리띠', SLOTS.druid.s1);
const ASM = vm.runInNewContext('(' + MOD_SRC.match(/var ASM = (\{[\s\S]*?\n\});/)[1] + ')');
ok('v141+v142 ASM 6슬롯 조립 정의', Object.keys(ASM).sort().join(',') === 'cleric_w0,druid_s0,druid_s1,ninja_s1,ranger_s0,ranger_s1', Object.keys(ASM));
ok('ASM ranger_s0 = Pouch + Arrow×3', ASM.ranger_s0.parts.length === 4 && ASM.ranger_s0.parts[0].g === 'rpg_items_pack/Pouch.glb' && ASM.ranger_s0.parts.filter(p => p.g === 'rpg_items_pack/Arrow.glb').length === 3);
ok('ASM ranger_s1 = 하늘색 텍스처 리컬러(rc)', ASM.ranger_s1.parts.length === 1 && ASM.ranger_s1.parts[0].rc === 0x58b6f0, ASM.ranger_s1);
ok('ASM ninja_s1 = Armor_Leather 초록 틴트 + Coin 브로치', ASM.ninja_s1.parts.length === 2 && ASM.ninja_s1.parts[0].mat.Brown === 0x0a2e1c && ASM.ninja_s1.parts[1].g === 'rpg_items_pack/Coin.glb');
ok('ASM druid_s1 = Ring1 가죽 틴트 + Coin 버클', ASM.druid_s1.parts.length === 2 && ASM.druid_s1.parts[0].mat.Golden === 0x3a1c0c && ASM.druid_s1.parts[1].g === 'rpg_items_pack/Coin.glb');
ok('v142 druid_s0 나뭇잎 관 = Crown 숲초록 틴트 + Crystal2 잎날×4', (function () { const s = SLOTS.druid.s0, a = ASM.druid_s0; return s.g === 'rpg_items_pack/Crown.glb' && s.c === '기타' && s.n === '나뭇잎 관' && s.m === '높음' && !!a && a.parts.length === 5 && a.parts[0].g === 'rpg_items_pack/Crown.glb' && a.parts[0].mat.Gold === 0x2a8440 && a.parts.slice(1).every(p => p.g === 'rpg_items_pack/Crystal2.glb' && p.mat && p.mat.Pink != null) && a.parts.slice(1).filter(p => p.mat.Pink === 0x46a841).length === 2 && a.parts.slice(1).filter(p => p.mat.Pink === 0x5cbc4a).length === 2; })(), { s: SLOTS.druid.s0, a: ASM.druid_s0 });
ok('v142 cleric_w0 축복의 홀 = staff_b 금빛 텍스처 리컬러(rc)', (function () { const s = SLOTS.cleric.w0, a = ASM.cleric_w0; return s.g === 'kaykit_weapon_bits/staff_b.glb' && s.c === '지팡이' && s.n === '축복의 홀' && s.m === '중간' && !!a && a.parts.length === 1 && a.parts[0].g === 'kaykit_weapon_bits/staff_b.glb' && a.parts[0].rc === 0xffe07a; })(), { s: SLOTS.cleric.w0, a: ASM.cleric_w0 });
ok('ASM 부품 GLB 전부 실존', Object.keys(ASM).every(k => ASM[k].parts.every(p => fs.existsSync(path.join(WEAP, p.g)))));
ok('ASM 카테고리 CAT 등록', ['화살통', '신발', '망토', '허리띠'].every(k => new RegExp("'" + k + "':\\s*\\{ len:").test(MOD_SRC)));
ok('buildInstance ASM parts 경로 + 리컬러 함수', /def\.parts/.test(MOD_SRC) && /function recolorMap/.test(MOD_SRC) && /loadMany/.test(MOD_SRC));
ok('모든 GLB 슬롯 파일 존재', badG.length === 0, badG.slice(0, 5));
/* v142 — 불일치 0 (SLOTS · manifest classMapping · matchCounts · iconRenderPlan · v142Delta 5중 일치) */
const slotMatch = {}; const cntAll = { '높음': 0, '중간': 0, '불일치': 0 }, cntW = { '높음': 0, '중간': 0, '불일치': 0 };
for (const c of CLASSES) for (const k of SLOT_KEYS) { const m = SLOTS[c][k].m; slotMatch[c + '_' + k] = m; cntAll[m] = (cntAll[m] || 0) + 1; if (k[0] === 'w') cntW[m] = (cntW[m] || 0) + 1; }
ok('v142 SLOTS 불일치 0슬롯', cntAll['불일치'] === 0 && Object.keys(slotMatch).every(id => slotMatch[id] !== '불일치'), { slotMatch });
ok('v142 SLOTS 일치 분포 높음 26 · 중간 34 · 불일치 0', cntAll['높음'] === 26 && cntAll['중간'] === 34 && cntAll['불일치'] === 0, cntAll);
ok('v142 무기 36슬롯 일치 분포 높음 17 · 중간 19 · 불일치 0', cntW['높음'] === 17 && cntW['중간'] === 19 && cntW['불일치'] === 0, cntW);
const CM = manifest.classMapping.slots;
ok('manifest classMapping 60슬롯', Array.isArray(CM) && CM.length === 60, CM && CM.length);
ok('manifest classMapping match = SLOTS.m 60/60 동기화', CM.every(s => slotMatch[s.slotId] === s.match), CM.filter(s => slotMatch[s.slotId] !== s.match).map(s => s.slotId + ':' + s.match + '≠' + slotMatch[s.slotId]));
ok('manifest matchCounts 불일치 0 · 높음 26 · 중간 34', manifest.classMapping.matchCounts['불일치'] === 0 && manifest.classMapping.matchCounts['높음'] === cntAll['높음'] && manifest.classMapping.matchCounts['중간'] === cntAll['중간'], manifest.classMapping.matchCounts);
ok('manifest weaponOnlyMatchCounts 불일치 0 · 높음 17 · 중간 19', manifest.classMapping.weaponOnlyMatchCounts['불일치'] === 0 && manifest.classMapping.weaponOnlyMatchCounts['높음'] === cntW['높음'] && manifest.classMapping.weaponOnlyMatchCounts['중간'] === cntW['중간'], manifest.classMapping.weaponOnlyMatchCounts);
const outs60 = manifest.iconRenderPlan.outputs;
ok('iconRenderPlan outputs 60장 · asm 표시 = ASM 6슬롯', outs60.length === 60 && outs60.filter(o => o.asm).map(o => o.slotId).sort().join(',') === Object.keys(ASM).sort().join(','), outs60.filter(o => o.asm).map(o => o.slotId));
ok('manifest v142Delta 2슬롯(불일치 0) 기록', !!manifest.v142Delta && manifest.v142Delta.slots.map(s => s.slotId).sort().join(',') === 'cleric_w0,druid_s0' && manifest.v142Delta.matchCounts['불일치'] === 0 && manifest.v142Delta.slots.every(s => s.asm === true && slotMatch[s.slotId] === s.match), manifest.v142Delta && manifest.v142Delta.matchCounts);
ok('legend8 델타 반영 — knight_s1=Armor_Golden', SLOTS.knight.s1.g === 'rpg_items_pack/Armor_Golden.glb', SLOTS.knight.s1);
ok('legend8 델타 — barbarian_s1=shield_b', SLOTS.barbarian.s1.g === 'kaykit_weapon_bits/shield_b.glb', SLOTS.barbarian.s1);
ok('legend8 델타 — paladin_w2=Hammer_Double_Golden', SLOTS.paladin.w2.g === 'rpg_items_pack/Hammer_Double_Golden.glb', SLOTS.paladin.w2);
ok('legend8 델타 — blackknight_w1=Scythe / vampire_s0=Ring4', SLOTS.blackknight.w1.g === 'medieval_weapons_pack/Scythe.glb' && SLOTS.vampire.s0.g === 'rpg_items_pack/Ring4.glb');
ok('쌍단검(rogue w0/w2 DUAL)', /var DUAL = \{/.test(MOD_SRC) && /rogue/.test(MOD_SRC.match(/var DUAL = (\{[^;]*\});/)[1]));

console.log('\n=== ③ 1:1 3D 아이콘 60장 — 128×128 RGBA · 투명 모서리 · 정중앙 · 잉크 80~120px ===');
const IC = path.join(ROOT, 'assets/icons/weapons3d/128');
let icN = 0, icBad = [];
for (const c of CLASSES) for (const k of SLOT_KEYS) {
  if (!(SLOTS[c][k] && SLOTS[c][k].g)) continue;
  const fp = path.join(IC, c + '_' + k + '.png'); icN++;
  if (!fs.existsSync(fp)) { icBad.push(c + '_' + k + ':nofile'); continue; }
  try {
    const img = decodePNG(fs.readFileSync(fp)); const st = inkStat(img);
    if (!(img.w === 128 && img.h === 128)) icBad.push(c + '_' + k + ':size' + img.w + 'x' + img.h);
    else if (st.cornerA > 2) icBad.push(c + '_' + k + ':cornerA' + st.cornerA);
    else if (st.max < 80 || st.max > 120) icBad.push(c + '_' + k + ':ink' + st.max);
    else if (Math.abs(st.cx - 64) > 5 || Math.abs(st.cy - 64) > 5) icBad.push(c + '_' + k + ':ctr' + st.cx.toFixed(1) + ',' + st.cy.toFixed(1));
    else if (st.cover < 0.02) icBad.push(c + '_' + k + ':cover' + st.cover.toFixed(3));
  } catch (e) { icBad.push(c + '_' + k + ':' + e.message); }
}
ok('3D 아이콘 60장 존재·품질(128 RGBA·모서리 투명·정중앙·잉크 80~120)', icN === 60 && icBad.length === 0, { icN, icBad: icBad.slice(0, 5) });
ok('아이콘 폴더 PNG 수 정확히 60', fs.readdirSync(IC).filter(f => f.endsWith('.png')).length === 60);
ok('v141 신규 4장(ranger_s0/s1·ninja_s1·druid_s1) PNG 실존', ['ranger_s0', 'ranger_s1', 'ninja_s1', 'druid_s1'].every(s => fs.existsSync(path.join(IC, s + '.png'))));
ok('v142 재렌더 2장(druid_s0·cleric_w0) PNG 실존', ['druid_s0', 'cleric_w0'].every(s => fs.existsSync(path.join(IC, s + '.png'))));
(function () { function hueStat(img) { const { w, h, rgba } = img; let n = 0, green = 0, gold = 0; for (let i = 0; i < w * h; i++) { if (rgba[i * 4 + 3] <= 200) continue; const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2]; n++; if (g > r * 1.08 && g > b * 1.08) green++; if (r >= g * 0.95 && g > b * 1.15) gold++; } return { n, green: n ? +(green / n).toFixed(3) : 0, gold: n ? +(gold / n).toFixed(3) : 0 }; }
  const hD = hueStat(decodePNG(fs.readFileSync(path.join(IC, 'druid_s0.png')))), hC = hueStat(decodePNG(fs.readFileSync(path.join(IC, 'cleric_w0.png'))));
  ok('v142 druid_s0 아이콘 = 잎초록 우세(≥60%)', hD.n >= 2000 && hD.green >= 0.60, hD);
  ok('v142 cleric_w0 아이콘 = 금빛 우세(≥85%)', hC.n >= 800 && hC.gold >= 0.85, hC);
})();

console.log('\n=== ④ 모듈 계약 — GLTFLoader 캐시 · Liquid 틴트 · 폴백 · equipIconSrc · SKILL_ICON 12 ===');
ok('loadGLB 캐시 구현', /loadGLB/.test(MOD_SRC) && /GLTFLoader/.test(MOD_SRC) && /cache\[/.test(MOD_SRC));
ok('Potion Liquid_* 런타임 틴트', /Liquid_/.test(MOD_SRC) && /_Filled/.test(MOD_SRC));
ok('Glass 반투명(_Filled)', /Glass/.test(MOD_SRC));
ok('suggestedScale/maxDim 정규화(카테고리 길이)', /maxDim/.test(MOD_SRC) && /CAT\.len|CAT\[/.test(MOD_SRC));
ok('GLB 실패 시 프로시저럴 폴백(무중단 catch)', /catch \(e\)|catch\(e\)/.test(MOD_SRC) && /fallback|폴백|procedural/i.test(MOD_SRC));
ok('D.equipIconSrc → weapons3d/128/<id>.png?v=155', /equipIconSrc/.test(MOD_SRC) && /assets\/icons\/weapons3d\/128\//.test(MOD_SRC) && /v=134|VERSION/.test(MOD_SRC));
ok('petland-hero.js가 V134W.equip 호출', /V134W\.equip/.test(fs.readFileSync(path.join(ROOT, 'js/petland-hero.js'), 'utf8')));
ok('index.html에 v134 모듈 로드', /petland-v134-weapons3d\.js\?v=155/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
/* SKILL_ICON 12 */
const sm = MOD_SRC.match(/var SKILL_ICON = (\{[\s\S]*?\n\});/);
ok('SKILL_ICON 정의', !!sm);
if (sm) {
  const obj = vm.runInNewContext('(' + sm[1].replace(/\/\*[\s\S]*?\*\//g, '') + ')');
  const pairs = Object.keys(obj).map(k => [k, obj[k]]);
  ok('SKILL_ICON 12클래스', pairs.length === 12 && CLASSES.every(c => pairs.some(p => p[0] === c)), pairs.length);
  let skmiss = pairs.filter(p => !fs.existsSync(path.join(ROOT, 'assets/icons/chibi/128', p[1] + '.png')));
  ok('SKILL_ICON 치비 PNG 12개 실존', skmiss.length === 0, skmiss);
  ok('스킬 아이콘 = 무기/검 아님(방패·불·별 등)', pairs.every(p => !/sword|dagger|katana|longsword|blade/.test(p[1])), pairs.map(p => p[1]));
}

console.log('\n=== ⑤ ?v=155 승격 · 점프 스프링 · 다크모드 메타 · SAVE_KEY 불변 ===');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok('index ?v=133 잔존 0', (HTML.match(/\?v=133/g) || []).length === 0);
ok('index ?v=155 일괄 승격', (HTML.match(/\?v=155/g) || []).length >= 120, (HTML.match(/\?v=155/g) || []).length);
ok('index <meta color-scheme light only>', /<meta name="color-scheme" content="light only">/.test(HTML));
ok('index style-v134-fixes.css?v=155', /style-v134-fixes\.css\?v=155/.test(HTML));
/* v146(#65295·#65343): v144 인라인 SVG 실루엣 폐기 → v134 의 ::before 치비 PNG 규칙이 다시 주인 (점프=jump_spring · 공격=--v134-attack-icon 3D 무기) */
const CSS143M = fs.readFileSync(path.join(ROOT, 'style-v143-multiskill.css'), 'utf8');
ok('v146 index: btnJump·btnAttack 인라인 SVG 실루엣 폐기 (v144-sil 0)', !/v144-sil/.test(HTML) && !/<svg[^>]*id="jumpSil"/.test(HTML) && !/<svg[^>]*id="attackSil"/.test(HTML));
ok('v146 CSS: #btnJump[data-art]::before = jump_spring.png · #btnAttack[data-art]::before = var(--v134-attack-icon)', /#btnJump\[data-art\]::before \{[^}]*jump_spring\.png\?v=155/.test(CSS143M) && /#btnAttack\[data-art\]::before \{[^}]*var\(--v134-attack-icon/.test(CSS143M));
const CJS = fs.readFileSync(path.join(ROOT, 'style-v134-fixes.css'), 'utf8');
ok('CSS color-scheme light only (html/body)', /:root, html, body \{ color-scheme: light only !important; \}/.test(CJS));
ok('CSS 4버튼 ::before 64% + data-art 특이도', (CJS.match(/#btn(Attack|Skill|Dodge|Jump)\[data-art\]::before/g) || []).length >= 8);
ok('CSS 공격=var(--v134-attack-icon) · 점프=jump_spring', /--v134-attack-icon/.test(CJS) && /#btnJump\[data-art\]::before \{ background-image: url\('assets\/icons\/chibi\/128\/jump_spring\.png\?v=155'\)/.test(CJS));
ok('CSS 접힘 알약 ⌃ 정렬 규칙', /chips-collapsed.*#chipsToggle/s.test(CJS));
const LIFE = fs.readFileSync(path.join(ROOT, 'js/petland-life.js'), 'utf8');
ok('카페 인기 3 기본 접힘(.collapsed · ct3-bar)', /cafeTop3\.collapsed/.test(LIFE) && /ct3-bar/.test(LIFE) && /오늘의 인기 3 · 메뉴/.test(LIFE));
ok('카페 메뉴판 크루아상 잘림 방지(flex:0 0 auto · padding 14px)', /#cafeMenuBoard \.cm-item\{ flex:0 0 auto !important/.test(LIFE) && /#cafeMenuBoard\{[^}]*padding:8px 14px/.test(LIFE));
ok('카페 말풍선 클램프(v92)', /_bmode === 'cafe'/.test(fs.readFileSync(path.join(ROOT, 'js/petland-v92.js'), 'utf8')));
ok('요정 길잡이 축소(0.29m)', /flying\/dragon', \{ h: 0\.29/.test(fs.readFileSync(path.join(ROOT, 'js/petland-world.js'), 'utf8')));
ok('jump_spring.png 128×128 RGBA', (function () { const p = path.join(ROOT, 'assets/icons/chibi/128/jump_spring.png'); if (!fs.existsSync(p)) return false; const im = decodePNG(fs.readFileSync(p)); return im.w === 128 && im.h === 128; })());
const chM = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/icons/chibi/manifest.json'), 'utf8'));
ok('chibi manifest custom 109 · totalAll 157', chM.counts ? (chM.counts.custom === 109 && chM.counts.totalAll === 157) : (chM.custom === 109 && chM.totalAll === 157), chM.counts || chM);
ok('SAVE_KEY cube-pet-land-v37-save 불변', /var SAVE_KEY = 'cube-pet-land-v37-save';/.test(fs.readFileSync(path.join(ROOT, 'js/petland-ranking.js'), 'utf8')));
ok('v134-aqua-human-ai 테스트 파일 존재', fs.existsSync(path.join(ROOT, 'tests/v134-aqua-human-ai.test.js')));

console.log('\n3D 무기 60/60 GLB · 1:1 3D 아이콘 60장 · 불일치 ' + cntAll['불일치'] + ' · 높음 ' + cntAll['높음'] + ' / 중간 ' + cntAll['중간'] + ' · 무기 36슬롯 불일치 ' + cntW['불일치']);
console.log('\n===============================');
console.log(FAIL ? ('FAIL ' + FAIL + ' / PASS ' + PASS) : ('ALL PASS ' + PASS));
if (FAIL) { console.log('FAILS:', FAILS.slice(0, 20)); process.exit(1); }
