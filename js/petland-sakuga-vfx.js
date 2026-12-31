/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.20(?v=54) — Sakuga HD 애니 셀 전투 VFX 71종 (Anime Combat VFX — Sakuga Hit & Slash Kit v1.0)
   17 효과 × 4~5 색 = 71개 스프라이트 시트(24fps 플립북) · 경량 빌보드 재생기
   API: CPL.Sakuga.play(scene, effect, { x,y,z, pal, size, flip, rot, speed, opacity })
        CPL.Sakuga.hit(scene, x, y, z, { crit, heavy, pal })  · slash(scene, kind, x, y, z, face, { pal, size })
    필드 · 던전 · 몬스터 웨이브! · 팡팡 러시!에서 단순 흰 부채꼴/원형 플래시를 1:1 대체한다. */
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
const _tex = {};
function baseTex(sheet){
  if (_tex[sheet]) return _tex[sheet];
  const t = new THREE.TextureLoader().load(BASE + sheet); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; t.needsUpdate = true;
  _tex[sheet] = t; return t;
}
function metaFor(effect, pal){ const id = effect + '__' + normPal(pal); return META[id] ? { id: id, m: META[id] } : null; }
const SAK = D.Sakuga = window.Sakuga = { effect: [], cap: 30, loadedSheets: 0, total: Object.keys(META).length, META: META, plays: 0 };
/* v149: 저사양/저FPS 시 Sakuga 동시 효과 수 상한 50% 캡 (30→15) — 타격 순간의 핵심 이펙트는 그대로 유지 */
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
/* v59 (?v=59 #51128): 공격 방향 ↔ 이펙트 방향 1:1 — 스프라이트 원화가 향하는 로컬 각도(rad, +X=0, CCW) */
const AIM = { slash_horizontal: 0, thrust_pierce: 0, slash_cross: Math.PI / 4, slash_rising: Math.PI / 2, slash_overhead: -Math.PI / 2, dash_burst: 0 };
const _sv0 = new THREE.Vector3(), _sv1 = new THREE.Vector3();
/* 월드 방향(dx,dz)을 활성 카메라 화면 각도(rad, 오른쪽=0, CCW, NDC y 위)로 투영 */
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
let _raf = null, _last = 0;
/* v67(#52209): 프레임 UV 오프셋 — 반 텍셀 안쪽 블리드 가드(insetU) 포함 */
function frameOffset(e, fr){ const base = fr * e.spanU; return e.mirror ? base + e.spanU - e.insetU : base + e.insetU; }
function kick(){ if (_raf) return; _last = (typeof performance !== 'undefined' ? performance.now() : Date.now()); _raf = requestAnimationFrame(step); }
function step(ts){
  /* v149: 백그라운드 탭 — Sakuga rAF 정지(불필요한 플립북·텍스처 갱신 0). 복귀 시 visibilitychange 가 재개 */
  if (typeof document !== 'undefined' && document.hidden) { _raf = null; return; }
  const dt = Math.min(0.05, Math.max(0.001, (ts - _last) / 1000)); _last = ts;
  const arr = SAK.effect; let alive = 0;
  for (let i = arr.length - 1; i >= 0; i--) {
    const e = arr[i]; e.t += dt;
    const fr = Math.floor(e.t * e.fps * e.speed);
    if (e.loop && e.t < e.dur) { e.map.offset.x = frameOffset(e, fr % e.frames); if (e.glowMap) e.glowMap.offset.x = e.map.offset.x; if (e.rimMap) e.rimMap.offset.x = e.map.offset.x; if (e.follow) { e.sprite.position.set(e.follow.x, e.y, e.follow.z); if (e.glowSp) e.glowSp.position.copy(e.sprite.position); if (e.rimSp) e.rimSp.position.copy(e.sprite.position); } alive++; continue; }
    if (fr >= e.frames || e.t >= e.dur) {
      try { if (e.scene) e.scene.remove(e.sprite); e.mat.dispose(); e.map.dispose(); } catch (er) {}
      try { if (e.glowSp && e.scene) e.scene.remove(e.glowSp); if (e.glowMat) e.glowMat.dispose(); if (e.glowMap) e.glowMap.dispose(); } catch (er) {}
      try { if (e.rimSp && e.scene) e.scene.remove(e.rimSp); if (e.rimMat) e.rimMat.dispose(); if (e.rimMap) e.rimMap.dispose(); } catch (er) {}
      arr.splice(i, 1); continue;
    }
    alive++;
    e.map.offset.x = frameOffset(e, fr);
    const u = e.t / e.dur;
    if (e.fade && u > 0.6) { const fo = Math.max(0, 1 - (u - 0.6) / 0.4); e.mat.opacity = e.opacity * fo; if (e.glowMat) e.glowMat.opacity = e.glowOp * fo; if (e.rimMat) e.rimMat.opacity = e.rimOp * fo; }
    if (e.rise) { e.sprite.position.y = e.y + e.rise * u; if (e.glowSp) e.glowSp.position.y = e.sprite.position.y; if (e.rimSp) e.rimSp.position.y = e.sprite.position.y; }
    if (e.rot) { e.mat.rotation = e.rot0 + e.rot * u; if (e.glowMat) e.glowMat.rotation = e.mat.rotation; if (e.rimMat) e.rimMat.rotation = e.mat.rotation; }
    if (e.grow) { const s = e.size * (1 + e.grow * u); e.sprite.scale.set(s * e.aspect, s, 1); if (e.glowSp) e.glowSp.scale.set(s * e.aspect * 1.18, s * 1.18, 1); if (e.rimSp) e.rimSp.scale.set(s * e.aspect * 1.12, s * 1.12, 1); }
    if (e.glowMap) e.glowMap.offset.x = e.map.offset.x;
    if (e.rimMap) e.rimMap.offset.x = e.map.offset.x;
  }
  if (alive > 0) _raf = requestAnimationFrame(step); else _raf = null;
}
SAK._step = step; SAK._kick = kick;
try { if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function(){ if (!document.hidden && SAK.effect.length) kick(); }); } catch (e) {}
/* 핵심 재생: scene 에 Sprite(빌보드) 1장을 만들고 24fps 플립북으로 재생 */
SAK.play = function(scene, effect, o){
  try {
    if (!scene || !window.THREE) return null;
    o = o || {};
    const pal = o.pal || (effect.indexOf('dust') >= 0 || effect === 'ground_slam' ? 'stone_dust' : 'impact_amber');
    let hit = metaFor(effect, pal);
    if (!hit) { hit = metaFor(effect, 'impact_amber') || metaFor(effect, 'stone_dust') || metaFor(effect, 'azure_steel'); }
    if (!hit) return null;
    const m = hit.m; const [, , , fw, fh, frames, fps, loop, sheet] = m;
    while (SAK.effect.length >= sakCap()) {
      const q = SAK.effect.shift(); try { if (q.scene) q.scene.remove(q.sprite); q.mat.dispose(); q.map.dispose(); } catch (er) {}
      try { if (q.glowSp && q.scene) q.scene.remove(q.glowSp); if (q.glowMat) q.glowMat.dispose(); if (q.glowMap) q.glowMap.dispose(); } catch (er) {}
      try { if (q.rimSp && q.scene) q.scene.remove(q.rimSp); if (q.rimMat) q.rimMat.dispose(); if (q.rimMap) q.rimMap.dispose(); } catch (er) {}
    }
    const bt = baseTex(sheet); if (!bt._sakHooked) { bt._sakHooked = true; bt.onUpdate = function(){ SAK.loadedSheets = 0; for (const k in _tex) { const tt = _tex[k]; if (tt.image && tt.image.width) SAK.loadedSheets++; } }; }
    /* v59: dir(월드 yaw = atan2(dx,dz)) + cam 이 오면 공격 방향을 화면 각도로 투영해 스프라이트를 1:1 회전.
       r149 Sprite 는 scale 이 length() 라 음수 scale 좌우반전이 먹지 않으므로, 반전은 텍스처 UV(repeat.x<0)로 처리한다. */
    let _mirror = !!o.flip, _rot0 = o.rot || 0, _phi = null, _aim = null, _wdir = null;
    if (o.dir != null && o.cam && AIM[effect] != null) {
      const _cy = o.y != null ? o.y : 1.0; const _cd = +o.dir;
      const _p = screenAngle(o.cam, o.x || 0, _cy, o.z || 0, Math.sin(_cd), Math.cos(_cd));
      if (_p != null) { _aim = AIM[effect]; _phi = _p; _wdir = _cd; _mirror = o.flip != null ? !!o.flip : (Math.cos(_p) < 0); _rot0 = _mirror ? (_p - Math.PI + _aim) : (_p - _aim); }
    }
    const _spanU = 1 / frames, _insetU = Math.min(0.25 * _spanU, 0.5 / (Math.max(1, fw) * frames)), _stepU = _spanU - 2 * _insetU;
    const map = bt.clone(); map.needsUpdate = true; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; map.repeat.set(_mirror ? -_stepU : _stepU, 1); map.offset.set(_mirror ? _spanU - _insetU : _insetU, 0);
    const mat = new THREE.SpriteMaterial({ map: map, transparent: true, opacity: o.opacity != null ? o.opacity : 1, depthWrite: false, depthTest: o.depthTest !== false, toneMapped: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    /* v82: 명도 부스트(o.bright) — toneMapped:false 라 1을 넘는 색이 그대로 더 밝게 더해진다 (어두운 바닥 보정) */
    const _bright = o.bright != null ? Math.max(0.5, Math.min(2.4, +o.bright || 1)) : 1;
    if (_bright !== 1) mat.color.setRGB(_bright, _bright, _bright);
    const sp = new THREE.Sprite(mat);
    const size = o.size || 2.4; const aspect = fw / Math.max(1, fh);
    sp.scale.set(size * aspect, size, 1);
    /* v67(#52209): 바닥 파묻힘 가드 — 스프라이트 최하단이 지면(y=0) 아래로 내려가지 않게 최소 Y 보정 */
    const _rawY = o.y != null ? o.y : 1.0; const _minY = size * 0.5 + 0.04; const _y = Math.max(_rawY, _minY);
    sp.position.set(o.x || 0, _y, o.z || 0);
    sp.renderOrder = o.renderOrder != null ? o.renderOrder : 5;
    mat.rotation = _rot0;
    scene.add(sp);
    /* v82: 광휘(o.glow) — 같은 프레임을 1.18배 Additive로 한 겹 더 깔아 어두운 바닥·모래 위에서도 실루엣이 산다 */
    let _glowSp = null, _glowMat = null, _glowMap = null; const _glowOp = o.glow != null ? Math.max(0, Math.min(1, +o.glow || 0)) : 0;
    if (_glowOp > 0) {
      _glowMap = bt.clone(); _glowMap.needsUpdate = true; _glowMap.wrapS = _glowMap.wrapT = THREE.ClampToEdgeWrapping; _glowMap.repeat.copy(map.repeat); _glowMap.offset.copy(map.offset);
      _glowMat = new THREE.SpriteMaterial({ map: _glowMap, color: o.glowColor != null ? o.glowColor : ((_bright > 1 ? 1.0 : _bright)), transparent: true, opacity: _glowOp * (o.opacity != null ? o.opacity : 1), depthWrite: false, depthTest: o.depthTest !== false, toneMapped: false, blending: THREE.AdditiveBlending });
      _glowSp = new THREE.Sprite(_glowMat); _glowSp.scale.set(size * aspect * 1.18, size * 1.18, 1); _glowSp.position.copy(sp.position); _glowSp.renderOrder = sp.renderOrder - 0.5; _glowMat.rotation = _rot0; scene.add(_glowSp);
    }
    /* v83: 테두리 대비(o.rim) — 같은 프레임을 1.12배로 뒤에 깔아 어두운 외곽선을 만든다. 밝은 바닥(사막·설원·하늘섬)에서 흰 클리핑 없이 실루엣이 살아난다 */
    let _rimSp = null, _rimMat = null, _rimMap = null; const _rimOp = o.rim != null ? Math.max(0, Math.min(1, +o.rim || 0)) : 0;
    if (_rimOp > 0) {
      _rimMap = bt.clone(); _rimMap.needsUpdate = true; _rimMap.wrapS = _rimMap.wrapT = THREE.ClampToEdgeWrapping; _rimMap.repeat.copy(map.repeat); _rimMap.offset.copy(map.offset);
      const _rc = new THREE.Color(o.rimColor != null ? o.rimColor : 0x0e2a4d);
      _rimMat = new THREE.SpriteMaterial({ map: _rimMap, color: _rc, transparent: true, opacity: _rimOp * (o.opacity != null ? o.opacity : 1), depthWrite: false, depthTest: o.depthTest !== false, toneMapped: false, blending: THREE.NormalBlending });
      _rimSp = new THREE.Sprite(_rimMat); _rimSp.scale.set(size * aspect * 1.12, size * 1.12, 1); _rimSp.position.copy(sp.position); _rimSp.renderOrder = sp.renderOrder - 0.75; _rimMat.rotation = _rot0; scene.add(_rimSp);
    }
    const dur = o.dur || (loop ? 1.0 : Math.max(0.08, (frames / Math.max(1, fps)) / (o.speed || 1)));
    SAK.effect.push({ scene: scene, sprite: sp, mat: mat, map: map, glowSp: _glowSp, glowMat: _glowMat, glowMap: _glowMap, glowOp: _glowOp, rimSp: _rimSp, rimMat: _rimMat, rimMap: _rimMap, rimOp: _rimOp, t: 0, fps: fps || 24, speed: o.speed || 1, frames: frames, dur: dur, loop: !!loop && o.loop !== false, opacity: mat.opacity, fade: o.fade !== false, rise: o.rise || 0, rot: o.spin || 0, rot0: _rot0, grow: o.grow || 0, size: size, aspect: aspect, flip: _mirror, mirror: _mirror, spanU: _spanU, insetU: _insetU, dirAngle: _phi, dirWorld: _wdir, aim: _aim, effect: effect, pal: normPal(pal), id: hit.id, x: o.x || 0, y: _y, z: o.z || 0, follow: o.follow || null });
    SAK.plays++; kick();
    return sp;
  } catch (e) { return null; }
};
SAK.remove = function(sprite){ if (!sprite) return false; for (let i = SAK.effect.length - 1; i >= 0; i--) { const e = SAK.effect[i]; if (e.sprite === sprite) { try { e.scene.remove(e.sprite); e.mat.dispose(); e.map.dispose(); } catch (er) {} try { if (e.glowSp && e.scene) e.scene.remove(e.glowSp); if (e.glowMat) e.glowMat.dispose(); if (e.glowMap) e.glowMap.dispose(); } catch (er) {} try { if (e.rimSp && e.scene) e.scene.remove(e.rimSp); if (e.rimMat) e.rimMat.dispose(); if (e.rimMap) e.rimMap.dispose(); } catch (er) {} SAK.effect.splice(i, 1); return true; } } try { if (sprite.parent) sprite.parent.remove(sprite); } catch (er) {} return false; };
SAK.stopAll = function(scene){ for (let i = SAK.effect.length - 1; i >= 0; i--) { const e = SAK.effect[i]; if (!scene || e.scene === scene) { try { e.scene.remove(e.sprite); e.mat.dispose(); e.map.dispose(); } catch (er) {} try { if (e.glowSp && e.scene) e.scene.remove(e.glowSp); if (e.glowMat) e.glowMat.dispose(); if (e.glowMap) e.glowMap.dispose(); } catch (er) {} try { if (e.rimSp && e.scene) e.scene.remove(e.rimSp); if (e.rimMat) e.rimMat.dispose(); if (e.rimMap) e.rimMap.dispose(); } catch (er) {} SAK.effect.splice(i, 1); } } };
/* 팔레트 매핑: 클래스·요소별 색 */
SAK.palForClass = function(cls){ return cls === 'barbarian' ? 'crimson_fury' : cls === 'mage' || cls === 'witch' ? 'void_violet' : cls === 'rogue' || cls === 'ninja' ? 'impact_amber' : cls === 'ranger' ? 'azure_steel' : cls === 'paladin' || cls === 'cleric' ? 'impact_amber' : cls === 'blackknight' || cls === 'vampire' ? 'void_violet' : 'azure_steel'; };
SAK.palForHex = function(hex){ try { const h = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#',''), 16); const r = (h >> 16) & 255, g = (h >> 8) & 255, b = h & 255; if (r > 200 && g > 150 && b < 140) return 'impact_amber'; if (r > 170 && g < 140) return 'crimson_fury'; if (b > 170 && r > 120 && g < 160) return 'void_violet'; if (b > 160) return 'azure_steel'; return 'impact_amber'; } catch (e) { return 'impact_amber'; } };
/* 공통 타격 헬퍼: crit → critical_hit, elite/boss → hit_spark_heavy, 그 외 hit_spark_light */
SAK.hit = function(scene, x, y, z, o){
  o = o || {};
  const pal = o.pal || 'impact_amber';
  const eff = o.crit ? 'critical_hit' : o.heavy ? 'hit_spark_heavy' : 'hit_spark_light';
  const size = o.crit ? (o.size || 2.6) : o.heavy ? (o.size || 2.0) : (o.size || 1.15);
  return SAK.play(scene, eff, { x: x, y: y != null ? y : 1.0, z: z, pal: pal, size: size, rot: (Math.random() - 0.5) * 0.5, flip: Math.random() < 0.5, bright: o.bright, glow: o.glow, rim: o.rim, rimColor: o.rimColor });
};
/* 검기 헬퍼: 방향(face)에 맞춰 빌보드 크기·좌우 반전 */
SAK.slash = function(scene, kind, x, y, z, face, o){
  o = o || {};
  const right = Math.cos(face || 0) >= 0;
  const eff = kind || 'slash_horizontal';
  const size = o.size || 2.6;
  return SAK.play(scene, eff, { x: x, y: y != null ? y : 1.05, z: z, pal: o.pal || 'azure_steel', size: size, flip: o.flip != null ? o.flip : !right, rot: o.rot || (eff === 'slash_horizontal' || eff === 'thrust_pierce' ? 0 : (right ? 0.12 : -0.12)), opacity: o.opacity, speed: o.speed, spin: o.spin, bright: o.bright, glow: o.glow, rim: o.rim, rimColor: o.rimColor });
};
D.FANTASY = D.FANTASY || {}; try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.sakugaState = function(){ return { active: SAK.effect.length, plays: SAK.plays, loadedSheets: SAK.loadedSheets, total: SAK.total, ids: SAK.effect.map(function(e){ return e.id; }) }; }; } catch (e) {}
})(window.CPL);
