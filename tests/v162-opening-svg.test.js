#!/usr/bin/env node
'use strict';
/* ============================================================================
   v162 병렬 9 — 🎬 오프닝·빛효과 시네마틱 리뉴얼 (#68665)
              + 기능성 폰트 기호 전역 벡터 SVG 통일 (#68762 · #68772 — 영구 규칙)
   정적(파일) 테스트. 브라우저 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const CHILD = require('child_process');
const ROOT = path.join(__dirname, '..');
const readRaw = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
/* JS 문자열 안의 이스크이프된 따옴표(\"·\')를 보통 따옴표로 펼쳐 비교한다 (소스 스타일 무관) */
const read = (p) => readRaw(p).replace(/\"/g, '"');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}
const HTML = read('index.html');
const OPEN = read('js/petland-v143-opening.js');
const OPEN_CODE = OPEN.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const CSS143 = read('style-v143-opening.css');
const CSS143_NO_C = CSS143.replace(/\/\*[\s\S]*?\*\//g, '');
const CSS145 = read('style-v145-emblem-title.css');
const CSS148 = read('style-v148-title-returning.css');
const CSS146 = read('style-v146-opening.css');
const CSS95 = read('style-v95.css');
const CSS98 = read('style-v98-hub.css');
const CSS121 = read('style-v121-modal-x.css');
const UI = read('js/petland-ui.js');
const CORE = read('js/petland-v96-core.js');
const Q = String.fromCharCode(34); /* " — 테스트 안따옴표 이스크이프 소음 제거 */
const svgOpen = '<svg class=' + Q + 'v162-gl';

console.log('\n=== [A] 파일 · 문법 · 불변 ===');
{
  let okc = true, err = '';
  try { CHILD.execFileSync(process.execPath, ['--check', path.join(ROOT, 'js/petland-v143-opening.js')], { stdio: 'pipe' }); } catch (e) { okc = false; err = String(e.stderr || e).slice(0, 140); }
  ok('node --check js/petland-v143-opening.js', okc, okc ? undefined : err);
}
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
for (const [f, css] of [['style-v143-opening.css', CSS143], ['style-v145-emblem-title.css', CSS145], ['style-v146-opening.css', CSS146], ['style-v148-title-returning.css', CSS148], ['style-v98-hub.css', CSS98], ['style-v95.css', CSS95]]) {
  ok('CSS 중괄호 균형 — ' + f, ((css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length), [(css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length]);
}

console.log('\n=== [B] v162(#68665) 오프닝 빛효과 — 싸구려 흰 번쩍임 제거 → 딥틸/골드 시네마틱 ===');
ok('웜 화이트 페이드(#FFF7E8) 제거 → 딥틸 그라디언트 페이드(#0A3439 → #0F4B53)', !CSS143_NO_C.includes('#FFF7E8') && /#openingScr \.pp-wash\{[^}]*linear-gradient\(180deg, #0A3439 0%, #0F4B53 46%, #0A3439 100%\)/.test(CSS143_NO_C));
ok('흰 전화면 플래시(#FFFFFF) 제거 → 골드 라디얼 블룸(radial-gradient · 알파 .60 이하)', !/#openingScr \.pp-flash\{[^}]*background:\s*#FFFFFF/.test(CSS143_NO_C) && /#openingScr \.pp-flash\{[^}]*radial-gradient\([^;]*rgba\(255,224,138,\.60\)/.test(CSS143_NO_C));
ok('뿌연 흰 구름(blur 6px · 흰 radial) 제거 → blur 0 골드 빛줄기 2줄기', !/#openingScr \.pp-cloud\{[^}]*filter:\s*blur/.test(CSS143_NO_C) && /#openingScr \.pp-cloud\{[^}]*filter: none;[^}]*skewX\(-14deg\)/.test(CSS143_NO_C) && CSS143_NO_C.includes('.pp-cloud-a{ width: 17vw; height: 96vh;'));
ok('하얀 검기 스윕(mix-blend screen · blur) 제거 → 가느다란 골드 광택 한 줄기 (screen/blur 0)', !/#openingScr \.pp-sweep\{[^}]*mix-blend-mode:\s*screen/.test(CSS143_NO_C) && !/#openingScr \.pp-sweep\{[^}]*filter:\s*blur/.test(CSS143_NO_C) && /#openingScr \.pp-sweep\{[^}]*width: 16vw; height: 160vh;[^}]*mix-blend-mode: normal; filter: none;/.test(CSS143_NO_C));
ok('별 반짝 — 뭉개진 흰/노랑 radial → 4각 골드 스파클(#FFE08A · clip-path)', /#openingScr \.pp-stars i\{[^}]*background: #FFE08A;[^}]*clip-path: polygon\(50% 0%, 60% 40%, 100% 50%/.test(CSS143_NO_C) && !CSS143_NO_C.includes('radial-gradient(circle, #FFFFFF 0%, #FFE98A 42%'));
ok('컨페티 — 알록달록 6색 색종이 → 앤티크 골드 다이아 글린트 (6×6 · box-shadow 0 · 골드 4색)', /#openingScr \.pp-confetti i\{[^}]*width: 6px; height: 6px;[^}]*box-shadow: none;/.test(CSS143_NO_C) && /const CONF_COL = \['#FFE08A', '#F5D17A', '#FFEAB0', '#D9B45B'\];/.test(OPEN_CODE) && !OPEN_CODE.includes('#56C8FF') && !OPEN_CODE.includes('#FF86C6'));
ok('별가루 — radial 번짐 → 또렷한 골드 다이아(#FFE08A)', /#openingScr \.pp-stardust i\{[^}]*background: #FFE08A;/.test(CSS143_NO_C) && !CSS143_NO_C.includes('radial-gradient(circle, #FFFFFF 0%, #FFE98A 45%'));
ok('건너뛰기 칩 — ▶ 폰트 기호 → 인라인 SVG 재생 아이콘(2.4px) · 딥틸/골드 톤', !OPEN_CODE.includes('▶') && OPEN_CODE.includes(svgOpen + ' v162-gl-play') && CSS143.includes('background: rgba(10, 52, 58, .80); color: #FFF3CF;') && CSS143.includes('border: 1.5px solid rgba(245, 209, 122, .72);'));
ok('JS 타임라인 — 스윕/구름/별/플래시 모두 GPU transform·opacity 만 (skewX · rotate · translateX · scale)', OPEN_CODE.includes("translateX(7vw) skewX(-14deg)") && OPEN_CODE.includes("translateX(26vw)', offset: .18") && !/anim\(ov\.querySelector\('\.pp-sweep'\),[\s\S]{0,400}?blur\(/.test(OPEN_CODE));
ok('JS 플래시 — opacity 최대 .9 (0.95 제거) · 260ms · 골드 블룸 CSS 와 결합', /anim\(ov\.querySelector\('\.pp-flash'\), \[\{ opacity: 0 \}, \{ opacity: \.9, offset: \.14 \}, \{ opacity: 0 \}\],\s*\{ duration: 260, delay: TL\.IMPACT0/.test(OPEN_CODE) && !OPEN_CODE.includes('opacity: .95, offset: .12'));
ok('엠블럼 팝 — 과장된 3D 뒤집힘(-62deg · scale .42 · 1.07 바운스) 제거 → 차분한 상승(rotateX -14deg · scale .92 → 1)', !/@keyframes v145EmblemPop \{[\s\S]*?-62deg/.test(CSS145) && !/@keyframes v145EmblemPop \{[\s\S]*?scale\(\.42\)/.test(CSS145) && /@keyframes v145EmblemPop \{[\s\S]*?translateY\(16px\) rotateX\(-14deg\) scale\(\.92\)/.test(CSS145));
ok('엠블럼 기존 고정 계약 유지 — v145EmblemPop .66s 라인 · 저사양 정적 규칙', CSS145.includes('animation: v145EmblemPop .66s cubic-bezier(.2, 1.45, .36, 1) 2.2s both;') && CSS145.includes('html body #titleScr.pp-on.pp-low .title-emblem { opacity: 1 !important; animation: none !important; transform: none; }'));

console.log('\n=== [C] 오프닝 → 타이틀 전환 — 날카롭게 한 호흡 · 풀블리드 불변 ===');
ok('오버레이 페이드아웃 .26s cubic-bezier(.2,.7,.3,1) · 숨김 타이머 260ms', CSS143.includes('#openingScr.pp-out{ opacity: 0; transition: opacity .26s cubic-bezier(.2,.7,.3,1); }') && OPEN_CODE.includes('}, 260);'));
ok('ppBrandIn — 위에서 툭(-8px) → 페이드+미세 스케일(.985→1) .28s · pp-brand-in 해제 360ms', /@keyframes ppBrandIn\{ from\{ opacity: 0; transform: translateY\(-5px\) scale\(\.985\); \} to\{ opacity: 1; transform: translateY\(0\) scale\(1\); \} \}/.test(CSS143) && OPEN_CODE.includes('}, 360);'));
ok('타이틀 툴바·보조 버튼 — pp-brand-in 인 트랜지션(v162TitleIn .24~.26s · reduced-motion off · START·엠블럼·리본 재페이드인 0 → blink 0)', CSS148.includes('@keyframes v162TitleIn') && /pp-brand-in \.gds-title-toolbar\{\s*animation: v162TitleIn \.24s cubic-bezier\(\.2,\.7,\.25,1\) both !important;/.test(CSS148) && /pp-brand-in \.gds-title-menu > :is\(#titleProfile, #btnTitleReset\)\s*\{\s*animation: v162TitleIn \.26s/.test(CSS148) && /pp-brand-in \.gds-title-secondary\{\s*animation: v162TitleIn \.26s/.test(CSS148) && !/pp-brand-in \.title-motto\{/.test(CSS148) && !/pp-brand-in \.gds-title-menu\{/.test(CSS148));
ok('풀블리드 불변 — 팬 keyframe(1.06×−2% → 1.20×−7% → 1.00×0%) · 스쿼시 scale ≥ 1.0 (v160 계약)', OPEN_CODE.includes("{ transform: 'scale(1.06) translateX(-2%)', offset: 0 }") && OPEN_CODE.includes("{ transform: 'scale(1.20) translateX(-7%)', offset: TL.PAN0 / TL.IMPACT0 }") && OPEN_CODE.includes("{ transform: 'scale(1.00) translateX(0%)', offset: 1 }") && !OPEN_CODE.includes('scale(0.97)') && OPEN_CODE.includes('IMPACT0: 2200, IMPACT1: 2450') && OPEN_CODE.includes('END: 5400'));
ok('풀블리드 CSS 안전망 유지 — #scene fixed inset 0 100vw×100dvh · #titleScr #openingScr absolute inset 0', /html body #scene\{[\s\S]*?position: fixed !important; inset: 0 !important;[\s\S]*?height: 100dvh !important;/.test(CSS146) && /html body #titleScr #openingScr\{[\s\S]*?position: absolute !important; inset: 0 !important;/.test(CSS146));
ok('style-v148 웜크림 기본 바탕(#F5EFE4) 유지', CSS148.includes('background-color: #F5EFE4 !important;'));

console.log('\n=== [D] 기능성 폰트 기호 → 인라인 SVG 라이브러리 (petland-ui.js) ===');
const GLYPH_BLOCK = (UI.match(/const GLYPH = \{([\s\S]*?)\n\};/) || ['', ''])[1];
ok('UI.GLYPH 라이브러리 — close · chevUp/Down/Left/Right · arrowUp/Down/Left/Right · play', ['close:', 'chevDown:', 'chevUp:', 'chevLeft:', 'chevRight:', 'arrowLeft:', 'arrowRight:', 'arrowUp:', 'arrowDown:', 'play:'].every(k => GLYPH_BLOCK.includes(k)));
ok('UI.GLYPH 아이콘 전부 균일 — viewBox 0 0 24 24 · stroke-width 2.4 · round cap/join · class v162-gl', (() => {
  const svgs = GLYPH_BLOCK.match(/<svg class="v162-gl[^>]*>/g) || [];
  return svgs.length >= 9 && svgs.every(s => s.includes('viewBox="0 0 24 24"') && s.includes('stroke-width="2.4"') && s.includes('stroke-linecap="round"') && s.includes('stroke-linejoin="round"') && s.includes('fill="none"'));
})());
ok('UI.ICON.close — 인라인 SVG X (카페 도크 cd-close/pc-close 가 그대로 사용)', UI.includes('close: ' + "'" + svgOpen + ' v162-gl-close"') && UI.includes('UI.GLYPH = GLYPH;') && UI.includes("UI.glyph = function(name){ return GLYPH[name] || ''; };"));
ok('petland-ui 단계 목록 화살표 — <span class="ms-arrow">→</span> → GLYPH.arrowRight', UI.includes(`<span class="ms-arrow">' + GLYPH.arrowRight + '</span><b>'`) && !UI.includes('<span class="ms-arrow">→</span>'));
ok('style-v148 — svg.v162-gl 전역 규칙(1em · 2.4px · currentColor · round)', /html body svg\.v162-gl\{[\s\S]*?stroke-width: 2\.4 !important;[\s\S]*?stroke-linecap: round !important;[\s\S]*?stroke-linejoin: round !important;/.test(CSS148));

console.log('\n=== [E] 핵심 UI 닫기·접힘·네비 기호 → 인라인 SVG 일괄 교체 ===');
const SVGCLOSE = 'class=' + Q + 'v162-gl v162-gl-close' + Q;
ok('스킬 편성 상세 모달(.v143-ss-close) ✕ → SVG X', (() => { const s = read('js/petland-v143-skills.js'); return s.includes('class="v143-ss-close" data-v143-close aria-label="닫기"><svg ' + SVGCLOSE) && !s.includes('data-v143-close aria-label="닫기">✕'); })());
ok('스킬 레이디얼(.v101-rad-close) · 별 상자(.v135-rm-cpop-x) ✕ → SVG X', (() => { const s = read('js/petland-v101.js'); return s.includes('class="v101-rad-close" aria-label="닫기"><svg ' + SVGCLOSE) && s.includes('class="v135-rm-cpop-x" data-rm-cpop-close aria-label="닫기"><svg ' + SVGCLOSE) && !/>✕</.test(s); })());
ok('돌발 레이드 배너(.frb-x) × → SVG X', (() => { const s = read('js/petland-wild-v93.js'); return s.includes('class="frb-x" aria-label="레이드 알림 닫기"><svg ' + SVGCLOSE) && !s.includes('aria-label="레이드 알림 닫기">×'); })());
ok('v96 상세/출석/패스 모달(.v96-x) × → SVG X', (() => { const s = read('js/petland-v96-meta.js'); return s.includes('class="v9-back v96-x" data-v96-close="1" aria-label="닫기"><svg ' + SVGCLOSE) && !s.includes('data-v96-close="1" aria-label="닫기">×'); })());
ok('미션/출석 카드 닫기(#flClose) — 폰트 ✕ → 치비 close_x PNG (모듈 규칙: 인라인 SVG 0)', (() => { const s = read('js/petland-v152-fun-loop.js'); return s.includes('id="flClose" aria-label="미션 카드 닫기">' + "' + iconImg('close_x') + '" + '</button>') && !s.includes('aria-label="미션 카드 닫기">✕') && !/<svg/i.test(s); })());
ok('게임 속 세상 · 모험가 옷장 · 마이홈 — 이미 인라인 SVG 닫기 유지', read('js/petland-v153-world-hub.js').includes('SVG_X') && read('js/petland-v153-wardrobe.js').includes('SVG_X') && read('js/petland-v152-myhome-visit.js').includes('X_SVG'));
ok('오락실 허브 펼침 화살표(.v120-caret) ▾ → 인라인 SVG 셰브론 업 (열림=위/닫힘=아래 회전은 기존 컨테이너)', (() => { const s = read('js/petland-v98-hub.js'); return s.includes(`class="v117-caret v120-caret" aria-hidden="true">` + svgOpen + ` v162-gl-up"`) && !s.includes('aria-hidden="true">▾</i>'); })());
ok('진화 조합식 더보기/접기(.svf-more) — ▾·▴ 폰트 → 인라인 SVG 셰브론 1개(중복 화살표 0 · 병렬8 SVF_MORE_HTML 단일 구현으로 통합)', (() => { const s = read('js/petland-arcade-ui.js'); return s.includes('const SVF_CHEV_SVG = ') && s.includes("function SVF_MORE_HTML(open){ return (open ? '접기' : '더보기') + SVF_CHEV_SVG; }") && s.includes("' + SVF_MORE_HTML(false) + '</button>") && s.includes('more.innerHTML = SVF_MORE_HTML(willOpen);') && s.includes('more.innerHTML = SVF_MORE_HTML(true);') && !s.includes('G_DOWN') && !s.includes('G_UP') && !s.includes('더보기 ▾') && !s.includes('접기 ▴'); })());
ok('v148 CSS — .v120-caret chibi PNG ::before 숨김 + SVG 22px 딥틸 · .svf-more SVG 14px · .v96-x SVG 18px', CSS148.includes('.v120-caret::before{ content: none !important; display: none !important; background: none !important; }') && CSS148.includes('.v120-caret svg.v162-gl,') && CSS148.includes('.svf-more svg.v162-gl{ width: 14px !important; height: 14px !important;') && CSS148.includes('.v96-modal .v96-x svg.v162-gl{ width: 18px !important; height: 18px !important; }'));
ok('던전 미니맵 토글(지도 ▾/▴) — index.html 초기값 + petland-v95 textContent → innerHTML SVG', (() => { const s = read('js/petland-v95.js'); return /id="dungeonMapToggle"[^>]*>지도<svg class="v162-gl v162-gl-down"/.test(HTML) && s.includes('const V162_CHEV_UP = ') && s.includes("tg.innerHTML = col ? ('지도' + V162_CHEV_UP) : ('지도' + V162_CHEV_DOWN);") && !s.includes("'지도 ▴'") && !s.includes("'지도 ▾'"); })());
ok('던전 클리어 [다음 층 도전 ▼] → petland.js V162_CHEV_DOWN 인라인 SVG', (() => { const s = read('js/petland.js'); return s.includes('id="dgClearNext">다음 층 도전' + "' + V162_CHEV_DOWN + '" + '</button>') && !s.includes('다음 층 도전 ▼'); })());
ok('HUD 편집 미세이동 ↑←→↓ — index.html 인라인 SVG(arrowUp/Left/Right/Down)', /data-eb="up"[^>]*><svg class="v162-gl v162-gl-aup"/.test(HTML) && /data-eb="left"[^>]*><svg class="v162-gl v162-gl-aleft"/.test(HTML) && /data-eb="right"[^>]*><svg class="v162-gl v162-gl-aright"/.test(HTML) && /data-eb="down"[^>]*><svg class="v162-gl v162-gl-adown"/.test(HTML));
ok('스크롤 힌트(#svDraftMore) ▼ → 인라인 SVG down + 문구 유지', /id="svDraftMore" class="svd-more" aria-hidden="true"><svg class="v162-gl v162-gl-down"[\s\S]*?<\/svg> 아래로 스크롤 · 카드 더보기<\/div>/.test(HTML) && !HTML.includes('aria-hidden="true">▼ 아래로 스크롤'));
ok('랭킹 주간 변동 ▲/▼ → V162_ARROW_UP/DOWN 인라인 SVG', (() => { const s = read('js/petland-ranking.js'); const c = s.replace(/\/\*[\s\S]*?\*\//g, ''); return s.includes(`var V162_ARROW_UP = '` + svgOpen + ` v162-gl-aup"`) && s.includes(`'<span class="cplrk-delta up">' + V162_ARROW_UP + r.delta`) && s.includes(`'<span class="cplrk-delta down">' + V162_ARROW_DOWN + Math.abs(r.delta)`) && !/cplrk-delta up[^;]*▲/.test(c) && !/cplrk-delta down[^;]*▼/.test(c); })());
ok('수박 게임 체인 › → 인라인 SVG chevronRight · 변경권 안내 [상점으로 가기 →] → SVG arrowRight', read('js/petland-suika.js').includes(`<i class="sk-arrow" aria-hidden="true">` + svgOpen + ` v162-gl-right"`) && read('js/petland-v92.js').includes(`상점으로 가기` + svgOpen + ` v162-gl-aright"`));
ok('CSS 폰트 기호 content 제거 — v98-badge » → SVG data URI · petdoku ← → SVG data URI', !CSS98.includes("content: ' »'") && CSS98.includes(".v98-badge.b-arrow > span::after { content: '';") && CSS98.includes('data:image/svg+xml') && !CSS95.includes("content:'←'; font-size:18px;") && CSS95.includes(".pd-top .v9-back::before{ content:''; display:block; width:18px; height:18px; background:url(\"data:image/svg+xml"));
ok('sheet-head .v9-back ← 글자 — CSS 가 font-size 0 + 벡터 SVG X 로 덮는 것 유지(가시 글리프 0)', CSS121.includes('font-size: 0 !important;') && CSS121.includes('color: transparent !important;') && (CSS121.match(/data:image\/svg\+xml/g) || []).length >= 2);

console.log('\n=== [F] 전수 스캔 — 정리된 핵심 UI 파일에 가시 기능성 폰트 기호 0 ===');
const CORE_UI_FILES = ['js/petland-ui.js', 'js/petland-arcade-ui.js', 'js/petland-v98-hub.js', 'js/petland-v153-world-hub.js', 'js/petland-v153-wardrobe.js', 'js/petland-v155-wardrobe-attach.js', 'js/petland-v152-fun-loop.js', 'js/petland-v152-myhome-visit.js', 'js/petland-v161-house-interior.js', 'js/petland-v143-skills.js', 'js/petland-v101.js', 'js/petland-wild-v93.js', 'js/petland-v96-meta.js', 'js/petland-v95.js', 'js/petland.js', 'js/petland-ranking.js', 'js/petland-suika.js', 'js/petland-v92.js'];
const GL = '‹›«»⌄⌃▴▾▲▼✕✖←→';
const BAN = '‹›«»⌄⌃▴▾▲▼✕✖←'; /* 문장/수식 데이터로 쓰는 → 는 제외 */
/* 줄 단위로 주석을 벗기고(따옴표·정규식에 흔들리지 않는 보수적 필터) 태그 텍스트 노드/단일 문자 리터럴만 기능성 기호로 판정 */
const cleanLines = (s) => {
  const out = []; let inblk = false;
  for (const line of s.split('\n')) {
    let t = line;
    if (inblk) { const k = t.indexOf('*/'); if (k < 0) { out.push(''); continue; } inblk = false; t = t.slice(k + 2); }
    while (t.includes('/*')) { const a = t.indexOf('/*'); const b = t.indexOf('*/', a + 2); if (b >= 0) t = t.slice(0, a) + t.slice(b + 2); else { inblk = true; t = t.slice(0, a); break; } }
    const m = t.match(/(^|[\s:;,)])\/\//);
    if (m) { const seg = t.slice(0, m.index); if (((seg.match(/'/g) || []).length % 2 === 0) && ((seg.match(/"/g) || []).length % 2 === 0) && ((seg.match(/`/g) || []).length % 2 === 0)) t = seg; }
    out.push(t);
  }
  return out;
};
const bad = [];
for (const f of CORE_UI_FILES) {
  for (const t of cleanLines(read(f))) {
    if (/v162-gl/.test(t) || /class="v9-back"/.test(t)) continue; /* 인라인 SVG · CSS 가 숨기는 sheet-head 닫기 */
    const rx1 = new RegExp('>\\s*[' + BAN + ']\\s*[^<]');
    const rx2 = new RegExp('[^>]\\s*[' + BAN + ']\\s*</');
    if (rx1.test(t) || rx2.test(t)) bad.push(f + ': ' + t.trim().slice(0, 110));
  }
}
ok('18개 핵심 UI 모듈 — 가시 기능성 폰트 기호(' + BAN + ') 0건', bad.length === 0, bad.slice(0, 10));
ok('index.html — 태그 텍스트 기능성 기호는 .v9-back(←, CSS 로 숨김)·× 카운터·문장 → 데이터만 남고 접힘/화살표/닫기 기호 0', (() => {
  const rest = (HTML.match(/>\s*[‹›«»⌄⌃▴▾▲▼✕✖←→×]/g) || []).map(x => x.trim());
  const banned = rest.filter(x => /[‹›«»⌄⌃▴▾▲▼✕✖]/.test(x));
  return banned.length === 0 && rest.filter(x => x === '>←').length >= 10 && rest.includes('>×');
})());
ok('index.html 의 남은 ← 는 전부 .v9-back 버튼(닫기 벡터 X 가 CSS 로 대체) — .v9-back 밖 ← 0', (() => {
  const lines = HTML.split('\n').filter(l => />\s*←/.test(l));
  return lines.length >= 10 && lines.every(l => /class="v9-back"/.test(l));
})());

console.log('\n=== [G] 게임 데이터 문자열·수식·문장 불변 (건드리지 않음) ===');
const AUI = read('js/petland-arcade-ui.js');
ok('진화 조합식 데이터 문구 불변 — "무기 Lv.3 + 짝꿍 Lv.2" · "진화 조합식"', AUI.includes('<span>진화 조합식</span><em>무기 Lv.3 + 짝꿍 Lv.2</em>'));
ok('수식/배수 데이터 ×N 불변 — 콤보 × · 분대 × · 랭킹 스탯 · 2×2', AUI.includes("['콤보', '×' + (a.combo || 0)]") && AUI.includes("['분대', '×' + r.squad]") && read('js/petland-match3.js').includes('2×2=프로펠러'));
ok('문장 화살표 → 데이터 불변 — 설명·토스트 문구 그대로', read('js/petland-v152-lastwar.js').includes("'초당 발사 +' + Math.round(u.per * lv * 100) + '% → +'") && read('js/petland-retention.js').includes("toast('미션 완료: ' + def.title + ' → ' + summaryRewards(def.rewards), 'good')"));
ok('인라인 SVG 아이콘 — 전 모듈 stroke-width 2.4 · viewBox 0 0 24 24 균일 (v162-gl)', (() => { const files = ['index.html', ...CORE_UI_FILES]; let n = 0; const bad2 = []; for (const f of files) { const s = read(f); const svgs = s.match(/<svg[^>]*v162-gl[^>]*>/g) || []; n += svgs.length; svgs.forEach(x => { if (!x.includes('viewBox="0 0 24 24"') || !x.includes('stroke-width="2.4"')) bad2.push(f); }); } return n >= 24 && bad2.length === 0; })());

console.log('\n============================================================');
console.log('v162 opening+svg test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
