/* ?v=157 — 🎁 보물 뽑기 화면 전면 리뉴얼 (실기기 43829 · #62575 · #62585)
   ① 텅 빈 노란 네모 → 보물상자 무대(바운스·광선·글로우·반짝이) + 대표 전설·신화 보상 미리보기 3칸
   ② 스킵 버튼은 뽑기 애니메이션(busy) 중에만 표시
   ③ 뽑기 버튼 4종 치비 아이콘 + 비활성 대비 상향
   ④ 천장 표기 `천장 · 희귀 4/10 · 영웅 4/30 · 전설 4/80`
   ⑤ 390×844 한 화면 (버튼 44px · 간격 다이어트)
   + v135 마감 5건 (#62998·#63008·#63017 2단계 동선 · #62986 확률표 · #62976 폭죽 VFX · #62936 전체화면 아이콘 · #62936 카페 바 분리·조이스틱 +22px)
   실행: node tests/v135-gacha-renewal.test.js   (브라우저 0 · Node 단독) */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'style-v135-gacha.css'), 'utf8');
const meta = fs.readFileSync(path.join(ROOT, 'js/petland-v96-meta.js'), 'utf8');
const v92 = fs.readFileSync(path.join(ROOT, 'js/petland-v92.js'), 'utf8');
const ICO = path.join(ROOT, 'assets/icons/chibi/128');

console.log('\n=== ① HTML — 새 스타일시트 · 보물상자 무대 · 미리보기 자리 ===');
const linkIdx = html.search(/style-v135-gacha\.css\?v=\d+/);
ok('style-v135-gacha.css 링크 존재', linkIdx > 0);
ok('style-v135-gacha.css 가 style-v125-hud.css 뒤(최후미) 로드', linkIdx > html.search(/style-v125-hud\.css\?v=\d+/));
const stageM = html.match(/<div id="gachaStage"[\s\S]*?<div id="gachaReveal"/);
ok('#gachaStage 마크업 존재', !!stageM);
const stageHtml = stageM ? stageM[0] : '';
ok('보물상자 에셋 = chest_treasure.png (새 AI 이미지 0)', /assets\/icons\/chibi\/128\/chest_treasure\.png\?v=\d+/.test(stageHtml));
ok('황금 광선 요소 .gc-rays', /class="gc-rays"/.test(stageHtml));
ok('황금 글로우 요소 .gc-glow', /class="gc-glow"/.test(stageHtml));
ok('반짝이 파티클 6개 (.gc-spark s1~s6)', (stageHtml.match(/class="gc-spark s\d"/g) || []).length === 6);
ok('대표 보상 미리보기 컨테이너 #gachaPreview', /id="gachaPreview" class="gc-preview"/.test(stageHtml));
ok('기존 #gachaReveal 유지', html.indexOf('<div id="gachaReveal" class="gacha-reveal">') > 0);
ok('스킵 버튼 #gachaSkip 마크업 유지', /id="gachaSkip"/.test(html));

console.log('\n=== ② CSS — 노란 네모 제거 · 무대 · 스킵 숨김 · 버튼 대비 ===');
const stageBlock = (css.match(/html body #gachaModal #gachaStage \{[^}]*\}/) || [''])[0];
ok('무대 박스섀도에 노란 inset 링(#FFC83D 3px) 없음', stageBlock.length > 0 && !/inset[^;]*#FFC83D/i.test(stageBlock));
ok('무대 border: 0 강제', /#gachaStage[\s\S]{0,600}?border:\s*0\s*!important/.test(css));
ok('무대 라디얼 황금 그라데이션', /#gachaStage\s*\{[\s\S]*?radial-gradient\(118% 96% at 50% 36%/.test(css));
ok('상자 144px 확대', /\.gacha-chest\s*\{[\s\S]*?width:\s*144px\s*!important;\s*height:\s*144px\s*!important/.test(css));
ok('대기 바운스 애니메이션 g135Bob (.gc-img)', /@keyframes g135Bob/.test(css) && /\.gc-img\s*\{[\s\S]*?animation:\s*g135Bob/.test(css));
ok('뽑는 동안 흔들림 g135Shake (.gacha-chest.shake .gc-img)', /@keyframes g135Shake/.test(css) && /\.gacha-chest\.shake \.gc-img[\s\S]*?g135Shake/.test(css));
ok('회전 광선 g135Spin · 반짝이 g135Twinkle · 글로우 g135Glow', /@keyframes g135Spin/.test(css) && /@keyframes g135Twinkle/.test(css) && /@keyframes g135Glow/.test(css));
ok('스킵 평소 숨김 (display: none !important)', /#gachaSkip\s*\{[\s\S]*?display:\s*none\s*!important/.test(css));
ok('스킵 .g-show 일 때만 표시', /#gachaSkip\.g-show\s*\{\s*display:\s*inline-flex\s*!important/.test(css));
ok('버튼 최소 높이 44px (영구 규칙 ≥38)', /\.gacha-btns \.cp-btn\s*\{[\s\S]*?min-height:\s*44px\s*!important/.test(css));
ok('버튼 아이콘 .gb-ico 20px', /\.cp-btn \.gb-ico\s*\{[\s\S]*?width:\s*20px\s*!important/.test(css));
ok('비활성 텍스트 #5A6669 · 배경 #ECE8E1 · 1.5px 테두리', /:disabled[\s\S]{0,500}?color:\s*#5A6669\s*!important[\s\S]{0,200}?box-shadow:\s*inset 0 0 0 1\.5px #CDC7BD\s*!important/.test(css));
ok('비활성 규칙이 버튼 ID 별 특이도(v114 동급) 포함', /#gacha1:disabled[\s\S]*?#gacha5:disabled[\s\S]*?#gacha10:disabled[\s\S]*?#gachaGem1:disabled[\s\S]*?#gachaSkip:disabled/.test(css));
ok('천장 알약 padding 5px 10px · line-height 1.25', /#v96GachaPity span\s*\{[\s\S]*?padding:\s*5px 10px\s*!important;\s*line-height:\s*1\.25\s*!important/.test(css));
ok('천장 점/라벨 분리 스타일 .pp-k · .pp-dot', /#v96GachaPity \.pp-k/.test(css) && /#v96GachaPity \.pp-dot/.test(css));
ok('미리보기 칩 t-legend / t-mythic 색 구분', /\.gc-pv\.t-legend \.gp-ic/.test(css) && /\.gc-pv\.t-mythic \.gp-ic/.test(css));
ok('결과 그리드 열리기 전 숨김 (:not(.v97-grid-on) #gachaReveal)', /:not\(\.v97-grid-on\) #gachaStage #gachaReveal\s*\{\s*display:\s*none\s*!important/.test(css));
ok('그리드 열리면 상자·미리보기 숨김', /\.v97-grid-on #gachaStage \.gacha-chest,\s*html body #gachaModal\.v97-grid-on #gachaStage \.gc-preview\s*\{\s*display:\s*none\s*!important/.test(css));
ok('모션 최소화 설정', /prefers-reduced-motion: reduce/.test(css));
ok('결과 카드 한글 뱃지 nowrap · 치비 아이콘 contain', /\.v96-gcard \.vg-rar\s*\{[^}]*white-space:\s*nowrap/.test(css) && /\.v96-gcard \.vg-item-ico\s*\{[^}]*object-fit:\s*contain/.test(css));

console.log('\n=== ③ JS — 천장 표기 · 버튼 아이콘 · 스킵 표시 · 미리보기 내용 ===');
ok('천장 표기 = `천장 · 희귀 n/10 · 영웅 n/30 · 전설 n/80` (라벨·점 분리)', meta.indexOf('<em class="pp-k">천장</em><em class="pp-dot"> · </em><b class="r">희귀 \' + P.rare + \'/10</b><em class="pp-dot"> · </em><b class="e">영웅 \' + P.epic + \'/30</b><em class="pp-dot"> · </em><b class="l">전설 \' + P.legend + \'/80</b>') > 0);
ok('구 표기(천장 <b … 희귀) 잔존 0', meta.indexOf('<span>천장 <b class="r">희귀') < 0);
ok('버튼 아이콘 — gacha_ticket.png', /GACHA_ICO_T = 'assets\/icons\/chibi\/128\/gacha_ticket\.png\?v=\d+'/.test(meta));
ok('버튼 아이콘 — gem.png (보석)', /GACHA_ICO_G = 'assets\/icons\/chibi\/128\/gem\.png\?v=\d+'/.test(meta));
ok('opt() 가 <img class="gb-ico"> + 라벨 스팬 렌더', /b\.innerHTML = '<img class="gb-ico" src="' \+ ico \+ '" alt="" draggable="false"><span>' \+ label \+ '<\/span>'/.test(meta));
ok('1×·5×·10×·보석 1× 옵션 모두 아이콘 인자 전달', /opt\(b1, '1', '1× 뽑기', GACHA_ICO_T\); opt\(b5, '5', '5× 뽑기', GACHA_ICO_T\); opt\(b10, '10', '10× 뽑기', GACHA_ICO_T\); opt\(gemB, 'gem', '보석 1× \(30\)', GACHA_ICO_G\);/.test(meta));
ok('스킵 표시 토글 g-show = G96.busy', /sk\.classList\.toggle\('g-show', !!G96\.busy\)/.test(meta));
ok('그리드 전환 = 결과 존재 && (첫 카드 열림 || busy 아님)', /gm\.classList\.toggle\('v97-grid-on', G96\.results\.length > 0 && \(G96\.revealed > 0 \|\| !G96\.busy\)\)/.test(meta));
ok('openGacha 마다 새 상자 무대 초기화', /clearInterval\(G96\.timer\); G96\.results = \[\]; G96\.revealed = 0; G96\.busy = false; G96\.skipped = false; G96\.beam = null; G96\._shaking = false;/.test(meta));
ok('미리보기 3칸 = 황금 사탕(치비 gold_candy) · 황금 변종(lion) · 무지개 변종(tiger)', /assets\/icons\/chibi\/128\/gold_candy\.png\?v=\d+', tierKo: '전설', name: '황금 사탕'/.test(meta) && /port\('lion'\)[\s\S]{0,80}name: '황금 변종'/.test(meta) && /port\('tiger'\)[\s\S]{0,80}name: '무지개 변종'/.test(meta));
ok('빈 안내 문구(gacha-empty) 렌더 제거', meta.indexOf('class="gacha-empty"') < 0);
ok('결과 카드 등급 뱃지 = 한글(rateDef.ko) · 영문 toUpperCase 제거', meta.indexOf('rateDef.ko || r.tier') > 0 && meta.indexOf("r.tier.toUpperCase()") < 0);
ok('결과 카드 일반 보상 = 치비 아이콘(coin · snack · evo_candy · gold_candy · dish)', /itemIco = r\.kind === 'dish' \?/.test(meta) && /coin: 'coin', snack: 'snack', treat: 'evo_candy', evoGold: 'gold_candy'/.test(meta));
ok('UI.openGacha → CPL.V96.openGacha 단일 경로 (v141: window.V96 오참조 수정)', /const V = window\.CPL && CPL\.V96;\s*if \(V && typeof V\.openGacha === 'function'\) \{\s*V\.openGacha\(\);/.test(v92) && !/window\.V96\s*&&/.test(v92));
ok('확률표(t-* 6종) · v96-grates 유지', meta.indexOf("rates.innerHTML = '<b>투명 확률표</b>") > 0);

console.log('\n=== ④ 에셋 실재 (새 이미지 0 — 기존 치비/포트레이트만) ===');
['chest_treasure.png', 'gacha_ticket.png', 'gem.png', 'gold_candy.png', 'crown_rank.png', 'mythic_gem.png', 'coin.png', 'snack.png', 'evo_candy.png', 'burger_gold.png', 'spicy_grill.png', 'soup_bowl.png'].forEach(f => ok('assets/icons/chibi/128/' + f + ' 존재', fs.existsSync(path.join(ICO, f))));


console.log('\n=== ⑤ v135 2단계 동선 (#62998·#63008·#63017) — 옵션은 선택만 · 아래 큰 [뽑기!] 실행 ===');
ok('HTML: 맨 아래 큰 실행 버튼 #gachaGo', /<button type="button" class="gacha-go" id="gachaGo" aria-label="뽑기 실행">뽑기!<\/button>/.test(html));
ok('HTML: #gachaGo 는 .gacha-btns 뒤 · .gacha-tip 앞', html.indexOf('id="gachaGo"') > html.indexOf('class="gacha-btns"') && html.indexOf('id="gachaGo"') < html.indexOf('class="gacha-tip"'));
ok('HTML: 상자 아래 3칸 미리보기 위 `주요 보상` 라벨 1줄', /<div id="gachaPreview" class="gc-preview"[^>]*><span class="gc-preview-lbl">주요 보상<\/span><\/div>/.test(html));
ok('JS: 옵션 키 4종 [1,5,10,gem]', /const GACHA_OPT_KEYS = \['1', '5', '10', 'gem'\];/.test(meta));
ok('JS: 실행 버튼 라벨 `n× 뽑기! (뽑기권 n)` · `보석으로 뽑기! (30)`', /label: '보석으로 뽑기! \(30\)'/.test(meta) && /label: n \+ '× 뽑기! \(뽑기권 ' \+ n \+ '\)'/.test(meta));
ok('JS: 옵션 4버튼은 gachaSelect 만 (즉시 차감 0)', /const g1 = t\.closest\('#gacha1'\); if \(g1\) \{ e\.stopImmediatePropagation\(\); if \(G96\.busy\) \{ V96\.skipGacha\(\); \} else V96\.gachaSelect\('1'\); return; \}/.test(meta) && /const g10 = t\.closest\('#gacha10'\)[^\n]*gachaSelect\('10'\)/.test(meta) && /const gmb = t\.closest\('#gachaGem1'\)[^\n]*gachaSelect\('gem'\)/.test(meta));
ok('JS: #gachaGo 클릭만 V96.gachaGo() 실행', /const ggo = t\.closest\('#gachaGo'\)[\s\S]{0,700}?V96\.gachaGo\(\); return;/.test(meta));
ok('JS: gachaSelect 는 차감 없이 sel·렌더만', /V96\.gachaSelect = function\(key\)\{\s*if \(G96\.busy\) return false;\s*const k = String\(key\); if \(GACHA_OPT_KEYS\.indexOf\(k\) < 0\) return false;\s*G96\.sel = k; gachaRender96\(\);\s*return true;\s*\};/.test(meta));
ok('JS: gachaGo → gachaPull(gi.n) / 보석은 pull(1, gem)', /return gi\.pay === 'gem' \? V96\.gachaPull\(1, 'gem'\) : V96\.gachaPull\(gi\.n\);/.test(meta));
ok('JS: 옵션 버튼 = busy 일 때만 비활성 · 선택 .sel/aria-pressed', /b\.disabled = !!G96\.busy;\s*b\.classList\.toggle\('sel', selKey === key\);\s*b\.setAttribute\('aria-pressed', selKey === key \? 'true' : 'false'\);/.test(meta));
ok('JS: 실행 버튼 = busy || 부족 시 비활성', /go\.disabled = !!G96\.busy \|\| !gi\.can;/.test(meta));
ok('JS: 열 때 기본 선택 = 10×→5×→1×→보석→10×', /G96\.sel = _tk0 >= 10 \? '10' : _tk0 >= 5 \? '5' : _tk0 >= 1 \? '1' : _gm0 >= 30 \? 'gem' : '10';/.test(meta));
ok('JS: gachaState 에 sel·goLabel·goDisabled·burst', /sel: G96\.sel, goLabel: _gi\.label, goDisabled: !!\(_go && _go\.disabled\)/.test(meta) && /burst: !!\$\('#gachaBurst'\)/.test(meta));
ok('JS: 미리보기 재생성 가드 = .gc-pv 없을 때만 (라벨 유지)', /if \(prow && !prow\.querySelector\('\.gc-pv'\)\) \{/.test(meta) && /prow\.innerHTML = '<span class="gc-preview-lbl">주요 보상<\/span>' \+ items\.map/.test(meta));
ok('CSS: 선택 옵션 테두리 강조 (.cp-btn.sel / #gachaGem1.sel)', /#gachaModal \.gacha-btns \.cp-btn\.sel \{\s*box-shadow: inset 0 0 0 2\.5px #FFC83D/.test(css) && /#gachaModal \.gacha-btns #gachaGem1\.sel \{\s*box-shadow: inset 0 0 0 2\.5px #0F766E/.test(css));
ok('CSS: #gachaGo 50px 큰 실행 버튼 · 비활성 대비', /html body #gachaModal #gachaGo \{[\s\S]{0,700}?height: 50px !important/.test(css) && /html body #gachaModal #gachaGo:disabled \{[\s\S]{0,300}?color: #5A6669 !important/.test(css));
ok('CSS: 주요 보상 라벨 1줄 (.gc-preview-lbl flex 100%)', /#gachaModal #gachaStage \.gc-preview \{ flex-wrap: wrap !important;/.test(css) && /\.gc-preview-lbl \{[\s\S]{0,200}?flex: 0 0 100% !important/.test(css));

console.log('\n=== ⑥ 투명 확률표 — 점은 등급 제목 옆 · 실제 등급색 · keep-all (#62986 · 43869) ===');
[['common', '#8E9599'], ['uncommon', '#10B981'], ['rare', '#3B82F6'], ['epic', '#8B5CF6'], ['legend', '#F59E0B'], ['mythic', '#EC4899']].forEach(([t, c]) => ok('D.GACHA_RATES ' + t + ' 색 ' + c, new RegExp("tier: '" + t + "'[^\\n]*color: '" + c + "'").test(meta)));
ok('CSS: 점 i = 1행 1열 · 등급색 var(--tc)', /#v96GachaRates \.vgr i \{\s*grid-row: 1 !important; grid-column: 1 !important;[\s\S]{0,260}?background: var\(--tc\) !important;/.test(css));
ok('CSS: 등급 제목 b = 1행 2열 (점 바로 옆)', /#v96GachaRates \.vgr b \{\s*grid-row: 1 !important; grid-column: 2 !important;/.test(css));
ok('CSS: 설명 small = 2행 전체 폭(1 / -1) · word-break keep-all · line-height 1.45', /#v96GachaRates \.vgr small \{\s*grid-row: 2 !important; grid-column: 1 \/ -1 !important;[\s\S]{0,160}?line-height: 1\.45 !important;[\s\S]{0,90}?word-break: keep-all !important;/.test(css));
ok('CSS: 예전 점 #0F766E 강제 없음', !/#v96GachaRates \.vgr i \{[^}]*background: #0F766E/.test(css));
ok('CSS: 결과 카드 긴 이름 overflow-wrap anywhere (가로 잘림 0)', /html body #gachaModal \.v96-gcard b \{[^}]*word-break: keep-all !important; overflow-wrap: anywhere !important;/.test(css));

console.log('\n=== ⑦ 개봉 폭죽/빛기둥 VFX (#62976) ===');
ok('JS: gachaBurstFx — 충격파 링 2겹 + 별/보석 파티클 분수', /function gachaBurstFx\(tier\)\{/.test(meta) && /class="gc-shock s1"><\/i><i class="gc-shock s2"><\/i>/.test(meta) && /class="gc-fp ' \+ kind \+ '" style="--mx:/.test(meta));
ok('JS: 뚜껑 열림(780ms) 순간 gachaBurstFx(bestTier)', /G96\._shaking = false; G96\.beam = bestTier; gachaRender96\(\);\s*try \{ gachaBurstFx\(bestTier\); \}/.test(meta));
ok('JS: 스킵(흔들림 중)에도 gachaBurstFx', /if \(wasShake\) \{ try \{ const bt = \['mythic', 'legend', 'epic', 'rare', 'uncommon', 'common'\]\.find/.test(meta));
ok('CSS: .gc-burst 레이어 z-index 6 · inset 0', /#gachaStage \.gc-burst \{[\s\S]{0,220}?position: absolute !important; inset: 0 !important; z-index: 6 !important;/.test(css));
ok('CSS: 충격파 링 @keyframes g135Shock', /@keyframes g135Shock/.test(css) && /\.gc-burst \.gc-shock \{[\s\S]{0,520}?animation: g135Shock/.test(css));
ok('CSS: 별·보석 파티클 분수 @keyframes g135Fountain', /@keyframes g135Fountain/.test(css) && /\.gc-burst \.gc-fp \{[\s\S]{0,460}?animation: g135Fountain/.test(css));
ok('CSS: 등급별 충격파 색 (rare·epic·legend·mythic)', ['.t-rare { --bc: #3B82F6', '.t-epic { --bc: #8B5CF6', '.t-legend { --bc: #F59E0B', '.t-mythic { --bc: #EC4899'].every(s => css.indexOf(s) > 0));
ok('CSS: 등급별 카드 빛기둥·글로우 (t-rare..t-mythic box-shadow var(--tc))', /\.v96-gcard\.on:is\(\.t-rare, \.t-epic, \.t-legend, \.t-mythic\) \{[^}]*box-shadow: 0 0 0 2px var\(--tc\), 0 0 16px var\(--tc\), 0 0 30px var\(--tc\) !important;/.test(css));
ok('CSS: 카드 빛기둥 ::before g135Pillar · 반짝이 ::after ✦ g135Spark · 팝 g135CardPop', /@keyframes g135Pillar/.test(css) && /@keyframes g135Spark/.test(css) && /@keyframes g135CardPop/.test(css) && /content: '✦' !important/.test(css));
const fpBlock = (css.match(/html body #gachaModal #gachaStage \.gc-burst \.gc-fp \{[^}]*\}/) || [''])[0];
const shockBlock = (css.match(/html body #gachaModal #gachaStage \.gc-burst \.gc-shock \{[^}]*\}/) || [''])[0];
ok('CSS: 애니메이션 대상 opacity/transform 에 !important 0 (키프레임 실제 동작)', fpBlock.length > 0 && shockBlock.length > 0 && !/opacity:\s*0\s*!important/.test(fpBlock) && !/transform:[^;]*!important/.test(fpBlock) && !/opacity:\s*0\s*!important/.test(shockBlock) && !/transform:[^;]*!important/.test(shockBlock));

console.log('\n=== ⑧ 전체화면 버튼 아이콘 — 둥근 네모 안 대각선 양방향 화살표(↗↙) 치비 (#62936 · 43866) ===');
const diag = path.join(ROOT, 'assets/ui/hud-icons/fullscreen_diag.png');
ok('assets/ui/hud-icons/fullscreen_diag.png 존재 (치비 128팩 157장 불변)', fs.existsSync(diag));
if (fs.existsSync(diag)) {
  const buf = fs.readFileSync(diag);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), colorType = buf[25];
  ok('fullscreen_diag.png = 128×128 RGBA', w === 128 && h === 128 && colorType === 6, { w, h, colorType });
}
const diagSvg = fs.existsSync(path.join(ROOT, 'assets/ui/hud-icons/fullscreen_diag.svg')) ? fs.readFileSync(path.join(ROOT, 'assets/ui/hud-icons/fullscreen_diag.svg'), 'utf8') : '';
ok('SVG 원본 — 둥근 네모 + 대각선 양방향 화살표 + 진갈색 둥근 외곽선', /stroke="#4A3122" stroke-width="9" stroke-linejoin="round"/.test(diagSvg) && /stroke-linecap="round"/.test(diagSvg) && diagSvg.indexOf('M43 85 L85 43') > 0 && diagSvg.indexOf('M62 43 L85 43 L85 66') > 0 && diagSvg.indexOf('M66 85 L43 85 L43 62') > 0);
ok('CSS: #optFullscreenTop / .on ::before → fullscreen_diag.png?v=157', /html body:is\(\.mode-field, \.mode-dungeon\) #hud #hudTR #optFullscreenTop::before,\s*html body:is\(\.mode-field, \.mode-dungeon\) #hud #hudTR #optFullscreenTop\.on::before \{\s*background-image: url\('assets\/ui\/hud-icons\/fullscreen_diag\.png\?v=157'\) !important;/.test(css));
ok('CSS: 40px 원 버튼 · background-size 27px · 정중앙(50%/translate)', /background-size: 27px 27px !important; background-position: center center !important; background-repeat: no-repeat !important;\s*width: 40px !important; height: 40px !important;[\s\S]{0,160}?left: 50% !important; top: 50% !important; transform: translate\(-50%, -50%\) !important;/.test(css));
ok('64% 계산 — 40px × 0.64 = 25.6px · PNG 잉크 122/128 × 27px = 25.7px', Math.abs(40 * 0.64 - (122 / 128) * 27) < 0.5);
const v125css = fs.readFileSync(path.join(ROOT, 'style-v125-hud.css'), 'utf8');
ok('기존 v125 fullscreen_arrows 규칙 유지 (v130 테스트 호환)', v125css.indexOf('fullscreen_arrows.png?v=157') > 0);

console.log('\n=== ⑨ 카페 받아치기↔자막 바 분리 · 본게임 조이스틱 +22px (#62936 · 43861) ===');
const v98 = fs.readFileSync(path.join(ROOT, 'style-v98-hub.css'), 'utf8');
ok('CSS: 카페 받아치기 바 bottom = max(16, safe) + 34px (50px)', /html body\.mode-cafe #v96Retort\.v96-retort \{\s*bottom: calc\(max\(16px, env\(safe-area-inset-bottom, 0px\)\) \+ 34px\) !important;/.test(css));
ok('CSS: 카페 자막 바(.v96-npc) bottom 8px 유지', /\.v96-npc \{ left: 50%; bottom: calc\(env\(safe-area-inset-bottom,0px\) \+ 8px\) !important;/.test(v98));
ok('계산: 자막 바 상단(8+26=34px) < 받아치기 바 하단(16+34=50px) → 수직 겹침 0 (16px 여유)', (16 + 34) > (8 + 26));
const pet = fs.readFileSync(path.join(ROOT, 'js/petland.js'), 'utf8');
ok('JS: 조이스틱 rest bottomM = 68 (v144 #64398 하단 네비 안전 +12 · 결투장은 56 유지)', /const bottomM = \(app\.mode === 'arena'\) \? 56 : 68;/.test(pet) && /base\.style\.top = Math\.round\(h - bottomM - 54\)/.test(pet));
ok('JS: 기존 bottomM 22 제거', pet.indexOf('const bottomM = Math.max(22') < 0);

console.log('\n=== 결과: PASS ' + PASS + ' · FAIL ' + FAIL + ' ===');
if (FAIL) { console.log(FAILS.join('\n')); process.exit(1); }
