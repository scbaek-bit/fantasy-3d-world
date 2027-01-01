/* 👑 팡팡 펫 월드 (PANGPANG PET WORLD) v143 → v145 — petland-v143-opening.js
   --------------------------------------------------------------------------
   v145 세계관 동기화: 오프닝 로고 = 왕관 엠블럼(D · 클린 엠블럼, #titleEmblem)이「팡!」에 팝 등장,
   그 아래 리본 「햇살 왕국 · 펫들의 놀이터」(.title-tagline)가 3.8초에 슬라이드 업.
   (기존 평면 글자 로고 .pp-logo 는 style-v144-title-hud.css 가 숨김 · 타임라인 상수 TL 은 그대로)
   ① 타이틀 오프닝 5.4초 모션 (§2)
      0.00–0.45 웜 화이트 페이드 → 0.45–2.20 카메라 팬(1.18→1.00 · 좌→우 8%)
      → 2.20–2.45 「팡!」 스쿼시 + 흰 플래시 + 진동 12ms → 2.45–3.70 로고 글자 바운스
      → 3.70–4.10 한글 서브 리본 슬라이드 업 → 4.10–4.40 하이라이트 스윕 →
      4.70–5.40 START 16px 상승 + 펄스(1.06↔1.0 · 1.1s) + 별가루 6개 → 5.4s 후 대기(펄스만)
      · 배경 = 기존 라이브 3D 광장(#scene) — 이미지 커버 없음
      · 스킵: 첫 탭/스와이프/Esc/건너뛰기 칩 → 300ms 크로스페이드
      · 세션당 1회(sessionStorage) · #titleReplay 「오프닝 다시 보기」 재생
      · 저사양·prefers-reduced-motion → 0.4초 페이드 + 정적 로고
      · 신규 오디오 0 (기존 GameAudio.startTitle / capturePop 재사용)
   ② 무접촉 파일 js/petland-v106-games.js 의 아쿠아 표시명만 런타임 패치
      (D.ARCADE_GAMES.aqua ko/en · V98.META.aqua · V98.CUSTOM_ROUTE.aqua · aquaHud 제목)
   v162 병렬 9 (#68665 · "오프닝 구리고 빛효과 구리고") — 오프닝·빛효과 시네마틱 리뉴얼:
      · 싸구려 흰 플래시·뿌연 흰 구름·하얀 검기 스윕·색종이 폭발 제거 → 딥틸/골드 시네마틱
      · 웜 화이트 페이드 → 딥틸(#0A3439) 페이드 인, 흰 플래시 → 골드 라디얼 블룸(약)
      · 구름 2장 → 또렷한 골드 빛줄기(blur 0) · 별 → 4각 골드 스파클 · 컨페티 → 골드 다이아 24
      · 전부 GPU transform/opacity 만 사용 · 풀블리드(scale ≥ 1.0) 규칙은 그대로 보존
   -------------------------------------------------------------------------- */
window.CPL = window.CPL || {};
(function(D){
'use strict';

/* ================================================================ 0) 런타임 브랜드 패치 (아쿠아 = 오션 먹방!) */
(function patchAquaBrand(){
  try {
    const fixPet = function(s){ return String(s == null ? '' : s).replace(/큐브\s?펫/g, '팡팡 펫'); };
    const def = D.ARCADE_GAMES && D.ARCADE_GAMES.aqua;
    if (def) {
      def.ko = '오션 먹방!'; def.en = 'OCEAN MUKBANG!';
      if (Array.isArray(def.pityRewards)) def.pityRewards.forEach(function(r){ if (r && typeof r.label === 'string') r.label = fixPet(r.label); });
      if (typeof def.desc === 'string') def.desc = fixPet(def.desc);
    }
    if (D.NEW_GAME_DEFS && D.NEW_GAME_DEFS.aqua) {
      D.NEW_GAME_DEFS.aqua.ko = '오션 먹방!'; D.NEW_GAME_DEFS.aqua.en = 'OCEAN MUKBANG!';
    }
    const V98 = D.V98;
    if (V98) {
      if (V98.META && V98.META.aqua) V98.META.aqua.short = '오션 먹방!';
      if (V98.CUSTOM_ROUTE && V98.CUSTOM_ROUTE.aqua) V98.CUSTOM_ROUTE.aqua.sub = '오션 먹방! · 30단계';
    }
  } catch (e) {}
  try {
    const V96 = D.V96;
    if (V96 && typeof V96.mkHud === 'function' && !V96._v143mkHud) {
      const orig = V96.mkHud;
      V96.mkHud = function(id){
        const a = Array.prototype.slice.call(arguments);
        if (a[0] === 'aquaHud' && a[1] === '펫 아쿠아 먹방') a[1] = '오션 먹방!';
        return orig.apply(this, a);
      };
      V96._v143mkHud = 1;
    }
  } catch (e) {}
})();

/* ================================================================ 1) 타이틀 오프닝 모션 */
const V143 = D.V143 = D.V143 || {};
const TL = {
  WASH_DUR: 450,
  PAN0: 450, IMPACT0: 2200, IMPACT1: 2450,
  LOGO0: 2450, STEP: 55, BOUNCE: 420,
  SUB0: 3820, SUB_DUR: 200,      /* 3.70s + 120ms 지연 (200ms) */
  SHINE0: 4120, SHINE_DUR: 240,
  START0: 4700, PULSE_AT: 5040,
  END: 5400
};
const SSR_KEY = 'pp-opening-seen-v143';
const ROT1 = [-4, 3, -2, 4, -3, 2, -4, 3];
const ROT2 = [3, -3, 2, 0, -3, 3, -2, 3, -3];
const STAR_POS = [[9, 20], [23, 9], [39, 16], [56, 7], [73, 15], [89, 10], [13, 36], [90, 34], [5, 54], [95, 52], [19, 64], [84, 66]];
/* v162(#68665): 알록달록 색종이 6색 → 앤티크 골드 4색(다이아 글린트)만 */
const CONF_COL = ['#FFE08A', '#F5D17A', '#FFEAB0', '#D9B45B'];
/* v162(#68665): 건너뛰기 ▶ 폰트 문자 → 균일 2.4px 스트로크 인라인 SVG 재생 아이콘 */
const SKIP_IC = '<svg class="v162-gl v162-gl-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5l10 6.5-10 6.5z"/></svg>';

let ovEl = null, chars = [], starEls = [], confEls = [], dustEls = [];
let playing = false, initDone = false, watchIv = null, timers = [], anims = [], lastMode = '';

function $(id){ return document.getElementById(id); }
function safeGet(){ try { return sessionStorage.getItem(SSR_KEY); } catch (e) { return null; } }
function safeSet(){ try { sessionStorage.setItem(SSR_KEY, '1'); } catch (e) {} }
function reduced(){ try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
function lowMode(){
  if (reduced()) return 'reduce';
  try { if (window.CPL_LOWSPEC && window.CPL_LOWSPEC.tier === 'low') return 'low'; } catch (e) {}
  try { if (D.W && (D.W.lowspec === true || (D.W.lowspec && D.W.lowspec.on))) return 'low'; } catch (e) {}
  try { if (D.game && D.game.settings && (D.game.settings.gfx === 'low' || D.game.settings.graphics === 'low')) return 'low'; } catch (e) {}
  try { if (document.documentElement && document.documentElement.getAttribute('data-cpl-lowspec') === 'low') return 'low'; } catch (e) {}
  return '';
}

function buildChars(lineEl, text, rots){
  const out = [];
  let i = 0;
  for (let k = 0; k < text.length; k++) {
    const c = text.charAt(k);
    if (c === ' ') {
      const sp = document.createElement('span'); sp.className = 'pp-sp'; sp.textContent = '\u00A0';
      lineEl.appendChild(sp); continue;
    }
    const rot = rots[i % rots.length];
    const ch = document.createElement('span'); ch.className = 'pp-ch'; ch.setAttribute('data-ch', c); ch.style.setProperty('--r', rot + 'deg');
    const rim = document.createElement('span'); rim.className = 'pp-rim'; rim.textContent = c; rim.setAttribute('aria-hidden', 'true');
    const wh = document.createElement('span'); wh.className = 'pp-wh'; wh.textContent = c; wh.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span'); fill.className = 'pp-fill'; fill.textContent = c; fill.setAttribute('aria-hidden', 'true');
    ch.appendChild(rim); ch.appendChild(wh); ch.appendChild(fill);
    lineEl.appendChild(ch);
    out.push({ el: ch, rot: rot, i: out.length });
    i++;
  }
  return out;
}

function buildOverlay(){
  if (ovEl && ovEl.isConnected) return ovEl;
  const ts = $('titleScr'); if (!ts) return null;
  let ov = $('openingScr');
  if (ov) { ovEl = ov; return ov; }
  ov = document.createElement('div');
  ov.id = 'openingScr';
  ov.className = 'pp-scr';
  ov.hidden = true;
  let stars = '', conf = '', dust = '';
  for (let i = 0; i < 12; i++) stars += '<i style="left:' + STAR_POS[i][0] + '%;top:' + STAR_POS[i][1] + '%"></i>';
  for (let i = 0; i < 24; i++) {
    const a = (i * 15 + ((i * 7) % 13) - 6) * Math.PI / 180;
    const d = 96 + ((i * 37) % 9) * 10;
    const r = ((i * 53) % 120) - 60;
    conf += '<i data-dx="' + (Math.cos(a) * d).toFixed(1) + '" data-dy="' + (Math.sin(a) * d * 0.86 + 26).toFixed(1) + '" data-rot="' + r + '" style="--pp-c:' + CONF_COL[i % CONF_COL.length] + '"></i>';
  }
  for (let i = 0; i < 6; i++) dust += '<i></i>';
  ov.innerHTML =
    '<div class="pp-fx" aria-hidden="true">' +
      '<i class="pp-wash"></i>' +
      '<i class="pp-cloud pp-cloud-a"></i><i class="pp-cloud pp-cloud-b"></i>' +
      '<div class="pp-stars">' + stars + '</div>' +
      '<i class="pp-sweep"></i>' +
      '<div class="pp-confetti">' + conf + '</div>' +
      '<i class="pp-flash"></i>' +
    '</div>' +
    '<div class="pp-logo" role="img" aria-label="PANGPANG PET WORLD — 팡팡 펫 월드">' +
      '<div class="pp-main" aria-hidden="true"><div class="pp-line pp-line1"></div><div class="pp-line pp-line2"></div><i class="pp-shine"></i></div>' +
      '<span class="pp-sub" aria-hidden="true">팡팡 펫 월드</span>' +
    '</div>' +
    '<div class="pp-stardust" aria-hidden="true">' + dust + '</div>' +
    '<button type="button" id="openingSkip" class="pp-skip" aria-label="오프닝 건너뛰기">건너뛰기 <span class="pp-skip-ic" aria-hidden="true">' + SKIP_IC + '</span></button>';
  ts.appendChild(ov);
  chars = buildChars(ov.querySelector('.pp-line1'), 'PANGPANG', ROT1)
          .concat(buildChars(ov.querySelector('.pp-line2'), 'PET WORLD', ROT2));
  starEls = Array.prototype.slice.call(ov.querySelectorAll('.pp-stars i'));
  confEls = Array.prototype.slice.call(ov.querySelectorAll('.pp-confetti i'));
  dustEls = Array.prototype.slice.call(ov.querySelectorAll('.pp-stardust i'));
  const sk = $('openingSkip');
  if (sk) sk.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); finish(); });
  ovEl = ov;
  return ov;
}

function anim(el, kf, opts){
  if (!el || typeof el.animate !== 'function') return null;
  try { const a = el.animate(kf, opts); anims.push(a); return a; } catch (e) { return null; }
}
function cancelAnims(){
  anims.forEach(function(a){ try { a.cancel(); } catch (e) {} });
  anims = [];
}
function clearTimers(){ timers.forEach(function(t){ clearTimeout(t); }); timers = []; }

function positionStardust(ov, btn){
  if (!ov || !btn) return;
  const o = ov.getBoundingClientRect(), b = btn.getBoundingClientRect();
  const fx = [[0.07, -26], [0.24, 20], [0.43, -32], [0.62, 22], [0.80, -22], [0.95, 15]];
  for (let i = 0; i < dustEls.length; i++) {
    const f = fx[i % fx.length];
    dustEls[i].style.left = (b.left - o.left + b.width * f[0]).toFixed(1) + 'px';
    dustEls[i].style.top = (b.top - o.top + b.height / 2 + f[1]).toFixed(1) + 'px';
  }
}

function runTimeline(ts, ov){
  const scene = $('scene'), btn = $('btnStart');
  /* 0.00–2.20 카메라 팬: 1.06×(−2%) → 1.20×(−7%) → 1.00×(0%) 좌→우 8%
     v160 병렬 3 (#44160): #scene(fixed 100vw×100dvh)의 transform 은 항상 캔버스가 뷰포트를
     덮어야 한다(가장자리 0px). scale 은 중심 기준이라 `scale(s) translateX(-p%)` 의 오른쪽 끝은
     W/2 + s·(W/2 − pW) — s·(0.5 − p) ≥ 0.5 여야 한다.
     · 기존 peak `scale(1.18) translateX(-8%)` → 1.18×0.42 = 0.4956 < 0.5 (오른쪽 1.2~1.6px 틈)
       → `scale(1.20) translateX(-7%)` → 1.20×0.43 = 0.516 ✓ (전 구간 ≥ 0.5088 ✓)
     · scale < 1 금지 — 캔버스가 줄면 사방에 웜크림(#F5EFE4) 테두리가 드러난다.
     · 「팡!」 스쿼시를 delay + fill:'both' 로 걸면 delay 구간(0~2.2s)에 0% 키프레임 scale(0.97)이
       먼저 적용돼 팬 애니메이션을 덮고, 오프닝 내내 캔버스가 97%(좌우 5.8px · 상하 12.7px)로
       축소된 채 고정됐다 → 실기기 44160 사방 연한 테두리의 원인. */
  if (scene) {
    anim(scene, [
      { transform: 'scale(1.06) translateX(-2%)', offset: 0 },
      { transform: 'scale(1.20) translateX(-7%)', offset: TL.PAN0 / TL.IMPACT0 },
      { transform: 'scale(1.00) translateX(0%)', offset: 1 }
    ], { duration: TL.IMPACT0, easing: 'cubic-bezier(.30,.45,.32,1)', fill: 'both' });
    /* 2.20–2.45 「팡!」 팝 — setTimeout 으로 임팩트 시점에 시작(뒤쪽 fill 0) · scale 은 1.0 이상만
       (v160 #44160: cubic-bezier(.2,1.4,.4,1) 의 꼬리 오버슈트가 1.0 밑으로 0.9977 까지 내려가
        캔버스 가장자리에 0.4~1.3px 틈을 만들었다 → 오버슈트 없는 easing 으로 교체) */
    timers.push(setTimeout(function(){
      if (!playing) return;
      anim(scene, [
        { transform: 'scale(1.0)', offset: 0 },
        { transform: 'scale(1.045)', offset: .55 },
        { transform: 'scale(1.0)', offset: 1 }
      ], { duration: TL.IMPACT1 - TL.IMPACT0, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }, TL.IMPACT0));
  }
  /* 0.00–0.45 딥틸 페이드 인 (v162 #68665: 웜 화이트 번쩍임 → 딥틸 #0A3439 → 투명) */
  anim(ov.querySelector('.pp-wash'), [{ opacity: 1 }, { opacity: 0 }], { duration: TL.WASH_DUR, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' });
  /* v162(#68665): 뿌연 흰 구름 2장 → 또렷한 골드 빛줄기 2줄기 (blur 0 · 느린 패럴랙스) */
  anim(ov.querySelector('.pp-cloud-a'), [
    { opacity: 0, transform: 'translateX(0) skewX(-14deg)' },
    { opacity: .9, transform: 'translateX(7vw) skewX(-14deg)', offset: .3 },
    { opacity: .55, transform: 'translateX(16vw) skewX(-14deg)', offset: .88 },
    { opacity: 0, transform: 'translateX(22vw) skewX(-14deg)' }
  ], { duration: 2200, delay: TL.PAN0, easing: 'cubic-bezier(.3,.3,.3,1)', fill: 'both' });
  anim(ov.querySelector('.pp-cloud-b'), [
    { opacity: 0, transform: 'translateX(0) skewX(-14deg)' },
    { opacity: .62, transform: 'translateX(9vw) skewX(-14deg)', offset: .36 },
    { opacity: .38, transform: 'translateX(19vw) skewX(-14deg)', offset: .88 },
    { opacity: 0, transform: 'translateX(26vw) skewX(-14deg)' }
  ], { duration: 2300, delay: TL.PAN0 + 120, easing: 'cubic-bezier(.3,.3,.3,1)', fill: 'both' });
  /* v162(#68665): 별 12개 — 노란 뭉개진 점 → 또렷한 4각 골드 스파클 트윙클 */
  starEls.forEach(function(el, i){
    anim(el, [
      { opacity: 0, transform: 'scale(.45) rotate(0deg)' },
      { opacity: .92, transform: 'scale(1) rotate(18deg)', offset: .24 },
      { opacity: .2, transform: 'scale(.68) rotate(36deg)', offset: .52 },
      { opacity: .8, transform: 'scale(.96) rotate(54deg)', offset: .78 },
      { opacity: 0, transform: 'scale(.5) rotate(72deg)' }
    ], { duration: 1900, delay: TL.PAN0 + (i % 6) * 100, easing: 'ease-in-out', fill: 'both' });
  });
  /* v162(#68665): 하얀 검기 아크 스윕(가산광·blur) → 가느다란 골드 광택 한 줄기 (screen/blur 0) */
  anim(ov.querySelector('.pp-sweep'), [
    { opacity: 0, transform: 'rotate(16deg) translateX(0)' },
    { opacity: .9, transform: 'rotate(16deg) translateX(26vw)', offset: .18 },
    { opacity: .85, transform: 'rotate(16deg) translateX(98vw)', offset: .8 },
    { opacity: 0, transform: 'rotate(16deg) translateX(132vw)' }
  ], { duration: 1650, delay: TL.PAN0, easing: 'cubic-bezier(.3,.45,.3,.95)', fill: 'both' });
  /* 2.20–2.45 「팡!」 — 흰 전화면 플래시(0.95) → 엠블럼 자리의 약한 골드 라디얼 블룸 */
  anim(ov.querySelector('.pp-flash'), [{ opacity: 0 }, { opacity: .9, offset: .14 }, { opacity: 0 }],
    { duration: 260, delay: TL.IMPACT0, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });

  /* 2.45–3.70 로고 글자별 바운스 (영문 메인: PANGPANG / PET WORLD) */
  chars.forEach(function(c, idx){
    const delay = TL.LOGO0 + idx * TL.STEP;
    anim(c.el, [
      { opacity: 0, transform: 'translateY(-64px) rotate(' + c.rot + 'deg) scale(.7)' },
      { opacity: 1, transform: 'translateY(14px) rotate(' + (c.rot * -0.5) + 'deg) scale(1.07)', offset: .46 },
      { opacity: 1, transform: 'translateY(0) rotate(0deg) scale(1)', offset: 1 }
    ], { duration: TL.BOUNCE, delay: delay, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' });
  });
  /* 뒤에서 방사형 컨페티 24개 */
  confEls.forEach(function(el, i){
    const dx = parseFloat(el.getAttribute('data-dx')) || 0, dy = parseFloat(el.getAttribute('data-dy')) || 0, rot = parseFloat(el.getAttribute('data-rot')) || 0;
    /* v162(#68665): 색종이 6색 → 앤티크 골드 다이아 글린트(같은 궤적 · 약간 짧고 차분하게) */
    anim(el, [
      { opacity: 0, transform: 'translate(0px, 0px) rotate(0deg) scale(.4)' },
      { opacity: 1, transform: 'translate(' + (dx * .5).toFixed(1) + 'px,' + (dy * .5).toFixed(1) + 'px) rotate(' + (rot * .5).toFixed(0) + 'deg) scale(1)', offset: .32 },
      { opacity: .9, transform: 'translate(' + (dx * .86).toFixed(1) + 'px,' + (dy * .86).toFixed(1) + 'px) rotate(' + rot.toFixed(0) + 'deg) scale(.94)', offset: .74 },
      { opacity: 0, transform: 'translate(' + (dx * .98).toFixed(1) + 'px,' + (dy + 34).toFixed(1) + 'px) rotate(' + (rot * 1.2).toFixed(0) + 'deg) scale(.82)' }
    ], { duration: 940, delay: TL.LOGO0 + (i % 4) * 18, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
  });

  /* 3.70–4.10 한글 서브 리본 슬라이드 업 */
  anim(ov.querySelector('.pp-sub'), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: TL.SUB_DUR, delay: TL.SUB0, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'both' });
  /* 4.10–4.40 로고 하이라이트 스윕 1회 */
  anim(ov.querySelector('.pp-shine'), [
    { opacity: 0, backgroundPosition: '130% 0' },
    { opacity: 1, backgroundPosition: '64% 0', offset: .25 },
    { opacity: 1, backgroundPosition: '-24% 0', offset: .78 },
    { opacity: 0, backgroundPosition: '-56% 0' }
  ], { duration: TL.SHINE_DUR, delay: TL.SHINE0, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'both' });

  /* 파티클 정지 (5.4s 대기 상태) — 스윕/컨페티/별/스파클은 여기서 끝난다 */
  /* 「팡!」 사운드 + 진동 */
  timers.push(setTimeout(function(){
    if (!playing) return;
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    try { const S = window.GameAudio; if (S && typeof S.capturePop === 'function') S.capturePop(); } catch (e) {}
  }, TL.IMPACT0));

  /* 4.70–5.40 START: 16px 상승 + 펄스 + 별가루 6개 */
  timers.push(setTimeout(function(){
    if (!playing || !btn) return;
    ts.classList.add('pp-start');
    anim(btn, [
      { opacity: 0, transform: 'translateY(16px) scale(1)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' }
    ], { duration: 320, easing: 'cubic-bezier(.2,1.35,.4,1)', fill: 'both' });
    positionStardust(ov, btn);
    dustEls.forEach(function(el, i){
      anim(el, [
        { opacity: 0, transform: 'scale(.3) rotate(0deg)' },
        { opacity: 1, transform: 'scale(1.12) rotate(45deg)', offset: .5 },
        { opacity: 0, transform: 'scale(.4) rotate(90deg)' }
      ], { duration: 620, delay: 40 + i * 70, easing: 'ease-out', fill: 'both' });
    });
  }, TL.START0));
  timers.push(setTimeout(function(){
    if (!playing || !btn) return;
    /* v151(#66767·#66770): pp-pulse 제거 — 타이틀 버튼 차분 고정 */
    btn.classList.remove('pp-pulse');
  }, TL.PULSE_AT));

  /* 5.40 종료 → 타이틀 완성 상태로 크로스페이드 (v162 #68665: 260ms 페이드 + 280ms 타이틀 인) */
  timers.push(setTimeout(function(){ if (playing) finish(); }, TL.END));
}

function startOpening(force){
  const ts = $('titleScr'); if (!ts) return false;
  if (playing) return false;
  if (D.Front && D.Front.state && D.Front.state !== 'title') return false;
  const ov = buildOverlay(); if (!ov) return false;
  clearTimers(); cancelAnims();
  const mode = force ? '' : lowMode();
  lastMode = mode || '';
  playing = true; initDone = true;
  ts.classList.remove('pp-brand-in');
  ts.classList.add('pp-on');
  ts.classList.toggle('pp-low', !!mode);
  ts.classList.remove('pp-start');
  ov.hidden = false;
  ov.classList.remove('pp-out');
  /* 오디오: 기존 타이틀 BGM 첫 0.5초 페이드 인 (제스처 전이면 조용히 무시됨 · 신규 음원 0) */
  if (!mode) { try { const S = window.GameAudio; if (S && typeof S.startTitle === 'function') S.startTitle(); } catch (e) {} }
  window.addEventListener('pointerdown', onAnyPointer, true);
  window.addEventListener('keydown', onAnyKey, true);
  watchIv = setInterval(function(){
    if (!playing) return;
    if (D.Front && D.Front.state && D.Front.state !== 'title') abortNow();
  }, 200);
  if (mode) {
    /* 저사양·모션 최소화: 0.4초 페이드 + 정적 로고 (바운스·팬 생략) */
    ts.classList.add('pp-start');
    timers.push(setTimeout(function(){ if (playing) finish(); }, 400));
    return true;
  }
  requestAnimationFrame(function(){ if (playing) requestAnimationFrame(function(){ if (playing) runTimeline(ts, ov); }); });
  return true;
}

function onAnyPointer(ev){
  if (!playing) return;
  if (ev.target && ev.target.closest && ev.target.closest('#openingSkip')) return;
  finish();
}
function onAnyKey(ev){
  if (!playing) return;
  if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); finish(); }
}
function stopWatchers(){
  window.removeEventListener('pointerdown', onAnyPointer, true);
  window.removeEventListener('keydown', onAnyKey, true);
  if (watchIv) { clearInterval(watchIv); watchIv = null; }
  clearTimers();
}
function pulseAfterIdle(){
  const btn = $('btnStart');
  /* v151(#66767·#66770): pp-pulse 제거 — 계속 커졌다 작아지던 타이틀 버튼 애니메이션 폐지 */
  if (btn) btn.classList.remove('pp-pulse');
}
function markIdle(){
  const rp = $('titleReplay'); if (rp) rp.hidden = false;
  pulseAfterIdle();
}
/* 타이틀 완성 상태로 300ms 크로스페이드 */
function finish(){
  if (!playing) return;
  playing = false;
  stopWatchers();
  const ts = $('titleScr'), ov = $('openingScr'), btn = $('btnStart');
  safeSet();
  ts.classList.remove('pp-on', 'pp-start', 'pp-low');
  ts.classList.add('pp-brand-in');
  /* v162(#68665): 오프닝 → 타이틀 전환 — 오버레이 페이드아웃(260ms)과 타이틀 인(280ms)을 같은 호흡으로 겹쳐 날카롭게 */
  setTimeout(function(){ ts.classList.remove('pp-brand-in'); }, 360);
  if (btn) btn.classList.remove('pp-pulse'); /* v151: pp-pulse 폐지 */
  if (ov) {
    ov.classList.add('pp-out');
    setTimeout(function(){
      if (playing) return;
      cancelAnims();
      ov.hidden = true; ov.classList.remove('pp-out');
    }, 260);
  }
}
/* 게임 시작 등으로 타이틀이 닫힐 때: 즉시 정리 (연출 없음) */
function abortNow(){
  if (!playing) return;
  playing = false;
  stopWatchers(); cancelAnims();
  const ts = $('titleScr'), ov = $('openingScr'), btn = $('btnStart');
  if (ts) ts.classList.remove('pp-on', 'pp-start', 'pp-low', 'pp-brand-in');
  if (btn) btn.classList.remove('pp-pulse');
  if (ov) { ov.hidden = true; ov.classList.remove('pp-out'); }
}

/* ================================================================ 2) 부트 연결 */
function onTitleReady(){
  const rp = $('titleReplay'); if (rp) rp.hidden = false;
  if (safeGet() === '1') { markIdle(); return; }
  timers.push(setTimeout(function(){ startOpening(false); }, 230));
}
function init(){
  if (initDone) return; initDone = true;
  buildOverlay();
  /* #titleReplay 「오프닝 다시 보기」 → 5.4초 오프닝 재생 (기존 cinematic 오프닝 대신) */
  const ts = $('titleScr');
  if (ts && !ts._v143Replay) {
    ts._v143Replay = 1;
    ts.addEventListener('click', function(ev){
      const t = ev.target && ev.target.closest ? ev.target.closest('#titleReplay') : null;
      if (!t) return;
      ev.preventDefault(); ev.stopPropagation();
      if (playing) return;
      const ov = buildOverlay(); if (ov) { ov.hidden = true; ov.classList.remove('pp-out'); }
      startOpening(true);
    }, true);
  }
  let tries = 0;
  const iv = setInterval(function(){
    tries++;
    const ready = !!(window.FANTASY && window.FANTASY.ready === true) || !!(D.app && D.app.ready);
    if (D.Front && D.Front.state === 'title' && ready) { clearInterval(iv); onTitleReady(); return; }
    if (tries > 2400) clearInterval(iv); /* ~4분 안전 상한 */
  }, 80);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

V143.opening = {
  VERSION: '143',
  TL: TL,
  play: function(){ return startOpening(true); },
  skip: function(){ finish(); return true; },
  abort: abortNow,
  get playing(){ return playing; },
  get mode(){ return lastMode; },
  lowMode: lowMode,
  seen: function(){ return safeGet() === '1'; }
};
})(window.CPL);
