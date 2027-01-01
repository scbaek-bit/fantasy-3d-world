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
  var AV = '?v=167';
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
