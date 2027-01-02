/* 🎨 v173 병렬 2 — 아바타 커마 A안 (KayKit 컬러 · 소켓 악세서리 · 4갈래 직업 미리보기 · 인게임 옷장/가방 연동)
   실행: node tests/v173-avatar.test.js   (Node 22 + jsdom + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 로드 1줄(링크 체인 뒤) · CSS 톤(다크 슬레이트/골드 림/backdrop-filter none/크림 0)
   [1] 옵션·상태 — 5·6·8·8·6·5 = 38옵션 · 57,600조합 · normalize 안전 폴백 · D.game.avatar(=D.S.avatar) 저장 · SAVE_KEY 불변 ·
       구 세이브(avatar 없음) 보충 · 저장/재로드 왕복 · 손상 값 0 폴백
   [2] applyToHero(THREE 실제) — 부위별 곱셈 틴트(의상·망토·머리·피부) · 텍스처(map) 보존 · 원본 재질 불변 ·
       무기/방패/손 슬롯 무접촉 · 재질 clone 1회 캐싱(반복 적용 신규 clone 0) · 금속 은은한 틴트 ·
       hatAcc/backAcc 소켓(뼈 부착·castShadow=false·1~2메시·위치) · 교체/해제 · release 원본 복원+dispose · hero.dispose 래핑
   [3] 4갈래 직업 미리보기 — JOBS 4갈래(전사/원거리/마법/서포트) 12클래스 정확히 1회 · 대표 모델 · 패널 HTML 38버튼 · 단계/직업 탭 HTML
   [4] #creatorScr 통합(jsdom) — 1단계 외형 꾸미기(패널 표시·직업 숨김) → 옵션 클릭 즉시 저장+미리보기 3D 반영 · 랜덤 ·
       2단계 직업 선택(직업 탭·갈래별 클래스 필터) · 갈래 클릭 → 대표 모델 전환+무기 포즈(demoAttack)+외형 유지 ·
       되돌아가기 · UI.creatorState 확장 · W.makeClassHero 훅 + hero.dispose 시 release
   [5] 인게임 옷장/가방/모달 — 옷장 모달 버튼 주입 · 가방 버튼 주입 · #v173AvatarModal 열기/옵션 클릭 → 필드 히어로 즉시 반영/닫기
*/
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 500))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }
function near(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-4 : eps); }
function colNear(c, exp, eps) { return near(c.r, exp.r, eps) && near(c.g, exp.g, eps) && near(c.b, exp.b, eps); }
function expectMul(baseHex, hex, k) { const c = new THREE.Color(baseHex); if (hex != null) c.lerp(new THREE.Color(hex), k); return c; }

const MOD_PATH = 'js/petland-v173-avatar.js';
const CSS_PATH = 'style-v173-avatar.css';
const TEST_PATH = 'tests/v173-avatar.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const SAVE_KEY = 'cube-pet-land-v24-save';
const SAVE_VERSION = 24;
const URL0 = 'https://scbaek-bit.github.io/fantasy-3d-world/';
const CLASS_LIST = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const CLASS_KO = { knight: '전사', barbarian: '버서커', mage: '마법사', rogue: '로그', ranger: '궁수', paladin: '성기사', ninja: '닌자', witch: '마녀', blackknight: '흑기사', vampire: '뱀파이어', druid: '드루이드', cleric: '사제' };

/* ================================================================ 가짜 히어로 루트 (실제 THREE) */
const TEX = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
TEX.needsUpdate = true;
function mkHeroRoot(label) {
  const root = new THREE.Group(); root.name = 'CPLHeroModel_' + label;
  const bones = {};
  [['hips', 0, 0.75, 0], ['spine', 0, 0.9, 0], ['chest', 0, 1.0, 0], ['head', 0, 1.2, 0],
   ['handslotr', 0.3, 0.75, 0.15], ['handslotl', -0.3, 0.75, 0.15]].forEach((b) => {
    const o = new THREE.Object3D(); o.name = b[0]; o.position.set(b[1], b[2], b[3]); root.add(o); bones[b[0]] = o;
  });
  const mk = (name, geo, pos, parent, matOpts) => {
    const mat = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, map: TEX, name: label + '_texture' }, matOpts || {}));
    const m = new THREE.Mesh(geo, mat); m.name = name;
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    (parent || root).add(m);
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const meshes = {
    body: mk(label + '_Body', box(0.3, 0.34, 0.2), [0, 1.0, 0]),
    armL: mk(label + '_ArmLeft', box(0.1, 0.3, 0.1), [0.22, 1.0, 0]),
    armR: mk(label + '_ArmRight', box(0.1, 0.3, 0.1), [-0.22, 1.0, 0]),
    legL: mk(label + '_LegLeft', box(0.1, 0.35, 0.1), [0.09, 0.6, 0]),
    legR: mk(label + '_LegRight', box(0.1, 0.35, 0.1), [-0.09, 0.6, 0]),
    cape: mk(label + '_Cape', box(0.3, 0.4, 0.03), [0, 1.0, -0.14]),
    head: mk(label + '_Head', box(0.26, 0.30, 0.26), [0, 1.22, 0]),
    helmet: mk(label + '_Helmet', box(0.30, 0.12, 0.30), [0, 1.38, 0]),
    sword: mk('1H_Sword', box(0.05, 0.7, 0.05), [0, 0.1, 0], bones.handslotr),
    shield: mk('Round_Shield', box(0.4, 0.4, 0.05), [0, 0, 0], bones.handslotl),
    shoulder: mk(label + '_ShoulderLeft', box(0.12, 0.12, 0.14), [0.2, 1.16, 0], null, { name: label + '_metallic', metalness: 0.7, roughness: 0.35 })
  };
  return { root: root, bones: bones, meshes: meshes };
}

/* ================================================================ JSDOM 하네스 (실제 petland-data.js + 모듈) */
function bootAvatar(opts) {
  opts = opts || {};
  const html = '<!doctype html><html><head></head><body>' +
    '<div id="creatorScr" class="gds-front gds-creator" aria-hidden="true">' +
      '<div class="cr-options">' +
        '<div class="cr-class-picker"><div class="cr-classes" id="crClasses"></div></div>' +
        '<details id="crMore" open><summary>직업 상세</summary></details>' +
        '<div class="cr-colors"><div id="crColors"></div></div>' +
        '<div class="cr-name"><input id="crNameInput" value="큐비"></div>' +
      '</div>' +
      '<div class="cr-footer"><button type="button" id="crStart">모험 시작</button></div>' +
    '</div>' +
    '<div id="v153WardrobeModal" class="v9-modal"><div class="v153-wd-sheet">' +
      '<header class="v153-wd-head"><div class="v153-wd-titlewrap"><h2 class="v153-wd-title">모험가 옷장</h2></div></header>' +
      '<div class="v153-wd-eqbar" id="v153WdEqBar"><span class="v153-wd-eqlabel">현재 장착</span><button id="v153WdUnequip">장착 해제</button></div>' +
      '<div class="v153-wd-grid" id="v153WdGrid"></div></div></div>' +
    '<div id="bagModal" class="v9-modal"><div id="bagBody"></div></div>' +
    '<div id="heroHud" class="v9-herohud"></div>' +
    '</body></html>';
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window, doc = win.document;
  win.THREE = THREE;
  if (opts.seedSave) win.localStorage.setItem(SAVE_KEY, opts.seedSave);
  win.eval(read('js/petland-data.js'));
  const D = win.CPL;
  D.HERO_CLASSES = {}; D.HERO_ORDER = [];
  CLASS_LIST.forEach((k) => { D.HERO_CLASSES[k] = { cls: k, ko: CLASS_KO[k], color: '#ffffff' }; D.HERO_ORDER.push(k); });
  win.CPL.W = win.CPL.W || {};
  if (!opts.noUI) {
    let fakeHero = { group: mkHeroRoot('knight').root, acts: { Attack: {} } };
    const setCharCalls = [], state = { attacks: 0, rends: 0, previewCls: null };
    const fakePreview = {
      hero() { return fakeHero; },
      setChar(cls) { setCharCalls.push(cls); fakeHero = { group: mkHeroRoot(cls).root, acts: { Attack: {} } }; },
      demoAttack() { state.attacks++; return true; }
    };
    const cards = doc.getElementById('crClasses');
    cards.innerHTML = CLASS_LIST.map((k) => '<button type="button" class="cr-card" data-cr-cls="' + k + '"><b>' + CLASS_KO[k] + '</b></button>').join('');
    cards.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cr-cls]'); if (!b) return;
      D.UI._cls = b.getAttribute('data-cr-cls'); D.UI.refreshCreatorRender();
    });
    D.UI = {
      _cls: 'knight',
      openCreator() { const m = doc.getElementById('creatorScr'); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); this.refreshCreatorRender(); return true; },
      refreshCreatorRender() {
        state.rends++;
        doc.querySelectorAll('#crClasses .cr-card').forEach((c) => c.classList.toggle('on', c.getAttribute('data-cr-cls') === this._cls));
        if (state.previewCls !== this._cls) { state.previewCls = this._cls; fakePreview.setChar(this._cls); }
        return true;
      },
      creatorPreview() { return fakePreview; },
      creatorState() { return { open: doc.getElementById('creatorScr').classList.contains('open'), cls: this._cls }; }
    };
    win.__test = { fakePreview, setCharCalls, state, getHero() { return fakeHero; } };
  }
  win.eval(MOD);
  const API = D.Avatar;
  return { dom, win, doc, D, W: D.W, API };
}

/* ================================================================ [0] 문법 · 로드 · CSS 톤 */
section('[0] 문법 · index.html 로드 1줄(링크 체인 뒤) · CSS 톤');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  const cssLinks = HTML.match(/<link[^>]+style-v173-avatar\.css\?v=176[^>]*>/g) || [];
  const jsTags = HTML.match(/<script[^>]+petland-v173-avatar\.js\?v=176[^>]*><\/script>/g) || [];
  ok('index.html — CSS 1줄(style-v172-light-sweep 뒤 · link 체인 최후미) + JS 1줄(petland-v171-field-life 뒤 · body 끝)',
    cssLinks.length === 1 && jsTags.length === 1 &&
    HTML.indexOf('style-v172-light-sweep.css?v=176') < HTML.indexOf('style-v173-avatar.css?v=176') &&
    HTML.indexOf('style-v173-avatar.css?v=176') < HTML.indexOf('</head>') &&
    HTML.indexOf('js/petland-v171-field-life.js?v=176') < HTML.indexOf('js/petland-v173-avatar.js?v=176') &&
    HTML.indexOf('js/petland-v173-avatar.js?v=176') < HTML.indexOf('</body>'),
    { cssLinks: cssLinks.length, jsTags: jsTags.length });
  const cssCode = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  ok('CSS 톤 — 다크 슬레이트 rgba(16,24,38,.92) · 골드 림 rgba(232,199,122,.44) · backdrop-filter:none',
    /rgba\(\s*16,\s*24,\s*38,\s*(\.92|0\.92)\s*\)/.test(cssCode) &&
    /rgba\(\s*232,\s*199,\s*122,\s*(\.44|0\.44)\s*\)/.test(cssCode) &&
    /backdrop-filter:\s*none/.test(cssCode) && /-webkit-backdrop-filter:\s*none/.test(cssCode));
  ok('CSS 크림/흰 박스 0 · 원형 라인/링 0 (border-radius:50% · 999px 없음)',
    !/(#fff\b|#FFF9EF|#FFF8EC|#fffaf0|#fdf6e9)/i.test(cssCode) && !/border-radius:\s*(50%|999px)/.test(cssCode) &&
    !/background:\s*(white|#fff)/i.test(cssCode));
  ok('CSS 스코프 — 신규 .v173-* / #crV173* / #v173AvatarModal 만 (기존 셀렉터 덮어쓰기 0 · 모달 z-index 200)',
    /\.v173-av-panel\b/.test(cssCode) && /\.v173-cr-step\b/.test(cssCode) && /\.v173-cr-jobs\b/.test(cssCode) &&
    /\.v173-av-sheet\b/.test(cssCode) && /z-index:\s*200/.test(cssCode) && /#v173AvatarModal|\.v173-av-modal/.test(cssCode));
}

/* ================================================================ [1] 옵션 · 상태 · 저장 호환 */
section('[1] 옵션 38 · 조합 57,600 · normalize · 저장/재로드 호환');
const ENV = bootAvatar();
const { win, doc, D, API } = ENV;
{
  const c = API.counts();
  ok('옵션 수 — 피부 5 · 머리 6 · 의상 8 · 망토 8 · 머리장식 6 · 등장식 5 = 38옵션 · 57,600조합',
    c.skinTone === 5 && c.hairTone === 6 && c.outfitTint === 8 && c.capeTint === 8 && c.hatAcc === 6 && c.backAcc === 5 && c.totalOptions === 38 && c.combinations === 57600, c);
  const hatKo = API.OPTIONS.hatAcc.map((o) => o.ko).join(',');
  const backKo = API.OPTIONS.backAcc.map((o) => o.ko).join(',');
  ok('악세서리 라벨 — 머리: 없음/황금 왕관/동물 귀/작은 꽃/마법 모자/날개 헤어핀 · 등: 없음/작은 날개/모험가 배낭/빛나는 링/리본',
    hatKo === '없음,황금 왕관,동물 귀,작은 꽃,마법 모자,날개 헤어핀' && backKo === '없음,작은 날개,모험가 배낭,빛나는 링,리본', { hatKo, backKo });
  ok('기본값 — 전부 0 · D.Avatar/D.V173Avatar/window.Avatar/window.D.Avatar 별칭',
    JSON.stringify(API.defaultAvatar()) === JSON.stringify({ skinTone: 0, hairTone: 0, outfitTint: 0, capeTint: 0, hatAcc: 0, backAcc: 0 }) &&
    D.V173Avatar === API && win.Avatar === API && win.D && win.D.Avatar === API);
  const n = API.normalize({ skinTone: 99, hairTone: 'rose', outfitTint: '없는값', capeTint: -3, hatAcc: 'crown', backAcc: 'wings' });
  ok('normalize 안전 폴백 — 범위 초과 clamp(99→4) · id 문자열(rose→2, crown→1) · 미지 값 0 · 음수 0',
    n.skinTone === 4 && n.hairTone === 2 && n.outfitTint === 0 && n.capeTint === 0 && n.hatAcc === 1 && n.backAcc === 1, n);
  ok('normalize null/쓰레기 → 기본값', JSON.stringify(API.normalize(null)) === JSON.stringify(API.defaultAvatar()) && JSON.stringify(API.normalize('xx')) === JSON.stringify(API.defaultAvatar()));
  /* 저장 */
  ok('SAVE_KEY/SAVE_VERSION 불변 — cube-pet-land-v24-save · 24 · D.S.avatar === D.game.avatar 별칭',
    D.SAVE_KEY === SAVE_KEY && D.SAVE_VERSION === SAVE_VERSION && D.S.avatar === D.game.avatar);
  API.setField('skinTone', 2); API.setField('outfitTint', 4); API.setField('hatAcc', 3); API.setField('backAcc', 2);
  const raw = JSON.parse(win.localStorage.getItem(SAVE_KEY));
  ok('D.game.avatar 저장 — D.save 경유 localStorage에 {skinTone:2, outfitTint:4, hatAcc:3, backAcc:2}',
    raw && raw.avatar && raw.avatar.skinTone === 2 && raw.avatar.outfitTint === 4 && raw.avatar.hatAcc === 3 && raw.avatar.backAcc === 2, raw && raw.avatar);
  const st = API.state();
  ok('state() 스냅샷 — 현재 값 복사본', st.skinTone === 2 && st.outfitTint === 4 && st.hatAcc === 3 && st.backAcc === 2);
  /* 저장/재로드 왕복 */
  D.game.avatar = API.defaultAvatar();   /* 메모리만 초기화(저장 안 함) → 저장본에서 재로드 */
  D.load();
  ok('저장/재로드 왕복 — D.load 후 avatar 복원(skinTone 2 · outfitTint 4 · hatAcc 3 · backAcc 2)',
    D.game.avatar.skinTone === 2 && D.game.avatar.outfitTint === 4 && D.game.avatar.hatAcc === 3 && D.game.avatar.backAcc === 2, D.game.avatar);
  /* 구 세이브(avatar 없음) → 기본값 보충 */
  win.localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 24, hero: { cls: 'knight', gearLv: 1, tint: 0 }, captured: [], coins: 50, arcade: D.defaultGame().arcade }));
  const loadedOld = D.load();
  ok('구 세이브(avatar 필드 없음) — D.load true · 기본 avatar 안전 보충',
    loadedOld === true && JSON.stringify(D.game.avatar) === JSON.stringify(API.defaultAvatar()), D.game.avatar);
  /* 손상 값 정화 */
  D.game.avatar = { skinTone: 'NaN', hairTone: 999, outfitTint: null, capeTint: 'emerald', hatAcc: {}, backAcc: 'wings' };
  D.save();
  ok('손상 avatar 정화 — save 래퍼가 normalize(문자열 NaN→0 · 999→5 clamp · null→0 · emerald→3 · {}→0 · wings→1)',
    D.game.avatar.skinTone === 0 && D.game.avatar.hairTone === 5 && D.game.avatar.outfitTint === 0 && D.game.avatar.capeTint === 3 && D.game.avatar.hatAcc === 0 && D.game.avatar.backAcc === 1, D.game.avatar);
  D.reset();
  ok('D.reset 후 기본 avatar', JSON.stringify(API.state()) === JSON.stringify(API.defaultAvatar()));
  ok('데이터 훅 즉시 설치 — D.defaultGame/D.load/D.save/D.reset 모두 __v173av 래핑 1겹 · defaultGame() 마다 독립 avatar 기본값',
    D.defaultGame.__v173av === true && D.load.__v173av === true && D.save.__v173av === true && D.reset.__v173av === true &&
    D.load.__orig && D.load.__orig.__v173av !== true &&
    JSON.stringify(D.defaultGame().avatar) === JSON.stringify(API.defaultAvatar()) && D.defaultGame().avatar !== D.defaultGame().avatar);
}

/* ================================================================ [2] applyToHero — 실제 THREE */
section('[2] applyToHero(THREE 실제) — 부위별 틴트 · 캐싱 · 소켓 악세서리 · release');
{
  const H = mkHeroRoot('Knight');
  const root = H.root, m = H.meshes;
  const orig = { body: m.body.material, cape: m.cape.material, head: m.head.material, helmet: m.helmet.material, sword: m.sword.material, shield: m.shield.material, shoulder: m.shoulder.material };
  const av1 = { skinTone: 4, hairTone: 1, outfitTint: 1, capeTint: 2, hatAcc: 1, backAcc: 1 };
  const r1 = API.applyToHero(root, av1);
  ok('applyToHero 성공 — tinted 9(몸통·양팔·양다리·망토·머리·헬멧·숄더) · 무기/방패 무접촉',
    r1.ok === true && r1.tinted === 9 && r1.scanned === 9 &&
    m.sword.material === orig.sword && m.shield.material === orig.shield &&
    m.body.material !== orig.body, { tinted: r1.tinted, scanned: r1.scanned });
  ok('의상 주색(로열 블루 #4F8CFF) — 몸통·팔·다리 동일 틴트(원본 흰색 × lerp 0.88) · 텍스처 map 보존 · 원본 재질 불변',
    colNear(m.body.material.color, expectMul('#ffffff', '#4F8CFF', 0.88)) &&
    colNear(m.armL.material.color, expectMul('#ffffff', '#4F8CFF', 0.88)) &&
    colNear(m.legR.material.color, expectMul('#ffffff', '#4F8CFF', 0.88)) &&
    m.body.material.map === TEX && orig.body.color.r === 1 && orig.body.color.g === 1 && orig.body.color.b === 1,
    { body: m.body.material.color.getHexString(), mapSame: m.body.material.map === TEX });
  ok('망토 색(로열 블루 #3F6FE0) — Cape 만 별도 틴트',
    colNear(m.cape.material.color, expectMul('#ffffff', '#3F6FE0', 0.88)) && m.cape.material !== m.body.material);
  const expHead = expectMul('#ffffff', '#9A6544', 0.72); expHead.lerp(new THREE.Color('#FFD86B'), 0.22);
  ok('머리(Head) — 피부 초콜릿(#9A6544) 0.72 + 머리 황금(#FFD86B) 강조 0.22 혼합',
    colNear(m.head.material.color, expHead), { got: m.head.material.color.getHexString(), exp: expHead.getHexString() });
  ok('투구(Helmet) — 머리 강조 톤 황금(#FFD86B) 0.80', colNear(m.helmet.material.color, expectMul('#ffffff', '#FFD86B', 0.80)));
  ok('금속 숄더(_metallic) — 의상 색 은은하게 lerp 0.35', colNear(m.shoulder.material.color, expectMul('#ffffff', '#4F8CFF', 0.35)));
  ok('손 슬롯(handslotr) 아래 검은 원본 재질 그대로 · clone 0',
    m.sword.material === orig.sword && m.shield.material === orig.shield);

  /* 소켓 — 황금 왕관(head) + 작은 날개(chest) */
  root.updateMatrixWorld(true);
  const crown = root.getObjectByName('v173_hat_crown');
  const wings = root.getObjectByName('v173_back_wings');
  const wp = new THREE.Vector3();
  if (crown) crown.getWorldPosition(wp);
  ok('hatAcc=황금 왕관 — head 뼈에 부착 · 머리 꼭대기(y≈1.37-0.015) 위 · 1~2 메시 · castShadow=false',
    !!crown && crown.parent === H.bones.head && near(wp.y, 1.37 - 0.015, 0.02) && near(wp.x, 0, 0.01) &&
    crown.children.length >= 1 && crown.children.length <= 2 &&
    crown.children.every((c) => c.isMesh && c.castShadow === false && c.receiveShadow === false),
    { parent: crown && crown.parent && crown.parent.name, pos: wp.toArray().map((v) => +v.toFixed(3)), meshes: crown && crown.children.length });
  const wp2 = new THREE.Vector3();
  if (wings) wings.getWorldPosition(wp2);
  ok('backAcc=작은 날개 — chest 뼈에 부착 · 등 뒤(z<0 · y≈1.02) · 1~2 메시 · castShadow=false',
    !!wings && wings.parent === H.bones.chest && wp2.z < -0.15 && wp2.y > 0.9 && wp2.y < 1.2 &&
    wings.children.length >= 1 && wings.children.length <= 2 && wings.children.every((c) => c.castShadow === false),
    { parent: wings && wings.parent && wings.parent.name, pos: wp2.toArray().map((v) => +v.toFixed(3)), meshes: wings && wings.children.length });
  const boxHat = new THREE.Box3().setFromObject(crown);
  ok('악세서리 크기 — 루트(1.42m) 공간에서 왕관 폭 0.18~0.32m (과대/과소 0)',
    (boxHat.max.x - boxHat.min.x) > 0.18 && (boxHat.max.x - boxHat.min.x) < 0.32, { w: +(boxHat.max.x - boxHat.min.x).toFixed(3), h: +(boxHat.max.y - boxHat.min.y).toFixed(3) });

  /* 재적용 — 색만 변경 시 clone 재사용 */
  const clonesAfter1 = API.inspect(root).clones;
  const av2 = { skinTone: 0, hairTone: 0, outfitTint: 2, capeTint: 4, hatAcc: 2, backAcc: 3 };
  const r2 = API.applyToHero(root, av2);
  const clonesAfter2 = API.inspect(root).clones;
  ok('재적용(다른 팔레트) — 신규 clone 0(캐싱 재사용) · 색상은 새 팔레트로 갱신',
    r2.ok === true && clonesAfter1 === clonesAfter2 && colNear(m.body.material.color, expectMul('#ffffff', '#E5564B', 0.88)) &&
    colNear(m.cape.material.color, expectMul('#ffffff', '#E9B949', 0.88)) &&
    colNear(m.head.material.color, expectMul('#ffffff', '#FFE3C8', 0.72)), { clonesAfter1, clonesAfter2 });
  ok('소켓 교체 — 왕관→동물 귀(2메시) · 날개→빛나는 링(1메시) · 이전 소켓 제거(중복 0)',
    !root.getObjectByName('v173_hat_crown') && !!root.getObjectByName('v173_hat_ears') && root.getObjectByName('v173_hat_ears').children.length === 2 &&
    !root.getObjectByName('v173_back_wings') && !!root.getObjectByName('v173_back_ring') && root.getObjectByName('v173_back_ring').children.length === 1);
  /* 반복 적용 20회 — 누수 0 */
  for (let i = 0; i < 20; i++) API.applyToHero(root, { skinTone: i % 5, hairTone: i % 6, outfitTint: i % 8, capeTint: i % 8, hatAcc: i % 6, backAcc: i % 5 });
  ok('반복 적용 20회 — 재질 clone 수 불변(누수 0) · 소켓은 각 1개만', API.inspect(root).clones === clonesAfter1 &&
    (() => { let hats = 0, backs = 0; root.traverse((o) => { if (o.userData && o.userData.v173Acc && o.isGroup) { if (o.userData.slot === 'hat') hats++; if (o.userData.slot === 'back') backs++; } }); return hats === 1 && backs === 1; })());
  /* none 해제 */
  API.applyToHero(root, { hatAcc: 0, backAcc: 0 });
  ok('악세서리 없음(0) — hat/back 소켓 전부 제거', !root.getObjectByName('v173_hat_ears') && !root.getObjectByName('v173_back_ring'));

  /* 원본 재질 변경(기존 크리에이터 의상 색 tintCloth) → 재적용 시 clone 기준값 동기화 */
  const H3 = mkHeroRoot('Knight');
  API.applyToHero(H3.root, { outfitTint: 1 });
  API.release(H3.root);
  const trueOrig = H3.meshes.body.material;   /* release 후 원본 복원 */
  API.applyToHero(H3.root, { outfitTint: 1 });
  const cloned2 = H3.meshes.body.material;
  trueOrig.color.setHex(0x804020);   /* 원본이 바뀜 (setPreviewTint 모사) */
  const newTex = new THREE.DataTexture(new Uint8Array([10, 20, 30, 255]), 1, 1);
  trueOrig.map = newTex;
  API.applyToHero(H3.root, { outfitTint: 1 });
  const expSynced = new THREE.Color(0x804020); expSynced.multiply(expectMul('#ffffff', '#4F8CFF', 0.88));
  ok('원본 재질 변경 동기화 — clone.color = 바뀐 원본색 × 틴트 · map 변경도 clone 에 반영 · clone 재생성 0',
    H3.meshes.body.material === cloned2 && colNear(cloned2.color, expSynced) && cloned2.map === newTex, { got: cloned2.color.getHexString(), exp: expSynced.getHexString() });

  /* release — 원본 복원 + clone dispose */
  const cloneBody = m.body.material;
  let disposed = false; const od = cloneBody.dispose.bind(cloneBody);
  cloneBody.dispose = function () { disposed = true; od(); };
  API.applyToHero(root, { skinTone: 1, hatAcc: 1, backAcc: 2 });
  const rel = API.release(root);
  ok('release(root) — 원본 재질 복원 · clone dispose 호출 · 캐시 제거',
    rel === true && m.body.material === orig.body && disposed === true && API.inspect(root).cached === false && !root.getObjectByName('v173_hat_crown'));

  /* 히어로 api({group,model}) 입력 + hero.dispose 래핑 */
  const H2 = mkHeroRoot('Knight');
  let heroDisposed = false;
  const heroApi = { group: H2.root, model: H2.root, acts: { Attack: {} }, dispose() { heroDisposed = true; } };
  const r3 = API.applyToHero(heroApi, av1);
  ok('applyToHero(히어로 api 객체) — group 루트 인식 · 틴트+소켓 적용', r3.ok === true && H2.meshes.body.material !== H2.meshes.body.material.__orig && !!H2.root.getObjectByName('v173_hat_crown'));
  ok('release 는 원본 재질 참조를 되돌림 — release 후 body 재질 색 = 흰색',
    (API.release(heroApi), H2.meshes.body.material.color.r === 1 && H2.meshes.body.material.color.g === 1));
}

/* ================================================================ [3] 4갈래 직업 미리보기 · HTML */
section('[3] 4갈래 직업 미리보기 — JOBS · HTML');
{
  const J = API.JOBS;
  ok('JOBS 4갈래 — 전사/원거리/마법/서포트 · 대표 모델 knight/ranger/mage/cleric',
    J.length === 4 && J.map((j) => j.id).join(',') === 'warrior,ranged,magic,support' &&
    J.map((j) => j.ko).join(',') === '전사,원거리,마법,서포트' &&
    J.map((j) => j.cls).join(',') === 'knight,ranger,mage,cleric');
  const all = [].concat.apply([], J.map((j) => j.classes));
  ok('12클래스 정확히 1회씩 배정 — 중복 0 · 누락 0 · 대표 모델이 자기 갈래에 포함',
    all.length === 12 && new Set(all).size === 12 && CLASS_LIST.every((c) => all.includes(c)) && J.every((j) => j.classes.indexOf(j.cls) >= 0), J.map((j) => j.id + ':' + j.classes.length));
  ok('branchForClass — knight→warrior · ranger→ranged · mage→magic · cleric→support · 미지→warrior',
    API.branchForClass('knight') === 'warrior' && API.branchForClass('ranger') === 'ranged' && API.branchForClass('mage') === 'magic' &&
    API.branchForClass('cleric') === 'support' && API.branchForClass('???') === 'warrior');
  const html = API.buildAvatarPanelHTML({ skinTone: 1, hairTone: 2, outfitTint: 3, capeTint: 4, hatAcc: 2, backAcc: 1 }, { idp: 'crV173', next: true });
  const btnCount = (html.match(/data-av-field="/g) || []).length;
  const groups = (html.match(/class="v173-av-group"/g) || []).length;
  ok('외형 패널 HTML — 옵션 버튼 38개 · 6그룹 · 선택 표시(on/aria-pressed) · 랜덤 + 다음(단계2) 버튼',
    btnCount === 38 && groups === 6 && /data-v173-random="1"/.test(html) && /id="crV173Next"[^>]*data-v173-step="2"/.test(html) &&
    (html.match(/class="v173-av-opt[^"]* on"/g) || []).length === 6 && /data-av-field="hatAcc" data-av-val="2" aria-pressed="true"/.test(html));
  const step1 = API.buildCreatorStepHTML(1), step2 = API.buildStep ? '' : API.buildCreatorStepHTML(2);
  ok('단계 바 HTML — 1·2 두 버튼 · 현재 단계 on + aria-pressed',
    /data-v173-step="1"[^>]*aria-pressed="true"/.test(step1) && /data-v173-step="2"[^>]*aria-pressed="false"/.test(step1) &&
    /data-v173-step="2"[^>]*aria-pressed="true"/.test(step2));
  const jt = API.buildJobTabsHTML('magic');
  ok('직업 갈래 탭 HTML — 4버튼 · magic 만 on/aria-pressed=true', (jt.match(/data-job="/g) || []).length === 4 && /data-job="magic"[^>]*aria-pressed="true"/.test(jt) && (jt.match(/aria-pressed="true"/g) || []).length === 1);
}

/* ================================================================ [4] #creatorScr 통합 */
section('[4] #creatorScr — 1단계 외형 → 2단계 직업 4갈래 (실시간 3D 미리보기 · jsdom)');
{
  const E = bootAvatar();
  const { doc, win, D: Dc, API: A } = E;
  const T = win.__test;
  const UI = Dc.UI;
  ok('크리에이터 훅 — UI.openCreator · UI.refreshCreatorRender · UI.creatorState 래핑',
    UI.openCreator.__v173av === true && UI.refreshCreatorRender.__v173av === true && UI.creatorState.__v173av === true);
  UI.openCreator({ mode: 'new' });
  const stepEl = doc.getElementById('crV173Step'), panel = doc.getElementById('crV173Avatar'), jobs = doc.getElementById('crV173Jobs');
  ok('열기 — 단계 바·외형 패널·직업 탭 노드 주입(각 1개) · 기본 1단계',
    !!stepEl && !!panel && !!jobs && A.creatorView().step === 1 && A.creatorView().open === true);
  ok('1단계 표시 — 외형 패널 보임 · 직업 탭/직업 카드/상세/기존 색상 숨김 · 카드 12장 모두 숨김',
    panel.hidden === false && jobs.hidden === true && doc.querySelector('.cr-class-picker').hidden === true &&
    doc.getElementById('crMore').hidden === true && doc.querySelector('.cr-colors').hidden === true &&
    [...doc.querySelectorAll('#crClasses .cr-card')].every((c) => c.hidden === true));
  const optBtns = panel.querySelectorAll('[data-av-field]');
  ok('1단계 옵션 버튼 38개 · 단계 바 버튼 2개 · 다음 버튼(2단계) 존재',
    optBtns.length === 38 && stepEl.querySelectorAll('[data-v173-step]').length === 2 && !!doc.getElementById('crV173Next'));

  /* 옵션 클릭 → 즉시 저장 + 미리보기 히어로 3D 반영 */
  const beforeHead = T.getHero().group.getObjectByName('knight_Head');
  const beforeHeadMat = beforeHead.material;
  const skinBtn = panel.querySelector('[data-av-field="skinTone"][data-av-val="3"]');
  skinBtn.click();
  const afterHero = T.getHero().group;
  ok('옵션 클릭(피부 캐러멜=3) — D.game.avatar.skinTone 3 저장 · 패널 active/aria 갱신',
    Dc.game.avatar.skinTone === 3 &&
    doc.querySelector('#crV173Avatar [data-av-field="skinTone"][data-av-val="3"]').getAttribute('aria-pressed') === 'true' &&
    doc.querySelector('#crV173Avatar [data-v173-cur="skinTone"]').textContent === '캐러멜');
  const headAfter = afterHero.getObjectByName('knight_Head');
  ok('미리보기 3D 즉시 반영 — Head 재질 clone 재사용하며 피부 캐러멜(#C98B5E) 0.72 틴트로 갱신',
    !!headAfter && headAfter.material === beforeHeadMat && headAfter.material !== T.getHero().group.getObjectByName('knight_Body').material &&
    colNear(headAfter.material.color, expectMul('#ffffff', '#C98B5E', 0.72)),
    { got: headAfter && headAfter.material.color.getHexString(), exp: expectMul('#ffffff', '#C98B5E', 0.72).getHexString() });
  const hatBtn = doc.querySelector('#crV173Avatar [data-av-field="hatAcc"][data-av-val="1"]');
  hatBtn.click();
  ok('악세서리 클릭(황금 왕관=1) — 미리보기 head 뼈에 v173_hat_crown 부착 · 저장 hatAcc 1',
    Dc.game.avatar.hatAcc === 1 && !!T.getHero().group.getObjectByName('v173_hat_crown'));
  const savedRaw = JSON.parse(win.localStorage.getItem(SAVE_KEY));
  ok('옵션 클릭마다 D.save — localStorage avatar.skinTone 3 · hatAcc 1', savedRaw.avatar.skinTone === 3 && savedRaw.avatar.hatAcc === 1);
  /* 랜덤 */
  const prevSig = JSON.stringify(A.state());
  doc.querySelector('#crV173Avatar [data-v173-random]').click();
  ok('랜덤 외형 — 38옵션 범위 내 새 조합 · 악세서리 최소 1개 이상 · 저장 반영', A.stats().randoms === 1 && JSON.stringify(A.state()) !== prevSig &&
    Object.keys(A.state()).length === 6 && A.state().hatAcc >= 1 && A.state().backAcc >= 1);

  /* 2단계 이동 */
  doc.getElementById('crV173Next').click();
  ok('다음 클릭 → 2단계 — 외형 패널 숨김 · 직업 탭/직업 카드/상세/색상 표시',
    A.creatorView().step === 2 && panel.hidden === true && jobs.hidden === false &&
    doc.querySelector('.cr-class-picker').hidden === false && doc.getElementById('crMore').hidden === false && doc.querySelector('.cr-colors').hidden === false);
  const jobBtns = jobs.querySelectorAll('[data-job]');
  const visibleCards = () => [...doc.querySelectorAll('#crClasses .cr-card')].filter((c) => !c.hidden).map((c) => c.getAttribute('data-cr-cls'));
  ok('2단계 직업 탭 4갈래 · 현재 knight 갈래(전사)만 표시 — 전사 4명(knight/barbarian/paladin/blackknight)',
    jobBtns.length === 4 && A.creatorView().job === 'warrior' &&
    visibleCards().sort().join(',') === 'barbarian,blackknight,knight,paladin' &&
    jobs.querySelector('[data-job="warrior"]').getAttribute('aria-pressed') === 'true',
    { visible: visibleCards(), job: A.creatorView().job });

  /* 갈래 선택 → 대표 모델 + 무기 포즈 + 외형 유지 */
  const avBeforeSwitch = A.state();
  jobs.querySelector('[data-job="magic"]').click();
  ok('마법 갈래 클릭 — 대표 마법사(mage)로 즉시 전환 · preview.setChar(mage) · 무기 포즈 demoAttack 1회',
    UI._cls === 'mage' && T.setCharCalls[T.setCharCalls.length - 1] === 'mage' && T.state.attacks === 1 && A.creatorView().job === 'magic' && A.creatorView().cls === 'mage',
    { cls: UI._cls, calls: T.setCharCalls, attacks: T.state.attacks });
  ok('전환 후 직업 카드 — 마법 갈래 3명(mage/witch/druid)만 표시', visibleCards().sort().join(',') === 'druid,mage,witch', visibleCards());
  const heroAfterMagic = T.getHero().group;
  const magicBody = heroAfterMagic.getObjectByName('mage_Body');
  const magicHat = heroAfterMagic.getObjectByName('v173_hat_' + A.OPTIONS.hatAcc[avBeforeSwitch.hatAcc].id);
  const mBodyColor = magicBody && magicBody.material.color;
  ok('외형 그대로 유지 — 갈래 전환 뒤에도 악세서리·틴트가 새 모델(마법사)에 즉시 적용',
    !!(magicHat && magicHat.parent === heroAfterMagic.getObjectByName('head')) &&
    !!mBodyColor && colNear(mBodyColor, expectMul('#ffffff', (avBeforeSwitch.outfitTint === 0 ? null : A.OPTIONS.outfitTint[avBeforeSwitch.outfitTint].hex), 0.88)) &&
    JSON.stringify(A.state()) === JSON.stringify(avBeforeSwitch),
    { hat: magicHat && magicHat.name, outfitTint: avBeforeSwitch.outfitTint });

  jobs.querySelector('[data-job="support"]').click();
  ok('서포트 갈래 — cleric 1명 · 카드 1장만 표시 · demoAttack 2회', UI._cls === 'cleric' && A.creatorView().job === 'support' && visibleCards().join(',') === 'cleric' && T.state.attacks === 2);
  jobs.querySelector('[data-job="ranged"]').click();
  ok('원거리 갈래 — ranger(대표) · 카드 4장(ranger/rogue/ninja/vampire) · demoAttack 3회', UI._cls === 'ranger' && A.creatorView().job === 'ranged' && visibleCards().sort().join(',') === 'ninja,ranger,rogue,vampire' && T.state.attacks === 3);
  /* 이미 같은 갈래 클래스가 선택돼 있으면 그 클래스 유지 */
  UI._cls = 'ninja'; UI.refreshCreatorRender();
  jobs.querySelector('[data-job="ranged"]').click();
  ok('같은 갈래(원거리) 안에서 닌자 선택 중 → 갈래 클릭 시 닌자 유지(대표로 강제 전환 0)', UI._cls === 'ninja' && A.creatorView().cls === 'ninja');

  /* 1단계 되돌아가기 — 단계 바 클릭 */
  stepEl.querySelector('[data-v173-step="1"]').click();
  ok('단계 바 1 클릭 → 외형 단계 복귀(패널 보임 · 직업 카드 숨김)', A.creatorView().step === 1 && panel.hidden === false && doc.querySelector('.cr-class-picker').hidden === true);
  ok('UI.creatorState 확장 — avatar · step · job 노출', (() => { const cs = UI.creatorState(); return !!cs.avatar && cs.step === 1 && cs.job === 'ranged' && cs.cls === 'ninja'; })());
}

/* ================================================================ [4b] W.makeClassHero 훅 · 소유 히어로만 · dispose */
section('[4b] W.makeClassHero 훅 — 미리보기 즉시 / NPC·원격·썸네일 무접촉 / 소유 히어로 적용 · dispose 정리');
{
  const E = bootAvatar();
  const { D: Dd, W: Wd, API: A } = E;
  let origDisposed = 0;
  Wd.makeClassHero = function (cls, opt) {
    const H = mkHeroRoot(cls);
    return { cls: cls, group: H.root, model: H.root, acts: { Attack: {} }, dispose() { origDisposed++; } };
  };
  ok('hookHeroFactory — W.makeClassHero 래핑', A.hookHeroFactory() === true && Wd.makeClassHero.__v173av === true);
  A.setField('outfitTint', 5);   /* 골드 */
  /* 미리보기(preview:true) → 즉시 적용 */
  const prev = Wd.makeClassHero('knight', { preview: true });
  const prevBody = prev.group.getObjectByName('knight_Body');
  ok('preview:true 히어로 — 생성 즉시 아바타 틴트(의상 골드) 적용',
    !!prevBody && colNear(prevBody.material.color, expectMul('#ffffff', '#F2C14E', 0.88)));
  /* NPC·원격·썸네일(비소유) → 무접촉 */
  const npc = Wd.makeClassHero('knight', {});
  const npcBody = npc.group.getObjectByName('knight_Body');
  ok('비소유 히어로(NPC·원격·썸네일) — 생성 시 무접촉(재질 clone 0 · 원본 흰색 유지)',
    npcBody.material.color.r === 1 && npcBody.material.color.g === 1 && npcBody.material.color.b === 1 && A.inspect(npc).cached === false);
  /* 소유(필드 히어로)로 등록되면 적용 */
  Wd.field = { hero: npc };
  const ownCount = A.applyToOwnedHeroes();
  ok('소유 히어로(필드) 등록 후 적용 — 의상 골드 · applyToOwnedHeroes 1',
    ownCount >= 1 && colNear(npcBody.material.color, expectMul('#ffffff', '#F2C14E', 0.88)));
  ok('applyToOwnedHeroes 재호출 — clone 재사용(누수 0)', A.applyToOwnedHeroes() >= 1 && A.inspect(npc).clones === 9);
  /* dispose 래핑 */
  const rel1 = A.release(npc);
  const afterRel = A.inspect(npc).cached;
  npc.dispose();
  ok('dispose 래핑 — release 후 캐시 제거 · hero.dispose() 호출 시 원본 dispose 1회 성공(중복 release 무해)',
    npc.__v173DisposeWrapped === true && rel1 === true && afterRel === false && origDisposed === 1 && A.inspect(npc).cached === false,
    { rel1, afterRel, origDisposed });
  /* hookPhase — refreshFieldHero 래핑 후 새 히어로 자동 적용 */
  Wd.refreshFieldHero = function () { Wd.field.hero = Wd.makeClassHero('knight', {}); return true; };
  ok('hookPhase — refreshFieldHero 래핑', A.hookPhase() === true && Wd.refreshFieldHero.__v173av === true);
  Wd.refreshFieldHero();
  const fieldBodyNow = Wd.field.hero.group.getObjectByName('knight_Body');
  ok('refreshFieldHero 호출 → 새 필드 히어로에 아바타 즉시 적용', colNear(fieldBodyNow.material.color, expectMul('#ffffff', '#F2C14E', 0.88)));
}

/* ================================================================ [5] 인게임 옷장 · 가방 · 모달 */
section('[5] 인게임 옷장/가방 → #v173AvatarModal · 옵션 클릭 → 필드 히어로 즉시 반영');
{
  const E = bootAvatar();
  const { doc, win, D: Dm, W: Wm, API: A } = E;
  const UI = Dm.UI;
  /* 필드 히어로 */
  const FH = mkHeroRoot('Knight');
  Wm.field = { hero: { group: FH.root, model: FH.root } };
  /* 옷장 스텁 + 훅 */
  const wd = { _open: false, open() { this._open = true; doc.getElementById('v153WardrobeModal').classList.add('open'); return true; }, isOpen() { return this._open; }, close() { this._open = false; } };
  win.Wardrobe = Dm.Wardrobe = wd;
  ok('hookWardrobe — Wardrobe.open 래핑', A.hookWardrobe() === true && wd.open.__v173av === true && A.hookWardrobe() === false);
  wd.open();
  const wdBtn = doc.getElementById('v173WdAvatarBtn');
  ok('옷장 모달 열기 → 「외형 꾸미기」 버튼 1회 주입(중복 0)', !!wdBtn && wdBtn.textContent === '외형 꾸미기' && doc.querySelectorAll('#v173WdAvatarBtn').length === 1);
  /* 가방 훅 */
  UI.renderBag = function () { doc.getElementById('bagBody').innerHTML = '<div class="bag-sec"><div class="bag-hero"><div class="bh-btns"><button id="bagHeroBtn">모험가</button></div></div></div>'; };
  ok('hookBag — UI.renderBag 래핑', A.hookBag() === true && UI.renderBag.__v173av === true);
  UI.renderBag();
  ok('가방 렌더 → 「외형 꾸미기」 버튼 주입(.bh-btns)', !!doc.getElementById('bagAvatarBtn') && doc.getElementById('bagAvatarBtn').textContent === '외형 꾸미기');
  /* 옷장 버튼 클릭 → 모달 */
  wdBtn.click();
  const modal = doc.getElementById('v173AvatarModal');
  const body = doc.getElementById('v173AvBody');
  ok('모달 열림 — .v9-modal.v173-av-modal.open · aria-hidden=false · 옵션 38버튼 · 6그룹',
    !!modal && modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'false' &&
    body.querySelectorAll('[data-av-field]').length === 38 && body.querySelectorAll('.v173-av-group').length === 6 && A.isOpen() === true);
  /* 옵션 클릭 → 저장 + 필드 히어로 즉시 반영 */
  const fieldBody = FH.root.getObjectByName('Knight_Body');
  const fieldCape = FH.root.getObjectByName('Knight_Cape');
  body.querySelector('[data-av-field="outfitTint"][data-av-val="2"]').click();   /* 크림슨 */
  body.querySelector('[data-av-field="capeTint"][data-av-val="1"]').click();      /* 크림슨 */
  body.querySelector('[data-av-field="backAcc"][data-av-val="2"]').click();       /* 모험가 배낭 */
  ok('모달 옵션 클릭 — 저장 + 필드 히어로 3D 즉시 반영(의상 크림슨 · 망토 크림슨 · 배낭 부착)',
    Dm.game.avatar.outfitTint === 2 && Dm.game.avatar.capeTint === 1 && Dm.game.avatar.backAcc === 2 &&
    colNear(fieldBody.material.color, expectMul('#ffffff', '#E5564B', 0.88)) &&
    colNear(fieldCape.material.color, expectMul('#ffffff', '#D94B4B', 0.88)) &&
    !!FH.root.getObjectByName('v173_back_backpack') && FH.root.getObjectByName('v173_back_backpack').parent === FH.bones.chest,
    { body: fieldBody.material.color.getHexString(), cape: fieldCape.material.color.getHexString() });
  ok('모달 패널 active 동기화 — outfitTint 2 on/aria-pressed=true · 현재값 라벨 크림슨',
    body.querySelector('[data-av-field="outfitTint"][data-av-val="2"]').getAttribute('aria-pressed') === 'true' &&
    body.querySelector('[data-v173-cur="outfitTint"]').textContent === '크림슨');
  /* 랜덤(모달) */
  body.querySelector('[data-v173-random]').click();
  ok('모달 랜덤 외형 — 저장 + 필드 히어로 재반영 · 옵션 활성 동기화', A.stats().randoms >= 1 && body.querySelectorAll('[data-av-field].on').length === 6);
  /* 닫기: ✕ */
  doc.getElementById('v173AvClose').click();
  ok('✕ 클릭 → 모달 닫힘', modal.classList.contains('open') === false && modal.getAttribute('aria-hidden') === 'true' && A.isOpen() === false);
  /* 다시 열기: 가방 버튼 · 배경 클릭 닫기 */
  doc.getElementById('bagAvatarBtn').click();
  ok('가방 버튼 → 모달 다시 열림', A.isOpen() === true);
  modal.click();
  ok('배경(모달 자신) 클릭 → 닫힘', A.isOpen() === false);
  /* Escape 닫기 */
  A.open();
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape → 닫힘', A.isOpen() === false);
  ok('모달 1회 생성 — #v173AvatarModal 중복 0 · v9-modal.open 호환(worldBlocked)', doc.querySelectorAll('#v173AvatarModal').length === 1 && modal.classList.contains('v9-modal'));
}

console.log('\n=== v173-avatar 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:', FAILS.join(' | ')); process.exit(1); }
