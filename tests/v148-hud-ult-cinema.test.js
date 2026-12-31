/* v148 병렬 2 — HP/MP 상단 이동 + ULT 3단계 시네마틱 + 펼친 상단 카드 1줄 정렬 단위 테스트
   실행: node tests/v148-hud-ult-cinema.test.js   (Node + 가짜 DOM · 브라우저/Chromium 미사용)
   검증:
   A. 문법 · 파일 · index.html 로드 순서 · SAVE_KEY/SAVE_VERSION 불변 · 링 0 · 무접촉 파일 존재
   B. 3단계 타임라인 수치(전조 0.38 · 폭발 0.15 · 히트스탑 0.08 · 여운 0.65 · 총 1.26s · 도약 1.8~2.4m · 줌 0.88 · trauma²)
   C. 순수 함수 — phaseAt 경계 · poseAt(웅크림→도약→내려찍기→착지 스쿼시) · shakeAt(Roll 0 · trauma²) · fovK
   D. CSS/텍스트 — HP/MP 상단 고정(접힘) · 카드 2행(펼침) · 5행 1줄 수직 중앙 정렬 · '광장 N · M/8명' · 카드 폭 390/360 검산 · v148 시네마틱 페이즈
   E. 런타임(vm + 가짜 DOM + V144VFX 스텁) — cast → 전조(도약·수렴 오라·차징음) → 임팩트(0.38s: V144 ultimate·충격파·아크·낙뢰·trauma 1·hitstop) → 착지 포즈 → 여운 → 0.95s 오버레이 오프·카메라 원복 → 1.26s 종료 · 12직업 전수 · 래퍼(3D 포즈·카메라) · hold
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const MOD = read('js/petland-v148-ult-cinema.js');
const SKILLS = read('js/petland-v143-skills.js');
const WSS = read('js/petland-wss-mp.js');
const CSS = read('style-v148-hud-ult.css');
const HTML = read('index.html');
const CORE = read('js/petland-v96-core.js');
const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const CLIPS = ['Idle', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Spin', 'Block', 'Blocking', 'Cheer', 'Death_A', 'Dodge_Backward', 'Dodge_Forward', 'Hit_A', 'Interact', 'Jump_Full_Short', 'Jump_Idle', 'Jump_Land', 'PickUp', 'Running_A', 'Running_B', 'Spellcast_Raise', 'Spellcast_Shoot', 'Spellcasting', 'Throw', 'Use_Item', 'Walking_A', 'Walking_B', 'Walking_C', 'CPL_CrossbowShot'];

/* ================================================================ A) 문법 · 파일 · 로드 순서 */
console.log('\n=== [A] 문법 · 파일 · 로드 순서 · 불변 · 링 0 ===');
{
  let syn = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P('js/petland-v148-ult-cinema.js')], { stdio: 'pipe' }); } catch (e) { syn = false; msg = String(e.stderr || e).slice(0, 200); }
  ok('node --check js/petland-v148-ult-cinema.js', syn, msg);
  let syn2 = true, msg2 = '';
  try { execFileSync(process.execPath, ['--check', P('js/petland-v143-skills.js')], { stdio: 'pipe' }); } catch (e) { syn2 = false; msg2 = String(e.stderr || e).slice(0, 200); }
  ok('node --check js/petland-v143-skills.js (ULT 위임 수정)', syn2, msg2);
  ok('신규 파일 존재 — js/petland-v148-ult-cinema.js · style-v148-hud-ult.css · tests/v148-hud-ult-cinema.test.js', fs.existsSync(P('js/petland-v148-ult-cinema.js')) && fs.existsSync(P('style-v148-hud-ult.css')) && fs.existsSync(P('tests/v148-hud-ult-cinema.test.js')) && MOD.length > 8000 && CSS.length > 2000);
  ok('index.html — style-v148-hud-ult.css 가 v144-title-hud.css 뒤(내 override 가 뒤) · v144-cafe.css 앞(기존 헤드 통합 순서 테스트 보존)', HTML.indexOf('style-v148-hud-ult.css?v=149') > HTML.indexOf('style-v144-title-hud.css?v=149') && HTML.indexOf('style-v148-hud-ult.css?v=149') < HTML.indexOf('style-v144-cafe.css?v=149'));
  ok('index.html — petland-v148-ult-cinema.js 가 v144-true3d-vfx 다음 · v143-skills 앞', (() => { const a = HTML.indexOf('js/petland-v144-true3d-vfx.js'); const b = HTML.indexOf('js/petland-v148-ult-cinema.js?v=149'); const c = HTML.indexOf('js/petland-v143-skills.js'); return a >= 0 && b > a && c > b; })());
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
  ok('무접촉 파일 존재(수정 안 함) — petland-v106-games.js · petland-v108-aqua3d.js · manifest.json', ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'manifest.json'].every((f) => fs.existsSync(P(f))));
  ok('새 모듈에 평면 링 0 — RingGeometry · fx.ring( · FX.rings · ctx.arc 없음', MOD.indexOf('RingGeometry') < 0 && !/\.ring\s*\(/.test(MOD) && MOD.indexOf('ctx.arc') < 0 && MOD.indexOf('FX.rings') < 0);
  ok('v143-skills 위임 — castUlt 안 V148ULT.begin → 레거시(ultVfx·slot:ult 반환) 유지 (기존 테스트 호환)', /function castUlt[\s\S]*?CV\.begin\(\{[\s\S]*?ultVfx\(Fd, cls, def, p, col\)[\s\S]*?return \{ ok: true, slot: 'ult'/.test(SKILLS));
  ok('v143-skills tick — V148ULT.update(dt) 호출(hold 시 정지) · ultOverlay 0.95s 해제', SKILLS.indexOf('C148 && C148.update && !C148.hold') >= 0 && SKILLS.indexOf("later(0.95, () => { try { el.classList.remove('on'); } catch (e) {} });") >= 0);
}

/* ================================================================ B) 타임라인 수치 (정적 파싱) */
console.log('\n=== [B] 3단계 타임라인 수치 ===');
{
  const m = MOD.match(/var TL = U\.TIMELINE = (\{[\s\S]*?\n  \});/);
  let TL = null; try { TL = new Function('return (' + m[1] + ')')(); } catch (e) {}
  ok('TIMELINE 파싱', !!TL);
  ok('① 전조 anticipation 0.38s', TL && TL.anticipation === 0.38);
  ok('② 폭발 impact 0.15s + 히트스탑 hitstop 0.08s', TL && TL.impact === 0.15 && TL.hitstop === 0.08);
  ok('③ 여운 recovery 0.55~0.75s (0.65)', TL && TL.recovery >= 0.55 && TL.recovery <= 0.75 && TL.recovery === 0.65);
  ok('총 길이 1.1~1.35s (1.26s) · impactAt=0.38 · landAt=0.53 · overlayOffAt=0.95 · zoomBackEnd=0.93(≤1.0s)',
    TL && TL.total >= 1.1 && TL.total <= 1.35 && Math.abs(TL.total - 1.26) < 1e-9 && TL.impactAt === 0.38 && TL.landAt === 0.53 && TL.overlayOffAt === 0.95 && TL.zoomBackEnd <= 1.0 && TL.zoomBackEnd > TL.landAt);
  ok('타임라인 합 = 0.38+0.15+0.08+0.65 = total', TL && Math.abs((TL.anticipation + TL.impact + TL.hitstop + TL.recovery) - TL.total) < 1e-9);
  ok('도약 높이 1.8~2.4m · 줌 -12%(0.88) · FOV 당김 7° · shakeMax 0.030rad · 감쇠 0.62s', TL && TL.jumpMin >= 1.8 && TL.jumpMax <= 2.4 && TL.zoomIn === 0.88 && TL.fovKick === 7 && TL.shakeMax > 0.02 && TL.shakeMax < 0.05 && TL.shakeDur >= 0.5 && TL.shakeDur <= 0.8);
  const cm = MOD.match(/var CLS_CFG = U\.CLS_CFG = (\{[\s\S]*?\n  \});/);
  let CFG = null; try { CFG = new Function('return (' + cm[1] + ')')(); } catch (e) {}
  ok('CLS_CFG 12직업 전수 · 도약 1.8~2.4m · 착지 포즈 클립이 보유 KayKit 클립', !!CFG && CLASSES.every((c) => CFG[c] && CFG[c].jump >= 1.8 && CFG[c].jump <= 2.4 && CLIPS.indexOf(CFG[c].pose) >= 0), CFG ? CLASSES.map((c) => c + ':' + CFG[c].jump) : null);
  ok('knight 대표 성십자 심판 — jump 2.2 · pose Block', CFG && CFG.knight.jump === 2.2 && CFG.knight.pose === 'Block');
  ok('trauma² 쉐이크 — shakeAt 에서 tr*tr · Roll 0 (e.z 미변경)', MOD.indexOf('var amp = tr * tr * TL.shakeMax') >= 0 && MOD.indexOf('roll: 0') >= 0 && MOD.indexOf('_eul.y += sh.yaw; _eul.x += sh.pitch;') >= 0 && MOD.indexOf('_eul.z') < 0);
  ok('3D 포즈 적용 — group.position.y += lift · scale *= sx/sy · rotation.x += lean · Roll(z) 미변경', MOD.indexOf('h.group.position.y += p.lift;') >= 0 && MOD.indexOf('h.group.scale.y *= p.sy;') >= 0 && MOD.indexOf('h.group.rotation.x += p.lean;') >= 0 && MOD.indexOf('group.rotation.z') < 0);
}

/* ================================================================ C) 순수 함수 */
console.log('\n=== [C] phaseAt · poseAt · shakeAt · fovK ===');
function loadPure() {
  const sandbox = { console, Math, JSON, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, setTimeout() { return 0; }, innerWidth: 390, innerHeight: 844, document: { getElementById() { return null; }, querySelector() { return null; }, addEventListener() {}, body: { classList: { contains() { return false; } } }, documentElement: { style: { setProperty() {} } } } };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox; sandbox.CPL = {};
  const ctx = vm.createContext(sandbox);
  vm.runInContext(MOD, ctx, { filename: 'petland-v148-ult-cinema.js' });
  return sandbox.CPL.V148ULT;
}
{
  const U = loadPure();
  ok('모듈 노출 — CPL.V148ULT version 148 · API 전수', U && U.version === 148 && ['begin', 'update', 'poseAt', 'shakeAt', 'fovK', 'phaseAt', 'status', 'cancel', 'syncHudTop'].every((k) => typeof U[k] === 'function'));
  ok('phaseAt 경계 — 0.37 전조 · 0.38 폭발 · 0.53 히트스탑 · 0.61 여운 · 1.26 종료', U.phaseAt(0.37) === 'anticipation' && U.phaseAt(0.38) === 'impact' && U.phaseAt(0.529) === 'impact' && U.phaseAt(0.53) === 'hitstop' && U.phaseAt(0.61) === 'recovery' && U.phaseAt(1.26) === 'done');
  const pc = U.poseAt(0.12, 2.2, false);
  ok('poseAt 0.12s(웅크림 끝) — lift 0 · sy<1 · sx>1 (스쿼시)', pc.lift === 0 && pc.sy < 0.8 && pc.sx > 1.1, pc);
  const p1 = U.poseAt(0.30, 2.2, false), p2 = U.poseAt(0.375, 2.2, false);
  ok('poseAt 도약(0.30~0.375s) — lift 1.8m 이상 상승(2.2m 로 접근) · 상승 중', p1.lift > 1.8 && p1.lift < 2.2 && p2.lift > p1.lift && p2.lift <= 2.2, [p1.lift, p2.lift]);
  const pI = U.poseAt(0.40, 2.2, false), pI2 = U.poseAt(0.50, 2.2, false);
  ok('poseAt 내려찍기(0.38~0.53s) — lift 급강하(0.40 > 0.50) · 0.53 에서 착지 0', pI.lift > pI2.lift && pI2.lift > 0 && U.poseAt(0.53, 2.2, false).lift === 0, [pI.lift, pI2.lift]);
  const pL = U.poseAt(0.53, 2.2, false), pE = U.poseAt(1.2, 2.2, false);
  ok('poseAt 착지(0.53s) — sy 0.70 스쿼시 → 여운 끝(1.2s) 1.0 원복 · lift 0', Math.abs(pL.sy - 0.7) < 1e-6 && pL.sx > 1.15 && Math.abs(pE.sy - 1) < 1e-6 && Math.abs(pE.sx - 1) < 1e-6 && pE.lift === 0 && pE.lean === 0, [pL, pE]);
  const pr = U.poseAt(0.3, 2.2, true);
  ok('reduced-motion — 도약 35% 로 축소', pr.lift < p1.lift * 0.5 && pr.lift > 0);
  const s1 = U.shakeAt({ trauma: 1, t: 0.4 }), s5 = U.shakeAt({ trauma: 0.5, t: 0.4 }), s0 = U.shakeAt({ trauma: 0, t: 0.4 });
  ok('shakeAt — trauma 1 → amp = shakeMax(0.030rad) · trauma 0.5 → 정확히 1/4 (trauma²) · 0 → 0', Math.abs(s1.amp - 0.030) < 1e-12 && Math.abs(s5.amp - 0.030 * 0.25) < 1e-12 && s0.amp === 0, [s1.amp, s5.amp]);
  ok('shakeAt — Roll 절대 0 · yaw/pitch 비영(회전) · 각 성분 ≤ amp', s1.roll === 0 && s1.yaw !== 0 && s1.pitch !== 0 && Math.abs(s1.yaw) <= s1.amp * 1.0001 && Math.abs(s1.pitch) <= s1.amp * 1.0001);
  ok('reduced-motion 쉐이크 0', U.shakeAt({ trauma: 1, t: 0.4, reduced: true }).amp === 0);
  ok('fovK — 0s 0 · 0.38~0.53s 1 · 1.03s 0 (부드러운 원복)', U.fovK(0) === 0 && Math.abs(U.fovK(0.38) - 1) < 1e-9 && Math.abs(U.fovK(0.5) - 1) < 1e-9 && U.fovK(1.04) === 0);
}

/* ================================================================ D) CSS · 텍스트 (HUD 배치) */
console.log('\n=== [D] CSS — HP/MP 상단 이동 · 펼친 카드 1줄 정렬 · 시네마틱 페이즈 ===');
{
  ok('접힘 — #heroHud fixed · left 50% translateX(-50%) · top var(--v148-hp-top, fallback) · bottom auto · 148×26 유지',
    /chips-collapsed #hud #hudTL #heroHud[\s\S]*?position: fixed !important;[\s\S]*?left: 50% !important; right: auto !important;[\s\S]*?top: var\(--v148-hp-top, calc\(max\(22px, calc\(env\(safe-area-inset-top, 0px\) \+ 8px\)\) \+ 48px\)\) !important;[\s\S]*?bottom: auto !important;[\s\S]*?transform: translateX\(-50%\) !important;[\s\S]*?width: 148px !important; max-width: 148px !important; min-width: 148px !important;[\s\S]*?height: 26px !important; min-height: 26px !important; max-height: 26px !important;/.test(CSS));
  ok('접힘 fallback top — safe 0 일 때 70px = 알약 카드 bottom(66) + 4px (겹침 0)', (() => { const pad = Math.max(22, 0 + 8); const top = pad + 48; return top === 70 && top >= 66 + 4; })());
  ok('펼침 — #heroHud 카드 안 2행 정적(grid-row 2 · grid-column 1/-1) · fixed 해제 · 전폭',
    /:not\(\.chips-collapsed\):not\(\.hud-edit\) #hud #hudTL \.v9-tl-col > #heroHud \{\s*position: static !important;[\s\S]*?grid-column: 1 \/ -1 !important; grid-row: 2 !important;[\s\S]*?justify-self: stretch !important; align-self: center !important;/.test(CSS));
  ok('펼친 카드 폭 — min(206px, calc(100vw - 162px))', CSS.indexOf('width: min(206px, calc(100vw - 162px)) !important;') >= 0 && CSS.indexOf('max-width: min(206px, calc(100vw - 162px)) !important;') >= 0);
  ok('행 재배치 — 목표 3행 · 미션 4행 · 광장/코인 5행 · VIP 6행 · 이벤트 7행',
    /#questLine \{\s*grid-column: 1 !important; grid-row: 3 !important;/.test(CSS) && /:is\(#v96FtueSkip,#v96FtueResume\) \{\s*grid-column: 2 !important; grid-row: 3 !important;/.test(CSS) && /#v96StoryChip \{\s*grid-column: 1 \/ -1 !important; grid-row: 4 !important;/.test(CSS) && /#vipChip \{\s*grid-row: 6 !important;/.test(CSS) && /#eventChip \{\s*grid-row: 7 !important;/.test(CSS));
  ok('광장 인원 행 — grid-row 5 · flex · align-items center · flex-wrap nowrap · height 26 · padding 0 4px · 11px/1.25 · nowrap',
    /#v103PubPill \{\s*grid-column: 1 !important; grid-row: 5 !important;[\s\S]*?display: flex !important; flex-direction: row !important; align-items: center !important;[\s\S]*?flex-wrap: nowrap !important;[\s\S]*?height: 26px !important; min-height: 26px !important; max-height: 26px !important;[\s\S]*?font-size: 11px !important;[\s\S]*?line-height: 1\.25 !important;/.test(CSS));
  ok('초록 라이브 점 — #v103PubPill::before 7px 원형 #22C55E', /#v103PubPill::before \{\s*content: '' !important;[\s\S]*?width: 7px !important; height: 7px !important;[\s\S]*?border-radius: 50% !important;[\s\S]*?background: #22C55E !important;/.test(CSS));
  ok('코인·간식 행 — grid-column 2 · grid-row 5 · align-self center · flex nowrap · height 26 · justify-content flex-end · margin 0 10px 0 4px',
    /#coinChip \{\s*grid-column: 2 !important; grid-row: 5 !important;[\s\S]*?justify-self: end !important; align-self: center !important;[\s\S]*?display: inline-flex !important; flex-direction: row !important; align-items: center !important; justify-content: flex-end !important; flex-wrap: nowrap !important;[\s\S]*?height: 26px !important; min-height: 26px !important; max-height: 26px !important;[\s\S]*?margin: 0 10px 0 4px !important;/.test(CSS));
  ok('두 박스 같은 행·같은 높이(26)·양쪽 align-self center → 수직 중앙 정렬 (390·360 공통)', CSS.indexOf('#v103PubPill') >= 0 && (CSS.match(/height: 26px !important; min-height: 26px !important; max-height: 26px !important;/g) || []).length >= 3);
  /* 폭 검산 — 390·360 모두 1줄 (광장 인원 텍스트 ≈ 86px + 점 7 + gap 5 + 패딩 8 = 106px) */
  const need = 106, coinCol = 66 + 14; /* coinChip 66 + margin 14 */
  const colW = (vw) => Math.min(206, vw - 162);
  const pillW = (vw) => colW(vw) - coinCol;
  ok('390·360 — 광장 인원 칸 ≥ 106px (1줄 보장 · 줄바꿈 0) · 카드 오른쪽 ≤ hudTR 왼쪽(307/277) - 8px',
    pillW(390) >= need && pillW(360) >= need && 66 + colW(390) <= 307 - 8 && 66 + colW(360) <= 277 - 8, { p390: pillW(390), p360: pillW(360), col360: colW(360), right360: 66 + colW(360) });
  ok("펼침 — '공용 N번' 표기 제거 · wss-mp '광장 N · M/8명' 형식", WSS.indexOf("'광장 ' + room.idx + ' · ' + total + '/' + CFG.MAX_ROOM + '명'") >= 0 && WSS.indexOf("'광장 ' + room.idx + ' · 재연결…'") >= 0 && WSS.indexOf("'방 ' + room.code + ' · ' + total + '/' + CFG.MAX_ROOM + '명'") >= 0 && !/txt = .*'공용 /.test(WSS));
  ok('시네마틱 페이즈 CSS — v148-cine 바 58px · v148-impact 비네트 1 · 이름 1.14배 · v148-recovery 비네트 .5', CSS.indexOf('#v143UltFx.v148-cine.on .v143-cine.top { height: 58px !important; opacity: .88 !important; }') >= 0 && CSS.indexOf('#v143UltFx.v148-impact .v143-ult-vig { opacity: 1 !important;') >= 0 && CSS.indexOf('#v143UltFx.v148-impact .v143-ult-name { transform: translate(-50%, -50%) scale(1.14) !important;') >= 0 && CSS.indexOf('#v143UltFx.v148-recovery .v143-ult-vig { opacity: .5 !important;') >= 0);
  ok('기존 파일 무수정 유지 — style-v143-multiskill.css · style-v144-title-hud.css 의 heroHud 하단 규칙 그대로(기존 테스트 호환)', read('style-v144-title-hud.css').indexOf('bottom: max(30px, calc(env(safe-area-inset-bottom, 0px) + 24px)) !important;') >= 0 && read('style-v143-multiskill.css').indexOf('left: 50% !important; right: auto !important; top: auto !important;') >= 0);
}

/* ================================================================ E) 런타임 (vm + 가짜 DOM) */
console.log('\n=== [E] 런타임 — cast → 3단계 타임라인 → 종료 ===');
function fakeStyle() { const p = {}; return { setProperty(k, v) { p[k] = String(v); }, getPropertyValue(k) { return p[k] || ''; }, removeProperty(k) { delete p[k]; }, _p: p }; }
function fakeEl(id) {
  const el = { id: id || '', className: '', textContent: '', hidden: false, title: '', children: [], dataset: {}, attrs: {}, listeners: {}, style: fakeStyle(), _cls: new Set(),
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') { this.className = String(v); this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); } },
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; }, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    setPointerCapture() {}, fire(t, e) { (this.listeners[t] || []).forEach((f) => f(e || { preventDefault() {}, stopPropagation() {} })); } };
  el.classList = { add(c) { el._cls.add(c); el.className = [...el._cls].join(' '); }, remove(c) { el._cls.delete(c); el.className = [...el._cls].join(' '); }, contains(c) { return el._cls.has(c); }, toggle(c, on) { if (on === undefined) on = !el._cls.has(c); if (on) el.classList.add(c); else el.classList.remove(c); return on; } };
  return el;
}
function boot(opts) {
  opts = opts || {};
  const els = {};
  const mk = (id, cls) => { const e = fakeEl(id); if (cls) e.setAttribute('class', cls); els[id] = e; return e; };
  ['btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump', 'btnAttack'].forEach((id) => mk(id));
  mk('skillCdTxt'); mk('skillMpCost'); mk('skillCdTxt2'); mk('skillMpCost2'); mk('skillCdTxt3'); mk('skillMpCost3'); mk('ultCdTxt'); mk('ultTag'); mk('v143UltFx'); mk('v143UltName');
  const quickSlots = [mk('v105Qpotion', 'v105-qslot'), mk('v105Qsnack', 'v105-qslot'), mk('v105Qmp', 'v105-qslot')];
  const doc = { readyState: 'complete', _els: els, getElementById(id) { return els[id] || null; }, querySelector() { return null; }, querySelectorAll(sel) { return sel.indexOf('v105-qslot') >= 0 ? quickSlots : []; }, createElement() { return fakeEl(''); }, addEventListener() {}, body: { children: [], appendChild(c) { this.children.push(c); if (c && c.id) els[c.id] = c; return c; } }, documentElement: { style: fakeStyle() } };
  const played = [], sakPlayed = [], toasts = [], floats = [], hits = [], bursts = [], snd = [];
  const V105 = { MP_MAX: 60, SKILL_MP_COST: 20, _mp: opts.mp == null ? 60 : opts.mp, mp() { return this._mp; }, maxMp() { return 60; }, setMp(v) { this._mp = Math.max(0, Math.min(60, +v || 0)); return this._mp; }, equipped(cls) { const id = (H.hero && H.hero.skillId) || 'sig'; return { id: id, kind: id, ko: id }; }, equipSkill() { return true; }, openSkillSheet() {}, closeSkillSheet() {} };
  /* V144VFX 스텁 — THREE 없이 호출 기록만 (실제 3D 모듈은 브라우저에서 실행) */
  const v144 = { calls: { ultimate: [], shockwave: [], arcs: [], sparks: [], strikes: [] },
    ultimate(scene, o) { this.calls.ultimate.push({ scene: scene, o: o }); return { kind: 'ultimate' }; },
    shockwave(scene, x, z, o) { this.calls.shockwave.push({ x: x, z: z, o: o }); return {}; },
    createArcRibbon(o) { const m = { position: { set() {} }, rotation: { x: 0, y: 0, z: 0, set() {} }, scale: { setScalar() {} }, material: { uniforms: { uOpacity: { value: 1 }, uHead: { value: 1 } }, dispose() {} }, geometry: { dispose() {} }, parent: null }; this.calls.arcs.push({ o: o, m: m }); return m; },
    createSparkBurst(p, c, n) { this.calls.sparks.push({ p: p, c: c, n: n }); },
    strike(scene, a, b, o) { this.calls.strikes.push({ a: a, b: b, o: o }); return {}; },
    update() { return 1; }, clear() {} };
  const D = { V105: V105, V144VFX: v144, app: { mode: 'field' }, game: { hero: { cls: opts.cls || 'knight' } }, HERO_CLASSES: { knight: { color: '#c9d6e8', ko: '전사' } }, SKILL_ICON: { knight: 'kite_shield' }, save() {}, UI: {}, W: {}, Sakuga: { play(scene, fx, o) { sakPlayed.push({ fx: fx, o: o }); }, palForClass() { return 'azure_steel'; } } };
  const heroGroup = { position: { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, scale: { x: 1, y: 1, z: 1, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, rotation: { x: 0, y: 0, z: 0 }, visible: true };
  const hero = { _atkT: 0, _motion: null, cur: 'Idle', acts: {}, group: heroGroup, lastPlay: null, play(n, ts, once) { this.cur = n; this.lastPlay = { n: n, ts: ts, once: once }; played.push(n); }, _hitPunch: 0, _hitPunchT: 0 };
  CLIPS.forEach((n) => { hero.acts[n] = { getClip() { return { duration: 0.8 }; } }; });
  const cam = { fov: 65, updateProjectionMatrix() {}, quaternion: null };
  const Fd = { hero: hero, player: { x: 2, z: -1, facing: 0.4, vx: 0, vz: 0, hp: 80, maxHp: 120 }, skillCd: 0, camDist: 13.6, cam: cam, scene: { add() {}, remove() {} }, fx: { burst(x, y, z, o) { bursts.push({ x: x, y: y, z: z, o: o }); }, ring() {} }, kick: 0, hitstop: 0, flashI: 0, slowmoT: 0, invulnT: 0, heroSquash: 0, heroSquashDir: 0, dodgeT: 0, dodgeVX: 0, dodgeVZ: 0, _atkQueue: [] };
  const W = D.W; W.field = Fd;
  /* 월드 updateField 모사 — 매 프레임 hero.group 위치/스케일을 기본값으로 되돌린다 */
  W.updateField = function () { heroGroup.position.y = 0; heroGroup.scale.set(1, 1, 1); heroGroup.rotation.x = 0; return 'field'; };
  W.heroGear = () => ({ cls: (H.hero && H.hero.cls) || 'knight', atk: 12, skill: '방패 강타', skillCd: 6, skillId: 'sig', skillKind: 'sig' });
  W.faceNearestEnemy = () => null; W.audioWeaponKey = () => 'sword_1handed';
  W.resolveStarterImpact = (scope, shape) => { hits.push({ shape: shape, dmg: scope.dmg }); return { count: 0 }; };
  W.heroFieldSkill = function () { if (V105.mp() < V105.SKILL_MP_COST) return { ok: false, reason: 'mp' }; V105.setMp(V105.mp() - V105.SKILL_MP_COST); Fd.skillCd = 6.0; hero._atkT = 0.6; return { ok: true }; };
  D.UI = { toast(m) { toasts.push(m); }, updateHeroStatus() {}, updateEmotes() {}, floatTextWorld(t) { floats.push(t); }, ICON: {} };
  const H = { hero: D.game.hero };
  const GA = { unlock() {}, click() {}, whoosh(i) { snd.push('whoosh'); }, hit() { snd.push('hit'); }, ult() { snd.push('ult'); }, spell() { snd.push('spell'); }, rest() {}, uiConfirm() {}, uiOpen() {}, thud() { snd.push('thud'); } };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, document: doc, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, matchMedia: () => ({ matches: false }), GameAudio: GA, innerWidth: 390, innerHeight: 844 };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox; sandbox.CPL = D;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(MOD, ctx, { filename: 'petland-v148-ult-cinema.js' });
  vm.runInContext(SKILLS, ctx, { filename: 'petland-v143-skills.js' });
  return { sandbox, D, W, Fd, hero, heroGroup, V105, U: D.V148ULT, V143: D.V143S, els, doc, played, sakPlayed, floats, hits, bursts, snd, v144, cam };
}
{
  const h = boot({});
  const U = h.U, S = h.V143, Fd = h.Fd, V = h.V105;
  ok('boot — V148ULT · V143S 공존 · W.updateField 래퍼 설치 표시(_v148ult)', !!U && !!S && h.W.updateField._v148ult === true);
  V.setMp(60);
  let r = S.cast('ult');
  ok('cast ult — 위임 ok(cinema 148) · MP 60→0 · ultCd 12 · 슬로우/무적/히트스탑/스쿼시',
    r.ok && r.cinema === 148 && V.mp() === 0 && Fd._v143UltCd === 12 && Fd.slowmoT > 0 && Fd.invulnT >= 1.26 && Fd.hitstop >= 0.08 && Fd.heroSquash > 0,
    { r: r, mp: V.mp(), ucd: Fd._v143UltCd, inv: Fd.invulnT });
  ok('전조 시작 — phase anticipation · t 0 · zoom 13.6→11.968(-12%) · 히어로 모션 = ULT 클립 · 시네마틱 .on + v148-cine · 이름 "성십자 심판"',
    U.status().phase === 'anticipation' && U.status().t === 0 && Math.abs(Fd.camDist - 13.6 * 0.88) < 1e-6 && h.hero.cur === '1H_Melee_Attack_Slice_Horizontal' &&
    h.els.v143UltFx.classList.contains('on') && h.els.v143UltFx.classList.contains('v148-cine') && h.els.v143UltName.textContent === '성십자 심판', U.status());
  ok('전조 — 수렴 오라(charge_aura loop 0.4s · follow hero) · 1차 파동 즉시(8.0× · 5.5m) · 임팩트 VFX 는 아직 0',
    h.sakPlayed.some((s) => s.fx === 'charge_aura' && s.o.loop === true && s.o.follow === Fd.player) && h.hits.length === 1 && h.hits[0].dmg === Math.round(12 * 8) && h.hits[0].shape.range === 5.5 && h.v144.calls.ultimate.length === 0 && h.v144.calls.arcs.length === 0);
  ok('전조 — 짧은 차징 사운드(spell) · 3D 수렴 입자 모듈 코드 확인(spawnMotes 18개)', h.snd.indexOf('spell') >= 0 && MOD.indexOf('var MOTE_N = 18;') >= 0 && MOD.indexOf('function spawnMotes(rec)') >= 0);

  /* 0.15s — 무기 치켜듦 */
  for (let i = 0; i < 3; i++) S.tick(0.05);
  ok('0.15s — 도약 시작: 모션 Spellcast_Raise 전환 · whoosh · lift > 0 (poseAt 0.15s)',
    h.hero.cur === 'Spellcast_Raise' && h.snd.indexOf('whoosh') >= 0 && U.poseAt(U.status().t, 2.2, false).lift > 0 && U.status().phase === 'anticipation', { cur: h.hero.cur, t: U.status().t });
  /* 0.35s — 임팩트 직전 */
  for (let i = 0; i < 4; i++) S.tick(0.05);
  ok('0.35s(임팩트 전) — lift 1.8m 이상 · trauma 0 · V144 ultimate/충격파/아크 0 · phase anticipation',
    U.status().phase === 'anticipation' && U.poseAt(U.status().t, 2.2, false).lift >= 1.8 && U.status().trauma === 0 && h.v144.calls.ultimate.length === 0 && h.v144.calls.shockwave.length === 0, U.status());
  ok('래퍼 — W.updateField 호출 시 hero.group.position.y += lift(도약) · scale 스쿼시 적용', (() => { h.W.updateField(0.016, { x: 0, z: 0 }); const lift = U.poseAt(U.status().t, 2.2, false).lift; return Math.abs(h.heroGroup.position.y - lift) < 1e-6 && lift >= 1.8 && Math.abs(h.heroGroup.scale.x - 1) > 0.01; })(), { y: h.heroGroup.position.y, sx: h.heroGroup.scale.x });

  /* 0.40s — 임팩트 */
  S.tick(0.05);
  const st = U.status();
  ok('0.40s 임팩트 — phase impact · trauma 1 · hitstop ≥0.08 · 라이프 1.26 종료 전',
    st.phase === 'impact' && st.trauma === 1 && Fd.hitstop >= 0.08 && st.t > 0.38 && st.t < 0.53, st);
  ok('임팩트 — CPL.V144VFX.ultimate 1회(cls knight · life 0.78) · 3D 아크 충격파 1회 · 3D 참격 아크 리본 3장(무기 잔상) · 낙뢰 2줄기(성십자) · 스파크 2회',
    h.v144.calls.ultimate.length === 1 && h.v144.calls.ultimate[0].o.cls === 'knight' && h.v144.calls.ultimate[0].o.life === 0.78 && h.v144.calls.ultimate[0].o.x === 2 && h.v144.calls.ultimate[0].o.z === -1 &&
    h.v144.calls.shockwave.length === 1 && h.v144.calls.arcs.length === 3 && h.v144.calls.strikes.length === 2 && h.v144.calls.sparks.length === 2,
    { ult: h.v144.calls.ultimate.length, shock: h.v144.calls.shockwave.length, arcs: h.v144.calls.arcs.length, strikes: h.v144.calls.strikes.length, sparks: h.v144.calls.sparks.length });
  ok('임팩트 — 모션 = ULT 내려찍기 클립 복귀 · Sakuga(ko_finisher·ground_slam·slash_cross·critical_hit) · 파티클 버스트 · 타격음(hit+thud)',
    h.hero.cur === '1H_Melee_Attack_Slice_Horizontal' && ['ko_finisher', 'ground_slam', 'slash_cross', 'critical_hit'].every((fx) => h.sakPlayed.some((s) => s.fx === fx)) && h.bursts.length >= 2 && h.snd.indexOf('hit') >= 0 && h.snd.indexOf('thud') >= 0);
  ok('임팩트 — 적 피격 2·3차 파동(0.32× ×2)이 임팩트 프레임에 발동 · 오버레이 v148-impact 펄스',
    h.els.v143UltFx.classList.contains('v148-impact') && (() => { S.tick(0.05); S.tick(0.05); S.tick(0.05); return h.hits.length === 3 && h.hits.filter((x) => x.dmg === Math.round(12 * 8 * 0.32)).length === 2 && h.hits.every((x) => x.shape.range === 5.5); })(), { hits: h.hits.length });

  /* 0.55s — 착지 */
  const tLandNow = U.status().t;
  for (let i = 0; i < 5 && U.status().phase === 'impact'; i++) S.tick(0.05);
  ok('0.55s 착지 — phase hitstop · 착지 포즈 클립 Block(once) · lift 0 · 착지 스쿼시(sy 0.70 → poseAt)',
    U.status().phase === 'hitstop' && h.hero.cur === 'Block' && h.hero.lastPlay.once === true && U.poseAt(U.status().t, 2.2, false).lift === 0, { t: U.status().t, cur: h.hero.cur, last: h.hero.lastPlay });
  for (let i = 0; i < 3; i++) S.tick(0.05);
  const stR = U.status();
  ok('0.70s 여운 — phase recovery · trauma 선형 감쇠(1-(t-0.40)/0.62 ≈ 0.516) · lift 0 · hero._atkT > 0 (포즈 홀드)',
    stR.phase === 'recovery' && Math.abs(stR.trauma - Math.max(0, 1 - (stR.t - 0.40) / 0.62)) < 0.002 && stR.trauma > 0.3 && stR.trauma < 0.9 && stR.lift === 0 && h.hero._atkT > 0, stR);
  ok('여운 — 카메라 원복 곡선: 0.53→0.93s camDist 가 11.968→13.6 사이(부분 복원)', Fd.camDist > 13.6 * 0.88 && Fd.camDist < 13.6, +Fd.camDist.toFixed(3));
  const shakeNow = U.shakeAt(U.active);
  const trRaw = U.active.trauma;
  ok('여운 — trauma² 쉐이크: amp = trauma² × 0.030 · Roll 0', Math.abs(shakeNow.amp - trRaw * trRaw * 0.030) < 1e-12 && shakeNow.roll === 0 && shakeNow.amp > 0 && shakeNow.amp < 0.030, { amp: shakeNow.amp, tr: trRaw });

  /* 0.95~1.00s — 오버레이 오프 · 카메라 원복 */
  for (let i = 0; i < 6; i++) S.tick(0.05);
  ok('1.00s — 시네마틱 .on 해제(0.95s) · camDist === 13.6 원복 · v148-cine 클래스 유지 · ultCd 12→11',
    !h.els.v143UltFx.classList.contains('on') && Fd.camDist === 13.6 && Math.abs(Fd._v143UltCd - 11) < 1e-6 && U.status().active === true && U.status().phase === 'recovery', { t: U.status().t, cam: Fd.camDist, ucd: Fd._v143UltCd });
  ok('1.00s — 여운 불티 3파 예약(0.62/0.78/0.92s) · 포즈 홀드 계속(hero.cur Block) · 아직 종료 전', h.bursts.length >= 5 && h.hero.cur === 'Block');
  /* 1.26s 종료 */
  for (let i = 0; i < 6; i++) S.tick(0.05);
  ok('1.30s 종료 — active null · Fd._v148Ult 해제 · hero._atkT 0 · Idle 복귀 · v148-cine/impact/recovery 클래스 정리 · lastFinished 1.26s',
    U.status().active === false && !Fd._v148Ult && h.hero._atkT === 0 && h.hero.cur === 'Idle' && !h.els.v143UltFx.classList.contains('v148-cine') && !h.els.v143UltFx.classList.contains('v148-impact') && !h.els.v143UltFx.classList.contains('v148-recovery') && U.lastFinished && Math.abs(U.lastFinished.t - 1.26) < 0.001 && U.lastFinished.aborted === false, U.status());
  ok('종료 후 래퍼 무효 — W.updateField 가 hero.group.position.y 를 0 으로만 둔다(포즈 잔류 0)', (() => { h.W.updateField(0.016, {}); return h.heroGroup.position.y === 0; })());
}

/* 12직업 전수 — 동일 3단계 타임라인 · 도약 높이 · 착지 포즈 */
{
  let allOK = true; const bad = [];
  for (const cls of CLASSES) {
    const h = boot({ cls: cls });
    h.V105.setMp(60);
    const r = h.V143.cast('ult');
    const st0 = h.U.status();
    if (!r.ok || r.cinema !== 148 || !st0.active || st0.phase !== 'anticipation' || st0.jumpH < 1.8 || st0.jumpH > 2.4) { allOK = false; bad.push(cls + ':cast ' + JSON.stringify(r)); continue; }
    let guards = 0;
    while (h.U.status().active && guards++ < 60) h.V143.tick(0.05);
    const fin = h.U.lastFinished;
    if (!fin || fin.cls !== cls || Math.abs(fin.t - 1.26) > 0.001 || fin.stats.impacts !== 1) { allOK = false; bad.push(cls + ':end ' + JSON.stringify(fin)); }
    if (h.v144.calls.ultimate.length !== 1 || h.v144.calls.shockwave.length !== 1 || h.v144.calls.arcs.length < 2) { allOK = false; bad.push(cls + ':vfx ' + h.v144.calls.ultimate.length + '/' + h.v144.calls.shockwave.length + '/' + h.v144.calls.arcs.length); }
    if (cls !== 'knight' && cls !== 'paladin' && h.v144.calls.strikes.length !== 0) { allOK = false; bad.push(cls + ':knightOnlyStrikes'); }
  }
  ok('12직업 전수 — 3단계 타임라인 동일(1.26s) · 도약 1.8~2.4m · 임팩트 1회(ultimate+shockwave+아크 ≥2) · 종료 정리', allOK, bad.slice(0, 6));
}

/* hold(캡처용) · 재시전 취소 · 필드 이탈 */
{
  const h = boot({});
  h.V105.setMp(60); h.V143.cast('ult');
  h.U.hold = true; h.V143.tick(0.05); h.V143.tick(0.05);
  ok('hold=true — tick 자동 진행 정지(t 0 유지) · _advanceTo(0.30) 수동 진행 가능', h.U.status().t === 0 && h.U._advanceTo(0.30).t >= 0.30 && h.U.status().phase === 'anticipation');
  h.U.hold = false;
  h.U._advanceTo(0.44);
  ok('_advanceTo(0.44) — 임팩트 발동 확인(phase impact · V144 ultimate 1)', h.U.status().phase === 'impact' && h.v144.calls.ultimate.length === 1);
  const h2 = boot({});
  h2.V105.setMp(60); h2.V143.cast('ult');
  h2.U._advanceTo(0.2);
  const r2 = h2.V143.cast('ult');
  ok('쿨 중 재시전 → cd 거부 · 기존 시네마틱 유지', r2.ok === false && r2.reason === 'cd' && h2.U.status().active === true);
  h2.D.app.mode = 'title';
  h2.V143.tick(0.05);
  ok('필드 이탈(mode≠field) → 즉시 중단 정리(aborted) · active null', h2.U.status().active === false && h2.U.lastFinished && h2.U.lastFinished.aborted === true);
  const h3 = boot({});
  h3.V105.setMp(60); h3.V143.cast('ult'); h3.U._advanceTo(0.2);
  h3.V105.setMp(60); h3.Fd._v143UltCd = 0;
  const r3 = h3.V143.cast('ult');
  ok('활성 중 새 ULT 시작 → 이전 시네마틱 정리 후 새로 시작(누수 0)', r3.ok === true && h3.U.status().active === true && h3.U.status().t === 0 && h3.U.playsDone >= 1);
}

console.log('\n============================================================');
console.log('v148-hud-ult-cinema test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
process.exit(0);
