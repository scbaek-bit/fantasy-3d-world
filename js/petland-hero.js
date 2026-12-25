/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.1 — 5개 모험가 클래스 · 초보 장비 세트 · 무기 성장 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE; const W = D.W;

D.HERO_CLASSES = {
  knight:    { cls: 'knight',    ko: '기사',     role: '균형 · 방패 막기',      file: 'assets/heroes/knight.glb',       weapon: '기사 입문 검',   atk: 12, spd: 7.4, range: 2.6,  cd: 0.46, hits: 3, color: '#c9d6e8', desc: '3연속 참격! 방패로 받는 피해 -25%. 어떤 상황도 안정적인 올라운더.', atkClip: '1H_Melee_Attack_Slice_Horizontal', icon: 'sword' },
  barbarian: { cls: 'barbarian', ko: '버서커',   role: '광역 회전 · 강한 넉백',  file: 'assets/heroes/barbarian.glb',    weapon: '견습생 도끼',   atk: 22, spd: 6.9, range: 3.2,  cd: 0.95, hits: 1, color: '#ff9a7a', desc: '느리지만 넓고 묵직한 회전 베기! 큰 피해와 강한 밀치기.', atkClip: '2H_Melee_Attack_Spin', icon: 'axe' },
  mage:      { cls: 'mage',      ko: '마법사',   role: '원거리 마법 · 범위 폭발', file: 'assets/heroes/mage.glb',         weapon: '초보 마법봉',   atk: 9,  spd: 7.0, range: 9.5,  cd: 0.80, hits: 1, color: '#b08cff', desc: '원거리 마법탄을 발사해 폭발 범위 피해! 안전한 거리에서 싸워요.', atkClip: 'Spellcast_Shoot', icon: 'staff' },
  rogue:     { cls: 'rogue',     ko: '로그',     role: '초고속 연격 · 대시 강타', file: 'assets/heroes/rogue_hooded.glb', weapon: '낡은 쌍단검', atk: 5,  spd: 8.3, range: 2.1,  cd: 0.24, hits: 1, color: '#8ce690', desc: '엄청나게 빠른 연격! 4타마다 적에게 대시해 강타를 날려요.', atkClip: '1H_Melee_Attack_Stab', icon: 'dagger' },
  ranger:    { cls: 'ranger',    ko: '레인저',   role: '빠른 화살 · 백스텝 회피', file: 'assets/heroes/rogue.glb',        weapon: '수련생 활',     atk: 7,  spd: 7.9, range: 10.5, cd: 0.42, hits: 1, color: '#7fe0c0', desc: '빠른 화살을 연사! 공격 후 뒤로 살짝 물러나며 회피해요.', atkClip: 'Spellcast_Shoot', icon: 'bow', tint: 0x5fd6a0 }
};
D.HERO_ORDER = ['knight', 'barbarian', 'mage', 'rogue', 'ranger'];

/* 장비 성장: 시작 장비는 소박, 강화하면 ATK·공격속도·무기 광채 상승 */
W.heroGear = function(){
  const h = D.game.hero || (D.game.hero = { cls: 'knight', gearLv: 1 });
  if (!D.HERO_CLASSES[h.cls]) h.cls = 'knight';
  const c = D.HERO_CLASSES[h.cls]; const g = Math.max(1, h.gearLv || 1);
  const atk = Math.round(c.atk + (g - 1) * Math.max(1.5, c.atk * 0.24));
  const cd = +(c.cd * (1 - Math.min(0.3, (g - 1) * 0.035))).toFixed(3);
  const weapon = (g <= 1 ? c.weapon : g <= 3 ? c.weapon.replace(/^.*?(검|도끼|봉|단검|활)$/, '강화 $1') : '전설의 ' + c.weapon.replace(/^.*?(검|도끼|봉|단검|활)$/, '$1'));
  return { cls: h.cls, ko: c.ko, role: c.role, weapon, gearLv: g, atk, spd: c.spd, range: c.range, cd, hits: c.hits, desc: c.desc, color: c.color, icon: c.icon, glow: Math.min(1, (g - 1) * 0.28) };
};
W.heroAttackStats = function(){ return W.heroGear(); };

/* 절차적 무기 메시 (클래스 무기 + 강화 광채) */
function buildWeaponProp(cls, gearLv){
  const g = new THREE.Group(); const glow = Math.min(1, Math.max(0, (gearLv - 1) * 0.3));
  const mm = (col, em) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.7, emissive: em || 0x000000, emissiveIntensity: glow * 1.2, envMapIntensity: 0.8 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.2, metalness: 0.9, emissive: 0x66ccff, emissiveIntensity: glow * 0.9 });
  if (cls === 'knight') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.035), edge); blade.position.y = 0.6; g.add(blade);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.08), mm(0xd8b04a)); guard.position.y = 0.1; g.add(guard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 6), mm(0x6a4a2a)); hilt.position.y = -0.05; g.add(hilt);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 12), mm(0x7f8fb0, 0x3355aa)); shield.rotation.x = Math.PI / 2; shield.position.set(-0.34, 0.45, 0.06); g.add(shield);
  } else if (cls === 'barbarian') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.25, 6), mm(0x7a5a3a)); handle.position.y = 0.55; g.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.09), edge); head.position.set(0.2, 1.08, 0); g.add(head);
    const head2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.08), edge); head2.position.set(-0.16, 1.08, 0); g.add(head2);
  } else if (cls === 'mage') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.4, 6), mm(0x8a6ad0)); staff.position.y = 0.6; g.add(staff);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: 0xd0b8ff, emissive: 0x8f5aff, emissiveIntensity: 0.9 + glow, roughness: 0.2 })); orb.position.y = 1.38; g.add(orb); g.userData.orb = orb;
  } else if (cls === 'rogue') {
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.02), edge); b.position.set(s * 0.32, 0.42, 0); b.rotation.z = s * -0.25; g.add(b); const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.18, 5), mm(0x333333)); h2.position.set(s * 0.32, 0.08, 0); g.add(h2); }
  } else {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 5, 14, Math.PI * 1.2), mm(0x9a6a3a)); arc.rotation.z = -0.9; arc.position.y = 0.55; g.add(arc);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.86, 4), new THREE.MeshBasicMaterial({ color: 0xf0f0f0 })); str.position.y = 0.5; str.rotation.z = 0.2; g.add(str);
  }
  return g;
}

/* 클래스 히어로 모델 (KayKit 4종 + 레인저는 로그 모델 초록 틴트) */
W.makeClassHero = function(cls, opt){
  opt = opt || {};
  const def = D.HERO_CLASSES[cls] || D.HERO_CLASSES.knight;
  const bank = W.ASSETS.heroes || {}; const g = bank[cls] || W.ASSETS.hero || W.ASSETS.heroes && W.ASSETS.heroes.knight;
  if (!g) return W.makeHero ? W.makeHero() : null;
  const gear = W.heroGear ? W.heroGear() : { gearLv: 1 };
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model); const rawH = Math.max(0.01, box.max.y - box.min.y);
  const s = (opt.height || 1.42) / rawH; model.scale.setScalar(s); model.position.y = -box.min.y * s;
  model.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) {
        const mm = o.material.clone(); mm.userData = mm.userData || {};
        if (mm.envMapIntensity != null) mm.envMapIntensity = 0.78;
        if (def.tint && mm.color) mm.color.lerp(new THREE.Color(def.tint), 0.42);
        if (gear.glow > 0 && mm.emissive) { mm.emissive.setHex(0x334466); mm.emissiveIntensity = gear.glow * 0.25; }
        o.material = mm;
      }
    }
  });
  const mixer = new THREE.AnimationMixer(model);
  const byName = {}; (g.animations || []).forEach(c => byName[c.name] = c);
  const acts = {};
  const take = (k, names) => { for (const n of names) if (byName[n]) { acts[k] = mixer.clipAction(byName[n]); return; } };
  take('Idle', ['Idle']); take('Running_A', ['Running_A', 'Running_B']); take('Walking_A', ['Walking_A']);
  take('Attack', [def.atkClip, '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop']); take('Attack2', ['2H_Melee_Attack_Spin', '1H_Melee_Attack_Stab']); take('Block', ['Block', 'Blocking']);
  take('Dodge', ['Dodge_Forward', 'Dodge_Backward']); take('Cheer', ['Cheer']); take('Hit', ['Hit_A']); take('Spell', ['Spellcast_Shoot', 'Spellcast_Raise']);
  if (acts.Idle) acts.Idle.play();
  const group = new THREE.Group(); group.add(model);
  // 무기 소품 (오른손 근처에 부착)
  const prop = buildWeaponProp(cls, gear.gearLv); prop.position.set(0.32, 0.68, 0.16); prop.rotation.z = -0.2; if (cls === 'mage' || cls === 'ranger') { prop.position.set(0.34, 0.55, 0.18); prop.rotation.z = 0.12; }
  group.add(prop);
  const glowSp = gear.glow > 0 ? new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.light_01 || null, color: new THREE.Color(def.color), transparent: true, opacity: 0.55 * gear.glow, depthWrite: false, blending: THREE.AdditiveBlending })) : null;
  if (glowSp) { glowSp.position.set(0.34, 1.0, 0.18); glowSp.scale.setScalar(1.0); group.add(glowSp); }
  // 발밑 접지 그림자
  try { W.addContactShadow && W.addContactShadow({ group, height: 1.42 }, 0.5, 0.55); } catch (e) {}
  const api = {
    cls, group, model, mixer, acts, cur: 'Idle', height: 1.42, prop, glowSp, gearLv: gear.gearLv,
    play(n, ts, once){
      let a = acts[n] || acts.Idle; if (!a) return;
      if (this.cur === n && !once) { if (ts) a.timeScale = ts; return; }
      const pv = acts[this.cur]; a.reset(); a.timeScale = ts || 1;
      if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
      if (pv && pv !== a && pv.isRunning()) { a.play(); try { a.crossFadeFrom(pv, 0.1, false); } catch (e) {} } else { a.fadeIn(0.1).play(); }
      this.cur = n; if (once) this._onceT = a.getClip().duration;
    },
    attack(){ this.play('Attack', 1.5, true); this._atkT = 0.42; },
    block(){ this.play('Block', 1, true); this._atkT = 0.4; },
    dash(){ this.play('Dodge', 1.8, true); this._atkT = 0.32; },
    cheer(){ this.play('Cheer', 1, true); this._atkT = 0.8; },
    update(dt){
      if (mixer) mixer.update(dt);
      if (this.prop && this.prop.userData.orb) { this.prop.userData.orb.rotation.y += dt * 3; this.prop.userData.orb.position.y = 1.38 + Math.sin(performance.now() * 0.004) * 0.03; }
      if (glowSp) glowSp.material.opacity = (0.4 + 0.2 * Math.sin(performance.now() * 0.005)) * Math.min(1, (this.gearLv - 1) * 0.35);
      if (this._atkT > 0) { this._atkT -= dt; if (this._atkT <= 0 && (this.cur === 'Attack' || this.cur === 'Block' || this.cur === 'Dodge' || this.cur === 'Cheer')) this.play('Idle'); }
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

})(window.CPL);
