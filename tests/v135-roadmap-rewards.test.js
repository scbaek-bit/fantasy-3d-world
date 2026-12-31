/* v135(#43832·#62597·#62618) 미니게임 단계 지도 보상 안내 — Node(jsdom) 검증
   실행: node tests/v135-roadmap-rewards.test.js (jsdom 필요 — CPL_TEST_NODE_MODULES 또는 공유 node_modules) */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');
const exists = (r) => fs.existsSync(path.join(ROOT, r));

const fails = []; let passes = 0;
function ok(cond, msg){ if (cond) passes++; else fails.push(msg); }
function eq(a, b, msg){ ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }

const dom = new JSDOM(`<!doctype html><html><head></head><body>
  <div id="arcadeHubModal" class="v9-modal"><div class="v9-sheet"><div id="arcadeBody" class="arcade-body"></div></div></div>
  <div id="arcadePlay"></div></body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
const win = dom.window, doc = win.document;
const D = win.CPL = win.CPL || {};

/* 실제 petland-data.js / v96-core / v106-games 의 pityRewards 그대로 (허브 5게임) */
const GAMES = {
  tileking: { id: 'tileking', ko: '펫 타일 킹', counterKo: '클리어', counterKey: 'clears', pity: [10, 30, 50],
    pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 큐브 펫 확정!', icon: 'crown' }] },
  aqua: { id: 'aqua', ko: '펫 아쿠아 먹방', counterKo: '클리어', counterKey: 'clears', pity: [10, 30, 50],
    pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' }, { id: 'p3', label: '신화 큐브 펫 확정!', icon: 'crown' }] },
  rush: { id: 'rush', ko: '펫 러시 게이트', counterKo: '승', counterKey: 'wins', pity: [10, 30, 50],
    pityRewards: [{ id: 'p1', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p2', label: '황금 트로피', icon: 'trophy' }, { id: 'p3', label: '전설 펫 확정!', icon: 'crown' }] },
  survival: { id: 'survival', ko: '펫 서바이벌', counterKo: '판', counterKey: 'plays', pity: [10, 25, 50],
    pityRewards: [{ id: 'p1', label: '희귀 간식 상자', icon: 'box' }, { id: 'p2', label: '전설 오라 조각', icon: 'aura' }, { id: 'p3', label: '신화 큐브 펫/무기 확정!', icon: 'crown' }] },
  match3: { id: 'match3', ko: '펫 간식 매치-3', counterKo: '클리어', counterKey: 'clears', pity: [10, 30, 50],
    pityRewards: [{ id: 'p1', label: '한정 카페 가구 「펫 디저트 진열대」', icon: 'shop' }, { id: 'p2', label: '진화 사탕 ×5', icon: 'candy' }, { id: 'p3', label: '신화 큐브 펫 확정!', icon: 'crown' }] }
};
D.ARCADE_GAMES = GAMES;
D.ARCADE_GAME_ORDER = ['tileking', 'aqua', 'rush', 'survival', 'match3'];
D.ARCADE_MASTER_MAX = 20;
const gamesState = {};
Object.keys(GAMES).forEach(gid => { gamesState[gid] = { stars: {}, best: 0, claimed: {}, pity: 0, clears: 0, wins: 0, plays: 0 }; });
D.game = { arcade: { master: { lv: 1, xp: 0 }, shop: { tickets: 0, gems: 0 }, games: gamesState }, treats: 0, furniture: {}, hero: { cls: 'knight' } };
D.arcadeCounter = (gid) => { const g = gamesState[gid], d = GAMES[gid]; return g[d.counterKey] || 0; };
D.save = () => {};
D.app = { mode: 'field' };
D.W = { SV_THEMES: {}, SV_THEME_ORDER: [], arcade: null };

/* 실제 정산 코드 대역: 승리 결과 객체를 돌려주고, 천장 보상 지급은 grantPity 를 호출한 것처럼 기록 */
const grantCalls = [];
const baseResult = (gameId, res) => {
  const ag = gamesState[gameId]; const st = +((res && res.stars) || 0);
  if (res && res.win && st > 0) { res.stage = res.stage || 1; if (st > (ag.stars[res.stage] || 0)) ag.stars[res.stage] = st; } /* 실제 D.arcadeResult: 승리 시 ag.stars[stage] 갱신 */
  return { gameId: gameId, win: !!(res && res.win), stage: res && res.stage, stars: st, grants: [], pity: { claimed: Object.assign({}, ag.claimed), next: null } };
};
D.arcadeResult = function(gameId, res){ return baseResult(gameId, res); };
D.grantPity = function(gameId, idx, reward){ grantCalls.push([gameId, idx, reward.id]); if (reward.id === 'p1') D.game.treats += 5; return { id: reward.id, label: reward.label, extra: [] }; };

const AUI = { renderHub() {}, closeHub() {}, hideResult() {}, openWorldMap() {}, startFromHub() {}, showResult() {}, updateHubLive() {}, hubMode: { hotMode: false } };
D.UI = { arcade: AUI, icon: () => '<span class="ico"></span>', ICON: {}, closeMenu() {}, openCreator() {}, toast() {} };
win.GameAudio = { open() {} };

let loadErr = null;
try { win.eval(read('js/petland-v101.js')); } catch (e) { loadErr = 'v101 load: ' + e.stack; }
if (loadErr) { console.error('LOAD ERROR:', loadErr); process.exit(2); }
const V101 = D.V101, RMV = V101.rm;
ok(!!V101 && !!RMV, 'V101/V101.rm exported');

/* ---------- 1) 클리어 보상 1줄 — 실제 코드 수치 ---------- */
{
  const fresh1 = { tileking: '코인 41+', aqua: '코인 36+', rush: '코인 35+', survival: '코인 65+', match3: '코인 48+' };
  Object.keys(fresh1).forEach(gid => {
    const out = V101.roadmapHtml(gid);
    ok(out.html.indexOf('v135-rm-rw') >= 0, gid + ': clear reward line rendered');
    ok(out.html.indexOf('클리어 보상') >= 0, gid + ': label 클리어 보상');
    ok(out.html.indexOf(fresh1[gid]) >= 0, gid + ': stage 1 min coin ' + fresh1[gid]);
    ok(out.html.indexOf('티켓 2~4') >= 0, gid + ': ticket 1+★ (2~4)');
    ok(/assets\/icons\/chibi\/128\/coin\.png\?v=151/.test(out.html), gid + ': chibi coin icon');
    ok(/assets\/icons\/chibi\/128\/arcade_ticket\.png\?v=151/.test(out.html), gid + ': chibi arcade_ticket icon');
    ok(exists('assets/icons/chibi/128/coin.png') && exists('assets/icons/chibi/128/arcade_ticket.png'), gid + ': icons exist on disk');
    /* 보상 줄은 플레이 버튼보다 위 */
    const foot = out.html.slice(out.html.indexOf('v101-rm-foot'));
    ok(foot.indexOf('v135-rm-rw') >= 0 && foot.indexOf('v135-rm-rw') < foot.indexOf('v101-rm-play'), gid + ': reward line sits directly above the play button');
  });
  ok(V101.roadmapHtml('tileking').html.indexOf('사탕 1~4') >= 0, 'tileking: candy 1~4 (★1=1 · ★2=2 · ★3=4)');
  ok(/evo_candy\.png\?v=151/.test(V101.roadmapHtml('aqua').html), 'aqua: chibi evo_candy icon');
  ok(V101.roadmapHtml('rush').html.indexOf('버프티켓 +1') >= 0, 'rush: 3★ buff ticket +1');
  ok(V101.roadmapHtml('survival').html.indexOf('희귀 펫') >= 0, 'survival: rare pet guaranteed');
  ok(V101.roadmapHtml('match3').html.indexOf('사탕 1~4') >= 0, 'match3: candy 1~4');
  /* 스테이지별 실제 가산 */
  gamesState.tileking.stars = { 1: 3, 2: 2, 3: 1, 4: 3 }; gamesState.tileking.best = 4;
  ok(V101.roadmapHtml('tileking').html.indexOf('티켓 17~19') >= 0, 'tileking stage 5 first clear: ticket 2~4 +15 = 17~19');
  ok(V101.roadmapHtml('tileking').html.indexOf('코인 138+') >= 0, 'tileking stage 5: coin ×2 chapter bonus = 138+');
  gamesState.tileking.stars = {}; gamesState.tileking.best = 9;
  for (let i = 1; i <= 9; i++) gamesState.tileking.stars[i] = 3;
  ok(V101.roadmapHtml('tileking').html.indexOf('사탕 3~6') >= 0, 'tileking stage 10: candy +2 bonus (3~6)');
  gamesState.tileking.stars = {}; gamesState.tileking.best = 0;
  gamesState.match3.stars = { 1: 3, 2: 3, 3: 3, 4: 3 }; gamesState.match3.best = 4;
  const m3s5 = V101.roadmapHtml('match3').html;
  ok(m3s5.indexOf('한정 가구') >= 0 && m3s5.indexOf('v135-rm-chip-shop lead') >= 0, 'match3 stage 5 first clear: limited furniture lead chip');
  ok(m3s5.indexOf('코인 80+') >= 0, 'match3 stage 5: coin 80+ (30+8n+10)');
  gamesState.match3.stars = {}; gamesState.match3.best = 0;
}

/* ---------- 2) 누적 보상 띠 (10/30/50 클리어·승·판) ---------- */
{
  const a = V101.roadmapHtml('aqua').html;
  ok(a.indexOf('v135-rm-pity') >= 0 && a.indexOf('누적 보상') >= 0, 'aqua: pity strip rendered');
  ok(a.indexOf('10클리어 · 진화 사탕 ×5') >= 0, 'aqua: next milestone 10클리어 · 진화 사탕 ×5');
  ok(a.indexOf('10클리어 남음') >= 0, 'aqua: remaining count 10클리어 남음');
  gamesState.aqua.clears = 3;
  const a3 = V101.roadmapHtml('aqua').html;
  ok(a3.indexOf('7클리어 남음') >= 0, 'aqua clears 3: 7클리어 남음');
  gamesState.aqua.clears = 10; gamesState.aqua.claimed = { p1: true };
  const a10 = V101.roadmapHtml('aqua').html;
  ok(a10.indexOf('30클리어 · 오락실 티켓 ×10') >= 0 && a10.indexOf('20클리어 남음') >= 0, 'aqua clears 10 claimed p1: next 30클리어 · 오락실 티켓 ×10 · 20클리어 남음');
  gamesState.aqua.clears = 0; gamesState.aqua.claimed = {};
  ok(V101.roadmapHtml('rush').html.indexOf('10승 · 진화 사탕 ×5') >= 0 && V101.roadmapHtml('rush').html.indexOf('10승 남음') >= 0, 'rush: 승 counter wording');
  ok(V101.roadmapHtml('survival').html.indexOf('10판 · 희귀 간식 상자') >= 0 && V101.roadmapHtml('survival').html.indexOf('10판 남음') >= 0, 'survival: 판 counter wording');
  gamesState.survival.plays = 10; gamesState.survival.claimed = { p1: true };
  ok(V101.roadmapHtml('survival').html.indexOf('25판 · 전설 오라 조각') >= 0 && V101.roadmapHtml('survival').html.indexOf('15판 남음') >= 0, 'survival: 2nd milestone 25판 (its real pity threshold)');
  gamesState.survival.plays = 0; gamesState.survival.claimed = {};
  ok(V101.roadmapHtml('match3').html.indexOf('10클리어 · 한정 카페 가구') >= 0, 'match3: long label shortened (한정 카페 가구)');
  Object.keys(GAMES).forEach(gid => { GAMES[gid].pity.forEach((th, i) => { gamesState[gid].claimed[GAMES[gid].pityRewards[i].id] = true; }); });
  ok(V101.roadmapHtml('aqua').html.indexOf('누적 10·30·50클리어 보상 모두 획득!') >= 0, 'all claimed: done strip');
  gamesState.aqua.claimed = {};
  Object.keys(gamesState).forEach(g => gamesState[g].claimed = {});
}

/* ---------- 3) 별 상자 배지 + 보상 미리보기 팝업 ---------- */
{
  const out = V101.roadmapHtml('aqua');
  eq((out.html.match(/data-rm-chest="/g) || []).length, 3, '3 tappable chest badges (data-rm-chest)');
  ok(out.html.indexOf('data-rm-chest="10"') >= 0 && out.html.indexOf('data-rm-chest="30"') >= 0 && out.html.indexOf('data-rm-chest="50"') >= 0, 'chest data attrs 10/30/50');
  ok(out.html.indexOf('aria-label="10 별 상자 보상 보기"') >= 0, 'chest aria-label');
  V101.openRoadmap('aqua');
  const modal = doc.getElementById('v101Roadmap');
  ok(!!modal && modal.classList.contains('open'), 'openRoadmap opens modal');
  const pop = doc.getElementById('v135RmChestPop');
  ok(!!pop && !pop.classList.contains('on'), 'chest popup exists, closed by default');
  const chest10 = doc.querySelector('#v101RmBody [data-rm-chest="10"]');
  chest10.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(pop.classList.contains('on') && pop.getAttribute('aria-hidden') === 'false', 'click 10 별 chest opens popup');
  const txt = pop.textContent.replace(/\s+/g, ' ');
  ok(txt.indexOf('10 별 상자') >= 0 && txt.indexOf('진화 사탕 ×5') >= 0, 'popup shows actual reward 진화 사탕 ×5');
  ok(txt.indexOf('30 별 상자') >= 0 && txt.indexOf('오락실 티켓 ×10') >= 0, 'popup lists 30 별 상자 · 오락실 티켓 ×10');
  ok(txt.indexOf('50 별 상자') >= 0 && txt.indexOf('신화 큐브 펫 확정!') >= 0, 'popup lists 50 별 상자 · 신화 큐브 펫 확정!');
  eq(pop.querySelectorAll('.v135-rm-cpop-row').length, 3, 'popup has 3 milestone rows');
  ok(txt.indexOf('10개 남음') >= 0 && txt.indexOf('30개 남음') >= 0 && txt.indexOf('50개 남음') >= 0, 'popup shows remaining stars');
  ok(txt.indexOf('누적 10·30·50클리어 보상과 같은 보상') >= 0, 'popup note explains same reward as cumulative milestone');
  ok(pop.querySelector('.v135-rm-cpop-row.sel').getAttribute('data-th') === '10', 'tapped chest row highlighted');
  /* 닫기 2경로 */
  pop.querySelector('.v135-rm-cpop-ok').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(!pop.classList.contains('on'), '확인 closes popup');
  doc.querySelector('#v101RmBody [data-rm-chest="30"]').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(pop.classList.contains('on') && pop.querySelector('.v135-rm-cpop-row.sel').getAttribute('data-th') === '30', 'clicking 30 별 chest highlights 30 row');
  ok(pop.textContent.indexOf('30개 남음') >= 0, '30 별 row shows 30개 남음 when 0 stars');
  gamesState.aqua.stars = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 };   /* 15 별 */
  V101.openRoadmap('aqua');
  doc.querySelector('#v101RmBody [data-rm-chest="30"]').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(pop.textContent.indexOf('15개 남음') >= 0, '30 별 row shows 15개 남음 when 15 stars');
  gamesState.aqua.stars = {};
  pop.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(!pop.classList.contains('on'), 'backdrop click closes popup');
  /* 다른 게임(rush) 보상은 그 게임 실제 pityRewards */
  V101.openRoadmap('rush');
  doc.querySelector('#v101RmBody [data-rm-chest="10"]').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  const rt = pop.textContent;
  ok(rt.indexOf('황금 트로피') >= 0 && rt.indexOf('전설 펫 확정!') >= 0, 'rush popup shows rush pityRewards (황금 트로피 · 전설 펫 확정!)');
  pop.querySelector('.v135-rm-cpop-x').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(!pop.classList.contains('on'), 'X closes popup');
}

/* ---------- 4) 별 상자 실지급 훅 — 별 10/30/50 도달 시 1회만 ---------- */
{
  ok(typeof D.arcadeResult === 'function' && D.arcadeResult.__v135StarChest === true, 'D.arcadeResult wrapped for star chest grant');
  const ag = gamesState.aqua; ag.stars = { 1: 3, 2: 3, 3: 3 }; ag.claimed = {}; ag.clears = 3; ag.pity = 3;
  eq(RMV.starTotal(ag.stars), 9, 'star total 9');
  grantCalls.length = 0;
  let out = D.arcadeResult('aqua', { win: true, stage: 4, stars: 1 });  // 10 별 도달
  eq(grantCalls.length, 1, '10 별 도달: star chest granted once');
  eq(grantCalls[0].join('/'), 'aqua/0/p1', 'granted aqua pityRewards[0] (진화 사탕 ×5) via D.grantPity');
  ok(out.grants.some(g => g && g.label === '진화 사탕 ×5'), 'result grants include 진화 사탕 ×5 chip');
  ok(ag.claimed.p1 === true, 'ag.claimed.p1 marked');
  ok(out.pity.claimed.p1 === true, 'out.pity.claimed synced');
  out = D.arcadeResult('aqua', { win: true, stage: 5, stars: 3 });  // 13 별 — 중복 없음
  eq(grantCalls.length, 1, 'no duplicate grant below 30 별');
  ok(!out.grants.some(g => g && g.label === '진화 사탕 ×5'), 'second result has no duplicate candy chip');
  ag.stars = { 1: 3, 2: 3, 3: 3, 4: 1, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3 }; // 10+21=31 별
  eq(RMV.starTotal(ag.stars), 31, 'star total 31');
  out = D.arcadeResult('aqua', { win: true, stage: 12, stars: 2 });
  eq(grantCalls.length, 2, '30 별 도달: second chest granted once');
  eq(grantCalls[1].join('/'), 'aqua/1/p2', 'granted aqua pityRewards[1] (오락실 티켓 ×10)');
  /* 천장(10클리어)이 먼저 받은 경우 — 별 10개를 넘겨도 중복 지급 없음 */
  const r = gamesState.rush; r.stars = { 1: 3, 2: 3, 3: 3, 4: 1 }; r.claimed = { p1: true };
  grantCalls.length = 0;
  out = D.arcadeResult('rush', { win: true, stage: 5, stars: 2 });
  eq(grantCalls.length, 0, 'already claimed by cumulative milestone → no double grant');
  /* 실패(win:false)는 별이 늘지 않으므로 지급 안 함 */
  const t = gamesState.tileking; t.stars = { 1: 3, 2: 3, 3: 3, 4: 1 }; t.claimed = {};
  grantCalls.length = 0;
  out = D.arcadeResult('tileking', { win: false, stage: 5, stars: 0 });
  eq(grantCalls.length, 0, 'lose result does not grant star chest');
  out = D.arcadeResult('tileking', { win: true, stage: 5, stars: 3 });
  eq(grantCalls.length, 1, 'win grants tileking 10 별 chest once');
  /* 팝업 상태: 지급 후 10 별 상자 획득! */
  V101.openRoadmap('tileking');
  doc.querySelector('#v101RmBody [data-rm-chest="10"]').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  const pt = doc.getElementById('v135RmChestPop').textContent;
  ok(pt.indexOf('획득 완료!') >= 0 && pt.indexOf('획득!') >= 0, 'popup shows 획득 state after grant');
  ok(/artpack\/milestones\/(forest_chest|grand_trophy|puzzle_crown)\.webp/.test(doc.getElementById('v135RmChestPop').innerHTML), 'opened chest uses milestone art');
}

/* ---------- 5) CSS 계약 ---------- */
{
  const st = doc.getElementById('v117RmStyle');
  ok(!!st, 'v117 roadmap style injected');
  const css = st.textContent;
  ok(/\.v135-rm-chip\{[^}]*padding:5px 10px!important/.test(css), 'chip padding 5px 10px');
  ok(/\.v135-rm-chip\{[^}]*line-height:1\.3!important/.test(css), 'chip line-height 1.3');
  ok(/\.v135-rm-chip\{[^}]*word-break:keep-all!important/.test(css), 'chip word-break keep-all');
  ok(/\.v135-rm-cpop\.on\{[^}]*display:flex!important/.test(css), 'chest popup open state css');
  ok(/\.v117-rm-chest\{[^}]*cursor:pointer!important/.test(css), 'chest tap cursor css');
  ok(/@media \(max-width:370px\)\{[^\n]*\.v135-rm-rw/.test(css), 'narrow width tight typography media query');
}

console.log('PASS ' + passes + ' · FAIL ' + fails.length);
if (fails.length) { fails.slice(0, 40).forEach(f => console.log('  ✗ ' + f)); process.exitCode = 1; }
try { dom.window.close(); } catch (e) {}
