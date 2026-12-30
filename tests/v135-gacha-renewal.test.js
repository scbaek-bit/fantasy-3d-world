/* ?v=135 — 🎁 보물 뽑기 화면 전면 리뉴얼 (실기기 43829 · #62575 · #62585)
   ① 텅 빈 노란 네모 → 보물상자 무대(바운스·광선·글로우·반짝이) + 대표 전설·신화 보상 미리보기 3칸
   ② 스킵 버튼은 뽑기 애니메이션(busy) 중에만 표시
   ③ 뽑기 버튼 4종 치비 아이콘 + 비활성 대비 상향
   ④ 천장 표기 `천장 · 희귀 4/10 · 영웅 4/30 · 전설 4/80`
   ⑤ 390×844 한 화면 (버튼 44px · 간격 다이어트)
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
ok('무대 박스섀도에 노란 inset 링(#FFC83D 3px) 없음', !/inset[^;]*#FFC83D/i.test(css));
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
ok('buy() 가 <img class="gb-ico"> + 라벨 스팬 렌더', /b\.innerHTML = '<img class="gb-ico" src="' \+ ico \+ '" alt="" draggable="false"><span>' \+ label \+ '<\/span>'/.test(meta));
ok('1×·5×·10×·보석 1× 모두 아이콘 인자 전달', /buy\(b1, '1× 뽑기', tk >= 1, GACHA_ICO_T\); buy\(b5, '5× 뽑기', tk >= 5, GACHA_ICO_T\); buy\(b10, '10× 뽑기', tk >= 10, GACHA_ICO_T\); buy\(gemB, '보석 1× \(30\)', S\.gems >= 30, GACHA_ICO_G\);/.test(meta));
ok('스킵 표시 토글 g-show = G96.busy', /sk\.classList\.toggle\('g-show', !!G96\.busy\)/.test(meta));
ok('그리드 전환 = 결과 존재 && (첫 카드 열림 || busy 아님)', /gm\.classList\.toggle\('v97-grid-on', G96\.results\.length > 0 && \(G96\.revealed > 0 \|\| !G96\.busy\)\)/.test(meta));
ok('openGacha 마다 새 상자 무대 초기화', /clearInterval\(G96\.timer\); G96\.results = \[\]; G96\.revealed = 0; G96\.busy = false; G96\.skipped = false; G96\.beam = null; G96\._shaking = false;/.test(meta));
ok('미리보기 3칸 = 황금 사탕(치비 gold_candy) · 황금 변종(lion) · 무지개 변종(tiger)', /assets\/icons\/chibi\/128\/gold_candy\.png\?v=\d+', tierKo: '전설', name: '황금 사탕'/.test(meta) && /port\('lion'\)[\s\S]{0,80}name: '황금 변종'/.test(meta) && /port\('tiger'\)[\s\S]{0,80}name: '무지개 변종'/.test(meta));
ok('빈 안내 문구(gacha-empty) 렌더 제거', meta.indexOf('class="gacha-empty"') < 0);
ok('결과 카드 등급 뱃지 = 한글(rateDef.ko) · 영문 toUpperCase 제거', meta.indexOf('rateDef.ko || r.tier') > 0 && meta.indexOf("r.tier.toUpperCase()") < 0);
ok('결과 카드 일반 보상 = 치비 아이콘(coin · snack · evo_candy · gold_candy · dish)', /itemIco = r\.kind === 'dish' \?/.test(meta) && /coin: 'coin', snack: 'snack', treat: 'evo_candy', evoGold: 'gold_candy'/.test(meta));
ok('UI.openGacha → V96.openGacha 단일 경로', /window\.V96 && typeof V96\.openGacha === 'function'/.test(v92));
ok('확률표(t-* 6종) · v96-grates 유지', meta.indexOf("rates.innerHTML = '<b>투명 확률표</b>") > 0);

console.log('\n=== ④ 에셋 실재 (새 이미지 0 — 기존 치비/포트레이트만) ===');
['chest_treasure.png', 'gacha_ticket.png', 'gem.png', 'gold_candy.png', 'crown_rank.png', 'mythic_gem.png', 'coin.png', 'snack.png', 'evo_candy.png', 'burger_gold.png', 'spicy_grill.png', 'soup_bowl.png'].forEach(f => ok('assets/icons/chibi/128/' + f + ' 존재', fs.existsSync(path.join(ICO, f))));

console.log('\n=== 결과: PASS ' + PASS + ' · FAIL ' + FAIL + ' ===');
if (FAIL) { console.log(FAILS.join('\n')); process.exit(1); }
