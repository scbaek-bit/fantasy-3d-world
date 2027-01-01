/* 🐾 큐브 펫 랜드 ?v=167 — 병렬 2: 특수기술(ULT) 3단계 시네마틱 연출 + 상단 HP/MP 바 정렬 보조
   ────────────────────────────────────────────────────────────────────────────────
   승철님 실기기 피드백(#65734): "특수기술 너무 빨리 끝나고 무슨 행동도 없이 십자가 나오고 땡 —
   다른 게임 참고좀 해서 멋지게 나오게해"
   → 실제 액션 RPG 궁극기 문법(원신·디아블로 이모탈·가디언 테일즈)의 3단계 타임라인으로 전면 개편.

   ① 전조·기 모으기 (Anticipation 0.38s)
      · 웅크림(스쿼시) → 공중 도약(+1.8~2.4m · 12직업별 높이) + 무기 치켜듦(Spellcast_Raise)
      · 발밑에서 몸으로 수렴하는 3D 에너지 입자 18개 + charge_aura 수렴 오라 + 짧은 차징 사운드
      · 카메라 살짝 줌인(camDist -12% · FOV -7° 천천히 당김)
   ② 폭발·내려찍기 (Impact 0.15s + 히트스탑 0.08s)
      · 빠른 낙하 내려찍기 + 3D 수직 참격 아크 리본 2~3장(무기 잔상 · 평면 2D 링 0)
      · CPL.V144VFX.ultimate 12직업 True-3D(3겹 볼륨 빛기둥 · 입체 십자 · 24fps 낙뢰 · 아크 · 사면체 파편)
      · 3D 아크 충격파(CPL.V144VFX.shockwave) + 화염·황금 파편 + 적 피격 플래시·넉백(2·3차 파동을 임팩트 프레임에)
      · trauma² pitch/yaw 카메라 쉐이크(Roll 절대 0 · trauma 1→0 선형 감쇠 0.62s · 진폭 = trauma²×0.030rad)
      · 묵직한 타격 사운드(hit + thud) · 화면 시네마틱 임팩트 펄스
   ③ 착지·여운 (Recovery Hold 0.65s · 총 1.26s — 1.1~1.35s 규격)
      · 착지 멋짐 포즈 홀드(클래스별 Block / Spellcast_Raise / Cheer · clamp 정지) + 착지 스쿼시 스프링
      · 3D 빛기둥·십자·낙뢰·불티가 서서히 흩어지며 페이드아웃(0.62 / 0.78 / 0.92s 불티 3파)
      · 카메라 camDist 0.53→0.93s 부드럽게 원복 · FOV·쉐이크 감쇠 · 0.95s 시네마틱 바·이름 오프

   CPL.V148ULT API
     TIMELINE · CLS_CFG · begin(o) · update(dt) · poseAt(t, jumpH, reduced) · shakeAt(rec) · fovK(t) · phaseAt(t) · status() · cancel()
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var W = D.W || (D.W = {});
  var U = D.V148ULT = D.V148ULT || {};
  U.version = 148;

  /* ================================================================ 0) 3단계 타임라인 (초) */
  var TL = U.TIMELINE = {
    windupCrouch: 0.12,      /* 웅크림(스쿼시) */
    anticipation: 0.38,      /* ① 전조·기 모으기 전체 */
    impact: 0.15,            /* ② 폭발·내려찍기 */
    hitstop: 0.08,           /* ② 히트스탑(월드 dt 정지 + 착지 포즈 고정) */
    recovery: 0.65,          /* ③ 착지·여운 홀드 */
    total: 1.26,             /* 0.38 + 0.15 + 0.08 + 0.65 */
    windupMotionAt: 0.12,    /* 도약 시작·무기 치켜듦 모션 전환 */
    impactAt: 0.38,          /* 내려찍기 폭발 프레임 */
    landAt: 0.53,            /* 착지 포즈 홀드 시작(= impact 종료) */
    hitstopEndAt: 0.61,      /* 히트스탑 해제(landAt + hitstop) */
    zoomBackStart: 0.53,     /* 카메라 원복 시작 */
    zoomBackEnd: 0.93,       /* 카메라 원복 완료(1.0s 틱 검증과 호환) */
    overlayOffAt: 0.95,      /* 시네마틱 바·이름 오프(v143 ultOverlay 와 동기) */
    zoomIn: 0.88,            /* camDist -12% */
    fovKick: 7,              /* FOV 추가 당김(도) */
    shakeMax: 0.030,         /* trauma=1 일 때 최대 회전 진폭(rad ≈ 1.7°) */
    shakeDur: 0.62,          /* trauma 1→0 선형 감쇠 시간 */
    jumpMin: 1.8, jumpMax: 2.4
  };

  /* 12직업 — 도약 높이(1.8~2.4m) · 착지 포즈 클립 · 대표 강조색 */
  var CLS_CFG = U.CLS_CFG = {
    knight:      { jump: 2.2, pose: 'Block',           accent: 0xffd23a, title: '성십자 심판' },
    paladin:     { jump: 2.2, pose: 'Block',           accent: 0xffe066, title: '천상의 심판' },
    barbarian:   { jump: 2.4, pose: 'Cheer',           accent: 0xff6a2a, title: '폭풍 회오리' },
    mage:        { jump: 1.9, pose: 'Spellcast_Raise', accent: 0x9a6bff, title: '별의 심판' },
    rogue:       { jump: 2.0, pose: 'Block',           accent: 0xbfe4ff, title: '천 개의 칼날' },
    ranger:      { jump: 1.8, pose: 'Spellcast_Raise', accent: 0x3fb8ff, title: '화살 비' },
    ninja:       { jump: 2.3, pose: 'Block',           accent: 0xffb020, title: '연옥 폭풍' },
    witch:       { jump: 1.9, pose: 'Spellcast_Raise', accent: 0xb08cff, title: '별의 노래' },
    blackknight: { jump: 2.3, pose: 'Block',           accent: 0x8a4bff, title: '심연의 낙하' },
    vampire:     { jump: 2.1, pose: 'Cheer',           accent: 0xff3b4e, title: '핏빛 월광' },
    druid:       { jump: 1.8, pose: 'Spellcast_Raise', accent: 0x2fd67a, title: '세계수의 분노' },
    cleric:      { jump: 1.8, pose: 'Spellcast_Raise', accent: 0xffe066, title: '대축복' }
  };
  var RAISE_CLIP = 'Spellcast_Raise';

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var smooth = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  /* ================================================================ 1) 순수 타임라인 함수 (테스트 가능) */
  U.phaseAt = function (t) {
    t = +t || 0;
    if (t < TL.impactAt) return 'anticipation';
    if (t < TL.landAt) return 'impact';
    if (t < TL.hitstopEndAt) return 'hitstop';
    if (t < TL.total) return 'recovery';
    return 'done';
  };

  /* 캐릭터 3D 포즈 — lift(m) · sx/sy 스쿼시&스트레치 · lean(rad, rotation.x 가산) */
  U.poseAt = function (t, jumpH, reduced) {
    t = +t || 0;
    var jh = jumpH == null ? 2.2 : +jumpH;
    var rk = reduced ? 0.35 : 1;
    if (t < TL.windupCrouch) {
      var c = smooth(t / TL.windupCrouch);
      return { lift: 0, sx: 1 + 0.14 * c * rk, sy: 1 - 0.26 * c * rk, lean: 0.08 * c * rk };
    }
    if (t < TL.impactAt) {
      var u = (t - TL.windupCrouch) / (TL.impactAt - TL.windupCrouch);
      var e = 1 - Math.pow(1 - u, 3);
      return { lift: jh * e * rk, sx: 1.14 - 0.20 * e * rk, sy: 0.74 + 0.34 * e * rk, lean: -0.20 * e * rk };
    }
    if (t < TL.landAt) {
      var v = (t - TL.impactAt) / TL.impact;
      var f = v * v;
      return { lift: jh * (1 - f) * rk, sx: 0.94 + 0.06 * v * rk, sy: 1.08 - 0.08 * v * rk, lean: (-0.20 + 0.55 * v) * rk };
    }
    var r = clamp((t - TL.landAt) / 0.24, 0, 1);
    var k = (1 - r) * (1 - r);
    return { lift: 0, sx: 1 + 0.20 * k * rk, sy: 1 - 0.30 * k * rk, lean: 0.35 * k * rk };
  };

  /* trauma² pitch/yaw 쉐이크 — Roll(e.z) 은 절대 건드리지 않는다 */
  U.shakeAt = function (rec) {
    var tr = rec ? (+rec.trauma || 0) : 0;
    var t = rec ? (+rec.t || 0) : 0;
    var amp = tr * tr * TL.shakeMax * (rec && rec.reduced ? 0 : 1);
    var yaw = amp * (Math.sin(t * 63.0) * 0.62 + Math.sin(t * 97.3 + 1.7) * 0.38);
    var pitch = amp * 0.78 * (Math.cos(t * 71.0 + 0.4) * 0.62 + Math.sin(t * 113.1 + 0.9) * 0.38);
    return { yaw: yaw, pitch: pitch, roll: 0, amp: amp, trauma: tr };
  };

  /* FOV 당김 곡선 0..1 (전조에 1까지, 착지 후 0.5s 에 걸쳐 원복) */
  U.fovK = function (t) {
    t = +t || 0;
    if (t < TL.impactAt) return smooth(t / TL.impactAt);
    if (t < TL.landAt) return 1;
    var v = clamp((t - TL.landAt) / 0.5, 0, 1);
    return 1 - smooth(v);
  };

  function baseFov() {
    try { var asp = (window.innerWidth || 390) / (window.innerHeight || 844); return asp < 0.85 ? 65 : 62; } catch (e) { return 65; }
  }
  U.baseFov = baseFov;

  /* ================================================================ 2) 오버레이 · 효과 헬퍼 */
  function overlayEl() { try { return document.getElementById('v143UltFx'); } catch (e) { return null; } }
  function setOverlayClass(c, on) { var el = overlayEl(); if (!el || !el.classList) return; try { if (on) el.classList.add(c); else el.classList.remove(c); } catch (e) {} }
  function clearOverlay() {
    var el = overlayEl(); if (!el || !el.classList) return;
    try { el.classList.remove('on'); el.classList.remove('v148-cine'); el.classList.remove('v148-impact'); el.classList.remove('v148-recovery'); } catch (e) {}
  }
  function sfx(name, a, b, c, d) {
    try { var S = window.GameAudio || {}; if (typeof S[name] === 'function') return S[name](a, b, c, d, ''); } catch (e) {}
    return undefined;
  }

  /* ================================================================ v152(#66917) LowPolyVFX — 각진 로우폴리 3D 메쉬 ULT 연출 (전조 빛기둥 · 폭발 가시 · 착지 먼지)
     window.LowPolyVFX 가 없으면 전부 no-op(기존 연출 그대로 · 예외 0). */
  function lowPoly() {
    try {
      var L = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : null;
      if (!L) return null;
      if (typeof L.pillar !== 'function' || typeof L.spikes !== 'function' || typeof L.smoke !== 'function' || typeof L.attach !== 'function') return null;
      return L;
    } catch (e) { return null; }
  }
  /* 12직업 → LowPolyVFX 테마 8종 매핑 (V144VFX.ULT_LP_THEME 과 동일 · 단독 로드 시에도 동작) */
  var LP_THEME = U.LP_THEME = {
    knight: 'holy', paladin: 'holy', cleric: 'holy',
    barbarian: 'fire',
    mage: 'arcane', witch: 'arcane',
    rogue: 'shadow', ninja: 'shadow', blackknight: 'shadow', vampire: 'shadow',
    ranger: 'earth', druid: 'earth',
    ice: 'ice'
  };
  function lpTheme(cls) {
    try { var V14 = D.V144VFX; if (V14 && V14.ULT_LP_THEME && V14.ULT_LP_THEME[cls]) return V14.ULT_LP_THEME[cls]; } catch (e) {}
    return LP_THEME[cls] || 'holy';
  }
  U._lpTheme = lpTheme;
  U._lowPoly = lowPoly;

  /* 3D 수렴 입자 (도약 전조) */
  var MOTE_N = 18;
  function spawnMotes(rec) {
    var T = window.THREE, scene = rec.Fd && rec.Fd.scene;
    if (!T || !scene || typeof T.Mesh !== 'function' || typeof T.OctahedronGeometry !== 'function') return;
    try {
      var geo = new T.OctahedronGeometry(0.085, 0);
      var mat = new T.MeshBasicMaterial({ color: rec.accent, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      for (var i = 0; i < MOTE_N; i++) {
        var m = new T.Mesh(geo, mat);
        m.frustumCulled = false; m.renderOrder = 8;
        scene.add(m);
        rec.motes.push({ mesh: m, a: (i / MOTE_N) * Math.PI * 2 + (i % 3) * 0.3, r0: 2.2 + (i % 4) * 0.35, y0: 0.5 + (i % 5) * 0.42, delay: (i % 5) * 0.012, spin: 2 + (i % 3) });
      }
      rec.moteGeo = geo; rec.moteMat = mat;
    } catch (e) {}
  }
  function updateMotes(rec) {
    if (!rec.motes.length) return;
    var t = rec.t;
    for (var i = 0; i < rec.motes.length; i++) {
      var m = rec.motes[i];
      var u = clamp((t - m.delay) / Math.max(0.05, TL.impactAt - m.delay), 0, 1);
      var e = u * u;
      var r = m.r0 * (1 - e);
      var ang = m.a + t * (2.2 + m.spin) * (1.4 - 0.6 * u);
      var y = m.y0 + (1.25 - m.y0) * e;
      try {
        m.mesh.position.set(rec.x + Math.cos(ang) * r, y, rec.z + Math.sin(ang) * r);
        m.mesh.rotation.set(t * 7 + i, t * 5, 0);
        var sc = 0.55 + 1.05 * u;
        m.mesh.scale.set(sc, sc * 1.55, sc);
      } catch (e) {}
    }
    if (t >= TL.impactAt) removeMotes(rec);
  }
  function removeMotes(rec) {
    for (var i = 0; i < rec.motes.length; i++) {
      try { var mm = rec.motes[i].mesh; if (mm && mm.parent) mm.parent.remove(mm); } catch (e) {}
    }
    rec.motes.length = 0;
    try { if (rec.moteGeo && rec.moteGeo.dispose) rec.moteGeo.dispose(); } catch (e) {}
    try { if (rec.moteMat && rec.moteMat.dispose) rec.moteMat.dispose(); } catch (e) {}
  }

  /* 3D 참격 아크 리본(무기 잔상) — CPL.V144VFX.createArcRibbon 재사용 · 평면 링 0 */
  function addArc(rec, arcOpt, place, life, spin) {
    var V = D.V144VFX;
    if (!V || typeof V.createArcRibbon !== 'function') return null;
    var m = null;
    try { m = V.createArcRibbon(arcOpt); } catch (e) { m = null; }
    if (!m) return null;
    try { m.position.set(place.x, place.y, place.z); m.rotation.set(place.rx || 0, place.ry || 0, place.rz || 0); } catch (e) {}
    try { if (m.material && m.material.uniforms && m.material.uniforms.uHead) m.material.uniforms.uHead.value = 1; } catch (e) {}
    try { if (rec.Fd.scene && rec.Fd.scene.add) rec.Fd.scene.add(m); } catch (e) {}
    var ex = { mesh: m, t: 0, life: life || 0.32, spin: spin || 0, op: arcOpt.opacity != null ? arcOpt.opacity : 1 };
    rec.extras.push(ex); rec.stats.extras++;
    return ex;
  }
  function removeExtra(ex) {
    try {
      var m = ex.mesh;
      if (m.parent) m.parent.remove(m);
      if (m.geometry && m.geometry.dispose) m.geometry.dispose();
      if (m.material && m.material.dispose) m.material.dispose();
    } catch (e) {}
  }
  function updateExtras(rec, dt) {
    for (var i = rec.extras.length - 1; i >= 0; i--) {
      var ex = rec.extras[i]; ex.t += dt;
      var u = Math.min(1, ex.t / ex.life), m = ex.mesh;
      try {
        if (m.material && m.material.uniforms) {
          if (m.material.uniforms.uOpacity) m.material.uniforms.uOpacity.value = ex.op * Math.pow(1 - u, 1.6);
          if (m.material.uniforms.uHead) m.material.uniforms.uHead.value = 1;
        }
        if (m.rotation) m.rotation.z += dt * ex.spin * 2.2;
        var sc = 0.86 + 0.5 * (1 - Math.pow(1 - u, 3));
        if (m.scale && m.scale.setScalar) m.scale.setScalar(sc);
      } catch (e) {}
      if (u >= 1) { removeExtra(ex); rec.extras.splice(i, 1); }
    }
  }

  /* ================================================================ 3) 시작 · 단계 이벤트 · 종료 */
  function windup(rec) {
    var h = rec.h, def = rec.def || {};
    /* 웅크림에서 벗어나 공중 도약 + 무기 치켜듦(Spellcast_Raise 보유 시) */
    var clip = (h.acts && h.acts[RAISE_CLIP]) ? RAISE_CLIP : (def.motion || '1H_Melee_Attack_Chop');
    if (rec.applyMotion) rec.applyMotion(h, clip, 0.26);
    try { h._atkT = Math.max(h._atkT || 0, TL.total - TL.windupMotionAt + 0.04); } catch (e) {}
    sfx('whoosh', 1, rec.weaponKey || '');
    if (rec.burst) {
      rec.burst(rec.Fd, rec.x, 0.14, rec.z, { color: 0xfff2c4, count: 8, speed: 1.6, up: 1.4, size: 0.24, life: 0.32, tex: 'smoke_03' });
      /* v151(#66734): 전조 차징 — 이펙트 팩 스파크·소용돌이·마법진을 모아 바친다 */
      rec.burst(rec.Fd, rec.x, 0.9, rec.z, { color: 0xfff2c4, count: 8, speed: 1.9, up: 1.2, size: 0.3, life: 0.4, tex: 'spark_04' });
      rec.burst(rec.Fd, rec.x, 1.3, rec.z, { color: rec.color, count: 5, speed: 1.4, up: 0.8, size: 0.42, life: 0.5, tex: 'twirl_01' });
      rec.burst(rec.Fd, rec.x, 1.6, rec.z, { color: 0xfff4c2, count: 4, speed: 0.9, up: 0.6, size: 0.52, life: 0.45, tex: 'magic_02' });
    }
  }

  function impact(rec) {
    var Fd = rec.Fd, h = rec.h, def = rec.def || {};
    var x = rec.x, z = rec.z, facing = rec.facing || 0;
    var fwdx = Math.sin(facing), fwdz = Math.cos(facing);
    rec.phase = 'impact';
    rec.trauma = 1;                                        /* trauma² 쉐이크 시작점 */
    Fd.hitstop = Math.max(Fd.hitstop || 0, TL.hitstop);    /* 0.08s 히트스탑 */
    Fd.flashI = Math.max(Fd.flashI || 0, 0.5);
    Fd.kick = Math.max(Fd.kick || 0, 1.15);                             /* v151: 카메라 펀치 강화 */
    Fd.heroSquash = Math.max(Fd.heroSquash || 0, 0.9); Fd.heroSquashDir = -1;
    if (rec.applyMotion) rec.applyMotion(h, def.motion || '1H_Melee_Attack_Chop', 0.18);
    try { h._atkT = Math.max(h._atkT || 0, TL.total - TL.impactAt + 0.04); } catch (e) {}
    /* 2·3차 충격파 — 적 피격 플래시·넉백을 임팩트 프레임(0.38s)에 맞춘다(기존 0.16/0.32s) */
    if (rec.wave) {
      if (rec.later) {
        rec.later(0.02, function () { try { rec.wave(1); } catch (e) {} });
        rec.later(0.10, function () { try { rec.wave(2); } catch (e) {} });
      } else { try { rec.wave(1); rec.wave(2); } catch (e) {} }
    }
    rec.stats.impacts++;
    var V = D.V144VFX, scene = Fd.scene;
    if (V && scene) {
      /* 12직업 True-3D — 3겹 볼륨 빛기둥 · 입체 십자 · 24fps 낙뢰 · 아크 리본 · 사면체 파편 (0.78s: 폭발 0.15s + 여운에 서서히 페이드아웃) */
      try { if (typeof V.ultimate === 'function') V.ultimate(scene, { cls: rec.cls, x: x, z: z, facing: facing, color: rec.color, ko: rec.ko || '', life: 0.78 }); } catch (e) {}
      /* v151(#66734): 바닥 마법 균열·섬광(V143VFX) — ULT 이펙트 팩 총동원 (다른 모듈 미탑재 시 skip) */
      try { var V3 = D.V143VFX; if (V3 && typeof V3.impact === 'function') { V3.impact(scene, 'crack', x, z, { color: rec.accent, r: rec.heroKnight ? 3.4 : 2.9, pal: rec.pal, life: 1.0, debris: 10 }); if (rec.heroKnight) V3.impact(scene, 'lightning', x + fwdx * 1.2, z + fwdz * 1.2, { color: 0xfff4c2, pal: rec.pal, top: 7.5 }); } } catch (e) {}
      /* 3D 아크 리본 충격파 (평면 링 0) */
      try { if (typeof V.shockwave === 'function') V.shockwave(scene, x, z, { color: rec.accent, r0: 0.45, r1: rec.heroKnight ? 4.4 : 3.8, life: 0.46, y: 0.5 }); } catch (e) {}
      try { if (typeof V.createSparkBurst === 'function') { V.createSparkBurst({ x: x, y: 1.0, z: z, scene: scene }, rec.accent, 22); V.createSparkBurst({ x: x + fwdx * 1.1, y: 1.5, z: z + fwdz * 1.1, scene: scene }, 0xfff4c2, 14); } } catch (e) {}
      /* 3D 수직 낙하 참격 — 무기 잔상 아크 리본 2장 (과노출 0: 얇고 빠르게 사라짐) */
      addArc(rec, { radius: 2.6, width: 1.0, arc: 2.1, bank: 0.9, color: rec.accent, opacity: 0.9, twist: 0.5 }, { x: x + fwdx * 1.1, y: 1.5, z: z + fwdz * 1.1, rx: -0.35, ry: facing }, 0.32, -1.6);
      addArc(rec, { radius: 1.8, width: 0.72, arc: 2.3, bank: 0.85, color: 0xfff4c2, opacity: 0.9, twist: 0.4 }, { x: x - fwdx * 0.3, y: 2.0, z: z - fwdz * 0.3, rx: -0.15, ry: facing + Math.PI / 2, rz: 0.4 }, 0.26, 1.8);
      if (rec.heroKnight) {
        /* 성십자 심판 — 사방 추가 낙뢰 2줄기 + 황금 십자 참격 아크 (대표 궁극기 완성도) */
        try {
          if (typeof V.strike === 'function') {
            V.strike(scene, { x: x + 2.0, y: 9.6, z: z + fwdx * 0.6 }, { x: x + 2.0, y: 0.2, z: z + fwdx * 0.6 }, { color: 0xffe84a, width: 0.32, amp: 0.2, life: 0.3, seed: 411 });
            V.strike(scene, { x: x - 2.0, y: 9.6, z: z - fwdx * 0.6 }, { x: x - 2.0, y: 0.2, z: z - fwdx * 0.6 }, { color: 0xfff4c2, width: 0.28, amp: 0.2, life: 0.26, seed: 523 });
            rec.stats.strikes += 2;
          }
        } catch (e) {}
        addArc(rec, { radius: 3.2, width: 0.85, arc: 1.6, bank: 0.8, color: 0xffd23a, opacity: 0.85, twist: 0.3 }, { x: x, y: 2.4, z: z, rx: 0.2, ry: facing }, 0.36, 2.2);
      }
    }
    /* v152: 폭발 프레임 — 3D 가시 링이 지면에서 솟고 각진 연기·파편이 퍼진다 (LowPolyVFX.burst 는 V144VFX.ultimate 가 담당) */
    try {
      var LPi = lowPoly();
      if (LPi && scene) {
        LPi.attach(scene);
        var thi = lpTheme(rec.cls), THi = (LPi.THEMES && LPi.THEMES[thi]) || null;
        var rr = rec.heroKnight ? 3.4 : 2.9;
        var spi = LPi.spikes({ x: x, y: 0, z: z }, { count: 10, radius: rr, height: 1.45, width: 1.1, life: 0.85, stagger: 0.14, colors: (THi && THi.colors) || [rec.accent, 0xffffff], groundY: 0 }) | 0;
        var smi = LPi.smoke({ x: x, y: 0.25, z: z }, { count: 6, size: 0.9, spread: 1.5, power: 1.2, life: 0.8, colors: (THi && THi.smoke) || [0xf2e7cf, 0xe0d2b4] }) | 0;
        if (!rec._lp) rec._lp = { theme: thi, pillar: 0, sparks: 0, spikes: 0, smoke: 0 };
        rec._lp.spikes += spi; rec._lp.smoke += smi;
      }
    } catch (e) {}
    /* Sakuga 마무리 스프라이트 — 임팩트 프레임에 */
    if (rec.sak) {
      rec.sak({ fx: 'ko_finisher', x: x, y: 1.1, z: z, pal: rec.pal, size: 7.0 });
      rec.sak({ fx: 'ground_slam', x: x, y: 0.6, z: z, pal: rec.pal, size: 6.8 });
      rec.sak({ fx: 'slash_cross', x: x + fwdx * 1.6, y: 1.2, z: z + fwdz * 1.6, pal: rec.pal, size: 5.4, flip: fwdx < -0.08 });
      rec.sak({ fx: 'critical_hit', x: x + fwdx * 1.2, y: 1.1, z: z + fwdz * 1.2, pal: 'impact_amber', size: 4.4 });
    }
    if (rec.burst) {
      rec.burst(Fd, x, 1.0, z, { color: rec.color, count: 34, speed: 5.0, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' });
      rec.burst(Fd, x + fwdx * 1.4, 1.1, z + fwdz * 1.4, { color: 0xfff2c4, count: 22, speed: 4.4, up: 2.6, size: 0.32, life: 0.6, tex: 'star_06' });
      /* v151(#66734): 이펙트 팩 총동원 — 플레어 섬광·마법진 룬·스파크·별가루 추가층 */
      rec.burst(Fd, x, 0.5, z, { color: 0xfff4c2, count: 12, speed: 3.2, up: 1.4, size: 0.5, life: 0.6, tex: 'flare_01' });
      rec.burst(Fd, x, 2.2, z, { color: rec.accent, count: 8, speed: 1.2, up: 3.4, size: 0.42, life: 0.7, tex: 'magic_01' });
      rec.burst(Fd, x, 3.0, z, { color: 0xffe9a8, count: 10, speed: 2.4, up: 2.0, size: 0.3, life: 0.65, tex: 'spark_01' });
    }
    /* v151: 임팩트 뒤 후속 카메라 펀치(0.10s) — 다층 펀치감 */
    if (rec.later) rec.later(0.10, function () { try { Fd.kick = Math.max(Fd.kick || 0, 0.65); } catch (e) {} });
    /* 묵직한 타격 사운드 */
    sfx('hit', true, 3, 'flesh', 3);
    sfx('thud');
    setOverlayClass('v148-impact', true);
    setOverlayClass('v148-recovery', false);
    /* 불티가 서서히 흩어지는 여운 3파 (0.62 / 0.78 / 0.92s) */
    if (rec.burst && rec.later) {
      var emberFx = ['star_08', 'star_05', 'magic_02', 'trace_01'];
      var ember = function (k) {
        return function () {
          try { rec.burst(rec.Fd, x + (k - 1) * 0.7, 1.0 + k * 0.45, z + (k % 2 ? 0.3 : -0.3), { color: 0xffe9a8, count: 10, speed: 1.5, up: 2.6, size: 0.26, life: 0.55, tex: emberFx[k % emberFx.length] }); } catch (e) {}
        };
      };
      rec.later(0.62, ember(0)); rec.later(0.70, ember(3)); rec.later(0.78, ember(1)); rec.later(0.92, ember(2));
    }
  }

  function land(rec) {
    var Fd = rec.Fd, h = rec.h, def = rec.def || {};
    rec.phase = 'hitstop';
    /* 착지 멋짐 포즈 홀드 — 클래스별 Block / Spellcast_Raise / Cheer (클립 끝 프레임에서 clamp 정지) */
    var pose = rec.poseClip;
    if (!(h.acts && h.acts[pose])) pose = def.motion || 'Cheer';
    if (rec.applyMotion) rec.applyMotion(h, pose, 0.55);
    try { h._atkT = Math.max(h._atkT || 0, TL.total - TL.landAt + 0.05); } catch (e) {}
    Fd.heroSquash = Math.max(Fd.heroSquash || 0, 1.0); Fd.heroSquashDir = -1;
    try { if (Fd.fx && Fd.fx.burst) Fd.fx.burst(rec.x, 0.12, rec.z, { color: 0xf2e7cf, count: 10, speed: 2.0, up: 0.7, size: 0.3, life: 0.45, tex: 'smoke_03' }); } catch (e) {}
    /* v152: 착지 먼지 — 각진 로우폴리 연기 퍼프 */
    try { var LPl = lowPoly(); if (LPl && Fd.scene) { LPl.attach(Fd.scene); var sml = LPl.smoke({ x: rec.x, y: 0.15, z: rec.z }, { count: 5, size: 0.55, spread: 1.0, power: 0.9, life: 0.55, colors: [0xf2e7cf, 0xd8cbb0] }) | 0; if (rec._lp) rec._lp.smoke += sml; } } catch (e) {}
    sfx('whoosh', 0, '');
    setOverlayClass('v148-impact', false);
    setOverlayClass('v148-recovery', true);
  }

  function finish(rec, aborted) {
    if (!rec || rec.done) return;
    rec.done = true; rec.phase = 'done';
    var Fd = rec.Fd, h = rec.h;
    try { if (Fd._v148Ult === rec) Fd._v148Ult = null; } catch (e) {}
    if (U.active === rec) U.active = null;
    try { Fd.camDist = rec.zoomPrev; } catch (e) {}
    try { if (h) { h._atkT = 0; if (typeof h.play === 'function') h.play('Idle', 1); } } catch (e) {}
    for (var i = 0; i < rec.extras.length; i++) removeExtra(rec.extras[i]);
    rec.extras.length = 0;
    removeMotes(rec);
    clearOverlay();
    U.lastFinished = { cls: rec.cls, ko: rec.ko, t: aborted ? +rec.t.toFixed(3) : TL.total, aborted: !!aborted, stats: { impacts: rec.stats.impacts, extras: rec.stats.extras, strikes: rec.stats.strikes, lp: rec._lp || null } };
    U.playsDone = (U.playsDone || 0) + 1;
  }

  /* V143S.castUlt → 여기로 연출 전체를 위임 */
  U.begin = function (o) {
    o = o || {};
    var Fd = o.Fd, h = o.hero;
    if (!Fd || !h) return null;
    if (U.active) { try { finish(U.active, true); } catch (e) {} }
    var cls = o.cls || 'knight';
    var cfg = CLS_CFG[cls] || CLS_CFG.knight;
    var def = o.def || {};
    var reduced = !!o.reduced;
    var prev = Fd.camDist;
    var base = (prev == null) ? 13.6 : prev;
    var z0 = Math.max(3.5, base * TL.zoomIn);
    var rec = {
      cls: cls, ko: def.ko || cfg.title, def: def, Fd: Fd, h: h,
      x: o.x || 0, z: o.z || 0, facing: o.facing || 0,
      color: o.color != null ? o.color : cfg.accent, accent: cfg.accent, pal: o.pal || 'impact_amber',
      reduced: reduced, heroKnight: (cls === 'knight' || cls === 'paladin'),
      weaponKey: o.weaponKey || '',
      wave: o.wave || null, sak: o.sak || null, burst: o.burst || null, floatTxt: o.floatTxt || null,
      ultOverlay: o.ultOverlay || null, applyMotion: o.applyMotion || null, later: o.later || null,
      t: 0, phase: 'anticipation', trauma: 0,
      zoomPrev: prev, zoomBase: base, zoom0: z0,
      jumpH: cfg.jump, poseClip: cfg.pose,
      extras: [], motes: [], ev: {}, done: false,
      stats: { impacts: 0, extras: 0, strikes: 0 }
    };
    /* 카메라 즉시 줌인(-12%) — 전조 시작부터 당겨진 채로, FOV 는 applyFrame 이 추가로 당긴다 */
    try { Fd.camDist = z0; } catch (e) {}
    try { Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.26); } catch (e) {}
    try { Fd.invulnT = Math.max(Fd.invulnT || 0, TL.total); } catch (e) {}
    try { Fd.hitstop = Math.max(Fd.hitstop || 0, TL.hitstop); } catch (e) {}
    try { Fd.flashI = Math.max(Fd.flashI || 0, 0.35); } catch (e) {}
    try { Fd.kick = Math.max(Fd.kick || 0, 0.5); } catch (e) {}
    try { Fd.heroSquash = Math.max(Fd.heroSquash || 0, 0.75); Fd.heroSquashDir = -1; } catch (e) {}
    try { h._atkT = Math.max(h._atkT || 0, TL.total + 0.04); } catch (e) {}
    if (rec.applyMotion) rec.applyMotion(h, def.motion || '1H_Melee_Attack_Chop', 0.7);
    if (rec.ultOverlay) rec.ultOverlay(def, cls);
    setOverlayClass('v148-cine', true); setOverlayClass('v148-impact', false); setOverlayClass('v148-recovery', false);
    /* 1차 파동은 기존처럼 즉시 등록(피해 응답성 유지) — 2·3차는 임팩트 프레임(0.38s)에 */
    if (rec.wave) { try { rec.wave(0); } catch (e) {} }
    /* 전조 수렴 오라(Sakuga·히어로 추적) + 3D 수렴 입자 + 짧은 차징 사운드 */
    if (rec.sak) rec.sak({ fx: 'charge_aura', x: rec.x, y: 1.15, z: rec.z, pal: rec.pal, size: 3.8, loop: true, dur: 0.4, fade: true, follow: Fd.player });
    spawnMotes(rec);
    /* v152: 전조(0.38s) — 3D 다면체 빛기둥이 발밑에서 차오르고, 각진 불티가 튀어 오른다 (평면 스프라이트 대신) */
    try {
      var LPb = lowPoly();
      if (LPb && Fd.scene) {
        LPb.attach(Fd.scene);
        var th0 = lpTheme(cls), TH0 = (LPb.THEMES && LPb.THEMES[th0]) || null, cols0 = (TH0 && TH0.colors) || [cfg.accent, 0xffffff];
        rec._lp = { theme: th0, pillar: 0, sparks: 0, spikes: 0, smoke: 0 };
        var pv = LPb.pillar({ x: rec.x, y: 0.05, z: rec.z }, { radius: 0.78, height: rec.jumpH + 1.6, life: TL.impactAt + 0.08, color: cfg.accent, color2: 0xffffff, opacity: 0.72, segments: 7, spin: 0.85 });
        if (pv) rec._lp.pillar++;
        rec._lp.sparks += LPb.sparks({ x: rec.x, y: 0.3, z: rec.z }, { count: 10, size: 0.13, power: 0.55, speed: 0.7, life: 0.7, spread: 0.9, colors: cols0 }) | 0;
      }
    } catch (e) {}
    sfx('spell');
    try { Fd._v148Ult = rec; } catch (e) {}
    U.active = rec;
    U.plays = (U.plays || 0) + 1;
    return rec;
  };

  /* V143S.tick → 매 프레임 (U.hold=true 면 rAF 자동 진행을 멈춘다 — 캡처·검증용) */
  U.hold = false;
  U._advanceTo = function (t) {
    var rec = U.active; if (!rec) return null;
    var guard = 0;
    while (U.active === rec && !rec.done && rec.t < t && guard++ < 600) U.update(1 / 60);
    return U.status();
  };
  U.update = function (dt) {
    var rec = U.active;
    if (!rec || rec.done) return;
    dt = Math.min(0.06, Math.max(0, +dt || 0));
    if (D.app && D.app.mode && D.app.mode !== 'field') { finish(rec, true); return; }
    var Fd = rec.Fd;
    /* trauma 1→0 선형 감쇠 → 진폭은 trauma² (이벤트보다 먼저 감쇠해야 임팩트 프레임에서 정확히 1) */
    if (rec.trauma > 0) rec.trauma = Math.max(0, rec.trauma - dt / TL.shakeDur);
    rec.t += dt;
    var t = rec.t;
    if (!rec.ev.windup && t >= TL.windupMotionAt) { rec.ev.windup = true; try { windup(rec); } catch (e) {} }
    if (!rec.ev.impact && t >= TL.impactAt) { rec.ev.impact = true; try { impact(rec); } catch (e) {} }
    if (!rec.ev.land && t >= TL.landAt) { rec.ev.land = true; try { land(rec); } catch (e) {} }
    /* 카메라 부드러운 원복 (0.53 → 0.93s) 후 정확히 원래 값으로 */
    if (t >= TL.zoomBackStart && t < TL.zoomBackEnd) {
      var u = (t - TL.zoomBackStart) / (TL.zoomBackEnd - TL.zoomBackStart);
      var target = (rec.zoomPrev == null) ? rec.zoomBase : rec.zoomPrev;
      try { Fd.camDist = lerp(rec.zoom0, target, smooth(u)); } catch (e) {}
    } else if (!rec.ev.zoomDone && t >= TL.zoomBackEnd) {
      rec.ev.zoomDone = true;
      try { Fd.camDist = rec.zoomPrev; } catch (e) {}
    }
    try { updateExtras(rec, dt); } catch (e) {}
    try { updateMotes(rec); } catch (e) {}
    rec.phase = U.phaseAt(t);
    if (t >= TL.total) finish(rec, false);
  };

  /* W.updateField 래핑 — 월드 카메라/히어로 갱신 직후, 렌더 직전에 3D 포즈·카메라를 얹는다 */
  function applyFrame(rec) {
    var Fd = rec.Fd; if (!Fd) return;
    var h = rec.h;
    if (h && h.group) {
      var p = U.poseAt(rec.t, rec.jumpH, rec.reduced);
      try {
        var g = h.group;
        /* v151(#66734): 프레임 누적 방지 — 월드 루프가 매 프레임 그룹을 리셋하지 않는 경로에서도 poseAt 이 절대 포즈가 되도록
           직전에 내가 얹은 값이 그대로 남아 있으면 기준값으로 되돌린 뒤 다시 얹는다(정상 월드 루프에서는 매 프레임 리셋되므로 no-op) */
        if (rec._posePrev && g.position.y === rec._posePrev.y && g.scale.x === rec._posePrev.sx && g.scale.y === rec._posePrev.sy && g.scale.z === rec._posePrev.sz && g.rotation.x === rec._posePrev.rx) {
          g.position.y = rec._poseBase.y; g.scale.x = rec._poseBase.sx; g.scale.y = rec._poseBase.sy; g.scale.z = rec._poseBase.sz; g.rotation.x = rec._poseBase.rx;
        }
        rec._poseBase = { y: g.position.y, sx: g.scale.x, sy: g.scale.y, sz: g.scale.z, rx: g.rotation.x };
        h.group.position.y += p.lift;
        h.group.scale.x *= p.sx; h.group.scale.y *= p.sy; h.group.scale.z *= p.sx;
        h.group.rotation.x += p.lean;
        rec._posePrev = { y: g.position.y, sx: g.scale.x, sy: g.scale.y, sz: g.scale.z, rx: g.rotation.x };
        if (h.group.visible === false) h.group.visible = true;   /* 무적 깜빡임으로 영웅이 사라지지 않게 */
      } catch (e) {}
    }
    var cam = Fd.cam;
    if (cam) {
      try {
        var nf = baseFov() - TL.fovKick * U.fovK(rec.t);
        if (Math.abs((cam.fov || 0) - nf) > 0.01) { cam.fov = nf; if (cam.updateProjectionMatrix) cam.updateProjectionMatrix(); }
      } catch (e) {}
      var sh = U.shakeAt(rec);
      if (sh.amp > 0 && cam.quaternion && window.THREE && typeof window.THREE.Euler === 'function') {
        try {
          if (!_eul) _eul = new window.THREE.Euler(0, 0, 0, 'YXZ');
          _eul.setFromQuaternion(cam.quaternion, 'YXZ');
          _eul.y += sh.yaw; _eul.x += sh.pitch;    /* Roll(e.z) 은 건드리지 않는다 */
          cam.quaternion.setFromEuler(_eul);
          if (cam.updateMatrixWorld) cam.updateMatrixWorld();
        } catch (e) {}
      }
    }
  }
  var _eul = null;
  try {
    if (W.updateField && !W.updateField._v148ult) {
      var _uf = W.updateField;
      W.updateField = function () {
        var r = _uf.apply(this, arguments);
        try { if (U.active && !U.active.done) applyFrame(U.active); } catch (e) {}
        return r;
      };
      W.updateField._v148ult = true;
    }
  } catch (e) {}

  U.cancel = function () { if (U.active) finish(U.active, true); };
  U.status = function () {
    var r = U.active;
    if (!r) return { active: false, plays: U.plays || 0, done: U.playsDone || 0, last: U.lastFinished || null };
    return {
      active: true, cls: r.cls, ko: r.ko, t: +r.t.toFixed(3), phase: r.phase, trauma: +r.trauma.toFixed(3),
      lift: +U.poseAt(r.t, r.jumpH, r.reduced).lift.toFixed(2), zoom: +(+r.Fd.camDist || r.zoom0).toFixed(3), jumpH: r.jumpH, pose: r.poseClip,
      extras: r.extras.length, motes: r.motes.length, lp: r._lp || null, stats: { impacts: r.stats.impacts, extras: r.stats.extras, strikes: r.stats.strikes, lp: r._lp || null },
      plays: U.plays || 0, done: U.playsDone || 0
    };
  };
  try { window.FANTASY = window.FANTASY || {}; window.FANTASY.api = window.FANTASY.api || {}; window.FANTASY.api.v148ult = U.status; } catch (e) {}

  /* ================================================================ 4) HUD 보조 — 상단 HP/MP 바를 '광장' 알약 바로 아래로 (실측 top) */
  var lastHpTop = -1;
  function syncHudTop() {
    try {
      var b = document.body;
      if (!b || !b.classList || !(b.classList.contains('mode-field') || b.classList.contains('mode-dungeon'))) return;
      var col = document.querySelector('#hudTL .v9-tl-col'); if (!col) return;
      if (!b.classList.contains('chips-collapsed')) return;   /* 펼침에서는 카드 안 2행(정적 배치) — CSS 담당 */
      var r = col.getBoundingClientRect(); if (!(r.height > 1)) return;
      var top = Math.round(r.bottom + 4);
      if (top !== lastHpTop) { lastHpTop = top; document.documentElement.style.setProperty('--v148-hp-top', top + 'px'); }
    } catch (e) {}
  }
  U.syncHudTop = syncHudTop;
  try {
    if (document.addEventListener) {
      document.addEventListener('click', function (e) { try { if (e.target && e.target.closest && e.target.closest('#chipsToggle')) setTimeout(syncHudTop, 80); } catch (er) {} }, true);
      document.addEventListener('DOMContentLoaded', function () { syncHudTop(); setTimeout(syncHudTop, 500); });
    }
    if (window.addEventListener) window.addEventListener('resize', function () { setTimeout(syncHudTop, 60); });
  } catch (e) {}
  if (typeof setInterval === 'function') setInterval(syncHudTop, 180);
  setTimeout(syncHudTop, 400); setTimeout(syncHudTop, 1200); setTimeout(syncHudTop, 2400);

})(window.CPL);
