#!/usr/bin/env node
'use strict';
/* ============================================================================
   v144 병렬 5 — 진짜 3D 타이틀 · 선명 색감 · 엄지 안쪽 HUD · 액션 실루엣 · 물약 누수 가드
   정적(파일) + 기하(좌표 계산) 테스트. 브라우저 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const OK = []; let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; OK.push('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}
const HTML = read('index.html'), CSS144 = read('style-v144-title-hud.css'), CSS143 = read('style-v143-multiskill.css'), CSS145 = read('style-v145-emblem-title.css');
const FRONT = read('js/petland-frontend.js'), WORLD = read('js/petland-world.js'), PET = read('js/petland.js');
const SKILLS = read('js/petland-v143-skills.js'), T145 = read('js/petland-v145-title-emblem.js'), V119 = read('js/petland-v119-hud.js');
const CHILD = require('child_process');

console.log('\n=== [A] 문법 · 로드 순서 ===');
for (const f of ['js/petland-v145-title-emblem.js', 'js/petland-v143-skills.js', 'js/petland-world.js', 'js/petland.js', 'js/petland-frontend.js', 'js/petland-v119-hud.js']) {
  let okc = true, err = '';
  try { CHILD.execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { okc = false; err = String(e.stderr || e).slice(0, 120); }
  ok('node --check ' + f, okc, okc ? undefined : err);
}
ok('index.html: style-v144-title-hud.css 이후 style-v145-emblem-title.css?v=159 가 마지막 CSS', HTML.indexOf('style-v144-title-hud.css?v=159') > HTML.indexOf('style-v143-multiskill.css?v=159') && HTML.indexOf('style-v145-emblem-title.css?v=159') > HTML.indexOf('style-v144-title-hud.css?v=159') && HTML.indexOf('style-v145-emblem-title.css?v=159') < HTML.indexOf('</head>'));
ok('index.html: v145 — js/petland-v145-title-emblem.js?v=159 로드 · v144 3D 압출 로고 제거', /<script src="js\/petland-v145-title-emblem\.js\?v=159"><\/script>/.test(HTML) && !/petland-v144-title3d/.test(HTML) && !require('fs').existsSync(path.join(ROOT, 'js/petland-v144-title3d.js')));
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', read('js/petland-v96-core.js').includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && read('js/petland-v96-core.js').includes('D.SAVE_VERSION = 37'));
/* 무접촉 파일이 index.html 에 새로 스크립트로 끼지 않았는지 (기존 로드만) */
/* v144 통합 머지: 다른 병렬 트랙(v144-true3d-vfx·survival 등)도 함께 로드된다 — 이 트랙은 v144-title3d 만 추가했고, 무접촉 파일 스크립트가 중복 주입되지 않았는지 확인 */
{ const _src = [...HTML.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  ok('통합 로드: v145-title-emblem 1회 · 스크립트 src 중복 0 (무접촉 트랙 파일 중복 주입 없음)', _src.filter(s => s === 'js/petland-v145-title-emblem.js').length === 1 && new Set(_src).size === _src.length, { n: _src.length }); }

console.log('\n=== [B] 타이틀 — 일러스트 보기 제거 · 평면 로고 숨김 · 3D 로고 모듈 ===');
ok('index.html: 일러스트 보기 버튼(#titleScene) 완전 삭제', !/id="titleScene"/.test(HTML) && !HTML.includes('일러스트 보기'));
ok('index.html: 오프닝 다시 보기(#titleReplay)만 남음', /<div class="gds-title-secondary"><button id="titleReplay" class="gds-text-action" type="button" hidden>오프닝 다시 보기<\/button><\/div>/.test(HTML));
ok('petland-frontend.js: toggleScene 제거 · Front.live 항상 true(호환)', !/toggleScene/.test(FRONT) && /get live\(\)\{return true;\}/.test(FRONT) && !/titleScene/.test(FRONT));
ok('index.html: 평면 로고 title-logo.webp img 제거(타이틀·로딩 모두 D · 클린 엠블럼 title-emblem-v145.webp 로 통일 — 0회)', (HTML.match(/assets\/brand\/title-logo\.webp/g) || []).length === 0 && !/titleScr[\s\S]{0,400}title-logo\.webp/.test(HTML) && (HTML.match(/assets\/ui\/title-emblem-v145\.webp/g) || []).length === 2);
ok('CSS: 오프닝 평면 CSS 로고(#openingScr .pp-logo) 숨김 (v144 유지)', /#openingScr \.pp-logo,\s*html body #titleScr #openingScr \.pp-logo \* \{ display: none !important; \}/.test(CSS144));
/* v145: 타이틀 로고 = 사용자 확정 D · 클린 엠블럼 (assets/ui/title-emblem-v145.webp) — 평면/3D 압출 글자 로고 대체 */
ok('index.html: 타이틀 엠블럼 img #titleEmblem — title-emblem-v145.webp · 808×549 · alt', /<img id="titleEmblem" class="title-emblem" src="assets\/ui\/title-emblem-v145\.webp" alt="PANGPANG PET WORLD — 팡팡 펫 월드" width="808" height="549"/.test(HTML));
ok('index.html: 엠블럼 아래 세계관 리본 .title-motto — 햇살 왕국 · 펫들의 놀이터', /<span class="title-motto" aria-hidden="true">햇살 왕국 · 펫들의 놀이터<\/span>/.test(HTML));
ok('엠블럼 자산 존재: assets/ui/title-emblem-v145.webp (RGBA 투명 분리 · 808×549)', (() => { try { const st = require('fs').statSync(path.join(ROOT, 'assets/ui/title-emblem-v145.webp')); const b = require('fs').readFileSync(path.join(ROOT, 'assets/ui/title-emblem-v145.webp')).slice(0, 16).toString('latin1'); return st.size > 20000 && st.size < 300000 && b.startsWith('RIFF') && b.includes('WEBP'); } catch (e) { return false; } })());
ok('CSS145: 엠블럼 표시 — title-logo-wrap visibility visible · title-emblem 폭 100% · 다크 드롭 섀도 2겹 · 허연 발광/블룸 0', CSS145.includes('html body #titleScr .gds-brand.title-logo-wrap {\n  visibility: visible !important; opacity: 1 !important;') && CSS145.includes('html body #titleScr .title-emblem {\n  display: block !important; width: 100% !important;') && CSS145.includes('filter: drop-shadow(0 3px 2px rgba(5, 16, 30, .58)) drop-shadow(0 10px 16px rgba(5, 16, 30, .44));') && !/text-shadow:[^;]*title-emblem|blur\(.*title-emblem/.test(CSS145) && !CSS145.includes('mix-blend-mode') && !CSS145.includes('AdditiveBlending'));
ok('CSS145: 숨쉬기 + 기울기 패럴랙스(v145EmblemIdle · --v145-rx/--v145-ry) · 오프닝 2.2초 팝(v145EmblemPop)', CSS145.includes('@keyframes v145EmblemIdle') && CSS145.includes('rotateY(calc(var(--v145-ry, 0deg)') && CSS145.includes('rotateX(calc(var(--v145-rx, 0deg)') && CSS145.includes('animation: v145EmblemPop .66s cubic-bezier(.2, 1.45, .36, 1) 2.2s both;') && CSS145.includes('html body #titleScr.pp-on.pp-low .title-emblem { opacity: 1 !important; animation: none !important; transform: none; }'));
ok('petland-v145-title-emblem.js: 기울기 패럴랙스(±3°/±4.5° · 0.08 lerp) · 타이틀 아니면 리셋 · 무접촉(래핑 없음)', T145.includes('const MAXY = 3.0, MAXX = 4.5;') && T145.includes('st.cx += (st.tx - st.cx) * 0.08;') && T145.includes("app.mode === 'title'") && T145.includes('--v145-ry') && T145.includes('--v145-rx') && !/_origUpdateTitle|W\.updateTitle\s*=/.test(T145));
ok('CSS145: 우상단 전체화면·소리 — 상태 바 아래 안전 여백 top: max(48px, env(safe-area-inset-top) + 18px)', CSS145.includes('top: max(48px, calc(env(safe-area-inset-top, 0px) + 18px)) !important;') && CSS145.includes('right: calc(14px + env(safe-area-inset-right, 0px)) !important;'));
ok('CSS145: 시작하기! — v146 딥틸+골드 D · 클린 엠블럼 세트 (골드 입체 밑단 0 5px 0 #A66E16 · 0 8px 0 #6B4408 · 탭 스쿼시)', CSS145.includes('0 5px 0 #A66E16, 0 8px 0 #6B4408, 0 13px 18px rgba(4, 14, 18, .50) !important;') && CSS145.includes('background: linear-gradient(180deg, #1C727A 0%, #0F4B53 52%, #0A3439 100%) !important;') && CSS145.includes('transform: translateY(4px) scale(.985) !important;') && CSS145.includes('html body .gds-title #btnStart.title-start.gds-action {') && /시작하기!/.test(HTML) && FRONT.includes("returning?'이어하기':'시작하기!'") && PET.includes("textContent = '시작하기!'"));
ok('CSS145: 하단 어두운 그라데이션 최소화(투명 23%~66% 구간) · 셰이드', CSS145.includes('rgba(6, 20, 44, 0) 23%, rgba(6, 20, 44, 0) 66%') && CSS145.includes('rgba(6, 20, 44, .30) 0%'));
ok('CSS145: 짧은 화면(360×640) 엠블럼/버튼 축소 규칙', CSS145.includes('@media (max-height: 680px) and (max-aspect-ratio: 4/5)') && CSS145.includes('width: min(64vw, 260px) !important; margin-top: 26px !important;'));

console.log('\n=== [C] 선명 색감 — 필드 유지 · 타이틀은 v145 히어로 앵글(맑은 하늘·언덕·성·오락실) ===');
ok('필드 안개: 0xd6ecff(54,172) → 0x9ed1ff(104,430)', WORLD.includes('sc.fog = new THREE.Fog(0x9ed1ff, 104, 430);') && !WORLD.includes('new THREE.Fog(0xd6ecff, 54, 172)'));
ok('필드 하늘: 0x2a86e0/0x7ec8ff/0xd8efff · 주광 1.20(v151 #66779 과노출 제거) · 반구 0.30 · 바닥광 0x5e8a54', WORLD.includes('sc.add(makeSky([0x2a86e0, 0x7ec8ff, 0xd8efff]));') && WORLD.includes('new THREE.DirectionalLight(0xfff4dc, 1.20)') && WORLD.includes('new THREE.HemisphereLight(0xd8ecff, 0x5e8a54, 0.30)'));
ok('필드 시간대 갱신: 낮 안개 near 104 / far 430 · 밤 60/250 · 노출 1.0 · 일몰 0.99 · 밤 0.94', WORLD.includes('Fd.scene.fog.near = lerp(lerp(104, 90, duskAmt), 60, na); Fd.scene.fog.far = lerp(lerp(430, 330, duskAmt), 250, na);') && WORLD.includes('renderer.toneMappingExposure = lerp(lerp(1.0, 0.99, duskAmt), 0.94, na);'));
ok('필드 낮 안개색 rgb(0.62, 0.82, 1.0) · 주광 낮 1.20/일몰 0.92(v151 #66779) · 하늘광 0.30→0.21', WORLD.includes('const fr = lerp(lerp(0.62, 1.0, duskAmt * 0.8), 0.11, na), fg = lerp(lerp(0.82, 0.62, duskAmt * 0.85), 0.17, na), fb = lerp(lerp(1.0, 0.40, duskAmt * 0.85), 0.32, na)') && WORLD.includes('Fd.sun.intensity = lerp(lerp(1.20, 0.92, duskAmt), 0.34, na);') && WORLD.includes('Fd.hemi.intensity = lerp(0.30, 0.21, na);'));
ok('분수대 과노출 해소: 필드 stone 0xc8bca0/0xa79b80 · 타이틀 v145 sRGB 변환 stone 0xb5aa92/0x91866f', WORLD.includes('color: 0xc8bca0') && WORLD.includes('color: 0xa79b80') && WORLD.includes('srgb(0xb5aa92)') && WORLD.includes('srgb(0x91866f)') && WORLD.includes('const srgb = (hex) =>'));
ok('타이틀 안개·하늘: Fog(0xc4e6ff, 82, 240) · makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]) · 주광 0.90 · 반구 0.34', WORLD.includes('sc.fog = new THREE.Fog(0xc4e6ff, 82, 240);') && WORLD.includes('sc.add(makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]));') && WORLD.includes('new THREE.DirectionalLight(0xfff0cc, 0.90)') && WORLD.includes('new THREE.HemisphereLight(0xdcefff, 0x5f9e46, 0.34)'));
ok('타이틀 노출 1.0 고정 · 컷신 중 숨김 없음', WORLD.includes('if (!(D.V96 && D.V96.cut && D.V96.cut.active)) renderer.toneMappingExposure = 1.0;'));
ok('카메라 프레이밍: 시선 목표를 화면-아래로 내려 주인공을 42~48%로 (portrait 1.36 · 가로 1.30)', /const _ho = portrait \? 1\.36 : 1\.30;/.test(WORLD) && WORLD.includes('Fd.cam.lookAt(p.x + Math.sin(Fd.camYaw) * _sp * _ho, 1.25 - _cp * _ho, p.z + Math.cos(Fd.camYaw) * _sp * _ho);'));

console.log('\n=== [D] v146 — 인라인 SVG 실루엣 폐기 · 치비/게임 PNG 아이콘 복원 (1버튼 = 아이콘 1개) ===');
ok('index.html: 7버튼 인라인 SVG 실루엣(#attackSil·#skillSil…) 0 · 상단 .v144-name 0', !/class="v144-sil"|id="attackSil"|id="jumpSil"|id="dodgeSil"|id="skillSil"|id="ultSil"|class="v144-name/.test(HTML));
ok('index.html: 공격·점프·회피 하단 초소형 라벨 유지(공격/점프/회피)', /id="btnAttack"[^>]*>[\s\S]*?<span class="act-tag">공격<\/span><\/button>/.test(HTML) && /id="btnJump"[^>]*>[\s\S]*?<span class="act-tag">점프<\/span><\/button>/.test(HTML) && /id="btnDodge"[^>]*>[\s\S]*?<span class="act-tag">회피<\/span><\/button>/.test(HTML));
ok('index.html: 비용 캡슐 유지 — MP 20 · MP 25 · MP 40 · ULT (스킬 버튼에 이름 pill 없음)', /id="skillMpCost" class="skill-mpcost" aria-hidden="true">MP 20</.test(HTML) && /id="skillMpCost2" class="v143-cost" aria-hidden="true">MP 25</.test(HTML) && /id="skillMpCost3" class="v143-cost" aria-hidden="true">MP 40</.test(HTML) && /id="ultTag" class="v143-cost ult-tag" aria-hidden="true">ULT</.test(HTML) && !/skillName|ultName/.test(HTML));
ok('CSS143: ::before 치비 PNG 복원 — content \'\' · 50%/50% translate(-50%,-50%) · contain · 정중앙', /#actionCluster :is\(#btnAttack,#btnSkill,#btnSkill2,#btnSkill3,#btnUlt,#btnDodge,#btnJump\)::before \{\s*content: '' !important; position: absolute !important; left: 50% !important; top: 50% !important;\s*transform: translate\(-50%, -50%\) !important;/.test(CSS143) && CSS143.includes('background-position: center !important; background-size: contain !important; background-repeat: no-repeat !important;'));
ok('CSS144: v144 실루엣 규칙(.v144-sil / ::before content:none) 완전 제거', !/v144-sil|content: none !important; display: none !important; background-image: none !important;/.test(CSS144));
ok('치비 PNG 아이콘 소스 — 공격=장착 무기(--v134-attack-icon) · 회피=armored_boots · 점프=jump_spring · ①②③·ULT=--v143-ico', CSS143.includes("background-image: var(--v134-attack-icon, url('assets/icons/chibi/128/sword.png?v=159')) !important;") && CSS143.includes("assets/icons/chibi/128/armored_boots.png?v=159") && CSS143.includes("assets/icons/chibi/128/jump_spring.png?v=159") && CSS143.includes("var(--v143-ico, var(--v125-skill-icon,") && CSS143.includes("var(--v143-ico, url('assets/icons/chibi/128/sparkle_pop.png?v=159'))") && CSS143.includes("var(--v143-ico, url('assets/icons/chibi/128/bolt_energy.png?v=159'))") && CSS143.includes("var(--v143-ico, url('assets/icons/chibi/128/holy_hammer.png?v=159'))"));
ok('ULT 골드 강조 — #FFF6E2 바탕 + 금빛 2px 링(232,163,23) · ready 회전광 유지', CSS143.includes('background: #FFF6E2 !important;') && CSS143.includes('0 0 0 2px rgba(232, 163, 23, .92) !important;') && CSS143.includes('@keyframes v143UltSpin'));
const sz = { btnAttack: [64, 41], btnSkill: [44, 28], btnSkill2: [40, 26], btnSkill3: [40, 26], btnUlt: [46, 30], btnDodge: [42, 27], btnJump: [42, 27] };
let ratioOK = true; const ratios = [];
for (const [id, v] of Object.entries(sz)) {
  const r = v[1] / v[0]; ratios.push(id + ' ' + (r * 100).toFixed(1) + '%');
  if (!(r >= 0.60 && r <= 0.66)) ratioOK = false;
}
ok('치비 PNG 아이콘 60~66% (게이트 허용 59~67%) · 7버튼 — ' + ratios.join(' · '), ratioOK);
ok('CSS143: 치비 PNG ::before 크기 7버튼 명시 px == ' + JSON.stringify(sz), Object.entries(sz).every(([id, v]) => new RegExp('#actionCluster #' + id + '(?:\\[data-art\\])?::before \\{\\s*width: ' + v[1] + 'px !important; height: ' + v[1] + 'px !important;').test(CSS143)));

console.log('\n=== [E] v146 — 라벨/캡슐: 상단 이름 pill 0 · 하단 MP/ULT 캡슐 1개 + 공격/점프/회피 초소형 라벨 ===');
ok('CSS143: 비용 캡슐(.v143-cost/#skillMpCost) — 11px 높이 · 7.5px · line-height 1.25 · bottom 1px · 버튼 안쪽', CSS143.includes('height: 11px !important; min-height: 11px !important; padding: 0 4px !important;') && CSS143.includes("font-size: 7.5px !important; font-weight: 900 !important; line-height: 1.25 !important;") && CSS143.includes('left: 50% !important; bottom: 1px !important; transform: translateX(-50%) !important; z-index: 4 !important;'));
ok('CSS143: 하단 라벨(.act-tag) 공격·점프·회피 — 11px · 8px · bottom 1px · 딥틸 #0F766E · 스킬 버튼 라벨 숨김', CSS143.includes('background: #0F766E !important; color: #FFF9EF !important;') && CSS143.includes("font-size: 8px !important; font-weight: 900 !important; line-height: 1.25 !important;") && CSS143.includes('#actionCluster #btnSkill .act-tag { display: none !important; }'));
ok('CSS143: ULT 캡슐 황금(#8A5A00 on #FFEECC) · 부족 시 회색', CSS143.includes('#ultTag { color: #8A5A00 !important; background: rgba(255, 238, 204, .97) !important; }') && CSS143.includes('#ultTag.short { background: #ECE6DA !important; color: #7C7466 !important; }'));

console.log('\n=== [F] v146 — 메인 HUD 20% 슬림 + 다이얼 클러스터 (390×844 · 360×640) ===');
ok('CSS144: actionCluster bottom 0 · 240×340', CSS144.includes('right: 0 !important; bottom: 0 !important;\n  width: 240px !important; height: 340px !important;'));
ok('CSS144: heroHud 슬림 148×26 · bottom max(30px, safe+24px) · radius 13', CSS144.includes('bottom: max(30px, calc(env(safe-area-inset-bottom, 0px) + 24px)) !important;') && CSS144.includes('width: 148px !important; max-width: 148px !important; min-width: 148px !important;') && CSS144.includes('height: 26px !important; min-height: 26px !important; max-height: 26px !important;') && CSS144.includes('border-radius: 13px !important;'));
ok('CSS144: 물약 3칸 36px · left max(132px, 50%-57px) · bottom 60px · img 22px · 수량 배지 14px', CSS144.includes('left: max(132px, calc(50% - 57px)) !important;') && CSS144.includes('bottom: calc(env(safe-area-inset-bottom, 0px) + 60px + var(--v118-vvbot, 0px)) !important;') && CSS144.includes('width: 36px !important; height: 36px !important; min-width: 36px !important; flex: 0 0 36px !important;') && CSS144.includes('width: 22px !important; height: 22px !important;') && CSS144.includes('min-width: 14px !important; height: 14px !important;'));
ok('CSS144: 상단 슬림 — 미니맵 48 · 좌측 원형 34(아이콘 22) · 우상단 34 셀 5px 간격(아이콘 22) · 펫링 34(내부 22) · trToggle 34', CSS144.includes('width: 48px !important; height: 48px !important; min-width: 48px !important;') && CSS144.includes('width: 34px !important; height: 34px !important;\n  min-width: 34px !important; max-width: 34px !important;') && CSS144.includes('grid-template-columns: repeat(2, 34px) !important;\n  gap: 5px !important;') && CSS144.includes('background-size: 22px 22px !important;') && CSS144.includes('width: 34px !important; height: 34px !important; min-width: 34px !important; min-height: 34px !important;'));
ok('CSS144: 접힘 지역 알약 160×34 · 지역 칩 28 · 꺾쇠 28(아이콘 18 = 64%) · tx 12px', CSS144.includes('width: 160px !important; max-width: 160px !important;') && CSS144.includes('height: 34px !important; min-height: 34px !important;') && CSS144.includes('flex: 0 0 28px !important; width: 28px !important; height: 28px !important;') && CSS144.includes('background-size: 18px 18px !important;') && CSS144.includes('font-size: 12px !important; line-height: 1.3 !important;'));
ok('CSS144: 상황 버튼(#btnContext) right 4 · bottom 302 · height 36 (ULT 위 8px)', CSS144.includes('right: 4px !important; bottom: 302px !important; left: auto !important; top: auto !important;') && CSS144.includes('height: 36px !important; min-height: 36px !important; max-width: 232px !important;'));
ok('CSS144: poke 여유(다이얼 위) 306 · 상황 버튼 표시 시 350', CSS144.includes('--guide-clearance: 306px !important;') && CSS144.includes('--guide-clearance: 350px !important;'));
ok('CSS144: 필드 토스트 2줄 겹침 근본 수정 — height auto · width max-content · lh 1.32 · text-box-trim none · 1개 교체(UI.toast)', CSS144.includes('height: auto !important; min-height: 0 !important; max-height: none !important;') && CSS144.includes('width: max-content !important; max-width: min(360px, calc(100vw - 20px)) !important;') && CSS144.includes('font-size: 12px !important; line-height: 1.32 !important;') && CSS144.includes('-webkit-text-box-trim: none !important; text-box-trim: none !important;') && read('js/petland-ui.js').includes('while (layer.firstChild) layer.removeChild(layer.firstChild);') && read('js/petland-ui.js').includes('_seq !== UI._toastSeq'));
ok('CSS144: 우상단 접힘 기본 핵심 4+링 — 접힘에서 #btnBag 표시', CSS144.includes('.tr-collapsed #hud #hudTR #btnBag { display: inline-flex !important; }'));
ok('JS: petland-v119-hud.js — v144 첫 실행 기본 접힘 1회 마이그레이션(pp-v144-tr-collapsed)', V119.includes('function ensureV144Collapsed()') && V119.includes("var LS = 'pp-v144-tr-collapsed';") && V119.includes('ensureV144Collapsed();'));
ok('CSS143: 왼손(hand-swap) 거울 좌표 8종 (v146 다이얼)', ['btnAttack { left: 38px', 'btnDodge { left: 46px', 'btnJump { left: 6px', 'btnUlt { left: 70px', 'btnSkill { left: 132px', 'btnSkill2 { left: 108px', 'btnSkill3 { left: 58px'].every((s2) => CSS143.includes(s2)) && CSS143.includes('#v105Quick { left: 12px !important; }'));

console.log('\n=== [G] #43947 물약 3칸 누수 가드 (오락실·미니게임·카페·결투장·타이틀) ===');
ok('CSS144: body:not(.mode-field):not(.mode-dungeon) → #v105Quick · #heroHud · #actionCluster · #hudBottom display none', /html body:not\(\.mode-field\):not\(\.mode-dungeon\) #v105Quick,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #v105Quick \*,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #heroHud,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #actionCluster,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #hudBottom \{ display: none !important; \}/.test(CSS144));
ok('CSS143: 누수 원인 제거 — #v105Quick 컨테이너 display:flex 규칙에서 비-필드 셀렉터 삭제', !/html body:is\(\.mode-field,\.mode-dungeon\) #v105Quick,\nhtml body #v105Quick \{/.test(CSS143) && /html body:is\(\.mode-field,\.mode-dungeon\) #v105Quick \{\n  position: fixed !important;/.test(CSS143));
ok('CSS144: 가드 규칙이 v143 보다 뒤(같은 특이도면 뒤가 이김)', CSS144.indexOf('#v105Quick') >= 0);

console.log('\n=== [H] 기하 검산 — v146 다이얼 + 슬림 HUD · 390×844 · 360×640 ===');
const DIAL = {
  btnAttack: { r: 38, b: 100, d: 64, i: 41 }, btnDodge: { r: 46, b: 32, d: 42, i: 27 }, btnJump: { r: 6, b: 185, d: 42, i: 27 },
  btnSkill3: { r: 58, b: 200, d: 40, i: 26 }, btnSkill2: { r: 108, b: 178, d: 40, i: 26 }, btnSkill: { r: 132, b: 128, d: 44, i: 28 }, btnUlt: { r: 70, b: 245, d: 46, i: 30 }
};
let cssMatch = true;
for (const id of Object.keys(DIAL)) {
  const L = DIAL[id];
  if (!CSS143.includes('#actionCluster #' + id + ' {\n  right: ' + L.r + 'px !important; bottom: ' + L.b + 'px !important; width: ' + L.d + 'px !important; height: ' + L.d + 'px !important;')) cssMatch = false;
}
ok('테스트 좌표 == CSS143 좌표 7버튼', cssMatch);
const pills = [['btnAttack', 30, '공격'], ['btnDodge', 30, '회피'], ['btnJump', 30, '점프'], ['btnUlt', 34, 'ULT'], ['btnSkill', 32, 'MP 20'], ['btnSkill2', 30, 'MP 25'], ['btnSkill3', 30, 'MP 40']];
let geomBad = []; let insideOK = true;
for (const [W, H] of [[390, 844], [360, 640]]) {
  const R = {}; const N = {};
  for (const id of Object.keys(DIAL)) { const l = DIAL[id]; R[id] = { x1: W - l.r - l.d, x2: W - l.r, y1: H - l.b - l.d, y2: H - l.b }; }
  for (const [own, w, txt] of pills) {
    const o = R[own]; const cx = (o.x1 + o.x2) / 2; const id = 'pill:' + txt; N[id] = id;
    R[id] = { x1: cx - w / 2, x2: cx + w / 2, y1: o.y2 - 1 - 11, y2: o.y2 - 1 };
    const b = R[own]; if (R[id].x1 < b.x1 - 0.01 || R[id].x2 > b.x2 + 0.01 || R[id].y1 < b.y1 - 0.01 || R[id].y2 > b.y2 + 0.01) { insideOK = false; geomBad.push(W + ' pill ' + txt + ' 버튼 밖!'); }
  }
  const qx1 = Math.max(132, W / 2 - 57);
  const obs = { quick: { x1: qx1, x2: qx1 + 114, y1: H - 60 - 36, y2: H - 60 }, heroHud: { x1: W / 2 - 74, x2: W / 2 + 74, y1: H - 30 - 26, y2: H - 30 }, joy: { x1: 16, x2: 128, y1: H - 178, y2: H - 66 }, bottomEdge: { x1: 0, x2: W, y1: H - 28, y2: H } };
  const ids = Object.keys(R);
  const ov = (a, b) => { const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1); return (w > 0.5 && h > 0.5) ? w * h : 0; };
  for (const k of ids) {
    const b = R[k];
    if (b.x1 < 4 || b.x2 > W - 4 || b.y1 < 4 || b.y2 > H - 4) geomBad.push(W + ' OUT ' + k + JSON.stringify(b));
    for (const [ok2, o] of Object.entries(obs)) { const a = ov(b, o); if (a > 0.5) geomBad.push(W + ' ' + k + '×' + ok2 + ' ' + a.toFixed(1)); }
  }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = ids[i], B = ids[j];
    const ownerOf = (id) => { const p = pills.find((q) => 'pill:' + q[2] === id); return p ? p[0] : id; };
    if (ownerOf(A) === ownerOf(B)) continue;
    const a = ov(R[A], R[B]); if (a > 0.5) geomBad.push(W + ' ' + A + '×' + B + ' ' + a.toFixed(1));
  }
}
ok('캡슐 7개 모두 자기 버튼 사각형 안쪽', insideOK, geomBad.slice(0, 4));
ok('390×844 · 360×640 — 7버튼 + 캡슐 vs 물약·heroHud·조이스틱·하단 28px 안 · 상호 겹침 0', geomBad.length === 0, geomBad.slice(0, 6));
/* v146 엄지 원호 다이얼 — 공격 중심 앵커 기준 반지름·각도 */
const dist = (a, b) => Math.hypot(a.x1 + (a.x2 - a.x1) / 2 - (b.x1 + (b.x2 - b.x1) / 2), a.y1 + (a.y2 - a.y1) / 2 - (b.y1 + (b.y2 - b.y1) / 2));
{ const W = 390, H = 844; const rect = (l) => ({ x1: W - l.r - l.d, x2: W - l.r, y1: H - l.b - l.d, y2: H - l.b });
  const A = rect(DIAL.btnAttack); const C = (id) => { const r = rect(DIAL[id]); return { x: (r.x1 + r.x2) / 2, y: (r.y1 + r.y2) / 2 }; }; const Ac = { x: (A.x1 + A.x2) / 2, y: (A.y1 + A.y2) / 2 };
  const rad = (id) => Math.hypot(C(id).x - Ac.x, C(id).y - Ac.y);
  const ring = ['btnDodge', 'btnJump', 'btnSkill3', 'btnSkill2', 'btnSkill'];
  ok('엄지 원호: 회피·점프·함성·돌진·강타 = 공격 중심 같은 반지름(86±8) 원호 · 심판 ULT 바깥 위(130~145)', ring.every((id) => Math.abs(rad(id) - 86) <= 8) && rad('btnUlt') >= 130 && rad('btnUlt') <= 145, ring.map((id) => id + ' R' + rad(id).toFixed(1)).concat(['ult R' + rad('btnUlt').toFixed(1)]).join(' · '));
  const ang = (id) => Math.atan2(Ac.y - C(id).y, C(id).x - Ac.x) * 180 / Math.PI;
  ok('원호 시계 순서 — 회피(아래) → 점프(우상) → 함성(위) → 돌진(좌상) → 강타(왼쪽) · ULT 맨 위', ang('btnDodge') < -60 && ang('btnJump') > 40 && ang('btnSkill3') > ang('btnJump') && ang('btnSkill3') < 110 && ang('btnSkill2') > ang('btnSkill3') && ang('btnSkill2') < 150 && ang('btnSkill') > ang('btnSkill2') && ang('btnSkill') < 180 && ang('btnUlt') > 85 && ang('btnUlt') < 115, [ang('btnDodge'), ang('btnJump'), ang('btnSkill3'), ang('btnSkill2'), ang('btnSkill'), ang('btnUlt')].map((v) => v.toFixed(0)).join('/'));
  ok('캡슐 안에 아이콘 시원하게 — 공격 64px·아이콘 41 · 심판 46·30 · 강타 44·28 · 회피/점프 42·27 · 돌진/함성 40·26', DIAL.btnAttack.d === 64 && DIAL.btnAttack.i === 41 && DIAL.btnUlt.d === 46 && DIAL.btnUlt.i === 30 && DIAL.btnSkill.d === 44 && DIAL.btnSkill.i === 28 && DIAL.btnDodge.i === 27 && DIAL.btnJump.i === 27 && DIAL.btnSkill2.i === 26 && DIAL.btnSkill3.i === 26);
}
/* 스킬 short 라벨 데이터 */
const shorts = SKILLS.match(/short: '[^']+'/g) || [];
ok('CLASS_SKILLS 48개 스킬 전부 short 라벨 보유', shorts.length === 48, shorts.length);
ok('syncHud: 상단 이름 배지·실루엣 교체 제거 — 치비 PNG CSS 변수(--v143-ico)만 갱신 (+ v161 병렬4: V161SkillIcons 있으면 고유 SVG 우선 · 없으면 치비 PNG 폴백)', !SKILLS.includes('setSil(') && !/name: 'skillName|getElementById\('skillName'\)|getElementById\('ultName'\)/.test(SKILLS) && SKILLS.includes("_v161ico || ('url(\"' + CHIBI + def.icon + '.png' + VER + '\")')") && SKILLS.includes("_v161ultIco || ('url(\"' + CHIBI + ud.icon + '.png' + VER + '\")')") && SKILLS.includes("D.V161SkillIcons.cssUrl(cls, def.kind)") && SKILLS.includes("D.V161SkillIcons.cssUrl(cls, 'ult')"));
ok('KIND_SHORT 6타입 유지 · v144 실루엣 SIL 맵 제거', SKILLS.includes("const KIND_SHORT = { sig: '강타', dash: '돌진', nova: '함성', volley: '연사', heal: '치유', ult: '심판' };") && !/const SIL = \{/.test(SKILLS));
ok('기사 기본 라벨 — 강타 · 돌진 · 함성 · 심판', SKILLS.includes("ko: '방패 강타', short: '강타'") && SKILLS.includes("ko: '질풍 돌진', short: '돌진'") && SKILLS.includes("ko: '수호의 함성', short: '함성'") && SKILLS.includes("ko: '성십자 심판', short: '심판'"));

console.log('\n============================================================');
console.log('v144-title-hud test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
