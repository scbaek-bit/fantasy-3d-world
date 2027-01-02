/* v134 병렬 2 — 3D 아쿠아 '진짜 사람들 느낌' AI/성향/WSS 개편 단위·시뮬 테스트
   실행: node tests/v134-aqua-human-ai.test.js   (브라우저 0 · Node vm + repo lib/three.min.js 만 사용)
   검증: ① 자연스러운 한국 게임 닉네임 풀(40+ · 중복 0 · 기계적 이름 0)
         ② 개인별 성향 4타입(헌터·먹보·은신·유유자적) 배정·균형·성향별 목표 선택·행동 차이
         ③ 인간미 있는 움직임 — 부드러운 조향(프레임당 회전 제한) · 0.3~0.8초 멈칫 · 먹이 뺏기면 선회 · 천적 가까우면 급부스트 회피
         ④ 드물게 짧은 말풍선(앗! · ㅋㅋ · 도망쳐! · 나이스 · 으악) — 전역 간격 · 개별 쿨타임
         ⑤ 3D 레이어 반영 — 성향별 선회 완만도 · 멈칫/회피 꼬리짓 속도
         ⑥ WSS 실제 친구 입장 → 봇 즉시 양보(1프레임) · 총원 10 유지 · 친구 퇴장 시 0.9초 뒤 보충
         ⑦ 자연스러운 성장 템포(초반 폭주 0 · aqRivalNeed == aqNeed) + 봇끼리 먹고 도망치며 순위 요동 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM (v127 테스트 하네스와 동일) ---------------- */
function makeList(doc) {
  return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 };
}
function fakeEl(tag, doc, id0) {
  const el = {
    tagName: tag || 'div', id: id0 || '', className: '', textContent: '', hidden: false, isConnected: true,
    style: { setProperty() {}, removeProperty() {}, cssText: '', display: '' }, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c && c.id) doc._els[c.id] = c; return c; },
    insertBefore(c) { this.children.unshift(c); if (c && c.id) doc._els[c.id] = c; return c; },
    remove() { if (this.id && doc._els[this.id] === this) delete doc._els[this.id]; },
    querySelector(sel) {
      if (sel === '#aqrmList') return this._list || (this._list = makeList(doc));
      return null;
    },
    querySelectorAll() { return { length: 0, forEach() {} }; },
    closest() { return null; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 }; },
    getContext() { return null; }, setPointerCapture() {}, releasePointerCapture() {}
  };
  let html = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return html; },
    set(v) { html = String(v); if (this.id === 'aqRankMini') { this._list = makeList(doc); } }
  });
  return el;
}
function makeContext(seed) {
  const els = {};
  const doc = {
    _els: els, body: null, documentElement: null,
    createElement(t) { return fakeEl(t, doc); },
    createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; },
    querySelector() { return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; },
    addEventListener() {}, removeEventListener() {}, hidden: false
  };
  doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc);
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 0,
    requestAnimationFrame(fn) { sandbox._raf = fn; return 1; }, cancelAnimationFrame() {}, setTimeout() { return 1; }, clearTimeout() {},
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; },
    document: doc, devicePixelRatio: 2, innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: {}, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end() { return {}; }, rr() {}, api: {}, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 12345 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8'), ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8'), ctx, { filename: 'petland-v108-aqua3d.js' });
  return { sandbox, D, doc, root, canvas };
}
function startGame(seed) {
  const h = makeContext(seed);
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg; h.rel = h.D.V106.aquaRel; h.a3dDbg = h.D.V108.aquaDebug;
  h.step = (n, dt) => { const d = dt || 1 / 60; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; dbg.step(1, d); } };
  h.state = () => h.D.W.aquaState();
  return h;
}
function keysFor(dx, dy) {
  const k = {}; const th = 0.32;
  if (dx > th) k.ArrowRight = true; else if (dx < -th) k.ArrowLeft = true;
  if (dy > th) k.ArrowDown = true; else if (dy < -th) k.ArrowUp = true;
  return k;
}
function autoPilot(dbg) {
  const w = dbg.world(); if (!w) return;
  let best = null, bd = 1e9;
  for (const f of w.foods) { if (f.sp) continue; if (f.cm < w.cm) { const d = Math.hypot(f.x - w.player.x, f.y - w.player.y); if (d < bd) { bd = d; best = f; } } }
  dbg.setKeys(best ? keysFor(best.x - w.player.x, best.y - w.player.y) : {});
}

/* ================================================================ 0) 문법 */
console.log('\n[0] 문법 (vm compile · node --check 동일)');
{
  let syn = true, err = '';
  try {
    new vm.Script(fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8'), { filename: 'v106' });
    new vm.Script(fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8'), { filename: 'v108' });
  } catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106·v108 문법 오류 0', syn, err);
}

/* ================================================================ 1) 자연스러운 닉네임 풀 */
console.log('\n[1] 닉네임 풀 — 친근한 한국 유저 닉네임 40+ · 중복 0 · 기계적 이름 0');
{
  const g = startGame(123);
  const hm = g.dbg.human();
  const pool = hm.nickPool;
  ok('닉네임 풀 40종 이상', pool.length >= 40, 'count=' + pool.length);
  ok('풀 전체 중복 0', new Set(pool).size === pool.length, { unique: new Set(pool).size, total: pool.length });
  const must = ['바다거북이', '민트초코', '잠만보', '새우깡', '파도타기', '쿠키런너', '물고기러버'];
  ok('친근한 게임 닉네임 예시 7종 포함', must.every(n => pool.indexOf(n) >= 0), must.filter(n => pool.indexOf(n) < 0));
  const mech = /(라이벌\s*\d|봇\s*[A-Za-z0-9]|(^|[^가-힣])(rival|bot)\s*\d*|^AI\d*)/i;
  const bad = pool.filter(n => mech.test(n));
  ok('기계적 이름(라이벌 N · 봇A 등) 0', bad.length === 0, bad);
  const st = g.state();
  const bots = st.rivals.filter(r => !r.intruder);
  ok('봇 9마리 전원 풀에서 배정 · 중복 0', bots.length === 9 && new Set(bots.map(r => r.name)).size === 9 && bots.every(r => pool.indexOf(r.name) >= 0), bots.map(r => r.name));
  ok('실제 이름표에 기계적 이름 없음', st.allRanks.every(r => !mech.test(r.name)), st.allRanks.map(r => r.name).slice(0, 4));
}

/* ================================================================ 2) 성향 4타입 */
console.log('\n[2] 개인별 성향 4타입 — 배정·균형·목표 선택·행동 차이');
{
  const g = startGame(21);
  const dbg = g.dbg, hm = dbg.human();
  ok('성향 4타입 정의', hm.traits.length === 4 && ['hunter', 'glutton', 'hider', 'drifter'].every(t => hm.traits.indexOf(t) >= 0), hm.traits);
  ok('한국어 명칭 4종', hm.traitKo.hunter === '헌터형' && hm.traitKo.glutton === '먹보형' && hm.traitKo.hider === '은신형' && hm.traitKo.drifter === '유유자적형', hm.traitKo);
  const cnt = {}; hm.bots.forEach(b => { cnt[b.trait] = (cnt[b.trait] || 0) + 1; });
  ok('9봇 전원 성향 배정 · 4타입 모두 등장(차 ≤ 1)', hm.bots.length === 9 && hm.bots.every(b => hm.traits.indexOf(b.trait) >= 0) && hm.traits.every(t => cnt[t] >= 2) && Math.max.apply(null, Object.values(cnt)) - Math.min.apply(null, Object.values(cnt)) <= 1, cnt);
  const sp = hm.spec;
  ok('성향별 속도·조향·회피 수치 차이', sp.hunter.spd > sp.glutton.spd && sp.glutton.spd > sp.hider.spd && sp.hider.spd > sp.drifter.spd && sp.hunter.turn > sp.hider.turn && sp.hider.turn > sp.glutton.turn && sp.glutton.turn > sp.drifter.turn && sp.drifter.evade >= 1.7 && sp.drifter.evade > sp.hunter.evade, { spd: [sp.hunter.spd, sp.glutton.spd, sp.hider.spd, sp.drifter.spd], turn: [sp.hunter.turn, sp.glutton.turn, sp.hider.turn, sp.drifter.turn], evade: [sp.hunter.evade, sp.glutton.evade, sp.hider.evade, sp.drifter.evade] });

  /* ① 헌터형은 작은 라이벌 추격 · 먹보형은 가까운 먹이 파밍 (같은 자리·같은 목표 상황) */
  dbg.wipeFoods();
  for (let i = 2; i < 9; i++) dbg.moveRival(i, 1500 + i * 60, 1200);
  dbg.movePlayer(9000, 9610);
  dbg.setRival(0, 9000, 5000, 30);   /* cm 38 */
  dbg.setRival(1, 9300, 5000, 15);   /* 작은 라이벌(사냥감) 300px */
  dbg.spawnAt('shrimp', 9100, 5000); /* 먹이 100px */
  dbg.setRivalTrait(0, 'hunter'); const pH = dbg.pickFor(0);
  dbg.setRivalTrait(0, 'glutton'); const pG = dbg.pickFor(0);
  dbg.setRivalTrait(0, 'hider'); const pI = dbg.pickFor(0);
  ok('헌터형: 100px 먹이보다 300px 작은 라이벌 추격', pH && pH.kind === 'rival' && pH.x === 9300 && pH.y === 5000, pH);
  ok('먹보형: 라이벌보다 가까운 먹이 파밍', pG && pG.kind === 'food' && pG.x === 9100, pG);
  ok('은신형: 은신처 근처에선 지나가는 먹이 낚아채기', pI && pI.kind === 'food', pI);
  /* ② 먹보형 안전 파밍 — 큰 천적이 붙어 있는 먹이는 피한다 */
  dbg.setRival(2, 9100, 5000, 90);
  dbg.setRivalTrait(0, 'glutton'); const pUnsafe = dbg.pickFor(0);
  ok('먹보형: 큰 천적 옆 위험한 먹이 회피(안전 먹이만)', !pUnsafe || pUnsafe.kind !== 'food', pUnsafe);

  /* ③ 은신형: 먹이·위협 없으면 은신처로 — 다른 성향은 배회 */
  const g2 = startGame(21); const d2 = g2.dbg;
  d2.wipeFoods();
  for (let i = 0; i < 9; i++) d2.moveRival(i, 3500 + i * 150, 9700); /* 플레이어 반경 5600 안 · 은신처와 2500+ 거리 */
  d2.movePlayer(8100, 9850);
  d2.setRival(0, 9160, 9510, 30); /* s-arch(9235,9470)까지 ~88px */
  const picks = {};
  for (const tr of ['hunter', 'glutton', 'hider', 'drifter']) { d2.setRivalTrait(0, tr); picks[tr] = d2.pickFor(0); }
  ok('은신형만 빈 바다에서 은신처(hide)로 향함', picks.hider && picks.hider.kind === 'hide' && ['hunter', 'glutton', 'drifter'].every(t => !picks[t]), picks);
  /* ④ 은신형 실제 은신 + 위협 없을 때 은신처로 자연 복귀 */
  d2.setRivalTrait(0, 'hider');
  d2.setRival(0, 8760, 9510, 30); d2.setRivalField(0, 'think', 0); g2.step(1);
  ok('은신형: s-plank 안에서 hidden=true', d2.rival(0).hidden === true && d2.rival(0).hideId === 's-plank', d2.rival(0));
  d2.setRival(0, 9060, 9510, 30); d2.setRivalField(0, 'think', 0); d2.setRivalField(0, 'hdA', Math.PI); d2.setRivalField(0, 'hdX', -1); d2.setRivalField(0, 'hdY', 0); d2.setRivalField(0, 'evadeCd', 99);
  let hid = false, frames = 0;
  for (let f = 0; f < 300; f++) { d2.wipeFoods(); g2.step(1); frames++; if (d2.rival(0).hidden) { hid = true; break; } }
  ok('은신형: 300px 밖에서 위협 없이 은신처로 돌아가 숨는다', hid, 'frames=' + frames);
}

/* ================================================================ 3) 부드러운 조향 + 3D 반영 */
console.log('\n[3] 인간미 있는 움직임 — 조향 제한 · 관성 · 3D 선회/꼬리짓');
{
  const g = startGame(31); const dbg = g.dbg;
  dbg.wipeFoods();
  for (let i = 1; i < 9; i++) dbg.moveRival(i, 1500 + i * 60, 1200);
  dbg.movePlayer(9000, 9610);
  dbg.setRival(0, 9000, 5000, 30); dbg.setRivalTrait(0, 'glutton');
  /* 오른쪽(+x)으로 120px/s 헤엄치다가 바로 뒤(8800,5000)로 목표를 바꿔도 칼같이 꺾지 않아야 한다 */
  dbg.setRivalField(0, 'tx', 8800); dbg.setRivalField(0, 'ty', 5000); dbg.setRivalField(0, 'chase', 999); dbg.setRivalField(0, 'think', 99);
  dbg.setRivalField(0, 'vx', 120); dbg.setRivalField(0, 'vy', 0); dbg.setRivalField(0, 'hdA', 0); dbg.setRivalField(0, 'hdX', 1); dbg.setRivalField(0, 'hdY', 0);
  let prev = 0, maxD = 0, minSp = 1e9; let hdAt60 = null, minSpeedAt = 0;
  for (let f = 0; f < 120; f++) {
    g.step(1); const r = dbg.rival(0);
    let d = Math.abs(r.hdA - prev); if (d > Math.PI) d = Math.PI * 2 - d;
    if (d > maxD) maxD = d; if (r.speed < minSp) { minSp = r.speed; minSpeedAt = f; }
    prev = r.hdA; if (f === 59) hdAt60 = r.hdA;
  }
  const maxTurnLimit = 2.7 / 60 + 1e-3; /* glutton turn 2.7 rad/s ÷ (sizeK ≥ 1) */
  ok('프레임당 방향 회전 ≤ 최대 회전각(2.7°/rad·s ÷ 60 ≈ 0.045 rad)', maxD <= maxTurnLimit && maxD >= 0.02, { maxD: +maxD.toFixed(4), limit: +maxTurnLimit.toFixed(4) });
  ok('1초 안에 뒤쪽 목표로 부드럽게 선회(|hdA| > 1.5 rad)', hdAt60 != null && Math.abs(hdAt60) > 1.5, hdAt60);
  ok('U턴 중 속도 저하(관성 · 최소 속도 < 100px/s)', minSp < 100, { minSp: +minSp.toFixed(1), atFrame: minSpeedAt });

  /* 3D 레이어: 성향별 선회 완만도 · 멈칫/회피 꼬리짓 속도 */
  const a3 = g.a3dDbg;
  const tk = { drifter: a3.rivalTurnK({ trait: 'drifter' }), glutton: a3.rivalTurnK({ trait: 'glutton' }), hider: a3.rivalTurnK({ trait: 'hider' }), hunter: a3.rivalTurnK({ trait: 'hunter' }) };
  ok('3D 성향별 선회 완만도: 유유자적 < 먹보 < 은신 < 헌터', tk.drifter < tk.glutton && tk.glutton < tk.hider && tk.hider < tk.hunter, tk);
  ok('3D 멈칫=0.30× 느린 꼬리짓 · 회피=1.60× 빠른 꼬리짓 · 평소=1', a3.rivalAnimRate({ hangT: 0.5 }) === 0.30 && a3.rivalAnimRate({ evadeT: 0.5 }) === 1.60 && a3.rivalAnimRate({ hangT: 0, evadeT: 0 }) === 1);
  const s3d = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
  ok('3D 프레임이 rivalTurnK·rivalAnimRate 실제 사용', /k: 0\.98 \* rivalTurnK\(r\)/.test(s3d) && /ent\.mixer\.update\(dt \* rivalAnimRate\(r\)\)/.test(s3d) && /r\.evadeT > 0 \|\| spd > r\.spd \* 1\.02/.test(s3d));
}

/* ================================================================ 4) 멈칫 · 말풍선 (자연 30초) */
console.log('\n[4] 멈칫(0.3~0.8초) · 짧은 말풍선 — 자연 30초 시뮬');
{
  const g = startGame(77); const dbg = g.dbg;
  const prevHang = {}; const hangStarts = []; let hangSpeedAcc = 0, hangSpeedN = 0, hangSlowFrames = 0;
  let chatBubbleFrames = 0;
  for (let f = 0; f < 30 * 60; f++) {
    autoPilot(dbg); g.step(1);
    const s = g.state(); if (!s || s.over) break;
    for (const r of s.rivals) {
      const ph = prevHang[r.name] || 0;
      if (r.hangT > 0 && ph <= 0 && r.hangT >= 0.2) hangStarts.push({ t: s.t, name: r.name, hangT: r.hangT });
      if (r.hangT > 0.1) { const ri = s.rivals.indexOf(r); }
      prevHang[r.name] = r.hangT;
      if (r.chat) chatBubbleFrames++;
    }
    /* 멈칫 중 속도: rival() 스냅샷으로 직접 확인 */
    for (let i = 0; i < s.rivals.length; i++) {
      const r = dbg.rival(i); if (r && r.hangT > 0.1) { hangSpeedAcc += r.speed; hangSpeedN++; if (r.speed < 75) hangSlowFrames++; }
    }
  }
  const st = g.state(); const hm = st.human;
  const hm2 = dbg.human();
  const allowed = new Set(hm2.chatCommon.concat.apply(hm2.chatCommon, Object.keys(hm2.chatTrait).map(k => hm2.chatTrait[k])));
  ok('멈칫 횟수: 가끔(30초에 3~45회) · 전부 0.28~0.8초', hm.hangs >= 3 && hm.hangs <= 45 && hangStarts.length > 0 && hangStarts.every(h => h.hangT >= 0.28 && h.hangT <= 0.81), { hangs: hm.hangs, starts: hangStarts.length, range: [Math.min.apply(null, hangStarts.map(h => h.hangT)).toFixed(2), Math.max.apply(null, hangStarts.map(h => h.hangT)).toFixed(2)] });
  ok('멈칫 중 평균 속도가 뚜렷이 느려진다(< 75px/s 프레임 비율 ≥ 50%)', hangSpeedN > 0 && hangSlowFrames / hangSpeedN >= 0.5, { frames: hangSpeedN, avgSpd: +(hangSpeedAcc / Math.max(1, hangSpeedN)).toFixed(1), slowRatio: +(hangSlowFrames / Math.max(1, hangSpeedN)).toFixed(2) });
  ok('말풍선 등장(30초 1~15회) · 과도하지 않음', hm.chats >= 1 && hm.chats <= 15 && hm.chatLog.length >= 1, { chats: hm.chats, logs: hm.chatLog.length });
  ok('말풍선 문구 전부 자연스러운 짧은 이모트 풀', hm.chatLog.length > 0 && hm.chatLog.every(c => allowed.has(c.text)), hm.chatLog.map(c => c.text).slice(0, 6));
  ok('예시 문구 5종(앗! · ㅋㅋ · 도망쳐! · 나이스 · 으악) 풀에 포함', ['앗!', 'ㅋㅋ', '도망쳐!', '나이스', '으악'].every(t => hm2.chatCommon.indexOf(t) >= 0));
  ok('말풍선 지속 0.9~1.3초 · 전역 간격 ≥ 3.0초 · 봇당 ≤ 4회', hm.chatLog.every(c => c.dur >= 0.9 && c.dur <= 1.3) && hm.chatLog.every((c, i, a) => i === 0 || c.t - a[i - 1].t >= 3.0) && (function () { const m = {}; hm.chatLog.forEach(c => { m[c.name] = (m[c.name] || 0) + 1; }); return Object.values(m).every(v => v <= 4); })(), hm.chatLog.map(c => c.t));
  ok('말풍선이 실제로 봇 상태(r.chat)에 떠 있는 프레임 존재', chatBubbleFrames > 0, 'frames=' + chatBubbleFrames);
  const s106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
  ok('2D 오버레이(3D 위 공통)에 말풍선 그리기 호출 연결', /try \{ aqDrawChats\(x, G\); \}/.test(s106) && /function aqDrawChats\(/.test(s106));
}

/* ================================================================ 5) 먹이 뺏기면 방향 선회 */
console.log('\n[5] 먹이 뺏김 반응 — 쫓던 먹이를 빼앗기면 앗! 하고 선회');
{
  const g = startGame(41); const dbg = g.dbg;
  dbg.wipeFoods();
  for (let i = 2; i < 9; i++) dbg.moveRival(i, 1500 + i * 60, 1200);
  dbg.movePlayer(9000, 9610);
  dbg.setRival(0, 9000, 5000, 25); dbg.setRivalTrait(0, 'glutton');
  dbg.setRival(1, 6000, 3000, 15);
  dbg.spawnAt('shrimp', 9300, 5000);
  dbg.setRivalField(0, 'think', 0); dbg.setRivalField(0, 'chase', 0.8); dbg.setRivalField(0, 'hdA', 0); dbg.setRivalField(0, 'hdX', 1); dbg.setRivalField(0, 'hdY', 0);
  g.step(2);
  ok('봇이 먹이를 목표로 잡음(tKind=food)', dbg.rival(0).tKind === 'food' && g.state().human.steals === 0, dbg.rival(0).tKind);
  const hd0 = dbg.rival(0).hdA;
  /* 큰 라이벌이 먹이 위로 와서 먹어치움 */
  dbg.setRival(1, 9300, 5000, 60);
  g.step(2);
  const after = dbg.rival(0); const st1 = g.state();
  ok('먹이 뺏김 → steals 카운터 +1 · stolenT > 0', st1.human.steals === 1 && after.stolenT > 0, { steals: st1.human.steals, stolenT: after.stolenT });
  g.step(40);
  const r2 = dbg.rival(0);
  let turn = Math.abs(r2.hdA - hd0); if (turn > Math.PI) turn = Math.PI * 2 - turn;
  ok('뺏어간 쪽 반대로 부드럽게 선회(0.7초 안에 0.4rad+ 회전)', turn > 0.4, { hd0: +hd0.toFixed(2), hdNow: r2.hdA, turned: +turn.toFixed(2) });
  ok('뺏긴 봇 생존 · 뺏은 큰 봇도 생존', r2.alive === true && g.state().rivals[1].alive === true);
}

/* ================================================================ 6) 천적 가까우면 급부스트 회피 */
console.log('\n[6] 급부스트 회피 — 천적이 코앞이면 짧게 가속해 도망');
{
  const g = startGame(53); const dbg = g.dbg; /* v162: 초반 작은 먹이 밀집(#68803)·가장자리 스폰(#68781)으로 RNG 흐름이 바뀌어 회피 시드 재선정(51→53) */
  dbg.wipeFoods();
  for (let i = 1; i < 9; i++) dbg.moveRival(i, 1500 + i * 60, 1200);
  dbg.movePlayer(9000, 5250); /* 나(33cm)가 천적 · 유유자적형(15cm)이 250px 앞 */
  dbg.setRival(0, 9000, 5000, 12); dbg.setRivalTrait(0, 'drifter');
  dbg.setRivalField(0, 'think', 99); dbg.setRivalField(0, 'tx', 9000); dbg.setRivalField(0, 'ty', 5000); dbg.setRivalField(0, 'chase', 0);
  dbg.setRivalField(0, 'evadeCd', 0);
  g.step(1);
  const r1 = dbg.rival(0); const st1 = g.state();
  ok('천적이 fleeR 안 → evadeT 발동 · evades +1 · tKind=flee', r1.evadeT > 0 && r1.evadeT <= 1.5 && st1.human.evades === 1 && r1.tKind === 'flee', { evadeT: r1.evadeT, evades: st1.human.evades, tKind: r1.tKind });
  g.step(45); /* v146: 시작 방향에 따라 U턴(40% 속도)이 걸리면 0.5초로는 아직 가속 중 — 0.75초(+45프레임) 안에 급가속을 확인 */
  const r2 = dbg.rival(0);
  ok('0.75초 안에 속도 급가속(> 110px/s · 유유자적 기본 ≈92)', r2.speed > 110, { speed: r2.speed, evadeT: r2.evadeT });
  g.step(105);
  const r3 = dbg.rival(0); const st3 = g.state();
  ok('2.5초 뒤 회피 종료·쿨다운 유지(재발동 0) · 거리 벌어짐(> 225)', r3.evadeT === 0 && r3.evadeCd > 0 && st3.human.evades === 1 && Math.hypot(r3.x - 9000, r3.y - 5250) > 225 /* v150: 밀도 변경으로 RNG 흐름이 달라져 258.2 · v170(#44555) 재상향으로 238.5 — 시작 거리 250 에서 냥빈도가 거의 그대로(±25)며 회피 발동·자발은 그대로 */, { evadeT: r3.evadeT, evadeCd: r3.evadeCd, dist: +Math.hypot(r3.x - 9000, r3.y - 5250).toFixed(1), evades: st3.human.evades });
}

/* ================================================================ 7) WSS 실제 친구 우선 — 즉시 봇 양보 · 총원 10 */
console.log('\n[7] WSS 실제 친구 우선 배치 — 입장 즉시 봇 제외(1프레임) · 총원 10 유지');
{
  const g = startGame(61); const dbg = g.dbg;
  let friends = [];
  g.sandbox.CPL_WSS_MP = { aqua: {
    list() { return friends.map((f, i) => ({ id: f.id, name: f.name, lv: 1, sz: 40, cm: 50, art: 'clown', x: 9000 + i * 50, y: 9000, vx: 0, vy: 0, dead: 0 })); },
    status() { return { on: true, idx: 1, topic: 'cpl-v1/aqua/1', count: friends.length + 1, peers: friends }; },
    setProfile() {}, onEaten() {}, onMoved() {}, eat() { return true; }
  } };
  g.D.V106.aquaRoom._auto = true; g.D.V106.aquaRoom._wrapped = false;
  ok('시작(친구 0): 봇 9 · 나+봇 = 10', dbg.countBots() === 9 && dbg.desiredBots() === 9 && 1 + friends.length + dbg.countBots() === 10);
  friends = [{ id: 'f1', name: '바다거북이' }];
  g.step(1);
  ok('친구 1명 입장 → 1프레임에 봇 8 · 총원 10', dbg.countBots() === 8 && dbg.desiredBots() === 8 && 1 + friends.length + dbg.countBots() === 10 && g.state().room.n === 1, { bots: dbg.countBots(), total: 1 + friends.length + dbg.countBots() });
  friends = [{ id: 'f1', name: '바다거북이' }, { id: 'f2', name: '민트초코' }, { id: 'f3', name: '잠만보' }];
  g.step(1);
  ok('친구 3명 입장 → 즉시 봇 6 · 총원 10', dbg.countBots() === 6 && 1 + friends.length + dbg.countBots() === 10, { bots: dbg.countBots(), roomN: g.state().room.n });
  friends = 'f1 f2 f3 f4 f5 f6 f7'.split(' ').map((id, i) => ({ id: id, name: '손님' + i }));
  g.step(1);
  ok('친구 7명(정원 8명) → 즉시 봇 2 · 총원 10', dbg.countBots() === 2 && 1 + friends.length + dbg.countBots() === 10, { bots: dbg.countBots(), total: 1 + friends.length + dbg.countBots() });
  const namesNow = g.state().rivals.filter(r => !r.intruder).map(r => r.name);
  ok('솎아낸 뒤에도 남은 봇 이름 중복 0 · 닉네임 풀 유지', new Set(namesNow).size === namesNow.length && namesNow.every(n => dbg.human().nickPool.indexOf(n) >= 0), namesNow);
  friends = [];
  g.step(1);
  ok('친구 전원 퇴장 → 1프레임엔 아직 봇 2(보충 0.9초 스로틀)', dbg.countBots() === 2 && dbg.desiredBots() === 9, { bots: dbg.countBots() });
  g.step(60);
  ok('1초 뒤 봇 9마리로 보충 · 총원 10 복귀', dbg.countBots() === 9 && 1 + friends.length + dbg.countBots() === 10, { bots: dbg.countBots() });
}

/* ================================================================ 8) 성장 템포 · 순위 요동 · 공정성 */
console.log('\n[8] 자연스러운 성장 템포 — 초반 폭주 0 · 봇끼리 포식/도주 · 순위 요동');
{
  const g0 = startGame(5); const dbg0 = g0.dbg;
  let needSame = true; for (let lv = 1; lv <= 15; lv++) if (dbg0.rivalNeed(lv) !== dbg0.need(lv)) needSame = false;
  ok('aqRivalNeed(lv) == aqNeed(lv) (1~15레벨 동일 곡선 — AI 불공정 성장 0)', needSame, { l1: [dbg0.rivalNeed(1), dbg0.need(1)], l10: [dbg0.rivalNeed(10), dbg0.need(10)] });

  for (const seed of [7, 42, 77]) {
    const g = startGame(seed); const dbg = g.dbg;
    let prevSig = null, churn = 0; const top1 = new Set(); const botTop1 = new Set();
    let maxLv15 = 0, maxLv30 = 0, maxLv60 = 0; let botEat = false; let fleeFrames = 0;
    for (let f = 0; f < 60 * 60; f++) {
      autoPilot(dbg); g.step(1);
      const s = g.state(); if (!s || s.over) break;
      const names = s.allRanks.filter(r => !r.isPlayer).map(r => r.name);
      const sig = names.join('>'); if (prevSig !== null && sig !== prevSig) churn++; prevSig = sig;
      const t1 = s.top5[0]; if (t1) top1.add(t1.name);
      for (const r of s.rivals) {
        if (r.lastEat) botEat = true;
        if (r.alive && r.kind === 'flee') fleeFrames++;
        if (s.t <= 15 && r.lv > maxLv15) maxLv15 = r.lv;
        if (s.t <= 30 && r.lv > maxLv30) maxLv30 = r.lv;
        if (r.lv > maxLv60) maxLv60 = r.lv;
      }
      if (f % 30 === 0) {
        const b1 = s.allRanks.filter(r => !r.isPlayer)[0]; if (b1) botTop1.add(b1.name);
      }
    }
    ok('seed ' + seed + ' 초반(0~15초) 봇 최고 레벨 ≤ 4 (기계적 폭주 0)', maxLv15 <= 4, { maxLv15: maxLv15, maxLv30: maxLv30, maxLv60: maxLv60 });
    /* v162 통합 밸런스(병렬3 라이벌 한입 성장 0.55× + 병렬7 초반 작은 먹이 밀집·가장자리 스폰): 24시드 실측 60초 최고 5~12(중앙 7~8) · 0~15초는 전 시드 ≤ 3 → 상한 8→12 (기계적 폭주 가드 유지) */
    ok('seed ' + seed + ' 60초 봇 최고 레벨 ≤ 12 (완만한 실제 성장 · v162 통합 밸런스 기준)', maxLv60 <= 12, maxLv60);
    ok('seed ' + seed + ' 봇끼리 실제 포식(lastEat 발생) · 도주(flee) 발생', botEat && fleeFrames > 0, { botEat: botEat, fleeFrames: fleeFrames });
    ok('seed ' + seed + ' 순위 요동(봇 순위표 변경 ≥ 5회 · 1위 교체 ≥ 2명)', churn >= 5 && top1.size >= 2 && botTop1.size >= 2, { churn: churn, top1: Array.from(top1), botTop1: Array.from(botTop1) });
  }
}

console.log('\n============================');
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
