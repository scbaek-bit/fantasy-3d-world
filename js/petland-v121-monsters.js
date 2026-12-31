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
