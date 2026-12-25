/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.2 — 5개 모험가 클래스 · 초보 장비 세트 · 무기 성장 · 필드 액션(콤보/스킬/회피) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE; const W = D.W;

D.HERO_CLASSES = {
  knight:    { cls: 'knight',    ko: '기사',     role: '균형 · 방패 막기',      file: 'assets/heroes/knight.glb',       weapon: '기사 입문 검',   atk: 12, spd: 7.4, range: 2.6,  cd: 0.46, hits: 3, color: '#c9d6e8', skill: '방패 강타', skillDesc: '전방으로 방패 돌진 강타! 넉백 + 기절', desc: '3연속 참격! 방패로 받는 피해 -25%. 어떤 상황도 안정적인 올라운더.', atkClip: '1H_Melee_Attack_Slice_Horizontal', atkClip2: '1H_Melee_Attack_Chop', icon: 'sword' },
  barbarian: { cls: 'barbarian', ko: '버서커',   role: '광역 회전 · 강한 넉백',  file: 'assets/heroes/barbarian.glb',    weapon: '견습생 도끼',   atk: 22, spd: 6.9, range: 3.2,  cd: 0.95, hits: 1, color: '#ff9a7a', skill: '회전 베기', skillDesc: '주변 360° 광역 회전 참격 + 거대한 밀치기', desc: '느리지만 넓고 묵직한 회전 베기! 큰 피해와 강한 밀치기.', atkClip: '2H_Melee_Attack_Spin', atkClip2: '2H_Melee_Attack_Slice', icon: 'axe' },
  mage:      { cls: 'mage',      ko: '마법사',   role: '원거리 마법 · 범위 폭발', file: 'assets/heroes/mage.glb',         weapon: '초보 마법봉',   atk: 9,  spd: 7.0, range: 9.5,  cd: 0.80, hits: 1, color: '#b08cff', skill: '유성 낙하', skillDesc: '전방에 유성 3연 폭발 — 넓은 범위 마법 피해', desc: '원거리 마법탄을 발사해 폭발 범위 피해! 안전한 거리에서 싸워요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', icon: 'staff' },
  rogue:     { cls: 'rogue',     ko: '로그',     role: '초고속 연격 · 대시 강타', file: 'assets/heroes/rogue_hooded.glb', weapon: '낡은 쌍단검', atk: 5,  spd: 8.3, range: 2.1,  cd: 0.24, hits: 1, color: '#8ce690', skill: '그림자 돌진', skillDesc: '그림자 속으로 순간 돌진 — 지나간 자리를 연격!', desc: '엄청나게 빠른 연격! 4타마다 적에게 대시해 강타를 날려요.', atkClip: '1H_Melee_Attack_Stab', atkClip2: '1H_Melee_Attack_Slice_Diagonal', icon: 'dagger' },
  ranger:    { cls: 'ranger',    ko: '레인저',   role: '빠른 화살 · 백스텝 회피', file: 'assets/heroes/rogue.glb',        weapon: '수련생 활',     atk: 7,  spd: 7.9, range: 10.5, cd: 0.42, hits: 1, color: '#7fe0c0', skill: '연속 화살', skillDesc: '전방 부채꼴 5연 화살 폭풍!', desc: '빠른 화살을 연사! 공격 후 뒤로 살짝 물러나며 회피해요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Throw', icon: 'bow', tint: 0x5fd6a0 }
};
D.HERO_ORDER = ['knight', 'barbarian', 'mage', 'rogue', 'ranger'];
D.HERO_TINTS = [
  { ko: '기본',   hex: null },
  { ko: '장밋빛', hex: 0xff7a9c },
  { ko: '하늘빛', hex: 0x5fc8ff },
  { ko: '숲빛',   hex: 0x7fe08a },
  { ko: '골드빛', hex: 0xffd45e }
];

/* 장비 성장: 시작 장비는 소박, 강화하면 ATK·공격속도·무기 광채 상승 */
W.heroGear = function(){
  const h = D.game.hero || (D.game.hero = { cls: 'knight', gearLv: 1 });
  if (!D.HERO_CLASSES[h.cls]) h.cls = 'knight';
  const c = D.HERO_CLASSES[h.cls]; const g = Math.max(1, h.gearLv || 1);
  const atk = Math.round(c.atk + (g - 1) * Math.max(1.5, c.atk * 0.24));
  const cd = +(c.cd * (1 - Math.min(0.3, (g - 1) * 0.035))).toFixed(3);
  const weapon = (g <= 1 ? c.weapon : g <= 3 ? c.weapon.replace(/^.*?(검|도끼|봉|단검|활)$/, '강화 $1') : '전설의 ' + c.weapon.replace(/^.*?(검|도끼|봉|단검|활)$/, '$1'));
  const tint = D.HERO_TINTS[(h.tint | 0) % D.HERO_TINTS.length] || D.HERO_TINTS[0];
  return { cls: h.cls, ko: c.ko, role: c.role, weapon, gearLv: g, atk, spd: c.spd, range: c.range, cd, hits: c.hits, desc: c.desc, skill: c.skill, skillDesc: c.skillDesc, color: c.color, icon: c.icon, glow: Math.min(1, (g - 1) * 0.28), tint: tint.hex, tintIdx: (h.tint | 0) % D.HERO_TINTS.length, lvl: Math.max(1, h.lvl || 1), xp: Math.max(0, h.xp || 0) };
};
W.heroAttackStats = function(){ return W.heroGear(); };

/* 절차적 무기 메시 (클래스 무기 + 강화 광채) */
function buildWeaponProp(cls, gearLv, style){
  // v10.0: 성기사=망치 · 사제=축복의 홀 · 흑기사=심연의 대검 · 마녀=별빛 빗자루 · 드루이드=자연 지팡이 · 닌자/뱀파이어=단검
  if (cls === 'ninja' || cls === 'vampire') cls = 'rogue';
  else if (cls === 'druid') cls = 'mage';
  const g = new THREE.Group(); const glow = Math.min(1, Math.max(0, (gearLv - 1) * 0.3)); const sty = style || 'A';
  const mm = (col, em) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.7, emissive: em || 0x000000, emissiveIntensity: glow * 1.2, envMapIntensity: 0.8 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.2, metalness: 0.9, emissive: 0x66ccff, emissiveIntensity: glow * 0.9 });
  if (cls === 'paladin') {
    /* 성스러운 망치 — 자루 + 거대한 황금 망치 머리 */
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd45e, roughness: 0.28, metalness: 0.85, emissive: 0xffb020, emissiveIntensity: 0.35 + glow });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.15, 8), mm(0xa9782f)); shaft.position.y = 0.36; g.add(shaft);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.3), gold); head.position.y = 1.0; g.add(head);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.34), edge); band.position.y = 1.0; g.add(band);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), gold); tip.position.y = 1.26; g.add(tip);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gold); pom.position.y = -0.24; g.add(pom);
  } else if (cls === 'cleric') {
    /* 축복의 홀 — 황금 구슬과 고리 머리 */
    const gold = new THREE.MeshStandardMaterial({ color: 0xffe08a, roughness: 0.3, metalness: 0.8, emissive: 0xffc040, emissiveIntensity: 0.3 + glow });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.2, 8), mm(0xe8d8b0)); shaft.position.y = 0.42; g.add(shaft);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), gold); orb.position.y = 1.14; g.add(orb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 8, 20), gold); ring.position.y = 1.14; g.add(ring);
  } else if (cls === 'blackknight') {
    /* 심연의 대검 — 길고 넓은 흑철 검신 */
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2440, roughness: 0.3, metalness: 0.85, emissive: 0x5a2aff, emissiveIntensity: 0.35 + glow });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.05), dark); blade.position.y = 0.84; g.add(blade);
    const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.5, 0.06), new THREE.MeshStandardMaterial({ color: 0xb9a8ff, emissive: 0x8a5aff, emissiveIntensity: 0.8 + glow, metalness: 0.9, roughness: 0.2 })); edgeL.position.set(0.1, 0.84, 0); g.add(edgeL);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.1), mm(0x6a5a9a)); guard.position.y = 0.1; g.add(guard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 6), mm(0x3a2a4a)); hilt.position.y = -0.08; g.add(hilt);
  } else if (cls === 'witch') {
    /* 별빛 빗자루 — 긴 자루 + 보랏빛 빗솔 */
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6), mm(0x6a4a8a)); shaft.position.y = 0.5; g.add(shaft);
    const brush = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0xb07aff, emissive: 0x8a3dff, emissiveIntensity: 0.5 + glow, roughness: 0.6 })); brush.position.y = 1.42; g.add(brush);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0xfff0a8, emissive: 0xffc83d, emissiveIntensity: 1.0 + glow })); star.position.y = 1.74; g.add(star); g.userData.orb = star;
  } else if (cls === 'knight') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.035), edge); blade.position.y = 0.6; g.add(blade);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.08), mm(0xd8b04a)); guard.position.y = 0.1; g.add(guard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 6), mm(0x6a4a2a)); hilt.position.y = -0.05; g.add(hilt);
    // v9.4: 검 손(handslotr)에 붙어 있던 회색 방패 디스크 제거 — 방패는 왼손(boneL)의 shieldProp 하나만!
  } else if (cls === 'barbarian') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.25, 6), mm(0x7a5a3a)); handle.position.y = 0.55; g.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.09), edge); head.position.set(0.2, 1.08, 0); g.add(head);
    const head2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.08), edge); head2.position.set(-0.16, 1.08, 0); g.add(head2);
  } else if (cls === 'mage') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.4, 6), mm(0x8a6ad0)); staff.position.y = 0.6; g.add(staff);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: 0xd0b8ff, emissive: 0x8f5aff, emissiveIntensity: 0.9 + glow, roughness: 0.2 })); orb.position.y = 1.38; g.add(orb); g.userData.orb = orb;
  } else if (cls === 'rogue') {
    /* v9.8-C: 쌍단검 부채(±0.32) → 손잡이가 원점(0,0)에 오는 단검 1자루 프로토타입 (오른손/왼손 손뼈에 각각 부착) */
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.6, 0.028), edge); b.position.y = 0.46; g.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), edge); tip.position.y = 0.84; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.07), mm(0xd8b04a)); guard.position.y = 0.15; g.add(guard);
    const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.2, 6), mm(0x333333)); h2.position.y = 0.03; g.add(h2);
  } else {
    /* v9.8-C: 활 — 손잡이(그립)가 정확히 원점(0,0)에 오도록 토러스 호를 재배치 + 시위 */
    const R = 0.48, ARC = Math.PI * 1.15;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(R, 0.032, 6, 20, ARC), mm(0x9a6a3a)); bow.rotation.z = Math.PI - ARC / 2; bow.position.x = R; g.add(bow);
    const tipX = R * (1 + Math.cos(ARC / 2)), tipY = R * Math.sin(ARC / 2);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, tipY * 2, 5), new THREE.MeshBasicMaterial({ color: 0xf4f0e6 })); str.position.set(tipX, 0, 0); g.add(str);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.2, 8), mm(0x6a4a2a)); wrap.position.y = 0; wrap.rotation.z = 0.0; g.add(wrap);
  }
  // v9.5 장비 룩: A=기본 · B=강화(레어) 조금 크고 푸른 광채 · C=전설 황금 광채
  if (sty === 'B') { g.scale.setScalar(1.12); g.traverse(o => { if (o.isMesh && o.material) { try { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.setHex(0x2a8cff); o.material.emissiveIntensity = Math.max(0.5, glow); } if (o.material.color) o.material.color.lerp(new THREE.Color(0xbfe4ff), 0.25); } catch (e) {} } }); }
  else if (sty === 'C') { g.scale.setScalar(1.28); g.traverse(o => { if (o.isMesh && o.material) { try { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.setHex(0xffb020); o.material.emissiveIntensity = 0.9; } if (o.material.color) o.material.color.lerp(new THREE.Color(0xffd45e), 0.5); } catch (e) {} } }); }
  return g;
}
W.buildWeaponProp = buildWeaponProp;

/* 클래스 히어로 모델 (KayKit 4종 + 레인저는 로그 모델 초록 틴트) */
W.makeClassHero = function(cls, opt){
  opt = opt || {};
  const def = D.HERO_CLASSES[cls] || D.HERO_CLASSES.knight;
  const bank = W.ASSETS.heroes || {}; const g = bank[cls] || W.ASSETS.hero || W.ASSETS.heroes && W.ASSETS.heroes.knight;
  if (!g) return W.makeHero ? W.makeHero() : null;
  const gear = W.heroGear ? W.heroGear() : { gearLv: 1 };
  const model = THREE.SkeletonUtils.clone(g.scene);
  /* v9.9: 공유 KayKit 클립의 root.scale 트랙이 모델 루트 자체에 바인딩되어 스케일을 1 로 되돌리던 문제 — 모델 루트에 고유 이름 부여 */
  try { model.name = 'CPLHeroModel_' + cls; } catch (e) {}
  /* v10.0 (#42677): Mystery 7클래스 GLB 루트가 X축 180° 뒤집혀 내보내져 공유 클립과 겹치면 거꾸로 섰다 → 루트 회전 정리 후 바운딩으로 다시 정규화 */
  try { if (model.rotation && Math.abs(model.rotation.x) > 3.0) { model.rotation.x = 0; model.updateMatrixWorld(true); } } catch (e) {}
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model); const rawH = Math.max(0.01, box.max.y - box.min.y);
  const s = (opt.height || 1.42) / rawH; model.scale.setScalar(s); model.position.y = -box.min.y * s;
  /* v9.9 (#42282): '기본'(hex null) 은 원래 색 그대로 · 분홍/파랑/초록/노랑 은 텍스처 재질에도 실제로 틴트 적용 */
  const tintHex = (opt.tint !== undefined) ? opt.tint : (gear.tint != null ? gear.tint : null);
  // v9.2 무기 중복 버그 근본 수정: KayKit GLB 에 내장된 정적 무기/방패/보조손 메시를 전부 숨긴다
  const BUILTIN_WEAPON_RE = /(1h_|2h_|offhand|knife|sword|axe|dagger|crossbow|bow|staff|wand|shield|mug|arrow|quiver|blade|club|weapon|hammer)/i;
  model.traverse(o => { if (o.name && BUILTIN_WEAPON_RE.test(o.name) && o.name !== 'handslot.r' && o.name !== 'handslot.l') { o.visible = false; if (o.isMesh || o.isSkinnedMesh) { try { o.frustumCulled = false; } catch (e) {} } } });
  model.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) {
        const mm = o.material.clone(); mm.userData = mm.userData || {};
        if (mm.envMapIntensity != null) mm.envMapIntensity = 0.78;
        if (def.tint && mm.color) mm.color.lerp(new THREE.Color(def.tint), 0.42);
        if (tintHex != null && mm.color) { mm.color.lerp(new THREE.Color(tintHex), mm.map ? 0.62 : 0.5); }
        if (W.heroEmissiveFix === undefined) W.heroEmissiveFix = 1;
        if (gear.glow > 0 && mm.emissive) { mm.emissive.setHex(0x334466); mm.emissiveIntensity = gear.glow * 0.25; }
        o.material = mm;
      }
    }
  });
  const mixer = new THREE.AnimationMixer(model);
  const byName = {}; (g.animations || []).forEach(c => byName[c.name] = c);
  /* v9.9: Mystery Series 7클래스 GLB(성기사·닌자·마녀·흑기사·뱀파이어·드루이드·사제)에는 애니메이션 클립이 없다.
     KayKit Adventurers(knight.glb · Animations 1.1)의 전체 리그 클립 라이브러리를 같은 뼈 이름(root/hips/spine/chest/upperarm.l·r/…/handslotl·r/upperleg…)으로 바인딩해
     모든 12클래스가 Idle · Walk · Run · Attack(1H/2H/Spellcast) · Jump · Dodge · Cheer · Hit 를 실제로 재생한다. (T-포즈 0) */
  let animSrc = 'own';
  if (!Object.keys(byName).length) {
    const H = W.ASSETS.heroes || {};
    const srcG = (H.knight && H.knight.animations && H.knight.animations.length) ? H.knight : ((W.ASSETS.hero && W.ASSETS.hero.animations && W.ASSETS.hero.animations.length) ? W.ASSETS.hero : null);
    if (srcG) { (srcG.animations || []).forEach(c => { if (!byName[c.name]) byName[c.name] = c; }); animSrc = 'shared:' + (H.knight === srcG ? 'knight' : 'hero'); }
    if (W.heroAnimLib) Object.keys(W.heroAnimLib).forEach(k => { if (!byName[k]) byName[k] = W.heroAnimLib[k]; });
    /* v10.0 (#42677): Mystery 7클래스는 KayKit IK 헬퍼/root·hips 트랙이 없는 뼈 이름에 바인딩되면 루트 자체를 뒤집는다(π 회전)
       → 이 리그에 실제로 존재하는 뼈 이름 트랙만 남기고 root/hips 트랙은 제거해 항상 머리 위·발 아래로 세운다. */
    try {
      const _boneSet = new Set(); model.traverse(o => { if (o.name) _boneSet.add(o.name); });
      Object.keys(byName).forEach(k => {
        const c0 = byName[k]; if (!c0 || !c0.tracks) return;
        const tr = c0.tracks.filter(t => { const n = t.name || ''; const node = n.substring(0, n.lastIndexOf('.')); return _boneSet.has(node) && !/^(root|hips)$/i.test(node); });
        if (tr.length && tr.length !== c0.tracks.length) {
          let nc = null;
          try { nc = new THREE.AnimationClip(k, c0.duration, tr.map(t => t.clone())); } catch (e) { nc = null; }
          if (nc && nc.tracks && nc.tracks.length) byName[k] = nc;
        }
      });
    } catch (e) {}
  }
  const acts = {};
  const take = (k, names) => { for (const n of names) if (byName[n]) { acts[k] = mixer.clipAction(byName[n]); return; } };
  take('Idle', ['Idle']); take('Running_A', ['Running_A', 'Running_B']); take('Walking_A', ['Walking_A']);
  take('Attack', [def.atkClip, '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop']); take('Attack2', [def.atkClip2, '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab']); take('Block', ['Block', 'Blocking']);
  take('Dodge', ['Dodge_Forward', 'Dodge_Backward']); take('Cheer', ['Cheer']); take('Hit', ['Hit_A']); take('Spell', ['Spellcast_Shoot', 'Spellcast_Raise']); take('Jump', ['Jump_Full_Short', 'Jump_Idle', 'Jump_Land']); take('Walk', ['Walking_A']); take('Run', ['Running_A', 'Running_B']);
  if (acts.Idle) acts.Idle.play();
  /* v9.9: Mystery 클래스 GLB 는 바인드 포즈 스케일이 KayKit 리그와 달라 공유 클립을 씌우면 스킨 결과가 4배·아래로 어긋난다(흑기사 거대화).
     첫 Idle 포즈를 적용한 뒤 실제 스킨된 월드 바운딩 박스(three r149 SkinnedMesh.boneTransform)로 키 1.42m · 발바닥 y=0 에 정확히 맞춘다. */
  let _normScaleFix = 0, _normPosFix = null;
  if (animSrc !== 'own') {
    try {
      /* Idle 클립을 한 주기 샘플링하며 스킨된 월드 바운딩(y 최소·최대) 누적 → 키 1.42m · 발바닥 y=0 정확히 고정 */
      const _v = new THREE.Vector3(); let yMin = 1e9, yMax = -1e9, cnt = 0;
      for (let k6 = 0; k6 < 8; k6++) {
        mixer.update(0.125); model.updateMatrixWorld(true);
        model.traverse(o => {
          if ((o.isSkinnedMesh || o.isMesh) && o.geometry && o.visible !== false) {
            const pa = o.geometry.attributes && o.geometry.attributes.position; if (!pa) return;
            const step = Math.max(1, Math.floor(pa.count / 200));
            for (let i = 0; i < pa.count; i += step) {
              _v.fromBufferAttribute(pa, i);
              try { if (o.isSkinnedMesh && o.boneTransform) o.boneTransform(i, _v); else if (o.isSkinnedMesh && o.applyBoneTransform) o.applyBoneTransform(i, _v); } catch (e) {}
              _v.applyMatrix4(o.matrixWorld);
              if (!isFinite(_v.y)) continue;
              if (_v.y < yMin) yMin = _v.y; if (_v.y > yMax) yMax = _v.y; cnt++;
            }
          }
        });
      }
      const hNow = yMax - yMin;
      if (cnt > 8 && isFinite(hNow) && hNow > 0.05) {
        const k = (opt.height || 1.42) / hNow;
        if (Math.abs(k - 1) > 0.02) { model.scale.multiplyScalar(k); _normScaleFix = model.scale.x; _normPosFix = -yMin * k; model.position.y = _normPosFix; model.updateMatrixWorld(true); }
        W._lastHeroNorm = { cls, k: +k.toFixed(3), hNow: +hNow.toFixed(2), yMin: +yMin.toFixed(2) };
      }
    } catch (e) {}
  }
  const group = new THREE.Group(); group.add(model);
  // 무기 소품 (오른손 근처에 부착)
  const prop = buildWeaponProp(cls, gear.gearLv, gear.equipStyle || 'A'); // v9.5: 장착 무기 스타일(3D 손모델 즉시 교체)
  // 애니메이션 손뼈(handslot.r)에 정확히 부착 → 달리기/콤보/스킬/환호 모두 손을 따라 함께 휘둘러진다
  model.updateMatrixWorld(true);
  // v9.3: KayKit 리그의 실제 뼈 이름은 'handslotr' / 'handslotl' (점 없음) — 구 이름도 함께 탐색
  const _findBone = (names) => { for (const n of names) { const o = model.getObjectByName(n); if (o) return o; } return null; };
  const boneR = _findBone(['handslotr', 'handslot.r', 'handr', 'hand.r']);
  const boneL = _findBone(['handslotl', 'handslot.l', 'handl', 'hand.l']);
  // v9.4: KayKit 리그에 handslotr/handslotl 의 자식으로 붙어 있는 내장 무기·방패·보조손 메시를 전부 비표시 (이름 누락분 포함)
  [boneR, boneL].forEach(b => { if (!b) return; b.children.forEach(ch => { if (ch.name !== 'held_prop') { ch.visible = false; if (ch.isMesh || ch.isSkinnedMesh) { try { ch.frustumCulled = false; } catch (e) {} } } }); });
  const attachToBone = (bone, obj, opt2) => {
    opt2 = opt2 || {};
    if (!bone) { group.add(obj); obj.position.set(0.32, 0.68, 0.16); return false; }
    const ws = new THREE.Vector3(); bone.getWorldScale(ws); const inv = 1 / Math.max(0.0001, ws.x || 1);
    const holder = new THREE.Group(); holder.name = 'held_prop';
    holder.scale.setScalar(inv);
    holder.rotation.set(opt2.rx || 0, opt2.ry || 0, opt2.rz || 0);
    holder.position.set(opt2.px || 0, opt2.py || 0, opt2.pz || 0);
    holder.add(obj); bone.add(holder);
    return true;
  };
  // 손잡이(로컬 y=0 부근)가 손바닥 가운데에 오도록 미세 보정
  /* v10.0: Mystery 7클래스는 손뼈 로컬 축이 반대라 무기가 아래로 꺾였다 → rx+π 로 바로 세움 */
  const _isMystery = ['paladin', 'blackknight', 'cleric', 'witch', 'ninja', 'vampire', 'druid'].indexOf(cls) >= 0;
  const wr = _isMystery ? (cls === 'ninja' || cls === 'vampire' ? { rx: Math.PI, rz: -0.08, py: 0.01 } : { rx: Math.PI + 0.05, rz: -0.12, py: 0.02 }) : cls === 'ranger' ? { rx: 0.05, rz: 0.2, py: 0.0, ry: 0.15 } : cls === 'mage' ? { rx: 0.15, rz: 0.12, py: 0.02 } : cls === 'barbarian' ? { rx: -0.1, rz: -0.1, py: 0.02 } : cls === 'rogue' ? { rx: 0.0, rz: -0.08, py: 0.01 } : { rx: 0.05, rz: -0.12, py: 0.02 };
  attachToBone(boneR, prop, wr);
  /* v9.8-C: 쌍단검(로그·닌자·뱀파이어)은 왼손에도 같은 단검 1자루를 손뼈(handslotl)에 부착 */
  if (cls === 'rogue' || cls === 'ninja' || cls === 'vampire') {
    const propL = buildWeaponProp('rogue', gear.gearLv, gear.equipStyle || 'A');
    attachToBone(boneL, propL, _isMystery ? { rx: Math.PI, rz: 0.08, py: 0.01, ry: -0.1 } : { rx: 0.0, rz: 0.08, py: 0.01, ry: -0.1 });
  }
  let shieldProp = null;
  if (cls === 'knight') {
    shieldProp = new THREE.Group();
    const shStyle = gear.shieldStyle || 'A';
    // v9.7: 밋밋한 회색 원판 → 로열 블루 방패면 + 골드 테두리 + 보스/십자 엠블럼의 깔끔한 라운드 실드
    const faceCol = shStyle === 'B' ? 0xffd45e : 0x2f57c8;
    const rimCol = shStyle === 'B' ? 0xfff0b0 : 0xffd45e;
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 24), new THREE.MeshStandardMaterial({ color: faceCol, roughness: 0.35, metalness: 0.55, emissive: shStyle === 'B' ? 0xaa6a10 : 0x1a2f66, emissiveIntensity: (shStyle === 'B' ? 0.5 : 0.25) + gear.glow * 0.7 }));
    sm.rotation.x = Math.PI / 2; shieldProp.add(sm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.045, 10, 28), new THREE.MeshStandardMaterial({ color: rimCol, metalness: 0.85, roughness: 0.22 }));
    shieldProp.add(rim);
    const bossMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, metalness: 0.85, roughness: 0.22 });
    for (const s of [1, -1]) {
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), bossMat); boss.position.z = s * 0.045; shieldProp.add(boss);
      const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.035), bossMat); vbar.position.z = s * 0.036; shieldProp.add(vbar);
      const hbar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.035), bossMat); hbar.position.z = s * 0.036; shieldProp.add(hbar);
    }
    attachToBone(boneL, shieldProp, { rx: 1.45, py: 0.02, rz: 0.2 });
  } else if (cls === 'barbarian') {
    shieldProp = new THREE.Group();
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.5, metalness: 0.3, emissive: 0x442200, emissiveIntensity: 0.2 + gear.glow * 0.6 }));
    sm.rotation.x = Math.PI / 2; shieldProp.add(sm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 6, 16), new THREE.MeshStandardMaterial({ color: 0xb0b8c8, metalness: 0.8, roughness: 0.3 })); ring.position.z = 0.01; shieldProp.add(ring);
    attachToBone(boneL, shieldProp, { rx: 1.45, py: 0.02, rz: 0.2 });
  }
  const glowSp = gear.glow > 0 ? new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: new THREE.Color(def.color), transparent: true, opacity: 0.55 * gear.glow, depthWrite: false, blending: THREE.AdditiveBlending })) : null;
  if (glowSp) { glowSp.position.set(0.34, 1.0, 0.18); glowSp.scale.setScalar(1.0); group.add(glowSp); }
  // 발밑 접지 그림자
  try { W.addContactShadow && W.addContactShadow({ group, height: 1.42 }, 0.5, 0.55); } catch (e) {}
  const api = {
    cls, group, model, mixer, acts, animSrc, clipCount: Object.keys(byName).length, cur: 'Idle', height: 1.42, prop, glowSp, gearLv: gear.gearLv, shieldProp,
    boneR, boneL, propL: (cls === 'rogue' || cls === 'ninja' || cls === 'vampire') ? (boneL && boneL.children.find(c => c.name === 'held_prop') || null) : null,
    play(n, ts, once){
      let a = acts[n] || acts.Idle; if (!a) return;
      if (this.cur === n && !once) { if (ts) a.timeScale = ts; return; }
      const pv = acts[this.cur]; a.reset(); a.timeScale = ts || 1;
      if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
      if (pv && pv !== a && pv.isRunning()) { a.play(); try { a.crossFadeFrom(pv, 0.1, false); } catch (e) {} } else { a.fadeIn(0.1).play(); }
      this.cur = n; if (once) this._onceT = a.getClip().duration;
    },
    attack(opt){
      opt = opt || {}; const target = opt.dur || 0.42; const name = opt.alt && acts.Attack2 ? 'Attack2' : 'Attack';
      const clip = acts[name] || acts.Idle; const cd0 = clip && clip.getClip ? clip.getClip().duration : 1.0;
      const ts = Math.max(1.2, Math.min(3.6, cd0 / Math.max(0.18, target)));
      this.play(name, ts, true); this._atkT = target; this._atkName = name;
    },
    block(){ this.play('Block', 1.6, true); this._atkT = 0.4; },
    dash(){ this.play('Dodge', 1.8, true); this._atkT = 0.32; },
    cheer(){ this.play('Cheer', 1, true); this._atkT = 0.8; },
    update(dt){
      if (mixer) mixer.update(dt);
      /* v9.9: 공유 KayKit 클립이 첫 업데이트에서 모델 스케일을 1 로 되돌리므로 정규화 스케일을 매 프레임 고정 */
      if (_normScaleFix) {
        model.scale.setScalar(_normScaleFix); if (_normPosFix != null) model.position.y = _normPosFix;
        if (!api._normChecked) {
          api._normChecked = true;
          try {
            model.updateMatrixWorld(true);
            const v7 = new THREE.Vector3(); let lo = 1e9, c7 = 0;
            model.traverse(o => { if (o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) { const pa = o.geometry.attributes.position; const st7 = Math.max(1, Math.floor(pa.count / 240)); for (let i7 = 0; i7 < pa.count; i7 += st7) { v7.fromBufferAttribute(pa, i7); try { if (o.boneTransform) o.boneTransform(i7, v7); else if (o.applyBoneTransform) o.applyBoneTransform(i7, v7); } catch (e) {} v7.applyMatrix4(o.matrixWorld); if (isFinite(v7.y)) { if (v7.y < lo) lo = v7.y; c7++; } } } });
            if (c7 > 8 && isFinite(lo) && Math.abs(lo) > 0.01) { _normPosFix = (_normPosFix || 0) - lo; model.position.y = _normPosFix; model.updateMatrixWorld(true); }
          } catch (e) {}
        }
      }
      if (this.prop && this.prop.userData.orb) { this.prop.userData.orb.rotation.y += dt * 3; this.prop.userData.orb.position.y = 1.38 + Math.sin(performance.now() * 0.004) * 0.03; }
      if (glowSp) glowSp.material.opacity = (0.4 + 0.2 * Math.sin(performance.now() * 0.005)) * Math.min(1, (this.gearLv - 1) * 0.35);
      if (this._atkT > 0) { this._atkT -= dt; if (this._atkT <= 0 && this.cur !== 'Idle' && this.cur !== 'Running_A' && this.cur !== 'Walking_A') this.play('Idle'); }
    }
  };
  return api;
};

/* 필드 히어로 교체 */
W.setHeroClass = function(cls){
  if (!D.HERO_CLASSES[cls]) return false;
  D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  D.game.hero.cls = cls; D.save();
  W.refreshFieldHero();
  return true;
};
W.refreshFieldHero = function(){
  const Fd = W.field; if (!Fd || !Fd.scene) return;
  if (Fd.hero && Fd.hero.group) { try { Fd.scene.remove(Fd.hero.group); } catch (e) {} }
  Fd.hero = W.makeClassHero((D.game.hero || {}).cls || 'knight');
  if (Fd.hero) { Fd.hero.group.position.set(Fd.player.x, Fd.player.y, Fd.player.z); Fd.scene.add(Fd.hero.group); }
  if (typeof W.onHeroChanged === 'function') { try { W.onHeroChanged(); } catch (e) {} }
};
W.heroGearUp = function(n){
  const h = D.game.hero || (D.game.hero = { cls: 'knight', gearLv: 1 });
  h.gearLv = Math.min(10, (h.gearLv || 1) + (n || 1)); D.save();
  W.refreshFieldHero();
  return W.heroGear();
};

/* 필드 공격 연출 (버튼/스페이스) */
W.heroFieldAttack = function(){
  const Fd = W.field; const h = Fd && Fd.hero; if (!h || D.app.mode !== 'field') return false;
  const g = W.heroGear(); h.attack();
  const p = Fd.player; const fx = Fd.fx;
  if (fx) {
    if (g.cls === 'mage' || g.cls === 'ranger') {
      const col = g.cls === 'mage' ? 0xb08cff : 0x7fe0c0;
      for (let i = 0; i < 12; i++) { const a = p.facing + (Math.random() - 0.5) * 0.5; fx.burst(p.x + Math.sin(p.facing) * (0.5 + i * 0.4), 1.0, p.z + Math.cos(p.facing) * (0.5 + i * 0.4), { color: col, count: 1, speed: 0.4, up: 0.25, size: 0.26, life: 0.4, tex: 'star_06' }); }
    } else {
      const col = g.cls === 'barbarian' ? 0xff9a7a : 0xbfe0ff;
      fx.ring(p.x + Math.sin(p.facing) * 1.2, p.z + Math.cos(p.facing) * 1.2, { color: col, r0: 0.4, r1: g.range, life: 0.35 });
      fx.burst(p.x + Math.sin(p.facing) * 1.1, 1.0, p.z + Math.cos(p.facing) * 1.1, { color: col, count: 10, speed: 2.2, up: 1.4, size: 0.26, life: 0.4, tex: 'star_08' });
    }
  }
  try { window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(1); } catch (e) {}
  return true;
};

/* 던전 전투용 클래스별 타격 계산 & 연출 */
W.heroDungeonStrike = function(px, pz, bx, bz, state){
  const g = W.heroGear(); const d = Math.hypot(bx - px, bz - pz); const G = W.dungeon; if (!G) return null;
  state.gear = g; state.combo = (state.combo || 0) + 1;
  const fx = G.fx; const ang = Math.atan2(bx - px, bz - pz);
  if (g.cls === 'barbarian') {
    if (d > g.range + 0.4) return null;
    if (fx) { fx.ring(bx, bz, { color: 0xff9a7a, r0: 0.4, r1: g.range * 1.2, life: 0.35 }); fx.burst(bx, 1.4, bz, { color: 0xffb07a, count: 16, speed: 3.4, up: 2.6, size: 0.32, life: 0.5 }); }
    const B = G.boss; if (B) { const push = 0.9; const pushL = Math.hypot(B.x - px, B.z - pz) || 1; const nx = Math.min(Math.hypot(B.x, B.z), Math.hypot(B.x, B.z) + push) / Math.hypot(B.x, B.z); B.x = B.x + (B.x - px) / pushL * push; B.z = B.z + (B.z - pz) / pushL * push; }
    return { dmg: g.atk, cd: g.cd, text: '회전 베기!' };
  }
  if (g.cls === 'mage') {
    if (d > g.range) return null;
    if (fx) { fx.burst(bx, 1.5, bz, { color: 0xb08cff, count: 14, speed: 2.8, up: 2.2, size: 0.32, life: 0.5, tex: 'star_06' }); fx.ring(bx, bz, { color: 0xb08cff, r0: 0.3, r1: 2.4, life: 0.35 }); }
    for (let i = 0; i < 6; i++) { const t = i / 6; fx && fx.burst(px + (bx - px) * t, 1.1, pz + (bz - pz) * t, { color: 0xd0b8ff, count: 2, speed: 0.4, up: 0.3, size: 0.24, life: 0.4, tex: 'magic_01' }); }
    return { dmg: g.atk + 1, cd: g.cd, text: '마법탄!' };
  }
  if (g.cls === 'rogue') {
    if (d > g.range + 0.3) return null;
    const heavy = state.combo % 4 === 0;
    if (heavy) { G.player.x = bx - Math.sin(ang) * 1.6; G.player.z = bz - Math.cos(ang) * 1.6; if (fx) { fx.ring(bx, bz, { color: 0x8ce690, r0: 0.3, r1: 2.4, life: 0.35 }); fx.burst(px, 1.0, pz, { color: 0x8ce690, count: 10, speed: 2.8, up: 1.8, size: 0.28, life: 0.4, tex: 'star_08' }); } }
    if (fx && !heavy) fx.burst(bx, 1.3, bz, { color: 0x8ce690, count: 6, speed: 2.2, up: 1.6, size: 0.24, life: 0.32, tex: 'star_08' });
    return { dmg: heavy ? Math.round(g.atk * 2.4) : g.atk, cd: g.cd, text: heavy ? '대시 강타!' : '' };
  }
  if (g.cls === 'ranger') {
    if (d > g.range) return null;
    for (let i = 0; i < 5; i++) { const t = i / 5; fx && fx.burst(px + (bx - px) * t, 1.15, pz + (bz - pz) * t, { color: 0x7fe0c0, count: 1, speed: 0.3, up: 0.2, size: 0.24, life: 0.35, tex: 'star_06' }); }
    fx && fx.burst(bx, 1.4, bz, { color: 0x7fe0c0, count: 8, speed: 2.2, up: 1.6, size: 0.26, life: 0.36 });
    // 백스텝
    G.player.x -= Math.sin(ang) * 0.55; G.player.z -= Math.cos(ang) * 0.55;
    return { dmg: g.atk, cd: g.cd, text: '화살!' };
  }
  // knight
  if (d > g.range + 0.4) return null;
  const third = state.combo % 3 === 0;
  if (fx) { fx.burst(bx, 1.35, bz, { color: 0xbfe0ff, count: third ? 14 : 8, speed: third ? 3.0 : 2.2, up: 1.8, size: 0.28, life: 0.4, tex: 'star_08' }); if (third) fx.ring(bx, bz, { color: 0xbfe0ff, r0: 0.3, r1: 2.2, life: 0.32 }); }
  return { dmg: third ? Math.round(g.atk * 1.35) : g.atk, cd: g.cd, text: third ? '3연격!' : '' };
};


/* ================================================================ v9.2: 필드 액션(콤보 · 스킬 · 회피) & 반응 */
function _heroFloat(text, col){
  try { if (D.UI && D.UI.floatTextWorld && W.field && W.field.cam) { const p = W.field.player; D.UI.floatTextWorld(text, p.x, 2.05, p.z, col || '#fff3c4', W.field.cam); } } catch (e) {}
}
function _heroEmote(kind){ try { const Fd = W.field; const p = Fd.player; if (D.UI && D.UI.emoteAt && Fd.cam) D.UI.emoteAt(kind, p.x, 2.0, p.z, Fd.cam, 1.25); } catch (e) {} }
function _haptic(ms){ try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

W.heroReact = function(kind, opt){
  const Fd = W.field; if (!Fd || !Fd.hero) return false;
  Fd.heroReactT = 0.45; Fd.heroReactKind = kind || 'bounce';
  if (opt && opt.emote !== false) _heroEmote(opt && opt.emote ? opt.emote : (kind === 'levelup' ? 'star' : kind === 'victory' ? 'heart' : kind === 'loot' ? 'stars' : 'exclamation'));
  if (kind === 'levelup' || kind === 'victory') { try { Fd.hero.cheer && Fd.hero.cheer(); } catch (e) {} }
  return true;
};

/* 필드 공격: 클래스별 3~4타 콤보 체인 + 무기 스윙 아크 + 히트스톱 + 넉백/불꽃 + 데미지 숫자 + 감정표현 */
function _heroFieldCommit(Fd, h, g, p){
  const now = performance.now(); const fx = Fd.fx;
  const inCombo = (Fd.comboT > 0) && (now - (Fd.lastAtkAt || 0) < 950);
  // v9.5 (#40234): 유령 콤보 버그 수정 — 사거리 안에 '실제로 살아있는 몬스터'가 있을 때만 콤보·데미지 팝·히트스톱!
  const _pool = (W.wildV93 && W.wildV93.pool) || []; let _hitAny = null;
  for (const M of _pool) { if (!M.active || M.dying || !M.m) continue; const _dx = M.x - p.x, _dz = M.z - p.z, _d = Math.hypot(_dx, _dz); const _reach = (g.range || 2.6) + 1.2 + (M.boss ? 1.2 : 0); if (_d > _reach) continue; if (_d > 0.9) { const _dot = (_dx * Math.sin(p.facing) + _dz * Math.cos(p.facing)) / _d; if (_dot < 0.15) continue; } _hitAny = M; break; }
  const _prevCombo = Fd.combo || 0, _prevComboT = Fd.comboT || 0, _prevAtkAt = Fd.lastAtkAt || 0;
  Fd.combo = inCombo ? ((Fd.combo || 0) % Math.max(3, g.hits) + 1) : 1;
  Fd.comboT = 1.05; Fd.lastAtkAt = now; Fd.atkCount = (Fd.atkCount || 0) + 1;
  if (!_hitAny) { Fd.combo = _prevCombo; Fd.comboT = _prevComboT; Fd.lastAtkAt = _prevAtkAt; Fd.atkCount = Math.max(0, Fd.atkCount - 1); }
  const chainMax = Math.max(3, g.hits || 3);
  const finisher = Fd.combo >= chainMax;
  const fx0 = p.x + Math.sin(p.facing) * 1.15, fz0 = p.z + Math.cos(p.facing) * 1.15;
  const isRanged = g.cls === 'mage' || g.cls === 'ranger';
  const col = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff;
  if (fx) {
    if (isRanged) {
      const n = finisher ? 16 : 10;
      for (let i = 0; i < n; i++) { const a = p.facing + (Math.random() - 0.5) * (finisher ? 0.7 : 0.4); const dist = 0.6 + i * (g.range / n) * 0.95; fx.burst(p.x + Math.sin(a) * dist, 1.05 + (Math.random() - 0.5) * 0.2, p.z + Math.cos(a) * dist, { color: col, count: 1, speed: 0.5, up: 0.3, size: finisher ? 0.34 : 0.26, life: 0.42, tex: 'star_06' }); }
      fx.ring(p.x + Math.sin(p.facing) * Math.min(g.range, 3.4), p.z + Math.cos(p.facing) * Math.min(g.range, 3.4), { color: col, r0: 0.3, r1: finisher ? 2.6 : 1.5, life: 0.34 });
    } else {
      // 무기 스윙 아크 (부채꼴 링 + 스파크)
      const arcR = finisher ? g.range * 1.25 : g.range * 0.9;
      const arc = new THREE.Mesh(new THREE.RingGeometry(arcR * 0.62, arcR, 22, 1, 0, Math.PI * 0.95), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      arc.rotation.x = -Math.PI / 2; arc.rotation.z = p.facing - Math.PI / 2 - Math.PI * 0.95 * 0.5; /* v9.9: 검기 아크 방향 = 바라보는 방향(aim) 정확히 일치 */
      arc.position.set(p.x + Math.sin(p.facing) * 0.35, 0.12, p.z + Math.cos(p.facing) * 0.35);
      Fd.scene.add(arc);
      (Fd._slashes = Fd._slashes || []).push({ m: arc, t: 0, max: 0.22, spin: Fd.combo % 2 ? 1 : -1, fin: finisher });
      fx.ring(fx0, fz0, { color: col, r0: 0.35, r1: finisher ? g.range * 1.35 : g.range, life: 0.34 });
      fx.burst(fx0, 1.05, fz0, { color: col, count: finisher ? 20 : 10, speed: finisher ? 3.4 : 2.3, up: 1.6, size: finisher ? 0.34 : 0.26, life: 0.45, tex: 'star_08' });
      if (finisher) fx.burst(fx0, 0.5, fz0, { color: 0xffe08a, count: 8, speed: 2.2, up: 0.8, size: 0.3, life: 0.5, tex: 'smoke_03' });
    }
  }
  // 앞으로 돌진(스쿼시&스트레치) + 히트스톱 + 카메라 킥 — commit 프레임에 한꺼번에
  p.vx += Math.sin(p.facing) * (finisher ? 2.6 : 1.5); p.vz += Math.cos(p.facing) * (finisher ? 2.6 : 1.5);
  if (_hitAny) Fd.hitstop = Math.max(Fd.hitstop || 0, finisher ? 0.06 : 0.035);
  Fd.kick = Math.max(Fd.kick || 0, finisher ? 0.34 : 0.18); Fd.kickX = Math.sin(p.facing) * 0.14; Fd.kickZ = Math.cos(p.facing) * 0.14; Fd.kickDir = Fd.kickX >= 0 ? 1 : -1;
  Fd.heroSquash = finisher ? 0.55 : 0.32; Fd.heroSquashDir = 1;
  const dmg = Math.round(g.atk * (finisher ? 1.6 : 1) * (0.9 + Math.random() * 0.2));
  /* v9.9: 부술 수 있는 바위도 공격 대상 — 사거리 + 바라보는 부채꼴 안이면 타격 (hp 3) */
  let _rockRes = null;
  if (Fd.rocks && Fd.rocks.length && W.hitRock) {
    let _rock = null; const _rr = (g.range || 2.6) + 1.0;
    for (const rk of Fd.rocks) { if (!rk.alive) continue; const ddx = rk.x - p.x, ddz = rk.z - p.z; const dd = Math.hypot(ddx, ddz); if (dd > _rr + rk.r) continue; if (dd > 0.9) { const dot = (ddx * Math.sin(p.facing) + ddz * Math.cos(p.facing)) / dd; if (dot < 0.3) continue; } _rock = rk; break; }
    if (_rock) { try { _rockRes = W.hitRock(_rock, dmg); } catch (e) { _rockRes = null; } }
  }
  if (_hitAny) {
    _heroFloat((finisher ? '★ ' : '') + dmg, finisher ? '#ffe033' : '#fff6cf');
    if (finisher) _heroFloat('콤보 ' + Fd.combo + '!', '#ffe033');
  } else if (_rockRes) {
    _heroFloat(_rockRes.broke ? '바위 쾅!' : ('돌 ' + (_rockRes.hp != null ? _rockRes.hp : 1) + '/3'), '#d8e0ea');
  }
  if (_rockRes) { Fd.hitstop = Math.max(Fd.hitstop || 0, _rockRes.broke ? 0.05 : 0.02); _haptic(_rockRes.broke ? 18 : 8); }
  try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.whoosh && Sfx.whoosh(finisher ? 2 : 0, g.kind); if (_hitAny) Sfx && Sfx.hit && Sfx.hit(finisher); } catch (e) {}
  _haptic(_hitAny ? (finisher ? 22 : 10) : 4);
  const xp = D.addHeroXp(finisher ? 3 : 1);
  if (xp.ups > 0 && D.UI && D.UI.toast) { D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl + ' — 무기가 더 빛나요!', 'good'); W.heroReact('levelup'); try { Sfx && Sfx.levelup && Sfx.levelup(); } catch (e) {} }
  Fd.lastCommitAt = performance.now(); Fd.lastCommitHit = !!_hitAny; Fd.lastCommitDmg = dmg; Fd.lastCommitFin = finisher;
  return { ok: true, combo: Fd.combo, finisher, dmg, xp, hit: !!_hitAny };
}

W.heroFieldAttack = function(){
  const Fd = W.field; const h = Fd && Fd.hero; if (!h || !D.app || D.app.mode !== 'field') return false;
  const now = performance.now();
  const g = W.heroGear(); const p = Fd.player;
  const inCombo = (Fd.comboT > 0) && (now - (Fd.lastAtkAt || 0) < 950);
  const chainMax = Math.max(3, g.hits || 3);
  const planCombo = inCombo ? ((Fd.combo || 0) % chainMax + 1) : 1;
  const finisherPlan = planCombo >= chainMax;
  // ① 예비 스윙 모션을 입력 프레임에 즉시 시작
  h.attack({ dur: finisherPlan ? 0.5 : 0.34, alt: g.hits > 1 ? (planCombo % 2 === 0) : (g.cls === 'barbarian' || g.cls === 'ranger' ? (planCombo % 2 === 0) : false) });
  Fd.atkCount = (Fd.atkCount || 0) + 1;
  // ② 0.12초 뒤 = 아크 검기 + 전진 + 적중 + 후속동작을 한 프레임에 커밋 (W.updateField가 dt로 처리)
  Fd._atkQueue = Fd._atkQueue || [];
  Fd._atkQueue.push({ t: 0.12, run: () => _heroFieldCommit(Fd, h, g, p) });
  if (Fd._atkQueue.length > 3) Fd._atkQueue.splice(0, Fd._atkQueue.length - 3);
  return { ok: true, pending: true, commitMs: 120, combo: planCombo, finisher: finisherPlan, dmg: 0, hit: false, xp: 0 };
};

// v9.5 (#40234): 던전 스트라이크 — 빗나간 스윙(return null)은 콤보를 올리지 않는다
(function(){ const _origStrike = W.heroDungeonStrike; if (_origStrike && !_origStrike._v95guard) { const wrapped = function(px, pz, bx, bz, state){ const c0 = state && state.combo || 0; const r = _origStrike(px, pz, bx, bz, state); if (!r && state) state.combo = c0; if (r && state) state.lastHitAt = performance.now(); return r; }; wrapped._v95guard = true; W.heroDungeonStrike = wrapped; } })();

/* 필드 스킬: 클래스마다 고유한 VFX · 쿨다운 6초 */
W.FIELD_SKILL_CD = 6.0;
W.heroFieldSkill = function(){
  const Fd = W.field; const h = Fd && Fd.hero; if (!h || !D.app || D.app.mode !== 'field') return { ok: false };
  if ((Fd.skillCd || 0) > 0) return { ok: false, reason: 'cd', cd: +Fd.skillCd.toFixed(2) };
  const g = W.heroGear(); const p = Fd.player; const fx = Fd.fx; const col = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff;
  Fd.skillCd = W.FIELD_SKILL_CD; Fd.skillShotT = 0.35; Fd.skillName = g.skill;
  h.attack(); h._atkT = 0.55;
  const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
  if (g.cls === 'knight') {
    p.vx += fwdx * 9.5; p.vz += fwdz * 9.5; Fd.dodgeT = 0.24; Fd.dodgeVX = fwdx * 9.5; Fd.dodgeVZ = fwdz * 9.5;
    if (fx) { fx.ring(p.x + fwdx * 2.0, p.z + fwdz * 2.0, { color: 0xbfe0ff, r0: 0.4, r1: 4.6, life: 0.5 }); fx.burst(p.x + fwdx * 2.0, 1.0, p.z + fwdz * 2.0, { color: 0xdfeeff, count: 26, speed: 3.6, up: 2.4, size: 0.34, life: 0.6, tex: 'star_08' }); }
  } else if (g.cls === 'barbarian') {
    for (let k = 0; k < 2; k++) if (fx) { fx.ring(p.x, p.z, { color: k ? 0xffd45e : col, r0: 0.5, r1: 4.6 - k * 1.2, life: 0.5 }); fx.burst(p.x, 1.0, p.z, { color: k ? 0xffd45e : col, count: 22, speed: 4.2, up: 2.0, size: 0.36, life: 0.6, tex: 'star_01' }); }
  } else if (g.cls === 'mage') {
    for (let k = 0; k < 3; k++) { const d = 2.2 + k * 2.0; if (fx) { fx.burst(p.x + fwdx * d, 1.2, p.z + fwdz * d, { color: col, count: 18, speed: 3.0, up: 2.8, size: 0.36, life: 0.65, tex: 'star_06' }); fx.ring(p.x + fwdx * d, p.z + fwdz * d, { color: 0xd0b8ff, r0: 0.4, r1: 2.8, life: 0.45 }); } }
  } else if (g.cls === 'rogue') {
    const dash = 3.4; if (fx) { fx.burst(p.x, 0.9, p.z, { color: 0x8ce690, count: 14, speed: 2.6, up: 1.8, size: 0.3, life: 0.5, tex: 'smoke_03' }); fx.ring(p.x + fwdx * dash, p.z + fwdz * dash, { color: 0x8ce690, r0: 0.3, r1: 3.2, life: 0.45 }); fx.burst(p.x + fwdx * dash, 1.0, p.z + fwdz * dash, { color: 0xd8ffd8, count: 22, speed: 3.6, up: 2.2, size: 0.32, life: 0.55, tex: 'star_08' }); }
    Fd.dodgeT = 0.2; Fd.dodgeVX = fwdx * 17; Fd.dodgeVZ = fwdz * 17;
  } else {
    for (let k = 0; k < 5; k++) { const a = p.facing + (k - 2) * 0.22; if (fx) { fx.burst(p.x + Math.sin(a) * 3.2, 1.05, p.z + Math.cos(a) * 3.2, { color: 0x7fe0c0, count: 6, speed: 1.6, up: 1.2, size: 0.3, life: 0.5, tex: 'star_06' }); fx.ring(p.x + Math.sin(a) * 3.0, p.z + Math.cos(a) * 3.0, { color: 0x7fe0c0, r0: 0.2, r1: 1.3, life: 0.32 }); } }
  }
  Fd.hitstop = Math.max(Fd.hitstop || 0, 0.06); Fd.kick = 0.45; Fd.heroSquash = 0.6; Fd.heroSquashDir = -1;
  Fd.flashI = 0.35;
  _heroFloat('★ ' + g.skill + '!', '#ffe033');
  _heroEmote('stars'); W.heroReact('victory', { emote: false });
  try { Sfx && Sfx.ult && Sfx.ult(); Sfx && Sfx.spell && Sfx.spell(); } catch (e) {}
  _haptic(30);
  const xp = D.addHeroXp(6);
  if (xp.ups > 0 && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl, 'good');
  return { ok: true, skill: g.skill, cls: g.cls, cd: W.FIELD_SKILL_CD };
};

/* 필드 회피/대시: 이동 방향(없으면 바라보는 방향)으로 순간 대시 + 스쿼시&스트레치 + 먼지 퍼프 */
W.heroFieldDodge = function(){
  const Fd = W.field; if (!Fd || !Fd.hero || !D.app || D.app.mode !== 'field') return { ok: false };
  if ((Fd.dodgeCd || 0) > 0) return { ok: false, reason: 'cd' };
  const p = Fd.player; let dx = Fd.dodgeInX || Math.sin(p.facing), dz = Fd.dodgeInZ || Math.cos(p.facing);
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  Fd.dodgeT = 0.2; Fd.dodgeVX = dx * 16; Fd.dodgeVZ = dz * 16; Fd.dodgeCd = 1.1;
  Fd.heroSquash = 0.5; Fd.heroSquashDir = 1; Fd.heroRollT = 0.26;
  Fd.hero && Fd.hero.dash && Fd.hero.dash();
  if (Fd.fx) { Fd.fx.burst(p.x, 0.2, p.z, { color: 0xf2e7cf, count: 10, speed: 1.6, up: 0.9, size: 0.3, life: 0.45, tex: 'smoke_03' }); Fd.fx.ring(p.x, p.z, { color: 0xffffff, r0: 0.25, r1: 1.3, life: 0.3 }); }
  try { Sfx && Sfx.roll && Sfx.roll(); } catch (e) {}
  _haptic(12);
  return { ok: true };
};

/* 캐릭터 선택 3D 미리보기 (전용 WebGL 캔버스 · 360° 드래그 회전 + 관성 + 자동 회전)
   v9.9: ① dispose 시 forceContextLoss() — 장시간 세션에서 WebGL 컨텍스트 누적으로 하얀 빈 프레임이 나던 원인 제거
          ② setChar 직후 워밍업 프레임 flush(3회) — SwiftShader/첫 프레임 캡처 하얀 화면 방지
          ③ pose(angle) · flush(n) · info() 감사 API — 뼈(handslotr/l)와 무기 그립의 실제 3D 좌표를 수치로 검증
          ④ dragBy(dx) · release(vel) — 포인터 드래그로 좌우 360° 회전(관성 감쇠 후 자동 회전 복귀) */
W.createCreatorPreview = function(canvas){
  let renderer = null, scene = null, cam = null, hero = null, curCls = null, curTint = 0, t = 0, alive = true;
  let yaw = 0, yawVel = 0, holdT = 0, spinPaused = false;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    scene = new THREE.Scene();
    if (W.envTex) scene.environment = W.envTex;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb8c8, 0.85));
    const dl = new THREE.DirectionalLight(0xfff2d8, 1.25); dl.position.set(3, 6, 4); scene.add(dl);
    const rim = new THREE.DirectionalLight(0x8fd3ff, 0.55); rim.position.set(-4, 3, -3); scene.add(rim);
    cam = new THREE.PerspectiveCamera(32, 1, 0.05, 40); cam.position.set(0, 1.0, 4.25); cam.lookAt(0, 0.86, 0);
    // 받침대
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.12, 30), new THREE.MeshStandardMaterial({ color: 0xffe033, roughness: 0.55, metalness: 0.1 }));
    pad.position.y = -0.06; scene.add(pad);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = -0.01; scene.add(halo);
  } catch (e) { renderer = null; }
  function resize(){
    if (!renderer) return;
    const b = canvas.getBoundingClientRect(); const w = Math.max(80, Math.round(b.width || canvas.clientWidth || 260)), h = Math.max(80, Math.round(b.height || canvas.clientHeight || 260));
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    const asp = w / h; if (Math.abs(cam.aspect - asp) > 0.001) { cam.aspect = asp; cam.updateProjectionMatrix(); }
  }
  function drawFrame(dt){
    if (!renderer || !hero) return;
    resize();
    hero.group.rotation.y = yaw;
    hero.group.position.y = Math.sin(t * 2.2) * 0.035;
    hero.update(dt || 0.016);
    renderer.render(scene, cam);
  }
  function flushFrames(n){ for (let i = 0; i < (n || 3); i++) { t += 0.016; try { drawFrame(0.016); } catch (e) {} } return { lost: !!(renderer && renderer.getContext && renderer.getContext().isContextLost()) }; }
  function setChar(cls, tintIdx){
    curCls = cls; curTint = tintIdx | 0;
    if (!renderer) return;
    if (hero && hero.group) { try { scene.remove(hero.group); } catch (e) {} }
    try { hero = W.makeClassHero(cls, { height: 1.42, tint: (D.HERO_TINTS[curTint] || D.HERO_TINTS[0]).hex }); } catch (e) { hero = null; }
    if (hero) { hero.group.position.y = 0; hero.group.rotation.y = yaw; scene.add(hero.group); }
    flushFrames(4); // v9.9 워밍업 프레임 — 첫 프레임 하얀 캔버스 방지
  }
  function info(){
    const out = { cls: curCls, hasRenderer: !!renderer, hasHero: !!hero, lost: !!(renderer && renderer.getContext && renderer.getContext().isContextLost()), yaw: +yaw.toFixed(3), canvas: [canvas.width, canvas.height], animSrc: hero ? hero.animSrc : null, clipCount: hero ? hero.clipCount : 0, cur: hero ? hero.cur : null, att: [] };
    if (hero && hero.group) {
      try {
        hero.group.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(hero.group.matrixWorld).invert();
        const v = new THREE.Vector3(), box = new THREE.Box3(), tmp = new THREE.Vector3();
        const bones = [['R', hero.boneR], ['L', hero.boneL]];
        for (const [side, bone] of bones) {
          if (!bone) { out.att.push({ side, bone: null }); continue; }
          bone.getWorldPosition(v);
          let holder = null; bone.children.forEach(ch => { if (ch.name === 'held_prop') holder = ch; });
          if (!holder) { out.att.push({ side, bone: bone.name, holder: false }); continue; }
          holder.getWorldPosition(tmp);
          box.setFromObject(holder); const hb = new THREE.Vector3(); box.getCenter(hb);
          out.att.push({ side, bone: bone.name, holder: true, distBoneGrip: +v.distanceTo(tmp).toFixed(3), gripToBoxCenter: +tmp.distanceTo(hb).toFixed(3), boxSize: [+(box.max.x - box.min.x).toFixed(2), +(box.max.y - box.min.y).toFixed(2), +(box.max.z - box.min.z).toFixed(2)], childMeshes: holder.children.reduce((n, ch) => n + (ch.isMesh ? 1 : 0) + (ch.children ? ch.children.filter(c => c.isMesh).length : 0), 0) });
        }
        // 뼈 회전 스냅샷(포즈 변화 감지용)
        out.pose = {}; ['upperarm.r', 'upperarm.l', 'hand.r', 'hand.l', 'upperleg.r'].forEach(n => { const b = hero.model.getObjectByName(n); if (b) out.pose[n] = [+b.quaternion.x.toFixed(3), +b.quaternion.y.toFixed(3), +b.quaternion.z.toFixed(3), +b.quaternion.w.toFixed(3)]; });
      } catch (e) {}
    }
    return out;
  }
  const api = {
    setChar, resize, flush: flushFrames, info, hero(){ return hero; },
    pose(a){ spinPaused = true; holdT = 1e9; yawVel = 0; yaw = a; if (hero) { hero.update(0.016); } flushFrames(2); return yaw; },
    spin(){ holdT = 0; spinPaused = false; return true; },
    dragBy(dx){ yaw += dx; holdT = 1.8; spinPaused = false; yawVel = dx / 0.016 * 0.35; return yaw; },
    release(vel){ holdT = 1.8; yawVel = Math.max(-14, Math.min(14, vel || yawVel || 0)); return yawVel; },
    dispose(){ alive = false; try { if (hero && hero.group && scene) scene.remove(hero.group); } catch (e) {} try { if (renderer) { renderer.dispose(); const gl = renderer.getContext && renderer.getContext(); if (gl && gl.getExtension) { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } if (renderer.forceContextLoss) renderer.forceContextLoss(); } } catch (e) {} renderer = null; hero = null; }
  };
  let last = performance.now();
  (function loop(){
    if (!alive) return; requestAnimationFrame(loop);
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (!renderer || !hero) return;
    if (holdT > 0) holdT -= dt;
    if (Math.abs(yawVel) > 0.02) { yaw += yawVel * dt; yawVel *= Math.max(0, 1 - dt * 3.4); }
    else { yawVel = 0; if (holdT <= 0 && !spinPaused) yaw += dt * 0.85; }
    try { drawFrame(dt); } catch (e) {}
  })();
  return api;
};

})(window.CPL);
