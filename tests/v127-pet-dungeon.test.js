/* v127 병렬 2 — 펫 상태 동행 N/M · 스탯 델타(+N/-N) · 던전 보상/층 전환 회귀 (Node + jsdom)
   실행: node tests/v127-pet-dungeon.test.js
   (jsdom 필요 — CPL_TEST_NODE_MODULES 또는 /workspace/.tools/test/node_modules) */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');

const fails = []; let passes = 0;
function ok(cond, msg){ if (cond) passes++; else fails.push(msg); }
function eq(a, b, msg){ ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }

/* ---------- 0) 공통 jsdom + 펫 데이터 스텁 ---------- */
const dom = new JSDOM(`<!doctype html><html><head></head><body>
  <div id="petStatusModal" class="v9-modal" aria-hidden="true"><div class="v9-sheet glass narrow">
    <div class="sheet-head"><button type="button" class="v9-back" id="petStatusClose">← 닫기</button>
      <div class="sheet-title"><b>펫 상태 · 이름 변경</b><span id="petStatusSub"></span></div><span class="sheet-band"></span></div>
    <div id="petStatusBody" class="pet-status-body"></div>
  </div></div>
  <div id="toastLayer"></div>
</body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
const win = dom.window, doc = win.document;
const D = win.CPL = win.CPL || {};
D.W = { portrait: (k) => 'assets/p/' + k + '.png', spawnPartyPets() {} };
/* petland-dungeon.js 최상위 행렬 헬퍼 3개만 스텁 (씬 빌드는 호출하지 않음) */
function FakeM(){ this.compose = function(){ return this; }; this.makeScale = function(){ return this; }; }
function FakeV(){ this.set = function(){ return this; }; }
win.THREE = { Matrix4: FakeM, Vector3: FakeV, Quaternion: function(){ this.identity = function(){ return this; }; } };
D.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
D.PETS = {
  dog: { key: 'dog', ko: '개', rarity: 'common', elem: 'leaf', role: '탱커' },
  cat: { key: 'cat', ko: '고양이', rarity: 'rare', elem: 'fire', role: '딜러' },
  fox: { key: 'fox', ko: '여우', rarity: 'uncommon', elem: 'gold', role: '딜러' },
  bee: { key: 'bee', ko: '벌', rarity: 'common', elem: 'gold', role: '딜러' }
};
D.RARITY = { common: { ko: '일반', color: '#888', rank: 1 }, uncommon: { ko: '고급', color: '#3a3', rank: 2 }, rare: { ko: '희귀', color: '#36f', rank: 3 } };
D.AURA = { none: { ko: '오라 없음', tier: 0, hex: '#999', hp: 0, atk: 0 } };
D.ELEM = { leaf: { ko: '풀', hex: '#3a3' }, fire: { ko: '불', hex: '#f33' }, gold: { ko: '금', hex: '#f90' } };
D.game = {
  party: [1, 2],
  captured: [
    { uid: 1, key: 'dog', lvl: 2, aura: 'none', xp: 5 },
    { uid: 2, key: 'cat', lvl: 5, aura: 'none', xp: 3 },
    { uid: 3, key: 'fox', lvl: 1, aura: 'none', xp: 0 },
    { uid: 4, key: 'bee', lvl: 1, aura: 'none', xp: 0 }
  ],
  treats: 4, evoGold: 0, coins: 10, settings: { vibration: false }
};
D.petByUid = (u) => D.game.captured.find(c => c.uid === u) || null;
D.leader = () => D.petByUid(D.game.party[0]) || D.game.captured[0] || null;
D.petName = (e) => e.name || D.PETS[e.key].ko;
D.petAtk = (e) => 10 + (e.lvl || 1);                 /* dog 12 · cat 15 · fox/bee 11 */
D.petMaxHp = (e) => 100 + (e.lvl || 1) * 10;        /* dog 120 · cat 150 */
D.petSpeed = (e) => e.key === 'cat' ? 1.1 : e.key === 'fox' ? 1.16 : 1; /* dog 1.00 · cat 1.10 · fox 1.16 */
D.petTierOf = (lv) => lv >= 8 ? 3 : lv >= 5 ? 2 : lv >= 3 ? 1 : 0;
D.xpNeed = (lv) => 30 + (lv - 1) * 22;
D.signatureOf = (e) => ({ name: '불꽃 돌진', unlocked: (e.lvl || 1) >= 5, mult: 1.7 });
D.setLeader = (uid) => { D.game.party = [uid].concat(D.game.party.filter(x => x !== uid)).slice(0, 3); return true; };
D.toggleParty = (uid) => {
  const p = D.game.party;
  if (p.includes(uid)) { if (p.length <= 1) return false; D.game.party = p.filter(x => x !== uid); }
  else { if (p.length >= 3) return false; D.game.party.push(uid); }
  return true;
};
D.save = () => {}; D.useTreat = () => ({ ok: false }); D.renamePet = (u, n) => ({ name: n }); D.advanceStory = () => {};
D.app = { mode: 'field' };

/* petland-ui.js 로드 (index.html 순서상 v92보다 먼저) */
win.eval(read('js/petland-ui.js'));
const UI = D.UI;
const noop = function(){};
UI.arcade = { openWorldMap: noop, closeWorldMap: noop, openHeroPicker: noop, closeHeroPicker: noop, openMP: noop, closeMP: noop, openChat: noop, closeChat: noop, openHub: noop, closeHub: noop };
win.GameAudio = {};

/* ---------- 1) 동행 N/M · 스탯 델타 공용 헬퍼 (petland-ui.js) ---------- */
ok(UI.PARTY_MAX === 3, 'PARTY_MAX = 3');
eq(UI.partySummary({ party: [] }).text, '동행 0/3마리', 'partySummary empty');
eq(UI.partySummary({ party: [1, 2] }).text, '동행 2/3마리', 'partySummary 2/3');
eq(UI.partySummary({ party: [1, 2] }).free, 1, 'partySummary free slot = 1');
eq(UI.partySummary({ party: [1, 2] }).full, false, 'partySummary not full at 2/3');
const fullSum = UI.partySummary({ party: [1, 2, 3] });
eq(fullSum.text, '동행 3/3마리', 'partySummary full 3/3');
ok(fullSum.full && fullSum.free === 0 && fullSum.leaderUid === 1, 'partySummary full flags + leaderUid');
eq(UI.partySummary({ party: [1, 99] }).count, 1, 'partySummary ignores unknown uid');
eq(UI.partySummary({ party: [1, 2, 3, 4] }).count, 3, 'partySummary caps at max 3');
eq(UI.partySummary(null).text, '동행 2/3마리', 'partySummary null → falls back to D.game (2/3)');
eq(UI.partySummary({}).text, '동행 0/3마리', 'partySummary empty object → 0/3');

const dogS = UI.petCoreStats(D.petByUid(1)), catS = UI.petCoreStats(D.petByUid(2));
eq(dogS.atk + '/' + dogS.hp + '/' + dogS.spd, '12/120/1', 'petCoreStats dog ATK/HP/SPD');
eq(catS.atk + '/' + catS.hp + '/' + catS.spd, '15/150/1.1', 'petCoreStats cat ATK/HP/SPD');
eq(JSON.stringify(UI.petCoreStats(null)), '{"atk":0,"hp":0,"spd":0}', 'petCoreStats null-safe');
eq(UI.fmtSpd(1), '1.00×', 'fmtSpd 1.00×');
eq(UI.fmtSpd(1.16), '1.16×', 'fmtSpd 1.16×');

const up = UI.statDelta(dogS, catS);
eq(up.atk + '/' + up.hp + '/' + up.spd, '3/30/0.1', 'statDelta cat - dog = +3/+30/+0.1 (rounding)');
eq(UI.statDeltaText(up), 'ATK +3 · HP +30 · SPD +0.10', 'statDeltaText up signs');
eq(UI.statDeltaText(up, { ko: true }), '공격 +3 · 체력 +30 · 속도 +0.10', 'statDeltaText ko labels');
const down = UI.statDelta(catS, dogS);
eq(UI.statDeltaText(down), 'ATK -3 · HP -30 · SPD -0.10', 'statDeltaText down signs');
eq(UI.statDeltaText(UI.statDelta(dogS, dogS)), '', 'statDeltaText same → empty');
eq(UI.evoStage({ lvl: 1 }) + ',' + UI.evoStage({ lvl: 2 }) + ',' + UI.evoStage({ lvl: 3 }) + ',' + UI.evoStage({ lvl: 5 }) + ',' + UI.evoStage({ lvl: 8 }),
  '0,0,1,2,3', 'evoStage boundaries 1/2/3/5/8');

/* ---------- 2) 펫 상태 모달 실제 렌더 (petland-v92.js) ---------- */
let loadErr = null;
try { win.eval(read('js/petland-v92.js')); } catch (e) { loadErr = 'v92 load: ' + e.stack; }
if (loadErr) { console.error(loadErr); process.exit(2); }
const body = doc.getElementById('petStatusBody');
const toastLayer = doc.getElementById('toastLayer');
const click = (sel) => { const el = body.querySelector(sel); if (!el) throw new Error('missing ' + sel); el.dispatchEvent(new win.MouseEvent('click', { bubbles: true })); };
const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

ok(UI.openPetStatus(1) === true, 'openPetStatus(1) ok');
ok(doc.getElementById('petStatusModal').classList.contains('open'), 'petStatusModal opens');
const head1 = txt(body.querySelector('.ps-party-head'));
ok(head1.indexOf('동행 2/3마리') === 0, '상단 1줄: 동행 2/3마리 (got ' + head1 + ')');
ok(head1.indexOf('빈 자리 1') >= 0, '빈 자리 1 안내');
eq(body.querySelectorAll('.ps-slot').length, 3, '동행 슬롯 3칸');
eq(body.querySelectorAll('.ps-slot.empty').length, 1, '빈 슬롯 1칸');
eq(body.querySelector('.ps-slot.sel').getAttribute('data-ps-slot'), '1', '선택된 슬롯 = 대표(1)');
eq(body.querySelector('.ps-slot.leader').getAttribute('data-ps-slot'), '1', '대표 슬롯 표시');
const statsTxt = [...body.querySelectorAll('.ps-stat')].map(el => txt(el.querySelector('small')) + ' ' + txt(el.querySelector('b'))).join('|');
eq(statsTxt, 'ATK 12|HP 120|SPD 1.00×', '핵심 능력치 ATK/HP/SPD 타일');
ok(txt(body.querySelector('.ps-info')).indexOf('진화 0단계') >= 0, '히어로 줄에 진화 단계');
eq(body.querySelectorAll('.ps-item').length, 4, '보유 친구 4마리 모두 목록에 표시');
eq(body.querySelector('.ps-item').querySelector('[data-ps-pick]').getAttribute('data-ps-pick'), '1', '목록 첫 줄 = 대표(동행 우선)');
ok(body.querySelector('.ps-item.sel [data-ps-pick]').getAttribute('data-ps-pick') === '1', '선택 상태(.sel) 표시');
ok(txt(body.querySelector('.ps-item[data-ps-pick]') || body.querySelector('.ps-item')).indexOf('ATK 12 · HP 120 · SPD 1.00×') >= 0, '목록 줄에 ATK/HP/SPD 요약');
/* 남은 친구 줄: 대표 대비 델타 표시 (cat +3/+30/+0.10) */
const catRow = [...body.querySelectorAll('.ps-item')].find(x => x.querySelector('[data-ps-pick="2"]'));
ok(catRow && /대표 대비 ATK \+3 · HP \+30 · SPD \+0\.10/.test(txt(catRow)), '비대표 친구 줄: 대표 대비 +N 델타');
/* 원터치 동행 편성(빈 자리) */
click('[data-ps-quick="3"]');
eq(D.game.party.join(','), '1,2,3', '원터치 동행 편성 → party [1,2,3]');
ok(txt(body.querySelector('.ps-party-head')).indexOf('동행 3/3마리') === 0, '헤더 3/3마리 갱신');
ok(/동행 합류 \(3\/3마리\)/.test(txt(toastLayer)), '편성 토스트: 동행 합류 (3/3마리)');
/* 가득 찬 상태에서 원터치 교체 */
click('[data-ps-quick="4"]');
eq(D.game.party.join(','), '1,2,4', '가득 찼을 때 원터치 교체 → [1,2,4]');
ok(/동행 교체! 「여우」 나가고 「벌」 합류 \(3\/3마리\)/.test(txt(toastLayer)), '교체 토스트: 나가고/합류 (3/3마리)');
/* 원터치 해제 */
click('[data-ps-quick="4"]');
eq(D.game.party.join(','), '1,2', '원터치 동행 해제 → [1,2]');
ok(/동행 해제 \(2\/3마리\)/.test(txt(toastLayer)), '해제 토스트 (2/3마리)');
/* 슬롯/목록 탭 → 선택 전환 */
click('[data-ps-slot="2"]');
eq(UI.petStatusUid, 2, '슬롯 탭 → 선택 펫 = 2');
eq(body.querySelector('.ps-slot.sel').getAttribute('data-ps-slot'), '2', '선택 슬롯 이동');
ok(txt(body.querySelector('.ps-info')).indexOf('고양이') >= 0 && txt(body.querySelector('.ps-info')).indexOf('진화 2단계') >= 0, '선택 펫 히어로 갱신 (Lv.5 · 진화 2단계)');
ok(!body.querySelector('.ps-delta'), '선택만 바꾸면 델타 배지 없음');
/* 대표 펫 교체 → 즉시 +N 델타 */
click('#psLeader');
eq(D.game.party.join(','), '2,1', '대표 교체 → party [2,1]');
const dUp = txt(body.querySelector('.ps-delta'));
ok(dUp.indexOf('▲ ATK +3 · HP +30 · SPD +0.10') >= 0, '대표 교체 델타 ▲ ATK +3 · HP +30 · SPD +0.10 (got ' + dUp + ')');
ok(/「고양이」 대표 펫 교체! · ATK \+3 · HP \+30 · SPD \+0\.10/.test(txt(toastLayer)), '대표 교체 토스트에 +N 델타');
ok(txt(body.querySelector('.ps-slot.sel')).indexOf('대표') >= 0, '슬롯 대표 표시 갱신');
/* 다시 dog로 복귀 → -N 델타 */
click('[data-ps-pick="1"]');
eq(UI.petStatusUid, 1, '목록 탭 → 선택 펫 = 1');
ok(!body.querySelector('.ps-delta'), '선택 변경 시 델타 배지 초기화');
click('#psLeader');
eq(D.game.party.join(','), '1,2', '대표 복귀 → party [1,2]');
const dDown = txt(body.querySelector('.ps-delta'));
ok(dDown.indexOf('▼ ATK -3 · HP -30 · SPD -0.10') >= 0, '대표 복귀 델타 ▼ -N (got ' + dDown + ')');
ok(/ATK -3 · HP -30 · SPD -0\.10/.test(txt(toastLayer)), '복귀 토스트에 -N 델타');
/* #psParty: 가득 찬 상태에서 미편성 친구 편성 시도 → 안내(최대 3마리) */
D.game.party = [1, 2, 3];
click('[data-ps-pick="4"]');
click('#psParty');
eq(D.game.party.join(','), '1,2,3', '#psParty 최대 3마리 가드');
eq(body.querySelectorAll('.ps-item').length, 4, '목록 유지');
/* #psParty: 대표를 해제하면 다음 동행이 대표가 되고 +N 델타 */
click('[data-ps-slot="1"]');
click('#psParty');
ok(D.game.party.join(',') === '2,3', '#psParty로 대표 해제 → 다음 동행이 대표 [2,3]');
ok(/동행 해제 \(2\/3마리\)/.test(txt(toastLayer)), '#psParty 해제 토스트 (2/3마리)');
ok(txt(body.querySelector('.ps-delta')).indexOf('▲ ATK +3 · HP +30 · SPD +0.10') >= 0, '#psParty 대표 해제 델타 +N');
/* 기존 모달 계약(닫기 ✕·dobo_ui 호환 마크업) 유지 */
ok(!!doc.getElementById('petStatusClose'), 'petStatusClose 유지');
['psLeader', 'psParty', 'psTreat', 'petNameInput', 'petNameSave'].forEach(id => ok(!!body.querySelector('#' + id), 'existing control kept: #' + id));
ok(body.querySelectorAll('.ps-btns .cd-btn').length >= 3, 'cd-btn 버튼 구조 유지');
ok(body.innerHTML.indexOf('v127-') < 0, 'no ad-hoc v127-* class soup (dobo_ui 호환 클래스만)');

/* ---------- 3) v96-codex 도감 계약 (상단 N/M · ATK/HP/SPD · 선택 상태) ---------- */
const codexSrc = read('js/petland-v96-codex.js');
ok(codexSrc.indexOf("'동행 ' + psum.count + '/' + psum.max + '마리 · 색 변종 '") >= 0, '도감 상단 1줄: 동행 N/M마리');
ok(codexSrc.indexOf('cd-stats') >= 0 && codexSrc.indexOf('>ATK</small>') >= 0 && codexSrc.indexOf('>HP</small>') >= 0 && codexSrc.indexOf('>SPD</small>') >= 0, '도감 상세 ATK/HP/SPD 타일');
ok(codexSrc.indexOf("'단계 · 동행 ' + (UI.partySummary ? UI.partySummary(g).count") >= 0, '도감 상세 진화 단계 · 동행 N/M');
ok(codexSrc.indexOf("bestIsLeader ? ' · 대표' : bestInParty ? ' · 동행'") >= 0, '도감 카드 선택 상태(대표/동행) 표시');
['id="cdLeader"', 'id="cdParty"', 'id="cdTreat"', 'id="cdGoldTreat"'].forEach(s => ok(codexSrc.indexOf(s) >= 0, 'codex control kept: ' + s));
ok(codexSrc.indexOf("inParty ? '동행 해제' : '동행 편성'") >= 0, 'codex 버튼 라벨 동행 해제/편성');

/* ---------- 4) petland.js — 던전 클리어 모달 다이어트 · 층 전환 중복 제거 · 도감 델타 ---------- */
const mainSrc = read('js/petland.js');
ok(mainSrc.indexOf("W.dungeonRewardSummary('clear', res)") >= 0, 'onDungeonClear: 보상 요약 헬퍼 사용');
['dgClearNext', 'dgClearStay', 'dgClearExit'].forEach(id => ok(mainSrc.indexOf('id="' + id + '"') >= 0, 'dungeon clear button kept: #' + id));
['더 강한 수호자가 기다려요', '희귀·신화 큐브 펫이 나타났어요', '층 보상 ×'].forEach(s => ok(mainSrc.indexOf(s) < 0, 'long/duplicate clear text removed: ' + s));
/* descendFloor 안에는 중복 층 토스트가 없어야 한다 (단일 토스트는 petland-dungeon enterDungeon) */
const descBlock = mainSrc.slice(mainSrc.indexOf('function descendFloor'), mainSrc.indexOf('function exitDungeon'));
ok(descBlock.indexOf('toast(') < 0 && descBlock.indexOf('진입!') < 0, 'descendFloor: 중복 층 진입 토스트 제거');
/* 도감 대표/동행 교체 델타 */
ok(mainSrc.indexOf('UI.statDeltaText(UI.statDelta(before, core(D.leader() || ent)))') >= 0, 'codex 대표/동행 교체 델타(+N/-N) 반영');

/* 무기·갑옷 교체 델타(+N / -N): v95 장비 핸들러 + petland-ui 가방 모험가 행 */
const v95Src = read('js/petland-v95.js');
ok(v95Src.indexOf('function eqDeltaText(b0, a0)') >= 0, 'v95: 장비 교체 델타 헬퍼');
ok(v95Src.indexOf('eqDeltaText(b0, r.stats)') >= 0, 'v95: 무기/보조장비/갑옷 토글 토스트에 +N/-N 델타');
const uiSrc = read('js/petland-ui.js');
ok(uiSrc.indexOf('_bagHeroSnap') >= 0 && uiSrc.indexOf('bag-hero-delta') >= 0, 'petland-ui: 가방 모험가 행 무기 교체 스탯 델타 배지');

/* ---------- 5) petland-dungeon.js — 층 전환 라벨 · 보상 요약 회귀 ---------- */
let dgErr = null;
try { win.eval(read('js/petland-dungeon.js')); } catch (e) { dgErr = 'dungeon load: ' + e.stack; }
if (dgErr) { console.error(dgErr); process.exit(2); }
const W = D.W;
eq(W.dungeonFloorLabel(1).label, '1층 · 고대 석실', 'floor 1 label');
eq(W.dungeonFloorLabel(2).label, '2층 · 황금 사막 신전', 'floor 2 label (next floor transition)');
eq(W.dungeonFloorLabel(6).label, '6층 · 하늘섬 유적', 'floor 6 label');
eq(W.dungeonFloorLabel(7).label, '7층 · 고대 석실', 'floor 7 wraps theme to stone');
eq(W.dungeonFloorLabel(0).floor + '/' + W.dungeonFloorLabel(undefined).floor, '1/1', 'floor clamps to >= 1');
eq(W.dungeonFloorLabel(2).themeKey, 'desert', 'themeKey desert at floor 2');

eq(W.dungeonRewardSummary('chest', { coins: 152, treats: 2 }), '보물 상자 · 코인 +152 · 진화 사탕 +2', 'chest summary 1줄');
eq(W.dungeonRewardSummary('chest', { coins: 130, treats: 2, equip: '희귀 장비 「은빛 검」 획득!' }), '보물 상자 · 코인 +130 · 진화 사탕 +2 · 희귀 장비 「은빛 검」 획득!', 'chest summary + 장비');
eq(W.dungeonRewardSummary('clear', { coins: 400, treats: 3, evoGold: 2 }), '코인 +400 · 진화 사탕 +3 · 황금 진화 사탕 +2', 'clear summary 1줄');
eq(W.dungeonRewardSummary('clear', { coins: 160, treats: 2, evoGold: 1 }), '코인 +160 · 진화 사탕 +2 · 황금 진화 사탕 +1', 'clear summary floor 2');
eq(W.dungeonRewardSummary('clear', {}), '', 'clear summary empty-safe');
eq(W.dungeonRewardSummary('nope', { coins: 1 }), '', 'unknown kind → empty');
ok(W.dungeonRewardSummary('chest', { coins: 120, treats: 2 }).split(' · ').length <= 4, 'chest summary ≤ 4 tokens');

/* 4b) 던전 흐름 다이어트 — 소스 계약 */
const dgSrc = read('js/petland-dungeon.js');
['에 들어섰다', '정리 완료!', '던전 수호자가 깨어났다', '몬스터의 공격! HP -'].forEach(s => ok(dgSrc.indexOf(s) < 0, 'spam banner removed: ' + s));
ok(dgSrc.indexOf("W.dungeonRewardSummary('chest'") >= 0, '보물 상자 오픈: 요약 헬퍼 사용');
ok(dgSrc.indexOf('lastChest = {') >= 0 && dgSrc.indexOf('summary: dgSum') >= 0, 'lastChest.summary 기록');
ok(dgSrc.indexOf('정예 대장 격파!') >= 0 && dgSrc.indexOf("rm.type === 'miniboss'") >= 0, '방 정리 토스트는 정예 대장만');
ok(dgSrc.indexOf('W.dungeonFloorLabel') >= 0 && dgSrc.indexOf('_flabel.label') >= 0, '층 전환 토스트 = dungeonFloorLabel 1줄');
ok(dgSrc.indexOf('if (G.teleRing) G.teleRing.visible = false;') >= 0, 'teleRing null guard in enterDungeon');
ok(dgSrc.indexOf('if (G2.teleRing) G2.teleRing.visible = false;') >= 0, 'teleRing null guard in boss slam');
ok(dgSrc.indexOf('W.dungeonThemeFor = dgThemeFor;') >= 0, 'dungeonThemeFor export kept');

/* ---------- 6) SAVE_KEY 불변 · 수정 파일 무접촉 확인 ---------- */
const coreSrc = read('js/petland-v96-core.js');
ok(coreSrc.indexOf("D.SAVE_KEY = 'cube-pet-land-v37-save';") >= 0, 'SAVE_KEY = cube-pet-land-v37-save (v96-core) unchanged');
['js/petland-dungeon.js', 'js/petland-ui.js', 'js/petland-v92.js', 'js/petland-v96-codex.js', 'js/petland.js'].forEach(f => {
  const s = read(f);
  ok(!/D\.SAVE_KEY\s*=|SAVE_KEY\s*=\s*['"]/.test(s), f + ': SAVE_KEY 무변경');
});

/* ---------- 결과 ---------- */
console.log('PASS ' + passes + ' · FAIL ' + fails.length);
if (fails.length) { fails.slice(0, 40).forEach(f => console.log('  ✗ ' + f)); process.exitCode = 1; }
try { dom.window.close(); } catch (e) {}
