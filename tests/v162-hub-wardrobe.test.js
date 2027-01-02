/* 🧭 v162 병렬 6 — 게임 속 세상 리뉴얼(44244) + 모험가 옷장 직업 전용/보유 필터·1:1 아이콘(44246)
   실행: node tests/v162-hub-wardrobe.test.js   (Node + jsdom · Chromium 0)
   검증:
     [0] 문법·파일·보존 — node --check · v162 소유 파일만 변경 · SAVE_KEY/SAVE_VERSION 불변 · index.html ?v=168 불변
     [1] WorldHub 카드 리뉴얼 — 16:10 그라디언트 썸네일 + 실루엣 SVG 엠블럼 + 짧은 이름 + 상태 배지 딱 1개 +
         짧은 소개 한 줄 · 카드 이모지 0 · 좌측 색띠 0 · 개발자 문구(3D 에셋·KayKit·CC0·미리보기) 0 · 중복 배지 0
     [2] WorldHub CSS — 16:10 thumb · ::before none · 배지 썸네일 안쪽 클램프 · 카드 정렬/여백 · 2열(가로 3열) ·
         평면 링 0 · 최소 글자 12px · 대비 WCAG AA · reduced-motion · 버튼 표시/숨김 규칙 보존
     [3] KayKitWorlds 근경 랜드마크 — NEAR_PLANS 3테마 × 5종 · 반경 10~17m · 광장 중앙(r 8.5) 불침범 · 흙길/장애물/
         상호 겹침 0 · 실게임 동적 장애물(솔리드·가림체·부스) 회피 · 눈앞(전방) 배치 · 결정적 · 폴백·전부 막힘 무해
     [4] Wardrobe 직업 전용 + 보유 필터 — 12클래스 전부 · 사용 가능 구역 먼저 · 잠금 구역(자물쇠 SVG + 짧은 안내) ·
         잠긴 아이템 equip 거부(저장/이벤트 0) · UI 클릭 피드백 · 클래스 실시간 전환 · 보유 오버라이드(setOwned)
     [5] Wardrobe 아이콘 1:1 + CSS + 푸터 — 27종 + 탭 3종 svg preserveAspectRatio xMidYMid meet · 정사각 48 viewBox ·
         <circle> 0 · 다시 그린 아이콘(양손 검·컬러/석궁 2종/화살 2종/양손 도끼) 좌표 경계 · CSS aspect-ratio 1/1 ·
         잠금 카드 스타일 · 푸터 개발자 문구 삭제("고르면 바로 내 캐릭터에 적용돼요")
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

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

const HUB_PATH = 'js/petland-v153-world-hub.js';
const HUB_CSS_PATH = 'style-v153-world-hub.css';
const KK_PATH = 'js/petland-v153-kaykit-worlds.js';
const WD_PATH = 'js/petland-v153-wardrobe.js';
const WD_CSS_PATH = 'style-v153-wardrobe.css';
const TEST_PATH = 'tests/v162-hub-wardrobe.test.js';
const HUB = read(HUB_PATH), HUB_CSS = read(HUB_CSS_PATH), KK = read(KK_PATH), WD = read(WD_PATH), WD_CSS = read(WD_CSS_PATH);
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const HUB_CODE = stripC(HUB), HUB_CSS_CODE = stripC(HUB_CSS), WD_CODE = stripC(WD), WD_CSS_CODE = stripC(WD_CSS), KK_CODE = stripC(KK);
const DATA = read('js/petland-data.js');
const HTML = read('index.html');
const SAVE_KEY = 'cube-pet-land-v24-save';
const URL0 = 'https://scbaek-bit.github.io/fantasy-3d-world/';
const WORLD_IDS = ['plaza', 'forest', 'medieval', 'city', 'arcade', 'aqua'];
const W_IDS = ['sword_1handed', 'sword_2handed', 'sword_2handed_color', 'axe_1handed', 'axe_2handed', 'dagger', 'crossbow_1handed', 'crossbow_2handed', 'staff', 'wand', 'arrow', 'arrow_bundle'];
const S_IDS = ['shield_badge', 'shield_badge_color', 'shield_round', 'shield_round_barbarian', 'shield_round_color', 'shield_spikes', 'shield_spikes_color', 'shield_square', 'shield_square_color'];
const A_IDS = ['quiver', 'spellbook_closed', 'spellbook_open', 'smokebomb', 'mug_empty', 'mug_full'];
const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const EMOJI_RE = /[☀️🌞🌲🏰🏙️🕹️🐠🐟]/;

/* ================================================================ 헬퍼 */
function lum(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
function rule(css, sel) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(esc + '\\s*\\{([^}]*)\\}'));
  return m ? m[1] : '';
}
function minFontPx(css) {
  let min = Infinity;
  for (const m of css.matchAll(/font-size:\s*([\d.]+)px/g)) min = Math.min(min, +m[1]);
  return min;
}

/* WorldHub 부팅 — 실제 petland-data + 독립 모듈 */
function bootHub() {
  const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field"><div id="hud"><div id="hudTR"></div><div id="hudTL"></div></div></body></html>',
    { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window;
  win.innerWidth = 390; win.innerHeight = 844;
  win.eval(DATA);
  const D = win.CPL; D.D = D;
  D.__toasts = [];
  D.W = { field: { player: { x: 10, z: 20, y: 0, vx: 1, vz: 2, vy: 0, facing: 0 } }, resetFieldCameraAndBasis() {} };
  D.UI = { toast(m, k) { D.__toasts.push([m, k]); } };
  D.app = { mode: 'field', started: true };
  win.eval(HUB);
  const API = win.WorldHub;
  if (win.document.readyState === 'loading') win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (API && !API.stats.boots) API.boot();
  D.load();
  return { dom, win, doc: win.document, D, API };
}

/* Wardrobe 부팅 — 실제 petland-data + 독립 모듈 */
function bootWd(heroCls) {
  const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field"></body></html>',
    { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window;
  win.innerWidth = 390; win.innerHeight = 844;
  win.eval(DATA);
  const D = win.CPL; D.D = D;
  if (heroCls) { if (!D.game.hero) D.game.hero = {}; D.game.hero.cls = heroCls; }
  win.eval(WD);
  const API = win.Wardrobe;
  if (API && !API.stats.boots) API.boot();
  D.load();
  if (heroCls) D.game.hero.cls = heroCls;
  return { dom, win, doc: win.document, D, API };
}

/* KayKitWorlds — 순수 API (jsdom, 3D 없음) */
function loadKK() {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>',
    { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window;
  win.eval(KK);
  return { dom, win, K: win.KayKitWorlds };
}

/* 실필드(v162 390×844 실측 덤프) 동적 장애물 픽스처 — [x, z, r(여유 포함)] */
const RUNTIME_DYN = [[-13.6, -8.2, 0.96], [-17.4, -3.6, 0.96], [-14.2, -4.2, 0.8], [13.6, 2.6, 0.92], [13.6, 7.4, 0.92], [14.9, 2.9, 0.64], [16.73, 10.58, 0.92], [16.73, 5.02, 0.92], [21.08, 1.56, 0.92], [-8.5, 4.2, 0.98], [8.5, 4.2, 0.98], [-4, 8.8, 0.98], [4.4, 8.8, 0.98], [-5.4, 7.6, 1.7], [5.6, 7.9, 1.7], [-11.2, 2.4, 0.86], [11.2, -1.2, 0.86], [-2.5, 12.2, 0.86], [2.5, 12.2, 0.86], [-10.4, 6.2, 0.83], [10.6, 6.4, 0.82], [-10.8, -5.6, 0.85], [10.8, -5.4, 0.82], [-6.6, 10.4, 0.79], [7.4, 10.2, 0.78], [-15.8, 10.6, 1.95], [-11.2, 13.6, 0.66], [8.2, -9.4, 0.66], [-4.2, -11.8, 0.66], [14.6, 14.2, 0.66], [-14.8, -16.2, 0.66], [-16, -6.5, 2.32], [13.6, 2.6, 0.99], [13.6, 7.4, 0.99], [12.9, 2, 0.9], [16.73, 10.58, 0.9], [16.73, 5.02, 0.9], [21.08, 1.56, 0.9], [-10.4, 6.2, 1.01], [10.6, 6.4, 0.96], [-10.8, -5.6, 1.05], [10.8, -5.4, 0.98], [-6.6, 10.4, 0.9], [7.4, 10.2, 0.9], [19.96, -7.33, 2.6], [9.65, 19.92, 1.64], [8.93, -15.51, 1.67], [12.24, -18.49, 1.83], [-6.62, 18.26, 1.93], [5.66, 15.58, 2.33], [15.29, -15.92, 1.95], [-15.8, 10.6, 1.3], [-1.3, -11.63, 1.65], [-6.2, -9.92, 1.12], [-3.85, -11.05, 1.12], [1.3, -11.63, 1.12], [3.85, -11.05, 1.12], [6.2, -9.92, 1.12]].map(([x, z, r]) => ({ x, z, r }));

/* ================================================================ [0] 문법·파일·보존 */
console.log('\n[0] 문법·파일·보존');
{
  let syn = true, err = '';
  for (const f of [HUB_PATH, KK_PATH, WD_PATH, 'tests/v153-world-hub.test.js', 'tests/v153-wardrobe.test.js', 'tests/v153-kaykit-worlds.test.js', 'tests/v155-wardrobe-attach.test.js', 'tests/v155-world-audit.test.js', 'tests/v158-world-mood.test.js', TEST_PATH, 'tests/v161-char-anims-icons.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 3 + 회귀 테스트 6 + 신규 테스트 1 통과', syn, err);
  ok('v162 대상 파일 존재 — WorldHub/KK/문서/CSS + 신규 테스트', [HUB_PATH, HUB_CSS_PATH, KK_PATH, WD_PATH, WD_CSS_PATH, TEST_PATH].every(f => fs.existsSync(P(f))));

  let st = '';
  try { st = execFileSync('git', ['-C', ROOT, 'status', '--porcelain'], { stdio: 'pipe' }).toString(); }
  catch (e) { st = 'ERR ' + e.message; }
  const changed = st.split('\n').filter(Boolean).map(l => l.replace(/^\s*\S+\s+/, '').trim()).filter(Boolean);
  /* v168 병렬 4(#44425): 카드 풀블리드 리뉴얼 — 신규 CSS/테스트/문서 허용 */ const allowed = new Set([HUB_PATH, HUB_CSS_PATH, KK_PATH, WD_PATH, WD_CSS_PATH, 'tests/v153-world-hub.test.js', 'tests/v153-wardrobe.test.js', 'tests/v153-kaykit-worlds.test.js', 'tests/v155-wardrobe-attach.test.js', 'tests/v155-world-audit.test.js', 'tests/v158-world-mood.test.js', 'tests/v161-char-anims-icons.test.js', TEST_PATH, /* v168 병렬 3(#69682) */ 'js/petland-world.js', 'tests/v168-arena-tone.test.js', 'tests/v153-perf-fixes.test.js', 'tests/v153-mobile-perf.test.js', 'tests/v162-hub-wardrobe.test.js', 'tests/v163-battle-worldbtn.test.js', 'index.html', 'style-v168-worldhub-44425.css', 'tests/v168-worldhub-44425.test.js', 'docs/V168-WORLDHUB-44425.md', 'shots/', 'tests/v163-audit-polish.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v165-no2d-rush-aqua.test.js', 'tests/v167-arena-f5.test.js', 'tests/v148-sv-horde-60fps.test.js']);
  ok('v162 소유 파일만 변경 (다른 파일 침범 0)', changed.every(f => allowed.has(f)), changed);
  ok('SAVE_KEY/SAVE_VERSION 불변 — v24/24 (petland-data.js) · 새 저장 키 생성 0', /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(DATA) && /D\.SAVE_VERSION = 24;/.test(DATA) && !/localStorage/.test(HUB_CODE) && !/localStorage/.test(WD_CODE) && !/localStorage/.test(KK_CODE));
  ok('index.html — ?v=168 캐시버스터 3모듈 그대로 · 이전 버전(?v=162) 잔여 0', (HTML.match(/petland-v153-world-hub\.js\?v=168/g) || []).length === 1 && (HTML.match(/petland-v153-kaykit-worlds\.js\?v=168/g) || []).length === 1 && (HTML.match(/petland-v153-wardrobe\.js\?v=168/g) || []).length === 1 && !/\?v=162/.test(HTML));
  ok('모듈 — console.log/alert/setInterval 0', !/console\.(log|warn|error)|alert\(|setInterval/.test(HUB_CODE) && !/console\.(log|warn|error)|alert\(|setInterval/.test(WD_CODE) && !/console\.(log|warn|error)|alert\(|setInterval/.test(KK_CODE));
  /* v163 #69073: WorldHub 진입 버튼만 상단 원형(#hudTR .v9-iconbtn)과 1:1 원형 지구 버튼 — border-radius:50% 1규칙만 허용, 장식 링·999px·<circle 0 유지 */
  ok('평면 링 금지 — CSS border-radius 50% 는 원형 월드 버튼 1규칙만 · 999px 0 · JS <circle 0', (HUB_CSS_CODE.match(/border-radius:\s*50%/g) || []).length === 1 && /#v153WorldBtn[^{]*\{[^}]*border-radius:\s*50%/.test(HUB_CSS_CODE) && !/border-radius:\s*50%/.test(WD_CSS_CODE) && !/border-radius:\s*999/.test(HUB_CSS_CODE) && !/border-radius:\s*999/.test(WD_CSS_CODE) && !/<circle/.test(HUB_CODE) && !/<circle/.test(WD_CODE) && !/<circle/.test(KK_CODE));
}

/* ================================================================ [1] WorldHub 카드 리뉴얼 */
console.log('\n[1] WorldHub 카드 리뉴얼 — 16:10 썸네일 엠블럼 + 상태 배지 1개 + 개발자 문구 0');
{
  const E = bootHub();
  const { doc, API } = E;
  const opened = API.open();
  const modal = doc.getElementById('v153WorldModal');
  const cards = Array.from(modal.querySelectorAll('.v153-wh-card'));
  const byId = Object.fromEntries(cards.map(c => [c.getAttribute('data-world'), c]));
  ok('open() — 카드 6장(순서 plaza,forest,medieval,city,arcade,aqua) · role=list/listitem', opened === true && cards.length === 6 && cards.map(c => c.getAttribute('data-world')).join(',') === WORLD_IDS.join(',') && cards.every(c => c.getAttribute('role') === 'listitem') && modal.querySelector('#v153WhGrid').getAttribute('role') === 'list');

  const thumbs = cards.map(c => c.querySelector('.v153-wh-thumb'));
  ok('카드 헤더 — 16:10 썸네일(.v153-wh-thumb) 6장 · 카드 첫 자식 = 썸네일(세로 카드: 헤더 위 → 본문 아래)', cards.every(c => c.firstElementChild.classList.contains('v153-wh-thumb')) && thumbs.every(t => !!t));
  /* v168(#44425): 밋밋한 단색 그라디언트 + 흰 실루엣 → 멀티 레이어 컬러 월드 일러스트(160×100 · slice 풀블리드) */
  ok('썸네일 — 월드 일러스트(.v153-wh-emblem) · viewBox 0 0 160 100 · preserveAspectRatio xMidYMid slice · <circle> 0', cards.every(c => {
    const s = c.querySelector('.v153-wh-thumb .v153-wh-emblem');
    return !!s && s.tagName.toLowerCase() === 'svg' && s.getAttribute('viewBox') === '0 0 160 100' && s.getAttribute('preserveAspectRatio') === 'xMidYMid slice' && s.children.length >= 1 && !c.querySelector('.v153-wh-emblem circle');
  }));
  ok('썸네일 그라디언트 변수 — 카드마다 --v153-g1·--v153-g2 인라인(6종 서로 다른 색)', (() => {
    const pairs = cards.map(c => { const st = c.getAttribute('style') || ''; const a = /--v153-g1:(#[0-9A-Fa-f]{6})/.exec(st); const b = /--v153-g2:(#[0-9A-Fa-f]{6})/.exec(st); return a && b ? [a[1], b[1]] : null; });
    return pairs.every(p => p && p[0] !== p[1]) && new Set(pairs.map(p => p[0])).size === 6 && new Set(pairs.map(p => p[1])).size === 6;
  })());
  ok('카드 이모지 0 — .v153-wh-ico 없음 · 카드 innerHTML 이모지 0', !modal.querySelector('.v153-wh-ico') && cards.every(c => !EMOJI_RE.test(c.innerHTML)));
  ok('좌측 색띠 0 — .v153-wh-kk 없음 · 개발자 문구 0 (3D 에셋·KayKit·CC0·미리보기·준비됨·자연 팩)', !modal.querySelector('.v153-wh-kk') && !/3D 에셋|KayKit|CC0|미리보기|준비됨|자연 팩/.test(modal.innerHTML) && !/3D 에셋|준비됨/.test(HUB_CODE));
  /* v168(#44425): 배지는 썸네일을 덮지 않는다 — 이름 위 칩 줄(.v153-wh-namerow)로 이동 */
  ok('상태 배지 딱 1개 — 카드마다 .v153-wh-tag 1개 · 이름 위 칩 줄(썸네일 밖 · 그림 가림 0) · 배지 총 6개', cards.every(c => c.querySelectorAll('.v153-wh-tag').length === 1 && c.querySelector('.v153-wh-tag').parentElement.classList.contains('v153-wh-namerow') && !c.querySelector('.v153-wh-thumb .v153-wh-tag')) && modal.querySelectorAll('.v153-wh-tag').length === 6);
  const BADGE = { plaza: '기본 홈', forest: '숲 테마', medieval: '중세 테마', city: '도시 테마', arcade: '미니게임 허브', aqua: '심해 아쿠아' };
  ok('배지 문구 — 기본 홈/숲 테마/중세 테마/도시 테마/미니게임 허브/심해 아쿠아 (미리보기 배지 0 · 중복 0)', WORLD_IDS.every(id => byId[id].querySelector('.v153-wh-tag').textContent === BADGE[id]) && new Set(Object.values(BADGE)).size === 6 && modal.textContent.indexOf('미리보기') < 0);
  ok('배지 클래스 — ready(plaza·arcade·aqua) / preview(forest·medieval·city)', ['plaza', 'arcade', 'aqua'].every(id => byId[id].querySelector('.v153-wh-tag').classList.contains('ready')) && ['forest', 'medieval', 'city'].every(id => byId[id].querySelector('.v153-wh-tag').classList.contains('preview')));
  const NAME = { plaza: '햇살 광장', forest: '에메랄드 숲', medieval: '중세 왕국', city: '모던 시티', arcade: '오락실 파크', aqua: '오션 먹방' };
  ok('짧은 이름 — 6종 이름 그대로(.v153-wh-name)', WORLD_IDS.every(id => byId[id].querySelector('.v153-wh-name').textContent === NAME[id]));
  ok('짧은 소개 한 줄 — .v153-wh-desc 존재 · 12자 이하 · 플레이어 문구', WORLD_IDS.every(id => { const d = byId[id].querySelector('.v153-wh-desc'); return !!d && d.textContent.length >= 4 && d.textContent.length <= 13; }), WORLD_IDS.map(id => byId[id].querySelector('.v153-wh-desc').textContent));
  ok('푸터 — "월드를 고르면 바로 이동해요" (개발자 문구 0)', modal.querySelector('#v153WhFoot').textContent === '월드를 고르면 바로 이동해요');
  ok('접근성 — aria-label 이름+소개 · 현재 카드 .current 1장(plaza)', cards.every(c => (c.getAttribute('aria-label') || '').indexOf(c.querySelector('.v153-wh-name').textContent) >= 0) && modal.querySelectorAll('.v153-wh-card.current').length === 1 && byId.plaza.classList.contains('current'));
  ok('토스트 — 테마 적용 문구에 "미리보기" 없음', (() => {
    API.enterWorld('forest'); const t = E.D.__toasts[E.D.__toasts.length - 1] || [];
    return /에메랄드 숲 — 테마 적용!/.test(t[0] || '') && !/미리보기/.test(t[0] || '');
  })());
  ok('kaykitInfo() — 진단용 숫자(count/source)만 유지 · text 빈 문자열 · ready', (() => {
    const iF = API.kaykitInfo(API.WORLDS[1]), iC = API.kaykitInfo(API.WORLDS[3]);
    return iF.count === 105 && iC.count === 41 && iF.text === '' && iC.text === '' && iF.ready === true && iF.source === 'static';
  })());
  E.dom.window.close();
}

/* ================================================================ [2] WorldHub CSS */
console.log('\n[2] WorldHub CSS — 16:10 thumb · ::before none · 배지 클램프 · 정렬/여백 · 링 0 · 대비 AA · 12px');
{
  const card = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-card');
  ok('카드 — 세로 flex · padding 0 · overflow hidden · border-radius 16px · 배경 #FCFAF7 · 100% 불투명', /flex-direction:\s*column !important/.test(card) && /padding:\s*0 !important/.test(card) && /overflow:\s*hidden !important/.test(card) && /border-radius:\s*16px !important/.test(card) && /background:\s*#FCFAF7 !important/.test(card) && !/rgba\(/.test(card));
  const before = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-card::before');
  ok('좌측 색띠 삭제 — .v153-wh-card::before content none/display none (색띠 background 0)', /content:\s*none !important/.test(before) && !/background:/.test(before));
  const thumb = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-thumb');
  ok('썸네일 16:10 — aspect-ratio: 16 / 10 · width 100% · linear-gradient(var(--v153-g1) → var(--v153-g2))', /aspect-ratio:\s*16 \/ 10 !important/.test(thumb) && /width:\s*100% !important/.test(thumb) && /linear-gradient\([^)]*var\(--v153-g1/.test(thumb) && /var\(--v153-g2/.test(thumb) && /overflow:\s*hidden !important/.test(thumb));
  const emblem = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-emblem');
  ok('엠블럼 — 절대 중앙 배치 · 50% 폭 · aspect-ratio 64 / 40 · drop-shadow', /position:\s*absolute !important/.test(emblem) && /left:\s*50% !important/.test(emblem) && /transform:\s*translate\(-50%, -50%\) !important/.test(emblem) && /width:\s*50% !important/.test(emblem) && /aspect-ratio:\s*64 \/ 40 !important/.test(emblem) && /drop-shadow/.test(emblem));
  const tag = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-tag');
  ok('배지 — 썸네일 안쪽 절대 배치(left 6 · bottom 6) · max-width calc(100% - 12px) · 말줄임(넘침 0)', /position:\s*absolute !important/.test(tag) && /left:\s*6px !important/.test(tag) && /bottom:\s*6px !important/.test(tag) && /max-width:\s*calc\(100% - 12px\) !important/.test(tag) && /overflow:\s*hidden !important/.test(tag) && /text-overflow:\s*ellipsis !important/.test(tag) && /font-size:\s*12px !important/.test(tag));
  const tagP = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-tag.preview'), tagR = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-tag.ready');
  ok('배지 색 — preview(#7A4A00 on #FFF3D6) · ready(#0B5F59 on #FFF9EF)', /background:\s*#FFF3D6 !important/.test(tagP) && /color:\s*#7A4A00 !important/.test(tagP) && /background:\s*#FFF9EF !important/.test(tagR) && /color:\s*#0B5F59 !important/.test(tagR));
  const info = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-info');
  ok('본문 정렬 — 왼쪽 정렬(align-items flex-start) · padding 9px 10px 11px · width 100%', /align-items:\s*flex-start !important/.test(info) && /padding:\s*9px 10px 11px !important/.test(info) && /width:\s*100% !important/.test(info));
  const nm = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-name'), ds = rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-desc');
  ok('이름/소개 — 이름 15px 말줄임 · 소개 12px 2줄 클램프 · 왼쪽 정렬', /font-size:\s*15px !important/.test(nm) && /text-overflow:\s*ellipsis !important/.test(nm) && /text-align:\s*left !important/.test(nm) && /font-size:\s*12px !important/.test(ds) && /-webkit-line-clamp:\s*2 !important/.test(ds) && /text-align:\s*left !important/.test(ds));
  ok('이모지/kk 규칙 삭제 — .v153-wh-ico·.v153-wh-kk 셀렉터 0', !/\.v153-wh-ico\b/.test(HUB_CSS_CODE) && !/\.v153-wh-kk\b/.test(HUB_CSS_CODE));
  const land = HUB_CSS.match(/@media \(orientation: landscape\) and \(max-height: 560px\)[\s\S]*$/);
  ok('가로모드 — 3열 그리드 유지 · 썸네일 64px 배너 · 이름 13px · 소개 1줄 · 배지 2px 6px', !!land && /repeat\(3, minmax\(0, 1fr\)\) !important/.test(land[0]) && /height:\s*64px !important/.test(land[0]) && /aspect-ratio:\s*auto !important/.test(land[0]) && /-webkit-line-clamp:\s*1 !important/.test(land[0]));
  ok('세로 2열 그리드 유지 — repeat(2, minmax(0, 1fr))', /repeat\(2, minmax\(0, 1fr\)\) !important/.test(rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-grid')));
  ok('최소 글자 12px — CSS 전체 font-size 최소 ' + minFontPx(HUB_CSS_CODE) + 'px ≥ 12', minFontPx(HUB_CSS_CODE) >= 12);
  ok('대비 AA(≥4.5) — 이름 #1F2933/#FCFAF7 · 소개 #5E6A6E/#FCFAF7 · 배지 #7A4A00/#FFF3D6 · #0B5F59/#FFF9EF · 현재카드 #0B5F59/#E6F5F3',
    contrast('#1F2933', '#FCFAF7') >= 4.5 && contrast('#5E6A6E', '#FCFAF7') >= 4.5 && contrast('#7A4A00', '#FFF3D6') >= 4.5 && contrast('#0B5F59', '#FFF9EF') >= 4.5 && contrast('#0B5F59', '#E6F5F3') >= 4.5);
  ok('현재 카드 .current — border #0F766E · background #E6F5F3 유지', /border-color:\s*#0F766E !important/.test(rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-card.current')) && /background:\s*#E6F5F3 !important/.test(rule(HUB_CSS, 'html body #v153WorldModal .v153-wh-card.current')));
  ok('버튼 규칙 보존 — #v153WorldBtn 표시 규칙 · z-index 63 (v161 레이어 잠금 호환)', /html body\.mode-field #v153WorldBtn\.v153-wh-btn\s*\{[^}]*display:\s*inline-flex\s*!important/.test(HUB_CSS) && /z-index:\s*63 !important;/.test(HUB_CSS));
  ok('reduced-motion — 전환/애니메이션 0 유지', /@media \(prefers-reduced-motion: reduce\)/.test(HUB_CSS) && /transition:\s*none !important/.test(HUB_CSS));
}

/* ================================================================ [3] KayKitWorlds 근경 랜드마크 */
console.log('\n[3] KayKitWorlds 근경 랜드마크 — 10~17m 눈앞 5종 · 결정적 · 장애물/흙길/광장 불침범');
{
  const { dom, K } = loadKK();
  const THEMES = ['forest', 'medieval', 'city'];
  ok('공개 상수 — NEAR_RING {10,17} · NEAR_CLEAR 0.6 · NEAR_GAP 0.8 · NEAR_PATH_CLEAR 1.0 · PLAZA_CLEAR 8.5 · NEAR_SLOTS 5 · NEAR_PLANS 3테마', K.NEAR_RING.min === 10 && K.NEAR_RING.max === 17 && K.NEAR_CLEAR === 0.6 && K.NEAR_GAP === 0.8 && K.NEAR_PATH_CLEAR === 1.0 && K.PLAZA_CLEAR === 8.5 && K.NEAR_SLOTS.length === 5 && THEMES.every(t => Array.isArray(K.NEAR_PLANS[t])) && Object.keys(K.NEAR_PLANS).length === 3);
  ok('NEAR_PLANS — 테마마다 4~6개(5개) · [모델 id, 역할, 배율] · id 가 SIZES 와 해당 테마 PLANS(featured)에 모두 존재 · 플라자 계획 없음', THEMES.every(t => {
    const plan = K.NEAR_PLANS[t];
    const ids = K.PLANS[t].map(e => e[0]);
    return plan.length >= 4 && plan.length <= 6 && plan.length === 5 && plan.every(e => Array.isArray(e) && K.SIZES[e[0]] && ids.indexOf(e[0]) >= 0 && typeof e[1] === 'string' && e[2] > 0);
  }) && !K.NEAR_PLANS.plaza);
  ok('NEAR_SLOTS — 5곳(front-right·front-left·right·left·front-mid) · 앵커마다 각도·반경 10~17m · 최초 앵커 전부 전방(z<5.6)', K.NEAR_SLOTS.map(s => s.id).join(',') === 'front-right,front-left,right,left,front-mid' && K.NEAR_SLOTS.every(s => s.anchors.length >= 3 && s.anchors.every(a => a.length === 2 && a[1] >= 10 && a[1] <= 17 && Math.sin(a[0] * Math.PI / 180) * a[1] < 5.6)));
  const themeLandmarks = {};
  for (const t of THEMES) themeLandmarks[t] = K.NEAR_PLANS[t].map(e => e[0]);
  ok('테마 대표 랜드마크 — forest=거대 나무 4+덤불 1 · medieval=탑/석벽/성/여관/깃발 · city=가로등/빌딩 3/벤치', themeLandmarks.forest.filter(id => /^tree_/.test(id)).length === 4 && themeLandmarks.forest.filter(id => /^bush_/.test(id)).length === 1 && ['building_tower_a_blue', 'wall_straight', 'building_castle_blue', 'building_tavern_blue', 'flag_blue'].every(id => themeLandmarks.medieval.indexOf(id) >= 0) && ['streetlight', 'building_e', 'building_h', 'building_c', 'bench'].every(id => themeLandmarks.city.indexOf(id) >= 0));
  ok('테마끼리 랜드마크 세트 완전히 다름 (3테마 교집합 0)', themeLandmarks.forest.every(id => themeLandmarks.medieval.indexOf(id) < 0 && themeLandmarks.city.indexOf(id) < 0) && themeLandmarks.medieval.every(id => themeLandmarks.city.indexOf(id) < 0));

  const staticObs = K.buildObstacles();
  const runtimeObs = staticObs.concat(RUNTIME_DYN);
  const SEGS = K.SEGMENTS;
  const distSeg = (x, z, s) => {
    const dx = s.x2 - s.x1, dz = s.z2 - s.z1; const l2 = dx * dx + dz * dz || 1;
    let u = ((x - s.x1) * dx + (z - s.z1) * dz) / l2; u = Math.max(0, Math.min(1, u));
    return Math.hypot(x - (s.x1 + u * dx), z - (s.z1 + u * dz));
  };
  const footOf = (t, i) => {
    const e = K.NEAR_PLANS[t][i]; const s = K.SIZES[e[0]];
    return Math.round(Math.max(s[0], s[2]) * 0.5 * e[2] * 100) / 100;
  };
  for (const [label, obs] of [['정적', staticObs], ['실게임 동적 포함', runtimeObs]]) {
    for (const t of THEMES) {
      const p = K.planNearPositions(t, { obstacles: obs });
      const okLen = p.length === 5;
      const ringOk = p.every(q => { const d = Math.hypot(q.x, q.z); return d >= 10 - 1e-6 && d <= 17 + 1e-6 && q.r >= 10 && q.r <= 17; });
      const plazaOk = p.every(q => Math.hypot(q.x, q.z) - q.footR >= 8.5 - 1e-6);
      const obsOk = p.every(q => obs.every(o => Math.hypot(q.x - o.x, q.z - o.z) >= (+o.r || 0) + q.footR + K.NEAR_CLEAR - 1e-6));
      const pathOk = p.every(q => SEGS.every(s => distSeg(q.x, q.z, s) >= s.w * 0.5 + q.footR + K.NEAR_PATH_CLEAR - 1e-6));
      let pairOk = true;
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (Math.hypot(p[i].x - p[j].x, p[i].z - p[j].z) < p[i].footR + p[j].footR + K.NEAR_GAP - 1e-6) pairOk = false;
      const metaOk = p.every((q, i) => q.near === true && q.slot === K.NEAR_SLOTS[i].id && q.index === 1000 + i && q.id === K.NEAR_PLANS[t][i][0] && q.footR === footOf(t, i) && typeof q.ry === 'number' && q.height > 0 && q.scale === Math.round(K.NEAR_PLANS[t][i][2] * 1000) / 1000);
      const frontOk = p.every(q => q.z < 5.6) && p.filter(q => q.z < 0 && Math.abs(q.x) <= 11).length >= 2;
      ok('[' + label + '] ' + t + ' 근경 5종 배치 — 10~17m · 광장(r 8.5) 불침범 · 장애물/흙길/상호겹침 0 · 눈앞 전방', okLen && ringOk && plazaOk && obsOk && pathOk && pairOk && metaOk && frontOk,
        { n: p.length, ring: ringOk, plaza: plazaOk, obs: obsOk, path: pathOk, pair: pairOk, meta: metaOk, front: frontOk, at: p.map(q => q.id + '@' + q.x + ',' + q.z) });
    }
  }
  const pf = K.planNearPositions('forest', { obstacles: runtimeObs });
  const pf2 = K.planNearPositions('forest', { obstacles: runtimeObs, seed: 9999 });
  ok('결정적 — 같은 장애물이면 시드가 달라도 좌표·배치 순서 동일(랜덤 회전만 변화)', pf.length === 5 && JSON.stringify(pf.map(q => [q.id, q.x, q.z, q.footR, q.slot])) === JSON.stringify(pf2.map(q => [q.id, q.x, q.z, q.footR, q.slot])) && K.NEAR_PLANS.forest.every(e => e[2] === K.NEAR_PLANS.forest[K.NEAR_PLANS.forest.indexOf(e)][2]));
  ok('checkNearSpot 경계 — r 9.9 근경링 밖 · r 17.1 밖 · d-footR 8.4 광장 침범 · 장애물/겹침 거부 · 정상 통과', (() => {
    const at = (deg, rr) => [Math.cos(deg * Math.PI / 180) * rr, Math.sin(deg * Math.PI / 180) * rr];
    const a = at(292, 9.9), b = at(292, 17.1), c = at(292, 12.0);
    const r1 = K.checkNearSpot(a[0], a[1], 0.5, [], [], 0.8);
    const r2 = K.checkNearSpot(b[0], b[1], 0.5, [], [], 0.8);
    const r3 = K.checkNearSpot(c[0], c[1], 4.0, [], [], 0.8);
    const r4 = K.checkNearSpot(5.62, -13.91, 1.2, [{ x: 5.62, z: -13.5, r: 0.8 }], [], 0.8);
    const r5 = K.checkNearSpot(5.62, -13.91, 1.2, [], [{ x: 6.2, z: -13.0, footR: 1.2 }], 0.8);
    const empty = K.checkNearSpot(5.62, -13.91, 1.2, staticObs, [], 0.8);
    return r1.ok === false && r1.reason === 'near-ring' && r2.ok === false && r2.reason === 'near-ring' && r3.ok === false && r3.reason === 'plaza-clear' && r4.ok === false && r4.reason === 'obstacle' && r5.ok === false && r5.reason === 'overlap' && empty.ok === true;
  })());
  ok('폴백 — 첫 앵커가 막혀도 다음 앵커로 배치(개수 유지) · 전부 막히면 예외 0 으로 생략', (() => {
    const base = K.planNearPositions('city', { obstacles: runtimeObs });
    const blockFirst = { x: base[0].x, z: base[0].z, r: 1.2 };
    const p1 = K.planNearPositions('city', { obstacles: runtimeObs.concat([blockFirst]) });
    const all = [];
    for (let r = 10; r <= 17; r += 0.5) for (let a = 0; a < 360; a += 6) all.push({ x: Math.cos(a * Math.PI / 180) * r, z: Math.sin(a * Math.PI / 180) * r, r: 0.2 });
    let threw = false, p2 = null;
    try { p2 = K.planNearPositions('city', { obstacles: all }); } catch (e) { threw = true; }
    return threw === false && Array.isArray(p2) && p2.length === 0 && p1.length >= 4 && p1.length <= 5 && !(p1[0].x === base[0].x && p1[0].z === base[0].z) && p1.every(q => runtimeObs.concat([blockFirst]).every(o => Math.hypot(q.x - o.x, q.z - o.z) >= (+o.r || 0) + q.footR + K.NEAR_CLEAR - 1e-6));
  })());
  ok('plaza/미지원 테마 — planNearPositions 예외 0 · 빈 배열', K.planNearPositions('plaza').length === 0 && K.planNearPositions('nope').length === 0);
  ok('모듈 코드 — finalize 에서 근경 + 외곽 결합(near.concat(outer)) · 동적 장애물에 부스(f.booths) 포함 · 결과에 nearPlaced/outerPlaced', /near\.concat\(outer\)/.test(KK_CODE) && /f\.booths/.test(KK_CODE) && /nearPlaced:\s*nearPlaced/.test(KK_CODE) && /outerPlaced:/.test(KK_CODE) && /near:\s*!!q\.near/.test(KK_CODE));
  ok('기하 금지 규칙 — KayKitWorlds 는 THREE.Group 외 새 지오메트리/스프라이트/링/캔버스 0 유지', !/new THREE\.(SphereGeometry|RingGeometry|CircleGeometry|CylinderGeometry|PlaneGeometry|BufferGeometry|Sprite|Line|CanvasTexture)/.test(KK_CODE) && !/THREE\.Sprite|THREE\.Line|getContext\(/.test(KK_CODE));
  dom.window.close();
}

/* ================================================================ [4] Wardrobe 직업 전용 + 보유 필터 */
console.log('\n[4] Wardrobe 직업 전용 + 보유 필터 — 사용 가능 먼저 · 잠금 표시 · 장착 거부 · 클래스 전환 · 보유 오버라이드');
{
  const E = bootWd('knight');
  const { doc, API, D } = E;
  ok('공개 API — ALL_CLASSES 12 · CLASS_ITEMS(weapon/shield/accessory) · LOCK_LABEL · currentClass · classKo · classAllows · itemAccess · ownedIds · setOwned · lockedClick · lockSvg', API.ALL_CLASSES.length === 12 && CLASSES.every(c => API.ALL_CLASSES.indexOf(c) >= 0) && ['weapon', 'shield', 'accessory'].every(s => !!API.CLASS_ITEMS[s]) && API.LOCK_LABEL['class'] === '다른 직업 전용' && API.LOCK_LABEL.owned === '아직 미보유' && ['currentClass', 'classKo', 'classAllows', 'itemAccess', 'ownedIds', 'setOwned', 'lockedClick', 'lockSvg'].every(k => typeof API[k] === 'function'));
  ok('CLASS_ITEMS — 정적 27종(12/9/6) 전부 직업 표에 등재(빠짐 0) · 각 클래스 무기 최소 1종', W_IDS.every(id => Array.isArray(API.CLASS_ITEMS.weapon[id])) && S_IDS.every(id => Array.isArray(API.CLASS_ITEMS.shield[id])) && A_IDS.every(id => Array.isArray(API.CLASS_ITEMS.accessory[id])) && Object.keys(API.CLASS_ITEMS.weapon).length === 12 && Object.keys(API.CLASS_ITEMS.shield).length === 9 && Object.keys(API.CLASS_ITEMS.accessory).length === 6 && CLASSES.every(c => W_IDS.some(id => API.CLASS_ITEMS.weapon[id].indexOf(c) >= 0)));
  ok('기본 클래스 knight — currentClass() knight · classKo() 전사 (D.game.hero.cls 기반)', API.currentClass() === 'knight' && API.classKo() === '전사' && API.classKo('mage') === '마법사');
  ok('직업별 개성 — 전사=검2·도끼2, 궁수=석궁2·화살2, 마법사/마녀/드루이드/사제=지팡이·완드, 도적/닌자=단검·한손석궁, 방패는 기사계 4직업만', (() => {
    const allowed = (slot, id, cls) => API.itemAccess(slot, id, cls).classOk;
    return allowed('weapon', 'sword_1handed', 'knight') && allowed('weapon', 'sword_2handed', 'knight') && allowed('weapon', 'axe_1handed', 'knight') && allowed('weapon', 'axe_2handed', 'knight') && !allowed('weapon', 'staff', 'knight') && !allowed('weapon', 'dagger', 'knight') && !allowed('weapon', 'crossbow_1handed', 'knight') && !allowed('weapon', 'arrow', 'knight') && !allowed('weapon', 'sword_2handed_color', 'knight') && allowed('weapon', 'crossbow_2handed', 'ranger') && allowed('weapon', 'arrow_bundle', 'ranger') && !allowed('weapon', 'sword_2handed', 'ranger') && allowed('weapon', 'staff', 'mage') && allowed('weapon', 'wand', 'cleric') && !allowed('weapon', 'sword_1handed', 'mage') && allowed('weapon', 'dagger', 'rogue') && allowed('weapon', 'dagger', 'ninja') && allowed('weapon', 'dagger', 'vampire') && allowed('shield', 'shield_round', 'knight') && allowed('shield', 'shield_round', 'paladin') && !allowed('shield', 'shield_round', 'mage') && !allowed('shield', 'shield_round', 'ranger') && allowed('accessory', 'quiver', 'knight') && allowed('accessory', 'spellbook_open', 'mage') && allowed('mass', 'x', 'knight') === false;
  })());

  /* knight 무기 탭 DOM */
  API.open();
  const grid = doc.getElementById('v153WdGrid');
  const cardEls = () => Array.from(grid.querySelectorAll('.v153-wd-card'));
  const secs = () => Array.from(grid.querySelectorAll('.v153-wd-sec'));
  const clsOf = (c) => c.className;
  let cs = cardEls();
  ok('knight 무기 탭 — 카드 12장(전체 유지) · 섹션 2개(사용 가능 → 잠금) 순서', cs.length === 12 && secs().length === 2 && secs()[0].classList.contains('usable') && secs()[1].classList.contains('locked') && secs()[0].querySelector('.v153-wd-sectitle').textContent === '사용 가능' && secs()[1].querySelector('.v153-wd-sectitle').textContent === '잠금' && secs()[0].querySelector('.v153-wd-secmeta').textContent === '전사 · 4' && secs()[1].querySelector('.v153-wd-secmeta').textContent === '8');
  const usableIds = cs.filter(c => c.classList.contains('usable')).map(c => c.getAttribute('data-id'));
  const lockedIds = cs.filter(c => c.classList.contains('locked')).map(c => c.getAttribute('data-id'));
  ok('knight 사용 가능 — 한손 검·양손 검·한손 도끼·양손 도끼 4종이 맨 위 · 잠금 8종은 뒤(다른 직업 전용)', usableIds.join(',') === 'sword_1handed,sword_2handed,axe_1handed,axe_2handed' && lockedIds.join(',') === 'sword_2handed_color,dagger,crossbow_1handed,crossbow_2handed,staff,wand,arrow,arrow_bundle');
  ok('DOM 순서 — 모든 사용 가능 카드가 잠금 카드보다 앞 · 잠금 카드가 사용 가능 구역 뒤에만 존재', (() => {
    const all = cs; let seenLocked = false, bad = 0;
    for (const c of all) { if (c.classList.contains('locked')) seenLocked = true; else if (seenLocked) bad++; }
    return bad === 0 && cs.every(c => c.getAttribute('data-access') === (c.classList.contains('locked') ? 'locked' : 'usable'));
  })());
  ok('잠금 카드 — .locked · data-locked="class" · aria-disabled true · 자물쇠 SVG(rect+path, <circle 0>) · 짧은 안내 "다른 직업 전용"', (() => {
    const lc = cs.filter(c => c.classList.contains('locked'));
    return lc.length === 8 && lc.every(c => c.getAttribute('data-locked') === 'class' && c.getAttribute('aria-disabled') === 'true' && !!c.querySelector('.v153-wd-lock svg') && !!c.querySelector('.v153-wd-lock svg rect') && !!c.querySelector('.v153-wd-lock svg path') && !c.querySelector('circle') && c.querySelector('.v153-wd-lockmsg').textContent === '다른 직업 전용' && (c.getAttribute('aria-label') || '').indexOf('사용할 수 없음') >= 0);
  })());
  ok('사용 가능 카드 — .usable · data-access="usable" · 자물쇠/잠금문구 없음 · aria-pressed false', (() => {
    const uc = cs.filter(c => c.classList.contains('usable'));
    return uc.length === 4 && uc.every(c => c.getAttribute('data-access') === 'usable' && !c.querySelector('.v153-wd-lock') && !c.querySelector('.v153-wd-lockmsg') && c.getAttribute('aria-pressed') === 'false' && (c.getAttribute('aria-label') || '').endsWith('— 장착'));
  })());
  ok('그리드 데이터 — data-cls knight · data-usable 4 · data-locked 8 · data-tab weapon', grid.getAttribute('data-cls') === 'knight' && grid.getAttribute('data-usable') === '4' && grid.getAttribute('data-locked') === '8' && grid.getAttribute('data-tab') === 'weapon');

  /* 잠긴 아이템 장착 거부 */
  let evCount = 0; const off = API.subscribe(() => { evCount++; });
  const eq0 = JSON.stringify(D.game.wardrobe || {});
  const r1 = API.equip('weapon', 'staff');
  ok('equip(잠김) 거부 — { ok:false, reason:"locked", lock:"class" } · 저장/이벤트/장착 변화 0 · lockedEquips 증가', r1.ok === false && r1.reason === 'locked' && r1.lock === 'class' && r1.label === '다른 직업 전용' && r1.slot === 'weapon' && r1.id === 'staff' && r1.cls === 'knight' && (D.game.wardrobe.weapon == null) && JSON.stringify(D.game.wardrobe || {}) === eq0 && evCount === 0 && API.stats.lockedEquips === 1 && API.stats.equips === 0, r1);
  const r2 = API.equip('weapon', 'dagger');
  ok('equip(잠김) 거부 2 — dagger 도 다른 직업 전용 · 여전히 장착 0', r2.ok === false && r2.lock === 'class' && API.getEquipped().weapon == null && evCount === 0 && API.stats.lockedEquips === 2);
  const r3 = API.equip('weapon', 'sword_2handed');
  ok('equip(사용 가능) 성공 — sword_2handed 장착 · 이벤트 1 · 저장 D.game.wardrobe.weapon', r3.ok === true && API.getEquipped().weapon === 'sword_2handed' && evCount === 1 && D.game.wardrobe.weapon === 'sword_2handed' && API.equippedItem('weapon').id === 'sword_2handed');
  ok('장착 후 카드 상태 — sword_2handed .equipped · aria-pressed true · .v153-wd-check "장착 중"', (() => {
    const c = grid.querySelector('.v153-wd-card[data-id="sword_2handed"]');
    return c.classList.contains('equipped') && c.getAttribute('aria-pressed') === 'true' && c.querySelector('.v153-wd-check').textContent === '장착 중';
  })());

  /* UI 클릭 — 잠금 카드 피드백, 사용 가능 카드 해제/장착 */
  const lcEl = grid.querySelector('.v153-wd-card[data-id="staff"]');
  lcEl.click();
  const fb = doc.getElementById('v153WdFeedback');
  ok('잠금 카드 클릭 — 피드백 "마법 지팡이 — 다른 직업 전용"(data-kind lock) · 장착 변화 0 · lockedClicks 증가', fb.textContent.indexOf('마법 지팡이') >= 0 && fb.textContent.indexOf('다른 직업 전용') >= 0 && fb.getAttribute('data-kind') === 'lock' && API.getEquipped().weapon === 'sword_2handed' && API.stats.lockedClicks === 1 && evCount === 1, fb.textContent);
  grid.querySelector('.v153-wd-card[data-id="sword_2handed"]').click();
  ok('사용 가능 카드 클릭(장착 중) — 해제 동작 · 피드백에 "양손 검" · 이벤트 증가', API.getEquipped().weapon == null && fb.textContent.indexOf('양손 검') >= 0 && evCount === 2);
  grid.querySelector('.v153-wd-card[data-id="axe_1handed"]').click();
  ok('사용 가능 카드 클릭(미장착) — 한손 도끼 장착 · 피드백', API.getEquipped().weapon === 'axe_1handed' && evCount === 3 && fb.textContent.indexOf('한손 도끼') >= 0);

  /* 방패/액세서리 탭 */
  API.setTab('shield');
  ok('방패 탭(knight) — 9종 모두 사용 가능 · 잠금 섹션 0 · 섹션 메타 "전사 · 9"', (() => {
    const c = cardEls(); return c.length === 9 && c.every(x => x.classList.contains('usable')) && secs().length === 1 && grid.querySelector('.v153-wd-secmeta').textContent === '전사 · 9' && grid.querySelectorAll('.v153-wd-lock').length === 0;
  })());
  API.setTab('accessory');
  ok('액세서리 탭(knight) — 6종 모두 사용 가능(공용) · 잠금 0', (() => { const c = cardEls(); return c.length === 6 && c.every(x => x.classList.contains('usable')) && secs().length === 1 && grid.querySelector('.v153-wd-secmeta').textContent === '전사 · 6'; })());

  /* 클래스 실시간 전환 — 마법사 */
  D.game.hero.cls = 'mage'; API.setTab('weapon'); API.render();
  cs = cardEls();
  ok('클래스 전환(mage) — data-cls mage · 사용 가능 = 마법 지팡이·완드 2종 · 잠금 10종 · 섹션 메타 "마법사 · 2"', grid.getAttribute('data-cls') === 'mage' && cs.filter(c => c.classList.contains('usable')).map(c => c.getAttribute('data-id')).join(',') === 'staff,wand' && cs.filter(c => c.classList.contains('locked')).length === 10 && secs()[0].querySelector('.v153-wd-secmeta').textContent === '마법사 · 2');
  ok('클래스 전환 후 잠금 카드 — 이전 사용 가능(한손 검)도 "다른 직업 전용" 잠금으로 이동', (() => { const c = grid.querySelector('.v153-wd-card[data-id="sword_1handed"]'); return c.classList.contains('locked') && c.getAttribute('data-locked') === 'class' && c.querySelector('.v153-wd-lockmsg').textContent === '다른 직업 전용'; })());
  API.setTab('shield');
  cs = cardEls();
  ok('마법사 방패 탭 — 사용 가능 0 · 9종 잠금 · "마법사가 쓸 수 있는 아이템이 아직 없어요" 빈 안내', cs.length === 9 && cs.every(c => c.classList.contains('locked')) && grid.querySelector('.v153-wd-empty') && grid.querySelector('.v153-wd-empty').textContent === '마법사가 쓸 수 있는 아이템이 아직 없어요' && grid.querySelector('.v153-wd-sec.usable .v153-wd-secmeta').textContent === '마법사 · 0');
  const mEq = API.equip('shield', 'shield_round');
  ok('마법사 방패 장착 시도 — locked 거부 · 장착 0', mEq.ok === false && mEq.lock === 'class' && API.getEquipped().shield == null);
  D.game.hero.cls = 'knight';

  /* 보유 오버라이드 */
  API.setTab('weapon');
  API.setOwned(['sword_1handed', 'staff']);
  ok('setOwned([sword_1handed, staff]) — knight: sword_1handed 만 사용 가능(class·owned) · sword_2handed 는 classOk 이지만 미보유', (() => {
    const a = API.itemAccess('weapon', 'sword_2handed'), b = API.itemAccess('weapon', 'sword_1handed'), c = API.itemAccess('weapon', 'staff'), d = API.itemAccess('weapon', 'dagger');
    return a.classOk === true && a.owned === false && a.usable === false && a.reason === 'owned' && a.label === '아직 미보유' && b.usable === true && c.classOk === false && c.reason === 'class' && d.classOk === false;
  })());
  API.render();
  ok('미보유 잠금 카드 — data-locked="owned" · 안내 "아직 미보유" · 사용 가능 1종(한손 검) + 사용 가능 0 안내 아님', (() => {
    const c = grid.querySelector('.v153-wd-card[data-id="sword_2handed"]');
    const uc = cardEls().filter(x => x.classList.contains('usable')).map(x => x.getAttribute('data-id'));
    return c.classList.contains('locked') && c.getAttribute('data-locked') === 'owned' && c.querySelector('.v153-wd-lockmsg').textContent === '아직 미보유' && uc.join(',') === 'sword_1handed';
  })());
  const oEq = API.equip('weapon', 'sword_2handed');
  ok('미보유 아이템 equip — { ok:false, reason:"locked", lock:"owned" } · 기존 장착(한손 도끼) 유지', oEq.ok === false && oEq.lock === 'owned' && oEq.label === '아직 미보유' && API.getEquipped().weapon === 'axe_1handed');
  const oEq2 = API.equip('weapon', 'sword_1handed');
  ok('보유 아이템 equip — 한손 검 장착 성공', oEq2.ok === true && API.getEquipped().weapon === 'sword_1handed');
  const ownedIdsKnight = API.setOwned(null);
  ok('setOwned(null) 복원 — knight 기본 보유 19종(무기 4+방패 9+액세서리 6) · classOk==owned==usable', ownedIdsKnight.length === 19 && W_IDS.filter(id => ownedIdsKnight.indexOf(id) >= 0).join(',') === 'sword_1handed,sword_2handed,axe_1handed,axe_2handed' && S_IDS.every(id => ownedIdsKnight.indexOf(id) >= 0) && A_IDS.every(id => ownedIdsKnight.indexOf(id) >= 0) && API.itemAccess('weapon', 'sword_2handed').usable === true);
  API.render();
  ok('복원 후 카드 — knight 사용 가능 4종 · 잠금 8종(다른 직업 전용)', cardEls().filter(c => c.classList.contains('usable')).length === 4 && cardEls().filter(c => c.classList.contains('locked')).length === 8 && cardEls().filter(c => c.classList.contains('locked')).every(c => c.getAttribute('data-locked') === 'class'));

  /* 카탈로그 전용 추가 모델 — 표에 없으면 전 직업 허용 */
  ok('표에 없는 카탈로그 추가 모델(katana_new) — classAllows true · 기본 보유(usable) · currentClass 이상값은 knight 폴백', API.classAllows('weapon', 'katana_new', 'knight') === true && API.itemAccess('weapon', 'katana_new', 'mage').usable === true && (() => { D.game.hero.cls = '???'; const c = API.currentClass(); D.game.hero.cls = 'knight'; return c === 'knight'; })());
  ok('장착 요약/탭 수 유지 — counts 12/9/6 · 탭 배지 12/9/6 · 요약 "무기 · …"', API.counts().weapon === 12 && API.counts().shield === 9 && API.counts().accessory === 6 && doc.querySelectorAll('#v153WdTabs .v153-wd-tab').length === 3 && Array.from(doc.querySelectorAll('#v153WdTabs .v153-wd-tab .v153-wd-count')).map(e => e.textContent).join(',') === '12,9,6' && /무기 · /.test(doc.getElementById('v153WdEqText').textContent));
  off();
  E.dom.window.close();
}

/* ================================================================ [5] 아이콘 1:1 · CSS · 푸터 */
console.log('\n[5] Wardrobe 아이콘 1:1 · CSS 잠금 스타일 · 푸터 개발자 문구 삭제');
{
  const E = bootWd('knight');
  const { doc, API } = E;
  API.open();
  const svgs = () => Array.from(doc.querySelectorAll('#v153WdGrid .v153-wd-ico svg'));
  const tabSvgs = () => Array.from(doc.querySelectorAll('#v153WdTabs .v153-wd-tab svg'));
  let allSvg = [];
  for (const slot of ['weapon', 'shield', 'accessory']) {
    API.setTab(slot);
    const s = svgs();
    const cardsN = doc.querySelectorAll('#v153WdGrid .v153-wd-card').length;
    ok(slot + ' 아이콘 — 카드 ' + cardsN + '장 = svg ' + s.length + '개 1:1 · 전부 viewBox 0 0 48 48 · preserveAspectRatio xMidYMid meet · width/height 32 · g stroke-width 1.4 · <circle 0>',
      s.length === cardsN && s.every(x => x.getAttribute('viewBox') === '0 0 48 48' && x.getAttribute('preserveAspectRatio') === 'xMidYMid meet' && x.getAttribute('width') === '32' && x.getAttribute('height') === '32' && !!x.querySelector('g[stroke-width="1.4"]') && !x.querySelector('circle') && x.getAttribute('class') === 'v153-wd-svg'));
    allSvg = allSvg.concat(s);
  }
  const ts = tabSvgs();
  ok('탭 아이콘 3종 — viewBox 0 0 48 48 · preserveAspectRatio xMidYMid meet · stroke-width 1.4 · <circle 0>', ts.length === 3 && ts.every(x => x.getAttribute('viewBox') === '0 0 48 48' && x.getAttribute('preserveAspectRatio') === 'xMidYMid meet' && !!x.querySelector('g[stroke-width="1.4"]') && !x.querySelector('circle')) && allSvg.length === 27);
  ok('아이콘 27종 전부 고유 실루엣 — 중복 innerHTML 0', new Set(allSvg.map(x => x.innerHTML)).size === 27);
  const REDRAWN = ['sword_2handed_color', 'axe_2handed', 'crossbow_1handed', 'crossbow_2handed', 'arrow', 'arrow_bundle'];
  ok('다시 그린 아이콘 6종 — 좌표가 viewBox 1~47 안(잘림 0) · 대칭/균형 · 색 팔레트 유지', (() => {
    for (const slot of ['weapon']) {
      API.setTab(slot);
      for (const id of REDRAWN) {
        const c = doc.querySelector('#v153WdGrid .v153-wd-card[data-id="' + id + '"]');
        if (!c) return false;
        const svg = c.querySelector('.v153-wd-ico svg');
        const html = svg.innerHTML;
        if (/<circle/.test(html)) return false;
        const nums = [];
        for (const m of html.matchAll(/(?:points|d|x|y|x1|y1|x2|y2)="([^"]+)"/g)) {
          for (const n of m[1].matchAll(/-?\d+(?:\.\d+)?/g)) nums.push(Math.abs(+n[0]));
        }
        if (!nums.length) return false;
        if (Math.max.apply(null, nums) > 47.5) return false;
        if (!/fill="#(0F766E|0B5F59|3BB3A5|F4B63F|FFD874|7A4E28|A9713E|C98F58|CFDBDE|F2F7F8|A9BCC0|FFF3D6|FFF9EF)"/.test(html)) return false;
      }
    }
    return true;
  })());
  ok('iconSvg 코드 — preserveAspectRatio="xMidYMid meet" · 48×48 viewBox · stroke-width 1.4 고정', /preserveAspectRatio="xMidYMid meet"/.test(WD_CODE) && /viewBox="0 0 48 48" width="32" height="32"/.test(WD_CODE) && /stroke-width="1\.4"/.test(WD_CODE));

  const ico = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-ico');
  const icoSvg = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-ico svg');
  ok('CSS 아이콘 박스 1:1 — .v153-wd-ico 40×40 aspect-ratio 1 / 1 · svg 32×32 aspect-ratio 1 / 1 · flex-shrink 0', /width:\s*40px !important/.test(ico) && /height:\s*40px !important/.test(ico) && /aspect-ratio:\s*1 \/ 1 !important/.test(ico) && /width:\s*32px !important/.test(icoSvg) && /height:\s*32px !important/.test(icoSvg) && /aspect-ratio:\s*1 \/ 1 !important/.test(icoSvg) && /flex:\s*0 0 auto !important/.test(icoSvg));
  const lockCard = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-card.locked');
  const lockIco = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-card.locked .v153-wd-ico svg');
  const lockBadge = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-lock');
  const lockMsg = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-lockmsg');
  const secRule = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-sec');
  const secTitle = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-sectitle');
  const secMeta = rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-secmeta');
  ok('CSS 잠금 카드 — 흐린 배경 #F2EDE2 · 테두리 #D8CDB9 · 아이콘 grayscale 42% · 이름 #5A5145', /background:\s*#F2EDE2 !important/.test(lockCard) && /border-color:\s*#D8CDB9 !important/.test(lockCard) && /opacity:\s*\.42 !important/.test(lockIco) && /grayscale\(1\) !important/.test(lockIco) && /color:\s*#5A5145 !important/.test(rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-card.locked .v153-wd-name')));
  ok('CSS 자물쇠 칩 — 우상단 absolute(4px) 20×20 · 배경 #FFF3D6 · svg 12×12 · 잠금문구 12px #7A4A00 말줄임', /position:\s*absolute !important/.test(lockBadge) && /top:\s*4px !important/.test(lockBadge) && /right:\s*4px !important/.test(lockBadge) && /width:\s*20px !important/.test(lockBadge) && /height:\s*20px !important/.test(lockBadge) && /background:\s*#FFF3D6 !important/.test(lockBadge) && /width:\s*12px !important/.test(rule(WD_CSS, 'html body #v153WardrobeModal .v153-wd-lock svg')) && /font-size:\s*12px !important/.test(lockMsg) && /color:\s*#7A4A00 !important/.test(lockMsg) && /text-overflow:\s*ellipsis !important/.test(lockMsg));
  ok('CSS 섹션 — grid-column 1 / -1 · 제목 13px · 사용 가능 #0B5F59 / 잠금 #7A4A00 · 메타 12px', /grid-column:\s*1 \/ -1 !important/.test(secRule) && /font-size:\s*13px !important/.test(secTitle) && /color:\s*#0B5F59 !important/.test(secTitle) && /font-size:\s*12px !important/.test(secMeta) && /background:\s*#E6F5F3 !important/.test(secMeta) && /color:\s*#0B5F59 !important/.test(secMeta) && /\.v153-wd-sec\.locked \.v153-wd-sectitle\s*\{\s*color:\s*#7A4A00 !important;\s*\}/.test(WD_CSS));
  ok('CSS 대비 AA — 잠금문구 #7A4A00/#F2EDE2 · 잠금 이름 #5A5145/#F2EDE2 · 메타 #0B5F59/#E6F5F3 · 잠금 메타 #7A4A00/#FFF3D6', contrast('#7A4A00', '#F2EDE2') >= 4.5 && contrast('#5A5145', '#F2EDE2') >= 4.5 && contrast('#0B5F59', '#E6F5F3') >= 4.5 && contrast('#7A4A00', '#FFF3D6') >= 4.5, { a: contrast('#7A4A00', '#F2EDE2').toFixed(2), b: contrast('#5A5145', '#F2EDE2').toFixed(2) });
  ok('CSS 최소 글자 12px — 전체 최소 ' + minFontPx(WD_CSS_CODE) + 'px ≥ 12 · 피드백 lock 색 #7A4A00', minFontPx(WD_CSS_CODE) >= 12 && /\.v153-wd-feedback\[data-kind="lock"\]\s*\{\s*color:\s*#7A4A00 !important;\s*\}/.test(WD_CSS));
  ok('CSS 가로모드 — 카드 58px·체크 위치 보존 · 잠금 칩 16px 축소 규칙(가로 media 안)', (() => { const m = WD_CSS.match(/@media \(orientation: landscape\) and \(max-height: 560px\)[\s\S]*$/); return !!m && /min-height:\s*58px !important/.test(m[0]) && /\.v153-wd-lock\s*\{\s*top:\s*2px !important;\s*right:\s*2px !important;\s*width:\s*16px !important;/.test(m[0]); })());

  const foot = doc.getElementById('v153WdFootBase');
  ok('푸터 — "고르면 바로 내 캐릭터에 적용돼요" · 모달 어디에도 개발자 문구 없음(KayKit·CC0 1.0·Adventurers·무기 12 · 방패 9)', foot && foot.textContent === '고르면 바로 내 캐릭터에 적용돼요' && !/KayKit|CC0 1\.0|\(CC0\)|Adventurers|무기 12|방패 9/.test(doc.getElementById('v153WardrobeModal').textContent) && !/KayKit|CC0 1\.0|\(CC0\)|Adventurers/.test((doc.getElementById('v153WardrobeModal').innerHTML || '').replace(/<!--[\s\S]*?-->/g, '')) && /고르면 바로 내 캐릭터에 적용돼요/.test(WD_CODE));
  ok('아이콘 SVG 코드 — <circle 0 · preserveAspectRatio 지정 · box 정사각 규칙(CSS) 포함', !/circle/.test(WD_CODE) && /aspect-ratio:\s*1 \/ 1 !important/.test(WD_CSS) && /xMidYMid meet/.test(WD_CODE));
  E.dom.window.close();
}

console.log('\n================================================');
console.log('v162 hub-wardrobe 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' - ' + f)); process.exit(1); }
