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
ok('index.html: style-v144-title-hud.css 이후 style-v145-emblem-title.css?v=145 가 마지막 CSS', HTML.indexOf('style-v144-title-hud.css?v=145') > HTML.indexOf('style-v143-multiskill.css?v=145') && HTML.indexOf('style-v145-emblem-title.css?v=145') > HTML.indexOf('style-v144-title-hud.css?v=145') && HTML.indexOf('style-v145-emblem-title.css?v=145') < HTML.indexOf('</head>'));
ok('index.html: v145 — js/petland-v145-title-emblem.js?v=145 로드 · v144 3D 압출 로고 제거', /<script src="js\/petland-v145-title-emblem\.js\?v=145"><\/script>/.test(HTML) && !/petland-v144-title3d/.test(HTML) && !require('fs').existsSync(path.join(ROOT, 'js/petland-v144-title3d.js')));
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
ok('CSS145: 시작하기! — 골드/앰버 3D 입체 버튼 (0 5px 0 #9A5406 · 0 8px 0 #6E3A03 · 탭 스쿼시)', CSS145.includes('0 5px 0 #9A5406, 0 8px 0 #6E3A03, 0 13px 18px rgba(12, 8, 0, .42) !important;') && CSS145.includes('transform: translateY(4px) scale(.985) !important;') && CSS145.includes('html body .gds-title #btnStart.title-start.gds-action {') && /시작하기!/.test(HTML) && FRONT.includes("returning?'이어하기':'시작하기!'") && PET.includes("textContent = '시작하기!'"));
ok('CSS145: 하단 어두운 그라데이션 최소화(투명 23%~66% 구간) · 셰이드', CSS145.includes('rgba(6, 20, 44, 0) 23%, rgba(6, 20, 44, 0) 66%') && CSS145.includes('rgba(6, 20, 44, .30) 0%'));
ok('CSS145: 짧은 화면(360×640) 엠블럼/버튼 축소 규칙', CSS145.includes('@media (max-height: 680px) and (max-aspect-ratio: 4/5)') && CSS145.includes('width: min(64vw, 260px) !important; margin-top: 26px !important;'));

console.log('\n=== [C] 선명 색감 — 필드 유지 · 타이틀은 v145 히어로 앵글(맑은 하늘·언덕·성·오락실) ===');
ok('필드 안개: 0xd6ecff(54,172) → 0x9ed1ff(104,430)', WORLD.includes('sc.fog = new THREE.Fog(0x9ed1ff, 104, 430);') && !WORLD.includes('new THREE.Fog(0xd6ecff, 54, 172)'));
ok('필드 하늘: 0x2a86e0/0x7ec8ff/0xd8efff · 주광 1.62 · 반구 0.30', WORLD.includes('sc.add(makeSky([0x2a86e0, 0x7ec8ff, 0xd8efff]));') && WORLD.includes('new THREE.DirectionalLight(0xfff4dc, 1.62)') && WORLD.includes('new THREE.HemisphereLight(0xd8ecff, 0x84b866, 0.30)'));
ok('필드 시간대 갱신: 낮 안개 near 104 / far 430 · 밤 60/250 · 노출 1.0 · 일몰 0.99 · 밤 0.94', WORLD.includes('Fd.scene.fog.near = lerp(lerp(104, 90, duskAmt), 60, na); Fd.scene.fog.far = lerp(lerp(430, 330, duskAmt), 250, na);') && WORLD.includes('renderer.toneMappingExposure = lerp(lerp(1.0, 0.99, duskAmt), 0.94, na);'));
ok('필드 낮 안개색 rgb(0.62, 0.82, 1.0) · 주광 낮 1.62/일몰 1.22 · 하늘광 0.30→0.21', WORLD.includes('const fr = lerp(lerp(0.62, 1.0, duskAmt * 0.8), 0.11, na), fg = lerp(lerp(0.82, 0.62, duskAmt * 0.85), 0.17, na), fb = lerp(lerp(1.0, 0.40, duskAmt * 0.85), 0.32, na)') && WORLD.includes('Fd.sun.intensity = lerp(lerp(1.62, 1.22, duskAmt), 0.34, na);') && WORLD.includes('Fd.hemi.intensity = lerp(0.30, 0.21, na);'));
ok('분수대 과노출 해소: 필드 stone 0xc8bca0/0xa79b80 · 타이틀 v145 sRGB 변환 stone 0xb5aa92/0x91866f', WORLD.includes('color: 0xc8bca0') && WORLD.includes('color: 0xa79b80') && WORLD.includes('srgb(0xb5aa92)') && WORLD.includes('srgb(0x91866f)') && WORLD.includes('const srgb = (hex) =>'));
ok('타이틀 안개·하늘: Fog(0xc4e6ff, 82, 240) · makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]) · 주광 0.90 · 반구 0.34', WORLD.includes('sc.fog = new THREE.Fog(0xc4e6ff, 82, 240);') && WORLD.includes('sc.add(makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]));') && WORLD.includes('new THREE.DirectionalLight(0xfff0cc, 0.90)') && WORLD.includes('new THREE.HemisphereLight(0xdcefff, 0x5f9e46, 0.34)'));
ok('타이틀 노출 1.0 고정 · 컷신 중 숨김 없음', WORLD.includes('if (!(D.V96 && D.V96.cut && D.V96.cut.active)) renderer.toneMappingExposure = 1.0;'));
ok('카메라 프레이밍: 시선 목표를 화면-아래로 내려 주인공을 42~48%로 (portrait 1.36 · 가로 1.30)', /const _ho = portrait \? 1\.36 : 1\.30;/.test(WORLD) && WORLD.includes('Fd.cam.lookAt(p.x + Math.sin(Fd.camYaw) * _sp * _ho, 1.25 - _cp * _ho, p.z + Math.cos(Fd.camYaw) * _sp * _ho);'));

console.log('\n=== [D] 액션 실루엣 7종 (인라인 SVG · 딥틸 #0F766E / ULT #B45309) ===');
const SILKINDS = { attackSil: 'attack', jumpSil: 'jump', dodgeSil: 'dodge', skillSil: 'sig', skillSil2: 'dash', skillSil3: 'nova', ultSil: 'ult' };
for (const [id, k] of Object.entries(SILKINDS)) {
  const m = HTML.match(new RegExp('<svg id="' + id + '" class="v144-sil" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" focusable="false">([\\s\\S]*?)</svg>'));
  ok('#' + id + ' — SVG 실루엣 존재 · stroke 속성 0(FILL 전용)', !!m && !/stroke=/.test(m[1]) && /<(path|circle|rect|ellipse)/.test(m[1]), m ? m[1].length : 0);
  if (m) {
    const esc = m[1].replace(/'/g, "\\'");
    ok('#' + id + ' HTML 마크업 == 스킬 SIL[' + k + '] 맵(문자열 일치)', SKILLS.includes(k + ": '" + esc + "'"));
  }
}
ok('스킬 버튼 실루엣: sig 방패+충격선 · dash 이중 화살표+스피드선 · nova 함성 파동 · ult 성십자 대검 + 빛줄기', /id="skillSil"[\s\S]*?M24 10 39 15\.4V24\.6/.test(HTML) && /id="skillSil2"[\s\S]*?rotate\(45 24\.25 16\.75\)/.test(HTML) && /id="skillSil3"[\s\S]*?A30\.6 30\.6 0 0 1 39\.6 45\.2/.test(HTML) && /id="ultSil"[\s\S]*?M19\.2 15\.2h9\.6v14\.4L24 45 19\.2 29\.6Z/.test(HTML));
ok('점프 실루엣: 상승 화살표 + 웅크린 캐릭터 (위쪽 화살촉 M33 3.6 45 15.6)', /id="jumpSil"[\s\S]*?M33 3\.6 45 15\.6H38\.3V29H27\.7V15\.6H21Z/.test(HTML));
ok('회피 실루엣: 구르는 공 + 뒤쪽 스피드선 3줄 (부츠/신발 img 0)', /id="dodgeSil"[\s\S]*?<circle cx="30\.4" cy="24" r="11\.4"\/>/.test(HTML) && /id="dodgeSil"[\s\S]*?rx="1\.95"\/>/.test(HTML) && !/id="btnDodge"[\s\S]{0,300}<img/.test(HTML));
ok('7버튼 모두 치비 <img> 없음 (공격·스킬·회피·점프)', ['btnAttack', 'btnSkill', 'btnDodge', 'btnJump'].every((id) => !new RegExp('id="' + id + '"[\\s\\S]{0,900}<img').test(HTML.slice(HTML.indexOf('id="' + id + '"'), HTML.indexOf('id="' + id + '"') + 950))));
ok('CSS: ::before 치비 PNG 폐기 + v109 `.v9-act > svg` 규칙 무효화(display block·stroke none·fill currentColor·--v144-sil 크기)', CSS144.includes('content: none !important; display: none !important; background-image: none !important;') && CSS144.includes('display: block !important; color: #0F766E !important; opacity: 1 !important;') && CSS144.includes('stroke: none !important; fill: currentColor !important;') && CSS144.includes('#btnUlt > svg.v144-sil { color: #B45309 !important; }'));
const sz = { btnAttack: [74, 46], btnSkill: [50, 31], btnSkill2: [44, 27], btnSkill3: [44, 27], btnUlt: [54, 33], btnDodge: [46, 28], btnJump: [46, 28] };
let ratioOK = true; const ratios = [];
for (const [id, v] of Object.entries(sz)) {
  const r = v[1] / v[0]; ratios.push(id + ' ' + (r * 100).toFixed(1) + '%');
  if (!(r >= 0.60 && r <= 0.66)) ratioOK = false;
  if (!CSS144.includes('#actionCluster #' + id + ' .v144-sil { --v144-sil: ' + v[1] + 'px; }')) ratioOK = false;
}
ok('실루엣 크기 60~66% (게이트 허용 59~67%) · 7버튼 — ' + ratios.join(' · '), ratioOK);

console.log('\n=== [E] 미니 라벨 — 점프/회피/공격(하단) · 강타/돌진/함성/심판(상단) + MP·ULT pill ===');
ok('index.html: 하단 act-tag — 공격·점프·회피', /id="btnAttack"[^>]*>[\s\S]*?<span class="act-tag">공격<\/span><\/button>/.test(HTML) && /id="btnJump"[^>]*>[\s\S]*?<span class="act-tag">점프<\/span><\/button>/.test(HTML) && /id="btnDodge"[^>]*>[\s\S]*?<span class="act-tag">회피<\/span><\/button>/.test(HTML));
ok('index.html: 상단 .v144-name — 강타·돌진·함성·심판', /id="skillName" class="v144-name" aria-hidden="true">강타</.test(HTML) && /id="skillName2" class="v144-name" aria-hidden="true">돌진</.test(HTML) && /id="skillName3" class="v144-name" aria-hidden="true">함성</.test(HTML) && /id="ultName" class="v144-name v144-name-ult" aria-hidden="true">심판</.test(HTML));
ok('index.html: 비용 pill 유지 — MP 20 · MP 25 · MP 40 · ULT', /id="skillMpCost" class="skill-mpcost" aria-hidden="true">MP 20</.test(HTML) && /id="skillMpCost2" class="v143-cost" aria-hidden="true">MP 25</.test(HTML) && /id="skillMpCost3" class="v143-cost" aria-hidden="true">MP 40</.test(HTML) && /id="ultTag" class="v143-cost ult-tag" aria-hidden="true">ULT</.test(HTML));
ok('CSS: 라벨 pill — word-break keep-all · font-size 9px · line-height 1.25 · 버튼 안쪽(top 0 / bottom 1px)', (CSS144.match(/word-break: keep-all !important;/g) || []).length >= 3 && (CSS144.match(/font-size: 9px !important; font-weight: 900 !important; line-height: 1\.25 !important;/g) || []).length >= 3 && CSS144.includes('top: 0 !important; transform: translateX(-50%) !important; z-index: 4 !important;') && CSS144.includes('top: auto !important; bottom: 1px !important;'));
ok('CSS: ULT 상단 배지 황금(#B45309) · 강타/돌진/함성 딥틸(#0F766E)', CSS144.includes('background: #0F766E !important; color: #FFF9EF !important;') && CSS144.includes('#btnUlt .v144-name { background: #B45309 !important; color: #FFF6E0 !important; }'));

console.log('\n=== [F] 하단 HUD 재배치 — 엄지 안쪽 호 + 네비 바 안전 여백 ===');
ok('CSS: actionCluster bottom 26 · 240×300', CSS144.includes('right: 0 !important; bottom: 26px !important;\n  width: 240px !important; height: 300px !important;'));
ok('CSS: heroHud bottom max(32px, safe+26px)', CSS144.includes('bottom: max(32px, calc(env(safe-area-inset-bottom, 0px) + 26px)) !important;'));
ok('CSS: 물약 3칸 bottom 66px (v143 CSS) · 조이스틱 68 (petland.js·arena 56)', CSS143.includes('bottom: calc(env(safe-area-inset-bottom, 0px) + 66px + var(--v118-vvbot, 0px)) !important;') && PET.includes("const bottomM = (app.mode === 'arena') ? 56 : 68;"));
ok('CSS: 상황 버튼(#btnContext) 클러스터 맨 위 right 4 · bottom 252', CSS144.includes('right: 4px !important; bottom: 252px !important; left: auto !important; top: auto !important;'));
ok('CSS: poke 여유(클러스터 위) 284 · 상황 버튼 표시 시 328', CSS144.includes('--guide-clearance: 284px !important;') && CSS144.includes('--guide-clearance: 328px !important;'));
ok('CSS: 우상단 접힘 기본 핵심 4+링 — 접힘에서 #btnBag 표시', CSS144.includes('.tr-collapsed #hud #hudTR #btnBag { display: inline-flex !important; }'));
ok('JS: petland-v119-hud.js — v144 첫 실행 기본 접힘 1회 마이그레이션(pp-v144-tr-collapsed)', V119.includes('function ensureV144Collapsed()') && V119.includes("var LS = 'pp-v144-tr-collapsed';") && V119.includes('ensureV144Collapsed();'));
ok('CSS: 왼손(hand-swap) 거울 좌표 8종', ['btnAttack { left: 8px', 'btnDodge { left: 4px', 'btnJump { left: 56px', 'btnUlt { left: 4px', 'btnSkill { left: 67px', 'btnSkill2 { left: 8px', 'btnSkill3 { left: 62px', 'btnContext { left: 4px'].every((s) => CSS144.includes(s)));

console.log('\n=== [G] #43947 물약 3칸 누수 가드 (오락실·미니게임·카페·결투장·타이틀) ===');
ok('CSS144: body:not(.mode-field):not(.mode-dungeon) → #v105Quick · #heroHud · #actionCluster · #hudBottom display none', /html body:not\(\.mode-field\):not\(\.mode-dungeon\) #v105Quick,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #v105Quick \*,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #heroHud,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #actionCluster,\s*html body:not\(\.mode-field\):not\(\.mode-dungeon\) #hudBottom \{ display: none !important; \}/.test(CSS144));
ok('CSS143: 누수 원인 제거 — #v105Quick 컨테이너 display:flex 규칙에서 비-필드 셀렉터 삭제', !/html body:is\(\.mode-field,\.mode-dungeon\) #v105Quick,\nhtml body #v105Quick \{/.test(CSS143) && /html body:is\(\.mode-field,\.mode-dungeon\) #v105Quick \{\n  position: fixed !important;/.test(CSS143));
ok('CSS144: 가드 규칙이 v143 보다 뒤(같은 특이도면 뒤가 이김)', CSS144.includes('#43947') && CSS144.indexOf('#v105Quick') >= 0);

console.log('\n=== [H] 기하 검산 — 390×844 · 360×640 (7버튼 + 배지 pill + 상황버튼 vs 물약·heroHud·조이스틱·화면) ===');
const C = 26;
const LOC = {
  btnAttack: { r: 8, b: 8, d: 74, dim: 46 }, btnDodge: { r: 4, b: 88, d: 46, dim: 28 }, btnJump: { r: 56, b: 89, d: 46, dim: 28 },
  btnUlt: { r: 4, b: 139, d: 54, dim: 33 }, btnSkill: { r: 67, b: 142, d: 50, dim: 31 }, btnSkill2: { r: 8, b: 199, d: 44, dim: 27 }, btnSkill3: { r: 62, b: 199, d: 44, dim: 27 },
  btnContext: { r: 4, b: 252, w: 138, h: 38 }
};
/* CSS 문자열과 교차 확인 */
let cssMatch = true;
for (const id of ['btnAttack', 'btnDodge', 'btnJump', 'btnUlt', 'btnSkill', 'btnSkill2', 'btnSkill3']) {
  const L = LOC[id]; const tail = id === 'btnUlt' ? ' color: #B45309 !important; }' : ' }';
  if (!CSS144.includes('#actionCluster #' + id + ' { right: ' + L.r + 'px !important; bottom: ' + L.b + 'px !important; width: ' + L.d + 'px !important; height: ' + L.d + 'px !important;' + tail)) cssMatch = false;
}
ok('테스트 좌표 == CSS144 좌표 7버튼', cssMatch);
const pills = [['btnAttack', 'bottom', 30, '공격'], ['btnDodge', 'bottom', 30, '회피'], ['btnJump', 'bottom', 30, '점프'], ['btnUlt', 'top', 30, '심판'], ['btnUlt', 'bottom', 34, 'ULT'], ['btnSkill', 'top', 30, '강타'], ['btnSkill', 'bottom', 36, 'MP 20'], ['btnSkill2', 'top', 30, '돌진'], ['btnSkill2', 'bottom', 36, 'MP 25'], ['btnSkill3', 'top', 30, '함성'], ['btnSkill3', 'bottom', 36, 'MP 40']];
const PH = 13, PE = 0; /* 배지는 버튼 사각형 안쪽(top 0 / bottom 1px) → 버튼 rect 안에 포함 */
let geomBad = []; let insideOK = true;
for (const [W, H] of [[390, 844], [360, 640]]) {
  const R = {}, N = {};
  const rect = (l) => { const d = l.d || l.w, h = l.d || l.h; const b = C + l.b; return { x1: W - l.r - d, x2: W - l.r, y1: H - b - h, y2: H - b }; };
  for (const k of Object.keys(LOC)) { R[k] = rect(LOC[k]); N[k] = k; }
  for (const [own, where, w, txt] of pills) {
    const o = R[own]; const cx = (o.x1 + o.x2) / 2; const id = 'pill:' + txt; N[id] = id;
    R[id] = where === 'top' ? { x1: cx - w / 2, x2: cx + w / 2, y1: o.y1 + PE, y2: o.y1 + PE + PH } : { x1: cx - w / 2, x2: cx + w / 2, y1: o.y2 - 1 - PH, y2: o.y2 - 1 };
    const b = R[own]; if (R[id].x1 < b.x1 - 0.01 || R[id].x2 > b.x2 + 0.01 || R[id].y1 < b.y1 - 0.01 || R[id].y2 > b.y2 + 0.01) { insideOK = false; geomBad.push(W + ' pill ' + txt + ' 버튼 밖!'); }
  }
  const obs = { quick: { x1: 132, x2: 264, y1: H - 66 - 42, y2: H - 66 }, heroHud: { x1: W / 2 - 84, x2: W / 2 + 84, y1: H - 32 - 32, y2: H - 32 }, joy: { x1: 18, x2: 126, y1: H - 176, y2: H - 68 }, bottomEdge: { x1: 0, x2: W, y1: H - 28, y2: H } };
  const ids = Object.keys(R);
  const ov = (a, b) => { const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1); return (w > 0.5 && h > 0.5) ? w * h : 0; };
  for (const k of ids) {
    const b = R[k];
    if (b.x1 < 4 || b.x2 > W - 4 || b.y1 < 4 || b.y2 > H - 4) geomBad.push(W + ' OUT ' + k + JSON.stringify(b));
    for (const [ok2, o] of Object.entries(obs)) { const a = ov(b, o); if (a > 0.5) geomBad.push(W + ' ' + k + '×' + ok2 + ' ' + a.toFixed(1)); }
  }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = ids[i], B = ids[j];
    if (A.startsWith('pill:') && B.startsWith('pill:') && A === B) continue;
    if (A.startsWith('pill:') && B.startsWith('pill:')) { const a = ov(R[A], R[B]); if (a > 0.5) geomBad.push(W + ' ' + A + '×' + B); continue; }
    /* 배지는 자기 버튼 rect 안에 포함 → 자기 버튼과의 겹침만 허용(CSS 게이트도 contains 쌍은 제외) */
    const ownerOf = (id) => { const p = pills.find((q) => 'pill:' + q[3] === id); return p ? p[0] : id; };
    if (ownerOf(A) === ownerOf(B)) continue;
    const a = ov(R[A], R[B]); if (a > 0.5) geomBad.push(W + ' ' + A + '×' + B + ' ' + a.toFixed(1));
  }
}
ok('배지 pill 11개 모두 자기 버튼 사각형 안쪽 (게이트 contains 제외 · 이웃 겹침 없음)', insideOK, geomBad.slice(0, 4));
ok('390×844 · 360×640 — 7버튼 + 배지 + 상황버튼 상호/장애물 겹침 0 · 화면 하단 28px·좌우 4px 안', geomBad.length === 0, geomBad.slice(0, 6));
/* 엄지 안쪽 호 — 평타 중심에서의 원 중심 거리 */
const dist = (a, b) => Math.hypot(a.x1 + (a.x2 - a.x1) / 2 - (b.x1 + (b.x2 - b.x1) / 2), a.y1 + (a.y2 - a.y1) / 2 - (b.y1 + (b.y2 - b.y1) / 2));
{ const W = 390, H = 844; const rect = (l) => { const d = l.d, b = C + l.b; return { x1: W - l.r - d, x2: W - l.r, y1: H - b - d, y2: H - b, d: d }; }; const A = rect(LOC.btnAttack); const D = rect(LOC.btnDodge), J = rect(LOC.btnJump), U = rect(LOC.btnUlt), S = rect(LOC.btnSkill), S2 = rect(LOC.btnSkill2), S3 = rect(LOC.btnSkill3);
  const gD = dist(D, A) - (74 + 46) / 2, gJ = dist(J, A) - (74 + 46) / 2;
  ok('엄지 안쪽 호: 회피(' + gD.toFixed(1) + 'px)·점프(' + gJ.toFixed(1) + 'px)가 평타에 바짝 · 바깥 호 4스킬은 ≥40px', gD <= 12 && gJ <= 18 && (dist(U, A) - (74 + 54) / 2) >= 40 && (dist(S, A) - (74 + 50) / 2) >= 40 && (dist(S2, A) - (74 + 44) / 2) >= 60 && (dist(S3, A) - (74 + 44) / 2) >= 60, [gD.toFixed(1), gJ.toFixed(1)]);
  ok('안쪽 호 두 버튼 모두 평타 위(같은 y대) · 화면 중앙/주인공 영역(x<250) 침범 없음', Math.abs(D.y2 - J.y2) <= 2 && D.x1 >= 338 && J.x1 >= 285 && S3.x1 >= 280);
}
/* 스킬 short 라벨 데이터 */
const shorts = SKILLS.match(/short: '[^']+'/g) || [];
ok('CLASS_SKILLS 48개 스킬 전부 short 라벨 보유', shorts.length === 48, shorts.length);
ok('syncHud: 이름 배지(#skillName·#skillName2·#skillName3·#ultName) + 실루엣 타입(kind) 교체', SKILLS.includes("name: 'skillName', sil: 'skillSil'") && SKILLS.includes("name: 'skillName2', sil: 'skillSil2'") && SKILLS.includes("name: 'skillName3', sil: 'skillSil3'") && SKILLS.includes("setTxt(document.getElementById('ultName'), ud.short);") && SKILLS.includes('setSil(document.getElementById(cfg.sil), def.kind, btn);'));
ok('KIND_SHORT 6타입 + 실루엣 SIL 9종(attack·jump·dodge·sig·dash·nova·volley·heal·ult)', SKILLS.includes("const KIND_SHORT = { sig: '강타', dash: '돌진', nova: '함성', volley: '연사', heal: '치유', ult: '심판' };") && ['attack', 'jump', 'dodge', 'sig', 'dash', 'nova', 'volley', 'heal', 'ult'].every((k) => new RegExp('\\n    ' + k + ": '").test(SKILLS)));
ok('기사 기본 라벨 — 강타 · 돌진 · 함성 · 심판', SKILLS.includes("ko: '방패 강타', short: '강타'") && SKILLS.includes("ko: '질풍 돌진', short: '돌진'") && SKILLS.includes("ko: '수호의 함성', short: '함성'") && SKILLS.includes("ko: '성십자 심판', short: '심판'"));

console.log('\n============================================================');
console.log('v144-title-hud test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
