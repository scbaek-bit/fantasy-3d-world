/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v168 — Sakuga 3D 전용 라우터 (2D 스프라이트시트 렌더러 폐지 · 2D Sprite 0)
   ────────────────────────────────────────────────────────────────────────────────
   v168: "왜 2d 효과 안걷어내 ㅡㅡ" — 이 파일은 더 이상 2D 빌보드(THREE.Sprite · SpriteMaterial · 스프라이트시트 텍스처)를
   한 장도 만들지 않는다. 기존 호출부(D.Sakuga.play / hit / slash)는 그대로 두고, 전부 LowPolyVFX 3D
   (초승달 리본 slashRibbon · 각진 파편 sparks · 연기 smoke · V144VFX.shockwave 3D 충격파)로 우회시킨다.
   META(78종 id 표)는 호환 데이터로만 남기며 텍스처 로드 0 · loadedSheets 0.
   API: CPL.Sakuga.play(scene, effect, {x,y,z,pal,size,dir,flip,rot}) → {played:1, v168:'3d', ...}
        CPL.Sakuga.hit(scene,x,y,z,{crit,heavy,pal,size}) · slash(...) · palForClass · palForHex · stopAll · remove
     · play() 반환은 3D 생성 기록 객체 — 화면에 추가된 오브젝트(Sprite)가 아니다. */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const BASE = 'assets/vfx/sakuga/';
/* id -> [category, effect, palette, frameW, frameH, frameCount, fps, loop(0/1), spritesheet] */
const META = {
'charge_aura__azure_steel':['power','charge_aura','azure_steel',192,192,12,24,1,'spritesheets/power/charge_aura/charge_aura__azure_steel.png'],
'charge_aura__crimson_fury':['power','charge_aura','crimson_fury',192,192,12,24,1,'spritesheets/power/charge_aura/charge_aura__crimson_fury.png'],
'charge_aura__impact_amber':['power','charge_aura','impact_amber',192,192,12,24,1,'spritesheets/power/charge_aura/charge_aura__impact_amber.png'],
'charge_aura__void_violet':['power','charge_aura','void_violet',192,192,12,24,1,'spritesheets/power/charge_aura/charge_aura__void_violet.png'],
'critical_hit__azure_steel':['hits','critical_hit','azure_steel',256,256,10,24,0,'spritesheets/hits/critical_hit/critical_hit__azure_steel.png'],
'critical_hit__crimson_fury':['hits','critical_hit','crimson_fury',256,256,10,24,0,'spritesheets/hits/critical_hit/critical_hit__crimson_fury.png'],
'critical_hit__impact_amber':['hits','critical_hit','impact_amber',256,256,10,24,0,'spritesheets/hits/critical_hit/critical_hit__impact_amber.png'],
'critical_hit__void_violet':['hits','critical_hit','void_violet',256,256,10,24,0,'spritesheets/hits/critical_hit/critical_hit__void_violet.png'],
'dash_burst__azure_steel':['movement','dash_burst','azure_steel',256,128,9,24,0,'spritesheets/movement/dash_burst/dash_burst__azure_steel.png'],
'dash_burst__crimson_fury':['movement','dash_burst','crimson_fury',256,128,9,24,0,'spritesheets/movement/dash_burst/dash_burst__crimson_fury.png'],
'dash_burst__impact_amber':['movement','dash_burst','impact_amber',256,128,9,24,0,'spritesheets/movement/dash_burst/dash_burst__impact_amber.png'],
'dash_burst__stone_dust':['movement','dash_burst','stone_dust',256,128,9,24,0,'spritesheets/movement/dash_burst/dash_burst__stone_dust.png'],
'dash_burst__void_violet':['movement','dash_burst','void_violet',256,128,9,24,0,'spritesheets/movement/dash_burst/dash_burst__void_violet.png'],
'ground_slam__azure_steel':['movement','ground_slam','azure_steel',256,128,10,24,0,'spritesheets/movement/ground_slam/ground_slam__azure_steel.png'],
'ground_slam__crimson_fury':['movement','ground_slam','crimson_fury',256,128,10,24,0,'spritesheets/movement/ground_slam/ground_slam__crimson_fury.png'],
'ground_slam__impact_amber':['movement','ground_slam','impact_amber',256,128,10,24,0,'spritesheets/movement/ground_slam/ground_slam__impact_amber.png'],
'ground_slam__stone_dust':['movement','ground_slam','stone_dust',256,128,10,24,0,'spritesheets/movement/ground_slam/ground_slam__stone_dust.png'],
'ground_slam__void_violet':['movement','ground_slam','void_violet',256,128,10,24,0,'spritesheets/movement/ground_slam/ground_slam__void_violet.png'],
'guard_break__azure_steel':['defense','guard_break','azure_steel',192,192,11,24,0,'spritesheets/defense/guard_break/guard_break__azure_steel.png'],
'guard_break__crimson_fury':['defense','guard_break','crimson_fury',192,192,11,24,0,'spritesheets/defense/guard_break/guard_break__crimson_fury.png'],
'guard_break__impact_amber':['defense','guard_break','impact_amber',192,192,11,24,0,'spritesheets/defense/guard_break/guard_break__impact_amber.png'],
'guard_break__void_violet':['defense','guard_break','void_violet',192,192,11,24,0,'spritesheets/defense/guard_break/guard_break__void_violet.png'],
'hit_spark_heavy__azure_steel':['hits','hit_spark_heavy','azure_steel',192,192,9,24,0,'spritesheets/hits/hit_spark_heavy/hit_spark_heavy__azure_steel.png'],
'hit_spark_heavy__crimson_fury':['hits','hit_spark_heavy','crimson_fury',192,192,9,24,0,'spritesheets/hits/hit_spark_heavy/hit_spark_heavy__crimson_fury.png'],
'hit_spark_heavy__impact_amber':['hits','hit_spark_heavy','impact_amber',192,192,9,24,0,'spritesheets/hits/hit_spark_heavy/hit_spark_heavy__impact_amber.png'],
'hit_spark_heavy__void_violet':['hits','hit_spark_heavy','void_violet',192,192,9,24,0,'spritesheets/hits/hit_spark_heavy/hit_spark_heavy__void_violet.png'],
'hit_spark_light__azure_steel':['hits','hit_spark_light','azure_steel',128,128,7,24,0,'spritesheets/hits/hit_spark_light/hit_spark_light__azure_steel.png'],
'hit_spark_light__crimson_fury':['hits','hit_spark_light','crimson_fury',128,128,7,24,0,'spritesheets/hits/hit_spark_light/hit_spark_light__crimson_fury.png'],
'hit_spark_light__impact_amber':['hits','hit_spark_light','impact_amber',128,128,7,24,0,'spritesheets/hits/hit_spark_light/hit_spark_light__impact_amber.png'],
'hit_spark_light__void_violet':['hits','hit_spark_light','void_violet',128,128,7,24,0,'spritesheets/hits/hit_spark_light/hit_spark_light__void_violet.png'],
'impact_splash__azure_steel':['hits','impact_splash','azure_steel',160,160,8,24,0,'spritesheets/hits/impact_splash/impact_splash__azure_steel.png'],
'impact_splash__crimson_fury':['hits','impact_splash','crimson_fury',160,160,8,24,0,'spritesheets/hits/impact_splash/impact_splash__crimson_fury.png'],
'impact_splash__impact_amber':['hits','impact_splash','impact_amber',160,160,8,24,0,'spritesheets/hits/impact_splash/impact_splash__impact_amber.png'],
'impact_splash__void_violet':['hits','impact_splash','void_violet',160,160,8,24,0,'spritesheets/hits/impact_splash/impact_splash__void_violet.png'],
'ko_finisher__azure_steel':['power','ko_finisher','azure_steel',256,256,12,24,0,'spritesheets/power/ko_finisher/ko_finisher__azure_steel.png'],
'ko_finisher__crimson_fury':['power','ko_finisher','crimson_fury',256,256,12,24,0,'spritesheets/power/ko_finisher/ko_finisher__crimson_fury.png'],
'ko_finisher__impact_amber':['power','ko_finisher','impact_amber',256,256,12,24,0,'spritesheets/power/ko_finisher/ko_finisher__impact_amber.png'],
'ko_finisher__void_violet':['power','ko_finisher','void_violet',256,256,12,24,0,'spritesheets/power/ko_finisher/ko_finisher__void_violet.png'],
'landing_dust__azure_steel':['movement','landing_dust','azure_steel',192,128,8,24,0,'spritesheets/movement/landing_dust/landing_dust__azure_steel.png'],
'landing_dust__crimson_fury':['movement','landing_dust','crimson_fury',192,128,8,24,0,'spritesheets/movement/landing_dust/landing_dust__crimson_fury.png'],
'landing_dust__impact_amber':['movement','landing_dust','impact_amber',192,128,8,24,0,'spritesheets/movement/landing_dust/landing_dust__impact_amber.png'],
'landing_dust__stone_dust':['movement','landing_dust','stone_dust',192,128,8,24,0,'spritesheets/movement/landing_dust/landing_dust__stone_dust.png'],
'landing_dust__void_violet':['movement','landing_dust','void_violet',192,128,8,24,0,'spritesheets/movement/landing_dust/landing_dust__void_violet.png'],
'parry_clash__azure_steel':['defense','parry_clash','azure_steel',160,160,6,24,0,'spritesheets/defense/parry_clash/parry_clash__azure_steel.png'],
'parry_clash__crimson_fury':['defense','parry_clash','crimson_fury',160,160,6,24,0,'spritesheets/defense/parry_clash/parry_clash__crimson_fury.png'],
'parry_clash__impact_amber':['defense','parry_clash','impact_amber',160,160,6,24,0,'spritesheets/defense/parry_clash/parry_clash__impact_amber.png'],
'parry_clash__void_violet':['defense','parry_clash','void_violet',160,160,6,24,0,'spritesheets/defense/parry_clash/parry_clash__void_violet.png'],
'slash_cross__azure_steel':['slashes','slash_cross','azure_steel',192,192,10,24,0,'spritesheets/slashes/slash_cross/slash_cross__azure_steel.png'],
'slash_cross__crimson_fury':['slashes','slash_cross','crimson_fury',192,192,10,24,0,'spritesheets/slashes/slash_cross/slash_cross__crimson_fury.png'],
'slash_cross__impact_amber':['slashes','slash_cross','impact_amber',192,192,10,24,0,'spritesheets/slashes/slash_cross/slash_cross__impact_amber.png'],
'slash_cross__void_violet':['slashes','slash_cross','void_violet',192,192,10,24,0,'spritesheets/slashes/slash_cross/slash_cross__void_violet.png'],
'slash_horizontal__azure_steel':['slashes','slash_horizontal','azure_steel',256,128,7,24,0,'spritesheets/slashes/slash_horizontal/slash_horizontal__azure_steel.png'],
'slash_horizontal__crimson_fury':['slashes','slash_horizontal','crimson_fury',256,128,7,24,0,'spritesheets/slashes/slash_horizontal/slash_horizontal__crimson_fury.png'],
'slash_horizontal__impact_amber':['slashes','slash_horizontal','impact_amber',256,128,7,24,0,'spritesheets/slashes/slash_horizontal/slash_horizontal__impact_amber.png'],
'slash_horizontal__void_violet':['slashes','slash_horizontal','void_violet',256,128,7,24,0,'spritesheets/slashes/slash_horizontal/slash_horizontal__void_violet.png'],
'slash_overhead__azure_steel':['slashes','slash_overhead','azure_steel',192,192,7,24,0,'spritesheets/slashes/slash_overhead/slash_overhead__azure_steel.png'],
'slash_overhead__crimson_fury':['slashes','slash_overhead','crimson_fury',192,192,7,24,0,'spritesheets/slashes/slash_overhead/slash_overhead__crimson_fury.png'],
'slash_overhead__impact_amber':['slashes','slash_overhead','impact_amber',192,192,7,24,0,'spritesheets/slashes/slash_overhead/slash_overhead__impact_amber.png'],
'slash_overhead__void_violet':['slashes','slash_overhead','void_violet',192,192,7,24,0,'spritesheets/slashes/slash_overhead/slash_overhead__void_violet.png'],
'slash_rising__azure_steel':['slashes','slash_rising','azure_steel',192,192,7,24,0,'spritesheets/slashes/slash_rising/slash_rising__azure_steel.png'],
'slash_rising__crimson_fury':['slashes','slash_rising','crimson_fury',192,192,7,24,0,'spritesheets/slashes/slash_rising/slash_rising__crimson_fury.png'],
'slash_rising__impact_amber':['slashes','slash_rising','impact_amber',192,192,7,24,0,'spritesheets/slashes/slash_rising/slash_rising__impact_amber.png'],
'slash_rising__void_violet':['slashes','slash_rising','void_violet',192,192,7,24,0,'spritesheets/slashes/slash_rising/slash_rising__void_violet.png'],
'slash_spin__azure_steel':['slashes','slash_spin','azure_steel',192,192,9,24,0,'spritesheets/slashes/slash_spin/slash_spin__azure_steel.png'],
'slash_spin__crimson_fury':['slashes','slash_spin','crimson_fury',192,192,9,24,0,'spritesheets/slashes/slash_spin/slash_spin__crimson_fury.png'],
'slash_spin__impact_amber':['slashes','slash_spin','impact_amber',192,192,9,24,0,'spritesheets/slashes/slash_spin/slash_spin__impact_amber.png'],
'slash_spin__void_violet':['slashes','slash_spin','void_violet',192,192,9,24,0,'spritesheets/slashes/slash_spin/slash_spin__void_violet.png'],
'thrust_pierce__azure_steel':['slashes','thrust_pierce','azure_steel',256,128,7,24,0,'spritesheets/slashes/thrust_pierce/thrust_pierce__azure_steel.png'],
'thrust_pierce__crimson_fury':['slashes','thrust_pierce','crimson_fury',256,128,7,24,0,'spritesheets/slashes/thrust_pierce/thrust_pierce__crimson_fury.png'],
'thrust_pierce__impact_amber':['slashes','thrust_pierce','impact_amber',256,128,7,24,0,'spritesheets/slashes/thrust_pierce/thrust_pierce__impact_amber.png'],
'thrust_pierce__void_violet':['slashes','thrust_pierce','void_violet',256,128,7,24,0,'spritesheets/slashes/thrust_pierce/thrust_pierce__void_violet.png']
};
const PAL_ALIAS = { azure:'azure_steel', steel:'azure_steel', blue:'azure_steel', crimson:'crimson_fury', red:'crimson_fury', fire:'crimson_fury', amber:'impact_amber', gold:'impact_amber', yellow:'impact_amber', violet:'void_violet', purple:'void_violet', void:'void_violet', dust:'stone_dust', stone:'stone_dust', stone_dust:'stone_dust' };
function normPal(p){ p = String(p || 'impact_amber').toLowerCase().replace(/[^a-z_]/g, ''); return PAL_ALIAS[p] || p; }
const SAK = D.Sakuga = window.Sakuga = { effect: [], cap: 30, loadedSheets: 0, total: Object.keys(META).length, META: META, plays: 0, played3d: 0 };
/* v149: 저사양/저FPS 시 Sakuga 동시 효과 수 상한 50% 캡 (30→15) — 카운터 계약 유지 */
function _sakLow(){
  try {
    const W = D.W || (window.CPL && window.CPL.W) || {};
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
  } catch (e) {}
  return false;
}
function sakCap(){ return _sakLow() ? Math.max(1, Math.ceil(SAK.cap * 0.5)) : SAK.cap; }
SAK.sakCap = sakCap; SAK._sakLow = _sakLow;
const AIM = { slash_horizontal: 0, thrust_pierce: 0, slash_cross: Math.PI / 4, slash_rising: Math.PI / 2, slash_overhead: -Math.PI / 2, dash_burst: 0 };
const _sv0 = new THREE.Vector3(), _sv1 = new THREE.Vector3();
function screenAngle(cam, x, y, z, dx, dz){
  try {
    if (!cam || !cam.isCamera) return null;
    _sv0.set(x, y, z).project(cam); _sv1.set(x + dx, y, z + dz).project(cam);
    const ex = _sv1.x - _sv0.x, ey = _sv1.y - _sv0.y;
    if (Math.abs(ex) + Math.abs(ey) < 1e-7) return null;
    return Math.atan2(ey, ex);
  } catch (e) { return null; }
}
SAK.AIM = AIM; SAK.screenAngle = screenAngle;
/* v168: 2D 플립북 렌더러·rAF·텍스처 로드 전면 폐지 — 남은 것은 3D 우회뿐이다 */
SAK._step = function(){}; SAK._kick = function(){};
const PAL_HEX = { azure_steel: 0x9fe8ff, impact_amber: 0xffd45e, crimson_fury: 0xff6a4a, void_violet: 0xc78bff, stone_dust: 0xd8c2a0 };
SAK.PAL_HEX = PAL_HEX;
const SLASH3D = { slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1 };
SAK.SLASH3D = SLASH3D;
SAK.events3d = [];
function _log3d(effect){ try { SAK.events3d.push(effect); if (SAK.events3d.length > 96) SAK.events3d.shift(); } catch (e) {} }
function _lp3(){ try { const L = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : (D && D.LowPolyVFX); if (!L || typeof L.slashRibbon !== 'function' || typeof L.sparks !== 'function' || typeof L.attach !== 'function') return null; return L; } catch (e) { return null; } }
function _v14(){ try { return (D.V144VFX && D.V144VFX.shockwave) ? D.V144VFX : null; } catch (e) { return null; } }
function _cl(v, a, b){ return v < a ? a : (v > b ? b : v); }
/* 핵심 재생(v168): 2D Sprite 대신 LowPolyVFX 3D 메시로 재생. 3D 엔진이 없으면 아무것도 그리지 않는다(2D 폴백 금지). */
SAK.play = function(scene, effect, o){
  try {
    if (!scene) return null;
    o = o || {};
    const pal = normPal(o.pal || (effect.indexOf('dust') >= 0 || effect === 'ground_slam' ? 'stone_dust' : 'impact_amber'));
    const col = PAL_HEX[pal] != null ? PAL_HEX[pal] : 0xffd45e;
    const x = +o.x || 0, y = o.y != null ? +o.y : 1.0, z = +o.z || 0;
    const size = Math.max(0.4, +o.size || 2.4);
    const LP = _lp3(), V14 = _v14();
    if (!LP) return null;                       /* 3D 미탑재: 2D 로 대체하지 않고 no-op */
    try { LP.attach(scene); } catch (e) {}
    const rec = { played: 1, v168: '3d', effect: effect, pal: pal, x: x, y: y, z: z };
    const dir = (o.dir != null ? +o.dir : 0) + (o.rot != null ? +o.rot : 0) + (o.flip ? Math.PI : 0);
    if (SLASH3D[effect]) {
      LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir, { radius: _cl(size * 0.42, 0.5, 4.5), width: _cl(size * 0.16, 0.25, 1.2), arc: (effect === 'slash_spin' || effect === 'slash_cross') ? 4.4 : 2.2, life: effect === 'slash_spin' ? 0.34 : 0.26, color: col, color2: 0xffffff, opacity: 0.82, spin: o.spin || 0 });
      try { LP.sparks({ x: x + Math.sin(dir) * size * 0.22, y: y, z: z + Math.cos(dir) * size * 0.22 }, { count: 4, size: 0.12, power: 0.95, life: 0.32, spread: 0.18, colors: [col, 0xffffff] }); } catch (e) {}
    } else if (effect === 'critical_hit' || effect === 'hit_spark_heavy' || effect === 'hit_spark_light' || effect === 'impact_splash') {
      const heavy = effect !== 'hit_spark_light';
      try { LP.sparks({ x: x, y: y, z: z }, { count: effect === 'impact_splash' ? 7 : (heavy ? 8 : 5), size: 0.16, power: heavy ? 1.2 : 1.05, life: 0.42, spread: 0.22, colors: [col, 0xffffff] }); } catch (e) {}
    } else if (effect === 'ground_slam' || effect === 'ko_finisher') {
      if (V14) { try { V14.shockwave(scene, x, z, { color: col, r0: 0.3, r1: Math.max(2.4, Math.min(6.5, size * 0.55)), life: 0.45, opacity: 0.85, y: 0.55 }); } catch (e) {} }
      try { LP.sparks({ x: x, y: Math.max(0.5, y * 0.5), z: z }, { count: effect === 'ko_finisher' ? 12 : 8, size: 0.17, power: 1.25, life: 0.5, spread: 0.3, colors: [col, 0xffffff] }); } catch (e) {}
      try { LP.smoke({ x: x, y: 0.25, z: z }, { count: 3, size: 0.34, power: 0.8, life: 0.75, spread: 0.3 }); } catch (e) {}
    } else if (effect === 'dash_burst' || effect === 'landing_dust' || effect === 'guard_break') {
      try { LP.smoke({ x: x, y: Math.min(0.3, Math.max(0.12, y * 0.4)), z: z }, { count: effect === 'guard_break' ? 5 : 4, size: 0.34, power: 0.85, life: 0.6, spread: 0.3, colors: [col, 0xf2e7cf] }); } catch (e) {}
      try { LP.sparks({ x: x, y: y, z: z }, { count: effect === 'guard_break' ? 7 : 4, size: 0.13, power: 0.9, life: 0.34, spread: 0.2, colors: [col, 0xffffff] }); } catch (e) {}
    } else if (effect === 'charge_aura') {
      try { LP.sparks({ x: x, y: y, z: z }, { count: 9, size: 0.15, power: 1.0, life: 0.5, spread: _cl(0.2 + size * 0.08, 0.2, 0.6), colors: [col, 0xffffff] }); } catch (e) {}
    } else {
      try { LP.sparks({ x: x, y: y, z: z }, { count: 5, size: 0.15, power: 1.05, life: 0.4, spread: 0.2, colors: [col, 0xffffff] }); } catch (e) {}
    }
    SAK.plays++; SAK.played3d++; _log3d(effect);
    return rec;
  } catch (e) { return null; }
};
SAK.remove = function(rec){ return false; };
SAK.stopAll = function(scene){ try { const LP = _lp3(); if (LP && typeof LP.clear === 'function') LP.clear(scene || undefined); } catch (e) {} };
/* 팔레트 매핑: 클래스·요소별 색 */
SAK.palForClass = function(cls){ return cls === 'barbarian' ? 'crimson_fury' : cls === 'mage' || cls === 'witch' ? 'void_violet' : cls === 'rogue' || cls === 'ninja' ? 'impact_amber' : cls === 'ranger' ? 'azure_steel' : cls === 'paladin' || cls === 'cleric' ? 'impact_amber' : cls === 'blackknight' || cls === 'vampire' ? 'void_violet' : 'azure_steel'; };
SAK.palForHex = function(hex){ try { const h = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#',''), 16); const r = (h >> 16) & 255, g = (h >> 8) & 255, b = h & 255; if (r > 200 && g > 150 && b < 140) return 'impact_amber'; if (r > 170 && g < 140) return 'crimson_fury'; if (b > 170 && r > 120 && g < 160) return 'void_violet'; if (b > 160) return 'azure_steel'; return 'impact_amber'; } catch (e) { return 'impact_amber'; } };
/* 공통 타격 헬퍼: crit → critical_hit, elite/boss → hit_spark_heavy, 그 외 hit_spark_light (전부 3D 불티) */
SAK.hit = function(scene, x, y, z, o){
  o = o || {};
  const pal = o.pal || 'impact_amber';
  const eff = o.crit ? 'critical_hit' : o.heavy ? 'hit_spark_heavy' : 'hit_spark_light';
  const size = o.crit ? (o.size || 2.6) : o.heavy ? (o.size || 2.0) : (o.size || 1.15);
  return SAK.play(scene, eff, { x: x, y: y != null ? y : 1.0, z: z, pal: pal, size: size });
};
/* 검기 헬퍼: 방향(face)에 맞춰 3D 리본 방향 */
SAK.slash = function(scene, kind, x, y, z, face, o){
  o = o || {};
  const right = Math.cos(face || 0) >= 0;
  const eff = kind || 'slash_horizontal';
  const size = o.size || 2.6;
  return SAK.play(scene, eff, { x: x, y: y != null ? y : 1.05, z: z, pal: o.pal || 'azure_steel', size: size, flip: o.flip != null ? o.flip : !right, rot: o.rot != null ? o.rot : (eff === 'slash_horizontal' || eff === 'thrust_pierce' ? 0 : (right ? 0.12 : -0.12)), dir: o.dir != null ? o.dir : (face || 0), spin: o.spin });
};
D.FANTASY = D.FANTASY || {}; try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.sakugaState = function(){ return { active: SAK.effect.length, plays: SAK.plays, played3d: SAK.played3d, loadedSheets: 0, total: SAK.total, ids: [] }; }; } catch (e) {}
})(window.CPL);
