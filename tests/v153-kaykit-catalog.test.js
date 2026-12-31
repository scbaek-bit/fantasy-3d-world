/* v153 병렬 3 — KayKit 4대 CC0 팩 확보·경량화·테마 카탈로그 (#67414 · #67422 · #67426) 검증
   실행: node tests/v153-kaykit-catalog.test.js   (브라우저 0 · Node 전용 · 네트워크 0)

   [0] 문법 — 모듈 vm.Script 파싱 0 · catalog.json 파싱 · schema/root
   [1] 팩 4개(adventurers·forest·medieval·city) · CC0 라이선스 원문 · 출처 URL · CREDITS.md
   [2] 333모델 전수 — 파일 실재 · 크기>0 · id↔파일명 · bytes 합 · glTF JSON(buffers/images/meshes) · GLB 헤더(magic/version/length/JSON chunk) · bbox size
   [3] 텍스처 7종 실재·크기 · 모델 texture 참조 ∈ pack.textures · 팩 폴더 = 카탈로그 파일 목록(고아 파일 0 · 누락 0) · 루트 파일 2개뿐
   [4] 테마 4개(자연 숲·중세 마을·현대 시티·모험가 옷장) · featured 전원 실재 · 중복 0 · blocks 매핑 · totals 정합
   [5] window.KayKitCatalog 조회 — setCatalog/검증 · packIds/themeIds · getPack/getModel(2인자·'pack/id'·단독 id) · listModels 필터 · themeModels · resolveTheme 폴백 · resolvePath
   [6] 로더 — 가짜 THREE.GLTFLoader 로 loadModel 캐시(중복 요청 0) · loadTheme 4테마 · all:true · 미지 테마→forest 폴백 · 부분 실패 처리 · clearCache · loadPack · loadCatalog(fetch/XHR/실패 재시도)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const KK = path.join(ROOT, 'assets/models/kaykit');
const CATALOG_PATH = path.join(KK, 'catalog.json');
const MODULE_PATH = path.join(ROOT, 'js/petland-v153-kaykit-catalog.js');
const PACKS = ['adventurers', 'city', 'forest', 'medieval'];
const THEMES = ['adventurers', 'city', 'forest', 'medieval'];

const moduleSrc = fs.readFileSync(MODULE_PATH, 'utf8');
const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

let PASS = 0, FAIL = 0, CHECKS = 0;
const FAILS = [];
function ok(name, cond, detail) {
  CHECKS++;
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 600)); }
}
function sub(ctr, bad, cond, tag) { ctr.n++; if (!cond) bad.push(tag); }

function makeSandbox(opts) {
  opts = opts || {};
  const calls = [];
  const sandbox = { console };
  if (opts.three !== false) {
    function FakeGLTFLoader() {}
    FakeGLTFLoader.prototype.load = function (url, onLoad, onProgress, onError) {
      calls.push(url);
      Promise.resolve().then(function () {
        const b = opts.behavior ? opts.behavior(url, calls.length) : 'ok';
        if (b === 'fail') { if (onError) onError(new Error('fake load error ' + url)); return; }
        onLoad({ scene: { isObject3D: true, name: 'scene:' + url }, animations: [], userData: { url: url } });
      });
    };
    sandbox.THREE = { GLTFLoader: FakeGLTFLoader };
  }
  if (opts.fetch) sandbox.fetch = opts.fetch;
  if (opts.XMLHttpRequest) sandbox.XMLHttpRequest = opts.XMLHttpRequest;
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  new vm.Script(moduleSrc, { filename: 'petland-v153-kaykit-catalog.js' }).runInContext(sandbox);
  return { sandbox, K: sandbox.KayKitCatalog, calls };
}

async function rejects(promise) {
  try { await promise; return null; } catch (e) { return e; }
}

(async function main() {

  /* ================================================================ [0] 문법 */
  console.log('\n[0] 문법');
  let parseErr = null;
  try { new vm.Script(moduleSrc, { filename: 'petland-v153-kaykit-catalog.js' }); } catch (e) { parseErr = e; }
  ok('모듈 vm.Script 파싱 오류 0', parseErr === null, parseErr && parseErr.message);
  ok('catalog.json 파싱 · schema kaykit-catalog/1', catalog.schema === 'kaykit-catalog/1', catalog.schema);
  ok('catalog.root === assets/models/kaykit/', catalog.root === 'assets/models/kaykit/', catalog.root);
  ok('catalog.generatedAt 존재', /^\d{4}-\d{2}-\d{2}$/.test(catalog.generatedAt), catalog.generatedAt);

  /* ================================================================ [1] 팩 4개 · CC0 */
  console.log('\n[1] 팩 4개 · CC0 라이선스 · 출처');
  ok('팩 4개: ' + PACKS.join(', '), JSON.stringify(Object.keys(catalog.packs).sort()) === JSON.stringify(PACKS), Object.keys(catalog.packs));
  ok('전역 라이선스 CC0-1.0 · 상용 OK · 표기 불필요',
    catalog.license && catalog.license.id === 'CC0-1.0' && catalog.license.commercial === true && catalog.license.attributionRequired === false, catalog.license);
  ok('라이선스 URL = creativecommons.org/publicdomain/zero/1.0/', /creativecommons\.org\/publicdomain\/zero\/1\.0/.test(catalog.license.url), catalog.license.url);
  PACKS.forEach(function (pid) {
    const pk = catalog.packs[pid];
    ok(pid + ' — license CC0-1.0', pk.license === 'CC0-1.0', pk.license);
    const lf = path.join(KK, pk.licenseFile || '');
    const has = !!pk.licenseFile && fs.existsSync(lf);
    const txt = has ? fs.readFileSync(lf, 'utf8') : '';
    ok(pid + ' — LICENSE 원문 파일 (' + pk.licenseFile + ') CC0 선언 포함',
      has && fs.statSync(lf).size === pk.licenseFileBytes && /Creative Commons Zero, CC0/i.test(txt) && /Kay Lousberg/.test(txt) && /kaylousberg\.com/.test(txt),
      { has: has, bytes: has ? fs.statSync(lf).size : 0, declared: pk.licenseFileBytes });
    ok(pid + ' — 출처 URL 공식(KayKit-Game-Assets GitHub 또는 kaylousberg.itch.io)',
      /^https:\/\/(github\.com\/KayKit-Game-Assets\/|kaylousberg\.itch\.io\/)/.test(pk.source) && /^https:\/\//.test(pk.sourcePage), pk.source);
    ok(pid + ' — sourceType github|itch.io', pk.sourceType === 'github' || pk.sourceType === 'itch.io', pk.sourceType);
    ok(pid + ' — omitted 이유 명시', pk.omitted && typeof pk.omitted.note === 'string' && pk.omitted.note.length > 10 && typeof pk.omitted.count === 'number', pk.omitted);
  });
  const credits = fs.existsSync(path.join(KK, 'CREDITS.md')) ? fs.readFileSync(path.join(KK, 'CREDITS.md'), 'utf8') : '';
  ok('CREDITS.md — CC0 · Kay Lousberg · 4팩 언급', /CC0/.test(credits) && /Kay Lousberg/.test(credits) && PACKS.every(p => credits.indexOf(p) >= 0));
  ok('모듈 헤더에 CC0 · 4팩 표기', /CC0/.test(moduleSrc) && /medieval/.test(moduleSrc) && /kaykit-catalog\/1/.test(moduleSrc));

  /* ================================================================ [2] 333모델 전수 무결성 */
  console.log('\n[2] 333모델 전수 — 파일 실재·크기·의존성·glTF/GLB 무결성');
  let rawChecks = 0;
  PACKS.forEach(function (pid) {
    const pk = catalog.packs[pid];
    const dir = path.join(KK, pid);
    const bad = []; const ctr = { n: 0 };
    const texFiles = pk.textures.map(t => t.file);
    pk.models.forEach(function (m) {
      const fp = path.join(KK, m.file);
      sub(ctr, bad, fs.existsSync(fp), m.id + ':missing');
      if (!fs.existsSync(fp)) return;
      const st = fs.statSync(fp);
      sub(ctr, bad, st.size > 0, m.id + ':size0');
      sub(ctr, bad, path.dirname(fp) === dir, m.id + ':not-in-pack-dir');
      const ext = path.extname(m.file).slice(1);
      sub(ctr, bad, ext === m.format && (m.format === 'gltf' || m.format === 'glb'), m.id + ':format-ext');
      sub(ctr, bad, m.id === path.basename(m.file, path.extname(m.file)).toLowerCase(), m.id + ':id-vs-file');
      sub(ctr, bad, Array.isArray(m.tags) && m.tags.length > 0, m.id + ':tags');
      sub(ctr, bad, !!m.category && !!m.role && !!m.name, m.id + ':category/role/name');
      let depBytes = 0;
      (m.deps || []).forEach(function (d) {
        const dp = path.join(KK, d.file);
        sub(ctr, bad, fs.existsSync(dp), m.id + ':dep-missing:' + d.file);
        if (!fs.existsSync(dp)) return;
        const ds = fs.statSync(dp);
        sub(ctr, bad, ds.size === d.bytes && ds.size > 0, m.id + ':dep-size:' + d.file);
        sub(ctr, bad, d.file.indexOf(pid + '/') === 0, m.id + ':dep-pack:' + d.file);
        depBytes += d.bytes;
      });
      sub(ctr, bad, st.size + depBytes === m.bytes, m.id + ':bytes-sum:' + m.bytes + '!=' + (st.size + depBytes));
      if (m.format === 'gltf') {
        sub(ctr, bad, (m.deps || []).length === 1, m.id + ':deps1');
        let d = null;
        try { d = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch (e) { bad.push(m.id + ':json'); return; }
        sub(ctr, bad, d.asset && d.asset.version === '2.0', m.id + ':gltf-version');
        sub(ctr, bad, !(d.extensionsRequired && d.extensionsRequired.length), m.id + ':ext-required(Draco/KTX2 금지)');
        const bufs = d.buffers || [];
        sub(ctr, bad, bufs.length === 1 && m.deps[0] && path.join(dir, bufs[0].uri) === path.join(KK, m.deps[0].file), m.id + ':buffer-uri');
        sub(ctr, bad, !!(bufs[0] && bufs[0].byteLength === m.deps[0].bytes), m.id + ':buffer-byteLength');
        sub(ctr, bad, !!(d.meshes && d.meshes.length) && !!(d.nodes && d.nodes.length), m.id + ':no-mesh/node');
        const imgs = d.images || [];
        imgs.forEach(function (im) {
          sub(ctr, bad, path.dirname(im.uri) === '.', m.id + ':img-not-local:' + im.uri);
          sub(ctr, bad, fs.existsSync(path.join(dir, im.uri)), m.id + ':img-missing:' + im.uri);
          sub(ctr, bad, texFiles.indexOf(pid + '/' + im.uri) >= 0, m.id + ':img-not-in-textures:' + im.uri);
        });
        if (imgs.length) sub(ctr, bad, m.texture === pid + '/' + imgs[0].uri, m.id + ':texture-field');
        else sub(ctr, bad, m.texture === null, m.id + ':texture-should-be-null');
        sub(ctr, bad, Array.isArray(m.size) && m.size.length === 3 && m.size.every(function (v) { return typeof v === 'number' && v > 0; }), m.id + ':size:' + JSON.stringify(m.size));
      } else {
        const b = fs.readFileSync(fp);
        sub(ctr, bad, b.slice(0, 4).toString('ascii') === 'glTF', m.id + ':glb-magic');
        sub(ctr, bad, b.readUInt32LE(4) === 2, m.id + ':glb-version');
        sub(ctr, bad, b.readUInt32LE(8) === st.size, m.id + ':glb-length');
        sub(ctr, bad, (m.deps || []).length === 0, m.id + ':glb-deps');
        const jl = b.readUInt32LE(12);
        sub(ctr, bad, b.slice(16, 20).toString('ascii') === 'JSON' && jl > 0, m.id + ':glb-json-chunk');
      }
    });
    rawChecks += ctr.n;
    ok(pid + ' — ' + pk.models.length + '모델 전수 무결성 (세부 체크 ' + ctr.n + ')', bad.length === 0, bad.slice(0, 8));
  });
  ok('총 333모델 · 세부 체크 ' + rawChecks + '건', rawChecks > 3000, rawChecks);

  /* ================================================================ [3] 텍스처 · 고아 파일 0 */
  console.log('\n[3] 텍스처 · 고아 파일 0 · 누락 0');
  PACKS.forEach(function (pid) {
    const pk = catalog.packs[pid];
    const bad = []; const ctr = { n: 0 };
    sub(ctr, bad, Array.isArray(pk.textures) && pk.textures.length > 0, pid + ':no-textures');
    pk.textures.forEach(function (t) {
      const tp = path.join(KK, t.file);
      sub(ctr, bad, fs.existsSync(tp), pid + ':tex-missing:' + t.file);
      if (fs.existsSync(tp)) {
        sub(ctr, bad, fs.statSync(tp).size === t.bytes && t.bytes > 0, pid + ':tex-size:' + t.file);
        const head = fs.readFileSync(tp).slice(0, 8).toString('hex');
        sub(ctr, bad, head === '89504e470d0a1a0a', pid + ':tex-not-png:' + t.file);
        sub(ctr, bad, t.file.indexOf(pid + '/') === 0, pid + ':tex-pack:' + t.file);
      }
    });
    const listed = new Set();
    pk.models.forEach(function (m) { listed.add(m.file); (m.deps || []).forEach(function (d) { listed.add(d.file); }); });
    pk.textures.forEach(function (t) { listed.add(t.file); });
    if (pk.licenseFile) listed.add(pk.licenseFile);
    const onDisk = fs.readdirSync(path.join(KK, pid)).filter(function (f) { return fs.statSync(path.join(KK, pid, f)).isFile(); }).map(function (f) { return pid + '/' + f; });
    const extra = onDisk.filter(function (f) { return !listed.has(f); });
    const missing = Array.from(listed).filter(function (f) { return !fs.existsSync(path.join(KK, f)); });
    sub(ctr, bad, extra.length === 0, pid + ':orphan:' + extra.slice(0, 5).join(','));
    sub(ctr, bad, missing.length === 0, pid + ':missing:' + missing.slice(0, 5).join(','));
    sub(ctr, bad, onDisk.length === listed.size, pid + ':count:' + onDisk.length + '!=' + listed.size);
    ok(pid + ' — 텍스처 ' + pk.textures.length + '종 · 폴더 ' + onDisk.length + '파일 = 카탈로그 (체크 ' + ctr.n + ')', bad.length === 0, bad);
  });
  const topFiles = fs.readdirSync(KK).filter(function (f) { return fs.statSync(path.join(KK, f)).isFile(); }).sort();
  ok('루트 파일은 CREDITS.md·catalog.json 뿐', JSON.stringify(topFiles) === JSON.stringify(['CREDITS.md', 'catalog.json']), topFiles);
  const subDirs = fs.readdirSync(KK).filter(function (f) { return fs.statSync(path.join(KK, f)).isDirectory(); }).sort();
  ok('하위 폴더는 4팩 폴더뿐', JSON.stringify(subDirs) === JSON.stringify(PACKS), subDirs);

  /* ================================================================ [4] 테마 · blocks · totals */
  console.log('\n[4] 테마 4개 · featured · blocks · totals 정합');
  ok('테마 4개: ' + THEMES.join(', '), JSON.stringify(Object.keys(catalog.themes).sort()) === JSON.stringify(THEMES), Object.keys(catalog.themes));
  THEMES.forEach(function (tid) {
    const th = catalog.themes[tid];
    ok(tid + ' — id/pack 일치 · 한글 라벨/요약/용도', th.id === tid && th.pack === tid && /[가-힣]/.test(th.label) && /[가-힣]/.test(th.summary) && Array.isArray(th.uses) && th.uses.length >= 3 && !!th.emoji, { label: th.label });
    const pk = catalog.packs[th.pack];
    const ids = pk.models.map(m => m.id);
    const bad = th.featured.filter(function (f, i) { return ids.indexOf(f) < 0 || th.featured.indexOf(f) !== i; });
    ok(tid + ' — featured ' + th.featured.length + '종 전원 실재 · 중복 0', th.featured.length > 0 && bad.length === 0, bad);
    ok(tid + ' — counts 정합 (total ' + th.counts.total + ' · featured ' + th.counts.featured + ')', th.counts.total === pk.models.length && th.counts.featured === th.featured.length);
    ok(tid + ' — theme.block → blocks[] 연결', Array.isArray(catalog.blocks) && catalog.blocks.some(function (b) { return b.id === th.block && b.theme === tid; }), th.block);
  });
  ok('featured 수 — forest 17 · medieval 37 · city 28 · adventurers 20',
    catalog.themes.forest.counts.featured === 17 && catalog.themes.medieval.counts.featured === 37 && catalog.themes.city.counts.featured === 28 && catalog.themes.adventurers.counts.featured === 20,
    THEMES.map(t => t + ':' + catalog.themes[t].counts.featured));
  ok('blocks 4개 · id 유일 · kind/use 존재', catalog.blocks.length === 4 && new Set(catalog.blocks.map(b => b.id)).size === 4 && catalog.blocks.every(b => b.kind && /[가-힣]/.test(b.use) && catalog.themes[b.theme]));
  ok('팩별 모델 수 — adventurers 28 · forest 105 · medieval 159 · city 41',
    PACKS.every(function (p, i) { return catalog.packs[p].models.length === [28, 41, 105, 159][i]; }) && catalog.packs.forest.models.length === 105 && catalog.packs.medieval.models.length === 159 && catalog.packs.city.models.length === 41 && catalog.packs.adventurers.models.length === 28,
    PACKS.map(p => p + ':' + catalog.packs[p].models.length));
  const countCategory = function (pk, cat) { return pk.models.filter(m => m.category === cat).length; };
  ok('forest 구성 — tree 20 · bush 22 · rock 43 · grass 20',
    countCategory(catalog.packs.forest, 'tree') === 20 && countCategory(catalog.packs.forest, 'bush') === 22 && countCategory(catalog.packs.forest, 'rock') === 43 && countCategory(catalog.packs.forest, 'grass') === 20);
  ok('medieval 구성 — tile 60 · decor 42 · prop 26 · building 31',
    countCategory(catalog.packs.medieval, 'tile') === 60 && countCategory(catalog.packs.medieval, 'decor') === 42 && countCategory(catalog.packs.medieval, 'prop') === 26 && countCategory(catalog.packs.medieval, 'building') === 31);
  ok('city 구성 — building 16 · road 6 · vehicle 5 · street 4 · prop 8 · ground 1 · landmark 1',
    countCategory(catalog.packs.city, 'building') === 16 && countCategory(catalog.packs.city, 'road') === 6 && countCategory(catalog.packs.city, 'vehicle') === 5 && countCategory(catalog.packs.city, 'street') === 4 && countCategory(catalog.packs.city, 'prop') === 8 && countCategory(catalog.packs.city, 'ground') === 1 && countCategory(catalog.packs.city, 'landmark') === 1);
  ok('adventurers 구성 — character 1(Knight.glb) · weapon 12 · shield 9 · accessory 6',
    countCategory(catalog.packs.adventurers, 'character') === 1 && countCategory(catalog.packs.adventurers, 'weapon') === 12 && countCategory(catalog.packs.adventurers, 'shield') === 9 && countCategory(catalog.packs.adventurers, 'accessory') === 6);
  ok('Knight.glb 존재 · 3.6MB대 · 76 애니메이션', (function () {
    const k = catalog.packs.adventurers.models.find(m => m.id === 'knight');
    return !!k && k.file === 'adventurers/Knight.glb' && k.format === 'glb' && k.bytes > 3500000 && k.bytes < 4000000 && k.animations === 76;
  })());
  ok('adventurers 미탑재 캐릭터 4종 명시(Rogue/Rogue_Hooded/Mage/Barbarian)',
    JSON.stringify(catalog.packs.adventurers.omitted.characters) === JSON.stringify(['Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded']) && catalog.packs.adventurers.omitted.count === 4);
  // totals
  const sumModels = PACKS.reduce((s, p) => s + catalog.packs[p].models.length, 0);
  const sumTex = PACKS.reduce((s, p) => s + catalog.packs[p].textures.length, 0);
  const sumDeps = PACKS.reduce((s, p) => s + catalog.packs[p].models.reduce((a, m) => a + (m.deps || []).length, 0), 0);
  const sumBytes = PACKS.reduce((s, p) => s + catalog.packs[p].totalBytes, 0);
  const packBytesOk = PACKS.every(function (p) {
    const pk = catalog.packs[p];
    return pk.totalBytes === pk.models.reduce((a, m) => a + m.bytes, 0) + pk.textures.reduce((a, t) => a + t.bytes, 0) + pk.licenseFileBytes;
  });
  ok('totals 정합 — packs 4 · models ' + sumModels + ' · textures ' + sumTex + ' · deps ' + sumDeps + ' · files ' + catalog.totals.files + ' · ' + catalog.totals.mb + 'MB',
    catalog.totals.packs === 4 && catalog.totals.models === sumModels && catalog.totals.models === 333 && catalog.totals.textures === sumTex && catalog.totals.deps === sumDeps &&
    catalog.totals.licenseFiles === 4 && catalog.totals.files === sumModels + sumDeps + sumTex + 4 && catalog.totals.bytes === sumBytes && packBytesOk &&
    Math.round(catalog.totals.bytes / 1048576 * 100) / 100 === catalog.totals.mb, catalog.totals);
  ok('총 용량 12MB 미만 (경량 선별 확인) — ' + catalog.totals.mb + 'MB', catalog.totals.bytes > 0 && catalog.totals.bytes < 12 * 1048576, catalog.totals.mb);
  ok('배포 파일 수 = catalog.totals.files', (function () {
    let n = 0; PACKS.forEach(function (p) { n += fs.readdirSync(path.join(KK, p)).length; });
    return n === catalog.totals.files;
  })());

  /* ================================================================ [5] 모듈 조회 API */
  console.log('\n[5] window.KayKitCatalog 조회 API (vm)');
  const s1 = makeSandbox({});
  const K = s1.K;
  ok('window.KayKitCatalog 노출', !!K && typeof K === 'object');
  ['setCatalog', 'getCatalog', 'isReady', 'loadCatalog', 'packIds', 'themeIds', 'getPack', 'getTheme', 'resolveTheme', 'getModel', 'listModels', 'themeModels', 'resolvePath', 'loadModel', 'loadPack', 'loadTheme', 'clearCache', 'cacheSize', 'stats'].forEach(function (fn) {
    ok('API.' + fn + ' 함수', typeof K[fn] === 'function');
  });
  ok('상수 ROOT_DIR · CATALOG_URL · DEFAULT_THEME · SCHEMA', K.ROOT_DIR === 'assets/models/kaykit/' && K.CATALOG_URL === 'assets/models/kaykit/catalog.json' && K.DEFAULT_THEME === 'forest' && K.SCHEMA === 'kaykit-catalog/1');
  // 카탈로그 없을 때
  ok('setCatalog 전 — isReady false · packIds [] · getPack null · getModel null · listModels []', K.isReady() === false && K.packIds().length === 0 && K.getPack('forest') === null && K.getModel('forest', 'tree_1_a_color1') === null && K.listModels('forest').length === 0 && K.resolveTheme('forest') === null);
  const eNoCat = await rejects(K.loadTheme('forest'));
  ok('카탈로그 없을 때 loadTheme → reject(catalog not loaded)', !!eNoCat && /catalog not loaded/.test(eNoCat.message), eNoCat && eNoCat.message);
  let badSet = null; try { K.setCatalog(null); } catch (e) { badSet = e; }
  ok('setCatalog(null) → TypeError', badSet instanceof TypeError || (badSet && /invalid catalog/.test(badSet.message)), badSet && badSet.message);
  const ret = K.setCatalog(catalog);
  ok('setCatalog(catalog) → catalog 반환 · isReady true · getCatalog 동일 참조', ret === catalog && K.isReady() === true && K.getCatalog() === catalog);

  ok('packIds 4개', JSON.stringify(K.packIds().sort()) === JSON.stringify(PACKS), K.packIds());
  ok('themeIds 4개', JSON.stringify(K.themeIds().sort()) === JSON.stringify(THEMES), K.themeIds());
  ok('getPack("forest").models.length 105 · getPack("nope") null', K.getPack('forest').models.length === 105 && K.getPack('nope') === null);
  ok('getTheme("city").label 현대 시티 · getTheme("atlantis") null', K.getTheme('city').label === '현대 시티' && K.getTheme('atlantis') === null);

  const m1 = K.getModel('forest', 'tree_1_a_color1');
  ok('getModel("forest","tree_1_a_color1") → 파일·경로·팩',
    !!m1 && m1.file === 'forest/Tree_1_A_Color1.gltf' && m1.path === 'assets/models/kaykit/forest/Tree_1_A_Color1.gltf' && m1.pack === 'forest' && m1.key === 'forest/tree_1_a_color1' && m1.role === 'nature.tree');
  const m2 = K.getModel('forest/tree_1_a_color1');
  ok('getModel("forest/tree_1_a_color1") 한 인자 형태 동일', !!m2 && m2.key === m1.key && m2.file === m1.file);
  const m3 = K.getModel('tree_1_a_color1');
  ok('getModel("tree_1_a_color1") 단독 id → 전체 팩 검색', !!m3 && m3.key === 'forest/tree_1_a_color1');
  ok('getModel 대소문자 정규화 ("forest","TREE_1_A_COLOR1")', (function () { const x = K.getModel('forest', 'TREE_1_A_COLOR1'); return !!x && x.id === 'tree_1_a_color1'; })());
  ok('getModel 미지 → null (pack 미지 · id 미지 · 슬래시 미지)', K.getModel('nope', 'x') === null && K.getModel('forest', 'nope') === null && K.getModel('nope/x') === null && K.getModel('nope/nope') === null && K.getModel('') === null);
  ok('getModel 카탈로그 원본을 변형하지 않음 (원본 id에 pack/path 없음)', catalog.packs.forest.models[0].pack === undefined && catalog.packs.forest.models[0].path === undefined);

  ok('listModels("forest") 105', K.listModels('forest').length === 105);
  ok('listModels("forest",{category:"tree"}) 20 · {category:"rock"} 43', K.listModels('forest', { category: 'tree' }).length === 20 && K.listModels('forest', { category: 'rock' }).length === 43);
  ok('listModels("medieval",{category:"tile"}) 60 · {category:"building"} 31', K.listModels('medieval', { category: 'tile' }).length === 60 && K.listModels('medieval', { category: 'building' }).length === 31);
  ok('listModels("city",{role:"city.vehicle"}) 5', K.listModels('city', { role: 'city.vehicle' }).length === 5 && K.listModels('city', { role: 'city.vehicle' }).every(e => /car_/.test(e.id)));
  ok('listModels({tag:"color-variant"}) — adventurers 5종(sword_2handed_color·shield_*_color)', (function () { const a = K.listModels('adventurers', { tag: 'color-variant' }); return a.length === 5 && a.some(e => e.id === 'sword_2handed_color'); })());
  ok('listModels({format:"glb"}) adventurers → knight 1', (function () { const a = K.listModels('adventurers', { format: 'glb' }); return a.length === 1 && a[0].id === 'knight'; })());
  ok('listModels 복합 필터 {category:"building",tag:"faction"} medieval 13', K.listModels('medieval', { category: 'building', tag: 'faction' }).length === 13);
  ok('listModels 미지 팩 → []', K.listModels('nope').length === 0 && K.listModels(null).length === 0);

  ok('themeModels("medieval") 37 · 첫 항목 hex_grass', K.themeModels('medieval').length === 37 && K.themeModels('medieval')[0].id === 'hex_grass');
  ok('themeModels("adventurers") 첫 항목 knight(glb)', K.themeModels('adventurers')[0].id === 'knight' && K.themeModels('adventurers')[0].format === 'glb');
  ok('themeModels("atlantis") → forest로 폴백 17종', K.themeModels('atlantis').length === 17 && K.themeModels('atlantis')[0].pack === 'forest');
  ok('resolveTheme("city") fallback false · id city', (function () { const r = K.resolveTheme('city'); return r && r.fallback === false && r.id === 'city' && r.requested === 'city' && r.theme.label === '현대 시티'; })());
  ok('resolveTheme("atlantis") → { id:"forest", fallback:true, requested:"atlantis" }', (function () { const r = K.resolveTheme('atlantis'); return r && r.fallback === true && r.id === 'forest' && r.requested === 'atlantis'; })());
  ok('resolveTheme(undefined) → 기본 테마 forest · fallback true', (function () { const r = K.resolveTheme(undefined); return r && r.fallback === true && r.id === 'forest' && r.requested === null; })());
  ok('resolvePath(entry) / resolvePath("forest/x.gltf") / 이미 루트 경로', K.resolvePath(m1) === 'assets/models/kaykit/forest/Tree_1_A_Color1.gltf' && K.resolvePath('forest/x.gltf') === 'assets/models/kaykit/forest/x.gltf' && K.resolvePath('assets/models/kaykit/forest/x.gltf') === 'assets/models/kaykit/forest/x.gltf' && K.resolvePath(null) === null);

  /* ================================================================ [6] 로더 (가짜 GLTFLoader) */
  console.log('\n[6] GLTFLoader 캐시 로더 · loadTheme · 폴백 · 실패 처리 · loadCatalog');
  const s2 = makeSandbox({});
  const K2 = s2.K;
  K2.setCatalog(catalog);

  // 6-1 loadModel 캐시
  const pA = K2.loadModel('forest', 'tree_1_a_color1');
  const pB = K2.loadModel('forest/tree_1_a_color1');
  const pC = K2.loadModel(m1);
  ok('loadModel 동일 모델 → 같은 Promise (중복 요청 0)', pA === pB && pB === pC && s2.calls.length === 1, { calls: s2.calls.length });
  const gA = await pA; const gB = await pC;
  ok('loadModel resolve → gltf.scene · URL = assets/models/kaykit/forest/Tree_1_A_Color1.gltf', gA === gB && gA.scene.name === 'scene:assets/models/kaykit/forest/Tree_1_A_Color1.gltf' && s2.calls[0] === 'assets/models/kaykit/forest/Tree_1_A_Color1.gltf', gA && gA.scene);
  ok('stats — requests 1 · loaded 1 · failed 0 · cacheHits ≥ 2 · cacheSize 1', (function () { const st = K2.stats(); return st.requests === 1 && st.loaded === 1 && st.failed === 0 && st.cacheHits >= 2 && K2.cacheSize() === 1; })(), K2.stats());
  const eUnk = await rejects(K2.loadModel('forest', 'no_such_model'));
  ok('loadModel 미지 모델 → reject(unknown model)', !!eUnk && /unknown model/.test(eUnk.message), eUnk && eUnk.message);
  const eUnk2 = await rejects(K2.loadModel({}));
  ok('loadModel 잘못된 객체 → reject', !!eUnk2 && /unknown model/.test(eUnk2.message));

  // 6-2 loadTheme 4테마
  const before = s2.calls.length;
  const rForest = await K2.loadTheme('forest');
  ok('loadTheme("forest") → theme forest · fallback false · 17모델 · 실패 0',
    rForest.theme === 'forest' && rForest.fallback === false && rForest.requested === 'forest' && rForest.models.length === 17 && rForest.failed.length === 0 && rForest.label === '자연 숲' && rForest.block === 'world-forest',
    { theme: rForest.theme, n: rForest.models.length, failed: rForest.failed.length });
  ok('loadTheme 각 모델 — gltf 존재 · path 루트 · 역할', rForest.models.every(function (m) { return m.gltf && m.gltf.scene && m.path === 'assets/models/kaykit/' + m.file && m.pack === 'forest' && !!m.role; }));
  ok('loadTheme 신규 요청 = featured 17 − 이미 캐시된 tree_1_a_color1 1 = 16건', s2.calls.length - before === 16, s2.calls.length - before);
  const before2 = s2.calls.length;
  const rForest2 = await K2.loadTheme('forest');
  ok('loadTheme("forest") 재호출 → 추가 요청 0 (캐시) · 같은 결과 17모델', s2.calls.length === before2 && rForest2.models.length === 17 && rForest2.models[0].gltf === rForest.models[0].gltf);
  ok('stats.themeLoads 2 · cacheHits 20 (pB·pC 2 + 1차 테마 1 + 2차 테마 17) · requests 17', K2.stats().themeLoads === 2 && K2.stats().cacheHits === 20 && K2.stats().requests === 17, K2.stats());

  // 폴백
  const rFall = await K2.loadTheme('atlantis');
  ok('loadTheme("atlantis") → theme forest · fallback true · requested atlantis · 17모델 · 추가 요청 0',
    rFall.theme === 'forest' && rFall.fallback === true && rFall.requested === 'atlantis' && rFall.models.length === 17 && s2.calls.length === before2, { theme: rFall.theme, fb: rFall.fallback });
  const rUndef = await K2.loadTheme();
  ok('loadTheme() 인자 없음 → 기본 테마 forest · fallback true', rUndef.theme === 'forest' && rUndef.fallback === true && rUndef.requested === null);

  const rMed = await K2.loadTheme('medieval');
  ok('loadTheme("medieval") → 37모델 · 실패 0 · 4색 팩토리 변형 없음(blue·neutral만)', rMed.models.length === 37 && rMed.failed.length === 0 && rMed.models.every(function (m) { return !/_red|_green|_yellow/.test(m.id); }));
  const rCity = await K2.loadTheme('city');
  ok('loadTheme("city") → 28모델 · 실패 0', rCity.models.length === 28 && rCity.failed.length === 0 && rCity.label === '현대 시티');
  const rAdv = await K2.loadTheme('adventurers');
  ok('loadTheme("adventurers") → 20모델 · knight glb 포함 · 실패 0', rAdv.models.length === 20 && rAdv.failed.length === 0 && rAdv.models[0].id === 'knight' && rAdv.models[0].file === 'adventurers/Knight.glb' && rAdv.label === '모험가 옷장');
  ok('adventurers 로드 URL에 Knight.glb 포함', s2.calls.indexOf('assets/models/kaykit/adventurers/Knight.glb') >= 0);

  // all:true
  const beforeAll = s2.calls.length;
  const rMedAll = await K2.loadTheme('medieval', { all: true });
  ok('loadTheme("medieval",{all:true}) → 159모델 전부 (신규 122요청)', rMedAll.models.length === 159 && rMedAll.failed.length === 0 && s2.calls.length - beforeAll === 122, { n: rMedAll.models.length, newCalls: s2.calls.length - beforeAll });
  const rForestAll = await K2.loadTheme('forest', { all: true });
  ok('loadTheme("forest",{all:true}) → 105모델 전부', rForestAll.models.length === 105 && rForestAll.failed.length === 0);

  // loadPack + filter
  const rPack = await K2.loadPack('city', { category: 'vehicle' });
  ok('loadPack("city",{category:"vehicle"}) → 5대 · 모두 gltf · path 루트', rPack.models.length === 5 && rPack.failed.length === 0 && rPack.models.every(function (m) { return m.gltf && m.path.indexOf('assets/models/kaykit/city/') === 0; }));
  const rPackNo = await K2.loadPack('nope');
  ok('loadPack 미지 팩 → 빈 결과 (reject 아님)', rPackNo.models.length === 0 && rPackNo.failed.length === 0);

  // clearCache
  const cleared = K2.clearCache();
  ok('clearCache() → 캐시했던 키 수 반환 · cacheSize 0', cleared > 0 && K2.cacheSize() === 0, cleared);
  const beforeRe = s2.calls.length;
  await K2.loadModel('city', 'car_taxi');
  ok('clearCache 후 loadModel 재요청 1건', s2.calls.length - beforeRe === 1);

  // 6-3 실패 경로
  const s3 = makeSandbox({ behavior: function (url) { return /\/building_A\.gltf$/.test(url) ? 'fail' : 'ok'; } });
  s3.K.setCatalog(catalog);
  const rFail = await s3.K.loadTheme('city');
  ok('loadTheme 부분 실패 — city building_a 실패 → 27모델 + failed 1건 · reject 아님', rFail.models.length === 27 && rFail.failed.length === 1 && rFail.failed[0].id === 'building_a' && /fake load error/.test(rFail.failed[0].error), rFail.failed);
  ok('실패 모델은 캐시에서 제거 (stats.failed 1 · 이후 재시도 가능)', s3.K.stats().failed === 1 && s3.K.getModel('city', 'building_a') !== null);
  const beforeRetry = s3.calls.length;
  await s3.K.loadModel('city', 'building_a').then(function () { return null; }, function () { return null; });
  ok('실패 모델 loadModel 재시도 → 다시 요청', s3.calls.length - beforeRetry === 1);

  // 6-4 THREE 없음
  const s4 = makeSandbox({ three: false });
  s4.K.setCatalog(catalog);
  const eNoThree = await rejects(s4.K.loadModel('forest', 'bush_1_a_color1'));
  ok('THREE.GLTFLoader 없음 → reject · failed 1 · 캐시 미보관', !!eNoThree && /GLTFLoader unavailable/.test(eNoThree.message) && s4.K.stats().failed === 1 && s4.K.cacheSize() === 0, eNoThree && eNoThree.message);

  // 6-5 loadCatalog fetch 경로
  let fetchCalls = 0;
  const s5 = makeSandbox({ fetch: function (url) { fetchCalls++; return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(catalog); } }); } });
  const cat5 = await s5.K.loadCatalog();
  ok('loadCatalog() fetch 성공 → catalog.json 1회 요청 · setCatalog · isReady', cat5 === catalog && fetchCalls === 1 && s5.K.isReady() === true && s5.K.packIds().length === 4 && s5.K.stats().catalogLoads === 1);
  const cat5b = await s5.K.loadCatalog();
  ok('loadCatalog() 재호출 → fetch 0 (캐시된 Promise/카탈로그)', cat5b === catalog && fetchCalls === 1);
  await s5.K.loadCatalog({ url: 'assets/models/kaykit/catalog.json?x=1' });
  ok('카탈로그 준비 후 loadCatalog(opts) → fetch 0', fetchCalls === 1);

  // 6-6 loadCatalog 실패 → 재시도 가능
  let n6 = 0;
  const s6 = makeSandbox({ fetch: function () { n6++; if (n6 === 1) return Promise.resolve({ ok: false, status: 503, json: function () { return Promise.resolve({}); } }); return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(catalog); } }); } });
  const e6 = await rejects(s6.K.loadCatalog());
  ok('loadCatalog fetch 실패(503) → reject · isReady false', !!e6 && /catalog fetch failed/.test(e6.message) && s6.K.isReady() === false, e6 && e6.message);
  const cat6 = await s6.K.loadCatalog();
  ok('실패 뒤 loadCatalog 재시도 → 성공 (Promise 캐시 초기화됨)', cat6 === catalog && n6 === 2 && s6.K.isReady() === true, { n6: n6 });

  // 6-7 fetch 없음 → XHR 경로
  function FakeXHR() { this.status = 0; this.responseText = ''; }
  FakeXHR.prototype.open = function (m, url) { this.url = url; };
  FakeXHR.prototype.send = function () { this.status = 200; this.responseText = JSON.stringify(catalog); if (this.onload) this.onload(); };
  const s7 = makeSandbox({ XMLHttpRequest: FakeXHR });
  const cat7 = await s7.K.loadCatalog();
  ok('fetch 없음 · XHR 경로 → catalog 로드 (JSON.parse · 4팩 · isReady)', !!cat7 && cat7.schema === 'kaykit-catalog/1' && cat7.packs.forest.models.length === 105 && s7.K.isReady() === true && s7.K.packIds().length === 4);

  // 6-8 fetch 도 XHR 도 없음 → reject
  const s8 = makeSandbox({});
  const e8 = await rejects(s8.K.loadCatalog());
  ok('fetch·XHR 둘 다 없음 → reject(안내 메시지)', !!e8 && /no fetch\/XHR/.test(e8.message), e8 && e8.message);

  // 6-9 CPL 연결
  const s9 = makeSandbox({});
  ok('window.CPL 있으면 CPL.KayKitCatalog 도 연결', (function () {
    const sb = { console, CPL: {} };
    sb.window = sb; sb.globalThis = sb;
    vm.createContext(sb);
    new vm.Script(moduleSrc, { filename: 'petland-v153-kaykit-catalog.js' }).runInContext(sb);
    return sb.KayKitCatalog && sb.CPL.KayKitCatalog === sb.KayKitCatalog;
  })());

  console.log('\n==== v153 KayKit catalog: ' + PASS + ' PASS / ' + FAIL + ' FAIL ── ok() ' + (PASS + FAIL) + '건 · 세부 체크 ' + rawChecks + '+건 ====');
  if (FAIL) { console.log('FAILS:', FAILS.join(' | ')); process.exitCode = 1; }
})().catch(function (e) { console.error('HARNESS ERROR', e && e.stack || e); process.exitCode = 2; });
