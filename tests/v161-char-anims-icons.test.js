/* v161 병렬 4 — 전 캐릭터 동작 확장(CharAnims) + 스킬 아이콘 48종 고유 인라인 SVG + 직업별 기본 3D 무기·공격 모션
   실행: node tests/v161-char-anims-icons.test.js  (Node + vm · 브라우저/Chromium 미사용)
   검증:
     A. 문법·파일·index.html 주입(2줄)·보호 파일 무접촉·SAVE_KEY 불변
     B. CharAnims 순수 포즈 8종 — idle/run/jump/land/hurt/victory/greet/attack (12클래스 스타일 · 각도·타이밍 차이)
     C. CharAnims 런타임 — makeClassHero 자동 부착(12클래스) · idle/run/jump→land/hurt/victory/greet/attack · 본 워브 · 펫 레이어 · detach
     D. 직업별 기본 3D 무기 — V134W SLOTS w0/s0 GLB 실파일 12/12 · ensureDefaultWeapon 안전망(Wardrobe·맨손·기존 부착 양보)
     E. SkillIcons — 48종 고유 SVG(viewBox 48·팔레트 8색·중복 0·누락 0)·CLASS_SKILLS 커버리지·audit·v143 syncHud/renderSheet 반영·v105 poolFor 래핑
     F. 전수 스캔 — 기존 치비 PNG·패시브 아트·액션 버튼 아이콘 실파일 누락 0 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const CA_PATH = 'js/petland-v161-char-anims.js', IC_PATH = 'js/petland-v161-skill-icons.js';
const CA = read(CA_PATH), IC = read(IC_PATH), HTML = read('index.html'), V143SRC = read('js/petland-v143-skills.js');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const CHIBI_DIR = P('assets/icons/chibi/128');
const WANT_STYLE = { knight: 'swing', barbarian: 'chop', mage: 'cast', rogue: 'stab', ranger: 'draw', paladin: 'chop', ninja: 'stab', witch: 'cast', blackknight: 'chop', vampire: 'stab', druid: 'cast', cleric: 'cast' };

/* ================================================================ A) 문법 · 파일 · index.html · 보호 파일 */
console.log('\n=== [A] 문법 · 파일 · index.html 주입 · 보호 파일 무접촉 ===');
{
  let syn = true, msg = '';
  for (const f of [CA_PATH, IC_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — petland-v161-char-anims.js · petland-v161-skill-icons.js', syn, msg);
  ok('신규 3파일 존재', [CA_PATH, IC_PATH, 'tests/v161-char-anims-icons.test.js'].every((f) => fs.existsSync(P(f))));
  ok('index.html — landscape 뒤 char-anims → skill-icons → v163 마을 생활감 3줄 · ?v=162/163 · 각 1회 · </body> 앞',
    HTML.indexOf('<script src="js/petland-v152-landscape.js?v=162"></script>\n<script src="js/petland-v161-char-anims.js?v=162"></script>\n<script src="js/petland-v161-skill-icons.js?v=162"></script>\n<script src="js/petland-v163-village-life.js?v=163"></script>\n</body>') > 0 &&
    (HTML.match(/petland-v161-char-anims\.js\?v=162/g) || []).length === 1 && (HTML.match(/petland-v161-skill-icons\.js\?v=162/g) || []).length === 1);
  ok('캐시버스터 ?v=162 전수 승격 — 구버전 ?v=159/160 참조 0 · index 참조 전부 ?v=162', !/\?v=(159|160)/.test(HTML) && !/\?v=(159|160)/.test(CA) && !/\?v=(159|160)/.test(IC) && (HTML.match(/\?v=162/g) || []).length > 100);
  const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37 · v24 / 24)',
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) &&
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
  ok('신규 모듈에 SAVE_KEY · SAVE_VERSION · localStorage · indexedDB 대입 0', !/SAVE_KEY|SAVE_VERSION|localStorage|indexedDB/.test(CA) && !/SAVE_KEY|SAVE_VERSION|localStorage|indexedDB/.test(IC));
  /* 기준 b981295c(?v=160 라이브) 대비 무접촉 — 새 모듈은 런타임 래핑만.
     js/petland-hero.js 는 v161 병렬1(전역 레이어 잠금·44182 3D 불티) 소유이므로 병렬4 무접촉은 문자열 계약(V161CharAnims|V161SkillIcons 미참조)으로 검증.
     나머지 5파일은 캐시버스터 ?v=160→161 치환 외 동일(통합 머지 기준). */
  /* v162 통합: js/petland-world.js(병렬4 노을 틴트) · js/petland-v153-wardrobe.js(병렬6 옷장 필터)는 v162 소유 → 보호 3파일로 좁힘. */
  const PROTECTED = ['js/petland-v134-weapons3d.js', 'js/petland-v155-wardrobe-attach.js', 'js/petland-v121-monsters.js'];
  let untouched = true; const touched = [];
  for (const f of PROTECTED) {
    try { const old = execFileSync('git', ['-C', ROOT, 'show', 'b981295c:' + f], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); if (old.replace(/\?v=160/g, '?v=162') !== read(f)) { untouched = false; touched.push(f); } }
    catch (e) { /* git 없거나 기준 커밋 부재 시 소스 계약으로 대체 */ }
  }
  ok('보호 파일 3개 무접촉 (v134-weapons3d·v155-wardrobe-attach·v121-monsters = 기준 b981295c + 캐시버스터 승격 외 동일) · hero 도 V161CharAnims/SkillIcons 미참조', untouched && !/V161CharAnims|V161SkillIcons/.test(read('js/petland-hero.js')), touched);
  ok('v143-skills.js 최소 패치 3곳 — syncHud 2곳(슬롯·궁극) + renderSheet 1곳에서 D.V161SkillIcons 우선 사용(없으면 기존 PNG 폴백)',
    V143SRC.indexOf("var _v161ico = (D.V161SkillIcons && D.V161SkillIcons.cssUrl) ? D.V161SkillIcons.cssUrl(cls, def.kind) : null;") >= 0 &&
    V143SRC.indexOf("var _v161ultIco = (D.V161SkillIcons && D.V161SkillIcons.cssUrl) ? D.V161SkillIcons.cssUrl(cls, 'ult') : null;") >= 0 &&
    V143SRC.indexOf('((D.V161SkillIcons && D.V161SkillIcons.src) ? D.V161SkillIcons.src(cls, d.kind) : null) || (CHIBI + d.icon') >= 0 &&
    (V143SRC.match(/D\.V161SkillIcons/g) || []).length <= 10);
  ok('신규 연출에 2D 링 없음 — RingGeometry · fx.ring · ctx.arc 0', !/RingGeometry|fx\.ring\s*\(|ctx\.arc/.test(CA) && !/RingGeometry|fx\.ring\s*\(|ctx\.arc/.test(IC));
}

/* ================================================================ 공용: 가짜 THREE-free 히어로/펫 환경 */
function mkNode() { return { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, order: 'YXZ' }, scale: { x: 1, y: 1, z: 1 } }; }
function mkQuat() { return { x: 0, y: 0, z: 0, w: 1 }; }
function mkBone(name) { return { name, quaternion: mkQuat(), children: [] }; }
function fakeHero(cls, opt) {
  opt = opt || {};
  const node = mkNode();
  const boneR = mkBone('handslotr'), boneL = mkBone('handslotl');
  const bones = {};
  ['upperarmr', 'upperarml', 'lowerarmr', 'lowerarml', 'head'].forEach((n) => { bones[n] = mkBone(n); });
  const model = { getObjectByName(n) { return bones[n] || null; } };
  const hero = {
    cls, nativeRig: !!opt.nativeRig, _previewMode: !!opt.preview, height: opt.height || 1.42, gearLv: 1,
    group: mkNode(), motionRoot: node, _mr: { node, bx: 0, by: 0, bz: 0, bs: opt.nativeRig ? 0.8 : 1 }, model, boneR, boneL,
    prop: { name: 'procProp', visible: true }, propL: null, shieldProp: null,
    cur: 'Idle', acts: {}, _swing: null, _atkT: 0, _mrDirty: false, _v161OrigUpdateCalls: 0,
    play(n, ts, once) { this.cur = n; },
    attack(o) { o = o || {}; this._swing = { type: o.skill ? 'skill' : 'atk', dur: o.dur || 0.4, t: 0 }; this._atkT = o.dur || 0.4; return {}; },
    cheer() { this.play('Cheer', 1, true); this._atkT = 0.8; },
    update(dt) {
      this._v161OrigUpdateCalls++;
      const mr = this._mr;
      const sw = this._swing;
      if (sw) {
        sw.t += dt;
        if (sw.t >= sw.dur) { this._swing = null; mr.node.position.y = 0; mr.node.rotation.x = 0; mr.node.rotation.y = 0; mr.node.rotation.z = 0; mr.node.scale.x = mr.node.scale.y = mr.node.scale.z = 1; }
        else { /* 3연타 포즈가 매 프레임 절대값으로 덮어쓰는 상황 모사 */ mr.node.position.y = 0.30; mr.node.rotation.x = 0.15; mr.node.rotation.y = 0.20; mr.node.rotation.z = 0; mr.node.scale.x = mr.node.scale.y = mr.node.scale.z = 1; }
      } else if (this._mrDirty) { mr.node.position.y = 0; mr.node.rotation.x = 0; mr.node.rotation.y = 0; mr.node.rotation.z = 0; mr.node.scale.x = mr.node.scale.y = mr.node.scale.z = 1; this._mrDirty = false; }
      /* idle/run 에서는 노드를 건드리지 않는다(실제 _heroMotionTick 과 동일) — 누적 오차 검출용 */
    }
  };
  return hero;
}
function fakePet(key, opt, mon) {
  opt = opt || {};
  const model = mkNode(); model.scale.x = model.scale.y = model.scale.z = 0.5; model.position.y = 0.1;
  const group = mkNode();
  const pet = {
    key, mon: !!mon, group, model, height: opt.height || 0.8,
    cur: 'idle', state: 'idle', stateT: 0, _updates: 0,
    play(n) { this.cur = n; }, setState(n) { this.state = n; this.stateT = 0; },
    update(dt) { this._updates++; this.stateT += dt; }
  };
  return pet;
}
function bootEnv(opts) {
  opts = opts || {};
  const log = { v134: [], wReact: [] };
  const W = {};
  const D = { app: { mode: 'field' }, game: { hero: { cls: 'knight' } }, W };
  D.HERO_CLASSES = {}; CLASSES.forEach((c) => { D.HERO_CLASSES[c] = { ko: c, color: '#ffd45e' }; });
  W.field = { hero: null, player: { x: 0, z: 0, y: 0, vy: 0, jumping: false, speed: 0, hp: 100, maxHp: 100, facing: 0 }, cam: null };
  W.dungeon = { hero: null, player: { x: 0, z: 0, y: 0, jumpY: 0, jumpVy: 0, speed: 0, hp: 100, maxHp: 100, facing: 0 } };
  W.heroGear = function () { const cls = (D.game.hero && D.game.hero.cls) || 'knight'; return { cls, weaponOn: opts.weaponOn !== false, shieldOn: opts.shieldOn !== false, gearLv: 1, equipStyle: 'A', shieldStyle: 'A', glow: 0, armorOn: true, equipWeapon: cls + '_w0', equipShield: cls + '_s0', tint: null }; };
  W.V134W = { equip(o) { log.v134.push(o); if (opts.attachHolder && o.bones && o.bones.R) o.bones.R.children.push({ name: 'held_prop_v134w', visible: true }); } };
  W.WardrobeAttach = { getAttachment(slot) { return (opts.wardrobe && slot === 'weapon') ? { id: 'sword_1handed' } : null; } };
  W.makeClassHero = function (cls, o) { return fakeHero(cls, o); };
  W.makePet = function (key, o) { return fakePet(key, o, false); };
  W.makePetMonster = function (key, o) { return fakePet(key, o, true); };
  W.heroReact = function (kind, o) { log.wReact.push(kind); if ((kind === 'victory' || kind === 'levelup') && W.field.hero && W.field.hero.cheer) W.field.hero.cheer(); return true; };
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, encodeURIComponent,
    setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {},
    CPL: D
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(CA, sandbox, { filename: 'petland-v161-char-anims.js' });
  return { sandbox, D, W, log };
}

/* ================================================================ B) CharAnims 순수 포즈 */
console.log('\n=== [B] CharAnims 순수 포즈 8종 · 12클래스 스타일 · 각도/타이밍 차이 ===');
let CA_ENV = bootEnv();
const CA_API = CA_ENV.sandbox.CharAnims;
{
  ok('window.CharAnims 노출 · version 161 · 필수 API', !!CA_API && CA_API.version === 161 && ['idle', 'run', 'jump', 'land', 'hurt', 'victory', 'greet', 'attack', 'pose', 'styleFor', 'profileFor', 'weaponFor', 'attach', 'attachPet', 'play', 'greet', 'cheer', 'hurt', 'tick', 'tickPet', 'detach', 'ensureDefaultWeapon', 'state', 'scan'].every((k) => typeof CA_API[k] === 'function'));
  ok('12클래스 전수 · MOTION_KEYS 8종(idle·run·jump·land·hurt·victory·greet·attack)', CA_API.CLASSES.length === 12 && CLASSES.every((c) => CA_API.CLASSES.indexOf(c) >= 0) && CA_API.MOTION_KEYS.join() === 'idle,run,jump,land,hurt,victory,greet,attack');
  const wantStyle = WANT_STYLE;
  ok('직업별 무기 동작 스타일 — 기사=휘두르기 · 버서커/성기사/흑기사=내려찍기 · 로그/닌자/뱀파이어=찌르기 · 마법사/마녀/드루이드/사제=시전 · 궁수=활 당기기',
    CLASSES.every((c) => CA_API.styleFor(c) === wantStyle[c]) && new Set(CLASSES.map((c) => CA_API.styleFor(c))).size === 5, CLASSES.map((c) => c + ':' + CA_API.styleFor(c)).join(' '));
  const fin = (p) => ['y', 'pitch', 'roll', 'yaw', 'sx', 'sy', 'sz'].every((k) => typeof p[k] === 'number' && isFinite(p[k]));
  /* idle */
  let iMin = 9, iMax = -9, iyMax = 0, iMaxRoll = 0;
  for (let i = 0; i < 400; i++) { const t = i * 0.017; const p = CA_API.idle(t, { phase: 0.7 }); if (!fin(p)) break; iMin = Math.min(iMin, p.sy); iMax = Math.max(iMax, p.sy); iyMax = Math.max(iyMax, Math.abs(p.y)); iMaxRoll = Math.max(iMaxRoll, Math.abs(p.roll)); }
  const idA = CA_API.idle(1.23, { phase: 0.4 }), idB = CA_API.idle(1.23, { phase: 0.4 });
  ok('idle 꾸준한 호흡 — sy 1±0.02 진동(최소<0.995·최대>1.005) · y·roll 미세 진동 · 결정적(동일 입력 동일 출력)',
    iMin < 0.995 && iMax > 1.005 && iMax - iMin < 0.06 && iyMax > 0.006 && iyMax < 0.03 && iMaxRoll > 0.01 && iMaxRoll < 0.04 && JSON.stringify(idA) === JSON.stringify(idB), { iMin: +iMin.toFixed(3), iMax: +iMax.toFixed(3), iyMax: +iyMax.toFixed(3) });
  /* run */
  const rSlow = CA_API.run(0.3, 3.2, 'swing'), rFast = CA_API.run(0.3, 7.5, 'swing');
  let rRollMin = 9, rRollMax = -9, rY = 0, rSy = 0;
  for (let i = 0; i < 120; i++) { const p = CA_API.run(i * 0.03, 7.2, 'swing'); rRollMin = Math.min(rRollMin, p.roll); rRollMax = Math.max(rRollMax, p.roll); rY = Math.max(rY, p.y); rSy = Math.max(rSy, p.sy); }
  ok('run 활기찬 달리기 — 전방 기울기 pitch>0(빠를수록 큼) · 좌우 교차 롤 ± · 상하 바운스 · 스케일 리듬',
    rFast.pitch > 0.12 && rSlow.pitch > 0.05 && rFast.pitch > rSlow.pitch && rRollMin < -0.03 && rRollMax > 0.03 && rY > 0.015 && rSy > 1.02 && rFast.lean === undefined && fin(rFast), { fastPitch: +rFast.pitch.toFixed(3), slowPitch: +rSlow.pitch.toFixed(3) });
  /* jump / land */
  const jUp = CA_API.jump(0.5), l0 = CA_API.land(0.02), lOver = CA_API.land(0.5), lEnd = CA_API.land(1);
  ok('jump 상승 스트레치(sy>1.06·sx<0.97) · land 착지 스쿼시(sy<0.9·sx>1.05) → 반동 오버슈트 → 수렴(1±0.03)',
    jUp.sy > 1.06 && jUp.sx < 0.97 && l0.sy < 0.9 && l0.sx > 1.05 && lOver.sy > 1.0 && Math.abs(lEnd.sy - 1) < 0.03 && JSON.stringify(CA_API.jump(0)) === JSON.stringify({ y: 0, pitch: 0, roll: 0, yaw: 0, sx: 1, sy: 1, sz: 1 }), { jUp, l0, lOver });
  /* hurt */
  let hRollA = 0, hRollB = 0, hPitch = 0;
  for (let i = 0; i < 40; i++) { const u = i / 40; const p = CA_API.hurt(u); if (i === 1) hRollA = p.roll; if (i === 9) hRollB = p.roll; hPitch = Math.min(hPitch, p.pitch); }
  ok('hurt 피격 넉백 — 뒤로 젖힘(pitch<-0.1)·감쇠 좌우 롤(부호 반전)·y 하강·끝에서 0 수렴', hPitch < -0.1 && hRollA * hRollB < 0 && Math.abs(CA_API.hurt(1).pitch) < 1e-6 && Math.abs(CA_API.hurt(1).roll) < 1e-6, { hPitch, hRollA, hRollB });
  /* victory */
  let vMaxY = 0, vPeaks = 0, vPrev = 0, vPrev2 = 0, vMaxRoll = 0;
  for (let i = 0; i <= 100; i++) { const p = CA_API.victory(i / 100); vMaxY = Math.max(vMaxY, p.y); vMaxRoll = Math.max(vMaxRoll, Math.abs(p.roll)); if (i > 1 && vPrev > vPrev2 && vPrev > p.y && vPrev > 0.05) vPeaks++; vPrev2 = vPrev; vPrev = p.y; }
  ok('victory 승리 점프 만세 — 2회 연속 홉(봉우리 ≥2 · 최고 y>0.25) · 좌우 환호 롤 · 시작/끝 0', vMaxY > 0.25 && vPeaks >= 2 && vMaxRoll > 0.03 && Math.abs(CA_API.victory(0).y) < 1e-6 && Math.abs(CA_API.victory(1).y) < 1e-6, { vMaxY: +vMaxY.toFixed(3), vPeaks });
  /* greet */
  let gMaxPitch = 0, gRollMin = 9, gRollMax = -9, gYMin = 0;
  for (let i = 1; i < 100; i++) { const p = CA_API.greet(i / 100); gMaxPitch = Math.max(gMaxPitch, p.pitch); gRollMin = Math.min(gRollMin, p.roll); gRollMax = Math.max(gRollMax, p.roll); gYMin = Math.min(gYMin, p.y); }
  ok('greet 인사·손 흔들기 — 앞 절(pitch>0.12) · 좌우 워브 롤 ± · 살짝 내려앉음 · 시작/끝 0', gMaxPitch > 0.12 && gRollMin < -0.02 && gRollMax > 0.02 && gYMin < -0.01 && Math.abs(CA_API.greet(0).pitch) < 1e-6 && Math.abs(CA_API.greet(1).pitch) < 1e-6, { gMaxPitch: +gMaxPitch.toFixed(3) });
  /* attack — 스타일별 각도·타이밍 */
  const STY = ['swing', 'chop', 'stab', 'cast', 'draw'];
  const sig = {}; let atkFinite = true, atkZeroEnds = true;
  for (const s of STY) {
    sig[s] = { maxPitch: 0, minPitch: 0, maxYaw: 0, maxY: 0, minY: 0, maxSz: 0, minSx: 1, maxSy: 1, minSy: 1, atHit: null };
    for (let i = 0; i <= 100; i++) {
      const p = CA_API.attack(s, i / 100); if (!fin(p)) atkFinite = false;
      sig[s].maxPitch = Math.max(sig[s].maxPitch, p.pitch); sig[s].minPitch = Math.min(sig[s].minPitch, p.pitch);
      sig[s].maxYaw = Math.max(sig[s].maxYaw, Math.abs(p.yaw)); sig[s].maxY = Math.max(sig[s].maxY, p.y); sig[s].minY = Math.min(sig[s].minY, p.y);
      sig[s].maxSz = Math.max(sig[s].maxSz, p.sz); sig[s].minSx = Math.min(sig[s].minSx, p.sx); sig[s].maxSy = Math.max(sig[s].maxSy, p.sy); sig[s].minSy = Math.min(sig[s].minSy, p.sy);
      if (i === 50) sig[s].atHit = p;
    }
    const z0 = CA_API.attack(s, 0), z1 = CA_API.attack(s, 1);
    if (z0.y || z0.pitch || z0.yaw || z1.y || z1.pitch || z1.yaw || z0.sx !== 1 || z1.sy !== 1) atkZeroEnds = false;
  }
  const uniqSig = new Set(STY.map((s) => JSON.stringify([sig[s].maxPitch.toFixed(2), sig[s].minPitch.toFixed(2), sig[s].maxYaw.toFixed(2), sig[s].maxY.toFixed(2), sig[s].minY.toFixed(2), sig[s].maxSz.toFixed(2)])));
  ok('attack 5스타일 전부 유한 · 시작/끝 항등 · 스타일별 수치 시그니처 5/5 고유', atkFinite && atkZeroEnds && uniqSig.size === 5, [...uniqSig]);
  const prof = STY.map((s) => CA_API.profileFor(CLASSES.find((c) => CA_API.styleFor(c) === s)));
  ok('공격 타이밍 차이 — windup/hitAt 5스타일 서로 다름(찌르기 .14/.42 가장 빠름 · 활 당기기 .42/.64 가장 느림)',
    new Set(prof.map((p) => p.windup + '/' + p.hitAt)).size === 5 && prof[2].windup < prof[0].windup && prof[4].hitAt > prof[0].hitAt, prof.map((p) => p.key + ' ' + p.windup + '/' + p.hitAt).join(' · '));
  const pChop25 = CA_API.attack('chop', 0.25), pStab25 = CA_API.attack('stab', 0.25), pDraw25 = CA_API.attack('draw', 0.25), pCast34 = CA_API.attack('cast', 0.34), pSwing40 = CA_API.attack('swing', 0.40);
  ok('각도 차이 (v162 #68665 — 양수 pitch 최대 +0.11 · y ≥ 0 바닥 가라앉기 0) — 내려찍기 u.25 위로 치켜듦(pitch< -0.2) · 찌르기 u.25 이미 앞으로 찌름(pitch>0.04) · 활 u.25 뒤로 젖힘(pitch<0·yaw>0·y≥0) · 시전 u.34 지팡이 들기(y>0.03·pitch<0) · 휘두르기 u.40 가로 요(yaw<-0.2)',
    pChop25.pitch < -0.2 && pStab25.pitch > 0.04 && pStab25.pitch <= 0.11 && pDraw25.pitch < -0.05 && pDraw25.yaw > 0.1 && pDraw25.y >= 0 && pCast34.y > 0.03 && pCast34.pitch < -0.05 && pSwing40.yaw < -0.2, { chop25: pChop25.pitch, stab25: pStab25.pitch, draw25: [pDraw25.y, pDraw25.yaw, pDraw25.pitch], cast34: [pCast34.y, pCast34.pitch], swing40: pSwing40.yaw });
  ok('찌르기 Z 스트레치(전방 밀침) · 내려찍기 찌그러짐(sy<0.9) · 시전 들기 상승 스트레치(sy>1.03) · 휘두르기 큰 가로 요 — 무기 특성별 실루엣 차이',
    sig.stab.maxSz > 1.08 && sig.chop.minSy < 0.9 && sig.cast.maxSy > 1.03 && sig.swing.maxYaw > 0.5, { stabSz: +sig.stab.maxSz.toFixed(2), chopMinSy: +sig.chop.minSy.toFixed(2), castMaxSy: +sig.cast.maxSy.toFixed(2) });
  ok('pose(state,t,o) 디스패치 — idle/run/jump/land/hurt/victory/greet/attack 모두 호출 가능', ['idle', 'run', 'jump', 'land', 'hurt', 'victory', 'greet', 'attack'].every((st) => fin(CA_API.pose(st, 0.4, { u: 0.4, speed: 6, style: 'swing' }))));
}

/* ================================================================ C) CharAnims 히어로·펫 런타임 */
console.log('\n=== [C] CharAnims 런타임 — 부착 · 상태 전이 · 본 워브 · 펫 레이어 · detach ===');
{
  const env = bootEnv();
  const W = env.W, Fd = W.field;
  const hero = W.makeClassHero('knight', { height: 1.42 });
  ok('W.makeClassHero 래핑 — 생성 즉시 자동 부착(_v161ca · charAnims · 상태 API · greet/charHurt)', !!hero._v161ca && !!hero.charAnims && typeof hero.greet === 'function' && typeof hero.charAnimsState === 'function' && CA_API.state(hero).version === 161);
  const node = hero._mr.node;
  /* idle 60프레임 — 누적 0 */
  for (let i = 0; i < 60; i++) hero.update(0.016);
  const st1 = CA_API.state(hero);
  ok('idle 대기 호흡 — 60프레임 후 state=idle · motionRoot scale.y 0.97~1.04(누적 0) · 회전 소폭 · counts.idle 60',
    st1.state === 'idle' && st1.counts.idle === 60 && node.scale.y > 0.97 && node.scale.y < 1.04 && Math.abs(node.rotation.x) < 0.05 && Math.abs(node.rotation.z) < 0.05 && Math.abs(node.position.y) < 0.04, { sy: +node.scale.y.toFixed(4), rx: +node.rotation.x.toFixed(4), counts: st1.counts });
  /* run */
  Fd.hero = hero; Fd.player.speed = 7.2; hero.cur = 'Running_A'; hero.update(0.016);
  let st2 = CA_API.state(hero);
  ok('run 활기찬 달리기 — field player.speed 7.2 → state=run · 전방 기울기 rotation.x > 0.1 (원본 0 + run pitch) · scale.y 진동', st2.state === 'run' && node.rotation.x > 0.1 && node.rotation.x < 0.3 && node.scale.y > 0.99 && node.scale.y < 1.05, { rx: +node.rotation.x.toFixed(3), sy: +node.scale.y.toFixed(3) });
  /* jump → land → idle (자동 첫 인사는 별도 검증 — 여기서는 land 상태만 본다) */
  hero._v161ca.bootGreeted = true;
  Fd.player.speed = 0; hero.cur = 'Idle'; Fd.player.jumping = true; Fd.player.y = 0.5; hero.update(0.016);
  const stJ = CA_API.state(hero); const syJump = node.scale.y;
  Fd.player.jumping = false; Fd.player.y = 0; hero.update(0.016);
  const stL = CA_API.state(hero); const syLand = node.scale.y;
  let seenIdle = false; for (let i = 0; i < 28; i++) { hero.update(0.016); if (CA_API.state(hero).state === 'idle') seenIdle = true; }
  ok('jump(스트레치 sy>1.02) → 착지 순간 land 스쿼시(sy<0.95) → 0.4초 뒤 idle 복귀 · scale 원복(0.97~1.04)',
    stJ.state === 'jump' && syJump > 1.02 && stL.state === 'land' && syLand < 0.95 && seenIdle && node.scale.y > 0.97 && node.scale.y < 1.04, { syJump: +syJump.toFixed(3), syLand: +syLand.toFixed(3), endSy: +node.scale.y.toFixed(3), endState: CA_API.state(hero).state });
  /* hurt (HP 감소) */
  Fd.player.hp = 100; hero.update(0.016);
  Fd.player.hp = 72; hero.update(0.016);
  const stH = CA_API.state(hero); let maxHurtRoll = 0; for (let i = 0; i < 8; i++) { hero.update(0.016); maxHurtRoll = Math.max(maxHurtRoll, Math.abs(node.rotation.z)); }
  ok('hurt 피격 넉백 — HP 100→72 감소 감지 → state=hurt · 뒤로 젖힘/좌우 롤 발생 · 0.34초 뒤 idle', stH.state === 'hurt' && maxHurtRoll > 0.02 && Math.abs(node.rotation.x) < 0.4, { state: stH.state, maxHurtRoll: +maxHurtRoll.toFixed(3) });
  for (let i = 0; i < 30; i++) hero.update(0.016);
  /* victory (cheer) */
  hero.cheer(); let vMaxY = 0, boneMoved = false, baseQ = { x: 0, y: 0, z: 0, w: 1 };
  for (let i = 0; i < 64; i++) {
    hero.update(0.016);
    vMaxY = Math.max(vMaxY, node.position.y);
    const q = hero.model.getObjectByName('upperarmr').quaternion;
    if (Math.abs(q.w - baseQ.w) > 0.01 || Math.abs(q.z - baseQ.z) > 0.01) boneMoved = true;
  }
  const afterVic = CA_API.state(hero);
  const qAfter = hero.model.getObjectByName('upperarmr').quaternion;
  ok('victory 승리 점프 만세 — cheer() 트리거 · 점프 y 최고 >0.15 · 어깨 본(만세) 회전 ≥1회 · 1.0초 뒤 idle 복귀 · 본 원복',
    vMaxY > 0.15 && boneMoved && afterVic.state === 'idle' && Math.abs(qAfter.x) < 0.02 && Math.abs(qAfter.z) < 0.02 && Math.abs(qAfter.w - 1) < 0.02, { vMaxY: +vMaxY.toFixed(3), boneMoved, state: afterVic.state, q: [qAfter.x.toFixed(3), qAfter.z.toFixed(3), qAfter.w.toFixed(3)] });
  /* greet + bone wave + auto boot greet */
  ok('greet 수동 트리거 — hero.greet()=true → state=greet · 전완 본(lowerarmr) 워브 · 0.9초 뒤 idle 복귀', (() => {
    const before = CA_API.state(hero).counts.greet;
    const okPlay = hero.greet(); hero.update(0.016);
    const stG = CA_API.state(hero);
    let moved = false; const q0 = { x: 0, y: 0, z: 0, w: 1 };
    for (let i = 0; i < 40; i++) { hero.update(0.016); const q = hero.model.getObjectByName('lowerarmr').quaternion; if (Math.abs(q.w - q0.w) > 0.02 || Math.abs(q.z - q0.z) > 0.02) moved = true; }
    for (let i = 0; i < 30; i++) hero.update(0.016);
    return okPlay === true && stG.state === 'greet' && moved && CA_API.state(hero).state === 'idle' && CA_API.state(hero).counts.greet > before;
  })());
  ok('필드 첫 등장 자동 인사 — 정지 상태 0.9초 뒤 한 번만 greet (bootGreeted)', (() => {
    const e2 = bootEnv(); const h2 = e2.W.makeClassHero('mage', {}); e2.W.field.hero = h2; e2.W.field.player.speed = 0;
    let saw = false; for (let i = 0; i < 90; i++) { h2.update(0.016); if (CA_API.state(h2).state === 'greet') saw = true; }
    return saw && h2._v161ca.bootGreeted === true;
  })());
  /* attack overlay — 클래스별 각도 차이 + 원본 절대 포즈와 합산 */
  const atkRes = {};
  for (const cls of ['knight', 'barbarian', 'ranger', 'mage', 'rogue']) {
    const e = bootEnv(); const h = e.W.makeClassHero(cls, {}); e.W.field.hero = h; h.attack({ dur: 0.4 });
    h.update(0.10); /* u = 0.25 — 원본(절대 포즈 rotation.x=0.15) + 오버레이 */
    atkRes[cls] = { state: CA_API.state(h).state, rx: h._mr.node.rotation.x, ry: h._mr.node.rotation.y, rz: h._mr.node.rotation.z, sy: h._mr.node.scale.y, pose: CA_API.state(h).lastPose, u: CA_API.state(h).lastU };
  }
  ok('attack 오버레이 — 5클래스 모두 state=attack · u≈0.25 · 원본 절대 포즈(0.15) 위에 클래스별 가산', ['knight', 'barbarian', 'ranger', 'mage', 'rogue'].every((c) => atkRes[c].state === 'attack' && Math.abs(atkRes[c].u - 0.25) < 1e-6), Object.fromEntries(Object.entries(atkRes).map(([c, v]) => [c, { rx: +v.rx.toFixed(3), ry: +v.ry.toFixed(3) }])));
  ok('attack 각도 차이 (v162 #68665 — 양수 pitch 최대 +0.11 · y ≥ 0) — 버서커(내려찍기) u.25 rotation.x < 기사(휘두르기) rotation.x · 궁수(활) 뒤로 젖힘(pitch<0·y≥0) · 로그(찌르기) pitch>0.04 · 마법사(시전) y>0 · 5클래스 pose.pitch ≤ 0.11',
    atkRes.barbarian.rx < atkRes.knight.rx && atkRes.barbarian.pose.pitch < -0.2 && atkRes.ranger.pose.pitch < -0.05 && atkRes.ranger.pose.y >= 0 && atkRes.rogue.pose.pitch > 0.04 && atkRes.mage.pose.y > 0.03 && ['knight', 'barbarian', 'ranger', 'mage', 'rogue'].every((c) => atkRes[c].pose.pitch <= 0.11 && atkRes[c].pose.pitch >= -0.31 && atkRes[c].pose.y >= 0),
    { barbRx: +atkRes.barbarian.rx.toFixed(3), knightRx: +atkRes.knight.rx.toFixed(3), ranger: [+atkRes.ranger.pose.pitch.toFixed(3), +atkRes.ranger.pose.y.toFixed(3)], roguePitch: +atkRes.rogue.pose.pitch.toFixed(3), mageY: +atkRes.mage.pose.y.toFixed(3) });
  /* 12클래스 자동 부착 */
  let allAttached = true; const notAtt = [];
  for (const c of CLASSES) { const e = bootEnv(); const h = e.W.makeClassHero(c, {}); if (!h._v161ca || CA_API.styleFor(h.cls) !== WANT_STYLE[c]) { allAttached = false; notAtt.push(c); } }
  ok('12클래스 전수 — makeClassHero 자동 부착 + 직업 스타일 일치', allAttached, notAtt);
  /* detach */
  const hD = bootEnv().W.makeClassHero('ninja', {}); const wUpdate = hD.update; const rDet = CA_API.detach(hD);
  ok('detach — update/cheer 원복 · _v161ca 제거', rDet === true && hD._v161ca == null && hD.update === wUpdate.__v161orig && !hD.update._v161ca);
  /* 펫 레이어 */
  const eP = bootEnv(); const pet = eP.W.makePet('dog', { height: 0.8 });
  let pMin = 9, pMax = -9;
  for (let i = 0; i < 80; i++) { pet.update(0.016); pMin = Math.min(pMin, pet.model.scale.y); pMax = Math.max(pMax, pet.model.scale.y); }
  const petIdle = { min: pMin, max: pMax, end: pet.model.scale.y, base: 0.5, state: CA_API.tickPet && pet._v161caPet.state };
  pet.setState('cheer'); pet.stateT = 0.18; pet.update(0.016); const syCheer = pet.model.scale.y;
  pet.setState('run'); pet.update(0.05); const syRun = pet.model.scale.y;
  pet.setState('hurt'); pet.stateT = 0.05; pet.update(0.016); const syHurt = pet.model.scale.y;
  ok('필드 펫 레이어 — makePet 자동 부착 · idle 호흡 0.5±0.02(누적 0) · cheer 홉(sy>0.5) · run 바운스 · hurt 움찔(sy<0.5)',
    !!pet._v161caPet && pMin < 0.495 && pMax > 0.505 && pMin > 0.47 && pMax < 0.53 && Math.abs(petIdle.end - 0.5) < 0.03 && syCheer > 0.505 && syRun !== 0.5 && syHurt < 0.495, { pMin: +pMin.toFixed(3), pMax: +pMax.toFixed(3), syCheer: +syCheer.toFixed(3), syRun: +syRun.toFixed(3), syHurt: +syHurt.toFixed(3) });
  const mPet = eP.W.makePetMonster('slime', { height: 0.8 });
  ok('makePetMonster(Quaternius 몬스터 펫)도 자동 부착 · update 래핑', !!mPet._v161caPet && !!mPet.update._v161caPet);
}

/* ================================================================ D) 직업별 기본 3D 무기 */
console.log('\n=== [D] 직업별 기본 3D 무기 매핑 · V134W SLOTS 실파일 · ensureDefaultWeapon 안전망 ===');
{
  const V134 = read('js/petland-v134-weapons3d.js');
  const mSlots = V134.match(/var SLOTS = (\{[\s\S]*?\n\});/);
  let SLOTS = null; try { SLOTS = new Function('return (' + mSlots[1] + ')')(); } catch (e) {}
  let matchAll = !!SLOTS, glbOK = true; const bad = [];
  for (const c of CLASSES) {
    const w = CA_API.weaponFor(c), s = SLOTS && SLOTS[c];
    if (!w || !s || !s.w0 || w.weapon !== c + '_w0' || w.shield !== c + '_s0' || w.wglb !== s.w0.g) { matchAll = false; bad.push(c + ':map'); continue; }
    if (!fs.existsSync(P('assets/models/weapons/' + s.w0.g)) || !fs.existsSync(P('assets/models/weapons/' + s.s0.g))) { glbOK = false; bad.push(c + ':glb'); }
  }
  ok('12클래스 기본 3D 무기 — V134W SLOTS w0/s0 와 1:1 매핑(무기·보조 슬롯 ID · w0 GLB 경로) · 24개 GLB 실파일', matchAll && glbOK, bad);
  ok('기본 무기 카테고리 근거 — 기사 검+방패 · 버서커 도끼 · 마법사/마녀/드루이드/사제 지팡이 · 로그/닌자/뱀파이어 단검 · 궁수 활 · 성기사 망치 · 흑기사 대검',
    ['knight_w0', 'barbarian_w0', 'mage_w0', 'rogue_w0', 'ranger_w0', 'paladin_w0', 'ninja_w0', 'witch_w0', 'blackknight_w0', 'vampire_w0', 'druid_w0', 'cleric_w0'].every((id) => { const [c] = id.split('_'); return CA_API.weaponFor(c).weapon === id; }) &&
    /Sword\.glb/.test(CA_API.weaponFor('knight').wglb) && /axe_a\.glb/.test(CA_API.weaponFor('barbarian').wglb) && /staff_a\.glb/.test(CA_API.weaponFor('mage').wglb) && /dagger_a\.glb/.test(CA_API.weaponFor('rogue').wglb) && /Bow_Wooden\.glb/.test(CA_API.weaponFor('ranger').wglb) && /Sword_Big\.glb/.test(CA_API.weaponFor('blackknight').wglb));

  let allReq = true; const reqBad = [];
  for (const c of CLASSES) {
    const e = bootEnv(); e.D.game.hero.cls = c;
    const h = e.W.makeClassHero(c, { nativeRig: c === 'knight' || c === 'ranger' || c === 'mage' });
    const CAc = e.sandbox.CharAnims;
    const r0 = CAc.ensureDefaultWeapon(h);
    const last = e.log.v134[e.log.v134.length - 1];
    const w = CAc.weaponFor(c);
    if (!r0.ok || r0.reason !== 'requested' || e.log.v134.length !== 1 || !last || last.cls !== c || last.gear.equipWeapon !== w.weapon || last.gear.equipShield !== w.shield || last.gear.weaponOn !== true || last.gear.shieldOn !== true || last.mode !== (h.nativeRig ? 'native' : 'generic')) { allReq = false; reqBad.push(c + ':' + JSON.stringify([r0, last && { w: last.gear.equipWeapon, s: last.gear.equipShield, m: last.mode }])); }
  }
  ok('ensureDefaultWeapon — Wardrobe 미장착 12클래스 전부 기본 3D 무기(w0)+보조(s0) V134W.equip 요청 · native/generic 모드 일치', allReq, reqBad);
  { /* 중복 방지 — 방금 요청된 슬롯이면 pending (hero.js 생성 직후 자체 V134W.equip 과 겹쳐도 2중 부착 0) */
    const eD = bootEnv(); const hD = eD.W.makeClassHero('knight', {}); const CAd = eD.sandbox.CharAnims;
    const a = CAd.ensureDefaultWeapon(hD), b = CAd.ensureDefaultWeapon(hD);
    ok('ensureDefaultWeapon 중복 방지 — 첫 요청 requested · 즉시 재호출 pending(추가 V134W.equip 0)', a.reason === 'requested' && b.reason === 'pending' && eD.log.v134.length === 1, { a: a.reason, b: b.reason, calls: eD.log.v134.length });
  }
  const eW = bootEnv({ wardrobe: true }); const hW = eW.W.makeClassHero('knight', {}); const CA_W = eW.sandbox.CharAnims;
  ok('Wardrobe 무기 장착 중이면 기본 무기 안전망 양보 (reason=wardrobe · 추가 V134W 호출 0)', CA_W.ensureDefaultWeapon(hW).reason === 'wardrobe' && eW.log.v134.length === 0, { r: CA_W.ensureDefaultWeapon(hW), calls: eW.log.v134.length });
  const eB = bootEnv({ weaponOn: false }); const hB = eB.W.makeClassHero('knight', {}); const CA_B = eB.sandbox.CharAnims;
  ok('맨손(weaponOn=false)이면 개입 0 (reason=bare)', CA_B.ensureDefaultWeapon(hB).reason === 'bare' && eB.log.v134.length === 0, { r: CA_B.ensureDefaultWeapon(hB), calls: eB.log.v134.length });
  const eA = bootEnv(); const hA = eA.W.makeClassHero('knight', {}); const CA_A = eA.sandbox.CharAnims; const rA1 = CA_A.ensureDefaultWeapon(hA); const before = eA.log.v134.length; hA.boneR.children.push({ name: 'held_prop_v134w' });
  ok('이미 기본 3D 무기 홀더(held_prop_v134w)가 손에 있으면 중복 부착 0 (reason=already)', rA1.reason === 'requested' && before === 1 && CA_A.ensureDefaultWeapon(hA).reason === 'already' && eA.log.v134.length === before, { r: CA_A.ensureDefaultWeapon(hA), before, after: eA.log.v134.length });
  const ePrev = bootEnv(); ePrev.log.v134.length = 0; const hp = ePrev.W.makeClassHero('knight', { preview: true });
  ok('미리보기 히어로(preview)는 ensureDefaultWeapon 자동 호출 0 (V134W 자체 처리에 맡김)', hp._v161ca && ePrev.log.v134.length === 0);
  { /* 강화 무기 장착(w1) 시 기본 w0 로 덮지 않는다 */
    const e1 = bootEnv(); const h1 = e1.W.makeClassHero('knight', {}); const C1 = e1.sandbox.CharAnims;
    e1.D.game.hero.cls = 'knight'; h1._v161V134Req = null;
    const gOld = e1.W.heroGear; e1.W.heroGear = function () { const g = gOld(); g.equipWeapon = 'knight_w1'; g.equipShield = 'knight_s1'; return g; };
    const r1 = C1.ensureDefaultWeapon(h1); const last = e1.log.v134[e1.log.v134.length - 1];
    ok('장착 무기 존중 — w1/s1 장착 중이면 안전망도 w1/s1 을 요청(기본 w0 강제 0)', r1.reason === 'requested' && last.gear.equipWeapon === 'knight_w1' && last.gear.equipShield === 'knight_s1', { w: last && last.gear.equipWeapon, s: last && last.gear.equipShield });
  }
}

/* ================================================================ E) SkillIcons — 48종 고유 SVG + v143/v105 반영 */
console.log('\n=== [E] SkillIcons — 48종 고유 인라인 SVG · 커버리지 · v143/v105 반영 ===');
let IC_API = null;
{
  /* CLASS_SKILLS 에서 클래스별 종류(시그니처+보조2+ult) 추출 */
  const mCS = V143SRC.match(/const CLASS_SKILLS = (\{[\s\S]*?\n  \});/);
  let CS = null; try { CS = new Function('return (' + mCS[1] + ')')(); } catch (e) {}
  const expectKeys = [];
  for (const c of CLASSES) { const t = CS[c]; Object.keys(t).forEach((k) => expectKeys.push(c + ':' + k)); }
  /* icons 모듈 로드 */
  const poolOrig = function (cls) { return [{ id: 'sig', kind: 'sig', icon: 'old_sig.png' }, { id: 'volley', kind: 'volley', icon: 'old_volley.png' }, { id: 'heal', kind: 'heal', icon: 'old_heal.png' }]; };
  const sandbox = { console, Math, JSON, Date, Object, String, Array, RegExp, isFinite, isNaN, parseInt, parseFloat, encodeURIComponent, setTimeout() { return 0; }, clearTimeout() {} };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, V105: { poolFor: poolOrig }, V143S: { syncHud() { sandbox._syncs = (sandbox._syncs || 0) + 1; } } };
  sandbox.CPL = D;
  vm.runInNewContext(IC, sandbox, { filename: 'petland-v161-skill-icons.js' });
  IC_API = sandbox.SkillIcons;
  ok('window.SkillIcons 노출 · version 161 · D.V161SkillIcons 동일 · count 48 · KEYS 48 고유', !!IC_API && IC_API.version === 161 && D.V161SkillIcons === IC_API && IC_API.count() === 48 && new Set(IC_API.KEYS).size === 48);
  const aud = IC_API.audit();
  ok('audit PASS — 48종·고유 48·누락 0·중복 0·뷰박스 0 0 48 48·팔레트 8색만·외부 참조 0', aud.ok === true && aud.uniqueSvg === 48 && aud.missing.length === 0 && aud.duplicates.length === 0 && aud.bad.length === 0, aud);
  ok('커버리지 — v143 CLASS_SKILLS 12클래스 × 4슬롯(시그니처·보조2·궁극기) = 48키와 완전 일치(누락 0 · 잉여 0)',
    JSON.stringify(expectKeys.slice().sort()) === JSON.stringify(IC_API.KEYS.slice().sort()), { expect: expectKeys.length, got: IC_API.KEYS.length });
  const PAL = Object.values(IC_API.PALETTE).map((s) => s.toUpperCase());
  let svgOK = true, xmlOK = true; const svgBad = [];
  for (const k of IC_API.KEYS) {
    const s = IC_API.svg(...k.split(':'));
    if (!s || !s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48"') || !s.endsWith('</svg>')) { svgOK = false; svgBad.push(k + ':head'); continue; }
    const cols = s.match(/#[0-9A-Fa-f]{6}/g) || [];
    if (!cols.every((c) => PAL.indexOf(c.toUpperCase()) >= 0)) { svgOK = false; svgBad.push(k + ':color'); }
    if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s) || /<image|href=|url\(/.test(s)) { svgOK = false; svgBad.push(k + ':emoji/ext'); }
    /* 간단 XML 균형 검사 — self-closing 이 아닌 태그는 짝이 맞아야 한다 */
    const stack = []; const re = /<\s*(\/?)\s*([a-zA-Z]+)([^>]*?)(\/?)>/g; let mm;
    while ((mm = re.exec(s))) { if (mm[2] === 'svg' && mm[1] === '/') { if (stack.pop() !== 'svg') xmlOK = false; continue; } if (mm[4] === '/') continue; if (mm[1] === '/') { if (stack.pop() !== mm[2]) xmlOK = false; } else stack.push(mm[2]); }
    if (stack.length) xmlOK = false;
  }
  ok('48종 SVG 계약 — viewBox 0 0 48 48 · width/height 48 · 팔레트(웜크림/딥틸/골드 8색)만 · 이모지/외부참조 0 · 태그 균형', svgOK && xmlOK, svgBad.slice(0, 5));
  ok('src() = data:image/svg+xml;charset=utf-8,… (디코드 시 SVG 원문) · cssUrl() = url("data:…") · 미존재 키는 null',
    IC_API.src('knight', 'sig').startsWith('data:image/svg+xml;charset=utf-8,') && decodeURIComponent(IC_API.src('knight', 'sig').slice('data:image/svg+xml;charset=utf-8,'.length)) === IC_API.svg('knight', 'sig') &&
    IC_API.cssUrl('knight', 'ult') === 'url("' + IC_API.src('knight', 'ult') + '")' && IC_API.src('knight', 'nope') === null && IC_API.svg('nope', 'sig') === null);
  ok('v105 poolFor 런타임 래핑 — 기존 PNG 대신 SVG data URI 로 치환(시그니처/보조 모두)', D.V105.poolFor._v161 === 1 && (() => { const list = D.V105.poolFor('ranger'); return list[0].icon === IC_API.src('ranger', 'sig') && list[1].icon === IC_API.src('ranger', 'volley') && list[2].icon === IC_API.src('ranger', 'heal'); })(), D.V105.poolFor('ranger').map((x) => x.icon.slice(0, 30)));
  ok('로드 직후 v143 syncHud 즉시 동기 호출', sandbox._syncs >= 1, sandbox._syncs);

  /* v143 모듈 실제 부팅 — V161SkillIcons 있을 때 HUD 4버튼 + 편성 시트가 SVG 사용, 없을 때 기존 PNG 폴백 */
  function fakeStyle() { const p = {}; return { setProperty(k, v) { p[k] = String(v); }, getPropertyValue(k) { return p[k] || ''; }, removeProperty(k) { delete p[k]; }, _p: p }; }
  function fakeEl(id) {
    const el = { id: id || '', className: '', textContent: '', hidden: false, title: '', children: [], dataset: {}, attrs: {}, listeners: {}, innerHTML: '', style: fakeStyle(), _cls: new Set(),
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') { this.className = String(v); this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); } },
      getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
      appendChild(c) { this.children.push(c); return c; }, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, setPointerCapture() {} };
    el.classList = { add(c) { el._cls.add(c); el.className = [...el._cls].join(' '); }, remove(c) { el._cls.delete(c); el.className = [...el._cls].join(' '); }, contains(c) { return el._cls.has(c); }, toggle(c, on) { if (on === undefined) on = !el._cls.has(c); if (on) el.classList.add(c); else el.classList.remove(c); return on; } };
    return el;
  }
  function bootV143(opts) {
    const els = {}; const mk = (id) => { const e = fakeEl(id); els[id] = e; return e; };
    ['btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump', 'btnAttack', 'skillCdTxt', 'skillMpCost', 'skillCdTxt2', 'skillMpCost2', 'skillCdTxt3', 'skillMpCost3', 'ultCdTxt', 'ultTag', 'v143UltFx', 'v143UltName'].forEach(mk);
    const doc = { readyState: 'complete', getElementById(id) { return els[id] || null; }, querySelector() { return null; }, querySelectorAll() { return []; }, createElement() { return fakeEl(''); }, addEventListener() {}, body: { children: [], appendChild(c) { this.children.push(c); if (c && c.id) els[c.id] = c; return c; } } };
    const V105 = { MP_MAX: 60, SKILL_MP_COST: 20, _mp: 60, mp() { return this._mp; }, maxMp() { return 60; }, setMp(v) { this._mp = Math.max(0, Math.min(60, +v || 0)); return this._mp; }, equipped() { return { id: 'sig', kind: 'sig', ko: 'sig' }; }, equipSkill() { return true; }, openSkillSheet() {}, closeSkillSheet() {} };
    const D2 = { V105, app: { mode: 'field' }, game: { hero: { cls: opts.cls || 'knight' } }, HERO_CLASSES: {}, SKILL_ICON: {}, save() {}, UI: {}, W: {}, Sakuga: { play() {}, palForClass() { return 'azure_steel'; } } };
    CLASSES.forEach((c) => { D2.HERO_CLASSES[c] = { color: '#ffd45e', ko: c }; if (!opts.noV161) D2.SKILL_ICON[c] = 'flame_hot'; });
    const hero = { _atkT: 0, cur: 'Idle', acts: {}, play(n) { this.cur = n; } };
    const Fd = { hero, player: { x: 0, z: 0, facing: 0, hp: 80, maxHp: 120 }, skillCd: 0, camDist: 13.6, scene: {}, fx: { burst() {} } };
    D2.W.field = Fd; D2.W.heroGear = () => ({ cls: (D2.game.hero && D2.game.hero.cls) || 'knight', atk: 12 });
    D2.UI = { toast() {}, updateHeroStatus() {}, updateEmotes() {}, floatTextWorld() {} };
    const sandbox2 = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, encodeURIComponent, document: doc, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, matchMedia: () => ({ matches: false }), GameAudio: {}, innerWidth: 390, innerHeight: 844, CPL: D2 };
    sandbox2.window = sandbox2; sandbox2.self = sandbox2; sandbox2.globalThis = sandbox2;
    const ctx2 = vm.createContext(sandbox2);
    vm.runInContext(V143SRC, ctx2, { filename: 'petland-v143-skills.js' });
    if (!opts.noV161) vm.runInContext(IC, ctx2, { filename: 'petland-v161-skill-icons.js' });
    return { S: D2.V143S, els, doc, D2, api: sandbox2.SkillIcons };
  }
  let hudOK = true, hudBad = [];
  for (const c of CLASSES) {
    const b = bootV143({ cls: c }); const S = b.S, els = b.els, api = b.api;
    S.syncHud();
    const slots = S.slots(c);
    for (let i = 0; i < 3; i++) {
      const btn = els[['btnSkill', 'btnSkill2', 'btnSkill3'][i]];
      const expect = 'url("' + api.src(c, slots[i]) + '")';
      if (btn.style.getPropertyValue('--v143-ico') !== expect) { hudOK = false; hudBad.push(c + i); }
    }
    if (els.btnUlt.style.getPropertyValue('--v143-ico') !== 'url("' + api.src(c, 'ult') + '")') { hudOK = false; hudBad.push(c + ':ult'); }
    const icons = [0, 1, 2].map((i) => els[['btnSkill', 'btnSkill2', 'btnSkill3'][i]].style.getPropertyValue('--v143-ico')).concat([els.btnUlt.style.getPropertyValue('--v143-ico')]);
    if (new Set(icons).size !== 4) { hudOK = false; hudBad.push(c + ':dup'); }
  }
  ok('v143 syncHud + V161SkillIcons — 12클래스 × 4버튼(슬롯3+ULT) 전부 SVG data URI 로 칠해짐 · 클래스 안 4버튼 모두 서로 다른 고유 아이콘', hudOK, hudBad.slice(0, 6));
  const bSheet = bootV143({ cls: 'barbarian' }); bSheet.S.openSheet(0);
  const sheetEl = bSheet.doc.getElementById('v143SkillSheet');
  const imgs = (sheetEl.innerHTML.match(/<img src="([^"]*)"/g) || []);
  const sheetOK = sheetEl && sheetEl.classList.contains('open') && imgs.length > 0 && imgs.every((tag) => tag.indexOf('data:image/svg+xml') > 0) && imgs.join('|').indexOf('chibi/128') < 0;
  ok('v143 편성 시트(#v143SkillSheet) — 옵션 <img> 전부 SVG data URI (치비 PNG 참조 0)', sheetOK, { imgs: imgs.length, sample: (imgs[0] || '').slice(0, 52) });
  const bNo = bootV143({ cls: 'knight', noV161: true }); bNo.S.syncHud();
  ok('V161SkillIcons 미로드 환경에서는 기존 치비 PNG 폴백 유지 (하위 호환 · v143 기존 테스트 그대로)', bNo.els.btnSkill2.style.getPropertyValue('--v143-ico').indexOf('.png?v=162') > 0 && bNo.els.btnUlt.style.getPropertyValue('--v143-ico').indexOf('.png?v=162') > 0);
}

/* ================================================================ F) 전수 스캔 — 누락/중복/깨진 아이콘 0 */
console.log('\n=== [F] 전수 스캔 — 스킬·패시브·액션 버튼 아이콘 누락 0 ===');
{
  const have = new Set(fs.readdirSync(CHIBI_DIR).map((f) => f.replace(/\.png$/, '')));
  /* v143 CLASS_ICON + ult.icon + KIND_ICON */
  const ciBlock = V143SRC.match(/const CLASS_ICON = (\{[\s\S]*?\n  \});/)[1];
  const ci = new Function('return (' + ciBlock + ')')();
  const usedIcons = new Set(['bolt_energy', 'sparkle_pop', 'quiver_of_arrows', 'heart_hp', 'armored_boots', 'jump_spring', 'potion', 'snack', 'mp_potion']);
  for (const c of CLASSES) Object.values(ci[c] || {}).forEach((n) => usedIcons.add(n));
  const missingPng = [...usedIcons].filter((n) => !have.has(n));
  ok('v143 치비 PNG 아이콘 참조 실파일 누락 0', missingPng.length === 0, missingPng);
  /* v161 SVG 48종으로 48슬롯 전부 고유 덮임 → 중복 0 */
  const sc = IC_API ? IC_API.scan() : { total: 0 };
  let v143SlotDupBefore = 0;
  { const cnt = {}; for (const c of CLASSES) Object.values(ci[c]).forEach((n) => { cnt[n] = (cnt[n] || 0) + 1; }); v143SlotDupBefore = Object.values(cnt).filter((v) => v > 1).reduce((a, b) => a + (b - 1), 0); }
  ok('v161 이전 스킬 아이콘 중복(24슬롯) → v161 48종 고유 SVG 로 대체(누락 0 · 중복 0)', v143SlotDupBefore > 0 && sc.total === 48 && sc.missing.length === 0 && sc.duplicates.length === 0, { oldDuplicateSlots: v143SlotDupBefore, now: sc.total });
  /* 패시브(생존) 8종 아트 실파일 */
  const PASSIVE_ART = ['power', 'boots', 'orb', 'gauntlet', 'eye', 'heart', 'magnet', 'clover'];
  ok('생존 패시브 8종 아이콘 아트 실파일 누락 0', PASSIVE_ART.every((n) => fs.existsSync(P('assets/artpack/survival-aqua/' + n + '.webp'))));
  /* 액션 버튼 아이콘 — 공격(3D 무기 GLB 아이콘)·회피·점프·물약 */
  const actionFiles = ['assets/icons/chibi/128/armored_boots.png', 'assets/icons/chibi/128/jump_spring.png', 'assets/icons/chibi/128/potion.png', 'assets/icons/chibi/128/snack.png', 'assets/icons/chibi/128/mp_potion.png'];
  ok('액션 버튼(회피·점프·물약·간식·마력물약) 치비 아이콘 실파일 누락 0 · 공격 버튼 아이콘 실파일 누락 0', actionFiles.every((f) => fs.existsSync(P(f))) && CHARACTER_ICON_OK());
  function CHARACTER_ICON_OK() { return CLASSES.every((c) => { const id = c + '_w0'; const f = P('assets/icons/weapons3d/128/' + id + '.png'); return fs.existsSync(f); }); }
}

console.log('\n============================================================');
console.log('v161 char-anims-icons test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
process.exit(0);
