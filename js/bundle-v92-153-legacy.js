/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v92-153-legacy.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 5개: petland-v153-vs-classic.js → petland-v153-match-tile-skins.js → petland-v153-aqua-cafe-skins.js → petland-life.js → petland-v92.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/5] petland-v153-vs-classic.js ─── */
/* 🧛 v153 병렬 1 — 몬스터 웨이브! → Vampire Survivors 정석 클래식 확장 (window.VsClassic)
   · 기존 파일 무접촉! 신규 독립 확장 모듈 (js/petland-v153-vs-classic.js · style-v153-vs-classic.css)
   · 런타임 훅: W.updateArcade · AUI.renderSurvivalHud · W.arcadeChestSpin · AUI.svChestSpin 래핑
     (S = W.arcade.sv · W · #svDraft · #svChest · #v59Hud — 기존 코드 100% 보존 · 멱등 attach · 예외 0)
   · ① 1분 단위 15분 코스 웨이브/턴 난이도 테이블 WAVE_TABLE[0..14] (Mad Forest 감각)
        - 분마다 적 조합(mix) · 스폰 밀도(density) · HP/속도 배율(hp/spd) · 엘리트 확률(elite) · 원형 포위(Swarm)
        - 5분/10분 중간 보스(체스트 드랍 확정) · 15분 최종 왕 'BOSS!' (시간 무제한 — 직접 처치해야 클리어)
        - 몹 수/상한 무감소 (S.enemyCap·S.gemCap·svMergeGems 그대로, density ≥ 1.0)
   · ② 무기 6칸 + 패시브 6칸 미니 슬롯 바 #vsSlots (보유 레벨 숫자 · 진화 가능 시 골드 림/글로우)
   · ③ 보물상자 1/3/5 룰렛 rollChestCount (기본 1개 68% · 3개 24% · 5개 8% · 행운 luck 비례 상향)
        + SfxJuice 팡파르(있으면 — 없거나 예외여도 무해 no-op)
   · ④ 분당 웨이브 전환 칩 #vsWaveChip ("WAVE 3 · 박쥐 무리!", 얇은 밝은 칩 1.8초 페이드)
   · SAVE_KEY / SAVE_VERSION 불변 — 저장 스키마 무접촉 */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var win = window;
  var W = D.W = D.W || {};
  var UI = D.UI = D.UI || {};
  var AUI = UI.arcade = UI.arcade || {};

  var VERSION = 153;
  var COURSE_SEC = 900;      /* 15분 코스 = 900초 */
  var WAVE_COUNT = 15;       /* WAVE_TABLE[0..14] — 0:00~14:59 */
  var MINUTE = 60;
  var SLOT_MAX = 6;          /* 무기 6칸 · 패시브 6칸 */
  var CHIP_MS = 1800;        /* 웨이브 전환 칩 1.8초 페이드 */
  var AV = '?v=174';
  var ART_BASE = 'assets/artpack/survival-aqua/';
  var BOOST_BASE = 'assets/artpack/boosters-a/';
  var PNG_BASE = 'assets/minigames/';
  var BOSS_AT = { MID1: 300, MID2: 600, FINAL: 900 };

  /* ================================================================
   * ① WAVE_TABLE[0..14] — 1분 단위 15분 코스 (적 종류 · 밀도 · HP/속도 · 엘리트 · Swarm)
   *   hp / spd / density / elite 는 모두 단조 증가. density ≥ 1.0 (몹 수 감소 0).
   * ================================================================ */
  var WAVE_TABLE = [
    { i: 0, from: 0, to: 60, ko: '박쥐 무리!', sub: '그린 블롭 떼가 사방에서 몰려온다',
      mix: [['minion', 100]], hp: 0.78, spd: 0.92, density: 1.00, elite: 0.00,
      swarm: { every: 20, first: 6, count: 5, radius: 14, roles: ['minion'] }, boss: null, bossAt: null },
    { i: 1, from: 60, to: 120, ko: '해골 병사들!', sub: '빠른 미니 에일리언이 합류한다',
      mix: [['minion', 70], ['rogue', 30]], hp: 0.86, spd: 0.95, density: 1.06, elite: 0.02,
      swarm: { every: 18, first: 5, count: 6, radius: 14, roles: ['minion', 'rogue'] }, boss: null, bossAt: null },
    { i: 2, from: 120, to: 180, ko: '오크 전사단!', sub: '단단한 빅 오크가 앞장선다',
      mix: [['minion', 55], ['rogue', 25], ['warrior', 20]], hp: 0.95, spd: 0.98, density: 1.12, elite: 0.04,
      swarm: { every: 16, first: 5, count: 7, radius: 14.5, roles: ['minion', 'warrior', 'rogue'] }, boss: null, bossAt: null },
    { i: 3, from: 180, to: 240, ko: '폭탄 임프!', sub: '불안정 스파이키가 돌진한다',
      mix: [['minion', 45], ['rogue', 25], ['warrior', 15], ['bomber', 15]], hp: 1.05, spd: 1.01, density: 1.18, elite: 0.06,
      swarm: { every: 15, first: 5, count: 8, radius: 15, roles: ['bomber', 'minion', 'warrior'] }, boss: null, bossAt: null },
    { i: 4, from: 240, to: 300, ko: '외눈 술사!', sub: '원거리 스퀴들 술사가 등장한다',
      mix: [['minion', 40], ['rogue', 20], ['warrior', 15], ['bomber', 10], ['mage', 15]], hp: 1.16, spd: 1.04, density: 1.24, elite: 0.08,
      swarm: { every: 14, first: 5, count: 9, radius: 15, roles: ['mage', 'rogue', 'minion'] }, boss: null, bossAt: null },
    { i: 5, from: 300, to: 360, ko: '중간 보스 · 오크 대장!', sub: '5분 — 보물 상자 확정 드롭',
      mix: [['minion', 38], ['rogue', 20], ['warrior', 18], ['bomber', 12], ['mage', 12]], hp: 1.28, spd: 1.07, density: 1.32, elite: 0.10,
      swarm: { every: 13, first: 4, count: 9, radius: 15.5, roles: ['warrior', 'rogue', 'minion'] }, boss: 'mid', bossAt: BOSS_AT.MID1 },
    { i: 6, from: 360, to: 420, ko: '밤의 군단!', sub: '에일리언 무리와 술사의 협공',
      mix: [['minion', 32], ['rogue', 24], ['warrior', 16], ['bomber', 12], ['mage', 16]], hp: 1.42, spd: 1.10, density: 1.40, elite: 0.12,
      swarm: { every: 12, first: 4, count: 10, radius: 15.5, roles: ['rogue', 'mage', 'minion'] }, boss: null, bossAt: null },
    { i: 7, from: 420, to: 480, ko: '오크 행진!', sub: '빅 오크가 벽처럼 밀려온다',
      mix: [['minion', 28], ['rogue', 22], ['warrior', 24], ['bomber', 12], ['mage', 14]], hp: 1.58, spd: 1.13, density: 1.48, elite: 0.14,
      swarm: { every: 12, first: 4, count: 11, radius: 16, roles: ['warrior', 'warrior', 'rogue', 'minion'] }, boss: null, bossAt: null },
    { i: 8, from: 480, to: 540, ko: '불꽃 스파이키!', sub: '자폭 무리가 사방을 포위한다',
      mix: [['minion', 26], ['rogue', 20], ['warrior', 18], ['bomber', 22], ['mage', 14]], hp: 1.75, spd: 1.16, density: 1.56, elite: 0.16,
      swarm: { every: 11, first: 4, count: 11, radius: 16, roles: ['bomber', 'rogue', 'minion'] }, boss: null, bossAt: null },
    { i: 9, from: 540, to: 600, ko: '죽음의 행진!', sub: '전 종족 총출동 — 포위망 압박',
      mix: [['minion', 24], ['rogue', 20], ['warrior', 20], ['bomber', 18], ['mage', 18]], hp: 1.95, spd: 1.20, density: 1.64, elite: 0.18,
      swarm: { every: 10, first: 4, count: 12, radius: 16.5, roles: ['mage', 'warrior', 'bomber', 'rogue', 'minion'] }, boss: null, bossAt: null },
    { i: 10, from: 600, to: 660, ko: '중간 보스 · 수호자!', sub: '10분 — 보물 상자 확정 드롭',
      mix: [['minion', 22], ['rogue', 20], ['warrior', 20], ['bomber', 18], ['mage', 20]], hp: 2.15, spd: 1.23, density: 1.72, elite: 0.20,
      swarm: { every: 10, first: 4, count: 12, radius: 16.5, roles: ['warrior', 'mage', 'rogue', 'minion'] }, boss: 'mid', bossAt: BOSS_AT.MID2 },
    { i: 11, from: 660, to: 720, ko: '심연의 파도!', sub: '쉴 틈 없는 연속 포위',
      mix: [['minion', 20], ['rogue', 20], ['warrior', 20], ['bomber', 20], ['mage', 20]], hp: 2.40, spd: 1.27, density: 1.82, elite: 0.22,
      swarm: { every: 9, first: 3, count: 12, radius: 17, roles: ['rogue', 'bomber', 'mage', 'warrior', 'minion'] }, boss: null, bossAt: null },
    { i: 12, from: 720, to: 780, ko: '재앙의 무리!', sub: '정예가 무리 지어 등장한다',
      mix: [['minion', 18], ['rogue', 20], ['warrior', 22], ['bomber', 20], ['mage', 20]], hp: 2.70, spd: 1.31, density: 1.92, elite: 0.24,
      swarm: { every: 9, first: 3, count: 13, radius: 17, roles: ['warrior', 'bomber', 'rogue', 'mage', 'minion'] }, boss: null, bossAt: null },
    { i: 13, from: 780, to: 840, ko: '최후의 밤!', sub: '속도·체력 모두 극한',
      mix: [['minion', 16], ['rogue', 20], ['warrior', 22], ['bomber', 20], ['mage', 22]], hp: 3.05, spd: 1.36, density: 2.06, elite: 0.26,
      swarm: { every: 8, first: 3, count: 14, radius: 17.5, roles: ['mage', 'rogue', 'warrior', 'bomber', 'minion'] }, boss: null, bossAt: null },
    { i: 14, from: 840, to: 900, ko: '최종 보스 · 수호자 왕!', sub: '15분 — 왕을 쓰러뜨려야 클리어!',
      mix: [['minion', 15], ['rogue', 20], ['warrior', 22], ['bomber', 20], ['mage', 23]], hp: 3.50, spd: 1.42, density: 2.20, elite: 0.28,
      swarm: { every: 8, first: 3, count: 15, radius: 18, roles: ['warrior', 'mage', 'bomber', 'rogue', 'minion'] }, boss: 'final', bossAt: BOSS_AT.FINAL }
  ];

  /* 보물상자 기본 확률 감각 — 원작 1개 ~68% · 3개 ~24% · 5개 ~8% */
  var CHEST_BASE = { 1: 0.68, 3: 0.24, 5: 0.08 };

  /* ================================================================
   * 순수 계산 (Node 테스트 · 런타임 공용)
   * ================================================================ */
  function clampNum(v, a, b) { v = +v; if (!isFinite(v)) v = a; return v < a ? a : (v > b ? b : v); }
  function r4(v) { return Math.round(v * 10000) / 10000; }

  function courseFor(mode) {
    var m = mode === 'infinite' ? 'infinite' : (mode === 'regular' ? 'regular' : 'quick');
    if (m === 'infinite') return { mode: m, infinite: true, limit: 99999, finalAt: null, loopSec: COURSE_SEC };
    return { mode: m, infinite: false, limit: COURSE_SEC, finalAt: COURSE_SEC, loopSec: 0 };
  }

  function waveIndexAt(t, infinite) {
    var m = Math.floor(Math.max(0, +t || 0) / MINUTE);
    if (infinite) return ((m % WAVE_COUNT) + WAVE_COUNT) % WAVE_COUNT;
    return Math.min(WAVE_COUNT - 1, m);
  }
  function cycleAt(t, infinite) {
    if (!infinite) return 0;
    return Math.floor(Math.max(0, +t || 0) / COURSE_SEC);
  }
  function waveAt(t, infinite) { return WAVE_TABLE[waveIndexAt(t, infinite)]; }

  /* 무한 모드 순환 스케일(cycle 0 = 표 그대로). 유한 15분 코스는 cycle 0 고정 */
  function waveScale(wave, cycle) {
    var c = Math.max(0, cycle | 0);
    return {
      hp: wave.hp * (1 + 0.35 * c),
      spd: Math.min(2.0, wave.spd * (1 + 0.04 * c)),
      density: Math.min(3.2, wave.density * (1 + 0.25 * c))
    };
  }

  /* 웨이브 배율을 S.cfg 에 반영할 값으로 계산 (순수 함수) */
  function applyWaveCfg(base, wave, cycle) {
    var sc = waveScale(wave, cycle), b = base || {};
    return {
      hpMul: (+b.hpMul || 1) * sc.hp,
      spdMul: (+b.spdMul || 1) * sc.spd,
      spawnMul: (+b.spawnMul || 1) * sc.density,
      gimmick: wave.elite > 0 ? 'elite' : 'none'
    };
  }

  function pickRole(wave, rng) {
    var mix = (wave && wave.mix) || [['minion', 100]];
    var tot = 0, i; for (i = 0; i < mix.length; i++) tot += mix[i][1];
    var r = (typeof rng === 'function' ? rng : Math.random)() * tot;
    for (i = 0; i < mix.length; i++) { r -= mix[i][1]; if (r <= 0) return mix[i][0]; }
    return mix[0][0];
  }
  function rollElite(wave, rng) {
    if (!wave || !(wave.elite > 0)) return false;
    return (typeof rng === 'function' ? rng : Math.random)() < wave.elite;
  }

  /* 보스 스케줄 — 유한: 5:00 중간 · 10:00 중간 · 15:00 최종 왕 / 무한: 사이클마다 5·10분 중간 */
  function bossSchedule(infinite, cycles) {
    var out = [], n = infinite ? Math.max(1, cycles || 1) : 1;
    for (var c = 0; c < n; c++) {
      var base = c * COURSE_SEC;
      out.push({ at: base + BOSS_AT.MID1, kind: 'mid', key: c + ':m1', wave: 5 });
      out.push({ at: base + BOSS_AT.MID2, kind: 'mid', key: c + ':m2', wave: 10 });
      if (!infinite) out.push({ at: base + BOSS_AT.FINAL, kind: 'final', key: 'final', wave: 14 });
    }
    return out;
  }

  /* 상자 1/3/5 룰렛 — luck(행운의 클로버 Lv.0~3) 비례 상향 */
  function chestOdds(luck) {
    var l = Math.max(0, +luck || 0);
    var p5 = Math.min(0.30, CHEST_BASE[5] + l * 0.04);
    var p3 = Math.min(0.45, CHEST_BASE[3] + l * 0.04);
    if (p5 + p3 > 0.92) p3 = 0.92 - p5;
    var p1 = Math.max(0, 1 - p5 - p3);
    return { p1: r4(p1), p3: r4(p3), p5: r4(p5) };
  }
  function rollChestCount(luck, rng) {
    var o = chestOdds(luck);
    var r = (typeof rng === 'function' ? rng : Math.random)();
    if (r < o.p5) return 5;
    if (r < o.p5 + o.p3) return 3;
    return 1;
  }
  /* 행운 luck = 행운의 클로버 패시브 레벨 (0~3) */
  function vsLuck(S) {
    var ps = (S && S.passives) || {};
    return clampNum(ps.clover || 0, 0, 3) | 0;
  }

  function chipText(idx, cycle) {
    var w = WAVE_TABLE[clampNum(idx | 0, 0, WAVE_COUNT - 1)];
    var t = 'WAVE ' + (w.i + 1) + ' · ' + w.ko;
    if (cycle > 0) t = 'CYCLE ' + (cycle + 1) + ' · ' + t;
    return t;
  }

  /* ================================================================
   * ② 6+6 슬롯 모델 / HTML (무기 6칸 · 패시브 6칸, 진화 가능 시 ready)
   * ================================================================ */
  function iconUrl(id, evolved) {
    var art = (evolved && W.SV_ART_EVO && W.SV_ART_EVO[id]) ? W.SV_ART_EVO[id] : ((W.SV_ART && W.SV_ART[id]) || null);
    if (art) return ART_BASE + art + '.webp' + AV;
    var png = (W.SV_PNG && W.SV_PNG[id]) || 'sv-w-sword';
    return PNG_BASE + png + '.png' + AV;
  }

  function slotModel(sv) {
    var defs = W.SV_WEAPONS || {};
    var ws = (sv && sv.weapons) || [];
    var ps = (sv && sv.passives) || {};
    var weapons = [], passives = [], i;
    var readyIds = [], weaponCount = 0, passiveCount = 0;
    for (i = 0; i < SLOT_MAX; i++) {
      var w = ws[i];
      if (w && w.id) {
        var def = defs[w.id] || {};
        var evoPid = def.evo && def.evo.passive;
        var pv = evoPid ? (ps[evoPid] || 0) : 0;
        var lvl = clampNum(w.lvl || 1, 1, 3) | 0;
        var evolved = !!w.evolved;
        var ready = !!(def.evo && lvl >= 3 && !evolved && pv >= 2);
        if (ready) readyIds.push(w.id);
        weaponCount++;
        weapons.push({ id: w.id, lvl: lvl, evolved: evolved, ready: ready,
          ko: evolved && def.evo ? def.evo.name : (def.ko || w.id) });
      } else weapons.push(null);
    }
    var pids = Object.keys(ps).filter(function (id) { return (ps[id] | 0) > 0; });
    for (i = 0; i < SLOT_MAX; i++) {
      var pid = pids[i];
      if (pid) {
        passiveCount++;
        /* v160(#68153): 자석 문장은 5단계(뱀서 Attractorb) — 나머지 패시브는 3 */
        passives.push({ id: pid, lvl: clampNum(ps[pid], 1, pid === 'magnet' ? 5 : 3) | 0,
          ko: ((W.SV_PASSIVES || {})[pid] || {}).ko || pid });
      } else passives.push(null);
    }
    return { weapons: weapons, passives: passives, weaponCount: weaponCount, passiveCount: passiveCount,
      readyIds: readyIds, readyCount: readyIds.length, extraPassives: Math.max(0, pids.length - SLOT_MAX) };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }

  function slotHtml(model) {
    if (!model) model = slotModel(null);
    var out = '<div class="vs-row vs-row-w">', i;
    for (i = 0; i < SLOT_MAX; i++) {
      var w = model.weapons[i];
      if (w) {
        out += '<span class="vs-sq vs-w' + (w.evolved ? ' evo' : '') + (w.ready ? ' ready' : '') + '" data-wid="' + esc(w.id) + '" title="' + esc(w.ko) + (w.ready ? ' · 진화 가능!' : '') + '">' +
          '<img src="' + iconUrl(w.id, w.evolved) + '" alt="" draggable="false">' +
          '<b class="vs-lv">' + (w.evolved ? '★' : String(w.lvl)) + '</b>' +
          (w.ready ? '<i class="vs-ready">★</i>' : '') + '</span>';
      } else out += '<span class="vs-sq vs-empty vs-w"></span>';
    }
    out += '</div><div class="vs-row vs-row-p">';
    for (i = 0; i < SLOT_MAX; i++) {
      var p = model.passives[i];
      if (p) {
        out += '<span class="vs-sq vs-p" data-pid="' + esc(p.id) + '" title="' + esc(p.ko) + ' Lv.' + p.lvl + '">' +
          '<img src="' + iconUrl(p.id, false) + '" alt="" draggable="false">' +
          '<b class="vs-lv">' + String(p.lvl) + '</b></span>';
      } else out += '<span class="vs-sq vs-empty vs-p"></span>';
    }
    out += '</div>';
    return out;
  }

  /* ================================================================
   * ③ 상자 릴 HTML (1/3/5개 슬롯) — 결과 카드 아이콘
   * ================================================================ */
  var BOOST_IC = { coins: 'bonus_coins', heal: 'healing_potion', buff: 'double_point', magnet: 'coin_magnet', upgrade: 'gold_hammer', evo: 'star_ticket', shield: 'shield_bubble', freeze: 'freeze_clock', revive: 'revival_feather', lightning: 'lightning_orb', rocket: 'row_rocket', points: 'double_point', ticket: 'star_ticket', bomb: 'cross_bomb' };
  var REEL_LABEL = { coins: '코인', heal: '체력 +45', buff: '공격 +25%', magnet: '젬 흡입', upgrade: '무기 강화', evo: '진화!' };
  function reelHtml(rw) {
    rw = rw || {};
    var kind = rw.kind || 'coins';
    var src;
    if (kind === 'evo') {
      var evoArt = (rw.wid && W.SV_ART_EVO && W.SV_ART_EVO[rw.wid]) || 'celestial_sword';
      src = ART_BASE + evoArt + '.webp' + AV;
    } else {
      src = BOOST_BASE + (BOOST_IC[kind] || 'bonus_coins') + '.webp' + AV;
    }
    var lb = REEL_LABEL[kind] || String(rw.label || '보상').split(' · ')[0];
    return '<span class="reel won" data-kind="' + esc(kind) + '"><img class="reel-ic" src="' + src + '" alt="" draggable="false"><b class="reel-lb">' + esc(lb) + '</b></span>';
  }

  /* ================================================================
   * 런타임 상태 · 통계
   * ================================================================ */
  var stats = {
    attached: false, errors: 0, juice: 0, juiceErr: 0,
    swarms: 0, spawns: 0, elites: 0, runs: 0,
    chestRolls: { 1: 0, 3: 0, 5: 0 }, lastRoll: null
  };
  var runSeq = 0;
  var config = { enabled: true };

  function nowMs() {
    try { return (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') ? performance.now() : Date.now(); }
    catch (e) { return Date.now(); }
  }
  function logErr() { stats.errors++; }

  function juice(name) {
    try {
      var J = win.SfxJuice; if (!J) return false;
      var fn = J[name];
      if (typeof fn === 'function') { fn(); stats.juice++; return true; }
      if (typeof J.play === 'function') { J.play(name); stats.juice++; return true; }
      return false;
    } catch (e) { stats.juiceErr++; return false; }
  }

  /* 새 판 감지 · 클래식 코스 잠금 */
  function initRun(S) {
    var origMode = S.mode === 'infinite' ? 'infinite' : (S.mode === 'regular' ? 'regular' : 'quick');
    var course = courseFor(origMode);
    var st = {
      runId: ++runSeq, origMode: origMode, infinite: course.infinite, course: course,
      cfgBase: {
        hpMul: +S.cfg.hpMul || 1, spdMul: +S.cfg.spdMul || 1,
        spawnMul: +S.cfg.spawnMul || 1, gimmick: S.cfg.gimmick || 'none'
      },
      waveIdx: -1, cycle: 0, nextSwarmAt: 0, bossDone: {}, final: false, finalChip: false,
      finished: false, lastT: 0, chip: null, chipSeq: 0,
      spawns: 0, swarms: 0, elites: 0
    };
    if (!st.infinite) {
      /* 빠른(3분)·정규(10분) 모두 클래식 15분 코스로 — 최종 왕은 15:00(BOSS! 시간 무제한) */
      S.mode = 'regular';
      S.limit = COURSE_SEC;
    } else {
      S.limit = 99999;
    }
    stats.runs++;
    return st;
  }

  function setChip(st, text, kind) {
    st.chipSeq = (st.chipSeq || 0) + 1;
    var now = nowMs();
    st.chip = { id: st.chipSeq, text: String(text), kind: kind || 'wave', at: now, until: now + CHIP_MS };
  }

  function getSt(S) {
    if (!S) return null;
    var st = S._vsClassic;
    if (!st || (S.t + 1.0 < st.lastT) || (st.finished && !S.over)) {
      st = initRun(S);
      S._vsClassic = st;
    }
    return st;
  }

  function nextBossMark(st, T, cycle) {
    var b = st.infinite ? cycle * COURSE_SEC : 0;
    var k1 = cycle + ':m1', k2 = cycle + ':m2';
    if (T >= b + BOSS_AT.MID1 && !st.bossDone[k1]) return { key: k1, kind: 'mid', at: b + BOSS_AT.MID1, wave: 5 };
    if (T >= b + BOSS_AT.MID2 && !st.bossDone[k2]) return { key: k2, kind: 'mid', at: b + BOSS_AT.MID2, wave: 10 };
    if (!st.infinite && T >= BOSS_AT.FINAL && !st.bossDone.final) return { key: 'final', kind: 'final', at: BOSS_AT.FINAL, wave: 14 };
    return null;
  }

  /* 원형 포위(Swarm) — W.arcadeDebug.svSpawnAt 공개 훅 사용 (없으면 무해 no-op) */
  function spawnSwarm(S, st, w, ringRoles) {
    var dbg = W.arcadeDebug; if (!dbg || typeof dbg.svSpawnAt !== 'function') return 0;
    var sw = w.swarm; if (!sw) return 0;
    var n = Math.max(1, sw.count | 0), a0 = Math.random() * Math.PI * 2, made = 0;
    for (var k = 0; k < n; k++) {
      var a = a0 + (k * Math.PI * 2) / n;
      var role = ringRoles ? sw.roles[k % sw.roles.length] : pickRole(w, Math.random);
      var elite = !!(w.elite > 0 && k === 0 && Math.random() < w.elite * 1.5);
      /* v160(#68193): 초반 3분 정예 동시 1마리 상한 — 이미 정예가 살아 있으면 일반 몹으로 내려 스폰 */
      if (elite && dbg.v160 && typeof dbg.v160.eliteAllowed === 'function' && !dbg.v160.eliteAllowed()) elite = false;
      var res = dbg.svSpawnAt(role, Math.cos(a) * sw.radius, Math.sin(a) * sw.radius, elite ? { elite: true } : undefined);
      if (res) { made++; if (elite) { st.elites++; stats.elites++; } }
    }
    if (made) { st.spawns += made; st.swarms++; stats.spawns += made; stats.swarms++; }
    return made;
  }

  function onWaveEnter(S, st, w, wi, cycle, T) {
    var text = chipText(wi, cycle);
    setChip(st, text, w.boss || (wi === 0 ? 'start' : 'wave'));
    if (w.swarm) {
      st.nextSwarmAt = T + w.swarm.first;
      /* 판 시작(T≈0)이 아닌 웨이브 진입은 즉시 원형 포위 1링 */
      if (T > 1.5 && wi > 0) spawnSwarm(S, st, w, true);
    }
    if (w.boss === 'mid') { try { juice('uiTab'); } catch (e) {} }
  }

  /* 매 프레임 원본 updateSurvival 직전 — 웨이브 배율 · 스웜 · 보스 스케줄 · cfg 반영
     T 는 이번 프레임 updateSurvival 이 만들 survT 를 미리 계산한 값(원본과 동일 공식: 보스 교전 중 정지) */
  function preUpdate(dt) {
    if (!config.enabled) return null;
    var AR = W.arcade; if (!AR || AR.active !== 'survival') return null;
    var S = AR.sv; if (!S || !S.cfg || !S.player) return null;
    var st = getSt(S);
    if (S.over) { st.finished = true; st.lastT = S.t; return st; }
    st.lastT = S.t;
    if (S.paused) return st;  /* 드래프트·상자·제안 중에는 시간 정지 (원본과 동일) */

    var pdt = (+dt > 0) ? Math.min(+dt, 0.05) : 0.016; /* 원본 updateSurvival 과 동일한 50ms 상한 */
    var bossNow = !!(S.boss && S.boss.alive);
    var T = Math.max(0, S.t - (S.bossHold || 0) + (bossNow ? 0 : pdt));
    var cycle = st.infinite ? cycleAt(T, true) : 0;
    var rawWi = waveIndexAt(T, st.infinite);
    /* 같은 사이클 안에서는 웨이브 인덱스 되돌림 금지 — 히트스톱 등으로 T 가 1프레임 튀어도 깜빡임 0 */
    var wi = (st.waveIdx >= 0 && cycle === st.cycle) ? Math.max(rawWi, st.waveIdx) : rawWi;
    var w = WAVE_TABLE[wi];

    if (wi !== st.waveIdx || cycle !== st.cycle) {
      st.waveIdx = wi; st.cycle = cycle;
      onWaveEnter(S, st, w, wi, cycle, T);
    }

    var mark = nextBossMark(st, T, cycle);
    var bossAlive = !!(S.boss && S.boss.alive);
    var kingAlive = !!(bossAlive && S.boss.bossFinal);
    var finalMark = !!(mark && mark.kind === 'final');
    var pendingMid = !!(mark && mark.kind === 'mid' && !bossAlive);
    var pendingFinal = !!(finalMark && !bossAlive);

    var cfg = applyWaveCfg(st.cfgBase, w, st.infinite ? cycle : 0);
    if (pendingMid || pendingFinal) {
      /* 보스 HP/속도는 스테이지 기본 배율로 — 웨이브 배율로 보스가 약해지지 않게 */
      cfg.hpMul = st.cfgBase.hpMul;
      cfg.spdMul = st.cfgBase.spdMul;
    }
    S.cfg.hpMul = cfg.hpMul; S.cfg.spdMul = cfg.spdMul; S.cfg.spawnMul = cfg.spawnMul; S.cfg.gimmick = cfg.gimmick;

    /* 원형 포위 주기 펄스 */
    if (w.swarm && T >= (st.nextSwarmAt || 0)) {
      st.nextSwarmAt = T + w.swarm.every;
      spawnSwarm(S, st, w, false);
    }

    if (pendingMid) {
      st.bossDone[mark.key] = true;
      S.preBossWarned = true;       /* 원본 돌진 경고 이벤트/배너 생략 — 웨이브 칩과 겹침 0 */
      S.bossT = 0.001;              /* 다음 updateSurvival 안에서 svSpawnBoss(final=false) */
      setChip(st, chipText(wi, cycle), 'boss');
      try { juice('bossHorn'); } catch (e) {}
    } else if (pendingFinal) {
      S.bossT = 9999;
      /* 직전 시도가 보스 풀 점유 등으로 스폰 실패(timeUp 만 true) → timeUp 되돌려 원본이 이번 프레임 재시도 */
      if (S.timeUp) S.timeUp = false;
      if (!st.finalChip) { st.finalChip = true; setChip(st, chipText(wi, cycle), 'boss'); try { juice('bossHorn'); } catch (e) {} }
      /* 같은 프레임 원본 updateSurvival 이 svSummonKing(S) — mode 'regular' · survT ≥ limit(900) · !timeUp */
    } else if (finalMark && kingAlive) {
      /* 왕 소환 완료 */
      st.bossDone.final = true; st.final = true; st.kingSpawned = true;
      S.bossT = 9999;
    } else if (finalMark && bossAlive) {
      S.bossT = 9999;
    } else {
      /* 원본 2분 주기 보스 타이머 차단 — 클래식 스케줄만 (외부 강제 bossT ≤ 7 은 존중: 게이트·디버그) */
      if (S.bossT > 7) S.bossT = 9999;
    }
    return st;
  }

  function postUpdate() {
    if (!config.enabled) return;
    var AR = W.arcade; if (!AR || AR.active !== 'survival') return;
    var S = AR.sv; if (!S) return;
    var st = S._vsClassic; if (!st) return;
    st.lastT = S.t;
    if (S.over) { if (!st.finished) st.finished = true; return; }
    if (S.timeUp && S.boss && S.boss.alive && S.boss.bossFinal) { st.final = true; st.kingSpawned = true; if (!st.bossDone.final) st.bossDone.final = true; }
  }

  /* ================================================================
   * ③ 보물상자 1/3/5 룰렛 — W.arcadeChestSpin 래핑
   *   원본의 보상 처리·부가효과·진화 판정을 그대로 쓰되, spins 만 클래식 1/3/5 롤로 고정.
   * ================================================================ */
  function callWithRandomSequence(seq, fn) {
    var MR = Math.random, i = 0, orig = MR;
    var wrapped = function () { return i < seq.length ? seq[i++] : orig(); };
    try { Math.random = wrapped; return fn(); }
    finally { Math.random = orig; }
  }

  function classicChestSpin(prev, ctx, args) {
    var S = W.arcade && W.arcade.sv;
    if (!S || !S.chest || S.over || S.paused !== 'chest') return prev.apply(ctx, args);
    var st = getSt(S);
    var luck = vsLuck(S);
    var count = rollChestCount(luck, Math.random);
    stats.lastRoll = { count: count, luck: luck };
    var res;
    if (count === 3) {
      S.chest.jackpot = true;   /* 원본 → spins 3 (진화 조건 충족 시 진화 확정) */
      res = prev.apply(ctx, args);
    } else {
      /* 원본 첫 Math.random() = spins 분기(5개: <0.12) · 두 번째 = 진화 확률(0.25) */
      S.chest.jackpot = false;
      var seq = count === 5 ? [0.01, 0.01] : [0.5];
      res = callWithRandomSequence(seq, function () { return prev.apply(ctx, args); });
    }
    if (res) {
      /* 방어적 정규화 — 반환 spins · rewards 길이 = 롤 값 */
      if (count === 1 && res.spins !== 1) {
        res.spins = 1; res.jackpot = false; res.rewards = (res.rewards || []).slice(0, 1);
        if (S.lastChest) { S.lastChest.spins = 1; S.lastChest.rewards = res.rewards.slice(); }
      }
      res.classic = true; res.luck = luck;
      if (S.lastChest) { S.lastChest.classic = true; S.lastChest.luck = luck; }
    }
    stats.chestRolls[count] = (stats.chestRolls[count] || 0) + 1;
    return res;
  }

  /* ================================================================
   * DOM — #vsSlots (6+6) · #vsWaveChip · #svDraft / #svChest 스킨 클래스
   * ================================================================ */
  function ensureDom(play, hud, doc) {
    var wrap = doc.getElementById('vsSlots');
    if (!wrap) {
      wrap = doc.createElement('div');
      wrap.id = 'vsSlots';
      wrap.className = 'vs-slots';
      wrap.setAttribute('aria-label', '무기 6칸 · 패시브 6칸');
      var grid = doc.createElement('div');
      grid.id = 'vsSlotGrid'; grid.className = 'vs-slot-grid';
      wrap.appendChild(grid);
      var chip = doc.createElement('div');
      chip.id = 'vsWaveChip'; chip.className = 'vs-wavebar'; chip.setAttribute('aria-live', 'polite');
      wrap.appendChild(chip);
    }
    /* 실제 게임: v59 슬림 HUD(#v59Hud) 안으로 — 게임 HUD 가 숨으면 함께 숨음 */
    var host = doc.getElementById('v59Hud');
    if (host && play && play.contains && play.contains(host)) {
      if (wrap.parentNode !== host) host.appendChild(wrap);
    } else if (hud && wrap.parentNode !== hud) {
      hud.appendChild(wrap);
    }
    return wrap;
  }

  function decorateDraft(doc, sv) {
    var draft = doc.getElementById('svDraft'); if (!draft) return;
    draft.classList.add('vs-draft');
    if (!(sv.paused === 'draft' && sv.draft)) return;
    var head = draft.querySelector('.svd-head');
    if (head) {
      var lvb = head.querySelector('.vs-draft-lv');
      if (!lvb) { lvb = doc.createElement('i'); lvb.className = 'vs-draft-lv'; head.appendChild(lvb); }
      var lt = 'Lv.' + (sv.lvl || 1);
      if (lvb.textContent !== lt) lvb.textContent = lt;
    }
    var cards = draft.querySelectorAll('#svDraftCards .sv-card');
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i], c = sv.draft[i]; if (!c) continue;
      var kind = c.kind === 'pup' ? 'passive' : (c.kind === 'evo' ? 'evo' : 'weapon');
      el.setAttribute('data-vs-kind', kind);
      var lvM = /Lv\.\s*(\d+)/.exec(String(c.title || ''));
      var badge = kind === 'evo' ? '진화!' : ('Lv.' + (lvM ? lvM[1] : '1'));
      var tag = el.querySelector('.vs-lvb');
      if (!tag) { tag = doc.createElement('i'); tag.className = 'vs-lvb'; el.insertBefore(tag, el.firstChild); }
      if (tag.textContent !== badge) tag.textContent = badge;
      if (tag.getAttribute('data-kind') !== kind) tag.setAttribute('data-kind', kind);
    }
  }

  function vsRender(sv) {
    if (!sv) return;
    var doc = (typeof document !== 'undefined') ? document : null; if (!doc) return;
    var play = doc.getElementById('arcadePlay');
    if (play) play.classList.add('vs-classic');
    var hud = doc.getElementById('survivalHud');
    var wrap = ensureDom(play, hud, doc);
    /* ② 6+6 슬롯 */
    var grid = doc.getElementById('vsSlotGrid');
    if (grid) {
      var model = slotModel(sv);
      var html = slotHtml(model);
      if (wrap._vsLast !== html) { wrap._vsLast = html; grid.innerHTML = html; }
    }
    /* ④ 웨이브 전환 칩 */
    var chip = doc.getElementById('vsWaveChip');
    var S = W.arcade && W.arcade.sv, st = S && S._vsClassic, c = st && st.chip;
    var now = nowMs();
    var blocked = !!(sv.over || sv.paused || sv.banner || sv.evoBanner);
    try {
      if (!blocked) {
        var bn = doc.getElementById('svBanner'), eb = doc.getElementById('svEvoBanner'), bw = doc.getElementById('svBossWarn');
        if (bn && bn.classList && bn.classList.contains('on')) blocked = true;
        if (eb && eb.classList && eb.classList.contains('on')) blocked = true;
        if (bw && bw.classList && bw.classList.contains('on')) blocked = true;
      }
    } catch (e) {}
    var show = !!(c && now < c.until && !blocked);
    if (chip) {
      if (show) {
        if (chip.textContent !== c.text) chip.textContent = c.text;
        var kk = c.kind || 'wave';
        if (chip.getAttribute('data-kind') !== kk) chip.setAttribute('data-kind', kk);
        if (chip._vsCid !== c.id) { chip._vsCid = c.id; chip.classList.remove('on'); void chip.offsetWidth; chip.classList.add('on'); }
        else if (!chip.classList.contains('on')) chip.classList.add('on');
      } else if (chip.classList.contains('on')) { chip.classList.remove('on'); }
    }
    /* ① 레벨업 카드 스킨 + Lv./태그 */
    try { decorateDraft(doc, sv); } catch (e) { logErr(e); }
    /* ③ 상자 모달 스킨 */
    var chest = doc.getElementById('svChest');
    if (chest) {
      chest.classList.add('vs-chest');
      if (sv.paused !== 'chest') chest.removeAttribute('data-count');
    }
    var offer = doc.getElementById('svOffer');
    if (offer) offer.classList.add('vs-offer');
  }

  /* AUI.svChestSpin 래핑 뒤 — 1/3/5 슬롯 릴 · ×N 배지 · 팡파르 */
  function afterChestSpinUI() {
    var doc = (typeof document !== 'undefined') ? document : null; if (!doc) return;
    var S = W.arcade && W.arcade.sv; if (!S) return;
    var last = S.lastChest; if (!last) return;
    var chest = doc.getElementById('svChest'); if (!chest) return;
    var n = Math.max(1, last.spins | 0);
    chest.classList.add('vs-chest');
    chest.removeAttribute('data-count');
    chest.classList.remove('vs-c1', 'vs-c3', 'vs-c5');
    chest.classList.add('vs-c' + n);
    chest.setAttribute('data-count', String(n));
    /* 개수 배지 */
    var mult = chest.querySelector('#vsChestMult');
    if (!mult) {
      mult = doc.createElement('div'); mult.id = 'vsChestMult'; mult.className = 'vs-chest-mult';
      var title = chest.querySelector('.svc-title');
      if (title && title.parentNode) title.parentNode.insertBefore(mult, title.nextSibling);
      else chest.insertBefore(mult, chest.firstChild);
    }
    var mtext = '×' + n + (n >= 5 ? ' 잭팟 룰렛!' : ' 룰렛!');
    if (mult.textContent !== mtext) mult.textContent = mtext;
    /* 1/3/5 슬롯 릴 재구성 */
    var reels = chest.querySelector('#svChestReels');
    if (reels) {
      var rewards = last.rewards || [];
      var html = '';
      for (var i = 0; i < n; i++) html += reelHtml(rewards[i] || { kind: 'coins' });
      var key = n + ':' + rewards.map(function (r) { return (r && r.kind) || ''; }).join(',');
      if (reels.innerHTML !== html) reels.innerHTML = html;
      reels._vsKey = key;
      reels.classList.remove('rolling');
    }
    var resEl = chest.querySelector('#svChestResult');
    if (resEl) resEl.classList.add('vs-cresult');
    /* 팡파르 — SfxJuice 있으면(예외 0), 없으면 무해 no-op */
    if (n >= 5) { juice('bossKill'); juice('upgrade'); }
    else if (n === 3) { juice('upgrade'); }
    else { juice('uiClick'); }
  }

  /* ================================================================
   * v153 통합 마감: 전용 스킨 CSS(style-v153-vs-classic.css) 1회 자동 주입
   *  — 다른 v153 독립 모듈(match-tile-skins · aqua-cafe-skins · world-hub · wardrobe)과 같은 패턴.
   *  — HTML 문서 무접촉(head 끝 CSS 순서 단언 보존) · 중복 주입 0 · 예외 0.
   * ================================================================ */
  var STYLE_ID = 'v153-vs-classic-css';
  var CSS_HREF = 'style-v153-vs-classic.css' + AV;
  function installCss() {
    try {
      var doc = (typeof document !== 'undefined') ? document : null; if (!doc) return null;
      var cur = doc.getElementById ? doc.getElementById(STYLE_ID) : null; if (cur) return cur;
      var links = doc.querySelectorAll ? doc.querySelectorAll('link[href*="style-v153-vs-classic.css"]') : [];
      if (links && links.length) { try { links[0].id = STYLE_ID; } catch (e0) {} return links[0]; }
      var head = doc.head || doc.documentElement; if (!head || !doc.createElement) return null;
      var l = doc.createElement('link'); l.id = STYLE_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
      head.appendChild(l); return l;
    } catch (e) { try { logErr(e); } catch (e2) {} return null; }
  }

  /* ================================================================
   * attach — 멱등 래핑
   * ================================================================ */
  function attach() {
    if (stats.attached) return true;
    try {
      try { installCss(); } catch (eCSS) {}
      if (typeof W.updateArcade === 'function' && !W.updateArcade._vsClassicWrapped) {
        var prevU = W.updateArcade;
        var wu = function () {
          var _dt = arguments[0];
          try { preUpdate(_dt); } catch (e) { logErr(); }
          var r = prevU.apply(this, arguments);
          try { postUpdate(); } catch (e) { logErr(); }
          return r;
        };
        wu._vsClassicWrapped = true; W.updateArcade = wu;
      }
      if (AUI && typeof AUI.renderSurvivalHud === 'function' && !AUI.renderSurvivalHud._vsClassicWrapped) {
        var prevR = AUI.renderSurvivalHud;
        var wr = function (sv) { var r = prevR.apply(this, arguments); try { vsRender(sv); } catch (e) { logErr(); } return r; };
        wr._vsClassicWrapped = true; AUI.renderSurvivalHud = wr;
      }
      if (typeof W.arcadeChestSpin === 'function' && !W.arcadeChestSpin._vsClassicWrapped) {
        var prevC = W.arcadeChestSpin;
        var wc = function () {
          try { return classicChestSpin(prevC, this, arguments); }
          catch (e) { logErr(); try { return prevC.apply(this, arguments); } catch (e2) { return null; } }
        };
        wc._vsClassicWrapped = true; W.arcadeChestSpin = wc;
      }
      if (AUI && typeof AUI.svChestSpin === 'function' && !AUI.svChestSpin._vsClassicWrapped) {
        var prevS = AUI.svChestSpin;
        var ws = function () { var r = prevS.apply(this, arguments); try { afterChestSpinUI(); } catch (e) { logErr(); } return r; };
        ws._vsClassicWrapped = true; AUI.svChestSpin = ws;
      }
      stats.attached = true;
    } catch (e) { logErr(); }
    return stats.attached;
  }

  function stateSnap() {
    var S = W.arcade && W.arcade.sv, st = S && S._vsClassic;
    var out = {
      version: VERSION, enabled: !!config.enabled, attached: stats.attached,
      errors: stats.errors, juiceErrors: stats.juiceErr, juiceCalls: stats.juice,
      runs: stats.runs, spawns: stats.spawns, swarms: stats.swarms, elites: stats.elites,
      chestRolls: { 1: stats.chestRolls[1] || 0, 3: stats.chestRolls[3] || 0, 5: stats.chestRolls[5] || 0 },
      lastRoll: stats.lastRoll, waveCount: WAVE_TABLE.length, courseSec: COURSE_SEC,
      saveKey: D.SAVE_KEY, saveVersion: D.SAVE_VERSION
    };
    if (st && S) {
      out.course = st.course; out.origMode = st.origMode; out.infinite = st.infinite;
      out.waveIdx = st.waveIdx; out.cycle = st.cycle;
      out.waveKo = (st.waveIdx >= 0 && WAVE_TABLE[st.waveIdx]) ? WAVE_TABLE[st.waveIdx].ko : null;
      out.bossDone = Object.keys(st.bossDone).filter(function (k) { return st.bossDone[k]; });
      out.final = !!st.final; out.finished = !!st.finished;
      out.chip = st.chip ? { id: st.chip.id, text: st.chip.text, kind: st.chip.kind, until: st.chip.until } : null;
      out.cfg = { hpMul: r4(S.cfg.hpMul || 0), spdMul: r4(S.cfg.spdMul || 0), spawnMul: r4(S.cfg.spawnMul || 0), gimmick: S.cfg.gimmick };
      out.cfgBase = st.cfgBase ? { hpMul: st.cfgBase.hpMul, spdMul: st.cfgBase.spdMul, spawnMul: st.cfgBase.spawnMul } : null;
      out.t = +((S.t || 0).toFixed(2)); out.survT = +((S.survT || 0).toFixed(2));
      out.mode = S.mode; out.limit = S.limit; out.timeUp = !!S.timeUp;
      out.waveSpawns = st.spawns; out.waveSwarms = st.swarms;
      out.bossActive = !!(S.boss && S.boss.alive); out.bossFinal = !!(S.boss && S.boss.bossFinal);
    }
    return out;
  }

  /* ================================================================
   * 공개 API (window.VsClassic)
   * ================================================================ */
  var VsClassic = {
    version: VERSION, name: 'VsClassic',
    COURSE_SEC: COURSE_SEC, WAVE_COUNT: WAVE_COUNT, MINUTE: MINUTE, SLOT_MAX: SLOT_MAX,
    CHIP_MS: CHIP_MS, BOSS_AT: BOSS_AT,
    WAVE_TABLE: WAVE_TABLE, CHEST_BASE: CHEST_BASE,
    courseFor: courseFor, waveIndexAt: waveIndexAt, cycleAt: cycleAt, waveAt: waveAt,
    waveScale: waveScale, applyWaveCfg: applyWaveCfg, pickRole: pickRole, rollElite: rollElite,
    bossSchedule: bossSchedule, chipText: chipText,
    chestOdds: chestOdds, rollChestCount: rollChestCount, vsLuck: vsLuck,
    slotModel: slotModel, slotHtml: slotHtml, iconUrl: iconUrl, reelHtml: reelHtml,
    STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF, installCss: installCss,
    attach: attach, state: stateSnap,
    setEnabled: function (on) { config.enabled = !!on; return config.enabled; },
    _debug: {
      stats: function () { return stats; },
      getState: function (S) { return S && S._vsClassic ? S._vsClassic : null; },
      preUpdate: preUpdate, postUpdate: postUpdate,
      afterChestSpinUI: afterChestSpinUI,
      spawnSwarm: spawnSwarm, classicChestSpin: classicChestSpin
    }
  };

  try {
    if (win) {
      win.VsClassic = VsClassic;
      try { if (!win.CPL) win.CPL = {}; win.CPL.VsClassic = VsClassic; } catch (e) {}
      attach();
    }
  } catch (e) { logErr(); }
})(window.CPL);

;

/* ─── [2/5] petland-v153-match-tile-skins.js ─── */
/* 👑 큐브 펫 랜드 v153 병렬 2 — 스위트 팡팡!(Royal Match) · 타일 트리오!(Tile Master)
   장르 정석 UI 스킨 & 특수 재미 강화 (독립 확장 모듈 · 기존 파일 무접촉 · SAVE_KEY/SAVE_VERSION 불변)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 1) 스위트 팡팡!  `#arcadePlay[data-game="match3"]`  (style-v153-match-tile-skins.css 와 1:1)
        · 로열 딥블루(#142B6B) + 앤티크 골드(#C9A34E) 리본 헤더(#v153M3Ribbon) ·
          남은 이동수 골드 배지 · 별 1/2/3 진행 게이지(#v153M3Stars · W.match3State 점수/별 컷)
        · 우드/골드 보드 프레임(100% 불투명 · 평면 링/라인원 0) — CSS 전용
        · 하단 둥근 3D 스타일 부스터 독(#v153M3Dock): 망치 · 가로 로켓 · 세로 로켓 · 미러볼
            - 스테이지마다 충전(3/2/2/1) · 버튼 탭 → 보드 칸 탭 → W.match3Debug.resolve(Set) 로
              실제 제거(망치=1칸 · 가로 로켓=한 행 · 세로 로켓=한 열 · 미러볼=같은 간식 전부)
            - resolve 는 Promise(연쇄) — 진행 중 busy 잠금 · runId 가드 · 예외 0
        · window.MatchTileSkins.showM3Combo(chain) — 콤보/특수 매치 팝 배지 + SfxJuice.match(chain)
            - SfxJuice 가 없거나/함수가 아니거나/던져도 예외 0 (try/catch)
   ■ 2) 타일 트리오!  `#arcadePlay[data-game="tileking"]`
        · 따뜻한 내추럴 우드 & 아이보리 젠 톤 — CSS 전용
        · 7슬롯 우드 트레이 홈(groove) 입체 오버레이(#v153TkOverlay) — W.tileState() 의
          geom/trayRects 로 캔버스 트레이 위에 % 로 정렬 (pointer-events:none → 캔버스 탭 방해 0)
        · 슬롯 6/7(trayFree === 1) 위험 시 빨간 테두리 펄스 + "위험! 1칸 남음" 미니 배지
          (trayFree 가 2 이상이 되는 순간 같은 tick 에서 즉시 해제)
        · 하단 부스터 우드 버튼 통일 + 힌트(#v153TkHint) — 같은 간식 3개 완성 후보를 황금 사각
          마크(.v153-tk-hint-mark)로 강조 (2초 자동 해제 · 다시 누르면 해제)
   ■ 3) 가로모드/세로모드 안전 — landscape(max-height 660)에서 리본·독·게이지 숨김 (CSS max-height 가드)
   ■ 4) v160 병렬 7 — 스위트 팡팡! 모던 캔디 리뉴얼 + 타일 트리오! 완치
        · 스위트 팡팡! 은 CSS 전면 교체(밝은 웜크림/화이트 카드 + 파스텔 포인트 1톤 #FF7B9C)
        · 타일 트리오! 상단 FEVER 바·경고 알약을 캔버스 → DOM 밴드(#v160TkTop, 고정 52px)로 이동
          (세로 모드: row1 S.1·칩 / row2 ← ▾ · 01:16 / row3 FEVER·경고 → 타이머↔FEVER↔점수 겹침 0px²)
        · `빈칸 N` 배지를 캔버스 → DOM 필(.v160-tk-free · 임시 5칸 왼쪽 행 중앙)로 이동
        · 캔버스는 root.__TK_V160_DOM_TOP / root.__TK_V160_DOM_FREE 가 켜지면 해당 그림을 건너뛴다
   ■ 공개 API — window.MatchTileSkins (별칭 CPL.MatchTileSkins · CPL.V153MatchTileSkins)
        installCss · boot · shutdown · tick · decorateMatch3 · decorateTileking · leaveGame
        showM3Combo(chain, opts) · clearM3Combo · computeM3Stars
        armM3Booster · fireM3Booster · boosterCells · getM3Charges · resetM3Charges
        traySlotsPct · dangerAnchorPct · tkDanger · tkHintSet · toggleTilekingHint · clearTilekingHint
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var doc = root.document;
var VERSION = 153;
var CSS_ID = 'v153-match-tile-skins-css';
var CSS_HREF = 'style-v153-match-tile-skins.css?v=174';
var DANGER_TEXT = '위험! 1칸 남음';

var M3_BOOSTERS = [
  { kind: 'hammer', ko: '망치', img: 'assets/artpack/boosters-a/puzzle_hammer.webp?v=54', charges: 3 },
  { kind: 'row', ko: '가로 로켓', img: 'assets/artpack/boosters-a/row_rocket.webp?v=54', charges: 2 },
  { kind: 'col', ko: '세로 로켓', img: 'assets/artpack/boosters-a/column_rocket.webp?v=54', charges: 2 },
  { kind: 'mirror', ko: '미러볼', img: 'assets/artpack/boosters-a/rainbow_gem.webp?v=54', charges: 1 }
];
var TILEKING_HINT_IMG = 'assets/artpack/boosters-b/tidy_hint.webp?v=54';
var TILEKING_SLOT_COUNT = 7;
var TILEKING_HINT_MS = 2000;
var M3_COMBO_GAP_MS = 140;

var S = {
  booted: false, timer: null, observer: null, game: null, canvasRect: null,
  m3: { stage: 0, charges: {}, armed: null, comboKey: '', comboT: 0, comboTimer: null },
  tk: { hintOn: false, hintUntil: 0, hintIds: null, layoutKey: '', marksKey: '', danger: false, warn: false, chain: false, filled: -1, freeLast: -1, freePos: '', feverKey: '', warnKey: '', topOn: null },
  stats: { m3Decorated: 0, tkDecorated: 0, combos: 0, sfxCalls: 0, sfxErrors: 0, boosterFires: 0, dangerOn: 0, dangerOff: 0, warnOn: 0, hints: 0, errors: 0 }
};

function nowMs() { try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function round2(v) { return Math.round(v * 100) / 100; }
function copy(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
function byId(id) { return doc ? doc.getElementById(id) : null; }
function getW() { var C = root.CPL = root.CPL || {}; return C.W || (C.W = {}); }
function getM3() { try { var W = getW(); return (W.arcade && W.arcade.m3) || null; } catch (e) { return null; } }
function getTileState() { try { var W = getW(); return (typeof W.tileState === 'function') ? W.tileState() : null; } catch (e) { return null; } }
function getMatch3State() { try { var W = getW(); return (typeof W.match3State === 'function') ? W.match3State() : null; } catch (e) { return null; } }
function isLandscape() { try { if (root.matchMedia && root.matchMedia('(orientation: landscape)').matches) return true; } catch (e) {} try { return !!(doc && doc.documentElement && doc.documentElement.classList.contains('is-landscape')); } catch (e) { return false; } }
function markTkDirty() { try { var C = root.CPL || {}; var V = C.D && C.D.V96; var R = V && V.rt; if (R && R.G && R.G.id === 'tileking') R.G._dirty = true; } catch (e) {} }

/* ================================================================ 0) CSS 주입 (index.html 무접촉) */
function installCss(d) {
  d = d || doc; if (!d) return null;
  var head = d.head || d.documentElement; if (!head) return null;
  var cur = d.getElementById(CSS_ID); if (cur) return cur;
  var links = d.querySelectorAll ? d.querySelectorAll('link[href*="style-v153-match-tile-skins.css"]') : [];
  if (links && links.length) { try { links[0].id = CSS_ID; } catch (e) {} return links[0]; }
  if (!d.createElement) return null;
  var l = d.createElement('link');
  l.id = CSS_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
  head.appendChild(l);
  return l;
}

/* ================================================================ 1) 스위트 팡팡! — 별 게이지 · 부스터 · 콤보 팝 */
function computeM3Stars(score, star1, star2, star3) {
  score = +score || 0; star1 = +star1 || 0; star2 = +star2 || 0; star3 = +star3 || 0;
  var earned = 0;
  if (star3 > 0 && score >= star3) earned = 3;
  else if (star2 > 0 && score >= star2) earned = 2;
  else if (star1 > 0 && score >= star1) earned = 1;
  var pct = star3 > 0 ? Math.max(0, Math.min(100, Math.round(score / star3 * 100))) : 0;
  return { earned: earned, pct: pct, star1: star1, star2: star2, star3: star3 };
}

function resetM3Charges() {
  S.m3.charges = {};
  for (var i = 0; i < M3_BOOSTERS.length; i++) S.m3.charges[M3_BOOSTERS[i].kind] = M3_BOOSTERS[i].charges;
  return copy(S.m3.charges);
}
resetM3Charges();

function boosterCells(kind, idx, m3) {
  m3 = m3 || getM3();
  if (!m3 || !m3.grid || idx == null) return [];
  idx = idx | 0;
  var g = m3.grid, total = g.length, N = Math.round(Math.sqrt(total));
  if (!(N > 0) || N * N !== total) return [];
  if (idx < 0 || idx >= total || !g[idx]) return [];
  var i, out = [];
  if (kind === 'hammer') { out.push(idx); }
  else if (kind === 'row') { var r = Math.floor(idx / N); for (i = 0; i < N; i++) if (g[r * N + i]) out.push(r * N + i); }
  else if (kind === 'col') { var c = idx % N; for (i = 0; i < N; i++) if (g[i * N + c]) out.push(i * N + c); }
  else if (kind === 'mirror') { var t = g[idx].t; for (i = 0; i < total; i++) if (g[i] && g[i].t === t) out.push(i); }
  return out;
}

function decorateMatch3() {
  if (!doc) return false;
  var ap = byId('arcadePlay'); if (!ap) return false;
  if (!ap.classList.contains('v153-m3')) ap.classList.add('v153-m3');
  if (ap.classList.contains('v153-tk')) ap.classList.remove('v153-tk');
  /* 로열 리본 배경 */
  if (!byId('v153M3Ribbon')) {
    var rib = doc.createElement('div'); rib.id = 'v153M3Ribbon'; rib.className = 'v153-m3-ribbon'; rib.setAttribute('aria-hidden', 'true');
    ap.appendChild(rib); S.stats.m3Decorated++;
  }
  /* 별 1/2/3 진행 게이지 — v59Hud 안 (HUD 가 아직 없으면 다음 tick 에 다시 시도) */
  var hud = byId('v59Hud');
  if (hud && hud.getAttribute('data-game') === 'match3' && !byId('v153M3Stars')) {
    var st = doc.createElement('div'); st.id = 'v153M3Stars'; st.className = 'v153-m3-stars'; st.setAttribute('role', 'img');
    st.setAttribute('aria-label', '별 0/3 · 진행 0%');
    st.innerHTML = '<i class="v153-m3-star">★</i><i class="v153-m3-star">★</i><i class="v153-m3-star">★</i>' +
      '<span class="v153-m3-star-track"><i></i></span>';
    hud.appendChild(st);
  }
  /* 하단 부스터 독 */
  var mh = byId('match3Hud');
  if (mh) {
    if (!byId('v153M3Dock')) {
      var dock = doc.createElement('div'); dock.id = 'v153M3Dock'; dock.className = 'v153-m3-dock';
      dock.setAttribute('role', 'group'); dock.setAttribute('aria-label', '로열 부스터');
      var html = '';
      for (var i = 0; i < M3_BOOSTERS.length; i++) {
        var b = M3_BOOSTERS[i];
        html += '<button type="button" class="v153-m3-booster v153-m3-bs-' + b.kind + '" data-m3-booster="' + b.kind + '"' +
          ' aria-label="' + b.ko + ' 부스터" aria-pressed="false">' +
          '<span class="v153-m3-bs-ico" aria-hidden="true"><img src="' + b.img + '" alt="" draggable="false"></span>' +
          '<b class="v153-m3-bs-count">' + b.charges + '</b></button>';
      }
      dock.innerHTML = html;
      dock.addEventListener('click', onDockClick);
      mh.appendChild(dock);
    }
    var board = byId('m3Board');
    if (board && !board._v153Bound) {
      board._v153Bound = true;
      board.addEventListener('pointerdown', onBoardPointerDown, true);
      board.addEventListener('click', onBoardClick, true);
    }
  }
  return true;
}

function onDockClick(e) {
  var btn = e && e.target && e.target.closest ? e.target.closest('[data-m3-booster]') : null; if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  var kind = btn.getAttribute('data-m3-booster');
  armM3Booster(kind === S.m3.armed ? null : kind);
}

function armM3Booster(kind) {
  var m3 = getM3();
  if (!m3 || !m3.active || m3.over || m3.busy) kind = null;
  if (kind && !(S.m3.charges[kind] > 0)) kind = null;
  S.m3.armed = kind || null;
  var dock = byId('v153M3Dock');
  if (dock) {
    dock.classList.toggle('armed', !!S.m3.armed);
    var bs = dock.querySelectorAll('[data-m3-booster]');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-m3-booster') === S.m3.armed;
      bs[i].classList.toggle('armed', on);
      bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  return S.m3.armed;
}

function onBoardPointerDown(e) {
  if (!S.m3.armed) return;
  var cell = e && e.target && e.target.closest ? e.target.closest('.m3-cell') : null; if (!cell) return;
  e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  var kind = S.m3.armed; armM3Booster(null);
  fireM3Booster(kind, +cell.getAttribute('data-idx'));
}
function onBoardClick(e) {
  if (!S.m3.armed || e.detail !== 0) return;
  var cell = e && e.target && e.target.closest ? e.target.closest('.m3-cell') : null; if (!cell) return;
  e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  var kind = S.m3.armed; armM3Booster(null);
  fireM3Booster(kind, +cell.getAttribute('data-idx'));
}

function fireM3Booster(kind, idx) {
  var W = getW(); var m3 = (W.arcade && W.arcade.m3) || null; var dbg = W.match3Debug;
  if (!m3 || !m3.active || m3.over || m3.busy || !dbg || typeof dbg.resolve !== 'function') return false;
  if (!(S.m3.charges[kind] > 0)) return false;
  var cells = boosterCells(kind, idx, m3);
  if (!cells.length) return false;
  var runId = m3.runId;
  S.m3.charges[kind] = S.m3.charges[kind] - 1; S.stats.boosterFires++;
  updateM3Dock();
  m3.busy = true;
  var done = function () {
    if (m3.runId === runId) {
      m3.busy = false;
      try { if (typeof dbg.render === 'function') dbg.render(); } catch (e) { S.stats.errors++; }
      /* 부스터로 목표를 전부 채웠으면 게임 자신의 승리 판정 경로(유효한 수 교환 → goalsDone → match3Win)로 넘긴다 */
      try {
        var W2 = getW();
        var st = (typeof W2.match3State === 'function') ? W2.match3State() : null;
        var rescueDone = !m3.rescue || ((m3.rescue.freed || 0) >= (m3.rescue.need || 0));
        if (st && st.active && !st.over && !st.busy && st.goalsDone && rescueDone &&
            typeof W2.match3FindMove === 'function' && typeof dbg.swapPair === 'function') {
          var pair = W2.match3FindMove();
          if (pair && pair.length === 2) S.stats.winHandoffs = (S.stats.winHandoffs || 0) + 1;
          if (pair && pair.length === 2) { try { dbg.swapPair(pair[0], pair[1]); } catch (e2) { S.stats.errors++; } }
        }
      } catch (e3) {}
    }
    updateM3Dock();
  };
  try {
    try { m3.lastSwap = null; } catch (e0) {}
    var p = dbg.resolve(new Set(cells));
    if (p && typeof p.then === 'function') p.then(done, function () { S.stats.errors++; done(); });
    else done();
  } catch (e) { S.stats.errors++; done(); }
  return true;
}

function updateM3Dock() {
  var dock = byId('v153M3Dock'); if (!dock) return;
  var st = getMatch3State();
  var stage = st && (st.stage | 0);
  if (stage > 0 && stage !== S.m3.stage) { S.m3.stage = stage; resetM3Charges(); }
  var bs = dock.querySelectorAll('[data-m3-booster]');
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i]; var kind = b.getAttribute('data-m3-booster'); var n = S.m3.charges[kind] | 0;
    var c = b.querySelector('.v153-m3-bs-count'); if (c && c.textContent !== String(n)) c.textContent = String(n);
    b.classList.toggle('empty', !(n > 0));
    try { b.disabled = !(n > 0); } catch (e) {}
    if (S.m3.armed !== kind && b.classList.contains('armed')) b.classList.remove('armed');
  }
}

function updateM3Stars() {
  var stEl = byId('v153M3Stars'); if (!stEl) return null;
  var state = getMatch3State(); if (!state) return null;
  var score = +state.score || 0;
  var star2 = +state.star2 || 0, star3 = +state.star3 || 0, star1 = 0;
  try {
    var W = getW(); var dbg = W.match3Debug;
    var cfg = (dbg && typeof dbg.stageCfg === 'function') ? dbg.stageCfg(state.stage) : null;
    if (cfg && cfg.star1) star1 = +cfg.star1;
  } catch (e) { star1 = 0; }
  if (!star1) star1 = star2 ? Math.round(star2 / 1.15) : (star3 ? Math.round(star3 / 1.55) : 0);
  var res = computeM3Stars(score, star1, star2, star3);
  stEl.setAttribute('data-stars', String(res.earned));
  stEl.setAttribute('data-pct', String(res.pct));
  stEl.setAttribute('aria-label', '별 ' + res.earned + '/3 · 진행 ' + res.pct + '%');
  var stars = stEl.querySelectorAll ? stEl.querySelectorAll('.v153-m3-star') : [];
  for (var i = 0; i < stars.length; i++) stars[i].classList.toggle('on', i < res.earned);
  var fill = stEl.querySelector ? stEl.querySelector('.v153-m3-star-track i') : null;
  if (fill && fill.style.width !== res.pct + '%') fill.style.width = res.pct + '%';
  return res;
}

function m3ComboPos(hud, opts) {
  if (opts && opts.x != null && opts.y != null) return { x: +opts.x, y: +opts.y };
  var board = byId('m3Board');
  try {
    if (board && hud && board.getBoundingClientRect && hud.getBoundingClientRect) {
      var br = board.getBoundingClientRect(), hr = hud.getBoundingClientRect();
      if (br.width > 10 && hr.width > 10) {
        return { x: Math.round(br.left - hr.left + br.width / 2), y: Math.max(18, Math.round(br.top - hr.top - 17)) };
      }
    }
  } catch (e) {}
  var w = (hud && hud.clientWidth) || 390, h = (hud && hud.clientHeight) || 700;
  return { x: Math.round(w / 2), y: h >= 300 ? 140 : Math.round(h * 0.3) };
}

/* 콤보/특수 매치 팝 배지 + SfxJuice.match 안전 연동 */
function showM3Combo(chain, opts) {
  opts = opts || {};
  chain = Math.max(1, chain | 0);
  /* ① SfxJuice — 전역/함수/예외 전부 안전 */
  try {
    var sj = root.SfxJuice;
    if (sj && typeof sj.match === 'function') {
      S.stats.sfxCalls++;
      try { sj.match(chain); } catch (e2) { S.stats.sfxErrors = (S.stats.sfxErrors || 0) + 1; }
    }
  } catch (e) { S.stats.sfxErrors = (S.stats.sfxErrors || 0) + 1; }
  /* ② 배지 — 스위트 팡팡! 활성 중일 때만 */
  var ap = byId('arcadePlay');
  if (!ap || ap.getAttribute('data-game') !== 'match3') return null;
  var hud = byId('match3Hud'); if (!hud) return null;
  var now = nowMs(); var key = 'c' + chain;
  if (S.m3.comboKey === key && now - S.m3.comboT < M3_COMBO_GAP_MS) return null;
  S.m3.comboKey = key; S.m3.comboT = now;
  var layer = hud.querySelector('.v153-m3-combo-layer');
  if (!layer) { layer = doc.createElement('div'); layer.className = 'v153-m3-combo-layer'; layer.setAttribute('aria-hidden', 'true'); hud.appendChild(layer); }
  try { var olds = layer.querySelectorAll('.v153-m3-combo'); for (var i = 0; i < olds.length; i++) olds[i].remove(); } catch (e) {}
  var el = doc.createElement('div');
  el.className = 'v153-m3-combo v153-m3-combo-c' + Math.min(6, chain);
  el.setAttribute('role', 'status'); el.setAttribute('data-chain', String(Math.min(9, chain)));
  var label = chain <= 1 ? '매치!' : ('콤보 ×' + chain);
  var sub = chain >= 5 ? '로열 버스트!' : chain >= 3 ? '연쇄 폭발!' : '';
  el.innerHTML = '<b>' + label + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
  var pos = m3ComboPos(hud, opts);
  el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  layer.appendChild(el);
  S.stats.combos++;
  if (S.m3.comboTimer) { try { root.clearTimeout(S.m3.comboTimer); } catch (e) {} S.m3.comboTimer = null; }
  var dur = opts.duration != null ? Math.max(0, +opts.duration) : 760;
  S.m3.comboTimer = root.setTimeout(function () {
    S.m3.comboTimer = null;
    try { el.remove(); } catch (e) {}
    if (layer && layer.parentNode && (!layer.children || !layer.children.length)) { try { layer.remove(); } catch (e) {} }
    if (S.m3._comboEl === el) S.m3._comboEl = null;
  }, dur);
  S.m3._comboEl = el;
  return el;
}

function clearM3Combo() {
  if (S.m3.comboTimer) { try { root.clearTimeout(S.m3.comboTimer); } catch (e) {} S.m3.comboTimer = null; }
  try { var layers = doc.querySelectorAll('.v153-m3-combo-layer'); for (var i = 0; i < layers.length; i++) layers[i].remove(); } catch (e) {}
  S.m3._comboEl = null; S.m3.comboKey = ''; S.m3.comboT = 0;
}

/* ================================================================ 2) 타일 트리오! — 우드 트레이 홈 · 6/7 위험 · 힌트 */
function decorateTileking() {
  if (!doc) return false;
  var ap = byId('arcadePlay'); if (!ap) return false;
  if (!ap.classList.contains('v153-tk')) ap.classList.add('v153-tk');
  if (ap.classList.contains('v153-m3')) ap.classList.remove('v153-m3');
  var rootEl = byId('tileHud');
  if (rootEl && !byId('v153TkHint')) {
    var items = rootEl.querySelector('.v96-tkitems');
    if (items) {
      var btn = doc.createElement('button');
      btn.type = 'button'; btn.id = 'v153TkHint'; btn.className = 'v96-tkbtn hint v153-tk-hint';
      btn.setAttribute('aria-label', '힌트'); btn.setAttribute('data-v153-hint', '1');
      btn.innerHTML = '<span class="tk-ico" aria-hidden="true"><img class="tk-img" src="' + TILEKING_HINT_IMG + '" alt="" draggable="false"></span>';
      btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleTilekingHint(); });
      items.appendChild(btn);
    }
  }
  if (!byId('v153TkOverlay')) {
    var ov = doc.createElement('div'); ov.id = 'v153TkOverlay'; ov.className = 'v153-tk-overlay'; ov.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < TILEKING_SLOT_COUNT; i++) html += '<i class="v153-tk-slot" data-slot="' + i + '"></i>';
    html += '<div class="v153-tk-hintlayer"></div><div class="v153-tk-danger" id="v153TkDanger" role="status">' + DANGER_TEXT + '</div>';
    html += '<div class="v160-tk-free" id="v160TkFree" role="status">빈칸 ' + TILEKING_SLOT_COUNT + '</div>';
    ov.innerHTML = html;
    ap.appendChild(ov);
    S.stats.tkDecorated++;
  } else if (!byId('v160TkFree')) {
    var ov0 = byId('v153TkOverlay'); if (ov0) { var fe = doc.createElement('div'); fe.className = 'v160-tk-free'; fe.id = 'v160TkFree'; fe.setAttribute('role', 'status'); fe.textContent = '빈칸 ' + TILEKING_SLOT_COUNT; ov0.appendChild(fe); }
  }
  /* v160: 상단 DOM 밴드 (FEVER 바 + 경고 알약) — #v59Hud 안. 캔버스 상단 그리기는 세로 모드에서 끈다 */
  var vh = byId('v59Hud');
  if (vh && !byId('v160TkTop')) {
    var top = doc.createElement('div'); top.id = 'v160TkTop'; top.className = 'v160-tk-top'; top.setAttribute('aria-hidden', 'true');
    top.innerHTML = '<div class="v160-tk-fever" id="v160TkFever" hidden><em>FEVER</em><span class="v160-tk-fever-track"><i id="v160TkFeverFill"></i></span><b id="v160TkFeverTxt">0%</b></div>' +
      '<div class="v160-tk-warn" id="v160TkWarn">빈칸 2칸! 같은 3개를 모으세요</div>';
    vh.appendChild(top);
  }
  /* 캔버스 그리기 스위치 — 세로 모드에서만 상단 밴드를 DOM 이 담당 (가로 모드는 기존 캔버스 레이아웃 유지) */
  var wantTop = !isLandscape();
  root.__TK_V160_DOM_FREE = true;
  if (root.__TK_V160_DOM_TOP !== wantTop) { root.__TK_V160_DOM_TOP = wantTop; markTkDirty(); }
  S.tk.layoutKey = ''; S.tk.marksKey = ''; S.tk.filled = -1; S.tk.freePos = ''; S.tk.feverKey = ''; S.tk.warnKey = '';
  return true;
}

function traySlotsPct(state, H) {
  var g = state && state.geom ? state.geom : null; var rects = state && state.trayRects ? state.trayRects : null;
  if (!g || !rects || !rects.length) return [];
  H = +H || +g.H || 788;
  var Kt = +g.Kt || 1.16, tx = +g.tx || 0, ty = +g.ty || 0;
  var out = [];
  for (var i = 0; i < rects.length; i++) {
    var r = rects[i];
    out.push({
      left: round2((tx + Kt * r.x) / 420 * 100),
      top: round2((ty + Kt * r.y) / H * 100),
      width: round2(Kt * r.w / 420 * 100),
      height: round2(Kt * r.h / H * 100)
    });
  }
  return out;
}
function dangerAnchorPct(state, H) {
  var g = state && state.geom ? state.geom : null; var rects = state && state.trayRects ? state.trayRects : null;
  if (!g || !rects || !rects.length) return { left: 50, top: 0 };
  H = +H || +g.H || 788;
  var Kt = +g.Kt || 1.16, tx = +g.tx || 0, ty = +g.ty || 0;
  var r0 = rects[0], rN = rects[rects.length - 1];
  var x0 = Math.min(r0.x, rN.x), x1 = Math.max(r0.x + r0.w, rN.x + rN.w);
  var cx = tx + Kt * (x0 + x1) / 2, topY = ty + Kt * r0.y;
  return { left: round2(cx / 420 * 100), top: round2(topY / H * 100) };
}
function tkDanger(state) {
  return !!(state && state.active && !state.over && state.trayFree === 1);
}
/* v162: 5/7 주의(빈칸 2) ↔ 6/7 위험(빈칸 1) 단계 구분 — 주의는 앰버(is-warn) · 위험은 레드(is-danger) */
function tkTrayFree(state) {
  if (!state) return TILEKING_SLOT_COUNT;
  return state.trayFree != null ? (state.trayFree | 0) : (TILEKING_SLOT_COUNT - ((state.tray && state.tray.length) || 0));
}
function tkWarn(state) {
  return !!(state && state.active !== false && !state.over && tkTrayFree(state) === 2);
}

function tkHintSet(state) {
  if (!state || !state.tileRects || !state.tileRects.length) return null;
  var tray = state.tray || []; var cnt = {};
  for (var i = 0; i < tray.length; i++) cnt[tray[i]] = (cnt[tray[i]] || 0) + 1;
  var freeByType = {}; var order = [];
  for (var k = 0; k < state.tileRects.length; k++) {
    var tr = state.tileRects[k]; var key = tr.type;
    if (!freeByType[key]) { freeByType[key] = []; order.push(key); }
    freeByType[key].push(tr);
  }
  var a, ty;
  /* 1) 트레이에 2개 — 같은 종류 1개만 집으면 3매치 완성 */
  for (a = 0; a < order.length; a++) { ty = order[a]; if ((cnt[ty] || 0) >= 2) return { type: +ty, ids: [freeByType[ty][0].id], reason: 'complete' }; }
  /* 2) 트레이에 1개 + 무료 타일 2개 — 그 두 개를 모으면 완성 */
  for (a = 0; a < order.length; a++) { ty = order[a]; if ((cnt[ty] || 0) === 1 && freeByType[ty].length >= 2) return { type: +ty, ids: [freeByType[ty][0].id, freeByType[ty][1].id], reason: 'pair' }; }
  /* 3) 트레이에 없지만 무료 타일 3개 같은 종류 */
  for (a = 0; a < order.length; a++) { ty = order[a]; if (freeByType[ty].length >= 3) return { type: +ty, ids: [freeByType[ty][0].id, freeByType[ty][1].id, freeByType[ty][2].id], reason: 'triple' }; }
  /* 4) 아무 무료 타일 */
  return { type: state.tileRects[0].type, ids: [state.tileRects[0].id], reason: 'any' };
}

function toggleTilekingHint(durationMs) {
  if (S.tk.hintOn) { clearTilekingHint(); return false; }
  var state = getTileState();
  if (!state || !state.active || state.over) return false;
  var set = tkHintSet(state); if (!set) return false;
  S.tk.hintOn = true;
  S.tk.hintUntil = nowMs() + (durationMs != null ? Math.max(0, +durationMs) : TILEKING_HINT_MS);
  S.tk.hintIds = set.ids.slice(); S.tk.marksKey = ''; S.stats.hints++;
  var btn = byId('v153TkHint'); if (btn) btn.classList.add('on');
  renderTilekingHint(state, byId('v153TkOverlay'), (state.geom && state.geom.H) || 788);
  return true;
}
function clearTilekingHint() {
  S.tk.hintOn = false; S.tk.hintIds = null; S.tk.marksKey = '';
  var layer = null; try { layer = doc.querySelector('#v153TkOverlay .v153-tk-hintlayer'); } catch (e) {}
  if (layer) layer.innerHTML = '';
  var btn = byId('v153TkHint'); if (btn) btn.classList.remove('on');
}
function renderTilekingHint(state, ov, H) {
  ov = ov || byId('v153TkOverlay'); if (!ov) return 0;
  var layer = ov.querySelector('.v153-tk-hintlayer'); if (!layer) return 0;
  var set = tkHintSet(state);
  S.tk.hintIds = set ? set.ids.slice() : [];
  H = +H || (state && state.geom && state.geom.H) || 788;
  var g = (state && state.geom) || {};
  var key = (set ? set.ids.join(',') : '') + '|' + (+g.Kx || 1) + '|' + (+g.Ky || 1) + '|' + (+g.ox || 0) + '|' + (+g.oy || 0) + '|' + H;
  if (key === S.tk.marksKey) return layer.children ? layer.children.length : 0;
  S.tk.marksKey = key;
  layer.innerHTML = '';
  if (!set) return 0;
  var Kx = +g.Kx || 1, Ky = +g.Ky || 1, ox = +g.ox || 0, oy = +g.oy || 0;
  var made = 0;
  for (var i = 0; i < set.ids.length; i++) {
    var id = set.ids[i]; var tr = null;
    for (var j = 0; j < state.tileRects.length; j++) if (state.tileRects[j].id === id) { tr = state.tileRects[j]; break; }
    if (!tr) continue;
    var lx = ox + Kx * tr.x, ly = oy + Ky * tr.y; var size = 46 * Kx;
    var m = doc.createElement('i'); m.className = 'v153-tk-hint-mark';
    m.style.left = round2((lx - size / 2) / 420 * 100) + '%';
    m.style.top = round2((ly - size / 2) / H * 100) + '%';
    m.style.width = round2(size / 420 * 100) + '%';
    m.style.height = round2(size / H * 100) + '%';
    layer.appendChild(m); made++;
  }
  return made;
}

function updateTileking() {
  var ov = byId('v153TkOverlay'); if (!ov) return null;
  var state = getTileState();
  if (!state) { hideTkOverlay(ov); return null; }
  if (!state.active || state.over) { hideTkOverlay(ov); return state; }
  var cv = doc.querySelector ? (doc.querySelector('#tileHud canvas') || doc.querySelector('#tileHud .v96-stage canvas')) : null;
  var rect = S.canvasRect || (cv && cv.getBoundingClientRect ? cv.getBoundingClientRect() : null);
  var H = (state.geom && state.geom.H) || 788;
  if (rect && rect.width > 2 && rect.height > 2) {
    ov.style.display = 'block';
    var L = Math.round(rect.left) + 'px', T = Math.round(rect.top) + 'px', Wd = Math.round(rect.width) + 'px', Ht = Math.round(rect.height) + 'px';
    if (ov.style.left !== L) ov.style.left = L; if (ov.style.top !== T) ov.style.top = T;
    if (ov.style.width !== Wd) ov.style.width = Wd; if (ov.style.height !== Ht) ov.style.height = Ht;
  }
  /* 7슬롯 우드 홈 위치 (%) */
  var slots = traySlotsPct(state, H);
  var lk = JSON.stringify(slots);
  if (lk !== S.tk.layoutKey) {
    S.tk.layoutKey = lk;
    var els = ov.querySelectorAll('.v153-tk-slot');
    for (var i = 0; i < els.length; i++) {
      var p = slots[i]; if (!p) continue;
      els[i].style.left = p.left + '%'; els[i].style.top = p.top + '%';
      els[i].style.width = p.width + '%'; els[i].style.height = p.height + '%';
    }
    var badge = byId('v153TkDanger');
    if (badge) { var a = dangerAnchorPct(state, H); badge.style.left = a.left + '%'; badge.style.top = a.top + '%'; }
  }
  /* 채워진 슬롯 표기 */
  var filled = TILEKING_SLOT_COUNT - (state.trayFree != null ? state.trayFree : (state.tray ? state.tray.length : 0));
  if (filled !== S.tk.filled) {
    S.tk.filled = filled;
    var sl = ov.querySelectorAll('.v153-tk-slot');
    for (var k = 0; k < sl.length; k++) sl[k].classList.toggle('is-filled', k < filled);
  }
  /* 6/7 위험 — trayFree === 1 일 때만, 2 이상이면 같은 tick 에서 즉시 해제 */
  var danger = tkDanger(state);
  var warn2 = tkWarn(state);
  if (warn2 !== S.tk.warn || danger !== S.tk.danger || danger !== ov.classList.contains('is-danger')) {
    S.tk.warn = warn2; S.tk.danger = danger;
    ov.classList.toggle('is-danger', danger);
    /* v162: 5/7 주의 = 앰버 is-warn (6/7 is-danger 와 동시에 켜지지 않는다) */
    ov.classList.toggle('is-warn', !danger && warn2);
    ov.setAttribute('data-tray-level', danger ? 'danger' : (warn2 ? 'warn' : 'safe'));
    ov.setAttribute('data-tray-free', String(state.trayFree));
    var bd = byId('v153TkDanger'); if (bd) bd.classList.toggle('on', danger);
    if (danger) S.stats.dangerOn++; else S.stats.dangerOff++;
    if (!danger && warn2) S.stats.warnOn = (S.stats.warnOn || 0) + 1;
  }
  var lvl = danger ? 'danger' : (warn2 ? 'warn' : 'safe');
  if (ov.getAttribute('data-tray-level') !== lvl) ov.setAttribute('data-tray-level', lvl);
  /* v162: 3연속 매치 체인 — 트레이 슬롯 부드러운 반짝임(is-chain), 콤보 창이 끝나면 즉시 해제 */
  var chain = !!(state.combo && state.combo >= 3);
  if (chain !== S.tk.chain) { S.tk.chain = chain; ov.classList.toggle('is-chain', chain); }
  /* 힌트 마크 */
  if (S.tk.hintOn) {
    if (nowMs() > S.tk.hintUntil) clearTilekingHint();
    else renderTilekingHint(state, ov, H);
  }
  /* v160: 상단 FEVER 바·경고 알약(DOM) · 빈칸 N 필 정렬 */
  try { updateTkTop(state); updateTkFree(state, ov); } catch (e) { S.stats.errors++; }
  return state;
}

/* v160: 타일 트리오 상단 DOM 밴드(FEVER 바 · 경고 알약) — 캔버스 대신 DOM 이라 세이프에어리어를 그대로 따른다 */
function updateTkTop(state) {
  var top = byId('v160TkTop'); if (!top) return;
  if (!state || !state.active || state.over) { resetTkTop(); return; }
  var ft = +state.feverT || 0, fp = +state.feverPts || 0;
  var pct = ft > 0 ? Math.min(100, ft / 5 * 100) : Math.max(0, Math.min(100, fp));
  var showFever = ft > 0 || fp > 0.5;
  var fEl = byId('v160TkFever'), fill = byId('v160TkFeverFill'), txt = byId('v160TkFeverTxt');
  if (fEl) {
    if (fEl.hidden === showFever) fEl.hidden = !showFever;
    if (showFever) {
      var w = (Math.round(pct * 10) / 10) + '%';
      if (fill && fill.style.width !== w) fill.style.width = w;
      var t = ft > 0 ? ('×2 · ' + ft.toFixed(1) + '초') : (Math.round(pct) + '%');
      if (txt && txt.textContent !== t) txt.textContent = t;
      fEl.classList.toggle('on', ft > 0);
    }
  }
  var free = (state.trayFree != null) ? (state.trayFree | 0) : (TILEKING_SLOT_COUNT - ((state.tray && state.tray.length) || 0));
  var wEl = byId('v160TkWarn');
  if (wEl) {
    var warnOn = free <= 2;
    var wTxt = free <= 1 ? '마지막 한 칸! 다음 타일이면 꽉 참' : '빈칸 2칸! 같은 3개를 모으세요';
    var key = warnOn ? (free + '|' + wTxt) : 'off';
    if (key !== S.tk.warnKey) {
      S.tk.warnKey = key;
      wEl.classList.toggle('on', warnOn);
      wEl.classList.toggle('warn2', warnOn && free === 2);
      wEl.classList.toggle('danger', warnOn && free <= 1);
      if (wEl.textContent !== wTxt) wEl.textContent = wTxt;
    }
  }
}
function resetTkTop() {
  var fEl = byId('v160TkFever'); if (fEl && !fEl.hidden) fEl.hidden = true;
  var wEl = byId('v160TkWarn'); if (wEl && wEl.classList.contains('on')) wEl.classList.remove('on');
  S.tk.warnKey = '';
}

/* v160: `빈칸 N` — 캔버스 배지 대신 DOM 필(임시 5칸 왼쪽 · 행 중앙 · translate(-100%,-50%)) */
function updateTkFree(state, ov) {
  var el = byId('v160TkFree'); if (!el || !ov) return;
  var free = (state.trayFree != null) ? (state.trayFree | 0) : (TILEKING_SLOT_COUNT - ((state.tray && state.tray.length) || 0));
  if (free !== S.tk.freeLast) {
    S.tk.freeLast = free;
    el.textContent = '빈칸 ' + free;
    el.classList.toggle('warn2', free <= 2 && free > 1);
    el.classList.toggle('danger', free <= 1);
  }
  var g = state.geom || null, rr = (state.raiseRects && state.raiseRects.length) ? state.raiseRects[0] : null;
  if (g && rr && g.H) {
    var Kt = +g.Kt || 1.16, tx = +g.tx || 0, ty = +g.ty || 0;
    var lx = round2(((tx + Kt * rr.x) / 420 * 100) - 1.6);
    var ly = round2((ty + Kt * (rr.y + rr.h / 2)) / g.H * 100);
    var pk = lx + '|' + ly;
    if (pk !== S.tk.freePos) { S.tk.freePos = pk; el.style.left = lx + '%'; el.style.top = ly + '%'; }
  }
}

function hideTkOverlay(ov) {
  if (ov) {
    ov.classList.remove('is-danger');
    ov.classList.remove('is-warn');
    ov.classList.remove('is-chain');
    ov.removeAttribute('data-tray-level');
    var bd = byId('v153TkDanger'); if (bd) bd.classList.remove('on');
    var hl = ov.querySelector('.v153-tk-hintlayer'); if (hl) hl.innerHTML = '';
    ov.style.display = 'none';
  }
  S.tk.danger = false; S.tk.warn = false; S.tk.chain = false; S.tk.filled = -1; S.tk.layoutKey = ''; S.tk.marksKey = '';
  S.tk.freeLast = -1; S.tk.freePos = ''; try { resetTkTop(); } catch (e) {}
  if (S.tk.hintOn) { S.tk.hintOn = false; S.tk.hintIds = null; var btn = byId('v153TkHint'); if (btn) btn.classList.remove('on'); }
}

/* ================================================================ 3) 게임 전환 · tick · boot */
function leaveGame() {
  var ap = byId('arcadePlay');
  if (ap) { if (ap.classList.contains('v153-m3')) ap.classList.remove('v153-m3'); if (ap.classList.contains('v153-tk')) ap.classList.remove('v153-tk'); }
  var ids = ['v153M3Ribbon', 'v153M3Stars', 'v153M3Dock'];
  for (var i = 0; i < ids.length; i++) { var el = byId(ids[i]); if (el && el.parentNode) el.parentNode.removeChild(el); }
  clearM3Combo();
  S.m3.armed = null; S.m3.stage = 0; resetM3Charges();
  clearTilekingHint();
  var ov = byId('v153TkOverlay'); if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  var hb = byId('v153TkHint'); if (hb && hb.parentNode) hb.parentNode.removeChild(hb);
  var tp = byId('v160TkTop'); if (tp && tp.parentNode) tp.parentNode.removeChild(tp);
  if (root.__TK_V160_DOM_TOP || root.__TK_V160_DOM_FREE) { root.__TK_V160_DOM_TOP = false; root.__TK_V160_DOM_FREE = false; markTkDirty(); }
  S.tk.danger = false; S.tk.warn = false; S.tk.chain = false; S.tk.filled = -1; S.tk.layoutKey = ''; S.tk.marksKey = ''; S.tk.hintUntil = 0;
  S.tk.freeLast = -1; S.tk.freePos = ''; S.tk.feverKey = ''; S.tk.warnKey = '';
  S.game = null;
}

function tick() {
  if (!doc) return;
  var ap = byId('arcadePlay');
  if (!ap || !ap.classList.contains('show')) { if (S.game) leaveGame(); return; }
  var g = ap.getAttribute('data-game');
  if (g !== 'match3' && g !== 'tileking') { if (S.game) leaveGame(); return; }
  if (g !== S.game) { if (S.game) leaveGame(); S.game = g; }
  try {
    if (g === 'match3') { decorateMatch3(); updateM3Dock(); updateM3Stars(); }
    else { decorateTileking(); updateTileking(); }
  } catch (e) { S.stats.errors++; }
}

function boot() {
  if (S.booted || !doc) return api;
  installCss(doc);
  S.booted = true; resetM3Charges();
  tick();
  try { if (!S.timer && typeof root.setInterval === 'function') S.timer = root.setInterval(tick, 120); } catch (e) {}
  try {
    var ap = byId('arcadePlay');
    if (ap && typeof root.MutationObserver === 'function') {
      S.observer = new root.MutationObserver(function () { tick(); });
      S.observer.observe(ap, { attributes: true, attributeFilter: ['data-game'] });
    }
    if (typeof root.addEventListener === 'function') root.addEventListener('resize', function () { tick(); });
  } catch (e) {}
  return api;
}

function shutdown() {
  if (S.timer) { try { root.clearInterval(S.timer); } catch (e) {} S.timer = null; }
  if (S.observer) { try { S.observer.disconnect(); } catch (e) {} S.observer = null; }
  if (doc) leaveGame();
  S.booted = false;
}

var api = {
  version: VERSION,
  cssHref: CSS_HREF,
  DANGER_TEXT: DANGER_TEXT,
  M3_BOOSTERS: M3_BOOSTERS.slice(),
  boot: boot, shutdown: shutdown, tick: tick,
  installCss: installCss,
  decorateMatch3: decorateMatch3, decorateTileking: decorateTileking, leaveGame: leaveGame,
  showM3Combo: showM3Combo, clearM3Combo: clearM3Combo, m3ComboPos: m3ComboPos,
  computeM3Stars: computeM3Stars,
  armM3Booster: armM3Booster, fireM3Booster: fireM3Booster, boosterCells: boosterCells,
  getM3Charges: function () { return copy(S.m3.charges); }, resetM3Charges: resetM3Charges,
  traySlotsPct: traySlotsPct, dangerAnchorPct: dangerAnchorPct, tkDanger: tkDanger, tkWarn: tkWarn, tkHintSet: tkHintSet,
  updateTkTop: updateTkTop, updateTkFree: updateTkFree,
  toggleTilekingHint: toggleTilekingHint, clearTilekingHint: clearTilekingHint, renderTilekingHint: renderTilekingHint,
  _setCanvasRect: function (r) { S.canvasRect = r || null; },
  _state: function () {
    return {
      game: S.game, armed: S.m3.armed, charges: copy(S.m3.charges), stage: S.m3.stage,
      hintOn: S.tk.hintOn, hintIds: S.tk.hintIds ? S.tk.hintIds.slice() : null,
      danger: S.tk.danger, warn: !!S.tk.warn, chain: !!S.tk.chain, filled: S.tk.filled, stats: copy(S.stats)
    };
  },
  stats: S.stats
};

root.MatchTileSkins = api;
var D = root.CPL = root.CPL || {};
D.MatchTileSkins = api; D.V153MatchTileSkins = api;

/* 자동 부팅 — 일반 브라우저. 테스트는 root.__CPL_V153_NO_AUTOBOOT = true 로 끈다. */
try {
  if (doc && !root.__CPL_V153_NO_AUTOBOOT) {
    if (doc.readyState === 'loading' && typeof root.addEventListener === 'function') {
      root.addEventListener('DOMContentLoaded', function () { boot(); });
    } else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);

;

/* ─── [3/5] petland-v153-aqua-cafe-skins.js ─── */
/* 🌊☕ 큐브 펫 랜드 v153 병렬 5 — 『오션 먹방!』(Roblox Fish Eat Fish) 딥오션 아쿠아 글래스 + 『카페』(Animal Crossing / 캐주얼 타이쿤) 우드 & 버터크림 스킨
   독립 확장 모듈 — 기존 파일 무접촉 · SAVE_KEY/SAVE_VERSION 불변 · 저장/네트워크 호출 0
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 1) 오션 먹방!  `#arcadePlay.show[data-game="aqua"]`
        · style-v153-aqua-cafe-skins.css 주입(1회) — 딥오션 #072C40 + 아쿠아 #28C5D6 (100% 불투명 · blur 0).
        · body.v153-aqua-on · #aqTraitsFx[data-v153-skin="aqua"] · #v59Hud[data-v153-skin="aqua"] 표식.
        · 하단 「행운 / XP 배율」 두 줄 컬러 게이지 바: #aqSlimBar(.aqsl) 의 첫 번째 .aqsl-row 바로 뒤에
          행운 트랙 `#v153AqLuckTrack > b#v153AqLuckFill` 를 <i> 로 끼워 넣는다.
            - 기존 #aqXpFill · #aqLuckVal · #aqXpMulVal 노드/참조는 절대 건드리지 않는다 (innerHTML 재작성 0 → aqua-traits 캐시 유효).
            - 폭은 #aqLuckVal 텍스트(예 "100%")를 읽어 0~100% 로 동기화 (값이 없거나 이상하면 100%).
            - .aqsl 의 right 12 · bottom 92 · width 152 좌표는 CSS·JS 모두 건드리지 않는다 (v148 0px² 잠금).
        · 나머지(먹이 폭주 카운트다운 칩 · 접힌 1위 크라운 칩 · 미니 리더보드 · v59Hud 스킨)는 CSS 전용 —
          이 모듈은 스코프 표식과 행운 게이지 트랙만 관리한다.
   ■ 2) 카페  `body.mode-cafe` / `#cafeUI.show`
        · body.v153-cafe-on · #cafeUI[data-v153-skin="cafe"] · #cafeVip[data-v153-awning="0|1"] ·
          #vipServeBtn[data-v153-honey="1"] · #cafeTray[data-v153-wood="1"] 표식만 (모양은 CSS).
        · 카페 좌표·안여백·'인기 3 ⌄' 칩은 불변.
   ■ 3) 게임/화면 전환 — 다른 게임·화면으로 넘어가면 표식과 행운 트랙을 전부 되돌린다 (잔여물 0).
   ■ 공개 API — window.AquaCafeSkins (별칭 CPL.AquaCafeSkins · CPL.V153AquaCafeSkins)
        installCss · boot · shutdown · tick · decorateAqua · decorateCafe · leaveAqua · leaveCafe · leaveGame
        isAquaActive · isCafeActive · ensureAquaLuckTrack · syncLuckBar · parseLuckPct · _state · stats
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var doc = root.document;
var VERSION = 153;
var CSS_ID = 'v153-aqua-cafe-skins-css';
var CSS_HREF = 'style-v153-aqua-cafe-skins.css?v=174';
var LUCK_TRACK_ID = 'v153AqLuckTrack';
var LUCK_FILL_ID = 'v153AqLuckFill';
var CROWN_SRC = 'assets/icons/chibi/128/crown_rank.png?v=151';
var AQUA_TOKENS = { ocean: '#072C40', aqua: '#28C5D6', gold: '#FFE27A', mint: '#7FF3D6' };
var CAFE_TOKENS = { wood: '#5B3B22', cream: '#FFF8EC', honey: '#FFC93F', honeyDeep: '#A86A12' };

var S = {
  booted: false, timer: null, obs: null, mode: null, luckPct: -1,
  stats: { aquaOn: 0, aquaOff: 0, cafeOn: 0, cafeOff: 0, luckTrackAdded: 0, luckSync: 0, awningOn: 0, errors: 0 }
};

function byId(id) { try { return doc ? doc.getElementById(id) : null; } catch (e) { return null; } }
function bodyEl() { try { return doc ? doc.body : null; } catch (e) { return null; } }

/* ================================================================ 0) CSS 주입 (index.html 무접촉) */
function installCss(d) {
  d = d || doc; if (!d) return null;
  var head = d.head || d.documentElement; if (!head) return null;
  var cur = d.getElementById(CSS_ID); if (cur) return cur;
  var links = d.querySelectorAll ? d.querySelectorAll('link[href*="style-v153-aqua-cafe-skins.css"]') : [];
  if (links && links.length) { try { links[0].id = CSS_ID; } catch (e) {} return links[0]; }
  if (!d.createElement) return null;
  var l = d.createElement('link');
  l.id = CSS_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
  head.appendChild(l);
  return l;
}

/* ================================================================ 1) 스코프 판정 */
function isAquaActive() {
  if (!doc) return false;
  var ap = byId('arcadePlay'); if (!ap || !ap.classList) return false;
  return ap.classList.contains('show') && ap.getAttribute('data-game') === 'aqua';
}
function isCafeActive() {
  if (!doc) return false;
  var b = bodyEl();
  if (b && b.classList && b.classList.contains('mode-cafe')) return true;
  var cf = byId('cafeUI');
  return !!(cf && cf.classList && cf.classList.contains('show'));
}

/* ================================================================ 2) 오션 먹방! — 행운 / XP 배율 두 줄 컬러 게이지 바 */
function parseLuckPct(text) {
  if (text == null) return 100;
  var m = String(text).match(/(-?\d+(?:\.\d+)?)\s*%?/);
  if (!m) return 100;
  var n = parseFloat(m[1]);
  if (!isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function ensureAquaLuckTrack() {
  if (!doc || !doc.createElement) return null;
  var bar = byId('aqSlimBar'); if (!bar) return null;
  var t = byId(LUCK_TRACK_ID);
  if (t && t.parentNode === bar) return t;
  if (t && t.parentNode) t.parentNode.removeChild(t);
  var startPct = S.luckPct >= 0 ? S.luckPct : 100;
  t = doc.createElement('i');
  t.id = LUCK_TRACK_ID; t.className = 'aqsl-track v153-aq-luck-track';
  t.setAttribute('aria-hidden', 'true');
  t.setAttribute('data-v153-luck', String(startPct));
  var f = doc.createElement('b');
  f.id = LUCK_FILL_ID;
  f.style.width = startPct + '%';
  t.appendChild(f);
  /* 첫 번째 .aqsl-row(행운) 바로 뒤 = 두 줄 컬러 게이지(행운 시안→민트 · XP 골드) */
  var row = bar.querySelector ? bar.querySelector('.aqsl-row') : null;
  if (row && row.parentNode === bar) {
    if (row.nextSibling) bar.insertBefore(t, row.nextSibling); else bar.appendChild(t);
  } else bar.appendChild(t);
  S.stats.luckTrackAdded++;
  return t;
}

function syncLuckBar() {
  var fill = byId(LUCK_FILL_ID);
  if (!fill) return -1;
  var valEl = byId('aqLuckVal');
  var pct = parseLuckPct(valEl ? valEl.textContent : null);
  var w = pct + '%';
  if (fill.style.width !== w) fill.style.width = w;
  var tr = byId(LUCK_TRACK_ID);
  if (tr && tr.getAttribute('data-v153-luck') !== String(pct)) tr.setAttribute('data-v153-luck', String(pct));
  if (S.luckPct !== pct) { S.luckPct = pct; S.stats.luckSync++; }
  return pct;
}

/* ================================================================ 3) 스킨 표식 (오션 / 카페) */
function decorateAqua() {
  if (!doc || !isAquaActive()) return false;
  var b = bodyEl();
  if (b && b.classList && !b.classList.contains('v153-aqua-on')) { b.classList.add('v153-aqua-on'); S.stats.aquaOn++; }
  var fx = byId('aqTraitsFx');
  if (fx && fx.setAttribute && fx.getAttribute('data-v153-skin') !== 'aqua') fx.setAttribute('data-v153-skin', 'aqua');
  var hud = byId('v59Hud');
  if (hud && hud.getAttribute && hud.getAttribute('data-game') === 'aqua' && hud.getAttribute('data-v153-skin') !== 'aqua') hud.setAttribute('data-v153-skin', 'aqua');
  ensureAquaLuckTrack();
  syncLuckBar();
  return true;
}

function leaveAqua() {
  if (!doc) return false;
  var b = bodyEl();
  if (b && b.classList && b.classList.contains('v153-aqua-on')) { b.classList.remove('v153-aqua-on'); S.stats.aquaOff++; }
  var fx = byId('aqTraitsFx'); if (fx && fx.removeAttribute) fx.removeAttribute('data-v153-skin');
  var hud = byId('v59Hud'); if (hud && hud.getAttribute && hud.getAttribute('data-v153-skin') === 'aqua') hud.removeAttribute('data-v153-skin');
  var t = byId(LUCK_TRACK_ID); if (t && t.parentNode) t.parentNode.removeChild(t);
  S.luckPct = -1;
  return true;
}

function setCafeAttr(el, name, val) {
  if (!el || !el.setAttribute) return;
  if (el.getAttribute(name) !== val) el.setAttribute(name, val);
}
function clearCafeAttr(el, name) {
  if (el && el.getAttribute && el.getAttribute(name) != null) el.removeAttribute(name);
}

function decorateCafe() {
  if (!doc || !isCafeActive()) return false;
  var b = bodyEl();
  if (b && b.classList && !b.classList.contains('v153-cafe-on')) { b.classList.add('v153-cafe-on'); S.stats.cafeOn++; }
  var cafe = byId('cafeUI');
  if (cafe) {
    setCafeAttr(cafe, 'data-v153-skin', 'cafe');
    var vip = byId('cafeVip');
    if (vip) {
      var on = !!(vip.classList && vip.classList.contains('on'));
      var v = on ? '1' : '0';
      if (on && vip.getAttribute('data-v153-awning') !== '1') S.stats.awningOn++;
      setCafeAttr(vip, 'data-v153-awning', v);
    }
    setCafeAttr(byId('vipServeBtn'), 'data-v153-honey', '1');
    setCafeAttr(byId('cafeTray'), 'data-v153-wood', '1');
  }
  return true;
}

function leaveCafe() {
  if (!doc) return false;
  var b = bodyEl();
  if (b && b.classList && b.classList.contains('v153-cafe-on')) { b.classList.remove('v153-cafe-on'); S.stats.cafeOff++; }
  var cafe = byId('cafeUI'); clearCafeAttr(cafe, 'data-v153-skin');
  clearCafeAttr(byId('cafeVip'), 'data-v153-awning');
  clearCafeAttr(byId('vipServeBtn'), 'data-v153-honey');
  clearCafeAttr(byId('cafeTray'), 'data-v153-wood');
  return true;
}

function leaveGame() {
  leaveAqua();
  leaveCafe();
  S.mode = null;
}

/* ================================================================ 4) tick · boot */
function tick() {
  if (!doc) return;
  try {
    var aq = isAquaActive();
    var cf = !aq && isCafeActive();
    if (aq) {
      if (S.mode && S.mode !== 'aqua') leaveGame();
      S.mode = 'aqua';
      decorateAqua();
    } else if (cf) {
      if (S.mode && S.mode !== 'cafe') leaveGame();
      S.mode = 'cafe';
      decorateCafe();
    } else {
      if (S.mode) leaveGame();
      S.mode = null;
    }
  } catch (e) { S.stats.errors++; }
}

function attachObserver() {
  if (S.obs || typeof root.MutationObserver !== 'function' || !doc) return;
  try {
    S.obs = new root.MutationObserver(function () { tick(); });
    if (doc.body) S.obs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    var ap = byId('arcadePlay'); if (ap) S.obs.observe(ap, { attributes: true, attributeFilter: ['class', 'data-game'] });
    var cf = byId('cafeUI'); if (cf) S.obs.observe(cf, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
}

function boot() {
  if (S.booted || !doc) return api;
  installCss(doc);
  S.booted = true;
  tick();
  attachObserver();
  try { if (!S.timer && typeof root.setInterval === 'function') S.timer = root.setInterval(tick, 150); } catch (e) {}
  try { if (typeof root.addEventListener === 'function') root.addEventListener('resize', function () { tick(); }); } catch (e) {}
  return api;
}

function shutdown() {
  if (S.timer) { try { root.clearInterval(S.timer); } catch (e) {} S.timer = null; }
  if (S.obs) { try { S.obs.disconnect(); } catch (e) {} S.obs = null; }
  if (doc) leaveGame();
  S.booted = false;
  S.mode = null;
}

var api = {
  version: VERSION,
  cssId: CSS_ID,
  cssHref: CSS_HREF,
  CROWN_SRC: CROWN_SRC,
  LUCK_TRACK_ID: LUCK_TRACK_ID,
  LUCK_FILL_ID: LUCK_FILL_ID,
  AQUA_TOKENS: AQUA_TOKENS,
  CAFE_TOKENS: CAFE_TOKENS,
  boot: boot, shutdown: shutdown, tick: tick, installCss: installCss,
  decorateAqua: decorateAqua, decorateCafe: decorateCafe,
  leaveAqua: leaveAqua, leaveCafe: leaveCafe, leaveGame: leaveGame,
  isAquaActive: isAquaActive, isCafeActive: isCafeActive,
  ensureAquaLuckTrack: ensureAquaLuckTrack, syncLuckBar: syncLuckBar, parseLuckPct: parseLuckPct,
  _state: function () {
    return { booted: S.booted, mode: S.mode, luckPct: S.luckPct, stats: { aquaOn: S.stats.aquaOn, aquaOff: S.stats.aquaOff, cafeOn: S.stats.cafeOn, cafeOff: S.stats.cafeOff, luckTrackAdded: S.stats.luckTrackAdded, luckSync: S.stats.luckSync, awningOn: S.stats.awningOn, errors: S.stats.errors } };
  },
  stats: S.stats
};

root.AquaCafeSkins = api;
var D = root.CPL = root.CPL || {};
D.AquaCafeSkins = api; D.V153AquaCafeSkins = api;

/* 자동 부팅 — 일반 브라우저. 테스트는 root.__CPL_V153_AQCAFE_NO_AUTOBOOT = true 로 끈다. */
try {
  if (doc && !root.__CPL_V153_AQCAFE_NO_AUTOBOOT && !root.__CPL_V153_NO_AUTOBOOT) {
    if (doc.readyState === 'loading' && typeof root.addEventListener === 'function') {
      root.addEventListener('DOMContentLoaded', function () { boot(); });
    } else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);

;

/* ─── [4/5] petland-life.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.1 — 생활: 유틸리티 AI 카페 · 자유 카메라 · 상점/플리마켓 · 3D 썸네일 · 설정 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE; const W = D.W; const UI = D.UI;
const $ = (s) => document.querySelector(s); const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = D.clamp, TAU = Math.PI * 2;
const Sfx = () => window.GameAudio || {};

/* ================================================================ 1) 3D GLB 썸네일 베이킹 */
W._thumbs = {};
W._dishGLB = {};
let _tr = null, _ts = null, _tc = null;
function thumbRig(){
  if (_tr) return;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  /* v144: preserveDrawingBuffer:false — readPixels/toDataURL 은 _tr.render 직후 같은 태스크에서 동기 수행 */
  /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) — 데스크톱만 antialias */
  _tr = new THREE.WebGLRenderer({ canvas: c, antialias: !(W && W.isMobile), alpha: true, preserveDrawingBuffer: false });
  _tr.setPixelRatio(1); _tr.setSize(128, 128, false); _tr.outputEncoding = THREE.sRGBEncoding; _tr.toneMapping = THREE.ACESFilmicToneMapping; _tr.toneMappingExposure = 1.15;
  _ts = new THREE.Scene(); if (W.envTex) _ts.environment = W.envTex;
  _ts.add(new THREE.HemisphereLight(0xffffff, 0x9fb8a8, 1.0));
  const dl = new THREE.DirectionalLight(0xfff2d8, 1.3); dl.position.set(2.5, 4, 3.5); _ts.add(dl);
  _tc = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
}
function _thumbBlank(){
  /* v76(#50174): 실기기 WebGL 지연/실패 시 투명·백지 PNG를 캐시하지 않는다 (빈 흰 칸 방지) */
  try {
    const gl = _tr && _tr.getContext ? _tr.getContext() : null; if (!gl) return false;
    const w = _tr.domElement.width, h = _tr.domElement.height; if (!(w > 0 && h > 0)) return false;
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let solid = 0, colored = 0;
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; if (a > 24) { solid++; if (a > 40 && (px[i] < 236 || px[i + 1] < 236 || px[i + 2] < 236)) colored++; } }
    return solid < 6 || colored < 6;
  } catch (e) { return false; }
}
function bakeThumb(key, obj, opt){
  opt = opt || {};
  try {
    thumbRig();
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj); const sz = new THREE.Vector3(); box.getSize(sz);
    const ctr = new THREE.Vector3(); box.getCenter(ctr);
    const maxD = Math.max(sz.x, sz.y, sz.z) || 1; const dist = maxD * 1.75 + 0.4;
    const wrap = new THREE.Group(); obj.position.sub(ctr); wrap.add(obj); wrap.rotation.y = opt.ry != null ? opt.ry : 0.55; _ts.add(wrap);
    _tc.position.set(dist * 0.42, maxD * 0.55, dist * 0.9); _tc.lookAt(0, 0, 0);
    _tr.render(_ts, _tc);
    if (_thumbBlank()) { _ts.remove(wrap); return ''; }
    const url = _tr.domElement.toDataURL('image/png');
    _ts.remove(wrap); W._thumbs[key] = url; return url;
  } catch (e) { return ''; }
}
W.assetThumb = function(key){ return W._thumbs[key] || ''; };
/* v172 병렬 5 (#71271): 썸네일 베이킹 종료 시 보조 WebGL 컨텍스트 즉시 해제(dispose+forceContextLoss) — 필요하면 thumbRig() 가 다시 만든다 */
W.releaseThumbRig = function(){
  try { if (_tr) { _tr.dispose(); try { _tr.forceContextLoss(); } catch (e) {} } } catch (e) {}
  _tr = null; _ts = null; _tc = null;
  return true;
};
W.bakeThumbs = function(){ try {
  // 가구
  Object.keys(D.FURN_BY_ID).forEach(id => {
    const gltf = W.ASSETS.furn[id]; if (!gltf || W._thumbs['furn:' + id]) return;
    try { const m = THREE.SkeletonUtils.clone(gltf.scene); m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } }); const b = new THREE.Box3().setFromObject(m); const s = 1 / Math.max(0.01, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); m.scale.setScalar(s); bakeThumb('furn:' + id, m); } catch (e) {}
  });
  // 음식 (dishGLB + food_dinner)
  // v9.2: 매운 구이(빨간 스튜) · 달빛 수프(푸른 수프볼) — 서로 다른 GLB + 색조/각도로 썸네일 확실히 구분
  D.DISH_ORDER.forEach(id => { const g = W._dishGLB[id]; if (!g) return; try { const m = THREE.SkeletonUtils.clone(g.scene); const tint = D.DISHES[id].thumbTint;
    m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (tint != null && o.material && o.material.color) { try { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(tint), 0.62); if (o.material.emissive) { o.material.emissive = new THREE.Color(tint); o.material.emissiveIntensity = 0.22; } } catch (er) {} } } });
    const b = new THREE.Box3().setFromObject(m); m.scale.setScalar(1 / Math.max(0.01, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z)); bakeThumb('dish:' + id, m, { ry: id === 'moon' ? 2.35 : id === 'spicy' ? 1.15 : 0.55 }); } catch (e) {} });
  // 장비 (클래스별 무기 소품)
  if (D.HERO_ORDER) D.HERO_ORDER.forEach(cls => { if (W._thumbs['gear:' + cls]) return; if (W.makeClassHero) { try { const h = W.makeClassHero(cls, { height: 1.42 }); if (h) { h.group.rotation.y = 0; bakeThumb('gear:' + cls, h.group, { ry: 0.4 }); } } catch (e) {} } });
  } finally { try { W.releaseThumbRig(); } catch (e) {} }
};
W.loadLifeAssets = function(){
  return new Promise((res) => {
    try {
      const loader = new THREE.GLTFLoader(); const files = { golden: 'assets/cook/food_burger.glb', spicy: 'assets/cook/food_stew.glb', moon: 'assets/cook/stew_bowl.glb' };
      let left = Object.keys(files).length;
      Object.keys(files).forEach(id => loader.load(files[id], g => { W._dishGLB[id] = g; if (--left <= 0) res(true); }, undefined, () => { if (--left <= 0) res(true); }));
      if (!left) res(true);
    } catch (e) { res(false); }
  });
};
W.initLife = function(){ try { W.bakeThumbs(); } catch (e) {} };

/* ================================================================ 2) 시장 경제 & 상점 · 플리마켓 */
const MARKET = W.market = {
  RARITY_PRICE: { common: 1, uncommon: 1, rare: 1, legendary: 1, mythic: 1 },
  fluct(day, key){ let h = 2166136261; const s = (day || 1) + '|' + key; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } const u = ((h >>> 0) % 1000) / 999; return +(0.82 + u * 0.46).toFixed(2); },
  day(){ return D.game.daily.day || 1; },
  basePrice(kind, id){
    if (kind === 'furn') return (D.FURN_BY_ID[id] && D.FURN_BY_ID[id].cost) || 60;
    if (kind === 'dish') return ({ golden: 120, spicy: 80, moon: 95 }[id] || 80);
    if (kind === 'gear') { const c = D.HERO_CLASSES[id]; return c ? 40 + c.atk * 4 : 60; }
    if (kind === 'pet') return 200;
    return 50;
  },
  info(kind, id){
    const base = MARKET.basePrice(kind, id); const f = MARKET.fluct(MARKET.day(), kind + ':' + id); const price = Math.max(1, Math.round(base * f));
    return { base, fluct: f, price, dir: f > 1.02 ? '▲' : f < 0.98 ? '▼' : '=', pct: Math.round((f - 1) * 100) };
  },
  owned(kind, id){
    const g = D.game;
    if (kind === 'furn') { const o = g.furniture[id]; return o ? o.n : 0; }
    if (kind === 'dish') return g.dishes[id] || 0;
    if (kind === 'gear') return 1; // 장비 강화 재료 대용
    return 0;
  },
  valid(kind, id){
    const defs = kind === 'furn' ? D.FURN_BY_ID : kind === 'dish' ? D.DISHES : kind === 'gear' ? D.HERO_CLASSES : null;
    return !!(defs && Object.prototype.hasOwnProperty.call(defs,id) && defs[id]);
  },
  tradeable(kind, id){ return (kind === 'furn' || kind === 'dish') && MARKET.valid(kind,id); },
  takeStock(kind,id){
    if (!MARKET.tradeable(kind,id)) return {ok:false,reason:'invalid'};
    const g=D.game;
    if (kind === 'furn') {
      const o=g.furniture[id], placed=Object.values(g.furnSlots).filter(x=>x===id).length;
      if (!o || !Number.isSafeInteger(o.n) || o.n<=0) return {ok:false,reason:'none'};
      if (placed>=o.n) return {ok:false,reason:'placed'};
      o.n--;
    } else {
      if (!Number.isSafeInteger(g.dishes[id]) || g.dishes[id]<=0) return {ok:false,reason:'none'};
      g.dishes[id]--;
    }
    return {ok:true};
  },
  sellNPC(kind, id){
    const g = D.game;
    const stock=MARKET.takeStock(kind,id); if(!stock.ok)return stock;
    const inf = MARKET.info(kind, id);
    const rate = 0.65 + Math.random() * 0.1; const gain = Math.round(inf.price * rate);
    g.coins += gain; D.trackDaily('coinsEarned', gain);
    g.market.resaleRack.push({ kind, id, price: inf.price, ts: Date.now() });
    if (g.market.resaleRack.length > 12) g.market.resaleRack.shift();
    D.save(); return { ok: true, gain, market: inf.price };
  },
  buyResale(idx){
    const g = D.game; const it = g.market.resaleRack[idx];
    if (!it || !MARKET.tradeable(it.kind,it.id) || !Number.isSafeInteger(it.price) || it.price<=0) return { ok:false,reason:'invalid' };
    if (g.coins < it.price) return { ok: false, reason: 'coins' };
    if (!MARKET.grant(it.kind, it.id)) return {ok:false,reason:'invalid'};
    g.coins -= it.price; g.market.resaleRack.splice(idx, 1); D.save(); return { ok: true, item: it };
  },
  buyShop(kind, id){
    const g = D.game;
    if (!MARKET.valid(kind,id)) return {ok:false,reason:'invalid'};
    if (kind === 'furn') {
      if (D.furnLocked(id)) return {ok:false,reason:'locked'};
      if (MARKET.owned(kind,id)>=D.FURN_BY_ID[id].max) return {ok:false,reason:'max'};
    }
    if (kind === 'gear' && (!W.heroGearUp || (g.hero && g.hero.gearLv>=10))) return {ok:false,reason:'max'};
    const inf = MARKET.info(kind, id); if (g.coins < inf.price) return { ok: false, reason: 'coins', price: inf.price };
    g.coins -= inf.price;
    if (kind === 'furn') { MARKET.grant(kind,id); const sl = D.freeSlot(id); if (sl) g.furnSlots[sl] = id; }
    else if (kind === 'dish') MARKET.grant(kind,id);
    else if (kind === 'gear') W.heroGearUp(1);
    D.save(); return { ok: true, price: inf.price };
  },
  grant(kind, id){
    if (!MARKET.tradeable(kind,id)) return false;
    const g = D.game;
    if (kind === 'furn') { if (!g.furniture[id]) g.furniture[id] = { n: 0, lv: 1 }; g.furniture[id].n += 1; }
    else g.dishes[id] = (g.dishes[id] || 0) + 1;
    return true;
  },
  list(kind, id, price){
    const g = D.game; price = Math.round(Number(price));
    if (!Number.isSafeInteger(price) || price<=0) return { ok: false, reason: 'price' };
    const stock=MARKET.takeStock(kind,id); if(!stock.ok)return stock;
    const stem='L'+Date.now().toString(36)+'-'+Math.floor(Math.random()*0x100000000).toString(36);
    let lid=stem, suffix=0;
    while(g.market.listings.some(l=>l.lid===lid)) lid=stem+'-'+(++suffix);
    const it = { lid, kind, id, price, ts: Date.now(), mine: true };
    g.market.listings.push(it); g.market.listedCount++;
    if (W.multiplayer && W.multiplayer.send) { try { W.multiplayer.broadcast && W.multiplayer.broadcast({ t: 'list', item: it }); } catch (e) {} }
    D.save(); return { ok: true, listing: it };
  },
  cancel(lid){ const g = D.game; const i = g.market.listings.findIndex(l => l.lid === lid && l.mine !== false); if (i < 0) return false; const it = g.market.listings[i]; if (it.npc === false) { g.market.listings.splice(i, 1); D.save(); return true; } if (!MARKET.grant(it.kind, it.id)) return false; g.market.listings.splice(i, 1); D.save(); return true; },
  npcTick(){ // 마을 구매자 NPC가 적정가(≤115%) 매물을 주기적으로 구매
    const g = D.game; if (!g.market.listings.length) return null;
    const cands = g.market.listings.filter(l => l.mine && MARKET.tradeable(l.kind,l.id) && Number.isSafeInteger(l.price) && l.price>0 && l.price <= MARKET.info(l.kind, l.id).price * 1.15);
    if (!cands.length || Math.random() > 0.35) return null;
    const it = cands[(Math.random() * cands.length) | 0]; g.coins += it.price; D.trackDaily('coinsEarned', it.price); g.market.listings = g.market.listings.filter(l => l !== it); g.market.npcBought++; D.save();
    UI.toast('플리마켓 · 마을 손님이 「' + MARKET.name(it.kind, it.id) + '」을(를) ' + it.price + '코인에 구매했어요!', 'good');
    return it;
  },
  name(kind, id){ if (kind === 'furn') return (D.FURN_BY_ID[id] || {}).ko || id; if (kind === 'dish') return (D.DISHES[id] || {}).ko || id; if (kind === 'gear') return (D.HERO_CLASSES[id] || {}).ko + ' 장비'; return id; }
};
setInterval(() => { try { if (D.game && D.game.market) MARKET.npcTick(); } catch (e) {} }, 14000);

/* ---------------- 상점 UI ---------------- */
const SHOP = W.shopUI = { open: false, tab: 'all', sort: 'pop' };
/* v77: 상점 · 플리마켓 3D 아이콘 — 무기(클래스)별 선명한 정적 3D 아이콘 + 가구·음식·변경권 정적 3D 폴백 (v76 도감 매핑과 동일 톤) */
const SHOP_ART = 'assets/artpack/';
/* v132: 상점 '장비 강화' 12클래스 = 각 클래스 전설(상위) 장비 아이콘 1:1 (D.equipIcon(id+'_w2')) */
const SHOP_GEAR_ART = {
  knight: 'assets/icons/chibi/128/dragon_blade.png?v=174', barbarian: 'assets/icons/chibi/128/halberd.png?v=174', mage: 'assets/icons/chibi/128/phoenix_staff.png?v=174', rogue: 'assets/icons/chibi/128/wind_dagger.png?v=174',
  ranger: 'assets/icons/chibi/128/thunder_bow.png?v=174', paladin: 'assets/icons/chibi/128/holy_hammer.png?v=174', ninja: 'assets/icons/chibi/128/blowgun.png?v=174', witch: 'assets/icons/chibi/128/star_wand.png?v=174',
  blackknight: 'assets/icons/chibi/128/frost_spear.png?v=174', vampire: 'assets/icons/chibi/128/dagger.png?v=174', druid: 'assets/icons/chibi/128/crystal_orb.png?v=174', cleric: 'assets/icons/chibi/128/spell_tome.png?v=174'
};
const SHOP_TICKET_ART = { clsChange: 'assets/icons/chibi/128/ticket_class.png?v=174', nameChange: 'assets/icons/chibi/128/ticket_name.png?v=174' };
const SHOP_FURN_FB = {
  rug: SHOP_ART + 'extras/pillow.webp', chair: SHOP_ART + 'map-props/forest_stall.webp', table: SHOP_ART + 'extras/tea.webp', plant: SHOP_ART + 'map-props/desert_cactus.webp',
  lamp: SHOP_ART + 'map-props/swamp_lantern.webp', burger: SHOP_ART + 'extras/sandwich.webp', shelf: SHOP_ART + 'map-props/forest_stall.webp', counter: SHOP_ART + 'map-props/volcano_smith.webp',
  sofa: SHOP_ART + 'suika/slipper.webp', bed: SHOP_ART + 'map-props/snow_cabin.webp', books: SHOP_ART + 'suika/book.webp', ptable: SHOP_ART + 'extras/latte.webp',
  cushion: SHOP_ART + 'extras/pillow.webp', stove: SHOP_ART + 'extras/croissant.webp', armchair: SHOP_ART + 'map-props/forest_cottage.webp', gtable: SHOP_ART + 'suika/cake.webp',
  sweet: SHOP_ART + 'suika/teacup.webp', treatstand: SHOP_ART + 'mechanics/cupcake.webp', melonpot: SHOP_ART + 'suika/watermelon_king.webp', molehill: SHOP_ART + 'map-props/swamp_hut.webp'
};
const SHOP_DISH_FB = { golden: 'assets/icons/chibi/128/burger_gold.png?v=174', spicy: 'assets/icons/chibi/128/spicy_grill.png?v=174', moon: 'assets/icons/chibi/128/soup_bowl.png?v=174' };
const SHOP_FB = { furn: SHOP_ART + 'extras/pillow.webp', dish: 'assets/icons/chibi/128/spicy_grill.png?v=174', gear: 'assets/icons/chibi/128/sword.png', ticket: 'assets/icons/chibi/128/ticket_class.png?v=174' };
function shopFb(kind, id){ return kind === 'gear' ? (D.equipIconSrc ? D.equipIconSrc(id + '_w2') : (D.equipIcon ? ('assets/icons/chibi/128/' + D.equipIcon(id + '_w2') + '.png?v=174') : (SHOP_GEAR_ART[id] || SHOP_FB.gear))) : kind === 'ticket' ? (SHOP_TICKET_ART[id] || SHOP_FB.ticket) : kind === 'furn' ? (SHOP_FURN_FB[id] || SHOP_FB.furn) : kind === 'dish' ? (SHOP_DISH_FB[id] || SHOP_FB.dish) : SHOP_FB.gear; }
function thumbHtml(kind, id){
  const fb = shopFb(kind, id);
  /* 무기·변경권은 정적 아이콘 고정(런타임 bake 의존 0) — v133: 음식 3종도 치비 PNG 고정(카페·가방과 같은 화풍), 가구만 실제 3D 썸네일 우선 + 정적 3D 폴백 */
  if (kind === 'gear' || kind === 'ticket' || kind === 'dish') return '<img class="shop-thumb shop-3d" src="' + fb + '" alt="" data-shop-fb="' + fb + '" draggable="false">';
  const u = (W.assetThumb && W.assetThumb(kind + ':' + id)) || '';
  return '<img class="shop-thumb shop-3d" src="' + (u || fb) + '" alt="" data-shop-fb="' + fb + '" data-shop-k="' + kind + '" data-shop-id="' + id + '"' + (u ? ' data-shop-bake="1"' : '') + ' draggable="false">';
}
let _shopProbeCv = null, _shopRaf = 0, _shopLate1 = 0, _shopLate2 = 0;
function shopBadBake(im){
  try {
    if (!im || !im.complete || !(im.naturalWidth > 0)) return false;
    if ((im.getAttribute('src') || '').indexOf('data:') !== 0) return false;
    if (!_shopProbeCv) { _shopProbeCv = document.createElement('canvas'); _shopProbeCv.width = _shopProbeCv.height = 20; }
    const x = _shopProbeCv.getContext('2d', { willReadFrequently: true }); if (!x) return false;
    x.clearRect(0, 0, 20, 20); x.drawImage(im, 0, 0, 20, 20);
    const d = x.getImageData(0, 0, 20, 20).data; let solid = 0, colored = 0;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 24) { solid++; if (a > 40 && (d[i] < 236 || d[i + 1] < 236 || d[i + 2] < 236)) colored++; } }
    return solid < 6 || colored < 6;
  } catch (e) { return false; }
}
function shopSwapFb(im){
  try { const fb = im && im.getAttribute ? im.getAttribute('data-shop-fb') : ''; if (fb && im.getAttribute('src') !== fb) { im.setAttribute('src', fb); im.classList.add('shop-fb'); im.setAttribute('data-shop-nobake', '1'); im.removeAttribute('data-shop-bake'); return true; } } catch (e) {}
  return false;
}
function shopSweep(){
  try {
    const ims = document.querySelectorAll('#shopBody img.shop-3d[data-shop-fb]');
    for (let i = 0; i < ims.length; i++) {
      const im = ims[i];
      if (!im._shWatch) {
        im._shWatch = true;
        im.addEventListener('error', function () { shopSwapFb(this); });
        im.addEventListener('load', function () { try { if (this.getAttribute('data-shop-bake') && shopBadBake(this)) shopSwapFb(this); } catch (e) {} });
      }
      if (im.complete && im.naturalWidth > 0 && im.getAttribute('data-shop-bake') && shopBadBake(im)) shopSwapFb(im);
    }
  } catch (e) {}
}
/* 늦게 구워진 3D 썸네일이 준비되면 정적 폴백 → 실제 3D 썸네일로 교체 (렌더/스크롤 유지) */
function shopUpgradeThumbs(){
  try {
    const ims = document.querySelectorAll('#shopBody img.shop-3d[data-shop-k]');
    for (let i = 0; i < ims.length; i++) {
      const im = ims[i]; if (im.getAttribute('data-shop-bake') || im.getAttribute('data-shop-nobake')) continue;
      const k = im.getAttribute('data-shop-k'), id = im.getAttribute('data-shop-id'); if (!k || !id) continue;
      const u = W.assetThumb ? W.assetThumb(k + ':' + id) : '';
      if (u && u.indexOf('data:') === 0 && u !== im.getAttribute('src')) { im.setAttribute('src', u); im.setAttribute('data-shop-bake', '1'); im.classList.remove('shop-fb'); }
    }
    shopSweep();
  } catch (e) {}
}
function shopSchedule(){
  try { cancelAnimationFrame(_shopRaf); } catch (e) {}
  try { clearTimeout(_shopLate1); clearTimeout(_shopLate2); } catch (e) {}
  _shopRaf = requestAnimationFrame(function () { shopUpgradeThumbs(); _shopLate1 = setTimeout(function () { shopUpgradeThumbs(); _shopLate2 = setTimeout(shopUpgradeThumbs, 1100); }, 360); });
}
document.addEventListener('error', function (e) { const t = e && e.target; if (!t || t.tagName !== 'IMG' || !t.closest || !t.closest('#shopBody')) return; shopSwapFb(t); }, true);
W.openShop = function(tab, sort){ SHOP.open = true; if (tab) SHOP.tab = tab; if (sort) SHOP.sort = sort; W.renderShop(); const m = $('#shopModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); } try { Sfx().open && Sfx().open(); } catch (e) {} };
W.closeShop = function(){ SHOP.open = false; const m = $('#shopModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
function shopItems(){
  const g = D.game; const out = [];
  if (SHOP.tab === 'all' || SHOP.tab === 'furn') Object.keys(D.FURN_BY_ID).forEach(id => { const f = D.FURN_BY_ID[id]; if (f.limited === 'petdoku' && !(g.arcade.blueprints > 0)) return; const inf = MARKET.info('furn', id); out.push({ kind: 'furn', id, ko: f.ko, desc: f.desc || '', img: thumbHtml('furn', id), price: inf.price, inf, charm: f.charm, need: f.needIcon, locked: D.furnLocked(id), owned: MARKET.owned('furn', id) }); });
  if (SHOP.tab === 'all' || SHOP.tab === 'dish') D.DISH_ORDER.forEach(id => { const d = D.DISHES[id]; const inf = MARKET.info('dish', id); out.push({ kind: 'dish', id, ko: d.ko, desc: '펫 진화 · XP ' + d.xp, img: thumbHtml('dish', id), price: inf.price, inf, charm: 0, need: 'hunger', owned: MARKET.owned('dish', id) }); });
  if (SHOP.tab === 'all' || SHOP.tab === 'gear') D.HERO_ORDER.forEach(id => { const c = D.HERO_CLASSES[id]; const inf = MARKET.info('gear', id); out.push({ kind: 'gear', id, ko: c.ko + ' 장비 강화', desc: c.weapon + ' → ATK·속도 강화', img: thumbHtml('gear', id), price: inf.price, inf, charm: 0, need: 'gear', grade: c.atk, owned: 0 }); });
  /* v9.8-C Rule #17: 클래스 변경권 · 닉네임 변경권 (상점에서 코인으로 구매 → 캐릭터 선택/이름 변경 시 1장 소모) */
  if (SHOP.tab === 'all' || SHOP.tab === 'ticket') {
    const tk = g.shop || {};
    out.push({ kind: 'ticket', id: 'clsChange', ko: '클래스 변경권', desc: '캐릭터(클래스·의상 색)를 한 번 바꿀 수 있어요', img: thumbHtml('ticket', 'clsChange'), price: 400, inf: { base: 400, dir: '·', pct: 0 }, charm: 0, need: 'gear', owned: tk.clsChange || 0 });
    out.push({ kind: 'ticket', id: 'nameChange', ko: '닉네임 변경권', desc: '모험가 이름을 한 번 바꿀 수 있어요', img: thumbHtml('ticket', 'nameChange'), price: 250, inf: { base: 250, dir: '·', pct: 0 }, charm: 0, need: 'gear', owned: tk.nameChange || 0 });
  }
  // NPC 재판매 랙
  if (SHOP.tab === 'all' || SHOP.tab === 'furn' || SHOP.tab === 'dish') g.market.resaleRack.forEach((r, i) => { out.push({ kind: r.kind, id: r.id, ko: MARKET.name(r.kind, r.id), desc: 'NPC 재판매 · 100% 시세', img: thumbHtml(r.kind, r.id), price: r.price, inf: MARKET.info(r.kind, r.id), resaleIdx: i, need: 'resale', owned: 0 }); });
  const s = SHOP.sort;
  if (s === 'priceAsc') out.sort((a, b) => a.price - b.price); else if (s === 'priceDesc') out.sort((a, b) => b.price - a.price); else if (s === 'charm') out.sort((a, b) => (b.charm + (b.grade || 0)) - (a.charm + (a.grade || 0))); else out.sort((a, b) => (b.owned > 0 ? 1 : 0) - (a.owned > 0 ? 1 : 0) || (b.charm || 0) - (a.charm || 0));
  return out;
}
W.renderShop = function(){
  const body = $('#shopBody'); if (!body) return; const g = D.game;
  const sc = $('#shopCoin'); if (sc) sc.textContent = '코인 ' + g.coins;
  const tabs = [['all', '전체'], ['furn', '가구'], ['dish', '음식'], ['gear', '장비'], ['ticket', '변경권'], ['flea', '플리마켓']];
  const sorts = [['pop', '인기순'], ['priceAsc', '낮은 가격순'], ['priceDesc', '높은 가격순'], ['charm', '매력도/등급순']];
  let html = '<div class="shop-tabs">' + tabs.map(([k, v]) => '<button type="button" class="shop-tab ' + (SHOP.tab === k ? 'on' : '') + '" data-shop-tab="' + k + '">' + v + '</button>').join('') + '</div>';
  if (SHOP.tab !== 'flea') {
    html += '<div class="shop-sorts"><span>정렬</span>' + sorts.map(([k, v]) => '<button type="button" class="sort-pill ' + (SHOP.sort === k ? 'on' : '') + '" data-shop-sort="' + k + '">' + v + '</button>').join('') + '</div>';
    html += '<div class="shop-grid">' + shopItems().map((it, i) => {
      const fl = it.inf; const needIc = { hunger: 'cup', fun: 'spark', social: 'users', energy: 'moon', gear: 'sword', resale: 'shop' }[it.need] || 'spark';
      return '<div class="shop-card' + (it.resaleIdx != null ? ' resale' : '') + '">' + it.img +
        '<div class="sc-main"><b>' + esc(it.ko) + (it.owned ? ' <em class="own">보유 ' + it.owned + '</em>' : '') + (it.locked ? ' <em class="lock">도감 ' + ((D.FURN_BY_ID[it.id] && D.FURN_BY_ID[it.id].lockedCodex) || 6) + '/' + D.PET_KEYS.length + '</em>' : '') + '</b>' +
        '<span class="sc-desc">' + UI.icon(needIc) + esc(it.desc) + '</span>' +
        '<span class="sc-price">' + UI.icon('coin') + '<b>' + it.price + '</b><em class="fluct ' + (fl.dir === '▲' ? 'up' : fl.dir === '▼' ? 'down' : '') + '">시세 ' + fl.base + ' ' + (fl.dir === '=' ? '' : UI.icon('arrow_updown')) + (fl.pct > 0 ? '+' : '') + fl.pct + '%</em>' + (it.charm ? '<i>매력 +' + it.charm + '</i>' : '') + '</span></div>' +
        '<div class="sc-btns">' + (it.resaleIdx != null ? '<button type="button" class="cp-btn small" data-shop-buyresale="' + it.resaleIdx + '">' + UI.icon('coin') + '구매</button>' : '<button type="button" class="cp-btn small" data-shop-buy="' + it.kind + ':' + it.id + '"' + (it.locked ? ' disabled' : '') + '>' + UI.icon('coin') + '구매</button>') +
        (it.kind !== 'gear' && it.kind !== 'ticket' && it.resaleIdx == null && it.owned > 0 ? '<button type="button" class="cp-btn small ghost" data-shop-sellnpc="' + it.kind + ':' + it.id + '">NPC 판매 ' + Math.round(it.price * 0.7) + '</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  } else {
    const mine = g.market.listings;
    html += '<div class="flea-note glass">' + UI.icon('users') + '플리마켓 — 적정가(시세 115% 이하) 매물은 마을 손님이 주기적으로 사 가요! 멀티 방에 있으면 친구와 실시간 공유돼요.</div>';
    html += '<div class="flea-list">' + (mine.length ? mine.map(l => { const inf = MARKET.info(l.kind, l.id); return '<div class="flea-item">' + thumbHtml(l.kind, l.id) + '<div class="fi-main"><b>' + esc(MARKET.name(l.kind, l.id)) + '</b><span>등록가 <b>' + l.price + '</b> 코인 · 평균 시세 ' + inf.price + ' (' + (l.price <= inf.price * 1.15 ? '적정가' : '고가') + ')</span></div><button type="button" class="cp-btn small ghost" data-flea-cancel="' + l.lid + '">취소</button></div>'; }).join('') : '<div class="flea-empty">등록한 매물이 없어요. 아래에서 여분 아이템을 골라 등록해 보세요!</div>') + '</div>';
    html += '<div class="flea-sell"><b>내 물건 등록하기 (보유 아이템)</b><div class="flea-sell-row">';
    const opts = [];
    Object.keys(g.furniture).forEach(id => { if (g.furniture[id].n > 0) opts.push({ kind: 'furn', id, label: D.FURN_BY_ID[id].ko + ' ×' + g.furniture[id].n }); });
    D.DISH_ORDER.forEach(id => { if ((g.dishes[id] || 0) > 0) opts.push({ kind: 'dish', id, label: D.DISHES[id].ko + ' ×' + g.dishes[id] }); });
    html += '<select id="fleaItemSel">' + opts.map(o => { const inf = MARKET.info(o.kind, o.id); return '<option value="' + o.kind + ':' + o.id + '" data-price="' + inf.price + '">' + esc(o.label) + ' · 시세 ' + inf.price + '</option>'; }).join('') + '</select>';
    html += '<input id="fleaPrice" type="number" min="1" placeholder="등록가"><button type="button" class="cp-btn small" id="fleaListBtn">등록</button></div></div>';
  }
  body.innerHTML = html; try { shopSweep(); shopSchedule(); } catch (e) {} try { Sfx().click && Sfx().click(); } catch (e) {}
};
W.bindShop = function(){
  const m = $('#shopModal'); if (!m) return;
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('#shopClose')) { W.closeShop(); return; }
    const tab = e.target.closest('[data-shop-tab]'); if (tab) { SHOP.tab = tab.getAttribute('data-shop-tab'); W.renderShop(); return; }
    const so = e.target.closest('[data-shop-sort]'); if (so) { SHOP.sort = so.getAttribute('data-shop-sort'); W.renderShop(); return; }
    const buy = e.target.closest('[data-shop-buy]'); if (buy) { const [k, id] = buy.getAttribute('data-shop-buy').split(':');
      if (k === 'ticket') { const gg = D.game; const price = id === 'clsChange' ? 400 : 250; const ko = id === 'clsChange' ? '클래스 변경권' : '닉네임 변경권'; gg.shop = gg.shop || {}; if ((gg.coins || 0) < price) { UI.toast('코인이 부족해요!', 'warn'); return; } gg.coins -= price; gg.shop[id] = (gg.shop[id] || 0) + 1; D.save(); UI.toast('「' + ko + '」 구매 완료! (-' + price + ' 코인)', 'good'); try { Sfx().coin && Sfx().coin(); } catch (er) {} W.renderShop(); UI.refreshHud(); return; }
      const r = MARKET.buyShop(k, id); if (!r.ok) UI.toast(r.reason === 'coins' ? '코인이 부족해요!' : r.reason === 'locked' ? '아직 해금되지 않은 아이템이에요.' : r.reason === 'max' ? '이미 보유 또는 강화 한도에 도달했어요.' : '구매할 수 없어요.', 'warn'); else { UI.toast('「' + MARKET.name(k, id) + '」 구매 완료! (-' + r.price + ' 코인)', 'good'); try { Sfx().coin && Sfx().coin(); } catch (er) {} W.renderShop(); UI.refreshHud(); if (W.rebuildCafeFurniture) W.rebuildCafeFurniture(k === 'furn' ? id : null); } return; }
    const br = e.target.closest('[data-shop-buyresale]'); if (br) { const r = MARKET.buyResale(+br.getAttribute('data-shop-buyresale')); if (!r.ok) UI.toast('코인이 부족해요!', 'warn'); else { UI.toast('NPC 재판매 상품 구매 완료!', 'good'); try { Sfx().coin && Sfx().coin(); } catch (er) {} W.renderShop(); UI.refreshHud(); } return; }
    const sn = e.target.closest('[data-shop-sellnpc]'); if (sn) { const [k, id] = sn.getAttribute('data-shop-sellnpc').split(':'); const r = MARKET.sellNPC(k, id); if (!r.ok) UI.toast(r.reason === 'placed' ? '배치된 마지막 가구는 먼저 보관해 주세요.' : '보유 아이템이 없어요.', 'warn'); else { UI.toast('NPC 즉시 판매! +' + r.gain + ' 코인 (NPC 재판매 등록가 ' + r.market + ')', 'good'); W.renderShop(); UI.refreshHud(); if (W.rebuildCafeFurniture) W.rebuildCafeFurniture(); } return; }
    const fc = e.target.closest('[data-flea-cancel]'); if (fc) { MARKET.cancel(fc.getAttribute('data-flea-cancel')); W.renderShop(); UI.refreshHud(); return; }
    if (e.target.closest('#fleaListBtn')) { const sel = $('#fleaItemSel'); const price = $('#fleaPrice'); if (!sel || !sel.value) { UI.toast('등록할 아이템이 없어요.', 'warn'); return; } const [k, id] = sel.value.split(':'); const r = MARKET.list(k, id, price && price.value ? price.value : Math.round(MARKET.info(k, id).price * 1.1)); if (!r.ok) UI.toast(r.reason === 'placed' ? '배치된 가구는 먼저 보관해 주세요.' : r.reason === 'price' ? '올바른 가격을 입력해 주세요.' : '등록 가능한 아이템이 없어요.', 'warn'); else { UI.toast('「' + MARKET.name(k, id) + '」 ' + r.listing.price + '코인으로 등록했어요!', 'good'); W.renderShop(); UI.refreshHud(); } return; }
  });
  const sel = document; sel.addEventListener('change', (e) => { if (e.target && e.target.id === 'fleaItemSel') { const p = $('#fleaPrice'); const o = e.target.selectedOptions[0]; if (p && o) p.value = Math.round((+o.getAttribute('data-price') || 60) * 1.1); } });
};

/* ================================================================ 3) 카페 유틸리티 AI (The Sims 스타일) */
const TRAITS = {
  playful: { ko: '장난꾸러기', mod: { fun: 1.35, social: 1.1, energy: 0.95, scuffle: 1.25 } },
  glutton: { ko: '먹보', mod: { hunger: 1.6, fun: 0.9, social: 0.9, energy: 1.0, scuffle: 0.8 } },
  grumpy: { ko: '까칠이', mod: { fun: 0.85, social: 0.75, hunger: 1.05, energy: 1.05, scuffle: 1.5 } },
  sweet: { ko: '다정이', mod: { social: 1.5, fun: 1.05, hunger: 1.0, energy: 1.0, scuffle: 0.5 } },
  timid: { ko: '겁쟁이', mod: { fun: 0.9, social: 0.85, hunger: 1.0, energy: 1.2, scuffle: 0.15 } },
  rival: { ko: '호승심', mod: { fun: 1.15, social: 1.0, hunger: 0.95, energy: 1.0, scuffle: 1.45 } }
};
D.PET_TRAITS = TRAITS;
const CHATTER = D.PET_CHATTER = {
  roast: ['주인님 또 간식 까먹었지?!', '이 카페 인테리어… 음… 노코멘트.', '주인님 조이스틱 쓰는 거 귀엽던데?', '사진 찍어 줄게요? 아니면 도감이나 채워요~', '우리 집 서열 1위는 나야. 아시겠어?', '주인님은 카페 구경만 하고 손이 없어~', '그 레벨에 그 실력이야? …농담이야!', '오늘도 주인님 발소리에 다들 숨었어 ㅋㅋ', '간식 줄 때만 다정한 거 다 알아!'],
  affection: ['주인님 곁이 제일 편해!', '오늘 하루도 함께해서 행복해!', '우리 주인이 세상에서 제일 멋져!', '쓰다듬어 주면 꼬리가 저절로 흔들려~', '주인님이 만든 카페 진짜 최고야!', '오늘도 좋은 냄새가 나!'],
  banter: ['야, 내 자리 좀 비켜봐!', '너 또 간식 몰래 먹었지?!', '오늘 누가 제일 귀엽나 대회 열자!', '내 꼬리가 더 폭신한 거 아냐?', '우리 팀 누가 이길까? 내가 더 빨라!', '잠깐만, 내 춤 좀 보고 가!', '너 발바닥 자랑해 봐!'],
  skeleton: ['앗! 유령 손님이 왔어! 무서워 💧', '유령이 우리 간식을 노려! 받아라!', '야! 떠도는 손님, 그건 내 의자야!', '얘네 투명하다고 만만하게 보면 안 돼!', '쿵! 쾅! 우리 탐험대가 이기겠지!', '유령도 카페 손님이면 예의를 지켜야지!'],
  trick: ['재롱 1번! 빙그르르~', '보셨나요? 지금 한 바퀴요!', '짠! 폴짝 폴짝!', '이 춤 이름은… 나도 몰라!'],
  quarrel: ['시비 걸지 마! 나 지금 기분 좋아!', '누가 먼저 건드렸어?!', '봐라, 한 판 붙어?', '흥! 이 싸움은 내 승리다!'],
  hungry: ['배고파… 버거 냄새가 어디서 나지?', '주인님! 밥 시간 지났어요!', '저기 접시에서 뭔가 좋은 냄새가…'],
  sleepy: ['하암… 조금만 침대에서…', '나른해… 꿀잠 예약!']
};
function pick(a){ return a[(Math.random() * a.length) | 0]; }

const AI = W.cafeAI = { pets: [], skeleton: null, skeletonT: 0, selected: null, edit: false, editSel: null, preview: null, dragged: null, cam: { yaw: 0, pitch: 0.19, dist: 11.6, tx: 0, tz: 0 }, chatterT: 9 };
/* v144(#43957): 펫 터치 → 3D 클로즈업 포커스 + 배타 패널(인기 3·메뉴·주문 말풍선 자동 비움) */
W.cafeSelect = function(uid){ AI.selected = uid; try { if (W.cafe3dFocusEnter) W.cafe3dFocusEnter(uid); } catch (e) {} try { if (W.cafeDiet) W.cafeDiet.note('pet', true); } catch (e) {} W.renderCafePetCard(); return true; };
W.cafeDeselect = function(){ AI.selected = null; try { if (W.cafe3dFocusExit) W.cafe3dFocusExit(); } catch (e) {} try { if (W.cafeDiet) W.cafeDiet.note('pet', false); } catch (e) {} W.renderCafePetCard(); return true; };
/* v78(#41782): 일반 모드에서 가구를 탭하면 톡 튀며 이름·레벨 안내 (살아있는 공간 인터랙션) */
W.cafeTapFurn = function(slot){
  const Cf = W.cafe; const fm = Cf && Cf.furnMeshes && Cf.furnMeshes.find(f => f.slot === slot); if (!fm) return null;
  fm.bounce = 0.85;
  if (Cf.fx) Cf.fx.ring(fm.wrap.position.x, fm.wrap.position.z, { color: 0xffe08a, r0: 0.25, r1: 1.25, life: 0.4 });
  const def = D.FURN_BY_ID[fm.id]; if (def && UI.toast) UI.toast(def.ko + ' · Lv.' + (fm.lv || 1), 'good');
  try { Sfx().click && Sfx().click(); } catch (e) {}
  return fm.slot;
};
function needDeficit(n){ return Math.pow((100 - clamp(n, 0, 100)) / 100, 1.6); }
function cafeAdj(){ // 가구 광고(advertisement) 목록
  const out = []; const Cf = W.cafe; if (!Cf || !Cf.furnMeshes) return out;
  Cf.furnMeshes.forEach(fm => { const f = D.FURN_BY_ID[fm.id]; if (f && f.adv) out.push({ x: fm.wrap && fm.wrap.position ? fm.wrap.position.x : fm.pos.x, z: fm.wrap && fm.wrap.position ? fm.wrap.position.z : fm.pos.z, adv: f.adv, id: fm.id, lv: fm.lv || 1 }); });
  return out;
}
function scoreOption(p, opt, ads, curTarget){
  let s = 0; const mod = TRAITS[p.trait].mod;
  if (opt.kind === 'need') { s = needDeficit(p.needs[opt.need]) * opt.w * (mod[opt.need] || 1) * (1 + (opt.lv - 1) * 0.25) - Math.hypot(opt.x - p.x, opt.z - p.z) * 0.03; }
  else if (opt.kind === 'social') { s = needDeficit(p.needs.social) * 1.1 * (mod.social || 1) + 0.15 * (p.mood / 100) - Math.hypot(opt.x - p.x, opt.z - p.z) * 0.025; }
  else if (opt.kind === 'quarrel') { s = needDeficit(p.needs.fun) * 0.7 * (mod.scuffle || 1) + (p.trait === 'grumpy' || p.trait === 'rival' || p.trait === 'playful' ? 0.55 : -0.4); }
  else if (opt.kind === 'flee') { s = p.trait === 'timid' ? 1.6 : -1; }
  else if (opt.kind === 'wander') s = 0.22;
  if (curTarget && opt.key === curTarget) s += 0.2; // 히스테리시스(깜빡임 방지)
  return s;
}
W.cafeAIInit = function(){
  const Cf = W.cafe; if (!Cf) return; const rng = D._rng(Date.now() & 0xffff);
  AI.pets = Cf.pets.map((cp, i) => {
    const keys = Object.keys(TRAITS);
    return { uid: cp.uid, key: cp.ent.key, trait: keys[(i * 5 + Math.floor(rng() * 6)) % keys.length], needs: { hunger: 35 + rng() * 45, fun: 35 + rng() * 45, social: 35 + rng() * 45, energy: 35 + rng() * 45 }, mood: 60 + Math.floor(rng() * 25), target: null, cur: null, action: 'idle', actionT: 0, inside: true, line: '' };
  });
  AI.skeleton = null; AI.chatterT = 8; AI.selected = null; AI.greetT = 0.55; W.renderCafePetCard();
  if (Cf.visitors) Cf.visitors.forEach(() => {});
};
W.cafeSpawnSkeleton = function(){
  const Cf = W.cafe; if (!Cf || AI.skeleton) return null;
  let grp;
  /* v121: 카페 손님 = Quaternius Ultimate Monsters flying/ghost (유령 손님) — 사람형 해골 모델 제거 */
  let mc = null; try { mc = W.monClone ? W.monClone('flying/ghost', { h: 1.5, shadow: false, center: true }) : null; } catch (e) { mc = null; }
  if (mc) { grp = mc.group; if (mc.acts.idle) mc.acts.idle.play(); AI.skeletonMixer = mc.mixer; }
  else { grp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.4), new THREE.MeshStandardMaterial({ color: 0xe8e4d8 })); grp.position.y = 0.6; AI.skeletonMixer = null; }
  grp.position.set(2.8, 0, 2.4); Cf.scene.add(grp);
  AI.skeleton = { group: grp, x: 2.8, z: 2.4, tx: -1.5, tz: -1.0, wait: 2.5, ph: Math.random() * 6, scuffle: 0 };
  UI.toast('유령 손님이 카페에 들어왔어요! 용감한 펫들은 시비를 걸지도 몰라요.', 'warn');
  return AI.skeleton;
};
W.cafeClearSkeleton = function(){ const Cf = W.cafe; if (AI.skeleton) { try { Cf.scene.remove(AI.skeleton.group); } catch (e) {} AI.skeleton = null; } };
W.updateCafeAI = function(dt){
  const Cf = W.cafe; if (!Cf || !Cf.pets) return;
  const t = Cf.t || 0; const ads = cafeAdj();
  /* v87: 카페 입장 인사 — 주인 펫·손님 말풍선/이모트를 1회 선명하게 띄운다 */
  if (AI.greetT > 0) {
    AI.greetT -= dt;
    if (AI.greetT <= 0) {
      const GL = ['어서 오세요, 주인님!', '오늘 카페 영업 시작!'];
      (Cf.pets || []).slice(0, 1).forEach((cp, i) => { setTimeout(() => { try { if (D.app && D.app.mode === 'cafe') { W.cafeBubble(cp, GL[0]); W.cafeEmote(cp, 'heart'); try { cp.pet.setState('cheer', { restart: true }); cp.cheerT = 0.7; } catch (e) {} } } catch (e) {} }, 0); });
      (Cf.visitors || []).slice(0, 1).forEach((v, i) => { setTimeout(() => { try { if (D.app && D.app.mode === 'cafe') { W.cafeBubble(v, '어서 와요! 좋은 냄새~'); W.cafeEmote(v, 'music'); } } catch (e) {} }, 2600); });
    }
  }
  // 스켈레톤 손님 행동
  if (AI.skeleton) {
    const sk = AI.skeleton; sk.wait -= dt;
    if (sk.wait <= 0) { sk.tx = -3.5 + Math.random() * 7; sk.tz = -2.5 + Math.random() * 5.5; sk.wait = 2.5 + Math.random() * 3; }
    const dx = sk.tx - sk.x, dz = sk.tz - sk.z, d = Math.hypot(dx, dz) || 1;
    if (d > 0.2) { sk.x += dx / d * 0.9 * dt; sk.z += dz / d * 0.9 * dt; }
    sk.group.position.set(sk.x, Math.abs(Math.sin(t * 5 + sk.ph)) * 0.12, sk.z); sk.group.rotation.y = Math.atan2(dx, dz); if (AI.skeletonMixer) AI.skeletonMixer.update(dt);
    sk.scuffle = Math.max(0, sk.scuffle - dt);
    if (Math.random() < dt * 0.05) W.cafeClearSkeleton();
  }
  if (Cf.visitors) { const sh = D.game.settings.showRemotePets !== false; Cf.visitors.forEach(v => { if (v.pet && v.pet.group.visible !== sh) v.pet.group.visible = sh; }); }
  for (let i = 0; i < AI.pets.length; i++) {
    const p = AI.pets[i]; const cp = Cf.pets.find(q => q.uid === p.uid); if (!cp) continue;
    // 욕구 감쇠
    p.needs.hunger = clamp(p.needs.hunger - dt * 0.62, 0, 100); p.needs.fun = clamp(p.needs.fun - dt * 0.5, 0, 100); p.needs.social = clamp(p.needs.social - dt * 0.42, 0, 100); p.needs.energy = clamp(p.needs.energy - dt * 0.38, 0, 100);
    p.mood = clamp(20 * 4 - (p.needs.hunger + p.needs.fun + p.needs.social + p.needs.energy) * 0.2 + 20, 0, 100); p.mood = clamp(Math.round(p.mood), 0, 100);
    // 행동 중
    if (p.action !== 'idle' && p.actionT > 0) {
      p.actionT -= dt;
      if (p.actionT <= 0) { p.action = 'idle'; cp.pet.setState('idle'); p.target = null; p.cur = null; cp._decT = 0.35; }
      continue;
    }
    p.x = cp.x; p.z = cp.z;
    if (cp._decT == null) cp._decT = 0; cp._decT -= dt;
    const arrived = !p.target || Math.hypot(cp.x - cp.tx, cp.z - cp.tz) < 0.4;
    /* v116: social 목표 완료 시 상대 펫 — 결정 블록 안 const ocp를 블록 밖에서 참조하던 ReferenceError(ocp is not defined) 수정 */
    const _socOther = AI.pets.filter(q => q.uid !== p.uid)[0]; const _socCp = _socOther && Cf.pets.find(q => q.uid === _socOther.uid);
    // 도착 → 다음 행동 재선정 (top-2 무작위 + 히스테리시스)
    if (arrived && cp._decT <= 0) {
      const opts = [];
      ads.forEach((ad, ai) => { Object.keys(ad.adv).forEach(need => { opts.push({ key: 'need:' + need + ':' + ai, kind: 'need', need, w: ad.adv[need], x: ad.x, z: ad.z, adId: ad.id, lv: ad.lv }); }); });
      const other = AI.pets.filter(q => q.uid !== p.uid)[0]; const ocp = other && Cf.pets.find(q => q.uid === other.uid);
      if (ocp) opts.push({ key: 'social', kind: 'social', x: ocp.x, z: ocp.z, ocpUid: ocp.uid });
      opts.push({ key: 'wander', kind: 'wander', x: -4.4 + Math.abs((i * 2.3 + t * 0.21) % 8.8), z: -2.4 + Math.abs((i * 1.7 + t * 0.17) % 5.6) });
      if (AI.skeleton) { opts.push({ key: 'scuffle', kind: 'quarrel', x: AI.skeleton.x, z: AI.skeleton.z }); if (p.trait === 'timid') opts.push({ key: 'flee', kind: 'flee', x: -5.2, z: 2.8 }); }
      opts.forEach(o => o.score = scoreOption(p, o, ads, p.cur));
      opts.sort((a2, b2) => b2.score - a2.score);
      const top = opts.slice(0, 3).filter(o => o.score > 0.03);
      if (top.length) {
        const pickO = top[Math.min(top.length - 1, (Math.random() * Math.min(2, top.length)) | 0)];
        p.cur = pickO.key; p.target = pickO; cp._decT = 0.3;
        /* v78(#41782): 목표 지점이 가구 안이면 블로커 밖으로 밀어내 펫이 가구 앞에 자연스럽게 선다 */
        if (pickO.kind === 'wander') { const poW = W.cafePushOut ? W.cafePushOut(clamp(pickO.x, -5.0, 5.0), clamp(pickO.z, -3.0, 3.2), 0.34) : [clamp(pickO.x, -5.0, 5.0), clamp(pickO.z, -3.0, 3.2)]; cp.tx = poW[0]; cp.tz = poW[1]; }
        else { const poN = W.cafePushOut ? W.cafePushOut(clamp(pickO.x + (Math.random() - 0.5) * 0.7, -5.0, 5.0), clamp(pickO.z + (Math.random() - 0.5) * 0.7, -3.0, 3.2), 0.34) : [clamp(pickO.x + (Math.random() - 0.5) * 0.7, -5.0, 5.0), clamp(pickO.z + (Math.random() - 0.5) * 0.7, -3.0, 3.2)]; cp.tx = poN[0]; cp.tz = poN[1]; }
      } else { p.target = null; cp.tx = cp.x; cp.tz = cp.z; cp._decT = 0.5; }
    }
    const nearT = p.target && Math.hypot(cp.x - cp.tx, cp.z - cp.tz) < 0.4;
    if (nearT && p.action === 'idle' && (cp._actT == null || cp._actT <= 0)) {
      const tg = p.target;
      const ocpThe = (tg && tg.ocpUid && Cf.pets.find(q => q.uid === tg.ocpUid)) || _socCp;
      if (tg.kind === 'wander') { p.target = null; p.cur = null; cp._decT = 0.25; }
      else {
      cp._actT = 1.6; p.action = tg.kind === 'need' ? 'need' : tg.kind; p.actionT = tg.kind === 'need' ? 1.9 : 1.5;
      if (tg.kind === 'need') {
        if (tg.need === 'hunger') { p.needs.hunger = clamp(p.needs.hunger + 34, 0, 100); cp.pet.setState('eat', { restart: true }); W.cafeEmote(cp, 'happy'); cp.flipT = 0.95; cp.flipY = 0; }
        else if (tg.need === 'fun') { p.needs.fun = clamp(p.needs.fun + 30, 0, 100); p.needs.energy = clamp(p.needs.energy + 6, 0, 100); cp.pet.setState('cheer', { restart: true }); W.cafeEmote(cp, 'star'); cp.flipT = 0.95; }
        else if (tg.need === 'energy') { p.needs.energy = clamp(p.needs.energy + 36, 0, 100); cp.pet.setState('sleep'); W.cafeEmote(cp, 'sleep'); if (Math.random() < 0.35) W.cafeBubble(cp, pick(CHATTER.sleepy)); }
        else if (tg.need === 'social') { p.needs.social = clamp(p.needs.social + 30, 0, 100); cp.pet.setState('cheer', { restart: true }); W.cafeEmote(cp, 'music'); if (Math.random() < 0.5) W.cafeBubble(cp, pick(Math.random() < 0.5 ? CHATTER.affection : CHATTER.banter)); }
      } else if (tg.kind === 'social' && ocpThe) {
        p.needs.social = clamp(p.needs.social + 26, 0, 100); p.needs.fun = clamp(p.needs.fun + 12, 0, 100); cp.pet.setState('cheer', { restart: true }); W.cafeEmote(cp, Math.random() < 0.5 ? 'heart' : 'laugh');
        W.cafeBubble(cp, pick(Math.random() < 0.55 ? CHATTER.banter : CHATTER.affection));
        if (Math.random() < 0.3) W.cafeBubble(ocpThe, pick(CHATTER.banter));
      } else if (tg.kind === 'quarrel' && AI.skeleton) {
        p.needs.fun = clamp(p.needs.fun + 24, 0, 100); cp.pet.setState('attack', { restart: true }); W.cafeEmote(cp, 'anger'); AI.skeleton.scuffle = 1.2;
        if (Cf.fx) { Cf.fx.burst((cp.x + AI.skeleton.x) / 2, 0.9, (cp.z + AI.skeleton.z) / 2, { color: 0xffd45e, count: 12, speed: 2.4, up: 2.2, size: 0.3, life: 0.6 }); }
        cp.flipT = 0.95; cp.flipY = 0; cp.knockAI = { t: 0.3, vx: (cp.x - AI.skeleton.x) * 2.5, vz: (cp.z - AI.skeleton.z) * 2.5 };
        W.cafeBubble(cp, pick(CHATTER.quarrel));
        try { Sfx().bonk && Sfx().bonk(); } catch (e) {}
      } else if (tg.kind === 'flee' && AI.skeleton) {
        p.needs.energy = clamp(p.needs.energy - 8, 0, 100); cp.pet.setState('flee'); W.cafeEmote(cp, 'drop'); W.cafeBubble(cp, pick(['힝… 유령 무서워 💧', '살려줘~!', '저리 가 유령!']));
        if (Cf.fx) Cf.fx.burst(cp.x, 0.8, cp.z, { color: 0x8fd3ff, count: 8, speed: 1.8, up: 1.8, size: 0.24, life: 0.5 });
      } else { p.target = null; p.action = 'idle'; }
      }
    }
    if (cp._actT != null) cp._actT -= dt;
    // 넉백 스커플 바운스
    if (cp.knockAI && cp.knockAI.t > 0) { cp.knockAI.t -= dt; cp.x = clamp(cp.x + cp.knockAI.vx * dt, -6.0, 6.0); cp.z = clamp(cp.z + cp.knockAI.vz * dt, -4.2, 4.4); cp.tx = cp.x; cp.tz = cp.z; }
    // AI가 목표를 계속 유지하도록 대기 시간 고정
    cp.wait = 999;
  }
  // 가끔 떠드는 방명록
  AI.chatterT -= dt;
  if (AI.chatterT <= 0 && AI.pets.length) { AI.chatterT = 9 + Math.random() * 7; const cp = Cf.pets[(Math.random() * Cf.pets.length) | 0]; if (cp) { const p = AI.pets.find(q => q.uid === cp.uid); if (p) W.cafeBubble(cp, pick([pick(CHATTER.roast), pick(CHATTER.affection), pick(CHATTER.banter), pick(CHATTER.trick)])); } }
  // 자유 카메라 업데이트 (월드 카메라 코드가 AI.cam 사용)
};
const AD_DEBUG = false;
W._aiDebug = { scoreOption, cafeAdj, needDeficit };
W.cafeEmote = function(cp, kind){ if (!cp || !W.cafe.cam) return; const hy = (cp.pet && cp.pet.height ? cp.pet.height : 0.72) + 0.35; if (UI.emoteAt) UI.emoteAt(kind, cp.x, hy, cp.z, W.cafe.cam, 1.5); };
const _bubbleT = {};
W.applyVisibilityPrefs = function(){ const sh = D.game.settings.showRemotePets !== false; const Cf = W.cafe; if (Cf && Cf.visitors) Cf.visitors.forEach(v => { if (v.pet) v.pet.group.visible = sh; }); if (W.multiplayer && W.multiplayer.peers) Object.values(W.multiplayer.peers).forEach(p => { if (p.model) p.model.group.visible = sh; }); };
/* v87: 카페 말풍선 — 존재하지 않던 #cafeBubbleLayer 대신 3D 머리 위로 따라다니는 UI.bubbleAt 으로 렌더(펫·손님 공용) */
W.cafeBubble = function(cp, text){
  if (D.game.settings.showBubbles === false) return; if (!cp || !text) return;
  const now = performance.now(); if (_bubbleT[cp.uid] && now - _bubbleT[cp.uid] < 2400) return; _bubbleT[cp.uid] = now;
  cp.bubble = { text, t: 2.4 };
  const Cf = W.cafe; const hy = ((cp.pet && cp.pet.height) ? cp.pet.height : 0.78) + 0.38;
  try {
    if (D.UI && D.UI.bubbleAt && Cf && Cf.cam) D.UI.bubbleAt(String(text), cp.x, hy, cp.z, Cf.cam, 2.4);
    else { const layer = document.getElementById('cafeBubbleLayer'); if (layer) { const el = document.createElement('div'); el.className = 'cafe-bubble'; el.textContent = text; layer.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 2500); } }
  } catch (e) {}
  if (AI.selected === cp.uid) W.renderCafePetCard();
};

/* ---------------- 탭한 펫 카드 & 직접 상호작용 ---------------- */
W.renderCafePetCard = function(){
  const el = $('#cafePetCard'); if (!el) return;
  const Cf = W.cafe; const p = AI.pets.find(q => q.uid === AI.selected); const cp = p && Cf && Cf.pets.find(q => q.uid === p.uid);
  if (!p || !cp) { el.classList.remove('on'); el.innerHTML = ''; return; }
  const tr = TRAITS[p.trait]; const ent = cp.ent;
  const bar = (label, v, cls) => '<div class="need ' + cls + '"><span>' + label + '</span><i><em style="width:' + Math.round(v) + '%"></em></i></div>';
  el.innerHTML = '<button type="button" class="pc-close" id="cafePetClose" aria-label="닫기">' + (UI.ICON.close || '×') + '</button>' +
    '<div class="pc-head"><img src="' + W.portrait(cp.ent.key) + '" alt=""><div class="pc-info"><b>' + esc(D.PETS[ent.key].ko) + ' <em>Lv.' + ent.lvl + '</em></b><span class="pc-trait">' + UI.icon('spark') + esc(tr.ko) + ' · 기분 ' + p.mood + '%</span></div></div>' +
    '<div class="pc-needs">' + bar('배고픔', p.needs.hunger, 'hunger') + bar('재미', p.needs.fun, 'fun') + bar('사회', p.needs.social, 'social') + bar('에너지', p.needs.energy, 'energy') + '</div>' +
    (p.line ? '<div class="pc-line">“' + esc(p.line) + '”</div>' : '') +
    '<div class="pc-acts">' +
      '<button type="button" class="pc-act" data-pet-act="tease">' + UI.icon('anger') + '시비 걸기</button>' +
      '<button type="button" class="pc-act" data-pet-act="play">' + UI.icon('spark') + '놀아주기</button>' +
      '<button type="button" class="pc-act" data-pet-act="trick">' + UI.icon('music') + '재롱</button>' +
      '<button type="button" class="pc-act" data-pet-act="snack">' + UI.icon('snack') + '간식</button>' +
      '<button type="button" class="pc-act" data-pet-act="pet">' + UI.icon('heart') + '쓰다듬기</button>' +
    '</div>';
  el.classList.add('on');
};
W.cafeInteract = function(uid, act){
  const Cf = W.cafe; const p = AI.pets.find(q => q.uid === uid); const cp = Cf && Cf.pets.find(q => q.uid === uid); if (!p || !cp) return { ok: false };
  const ent = cp.ent; const g = D.game; let line = '', emote = 'sparkle', res = { ok: true, action: act };
  if (act === 'tease') { p.needs.fun = clamp(p.needs.fun + 14, 0, 100); p.mood = clamp(p.mood - (p.trait === 'grumpy' ? 6 : 2), 0, 100); emote = 'anger'; cp.pet.setState('attack', { restart: true }); cp.flipT = 0.95; line = pick(CHATTER.quarrel); }
  else if (act === 'play') { p.needs.fun = clamp(p.needs.fun + 28, 0, 100); p.needs.energy = clamp(p.needs.energy - 8, 0, 100); p.mood = clamp(p.mood + 8, 0, 100); emote = pick(['laugh', 'music', 'star']); cp.pet.setState('cheer', { restart: true }); cp.flipT = 0.95; line = pick(CHATTER.trick); }
  else if (act === 'trick') { p.needs.fun = clamp(p.needs.fun + 18, 0, 100); p.needs.social = clamp(p.needs.social + 12, 0, 100); p.mood = clamp(p.mood + 6, 0, 100); emote = 'music'; cp.pet.setState('cheer', { restart: true }); cp.flipT = 0.95; line = pick(CHATTER.trick); }
  else if (act === 'snack') { if (g.snacks > 0) { g.snacks -= 1; p.needs.hunger = clamp(p.needs.hunger + 40, 0, 100); p.mood = clamp(p.mood + 10, 0, 100); D.save(); UI.refreshHud(); emote = 'heart'; cp.pet.setState('eat', { restart: true }); cp.flipT = 0.95; line = pick(['냠냠! 주인님 최고!!', '이 간식… 사랑해요!', '와아! 하나 더 줘요!']); if (Math.random() < 0.35) line = pick(CHATTER.roast); } else { line = '간식이 없잖아요… 주인님!'; emote = 'question'; } }
  else if (act === 'pet') { p.needs.social = clamp(p.needs.social + 20, 0, 100); p.mood = clamp(p.mood + 12, 0, 100); emote = 'heart'; cp.pet.setState('cheer', { restart: true }); line = pick(CHATTER.affection); }
  p.line = line;
  W.cafeEmote(cp, emote);
  if (Cf.fx) { Cf.fx.burst(cp.x, 0.9, cp.z, { color: act === 'tease' ? 0xff8a7a : 0xffe08a, count: 10, speed: 2.0, up: 2.2, size: 0.26, life: 0.6 }); Cf.fx.ring(cp.x, cp.z, { color: act === 'tease' ? 0xff8a7a : 0xffe08a, r0: 0.25, r1: 1.6, life: 0.45 }); }
  W.cafeBubble(cp, line);
  try { Sfx()[(act === 'tease' ? 'bonk' : act === 'snack' ? 'harvest' : 'petHappy')] && Sfx()[act === 'tease' ? 'bonk' : act === 'snack' ? 'harvest' : 'petHappy'](); } catch (e) {}
  res.line = line; res.mood = p.mood; res.needs = Object.assign({}, p.needs);
  W.renderCafePetCard();
  return res;
};
/* ---------------- 카페 미니 작업: 툴바 · 카메라 · 가구 편집 · 레이캐스트 ---------------- */
W.cafeEditEnter = function(){ try { if (W.cafeDiet) W.cafeDiet.close(); } catch (e) {} AI.edit = true; AI.editSel = null; document.body.classList.add('cafe-editing'); const bar = $('#cafeEditBar'); if (bar) bar.classList.add('on'); };
W.cafeEditExit = function(){ AI.edit = false; AI.editSel = null; document.body.classList.remove('cafe-editing'); const bar = $('#cafeEditBar'); if (bar) bar.classList.remove('on'); if (AI.preview) { AI.preview.visible = false; } };
W.cafeEditRotate = function(){
  const g = D.game; const s = AI.editSel; if (!s) { UI.toast('먼저 배치된 가구를 탭해 선택하세요.', 'warn'); return false; }
  g.furnitureRot[s.slot] = ((g.furnitureRot[s.slot] || 0) + 1) % 4;
  W.rebuildCafeFurniture(); W.cafeEditReselect(s.slot); W.cafeAIRequery(); D.save(); return true;
};
W.cafeEditStore = function(){
  const g = D.game; const s = AI.editSel; if (!s) return false;
  const id = g.furnSlots[s.slot]; if (!id) return false;
  delete g.furnSlots[s.slot]; if (g.furniture[id]) g.furniture[id].n = Math.max(0, (g.furniture[id].n || 1) - 1);
  AI.editSel = null; W.rebuildCafeFurniture(); W.cafeAIRequery(); D.save(); UI.toast('가구를 보관했어요!', 'good'); return true;
};
W.cafeEditReselect = function(slot){ AI.editSel = W.cafe.furnMeshes.find(f => f.slot === slot) || null; };
W.cafeAIRequery = function(){ AI.pets.forEach(p => { p.cur = null; const cp = W.cafe.pets.find(q => q.uid === p.uid); if (cp) cp._aiT = null; }); };
W.cafeMoveSelected = function(slotIdx){ // 선택한 가구를 새 슬롯으로 이동
  const g = D.game; if (!AI.editSel) return false; const from = AI.editSel.slot; const id = g.furnSlots[from]; if (!id) return false;
  const f = D.FURN_BY_ID[id]; const kind = f.kind; const pre = kind === 'floor' ? 'f' : 'c'; const targetSlot = pre + slotIdx;
  const arr = kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS; if (!arr[slotIdx]) return false;
  if (g.furnSlots[targetSlot] && g.furnSlots[targetSlot] !== id) { UI.toast('그 자리엔 이미 가구가 있어요!', 'warn'); return false; }
  delete g.furnSlots[from]; g.furnSlots[targetSlot] = id; W.rebuildCafeFurniture(); W.cafeEditReselect(targetSlot); W.cafeAIRequery(); D.save(); return true;
};
const _ray = new window.THREE.Raycaster(), _ndc = new window.THREE.Vector2();
function cafePickAt(clientX, clientY, mode){
  const Cf = W.cafe; if (!Cf || !Cf.cam) return null; const r = W.canvas.getBoundingClientRect();
  _ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  _ray.setFromCamera(_ndc, Cf.cam);
  if (mode === 'pet') {
    const targets = []; Cf.pets.forEach(cp => { cp.pet.group.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.userData._petUid = cp.uid; o.userData._visIdx = null; targets.push(o); } }); });
    (Cf.visitors || []).forEach((v, vi) => { v.pet.group.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.userData._petUid = null; o.userData._visIdx = vi; targets.push(o); } }); });
    const hits = _ray.intersectObjects(targets, false);
    if (hits.length) { let o = hits[0].object; while (o && o.userData._petUid == null && o.userData._visIdx == null) o = o.parent; if (o && o.userData._petUid != null) return { uid: o.userData._petUid }; if (o && o.userData._visIdx != null) return { vis: o.userData._visIdx }; }
    return null;
  }
  if (mode === 'furn') {
    const targets = []; Cf.furnMeshes.forEach(fm => fm.wrap.traverse(o => { if (o.isMesh) { o.userData._slot = fm.slot; targets.push(o); } }));
    const hits = _ray.intersectObjects(targets, false);
    if (hits.length) { let o = hits[0].object; while (o && o.userData._slot == null) o = o.parent; return o && o.userData._slot != null ? { slot: o.userData._slot } : null; }
    // 바닥 평면 → 슬롯 스냅
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const pt = new THREE.Vector3(); if (_ray.ray.intersectPlane(plane, pt)) return { x: pt.x, z: pt.z };
  }
  return null;
}
let _cafePtr = null;
function bindCafeInput(){
  const cv = W.canvas; if (!cv || cv._cafeBound) return; cv._cafeBound = true;
  const ptrs = new Map();
  cv.addEventListener('pointerdown', (e) => {
    if (D.app.mode !== 'cafe') return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, t0: performance.now() });
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    _cafePtr = e.pointerId;
  });
  cv.addEventListener('pointermove', (e) => {
    if (D.app.mode !== 'cafe') return; const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) p.moved = true;
    const size = ptrs.size;
    if (size >= 2) {
      const arr = Array.from(ptrs.values()); const d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      if (AI._pinch) { const ratio = d / AI._pinch; AI.cam.dist = clamp(AI.cam.dist / ratio, 2.6, 16); } AI._pinch = d;
      AI.cam.tx = clamp(AI.cam.tx - dx * 0.012, -3.6, 3.6); AI.cam.tz = clamp(AI.cam.tz + dy * 0.012, -2.6, 3.6);
    } else if (size === 1) {
      if (AI.edit && AI.editSel && p.moved) { // 가구 드래그 미리보기
        const hit = cafePickAt(e.clientX, e.clientY, 'furn'); if (hit && hit.x != null) { ensurePreview(); AI.preview.visible = true; AI.preview.position.set(hit.x, 0.05, hit.z); AI._dragPos = { x: hit.x, z: hit.z }; }
        else if (p.moved) { AI.cam.yaw -= dx * 0.008; AI.cam.pitch = clamp(AI.cam.pitch + dy * 0.006, 0.08, 1.25); }
      } else if (p.moved) { AI.cam.yaw -= dx * 0.008; AI.cam.pitch = clamp(AI.cam.pitch + dy * 0.006, 0.08, 1.25); }
    }
  });
  const up = (e) => {
    if (D.app.mode !== 'cafe') return; const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) AI._pinch = null; if (ptrs.size) return;
    if (p.moved) {
      if (AI.edit && AI.editSel && AI._dragPos) { // 가장 가까운 슬롯으로 스냅
        const f = D.FURN_BY_ID[W.field && 0 || D.game.furnSlots[AI.editSel.slot]] || {}; const id = D.game.furnSlots[AI.editSel.slot]; const ff = D.FURN_BY_ID[id]; if (ff) { const arr = ff.kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS; let bi = 0, bd = 1e9; arr.forEach((s, i) => { const d = Math.hypot(s.x - AI._dragPos.x, s.z - AI._dragPos.z); if (d < bd) { bd = d; bi = i; } }); W.cafeMoveSelected(bi); } AI._dragPos = null; if (AI.preview) AI.preview.visible = false;
      }
      return;
    }
    if (AI.edit) {
      const hit = cafePickAt(e.clientX, e.clientY, 'furn');
      if (hit && hit.slot) { AI.editSel = W.cafe.furnMeshes.find(f => f.slot === hit.slot) || null; if (AI.editSel && W.cafe.fx) W.cafe.fx.ring(AI.editSel.pos.x, AI.editSel.pos.z, { color: 0xffe033, r0: 0.3, r1: 1.4, life: 0.4 }); }
      return;
    }
    const pet = cafePickAt(e.clientX, e.clientY, 'pet');
    if (pet && pet.uid != null) { W.cafeSelect(pet.uid); return; }
    if (pet && pet.vis != null) { try { W.cafeServeVisitor(pet.vis); } catch (er) {} return; }
    if (AI.selected != null) { W.cafeDeselect(); }
    const furHit = cafePickAt(e.clientX, e.clientY, 'furn');
    if (furHit && furHit.slot) { W.cafeTapFurn(furHit.slot); return; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); AI._pinch = null; });
  cv.addEventListener('wheel', (e) => { if (D.app.mode !== 'cafe') return; e.preventDefault(); AI.cam.dist = clamp(AI.cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 2.6, 16); }, { passive: false });
  cv.addEventListener('dblclick', () => { if (D.app.mode === 'cafe') { AI.cam.yaw = 0; AI.cam.pitch = 0.19; AI.cam.dist = 11.6; AI.cam.tx = 0; AI.cam.tz = 0; } });
}
function ensurePreview(){
  if (AI.preview) return; const Cf = W.cafe; if (!Cf || !Cf.scene) return;
  const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 24), new THREE.MeshBasicMaterial({ color: 0xffe033, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; Cf.scene.add(m); AI.preview = m;
}
W.cafeCameraState = function(){ return { yaw: +AI.cam.yaw.toFixed(2), pitch: +AI.cam.pitch.toFixed(2), dist: +AI.cam.dist.toFixed(2), tx: +AI.cam.tx.toFixed(2), tz: +AI.cam.tz.toFixed(2) }; };
W.cafeAIState = function(){
  const Cf = W.cafe;
  return { pets: AI.pets.map(p => { const cp = Cf && Cf.pets.find(q => q.uid === p.uid); return { uid: p.uid, key: p.key, trait: p.trait, traitKo: TRAITS[p.trait].ko, needs: { hunger: Math.round(p.needs.hunger), fun: Math.round(p.needs.fun), social: Math.round(p.needs.social), energy: Math.round(p.needs.energy) }, mood: p.mood, action: p.action, target: p.cur, x: cp ? +cp.x.toFixed(2) : 0, z: cp ? +cp.z.toFixed(2) : 0, line: p.line }; }),
    selected: AI.selected, edit: AI.edit, editSel: AI.editSel ? AI.editSel.slot : null, skeleton: !!AI.skeleton, cam: W.cafeCameraState(), chatterLines: Object.values(CHATTER).reduce((n, a) => n + a.length, 0), furnAds: cafeAdj().length, orders: W.cafeOrderState ? W.cafeOrderState() : [] };
};

/* ================================================================ 4) 설정 · 정보 패널 (오버라이드) */
UI.renderMenu = function(){
  const g = D.game; const s = g.settings; const body = $('#menuBody'); if (!body) return;
  const zi = UI.arcade && UI.arcade.zoneInfo ? UI.arcade.zoneInfo() : { zone: '광장', day: 1, phase: '낮' };
  const hg = W.heroGear ? W.heroGear() : null; const a = g.arcade || {}; const hot = D.arcadeHotInfo();
  const trophies = Object.values(g.trophies || {}).filter(Boolean).length;
  const fs = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  const iosGuide = !!(D.Fullscreen && D.Fullscreen.needsGuide && D.Fullscreen.needsGuide());
  const gfxMode = s.gfxMode || 'auto';
  body.innerHTML =
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('spark') : '') + '모험가</h4>' +
      (hg ? '<div class="opt-row hero"><span><b>' + hg.ko + ' Lv.' + hg.gearLv + '</b><small>' + esc(hg.weapon) + ' · ATK ' + hg.atk + '</small></span><button type="button" id="optHero" class="mbtn">' + (UI.icon ? UI.icon('swap') : '') + '캐릭터 변경</button></div>' : '') +
    '</div>' +
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('gear') : '') + '화면 · 조작</h4>' +
      '<div class="opt-row"><span>그래픽</span><div class="seg-btns">' + [['auto', '자동'], ['low', '절약'], ['mid', '보통'], ['high', '높음']].map(([k, v]) => '<button type="button" class="seg ' + (gfxMode === k ? 'on' : '') + '" data-gfx="' + k + '">' + v + '</button>').join('') + '</div></div>' +
      '<div class="opt-row"><span>카메라 감도</span><label class="slider"><input id="optCamSens" type="range" min="0.4" max="1.8" step="0.1" value="' + (s.camSens || 1) + '"><output>' + (s.camSens || 1) + '</output></label></div>' +
      '<div class="opt-row"><span>자동 추적 카메라</span><button type="button" id="optAutoFollow" class="mbtn toggle ' + (s.autoFollow ? 'on' : '') + '">' + (s.autoFollow ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>조이스틱 투명도</span><label class="slider"><input id="optJoyOp" type="range" min="0.15" max="0.7" step="0.02" value="' + (s.joyOpacity != null ? s.joyOpacity : 0.34) + '"><output>' + (s.joyOpacity != null ? s.joyOpacity : 0.34) + '</output></label></div>' +
      '<div class="opt-row"><span>진동</span><button type="button" id="optVibration" class="mbtn toggle ' + (s.vibration ? 'on' : '') + '">' + (s.vibration ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>상대 펫 보기</span><button type="button" id="optShowRemote" class="mbtn toggle ' + (s.showRemotePets !== false ? 'on' : '') + '">' + (s.showRemotePets !== false ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>말풍선 보기</span><button type="button" id="optShowBubbles" class="mbtn toggle ' + (s.showBubbles !== false ? 'on' : '') + '">' + (s.showBubbles !== false ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>전체 화면</span><button type="button" id="optFullscreen" class="mbtn toggle ' + (isFs ? 'on' : '') + '">' + (iosGuide ? '홈 화면 안내' : (fs ? (isFs ? 'ON' : 'OFF') : '지원 안 됨')) + '</button></div>' +
    '</div>' +
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('volume') : '') + '소리</h4>' +
      '<div class="opt-row"><span>배경음악</span><label class="slider"><input id="optBgm" type="range" min="0" max="1" step="0.05" value="' + s.bgm + '"><output>' + s.bgm + '</output></label></div>' +
      '<div class="opt-row"><span>효과음</span><label class="slider"><input id="optSfx" type="range" min="0" max="1" step="0.05" value="' + s.sfx + '"><output>' + s.sfx + '</output></label></div>' +
      '<div class="opt-row"><span>보이스</span><label class="slider"><input id="optVoice" type="range" min="0" max="1" step="0.05" value="' + (s.voice != null ? s.voice : 0.95) + '"><output>' + (s.voice != null ? s.voice : 0.95) + '</output></label></div>' +
      '<div class="opt-row"><span>음소거</span><button type="button" id="optMute" class="mbtn toggle ' + (s.muted ? 'on' : '') + '">' + (s.muted ? '꺼짐' : '켜짐') + '</button></div>' +
    '</div>' +
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('users') : '') + '소셜 · 편의</h4>' +
      '<div class="opt-row"><span>채팅 · 멀티</span><div class="seg-btns"><button type="button" id="optChatBtn" class="mbtn">' + (UI.icon ? UI.icon('chat') : '') + '채팅</button><button type="button" id="optMpBtn" class="mbtn">' + (UI.icon ? UI.icon('users') : '') + '멀티 방</button></div></div>' +
      '<div class="opt-row"><span>HUD 배치</span><div class="seg-btns"><button type="button" id="optHudEdit" class="mbtn solid">' + (UI.icon ? UI.icon('swap') : '') + '배치 편집</button><button type="button" id="optHudReset" class="mbtn">' + (UI.icon ? UI.icon('target') : '') + '기본 정렬</button></div></div>' +
      '<div class="opt-row"><span>세이브</span><div class="seg-btns"><button type="button" id="optExport" class="mbtn">' + (UI.icon ? UI.icon('box') : '') + '내보내기</button><button type="button" id="optReset" class="mbtn danger">' + (UI.icon ? UI.icon('replay') : '') + '처음부터</button></div></div>' +
    '</div>' +
    '<div class="opt-sec info"><h4>' + (UI.icon ? UI.icon('map') : '') + '정보 · 상태</h4><div class="info-grid">' +
      '<div><small>현재 지역</small><b>' + esc(zi.zone) + ' · ' + zi.day + '일차 ' + zi.phase + '</b></div>' +
      '<div><small>도감</small><b>' + D.codexCount() + ' / ' + D.PET_TOTAL + '</b></div>' +
      '<div><small>오락실 마스터</small><b>Lv.' + (a.master ? a.master.lv : 1) + (hot.active ? ' · 핫타임 ×2' : '') + '</b></div>' +
      '<div><small>결투장 트로피</small><b>' + trophies + ' / 4</b></div>' +
      '<div><small>오늘 기록</small><b>코인 +' + (g.daily.coinsEarned || 0) + ' · 새 펫 ' + (g.daily.petsNew || 0) + '</b></div>' +
      '<div><small>세이브</small><b>' + D.SAVE_KEY + ' · v' + D.VERSION + '</b></div>' +
    '</div></div>';
};

/* ================================================================ 5.5) v117: 카페 메뉴 다이어트 — 인기 3종 → 전투 버프 · 진화 사탕 직결
   사용자 피드백(#58313) "카페도 메뉴 선택 과하고 창 ㅠㅠ 그리고 왜 팔아야하는지 그리고 그냥 음식 주는것도 의미없고"
   · 12종 메뉴 보드·설명을 접고, 최상단에 인기 3종 카드만: ①공격 +20% 요리 ②이동/쿨타임 음료 ③진화 사탕 교환
   · 먹이기/교환이 실제 전투(필드·던전·결투장·서바이벌)에 반영 — 음식이 곧 성장·버프라는 걸 배지 1줄로 즉시 이해 */
const CT3_MS = 180000;          // 버프 3분
const CT3_CANDY_COST = 40;      // 손님 팁(코인) 40 → 진화 사탕 +1
const CT3_ATK_MUL = 1.2;        // 공격 +20%
const CT3_SPD_MUL = 1.12;       // 이동 +12%
const CT3_CD_MUL = 0.9;         // 쿨타임 -10%
const TOP3 = W.cafeTop3 = { open: false, atkOn: false, spdOn: false, html: '' };
const CT3_ART = {
  atk: 'assets/icons/chibi/128/burger_gold.png?v=174',
  spd: 'assets/icons/chibi/128/soup_bowl.png?v=174',
  candy: 'assets/icons/chibi/128/evo_candy.png?v=174'
};
/* v119: 카드 아이콘 = 실제 게임 3D 음식 썸네일(bakeThumbs 'dish:*') 우선 · 황금버거는 🍔 로 일치 */
function ct3IconHtml(kind){
  /* v131: 카페 인기 3종 — 치비 90종 풀세트 PNG 로 통일 (황금버거 · 달빛 수프 · 진화 사탕) */
  const src = CT3_ART[kind] || CT3_ART.candy;
  return '<img class="ct3-ic" src="' + src + '" alt="" draggable="false">';
}
function ct3Store(){
  const g = D.game; if (!g.cafeBuff || typeof g.cafeBuff !== 'object') g.cafeBuff = { atkUntil: 0, spdUntil: 0 };
  const b = g.cafeBuff;
  if (typeof b.atkUntil !== 'number' || !isFinite(b.atkUntil)) b.atkUntil = 0;
  if (typeof b.spdUntil !== 'number' || !isFinite(b.spdUntil)) b.spdUntil = 0;
  return b;
}
W.cafeBuffLeft = function(kind){ try { const b = ct3Store(); return Math.max(0, (b[kind + 'Until'] || 0) - Date.now()); } catch (e) { return 0; } };
W.cafeBuffOn = function(kind){ return W.cafeBuffLeft(kind) > 0; };
function ct3Fmt(ms){ const s = Math.max(1, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function ct3Grant(kind, mul){
  const b = ct3Store(); const key = kind + 'Until'; const now = Date.now();
  const dur = Math.round(CT3_MS * (typeof mul === 'number' && mul > 0 ? mul : 1)); // v119: 요리 타이밍 등급 배율(완벽 1.5 · 좋아 1 · 살짝 탐 0.5)
  b[key] = Math.min(now + Math.max(CT3_MS * 2, dur * 2), Math.max(now, b[key] || 0) + dur); // 최대 2회분(6분)까지 누적
  try { D.save && D.save(); } catch (e) {}
  ct3Tick(true);
  return b[key] - now;
}
/* 이동속도: 필드·던전 플레이어 moveSpeed 에 배율 적용(해제 시 원복) */
function ct3ApplyMove(on){
  const ps = [];
  try { if (W.field && W.field.player) ps.push(W.field.player); } catch (e) {}
  try { if (W.dungeon && W.dungeon.player) ps.push(W.dungeon.player); } catch (e) {}
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i]; if (!p) continue;
    try {
      const cur = (typeof p.moveSpeed === 'number' && p.moveSpeed > 0) ? p.moveSpeed : null;
      if (on) {
        if (!(p._ct3Base > 0)) p._ct3Base = cur || 7.4;
        else if (cur && Math.abs(cur - p._ct3Base) > 1e-6 && Math.abs(cur - p._ct3Base * CT3_SPD_MUL) > 1e-6) p._ct3Base = cur; // 장비 교체 등 외부 변경 추종
        p.moveSpeed = +(p._ct3Base * CT3_SPD_MUL).toFixed(3);
      } else if (p._ct3Base > 0) { p.moveSpeed = p._ct3Base; delete p._ct3Base; }
    } catch (e) {}
  }
}
/* 공격 +20%: 최외곽 래퍼로 장착 장비·스킬 래퍼(v95·v105) 계산 뒤에 곱한다 (적재 순서 때문에 지연 설치) */
function ct3HookHeroGear(){
  const hg = W.heroGear;
  if (typeof hg !== 'function' || hg._ct3Buff) return;
  const wr = function(){
    const g = hg.apply(this, arguments);
    try { if (g && typeof g.atk === 'number' && g.atk > 0 && W.cafeBuffOn('atk')) { g.atk = Math.max(1, Math.round(g.atk * CT3_ATK_MUL)); g.ct3AtkBuff = true; } } catch (e) {}
    return g;
  };
  wr._ct3Buff = true; W.heroGear = wr;
}
/* 쿨타임 -10%: 스킬 발동 성공 직후 남은 쿨다운을 10% 줄인다 */
function ct3HookSkills(){
  try {
    const hf = W.heroFieldSkill;
    if (typeof hf === 'function' && !hf._ct3Buff) {
      const wr = function(){ const r = hf.apply(this, arguments); try { if (r && r.ok && W.cafeBuffOn('spd') && W.field && typeof W.field.skillCd === 'number' && W.field.skillCd > 0) W.field.skillCd = +(W.field.skillCd * CT3_CD_MUL).toFixed(2); } catch (e) {} return r; };
      wr._ct3Buff = true; W.heroFieldSkill = wr;
    }
  } catch (e) {}
  try {
    const df = W.dungeonForceSkill;
    if (typeof df === 'function' && !df._ct3Buff) {
      const wr = function(){ const r = df.apply(this, arguments); try { if (r && r.ok && W.cafeBuffOn('spd') && W.dungeon && typeof W.dungeon.skillCd === 'number' && W.dungeon.skillCd > 0) W.dungeon.skillCd = +(W.dungeon.skillCd * CT3_CD_MUL).toFixed(2); } catch (e) {} return r; };
      wr._ct3Buff = true; W.dungeonForceSkill = wr;
    }
  } catch (e) {}
}
/* 버프 1초 틱 — 만료·이동속도·서바이벌 클래스 배율 반영 + 카페 카드 갱신 */
function ct3Tick(force){
  let atk = false, spd = false;
  try { const b = ct3Store(); const now = Date.now(); atk = (b.atkUntil || 0) > now; spd = (b.spdUntil || 0) > now; if (!atk && b.atkUntil) b.atkUntil = 0; if (!spd && b.spdUntil) b.spdUntil = 0; } catch (e) {}
  ct3HookHeroGear(); ct3HookSkills();
  ct3ApplyMove(spd);
  try {
    const Sv = W.arcade && W.arcade.sv;
    if (Sv && Sv.classMod) {
      if (atk) { if (Sv.classMod._ct3Base == null) Sv.classMod._ct3Base = (typeof Sv.classMod.dmg === 'number' ? Sv.classMod.dmg : 1); Sv.classMod.dmg = Sv.classMod._ct3Base * CT3_ATK_MUL; }
      else if (Sv.classMod._ct3Base != null) { Sv.classMod.dmg = Sv.classMod._ct3Base; delete Sv.classMod._ct3Base; }
    }
  } catch (e) {}
  const changed = (atk !== TOP3.atkOn) || (spd !== TOP3.spdOn);
  TOP3.atkOn = atk; TOP3.spdOn = spd;
  if (force || changed || (D.app && D.app.mode === 'cafe')) ct3Render();
  return { atk: atk, spd: spd, atkLeft: W.cafeBuffLeft('atk'), spdLeft: W.cafeBuffLeft('spd') };
}
/* ---------------- 인기 3종 카드 (카페 최상단) ---------------- */
function ct3Style(){
  if (typeof document === 'undefined' || !document.createElement || document.getElementById('ct3Style')) return;
  const css = [
    '#cafeTop3{ position:absolute; left:12px; right:12px; top:calc(env(safe-area-inset-top,0px) + 146px); z-index:74; display:none; flex-direction:column; gap:6px; padding:8px 8px 9px; border-radius:18px; background:#FAF8F4; box-shadow:0 6px 18px rgba(24,44,42,.14); pointer-events:auto; }',
    'body.mode-cafe #cafeTop3{ display:flex; }',
    'body.cafe-editing #cafeTop3{ display:none !important; }',
    '#cafeTop3 .ct3-h{ display:flex; align-items:center; gap:6px; min-height:20px; }',
    '#cafeTop3 .ct3-h > b{ flex:none; font-size:12px; font-weight:800; color:#0F766E; }',
    '#cafeTop3 .ct3-h > span{ flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; font-weight:600; color:#6E787C; }',
    '#cafeTop3 .ct3-more{ flex:none; display:inline-flex; align-items:center; gap:2px; font-size:12px; font-weight:800; color:#0F766E; background:#E6F5F3; border:0; border-radius:999px; padding:4px 9px; min-height:26px; }',
    '#cafeTop3 .ct3-more .ico.chibi-ico{ width:13px; height:13px; flex:0 0 13px; }',
    '#cafeTop3 .ct3-more .ico.chibi-ico.rot180 img{ transform:rotate(180deg); }',
    '#cafeTop3 .ct3-row{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.28fr) minmax(0,1fr); gap:4px; }',
    '#cafeTop3 .ct3-card{ display:flex; flex-direction:column; align-items:center; gap:2px; padding:6px 4px 7px; border:0; border-radius:14px; background:#fff; box-shadow:0 2px 6px rgba(24,44,42,.10); color:#232B2E; font-family:inherit; }',
    '#cafeTop3 .ct3-card.on{ box-shadow:inset 0 0 0 1.6px #0F766E, 0 2px 6px rgba(24,44,42,.12); }',
    '#cafeTop3 .ct3-card:active{ transform:translateY(1px); }',
    '#cafeTop3 .ct3-ic{ width:30px; height:30px; object-fit:contain; display:block; }',
    '#cafeTop3 .ct3-ic.ct3-emoji{ display:flex; align-items:center; justify-content:center; font-size:25px; line-height:30px; }',
    '#cafeTop3 .ct3-name{ font-size:12px; font-weight:800; color:#232B2E; white-space:nowrap; }',
    '#cafeTop3 .ct3-badge{ width:100%; min-height:32px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; font-size:12px; line-height:1.22; font-weight:700; color:#0F766E; background:#E6F5F3; border-radius:8px; padding:2px 2px; word-break:keep-all; letter-spacing:-.1px; }',
    '#cafeTop3 .ct3-badge em{ font-style:normal; white-space:nowrap; }',
    '#cafeTop3 .ct3-card.atk .ct3-badge{ color:#B4520A; background:#FFF1E2; }',
    '#cafeTop3 .ct3-card.candy .ct3-badge{ color:#7A5C00; background:#FFF7DE; }',
    '#cafeTop3 .ct3-act{ font-size:11.5px; font-weight:700; color:#6E787C; white-space:nowrap; letter-spacing:-.2px; }',
    '#cafeTop3 .ct3-card.off .ct3-act{ color:#9AA3A6; }',
    /* VIP 손님 카드가 떠 있을 때는 아래로 비켜 겹침 0 */
    '#cafeTop3.vip{ top:calc(env(safe-area-inset-top,0px) + 208px); }',
    '#cafeUI.cafe-vip-on.cafe-menu-open #cafeMenuBoard{ top:calc(env(safe-area-inset-top,0px) + 402px) !important; }', /* v134: 배지 안여백 보강으로 VIP 카드 실높이 182px(208+182=390) → 메뉴판 402px 비겹침 */
    /* 12종 메뉴 보드 = 하단 보조 섹션(기본 접힘) · 두꺼운 검정 테두리 제거 */
    '#cafeMenuBoard{ display:none !important; border:0 !important; background:#FAF8F4 !important; box-shadow:0 6px 18px rgba(24,44,42,.14) !important; border-radius:18px !important; top:calc(env(safe-area-inset-top,0px) + 338px) !important; padding:8px 14px !important; gap:8px !important; }',
    '#cafeUI.cafe-menu-open #cafeMenuBoard{ display:flex !important; }',
    /* v134(#62523): 크루아상 오른쪽 끝 잘림 방지 — 카드 flex-shrink 0 · 좌우 안여백 · 이름 넘침 허용 */
    '#cafeMenuBoard .cm-item{ flex:0 0 auto !important; width:auto !important; min-width:60px !important; padding:0 2px !important; }',
    '#cafeMenuBoard .cm-item img{ width:44px !important; height:44px !important; filter:none !important; }',
    '#cafeMenuBoard .cm-item b{ font-size:12px !important; color:#232B2E !important; font-weight:700 !important; white-space:nowrap !important; line-height:1.25 !important; padding:1px 2px 2px !important; }',
    /* v134(#62523): 오늘의 인기 3 기본 접힘 — 슬림 1줄 바(≈42px), 탭하면 카드+전체 메뉴 펼침 */
    '#cafeTop3.collapsed{ padding:0 !important; border-radius:999px !important; overflow:hidden; }',
    '#cafeTop3 .ct3-bar{ width:100%; min-height:42px; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:0 8px 0 16px; border:0; background:transparent; color:#0F766E; font-family:inherit; font-size:13px; font-weight:800; line-height:1.25; text-align:left; }',
    '#cafeTop3 .ct3-bar b{ display:inline-flex; align-items:center; font-size:13px; font-weight:800; color:#0F766E; letter-spacing:-.1px; }',
    '#cafeTop3 .ct3-bar .ct3-chev{ flex:none; display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; border-radius:50%; background:#E6F5F3; }',
    '#cafeTop3 .ct3-bar .ct3-chev .ico.chibi-ico{ width:15px; height:15px; }',
    '#cafeTop3 .ct3-bar .ct3-chev .ico.chibi-ico.rot180 img{ transform:rotate(180deg); }',
    '@media (orientation:landscape) and (max-height:560px){ #cafeTop3{ top:calc(env(safe-area-inset-top,0px) + 104px); } #cafeTop3 .ct3-ic{ width:24px; height:24px; } #cafeMenuBoard{ top:calc(env(safe-area-inset-top,0px) + 286px) !important; } }'
  ].join('\n');
  const st = document.createElement('style'); st.id = 'ct3Style'; st.textContent = css;
  try { (document.head || document.body).appendChild(st); } catch (e) {}
}
function ct3Render(){
  let el = null; try { el = document.getElementById('cafeTop3'); } catch (e) {}
  if (!el) return;
  const g = D.game || {};
  try {
    const vip = document.getElementById('cafeVip'); const vipOn = !!(vip && vip.classList && vip.classList.contains('on'));
    if (el.classList) el.classList.toggle('vip', vipOn);
    const cf = document.getElementById('cafeUI'); if (cf && cf.classList) cf.classList.toggle('cafe-vip-on', vipOn);
  } catch (e) {}
  const atkL = W.cafeBuffLeft('atk'), spdL = W.cafeBuffLeft('spd');
  const dG = (g.dishes && g.dishes.golden) || 0, dM = (g.dishes && g.dishes.moon) || 0;
  const coins = g.coins || 0, treats = g.treats || 0;
  /* v134(#62523): 기본 접힘 = 슬림 1줄 바(오늘의 인기 3 · 메뉴 ⌄) — 탭하면 카드+전체 메뉴 펼침 */
  if (!TOP3.open) {
    const barHtml = '<button type="button" class="ct3-bar" id="cafeTop3More" aria-expanded="false" aria-label="오늘의 인기 3 메뉴 펼치기"><b>오늘의 인기 3 · 메뉴</b><span class="ct3-chev">' + UI.icon('chevron_up', 'rot180') + '</span></button>';
    if (el.classList) el.classList.add('collapsed');
    if (TOP3.html === 'bar:' + barHtml) return;
    TOP3.html = 'bar:' + barHtml; el.innerHTML = barHtml;
    return;
  }
  if (el.classList) el.classList.remove('collapsed');
  const html = '<div class="ct3-h"><b>오늘의 인기 3</b><span>손님 대접 → 전투 버프</span>' +
    '<button type="button" class="ct3-more" id="cafeTop3More" aria-expanded="' + (TOP3.open ? 'true' : 'false') + '">' + (TOP3.open ? '전체 메뉴 접기' : '전체 메뉴 보기') + UI.icon('chevron_up', TOP3.open ? '' : 'rot180') + '</button></div>' +
    '<div class="ct3-row">' +
      '<button type="button" class="ct3-card atk' + (atkL > 0 ? ' on' : '') + (dG > 0 ? '' : ' off') + '" data-top3="atk" aria-label="황금버거 요리 대접 · 전투 공격 +20% 3분">' +
        ct3IconHtml('atk') + '<b class="ct3-name">황금버거</b>' +
        '<span class="ct3-badge">' + (atkL > 0 ? '<em>공격 +20% · ' + ct3Fmt(atkL) + ' 남음</em>' : '<em>공격 +20% · 3분</em>') + '</span>' +
        '<span class="ct3-act">' + (dG > 0 ? '대접하기 · 보유 ' + dG : '상점에서 구매') + '</span></button>' +
      '<button type="button" class="ct3-card spd' + (spdL > 0 ? ' on' : '') + (dM > 0 ? '' : ' off') + '" data-top3="spd" aria-label="달빛 수프 요리 대접 · 이동 +12% 쿨타임 -10% 3분">' +
        ct3IconHtml('spd') + '<b class="ct3-name">달빛 수프</b>' +
        '<span class="ct3-badge">' + (spdL > 0 ? '<em>이동 +12% · ' + ct3Fmt(spdL) + ' 남음</em>' : '<em>이동 +12% · 쿨 −10%</em><em>3분</em>') + '</span>' +
        '<span class="ct3-act">' + (dM > 0 ? '대접하기 · 보유 ' + dM : '상점에서 구매') + '</span></button>' +
      '<button type="button" class="ct3-card candy' + (coins >= CT3_CANDY_COST ? '' : ' off') + '" data-top3="candy" aria-label="팁으로 진화 사탕 교환">' +
        ct3IconHtml('candy') + '<b class="ct3-name">진화 사탕</b>' +
        '<span class="ct3-badge"><em>진화 사탕 +1</em><em>Lv · 오라</em></span>' +
        '<span class="ct3-act">' + (coins >= CT3_CANDY_COST ? '보유 ' + treats + ' · 팁 ' + CT3_CANDY_COST + '→+1' : '팁 부족 (' + coins + '/' + CT3_CANDY_COST + ')') + '</span></button>' +
    '</div>';
  if (TOP3.html === 'open:' + html) return;
  TOP3.html = 'open:' + html; el.innerHTML = html;
}
function ct3Mount(){
  try { ct3Style(); } catch (e) {}
  let cafe = null, el = null;
  try { cafe = document.getElementById('cafeUI'); el = document.getElementById('cafeTop3'); } catch (e) {}
  if (!cafe) return null;
  if (!el) {
    el = document.createElement('div'); el.id = 'cafeTop3'; el.className = 'cafe-top3'; el.setAttribute('aria-label', '오늘의 인기 메뉴 3종');
    const top = cafe.querySelector ? cafe.querySelector('.cafe-top') : null;
    if (top && top.parentNode) top.parentNode.insertBefore(el, top.nextSibling); else cafe.appendChild(el);
  }
  TOP3.html = '';
  ct3Render();
  return el;
}
W.cafeTop3Mount = ct3Mount;
W.cafeTop3Toggle = function(open){
  const next = (open == null) ? !TOP3.open : !!open;
  /* v144(#43953): 배타 패널 — 인기 3 펼치면 펫 독·음식 트레이·주문 말풍선은 닫힘 */
  if (next) { try { if (W.cafeDiet) W.cafeDiet.set('top3'); } catch (e) {} }
  TOP3.open = next;
  try { if (!next && W.cafeDiet && W.cafeDiet.panel === 'top3') W.cafeDiet.note('top3', false); } catch (e) {}
  try { const cf = document.getElementById('cafeUI'); if (cf && cf.classList) cf.classList.toggle('cafe-menu-open', TOP3.open); } catch (e) {}
  TOP3.html = ''; ct3Render();
  return TOP3.open;
};
/* ---------------- v119: 3초 요리 타이밍 미니게임 (#59384) ----------------
   인기 3종 카드 · VIP [대접!] 을 누르면 즉시 지급 대신 3초 왕복 타이밍 바가 뜬다.
   · 골드 존(중앙 22%) → 완벽! ✨ (버프 시간 ×1.5 · 팁 ×2 · 사탕 게이지 +50% 보너스)
   · 민트 존(주변 64%) → 좋아! (기본 효과 · 팁 100%)
   · 바깥 / 시간 초과 → 살짝 탐… (기본 효과 절반 · 팁 50% 감소) — 무한 맹목 클릭 방지 */
const CT3 = { pendingMul: 0, pendingGrade: '' };
const COOK = W.cafeCook = { open: false, target: null, grade: '', resolved: false, t0: 0, pos: 0.5, raf: 0, closeTimer: 0, vipCombo: 0, lastGrade: '', comboShown: false };
const COOK_MS = 3000;      // 제한 시간 3초
const COOK_PERIOD = 1500;  // 0→1→0 왕복 주기
const COOK_GOLD = 0.11;    // 중앙 ±11% = 22% 폭
const COOK_MINT = 0.32;    // 중앙 ±32% = 64% 폭
function cookPos(t){ const u = ((t % COOK_PERIOD) + COOK_PERIOD) % COOK_PERIOD / COOK_PERIOD; return u < 0.5 ? u * 2 : (2 - u * 2); }
function cookGradeAt(p){ const d = Math.abs(p - 0.5); return d <= COOK_GOLD ? 'perfect' : (d <= COOK_MINT ? 'good' : 'miss'); }
function cookNow(){ try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function cookEnsureDom(){
  let el = null; try { el = document.getElementById('cafeCook'); } catch (e) {}
  if (el) return el;
  el = document.createElement('div'); el.id = 'cafeCook'; el.className = 'cck'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '요리 타이밍! 골드 존에서 탭');
  el.innerHTML = '<div class="cck-head"><b class="cck-title" id="cckTitle">요리!</b><span class="cck-hint">골드 존에서 탭!</span></div>' +
    '<div class="cck-bar"><i class="cck-zone mint"></i><i class="cck-zone gold"></i><i class="cck-mark" id="cckMark"></i></div>' +
    '<div class="cck-legend"><span class="g">완벽! ✨</span><span class="m">좋아!</span><span class="x">살짝 탐…</span></div>' +
    '<div class="cck-res" id="cckRes" aria-live="polite"></div>';
  try { document.body.appendChild(el); } catch (e) {}
  return el;
}
function cookTitle(target){
  if (target.kind === 'candy') return '진화 사탕 만들기!';
  const nm = target.dish === 'golden' ? '황금버거' : target.dish === 'moon' ? '달빛 수프' : '매운 구이';
  return target.kind === 'vip' ? 'VIP ' + nm + ' 대접!' : nm + ' 요리!';
}
function cookUpdate(){ const mark = document.getElementById('cckMark'); if (mark) mark.style.left = (COOK.pos * 100).toFixed(1) + '%'; }
function cookShow(target){
  const el = cookEnsureDom(); if (!el) return;
  el.classList.remove('done', 'perfect', 'good', 'miss'); el.classList.add('on');
  const ti = document.getElementById('cckTitle'); if (ti) ti.textContent = cookTitle(target);
  const res = document.getElementById('cckRes'); if (res) res.textContent = '';
  cookUpdate();
}
function cookLoop(){
  if (!COOK.open || COOK.resolved) return;
  try { if (D.app && D.app.mode && D.app.mode !== 'cafe') { cookCancel(); return; } } catch (e) {}
  const t = cookNow() - COOK.t0;
  if (t >= COOK_MS) { COOK.pos = cookPos(COOK_MS); cookUpdate(); cookResolve('miss', true); return; }
  COOK.pos = cookPos(t); cookUpdate();
  try { if (typeof requestAnimationFrame === 'function') COOK.raf = requestAnimationFrame(cookLoop); } catch (e) {}
}
function cookOpen(target){
  if (COOK.open) return { ok: false, reason: 'busy' };
  /* v144(#43953): 요리 미니게임 시작 → 인기 3·전체 메뉴·음식 트레이·펫 독 자동 접힘 (한 번에 패널 1개) */
  try { if (W.cafeDiet) W.cafeDiet.set('cook'); } catch (e) {}
  COOK.open = true; COOK.target = target; COOK.grade = ''; COOK.resolved = false;
  COOK.t0 = cookNow(); COOK.pos = 0;
  try { if (COOK.closeTimer) { clearTimeout(COOK.closeTimer); COOK.closeTimer = 0; } } catch (e) {}
  cookShow(target);
  try { Sfx().click && Sfx().click(); } catch (e) {}
  try { if (typeof requestAnimationFrame === 'function') COOK.raf = requestAnimationFrame(cookLoop); } catch (e) {}
  return { ok: true, cook: true, target: target };
}
function cookCancel(){
  COOK.open = false; COOK.resolved = true;
  try { if (COOK.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(COOK.raf); } catch (e) {}
  try { if (COOK.closeTimer) { clearTimeout(COOK.closeTimer); COOK.closeTimer = 0; } } catch (e) {}
  let el = null; try { el = document.getElementById('cafeCook'); } catch (e) {}
  if (el) el.classList.remove('on', 'done', 'perfect', 'good', 'miss');
}
W.cafeCookTap = function(){
  if (!COOK.open || COOK.resolved) return { ok: false, reason: 'closed' };
  const t = Math.min(cookNow() - COOK.t0, COOK_MS);
  COOK.pos = cookPos(t); cookUpdate();
  return cookResolve(cookGradeAt(COOK.pos), false);
};
W.cafeCookState = function(){
  return { open: !!COOK.open, resolved: !!COOK.resolved, target: COOK.target, grade: COOK.grade, lastGrade: COOK.lastGrade, pos: +COOK.pos.toFixed(3),
    gold: [0.5 - COOK_GOLD, 0.5 + COOK_GOLD], mint: [0.5 - COOK_MINT, 0.5 + COOK_MINT], vipCombo: COOK.vipCombo, ms: COOK_MS };
};
function cookResolve(grade, timeout){
  if (!COOK.open || COOK.resolved) return { ok: false };
  COOK.resolved = true; COOK.grade = grade; COOK.lastGrade = grade;
  try { if (COOK.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(COOK.raf); } catch (e) {}
  let el = null, res = null; try { el = document.getElementById('cafeCook'); res = document.getElementById('cckRes'); } catch (e) {}
  const label = grade === 'perfect' ? '완벽! ✨' : grade === 'good' ? '좋아!' : '살짝 탐…';
  if (el) el.classList.add('done', grade);
  if (res) res.textContent = label + (timeout ? ' (시간 초과)' : '');
  /* v144(#43953): 요리 성공(완벽!) → 황금 스파크 파티클 + 팝 스케일 */
  if (grade === 'perfect' && el) { try { cckSparks(el); } catch (e) {} }
  try { if (grade === 'perfect') { Sfx().jingleWin && Sfx().jingleWin(); try { UI.evoFlash && UI.evoFlash(); } catch (er) {} } else if (grade === 'good') { Sfx().harvest && Sfx().harvest(); } else { Sfx().fail && Sfx().fail(); } } catch (e) {}
  let out = null;
  try { out = cookApply(COOK.target, grade); } catch (e) { try { console.warn && console.warn('cookApply', e); } catch (er) {} }
  try {
    COOK.closeTimer = setTimeout(function(){
      COOK.open = false; COOK.resolved = false; COOK.closeTimer = 0;
      const e2 = document.getElementById('cafeCook'); if (e2) e2.classList.remove('on', 'done', 'perfect', 'good', 'miss');
      try { if (W.cafeDiet && W.cafeDiet.panel === 'cook') W.cafeDiet.note('cook', false); } catch (e) {}
    }, grade === 'perfect' ? 1100 : 900);
  } catch (e) {}
  return { ok: true, grade: grade, timeout: !!timeout, result: out };
}
/* v144: '완벽!' 황금 스파크 DOM 파티클 (순수 CSS 키프레임 — 이미지 0) */
function cckSparks(el){
  try {
    const box = el.querySelector('.cck-res') || el;
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i'); s.className = 'cck-spark';
      s.style.setProperty('--dx', ((Math.random() * 2 - 1) * 96).toFixed(1) + 'px');
      s.style.setProperty('--dy', (-30 - Math.random() * 52).toFixed(1) + 'px');
      s.style.setProperty('--r', (Math.random() * 360 | 0) + 'deg');
      s.style.animationDelay = (i * 16) + 'ms';
      box.appendChild(s);
      setTimeout(function () { try { s.remove(); } catch (e) {} }, 760 + i * 20);
    }
  } catch (e) {}
}
function cookApply(target, grade){
  const g = D.game || {};
  if (!target) return null;
  if (target.kind === 'atk' || target.kind === 'spd') {
    const dish = target.dish; const mult = grade === 'perfect' ? 1.5 : grade === 'good' ? 1 : 0.5;
    let r = null;
    CT3.pendingMul = mult; CT3.pendingGrade = grade;
    try { r = UI.feedClick(dish); } finally { CT3.pendingMul = 0; CT3.pendingGrade = ''; }
    if (r && r.ok) {
      const tip = grade === 'perfect' ? 10 : grade === 'good' ? 5 : 2;
      g.coins = (g.coins || 0) + tip;
      try { D.save(); } catch (e) {}
      try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
      const nm = dish === 'golden' ? '황금버거' : dish === 'moon' ? '달빛 수프' : '매운 구이';
      /* v144(#43953): 카페 토스트 = 상단 1줄 칩 → 문구를 짧게 압축 */
      const eff = (target.kind === 'atk' ? '공격 +20% ' : '이동 +12% ') + ct3Fmt(W.cafeBuffLeft(target.kind));
      const res = grade === 'perfect' ? '완벽! ✨ ' : grade === 'good' ? '좋아! ' : '살짝 탐… ';
      UI.toast(res + nm + ' ' + eff + ' · 팁 +' + tip + (grade === 'miss' ? ' (절반)' : ''), grade === 'miss' ? 'warn' : 'good');
    }
    TOP3.html = ''; ct3Render();
    return r;
  }
  if (target.kind === 'candy') {
    if ((g.coins || 0) < CT3_CANDY_COST) { UI.toast('팁이 부족해요 — 손님에게 메뉴를 서빙해 팁을 모아요!', 'warn'); return { ok: false, reason: 'coins' }; }
    g.coins -= CT3_CANDY_COST;
    if (grade === 'perfect') { g.treats = (g.treats || 0) + 1; g.candyGauge = Math.min(1, (g.candyGauge || 0) + 0.5); }
    else if (grade === 'good') { g.treats = (g.treats || 0) + 1; }
    else { g.candyGauge = Math.min(1, (g.candyGauge || 0) + 0.5); }
    let bonus = 0;
    if ((g.candyGauge || 0) >= 1) { g.candyGauge = 0; g.treats = (g.treats || 0) + 1; bonus = 1; }
    try { D.save(); } catch (e) {}
    try { Sfx().coin && Sfx().coin(); } catch (e) {}
    try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
    const msg = grade === 'perfect' ? '완벽! ✨ 진화 사탕 +1 · 게이지 +50%' + (bonus ? ' · 추가 +1!' : '')
      : grade === 'good' ? '좋아! 진화 사탕 +1'
      : '살짝 탐… 게이지 +50% (팁 ' + CT3_CANDY_COST + ' 소모)';
    UI.toast(msg + ' · 보유 ' + g.treats, grade === 'miss' ? 'warn' : 'good');
    TOP3.html = ''; ct3Render();
    return { ok: true, treats: g.treats, coins: g.coins, gauge: g.candyGauge || 0, grade: grade, bonus: bonus };
  }
  if (target.kind === 'vip') {
    if (typeof _vipServeOrig !== 'function') return { ok: false, reason: 'no-orig' };
    const r = _vipServeOrig.call(UI);
    if (r && r.ok) {
      const tip = grade === 'perfect' ? 24 : grade === 'good' ? 12 : 6;   // 기본 서빙 팁 12 × 등급(완벽 ×2 · 좋아 ×1 · 살짝 탐 50%)
      let delta = tip;
      let origCoins = 0, newCoins = 0;
      if (r.done) {
        origCoins = r.done.coins;
        if (grade === 'perfect') delta += origCoins;             // 완료 보상 ×2
        else if (grade === 'miss') delta -= Math.floor(origCoins * 0.5); // 완료 보상 50%
        newCoins = origCoins + (grade === 'perfect' ? origCoins : grade === 'miss' ? -Math.floor(origCoins * 0.5) : 0);
        r.done.coins = newCoins;
        try {
          const pt = document.getElementById('pokeText');
          if (pt) pt.textContent = String(pt.textContent || '').replace('코인 +' + origCoins, '코인 +' + newCoins);
        } catch (e) {}
      }
      g.coins = Math.max(0, (g.coins || 0) + delta);
      try { if (D.trackDaily && delta > 0) D.trackDaily('coinsEarned', delta); } catch (e) {}
      try { D.save(); } catch (e) {}
      try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
      if (target.guest === 'panda' && grade === 'perfect') {
        COOK.vipCombo += 1;
        if (COOK.vipCombo >= 2) {
          const bonus = 40 * (COOK.vipCombo - 1);
          g.coins += bonus;
          try { if (D.trackDaily) D.trackDaily('coinsEarned', bonus); } catch (e) {}
          try { D.save(); } catch (e) {}
          try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
          UI.toast('VIP 미식가 판다 콤보 ×' + COOK.vipCombo + '! 보너스 팁 +' + bonus + ' 코인', 'good');
          COOK.comboShown = true;
          try { UI.evoFlash && UI.evoFlash(); } catch (e) {}
        }
      } else if (grade !== 'perfect') { COOK.vipCombo = 0; }
      if (!COOK.comboShown) {
        const res = grade === 'perfect' ? '완벽! ✨ ' : grade === 'good' ? '좋아! ' : '살짝 탐… ';
        UI.toast(res + target.name + ' 대접' + (r.done ? ' 완료!' : ' ' + r.served + '/' + r.need) + ' · 팁 +' + delta, grade === 'miss' ? 'warn' : 'good');
      }
      COOK.comboShown = false;
    }
    return r;
  }
  return null;
}
/* 카드 탭 — ①황금버거 요리(공격 버프) ②달빛 수프 요리(이동·쿨 버프) ③팁→진화 사탕 → 모두 3초 타이밍 미니게임 */
W.cafeTop3Act = function(kind){
  const g = D.game || {};
  if (COOK.open) return { ok: false, reason: 'busy' };
  if (kind === 'atk' || kind === 'spd') {
    const dish = kind === 'atk' ? 'golden' : 'moon';
    const uid = UI.cafeTarget || (D.leader() && D.leader().uid);
    if (!uid || !D.petByUid(uid)) { UI.toast('먼저 광장에서 첫 친구를 만들어요!', 'warn'); return { ok: false, reason: 'nopet' }; }
    if (((g.dishes && g.dishes[dish]) || 0) <= 0) {
      UI.toast((dish === 'golden' ? '황금버거' : '달빛 수프') + '가 없어요 — 상점 음식 탭에서 구매!', 'warn');
      try { W.openShop('dish'); } catch (e) {}
      return { ok: false, reason: 'empty', dish: dish };
    }
    return cookOpen({ kind: kind, dish: dish });
  }
  if (kind === 'candy') {
    if ((g.coins || 0) < CT3_CANDY_COST) { UI.toast('팁이 부족해요 — 손님에게 메뉴를 서빙해 팁을 모아요!', 'warn'); return { ok: false, reason: 'coins' }; }
    return cookOpen({ kind: 'candy' });
  }
  return { ok: false, reason: 'kind' };
};
W.cafeTop3State = function(){
  return { open: !!TOP3.open, atk: W.cafeBuffOn('atk'), spd: W.cafeBuffOn('spd'), atkLeft: W.cafeBuffLeft('atk'), spdLeft: W.cafeBuffLeft('spd'),
    candyCost: CT3_CANDY_COST, treats: (D.game && D.game.treats) || 0, coins: (D.game && D.game.coins) || 0, html: TOP3.html,
    cook: W.cafeCookState() };
};
/* v119: [대접!] 클릭 → 즉시 서빙 대신 요리 타이밍 미니게임 */
let _vipServeOrig = null;
try {
  const _vs = UI.vipServeClick;
  if (typeof _vs === 'function' && !_vs._ct3Cook) {
    _vipServeOrig = _vs;
    const wr = function(){
      const g = D.game || {}; const v = g.vip && g.vip.active;
      if (!v) return _vs.apply(this, arguments);
      if (COOK.open) return { ok: false, reason: 'busy' };
      const dish = v.dish;
      if (((g.dishes && g.dishes[dish]) || 0) <= 0) { UI.toast('요리가 다 떨어졌어요! 뽑기권이나 아케이드 보상으로 모아요.', 'warn'); return { ok: false, reason: 'empty' }; }
      return cookOpen({ kind: 'vip', dish: dish, guest: v.guest, name: v.name });
    };
    wr._ct3Cook = true; UI.vipServeClick = wr;
  }
} catch (e) {}
/* 먹이기 → 실제 전투 버프 부여 (기존 경로·기존 기능 그대로 유지) */
try {
  const _cf = W.cafeFeed;
  if (typeof _cf === 'function' && !_cf._ct3Buff) {
    const wr = function(uid, dishId){
      const r = _cf.apply(this, arguments);
      try {
        if (r && r.ok) {
          const pm = CT3.pendingMul > 0 ? CT3.pendingMul : 1; CT3.pendingMul = 0;
          if (dishId === 'golden') { const left = ct3Grant('atk', pm); UI.toast('전투 공격 +20% · ' + ct3Fmt(left) + '! (황금버거)', 'good'); }
          else if (dishId === 'moon') { const left = ct3Grant('spd', pm); UI.toast('이동 +12% · 쿨타임 -10% · ' + ct3Fmt(left) + '! (달빛 수프)', 'good'); }
          TOP3.html = ''; ct3Render();
        }
      } catch (e) {}
      return r;
    };
    wr._ct3Buff = true; W.cafeFeed = wr;
  }
} catch (e) {}
/* 결투장 펫 공격력에도 적용 — D.petAtk 는 이 파일 이후 petland-v96-core.js 에서 다시 래핑되므로,
   로드 완료 후(부팅 타이밍) 최외곽에 한 번 더 설치해 v96 컬러·티어 배율 계산 뒤에 버프를 곱한다 */
try {
  const _pa = D.petAtk;
  if (typeof _pa === 'function' && !_pa._ct3Buff) {
    const wr = function(ent){ let v = _pa.apply(this, arguments); try { if (typeof v === 'number' && v > 0 && W.cafeBuffOn('atk')) v = Math.max(1, Math.round(v * CT3_ATK_MUL)); } catch (e) {} return v; };
    wr._ct3Buff = true; D.petAtk = wr;
  }
} catch (e) {}
/* v96-core 적재 후 재래핑 — 캔버스/폰트 프리로드나 부팅 흐름에서 petAtk 가 교체돼도 최외곽 유지 */
try { if (typeof document !== 'undefined' && document.createElement && document.addEventListener) { const _domReady = () => { try { const pa = D.petAtk; if (typeof pa === 'function' && !pa._ct3Buff) { const wr2 = function(ent){ let v = pa.apply(this, arguments); try { if (typeof v === 'number' && v > 0 && W.cafeBuffOn('atk')) v = Math.max(1, Math.round(v * CT3_ATK_MUL)); } catch (e) {} return v; }; wr2._ct3Buff = true; D.petAtk = wr2; } } catch (e) {} }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _domReady, { once: true }); else setTimeout(_domReady, 0); } } catch (e) {}
/* 서바이벌 진입 직후 버프 배율 반영 */
try {
  const _as = W.arcadeStart;
  if (typeof _as === 'function' && !_as._ct3Buff) {
    const wr = function(){ const r = _as.apply(this, arguments); try { ct3Tick(true); } catch (e) {} return r; };
    wr._ct3Buff = true; W.arcadeStart = wr;
  }
} catch (e) {}
/* 카페 입장 시 카드 재장착 */
try {
  const _ai = W.cafeAIInit;
  if (typeof _ai === 'function' && !_ai._ct3Buff) {
    const wr = function(){ const r = _ai.apply(this, arguments); try { ct3Mount(); ct3Tick(true); } catch (e) {} return r; };
    wr._ct3Buff = true; W.cafeAIInit = wr;
  }
} catch (e) {}
try { ct3Mount(); } catch (e) {}
try { if (typeof setInterval === 'function') setInterval(function(){ try { ct3Tick(false); } catch (e) {} }, 1000); } catch (e) {}

/* ================================================================ 6) 이벤트 바인딩 (카페 툴바 · 편집 · 상점 · 전체화면) */
W.bindLife = function(){
  W.bindShop(); bindCafeInput();
  try { ct3Mount(); } catch (e) {}
  document.addEventListener('fullscreenchange', () => { if (D.UI.renderMenu && $('#menuModal') && $('#menuModal').classList.contains('open')) D.UI.renderMenu(); });
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#cafeCook')) { W.cafeCookTap(); return; }
    if (t.closest('#cafeTop3More')) { W.cafeTop3Toggle(); return; }
    const ct3 = t.closest('[data-top3]'); if (ct3) { W.cafeTop3Act(ct3.getAttribute('data-top3')); return; }
    if (t.closest('#cafeShopBtn')) { try { if (W.cafeDiet) W.cafeDiet.close(); } catch (er) {} try { Sfx().click && Sfx().click(); } catch (er) {} W.openShop('all'); return; }
    if (t.closest('#cafeEditBtn')) { if (AI.edit) { W.cafeEditExit(); } else { W.cafeEditEnter(); UI.toast('꾸미기 모드 · 가구를 탭해 옮기세요!', 'good'); } return; }
    if (t.closest('#cafeFoodBtn')) { const b = $('.cafe-bottom'); if (b) { const willOpen = !b.classList.contains('open'); if (willOpen) { try { if (W.cafeDiet) W.cafeDiet.set('food'); } catch (er) {} b.classList.add('open'); } else { b.classList.remove('open'); try { if (W.cafeDiet) W.cafeDiet.note('food', false); } catch (er) {} } } return; }
    if (t.closest('#cafeRotBtn')) { W.cafeEditRotate(); return; }
    if (t.closest('#cafeStoreBtn')) { W.cafeEditStore(); return; }
    if (t.closest('#cafeEditDone')) { W.cafeEditExit(); return; }
    if (t.closest('#cafePetClose')) { W.cafeDeselect(); return; }
    const pa = t.closest('[data-pet-act]'); if (pa) { if (AI.selected != null) W.cafeInteract(AI.selected, pa.getAttribute('data-pet-act')); return; }
    if (t.closest('#bagHeroBtn')) { UI.closeBag(); UI.arcade && UI.arcade.openHeroPicker && UI.arcade.openHeroPicker(); return; }
    if (t.closest('#optShowRemote')) { D.game.settings.showRemotePets = D.game.settings.showRemotePets === false ? true : false; D.save(); W.applyVisibilityPrefs && W.applyVisibilityPrefs(); UI.renderMenu(); return; }
    if (t.closest('#optShowBubbles')) { D.game.settings.showBubbles = D.game.settings.showBubbles === false ? true : false; D.save(); UI.renderMenu(); return; }
  });
  // 기본 joyOpacity 적용
  try { document.body.style.setProperty('--joy-op', D.game.settings.joyOpacity != null ? D.game.settings.joyOpacity : 0.34); } catch (e) {}
};

})(window.CPL);

;

/* ─── [5/5] petland-v92.js ─── */
/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.2 — 히스토리 내비 · 캐릭터 선택 · HUD 상태/접이식 칩/배치 · 펫 상태/이름 · 보물 뽑기 · 아레나 컨트롤/FX */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const haptic = (ms) => { try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const sfxClick = () => { try { Sfx().unlock && Sfx().unlock(); Sfx().click && Sfx().click(); } catch (e) {} };

/* ====================================================================== 1) Android 뒤로가기 내비게이션 스택 */
const nav = UI.nav = {
  stack: [], _expectPop: false, _expectTimer: null,
  init(){
    try { history.replaceState({ cplHome: true, cplDepth: 0, cplBuf: 2 }, '', location.href); } catch (e) {}
    this.trap();
    /* v50(#48638): 외부 사이트에서 게임으로 넘어온 경우에도 뒤로가기 1~2회는 내부 히스토리 버퍼에서 흡수 — 외부 페이지로 이탈 0 */
    try { history.pushState({ cplHome: true, cplDepth: 0, cplBuf: 1 }, '', location.href); } catch (e) {}
    window.addEventListener('popstate', (e) => this._onPop(e.state));
  },
  /* v50(#48638): 현재 히스토리 엔트리가 '우리 내부 스택(cplDepth>0)'일 때만 history.back() 허용.
     depth 0(=홈 트랩, 그 뒤는 외부 페이지)이면 절대 back() 하지 않고 제자리에서 트랩만 다시 무장한다. */
  safeBack(){
    try {
      const st = history.state;
      if (st && (st.cplDepth | 0) > 0) { this._expectPop = true; clearTimeout(this._expectTimer); this._expectTimer = setTimeout(() => { this._expectPop = false; }, 500); history.back(); return true; }
    } catch (e) {}
    try { if (this.stack.length) history.replaceState({ cplNav: this.top().id, cplDepth: this.stack.length }, '', location.href); else history.replaceState({ cplHome: true, cplDepth: 0 }, '', location.href); } catch (e) {}
    return false;
  },
  trap(){ try { history.pushState({ cplHome: true, cplDepth: 0 }, '', location.href); } catch (e) {} },
  top(){ return this.stack.length ? this.stack[this.stack.length - 1] : null; },
  isTop(id){ const t = this.top(); return !!t && t.id === id; },
  has(id){ return this.stack.some(x => x.id === id); },
  push(id, closeFn){
    if (this.isTop(id)) return;
    this.stack.push({ id, closeFn });
    try { history.pushState({ cplNav: id, cplDepth: this.stack.length }, '', location.href); } catch (e) {}
  },
  replaceTop(id, closeFn){
    if (this.stack.length) this.stack.pop();
    this.stack.push({ id, closeFn });
    try { history.replaceState({ cplNav: id, cplDepth: this.stack.length }, '', location.href); } catch (e) {}
  },
  drop(id){ for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].id === id) { this.stack.splice(i, 1); return; } },
  programmaticBack(){ return this.safeBack(); },
  // 닫기 버튼: 스택 맨 위면 history.back() + 즉시 닫기
  requestClose(id){
    const t = this.top(); if (!t || t.id !== id) return false;
    this.stack.pop();
    this.safeBack();
    try { t.closeFn(); } catch (e) {}
    return true;
  },
  _onPop(state){
    if (UI._creatorOpenedAt && performance.now() - UI._creatorOpenedAt < CREATOR_GUARD_MS && this.isTop('creator')) { try { history.pushState({ cplNav: 'creator', cplDepth: this.stack.length }, '', location.href); } catch (e) {} return; }
    if (this._expectPop) { this._expectPop = false; clearTimeout(this._expectTimer); if (!this.stack.length) { this.trap(); try { history.pushState({ cplHome: true, cplDepth: 0, cplBuf: 1 }, '', location.href); } catch (e) {} } return; }
    /* v10.9(?v=40, #46355): 내비 스택 밖의 모달/드로어(출전 모험가 선택·강화 상점·펫 상태·뽑기·일일 정산·아쿠아 방·스토리)도
       뒤로가기로 최상단 하나만 깔끔히 닫고, 현재 스택 깊이를 히스토리에 다시 무장한다. */
    if (UI.navCloseOverlay && UI.navCloseOverlay()) {
      if (this.stack.length) { const t = this.top(); try { history.pushState({ cplNav: t.id, cplDepth: this.stack.length }, '', location.href); } catch (e) {} }
      else this.trap();
      return;
    }
    const depth = (state && state.cplNav) ? (state.cplDepth || 0) : 0;
    const hadStack = this.stack.length;
    this._popTo(depth);
    if (!this.stack.length) {
      this.trap();   // 홈/타이틀: 이탈하지 않고 안전하게 머무름 (팝업 반복 없음)
      try { history.pushState({ cplHome: true, cplDepth: 0, cplBuf: 1 }, '', location.href); } catch (e) {}
      /* 이미 첫 화면(필드·타이틀) — 더 뒤로 가지 않고 제자리 유지. 짧은 안내 토스트만 (연타 스팸 방지 2.5초 스로틀) */
      if (!hadStack && D.app && (D.app.mode === 'field' || D.app.mode === 'cafe')) {
        const nowT = performance.now();
        if (!this._rootToastAt || nowT - this._rootToastAt > 2500) { this._rootToastAt = nowT; try { UI.toast && UI.toast('여기가 첫 화면이에요!', 'info'); } catch (e) {} }
      }
    }
  },
  _popTo(depth){
    while (this.stack.length > depth) { const e = this.stack.pop(); try { e.closeFn(); } catch (err) {} }
  },
  state(){ return { depth: this.stack.length, top: this.top() ? this.top().id : null, ids: this.stack.map(x => x.id) }; }
};

/* v10.9(?v=40, #46355): nav 스택에 등록되지 않은 팝업/드로어를 뒤로가기로 닫는다 (열린 것 중 화면 최상단 1개) */
UI.navCloseOverlay = function(){
  try {
    /* nav 스택에 등록된 모달(codex·bag·menu·resetConfirm·worldMap·heroPicker·mp·chat·arcadeHub·shop)은 제외 — 스택이 닫는다 */
    const sels = ['#v96StoryModal', '#dayReceipt', '#aquaRoomModal', '#svShopModal', '#svPrepModal', '#petStatusModal', '#gachaModal'];
    let target = null;
    for (const s of sels) { const m = document.querySelector(s); if (m && m.classList.contains('open')) { target = m; break; } }
    if (!target) {
      /* v116(감사 1 #2): 통합 랭킹 시트(#cplRankSheet.on)도 뒤로가기로 닫는다 */
      const rk = document.querySelector('#cplRankSheet.on');
      if (rk) {
        const rx = rk.querySelector('[data-cplrk-close]');
        if (rx) { try { rx.click(); } catch (e) {} }
        if (rk.classList.contains('on')) { rk.classList.remove('on'); try { window.CPL_RANKING && window.CPL_RANKING.close && window.CPL_RANKING.close(); } catch (e) {} }
        try { Sfx().click && Sfx().click(); } catch (e) {}
        return true;
      }
      return false;
    }
    const btn = target.querySelector('#dayReceiptOk, .v9-back, [data-aqr-close], [id$="Close"], [data-close]');
    if (btn) { try { btn.click(); } catch (e) {} }
    if (target.classList.contains('open')) { /* 버튼이 없는 모달은 표준 닫기 처리로 폴백 */
      target.classList.remove('open'); target.setAttribute('aria-hidden', 'true');
      if (target.id === 'dayReceipt') { try { D.game.daily.receiptPending = false; D.save(); } catch (e) {} }
    }
    try { Sfx().click && Sfx().click(); } catch (e) {}
    return true;
  } catch (e) { return false; }
};

/* ====================================================================== 2) 월드 플로팅 텍스트 · 말풍선 (DOM, z-index 낮음) */
UI._floats = []; UI._bubbles = [];
/* v183 병렬 3 (#44722): 원신식 플로팅 데미지 — 연타 겹침 방지 부채꼴 분산(좌우 ±14~38px · 높이 스태거 -10/-24/-38px).
   84×46px 안에 최근 0.36초 팝이 있으면 다음 칸으로. */
const FLOAT_SPREAD = [[0, 0], [24, -10], [-24, -10], [38, -24], [-38, -24], [14, -38], [-14, -38]];
const FLOAT_MAX = 18; /* v183: 동시 활성 상한 ≤ 18 — 넘치면 가장 오래된 팝을 즉시 풀(pool)로 회수 */
UI._floatPool = [];    /* v183: DOM 풀 — 만료된 .float3d 엘을 재사용(생성/GC 압박 0) */
const FLOAT_STAR_RE = /^[\s]*[★⭐][\s]*/;
const FLOAT_NUM_RE = /^[+\-−]?\d[\d,]*$/;
/* v147: 팡팡 러시! 데미지 팝 ↔ 상단 HUD 비겹침 — 팝 레이어 z-index 는 그대로 두고, 화면에 그릴 팝의 사각형이
   상단 HUD 박스(우상단 무기 칩 #rushWpnChip 등) + 8px 안전 여백에 걸리면 아래(또는 안쪽)로 클램프한다. */
const POP_HUD_PAD = 8;
const POP_HUD_SEL = ['#rushWpnChip', '#rushComboBadge', '#rushWaveBadge', '#rushSideBadge', '#rushBonusGauge', '#rushEvoBanner', '#arcadeQuitBtn', '#rushHud > *', '#v59Hud .v59-lv', '#v59Hud .v59-chips', '#v59Hud .v59-center', '#v59Hud .v59-back', '#v59Hud .v59-slots', '#v59Hud .v59-more'];
let _popHudBlk = { at: -1, list: [] };
function popHudBlockers(){
  let now = 0; try { now = (window.performance && performance.now) ? performance.now() : Date.now(); } catch (e) { now = 0; }
  if (_popHudBlk.at >= 0 && now - _popHudBlk.at < 90) return _popHudBlk.list;
  _popHudBlk.at = now;
  const out = [];
  try {
    const ap = document.getElementById('arcadePlay');
    if (ap && ap.classList && ap.classList.contains('show') && ap.getAttribute('data-game') === 'rush') {
      const Hd0 = window.innerHeight || 844;
      for (let i = 0; i < POP_HUD_SEL.length; i++) {
        const nodes = document.querySelectorAll(POP_HUD_SEL[i]);
        for (let k = 0; k < nodes.length; k++) {
          const el = nodes[k]; if (!el || !el.getBoundingClientRect) continue;
          const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05)) continue;
          const r = el.getBoundingClientRect();
          if (!(r.width > 2 && r.height > 2)) continue;
          if (r.top > Hd0 * 0.55) continue; /* 상단 HUD 안전 영역만 — 하단 바는 기존 클램프가 맡는다 */
          out.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
        }
      }
    }
  } catch (e) {}
  _popHudBlk.list = out;
  return out;
}
UI._popHudBlockers = popHudBlockers;
UI._popHudBlkReset = function(){ _popHudBlk.at = -1; _popHudBlk.list = []; };
UI.floatTextWorld = function(text, x, y, z, color, cam, opt){
  opt = opt || {};
  const layer = $('#emoteLayer'); if (!layer || !cam) return;
  /* v183 병렬 3 (#44722): 원신식 데미지 숫자 — ★/⭐ 기호 전면 제거 · 등급 클래스로 색·크기 위계
     dmg(일반 화이트 #FFFFFF/#1E293B) · crit(치명타·강타 골드 #FFE066/#3B1F0A) · hurt(피격 코랄 #FB7185) · heal(회복 에메랄드 #4ADE80) · skill(스킬명 골드) */
  let label = String(text == null ? '' : text), tier = '', dmg = false;
  if (FLOAT_STAR_RE.test(label)) label = label.replace(FLOAT_STAR_RE, '');
  else if (/[★⭐]/.test(label)) label = label.replace(/[★⭐]\s*/g, '');
  label = label.replace(/^\s+|\s+$/g, '') || label;
  if (FLOAT_NUM_RE.test(label)) {
    dmg = true;
    const s0 = label.charAt(0);
    if (s0 === '+' || s0 === '-' || s0 === '−') tier = ' ' + (s0 === '+' ? 'heal' : 'hurt');
    else if (opt.crit) tier = ' crit';
  } else if (opt.crit) tier = ' crit';
  else if (opt.big && /!$/.test(label)) tier = ' skill';
  /* v183: 상한(18) 도달 시 가장 오래된 팝 엘을 즉시 재활용(생성 0) · 그 밖엔 풀 재사용 → 없을 때만 생성 */
  let el;
  if (UI._floats.length >= FLOAT_MAX) { const old = UI._floats.shift(); el = old.el; try { el.remove(); } catch (e) {} }
  else if (UI._floatPool && UI._floatPool.length) el = UI._floatPool.pop();
  else el = document.createElement('div');
  el.className = 'float3d' + (opt.big ? ' big' : '') + (dmg ? ' dmg' : '') + tier; el.textContent = label;
  try { el.style.cssText = ''; } catch (e) {}
  el.style.color = color || '#fff3c4'; layer.appendChild(el);
  let spx = 0, spy = 0, s0x = null, s0y = null;
  try {
    const v = UI._v3 || (UI._v3 = new window.THREE.Vector3());
    v.set(x, y, z).project(cam);
    const Wd = window.innerWidth || 390, Hd = window.innerHeight || 700;
    s0x = (v.x * 0.5 + 0.5) * Wd; s0y = (-v.y * 0.5 + 0.5) * Hd;
    let cnt = 0;
    for (let i = UI._floats.length - 1; i >= 0; i--) {
      const o = UI._floats[i]; if (!(o.t < 0.36) || o._sx == null || o._sy == null) continue;
      if (Math.abs(o._sx - s0x) < 84 && Math.abs(o._sy - s0y) < 46) cnt++;
    }
    const sp = FLOAT_SPREAD[cnt % FLOAT_SPREAD.length]; spx = sp[0]; spy = sp[1];
  } catch (e) {}
  UI._floats.push({ el, text: label, dmg: dmg, x, y, z, cam, t: 0, dur: opt.dur || 0.85, crit: !!opt.crit || tier === ' crit', dx: ((Math.random() * 2) - 1) * (opt.drift != null ? opt.drift : 1), spx: spx, spy: spy, _sx: s0x, _sy: s0y });
  if (UI._floats.length > FLOAT_MAX) { const f = UI._floats.shift(); try { f.el.remove(); if (UI._floatPool && UI._floatPool.length < FLOAT_MAX) UI._floatPool.push(f.el); } catch (e) {} }
};

/* v150(#44069): 모달·시트·미니게임·메뉴·채팅 드로어가 열려 있으면 월드 말풍선을 전부 끈다.
   월드 말풍선 레이어는 #hud(쌓임 30) 바깥의 body 자식이라 모달(도감·오락실 허브 등) 위로 뚫고 나왔다 */
UI.BUBBLE_BLOCK_SEL = '#arcadePlay.show, .v9-modal.open, .v9-modal[aria-hidden="false"], .sheet.open, .modal.open, #arenaUI.show, #creatorScr.open, #hudMenu.open, #chatDrawer.open';
UI.worldBubblesBlocked = function(){
  try { return !!document.querySelector(UI.BUBBLE_BLOCK_SEL); } catch (e) { return false; }
};
/* v172 병렬 5 (#44612 · #44622): 월드 말풍선 전역 규칙 — ① 동시 최대 1개(최신 우선 교체) ② 상단 중앙 안전 구역(top 18%~52%) 클램프 */
UI.WORLD_BUBBLE_SAFE = { TOP: 0.18, BOTTOM: 0.52 };
/* 말풍선은 translate(-50%,-100%) → (sx, sy) 는 말풍선의 '아래끝 중심'.
   위끝이 화면 18% 아래, 아래끝이 화면 52% 위에 오도록 클램프 → 하단 ULT·스킬 버튼 / 조이스틱 영역을 절대 침범하지 않는다. */
UI.worldBubbleSafe = function(sx, sy, Wd, Hd, bw, bh){
  Wd = +Wd || 390; Hd = +Hd || 844;
  var bwv = Math.max(40, +bw || 120), bhv = Math.max(16, +bh || 40);
  var hw = Math.min(Wd * 0.42, bwv * 0.5 + 6);
  var minX = hw + 4, maxX = Wd - hw - 4;
  var minY = Hd * UI.WORLD_BUBBLE_SAFE.TOP + bhv, maxY = Hd * UI.WORLD_BUBBLE_SAFE.BOTTOM;
  if (maxY < minY) maxY = minY;
  var x = +sx, y = +sy; if (!isFinite(x)) x = Wd * 0.5; if (!isFinite(y)) y = minY;
  return { x: Math.max(minX, Math.min(maxX, x)), y: Math.max(minY, Math.min(maxY, y)) };
};
/* 기존 월드 말풍선(펫·적 UI._bubbles · 요정 #fairyBubble · 마을주민 #v163vlBubble)을 전부 내린다 — 새 말풍선을 띄우기 직전 호출 */
UI.clearWorldBubble = function(){
  try { var B = UI._bubbles; if (B && B.length) { for (var i = B.length - 1; i >= 0; i--) { try { B[i].el.remove(); } catch (e) {} } B.length = 0; } } catch (e) {}
  try {
    var Fd = D.W && D.W.field;
    if (Fd) { Fd.fairySayT = Fd.fairySayDur || 0; }
    var fb = document.getElementById('fairyBubble');
    if (fb) { fb.classList.remove('on'); fb.setAttribute('aria-hidden', 'true'); fb.style.opacity = '0'; }
  } catch (e) {}
  try { var VL = D.VillageLife; if (VL && typeof VL.hideBubble === 'function') VL.hideBubble(); } catch (e) {}
  return true;
};
UI.bubbleAt = function(text, x, y, z, cam, dur, alive){
  const layer = $('#emoteLayer'); if (!layer || !cam) return;
  try { if (UI.worldBubblesBlocked()) return; } catch (e) {} /* v150: 모달 열림 중 생성 금지 */
  /* v10.5: 필드 펫 말풍선은 동시 1개만 (새 말풍선이 이전 것을 대체) */
  if (D.app && D.app.mode === 'field' && UI._bubbles.length) { for (const ob of UI._bubbles) { try { ob.el.remove(); } catch (e) {} } UI._bubbles.length = 0; }
  const el = document.createElement('div'); el.className = 'bubble3d'; el.textContent = text; el.style.visibility = 'hidden'; el.style.opacity = '0'; layer.appendChild(el);
  UI._bubbles.push({ el, x, y, z, cam, t: 0, dur: dur || 1.8, alive: typeof alive === 'function' ? alive : null });
  if (UI._bubbles.length > 10) { const b = UI._bubbles.shift(); try { b.el.remove(); } catch (e) {} }
};
const _origUpdateEmotes = UI.updateEmotes;
UI.updateEmotes = function(dt){
  _origUpdateEmotes(dt);
  const v = UI._v3 || (UI._v3 = new window.THREE.Vector3());
  const Wd = window.innerWidth, Hd = window.innerHeight;
  for (let i = UI._floats.length - 1; i >= 0; i--) {
    const f = UI._floats[i]; f.t += dt;
    if (f.t >= f.dur) { try { f.el.remove(); if (UI._floatPool && UI._floatPool.length < FLOAT_MAX) UI._floatPool.push(f.el); } catch (e) {} UI._floats.splice(i, 1); continue; }
    v.set(f.x, f.y, f.z).project(f.cam); const u = f.t / f.dur;
    /* v91(?v=92): 보상 플로팅 텍스트가 화면 좌우·상하 밖으로 잘리지 않게 가장자리 클램프 */
    if (!f._hw) { f._hw = Math.min(Wd * 0.34, (f.el.offsetWidth || 80) / 2 + 8); f._hh = (f.el.offsetHeight || 24) / 2 + 6; }
    const _sx0 = (v.x * 0.5 + 0.5) * Wd, _sy0 = (-v.y * 0.5 + 0.5) * Hd;
    f._sx = _sx0; f._sy = _sy0;
    /* v142: 연타 겹침 방지 — 같은 자리에 최근 팝이 있었으면 미세 분산 오프셋을 더해 분리 */
    const sx = Math.min(Wd - f._hw, Math.max(f._hw, _sx0 + (f.spx || 0))), sy = Math.min(Hd - f._hh - 70, Math.max(Hd * 0.09 + f._hh, _sy0 + (f.spy || 0)));
    /* v183 병렬 3 (#44722): 원신식 팝 — 0.7 → 1.25 → 1.0 스케일 팝(0.07s 상승 · 0.11s 정착) → 포물선 감속 상승 → 부드러운 페이드 아웃 */
    const _ps = (function (tf) {
      const lo = f.crit ? 0.68 : 0.72, hi = f.crit ? 1.30 : 1.24;
      if (tf < 0.07) { const e = 1 - Math.pow(1 - tf / 0.07, 2); return lo + (hi - lo) * e; }
      if (tf < 0.18) { const e = 1 - Math.pow(1 - (tf - 0.07) / 0.11, 3); return hi + (1 - hi) * e; }
      return 1;
    })(f.t);
    const _ay = (f.crit ? 64 : 46) * (2 * u - u * u);   /* 포물선 감속 상승: 1-(1-u)² */
    const _ax = (f.dx || 0) * 14 * Math.sin(u * Math.PI);
    /* v147: 상단 HUD 안전 영역 — 팝 사각형이 HUD 박스 + 8px 에 걸리면 아래로, 아래가 막히면 안쪽(왼쪽)으로 클램프 */
    let _fx = sx + _ax, _fy = sy - _ay;
    const _blks = popHudBlockers();
    for (let bi = 0; bi < _blks.length; bi++) {
      const b = _blks[bi];
      if (_fx + f._hw > b.l - POP_HUD_PAD && _fx - f._hw < b.r + POP_HUD_PAD && _fy + f._hh > b.t - POP_HUD_PAD && _fy - f._hh < b.b + POP_HUD_PAD) {
        const _dn = b.b + POP_HUD_PAD + f._hh;
        if (_dn <= Hd - f._hh - 70) _fy = _dn;
        else _fx = Math.max(f._hw, b.l - POP_HUD_PAD - f._hw);
      }
    }
    f.el.style.transform = 'translate(-50%,-50%) translate(' + _fx.toFixed(0) + 'px,' + _fy.toFixed(0) + 'px) scale(' + _ps.toFixed(2) + ')';
    /* v183: 부드러운 페이드 인(0.05s) + 스무스 페이드 아웃(마지막 ≤0.30s) */
    let _fo = f.t < 0.05 ? f.t / 0.05 : 1;
    const _outT = f.dur - f.t, _foDur = Math.min(0.30, f.dur * 0.42);
    if (_outT < _foDur) { const k = Math.max(0, _outT / _foDur); _fo = Math.min(_fo, k * k * (3 - 2 * k)); }
    f.el.style.opacity = (v.z < 1 ? _fo : 0).toFixed(2);
  }
  const _bubBlocked = (function(){ try { return !!(UI.worldBubblesBlocked && UI.worldBubblesBlocked()); } catch (e) { return false; } })();
  const _bubPlaced = []; /* v150: 프레임 내 놓인 말풍선 사각형 — 겹침 0px²(간격 ≥ 6px) */
  for (let i = UI._bubbles.length - 1; i >= 0; i--) {
    const b = UI._bubbles[i]; b.t += dt; if (b.t >= b.dur) { try { b.el.remove(); } catch (e) {} UI._bubbles.splice(i, 1); continue; }
    if (_bubBlocked || !b.cam || (b.alive && !b.alive())) { b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; continue; } /* v150: 모달 열림 · 대상 소실 */
    v.set(b.x, b.y, b.z).project(b.cam);
    const _rx = (v.x * 0.5 + 0.5) * Wd, _ry = (-v.y * 0.5 + 0.5) * Hd;
    /* v150(#44069): 카메라 뒤(z ≥ 1 / z ≤ -1)·화면 밖(빈 바닥 위 유령 말풍선 '배고파아…')·NaN → 띄우지 않고 즉시 숨김 */
    if (!(v.z < 1 && v.z > -1) || !isFinite(_rx) || !isFinite(_ry) || _rx < 2 || _rx > Wd - 2 || _ry < 2 || _ry > Hd - 2) {
      b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; continue;
    }
    let sx = _rx, sy = _ry;
    /* v10.5: 화면 밖 말풍선 잘림 방지 — 화면 폭 12%~88% · 높이 10%~80% 클램프 */
    /* v10.6: 필드·던전에서는 하단 HUD 액션 클러스터(회피·점프·공격) 위로 — 말풍선 bottom 이 화면 바닥에서 210px 이상 */
    const _bwFull = (b.el.offsetWidth || 120), _bhFull = (b.el.offsetHeight || 40);
    const _bw = _bwFull * 0.6 + 8, _bh = _bhFull + 8;
    const _bmode = (D.app && D.app.mode) || '';
    const _worldMode = (_bmode === 'field' || _bmode === 'dungeon');
    /* v172 병렬 5 (#44612·#44622): 필드·던전 말풍선은 상단 중앙 안전 구역(top 18%~52%) — 하단 ULT·스킬 버튼/조이스틱 영역 침범 0 */
    const _bmaxY = _worldMode ? Hd * 0.52 : Hd * 0.80;
    let _bminY = (_worldMode ? Hd * 0.18 : Hd * 0.10) + _bh;
    /* v134: 카페 말풍선(어서 오세요, 주인님!)이 인기 3 카드·메뉴판을 스치지 않게 그 아래로 클램프 */
    if (_bmode === 'cafe') { try { let bot = 0; const ct = document.getElementById('cafeTop3'); if (ct && ct.offsetParent) bot = Math.max(bot, ct.getBoundingClientRect().bottom); const mb = document.getElementById('cafeMenuBoard'); if (mb && mb.offsetParent) bot = Math.max(bot, mb.getBoundingClientRect().bottom); if (bot > 0) _bminY = Math.max(_bminY, bot + _bh + 12); } catch (e) {} }
    if (_worldMode) { const _hx = Math.min(Wd * 0.40, _bwFull * 0.5 + 8); sx = Math.min(Wd - _hx, Math.max(_hx, sx)); }
    else sx = Math.min(Wd - _bw, Math.max(_bw, sx));
    sy = Math.min(_bmaxY, Math.max(_bminY, sy));
    /* v150: 말풍선끼리 겹침 0 — 이미 놓인 말풍선과 부딪히면 6px 위로 밀고(위가 막히면 아래로), 자리가 없으면 숨김 */
    const _hw = _bwFull / 2, _hh = _bhFull;
    let _ok = false;
    for (let pass = 0; pass < 6 && !_ok; pass++) {
      let hit = null;
      for (let k = 0; k < _bubPlaced.length; k++) {
        const p = _bubPlaced[k];
        if (sx + _hw > p.left - 6 && sx - _hw < p.right + 6 && sy > p.top - 6 && sy - _hh < p.bottom + 6) { hit = p; break; }
      }
      if (!hit) { _ok = true; break; }
      sy = hit.top - 6;
      if (sy - _hh < _bminY - _bh + 8) sy = hit.bottom + 6 + _hh;
      if (sy > _bmaxY || sy - _hh < 8) { _ok = false; break; }
    }
    if (!_ok) { b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; continue; }
    _bubPlaced.push({ left: sx - _hw, right: sx + _hw, top: sy - _hh, bottom: sy });
    const pop = 1 + 0.18 * Math.sin(Math.min(1, b.t / 0.2) * Math.PI); const out = b.t > b.dur - 0.25 ? (b.dur - b.t) / 0.25 : 1;
    b.el.style.visibility = 'visible';
    b.el.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px) scale(' + (pop * out).toFixed(2) + ')';
    b.el.style.opacity = (Math.min(1, b.t / 0.1) * out).toFixed(2);
  }
};

/* ====================================================================== 3) 모달/화면 열기·닫기 + 내비 스택 연결 */
function wrapPair(openObj, openKey, closeKey, id, afterClose){
  const rawOpen = openObj[openKey], rawClose = openObj[closeKey];
  openObj['_raw_' + closeKey] = rawClose;
  openObj[closeKey] = function(silent){
    if (!silent && UI.nav.requestClose(id)) return;
    rawClose();
  };
  openObj[openKey] = function(){
    const r = rawOpen.apply(this, arguments);
    UI.nav.push(id, () => rawClose());
    return r;
  };
}
wrapPair(UI, 'openCodex', 'closeCodex', 'codex');
wrapPair(UI, 'openBag', 'closeBag', 'bag');
wrapPair(UI, 'openMenu', 'closeMenu', 'menu');
wrapPair(UI, 'confirmResetOpen', 'confirmResetClose', 'resetConfirm');
wrapPair(UI.arcade, 'openWorldMap', 'closeWorldMap', 'worldMap');
wrapPair(UI.arcade, 'openHeroPicker', 'closeHeroPicker', 'heroPicker');
wrapPair(UI.arcade, 'openMP', 'closeMP', 'mp');
wrapPair(UI.arcade, 'openChat', 'closeChat', 'chat');
wrapPair(UI.arcade, 'openHub', 'closeHub', 'arcadeHub');
if (typeof W.openShop === 'function' && typeof W.closeShop === 'function') wrapPair(W, 'openShop', 'closeShop', 'shop');

/* ====================================================================== 4) HUD 전체 메뉴 드로어 (전체 지도 · 보물 뽑기 · 멀티 · 캐릭터 · 배치) */
UI.openHudMenu = function(){
  const m = $('#hudMenu'); if (!m) return;
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  const b = $('#btnHudMenu'); if (b) b.setAttribute('aria-expanded', 'true');
  nav.push('hudMenu', () => UI._rawCloseHudMenu());
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
UI._rawCloseHudMenu = function(){
  const m = $('#hudMenu'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
  const b = $('#btnHudMenu'); if (b) b.setAttribute('aria-expanded', 'false');
};
UI.closeHudMenu = function(silent){ if (!silent && nav.requestClose('hudMenu')) return; UI._rawCloseHudMenu(); };

/* ====================================================================== 5) 접이식 정보 칩 (목표 · VIP · 이벤트) + 온보딩 목표 */
UI.chipsCollapsed = function(){ return !!(D.game.hudPrefs && D.game.hudPrefs.chipsCollapsed); };
UI.applyChips = function(){
  const c = UI.chipsCollapsed();
  document.body.classList.toggle('chips-collapsed', c);
  const t = $('#chipsToggle'); if (t) { t.setAttribute('aria-expanded', c ? 'false' : 'true'); t.setAttribute('aria-label', c ? '정보 칩 펼치기' : '정보 칩 접기'); }
  const rail = $('#infoRail'); if (rail) rail.setAttribute('aria-hidden', c ? 'false' : 'true');
};
UI.setChipsCollapsed = function(v){ D.game.hudPrefs = D.game.hudPrefs || {}; D.game.hudPrefs.chipsCollapsed = !!v; D.save(); UI.applyChips(); };
UI.objectiveText = function(){
  const st = D.currentStory();
  if (st) {
    /* v118(#59170): 펼침 카드 1줄(건너뛰기/이어하기 칩과 같은 행)에 절대 말줄임 없이 들어가는 간결 표기 */
    if (st.id === 'friend') { return '① 강아지 간식'; }
    if (st.id === 'battle') return '② 결투장 1승!';
    if (st.id === 'cafe') return '③ 카페서 요리';
  }
  return '④ 오락실·던전';
};
UI.refreshInfoChips = function(){
  // 목표 칩 (1줄 · ①②③ 단계)
  const qt = $('#questText'); if (qt) { const txt = UI.objectiveText(); if (qt.textContent !== txt) qt.textContent = txt; }
  const ql = $('#questLine'); if (ql) ql.classList.toggle('done', !D.currentStory());
  // VIP 주문 칩
  const v = D.game.vip && D.game.vip.active; const vt = $('#vipChipText'); const vc = $('#vipChip'); const vd = $('#railVipDot');
  if (vt) {
    let txt;
    if (v) { const dish = D.DISHES[v.dish]; const nm = String(v.name || '').split(' ').pop(); txt = 'VIP ' + nm + ' · ' + (dish ? dish.ko : '') + ' ' + v.served + '/' + v.need; }
    else { const g0 = D.VIP_GUESTS && D.VIP_GUESTS[((D.game.daily.day || 1) - 1) % D.VIP_GUESTS.length]; txt = g0 ? ('VIP · 오늘의 손님 없음') : 'VIP · 손님 없음'; }
    if (vt.textContent !== txt) vt.textContent = txt;
    if (vc) vc.classList.toggle('on', !!v);
    if (vd) vd.classList.toggle('on', !!v);
  }
  // 이벤트 칩 (핫타임 ×2 / 다음 핫타임)
  const et = $('#eventChipText'); const ec = $('#eventChip'); const ed = $('#railEventDot');
  if (et) {
    let txt = '이벤트 · ', on = false;
    try { const h = D.arcadeHotInfo(); if (h.active) { txt += '핫타임 ×2 중'; on = true; } else txt += '핫타임 ' + Math.max(0, Math.ceil(h.nextIn / 60)) + '분 후'; } catch (e) { txt += '도감 24/24'; }
    if (et.textContent !== txt) et.textContent = txt;
    if (ec) ec.classList.toggle('on', on); if (ed) ed.classList.toggle('on', on);
  }
  // 레일 아이콘 (숨김 상태에서도 각 칩 열기 가능)
  const iv = $('#infoRail'); if (iv) { /* labels only */ }
};
$('#chipsToggle') && $('#chipsToggle').addEventListener('click', () => { sfxClick(); UI.setChipsCollapsed(!UI.chipsCollapsed()); });
$('#infoRail') && $('#infoRail').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rail]'); if (!b) return; sfxClick();
  const k = b.getAttribute('data-rail');
  UI.setChipsCollapsed(false);
  if (k === 'quest') { const st = D.currentStory(); if (st) UI.poke({ key: (D.leader() || { key: 'dog' }).key, title: st.title, text: st.line }); }
  else if (k === 'vip') { UI.toast($('#vipChipText') ? $('#vipChipText').textContent : 'VIP 주문', 'good'); }
  else if (k === 'event') { UI.toast($('#eventChipText') ? $('#eventChipText').textContent : '이벤트', 'good'); }
});
$('#vipChip') && $('#vipChip').addEventListener('click', () => { sfxClick(); const v = D.game.vip && D.game.vip.active; UI.toast(v ? ('VIP 손님! 카페에서 ' + D.DISHES[v.dish].ko + ' ' + v.need + '접시를 대접하세요!') : ($('#vipChipText') ? $('#vipChipText').textContent : ''), 'good'); if (D.app.mode === 'field') { try { W.fastTravel && W.fastTravel('cafe'); } catch (e) {} } });
$('#eventChip') && $('#eventChip').addEventListener('click', () => { sfxClick(); if (D.app.mode === 'field') UI.arcade.openHub(); else UI.toast($('#eventChipText') ? $('#eventChipText').textContent : '', 'good'); });

/* ====================================================================== 6) 모험가 HP/XP · 스킬 쿨다운 · 펫 링 HP (변경분만 갱신) */
const _setTxt = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
/* v50(#48842·#48845): 12클래스 전부 스킬 의미에 1:1 맞는 보유 컬러 아이콘 — 기사 '방패 강타' = 방패 아이콘(shield-bash) */
D.COMBAT_ART=Object.freeze({
  knight:{attack:'assets/icons/chibi/128/sword.png',skill:'assets/icons/chibi/128/longsword.png'},
  ranger:{attack:'assets/icons/chibi/128/crossbow.png',skill:'assets/icons/chibi/128/quiver_of_arrows.png'},
  mage:{attack:'assets/icons/chibi/128/magic_staff.png',skill:'assets/icons/chibi/128/fire_staff.png'},
  barbarian:{attack:'assets/icons/chibi/128/battle_axe.png',skill:'assets/icons/chibi/128/flail.png'},
  rogue:{attack:'assets/icons/chibi/128/dual_daggers.png',skill:'assets/icons/chibi/128/throwing_knife.png'},
  paladin:{attack:'assets/icons/chibi/128/warhammer.png',skill:'assets/icons/chibi/128/mace.png'},
  ninja:{attack:'assets/icons/chibi/128/katana.png',skill:'assets/icons/chibi/128/throwing_knife.png'},
  witch:{attack:'assets/icons/chibi/128/magic_wand.png',skill:'assets/icons/chibi/128/crystal_orb.png'},
  blackknight:{attack:'assets/icons/chibi/128/longsword.png',skill:'assets/icons/chibi/128/war_scythe.png'},
  vampire:{attack:'assets/icons/chibi/128/dagger.png',skill:'assets/icons/chibi/128/potion.png'},
  druid:{attack:'assets/icons/chibi/128/magic_staff.png',skill:'assets/icons/chibi/128/spear.png'},
  cleric:{attack:'assets/icons/chibi/128/magic_wand.png',skill:'assets/icons/chibi/128/spell_tome.png'}
});
function updateCombatArt(cls,def){
  const art=D.COMBAT_ART[cls],atk=$('#btnAttack'),sk=$('#btnSkill');
  if(!atk||!sk) return;
  /* v134: 공격 버튼 = 현재 장착 무기의 3D GLB 1:1 렌더 아이콘 · 스킬 버튼 = 직업 고유 스킬 아이콘(D.SKILL_ICON, v125-hud 가 반영) — 두 버튼 모두 칼 금지 */
  let wid=cls+'_w0'; try{ const st=W.equipState?W.equipState():null; if(st&&st.equip&&st.equip.weapon) wid=st.equip.weapon; }catch(e){}
  const wsrc=atk.dataset.artClass===cls&&atk.dataset.artWeapon===wid?null:((D.equipIconSrc?D.equipIconSrc(wid):(art&&art.attack))||(art&&art.attack));
  const skIconId=(D.SKILL_ICON&&D.SKILL_ICON[cls])||null;
  const ssrc=skIconId?('assets/icons/chibi/128/'+skIconId+'.png?v=174'):(art&&art.skill);
  const key=cls+'|'+wsrc+'|'+ssrc;
  if(atk.dataset.artKey!==key){
    atk.dataset.artKey=key; atk.dataset.artClass=cls; atk.dataset.artWeapon=wid;
    const aw=(D.equipIconSrc?D.equipIconSrc(wid):(art&&art.attack));
    if(aw){atk.dataset.art=cls; const ai=$('#hudAttackArt'); if(ai)ai.src=aw; if(atk.style&&atk.style.setProperty)atk.style.setProperty('--v134-attack-icon','url("'+aw+'")');}else delete atk.dataset.art;
    if(ssrc){sk.dataset.art=cls; const si=$('#hudSkillArt'); if(si)si.src=ssrc; if(sk.style&&sk.style.setProperty)sk.style.setProperty('--v125-skill-icon','url("'+ssrc+'")');}else delete sk.dataset.art;
    sk.setAttribute('aria-label',(def?.skill||'스킬')+' · 길게 눌러 펫 스킬 선택');
    sk.title=(def?.skill||'스킬')+' · 길게 눌러 펫 스킬 선택';
  }
}
UI.updateHeroStatus = function(){
  const g = D.game; const h = g.hero || {}; const cls = h.cls || 'knight'; const cd = D.HERO_CLASSES[cls] || D.HERO_CLASSES.knight;
  const lvl = Math.max(1, h.lvl || 1); const xp = Math.max(0, h.xp || 0); const need = D.heroXpNeed(lvl);
  let hp = 100, maxHp = 100;
  if (D.app && D.app.mode === 'dungeon' && W.dungeonState) { try { const ds = W.dungeonState(); hp = ds.player.hp; maxHp = ds.player.maxHp; } catch (e) {} }
  else if (D.app && D.app.mode === 'field' && W.field && W.field.hero) { const Fd = W.field; const p = Fd.player; if (p && p.hp != null) { hp = p.hp; maxHp = p.maxHp || 100; } }
  _setTxt($('#heroLv'), 'Lv.' + lvl); /* v9.9 (#41811): 12클래스 전부 실제 클래스 이름 표시 (흑기사가 레인저로 보이던 버그) */ _setTxt($('#heroClsName'), (cd && cd.ko) || '기사');
  _setTxt($('#heroHpNum'), Math.round(hp) + ' / ' + Math.max(1, Math.round(maxHp)));
  const hf = $('#heroHpFill'); if (hf) { const w = Math.round(clamp(hp / Math.max(1, maxHp), 0, 1) * 100) + '%'; if (hf.style.width !== w) hf.style.width = w; }
  const xf = $('#heroXpFill'); if (xf) { const w = Math.round(clamp(xp / need, 0, 1) * 100) + '%'; if (xf.style.width !== w) xf.style.width = w; }
  /* v142: HP 잔상(딜레이 드레인) — 피해를 입으면 밝은 잔상이 0.32초 늦게 따라 줄고(피격감), 회복하면 잔상도 즉시 찪다 */
  const _hpPct = Math.round(clamp(hp / Math.max(1, maxHp), 0, 1) * 100);
  const hg = $('#heroHpGhost');
  if (hg) {
    const _prevPct = (UI._hpGhostPct == null) ? _hpPct : UI._hpGhostPct;
    const _hw = _hpPct + '%';
    if (_hpPct >= _prevPct) { hg.style.transition = 'none'; hg.style.width = _hw; }
    else { hg.style.transition = ''; hg.style.width = _hw; }
    UI._hpGhostPct = _hpPct;
  }
  /* v142: MP 바 · 수치 — V105.mp() 실데이터(없으면 maxMp 기본값) 연동 */
  let _mp = 0, _mx = 0;
  try { if (D.V105 && D.V105.mp) { _mp = D.V105.mp(); _mx = D.V105.maxMp(); } } catch (e) {}
  if (!(_mx > 0)) _mx = 60;
  const mf = $('#heroMpFill'); if (mf) { const w = Math.round(clamp(_mp / Math.max(1, _mx), 0, 1) * 100) + '%'; if (mf.style.width !== w) mf.style.width = w; }
  _setTxt($('#heroMpNum'), 'MP ' + Math.round(_mp) + '/' + Math.round(_mx));
  const hh = $('#heroHud'); if (hh) { hh.setAttribute('data-cls', cls); const _low = (hp / Math.max(1, maxHp)) < 0.25 && hp > 0; if (hh.classList.contains('low-hp') !== _low) hh.classList.toggle('low-hp', _low); }
  updateCombatArt(cls,cd);
  const dungeon = D.app?.mode === 'dungeon';
  const combat = dungeon ? W.dungeon : W.field;
  const dodge = $('#btnDodge');
  if (dodge) {
    const left = combat?.dodgeCd || 0;
    const value = Math.round(clamp(left / (dungeon ? 1 : 1.1), 0, 1) * 100) + '%';
    if (dodge.style.getPropertyValue('--gds-cd') !== value) dodge.style.setProperty('--gds-cd', value);
    dodge.classList.toggle('cooling', left > 0);
  }
  const sf = $('#skillFill'); const sb = $('#btnSkill');
  if (sf && sb) {
    const cd0 = combat?.skillCd || 0; const pct = Math.round(clamp(1 - cd0 / (dungeon ? 6 : W.FIELD_SKILL_CD || 6), 0, 1) * 100);
    const w = pct + '%'; if (sf.style.width !== w) sf.style.width = w;
    const ready = cd0 <= 0; if (sb.classList.contains('ready') !== ready) sb.classList.toggle('ready', ready);
    sb.style.setProperty('--gds-cd',(100-pct)+'%');
    /* v142: MP 부족 시 숨기지 않고 dim(lowmp) — 스킬 버튼에 작은 MP 소모량 상시 표기(평타=0) */
    const _mpNow = (D.V105 && D.V105.mp) ? D.V105.mp() : 0;
    const _mpCost = (D.V105 && D.V105.SKILL_MP_COST) || 0;
    const _lowMp = ready && _mpNow < _mpCost;
    if (sb.classList.contains('lowmp') !== _lowMp) sb.classList.toggle('lowmp', _lowMp);
    const mc = $('#skillMpCost'); if (mc) { _setTxt(mc, 'MP ' + _mpCost); if (mc.classList.contains('short') !== (_mpNow < _mpCost)) mc.classList.toggle('short', _mpNow < _mpCost); }
    const cdTxt = ready ? '' : Math.ceil(cd0).toString(); _setTxt($('#skillCdTxt'), cdTxt);
  }
  // 대표 펫 HP 바 (작은 막대)
  const lead = D.leader(); const php = $('#petRingHp'); const pr = $('#petRing');
  if (lead && php) { const ratio = clamp(1, 0, 1); const w = Math.round(ratio * 100) + '%'; if (php.style.width !== w) php.style.width = w; if (pr) pr.setAttribute('title', D.petName(lead)); }
  // 접이식 칩 · 지도 · 정보
  try { UI.refreshInfoChips(); } catch (e) {}
};
const _origRefreshHud = UI.refreshHud;
UI.refreshHud = function(){ const r = _origRefreshHud.apply(this, arguments); try { UI.updateHeroStatus(); } catch (e) {} return r; };

/* ====================================================================== 7) 펫 상태 · 이름 변경 모달 (v127: 동행 N/3마리 · ATK/HP/SPD · 동행 선택 · 교체 델타) */
UI._petStatusDelta = null;
UI.openPetStatus = function(uid){
  const g = D.game; let ent = uid != null ? D.petByUid(+uid) : D.leader();
  if (!ent) { UI.toast('아직 친구가 없어요! 야생 펫에게 간식을 주면 첫 친구가 돼요.', 'warn'); return false; }
  UI.petStatusUid = ent.uid; UI._petStatusDelta = null; UI.renderPetStatus();
  const m = $('#petStatusModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  nav.push('petStatus', () => UI._rawClosePetStatus());
  try { Sfx().open && Sfx().open(); } catch (e) {}
  return true;
};
UI._rawClosePetStatus = function(){ const m = $('#petStatusModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } UI._petStatusDelta = null; };
UI.closePetStatus = function(silent){ if (!silent && nav.requestClose('petStatus')) return; UI._rawClosePetStatus(); };

/* v127: 펫 상태 모달 헬퍼 — 코어 스탯(ATK/HP/SPD)과 대표 교체 델타(+N / -N) */
function psCore(ent){ try { if (UI.petCoreStats) return UI.petCoreStats(ent); } catch (e) {} return ent ? { atk: D.petAtk(ent), hp: D.petMaxHp(ent), spd: D.petSpeed(ent) } : { atk: 0, hp: 0, spd: 0 }; }
function psLeaderCore(){ const le = D.leader ? D.leader() : null; return psCore(le); }
function psDeltaOf(before, after){
  try { const d = UI.statDelta(before, after); const text = UI.statDeltaText(d); return { d: d, text: text, sum: (d.atk || 0) + (d.hp || 0) + (d.spd || 0) * 100 }; } catch (e) { return { d: { atk: 0, hp: 0, spd: 0 }, text: '', sum: 0 }; }
}
function psAfterChange(msg){
  try { D.save && D.save(); } catch (e) {}
  UI.renderPetStatus();
  try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
  if (D.app && D.app.mode === 'field' && W.spawnPartyPets) { try { W.spawnPartyPets(); } catch (e) {} }
  if (msg) UI.toast(msg, 'good');
}
UI.renderPetStatus = function(){
  const g = D.game; const ent = D.petByUid(UI.petStatusUid) || D.leader(); if (!ent) return;
  const def = D.PETS[ent.key]; const rar = D.RARITY[def.rarity]; const au = D.AURA[ent.aura || 'none']; const el = D.ELEM[def.elem];
  const sub = $('#petStatusSub'); if (sub) sub.textContent = rar.ko + ' · ' + el.ko + ' 속성 · ' + def.role;
  const body = $('#petStatusBody'); if (!body) return;
  const need = D.xpNeed(ent.lvl); const isLeader = g.party[0] === ent.uid; const inParty = g.party.includes(ent.uid);
  const sig = D.signatureOf ? D.signatureOf(ent) : null;
  const st = psCore(ent); const evo = UI.evoStage ? UI.evoStage(ent) : 0;
  const sum = UI.partySummary ? UI.partySummary(g) : { count: g.party.length, max: 3, free: Math.max(0, 3 - g.party.length), full: g.party.length >= 3, leaderUid: g.party[0], party: g.party.slice(0, 3) };
  const leadUid = sum.leaderUid; const leadCore = psLeaderCore();
  const delta = UI._petStatusDelta;
  const fmtSpd = UI.fmtSpd || function(v){ return (+v).toFixed(2) + '×'; };
  const nameOf = function(e){ return D.petName ? D.petName(e) : ((D.PETS[e.key] || {}).ko || ''); };

  /* 동행 슬롯 3칸 — 상단 1줄(동행 N/3마리) + 탭해서 그 펫 선택 */
  let slotsHtml = '';
  for (let i = 0; i < sum.max; i++) {
    const uid = sum.party[i]; const e = uid ? D.petByUid(uid) : null;
    if (e) {
      const on = e.uid === ent.uid;
      slotsHtml += '<button type="button" class="ps-slot' + (i === 0 ? ' leader' : '') + (on ? ' sel' : '') + '" data-ps-slot="' + e.uid + '" aria-pressed="' + (on ? 'true' : 'false') + '" style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 4px;border:0;border-radius:12px;cursor:pointer;background:' + (on ? '#E6F5F3' : '#FAF8F4') + ';box-shadow:' + (on ? 'inset 0 0 0 2px #109386' : 'none') + ';color:#2F3D3B">' +
        '<img src="' + W.portrait(e.key) + '" alt="" draggable="false" style="width:34px;height:34px;object-fit:contain">' +
        '<b style="font-size:11px;font-weight:800;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nameOf(e)) + '</b>' +
        '<small style="font-size:10px;font-weight:800;color:' + (i === 0 ? '#0D7A70' : '#6E787C') + '">' + (i === 0 ? '대표' : '동행') + (on ? ' · 선택' : '') + '</small></button>';
    } else {
      slotsHtml += '<div class="ps-slot empty" style="flex:1 1 0;min-width:0;min-height:76px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:#FAF8F4;color:#9AA3A6;font-size:11px;font-weight:800">＋ 빈 자리</div>';
    }
  }
  /* 보유 친구 목록 — 동행 우선 → 레벨 높은 순. 탭=선택, [동행]=원터치 편성/교체 */
  const partyIdx = function(uid){ return sum.party.indexOf(uid); };
  const list = (g.captured || []).slice().sort(function(a, b){
    const pa = partyIdx(a.uid), pb = partyIdx(b.uid);
    if (pa >= 0 && pb >= 0) return pa - pb;
    if (pa >= 0) return -1; if (pb >= 0) return 1;
    return (b.lvl || 1) - (a.lvl || 1) || a.uid - b.uid;
  });
  let listHtml = '';
  list.forEach(function(c){
    const d = D.PETS[c.key]; if (!d) return;
    const cs = psCore(c); const isSel = c.uid === ent.uid; const inP = partyIdx(c.uid) >= 0; const isL = c.uid === leadUid;
    const cevo = UI.evoStage ? UI.evoStage(c) : 0;
    let dHtml = '';
    if (c.uid !== leadUid) {
      const dd = psDeltaOf(leadCore, cs);
      if (dd.text) dHtml = '<small style="font-size:10px;font-weight:800;color:' + (dd.sum > 0 ? '#0D7A70' : '#B0453A') + '">대표 대비 ' + esc(dd.text) + '</small>';
    }
    listHtml += '<div class="ps-item' + (isSel ? ' sel' : '') + (inP ? ' in' : '') + '" style="display:flex;align-items:center;gap:6px;padding:6px;border-radius:12px;background:' + (isSel ? '#E6F5F3' : '#FAF8F4') + '">' +
      '<button type="button" class="ps-item-main" data-ps-pick="' + c.uid + '" aria-pressed="' + (isSel ? 'true' : 'false') + '" style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:transparent;padding:0;text-align:left;cursor:pointer;color:#232B2E">' +
        '<img src="' + W.portrait(c.key) + '" alt="" draggable="false" style="width:36px;height:36px;flex:none;object-fit:contain">' +
        '<span style="min-width:0;flex:1;display:flex;flex-direction:column;gap:1px">' +
          '<b style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(nameOf(c)) + (isL ? ' <em style="font-style:normal;font-size:10px;color:#0D7A70;background:#D6EEEA;border-radius:999px;padding:1px 5px">대표</em>' : '') + (inP && !isL ? ' <em style="font-style:normal;font-size:10px;color:#6E787C;background:#ECE7DF;border-radius:999px;padding:1px 5px">동행</em>' : '') + '</b>' +
          '<small style="font-size:11px;color:#6E787C;font-weight:800">Lv.' + c.lvl + ' · 진화 ' + cevo + '단계 · ATK ' + cs.atk + ' · HP ' + cs.hp + ' · SPD ' + fmtSpd(cs.spd) + '</small>' +
          dHtml +
        '</span></button>' +
      '<button type="button" class="ps-item-act' + (inP ? ' on' : '') + '" data-ps-quick="' + c.uid + '" aria-pressed="' + (inP ? 'true' : 'false') + '" style="flex:none;min-height:34px;padding:0 10px;border:0;border-radius:10px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;background:' + (inP ? '#E6F5F3' : '#0F766E') + ';color:' + (inP ? '#0D7A70' : '#FAF8F4') + '">' + (inP ? '동행 중' : (sum.full ? '교체' : '동행')) + '</button></div>';
  });

  let deltaHtml = '';
  if (delta) {
    if (delta.text) deltaHtml = '<em class="ps-delta" style="margin-left:auto;font-style:normal;font-weight:900;font-size:11px;border-radius:999px;padding:2px 7px;white-space:nowrap;background:' + (delta.up ? '#D6EEEA' : '#FBE9E6') + ';color:' + (delta.up ? '#0D7A70' : '#B0453A') + '">' + (delta.up ? '▲ ' : '▼ ') + esc(delta.text) + '</em>';
    else deltaHtml = '<em class="ps-delta" style="margin-left:auto;font-style:normal;font-weight:800;font-size:11px;border-radius:999px;padding:2px 7px;white-space:nowrap;background:#ECE7DF;color:#6E787C">스탯 변화 없음</em>';
  }

  body.innerHTML =
    '<div class="ps-party" style="background:#F1EDE6;border-radius:14px;padding:8px 10px;display:flex;flex-direction:column;gap:6px">' +
      '<div class="ps-party-head" style="display:flex;align-items:center;gap:6px;font-size:12px;color:#6E787C;font-weight:800;min-width:0">' +
        '<b style="color:#232B2E;font-size:13px;font-weight:900;white-space:nowrap">동행 <em style="font-style:normal;color:#0D7A70">' + sum.count + '/' + sum.max + '마리</em></b>' +
        '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (sum.full ? '가득 참' : '빈 자리 ' + sum.free) + ' · 탭해 선택</span>' + deltaHtml +
      '</div>' +
      '<div class="ps-slots" style="display:flex;gap:6px">' + slotsHtml + '</div>' +
    '</div>' +
    '<div class="ps-hero"><div class="ps-face" style="border-color:' + rar.color + '"><img src="' + W.portrait(ent.key) + '" alt="' + esc(def.ko) + '"></div>' +
      '<div class="ps-info"><b>' + esc(nameOf(ent)) + ' <em>Lv.' + ent.lvl + '</em></b><small>' + esc(def.ko) + (nameOf(ent) !== def.ko ? ' (원래 이름)' : '') + ' · ' + esc(def.role) + ' · 진화 ' + evo + '단계</small>' +
      '<span class="ps-aura" style="color:' + au.hex + '">' + au.ko + ' (Tier ' + au.tier + ')</span></div></div>' +
    '<div class="ps-stats" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' +
      '<div class="ps-stat atk" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">ATK</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + st.atk + '</b></div>' +
      '<div class="ps-stat hp" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">HP</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + st.hp + '</b></div>' +
      '<div class="ps-stat spd" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">SPD</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + fmtSpd(st.spd) + '</b></div>' +
    '</div>' +
    '<div class="ps-bars"><div class="ps-row"><span>경험치</span><div class="ps-bar xp"><i style="width:' + Math.min(100, Math.round(ent.xp / Math.max(1, need) * 100)) + '%"></i></div><b>' + ent.xp + '/' + need + '</b></div></div>' +
    '<div class="ps-rename"><label for="petNameInput">이름 변경</label><div><input id="petNameInput" type="text" maxlength="12" placeholder="' + esc(def.ko) + '" value="' + esc(nameOf(ent)) + '" autocomplete="off"><button type="button" id="petNameSave" class="cp-btn small">저장</button></div></div>' +
    (sig ? '<div class="ps-sig">필살기 · <b>' + esc(sig.name) + '</b>' + (sig.unlocked ? ' 해금!' : ' (진화 Lv.5 해금)') + '</div>' : '') +
    '<div class="ps-btns"><button type="button" class="cd-btn' + (isLeader ? ' on' : '') + '" id="psLeader">' + (isLeader ? '★ 대표 펫' : '☆ 대표 지정') + '</button>' +
      '<button type="button" class="cd-btn' + (inParty ? ' on' : '') + '" id="psParty">' + (inParty ? '🐾 동행 해제' : '🐾 동행 편성') + '</button>' +
      '<button type="button" class="cd-btn" id="psTreat"' + (g.treats <= 0 ? ' disabled' : '') + '>진화 사탕 · ' + g.treats + '</button>' +
      ((g.evoGold || 0) > 0 ? '<button type="button" class="cd-btn gold" id="psGoldTreat">황금 진화 사탕 · ' + g.evoGold + '</button>' : '') + '</div>' +
    '<div class="ps-list-head" style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:2px"><b style="font-size:13px;font-weight:900;color:#232B2E">동행 선택 · 보유 ' + list.length + '마리</b><span style="font-size:11px;color:#6E787C;font-weight:700">탭=선택 · [동행]=원터치 교체</span></div>' +
    '<div class="ps-list" style="display:flex;flex-direction:column;gap:5px">' + listHtml + '</div>';
};
$('#petStatusClose') && $('#petStatusClose').addEventListener('click', () => { sfxClick(); UI.closePetStatus(); });
$('#petStatusModal') && $('#petStatusModal').addEventListener('pointerdown', (e) => { if (e.target === $('#petStatusModal')) UI.closePetStatus(); });
$('#petStatusBody') && $('#petStatusBody').addEventListener('click', (e) => {
  const uid = UI.petStatusUid; const ent = D.petByUid(uid); if (!ent) return;
  const t = e.target;
  if (t.closest('#petNameSave')) {
    const inp = $('#petNameInput'); const r = D.renamePet(uid, inp ? inp.value : '');
    sfxClick(); UI.toast('이름이 「' + r.name + '」로 바뀌었어요!', 'good'); UI.renderPetStatus(); UI.refreshHud(); UI.updateLabelsAfterRename && 0;
  } else if (t.closest('#psLeader')) {
    const before = psLeaderCore(); D.setLeader(uid); sfxClick();
    const dd = psDeltaOf(before, psLeaderCore());
    UI._petStatusDelta = { text: dd.text, up: dd.sum > 0 };
    psAfterChange('「' + (D.petName(ent)) + '」 대표 펫 교체!' + (dd.text ? ' · ' + dd.text : ''));
  }
  else if (t.closest('#psParty')) {
    const before = psLeaderCore(); const was = D.game.party.includes(uid);
    const ok = D.toggleParty(uid);
    if (!ok && !D.game.party.includes(uid)) { UI.toast('동행은 최대 ' + (UI.PARTY_MAX || 3) + '마리까지예요. 아래 [교체]로 바로 바꿀 수 있어요.', 'warn'); return; }
    sfxClick();
    const sum2 = UI.partySummary ? UI.partySummary(D.game) : { count: D.game.party.length, max: 3 };
    const dd = psDeltaOf(before, psLeaderCore());
    UI._petStatusDelta = dd.text ? { text: dd.text, up: dd.sum > 0 } : null;
    psAfterChange('「' + D.petName(ent) + '」 ' + (was ? '동행 해제' : '동행 합류') + ' (' + sum2.count + '/' + sum2.max + '마리)' + (dd.text ? ' · ' + dd.text : ''));
  }
  else if (t.closest('#psTreat') || t.closest('#psGoldTreat')) {
    const golden = !!t.closest('#psGoldTreat'); const r = D.useTreat(uid, golden);
    if (r.ok) { sfxClick(); const ev = r.evo || {}; if (ev.lvTierUp || ev.moveUnlocked || ev.auraUp) { UI.evoFlash(); UI.toast('진화! 「' + D.petName(ent) + '」 Lv.' + r.lvl + (ev.moveUnlocked ? ' · 필살기 「' + ev.moveName + '」 해금!' : ''), 'good'); D.advanceStory('cafe'); try { Sfx().forgeSuccess && Sfx().forgeSuccess(); } catch (er) {} } else UI.toast('진화 사탕 냠냠! Lv.' + r.lvl, 'good'); }
    else UI.toast(r.reason === 'max' ? '이미 최고 레벨이에요!' : '진화 사탕이 부족해요.', 'warn');
    UI._petStatusDelta = null;
    psAfterChange('');
  }
  else if (t.closest('[data-ps-slot]') || t.closest('[data-ps-pick]')) {
    const el2 = t.closest('[data-ps-slot]') || t.closest('[data-ps-pick]');
    const u2 = +(el2.getAttribute(el2.hasAttribute('data-ps-slot') ? 'data-ps-slot' : 'data-ps-pick'));
    if (u2 && D.petByUid(u2)) { UI.petStatusUid = u2; UI._petStatusDelta = null; sfxClick(); UI.renderPetStatus(); }
  }
  else if (t.closest('[data-ps-quick]')) {
    const u2 = +t.closest('[data-ps-quick]').getAttribute('data-ps-quick'); const c = D.petByUid(u2); if (!c) return;
    const g2 = D.game; const was = g2.party.includes(u2); const before = psLeaderCore();
    if (was) {
      if (g2.party.length <= 1) { UI.toast('마지막 동행은 해제할 수 없어요.', 'warn'); return; }
      D.toggleParty(u2); sfxClick();
      const sum2 = UI.partySummary ? UI.partySummary(g2) : { count: g2.party.length, max: 3 };
      const dd = psDeltaOf(before, psLeaderCore());
      UI._petStatusDelta = dd.text ? { text: dd.text, up: dd.sum > 0 } : null;
      psAfterChange('「' + D.petName(c) + '」 동행 해제 (' + sum2.count + '/' + sum2.max + '마리)' + (dd.text ? ' · ' + dd.text : ''));
    } else {
      const sum0 = UI.partySummary ? UI.partySummary(g2) : { count: g2.party.length, max: 3 };
      let outEnt = null;
      if (sum0.full) { const outUid = g2.party[sum0.max - 1]; outEnt = D.petByUid(outUid); if (outUid) D.toggleParty(outUid); }
      const ok = D.toggleParty(u2);
      if (!ok) { UI.toast('동행 교체에 실패했어요.', 'warn'); UI.renderPetStatus(); return; }
      sfxClick();
      const sum2 = UI.partySummary ? UI.partySummary(g2) : { count: g2.party.length, max: 3 };
      const dd = psDeltaOf(before, psLeaderCore());
      UI._petStatusDelta = dd.text ? { text: dd.text, up: dd.sum > 0 } : null;
      if (outEnt) psAfterChange('동행 교체! 「' + D.petName(outEnt) + '」 나가고 「' + D.petName(c) + '」 합류 (' + sum2.count + '/' + sum2.max + '마리)' + (dd.text ? ' · ' + dd.text : ''));
      else psAfterChange('「' + D.petName(c) + '」 동행 합류 (' + sum2.count + '/' + sum2.max + '마리)');
    }
  }
});

/* ====================================================================== 8) 보물 뽑기 (1× / 5× · 스킵 · 희귀/전설 연출) */
const GACHA = UI._gacha = { results: [], revealed: 0, busy: false, skipped: false, timer: null };
function gachaRoll(){
  const g = D.game; const r = Math.random();
  if (r < 0.42) { const n = 40 + Math.floor(Math.random() * 50); g.coins += n; return { kind: 'coin', rarity: 'common', label: '코인 +' + n, amount: n }; }
  if (r < 0.58) { const n = 1 + Math.floor(Math.random() * 3); g.snacks += n; return { kind: 'snack', rarity: 'common', label: '간식 +' + n, amount: n }; }
  if (r < 0.72) { g.treats += 1; return { kind: 'treat', rarity: 'uncommon', label: '진화 사탕 +1', amount: 1 }; }
  if (r < 0.82) { const id = D.DISH_ORDER[(Math.random() * D.DISH_ORDER.length) | 0]; g.dishes[id] = (g.dishes[id] || 0) + 1; return { kind: 'dish', rarity: 'uncommon', label: D.DISHES[id].ko + ' +1', amount: 1 }; }
  if (r < 0.90) { g.evoGold = (g.evoGold || 0) + 1; return { kind: 'evoGold', rarity: 'rare', label: '황금 진화 사탕 +1', amount: 1 }; }
  const pool = D.PET_KEYS.filter(k => !D.hasPet(k));
  if (pool.length) {
    const weights = pool.map(k => ({ k, w: D.RARITY[D.PETS[k].rarity].rank <= 2 ? 6 : D.PETS[k].rarity === 'rare' ? 3 : D.PETS[k].rarity === 'legendary' ? 1.2 : 0.5 }));
    let tot = weights.reduce((n, x) => n + x.w, 0), pick = Math.random() * tot, chosen = weights[0].k; for (const x of weights) { pick -= x.w; if (pick <= 0) { chosen = x.k; break; } }
    const e = D.grantPet(chosen); const rk = D.PETS[chosen].rarity;
    return { kind: 'pet', rarity: rk === 'common' || rk === 'uncommon' ? 'rare' : rk, label: '새 친구 「' + D.PETS[chosen].ko + '」!', key: chosen, amount: 1 };
  }
  g.evoGold = (g.evoGold || 0) + 2; return { kind: 'evoGold', rarity: 'legendary', label: '황금 진화 사탕 +2', amount: 2 };
}
/* v76(#50199): 뽑기 카드 등급 한글 통일 — LEGEND/RARE/UNCOMMON/COMMON 영문 라벨 노출 0 */
function gachaRarKo(r){ return ({ legendary: '전설', epic: '영웅', rare: '희귀', uncommon: '고급', common: '일반' })[r] || '일반'; }
function gachaRender(){
  const g = D.game; const tk = g.arcade.tickets || 0; const sub = $('#gachaTickets'); if (sub) sub.textContent = '뽑기권 ' + tk;
  const b1 = $('#gacha1'), b5 = $('#gacha5'), sk = $('#gachaSkip');
  if (b1) { b1.textContent = '1× 뽑기'; b1.disabled = GACHA.busy || tk < 1; }
  if (b5) { b5.textContent = '5× 뽑기'; b5.disabled = GACHA.busy || tk < 5; }
  if (sk) { sk.disabled = !GACHA.busy || GACHA.skipped; sk.classList.toggle('ready', GACHA.busy && !GACHA.skipped); }
  const rv = $('#gachaReveal'); if (rv) {
    if (!GACHA.results.length) rv.innerHTML = '<div class="gacha-empty">보물 상자를 열어 뽑기권을 써 보세요!</div>';
    else rv.innerHTML = GACHA.results.map((r, i) => '<div class="gacha-card r-' + r.rarity + (i < GACHA.revealed ? ' on' : '') + '" data-gi="' + i + '"><i class="gc-rar">' + gachaRarKo(r.rarity) + '</i>' + (r.key ? '<img src="' + W.portrait(r.key) + '" alt="">' : '<span class="gc-ico">' + (r.kind === 'coin' ? '●' : r.kind === 'snack' ? '◆' : '★') + '</span>') + '<b>' + esc(r.label) + '</b></div>').join('') + '<div class="gacha-skip-hint">' + (GACHA.busy && !GACHA.skipped ? '스킵을 누르면 한 번에 공개!' : '') + '</div>';
  }
  const chest = $('#gachaChest'); if (chest) chest.classList.toggle('opening', GACHA.busy);
}
UI.openGacha = function(){
  /* v135: 보물 뽑기 단일 경로 = CPL.V96.openGacha(10×·보석·천장·확률표·치비 아이콘 무대) — 구 1×/5× 렌더 경로는 폴백으로만 남김 */
  /* v141: V96 은 IIFE 스코프라 window.V96 이 늘 undefined → CPL.V96(=D.V96) 로 통일 */
  const V = window.CPL && CPL.V96;
  if (V && typeof V.openGacha === 'function') {
    V.openGacha();
    nav.push('gacha', () => { try { V.skipGacha && V.skipGacha(); } catch (e) {} UI._rawCloseGacha(); });
    try { Sfx().open && Sfx().open(); } catch (e) {}
    return;
  }
  UI.renderMenu && 0; gachaRender();
  const m = $('#gachaModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  nav.push('gacha', () => UI._rawCloseGacha());
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
UI._rawCloseGacha = function(){ clearInterval(GACHA.timer); GACHA.busy = false; const m = $('#gachaModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
UI.closeGacha = function(silent){ if (!silent && nav.requestClose('gacha')) return; UI._rawCloseGacha(); };
UI.runGacha = function(n){
  const g = D.game; n = n === 5 ? 5 : 1;
  if (GACHA.busy) return { ok: false, reason: 'busy' };
  if ((g.arcade.tickets || 0) < n) { UI.toast('뽑기권이 부족해요! 펫도쿠 클리어로 모아 보세요.', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'tickets', tickets: g.arcade.tickets || 0 }; }
  g.arcade.tickets -= n; g.gacha = g.gacha || { pulls: 0, lastBest: '' }; g.gacha.pulls = (g.gacha.pulls || 0) + n;
  const res = []; for (let i = 0; i < n; i++) res.push(gachaRoll());
  const best = res.some(r => r.rarity === 'legendary') ? 'legendary' : res.some(r => r.rarity === 'rare') ? 'rare' : res.some(r => r.rarity === 'uncommon') ? 'uncommon' : 'common';
  if (best === 'legendary' || best === 'rare') g.gacha.lastBest = best;
  D.save(); UI.refreshHud();
  GACHA.results = res; GACHA.revealed = 0; GACHA.busy = true; GACHA.skipped = false;
  gachaRender();
  try { Sfx().casinoSpin && Sfx().casinoSpin(); } catch (e) {}
  clearInterval(GACHA.timer);
  GACHA.timer = setInterval(() => {
    if (!GACHA.busy) { clearInterval(GACHA.timer); return; }
    GACHA.revealed++;
    if (GACHA.revealed >= GACHA.results.length) {
      clearInterval(GACHA.timer); GACHA.busy = false;
      const top = GACHA.results.find(r => r.rarity === 'legendary') || GACHA.results.find(r => r.rarity === 'rare');
      try { if (GACHA.results.some(r => r.rarity === 'legendary')) Sfx().casinoWin && Sfx().casinoWin(3); else if (top) Sfx().jingleWin && Sfx().jingleWin(); else Sfx().gem && Sfx().gem(); } catch (e) {}
      gachaRender();
    } else { gachaRender(); try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} }
  }, GACHA.results.length > 1 ? 420 : 620);
  return { ok: true, n, results: res.map(r => ({ kind: r.kind, rarity: r.rarity, label: r.label })), tickets: g.arcade.tickets };
};
UI.skipGacha = function(){
  if (!GACHA.busy) return false;
  clearInterval(GACHA.timer); GACHA.skipped = true; GACHA.revealed = GACHA.results.length; GACHA.busy = false;
  try { if (GACHA.results.some(r => r.rarity === 'legendary')) Sfx().casinoWin && Sfx().casinoWin(3); else Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  gachaRender(); return true;
};
$('#gachaClose') && $('#gachaClose').addEventListener('click', () => { sfxClick(); UI.closeGacha(); });
$('#gachaModal') && $('#gachaModal').addEventListener('pointerdown', (e) => { if (e.target === $('#gachaModal')) UI.closeGacha(); });
$('#gacha1') && $('#gacha1').addEventListener('click', () => { sfxClick(); if (GACHA.busy) { UI.skipGacha(); return; } UI.runGacha(1); });
$('#gacha5') && $('#gacha5').addEventListener('click', () => { sfxClick(); if (GACHA.busy) { UI.skipGacha(); return; } UI.runGacha(5); });
$('#gachaSkip') && $('#gachaSkip').addEventListener('click', () => { sfxClick(); UI.skipGacha(); });

/* ====================================================================== 9) HUD 전체 메뉴 · 배치 편집 (좌/우 손 반전 · 기본 정렬 · 완료) · 드래그 */
$('#btnHudMenu') && $('#btnHudMenu').addEventListener('click', (e) => { e.stopPropagation(); sfxClick(); if (nav.isTop('hudMenu')) UI.closeHudMenu(); else UI.openHudMenu(); });
$('#hudMenuClose') && $('#hudMenuClose').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(); });
$('#hmMap') && $('#hmMap').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.arcade.openWorldMap(); });
$('#hmGacha') && $('#hmGacha').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.openGacha(); });
$('#hmMulti') && $('#hmMulti').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.arcade.openMP(); });
$('#hmHero') && $('#hmHero').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.openCreator({ mode: 'switch' }); });
$('#hmHudEdit') && $('#hmHudEdit').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.enterHudEdit(); });
$('#hmHudReset') && $('#hmHudReset').addEventListener('click', () => { sfxClick(); UI.resetHudLayout(); });

UI.applyHandSwap = function(){
  const sw = !!(D.game.hudPrefs && D.game.hudPrefs.handSwap);
  document.body.classList.toggle('hand-swap', sw);
  if (UI._joyRest) { try { UI._joyRest(); } catch (e) {} }
  const b = $('#hudEditSwap'); if (b) b.classList.toggle('on', sw);
  UI._hudRectsDirty = true;
};
UI.toggleHandSwap = function(){ D.game.hudPrefs = D.game.hudPrefs || {}; D.game.hudPrefs.handSwap = !D.game.hudPrefs.handSwap; D.save(); UI.applyHandSwap(); UI.toast(D.game.hudPrefs.handSwap ? '좌/우 손 반전! 조이스틱 ↔ 액션 버튼을 바꿨어요.' : '원래 손 배치로 돌아왔어요.', 'good'); };

const HUD_EDIT = UI.hudEdit = UI.hudEdit || { active: false, drag: null, press: null };
const _rawEnterEdit = UI.enterHudEdit, _rawExitEdit = UI.exitHudEdit;
UI.enterHudEdit = function(){
  if (HUD_EDIT.active) return;
  _rawEnterEdit(); UI._hudRectsDirty = true;
  try { UI.closePoke(); } catch (e) {}   // 배치 편집 중엔 말풍선이 컨트롤을 가리지 않도록 닫기
  const bar = $('#hudEditBar'); if (bar) bar.classList.add('on');
  nav.push('hudEdit', () => UI._rawExitEditFn());
  HUD_EDIT.sel = null; HUD_EDIT.press = null; HUD_EDIT.drag = null;
  UI.toast('배치 모드 · 버튼을 탭해 고르고 ↑↓←→ 로 옮기세요!', 'good');
  try { Sfx().uiOpen && Sfx().uiOpen(); } catch (e) {}
};
UI._rawExitEditFn = function(){ _rawExitEdit(); const bar = $('#hudEditBar'); if (bar) bar.classList.remove('on'); HUD_EDIT.sel = null; try { $$('.hud-drag').forEach(el => el.classList.remove('sel')); } catch (e) {} UI._hudRectsDirty = true; };
UI.exitHudEdit = function(){
  if (!HUD_EDIT.active) return;
  if (nav.requestClose('hudEdit')) return;
  UI._rawExitEditFn();
};
$('#hudEditSwap') && $('#hudEditSwap').addEventListener('click', () => { sfxClick(); UI.toggleHandSwap(); });
/* v9.9 (#42213): 탭 선택 + 결정적 넛지(12px) + 크기 ± */
UI.hudEditSelect = function(key){
  HUD_EDIT.sel = key;
  $$('.hud-drag').forEach(el => el.classList.toggle('sel', el.getAttribute('data-hud') === key));
  const t = $('#ebTxt'); if (t) t.textContent = key ? '선택됨 · ↑↓←→ 로 12px씩 이동' : '버튼을 탭해 선택하세요';
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(8); } catch (e) {}
};
UI.hudEditNudge = function(dx, dy){
  const key = HUD_EDIT.sel; if (!key) { UI.toast('먼저 옮길 버튼을 탭해 선택하세요.', 'warn'); return null; }
  const o2 = UI.ori(); const g = D.game; g.hudLayout[o2] = g.hudLayout[o2] || {};
  const o = g.hudLayout[o2][key] || { dx: 0, dy: 0 };
  o.dx = Math.max(-260, Math.min(260, (o.dx || 0) + (dx || 0))); o.dy = Math.max(-420, Math.min(420, (o.dy || 0) + (dy || 0)));
  g.hudLayout[o2][key] = o; D.save(); UI.applyHudLayout(); UI._hudRectsDirty = true; sfxClick();
  return o;
};
UI.hudEditScale = function(d){
  const key = HUD_EDIT.sel; if (!key) { UI.toast('먼저 크기를 바꿀 버튼을 탭해 선택하세요.', 'warn'); return null; }
  const g = D.game; g.hudPrefs = g.hudPrefs || {}; g.hudPrefs.hudScale = g.hudPrefs.hudScale || {};
  const s0 = g.hudPrefs.hudScale[key] || 1; const s1 = Math.max(0.75, Math.min(1.35, Math.round((s0 + d) * 100) / 100));
  g.hudPrefs.hudScale[key] = s1; D.save(); UI.applyHudLayout(); UI._hudRectsDirty = true; sfxClick();
  return s1;
};
UI.applyHudLayout = function(){
  const g = D.game; const lay = (g.hudLayout && g.hudLayout[UI.ori()]) || {}; const sc = (g.hudPrefs && g.hudPrefs.hudScale) || {};
  $$('.hud-drag').forEach(el => {
    const k = el.getAttribute('data-hud'); const o = lay[k] || { dx: 0, dy: 0 }; const s = sc[k] || 1;
    el.style.transformOrigin = 'center center';
    el.style.transform = ((o.dx || o.dy) || s !== 1) ? ('translate(' + (o.dx || 0) + 'px,' + (o.dy || 0) + 'px)' + (s !== 1 ? ' scale(' + s + ')' : '')) : '';
  });
};
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest && e.target.closest('#hudEditBar [data-eb]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const k = b.getAttribute('data-eb');
  if (k === 'up') UI.hudEditNudge(0, -12); else if (k === 'down') UI.hudEditNudge(0, 12);
  else if (k === 'left') UI.hudEditNudge(-12, 0); else if (k === 'right') UI.hudEditNudge(12, 0);
  else if (k === 'scale+') UI.hudEditScale(0.08); else if (k === 'scale-') UI.hudEditScale(-0.08);
}, true);

UI.initHudDrag = function(){
  const setDrag = (el, key, e, o) => {
    // v9.5 (#39749): 변형 전 기본 위치를 기억 → 화면 안(가장자리 6px)에만 머물도록 자유 드래그
    try { const t0 = el.style.transform; el.style.transform = ''; const r0 = el.getBoundingClientRect(); el.style.transform = t0; el._hudBase = { left: r0.left, top: r0.top, right: r0.right, bottom: r0.bottom }; } catch (er) {}
    HUD_EDIT.drag = { key, el, sx: e.clientX, sy: e.clientY, ox: o.dx || 0, oy: o.dy || 0, moved: false, pid: e.pointerId, nx: o.dx || 0, ny: o.dy || 0 };
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
    el.classList.add('dragging');
    try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(10); } catch (er) {} // 가벼운 햅틱 틱
  };
  /* v9.9 (#42199/#42213): 전투 버튼 길게 누르기 = 배치 편집 진입 트리거 완전 제거!
     배치 편집은 오직 설정(더보기 → 전체 메뉴) → '버튼 배치 편집' 버튼으로만 연다.
     편집 중에는 자유 드래그 대신 '탭 → 선택 → ↑↓←→ 12px 넛지 / 크기 ±' 로만 옮긴다. */
  $$('.hud-drag').forEach(el => {
    const key = el.getAttribute('data-hud');
    el.addEventListener('pointerdown', (e) => {
      if (!HUD_EDIT.active) return;
      if (e.target.closest('#hudEditBar')) return;
      e.preventDefault(); e.stopPropagation();
      UI.hudEditSelect && UI.hudEditSelect(key);
    }, true);
  });
  window.addEventListener('pointermove', (ev) => {
    const dg = HUD_EDIT.drag; if (!dg || ev.pointerId !== dg.pid) return;
    let dx = dg.ox + (ev.clientX - dg.sx), dy = dg.oy + (ev.clientY - dg.sy);
    // v9.5 (#39749): 뷰포트 안이면 어디든 자유 — 버튼 자체가 화면 밖으로 나가지 않게만 제한
    const hb = dg.el._hudBase;
    if (hb) { const Wd = window.innerWidth, Hd = window.innerHeight; dx = Math.max(6 - hb.left, Math.min(Wd - 6 - hb.right, dx)); dy = Math.max(6 - hb.top, Math.min(Hd - 6 - hb.bottom, dy)); }
    // 스냅: 원위치 14px 이내면 0으로, 그 외 4px 그리드
    if (Math.abs(dx) < 14 && Math.abs(dg.ox) < 2) dx = 0; else dx = Math.round(dx / 4) * 4;
    if (Math.abs(dy) < 14 && Math.abs(dg.oy) < 2) dy = 0; else dy = Math.round(dy / 4) * 4;
    dg.nx = dx; dg.ny = dy; dg.moved = true;
    dg.el.style.transform = 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)';
    const g1 = $('#hudSnapGuides'); if (g1) g1.classList.toggle('snapped', dx === 0 || dy === 0);
    ev.preventDefault();
  });
  const endDrag = (ev) => {
    const dg = HUD_EDIT.drag; if (!dg || (ev && ev.pointerId != null && ev.pointerId !== dg.pid)) return;
    dg.el.classList.remove('dragging'); UI.saveHudLayout(dg.key, dg.nx || 0, dg.ny || 0); HUD_EDIT.drag = null;
    const g1 = $('#hudSnapGuides'); if (g1) g1.classList.remove('snapped');
    UI._hudRectsDirty = true; try { Sfx().uiDrop && Sfx().uiDrop(); } catch (e) {}
  };
  window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag); window.addEventListener('blur', () => endDrag(null));
  window.addEventListener('lostpointercapture', endDrag);
  document.addEventListener('click', (e) => { if (HUD_EDIT.active && !(e.target && e.target.closest && e.target.closest('#hudEditBar'))) { e.stopPropagation(); e.preventDefault(); } }, true);
  // (확장 훅) 이전 initHudDrag 가 이미 붙인 리스너들은 반복 등록해도 안전 (HUD_EDIT.drag 가드)
};
$('#hudEditReset') && $('#hudEditReset').addEventListener('click', () => { sfxClick(); UI.resetHudLayout(); UI._hudRectsDirty = true; });
$('#hudEditDone') && $('#hudEditDone').addEventListener('click', () => { sfxClick(); UI.exitHudEdit(); });

/* ====================================================================== 10) HUD 라벨 ↔ HUD 겹침 시 자동 숨김 (z-index 5 · 포인터 통과) */
let _hudRectsCache = null, _hudRectsAt = 0;
UI._hudRectsDirty = true;
UI._hudRects = function(){
  const now = performance.now();
  if (!UI._hudRectsDirty && _hudRectsCache && now - _hudRectsAt < 350) return _hudRectsCache;
  const out = []; const add = (sel, pad) => { const el = $(sel); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return; const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return; const p = pad || 0; out.push({ x: b.left - p, y: b.top - p, r: b.right + p, b: b.bottom + p }); };
  add('#hudTL', 6); add('#hudTR', 6); add('#hudMenu.open', 4); add('#heroHud', 4);
  add('#joyBase', 6); add('#actionCluster', 6);
  $$('#actionCluster .v9-act').forEach(el => { const b = el.getBoundingClientRect(); if (b.width > 2 && b.height > 2) out.push({ x: b.left - 4, y: b.top - 4, r: b.right + 4, b: b.bottom + 4 }); });
  add('#hudEditBar', 4); add('#poke.on', 4); add('#cafePetCard.on', 4);
  _hudRectsCache = out; _hudRectsAt = now; UI._hudRectsDirty = false; return out;
};
const _rawUpdateLabels = UI.updateLabels;
let _labelAuditT = 0;
UI.updateLabels = function(){
  _rawUpdateLabels();
  const now = performance.now(); if (now - _labelAuditT < 90) return; _labelAuditT = now;
  const rects = UI._hudRects(); const Wd = window.innerWidth, Hd = window.innerHeight;
  const layer = $('#poiLayer'); if (!layer) return;
  const els = layer.children;
  for (let i = 0; i < els.length; i++) {
    const el = els[i]; if (!el) continue;
    if (el.style.opacity === '0') continue;
    let hide = false;
    const m = /translate\(([\d.\-]+)px, ?([\d.\-]+)px\)/.exec(el.style.transform || '');
    let cx = null, cy = null;
    if (m) { cx = +m[1]; cy = +m[2]; } else { const b = el.getBoundingClientRect(); if (b.width < 2) continue; cx = b.left + b.width / 2; cy = b.top + b.height / 2; }
    const bw = el.offsetWidth || 80, bh = el.offsetHeight || 22; const x1 = cx - bw / 2, x2 = cx + bw / 2, y1 = cy - bh / 2, y2 = cy + bh / 2;
    if (y1 < 54 || x1 < 4 || x2 > Wd - 4) hide = true; // 상단/좌우 안전 여백
    if (!hide) for (let k = 0; k < rects.length; k++) { const r = rects[k]; if (!(x2 < r.x || x1 > r.r || y2 < r.y || y1 > r.b)) { hide = true; break; } }
    if (hide) { el.style.opacity = '0'; el.classList.add('hud-hidden'); } else el.classList.remove('hud-hidden');
  }
};

/* ====================================================================== 11) 아레나: 수동 공격/기술 게이지 UI · 기권 확인 · 승리/패배 VFX */
const AUI = UI.arcade;
const _origRenderArenaBattle = UI.renderArenaBattle;
UI.renderArenaBattle = function(full){
  _origRenderArenaBattle.apply(this, arguments);
  UI.updateArenaSkillUI();
};
UI.updateArenaSkillUI = function(){
  const Ar = W.arena; if (!Ar) return;
  const g = clamp(Ar.skillGauge || 0, 0, 1); const btn = $('#arenaSkill'); const fill = $('#arenaSkillFill'); const pct = $('#arenaSkillPct');
  if (fill) { const w = Math.round(g * 100) + '%'; if (fill.style.width !== w) fill.style.width = w; }
  if (pct) { const t = Math.round(g * 100) + '%'; if (pct.textContent !== t) pct.textContent = t; }
  if (btn) {
    const ready = g >= 0.999 && Ar.state === 'fight';
    if (btn.classList.contains('ready') !== ready) btn.classList.toggle('ready', ready);
    btn.disabled = !ready;
    btn.setAttribute('data-gauge', Math.round(g * 100));
    btn.style.setProperty('--gds-cd', Math.round((1 - g) * 100) + '%'); /* v122(#59909): 링 대신 아이콘 위 반투명 부채꼴 */
  }
  const atk = $('#arenaAttack'); if (atk) atk.disabled = !(Ar.state === 'fight' && Ar.playerFighter && !Ar.playerFighter.ko);
  const rfill = $('#arenaRushFill'); if (rfill) { const rf = Ar.rushCd > 0 ? clamp(1 - Ar.rushCd / 3.2, 0, 1) : 1; const w = Math.round(rf * 100) + '%'; if (rfill.style.width !== w) rfill.style.width = w; }
  const rb = $('#arenaRush'); if (rb) rb.classList.toggle('ready', Ar.rushCd <= 0 && Ar.state === 'fight');
  /* v116(감사 1 #3): 회피 버튼도 쿨다운 중 비활성 + 남은 초 표시 */
  const dash = $('#arenaDash');
  if (dash) {
    const dReady = Ar.state === 'fight' && !(Ar.dashCd > 0) && !!(Ar.playerFighter && !Ar.playerFighter.ko);
    if (dash.classList.contains('ready') !== dReady) dash.classList.toggle('ready', dReady);
    dash.disabled = !dReady;
  }
  const dashCdEl = $('#arenaDashCd');
  if (dashCdEl) {
    const dtxt = (Ar.dashCd > 0) ? ((Math.ceil(Ar.dashCd * 10) / 10).toFixed(1) + 's') : '준비!';
    if (dashCdEl.textContent !== dtxt) dashCdEl.textContent = dtxt;
  }
};
UI.arenaWinFx = function(res){
  const fx = $('#arenaVictoryFx'); if (!fx) return;
  const cf = $('#avfConfetti'); if (cf) { cf.innerHTML = ''; for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.left = (Math.random() * 100) + '%'; s.style.background = ['#ffd45e', '#ff8ad0', '#8fd3ff', '#8ce690', '#ffe033', '#ff5e4d'][i % 6]; s.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's'; s.style.setProperty('--dx', (Math.random() * 180 - 90).toFixed(0) + 'px'); cf.appendChild(s); } }
  fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on');
  setTimeout(() => fx.classList.remove('on'), 3200);
  try { Sfx().victory && Sfx().victory(); Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  haptic([18, 40, 30]);
};
UI.arenaDefeatFx = function(res){
  const fx = $('#arenaDefeatFx'); if (!fx) return;
  fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on');
  setTimeout(() => fx.classList.remove('on'), 2400);
  try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  haptic(40);
};

UI.exitArena = function(){ if (D.app && D.app.exitArena) return D.app.exitArena(); if (W.arenaClear) return W.arenaClear(); };

/* 기권 확인 */
UI.requestArenaExit = function(){
  const st = W.arena && W.arena.state;
  if ((st === 'fight' || st === 'vs') && D.app.mode === 'arena') {
    const p = $('#arenaForfeit'); if (p) { p.classList.add('open'); p.setAttribute('aria-hidden', 'false'); }
    nav.push('arenaForfeit', () => UI._rawCloseForfeit());
    try { Sfx().open && Sfx().open(); } catch (e) {}
    return 'confirm';
  }
  if (UI.exitArena) UI.exitArena(); else if (D.app && D.app.exitArena) D.app.exitArena(); else if (W.arenaClear) W.arenaClear();
  return 'exit';
};
UI._rawCloseForfeit = function(){ const p = $('#arenaForfeit'); if (p) { p.classList.remove('open'); p.setAttribute('aria-hidden', 'true'); } };
UI.closeForfeit = function(silent){ if (!silent && nav.requestClose('arenaForfeit')) return; UI._rawCloseForfeit(); };
UI.forfeitArena = function(){
  // 확인 모달 닫고 기권 처리
  UI._rawCloseForfeit(); nav.drop('arenaForfeit');
  nav.safeBack();
  const r = W.arenaForfeit ? W.arenaForfeit() : { ok: false };
  if (!r || !r.ok) { UI.exitArena && D.app.exitArena && D.app.exitArena(); return r; }
  UI.arenaDefeatFx(r.result);
  UI.refreshHud();
  setTimeout(() => { try { nav.drop('arenaBattle'); if (UI.exitArena) UI.exitArena(); else if (D.app && D.app.exitArena) D.app.exitArena(); } catch (e) {} }, 1150);
  return r;
};
$('#forfeitStay') && $('#forfeitStay').addEventListener('click', () => { sfxClick(); UI.closeForfeit(); });
$('#forfeitQuit') && $('#forfeitQuit').addEventListener('click', () => { sfxClick(); UI.forfeitArena(); });
$('#arenaForfeit') && $('#arenaForfeit').addEventListener('pointerdown', (e) => { if (e.target === $('#arenaForfeit')) UI.closeForfeit(); });

// 아레나 버튼: 공격! · 기술!
const _arenaHaptic = (ms) => haptic(ms);
function arenaBtnTap(el, fn){ if (!el) return; el.addEventListener('click', (e) => { e.preventDefault(); try { Sfx().unlock && Sfx().unlock(); } catch (er) {} fn(el, e); }); }
arenaBtnTap($('#arenaAttack'), () => { const r = W.arenaAttack && W.arenaAttack(); if (r && r.ok) { try { Sfx().uiClick && Sfx().uiClick(); } catch (e) {} _arenaHaptic(r.hit ? 16 : 6); } UI.updateArenaSkillUI(); });
arenaBtnTap($('#arenaSkill'), () => { const r = W.arenaSkill && W.arenaSkill(); if (r && r.ok) { UI.toast('★ ' + r.name + '!', 'good'); _arenaHaptic(30); } else if (r && r.reason === 'gauge') { UI.toast('기술 게이지 ' + Math.round((r.gauge || 0) * 100) + '% — 공격으로 채우세요!', 'warn'); } UI.updateArenaSkillUI(); });
// 기존 회피/간식/교체/응원 돌진 버튼에도 햅틱
['#arenaDash', '#arenaHeal', '#arenaSwap', '#arenaRush'].forEach(s => { const el = $(s); if (el) el.addEventListener('click', () => _arenaHaptic(12)); });
// 아레나 카메라 터치 (canvas 위에서만 · 버튼/조이스틱과 별개 pointerId)
(function initArenaCamTouch(){
  const cv = W.canvas; if (!cv) return;
  const ptrs = new Map(); let pinch0 = 0;
  cv.addEventListener('pointerdown', (e) => {
    if (D.app.mode !== 'arena') return;
    if (e.target && e.target.closest && e.target.closest('button')) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const a = Array.from(ptrs.values()); pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', (e) => {
    if (D.app.mode !== 'arena') return;
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2) { const a = Array.from(ptrs.values()); const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch0 > 10 && d > 10) { W.arenaZoom && W.arenaZoom(pinch0 / d); pinch0 = d; } }
    else if (Math.abs(dx) + Math.abs(dy) > 0.5) { W.arenaOrbitCam && W.arenaOrbitCam(dx, dy); }
    e.preventDefault();
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { if (D.app.mode !== 'arena') return; e.preventDefault(); W.arenaZoom && W.arenaZoom(1 + Math.sign(e.deltaY) * 0.08); }, { passive: false });
})();

/* ====================================================================== 12) 5클래스 캐릭터 선택 화면 (3D 회전 미리보기 · 스킨/의상 색) */
let creatorPreview = null, creatorPreviewKey = null, creatorCls = 'knight', creatorTint = 0, creatorOpts = null, creatorBaseName = null;
let creatorNameResult = null;
function creatorCheckName(raw){
  const input=String(raw??'').trim(), name=D.cleanPlayerName(input,true);
  if(!name||name!==input)return {ok:false,name,scope:'invalid',message:'1~10자 이름을 입력하세요. 사용할 수 없는 문자는 제외해 주세요.'};
  const key=n=>String(n??'').trim().normalize('NFKC').toLowerCase();
  const mp = W.multiplayer;
  const connections = ['hosting','joined'].includes(mp?.status)
    ? (mp.conns || []).filter(c => c.open) : [];
  const names = connections.map(c => mp.peers?.[c.peer]?.name).filter(Boolean);
  if (names.some(other => key(other) === key(name))) {
    /* v131: 공용 방(WSS 포함)에 같은 이름의 친구가 있어도 생성을 막지 않는다 — 큐비 → 큐비2 · 큐비3 … 자동 구분 */
    const alt = (D.ensureUniqueName ? D.ensureUniqueName(name, names) : name) || name;
    const uniq = key(alt) === key(name) ? (name + '2') : alt;
    return {ok:true,name:uniq,requested:name,auto:true,scope:'duplicate',message:'「' + name + '」 이름의 친구가 있어 「' + uniq + '」(으)로 자동 구분할게요.'};
  }
  if (!names.length) {
    return {ok:true,name,scope:'offline',message:'이름 형식만 확인했어요. 전체 이용자와 비교하지 않아요.'};
  }
  return {ok:true,name,scope:'room',message:`연결된 친구 ${names.length}명과 이름이 달라요. 전체 이용자와 비교하지 않아요.`};
}
function creatorShowNameCheck(result){
  creatorNameResult=result;
  const invalid = result?.scope === 'invalid';
  $('#crNameInput')?.setAttribute('aria-invalid', String(invalid));
  const nameBox = $('#creatorScr .cr-name'); if (nameBox) nameBox.classList.toggle('invalid', invalid);
  const status=$('#crNameStatus');if(status){status.textContent=result?.message||'';status.dataset.state=result?.scope||'';}
}
/* v131: 자동 구분된 이름이 결과에 있으면 입력칸에도 반영 — 이후 crStart 가 바뀐 이름으로 저장한다 */
function creatorApplyAutoName(result){
  try {
    if (!result || !result.auto || !result.name) return;
    const ni = $('#crNameInput'); if (ni && ni.value.trim() !== result.name) { ni.value = result.name; ni._touched = true; }
  } catch (e) {}
}
/* v54(#49992): 모험가 선택 스크롤 — 섹션(.cr-classes/#crMore/.cr-colors/.cr-name) 시작선에 맞춰 올려
   스탯 라벨 같은 글자 줄이 시트 상단 경계에 반쯤 잘리지 않게 한다 */
function creatorReveal(el){
  try {
    const panel = $('#creatorScr .cr-options'); if (!panel || !el) return;
    const pr = panel.getBoundingClientRect(), er = el.getBoundingClientRect();
    const pad = 14;
    if (er.top >= pr.top + pad - 1 && er.bottom <= pr.bottom - 4) return;
    const sec = el.closest('.cr-classes, #crMore, .cr-colors, .cr-name') || el;
    const sr = sec.getBoundingClientRect();
    let target = panel.scrollTop + (sr.top - pr.top) - pad;
    if (sr.height > panel.clientHeight - pad - 8) target = panel.scrollTop + (er.top - pr.top) - pad;
    target = Math.max(0, Math.min(panel.scrollHeight - panel.clientHeight, Math.round(target)));
    panel.scrollTop = target;
  } catch (e) {}
}
/* v54(#50028): 모험가 선택 화면 전용 토스트 — #hud 는 타이틀/선택 중 hidden 이라 별도 표시 */
let _crToastEl = null, _crToastT = null;
function creatorToast(msg){
  try {
    const host = $('#creatorScr'); if (!host) return;
    if (!_crToastEl || !host.contains(_crToastEl)) { _crToastEl = document.createElement('div'); _crToastEl.id = 'crToast'; _crToastEl.className = 'cr-toast'; _crToastEl.setAttribute('role', 'alert'); host.appendChild(_crToastEl); }
    _crToastEl.textContent = msg; _crToastEl.classList.remove('on'); void _crToastEl.offsetWidth; _crToastEl.classList.add('on');
    clearTimeout(_crToastT); _crToastT = setTimeout(() => { try { _crToastEl.classList.remove('on'); } catch (e) {} }, 2400);
  } catch (e) {}
}
/* v54(#50028): 이름이 비었거나 금칙어일 때 — 입력창 흔들림 + 붉은 링 + 토스트 */
function creatorNameFailFx(result){
  try {
    const box = $('#creatorScr .cr-name'), input = $('#crNameInput');
    if (box) { box.classList.add('invalid'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    try { input?.focus({ preventScroll: true }); } catch (e) { input?.focus(); }
    try { window.GameAudio && window.GameAudio.err && window.GameAudio.err(); } catch (e) {}
    const msg = (result && result.message) || '이름을 다시 확인해 주세요.';
    creatorToast(msg);
    try { UI.toast && UI.toast(msg, 'warn'); } catch (e) {}
    try { setTimeout(() => { box && box.classList.remove('shake'); }, 520); } catch (e) {}
    creatorReveal($('#crNameStatus') || box);
  } catch (e) {}
}
function creatorRunNameCheck(){
  const result = creatorCheckName($('#crNameInput')?.value);
  creatorShowNameCheck(result);
  creatorApplyAutoName(result);
  if (result?.auto) creatorReveal($('#crNameStatus'));
  else if (!result.ok) creatorNameFailFx(result); else creatorReveal($('#crNameStatus'));
  return result;
}
const CREATOR_GUARD_MS = 450; let creatorOpenedAt = 0; UI._creatorOpenedAt = 0;
const creatorGuard = () => performance.now() - UI._creatorOpenedAt < CREATOR_GUARD_MS;
// v85: 캐릭터 선택 무기 아이콘 — 단색 선 SVG 제거, 12클래스 3D WebP 무기(D.COMBAT_ART.attack)로 통일
const crWeaponIcon=c=>{const _wa=(D.equipIconSrc?D.equipIconSrc(c.cls+'_w0'):((D.COMBAT_ART&&D.COMBAT_ART[c.cls]&&D.COMBAT_ART[c.cls].attack)?(D.COMBAT_ART[c.cls].attack+'?v=174'):''));return _wa?'<img class="cr-wpn-3d" src="'+_wa+'" alt="" draggable="false">':(UI.icon?UI.icon(c.icon||'sword'):'');};
/* v54(#49984): 12클래스 전부 3D 컬러 메달리온 아트 (기존 스타터 3 + 신규 9) — 단색 선 SVG 금지 */
const CR_CLASS_ART = Object.assign({}, D.STARTER_PORTRAITS || {}, {
  barbarian:'assets/artpack/survival-aqua/typhoon_axes.webp',
  rogue:'assets/artpack/survival-aqua/dagger.webp',
  paladin:'assets/artpack/survival-aqua/celestial_sword.webp',
  ninja:'assets/artpack/survival-aqua/thousand_daggers.webp',
  witch:'assets/artpack/survival-aqua/hellfire_meteor.webp',
  blackknight:'assets/artpack/survival-aqua/sword.webp',
  vampire:'assets/artpack/survival-aqua/gauntlet.webp',
  druid:'assets/artpack/survival-aqua/starlight_bow.webp',
  cleric:'assets/artpack/survival-aqua/sanctuary_barrier.webp'
});
/* v54(#49984): 첫 생성(New Game)부터 12클래스 전부 선택 가능 — 변경권 규칙은 기존 그대로 */
function creatorChoices(){const all=(D.HERO_ORDER&&D.HERO_ORDER.length?D.HERO_ORDER:[...D.STARTER_CLASSES]).filter(k=>D.HERO_CLASSES[k]);return all.length?all:[...D.STARTER_CLASSES];}
UI.creatorState = function(){ return { open: !!($('#creatorScr') && $('#creatorScr').classList.contains('open')), cls: creatorCls, tint: creatorTint, name: ($('#crNameInput') || {}).value || '', openedAgo: UI._creatorOpenedAt ? Math.round(performance.now() - UI._creatorOpenedAt) : -1, mode: creatorOpts ? creatorOpts.mode : null, nickname:creatorNameResult, hasPreview: !!creatorPreview, cards: $$('#crClasses .cr-card').map(e => ({ cls: e.getAttribute('data-cr-cls'), on: e.classList.contains('on'), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) })), colors: $$('#crColors .cr-color').length, startText: ($('#crStart') || {}).textContent || '' }; };
// Read-only draft. Commit remains the only point that changes saves or consumes tickets.
function creatorDraft(){
  const g = D.game, h = g.hero || {}, tk = g.shop || {};
  const ni = $('#crNameInput'), oldName = creatorBaseName || D.playerName();
  const nextName = D.cleanPlayerName(ni ? ni.value : oldName, false);
  const isNew = !g.creatorDone;
  const clsChanged = creatorCls !== (h.cls || 'knight') || creatorTint !== (h.tint | 0);
  const nameChanged = nextName !== oldName;
  const missing = !isNew && (clsChanged && !(tk.clsChange > 0) ? 'cls' : nameChanged && !(tk.nameChange > 0) ? 'name' : '');
  return { isNew, clsChanged, nameChanged, nextName, tk, missing };
}
function creatorPreviewRender(){
  const status = $('#crPreviewStatus');
  const model = W.ASSETS?.heroes?.[creatorCls];
  const key = creatorCls + ':' + creatorTint;
  let message = '';
  if (!creatorPreview || !creatorPreview.available?.()) message = '3D 미리보기를 사용할 수 없어요. 직업 설정은 계속할 수 있어요.';
  else if (!model) message = '선택한 직업 모델을 불러오는 중입니다.';
  else if (key !== creatorPreviewKey) {
    try {
      creatorPreview.resize();
      creatorPreview.setChar(creatorCls, creatorTint);
      creatorPreviewKey = creatorPreview.hero() ? key : null;
    } catch (e) { creatorPreviewKey = null; }
  }
  if (!message && creatorPreviewKey !== key) message = '모델 미리보기를 표시하지 못했어요.';
  if (status) { status.hidden = !message; status.textContent = message; }
  const canvas=$('#creatorCanvas'); if(canvas)canvas.style.visibility=message?'hidden':'visible';
  const hero = !message && creatorPreview?.hero();
  for (const id of ['crAttack']) { const el = $('#'+id); if (el) el.disabled = !hero || (id === 'crAttack' && !hero.acts?.Attack); }
}
function creatorRender(){
  if (!creatorOpts) return;
  const c = D.HERO_CLASSES[creatorCls] || D.HERO_CLASSES.knight;
  const set = (id, value) => { const el = $('#'+id); if (el && el.textContent !== String(value)) el.textContent = value; };
  set('crClsName',c.ko); set('crClsRole',c.role); set('crClassDesc',c.desc); set('crAttack',(['mage','witch','druid','cleric'].includes(creatorCls))?'마법 시전':creatorCls==='ranger'?'석궁 발사':'검 휘두르기');
  set('crWeaponBadge','시작 장비 · '+c.weapon); set('crSkillBadge',c.skill); set('crSkillDesc',c.skillDesc);
  set('crStatAtk',c.atk); set('crStatCd',c.cd+'초'); set('crStatRange',c.range+'m');
  set('crTintName',D.HERO_TINTS[creatorTint].ko);
  const ico = $('#crClsIco'); if (ico && ico.dataset.cls !== creatorCls) { ico.innerHTML = CR_CLASS_ART[creatorCls] ? '<img src="' + CR_CLASS_ART[creatorCls] + '" alt="" draggable="false">' : crWeaponIcon(c); ico.dataset.cls=creatorCls; }
  const cls = $('#crClasses');
  const choices=creatorChoices(); if (cls && cls.dataset.roster !== choices.join(',')) { cls.dataset.roster=choices.join(','); cls.innerHTML = choices.map(k => { const d = D.HERO_CLASSES[k]; const art = CR_CLASS_ART[k] || D.STARTER_PORTRAITS?.[k]; return '<button type="button" class="cr-card" data-cr-cls="' + k + '" style="--hc:' + d.color + '">' + '<span class="cr-medallion">' + (art ? '<img class="cr-portrait" src="'+art+'" alt="" draggable="false">' : '<i class="cr-card-ico" aria-hidden="true">' + crWeaponIcon(d) + '</i>') + '</span><b>' + d.ko + '</b><small>' + d.role.split(' · ')[0] + '</small></button>'; }).join(''); }
  const cols = $('#crColors');
  if (cols && cols.children.length !== D.HERO_TINTS.length) cols.innerHTML = D.HERO_TINTS.map((t, i) => '<button type="button" class="cr-color" data-cr-tint="' + i + '" aria-label="' + t.ko + '" title="'+t.ko+'"' + (t.hex == null ? '' : ' style="background:#' + t.hex.toString(16).padStart(6, '0') + '"') + '><span>' + (t.hex == null ? '기본' : '') + '</span></button>').join('');
  for (const button of $$('#crClasses .cr-card, #crColors .cr-color')) {
    const active = button.hasAttribute('data-cr-cls') ? button.dataset.crCls === creatorCls : Number(button.dataset.crTint) === creatorTint;
    button.classList.toggle('on',active); button.setAttribute('aria-pressed',String(active));
  }
  const ni = $('#crNameInput'); if (ni && !ni._touched) ni.value = D.playerName();
  const d = creatorDraft();
  set('crTitle',d.isNew?'모험가 선택':'모험가 설정');
  const hint = $('#crNameHint');
  if (hint) { set('crNameHint',d.isNew?'':d.nameChanged?'닉네임 변경권 1장 사용':'이름 그대로'); hint.className='cr-name-hint'+(d.isNew||d.nameChanged&&d.tk.nameChange>0?' free':d.nameChanged?' need-ticket':''); }
  const tb = $('#crTickets');
  if (tb) {
    const label = (name, amount, changed) => '<span class="'+(changed?(amount>0?'ok':'miss'):'')+'">'+name+' '+(Number(amount)||0)+'장'+(changed?' · 1장 사용':' · 유지')+'</span>';
    const html = d.isNew?'':label('클래스 변경권',d.tk.clsChange,d.clsChanged)+label('닉네임 변경권',d.tk.nameChange,d.nameChanged);
    if (tb.innerHTML !== html) tb.innerHTML=html;
  }
  set('crStart',d.isNew?'모험 시작':d.missing?'상점에서 변경권 구매':d.clsChanged||d.nameChanged?'변경 확정':'변경 없이 닫기');
  const closeB = $('#crClose'); if(closeB)closeB.setAttribute('aria-label',d.isNew?'시작 화면으로':'닫기');
  creatorPreviewRender();
}
UI.refreshCreatorRender = creatorRender;
$('#crAttack')?.addEventListener('click',()=>{creatorPreview?.demoAttack();});
$('#crClasses') && $('#crClasses').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cr-cls]'); if (!b) return; sfxClick(); const id=b.getAttribute('data-cr-cls'); if(creatorChoices().includes(id))creatorCls=id; creatorRender();
});
$('#crColors') && $('#crColors').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cr-tint]'); if (!b) return; sfxClick(); const idx=Number(b.getAttribute('data-cr-tint')); if(D.HERO_TINTS[idx])creatorTint=idx; creatorRender();
});
$('#crRandomColor')?.addEventListener('click',()=>{if(!creatorOpts)return;sfxClick();const pool=D.HERO_TINTS.map((_,i)=>i).filter(i=>i!==0&&i!==creatorTint);if(pool.length)creatorTint=pool[Math.floor(Math.random()*pool.length)];creatorRender();});
function creatorRawClose(){
  if (creatorGuard()) return null;   // v9.3: 여는 순간의 고스트 클릭/탭으로 바로 닫히지 않게 450ms 가드
  const m = $('#creatorScr'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); m.inert=true; }
  document.body.classList.remove('creator-open');
  if (D.Front) D.Front.modal(false);
  if (creatorPreview) { try { creatorPreview.dispose(); } catch (e) {} creatorPreview = null; }
  creatorPreviewKey=null;
  const o = creatorOpts; creatorOpts = null; return o;
}
/* v9.9 (#41784): 캐릭터 선택 스테이지 360° 드래그 회전 (포인터 캡처 + 관성 + 자동 회전 복귀) */
(function initCreatorDrag(){
  const cv = document.getElementById('creatorCanvas'); const stage = cv && cv.parentElement; if (!stage) return;
  let dragId = null, lastX = 0, lastT = 0, vel = 0;
  const prev = (e) => e && e.preventDefault && e.preventDefault();
  stage.addEventListener('pointerdown', (e) => { if (e.target && e.target.closest && e.target.closest('button')) return; if (!creatorPreview) return; dragId = e.pointerId; lastX = e.clientX; lastT = performance.now(); vel = 0; try { stage.setPointerCapture(e.pointerId); } catch (er) {} prev(e); });
  stage.addEventListener('pointermove', (e) => { if (dragId !== e.pointerId || !creatorPreview) return; const now = performance.now(); const dx = e.clientX - lastX; lastX = e.clientX; const dt = Math.max(8, now - lastT); lastT = now; const d = dx * 0.013; creatorPreview.dragBy(d); vel = d / (dt / 1000); prev(e); });
  const end = (e) => { if (dragId !== e.pointerId) return; dragId = null; if (creatorPreview && creatorPreview.release) creatorPreview.release(Math.max(-12, Math.min(12, vel))); };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); stage.addEventListener('pointerleave', end);
})();
UI.creatorPreview = function(){ return creatorPreview; };
UI.creatorPreviewInfo = function(){ try { return creatorPreview && creatorPreview.info ? creatorPreview.info() : null; } catch (e) { return null; } };
UI.creatorPreviewPose = function(a){ try { return creatorPreview && creatorPreview.pose ? creatorPreview.pose(a) : null; } catch (e) { return null; } };
UI.creatorPreviewFlush = function(n){ try { return creatorPreview && creatorPreview.flush ? creatorPreview.flush(n) : null; } catch (e) { return null; } };
UI.creatorPreviewSpin = function(){ try { return creatorPreview && creatorPreview.spin ? creatorPreview.spin() : null; } catch (e) { return null; } };
UI.openCreator = function(opts){
  creatorOpts = Object.assign({ mode: 'new' }, opts || {});
  creatorShowNameCheck(null);
  const h = D.game.hero || {}; creatorCls = creatorChoices().includes(h.cls) ? h.cls : 'knight'; creatorTint = D.HERO_TINTS[h.tint] ? h.tint | 0 : 0;
  const m = $('#creatorScr'); if (!m) return;
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); m.inert=false; document.body.classList.add('creator-open');
  const more=$('#crMore');if(more)more.open=true;
  if (D.Front) D.Front.modal(true);
  creatorBaseName = D.playerName ? D.playerName() : (D.DEFAULT_PLAYER_NAME || '큐비');
  const _ni0 = $('#crNameInput'); if (_ni0) _ni0._touched = false;
  UI._creatorOpenedAt = performance.now(); creatorOpenedAt = UI._creatorOpenedAt;
  creatorPreviewKey=null; const cv = $('#creatorCanvas'); if (cv && !creatorPreview && W.createCreatorPreview) { try { creatorPreview = W.createCreatorPreview(cv); } catch (e) { creatorPreview = null; } }
  /* v54(#49984): 선택창이 열리면 미로딩 클래스 GLB 전부 즉시 로드 시작 → 완료 콜백이 미리보기 갱신 */
  try { if (D.V96 && D.V96.api && D.V96.api.preloadHeroes) D.V96.api.preloadHeroes(); } catch (e) {}
  creatorRender();
  for (const panel of m.querySelectorAll('.cr-body, .cr-options')) panel.scrollTop = 0;
  $('#crClose')?.focus({preventScroll:true});
  nav.push('creator', () => { creatorRawClose(); });
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
UI.closeCreator = function(silent){ if (creatorGuard()) return; if (!silent && nav.requestClose('creator')) return; creatorRawClose(); };
$('#crClose') && $('#crClose').addEventListener('click', () => { if (creatorGuard()) return; sfxClick(); UI.closeCreator(); });
$('#crNameInput') && $('#crNameInput').addEventListener('input', () => { const el = $('#crNameInput'); el._touched = true; creatorShowNameCheck(null); creatorRender(); });
$('#crNameCheck')?.addEventListener('click',()=>{if(creatorOpts)creatorRunNameCheck();});
UI.openNoTicketPrompt = function(kind){
  try {
    let m = $('#v99NoTicket'); if (!m) { m = document.createElement('div'); m.id = 'v99NoTicket'; m.className = 'v9-modal v96-modal open v99-notk'; document.body.appendChild(m); }
    const what = kind === 'name' ? '닉네임' : '클래스';
    m.innerHTML = '<div class="v96-sheet notk-sheet" role="dialog" aria-label="변경권 안내">' +
      '<div class="notk-ico">' + (UI.icon ? UI.icon('ticket') : '') + '</div>' +
      '<b class="notk-title">' + what + ' 변경권이 없어요!</b>' +
      '<p class="notk-text">상점에서 구매할까요?</p>' +
      '<div class="notk-btns"><button type="button" class="v9-btn" data-notk-close="1">닫기</button><button type="button" class="v9-btn solid alt" data-notk-shop="1">상점으로 가기<svg class="v162-gl v162-gl-aright" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
      '</div>';
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  } catch (e) {}
};
document.addEventListener('click', (e) => {
  const m = e.target && e.target.closest && e.target.closest('#v99NoTicket'); if (!m) return;
  if (e.target.closest('[data-notk-close]')) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); return; }
  if (e.target.closest('[data-notk-shop]')) {
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
    try { const o = creatorRawClose(); nav.drop('creator'); } catch (er) {}
    try { if (W.openShop) W.openShop('ticket'); else if (UI.openShop) UI.openShop('ticket'); } catch (er) {}
  }
});
$('#crStart') && $('#crStart').addEventListener('click', () => {
  if (creatorGuard() || !creatorOpts) return;   // Guard stale/double clicks
  sfxClick();
  const g = D.game;
  const draft = creatorDraft();
  const isNew = draft.isNew, _clsCh = draft.clsChanged, _nameCh = draft.nameChanged;
  const ni0=$('#crNameInput');
  if (isNew || _nameCh || (ni0 && ni0.value.trim()!==draft.nextName)) {
    const current=creatorCheckName(ni0?.value);
    /* v54(#50003~#50018 · #50028): 이름이 유효하면 `이름 확인`을 누르지 않아도 자동 통과 — 빈 칸·금칙어만 막고 토스트+흔들림 */
    if (!current.ok) {
      creatorShowNameCheck(current);
      creatorNameFailFx(current);
      return;
    }
    creatorShowNameCheck(current);
    creatorApplyAutoName(current);
    const checked=creatorNameResult;
    if (!(checked?.ok && checked.name === current.name)) creatorShowNameCheck(current);
  }
  if(!isNew && !_clsCh && !_nameCh){ UI.closeCreator(); return; }
  /* v9.8-C Rule #17: 첫 생성 on New Game 무료 · 시작 후에는 변경권 소모 */
  if (!isNew) {
    g.shop = g.shop || (D.v96DefaultShop ? D.v96DefaultShop() : { clsChange: 0, nameChange: 0 });
    if ((_clsCh && (g.shop.clsChange || 0) <= 0) || (_nameCh && (g.shop.nameChange || 0) <= 0)) {
      /* v9.9 (#42249): 변경권 0장 → 친절한 확인 → [상점으로 가기 →] 로 변경권 상점 직행 */
      try { Sfx().err && Sfx().err(); } catch (e) {}
      UI.openNoTicketPrompt && UI.openNoTicketPrompt(_clsCh && (g.shop.clsChange || 0) <= 0 ? 'cls' : 'name');
      return;
    }
    if (_clsCh) g.shop.clsChange = (g.shop.clsChange || 0) - 1;
    if (_nameCh) g.shop.nameChange = (g.shop.nameChange || 0) - 1;
  }
  /* v54(#49984): 선택한 클래스 3D 모델이 아직 없으면 knight로 폴백 저장하지 않고 로딩을 기다린다 */
  if (!(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[creatorCls])) {
    try { if (D.V96 && D.V96.api && D.V96.api.preloadHeroes) D.V96.api.preloadHeroes(); } catch (e) {}
    try { creatorPreviewRender(); } catch (e) {}
    creatorToast((D.HERO_CLASSES[creatorCls] ? D.HERO_CLASSES[creatorCls].ko : '모험가') + ' 모델을 불러오는 중이에요! 잠시 후 다시 눌러 주세요.');
    return;
  }
  g.hero = g.hero || {cls:'knight',gearLv:1};
  g.hero.cls = creatorCls; g.hero.tint = creatorTint | 0;
  if (isNew) g.creatorDone = true;
  if (ni0 && D.setPlayerName) D.setPlayerName((creatorNameResult && creatorNameResult.auto && creatorNameResult.name) ? creatorNameResult.name : draft.nextName);
  D.save();
  if (W.setHeroClass) { try { W.setHeroClass(creatorCls); } catch (e) {} }
  else if (W.refreshFieldHero) { try { W.refreshFieldHero(); } catch (e) {} }
  const c = D.HERO_CLASSES[creatorCls];
  const o = creatorRawClose();
  nav.drop('creator'); nav.safeBack();
  UI.toast(c.ko + ' 모험가 확정! 무기 · ' + c.weapon + ' / 스킬 · ' + c.skill + (!isNew && (_clsCh || _nameCh) ? ((_clsCh ? ' · 클래스 변경권 -1' : '') + (_nameCh ? ' · 닉네임 변경권 -1' : '')) : ''), 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); Sfx().confirm && Sfx().confirm(); } catch (e) {}
  if (o && typeof o.onDone === 'function') { try { o.onDone(creatorCls, creatorTint); } catch (e) {} }
});

/* ====================================================================== 13) 온보딩 목표 갱신 & 초기화 */
const _origAdvanceStory = D.advanceStory;
D.advanceStory = function(stepId){
  const r = _origAdvanceStory.apply(this, arguments);
  if (r) { try { UI.refreshInfoChips(); UI.refreshHud(); const q = $('#questLine'); if (q) { q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash'); } } catch (e) {} }
  return r;
};

/* ====================================================================== 14) 초기화 */
UI.initV92 = function(){
  nav.init();
  UI.applyChips(); UI.applyHandSwap(); UI.updateHeroStatus();
  // 4Hz 부드러운 상태 갱신 (DOM 은 변경분만)
  setInterval(() => { try { if (D.app && (D.app.mode === 'field' || D.app.mode === 'dungeon')) UI.updateHeroStatus(); } catch (e) {} }, 250);
  // 1Hz 정보 칩
  setInterval(() => { try { if (D.app && D.app.mode === 'field') UI.refreshInfoChips(); } catch (e) {} }, 1000);
  // 아레나 게이지 UI (전투 중 10Hz)
  setInterval(() => { try { if (D.app && D.app.mode === 'arena') UI.updateArenaSkillUI(); } catch (e) {} }, 100);
  // 리사이즈 시 HUD 사각형 캐시 갱신
  window.addEventListener('resize', () => { UI._hudRectsDirty = true; if (UI._joyRest) { try { UI._joyRest(); } catch (e) {} } });
  window.addEventListener('orientationchange', () => { UI._hudRectsDirty = true; });
  // 메뉴/설정의 '모험가 변경' → 새 5클래스 캐릭터 선택 화면
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest && t.closest('#optHudEdit')) {
      e.preventDefault(); e.stopPropagation();
      if ($('#menuModal') && $('#menuModal').classList.contains('open')) { UI.closeMenu(true); nav.drop('menu'); try { history.replaceState({ cplHome: true, cplDepth: nav.stack.length }, '', location.href); } catch (er) {} }
      UI.enterHudEdit();
      return;
    }
    if (t.closest && (t.closest('#optHero') || t.closest('#bagHeroBtn'))) {
      e.preventDefault(); e.stopPropagation();
      if ($('#menuModal') && $('#menuModal').classList.contains('open')) { UI.closeMenu(true); nav.drop('menu'); try { history.replaceState({ cplHome: true, cplDepth: nav.stack.length }, '', location.href); } catch (er) {} }
      if ($('#bagModal') && $('#bagModal').classList.contains('open')) { UI.closeBag(true); nav.drop('bag'); }
      UI.openCreator({ mode: 'switch' });
    }
  }, true);
  // #btnHudMenu 토글 외 바깥 탭 → 드로어 닫기
  document.addEventListener('pointerdown', (e) => {
    const m = $('#hudMenu'); if (!m || !m.classList.contains('open')) return;
    if (e.target.closest('#hudMenu') || e.target.closest('#btnHudMenu')) return;
    UI.closeHudMenu();
  }, true);
};

window.__CPL_V92_API = {
  navState(){ return UI.nav.state(); },
  historyBack(){ return (UI.nav.safeBack && UI.nav.safeBack()) ? UI.nav.state() : UI.nav.state(); },
  pushTrap(){ UI.nav.trap(); return UI.nav.state(); },
  hudMenuState(){ const m = $('#hudMenu'); return { open: !!(m && m.classList.contains('open')), items: $$('#hudMenu .hm-item').map(e => e.textContent.replace(/\s+/g, ' ').trim()) }; },
  openHudMenu(){ UI.openHudMenu(); return true; }, closeHudMenu(){ UI.closeHudMenu(); return true; },
  chipsState(){ const c = UI.chipsCollapsed(); const vis = (s) => { const el = $(s); if (!el) return null; const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.width > 1 && b.height > 1 ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) } : null; };
    return { collapsed: c, toggle: vis('#chipsToggle'), quest: vis('#questLine'), vip: vis('#vipChip'), event: vis('#eventChip'), rail: $$('#infoRail .v9-railbtn').filter(e => { const b = e.getBoundingClientRect(); return b.width > 1 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle($('#infoRail')).display !== 'none'; }).length, objective: ($('#questText') || {}).textContent || '', vipText: ($('#vipChipText') || {}).textContent || '', eventText: ($('#eventChipText') || {}).textContent || '' }; },
  setChipsCollapsed(v){ UI.setChipsCollapsed(v); return UI.chipsCollapsed(); },
  heroStatus(){ const cs = (s) => { const el = $(s); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
    return { lv: ($('#heroLv') || {}).textContent, cls: ($('#heroClsName') || {}).textContent, hp: ($('#heroHpNum') || {}).textContent, hpFill: ($('#heroHpFill') || {}).style.width, xpFill: ($('#heroXpFill') || {}).style.width, rect: cs('#heroHud'), petRingHp: ($('#petRingHp') || {}).style.width, hero: D.game.hero }; },
  petStatusState(){ const m = $('#petStatusModal'); return { open: !!(m && m.classList.contains('open')), uid: UI.petStatusUid || null, name: ($('#petNameInput') || {}).value || null, title: ($('#petStatusBody b') || {}).textContent || '' }; },
  openPetStatus(uid){ return UI.openPetStatus(uid); }, closePetStatus(){ UI.closePetStatus(); return true; },
  gachaState(){ return { open: !!($('#gachaModal') && $('#gachaModal').classList.contains('open')), tickets: D.game.arcade.tickets || 0, busy: UI._gacha.busy, revealed: UI._gacha.revealed, total: UI._gacha.results.length, results: UI._gacha.results.map(r => ({ rarity: r.rarity, label: r.label })), cards: $$('#gachaReveal .gacha-card').length, shown: $$('#gachaReveal .gacha-card.on').length, pulls: (D.game.gacha || {}).pulls || 0, skipDisabled: ($('#gachaSkip') || {}).disabled }; },
  openGacha(){ UI.openGacha(); return true; }, closeGacha(){ UI.closeGacha(); return true; }, addTickets(n){ D.game.arcade.tickets = (D.game.arcade.tickets || 0) + (n || 0); D.save(); if ($('#gachaModal') && $('#gachaModal').classList.contains('open')) UI.closeGacha(true), UI.openGacha(); return D.game.arcade.tickets; },
  hudEditState(){ return { active: UI.hudEdit.active, swap: !!(D.game.hudPrefs && D.game.hudPrefs.handSwap), barVisible: !!($('#hudEditBar') && getComputedStyle($('#hudEditBar')).display !== 'none'), barButtons: $$('#hudEditBar button').map(e => e.textContent), guides: getComputedStyle($('#hudSnapGuides')).display, handles: $$('.hud-drag').filter(e => { const cs = getComputedStyle(e, '::after'); return cs.content && cs.content !== 'none'; }).length }; },
  enterHudEdit(){ UI.enterHudEdit(); return true; }, exitHudEdit(){ UI.exitHudEdit(); return true; }, toggleHandSwap(){ UI.toggleHandSwap(); return !!(D.game.hudPrefs && D.game.hudPrefs.handSwap); },
  creatorState(){ return UI.creatorState(); }, openCreator(o){ UI.openCreator(o || {}); return true; },
  arenaExtras(){ const Ar = W.arena; return { skillGauge: +(Ar.skillGauge || 0).toFixed(3), skillReady: (Ar.skillGauge || 0) >= 0.999, skillCount: Ar.skillCount || 0, lastSkill: Ar.lastSkillName || null, lastArch: Ar.lastSkillArch || null, hitCombo: Ar.hitCombo || 0, cam: W.arenaCamInfo ? W.arenaCamInfo() : null, forfeit: !!(Ar.result && Ar.result.forfeit), state: Ar.state, streak: D.game.streak || 0, bestStreak: D.game.bestStreak || 0,
    dom: { attack: !!document.querySelector('#arenaAttack'), skillDisabled: !!($('#arenaSkill') || {}).disabled, skillReadyClass: !!($('#arenaSkill') && $('#arenaSkill').classList.contains('ready')), skillFill: ($('#arenaSkillFill') || {}).style.width || '', skillPct: ($('#arenaSkillPct') || {}).textContent || '', forfeitOpen: !!($('#arenaForfeit') && $('#arenaForfeit').classList.contains('open')), winFx: !!($('#arenaVictoryFx') && $('#arenaVictoryFx').classList.contains('on')), loseFx: !!($('#arenaDefeatFx') && $('#arenaDefeatFx').classList.contains('on')), winEmblem: ($('#arenaVictoryFx .avf-emblem') || {}).textContent || '', loseStamp: ($('#arenaDefeatFx .avf-stamp') || {}).textContent || '' } }; },
  arenaAttack(){ return W.arenaAttack ? W.arenaAttack() : null; }, arenaSkill(){ return W.arenaSkill ? W.arenaSkill() : null; }, arenaForfeit(){ return W.arenaForfeit ? W.arenaForfeit() : null; },
  arenaOrbitCam(dx, dy){ return W.arenaOrbitCam ? W.arenaOrbitCam(dx, dy) : null; }, arenaZoom(f){ return W.arenaZoom ? W.arenaZoom(f) : null; },
  arenaBtnRects(){ const out = {}; ['#arenaAttack', '#arenaSkill', '#arenaDash', '#arenaHeal', '#arenaSwap', '#arenaRush', '#arenaExit', '#joyBase', '#arenaTeamP', '#arenaTeamE', '#arenaRound'].forEach(s => { const el = $(s); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const b = el.getBoundingClientRect(); if (b.width < 1) return; out[s] = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }); return out; },
  hudRects(){ const out = {}; ['#hudTL', '#hudTR', '#hudBottom', '#joyBase', '#actionCluster', '#btnAttack', '#btnSkill', '#btnDodge', '#btnJump', '#btnContext', '#mapBtn', '#zoneChip', '#questLine', '#vipChip', '#eventChip', '#heroHud', '#coinChip', '#petRing', '#btnArcade', '#btnArena', '#btnCafe', '#btnBag', '#btnMenu', '#btnHudMenu', '#poke', '#infoRail', '#chipsToggle'].forEach(s => { const el = $(s); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return; const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return; out[s] = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }); return out; },
  labelAudit(){ const out = []; const layer = $('#poiLayer'); if (!layer) return out; for (const el of layer.children) { if (el.style.opacity === '0') continue; const b = el.getBoundingClientRect(); if (b.width < 2) continue; out.push({ text: el.textContent.slice(0, 20), x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.right), b: Math.round(b.bottom), hidden: el.classList.contains('hud-hidden') }); } return out; },
  floatCount(){ return { floats: UI._floats.length, bubbles: UI._bubbles.length }; },
  bgmInfo(){ try { return Sfx().bgmInfo ? Sfx().bgmInfo() : null; } catch (e) { return null; } },
  bgmSongs(){ try { return Sfx().bgmSongs ? Sfx().bgmSongs() : null; } catch (e) { return null; } },
  petName(uid){ const e = D.petByUid(+uid) || D.leader(); return e ? D.petName(e) : null; },
  fieldActions(){ const Fd = W.field; return { combo: Fd.combo || 0, comboT: +(Fd.comboT || 0).toFixed(2), atkCount: Fd.atkCount || 0, skillCd: +(Fd.skillCd || 0).toFixed(2), skillName: Fd.skillName || null, dodgeCd: +(Fd.dodgeCd || 0).toFixed(2), dodgeT: +(Fd.dodgeT || 0).toFixed(2), hitstop: +(Fd.hitstop || 0).toFixed(3), slashes: (Fd._slashes || []).length, heroCur: Fd.hero ? Fd.hero.cur : null, heroScale: Fd.hero ? [Fd.hero.group.scale.x, Fd.hero.group.scale.y] : null, heroPos: Fd.hero ? [+Fd.hero.group.position.x.toFixed(2), +Fd.hero.group.position.z.toFixed(2)] : null, floats: UI._floats.length, guide: W.guideInfo ? W.guideInfo() : null, guidePulse: Fd.guidePulseT != null, heroLv: (D.game.hero || {}).lvl || 1, heroXp: (D.game.hero || {}).xp || 0, emoteCount: (UI._emotes || []).length, player: { x: +Fd.player.x.toFixed(2), z: +Fd.player.z.toFixed(2), y: +Fd.player.y.toFixed(2), jumping: !!Fd.player.jumping } }; },
  heroRigInfo(){ const Fd = W.field; if (!Fd || !Fd.hero) return null; const h = Fd.hero; let visibleWeaponNodes = []; try { h.model.traverse(o => { if (o.name && /(1h_|2h_|offhand|knife|sword|axe|dagger|crossbow|bow|staff|wand|shield|mug|arrow|quiver|blade|club|weapon|hammer)/i.test(o.name) && o.visible && o.name !== 'handslot.r' && o.name !== 'handslot.l') visibleWeaponNodes.push(o.name); }); } catch (e) {} return { cls: h.cls, hasBoneR: !!h.boneR, hasBoneL: !!h.boneL, propParent: h.prop && h.prop.parent ? (h.prop.parent.name || h.prop.parent.type) : null, propGrandParent: h.prop && h.prop.parent && h.prop.parent.parent ? (h.prop.parent.parent.name || '') : '', shieldParent: h.shieldProp && h.shieldProp.parent ? (h.shieldProp.parent.name || h.shieldProp.parent.type) : null, visibleBuiltinWeapons: visibleWeaponNodes, groupChildren: h.group.children.length }; },
  dungeonActions(){ return { skillCd: W.dungeon?.skillCd || 0, dodgeCd: W.dungeon?.dodgeCd || 0, state: W.dungeonState ? W.dungeonState().state : null }; }
};

/* v54(#49867·43289): 여기어때 잘난체(Jalnan) 워밍업 — document.fonts.ready 보장 (플로팅·#comboHud·캔버스 텍스트 공통) */
(function warmJalnan(){
  try {
    if (!document.fonts || !document.fonts.load) return;
    const ping = () => { try { document.fonts.load("400 16px 'Jalnan'"); document.fonts.load("800 16px 'Jalnan'"); } catch (e) {} };
    ping();
    if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(() => { document.documentElement.classList.add('jalnan-ready'); ping(); });
    window.addEventListener('load', ping);
  } catch (e) {}
})();

})(window.CPL);

;
