#!/usr/bin/env node
'use strict';
/* ============================================================================
   🖼️ v145 병렬 3 — 로딩 화면 전면 리뉴얼 (햇살 왕국·펫 일러스트 + 정중앙 로딩 바)
   정적(파일) + 기능(vm 로 petland-frontend.js 진행률 훅 실주행) 테스트. 브라우저 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}

const HTML = read('index.html');
const CSS = read('style-v145-loading.css');
const CSS109 = read('style-v109-clean.css');
const GDS = read('style-gds.css');
const FRONT = read('js/petland-frontend.js');
const BG_PATH = 'assets/ui/loading-bg-v145.webp';
const BG = fs.existsSync(path.join(ROOT, BG_PATH)) ? fs.readFileSync(path.join(ROOT, BG_PATH)) : Buffer.alloc(0);

console.log('\n=== [A] 파일 · 로드 순서 · 무접촉 ===');
ok('style-v145-loading.css 존재', exists('style-v145-loading.css'));
ok('assets/ui/loading-bg-v145.webp 존재', BG.length > 0, BG.length);
ok('index.html: style-v145-loading.css?v=168 — v144 CSS 뒤 · head 안 (통합 순서: v144-cafe → loading → emblem-title → v146-opening → v148-title-returning)', /<link rel="stylesheet" href="style-v144-cafe\.css\?v=168">\s*<link rel="stylesheet" href="style-v145-loading\.css\?v=168">\s*<link rel="stylesheet" href="style-v145-emblem-title\.css\?v=168">\s*(?:<link rel="stylesheet" href="style-v146-opening\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v148-title-returning\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v151-dungeon\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v161-layer-lock\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v163-audit-polish\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v167-ui-f6f7\.css\?v=168">\s*)?(?:<link rel="stylesheet" href="style-v168-worldhub-44425\.css\?v=168">\s*)?<\/head>/.test(HTML));
ok('index.html: style-v145-loading.css 링크 1회만', (HTML.match(/style-v145-loading\.css/g) || []).length === 1);
ok('통합 머지: v145 엠블럼 타이틀 · v145 카페 칩과 공존 — style-v145-loading.css 는 #loading 전용 (타이틀·카페 선택자 0)',
  exists('style-v145-emblem-title.css') && exists('js/petland-v145-title-emblem.js') && CSS.includes('#loading') && !/#titleScr|#cafeTop3|mode-cafe|btnStart/.test(CSS));
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)',
  read('js/petland-v96-core.js').includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && read('js/petland-v96-core.js').includes('D.SAVE_VERSION = 37'));

console.log('\n=== [B] 배경 일러스트 webp — 원본 672×1454 · 경량 ≤ 250KB ===');
ok('webp 매직 헤더 (RIFF … WEBP / VP8 )', BG.length > 32 && BG.toString('ascii', 0, 4) === 'RIFF' && BG.toString('ascii', 8, 12) === 'WEBP' && BG.toString('ascii', 12, 16) === 'VP8 ');
{
  const i = BG.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
  let w = 0, h = 0;
  if (i >= 0) { w = BG.readUInt16LE(i + 3) & 0x3fff; h = BG.readUInt16LE(i + 5) & 0x3fff; }
  ok('해상도 672×1454 (원본 비율 100% · v145 720×1280 가로 눌림 18% 제거)', w === 672 && h === 1454, { w, h, ratio: +(w / h).toFixed(4) });
  ok('용량 ≤ 250KB 경량 webp', BG.length > 0 && BG.length <= 250 * 1024, (BG.length / 1024).toFixed(1) + ' KB');
}
ok('CSS: 풀블리드 배경 — loading-bg-v145.webp · cover · no-repeat', /html body #loading \.gds-loading-art \{[\s\S]*?url\("assets\/ui\/loading-bg-v145\.webp"\) center center \/ cover no-repeat !important;/.test(CSS));
ok('CSS: 배경 비율 보존 — background-size: cover · center · 100% 100% 강제 늘림 0 (#65425)', CSS.includes('background-size: cover !important;') && CSS.includes('background-position: center center !important;') && !/background-size:\s*100%\s+100%/.test(CSS));
ok('자산: loading-bg-v145.webp = 사용자 원본 672×1454 무왜곡 (115,626 B · v146 #65425)', BG.length === 115626 && (() => { const i = BG.indexOf(Buffer.from([0x9d, 0x01, 0x2a])); return i >= 0 && (BG.readUInt16LE(i + 3) & 0x3fff) === 672 && (BG.readUInt16LE(i + 5) & 0x3fff) === 1454; })());
ok('CSS: v109 흐린 아트(opacity .20) 덮어쓰기 — opacity 1 · filter none !important', CSS.includes('opacity: 1 !important;') && CSS.includes('filter: none !important;'));
ok('CSS: v109 평면 시트 배경(#loading.gds-loading background var(--cln-sheet) !important) 덮어씀 — html body #loading.gds-loading 에 !important 배경', /html body #loading\.gds-loading \{[\s\S]*?background: #0b2026 !important;/.test(CSS) && CSS109.includes('html body #loading.gds-loading{ background:var(--cln-sheet)!important;'));
ok('CSS: 배경 위 딥틸 비네트만 (허연 발광·white glow 없음)', CSS.includes('radial-gradient(120% 70% at 50% 50%, rgba(6, 22, 28, 0) 42%, rgba(6, 22, 28, .34) 100%)') && !/rgba\(255, ?255, ?255, ?\.[3-9]/.test(CSS));

console.log('\n=== [C] 정중앙 로딩 카드 — left 50% · top 50% · translate(-50%, -50%) ===');
ok('CSS: .gds-loading-content 정중앙 배치 (absolute · left 50% · top 50% · translate(-50%, -50%))',
  /html body #loading \.gds-loading-content \{[\s\S]*?position: absolute !important;[\s\S]*?left: 50% !important;[\s\S]*?top: 50% !important;[\s\S]*?transform: translate\(-50%, -50%\) !important;/.test(CSS));
ok('CSS: 반투명 다크 딥틸 rgba(11, 32, 38, 0.72) · 얇은 골드 1px 테두리 · 둥근 모서리 24px',
  CSS.includes('background: rgba(11, 32, 38, 0.72) !important;') && CSS.includes('border: 1px solid rgba(237, 208, 149, 0.78) !important;') && CSS.includes('border-radius: 24px !important;'));
ok('CSS: 카드 폭 min(84vw, 340px) — 390·360 모두 화면 안, z-index 2', CSS.includes('width: min(84vw, 340px) !important;') && CSS.includes('z-index: 2 !important;'));
ok('CSS: 상단 D · 클린 엠블럼 로고 (184px · 808×549 비율 유지 · 중앙 정렬)', /html body #loading \.gds-brand-small \.gds-brand-logo \{[\s\S]*?width: min\(48vw, 184px\) !important;[\s\S]*?height: auto !important;[\s\S]*?max-height: none !important;[\s\S]*?object-position: center center !important;/.test(CSS));
ok('CSS: 팡팡 펫 월드 골드 서브타이틀 (#F3DCA6)', CSS.includes('color: #F3DCA6 !important;'));
ok('CSS: 두툼한 진행률 바 16px · pill · 딥틸 트랙', /html body #loading \.gds-progress \{[\s\S]*?height: 16px !important;[\s\S]*?border-radius: 999px !important;[\s\S]*?background: rgba\(3, 16, 20, 0\.62\) !important;/.test(CSS));
ok('CSS: 선명한 골드 그라데이션 진행률 채움 (#FFF1BC → #FFD45C → #F0A81E)', CSS.includes('background: linear-gradient(180deg, #FFF1BC 0%, #FFD45C 44%, #F0A81E 100%) !important;'));
ok('CSS: 퍼센트 골드 #FFD66B · 22px · tabular-nums', /html body #loadPercent \{[\s\S]*?color: #FFD66B !important;[\s\S]*?font-size: 22px !important;[\s\S]*?font-variant-numeric: tabular-nums !important;/.test(CSS));
ok('CSS: 팁 word-break: keep-all · 중앙 정렬 · 1줄 높이 예약', /html body #loadTip \{[\s\S]*?word-break: keep-all !important;[\s\S]*?text-align: center !important;/.test(CSS) && CSS.includes('min-height: calc(1 * 1.45em) !important;'));
ok('CSS: 반응형 — 360×640(max-width 374px) · 짧은 화면(max-height 590px) · 가로(max-height 430px)', CSS.includes('@media (max-width: 374px)') && CSS.includes('@media (max-height: 590px)') && CSS.includes('@media (max-height: 430px)'));
ok('CSS: 우상단 전체화면 버튼 상태 바 아래 안전 여백 (max(48px, env + 18px))', CSS.includes('top: max(48px, calc(env(safe-area-inset-top, 0px) + 18px)) !important;') && CSS.includes('z-index: 3 !important;'));
ok('CSS: 로딩 전체화면 버튼 — 타이틀과 같은 딥틸 유리 rgba(10,56,62,0.88) + 골드 림 #E5BE66 + 크림골드 아이콘 #FFE7A3 (#65447)', CSS.includes('background: rgba(10, 56, 62, 0.88) !important;') && CSS.includes('border: 1.5px solid #E5BE66 !important;') && CSS.includes('color: #FFE7A3 !important;') && /html body #loading #loadFullscreen\.gds-full-btn \.gds-full-icon \{[\s\S]*?stroke='%23FFE7A3'/.test(CSS) && CSS.includes('html body #loading #loadFullscreen.gds-full-btn .gds-full-icon svg'));

console.log('\n=== [D] 기존 로딩 훅 100% 보존 (실제 ID) ===');
const IDS = ['loading', 'loadFullscreen', 'loadSub', 'loadPercent', 'loadProgress', 'loadFill', 'loadTip', 'loadRetry'];
for (const id of IDS) ok('index.html: #' + id + ' 존재', new RegExp('id="' + id + '"').test(HTML));
ok('index.html: #loading 마크업 구조 보존 (art · content · brand · status · progressbar aria)',
  /<div id="loading" class="gds-front gds-loading" aria-label="게임 시작 준비">/.test(HTML) &&
  /<div id="loadProgress" class="gds-progress" role="progressbar" aria-label="게임 불러오기" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="loadFill"><\/i><\/div>/.test(HTML) &&
  /<span id="loadSub" role="status" aria-live="polite">게임 시작 준비 중<\/span><b id="loadPercent" aria-hidden="true">0%<\/b>/.test(HTML) &&
  /<p id="loadTip">야생 펫에게 간식을 주면 새로운 친구가 돼요\.<\/p>/.test(HTML) &&
  /<button id="loadRetry" class="gds-action" type="button" hidden>다시 시도<\/button>/.test(HTML));
ok('index.html: 로딩 로고 = 타이틀과 동일한 D · 클린 엠블럼 title-emblem-v145.webp (평면 title-logo.webp 0회)',
  (HTML.match(/assets\/brand\/title-logo\.webp/g) || []).length === 0 && /<div class="gds-brand gds-brand-small">\s*<img class="gds-brand-name gds-brand-logo" src="assets\/ui\/title-emblem-v145\.webp" alt="PANGPANG PET WORLD — 팡팡 펫 월드" width="808" height="549" fetchpriority="high" decoding="async"><span class="gds-brand-ko">팡팡 펫 월드<\/span>/.test(HTML));
ok('index.html: #loading 마크업 구조 무변경 (v144 원문 + 로고만 엠블럼 교체)', (() => {
  const m = HTML.match(/<div id="loading"[\s\S]*?<!-- P1 타이틀/);
  return !!m && m[0].includes('<img class="gds-brand-name gds-brand-logo" src="assets/ui/title-emblem-v145.webp" alt="PANGPANG PET WORLD — 팡팡 펫 월드" width="808" height="549" fetchpriority="high" decoding="async"><span class="gds-brand-ko">팡팡 펫 월드</span>');
})());
ok('CSS: 숨김 상태(.gds-loading.done → visibility hidden · opacity 0) 보존', /\.gds-loading\.done \{ visibility:hidden; opacity:0; pointer-events:none; \}/.test(GDS) && (() => { const m = CSS.match(/html body #loading\.gds-loading \{([^}]*)\}/); return !!m && !/(visibility|opacity)/.test(m[1]); })());
ok('CSS: [hidden] 다시 시도 버튼 가드 (#loadRetry.gds-action[hidden] display none !important)', CSS.includes('html body #loading #loadRetry.gds-action[hidden] { display: none !important; }'));
ok('CSS: 오류 상태 카드 정리 + 골드 다시 시도 버튼', CSS.includes('html body #loading[data-state="error"] .gds-load-status') && CSS.includes('html body #loading #loadRetry.gds-action {'));
ok('CSS: 오류 상태에서 진행률 바·퍼센트·팁 숨김 !important (v145 표시 규칙보다 우선)', /html body #loading\[data-state="error"\] \.gds-progress,\s*\nhtml body #loading\[data-state="error"\] #loadPercent,\s*\nhtml body #loading\[data-state="error"\] #loadTip \{ display: none !important; \}/.test(CSS));
ok('petland-frontend.js: 로딩 훅 참조 무변경 (loading·loadFill·loadPercent·loadProgress·loadSub·loadRetry·done)',
  FRONT.includes("const bar=$('loadFill'); if(bar)bar.style.width=percent+'%';") &&
  FRONT.includes("const p=$('loadPercent'); if(p)p.textContent=percent+'%';") &&
  FRONT.includes("const a=$('loadProgress'); if(a)a.setAttribute('aria-valuenow',String(percent));") &&
  FRONT.includes("const l=$('loading');if(l){l.dataset.state='error';l.classList.remove('done');}") &&
  FRONT.includes("function hideLoading(){ const l=$('loading');if(l && state==='title'){l.classList.add('done');l.setAttribute('aria-hidden','true');l.inert=true;} }"));

console.log('\n=== [E] 진행률 반영 실주행 (vm 샌드박스에서 petland-frontend.js 그대로 실행) ===');
function makeSandbox() {
  const els = {};
  const mk = (id) => ({ id, textContent: '', hidden: false, disabled: false, inert: false, style: {}, dataset: {}, attrs: {}, classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; }, addEventListener() {} });
  for (const id of ['loading', 'loadSub', 'loadPercent', 'loadProgress', 'loadFill', 'loadTip', 'loadRetry', 'titleScr', 'titleStartLabel', 'titleProfile', 'titlePlayer', 'titleProgress', 'titleReplay', 'titleVersion', 'btnStart', 'btnTitleReset']) els[id] = mk(id);
  const win = { addEventListener() {}, location: { reload() {} } };
  win.CPL = {}; win.CPL.D = win.CPL;
  const doc = { getElementById: (id) => els[id] || null, querySelectorAll: () => [], body: { classList: mk('body').classList } };
  const ctx = vm.createContext({ window: win, document: doc, console });
  vm.runInContext(FRONT, ctx, { filename: 'petland-frontend.js' });
  return { win, els, Front: win.CPL.Front };
}
{
  const { Front, els } = makeSandbox();
  ok('초기 상태 loading · 0%', Front.state === 'loading' && els.loadPercent.textContent === '' && els.loadFill.style.width === undefined);
  Front.progress(0.58, '월드와 캐릭터 불러오는 중');
  ok('Front.progress(0.58) → #loadFill width 58%', els.loadFill.style.width === '58%', els.loadFill.style.width);
  ok('Front.progress(0.58) → #loadPercent 58%', els.loadPercent.textContent === '58%', els.loadPercent.textContent);
  ok('Front.progress(0.58) → #loadProgress aria-valuenow 58', els.loadProgress.getAttribute('aria-valuenow') === '58', els.loadProgress.getAttribute('aria-valuenow'));
  ok('Front.progress(0.58) → #loadSub 단계 문구', els.loadSub.textContent === '월드와 캐릭터 불러오는 중', els.loadSub.textContent);
  Front.progress(0.42, '뒤로 가지 않음');
  ok('진행률 단조 증가 (0.58 → 넣은 0.42 무시)', els.loadPercent.textContent === '58%' && els.loadFill.style.width === '58%');
  Front.progress(1, '준비 완료');
  ok('Front.progress(1) → 100% · 준비 완료', els.loadPercent.textContent === '100%' && els.loadFill.style.width === '100%' && els.loadSub.textContent === '준비 완료');
  ok('Front.ready() → state title · titleScr 표시 해제', Front.ready() === true && Front.state === 'title' && els.titleScr.getAttribute('aria-hidden') === 'false');
  Front.hideLoading();
  ok('hideLoading() → #loading.done (로딩 화면 숨김)', els.loading.classList.contains('done') && els.loading.getAttribute('aria-hidden') === 'true' && els.loading.inert === true);
}
{
  const { Front, els } = makeSandbox();
  Front.progress(0.3, '모험 준비 중');
  Front.fail('게임을 시작하지 못했어요.');
  ok('fail() → data-state=error · done 제거 · #loadRetry 노출 · 오류 문구', Front.state === 'error' && els.loading.dataset.state === 'error' && !els.loading.classList.contains('done') && els.loadRetry.hidden === false && els.loadSub.textContent === '게임을 시작하지 못했어요.');
}

console.log('\n=== [F] 다크 모드 반전 안전 ===');
ok('index.html: <meta name="color-scheme" content="light only"> 유지', HTML.includes('<meta name="color-scheme" content="light only">'));
ok('CSS: #loading·자손 color-scheme light only !important', CSS.includes('color-scheme: light only !important;') && CSS.includes('html body #loading.gds-loading * { color-scheme: light only !important; }'));
ok('CSS: 로딩 글자색·배경 모두 명시 HEX/RGBA (시스템 색 반전 의존 0)', CSS.includes('color: #EAF6F2 !important;') && CSS.includes('color: #FFD66B !important;') && CSS.includes('color: #D7E8E3 !important;'));

console.log('\n============================================================');
console.log('v145-loading test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
