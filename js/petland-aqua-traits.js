/* 🐾 큐브 펫 랜드 — v144 병렬 3: 『오션 먹방!』 물고기 고유 특성 · 성장 배지 · 미니 리더보드 · 치어 출발 (js/petland-aqua-traits.js)
   -----------------------------------------------------------------------------
   · petland-v106-games.js · index.html 무접촉: 아쿠아 전용 외부 모듈이 공개 API(CPL.V106.aquaVariants / aquaFishPick /
     aquaUi / aquaDebug / aquaRankSetOpen · CPL.W.aquaState)만으로 얹힌다. 로드는 js/petland-v108-aqua3d.js 끝의 부트스트랩이 맡는다.
   · [A] 물고기 고유 특성 51종 — 카드 1줄 특성 칩 + 실제 능력치 ±8~12% 반영
        dash(빠른 대시·속도 +10%) · growth(성장 +10%) · xp(XP +12%) · frenzy(광란 충전↑ +10%) ·
        hunter(속도·XP +8%) · feaster(성장·XP +8%)
        · 종 보너스(vv.species[id].bonus)에 특성 수치를 1회만 가산 → aqApplyEggStats·aqCollBonusTotals 가 그대로 읽는다.
        · frenzy 는 실제 FRENZY 게이지 충전: 실행 중 10Hz 폴링으로 기준 2.5/s × pct% 만큼 aquaDebug.addFz 로 보충
          (광란 중·종료 후 12초 잠금(fzCd>0)에는 작동하지 않는 실제 규칙 그대로).
   · [B] 물고기 선택 모달(#aquaFishPick) — 썸네일 100% 3D 물고기 렌더(webp) · 부제는 등급 1개(일반/희귀/영웅/전설) ·
        선택 카드 #0F766E 테두리 + ✓ 체크 · 시작하기! 버튼 고정 수납 · 카드 탭은 in-place 갱신(스크롤 점프 0).
   · [C] 몸집 단계 5구간 — 치어(<30) → 성장기(30) → 사냥꾼(60) → 포식자(100) → 바다의 왕(160) cm.
        전환 순간 짧은 축하 배지 "진화! 100cm 돌파" (#aqStageBadge) + 이름표 위 별/왕관 (#aqStageCrown).
        · 이름표는 v106(aqDrawLabels)이 그리던 그대로 — 밀착 간격 8px 불변. 이 모듈은 이름표를 다시 그리지 않는다.
   · [D] 아주 작은 치어 출발 — 시작 몸집 ×0.42(≈14~15cm) · 레벨이 오르면 ×0.42→1.0 로 쑥쑥 성장(30/60/100/160cm 단계) ·
        봇도 같은 배율로 공정하게 작은 치어 출발(레벨별 동일 스케일). (공개 API: aquaDebug.setPlayerSize / setRivalField)
   · [E] 인게임 HUD 보강(오버레이 #aqTraitsFx — 게이트 스코프 밖 body 직속):
        · 우상단 반투명 미니 리더보드 #aqRankMini 재스타일(기본 5행 + 내부 스크롤 10위 · 내 행 강조 · − 접기)
        · 상단 중앙 "먹이 폭주까지 남은 시간 00:47" 카운트다운(흰 외곽선 · FRENZY 게이지와 연동 추정)
        · 위험 감지: 나보다 큰 물고기 근접 시 화면 가장자리 붉은/주황 펄스 + 방향 `!` 화살표
        · 하단 슬림 바: 행운 100% · XP 배율 ×1.0 (본게임 물약 퀵바·#heroHud 는 아쿠아 중 100% 숨김)
        · 피격 팝 "…에게 삼켜졌다!" 가 직전 회피/XP 팝과 같은 Y 에 겹치지 않게 34px 아래로 분리(캔버스 텍스트 이동 훅)
   -----------------------------------------------------------------------------
   노출: CPL.AquaTraits = { TRAITS, STAGES, SPECIES_TRAIT, sizeScaleAt, enforceSize, frenzyCountdown, dangerInfo, arrowPos,
                           rankRowsHtml, thumbHtml3d, pickClick, selectInPlace, tick, poll, state, ... }               */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  if (D.AquaTraits && D.AquaTraits.__v144) return;

  var CSS_ID = 'aquaTraitsCss';
  var CSS_HREF = 'style-v144-aqua-traits.css?v=176';
  var CHIBI_BASE = 'assets/icons/chibi/128/';
  var FISH_BASE = 'assets/artpack/survival-aqua/';
  var BADGE_MS = 2200;
  var POLL_MS = 100;
  var FRENZY_BASE_PER_SEC = 2.5; /* 기준 초당 FRENZY 게이지 충전(평균 먹이 섭취 기준) — 특성 pct% 만큼 더 빨리 찬다 */
  var TAG_GAP_CSS = 8;           /* v106 aqDrawLabels 와 동일한 이름표-머리 꼭대기 밀착 간격(CSS px) — 변경 금지 */
  var SMALL_START_K = 0.42;      /* 치어 출발 배율 — 26×0.42×1.25 ≈ 13.6cm (+성장 특성 시 ≈15cm) */
  var SIZE_SCALE_PTS = [[1, 0.42], [5, 0.47], [9, 0.56], [14, 0.71], [19, 0.86], [22, 0.95], [26, 1.0]];
  var DANGER_RADIUS = 470;       /* 나보다 큰 물고기 위험 감지 반경(logical px) */
  var EATEN_POP_SHIFT = 34;      /* "…에게 삼켜졌다!" 팝 Y 분리(logical px) */
  var RIVAL_ART_SPECIES = { clown: 'clownfish', blue_tang: 'blue_tang', puffer: 'puffer', jelly: 'jelly', turtle: 'turtle', angler: 'angler', shark: 'shark', orca: 'orca' };
  var RANK_ROWS_VISIBLE = 5;
  /* v160(#44178): 크기 소수점 1자리 표시 — 순위표·1위 칩·진화 배지를 엔진(cm 소수점)과 같은 형식으로 */
  function fmtCm(cm) { var v = +cm; return (isFinite(v) ? Math.max(0, v) : 0).toFixed(1); }
  /* v168(69640): 무한 성장 크기 표기 — 엔진 formatAqSize 우선(13.7cm → 1.2m → 3.79k → 10.72M …) */
  function fmtSize(cm) { try { var r = api().aquaRel; if (r && typeof r.formatAqSize === 'function') return r.formatAqSize(cm); } catch (e) {} return fmtCm(cm) + 'cm'; }

  function api() { return D.V106 || {}; }
  function chibi(id) {
    try { if (D.CHIBI && typeof D.CHIBI.path === 'function') return D.CHIBI.path(id); } catch (e) {}
    return CHIBI_BASE + id + '.png';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function nowMs() { try { if (typeof performance !== 'undefined' && performance.now) return performance.now(); } catch (e) {} return Date.now(); }

  /* ================================================================ [A] 특성 6종 — 실제 작동 채널만 (모든 수치 8~12%) */
  var TRAITS = {
    dash:    { key: 'dash',    ko: '빠른 대시',   label: '빠른 대시 +10%',  pct: 10, mod: { speed: 10 },          col: '#0E7490', bg: '#E0F2FE', icon: 'armored_boots', desc: '이동·대시 최고 속도 +10%' },
    growth:  { key: 'growth',  ko: '쑥쑥 성장',   label: '성장 +10%',       pct: 10, mod: { growth: 10 },         col: '#15803D', bg: '#DCFCE7', icon: 'evo_candy',     desc: '몸집 성장 속도 +10%' },
    xp:      { key: 'xp',      ko: '골든 아가미', label: 'XP +12%',         pct: 12, mod: { xpMul: 12 },          col: '#B45309', bg: '#FEF3C7', icon: 'star_gold',     desc: '먹이 XP 획득 +12%' },
    frenzy:  { key: 'frenzy',  ko: '광란 본능',   label: '광란 충전↑ +10%', pct: 10, mod: { frenzy: 10 },         col: '#7C3AED', bg: '#EDE9FE', icon: 'sparkle_pop',   desc: 'FRENZY 게이지 충전 +10% 빠르게' },
    hunter:  { key: 'hunter',  ko: '사냥꾼',      label: '속도·XP +8%',     pct: 8,  mod: { speed: 8, xpMul: 8 },  col: '#0F766E', bg: '#CCFBF1', icon: 'target_aim',    desc: '속도 +8% · XP +8%' },
    feaster: { key: 'feaster', ko: '대식가',      label: '성장·XP +8%',     pct: 8,  mod: { growth: 8, xpMul: 8 }, col: '#BE123C', bg: '#FFE4E6', icon: 'snack',         desc: '성장 +8% · XP +8%' }
  };
  var TRAIT_KEYS = Object.keys(TRAITS);

  /* 51종 전원 배정 — 종의 기존 보너스·테마와 어울리는 특성 1종 */
  var SPECIES_TRAIT = {
    /* 일반 */
    clownfish: 'dash', tetra: 'xp', blue_tang: 'growth', yellow_tang: 'dash', cardinal_fish: 'dash', zebra_clown_fish: 'growth',
    tang: 'dash', goldfish: 'growth', red_snapper: 'dash', flatfish: 'growth', turbot: 'growth', fish_school: 'xp', fish_striped: 'hunter',
    /* 희귀 */
    puffer: 'feaster', butterfly: 'dash', cowfish: 'growth', jelly: 'xp', blue_goldfish: 'xp', moorish_idol: 'dash', royal_gramma: 'xp',
    mandarin_fish: 'hunter', blobfish: 'growth', flower_horn: 'growth', piranha: 'frenzy', betta: 'dash', fish_angel: 'xp', fish_puffer: 'growth', seahorse: 'xp',
    /* 영웅 */
    angler: 'frenzy', koi: 'dash', turtle: 'growth', parrot: 'feaster', lionfish: 'frenzy', black_lion_fish: 'xp', coral_grouper: 'growth', tuna: 'dash',
    sunfish: 'growth', armored_catfish: 'growth', octopus: 'feaster', reef_shark: 'frenzy', dolphin: 'hunter',
    /* 전설 */
    shark: 'hunter', humphead: 'growth', swordfish: 'dash', goblin_shark: 'frenzy', manta_ray: 'feaster', whale_shark: 'growth',
    orca: 'frenzy', hammerhead: 'hunter', giant_manta: 'feaster', giant_octopus: 'xp'
  };

  function speciesObj() {
    try { var vv = api().aquaVariants; return (vv && vv.species) || null; } catch (e) { return null; }
  }
  function parseKey(key) {
    try { var vv = api().aquaVariants; if (vv && typeof vv.parse === 'function') { var p = vv.parse(key); if (p) return p; } } catch (e) {}
    var s = String(key == null ? '' : key); var i = s.lastIndexOf('_');
    if (i > 0) return { fishId: s.slice(0, i), variant: s.slice(i + 1) };
    return s ? { fishId: s, variant: 'common' } : null;
  }
  function normKey(key) {
    try { var vv = api().aquaVariants; if (vv && typeof vv.norm === 'function') { var n = vv.norm(key); if (n) return n; } } catch (e) {}
    var p = parseKey(key); return p ? (p.fishId + '_' + p.variant) : null;
  }
  /* 알 수 없는 종(향후 추가)은 실제 종 보너스의 최댓값 채널로 자동 파생 */
  function deriveTrait(fishId) {
    var sp = speciesObj(); var s = sp && sp[fishId];
    if (s && s.__v144trait && TRAITS[s.__v144trait.key]) return TRAITS[s.__v144trait.key];
    var b = (s && s.bonus) || {};
    if ((b.growth || 0) > 0 && (b.growth || 0) >= (b.speed || 0) && (b.growth || 0) >= (b.xpMul || 0)) return TRAITS.growth;
    if ((b.speed || 0) > 0 && (b.speed || 0) >= (b.xpMul || 0)) return TRAITS.dash;
    if ((b.xpMul || 0) > 0) return TRAITS.xp;
    return TRAITS.dash;
  }
  function traitOf(fishId) {
    var id = String(fishId == null ? '' : fishId);
    if (SPECIES_TRAIT[id] && TRAITS[SPECIES_TRAIT[id]]) return TRAITS[SPECIES_TRAIT[id]];
    return deriveTrait(id);
  }
  function traitKeyOf(fishId) { return traitOf(fishId).key; }
  function traitForKey(key) { var p = parseKey(key); return p ? traitOf(p.fishId) : TRAITS.dash; }
  function modOf(fishId) {
    var tr = traitOf(fishId); var out = {};
    Object.keys(tr.mod).forEach(function (k) { out[k] = tr.mod[k]; });
    return out;
  }

  var _applied = false;
  function applyOne(s, id) {
    if (!s || s.__v144trait) return false;
    var tr = traitOf(id);
    s.bonus = s.bonus || {};
    Object.keys(tr.mod).forEach(function (ch) {
      if (ch === 'frenzy') return; /* 광란은 게이지 충전(런타임)으로 작동 — 능력치 표에 넣지 않는다 */
      s.bonus[ch] = Math.round(((s.bonus[ch] || 0) + tr.mod[ch]) * 100) / 100;
    });
    s.__v144trait = { key: tr.key, label: tr.label, mod: modOf(id), pct: tr.pct };
    return true;
  }
  function applyTraits() {
    if (_applied) return false;
    var sp = speciesObj(); if (!sp) return false;
    Object.keys(sp).forEach(function (id) { applyOne(sp[id], id); });
    _applied = true;
    return true;
  }
  function applied() { return _applied; }

  /* ================================================================ [C] 몸집 단계 5구간 — cm 단일 기준 (치어 출발 ×0.42 성장 곡선과 함께 30/60/100/160) */
  var STAGES = [
    { idx: 0, key: 'fry',  ko: '치어',      minCm: 0,   icon: null,               col: '#0E7490', sub: '작은 치어 시절' },
    { idx: 1, key: 'grow', ko: '성장기',    minCm: 30,  icon: 'star_gold',        col: '#0F766E', sub: '성장기 진입!' },
    { idx: 2, key: 'hunt', ko: '사냥꾼',    minCm: 60,  icon: 'crown_rank',       col: '#1E78B8', sub: '사냥꾼 진입!' },
    { idx: 3, key: 'pred', ko: '포식자',    minCm: 100, icon: 'royal_crown_helm', col: '#B45309', sub: '포식자 진입!' },
    { idx: 4, key: 'king', ko: '바다의 왕', minCm: 160, icon: 'royal_crown_helm', col: '#7C3AED', sub: '바다의 왕 등극!' }
  ];
  function stageIndex(cm) {
    var c = +cm || 0; var i = 0;
    for (var k = 0; k < STAGES.length; k++) if (c >= STAGES[k].minCm) i = k;
    return i;
  }
  function stageOf(cm) { return STAGES[stageIndex(cm)]; }
  function badgeOf(idx) {
    var s = STAGES[idx]; if (!s || idx <= 0) return null;
    return { text: '진화! ' + s.minCm + 'cm 돌파', sub: s.sub, stage: s.key, ko: s.ko, minCm: s.minCm };
  }
  /* v106 aqDrawLabels 의 '나' 이름표 폰트·높이 공식과 1:1 (zE = zoomEff) */
  function labelFont(zoomEff) {
    var zE = clamp(+zoomEff || 1, 0.12, 1);
    var fs = clamp(12.5 * (0.72 + 0.28 * zE), 10.5, 12.5);
    var ph = clamp(fs * 1.76, 18.5, 22);
    return { fs: fs, ph: ph, zE: zE };
  }
  /* 이름표 위 왕관/별 배치 단일 계산: 이름표 아래끝-머리 간격 8px 불변, 왕관 아래끝은 이름표 위 1px */
  function crownGeometry(anchorTopYcss, zoomEff, kCssPerLog) {
    var k = +kCssPerLog > 0 ? +kCssPerLog : 1;
    var ph = labelFont(zoomEff).ph;
    var tagTop = (+anchorTopYcss || 0) - TAG_GAP_CSS - ph * k;
    return { tagTop: tagTop, crownBottom: tagTop - 1, gapPx: TAG_GAP_CSS, ph: ph, k: k };
  }

  /* ================================================================ [D] 치어 출발 — 시작 ×0.42 · 레벨별 0.42→1.0 쑥쑥 성장 */
  function sizeScaleAt(lv) {
    var l = Math.max(1, +lv || 1); var pts = SIZE_SCALE_PTS;
    if (l <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (l <= pts[i][0]) {
        var a = pts[i - 1], b = pts[i]; var u = (l - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * u;
      }
    }
    return pts[pts.length - 1][1];
  }
  function botStartK(i) { return 0.96 + ((i * 37) % 9) * 0.01; } /* v106 aqSpawnRival 의 startK 와 동일 */

  /* ================================================================ [B] 물고기 선택 모달 — 3D 썸네일 · 등급 1줄 · 특성 칩 · 선택 강조 · 시작 버튼 고정 */
  function spImgOf(spId) {
    var sp = speciesObj(); var s = sp && sp[spId];
    return (s && s.img) || 'fish-clownfish';
  }
  function fish3dSrc(spId) { return FISH_BASE + spImgOf(spId) + '.webp?v=176'; }
  /* 3D 물고기 렌더 썸네일 — v106 thumbHtml 은 일부 종을 2D 치비로 덮으므로 카드에서는 전부 webp 렌더로 통일 */
  function thumbHtml3d(spId, variant) {
    var vv = api().aquaVariants || {}; var sp = (vv.species || {})[spId] || {}; var defs = vv.defs || {}; var vd = defs[variant] || defs.common || {};
    var fx = []; if (sp.fx) fx.push(sp.fx); if (vd.thumbFx) fx.push(vd.thumbFx);
    var st = []; if (fx.length) st.push('filter:' + fx.join(' '));
    return '<img class="aq-th3d" src="' + esc(FISH_BASE + (sp.img || 'fish-clownfish') + '.webp?v=176') + '" alt="" draggable="false"' + (st.length ? ' style="' + st.join(';') + '"' : '') + '>';
  }
  function pickHtml(sel) {
    var V = api(); var vv = V.aquaVariants, pk = V.aquaFishPick, vu = V.aquaUi;
    if (!vv || !pk || typeof vv.parse !== 'function' || typeof vv.norm !== 'function' || !vv.species) return '';
    var own = (typeof pk.owned === 'function' ? pk.owned() : null) || ['clownfish_common'];
    var eq = vv.norm(sel);
    if (!eq) { try { eq = vv.norm(D.game && D.game.arcade && D.game.arcade.aquaSkin); } catch (e) {} }
    if (!eq) eq = 'clownfish_common';
    var total = vv.total || 204;
    var defs = vv.defs || {}; var grades = vv.grades || {};
    var cards = '';
    for (var i = 0; i < own.length; i++) {
      var k = own[i]; var p = vv.parse(k); if (!p) continue;
      var vd = defs[p.variant] || defs.common || { ko: '', prefix: '', col: '#5C6B68' };
      var sp = vv.species[p.fishId]; if (!sp) continue;
      var on = (k === eq);
      var gd = grades[sp.grade] || {};
      var gr = gd.ko || '';
      var gcol = gd.col || '#5C6B68';
      var tr = traitOf(p.fishId);
      var b = (typeof vv.bonus === 'function') ? vv.bonus(k) : (sp.bonus || {});
      var statLine = (vu && typeof vu.bonusStatLine === 'function') ? vu.bonusStatLine(b)
        : ('속도 +' + (b.speed || 0) + '% · XP +' + (b.xpMul || 0) + '% · 성장 +' + (b.growth || 0) + '%');
      var ringStyle = (p.variant !== 'common' && vd.ring) ? ' style="box-shadow:inset 0 0 0 2px ' + esc(vd.ring) + '"' : '';
      var thumb = thumbHtml3d(p.fishId, p.variant);
      cards += '<button type="button" class="aqpk-card' + (on ? ' on' : '') + '" data-aqpk="' + esc(k) + '" data-v144="1" data-trait="' + tr.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="aqpk-top">' +
          '<span class="aqpk-th"' + ringStyle + '>' + thumb + '</span>' +
          '<span class="aqpk-tx"><b>' + esc((vd.prefix || '') + sp.ko) + '</b>' +
            '<small style="color:' + esc(gcol) + '">' + esc(gr || vd.ko || '') + '</small></span>' +
          (on ? '<i class="aqpk-ck" aria-hidden="true">✓</i>' : '') +
        '</span>' +
        '<span class="aqpk-tr" style="color:' + tr.col + ';background:' + tr.bg + '"><img class="aqpk-tr-ic" src="' + esc(chibi(tr.icon)) + '" alt="" draggable="false"><span>' + esc(tr.label) + '</span></span>' +
        '<em class="aqpk-stat">' + esc(statLine) + '</em>' +
        '</button>';
    }
    var goKo = (typeof vv.label === 'function' ? vv.label(eq) : '흰동가리');
    /* v150(#66451 · 44075): "처음 선택에 왜 한마리만 선택돼 내가 가지고 있는거 선택 가능해야지" —
       보유 물고기는 전부 탭 선택 가능(위 cards)하고, 미보유 물고기는 카드 아래쪽에 잠금(흐림 · 🔒 알까기/도감 해금)으로 보여
       왜 적은지 · 어떻게 더 얻는지 바로 알 수 있게 한다. (v144 테스트의 보유 카드 수 계약을 깨지 않도록 잠금 카드는 별도 클래스) */
    var ownedSet = {}; for (var oi = 0; oi < own.length; oi++) ownedSet[own[oi]] = 1;
    var lockedCards = '', lockedN = 0;
    var spKeys = Object.keys(vv.species || {});
    for (var li = 0; li < spKeys.length && lockedN < 6; li++) {
      var lk = spKeys[li] + '_common'; if (ownedSet[lk]) continue;
      var lsp = vv.species[spKeys[li]]; if (!lsp) continue;
      var lgr = (grades[lsp.grade] || {}).ko || '알까기';
      lockedCards += '<button type="button" class="aqpk-card locked" data-aqpk-lock="' + esc(lk) + '" disabled aria-disabled="true">' +
        '<span class="aqpk-top">' +
          '<span class="aqpk-lth"><img class="aqpk-limg" src="' + esc(fish3dSrc(spKeys[li])) + '" alt="" draggable="false"></span>' +
          '<span class="aqpk-tx"><b>' + esc(lsp.ko) + '</b><span class="aqpk-ld">🔒 알까기/도감 해금</span></span>' +
        '</span></button>';
      lockedN++;
    }
    var lockedBlock = lockedCards ? ('<div class="aqpk-lockh">🔒 아직 없는 물고기 — 알 까기 · 도감에서 해금 (' + own.length + '/' + total + ' 보유)</div>' + lockedCards) : '';
    return '<div class="aqpk-card-w aqpk-v144" role="dialog" aria-label="출전 물고기 선택">' +
      '<div class="aqpk-head"><b>어떤 물고기로 출발할까요?</b><span>내 물고기 ' + own.length + '/' + total + '</span></div>' +
      '<p class="aqpk-tip">탭해서 고르고 출발! — 고른 물고기만의 <b>고유 특성</b>이 적용되고, 아주 작은 <b>치어</b>로 시작해 쑥쑥 자라요. 보유 물고기는 모두 선택할 수 있고, <b>🔒 잠긴 물고기</b>는 알 까기·도감으로 해금해요.</p>' +
      '<div class="aqpk-grid" id="aqpkGrid">' + cards + lockedBlock + '</div>' +
      '<button type="button" class="aqpk-go" id="aqpkGo">시작하기! · ' + esc(goKo) + '</button>' +
      '</div>';
  }

  var pickScroll = 0, pickSel = null, oPickChoose = null;
  function isEnhanced(ov) {
    try { if (ov && typeof ov.querySelector === 'function') { var q = ov.querySelector('.aqpk-card[data-v144]'); if (q) return true; } } catch (e) {}
    return String(ov && ov.innerHTML || '').indexOf('data-v144') >= 0;
  }
  /* 카드 탭 → 목록 DOM 을 갈아끼우지 않고 in-place: .on · aria-pressed · ✓ 체크 · 시작 버튼 문구만 바꾼다 (스크롤 유지) */
  function selectInPlace(key, ov) {
    var nk = normKey(key); if (!nk) return false;
    if (nk === pickSel) return false;
    pickSel = nk;
    try {
      if (!ov || typeof ov.querySelectorAll !== 'function') return true;
      var vv = api().aquaVariants || {};
      var cards = ov.querySelectorAll('.aqpk-card');
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i]; if (!c || typeof c.getAttribute !== 'function') continue;
        var on = (c.getAttribute('data-aqpk') === nk);
        try { if (c.classList && c.classList.toggle) c.classList.toggle('on', on); } catch (e) {}
        try { c.setAttribute('aria-pressed', on ? 'true' : 'false'); } catch (e) {}
        var ck = null; try { ck = (typeof c.querySelector === 'function') ? c.querySelector('.aqpk-ck') : null; } catch (e) {}
        if (on) {
          if (!ck) {
            try {
              var top = c.querySelector('.aqpk-top'); var el = document.createElement('i');
              el.className = 'aqpk-ck'; el.setAttribute('aria-hidden', 'true'); el.textContent = '✓';
              if (top && top.appendChild) top.appendChild(el);
            } catch (e) {}
          }
        } else if (ck) {
          try { if (ck.parentNode && ck.parentNode.removeChild) ck.parentNode.removeChild(ck); else if (ck.remove) ck.remove(); } catch (e) {}
        }
      }
      var go = null; try { go = ov.querySelector('#aqpkGo'); } catch (e) {}
      if (go) { var lbl = ''; try { lbl = (typeof vv.label === 'function') ? vv.label(nk) : ''; } catch (e) {} go.textContent = '시작하기! · ' + (lbl || ''); }
    } catch (e) {}
    return true;
  }
  function pickGo(ov) {
    var pk = api().aquaFishPick; if (!pk) return false;
    var sel = pickSel;
    if (!sel) { try { var st = pk.state(); sel = st && st.sel; } catch (e) {} }
    try { if (sel && typeof oPickChoose === 'function') oPickChoose(sel); } catch (e) {}
    try { return pk.start(); } catch (e) { return false; }
  }
  /* 캡처 단계 클릭 처리 — 카드/시작 버튼은 우리가 전담(in-place), 내부 버블 리스너(전체 재렌더)는 막는다 */
  function handlePickClick(ev, ov) {
    if (!ev) return false;
    var t = ev.target; if (!t || typeof t.closest !== 'function') return false;
    if (t.closest('#aqpkGo')) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} return pickGo(ov) !== false; }
    var c = t.closest('[data-aqpk]'); if (!c) return false;
    try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
    selectInPlace(c.getAttribute('data-aqpk'), ov);
    return true;
  }
  function enhancePickDom(ov, forceScroll) {
    if (!ov || !ov.innerHTML) return false;
    ensureFxDom(); ensureCss();
    if (isEnhanced(ov)) return false;
    var pk = api().aquaFishPick; var st = (pk && typeof pk.state === 'function') ? pk.state() : null;
    var html = pickHtml(pickSel || (st && st.sel) || null);
    if (!html) return false;
    var prev = 0;
    try { var g = (typeof ov.querySelector === 'function') ? ov.querySelector('#aqpkGrid') : null; if (g) prev = g.scrollTop || 0; } catch (e) {}
    ov.innerHTML = html;
    var keep = (forceScroll != null) ? (forceScroll || 0) : (prev || pickScroll || 0);
    pickScroll = keep;
    try { var g2 = (typeof ov.querySelector === 'function') ? ov.querySelector('#aqpkGrid') : null; if (g2 && keep) g2.scrollTop = keep; } catch (e) {}
    return true;
  }
  var _mo = null, _moOv = null;
  function observePick(ov) {
    if (!ov || ov._v144obs) return;
    ov._v144obs = true;
    try {
      ov.addEventListener('scroll', function (ev) {
        try { if (ev && ev.target && ev.target.id === 'aqpkGrid') pickScroll = ev.target.scrollTop || 0; } catch (e) {}
      }, true);
    } catch (e) {}
    try {
      ov.addEventListener('click', function (ev) {
        try { var g = (typeof ov.querySelector === 'function') ? ov.querySelector('#aqpkGrid') : null; if (g) pickScroll = g.scrollTop || 0; } catch (e) {}
        try { handlePickClick(ev, ov); } catch (e) {}
      }, true);
    } catch (e) {}
    try {
      if (typeof MutationObserver === 'function') {
        if (_mo) { try { _mo.disconnect(); } catch (e) {} }
        _mo = new MutationObserver(function () {
          try {
            var o = document.getElementById('aquaFishPick');
            if (o && o.classList && o.classList.contains('open')) enhancePickDom(o);
          } catch (e) {}
        });
        _mo.observe(ov, { childList: true });
        _moOv = ov;
      }
    } catch (e) {}
  }
  function enhanceOpen() {
    var ov = null;
    try { ov = document.getElementById('aquaFishPick'); } catch (e) {}
    if (!ov || !ov.classList || !ov.classList.contains('open')) return false;
    if (!ov._v144obs) { pickScroll = 0; pickSel = null; } /* 새로 열린 선택창 — 이전 세션 값 초기화 */
    if (!pickSel) {
      try { var st = api().aquaFishPick && typeof api().aquaFishPick.state === 'function' ? api().aquaFishPick.state() : null; if (st && st.sel) pickSel = normKey(st.sel); } catch (e) {}
    }
    observePick(ov);
    return enhancePickDom(ov);
  }

  /* ================================================================ 오버레이 DOM — 배지 · 왕관 · 카운트다운 · 위험 경고 · 슬림 바 */
  var FX = { root: null, crown: null, badge: null, badgeTimer: 0, badgeInfo: null, crownKey: null, crownIcon: null, crownShown: false,
             frenzyCd: null, pulse: null, arrows: [], luckVal: null, xpMulVal: null, xpFill: null, slimBar: null, fcText: '', luckText: '', xpText: '', arrowOn: [false, false] };

  function ensureCss() {
    try {
      if (typeof document === 'undefined' || !document || !document.getElementById) return false;
      if (document.getElementById(CSS_ID)) return true;
      if (typeof document.querySelector === 'function' && document.querySelector('link[data-aqua-traits]')) return true;
      var host = document.head || document.documentElement || document.body; if (!host || !host.appendChild || !document.createElement) return false;
      var lk = document.createElement('link'); lk.id = CSS_ID; lk.rel = 'stylesheet'; lk.href = CSS_HREF;
      host.appendChild(lk); return true;
    } catch (e) { return false; }
  }
  function mkEl(tag, id, cls, parent) {
    try {
      var el = document.getElementById(id);
      if (!el) {
        el = document.createElement(tag); el.id = id; if (cls) el.className = cls;
        if (parent && parent.appendChild) parent.appendChild(el);
      }
      return el;
    } catch (e) { return null; }
  }
  function ensureFxDom() {
    try {
      if (typeof document === 'undefined' || !document || !document.createElement) return null;
      if (FX.root && FX.root.parentNode && FX.crown && FX.badge && FX.frenzyCd && FX.pulse) return FX.root;
      if (!document.body || !document.body.appendChild) return null;
      var root = mkEl('div', 'aqTraitsFx', 'aqtfx', document.body);
      if (root && root.setAttribute) { try { root.setAttribute('aria-hidden', 'true'); } catch (e) {} }
      var crown = mkEl('img', 'aqStageCrown', 'aqsc', root);
      if (crown && crown.setAttribute) { crown.setAttribute('alt', ''); crown.setAttribute('draggable', 'false'); crown.style.display = 'none'; }
      var badge = mkEl('div', 'aqStageBadge', 'aqsb', root);
      if (badge && badge.setAttribute) { badge.setAttribute('role', 'status'); }
      var fc = mkEl('div', 'aqFrenzyCd', 'aqfc', root);
      if (fc && fc.setAttribute) fc.setAttribute('role', 'status');
      var pulse = mkEl('div', 'aqDangerPulse', 'aqdp', root);
      var arrows = [];
      for (var i = 0; i < 2; i++) {
        var ar = mkEl('div', 'aqDangerArrow' + (i + 1), 'aqda', root);
        if (ar && !ar._v144built) {
          ar._v144built = true;
          try { ar.innerHTML = '<i class="aqda-tri"></i><b>!</b>'; } catch (e) {}
        }
        arrows.push(ar);
      }
      var bar = mkEl('div', 'aqSlimBar', 'aqsl', root);
      if (bar && !bar._v144built) {
        bar._v144built = true;
        try {
          bar.innerHTML = '<div class="aqsl-row"><span>행운</span><b id="aqLuckVal">100%</b></div>' +
            '<i class="aqsl-track"><b id="aqXpFill"></b></i>' +
            '<div class="aqsl-row"><span>XP 배율</span><b id="aqXpMulVal">×1.0</b></div>';
        } catch (e) {}
      }
      /* v148(#65804): 순위 접힘 상태 1위 1줄 슬림 칩 — 탭하면 전체 보드 복귀 */
      var rchip = mkEl('button', 'aqRankChip', 'aqrc-pill', root);
      if (rchip && rchip.setAttribute) {
        try { rchip.setAttribute('type', 'button'); rchip.setAttribute('aria-label', '실시간 순위 펼치기'); } catch (e0) {}
      }
      if (rchip && !rchip._v148bind) {
        rchip._v148bind = true;
        try {
          rchip.addEventListener('click', function (ev) {
            try { ev.stopPropagation(); ev.preventDefault(); } catch (e1) {}
            try { var rt = runtime(); if (rt && typeof rt.rankOpen === 'function') rt.rankOpen(true); } catch (e2) {}
          });
        } catch (e3) {}
      }
      FX.root = root; FX.crown = crown; FX.badge = badge; FX.frenzyCd = fc; FX.pulse = pulse; FX.arrows = arrows; FX.slimBar = bar; FX.rankChip = rchip;
      FX.luckVal = (bar && bar.querySelector) ? bar.querySelector('#aqLuckVal') : null;
      FX.xpMulVal = (bar && bar.querySelector) ? bar.querySelector('#aqXpMulVal') : null;
      FX.xpFill = (bar && bar.querySelector) ? bar.querySelector('#aqXpFill') : null;
    } catch (e) {}
    return FX.root;
  }
  function showBadge(idx) {
    var b = badgeOf(idx); if (!b) return null;
    ensureFxDom(); if (!FX.badge) return b;
    var s = STAGES[idx];
    FX.badge.className = 'aqsb show s' + idx + ' ' + b.stage;
    FX.badge.innerHTML = '<img class="aqsb-ic" src="' + esc(chibi(s.icon)) + '" alt="" draggable="false">' +
      '<span class="aqsb-tx"><b>' + esc(b.text) + '</b><small>' + esc(b.sub) + '</small></span>';
    try { FX.badge.setAttribute('data-stage', b.stage); FX.badge.setAttribute('data-text', b.text); } catch (e) {}
    FX.badgeInfo = { text: b.text, sub: b.sub, stage: b.stage, ko: b.ko, minCm: b.minCm, at: Date.now(), visible: true };
    try { if (FX.badgeTimer) clearTimeout(FX.badgeTimer); } catch (e) {}
    try {
      FX.badgeTimer = setTimeout(function () {
        if (FX.badgeInfo) FX.badgeInfo.visible = false;
        try { if (FX.badge) FX.badge.className = 'aqsb'; } catch (e) {}
        FX.badgeTimer = 0;
      }, BADGE_MS);
    } catch (e) { FX.badgeTimer = 0; }
    return FX.badgeInfo;
  }
  function setCrown(idx) {
    ensureFxDom(); if (!FX.crown) return;
    var s = STAGES[idx];
    if (!s || idx <= 0 || !s.icon) {
      FX.crownShown = false; FX.crownKey = null; FX.crownIcon = null;
      try { FX.crown.className = 'aqsc'; FX.crown.style.display = 'none'; } catch (e) {}
      return;
    }
    FX.crownShown = true;
    var ck = idx + ':' + s.icon;
    if (FX.crownKey !== ck) {
      FX.crownKey = ck; FX.crownIcon = s.icon;
      try {
        FX.crown.src = chibi(s.icon);
        FX.crown.className = 'aqsc s' + idx + ' ' + s.key;
        FX.crown.style.display = 'block';
      } catch (e) {}
    } else {
      try { FX.crown.style.display = 'block'; } catch (e) {}
    }
  }

  /* ================================================================ 상태 추적 · 치어 크기 · 왕관 추적 */
  var RUN = {
    running: false, key: null, prevCm: 0, stageIdx: 0, lastT: 0,
    frenzyAcc: 0, frenzyAdded: 0, pollTag: null, zoomEff: 1,
    corr: { dx: 0, dy: 0 }, pollN: 0, rankChipHtml: '',
    st: null, botEff: {}, botName: {}, sizeApplied: null, vkEst: null,
    fzMem: { prevGauge: null, rate: null }, fc: null, danger: null
  };
  var _cv2d = null;
  function canvas2d() {
    try {
      if (_cv2d && _cv2d.isConnected) return _cv2d;
      if (typeof document !== 'undefined' && document.querySelector) {
        _cv2d = document.querySelector('#aquaHud canvas.v96-cv') || document.querySelector('.v96-stage canvas.v96-cv');
      }
      return _cv2d;
    } catch (e) { return null; }
  }
  function canvasRect() {
    try { var c = canvas2d(); if (!c || !c.getBoundingClientRect) return null; var r = c.getBoundingClientRect(); return (r && r.width > 0 && r.height > 0) ? r : null; } catch (e) { return null; }
  }
  function anchorsNow() {
    try { var dbg = api().aquaDebug; return (dbg && typeof dbg.anchors === 'function') ? dbg.anchors() : null; } catch (e) { return null; }
  }
  function runtime() {
    var dbg = function () { return api().aquaDebug || null; };
    return {
      addFz: function (n) {
        try { var d = dbg(); if (d && typeof d.addFz === 'function') return d.addFz(n); } catch (e) {}
        return null;
      },
      rankOpen: function (open) {
        try { var d = dbg(); if (d && typeof d.rankOpen === 'function') return d.rankOpen(open !== false); } catch (e) {}
        return null;
      },
      setRivalField: function (i, k, v) {
        try { var d = dbg(); if (d && typeof d.setRivalField === 'function') return d.setRivalField(i, k, v); } catch (e) {}
        return null;
      },
      sizeFor: function (lv) {
        try { var d = dbg(); if (d && typeof d.sizeFor === 'function') return +d.sizeFor(lv) || 0; } catch (e) {}
        return 0;
      },
      setPlayerSize: function (size) {
        try { var d = dbg(); if (d && typeof d.setPlayerSize === 'function') return d.setPlayerSize(size); } catch (e) {}
        return null;
      },
      eatEff: function () {
        /* v160(#44180): 한입 즉시 성장 누적(eff)을 매 rAF 엔진에서 직접 읽는다 — 10Hz 폴링 값(st.eatEff)보다 최신 */
        try { var d = dbg(); if (d && typeof d.eatEff === 'function') return +d.eatEff() || 0; } catch (e) {}
        return null;
      },
      setDisplayEff: function (e) {
        try { var d = dbg(); if (d && typeof d.setDisplayEff === 'function') return d.setDisplayEff(e); } catch (e2) {}
        return null;
      }
    };
  }
  function tagBoxFromLabel(st) {
    var rc = canvasRect(); if (!rc) return null;
    var W = (st.layout && st.layout.w) || 1, H = (st.layout && st.layout.h) || 1;
    var labs = st.labels || []; var pl = null;
    for (var i = 0; i < labs.length; i++) { if (labs[i] && labs[i].player) { pl = labs[i]; break; } }
    if (!pl) return null;
    return {
      cx: rc.left + (pl.x / W) * rc.width,
      top: rc.top + ((pl.y - pl.h / 2) / H) * rc.height,
      w: (pl.w / W) * rc.width, h: (pl.h / H) * rc.height,
      k: rc.height / H
    };
  }

  /* ---- [E-1] 먹이 폭주 카운트다운 (FRENZY 게이지 연동 추정) ---- */
  function fmtMMSS(sec) {
    var t = Math.max(0, Math.floor((+sec || 0) + 1e-6));
    var m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function frenzyCountdown(st, dtSec, mem) {
    mem = mem || {};
    var fz = (st && st.frenzy) || {}; var gauge = +fz.gauge || 0; var active = !!fz.active; var cd = +fz.cd || 0;
    var dt = clamp(+dtSec || 0, 0, 1.5);
    /* v170(#70894): 광란 중엔 남은 광란 시간만 */
    if (active) {
      mem.rate = null; mem.est = null; mem.tgt = null; mem.prevGauge = 0; mem.wasActive = true;
      var sA = Math.max(0, +fz.remain || 0); if (!isFinite(sA) || sA < 0) sA = 0; if (sA > 5999) sA = 5999;
      return { sec: +sA.toFixed(1), mmss: fmtMMSS(sA), text: '먹이 폭주!! ' + fmtMMSS(sA), active: true, gauge: gauge, rate: FRENZY_BASE_PER_SEC };
    }
    /* 게이지가 새 사이클로 리셋(급락)되거나 광란에서 막 돌아오면 추정치를 새로 잡는다 */
    if (mem.wasActive || (mem.prevGauge != null && gauge < mem.prevGauge - 6)) { mem.est = null; mem.rate = null; mem.tgt = null; mem.prevGauge = null; }
    mem.wasActive = false;
    /* v170(#70894): 게이지 상승률은 천천히(EMA 0.93/0.07) — 순간 버스트로 추정 속도가 출렁여 시간이 00:20↔02:14 로 튀던 원인 제거 */
    if (mem.prevGauge != null && gauge >= mem.prevGauge - 0.01 && dt > 0) {
      var inst = clamp((gauge - mem.prevGauge) / dt, 0, 10);
      mem.rate = (mem.rate == null) ? inst : (mem.rate * 0.88 + inst * 0.12);
    }
    mem.prevGauge = gauge;
    var rate = (mem.rate != null && mem.rate > 0.5) ? clamp(mem.rate, 0.5, 8) : FRENZY_BASE_PER_SEC;
    var target = cd + Math.max(0, (100 - gauge) / rate);
    var sec;
    if (mem.est == null || !isFinite(target) || !isFinite(mem.est)) {
      sec = mem.est = target; mem.tgt = target;
    } else {
      var nat = mem.est - dt;                          /* 1초에 정확히 1초씩 자연 감소 */
      var pT = mem.tgt;
      if (nat > target) {
        /* 실제 남은 시간이 더 짧다(빠르게 차는 중) → 위로 튀기 없이 빠르게 따라 내려간다 */
        sec = Math.max(target, nat - (nat - target) * Math.min(1, dt * 8));
      } else if (pT != null && target <= pT + 0.25) {
        /* 추정 목표가 그대로거나 짧아지는 중 — 오직 1초에 1초씩 자연 감소(상승 0) */
        sec = nat;
      } else {
        /* 추정 목표가 실제로 길어졌다(먹이를 잠시 못 먹음) → 큰 폭 상승 금지. 1초당 최대 0.30초만 천천히 회복 */
        sec = nat + Math.min(target - nat, dt * 0.30);
      }
      if (sec < 0) sec = 0;
      mem.est = sec; mem.tgt = target;
    }
    if (!isFinite(sec) || sec < 0) sec = 0; if (sec > 5999) sec = 5999;
    var mmss = fmtMMSS(sec);
    return { sec: +sec.toFixed(1), mmss: mmss, text: '먹이 폭주까지 남은 시간 ' + mmss, active: false, gauge: gauge, rate: +rate.toFixed(2) };
  }

  /* ---- [E-2] 위험 감지 — 나보다 큰 물고기 근접 ---- */
  /* v147: 시야 안에 들어온 큰 천적(otherCm > ownerCm)은 거리와 무관하게 감지 — 줌아웃한 고레벨에서도
     경고 펄스·방향 화살표가 자연스럽게 켜진다. zoom.viewW/H 와 cam 이 없는 입력(테스트)은 기존 470px 반경만 쓴다 */
  function dangerInfo(st, radius) {
    var R = +radius > 0 ? +radius : DANGER_RADIUS;
    if (!st || st.active === false || st.over) return { threat: false, count: 0, nearest: null, list: [], radius: R, me: 0 };
    var me = +st.cm || 0; var px = (st.player && +st.player.x) || 0, py = (st.player && +st.player.y) || 0;
    var z = st.zoom || {}; var vw = +z.viewW || 0, vh = +z.viewH || 0;
    var cx = (st.cam && isFinite(+st.cam.x)) ? +st.cam.x : px, cy = (st.cam && isFinite(+st.cam.y)) ? +st.cam.y : py;
    var vs = st.rivals || []; var list = [];
    for (var i = 0; i < vs.length; i++) {
      var r = vs[i]; if (!r || !r.alive) continue;
      var rc = +r.cm || 0; if (!(rc > me)) continue;
      var dx = (+r.x || 0) - px, dy = (+r.y || 0) - py; var d = Math.sqrt(dx * dx + dy * dy);
      if (!(d > 0.5)) continue;
      var inView = (vw > 0 && vh > 0) ? (Math.abs((+r.x || 0) - cx) <= vw / 2 + 36 && Math.abs((+r.y || 0) - cy) <= vh / 2 + 36) : false;
      if (!(d <= R) && !inView) continue;
      list.push({ i: i, name: r.name || '', cm: rc, dist: +d.toFixed(1), rad: Math.atan2(dy, dx), deg: +(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1), intruder: !!r.intruder, inView: inView });
    }
    list.sort(function (a, b) { return a.dist - b.dist; });
    return { threat: list.length > 0, count: list.length, nearest: list[0] || null, list: list.slice(0, 2), radius: R, me: me };
  }
  function arrowPos(deg, vw, vh, margin) {
    var rad = (+deg || 0) * Math.PI / 180; var dx = Math.cos(rad), dy = Math.sin(rad);
    var m = margin == null ? 30 : margin; var cx = vw / 2, cy = vh / 2, hw = Math.max(10, vw / 2 - m), hh = Math.max(10, vh / 2 - m);
    var tx = Math.abs(dx) < 1e-6 ? 1e9 : hw / Math.abs(dx); var ty = Math.abs(dy) < 1e-6 ? 1e9 : hh / Math.abs(dy);
    var t = Math.min(tx, ty);
    return { x: Math.round(cx + dx * t), y: Math.round(cy + dy * t), deg: +(+deg || 0).toFixed(1) };
  }

  /* ---- [E-3] 미니 리더보드 행 HTML (물고기 3D 아이콘 + 닉네임 + cm) ---- */
  function rankRowsHtml(st) {
    var rows = (st && st.allRanks) || []; if (!rows.length) return '';
    var meKey = st.aquaSkin; var meP = parseKey(meKey); var meSp = (meP && meP.fishId) || 'clownfish';
    var artBy = {}; var rv = st.rivals || [];
    for (var i = 0; i < rv.length; i++) if (rv[i] && rv[i].name) artBy[rv[i].name] = rv[i].art;
    var out = '';
    for (var k = 0; k < rows.length; k++) {
      var e = rows[k]; if (!e) continue;
      var spId = e.isPlayer ? meSp : (RIVAL_ART_SPECIES[String(artBy[e.name] || '')] || 'clownfish');
      out += '<div class="aqrm-row' + (e.isPlayer ? ' me' : '') + '">' +
        '<b>' + (e.rank || (k + 1)) + '</b>' +
        '<img class="aqrm-ic" src="' + esc(fish3dSrc(spId)) + '" alt="" draggable="false">' +
        '<span>' + esc(e.name || '') + '</span>' +
        '<em>' + fmtSize(e.cm) + '</em></div>';
    }
    return out;
  }
  /* v148(#65804): 접힌 순위 칩 HTML — 1위 한 줄(순위 · 3D 물고기 아이콘 · 닉네임 · cm · 셰브론)
     v162(#68762·#68772): 기능성 폰트 꺾쇠/부등호 문자 금지 — 응답마다 다른 폰트 글리프 대신 깔끔한 인라인 벡터 <svg> 셰브론 */
  function rankChipHtml(st) {
    var rows = (st && st.allRanks) || []; var e = rows[0]; if (!e) return '';
    var meKey = st.aquaSkin; var meP = parseKey(meKey); var meSp = (meP && meP.fishId) || 'clownfish';
    var artBy = {}; var rv = st.rivals || [];
    for (var i = 0; i < rv.length; i++) if (rv[i] && rv[i].name) artBy[rv[i].name] = rv[i].art;
    var spId = e.isPlayer ? meSp : (RIVAL_ART_SPECIES[String(artBy[e.name] || '')] || 'clownfish');
    return '<b>1위</b>' +
      '<img class="aqrc-ic" src="' + esc(fish3dSrc(spId)) + '" alt="" draggable="false">' +
      '<span class="aqrc-nm">' + esc(e.name || '') + '</span>' +
      '<em>' + fmtSize(e.cm) + '</em>' +
      '<svg class="aqrc-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var _rankMo = null, _rankMoList = null;
  function decorateRankHead(el) {
    try {
      var xb = el.querySelector ? el.querySelector('#aqrmClose') : null;
      if (xb && xb.tagName === 'BUTTON') {
        var sp = document.createElement('span'); sp.id = 'aqrmClose'; sp.className = 'aqrm-x';
        sp.setAttribute('role', 'button'); sp.setAttribute('tabindex', '0'); sp.setAttribute('aria-label', '실시간 순위 접기'); sp.textContent = '−';
        var par = xb.parentNode;
        if (par && par.replaceChild) par.replaceChild(sp, xb); else { xb.innerHTML = '−'; xb.className = 'aqrm-x'; }
        sp.addEventListener('click', function (ev) {
          try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
          try { var dbg = api().aquaDebug; if (dbg && dbg.rankOpen) dbg.rankOpen(false); } catch (e) {}
        });
      }
    } catch (e) {}
  }
  /* v149: 로딩 커튼(#aquaCurtain) 중 선치환 — #aqRankMini 헤더 원본 HTML 의 <button id="aqrmClose" class="aqrm-x">✕</button>
     (18×18 · 브라우저 기본 padding 5)는 커튼이 걷힌 직후 첫 10Hz 폴링 전까지 노출되어 ✕→− 깜빡임과
     ui-box-gate(aqua dark) padding 5 위반을 만들었다. tick() 이 _loading 인 동안에도 이 멱등 함수로
     decorateRankHead() 를 먼저 적용해 두면 커튼이 걷히는 순간부터 이미 − 스팬이다. 이미 바뀌었으면 무동작. */
  function predecorateRankHead() {
    try {
      if (typeof document === 'undefined' || !document || !document.getElementById) return false;
      var el = document.getElementById('aqRankMini'); if (!el) return false;
      var xb = el.querySelector ? el.querySelector('#aqrmClose') : null;
      if (xb && xb.tagName === 'BUTTON') { decorateRankHead(el); return true; }
    } catch (e) {}
    return false;
  }
  function updateRankMini(st) {
    try {
      if (!st || st.active === false || st.over) return;
      if (typeof document === 'undefined' || !document || !document.getElementById) return;
      var el = document.getElementById('aqRankMini'); if (!el) return;
      decorateRankHead(el);
      /* v148(#65804): 접힘 상태에서 보일 1위 슬림 칩 내용·표시 갱신 (보드가 접혀도 칩은 계속 살아 있다) */
      try {
        var chip = FX.rankChip || document.getElementById('aqRankChip'); if (chip) {
          FX.rankChip = chip;
          var hc = rankChipHtml(st);
          if (hc && RUN.rankChipHtml !== hc) { RUN.rankChipHtml = hc; chip.innerHTML = hc; }
          if (chip.className !== 'aqrc-pill on') chip.className = 'aqrc-pill on';
        }
      } catch (eC) {}
      var list = null; try { list = el.querySelector ? el.querySelector('#aqrmList') : null; } catch (e) {}
      if (!list) return;
      var h = rankRowsHtml(st);
      if (h && list.innerHTML !== h) list.innerHTML = h;
      if (typeof MutationObserver === 'function' && _rankMoList !== list) {
        if (_rankMo) { try { _rankMo.disconnect(); } catch (e) {} }
        _rankMo = new MutationObserver(function () {
          try {
            var l2 = document.getElementById('aqrmList');
            if (l2 && RUN.st && RUN.running) { var h2 = rankRowsHtml(RUN.st); if (h2 && l2.innerHTML !== h2) l2.innerHTML = h2; }
          } catch (e) {}
        });
        _rankMo.observe(list, { childList: true });
        _rankMoList = list;
      }
    } catch (e) {}
  }

  /* ---- [E-4] HUD DOM 갱신 (카운트다운 · 슬림 바 · 위험 펄스/화살표) ---- */
  function fmtMul(x) { var v = Math.round((+x || 1) * 100) / 100; return (Math.abs(v - Math.round(v)) < 1e-9) ? v.toFixed(1) : String(v); }
  function setText(el, v, cacheKey) {
    try { if (!el) return; if (RUN[cacheKey] === v) return; RUN[cacheKey] = v; el.textContent = v; } catch (e) {}
  }
  function updateHudDom(st, dtS) {
    ensureFxDom();
    /* 먹이 폭주 카운트다운 */
    try {
      var c = frenzyCountdown(st, dtS, RUN.fzMem); RUN.fc = c;
      if (FX.frenzyCd) {
        if (RUN.fcText !== c.text) { RUN.fcText = c.text; FX.frenzyCd.textContent = c.text; }
        var cls = 'aqfc on' + (c.active ? ' act' : '');
        if (FX.frenzyCd.className !== cls) FX.frenzyCd.className = cls;
      }
    } catch (e) {}
    /* 하단 슬림 바 — 행운 100% · XP 배율 (광란/피버/별 버프 반영) */
    try {
      if (FX.slimBar) {
        var luck = 100;
        var xp = ((st.stats && +st.stats.xpMul) || 1) * (st.frenzy && st.frenzy.active ? 2 : 1) * ((+st.feverT || 0) > 0 ? 2 : 1) * ((st.buffs && +st.buffs.starT > 0) ? 2 : 1);
        setText(FX.luckVal, luck + '%', 'luckText');
        setText(FX.xpMulVal, '×' + fmtMul(xp), 'xpText');
        if (FX.xpFill && FX.xpFill.style) FX.xpFill.style.width = Math.round(clamp(xp / 4, 0.05, 1) * 100) + '%';
        if (RUN.slimCls !== 1) { RUN.slimCls = 1; FX.slimBar.className = 'aqsl on'; }
      }
    } catch (e) {}
    /* 위험 감지 — 펄스 + 방향 ! 화살표 */
    try {
      var di = dangerInfo(st); RUN.danger = di;
      if (FX.pulse) { var pcls = 'aqdp' + (di.threat ? ' on' : ''); if (FX.pulse.className !== pcls) FX.pulse.className = pcls; }
      var vw = (typeof window !== 'undefined' && window.innerWidth) || 390, vh = (typeof window !== 'undefined' && window.innerHeight) || 844;
      for (var k = 0; k < 2; k++) {
        var ar = FX.arrows && FX.arrows[k]; if (!ar) continue;
        var t = di.list[k];
        if (t) {
          var pos = arrowPos(t.deg, vw, vh, 30);
          try {
            ar.style.left = pos.x + 'px'; ar.style.top = pos.y + 'px';
            if (ar.style.setProperty) ar.style.setProperty('--deg', pos.deg + 'deg'); else ar.style['--deg'] = pos.deg + 'deg';
            ar.setAttribute('data-cm', String(t.cm)); ar.setAttribute('data-deg', String(pos.deg));
            if (ar.className !== 'aqda on') ar.className = 'aqda on';
          } catch (e) {}
        } else if (ar.className !== 'aqda') { ar.className = 'aqda'; }
      }
    } catch (e) {}
  }
  function hideHudDom() {
    try { if (FX.frenzyCd && FX.frenzyCd.className !== 'aqfc') FX.frenzyCd.className = 'aqfc'; } catch (e) {}
    try { if (FX.pulse && FX.pulse.className !== 'aqdp') FX.pulse.className = 'aqdp'; } catch (e) {}
    try { for (var k = 0; k < (FX.arrows || []).length; k++) { var ar = FX.arrows[k]; if (ar && ar.className !== 'aqda') ar.className = 'aqda'; } } catch (e) {}
    try { if (FX.slimBar && FX.slimBar.className !== 'aqsl') { FX.slimBar.className = 'aqsl'; RUN.slimCls = 0; } } catch (e) {}
    try { if (FX.rankChip && FX.rankChip.className !== 'aqrc-pill') FX.rankChip.className = 'aqrc-pill'; RUN.rankChipHtml = ''; } catch (e) {}
  }
  function setAquaOn(on) {
    try { if (typeof document !== 'undefined' && document && document.body && document.body.classList) document.body.classList.toggle('cpl-aqua-on', !!on); } catch (e) {}
  }

  /* 10Hz 폴링 본체 — 순수 로직(테스트에서 직접 호출 가능). rt 로 addFz/rankOpen/setRivalField/sizeFor 주입 가능 */
  function tick(st, now, rt) {
    rt = rt || runtime();
    ensureFxDom();
    if (!st || st.active === false || st.over) {
      if (RUN.running) { RUN.running = false; RUN.key = null; }
      RUN.lastT = 0; RUN.st = null; RUN.sizeApplied = null;
      setCrown(0); hideHudDom(); setAquaOn(false);
      return { event: null, added: 0, stage: 0, trait: null, running: false };
    }
    var key = String(st.stage || 1) + '|' + String(st.aquaSkin || '');
    var t = +st.t || 0;
    var newRun = false;
    if (!RUN.running || RUN.key !== key || (RUN.lastT && t < RUN.lastT - 0.25)) {
      /* 새 판 — 시작 순간에는 배지 없음. 현재 단계를 기준선으로 잡는다 */
      newRun = true; RUN.running = true; RUN.key = key; RUN.lastT = t;
      RUN.prevCm = +st.cm || 0; RUN.stageIdx = stageIndex(st.cm);
      RUN.frenzyAcc = 0; RUN.botEff = {}; RUN.botName = {}; RUN.vkEst = null; RUN.sizeApplied = null;
      RUN.fzMem = { prevGauge: null, rate: null }; RUN.fc = null; RUN.fcText = '__reset__'; RUN.danger = null;
      RUN.luckText = '__reset__'; RUN.xpText = '__reset__'; RUN.slimCls = 0;
      setAquaOn(true);
      /* 기본 리더보드 펼침(1~5위 보임) — 사용자가 − / 랭킹 알약으로 접으면 이 판에서는 다시 열지 않는다 */
      try { if (rt && typeof rt.rankOpen === 'function') rt.rankOpen(true); } catch (e) {}
    }
    /* v146(#65518): 로딩 커튼(#aquaCurtain)이 걷히기 전에는 HUD·왕관·배지를 하나도 그리지 않는다(아래 HUD 직전에서 처리) */
    var _loading = !!(st.curtain && st.curtain.el && !st.curtain.off);
    RUN.st = st;
    var dtRaw = Math.max(0, Math.min(1.0, t - RUN.lastT)); var dt = newRun ? 0 : dtRaw; RUN.lastT = t;
    /* 치어 크기 visK 자가 보정 — 엔진 내부 visK(3D 로딩·스킨에 따라 변함)와 state.pVisK 가 잠시 달라도 1~2폴링이면 수렴 */
    try {
      if (newRun) RUN.vkEst = null;
      else if (RUN.vkEst == null) RUN.vkEst = +st.pVisK || 1;
      if (RUN.sizeApplied && st.eff > 0 && st.lv === RUN.sizeApplied.lv && RUN.sizeApplied.desired > 0.5) {
        var _ratio = st.eff / RUN.sizeApplied.desired;
        if (_ratio > 0.25 && _ratio < 4 && Math.abs(_ratio - 1) > 0.02) {
          var _nv = RUN.sizeApplied.vkUsed * _ratio;
          if (_nv > 0.2 && _nv < 8) RUN.vkEst = _nv;
        }
      }
    } catch (e) {}
    var cm = +st.cm || 0;
    var curIdx = stageIndex(cm);
    var event = null;
    if (cm > RUN.prevCm && curIdx > RUN.stageIdx) {
      RUN.stageIdx = curIdx;
      event = showBadge(curIdx); /* 한 번에 여러 단계를 건너뛰면 최고 단계 배지 하나만 */
    } else if (curIdx > RUN.stageIdx) {
      RUN.stageIdx = curIdx;
    }
    if (cm > RUN.prevCm) RUN.prevCm = cm;
    setCrown(RUN.stageIdx); /* 단계는 단조 — cm 이 잠시 흔들려도 이미 달성한 단계의 왕관을 유지 */

    /* 광란 충전↑ — 실제 FRENZY 게이지 보충(먹이 평균 2.5/s 기준 × pct%) · 잠금/광란 중에는 규칙대로 작동 안 함 */
    var tr = traitForKey(st.aquaSkin);
    var added = 0;
    var fz = st.frenzy || {};
    if (tr && tr.mod && tr.mod.frenzy && !fz.active && !(fz.cd > 0) && dt > 0 && !_loading) {
      RUN.frenzyAcc += dt * FRENZY_BASE_PER_SEC * (tr.mod.frenzy / 100);
      if (RUN.frenzyAcc >= 0.04 && rt && typeof rt.addFz === 'function') {
        var amt = RUN.frenzyAcc; RUN.frenzyAcc = 0;
        rt.addFz(amt); added = amt; RUN.frenzyAdded += amt;
      }
    }

    /* [D] 봇도 같은 치어 스케일로 공정 출생 — 봇 target 의 startEff 를 레벨·성장 배율에 맞춰 갱신 */
    var botN = 0;
    try {
      if (typeof rt.sizeFor === 'function' && typeof rt.setRivalField === 'function') {
        var s1 = rt.sizeFor(1) || 26; var growth = (st.stats && +st.stats.growth) || 1; var rv = st.rivals || [];
        for (var bi = 0; bi < rv.length; bi++) {
          var r = rv[bi]; if (!r || r.intruder || !r.alive) continue;
          var want = Math.round(s1 * growth * botStartK(bi) * sizeScaleAt(r.lv || 1) * 10000) / 10000;
          var nm = r.name || '';
          if (RUN.botName[bi] !== nm || RUN.botEff[bi] == null || Math.abs(RUN.botEff[bi] - want) > 0.01) {
            try { rt.setRivalField(bi, 'startEff', want); } catch (e) {}
            RUN.botName[bi] = nm; RUN.botEff[bi] = want; botN++;
          }
        }
      }
    } catch (e) {}

    /* v146(#65518): 로딩 커튼(#aquaCurtain)이 걷히기 전에는 HUD·왕관·배지를 하나도 그리지 않는다 — 커튼 위로 새던
       '먹이 폭주까지 남은 시간' 카운트다운 · 행운/XP 슬림 바 · 이름표 위 별(왕관) 제거. 위의 봇 치어 크기 동기화·치어 크기 강제는 그대로 돌아간다 */
    if (_loading) {
      RUN.fc = null; RUN.fcText = '__reset__'; RUN.luckText = '__reset__'; RUN.xpText = '__reset__'; RUN.slimCls = 0; RUN.danger = null;
      setCrown(0); hideHudDom();
      /* v149: 커튼이 떠 있는 동안에도 순위 헤더의 ✕ 버튼은 즉시 − 스팬으로 선치환(멱등) — 커튼이 걷힌 직후
         게이트 레이스(padding 5 · 18×18 원본 버튼)와 ✕→− 깜빡임을 동시에 제거한다. HUD·보드·칩은 계속 그리지 않는다. */
      predecorateRankHead();
      return { event: null, added: 0, stage: RUN.stageIdx, trait: null, running: true, loading: true, botAdjust: botN };
    }
    /* [E] HUD DOM — 카운트다운 · 슬림 바 · 위험 감지 · 리더보드 */
    updateHudDom(st, dt);
    updateRankMini(st);

    /* 이름표 실제 박스(마지막 draw 결과) + 3D 앵커 보정값 갱신 */
    RUN.zoomEff = (st.zoom && st.zoom.eff) || 1;
    RUN.pollN++;
    var box = tagBoxFromLabel(st);
    if (box) RUN.pollTag = box; else RUN.pollTag = null;
    var an = anchorsNow();
    if (an && an.player && RUN.pollTag) {
      var ph = labelFont(RUN.zoomEff).ph;
      var derivedTop = (+an.player.topY || 0) - TAG_GAP_CSS - ph * RUN.pollTag.k;
      RUN.corr.dx = RUN.pollTag.cx - (+an.player.x || 0);
      RUN.corr.dy = RUN.pollTag.top - derivedTop;
    } else { RUN.corr.dx = 0; RUN.corr.dy = 0; }
    return { event: event, added: added, stage: RUN.stageIdx, trait: tr ? tr.key : null, running: true, botAdjust: botN, danger: !!(RUN.danger && RUN.danger.threat) };
  }

  /* [D] 매 프레임 치어 크기 적용 — 우리 rAF 가 게임 rAF 보다 먼저 돌므로, aqStep 의 성장 감쇠를 역산해 목표 eff 에 정확히 착지시킨다 */
  function enforceSize(dt, st, rt) {
    rt = rt || runtime();
    st = st || RUN.st;
    if (!st || st.active === false || st.over) return null;
    if (st.eggUi && (st.eggUi.modalOpen || st.eggUi.bodyAegOpen)) return null;
    try { var md = (typeof document !== 'undefined' && document && document.getElementById) ? document.getElementById('aquaEggModal') : null; if (md && md.classList && md.classList.contains && md.classList.contains('open')) return null; } catch (e) {}
    if (typeof rt.sizeFor !== 'function' || typeof rt.setPlayerSize !== 'function') return null;
    var lv = Math.max(1, +st.lv || 1); var growth = (st.stats && +st.stats.growth) || 1;
    var vk = (RUN.vkEst > 0.05) ? RUN.vkEst : (+st.pVisK || 1);
    var s0 = rt.sizeFor(lv); if (!(s0 > 0)) return null;
    /* v160(#44180): 한입 즉시 성장(eatEff) — 엔진 aqStep 의 eff 목표 = 기본 목표 + eatEff, 치어 크기 목표도 같은 값을 더한다.
       그래야 먹은 그 순간 커진 cm 이 다음 rAF 의 치어 크기 강제에 덮여 되돌아가지 않는다 */
    var eatEff = +st.eatEff || 0; if (!(eatEff > 0)) eatEff = 0;
    if (rt && typeof rt.eatEff === 'function') { var ee2 = rt.eatEff(); if (ee2 != null && isFinite(+ee2)) { eatEff = +ee2 > 0 ? +ee2 : 0; } }
    var target = s0 * growth + eatEff;
    var scale = sizeScaleAt(lv);
    var desired = s0 * growth * scale + eatEff;
    /* v160(#44180): 표시 eff 를 엔진에 게시 — 엔진 aqStep 의 pre 보정 흔들림과 무관하게 이름표·HUD·순위 cm 이 한입 성장을 즉시 반영 */
    try { if (rt && typeof rt.setDisplayEff === 'function') rt.setDisplayEff(desired); } catch (eD) {}
    var k = clamp((+dt || 1 / 60) * 1.8, 0.004, 0.09); /* 엔진 aqStep 과 동일하게 dt 상한 0.05초 (k = dt×1.8) */
    var denom = 1 - k;
    var pre = denom > 0.05 ? (desired - target * k) / denom : desired;
    if (!(pre > desired * 0.2)) pre = desired; /* 큰 dt(랙) 에서는 역산 불가 → 그냥 목표값 */
    pre = Math.max(0.5, pre);
    try { rt.setPlayerSize(pre / vk); } catch (e) { return null; }
    RUN.sizeApplied = { lv: lv, scale: +scale.toFixed(4), target: +target.toFixed(2), desired: +desired.toFixed(2), pre: +pre.toFixed(2), cm: Math.round(desired * 1.25 * 10) / 10, eatEff: +eatEff.toFixed(3), vk: +vk.toFixed(4), vkUsed: vk };
    return RUN.sizeApplied;
  }

  /* 매 프레임 왕관 위치 — 3D 앵커(부드러움) + 폴링 보정, 앵커 없으면 이름표 박스 그대로 */
  function crownPosNow() {
    var an = anchorsNow();
    if (an && an.player && RUN.pollTag) {
      var k = RUN.pollTag.k;
      return { cx: (+an.player.x || 0) + RUN.corr.dx, top: ((+an.player.topY || 0) - TAG_GAP_CSS - labelFont(RUN.zoomEff).ph * k) + RUN.corr.dy, src: 'anchor' };
    }
    if (RUN.pollTag) return { cx: RUN.pollTag.cx, top: RUN.pollTag.top, src: 'label' };
    return null;
  }
  function placeCrown() {
    if (!FX.crownShown || !FX.crown) return false;
    var p = crownPosNow(); if (!p) return false;
    try {
      var vw = (typeof window !== 'undefined' && window.innerWidth) || 390;
      var cx = clamp(p.cx, 20, vw - 20);
      FX.crown.style.left = cx.toFixed(1) + 'px';
      FX.crown.style.top = (p.top - 1).toFixed(1) + 'px'; /* transform: translate(-50%,-100%) — 아래끝 = 이름표 위 1px */
      return true;
    } catch (e) { return false; }
  }

  /* ================================================================ [E-5] "…에게 삼켜졌다!" 팝 Y 분리 (캔버스 텍스트 이동 훅) */
  var _ctxPatched = false;
  function patchCanvasEatenText() {
    try {
      if (_ctxPatched) return false;
      if (typeof CanvasRenderingContext2D === 'undefined' || !CanvasRenderingContext2D.prototype) return false;
      var P = CanvasRenderingContext2D.prototype; if (P.__v144EatenShift) { _ctxPatched = true; return false; }
      var oFill = P.fillText, oStroke = P.strokeText;
      var isEaten = function (t) { var s = String(t == null ? '' : t); return s.indexOf('삼켜졌다') >= 0 && s.length <= 24; };
      if (typeof oFill === 'function') P.fillText = function (text, x, y) { if (isEaten(text)) y = (+y || 0) + EATEN_POP_SHIFT; return arguments.length > 3 ? oFill.call(this, text, x, y, arguments[3]) : oFill.call(this, text, x, y); };
      if (typeof oStroke === 'function') P.strokeText = function (text, x, y) { if (isEaten(text)) y = (+y || 0) + EATEN_POP_SHIFT; return arguments.length > 3 ? oStroke.call(this, text, x, y, arguments[3]) : oStroke.call(this, text, x, y); };
      P.__v144EatenShift = true; _ctxPatched = true;
      return true;
    } catch (e) { return false; }
  }

  var _raf = 0, _lastPoll = -1e9, _lastTs = 0, _inited = false;
  function poll(now) {
    try {
      var st = (D.W && typeof D.W.aquaState === 'function') ? D.W.aquaState() : null;
      return tick(st, now == null ? nowMs() : now, runtime());
    } catch (e) { return null; }
  }
  function loop(ts) {
    try { _raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame(loop) : 0; } catch (e) { _raf = 0; }
    try {
      var now = +ts || nowMs();
      var dt = _lastTs ? (now - _lastTs) / 1000 : 1 / 60; _lastTs = now;
      if (!(dt > 0)) dt = 1 / 60; if (dt > 0.05) dt = 0.05; /* v96 게임 루프와 동일한 dt 상한(0.05초) — 저프레임에서도 성장 감쇠 역산이 정확하도록 */
      if (now - _lastPoll >= POLL_MS) { _lastPoll = now; poll(now); }
      if (RUN.running) enforceSize(dt);
      if (FX.crownShown) placeCrown();
    } catch (e) {}
  }

  /* ================================================================ 공개 API 래핑 (v106 · index 무접촉) */
  function wrapApi() {
    var V = api(); var W = D.W || {};
    if (typeof W.startV96_aqua === 'function' && !W.startV96_aqua._v144wrap) {
      var oStart = W.startV96_aqua;
      var w = function () { var r = oStart.apply(this, arguments); try { enhanceOpen(); } catch (e) {} return r; };
      w._v144wrap = true; W.startV96_aqua = w;
    }
    var pk = V.aquaFishPick;
    if (pk && !pk._v144wrap) {
      pk._v144wrap = true;
      var oShow = pk.show, oChoose = pk.choose, oHtml = pk.html, oState = pk.state;
      oPickChoose = oChoose;
      if (typeof oShow === 'function') pk.show = function () { var r = oShow.apply(this, arguments); try { enhanceOpen(); } catch (e) {} return r; };
      if (typeof oChoose === 'function') pk.choose = function (key) {
        var ov = null; try { ov = document.getElementById('aquaFishPick'); } catch (e) {}
        try { var g = (ov && ov.querySelector) ? ov.querySelector('#aqpkGrid') : null; if (g) pickScroll = g.scrollTop || 0; } catch (e) {}
        var r = oChoose.apply(this, arguments);
        var nk = normKey(r) || normKey(key); if (nk) pickSel = nk;
        try { enhanceOpen(); } catch (e) {}
        return r;
      };
      if (typeof oHtml === 'function') pk.html = function (sel) { try { var h = pickHtml(sel); if (h) return h; } catch (e) {} return oHtml.apply(this, arguments); };
      if (typeof oState === 'function') pk.state = function () { var s = oState.apply(this, arguments); try { if (s && s.open && pickSel) s.sel = pickSel; } catch (e) {} return s; };
    }
  }

  var _tries = 0;
  function init() {
    if (_inited) return true;
    if (!applyTraits()) return false;
    _inited = true;
    try { ensureCss(); } catch (e) {}
    try { wrapApi(); } catch (e) {}
    try { ensureFxDom(); } catch (e) {}
    try { patchCanvasEatenText(); } catch (e) {}
    /* v172 병렬 5 (#71271): ACTIVE_MODE 가 있고 지금 아쿠아가 아니면 루프를 켜지 않는다(아쿠아 진입 시 resume 이 켠다) */
    try { var _amw = D.ActiveMode; var _go = !_amw || typeof _amw.wants !== 'function' || _amw.wants('v144-aqua-traits'); if (_go && !_raf && typeof requestAnimationFrame === 'function') _raf = requestAnimationFrame(loop); } catch (e) {}
    return true;
  }
  function boot() {
    try {
      var V = api();
      if (V.aquaVariants && V.aquaFishPick && V.aquaVariants.species) { init(); return true; }
    } catch (e) {}
    try { if (_tries++ < 40 && typeof setTimeout === 'function') setTimeout(boot, 60); } catch (e) {}
    return false;
  }

  /* v170 병렬 2 (#70532): ACTIVE_MODE 게이트 — 2D 미니게임 활성 중에는 항상 도는 이 배경 rAF(왕관·폴링)를 멈춘다 */
  try {
    var _AM = D.ActiveMode;
    if (_AM && typeof _AM.register === 'function') _AM.register('v144-aqua-traits', {
      /* v172 병렬 5 (#71271): 아쿠아(aqua) 전용 루프로 한정 — 다른 모드(필드·오락실 다른 게임·타이틀)에서는 rAF 0 */
      when: function (m) { return m === 'aqua'; },
      pause: function () { if (_raf) { try { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(_raf); } catch (e) {} } _raf = 0; },
      resume: function () { if (!_raf && _inited && typeof requestAnimationFrame === 'function') { try { _raf = requestAnimationFrame(loop); } catch (e) {} } }
    });
  } catch (e) {}

  D.AquaTraits = {
    __v144: true, version: 'v144',
    TRAITS: TRAITS, TRAIT_KEYS: TRAIT_KEYS, SPECIES_TRAIT: SPECIES_TRAIT, STAGES: STAGES,
    TAG_GAP_CSS: TAG_GAP_CSS, BADGE_MS: BADGE_MS, POLL_MS: POLL_MS, FRENZY_BASE_PER_SEC: FRENZY_BASE_PER_SEC,
    SMALL_START_K: SMALL_START_K, SIZE_SCALE_PTS: SIZE_SCALE_PTS, DANGER_RADIUS: DANGER_RADIUS, EATEN_POP_SHIFT: EATEN_POP_SHIFT,
    RIVAL_ART_SPECIES: RIVAL_ART_SPECIES, RANK_ROWS_VISIBLE: RANK_ROWS_VISIBLE,
    traitOf: traitOf, traitKeyOf: traitKeyOf, traitForKey: traitForKey, modOf: modOf,
    labelOf: function (fishId) { return traitOf(fishId).label; },
    stageIndex: stageIndex, stageOf: stageOf, badgeOf: badgeOf, labelFont: labelFont, crownGeometry: crownGeometry,
    sizeScaleAt: sizeScaleAt, botStartK: botStartK, enforceSize: enforceSize, fmtMMSS: fmtMMSS, frenzyCountdown: frenzyCountdown,
    dangerInfo: dangerInfo, arrowPos: arrowPos, rankRowsHtml: rankRowsHtml, fmtMul: fmtMul, spImgOf: spImgOf, fish3dSrc: fish3dSrc, thumbHtml3d: thumbHtml3d,
    applyTraits: applyTraits, applied: applied,
    pickHtml: pickHtml, enhanceOpen: enhanceOpen, enhancePickDom: enhancePickDom, isEnhanced: isEnhanced,
    pickClick: function (ev, ov) { return handlePickClick(ev, ov); }, selectInPlace: selectInPlace,
    tick: tick, poll: poll, showBadge: showBadge, setCrown: setCrown, placeCrown: placeCrown, crownPosNow: crownPosNow,
    updateRankMini: updateRankMini, rankChipHtml: rankChipHtml, patchCanvasEatenText: patchCanvasEatenText,
    resetRun: function () { RUN.running = false; RUN.key = null; RUN.lastT = 0; RUN.prevCm = 0; RUN.stageIdx = 0; RUN.frenzyAcc = 0; RUN.frenzyAdded = 0; RUN.pollTag = null; RUN.corr.dx = 0; RUN.corr.dy = 0; RUN.st = null; RUN.botEff = {}; RUN.botName = {}; RUN.sizeApplied = null; RUN.vkEst = null; RUN.fzMem = { prevGauge: null, rate: null }; RUN.fc = null; RUN.danger = null; },
    state: function () {
      return {
        applied: _applied, running: RUN.running, key: RUN.key, prevCm: RUN.prevCm, stageIdx: RUN.stageIdx, stage: STAGES[RUN.stageIdx].key,
        frenzyAcc: +RUN.frenzyAcc.toFixed(3), frenzyAdded: +RUN.frenzyAdded.toFixed(3),
        sizeApplied: RUN.sizeApplied ? Object.assign({}, RUN.sizeApplied) : null,
        fc: RUN.fc ? Object.assign({}, RUN.fc) : null, danger: RUN.danger ? { threat: !!RUN.danger.threat, count: RUN.danger.count, nearest: RUN.danger.nearest } : null,
        rankChip: FX.rankChip ? { on: FX.rankChip.className === 'aqrc-pill on', html: FX.rankChip.innerHTML || '' } : null,
        badge: FX.badgeInfo ? { text: FX.badgeInfo.text, sub: FX.badgeInfo.sub, stage: FX.badgeInfo.stage, ko: FX.badgeInfo.ko, minCm: FX.badgeInfo.minCm, visible: !!FX.badgeInfo.visible, at: FX.badgeInfo.at } : null,
        crown: { shown: !!FX.crownShown, icon: FX.crownIcon, src: FX.crown ? (FX.crown.src || null) : null, left: FX.crown ? (FX.crown.style.left || null) : null, top: FX.crown ? (FX.crown.style.top || null) : null },
        poll: RUN.pollTag ? { cx: +RUN.pollTag.cx.toFixed(1), top: +RUN.pollTag.top.toFixed(1), k: +RUN.pollTag.k.toFixed(4) } : null,
        corr: { dx: +RUN.corr.dx.toFixed(2), dy: +RUN.corr.dy.toFixed(2) }, zoomEff: RUN.zoomEff,
        pickSel: pickSel, pickScroll: pickScroll
      };
    },
    /* 검증 헬퍼: 왕관이 이름표 바로 위(1px)에 있고 이름표-머리 간격은 8px 그대로인지 계산식 노출 */
    placement: function (st) {
      var an = anchorsNow(); var ph = labelFont(RUN.zoomEff).ph;
      var k = RUN.pollTag ? RUN.pollTag.k : 1;
      var g = crownGeometry(an && an.player ? an.player.topY : (RUN.pollTag ? RUN.pollTag.top + TAG_GAP_CSS + ph * k : 0), RUN.zoomEff, k);
      return { gapPx: g.gapPx, ph: g.ph, tagTop: g.tagTop, crownBottom: g.crownBottom, k: k };
    }
  };

  boot();
})(window.CPL);
