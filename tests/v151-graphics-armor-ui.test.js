#!/usr/bin/env node
'use strict';
/* ============================================================================
   v151 병렬 4 — 그래픽 과노출·우윳빛 물 복구 (#66779) · ultra DPR/화질 복구 (#66638)
                 · 닫기 × 벡터 SVG (#66663) · 타이틀 버튼 정리 (#66767/#66770)
                 · 가방 갑옷 직업 매칭 (#66802)
   정적(파일) + Node vm(lowspec 실동작). 브라우저(Chromium) 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const exists = (r) => fs.existsSync(P(r));
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + (detail !== undefined ? ' ' + JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}
function section(t) { console.log('\n' + t); }
function stripComments(src) { return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1'); }
function hexOf(c) { return parseInt(c, 16); }
function lum(hex) { const n = hexOf(hex); return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); }

const WORLD = read('js/petland-world.js');
const WORLD_CODE = stripComments(WORLD);
const LS = read('js/petland-lowspec.js');
const V95 = read('js/petland-v95.js');
const CSS148 = read('style-v148-title-returning.css');
const CSS125 = read('style-v125-hud.css');
const CSS121 = read('style-v121-modal-x.css');
const CSS143ST = read('style-v143-story.css');
const HTML = read('index.html');
const OPENING = read('js/petland-v143-opening.js');
const STORY = read('js/petland-v143-story.js');
const CORE = read('js/petland-v96-core.js');
const CHIBI = 'assets/icons/chibi/128/';

section('=== [A] 문법 · 불변 규칙 ===');
for (const f of ['js/petland-world.js', 'js/petland-lowspec.js', 'js/petland-v95.js', 'js/petland-v143-opening.js', 'js/petland-v143-story.js']) {
  let okc = true, err = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; err = String(e.stderr || e).slice(0, 140); }
  ok('node --check ' + f, okc, okc ? undefined : err);
}
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
ok('CSS 중괄호 균형 — style-v148-title-returning · style-v125-hud', (CSS148.match(/\{/g) || []).length === (CSS148.match(/\}/g) || []).length && (CSS125.match(/\{/g) || []).length === (CSS125.match(/\}/g) || []).length);

section('=== [B] #66779 전체 과노출 & 우윳빛 물 복구 (petland-world.js) ===');
{
  const mSun = WORLD.match(/new THREE\.DirectionalLight\(0xfff4dc,\s*([\d.]+)\)/);
  const sunI = mSun ? parseFloat(mSun[1]) : -1;
  ok('주광 DirectionalLight 1.62 → 1.18~1.22 (실측 ' + sunI + ')', sunI >= 1.18 && sunI <= 1.22 && !WORLD.includes('DirectionalLight(0xfff4dc, 1.62)'), sunI);
  ok('반구 바닥광 0x84b866 → 차분한 자연 녹색 0x5e8a54 (생성자 · TOD.hemiGndD 둘 다)', !WORLD_CODE.includes('0x84b866') && !WORLD_CODE.includes('hemiGndD: new THREE.Color(0x86b86a)') && WORLD_CODE.includes('new THREE.HemisphereLight(0xd8ecff, 0x5e8a54, 0.30)') && WORLD_CODE.includes('hemiGndD: new THREE.Color(0x5e8a54)'));
  ok('시간대 갱신 주광 낮 1.20 / 일몰 0.92 / 밤 0.34', WORLD.includes('Fd.sun.intensity = lerp(lerp(1.20, 0.92, duskAmt), 0.34, na);') && !WORLD.includes('lerp(lerp(1.62, 1.22, duskAmt)'));
  ok('달빛 호수 물 셰이더 — uDeep 0x0b5c78 · uMid 0x1594a8 · uShallow 0x48c2b8 · uFoam 0xdaf3ee', WORLD.includes('uDeep: { value: new THREE.Color(0x0b5c78) }') && WORLD.includes('uMid: { value: new THREE.Color(0x1594a8) }') && WORLD.includes('uShallow: { value: new THREE.Color(0x48c2b8) }') && WORLD.includes('uFoam: { value: new THREE.Color(0xdaf3ee) }'));
  ok('옛 우윳빛 색값 0x178fa0 / 0x45cdbc / 0xb2f2da / uFoam 0xffffff 제거', !WORLD_CODE.includes('0x178fa0') && !WORLD_CODE.includes('0x45cdbc') && !WORLD_CODE.includes('0xb2f2da') && !WORLD_CODE.includes('uFoam: { value: new THREE.Color(0xffffff) }'));
  ok('물 색조 명도 검산 — shallow(0x48c2b8) < old(0xb2f2da) · deep(0x0b5c78) < old(0x178fa0) · foam 비백색', lum('48c2b8') < lum('b2f2da') - 50 && lum('0b5c78') < lum('178fa0') - 40 && lum('daf3ee') < 250, { shallow: lum('48c2b8') | 0, oldShallow: lum('b2f2da') | 0, foam: lum('daf3ee') | 0 });
  ok('과백색 완화 — 물결 밴드 0.45/0.38 · 거품 0.94→0.78 · 반짝임 0.62+0.42·night', WORLD.includes("mix(uShallow, uFoam, 0.45), band * 0.38") && WORLD.includes('clamp(foam, 0.0, 1.0) * 0.78') && WORLD.includes('tw * (0.62 + 0.42 * uNight)') && !WORLD.includes('* 0.94'));
}

section('=== [C] #66638 모바일 화질 복구 — DPR 상한 (petland-lowspec.js) ===');
ok('상수 — DPR_MAX_HIGH_MOBILE 2.25 · DPR_MAX_HIGH_DESKTOP 2.0 · DPR_MAX_MID 1.75', LS.includes('var DPR_MAX_HIGH_MOBILE = 2.25;') && LS.includes('var DPR_MAX_HIGH_DESKTOP = 2.0;') && LS.includes('var DPR_MAX_MID = 1.75;') && !LS.includes('DPR_MAX_MID = 1.5;'));
ok('DPR 사다리 8단계 보존 [0.85 … 2.5]', LS.includes('var DPR_STEPS = [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5];'));
ok('syncDprCaps 가 DPR_MAX_MID = 1.75 로 갱신 (1.5 하드코딩 제거)', LS.includes('DPR_MAX_MID = 1.75;   /* v151: 1.5 → 1.75 */'));

function makeLowspecEnv(opts) {
  opts = opts || {};
  const state = { now: 0 };
  const sm = { enabled: true, autoUpdate: true, needsUpdate: false, type: 1 };
  const renders = [];
  const renderer = {
    _pr: 1, shadowMap: sm,
    capabilities: { getMaxAnisotropy: () => 4 },
    getContext() { return { RENDERER: 0x1F01, getExtension() { return null; }, getParameter(p) { return p === 0x1F01 ? (opts.gpu || 'Adreno (TM) 730') : ''; } }; },
    setPixelRatio(v) { renderer._pr = v; },
    getPixelRatio() { return renderer._pr; },
    render(scene, cam) { renders.push({ auto: sm.autoUpdate, needs: sm.needsUpdate, t: state.now }); sm.needsUpdate = false; }
  };
  const presets = {
    low: { dpr: 1.0, shadow: false, shadowSize: 512, particle: 0.5 },
    mid: { dpr: 1.25, shadow: true, shadowSize: 512, particle: 0.8 },
    high: { dpr: 1.5, shadow: true, shadowSize: 1024, particle: 1.0 }
  };
  const W = {
    renderer, QUALITY_PRESETS: presets, shadowSize: 512, particleScale: 0.8, isMobile: !!opts.mobile,
    quality: 'mid', qualityMode: 'auto', _autoTier: 'mid',
    setQuality(q) {
      const mode = (q === 'low' || q === 'mid' || q === 'high' || q === 'auto') ? q : 'auto';
      W.qualityMode = mode;
      const tier = mode === 'auto' ? (W._autoTier || 'mid') : mode;
      const p = presets[tier] || presets.mid;
      W.quality = tier; W.shadowSize = p.shadowSize; W.particleScale = p.particle;
      if (renderer.shadowMap.enabled !== p.shadow) { renderer.shadowMap.enabled = p.shadow; W._shadowDirty = true; }
      return { mode, tier, pr: renderer.getPixelRatio() };
    }
  };
  const sandbox = {
    console: { log() { }, warn() { }, error() { } },
    performance: { now: () => state.now },
    devicePixelRatio: opts.dpr != null ? opts.dpr : (opts.mobile ? 2.625 : 1),
    innerWidth: opts.mobile ? 390 : 1440,
    matchMedia(q) { return { matches: /pointer:\s*coarse/.test(q) ? !!opts.mobile : false }; },
    navigator: {
      userAgent: opts.mobile ? 'Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36',
      platform: opts.mobile ? 'Linux armv8l' : 'Win32',
      maxTouchPoints: opts.mobile ? 5 : 0,
      hardwareConcurrency: 8,
      deviceMemory: 8
    },
    document: { hidden: false, addEventListener() { }, documentElement: { setAttribute() { } } },
    addEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(LS, ctx, { filename: 'js/petland-lowspec.js' });
  const API = sandbox.CPL_LOWSPEC;
  const frame = (dt, scene) => { state.now += dt; renderer.render(scene || sandbox.__sceneA || (sandbox.__sceneA = {}), null); };
  const frames = (n, dt, scene) => { for (let i = 0; i < n; i++) frame(dt, scene); };
  return { sandbox, W, renderer, sm, renders, state, API, frame, frames };
}
{
  const mob = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  const st = mob.API.status();
  ok('모바일(DPR 2.625) high → 2.25 (raw 2.625 그대로 쓰지 않음 · 상한 2.25) · W.dprCap 도 2.25', st.tier === 'high' && st.dpr === 2.25 && st.maxDpr === 2.25 && mob.renderer.getPixelRatio() === 2.25 && st.dprMaxHigh === 2.25 && mob.W.dprCap === 2.25, { dpr: st.dpr, maxDpr: st.maxDpr, tier: st.tier, dprCap: mob.W.dprCap });
  mob.W.setQuality('mid');
  const stMid = mob.API.status();
  ok('모바일 mid → 1.75 상한 (1.5 → 1.75 복구)', stMid.tier === 'mid' && stMid.dpr === 1.75 && stMid.maxDpr === 1.75 && stMid.dprMaxMid === 1.75, { dpr: stMid.dpr, maxDpr: stMid.maxDpr });
  mob.W.setQuality('low');
  ok('모바일 low → 1.0 하한 유지 · 그림자 OFF', mob.API.status().dpr === 1.0 && mob.sm.enabled === false);

  const dsk = makeLowspecEnv({ mobile: false, dpr: 3 });
  ok('데스크톱 high → 2.0 상한 유지', dsk.API.status().dpr === 2.0 && dsk.renderer.getPixelRatio() === 2.0);
  dsk.W.setQuality('mid');
  ok('데스크톱 mid → 1.75 상한', dsk.API.status().dpr === 1.75 && dsk.renderer.getPixelRatio() === 1.75);

  const drs = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  drs.W.setQuality('auto');
  ok('DRS auto 시작 — 2.25 · drsActive', drs.API.status().dpr === 2.25 && drs.API.status().drsActive === true);
  drs.frames(Math.round(7000 / 50), 50);
  ok('DRS <25fps 5초+ → 2.25→2.0 1단계 하향', drs.renderer.getPixelRatio() === 2.0 && drs.API.status().drsChanges === 1, { pr: drs.renderer.getPixelRatio(), why: drs.API.status().lastDrsReason });
  drs.frames(Math.round(9000 / 17), 17);
  ok('DRS ≥56fps 6초+ → 2.25 복귀 (상한 2.25)', drs.renderer.getPixelRatio() === 2.25 && drs.API.status().dpr === 2.25 && drs.API.status().maxDpr === 2.25);
}

section('=== [D] #66663 깨진 빨간 ✕ → 매끄러운 둥근 벡터 인라인 SVG × ===');
{
  const svgCount = (CSS125.match(/data:image\/svg\+xml/g) || []).length;
  ok('style-v125-hud.css: close_x.png 비트맵 url 제거 · 둥근 벡터 SVG 2곳(시트 헤더 F · 오락실/단계 지도 ⑨)', svgCount === 2 && !/url\([^)]*close_x\.png/.test(CSS125), svgCount);
  ok('벡터 × — stroke linecap round · 22px · 딥틸 #3A3F45 (두 곳 모두)', (CSS125.match(/data:image\/svg\+xml,%3Csvg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6\.5 6\.5l11 11M17\.5 6\.5l-11 11' fill='none' stroke='%233A3F45' stroke-width='2\.4' stroke-linecap='round'\/%3E%3C\/svg%3E/g) || []).length === 2 && (CSS125.match(/background-size: 22px 22px !important/g) || []).length >= 2 && CSS125.includes('center / 22px 22px no-repeat !important'));
  ok('v121 모달 닫기 표준(인라인 SVG · round) 유지', CSS121.includes("stroke-linecap='round'") && CSS121.includes('data:image/svg+xml'));
  ok('스토리 닫기 버튼(v143-story.js)도 빨간 비트맵 → 인라인 SVG · data-v143st-close 클릭 핸들러 불변', STORY.includes('class="v143st-x" data-v143st-close="1" aria-label="스토리 닫기"><svg viewBox="0 0 24 24"') && !/<img src="' \+ ICON \+ 'close_x\.png/.test(STORY) && STORY.includes('stroke-linecap="round"') && CSS143ST.includes('html body #v143StoryLayer .v143st-x svg'));
  ok('index.html 에 닫기 버튼용 close_x.png 이미지 0 (모달 닫기는 JS/CSS 렌더)', !/close_x\.png/.test(HTML));
}

section('=== [E] #66767/#66770 타이틀 버튼 — 화살표 제거·치비 검 아이콘·펄스 제거·두 버튼 통일 ===');
{
  const m = HTML.match(/<button id="btnStart"[^>]*>([\s\S]*?)<\/button>/);
  const inner = m ? m[1] : '';
  ok('#btnStart 앞쪽에 치비 검 아이콘(gds-start-ico · sword.png) + 라벨 순서 유지', /<span class="gds-start-ico"[^>]*><img src="assets\/icons\/chibi\/128\/sword\.png\?v=162"[^>]*><\/span><span id="titleStartLabel">시작하기!<\/span>/.test(inner), inner);
  ok('sword.png 실존', exists(CHIBI + 'sword.png'));
  ok('CSS: `.gds-arrow` 화살표 숨김(display none) · `.gds-start-ico` 22px', /\.gds-arrow\s*\{\s*display:\s*none !important;/.test(CSS148) && /\.gds-start-ico\s*\{[^}]*width:\s*22px !important; height:\s*22px !important/.test(CSS148) && /\.gds-start-ico img\s*\{[^}]*width:\s*22px !important; height:\s*22px !important/.test(CSS148));
  ok('CSS: `.pp-pulse` 애니메이션 제거(animation: none) · JS(open) pp-pulse 추가 0', /#titleScr #btnStart\.pp-pulse\s*\{\s*animation:\s*none !important;\s*\}/.test(CSS148) && !/classList\.add\('pp-pulse'\)/.test(OPENING));
  const baseBlock = CSS148.slice(CSS148.indexOf('html body .gds-title #btnStart.title-start.gds-action {'), CSS148.indexOf('/* 광택 스윕'));
  const resetBlock = CSS148.slice(CSS148.indexOf('html body #titleScr #btnTitleReset {'), CSS148.indexOf('html body #titleScr #btnTitleReset[hidden]'));
  ok('두 버튼 테두리 1.5px 통일 (주 #D9B45B · 보조 #0E4B52)', baseBlock.includes('border: 1.5px solid #D9B45B !important;') && resetBlock.includes('border: 1.5px solid #0E4B52 !important;'));
  ok('두 버튼 높이 46px · radius 14 통일', baseBlock.includes('height: 46px !important;') && baseBlock.includes('border-radius: 14px !important;') && resetBlock.includes('height: 46px !important;') && resetBlock.includes('border-radius: 14px !important;'));
  ok('두 버튼 글자 크기 16px 통일 (19 · 13 혼재 제거)', baseBlock.includes('font-size: 16px !important;') && resetBlock.includes('font-size: 16px !important;') && !baseBlock.includes('font-size: 19px') && !resetBlock.includes('font-size: 13px'));
  ok('v148 계약 유지 — 패밀리(딥틸 #0F555D · 0 2px 0 #09363B · width 100% · grid 2열)', baseBlock.includes('background: #0F555D !important;') && baseBlock.includes('box-shadow: 0 2px 0 #09363B !important;') && baseBlock.includes('width: 100% !important; max-width: 100% !important;') && baseBlock.includes('grid-row: 2 !important; grid-column: 2 !important;'));
}

section('=== [F] #66802 가방 갑옷 직업 매칭 (petland-v95.js) ===');
{
  const sig = V95.indexOf('const CLASS_ARMOR = {');
  const end = V95.indexOf('};', sig);
  ok('CLASS_ARMOR 표 존재(12클래스)', sig > 0 && end > sig);
  let map = null;
  try { map = new Function('return ' + V95.slice(sig + 'const CLASS_ARMOR = '.length, end + 1))(); } catch (e) { console.log('  map eval err', e.message); }
  const CLS = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
  ok('CLASS_ARMOR 12클래스 = D.HERO_CLASSES 5 + v96 7', !!map && Object.keys(map).sort().join(',') === CLS.slice().sort().join(','), map && Object.keys(map));
  const names = new Set(); let shapeOk = true; const badIcons = [];
  if (map) for (const c of CLS) {
    const a = map[c];
    if (!a || !a.name || !a.theme || !a.ink || !a.soft || !a.icon || !a.desc) shapeOk = false;
    if (a) { names.add(a.name); if (!exists(CHIBI + a.icon + '.png')) badIcons.push(a.icon); }
  }
  ok('전 클래스 name · theme · ink · soft · icon · desc 6필드 완비', shapeOk);
  ok('클래스별 아이콘 파일 실존 · 이름 12종 전부 고유', badIcons.length === 0 && names.size === 12, { badIcons, names: names.size });
  if (map) {
    ok('knight 강철 판금 + 붉은 망토 · mage 별빛 로브 · ranger 숲 가죽 튜닉', /강철/.test(map.knight.name) && /붉은 망토/.test(map.knight.desc) && map.knight.icon === 'chest_plate_armor' && /별빛/.test(map.mage.name) && /숲/.test(map.ranger.name) && /가죽/.test(map.ranger.name));
    ok('paladin 황금 판금 · barbarian 야수 가죽 · rogue 그림자 가죽 · vampire 핏빛 망토(cape)', /황금/.test(map.paladin.name) && map.paladin.icon === 'golden_armor' && /야수/.test(map.barbarian.name) && map.barbarian.icon === 'leather_armor' && /그림자/.test(map.rogue.name) && /가죽/.test(map.rogue.name) && /핏빛/.test(map.vampire.name) && map.vampire.icon === 'cape');
  }
  ok('armorInfo(cls) — st.cls(현재 캐릭터) 기준 폴백 knight', V95.includes('function armorInfo(cls){') && V95.includes("D.CLASS_ARMOR = CLASS_ARMOR;"));
  ok('armorCard() — 직업 갑옷 이름·설명·아이콘·테마 칩(data-armor-theme) 렌더', V95.includes("const st = W.equipState(); const on = st.armorOn; const ar = armorInfo(st.cls);") && V95.includes("data-armor-cls=\"' + esc(st.cls) + '\">") && V95.includes("src=\"assets/icons/chibi/128/' + ar.icon + '.png?v=162\"") && V95.includes('data-armor-theme="') && V95.includes('esc(ar.name)') && V95.includes('esc(ar.desc)') && V95.includes('eq-armor-chip'));
  ok('착용 토스트(2곳) · autoEquipBest · equipHtml 폴백 모두 armorInfo 사용', (V95.match(/armorInfo\(st\.cls\)\.name/g) || []).length === 2 && V95.includes('changed.push(armorInfo(cls).name)') && V95.includes("armorInfo(cls).icon + '.png?v=162'"));
  ok("비주석 코드에 하드코딩 '여행자 튜닉' 잔존 0", stripComments(V95).indexOf('여행자 튜닉') < 0);
}

console.log('\n============================================================');
console.log('v151 graphics armor ui test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
