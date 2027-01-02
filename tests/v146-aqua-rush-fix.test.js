/* v146 병렬 6 — 『오션 먹방!』 6건 수리 + 검정 둥근 몹(blob/ninja) 영구 제거 검증
   실행: node tests/v146-aqua-rush-fix.test.js   (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [A] #65465 포식 판정 — 나보다 큰!! 물고기(먹이 물고기 포함)는 닿으면 잡아먹힌다 · 부딪힘 쿨다운(bumpT) 무적 창 제거 ·
         FRENZY·스폰 보호·방패만 예외 · 나보다 작으면 내가 먹는다 · eatenBy 이름
     [B] #65465 밀도 축소 — 시작 먹이 22+10+펠릿 8 · cap 56/36/28 · 보충 간격 0.16/0.42/0.6
     [C] #65465 치어 바다 배율(seaK) — Lv.1 치어(14cm)가 작은 먹이(새우 8cm·흰동가리 8cm·파랑돔 12cm)를 먹고
         큰 물고기(해파리 15cm·복어·거북·아귀·상어)에게는 잡아먹힌다 · 3D 먹이 스케일 1:1
     [D] #65465 외형 변신 금지 — 진행 중 진주알 부화·알까기 부화·모달 장착이 이번 판 물고기(runSkin)를 바꾸지 않는다 ·
         3D 레벨별 티어 폴백(흰동가리→파랑돔→…) 제거
     [E] #65499 선택 카드 — ✓ 배지 카드 안쪽(6px) · 1마리일 때 가로 풀폭(:only-child)
     [F] #65518 로딩 커튼 — 대각선 줄무늬 0 · 깊은 바다 그라데이션 + 코스틱스 + 기포 · 커튼 z-index > #aqTraitsFx ·
         로딩 중 카운트다운·슬림 바·왕관 별(HUD) 숨김(JS tick + CSS :has)
     [G] #65537 검정 둥근 몹 blob/ninja 영구 제거 — 러시 정찰·몬스터 웨이브 로그·던전 도적·필드 rogue·펫 원숭이 전부 대체 ·
         MON_BANNED/MON_SUB 로 로드·클론 자체 차단
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');
const CSS144 = fs.readFileSync(path.join(ROOT, 'style-v144-aqua-traits.css'), 'utf8');
const CSS108 = fs.readFileSync(path.join(ROOT, 'style-v108.css'), 'utf8');
const SARC = fs.readFileSync(path.join(ROOT, 'js/petland-arcade.js'), 'utf8');
const SDUN = fs.readFileSync(path.join(ROOT, 'js/petland-dungeon.js'), 'utf8');
const SWILD = fs.readFileSync(path.join(ROOT, 'js/petland-wild-v93.js'), 'utf8');
const SDATA = fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8');
const SMON = fs.readFileSync(path.join(ROOT, 'js/petland-v121-monsters.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM (v144 하네스와 동일) ---------------- */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._cls = Array.from(set).join(' '); if (el.__classSetter) el.__classSetter(el._cls); };
  return {
    add(...c) { c.forEach(x => x && set.add(x)); sync(); },
    remove(...c) { c.forEach(x => set.delete(x)); sync(); },
    toggle(c, on) { const v = on === undefined ? !set.has(c) : !!on; if (v) set.add(c); else set.delete(c); sync(); return v; },
    contains(c) { return set.has(c); },
    _set(v) { set.clear(); String(v || '').split(/\s+/).forEach(x => x && set.add(x)); sync(); },
    _arr() { return Array.from(set); }
  };
}
function fakeEl(tag, doc, id0) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: id0 || '', textContent: '', hidden: false, isConnected: true, disabled: false,
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; }, cssText: '', display: '', filter: '', opacity: '', left: '', top: '' }, dataset: {}, children: [], src: '', href: '', rel: '',
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, _listeners: {},
    addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c) { c.parentNode = this; if (c.id) doc._els[c.id] = c; } return c; },
    insertBefore(c) { this.children.unshift(c); if (c) { c.parentNode = this; if (c.id) doc._els[c.id] = c; } return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c && c.id && doc._els[c.id] === c) delete doc._els[c.id]; return c; },
    remove() { if (this.id && doc._els[this.id] === this) delete doc._els[this.id]; },
    querySelector(sel) { if (sel === '#aqrmList') return this._list || (this._list = makeList(doc)); return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; }, closest() { return null; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 }; },
    getContext() { return null; }, setPointerCapture() {}, releasePointerCapture() {}
  };
  el.classList = makeClassList(el);
  let html = ''; let cls = '';
  el.__classSetter = (v) => { cls = v; };
  Object.defineProperty(el, 'className', { get() { return cls; }, set(v) { cls = String(v); el.classList._set(cls); } });
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); if (this.id === 'aqRankMini') { this._list = makeList(doc); } } });
  return el;
}
function makeContext(seed, opts) {
  opts = opts || {};
  const els = {};
  const doc = {
    _els: els, body: null, documentElement: null, head: null,
    createElement(t) { return fakeEl(t, doc); }, createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; }, querySelector() { return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; }, addEventListener() {}, removeEventListener() {}, hidden: false
  };
  doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc); doc.head = fakeEl('head', doc);
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 0,
    requestAnimationFrame(fn) { sandbox._raf = fn; return 1; }, cancelAnimationFrame() {}, setTimeout() { return 1; }, clearTimeout() {},
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; },
    document: doc, devicePixelRatio: 2, innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }, visualViewport: { width: 390, height: opts.vh || 844 }
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast: function () {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end(id, G_, r) { try { if (G_) G_.over = true; } catch (e) {} return { gameId: id, win: !!(r && r.win), outcome: r && r.outcome, stage: r && r.stage }; }, rr() {}, api() { return {}; }, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 12345 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  if (opts.module !== false) vm.runInContext(SAT, ctx, { filename: 'petland-aqua-traits.js' });
  return { sandbox, D, doc, root, canvas, ctx };
}
function startGame(seed, skin, opts) {
  const h = makeContext(seed, opts);
  if (skin) { h.D.game.arcade.aquaSkin = skin; h.D.game.arcade.aquaSkins = [skin]; }
  h.AT = h.D.AquaTraits || null;
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg;
  /* opts.chick = true → 브라우저와 같은 순서: AquaTraits.enforceSize(치어 크기) → aqStep */
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; if (opts && opts.chick && h.AT) { try { h.AT.enforceSize(d, h.state()); } catch (e) {} } r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}
/* 스폰 보호(2초)가 끝날 때까지 빈 바다에서 대기 — 먹이를 모두 지우고 플레이어를 안전한 곳에 둔다 */
function waitProtect(h, maxFrames) {
  h.dbg.wipeFoods(); h.dbg.movePlayer(9000, 5000);
  for (let i = 0; i < (maxFrames || 200); i++) { h.step(1); h.dbg.wipeFoods(); const s = h.state(); if (s.protectT <= 0) return i + 1; }
  return -1;
}

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  try { new vm.Script(S106, { filename: 'v106' }); new vm.Script(S108, { filename: 'v108' }); new vm.Script(SAT, { filename: 'aqua-traits' }); new vm.Script(SMON, { filename: 'v121-monsters' }); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106 · v108 · aqua-traits · v121-monsters 문법 오류 0', syn, err);
}

/* ================================================================ [A] 포식 판정 */
console.log('\n[A] #65465 포식 판정 — 나보다 큰 물고기는 닿으면 잡아먹힌다');
{
  /* A-1) 큰 먹이 물고기(해파리 36cm)가 33cm 플레이어를 잡아먹는다 */
  const g = startGame(701, null, { module: false });
  const dbg = g.dbg;
  const wf = waitProtect(g);
  ok('스폰 보호 종료 대기 (protectT 0 도달 · 프레임 ' + wf + ')', wf > 0 && g.state().protectT === 0, { protectT: g.state().protectT });
  const p = g.state().player;
  dbg.spawnAt('shrimp', p.x + 4, p.y);
  g.step(1); g.step(1);
  ok('나보다 작은 먹이(새우)는 그대로 내가 먹는다 (eats 1 · 생존)', g.state().eats === 1 && g.state().over === false && Math.abs(g.state().cm - 32.8) < 0.05, { eats: g.state().eats, over: g.state().over, cm: g.state().cm });
  dbg.spawnAt('shark', p.x + 4, p.y); /* 노드(visK=1) 기준 상어 58eff → 72cm > 나 33cm */
  let eatenFrame = -1;
  for (let i = 0; i < 6 && !g.state().over; i++) { g.step(1); if (g.state().over) eatenFrame = i; }
  const sA = g.state();
  ok('나보다 큰 먹이 물고기(상어 72cm > 나 33cm)에게 닿으면 잡아먹힌다 — over · outcome eaten · eatenBy 상어 (' + (eatenFrame + 1) + '프레임)',
    sA.over === true && sA.lastEnd && sA.lastEnd.outcome === 'eaten' && sA.lastEnd.eatenBy === '상어', { over: sA.over, lastEnd: sA.lastEnd && { outcome: sA.lastEnd.outcome, eatenBy: sA.lastEnd.eatenBy }, frames: eatenFrame + 1 });

  /* A-2) 큰 라이벌 — 부딪힘 쿨다운(bumpT)이 남아 있어도 먹힌다 (무적 창 제거) */
  const g2 = startGame(702, null, { module: false });
  const d2 = g2.dbg; d2.wipeFoods(); d2.movePlayer(9000, 5000);
  /* 보호 종료가 코앞(≈0.1초)일 때까지 대기 */
  for (let i = 0; i < 300; i++) { g2.step(1); d2.wipeFoods(); if (g2.state().protectT <= 0.1) break; }
  const px = g2.state().player.x, py = g2.state().player.y;
  d2.setRival(0, px + 4, py, 260); /* 325cm 천적을 코앞에 */
  g2.step(1);
  const sB1 = g2.state();
  ok('스폰 보호 중 천적에게 닿으면 튕겨나가기만 한다 (protectT>0 · bumpT>0 · 생존)', sB1.over === false && sB1.bumpT > 0 && sB1.protectT > 0, { over: sB1.over, bumpT: sB1.bumpT, protectT: sB1.protectT });
  let bumpAtDeath = -1, deathFrame = -1;
  for (let i = 0; i < 20 && !g2.state().over; i++) { const b0 = g2.state().bumpT; g2.step(1); if (g2.state().over) { bumpAtDeath = b0; deathFrame = i; } }
  ok('보호가 끝나자마자(0.1초 뒤) bumpT>0 인 채로도 천적에게 잡아먹힌다 (v145 무적 창 제거 · ' + (deathFrame + 1) + '프레임) — 죽기 직전 bumpT ' + bumpAtDeath.toFixed(2),
    g2.state().over === true && bumpAtDeath > 0 && deathFrame <= 10 && g2.state().lastEnd.outcome === 'eaten', { over: g2.state().over, bumpBeforeDeath: +bumpAtDeath.toFixed(2), framesAfter: deathFrame + 1, eatenBy: g2.state().lastEnd && g2.state().lastEnd.eatenBy });

  /* A-3) FRENZY 중에는 큰 먹이에게 안 먹힌다(튕겨내기만) */
  const g3 = startGame(703, null, { module: false }); const d3 = g3.dbg;
  waitProtect(g3);
  d3.startFrenzy(); g3.step(1);
  const p3 = g3.state().player;
  d3.spawnAt('shark', p3.x + 4, p3.y);
  for (let i = 0; i < 20; i++) { g3.step(1); d3.wipeFoods(); }
  ok('FRENZY 중에는 큰 먹이도 나를 못 먹는다 (내가 최강 · 생존)', g3.state().frenzy.active === true && g3.state().over === false, { frenzy: g3.state().frenzy.active, over: g3.state().over });

  /* A-4) 방패 거품 — 큰 물고기 1회 방어 후 소모, 다음 접촉에 먹힘 */
  const g4 = startGame(704, null, { module: false }); const d4 = g4.dbg;
  waitProtect(g4);
  d4.giveItem('shield'); g4.step(1);
  let p4 = g4.state().player;
  d4.spawnAt('shark', p4.x + 4, p4.y); g4.step(1);
  ok('방패 거품: 큰 물고기 접촉 1회를 막고 소모한다 (생존 · shieldN 0)', g4.state().over === false && g4.state().buffs.shieldN === 0, { over: g4.state().over, shieldN: g4.state().buffs.shieldN });
  /* 방어 후 protectT 0.9초가 끝나면 다시 먹힌다 */
  let died2 = false;
  for (let i = 0; i < 160 && !g4.state().over; i++) { g4.step(1); p4 = g4.state().player; if (i % 10 === 0) d4.spawnAt('shark', p4.x + 4, p4.y); }
  died2 = g4.state().over === true;
  ok('방패 방어 뒤 보호(0.9초)가 끝나면 다시 닿을 때 잡아먹힌다', died2 && g4.state().lastEnd.outcome === 'eaten', { over: g4.state().over, eatenBy: g4.state().lastEnd && g4.state().lastEnd.eatenBy });

  /* A-5) 소스 계약 — 천적 포식 분기에 bumpT 게이트 없음 · 큰 먹이 포식 분기 존재 */
  ok('소스 계약 — 천적 포식 else-if 에서 p.bumpT <= 0 제거(보호 분기 안에만)',
    /else if \(rivalCanEatPlayer && !G\.frenzy && !G\.over && !G\._eggPaused && !aqEggIsOpen\(\) && rSeesP\)/.test(S106) && !/rivalCanEatPlayer && !G\.frenzy && p\.bumpT <= 0/.test(S106));
  ok('소스 계약 — 큰 먹이 포식 분기(else if (!f.sp && fCm > pCm && !G.over)) · eaten:fnm · aqLose(G); break;',
    /else if \(!f\.sp && fCm > pCm && !G\.over\)/.test(S106) && /G\.endReason = 'eaten:' \+ fnm/.test(S106) && /aqLose\(G\); break;/.test(S106));
}

/* ================================================================ [B] 밀도 축소 */
console.log('\n[B] #65465 밀도 축소 — 더 쾌적한 수족관');
{
  ok('소스 계약 — 시작 먹이 42(근거리 30 · v171 #44589 시야 안 고리) · 링 18 · 펠릿 14 · cap 70/54/40 · 보충 간격 0.12/0.22/0.40 · 펠릿 상한 16 (v170 #44555 초반 밀도 상향)',
    /const _startN = 42, _nearN = 30;/.test(S106) && /for \(let i = 0; i < _startN; i\+\+\)/.test(S106) && /for \(let i = 0; i < 18; i\+\+\) \{ const t = \['shrimp', 'clown', 'blue_tang', 'shrimp'\]\[i % 4\]/.test(S106) && /for \(let i = 0; i < 14; i\+\+\) \{ const pf = aqSpawnSpecial\(G, 'pellet'\);/.test(S106) &&
    /const cap = G\.frenzy \? 70 : \(_early \? 54 : 40\)/.test(S106) && /G\.spawnT = G\.frenzy \? 0\.12 : \(_early \? 0\.22 : 0\.40\)/.test(S106) && /if \(pc < 16\) aqSpawnSpecial\(G, 'pellet'\)/.test(S106));
  const g = startGame(711, null, { module: false }); const dbg = g.dbg;
  const w = dbg.world();
  const ring0 = w.foods.filter(f => !f.sp).length, pel0 = w.foods.filter(f => f.sp === 'pellet').length;
  ok('새 판 시작 화면 먹이 수 — 링 먹이 ≤ 60(42+18) · 펠릿 14 (v170 #44555: 33+12·8 → 42+18·14)', ring0 > 0 && ring0 <= 60 && pel0 === 14, { ring0, pel0, total: w.foods.length });
  /* 10초 무입력 자율 — 플레이어 주변(비야생) 먹이는 cap(36/28) 아래 유지 */
  for (let f = 0; f < 600; f++) { dbg.setKeys({}); g.step(1); }
  const wi = dbg.wildInfo();
  /* v160: 링 상한(44) 보충 규칙은 그대로 — 시작 45마리(33+12)는 봇 포식·정리 전까지 45가 유지될 수 있어(소수점 cm 로 봇 먹이 선택 경계가 바뀜) ≤45 로 판정
     v162: 링 상한(44)과 별개 타이머인 황금 물고기(goldT 5초 → +1)는 ring 에 함께 세어지므로 제외하고 판정(시작 45 + gold 1 = 46) */
  const goldN = dbg.world().foods.filter(f => f.gold).length;
  ok('10초 자율 후 플레이어 주변 링 먹이(황금 제외) ≤ 60 (조기 cap 54 · 시작 42+18=60) — 물고기가 화면을 뒤덮지 않는다', wi.ring - goldN <= 60 && wi.ring - goldN <= ring0 && goldN <= 1, Object.assign({ goldN }, wi));
}

/* ================================================================ [C] 치어 바다 배율(seaK) */
console.log('\n[C] #65465 치어 바다 배율 — Lv.1 14cm 치어가 작은 먹이를 먹고 큰 물고기를 피하는 사슬');
{
  const g = startGame(721, 'clownfish_common', { chick: true });
  const dbg = g.dbg; const rel = g.D.V106.aquaRel;
  g.step(30);
  const s0 = g.state();
  ok('치어 출발 — Lv.1 · ' + s0.cm + 'cm (eff ' + s0.eff + ') · 바다 배율 seaK ≈ 0.42', s0.cm === 13.7 && near(rel.seaK(), 0.42, 0.02), { cm: s0.cm, eff: s0.eff, seaK: +rel.seaK().toFixed(3) });
  const w = dbg.world();
  const byType = {}; for (const f of w.foods) if (!f.sp && !byType[f.type]) byType[f.type] = f.cm;
  ok('치어 바다 먹이 cm(노드 visK=1 기준) — 새우 5.8 · 흰동가리 8.4 · 파랑돔 11 · 해파리 12.1 (먹이 가능) / 거북 16.3 · 복어 18.4 · 아귀 23.1 (나보다 큼)',
    byType.shrimp === 5.8 && byType.clown === 8.4 && byType.blue_tang === 11 && byType.jelly === 12.1 && byType.turtle === 16.3 && byType.puffer === 18.4 && byType.angler === 23.1, byType);
  ok('3D 먹이 스케일 1:1 — v108 이 매 프레임 aqFoodEff×seaK 로 스케일(fishLenOf(_fe)) · 특수 아이템도 ×seaK',
    /const _fe = f\.r \* \(ent\.bK \|\| 1\) \* seaKNow\(\)/.test(S108) && /sm\.g\.scale\.setScalar\(ssc \* seaKNow\(\)\)/.test(S108) && /foodEff: aqFoodEff, seaK: aqSeaK/.test(S106));

  /* 작은 먹이 3종은 먹힌다 */
  dbg.wipeFoods(); dbg.movePlayer(9000, 5000);
  for (let i = 0; i < 200; i++) { g.step(1); dbg.wipeFoods(); if (g.state().protectT <= 0) break; }
  let p = g.state().player; dbg.spawnAt('shrimp', p.x + 3, p.y); g.step(2);
  let p2 = g.state().player; dbg.spawnAt('clown', p2.x + 3, p2.y); g.step(2);
  let p3 = g.state().player; dbg.spawnAt('blue_tang', p3.x + 3, p3.y); g.step(2);
  ok('치어(14cm)가 작은 먹이 3종(새우 6 · 흰동가리 8 · 파랑돔 11cm)을 실제로 먹는다 — v145 에서는 전부 못 먹었다',
    g.state().eats === 3 && g.state().over === false, { eats: g.state().eats, over: g.state().over });
  /* 큰 물고기(바다거북 16cm)에게는 잡아먹힌다 */
  const p4 = g.state().player;
  dbg.spawnAt('turtle', p4.x + 3, p4.y);
  for (let i = 0; i < 6 && !g.state().over; i++) g.step(1);
  ok('치어(14cm)가 나보다 큰 물고기(바다거북 16cm)에게 닿으면 잡아먹힌다', g.state().over === true && g.state().lastEnd.outcome === 'eaten' && g.state().lastEnd.eatenBy === '바다거북', { over: g.state().over, lastEnd: g.state().lastEnd && { outcome: g.state().lastEnd.outcome, eatenBy: g.state().lastEnd.eatenBy } });
  /* 난입 강적도 치어 배율 — Lv.1 난입 cm 이 내 1.26배 이상(2.4배 괴물 아님) */
  const g2 = startGame(722, 'clownfish_common', { chick: true }); g2.step(20);
  const intr = g2.dbg.spawnIntruder(); const st2 = g2.state();
  const icm = Math.max.apply(null, st2.rivals.filter(r => r.intruder).map(r => r.cm));
  ok('치어 바다 난입 강적 — 내 eff×1.26 이상(내 cm ' + st2.cm + ' 대비 ' + icm + 'cm) · v145 의 26eff(33cm) 고정 괴물 아님', icm >= st2.cm * 1.26 - 0.5 && icm <= st2.cm * 1.6 + 2.5, { meCm: st2.cm, intruderCm: icm, last: intr });
}

/* ================================================================ [D] 외형 변신 금지 */
console.log('\n[D] #65465 외형 변신 금지 — 진행 중 종/모델은 고정, 크기만 성장');
{
  const g = startGame(731, null, { module: false });
  const dbg = g.dbg;
  /* 보유 목록: 흰동가리만 → 부화하면 새 물고기가 locked 목록에 들어온다 */
  ok('시작 — 이번 판 물고기 clownfish_common (runSkin=clownfish_common)', g.state().aquaSkin === 'clownfish_common' && g.state().variant && g.state().variant.key === 'clownfish_common', { skin: g.state().aquaSkin, variant: g.state().variant && g.state().variant.key });
  const skin0 = g.state().aquaSkin, vkey0 = g.state().variant.key;
  /* 진주알 12개 먹기 — 34% 확률 부화가 최소 1회는 일어난다(시드 결정적) */
  for (let i = 0; i < 12; i++) { dbg.wipeFoods(); const p = g.state().player; dbg.giveItem('egg'); g.step(1); }
  const s1 = g.state();
  ok('진주알 부화로 새 물고기가 보유 목록에 늘어도 이번 판 물고기·종·능력치 표시는 그대로 (변신 0 · 보유 ' + s1.aquaSkins.length + '종)',
    s1.aquaSkins.length >= 2 && s1.aquaSkin === skin0 && s1.variant.key === vkey0 && s1.variant.fishId === 'clownfish', { owned: s1.aquaSkins.length, skin: s1.aquaSkin, variantKey: s1.variant.key });
  ok('진주알 부화 안내도 "다음 판부터 고를 수 있어요" (지금 바로 착용 X)', !/지금 바로 착용/.test(S106) && /다음 판부터 고를 수 있어요/.test(S106));
  /* 알까기 모달 부화 — 새 물고기는 보유 목록에만, 이번 판 물고기 고정 */
  dbg.addCoins(200);
  const r = dbg.eggHatch('normal');
  const s2 = g.state();
  ok('알까기 부화(' + (r && r.name) + ') — 보유 목록에 추가되지만 이번 판 물고기(runSkin)는 바뀌지 않는다',
    !!r && s2.aquaSkins.indexOf(r.key) >= 0 && s2.aquaSkin === skin0 && s2.variant.key === vkey0 && s2.variant.fishId === 'clownfish', { hatched: r && r.key, skin: s2.aquaSkin, owned: s2.aquaSkins.length });
  ok('부화 결과 카드 문구 — "NEW! 새 물고기 · 다음 판에 출전!" (바로 착용 X)', /NEW! 새 물고기 · 다음 판에 출전!/.test(S106) && !/NEW! 새 물고기 · 바로 착용/.test(S106));
  /* 모달에서 다른 물고기 탭 → 다음 판 예약만, 이번 판 고정 */
  dbg.ownSkin('shark_common');
  const eq = dbg.eggEquip('shark_common');
  const s3 = g.state();
  ok('모달 장착 탭 — 이번 판은 흰동가리 고정(모델·종 불변) · 다음 판 출전 예약(D.game.arcade.aquaSkin=shark_common)',
    eq === 'shark_common' && s3.aquaSkin === skin0 && s3.variant.key === vkey0 && g.D.game.arcade.aquaSkin === 'shark_common', { skin: s3.aquaSkin, nextRun: g.D.game.arcade.aquaSkin });
  /* 다음 판 — 예약한 물고기로 출발 */
  g.D.W.startV96_aqua(1, { _fishPicked: true });
  const g2 = Object.assign(g, {}); const s4 = g.state();
  ok('다음 판 시작 — 예약한 상어(common)로 출전 (종이 실제로 바뀐 건 판 사이에서만)', s4 && s4.aquaSkin === 'shark_common' && s4.variant.fishId === 'shark', { skin: s4 && s4.aquaSkin, fish: s4 && s4.variant && s4.variant.fishId });
  /* 3D 레벨별 티어 변신 폴백 제거 */
  ok('3D 플레이어 폴백 고정 — playerArtFor(G.lv) → playerArtFor(1) (레벨 따라 흰동가리→파랑돔→…→대왕상어 변신 0)',
    !/const wantArt = _spG \? \('sp_' \+ _spG\) : playerArtFor\(G\.lv\)/.test(S108) && /const wantArt = _spG \? \('sp_' \+ _spG\) : playerArtFor\(1\)/.test(S108) &&
    !/playerVisKFor = function\(lv, sp\)\{[^\n]*playerArtFor\(lv \|\| 1\)/.test(S108) && /playerVisKFor\(lv, sp\)\{[^\n]*playerArtFor\(1\)/.test(S108));
  ok('aqPlayerCollKey — 이번 판 물고기(G.runSkin) 우선 (모델·이름·능력치 단일 기준)', /function aqPlayerCollKey\(G\)\{ const k = G && \(G\.runSkin \|\| G\.aquaSkin\); return aqCollNorm\(k\); \}/.test(S106) && /G\.runSkin = aqCollNorm\(G\.aquaSkin\) \|\| 'clownfish_common'/.test(S106));
}

/* ================================================================ [E] 선택 카드 배지 · 1마리 정렬 */
console.log('\n[E] #65499 선택 카드 — ✓ 배지 안 잘림 + 1마리 가로 풀폭');
{
  ok('.aqpk-ck — 카드 안쪽 right 6px / top 6px (구 -6px 제거) · 18px', /#aquaFishPick \.aqpk-ck \{[^}]*right:\s*6px;\s*top:\s*6px;\s*width:\s*18px;\s*height:\s*18px/.test(CSS144) && !/\.aqpk-ck \{[^}]*right:\s*-6px/.test(CSS144) && !/\.aqpk-ck \{[^}]*top:\s*-6px/.test(CSS144));
  ok('선택 카드 이름줄 오른쪽 여백(.aqpk-card.on .aqpk-top padding-right 21px) — 배지↔글자 겹침 0', /#aquaFishPick \.aqpk-card\.on \.aqpk-top \{ padding-right: 21px; \}/.test(CSS144));
  ok('1마리(:only-child) 가로 풀폭 — grid-column: 1 / -1 (왼쪽 쏠림 0)', /#aquaFishPick \.aqpk-grid > \.aqpk-card:only-child \{ grid-column: 1 \/ -1; \}/.test(CSS144));
}

/* ================================================================ [F] 로딩 커튼 */
console.log('\n[F] #65518 오션 먹방! 로딩 — 대각선 줄무늬 0 · 코스틱스·기포 · 로딩 중 HUD·별 숨김');
{
  const block = (CSS108.match(/#aquaCurtain \{[\s\S]*?\/\* =+ 5\)/) || [''])[0];
  ok('#aquaCurtain 블록에 repeating-linear-gradient(대각선 줄무늬) 0 · 깊은 바다 linear-gradient + radial 물빛', block.length > 200 && !/repeating-linear-gradient/.test(block) && /linear-gradient\(180deg, #168fbf/.test(block) && /radial-gradient\(120% 58% at 50% -10%/.test(block));
  ok('코스틱스(::before 부드러운 빛 무리 4겹 · aquaCurtainGlow) + 떠오르는 반투명 기포(.aqc-bubbles i · aquaCurtainBubble)', /#aquaCurtain::before \{[\s\S]*?radial-gradient\(36% 20% at 24% 16%/.test(CSS108) && /@keyframes aquaCurtainGlow/.test(CSS108) && /#aquaCurtain \.aqc-bubbles i \{/.test(CSS108) && /@keyframes aquaCurtainBubble/.test(CSS108));
  ok('커튼 z-index 92 — #aqTraitsFx(89) 위 · 결과 모달(98) 아래', /#aquaCurtain \{\s*position: fixed; inset: 0; z-index: 92;/.test(CSS108) && /#aqTraitsFx \{ position: fixed; inset: 0; z-index: 89;/.test(CSS144));
  ok('커튼이 떠 있는 동안 #aqTraitsFx 완전 숨김 CSS (:has(#aquaCurtain:not(.off)))', /html body:has\(#aquaCurtain:not\(\.off\)\) #aqTraitsFx \{ display: none !important; \}/.test(CSS144));
  ok('v106 커튼 DOM — 반투명 기포 14개(.aqc-bubbles) 주입 · 문구 "바다 속으로 잠수 중…" 유지', /aqc-bubbles/.test(S106) && /for \(let bi = 0; bi < 14; bi\+\+\)/.test(S106) && /<b>바다 속으로 잠수 중…<\/b>/.test(S106));

  /* AquaTraits.tick — 커튼이 떠 있는 동안 카운트다운·슬림 바·왕관 별(로딩 화면 위로 새던 HUD)을 그리지 않는다 */
  const h = makeContext(741); const AT = h.D.AquaTraits;
  const rt = { rankOpen() { return true; }, setRivalField() { return true; }, sizeFor(lv) { return 26 + Math.max(0, (lv || 1) - 1) * 8.5; }, addFz() { return null; }, setPlayerSize() { return null; } };
  AT.resetRun();
  const base = { active: true, over: false, stage: 1, aquaSkin: 'clownfish_common', t: 0.3, cm: 14, lv: 1, stats: { growth: 1, speed: 1, xpMul: 1 }, rivals: [], frenzy: { active: false, cd: 0, gauge: 40, remain: 0 }, feverT: 0, buffs: { starT: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 }, curtain: { el: true, off: false } };
  const evLoad = AT.tick(base, 1000, rt);
  const stLoad = AT.state();
  ok('로딩 중 tick — loading:true · 카운트다운(fc) 없음 · 왕관(별) 숨김', evLoad && evLoad.loading === true && stLoad.fc === null && stLoad.crown.shown === false, { loading: evLoad && evLoad.loading, fc: stLoad.fc, crown: stLoad.crown.shown });
  const elFc = h.doc._els['aqFrenzyCd']; const elBar = h.doc._els['aqSlimBar'];
  ok('로딩 중 HUD DOM — 카운트다운·슬림 바 클래스가 off(aqfc / aqsl) 로 숨겨짐', !!elFc && elFc.className.indexOf('on') < 0 && !!elBar && elBar.className.indexOf('on') < 0, { fc: elFc && elFc.className, bar: elBar && elBar.className });
  /* 커튼이 걷히면 바로 HUD 표시 */
  const evOn = AT.tick(Object.assign({}, base, { t: 0.5, curtain: { el: true, off: true } }), 1200, rt);
  const stOn = AT.state();
  ok('커튼이 걷히면(off) tick — 카운트다운 표시 재개 · HUD 클래스 on', evOn && !evOn.loading && !!stOn.fc && /^먹이 폭주까지 남은 시간/.test(stOn.fc.text) && elFc.className.indexOf('on') >= 0 && elBar.className.indexOf('on') >= 0, { fc: stOn.fc && stOn.fc.text, cls: elFc.className });
  ok('봇 치어 스케일 동기화는 로딩 중에도 계속 (startEff 전달) — 로딩 가드가 봇 스케일 블록 뒤에 있다', evLoad && evLoad.botAdjust >= 0 && SIdx(SAT, 'if (_loading) {') > SIdx(SAT, 'setRivalField(bi, \'startEff\', want)'));
}
function SIdx(s, sub) { return s.indexOf(sub); }

/* ================================================================ [G] 검정 둥근 몹 blob/ninja 영구 제거 */
console.log('\n[G] #65537 검정 둥근 몹(blob/ninja) 영구 제거 — 전 게임 스폰·로스터에서 차단');
{
  /* v121-monsters 모듈을 최소 샌드박스로 로드 */
  const sandbox = { console, Math, JSON, Object, Array, String, Number, Date, isFinite, isNaN };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  sandbox.THREE = {}; sandbox.CPL = { W: {} };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(SMON, ctx, { filename: 'petland-v121-monsters.js' });
  const W = sandbox.CPL.W;
  ok('MON_BANNED — blob/ninja 영구 제외 · MON_SUB 대체 = blob/alien', W.MON_BANNED && W.MON_BANNED['blob/ninja'] === 1 && W.MON_SUB && W.MON_SUB['blob/ninja'] === 'blob/alien' && typeof W.monSub === 'function');
  ok('monIds()(로드 목록)에 blob/ninja 없음 · monPath 는 대체 GLB(alien_lite) · monMeta/monName 도 대체', W.monIds().indexOf('blob/ninja') < 0 && W.monPath('blob/ninja') === 'assets/models/monsters/blob/alien_lite.glb' && W.monMeta('blob/ninja') && W.monMeta('blob/ninja').id === 'blob/alien' && W.monName('blob/ninja') === '미니 에일리언', { count: W.monIds().length, path: W.monPath('blob/ninja') });
  ok('monClone(blob/ninja) 는 대체 몬스터(blob/alien)로 — 검정 둥근 몹은 절대 생성되지 않는다', /W\.monClone = function\(id, opt\)\{\s*id = monSub\(id\);/.test(SMON));

  ok('팡팡 러시! 정찰(scout) — blob/ninja → blob/alien (26마리 풀)', /\['scout',\s*'blob\/alien',\s*26,\s*1\.25/.test(SARC) && !/\['scout',\s*'blob\/ninja'/.test(SARC));
  ok('몬스터 웨이브! rogue — blob/ninja → blob/alien · 라벨 미니 에일리언', /rogue:\s*\{ src: 'blob\/alien',\s*hp: 1\.5,[^}]*label: '미니 에일리언'/.test(SARC));
  ok('던전 rogue — blob/ninja → blob/alien (ko 미니 에일리언)', /rogue:\s*\{ src: 'blob\/alien',\s*ko: '미니 에일리언'/.test(SDUN));
  ok('본게임 필드(forest·snow) rogue — blob/ninja → blob/alien', /forest:\s*\{[^}]*rogue: 'blob\/alien'/.test(SWILD) && /snow:\s*\{[^}]*rogue: 'blob\/alien'/.test(SWILD));
  ok('펫 원숭이(PET_MON.monkey) — blob/ninja → blob/orc', /monkey: 'blob\/orc'/.test(SDATA) && !/monkey: 'blob\/ninja'/.test(SDATA));

  /* 전 JS 코드에 blob/ninja 를 값으로 쓰는 스폰/로스터가 하나도 없다(제외 표·주석만 남음) */
  const files = fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.js$/.test(f));
  const left = [];
  for (const f of files) {
    if (f === 'petland-v121-monsters.js') continue; /* 제외 표(MON_BANNED·MON_SUB) · 원본 TABLE 데이터만 존재(META·로드에서 삭제) */
    const lines = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i]; if (ln.indexOf('blob/ninja') < 0) continue;
      if (/^\s*(\/\*|\*|\/\/)/.test(ln)) continue; /* 주석 */
      const code = ln.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/, '');
      if (code.indexOf('blob/ninja') >= 0) left.push(f + ':' + (i + 1));
    }
  }
  ok('전 게임 JS 스폰·로스터에 blob/ninja 값 0 (제외 표·주석 제외)', left.length === 0, left.slice(0, 6));
}

console.log('\n==============================');
console.log('v146 aqua-rush-fix 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach(f => console.log(' - ' + f)); process.exit(1); }
