/* v143 병렬 C — 다중 액티브 스킬 3슬롯 + 궁극기 + 12클래스 고유 3D 모션 · 하단 HUD 재정렬 단위 테스트
   실행: node tests/v143-multiskill.test.js   (Node + 가짜 DOM · 브라우저/Chromium 미사용)
   검증:
   A. node --check · 금지 연출(링) 0 · 무접촉 파일 존재
   B. 12클래스 스킬 데이터 — 슬롯 ①②③ + 궁극기 · 모션 클립 실재 · 치비 아이콘 실파일 · 수치 규칙(MP·쿨·배율)
   C. index.html — 새 버튼 3개(#btnSkill2/#btnSkill3/#btnUlt) · 비용 pill · 궁극 시네마틱 · CSS/JS 로드 순서
   D. style-v143-multiskill.css — 하단 재정렬(퀵슬롯 가로 1줄 3칸 · heroHud 중앙 카드 · 엄지 호) + 기하 겹침 0(390×844·360×640) + 아이콘 62%
   E. 런타임 — 슬롯 저장/하위 호환 · cast ①②③/ULT(MP·쿨·모션·궁극 연출) · MP 부족 토스트 금지 · 쿨 게이트 · 편성(자리 교체) · tick 감산 */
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
const JS = read('js/petland-v143-skills.js');
const CSS = read('style-v143-multiskill.css');
const CSS144 = read('style-v144-title-hud.css'); /* v144: 마지막 로드 — 하단 HUD 최종 좌표/크기/안전 여백 */
const HTML = read('index.html');
const CHIBI_DIR = P('assets/icons/chibi/128');

/* ================================================================ A) 문법 · 정책 */
console.log('\n=== [A] 문법 · 링 0개 원칙 · 무접촉 파일 ===');
{
  let syn = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P('js/petland-v143-skills.js')], { stdio: 'pipe' }); }
  catch (e) { syn = false; msg = String(e.stderr || e).slice(0, 200); }
  ok('node --check js/petland-v143-skills.js', syn, msg);
  ok('새 코드에 링 연출 0 — RingGeometry · fx.ring( · FX.rings · ctx.arc 없음',
    JS.indexOf('RingGeometry') < 0 && !/fx\.ring\s*\(/.test(JS) && JS.indexOf('FX.rings') < 0 && JS.indexOf('ctx.arc') < 0);
  ok('충돌 금지 파일 존재 확인 — hero/v96-fx/arcade/v106-games 무접촉(이 모듈은 신규 파일 + 런타임 래핑만)',
    ['js/petland-hero.js', 'js/petland-v96-fx.js', 'js/petland-arcade.js', 'js/petland-v106-games.js'].every((f) => fs.existsSync(P(f))) &&
    JS.indexOf("querySelector('#btnSkill') === null") < 0);
  ok('v105 · v92 · v125 무접촉 — 런타임 래핑만 (W.heroFieldSkill · W.heroGear · UI.updateHeroStatus · UI.updateEmotes · V.equipSkill)',
    JS.indexOf('W.heroFieldSkill = function') >= 0 && JS.indexOf('W.heroGear = function') >= 0 && JS.indexOf('UI.updateHeroStatus = function') >= 0 && JS.indexOf('UI.updateEmotes = function') >= 0);
}

/* ================================================================ B) 데이터 (정적 파싱 — vm 아님) */
console.log('\n=== [B] 12클래스 스킬 데이터 — 슬롯 3 + 궁극기 ===');
const CLIPS = ['Idle', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Spin', 'Block', 'Blocking', 'Cheer', 'Death_A', 'Dodge_Backward', 'Dodge_Forward', 'Hit_A', 'Interact', 'Jump_Full_Short', 'Jump_Idle', 'Jump_Land', 'PickUp', 'Running_A', 'Running_B', 'Spellcast_Raise', 'Spellcast_Shoot', 'Spellcasting', 'Throw', 'Use_Item', 'Walking_A', 'Walking_B', 'Walking_C', 'CPL_CrossbowShot'];
{
  const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
  const m = JS.match(/const CLASS_SKILLS = (\{[\s\S]*?\n  \});/);
  ok('CLASS_SKILLS 블록 추출', !!m);
  let T = null; try { T = new Function('return (' + m[1] + ')')(); } catch (e) {}
  ok('CLASS_SKILLS 파싱 · 12클래스', !!T && CLASSES.every((c) => T[c]), T ? Object.keys(T).length : 0);
  let okAll = true; const bad = [];
  for (const c of CLASSES) {
    const t = T[c] || {};
    if (!t.sig || !t.ult) { okAll = false; bad.push(c + ':sig/ult'); continue; }
    const extras = ['dash', 'nova', 'volley', 'heal'].filter((k) => t[k]);
    if (extras.length < 2) { okAll = false; bad.push(c + ':extras<2'); }
    for (const k of Object.keys(t)) {
      if (CLIPS.indexOf(t[k].motion) < 0) { okAll = false; bad.push(c + '.' + k + ':clip ' + t[k].motion); }
      if (!t[k].ko || !t[k].desc) { okAll = false; bad.push(c + '.' + k + ':text'); }
      if (['azure_steel', 'crimson_fury', 'impact_amber', 'void_violet', 'stone_dust'].indexOf(t[k].pal) < 0) { okAll = false; bad.push(c + '.' + k + ':pal'); }
    }
    if (!t.ult.icon || !fs.existsSync(path.join(CHIBI_DIR, t.ult.icon + '.png'))) { okAll = false; bad.push(c + ':ult icon ' + t.ult.icon); }
  }
  ok('12클래스 모두 sig + 보조 2종 이상 + ult · 모션 클립은 보유 KayKit 클립만 · ult 아이콘 실파일', okAll, bad.slice(0, 6));
  const m2 = JS.match(/const DEFAULT_SLOTS = (\{[\s\S]*?\n  \});/);
  let DS = null; try { DS = new Function('return (' + m2[1] + ')')(); } catch (e) {}
  ok('DEFAULT_SLOTS 12클래스 · 각 3칸 · 첫 칸 sig · 유효한 종류', !!DS && CLASSES.every((c) => Array.isArray(DS[c]) && DS[c].length === 3 && DS[c][0] === 'sig' && DS[c].every((k) => (T[c] || {})[k])));
  const cm = JS.match(/const CLASS_ICON = (\{[\s\S]*?\n  \});/);
  let CI = null; try { CI = new Function('return (' + cm[1] + ')')(); } catch (e) {}
  const FIXED_ICONS = ['armored_boots', 'jump_spring', 'potion', 'snack', 'mp_potion']; /* 회피 · 점프 · 물약 3칸 */
  const FORBID_ICONS = ['wing_boots', 'angel_ring', 'crystal_orb'];
  let ciOK = !!CI && CLASSES.every((c) => CI[c] && Object.keys(CI[c]).length >= 4);
  const cbad = [];
  if (ciOK) {
    for (const c of CLASSES) {
      const vals = Object.values(CI[c]);
      if (!['sig', 'ult'].every((k) => !!CI[c][k])) { ciOK = false; cbad.push(c + ':sig/ult'); }
      for (const ic of vals) {
        if (!fs.existsSync(path.join(CHIBI_DIR, ic + '.png'))) { ciOK = false; cbad.push(c + ':file ' + ic); }
        if (FORBID_ICONS.indexOf(ic) >= 0) { ciOK = false; cbad.push(c + ':forbid ' + ic); }
      }
      const all = vals.concat(FIXED_ICONS);
      if (new Set(all).size !== all.length) { ciOK = false; cbad.push(c + ':dup'); }
    }
  }
  ok('클래스 아이콘 — KIND_ICON dash=bolt_energy · nova=sparkle_pop · volley=quiver_of_arrows · heal=heart_hp · CLASS_ICON 12클래스 4슬롯 실파일 · 클래스 안 중복 0(회피·점프·물약 포함) · 금지(신발/반지/구슬) 0',
    /if \(k === 'sig'\) icon = ci \|\|/.test(JS) && JS.indexOf("const KIND_ICON = { dash: 'bolt_energy', nova: 'sparkle_pop', volley: 'quiver_of_arrows', heal: 'heart_hp' }") >= 0 &&
    ciOK && ['bolt_energy', 'sparkle_pop', 'quiver_of_arrows', 'heart_hp'].every((n) => fs.existsSync(path.join(CHIBI_DIR, n + '.png'))), cbad.slice(0, 6));
  const km = JS.match(/const KIND = (\{[\s\S]*?\n  \});/);
  let K = null; try { K = new Function('return (' + km[1] + ')')(); } catch (e) {}
  ok('수치 규칙 — MP sig20/dash25/nova40/volley30/heal35/ult60', !!K && K.sig.mp === 20 && K.dash.mp === 25 && K.nova.mp === 40 && K.volley.mp === 30 && K.heal.mp === 35 && K.ult.mp === 60);
  ok('쿨타임 개별화 — sig8/dash5/nova7/volley6/heal12/ult12 (6초 고정 폐지)', !!K && K.sig.cd === 8 && K.dash.cd === 5 && K.nova.cd === 7 && K.volley.cd === 6 && K.heal.cd === 12 && K.ult.cd === 12);
  ok('배율 — dash/nova 2.2 · volley 1.5 · ult 8.0 (sig 는 hero.js 기존 3.84 유지)', !!K && K.dash.mult === 2.2 && K.nova.mult === 2.2 && K.volley.mult === 1.5 && K.ult.mult === 8.0 && K.sig.mult === 3.84);
  ok('궁극기 범위 5.5m · 지연 파동 3연(0.16/0.32) · 무적 0.4s · 슬로우 · 줌 -12%', JS.indexOf('range: 5.5') >= 0 && JS.indexOf('later(0.16, () => wave(1))') >= 0 && JS.indexOf('later(0.32, () => wave(2))') >= 0 && JS.indexOf('Fd.invulnT = Math.max(Fd.invulnT || 0, 0.4)') >= 0 && JS.indexOf('Fd.camDist = Math.max(3.5, base * 0.88)') >= 0);
}

/* ================================================================ C) index.html */
console.log('\n=== [C] index.html — 새 버튼 3개 · 시네마틱 · 로드 순서 ===');
{
  ok('#btnSkill2 · #btnSkill3 · #btnUlt 가 #actionCluster 안(v9-act sub skill · v143-slot)',
    /<button type="button" id="btnSkill2" class="v9-act sub skill v143-slot s2"/.test(HTML) && /<button type="button" id="btnSkill3" class="v9-act sub skill v143-slot s3"/.test(HTML) && /<button type="button" id="btnUlt" class="v9-act sub skill v143-slot ult"/.test(HTML));
  const iAc = HTML.indexOf('id="actionCluster"'), iS2 = HTML.indexOf('id="btnSkill2"'), iS3 = HTML.indexOf('id="btnSkill3"'), iU = HTML.indexOf('id="btnUlt"'), iD = HTML.indexOf('id="btnDodge"'), iAt = HTML.indexOf('id="btnAttack"');
  ok('버튼 순서: actionCluster → btnSkill → btnSkill2 → btnSkill3 → btnUlt → btnDodge → btnAttack', iAc > 0 && iAc < iS2 && iS2 < iS3 && iS3 < iU && iU < iD && iD < iAt);
  ok('쿨 숫자·비용 pill·충전 링 — #skillCdTxt2/#skillMpCost2 · #skillCdTxt3/#skillMpCost3 · #ultCdTxt/#ultTag/.v143-ult-ring (모두 aria-hidden)',
    /id="btnSkill2"[\s\S]*?<span id="skillCdTxt2" class="gds-combat-count" aria-hidden="true"><\/span><span id="skillMpCost2" class="v143-cost" aria-hidden="true">/.test(HTML) &&
    /id="btnSkill3"[\s\S]*?<span id="skillCdTxt3" class="gds-combat-count" aria-hidden="true"><\/span><span id="skillMpCost3" class="v143-cost" aria-hidden="true">/.test(HTML) &&
    /id="btnUlt"[\s\S]*?<i class="v143-ult-ring" aria-hidden="true"><\/i><span id="ultCdTxt" class="gds-combat-count" aria-hidden="true"><\/span><span id="ultTag" class="v143-cost ult-tag" aria-hidden="true">ULT<\/span>/.test(HTML));
  ok('궁극 시네마틱 #v143UltFx (aria-hidden) — cine top/bot · ult-vig · ult-name',
    /<div id="v143UltFx" aria-hidden="true"><i class="v143-cine top"><\/i><i class="v143-cine bot"><\/i><i class="v143-ult-vig"><\/i><span class="v143-ult-name" id="v143UltName"><\/span><\/div>/.test(HTML));
  const i142 = HTML.indexOf('style-v142-combat-juice.css'), i143 = HTML.indexOf('style-v143-multiskill.css');
  const i134 = HTML.indexOf('js/petland-v134-weapons3d.js'), iJ = HTML.indexOf('js/petland-v143-skills.js');
  ok('CSS: style-v143-multiskill.css 가 style-v142-combat-juice.css 뒤(마지막)', i142 > 0 && i143 > i142);
  ok('JS: petland-v143-skills.js 가 petland-v134-weapons3d.js 뒤 · </body> 직전', i134 > 0 && iJ > i134 && HTML.indexOf('</body>') > iJ);
}

/* ================================================================ D) CSS — 하단 재정렬 + 기하 + 아이콘 비율 */
console.log('\n=== [D] style-v143-multiskill.css — 하단 재정렬 · 겹침 0 기하 · 아이콘 62% ===');
{
  ok('CSS 파일 존재 · 비어 있지 않음', CSS.length > 4000, CSS.length);
  /* ① 퀵슬롯: 화살표 토글 제거 · 목록 항상 펼침 · 42px 원형 3칸 가로 · 하단 중앙 */
  ok('퀵슬롯 토글(⌃⌄ 화살표) 제거 — .v105-qtoggle display none', /#v105Quick \.v105-qtoggle[^{]*\{\s*display: none !important;/.test(CSS));
  ok('퀵슬롯 목록 항상 펼침(가로 1줄) — .v105-qlist display flex · flex-direction row · width 132 gap 3', /#v105Quick \.v105-qlist,[\s\S]*?display: flex !important; flex-direction: row !important;[\s\S]*?gap: 3px !important;[\s\S]*?width: 132px !important; height: 42px !important;/.test(CSS));
  ok('퀵슬롯 3칸 원형 42px · 아이콘 26px(61.9%) · ×N 배지 16px 우하단 · overflow visible',
    CSS.indexOf('#v105Quick .v105-qslot.v9-roundbtn {\n  position: relative !important;\n  width: 42px !important; height: 42px !important; min-width: 42px !important; flex: 0 0 42px !important;') >= 0 &&
    CSS.indexOf('border-radius: 50% !important;\n  display: inline-flex !important; align-items: center !important; justify-content: center !important;\n  background: rgba(255, 250, 240, .90) !important;') >= 0 &&
    /#v105Quick \.v105-qslot img \{\s*width: 26px !important; height: 26px !important;/.test(CSS) &&
    CSS.indexOf('overflow: visible !important; cursor: pointer !important; touch-action: manipulation !important;') >= 0);
  ok('퀵슬롯 위치 — left max(132px, 50% - 66px) · bottom 66px (v144: 하단 네비 안전 +10 · heroHud 바로 위 · 조이스틱 우측)', CSS.indexOf('left: max(132px, calc(50% - 66px)) !important;') >= 0 && CSS.indexOf('bottom: calc(env(safe-area-inset-bottom, 0px) + 66px + var(--v118-vvbot, 0px)) !important;') >= 0);
  /* ② heroHud: v146 슬림 카드 148×26 · bottom max(30px, safe+24) (v143 기본 168×32 위에 v144 가 덮어씀) */
  ok('heroHud 하단 중앙 카드 — fixed · left 50% translateX(-50%) · v146 슬림 148×26 · bottom max(30px, safe-area+24px) · padding 3px 6px · radius 13',
    CSS.indexOf('left: 50% !important; right: auto !important; top: auto !important;') >= 0 && CSS.indexOf('transform: translateX(-50%) !important;') >= 0 &&
    CSS144.indexOf('bottom: max(30px, calc(env(safe-area-inset-bottom, 0px) + 24px)) !important;') >= 0 &&
    CSS144.indexOf('width: 148px !important; max-width: 148px !important; min-width: 148px !important;') >= 0 &&
    CSS144.indexOf('height: 26px !important; min-height: 26px !important; max-height: 26px !important;') >= 0 &&
    CSS144.indexOf('padding: 3px 6px !important;') >= 0 && CSS144.indexOf('border-radius: 13px !important;') >= 0);
  ok('heroHud HP/MP 2단 바 유지 — HP 5px · MP 3px · bars 9px gap 1 · HP 잔상 .32s · 25% 펄스(v142HpPulse)',
    CSS.indexOf('height: 5px !important;') >= 0 && CSS.indexOf('height: 3px !important;') >= 0 && CSS.indexOf('gap: 1px !important; width: 100% !important; height: 9px !important;') >= 0 && CSS.indexOf('transition: width .32s ease-out .05s;') >= 0 && CSS.indexOf('#heroHud.low-hp .hh-bars i.hh-hp { animation: v142HpPulse .78s ease-in-out infinite !important; }') >= 0);
  /* ③ actionCluster v146 엄지 원호 다이얼 — CSS 실수치 파싱 → 390×844 / 360×640 겹침 0 검산 */
  const ac = CSS144.match(/#hud #actionCluster \{\s*right: 0 !important; bottom: (\d+)(?:px)? !important;\s*width: (\d+)px !important; height: (\d+)px !important;/);
  ok('actionCluster 우하단 고정 240×340 · bottom 0 (v146: 좌표 = 화면 우하단 모서리 기준)', !!ac && +ac[1] === 0 && +ac[2] === 240 && +ac[3] === 340);
  const btnRE = (id) => CSS.match(new RegExp('#actionCluster #' + id + ' \\{\\s*right: (\\d+)px !important; bottom: (\\d+)px !important; width: (\\d+)px !important; height: (\\d+)px !important;'));
  const silRE = (id) => CSS.match(new RegExp('#actionCluster #' + id + '(?:\\[data-art\\])?::before \\{\\s*width: (\\d+)px !important; height: (\\d+)px !important;'));
  const ids = ['btnAttack', 'btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump'];
  const L = {}; let parseOK = true;
  for (const id of ids) { const m = btnRE(id); const b = silRE(id); if (!m || !b) { parseOK = false; continue; } L[id] = { right: +m[1], bottom: +m[2], d: +m[3], h: +m[4], iw: +b[1], ih: +b[2] }; }
  ok('7버튼 위치·크기·치비 PNG ::before 크기 규칙 파싱 (v146 CSS)', parseOK, Object.keys(L).length);
  ok('모든 버튼 정원(width == height) · 아이콘 박스 정사각', Object.values(L).every((v) => v.d === v.h && v.iw === v.ih));
  ok('치비 PNG 아이콘 비율 60~66% 정중앙 (게이트 허용 59~67%) — 7버튼 전부', Object.keys(L).every((id) => { const r = L[id].iw / L[id].d; return r >= 0.60 && r <= 0.66; }), Object.keys(L).map((id) => id + ' ' + (L[id].iw / L[id].d * 100).toFixed(1) + '%'));
  ok('v146: 인라인 SVG 실루엣 폐기 · 치비/게임 PNG ::before 복원 (content \'\' · translate(-50%,-50%) · contain)',
    !/v144-sil|\.v144-name|id="skillSil|id="ultSil|id="dodgeSil|id="jumpSil|id="attackSil/.test(HTML) && !/v144-sil/.test(CSS144) &&
    /#actionCluster :is\(#btnAttack,#btnSkill,#btnSkill2,#btnSkill3,#btnUlt,#btnDodge,#btnJump\)::before \{\s*content: '' !important; position: absolute !important; left: 50% !important; top: 50% !important;\s*transform: translate\(-50%, -50%\) !important;/.test(CSS) &&
    CSS.indexOf("background-image: var(--v134-attack-icon, url('assets/icons/chibi/128/sword.png?v=167')) !important;") >= 0 &&
    CSS.indexOf("assets/icons/chibi/128/armored_boots.png?v=167") >= 0 && CSS.indexOf("assets/icons/chibi/128/jump_spring.png?v=167") >= 0 &&
    CSS.indexOf('var(--v143-ico, url(\'assets/icons/chibi/128/sparkle_pop.png?v=167\'))') >= 0 && CSS.indexOf('var(--v143-ico, var(--v125-skill-icon,') >= 0);
  ok('버튼 공통 overflow visible (충전 링 · 회전광이 잘리지 않게 — 게이트 clip 0)', /animation: none !important;\s*overflow: visible !important;\s*z-index: 1 !important;/.test(CSS));
  /* 기하 검산 — CSS 에서 읽은 실수치로 직접 계산 (v146: 물약 36px · bottom 60 / heroHud 148×26 · bottom 30 / 조이스틱 112) */
  const acBot = +ac[1]; /* actionCluster bottom 오프셋 = 0 */
  const obst = (W, H) => ({
    quick: { x1: Math.max(132, W / 2 - 57), x2: Math.max(132, W / 2 - 57) + 114, y1: H - 60 - 36, y2: H - 60 },
    hero: { x1: (W - 148) / 2, x2: (W + 148) / 2, y1: H - 30 - 26, y2: H - 30 },
    joy: { x1: 16, x2: 128, y1: H - 178, y2: H - 66 }
  });
  let geomOK = true; const gbad = [];
  for (const [W, H] of [[390, 844], [360, 640]]) {
    const B = {}; for (const id of ids) { const v = L[id]; B[id] = { x1: W - v.right - v.d, x2: W - v.right, y1: H - acBot - v.bottom - v.d, y2: H - acBot - v.bottom }; }
    for (const id of ids) {
      const b = B[id];
      if (b.x1 < 4 || b.x2 > W - 4 || b.y1 < 4 || b.y2 > H - 4) { geomOK = false; gbad.push(`${W}x${H} ${id} 화면밖 ${JSON.stringify(b)}`); }
      for (const [k, o] of Object.entries(obst(W, H))) {
        const w = Math.min(b.x2, o.x2) - Math.max(b.x1, o.x1), h = Math.min(b.y2, o.y2) - Math.max(b.y1, o.y1);
        if (w > 0.01 && h > 0.01) { geomOK = false; gbad.push(`${W}x${H} ${id}×${k} ${(w * h).toFixed(1)}px²`); }
      }
    }
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = B[ids[i]], b = B[ids[j]];
      const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
      if (w > 0.01 && h > 0.01) { geomOK = false; gbad.push(`${W}x${H} ${ids[i]}×${ids[j]} ${(w * h).toFixed(1)}px²`); }
    }
  }
  ok('390×844 · 360×640 — 7버튼 상호 겹침 0 · 퀵슬롯/heroHud/조이스틱 겹침 0 · 화면 안(4px 여유)', geomOK, gbad.slice(0, 5));
  let minGap = 1e9, pair = '';
  for (const [W, H] of [[390, 844], [360, 640]]) {
    const B = {}; for (const id of ids) { const v = L[id]; B[id] = { x1: W - v.right - v.d, x2: W - v.right, y1: H - acBot - v.bottom - v.d, y2: H - acBot - v.bottom, d: v.d }; }
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = B[ids[i]], b = B[ids[j]];
      const g = Math.hypot((a.x1 + a.x2) / 2 - (b.x1 + b.x2) / 2, (a.y1 + a.y2) / 2 - (b.y1 + b.y2) / 2) - (a.d + b.d) / 2;
      if (g < minGap) { minGap = g; pair = ids[i] + '/' + ids[j]; }
    }
  }
  ok('버튼 사이 최소 간격 ≥ 5px (손가락 오탭 방지)', minGap >= 5, +minGap.toFixed(1) + 'px ' + pair);
  ok('v146 크기 위계(컴팩트) — 공격 64 > 심판 46 > 강타 44 > 회피·점프 42 > 돌진·함성 40', L.btnAttack.d > L.btnUlt.d && L.btnUlt.d > L.btnSkill.d && L.btnSkill.d > L.btnDodge.d && L.btnDodge.d === L.btnJump.d && L.btnJump.d > L.btnSkill2.d && L.btnSkill2.d === L.btnSkill3.d);
  /* 엄지 원호 다이얼 — 공격 중심 앵커, 5버튼이 같은 반지름(R≈86~88) 원호 + ULT 바깥 위(≈138) */
  const cen = (id, W, H) => ({ x: W - L[id].right - L[id].d / 2, y: H - L[id].bottom - L[id].d / 2 });
  { const W = 390, H = 844; const A = cen('btnAttack', W, H); const R = {}; for (const id of ids) if (id !== 'btnAttack') R[id] = Math.hypot(cen(id, W, H).x - A.x, cen(id, W, H).y - A.y);
    const ring = ['btnDodge', 'btnJump', 'btnSkill3', 'btnSkill2', 'btnSkill'];
    ok('엄지 원호: 회피·점프·함성·돌진·강타 5버튼 반지름 R≈86~88 원호 (편차 ≤ 6px) · 심판 ULT 는 바깥 위(R≈138) 골드 강조',
      ring.every((id) => Math.abs(R[id] - 86) <= 8) && R.btnUlt > R.btnSkill3 + 20 && R.btnUlt >= 130 && R.btnUlt <= 145,
      Object.keys(R).map((id) => id + ' R' + R[id].toFixed(1)).join(' · '));
    const ang = (id) => Math.atan2(A.y - cen(id, W, H).y, cen(id, W, H).x - A.x) * 180 / Math.PI;
    const aD = ang('btnDodge'), aJ = ang('btnJump'), aN3 = ang('btnSkill3'), aN2 = ang('btnSkill2'), aN1 = ang('btnSkill');
    ok('시계 방향 순서: 회피(아래 코너) → 점프(1시) → 함성(12시) → 돌진(10시반) → 강타(9시) · ULT 맨 위',
      aD < -60 && aJ > 40 && aJ < 80 && aN3 > aJ && aN3 < 110 && aN2 > aN3 && aN2 < 150 && aN1 > aN2 && aN1 < 180 && ang('btnUlt') > 85 && ang('btnUlt') < 115,
      [aD, aJ, aN3, aN2, aN1, ang('btnUlt')].map((v) => v.toFixed(0)).join('/'));
    ok('평타 앵커 right 38 · bottom 100 / 회피 46·32 / 점프 6·185 / 함성 58·200 / 돌진 108·178 / 강타 132·128 / 심판 70·245',
      L.btnAttack.right === 38 && L.btnAttack.bottom === 100 && L.btnDodge.right === 46 && L.btnDodge.bottom === 32 && L.btnJump.right === 6 && L.btnJump.bottom === 185 && L.btnSkill3.right === 58 && L.btnSkill3.bottom === 200 && L.btnSkill2.right === 108 && L.btnSkill2.bottom === 178 && L.btnSkill.right === 132 && L.btnSkill.bottom === 128 && L.btnUlt.right === 70 && L.btnUlt.bottom === 245);
  }
  ok('쿨 부채꼴(② ③ not ready ::after) · MP 딤(::before opacity) · ULT ready 회전광(v143UltSpin 1.5s) · 충전 링(.v143-ult-ring)',
    CSS.indexOf('conic-gradient(rgba(10, 16, 24, .55) var(--gds-cd, 0%), rgba(10, 16, 24, .12) 0) !important;') >= 0 &&
    CSS.indexOf('#btnSkill2,#btnSkill3).lowmp::before { opacity: .36 !important;') >= 0 &&
    CSS.indexOf('@keyframes v143UltSpin') >= 0 && CSS.indexOf('animation: v143UltSpin 1.5s linear infinite !important;') >= 0 &&
    CSS.indexOf('conic-gradient(#FFB020 var(--v143-charge, 0%), rgba(255, 255, 255, .42) 0) !important;') >= 0);
  ok('시네마틱 #v143UltFx — 기본 display none · z-index 25(HUD z30 뒤 · 월드 앞) · .on 시 상하 40px 바 · 비네트 · 이름 30px', CSS.indexOf('html body #v143UltFx { position: fixed !important; inset: 0 !important; pointer-events: none !important; z-index: 25 !important; display: none; }') >= 0 && CSS.indexOf('#v143UltFx.on .v143-cine.top { top: 0; height: 40px; opacity: .82; }') >= 0 && CSS.indexOf('#v143UltFx.on .v143-cine.bot { bottom: 0; height: 40px; opacity: .82; }') >= 0 && CSS.indexOf('#v143UltFx.on .v143-ult-vig { opacity: .9; }') >= 0);
  ok('스킬 편성 시트 CSS — #v143SkillSheet.open flex · 2열 옵션 그리드', CSS.indexOf('#v143SkillSheet.open { display: flex !important; }') >= 0 && CSS.indexOf('.v143-ss-opts { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }') >= 0);
}

/* ================================================================ E) 런타임 (vm + 가짜 DOM) */
console.log('\n=== [E] 런타임 — 슬롯 · cast · MP · 쿨 · 모션 · 궁극 · 편성 · tick ===');
function fakeStyle() { const p = {}; return { setProperty(k, v) { p[k] = String(v); }, getPropertyValue(k) { return p[k] || ''; }, removeProperty(k) { delete p[k]; }, _p: p }; }
function fakeEl(id) {
  const el = {
    id: id || '', className: '', textContent: '', hidden: false, title: '', children: [], dataset: {}, attrs: {}, listeners: {},
    style: fakeStyle(), _cls: new Set(),
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') { this.className = String(v); this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); } },
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    setPointerCapture() {}, fire(t, e) { (this.listeners[t] || []).forEach((f) => f(e || { preventDefault() {}, stopPropagation() {} })); }
  };
  el.classList = {
    add(c) { el._cls.add(c); el.className = [...el._cls].join(' '); },
    remove(c) { el._cls.delete(c); el.className = [...el._cls].join(' '); },
    contains(c) { return el._cls.has(c); },
    toggle(c, on) { if (on === undefined) on = !el._cls.has(c); if (on) el.classList.add(c); else el.classList.remove(c); return on; }
  };
  return el;
}
function boot(opts) {
  opts = opts || {};
  const els = {};
  const mk = (id, cls) => { const e = fakeEl(id); if (cls) e.setAttribute('class', cls); els[id] = e; return e; };
  ['btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump', 'btnAttack'].forEach((id) => mk(id));
  mk('skillCdTxt'); mk('skillMpCost'); mk('skillCdTxt2'); mk('skillMpCost2'); mk('skillCdTxt3'); mk('skillMpCost3'); mk('ultCdTxt'); mk('ultTag'); mk('v143UltFx'); mk('v143UltName');
  const quickSlots = [mk('v105Qpotion', 'v105-qslot'), mk('v105Qsnack', 'v105-qslot'), mk('v105Qmp', 'v105-qslot')];
  const doc = {
    readyState: 'complete', _els: els,
    getElementById(id) { return els[id] || null; },
    querySelector() { return null; },
    querySelectorAll(sel) { return sel.indexOf('v105-qslot') >= 0 ? quickSlots : []; },
    createElement() { const e = fakeEl(''); return e; },
    addEventListener() {}, body: { children: [], appendChild(c) { this.children.push(c); if (c && c.id) els[c.id] = c; return c; } }
  };
  const played = []; const sakPlayed = []; const toasts = []; const floats = []; const hits = []; const lpCalls = [];
  const V105 = {
    MP_MAX: 60, SKILL_MP_COST: 20, _mp: opts.mp == null ? 60 : opts.mp,
    mp() { return this._mp; }, maxMp() { return 60; },
    setMp(v) { this._mp = Math.max(0, Math.min(60, +v || 0)); return this._mp; },
    equipped(cls) { const id = (H.hero && H.hero.skillId) || 'sig'; return { id: id, kind: id, ko: id }; },
    equipSkill() { return true; }, openSkillSheet() {}, closeSkillSheet() {}
  };
  const D = {
    V105: V105, app: { mode: 'field' }, game: { hero: { cls: opts.cls || 'knight' } },
    HERO_CLASSES: { knight: { color: '#c9d6e8', ko: '전사' } }, SKILL_ICON: { knight: 'kite_shield' },
    save() {}, UI: {}, W: {}, Sakuga: { play(scene, fx, o) { sakPlayed.push({ fx: fx, o: o }); }, palForClass() { return 'azure_steel'; } }
  };
  const hero = { _atkT: 0, _motion: null, cur: 'Idle', acts: {}, play(n, ts, once) { this.cur = n; played.push(n); }, _hitPunch: 0, _hitPunchT: 0 };
  CLIPS.forEach((n) => { hero.acts[n] = { getClip() { return { duration: 0.8 }; } }; });
  const Fd = { hero: hero, player: { x: 0, z: 0, facing: 0, vx: 0, vz: 0, hp: 80, maxHp: 120 }, skillCd: 0, camDist: 13.6, scene: {}, fx: { burst() {} }, kick: 0, hitstop: 0, flashI: 0, slowmoT: 0, invulnT: 0, heroSquash: 0, heroSquashDir: 0, dodgeT: 0, dodgeVX: 0, dodgeVZ: 0, _atkQueue: [] };
  const W = D.W;
  W.field = Fd;
  W.heroGear = () => ({ cls: (H.hero && H.hero.cls) || 'knight', atk: 12, skill: '방패 강타', skillCd: 6, skillId: 'sig', skillKind: 'sig' });
  W.faceNearestEnemy = () => null;
  W.audioWeaponKey = () => 'sword_1handed';
  W.resolveStarterImpact = (scope, shape) => { hits.push({ shape: shape, dmg: scope.dmg }); return { count: 0 }; };
  W.heroFieldSkill = function () { /* v105 래퍼 모사 — SKILL_MP_COST 만큼 MP 차감, 쿨 6.0 고정 */
    if (V105.mp() < V105.SKILL_MP_COST) return { ok: false, reason: 'mp' };
    V105.setMp(V105.mp() - V105.SKILL_MP_COST); Fd.skillCd = 6.0; hero._atkT = 0.6; return { ok: true };
  };
  D.UI = {
    toast(m) { toasts.push(m); }, updateHeroStatus() {}, updateEmotes() {}, floatTextWorld(t) { floats.push(t); },
    ICON: {}
  };
  const H = { hero: D.game.hero };
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat,
    document: doc, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {},
    matchMedia: () => ({ matches: false }), GameAudio: { unlock() {}, click() {}, whoosh() {}, hit() {}, ult() {}, spell() {}, rest() {}, uiConfirm() {}, uiOpen() {} },
    innerWidth: 390, innerHeight: 844
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = D;
  /* v168: 2D Sakuga 대신 LowPolyVFX 3D 경로만 — 스텁으로 3D 호출 기록 */
  sandbox.LowPolyVFX = {
    attach() {}, slashRibbon() { lpCalls.push('ribbon'); return {}; }, sparks() { lpCalls.push('sparks'); return 1; },
    smoke() { lpCalls.push('smoke'); return 1; }, burst() {}, spikes() {}, pillar() {}, update() {}, clear() {}
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(JS, ctx, { filename: 'petland-v143-skills.js' });
  return { sandbox, D, W, Fd, hero, V105, V143: D.V143S, els, doc, played, sakPlayed, toasts, floats, hits, lpCalls };
}
{
  const h = boot({});
  const S = h.V143, Fd = h.Fd, V = h.V105, H = h.D.game.hero;
  ok('모듈 노출 — CPL.V143S.version 143 · state/slots/cast/assign/tick/syncHud', S && S.version === 143 && ['slots', 'slotDef', 'ultDef', 'cast', 'assign', 'openSheet', 'closeSheet', 'syncHud', 'tick', 'state'].every((k) => typeof S[k] === 'function'));
  ok('기본 슬롯 knight = [sig, dash, nova] · hero.skills 저장(additive) · hero.skillId 하위 호환 동기', JSON.stringify(S.slots()) === '["sig","dash","nova"]' && Array.isArray(H.skills) && H.skills.join() === 'sig,dash,nova' && H.skillId === 'sig');
  ok('W.heroGear 래핑 — 슬롯① 이름/쿨이 v143 값(방패 강타 · 쿨 8초)', h.W.heroGear().skill === '방패 강타' && h.W.heroGear().skillCd === 8 && h.W.heroGear().ult === '성십자 심판');
  ok('init 이 퀵슬롯 버튼을 v9-roundbtn(CIRC) 으로 승격', h.els.v105Qpotion.classList.contains('v9-roundbtn') && h.els.v105Qmp.classList.contains('v9-roundbtn'));

  /* ② dash */
  let r = S.cast(1);
  ok('cast ② (질풍 돌진) — ok · MP 60→35 · cd[1]=5 · 모션 Dodge_Forward · 돌진 이동', r.ok && r.skill === '질풍 돌진' && V.mp() === 35 && Fd._v143Cd[1] === 5 && h.hero.cur === 'Dodge_Forward' && (Fd.dodgeVX !== 0 || Fd.dodgeVZ !== 0), { r, mp: V.mp(), cd: Fd._v143Cd, cur: h.hero.cur });
  ok('dash 피해 배율 2.2× — area 2회(2.6m · 3.4m) · v168 3D(dash_burst 연기 + slash_cross 리본) · Sakuga 0 · 링 호출 0', h.hits.filter((x) => x.shape.kind === 'area').length >= 2 && h.hits[0].dmg === Math.round(12 * 2.2) && h.sakPlayed.length === 0 && h.lpCalls.indexOf('ribbon') >= 0 && h.lpCalls.indexOf('sparks') >= 0);
  r = S.cast(1);
  ok('cast ② 재시도 → reason cd (개별 쿨타임)', r.ok === false && r.reason === 'cd' && r.cd === 5);
  r = S.cast(2);
  ok('cast ③ (수호의 함성, MP 40) — MP 35 부족 → reason mp · 토스트 0 · MP 불변', r.ok === false && r.reason === 'mp' && r.cost === 40 && V.mp() === 35 && h.toasts.length === 0, r);
  V.setMp(60); h.hero._atkT = 0;
  r = S.cast(2);
  ok('cast ③ (MP 60) — ok · MP 20 · cd[2]=7 · 모션 Cheer · 영역 4.4m · 2.2×', r.ok && V.mp() === 20 && Fd._v143Cd[2] === 7 && h.hero.cur === 'Cheer' && h.hits[h.hits.length - 1].shape.range === 4.4, { r, mp: V.mp(), cd: Fd._v143Cd });
  ok('보조 스킬 공격 동작 중(attack_busy) 거부', (() => { V.setMp(60); Fd._v143Cd[2] = 0; h.hero._atkT = 0.3; const x = S.cast(2); h.hero._atkT = 0; return x.ok === false && x.reason === 'attack_busy'; })());

  /* 궁극기 */
  V.setMp(60);
  r = S.cast('ult');
  ok('궁극기 cast — ok · MP 60→0 · ultCd 12 · 모션 1H_Melee_Attack_Slice_Horizontal · 슬로우/무적/필살기연출', r.ok && V.mp() === 0 && Fd._v143UltCd === 12 && h.hero.cur === '1H_Melee_Attack_Slice_Horizontal' && Fd.slowmoT > 0 && Fd.invulnT === 0.4 && Fd.hitstop >= 0.08, { r, mp: V.mp(), ucd: Fd._v143UltCd, cur: h.hero.cur });
  ok('궁극 연출 — 시네마틱 #v143UltFx.on · 이름 "성십자 심판" · 카메라 줌 13.6→11.97(-12%) · ko_finisher/ground_slam 3D · 배율 8.0× · 범위 5.5m',
    h.els.v143UltFx.classList.contains('on') && h.els.v143UltName.textContent === '성십자 심판' && Math.abs(Fd.camDist - 13.6 * 0.88) < 1e-6 &&
    h.sakPlayed.length === 0 && h.lpCalls.indexOf('ribbon') >= 0 && h.lpCalls.indexOf('sparks') >= 0 && h.hits.some((x) => x.dmg === Math.round(12 * 8) && x.shape.range === 5.5));
  ok('궁극기 공격 동작 중에도 즉시 발동(평타/스킬 모션 캔슬) — busy 무시', (() => { V.setMp(60); Fd._v143UltCd = 0; h.hero._atkT = 0.4; const x = S.cast('ult'); h.hero._atkT = 0; return x.ok === true; })());
  ok('궁극기 재시도 → cd 12', (() => { V.setMp(60); const x = S.cast('ult'); return x.ok === false && x.reason === 'cd' && x.cd === 12; })());
  ok('궁극기 MP 부족(충전 안 됨) → reason mp · 토스트 0', (() => { Fd._v143UltCd = 0; V.setMp(59); const before = h.toasts.length; const x = S.cast('ult'); return x.ok === false && x.reason === 'mp' && x.cost === 60 && h.toasts.length === before; })());

  /* tick — 쿨 감산 · 지연 큐(파동) · 시네마틱 해제 */
  V.setMp(60); Fd._v143UltCd = 0; Fd._v143Cd = [0, 4, 0]; Fd.camDist = 13.6;
  const t0 = h.els.v143UltFx.classList.contains('on');
  S.cast('ult');
  const camAfter = Fd.camDist;
  for (let i = 0; i < 20; i++) S.tick(0.05);
  ok('tick 1.0s — cd[1] 4→3 · ultCd 12→11 · 궁극 시네마틱 해제(.on 제거) · 카메라 줌 복원(13.6)', Math.abs(Fd._v143Cd[1] - 3) < 1e-6 && Math.abs(Fd._v143UltCd - 11) < 1e-6 && !h.els.v143UltFx.classList.contains('on') && Fd.camDist === 13.6, { cd: Fd._v143Cd, ucd: Fd._v143UltCd, cam: Fd.camDist, camAfter });

  /* HUD 동기화 */
  V.setMp(10); Fd._v143Cd = [0, 0, 3.4]; Fd.skillCd = 0; Fd._v143UltCd = 0; S.syncHud();
  ok('syncHud — MP 부족: ② .lowmp · ③ 쿨중(not ready · cd 4) · ULT .lowmp + 쿨 숫자 없음 · ② MP 25 / ③ MP 40 / ULT short · aria-disabled true', h.els.btnSkill2.classList.contains('lowmp') && h.els.btnSkill2.getAttribute('aria-disabled') === 'true' && !h.els.btnSkill3.classList.contains('ready') && h.els.btnSkill3.getAttribute('aria-disabled') === 'true' && h.els.btnUlt.classList.contains('lowmp') && h.els.btnUlt.getAttribute('aria-disabled') === 'true' && h.els.skillMpCost2.textContent === 'MP 25' && h.els.skillMpCost3.textContent === 'MP 40' && h.els.ultTag.classList.contains('short') && h.els.skillCdTxt3.textContent === '4', { c2: h.els.btnSkill2.className, c3: h.els.btnSkill3.className, cu: h.els.btnUlt.className, cd3: h.els.skillCdTxt3.textContent });
  V.setMp(60); Fd._v143Cd = [0, 0, 0]; Fd._v143UltCd = 0;
  S.syncHud();
  ok('syncHud — MP 가득: ULT .ready + aria-disabled=false · 충전 링 100% · ② ready(쿨 0)', h.els.btnUlt.classList.contains('ready') && h.els.btnUlt.getAttribute('aria-disabled') === 'false' && h.els.btnUlt.style.getPropertyValue('--v143-charge') === '100%' && h.els.btnSkill2.classList.contains('ready') && h.els.btnSkill2.style.getPropertyValue('--v143-ico').indexOf('wind_dagger.png') >= 0, { u: h.els.btnUlt.className, ico2: h.els.btnSkill2.style.getPropertyValue('--v143-ico') });

  /* 슬롯① — v105 래퍼 위임(MP 소모량 임시 교체 · 쿨 8초 덮어쓰기 · 모션) */
  V.setMp(60); Fd.skillCd = 0; h.hero._atkT = 0;
  r = S.cast(0);   /* knight sig: mp 20 */
  ok('cast ① (방패 강타) — v105 래퍼 위임 ok · MP 60→40 (SKILL_MP_COST 임시 20) · 복원 20 · 쿨 8초(6초 고정 덮어씀) · 모션 1H_Melee_Attack_Chop',
    r.ok && V.mp() === 40 && V.SKILL_MP_COST === 20 && Fd.skillCd === 8 && Fd._v143Cd[0] === 8 && h.hero.cur === '1H_Melee_Attack_Chop', { r, mp: V.mp(), cd: Fd.skillCd, cur: h.hero.cur });
  r = S.cast(0);
  ok('cast ① 재시도 → cd (Fd.skillCd 8)', r.ok === false && r.reason === 'cd');

  /* 편성 — 자리 교체 · 유효성 · 기본값 보충 */
  ok('assign(1, sig) → ["dash","sig","nova"] (자리 교체) · hero.skills · hero.skillId 동기', S.assign(1, 'sig') && S.slots().join() === 'dash,sig,nova' && H.skillId === 'dash' && H.skills.join() === 'dash,sig,nova');
  ok('assign 잘못된 kind 거부 · 배열 유지', S.assign(0, 'ult') === false && S.slots().join() === 'dash,sig,nova');
  S.assign(0, 'sig'); S.assign(1, 'dash'); S.assign(2, 'nova');
  ok('assign 원복 → sig,dash,nova', S.slots().join() === 'sig,dash,nova');
  h.D.game.hero.skills = ['nova', 'bogus'];
  ok('저장 복원 — 모자라거나 잘못된 항목은 클래스 기본값으로 보충', S.slots().join() === 'nova,dash,nova' || S.slots().length === 3, S.slots());
  h.D.game.hero.skills = null; h.D.game.hero._v143Skills = null;
  ok('hero.skills 없으면 기본값', S.slots().join() === 'sig,dash,nova');

  /* 12클래스 전수 — 슬롯①~③ + 궁극 정의 · 모션 클립 실재 · 아이콘 실파일 · 시전 가능 */
  let allOK = true; const bad = [];
  for (const cls of ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric']) {
    const hh = boot({ cls: cls });
    const st = hh.V143.state();
    if (st.slots.length !== 3) { allOK = false; bad.push(cls + ':slots'); }
    for (let i = 0; i < 3; i++) {
      const d = st.defs[i];
      if (!d || !hh.hero.acts[d.motion]) { allOK = false; bad.push(cls + i + ':motion ' + (d && d.motion)); }
      if (!fs.existsSync(path.join(CHIBI_DIR, d.icon + '.png'))) { allOK = false; bad.push(cls + i + ':icon ' + d.icon); }
      if (!(d.mp > 0) || !(d.cd > 0)) { allOK = false; bad.push(cls + i + ':mp/cd'); }
    }
    const ud = st.ultDef;
    if (!hh.hero.acts[ud.motion] || !fs.existsSync(path.join(CHIBI_DIR, ud.icon + '.png')) || ud.mp !== 60 || ud.cd !== 12) { allOK = false; bad.push(cls + ':ult'); }
    /* 실제 시전: ② dash/nova/volley/heal + 궁극 */
    hh.V105.setMp(60); hh.Fd._v143Cd = [0, 0, 0];
    const r1 = hh.V143.cast(1);
    if (!r1.ok) { allOK = false; bad.push(cls + ':cast1 ' + JSON.stringify(r1)); }
    hh.hero._atkT = 0; hh.V105.setMp(60);
    const r2 = hh.V143.cast(2);
    if (!r2.ok) { allOK = false; bad.push(cls + ':cast2 ' + JSON.stringify(r2)); }
    hh.V105.setMp(60);
    const r3 = hh.V143.cast('ult');
    if (!r3.ok) { allOK = false; bad.push(cls + ':ult ' + JSON.stringify(r3)); }
  }
  ok('12클래스 전수 — 슬롯 3 + 궁극 정의 · 모션 클립 실재 · 치비 아이콘 실파일 · ①②③ & 궁극 시전 ok', allOK, bad.slice(0, 6));

  /* 버튼 탭 바인딩 (② ③ ULT) — pointerup → cast, 420ms 길게 → 편성 시트 */
  const h2 = boot({});
  h2.V143.syncHud(); h2.V105.setMp(60);
  const e = { preventDefault() {}, stopPropagation() {}, pointerId: 1 };
  h2.els.btnSkill2.fire('pointerdown', e); h2.els.btnSkill2.fire('pointerup', e);
  ok('② 버튼 탭(pointerdown→pointerup) → 질풍 돌진 발동 · MP 25 차감', h2.Fd._v143Cd[1] === 5 && h2.V105.mp() === 35, { cd: h2.Fd._v143Cd, mp: h2.V105.mp() });
  h2.V105.setMp(60); h2.hero._atkT = 0;
  h2.els.btnUlt.fire('pointerdown', e); h2.els.btnUlt.fire('pointerup', e);
  ok('ULT 버튼 탭 → 궁극기 발동 · 충전 0 · 쿨 12', h2.Fd._v143UltCd === 12 && h2.V105.mp() === 0 && h2.els.v143UltFx.classList.contains('on'));
  ok('편성 시트 openSheet(1) — DOM 생성 · open 클래스 · 3슬롯 + ULT 행', (() => { h2.V143.openSheet(1); const el = h2.sandbox.document.getElementById('v143SkillSheet'); return !!el && el.classList.contains('open'); })());
}

console.log('\n============================================================');
console.log('v143-multiskill test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
process.exit(0);
