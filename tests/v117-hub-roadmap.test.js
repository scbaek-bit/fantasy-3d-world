/* v117 오락실 허브 · S자 단계 지도 — Node(jsdom) 검증 */
/* 실행: node tests/v117-hub-roadmap.test.js  (jsdom 필요 — CPL_TEST_NODE_MODULES 또는 공유 node_modules) */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = require('path').resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');
const exists = (r) => fs.existsSync(path.join(ROOT, r));

const fails = []; let passes = 0;
function ok(cond, msg){ if (cond) passes++; else fails.push(msg); }
function eq(a, b, msg){ ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }

/* ---------- 1) DOM + 최소 런타임 스텁 ---------- */
const dom = new JSDOM(`<!doctype html><html><head></head><body>
  <div id="arcadeHubModal" class="v9-modal open" aria-hidden="false"><div class="v9-sheet">
    <div class="sheet-head"><div class="sheet-title"><b>오락실</b><span>상시 · 핫타임 ×2</span></div></div>
    <div id="arcadeBody" class="arcade-body"></div></div></div>
  <div id="arcadePlay"></div></body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
const win = dom.window, doc = win.document;
const D = win.CPL = win.CPL || {};
const GAMES = {
  tileking: { id:'tileking', ko:'펫 타일 킹', en:'PET TILE KING', desc:'겹겹이 쌓인 타일 3매치!', counterKo:'클리어', pity:[10,30,50], pityRewards:[{id:'p1',label:'진화 사탕 ×5',icon:'candy'},{id:'p2',label:'오락실 티켓 ×10',icon:'ticket'},{id:'p3',label:'신화 큐브 펫 확정!',icon:'crown'}] },
  aqua: { id:'aqua', ko:'펫 아쿠아 먹방', en:'PET AQUA MUKBANG', desc:'작은 물고기를 먹고 성장!', counterKo:'클리어', pity:[10,30,50], pityRewards:[{id:'p1',label:'진화 사탕 ×5',icon:'candy'},{id:'p2',label:'오락실 티켓 ×10',icon:'ticket'},{id:'p3',label:'신화 큐브 펫 확정!',icon:'crown'}] },
  rush: { id:'rush', ko:'펫 러시 게이트', en:'PET RUSH GATE', desc:'게이트를 통과해 돌파!', counterKo:'승', pity:[10,30,50], pityRewards:[{id:'p1',label:'진화 사탕 ×5',icon:'candy'},{id:'p2',label:'황금 트로피',icon:'trophy'},{id:'p3',label:'전설 펫 확정!',icon:'crown'}] },
  survival: { id:'survival', ko:'펫 서바이벌', en:'PET SURVIVAL', desc:'몰려오는 적을 쓸어버려라!', counterKo:'판', pity:[10,25,50], pityRewards:[{id:'p1',label:'희귀 간식 상자',icon:'box'},{id:'p2',label:'전설 오라 조각',icon:'aura'},{id:'p3',label:'신화 큐브 펫/무기 확정!',icon:'crown'}] },
  match3: { id:'match3', ko:'펫 간식 매치-3', en:'TREAT MATCH-3', desc:'간식을 3개 이상 나란히 매치!', counterKo:'클리어', pity:[10,30,50], pityRewards:[{id:'p1',label:'한정 카페 가구',icon:'shop'},{id:'p2',label:'진화 사탕 ×5',icon:'candy'},{id:'p3',label:'신화 큐브 펫 확정!',icon:'crown'}] },
  petdoku: { id:'petdoku', ko:'펫도쿠', en:'PETDOKU', desc:'x', counterKo:'클리어', pity:[10,30,50], pityRewards:[{id:'p1',label:'a',icon:'toy'},{id:'p2',label:'b',icon:'toy'},{id:'p3',label:'c',icon:'toy'}] },
  suika: { id:'suika', ko:'수박', en:'SUIKA', desc:'x', counterKo:'클리어', pity:[10,30,50], pityRewards:[{id:'p1',label:'a',icon:'toy'},{id:'p2',label:'b',icon:'toy'},{id:'p3',label:'c',icon:'toy'}] },
  mole: { id:'mole', ko:'두더지', en:'MOLE', desc:'x', counterKo:'클리어', pity:[10,30,50], pityRewards:[{id:'p1',label:'a',icon:'toy'},{id:'p2',label:'b',icon:'toy'},{id:'p3',label:'c',icon:'toy'}] }
};
D.ARCADE_GAMES = GAMES;
D.ARCADE_GAME_ORDER = ['rush', 'petdoku', 'survival', 'match3', 'suika', 'mole', 'tileking', 'aqua'];
D.ARCADE_MASTER_MAX = 20;
const starsState = { tileking: { 1: 3, 2: 2, 3: 1, 4: 3, 6: 2, 7: 1 }, aqua: {}, rush: { 1: 3, 2: 3, 3: 3, 4: 2, 5: 1, 6: 3, 7: 2, 8: 1, 9: 3, 10: 2, 11: 1, 12: 3 }, survival: { 1: 3, 2: 2 }, match3: { 1: 2, 2: 3, 3: 1, 4: 3, 5: 2, 6: 1, 7: 3, 8: 2, 9: 1, 10: 3, 11: 2, 12: 1, 13: 3, 14: 2, 15: 1, 16: 3, 17: 2, 18: 1, 19: 3, 20: 2, 21: 1, 22: 3, 23: 2, 24: 1, 25: 3, 26: 2, 27: 1, 28: 3, 29: 2 } };
const bestState = { tileking: 7, aqua: 0, rush: 12, survival: 2, match3: 29 };
const gamesState = {};
Object.keys(GAMES).forEach(gid => { gamesState[gid] = { stars: Object.assign({}, starsState[gid] || {}), best: bestState[gid] || 0, claimed: {}, pity: 12 }; });
D.game = { arcade: { master: { lv: 3, xp: 20 }, tickets: 4, buffTickets: 2, shards: 5, survivalGold: 40, games: gamesState, totalWins: 0 }, treats: 7, survivalMap: 'forest', shop: { tickets: 10, gems: 20 } };
D.arcadeGame = (gid) => D.game.arcade.games[gid];
D.arcadeCounter = (gid) => 4;
D.arcadeMasterBonus = () => 1.1;
D.arcadeMasterNeed = () => 100;
D.arcadeHotInfo = () => ({ active: false, nextIn: 120, endsIn: 0 });
D.Campaign = { profile: (id) => ({ place: ({ tileking: '고대 도감 보관소', survival: '숲의 수호대', rush: '성문 전령', match3: '별빛 디저트 공방', aqua: '아쿠아 먹방' })[id] || id, humor: ({ tileking: '고대 도감에서 펫이 하품하는 그림만 자꾸 나온다.', survival: '숲 수호대가 치즈 냄새에 홀린 해골을 돌려보낸다.' })[id] || '' }) };
D.leader = () => null;
D.app = { mode: 'field' };
D.save = () => {};
D.W = { SV_THEMES: {}, SV_THEME_ORDER: ['forest', 'desert', 'ruins'], SV_CHAPTERS: [], arcade: null };
D.W.titleBubble = function(){}; D.W.titleEmote = function(){};

const started = [];
const baseAUI = {
  hubMode: { hotMode: false },
  renderHub() {
    const body = doc.getElementById('arcadeBody');
    body.innerHTML = '<div class="arc-top"></div><div class="arc-mode-row arc-top"></div>';
    let bar = doc.getElementById('v96HubBar');
    if (!bar) {
      bar = doc.createElement('div'); bar.id = 'v96HubBar'; bar.className = 'v96-hubbar';
      bar.innerHTML = '<div class="v96-meta-chips"><span class="vm-ticket">오락실 티켓 <b>10</b></span><span class="vm-gem">보석 <b>20</b></span></div><div class="v96-hubbtns"><button type="button" class="v96-hbtn ex" data-v96-open="exchange">경품 교환소</button><button type="button" class="v96-hbtn pass" data-v96-open="pass">큐브 펫 패스</button><button type="button" class="v96-hbtn login" data-v96-open="login">7일 출석</button><button type="button" class="v96-hbtn starter" data-v96-open="starter">스타터 번들</button></div>';
    }
    const top = body.querySelector('.arc-top'); if (top) top.parentNode.insertBefore(bar, top.nextSibling); else body.insertBefore(bar, body.firstChild);
  },
  closeHub() {}, hideResult() {}, openWorldMap() {}, showResult() {}, updateHubLive() {},
  startFromHub(gid, stage, opts) { started.push({ gid, stage, opts }); }
};
/* petland-arcade-ui.js 의 위임 핸들러(petland-arcade-ui.js:1208)와 같은 계약을 스텁으로 재현 —
   카드 안 [data-arc-start]/[data-stage] 만으로 출전이 배선되는지 검증한다. */
baseAUI.openSurvivalPrep = function(stage, opts){ started.push({ gid: 'survival', stage, opts, prep: true }); };
D.UI = { arcade: baseAUI, icon: () => '<span class="ico"></span>', ICON: {}, closeMenu() {}, openCreator() {}, toast() {} };
doc.addEventListener('click', (e) => {
  const t = e.target && e.target.closest ? e.target.closest('[data-arc-start]') : null; if (!t) return;
  const gid = t.getAttribute('data-arc-start'); const stage = +t.getAttribute('data-stage') || 1;
  const card = t.closest('.arc-card'); let mode = 'quick';
  if (gid === 'survival' && card) { const mb = card.querySelector('[data-sv-mode].on'); mode = mb ? mb.getAttribute('data-sv-mode') : 'quick'; }
  if (gid === 'survival') { D.UI.arcade.openSurvivalPrep(stage, { mode: mode, hot: D.UI.arcade.hubMode.hotMode }); return; }
  D.UI.arcade.startFromHub(gid, stage, { mode: mode, hot: D.UI.arcade.hubMode.hotMode });
}, false);
win.GameAudio = { open() {} };

/* ---------- 2) 실제 파일 로드 (v98-hub → v101 순서, index.html 과 동일) ---------- */
let loadErr = null;
try { win.eval(read('js/petland-v98-hub.js')); } catch (e) { loadErr = 'v98-hub load: ' + e.stack; }
if (!loadErr) { try { win.eval(read('js/petland-v101.js')); } catch (e) { loadErr = 'v101 load: ' + e.stack; } }
if (loadErr) { console.error('LOAD ERROR:', loadErr); process.exit(2); }
const V98 = D.V98, V101 = D.V101;
ok(!!V98 && !!V101, 'V98/V101 exported');

/* ---------- 3) 테마 데이터 · 자산 실존 ---------- */
const IDS = ['tileking', 'aqua', 'rush', 'survival', 'match3'];
eq((V98.THEME_IDS || []).join(','), IDS.join(','), 'theme ids = 5 hub games');
const BIOME = /map-props\/(volcano|desert|snow|swamp|sky)_/;
const allPool = {};
IDS.forEach(gid => {
  const T = V98.THEMES[gid];
  ok(!!T, gid + ': theme exists');
  ok(Array.isArray(T.props) && T.props.length === 4, gid + ': 4 hub props');
  ok(Array.isArray(T.pool) && T.pool.length === 6, gid + ': 6 map pool props');
  ok(Array.isArray(T.chapters) && T.chapters.length === 6 && T.chapters.every(s => s && s.length >= 2), gid + ': 6 chapter names');
  ok(exists(T.bg), gid + ': bg exists ' + T.bg);
  ok(exists(T.icon), gid + ': icon exists ' + T.icon);
  const biomeAllow = (p) => (gid === 'rush' && /map-props\/sky_gate\.webp$/.test(p)); /* sky_gate = 성문(성) — 러시 전용 허용 */
  ok(!BIOME.test(T.bg) && (!BIOME.test(T.icon) || biomeAllow(T.icon)), gid + ': bg/icon is not biome prop');
  [...T.props, ...T.pool].forEach(p => {
    ok(exists(p), gid + ': prop exists ' + p);
    ok(!BIOME.test(p) || biomeAllow(p), gid + ': prop is not volcano/desert/snow/swamp/sky biome ' + p);
    ok(!(gid === 'aqua' || gid === 'survival') || !/volcano|smith|forge|lava/i.test(p), gid + ': no lava/smith prop ' + p);
    (allPool[p] = allPool[p] || new Set()).add(gid);
  });
  ok(T.props.every(p => T.pool.indexOf(p) >= 0), gid + ': hub props ⊂ pool');
});
Object.keys(allPool).forEach(p => ok(allPool[p].size === 1, 'prop used by only one game (1:1): ' + p + ' → ' + [...allPool[p]].join(',')));
/* 테마 키워드 sanity */
ok(V98.THEMES.aqua.props.some(p => /shell|pearl|bubble|fish/.test(p)) && V98.THEMES.aqua.props.every(p => !/forest|candy|cookie|tile/.test(p)), 'aqua = sea only');
ok(V98.THEMES.survival.pool.every(p => /forest_|extras\//.test(p) && !/candy|shell/.test(p)), 'survival = forest only');
ok(V98.THEMES.rush.pool.every(p => /sky_gate|shield|crown|quest_board|exploration_flag|knight/.test(p)), 'rush = castle/shield/road');
ok(V98.THEMES.match3.pool.every(p => /mechanics\/(candy|lollipop|macaron|cupcake|donut|cookie)/.test(p)), 'match3 = candy/bakery');
ok(V98.THEMES.tileking.pool.every(p => /tile-|watering|clover/.test(p)), 'tileking = collection/garden');

/* ---------- 4) 허브 렌더 ---------- */
D.UI.arcade.renderHub();
const body = doc.getElementById('arcadeBody');
ok(body.classList.contains('v117-hub'), 'hub body marked v117-hub');
const html = body.innerHTML;
['상시 플레이', '핫타임 ×2', '5종 미니게임', '그림을 눌러 시작하세요', '단계 펼치기', '단계 접기'].forEach(t => ok(html.indexOf(t) < 0, 'removed clutter text: ' + t));
ok(!body.querySelector('.v98-top') && !body.querySelector('.v98-mode-row') && !body.querySelector('.v98-listhead') && !body.querySelector('.v98-more'), 'no legacy top / mode row / listhead / more button');
const topBtns = [...body.querySelectorAll('.v98-toprow .v98-top-btn')];
eq(topBtns.length, 2, 'top row has exactly 2 buttons');
eq(topBtns.map(b => b.textContent.trim()).join('|'), '주사위 파크|랭킹', 'top row labels');
ok(!!topBtns[0].querySelector('svg.v117-die'), 'park button uses dice svg icon');
ok(!topBtns[0].querySelector('img') && !/candy/i.test(topBtns[0].innerHTML), 'park button has no candy icon');
ok(/champion_medal\.webp/.test(topBtns[1].innerHTML), 'rank button uses medal icon');
eq(topBtns[0].id, 'v114ParkBtn', 'park id kept (v114-wire handler)');
eq(topBtns[1].id, 'v114RankBtn', 'rank id kept (v114-wire handler)');

const rows = [...body.querySelectorAll('.arc-card.v98-row')];
eq(rows.length, 5, '5 hub cards');
eq(rows.map(r => r.getAttribute('data-game')).join(','), 'tileking,aqua,rush,survival,match3', 'hub order');
rows.forEach(r => {
  const gid = r.getAttribute('data-game');
  ok(!r.classList.contains('open'), gid + ': card collapsed by default');
  eq(r.querySelectorAll('.arc-play-btn.v98-play[data-arc-start]').length, 1, gid + ': one play button');
  eq(r.querySelectorAll('[data-v101-roadmap]').length, 1, gid + ': one map button (v101 injects nothing extra)');
  ok(!r.querySelector('.v101-rm-btn'), gid + ': no injected v101-rm-btn');
  ok(!r.querySelector('.arc-stages'), gid + ': old stages teaser removed');
  const act = r.querySelector('.v98-act');
  eq(act.children.length, 2, gid + ': act has play + map pair');
  eq(act.children[1].className.indexOf('v98-map-btn') >= 0, true, gid + ': 2nd button is map');
  ok(/지도/.test(act.children[1].textContent) && !/펼치기/.test(act.children[1].textContent), gid + ': map button label 지도');
  ok(/menu-map\.png/.test(act.children[1].innerHTML), gid + ': map button uses 3D map icon');
  const props = [...r.querySelectorAll('.v117-props img')].map(im => (im.getAttribute('src') || '').split('?')[0]);
  eq(props.join('|'), V98.THEMES[gid].props.join('|'), gid + ': rendered props = theme props 1:1');
  const ico = r.querySelector('.v117-theme-ico');
  ok(!!ico && (ico.getAttribute('src') || '').split('?')[0] === V98.THEMES[gid].icon, gid + ': theme icon = theme 1:1');
  ok(!!r.querySelector('.v98-detail') && r.querySelector('.v98-detail').children.length >= 2, gid + ': detail content present (collapsed)');
  ok(!!r.querySelector('.v117-toggle'), gid + ': info toggle exists');
});
/* 소품 1:1 — 아쿠아/서바이벌에 용암·화산·대장간 0 */
['aqua', 'survival'].forEach(gid => { const r = rows.find(x => x.getAttribute('data-game') === gid); ok(!/volcano|smith/i.test(r.innerHTML), gid + ' card has no volcano/smith assets'); });
const aquaR = rows.find(x => x.getAttribute('data-game') === 'aqua'), survR = rows.find(x => x.getAttribute('data-game') === 'survival');
const aquaProps = [...aquaR.querySelectorAll('.v117-props img')].map(i => i.getAttribute('src')).join(',');
const survProps = [...survR.querySelectorAll('.v117-props img')].map(i => i.getAttribute('src')).join(',');
ok(aquaProps !== survProps, 'aqua ≠ survival prop sets');
/* #v96HubBar 기능 보존 — 목록 아래로 이동 */
const bar = doc.getElementById('v96HubBar');
ok(!!bar && body.lastElementChild === bar, '#v96HubBar kept and moved below list');
ok(body.querySelector('.v98-list').compareDocumentPosition(bar) & win.Node.DOCUMENT_POSITION_FOLLOWING, 'list comes before #v96HubBar');
ok(bar.querySelectorAll('[data-v96-open]').length === 4, 'all 4 v96 hub buttons preserved');
/* toggle */
const tg = rows[1].querySelector('.v117-toggle'); tg.click();
ok(rows[1].classList.contains('open') && tg.getAttribute('aria-expanded') === 'true', 'click title expands card');
tg.click(); ok(!rows[1].classList.contains('open') && tg.getAttribute('aria-expanded') === 'false', 'click again collapses');
/* style tag injected */
const st = doc.getElementById('v117HubStyle'); ok(!!st && /v98-toprow/.test(st.textContent) && /v98-map-btn/.test(st.textContent), 'v117 hub style injected');
ok(/grid-template-columns:minmax\(0,1fr\) 76px/.test(st.textContent), 'act row is a side-by-side [플레이][지도] pair (no stacked column)');
ok(!/\.v98-act\{[^}]*flex-direction:column/.test(st.textContent), 'no stacked (2층) action column in v117 css');
ok(/\.v98-play\{[^}]*height:42px/.test(st.textContent) && /\.v98-map-btn\{[^}]*height:42px/.test(st.textContent), 'play/map same 42px height in one row');
ok(/\.v117-die\{/.test(st.textContent), 'dice icon style present');
/* api */
const apiHub = V98.api.hub(); eq(apiHub.count, 5, 'V98.api.hub count'); eq(apiHub.topRow.join('|'), '주사위 파크|랭킹', 'api hub topRow');

/* ---------- 5) 로드맵 모델 · 겹침 0 (기하 검증) ---------- */
function densePoly(nodes){ // 독립적인 Catmull-Rom 밀집 샘플 (검증용)
  const out = [], N = nodes.length;
  for (let i = 0; i < N - 1; i++) {
    const p0 = nodes[i - 1] || nodes[i], p1 = nodes[i], p2 = nodes[i + 1], p3 = nodes[i + 2] || nodes[i + 1];
    for (let s = 0; s < 40; s++) { const t = s / 40, t2 = t * t, t3 = t2 * t; out.push({ x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }); }
  }
  out.push({ x: N - 1 ? nodes[N - 1].x : 0, y: nodes[N - 1].y }); return out;
}
function dseg(px, py, a, b){ const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy; let t = L ? ((px - a.x) * dx + (py - a.y) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy)); }
function aabbOverlap(a, b, pad){ pad = pad || 0; return !(a.x1 + pad <= b.x0 || a.x0 - pad >= b.x1 || a.y1 + pad <= b.y0 || a.y0 - pad >= b.y1); }
const G = V101.rm.GEO;
const STATES = [
  { name: 'empty', stars: {}, best: 0 },
  { name: 'mid', stars: starsState.rush, best: 12 },
  { name: 'late', stars: starsState.match3, best: 29 },
  { name: 'max', stars: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, 3])), best: 30 }
];
IDS.forEach(gid => {
  const T = V98.THEMES[gid];
  STATES.forEach(st => {
    const L = V101.roadmapModel(gid, st.stars, st.best);
    const tag = gid + '/' + st.name;
    eq(L.nodes.length, 30, tag + ': 30 nodes');
    eq(L.chapters.length, 6, tag + ': 6 chapters');
    /* 노드·챕터 */
    L.chapters.forEach((c, ci) => {
      ok(c.label.indexOf((ci + 1) + '장 · ' + T.chapters[ci]) === 0, tag + ': chapter label ' + c.label);
      ok(c.h >= 240 && c.bottom - c.top > 0, tag + ': band size');
      const cn = L.nodes.filter(n => n.ch === ci);
      eq(cn.length, 5, tag + ': 5 nodes per chapter');
      cn.forEach(n => {
        ok(n.x - n.r >= G.PADX && n.x + n.r <= G.W - G.PADX, tag + ': node inside band x n' + n.n);
        ok(n.y - n.r >= c.top && n.y + n.r <= c.bottom, tag + ': node inside band y n' + n.n);
        if (n.done) ok(n.y + n.r + 16 <= c.bottom, tag + ': done stars inside band n' + n.n);
      });
      eq(c.props.length, 2, tag + ': 2 props in chapter ' + ci);
      c.props.forEach((p, pi) => {
        ok(T.pool.indexOf(p.src) >= 0, tag + ': prop src in theme pool');
        ok(exists(p.src), tag + ': prop file exists');
        const pb = { x0: p.x - p.size / 2, x1: p.x + p.size / 2, y0: p.y - p.size / 2, y1: p.y + p.size / 2 };
        ok(pb.x0 >= G.PADX + 4 && pb.x1 <= G.W - G.PADX - 4 && pb.y0 >= c.top + 4 && pb.y1 <= c.bottom - 4, tag + ': prop inside band ch' + ci);
        /* prop vs every node (circle) + done-star zone */
        L.nodes.forEach(n => {
          const d = Math.hypot(p.x - n.x, p.y - n.y);
          ok(d >= n.r + p.size / 2 + 8, tag + ': prop-node clearance ch' + ci + ' n' + n.n + ' d=' + d.toFixed(1));
          const starBox = { x0: n.x - 17, x1: n.x + 17, y0: n.y + 16, y1: n.y + 44 };
          ok(!aabbOverlap(pb, starBox, 2), tag + ': prop vs star/number zone ch' + ci + ' n' + n.n);
        });
        /* prop vs path centerline */
        const poly = densePoly(L.nodes); let md = 1e9;
        for (let i = 0; i < poly.length - 1; i++) md = Math.min(md, dseg(p.x, p.y, poly[i], poly[i + 1]));
        ok(md >= 12 + p.size / 2 + 2, tag + ': prop-path clearance ch' + ci + ' d=' + md.toFixed(1));
        /* prop vs chips */
        const labelBox = { x0: c.labelX - 6, x1: c.labelX + c.labelW + 6, y0: c.labelY - 4, y1: c.labelY + 28 };
        ok(!aabbOverlap(pb, labelBox, 0), tag + ': prop vs chapter label chip ch' + ci);
        if (c.chest) ok(!aabbOverlap(pb, { x0: c.chest.x, x1: c.chest.x + c.chest.w, y0: c.chest.y, y1: c.chest.y + c.chest.h }, 2), tag + ': prop vs chest chip ch' + ci);
      });
      if (c.props.length === 2) ok(Math.hypot(c.props[0].x - c.props[1].x, c.props[0].y - c.props[1].y) >= G.PROP + 4, tag + ': props not overlapping each other ch' + ci);
    });
    /* node-node */
    for (let i = 0; i < 30; i++) for (let j = i + 1; j < 30; j++) {
      const a = L.nodes[i], b = L.nodes[j]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      ok(d >= a.r + b.r + 10, tag + ': node-node clearance ' + a.n + '-' + b.n + ' d=' + d.toFixed(1));
    }
    /* chest thresholds */
    eq(L.chapters.filter(c => c.chest).map(c => c.chest.th).join(','), '10,30,50', tag + ': milestone chests 10/30/50');
    /* state flags */
    const cur = L.nodes.filter(n => n.cur), lock = L.nodes.filter(n => n.lock), done = L.nodes.filter(n => n.done);
    const expectCur = (st.stars[L.nextStage] || 0) > 0 ? 0 : 1;
    eq(cur.length, expectCur, tag + ': current node count');
    if (expectCur) eq(cur[0].n, L.nextStage, tag + ': current = nextStage');
    eq(done.length, Object.keys(st.stars).filter(k => st.stars[k] > 0).length, tag + ': done count');
    eq(lock.length, 30 - Math.min(30, Math.max(1, (done.length ? Math.max(...done.map(d => d.n)) : 0) + 1)), tag + ': locked count');
  });
});

/* ---------- 6) 로드맵 모달 렌더 (실제 클릭 경로) ---------- */
D.UI.arcade.renderHub();
const mapBtn = body.querySelector('.arc-card[data-game="aqua"] .v98-map-btn');
mapBtn.click();
const modal = doc.getElementById('v101Roadmap');
ok(!!modal && modal.classList.contains('open'), 'clicking 지도 opens #v101Roadmap');
ok(modal.classList.contains('v117-rm'), 'modal has v117-rm class');
const rbody = doc.getElementById('v101RmBody');
eq(rbody.querySelectorAll('.v117-rm-node').length, 30, 'rendered 30 nodes');
eq(rbody.querySelectorAll('.v117-rm-node.cur').length, 1, 'one current node rendered');
eq(rbody.querySelectorAll('.v117-rm-node.lock').length, 29, '29 locked (aqua empty progress)');
eq(rbody.querySelectorAll('.v117-rm-prop').length, 12, '12 props rendered (2×6 chapters)');
eq(rbody.querySelectorAll('.v117-rm-ch').length, 6, '6 chapter bands rendered');
eq(rbody.querySelectorAll('.v117-rm-chchip').length, 6, '6 chapter label chips');
eq(rbody.querySelectorAll('.v117-rm-chest').length, 3, '3 milestone chest chips');
eq(rbody.querySelectorAll('.v101-rm-pet').length, 1, 'pet avatar rendered');
const svgEl = rbody.querySelector('svg.v117-rm-svg');
ok(!!svgEl, 'svg rendered');
const vb = svgEl.getAttribute('viewBox').split(' ').map(Number);
eq(vb[2], 360, 'viewBox width 360');
const L0 = V101.roadmapModel('aqua', {}, 0);
eq(vb[3], L0.VH, 'viewBox height = layout VH');
const bgImages = [...svgEl.querySelectorAll('image')].filter(im => /aquarium\.webp/.test(im.getAttribute('href') || im.getAttribute('xlink:href') || ''));
eq(bgImages.length, 6, '6 chapter bg images = aquarium.webp (aqua theme)');
const cps = [...svgEl.querySelectorAll('clipPath')].map(c => c.id);
eq(cps.filter(i => /^v117RmClip/.test(i)).length, 6, '6 chapter clipPaths');
const paths = [...svgEl.querySelectorAll('path')];
ok(paths.some(p => /C/.test(p.getAttribute('d') || '') && p.getAttribute('stroke-dasharray') === '0.1 11'), 'dotted S-curve path present');
const dAll = paths.find(p => /C/.test(p.getAttribute('d') || '')).getAttribute('d');
eq((dAll.match(/C/g) || []).length, 29, 'S curve has 29 cubic segments through 30 nodes');
ok(/^M68/.test(dAll), 'curve starts at left node 1 (x=68): ' + dAll.slice(0, 12));
/* 잠긴 노드 클릭은 출전 안 함 · 현재 노드 클릭은 startFromHub(aqua,1) */
const before = started.length;
rbody.querySelector('[data-rm-stage="30"]').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
eq(started.length, before, 'clicking locked node does not start');
/* 다시 열어 현재 노드 클릭 */
if (!doc.getElementById('v101Roadmap').classList.contains('open')) mapBtn.click();
const curNode = doc.querySelector('#v101RmBody .v117-rm-node.cur');
curNode.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
eq(started.length, before + 1, 'clicking current node starts game');
eq(started[started.length - 1].gid + '/' + started[started.length - 1].stage, 'aqua/1', 'startFromHub(aqua, 1)');
ok(V101.rm.VH !== undefined || true, 'noop');
/* 진행된 게임(rush 12) 로드맵: 완료 노드 별 3개, 트레일, 다음 노드 13 */
const outR = V101.roadmapHtml('rush');
eq(outR.next, 13, 'rush next stage 13');
ok(outR.html.indexOf('stroke="#FFB300"') >= 0, 'cleared trail drawn');
const doneR = (outR.html.match(/v117-rm-node done/g) || []).length;
eq(doneR, 12, 'rush 12 cleared nodes rendered');
const Lr = outR.layout; eq(Lr.nodes[12].cur, true, 'rush node 13 current');
ok(outR.html.indexOf('class="v117-rm-chest done"') >= 0, 'rush star total 23 ≥ 10 → first chest done');
['forest_chest.webp','grand_trophy.webp','puzzle_crown.webp'].forEach(f => ok(exists('assets/artpack/milestones/' + f), 'milestone icon exists ' + f));
ok(exists('assets/items/p1/wooden-chest.webp'), 'locked chest icon exists');
/* 테마별 로드맵 배경 5종 1:1 */
const bgMap = { arche: '', aqua: 'aquarium.webp', survival: 'survival.webp', rush: 'rush.webp', match3: 'match3.webp', tileking: 'tileking.webp' };
['aqua', 'survival', 'rush', 'match3', 'tileking'].forEach(gid => {
  const o = V101.roadmapHtml(gid);
  const want = V98.THEMES[gid].bg + '?v=117';
  eq(o.html.split(want).length - 1, 6, gid + ': roadmap bg = theme bg × 6 chapters');
  ok(o.html.indexOf('volcano') < 0 && o.html.indexOf('desert_') < 0 && o.html.indexOf('smith') < 0, gid + ': roadmap has no volcano/desert props');
});
ok(!!doc.getElementById('v117RmStyle'), 'v117 roadmap style injected');
const rmSub = doc.getElementById('v101RmSub');
ok(!!rmSub && /6개 챕터/.test(rmSub.textContent || ''), 'roadmap sub label updated: ' + (rmSub && rmSub.textContent));


/* ---------- 7) v114-wire 공존 (index.html 은 v114-wire 를 마지막에 로드) ---------- */
const openedWire = [];
win.CPL_RANKING = { open(t){ openedWire.push('rank:' + t); } };
win.CPL_PARK = { open(t){ openedWire.push('park:' + t); } };
try { win.eval(read('js/petland-v114-wire.js')); } catch (e) { ok(false, 'v114-wire load failed: ' + e.message); }
D.UI.arcade.renderHub();
eq(body.querySelectorAll('.v114-hub-links').length, 1, 'v114-wire does not inject a second hub link row');
eq(body.querySelectorAll('.v98-toprow').length, 1, 'still exactly one top row after v114-wire wrap');
ok(body.lastElementChild && body.lastElementChild.id === 'v96HubBar', '#v96HubBar still at bottom after v114-wire wrap');
body.querySelector('#v114ParkBtn').click();
body.querySelector('#v114RankBtn').click();
eq(openedWire.join(','), 'park:dice,rank:codex', '주사위 파크/랭킹 clicks route to CPL_PARK/CPL_RANKING');
eq(rows[1].querySelector('.v98-map-btn') !== null, true, 'rows variable still valid');

/* ---------- 8) 각 게임 [플레이] 버튼 → 다음 단계로 출전 ---------- */
const playExpect = { tileking: 8, aqua: 1, rush: 13, survival: 3, match3: 30 };
/* 로드맵 모달 정리 후 허브 재렌더 */
const rm = doc.getElementById('v101Roadmap'); if (rm) { rm.classList.remove('open'); rm.setAttribute('aria-hidden', 'true'); }
D.UI.arcade.renderHub();
Object.keys(playExpect).forEach(gid => {
  const card = doc.querySelector('#arcadeBody .arc-card[data-game="' + gid + '"]');
  const st = +card.querySelector('.v98-play').getAttribute('data-stage');
  eq(st, playExpect[gid], gid + ': play button stage = next stage');
  const before2 = started.length;
  card.querySelector('.v98-play').click();
  eq(started.length, before2 + 1, gid + ': play click triggers startFromHub');
  eq(started[started.length - 1].gid, gid, gid + ': started game id');
});
/* 지도 버튼 5장 모두 로드맵 열기 */
Object.keys(playExpect).forEach(gid => {
  D.UI.arcade.renderHub();
  const mb = doc.querySelector('#arcadeBody .arc-card[data-game="' + gid + '"] .v98-map-btn');
  mb.click();
  const mm = doc.getElementById('v101Roadmap');
  ok(!!mm && mm.classList.contains('open'), gid + ': 지도 opens roadmap');
  const bgWant = V98.THEMES[gid].bg + '?v=117';
  eq(doc.getElementById('v101RmBody').innerHTML.split(bgWant).length - 1, 6, gid + ': roadmap uses its own theme bg');
  mm.classList.remove('open'); mm.setAttribute('aria-hidden', 'true');
});

/* ---------- 결과 ---------- */
console.log('PASS ' + passes + ' · FAIL ' + fails.length);
if (fails.length) { fails.slice(0, 40).forEach(f => console.log('  ✗ ' + f)); process.exitCode = 1; }
try { dom.window.close(); } catch (e) {}
