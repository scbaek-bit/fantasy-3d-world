/* v143 병렬 E — 팡팡 펫 월드 스토리 1~5장 아크 · 진행 · 보상 모듈 단위 테스트
   실행: node tests/v143-story.test.js   (Node + jsdom · 브라우저/Chromium 미사용)
   검증:
   A. node --check · 파일 존재 · index.html 로드 1줄씩(link/script) · 무접촉 파일 확인
   B. 5장 아크 데이터 — 장별 제목·부제·오프닝 2줄·클리어 2줄·목표 체크리스트·보상(코인/티켓/사탕/칭호) · 에셋 존재
   C. 진행 판정 — 새 게임 기본 상태 · 목표 판정(기존 저장 필드) · 미완료/잠금 claim 차단
   D. 보상 수령 — 지급 정확 · 중복 보상 차단 · 1→5장 완주(올 클리어) · 칭호 파생 · 합계
   E. 1줄 요약 API — summary() · summaryLine() · cardHTML() · mountCard() · 클릭 → 모달 열림
   F. 모달 UI — open/close/select · 카드·목표·보상·버튼 · 잠금 장 · 보상 모달 · 클릭 위임
   G. Additive 세이브 호환 — SAVE_KEY 불변('cube-pet-land-v37-save') · 구세이브 로드 시 chapter 만 추가
      · 이상값 정규화 · 다른 필드/키 보존 · 저장 JSON 에 chapter:{cur,cleared} 만 추가 · 멱등 로드 */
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
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const JS = read('js/petland-v143-story.js');
const CSS = read('style-v143-story.css');
const HTML = read('index.html');
const DATA_JS = read('js/petland-data.js');
const CORE_JS = read('js/petland-v96-core.js');

/* ================================================================ A) 문법 · 파일 · index.html 배선 */
console.log('\n=== [A] node --check · 파일 · index.html 1줄 배선 ===');
{
  let checked = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P('js/petland-v143-story.js')], { stdio: 'pipe' }); }
  catch (e) { checked = false; msg = String(e.stderr || e).slice(0, 300); }
  ok('node --check js/petland-v143-story.js', checked, msg);
  ok('신규 파일 3개 존재 (js/petland-v143-story.js · style-v143-story.css · tests/v143-story.test.js)',
    ['js/petland-v143-story.js', 'style-v143-story.css', 'tests/v143-story.test.js'].every(f => fs.existsSync(P(f))));
  const linkTags = HTML.match(/<link[^>]+style-v143-story\.css[^>]*>/g) || [];
  const scriptTags = HTML.match(/<script[^>]+petland-v143-story\.js[^>]*>/g) || [];
  ok('index.html 에 style-v143-story.css <link> 정확히 1줄', linkTags.length === 1, linkTags);
  ok('index.html 에 petland-v143-story.js <script> 정확히 1줄', scriptTags.length === 1, scriptTags);
  const li = HTML.indexOf('style-v143-story.css'), l142 = HTML.indexOf('style-v142-combat-juice.css'), headEnd = HTML.indexOf('</head>');
  ok('CSS link 는 style-v142-combat-juice.css 뒤 · </head> 앞', l142 >= 0 && li > l142 && li < headEnd);
  const si = HTML.indexOf('petland-v143-story.js'), s134 = HTML.indexOf('petland-v134-weapons3d.js'), bodyEnd = HTML.indexOf('</body>');
  ok('JS script 는 petland-v134-weapons3d.js 뒤 · </body> 앞 (맨끝)', s134 >= 0 && si > s134 && si < bodyEnd);
  ok('link/script 모두 ?v=153 캐시버스터', /\?v=153"/.test(linkTags[0] || '') && /\?v=153"/.test(scriptTags[0] || ''));
  ok('index.html 나머지 줄 무접촉 (추가된 줄 수 = 2)', (() => {
    const lines = HTML.split('\n'); const extra = lines.filter(l => /v143-story/.test(l)); return extra.length === 2;
  })());
  ok('충돌 방지 파일 문자열 무접촉 — petland-v96-core SAVE_KEY/버전 v37 그대로',
    /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE_JS) && /D\.SAVE_VERSION = 37;/.test(CORE_JS));
  ok('모듈은 SAVE_KEY/SAVE_VERSION 을 덮어쓰지 않는다 · localStorage 는 읽기(getItem)만',
    !/D\.SAVE_KEY\s*=/.test(JS) && !/D\.SAVE_VERSION\s*=/.test(JS) && !/localStorage\.(setItem|removeItem|clear)/.test(JS) && /\.getItem\(/.test(JS));
  ok('모듈 상수 SAVE_KEY/SAVE_VERSION = v37', /var SAVE_KEY = 'cube-pet-land-v37-save';/.test(JS) && /var SAVE_VERSION = 37;/.test(JS));
  ok('CSS 는 #v143StoryLayer 전용 스코프 + 1줄 카드 .v143st-mini 만 — 다른 선택자 무접촉',
    CSS.includes('html body #v143StoryLayer') && CSS.includes('html body .v143st-mini'));
  ok('CSS 필수 클래스 존재 (sheet·steps·card·claim·reward·mini·rw-panel)',
    ['.v143st-sheet', '.v143st-steps', '.v143st-card', '.v143st-claim', '.v143st-reward', '.v143st-rw-panel', '.v143st-mini'].every(c => CSS.includes(c)));
  ok('딤은 무거운 검정 금지 — rgba(30, 40, 46, .12) + blur(6px)', CSS.includes('rgba(30, 40, 46, .12)') && CSS.includes('blur(6px)'));
  ok('cover 이미지 5장 파일 존재', (() => {
    const imgs = (JS.match(/img: '([^']+)'/g) || []).map(s => s.slice(6, -1));
    return imgs.length === 5 && imgs.every(p => fs.existsSync(P(p)));
  })());
  ok('아이콘 파일 존재 (coin·evo_candy·arcade_ticket·crown_rank·check_ok·close_x·lock_gold·home_plaza·map_pin·cafe_cake·chest_treasure·star_gold)', (() => {
    const names = ['coin', 'evo_candy', 'arcade_ticket', 'crown_rank', 'check_ok', 'close_x', 'lock_gold', 'home_plaza', 'map_pin', 'cafe_cake', 'chest_treasure', 'star_gold'];
    return names.every(n => fs.existsSync(P('assets/icons/chibi/128/' + n + '.png')));
  })());
}

/* ================================================================ 공통: v37 저장 환경 (실제 petland-data.js) */
function makeEnv(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/', runScripts: 'outside-only' });
  const w = dom.window;
  w.eval(DATA_JS);                       /* 실제 petland-data.js — defaultGame · load · save */
  const D = w.CPL;
  /* petland-v96-core.js 가 부팅 때 하는 v37 승격과 동일 */
  D.SAVE_KEY = 'cube-pet-land-v37-save';
  D.SAVE_VERSION = 37;
  D.LEGACY_SAVE_KEYS = ['cube-pet-land-v34-save', 'cube-pet-land-v33-save', 'cube-pet-land-v32-save'];
  if (opts.save) w.localStorage.setItem(opts.key || D.SAVE_KEY, JSON.stringify(opts.save));
  if (opts.legacy) w.localStorage.setItem(opts.legacyKey || 'cube-pet-land-v34-save', JSON.stringify(opts.legacy));
  if (opts.noModule) return { w, D, dom };
  w.eval(JS);
  if (opts.load !== false && (opts.save || opts.legacy)) D.load();
  return { w, D, dom, api: w.CPL.V143Story };
}
function baseSave(D, over) {
  const g = D.defaultGame();
  g.version = 37;
  return Object.assign(g, over || {});
}
function pet(uid, key) { return { uid: uid, key: key || 'dog', lvl: 3, xp: 0, aura: 'none', color: 'basic' }; }
function gameOf(g, id) {
  if (!g.arcade.games[id]) g.arcade.games[id] = { best: 0, stars: {}, plays: 0, wins: 0, clears: 0, pity: 0, claimed: {} };
  return g.arcade.games[id];
}

/* ================================================================ B) 5장 데이터 */
console.log('\n=== [B] 스토리 1~5장 아크 데이터 ===');
const envB = makeEnv();
const apiB = envB.api;
{
  ok('API 노출 — window.CPL.V143Story · CPL_V143STORY', !!apiB && envB.w.CPL_V143STORY === apiB && apiB.__installed === true);
  ok('총 5장 · VERSION/TOTAL', apiB.TOTAL === 5 && apiB.CHAPTERS.length === 5 && apiB.VERSION === '143.0.1', apiB.VERSION);
  const CH = apiB.CHAPTERS;
  ok('1~5장 제목 정확', eq(CH.map(c => c.title), ['햇살 왕국의 왕관 엠블럼', '바람 부는 초록 언덕', '디저트 카페 & 오락실 아케이드', '고대 대성당 던전', '별빛 결전']), CH.map(c => c.title));
  ok('장 번호/표기 1장~5장 · id 1..5 · key 유일', eq(CH.map(c => c.id), [1, 2, 3, 4, 5]) && eq(CH.map(c => c.no), ['1장', '2장', '3장', '4장', '5장']) && new Set(CH.map(c => c.key)).size === 5);
  ok('장별 부제·장소 존재', CH.every(c => typeof c.subtitle === 'string' && c.subtitle.length >= 6 && typeof c.place === 'string' && c.place.length >= 2));
  ok('장별 오프닝 지문 2줄 · 클리어 지문 2줄', CH.every(c => Array.isArray(c.open) && c.open.length === 2 && c.open.every(l => typeof l === 'string' && l.trim().length >= 8) && Array.isArray(c.clear) && c.clear.length === 2 && c.clear.every(l => typeof l === 'string' && l.trim().length >= 8)));
  ok('장별 목표 체크리스트 3개 (id 유일 · 텍스트 · check 함수)', CH.every(c => Array.isArray(c.goals) && c.goals.length === 3 && new Set(c.goals.map(g => g.id)).size === 3 && c.goals.every(g => typeof g.text === 'string' && g.text.length >= 4 && typeof g.check === 'function')));
  ok('장별 보상 3~4종 — 허용 kind(coins/treats/tickets/title)만', CH.every(c => Array.isArray(c.rewards) && c.rewards.length >= 3 && c.rewards.every(r => ['coins', 'treats', 'tickets', 'title'].includes(r.kind) && (r.kind === 'title' ? (typeof r.name === 'string' && r.name.length >= 3) : (Number.isInteger(r.n) && r.n > 0)))));
  ok('모든 장에 칭호 보상 1개 · 코인 보상 · 진화 사탕 보상', CH.every(c => c.rewards.filter(r => r.kind === 'title').length === 1 && c.rewards.some(r => r.kind === 'coins') && c.rewards.some(r => r.kind === 'treats')));
  ok('전체 보상 종류 = 코인·티켓·사탕·칭호 모두 포함', ['coins', 'tickets', 'treats', 'title'].every(k => CH.some(c => c.rewards.some(r => r.kind === k))));
  ok('칭호 이름 장별 고유', new Set(CH.map(c => c.rewards.find(r => r.kind === 'title').name)).size === 5, CH.map(c => c.rewards.find(r => r.kind === 'title').name));
  ok('목표 텍스트에 디자인 문서 핵심 목표 반영 (브론즈 컵 · 가구 · 오락실 5종 · 던전 · 별빛의 종)',
    /브론즈 컵/.test(CH[1].goals.map(g => g.text).join(' ')) && /가구 1개/.test(CH[2].goals.map(g => g.text).join(' ')) && /오락실 5종/.test(CH[2].goals.map(g => g.text).join(' ')) && /던전 1층 보스/.test(CH[3].goals.map(g => g.text).join(' ')) && /별빛의 종/.test(CH[4].goals.map(g => g.text).join(' ')));
  ok('오락실 5종 기준 CORE5 = rush·survival·match3·suika·mole', eq(apiB.CORE5, ['rush', 'survival', 'match3', 'suika', 'mole']));
  ok('보상 라벨 한국어 표기 (코인 +N · 진화 사탕 +N · 오락실 티켓 +N · 칭호 「…」)', (() => {
    const st = apiB.status(3, baseSave(envB.D));
    const labels = st.rewards.map(r => r.label);
    return labels.some(l => /^코인 \+300$/.test(l)) && labels.some(l => /^진화 사탕 \+5$/.test(l)) && labels.some(l => /^오락실 티켓 \+3$/.test(l)) && labels.some(l => /^칭호 「디저트 카페 단골」$/.test(l));
  })());
}

/* ================================================================ C) 진행 판정 */
console.log('\n=== [C] 진행 판정 — 새 게임 · 목표 · 잠금 ===');
{
  const { D, api } = makeEnv();
  const g = baseSave(D); D.game = g;
  ok('새 게임 기본 상태 chapter = {cur:1, cleared:[]}', eq(api.state(g), { cur: 1, cleared: [], clearedCount: 0, allCleared: false }));
  ok('1장 해금 · 2장 잠김 · 5장 잠김', api.status(1, g).unlocked === true && api.status(2, g).unlocked === false && api.status(5, g).unlocked === false);
  const s1 = api.status(1, g);
  ok('1장 기본: 목표 0/3 · claimable false · isCurrent true', s1.done === 0 && s1.total === 3 && s1.claimable === false && s1.isCurrent === true && s1.cleared === false);
  ok('1장 목표 3개 모두 미완료(빈 저장)', s1.goals.every(x => x.done === false));
  /* 미완료 claim 차단 */
  const coins0 = g.coins, treats0 = g.treats, tk0 = g.arcade.tickets;
  const r0 = api.claim(1, g);
  ok('목표 미완료 claim 거부 (reason incomplete) · 지급 0 · cleared 변화 0',
    r0.ok === false && r0.reason === 'incomplete' && g.coins === coins0 && g.treats === treats0 && g.arcade.tickets === tk0 && eq(g.chapter.cleared, []));
  /* 1장 목표 판정 — 기존 저장 필드만으로 */
  g.captured = [pet(1)]; g.nextUid = 2;
  ok('1장 목표1(첫 친구): captured 1 → done, 목표2(feeds) 아직', api.status(1, g).goals[0].done === true && api.status(1, g).goals[1].done === false && api.status(1, g).done === 1);
  g.feeds = 1;
  ok('1장 목표2(feeds>=1) done → 2/3', api.status(1, g).goals[1].done === true && api.status(1, g).done === 2 && api.status(1, g).claimable === false);
  g.captured.push(pet(2, 'cat'));
  const s1b = api.status(1, g);
  ok('1장 목표3(captured>=2) done → 3/3 · claimable true', s1b.done === 3 && s1b.claimable === true);
  ok('claimableCount = 1', api.claimableCount(g) === 1);
  /* 잠긴 장 claim 차단 — 2장 목표를 다 채워도 1장 미클리어면 잠김 */
  g.trophies.bronze = true; g.captured.push(pet(3, 'fox'));
  g.arcade.games.rush.stars['2'] = 2; g.arcade.games.rush.best = 2;
  ok('2장 목표 3/3 이지만 1장 미클리어 → unlocked false', api.status(2, g).done === 3 && api.status(2, g).unlocked === false && api.status(2, g).claimable === false);
  const r1 = api.claim(2, g);
  ok('잠긴 2장 claim 거부 (reason locked) · 지급 0', r1.ok === false && r1.reason === 'locked' && g.coins === coins0 && eq(g.chapter.cleared, []));
  /* 2장 목표는 기존 저장 필드 (bronze · captured · rush stage 2) */
  ok('2장 목표 판정: trophies.bronze · captured>=3 · rush stars[2]', api.status(2, g).goals.every(x => x.done));
  /* 3장 목표 판정 */
  const g3 = baseSave(D, { furnSlots: { 0: 'rug' }, vip: { active: null, served: 1, lastResult: null, lastDay: 0 } });
  g3.arcade.games.rush.stars['1'] = 1; g3.arcade.games.survival.stars['1'] = 1; g3.arcade.games.match3.stars['1'] = 1;
  ok('3장 목표: 가구 1개 · 오락실 5종 중 3종 1스테이지 · 손님 주문', api.status(3, g3).goals.every(x => x.done));
  g3.arcade.games.match3.stars = {}; g3.daily.tipsEarned = 300;
  ok('3장 목표: 오락실 2종만 → 미완료 2/3 · tipsEarned>0 이면 손님 주문 인정', api.status(3, g3).goals[1].done === false && api.status(3, g3).goals[2].done === true && api.status(3, g3).done === 2);
  g3.arcade.games.mole.stars['1'] = 1;
  ok('3장 목표: 3종째 클리어 → 완료', api.status(3, g3).done === 3);
  /* 4장 목표 판정 */
  const g4 = baseSave(D, { dungeon: { cleared: 3, bossDefeated: true, rareUnlocked: true, bestTime: 0, floor: 1 } });
  ok('4장 목표: 던전 보스 · cleared 3 · tileking 1스테이지 (아직 없음 → 2/3)', api.status(4, g4).done === 2);
  g4.arcade.games.tileking || gameOf(g4, 'tileking'); gameOf(g4, 'tileking').stars['1'] = 1;
  ok('4장 목표: tileking 1스테이지 클리어 → 3/3', api.status(4, g4).done === 3);
  /* 5장 목표 판정 */
  const g5 = baseSave(D, { dungeon: { cleared: 5, bossDefeated: true, rareUnlocked: true, bestTime: 0, floor: 1 }, hero: { cls: 'knight', gearLv: 1, lvl: 10, xp: 0, tint: 0 } });
  Object.keys(g5.arcade.games).forEach(k => { if (['rush', 'survival', 'match3', 'suika', 'mole'].includes(k)) g5.arcade.games[k].stars['1'] = 1; });
  ok('5장 목표: 던전 5 · 보스+영웅 Lv.10 · 오락실 5종 모두 1스테이지', api.status(5, g5).goals.every(x => x.done));
  g5.hero.lvl = 9;
  ok('5장 목표2: 영웅 Lv.9 → 미완료 (2/3)', api.status(5, g5).goals[1].done === false && api.status(5, g5).done === 2);
  g5.hero.lvl = 10; g5.arcade.games.suika.stars = {};
  ok('5장 목표3: 오락실 4종만 → 미완료', api.status(5, g5).goals[2].done === false);
  /* 깨진 game 객체에도 예외 0 */
  ok('빈/이상 game 객체에도 예외 0 ({} · null 필드)', (() => {
    try { const st = api.status(1, {}); return st.done === 0 && st.total === 3; } catch (e) { return false; }
  })());
}

/* ================================================================ D) 보상 수령 · 중복 차단 · 완주 */
console.log('\n=== [D] 보상 수령 — 지급 · 중복 보상 차단 · 5장 완주 ===');
{
  const { w, D, api } = makeEnv();
  const g = baseSave(D, { coins: 120, treats: 1 });
  D.game = g;
  g.captured = [pet(1), pet(2, 'cat')]; g.nextUid = 3; g.feeds = 1;
  const before = { coins: g.coins, treats: g.treats, tickets: g.arcade.tickets };
  const r = api.claim(1, g);
  ok('1장 claim 성공 (ok) · cleared [1] · cur 2 · next 2 「바람 부는 초록 언덕」',
    r.ok === true && eq(g.chapter.cleared, [1]) && g.chapter.cur === 2 && r.next === 2 && r.nextTitle === '바람 부는 초록 언덕' && r.allCleared === false);
  ok('1장 보상 지급: 코인 +150 · 진화 사탕 +1 · 칭호 「광장의 첫 친구」',
    g.coins === before.coins + 150 && g.treats === before.treats + 1 && r.granted.length === 3 && r.granted[2].kind === 'title' && r.granted[2].label === '칭호 「광장의 첫 친구」' && r.titleName === '광장의 첫 친구');
  ok('지급 후 상태: 1장 cleared · 2장 unlocked/isCurrent', api.status(1, g).cleared === true && api.status(2, g).unlocked === true && api.status(2, g).isCurrent === true && api.state(g).cur === 2);
  /* 중복 보상 차단 */
  const snap = JSON.stringify(g);
  const r2 = api.claim(1, g);
  ok('중복 claim 거부 (reason already) · 지급 0 · 저장 객체 완전 동일', r2.ok === false && r2.reason === 'already' && JSON.stringify(g) === snap && g.coins === before.coins + 150);
  const r2b = api.claim(1, g);
  ok('3회째도 이미 완료 — 중복 지급 0', r2b.ok === false && r2b.reason === 'already' && g.coins === before.coins + 150 && g.arcade.tickets === before.tickets);
  /* claimCurrent */
  g.trophies.bronze = true; g.captured.push(pet(3, 'fox')); g.arcade.games.rush.stars['2'] = 1;
  const rc = api.claimCurrent(g);
  ok('claimCurrent → 현재 2장 수령 · cur 3 · 티켓 +1 · 사탕 +3 · 코인 +250',
    rc.ok === true && rc.n === 2 && g.chapter.cur === 3 && g.arcade.tickets === before.tickets + 1 && g.treats === before.treats + 1 + 3 && g.coins === before.coins + 150 + 250);
  /* 3장 */
  g.furnSlots = { 0: 'rug' }; g.vip.served = 1;
  g.arcade.games.rush.stars['1'] = 1; g.arcade.games.survival.stars['1'] = 1; g.arcade.games.match3.stars['1'] = 1;
  const r3 = api.claim(3, g);
  ok('3장 claim 성공 · 티켓 +3 · 사탕 +5 · 코인 +300 · cur 4',
    r3.ok === true && g.arcade.tickets === before.tickets + 1 + 3 && g.treats === before.treats + 4 + 5 && g.coins === before.coins + 400 + 300 && g.chapter.cur === 4);
  /* 4장 */
  g.dungeon.bossDefeated = true; g.dungeon.cleared = 3; gameOf(g, 'tileking').stars['1'] = 1;
  const r4 = api.claim(4, g);
  ok('4장 claim 성공 · 티켓 +2 · 사탕 +6 · 코인 +450 · cur 5',
    r4.ok === true && g.arcade.tickets === before.tickets + 4 + 2 && g.treats === before.treats + 9 + 6 && g.coins === before.coins + 700 + 450 && g.chapter.cur === 5);
  /* 5장 — 아직 미완료 */
  const r5a = api.claim(5, g);
  ok('5장 목표 미완료 → claim 거부 (incomplete)', r5a.ok === false && r5a.reason === 'incomplete' && g.chapter.cur === 5 && !g.chapter.cleared.includes(5));
  g.dungeon.cleared = 5; g.hero.lvl = 10;
  ['rush', 'survival', 'match3', 'suika', 'mole'].forEach(k => { g.arcade.games[k].stars['1'] = 1; });
  const r5 = api.claim(5, g);
  ok('5장 claim 성공 · allCleared true · next null · cur 5 고정',
    r5.ok === true && r5.allCleared === true && r5.next === null && g.chapter.cur === 5 && eq(g.chapter.cleared, [1, 2, 3, 4, 5]) && r5.titleName === '별빛 수호자');
  ok('5장 보상: 티켓 +5 · 사탕 +10 · 코인 +800', g.arcade.tickets === before.tickets + 11 && g.treats === before.treats + 25 && g.coins === before.coins + 1950);
  ok('전체 보상 합계 정확 (코인 +1950 · 사탕 +25 · 티켓 +11)', g.coins === 120 + 1950 && g.treats === 1 + 25 && g.arcade.tickets === 11, { coins: g.coins, treats: g.treats, tickets: g.arcade.tickets });
  ok('올 클리어 상태: state.allCleared · claimableCount 0 · state.cur 5', api.state(g).allCleared === true && api.claimableCount(g) === 0 && api.state(g).cur === 5);
  ok('칭호 파생 — cleared 5장 모두, currentTitle = 별빛 수호자', api.titles(g).length === 5 && api.currentTitle(g).name === '별빛 수호자' && api.titles(g)[0].name === '광장의 첫 친구');
  ok('올 클리어 후 중복 claim 전부 차단', [1, 2, 3, 4, 5].every(n => api.claim(n, g).reason === 'already') && g.coins === 120 + 1950);
  ok('저장본에 chapter:{cur:5, cleared:[1,2,3,4,5]} · version 37 기록', (() => {
    const raw = JSON.parse(w.localStorage.getItem('cube-pet-land-v37-save'));
    return raw.version === 37 && eq(raw.chapter, { cur: 5, cleared: [1, 2, 3, 4, 5] }) && eq(Object.keys(raw.chapter), ['cur', 'cleared']);
  })());
}

/* ================================================================ E) 1줄 요약 API */
console.log('\n=== [E] 현재 챕터 1줄 요약 API — summary · summaryLine · cardHTML · mountCard ===');
{
  const { w, D, api } = makeEnv();
  const doc = w.document;
  const g = baseSave(D); D.game = g;
  const s0 = api.summary(g);
  ok('summary 기본 — 1장 · 목표 0/3 · line "1장 햇살 왕국의 왕관 엠블럼 · 목표 0/3"',
    s0.cur === 1 && s0.no === '1장' && s0.title === '햇살 왕국의 왕관 엠블럼' && s0.done === 0 && s0.total === 3 && s0.claimable === false && s0.line === '1장 햇살 왕국의 왕관 엠블럼 · 목표 0/3', s0.line);
  ok('summaryLine() = summary().line', api.summaryLine(g) === s0.line);
  g.captured = [pet(1), pet(2, 'cat')]; g.feeds = 1;
  const s1 = api.summary(g);
  ok('목표 달성 시 summary: 목표 3/3 · claimable true', s1.done === 3 && s1.claimable === true && /목표 3\/3$/.test(s1.line) && s1.percent === 100, s1.line);
  api.claim(1, g);
  const s2 = api.summary(g);
  ok('claim 후 summary: 2장 바람 부는 초록 언덕 · 목표 0/3 · 칭호 "광장의 첫 친구"',
    s2.cur === 2 && s2.no === '2장' && s2.title === '바람 부는 초록 언덕' && s2.line === '2장 바람 부는 초록 언덕 · 목표 0/3' && s2.titleName === '광장의 첫 친구', s2.line);
  const card = api.cardHTML(g);
  ok('cardHTML: .v143st-mini · data-v143st-open · 2장 제목 · 진행도 표기', /class="v143st-mini"/.test(card) && /data-v143st-open="1"/.test(card) && card.includes('바람 부는 초록 언덕') && card.includes('목표 0/3') && card.includes('v143st-mini-prog'));
  const host = doc.createElement('div'); host.id = 'v143CardHost'; doc.body.appendChild(host);
  const mounted = api.mountCard('#v143CardHost', g);
  const btn = host.querySelector('[data-v143st-open]');
  ok('mountCard("#id", g) — 버튼 DOM 삽입 · aria-label 포함', mounted === true && !!btn && /스토리 진행 열기/.test(btn.getAttribute('aria-label')) && btn.textContent.includes('2장'));
  ok('mountCard 없는 대상 → false (예외 0)', api.mountCard('#noSuchHost', g) === false && api.mountCard(null, g) === false);
  /* 클릭 위임 → 모달 열림 */
  ok('요약 카드 클릭 → CPL.V143Story.open() 모달 열림', (() => {
    btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    const layer = doc.getElementById('v143StoryLayer');
    return !!layer && layer.classList.contains('is-open') && api.isOpen() === true;
  })());
  api.close();
  /* 5장 모두 완료 후 요약 */
  const g2 = baseSave(D, { coins: 0, treats: 0 }); D.game = g2;
  g2.chapter = { cur: 5, cleared: [1, 2, 3, 4, 5] };
  ok('올 클리어 요약: "5장 별빛 결전 · 완료" · allCleared true', api.summary(g2).line === '5장 별빛 결전 · 완료' && api.summary(g2).allCleared === true && api.cardHTML(g2).includes('완료'));
}

/* ================================================================ F) 모달 UI */
console.log('\n=== [F] 스토리 진행 모달 — open/close/select · 카드 · 보상 모달 ===');
{
  const { w, D, api } = makeEnv();
  const doc = w.document;
  const g = baseSave(D); D.game = g;
  /* 1장 목표 채움 → 보상 받기 가능 상태 */
  g.captured = [pet(1), pet(2, 'cat')]; g.feeds = 1;
  const opened = api.open();
  const layer = doc.getElementById('v143StoryLayer');
  ok('open() → #v143StoryLayer.is-open · aria-hidden false · 실제 DOM', opened === true && !!layer && layer.classList.contains('is-open') && layer.getAttribute('aria-hidden') === 'false');
  ok('헤더: 제목 "팡팡 펫 월드 스토리" · 닫기 버튼(44×44 클래스 .v143st-x)', !!layer.querySelector('.v143st-title') && layer.querySelector('.v143st-title').textContent === '팡팡 펫 월드 스토리' && !!layer.querySelector('.v143st-x[data-v143st-close]'));
  const steps = layer.querySelectorAll('.v143st-step');
  ok('진행 스트립 5노드 (1장 is-cur · 2~5장 is-locked)', steps.length === 5 && steps[0].classList.contains('is-cur') && steps[1].classList.contains('is-locked') && steps[4].classList.contains('is-locked'));
  ok('스트립 노드에 1장 텍스트 · 잠긴 노드 lock 아이콘', steps[0].textContent.includes('1장') && !!steps[1].querySelector('img[src*="lock_gold"]'));
  const card = layer.querySelector('.v143st-card');
  ok('현재 장 카드: 1장 · 제목 · 부제 · "보상 받기" 배지', !!card && card.querySelector('.v143st-bno').textContent === '1장' && card.querySelector('.v143st-ctitle').textContent === '햇살 왕국의 왕관 엠블럼' && card.querySelector('.v143st-csub').textContent.length > 0 && card.querySelector('.v143st-bstate').textContent === '보상 받기');
  ok('카드 배너 이미지 1장 (cover) + 로드 경로', (() => { const im = card.querySelector('.v143st-banner img'); return !!im && /assets\/images\/roadmap\/.+\.webp\?v=153$/.test(im.getAttribute('src')); })());
  ok('오프닝 지문 2줄', card.querySelectorAll('.v143st-quote p').length === 2);
  const goals = card.querySelectorAll('.v143st-goal');
  ok('목표 체크리스트 3개 전부 완료 표시 (is-done + check 아이콘)', goals.length === 3 && [...goals].every(li => li.classList.contains('is-done') && !!li.querySelector('img[src*="check_ok"]')));
  const rews = card.querySelectorAll('.v143st-rew');
  ok('클리어 보상 3칩 (코인 · 진화 사탕 · 칭호)', rews.length === 3 && [...rews].some(x => x.textContent.includes('코인 +150')) && [...rews].some(x => x.textContent.includes('진화 사탕 +1')) && [...rews].some(x => x.classList.contains('is-title') && x.textContent.includes('칭호 「광장의 첫 친구」')));
  const others = layer.querySelectorAll('.v143st-row');
  ok('나머지 4장은 접힌 행 (2~5장 · 잠김 배지)', others.length === 4 && others[0].textContent.includes('2장') && others[0].classList.contains('is-locked') && others[0].querySelector('.v143st-row-state').textContent === '잠김');
  const claimBtn = card.querySelector('[data-v143st-claim="1"]');
  ok('"보상 받기" 버튼 활성 (data-v143st-claim=1)', !!claimBtn && !claimBtn.disabled && claimBtn.textContent === '보상 받기');
  /* 보상 받기 클릭 */
  const coins0 = g.coins, treats0 = g.treats;
  claimBtn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  ok('보상 받기 클릭 → 지급 · cleared [1] · cur 2 · 저장', g.coins === coins0 + 150 && g.treats === treats0 + 1 && eq(g.chapter.cleared, [1]) && g.chapter.cur === 2);
  const rw = layer.querySelector('#v143StoryReward');
  ok('장 클리어 보상 모달 표시 (.v143st-reward.is-on) · 보상 3줄', !!rw && rw.classList.contains('is-on') && rw.querySelectorAll('.v143st-rw-list li').length === 3);
  ok('보상 모달 문구: "1장 클리어!" · 다음 장 「바람 부는 초록 언덕」 잠금 해제!', rw.querySelector('.v143st-rw-kick').textContent === '1장 클리어!' && /다음 장 「바람 부는 초록 언덕」 잠금 해제!/.test(rw.querySelector('.v143st-rw-next').textContent));
  ok('보상 모달 칭호 줄 강조(is-title)', !!rw.querySelector('.v143st-rw-list li.is-title') && rw.querySelector('.v143st-rw-list li.is-title').textContent.includes('광장의 첫 친구'));
  /* 좋아! → 닫힘 · 카드가 완료 상태로 다시 그려짐 */
  rw.querySelector('[data-v143st-ok]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  ok('"좋아!" 클릭 → 보상 모달 닫힘 · 카드 완료 상태(체크 노트 · 클리어 지문 2줄)', !rw.classList.contains('is-on') && (() => {
    const c = layer.querySelector('.v143st-card');
    return c.classList.contains('is-done') && !!c.querySelector('.v143st-done-note') && c.querySelectorAll('.v143st-quote.is-clear p').length === 2 && !c.querySelector('[data-v143st-claim]');
  })());
  ok('스트립 갱신: 1장 is-done(체크 아이콘) · 2장 is-cur', (() => {
    const st = layer.querySelectorAll('.v143st-step');
    return st[0].classList.contains('is-done') && !!st[0].querySelector('img[src*="check_ok"]') && st[1].classList.contains('is-cur');
  })());
  /* 다른 장 선택 — 잠긴 5장 */
  api.select(5);
  const lockCard = layer.querySelector('.v143st-card');
  ok('select(5) → 5장 카드 · 잠김 배지 · 잠금 안내 · 목표/보상/버튼 없음', lockCard.querySelector('.v143st-ctitle').textContent === '별빛 결전' && lockCard.classList.contains('is-locked') && !!lockCard.querySelector('.v143st-locknote') && lockCard.querySelector('.v143st-locknote').textContent.includes('4장 「고대 대성당 던전」') && lockCard.querySelectorAll('.v143st-goal').length === 0 && lockCard.querySelectorAll('.v143st-rew').length === 0 && !lockCard.querySelector('[data-v143st-claim]'));
  ok('select(2) → 2장 카드 (진행 중 · 목표 0/3 · 대기 버튼 비활성)', (() => {
    api.select(2); const c = layer.querySelector('.v143st-card');
    const wait = c.querySelector('.v143st-claim.is-wait');
    return c.querySelector('.v143st-ctitle').textContent === '바람 부는 초록 언덕' && c.querySelector('.v143st-bstate').textContent === '목표 0/3' && !!wait && wait.disabled === true && wait.textContent.includes('남은 목표 3개');
  })());
  ok('select(99) / select(0) → false (예외 0)', api.select(99) === false && api.select(0) === false);
  /* 닫기: X 버튼 · 딤 클릭 · Escape */
  layer.querySelector('.v143st-x').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  ok('X 버튼 클릭 → 닫힘 (isOpen false)', api.isOpen() === false && !layer.classList.contains('is-open'));
  api.open(); layer.querySelector('.v143st-dim').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  ok('딤 클릭 → 닫힘', api.isOpen() === false);
  api.open(); doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape → 닫힘', api.isOpen() === false);
  /* open(2) 지정 열기 */
  api.open(2);
  ok('open(2) → 2장 카드로 열림', api.isOpen() === true && layer.querySelector('.v143st-card .v143st-ctitle').textContent === '바람 부는 초록 언덕');
  api.close();
  /* 미니 카드 클릭 → 열기 (재삽입 후) */
  const host = doc.createElement('div'); doc.body.appendChild(host); api.mountCard(host);
  host.querySelector('[data-v143st-open]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  ok('mountCard 재삽입 카드 클릭 → 현재 장(2장)으로 모달 열림', api.isOpen() === true && layer.querySelector('.v143st-card .v143st-ctitle').textContent === '바람 부는 초록 언덕');
  api.close();
  ok('close() 후에도 레이어 재사용 (중복 생성 0)', doc.querySelectorAll('#v143StoryLayer').length === 1);
}

/* ================================================================ G) Additive 세이브 호환 */
console.log('\n=== [G] Additive 세이브 호환 — SAVE_KEY 불변 · 구세이브에 chapter 만 추가 ===');
{
  /* G-1. chapter 없는 v37 구세이브 → 로드 직후 chapter:{cur:1,cleared:[]} 추가, 다른 필드 그대로 */
  const env = makeEnv({ noModule: true });
  const D = env.D;
  const old = baseSave(D, { coins: 777, snacks: 9, treats: 4, feeds: 2, playerName: '승철', creatorDone: true });
  old.captured = [pet(1)]; old.nextUid = 2; old.story = { step: 2, done: false, seen: ['friend', 'battle'] };
  old.arcade.tickets = 4; old.arcade.games.rush.stars = { 1: 3, 2: 1 }; old.arcade.games.rush.best = 2;
  old.dungeon = { cleared: 1, bossDefeated: true, rareUnlocked: true, bestTime: 12, floor: 1 };
  old.trophies.bronze = true; old.cupsWon.bronze = 2;
  delete old.chapter;
  env.w.localStorage.setItem('cube-pet-land-v37-save', JSON.stringify(old));
  env.w.eval(JS);
  const api = env.w.CPL.V143Story;
  const had = D.load();
  const after = D.game;
  ok('G-1 구세이브 로드 성공(had=true) · SAVE_KEY 그대로 "cube-pet-land-v37-save" · SAVE_VERSION 37', had === true && D.SAVE_KEY === 'cube-pet-land-v37-save' && D.SAVE_VERSION === 37 && api.saveKey() === 'cube-pet-land-v37-save');
  ok('G-1 chapter 필드 추가 {cur:1, cleared:[]} · 키는 cur·cleared 뿐', eq(after.chapter, { cur: 1, cleared: [] }) && eq(Object.keys(after.chapter), ['cur', 'cleared']));
  ok('G-1 기존 필드 전부 보존 (coins 777 · snacks 9 · treats 4 · feeds 2 · captured 1 · story.step 2 · tickets 4 · rush stars · dungeon · bronze · playerName)',
    after.coins === 777 && after.snacks === 9 && after.treats === 4 && after.feeds === 2 && after.captured.length === 1 && after.captured[0].key === 'dog' && after.story.step === 2 && eq(after.story.seen, ['friend', 'battle']) && after.arcade.tickets === 4 && eq(after.arcade.games.rush.stars, { 1: 3, 2: 1 }) && after.arcade.games.rush.best === 2 && after.dungeon.cleared === 1 && after.dungeon.bossDefeated === true && after.trophies.bronze === true && after.playerName === '승철' && after.creatorDone === true && after.version === 37);
  ok('G-1 저장본은 같은 키에 chapter 만 추가 — 대조군(모듈 없는 로드)과 다른 필드 완전 동일 · 새 키 0개', (() => {
    /* 대조군: 같은 구세이브를 모듈 없이 로드한 결과 */
    const ctl = makeEnv({ noModule: true });
    ctl.w.localStorage.setItem('cube-pet-land-v37-save', JSON.stringify(old));
    ctl.D.load();
    const ctlGame = JSON.parse(JSON.stringify(ctl.D.game));
    const keys = Object.keys(env.w.localStorage); const raw = JSON.parse(env.w.localStorage.getItem('cube-pet-land-v37-save'));
    const stripped = Object.assign({}, raw); delete stripped.chapter;
    return eq(keys, ['cube-pet-land-v37-save']) && raw.version === 37 && eq(raw.chapter, { cur: 1, cleared: [] }) &&
      eq(stripped, ctlGame) && eq(Object.keys(raw), Object.keys(ctlGame).concat('chapter'));
  })());
  ok('G-1 로드 후 1장 진행 즉시 반영 (captured 1 · feeds 2 → 목표 2/3)', api.status(1).done === 2 && api.status(1).goals[0].done === true && api.status(1).goals[1].done === true && api.status(1).goals[2].done === false);

  /* G-2 chapter 이상값 정규화 */
  const cases = [
    { name: '문자열 "2"·중복·범위밖·null 섞임', ch: { cur: 99, cleared: ['2', 2, 0, 9, 'x', null, -1, 1.5] }, want: { cur: 1, cleared: [2] } },
    { name: '정상 {cur:3, cleared:[1,2]} → 그대로', ch: { cur: 3, cleared: [1, 2] }, want: { cur: 3, cleared: [1, 2] } },
    { name: '순서 뒤집힘 [2,1] → 정렬 [1,2] · cur 3', ch: { cur: 1, cleared: [2, 1] }, want: { cur: 3, cleared: [1, 2] } },
    { name: 'chapter 문자열 → 기본값', ch: 'broken', want: { cur: 1, cleared: [] } },
    { name: 'chapter 배열 → 기본값', ch: [1, 2], want: { cur: 1, cleared: [] } },
    { name: 'chapter null → 기본값', ch: null, want: { cur: 1, cleared: [] } },
    { name: '여분 키 제거 (cur·cleared 만)', ch: { cur: 2, cleared: [1], extra: 'x' }, want: { cur: 2, cleared: [1] } },
    { name: '올 클리어 → cur 5 고정', ch: { cur: 1, cleared: [5, 4, 3, 2, 1] }, want: { cur: 5, cleared: [1, 2, 3, 4, 5] } }
  ];
  let normOk = true, normMsg = '';
  for (const c of cases) {
    const e = makeEnv({ noModule: true });
    const s = baseSave(e.D, { coins: 55 }); s.chapter = c.ch;
    e.w.localStorage.setItem('cube-pet-land-v37-save', JSON.stringify(s));
    e.w.eval(JS);
    const h = e.D.load();
    const got = e.D.game.chapter;
    const persisted = JSON.parse(e.w.localStorage.getItem('cube-pet-land-v37-save')).chapter;
    const same = h === true && eq(got, c.want) && eq(Object.keys(got), ['cur', 'cleared']) && eq(persisted, c.want) && e.D.game.coins === 55 && e.D.SAVE_KEY === 'cube-pet-land-v37-save';
    if (!same) { normOk = false; normMsg = c.name + ' got ' + JSON.stringify(got) + ' persisted ' + JSON.stringify(persisted); break; }
  }
  ok('G-2 chapter 이상값 8종 정규화 + 저장본 정리 (다른 필드 보존)', normOk, normMsg);

  /* G-3 v34 레거시 키에서 마이그레이션(구세이브)에도 chapter 추가 · SAVE_KEY 불변 */
  const e3 = makeEnv({ noModule: true });
  const legacy = baseSave(e3.D, { coins: 333 });
  legacy.version = 34; delete legacy.chapter;
  e3.w.localStorage.setItem('cube-pet-land-v34-save', JSON.stringify(legacy));
  e3.w.eval(JS);
  const h3 = e3.D.load();
  ok('G-3 v34 레거시 저장본 마이그레이션 → chapter 추가 · SAVE_KEY 그대로 v37 키 · 레거시 키 원본 보존',
    h3 === true && eq(e3.D.game.chapter, { cur: 1, cleared: [] }) && e3.D.game.coins === 333 && e3.D.SAVE_KEY === 'cube-pet-land-v37-save' && e3.w.localStorage.getItem('cube-pet-land-v34-save') !== null);

  /* G-4 chapter 가 이미 있는 저장본은 불필요한 재기록 없음 (patched=false) */
  const e4 = makeEnv({ noModule: true });
  const s4 = baseSave(e4.D, { coins: 10 }); s4.chapter = { cur: 2, cleared: [1] };
  e4.w.localStorage.setItem('cube-pet-land-v37-save', JSON.stringify(s4));
  e4.w.eval(JS);
  const rawBefore = e4.w.localStorage.getItem('cube-pet-land-v37-save');
  let saveCalls = 0; const origSave = e4.D.save; e4.D.save = function(){ saveCalls++; return origSave.apply(this, arguments); };
  e4.D.load();
  ok('G-4 정상 chapter 저장본 → 상태 유지 {cur:2, cleared:[1]} · 추가 save 호출 0', eq(e4.D.game.chapter, { cur: 2, cleared: [1] }) && saveCalls === 0, { saveCalls });

  /* G-5 모듈이 ensure() 로 persist 호출 — chapter 없는 게임 객체에 필드 추가 + 저장 */
  const e5 = makeEnv();
  const g5 = baseSave(e5.D, { coins: 42 }); delete g5.chapter; e5.D.game = g5;
  const ch5 = e5.api.ensure(g5, { persist: true });
  ok('G-5 ensure(g,{persist:true}) → chapter 추가 + 즉시 저장 (같은 SAVE_KEY, version 37)', eq(ch5, { cur: 1, cleared: [] }) && eq(JSON.parse(e5.w.localStorage.getItem('cube-pet-land-v37-save')).chapter, { cur: 1, cleared: [] }) && e5.w.localStorage.getItem('cube-pet-land-v37-save') !== null && eq(Object.keys(e5.w.localStorage), ['cube-pet-land-v37-save']));

  /* G-6 저장 차단 상태(saveBlockedReason)에서는 persist 하지 않음 */
  const e6 = makeEnv();
  const g6 = baseSave(e6.D); delete g6.chapter; e6.D.game = g6; e6.D.saveBlockedReason = 'blocked';
  e6.api.ensure(g6, { persist: true });
  ok('G-6 saveBlockedReason 상태 → 저장하지 않음 (메모리 보정만)', eq(g6.chapter, { cur: 1, cleared: [] }) && e6.w.localStorage.getItem('cube-pet-land-v37-save') === null);

  /* G-7 jar: 더 최신 버전 저장본 보호 로직 무접촉 (v38 저장본은 load 실패로 보호) */
  const e7 = makeEnv({ noModule: true });
  const future = baseSave(e7.D, { coins: 999 }); future.version = 38;
  e7.w.localStorage.setItem('cube-pet-land-v37-save', JSON.stringify(future));
  e7.w.eval(JS);
  const h7 = e7.D.load();
  ok('G-7 미래 버전(v38) 저장본 보호 유지 — load false · 자동 저장 차단 · 원문 보존', h7 === false && !!e7.D.saveBlockedReason && JSON.parse(e7.w.localStorage.getItem('cube-pet-land-v37-save')).version === 38);

  /* G-8 중복 로드 멱등 — api 객체 동일 · D.load 래퍼 1중첩 */
  const e8 = makeEnv();
  const api8 = e8.w.CPL.V143Story;
  e8.w.eval(JS);
  ok('G-8 모듈 두 번 로드 → 같은 API 객체 (멱등) · D.load 래퍼 유지', e8.w.CPL.V143Story === api8 && e8.D.load.__v143story === true);
  ok('G-8 API 표면 완비', ['ensure', 'state', 'status', 'allStatus', 'claim', 'claimCurrent', 'summary', 'summaryLine', 'cardHTML', 'mountCard', 'open', 'close', 'select', 'titles', 'currentTitle'].every(k => typeof api8[k] === 'function'));
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log(`v143 story test — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('ALL PASS');
