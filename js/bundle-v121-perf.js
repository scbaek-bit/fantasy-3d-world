/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v121-perf.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 3개: petland-v121-monsters.js → petland-lowspec.js → petland-perf-hud.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/3] petland-v121-monsters.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v12.1 — Quaternius Ultimate Monsters (CC0 1.0) 50종 통합
   · 본게임 펫 24종 + 공룡 펫 6종 = 30종 모델 전면 교체 (ID·도감·세이브 100% 그대로, 3D 모델 매핑만 교체)
   · 모든 미니게임(야생 · 던전 · 결투장 · 팡팡 러시! · 몬스터 웨이브!) 몹/보스 + 설원 수호자 + 황금 레이드 슬라임 + 카페 유령 손님
   · 주인공(내 캐릭터 5클래스)만 사람/기사 모델 그대로 유지
   · 에셋: assets/models/monsters/{big,blob,flying}/*_lite.glb (100% *_lite.glb 로드 — 모바일 로딩/메모리 보호)
   · 스케일 기준: manifest.json targetHeight (big 2.2m · blob 펫 1.0m/몹 1.4m · flying 1.5m · 보스 2.8m) — 거대 보스(던전·서바이벌·러시)는 기존 연출 배율 유지
   · flying 은 bbox.min.y > 0 로 공중 높이가 구워져 있어 groundOffsetY 를 쓰지 않고(model.position.y = 0) 자연 부양 — 지면에 내려앉게 하려면 opt.ground=true
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, THREE = window.THREE;
if (!W || !THREE) return;

/* id: [category, nameKo, suggestedRole, targetHeight(m), suggestedScale, groundOffsetY, minX,minY,minZ, maxX,maxY,maxZ] */
const TABLE = {"big/alien":["big","빅 에일리언","mob",2.2,0.6202,0.0019,-2.325,-0.003,-0.665,2.325,3.543,0.823],"big/birb":["big","빅 버브","mob",2.2,0.6611,0.002,-2.325,-0.003,-0.649,2.325,3.325,1.001],"big/blue_demon":["big","블루 데몬","boss",2.8,0.9856,0.0069,-2.314,-0.007,-0.619,2.314,2.833,1.537],"big/bunny":["big","빅 바니","mob",2.2,0.6388,0.0026,-2.325,-0.004,-0.79,2.466,3.44,1.02],"big/cactoro":["big","빅 캑토로","mob",2.2,0.556,0.0017,-2.325,-0.003,-0.852,2.325,3.954,1.284],"big/demon":["big","레드 데몬","boss",2.8,0.8974,0.0135,-2.328,-0.015,-1.33,2.328,3.105,0.99],"big/dino":["big","빅 디노","mob",2.2,0.682,0.002,-2.325,-0.003,-0.875,2.325,3.223,1.044],"big/fish":["big","빅 피시","mob",2.2,0.5859,0.0018,-2.331,-0.003,-1.288,2.331,3.752,1.076],"big/frog":["big","빅 프로그","mob",2.2,0.8163,0.0122,-2.325,-0.015,-0.582,2.325,2.681,0.974],"big/monkroose":["big","몽크루스","mob",2.2,0.737,0.0022,-2.325,-0.003,-0.77,2.325,2.982,0.723],"big/mushroom_king":["big","머시룸 킹","boss",2.8,0.7758,0.0085,-2.324,-0.011,-0.877,2.324,3.598,1.179],"big/ninja":["big","빅 닌자","mob",2.2,0.7282,0.0102,-2.325,-0.014,-0.788,2.325,3.007,2.262],"big/orc":["big","빅 오크","mob",2.2,0.6856,0.0089,-2.363,-0.013,-0.723,2.322,3.195,1.148],"big/orc_skull":["big","오크 스컬","boss",2.8,0.8568,0.0111,-2.344,-0.013,-0.651,2.344,3.255,1.21],"big/tribal":["big","트라이벌","mob",2.2,0.5599,-0.0022,-2.325,0.004,-0.649,2.325,3.933,0.711],"big/yeti":["big","빅 예티","mob",2.2,0.7779,0.0086,-2.325,-0.011,-0.645,2.325,2.817,0.827],"blob/alien":["blob","미니 에일리언","mob",1.4,0.4317,-0.0073,-1.935,0.017,-1.27,1.935,3.26,0.671],"blob/birb":["blob","미니 버브","pet",1.0,0.3828,0.0122,-1.398,-0.032,-0.743,1.398,2.581,2.014],"blob/cactoro":["blob","캑토로 블롭","mob",1.4,0.3917,0.0,-2.093,-0.0,-1.754,1.981,3.574,1.915],"blob/cat":["blob","캣","pet",1.0,0.5144,0.0098,-1.05,-0.019,-0.815,1.05,1.925,0.908],"blob/chicken":["blob","치킨","pet",1.0,0.4261,0.0026,-1.175,-0.006,-0.802,1.175,2.341,1.3],"blob/dog":["blob","독","pet",1.0,0.547,0.0104,-1.068,-0.019,-0.813,1.068,1.809,0.908],"blob/fish":["blob","피시 블롭","pet",1.0,0.3662,-0.0062,-1.398,0.017,-1.467,1.398,2.748,1.356],"blob/green_blob":["blob","그린 블롭","pet",1.0,0.5397,0.0065,-1.048,-0.012,-1.059,1.201,1.841,1.136],"blob/green_spiky_blob":["blob","스파이키 블롭","mob",1.4,0.3379,0.0179,-1.75,-0.053,-2.3,1.75,4.09,1.858],"blob/mushnub":["blob","머쉬넙","pet",1.0,0.3034,0.0155,-1.376,-0.051,-1.376,1.376,3.245,1.376],"blob/mushnub_evolved":["blob","머쉬넙 에볼브","boss",2.6,0.5894,0.036,-1.699,-0.061,-1.699,1.703,4.35,1.822],"blob/ninja":["blob","닌자 블롭","mob",1.4,0.465,0.1051,-1.155,-0.226,-1.27,1.327,2.785,1.394],"blob/orc":["blob","오크 블롭","mob",1.4,0.5965,0.0036,-1.259,-0.006,-0.802,1.379,2.341,0.852],"blob/pigeon":["blob","피전","pet",1.0,0.5549,-0.0022,-1.175,0.004,-0.802,1.175,1.806,1.21],"blob/pink_blob":["blob","핑크 블롭","pet",1.0,0.4978,0.0383,-0.917,-0.077,-0.947,0.917,1.932,0.791],"blob/wizard":["blob","위자드 블롭","pet",1.0,0.3845,0.0,-1.162,-0.0,-1.231,1.168,2.601,1.079],"blob/yeti":["blob","예티 블롭","mob",1.4,0.5745,0.0132,-1.274,-0.023,-1.273,1.274,2.414,1.319],"flying/alpaking":["flying","알파킹","flyer",1.5,0.7013,-0.817,-2.152,1.165,-1.972,2.152,3.304,0.266],"flying/alpaking_evolved":["flying","알파킹 에볼브","boss",2.8,0.8772,-0.4737,-2.152,0.54,-2.14,2.152,3.731,0.833],"flying/armabee":["flying","아마비","flyer",1.5,0.7953,-0.9464,-2.152,1.19,-1.378,2.152,3.076,0.681],"flying/armabee_evolved":["flying","아마비 에볼브","boss",2.8,1.3096,-1.0739,-2.152,0.82,-1.378,2.152,2.958,0.668],"flying/demon":["flying","플라잉 데몬","flyer",1.5,0.895,-1.0185,-2.736,1.138,-1.43,2.736,2.814,0.634],"flying/dragon":["flying","드래곤","flyer",1.5,0.9734,-1.5574,-2.191,1.6,-1.43,2.191,3.14,1.0],"flying/dragon_evolved":["flying","드래곤 에볼브","boss",2.8,0.9797,-0.2939,-2.738,0.3,-1.431,2.738,3.158,0.985],"flying/ghost":["flying","고스트","flyer",1.5,0.4837,-0.1354,-2.764,0.28,-0.625,2.736,3.381,0.611],"flying/ghost_skull":["flying","고스트 스컬","flyer",1.5,0.4837,-0.1369,-2.764,0.283,-0.849,2.736,3.384,0.685],"flying/glub":["flying","글럽","flyer",1.5,0.638,-0.8785,-2.152,1.377,-1.378,2.152,3.728,0.793],"flying/glub_evolved":["flying","글럽 에볼브","boss",2.8,0.7553,-0.3958,-2.152,0.524,-1.378,2.152,4.231,0.63],"flying/goleling":["flying","골렐링","flyer",1.5,0.9665,-1.4391,-2.191,1.489,-1.43,2.191,3.041,0.512],"flying/goleling_evolved":["flying","골렐링 에볼브","boss",2.8,1.0903,-1.352,-2.191,1.24,-1.43,2.191,3.808,0.756],"flying/hywirl":["flying","하이웜","flyer",1.5,0.5464,-0.0148,-2.772,0.027,-0.966,2.772,2.772,0.801],"flying/pigeon":["flying","플라잉 피전","flyer",1.5,1.0949,-1.7157,-2.067,1.567,-1.252,2.067,2.937,0.92],"flying/squidle":["flying","스퀴들","flyer",1.5,0.7549,-0.7504,-2.736,0.994,-1.43,2.736,2.981,0.692],"flying/tribal":["flying","플라잉 트라이벌","flyer",1.5,0.3651,-0.1201,-2.75,0.329,-0.85,2.75,4.437,0.527]};

const ANIM = {
  big:    { idle: 'Idle',        walk: 'Walk',        run: 'Run',         attack: 'Punch',      alt: 'Weapon',   death: 'Death', hit: 'HitReact',   jump: 'Jump',        dance: 'Punch', cheer: 'Punch' },
  blob:   { idle: 'Idle',        walk: 'Walk',        run: 'Walk',        attack: 'Bite_Front', alt: 'Bite_Front', death: 'Death', hit: 'HitRecieve', jump: 'Jump',     dance: 'Dance', cheer: 'Dance' },
  flying: { idle: 'Flying_Idle', walk: 'Fast_Flying', run: 'Fast_Flying', attack: 'Headbutt',   alt: 'Punch',    death: 'Death', hit: 'HitReact',   jump: 'Fast_Flying', dance: 'Punch', cheer: 'Punch' }
};
const META = {};
Object.keys(TABLE).forEach(id => {
  const t = TABLE[id];
  META[id] = { id: id, cat: t[0], ko: t[1], role: t[2], th: t[3], sc: t[4], goy: t[5],
    min: [t[6], t[7], t[8]], max: [t[9], t[10], t[11]],
    w: (t[9] - t[6]) * t[4], d: (t[11] - t[8]) * t[4], h: (t[10] - t[7]) * t[4] };
});

W.MON_TABLE = TABLE;
W.MON_ANIM = ANIM;
/* v146(#65537): 영구 제외 몬스터 — "이상하게 생긴 검정색 둥근 캐릭터 아예 전 게임에서 안 나오게"(blob/ninja = 닌자 블롭).
   · 모든 로스터(러시 정찰 · 몬스터 웨이브 로그 · 던전 도적 · 필드 rogue · 펫 원숭이)는 MON_SUB 를 거쳐 대체 몬스터(미니 에일리언)로 바뀐다
   · 로드 목록(META 키)과 펫 별칭에서도 빼 버려 GLB 자체를 요청·사용하지 않는다(영구 제외) */
const MON_BANNED = { 'blob/ninja': 1 };
const MON_SUB = { 'blob/ninja': 'blob/alien' };
function monSub(id){ return (id && MON_SUB[id]) ? MON_SUB[id] : id; }
Object.keys(MON_BANNED).forEach(id => { delete META[id]; });
W.MON_BANNED = MON_BANNED; W.MON_SUB = MON_SUB; W.monSub = monSub;
W.monMeta = function(id){ return META[monSub(id)] || null; };
W.monIds = function(){ return Object.keys(META); };
W.monName = function(id){ var _m = META[monSub(id)]; return (_m && _m.ko) || monSub(id); };
W.monPath = function(id){ return 'assets/models/monsters/' + monSub(id) + '_lite.glb'; };

/* 모든 몬스터 lite GLB 로드 작업을 W.loadAll jobs 에 추가 */
W.monLoadJobs = function(loader, jobs){
  W.ASSETS.mon = W.ASSETS.mon || {};
  Object.keys(META).forEach(id => {
    jobs.push({ label: 'mon ' + id, run: () => new Promise((res, rej) => {
      try { loader.load(W.monPath(id), g => { W.ASSETS.mon[id] = g; res(g); }, undefined, e => rej(e)); }
      catch (e) { rej(e); }
    }) });
  });
};
/* 로드 완료 후 — 펫 키(W.ASSETS.pets[key])를 같은 몬스터 GLB 로 연결 (중복 로드 0) */
W.monAliasPets = function(){
  if (!W.ASSETS || !W.ASSETS.mon) return 0;
  let n = 0;
  (D.PET_KEYS || []).forEach(k => {
    const p = D.PETS && D.PETS[k]; const m = p && p.mon;
    if (m && W.ASSETS.mon[m]) { W.ASSETS.pets[k] = W.ASSETS.mon[m]; n++; }
  });
  if (W.ASSETS.mon['flying/dragon']) W.ASSETS.pets.dragon = W.ASSETS.mon['flying/dragon'];
  W.ASSETS.monsterReady = n > 0;
  return n;
};

/* 공통 몬스터 클론 — 몹 · 보스 · 레이드 · 카페 손님 · 가이드 요정 */
W.monClone = function(id, opt){
  id = monSub(id); /* v146(#65537): 영구 제외 몬스터는 대체 몬스터로 */
  opt = opt || {};
  const meta = META[id]; const g = W.ASSETS && W.ASSETS.mon && W.ASSETS.mon[id];
  if (!meta || !g || !g.scene) return null;
  const h = opt.h != null ? opt.h : meta.th;
  const k = h / meta.th;
  const s = meta.sc * k;
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.scale.setScalar(s);
  const cx = (meta.min[0] + meta.max[0]) / 2, cy = (meta.min[1] + meta.max[1]) / 2, cz = (meta.min[2] + meta.max[2]) / 2;
  if (opt.center) model.position.set(-cx * s, -cy * s, -cz * s);
  else if (meta.cat === 'flying' && !opt.ground) model.position.set(0, opt.hover || 0, 0);
  else model.position.set(0, meta.goy * k, 0);
  if (opt.ry) model.rotation.y = opt.ry;
  const mats = [];
  const tc = opt.tint != null ? new THREE.Color(opt.tint) : null;
  model.traverse(o => {
    if (!(o.isMesh || o.isSkinnedMesh)) return;
    o.frustumCulled = false; o.castShadow = opt.shadow !== false; o.receiveShadow = opt.receive !== false && opt.shadow !== false;
    if (!o.material) return;
    let mm;
    if (opt.lambert) {
      const src = o.material;
      mm = new THREE.MeshLambertMaterial({ color: (src && src.color) ? src.color.getHex() : 0xffffff });
      if (src && src.map) mm.map = src.map;
    } else {
      mm = o.material.clone();
      mm.userData = mm.userData || {};
      if (mm.roughness != null) mm.roughness = Math.max(0.42, Math.min(0.85, mm.roughness));
      if (mm.envMapIntensity != null) mm.envMapIntensity = opt.env != null ? opt.env : 0.68;
      if (mm.map && W._aniso) mm.map = W._aniso(mm.map, 4);
      if (W.toonifyMat) mm = W.toonifyMat(mm);
    }
    mm.userData = mm.userData || {};
    if (tc && mm.color) mm.color.lerp(tc, opt.tintK != null ? opt.tintK : 0.32);
    mm.userData.baseColor = mm.color ? mm.color.getHex() : 0;
    if (mm.emissive) {
      if (opt.emissive != null) mm.emissive.setHex(opt.emissive);
      if (opt.emissiveI != null) mm.emissiveIntensity = opt.emissiveI;
      mm.userData.baseEmissive = mm.emissive.getHex();
      mm.userData.baseEmissiveI = mm.emissiveIntensity != null ? mm.emissiveIntensity : 1;
      mm.userData.baseE = mm.userData.baseEmissive; mm.userData.baseEI = mm.userData.baseEmissiveI;
    }
    o.material = mm; mats.push(mm);
  });
  const mixer = new THREE.AnimationMixer(model);
  const by = {}; (g.animations || []).forEach(c => { by[c.name] = c; });
  const am = ANIM[meta.cat] || ANIM.blob;
  const mk = (name, once) => {
    const c = by[name]; if (!c) return null;
    const a = mixer.clipAction(c);
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); }
    return a;
  };
  const firstClip = (g.animations && g.animations[0]) || null;
  const acts = {
    idle: mk(am.idle, false) || (firstClip ? mixer.clipAction(firstClip) : null),
    walk: mk(am.walk, false), run: mk(am.run, false),
    atk: mk(am.attack, true), cast: mk(am.alt || am.attack, true),
    hit: mk(am.hit, true), die: mk(am.death, true),
    jump: mk(am.jump, true), dance: mk(am.dance, false), cheer: mk(am.cheer || am.dance, true)
  };
  if (!acts.walk) acts.walk = acts.idle;
  if (!acts.run) acts.run = acts.walk;
  if (!acts.cast) acts.cast = acts.atk;
  const group = new THREE.Group(); group.add(model);
  return { id: id, meta: meta, cat: meta.cat, ko: meta.ko, group: group, model: model, mixer: mixer, acts: acts, mats: mats, height: h, scale: s, cur: null, flashT: 0 };
};

/* play 헬퍼 — 이름으로 클립 전환(교차 페이드) */
W.monPlay = function(M, name, ts, force){
  const a = M && M.acts && M.acts[name]; if (!a) return;
  if (M.cur === a && !force) { if (ts) a.timeScale = ts; return; }
  const pv = M.cur; a.reset(); a.timeScale = ts || 1; a.setEffectiveWeight(1); a.play();
  if (pv && pv !== a) { try { a.crossFadeFrom(pv, 0.12, false); } catch (e) { try { pv.stop(); } catch (er) {} } }
  M.cur = a;
};

/* ================================================================ 펫 팩토리 (W.makePet 과 동일 API) */
W.makePetMonster = function(key, opt){
  opt = opt || {};
  const def = D.PETS && D.PETS[key];
  const id = def && def.mon;
  const meta = id && META[id];
  const g = id && W.ASSETS && W.ASSETS.mon && W.ASSETS.mon[id];
  if (!def || !meta || !g || !g.scene) return null;
  const rar = D.RARITY[def.rarity] || { scale: 1 };
  const targetH = (opt.height || 0.80) * (opt.rarityScale != null ? opt.rarityScale : rar.scale) * (opt.scale || 1);
  const k = targetH / meta.th;
  const s = meta.sc * k;
  const fly = meta.cat === 'flying';
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.scale.setScalar(s);
  /* flying 은 공중 높이가 구워진 좌표 → 자연 부양 높이를 targetH*0.30 로 제한(피전 등 과도한 부양 방지). big/blob 은 groundOffsetY 로 접지 */
  const bakeHover = fly ? Math.max(0, meta.min[1] * s) : 0;
  const hoverY = fly ? Math.min(bakeHover, targetH * 0.30) : 0;
  model.position.set(0, fly ? (hoverY - bakeHover) : meta.goy * k, 0);
  const mats = [];
  model.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = opt.shadow !== false; o.receiveShadow = true; o.frustumCulled = false;
      if (o.material) {
        let mm = o.material.clone();
        mm.userData = mm.userData || {};
        if (mm.roughness != null) mm.roughness = Math.max(0.42, Math.min(0.85, mm.roughness));
        if (mm.envMapIntensity != null) mm.envMapIntensity = 0.68;
        if (mm.map && W._aniso) mm.map = W._aniso(mm.map, 4);
        if (W.toonifyMat) mm = W.toonifyMat(mm);
        o.material = mm; mats.push(mm);
      }
    }
  });
  const mixer = new THREE.AnimationMixer(model);
  const byName = {}; (g.animations || []).forEach(c => { byName[c.name] = c; });
  const am = ANIM[meta.cat] || ANIM.blob;
  const clipOf = (n) => byName[n] || null;
  const cIdle = clipOf(am.idle) || (g.animations && g.animations[0]) || null;
  const cWalk = clipOf(am.walk) || cIdle;
  const cRun = clipOf(am.run) || cWalk;
  const cAtk = clipOf(am.attack) || cRun;
  const cAlt = clipOf(am.alt) || cAtk;
  const cHit = clipOf(am.hit) || cIdle;
  const cDance = clipOf(am.dance) || cAlt;
  const CLIP = { idle: cIdle, walk: cWalk, run: cRun, eat: cAlt, attack: cAtk, hurt: cHit, cheer: cDance, flee: cRun, sleep: cIdle, dance: cDance };
  const actions = {};
  Object.keys(CLIP).forEach(n => { if (CLIP[n] && !actions[n]) actions[n] = mixer.clipAction(CLIP[n]); });
  if (actions.idle) actions.idle.play();
  const group = new THREE.Group(); group.add(model);
  const hover = fly ? hoverY : 0;   /* 비행형 부양 높이(m) */
  const bw = (meta.max[0] - meta.min[0]) * s, bh = (meta.max[1] - meta.min[1]) * s, bd = (meta.max[2] - meta.min[2]) * s;
  const api = {
    key: key, def: def, group: group, model: model, mixer: mixer, actions: actions, height: targetH + hover, scale: s, mats: mats, rawH: meta.th, uri: !!opt.noFsm, mon: id,
    bounds: { w: bw, h: bh, d: bd, cx: ((meta.min[0] + meta.max[0]) / 2) * s, cz: ((meta.min[2] + meta.max[2]) / 2) * s, minY: model.position.y + meta.min[1] * s },
    cur: 'idle', state: 'idle', prevState: 'idle', stateT: 0, flashT: 0, flashColor: 0xffffff, fidgetT: 2 + Math.random() * 4, fidget: 0, _onFinished: null,
    play(name, opt2){
      if (!actions[name]) name = 'idle';
      const a = actions[name]; if (!a) return;
      opt2 = opt2 || {};
      if (api.cur === name && !opt2.restart && a.isRunning()) { if (opt2.timeScale) a.timeScale = opt2.timeScale; return; }
      const prev = actions[api.cur];
      const once = !!opt2.once;
      a.enabled = true; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
      a.timeScale = opt2.timeScale != null ? opt2.timeScale : 1;
      if (prev && prev !== a && prev.isRunning()) {
        a.reset();
        const nd = a.getClip().duration, pd = prev.getClip().duration;
        if (nd > 0 && pd > 0) a.time = Math.min(nd, prev.time * (nd / pd));
        a.play(); try { a.crossFadeFrom(prev, opt2.fade || 0.16, false); } catch (e) {}
      } else { a.reset(); a.play(); }
      api.cur = name;
    },
    setState(name, opt2){
      if (!actions[name] && name !== 'sleep') name = 'idle';
      opt2 = opt2 || {};
      if (api.state === name && !opt2.restart) return;
      api.prevState = api.state; api.state = name; api.stateT = 0;
      const once = name === 'attack' || name === 'hurt' || name === 'cheer';
      api.play(actions[name] ? name : 'idle', { once: once, restart: true, timeScale: opt2.timeScale, fade: opt2.fade });
    },
    update(dt){
      if (mixer) mixer.update(dt);
      if (api.uri) return;
      api.stateT += dt;
      if ((api.state === 'attack' || api.state === 'hurt' || api.state === 'cheer') && api.stateT > 0.62) api.setState('idle');
      if (api.state === 'idle') {
        api.fidgetT -= dt;
        if (api.fidgetT <= 0) { api.fidgetT = 4 + Math.random() * 5; api.fidget = 1.0; api.play(Math.random() < 0.5 ? 'dance' : 'cheer', { once: true, restart: true, fade: 0.2 }); }
        if (api.fidget > 0) { api.fidget -= dt; if (api.fidget <= 0 && api.state === 'idle') api.play('idle', { restart: true }); }
      }
    },
    dispose(){ try { if (api._onFinished) mixer.removeEventListener('finished', api._onFinished); } catch (e) {} try { mixer && mixer.stopAllAction(); } catch (e) {} try { group.traverse(o => { if (o.geometry && o.userData && o.userData._ownGeo) o.geometry.dispose(); }); } catch (e) {} }
  };
  api._onFinished = (e) => { if (api.state === 'attack' || api.state === 'hurt' || api.state === 'cheer') api.setState('idle'); };
  try { mixer.addEventListener('finished', api._onFinished); } catch (e) {}
  return api;
};

D.V121_MONSTERS = { count: Object.keys(META).length, table: TABLE, anim: ANIM };
})(window.CPL);

;

/* ─── [2/3] petland-lowspec.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v126 — 저사양·예산폰 60fps 최적화 모듈 (window.CPL_LOWSPEC) — 그래픽 '높음' DPR 2.5 선명화
   petland-world.js 바로 다음에 드롭인(다른 파일 수정 0). 제공 기능:
   1) 하드웨어 자동 감지 → ultra(초절약) / low / mid / high 초기 등급
      · deviceMemory · hardwareConcurrency · iOS Safari · 저사양 GPU(Adreno 3xx/4xx/50x, Mali-4xx/T7xx/T8xx/G31/G51, PowerVR, SwiftShader)
      · 정상 실행 중인 모바일은 ultra/low 오판 없이 mid(medium)~high — 모바일 예비점수 제거, 4코어·4GB 를 저사양으로 몰지 않음
      · ultra 프리셋: DPR 1.0(★선명 하한) · 실시간 그림자 OFF · 파티클 0.4× · 안개/시야 거리 단축(원경 컬링) · 2D 효과/장식 밀도 0.5×
        (W.particleScale 을 FX.boom·3D 파티클 이미터가 읽으므로 2D 캔버스 효과 밀도도 자동 감축. W.decoScale·W.fxScale 도 노출)
   2) 동적 해상도 스케일링(DRS) — 2초 롤링 평균 FPS + 히스테리시스(핑퐁 방지)
      · ★ v114: 실기기 기본 해상도 하한 minDpr = DPR 1.0 고정 — 갤럭시 디테일(모자·이펙트)이 계단처럼 뭉개지지 않는다
      · <25fps 가 5초 연속 이어지는 '진짜 저사양'일 때만 단계적 하향: 1.0 → 0.90 → 0.85 (그 아래 없음)
      · ≥56fps 6초 연속 → 1단계 상향(등급 최대까지 복귀) · 실제 값이 바뀔 때만 renderer.setPixelRatio 호출
      · ★ v126 DPR 사다리 [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5]
        - v151(#66638) 모바일 화질 복구: high = 모바일 2.25 / 데스크톱 2.0 · mid = 1.75 (모바일·데스크톱 공통)
        - high(수동 고정·고사양 자동): min(devicePixelRatio, 모바일 2.25 · 데스크톱 2.0) 즉시 적용 · 수동 고정 시 DRS 정지
        - mid(수동·중급 자동): min(devicePixelRatio || 1.75, 1.75) — v151: 1.5→1.75 선명도 복구
        - low / ultra: 기존 1.0 하한 유지(프리셋은 1.0, 0.85 는 자동 DRS 의 <25fps 5초 비상 단계에서만)
        - v144 모바일 그림자 스로틀: shadowMap.autoUpdate=false + 10Hz needsUpdate(씬 전환·dirty 시 즉시) — 매 프레임 shadow pass 제거
      · W.setQuality('auto'|'low'|'mid'|'high'|'ultra', 별칭 'medium') 완전 호환
      · 수동 고정(low/mid/high/ultra) 시 DRS 자동 정지 — setGraphics 수동 제어 100% 유지
      · ★ v126 high 텍스처 선명도: renderer.capabilities.getMaxAnisotropy() 확인 → W.tex·W.shadowTex 의 anisotropy = Math.min(8, max) 1회 적용(헬퍼, 실패해도 무해)
   3) GC·백그라운드·메모리 보호 가드
      · visibilitychange hidden: 렌더 호출 차단 + FPS 창 초기화 · 페이지 복귀 시 자동 재개
      · disposeObject(obj): geometry / material / 각종 map / ShaderMaterial uniforms / SkinnedMesh boneTexture 안전 재귀 해제
      · 힙 압박(performance.memory) 은 1.0 위에서만(1.25·1.5 → 1.0) 1단계 하향 — 선명 하한 아래로 내리지 않음 · 매 프레임 경로 할당 0(고정 Float64Array 링 버퍼)
   4) 진단: window.CPL_LOWSPEC.status() → { tier, dpr, minDpr, avgFps, shadowOn, particleScale, reason, ... }
   통합(1줄): <script src="js/petland-lowspec.js?v=174"></script> 를 petland-world.js <script> 바로 다음에 추가 */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
if (window.CPL_LOWSPEC && window.CPL_LOWSPEC.ready) return; /* 중복 로드 가드(이중 래핑 방지) */

var VERSION = 'v144-lowspec-mobile-60fps-1';
var W = D.W;

/* ---------- 상수 (테스트/튜닝용으로 _internals 에도 노출) ---------- */
/* v114: 사다리에 0.90 을 추가하고 기본 하한을 DPR 1.0(CRISP_IDX)으로 고정.
   0.90·0.85 는 진짜 <25fps 5초 연속일 때만 1단계씩 내려가는 '비상 단계'.
   v126: 고해상도 폰(갤럭시 DPR 2.625~3.0)에서 '높음'이 1.5 에 묶여 뿌옇던 문제 — 사다리를 1.75·2.0·2.5 까지 확장.
   high = 2.5(인덱스 7) · mid = 1.75(인덱스 5) · low/ultra = 1.0(인덱스 2) 유지. */
var DPR_STEPS = [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5];  /* DRS 사다리(오름차순 인덱스 0..7) */
var CRISP_IDX = 2;                                             /* index 2 = DPR 1.0 — 실기기 선명 하한 */
var DPR_MIN_CRISP = DPR_STEPS[CRISP_IDX];
var DPR_MAX_HIGH_MOBILE = 2.25;                                /* v151(#66638): 모바일 '높음' 상한 1.75→2.25 — 최신 갤럭시(QHD+ 2.625) 선명도 복구 */
var DPR_MAX_HIGH_DESKTOP = 2.0;                                /* v144: 데스크톱 '높음' 상한 — 2.5 → 2.0 */
var DPR_MAX_HIGH = DPR_MAX_HIGH_DESKTOP;                       /* v144: 현재 기기의 '높음' 상한 (syncDprCaps 가 모바일 2.25 / 데스크톱 2.0 로 갱신) */
var DPR_MAX_MID = 1.75;                                        /* v151(#66638): '중간' 상한 1.5→1.75 — 뿌옇던 모바일 화질 복구 */
var TIER_BASE_IDX = { ultra: 2, low: 2, mid: 4, high: 6 };     /* v144: 등급별 시작 DPR — ultra·low 1.0 · mid 1.5 · high 데스크톱 2.0 (모바일 1.75 는 syncDprCaps) */
var TIER_MAX_IDX  = { ultra: 2, low: 2, mid: 4, high: 6 };     /* v144: 등급별 상향 상한(초기값, syncDprCaps 가 기기별로 갱신) */
/* v144: 모바일 그림자 스로틀 설정 — 매 프레임 shadow pass 를 막고 mobileMs 주기로만 갱신 */
var SHADOW_THROTTLE = { enabled: true, mobileMs: 100 };
/* v149: 저사양/저FPS 그림자 갱신 주기 — low/ultra·비상 DPR·지속 저FPS 에서는 4Hz(250ms)로 절감 */
var SHADOW_LOW_MS = 250;
/* v149: 그림자 맵 해상도 상한 — 지속 저FPS 시 high 1024 → 512 (1/4 픽셀) 로 낮췄다가 회복 시 원복 */
var SHADOW_LOW_SIZE = 512;
var TIER_VIEW     = { ultra: 0.6, low: 0.8, mid: 1, high: 1 };  /* 안개·카메라 far 배율(원경 컬링) */
var TIER_DECO     = { ultra: 0.5, low: 0.75, mid: 1, high: 1 }; /* 2D 캔버스 효과·장식 밀도 배율 */
var ULTRA_PRESET  = { dpr: 1.0, shadow: false, shadowSize: 256, particle: 0.4 }; /* v114: DPR 1.0 선명 하한 */
var TUNE = {
  windowMs: 2000,          /* 2초 롤링 창 */
  evalMinSpanMs: 1000,     /* 창이 최소 1초 이상 차야 평균 FPS 판정 */
  severeFps: 25,           /* v114: < 25fps 가 … */
  severeHoldMs: 5000,      /* … 5초 연속 이어질 때만 1단계 하향(진짜 저사양) */
  highFps: 56,             /* ≥ 56fps 6초 연속 : 1단계 상향 (히스테리시스) */
  highHoldMs: 6000,
  cooldownMs: 4000,
  gapResetMs: 400,         /* 렌더 공백(모달·일시정지) → 창 초기화 */
  sampleCap: 512,
  skyFarGuard: 245,        /* 하늘 돔(반지름 220) 클리핑 방지 최소 far */
  memCheckMs: 5000,
  memPressure: 0.88,
  /* v149: DRS 상향 회복 히스테리시스 — 내려간 뒤 다시 빠르면 바로 올렸다가 또 내려가는 떨림(flap) 방지.
     상향 직후 flapWindowMs 안에 다시 하향되면 flapCount+1 → 다음 상향 요구 시간이 flapHoldStepMs 씩 늘어난다(최대 flapHoldMaxMs). */
  flapWindowMs: 12000,
  flapHoldStepMs: 6000,
  flapHoldMaxMs: 24000,
  /* v149: 지속 저FPS 상태(그림자 스로틀·해상도·FX 풀 50% 캡에 사용) — 진입/회복 모두 유예 시간으로 히스테리시스 */
  lowFpsTh: 42,
  lowFpsRecover: 52,
  lowFpsEnterMs: 2500,
  lowFpsExitMs: 4000
};
/* 저사양 GPU 패턴: Adreno 3xx/4xx/50x · Mali-4xx/T7xx/T8xx/G31/G51 · PowerVR · SwiftShader(소프트웨어) */
var GPU_LOW_RE = /(adreno[^0-9]{0,6}(?:3\d\d|4\d\d|50\d))|(mali[-\s]?4\d\d)|(mali[-\s]?t[78]\d\d)|(mali[-\s]?g(?:31|51)\b)|(powervr)|(swiftshader)|(llvmpipe)|(softpipe)|(basic render)/i;

/* ---------- 상태 ---------- */
var S = {
  ready: false,
  applying: false,
  mode: 'auto',
  tier: 'mid',
  stepIdx: 2,
  drsActive: false,
  avgFps: 0,
  reason: '',
  hwReason: '',
  hw: null,
  lastChangeAt: -1e9,
  highSince: 0,
  lastRenderAt: 0,
  hidden: false,
  bgSkipped: 0,
  drsChanges: 0,
  lastDrsReason: '',
  lastMemCheck: 0,
  memMB: 0,
  severeSince: 0,          /* v114: <25fps 연속 구간 시작 시각 */
  degraded: false,         /* v114: true = 선명 하한(1.0) 아래로 내려간 비상 상태(0.90/0.85) */
  anisoApplied: false,     /* v126: high 텍스처 anisotropy 1회 적용 완료 여부 */
  anisoTarget: 0,          /* v126: 적용한 anisotropy 값 */
  anisoCount: 0,           /* v126: anisotropy 를 올린 텍스처 수 */
  lastUpAt: -1e9,          /* v149: 마지막 DRS 상향 시각(떨림 판정) */
  flapCount: 0,            /* v149: 상향 직후 재하향 횟수 — 회복 요구 시간 연장 */
  lowFps: false,           /* v149: 지속 저FPS 상태(히스테리시스) */
  lowFpsSince: 0,
  goodFpsSince: 0,
  lowFpsSteps: 0,
  shadowInterval: 0,       /* v149: 현재 그림자 갱신 주기(ms) */
  shadowResBase: 0,        /* v149: 그림자 해상도 캡 적용 전 원본 */
  shadowResCap: 0          /* v149: 적용한 그림자 해상도 캡 */
};
/* FPS 링 버퍼 — 매 프레임 할당 0 (GC 가드) */
var tsBuf = new Float64Array(TUNE.sampleCap);
var tsHead = 0, tsLen = 0;
/* 씬/카메라별 base 값 추적 — 게임이 매 프레임/테마 전환으로 덮어써도 배율이 누적되지 않게 */
var fogRecs = new WeakMap();
var camRecs = new WeakMap();
var skyRecs = new WeakMap();

function nowMs() {
  try { if (typeof window !== 'undefined' && window.performance && window.performance.now) return window.performance.now(); } catch (e) {}
  try { if (typeof performance !== 'undefined' && performance.now) return performance.now(); } catch (e) {}
  return Date.now();
}
function fmt1(v) { return Math.round((+v || 0) * 10) / 10; }
function shortGpu(s) { s = String(s || ''); return s.length > 48 ? s.slice(0, 46) + '…' : s; }

/* ================================================================== 1) 하드웨어 감지 */
function readGpuString() {
  try {
    var r = W && W.renderer;
    if (!r) return '';
    var gl = (typeof r.getContext === 'function') ? r.getContext() : (r.context || null);
    if (!gl || typeof gl.getParameter !== 'function') return '';
    var ext = (typeof gl.getExtension === 'function') ? gl.getExtension('WEBGL_debug_renderer_info') : null;
    var s = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
    if (!s) s = gl.getParameter(gl.RENDERER);
    return String(s || '');
  } catch (e) { return ''; }
}

function collectEnv() {
  var nav = (typeof navigator !== 'undefined' && navigator) ? navigator : {};
  var ua = String(nav.userAgent || '');
  var platform = String(nav.platform || '');
  var maxTouch = nav.maxTouchPoints || 0;
  var isIOS = /iP(hone|ad|od)/.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
  var isIOSSafari = isIOS && /Safari/i.test(ua) && !/(CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium)/i.test(ua);
  var coarse = false, innerW = 0;
  try { coarse = !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) {}
  try { innerW = (typeof window !== 'undefined' && window.innerWidth) || 0; } catch (e) {}
  return {
    deviceMemory: (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0) ? nav.deviceMemory : null,
    hardwareConcurrency: (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0) ? nav.hardwareConcurrency : null,
    gpu: readGpuString(),
    userAgent: ua,
    isIOS: isIOS,
    isIOSSafari: isIOSSafari,
    mobile: coarse || (innerW > 0 && innerW < 900)
  };
}

/* env 를 직접 받는 순수 함수(단위 테스트용) → { tier, reason, score, ... } */
function detectHardware(env) {
  env = env || {};
  var mem = (typeof env.deviceMemory === 'number' && env.deviceMemory > 0) ? env.deviceMemory : null;
  var cores = (typeof env.hardwareConcurrency === 'number' && env.hardwareConcurrency > 0) ? env.hardwareConcurrency : null;
  var gpu = String(env.gpu || '');
  var iosSafari = !!env.isIOSSafari;
  var mobile = !!env.mobile;
  var m = GPU_LOW_RE.exec(gpu);
  var weakGpu = m ? String(m[0] || '').trim() : '';
  var reasons = [];
  var tier, score = 0;
  if (weakGpu) {
    tier = 'ultra'; reasons.push('저사양 GPU ' + weakGpu);
  } else if (mem != null && mem <= 2) {
    tier = 'ultra'; reasons.push('RAM ' + mem + 'GB');
  } else if (cores != null && cores <= 2) {
    tier = 'ultra'; reasons.push('CPU ' + cores + '코어');
  } else {
    if (mem != null) {
      if (mem <= 3) { score += 2; reasons.push('RAM ' + mem + 'GB'); }
      else if (mem <= 4) { score += 1; reasons.push('RAM ' + mem + 'GB'); }
      else if (mem >= 8) score -= 1;
    }
    if (cores != null) {
      if (cores <= 2) { score += 2; reasons.push('CPU ' + cores + '코어'); }
      else if (cores <= 4) { score += mobile ? 1 : 2; reasons.push('CPU ' + cores + '코어'); }
      else if (cores >= 8) score -= 1;
    }
    if (iosSafari) { score += 2; reasons.push('iOS Safari'); }
    else if (mobile) { reasons.push('모바일'); } /* v114: 모바일 +1 예비점수 제거 → ultra/low 오판 방지 */
    if (mobile) {
      /* v114: 모바일 기본 mid(medium)~high — 점수가 아주 나쁠 때만 low, ultra 는 GPU/RAM/코어 하드 플래그에서만 */
      if (score >= 3) tier = 'low';
      else if (score >= 0) tier = 'mid';
      else tier = 'high';
    } else {
      if (score >= 4) tier = 'ultra';
      else if (score >= 2) tier = 'low';
      else if (score >= 0) tier = 'mid';
      else tier = 'high';
    }
  }
  /* 저사양 하한: v114 — RAM ≤2GB 또는 2코어 이하만 low 상한 (3~4GB/4코어 모바일은 mid 유지 = 선명) */
  if (!weakGpu && (tier === 'mid' || tier === 'high') && ((mem != null && mem <= 2) || (cores != null && cores <= 2))) {
    tier = 'low'; reasons.push('저사양 하한 → low');
  }
  /* iOS Safari 상한 — 발열·메모리 보호: low 상한 (DPR 1.0 선명 · 그림자 OFF) */
  if (iosSafari && tier !== 'ultra' && tier !== 'low') { tier = 'low'; reasons.push('iOS Safari 상한'); }
  if (!reasons.length) reasons.push('기본값');
  var reason = 'hw[' + tier + '] ' + reasons.join(' · ') + (gpu ? ' [GPU ' + shortGpu(gpu) + ']' : '');
  return {
    tier: tier, reason: reason, score: score, gpu: gpu, weakGpu: weakGpu,
    deviceMemory: mem, hardwareConcurrency: cores, isIOSSafari: iosSafari, mobile: mobile
  };
}

/* ================================================================== 2) DRS (동적 해상도) */
function rawDeviceDpr() {
  try {
    var raw = (typeof window !== 'undefined' && window.devicePixelRatio) || 0;
    return (typeof raw === 'number' && raw > 0) ? raw : 0;
  } catch (e) { return 0; }
}
/* v126: 등급별 상한 — high min(dpr||2, 2.5) · mid min(dpr||1.5, 1.75) · low/ultra min(dpr||1, 1.0).
   사다리 인덱스(stepIdx)가 곧 상한이므로 DRS 하향도 그대로 적용된다. */
function computeTargetPr() {
  var raw = rawDeviceDpr();
  if (raw <= 0) raw = (S.tier === 'high') ? 2 : ((S.tier === 'mid') ? 1.5 : 1);  /* 기기값 없을 때 기본 */
  var cap = DPR_STEPS[S.stepIdx];
  if (S.tier === 'high' && cap > DPR_MAX_HIGH) cap = DPR_MAX_HIGH;
  else if (S.tier === 'mid' && cap > DPR_MAX_MID) cap = DPR_MAX_MID;
  /* v162(44252): 아케이드(러시) 대량 분대 중에는 최소 DPR 하한(W.arcadeMinDpr) 밑으로 내리지 않는다 —
     프레임이 떨어져도 해상도가 뭉개져 그래픽이 깨져 보이지 않게(성능은 이펙트 예산 상한으로 유지). */
  var _minArc = 0; try { if (W.arcade && W.arcade.active === 'rush') _minArc = +W.arcadeMinDpr || 0; } catch (e) {}
  if (_minArc > 0 && cap < _minArc) cap = _minArc;
  /* v171(44595): 러시 캔버스 DPR 상한(W.arcadeMaxDpr 1.5 · 저사양 1.0) — 프레임 끊김 완화 */
  var _maxArc = 0; try { if (W.arcade && W.arcade.active === 'rush') _maxArc = +W.arcadeMaxDpr || 0; } catch (e) {}
  if (_maxArc > 0 && cap > _maxArc) cap = Math.max(_minArc, _maxArc);
  return Math.min(raw, cap);
}
function currentPr() {
  try { var r = W.renderer; return (r && typeof r.getPixelRatio === 'function') ? (+r.getPixelRatio() || 0) : 0; } catch (e) { return 0; }
}
/* v144: DPR 값 → 사다리 인덱스(같거나 큰 첫 단계) */
function dprIdxOf(v) {
  for (var i = 0; i < DPR_STEPS.length; i++) { if (DPR_STEPS[i] >= v - 1e-6) return i; }
  return DPR_STEPS.length - 1;
}
/* v144: 모바일 기기 여부 — 하드웨어 감지 결과 우선, 없으면 petland-world 의 W.isMobile */
function isMobileDevice() {
  if (S.hw && typeof S.hw.mobile === 'boolean') return S.hw.mobile;
  return !!(W && W.isMobile);
}
/* v151(#66638): 기기별 DPR 상한 표를 갱신 — 모바일 high 2.25(idx 7, 상한 2.25) · 데스크톱 high 2.0(idx 6) · mid 1.75(idx 5) */
function syncDprCaps() {
  var mobile = isMobileDevice();
  DPR_MAX_HIGH = mobile ? DPR_MAX_HIGH_MOBILE : DPR_MAX_HIGH_DESKTOP;
  DPR_MAX_MID = 1.75;   /* v151: 1.5 → 1.75 */
  var hIdx = dprIdxOf(DPR_MAX_HIGH), mIdx = dprIdxOf(DPR_MAX_MID);
  TIER_BASE_IDX.high = hIdx; TIER_MAX_IDX.high = hIdx;
  TIER_BASE_IDX.mid = mIdx; TIER_MAX_IDX.mid = mIdx;
  return { mobile: mobile, highIdx: hIdx, midIdx: mIdx, dprMaxHigh: DPR_MAX_HIGH, dprMaxMid: DPR_MAX_MID };
}
/* v144: 모바일 그림자 스로틀 — renderer.shadowMap.autoUpdate=false + 10Hz needsUpdate
   (씬 전환 첫 프레임 · W._shadowDirty 시 즉시 갱신, 데스크톱은 기존 매 프레임 유지)
   v149: low/ultra·비상 DPR(degraded)·지속 저FPS(lowFps) 에서는 4Hz(250ms)로 추가 절감 — 데스크톱 고사양 정상 상태는 그대로 매 프레임(autoUpdate true) */
var shadowState = { lastScene: null, lastUpdateAt: 0, applied: false, updates: 0, skipped: 0 };
function shadowIntervalMs() {
  var low = (S.tier === 'low' || S.tier === 'ultra') || S.degraded || S.lowFps;
  /* v172 병렬 5 (#71271): 오락실 미니게임(rush·survival = 본게임 W.renderer 공유) 중에는 그림자 패스 4Hz(250ms) 상한 —
     아케이드 자체 정책(arArcadeShadow 250ms)과 일치시켜 모바일 10Hz 그림자 재렌더를 막는다 */
  var mini = false; try { mini = !!(D.app && D.app.mode === 'arcade'); } catch (e) {}
  return (low || mini) ? SHADOW_LOW_MS : SHADOW_THROTTLE.mobileMs;
}
function shadowThrottle(r, scene, now) {
  try {
    if (!SHADOW_THROTTLE.enabled) return;
    var sm = r && r.shadowMap; if (!sm || !sm.enabled) return;
    var wantThrottle = isMobileDevice() || S.tier === 'low' || S.tier === 'ultra' || S.degraded || S.lowFps;
    if (!wantThrottle) {
      if (shadowState.applied && sm.autoUpdate === false) { sm.autoUpdate = true; shadowState.applied = false; }
      S.shadowInterval = 0;
      return;
    }
    if (sm.autoUpdate !== false) sm.autoUpdate = false;
    shadowState.applied = true;
    S.shadowInterval = shadowIntervalMs();
    var force = (scene !== shadowState.lastScene) || (W && W._shadowDirty);
    if (force || (now - shadowState.lastUpdateAt) >= S.shadowInterval) {
      sm.needsUpdate = true;
      shadowState.lastUpdateAt = now;
      shadowState.updates++;
      if (scene !== shadowState.lastScene) shadowState.lastScene = scene;
    } else {
      shadowState.skipped++;
    }
  } catch (e) {}
}
/* v149: 그림자 맵 해상도 절감 — 지속 저FPS(mid/high)에서 512 상한으로 낮추고, 회복 시 원복 (전환 때만 비용 발생) */
function applyShadowResCap() {
  try {
    if (!W) return;
    var need = S.lowFps && (S.tier === 'mid' || S.tier === 'high');
    if (need) {
      if (!S.shadowResBase) S.shadowResBase = W.shadowSize || 1024;
      if (S.shadowResBase > SHADOW_LOW_SIZE) {
        if (W.shadowSize !== SHADOW_LOW_SIZE) {
          W.shadowSize = SHADOW_LOW_SIZE;
          if (typeof W.applyShadowSize === 'function') W.applyShadowSize();
        }
        S.shadowResCap = SHADOW_LOW_SIZE;
      }
    } else if (S.shadowResBase) {
      if (W.shadowSize !== S.shadowResBase) {
        W.shadowSize = S.shadowResBase;
        if (typeof W.applyShadowSize === 'function') W.applyShadowSize();
      }
      S.shadowResBase = 0; S.shadowResCap = 0;
    }
  } catch (e) {}
}
/* 실제 값이 달라질 때만 setPixelRatio 호출(불필요한 리사이즈·프레임 드랍 방지) */
function applyDpr() {
  try {
    var r = W.renderer; if (!r || typeof r.setPixelRatio !== 'function') return false;
    var next = computeTargetPr();
    var cur = currentPr();
    if (Math.abs(next - cur) < 0.001) return false;
    r.setPixelRatio(next);
    return true;
  } catch (e) { return false; }
}
function composeReason() {
  S.reason = S.hwReason + (S.lastDrsReason ? ' | DRS: ' + S.lastDrsReason : '');
}
function resetWindow() { tsHead = 0; tsLen = 0; S.highSince = 0; S.severeSince = 0; S.lowFpsSince = 0; S.goodFpsSince = 0; }
function syncDegraded() { S.degraded = S.stepIdx < CRISP_IDX; }

function stepDown(now, avg, kind, label) {
  if (S.stepIdx <= 0) return false;   /* 0.85 하한(비상 최저) */
  /* v149: 상향 직후 flapWindowMs 안에 다시 내려가면 떨림(flap)으로 보고 다음 회복 요구 시간을 늘린다 */
  if (S.lastUpAt > -1e8 && (now - S.lastUpAt) < TUNE.flapWindowMs && S.flapCount < 3) S.flapCount++;
  var from = DPR_STEPS[S.stepIdx];
  S.stepIdx -= 1;
  S.lastChangeAt = now; S.drsChanges++; resetWindow(); S.lastRenderAt = now;
  S.lastDrsReason = (label || ((kind === 'mem')
    ? '힙 압박'
    : ('2초 평균 ' + fmt1(avg) + 'fps < ' + TUNE.severeFps + ' · ' + Math.round(TUNE.severeHoldMs / 1000) + '초 연속')))
    + ' → DPR ' + from + '→' + DPR_STEPS[S.stepIdx];
  syncDegraded();
  composeReason();
  syncCaps();
  applyDpr();
  return true;
}
function stepUp(now, avg) {
  var maxIdx = (TIER_MAX_IDX[S.tier] != null) ? TIER_MAX_IDX[S.tier] : S.stepIdx;
  if (S.stepIdx >= maxIdx) return false;
  var from = DPR_STEPS[S.stepIdx];
  S.stepIdx += 1;
  S.lastChangeAt = now; S.lastUpAt = now; S.drsChanges++; resetWindow(); S.lastRenderAt = now;
  S.lastDrsReason = '2초 평균 ' + fmt1(avg) + 'fps ≥ ' + TUNE.highFps + ' ' + Math.round(recoverHoldMs() / 1000) + '초 지속 → DPR ' + from + '→' + DPR_STEPS[S.stepIdx];
  syncDegraded();
  composeReason();
  syncCaps();
  applyDpr();
  return true;
}

/* v114 DRS 규칙
   · 하향은 오직 <25fps 가 5초 연속 이어질 때만 1단계씩 — 1.25/1.5 → 1.0(선명 하한) → 0.90 → 0.85
   · 상향은 ≥56fps 6초 연속 + 쿨다운 경과 → 1단계(등급 최대까지) */
/* v149: 회복(상향) 요구 시간 — 떨림 횟수에 따라 6초 → 12초 → 18초 → 24초(상한) */
function recoverHoldMs() {
  return Math.min(TUNE.flapHoldMaxMs, TUNE.highHoldMs + (S.flapCount || 0) * TUNE.flapHoldStepMs);
}
/* v149: 지속 저FPS 상태 — 평균 <42fps 가 2.5초 이어지면 ON, ≥52fps 가 4초 이어지면 OFF (중간 구간 동결) */
function updateLowFps(now, avg) {
  if (avg < TUNE.lowFpsTh) {
    if (!S.lowFpsSince) S.lowFpsSince = now;
    S.goodFpsSince = 0;
    if (!S.lowFps && (now - S.lowFpsSince) >= TUNE.lowFpsEnterMs) {
      S.lowFps = true; S.lowFpsSteps++;
      applyShadowResCap(); syncCaps();
    }
  } else if (avg >= TUNE.lowFpsRecover) {
    if (!S.goodFpsSince) S.goodFpsSince = now;
    S.lowFpsSince = 0;
    if (S.lowFps && (now - S.goodFpsSince) >= TUNE.lowFpsExitMs) {
      S.lowFps = false;
      applyShadowResCap(); syncCaps();
    }
  } else { S.lowFpsSince = 0; S.goodFpsSince = 0; }
}

function evaluateDrs(now, avg) {
  var maxIdx = (TIER_MAX_IDX[S.tier] != null) ? TIER_MAX_IDX[S.tier] : S.stepIdx;
  if (avg >= TUNE.highFps) { if (!S.highSince) S.highSince = now; } else S.highSince = 0;
  var since = now - S.lastChangeAt;
  if (avg < TUNE.severeFps) {
    if (!S.severeSince) S.severeSince = now;
    if ((now - S.severeSince) >= TUNE.severeHoldMs && S.stepIdx > 0) {
      stepDown(now, avg, 'severe');
      S.severeSince = now;   /* 다음 단계(0.90→0.85)도 또 5초 연속을 요구 */
    }
    return;
  }
  S.severeSince = 0;
  /* v149: flapWindowMs 동안 ≥56fps 가 안정적으로 유지되면 떨림 횟수 초기화 */
  if (S.flapCount > 0 && S.highSince && (now - S.highSince) >= TUNE.flapWindowMs) S.flapCount = 0;
  if (S.stepIdx < maxIdx && S.highSince && (now - S.highSince) >= recoverHoldMs() && since >= TUNE.cooldownMs) {
    stepUp(now, avg);
  }
}

/* 렌더 1회마다 호출 — 2초 롤링 평균 FPS 계산 + DRS 판정 */
function pushFrame(now) {
  if (S.lastRenderAt) {
    var gap = now - S.lastRenderAt;
    if (gap > TUNE.gapResetMs || gap < 0) { resetWindow(); }   /* 모달·일시정지·시계 역행 → 창 초기화 */
  }
  S.lastRenderAt = now;
  tsBuf[tsHead] = now;
  tsHead = (tsHead + 1) % TUNE.sampleCap;
  if (tsLen < TUNE.sampleCap) tsLen++;
  var cut = now - TUNE.windowMs;
  while (tsLen > 1) {
    var oldestIdx = (tsHead - tsLen + TUNE.sampleCap) % TUNE.sampleCap;
    if (tsBuf[oldestIdx] < cut) tsLen--; else break;
  }
  if (tsLen < 2) return;
  var firstIdx = (tsHead - tsLen + TUNE.sampleCap) % TUNE.sampleCap;
  var span = now - tsBuf[firstIdx];
  if (span < TUNE.evalMinSpanMs) return;
  var avg = (tsLen - 1) * 1000 / span;
  S.avgFps = fmt1(avg);
  if (S.hidden) return;
  updateLowFps(now, avg);   /* v149: 수동 고정 등급에서도 지속 저FPS 감지(그림자·FX 캡) */
  if (!S.drsActive) return;
  evaluateDrs(now, avg);
}

/* ================================================================== 2.5) v126 텍스처 선명도 (high anisotropy) */
function getMaxAnisotropy(r) {
  try {
    if (r && r.capabilities && typeof r.capabilities.getMaxAnisotropy === 'function') {
      var m = r.capabilities.getMaxAnisotropy();
      return (typeof m === 'number' && m > 0) ? m : 0;
    }
  } catch (e) {}
  return 0;
}
/* high 등급일 때 renderer 가 지원하는 만큼(최대 8) 텍스처 anisotropy 를 1회 적용.
   W.tex(중첩 사전·배열)·W.shadowTex 만 순회하며, 지원값을 모르면 아무것도 건드리지 않는다.
   어떤 예외가 나도 게임/렌더를 멈추지 않는다. 반환값 = anisotropy 를 바꾼 텍스처 수. */
function applyHighAnisotropy() {
  try {
    if (S.tier !== 'high') return 0;
    if (S.anisoApplied) return 0;                         /* 1회 가드 */
    var maxA = getMaxAnisotropy(W && W.renderer);
    if (maxA <= 0) return 0;                              /* 능력 미확인 → 기존 anisotropy 유지 */
    var target = Math.min(4, maxA);   /* v185: 모바일 GPU 부담을 줄이며 선명도 확보 — anisotropy 최대 4(아케이드 arAnisoCap 과 동일) */
    var seen = (typeof Set !== 'undefined') ? new Set() : null;
    var stack = [];
    if (W && W.tex) stack.push(W.tex);
    if (W && W.shadowTex) stack.push(W.shadowTex);
    var count = 0, guard = 0;
    while (stack.length && guard++ < 4000) {
      var o = stack.pop();
      if (!o || typeof o !== 'object') continue;
      if (seen) { if (seen.has(o)) continue; seen.add(o); }
      if (o.isTexture || typeof o.anisotropy === 'number') {
        try {
          if (o.anisotropy !== target) {
            o.anisotropy = target;
            if (typeof o.needsUpdate !== 'undefined') o.needsUpdate = true;   /* GPU 재업로드(1회) */
            count++;
          }
        } catch (e) {}
        continue;
      }
      if (Array.isArray(o)) {
        for (var i = 0; i < o.length; i++) stack.push(o[i]);
        continue;
      }
      var proto = null;
      try { proto = Object.getPrototypeOf ? Object.getPrototypeOf(o) : null; } catch (e) { proto = null; }
      if (proto === Object.prototype || proto === null) {
        for (var k in o) {
          if (Object.prototype.hasOwnProperty.call(o, k)) stack.push(o[k]);
        }
      }
    }
    S.anisoApplied = true;
    S.anisoTarget = target;
    S.anisoCount = count;
    return count;
  } catch (e) { return 0; }
}

/* ================================================================== 3) 시야 거리(원경 컬링) */
function sceneHasSky(scene) {
  var v = skyRecs.get(scene);
  if (v !== undefined) return v;
  v = false;
  try { v = !!(scene.getObjectByName && scene.getObjectByName('sky')); } catch (e) {}
  skyRecs.set(scene, v);
  return v;
}
function applyViewBudget(scene, camera) {
  var view = TIER_VIEW[S.tier] || 1;
  if (scene && scene.fog) {
    var fog = scene.fog;
    var rec = fogRecs.get(fog);
    if (!rec) { rec = { baseNear: fog.near, baseFar: fog.far, baseDensity: fog.density, appliedNear: NaN, appliedFar: NaN, appliedDensity: NaN }; fogRecs.set(fog, rec); }
    if (fog.isFogExp2) {
      if (fog.density !== rec.appliedDensity) rec.baseDensity = fog.density;
      var nd = view < 1 ? rec.baseDensity / Math.max(0.25, view) : rec.baseDensity;
      if (nd !== fog.density) fog.density = nd;
      rec.appliedDensity = fog.density;
    } else if (typeof fog.far === 'number') {
      if (fog.far !== rec.appliedFar) rec.baseFar = fog.far;   /* 게임이 새 far 를 쓸 때마다 base 갱신(누적 방지) */
      if (fog.near !== rec.appliedNear) rec.baseNear = fog.near;
      var nf = view < 1 ? rec.baseFar * view : rec.baseFar;
      var nn = view < 1 ? rec.baseNear * view : rec.baseNear;
      if (fog.far !== nf) fog.far = nf;
      if (fog.near !== nn) fog.near = nn;
      rec.appliedFar = fog.far; rec.appliedNear = fog.near;
    }
  }
  if (camera && typeof camera.far === 'number') {
    var c = camRecs.get(camera);
    if (!c) { c = { baseFar: camera.far, appliedFar: NaN }; camRecs.set(camera, c); }
    if (camera.far !== c.appliedFar) c.baseFar = camera.far;
    var tf = view < 1 ? c.baseFar * view : c.baseFar;
    if (view < 1 && scene && sceneHasSky(scene)) tf = Math.max(tf, TUNE.skyFarGuard); /* 하늘 돔은 자르지 않음 */
    if (tf > c.baseFar) tf = c.baseFar;
    if (Math.abs(camera.far - tf) > 1e-3) {
      camera.far = tf;
      try { if (typeof camera.updateProjectionMatrix === 'function') camera.updateProjectionMatrix(); } catch (e) {}
    }
    c.appliedFar = camera.far;
  }
}

/* ================================================================== 4) 가드들 */
function syncCaps() {
  try {
    /* v151(#66638): W.dprCap 도 등급 상한(모바일 high 2.25 · mid 1.75)으로 캡 — 아쿠아3D·서바이벌이 사다리 2.5 를 그대로 쓰지 않게 */
    var dprCapNow = DPR_STEPS[S.stepIdx];
    if (S.tier === 'high' && dprCapNow > DPR_MAX_HIGH) dprCapNow = DPR_MAX_HIGH;
    else if (S.tier === 'mid' && dprCapNow > DPR_MAX_MID) dprCapNow = DPR_MAX_MID;
    W.dprCap = dprCapNow;                 /* 아쿠아3D·서바이벌 등 다른 렌더러도 같은 상한 사용 */
    W.decoScale = TIER_DECO[S.tier] != null ? TIER_DECO[S.tier] : 1;
    W.fxScale = W.decoScale;
    /* v149: 저사양/비상/지속 저FPS → FX 풀·파티클 상한 50% (게임성·몹 수는 그대로) */
    var lowPool = (S.tier === 'low' || S.tier === 'ultra') || S.degraded || S.lowFps;
    W.fxPoolScale = lowPool ? 0.5 : 1;
    W.lowFps = !!S.lowFps;
  } catch (e) {}
}
function enforceGuards() {
  try {
    var r = W.renderer;
    var preset = (W.QUALITY_PRESETS && W.QUALITY_PRESETS[S.tier]) || null;
    /* 그림자 가드: 그림자 OFF 등급(ultra·low)에서 다른 코드(예: 아케이드 루프)가 다시 켜면 즉시 차단 */
    if (preset && preset.shadow === false && r.shadowMap && r.shadowMap.enabled) {
      r.shadowMap.enabled = false; W._shadowDirty = true;
    }
    /* v149: 모바일은 PCFSoft(2)/VSM(3) 금지 — PCF(1) 상한 고정 (아쿠아3D 등 타 모듈이 PCFSoft 로 덮어써도 복구) */
    if (r.shadowMap && typeof r.shadowMap.type === 'number' && r.shadowMap.type > 1 && isMobileDevice()) {
      r.shadowMap.type = 1; W._shadowDirty = true;
    }
    /* 픽셀비 가드: 외부 코드가 목표보다 '높게' 되돌린 경우만 복구(서바이벌 자체 하향 스케일은 존중) */
    var target = computeTargetPr();
    var cur = currentPr();
    if (cur > target + 0.001) { try { r.setPixelRatio(target); } catch (e) {} }
    /* v126: high 인데 아직 텍스처 anisotropy 를 못 올렸으면 1회 시도(성공하면 이후 프레임은 0비용) */
    if (S.tier === 'high' && !S.anisoApplied) applyHighAnisotropy();
  } catch (e) {}
}
function memoryGuard(now) {
  if (now - S.lastMemCheck < TUNE.memCheckMs) return;
  S.lastMemCheck = now;
  try {
    var mem = window.performance && window.performance.memory;
    if (!mem || !mem.jsHeapSizeLimit) return;
    S.memMB = Math.round(mem.usedJSHeapSize / 1048576);
    var ratio = mem.usedJSHeapSize / mem.jsHeapSizeLimit;
    /* v114: 메모리 압박은 선명 하한(1.0) 위에서만 1단계 하향 — 1.0 아래로는 <25fps 5초 연속(진짜 저사양)만 */
    if (ratio > TUNE.memPressure && S.drsActive && S.stepIdx > CRISP_IDX && (now - S.lastChangeAt) >= TUNE.cooldownMs) {
      stepDown(now, S.avgFps, 'mem', '힙 ' + Math.round(ratio * 100) + '% (' + S.memMB + 'MB) 압박');
    }
  } catch (e) {}
}
function onVisibility() {
  try {
    S.hidden = !!(typeof document !== 'undefined' && document.hidden);
    resetWindow();
    S.lastRenderAt = 0;
  } catch (e) {}
}

/* 렌더 래퍼: 백그라운드 차단 → 가드 → 시야 예산 → FPS 계측(DRS) → 원본 렌더 */
function lowRender(r, scene, camera, orig) {
  try {
    if (typeof document !== 'undefined' && document.hidden) { S.bgSkipped++; resetWindow(); S.lastRenderAt = 0; return; }
    if (S.hidden) S.hidden = false;
    var now = nowMs();
    enforceGuards();
    if (scene) applyViewBudget(scene, camera);
    memoryGuard(now);
    shadowThrottle(r, scene, now);
    pushFrame(now);
  } catch (e) { /* 최적화 모듈 오류가 렌더를 멈추면 안 됨 */ }
  return orig.call(r, scene, camera);
}

/* ================================================================== 5) W.setQuality 래퍼 */
function origSetQuality() { return W._cplOrigSetQuality; }

/* v114: 수동 그래픽 제어 — setGraphics('high'|'medium'|'low') · 'mid' · 'ultra' · 'auto' 100% 호환('medium' 은 'mid' 별칭) */
function normMode(q) {
  if (q === 'medium') q = 'mid';
  return (q === 'auto' || q === 'ultra' || q === 'low' || q === 'mid' || q === 'high') ? q : 'auto';
}
function setQuality(q) {
  var mode = normMode(q);
  var tier = (mode === 'auto') ? ((S.hw && S.hw.tier) || 'mid') : mode;
  var out = null;
  S.applying = true;
  try {
    if (mode === 'auto' || mode === 'ultra') {
      W._autoTier = tier;
      out = origSetQuality().call(W, 'auto');   /* 원본 'auto' 경로가 W._autoTier + QUALITY_PRESETS[tier] 적용 */
      W.qualityMode = mode;                      /* 'ultra' 수동 고정 시 원본이 'auto' 로 덮어쓴 것 복원 */
    } else {
      out = origSetQuality().call(W, mode);
    }
  } catch (e) {
    try { console.warn('[CPL_LOWSPEC setQuality]', e); } catch (e2) {}
  } finally { S.applying = false; }

  S.mode = mode;
  S.tier = tier;
  syncDprCaps();
  S.stepIdx = (TIER_BASE_IDX[tier] != null) ? TIER_BASE_IDX[tier] : CRISP_IDX;
  S.drsActive = (mode === 'auto');
  S.lastChangeAt = -1e9;
  S.drsChanges = 0; S.lastDrsReason = ''; S.lastMemCheck = 0;
  /* v149: 등급 변경 시 떨림·저FPS·그림자 해상도 캡 상태 초기화(원본 setQuality 가 프리셋 shadowSize 를 다시 적용) */
  S.lastUpAt = -1e9; S.flapCount = 0;
  S.lowFps = false; S.lowFpsSince = 0; S.goodFpsSince = 0;
  S.shadowInterval = 0; S.shadowResBase = 0; S.shadowResCap = 0;
  resetWindow(); S.lastRenderAt = 0;
  syncDegraded();
  composeReason();
  syncCaps();
  applyDpr();   /* v114: 등급 프리셋과 DRS 하한을 항상 일치시켜 재적용(선명 하한 1.0 보장) */
  /* v126: high 전환 시 텍스처 anisotropy 를 1회 적용(등급 변경마다 1회 가드 초기화) */
  S.anisoApplied = false;
  if (tier === 'high') applyHighAnisotropy();
  try { if (document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute('data-cpl-lowspec', tier); } catch (e) {}
  /* ultra 는 원본 프리셋(shadow:false) 적용 후 다른 코드가 켜 둔 그림자도 차단 */
  try {
    var preset = (W.QUALITY_PRESETS && W.QUALITY_PRESETS[tier]) || null;
    if (preset && preset.shadow === false && W.renderer && W.renderer.shadowMap && W.renderer.shadowMap.enabled) {
      W.renderer.shadowMap.enabled = false; W._shadowDirty = true;
    }
  } catch (e) {}
  var p = (W.QUALITY_PRESETS && W.QUALITY_PRESETS[tier]) || {};
  return {
    mode: mode, tier: tier,
    pr: currentPr(), dpr: DPR_STEPS[S.stepIdx],
    shadow: !!p.shadow, shadowSize: W.shadowSize, particle: W.particleScale,
    drs: S.drsActive, reason: S.reason, orig: out
  };
}

/* ================================================================== 6) disposeObject (안전 재귀 해제) */
var TEX_KEYS = ['map', 'alphaMap', 'aoMap', 'bumpMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'displacementMap', 'emissiveMap', 'envMap', 'gradientMap', 'iridescenceMap', 'iridescenceThicknessMap', 'lightMap', 'metalnessMap', 'normalMap', 'roughnessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'specularMap', 'thicknessMap', 'transmissionMap', 'anisotropyMap'];

function disposeTexture(tex, seenTex) {
  if (!tex || typeof tex !== 'object' || seenTex.has(tex)) return 0;
  seenTex.add(tex);
  var n = 0;
  try { if (typeof tex.dispose === 'function') { tex.dispose(); n++; } } catch (e) {}
  return n;
}
function disposeMaterial(mat, seenMat, seenTex) {
  if (!mat || typeof mat !== 'object' || seenMat.has(mat)) return 0;
  seenMat.add(mat);
  var n = 0, i, k, u, uv, j;
  for (i = 0; i < TEX_KEYS.length; i++) { k = TEX_KEYS[i]; if (mat[k]) n += disposeTexture(mat[k], seenTex); }
  /* ShaderMaterial uniforms 안의 Texture(배열 포함) */
  try {
    if (mat.uniforms) {
      for (u in mat.uniforms) {
        uv = mat.uniforms[u] && mat.uniforms[u].value;
        if (uv && uv.isTexture) n += disposeTexture(uv, seenTex);
        else if (uv && Array.isArray(uv)) {
          for (j = 0; j < uv.length; j++) if (uv[j] && uv[j].isTexture) n += disposeTexture(uv[j], seenTex);
        }
      }
    }
  } catch (e) {}
  try { if (typeof mat.dispose === 'function') { mat.dispose(); n++; } } catch (e) {}
  return n;
}
function disposeSkeleton(skel, seenSkel, seenTex) {
  if (!skel || typeof skel !== 'object' || seenSkel.has(skel)) return 0;
  seenSkel.add(skel);
  var n = 0;
  try {
    if (skel.boneTexture) { n += disposeTexture(skel.boneTexture, seenTex); try { skel.boneTexture = null; } catch (e) {} }
  } catch (e) {}
  try { if (typeof skel.dispose === 'function') { skel.dispose(); n++; } } catch (e) {}
  return n;
}
/* obj(씬·그룹·메시) 하위 전체를 순환·중복 없이 안전 해제. 반환값 = 해제한 리소스 수.
   opts.detach === true 이면 부모에서도 분리. userData.noDispose === true 인 노드(공유 에셋)는 건너뜀. */
function disposeObject(obj, opts) {
  if (!obj || typeof obj !== 'object') return 0;
  var detach = !!(opts && opts.detach);
  var seenObj = new Set(), seenGeo = new Set(), seenMat = new Set(), seenTex = new Set(), seenSkel = new Set();
  var count = 0;
  var stack = [obj];
  while (stack.length) {
    var o = stack.pop();
    if (!o || typeof o !== 'object' || seenObj.has(o)) continue;
    seenObj.add(o);
    if (o.userData && o.userData.noDispose) continue;
    if (o.geometry && !seenGeo.has(o.geometry)) {
      seenGeo.add(o.geometry);
      try { if (typeof o.geometry.dispose === 'function') { o.geometry.dispose(); count++; } } catch (e) {}
    }
    if (o.material) {
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      for (var mi = 0; mi < mats.length; mi++) count += disposeMaterial(mats[mi], seenMat, seenTex);
    }
    if (o.skeleton) count += disposeSkeleton(o.skeleton, seenSkel, seenTex);
    if (o.children && o.children.length) {
      for (var ci = 0; ci < o.children.length; ci++) stack.push(o.children[ci]);
    }
  }
  if (detach && obj.parent && typeof obj.parent.remove === 'function') {
    try { obj.parent.remove(obj); count++; } catch (e) {}
  }
  return count;
}

/* ================================================================== 7) status · API */
function status() {
  var preset = (W && W.QUALITY_PRESETS && W.QUALITY_PRESETS[S.tier]) || {};
  var r = (W && W.renderer) || {};
  /* v151: 사다리 인덱스 값이 등급 상한(모바일 high 2.25)보다 크면 상한으로 보고 */
  var stepD = DPR_STEPS[S.stepIdx];
  if (S.tier === 'high' && stepD > DPR_MAX_HIGH) stepD = DPR_MAX_HIGH;
  else if (S.tier === 'mid' && stepD > DPR_MAX_MID) stepD = DPR_MAX_MID;
  var maxIdx = (TIER_MAX_IDX[S.tier] != null) ? TIER_MAX_IDX[S.tier] : S.stepIdx;
  var maxD = DPR_STEPS[maxIdx];
  if (S.tier === 'high' && maxD > DPR_MAX_HIGH) maxD = DPR_MAX_HIGH;
  else if (S.tier === 'mid' && maxD > DPR_MAX_MID) maxD = DPR_MAX_MID;
  return {
    version: VERSION,
    ready: !!S.ready,
    tier: S.tier,
    mode: S.mode,
    dpr: Math.round(currentPr() * 1000) / 1000,
    dprStep: stepD,
    dprIndex: S.stepIdx,
    minDpr: DPR_MIN_CRISP,
    crispFloor: DPR_MIN_CRISP,
    maxDpr: maxD,
    dprMaxHigh: DPR_MAX_HIGH,
    dprMaxMid: DPR_MAX_MID,
    mobile: isMobileDevice(),
    shadowThrottle: { applied: !!shadowState.applied, intervalMs: S.shadowInterval || SHADOW_THROTTLE.mobileMs, mobileMs: SHADOW_THROTTLE.mobileMs, lowMs: SHADOW_LOW_MS, updates: shadowState.updates, skipped: shadowState.skipped },
    lowFps: !!S.lowFps,
    lowFpsSteps: S.lowFpsSteps,
    flapCount: S.flapCount || 0,
    recoverHoldMs: recoverHoldMs(),
    shadowResCap: S.shadowResCap || 0,
    fxPoolScale: (W && W.fxPoolScale != null) ? W.fxPoolScale : 1,
    anisoApplied: !!S.anisoApplied,
    anisoTarget: S.anisoTarget,
    anisoCount: S.anisoCount,
    degraded: !!S.degraded,
    severeSince: S.severeSince,
    severeHoldMs: TUNE.severeHoldMs,
    severeFps: TUNE.severeFps,
    avgFps: S.avgFps,
    shadowOn: !!(r.shadowMap && r.shadowMap.enabled),
    particleScale: (W && W.particleScale != null) ? W.particleScale : preset.particle,
    decoScale: (W && W.decoScale != null) ? W.decoScale : (TIER_DECO[S.tier] != null ? TIER_DECO[S.tier] : 1),
    viewScale: TIER_VIEW[S.tier] != null ? TIER_VIEW[S.tier] : 1,
    reason: S.reason,
    drsActive: S.drsActive,
    drsChanges: S.drsChanges,
    hidden: S.hidden,
    bgSkipped: S.bgSkipped,
    memMB: S.memMB,
    hw: S.hw ? { tier: S.hw.tier, gpu: S.hw.gpu, deviceMemory: S.hw.deviceMemory, hardwareConcurrency: S.hw.hardwareConcurrency, isIOSSafari: S.hw.isIOSSafari, mobile: S.hw.mobile, score: S.hw.score } : null
  };
}

function refreshHardware() {
  S.hw = detectHardware(collectEnv());
  S.hwReason = S.hw.reason;
  composeReason();
  syncDprCaps();
  return S.hw;
}

var API = {
  version: VERSION,
  disposeObject: disposeObject,
  status: status,
  detect: function () { return detectHardware(collectEnv()); },
  refreshHardware: refreshHardware,
  setQuality: function (q) { return (W && typeof W.setQuality === 'function') ? W.setQuality(q) : null; },
  _internals: {
    TUNE: TUNE, DPR_STEPS: DPR_STEPS, DPR_MIN_CRISP: DPR_MIN_CRISP, CRISP_IDX: CRISP_IDX,
    get DPR_MAX_HIGH() { return DPR_MAX_HIGH; }, get DPR_MAX_MID() { return DPR_MAX_MID; },
    DPR_MAX_HIGH_MOBILE: DPR_MAX_HIGH_MOBILE, DPR_MAX_HIGH_DESKTOP: DPR_MAX_HIGH_DESKTOP,
    SHADOW_THROTTLE: SHADOW_THROTTLE, SHADOW_LOW_MS: SHADOW_LOW_MS, SHADOW_LOW_SIZE: SHADOW_LOW_SIZE, shadowState: shadowState,
    dprIdxOf: dprIdxOf, isMobileDevice: isMobileDevice, syncDprCaps: syncDprCaps, shadowThrottle: shadowThrottle,
    shadowIntervalMs: shadowIntervalMs, applyShadowResCap: applyShadowResCap, updateLowFps: updateLowFps, recoverHoldMs: recoverHoldMs,
    TIER_BASE_IDX: TIER_BASE_IDX, TIER_MAX_IDX: TIER_MAX_IDX,
    TIER_VIEW: TIER_VIEW, TIER_DECO: TIER_DECO, ULTRA_PRESET: ULTRA_PRESET, GPU_LOW_RE: GPU_LOW_RE,
    detectHardware: detectHardware, collectEnv: collectEnv, state: S, normMode: normMode,
    computeTargetPr: computeTargetPr, applyHighAnisotropy: applyHighAnisotropy, getMaxAnisotropy: getMaxAnisotropy
  }
};
Object.defineProperty(API, 'tier', { enumerable: true, get: function () { return S.tier; } });
Object.defineProperty(API, 'ready', { enumerable: true, get: function () { return S.ready; } });
window.CPL_LOWSPEC = API;
D.LOWSPEC = API;

/* ================================================================== 8) 초기화 */
function init() {
  if (!W || !W.renderer || !W.QUALITY_PRESETS || typeof W.setQuality !== 'function') return false;
  if (S.ready) return true;
  if (!W.QUALITY_PRESETS.ultra) W.QUALITY_PRESETS.ultra = ULTRA_PRESET;
  try { if (typeof window.W === 'undefined') window.W = W; } catch (e) {} /* 브리프 표기 window.W ↔ 실제 window.CPL.W 별칭(기존 정의 없음) */

  S.hw = detectHardware(collectEnv());
  S.hwReason = S.hw.reason;
  syncDprCaps();
  S.hidden = !!(typeof document !== 'undefined' && document.hidden);

  /* 원본 setQuality 저장 후 래핑 */
  W._cplOrigSetQuality = W.setQuality;
  W.setQuality = function (q) { return setQuality(q); };
  /* 원본 2초 FPS 프로브(첫 2초 뒤 low/mid/high 덮어쓰기) 대체 — DRS 가 상시 담당 */
  W.startAutoFpsProbe = function () { if (S.applying || !S.ready) return true; if (S.mode === 'auto') S.drsActive = true; return true; };

  /* 렌더 래퍼 */
  var r = W.renderer;
  var origRender = r.render;
  r.render = function (scene, camera) { return lowRender(r, scene, camera, origRender); };

  /* 백그라운드 가드 */
  try {
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', onVisibility);
  } catch (e) {}

  S.ready = true;
  setQuality('auto');   /* 감지된 등급 즉시 적용(게임 boot 의 applySettings 가 저장된 gfxMode 로 다시 호출 가능) */
  return true;
}

try { init(); } catch (e) { try { console.warn('[CPL_LOWSPEC init]', e); } catch (e2) {} }
})(window.CPL);

;

/* ─── [3/3] petland-perf-hud.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v113 — 실기기 성능·누수 자동 감시 진단 HUD (window.CPL_PERF)
   petland-lowspec.js 바로 다음에 드롭인(다른 파일 수정 0 · 외부 CSS 0 · 인라인 스타일만). 제공 기능:
   1) 초경량 링버퍼 프로파일러(GC 0 · 프레임 영향 < 0.05ms)
      · 최근 120프레임: fps · avgMs(프레임 간격 평균) · p95Ms · maxMs · jankCount(>50ms) · longFrames(>100ms) · cpuAvgMs/cpuP95Ms(render 호출 CPU 시간)
      · renderer.info 자동 탐지: calls · tris · points · lines · textures · geometries · programs
      · JS Heap(performance.memory, 지원 시) · 환경(UA·DPR·뷰포트·코어·메모리)
   2) 자동 누수 급증 감시기
      · 10초 윈도우별 textures/geometries 추세 기록(trend, 최근 30윈도우)
      · 3연속 급증(윈도우마다 +40 이상) → leakAlerts 기록 + 선택 콜백 onLeak(report)
      · CPL_LOWSPEC 자동 등급(tier·mode·dpr·avgFps…) 상태를 통합 스냅샷에 포함
   3) 콤팩트 진단 오버레이 (?debug=1 또는 CPL_PERF.toggle()/show())
      · 평소엔 완전 숨김(DOM·타이머 0, 유저 화면 방해 0)
      · 표시 시에만 좌하단 초슬림 무테두리 60% 알약: `FPS · p95 · Calls · Tex · Tier` + 1탭 `복사`(리포트 JSON 클립보드)
      · localStorage 키 `cpl-perf-hud-v1` 에 표시 상태 저장 · 모든 API/DOM/WebGL 부재 시에도 예외 0

   API (window.CPL_PERF · window.CPL.PERF):
     CPL_PERF.show() / hide() / toggle() / isVisible()
     CPL_PERF.snapshot()            통합 스냅샷(위 1~3 전부)
     CPL_PERF.copy()                리포트 JSON 클립보드 복사 → Promise<boolean>
     CPL_PERF.leakAlerts            누수 급증 알림 배열(복사본)
     CPL_PERF.onLeak = fn           누수 알림 콜백 fn(report) · CPL_PERF.setLeakCallback(fn)
     CPL_PERF.trend()               10초 윈도우 추세 배열(복사본)
     CPL_PERF.attach(renderer, name) 추가 렌더러(미니게임 등) 수동 계측
     CPL_PERF.configure({ leakWindowMs, leakThreshold, leakStreak, onLeak, hudRefreshMs, … })
     CPL_PERF.reset()
   통합(1줄): <script src="js/petland-perf-hud.js?v=174"></script> 를 petland-lowspec.js <script> 바로 다음에 추가 */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
if (window.CPL_PERF && window.CPL_PERF.ready) return; /* 중복 로드 가드(이중 래핑 방지) */

var VERSION = 'v113-perf-hud-1';
var STORE_KEY = 'cpl-perf-hud-v1';
var HUD_ID = 'cpl-perf-hud';

/* ---------- 상수 (테스트/튜닝용으로 _internals.TUNE 으로도 접근) ---------- */
var TUNE = {
  ringCap: 128,          /* 링버퍼 용량(2의 거듭제곱) */
  windowFrames: 120,     /* 통계 창 = 최근 120프레임 */
  jankMs: 50,            /* > 50ms = jank */
  longMs: 100,           /* > 100ms = long frame */
  gapResetMs: 3000,      /* 3초 초과 프레임 공백 = 일시정지·백그라운드 복귀 → 표본 제외 */
  sameFrameMs: 1,        /* 1ms 안의 연속 render 호출 = 같은 프레임(멀티패스·이중 렌더러)으로 합산 */
  leakWindowMs: 10000,   /* 누수 추세 윈도우 10초 */
  leakThreshold: 40,     /* 윈도우당 급증 기준(+40 이상) */
  leakStreak: 3,         /* 3연속 급증 시 알림 */
  leakTrendCap: 30,      /* 추세 보관 윈도우 수 */
  leakAlertCap: 20,      /* 알림 보관 수 */
  heapCheckMs: 1000,     /* performance.memory 읽기 스로틀 */
  hudRefreshMs: 250,     /* 알약 갱신 주기(표시 중에만) */
  copyFeedbackMs: 1200,  /* 복사됨 표시 시간 */
  discoverMs: 1000       /* 렌더러 자동 탐지 주기 */
};

/* ---------- 시계·유틸 ---------- */
var _perf = null;
try { if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') _perf = performance; } catch (e0) {}
if (!_perf) { try { if (window.performance && typeof window.performance.now === 'function') _perf = window.performance; } catch (e1) {} }
function nowMs() { try { return _perf ? _perf.now() : Date.now(); } catch (e) { return Date.now(); } }
function wallNow() { try { return Date.now(); } catch (e) { return 0; } }
function round(v, d) { var m = Math.pow(10, d == null ? 1 : d); return Math.round((+v || 0) * m) / m; }
function unrefTimer(t) { try { if (t && typeof t.unref === 'function') t.unref(); } catch (e) {} }
function setIntervalSafe(fn, ms) {
  if (typeof fn !== 'function') return 0;
  try { if (typeof setInterval === 'function') { var t = setInterval(fn, ms); unrefTimer(t); return t || 0; } } catch (e) {}
  return 0;
}
function clearIntervalSafe(t) { try { if (t && typeof clearInterval === 'function') clearInterval(t); } catch (e) {} }
function setTimeoutSafe(fn, ms) {
  try { if (typeof setTimeout === 'function') { var t = setTimeout(fn, ms); unrefTimer(t); return t || 0; } } catch (e) {}
  return 0;
}
function clearTimeoutSafe(t) { try { if (t && typeof clearTimeout === 'function') clearTimeout(t); } catch (e) {} }
function getNavigator() {
  try { if (typeof navigator !== 'undefined' && navigator) return navigator; } catch (e0) {}
  try { if (window.navigator) return window.navigator; } catch (e1) {}
  return null;
}
function hasDom() { try { return (typeof document !== 'undefined') && !!document && typeof document.createElement === 'function'; } catch (e) { return false; } }

/* ---------- 상태 ---------- */
var S = {
  ready: false,
  entries: [],          /* [{ renderer, name, orig, wrapped, live, secondary, auto }] */
  active: null,         /* 마지막으로 프레임을 시작한 렌더러 엔트리 */
  memEntry: null,       /* 현재 textures/geometries 를 읽고 있는 렌더러(메모리 값은 렌더러별) */
  lastFrameStart: -1,   /* -1 = 아직 프레임 없음(0 도 유효한 시각이므로 별도 센티널) */
  accCalls: 0, accTris: 0, accPoints: 0, accLines: 0, accCpu: 0,   /* 현재 프레임 누적(멀티패스 합산) */
  framesTotal: 0,
  hidden: false,
  hudVisible: false,
  hudEl: null, hudTxt: null, hudBtn: null,
  hudTimer: 0, copyTimer: 0, discoverTimer: 0,
  hudTimerMs: 0,
  domReadyHooked: false, visBound: false, disposed: false,
  onLeak: null,
  lastError: null,
  startedAt: wallNow()
};

/* ---------- 최신 renderer.info (매 프레임 갱신, 할당 0) ---------- */
var info = { calls: 0, tris: 0, points: 0, lines: 0, textures: 0, geometries: 0, programs: 0 };

/* ---------- JS Heap 캐시 ---------- */
var heap = { supported: false, usedMB: 0, totalMB: 0, limitMB: 0, pct: 0, readAt: 0 };

/* ---------- 프레임 링버퍼 (매 프레임 할당 0) ---------- */
var RING_MASK = TUNE.ringCap - 1;
var dtBuf = new Float64Array(TUNE.ringCap);    /* 프레임 간격 ms */
var cpuBuf = new Float64Array(TUNE.ringCap);   /* render 호출 CPU ms */
var rbHead = 0, rbLen = 0;
var scratchA = new Float64Array(TUNE.ringCap); /* p95 계산용(할당 0) */
var scratchB = new Float64Array(TUNE.ringCap);
var win = { frames: 0, fps: 0, avgMs: 0, p95Ms: 0, maxMs: 0, jankCount: 0, longFrames: 0, cpuAvgMs: 0, cpuP95Ms: 0 };

/* ---------- 누수 감시 상태 ---------- */
var leak = {
  winStart: 0,
  prevTex: 0, prevGeo: 0,
  hasBaseline: false,
  streakTex: 0, streakGeo: 0,
  trend: [],
  alerts: []
};

/* ================================================================== 1) 링버퍼·통계 */
function pushSample(dt, cpu) {
  dtBuf[rbHead] = dt;
  cpuBuf[rbHead] = cpu > 0 ? cpu : 0;
  rbHead = (rbHead + 1) & RING_MASK;
  if (rbLen < TUNE.ringCap) rbLen++;
  S.framesTotal++;
}

/* 120개 소규모 삽입 정렬(할당 0) */
function sortSmall(a, n) {
  for (var i = 1; i < n; i++) {
    var v = a[i], j = i - 1;
    while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; }
    a[j + 1] = v;
  }
}

/* 최근 min(rbLen, windowFrames) 프레임 통계를 win 에 계산(공유 객체 · 할당 0) */
function computeWindow() {
  var cap = TUNE.ringCap;
  var n = rbLen < TUNE.windowFrames ? rbLen : TUNE.windowFrames;
  win.frames = n;
  if (n <= 0) {
    win.fps = 0; win.avgMs = 0; win.p95Ms = 0; win.maxMs = 0;
    win.jankCount = 0; win.longFrames = 0; win.cpuAvgMs = 0; win.cpuP95Ms = 0;
    return win;
  }
  var sum = 0, csum = 0, mx = 0, jank = 0, lng = 0;
  var idx = rbHead - 1;
  for (var k = 0; k < n; k++) {
    if (idx < 0) idx += cap;
    var v = dtBuf[idx], c = cpuBuf[idx];
    scratchA[k] = v; scratchB[k] = c;
    sum += v; csum += c;
    if (v > mx) mx = v;
    if (v > TUNE.jankMs) jank++;
    if (v > TUNE.longMs) lng++;
    idx--;
  }
  sortSmall(scratchA, n);
  sortSmall(scratchB, n);
  var pi = Math.ceil(0.95 * n) - 1;   /* nearest-rank p95 */
  if (pi < 0) pi = 0;
  if (pi >= n) pi = n - 1;
  win.avgMs = sum / n;
  win.fps = win.avgMs > 0 ? 1000 / win.avgMs : 0;
  win.p95Ms = scratchA[pi];
  win.maxMs = mx;
  win.jankCount = jank;
  win.longFrames = lng;
  win.cpuAvgMs = csum / n;
  win.cpuP95Ms = scratchB[pi];
  return win;
}

/* ================================================================== 2) 누수 급증 감시 */
function leakRebase() {
  leak.hasBaseline = false;
  leak.prevTex = 0; leak.prevGeo = 0;
  leak.streakTex = 0; leak.streakGeo = 0;
  leak.winStart = 0;
}

function copyAlerts() {
  var out = [];
  for (var i = 0; i < leak.alerts.length; i++) {
    var a = leak.alerts[i];
    out.push({ type: a.type, at: a.at, wallAt: a.wallAt, metric: a.metric, delta: a.delta, value: a.value, threshold: a.threshold, streak: a.streak, windowMs: a.windowMs });
  }
  return out;
}

function copyTrend() {
  var out = [];
  for (var i = 0; i < leak.trend.length; i++) {
    var e = leak.trend[i];
    out.push({ t: e.t, textures: e.textures, geometries: e.geometries, dTex: e.dTex, dGeo: e.dGeo });
  }
  return out;
}

function emitLeak(t, metric, delta, value) {
  var recent = [];
  var start = leak.trend.length - TUNE.leakStreak;
  if (start < 0) start = 0;
  for (var i = start; i < leak.trend.length; i++) {
    var e = leak.trend[i];
    recent.push({ t: e.t, textures: e.textures, geometries: e.geometries, dTex: e.dTex, dGeo: e.dGeo });
  }
  var alert = {
    type: 'leak', at: Math.round(t), wallAt: wallNow(), metric: metric, delta: delta, value: value,
    threshold: TUNE.leakThreshold, streak: TUNE.leakStreak, windowMs: TUNE.leakWindowMs
  };
  leak.alerts.push(alert);
  if (leak.alerts.length > TUNE.leakAlertCap) leak.alerts.shift();
  var cb = S.onLeak;
  if (typeof cb === 'function') {
    var report = null;
    try {
      report = snapshot();
      report.alert = alert;
      report.recent = recent;
      report.metric = metric;
      report.delta = delta;
      report.value = value;
    } catch (e2) { report = { alert: alert, recent: recent, metric: metric, delta: delta, value: value }; }
    try { cb(report); } catch (e3) { try { S.lastError = 'onLeak: ' + String((e3 && e3.message) || e3); } catch (e4) {} }
  }
}

/* 10초 윈도우 종료 시 1회 호출(윈도우당 1개 소형 객체만 생성) */
function evaluateLeakWindow(t, textures, geometries) {
  textures = +textures || 0; geometries = +geometries || 0;
  var dTex = null, dGeo = null;
  if (leak.hasBaseline) {
    dTex = textures - leak.prevTex;
    dGeo = geometries - leak.prevGeo;
  }
  leak.trend.push({ t: Math.round(t), textures: textures, geometries: geometries, dTex: dTex, dGeo: dGeo });
  if (leak.trend.length > TUNE.leakTrendCap) leak.trend.shift();
  if (leak.hasBaseline) {
    if (dTex >= TUNE.leakThreshold) leak.streakTex++; else leak.streakTex = 0;
    if (dGeo >= TUNE.leakThreshold) leak.streakGeo++; else leak.streakGeo = 0;
    if (leak.streakTex >= TUNE.leakStreak) { leak.streakTex = 0; emitLeak(t, 'textures', dTex, textures); }
    if (leak.streakGeo >= TUNE.leakStreak) { leak.streakGeo = 0; emitLeak(t, 'geometries', dGeo, geometries); }
  }
  leak.prevTex = textures; leak.prevGeo = geometries;
  leak.hasBaseline = true;
}

/* 프레임 경로에서 호출 — 10초마다 한 번만 실제 평가(그 외 비용: 뺄셈 1회) */
function maybeLeakTick(t, entry) {
  if (entry !== S.memEntry) return;
  if (leak.winStart === 0 || t < leak.winStart) { leak.winStart = t; return; }
  if (t - leak.winStart >= TUNE.leakWindowMs) {
    leak.winStart = t;
    evaluateLeakWindow(t, info.textures, info.geometries);
  }
}

/* ================================================================== 3) renderer.info · heap · lowspec */
function readHeapThrottled(t) {
  if (t - heap.readAt < TUNE.heapCheckMs) return;
  heap.readAt = t;
  try {
    var pm = null;
    try { if (typeof performance !== 'undefined' && performance && performance.memory) pm = performance.memory; } catch (e0) {}
    if (!pm) { try { if (window.performance && window.performance.memory) pm = window.performance.memory; } catch (e1) {} }
    if (pm && typeof pm.usedJSHeapSize === 'number') {
      heap.supported = true;
      heap.usedMB = round(pm.usedJSHeapSize / 1048576, 1);
      heap.totalMB = round((pm.totalJSHeapSize || 0) / 1048576, 1);
      heap.limitMB = round((pm.jsHeapSizeLimit || 0) / 1048576, 1);
      heap.pct = pm.jsHeapSizeLimit ? round(pm.usedJSHeapSize / pm.jsHeapSizeLimit * 100, 1) : 0;
    } else {
      heap.supported = false;
    }
  } catch (e) { heap.supported = false; }
}

/* render 호출 직후 info 를 읽는다(할당 0 · 예외는 밖에서 삼킴) */
function readInfoInto(entry, t1) {
  var r = entry.renderer;
  var inf = r && r.info;
  if (S.memEntry !== entry) {      /* 렌더러 전환 = 메모리 수치 비교 불가 → 기준 재설정 */
    S.memEntry = entry;
    leakRebase();
    leak.winStart = t1;
  }
  if (!inf) {
    info.calls = 0; info.tris = 0; info.points = 0; info.lines = 0;
    info.textures = 0; info.geometries = 0; info.programs = 0;
    return;
  }
  var rd = inf.render || null;
  if (rd) {
    var c = +rd.calls || 0, tr = +rd.triangles || 0, pt = +rd.points || 0, ln = +rd.lines || 0;
    if (inf.autoReset === false) { S.accCalls = c; S.accTris = tr; S.accPoints = pt; S.accLines = ln; } /* 앱이 직접 누적·리셋하는 경우 합산 금지 */
    else { S.accCalls += c; S.accTris += tr; S.accPoints += pt; S.accLines += ln; }
    info.calls = S.accCalls | 0; info.tris = S.accTris | 0; info.points = S.accPoints | 0; info.lines = S.accLines | 0;
  }
  var mem = inf.memory || null;
  if (mem) { info.textures = (+mem.textures || 0) | 0; info.geometries = (+mem.geometries || 0) | 0; }
  var pr = inf.programs;
  if (pr && typeof pr.length === 'number') info.programs = pr.length | 0;
  else if (typeof pr === 'number') info.programs = pr | 0;
  else info.programs = 0;
}

function readLowspec() {
  try {
    var ls = (typeof window !== 'undefined' && window.CPL_LOWSPEC) || D.LOWSPEC || null;
    if (!ls) return null;
    if (typeof ls.status === 'function') {
      var st = ls.status();
      if (st && typeof st === 'object') return st;
    }
    return null;
  } catch (e) { return null; }
}

function getTier() {
  var st = readLowspec();
  if (st && st.tier) return String(st.tier);
  try { var wl = (typeof window !== 'undefined') ? window.CPL_LOWSPEC : null; if (wl && wl.tier) return String(wl.tier); } catch (eW) {}
  try { if (D.LOWSPEC && D.LOWSPEC.tier) return String(D.LOWSPEC.tier); } catch (e0) {}
  try { var W = D.W || window.W; if (W && W.quality) return String(W.quality); } catch (e1) {}
  return null;
}

/* ================================================================== 4) 렌더 래퍼(프레임 계측) */
function readRendererCandidates() {
  var out = [];
  function add(r, name) {
    if (r && typeof r.render === 'function' && out.indexOf(r) === -1) out.push({ r: r, name: name });
  }
  try { if (D.W) add(D.W.renderer, 'world'); } catch (e0) {}
  try { if (window.W && (!D.W || window.W !== D.W)) add(window.W.renderer, 'world'); } catch (e1) {}
  try { var a3 = D.V108 && D.V108.aqua3D; if (a3) add(a3.renderer, 'aqua3d'); } catch (e2) {}
  return out;
}

function hookEntry(entry) {
  var r = entry.renderer;
  if (!r || typeof r.render !== 'function') return false;
  if (r.__cplPerfEntry && r.__cplPerfEntry.live) return false;
  var orig = r.render;
  entry.orig = orig;
  var wrapped = function (scene, camera) {
    if (S.hidden) return orig.call(this, scene, camera);
    var t0 = nowMs();
    var newFrame = (S.lastFrameStart < 0) || ((t0 - S.lastFrameStart) >= TUNE.sameFrameMs) || (t0 < S.lastFrameStart);
    if (newFrame) {
      if (S.lastFrameStart >= 0) {
        var dt = t0 - S.lastFrameStart;
        if (dt > 0 && dt <= TUNE.gapResetMs) pushSample(dt, S.accCpu);
      }
      S.lastFrameStart = t0;
      S.accCalls = 0; S.accTris = 0; S.accPoints = 0; S.accLines = 0; S.accCpu = 0;
      S.active = entry;
    }
    var ret;
    try {
      ret = (arguments.length === 2) ? orig.call(this, scene, camera) : orig.apply(this, arguments);
    } catch (err) {
      try { S.lastError = 'render: ' + String((err && err.message) || err); } catch (e1) {}
      throw err;
    }
    var t1 = nowMs();
    try {
      S.accCpu += (t1 - t0);
      readInfoInto(entry, t1);
      maybeLeakTick(t1, entry);
      readHeapThrottled(t1);
    } catch (e2) { try { S.lastError = 'perf: ' + String((e2 && e2.message) || e2); } catch (e3) {} }
    return ret;
  };
  try {
    r.render = wrapped;
    r.__cplPerfEntry = entry;
  } catch (e4) { return false; }
  entry.wrapped = wrapped;
  entry.live = true;
  return true;
}

function attach(renderer, name, secondary, auto) {
  if (!renderer || typeof renderer.render !== 'function') return false;
  var ex = renderer.__cplPerfEntry;
  if (ex && ex.live) return true;
  var entry = { renderer: renderer, name: name || 'custom', orig: null, wrapped: null, live: false, secondary: !!secondary, auto: !!auto };
  if (!hookEntry(entry)) return false;
  S.entries.push(entry);
  return true;
}

function detachEntry(entry) {
  if (!entry) return;
  entry.live = false;
  try {
    if (entry.renderer && entry.renderer.__cplPerfEntry === entry) {
      entry.renderer.render = entry.orig;
      entry.renderer.__cplPerfEntry = null;
    }
  } catch (e) {}
  var i = S.entries.indexOf(entry);
  if (i >= 0) S.entries.splice(i, 1);
  if (S.active === entry) S.active = null;
  if (S.memEntry === entry) { S.memEntry = null; leakRebase(); }
}

/* 자동 탐지: W.renderer(영구) + 아쿠아3D 등 동적 렌더러(활성인 동안만) — 매 주기 할당 0 */
function discover() {
  try {
    if (S.disposed) return; /* dispose 이후 재부착 금지 */
    if (typeof document !== 'undefined' && document && document.hidden) return; /* 백그라운드에서는 탐색 중단 */
    var wr = null, wName = 'world';
    try { if (D.W) wr = D.W.renderer || null; } catch (e0) {}
    if (wr && typeof wr.render === 'function') {
      var ex = wr.__cplPerfEntry;
      if (!(ex && ex.live)) attach(wr, wName, false, false);
    }
    try {
      if (window.W && window.W !== D.W) {
        var wr2 = window.W.renderer || null;
        if (wr2 && typeof wr2.render === 'function') {
          var ex1 = wr2.__cplPerfEntry;
          if (!(ex1 && ex1.live)) attach(wr2, wName, false, false);
        }
      }
    } catch (eW) {}
    var a3r = null;
    try { var a3 = D.V108 && D.V108.aqua3D; if (a3) a3r = a3.renderer || null; } catch (e2) {}
    for (var i = S.entries.length - 1; i >= 0; i--) {
      var en = S.entries[i];
      if (en.auto && en.renderer !== a3r) detachEntry(en);
    }
    if (a3r && typeof a3r.render === 'function') {
      var ex2 = a3r.__cplPerfEntry;
      if (!(ex2 && ex2.live)) attach(a3r, 'aqua3d', true, true);
    }
  } catch (e1) { try { S.lastError = 'discover: ' + String((e1 && e1.message) || e1); } catch (e2) {} }
}

function bindVisibility() {
  if (S.visBound) return;
  try {
    if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibilityChange);
      S.visBound = true;
    }
  } catch (e) {}
}
function unbindVisibility() {
  if (!S.visBound) return;
  try { if (typeof document !== 'undefined' && document && typeof document.removeEventListener === 'function') document.removeEventListener('visibilitychange', onVisibilityChange); } catch (e) {}
  S.visBound = false;
}

function stopHudTimer() {
  if (S.hudTimer) clearIntervalSafe(S.hudTimer);
  S.hudTimer = 0;
  S.hudTimerMs = 0;
}
/* HUD 갱신 타이머는 항상 하나만 — 새로 걸기 전에 반드시 기존 것을 지운다 */
function startHudTimer() {
  stopHudTimer();
  if (!hasDom()) return 0;
  S.hudTimerMs = TUNE.hudRefreshMs;
  S.hudTimer = setIntervalSafe(updateHud, S.hudTimerMs);
  return S.hudTimer;
}
function ensureHudTimer() {
  if (S.hudTimer) return S.hudTimer;
  return startHudTimer();
}
function startDiscoverTimer() {
  if (S.discoverTimer) return S.discoverTimer;
  S.discoverTimer = setIntervalSafe(discover, TUNE.discoverMs);
  return S.discoverTimer;
}

function onVisibilityChange() {
  try {
    S.hidden = !!(typeof document !== 'undefined' && document && document.hidden);
    S.lastFrameStart = -1;
    leakRebase();
  } catch (e) {}
}

/* ================================================================== 5) 통합 스냅샷 */
function readEnv() {
  var out = { ua: '', dpr: 0, vw: 0, vh: 0, sw: 0, sh: 0, cores: 0, mem: 0, hidden: false };
  try {
    var nav = getNavigator();
    if (nav) { out.ua = String(nav.userAgent || '').slice(0, 128); out.cores = nav.hardwareConcurrency || 0; out.mem = nav.deviceMemory || 0; }
  } catch (e0) {}
  try { out.dpr = round(window.devicePixelRatio || 0, 2); out.vw = window.innerWidth || 0; out.vh = window.innerHeight || 0; } catch (e1) {}
  try { if (window.screen) { out.sw = window.screen.width || 0; out.sh = window.screen.height || 0; } } catch (e2) {}
  try { out.hidden = !!(typeof document !== 'undefined' && document && document.hidden); } catch (e3) {}
  return out;
}

function snapshot() {
  try { discover(); } catch (e0) {}
  computeWindow();
  var ls = readLowspec();
  var tier = (ls && ls.tier) ? String(ls.tier) : null;
  if (!tier) { try { var wl = (typeof window !== 'undefined') ? window.CPL_LOWSPEC : null; if (wl && wl.tier) tier = String(wl.tier); } catch (eW) {} }
  if (!tier) { try { if (D.LOWSPEC && D.LOWSPEC.tier) tier = String(D.LOWSPEC.tier); } catch (e1) {} }
  if (!tier) { try { var W = D.W || window.W; if (W && W.quality) tier = String(W.quality); } catch (e2) {} }
  var act = S.active;
  return {
    v: 1,
    version: VERSION,
    at: wallNow(),
    attached: S.entries.length > 0,
    renderer: act ? act.name : null,
    windowFrames: TUNE.windowFrames,
    frames: win.frames,
    totalFrames: S.framesTotal,
    fps: round(win.fps, 1),
    avgMs: round(win.avgMs, 2),
    p95Ms: round(win.p95Ms, 2),
    maxMs: round(win.maxMs, 1),
    jankCount: win.jankCount,
    longFrames: win.longFrames,
    cpuAvgMs: round(win.cpuAvgMs, 2),
    cpuP95Ms: round(win.cpuP95Ms, 2),
    calls: info.calls | 0,
    tris: info.tris | 0,
    points: info.points | 0,
    lines: info.lines | 0,
    textures: info.textures | 0,
    geometries: info.geometries | 0,
    programs: info.programs | 0,
    heap: { supported: !!heap.supported, usedMB: heap.usedMB, totalMB: heap.totalMB, limitMB: heap.limitMB, pct: heap.pct },
    tier: tier,
    lowspec: ls,
    leak: { windowMs: TUNE.leakWindowMs, threshold: TUNE.leakThreshold, streakTarget: TUNE.leakStreak, alertCount: leak.alerts.length, trend: copyTrend() },
    leakAlerts: copyAlerts(),
    hud: !!S.hudVisible,
    env: readEnv(),
    lastError: S.lastError || null
  };
}

/* ================================================================== 6) 콤팩트 진단 오버레이 */
function readStoredHud() {
  try {
    var st = window.localStorage;
    if (!st) return null;
    var raw = st.getItem(STORE_KEY);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') return { hud: !!o.hud };
    if (typeof o === 'boolean') return { hud: o };
  } catch (e) {}
  return null;
}

function writeStoredHud(visible) {
  try {
    var st = window.localStorage;
    if (!st) return false;
    st.setItem(STORE_KEY, JSON.stringify({ v: 1, hud: !!visible, updatedAt: wallNow() }));
    return true;
  } catch (e) { return false; }
}

function isDebugQuery() {
  try {
    var search = '';
    if (window.location && typeof window.location.search === 'string') search = window.location.search;
    if (!search) return false;
    if (typeof URLSearchParams !== 'undefined') {
      var v = new URLSearchParams(search).get('debug');
      if (v === null) return false;
      v = String(v).toLowerCase();
      return v === '1' || v === 'true' || v === 'on' || v === 'yes';
    }
    return /[?&]debug=(1|true|on|yes)(?:&|$)/i.test(search);
  } catch (e) { return false; }
}

function ensureHudEl() {
  if (S.hudEl) return S.hudEl;
  if (!hasDom()) return null;
  var root = null;
  try { root = document.body || document.documentElement || null; } catch (e0) {}
  if (!root) {
    try {
      if (document.addEventListener && !S.domReadyHooked) {
        S.domReadyHooked = true;
        document.addEventListener('DOMContentLoaded', function () { S.domReadyHooked = false; if (S.hudVisible) updateHud(); });
      }
    } catch (e1) {}
    return null;
  }
  var el = document.createElement('div');
  try {
    el.id = HUD_ID;
    el.setAttribute('data-cpl-perf', 'hud');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', '성능 진단 HUD');
    var st = el.style;
    st.position = 'fixed';
    st.left = 'calc(8px + env(safe-area-inset-left, 0px))';
    st.bottom = 'calc(8px + env(safe-area-inset-bottom, 0px))';
    st.zIndex = '99998';
    st.display = 'inline-flex';
    st.alignItems = 'center';
    st.maxWidth = 'calc(100vw - 16px)';
    st.margin = '0';
    st.padding = '0 2px 0 10px';
    st.border = '0';
    st.borderRadius = '999px';
    st.background = 'rgba(0, 0, 0, 0.6)';
    st.color = '#ffffff';
    st.fontFamily = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
    st.fontSize = '12px';
    st.fontWeight = '600';
    st.lineHeight = '1.2';
    st.letterSpacing = '0';
    st.whiteSpace = 'nowrap';
    st.boxSizing = 'border-box';
    st.overflow = 'hidden';
    st.pointerEvents = 'auto';
    st.textAlign = 'left';
    st.userSelect = 'none';
    st.webkitUserSelect = 'none';
    st.touchAction = 'manipulation';

    var txt = document.createElement('span');
    txt.setAttribute('data-cpl-perf', 'text');
    txt.style.minWidth = '0';
    txt.style.overflow = 'hidden';
    txt.style.textOverflow = 'ellipsis';
    txt.style.letterSpacing = '0';
    txt.textContent = 'FPS –';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-cpl-perf', 'copy');
    btn.setAttribute('aria-label', '성능 진단 리포트 복사');
    btn.textContent = '복사';
    var bs = btn.style;
    bs.margin = '0 0 0 4px';
    bs.padding = '4px 9px';
    bs.border = '0';
    bs.borderRadius = '999px';
    bs.background = 'rgba(255, 255, 255, 0.22)';
    bs.color = '#ffffff';
    bs.fontFamily = 'inherit';
    bs.fontSize = '12px';
    bs.fontWeight = '700';
    bs.lineHeight = '1.15';
    bs.whiteSpace = 'nowrap';
    bs.cursor = 'pointer';
    bs.outline = 'none';
    bs.flex = '0 0 auto';
    bs.minHeight = '24px';
    bs.display = 'inline-block';
    bs.touchAction = 'manipulation';
    bs.webkitTapHighlightColor = 'transparent';
    btn.addEventListener('click', function (ev) {
      try { if (ev && ev.stopPropagation) ev.stopPropagation(); } catch (e2) {}
      try { copyReport(); } catch (e3) {}
    });

    el.appendChild(txt);
    el.appendChild(btn);
    root.appendChild(el);
    S.hudEl = el; S.hudTxt = txt; S.hudBtn = btn;
  } catch (e) {
    try { S.lastError = 'hud: ' + String((e && e.message) || e); } catch (e4) {}
    return null;
  }
  updateHud();
  return el;
}

function updateHud() {
  if (!S.hudVisible) return;
  try {
    if (!S.hudEl) { if (!ensureHudEl()) return; }
    if (!S.hudTxt) return;
    try { discover(); } catch (e0) {}
    computeWindow();
    var fr = win.frames;
    var tier = getTier() || '—';
    var s = 'FPS ' + (fr ? Math.round(win.fps) : '–')
      + ' · p95 ' + (fr ? Math.round(win.p95Ms) + 'ms' : '–')
      + ' · Calls ' + (info.calls | 0)
      + ' · Tex ' + (info.textures | 0)
      + ' · Tier ' + tier;
    if (S.hudTxt.textContent !== s) S.hudTxt.textContent = s;
  } catch (e1) { try { S.lastError = 'hudUpdate: ' + String((e1 && e1.message) || e1); } catch (e2) {} }
}

function setCopyLabel(text, resetMs) {
  var btn = S.hudBtn;
  if (!btn) return;
  try { btn.textContent = text; } catch (e0) {}
  if (S.copyTimer) { clearTimeoutSafe(S.copyTimer); S.copyTimer = 0; }
  if (resetMs > 0) {
    S.copyTimer = setTimeoutSafe(function () {
      S.copyTimer = 0;
      try { if (S.hudBtn) S.hudBtn.textContent = '복사'; } catch (e1) {}
    }, resetMs);
  }
}

function fallbackCopy(text) {
  try {
    if (!hasDom() || !document.body || typeof document.execCommand !== 'function') return false;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      if (typeof ta.select === 'function') ta.select();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, text.length);
      ok = !!document.execCommand('copy');
    } catch (e1) { ok = false; }
    try { if (ta.parentNode && ta.parentNode.removeChild) ta.parentNode.removeChild(ta); } catch (e2) {}
    return ok;
  } catch (e3) { return false; }
}

function resolved(value) {
  try { if (typeof Promise !== 'undefined' && Promise.resolve) return Promise.resolve(value); } catch (e) {}
  return value;
}

function copyReport() {
  var json = '';
  try { json = JSON.stringify(snapshot()); } catch (e0) { json = '{}'; }
  function done(ok) {
    try { setCopyLabel(ok ? '복사됨' : '복사 실패', TUNE.copyFeedbackMs); } catch (e1) {}
    return !!ok;
  }
  try {
    var nav = getNavigator();
    var cb = nav && nav.clipboard;
    if (cb && typeof cb.writeText === 'function') {
      var p = cb.writeText(json);
      if (p && typeof p.then === 'function') {
        return p.then(function () { return done(true); }, function () { return done(fallbackCopy(json)); });
      }
      return resolved(done(true));
    }
  } catch (e2) {}
  return resolved(done(fallbackCopy(json)));
}

function show(opts) {
  try {
    S.disposed = false;
    S.hudVisible = true;
    if (!opts || opts.persist !== false) writeStoredHud(true);
    bindVisibility();
    startDiscoverTimer();
    ensureHudEl();
    updateHud();
    ensureHudTimer();
    return true;
  } catch (e) { try { S.lastError = 'show: ' + String((e && e.message) || e); } catch (e1) {} return !!S.hudVisible; }
}

function hide(opts) {
  try {
    S.hudVisible = false;
    if (!opts || opts.persist !== false) writeStoredHud(false);
    stopHudTimer();
    if (S.copyTimer) { clearTimeoutSafe(S.copyTimer); S.copyTimer = 0; }
    var el = S.hudEl;
    if (el && el.parentNode && el.parentNode.removeChild) {
      try { el.parentNode.removeChild(el); } catch (e0) {}
    }
    S.hudEl = null; S.hudTxt = null; S.hudBtn = null;
  } catch (e) {}
  return false;
}

function toggle() { return S.hudVisible ? hide() : show(); }

/* ================================================================== 7) 설정·초기화 리셋 */
function reset() {
  rbHead = 0; rbLen = 0;
  S.framesTotal = 0;
  S.lastFrameStart = -1;
  S.accCalls = 0; S.accTris = 0; S.accPoints = 0; S.accLines = 0; S.accCpu = 0;
  info.calls = 0; info.tris = 0; info.points = 0; info.lines = 0;
  info.textures = 0; info.geometries = 0; info.programs = 0;
  heap.supported = false; heap.usedMB = 0; heap.totalMB = 0; heap.limitMB = 0; heap.pct = 0; heap.readAt = 0;
  leak.trend.length = 0;
  leak.alerts.length = 0;
  leakRebase();
  computeWindow();
  return true;
}

function configure(opts) {
  if (!opts || typeof opts !== 'object') return API;
  function num(k, min, max) {
    var v = opts[k];
    if (typeof v === 'number' && isFinite(v) && v >= min && v <= max) TUNE[k] = v;
  }
  num('leakWindowMs', 100, 3600000);
  num('leakThreshold', 1, 100000);
  num('leakStreak', 1, 100);
  num('hudRefreshMs', 50, 60000);
  num('jankMs', 1, 10000);
  num('longMs', 1, 10000);
  num('gapResetMs', 100, 600000);
  num('copyFeedbackMs', 100, 10000);
  if ('onLeak' in opts) S.onLeak = (typeof opts.onLeak === 'function') ? opts.onLeak : null;
  if (S.hudVisible || S.hudTimer) startHudTimer(); /* 새 주기로 재가동 — 이전 타이머는 stopHudTimer 가 먼저 정리 */
  return API;
}

function dispose() {
  try { hide({ persist: false }); } catch (e0) {}
  if (S.discoverTimer) { clearIntervalSafe(S.discoverTimer); S.discoverTimer = 0; }
  unbindVisibility();
  S.disposed = true;
  for (var i = S.entries.length - 1; i >= 0; i--) detachEntry(S.entries[i]);
}

var API = {
  version: VERSION,
  show: show,
  hide: hide,
  toggle: toggle,
  isVisible: function () { return !!S.hudVisible; },
  snapshot: snapshot,
  copy: copyReport,
  copyReport: copyReport,
  trend: copyTrend,
  setLeakCallback: function (fn) { S.onLeak = (typeof fn === 'function') ? fn : null; return API; },
  configure: configure,
  attach: function (renderer, name) { return attach(renderer, name, true); },
  reset: reset,
  dispose: dispose,
  _internals: {
    TUNE: TUNE, state: S, info: info, heap: heap, leak: leak, win: win,
    computeWindow: computeWindow, pushSample: pushSample, sortSmall: sortSmall,
    evaluateLeakWindow: evaluateLeakWindow, maybeLeakTick: maybeLeakTick,
    readInfoInto: readInfoInto, readHeapThrottled: readHeapThrottled,
    readLowspec: readLowspec, getTier: getTier, snapshot: snapshot,
    discover: discover, attach: attach, detachEntry: detachEntry, hookEntry: hookEntry,
    updateHud: updateHud, ensureHudEl: ensureHudEl, copyReport: copyReport, fallbackCopy: fallbackCopy,
    isDebugQuery: isDebugQuery, readStoredHud: readStoredHud, writeStoredHud: writeStoredHud,
    onVisibilityChange: onVisibilityChange, dispose: dispose, nowMs: nowMs,
    startHudTimer: startHudTimer, stopHudTimer: stopHudTimer, ensureHudTimer: ensureHudTimer,
    startDiscoverTimer: startDiscoverTimer, bindVisibility: bindVisibility, unbindVisibility: unbindVisibility
  }
};
Object.defineProperty(API, 'ready', { enumerable: true, get: function () { return !!S.ready; } });
Object.defineProperty(API, 'visible', { enumerable: true, get: function () { return !!S.hudVisible; } });
Object.defineProperty(API, 'tier', { enumerable: true, get: function () { return getTier(); } });
Object.defineProperty(API, 'leakAlerts', { enumerable: true, get: function () { return copyAlerts(); } });
Object.defineProperty(API, 'onLeak', {
  enumerable: true,
  get: function () { return S.onLeak; },
  set: function (fn) { S.onLeak = (typeof fn === 'function') ? fn : null; }
});
window.CPL_PERF = API;
D.PERF = API;

/* ================================================================== 8) 초기화 */
function init() {
  try {
    if (hasDom()) {
      try { S.hidden = !!document.hidden; } catch (e0) {}
      bindVisibility();
    }
    discover();
    var stored = readStoredHud();
    var want = isDebugQuery() || !!(stored && stored.hud);
    S.ready = true;
    if (want) show({ persist: false });   /* ?debug=1 · 저장된 설정 모두 '저장' 없이 표시 */
    startDiscoverTimer();                 /* 탐지 타이머도 단일 인스턴스만 */
  } catch (e2) {
    try { S.lastError = 'init: ' + String((e2 && e2.message) || e2); } catch (e3) {}
    S.ready = true;
  }
}

try { init(); } catch (e4) {
  try { console.warn('[CPL_PERF init]', e4); } catch (e5) {}
  S.ready = true;
}
})(window.CPL);

;
